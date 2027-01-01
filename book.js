/* Book: reads your own PDF inside the app. The file stays on this device. It is never uploaded and is not part of
   the app, because the app is public. Uses helpers from app.js (ask, toast, keepAwake). PDF.js does the drawing. */
const Book = (() => {
  const $ = id => document.getElementById(id);
  const LIB = 'pdfjs/', FILES = ['pdf.min.mjs', 'pdf.worker.min.mjs', 'openjpeg.wasm', 'jbig2.wasm', 'qcms_bg.wasm'].map(f => LIB + f);
  const K = {last: 'sq.book.last', pages: 'sq.book.pages'};
  const get = (k, d) => { try { return JSON.parse(TEST.ls.getItem(k)) || d; } catch (e) { return d; } };
  const set = (k, v) => { try { v ? TEST.ls.setItem(k, JSON.stringify(v)) : TEST.ls.removeItem(k); } catch (e) {} };

  /* Shortcuts for books the app knows. `add` turns a PDF page into the page number printed in the book.
     [title, first page, last page], in printed page numbers. */
  const GUIDES = [{match: /how to draw/i, count: 210, add: 2, stages: [
    ['Lines, ellipses and boxes', 14, 19],
    ['Dividing and mirroring', 30, 35],
    ['Grids and rotated boxes', 48, 53],
    ['Ellipses and hinged parts', 72, 75],
    ['Side views, sections and rounded edges', 85, 92]
  ]}];

  /* ---------- the copy kept on this device: {id, name, blob, ts} ---------- */
  const db = (() => {
    let p = null;
    const open = () => p || (p = new Promise((res, rej) => {
      const r = indexedDB.open('sketchquest-book', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('books', {keyPath: 'id'});
      r.onsuccess = () => res(r.result); r.onerror = () => { p = null; rej(r.error); };
    }));
    const tx = async (mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction('books', mode), o = fn(t.objectStore('books')); t.oncomplete = () => res(o.result); t.onerror = t.onabort = () => rej(t.error || new Error('Storage failed')); }); };
    return TEST.layer({put: v => tx('readwrite', o => o.put(v)), get: id => tx('readonly', o => o.get(id)), del: id => tx('readwrite', o => o.delete(id)), all: () => tx('readonly', o => o.getAll())});
  })();

  /* ---------- the book ---------- */
  let file = null;    // the PDF being used: the one you chose, or the kept copy
  let kept = false;   // there is a copy on this device
  let info = null;    // {name, title, count, key, guide}
  let looked = false, busy = '', lost = false;
  let libp = null;
  const lib = () => libp || (libp = import('./' + LIB + 'pdf.min.mjs').then(L => { L.GlobalWorkerOptions.workerSrc = LIB + 'pdf.worker.min.mjs'; return L; }).catch(e => { libp = null; throw e; }));
  const mb = n => n < 1e6 ? '1 MB' : Math.round(n / 1e6) + ' MB';
  const label = n => n + (info.guide ? info.guide.add : 0); // the number to show for a PDF page
  const last = () => Math.min(info.count, Math.max(1, get(K.pages, {})[info.key] || 1));

  /* Opens a PDF by reading only the parts each page needs, so a big file is never loaded whole. */
  async function load(blob) {
    const L = await lib();
    class Parts extends L.PDFDataRangeTransport {
      constructor() { super(blob.size, null); }
      requestDataRange(a, b) { blob.slice(a, b).arrayBuffer().then(x => this.onDataRange(a, new Uint8Array(x)), () => { broken = true; task.destroy(); if (onBroken) onBroken(); }); }
    }
    let broken = false, onBroken = null;
    const task = L.getDocument({range: new Parts(), disableAutoFetch: true, disableStream: true, wasmUrl: new URL(LIB, document.baseURI).href});
    const gone = new Promise((_, rej) => { onBroken = () => rej(Object.assign(new Error('The PDF can\'t be read any more'), {name: 'Unreadable'})); });
    gone.catch(() => {});
    if (broken) onBroken();
    return {task, gone, doc: await Promise.race([task.promise, gone])};
  }
  const why = e => e.name === 'PasswordException' ? 'This PDF has a password, so it can\'t be opened here'
    : e.name === 'InvalidPDFException' ? 'That file isn\'t a PDF the app can read'
    : e.name === 'Unreadable' ? 'The PDF was moved or changed. Choose it again'
    : e instanceof TypeError && !navigator.onLine ? 'Connect to the internet once so the reader can load'
    : 'The PDF couldn\'t be opened';

  async function describe(blob, name) {
    const b = await load(blob);
    try {
      const m = await b.doc.getMetadata().catch(() => null), count = b.doc.numPages;
      const title = String(m && m.info && m.info.Title || '').trim() || name.replace(/\.pdf$/i, '');
      return {name, title, count, key: title + '|' + count, guide: GUIDES.find(g => g.count === count && (g.match.test(title) || g.match.test(name))) || null};
    } finally { b.task.destroy(); }
  }

  async function choose(f) {
    if (!f || busy) return;
    busy = 'Opening the PDF...'; render();
    try {
      const i = await describe(f, f.name);
      const was = kept;
      file = f; info = i; lost = false; set(K.last, {title: i.title});
      if (was) await keep(); // the switch was on, so the new book replaces the old copy
    } catch (e) { toast(why(e)); }
    busy = ''; render();
  }

  /* Keeps a copy of the PDF, and of the app itself, so both open without internet. */
  async function keep() {
    busy = `Saving ${mb(file.size)} on this device...`; render();
    try {
      await db.put({id: 'book', name: info.name, blob: file, ts: Date.now()});
      const r = await db.get('book');
      if (!r || r.blob.size !== file.size) throw new Error('The copy is incomplete');
      await r.blob.slice(-1024).arrayBuffer();
      kept = true;
      if (!TEST.on) set(K.last, {title: info.title, kept: true});
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // asks the browser not to clear it
    } catch (e) {
      const full = e && e.name === 'QuotaExceededError';
      const r = await db.get('book').catch(() => null); kept = !!r && r.blob.size === file.size; // an older book's copy may still be there
      toast(full ? `There isn't enough free space for this PDF (${mb(file.size)})` : 'The copy couldn\'t be saved on this device');
      return;
    }
    if (!await keepApp()) toast('The PDF is saved. Open this page once more with internet so the reader works offline too');
    else toast('Saved. The book now opens without internet on this device');
  }
  async function keepApp() {
    try {
      if (!('caches' in window) || !('serviceWorker' in navigator) || !await navigator.serviceWorker.getRegistration()) return false;
      const own = [...document.querySelectorAll('script[src],link[rel=stylesheet],link[rel=manifest],link[rel=icon]')].map(x => x.src || x.href).filter(u => u.startsWith(location.origin));
      await (await caches.open('sq-v1')).addAll(['./', ...own, ...FILES]); return true;
    } catch (e) { return false; }
  }
  async function unkeep() {
    try { await db.del('book'); } catch (e) { toast('The copy couldn\'t be removed'); render(); return; }
    kept = false; set(K.last, {title: info.title});
    if (!file || file.fromCopy) { file = null; info = null; }
    toast('The copy was removed from this device'); render();
  }

  /* Opens a page by its printed number, for links from the guided exercises. */
  async function open(page) {
    if (!looked) await look();
    if (busy) return toast('Your book is still loading. Try again in a moment');
    if (!file) return toast('Choose your PDF on the Book page first');
    if (!info.guide) return toast('The PDF on the Book page isn\'t How to Draw');
    read(page - info.guide.add);
  }

  /* ---------- the Book page ---------- */
  async function look() { // is there a copy from an earlier visit?
    if (looked) return; looked = true;
    busy = 'Looking for your book...';
    try {
      const r = await db.get('book');
      if (r && !file) { kept = true; r.blob.fromCopy = true; info = await describe(r.blob, r.name); file = r.blob; }
      else if (!r && get(K.last, {}).kept) lost = true;
    } catch (e) { if (kept) toast(why(e)); looked = false; }
    busy = ''; render();
  }
  function render() {
    if (!looked) look();
    const on = !!(file && info) && !busy;
    $('bk-busy').hidden = !busy; $('bk-busy').textContent = busy;
    $('bk-none').hidden = on || !!busy; $('bk-main').hidden = !on;
    const l = get(K.last, null);
    $('bk-again').hidden = !l; $('bk-again').textContent = !l ? '' : lost ? `This browser cleared the offline copy of "${l.title}". Choose the PDF again to put it back. Your page is remembered.` : `Last time you read "${l.title}". Choose it again to carry on from your page.`;
    if (!on) return;
    const n = last();
    $('bk-title').textContent = info.title;
    $('bk-meta').textContent = `${info.count} pages, ${mb(file.size)}`;
    $('bk-readt').textContent = n > 1 ? `Continue from page ${label(n)}` : 'Start reading';
    $('bk-off').checked = kept;
    $('bk-offinfo').textContent = kept ? 'A copy is saved on this device only. Nothing is uploaded.' : `Off, so you choose the PDF again after you close the app. Turning it on uses ${mb(file.size)} on this device. Nothing is uploaded.`;
    $('bk-stages').hidden = !info.guide;
    if (info.guide) {
      $('bk-stagelist').innerHTML = info.guide.stages.map((s, i) => `<li><button data-i="${i}"><b>${i + 1}</b><span>${esc(s[0])}<small>Pages ${s[1]} to ${s[2]}</small></span></button></li>`).join('');
      $('bk-stagelist').querySelectorAll('button').forEach(b => b.onclick = () => read(info.guide.stages[b.dataset.i][1] - info.guide.add));
      $('br-stage').innerHTML = '<option value="">Stages</option>' + info.guide.stages.map((s, i) => `<option value="${i}">${i + 1}. ${esc(s[0])}</option>`).join('');
    }
    $('br-stage').hidden = !info.guide;
  }

  /* ---------- the reader ---------- */
  let R = null; // {task, doc, n: page, z: zoom, 1 shows the whole page, w, h: page size, job, turn}
  const box = $('br-stage-box'), sheet = $('br-sheet');
  const MAXZ = 8;
  async function read(n) {
    if (R || !file) return;
    const me = R = {n: 0, z: 1, w: 0, h: 0, turn: 0};
    $('reader').hidden = false; sheet.innerHTML = ''; sheet.style.width = sheet.style.height = '';
    document.body.style.overflow = 'hidden'; keepAwake(true); $('br-close').focus();
    try {
      const b = await load(file);
      if (R !== me) { b.task.destroy(); return; }
      R.task = b.task; R.doc = b.doc; b.gone.catch(e => { if (R === me) fail(e); });
      await go(n || last());
    } catch (e) { if (R === me) fail(e); }
  }
  function fail(e) {
    close(); toast(why(e));
    if (e.name === 'Unreadable') { file = null; info = null; looked = false; render(); } // falls back to the kept copy, if any
  }
  function close() {
    if (!R) return;
    const r = R; R = null;
    if (r.job) r.job.cancel(); if (r.task) r.task.destroy();
    $('reader').hidden = true; sheet.innerHTML = ''; document.body.style.overflow = ''; keepAwake(Guided.awake()); render();
  }
  const fit = () => Math.min(box.clientWidth / R.w, box.clientHeight / R.h); // screen pixels per PDF point for the whole page
  const wide = () => box.clientWidth / R.w / fit(); // the zoom that fills the width
  function size() { sheet.style.width = R.w * fit() * R.z + 'px'; sheet.style.height = R.h * fit() * R.z + 'px'; const whole = R.z <= 1.01, tall = wide() <= 1.01; $('br-fit').textContent = whole && !tall ? 'Fit width' : 'Whole page'; $('br-fit').disabled = whole && tall; // on an upright phone the whole page already fills the width
     $('br-out').disabled = R.z <= 1; $('br-in').disabled = R.z >= MAXZ; }
  async function go(n) {
    if (!R || !R.doc) return;
    n = Math.max(1, Math.min(info.count, n)); if (n === R.n) { bar(); return; }
    R.n = n; bar();
    const p = get(K.pages, {}); p[info.key] = n; set(K.pages, p);
    await draw(true);
  }
  function bar() {
    $('br-page').value = label(R.n); $('br-of').textContent = 'of ' + label(info.count);
    $('br-prev').disabled = R.n <= 1; $('br-next').disabled = R.n >= info.count;
    if (info.guide) { const i = info.guide.stages.findIndex(s => label(R.n) >= s[1] && label(R.n) <= s[2]); $('br-stage').value = i < 0 ? '' : i; }
  }
  /* Draws the page at the size it's shown. The old picture stays up until the new one is ready. */
  async function draw(fresh) {
    const me = R, turn = ++R.turn; if (R.job) R.job.cancel();
    const wait = setTimeout(() => { if (R === me && turn === me.turn) $('br-wait').hidden = false; }, 300);
    try {
      const page = await me.doc.getPage(me.n); if (R !== me || turn !== me.turn) return;
      const v1 = page.getViewport({scale: 1}); me.w = v1.width; me.h = v1.height;
      let s = fit() * me.z * Math.min(3, window.devicePixelRatio || 1);
      s = Math.min(s, Math.sqrt(12e6 / (me.w * me.h))); // keeps the canvas inside what phones allow
      const v = page.getViewport({scale: s}), c = document.createElement('canvas');
      c.width = Math.max(1, Math.floor(v.width)); c.height = Math.max(1, Math.floor(v.height));
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Page ' + label(me.n));
      me.job = page.render({canvas: c, viewport: v});
      await me.job.promise; if (R !== me || turn !== me.turn) return;
      const old = sheet.firstChild; if (old) { old.width = 0; }
      sheet.replaceChildren(c); size(); if (fresh) { box.scrollTop = 0; box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2; }
      page.cleanup();
    } catch (e) {
      if (R === me && turn === me.turn && e.name !== 'RenderingCancelledException') toast('This page couldn\'t be drawn');
    } finally { clearTimeout(wait); if (R === me && turn === me.turn) $('br-wait').hidden = true; else if (!R) $('br-wait').hidden = true; }
  }
  /* Zooms around a point on the screen, so what's under it stays there. */
  let drawT = 0;
  function zoom(z, x, y) {
    if (!R || !R.w) return;
    const b = box.getBoundingClientRect(); if (x == null) { x = b.left + b.width / 2; y = b.top + b.height / 2; }
    const a = sheet.getBoundingClientRect(), fx = (x - a.left) / a.width, fy = (y - a.top) / a.height;
    R.z = Math.max(1, Math.min(MAXZ, z)); size();
    const c = sheet.getBoundingClientRect();
    box.scrollLeft += c.left + fx * c.width - x; box.scrollTop += c.top + fy * c.height - y;
    clearTimeout(drawT); drawT = setTimeout(() => { if (R && R.doc) draw(); }, 180);
  }

  /* ---------- buttons, keys and fingers ---------- */
  $('bk-choose').onclick = $('bk-change').onclick = () => { $('bk-file').value = ''; $('bk-file').click(); };
  $('bk-file').onchange = e => choose(e.target.files[0]);
  $('bk-read').onclick = () => read();
  $('bk-off').onchange = async e => {
    if (e.target.checked) { await keep(); busy = ''; render(); return; }
    e.target.checked = true;
    ask('Remove the offline copy?', 'The PDF is removed from this device only. You\'ll choose it again next time, and your page is remembered.', unkeep, 'Remove');
  };
  $('br-close').onclick = close;
  $('br-prev').onclick = () => go(R.n - 1); $('br-next').onclick = () => go(R.n + 1);
  $('br-in').onclick = () => zoom(R.z * 1.4); $('br-out').onclick = () => zoom(R.z / 1.4);
  $('br-fit').onclick = () => { if (!R || !R.w) return; zoom(R.z > 1.01 ? 1 : wide()); };
  $('br-page').onchange = e => { const n = parseInt(e.target.value, 10); if (R && R.doc) n ? go(n - (info.guide ? info.guide.add : 0)) : bar(); e.target.blur(); };
  $('br-page').onfocus = e => e.target.select();
  $('br-stage').onchange = e => { if (e.target.value !== '') go(info.guide.stages[e.target.value][1] - info.guide.add); else if (R && R.doc) bar(); e.target.blur(); };
  document.addEventListener('keydown', e => {
    if (!R || /INPUT|SELECT/.test(e.target.tagName) && e.key !== 'Escape' || e.ctrlKey || e.metaKey || e.altKey) return;
    const side = box.scrollWidth > box.clientWidth + 2;
    const f = {Escape: close, PageDown: () => go(R.n + 1), PageUp: () => go(R.n - 1), '+': () => zoom(R.z * 1.4), '=': () => zoom(R.z * 1.4), '-': () => zoom(R.z / 1.4), '0': () => zoom(1),
      ArrowRight: side ? null : () => go(R.n + 1), ArrowLeft: side ? null : () => go(R.n - 1)}[e.key];
    if (f) { e.preventDefault(); f(); } else if (/^Arrow/.test(e.key)) { e.preventDefault(); box.scrollBy(...{ArrowUp: [0, -80], ArrowDown: [0, 80], ArrowLeft: [-80, 0], ArrowRight: [80, 0]}[e.key]); }
  });
  box.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); if (R) zoom(R.z * Math.exp(-e.deltaY / 200), e.clientX, e.clientY); } }, {passive: false});
  let pinch = null, swipe = null;
  const span = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  box.addEventListener('touchstart', e => {
    const t = e.touches; if (!R) return;
    if (t.length === 2) { pinch = {d: span(t), z: R.z}; swipe = null; e.preventDefault(); }
    else if (t.length === 1 && !pinch && box.scrollWidth <= box.clientWidth + 2) swipe = {x: t[0].clientX, y: t[0].clientY};
  }, {passive: false});
  box.addEventListener('touchmove', e => {
    const t = e.touches; if (!R || !pinch || t.length < 2) return;
    e.preventDefault(); zoom(pinch.z * span(t) / pinch.d, (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2);
  }, {passive: false});
  box.addEventListener('touchend', e => {
    if (e.touches.length < 2 && pinch) { if (!e.touches.length) pinch = null; swipe = null; return; }
    if (!swipe || !R) return;
    const c = e.changedTouches[0], dx = c.clientX - swipe.x, dy = c.clientY - swipe.y; swipe = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(R.n + (dx < 0 ? 1 : -1));
  });
  box.addEventListener('touchcancel', () => { pinch = swipe = null; });
  new ResizeObserver(() => { if (R && R.w) { size(); clearTimeout(drawT); drawT = setTimeout(() => { if (R && R.doc) draw(); }, 180); } }).observe(box);

  return {render, close, open};
})();
