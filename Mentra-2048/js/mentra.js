/* =========================================================
   MentraSuite integration: theme, language, profile, best score
   (same storage keys / IndexedDB schema as the Hub)
   ========================================================= */

/* ---------- 1. Theme (synced with Hub) ---------- */
var htmlEl = document.documentElement;
var currentTheme = 'dark';
try { currentTheme = localStorage.getItem('MentraSuite_Theme') || 'dark'; } catch (e) {}

function applyTheme(theme) {
  htmlEl.classList.toggle('dark', theme === 'dark');
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1020' : '#eef1f8');
}

function toggleTheme() {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('MentraSuite_Theme', currentTheme); } catch (e) {}
  applyTheme(currentTheme);
}
applyTheme(currentTheme);

/* ---------- 2. Language (synced with Hub) ---------- */
var translations = {
  en: {
    switchBtn: "عربي", dir: "ltr", backBtn: "Hub", hero: "Mentra Hero",
    score: "Score", best: "Best", undo: "Undo",
    intro: "Join the numbers and get to the <strong>2048 tile!</strong>",
    newGame: "New Game", keepPlaying: "Keep going", tryAgain: "Try again",
    win: "You win!", over: "Game over!",
    modalTitle: "2048 ARCADE", modalSub: "Create profile to save scores",
    modalNameText: "Player Name:", modalAvatarText: "Choose Avatar:", modalStart: "START PLAYING 🚀",
    needName: "Please enter your name!",
    hintKb: "Use <kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>Z</kbd> undo · <kbd>R</kbd> restart",
    hintTouch: "Swipe on the board to move the tiles"
  },
  ar: {
    switchBtn: "EN", dir: "rtl", backBtn: "الرئيسية", hero: "بطل مينترا",
    score: "النتيجة", best: "الأفضل", undo: "تراجع",
    intro: "اجمع الأرقام للوصول إلى المربع <strong>2048!</strong>",
    newGame: "لعبة جديدة", keepPlaying: "استمر", tryAgain: "حاول مجدداً",
    win: "لقد فزت!", over: "انتهت اللعبة!",
    modalTitle: "صالة 2048", modalSub: "أنشئ حساب لحفظ نتيجتك",
    modalNameText: "اسم اللاعب:", modalAvatarText: "اختر الأفاتار:", modalStart: "ابدأ اللعب 🚀",
    needName: "الرجاء إدخال اسمك!",
    hintKb: "استخدم <kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> أو <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>Z</kbd> تراجع · <kbd>R</kbd> إعادة",
    hintTouch: "اسحب فوق اللوحة لتحريك المربعات"
  }
};

var currentLang = 'en';
try { currentLang = localStorage.getItem("MentraSuite_Lang") || "en"; } catch (e) {}
if (!translations[currentLang]) currentLang = 'en';

function $(id) { return document.getElementById(id); }

function applyLanguage(lang) {
  var t = translations[lang];
  htmlEl.lang = lang; htmlEl.dir = t.dir;

  $("langSwitcherBtn").textContent = t.switchBtn;
  $("t-backBtn").textContent = t.backBtn;
  $("t-hero").textContent = t.hero;
  $("t-scoreLabel").textContent = t.score;
  $("t-bestLabel").textContent = t.best;
  $("t-undo").textContent = t.undo;
  $("gameIntroText").innerHTML = t.intro;
  $("newGameBtn").textContent = t.newGame;
  $("keepPlayingBtn").textContent = t.keepPlaying;
  $("tryAgainBtn").textContent = t.tryAgain;
  $("undoBtn").setAttribute("aria-label", t.undo);

  $("modalTitle").textContent = t.modalTitle;
  $("modalSub").textContent = t.modalSub;
  $("modalNameText").textContent = t.modalNameText;
  $("modalAvatarText").textContent = t.modalAvatarText;
  $("modalStartBtn").textContent = t.modalStart;

  $("hintText").innerHTML =
    '<span class="kbd-text">' + t.hintKb + '</span><span class="touch-text">' + t.hintTouch + '</span>';

  // translate an overlay that is currently showing
  var p = document.querySelector(".game-message p");
  var msg = document.querySelector(".game-message");
  if (p && msg) {
    if (msg.classList.contains("game-won")) p.textContent = t.win;
    else if (msg.classList.contains("game-over")) p.textContent = t.over;
  }
}

function toggleLanguage() {
  currentLang = currentLang === "en" ? "ar" : "en";
  try { localStorage.setItem("MentraSuite_Lang", currentLang); } catch (e) {}
  applyLanguage(currentLang);
}
applyLanguage(currentLang);

