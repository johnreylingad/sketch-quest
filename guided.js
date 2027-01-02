/* Guided exercises: draw each construction step on paper, then reveal it to check yourself. Uses helpers from app.js
   and the models in guided-scenes.js and guided-scenes-more.js. Page numbers are the printed ones in "How to Draw"; nothing else comes from the book. */
const Guided = (() => {
  const KEYG = 'sketchquest.guided';
  /* The sliders for an object you can turn all the way around, both ways. */
  const turning = (what, yaw, S) => ({yaw: [`Turn the ${what}`, -180, 180, yaw, 1], tilt: ['Tilt it up or down', -180, 180, Math.round(S.cam.tilt), 1]});
  /* Minutes for each part, for 30 minutes and for an hour. */
  const TIMES = {30: {warm: 3, build: 15, turn: 12}, 60: {warm: 5, build: 20, turn: 20, extra: 15}};

  /* Warm-up drills: [name, what to do]. Each has a picture in Scenes.drills. */
  const DRILLS = {
    boxes: ['Boxes in two-point', 'Draw six loose boxes below a horizon line. Draw through them, so you can see the far edges too.'],
    centers: ['Centers', 'Draw four box faces going into depth. Cross the diagonals on each one and put a vertical through the center.'],
    left: ['Edges to the left vanishing point', 'Draw a horizon line, a vanishing point (VP) at its left end and a vertical on the right. Run six lines from the vertical to the VP. The lowest one tilts the most, which is the edge that usually ends up too flat.'],
    upright: ['True verticals', 'Put ten pairs of dots, one above the other, and join each pair in one stroke. Compare them with the side of your paper.'],
    turned: ['Turned boxes', 'Draw the same box five times in a row, turned a little more each time. As one side gets wider, the other gets narrower.'],
    axis: ['Ellipses on an axis', 'Draw a vertical line and stack five ellipses on it. The line is their minor axis. Start almost flat near eye level, and open each one a little more below it.'],
    squares: ['Circles in squares', 'Draw three squares lying flat in perspective. Fit an ellipse in each one, touching the middle of all four sides.'],
    onepoint: ['One-point boxes', 'Draw a horizon line with one VP. Add loose boxes above, on and below the line, all receding to that point.'],
    floor: ['Floor squares', 'Draw one row of floor squares going to a VP. Use a diagonal to place the next three rows.'],
    rays: ['Long lines to two points', 'Put a VP at each edge of the paper. Draw long straight lines to both, above and below the horizon line. Hover over the path first, then draw it in one stroke.'],
    halves: ['Halving by eye', 'Draw ten lines of different lengths and mark the middle of each by eye. Measure them, and see which way you drift.'],
    weight: ['Line weight', 'Draw four boxes. Go over the outside lines once more, and leave the inside edges thin.']
  };
  /* What can go wrong in a drawing, and the drill that helps with it. */
  const SLIPS = [['left', 'Receding edges too flat'], ['upright', 'Verticals leaned'], ['halves', 'Proportions were off'], ['axis', 'Ellipses tilted'], ['weight', 'Line weight too even']];

  /* The stages, in the order they build on each other. Curved forms has no sessions yet. */
  const STAGES = ['Boxes', 'Ellipses', 'Rooms', 'Curved forms'];
  /* The order of LIST is the order the app suggests: a room after every two products. `warm` has the session's own drills,
     and `slip` is what most often goes wrong in it, for when you don't say. Each step: name, `do` is what to draw before revealing it, `check` is what to compare afterwards, `pp` the book pages. */
  const overlay = {name: 'Overlay', do: 'Lay a clean sheet over your best drawing and trace only the final lines. Make the contour heaviest, edges between two visible faces lighter, and surface details lightest. Put a slightly thicker line wherever one part passes in front of another.', pp: [100, 101]};
  const LIST = [
    {id: 'carton', title: 'Milk carton', stage: 0, sub: 'Dividing a box with diagonals',
      warm: ['boxes', 'centers'], slip: 'left',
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
      sliders: turning('carton', -35, Scenes.carton), extra: overlay},
    {id: 'bedside', title: 'Bedside table', stage: 0, sub: 'The same skills, plus an open drawer',
      warm: ['boxes', 'centers'], slip: 'left',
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
      sliders: turning('table', -35, Scenes.bedside), extra: overlay},
    {id: 'room', title: 'Simple room', stage: 2, sub: 'One-point perspective, with the bedside table in it',
      warm: ['onepoint', 'floor'], slip: 'halves',
      steps: [
        {name: 'Walls', pp: [48], do: 'Turn your paper sideways. Draw the back wall as an almost square rectangle with space around it. Put the horizon line a little above its middle, at eye level, and the vanishing point (VP) slightly left of center. Draw the four corner lines outward, in line with the VP.',
          check: 'All four corner lines meet at the same VP. The back wall has no convergence, only level and vertical lines.'},
        {name: 'Floor grid', pp: [48], do: 'Each floor square is half a metre. Divide the bottom of the back wall into five equal parts, and draw a line from the VP through each mark. Draw the first cross line where the squares look square. Then run one diagonal through a square\'s corners: where it crosses each line gives you the next row.',
          check: 'The rows get deeper toward you, and the straight diagonal passes through the corner of a square in each row.'},
        {name: 'Table box', pp: [53], do: 'Place the table\'s bounding box in the back right corner. It\'s one square wide and a little less than one square deep. Halve the height of the back wall twice: that quarter is the table\'s height. Bring it forward along the right wall.',
          check: 'The front of the box is a true rectangle, and its receding edges go to the VP. You see its top because the horizon line is above it.'},
        {name: 'Window and picture', pp: [30, 31], do: 'Draw the window on the left wall, with its top and sill in line with the VP. Find its center with diagonals and split it into two panes. Then draw the picture on the back wall.',
          check: 'The far pane looks narrower than the near one. The picture has no convergence because it\'s on the back wall.'},
        {name: 'Table and contour', pp: [100, 101], close: 'Close-up of the table', do: 'Turn the box into the table: top, cabinet, legs, drawer and knob. Then darken the contours and leave the grid light.',
          check: 'The table stands on the floor and touches the back wall. Its contour is heavier than the lines of the room behind it.'}],
      turn: {name: 'Eye level', do: ['Draw the room twice more, smaller. Start from the same back wall each time, and move only the horizon line. First sit on the floor, then stand on a chair.', 'Draw the room three more times, smaller. Start from the same back wall each time. First sit on the floor, then stand on a chair, then step to the right so the VP moves with you.'], pp: [53]},
      sliders: {eye: ['Eye level', .5, 2.2, .6, .05], side: ['Step left or right', -.9, .9, -.15, .05]},
      extra: {name: 'Add a bed', reveal: 'Reveal the bed', pp: [53], do: 'Add a bed along the back wall, to the left of the table. It\'s four squares long and two squares deep, and its top is slightly lower than the table. Draw its bounding box on the grid first, then the base, mattress and pillow.',
        check: 'The bed stops just short of the table and hides its lower left side. Its front is a true rectangle, and its ends go to the VP.'}},
    {id: 'armchair', title: 'Armchair', stage: 0, sub: 'Cutting one box into parts, then softening it',
      warm: ['turned', 'centers'], slip: 'halves',
      steps: [
        {name: 'Bounding box', pp: [16], do: 'Draw the box that would exactly contain the chair. It\'s as good as a cube. Keep the lines light.',
          check: 'All the sides look equally long once you allow for the angle. If it looks like a tall box or a flat one, correct it now, because every later step depends on it.'},
        {name: 'Divide', pp: [30, 31], do: 'Find the center of both visible faces with diagonals. Draw a level line through them at half the height: that\'s the seat. On the side face, halve the back half of the depth once more: that\'s the front of the backrest.',
          check: 'The level lines meet at the front corner. The backrest takes a quarter of the depth, and looks narrower than that because it\'s the far quarter.'},
        {name: 'Seat and back', do: 'Cut the box down to two masses: a block up to the seat line, and the backrest standing behind it at full height.',
          check: 'The chair is now an L from the side. The top of the seat is a flat plane, and its edges go to the same vanishing points as the box.'},
        {name: 'Arms and legs', do: 'Add the arms. Each one is about a sixth of the total width and rises a third of the way from the seat to the top. Then lift the body off the floor by a seventh of the height, and put in the legs.',
          check: 'Both arms are equally high, so a line across their fronts goes to the vanishing point. The far arm looks slightly thinner. All four legs stand on the base of the box.'},
        {name: 'Soften and contour', pp: [100, 101], do: 'Round the top of the arms and the front of the seat cushion. Lean the backrest back a little and add the back cushion. Then darken the contour.',
          check: 'The rounding stays small, so you can still feel the boxes underneath. The outside lines are heaviest.'}],
      turn: {name: 'Rotation', do: ['Draw the same chair from two other angles, without help. Start each one with its cube. Turn it the other way for the first. For the second, look down on it steeply, so the verticals converge too.', 'Draw the same chair from three other angles, without help. Start each one with its cube. Turn it the other way, then look down on it steeply so the verticals converge too, then draw it from behind.']},
      sliders: turning('chair', -35, Scenes.armchair), extra: overlay},
    {id: 'mug', title: 'Mug', stage: 1, sub: 'Ellipses on a center axis, and a handle',
      warm: ['axis', 'squares'], slip: 'axis',
      steps: [
        {name: 'Box and axis', pp: [72, 75], do: 'Draw the box that would contain the mug without its handle. It has a square base and is slightly taller than it is wide. Cross the diagonals on the top and the bottom, and join the two centers: that\'s the axis.',
          check: 'The axis is vertical. The bottom square looks deeper than the top one, because it\'s further below your eye level.'},
        {name: 'Ellipses', pp: [72, 75], do: 'Draw an ellipse in the top square and one in the bottom square. Each touches the middle of all four sides. Go around twice, lightly.',
          check: 'The axis runs along the minor axis, the short way across, so neither ellipse tilts. The bottom one is rounder than the top one.'},
        {name: 'Body', do: 'Join the two ellipses with the sides. Narrow the mug slightly toward the bottom and round the lower edge. Then draw a smaller ellipse inside the top one for the thickness of the rim.',
          check: 'The sides leave the ellipses smoothly, without a corner. The rim looks widest at the left and right, and narrowest at the front and back.'},
        {name: 'Handle box', do: 'The handle sits on a flat plane that runs out from the axis. Draw a line from the axis toward the vanishing point, and stand a thin box on that plane. It starts a fifth of the way up, ends a little below the rim, and sticks out by a bit less than half the width of the mug.',
          check: 'The top and bottom of the box go to the same vanishing point, and lines through them lead back to the axis, not to the edge of the mug.'},
        {name: 'Handle and contour', pp: [100, 101], do: 'Draw the curve of the handle inside its box. Give it a side and a thickness, like a bent strap. Then darken the contour.',
          check: 'The handle leaves the mug square to the surface and keeps the same width all along. The far side of the rim is lighter than the outside contour.'}],
      turn: {name: 'Rotation', do: ['Draw the same mug from two other angles, without help. Start each one with its axis. Point the handle toward you for the first. For the second, look down into it from high up, so the ellipses open.', 'Draw the same mug from three other angles, without help. Start each one with its axis. Point the handle toward you, then look down into it from high up, then lay it over to see the underside.'], pp: [72, 75]},
      sliders: turning('mug', -28, Scenes.mug), extra: overlay},
    {id: 'corner', title: 'Living room corner', stage: 2, sub: 'Two-point perspective, with the armchair and table in it',
      warm: ['rays', 'floor'], slip: 'left',
      steps: [
        {name: 'Walls', pp: [54, 57], do: 'Turn your paper sideways. Draw the vertical corner of the room a little left of center, and the horizon line across it, a bit above its middle. Both vanishing points fall outside your drawing, so mark them on the table or on spare sheets. From the top and bottom of the corner, draw the ceiling and floor lines.',
          check: 'The lines of the left wall go to the right VP, and those of the right wall go to the left VP. Lines above the horizon slope down toward the corner, and lines below it slope up.'},
        {name: 'Floor grid', pp: [50, 52], do: 'Each floor square is half a metre, about a fifth of the wall\'s height. Draw the one in the corner first, until it looks square. Extend its diagonal back to the horizon line and mark that point: the diagonals of all the squares go there. Use it to place the next squares one by one.',
          check: 'Every line belongs to one of three points: left VP, right VP or the diagonals\' point. The squares grow evenly toward you.'},
        {name: 'Furniture boxes', pp: [53], do: 'On the floor along the right wall, mark the footprint of the table: one square wide and a little less deep, close to the corner. Leave half a square, then mark the chair: almost two squares each way. Measure the heights on the corner of the room, a quarter of it for the table and a bit over a third for the chair. Carry them along the wall.',
          check: 'You can see the top of both boxes, because they\'re below the horizon line. The chair is close to a cube.'},
        {name: 'Window and picture', pp: [30, 31], do: 'Draw the window on the left wall, with its top and sill going to the right VP. Find its center with diagonals and split it into two panes. Then draw the picture on the right wall, above the chair.',
          check: 'The horizon line passes through both. Edges above it slope one way and edges below it slope the other way.'},
        {name: 'Furniture and contour', pp: [100, 101], close: 'Close-up of the chair and table', do: 'Turn the boxes into the armchair and the bedside table, the way you built them before. Then darken the contours and leave the grid light.',
          check: 'The chair covers part of the table, so its contour is the heaviest line there. Everything stands on the floor.'}],
      turn: {name: 'Eye level', do: ['Draw the corner twice more, smaller. First sit on the floor, so the horizon line drops. Then stand up again and turn your head, so one wall gets longer and the other shorter.', 'Draw the corner three more times, smaller. First sit on the floor, then stand on a chair. Then turn your head, so one wall gets longer and the other shorter.'], pp: [50, 53]},
      sliders: {eye: ['Eye level', .5, 2.2, .6, .05], yaw: ['Turn your head', 20, 65, 40, 1]},
      extra: {name: 'Add a lamp', reveal: 'Reveal the lamp', pp: [72, 75], do: 'Stand a floor lamp to the right of the chair. It reaches about two thirds of the way up the wall, just above your eye level. Draw its box on the grid, then the axis, then the ellipses of the base and the shade.',
        check: 'The pole is the axis of every ellipse. The top of the shade is almost at the horizon line, so its ellipse is nearly flat, and the base is the roundest.'}}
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
  const spent = () => { if (!R) return 0; R.secs[part()] = clock.secs; return Object.values(R.secs).reduce((a, b) => a + b, 0); };
  function start(id, model) {
    dropPhoto(); R = {id, model, len, ph: 0, n: 0, open: {}, secs: {}, sl: {}, ticks: {}, type: model ? Shapes.find(model.id).type || 'object' : 'object', scans: [], ts: 0}; clock = new Clock(); clock.start(); store(); render(); window.scrollTo(0, 0);
  }
  function move(d) { // to the next or previous part
    const on = clock.running || part() === 'save'; R.secs[part()] = clock.secs;
    R.ph += d; clock = new Clock(); clock.acc = (R.secs[part()] || 0) * 1000; if (on && part() !== 'save') clock.start();
    store(); render(); window.scrollTo(0, 0);
  }
  function stop() { clock.pause(); clearInterval(tick); R = null; store(); dropPhoto(); keepAwake(false); show('home'); }
  function dropPhoto() { if (photo) URL.revokeObjectURL(photo); photo = ''; }
  const awake = () => !!(R && clock.running);

  /* ---------- the Draw page: the next session, the stages and every session ---------- */
  const runs = id => P.log.filter(l => l.kind === 'guided' && l.gid === id);
  const done = x => runs(x.id).length > 0;
  function next() { // the first one you haven't done, otherwise the one you did longest ago
    return LIST.find(x => !done(x)) || [...LIST].sort((a, b) => runs(a.id)[0].ts - runs(b.id)[0].ts)[0];
  }
  /* Leaves whatever is in progress, asking first when there's time on it, and then runs f. */
  function begin(f) {
    const free = S && S.wc.secs + S.ec.secs > 30 ? S.task.title : '', what = free || (R ? X().title : '');
    const go = () => { dropSession(); f(); };
    if (what) ask('End your current session?', `"${what}" is still in progress. The time so far won't be saved.`, go, 'End it'); else go();
  }
  const open = id => R && R.id === id ? show('guided') : begin(() => { start(id); show('guided'); });
  function home() {
    const x = R ? X() : next(), Sc = Scenes[x.id], n = LIST.indexOf(x), t = x.stage == null ? '' : STAGES[x.stage];
    $('h-next').innerHTML = `${Sc ? `<span class="nxpic">${Scenes.svg(Sc, Sc.ref(Sc.cam()), '')}</span>` : ''}
      <span class="nxt"><small>${R ? 'In progress' : done(x) ? 'Draw it again' : 'Next guided session'}${t ? `. Stage ${x.stage + 1}: ${t}` : ''}</small><b>${x.title}</b><span>${R ? `${parts()[R.ph][1]}, part ${R.ph + 1} of ${parts().length}` : x.sub}</span>
      <i>${R ? 'Carry on' : 'Start'}</i></span>`;
    $('h-next').onclick = () => R ? show('guided') : open(x.id);
    $('h-len').hidden = !!R; seg('gd-len', len, v => { len = +v; P.set.glen = len; save(true); });
    $('h-stages').innerHTML = STAGES.map((s, i) => { const L = LIST.filter(y => y.stage === i), k = L.filter(done).length; return `<li class="${L.length && k === L.length ? 'done' : ''}${i === x.stage ? ' now' : ''}"><b>${s}</b><span>${L.length ? `${k} of ${L.length}` : 'Coming later'}</span><i><u style="width:${L.length ? k / L.length * 100 : 0}%"></u></i></li>`; }).join('');
    $('h-all').innerHTML = LIST.map((y, i) => { const Sy = Scenes[y.id], d = runs(y.id); return `<li><button data-go="${y.id}"><span class="gdpic">${Scenes.svg(Sy, Sy.ref(Sy.cam()), '')}</span><span class="gdname"><small>${i + 1}. ${STAGES[y.stage]}${i === n && !R ? '<span class="tag">Next</span>' : ''}</small><b>${y.title}</b><small>${y.sub}</small>
      ${d.length ? `<small class="gddone"><svg><use href="#i-check"/></svg>${d.length === 1 ? 'Drawn once' : `Drawn ${d.length} times`}, ${nice(d[0].d)}</small>` : ''}</span></button></li>`; }).join('');
    $('h-all').querySelectorAll('[data-go]').forEach(b => b.onclick = () => open(b.dataset.go));
  }

  /* ---------- the warm-up ---------- */
  /* The drill for what slipped last time comes first, then the session's own. Two drills in 3 minutes, three in 5. */
  function drills() {
    const x = X(), l = P.log.find(l => l.kind === 'guided' && find(l.gid)), from = l && find(l.gid), said = l && l.slip && l.slip[0], k = l && (DRILLS[said] ? said : from.slip);
    const own = x.warm || ['boxes', 'axis'];
    return {from, said, k, list: [...new Set([k, ...own].filter(Boolean))].slice(0, R.len === 60 ? 3 : 2)};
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
    const b = $('gd-body'); clearInterval(tick); if (view !== 'guided') return;
    if (!R) return show('home');
    const PP = parts(), me = part(), x = X(), last = PP[R.ph + 1];
    b.innerHTML = `<div class="gdtop"><h1>${x.title}</h1><button class="btn" id="gd-quit">End session</button></div>
      <div class="steps gdsteps">${PP.map((p, i) => `<span class="${i < R.ph ? 'done' : i === R.ph ? 'on' : ''}"${i === R.ph ? ' aria-current="step"' : ''}>${p[1]}</span>`).join('')}</div>
      ${me === 'save' ? '' : '<div class="gdtime"><b id="gd-clock"></b><div class="ring"><i id="gd-ring"></i></div><button class="btn" id="gd-pause"></button></div>'}
      <div id="gd-part"></div>`;
    const c = $('gd-part'), S = Scenes[x.id], on = 'Next: ' + (last ? last[1].toLowerCase() : '');
    const nextPart = () => move(1), backPart = () => move(-1);
    let fwd = nextPart, back = backPart;

    if (me === 'warm') {
      const d = drills();
      c.innerHTML = `<div class="gdnow"><h2>Warm up</h2><p class="how">Spend a minute or two on each drill. Keep it loose and fast.</p></div><ol class="gddrills">${d.list.map(k => `<li>${Scenes.drills[k]()}<div>
        <h3>${DRILLS[k][0]}</h3>${k === d.k ? `<p class="gdfrom">${d.said ? `You said this slipped on the ${d.from.title.toLowerCase()}` : `Often slips on the ${d.from.title.toLowerCase()}, your last session`}</p>` : ''}<p>${DRILLS[k][1]}</p></div></li>`).join('')}</ol>` + row(false, on);
    } else if (me === 'build') {
      const N = x.steps.length, n = R.n, cur = x.steps[n - 1], nx = x.steps[n], v = S.cam();
      const near = (nx && nx.close) || (cur && cur.close);
      c.innerHTML = figs(S, pic('Reference', Scenes.svg(S, S.ref(v), 'Reference: ' + x.title)), n ? pic(`Step ${n}: ${cur.name.toLowerCase()}`, Scenes.svg(S, S.steps[n - 1](v), `Step ${n}: ${cur.name}`)) : `<figure class="gdfig"><figcaption>Your turn</figcaption>${waiting(S)}</figure>`)
        + (near ? `<div class="gdclose">${pic(near, Scenes.svg(S, S.ref(v), near, S.close))}</div>` : '')
        + (cur ? checkBox(cur.check) : '') + (nx ? todo(`Draw step ${n + 1} of ${N}: ${nx.name.toLowerCase()}`, nx.do) + pages(nx.pp) : todo('Construction done', 'Correct anything that\'s off before you move on.'))
        + row(true, nx ? `Reveal step ${n + 1}` : on);
      fwd = () => { if (!nx) return move(1); R.n++; store(); render(); show1(); };
      back = () => { if (!n) return move(-1); R.n--; store(); render(); };
    } else if (me === 'turn') {
      const t = x.turn, open = R.open.turn, k = x.sliders;
      const val = id => R.sl[id] == null ? k[id][3] : R.sl[id], cam = () => S.cam(Object.fromEntries(Object.keys(k).map(id => [id, val(id)])));
      const inner = () => Scenes.svg(S, S.turned(cam()), x.title + ' from the angle you chose');
      c.innerHTML = figs(S, pic('Reference', Scenes.svg(S, S.ref(S.cam()), 'Reference: ' + x.title)), open ? pic('Your angle', inner(), 'gdlive') : `<figure class="gdfig"><figcaption>Your turn</figcaption>${waiting(S)}</figure>`)
        + (open ? `<div class="gdsl">${Object.keys(k).map(id => `<label>${k[id][0]}<input type="range" data-s="${id}" min="${k[id][1]}" max="${k[id][2]}" step="${k[id][4]}" value="${val(id)}"></label>`).join('')}</div>` + checkBox((k.tilt ? 'Drag the picture or move the sliders' : 'Move the sliders') + ' to match each angle you drew, then compare the convergence and the proportions.' + (k.tilt ? ' When you look steeply down or up, the verticals converge too. That\'s three-point perspective.' : '')) : todo(t.name, t.do[R.len === 60 ? 1 : 0]) + pages(t.pp || [51, 52]))
        + row(true, open ? on : 'Check my drawings');
      c.querySelectorAll('[data-s]').forEach(s => { s.oninput = () => { R.sl[s.dataset.s] = +s.value; c.querySelector('.gdlive .gdzoom').innerHTML = inner(); }; s.onchange = store; });
      if (open && k.tilt) spin(c.querySelector('.gdlive .gdzoom'), c.querySelector('[data-s=yaw]'), c.querySelector('[data-s=tilt]'));
      fwd = () => { if (open) return move(1); R.open.turn = 1; store(); render(); show1(); };
      back = () => { if (!open) return move(-1); R.open.turn = 0; store(); render(); };
    } else if (me === 'extra') {
      const e = x.extra, can = !!e.check, open = can && R.open.extra, v = S.cam();
      c.innerHTML = (can ? figs(S, pic('Reference', Scenes.svg(S, S.ref(v), 'Reference: ' + x.title)), open ? pic(e.name, Scenes.svg(S, S.extra(v), e.name)) : `<figure class="gdfig"><figcaption>Your turn</figcaption>${waiting(S)}</figure>`) : `<div class="gdfigs one">${pic('Line weight', Scenes.svg(S, S.steps[S.steps.length - 1](v), 'Line weight example'))}</div>`)
        + (open ? checkBox(e.check) : todo(e.name, e.do) + pages(e.pp)) + row(true, can && !open ? e.reveal : on);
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
        ${R.id === 'own' ? '' : `<div class="fld">What slipped? <span class="mut">Your next warm-up starts with it.</span><div class="tchips gdslips" role="group" aria-label="What slipped?">${SLIPS.map(([k, t]) => `<button class="tc${(R.slip || []).includes(k) ? ' in' : ''}" data-k="${k}" aria-pressed="${(R.slip || []).includes(k)}">${t}</button>`).join('')}</div></div>`}
        <div class="row"><button class="btn dark" id="gd-next">Finish session</button><button class="btn" id="gd-back">Back</button></div></div>`;
      const title = R.model ? `3D model: ${x.title.toLowerCase()}` : R.id === 'own' ? `Own photo: ${R.type === 'room' ? 'room' : 'product'}` : `Guided: ${x.title.toLowerCase()}`;
      $('gd-scan').onclick = () => { const r0 = R; pickScan({kind: 'guided', title, after: r => { if (R !== r0) return; R.scans.push({id: r.id, thumb: r.thumb}); store(); if (view === 'guided') render(); }}); };
      c.querySelectorAll('.gdslips button').forEach(b => b.onclick = () => { const k = b.dataset.k, L = R.slip || []; R.slip = L.includes(k) ? L.filter(y => y !== k) : [...L, k]; b.classList.toggle('in', R.slip.includes(k)); b.setAttribute('aria-pressed', R.slip.includes(k)); store(); });
      fwd = () => {
        logSession({kind: 'guided', gid: R.id, title, ...(R.slip && R.slip.length ? {slip: R.slip} : {}), ...(R.model ? {model: R.model.id} : {}), week: weekNo(), min: m, scans: R.scans.map(s => s.id)});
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
  /* Drag the picture to turn the object, all the way around in both directions. A tap still enlarges it. On a touch screen
     the small picture only turns sideways, so that you can still scroll the page with it. */
  function spin(el, yaw, tilt) {
    let from = null;
    const set = (s, v) => { s.value = ((v + 180) % 360 + 360) % 360 - 180; s.oninput(); };
    el.classList.add('gdspin');
    el.onpointerdown = e => { if (e.button) return; el.dragged = false; from = {x: e.clientX, y: e.clientY, yaw: +yaw.value, tilt: +tilt.value, up: e.pointerType !== 'touch' || el.parentNode.classList.contains('big')}; };
    el.onpointermove = e => {
      if (!from) return;
      const dx = e.clientX - from.x, dy = from.up ? e.clientY - from.y : 0;
      if (!el.dragged) { if (Math.hypot(dx, dy) < 6) return; el.dragged = true; el.setPointerCapture(e.pointerId); }
      const k = 360 / Math.min(el.clientWidth * 1.5, 600);
      set(yaw, from.yaw - dx * k * (Math.abs(from.tilt) > 90 ? -1 : 1)); if (from.up) set(tilt, from.tilt + dy * k); // upside down, sideways is the other way around
    };
    el.onpointerup = el.onpointercancel = () => { if (from && el.dragged) store(); from = null; };
  }
  /* After a reveal, brings the pictures back into view on a small screen. */
  function show1() { const f = document.querySelector('.gdfigs'), last = f && f.lastElementChild; if (!last) return; const r = last.getBoundingClientRect(); if (r.top < document.querySelector('.nav').offsetHeight || r.bottom > innerHeight - 150) last.scrollIntoView({block: 'start'}); }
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
  len = TIMES[P.set.glen] ? P.set.glen : 30;
  load();
  /* Free practice with a 3D model in place of a photo. */
  const withModel = v => { start('own', v); show('guided'); };
  const has = i => { const L = LIST.filter(x => x.stage === i); return L.length > 0 && L.every(done); }; // every session of a stage is done
  return {render, home, begin, awake, withModel, own: () => open('own'), active: () => !!R, count: () => LIST.filter(done).length, has, busy: () => R ? X().title : '', len: () => len, drawing: () => !!R && R.id === 'own' && R.ph < 2, swap: v => { R.model = v; R.type = Shapes.find(v.id).type || 'object'; store(); show('guided'); }};
})();
