/* The Models page: search the 3D library in model-shapes.js, turn an object fullscreen and use it in an exercise.
   Uses helpers from app.js and the sheet from refs.js. A view is {id, yaw, eye}: a model at one angle and eye level. */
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
  let V = null, done = null, from = null, due = 0, back = null;
  const stage = $('mv-s');
  function open(view, label, then) {
    V = {...view}; done = then; back = document.activeElement;
    Shapes.ready(Shapes.find(V.id));
    $('mv-t').textContent = name(V); $('mv-use').textContent = label; $('mdview').hidden = false; $('mv-h').classList.remove('off');
    keepAwake(true); paint(); stage.focus({preventScroll: true});
  }
  function close() {
    if (!V) return;
    V = null; from = null; $('mdview').hidden = true; stage.innerHTML = '';
    if (!Guided.awake() && !(S && (S.ec.running || S.wc.running))) keepAwake(false);
    if (back && back.isConnected) back.focus({preventScroll: true});
  }
  function paint() {
    if (!V) return;
    stage.innerHTML = Shapes.draw(V, stage.clientWidth, stage.clientHeight, 24);
    stage.setAttribute('aria-label', `${name(V)}, turned ${Math.round(V.yaw)} degrees`);
  }
  const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; paint(); }); };
  function turn(yaw, eye) {
    const [lo, hi] = Shapes.find(V.id).eyes;
    V.yaw = ((yaw + 180) % 360 + 360) % 360 - 180; V.eye = Math.min(hi, Math.max(lo, eye)); $('mv-h').classList.add('off'); soon();
  }
  const range = () => { const [lo, hi] = Shapes.find(V.id).eyes; return hi - lo; };
  stage.onpointerdown = e => { if (e.button || from) return; from = {id: e.pointerId, x: e.clientX, y: e.clientY, yaw: V.yaw, eye: V.eye}; stage.setPointerCapture(e.pointerId); };
  stage.onpointermove = e => {
    if (!from || e.pointerId !== from.id) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!from.on) { if (Math.hypot(dx, dy) < 4) return; from.on = true; }
    turn(from.yaw - dx * 360 / Math.min(stage.clientWidth * 1.5, 900), from.eye + dy * range() / Math.min(stage.clientHeight * .8, 600));
  };
  stage.onpointerup = stage.onpointercancel = e => { if (from && e.pointerId === from.id) from = null; };
  new ResizeObserver(soon).observe(stage);
  $('mv-x').onclick = close;
  $('mv-use').onclick = () => done({...V});
  document.addEventListener('keydown', e => {
    if (!V || !$('sheet').hidden || !$('modal').hidden) return;
    const d = {ArrowLeft: [5, 0], ArrowRight: [-5, 0], ArrowUp: [0, -.03], ArrowDown: [0, .03]}[e.key];
    if (d) { e.preventDefault(); turn(V.yaw + d[0], V.eye + d[1] * range()); } else if (e.key === 'Escape') close();
  }, true); // before the sheet's own Escape, which would hide it first

  /* ---------- use in exercise ---------- */
  function use(v) {
    const go = f => { Refs.closeSheet(); close(); f(); };
    /* Starting something new drops a session in progress, so ask first when there's time on it. */
    const begin = f => { if (S && S.wc.secs + S.ec.secs > 30) ask('Leave your current exercise?', `The time so far on "${S.task.title}" won't be saved.`, () => go(f), 'Leave'); else go(f); };
    const room = Shapes.find(v.id).type === 'room', now = S || Guided.drawing(); let week = weekNo();
    const item = (k, t, sub, kind) => `<button class="mv" data-k="${k}"><span>${esc(t)}${kind === 'arch' ? '<span class="tag arch">Architecture</span>' : ''}</span><small>${sub}</small></button>`;
    Refs.sheet(`Draw the ${name(v).toLowerCase()} in`, `<div class="narrow">
      ${now ? `<h3>Your current exercise</h3><div class="mvlist">${item('now', S ? S.task.title : Guided.busy(), '')}</div>` : ''}
      <h3${now ? ' class="mt"' : ''}>Practice</h3><div class="mvlist">${item('free', 'Free practice', P.set.fmin + ' min')}${item('own', room ? 'Room checklist' : 'Product checklist', Guided.len() + ' min')}</div>
      <h3 class="mt">Journey</h3><label class="fld">Week <select id="mu-w">${WEEKS.map((w, i) => `<option value="${i + 1}"${i + 1 === week ? ' selected' : ''}>${i + 1}. ${esc(w.t)}</option>`).join('')}</select></label>
      <div class="mvlist" id="mu-l"></div></div>`);
    const b = $('sh-b'), low = name(v).toLowerCase();
    const journey = () => {
      const W = WEEKS[week - 1], L = [...W.ex.map(e => ['main', e]), ...W.ar.map(e => ['arch', e])];
      $('mu-l').innerHTML = L.map(([k, e], i) => item(i, e[0], e[2] + ' min', k)).join('');
      $('mu-l').querySelectorAll('.mv').forEach((x, i) => x.onclick = () => { const [kind, e] = L[i], w = week; begin(() => startSession({kind, week: w, title: e[0], how: e[1], min: e[2]}, v)); });
    };
    $('mu-w').onchange = e => { week = +e.target.value; journey(); }; journey();
    if (now) b.querySelector('[data-k=now]').onclick = () => go(() => { if (S) { S.model = v; show('session'); } else Guided.swap(v); });
    b.querySelector('[data-k=free]').onclick = () => begin(() => startSession({kind: 'free', title: 'Free practice: ' + low, how: `Draw the ${low} from this angle. Start with the big simple shapes, then the main proportions, then the details.`, min: P.set.fmin}, v));
    b.querySelector('[data-k=own]').onclick = () => {
      const f = () => { S = null; Guided.withModel(v); }, busy = Guided.busy();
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
