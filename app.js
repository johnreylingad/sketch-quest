/* Sketch Quest: daily drawing practice with streaks, a 36-week journey and scans to Google Drive. */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const KEY = 'sketchquest.v1';
const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// which exercise each weekday uses: [track, index]
const DAYPLAN = [['main', 0], ['arch', 0], ['main', 1], ['main', 2], ['arch', 1], ['main', 3], ['main', 4]];

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayIdx = d => (d.getDay() + 6) % 7; // Monday = 0
const mondayOf = d => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -dayIdx(d));
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const today = () => ymd(new Date());
const nice = s => parse(s).toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric', ...(s.slice(0, 4) === today().slice(0, 4) ? {} : {year: 'numeric'})});

/* ---------- state ---------- */
function fresh() {
  return {v: 1, t: 0, start: ymd(mondayOf(new Date())), days: {}, frozen: [], freezes: 1, best: 0,
    log: [], gestures: 0, g: {}, ms: {}, mt: {}, st: 0, ft: 0, reset: 0, badges: {}, frozenCount: 0, early: 0, late: 0,
    set: {sound: true, warm: 2, gdur: 60, gcnt: 10, gsrc: 'built', wmin: 2, fmin: 15, autoUp: true, pcat: 'any', plv: 'auto', rmode: 'gesture', rsecs: {gesture: 60, short: 600, long: 1800}, rcnt: {gesture: 10, short: 2, long: 1}}};
}
function norm(p) {
  const f = fresh(); p = Object.assign(f, p || {}); p.set = Object.assign(fresh().set, p.set || {});
  if (p.gestures && !Object.keys(p.g).length) p.g = {old: p.gestures}; // saved before gestures were counted per device
  if (p.wiped) { p.reset = p.reset || p.t; delete p.wiped; }
  if (!Array.isArray(p.log)) p.log = []; if (!Array.isArray(p.frozen)) p.frozen = [];
  return p;
}
const DEVICE = (() => { try { let d = TEST.ls.getItem('sketchquest.device'); if (!d) TEST.ls.setItem('sketchquest.device', d = 'd' + Math.random().toString(36).slice(2, 10)); return d; } catch (e) { return 'd0'; } })();
let checked = !Drive.token(); // false until this visit has looked at the progress in Drive
let P = (() => { try { return norm(JSON.parse(TEST.ls.getItem(KEY) || 'null')); } catch (e) { return fresh(); } })();
function save(quiet) {
  P.t = Date.now();
  try { TEST.ls.setItem(KEY, JSON.stringify(P)); } catch (e) {}
  if (!quiet) cloudSoon();
}

/* ---------- streaks ---------- */
const covered = d => !!P.days[d] || P.frozen.includes(d);
function applyFreezes() {
  if (!checked) return; // another device may have drawn on the missing day
  const t = today(), y = ymd(addDays(parse(t), -1));
  if (covered(y)) return;
  // find the last covered day in the past 60 days
  let last = null;
  for (let i = 2; i < 60; i++) { const d = ymd(addDays(parse(t), -i)); if (covered(d)) { last = d; break; } }
  if (!last) return;
  const gap = daysBetween(last, y); // missed days, yesterday included
  if (gap >= 1 && gap <= P.freezes) {
    for (let i = 1; i <= gap; i++) P.frozen.push(ymd(addDays(parse(last), i)));
    P.freezes -= gap; P.ft = Date.now(); P.frozenCount += 1; save(true);
    setTimeout(() => toast(gap === 1 ? 'A streak freeze saved your streak yesterday' : `${gap} streak freezes saved your streak`), 800);
  }
}
function streak() {
  let d = parse(today()); if (!covered(today())) d = addDays(d, -1);
  let n = 0; while (covered(ymd(d))) { n++; d = addDays(d, -1); }
  return n;
}

/* ---------- journey ---------- */
function weekNo() { return Math.max(1, Math.min(36, Math.floor(daysBetween(P.start, today()) / 7) + 1)); }
function rawWeek() { return Math.floor(daysBetween(P.start, today()) / 7) + 1; }
const gradeOf = w => GRADES[Math.min(2, Math.floor((w - 1) / 12))];
function task(w, di) {
  const W = WEEKS[w - 1], [tr, i] = DAYPLAN[di];
  const e = tr === 'arch' ? W.ar[i] : W.ex[i];
  return {kind: tr, week: w, day: di, title: e[0], how: e[1], min: e[2]};
}
const todayTask = () => task(weekNo(), dayIdx(new Date()));

/* ---------- stats + badges ---------- */
function stats() {
  const L = P.log.filter(l => l.kind !== 'warmup');
  return {sessions: L.length, minutes: P.log.reduce((s, l) => s + (l.min || 0), 0), best: Math.max(P.best, streak()), streak: streak(),
    gestures: P.gestures, scans: scanCount, arch: L.filter(l => l.kind === 'arch').length,
    life: L.filter(l => l.life).length, liveBuildings: L.filter(l => l.bldg).length,
    milestones: Object.keys(P.ms).length,
    prompts: L.filter(l => l.kind === 'prompt').length, promptMax: Math.max(0, ...L.filter(l => l.kind === 'prompt').map(l => l.level || 0)),
    promptCatMin: Math.min(...['object', 'scene', 'building'].map(c => L.filter(l => l.kind === 'prompt' && l.cat === c).length)), week: rawWeek(), early: P.early, late: P.late, frozen: P.frozenCount};
}
function checkBadges() {
  const s = stats(); const got = [];
  BADGES.forEach(b => { if (!P.badges[b.id] && b.test(s)) { P.badges[b.id] = today(); got.push(b.name); } });
  if (got.length) { save(); setTimeout(() => toast('Badge earned: ' + got.join(', ')), 900); }
}

/* ---------- logging a session ---------- */
function logSession(e) {
  const t = today(), now = new Date();
  const counts = e.kind !== 'warmup';
  const before = streak();
  e.d = t; e.ts = Date.now(); e.min = Math.max(1, Math.round(e.min || 1));
  P.log.unshift(e); if (P.log.length > 1500) P.log.length = 1500;
  if (counts) {
    P.days[t] = P.days[t] || {m: 0, n: 0}; P.days[t].m += e.min; P.days[t].n += 1;
    if (now.getHours() < 8) P.early++; if (now.getHours() >= 22) P.late++;
    const s = streak();
    if (s > before && s > 0 && s % 7 === 0 && P.freezes < 2) { P.freezes++; P.ft = Date.now(); setTimeout(() => toast('You earned a streak freeze for ' + s + ' days in a row'), 1600); }
    P.best = Math.max(P.best, s);
  }
  save(); checkBadges();
}

/* ---------- small helpers ---------- */
let toastT = null;
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
window.toast = toast;
function ask(title, body, yes, yesLabel, no, noLabel) {
  $('m-t').textContent = title; $('m-b').textContent = body; $('m-yes').textContent = yesLabel || 'Yes'; $('m-no').textContent = noLabel || 'Cancel';
  $('modal').hidden = false;
  $('m-yes').onclick = () => { $('modal').hidden = true; yes(); };
  $('m-no').onclick = () => { $('modal').hidden = true; if (no) no(); };
}
let actx = null;
function beep(f = 880, ms = 160) {
  if (!P.set.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = f; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(.2, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + ms / 1000);
    o.start(); o.stop(actx.currentTime + ms / 1000);
  } catch (e) {}
}
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
function seg(id, val, on) {
  document.querySelectorAll('#' + id + ' button').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.v === String(val)));
    b.onclick = () => { on(b.dataset.v); seg(id, b.dataset.v, on); };
  });
}
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); }
    if (!on && wakeLock) { wakeLock.release(); wakeLock = null; }
  } catch (e) {}
}

/* A clock that survives the phone locking or the tab sleeping. */
class Clock {
  constructor() { this.acc = 0; this.at = 0; }
  get running() { return !!this.at; }
  start() { if (!this.at) this.at = Date.now(); }
  pause() { if (this.at) { this.acc += Date.now() - this.at; this.at = 0; } }
  get secs() { return (this.acc + (this.at ? Date.now() - this.at : 0)) / 1000; }
}

