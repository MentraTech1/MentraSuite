/* =========================================================
   MentraSuite Hub — logic
   Same storage keys / IndexedDB schema as the games.
   ========================================================= */
(function () {
  'use strict';

  var htmlEl = document.documentElement;
  function $(id) { return document.getElementById(id); }
  function lsGet(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------------- 1. Theme ---------------- */
  var currentTheme = lsGet('MentraSuite_Theme', 'dark');
  function applyTheme(theme) {
    htmlEl.classList.toggle('dark', theme === 'dark');
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', theme === 'dark' ? '#0b1020' : '#eef1f8');
  }
  function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    lsSet('MentraSuite_Theme', currentTheme);
    applyTheme(currentTheme);
  }
  applyTheme(currentTheme);

  /* ---------------- 2. Games catalogue ---------------- */
  var IMG = function (id) { return 'https://images.unsplash.com/' + id + '?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=70'; };
  var GAMES = [
    { key: '2048',   folder: 'Mentra-2048',   name: 'Mentra-2048',   l1: 'Mentra', l2: '2048',   db: 'best_score',        mult: 1,
      img: IMG('photo-1614680376593-902f74cf0d41'), c1: '#1e293b', c2: '#0f172a',
      title: 'background:linear-gradient(90deg,#f83600,#f9d423);-webkit-background-clip:text;background-clip:text;color:transparent',
      accent: '#f83600', accentBg: 'linear-gradient(90deg,#f83600,#f9d423)', accentText: '#fff', score: '#f97316' },
    { key: 'pacman', folder: 'Mentra-PacMan', name: 'Mentra-PacMan', l1: 'Mentra', l2: 'PAC-MAN', db: 'pacman_best_score', mult: 1,
      img: IMG('photo-1552820728-8b83bb6b773f'), c1: '#111', c2: '#000',
      title: 'color:#facc15;text-shadow:0 0 18px rgba(250,204,21,.8)',
      accent: '#facc15', accentBg: '#facc15', accentText: '#111', score: '#eab308' },
    { key: 'trex',   folder: 'Mentra-TRex',   name: 'Mentra-TRex',   l1: 'Mentra', l2: 'T-REX',   db: 'trex_best_score',   mult: 1,
      img: IMG('photo-1518558997970-4ddd2bbff724'), c1: '#475569', c2: '#1e293b',
      title: 'color:#e2e8f0;letter-spacing:.12em',
      accent: '#64748b', accentBg: '#64748b', accentText: '#fff', score: '#94a3b8' },
    { key: 'bird',   folder: 'Mentra-Bird',   name: 'Mentra-Bird',   l1: 'Mentra', l2: 'BIRD',    db: 'bird_best_score',   mult: 100,
      img: IMG('photo-1549608276-5786777e6587'), c1: '#38bdf8', c2: '#1e3a8a',
      title: 'color:#fff',
      accent: '#3b82f6', accentBg: '#3b82f6', accentText: '#fff', score: '#3b82f6' },
    { key: 'box',    folder: 'Mentra-Box',    name: 'Mentra-Box',    l1: 'Mentra', l2: 'BOX',     db: 'box_best_score',    mult: 50,
      img: IMG('photo-1616010584488-842278e3be16'), c1: '#0f766e', c2: '#134e4a',
      title: 'color:#5eead4',
      accent: '#14b8a6', accentBg: '#14b8a6', accentText: '#fff', score: '#2dd4bf' },
    { key: 'space',  folder: 'Mentra-Space',  name: 'Mentra-Space',  l1: 'Mentra', l2: 'SPACE',   db: 'space_best_score',  mult: 1,
      img: IMG('photo-1462331940025-496dfbfc7564'), c1: '#3730a3', c2: '#1e1b4b',
      title: 'color:#a5b4fc',
      accent: '#6366f1', accentBg: '#6366f1', accentText: '#fff', score: '#818cf8' },
    { key: 'tetris', folder: 'Mentra-Tetris', name: 'Mentra-Tetris', l1: 'Mentra', l2: 'TETRIS',  db: 'tetris_best_score', mult: 1,
      img: IMG('photo-1550745165-9bc0b252726f'), c1: '#6b21a8', c2: '#312e81',
      title: 'color:#e879f9',
      accent: '#d946ef', accentBg: '#d946ef', accentText: '#fff', score: '#e879f9' },
    { key: 'memory', folder: 'Mentra-Memory', name: 'Mentra-Memory', l1: 'Mentra', l2: 'MEMORY',  db: 'memory_best_score', mult: 1,
      img: IMG('photo-1606326608606-aa0b62935f2b'), c1: '#fb923c', c2: '#dc2626',
      title: 'color:#fff',
      accent: '#f97316', accentBg: 'linear-gradient(90deg,#f97316,#ef4444)', accentText: '#fff', score: '#f97316' },
    { key: 'snake',  folder: 'Mentra-Snack',  name: 'Mentra-Snake',  l1: 'Mentra', l2: 'SNAKE',   db: 'snake_best_score',  mult: 10,
      img: IMG('photo-1541414771441-118fb36c05d7'), c1: '#166534', c2: '#14532d',
      title: 'color:#4ade80',
      accent: '#22c55e', accentBg: '#22c55e', accentText: '#fff', score: '#22c55e' }
  ];

  /* ---------------- 3. Ranks ---------------- */
  var RANKS = [
    { min: 0,         nameEn: "Novice",     nameAr: "مبتدئ",          quoteEn: "Every champion was once a beginner. Start playing!", quoteAr: "بداية الطريق.. أظهر لنا ما يمكنك فعله!" },
    { min: 1000,      nameEn: "Bronze I",   nameAr: "برونزي 1",       quoteEn: "Good start! Keep pushing your limits.", quoteAr: "تحمية جيدة، لكنك ما زلت في البداية." },
    { min: 5000,      nameEn: "Bronze II",  nameAr: "برونزي 2",       quoteEn: "You are getting the hang of it.", quoteAr: "بدأت تفهم اللعبة، لكن الأصابع بدأت تتعب، صح؟" },
    { min: 15000,     nameEn: "Bronze III", nameAr: "برونزي 3",       quoteEn: "Getting warmer! Bronze mastery achieved.", quoteAr: "تجاوزت البرونز.. الآن يبدأ الجد." },
    { min: 30000,     nameEn: "Silver I",   nameAr: "فضي 1",          quoteEn: "Things are getting serious now!", quoteAr: "السرعة زادت! ركز ولا ترفع عينك عن الشاشة." },
    { min: 60000,     nameEn: "Silver II",  nameAr: "فضي 2",          quoteEn: "Great reflexes and sharp mind!", quoteAr: "عرق جبينك ونقرات أصابعك بدأت تؤتي ثمارها." },
    { min: 120000,    nameEn: "Silver III", nameAr: "فضي 3",          quoteEn: "You're on fire! Almost Gold.", quoteAr: "أنت رسميًا مدمن لهذه اللعبة! الذهب يناديك." },
    { min: 250000,    nameEn: "Gold I",     nameAr: "ذهبي 1",         quoteEn: "Golden! You have true talent.", quoteAr: "بريستيج ذهبي! أنت لا تلعب للتسلية الآن، أنت تنافس." },
    { min: 500000,    nameEn: "Gold II",    nameAr: "ذهبي 2",         quoteEn: "Nothing can stop you now.", quoteAr: "نصف مليون نقطة؟! تليفونك بدأ يسخن في يدك!" },
    { min: 1000000,   nameEn: "Gold III",   nameAr: "ذهبي 3",         quoteEn: "Mastery is just around the corner.", quoteAr: "المليون! أصابعك أصبحت تتحرك تلقائياً من حفظ السرعة." },
    { min: 2500000,   nameEn: "Platinum",   nameAr: "بلاتيني",        quoteEn: "A true gamer. Flawless execution.", quoteAr: "رتبة بلاتينية.. أنت جالس على الأريكة منذ ساعات، أليس كذلك؟" },
    { min: 5000000,   nameEn: "Diamond",    nameAr: "ماسي",           quoteEn: "Shining bright! Elite status unlocked.", quoteAr: "5 ملايين! شاشة تليفونك تشهد على صمود أسطوري." },
    { min: 10000000,  nameEn: "Master",     nameAr: "محترف تليفون",   quoteEn: "You make it look incredibly easy.", quoteAr: "10 ملايين! تليفونك أصبح جزءاً من يدك.. أداء مرعب!" },
    { min: 30000000,  nameEn: "Grandmaster",nameAr: "سيد الشاشة",     quoteEn: "Absolute legend in the making.", quoteAr: "رتبة ملوك الصبر والتركيز! تخطيت الـ 30 مليون!" },
    { min: 100000000, nameEn: "Mentra God", nameAr: "إله مينترا (مخترق حاجز الـ 100M)", quoteEn: "Unbelievable! You have conquered the MentraVerse!", quoteAr: "100 مليون؟! مستحيل! أنت لم تترك التليفون منذ أيام! لقد غزوت الكون الحسابي!" }
  ];

  /* ---------------- 4. Translations ---------------- */
  var T = {
    en: {
      dir: 'ltr', switchBtn: 'عربي', logo: 'MentraSuite', welcomeTitle: 'Welcome to the Hub!', welcomeSub: 'Create your universal gaming profile',
      nameLabel: 'Player Name', namePh: 'ex: CyberNinja', avatarLabel: 'Select Avatar', startBtn: 'ENTER ARCADE', cancelBtn: 'Cancel',
      hello: 'Welcome Back,', editProfile: 'Edit Profile', totalXpLabel: 'Total XP', currentRankLabel: 'Current Rank', nextRankLabel: 'Next Rank',
      gamesTitle: 'Your Games Collection', playBtn: 'PLAY', companyBtn: 'Visit MentraTech',
      copyright: '© 2026 MentraTech Software Solutions. All rights reserved.', installBtn: 'Install App', maxed: 'MAXED',
      needName: 'Please enter your name!',
      desc: {
        '2048': 'Merge numbers and reach the ultimate tile.', pacman: 'Classic arcade with a cyberpunk twist.',
        trex: 'Dodge cactus and pterodactyls in the desert.', bird: 'Tap to flap and avoid the pipes. Warning: Hard!',
        box: 'Stack the blocks as high as you can.', space: 'Survive the cosmic battle and destroy enemies.',
        tetris: 'Drop blocks, clear lines, and score high.', memory: 'Flip cards and find matching pairs quickly.',
        snake: "Eat apples, grow longer, and don't hit the walls!"
      },
      label: {
        '2048': 'Best Score (XP)', pacman: 'High Score (XP)', trex: 'Best Run (XP)', bird: 'Pipes Cleared (XP)', box: 'Highest Tower (XP)',
        space: 'Space Score (XP)', tetris: 'Tetris Score (XP)', memory: 'Best Memory (XP)', snake: 'Longest Snake (XP)'
      },
      installTitle: 'Install MentraSuite', gotIt: 'Got it',
      installIntro: 'Add the app to your device for a full-screen, offline-ready experience.',
      steps: {
        ios: ["Tap the Share button in Safari's toolbar.", 'Scroll down and choose “Add to Home Screen”.', 'Tap “Add” — done!'],
        android: ['Open the browser menu (⋮).', 'Tap “Install app” or “Add to Home screen”.', 'Confirm — the app appears on your home screen.'],
        desktop: ['Look for the install icon (⊕) at the right end of the address bar in Chrome or Edge.', 'Click “Install”.', 'On Safari for Mac: File → Add to Dock.']
      },
      noteIosOther: 'On iPhone/iPad, installing works only from Safari.',
      noteInsecure: 'Installing requires the site to be opened over HTTPS.',
      installed: 'MentraSuite installed successfully!', offline: "You're offline — your games still work.", online: 'Back online.',
      updateReady: 'A new version is ready.', refresh: 'Refresh'
    },
    ar: {
      dir: 'rtl', switchBtn: 'English', logo: 'مينترا سويت', welcomeTitle: 'مرحباً بك في المنصة!', welcomeSub: 'أنشئ ملفك الشخصي الموحد للألعاب',
      nameLabel: 'اسم اللاعب', namePh: 'مثال: CyberNinja', avatarLabel: 'اختر شخصيتك (الأفاتار)', startBtn: 'دخول صالة الألعاب', cancelBtn: 'إلغاء',
      hello: 'مرحباً بعودتك،', editProfile: 'تعديل الملف', totalXpLabel: 'إجمالي النقاط (XP)', currentRankLabel: 'التصنيف الحالي', nextRankLabel: 'التصنيف القادم',
      gamesTitle: 'مجموعة ألعابك', playBtn: 'العب', companyBtn: 'زيارة مينترا تك',
      copyright: 'جميع الحقوق محفوظة © 2026 لـ MentraTech Software Solutions.', installBtn: 'تثبيت التطبيق', maxed: 'الحد الأقصى',
      needName: 'الرجاء إدخال اسمك!',
      desc: {
        '2048': 'ادمج الأرقام للوصول إلى المربع النهائي.', pacman: 'لعبة الأركيد الكلاسيكية بلمسة سايبر بانك.',
        trex: 'تفادى الصبار والديناصورات الطائرة في الصحراء.', bird: 'اقفز وتفادى الأنابيب. تحذير: لعبة صعبة!',
        box: 'رص المكعبات وبناء أعلى برج ممكن.', space: 'ابق على قيد الحياة في المعركة الفضائية ودمر الأعداء.',
        tetris: 'قم بترتيب المكعبات ومسح الخطوط للحصول على النقاط.', memory: 'اقلب البطاقات واعثر على الأزواج المتطابقة بسرعة.',
        snake: 'كُل التفاح، ازدد طولاً، ولا تصطدم بالجدران!'
      },
      label: {
        '2048': 'أفضل نتيجة (XP)', pacman: 'أعلى نتيجة (XP)', trex: 'أفضل جولة (XP)', bird: 'أعلى الأنابيب (XP)', box: 'أعلى برج (XP)',
        space: 'نقاط الفضاء (XP)', tetris: 'نقاط تيتريس (XP)', memory: 'أفضل ذاكرة (XP)', snake: 'أطول ثعبان (XP)'
      },
      installTitle: 'تثبيت مينترا سويت', gotIt: 'تمام',
      installIntro: 'أضف التطبيق إلى جهازك لتجربة بملء الشاشة وتعمل بدون إنترنت.',
      steps: {
        ios: ['اضغط على زر المشاركة (Share) في شريط Safari.', 'مرّر لأسفل واختر «إضافة إلى الشاشة الرئيسية».', 'اضغط «إضافة» — وانتهى!'],
        android: ['افتح قائمة المتصفح (⋮).', 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'أكّد وسيظهر التطبيق على شاشتك الرئيسية.'],
        desktop: ['ابحث عن أيقونة التثبيت (⊕) في نهاية شريط العنوان في Chrome أو Edge.', 'اضغط «تثبيت».', 'في Safari على ماك: ملف ← إضافة إلى Dock.']
      },
      noteIosOther: 'على الآيفون/الآيباد يعمل التثبيت من متصفح Safari فقط.',
      noteInsecure: 'التثبيت يتطلب فتح الموقع عبر HTTPS.',
      installed: 'تم تثبيت مينترا سويت بنجاح!', offline: 'أنت بدون إنترنت — ألعابك ما زالت تعمل.', online: 'عاد الاتصال.',
      updateReady: 'يوجد إصدار جديد.', refresh: 'تحديث'
    }
  };

  var currentLang = lsGet('MentraSuite_Lang', 'en');
  if (!T[currentLang]) currentLang = 'en';
  var totalXP = 0, haveScores = false, editing = false;
  var nf = new Intl.NumberFormat('en-US');

  /* ---------------- 5. Render game cards ---------------- */
  var grid = $('gamesGrid');
  GAMES.forEach(function (g, i) {
    var a = document.createElement('article');
    a.className = 'game-card';
    a.style.cssText = '--i:' + i + ';--c1:' + g.c1 + ';--c2:' + g.c2 + ';--accent:' + g.accent + ';--accent-bg:' + g.accentBg +
                      ';--accent-text:' + g.accentText + ';--score:' + g.score;
    a.innerHTML =
      '<div class="cover">' +
        '<img class="cover-img" src="' + g.img + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' +
        '<h3 class="cover-title" style="' + g.title + '">' + g.l1 + '<br>' + g.l2 + '</h3>' +
      '</div>' +
      '<div class="card-body">' +
        '<div><h4>' + g.name + '</h4><p class="card-desc" data-desc="' + g.key + '"></p></div>' +
        '<div class="card-foot">' +
          '<div><p class="score-label" data-label="' + g.key + '"></p><p class="score-val" id="score-' + g.key + '">0</p></div>' +
          '<a class="play" href="./' + g.folder + '/index.html"><span class="play-text"></span>' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg></a>' +
        '</div>' +
      '</div>';
    var img = a.querySelector('.cover-img');
    img.addEventListener('error', function () { img.style.display = 'none'; });   // offline → gradient fallback
    grid.appendChild(a);
  });

  /* ---------------- 6. Language ---------------- */
  function setText(id, v) { var el = $(id); if (el) el.textContent = v; }

  function applyLanguage(lang) {
    var t = T[lang];
    htmlEl.lang = lang; htmlEl.dir = t.dir;
    setText('langSwitcherBtn', t.switchBtn);
    setText('t-logo', t.logo); setText('t-welcomeTitle', t.welcomeTitle); setText('t-welcomeSub', t.welcomeSub);
    setText('t-nameLabel', t.nameLabel); setText('t-avatarLabel', t.avatarLabel); setText('t-startBtn', t.startBtn);
    setText('t-cancelBtn', t.cancelBtn); setText('t-hello', t.hello); setText('t-editProfile', t.editProfile);
    setText('t-totalXpLabel', t.totalXpLabel); setText('t-currentRankLabel', t.currentRankLabel); setText('t-nextRankLabel', t.nextRankLabel);
    setText('t-gamesTitle', t.gamesTitle); setText('t-companyBtn', t.companyBtn); setText('t-copyright', t.copyright);
    setText('t-installBtn', t.installBtn); setText('t-installTitle', t.installTitle); setText('t-installIntro', t.installIntro);
    setText('t-gotIt', t.gotIt);
    $('playerName').placeholder = t.namePh;
    $('installAppBtn').setAttribute('aria-label', t.installBtn);

    document.querySelectorAll('[data-desc]').forEach(function (el) { el.textContent = t.desc[el.getAttribute('data-desc')]; });
    document.querySelectorAll('[data-label]').forEach(function (el) { el.textContent = t.label[el.getAttribute('data-label')]; });
    document.querySelectorAll('.play-text').forEach(function (el) { el.textContent = t.playBtn; });

    renderRank();
    if (!$('installModal').classList.contains('hidden')) renderInstallHelp();
  }
  function toggleLanguage() {
    currentLang = currentLang === 'en' ? 'ar' : 'en';
    lsSet('MentraSuite_Lang', currentLang);
    applyLanguage(currentLang);
  }

  /* ---------------- 7. Rank ---------------- */
  function renderRank() {
    var t = T[currentLang], idx = 0;
    for (var i = 0; i < RANKS.length; i++) if (totalXP >= RANKS[i].min) idx = i;
    var cur = RANKS[idx], next = RANKS[idx + 1] || null;
    var pct = next ? ((totalXP - cur.min) / (next.min - cur.min)) * 100 : 100;
    pct = Math.max(0, Math.min(100, pct));

    setText('totalXpDisplay', nf.format(totalXP));
    setText('currentRankDisplay', currentLang === 'ar' ? cur.nameAr : cur.nameEn);
    setText('nextRankDisplay', next ? (currentLang === 'ar' ? next.nameAr : next.nameEn) : t.maxed);
    setText('motivationalQuote', currentLang === 'ar' ? cur.quoteAr : cur.quoteEn);
    setTimeout(function () {
      $('rankProgressBar').style.width = pct + '%';
      $('rankProgress').setAttribute('aria-valuenow', Math.round(pct));
    }, 300);
  }

  /* ---------------- 8. Avatars ---------------- */
  var avatars = ['😎', '🤖', '👻', '👽', '🐱‍👤', '🦁', '🦊', '🐼'];
  var selectedAvatar = '🤖';
  function selectAvatar(emoji) {
    selectedAvatar = emoji;
    document.querySelectorAll('.avatar-btn').forEach(function (b) { b.classList.toggle('selected', b.textContent === emoji); });
  }
  avatars.forEach(function (emoji) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'avatar-btn' + (emoji === selectedAvatar ? ' selected' : '');
    btn.textContent = emoji; btn.setAttribute('aria-label', emoji);
    btn.addEventListener('click', function () { selectAvatar(emoji); });
    $('avatarContainer').appendChild(btn);
  });

  /* ---------------- 9. IndexedDB ---------------- */
  var db = null, profile = null;

  function openDB() {
    try {
      var req = indexedDB.open('MentraSuite_DB', 2);
      req.onupgradeneeded = function (e) {
        var d = e.target.result;
        if (!d.objectStoreNames.contains('UserData')) d.createObjectStore('UserData', { keyPath: 'id' });
      };
      req.onsuccess = function (e) { db = e.target.result; checkUserProfile(); loadScores(); };
      req.onerror = req.onblocked = function () { checkUserProfile(); };
    } catch (e) { checkUserProfile(); }
  }
  function store(mode) { return db.transaction(['UserData'], mode).objectStore('UserData'); }

  function checkUserProfile() {
    if (!db) {                                        // IndexedDB unavailable → localStorage fallback
      try { profile = JSON.parse(lsGet('MentraSuite_Profile', 'null')); } catch (e) { profile = null; }
      return profile && profile.name ? showDashboard() : showOnboarding();
    }
    var r = store('readonly').get('profile');
    r.onsuccess = function () {
      profile = r.result && r.result.name ? r.result : null;
      profile ? showDashboard() : showOnboarding();
    };
    r.onerror = showOnboarding;
  }

  function saveProfile() {
    var name = $('playerName').value.trim();
    if (!name) { $('playerName').focus(); return alert(T[currentLang].needName); }
    profile = { id: 'profile', name: name, avatar: selectedAvatar };
    if (db) store('readwrite').put(profile); else lsSet('MentraSuite_Profile', JSON.stringify(profile));
    editing = false;
    showDashboard();
  }

  function loadScores() {
    if (!db) return;
    var left = GAMES.length, xp = 0;
    GAMES.forEach(function (g) {
      var r = store('readonly').get(g.db);
      r.onsuccess = function () {
        if (r.result) {
          var raw = parseInt(r.result.value, 10) || 0;
          setText('score-' + g.key, nf.format(raw));
          xp += raw * g.mult;
        } else { setText('score-' + g.key, '0'); }
        if (--left === 0) { totalXP = xp; haveScores = true; renderRank(); }
      };
      r.onerror = function () { if (--left === 0) { totalXP = xp; haveScores = true; renderRank(); } };
    });
  }
  // refresh when returning from a game (back button / bfcache / tab switch)
  window.addEventListener('pageshow', function (e) { if (e.persisted) loadScores(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') loadScores(); });

  /* ---------------- 10. View states ---------------- */
  var onboardingEl = $('onboardingSection'), dashboardEl = $('dashboardSection');
  function showOnboarding() {
    dashboardEl.classList.add('hidden');
    onboardingEl.classList.remove('hidden');
    $('cancelEditBtn').classList.toggle('hidden', !(editing && profile));
    if (editing && profile) { $('playerName').value = profile.name; selectAvatar(profile.avatar); }
  }
  function showDashboard() {
    onboardingEl.classList.add('hidden');
    setText('dashName', profile.name); setText('dashAvatar', profile.avatar);
    dashboardEl.classList.remove('hidden');
    renderRank();
  }
  function startEdit() { editing = true; showOnboarding(); }
  function cancelEdit() { editing = false; if (profile) showDashboard(); }

  /* ---------------- 11. Toast ---------------- */
  var toastTimer = null;
  function toast(msg, actionLabel, actionFn, sticky) {
    clearTimeout(toastTimer);
    setText('toastMsg', msg);
    var b = $('toastAction');
    if (actionLabel) { b.textContent = actionLabel; b.onclick = actionFn; b.classList.remove('hidden'); }
    else { b.classList.add('hidden'); b.onclick = null; }
    $('toast').classList.remove('hidden');
    if (!sticky) toastTimer = setTimeout(function () { $('toast').classList.add('hidden'); }, 3800);
  }

  /* ---------------- 12. PWA: install + service worker ---------------- */
  var deferredPrompt = null;
  var installBtn = $('installAppBtn');
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  function isStandalone() {
    return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: window-controls-overlay)').matches)) ||
           window.navigator.standalone === true;
  }
  function refreshInstallBtn() { installBtn.hidden = isStandalone(); }
  refreshInstallBtn();
  try { matchMedia('(display-mode: standalone)').addEventListener('change', refreshInstallBtn); } catch (e) {}

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.classList.add('ready');
    refreshInstallBtn();
  });

  installBtn.addEventListener('click', function () {
    if (deferredPrompt) {
      var p = deferredPrompt; deferredPrompt = null;
      p.prompt();
      p.userChoice.then(function (c) { if (c.outcome !== 'accepted') installBtn.classList.remove('ready'); });
    } else {
      openInstallHelp();            // iOS, Firefox, Safari… or the prompt isn't available yet
    }
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null; installBtn.hidden = true;
    toast(T[currentLang].installed);
  });

  function renderInstallHelp() {
    var t = T[currentLang];
    var kind = isIOS ? 'ios' : (isAndroid ? 'android' : 'desktop');
    var ol = $('installSteps'); ol.innerHTML = '';
    t.steps[kind].forEach(function (s) { var li = document.createElement('li'); li.textContent = s; ol.appendChild(li); });
    var note = '';
    if (isIOS && !/Safari/.test(ua)) note = t.noteIosOther;
    else if (isIOS && /CriOS|FxiOS|EdgiOS/.test(ua)) note = t.noteIosOther;
    else if (!window.isSecureContext) note = t.noteInsecure;
    setText('installNote', note);
  }
  function openInstallHelp() { renderInstallHelp(); $('installModal').classList.remove('hidden'); $('installCloseBtn').focus(); }
  function closeInstallHelp() { $('installModal').classList.add('hidden'); }
  $('installCloseBtn').addEventListener('click', closeInstallHelp);
  $('installModal').addEventListener('click', function (e) { if (e.target === this) closeInstallHelp(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeInstallHelp(); });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    var refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshing) return; refreshing = true; location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        function promptUpdate(worker) {
          toast(T[currentLang].updateReady, T[currentLang].refresh, function () { worker.postMessage({ type: 'SKIP_WAITING' }); }, true);
        }
        if (reg.waiting && navigator.serviceWorker.controller) promptUpdate(reg.waiting);
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(nw);
          });
        });
        // look for updates whenever the app comes back to the foreground
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') reg.update().catch(function () {}); });
      }).catch(function (err) { console.warn('Service worker registration failed:', err); });
    });
  }

  window.addEventListener('offline', function () { toast(T[currentLang].offline); });
  window.addEventListener('online',  function () { toast(T[currentLang].online); });

  /* ---------------- 13. Wire up & start ---------------- */
  $('themeToggleBtn').addEventListener('click', toggleTheme);
  $('langSwitcherBtn').addEventListener('click', toggleLanguage);
  $('saveProfileBtn').addEventListener('click', saveProfile);
  $('cancelEditBtn').addEventListener('click', cancelEdit);
  $('editProfileBtn').addEventListener('click', startEdit);
  $('playerName').addEventListener('keydown', function (e) { if (e.key === 'Enter') saveProfile(); });

  applyLanguage(currentLang);
  openDB();

  // keep inline-handler names available for any old links/bookmarks
  window.toggleTheme = toggleTheme; window.toggleLanguage = toggleLanguage; window.saveProfile = saveProfile;
})();
