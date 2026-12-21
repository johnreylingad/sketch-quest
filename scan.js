/* Document scanner: find the paper in a photo, let the user fix the corners,
   straighten it with a perspective warp, then clean up the lighting.
   Scanner.open(file) resolves to {blob, thumb, title, filter} or null if cancelled. */
const Scanner = (() => {
  const $ = id => document.getElementById(id);
  const MAX_SRC = 3000;   // longest side used for the final warp
  const MAX_OUT = 2400;   // longest side of the saved scan
  let src = null;         // canvas holding the (possibly rotated) photo
  let quad = null;        // 4 corners in src pixels: TL, TR, BR, BL
  let warped = null;      // canvas after the warp
  let filter = 'clean', stage = 'adjust', resolver = null, drag = -1, view = {s: 1, ox: 0, oy: 0};

  function loadImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That file could not be opened as a picture.')); };
      img.src = url;
    });
  }

  function toCanvas(img) {
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const k = Math.min(1, MAX_SRC / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  /* ---------- paper detection ---------- */
  function detect(canvas) {
    const S = 360;
    const k = Math.min(1, S / Math.max(canvas.width, canvas.height));
    const w = Math.max(8, Math.round(canvas.width * k)), h = Math.max(8, Math.round(canvas.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', {willReadFrequently: true});
    x.filter = 'blur(2px)';
    x.drawImage(canvas, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const g = new Uint8Array(w * h);
    // paper is bright and has little color, so penalize saturation a bit
    for (let i = 0, j = 0; i < d.length; i += 4, j++) {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      g[j] = Math.max(0, Math.min(255, (r * .3 + gg * .59 + b * .11) - (mx - mn) * .5));
    }
    // Otsu threshold
    const hist = new Array(256).fill(0); for (const v of g) hist[v]++;
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0, wB = 0, best = 0, th = 128; const tot = g.length;
    for (let i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB) continue; const wF = tot - wB; if (!wF) break;
      sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF;
      const v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; th = i; }
    }
    // largest bright connected region
    const lab = new Int32Array(w * h).fill(-1); const stack = new Int32Array(w * h);
    let bestId = -1, bestN = 0, id = 0;
    for (let p = 0; p < w * h; p++) {
      if (g[p] <= th || lab[p] !== -1) continue;
      let sp = 0, n = 0; stack[sp++] = p; lab[p] = id;
      while (sp) {
        const q = stack[--sp]; n++;
        const qx = q % w, qy = (q - qx) / w;
        if (qx > 0 && lab[q - 1] === -1 && g[q - 1] > th) { lab[q - 1] = id; stack[sp++] = q - 1; }
        if (qx < w - 1 && lab[q + 1] === -1 && g[q + 1] > th) { lab[q + 1] = id; stack[sp++] = q + 1; }
        if (qy > 0 && lab[q - w] === -1 && g[q - w] > th) { lab[q - w] = id; stack[sp++] = q - w; }
        if (qy < h - 1 && lab[q + w] === -1 && g[q + w] > th) { lab[q + w] = id; stack[sp++] = q + w; }
      }
      if (n > bestN) { bestN = n; bestId = id; }
      id++;
    }
    if (bestId < 0 || bestN < w * h * .12) return null;
    // corners are the extreme points along the two diagonals
    let tl = null, tr = null, br = null, bl = null, a = Infinity, b2 = -Infinity, c2 = -Infinity, d2 = Infinity;
    for (let p = 0; p < w * h; p++) {
      if (lab[p] !== bestId) continue;
      const px = p % w, py = (p - px) / w;
      const s1 = px + py, s2 = px - py;
      if (s1 < a) { a = s1; tl = [px, py]; }
      if (s1 > c2) { c2 = s1; br = [px, py]; }
      if (s2 > b2) { b2 = s2; tr = [px, py]; }
      if (s2 < d2) { d2 = s2; bl = [px, py]; }
    }
    const q = [tl, tr, br, bl].map(p => [p[0] / k, p[1] / k]);
    // if the paper fills nearly the whole frame it touches the edges; still fine
    if (area(q) < canvas.width * canvas.height * .1) return null;
    return q;
  }
  const area = q => Math.abs(q.reduce((s, p, i) => { const n = q[(i + 1) % 4]; return s + p[0] * n[1] - n[0] * p[1]; }, 0) / 2);
  const inset = c => { const m = .04; return [[c.width * m, c.height * m], [c.width * (1 - m), c.height * m], [c.width * (1 - m), c.height * (1 - m)], [c.width * m, c.height * (1 - m)]]; };
  const full = c => [[0, 0], [c.width, 0], [c.width, c.height], [0, c.height]];

  /* ---------- perspective warp ---------- */
  function homography(from, to) {
    // solve for H mapping from[i] -> to[i]
    const A = [], B = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = from[i], [u, v] = to[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v);
    }
    // gaussian elimination
    const n = 8;
    for (let i = 0; i < n; i++) {
      let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
      [A[i], A[m]] = [A[m], A[i]]; [B[i], B[m]] = [B[m], B[i]];
      for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; B[r] -= f * B[i]; }
    }
    const h = new Array(8);
    for (let i = n - 1; i >= 0; i--) { let s = B[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * h[c]; h[i] = s / A[i][i]; }
    return [...h, 1];
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  function warp() {
    const [tl, tr, br, bl] = quad;
    let W = (dist(tl, tr) + dist(bl, br)) / 2, H = (dist(tl, bl) + dist(tr, br)) / 2;
    const k = Math.min(1, MAX_OUT / Math.max(W, H)); W = Math.max(10, Math.round(W * k)); H = Math.max(10, Math.round(H * k));
    const Hm = homography([[0, 0], [W, 0], [W, H], [0, H]], quad);
    const sd = src.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, src.width, src.height).data;
    const sw = src.width, sh = src.height;
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const ox = out.getContext('2d'); const od = ox.createImageData(W, H); const o = od.data;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const z = Hm[6] * x + Hm[7] * y + 1;
        let sx = (Hm[0] * x + Hm[1] * y + Hm[2]) / z, sy = (Hm[3] * x + Hm[4] * y + Hm[5]) / z;
        if (sx < 0) sx = 0; if (sy < 0) sy = 0; if (sx > sw - 1.001) sx = sw - 1.001; if (sy > sh - 1.001) sy = sh - 1.001;
        const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0;
        const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
        const oi = (y * W + x) * 4;
        for (let c = 0; c < 3; c++) {
          const top = sd[i00 + c] + (sd[i10 + c] - sd[i00 + c]) * fx;
          const bot = sd[i01 + c] + (sd[i11 + c] - sd[i01 + c]) * fx;
          o[oi + c] = top + (bot - top) * fy;
        }
        o[oi + 3] = 255;
      }
    }
    ox.putImageData(od, 0, 0);
    return out;
  }

  /* ---------- clean up ---------- */
  function applyFilter(base, mode) {
    const W = base.width, H = base.height;
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const x = out.getContext('2d', {willReadFrequently: true});
    x.drawImage(base, 0, 0);
    if (mode === 'orig') return out;
    // background estimate: shrink a lot (pencil lines vanish), blur, grow back
    const bw = Math.max(4, Math.round(W / 24)), bh = Math.max(4, Math.round(H / 24));
    const bg = document.createElement('canvas'); bg.width = bw; bg.height = bh;
    const bx = bg.getContext('2d'); bx.filter = 'blur(1.5px)'; bx.drawImage(base, 0, 0, bw, bh);
    const big = document.createElement('canvas'); big.width = W; big.height = H;
    const gx = big.getContext('2d', {willReadFrequently: true}); gx.imageSmoothingQuality = 'high'; gx.drawImage(bg, 0, 0, W, H);
    const bd = gx.getImageData(0, 0, W, H).data;
    const id = x.getImageData(0, 0, W, H), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const bl = Math.max(30, (bd[i] + bd[i + 1] + bd[i + 2]) / 3);
      let r = d[i] / bl, g = d[i + 1] / bl, b = d[i + 2] / bl;   // 1.0 = paper
      if (mode === 'bw') {
        let v = (r * .3 + g * .59 + b * .11);
        v = (v - .55) / .38; v = v < 0 ? 0 : v > 1 ? 1 : v; v = Math.pow(v, 1.6);
        d[i] = d[i + 1] = d[i + 2] = v * 255;
      } else {
        // levels: push paper to white, keep color in the lines
        const lv = t => { t = (t - .25) / .67; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.pow(t, 1.35) * 255; };
        d[i] = lv(r); d[i + 1] = lv(g); d[i + 2] = lv(b);
      }
    }
    x.putImageData(id, 0, 0);
    return out;
  }

  /* ---------- UI ---------- */
  const cv = () => $('sc-canvas');
  function fit(w, h) {
    const st = $('sc-stage'); const W = Math.max(100, Math.min(st.clientWidth, window.innerWidth) - 16), H = Math.max(100, st.clientHeight - 16);
    const s = Math.min(W / w, H / h, 1.5);
    const c = cv(); const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(w * s * dpr); c.height = Math.round(h * s * dpr);
    c.style.width = Math.round(w * s) + 'px'; c.style.height = Math.round(h * s) + 'px';
    view = {s: s * dpr, dpr};
  }
  function draw() {
    const c = cv(), x = c.getContext('2d');
    if (stage === 'adjust') {
      fit(src.width, src.height);
      x.drawImage(src, 0, 0, c.width, c.height);
      const s = view.s;
      x.fillStyle = 'rgba(0,0,0,.45)';
      x.beginPath(); x.rect(0, 0, c.width, c.height);
      x.moveTo(quad[0][0] * s, quad[0][1] * s); for (let i = 3; i >= 0; i--) x.lineTo(quad[i][0] * s, quad[i][1] * s);
      x.closePath(); x.fill('evenodd');
      x.strokeStyle = '#ff5a36'; x.lineWidth = 3 * view.dpr;
      x.beginPath(); quad.forEach((p, i) => i ? x.lineTo(p[0] * s, p[1] * s) : x.moveTo(p[0] * s, p[1] * s)); x.closePath(); x.stroke();
      quad.forEach(p => { x.beginPath(); x.arc(p[0] * s, p[1] * s, 14 * view.dpr, 0, 7); x.fillStyle = 'rgba(255,90,54,.35)'; x.fill(); x.lineWidth = 3 * view.dpr; x.strokeStyle = '#fff'; x.stroke(); });
    } else {
      const img = applyFilter(warped, filter);
      fit(img.width, img.height);
      x.drawImage(img, 0, 0, c.width, c.height);
    }
  }
  function ptr(e) { const r = cv().getBoundingClientRect(); return [(e.clientX - r.left) * view.dpr / view.s, (e.clientY - r.top) * view.dpr / view.s]; }
  function onDown(e) {
    if (stage !== 'adjust') return;
    const p = ptr(e); let bi = -1, bd = 1e9;
    quad.forEach((q, i) => { const d = dist(p, q); if (d < bd) { bd = d; bi = i; } });
    if (bd * view.s / view.dpr < 48) { drag = bi; cv().setPointerCapture(e.pointerId); e.preventDefault(); }
  }
  function onMove(e) {
    if (drag < 0) return;
    const p = ptr(e);
    quad[drag] = [Math.max(0, Math.min(src.width, p[0])), Math.max(0, Math.min(src.height, p[1]))];
    draw();
  }
  function onUp() { drag = -1; }

  function rotate() {
    const r = document.createElement('canvas'); r.width = src.height; r.height = src.width;
    const x = r.getContext('2d'); x.translate(r.width, 0); x.rotate(Math.PI / 2); x.drawImage(src, 0, 0);
    const H = src.height;
    // (x,y) -> (H - y, x); keep TL,TR,BR,BL order by shifting
    const q = quad.map(p => [H - p[1], p[0]]);
    quad = [q[3], q[0], q[1], q[2]];
    src = r; draw();
  }

  function setStage(s) {
    stage = s;
    $('sc-adjust').hidden = s !== 'adjust'; $('sc-finish').hidden = s !== 'finish';
    $('sc-title').textContent = s === 'adjust' ? 'Drag the corners to the paper' : 'Pick a look';
    $('sc-next').textContent = s === 'adjust' ? 'Next' : 'Save';
    document.querySelectorAll('#sc-filter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === filter));
    draw();
  }

  function close(val) {
    $('scanner').hidden = true; document.body.style.overflow = '';
    window.removeEventListener('resize', draw);
    const r = resolver; resolver = null; src = warped = null; if (r) r(val);
  }

  let wired = false;
  const noZoom = e => { if (!$('scanner').hidden) e.preventDefault(); };
  function wire() {
    if (wired) return; wired = true;
    ['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, noZoom, {passive: false}));
    $('scanner').addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});
    let lastTap = 0;
    $('scanner').addEventListener('touchend', e => { const n = Date.now(); if (n - lastTap < 350 && e.target.closest('button')) { e.preventDefault(); e.target.closest('button').click(); } lastTap = n; }, {passive: false});
    const c = cv();
    c.addEventListener('pointerdown', onDown); c.addEventListener('pointermove', onMove);
    c.addEventListener('pointerup', onUp); c.addEventListener('pointercancel', onUp);
    $('sc-cancel').addEventListener('click', () => { if (stage === 'finish') setStage('adjust'); else close(null); });
    $('sc-auto').addEventListener('click', () => { const q = detect(src); quad = q || inset(src); draw(); if (!q && window.toast) toast('Could not find the paper. Drag the corners, or put the paper on a darker surface.'); });
    $('sc-full').addEventListener('click', () => { quad = full(src); draw(); });
    $('sc-rot').addEventListener('click', rotate);
    document.querySelectorAll('#sc-filter button').forEach(b => b.addEventListener('click', () => { filter = b.dataset.v; setStage('finish'); }));
    $('sc-next').addEventListener('click', async () => {
      if (stage === 'adjust') {
        $('sc-next').disabled = true; $('sc-title').textContent = 'Straightening…';
        await new Promise(r => setTimeout(r, 30));
        try { warped = warp(); } finally { $('sc-next').disabled = false; }
        setStage('finish');
      } else {
        $('sc-next').disabled = true;
        const out = applyFilter(warped, filter);
        const blob = await new Promise(r => out.toBlob(r, 'image/jpeg', .88));
        const t = document.createElement('canvas'); const k = 360 / Math.max(out.width, out.height);
        t.width = Math.round(out.width * k); t.height = Math.round(out.height * k);
        t.getContext('2d').drawImage(out, 0, 0, t.width, t.height);
        const thumb = t.toDataURL('image/jpeg', .8);
        $('sc-next').disabled = false;
        close({blob, thumb, title: $('sc-name').value.trim(), filter, w: out.width, h: out.height});
      }
    });
  }

  async function open(file, defaultTitle) {
    wire();
    const img = await loadImage(file);
    src = toCanvas(img);
    $('sc-name').value = defaultTitle || '';
    $('scanner').hidden = false; document.body.style.overflow = 'hidden';
    quad = detect(src) || inset(src);
    filter = 'clean';
    window.addEventListener('resize', draw);
    return new Promise(res => { resolver = res; requestAnimationFrame(() => setStage('adjust')); });
  }

  return {open, _detect: detect, _warp: () => warp(), _filter: applyFilter};
})();