/* ---------- IndexedDB for scans ---------- */
const DB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('sketchquest', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('scans', {keyPath: 'id'});
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('scans', mode); const s = t.objectStore('scans'); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }); };
  const L = TEST.layer({
    put: v => tx('readwrite', s => s.put(v)),
    get: id => tx('readonly', s => s.get(id)),
    del: id => tx('readwrite', s => s.delete(id)),
    clear: () => tx('readwrite', s => s.clear()),
    all: () => tx('readonly', s => s.getAll())
  });
  return {...L, all: () => L.all().then(a => (a || []).sort((x, y) => y.ts - x.ts))};
})();
let scanCount = 0;
async function refreshScanCount() { try { scanCount = (await DB.all()).length; } catch (e) {} }

/* ---------- routing ---------- */
let view = 'home';
const MAIN = ['home', 'journey', 'guided', 'models', 'tools', 'refs', 'book', 'gallery', 'badges', 'stats', 'settings'];
function show(v) {
  if (v === 'session' && !S) v = 'home';
  if (v === 'stage' && !ST) v = 'tools';
  if (view === 'stage' && v !== 'stage') stopStage();
  view = v;
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  const on = document.querySelector('.nav a.on'); if (on) { const n = on.parentNode; n.scrollLeft = on.offsetLeft - (n.clientWidth - on.offsetWidth) / 2; }
  if (location.hash.slice(1) !== v && MAIN.includes(v)) history.replaceState(null, '', '#' + v);
  window.scrollTo(0, 0);
  ({home: renderHome, journey: renderJourney, guided: () => Guided.render(), models: () => Models.render(), tools: renderTools, refs: () => Refs.render(), book: () => Book.render(), gallery: () => { renderGallery(); pullScans(); }, badges: renderBadges, stats: renderStats, settings: renderSettings, session: renderSession}[v] || (() => {}))();
}
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (MAIN.includes(v) && v !== view) show(v); });

/* ---------- HOME ---------- */
function greet() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
async function renderHome() {
  applyFreezes();
  const s = streak(), w = weekNo(), G = gradeOf(w), did = !!P.days[today()];
  $('h-streak').textContent = s;
  $('h-streaklbl').textContent = 'day streak';
  $('streakbox').classList.toggle('cold', s === 0);
  $('h-greet').textContent = did ? 'Nice work today' : s ? greet() + '. Keep it going' : greet() + '. Let\'s draw';
  $('h-sub').textContent = `Week ${w} of 36. ${G.name}: ${G.sub}.`;
  $('h-best').textContent = Math.max(P.best, s); $('h-frz').textContent = P.freezes; $('h-frzl').textContent = P.freezes === 1 ? 'streak freeze' : 'streak freezes';
  const ns = stats().sessions; $('h-sess').textContent = ns; $('h-sessl').textContent = ns === 1 ? 'session' : 'sessions';
  // week dots
  const mon = mondayOf(new Date());
  $('h-weekdots').innerHTML = DAYN.map((n, i) => {
    const d = ymd(addDays(mon, i)); const c = P.days[d] ? 'done' : P.frozen.includes(d) ? 'frz' : '';
    return `<div class="wd ${c} ${d === today() ? 'today' : ''}" title="${nice(d)}"><i>${c === 'done' ? '<svg><use href="#i-check"/></svg>' : c === 'frz' ? '<svg><use href="#i-snow"/></svg>' : ''}</i>${n}</div>`;
  }).join('');
  // CTA
  const T = todayTask();
  $('h-start').classList.toggle('done', did);
  $('h-starttitle').textContent = did ? 'Done for today. Go again?' : 'Start today\'s practice';
  $('h-startsub').textContent = `${T.kind === 'arch' ? 'Architecture: ' : ''}${T.title}. About ${T.min + (P.set.warm || 0)} minutes.`;
  $('h-guidedsub').textContent = Guided.homeText();
  // this week's plan
  const W = WEEKS[w - 1];
  $('h-wktitle').textContent = `Week ${w}: ${W.t}`;
  $('h-wkfocus').textContent = W.f;
  $('h-plan').innerHTML = DAYN.map((n, i) => {
    const t = task(w, i), d = ymd(addDays(mon, i));
    const done = P.log.some(l => l.d === d && l.title === t.title);
    return `<li class="${d === today() ? 'today' : ''}"><span class="d">${n}</span>
      <button class="t" data-day="${i}" style="text-align:left;min-height:44px">${esc(t.title)}${t.kind === 'arch' ? '<span class="tag arch">Architecture</span>' : ''}<small>${t.min} min</small></button>
      ${done ? '<span class="ok" aria-label="Done"><svg><use href="#i-check"/></svg></span>' : '<span></span>'}</li>`;
  }).join('');
  $('h-plan').querySelectorAll('button[data-day]').forEach(b => b.onclick = () => startSession(task(w, +b.dataset.day)));
  // recent scans
  try {
    const all = (await DB.all()).slice(0, 12);
    $('h-recentband').hidden = !all.length;
    $('h-recent').innerHTML = all.map(r => `<img src="${r.thumb}" alt="${esc(r.title)}" data-id="${esc(r.id)}">`).join('');
    $('h-recent').querySelectorAll('img').forEach(i => i.onclick = () => openViewer(i.dataset.id));
  } catch (e) { $('h-recentband').hidden = true; }
}
$('h-start').onclick = () => startSession(todayTask());
$('h-guided').onclick = () => show('guided');
$('h-gesture').onclick = () => show('tools');
$('h-prompt').onclick = () => { curPrompt = rollPrompt(P.set.pcat, P.set.plv, weekNo()); show('tools'); };
$('h-scan').onclick = () => pickScan({kind: 'free', title: ''});