/* localize the win / lose message and add haptic feedback — hooks into the original actuator */
(function () {
  var A = window.HTMLActuator && HTMLActuator.prototype;
  if (!A) return;

  A.message = function (won) {
    var t = translations[currentLang];
    this.messageContainer.classList.add(won ? "game-won" : "game-over");
    this.messageContainer.getElementsByTagName("p")[0].textContent = won ? t.win : t.over;
  };

  var origScore = A.updateScore;
  A.updateScore = function (score) {
    var before = this.score;
    origScore.call(this, score);
    if (score > before && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) { try { navigator.vibrate(8); } catch (e) {} }
  };

  var origBest = A.updateBestScore;
  A.updateBestScore = function (best) {
    origBest.call(this, best);
    var n = parseInt(best, 10);
    if (!isNaN(n) && n > 0) saveBestScoreToDB(n);
  };
})();

/* ---------- 3. Avatars (match Hub) ---------- */
var avatars = ['😎', '🤖', '👻', '👽', '🐱‍👤', '🦁', '🦊', '🐼'];
var selectedAvatar = '🤖';
(function buildAvatars() {
  var box = $('avatarContainer');
  avatars.forEach(function (emoji) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'avatar-btn' + (emoji === selectedAvatar ? ' selected' : '');
    btn.textContent = emoji;
    btn.setAttribute('aria-label', emoji);
    btn.onclick = function () {
      document.querySelectorAll('.avatar-btn').forEach(function (b) { b.classList.remove('selected'); });
      btn.classList.add('selected');
      selectedAvatar = emoji;
    };
    box.appendChild(btn);
  });
})();

/* ---------- 4. IndexedDB profile (same DB as Hub) ---------- */
var dbName = "MentraSuite_DB";
var storeName = "UserData";
var db = null;

function openProfileModal() {
  $('onboardingModal').classList.remove('hidden');
  setTimeout(function () { try { $('playerName').focus(); } catch (e) {} }, 60);
}

try {
  var request = indexedDB.open(dbName, 2);
  request.onupgradeneeded = function (event) {
    var d = event.target.result;
    if (!d.objectStoreNames.contains(storeName)) d.createObjectStore(storeName, { keyPath: "id" });
  };
  request.onsuccess = function (event) { db = event.target.result; checkUserProfile(); };
  request.onerror = function () { checkUserProfile(); };
} catch (e) { checkUserProfile(); }

function checkUserProfile() {
  if (!db) {                                   // IndexedDB blocked (private mode…) → fall back to localStorage
    try {
      var saved = JSON.parse(localStorage.getItem('MentraSuite_Profile') || 'null');
      if (saved && saved.name) return showProfile(saved.name, saved.avatar);
    } catch (e) {}
    return openProfileModal();
  }
  var req = db.transaction([storeName], "readonly").objectStore(storeName).get("profile");
  req.onsuccess = function () {
    if (req.result && req.result.name) {
      showProfile(req.result.name, req.result.avatar);
      syncScoreFromDB();
    } else {
      openProfileModal();
    }
  };
  req.onerror = openProfileModal;
}

function saveProfileData() {
  var name = $('playerName').value.trim();
  if (!name) { $('playerName').focus(); return alert(translations[currentLang].needName); }

  if (db) {
    db.transaction([storeName], "readwrite").objectStore(storeName).put({ id: "profile", name: name, avatar: selectedAvatar });
  } else {
    try { localStorage.setItem('MentraSuite_Profile', JSON.stringify({ name: name, avatar: selectedAvatar })); } catch (e) {}
  }
  $('onboardingModal').classList.add('hidden');
  showProfile(name, selectedAvatar);
}

$('playerName').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') saveProfileData();
});

function showProfile(name, avatar) {
  $('displayName').textContent = name;
  $('displayAvatar').textContent = avatar;
  $('userProfileBadge').classList.remove('hidden');
}

/* ---------- 5. Best-score syncing ---------- */
function saveBestScoreToDB(score) {
  if (!db) return;
  try { db.transaction([storeName], "readwrite").objectStore(storeName).put({ id: "best_score", value: score }); } catch (e) {}
}

function syncScoreFromDB() {
  if (!db) return;
  var req = db.transaction([storeName], "readonly").objectStore(storeName).get("best_score");
  req.onsuccess = function () {
    if (!req.result) return;
    var dbBest = req.result.value;
    var local = 0;
    try { local = parseInt(localStorage.getItem("bestScore"), 10) || 0; } catch (e) {}
    if (dbBest > local) {
      try { localStorage.setItem("bestScore", dbBest); } catch (e) {}
      var el = document.querySelector('.best-container');
      if (el) el.textContent = dbBest;
    }
  };
}
