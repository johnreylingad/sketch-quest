/* More guided objects, built like the ones in guided-scenes.js from shapes in model-shapes.js: the armchair, the mug and
   the living room corner. The small pictures for the warm-up drills are here too. */
(() => {
  const {camera, around, solid, box, decal, tree, paint, table, line, seg, fresh, faint, cage, horizon, name, word, dotAt, cross, level, LINES, FINAL, REF, NEW, OLD, HOR} = Scenes.kit;
  const {lathe, armchair, mug, lamp, MUG} = Shapes.kit;
  /* Round shapes have no tone of their own, so a lamp above and to the left gives them one. */
  const LAMP = [-.15, .8, .58], FINAL_LIT = {...FINAL, light: LAMP};
  const toned = faces => faces.map(f => ({...f, t: .5 - .5 * (f.plane.n[0] * LAMP[0] + f.plane.n[1] * LAMP[1] + f.plane.n[2] * LAMP[2])}));
  /* Moves freshly made faces. Edges share their planes, so each plane moves once. */
  function shift(faces, by) {
    new Set(faces.flatMap(f => [f.plane, ...f.e.flatMap(e => e.planes)])).forEach(p => { p.d += p.n[0] * by[0] + p.n[1] * by[1] + p.n[2] * by[2]; });
    return faces.map(f => ({...f, p: f.p.map(q => q.map((c, i) => c + by[i]))}));
  }

  /* ---------- 4. armchair: almost a cube. The seat is at half the height ---------- */
  Scenes.armchair = (() => {
    const B = [-.43, .43, 0, .88, -.5, .38], [x, X, , Y, z, Z] = B, half = .44, back = -.28, front = [[x, Z], [X, Z], [X, z]];
    const masses = tree([...box(x, X, 0, half, back, Z), ...box(x, X, 0, Y, z, back)]);
    const legs = [x + .04, X - .09].flatMap(a => [z + .16, Z - .1].flatMap(b => box(a, a + .05, 0, .12, b, b + .05)));
    const blocks = tree([...legs, ...box(x, -.28, .12, .6, back, Z), ...box(.28, X, .12, .6, back, Z), ...box(-.28, .28, .12, half, back, Z), ...box(x, X, .12, Y, z, back)]);
    const full = tree(armchair());
    const diag = [...cross(front[0], front[1], 0, Y), ...cross(front[1], front[2], 0, Y)], mids = [...level(front, half), [[X, 0, -.06], [X, Y, -.06]]];
    const quarter = [[[X, 0, back], [X, Y, back]], [[X, Y, back], [x, Y, back]]];
    const arms = [[[-.28, .6, Z], [-.28, .12, Z]], [[.28, .6, Z], [.28, .12, Z]], [[x, .6, Z], [-.28, .6, Z]], [[.28, .6, Z], [X, .6, Z]], [[X, .6, Z], [X, .6, back]], [[.28, .6, Z], [.28, .6, back]], [[-.28, .6, Z], [-.28, .6, back]], [[x, .12, Z], [X, .12, Z]], [[X, .12, Z], [X, .12, z]]];
    return {tree: full, size: [300, 320], cam: around({x: 0, y: .44, z: -.06, D: 2.6, F: 410, px: 150, py: 152, w: 300, h: 320, yaw: 35, eye: 1.5}),
      ref: v => paint(full, v, {...REF, light: LAMP}), turned: v => horizon(v, false) + cage(v, B) + paint(full, v, FINAL_LIT) + name(v),
      steps: [
        v => horizon(v) + cage(v, B, true),
        v => horizon(v) + cage(v, B) + faint(v, diag) + fresh(v, mids) + seg(v, quarter, NEW, 1.2, '5 4'),
        v => horizon(v, false) + paint(masses, v, LINES) + cage(v, B) + faint(v, mids),
        v => paint(blocks, v, LINES) + cage(v, B) + fresh(v, arms),
        v => cage(v, B) + paint(full, v, FINAL_LIT)
      ]};
  })();

  /* ---------- 5. mug: a cylinder in a box, .82 wide and .95 tall, with its handle on a plane through the axis ---------- */
  Scenes.mug = (() => {
    const r = .41, H = .95, B = [-r, r, 0, H, -r, r], body = tree(toned(lathe(MUG))), full = tree(mug()), h = [.36, .74, .195, .805, -.065, .065];
    const ring = (q, y) => Array.from({length: 48}, (_, i) => { const a = i * Math.PI / 24, b = a + Math.PI / 24; return [[q * Math.cos(a), y, q * Math.sin(a)], [q * Math.cos(b), y, q * Math.sin(b)]]; });
    const axis = [[[0, 0, 0], [0, H, 0]]], square = y => [[[-r, y, -r], [r, y, r]], [[-r, y, r], [r, y, -r]]], mids = y => [[[-r, y, 0], [r, y, 0]], [[0, y, -r], [0, y, r]]];
    const plane = [[[0, 0, 0], [h[1], 0, 0]], [[0, h[3], 0], [h[1], h[3], 0]], [[0, h[2], 0], [h[1], h[2], 0]], [[h[1], 0, 0], [h[1], h[3], 0]]];
    return {tree: full, size: [300, 300], cam: around({x: .1, y: .475, z: 0, D: 3, F: 500, px: 150, py: 138, w: 300, h: 300, yaw: -28, eye: 1.75}),
      ref: v => paint(full, v, {...REF, light: LAMP}), turned: v => horizon(v, false) + seg(v, axis, OLD, 1, '4 4') + paint(full, v, FINAL_LIT) + name(v),
      steps: [
        v => horizon(v) + cage(v, B, true) + seg(v, [...square(0), ...square(H)], NEW, 1, '5 4') + fresh(v, axis),
        v => cage(v, B) + faint(v, [...square(0), ...square(H), ...axis, ...mids(0), ...mids(H)]) + fresh(v, [...ring(r, H), ...ring(r, 0)]),
        v => cage(v, B) + paint(body, v, LINES) + faint(v, axis) + fresh(v, ring(.36, H)),
        v => paint(body, v, LINES) + seg(v, plane, NEW, 1.1, '5 4') + cage(v, h, true),
        v => faint(v, axis) + paint(full, v, FINAL_LIT)
      ]};
  })();

  /* ---------- 6. living room corner: 2.4 m high, half-metre floor squares. The corner is at 0, 0 ---------- */
  Scenes.corner = (() => {
    const H = 2.4, N = 3.5, Tb = [.3, .8, 0, .6, 0, .4], Ch = [1.05, 1.91, 0, .88, .05, .93];
    const shell = [
      ...solid([{p: [[0, 0, 0], [N, 0, 0], [N, H, 0], [0, H, 0]], t: .1, out: [0, 0, 1]}]), ...solid([{p: [[0, 0, 0], [0, 0, N], [0, H, N], [0, H, 0]], t: .32, out: [1, 0, 0]}]),
      ...solid([{p: [[0, 0, 0], [N, 0, 0], [N, 0, N], [0, 0, N]], t: .22, out: [0, 1, 0]}]), ...solid([{p: [[0, H, 0], [N, H, 0], [N, H, N], [0, H, N]], t: .03, out: [0, -1, 0]}])];
    const wz = .6, wZ = 1.6, wy = .95, wY = 1.95, wm = 1.1, px = .95, pX = 1.95, py = 1.25, pY = 1.85;
    const onL = (z, Z, y, Y, t) => decal([[0, y, z], [0, y, Z], [0, Y, Z], [0, Y, z]], t, [1, 0, 0]), onR = (x, X, y, Y, t) => decal([[x, y, 0], [X, y, 0], [X, Y, 0], [x, Y, 0]], t, [0, 0, 1]);
    const things = [...onL(wz, wZ, wy, wY, 0), ...onL(wz + .05, wm - .025, wy + .05, wY - .05, .1), ...onL(wm + .025, wZ - .05, wy + .05, wY - .05, .1), ...onR(px, pX, py, pY, 0), ...onR(px + .06, pX - .06, py + .06, pY - .06, .3)];
    const chair = toned(shift(armchair(), [1.48, 0, .55])), side = table(0, .5, [.55, 0, .2]), light = toned(shift(lamp(), [2.3, 0, .35]));
    const empty = tree(shell), full = tree([...shell, ...things, ...chair, ...side]), lit = tree([...shell, ...things, ...chair, ...side, ...light]);
    const walls = [[[0, 0, 0], [0, H, 0]], ...[0, H].flatMap(y => [[[0, y, 0], [N, y, 0]], [[0, y, 0], [0, y, N]]])];
    const K = [.5, 1, 1.5, 2, 2.5, 3], grid = K.flatMap(k => [[[k, 0, 0], [k, 0, N]], [[0, 0, k], [N, 0, k]]]), diag = [0, .5, 1].map(k => [[k, 0, 0], [k + 2, 0, 2]]);
    const heights = [[[0, .6, 0], [Tb[1], .6, 0]], [[0, .88, 0], [Ch[1], .88, 0]]];
    const win = [[[0, wy, wz], [0, wy, wZ]], [[0, wY, wz], [0, wY, wZ]], ...[wz, wm, wZ].map(z => [[0, wy, z], [0, wY, z]])];
    const pic = [[[px, py, 0], [pX, py, 0]], [[pX, py, 0], [pX, pY, 0]], [[pX, pY, 0], [px, pY, 0]], [[px, pY, 0], [px, py, 0]]];
    /* Where the squares' diagonals meet the horizon. */
    const dvp = v => { const x = 200 + v.F * Math.tan(Math.PI / 4 - v.yaw); return dotAt([x, v.hy], HOR) + word(x + 7, v.hy - 8, 'Diagonals'); };
    const way = v => horizon(v) + word(8, v.hy + 17, '\u2190 Left VP') + word(v.w - 72, v.hy + 17, 'Right VP \u2192');
    const thin = {shade: 0, w: 1.1, c: 1.1}, last = {...FINAL, c: 2};
    return {tree: lit, size: [400, 300], close: [180, 130, 176, 132], cam: o => camera({x: .9, y: 1.05, z: .9, D: 3.4, F: 330, px: 200, py: 150, w: 400, h: 300, yaw: 40, eye: 1.5, ...o}),
      ref: v => paint(full, v, {...REF, w: .8, c: 1.1}), turned: v => paint(full, v, last) + way(v), extra: v => paint(lit, v, last) + cage(v, [2.1, 2.5, 0, 1.55, .15, .55]),
      steps: [
        v => fresh(v, walls) + way(v),
        v => paint(empty, v, thin) + fresh(v, grid) + seg(v, diag, HOR, 1.2, '5 4') + horizon(v) + dvp(v),
        v => paint(empty, v, thin) + faint(v, grid) + seg(v, heights, NEW, 1.2, '5 4') + cage(v, Tb, true) + cage(v, Ch, true) + horizon(v),
        v => paint(empty, v, thin) + faint(v, grid) + cage(v, Tb) + cage(v, Ch) + seg(v, cross([0, wz], [0, wZ], wy, wY), NEW, 1, '5 4') + fresh(v, [...win, ...pic]) + horizon(v),
        v => paint(full, v, last)
      ]};
  })();

  /* ---------- small pictures for the warm-up drills ---------- */
  const W = 200, Hh = 120, see = (x, o) => camera({x: 0, y: .5, z: 0, D: 5, F: 210, px: x, py: 72, w: W, h: Hh, yaw: 35, eye: 1.7, ...o});
  const cube = (x, o, B = [-.5, .5, 0, 1, -.5, .5]) => cage(see(x, o), B, true), page = s => `<svg viewBox="0 0 ${W} ${Hh}" aria-hidden="true">${s}</svg>`;
  const blue = y => line([0, y], [W, y], 1.2, HOR, '6 5'), hit = (x, y) => dotAt([x, y], HOR);
  const oval = (x, y, a, b) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="none" stroke="${NEW}" stroke-width="1.7"/>`;
  Scenes.drills = {
    boxes: () => page(blue(22) + cube(42, {yaw: 25}) + cube(104, {yaw: 50, py: 82}) + cube(166, {yaw: 35, py: 66, F: 190})),
    centers: () => { const v = see(100, {F: 330, py: 56, yaw: 40}); return page(cage(v, [-.5, .5, 0, 1, -.5, .5]) + fresh(v, [...cross([-.5, .5], [.5, .5], 0, 1), ...cross([.5, .5], [.5, -.5], 0, 1)]) + seg(v, [[[0, 0, .5], [0, 1, .5]], [[.5, 0, 0], [.5, 1, 0]]], NEW, 1.2, '5 4')); },
    left: () => page(blue(34) + [14, 34, 54, 74, 94, 112].map(y => line([12, 34], [176, y], 1.6, NEW)).join('') + line([176, 8], [176, 116], 1.6, '#1c1b19') + hit(12, 34)),
    upright: () => page([20, 52, 84, 116, 148, 180].map((x, i) => line([x, 14], [x, 106], 1.7, NEW) + [14, 106].map(y => dotAt([x, y], '#1c1b19')).join('')).join('')),
    turned: () => page([0, 1, 2, 3].map(i => cube(28 + i * 48, {yaw: 10 + i * 23, F: 170, py: 62})).join('')),
    axis: () => page(line([100, 4], [100, 116], 1.2, OLD) + [[14, 3], [34, 7], [56, 11], [80, 15], [102, 13]].slice(0, 4).map(([y, b]) => oval(100, y, 42, b)).join('') + oval(100, 102, 42, 17)),
    squares: () => { const v = see(100, {F: 250, eye: 3.2, py: 32}), q = .9, R = Array.from({length: 48}, (_, i) => [i, i + 1].map(n => [q * Math.cos(n * Math.PI / 24), 0, q * Math.sin(n * Math.PI / 24)])); const c = [[-q, -q], [q, -q], [q, q], [-q, q]]; return page(faint(v, [...c.map((a, i) => { const b = c[(i + 1) % 4]; return [[a[0], 0, a[1]], [b[0], 0, b[1]]]; }), [[-q, 0, -q], [q, 0, q]], [[-q, 0, q], [q, 0, -q]], [[-q, 0, 0], [q, 0, 0]], [[0, 0, -q], [0, 0, q]]]) + fresh(v, R)); },
    onepoint: () => page(blue(56) + [[12, 8, 34], [150, 76, 34], [24, 80, 30], [140, 10, 28]].map(([x, y, s]) => {
      const c = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]], far = c.map(p => [p[0] + (100 - p[0]) * .3, p[1] + (56 - p[1]) * .3]);
      return c.map((p, i) => line(p, [100, 56], .7, OLD) + line(p, far[i], 1.4, NEW) + line(far[i], far[(i + 1) % 4], 1, NEW) + line(p, c[(i + 1) % 4], 1.9, NEW)).join('');
    }).join('') + hit(100, 56)),
    floor: () => { const P = (x, z) => [100 + x * 96 / z, 14 + 100 / z], n = [-1, -.5, 0, .5, 1], z = [1, 1.5, 2, 2.5, 3]; return page(blue(14) + n.map(x => line(P(x, 1), P(x, 3), 1.6, NEW)).join('') + z.map(d => line(P(-1, d), P(1, d), 1.6, NEW)).join('') + line(P(-1, 1), P(1, 3), 1.2, HOR, '5 4')); },
    rays: () => page(blue(50) + [[8, 1], [192, -1]].map(([x, s]) => [8, 28, 72, 90, 108].map(y => line([x, 50], [100 + s * 50, y], 1.5, NEW)).join('') + hit(x, 50)).join('')),
    halves: () => page([[14, 22, 186, 22], [14, 52, 130, 44], [14, 98, 186, 76]].map(([a, b, c, d]) => line([a, b], [c, d], 1.7, NEW) + line([(a + c) / 2, (b + d) / 2 - 8], [(a + c) / 2, (b + d) / 2 + 8], 1.4, '#1c1b19')).join('')),
    weight: () => { const v = see(100, {F: 330, py: 56}); return page(paint(tree(box(-.5, .5, 0, 1, -.5, .5)), v, {shade: 0, w: 1.2, c: 4})); }
  };
})();