/* ---------- SESSION ---------- */
let S = null, sTick = null;
function startSession(t, model) { // model: a view from the 3D library to draw from
  S = {task: t, model, step: P.set.warm > 0 ? 'warm' : 'ex', warm: WARMUPS[Math.floor(Math.random() * WARMUPS.length)],
    wc: new Clock(), ec: new Clock(), life: false, bldg: false, scans: []};
  show('session');
}
function renderSession() {
  if (!S) return show('home');
  clearInterval(sTick);
  const st = ['warm', 'ex', 'save'], i = st.indexOf(S.step);
  $('s-steps').querySelectorAll('span').forEach((s, j) => { s.className = j < i ? 'done' : j === i ? 'on' : ''; });
  $('s-steps').children[0].hidden = !(P.set.warm > 0) && S.step !== 'warm';
  const T = S.task, b = $('s-body');
  const tag = T.kind === 'prompt' ? `<span class="stars">${starTxt(T.level)}</span> <span class="tag">${esc(PROMPTS[T.cat].name)}</span>` : T.kind === 'arch' ? '<span class="tag arch">Architecture</span>' : T.kind === 'free' ? '<span class="tag">Free practice</span>' : `<span class="tag">Week ${T.week}</span>`;
  if (S.step === 'warm') {
    const total = (P.set.warm || 2) * 60;
    b.innerHTML = `<div class="sbox"><p class="mut">Warm-up, ${P.set.warm} minutes</p><h2>${esc(S.warm[0])}</h2><p class="how">${esc(S.warm[1])}</p>
      <div class="clock" id="s-clock">${mmss(total)}</div><div class="ring"><i id="s-ring"></i></div>
      <div class="row"><button class="btn pri" id="s-go">Start</button><button class="btn" id="s-skip">Skip warm-up</button><button class="btn" id="s-quit">Cancel</button></div></div>`;
    const upd = () => {
      const left = total - S.wc.secs;
      $('s-clock').textContent = mmss(left); $('s-ring').style.width = Math.min(100, S.wc.secs / total * 100) + '%';
      if (left <= 0) { beep(660); beep(990, 300); S.wc.pause(); S.step = 'ex'; renderSession(); }
    };
    $('s-go').onclick = () => { if (S.wc.running) { S.wc.pause(); $('s-go').textContent = 'Resume'; } else { S.wc.start(); keepAwake(true); $('s-go').textContent = 'Pause'; } };
    if (S.wc.running) $('s-go').textContent = 'Pause'; else if (S.wc.secs > 0) $('s-go').textContent = 'Resume';
    $('s-skip').onclick = () => { S.wc.pause(); S.step = 'ex'; renderSession(); };
    $('s-quit').onclick = quitSession;
    upd(); sTick = setInterval(upd, 250);
  } else if (S.step === 'ex') {
    const total = T.min * 60;
    b.innerHTML = `<div class="sbox"><p class="mut">${tag}</p><h2>${esc(T.title)}</h2><p class="how">${esc(T.how)}</p>
      ${T.week && T.kind !== 'prompt' ? `<p class="tip"><b>This week:</b> ${esc(WEEKS[T.week - 1].f)}</p>` : ''}
      <div class="clock" id="s-clock">${mmss(total)}</div><div class="ring"><i id="s-ring"></i></div>
      <div class="row"><button class="btn pri" id="s-go">Start timer</button><button class="btn dark" id="s-done">I'm done</button>${T.kind === 'prompt' ? '<button class="btn" id="s-reroll">Different prompt</button>' : ''}<button class="btn" id="s-swap">Pick another exercise</button><button class="btn" id="s-quit">Cancel</button></div>
      <div id="s-pick" hidden></div>
      <div id="s-model"></div></div>`;
    Models.slot($('s-model'), S.model, v => { S.model = v; renderSession(); });
    let rang = false;
    const upd = () => {
      const left = total - S.ec.secs, c = $('s-clock');
      c.textContent = left >= 0 ? mmss(left) : '+' + mmss(-left); c.classList.toggle('over', left < 0);
      $('s-ring').style.width = Math.min(100, S.ec.secs / total * 100) + '%';
      if (left <= 0 && !rang && S.ec.running) { rang = true; beep(660); setTimeout(() => beep(990, 300), 200); toast('Time! Finish up, or keep going if you\'re in the zone.'); }
    };
    if (S.ec.secs >= total) rang = true;
    $('s-go').onclick = () => { if (S.ec.running) { S.ec.pause(); $('s-go').textContent = 'Resume'; } else { S.ec.start(); keepAwake(true); $('s-go').textContent = 'Pause'; } };
    if (S.ec.running) $('s-go').textContent = 'Pause'; else if (S.ec.secs > 0) $('s-go').textContent = 'Resume';
    $('s-done').onclick = () => { S.ec.pause(); keepAwake(false); S.step = 'save'; renderSession(); };
    $('s-quit').onclick = quitSession;
    $('s-swap').hidden = T.kind === 'prompt';
    $('s-swap').onclick = () => {
      const p = $('s-pick'); p.hidden = !p.hidden; if (p.hidden) return;
      const w = T.week || weekNo();
      const opts = [...WEEKS[w - 1].ex.map((e, i) => ({kind: 'main', i, e})), ...WEEKS[w - 1].ar.map((e, i) => ({kind: 'arch', i, e}))];
      p.innerHTML = `<div class="choose">${opts.map((o, k) => `<button data-k="${k}" aria-pressed="${o.e[0] === T.title}">${esc(o.e[0])}${o.kind === 'arch' ? '<span class="tag arch">Architecture</span>' : ''}<br><small class="mut">${o.e[2]} min</small></button>`).join('')}</div>`;
      p.querySelectorAll('button').forEach(x => x.onclick = () => { const o = opts[+x.dataset.k]; S.task = {kind: o.kind, week: w, title: o.e[0], how: o.e[1], min: o.e[2]}; renderSession(); });
    };
    if ($('s-reroll')) $('s-reroll').onclick = () => { curPrompt = rollPrompt(T.cat, T.level, weekNo()); S.task = promptTask(curPrompt); renderSession(); };
    upd(); sTick = setInterval(upd, 250);
  } else {
    const mins = Math.max(1, Math.round((S.wc.secs + S.ec.secs) / 60));
    b.innerHTML = `<div class="sbox"><h2>Save your work</h2><p class="mut">${esc(T.title)}. ${mins} minute${mins === 1 ? '' : 's'} of drawing.</p>
      <div class="row"><button class="btn pri" id="s-scan"><svg><use href="#i-cam"/></svg>Scan my drawing</button></div>
      <div id="s-shots"></div>
      <label class="tog mt"><input type="checkbox" id="s-life" ${S.life ? 'checked' : ''}> I drew this from life</label>
      ${T.kind === 'arch' ? `<label class="tog"><input type="checkbox" id="s-bldg" ${S.bldg ? 'checked' : ''}> It was a real building</label>` : ''}
      <div class="row"><button class="btn dark" id="s-finish">Finish session</button><button class="btn" id="s-back">Back to the timer</button></div></div>`;
    $('s-shots').innerHTML = S.scans.map(r => `<img class="shot" src="${r.thumb}" alt="Your scan">`).join('');
    $('s-life').onchange = e => S.life = e.target.checked;
    if ($('s-bldg')) $('s-bldg').onchange = e => S.bldg = e.target.checked;
    $('s-scan').onclick = () => pickScan({kind: T.kind, title: T.title, week: T.week, after: r => { S.scans.push(r); renderSession(); }});
    $('s-back').onclick = () => { S.step = 'ex'; renderSession(); };
    $('s-finish').onclick = () => {
      const T2 = S.task;
      logSession({kind: T2.kind, cat: T2.cat, level: T2.level, title: T2.title, week: T2.week || weekNo(), min: mins, ...(S.model ? {model: S.model.id} : {}), life: S.life, bldg: S.bldg, scans: S.scans.map(r => r.id)});
      const s = streak(); S = null; keepAwake(false);
      toast(s > 1 ? `Session saved. ${s} day streak!` : 'Session saved. Your streak has started!');
      show('home');
    };
  }
}
function quitSession() {
  const used = S && (S.wc.secs + S.ec.secs) > 30;
  const go = () => { clearInterval(sTick); S = null; keepAwake(false); show('home'); };
  if (used) ask('Leave this session?', 'The time so far won\'t be saved.', go, 'Leave'); else go();
}

/* ---------- STAGE (gesture timer, warm-up drills) ---------- */
let ST = null, stTick = null;
function runStage(cfg) {
  // cfg: {items:[{secs, render()}], label, done(completedCount, secs)}
  ST = {...cfg, i: 0, clock: new Clock(), total: new Clock(), completed: 0, paused: false};
  show('stage'); keepAwake(true); stageItem(); ST.total.start();
  stTick = setInterval(stageUpd, 200);
}
function stageItem() {
  const it = ST.items[ST.i], st = ST; ST.clock = new Clock(); ST.warned = false; ST.counted = false;
  $('st-body').innerHTML = it.render ? it.render() : '';
  $('st-done').hidden = !st.countDone; $('st-next').textContent = st.countDone ? 'Skip' : 'Next';
  st.loading = !!it.mount;
  if (it.mount) {
    // the timer waits until the picture is on screen
    st.total.pause();
    it.mount($('st-body'), () => { if (ST !== st || st.items[st.i] !== it || !st.loading) return; st.loading = false; if (!st.paused) { st.clock.start(); st.total.start(); } });
  } else ST.clock.start();
  $('st-count').textContent = ST.countDone && innerWidth < 560 ? `${ST.i + 1}/${ST.items.length}` : `${ST.i + 1} of ${ST.items.length}`;
  $('st-pause').textContent = 'Pause'; ST.paused = false;
  stageUpd();
}
function stageUpd() {
  if (!ST) return;
  const it = ST.items[ST.i], left = it.secs - ST.clock.secs;
  $('st-time').textContent = left >= 0 ? mmss(left) : '+' + mmss(-left); $('st-time').classList.toggle('over', left < 0);
  $('st-prog').style.width = Math.min(100, ST.clock.secs / it.secs * 100) + '%';
  if (left <= 5.2 && left > 0 && !ST.warned && it.secs >= 30) { ST.warned = true; beep(520, 90); }
  if (left <= 0) {
    if (!it.hold) return stageNext(true);
    // longer drawings keep going after the bell until you tap Done
    if (!ST.counted) { countItem(); beep(660); setTimeout(() => beep(990, 300), 200); toast('Time! Tap Done when you\'re finished.'); }
  }
}
function countItem() {
  if (ST.counted) return;
  ST.counted = true; ST.completed++;
  const it = ST.items[ST.i]; if (it.onDone) it.onDone();
}
function stageNext(auto, skipped) {
  if (!ST) return;
  if (!skipped) countItem();
  if (auto) beep(880);
  if (ST.i + 1 >= ST.items.length) return endStage(true);
  ST.i++; stageItem();
}
function stopStage() { clearInterval(stTick); keepAwake(false); if (ST && ST.urls) ST.urls.forEach(u => URL.revokeObjectURL(u)); ST = null; }
function endStage(finished) {
  if (!ST) return;
  const c = ST, secs = c.total.secs; c.total.pause();
  clearInterval(stTick);
  const done = c.done; const n = c.completed;
  if (done) done(n, secs);
  stopStage(); show(c.back || 'tools');
}
$('st-quit').onclick = () => endStage(false);
$('st-next').onclick = () => stageNext(false, !!(ST && ST.countDone));
$('st-done').onclick = () => stageNext(false);
$('st-pause').onclick = () => {
  if (!ST) return;
  if (ST.paused) { if (!ST.loading) { ST.clock.start(); ST.total.start(); } ST.paused = false; $('st-pause').textContent = 'Pause'; }
  else { ST.clock.pause(); ST.total.pause(); ST.paused = true; $('st-pause').textContent = 'Resume'; }
};
document.addEventListener('keydown', e => {
  if (view !== 'stage' || !ST) return;
  if (e.key === ' ') { e.preventDefault(); $('st-pause').click(); }
  if (e.key === 'ArrowRight') $('st-next').click();
  if (e.key === 'Enter' && ST.countDone && !(e.target && e.target.tagName === 'BUTTON')) stageNext(false);
  if (e.key === 'Escape') endStage(false);
});

