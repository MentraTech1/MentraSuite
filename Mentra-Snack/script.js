(() => {
const $ = id => document.getElementById(id), root = document.documentElement;
const ls = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

/* ---------- Theme & language ---------- */
const TXT = {
  en: { dir: 'ltr', langBtn: 'عربي', back: 'Hub', modalTitle: 'Mentra-Snake', modalSub: 'Create profile to save scores', name: 'Player Name:', avatar: 'Choose Avatar:', start: 'START PLAYING 🚀',
    best: 'LONGEST SNAKE (XP):', diff: 'Select Difficulty', easy: 'Easy', med: 'Medium', hard: 'Hard', over: 'Game Over!', yours: 'Your Score:', replay: 'Replay',
    score: 'Score', high: 'High Score', ready: 'Swipe or press an arrow to start', paused: 'PAUSED — tap to resume', tip: 'Arrow keys / WASD · Space to pause · or swipe', err: 'Please enter your name!' },
  ar: { dir: 'rtl', langBtn: 'EN', back: 'الرئيسية', modalTitle: 'مينترا - الثعبان', modalSub: 'أنشئ حساب لحفظ نتيجتك', name: 'اسم اللاعب:', avatar: 'اختر الأفاتار:', start: 'ابدأ اللعب 🚀',
    best: 'أطول ثعبان (XP):', diff: 'اختر مستوى الصعوبة', easy: 'سهل', med: 'متوسط', hard: 'صعب', over: 'انتهت اللعبة!', yours: 'نتيجتك:', replay: 'إعادة اللعب',
    score: 'النتيجة', high: 'أعلى نتيجة', ready: 'اسحب أو اضغط سهم للبدء', paused: 'إيقاف مؤقت — اضغط للمتابعة', tip: 'الأسهم / WASD · المسافة للإيقاف · أو اسحب', err: 'الرجاء إدخال اسمك!' }
};
let theme = ls.get('MentraSuite_Theme', 'dark'), lang = ls.get('MentraSuite_Lang', 'en');
const tr = k => TXT[lang][k];
let score = 0, best = 0, state = 'menu'; // menu | ready | play | paused | over
function applyTheme() {
  root.classList.toggle('dark', theme === 'dark'); $('themeToggleBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = theme === 'dark' ? '#080c14' : '#f1f5f9';
}
function applyLanguage() {
  const t = TXT[lang]; root.lang = lang; root.dir = t.dir;
  const map = { langSwitcherBtn: 'langBtn', 't-backBtn': 'back', modalTitle: 'modalTitle', modalSub: 'modalSub', modalNameText: 'name', modalAvatarText: 'avatar', modalStartBtn: 'start',
    't-bestTxt': 'best', 't-diffTitle': 'diff', 't-btnEasy': 'easy', 't-btnMed': 'med', 't-btnHard': 'hard', 't-gameOverTitle': 'over', 't-yourScore': 'yours', 't-replayBtn': 'replay', 't-tip': 'tip' };
  for (const id in map) $(id).textContent = t[map[id]];
  hud(); refreshOverlay();
}
function toggleTheme() { theme = theme === 'dark' ? 'light' : 'dark'; ls.set('MentraSuite_Theme', theme); applyTheme(); }
function toggleLanguage() { lang = lang === 'en' ? 'ar' : 'en'; ls.set('MentraSuite_Lang', lang); applyLanguage(); }
$('themeToggleBtn').onclick = toggleTheme; $('langSwitcherBtn').onclick = toggleLanguage;

/* ---------- Profile & score storage ---------- */
let db = null; const STORE = 'UserData';
const hasStore = () => db && db.objectStoreNames.contains(STORE);
const openDB = () => new Promise(res => {
  try {
    const r = indexedDB.open('MentraSuite_DB', 2);
    r.onupgradeneeded = e => { const d = e.target.result; if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' }); };
    r.onsuccess = () => { db = r.result; res(); }; r.onerror = r.onblocked = () => res();
  } catch (e) { res(); }
});
const dbGet = k => new Promise(res => {
  const fb = () => { try { res(JSON.parse(ls.get('MentraSnake_' + k, 'null'))); } catch (e) { res(null); } };
  if (!hasStore()) return fb();
  try { const q = db.transaction(STORE).objectStore(STORE).get(k); q.onsuccess = () => (q.result ? res(q.result) : fb()); q.onerror = fb; } catch (e) { fb(); }
});
const dbPut = o => { ls.set('MentraSnake_' + o.id, JSON.stringify(o)); if (hasStore()) try { db.transaction(STORE, 'readwrite').objectStore(STORE).put(o); } catch (e) {} };
function mirrorBest() { ['high-score', 'highscore', 'highScore'].forEach(k => ls.set(k, best)); }
function saveScoreToDB(s) { if (s <= best) return; best = s; mirrorBest(); dbPut({ id: 'snake_best_score', value: s }); hud(); }
function hud() {
  $('t-gameScore').textContent = tr('score') + ': ' + score; $('t-gameHigh').textContent = tr('high') + ': ' + best; $('bestScoreDisplay').textContent = best;
}
function showProfile(name, avatar) { $('displayName').textContent = name; $('displayAvatar').textContent = avatar; $('userProfileBadge').classList.remove('hidden'); }

const AVATARS = ['😎', '🤖', '👻', '👽', '🐱‍👤', '🦁', '🦊', '🐼']; let selectedAvatar = '🤖';
AVATARS.forEach(e => {
  const b = document.createElement('button'); b.className = 'avatar-btn' + (e === selectedAvatar ? ' sel' : ''); b.textContent = e;
  b.onclick = () => { document.querySelectorAll('.avatar-btn').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); selectedAvatar = e; };
  $('avatarContainer').appendChild(b);
});
const show = (id, on) => $(id).classList.toggle('hidden', !on);
function saveProfileData() {
  const name = $('playerNameInput').value.trim();
  if (!name) { $('playerNameInput').focus(); return alert(tr('err')); }
  dbPut({ id: 'profile', name, avatar: selectedAvatar }); show('onboardingModal', false); showProfile(name, selectedAvatar); show('difficultyModal', true);
}
$('modalStartBtn').onclick = saveProfileData;
$('playerNameInput').onkeydown = e => { if (e.key === 'Enter') saveProfileData(); };

/* ---------- Game ---------- */
const N = 30, CELL = 20, DPR = Math.min(window.devicePixelRatio || 1, 2), SPEEDS = { easy: 200, medium: 125, hard: 75 };
const cv = $('board'), ctx = cv.getContext('2d');
cv.width = cv.height = N * CELL * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
let snake, dir, queue, food, tickMs = 125, acc = 0, last = 0, grow = 0;

function placeFood() {
  const taken = new Set(snake.map(s => s.y * N + s.x)), free = [];
  for (let i = 0; i < N * N; i++) if (!taken.has(i)) free.push(i);
  if (!free.length) return endGame(true);
  const i = free[Math.random() * free.length | 0]; food = { x: i % N, y: i / N | 0 };
}
function startGame(difficulty) {
  tickMs = SPEEDS[difficulty] || 125; score = 0; grow = 0; acc = 0;
  snake = [{ x: 5, y: 15 }]; dir = null; queue = []; placeFood();
  show('difficultyModal', false); show('gameOverModal', false); hud(); setState('ready');
}
function restartGame() { show('gameOverModal', false); show('difficultyModal', true); state = 'menu'; refreshOverlay(); }
function endGame() {
  if (state === 'over') return; state = 'over'; saveScoreToDB(score); refreshOverlay();
  $('finalScore').textContent = score; show('gameOverModal', true); if (navigator.vibrate) navigator.vibrate(150);
}
function step() {
  if (queue.length) dir = queue.shift(); if (!dir) return;
  const h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
  if (h.x < 0 || h.x >= N || h.y < 0 || h.y >= N) return endGame();
  const body = grow > 0 ? snake : snake.slice(0, -1);
  if (body.some(s => s.x === h.x && s.y === h.y)) return endGame();
  snake.unshift(h);
  if (h.x === food.x && h.y === food.y) { score++; grow++; saveScoreToDB(score); hud(); if (navigator.vibrate) navigator.vibrate(15); placeFood(); }
  if (grow > 0) grow--; else snake.pop();
}
function refreshOverlay() {
  const t = state === 'ready' ? tr('ready') : state === 'paused' ? tr('paused') : '';
  $('overlay').textContent = t; show('overlay', !!t); $('pauseBtn').textContent = state === 'paused' ? '▶' : '⏸';
}
function setState(s) { state = s; refreshOverlay(); }
function setPaused(p) {
  if (p && state === 'play') setState('paused'); else if (!p && state === 'paused') { last = performance.now(); setState('play'); }
}
const togglePause = () => setPaused(state === 'play');

/* ---------- Rendering ---------- */
function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
function draw(ts) {
  ctx.clearRect(0, 0, N * CELL, N * CELL);
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) ctx.fillRect(i * CELL + CELL / 2 - 1, j * CELL + CELL / 2 - 1, 2, 2);
  if (!snake) return;
  const p = 1 + Math.sin(ts / 220) * .1; ctx.save(); ctx.translate(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2); ctx.scale(p, p);
  ctx.shadowColor = '#ff0055'; ctx.shadowBlur = 14; ctx.fillStyle = '#ff2d6f'; ctx.beginPath(); ctx.arc(0, 0, CELL * .38, 0, 7); ctx.fill(); ctx.restore();
  for (let i = snake.length - 1; i >= 0; i--) {
    const s = snake[i], head = i === 0, k = snake.length > 1 ? i / snake.length : 0;
    ctx.save(); if (head) { ctx.shadowColor = '#00ff66'; ctx.shadowBlur = 12; }
    ctx.fillStyle = head ? '#00ff66' : `hsl(${150 - k * 20},${80 - k * 20}%,${62 - k * 16}%)`;
    const m = head ? 1 : 2; rr(s.x * CELL + m, s.y * CELL + m, CELL - m * 2, CELL - m * 2, head ? 6 : 4); ctx.fill(); ctx.restore();
  }
  const h = snake[0], d = dir || { x: 1, y: 0 }, cx = h.x * CELL + CELL / 2, cy = h.y * CELL + CELL / 2;
  ctx.fillStyle = '#04210f';
  for (const o of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + d.x * 4 - d.y * 4 * o, cy + d.y * 4 + d.x * 4 * o, 2, 0, 7); ctx.fill(); }
}
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(ts - last, 100); last = ts;
  if (state === 'play') { acc += dt; while (acc >= tickMs && state === 'play') { acc -= tickMs; step(); } }
  draw(ts);
}

