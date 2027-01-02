/* The Models page: search the 3D library in model-shapes.js, turn an object fullscreen and use it in an exercise.
   Uses helpers from app.js and the sheet from refs.js. A view is {id, yaw, tilt}: a model turned sideways and up or down, in degrees. */
const Models = (() => {
  const name = v => Shapes.find(v.id).name, square = v => Shapes.draw(v, 300, 300);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  let q = '', tag = '';

  /* ---------- the library ---------- */
  /* Every word must start a word in the name or the tags, so "ell fur" finds furniture with ellipses. */
  function hits() {
    const W = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    return Shapes.LIST.filter(m => { const has = [m.name, ...m.tags].join(' ').toLowerCase().split(/[^a-z0-9]+/); return (!tag || m.tags.includes(tag)) && W.every(w => has.some(h => h.startsWith(w) || w === h + 's')); });
  }
  const thumbs = {};
  function render() {
    const count = {}; Shapes.LIST.forEach(m => m.tags.forEach(t => count[t] = (count[t] || 0) + 1));
    const T = Object.keys(count).filter(t => count[t] > 1).sort((a, b) => count[b] - count[a] || a.localeCompare(b)); // rarer tags are still searchable
    const now = S ? S.task.title : Guided.drawing() ? Guided.busy() : '';
    $('md-for').hidden = !now; $('md-fort').textContent = `In progress: ${now}`;
    $('md-tags').innerHTML = T.map(t => `<button class="tc${t === tag ? ' in' : ''}" data-t="${t}" aria-pressed="${t === tag}">${cap(t)} <small>${count[t]}</small></button>`).join('');
    $('md-tags').querySelectorAll('button').forEach(b => b.onclick = () => { tag = tag === b.dataset.t ? '' : b.dataset.t; render(); });
    list();
  }
  function list() {
    const L = hits();
    $('md-n').textContent = `${L.length} model${L.length === 1 ? '' : 's'}`;
    $('md-grid').innerHTML = L.map(m => `<button class="md" data-id="${m.id}"><span class="mdpic">${thumbs[m.id] || (thumbs[m.id] = square(Shapes.start(m)))}</span><b>${m.name}</b><small>${m.tags.slice(0, 3).map(cap).join(', ')}</small></button>`).join('')
      || '<div class="empty"><p>No models match that.</p><button class="btn" id="md-clear">Clear search</button></div>';
    $('md-grid').querySelectorAll('.md').forEach(b => b.onclick = () => open(Shapes.start(Shapes.find(b.dataset.id)), 'Use in exercise', use));
    if ($('md-clear')) $('md-clear').onclick = () => { q = tag = $('md-q').value = ''; render(); };
  }
  $('md-q').oninput = e => { q = e.target.value; list(); };
  $('md-back').onclick = () => show(S ? 'session' : 'guided');

  /* ---------- fullscreen ---------- */
  let V = null, Z = null, done = null, from = null, pinch = null, due = 0, back = null;
  const stage = $('mv-s'), down = new Map(); // the fingers on the picture
  const MIN = .4, MAX = 6, still = () => ({zoom: 1, dx: 0, dy: 0});
  function open(view, label, then) {
    V = {...Shapes.start(Shapes.find(view.id)), ...view}; done = then; back = document.activeElement;
    $('mv-t').textContent = name(V); $('mv-use').textContent = label; $('mdview').hidden = false; $('mv-h').classList.remove('off'); $('mv-r').disabled = true;
    keepAwake(true); frame(); paint(); stage.focus({preventScroll: true});
  }
  function close() {
    if (!V) return;
    V = from = pinch = null; down.clear(); $('mdview').hidden = true; stage.innerHTML = '';
    if (!Guided.awake() && !(S && (S.ec.running || S.wc.running))) keepAwake(false);
    if (back && back.isConnected) back.focus({preventScroll: true});
  }
  function paint() {
    if (!V) return;
    const w = stage.clientWidth, h = stage.clientHeight, on = !!P.set.mhor; let hy = 0;
    stage.innerHTML = Shapes.draw(V, w, h, 24, {...Z, horizon: on, out: y => hy = y});
    $('mv-hor').setAttribute('aria-pressed', on);
    $('mv-off').hidden = !on || hy > 4 && hy < h - 4; $('mv-off').textContent = `The horizon line is ${hy < h / 2 ? 'above' : 'below'} the picture`;
    $('mv-z').textContent = Math.round(Z.zoom * 100) + '%'; $('mv-out').disabled = Z.zoom <= MIN; $('mv-in').disabled = Z.zoom >= MAX;
    stage.setAttribute('aria-label', `${name(V)}, turned ${Math.round(V.yaw)} degrees, tilted ${Math.round(V.tilt)} degrees`);
  }
  const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; paint(); }); };
  const wrap = d => ((d + 180) % 360 + 360) % 360 - 180;
  function turn(yaw, tilt) { V.yaw = wrap(yaw); V.tilt = wrap(tilt); moved(); }
  function moved() { $('mv-h').classList.add('off'); $('mv-r').disabled = false; soon(); }
  /* The starting picture. With the horizon line on, it's smaller and moved so the object and the line both fit, unless the tilt is too steep for that. */
  function frame() {
    Z = still(); if (!P.set.mhor) return;
    const w = stage.clientWidth, h = stage.clientHeight; let hy = 0; Shapes.draw(V, w, h, 24, {out: y => hy = y});
    if (hy > 24 && hy < h - 24) return;
    const a = hy - h / 2, zoom = (h - 64) / (h / 2 - 24 + Math.abs(a)); // from the line to the far end of the object
    if (zoom >= MIN) Z = {zoom, dx: 0, dy: Math.sign(a) * (h / 2 - 40) - a * zoom, auto: true};
  }
  /* Zooms around a point of the picture, in pixels from its middle. */
  function zoomTo(z, x = 0, y = 0) {
    z = Math.min(MAX, Math.max(MIN, z)); const r = z / Z.zoom;
    Z = {zoom: z, dx: x - (x - Z.dx) * r, dy: y - (y - Z.dy) * r}; slide(0, 0);
  }
  /* Slides the picture. The object's middle can go a little past the edge when it's zoomed in, and never out of reach. */
  function slide(x, y) {
    const lim = (v, size) => { const m = size / 2 * Math.max(.8, Z.zoom); return Math.min(m, Math.max(-m, v)); };
    Z.auto = false; Z.dx = lim(Z.dx + x, stage.clientWidth); Z.dy = lim(Z.dy + y, stage.clientHeight); moved();
  }
  const side = tilt => Math.abs(tilt) > 90 ? -1 : 1; // upside down, sideways is the other way around
  /* One finger or the mouse turns. Two fingers pinch to zoom and slide, and so does Shift with a drag, like panning in Rhino. */
  const at = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
  const grip = () => { const [a, b] = [...down.values()]; return {x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))}; };
  const grab = (id, p, pan) => { from = {id, p, pan, yaw: V.yaw, tilt: V.tilt}; };
  stage.onpointerdown = e => {
    if (e.isPrimary) { down.clear(); from = pinch = null; } // the first finger down, so forget any whose lift was never reported
    if (e.button || down.size > 1) return;
    down.set(e.pointerId, at(e)); stage.setPointerCapture(e.pointerId);
    if (down.size === 2) { from = null; pinch = grip(); } else grab(e.pointerId, at(e), e.shiftKey);
  };
  stage.onpointermove = e => {
    if (!V || !down.has(e.pointerId)) return;
    const p = at(e), was = down.get(e.pointerId); down.set(e.pointerId, p);
    if (pinch) { const g = grip(); slide(g.x - pinch.x, g.y - pinch.y); zoomTo(Z.zoom * g.d / pinch.d, g.x, g.y); pinch = g; return; }
    if (!from || e.pointerId !== from.id) return;
    if (from.pan) return slide(p[0] - was[0], p[1] - was[1]);
    const dx = p[0] - from.p[0], dy = p[1] - from.p[1];
    if (!from.on) { if (Math.hypot(dx, dy) < 4) return; from.on = true; }
    const k = 360 / Math.min(stage.clientWidth * 1.5, 900);
    turn(from.yaw - dx * k * side(from.tilt), from.tilt + dy * k);
  };
  stage.onpointerup = stage.onpointercancel = e => {
    if (!down.delete(e.pointerId)) return;
    from = pinch = null; if (V && down.size) grab(...[...down][0]); // the finger that stays goes back to turning
  };
  stage.addEventListener('wheel', e => { e.preventDefault(); if (V) zoomTo(Z.zoom * Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (e.ctrlKey ? .01 : .003)), ...at(e)); }, {passive: false});
  /* iPhones also zoom the whole page with a pinch, unless it's stopped here. */
  ['gesturestart', 'gesturechange'].forEach(t => $('mdview').addEventListener(t, e => e.preventDefault(), {passive: false}));
  stage.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, {passive: false});
  const STEP = 1.25;
  $('mv-in').onclick = () => zoomTo(Z.zoom * STEP); $('mv-out').onclick = () => zoomTo(Z.zoom / STEP);
  $('mv-hor').onclick = () => { P.set.mhor = !P.set.mhor; save(true); if (P.set.mhor ? Z.zoom === 1 && !Z.dx && !Z.dy : Z.auto) frame(); paint(); };
  new ResizeObserver(soon).observe(stage);
  $('mv-x').onclick = close;
  $('mv-r').onclick = () => { const {yaw, tilt} = Shapes.start(Shapes.find(V.id)); turn(yaw, tilt); frame(); $('mv-r').disabled = true; stage.focus({preventScroll: true}); };
  $('mv-use').onclick = () => done({...V});
  document.addEventListener('keydown', e => {
    if (!V || !$('sheet').hidden || !$('modal').hidden) return;
    const d = {ArrowLeft: [5, 0], ArrowRight: [-5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5]}[e.key];
    if (d) { e.preventDefault(); turn(V.yaw + d[0] * side(V.tilt), V.tilt + d[1]); } else if (!e.ctrlKey && !e.metaKey && (e.key === '+' || e.key === '=')) $('mv-in').click(); else if (!e.ctrlKey && !e.metaKey && e.key === '-') $('mv-out').click(); else if (e.key === 'Escape') close();
  }, true); // before the sheet's own Escape, which would hide it first

  /* ---------- use in exercise ---------- */
  function use(v) {
    const go = f => { Refs.closeSheet(); close(); f(); };
    /* Starting something new drops a session in progress, so ask first when there's time on it. */
    const begin = f => { if (S && S.wc.secs + S.ec.secs > 30) ask('Leave your current exercise?', `The time so far on "${S.task.title}" won't be saved.`, () => go(f), 'Leave'); else go(f); };
    const room = Shapes.find(v.id).type === 'room', now = S || Guided.drawing();
    const item = (k, t, sub) => `<button class="mv" data-k="${k}"><span>${esc(t)}</span><small>${sub}</small></button>`;
    Refs.sheet(`Draw the ${name(v).toLowerCase()} in`, `<div class="narrow">
      ${now ? `<h3>Your current exercise</h3><div class="mvlist">${item('now', S ? S.task.title : Guided.busy(), '')}</div>` : ''}
      <h3${now ? ' class="mt"' : ''}>Practice</h3><div class="mvlist">${item('free', 'Free practice', P.set.fmin + ' min')}${item('own', room ? 'Room checklist' : 'Product checklist', Guided.len() + ' min')}</div></div>`);
    const b = $('sh-b'), low = name(v).toLowerCase();
    if (now) b.querySelector('[data-k=now]').onclick = () => go(() => { if (S) { S.model = v; show('session'); } else Guided.swap(v); });
    b.querySelector('[data-k=free]').onclick = () => begin(() => startSession({kind: 'free', title: 'Free practice: ' + low, how: `Draw the ${low} from this angle. Start with the big simple shapes, then the main proportions, then the details.`, min: P.set.fmin}, v));
    b.querySelector('[data-k=own]').onclick = () => {
      const f = () => { dropSession(); Guided.withModel(v); }, busy = Guided.busy();
      if (busy) ask('End your guided session?', `"${busy}" is still in progress. The time so far won't be saved.`, () => go(f), 'End it'); else begin(f);
    };
  }

  /* The model inside an exercise. Tap it to turn it fullscreen and keep a new angle. on(view) hears about a change. */
  function slot(el, v, on) {
    if (!v) { el.innerHTML = '<button class="link" id="ms-add">Use a 3D model as reference</button>'; $('ms-add').onclick = () => show('models'); return; }
    el.innerHTML = `<button class="mspic" id="ms-open" aria-label="${name(v)}, open fullscreen">${Shapes.draw(v, 480, 360)}</button>
      <div class="msrow"><button class="btn" id="ms-turn">Fullscreen and turn</button><button class="btn" id="ms-swap">Change model</button></div>`;
    $('ms-open').onclick = $('ms-turn').onclick = () => open(v, 'Use this angle', n => { close(); on(n); });
    $('ms-swap').onclick = () => show('models');
  }
  return {render, slot};
})();