/* ---------- TOOLS ---------- */
let myPhotos = [], curPrompt = null;
const starTxt = n => '★'.repeat(n) + '<span class="off">' + '★'.repeat(5 - n) + '</span>';
function showPrompt() {
  const p = curPrompt; $('pr-box').hidden = !p; $('pr-go').hidden = !p;
  if (!p) return;
  $('pr-stars').innerHTML = starTxt(p.level); $('pr-stars').setAttribute('aria-label', p.level + ' of 5 stars');
  $('pr-catlbl').textContent = PROMPTS[p.cat].name; $('pr-min').textContent = 'About ' + p.min + ' minutes';
  $('pr-subj').textContent = 'Draw ' + p.subject; $('pr-twist').textContent = p.twist + '.';
  $('pr-roll').lastChild.textContent = 'Roll again';
}
function promptTask(p) {
  return {kind: 'prompt', cat: p.cat, level: p.level, week: weekNo(), min: p.min,
    title: p.subject.charAt(0).toUpperCase() + p.subject.slice(1) + ', ' + p.twist,
    how: `Draw ${p.subject} ${p.twist}. Start with the big simple shapes, then the main proportions, then details. ` + ['Keep it loose.', 'Draw what you see, not what you know.', 'Look more than you draw.', 'Box it in first.', 'Commit to your lines.'][p.level - 1]};
}
$('pr-roll').onclick = () => { curPrompt = rollPrompt(P.set.pcat, P.set.plv, weekNo()); showPrompt(); };
$('pr-go').onclick = () => { if (curPrompt) startSession(promptTask(curPrompt)); };
function renderTools() {
  seg('pr-cat', P.set.pcat, v => { P.set.pcat = v; save(true); });
  seg('pr-lv', P.set.plv, v => { P.set.plv = v; save(true); });
  showPrompt();
  seg('g-dur', P.set.gdur, v => { P.set.gdur = +v; save(true); });
  seg('g-cnt', P.set.gcnt, v => { P.set.gcnt = +v; save(true); });
  seg('g-src', P.set.gsrc, v => { P.set.gsrc = v; save(true); $('g-mine').hidden = v !== 'mine'; });
  seg('w-min', P.set.wmin, v => { P.set.wmin = +v; save(true); });
  seg('f-min', P.set.fmin, v => { P.set.fmin = +v; save(true); });
  $('g-mine').hidden = P.set.gsrc !== 'mine';
  $('g-filecount').textContent = myPhotos.length ? `${myPhotos.length} photos ready` : '';
}
$('g-files').onchange = e => { myPhotos = [...e.target.files].filter(f => f.type.startsWith('image/')); $('g-filecount').textContent = `${myPhotos.length} photos ready`; };
$('g-go').onclick = () => {
  const n = P.set.gcnt, secs = P.set.gdur; let items, urls = [];
  if (P.set.gsrc === 'mine') {
    if (!myPhotos.length) return toast('Pick some reference photos first');
    const pool = [...myPhotos].sort(() => Math.random() - .5);
    items = Array.from({length: n}, (_, i) => { const u = URL.createObjectURL(pool[i % pool.length]); urls.push(u); return {secs, render: () => `<img src="${u}" alt="Reference pose">`}; });
  } else {
    items = Array.from({length: n}, () => { const p = Poses.makePose(); return {secs, render: () => p.svg}; });
  }
  runStage({items, label: 'Pose', urls, done: (k, t) => {
    if (k < 1) return;
    P.gestures += k; P.g[DEVICE] = (P.g[DEVICE] || 0) + k;
    if (t >= 60) logSession({kind: 'gesture', title: `Gesture drawing: ${k} poses`, min: t / 60, life: P.set.gsrc === 'mine'});
    else { save(); checkBadges(); }
    toast(`${k} gestures done`);
  }});
};
$('w-go').onclick = () => {
  const total = P.set.wmin * 60, per = total <= 120 ? 30 : 60, n = Math.round(total / per);
  const pool = [...WARMUPS].sort(() => Math.random() - .5);
  const items = Array.from({length: n}, (_, i) => { const w = pool[i % pool.length]; return {secs: per, render: () => `<div class="drill"><h2>${esc(w[0])}</h2><p>${esc(w[1])}</p></div>`}; });
  runStage({items, label: 'Drill', done: (k, t) => { if (t > 30) { logSession({kind: 'warmup', title: 'Warm-up drills', min: t / 60}); toast('Warm-up done. Now pick an exercise!'); } }});
};
$('f-go').onclick = () => startSession({kind: 'free', title: 'Free practice', how: 'Draw anything you like: something you love, a study, or a page from your sketchbook. It all counts.', min: P.set.fmin});

/* ---------- SCANS + GALLERY ---------- */
let scanCtx = null;
function pickScan(ctx) { scanCtx = ctx; const f = $('sc-file'); f.value = ''; f.click(); }
$('sc-file').onchange = async e => {
  const file = e.target.files && e.target.files[0]; if (!file) return;
  const ctx = scanCtx || {kind: 'free'}; scanCtx = null;
  let r;
  try { r = await Scanner.open(file, ctx.title || ''); } catch (err) { return toast(err.message || 'Could not open that picture'); }
  if (!r) return;
  const rec = {id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), d: today(),
    title: r.title || ctx.title || 'Drawing', kind: ctx.kind || 'free', week: ctx.week || weekNo(), blob: r.blob, thumb: r.thumb, w: r.w, h: r.h, driveId: null};
  try { await DB.put(rec); } catch (err) { return toast('Could not save the scan on this device'); }
  scanCount++; checkBadges();
  toast('Scan saved');
  if (ctx.after) ctx.after(rec);
  if (view === 'gallery') renderGallery(); if (view === 'home') renderHome();
  if (P.set.autoUp && Drive.clientId()) uploadScan(rec, false);
};

/* ---------- adding image files, by button or drag and drop ---------- */
const isImage = f => !f.name.startsWith('._') && (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i.test(f.name));
/* A JPEG of the picture, turned the right way up and at most 2400 pixels long. */
async function shrink(file) {
  const u = URL.createObjectURL(file), img = new Image();
  try {
    img.src = u; await img.decode();
    const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); if (!blob) throw new Error('No picture');
    return {blob, canvas: c, w: c.width, h: c.height};
  } finally { URL.revokeObjectURL(u); }
}
let adding = Promise.resolve(); // one batch at a time
/* Runs `one(file, small, src)` for each picture. `have` holds the files already added, so dropping a folder twice is harmless.
   `again(keys, file)` hears about those. `hash(file)` can give a second key, for the same file under another name. When `one`
   returns false, the picture counts as already there. Resolves to the number added. */
