/* Built-in gesture poses: a simple wooden-mannequin figure in random, believable poses.
   makePose() returns an SVG string. Angles are in degrees: 0 points straight down,
   positive turns toward the figure's front (screen right before any mirroring). */
const Poses = (() => {
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rad = d => d * Math.PI / 180;
  // direction vector for an angle where 0 = down
  const dir = d => [Math.sin(rad(d)), Math.cos(rad(d))];
  const add = (p, d, len) => { const v = dir(d); return [p[0] + v[0] * len, p[1] + v[1] * len]; };

  const TYPES = {
    stand: () => ({torso: R(-8, 8), head: R(-15, 15),
      la: [R(-30, 20), R(-10, 40)], ra: [R(-20, 30), R(-10, 40)],
      ll: [R(-12, 4), R(-8, 8)], rl: [R(-4, 12), R(-8, 8)], hip: R(-6, 6)}),
    contrapposto: () => ({torso: R(-6, 6), head: R(-20, 20), hip: R(8, 14),
      la: [R(-10, 15), R(60, 110)], ra: [R(-15, 10), R(-10, 20)],
      ll: [R(-4, 4), R(-4, 4)], rl: [R(14, 24), R(-10, 0)]}),
    walk: () => { const s = R(18, 30); return {torso: R(2, 10), head: R(-5, 10), hip: R(-4, 4),
      la: [-s, -s + R(10, 30)], ra: [s * .9, s + R(20, 40)],
      ll: [s, R(-6, 4)], rl: [-s, -s - R(20, 40)]}; },
    run: () => { const s = R(35, 55); return {torso: R(12, 22), head: R(-10, 0), hip: R(-4, 4),
      la: [-s, R(60, 100)], ra: [s, R(90, 120)],
      ll: [s + 15, R(-30, 0)], rl: [-s, -s - R(50, 80)]}; },
    reach: () => ({torso: R(-25, -8), head: R(-40, -20), hip: R(-8, 8),
      la: [R(150, 175), R(150, 180)], ra: [R(-30, 40), R(0, 60)],
      ll: [R(-10, 0), R(-5, 5)], rl: [R(0, 15), R(-20, 0)]}),
    crouch: () => ({torso: R(30, 55), head: R(-30, -10), hip: R(-5, 5),
      la: [R(20, 70), R(40, 100)], ra: [R(10, 60), R(30, 90)],
      ll: [R(95, 120), R(-15, 5)], rl: [R(70, 100), R(-30, -5)]}),
    lunge: () => ({torso: R(-5, 15), head: R(-10, 10), hip: R(-5, 5),
      la: [R(-60, -20), R(-40, 10)], ra: [R(40, 90), R(60, 120)],
      ll: [R(70, 95), R(-10, 10)], rl: [R(-55, -35), R(-60, -40)]}),
    jump: () => ({torso: R(-10, 10), head: R(-25, 5), hip: R(-6, 6), air: R(0.6, 1.4),
      la: [R(140, 175), R(150, 190)], ra: [R(120, 170), R(130, 190)],
      ll: [R(40, 80), R(-40, -10)], rl: [R(-20, 30), R(-60, -20)]}),
    sit: () => ({torso: R(-12, 10), head: R(-15, 15), hip: 0, seat: true,
      la: [R(5, 40), R(50, 90)], ra: [R(-10, 30), R(40, 90)],
      ll: [R(80, 95), R(-5, 15)], rl: [R(70, 100), R(-20, 30)]}),
    lean: () => ({torso: R(-25, -12), head: R(-20, 0), hip: R(-10, -2),
      la: [R(-40, -10), R(-30, 0)], ra: [R(-10, 20), R(20, 60)],
      ll: [R(8, 20), R(-5, 5)], rl: [R(25, 40), R(10, 30)]}),
    throw: () => ({torso: R(-20, -5), head: R(5, 20), hip: R(-6, 6),
      la: [R(50, 90), R(80, 110)], ra: [R(-160, -120), R(-170, -130)],
      ll: [R(25, 40), R(0, 10)], rl: [R(-35, -20), R(-50, -30)]}),
    kneel: () => ({torso: R(-5, 12), head: R(-10, 10), hip: 0, kneel: true,
      la: [R(-10, 40), R(20, 90)], ra: [R(0, 50), R(30, 100)],
      ll: [R(80, 95), R(-5, 5)], rl: [R(-5, 10), R(-95, -80)]})
  };
  const NAMES = Object.keys(TYPES);

  // lengths in head units
  const L = {torso: 2.5, neck: .35, head: .55, sh: .85, hip: .45, ua: 1.35, la: 1.25, ul: 1.85, ll: 1.85, foot: .55};

  function build(t) {
    const P = {};
    P.pelvis = [0, 0];
    P.chest = add(P.pelvis, 180 + t.torso, L.torso);
    P.waist = add(P.pelvis, 180 + t.torso, L.torso * .45);
    P.neck = add(P.chest, 180 + t.torso + t.head * .3, L.neck);
    P.head = add(P.neck, 180 + t.torso + t.head, L.head);
    // shoulders and hips spread across the body (side view shows them close together)
    const perp = t.torso + 90;
    const spread = R(.15, .5);
    P.shN = add(P.chest, perp, L.sh * spread * .5); P.shF = add(P.chest, perp, -L.sh * spread * .5);
    P.hipN = add(P.pelvis, perp + t.hip, L.hip * spread * .5); P.hipF = add(P.pelvis, perp + t.hip, -L.hip * spread * .5);
    const limb = (s, a, l1, l2) => { const m = add(s, a[0], l1); return [s, m, add(m, a[1], l2)]; };
    P.armF = limb(P.shF, t.la, L.ua, L.la); P.armN = limb(P.shN, t.ra, L.ua, L.la);
    P.legF = limb(P.hipF, t.ll, L.ul, L.ll); P.legN = limb(P.hipN, t.rl, L.ul, L.ll);
    const fd = leg => { const a = leg[2]; const sh = Math.atan2(leg[2][0] - leg[1][0], leg[2][1] - leg[1][1]) * 180 / Math.PI; return add(a, sh > -40 && sh < 60 ? 90 : sh + 70, L.foot); };
    P.footF = fd(P.legF); P.footN = fd(P.legN);
    return P;
  }

  function makePose() {
    const type = pick(NAMES);
    const t = TYPES[type]();
    const P = build(t);
    const pts = [P.head, P.neck, P.chest, P.pelvis, ...P.armF, ...P.armN, ...P.legF, ...P.legN, P.footF, P.footN];
    let minX = Math.min(...pts.map(p => p[0])), maxX = Math.max(...pts.map(p => p[0]));
    let minY = Math.min(...pts.map(p => p[1])), maxY = Math.max(...pts.map(p => p[1]));
    minY -= L.head; // head radius
    const groundY = t.air ? maxY + t.air : maxY;
    const pad = 1.2;
    const vb = [minX - pad, minY - pad, (maxX - minX) + pad * 2, (groundY - minY) + pad * 2 + .4];
    const flip = Math.random() < .5;
    const sx = v => flip ? (minX + maxX) - v : v;
    const ln = (a, b, w, c) => `<line x1="${sx(a[0]).toFixed(3)}" y1="${a[1].toFixed(3)}" x2="${sx(b[0]).toFixed(3)}" y2="${b[1].toFixed(3)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    const jt = (p, r, c) => `<circle cx="${sx(p[0]).toFixed(3)}" cy="${p[1].toFixed(3)}" r="${r}" fill="${c}"/>`;
    const far = '#b9b2a6', near = '#2a2724', mid = '#5b5650', joint = '#ff5a36';
    let s = '';
    // ground and shadow
    const cx = (minX + maxX) / 2;
    s += `<ellipse cx="${sx(cx).toFixed(3)}" cy="${(groundY + .05).toFixed(3)}" rx="${((maxX - minX) / 2 + .6).toFixed(3)}" ry=".18" fill="#0000000f"/>`;
    if (t.seat) {
      const sy = P.pelvis[1] + .25;
      const sx0 = Math.min(P.pelvis[0], P.legF[1][0]) - .8;
      s += `<rect x="${(flip ? (minX + maxX) - (sx0 + 2.6) : sx0).toFixed(3)}" y="${sy.toFixed(3)}" width="2.6" height="${(groundY - sy).toFixed(3)}" fill="#ebe9e4" rx=".1"/>`;
    }
    // far limbs
    s += ln(P.legF[0], P.legF[1], .62, far) + ln(P.legF[1], P.legF[2], .5, far) + ln(P.legF[2], P.footF, .34, far);
    s += ln(P.armF[0], P.armF[1], .44, far) + ln(P.armF[1], P.armF[2], .36, far) + jt(P.armF[2], .26, far);
    // body
    s += ln(P.pelvis, P.waist, .95, mid) + ln(P.waist, P.chest, 1.05, mid);
    s += jt(P.chest, .64, mid) + jt(P.pelvis, .56, mid);
    s += ln(P.chest, P.neck, .34, mid);
    s += `<ellipse cx="${sx(P.head[0]).toFixed(3)}" cy="${P.head[1].toFixed(3)}" rx=".46" ry=".58" fill="${near}" transform="rotate(${((flip ? -1 : 1) * -(t.torso + t.head)).toFixed(1)} ${sx(P.head[0]).toFixed(3)} ${P.head[1].toFixed(3)})"/>`;
    // near limbs
    s += ln(P.legN[0], P.legN[1], .66, near) + ln(P.legN[1], P.legN[2], .52, near) + ln(P.legN[2], P.footN, .36, near);
    s += ln(P.armN[0], P.armN[1], .46, near) + ln(P.armN[1], P.armN[2], .38, near) + jt(P.armN[2], .27, near);
    // joints
    [P.armN[1], P.legN[1], P.shN, P.hipN].forEach(p => s += jt(p, .12, joint));
    return {type, svg: `<svg class="pose" viewBox="${vb.map(v => v.toFixed(3)).join(' ')}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pose: ${type}">${s}</svg>`};
  }
  return {makePose, types: NAMES};
})();
