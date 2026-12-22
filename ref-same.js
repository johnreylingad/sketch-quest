/* Tells whether two pictures are the same one, even after resizing, renaming or saving again as JPEG.
   sig() is a small summary, quick enough to compare against the whole library. detail() is a bigger one that settles
   the pairs whose summaries match, so that two photos from the same shoot aren't mistaken for copies. */
const RefSame = (() => {
  const N = 128, C = 16; // cells per side in detail() and sig()
  function cells(img) { // brightness on an N x N grid, lightly blurred, plus the color of C x C blocks
    const S = N * 2, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, S, S);
    const d = x.getImageData(0, 0, S, S).data, y = new Float32Array(N * N), cb = new Float32Array(C * C), cr = new Float32Array(C * C), per = (S / C) ** 2;
    for (let r = 0; r < S; r++) for (let q = 0; q < S; q++) {
      const i = (r * S + q) * 4, l = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2], b = (r * C / S | 0) * C + (q * C / S | 0);
      y[(r >> 1) * N + (q >> 1)] += l / 4; cb[b] += (d[i + 2] - l) / per; cr[b] += (d[i] - l) / per;
    }
    const out = new Float32Array(N * N);
    for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) {
      let s = 0, n = 0; for (let a = Math.max(0, r - 1); a <= Math.min(N - 1, r + 1); a++) for (let b = Math.max(0, q - 1); b <= Math.min(N - 1, q + 1); b++) { s += y[a * N + b]; n++; }
      out[r * N + q] = s / n;
    }
    return {out, cb, cr};
  }
  const shape = img => (img.naturalWidth || img.width) / (img.naturalHeight || img.height);
  function sig(img) {
    const {out, cb, cr} = cells(img), v = new Int16Array(C * C * 3), k = N / C;
    for (let i = 0; i < C * C; i++) {
      let s = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) s += out[((i / C | 0) * k + a) * N + (i % C) * k + b];
      v[i] = Math.round(s / k / k); v[C * C + i] = Math.round(cb[i]); v[2 * C * C + i] = Math.round(cr[i]);
    }
    return {a: shape(img), v};
  }
  const detail = img => cells(img).out;
  function worst(p, q, stop) { let m = 0; for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); if (d > m) { m = d; if (m > stop) break; } } return m; }
  const NEAR = 6, SAME = 10; // biggest difference allowed in any one cell, out of 255
  const near = (p, q) => Math.abs(p.a / q.a - 1) < .015 && worst(p.v, q.v, NEAR) <= NEAR;
  const same = (p, q) => worst(p, q, SAME) <= SAME;
  return {sig, detail, near, same, worst};
})();