function addFiles(files, have, one, progress, again, hash) {
  return adding = adding.then(async () => {
    const list = files.filter(isImage); let n = 0, dup = 0, bad = 0, heic = false, full = false;
    if (!list.length) { toast(files.some(f => /\.zip$/i.test(f.name)) ? 'Extract the zip first, then add the folder' : files.length ? 'Those files aren\'t images' : 'No images found'); return 0; }
    const known = await have().catch(() => new Set());
    for (const [i, f] of list.entries()) {
      progress(`Adding image ${i + 1} of ${list.length}…`);
      const src = `${f.name}|${f.size}|${f.lastModified}`, keys = [src]; if (hash) { const h = await hash(f).catch(() => ''); if (h) keys.push(h); }
      if (keys.some(k => known.has(k))) { dup++; if (again) await again(keys, f); continue; }
      let s; try { s = await shrink(f); } catch (e) { bad++; heic = heic || /hei[cf]/i.test(f.type + f.name); continue; }
      try { if (await one(f, s, src, keys[1]) === false) { dup++; continue; } } catch (e) { full = true; break; }
      keys.forEach(k => known.add(k)); n++;
    }
    progress('');
    toast([n || !(dup || bad || full) ? `${n} image${n === 1 ? '' : 's'} added.` : '', dup ? `${dup} already here.` : '', bad ? `${bad} couldn't be opened.${heic ? ' This browser can\'t read HEIC photos, so save them as JPEG first.' : ''}` : '',
      full ? 'This device couldn\'t save any more. It may be out of space.' : ''].filter(Boolean).join(' '));
    return n;
  }).catch(e => { progress(''); toast(e.message || 'Could not add those images'); return 0; });
}
const plainName = f => f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim().slice(0, 80);
let addMsg = '';
async function addDrawings(files) {
  const n = await addFiles(files, async () => new Set((await DB.all()).map(r => r.src).filter(Boolean)), async (f, s, src) => {
    // dated by the file, so older drawings land in the right place when you compare
    const ts = Math.min(f.lastModified || Date.now(), Date.now()), d = ymd(new Date(ts)), name = plainName(f);
    const {thumb} = await makeThumb(s.blob);
    await DB.put({id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts, d, title: !name || /^(img|image|pxl|dsc|photo)?[\s\d()-]*$/i.test(name) ? 'Drawing' : name,
      kind: 'upload', week: Math.max(1, Math.min(36, Math.floor(daysBetween(P.start, d) / 7) + 1)), blob: s.blob, thumb, w: s.w, h: s.h, driveId: null, src});
  }, m => { addMsg = m; if (view === 'gallery' && m) $('ga-info').textContent = m; });
  if (n) { await refreshScanCount(); checkBadges(); }
  if (view === 'gallery') renderGallery();
  if (n && P.set.autoUp && Drive.token()) uploadPending(false);
}
const DROPS = {refs: [() => `Drop to add to ${Refs.place()}`, f => Refs.add(f)], gallery: [() => 'Drop to add to your Gallery', addDrawings]};
function pickImages() { const f = $('up-file'); f.value = ''; f.click(); }
$('up-file').onchange = e => { const d = DROPS[view], files = [...e.target.files]; if (d && files.length) d[1](files); };
$('rf-updir').onclick = () => { const f = $('up-dir'); f.value = ''; f.click(); };
$('up-dir').onchange = e => { const files = [...e.target.files]; if (files.length) Refs.add(files); };
$('ga-up').onclick = $('rf-up').onclick = pickImages;
/* The folder a file came in, like "Portraits/Light", or ''. Dropped files don't carry it, so dropped() notes it. */
const dirs = new WeakMap();
const dirOf = f => dirs.has(f) ? dirs.get(f) : (f.webkitRelativePath || '').split('/').slice(0, -1).join('/');
/* The files in a drop, including those inside folders. The entries must be read before the event ends. */
async function dropped(dt) {
  const files = [...dt.files], entries = [...dt.items].filter(i => i.kind === 'file').map(i => i.webkitGetAsEntry && i.webkitGetAsEntry());
  if (!entries.some(e => e && e.isDirectory)) return files;
  const out = [];
  const walk = async e => {
    if (e.isFile) { const f = await new Promise(r => e.file(r, () => r(null))); if (f) { dirs.set(f, e.fullPath.split('/').slice(1, -1).join('/')); out.push(f); } return; }
    const rd = e.createReader(); let part;
    do { part = await new Promise(r => rd.readEntries(r, () => r([]))); for (const x of part) await walk(x); } while (part.length);
  };
  for (const e of entries) if (e) await walk(e);
  return out;
}
{
  let inside = false; // dragging one of the app's own pictures around isn't an upload
  const target = () => ['scanner', 'viewer', 'sheet', 'modal'].every(id => $(id).hidden) && DROPS[view];
  const has = (e, t) => !inside && e.dataTransfer && [...e.dataTransfer.types].includes(t);
  document.addEventListener('dragstart', () => { inside = true; });
  // dragend goes missing when the page redraws the picture mid-drag, but pointer moves only come back after the drag
  for (const t of ['dragend', 'pointermove']) document.addEventListener(t, () => { inside = false; });
  document.addEventListener('dragover', e => {
    if (!has(e, 'Files')) return;
    e.preventDefault(); const d = target(); // elsewhere a dropped file would replace the app with the picture
    e.dataTransfer.dropEffect = d ? 'copy' : 'none';
    if (d) $('drop-t').textContent = d[0](); $('drop').hidden = !d;
  });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').hidden = true; });
  document.addEventListener('drop', async e => {
    $('drop').hidden = true; if (!has(e, 'Files')) return;
    e.preventDefault(); const d = target(); if (d) d[1](await dropped(e.dataTransfer));
  });
}

const fileName = r => `${r.d} W${pad(r.week || 1)} ${(r.title || 'Drawing').replace(/[\\/:*?"<>|]/g, '').slice(0, 60)}.jpg`;
/* Uploads one scan. The scan's own id goes with it, so other devices (and this one) can tell which drawing it is. */
const sending = new Set();
async function sendScan(rec) {
  if (sending.has(rec.id)) return;
  sending.add(rec.id);
  try {
    const f = await Drive.uploadImage(rec.blob, fileName(rec), `Sketch Quest. Week ${rec.week}. ${rec.kind}.`, {sq: rec.id, ts: String(rec.ts)});
    rec.driveId = f.id;
    if (rec.id in hidden()) hideScans([rec]); else await DB.put(rec); // it may have been deleted during the upload
  } finally { sending.delete(rec.id); }
}
async function uploadScan(rec, interactive) {
  try {
    if (!Drive.token()) { if (!interactive) return false; await Drive.connect(); }
    await sendScan(rec);
    if (view === 'gallery') renderGallery();
    toast('Saved to Google Drive'); return true;
  } catch (e) {
    if (interactive || !e.auth) toast(e.message || 'Upload failed');
    return false;
  }
}