/* ---------- Input ---------- */
const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const KEYS = { ArrowUp: 'up', KeyW: 'up', w: 'up', W: 'up', ArrowDown: 'down', KeyS: 'down', s: 'down', S: 'down', ArrowLeft: 'left', KeyA: 'left', a: 'left', A: 'left', ArrowRight: 'right', KeyD: 'right', d: 'right', D: 'right' };
function turn(name) {
  if (state !== 'ready' && state !== 'play') return;
  const n = DIRS[name], ref = queue.length ? queue[queue.length - 1] : dir;
  if (ref && (ref.x === n.x && ref.y === n.y || ref.x === -n.x && ref.y === -n.y)) return; // same or reverse
  if (queue.length < 2) queue.push(n);
  if (state === 'ready') { setState('play'); last = performance.now(); acc = tickMs; }
}
function triggerKey(k) { if (k in KEYS) turn(KEYS[k]); }
document.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const k = e.code in KEYS ? e.code : e.key;
  if (k in KEYS) { e.preventDefault(); turn(KEYS[k]); }
  else if (e.code === 'Space' || e.key === 'p' || e.key === 'P' || e.key === 'Escape') { e.preventDefault(); togglePause(); }
});
document.querySelectorAll('.pad').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); triggerKey(b.dataset.k); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => b.classList.remove('on')));
});
const area = $('swipeArea'); let sx = 0, sy = 0, sid = null;
area.addEventListener('pointerdown', e => { sid = e.pointerId; sx = e.clientX; sy = e.clientY; });
area.addEventListener('pointermove', e => {
  if (e.pointerId !== sid) return; const dx = e.clientX - sx, dy = e.clientY - sy;
  if (Math.hypot(dx, dy) < 20) return;
  turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); sx = e.clientX; sy = e.clientY;
});
['pointerup', 'pointercancel'].forEach(n => area.addEventListener(n, () => { sid = null; }));
$('overlay').addEventListener('click', () => { if (state === 'paused') setPaused(false); else if (state === 'ready') turn(dir ? (dir.x ? (dir.x > 0 ? 'right' : 'left') : 'up') : 'right'); });
$('pauseBtn').onclick = togglePause; $('t-replayBtn').onclick = restartGame;
document.querySelectorAll('#difficultyModal [data-d]').forEach(b => { b.onclick = () => startGame(b.dataset.d); });
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
window.addEventListener('blur', () => setPaused(true));
Object.assign(window, { toggleLanguage, toggleTheme, triggerKey, restartGame, startGame, saveProfileData });

/* ---------- Boot ---------- */
applyTheme(); applyLanguage(); requestAnimationFrame(frame);
openDB().then(async () => {
  const p = await dbGet('profile'), s = await dbGet('snake_best_score');
  best = Math.max(s ? parseInt(s.value) || 0 : 0, parseInt(ls.get('highScore', 0)) || 0, parseInt(ls.get('high-score', 0)) || 0); mirrorBest(); hud();
  if (p && p.name) { showProfile(p.name, p.avatar); show('difficultyModal', true); } else show('onboardingModal', true);
});
})();
