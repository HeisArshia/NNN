const KEY = 'iron_quest_v7', OLD_KEYS = ['iron_quest_v6'];
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
const TRIGGERS = {
  'Boredom': 'Boredom: keep a 10-minute task ready before downtime hits.',
  'Late night': 'Late night: phone charges across the room, 45 minutes before sleep.',
  'Stress': 'Stress: breathe first, then train. Stress fuels the urge.',
  'Lonely': 'Lonely: text a friend or go where people are. Do not stay alone with it.',
  'Tired': 'Tired: a tired brain loses control. Sleep beats willpower.'
};
const TRIGGER_STEPS = {
  'Boredom': [['0:00', 'Stand up and walk to a different room. Leave the phone behind.'], ['0:10', 'Drink a full glass of water.'], ['0:20', 'Do 15 squats, fast.'], ['0:40', 'Start a 10-minute task: dishes, tidy your desk, or 10 pages of a book.']],
  'Late night': [['0:00', 'Get out of bed and turn the light on.'], ['0:10', 'Put the phone on the charger across the room.'], ['0:25', 'Splash cold water on your face and drink some water.'], ['0:40', 'Read on paper or stretch for 10 minutes. Go back to bed only when sleepy.']],
  'Stress': [['0:00', 'Feet flat on the floor. Drop your shoulders and unclench your jaw.'], ['0:10', 'Breathe in for 4, out for 6. Repeat five times.'], ['0:35', 'Write the one thing stressing you in a single line.'], ['0:50', 'Write the smallest next step, then do it or walk outside.']],
  'Lonely': [['0:00', 'Stand up and go where people are, or step outside.'], ['0:15', 'Text one friend: "Free to talk for 10 minutes?"'], ['0:35', 'Call or voice-message them instead of scrolling alone.'], ['0:50', 'Pick one real-world plan for this week: gym, coffee, a call.']],
  'Tired': [['0:00', 'Stop and name it: tired is the trigger. Drink water.'], ['0:15', 'Splash cold water on your face and stand up straight.'], ['0:30', 'If it is late, go to bed now. Sleep beats willpower.'], ['0:45', 'Lights low, phone out of reach, lie down. Rest counts as a win.']]
};
const DEFAULT = { done: 0, frozen: [], xp: 0, freezes: 0, urges: 0, trigger: 'Boredom', counts: {}, dark: null, muted: false, shieldDay: '', start: null, why: '', checkins: {}, badges: [], log: [], v: 7, haptics: true, notify: false, lastNote: {} };
let S = Object.assign({}, DEFAULT), migrated = false;
for (const k of [KEY, ...OLD_KEYS]) { /* newest key first, then fall back to older saves (old keys are never deleted) */
  const raw = lsGet(k); if (!raw) continue;
  try { Object.assign(S, JSON.parse(raw)); migrated = k !== KEY; break; } catch (e) {}
}
if (S.dark === null) S.dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
normalizeState(); Haptics.enabled = S.haptics;
if (migrated) lsSet(KEY, JSON.stringify(S));
AudioEngine.muted = !!S.muted;

const $ = id => document.getElementById(id);
const todayKey = () => new Date().toDateString();
const mult = () => (S.shieldDay === todayKey() ? 1.25 : 1);
let SL = null, L = null, breathTimer = null, sprintTimer = null, shieldMode = 'breathe';

function save() { lsSet(KEY, JSON.stringify(S)); render(); }
function go(v) {
  AudioEngine.click();
  if (v !== 'shield') { if (breathTimer) toggleBreath(); stopSprint(); }
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.v === v));
}
function toggleTheme() { S.dark = !S.dark; save(); }
function toggleSound() { S.muted = !S.muted; AudioEngine.muted = S.muted; save(); }

/* ---------- effects ---------- */
function pop(text, e) {
  const el = document.createElement('div');
  el.className = 'xp-pop'; el.textContent = text;
  el.style.left = ((e && e.clientX) || innerWidth / 2) - 30 + 'px';
  el.style.top = ((e && e.clientY) || innerHeight / 2) + 'px';
  document.body.appendChild(el); setTimeout(() => el.remove(), 1000);
}
function confetti() {
  const c = $('confetti'), x = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const cols = ['#e85a0c', '#ffb36b', '#c4880a', '#4cb4ee', '#ffffff'];
  const p = Array.from({ length: 90 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * 150, w: 6 + Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)], vx: (Math.random() - .5) * 5, vy: 3 + Math.random() * 5, r: Math.random() * 6 }));
  let f = 0;
  (function draw() {
    x.clearRect(0, 0, c.width, c.height);
    p.forEach(o => { o.x += o.vx; o.y += o.vy; o.r += .2; x.save(); x.translate(o.x, o.y); x.rotate(o.r); x.fillStyle = o.c; x.fillRect(-o.w / 2, -o.w / 2, o.w, o.w * 1.4); x.restore(); });
    if (++f < 110) requestAnimationFrame(draw); else x.clearRect(0, 0, c.width, c.height);
  })();
}