/* Drawings deleted here stay on Drive. Remember them, so they don't come back on the next check. {scan id: Drive id} */
const HKEY = 'sketchquest.hidden';
const hidden = () => { try { return JSON.parse(TEST.ls.getItem(HKEY)) || {}; } catch (e) { return {}; } };
function hideScans(recs) {
  const h = hidden(); recs.forEach(r => { h[r.id] = r.driveId || ''; });
  try { TEST.ls.setItem(HKEY, JSON.stringify(h)); } catch (e) {}
}
async function makeThumb(blob) {
  const u = URL.createObjectURL(blob), img = new Image();
  try {
    img.src = u; await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight, k = 360 / Math.max(w, h), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return {w, h, thumb: c.toDataURL('image/jpeg', .8)};
  } finally { URL.revokeObjectURL(u); }
}
/* Builds a gallery entry from a Drive file. Files uploaded before scan ids existed only have their name to go by. */
function recFromFile(f) {
  const p = f.appProperties || {}, ts = +p.ts || Date.parse(f.createdTime) || Date.now();
  const n = /^(\d{4}-\d\d-\d\d) W(\d+) (.*)$/.exec(f.name.replace(/\.jpe?g$/i, ''));
  const kind = /Week \d+\. (\w+)\./.exec(f.description || '');
  return {id: p.sq || 'd' + f.id, ts, d: n ? n[1] : ymd(new Date(ts)), title: (n ? n[3] : f.name.replace(/\.jpe?g$/i, '')) || 'Drawing',
    kind: kind ? kind[1] : 'free', week: n ? +n[2] : 1, driveId: f.id};
}
let pulling = null, pullMsg = '';
/* Brings drawings scanned on other devices into this gallery. */
function pullScans() {
  if (!Drive.token()) return Promise.resolve(0);
  return pulling || (pulling = doPull().finally(() => { pulling = null; if (view === 'gallery') renderGallery(); if (view === 'home') renderHome(); }));
}
async function doPull() {
  let n = 0, bad = 0, files = [];
  try {
    files = await Drive.listImages();
    const all = await DB.all(), h = hidden();
    const byId = new Map(all.map(r => [r.id, r])), onDrive = new Set([...all.map(r => r.driveId), ...Object.values(h)].filter(Boolean));
    const todo = new Map();
    for (const f of files) {
      if (onDrive.has(f.id)) continue;
      const r = recFromFile(f), mine = byId.get(r.id);
      if (r.id in h) { if (!h[r.id]) hideScans([r]); continue; }
      if (mine) { // scanned here, but the upload's answer got lost
        if (!mine.driveId && !sending.has(r.id) && !(r.id in hidden())) { mine.driveId = f.id; await DB.put(mine); }
        continue;
      }
      todo.set(r.id, r);
    }
    let i = 0;
    for (const r of todo.values()) {
      pullMsg = `Getting drawing ${++i} of ${todo.size} from Google Drive…`;
      if (view === 'gallery') $('ga-info').textContent = pullMsg;
      try {
        r.blob = await Drive.download(r.driveId);
        Object.assign(r, await makeThumb(r.blob));
      } catch (e) { if (e.auth) throw e; bad++; continue; }
      if (r.id in hidden()) continue;
      await DB.put(r); n++;
      if (view === 'gallery' && (n === 1 || n % 10 === 0)) await renderGallery();
    }
    pullMsg = bad ? `${bad} drawing${bad === 1 ? '' : 's'} couldn't be loaded from Google Drive. Try Check Drive again.` : '';
  } catch (e) { pullMsg = e.auth ? '' : e.message === 'Failed to fetch' ? 'Could not reach Google Drive. Check your connection.' : e.message; }
  if (files.length) Drive.tidy(files).catch(() => {}); // anything left is tried again next time
  if (n) { await refreshScanCount(); toast(`${n} drawing${n === 1 ? '' : 's'} added from Google Drive`); }
  return n;
}
/* From a tap: signs in first if Google's one hour sign-in has run out. */
async function checkDrive() {
  if (!Drive.clientId()) return show('settings');
  if (!Drive.token()) { try { await Drive.connect(); } catch (e) { return toast(e.message); } afterConnect(); return; }
  const n = await pullScans(); if (!n) toast(pullMsg || 'Your gallery is up to date');
}
async function afterConnect() { await pullScans(); await uploadPending(false); await cloudPull(true); Refs.sync(); }

let cmpMode = false, cmpSel = [];
async function renderGallery() {
  let all = [];
  try { all = await DB.all(); } catch (e) {}
  scanCount = all.length;
  const pend = all.filter(r => !r.driveId).length;
  $('ga-info').textContent = all.length ? `${all.length} drawing${all.length === 1 ? '' : 's'}` + (Drive.clientId() ? (pend ? `. ${pend} not on Google Drive yet.` : '. All on Google Drive.') : '. Connect Google Drive in Settings to back them up.') : '';
  $('ga-compare').textContent = cmpMode ? 'Done comparing' : 'Compare two';
  $('ga-compare').hidden = all.length < 2;
  if (addMsg) $('ga-info').textContent = addMsg;
  else if (pullMsg) $('ga-info').textContent = pullMsg;
  else if (all.length && Drive.clientId() && !Drive.token()) $('ga-info').textContent += ' Tap Check Drive to sign in and get drawings from your other devices.';
  $('ga-drive').hidden = !Drive.clientId();
  const gone = Object.values(hidden()).filter(Boolean).length;
  $('ga-back').hidden = !gone || !Drive.clientId();
  $('ga-back').textContent = `Bring back ${gone} drawing${gone === 1 ? '' : 's'} deleted from this device`;
  if (!all.length) {
    const tip = !Drive.clientId() ? 'To see drawings you scanned on another device, set up Google Drive here too.' : !Drive.token() ? 'To see drawings you scanned on another device, connect Google Drive.' : '';
    $('ga-grid').innerHTML = `<div class="empty"><p>${pulling ? 'Looking for your drawings on Google Drive…' : 'No drawings yet. Finish a session and scan your page, tap "Scan a drawing", or upload images you already have.'}</p>${tip ? `<p>${tip}</p><button class="btn dark" id="ga-connect">${Drive.clientId() ? 'Connect Google Drive' : 'Set up Google Drive'}</button>` : ''}</div>`;
    if (tip) $('ga-connect').onclick = checkDrive;
    $('ga-cmp').hidden = true; return;
  }
  $('ga-grid').innerHTML = all.map(r => `<button class="gi" data-id="${esc(r.id)}" aria-pressed="${cmpSel.includes(r.id)}"><img src="${r.thumb}" alt="" loading="lazy">
    <span>${esc(r.title)}<small>${nice(r.d)}</small></span>
    ${Drive.clientId() ? `<i class="cl ${r.driveId ? '' : 'pend'}" title="${r.driveId ? 'On Google Drive' : 'Not uploaded yet'}"><svg><use href="#${r.driveId ? 'i-check' : 'i-cloud'}"/></svg></i>` : ''}</button>`).join('');
  $('ga-grid').querySelectorAll('.gi').forEach(b => b.onclick = () => {
    if (!cmpMode) return openViewer(b.dataset.id);
    const id = b.dataset.id;
    cmpSel = cmpSel.includes(id) ? cmpSel.filter(x => x !== id) : [...cmpSel, id].slice(-2);
    renderGallery();
  });
  // compare view
  const cmp = $('ga-cmp');
  if (cmpMode && cmpSel.length < 2 && !cmpSel.length) cmpSel = [all[all.length - 1].id, all[0].id];
  if (cmpMode && cmpSel.length === 2) {
    const [a, b] = cmpSel.map(id => all.find(r => r.id === id)).filter(Boolean).sort((x, y) => x.ts - y.ts);
    if (a && b) {
      cmp.hidden = false;
      const ua = URL.createObjectURL(a.blob), ub = URL.createObjectURL(b.blob);
      const gap = daysBetween(a.d, b.d);
      cmp.innerHTML = `<figure><img src="${ua}" alt=""><figcaption>${esc(a.title)}, ${nice(a.d)}</figcaption></figure><figure><img src="${ub}" alt=""><figcaption>${esc(b.title)}, ${nice(b.d)}${gap > 0 ? `. ${gap} days later` : ''}</figcaption></figure>`;
    }
  } else cmp.hidden = true;
  if (cmpMode && cmpSel.length < 2) { cmp.hidden = false; cmp.innerHTML = '<p class="mut">Tap two drawings to compare them.</p>'; }
}
$('ga-compare').onclick = () => { cmpMode = !cmpMode; cmpSel = []; renderGallery(); };
$('ga-drive').onclick = checkDrive;
$('ga-back').onclick = () => { try { TEST.ls.removeItem(HKEY); } catch (e) {} renderGallery(); checkDrive(); };
$('ga-scan').onclick = () => pickScan({kind: 'free', title: ''});
let vwRec = null, vwUrl = null;
async function openViewer(id) {
  const r = await DB.get(id); if (!r) return;
  vwRec = r; if (vwUrl) URL.revokeObjectURL(vwUrl); vwUrl = URL.createObjectURL(r.blob);
  $('vw-img').src = vwUrl; $('vw-title').textContent = r.title;
  $('vw-meta').textContent = `${nice(r.d)}. Week ${r.week}. ${r.w} by ${r.h} pixels.` + (r.driveId ? ' On Google Drive.' : '');
  $('vw-up').hidden = !Drive.clientId() || !!r.driveId;
  $('viewer').hidden = false;
}
$('vw-close').onclick = () => { $('viewer').hidden = true; if (vwUrl) URL.revokeObjectURL(vwUrl); vwUrl = null; };
$('vw-dl').onclick = () => { const a = document.createElement('a'); a.href = vwUrl; a.download = fileName(vwRec); a.click(); };
$('vw-up').onclick = async () => { $('vw-up').disabled = true; const ok = await uploadScan(vwRec, true); $('vw-up').disabled = false; if (ok) $('vw-up').hidden = true; };
$('vw-del').onclick = () => ask('Delete this drawing?', vwRec.driveId ? 'It is removed from this device. The copies on Google Drive and your other devices stay.' : 'It is removed from this device and can\'t be brought back.', async () => {
  hideScans([vwRec]); await DB.del(vwRec.id); scanCount = Math.max(0, scanCount - 1); $('vw-close').click(); renderGallery(); toast('Deleted');
}, 'Delete');

