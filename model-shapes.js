/* The 3D model library: every object made for the app, as an entry in LIST. Add a new object here once and it shows up on
   the Models page, in search and in "Use in exercise". Sizes can be in any unit: the camera fits itself to the object.
   y is up and z points at the viewer. Drawn by the kit in guided-scenes.js. */
const Shapes = (() => {
  const {orbit, solid, box, decal, tree, paint} = Scenes.kit;

  /* ---------- builders ---------- */
  /* Turned on a lathe. L is the outline as [radius, height], from the middle of the bottom, up the outside and back in. */
  function lathe(L, at = [0, 0, 0], K = 48) {
    const ring = ([r, y]) => Array.from({length: K}, (_, i) => { const a = (i + .5) * 2 * Math.PI / K; return [at[0] + r * Math.cos(a), at[1] + y, at[2] + r * Math.sin(a)]; });
    const faces = [];
    L.slice(1).forEach((b, n) => {
      const a = L[n], dr = b[0] - a[0], dy = b[1] - a[1], A = ring(a), B = ring(b);
      if (!a[0] || !b[0]) return faces.push({p: a[0] ? A : B, out: [0, -dr, 0]});
      for (let i = 0; i < K; i++) { const j = (i + 1) % K, t = (i + 1) * 2 * Math.PI / K; faces.push({p: [A[i], A[j], B[j], B[i]], out: [dy * Math.cos(t), -dr, dy * Math.sin(t)]}); }
    });
    return solid(faces, {round: true});
  }
  /* A flat convex outline pushed along an axis. Across x the outline is [z, y], and across z it's [x, y]. */
  function prism(L, axis, lo, hi) {
    const at = ([u, y], d) => axis === 'x' ? [d, y, u] : [u, y, d], dir = s => axis === 'x' ? [s, 0, 0] : [0, 0, s];
    const c = [0, 1].map(i => L.reduce((s, p) => s + p[i], 0) / L.length);
    return solid([{p: L.map(p => at(p, lo)), out: dir(-1)}, {p: L.map(p => at(p, hi)), out: dir(1)}, ...L.map((a, i) => {
      const b = L[(i + 1) % L.length]; return {p: [at(a, lo), at(b, lo), at(b, hi), at(a, hi)], out: at([(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]], 0)};
    })], {round: true});
  }
  /* Rounds the corners of an outline. Each point can carry its own radius: [u, y, radius]. */
  const soft = (L, n = 5) => L.flatMap((p, i) => {
    if (!p[2]) return [[p[0], p[1]]];
    const to = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * p[2] / l, p[1] + (q[1] - p[1]) * p[2] / l]; };
    const a = to(L[(i + L.length - 1) % L.length]), b = to(L[(i + 1) % L.length]);
    return Array.from({length: n + 1}, (_, k) => { const t = k / n, s = 1 - t; return [0, 1].map(j => s * s * a[j] + 2 * s * t * p[j] + t * t * b[j]); });
  });
  /* A square leg that can taper and lean: a is [x, y, z, half width] at the bottom and b the same at the top. */
  function leg(a, b) {
    const sq = ([x, y, z, r]) => [[x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r]], A = sq(a), B = sq(b);
    return solid([{p: A, out: [0, -1, 0]}, {p: B, out: [0, 1, 0]}, ...[[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]].map((out, i) => { const j = (i + 1) % 4; return {p: [A[i], A[j], B[j], B[i]], out}; })]);
  }
  /* A strap that follows a curve in the x, y plane: w is its thickness there, and d its depth in z. */
  function strap(path, w, d) {
    const side = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const at = (i, s, z) => [path[i][0] + side[i][0] * s * w / 2, path[i][1] + side[i][1] * s * w / 2, z * d / 2], faces = [];
    for (let i = 0; i + 1 < path.length; i++) for (const s of [1, -1]) {
      faces.push({p: [at(i, s, -1), at(i + 1, s, -1), at(i + 1, s, 1), at(i, s, 1)], out: [s * (side[i][0] + side[i + 1][0]), s * (side[i][1] + side[i + 1][1]), 0]});
      faces.push({p: [at(i, -1, s), at(i + 1, -1, s), at(i + 1, 1, s), at(i, 1, s)], out: [0, 0, s]});
    }
    return solid(faces, {round: true});
  }

  /* ---------- the new objects ---------- */
  function armchair() {
    const arm = soft([[.28, .12], [.43, .12], [.43, .6, .07], [.28, .6, .07]]);
    return [
      ...[-.36, .36].flatMap(x => [-.3, .3].flatMap(z => leg([x, 0, z, .018], [x, .12, z, .028]))),
      ...prism(arm, 'z', -.38, .36), ...prism(arm.map(([x, y]) => [-x, y]), 'z', -.38, .36),
      ...box(-.28, .28, .12, .27, -.3, .33),
      ...prism(soft([[-.3, .27], [.36, .27, .04], [.36, .43, .06], [-.3, .43]]), 'x', -.275, .275),
      ...prism(soft([[-.38, .12], [-.3, .12], [-.38, .88, .04], [-.5, .88, .04]]), 'x', -.28, .28),
      ...prism(soft([[-.3, .43], [-.17, .43, .03], [-.25, .8, .06], [-.368, .8, .03]]), 'x', -.27, .27)
    ];
  }
  const MUG = [[0, 0], [.36, 0], [.4, .05], [.41, .95], [.36, .95], [.35, .08], [0, .08]];
  function mug() {
    const bend = v => Math.sign(v) * Math.abs(v) ** .7;
    const path = Array.from({length: 25}, (_, i) => { const a = i * Math.PI / 24; return [.385 + .32 * bend(Math.sin(a) < 1e-9 ? 0 : Math.sin(a)), .5 + .27 * bend(Math.cos(a))]; });
    return [...lathe(MUG), ...strap(path, .07, .13)];
  }
  function stool() {
    const at = y => .165 - .065 * y / .42, r = .01;
    const out = [-1, 1].flatMap(x => [-1, 1].flatMap(z => leg([x * at(0), 0, z * at(0), .014], [x * at(.42), .42, z * at(.42), .02])));
    for (const s of [-1, 1]) {
      out.push(...box(-at(.14), at(.14), .13, .15, s * at(.14) - r, s * at(.14) + r), ...box(s * at(.2) - r, s * at(.2) + r, .19, .21, -at(.2), at(.2)));
    }
    return [...out, ...lathe([[0, .42], [.175, .42], [.19, .432], [.19, .452], [.18, .465], [0, .465]])];
  }
  function bookshelf() {
    const W = .4, t = .025, z = -.15, Z = .15, H = 1.8, rows = [.08, .5, .9, 1.24, 1.54], out = [];
    out.push(...box(-W, -W + t, 0, H, z, Z), ...box(W - t, W, 0, H, z, Z), ...box(-W + t, W - t, H - t, H, z, Z), ...box(-W + t, W - t, 0, .055, z, Z - .03), ...box(-W + t, W - t, .055, H - t, z, z + .01));
    rows.forEach(y => out.push(...box(-W + t, W - t, y - t, y, z + .01, Z - .005)));
    const books = (x, y, L) => L.forEach(([w, h, d]) => { out.push(...box(x, x + w, y, y + h, z + .03, z + .03 + d)); x += w + .002; });
    books(-.37, .5, [[.04, .28, .2], [.03, .25, .18], [.05, .3, .21], [.03, .26, .19], [.035, .22, .17]]);
    books(.12, .9, [[.03, .22, .16], [.045, .25, .18], [.03, .2, .15], [.04, .24, .18], [.05, .26, .19]]);
    books(-.37, 1.24, [[.035, .2, .15], [.03, .22, .16], [.04, .19, .15]]);
    [[.3, .045, .22], [.26, .035, .2], [.22, .04, .17]].reduce((y, [w, h, d]) => { out.push(...box(.18 - w / 2, .18 + w / 2, y, y + h, -d / 2, d / 2)); return y + h; }, .08); // lying flat
    out.push(...box(-.3, -.02, .08, .34, -.12, .12)); // a storage box
    return out;
  }
  function lamp() {
    const y = 1.25, Y = 1.55, r = .2, R = .14, k = .006;
    return [...lathe([[0, 0], [.14, 0], [.14, .018], [.13, .028], [0, .028]]), ...lathe([[0, .028], [.012, .028], [.012, 1.33], [0, 1.33]], undefined, 12),
      ...lathe([[0, 1.33], [.022, 1.33], [.022, 1.37], [.04, 1.4], [.045, 1.43], [.035, 1.46], [.015, 1.475], [0, 1.475]], undefined, 16),
      ...lathe([[r - k, y], [r, y], [R, Y], [R - k, Y], [r - k, y]])];
  }
  function laptop() {
    const W = 1.6, h = .08, a = 20 * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), hz = -1.08, hy = h + .02, L = 2.05, T = .05;
    const on = (u, d) => [hz - u * s + d * c, hy + u * c + d * s]; // u up the screen, d out of its surface
    const out = prism([on(0, 0), on(L, 0), on(L, -T), on(0, -T)], 'x', -W, W); // the lid goes first, so nothing else cuts through the screen
    const face = (x, X, u, U, t) => out.push(...decal([[x, u], [X, u], [X, U], [x, U]].map(([x, u]) => { const [z, y] = on(u, 0); return [x, y, z]; }), t, [0, s, c]));
    const flat = (x, X, z, Z, t) => out.push(...decal([[x, h, z], [X, h, z], [X, h, Z], [x, h, Z]], t, [0, 1, 0]));
    face(-W + .07, W - .07, .14, L - .08, .62);
    out.push(...prism([[-1.15, 0], [1.15, 0], [1.15, h], [-1.15, h]], 'x', -W, W), ...prism([[-1.13, h], [-1.03, h], [-1.03, h + .03], [-1.13, h + .03]], 'x', -1.2, 1.2));
    const k = 2.9 / 12;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) flat(-1.45 + j * k + .015, -1.45 + (j + 1) * k - .015, -.85 + i * .22 + .015, -.85 + (i + 1) * .22 - .015, .6);
    flat(-1.45 + 3 * k + .015, -1.45 + 9 * k - .015, .045, .235, .6);
    flat(-.5, .5, .38, 1.02, .3);
    return out;
  }
  /* The bed from the room, on its own feet and turned to face you. */
  const bed = () => [...Scenes.room.bed, ...[-1.2, .58].flatMap(x => [.05, .88].flatMap(z => box(x, x + .07, 0, .06, z, z + .07)))];

  /* ---------- the library ----------
     make: the faces, or tree: one that's already sorted. eye: the eye level it opens at, in the object's own unit.
     yaw: the angle it opens at. D: how far away the viewer stands. fine: thinner lines, for a model with a lot in it. type: which checklist suits it, "object" or "room". */
  const LIST = [
    {id: 'carton', name: 'Milk carton', tags: ['packaging', 'box', 'kitchen'], tree: () => Scenes.carton.tree, eye: 3.6},
    {id: 'bedside', name: 'Bedside table', tags: ['furniture', 'box', 'drawer', 'bedroom', 'nightstand'], tree: () => Scenes.bedside.tree, eye: 1.85},
    {id: 'bed', name: 'Bed', tags: ['furniture', 'box', 'bedroom'], make: bed, eye: 1.6, yaw: 55},
    {id: 'room', name: 'Simple room', tags: ['interior', 'box', 'bedroom', 'window'], tree: () => Scenes.room.tree, eye: 1.5, yaw: 0, D: 6, ownTone: true, fine: .7, type: 'room'},
    {id: 'corner', name: 'Living room corner', tags: ['interior', 'box', 'living room', 'window', 'furniture'], tree: () => Scenes.corner.tree, eye: 2.2, yaw: 42, D: 8, ownTone: true, fine: .7, type: 'room'},
    {id: 'armchair', name: 'Armchair', tags: ['furniture', 'box', 'living room', 'chair', 'sofa', 'seat'], make: armchair, eye: 1.5},
    {id: 'mug', name: 'Mug', tags: ['ellipse', 'cylinder', 'kitchen', 'cup', 'handle'], make: mug, eye: 2, yaw: -35, D: 4.5},
    {id: 'stool', name: 'Stool', tags: ['furniture', 'ellipse', 'cylinder', 'chair', 'seat'], make: stool, eye: .95, yaw: 25},
    {id: 'bookshelf', name: 'Bookshelf', tags: ['furniture', 'box', 'living room', 'books', 'shelf', 'storage'], make: bookshelf, eye: 1.5},
    {id: 'lamp', name: 'Floor lamp', tags: ['furniture', 'ellipse', 'cylinder', 'living room', 'light'], make: lamp, eye: 1.05},
    {id: 'laptop', name: 'Open laptop', tags: ['electronics', 'box', 'desk', 'computer', 'hinge'], make: laptop, eye: 3.4, yaw: -30}
  ];
  const find = id => LIST.find(m => m.id === id);

  /* Sorts the faces and measures the object, the first time it's needed. */
  function ready(m) {
    if (m.size) return m;
    const t = m.tree ? m.tree() : tree(m.make()), P = [];
    (function walk(n) { if (n) { n.on.forEach(q => P.push(...q.p)); walk(n.front); walk(n.back); } })(t);
    const lo = [0, 1, 2].map(i => P.reduce((v, p) => Math.min(v, p[i]), 1e9)), hi = [0, 1, 2].map(i => P.reduce((v, p) => Math.max(v, p[i]), -1e9));
    const [x, y, z] = lo.map((v, i) => (v + hi[i]) / 2), r = Math.max(...P.map(p => Math.hypot(p[0] - x, p[2] - z)));
    const D = m.D || 2.4 * Math.max(hi[1] - lo[1], 2 * r), up = Math.atan2(m.eye - y, D);
    return Object.assign(m, {size: {x, y, z, r, lo: lo[1], hi: hi[1], R: D / Math.cos(up)}, sorted: t, tilt: up * 180 / Math.PI});
  }
  const start = m => ({id: m.id, yaw: m.yaw == null ? 35 : m.yaw, tilt: ready(m).tilt});
  /* How big the object may be drawn at a tilt, and where its middle goes, so that it stays inside w by h while it turns. */
  function fit({x, y, z, r, lo, hi, R}, tilt, w, h, pad) {
    const v = orbit({x, y, z, R, yaw: 0, tilt, k: 1, px: 0, py: 0, w, h}), P = [lo, hi].flatMap(q => Array.from({length: 24}, (_, i) => v.pt([x + r * Math.cos(i * Math.PI / 12), q, z + r * Math.sin(i * Math.PI / 12)])));
    const X = Math.max(...P.map(p => Math.abs(p[0]))), up = Math.min(...P.map(p => p[1])), down = Math.max(...P.map(p => p[1]));
    return {k: Math.min((w / 2 - pad) / X, (h - 2 * pad) / (down - up)), mid: (up + down) / 2};
  }
  /* The picture of a model for a view {id, yaw, tilt}, w by h pixels. It keeps the same size while it turns sideways.
     zoom enlarges the picture and dx, dy slide it. The viewer stays where they are, so the perspective doesn't change.
     horizon draws the horizon line, and out(y) hears where it is, which can be outside the picture. */
  function draw(view, w, h, pad = 12, {zoom = 1, dx = 0, dy = 0, horizon = false, out} = {}) {
    const m = ready(find(view.id)), {x, y, z, R} = m.size, tilt = view.tilt == null ? m.tilt : view.tilt; // a view saved before tilting existed has none
    const at = fit(m.size, tilt, w, h, pad), k = zoom * Math.min(at.k, 1.5 * fit(m.size, m.tilt, w, h, pad).k); // a tall thin object isn't blown up when seen from above
    const v = orbit({x, y, z, R, yaw: view.yaw, tilt, k, px: w / 2 + dx, py: h / 2 - k * at.mid + dy, w, h}), W = Math.max(1, Math.min(2, Math.min(w, h) / 320)) * (m.fine || 1);
    const light = m.ownTone ? null : [0, 1, 2].map(i => -.4 * v.r[i] + .8 * v.u[i] - .45 * v.f[i]); // from the viewer's upper left, so the object turns under a fixed lamp
    if (out) out(v.hy);
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${m.name}">${paint(m.sorted, v, {shade: 1, w: W, c: 1.5 * W, light})}${horizon ? Scenes.kit.horizon(v) : ''}</svg>`;
  }
  return {LIST, find, ready, start, draw, kit: {lathe, strap, armchair, mug, lamp, MUG}};
})();
