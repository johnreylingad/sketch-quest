/* Guided exercises: draw each construction step on paper, then reveal it to check yourself. Uses helpers from app.js
   and the models in guided-scenes.js. Page numbers are the printed ones in "How to Draw"; nothing else comes from the book. */
const Guided = (() => {
  const KEYG = 'sketchquest.guided';
  /* Minutes for each part, for 30 minutes and for an hour. */
  const TIMES = {30: {warm: 3, build: 15, turn: 12}, 60: {warm: 5, build: 20, turn: 20, extra: 15}};

  /* Each step: name, `do` is what to draw before revealing it, `check` is what to compare afterwards, `pp` the book pages. */
  const overlay = {name: 'Overlay', do: 'Lay a clean sheet over your best drawing and trace only the final lines. Make the contour heaviest, edges between two visible faces lighter, and surface details lightest. Put a slightly thicker line wherever one part passes in front of another.', pp: [100, 101]};
  const LIST = [
    {id: 'carton', title: 'Milk carton', type: 'Product', sub: 'Boxes, and dividing with diagonals',
      warm: 'Draw loose boxes in two-point perspective. Draw through them, so you can see the far edges too.',
      steps: [
        {name: 'Bounding box', pp: [16], do: 'Draw the box that would exactly contain the carton. It\'s almost three times as tall as it is wide. Keep the lines light.',
          check: 'Verticals stay vertical. Both sets of receding edges converge toward the horizon line, so the edges at the bottom tilt more than the ones at the top.'},
        {name: 'Divide', pp: [30, 31], do: 'Halve both visible faces using diagonals. Halve the top half again, then halve that top quarter once more.',
          check: 'The diagonals cross at the perspective center, which is not the measured middle. All three lines meet at the front corner.'},
        {name: 'Gable', pp: [30, 31], do: 'The second line is the shoulder, and the third is the ridge. Draw a vertical through the center of the side face and mark where it meets the ridge line. Join that point to both shoulder corners, then run the ridge across.',
          check: 'The peak sits over the perspective center of the side, so the two slopes don\'t look the same length. The ridge converges with the long edges of the box.'},
        {name: 'Fin and fold', do: 'Build the fin from the ridge up to the top of the box. It\'s a thin upright slab, as wide as the carton. Then fold the gable end inward, with a crease from each shoulder corner.',
          check: 'The fin reaches the top of the bounding box and has a visible thickness. The folded end dips in behind the edge of the roof.'},
        {name: 'Band and contour', pp: [100, 101], do: 'Halve the bottom half to find the lower edge of the label band, and wrap the band around the corner. Then darken the contour.',
          check: 'The outside lines are heaviest, the edges between two visible faces are lighter, and the band is lightest.'}],
      turn: {name: 'Rotation', do: ['Draw the same carton from two other angles, without help. Start each one with its bounding box. Turn it the other way for the first, and lower the eye level for the second.', 'Draw the same carton from three other angles, without help. Start each one with its bounding box. Turn it the other way, then lower the eye level, then show the end with the folded gable almost straight on.']},
      sliders: {yaw: ['Turn the carton', -180, 180, -35, 1], eye: ['Eye level', .2, 5, 3.6, .05]}, extra: overlay},
    {id: 'bedside', title: 'Bedside table', type: 'Product', sub: 'The same skills, plus an open drawer',
      warm: 'Draw loose boxes, then find the center of one face on each with diagonals.',
      steps: [
        {name: 'Bounding box', pp: [16], do: 'Draw the box that would exactly contain the table with its drawer closed. It\'s a little taller than it is wide, and a little less deep. Keep the lines light.',
          check: 'Verticals stay vertical, and each set of receding edges converges toward the horizon line.'},
        {name: 'Divide', pp: [30, 31], do: 'Find the center of both visible faces with diagonals. Draw a level line and a vertical through each center.',
          check: 'The diagonals cross at the perspective center, which is not the measured middle. The level lines meet at the front corner.'},
        {name: 'Masses', do: 'Block in the top, the cabinet and the legs. The cabinet sits above the center line and the legs below it.',
          check: 'The top overhangs slightly, and all four feet sit inside the base of the box.'},
        {name: 'Pull the drawer', pp: [31], do: 'The drawer is pulled out by half the depth of the table. On the side face, copy the front half of the depth forward: draw a diagonal from the top of the center line, through the middle of the front edge, down to the extended base line. Place the drawer front there.',
          check: 'The drawer\'s edges converge with the other receding edges. Its front is slightly larger than it was when closed, because it\'s closer to you.'},
        {name: 'Details and contour', pp: [100, 101], do: 'Add the sides and the inside of the drawer, then the knob. Darken the contour.',
          check: 'You can see into the drawer because the horizon line is above it. The outside lines are heavier than the inside ones.'}],
      turn: {name: 'Rotation', do: ['Draw the same table from two other angles, without help. Start each one with its bounding box. Turn it the other way for the first, and lower the eye level for the second.', 'Draw the same table from three other angles, without help. Start each one with its bounding box. Turn it the other way, then lower the eye level, then draw it almost straight on.']},
      sliders: {yaw: ['Turn the table', -180, 180, -35, 1], eye: ['Eye level', .2, 2.5, 1.85, .05]}, extra: overlay},
    {id: 'room', title: 'Simple room', type: 'Interior', sub: 'One-point perspective, with the bedside table in it',
      warm: 'Draw a horizon line with one vanishing point. Add loose boxes above, on and below the line, all receding to that point.',
      steps: [
        {name: 'Walls', pp: [48], do: 'Turn your paper sideways. Draw the back wall as an almost square rectangle with space around it. Put the horizon line a little above its middle, at eye level, and the vanishing point (VP) slightly left of center. Draw the four corner lines outward, in line with the VP.',
          check: 'All four corner lines meet at the same VP. The back wall has no convergence, only level and vertical lines.'},
        {name: 'Floor grid', pp: [48], do: 'Each floor square is half a metre. Divide the bottom of the back wall into five equal parts, and draw a line from the VP through each mark. Draw the first cross line where the squares look square. Then run one diagonal through a square\'s corners: where it crosses each line gives you the next row.',
          check: 'The rows get deeper toward you, and the straight diagonal passes through the corner of a square in each row.'},
        {name: 'Table box', pp: [53], do: 'Place the table\'s bounding box in the back right corner. It\'s one square wide and a little less than one square deep. Halve the height of the back wall twice: that quarter is the table\'s height. Bring it forward along the right wall.',
          check: 'The front of the box is a true rectangle, and its receding edges go to the VP. You see its top because the horizon line is above it.'},
        {name: 'Window and picture', pp: [30, 31], do: 'Draw the window on the left wall, with its top and sill in line with the VP. Find its center with diagonals and split it into two panes. Then draw the picture on the back wall.',
          check: 'The far pane looks narrower than the near one. The picture has no convergence because it\'s on the back wall.'},
        {name: 'Table and contour', pp: [100, 101], close: true, do: 'Turn the box into the table: top, cabinet, legs, drawer and knob. Then darken the contours and leave the grid light.',
          check: 'The table stands on the floor and touches the back wall. Its contour is heavier than the lines of the room behind it.'}],
      turn: {name: 'Eye level', do: ['Draw the room twice more, smaller. Start from the same back wall each time, and move only the horizon line. First sit on the floor, then stand on a chair.', 'Draw the room three more times, smaller. Start from the same back wall each time. First sit on the floor, then stand on a chair, then step to the right so the VP moves with you.']},
      sliders: {eye: ['Eye level', .5, 2.2, .6, .05], side: ['Step left or right', -.9, .9, -.15, .05]},
      extra: {name: 'Add a bed', pp: [53], do: 'Add a bed along the back wall, to the left of the table. It\'s four squares long and two squares deep, and its top is slightly lower than the table. Draw its bounding box on the grid first, then the base, mattress and pillow.',
        check: 'The bed stops just short of the table and hides its lower left side. Its front is a true rectangle, and its ends go to the VP.'}}
  ];
  const OWN = {id: 'own', title: 'Your own photo'};
  const CHECK = {
    object: [['Find the horizon line', 'Decide where your eye level was when you took the photo. If you can see the top of the object, it\'s above the object.'], ['Draw the bounding box', 'Use light lines, and draw through to the far edges.'], ['Check the convergence', 'Extend each set of receding edges. They should meet on the horizon line.'], ['Find the centers', 'Draw diagonals on each visible face.'],
      ['Block in the main masses', 'Use only boxes and cylinders for now. Compare the proportions with the photo.'], ['Place the ellipses', 'Draw the minor axis first, then the ellipse. Skip this if nothing is round.'], ['Add the details', 'Work from large to small, and keep them on the surface they belong to.'], ['Darken the contour', 'Outside lines are heaviest, and surface details are lightest.'], ['Rotate it', 'Draw the same object from one other angle, without the photo.']],
    room: [['Find the horizon line', 'It sits at the height of the camera. Lines above it slope down as they recede, and lines below it slope up.'], ['Find the vanishing points', 'A wall facing you straight on means one-point perspective. Facing a corner means two-point.'], ['Draw the room as a box', 'Start with the back wall or the far corner, then the floor and ceiling lines.'], ['Lay a floor grid', 'Draw one square that looks right, then use diagonals to repeat it.'],
      ['Place furniture as bounding boxes', 'Start from the footprint on the floor, then raise the height.'], ['Compare the heights', 'Check each piece against the wall, the door and the horizon line.'], ['Add doors and windows', 'Use diagonals to find their centers.'], ['Darken the contours', 'Nearer objects get heavier lines. Leave the construction light.'], ['Change the eye level', 'Make a small sketch of the same room from a lower or higher eye level.']]
  };
  const find = id => LIST.find(x => x.id === id);

  /* ---------- the session in progress. It's saved as you go, so a phone that closes the app doesn't lose it ---------- */
  let R = null, clock = new Clock(), tick = null, photo = '', stored = 0, len = 30;
  function load() {
    try {
      const r = JSON.parse(TEST.ls.getItem(KEYG) || 'null');
      if (r && Date.now() - r.ts < 12 * 36e5 && (r.id === 'own' || find(r.id)) && TIMES[r.len]) { if (r.model && !Shapes.find(r.model.id)) delete r.model; R = r; clock.acc = (r.secs[part()] || 0) * 1000; }
    } catch (e) {}
  }
  function store() {
    stored = Date.now();
    try { if (!R) TEST.ls.removeItem(KEYG); else { R.secs[part()] = clock.secs; R.ts = Date.now(); TEST.ls.setItem(KEYG, JSON.stringify(R)); } } catch (e) {}
  }
  const X = () => R.id !== 'own' ? find(R.id) : R.model ? {id: 'own', title: Shapes.find(R.model.id).name} : OWN;
  function parts() {
    const t = TIMES[R.len];
    if (R.id === 'own') return [['warm', 'Warm up', t.warm], ['list', 'Draw', R.len - t.warm], ['save', 'Save', 0]];
    const x = X();
    return [['warm', 'Warm up', t.warm], ['build', 'Construct', t.build], ['turn', x.turn.name === 'Rotation' ? 'Rotate' : x.turn.name, t.turn], ...(t.extra ? [['extra', x.extra.name, t.extra]] : []), ['save', 'Save', 0]];
  }
  const part = () => parts()[R.ph][0];
  const spent = () => { R.secs[part()] = clock.secs; return Object.values(R.secs).reduce((a, b) => a + b, 0); };
  function start(id, model) {
    dropPhoto(); R = {id, model, len, ph: 0, n: 0, open: {}, secs: {}, sl: {}, ticks: {}, type: model ? Shapes.find(model.id).type || 'object' : 'object', scans: [], ts: 0}; clock = new Clock(); clock.start(); store(); render(); window.scrollTo(0, 0);
  }
  function move(d) { // to the next or previous part
    const on = clock.running || part() === 'save'; R.secs[part()] = clock.secs;
    R.ph += d; clock = new Clock(); clock.acc = (R.secs[part()] || 0) * 1000; if (on && part() !== 'save') clock.start();
    store(); render(); window.scrollTo(0, 0);
  }
  function stop() { clock.pause(); clearInterval(tick); R = null; store(); dropPhoto(); keepAwake(false); render(); window.scrollTo(0, 0); }
  function dropPhoto() { if (photo) URL.revokeObjectURL(photo); photo = ''; }
  const awake = () => !!(R && clock.running);

  /* ---------- the list of exercises ---------- */
  const runs = id => P.log.filter(l => l.kind === 'guided' && l.gid === id);
  function next() { // the first one you haven't done, otherwise the one you did longest ago
    return LIST.find(x => !runs(x.id).length) || [...LIST].sort((a, b) => runs(a.id)[0].ts - runs(b.id)[0].ts)[0];
  }
  const homeText = () => R ? `Carry on with ${X().title.toLowerCase()}` : `Next: ${next().title.toLowerCase()}`;
  function renderList(b) {
    const nx = next();
    b.innerHTML = `<h1>Guided exercises</h1>
      <p class="mut mt">Draw each step on paper first, then reveal it to check yourself. Every session stands on its own.</p>
      <div class="fld">Session length<div class="seg" id="gd-len" role="group" aria-label="Session length"><button data-v="30">30 min</button><button data-v="60">1 hour</button></div></div>
      <ol class="gdlist">${LIST.map((x, i) => { const S = Scenes[x.id], d = runs(x.id); return `<li class="card"><div class="gdpic">${Scenes.svg(S, S.ref(S.cam()), x.title)}</div>
        <div><p class="mut small">${i + 1}. ${x.type}${x === nx ? '<span class="tag">Next</span>' : ''}</p><h3>${x.title}</h3><p class="mut">${x.sub}</p>
        ${d.length ? `<p class="small gddone"><svg><use href="#i-check"/></svg>Drawn ${d.length === 1 ? 'once' : d.length + ' times'}, last on ${nice(d[0].d)}</p>` : ''}
        <button class="btn ${x === nx ? 'pri' : ''}" data-go="${x.id}">Start</button></div></li>`; }).join('')}</ol>
      <div class="card mt"><h3>Your own photo</h3><p class="mut">Free practice with a product or a room you photographed, and a general checklist instead of steps. Step back and zoom in when you take the photo, because close-up shots distort the perspective.</p><button class="btn mt" data-go="own">Start free practice</button></div>`;
    seg('gd-len', len, v => { len = +v; });
    b.querySelectorAll('[data-go]').forEach(x => x.onclick = () => start(x.dataset.go));
  }

  /* ---------- a session ---------- */
  const pages = pp => pp ? `<button class="link gdpp" data-pp="${pp[0]}">How to Draw, ${pp.length > 1 ? `pages ${pp[0]} to ${pp[1]}` : `page ${pp[0]}`}</button>` : '';
  const pic = (label, svg, cls = '') => `<figure class="gdfig ${cls}"><figcaption>${label}</figcaption><button class="gdzoom" aria-label="${label}, enlarge or shrink">${svg}</button></figure>`;
  const todo = (title, text) => `<div class="gdnow"><h2>${title}</h2><p class="how">${text}</p></div>`;
  const checkBox = text => `<p class="tip"><b>Check:</b> ${text}</p>`;
  const waiting = S => `<div class="gdwait" style="aspect-ratio:${S.size.join('/')}"><span>Draw first,<br>then reveal</span></div>`;
  const wide = S => S.size[0] > S.size[1] ? ' wide' : '';
  const figs = (S, a, b) => `<div class="gdfigs${wide(S)}">${a}${b}</div>`;
  const row = (back, main, more = '') => `<div class="row gdrow"><button class="btn" id="gd-back"${back ? '' : ' disabled'}>Back</button>${more}<button class="btn pri" id="gd-next">${main}</button></div>`;

  function render() {
    const b = $('gd-body'); clearInterval(tick);
    if (!R) return renderList(b);
    const PP = parts(), me = part(), x = X(), last = PP[R.ph + 1];
    b.innerHTML = `<div class="gdtop"><h1>${x.title}</h1><button class="btn" id="gd-quit">End session</button></div>
      <div class="steps gdsteps">${PP.map((p, i) => `<span class="${i < R.ph ? 'done' : i === R.ph ? 'on' : ''}"${i === R.ph ? ' aria-current="step"' : ''}>${p[1]}</span>`).join('')}</div>
      ${me === 'save' ? '' : '<div class="gdtime"><b id="gd-clock"></b><div class="ring"><i id="gd-ring"></i></div><button class="btn" id="gd-pause"></button></div>'}
      <div id="gd-part"></div>`;
    const c = $('gd-part'), S = Scenes[x.id], on = 'Next: ' + (last ? last[1].toLowerCase() : '');
    const nextPart = () => move(1), backPart = () => move(-1);
    let fwd = nextPart, back = backPart;

    if (me === 'warm') {
      c.innerHTML = todo('Warm up', R.id === 'own' ? 'Draw loose boxes and ellipses, or whatever your ' + (R.model ? 'model' : 'photo') + ' needs most.' : x.warm) + pages([14, 16]) + row(false, on);
    } else if (me === 'build') {
      const N = x.steps.length, n = R.n, cur = x.steps[n - 1], nx = x.steps[n], v = S.cam();
      const close = (nx && nx.close) || (cur && cur.close);
      c.innerHTML = figs(S, pic('Reference', Scenes.svg(S, S.ref(v), 'Reference: ' + x.title)), n ? pic(`Step ${n}: ${cur.name.toLowerCase()}`, Scenes.svg(S, S.steps[n - 1](v), `Step ${n}: ${cur.name}`)) : `<figure class="gdfig"><figcaption>Your turn</figcaption>${waiting(S)}</figure>`)
        + (close ? `<div class="gdclose">${pic('Close-up of the table', Scenes.svg(S, S.ref(v), 'Close-up of the table', S.close))}</div>` : '')
        + (cur ? checkBox(cur.check) : '') + (nx ? todo(`Draw step ${n + 1} of ${N}: ${nx.name.toLowerCase()}`, nx.do) + pages(nx.pp) : todo('Construction done', 'Correct anything that\'s off before you move on.'))
        + row(true, nx ? `Reveal step ${n + 1}` : on);
      fwd = () => { if (!nx) return move(1); R.n++; store(); render(); show1(); };
      back = () => { if (!n) return move(-1); R.n--; store(); render(); };
    } else if (me === 'turn') {
      const t = x.turn, open = R.open.turn, k = x.sliders;
      const val = id => R.sl[id] == null ? k[id][3] : R.sl[id], cam = () => S.cam(Object.fromEntries(Object.keys(k).map(id => [id, val(id)])));
      const inner = () => Scenes.svg(S, S.turned(cam()), x.title + ' from the angle you chose');
      c.innerHTML = figs(S, pic('Reference', Scenes.svg(S, S.ref(S.cam()), 'Reference: ' + x.title)), open ? pic('Your angle', inner(), 'gdlive') : `<figure class="gdfig"><figcaption>Your turn</figcaption>${waiting(S)}</figure>`)
        + (open ? `<div class="gdsl">${Object.keys(k).map(id => `<label>${k[id][0]}<input type="range" data-s="${id}" min="${k[id][1]}" max="${k[id][2]}" step="${k[id][4]}" value="${val(id)}"></label>`).join('')}</div>` + checkBox((k.yaw ? 'Drag the picture or move the sliders' : 'Move the sliders') + ' to match each angle you drew, then compare the convergence and the proportions.') : todo(t.name, t.do[R.len === 60 ? 1 : 0]) + pages(x.id === 'room' ? [53] : [51, 52]))
        + row(true, open ? on : 'Check my drawings');
      c.querySelectorAll('[data-s]').forEach(s => { s.oninput = () => { R.sl[s.dataset.s] = +s.value; c.querySelector('.gdlive .gdzoom').innerHTML = inner(); }; s.onchange = store; });
      if (open && k.yaw) spin(c.querySelector('.gdlive .gdzoom'), c.querySelector('[data-s=yaw]'));
      fwd = () => { if (open) return move(1); R.open.turn = 1; store(); render(); show1(); };
      back = () => { if (!open) return move(-1); R.open.turn = 0; store(); render(); };
    } else if (me === 'extra') {
      const e = x.extra, can = !!e.check, open = can && R.open.extra, v = S.cam();
      c.innerHTML = (can ? figs(S, pic('Reference', Scenes.svg(S, S.ref(v), 'Reference: ' + x.title)), open ? pic(e.name, Scenes.svg(S, S.extra(v), e.name)) : `<figure class="gdfig"><figcaption>Your turn</figcaption>${waiting(S)}</figure>`) : `<div class="gdfigs one">${pic('Line weight', Scenes.svg(S, S.steps[S.steps.length - 1](v), 'Line weight example'))}</div>`)
        + (open ? checkBox(e.check) : todo(e.name, e.do) + pages(e.pp)) + row(true, can && !open ? 'Reveal the bed' : on);
      fwd = () => { if (!can || open) return move(1); R.open.extra = 1; store(); render(); show1(); };
      back = () => { if (!open) return move(-1); R.open.extra = 0; store(); render(); };
    } else if (me === 'list') {
      const L = CHECK[R.type], say = t => R.model ? t.replace(' when you took the photo', '').replace(/the photo/g, 'the model') : t, T = R.ticks[R.type] = R.ticks[R.type] || {};
      c.innerHTML = `<div class="fld">What are you drawing?<div class="seg" id="gd-type" role="group" aria-label="What are you drawing?"><button data-v="object">A product</button><button data-v="room">A room</button></div></div>
        ${R.model ? '<div id="gd-model"></div>' : `${photo ? `<img class="gdphoto" src="${photo}" alt="Your reference photo">` : ''}
        <div class="row"><button class="btn" id="gd-photo">${photo ? 'Change photo' : 'Choose a photo'}</button><button class="btn" id="gd-3d">Use a 3D model</button></div><p class="mut small gdnote">The photo stays on this device and isn't uploaded.</p>`}
        <ul class="gdcheck">${L.map((l, i) => `<li><label><input type="checkbox" data-i="${i}"${T[i] ? ' checked' : ''}><span><b>${l[0]}</b><small>${say(l[1])}</small></span></label></li>`).join('')}</ul>` + row(true, on);
      seg('gd-type', R.type, v => { R.type = v; store(); render(); });
      c.querySelectorAll('[data-i]').forEach(i => i.onchange = () => { T[i.dataset.i] = i.checked; store(); });
      if (R.model) Models.slot($('gd-model'), R.model, v => { R.model = v; store(); render(); });
      else { $('gd-photo').onclick = () => { $('gd-file').value = ''; $('gd-file').click(); }; $('gd-3d').onclick = () => show('models'); }
    } else {
      const m = Math.max(1, Math.round(spent() / 60));
      c.innerHTML = `<div class="sbox"><h2>Save your work</h2><p class="mut">${x.title}. ${m} minute${m === 1 ? '' : 's'} of drawing.</p>
        <div class="row"><button class="btn pri" id="gd-scan"><svg><use href="#i-cam"/></svg>Scan my drawing</button></div>${R.scans.map(s => `<img class="shot" src="${s.thumb}" alt="Your scan">`).join('')}
        <div class="row"><button class="btn dark" id="gd-next">Finish session</button><button class="btn" id="gd-back">Back</button></div></div>`;
      const title = R.model ? `3D model: ${x.title.toLowerCase()}` : R.id === 'own' ? `Own photo: ${R.type === 'room' ? 'room' : 'product'}` : `Guided: ${x.title.toLowerCase()}`;
      $('gd-scan').onclick = () => { const r0 = R; pickScan({kind: 'guided', title, after: r => { if (R !== r0) return; R.scans.push({id: r.id, thumb: r.thumb}); store(); if (view === 'guided') render(); }}); };
      fwd = () => {
        logSession({kind: 'guided', gid: R.id, title, ...(R.model ? {model: R.model.id} : {}), week: weekNo(), min: m, scans: R.scans.map(s => s.id)});
        const s = streak(); stop();
        toast(s > 1 ? `Session saved. ${s} day streak!` : 'Session saved. Your streak has started!');
      };
    }
    $('gd-next').onclick = fwd; $('gd-back').onclick = back;
    $('gd-quit').onclick = () => { if (spent() > 30) ask('End this session?', 'The time so far won\'t be saved.', stop, 'End'); else stop(); };
    c.querySelectorAll('.gdzoom').forEach(z => z.onclick = () => z.dragged ? z.dragged = false : z.parentNode.classList.toggle('big'));
    c.querySelectorAll('[data-pp]').forEach(p => p.onclick = () => Book.open(+p.dataset.pp));
    if (me !== 'save') timer(PP[R.ph][2] * 60);
  }
  /* Drag sideways on the picture to turn the object, all the way around. A tap still enlarges it. */
  function spin(el, slider) {
    let from = null;
    el.classList.add('gdspin');
    el.onpointerdown = e => { if (e.button) return; el.dragged = false; from = {x: e.clientX, v: +slider.value}; };
    el.onpointermove = e => {
      if (!from) return;
      const dx = e.clientX - from.x;
      if (!el.dragged) { if (Math.abs(dx) < 6) return; el.dragged = true; el.setPointerCapture(e.pointerId); }
      slider.value = ((from.v - dx * 360 / Math.min(el.clientWidth * 1.5, 600) + 180) % 360 + 360) % 360 - 180; slider.oninput();
    };
    el.onpointerup = el.onpointercancel = () => { if (from && el.dragged) store(); from = null; };
  }
  /* After a reveal, brings the pictures back into view on a small screen. */
  function show1() { const f = document.querySelector('.gdfigs'), last = f && f.lastElementChild; if (!last) return; const r = last.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 70) last.scrollIntoView({block: 'start'}); }
  function timer(total) {
    let rang = clock.secs >= total;
    const upd = () => {
      if (!$('gd-clock') || !R) return;
      const left = total - clock.secs;
      $('gd-clock').textContent = left >= 0 ? mmss(left) : '+' + mmss(-left); $('gd-clock').classList.toggle('over', left < 0);
      $('gd-ring').style.width = Math.min(100, clock.secs / total * 100) + '%';
      $('gd-pause').textContent = clock.running ? 'Pause' : 'Resume';
      if (left <= 0 && !rang && clock.running) { rang = true; beep(660); setTimeout(() => beep(990, 300), 200); toast('Time for this part is up. Move on when you\'re ready.'); }
      if (clock.running && Date.now() - stored > 10000) store();
    };
    $('gd-pause').onclick = () => { if (clock.running) clock.pause(); else clock.start(); keepAwake(clock.running); store(); upd(); };
    keepAwake(clock.running); upd(); tick = setInterval(upd, 250);
  }
  $('gd-file').onchange = e => { const f = e.target.files[0]; if (!f) return; dropPhoto(); photo = URL.createObjectURL(f); if (R && R.id === 'own') render(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.gdfig.big').forEach(f => f.classList.remove('big')); });
  document.addEventListener('visibilitychange', () => { if (R) store(); if (!document.hidden && awake()) keepAwake(true); });
  load();
  /* Free practice with a 3D model in place of a photo. */
  const withModel = v => { start('own', v); show('guided'); };
  return {render, awake, homeText, withModel, busy: () => R ? X().title : '', len: () => len, drawing: () => !!R && R.id === 'own' && R.ph < 2, swap: v => { R.model = v; R.type = Shapes.find(v.id).type || 'object'; store(); show('guided'); }};
})();