/* ---------- JOURNEY ---------- */
let jSel = null;
function renderJourney() {
  const now = weekNo(); if (!jSel) jSel = now;
  const G = gradeOf(now);
  $('j-now').textContent = `Week ${now} of 36`;
  $('j-nowsub').textContent = `${G.name}: ${G.sub}. Started ${nice(P.start)}.`;
  $('j-weeks').innerHTML = WEEKS.map((W, i) => {
    const w = i + 1, g = gradeOf(w), both = P.ms['w' + w + 'm'] && P.ms['w' + w + 'a'];
    return `<button class="wk ${w < now ? 'past' : ''} ${w === now ? 'now' : ''} ${w === jSel ? 'sel' : ''}" style="background:${g.color}" data-w="${w}" aria-label="Week ${w}: ${esc(W.t)}" title="Week ${w}: ${esc(W.t)}">${both ? '<i class="dot"></i>' : ''}</button>`;
  }).join('');
  $('j-weeks').querySelectorAll('.wk').forEach(b => b.onclick = () => { jSel = +b.dataset.w; renderJourney(); });
  $('j-phases').innerHTML = GRADES.map(g => `<span style="background:${g.color}">${g.name}: ${g.sub}</span>`).join('');
  const w = jSel, W = WEEKS[w - 1], g = gradeOf(w);
  const exHtml = (list, kind) => list.map((e, i) => `<div class="ex"><b>${esc(e[0])}${kind === 'arch' ? '<span class="tag arch">Architecture</span>' : ''}</b><p>${esc(e[1])}</p><button class="btn" data-k="${kind}" data-i="${i}">Do this now, ${e[2]} min</button></div>`).join('');
  const msRow = (k, text) => `<div class="ms"><span>${esc(text)}</span><button class="tick" data-ms="${k}" aria-pressed="${!!P.ms[k]}">${P.ms[k] ? 'Done' : 'Mark done'}</button></div>`;
  $('j-detail').innerHTML = `<div class="wkhead"><div><p class="mut">${g.name}${w === now ? '. This week' : ''}</p><h2>Week ${w}: ${esc(W.t)}</h2><p>${esc(W.f)}</p></div></div>
    <div class="wkcols"><div><h3>Drawing exercises</h3>${exHtml(W.ex, 'main')}</div>
    <div><h3><svg class="ic"><use href="#i-bldg"/></svg>Architecture track</h3>${exHtml(W.ar, 'arch')}
    <h3 class="mt">Milestones</h3>${msRow('w' + w + 'm', W.ms)}${msRow('w' + w + 'a', W.ma)}</div></div>`;
  $('j-detail').querySelectorAll('button[data-k]').forEach(b => b.onclick = () => {
    const e = (b.dataset.k === 'arch' ? W.ar : W.ex)[+b.dataset.i];
    startSession({kind: b.dataset.k, week: w, title: e[0], how: e[1], min: e[2]});
  });
  $('j-detail').querySelectorAll('.tick').forEach(b => b.onclick = () => {
    const k = b.dataset.ms; if (P.ms[k]) delete P.ms[k]; else P.ms[k] = today();
    P.mt[k] = Date.now();
    save(); checkBadges(); renderJourney();
  });
}

/* ---------- BADGES ---------- */
function renderBadges() {
  checkBadges();
  const got = BADGES.filter(b => P.badges[b.id]).length;
  $('b-sub').textContent = `${got} of ${BADGES.length} earned.`;
  $('b-list').innerHTML = BADGES.map(b => `<div class="bd ${P.badges[b.id] ? 'got' : ''}"><i><svg><use href="#i-badge"/></svg></i><div><b>${esc(b.name)}</b><span>${esc(b.d)}${P.badges[b.id] ? '. ' + nice(P.badges[b.id]) : ''}</span></div></div>`).join('');
}

/* ---------- STATS ---------- */
async function renderStats() {
  await refreshScanCount();
  const s = stats();
  const k = (v, l) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
  $('t-kpis').innerHTML = k(s.streak, 'Current streak') + k(s.best, 'Best streak') + k(s.sessions, 'Sessions') +
    k((s.minutes / 60).toFixed(s.minutes < 600 ? 1 : 0), 'Hours drawn') + k(s.gestures, 'Gestures') + k(s.scans, 'Scans') + k(s.arch, 'Architecture sessions') + k(P.freezes, 'Streak freezes left');
  const start = addDays(mondayOf(new Date()), -19 * 7), t = today();
  let h = '';
  for (let i = 0; i < 140; i++) {
    const d = ymd(addDays(start, i)), m = P.days[d] ? P.days[d].m : 0;
    const c = d > t ? 'fut' : m ? (m < 10 ? 'l1' : m < 25 ? 'l2' : 'l3') : P.frozen.includes(d) ? 'fz' : '';
    h += `<i class="${c} ${d === t ? 'td' : ''}" title="${nice(d)}${m ? ': ' + m + ' min' : ''}"></i>`;
  }
  $('t-heat').innerHTML = h;
  const L = P.log.slice(0, 20);
  $('t-log').innerHTML = L.length ? L.map(l => `<div class="lg"><span class="m">${nice(l.d)}</span><span>${esc(l.title)}${l.kind === 'arch' ? '<span class="tag arch">Architecture</span>' : ''}</span><span class="m">${l.min} min</span></div>`).join('') : '<p class="mut">No sessions yet.</p>';
}

/* ---------- SETTINGS ---------- */
function progCode() { return 'SQ1:' + btoa(unescape(encodeURIComponent(JSON.stringify(P)))); }
function renderSettings() {
  const cid = Drive.clientId();
  $('dr-nocid').hidden = !!cid; $('dr-hascid').hidden = !cid;
  if (cid) {
    const ok = !!Drive.token();
    $('dr-status').textContent = ok ? 'Connected to Google Drive.' : Drive.wasConnected() ? 'Signed out for now. Tap Connect when you want to upload or sync.' : 'Not connected yet.';
    $('dr-status').className = 'drs' + (ok ? ' ok' : '');
    $('dr-connect').textContent = ok ? 'Disconnect' : 'Connect Google Drive';
    $('dr-auto').checked = !!P.set.autoUp;
  }
  $('se-startinfo').textContent = `You're on week ${weekNo()} of 36. Your journey started on ${nice(P.start)}.`;
  $('se-week').innerHTML = WEEKS.map((W, i) => `<option value="${i + 1}" ${i + 1 === weekNo() ? 'selected' : ''}>Week ${i + 1}: ${esc(W.t)}</option>`).join('');
  $('se-sound').checked = !!P.set.sound;
  seg('se-warm', P.set.warm, v => { P.set.warm = +v; save(true); });
  $('se-exp').value = progCode();
  $('se-test').textContent = TEST.on ? 'Leave test mode' : 'Turn on test mode';
  $('dr-paused').hidden = !TEST.on;
}
$('dr-savecid').onclick = () => {
  const v = $('dr-cid').value.trim();
  if (!/\.apps\.googleusercontent\.com$/.test(v)) return toast('That doesn\'t look like a Google client ID. It ends in .apps.googleusercontent.com');
  Drive.setClientId(v); renderSettings(); toast('Saved. Now tap Connect Google Drive.');
};
$('dr-clearcid').onclick = () => ask('Change the client ID?', 'You\'ll need to paste a client ID again and reconnect. Scans on this device are kept.', () => { Drive.disconnect(); Drive.setClientId(null); renderSettings(); });
$('dr-connect').onclick = async () => {
  if (Drive.token()) { Drive.disconnect(); renderSettings(); return toast('Disconnected from Google Drive'); }
  try { await Drive.connect(); renderSettings(); toast('Connected to Google Drive'); await afterConnect(); }
  catch (e) { toast(e.message); renderSettings(); }
};
async function uploadPending(interactive) {
  const all = (await DB.all()).filter(r => !r.driveId);
  if (!all.length) { if (interactive) toast('Everything is already on Google Drive'); return; }
  if (!Drive.token()) { if (!interactive) return; try { await Drive.connect(); } catch (e) { return toast(e.message); } }
  let n = 0; for (const r of all.reverse()) { try { await sendScan(r); n++; } catch (e) { toast(e.message); break; } }
  if (n) toast(`Uploaded ${n} scan${n === 1 ? '' : 's'} to Google Drive`);
  if (view === 'gallery') renderGallery();
}
$('dr-upall').onclick = () => uploadPending(true);
$('dr-sync').onclick = async () => {
  if (!Drive.token()) { try { await Drive.connect(); } catch (e) { return toast(e.message); } }
  await pullScans(); await cloudPull(true); Refs.sync(); renderSettings();
};
$('dr-auto').onchange = e => { P.set.autoUp = e.target.checked; save(true); };
$('se-sound').onchange = e => { P.set.sound = e.target.checked; save(true); if (P.set.sound) beep(); };
$('se-setweek').onclick = () => {
  const w = +$('se-week').value;
  P.start = ymd(addDays(mondayOf(new Date()), -(w - 1) * 7)); P.st = Date.now(); save(); jSel = null;
  toast(`You're now on week ${w}`); renderSettings();
};
$('se-copy').onclick = async () => { try { await navigator.clipboard.writeText($('se-exp').value); toast('Progress code copied'); } catch (e) { $('se-exp').select(); toast('Select the code and copy it'); } };
$('se-impgo').onclick = () => {
  const v = $('se-imp').value.trim(); let d = null;
  try { d = JSON.parse(decodeURIComponent(escape(atob(v.replace(/^SQ1:/, ''))))); if (!d || typeof d !== 'object' || !d.days) throw 0; } catch (e) { return toast('That code doesn\'t look right'); }
  ask('Load this progress?', 'It replaces the streaks, sessions and badges on this device. If Google Drive is connected, it is then combined with what is saved there.', () => { const old = P.reset; P = norm(d); P.reset = Math.max(P.reset, old); save(); $('se-imp').value = ''; renderSettings(); toast('Progress loaded'); });
};
$('se-reset').onclick = () => ask('Reset all progress?', 'This clears streaks, sessions, milestones and badges, here and on your other devices that sync through Google Drive. Copy your progress code first if you might want it back.', () => { const s = P.set; P = fresh(); P.set = s; P.reset = Date.now(); save(); renderSettings(); toast('Progress reset'); }, 'Reset');
$('se-refreset').onclick = () => Refs.resetCounts();
$('se-wipe').onclick = () => ask('Delete all scans on this device?', 'Copies already on Google Drive stay there.', async () => { hideScans(await DB.all()); await DB.clear(); scanCount = 0; toast('Scans deleted'); }, 'Delete');

