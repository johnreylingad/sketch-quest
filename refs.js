/* Reference photos: pictures added in the app plus a link-shared Google Drive folder. Tags them on this device
   and runs drawing sessions from them. Uses helpers from app.js ($, esc, ask, toast, seg, runStage...). */
const Refs = (() => {
  const $ = id => document.getElementById(id);
  const K = {folder: 'sq.ref.folder', key: 'sq.ref.key', dev: 'sq.ref.dev', busy: 'sq.ref.busy', closed: 'sq.ref.closed'};
  const get = k => { try { return TEST.ls.getItem(k) || ''; } catch (e) { return ''; } };
  const set = (k, v) => { try { v ? TEST.ls.setItem(k, v) : TEST.ls.removeItem(k); } catch (e) {} };
  const API = 'https://www.googleapis.com/drive/v3/files';
  const DATA = 'sketch-quest-references.json', VECS = 'sketch-quest-reference-vectors.json';
  const dev = () => { let d = get(K.dev); if (!d) { d = Math.random().toString(36).slice(2, 10); set(K.dev, d); } return d; };

  /* ---------- storage on this device ---------- */
  const db = (() => {
    let p = null;
    const open = () => p || (p = new Promise((res, rej) => {
      const r = indexedDB.open('sketchquest-refs', 1);
      r.onupgradeneeded = () => { for (const s of ['recs', 'vecs', 'thumbs', 'tags', 'kv']) r.result.createObjectStore(s, {keyPath: 'id'}); };
      r.onsuccess = () => res(r.result); r.onerror = () => { p = null; rej(r.error); };
    }));
    const tx = async (store, mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(store, mode), o = fn(t.objectStore(store)); t.oncomplete = () => res(o && o.result); t.onerror = t.onabort = () => rej(t.error); }); };
    const by = {};
    for (const s of ['recs', 'vecs', 'thumbs', 'tags', 'kv']) by[s] = TEST.layer({
      put: v => tx(s, 'readwrite', o => { for (const x of [].concat(v)) o.put(x); }),
      get: id => tx(s, 'readonly', o => o.get(id)),
      del: id => tx(s, 'readwrite', o => o.delete(id)),
      all: () => tx(s, 'readonly', o => o.getAll())
    });
    return {put: (s, v) => by[s].put(v), get: (s, id) => by[s].get(id), del: (s, id) => by[s].del(id), all: s => by[s].all()};
  })();

  /* Pictures added in the app: {id, name, ts, blob, dir, move, driveId, src}. `move` means its
     folder changed and Drive doesn't know yet. They have their own database, so adding it
     never has to wait for another open tab. `ups` holds the same entries without the picture itself. */
  const upDb = (() => {
    let p = null;
    const open = () => p || (p = new Promise((res, rej) => {
      const r = indexedDB.open('sketchquest-ref-uploads', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('ups', {keyPath: 'id'});
      r.onsuccess = () => res(r.result); r.onerror = () => { p = null; rej(r.error); };
    }));
    const tx = async (mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction('ups', mode), o = fn(t.objectStore('ups')); t.oncomplete = () => res(o.result); t.onerror = t.onabort = () => rej(t.error); }); };
    return TEST.layer({put: v => tx('readwrite', o => o.put(v)), get: id => tx('readonly', o => o.get(id)), del: id => tx('readwrite', o => o.delete(id)), all: () => tx('readonly', o => o.getAll())});
  })();
  const ups = new Map();
  const keep = ({blob, ...u}) => ups.set(u.id, u);

  /* recs: what you did with each picture. {id, g: tag ids, r: reviewed, t: time of last tag edit,
     f: favorite, ft: its time, p: folder you moved it to when it's from the shared folder, or null, pt: its time, h: id of the copy shown instead of this one, ht: its time, c: {device: times drawn}, l: last drawn}. Counts are kept per device
     so that two devices drawing the same picture add up instead of overwriting each other. */
  const recs = new Map(), vecs = new Map(), tags = new Map(), thumbUrl = new Map();
  /* Drawn counts from before `resetAt` no longer count, on any device. */
  let resetAt = 0;
  const presets = new Map(); // your own: {id, name, steps: [[pictures, seconds]], f: filters or null, t: time of last edit, del}
  let names = {}; // folder names that differ from Drive's: {path: {n: name, t: time}}
  const apart = new Set(), sigs = new Map(); // pairs you said are different pictures; what each picture looks like
  let files = [], shared = [], ready = null, listed = false, loadErr = '';
  function combine() { // files: everything in the library, newest first
    for (const f of shared) { if (f.home == null) f.home = f.dir || ''; const p = rec(f.id).p; f.dir = p == null ? f.home : p; } // home: its folder on Drive
    const onDrive = new Set([...ups.values()].map(u => u.driveId));
    const l = [...[...ups.values()].map(u => ({id: u.id, name: u.name, at: new Date(u.ts).toISOString(), link: '', dir: u.dir || '', sha: u.sha || '', up: true})), ...shared.filter(f => !onDrive.has(f.id))], ids = new Set(l.map(f => f.id));
    files = l.filter(f => !standIn(f.id, ids)).sort((a, b) => a.at < b.at ? 1 : -1); hiddenN = l.length - files.length;
  }
  let hiddenN = 0;
  /* Whether another copy stands in for this picture. If that copy is gone, this one shows again. */
  function standIn(id, ids) {
    const seen = [id]; let x = rec(id).h;
    while (x && ids.has(x)) { const i = seen.indexOf(x); if (i >= 0) return id !== seen.slice(i).sort()[0]; seen.push(x); x = rec(x).h; }
    return seen.length > 1;
  }
  const blank = id => ({id, g: [], r: 0, t: 0, f: 0, ft: 0, p: null, pt: 0, h: '', ht: 0, c: {}, l: 0});
  const rec = id => { let r = recs.get(id); if (!r) recs.set(id, r = blank(id)); return r; };
  const drawn = id => Object.values(rec(id).c).reduce((a, b) => a + b, 0);
  const liveTags = () => [...tags.values()].filter(t => !t.del);
  const hasTag = (id, tag) => rec(id).g.includes(tag);
  const tagVecs = t => (t.v || []).map(RefScore.dec);
  const forScoring = () => liveTags().map(t => ({id: t.id, vecs: t.v ? tagVecs(t) : null}));

  function init() {
    return ready || (ready = (async () => {
      for (const t of REF_TAGS) tags.set(t.id, {id: t.id, name: t.name, group: t.group, t: 0, del: 0});
      try {
        for (const r of await db.all('recs')) recs.set(r.id, {...blank(r.id), ...r});
        for (const v of await db.all('vecs')) if (v.m === REF_MODEL) vecs.set(v.id, v.v);
        for (const t of await db.all('tags')) tags.set(t.id, t);
        const f = await db.get('kv', 'files'); if (f && f.folder === get(K.folder)) shared = f.v;
        resetAt = ((await db.get('kv', 'reset')) || {}).v || 0;
        for (const p of ((await db.get('kv', 'presets')) || {}).v || []) presets.set(p.id, p);
        names = ((await db.get('kv', 'names')) || {}).v || {}; ((await db.get('kv', 'apart')) || {v: []}).v.forEach(x => apart.add(x));
        dirMoves = ((await db.get('kv', 'dirmoves')) || {}).v || [];
        (await upDb.all()).forEach(keep);
      } catch (e) { loadErr = 'This browser is blocking storage, so tags and counts can\'t be saved here.'; }
      combine();
    })());
  }
  function saveRecs(ids) { db.put('recs', ids.map(rec)).catch(() => {}); syncSoon(); }
  function saveTag(t) { t.t = Date.now(); tags.set(t.id, t); db.put('tags', t).catch(() => {}); syncSoon(); }
  function setTag(ids, tag, on) {
    const now = Date.now(), ch = ids.filter(id => hasTag(id, tag) !== on);
    for (const id of ch) { const r = rec(id); r.g = on ? [...r.g, tag] : r.g.filter(x => x !== tag); r.t = now; }
    if (ch.length) saveRecs(ch);
  }
  function setReviewed(ids) { const now = Date.now(); for (const id of ids) { const r = rec(id); r.r = 1; r.t = now; } saveRecs(ids); }
  function setFav(id, on) { const r = rec(id); r.f = on ? 1 : 0; r.ft = Date.now(); saveRecs([id]); }
  function markDrawn(id, at) { const r = rec(id), d = dev(); r.c[d] = (r.c[d] || 0) + 1; r.l = Math.max(r.l, at); saveRecs([id]); }

  /* A picture's record with the counts from before the reset at time `at` taken out. How often it was drawn after
     that isn't known, so a picture drawn since then, on a device that hadn't heard of the reset, counts once. */
  const afterReset = (r, at) => ({...r, c: r.l > at ? {since: 1} : {}, l: r.l > at ? r.l : 0});
  function applyReset(at) {
    resetAt = at; const ch = [];
    for (const [id, r] of recs) if (r.l || Object.keys(r.c).length) { const x = afterReset(r, at); recs.set(id, x); ch.push(x); }
    return Promise.all([db.put('kv', {id: 'reset', v: at}), db.put('recs', ch)]);
  }
  async function resetCounts() {
    await init(); const n = [...recs.keys()].filter(drawn).length;
    if (!n) return toast('No drawn counts to reset');
    ask('Reset drawn counts?', `${n} picture${n === 1 ? ' goes' : 's go'} back to "Never drawn", here and on your other devices that sync through Google Drive. Pictures, folders, tags, favorites and presets stay. Your streak and stats don't change.`, () => {
      applyReset(Date.now()).catch(() => {}); syncSoon(); draw(); toast('Drawn counts reset');
    }, 'Reset');
  }

  /* ---------- the shared Drive folder ---------- */
  const configured = () => !!(get(K.folder) && get(K.key));
  function parseFolder(s) {
    s = s.trim(); const m = s.match(/folders\/([\w-]{10,})/) || s.match(/[?&]id=([\w-]{10,})/) || s.match(/^([\w-]{15,})$/);
    return m ? m[1] : '';
  }
  async function gget(url) {
    let res; try { res = await fetch(url); } catch (e) { const x = new Error('Could not reach Google Drive. Check your connection.'); x.net = true; throw x; }
    if (res.ok) return res;
    let m = ''; try { m = (await res.json()).error.message || ''; } catch (e) {}
    let msg = 'Google Drive said: ' + (m || res.status);
    if (/API key not valid|API_KEY_INVALID/i.test(m)) msg = 'Google says that API key isn\'t valid. Check that you copied all of it.';
    else if (/referer|referrer/i.test(m)) msg = 'That API key doesn\'t allow this website. Add this site under the key\'s website restrictions.';
    else if (/has not been used|disabled|blocked/i.test(m)) msg = 'The Google Drive API isn\'t allowed for that key yet. Turn on the Drive API in the same project, wait a few minutes and try again.';
    else if (res.status === 404) msg = 'That folder can\'t be opened. Set it to "Anyone with the link" in Google Drive.';
    else if (res.status === 403 || res.status === 429) msg = 'Google Drive is limiting downloads right now. Try again in a while.';
    const x = new Error(msg); x.status = res.status; throw x;
  }
  async function listFolder(folder, key) {
    // reading the folder first tells apart "not shared" and "empty"
    const f = await (await gget(`${API}/${folder}?fields=id,mimeType&key=${encodeURIComponent(key)}`)).json();
    if (f.mimeType !== 'application/vnd.google-apps.folder') throw new Error('That link is a file, not a folder.');
    const out = [], todo = [[folder, []]], seen = new Set([folder]);
    while (todo.length) {
      const [id, path] = todo.shift(); let page = '';
      do {
        const q = encodeURIComponent(`'${id}' in parents and trashed=false`);
        const r = await (await gget(`${API}?q=${q}&pageSize=1000&fields=nextPageToken,files(id,name,mimeType,createdTime,thumbnailLink,sha256Checksum)&key=${encodeURIComponent(key)}${page ? '&pageToken=' + encodeURIComponent(page) : ''}`)).json();
        for (const x of r.files || []) {
          if (x.mimeType === 'application/vnd.google-apps.folder') { if (path.length < 6 && x.name !== '__MACOSX' && !seen.has(x.id)) { seen.add(x.id); todo.push([x.id, [...path, x.name.replace(/\//g, '-')]]); } }
          else if (/^image\//.test(x.mimeType) && !x.name.startsWith('._') && !seen.has(x.id)) { seen.add(x.id); out.push({id: x.id, name: x.name, dir: path.join('/'), sha: x.sha256Checksum || '', at: x.createdTime, link: /^https:\/\//.test(x.thumbnailLink || '') ? x.thumbnailLink : ''}); }
        }
        page = r.nextPageToken || '';
      } while (page);
    }
    return out.sort((a, b) => a.at < b.at ? 1 : -1);
  }
  let refreshing = null;
  function refresh(verbose) {
    if (refreshing) return refreshing;
    return refreshing = (async () => {
      await init(); if (!configured()) { listed = true; return draw(); }
      status('Checking your folder...');
      try {
        const folder = get(K.folder), old = new Set(shared.map(f => f.id)), list = await listFolder(folder, get(K.key));
        shared = list; combine(); listed = true; loadErr = '';
        db.put('kv', {id: 'files', folder, v: list}).catch(() => {});
        const n = list.filter(f => !old.has(f.id)).length;
        if (verbose || (n && old.size)) toast(n ? `${n} new reference${n === 1 ? '' : 's'}` : 'No new references');
      } catch (e) { loadErr = e.message; }
      status(''); draw();
    })().finally(() => { refreshing = null; });
  }

  const sized = (f, px) => f.link ? f.link.replace(/=s\d+[^/]*$/, '') + '=s' + px : '';
  const media = f => `${API}/${encodeURIComponent(f.id)}?alt=media&key=${encodeURIComponent(get(K.key))}`;
  const original = async f => { if (!f.up) return (await gget(media(f))).blob(); const u = await upDb.get(f.id); if (!u) throw new Error('This picture was deleted.'); return u.blob; };
  let linkReadable = true; // Google's preview links can be shown, but not always read by scripts
  async function pixels(f, px) {
    if (f.link && linkReadable) {
      try { const r = await fetch(sized(f, px), {referrerPolicy: 'no-referrer'}); if (r.ok) return decode(await r.blob()); }
      catch (e) { if (navigator.onLine !== false) linkReadable = false; }
    }
    return decode(await original(f));
  }
  async function decode(blob) {
    try { return await createImageBitmap(blob); } catch (e) {}
    const u = URL.createObjectURL(blob);
    try { const i = new Image(); i.src = u; await i.decode(); return i; }
    catch (e) { const x = new Error('This picture\'s format can\'t be opened here.'); x.format = true; throw x; }
    finally { URL.revokeObjectURL(u); }
  }
  const dims = i => [i.naturalWidth || i.width, i.naturalHeight || i.height];
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; return [c, x]; }
  async function keepThumb(id, img) {
    const [w, h] = dims(img), k = Math.min(1, 400 / Math.min(w, h)), [c, x] = canvas(Math.round(w * k), Math.round(h * k));
    x.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .8)); if (!blob) return;
    if (!thumbUrl.has(id)) thumbUrl.set(id, URL.createObjectURL(blob));
    db.put('thumbs', {id, blob}).catch(() => {});
  }
  function modelInput(img) {
    const S = 256, [w, h] = dims(img), k = S / Math.min(w, h), [, x] = canvas(S, S);
    x.drawImage(img, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k);
    return x.getImageData(0, 0, S, S).data;
  }
  /* Puts a picture into an <img>: saved copy, then Google's preview, then the file itself. */
  async function paint(img, f, px, done) {
    const small = px <= 400, tries = [];
    const saved = async () => { if (!thumbUrl.has(f.id)) { const t = await db.get('thumbs', f.id).catch(() => null); if (t && !thumbUrl.has(f.id)) thumbUrl.set(f.id, URL.createObjectURL(t.blob)); } return thumbUrl.get(f.id); };
    if (small) tries.push(saved);
    if (f.link) tries.push(async () => sized(f, px));
    tries.push(async () => { const b = await original(f); const u = URL.createObjectURL(b); setTimeout(() => URL.revokeObjectURL(u), 60000); return u; });
    if (!small) tries.push(saved);
    img.referrerPolicy = 'no-referrer';
    for (const t of tries) {
      let u = null; try { u = await t(); } catch (e) {}
      if (!u) continue;
      const ok = await new Promise(r => { img.onload = () => r(true); img.onerror = () => r(false); img.src = u; });
      if (ok) { if (done) done(true); return; }
    }
    if (done) done(false);
  }

  /* ---------- the picture model ---------- */
  const AI = (() => {
    let w = null, n = 0, idle = null; const wait = new Map();
    const stop = err => { if (w) w.terminate(); w = null; clearTimeout(idle); for (const p of wait.values()) p.rej(err || new Error('Stopped')); wait.clear(); };
    function run(job, args) {
      if (!w) {
        w = new Worker('ref-worker.js', {type: 'module'});
        w.onmessage = e => { const p = wait.get(e.data.id); if (!p) return; wait.delete(e.data.id); e.data.err ? p.rej(new Error(e.data.err)) : p.res(e.data.r); if (!wait.size) { clearTimeout(idle); idle = setTimeout(() => stop(), 30000); } };
        w.onerror = e => { if (e.preventDefault) e.preventDefault(); stop(new Error('The tagging model could not start. Check your connection.')); };
      }
      clearTimeout(idle);
      return new Promise((res, rej) => { const id = ++n; wait.set(id, {res, rej}); w.postMessage({id, job, args: {model: REF_MODEL, ...args}}); });
    }
    return {image: px => run('image', {px}), text: phrases => run('text', {phrases})};
  })();

  let working = false, more = false, failed = new Set(), aiErr = '', prog = null;
  const waiting = () => files.filter(f => !vecs.has(f.id) && !failed.has(f.id));
  function suggestFor(id) {
    const r = rec(id); if (r.t || !vecs.has(id)) return false; // never touch tags you've edited
    r.g = RefScore.suggest(RefScore.dec(vecs.get(id)), forScoring()); r.t = 1; return true;
  }
  async function analyze(force) {
    if (working) { more = true; return; }
    const byVec = files.filter(f => suggestFor(f.id)).map(f => f.id); if (byVec.length) saveRecs(byVec);
    const todo = waiting(); if (!todo.length) { draw(); return; }
    // If the browser closed the app while the model was starting, don't walk into the same crash again.
    if (get(K.busy) && !force) { aiErr = 'Tagging didn\'t finish last time on this device.'; draw(); return; }
    working = true; aiErr = ''; let inRow = 0, i = 0;
    for (const f of todo) {
      prog = {i, n: todo.length}; paintStatus();
      let step = 'picture';
      try {
        const img = await pixels(f, 800); await keepThumb(f.id, img);
        const px = modelInput(img); if (img.close) img.close();
        step = 'model'; set(K.busy, '1');
        const v = RefScore.enc(await AI.image(px)); set(K.busy, '');
        vecs.set(f.id, v); vecsDirty = true; db.put('vecs', {id: f.id, m: REF_MODEL, v}).catch(() => {});
        if (suggestFor(f.id)) saveRecs([f.id]);
        inRow = 0;
      } catch (e) {
        if (step === 'model') { set(K.busy, ''); aiErr = 'Tag suggestions couldn\'t load. ' + (navigator.onLine === false ? 'You\'re offline.' : 'You can still tag by hand.'); break; }
        if (e.net || e.status) { if (++inRow >= 3) { aiErr = e.message; break; } } else failed.add(f.id);
      }
      i++; if (i % 12 === 0) draw();
    }
    working = false; prog = null; draw(); syncSoon();
    findDupes().catch(() => {}); // previews are here now, also for the shared folder
    if (more) { more = false; if (!aiErr) analyze(); } // pictures were added in the meantime
  }

  /* ---------- pictures added in the app ---------- */
  const moving = () => [...ups.values()].filter(u => u.move && u.driveId).length;
  const pending = () => [...ups.values()].filter(u => !u.driveId).length;
  const sha = async f => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
  /* `anyway` holds files to add even though they look like a picture you have: file -> that picture's id. */
  async function add(list, base = dir, anyway = new Map()) {
    await init(); let moved = 0; const alike = [];
    status('Getting ready…'); await learn(); status('');
    const into = f => [base, dirOf(f)].filter(Boolean).join('/');
    const n = await addFiles(list, async () => new Set([...[...ups.values()].flatMap(u => [u.src, u.sha]), ...shared.map(x => x.sha)].filter(Boolean)), async (f, s, src, hash) => {
      const twin = anyway.has(f) ? '' : await twinOf(s.canvas); if (twin) { alike.push([f, twin]); return false; }
      const u = {id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: plainName(f) || 'Reference', ts: Date.now(), blob: s.blob, dir: into(f), driveId: '', src, sha: hash || ''};
      await upDb.put(u); keep(u); await keepThumb(u.id, s.canvas); setSig(u.id, RefSame.sig(s.canvas));
      if (anyway.has(f)) keepApart([u.id, anyway.get(f)]);
    }, status, async (keys, f) => { // added loose before, and now again with its folder
      const old = [...ups.values()].find(u => keys.includes(u.src) || keys.includes(u.sha)); if (!old || old.dir || !into(f)) return;
      await patch(old.id, u => { u.dir = into(f); u.move = 1; }); moved++;
    }, sha);
    if (alike.length) showAlike(alike, base);
    if (!n && !moved) return;
    editing = false; combine(); draw(); syncUps(); analyze();
  }
  const gone = new Set(); // deleted during this visit, so a sync already under way doesn't bring them back
  async function drop(id) { gone.add(id); await upDb.del(id); ups.delete(id); thumbUrl.delete(id); db.del('thumbs', id).catch(() => {}); sigs.delete(id); db.del('kv', 'sig:' + id).catch(() => {}); }
  let upBusy = null, upAgain = false, upErr = '';
  let dirMoves = []; // folders moved or renamed here that Drive doesn't know about yet: [[from, to], ...], in order
  const keepMoves = () => db.put('kv', {id: 'dirmoves', v: dirMoves}).catch(() => {});
  /* Sends new pictures to Drive, and takes in what was added or deleted on other devices. */
  function syncUps() {
    if (!Drive.token()) return Promise.resolve();
    if (upBusy) { upAgain = true; return upBusy; }
    return upBusy = doSyncUps().finally(() => { upBusy = null; draw(); if (upAgain) { upAgain = false; syncUps(); } });
  }
  async function doSyncUps() {
    await init(); let got = 0; const made = new Map();
    try {
      const todo = new Map(), moves = [];
      while (dirMoves.length) {
        const [from, to] = dirMoves[0];
        // if Drive refuses, the pictures still move one by one below
        try { await Drive.moveRefDir(from, to); } catch (e) { if (e.auth || e.message === 'Failed to fetch') throw e; }
        dirMoves.shift(); keepMoves();
      }
      for (const f of await Drive.listRefs()) {
        const id = (f.appProperties || {}).sq, mine = ups.get(id); if (!id) continue;
        if (f.trashed) { if (mine && mine.driveId === f.id) await drop(id); }
        else if (!mine) { if (!gone.has(id)) todo.set(id, f); }
        else if (!mine.driveId) await linkUp(id, f.id); // uploaded before, but the answer got lost
        else if (mine.driveId === f.id && mine.move) moves.push([id, f]);
        else if (mine.driveId === f.id && (f.description || '') !== (mine.dir || '')) await patch(id, u => { if (!u.move) u.dir = f.description || ''; });
      }
      const move1 = async ([id, f]) => { const u = ups.get(id); if (!u) return; const d = u.dir || ''; await Drive.moveRef(f, d, made); await patch(id, x => { if ((x.dir || '') === d) x.move = 0; }); };
      while (moves.length) { await Promise.all(moves.splice(0, 4).map(move1)); paintInfo(); }
      for (const [id, f] of todo) {
        const blob = await Drive.download(f.id); if (gone.has(id)) continue;
        const u = {id, name: f.name.replace(/\.jpg$/, ''), ts: Date.parse(f.createdTime) || Date.now(), blob, dir: f.description || '', sha: f.appProperties.sha || '', driveId: f.id};
        await upDb.put(u); keep(u); try { await keepThumb(id, await decode(blob)); } catch (e) {}
        if (++got % 12 === 0) { combine(); draw(); }
      }
      for (const u of [...ups.values()].filter(x => !x.driveId)) {
        const full = await upDb.get(u.id); if (!full) continue;
        const f = await Drive.uploadRef(full.blob, u.name + '.jpg', u.id, full.dir || '', made, u.sha);
        if (ups.has(u.id)) await linkUp(u.id, f.id); else await Drive.trash(f.id); // deleted during the upload
        paintInfo();
      }
      upErr = '';
    } catch (e) { upErr = e.auth ? '' : e.message === 'Failed to fetch' ? 'Could not reach Google Drive.' : e.message; }
    combine(); if (got) { analyze(); findDupes().catch(() => {}); }
  }
  let patching = Promise.resolve(); // one at a time, so two changes to a picture don't undo each other
  const patch = (id, change) => { const p = patching.then(async () => { const u = await upDb.get(id); if (!u || !ups.has(id)) return; change(u); await upDb.put(u); keep(u); }); patching = p.catch(() => {}); return p; };
  const linkUp = (id, driveId) => patch(id, u => { u.driveId = driveId; });
  function removeUps(ids, then) {
    const n = ids.length, onDrive = ids.some(id => (ups.get(id) || {}).driveId);
    ask(n === 1 ? 'Delete this picture?' : `Delete ${n} pictures?`, onDrive ? `Removed from all your devices. Google Drive keeps ${n === 1 ? 'it' : 'them'} in its trash for 30 days.` : 'This can\'t be undone.', async () => {
      try {
        if (onDrive && !Drive.token()) await Drive.connect();
        for (const id of ids) { const u = ups.get(id); if (!u) continue; if (u.driveId) await Drive.trash(u.driveId); await drop(id); }
        combine(); toast('Deleted'); then();
      } catch (e) { combine(); toast(e.message); }
      draw();
    }, 'Delete');
  }

  /* ---------- sync through the app's own files in Drive ---------- */
  let vecsDirty = false, syncT = null, syncing = false, again = false, syncErr = '';
  function mergeRec(a, b) {
    const tag = b.t > a.t ? b : a, fav = b.ft > a.ft ? b : a, hid = (b.ht || 0) > (a.ht || 0) ? b : a, put = (b.pt || 0) > (a.pt || 0) ? b : a, c = {...a.c};
    for (const d in b.c) c[d] = Math.max(c[d] || 0, b.c[d]);
    return {id: a.id, g: [...tag.g], r: tag.r, t: tag.t, f: fav.f, ft: fav.ft, p: put.p == null ? null : put.p, pt: put.pt || 0, h: hid.h || '', ht: hid.ht || 0, c, l: Math.max(a.l, b.l)};
  }
  function clean(id, r) { // a synced file could be damaged, so only take what has the right shape
    const n = x => Number.isFinite(x) ? x : 0, c = {};
    if (!r || typeof r !== 'object') return null;
    for (const d in r.c || {}) if (n(r.c[d]) > 0) c[d] = r.c[d];
    return {id, g: Array.isArray(r.g) ? r.g.filter(x => typeof x === 'string') : [], r: r.r ? 1 : 0, t: n(r.t), f: r.f ? 1 : 0, ft: n(r.ft), p: typeof r.p === 'string' ? r.p : null, pt: n(r.pt), h: typeof r.h === 'string' ? r.h : '', ht: n(r.ht), c, l: n(r.l)};
  }
  const stable = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
  const snapshot = () => ({v: 1, reset: resetAt, presets: [...presets.values()], names, apart: [...apart].sort(), recs: Object.fromEntries([...recs.values()].filter(r => r.t || r.ft || r.l || r.ht || r.pt).map(({id, ...r}) => [id, r])), tags: [...tags.values()].filter(t => t.t)});
  function syncSoon() { if (!Drive.token()) return; clearTimeout(syncT); syncT = setTimeout(sync, 5000); }
  async function sync() {
    await init();
    if (!Drive.token()) return; if (syncing) { again = true; return; }
    syncing = true; clearTimeout(syncT);
    try {
      const far = await Drive.loadJson(DATA);
      if (far && far.recs) {
        const ch = [], farReset = Number.isFinite(far.reset) ? far.reset : 0;
        if (farReset > resetAt) await applyReset(farReset);
        for (const id in far.recs) { let b = clean(id, far.recs[id]); if (!b) continue; if (farReset < resetAt) b = afterReset(b, resetAt); const a = recs.get(id) || blank(id), m = mergeRec(a, b); if (stable(m) !== stable(a)) { recs.set(id, m); ch.push(m); } }
        if (ch.length) await db.put('recs', ch);
        for (const t of Array.isArray(far.tags) ? far.tags : []) {
          if (!t || typeof t.id !== 'string' || typeof t.name !== 'string') continue;
          const a = tags.get(t.id); if (!a || t.t > a.t) { const x = {id: t.id, name: t.name, group: REF_GROUPS.includes(t.group) ? t.group : 'My tags', t: +t.t || 1, del: t.del ? 1 : 0}; if (Array.isArray(t.v)) x.v = t.v.filter(s => typeof s === 'string'); tags.set(t.id, x); await db.put('tags', x); }
        }
      }
      let newer = false;
      for (const x of far && Array.isArray(far.presets) ? far.presets : []) { const p = cleanPreset(x), a = p && presets.get(p.id); if (p && (!a || p.t > a.t)) { presets.set(p.id, p); newer = true; } }
      if (newer) await db.put('kv', {id: 'presets', v: [...presets.values()]});
      for (const d in far && far.names && typeof far.names === 'object' ? far.names : {}) { const x = far.names[d]; if (x && typeof x.n === 'string' && x.t > ((names[d] || {}).t || 0)) { names[d] = {n: x.n.slice(0, 80), t: +x.t || 1}; await db.put('kv', {id: 'names', v: names}); } }
      const pairs = (far && Array.isArray(far.apart) ? far.apart : []).filter(x => typeof x === 'string' && !apart.has(x));
      if (pairs.length) { pairs.forEach(x => apart.add(x)); await db.put('kv', {id: 'apart', v: [...apart]}); }
      combine(); // a copy may have been hidden on another device
      const mine = snapshot();
      if (stable(mine) !== stable(far) && (far || Object.keys(mine.recs).length || mine.tags.length || presets.size || apart.size || Object.keys(names).length)) await Drive.saveJson(DATA, mine);
      // the picture vectors are bigger and never change, so they have their own file
      if (vecsDirty || waiting().length) {
        const fv = await Drive.loadJson(VECS), add = []; const theirs = fv && fv.m === REF_MODEL && fv.v ? fv.v : {};
        for (const id in theirs) if (!vecs.has(id) && typeof theirs[id] === 'string') { vecs.set(id, theirs[id]); add.push({id, m: REF_MODEL, v: theirs[id]}); }
        if (add.length) await db.put('vecs', add);
        if ([...vecs.keys()].some(id => !theirs[id])) await Drive.saveJson(VECS, {m: REF_MODEL, v: Object.fromEntries(vecs)});
        vecsDirty = false;
      }
      syncErr = '';
      if (!$('sheet').hidden) paintInfo(); else draw();
    } catch (e) { syncErr = e.auth ? '' : e.message; paintInfo(); }
    syncing = false; if (again) { again = false; syncSoon(); }
  }

  /* ---------- tags ---------- */
  const squash = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
  const stem = s => { const x = squash(s), y = x.replace(/(ings?|ies|es|ed|s|y|e)$/, ''); return y.length > 2 ? y : x; };
  const tagByName = s => liveTags().find(t => squash(t.name) === squash(s));
  const similarTag = s => liveTags().find(t => stem(t.name) === stem(s));
  /* Finds or makes a tag, then calls then(tag, isNew). Asks first when a very similar one exists. */
  function wantTag(name, then) {
    name = name.trim().replace(/\s+/g, ' ').slice(0, 40); if (!squash(name)) return;
    const same = tagByName(name); if (same) return then(same, false);
    const make = () => {
      let id = squash(name); const old = tags.get(id);
      if (old && old.del && squash(old.name) === squash(name)) { old.del = 0; saveTag(old); return then(old, true); }
      if (old) id += Math.random().toString(36).slice(2, 6);
      const t = {id, name, group: 'My tags', del: 0}; saveTag(t); then(t, true);
    };
    const near = similarTag(name);
    if (near) ask(`Use "${near.name}" instead?`, `You already have a tag called "${near.name}". Using it keeps your library tidy.`, () => then(near, false), `Use ${near.name}`, make, `Make "${name}"`);
    else make();
  }
  const starterOf = t => { const s = REF_TAGS.find(x => x.id === t.id); return s && s.name === t.name ? s : null; };
  async function scorer(t) {
    const s = starterOf(t); if (s) return {f: v => RefScore.starter(v, s), min: s.min};
    if (!t.v) {
      const out = await AI.text(refPhrases(t.name)); t.v = out.map(RefScore.enc); saveTag(t);
    }
    const tv = tagVecs(t); return {f: v => RefScore.custom(v, tv), min: RefScore.CUSTOM_MIN};
  }
  async function findMatches(t) {
    sheet(`Find "${t.name}"`, '<p class="mut" id="fm-msg">Looking through your library...</p><p class="small mut">The first search on a device downloads about 50 MB, so Wi-Fi is best. It\'s quick after that.</p>');
    const mine = sheetNo;
    let sc; try { sc = await scorer(t); } catch (e) { if (sheetNo === mine) sheet(`Find "${t.name}"`, '<p class="mut">The search model couldn\'t load. Check your connection and try again. The tag is saved, so you can still add it by hand.</p>'); return; }
    if (sheetNo !== mine) return;
    const seen = files.filter(f => vecs.has(f.id)), left = files.length - seen.length;
    const cand = seen.filter(f => !hasTag(f.id, t.id)).map(f => ({f, p: sc.f(RefScore.dec(vecs.get(f.id)))})).sort((a, b) => b.p - a.p);
    const good = cand.filter(c => c.p >= sc.min), maybe = cand.filter(c => c.p < sc.min).slice(0, 24), on = new Set(good.map(c => c.f.id));
    const card = c => `<button class="rf ${on.has(c.f.id) ? 'sel' : ''}" data-id="${esc(c.f.id)}" aria-pressed="${on.has(c.f.id)}"><img alt="${esc(c.f.name)}"><span class="pick"><svg><use href="#i-check"/></svg></span></button>`;
    sheet(`Find "${t.name}"`, `<p>${good.length ? `${good.length} likely match${good.length === 1 ? '' : 'es'}. Untick any that are wrong.` : 'No likely matches. You can tick any that fit below.'}${left ? ` <span class="mut">${left} picture${left === 1 ? ' hasn\'t' : 's haven\'t'} been looked at yet.</span>` : ''}</p>
      <div class="grid">${good.map(card).join('')}</div>${maybe.length ? `<h3 class="mt">Less likely</h3><div class="grid">${maybe.map(card).join('')}</div>` : ''}`, '<button class="btn pri" id="fm-go"></button>');
    const lab = () => { $('fm-go').textContent = on.size ? `Tag ${on.size} picture${on.size === 1 ? '' : 's'}` : 'Tick pictures to tag'; $('fm-go').disabled = !on.size; }; lab();
    fill($('sh-b'), [...good, ...maybe].map(c => c.f));
    $('sh-b').querySelectorAll('.rf').forEach(b => b.onclick = () => { const id = b.dataset.id, s = !on.has(id); s ? on.add(id) : on.delete(id); b.classList.toggle('sel', s); b.setAttribute('aria-pressed', s); lab(); });
    $('fm-go').onclick = () => { setTag([...on], t.id, true); toast(`Tagged ${on.size} with "${t.name}"`); closeSheet(); };
  }

  /* ---------- sheet ---------- */
  let sheetNo = 0, onClose = null;
  function sheet(title, body, foot) {
    sheetNo++; onClose = null; $('sh-t').textContent = title; $('sh-b').innerHTML = body; $('sh-f').innerHTML = foot || ''; $('sh-f').hidden = !foot;
    const was = $('sheet').hidden; $('sheet').hidden = false; $('sh-b').scrollTop = 0; document.body.style.overflow = 'hidden'; if (was) $('sh-x').focus();
  }
  function closeSheet() { if ($('sheet').hidden) return; sheetNo++; $('sheet').hidden = true; $('sh-b').innerHTML = ''; document.body.style.overflow = ''; const f = onClose; onClose = null; if (f) f(); draw(); }
  $('sh-x').onclick = closeSheet;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('sheet').hidden && $('modal').hidden) closeSheet(); });

  /* ---------- tag editor, for one picture or many ---------- */
  function tagEditor(el, ids) {
    let q = '';
    const count = t => ids.filter(id => hasTag(id, t.id)).length;
    const chip = t => { const n = count(t), all = n === ids.length; return `<button class="tc ${all ? 'in' : n ? 'some' : ''}" data-t="${esc(t.id)}" aria-pressed="${all ? 'true' : n ? 'mixed' : 'false'}">${esc(t.name)}${n && !all ? ` <small>${n}</small>` : ''}</button>`; };
    el.innerHTML = `<div class="tcur"></div><form class="tadd"><input placeholder="Type a tag" aria-label="Type a tag" maxlength="40" autocomplete="off" autocapitalize="off"><button class="btn">Add</button></form><div class="tall"></div>`;
    const input = el.querySelector('input');
    const bind = () => el.querySelectorAll('.tc').forEach(b => b.onclick = () => { const t = tags.get(b.dataset.t); setTag(ids, t.id, count(t) !== ids.length); paint2(); });
    function paint2() {
      const L = liveTags(), cur = L.filter(count), hit = L.filter(t => squash(t.name).includes(squash(q)));
      el.querySelector('.tcur').innerHTML = `<div class="tgroup"><b>Tags on ${ids.length === 1 ? 'this picture' : `these ${ids.length} pictures`}. Tap to ${ids.length === 1 ? 'remove' : 'change'}</b><div class="tchips">${cur.map(chip).join('') || '<span class="mut small">None yet</span>'}</div></div>`;
      el.querySelector('.tall').innerHTML = REF_GROUPS.map(g => { const l = hit.filter(t => t.group === g && !(count(t) === ids.length)); return l.length ? `<div class="tgroup"><b>${g}</b><div class="tchips">${l.map(chip).join('')}</div></div>` : ''; }).join('') || (q ? `<p class="small mut mt">No tag called "${esc(q)}" yet. Tap Add to make it.</p>` : '');
      bind();
    }
    input.oninput = () => { q = input.value; paint2(); };
    el.querySelector('form').onsubmit = e => { e.preventDefault(); wantTag(input.value, (t, isNew) => {
      setTag(ids, t.id, true); q = input.value = ''; paint2();
      if (isNew) ask(`Look for more "${t.name}"?`, 'The app can search your whole library for pictures that fit this new tag. You confirm them before they\'re tagged.', () => findMatches(t), 'Search library', null, 'Not now');
    }); };
    paint2();
  }

  /* ---------- one picture ---------- */
  const ago = ts => { if (!ts) return ''; const d = daysBetween(ymd(new Date(ts)), today()); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : 'on ' + new Date(ts).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'}); };
  function openRef(id) {
    const list = filtered(), i = list.findIndex(f => f.id === id), f = files.find(x => x.id === id); if (!f) return;
    // moving on uses the order you were looking at, even when the change takes this picture out of the filter
    const next = i >= 0 ? list[i + 1] : null, prev = i > 0 ? list[i - 1] : null, r = rec(id), n = drawn(id);
    sheet(f.name, `<div class="rfv"><div><div class="big1"><img alt="${esc(f.name)}"></div></div><div>
      <p><b>${n ? `Drawn ${n}\u00d7` : 'Never drawn'}</b>${n ? `<span class="mut">, last ${ago(r.l)}</span>` : ''}</p>
      ${f.dir ? `<p class="mut small">Folder: ${esc(dirNames(f.dir).join(' / '))}</p>` : ''}
      <div class="row"><button class="btn" id="rv-fav" aria-pressed="${!!r.f}"></button><button class="btn" id="rv-move">Move</button><button class="btn" id="rv-draw">Draw this</button></div>
      <div id="rv-tags"></div></div></div>`,
      `<button class="btn" id="rv-prev" ${prev ? '' : 'disabled'}>Previous</button><button class="btn" id="rv-next" ${next ? '' : 'disabled'}>Next</button>${f.up ? '<button class="btn" id="rv-del">Delete</button>' : ''}${r.r ? '' : '<button class="btn pri" id="rv-ok">Tags look right</button>'}`);
    paint($('sh-b').querySelector('.big1 img'), f, 1200, ok => { if (!ok) toast('This picture couldn\'t be loaded'); });
    const fav = () => { const on = !!rec(id).f; $('rv-fav').textContent = on ? 'Remove favorite' : 'Add to favorites'; $('rv-fav').setAttribute('aria-pressed', on); }; fav();
    $('rv-fav').onclick = () => { setFav(id, !rec(id).f); fav(); };
    $('rv-draw').onclick = () => setup([id], false);
    $('rv-move').onclick = () => openMove({ids: [id]});
    tagEditor($('rv-tags'), [id]);
    $('rv-prev').onclick = () => prev && openRef(prev.id); $('rv-next').onclick = () => next && openRef(next.id);
    if ($('rv-del')) $('rv-del').onclick = () => removeUps([id], () => next ? openRef(next.id) : closeSheet());
    if ($('rv-ok')) $('rv-ok').onclick = () => { setReviewed([id]); next ? openRef(next.id) : (toast('Reviewed'), closeSheet()); };
  }

  /* ---------- drawing sessions ---------- */
  const MODES = {gesture: {name: 'Gesture', secs: [30, 45, 60, 120], cnt: [5, 10, 20], how: 'Quick poses. Catch the movement and skip the details.'},
    short: {name: 'Short', secs: [300, 600, 900], cnt: [1, 2, 3, 5], how: 'Get the big shapes and proportions right.'},
    long: {name: 'Long', secs: [1800, 2700, 3600], cnt: [1, 2, 3], how: 'Take your time with light, shadow and detail.'}};
  const long = s => s < 60 ? s + 's' : s / 60 + ' min';
  /* ---------- presets: whole sessions that start with one tap ---------- */
  const PRESETS = [['quick', 'Quick gestures', [[10, 30]]], ['warm', 'Figure warm-up', [[10, 60]]], ['class30', 'Half-hour class', [[10, 30], [5, 60], [2, 300], [1, 600]]],
    ['class60', 'One-hour class', [[10, 30], [5, 60], [2, 300], [1, 600], [1, 1800]]], ['studies', 'Short studies', [[3, 600]]], ['study', 'One long study', [[1, 1800]]]]
    .map(([id, name, steps]) => ({id, name, steps, f: null}));
  const STEP_N = [1, 2, 3, 5, 10, 15, 20, 30], STEP_S = [30, 45, 60, 120, 180, 300, 600, 900, 1200, 1800, 2700, 3600];
  const myPresets = () => [...presets.values()].filter(p => !p.del).sort((a, b) => a.name.localeCompare(b.name));
  const total = steps => steps.reduce((a, [n, s]) => a + n * s, 0);
  const mins = s => s < 60 ? s + ' sec' : Math.round(s / 60) + ' min';
  const stepsTxt = steps => steps.map(([n, s]) => `${n} \u00d7 ${long(s)}`.replace(/ /g, '\u00a0')).join(', ');
  const filterTxt = f => [f.dir && dirName(f.dir), f.q && `"${f.q}"`, f.only !== 'all' && (SHOW.find(s => s[0] === f.only) || [])[1], ...f.inc.map(t => (tags.get(t) || {}).name), ...f.exc.map(t => tags.has(t) && 'not ' + tags.get(t).name)].filter(Boolean).join(', ');
  const curFilter = () => dir || q.trim() || only !== 'all' || inc.size || exc.size ? {dir, q: q.trim(), only, inc: [...inc], exc: [...exc]} : null;
  function cleanPreset(x) { // like clean(): a synced file could be damaged
    if (!x || typeof x.id !== 'string' || typeof x.name !== 'string' || !Array.isArray(x.steps)) return null;
    const steps = x.steps.filter(s => Array.isArray(s) && s[0] > 0 && s[0] <= 100 && s[1] > 0 && s[1] <= 36000).map(s => [Math.round(s[0]), Math.round(s[1])]).slice(0, 10), str = a => Array.isArray(a) ? a.filter(s => typeof s === 'string') : [];
    if (!steps.length) return null;
    const f = x.f && typeof x.f === 'object' ? {dir: String(x.f.dir || ''), q: String(x.f.q || ''), only: SHOW.some(s => s[0] === x.f.only) ? x.f.only : 'all', inc: str(x.f.inc), exc: str(x.f.exc)} : null;
    return {id: x.id, name: x.name.slice(0, 40), steps, f, t: Number.isFinite(x.t) ? x.t : 1, del: x.del ? 1 : 0};
  }
  function savePreset(p) { p.t = Date.now(); presets.set(p.id, p); db.put('kv', {id: 'presets', v: [...presets.values()]}).catch(() => {}); syncSoon(); }
  function startPreset(p) {
    if (p.f) { // the page shows the same pictures when you come back
      dir = p.f.dir; only = p.f.only; q = $('rf-q').value = p.f.q; shown = 60;
      inc.clear(); exc.clear(); const live = t => tags.has(t) && !tags.get(t).del; p.f.inc.filter(live).forEach(t => inc.add(t)); p.f.exc.filter(live).forEach(t => exc.add(t));
    }
    const ids = filtered().map(f => f.id), need = p.steps.reduce((a, [n]) => a + n, 0);
    if (!ids.length) { draw(); return toast(p.f ? 'No pictures match this preset\'s filters right now' : 'No pictures match these filters'); }
    if (ids.length < need) toast(`Only ${ids.length} picture${ids.length === 1 ? ' matches' : 's match'}, so some repeat`);
    begin(ids, p.steps, p.name);
  }
  /* Makes a preset, or changes one of yours. */
  function editPreset(p, steps0) {
    const isNew = !p, cur = isNew ? curFilter() : p.f; let steps = (p ? p.steps : steps0 || [[5, 60]]).map(s => [...s]), name = p ? p.name : '', keepF = !!cur;
    const opts = (l, v, f) => [...new Set([...l, v])].sort((a, b) => a - b).map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${f(x)}</option>`).join('');
    const paint4 = () => {
      sheet(isNew ? 'New preset' : 'Edit preset', `<div class="narrow"><label class="fld">Name <input id="pe-name" maxlength="40" autocomplete="off" placeholder="Like Morning hands"></label>
        <div class="fld">Steps, in order</div>${steps.map(([n, s], i) => `<div class="pstep" data-i="${i}"><select data-k="0" aria-label="Pictures in step ${i + 1}">${opts(STEP_N, n, x => `${x} picture${x === 1 ? '' : 's'}`)}</select><select data-k="1" aria-label="Time per picture in step ${i + 1}">${opts(STEP_S, s, x => long(x) + (n === 1 ? '' : ' each'))}</select><button class="btn" ${steps.length < 2 ? 'disabled' : ''} aria-label="Remove step ${i + 1}">Remove</button></div>`).join('')}
        <div class="row"><button class="btn" id="pe-add" ${steps.length > 9 ? 'disabled' : ''}>Add a step</button></div>
        ${cur ? `<label class="tog mt"><input type="checkbox" id="pe-f" ${keepF ? 'checked' : ''}> <span>Always use these filters: ${esc(filterTxt(cur) || 'deleted tags')}</span></label>` : ''}
        <p class="mt">${mins(total(steps))} in total.</p>${cur && keepF ? '' : '<p class="small mut">Uses whichever pictures are showing when you start it.</p>'}</div>`,
        `${isNew ? '' : '<button class="btn" id="pe-del">Delete</button>'}<button class="btn pri" id="pe-save">Save preset</button>`);
      const i0 = $('pe-name'); i0.value = name; i0.oninput = () => { name = i0.value; };
      $('sh-b').querySelectorAll('.pstep').forEach(r => { const i = +r.dataset.i;
        r.querySelectorAll('select').forEach(x => x.onchange = () => { steps[i][+x.dataset.k] = +x.value; paint4(); });
        r.querySelector('button').onclick = () => { steps.splice(i, 1); paint4(); }; });
      $('pe-add').onclick = () => { steps.push([1, 300]); paint4(); };
      if ($('pe-f')) $('pe-f').onchange = e => { keepF = e.target.checked; paint4(); };
      $('pe-save').onclick = () => {
        const n = name.trim().replace(/\s+/g, ' '); if (!n) { i0.focus(); return toast('Give the preset a name'); }
        savePreset({id: p ? p.id : 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: n, steps, f: keepF ? cur : null, del: 0});
        closeSheet(); toast('Preset saved');
      };
      if (p) $('pe-del').onclick = () => ask(`Delete "${p.name}"?`, 'The pictures and their counts stay.', () => { savePreset({...p, del: 1}); closeSheet(); toast('Preset deleted'); }, 'Delete');
    };
    paint4();
  }
  function drawPresets() {
    const box = $('rf-presets'), l = [...myPresets(), ...PRESETS], key = JSON.stringify([l, [...tags.values()].map(t => t.name)]);
    if (box._k === key) return; box._k = key;
    box.innerHTML = l.map((p, i) => `<div class="ps ${presets.has(p.id) ? 'mine' : ''}"><button class="go" data-i="${i}"><b>${esc(p.name)}</b><span>${stepsTxt(p.steps)}</span>${p.f ? `<span>${esc(filterTxt(p.f))}</span>` : ''}<small>${mins(total(p.steps))}</small></button>${presets.has(p.id) ? `<button class="ed" data-i="${i}" aria-label="Edit ${esc(p.name)}"><svg><use href="#i-pencil"/></svg></button>` : ''}</div>`).join('');
    box.querySelectorAll('.go').forEach(b => b.onclick = () => startPreset(l[+b.dataset.i]));
    box.querySelectorAll('.ed').forEach(b => b.onclick = () => editPreset(l[+b.dataset.i]));
  }

  /* Without `all`, ids are the pictures showing on the page. */
  function setup(ids, all) {
    if (!ids.length) return toast('No pictures match these filters');
    let takeAll = !!all;
    const paint3 = () => {
      const m = MODES[P.set.rmode] ? P.set.rmode : 'gesture', M = MODES[m], s = M.secs.includes(P.set.rsecs[m]) ? P.set.rsecs[m] : M.secs[0];
      const c = M.cnt.includes(P.set.rcnt[m]) ? P.set.rcnt[m] : M.cnt[0], n = takeAll ? ids.length : Math.min(c, ids.length);
      const opts = M.cnt.filter(x => x < ids.length), full = all || ids.length <= M.cnt[M.cnt.length - 1];
      const isAll = takeAll || n === ids.length;
      sheet('Draw from references', `<div class="narrow"><p class="mut">${ids.length} picture${ids.length === 1 ? '' : 's'} to draw from, in random order. ${M.how}</p>
        <div class="fld">Session<div class="seg" id="su-m">${Object.keys(MODES).map(k => `<button data-v="${k}">${MODES[k].name}</button>`).join('')}</div></div>
        <div class="fld">Time per picture<div class="seg" id="su-s">${M.secs.map(x => `<button data-v="${x}">${long(x)}</button>`).join('')}</div></div>
        ${ids.length > 1 ? `<div class="fld">Pictures<div class="seg" id="su-c">${opts.map(x => `<button data-v="${x}">${x}</button>`).join('')}${full ? `<button data-v="all">All ${ids.length}</button>` : ''}</div></div>` : ''}
        <p class="mt">About ${Math.max(1, Math.round(n * s / 60))} minute${Math.round(n * s / 60) > 1 ? 's' : ''} in total.</p>
        <p class="small mut">At the end you tick the pictures you drew. Only those count.</p></div>`, `${all === undefined ? '<button class="btn" id="su-save">Save as preset</button>' : ''}<button class="btn pri" id="su-go">Start drawing</button>`);
      if ($('su-save')) $('su-save').onclick = () => editPreset(null, [[n, s]]);
      seg('su-m', m, v => { P.set.rmode = v; save(true); paint3(); });
      seg('su-s', s, v => { P.set.rsecs[m] = +v; save(true); paint3(); });
      if (ids.length > 1) seg('su-c', isAll && full ? 'all' : n, v => { takeAll = v === 'all'; if (!takeAll) { P.set.rcnt[m] = +v; save(true); } paint3(); });
      $('su-go').onclick = () => begin(ids, [[n, s]], `${M.name} references`);
    };
    paint3();
  }
  function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /* steps: [[pictures, seconds each], ...]. Each picture is used once before any repeats. */
  function begin(ids, steps, title, back = 'refs') {
    const byId = new Map(files.map(f => [f.id, f])), secsOf = steps.flatMap(([n, s]) => Array(n).fill(s)); ids = ids.filter(id => byId.has(id)); if (!ids.length) return;
    const pick = []; while (pick.length < secsOf.length) pick.push(...shuffle(ids).map(id => byId.get(id))); pick.length = secsOf.length;
    selecting = false; sel.clear(); closeSheet();
    const items = pick.map((f, i) => ({secs: secsOf[i], hold: secsOf[i] >= 300, id: f.id, name: f.name, mount: (el, go) => {
      el.innerHTML = '<p class="load">Loading picture...</p>'; const img = new Image(); img.alt = 'Reference: ' + f.name;
      paint(img, f, 1600, ok => { if (!el.contains(el.querySelector('.load')) || !ST || ST.items[ST.i] !== items[i]) return; if (!ok) { el.innerHTML = '<p class="load">This picture couldn\'t be loaded. Tap Skip.</p>'; return; } el.innerHTML = ''; el.appendChild(img); go(); });
      const nx = pick[i + 1]; if (nx && nx.link) { const p = new Image(); p.referrerPolicy = 'no-referrer'; p.src = sized(nx, 1600); }
    }}));
    runStage({items, countDone: true, back, ...confirm({kind: 'ref', title})});
  }

  /* ---------- which ones did you draw? ----------
     A session ends with its pictures in a list, ticked when their time ran out or you tapped Done. Only what's ticked when
     you save counts. Until then the session is kept on this device, so it comes back if the app closes first.
     A record is {kind, title, life, at, items: [{id: of the reference, name, secs, spent, on}]}. */
  const PARK = 'sketchquest.confirm';
  const park = rec => { try { rec ? TEST.ls.setItem(PARK, JSON.stringify(rec)) : TEST.ls.removeItem(PARK); } catch (e) {} };
  /* Held while a session is running or waiting here, so another open tab doesn't offer the same one. */
  let letGo = null, turnNo = 0;
  function hold(then) {
    const n = ++turnNo, yes = () => then && then();
    if (letGo) { letGo(); letGo = null; }
    if (!navigator.locks) return yes();
    navigator.locks.request(PARK, {ifAvailable: !!then}, l => { if (!l || n !== turnNo) return; yes(); return new Promise(r => letGo = r); }).catch(() => {});
  }
  const release = () => { turnNo++; if (letGo) letGo(); letGo = null; };
  /* The end of a session, for runStage. over() runs when the pictures aren't needed any more. */
  function confirm(info, over = () => {}) {
    hold();
    const enough = x => x.got || x.spent >= Math.min(30, x.secs / 2); // the one you were on when you tapped End, unless it had only just come up
    const make = l => {
      const use = l.filter(x => x.left || enough(x));
      return use.some(enough) ? {...info, at: Date.now(), items: use.map(x => ({id: x.id || '', name: x.name || '', secs: x.secs, spent: Math.round(x.spent), on: !!x.got, pic: x.pic}))} : null;
    };
    const bare = rec => rec && {...rec, items: rec.items.map(({pic, ...x}) => x)};
    return {park: l => park(l && bare(make(l))), done: l => {
      const rec = make(l); park(bare(rec));
      if (rec) return openConfirm(rec, () => { release(); over(); });
      release(); over(); toast('Nothing counted this time');
    }};
  }
  function openConfirm(rec, over) {
    const L = rec.items, many = L.length > 1, end = () => { park(null); over(); };
    const on = () => L.filter(x => x.on), old = Date.now() - rec.at > 6e5;
    sheet(many ? 'Which ones did you draw?' : 'Did you draw this one?', `${old ? `<p class="mut">From your session ${ago(rec.at)}.</p>` : ''}
      <p>${many ? 'Untick the ones you skipped. Only the ticked ones count as drawn.' : 'It only counts as drawn when it\'s ticked.'}</p>
      <div class="grid cfgrid">${L.map((x, i) => `<button class="rf" data-i="${i}"><span class="cfpic">${x.id ? '<img alt="">' : x.pic || ''}</span><span class="pick"><svg><use href="#i-check"/></svg></span><span class="cap">${i + 1}. ${esc(x.name || 'Pose')}</span></button>`).join('')}</div>`,
      `${many ? '<button class="btn" id="cf-all"></button>' : ''}<button class="btn pri" id="cf-ok"></button>`);
    const tiles = [...$('sh-b').querySelectorAll('.rf')];
    const mark = () => {
      const k = on().length;
      tiles.forEach((b, i) => { b.classList.toggle('sel', L[i].on); b.setAttribute('aria-pressed', L[i].on); });
      if (many) $('cf-all').textContent = k ? 'Untick all' : 'Tick all';
      $('cf-ok').textContent = k ? `Save ${k} as drawn` : many ? 'I drew none of them' : 'I didn\'t draw it';
    };
    tiles.forEach((b, i) => {
      const f = L[i].id && files.find(x => x.id === L[i].id); if (f) paint(b.querySelector('img'), f, 400);
      b.onclick = () => { L[i].on = !L[i].on; mark(); };
    });
    if (many) $('cf-all').onclick = () => { const v = !on().length; L.forEach(x => x.on = v); mark(); };
    $('cf-ok').onclick = () => { onClose = null; count(rec, on()); end(); closeSheet(); };
    onClose = () => ask('Leave without counting?', 'Nothing from this session will count as drawn, and it won\'t be in your stats.', end, 'Leave', () => openConfirm(rec, over), 'Go back');
    mark();
  }
  function count({kind, title, life, at}, l) {
    const k = l.length; if (!k) return toast('Nothing counted this time');
    const ref = kind === 'ref', t = l.reduce((a, x) => a + x.spent, 0), g = ref ? l.filter(x => x.secs <= 120).length : k;
    l.forEach(x => { if (x.id) markDrawn(x.id, at); });
    if (g) { P.gestures += g; P.g[DEVICE] = (P.g[DEVICE] || 0) + g; }
    if (ref || t >= 60) logSession({kind, title: `${title}: ${k} ${ref ? 'picture' : 'pose'}${k === 1 ? '' : 's'}`, min: t / 60, ts: at, ...(ref ? {} : {life: !!life})});
    else { save(); checkBadges(); }
    toast(ref ? `${k} picture${k === 1 ? '' : 's'} drawn. ${streak()} day streak!` : `${k} gesture${k === 1 ? '' : 's'} done`);
  }
  /* On app open: the session that was still waiting when the app closed. */
  function resume() {
    hold(() => {
      let rec = null; try { rec = JSON.parse(TEST.ls.getItem(PARK)); } catch (e) {}
      if (!rec || !Array.isArray(rec.items) || !rec.items.length || ST || !$('sheet').hidden) return setTimeout(release);
      openConfirm(rec, release);
    });
  }

  /* ---------- the page ---------- */
  const inc = new Set(), exc = new Set(), sel = new Set();
  let q = '', only = 'all', shown = 60, selecting = false, editing = false;
  const closed = new Set(get(K.closed).split(',').filter(Boolean)); // sections minimized on this device: dirs, pics
  const MONTH = 30 * 864e5;
  const SHOW = [['all', 'All', () => true], ['new', 'Needs review', id => !rec(id).r], ['fav', 'Favorites', id => !!rec(id).f], ['never', 'Never drawn', id => !drawn(id)], ['once', 'Drawn once', id => drawn(id) === 1],
    ['many', 'Drawn several times', id => drawn(id) > 1], ['old', 'Not drawn in 30 days', id => rec(id).l < Date.now() - MONTH]];
  /* ---------- folders ---------- */
  let dir = ''; // the open folder, like "Portraits/Light"
  const within = (f, d) => !d || f.dir === d || (f.dir || '').startsWith(d + '/');
  const lastPart = d => d.slice(d.lastIndexOf('/') + 1);
  /* Tidies names of downloaded packs, like "UTF-8''Expressions_RachelBradley". */
  const dirName = d => { if ((names[d] || {}).n) return names[d].n; let s = lastPart(d); if (/^UTF-8''/i.test(s)) { s = s.slice(7); try { s = decodeURIComponent(s); } catch (e) {} } return s.replace(/_+/g, ' ').trim() || lastPart(d); };
  const dirNames = d => d ? d.split('/').map((p, i, a) => dirName(a.slice(0, i + 1).join('/'))) : [];
  const place = () => dir ? `"${dirName(dir)}"` : 'References';
  /* The folders directly inside d, each with everything below it. */
  function subDirs(d) {
    const m = new Map();
    for (const f of files) if (f.dir && f.dir !== d && within(f, d)) { const k = (d ? d + '/' : '') + f.dir.slice(d ? d.length + 1 : 0).split('/')[0]; m.has(k) ? m.get(k).push(f) : m.set(k, [f]); }
    const l = [...m];
    // unzipping often puts a folder inside a folder of the same pictures, so skip through those
    if (d && l.length === 1 && l[0][1].length === files.filter(f => within(f, d)).length) return subDirs(l[0][0]);
    return l.sort((a, b) => dirName(a[0]).localeCompare(dirName(b[0]), undefined, {numeric: true}));
  }
  function goDir(d) { dir = d; shown = 60; sel.clear(); draw(); }
  function drawDirs() {
    if (dir && listed && !files.some(f => within(f, dir))) dir = '';
    const l = subDirs(dir), parts = dir ? dir.split('/') : [], box = $('rf-dirs'), key = JSON.stringify([dir, l.map(([d, x]) => [d, dirName(d), x.length, x[0].id])]);
    $('rf-path').hidden = !dir; box.hidden = !l.length || closed.has('dirs');
    $('rf-fdirs').hidden = !l.length; $('rf-fdirs').setAttribute('aria-expanded', !closed.has('dirs')); $('rf-ndirs').textContent = l.length;
    $('rf-path').innerHTML = [['', 'All folders'], ...parts.map((p, i) => { const d = parts.slice(0, i + 1).join('/'); return [d, dirName(d)]; })]
      .map(([d, n]) => d === dir ? `<span>${esc(n)}</span>` : `<button class="link" data-d="${esc(d)}">${esc(n)}</button><span class="mut">/</span>`).join('') + (dir ? '<button class="btn" id="rf-rename">Rename</button><button class="btn" id="rf-move">Move</button>' : '');
    if (dir) { $('rf-rename').onclick = () => renameDir(dir); $('rf-move').onclick = () => openMove({dir}); }
    $('rf-path').querySelectorAll('.link').forEach(b => b.onclick = () => goDir(b.dataset.d));
    if (box._k === key) return; box._k = key;
    box.innerHTML = l.map(([d, x]) => `<button class="fd" ${DRAG} data-d="${esc(d)}" data-id="${esc(x[0].id)}" title="${esc(dirName(d))}"><img alt="" draggable="false"><span><b>${esc(dirName(d))}</b><small>${x.length} picture${x.length === 1 ? '' : 's'}</small></span></button>`).join('');
    fill(box, l.map(([, x]) => x[0]));
    box.querySelectorAll('.fd').forEach(b => b.onclick = () => goDir(b.dataset.d));
  }
  function filtered() {
    const test = (SHOW.find(s => s[0] === only) || SHOW[0])[2], words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return files.filter(f => {
      if (!within(f, dir)) return false;
      const g = rec(f.id).g; for (const t of inc) if (!g.includes(t)) return false; for (const t of exc) if (g.includes(t)) return false;
      if (!test(f.id)) return false; if (!words.length) return true;
      const hay = (f.name + ' ' + dirNames(f.dir).join(' ')).toLowerCase() + ' ' + g.map(t => tags.get(t)).filter(t => t && !t.del).map(t => t.name.toLowerCase()).join(' ');
      return words.every(w => hay.includes(w));
    });
  }
  function fill(root, list) {
    const by = new Map(list.map(f => [f.id, f]));
    const go = el => { const f = by.get(el.dataset.id); if (f) paint(el.querySelector('img'), f, 400); };
    const els = Array.isArray(root) ? root : root.querySelectorAll('[data-id]');
    if (!('IntersectionObserver' in window)) return els.forEach(go);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); go(e.target); } }), {rootMargin: '300px'});
    els.forEach(e => io.observe(e));
  }
  /* ---------- renaming a folder ---------- */
  function renameDir(d) {
    const inside = files.filter(f => within(f, d)), fixed = shared.some(f => within(f, d) && rec(f.id).p == null), was = dirName(d), parent = parentOf(d);
    sheet('Rename folder', `<form class="narrow" id="rn-f"><label class="fld">Name <input id="rn" maxlength="80" autocomplete="off"></label>
      <p class="mut mt">${fixed ? 'This folder has pictures from your shared Google Drive folder, which the app can only read. The new name shows in Sketch Quest on all your devices, and the folder in Google Drive keeps its old name. To change it there too, rename it in Google Drive.' : Drive.clientId() && !TEST.on ? 'The folder in Google Drive is renamed too, and your other devices follow.' : 'The name changes on this device.'}</p></form>`, '<button class="btn pri" id="rn-go">Rename</button>');
    $('rn').value = was; $('rn').focus(); $('rn').select();
    const go = async () => {
      const v = cleanName($('rn').value), to = join(parent, v); if (!v) return toast('Type a name');
      if (v === was) return closeSheet();
      const other = siblings(parent).find(x => x !== d && (x === to || dirName(x).toLowerCase() === v.toLowerCase()));
      if (fixed) { if (other) return toast(`You already have a folder called "${dirName(other)}"`); setName(d, v); syncSoon(); closeSheet(); return toast('Renamed in Sketch Quest'); }
      const move = async target => {
        const b = $('rn-go'); if (b) b.disabled = true;
        try {
          await relocateDir(d, target, !!other); if (!other) showAs(target, v);
          closeSheet(); toast(other ? 'Folders combined' : 'Renamed');
        } catch (e) { if (b) b.disabled = false; toast(e.message); }
      };
      if (other) ask(`Combine with "${dirName(other)}"?`, `You already have a folder with that name. The ${inside.length} picture${inside.length === 1 ? '' : 's'} from "${was}" would move into it.`, () => move(other), 'Combine');
      else move(to);
    };
    $('rn-go').onclick = go; $('rn-f').onsubmit = e => { e.preventDefault(); go(); };
  }
  function setName(d, n) { names[d] = {n, t: Date.now()}; db.put('kv', {id: 'names', v: names}).catch(() => {}); }
  function followDir(from, to) { // the open folder and presets keep pointing at the renamed folder
    if (from === to) return; const fix = x => x === from || x.startsWith(from + '/') ? to + x.slice(from.length) : x;
    dir = fix(dir); for (const p of presets.values()) if (!p.del && p.f && p.f.dir && fix(p.f.dir) !== p.f.dir) savePreset({...p, f: {...p.f, dir: fix(p.f.dir)}});
  }

  /* ---------- moving pictures and folders ---------- */
  const DRAG = matchMedia('(hover:hover) and (pointer:fine)').matches ? 'draggable="true"' : ''; // on a phone it would get in the way of scrolling
  const parentOf = d => d.slice(0, Math.max(0, d.lastIndexOf('/')));
  const join = (d, name) => d ? d + '/' + name : name;
  const cleanName = s => s.replace(/[\/\\]/g, '-').trim().replace(/\s+/g, ' ');
  const everything = () => [...ups.values(), ...shared]; // also the hidden copies
  /* The folders directly inside a folder. */
  function siblings(parent) {
    const at = parent ? parent + '/' : '';
    return [...new Set(everything().map(f => f.dir || '').filter(x => x && x.startsWith(at)).map(x => at + x.slice(at.length).split('/')[0]))];
  }
  const calledSame = (parent, name, but) => siblings(parent).find(x => x !== but && dirName(x).toLowerCase() === name.toLowerCase());
  /* A path in `parent` that no folder has yet. A renamed folder can still hold the path its old name gave it. */
  function freePath(parent, name) { const l = siblings(parent); let p = join(parent, name); while (l.includes(p)) p += ' 2'; return p; }
  function showAs(d, name) { if (dirName(d) !== name) setName(d, ''); if (dirName(d) !== name) setName(d, name); }
  /* to: picture id -> its new folder. Pictures added in the app move on Drive too. The shared folder is read-only, so moves there are kept in the synced file. */
  async function setDirs(to, then) {
    const ch = [], now = Date.now();
    for (const f of shared) if (to.has(f.id)) { const r = rec(f.id), d = to.get(f.id); f.dir = d; r.p = d === f.home ? null : d; r.pt = now; ch.push(f.id); }
    if (ch.length) saveRecs(ch);
    try { for (const [id, d] of to) if (ups.has(id)) await patch(id, u => { u.dir = d; u.move = 1; }); }
    finally { combine(); if (then) then(); draw(); syncUps(); syncSoon(); }
  }
  /* Moves everything in folder d. `merge` means the new place is a folder that's already there. */
  async function relocateDir(d, to, merge) {
    const inside = everything().filter(f => within(f, d)), had = new Set(everything().map(f => f.dir || ''));
    if (!merge && inside.some(f => f.driveId)) { dirMoves.push([d, to]); keepMoves(); }
    for (const x of Object.keys(names)) if (names[x].n && within({dir: x}, d)) { // names given to it, and to folders inside it, go along
      const y = to + x.slice(d.length); if (merge ? x !== d && !had.has(y) : true) setName(y, names[x].n); setName(x, '');
    }
    await setDirs(new Map(inside.map(f => [f.id, to + f.dir.slice(d.length)])), () => followDir(d, to));
  }
  const pics = n => `${n} picture${n === 1 ? '' : 's'}`;
  /* what: {ids} for pictures or {dir} for a folder. Goes into folder `to`, or into a folder called `name` inside it. */
  async function move(what, to, name) {
    let isNew = false;
    if (name) { const old = calledSame(to, name); isNew = !old; to = old || freePath(to, name); }
    const place = () => to ? `"${name && isNew ? name : dirName(to)}"` : 'the main page';
    const run = async (work, text) => { try { await work(); toast(text); return true; } catch (e) { toast(e.message || 'That didn\'t work. Try again.'); } };
    if (what.ids) {
      const ids = what.ids.filter(id => files.some(f => f.id === id && (f.dir || '') !== to)); if (!ids.length) return toast('Already there');
      if (isNew) showAs(to, name);
      closeSheet(); selecting = false; sel.clear();
      return run(() => setDirs(new Map(ids.map(id => [id, to]))), `Moved ${pics(ids.length)} to ${place()}`);
    }
    const d = what.dir, was = dirName(d);
    if (within({dir: to}, d)) return toast('A folder can\'t go inside itself');
    if (parentOf(d) === to) return toast('Already there');
    const other = calledSame(to, was, d), target = other || freePath(to, lastPart(d)), where = place();
    const go = () => { if (isNew) showAs(to, name); closeSheet(); return run(async () => { const p = relocateDir(d, target, !!other); if (!other) showAs(target, was); await p; }, other ? 'Folders combined' : `Moved "${was}" to ${where}`); };
    if (!other) return go();
    ask(`Combine with "${dirName(other)}"?`, `There's already a folder with that name in ${where}. The ${pics(files.filter(f => within(f, d)).length)} from the one you're moving would go into it.`, go, 'Combine');
  }
  /* The sheet for choosing where something goes. */
  function openMove(what) {
    const moving = what.dir ? files.filter(f => within(f, what.dir)) : files.filter(f => what.ids.includes(f.id)); if (!moving.length) return;
    const all = new Set(); for (const f of files) for (let d = f.dir; d; d = parentOf(d)) all.add(d);
    const rows = [], walk = (p, k) => [...all].filter(d => parentOf(d) === p && d !== what.dir).sort((a, b) => dirName(a).localeCompare(dirName(b), undefined, {numeric: true})).forEach(d => { rows.push([d, dirName(d), k]); walk(d, k + 1); });
    walk('', 1);
    const at = new Set(what.dir ? [parentOf(what.dir)] : moving.map(f => f.dir || '')), here = at.size === 1 ? [...at][0] : null;
    let to = here;
    sheet(what.dir ? `Move "${dirName(what.dir)}"` : `Move ${pics(moving.length)}`, `<div class="narrow"><p class="mut">Choose where ${what.dir || moving.length === 1 ? 'it goes' : 'they go'}.${moving.some(f => !f.up) ? ' Pictures from your shared Google Drive folder move in Sketch Quest only, because the app can\'t change that folder.' : ''}</p>
      <div class="mvlist" role="group" aria-label="Folders">${[['', 'Main page', 0], ...rows].map(([d, n, k]) => `<button class="mv" data-d="${esc(d)}" style="margin-left:${Math.min(k, 5) * 18}px">${esc(n)}${d === here ? '<small>Here now</small>' : ''}</button>`).join('')}</div>
      <form id="mv-f"><label class="fld"><span id="mv-l"></span> <input id="mv-n" maxlength="80" autocomplete="off" placeholder="Optional"></label></form></div>`, '<button class="btn pri" id="mv-go"></button>');
    const lab = () => {
      const n = cleanName($('mv-n').value), b = $('mv-go');
      $('sh-b').querySelectorAll('.mv').forEach(x => x.setAttribute('aria-pressed', x.dataset.d === to));
      $('mv-l').textContent = to ? `Or make a new folder inside "${dirName(to)}"` : 'Or make a new folder on the main page';
      b.disabled = !n && (to === null || to === here); b.textContent = n ? `Move to new folder "${n}"` : b.disabled ? 'Choose a folder' : `Move to ${to ? `"${dirName(to)}"` : 'the main page'}`;
      if (n && calledSame(to || '', n)) b.textContent = `Move to "${n}"`;
    }; lab();
    $('sh-b').querySelectorAll('.mv').forEach(x => x.onclick = () => { to = x.dataset.d; lab(); });
    $('mv-n').oninput = lab;
    const go = () => { if (!$('mv-go').disabled) move(what, to || '', cleanName($('mv-n').value)); };
    $('mv-go').onclick = go; $('mv-f').onsubmit = e => { e.preventDefault(); go(); };
  }
  /* Dragging on a computer: onto a folder, onto the path above the folders, or onto the bar that shows up while you drag. */
  let drag = null, over = null;
  const canDrop = d => drag.dir ? parentOf(drag.dir) !== d && !within({dir: d}, drag.dir) : files.some(f => drag.ids.includes(f.id) && (f.dir || '') !== d);
  function light(el) { if (over === el) return; if (over) over.classList.remove('over'); over = el; if (el) el.classList.add('over'); }
  function endDrag() { if (!drag) return; drag = null; light(null); $('rf-dock').hidden = true; }
  function openDock() {
    if (!drag) return;
    const above = []; for (let d = dir; d; d = parentOf(d)) above.unshift(parentOf(d));
    const l = [...above, ...subDirs(dir).map(x => x[0])].filter(canDrop);
    $('rf-dockt').textContent = `Drop ${drag.dir ? `"${dirName(drag.dir)}"` : pics(drag.ids.length)} on a folder`;
    $('rf-dockl').innerHTML = l.map(d => `<span data-d="${esc(d)}">${d ? esc(dirName(d)) : 'Main page'}</span>`).join('') + '<span data-other>Another folder...</span>';
    $('rf-dock').hidden = false;
  }
  {
    const root = $('v-refs'), spot = e => { const el = e.target.closest && e.target.closest('[data-d],[data-other]'); return el && ('other' in el.dataset || canDrop(el.dataset.d)) ? el : null; };
    root.addEventListener('dragstart', e => {
      const el = e.target.closest && e.target.closest('[draggable=true]'); if (!el) return;
      const id = el.dataset.id; drag = el.classList.contains('fd') ? {dir: el.dataset.d} : {ids: selecting && sel.has(id) ? [...sel] : [id]};
      e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); setTimeout(openDock); // changing the page right away would cancel the drag
    });
    root.addEventListener('dragover', e => { if (!drag) return; const el = spot(e); light(el); if (el) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } });
    root.addEventListener('drop', e => {
      if (!drag) return; const el = spot(e), what = drag; e.preventDefault(); endDrag(); if (!el) return;
      setTimeout(() => 'other' in el.dataset ? openMove(what) : move(what, el.dataset.d)); // after the browser has finished the drag
    });
    for (const t of ['dragend', 'pointermove']) document.addEventListener(t, endDrag); // see app.js for why both
  }

  /* ---------- duplicates ---------- */
  const setSig = (id, s) => { sigs.set(id, s); db.put('kv', {id: 'sig:' + id, s}).catch(() => {}); };
  const pair = (a, b) => [a, b].sort().join('|');
  function keepApart(ids) { ids.forEach((a, i) => ids.slice(i + 1).forEach(b => apart.add(pair(a, b)))); db.put('kv', {id: 'apart', v: [...apart]}).catch(() => {}); syncSoon(); }
  const smallOf = async id => { const t = await db.get('thumbs', id).catch(() => null); return t ? decode(t.blob) : null; };
  /* Makes the summaries that are missing. Only looks at previews saved on this device, unless `all` is set. */
  async function learn(all, tell) {
    const todo = files.filter(f => !sigs.has(f.id)); let missed = 0;
    for (const [i, f] of todo.entries()) {
      if (tell) tell(i, todo.length);
      try {
        const k = await db.get('kv', 'sig:' + f.id); if (k && k.s) { sigs.set(f.id, k.s); continue; }
        let img = await smallOf(f.id);
        if (!img && all) { const big = await pixels(f, 800); await keepThumb(f.id, big); if (big.close) big.close(); img = await smallOf(f.id); }
        if (img) { setSig(f.id, RefSame.sig(img)); if (img.close) img.close(); } else missed++;
      } catch (e) { missed++; }
    }
    return missed;
  }
  /* The picture in the library that looks the same as this one, or ''. */
  async function twinOf(img) {
    const s = RefSame.sig(img); let d = null;
    for (const [id, x] of sigs) if (RefSame.near(s, x)) {
      if (!ups.has(id) && !shared.some(f => f.id === id)) continue;
      const t = await smallOf(id).catch(() => null); if (!t) continue;
      d = d || RefSame.detail(img); const same = RefSame.same(d, RefSame.detail(t)); if (t.close) t.close(); if (same) return files.some(f => f.id === id) ? id : rec(id).h || id;
    }
    return '';
  }
  let groups = [], checking = null;
  /* Groups the pictures that are the same: identical files, or ones that look identical. */
  function findDupes(all, tell) {
    if (checking) return checking.then(() => findDupes(all, tell));
    return checking = (async () => {
      const missed = await learn(all, tell), list = [...files], details = new Map(), up = new Map(list.map(f => [f.id, f.id]));
      const root = id => { while (up.get(id) !== id) id = up.get(id); return id; };
      const detail = async id => { if (!details.has(id)) { const t = await smallOf(id).catch(() => null); details.set(id, t && RefSame.detail(t)); if (t && t.close) t.close(); } return details.get(id); };
      for (let i = 0; i < list.length; i++) {
        const a = list[i], s = sigs.get(a.id); if (i % 100 === 99) await new Promise(r => setTimeout(r));
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j], z = sigs.get(b.id); let same = !!a.sha && a.sha === b.sha;
          if (!same && !(s && z && RefSame.near(s, z))) continue;
          if (apart.has(pair(a.id, b.id))) continue;
          if (!same) { const p = await detail(a.id), q = p && await detail(b.id); same = !!q && RefSame.same(p, q); }
          if (same) up.set(root(a.id), root(b.id));
        }
        details.delete(a.id);
      }
      const by = new Map(); for (const f of list) { const r = root(f.id); by.has(r) ? by.get(r).push(f) : by.set(r, [f]); }
      groups = [...by.values()].filter(g => g.length > 1); draw(); return missed;
    })().finally(() => { checking = null; });
  }
  const liveGroups = () => { const ids = new Set(files.map(f => f.id)); return groups.map(g => g.filter(f => ids.has(f.id))).filter(g => g.length > 1); };
  /* The copy to keep: one in a folder, then one the app can edit, then the one you've used most, then the oldest. */
  const worth = f => [f.dir ? 1 : 0, f.up ? 1 : 0, drawn(f.id), rec(f.id).f, rec(f.id).r];
  function best(g) { return [...g].sort((a, b) => { const x = worth(a), y = worth(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return a.at < b.at ? -1 : 1; })[0].id; }
  /* The copy that stays takes over the tags, favorite and drawn counts of the others. */
  function inherit(id, others) {
    const r = rec(id), l = others.map(rec), now = Date.now(), edited = l.filter(x => x.t > 1);
    if (edited.length) { r.g = [...new Set([...(r.t > 1 ? r.g : []), ...edited.flatMap(x => x.g)])]; r.r = r.r || edited.some(x => x.r) ? 1 : 0; r.t = now; }
    if (!r.f && l.some(x => x.f)) { r.f = 1; r.ft = now; }
    for (const x of l) { for (const d in x.c) r.c[d] = (r.c[d] || 0) + x.c[d]; r.l = Math.max(r.l, x.l); }
  }
  async function openDupes() {
    sheet('Duplicates', '<p class="mut" id="dp-msg">Comparing your pictures...</p>'); const mine = sheetNo;
    const missed = await findDupes(true, (i, n) => { if (sheetNo === mine) $('dp-msg').textContent = `Comparing your pictures: ${i} of ${n}...`; });
    if (sheetNo !== mine) return;
    const L = liveGroups().map(g => ({g, keep: best(g), skip: false}));
    const left = missed ? `<p class="mut small mt">${missed} picture${missed === 1 ? '' : 's'} couldn't be loaded, so ${missed === 1 ? 'it wasn\'t' : 'they weren\'t'} compared by look.</p>` : '';
    if (!L.length) return sheet('Duplicates', `<p>No duplicates found.</p>${left}`);
    sheet('Duplicates', `<p>${L.length} picture${L.length === 1 ? ' is' : 's are'} in your library more than once. Tap the copy you want to keep.</p><p class="mut small">It gets the tags, favorite and drawn counts of the others.</p>${left}
      ${L.map((x, i) => `<div class="dgroup" data-i="${i}"><div class="grid">${x.g.map(f => `<button class="rf" data-id="${esc(f.id)}"><img alt="${esc(f.name)}"><span class="pick"><svg><use href="#i-check"/></svg></span><span class="cap"><b></b>${esc(f.name)}<br>${esc(dirNames(f.dir).join(' / ') || 'No folder')}${f.up ? '' : ', shared folder'}${drawn(f.id) ? `<br>Drawn ${drawn(f.id)}\u00d7` : ''}</span></button>`).join('')}</div><button class="link">Keep all of these</button></div>`).join('')}`, '<button class="btn pri" id="dp-go"></button>');
    const lab = () => {
      $('sh-b').querySelectorAll('.dgroup').forEach((el, i) => { const x = L[i];
        el.classList.toggle('skip', x.skip); el.querySelector('.link').textContent = x.skip ? 'Choose one copy' : 'Keep all of these';
        el.querySelectorAll('.rf').forEach((b, k) => { const f = x.g[k], on = x.skip || f.id === x.keep; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); b.querySelector('.cap b').textContent = on ? 'Keep' : f.up ? 'Delete' : 'Hide'; }); });
      $('dp-go').textContent = L.every(x => x.skip) ? 'Keep them all' : 'Clear duplicates';
    }; lab();
    fill($('sh-b'), L.flatMap(x => x.g));
    $('sh-b').querySelectorAll('.dgroup').forEach((el, i) => {
      el.querySelector('.link').onclick = () => { L[i].skip = !L[i].skip; lab(); };
      el.querySelectorAll('.rf').forEach(b => b.onclick = () => { L[i].skip = false; L[i].keep = b.dataset.id; lab(); });
    });
    $('dp-go').onclick = () => {
      const act = L.filter(x => !x.skip), rest = act.flatMap(x => x.g.filter(f => f.id !== x.keep)), del = rest.filter(f => f.up).length, hide = rest.length - del;
      const run = async () => {
        try {
          if (!TEST.on && rest.some(f => f.up && (ups.get(f.id) || {}).driveId) && !Drive.token()) await Drive.connect();
          $('dp-go').disabled = true; let k = 0;
          L.filter(x => x.skip).forEach(x => keepApart(x.g.map(f => f.id)));
          for (const x of act) {
            const others = x.g.filter(f => f.id !== x.keep); if (!files.some(f => f.id === x.keep)) continue;
            // the copies go first, so that stopping halfway and starting again can't count their history twice
            for (const f of others) {
              if (sheetNo === sheetWas) $('dp-go').textContent = `Clearing ${++k} of ${rest.length}...`;
              const u = f.up && ups.get(f.id); if (f.up && !u) continue;
              if (u && u.driveId && !TEST.on) await Drive.trash(u.driveId);
              inherit(x.keep, [f.id]); if (!f.up) { const r = rec(f.id); r.h = x.keep; r.ht = Date.now(); }
              saveRecs([x.keep, f.id]); if (u) await drop(f.id);
            }
          }
          combine(); toast(rest.length ? `${rest.length} duplicate${rest.length === 1 ? '' : 's'} cleared` : 'Kept them all'); if (sheetNo === sheetWas) closeSheet(); else draw(); syncUps();
        } catch (e) { combine(); toast(e.message); if (sheetNo === sheetWas) openDupes(); else draw(); }
      };
      const sheetWas = sheetNo; if (!rest.length) return run();
      const s = n => `${n} ${n === 1 ? 'copy' : 'copies'}`;
      ask(`Clear ${rest.length} duplicate${rest.length === 1 ? '' : 's'}?`, [del ? `${s(del)} will be deleted from all your devices.${rest.some(f => (ups.get(f.id) || {}).driveId) ? ` Google Drive keeps ${del === 1 ? 'it' : 'them'} in its trash for 30 days.` : ''}` : '', hide ? `${s(hide)} in your shared Google Drive folder will be hidden in the app. ${hide === 1 ? 'The file stays' : 'The files stay'} in Google Drive.` : ''].filter(Boolean).join(' '), run, 'Clear');
    };
  }
  /* Pictures left out of an upload because they look like ones already here. */
  function showAlike(l, base) {
    if (!$('sheet').hidden || view !== 'refs') return;
    const urls = l.map(([f]) => URL.createObjectURL(f)), on = new Set();
    sheet('Skipped duplicates', `<p>${l.length} image${l.length === 1 ? ' looks' : 's look'} the same as ${l.length === 1 ? 'one' : 'ones'} you already have, so ${l.length === 1 ? 'it wasn\'t' : 'they weren\'t'} added. If one is different, tick it to add it anyway.</p>
      ${l.map(([f, id], i) => { const o = files.find(x => x.id === id); return `<div class="dgroup"><div class="grid"><button class="rf" data-i="${i}" aria-pressed="false"><img src="${urls[i]}" alt=""><span class="pick"><svg><use href="#i-check"/></svg></span><span class="cap"><b>Skipped</b>${esc(f.name)}</span></button><div class="rf" data-id="${esc(id)}"><img alt=""><span class="cap"><b>Already here</b>${o ? esc(o.name) + '<br>' + esc(dirNames(o.dir).join(' / ') || 'No folder') : ''}</span></div></div></div>`; }).join('')}`, '<button class="btn pri" id="al-go">Done</button>');
    fill($('sh-b'), files.filter(f => l.some(x => x[1] === f.id)));
    onClose = () => urls.forEach(u => URL.revokeObjectURL(u));
    $('sh-b').querySelectorAll('button.rf').forEach(b => b.onclick = () => { const i = +b.dataset.i, s = !on.has(i); s ? on.add(i) : on.delete(i); b.classList.toggle('sel', s); b.setAttribute('aria-pressed', s); b.querySelector('b').textContent = s ? 'Will be added' : 'Skipped'; $('al-go').textContent = on.size ? `Add ${on.size} anyway` : 'Done'; });
    $('al-go').onclick = () => { const pick = l.filter((x, i) => on.has(i)); closeSheet(); if (pick.length) add(pick.map(x => x[0]), base, new Map(pick)); };
  }
  function unhide() {
    const ch = [...recs.values()].filter(r => r.h); for (const r of ch) { r.h = ''; r.ht = Date.now(); }
    saveRecs(ch.map(r => r.id)); combine(); draw(); findDupes();
  }

  let msg = '';
  function status(m) { msg = m; paintStatus(); }
  function paintStatus() {
    const btn = $('rf-statbtn'), n = working || !listed ? 0 : waiting().length; btn.hidden = true;
    let t = msg;
    if (!t && loadErr) { t = loadErr; btn.hidden = false; btn.textContent = 'Try again'; btn.onclick = () => refresh().then(() => analyze()); }
    else if (!t && prog) t = `Suggesting tags: ${prog.i} of ${prog.n}.${prog.i ? '' : ' The first time downloads the model, about 30 MB.'} You can keep using the app.`;
    else if (!t && !TEST.on && (pending() || moving()) && Drive.clientId() && !Drive.token()) { t = pending() ? `${pending()} added picture${pending() === 1 ? ' is' : 's are'} only on this device until you connect Google Drive.` : `${pics(moving())} will move in Google Drive too once you connect.`; btn.hidden = false; btn.textContent = 'Connect'; btn.onclick = () => Drive.connect().then(afterConnect).catch(e => toast(e.message)); }
    else if (!t && (aiErr || n)) { t = (aiErr || 'Some pictures have no suggested tags yet.') + (n ? ` ${n} left.` : ''); btn.hidden = false; btn.textContent = 'Suggest tags'; btn.onclick = () => analyze(true); }
    $('rf-stat').hidden = !t; $('rf-stattxt').textContent = t; $('rf-ring').hidden = !prog || !!msg;
    if (prog) $('rf-bar').style.width = prog.i / prog.n * 100 + '%';
  }
  function paintInfo() {
    const n = files.length, nr = files.filter(f => !rec(f.id).r).length;
    const s = TEST.on ? ' Test mode is on, so changes aren\'t kept or synced.' : !Drive.clientId() ? ' Tags and counts are on this device only. Set up Google Drive in Settings to sync them.' : syncErr || upErr ? ' Sync problem: ' + (syncErr || upErr) : !Drive.token() ? ' Tap Connect in Settings to sync tags and counts.' : pending() ? ` Saving ${pending()} to your Drive...` : moving() ? ` Updating ${moving()} in your Drive...` : ' Synced with your Drive.';
    $('rf-info').textContent = `${n} picture${n === 1 ? '' : 's'}${nr ? `, ${nr} to review` : ''}.${s}`;
  }
  function draw() {
    if (view === 'tools') paintGesture();
    if (view !== 'refs') return;
    const setupOn = editing || (!configured() && !ups.size);
    $('rf-setup').hidden = !setupOn; $('rf-main').hidden = $('rf-tags').hidden = $('rf-refresh').hidden = $('rf-select').hidden = setupOn;
    $('rf-intro').hidden = !setupOn || editing; $('rf-change').textContent = configured() ? 'Change folder or key' : 'Connect a shared Drive folder'; $('rf-cancel').hidden = !editing;
    $('rf-selbar').hidden = !selecting || setupOn; if (setupOn) return;
    paintInfo(); paintStatus(); drawDirs(); drawPresets();
    const dups = liveGroups().length; $('rf-dup').hidden = !dups; $('rf-duptxt').textContent = `${dups} picture${dups === 1 ? ' is' : 's are'} in your library more than once.`;
    $('rf-finddup').hidden = files.length < 2; $('rf-unhide').hidden = !hiddenN; $('rf-unhide').textContent = `Show ${hiddenN} hidden cop${hiddenN === 1 ? 'y' : 'ies'}`;
    for (const s of [inc, exc]) for (const id of s) if (!tags.get(id) || tags.get(id).del) s.delete(id);
    seg2();
    const count = new Map(); files.filter(f => within(f, dir)).forEach(f => rec(f.id).g.forEach(t => count.set(t, (count.get(t) || 0) + 1)));
    $('rf-chips').innerHTML = REF_GROUPS.map(g => { const l = liveTags().filter(t => t.group === g && (count.get(t.id) || inc.has(t.id) || exc.has(t.id))); return l.length ? `<div class="tgroup"><b>${g}</b><div class="tchips">${l.map(t => `<button class="tc ${inc.has(t.id) ? 'in' : exc.has(t.id) ? 'out' : ''}" data-t="${esc(t.id)}" aria-label="${esc(t.name)}${inc.has(t.id) ? ', included' : exc.has(t.id) ? ', left out' : ''}">${esc(t.name)} <small>${count.get(t.id) || 0}</small></button>`).join('')}</div></div>` : ''; }).join('') || '<p class="mut small mt">Tags show up here once your pictures have some.</p>';
    $('rf-chips').querySelectorAll('.tc').forEach(b => b.onclick = () => { const t = b.dataset.t; if (inc.has(t)) { inc.delete(t); exc.add(t); } else if (exc.has(t)) exc.delete(t); else inc.add(t); shown = 60; draw(); });
    $('rf-fcount').hidden = !(inc.size + exc.size); $('rf-fcount').textContent = [...[...inc].map(t => tags.get(t).name), ...[...exc].map(t => 'not ' + tags.get(t).name)].join(', ');
    const list = filtered(), word = q.trim();
    $('rf-find').hidden = !(word && files.length && !tagByName(word)); $('rf-find').textContent = `Find "${word}" in the pictures and tag it`;
    $('rf-clear').hidden = !(inc.size + exc.size || q || only !== 'all');
    $('rf-n').textContent = `${list.length} match${list.length === 1 ? '' : 'es'}`; $('rf-draw').disabled = !list.length; $('rf-presets').querySelectorAll('.go').forEach(b => { b.disabled = !files.length; });
    $('rf-reset').hidden = !files.some(f => drawn(f.id));
    $('rf-select').textContent = selecting ? 'Cancel' : 'Select';
    for (const id of sel) if (!files.some(f => f.id === id)) sel.delete(id);
    $('rf-seln').textContent = `${sel.size} selected`; ['rf-selmove', 'rf-seltag', 'rf-selok', 'rf-seldraw'].forEach(x => $(x).disabled = !sel.size);
    $('rf-seldel').hidden = !sel.size || [...sel].some(id => !ups.has(id));
    $('rf-selall').textContent = list.length && list.every(f => sel.has(f.id)) ? 'Select none' : 'Select all';
    const page = list.slice(0, shown), g = $('rf-grid'), shut = closed.has('pics');
    g.hidden = shut; $('rf-fpics').setAttribute('aria-expanded', !shut); $('rf-more').hidden = shut || list.length <= shown;
    watchMore(); if (shut) return;
    if (!list.length) { g._ids = null; g.innerHTML = files.length ? '<div class="empty">No pictures match. Clear a filter to see more.</div>' : listed ? '<div class="empty">No pictures yet. Upload some here, or add them to your Google Drive folder and tap Check for new.</div>' : ''; return; }
    const old = g._sel === selecting && g._ids || [], more = old.length && old.length <= page.length && old.every((id, i) => page[i].id === id);
    if (!more || old.length < page.length) { // when scrolling adds pictures, the ones already there stay as they are
      const add = more ? page.slice(old.length) : page; g._sel = selecting; g._ids = page.map(f => f.id); if (!more) g.innerHTML = '';
      g.insertAdjacentHTML('beforeend', add.map(f => `<div class="rf" ${DRAG} data-id="${esc(f.id)}"><button class="pic"><img alt="${esc(f.name)}" draggable="false"></button><span class="new">Review</span>${selecting ? '<span class="pick"><svg><use href="#i-check"/></svg></span>' : '<button class="heart"><svg><use href="#i-heart"/></svg></button>'}<span class="cap"></span></div>`).join(''));
      const els = [...g.children].slice(-add.length); fill(els, add);
      els.forEach(el => { const id = el.dataset.id;
        el.querySelector('.pic').onclick = () => { if (!selecting) return openRef(id); sel.has(id) ? sel.delete(id) : sel.add(id); draw(); };
        const h = el.querySelector('.heart'); if (h) h.onclick = () => { setFav(id, !rec(id).f); draw(); };
      });
    }
    // the pictures stay in place; only their labels change
    g.querySelectorAll('.rf').forEach(el => { const id = el.dataset.id, r = rec(id), n = drawn(id), h = el.querySelector('.heart');
      el.classList.toggle('sel', sel.has(id)); el.querySelector('.new').hidden = !!r.r; el.querySelector('.cap').textContent = n ? `Drawn ${n}\u00d7` : 'Never drawn';
      if (selecting) el.querySelector('.pic').setAttribute('aria-pressed', sel.has(id));
      if (h) { h.setAttribute('aria-pressed', !!r.f); h.setAttribute('aria-label', r.f ? 'Remove from favorites' : 'Add to favorites'); } });
  }
  /* Shows more pictures when the end of the list comes near. Watching again after each draw reports right away
     if the end is still in reach, so it goes on until the screen is full. */
  const moreIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => { if (es[es.length - 1].isIntersecting) { shown += 60; draw(); } }, {rootMargin: '900px'}) : null;
  function watchMore() {
    const el = $('rf-more'); if (!moreIO) { if (!el.hidden) { shown = Infinity; setTimeout(draw); } return; }
    moreIO.unobserve(el); if (!el.hidden) moreIO.observe(el);
  }
  function fold(k) { closed.has(k) ? closed.delete(k) : closed.add(k); set(K.closed, [...closed].join()); draw(); }
  function seg2() {
    const x = $('rf-show').scrollLeft;
    $('rf-show').innerHTML = SHOW.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('');
    seg('rf-show', only, v => { only = v; shown = 60; draw(); });
    $('rf-show').scrollLeft = x;
  }
  function manage() {
    const L = liveTags(), n = t => files.filter(f => hasTag(f.id, t.id)).length;
    sheet('Tags', `<div class="narrow"><p class="mut">Rename or delete any tag. "Find" searches your library for pictures that fit it.</p><form class="tadd"><input placeholder="New tag, like hats" aria-label="New tag" maxlength="40" autocomplete="off"><button class="btn pri">Add tag</button></form>
      ${REF_GROUPS.map(g => { const l = L.filter(t => t.group === g); return l.length ? `<div class="tgroup mt"><b>${g}</b>${l.map(t => `<div class="trow" data-t="${esc(t.id)}"><input value="${esc(t.name)}" aria-label="Tag name" maxlength="40"><span class="mut small">${n(t)}</span><button class="btn" data-a="find">Find</button><button class="btn" data-a="del">Delete</button></div>`).join('')}</div>` : ''; }).join('')}</div>`);
    $('sh-b').querySelector('form').onsubmit = e => { e.preventDefault(); wantTag(e.target.querySelector('input').value, t => files.length ? findMatches(t) : manage()); };
    $('sh-b').querySelectorAll('.trow').forEach(row => {
      const t = tags.get(row.dataset.t), i = row.querySelector('input');
      i.onchange = () => {
        const v = i.value.trim().replace(/\s+/g, ' '), other = tagByName(v);
        if (!squash(v) || (other && other !== t)) { i.value = t.name; return toast(other ? `You already have "${other.name}"` : 'A tag needs a name'); }
        if (v === t.name) return; t.name = v; delete t.v; saveTag(t); toast('Renamed');
      };
      row.querySelector('[data-a=find]').onclick = () => findMatches(t);
      row.querySelector('[data-a=del]').onclick = () => ask(`Delete "${t.name}"?`, `It is removed from ${n(t)} picture${n(t) === 1 ? '' : 's'}. The pictures stay.`, () => { t.del = 1; saveTag(t); const s = $('sh-b').scrollTop; manage(); $('sh-b').scrollTop = s; }, 'Delete');
    });
  }

  $('rf-save').onclick = async () => {
    const folder = parseFolder($('rf-folder').value), key = $('rf-key').value.trim();
    if (!folder) return toast('Paste the link to your References folder'); if (!key) return toast('Paste your Google API key');
    const b = $('rf-save'); b.disabled = true; b.textContent = 'Checking...';
    try {
      const list = await listFolder(folder, key); await init();
      set(K.folder, folder); set(K.key, key); shared = list; combine(); listed = true; loadErr = ''; editing = false; linkReadable = true; db.put('kv', {id: 'files', folder, v: list}).catch(() => {});
      toast(`Connected. ${list.length} picture${list.length === 1 ? '' : 's'} found`); draw(); sync().then(() => analyze());
    } catch (e) { toast(e.message); }
    b.disabled = false; b.textContent = 'Connect folder';
  };
  $('rf-cancel').onclick = () => { editing = false; draw(); };
  $('rf-change').onclick = () => { editing = true; $('rf-folder').value = get(K.folder); $('rf-key').value = get(K.key); draw(); window.scrollTo(0, 0); };
  $('rf-refresh').onclick = async () => { await Promise.all([refresh(configured()), syncUps()]); analyze(); findDupes().catch(() => {}); };
  $('rf-tags').onclick = manage;
  $('rf-select').onclick = () => { selecting = !selecting; sel.clear(); selecting && closed.has('pics') ? fold('pics') : draw(); };
  $('rf-selmove').onclick = () => openMove({ids: [...sel]});
  $('rf-selall').onclick = () => { const l = filtered(), all = l.every(f => sel.has(f.id)); l.forEach(f => all ? sel.delete(f.id) : sel.add(f.id)); draw(); };
  $('rf-seltag').onclick = () => { const ids = [...sel]; sheet(`Tags for ${ids.length} picture${ids.length === 1 ? '' : 's'}`, '<div id="bt" class="narrow"></div>'); tagEditor($('bt'), ids); };
  $('rf-selok').onclick = () => { setReviewed([...sel]); toast(`${sel.size} marked as reviewed`); selecting = false; sel.clear(); draw(); };
  $('rf-seldel').onclick = () => removeUps([...sel], () => { selecting = false; sel.clear(); });
  $('rf-seldraw').onclick = () => setup([...sel], true);
  $('rf-q').oninput = () => { q = $('rf-q').value; shown = 60; draw(); };
  $('rf-find').onclick = () => wantTag(q, t => { q = $('rf-q').value = ''; findMatches(t); });
  $('rf-clear').onclick = () => { inc.clear(); exc.clear(); only = 'all'; q = $('rf-q').value = ''; shown = 60; draw(); };
  $('rf-newpre').onclick = () => editPreset(null);
  $('rf-reset').onclick = resetCounts;
  $('rf-finddup').onclick = $('rf-dupbtn').onclick = openDupes;
  $('rf-unhide').onclick = unhide;
  $('rf-draw').onclick = () => setup(filtered().map(f => f.id));
  $('rf-fdirs').onclick = () => fold('dirs'); $('rf-fpics').onclick = () => fold('pics');

  async function start() { // on app open: look for new pictures, take in changes from other devices, then tag
    await init(); draw(); resume();
    await refresh(); await syncUps(); await sync();
    findDupes().catch(() => {});
    if (TEST.on) draw(); else analyze(); // tagging that wouldn't be kept only starts from the button
  }
  const render = () => init().then(draw);
  /* For the gesture timer: what there is to draw from, everything first and then each folder. */
  const pool = () => ({loading: !listed && !files.length, folders: [{dir: '', name: 'All references', n: files.length}, ...subDirs('').map(([d, l]) => ({dir: d, name: dirName(d), n: l.length}))]});
  const gesture = (d, n, secs) => { const l = files.filter(f => within(f, d)); begin((l.length ? l : files).map(f => f.id), [[n, secs]], 'Gesture references', 'tools'); };
  return {start, render, pool, gesture, confirm, add, sheet, closeSheet, place, resetCounts, sync: async () => { await syncUps(); await sync(); }, _t: {mergeRec, parseFolder, stem}};
})();