/* ---------- path ---------- */
function renderPath() {
  const cal = getCalendarDayIndex();
  const active = Math.min(33, S.done + 1);
  const finished = S.done >= 33;
  const offs = [0, -44, -64, -44, 0, 44, 64, 44];
  const banner = $('banner');
  if (finished) {
    banner.innerHTML = '<div><small>Jan 16 · Complete</small><b>Grandmaster. 33 days.</b></div><button onclick="go(\'progress\')">Record</button>';
  } else {
    const c = CURRICULUM_33[active - 1], d = getDayDateInfo(active);
    const locked = active > cal;
    banner.innerHTML = `<div><small>Day ${active} · ${d.shortDate}</small><b>${c.title}</b></div>` +
      (locked ? `<button disabled>Opens ${d.shortDate}</button>` : `<button onclick="openLesson(${active})">${c.icon} Start</button>`);
  }
  let html = '';
  CURRICULUM_33.forEach(c => {
    const d = c.day, info = getDayDateInfo(d);
    const st = STAGES.find(s => s.from === d);
    if (st && d > 1) html += `<div class="stage">${st.name}</div>`;
    const big = d % 7 === 0 || d === 33;
    let cls = 'node', icon = d === 33 ? '👑' : '🔒', click = '', tag = '';
    if (d <= S.done) { const fz = S.frozen.includes(d); cls += fz ? ' ice' : ' done'; icon = fz ? '🧊' : (big ? '🏆' : '✓'); click = `openLesson(${d})`; }
    else if (d === active && !finished) { cls += ' cur'; icon = c.icon; click = d > cal ? '' : `openLesson(${d})`; tag = `<span class="tag">${c.title}</span>`; }
    html += `<div class="node-w" style="transform:translateX(${offs[(d - 1) % 8]}px)">${tag}<button class="${cls}${big ? ' big' : ''}" ${click ? `onclick="${click}"` : 'disabled'} aria-label="Day ${d}">${icon}</button><div class="node-l">${info.shortDate}</div></div>`;
  });
  $('trail').innerHTML = html;
}

/* ---------- lesson ---------- */
function openLesson(day) {
  AudioEngine.click();
  L = { day, step: 0, hearts: 3, ok: false, picked: null, task: false, review: day <= S.done, failed: false, gained: 0 };
  $('lesson').classList.add('open'); $('lesson').setAttribute('aria-hidden', 'false');
  drawLesson();
}
function closeLesson() { AudioEngine.click(); $('lesson').classList.remove('open'); $('lesson').setAttribute('aria-hidden', 'true'); L = null; }

function drawLesson() {
  const c = CURRICULUM_33[L.day - 1], d = getDayDateInfo(L.day);
  const body = $('lesson-body'), btn = $('cont');
  $('bar').style.width = (L.step / 4 * 100 || 5) + '%';
  $('hearts').textContent = '❤️'.repeat(L.hearts) + '🤍'.repeat(3 - L.hearts);
  btn.disabled = false; btn.onclick = next;
  if (L.failed) {
    body.innerHTML = `<div class="badge-i">💔</div><h3>Out of hearts</h3><p class="line">Three misses. Read the move again and give it another go.</p>`;
    btn.textContent = 'Try again'; btn.onclick = () => openLesson(L.day); return;
  }
  if (L.step === 0) {
    body.innerHTML = `<div class="badge-i">${c.icon}</div><div class="when">Day ${c.day} · ${d.shortDate}</div><h3>${c.title}</h3><p class="line">${c.line}</p><div class="move">The move · ${c.move}</div>`;
    btn.textContent = 'Got it';
  } else if (L.step === 1) {
    body.innerHTML = `<h3>${c.question}</h3><div class="opts">${c.options.map((o, i) => `<button class="opt ${L.picked === i ? (i === c.correct ? 'ok' : 'no') : ''}" onclick="pickQuiz(${i})">${o}</button>`).join('')}</div>`;
    btn.textContent = 'Continue'; btn.disabled = !L.ok;
  } else if (L.step === 2) {
    const mark = v => L.picked === v ? (v === c.tfAnswer ? 'ok' : 'no') : '';
    body.innerHTML = `<h3>True or false?</h3><p class="line">“${c.tfText}” is the smart move.</p><div class="opts two"><button class="opt ${mark(true)}" onclick="pickTF(true)">👍 True</button><button class="opt ${mark(false)}" onclick="pickTF(false)">👎 False</button></div>`;
    btn.textContent = 'Continue'; btn.disabled = !L.ok;
  } else if (L.step === 3) {
    body.innerHTML = `<div class="badge-i">🎯</div><h3>Today’s mission</h3><p class="line">Lessons only count when you act on them.</p><label class="pledge"><input type="checkbox" ${L.task ? 'checked' : ''} onchange="L.task=this.checked;drawLesson()"><span>${c.task}</span></label>`;
    btn.textContent = L.review ? 'Finish review' : 'Complete day'; btn.disabled = !L.task;
  } else {
    body.innerHTML = `<div class="badge-i gold">🏆</div><h3>Lesson complete</h3><div class="res"><div><b>+${L.gained}</b><small>XP</small></div><div><b>${L.hearts}/3</b><small>Hearts</small></div><div><b>${S.done}</b><small>Streak</small></div></div>${L.unlock ? `<p class="bonus unlock">${L.unlock}</p>` : ''}${L.bonus ? `<p class="bonus">${L.bonus}</p>` : ''}`;
    btn.textContent = 'Continue';
  }
}
function pickQuiz(i) {
  if (L.ok) return;
  const c = CURRICULUM_33[L.day - 1]; L.picked = i;
  if (i === c.correct) { L.ok = true; AudioEngine.xp(); } else { AudioEngine.wrong(); L.hearts--; L.failed = L.hearts <= 0 && !L.review; if (L.review) L.hearts = Math.max(L.hearts, 1); }
  drawLesson();
}
function pickTF(v) {
  if (L.ok) return;
  const c = CURRICULUM_33[L.day - 1]; L.picked = v;
  if (v === c.tfAnswer) { L.ok = true; AudioEngine.xp(); } else { AudioEngine.wrong(); L.hearts--; L.failed = L.hearts <= 0 && !L.review; if (L.review) L.hearts = Math.max(L.hearts, 1); }
  drawLesson();
}
function next(e) {
  AudioEngine.click();
  if (L.step === 3) {
    if (L.review) return closeLesson();
    L.gained = Math.round((50 + L.hearts * 6) * mult());
    S.done = L.day; S.xp += L.gained;
    if (!S.start) S.start = Date.now();
    if (S.done % 7 === 0 && S.freezes < 2) S.freezes++;
    const r = rollReward(); L.gained += r.xp; L.bonus = r.text;
    const ti = tierIndex(S.done);
    if (ti > tierIndex(S.done - 1)) L.unlock = TIERS[ti].icon + ' New gear unlocked: ' + TIERS[ti].gear;
    AudioEngine.victory(); confetti(); pop('+' + L.gained + ' XP', e);
    L.step = 4; save(); drawLesson(); return;
  }
  if (L.step === 4) return closeLesson();
  L.step++; L.ok = false; L.picked = null; drawLesson();
}