/* ---------- progress sync through Google Drive ---------- */
/* Combines two copies of the progress, so that practice from both is kept. Merging the same copy again changes nothing. */
function mergeProgress(a, b) {
  if (a.reset !== b.reset) { // after a reset, only sessions drawn since then count from the older copy
    const [win, old] = a.reset > b.reset ? [a, b] : [b, a];
    const kept = {...fresh(), start: win.start, reset: win.reset, freezes: win.freezes, log: old.log.filter(l => l.ts > win.reset)};
    if (win === a) b = kept; else a = kept;
  }
  const used = p => p.log.length || Object.keys(p.days).length || Object.keys(p.ms).length ? 1 : 0;
  const m = {...a, t: Math.max(a.t, b.t), best: Math.max(a.best, b.best), frozenCount: Math.max(a.frozenCount, b.frozenCount)};
  // sessions
  const seen = new Map(); [...a.log, ...b.log].forEach(l => { const k = l.ts + '|' + l.title; if (!seen.has(k)) seen.set(k, l); });
  const log = [...seen.values()].sort((x, y) => y.ts - x.ts); m.log = log.slice(0, 1500);
  const sum = {}; let early = 0, late = 0;
  log.forEach(l => {
    if (l.kind === 'warmup') return;
    const s = sum[l.d] = sum[l.d] || {m: 0, n: 0}, h = new Date(l.ts).getHours(); s.m += l.min || 0; s.n++;
    if (h < 8) early++; if (h >= 22) late++;
  });
  m.early = Math.max(a.early, b.early, early); m.late = Math.max(a.late, b.late, late);
  m.days = {};
  [a.days, b.days, sum].forEach(x => { for (const d in x) { const o = m.days[d] || {m: 0, n: 0}; m.days[d] = {m: Math.max(o.m, x[d].m), n: Math.max(o.n, x[d].n)}; } });
  // streak freezes: the latest count stands, and one spent on a day that was drawn on the other device is given back
  const fz = a.ft !== b.ft ? (a.ft > b.ft ? a : b) : used(a) !== used(b) ? (used(a) ? a : b) : a.freezes <= b.freezes ? a : b;
  m.ft = fz.ft; m.freezes = Math.min(2, fz.freezes + fz.frozen.filter(d => m.days[d]).length);
  m.frozen = [...new Set([...a.frozen, ...b.frozen])].filter(d => !m.days[d]).sort();
  // journey start: the last one picked in Settings, otherwise the earliest
  const st = a.st !== b.st ? (a.st > b.st ? a : b) : used(a) !== used(b) ? (used(a) ? a : b) : a.start <= b.start ? a : b;
  m.start = st.start; m.st = st.st;
  // gestures are counted per device, so two devices add up
  m.g = {...a.g}; for (const k in b.g) m.g[k] = Math.max(m.g[k] || 0, b.g[k]);
  m.gestures = Object.values(m.g).reduce((x, y) => x + y, 0);
  // milestones can be unticked, so the last tap wins
  m.ms = {}; m.mt = {};
  new Set([a.ms, b.ms, a.mt, b.mt].flatMap(Object.keys)).forEach(k => {
    const x = a.mt[k] || 0, y = b.mt[k] || 0, v = x > y ? a.ms[k] : y > x ? b.ms[k] : a.ms[k] || b.ms[k];
    if (v) m.ms[k] = v; if (x || y) m.mt[k] = Math.max(x, y);
  });
  m.badges = {...a.badges}; for (const k in b.badges) if (!m.badges[k] || b.badges[k] < m.badges[k]) m.badges[k] = b.badges[k];
  return m;
}
const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v;
const progKey = p => JSON.stringify(sorted({...p, set: 0, t: 0})); // settings stay with each device

let cloudT = null, cloudBusy = false, cloudAgain = false;
function cloudSoon() {
  if (!Drive.clientId() || !Drive.token()) return;
  clearTimeout(cloudT); cloudT = setTimeout(() => cloudPull(false), 4000);
}
async function cloudPull(verbose) {
  if (!Drive.token()) return;
  if (cloudBusy) { cloudAgain = true; return; }
  cloudBusy = true;
  try {
    const raw = await Drive.loadProgress(), far = raw && raw.days ? norm(raw) : null;
    let changed = false;
    if (far) {
      const m = mergeProgress(P, far); changed = progKey(m) !== progKey(P);
      if (changed) { P = m; P.best = Math.max(P.best, streak()); try { TEST.ls.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
    }
    const first = !checked; checked = true;
    if (first || changed) { applyFreezes(); redraw(); }
    if (!far || progKey(P) !== progKey(far)) await Drive.saveProgress(P);
    if (verbose) toast('Progress synced');
  } catch (e) { if (verbose) toast(e.message); if (!checked) { checked = true; applyFreezes(); redraw(); } }
  cloudBusy = false;
  if (cloudAgain) { cloudAgain = false; cloudSoon(); }
}
// repaints the page you're on without moving it
function redraw() { ({home: renderHome, journey: renderJourney, badges: renderBadges, stats: renderStats}[view] || (() => {}))(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (Drive.token()) { cloudPull(false); pullScans(); Refs.sync(); } if (view === 'home') renderHome(); } });

/* ---------- test mode ---------- */
function testMode(on) { if (!TEST.set(on)) toast('This browser is blocking storage, so test mode can\'t start'); }
$('se-test').onclick = $('tb-off').onclick = () => testMode(!TEST.on);
if (TEST.on) { document.body.classList.add('test'); $('testbar').hidden = false; }

/* ---------- start ---------- */
document.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); show(a.dataset.v); }));
applyFreezes();
const loaded = new Promise(r => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r) : r()); // the pages in later scripts are needed too
Promise.all([refreshScanCount(), loaded]).then(() => {
  const v = location.hash.slice(1);
  show(MAIN.includes(v) ? v : 'home');
  if (Drive.token()) { cloudPull(false); pullScans(); }
  Refs.start();
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
