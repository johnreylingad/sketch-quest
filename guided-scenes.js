/* The prepared objects for guided exercises: small 3D models drawn as SVG in true perspective, so every revealed
   step matches its reference exactly. Each step returns an SVG string for a camera. No dependencies. */
const Scenes = (() => {
  const INK = '#1c1b19', NEW = '#ff5a36', OLD = '#a8a39a', HOR = '#3b82f6';
  const f1 = n => n.toFixed(1);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  /* ---------- level camera, so verticals stay vertical ----------
     (x, y, z) is the point it looks toward and px, py is where that point lands on the page. Changing the eye level or
     stepping sideways moves the vanishing points, and whatever stands at that point stays put. */
  function camera(o) {
    const a = (o.yaw || 0) * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), k = o.F / o.D, side = o.side || 0;
    const eye = [o.x + o.D * s + side * c, o.eye, o.z + o.D * c - side * s];
    return {eye, hy: o.py - (o.eye - o.y) * k, vx: o.px + side * k, w: o.w, h: o.h, yaw: a, tilt: 0, F: o.F, depth(p) { const d = sub(p, eye); return -d[0] * s - d[2] * c; },
      pt(p) { const d = sub(p, eye), q = o.F / (-d[0] * s - d[2] * c); return [o.px + side * k + (d[0] * c - d[2] * s) * q, o.py - (o.eye - o.y) * k - d[1] * q]; }};
  }

  /* ---------- camera that circles the object, over the top and underneath ----------
     (x, y, z) is the middle of the turn, R the distance to it, tilt how far up the eye has gone in degrees, and k the
     pixels per unit at the middle, which stays at px, py. Up to 30 degrees the picture plane stays upright, so this is the
     level camera above. From there it leans in, and by 70 degrees it faces the object: that's three-point perspective. */
  const lean = p => { const m = Math.round(p / 180) * 180, d = p - m, x = Math.abs(d), t = Math.min(1, Math.max(0, (x - 30) / 40)); return m + d * t * t * (3 - 2 * t); };
  function orbit(o) {
    const rad = Math.PI / 180, a = o.yaw * rad, p = o.tilt * rad, t = lean(o.tilt) * rad, s = Math.sin(a), c = Math.cos(a), S = Math.sin(t), C = Math.cos(t);
    const eye = [o.x + o.R * s * Math.cos(p), o.y + o.R * Math.sin(p), o.z + o.R * c * Math.cos(p)];
    const r = [c, 0, -s], u = [-s * S, C, -c * S], f = [-s * C, -S, -c * C], T = sub([o.x, o.y, o.z], eye), F = o.k * dot(T, f), cy = o.py + o.k * dot(T, u);
    return {eye, r, u, f, w: o.w, h: o.h, yaw: a, tilt: t, F, hy: Math.abs(C) < .01 ? -1e6 : cy - F * S / C, vx: o.px, depth: p => dot(sub(p, eye), f),
      pt(p) { const d = sub(p, eye), q = F / dot(d, f); return [o.px + dot(d, r) * q, cy - dot(d, u) * q]; }};
  }
  /* A camera function for a guided object. With a tilt it circles the object, starting from the same view as without one. */
  const around = b => {
    const up = Math.atan2(b.eye - b.y, b.D), cam = (o = {}) => o.tilt == null ? camera({...b, ...o}) : orbit({...b, ...o, R: b.D / Math.cos(up), k: b.F / b.D});
    cam.tilt = up * 180 / Math.PI; return cam;
  };

  /* ---------- solids ----------
     A face is {p: points, t: tone from 0 to 1, out: a direction it faces}. Edges shared by two faces of one solid are
     contours when only one of the two can be seen. */
  function solid(faces, o = {}) {
    const edges = new Map(), key = p => p.map(v => v.toFixed(4)).join();
    const made = faces.map(({p, t, out}) => {
      let n = [0, 0, 0];
      p.forEach((a, i) => { const b = p[(i + 1) % p.length]; n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])]; });
      const l = Math.hypot(...n); n = n.map(v => v / l);
      if (dot(n, out) < 0) n = n.map(v => -v);
      const plane = {n, d: dot(n, p[0])};
      const e = p.map((a, i) => {
        const id = [key(a), key(p[(i + 1) % p.length])].sort().join('|');
        if (!edges.has(id)) edges.set(id, {planes: [], smooth: o.smooth && o.smooth(a, p[(i + 1) % p.length]), thin: !!o.thin});
        edges.get(id).planes.push(plane); return edges.get(id);
      });
      return {p, t, plane, e, mark: !!o.thin};
    });
    if (o.round) edges.forEach(e => { if (e.planes.length > 1 && dot(e.planes[0].n, e.planes[1].n) > .8) e.smooth = true; }); // only real corners get a line
    return made;
  }
  const TONE = {x: .46, z: .2, y: .05};
  function box(x, X, y, Y, z, Z, k = 1) {
    return solid([
      {p: [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], t: TONE.z * k, out: [0, 0, 1]}, {p: [[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]], t: TONE.z * k, out: [0, 0, -1]},
      {p: [[X, y, z], [X, y, Z], [X, Y, Z], [X, Y, z]], t: TONE.x * k, out: [1, 0, 0]}, {p: [[x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z]], t: TONE.x * k, out: [-1, 0, 0]},
      {p: [[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], t: TONE.y * k, out: [0, 1, 0]}, {p: [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], t: .7, out: [0, -1, 0]}]);
  }
  /* Flat marks on a surface, such as a label. List them after the surface they lie on. */
  const decal = (p, t, out) => solid([{p, t, out}], {thin: true});

  /* ---------- drawing order, by splitting space at each face, so it's right from every angle ---------- */
  function tree(polys) {
    if (!polys.length) return null;
    const {n, d} = polys[0].plane, on = [], front = [], back = [];
    for (const q of polys) {
      const s = q.p.map(p => { const v = dot(n, p) - d; return Math.abs(v) < 1e-6 ? 0 : v; });
      if (s.every(v => !v)) on.push(q); else if (s.every(v => v >= 0)) front.push(q); else if (s.every(v => v <= 0)) back.push(q);
      else {
        const A = {...q, p: [], e: []}, B = {...q, p: [], e: []};
        q.p.forEach((p, i) => {
          const j = (i + 1) % q.p.length, a = s[i], b = s[j];
          if (a >= 0) { A.p.push(p); A.e.push(a === 0 && b < 0 ? null : q.e[i]); }
          if (a <= 0) { B.p.push(p); B.e.push(a === 0 && b > 0 ? null : q.e[i]); }
          if (a * b < 0) { const m = mix(p, q.p[j], a / (a - b)); A.p.push(m); A.e.push(a > 0 ? null : q.e[i]); B.p.push(m); B.e.push(a < 0 ? null : q.e[i]); }
        });
        front.push(A); back.push(B);
      }
    }
    return {n, d, on, front: tree(front), back: tree(back)};
  }
  const line = (a, b, w, col, dash) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  /* Cuts off what's beside or behind the viewer, which can't be projected. */
  const NEAR = .2;
  function clip(q, v) {
    const s = q.p.map(p => v.depth(p) - NEAR); if (s.every(d => d >= 0)) return q;
    const p = [], e = [];
    q.p.forEach((a, i) => {
      const j = (i + 1) % q.p.length, cut = () => mix(a, q.p[j], s[i] / (s[i] - s[j]));
      if (s[i] >= 0) { p.push(a); e.push(q.e[i]); if (s[j] < 0) { p.push(cut()); e.push(null); } } else if (s[j] >= 0) { p.push(cut()); e.push(q.e[i]); }
    });
    return {...q, p, e};
  }
  /* o: {shade: 0 to 1, w: line width, c: contour width, light: direction toward a lamp, instead of each face's own tone} */
  function paint(t, v, o) {
    if (!t) return '';
    const sees = p => dot(p.n, v.eye) - p.d > 1e-9, ahead = dot(t.n, v.eye) - t.d >= 0;
    const own = t.on.filter(q => sees(q.plane)).map(q => clip(q, v)).filter(q => q.p.length > 2).map(q => {
      const P = q.p.map(v.pt), tone = o.light && !q.mark ? .5 - .5 * dot(q.plane.n, o.light) : q.t, g = Math.round(255 - tone * o.shade * 200), col = `rgb(${g},${g},${Math.max(0, g - 2)})`;
      return `<polygon points="${P.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${col}" stroke="${col}" stroke-width=".5"/>` + q.e.map((e, i) => {
        if (!e) return '';
        const contour = e.planes.length > 1 && e.planes.some(p => !sees(p));
        if (e.smooth && !contour) return '';
        return line(P[i], P[(i + 1) % P.length], e.thin ? o.w * .7 : contour ? o.c : o.w, INK);
      }).join('');
    }).join('');
    return ahead ? paint(t.back, v, o) + own + paint(t.front, v, o) : paint(t.front, v, o) + own + paint(t.back, v, o);
  }

  /* ---------- construction lines, drawn over the top as if the object were glass ---------- */
  const seg = (v, L, col, w, dash) => L.map(([a, b]) => {
    const s = v.depth(a) - NEAR, t = v.depth(b) - NEAR; if (s < 0 && t < 0) return '';
    if (s < 0) a = mix(a, b, s / (s - t)); else if (t < 0) b = mix(b, a, t / (t - s));
    return line(v.pt(a), v.pt(b), w, col, dash);
  }).join('');
  const fresh = (v, L) => seg(v, L, NEW, 1.7), faint = (v, L) => seg(v, L, OLD, 1);
  function cage(v, [x, X, y, Y, z, Z], now) { // a bounding box you can see through, with the far edges lighter
    const sees = {x: v.eye[0] < x, X: v.eye[0] > X, y: v.eye[1] < y, Y: v.eye[1] > Y, z: v.eye[2] < z, Z: v.eye[2] > Z};
    const E = [];
    [['y', y], ['Y', Y]].forEach(([a, q]) => { [['z', z], ['Z', Z]].forEach(([b, r]) => E.push([[x, q, r], [X, q, r], a, b])); [['x', x], ['X', X]].forEach(([b, r]) => E.push([[r, q, z], [r, q, Z], a, b])); });
    [['x', x], ['X', X]].forEach(([a, q]) => [['z', z], ['Z', Z]].forEach(([b, r]) => E.push([[q, y, r], [q, Y, r], a, b])));
    return E.map(e => { const near = sees[e[2]] || sees[e[3]]; return line(v.pt(e[0]), v.pt(e[1]), now ? (near ? 1.9 : 1) : .9, now ? NEW : OLD, near ? '' : '4 4'); }).join('');
  }
  const word = (x, y, t) => `<text x="${f1(x)}" y="${f1(y)}" fill="${HOR}" font-size="13" font-weight="700" stroke="#fff" stroke-width="3" paint-order="stroke">${t}</text>`;
  const inside = v => v.hy > 4 && v.hy < v.h - 4, name = v => inside(v) ? word(8, v.hy > 22 ? v.hy - 7 : v.hy + 17, 'Horizon line') : '';
  const horizon = (v, label = true) => inside(v) ? line([0, v.hy], [v.w, v.hy], 1.3, HOR, '6 5') + (label ? name(v) : '') : '';
  const dotAt = (p, col) => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="3.4" fill="${col}"/>`;
  /* A rectangle's two diagonals. a and b run along the bottom, and y and Y are the heights. */
  const cross = (a, b, y, Y) => [[[a[0], y, a[1]], [b[0], Y, b[1]]], [[a[0], Y, a[1]], [b[0], y, b[1]]]];
  const level = (c, y) => [[[c[0][0], y, c[0][1]], [c[1][0], y, c[1][1]]], [[c[1][0], y, c[1][1]], [c[2][0], y, c[2][1]]]];
  const LINES = {shade: 0, w: 1.5, c: 1.5}, FINAL = {shade: .4, w: 1.3, c: 3.2}, REF = {shade: 1, w: 1, c: 1.4};

  /* ---------- 1. milk carton: 1 wide, 1 deep, 2.8 tall. Shoulder at 3/4, ridge at 7/8 ---------- */
  const carton = (() => {
    const B = [-.5, .5, 0, 2.8, -.5, .5], S = 2.1, R = 2.45, T = 2.8, h = .5, r = .04, tuck = .22;
    const front = [[-h, h], [h, h], [h, -h]]; // front face and right side, seen from above
    const body = [], roof = [], fin = [], fold = [];
    for (const s of [1, -1]) {
      body.push({p: [[-h, 0, s * h], [h, 0, s * h], [h, S, s * h], [-h, S, s * h]], t: .16, out: [0, 0, s]}, {p: [[s * h, 0, -h], [s * h, 0, h], [s * h, S, h], [s * h, S, -h]], t: .46, out: [s, 0, 0]});
      roof.push({p: [[-h, S, s * h], [h, S, s * h], [h, R, s * r], [-h, R, s * r]], t: .05, out: [0, 1, s]});
      fin.push({p: [[-h, R, s * r], [h, R, s * r], [h, T, s * r], [-h, T, s * r]], t: .16, out: [0, 0, s]}, {p: [[s * h, R, -r], [s * h, R, r], [s * h, T, r], [s * h, T, -r]], t: .46, out: [s, 0, 0]});
      fold.push({p: [[s * h, S, -h], [s * h, S, h], [s * tuck, R, 0]], t: .3, out: [s, 1, 0]});
      for (const k of [1, -1]) fold.push({p: [[s * h, S, k * h], [s * tuck, R, 0], [s * h, R, k * r]], t: .7, out: [s, 0, -k * .2]});
    }
    fin.push({p: [[-h, T, -r], [h, T, -r], [h, T, r], [-h, T, r]], t: .03, out: [0, 1, 0]}); body.push({p: [[-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]], t: .7, out: [0, -1, 0]});
    const shell = solid([...body, ...roof, ...fold, ...fin]);
    const band = [[1, 'z'], [1, 'x'], [-1, 'z'], [-1, 'x']].flatMap(([s, a]) => { const q = (u, y) => a === 'z' ? [u, y, s * h] : [s * h, y, u]; return decal([q(-h, .7), q(h, .7), q(h, 1.4), q(-h, 1.4)], a === 'z' ? .5 : .78, a === 'z' ? [0, 0, s] : [s, 0, 0]); });
    const full = tree([...shell, ...band]), plain = tree(shell);
    const halves = [...cross(front[0], front[1], 0, T), ...cross(front[1], front[2], 0, T), ...cross(front[0], front[1], 1.4, T), ...cross(front[1], front[2], 1.4, T)];
    const levels = [...level(front, 1.4), ...level(front, S), ...level(front, R)];
    const gable = [[[h, 0, 0], [h, T, 0]], [[h, S, h], [h, R, 0]], [[h, S, -h], [h, R, 0]], [[-h, S, h], [-h, R, 0]], [[-h, R, 0], [h, R, 0]], [[-h, S, h], [h, S, h]], [[h, S, h], [h, S, -h]]];
    return {tree: full, size: [300, 390], cam: around({x: 0, y: 1.4, z: 0, D: 5.5, F: 445, px: 150, py: 218, w: 300, h: 390, yaw: 35, eye: 3.6}),
      ref: v => paint(full, v, REF), turned: v => horizon(v, false) + cage(v, B) + paint(full, v, FINAL) + name(v),
      steps: [
        v => horizon(v) + cage(v, B, true),
        v => horizon(v) + cage(v, B) + faint(v, halves) + fresh(v, levels),
        v => horizon(v, false) + cage(v, B) + faint(v, levels) + fresh(v, gable),
        v => cage(v, B) + paint(plain, v, LINES) + faint(v, levels.slice(2)),
        v => cage(v, B) + paint(full, v, FINAL)
      ]};
  })();

  /* ---------- 2. bedside table: 1 wide, .8 deep, 1.2 tall, with the drawer pulled out by half the depth ---------- */
  function table(open, k = 1, at = [0, 0, 0]) {
    const out = [], add = (x, X, y, Y, z, Z, t) => out.push(...box(at[0] + x * k, at[0] + X * k, at[1] + y * k, at[1] + Y * k, at[2] + z * k, at[2] + Z * k, t));
    const flat = (p, t) => out.push(...decal(p.map(q => q.map((c, i) => at[i] + c * k)), t, [0, 0, 1]));
    for (const x of [-.46, .36]) for (const z of [-.36, .26]) add(x, x + .1, 0, .6, z, z + .1);
    add(-.46, .46, .6, 1.12, -.36, .36);
    add(-.5, .5, 1.12, 1.2, -.4, .4);
    if (open) {
      flat([[-.38, .67, .36], [.38, .67, .36], [.38, 1.05, .36], [-.38, 1.05, .36]], 1);
      add(-.36, .36, .7, .73, .36, .36 + open, 3); add(-.36, -.33, .73, .97, .36, .36 + open); add(.33, .36, .73, .97, .36, .36 + open);
    }
    add(-.38, .38, .67, 1.05, .36 + open, .4 + open);
    const z = .4 + open, K = 14, ring = d => Array.from({length: K}, (_, i) => { const a = i * 2 * Math.PI / K; return [at[0] + k * .045 * Math.cos(a), at[1] + k * (.86 + .045 * Math.sin(a)), at[2] + k * (z + d)]; });
    const a = ring(0), b = ring(.05);
    out.push(...solid([{p: b, t: .55, out: [0, 0, 1]}, ...a.map((p, i) => { const j = (i + 1) % K; return {p: [p, a[j], b[j], b[i]], t: .8, out: [p[0] + a[j][0] - 2 * at[0], p[1] + a[j][1] - 2 * (at[1] + .86 * k), 0]}; })], {smooth: (p, q) => Math.abs(p[2] - q[2]) > 1e-6}));
    return out;
  }
  const bedside = (() => {
    const B = [-.5, .5, 0, 1.2, -.4, .4], X = .5, front = [[-.5, .4], [X, .4], [X, -.4]];
    const full = tree(table(.4)), shut = tree([.36, -.46].flatMap(x => [.26, -.36].flatMap(z => box(x, x + .1, 0, .6, z, z + .1))).concat(box(-.46, .46, .6, 1.12, -.36, .36), box(-.5, .5, 1.12, 1.2, -.4, .4)));
    const diag = [...cross(front[0], front[1], 0, 1.2), ...cross(front[1], front[2], 0, 1.2)];
    const mids = [...level(front, .6), [[0, 0, .4], [0, 1.2, .4]], [[X, 0, 0], [X, 1.2, 0]]];
    const reach = [[[X, 1.2, 0], [X, 0, .8]], [[X, 1.2, .4], [X, 1.2, .8]], [[X, 0, .4], [X, 0, .8]], [[X, 0, .8], [X, 1.2, .8]], [[X, .6, 0], [X, .6, .8]]];
    const front2 = [[[-.38, .67, .4], [-.38, .67, .8]], [[.38, .67, .4], [.38, .67, .8]], [[.38, 1.05, .4], [.38, 1.05, .8]], [[-.38, 1.05, .4], [-.38, 1.05, .8]], [[-.38, .67, .8], [.38, .67, .8]], [[.38, .67, .8], [.38, 1.05, .8]], [[.38, 1.05, .8], [-.38, 1.05, .8]], [[-.38, 1.05, .8], [-.38, .67, .8]]];
    return {tree: full, size: [300, 390], cam: around({x: 0, y: .6, z: .12, D: 4, F: 590, px: 150, py: 222, w: 300, h: 390, yaw: 35, eye: 1.85}),
      ref: v => paint(full, v, REF), turned: v => horizon(v, false) + cage(v, B) + paint(full, v, FINAL) + name(v),
      steps: [
        v => horizon(v) + cage(v, B, true),
        v => horizon(v) + cage(v, B) + faint(v, diag) + fresh(v, mids),
        v => horizon(v, false) + paint(shut, v, LINES) + cage(v, B) + faint(v, mids),
        v => paint(shut, v, {...LINES, w: 1, c: 1}) + cage(v, B) + seg(v, reach, NEW, 1.2, '5 4') + fresh(v, front2),
        v => cage(v, B) + paint(full, v, FINAL)
      ]};
  })();

  /* ---------- 3. one-point room: 2.5 m wide, 2.4 m high, half-metre floor squares ---------- */
  const room = (() => {
    const W = 1.25, H = 2.4, N = 3.4, Tb = [.75, 1.25, 0, .6, 0, .4];
    const shell = [
      ...solid([{p: [[-W, 0, 0], [W, 0, 0], [W, H, 0], [-W, H, 0]], t: .1, out: [0, 0, 1]}]), ...solid([{p: [[-W, 0, 0], [W, 0, 0], [W, 0, N], [-W, 0, N]], t: .24, out: [0, 1, 0]}]),
      ...solid([{p: [[-W, H, 0], [W, H, 0], [W, H, N], [-W, H, N]], t: .03, out: [0, -1, 0]}]),
      ...solid([{p: [[-W, 0, 0], [-W, H, 0], [-W, H, N], [-W, 0, N]], t: .34, out: [1, 0, 0]}]), ...solid([{p: [[W, 0, 0], [W, H, 0], [W, H, N], [W, 0, N]], t: .18, out: [-1, 0, 0]}])];
    const wy = .95, wY = 1.95, wz = .2, wZ = 1, wm = .6, px = -.55, pX = .35, py = 1.2, pY = 1.8;
    const onL = (z, Z, y, Y, t) => decal([[-W, y, z], [-W, y, Z], [-W, Y, Z], [-W, Y, z]], t, [1, 0, 0]), onB = (x, X, y, Y, t) => decal([[x, y, 0], [X, y, 0], [X, Y, 0], [x, Y, 0]], t, [0, 0, 1]);
    const things = [...onL(wz, wZ, wy, wY, 0), ...onL(wz + .05, wm - .025, wy + .05, wY - .05, .08), ...onL(wm + .025, wZ - .05, wy + .05, wY - .05, .08), ...onB(px, pX, py, pY, 0), ...onB(px + .07, pX - .07, py + .07, pY - .07, .3)];
    const tb = table(0, .5, [1, 0, .2]);
    const bed = [...box(-W, .7, .06, .26, 0, 1), ...box(-W + .01, .69, .26, .5, 0, .98, .35), ...box(.3, .66, .5, .6, .15, .83, .5)];
    const empty = tree(shell), full = tree([...shell, ...things, ...tb]), slept = tree([...shell, ...things, ...tb, ...bed]);
    const wall = [[[-W, 0, 0], [W, 0, 0]], [[W, 0, 0], [W, H, 0]], [[W, H, 0], [-W, H, 0]], [[-W, H, 0], [-W, 0, 0]]];
    const corners = [[-W, 0], [W, 0], [W, H], [-W, H]].map(([x, y]) => [[x, y, 0], [x, y, N]]);
    const fan = [-.75, -.25, .25, .75].map(x => [[x, 0, 0], [x, 0, N]]), rows = [.5, 1, 1.5, 2].map(z => [[-W, 0, z], [W, 0, z]]), diag = [[[-W, 0, 0], [W, 0, 2.5]]];
    const rise = [[[-W, .6, 0], [W, .6, 0]], [[W, .6, 0], [W, .6, N]], ...cross([-W, 0], [W, 0], 0, H), ...cross([-W, 0], [W, 0], 0, 1.2)];
    const win = [[[-W, wy, wz], [-W, wy, wZ]], [[-W, wY, wz], [-W, wY, wZ]], [[-W, wy, wz], [-W, wY, wz]], [[-W, wy, wZ], [-W, wY, wZ]], [[-W, wy, wm], [-W, wY, wm]]];
    const pic = [[[px, py, 0], [pX, py, 0]], [[pX, py, 0], [pX, pY, 0]], [[pX, pY, 0], [px, pY, 0]], [[px, pY, 0], [px, py, 0]]];
    const vp = v => horizon(v) + dotAt([v.vx, v.hy], HOR) + word(v.vx + 7, v.hy + 16, 'VP');
    const rays = v => corners.map(([a]) => line([v.vx, v.hy], v.pt(a), 1, OLD, '4 4')).join('');
    const thin = {shade: 0, w: 1.1, c: 1.1};
    return {tree: slept, bed, size: [400, 300], close: [262, 181, 96, 72], cam: o => camera({x: 0, y: 1.02, z: 0, D: 4, F: 384, px: 200, py: 150, w: 400, h: 300, yaw: 0, eye: 1.5, side: -.15, ...o}),
      ref: v => paint(full, v, {...REF, w: .8, c: 1.1}), turned: v => paint(full, v, {...FINAL, c: 2}) + vp(v),
      extra: v => paint(slept, v, {...FINAL, c: 2}) + cage(v, [-W, .7, 0, .5, 0, 1]),
      steps: [
        v => rays(v) + fresh(v, [...wall, ...corners]) + vp(v),
        v => paint(empty, v, thin) + fresh(v, [...fan, ...rows]) + seg(v, diag, NEW, 1.2, '5 4') + vp(v),
        v => paint(empty, v, thin) + faint(v, [...fan, ...rows, ...rise]) + cage(v, Tb, true) + vp(v),
        v => paint(empty, v, thin) + faint(v, [...fan, ...rows]) + cage(v, Tb) + seg(v, cross2(wz, wZ, wy, wY), NEW, 1, '5 4') + fresh(v, [...win, ...pic]) + vp(v),
        v => paint(full, v, {...FINAL, c: 2})
      ]};
    function cross2(z, Z, y, Y) { return cross([-W, z], [-W, Z], y, Y); }
  })();

  /* crop is [x, y, width, height], for a closer look at part of the picture */
  const svg = (S, inner, label, crop) => `<svg viewBox="${(crop || [0, 0, ...S.size]).join(' ')}" role="img" aria-label="${label}">${inner}</svg>`;
  return {carton, bedside, room, svg, kit: {camera, orbit, around, solid, box, decal, tree, paint, table, line, seg, fresh, faint, cage, horizon, name, word, dotAt, cross, level, LINES, FINAL, REF, NEW, OLD, HOR}};
})();