/* ---------- shield ---------- */
function toggleBreath() {
  const btn = $('breath-btn'), orb = $('orb');
  if (breathTimer) { clearInterval(breathTimer); breathTimer = null; orb.className = 'orb'; $('orb-label').textContent = 'Ready'; $('orb-time').textContent = 60; btn.textContent = 'Start 60-second reset'; return; }
  let s = 60; btn.textContent = 'Stop reset';
  const tick = () => {
    const inhale = Math.floor((60 - s) / 4) % 2 === 0;
    orb.className = 'orb ' + (inhale ? 'in' : 'out');
    $('orb-label').textContent = inhale ? 'Breathe in' : 'Breathe out';
    $('orb-time').textContent = s;
    if ((60 - s) % 4 === 0) { AudioEngine.playTone(inhale ? 396 : 285, 'sine', .45, 0, .06); buzz(inhale ? 22 : 12); }
    if (s-- <= 0) {
      clearInterval(breathTimer); breathTimer = null; orb.className = 'orb';
      $('orb-label').textContent = 'Wave passed'; $('orb-time').textContent = '✓'; btn.textContent = 'Run another reset';
      rewardReset('breathe');
    }
  };
  tick(); breathTimer = setInterval(tick, 1000);
}
function setTrigger(t) { S.trigger = t; AudioEngine.click(); save(); }

