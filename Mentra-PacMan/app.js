document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const store = {
    get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Settings you can tune ---------- */
  const PAC_MS = 130, GHOST_MS = [180, 200, 170, 230], CHASE = [0.85, 0.6, 0.45, 0.25];
  const SCARED_MS = 8000, LIVES = 3, W = 28, N = W * W;
  const layout = [
  1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,
  1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,
  1,0,1,1,1,1,0,1,1,1,1,1,0,1,1,0,1,1,1,1,1,0,1,1,1,1,0,1,
  1,3,1,1,1,1,0,1,1,1,1,1,0,1,1,0,1,1,1,1,1,0,1,1,1,1,3,1,
  1,0,1,1,1,1,0,1,1,1,1,1,0,1,1,0,1,1,1,1,1,0,1,1,1,1,0,1,
  1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,
  1,0,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,0,1,
  1,0,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,0,1,
  1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,
  1,1,1,1,1,1,0,1,1,1,1,1,0,1,1,0,1,1,1,1,1,0,1,1,1,1,1,1,
  1,1,1,1,1,1,0,1,1,4,4,4,4,4,4,4,4,4,4,1,1,0,1,1,1,1,1,1,
  1,1,1,1,1,1,0,1,1,4,1,1,1,2,2,1,1,1,4,1,1,0,1,1,1,1,1,1,
  1,1,1,1,1,1,0,1,1,4,1,2,2,2,2,2,2,1,4,1,1,0,1,1,1,1,1,1,
  4,4,4,4,4,4,0,0,0,4,1,2,2,2,2,2,2,1,4,0,0,0,4,4,4,4,4,4,
  1,1,1,1,1,1,0,1,1,4,1,2,2,2,2,2,2,1,4,1,1,0,1,1,1,1,1,1,
  1,1,1,1,1,1,0,1,1,4,1,1,1,1,1,1,1,1,4,1,1,0,1,1,1,1,1,1,
  1,1,1,1,1,1,0,1,1,4,1,1,1,1,1,1,1,1,4,1,1,0,1,1,1,1,1,1,
  1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,
  1,0,1,1,1,1,0,1,1,1,1,1,0,1,1,0,1,1,1,1,1,0,1,1,1,1,0,1,
  1,0,1,1,1,1,0,1,1,1,1,1,0,1,1,0,1,1,1,1,1,0,1,1,1,1,0,1,
  1,3,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,3,1,
  1,1,1,0,1,1,0,1,1,0,1,1,1,1,1,1,1,1,0,1,1,0,1,1,0,1,1,1,
  1,1,1,0,1,1,0,1,1,0,1,1,1,1,1,1,1,1,0,1,1,0,1,1,0,1,1,1,
  1,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,1,
  1,0,1,1,1,1,1,1,1,1,1,1,0,1,1,0,1,1,1,1,1,1,1,1,1,1,0,1,
  1,0,1,1,1,1,1,1,1,1,1,1,0,1,1,0,1,1,1,1,1,1,1,1,1,1,0,1,
  1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,
  1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1
  ];
  const START = 574, GHOSTS = [['blinky', 348], ['pinky', 376], ['inky', 351], ['clyde', 379]], DOOR = 10 * W + 13; // cell just outside the lair door

  /* ---------- i18n / theme ---------- */
  const TXT = {
    en: { dir: 'ltr', lang: 'عربي', back: 'Hub', best: 'BEST (XP):', score: 'SCORE', lives: 'LIVES', tip: 'Swipe, arrow keys / WASD · Space to pause',
      name: 'Player Name:', avatar: 'Select Avatar:', enter: 'Enter Maze 🚀', over: 'GAME OVER', win: 'YOU WIN!', final: 'Final Score:', again: 'Play Again',
      ready: 'Swipe or press an arrow to start', paused: 'PAUSED — tap to resume', nameErr: 'Enter Name!' },
    ar: { dir: 'rtl', lang: 'EN', back: 'الرئيسية', best: 'الأفضل:', score: 'النتيجة', lives: 'الأرواح', tip: 'اسحب أو استخدم الأسهم / WASD · المسافة للإيقاف',
      name: 'اسم اللاعب:', avatar: 'اختر الأفاتار:', enter: 'ادخل المتاهة 🚀', over: 'انتهت اللعبة', win: 'أنت فزت!', final: 'النتيجة النهائية:', again: 'العب مرة أخرى',
      ready: 'اسحب أو اضغط سهم للبدء', paused: 'إيقاف مؤقت — اضغط للمتابعة', nameErr: 'أدخل اسمك أولاً!' }
  };
  let theme = store.get('MentraSuite_Theme', 'dark'), lang = store.get('MentraSuite_Lang', 'en');
  let state = 'init', endKey = null; // init | ready | play | paused | over
  const tr = k => TXT[lang][k];

  function applyTheme() {
    root.classList.toggle('dark', theme === 'dark');
    $('themeToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = theme === 'dark' ? '#0b0f19' : '#f1f5f9';
  }
  function applyLang() {
    root.lang = lang; root.dir = TXT[lang].dir;
    document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = tr(e.dataset.i18n); });
    $('langToggle').textContent = tr('lang');
    if (endKey) $('gameResultTitle').textContent = tr(endKey);
    refreshOverlay();
  }
  $('themeToggle').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; store.set('MentraSuite_Theme', theme); applyTheme(); };
  $('langToggle').onclick = () => { lang = lang === 'en' ? 'ar' : 'en'; store.set('MentraSuite_Lang', lang); applyLang(); };

  /* ---------- Profile storage (IndexedDB + localStorage fallback) ---------- */
  let db = null;
  const hasStore = () => db && db.objectStoreNames.contains('UserData');
  const openDB = () => new Promise(res => {
    try {
      const r = indexedDB.open('MentraSuite_DB', 2);
      r.onupgradeneeded = e => { const d = e.target.result; if (!d.objectStoreNames.contains('UserData')) d.createObjectStore('UserData', { keyPath: 'id' }); };
      r.onsuccess = () => { db = r.result; res(); };
      r.onerror = r.onblocked = () => res();
    } catch (e) { res(); }
  });
  const dbGet = k => new Promise(res => {
    const fb = () => { try { res(JSON.parse(store.get('MentraPac_' + k, 'null'))); } catch (e) { res(null); } };
    if (!hasStore()) return fb();
    try { const q = db.transaction('UserData').objectStore('UserData').get(k); q.onsuccess = () => (q.result ? res(q.result) : fb()); q.onerror = fb; } catch (e) { fb(); }
  });
  const dbPut = o => {
    store.set('MentraPac_' + o.id, JSON.stringify(o));
    if (hasStore()) try { db.transaction('UserData', 'readwrite').objectStore('UserData').put(o); } catch (e) {}
  };

  let playerName = 'Player', playerAvatar = '🤖', bestScore = 0;
  const show = (el, on) => el.classList.toggle('hidden', !on);

  function updatePlayerUI() {
    $('displayName').textContent = playerName; $('displayAvatar').textContent = playerAvatar;
    $('highScore').textContent = bestScore; show($('playerInfoBar'), true);
  }
  function saveBest(s) {
    if (s > bestScore) { bestScore = s; $('highScore').textContent = s; dbPut({ id: 'pacman_best_score', value: s }); }
  }
  function setupRegistration() {
    let sel = '🤖';
    show($('startModal'), true);
    document.querySelectorAll('.avatar-btn').forEach(b => b.onclick = () => {
      document.querySelectorAll('.avatar-btn').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b.dataset.avatar;
    });
    const go = () => {
      const name = $('playerNameInput').value.trim();
      if (!name) { $('playerNameInput').focus(); return alert(tr('nameErr')); }
      playerName = name; playerAvatar = sel; dbPut({ id: 'profile', name, avatar: sel });
      show($('startModal'), false); updatePlayerUI(); startGame();
    };
    $('startGameBtn').onclick = go;
    $('playerNameInput').onkeydown = e => { if (e.key === 'Enter') go(); };
  }

  /* ---------- Game engine ---------- */
  const grid = document.querySelector('.grid');
  let cells = [], eaten, dots, score, lives, pac, pacPrev, dir, want, scared, pacAcc, ghosts, drawn = [];

  // Next cell from i going d (handles tunnel wrap); -1 if blocked.
  function nxt(i, d, isPac) {
    const c = i % W; let t = i + d;
    if (d === -1 && c === 0) t = i + W - 1; else if (d === 1 && c === W - 1) t = i - W + 1;
    if (t < 0 || t >= N || layout[t] === 1) return -1;
    if (layout[t] === 2 && (isPac || layout[i] !== 2)) return -1; // lair: ghosts may leave but not re-enter
    return t;
  }
  const dist = (a, b) => Math.abs(a % W - b % W) + Math.abs((a / W | 0) - (b / W | 0));

  function build() {
    const f = document.createDocumentFragment(); cells = []; dots = 0; eaten = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const d = document.createElement('div'), v = layout[i];
      if (v === 0) { d.className = 'pac-dot'; dots++; }
      else if (v === 1) d.className = 'wall';
      else if (v === 2) d.className = 'ghost-lair';
      else if (v === 3) { d.className = 'power-pellet'; dots++; }
      cells.push(d); f.appendChild(d);
    }
    grid.replaceChildren(f); drawn = [];
  }
  function resetPositions() {
    pac = pacPrev = START; dir = want = 1; scared = 0; pacAcc = 0;
    ghosts = GHOSTS.map(([cls, s], k) => ({ cls, s, i: s, p: s, d: 0, ms: GHOST_MS[k], chase: CHASE[k], acc: 0 }));
    draw();
  }
  function startGame() {
    score = 0; lives = LIVES; endKey = null; build(); resetPositions(); hud();
    show($('gameOverModal'), false); setState('ready');
  }
  function hud() {
    $('score').textContent = score; $('lives').textContent = '❤'.repeat(lives) + '♡'.repeat(LIVES - lives);
  }
  function refreshOverlay() {
    const o = $('overlay'), t = state === 'ready' ? tr('ready') : state === 'paused' ? tr('paused') : '';
    o.textContent = t; show(o, !!t); $('pauseBtn').textContent = state === 'paused' ? '▶' : '⏸';
  }
  function setState(s) { state = s; refreshOverlay(); }

  const CLS = ['pac-man', 'ghost', 'blinky', 'pinky', 'inky', 'clyde', 'scared-ghost', 'ending'];
  function draw() {
    drawn.forEach(i => cells[i].classList.remove(...CLS));
    ghosts.forEach(g => {
      const c = cells[g.i]; c.classList.add('ghost', g.cls);
      if (scared > 0) c.classList.add('scared-ghost', ...(scared < 2000 ? ['ending'] : []));
    });
    const p = cells[pac]; p.classList.add('pac-man'); p.dataset.d = dir;
    drawn = [pac, ...ghosts.map(g => g.i)];
  }

  function pacStep() {
    let t = nxt(pac, want, true);
    if (t >= 0) dir = want; else t = nxt(pac, dir, true);
    pacPrev = pac; if (t >= 0) pac = t;
    if (!eaten[pac] && (layout[pac] === 0 || layout[pac] === 3)) {
      eaten[pac] = 1; cells[pac].classList.add('dot-eaten'); dots--;
      if (layout[pac] === 3) { score += 50; scared = SCARED_MS; } else score += 10;
      hud();
    }
    collide();
    if (state === 'play' && dots <= 0) end(true);
  }
  function ghostStep(g) {
    let c = [-1, 1, W, -W].map(d => ({ d, t: nxt(g.i, d, false) })).filter(o => o.t >= 0);
    const free = c.filter(o => o.d !== -g.d); if (free.length) c = free;
    const inLair = layout[g.i] === 2, flee = scared > 0 && !inLair, tgt = inLair ? DOOR : pac;
    let pick;
    if (inLair || Math.random() < (flee ? 0.7 : g.chase)) {
      const s = flee ? -1 : 1; pick = c.reduce((a, b) => (s * (dist(b.t, tgt) - dist(a.t, tgt)) < 0 ? b : a));
    } else pick = c[Math.random() * c.length | 0];
    g.p = g.i; g.d = pick.d; g.i = pick.t;
  }
  function collide() {
    for (const g of ghosts) {
      if (!(g.i === pac || (g.i === pacPrev && g.p === pac && pacPrev !== pac))) continue;
      if (scared > 0) { g.i = g.p = g.s; g.d = 0; score += 100; hud(); }
      else return die();
    }
  }
  function die() {
    lives--; hud(); if (navigator.vibrate) navigator.vibrate(120);
    if (lives <= 0) return end(false);
    resetPositions(); setState('ready');
  }
  function end(win) {
    endKey = win ? 'win' : 'over'; saveBest(score); setState('over'); draw();
    $('gameResultTitle').textContent = tr(endKey); $('finalScore').textContent = score; show($('gameOverModal'), true);
  }

  let last = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(ts - last, 100); last = ts;
    if (state !== 'play') return;
    if (scared > 0) scared = Math.max(0, scared - dt);
    pacAcc += dt;
    while (pacAcc >= PAC_MS && state === 'play') { pacAcc -= PAC_MS; pacStep(); }
    for (const g of ghosts) {
      if (state !== 'play') break;
      g.acc += dt; const ms = g.ms * (scared > 0 ? 1.5 : 1);
      while (g.acc >= ms && state === 'play') { g.acc -= ms; ghostStep(g); collide(); }
    }
    if (state !== 'init') draw();
  }
  requestAnimationFrame(frame);

  /* ---------- Input: keyboard, swipe, D-pad, pause ---------- */
  function input(d) {
    if (state === 'over' || state === 'init') return;
    want = d; if (state === 'ready') setState('play');
  }
  function togglePause() {
    if (state === 'play') setState('paused'); else if (state === 'paused') setState('play');
  }
  const KEYS = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1, ArrowUp: -W, w: -W, W: -W, ArrowDown: W, s: W, S: W };
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key in KEYS) { e.preventDefault(); input(KEYS[e.key]); }
    else if (e.key === ' ' || e.key === 'p' || e.key === 'P' || e.key === 'Escape') { e.preventDefault(); togglePause(); }
  });
  const area = $('swipeArea'); let sx = 0, sy = 0, sid = null;
  area.addEventListener('pointerdown', e => { sid = e.pointerId; sx = e.clientX; sy = e.clientY; });
  area.addEventListener('pointermove', e => {
    if (e.pointerId !== sid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.hypot(dx, dy) < 22) return;
    input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : (dy > 0 ? W : -W)); sx = e.clientX; sy = e.clientY;
  });
  ['pointerup', 'pointercancel'].forEach(n => area.addEventListener(n, () => { sid = null; }));
  $('overlay').addEventListener('click', () => { if (state === 'ready') setState('play'); else togglePause(); });
  $('pauseBtn').onclick = togglePause;
  $('againBtn').onclick = startGame;
  Object.entries({ 'btn-up': -W, 'btn-down': W, 'btn-left': -1, 'btn-right': 1 }).forEach(([id, d]) => {
    const b = $(id);
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); input(d); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => b.classList.remove('on')));
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') setState('paused'); });
  window.addEventListener('blur', () => { if (state === 'play') setState('paused'); });
  document.addEventListener('contextmenu', e => { if (area.contains(e.target) || $('mobile-controls').contains(e.target)) e.preventDefault(); });

  /* ---------- Boot ---------- */
  applyTheme(); applyLang();
  openDB().then(async () => {
    const p = await dbGet('profile'), s = await dbGet('pacman_best_score');
    bestScore = s ? s.value : 0;
    if (p) { playerName = p.name; playerAvatar = p.avatar; updatePlayerUI(); startGame(); } else setupRegistration();
  });
});