/* ---------- cool down (stage 1) ---------- */
function buzz(p) { Haptics.pulse(p); }
function rewardReset(mode) {
  const g = Math.round(20 * mult()); S.xp += g; S.urges++; S.shieldDay = todayKey();
  S.counts[S.trigger] = (S.counts[S.trigger] || 0) + 1;
  logUrge('beat', mode);
  AudioEngine.victory(); confetti(); pop('+' + g + ' XP'); save();
}
const MOVES = ['Push-ups', 'Squats', 'Push-ups'];
const FOCUS_STEPS = ['Count backward from 100 by 7s, out loud.', 'Name 5 things you can see right now.', 'Say a country for each letter, starting at A.', 'Read your reason, then pick your next 10-minute task.'];
const SPRINT_IDLE = {
  move: { btn: 'Start 60-second move reset', cue: 'Push-ups, squats, push-ups. 20 seconds each.', note: 'Down on the low tone, up on the high tone. Finish the minute for +20 XP. Use wall push-ups or half squats if needed.' },
  focus: { btn: 'Start 60-second focus sprint', cue: 'Four 15-second mental tasks that take over your attention.', note: 'Say each one out loud if you can. Finish the minute for +20 XP.' }
};
function resetSprintUI() {
  const m = SPRINT_IDLE[shieldMode]; if (!m) return;
  $('sp-label').textContent = 'Ready'; $('sp-time').textContent = 60;
  $('sp-cue').textContent = m.cue; $('sp-note').textContent = m.note;
  $('sp-bar').style.width = '0%'; $('sprint-btn').textContent = m.btn;
}
function stopSprint() {
  if (!sprintTimer) return;
  clearInterval(sprintTimer); sprintTimer = null; resetSprintUI();
}
function setMode(m, silent) {
  if (breathTimer) toggleBreath();
  stopSprint();
  shieldMode = m; if (!silent) AudioEngine.click();
  $('panel-breathe').hidden = m !== 'breathe';
  $('panel-sprint').hidden = m === 'breathe';
  document.querySelectorAll('.mode').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  resetSprintUI();
}
function toggleSprint() {
  if (sprintTimer) { stopSprint(); return; }
  const mode = shieldMode; let e = 0;
  $('sprint-btn').textContent = 'Stop';
  const tick = () => {
    if (e >= 60) {
      clearInterval(sprintTimer); sprintTimer = null;
      $('sp-label').textContent = 'Wave passed'; $('sp-time').textContent = '✓';
      $('sp-cue').textContent = 'Nice work. Your head is clearer than a minute ago.';
      $('sp-bar').style.width = '100%'; $('sprint-btn').textContent = 'Run another reset';
      buzz([60, 40, 60]); rewardReset(mode); return;
    }
    $('sp-time').textContent = 60 - e;
    $('sp-bar').style.width = (e / 60 * 100) + '%';
    if (mode === 'move') {
      const ph = Math.floor(e / 20), down = e % 2 === 0;
      $('sp-label').textContent = MOVES[ph] + ' · rep ' + (Math.floor((e % 20) / 2) + 1) + ' of 10';
      $('sp-cue').textContent = down ? 'Down' : 'Up';
      if (e > 0 && e % 20 === 0) AudioEngine.xp(); else AudioEngine.playTone(down ? 262 : 523, 'triangle', .12, 0, .12);
      buzz(down ? 30 : 15);
    } else {
      const ph = Math.floor(e / 15);
      $('sp-label').textContent = 'Task ' + (ph + 1) + ' of 4';
      $('sp-cue').textContent = FOCUS_STEPS[ph];
      if (e % 15 === 0) { AudioEngine.xp(); buzz(40); }
    }
    e++;
  };
  tick(); sprintTimer = setInterval(tick, 1000);
}
function coolDownNow() {
  go('shield'); setMode('breathe', true);
  const sc = document.querySelector('.screens'); if (sc) sc.scrollTop = 0;
  const b = $('breath-btn'); if (b) b.focus({ preventScroll: true });
}

/* ---------- gear, check-ins, rewards (stage 2) ---------- */
function normalizeState() { /* coerce every field so old, partial or hand-edited saves load safely */
  const num = (v, d) => Number.isFinite(+v) ? +v : d;
  S.v = 7;
  S.done = Math.min(33, Math.max(0, Math.floor(num(S.done, 0))));
  S.xp = Math.max(0, num(S.xp, 0)); S.freezes = Math.max(0, Math.floor(num(S.freezes, 0))); S.urges = Math.max(0, Math.floor(num(S.urges, 0)));
  S.frozen = Array.isArray(S.frozen) ? S.frozen.map(Number).filter(Number.isFinite) : [];
  const c = (S.counts && typeof S.counts === 'object') ? S.counts : {}; S.counts = {};
  Object.keys(c).forEach(k => { if (TRIGGERS[k]) S.counts[k] = Math.max(0, num(c[k], 0)); });
  S.trigger = TRIGGERS[S.trigger] ? S.trigger : 'Boredom';
  S.why = typeof S.why === 'string' ? S.why : ''; S.shieldDay = typeof S.shieldDay === 'string' ? S.shieldDay : ''; S.muted = !!S.muted;
  S.haptics = S.haptics !== false; S.notify = !!S.notify;
  const ln = (S.lastNote && typeof S.lastNote === 'object') ? S.lastNote : {};
  S.lastNote = { am: typeof ln.am === 'string' ? ln.am : '', pm: typeof ln.pm === 'string' ? ln.pm : '' };
  const ck = {}, src = (S.checkins && typeof S.checkins === 'object') ? S.checkins : {};
  Object.keys(src).forEach(k => { const d = src[k]; if (!d || typeof d !== 'object') return; ck[k] = {}; ['am', 'pm'].forEach(s => { const r = d[s]; if (r && typeof r === 'object') ck[k][s] = { id: String(r.id || '').replace(/\W/g, ''), xp: num(r.xp, 0), text: String(r.text || '').replace(/[<>&"]/g, '') }; }); });
  S.checkins = ck;
  S.badges = (Array.isArray(S.badges) ? S.badges : []).map(String).filter(b => /^\w+$/.test(b));
  S.log = (Array.isArray(S.log) ? S.log : []).filter(e => e && typeof e === 'object').slice(-300).map(e => ({
    t: num(e.t, 0), type: e.type === 'slip' ? 'slip' : 'beat',
    trig: (TRIGGERS[e.trig] || e.trig === 'Unknown') ? e.trig : 'Boredom',
    mode: ['breathe', 'move', 'focus'].includes(e.mode) ? e.mode : '',
    b: ['Morning', 'Afternoon', 'Evening', 'Night'].includes(e.b) ? e.b : 'Evening'
  }));
}
const TIERS = [
  { from: 0, name: 'Recruit', gear: 'Training stick', icon: '🪵' },
  { from: 3, name: 'Builder', gear: 'Forge hammer', icon: '🔨' },
  { from: 7, name: 'Survivor', gear: 'Iron shield', icon: '🛡️' },
  { from: 14, name: 'Slayer', gear: 'Steel sword', icon: '⚔️' },
  { from: 22, name: 'Architect', gear: 'Stone fortress', icon: '🏰' },
  { from: 33, name: 'Grandmaster', gear: 'Crown', icon: '👑' }
];
function tierIndex(d) { let t = 0; TIERS.forEach((x, i) => { if (d >= x.from) t = i; }); return t; }
function renderGear() {
  const ti = tierIndex(S.done), tr = TIERS[ti], nx = TIERS[ti + 1];
  const left = nx ? nx.from - S.done : 0;
  const prog = nx ? Math.round((S.done - tr.from) / (nx.from - tr.from) * 100) : 100;
  $('gear').className = 'gear t' + ti;
  $('gear').innerHTML = `<div class="gear-ic" aria-hidden="true">${tr.icon}</div><div class="gear-tx"><b>${tr.name} · ${tr.gear}</b><small>${nx ? left + ' day' + (left === 1 ? '' : 's') + ' to ' + nx.name + ' · ' + nx.gear : 'Top gear. Hold the crown.'}</small><div class="gear-bar"><i style="width:${prog}%"></i></div></div>`;
}
const BADGES = [
  { id: 'ember', icon: '🔥', name: 'Ember Charm' }, { id: 'clover', icon: '🍀', name: 'Lucky Clover' },
  { id: 'compass', icon: '🧭', name: 'True North' }, { id: 'anvil', icon: '⚒️', name: 'Forged Anvil' },
  { id: 'eagle', icon: '🦅', name: 'Eagle Eye' }, { id: 'gem', icon: '💎', name: 'Unbroken Gem' }
];
function rollReward() {
  const r = Math.random();
  if (r < 0.08) {
    if (S.freezes < 2) { S.freezes++; return { xp: 0, text: '🎁 Surprise: bonus streak freeze!' }; }
    S.xp += 40; return { xp: 40, text: '🎁 Surprise: +40 XP' };
  }
  if (r < 0.2) {
    const left = BADGES.filter(b => !S.badges.includes(b.id));
    if (left.length) { const b = left[Math.floor(Math.random() * left.length)]; S.badges.push(b.id); return { xp: 0, text: '🎁 Surprise badge: ' + b.icon + ' ' + b.name }; }
  }
  if (r < 0.5) { const x = 10 + Math.floor(Math.random() * 5) * 5; S.xp += x; return { xp: x, text: '🎁 Surprise: +' + x + ' XP' }; }
  return { xp: 0, text: '' };
}
const MORNING = [
  { id: 'steady', icon: '😌', label: 'Steady', tip: 'Good. Lock in the plan: one workout, one focus block, phone out of the bedroom by 10pm.' },
  { id: 'edgy', icon: '😬', label: 'Edgy', tip: 'Edgy is normal. Move your body early and keep your phone out of bed and the bathroom.' },
  { id: 'rough', icon: '😩', label: 'Rough', tip: 'Rough start. Eat, drink water and run a Shield reset before you open anything else.' }
];
const EVENING = [
  { id: 'held', icon: '💪', label: 'Held the line', tip: 'That is a deposit. Phone across the room and an early night lock it in.' },
  { id: 'close', icon: '😤', label: 'Close call', tip: 'You felt it and stayed in control. Pick that trigger in Shield so the app learns it.' },
  { id: 'rough', icon: '🌧️', label: 'Rough day', tip: 'A rough day is data. Name the trigger, drink water, phone away, sleep. Tomorrow is a fresh start.' }
];
function doCheckin(slot, id) {
  const k = todayKey(); const day = S.checkins[k] = S.checkins[k] || {};
  if (day[slot]) return;
  const r = rollReward(); S.xp += 10;
  const rec = day[slot] = { id, xp: 10 + r.xp, text: r.text };
  const other = slot === 'am' ? 'pm' : 'am';
  if (day[other]) { S.xp += 15; rec.xp += 15; rec.text = (rec.text ? rec.text + ' · ' : '') + 'Full-day bonus +15 XP'; }
  AudioEngine.xp(); buzz(30);
  if (r.text) { AudioEngine.victory(); confetti(); }
  pop('+' + rec.xp + ' XP'); save();
}
function renderCheckin() {
  const slot = new Date().getHours() < 17 ? 'am' : 'pm';
  const opts = slot === 'am' ? MORNING : EVENING, done = (S.checkins[todayKey()] || {})[slot];
  const title = slot === 'am' ? '☀️ Morning check-in' : '🌙 Evening closeout';
  let h;
  if (done) {
    const o = opts.find(x => x.id === done.id) || opts[0];
    h = `<div class="ci-top"><b>${title} done</b><small>+${done.xp} XP</small></div><p class="ci-tip">${o.tip}</p>${done.text ? `<p class="ci-bonus">${done.text}</p>` : ''}`;
  } else {
    h = `<div class="ci-top"><b>${title}</b><small>+10 XP · surprise bonus possible</small></div><p class="ci-q">${slot === 'am' ? 'How does your head feel right now?' : 'How did today go?'}</p><div class="ci-opts">${opts.map(o => `<button onclick="doCheckin('${slot}','${o.id}')"><span>${o.icon}</span>${o.label}</button>`).join('')}</div>`;
  }
  $('checkin').className = 'checkin' + (done ? ' done' : '');
  $('checkin').innerHTML = h;
}
function renderBadges() {
  const n = Object.values(S.checkins).reduce((a, d) => a + (d.am ? 1 : 0) + (d.pm ? 1 : 0), 0);
  $('s-checks').textContent = n; $('s-badges').textContent = S.badges.length + '/' + BADGES.length;
  $('badge-row').innerHTML = BADGES.map(b => { const got = S.badges.includes(b.id); return `<span class="bdg ${got ? 'got' : ''}" title="${b.name}" aria-label="${b.name}${got ? '' : ' (locked)'}">${got ? b.icon : '🔒'}</span>`; }).join('');
}

/* ---------- urge log + patterns (stage 3) ---------- */
function bucket(d) { const h = (d || new Date()).getHours(); return h >= 5 && h < 12 ? 'Morning' : h < 17 && h >= 12 ? 'Afternoon' : h >= 17 && h < 22 ? 'Evening' : 'Night'; }
function logUrge(type, mode, trig) {
  S.log.push({ t: Date.now(), type, trig: trig || S.trigger, mode: mode || '', b: bucket() });
  if (S.log.length > 300) S.log = S.log.slice(-300);
}
const MODE_LABEL = { breathe: '🫁 Breathing', move: '💪 Move', focus: '🧠 Focus' };
function tally(list, fn) { const m = {}; list.forEach(e => { const k = fn(e); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); }
function patBlock(title, rows) {
  if (!rows.length) return '';
  const max = rows[0][1];
  return `<div class="pat"><small>${title}</small>${rows.map(r => `<div class="pat-row"><span>${r[0]}</span><div class="pat-bar"><i style="width:${Math.round(r[1] / max * 100)}%"></i></div><b>${r[1]}</b></div>`).join('')}</div>`;
}
function renderPatterns() {
  const all = S.log, beat = all.filter(e => e.type === 'beat');
  if (!all.length) { $('patterns').innerHTML = '<div class="pat-head"><b>Urge patterns</b></div><p class="note">Finish a reset in Shield or log a slip and your patterns show up here.</p>'; return; }
  const trig = tally(all, e => e.trig === 'Unknown' ? 'Not sure' : e.trig), when = tally(all, e => e.b), mode = tally(beat, e => MODE_LABEL[e.mode]);
  const w = when[0][0], tg = trig[0][0];
  const insight = `Most pulls hit ${w === 'Night' ? 'at night' : 'in the ' + w.toLowerCase()}${tg === 'Not sure' ? '' : ', usually from ' + tg.toLowerCase()}. Have your cool-down ready before then.`;
  $('patterns').innerHTML = `<div class="pat-head"><b>Urge patterns</b><small>${beat.length} beaten · ${all.length - beat.length} slipped</small></div><p class="pat-insight">${insight}</p>${patBlock('By trigger', trig)}${patBlock('By time of day', when)}${patBlock('Cool-downs that worked', mode)}`;
}

/* ---------- progress / data ---------- */
function slip() {
  AudioEngine.click(); SL = { step: 0, trig: null, how: null };
  $('slip').classList.add('open'); $('slip').setAttribute('aria-hidden', 'false'); drawSlip();
}
function closeSlip() { $('slip').classList.remove('open'); $('slip').setAttribute('aria-hidden', 'true'); SL = null; }
function slipPick(t) { AudioEngine.click(); SL.trig = t; SL.step = 1; drawSlip(); }
function slipBack() { SL.step = 0; drawSlip(); }
function slipDo(how) {
  const t = SL.trig;
  if (how === 'freeze' && !(S.freezes > 0 && S.done > 0)) how = 'reset';
  logUrge('slip', '', t);
  if (t !== 'Unknown') { S.trigger = t; S.counts[t] = (S.counts[t] || 0) + 1; }
  if (how === 'freeze') { S.freezes--; S.frozen.push(S.done); } else { S.done = 0; S.frozen = []; S.start = null; }
  SL.how = how; SL.step = 2; buzz([25, 40, 25]); save(); drawSlip();
}
function slipGo(where) {
  const how = SL && SL.how; closeSlip();
  if (where === 'shield') coolDownNow(); else if (how === 'reset') openLesson(1); else go('path');
}
function drawSlip() {
  const b = $('slip-body'), canFreeze = S.freezes > 0 && S.done > 0;
  if (SL.step === 0) {
    b.innerHTML = `<h3 id="slip-title">It happened. Use it.</h3><p class="line">A slip is data, not failure. What set it off?</p><div class="opts">${Object.keys(TRIGGERS).concat('Unknown').map(t => `<button class="opt" onclick="slipPick('${t}')">${t === 'Unknown' ? 'Not sure' : t}</button>`).join('')}</div><button class="link" onclick="closeSlip()">Cancel, I tapped by mistake</button>`;
  } else if (SL.step === 1) {
    b.innerHTML = `<h3 id="slip-title">Pick your recovery</h3><p class="line">Trigger: ${SL.trig === 'Unknown' ? 'not sure' : SL.trig}. Choose how to continue.</p><div class="opts">${canFreeze ? `<button class="opt" onclick="slipDo('freeze')">🧊 Use a streak freeze<small>Protects Day ${S.done}. You have ${S.freezes}.</small></button>` : ''}<button class="opt" onclick="slipDo('reset')">🔄 ${S.done ? 'Clean reset to Day 0' : 'Log it and start Day 1'}<small>Same-day restart. Your XP and badges stay.</small></button></div><button class="link" onclick="slipBack()">Back</button>`;
  } else {
    const frz = SL.how === 'freeze', plan = TRIGGER_STEPS[TRIGGER_STEPS[SL.trig] ? SL.trig : S.trigger] || TRIGGER_STEPS.Boredom;
    b.innerHTML = `<div class="badge-i">${frz ? '🧊' : '🚀'}</div><h3 id="slip-title">${frz ? 'Day ' + S.done + ' is protected' : 'Clean slate. Go.'}</h3><p class="line">Logged. Here are your next 60 seconds:</p><div class="steps-card"><ol>${plan.map(s => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ol></div><button class="btn" onclick="slipGo('shield')">🛡️ Start a 60-second reset</button><button class="btn ghost" onclick="slipGo('next')">${frz ? 'Back to the Path' : 'Start Day 1 now'}</button>`;
  }
  const f = b.querySelector('button'); if (f) f.focus();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && SL) closeSlip(); });
function resetAll() {
  if (confirm('Erase all progress on this device?')) { [KEY, ...OLD_KEYS].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); location.reload(); }
}
function exportData() {
  const a = document.createElement('a');
  a.href = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(S));
  a.download = 'iron_quest_backup.json'; a.click();
}
function importData() {
  const raw = prompt('Paste your exported JSON backup:');
  if (!raw) return;
  try { S = Object.assign({}, DEFAULT, JSON.parse(raw)); normalizeState(); Haptics.enabled = S.haptics; save(); alert('Backup restored.'); } catch (e) { alert('That JSON is not valid.'); }
}

/* ---------- PWA, haptics, reminders (stage 4) ---------- */
let swReg = null, installEvt = null;
function registerSW() { /* service workers need https or localhost */
  if (!('serviceWorker' in navigator)) return;
  const ok = location.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!ok) return;
  navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {});
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('install-btn').hidden = false; });
window.addEventListener('appinstalled', () => { installEvt = null; $('install-btn').hidden = true; });
function installApp() {
  if (!installEvt) return;
  installEvt.prompt();
  Promise.resolve(installEvt.userChoice).then(() => {}, () => {}).then(() => { installEvt = null; $('install-btn').hidden = true; });
}
const CAN_VIBRATE = typeof navigator !== 'undefined' && 'vibrate' in navigator;
function toggleHaptics() { S.haptics = !S.haptics; Haptics.enabled = S.haptics; if (S.haptics) Haptics.pulse(30); save(); }

const NOTE_OK = 'Notification' in window;
const noteState = () => NOTE_OK ? Notification.permission : 'unsupported';
const notifyOn = () => NOTE_OK && S.notify && Notification.permission === 'granted';
function showNote(title, body, tag) {
  if (!NOTE_OK || Notification.permission !== 'granted') return;
  const o = { body, tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' };
  try {
    if (swReg && swReg.showNotification) swReg.showNotification(title, o); else new Notification(title, o);
  } catch (e) { try { new Notification(title, o); } catch (e2) {} }
}
function toggleNotify() {
  if (!NOTE_OK) return;
  if (S.notify) { S.notify = false; save(); return; }
  if (Notification.permission === 'denied') { renderPrefs(); return; }
  const ask = Notification.permission === 'granted' ? Promise.resolve('granted') : Promise.resolve(Notification.requestPermission());
  ask.then(p => {
    S.notify = p === 'granted'; save();
    if (S.notify) showNote('Iron Quest', 'Reminders are on. You will get a nudge for check-ins.', 'welcome');
  }).catch(() => { S.notify = false; save(); });
}
const REMIND = { am: [8, 12], pm: [20, 24] }; /* hour windows: [from, until) */
const REMIND_TEXT = { am: 'Morning check-in: 30 seconds to set up your day.', pm: 'Evening closeout: log how today went.' };
function checkReminders() { /* only nudges while the app is in the background */
  if (!notifyOn() || !document.hidden) return;
  const h = new Date().getHours(), k = todayKey(), done = S.checkins[k] || {};
  ['am', 'pm'].forEach(slot => {
    if (h >= REMIND[slot][0] && h < REMIND[slot][1] && !done[slot] && S.lastNote[slot] !== k) {
      S.lastNote[slot] = k; lsSet(KEY, JSON.stringify(S)); showNote('Iron Quest', REMIND_TEXT[slot], 'checkin-' + slot);
    }
  });
}
function renderPrefs() {
  const hb = $('haptic-btn'), nb = $('notify-btn'), st = noteState(), on = notifyOn();
  hb.textContent = !CAN_VIBRATE ? 'Haptics unsupported' : S.haptics ? 'Haptics on' : 'Haptics off'; hb.disabled = !CAN_VIBRATE;
  nb.textContent = st === 'unsupported' ? 'Reminders unsupported' : st === 'denied' ? 'Reminders blocked' : on ? 'Reminders on' : 'Reminders off';
  nb.disabled = st === 'unsupported' || st === 'denied';
  $('notify-note').textContent = st === 'unsupported' ? 'This browser has no notification support. Everything else still works.'
    : st === 'denied' ? 'Notifications are blocked. Allow them in your browser site settings to use reminders.'
    : on ? 'Nudges at 8am and 8pm if you have not checked in, while the app is open in the background.'
    : 'Optional. Reminders stay off until you turn them on.';
}

/* ---------- master render ---------- */
function render() {
  document.body.classList.toggle('dark', !!S.dark);
  $('theme-btn').textContent = S.dark ? 'Switch to light' : 'Switch to dark';
  $('sound-btn').textContent = S.muted ? 'Sound off' : 'Sound on';
  const cal = getCalendarDayIndex(), info = getDayDateInfo(cal);
  const active = Math.min(33, S.done + 1), pct = Math.round(S.done / 33 * 100);
  $('head-sub').textContent = S.done >= 33 ? 'Campaign complete' : `Day ${active} is open`;
  ['p-streak'].forEach(i => $(i).textContent = S.done);
  $('p-xp').textContent = S.xp;
  $('hero-days').textContent = S.done; $('hero-xp').textContent = S.xp;
  $('hero-today').textContent = `Today is day ${cal}, ${info.shortDate}.`;
  $('ring').style.setProperty('--p', pct); $('ring-pct').textContent = pct + '%';
  $('s-days').textContent = S.done; $('s-xp').textContent = S.xp; $('s-pct').textContent = pct + '%';
  $('s-urges').textContent = S.urges; $('s-freeze').textContent = S.freezes;
  $('s-rank').textContent = TIERS[tierIndex(S.done)].name;
  $('grid33').innerHTML = Array.from({ length: 33 }, (_, i) => { const d = i + 1; const c = d <= S.done ? (S.frozen.includes(d) ? 'f' : 'd') : (d === active ? 'n' : ''); return `<i class="${c}">${d}</i>`; }).join('');
  $('chips').innerHTML = Object.keys(TRIGGERS).map(t => `<button class="chip ${S.trigger === t ? 'on' : ''}" onclick="setTrigger('${t}')">${t}</button>`).join('');
  const top = Object.entries(S.counts).sort((a, b) => b[1] - a[1])[0];
  $('tip').textContent = TRIGGERS[top ? top[0] : S.trigger];
  $('why-show').textContent = S.why || 'Write your reason in the Progress tab. You will see it here when the urge hits.';
  const steps = TRIGGER_STEPS[S.trigger] || TRIGGER_STEPS.Boredom;
  $('steps-title').textContent = S.trigger + ' · your 60-second plan';
  $('steps').innerHTML = steps.map(s => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`).join('');
  $('reg-hold-later').textContent = S.done > 0 ? `Your ${S.done}-day streak is still alive. You wake up proud.` : 'You wake up with a clean start and proof you can do this.';
  if (document.activeElement !== $('why-input')) $('why-input').value = S.why;
  renderGear(); renderCheckin(); renderBadges(); renderPatterns(); renderPrefs();
  renderPath();
}
$('why-input').addEventListener('input', e => { S.why = e.target.value; lsSet(KEY, JSON.stringify(S)); $('why-show').textContent = S.why || 'Write your reason in the Progress tab.'; });
render();
registerSW();
setInterval(checkReminders, 60000);
if (location.hash === '#cooldown') coolDownNow();
