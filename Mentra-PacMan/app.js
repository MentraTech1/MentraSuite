document.addEventListener('DOMContentLoaded', () => {

    /* =========================================================
       1. التوطين واللغات والثيمات (مستقرة بالكامل)
    ========================================================= */
    const htmlEl = document.documentElement;
    const themeBtn = document.getElementById('themeToggle');
    const langBtn = document.getElementById('langToggle');

    let currentTheme = localStorage.getItem('MentraSuite_Theme') || 'dark';
    let currentLang = localStorage.getItem("MentraSuite_Lang") || "en";

    function applyTheme(theme) {
        if (theme === 'dark') {
            htmlEl.classList.add('dark');
            themeBtn.innerText = '☀️';
        } else {
            htmlEl.classList.remove('dark');
            themeBtn.innerText = '🌙';
        }
    }

    function toggleTheme() {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('MentraSuite_Theme', currentTheme);
        applyTheme(currentTheme);
    }
    
    const translations = {
        en: { dir: "ltr", langBtn: "عربي", back: "Hub", high: "BEST:", cur: "SCORE" },
        ar: { dir: "rtl", langBtn: "EN", back: "الرئيسية", high: "الأفضل:", cur: "النتيجة" }
    };

    function applyLanguage(lang) {
        const t = translations[lang];
        htmlEl.lang = lang; htmlEl.dir = t.dir;
        langBtn.innerText = t.langBtn;
        document.getElementById('t-backBtn').innerText = t.back;
        document.getElementById('t-highScore').innerText = t.high;
        document.getElementById('t-currentScore').innerText = t.cur;
    }

    function toggleLanguage() {
        currentLang = currentLang === "en" ? "ar" : "en";
        localStorage.setItem("MentraSuite_Lang", currentLang);
        applyLanguage(currentLang);
    }

    themeBtn.addEventListener('click', toggleTheme);
    langBtn.addEventListener('click', toggleLanguage);
    applyTheme(currentTheme);
    applyLanguage(currentLang);

    /* =========================================================
       2. قاعدة البيانات IndexedDB (الحفاظ على البروفايل والسكور)
    ========================================================= */
    let db;
    let playerName = "Player";
    let playerAvatar = "🤖";
    let bestScore = 0;

    const request = indexedDB.open("MentraSuite_DB", 2);

    request.onsuccess = function(event) {
        db = event.target.result;
        checkProfile();
    };

    function checkProfile() {
        const transaction = db.transaction(["UserData"], "readonly");
        const store = transaction.objectStore("UserData");
        
        const profileReq = store.get("profile");
        profileReq.onsuccess = function() {
            if (profileReq.result) {
                playerName = profileReq.result.name;
                playerAvatar = profileReq.result.avatar;
                
                const scoreReq = store.get("pacman_best_score");
                scoreReq.onsuccess = function() {
                    if(scoreReq.result) bestScore = scoreReq.result.value;
                    updatePlayerUI();
                    startGameLogic(); 
                };
            } else {
                document.getElementById('startModal').classList.remove('hidden');
                document.getElementById('startModal').classList.add('flex');
                setupRegistration();
            }
        };
    }

    function updatePlayerUI() {
        document.getElementById('displayName').innerText = playerName;
        document.getElementById('displayAvatar').innerText = playerAvatar;
        document.getElementById('highScore').innerText = bestScore;
        document.getElementById('playerInfoBar').classList.remove('hidden');
    }

    function saveBestScore(newScore) {
        if(newScore > bestScore) {
            bestScore = newScore;
            document.getElementById('highScore').innerText = bestScore;
            const tx = db.transaction(["UserData"], "readwrite");
            tx.objectStore("UserData").put({ id: "pacman_best_score", value: bestScore });
        }
    }

    function setupRegistration() {
        let selected = "🤖";
        document.querySelectorAll('.avatar-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.avatar-btn').forEach(b => b.classList.remove('ring-4', 'ring-yellow-400'));
                btn.classList.add('ring-4', 'ring-yellow-400');
                selected = btn.dataset.avatar;
            }
        });

        document.getElementById('startGameBtn').onclick = () => {
            const name = document.getElementById('playerNameInput').value.trim();
            if(!name) return alert("Enter Name!");
            const tx = db.transaction(["UserData"], "readwrite");
            tx.objectStore("UserData").put({ id: "profile", name: name, avatar: selected });
            
            playerName = name; playerAvatar = selected;
            document.getElementById('startModal').classList.add('hidden');
            updatePlayerUI();
            startGameLogic();
        };
    }

    /* =========================================================
       3. محرك اللعبة المطور (الحل الحاسم والنهائي لجمود الحركة واختفاء الأشباح)
    ========================================================= */
    let ghostTimerIds = [];

    // حقن نظام CSS سحري فائق القوة لمنع التشوهات أثناء الـ Zoom وتغيير حجم الشاشة
    const styleFix = document.createElement('style');
    styleFix.innerHTML = `
        /* --- [ تعديل جوهري: حماية المتاهة من التشويه أثناء الـ Zoom ] --- */
        .grid { 
            display: grid !important;
            grid-template-columns: repeat(28, 1fr) !important;
            grid-template-rows: repeat(28, 1fr) !important;
            width: 100% !important;
            max-width: min(95vw, 62vh) !important; /* يمنع اللعبة من تخطي الشاشة أو الدخول في الكارت العلوي */
            aspect-ratio: 1 / 1 !important; /* يحافظ على أبعاد المتاهة مربعة تماماً 1:1 في كل الظروف */
            margin: 15px auto !important; /* يوسط اللعبة بشكل مثالي */
            direction: ltr !important; 
            position: relative; 
            background-color: #000 !important; 
            box-sizing: border-box !important;
            border: 4px solid #1e40af !important; /* إطار أزرق أنيق لحماية حدود اللعبة */
            border-radius: 12px !important;
            overflow: hidden !important; /* يمنع أي خروج برمجى للعناصر */
        }
        
        /* ضبط جدران وممرات اللعبة لتتناسب ديناميكياً بدون تمدد غريب */
        .grid div { 
            width: 100%;
            height: 100%;
            box-sizing: border-box;
            position: relative; 
            transition: background-color 0.12s linear, transform 0.12s linear !important; 
        }
        /* ------------------------------------------------------------- */
        
        /* فرض ظهور باكمان صلب وبارز فوق الممرات */
        .grid div.pac-man {
            background-color: #FFD700 !important; 
            background-image: none !important;
            border-radius: 50% !important;
            box-shadow: 0 0 14px #FFD700, inset 0 0 4px #000 !important;
            opacity: 1 !important;
            visibility: visible !important;
            z-index: 999 !important;
            transform: scale(1.15) !important;
        }

        /* منع اختفاء الأشباح: فرض ألوان نيون صلبة ومجسمة مع إنهاء الشفافية */
        .grid div.ghost {
            border-radius: 50% 50% 0 0 !important;
            opacity: 1 !important;
            visibility: visible !important;
            z-index: 990 !important;
            transform: scale(1.1) !important;
            background-image: none !important;
        }
        
        /* تلوين كل شبح بلونه الكلاسيكي الصريح لمنع تأثره بالخلفيات */
        .grid div.blinky { background-color: #FF0000 !important; box-shadow: 0 0 12px #FF0000 !important; }
        .grid div.pinky  { background-color: #FFB8FF !important; box-shadow: 0 0 12px #FFB8FF !important; }
        .grid div.inky   { background-color: #00FFFF !important; box-shadow: 0 0 12px #00FFFF !important; }
        .grid div.clyde  { background-color: #FFB852 !important; box-shadow: 0 0 12px #FFB852 !important; }
        
        /* وضع الخوف للأشباح (أزرق نيون) */
        .grid div.scared-ghost {
            background-color: #3d00ff !important;
            box-shadow: 0 0 14px #3d00ff, inset 0 0 4px #fff !important;
        }

        /* إخفاء الجوائز المأكولة بشكل صحيح وسلس مع بقاء ممرات الـ Grid ثابتة */
        .eaten-dot {
            background: transparent !important;
            background-image: none !important;
        }
        .eaten-dot::before, .eaten-dot::after {
            display: none !important;
        }
    `;
    document.head.appendChild(styleFix);

    function startGameLogic() {
        ghostTimerIds.forEach(id => clearInterval(id));
        ghostTimerIds = [];
        
        const grid = document.querySelector('.grid');
        if (grid) grid.innerHTML = ''; 

        const scoreDisplay = document.getElementById('score');
        const width = 28;
        let score = 0;
        let isGameOver = false;
        scoreDisplay.innerHTML = score; 
        let squares = [];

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

        function createBoard() {
            for (let i = 0; i < layout.length; i++) {
                const square = document.createElement('div');
                grid.appendChild(square);
                squares.push(square);
                if (layout[i] === 0) square.classList.add('pac-dot');
                else if (layout[i] === 1) square.classList.add('wall');
                else if (layout[i] === 2) square.classList.add('ghost-lair');
                else if (layout[i] === 3) square.classList.add('power-pellet');
            }
        }
        createBoard();

        let pacmanCurrentIndex = 490;
        squares[pacmanCurrentIndex].classList.add('pac-man');
        
        let direction = 1;

        function movePacman() {
            if (isGameOver) return;
            
            squares[pacmanCurrentIndex].classList.remove('pac-man');
            squares[pacmanCurrentIndex].style.transform = 'none';
            
            let nextIndex = pacmanCurrentIndex;
            if (direction === 1 && !squares[pacmanCurrentIndex + 1].classList.contains('wall') && !squares[pacmanCurrentIndex + 1].classList.contains('ghost-lair')) nextIndex += 1;
            else if (direction === -1 && !squares[pacmanCurrentIndex - 1].classList.contains('wall') && !squares[pacmanCurrentIndex - 1].classList.contains('ghost-lair')) nextIndex -= 1;
            else if (direction === -width && !squares[pacmanCurrentIndex - width].classList.contains('wall') && !squares[pacmanCurrentIndex - width].classList.contains('ghost-lair')) nextIndex -= width;
            else if (direction === width && !squares[pacmanCurrentIndex + width].classList.contains('wall') && !squares[pacmanCurrentIndex + width].classList.contains('ghost-lair')) nextIndex += width;

            pacmanCurrentIndex = nextIndex;

            if (pacmanCurrentIndex === 364) pacmanCurrentIndex = 391;
            else if (pacmanCurrentIndex === 391) pacmanCurrentIndex = 364;

            squares[pacmanCurrentIndex].classList.add('pac-man');
            
            // تدوير انسيابي ومجسم متناسق مع النقلة
            if (direction === 1) squares[pacmanCurrentIndex].style.transform = 'scale(1.15) rotate(0deg)';
            else if (direction === -1) squares[pacmanCurrentIndex].style.transform = 'scale(1.15) rotate(180deg)';
            else if (direction === -width) squares[pacmanCurrentIndex].style.transform = 'scale(1.15) rotate(270deg)';
            else if (direction === width) squares[pacmanCurrentIndex].style.transform = 'scale(1.15) rotate(90deg)';

            pacDotEaten(); 
            powerPelletEaten(); 
            checkForGameOver(); 
            checkForWin();
        }

        function handleInput(dir) {
            if (!isGameOver) { 
                direction = dir; 
                movePacman(); 
            }
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === "ArrowLeft" || e.key === "a") handleInput(-1);
            else if (e.key === "ArrowRight" || e.key === "d") handleInput(1);
            else if (e.key === "ArrowUp" || e.key === "w") handleInput(-width);
            else if (e.key === "ArrowDown" || e.key === "s") handleInput(width);
        });

        const mobileControls = { 'btn-up': -width, 'btn-down': width, 'btn-left': -1, 'btn-right': 1 };
        for (const [id, dir] of Object.entries(mobileControls)) {
            const btn = document.getElementById(id);
            if(btn) {
                btn.addEventListener('touchstart', (e) => { e.preventDefault(); handleInput(dir); }, {passive: false});
                btn.addEventListener('mousedown', (e) => { handleInput(dir); });
            }
        }

        function pacDotEaten() {
            if (squares[pacmanCurrentIndex].classList.contains('pac-dot') && !squares[pacmanCurrentIndex].classList.contains('eaten-dot')) {
                score += 10; 
                scoreDisplay.innerHTML = score;
                squares[pacmanCurrentIndex].classList.add('eaten-dot');
            }
        }

        function powerPelletEaten() {
            if (squares[pacmanCurrentIndex].classList.contains('power-pellet') && !squares[pacmanCurrentIndex].classList.contains('eaten-dot')) {
                score += 50; 
                scoreDisplay.innerHTML = score;
                squares[pacmanCurrentIndex].classList.add('eaten-dot');
                ghosts.forEach(ghost => ghost.isScared = true);
                setTimeout(() => ghosts.forEach(ghost => ghost.isScared = false), 8000);
            }
        }

        /* =========================================================
           4. نظام حركة الأشباح الانسيابي فائق الظهور
        ========================================================= */
        class Ghost {
            constructor(className, startIndex, speed) {
                this.className = className; this.startIndex = startIndex; this.speed = speed;
                this.currentIndex = startIndex; this.isScared = false; this.timerId = NaN;
            }
        }

        const ghosts = [
            new Ghost('blinky', 348, 220), new Ghost('pinky', 376, 260),
            new Ghost('inky', 351, 180), new Ghost('clyde', 379, 320)
        ];

        ghosts.forEach(ghost => {
            squares[ghost.currentIndex].classList.add(ghost.className, 'ghost');
            moveGhost(ghost);
        });

        function moveGhost(ghost) {
            const directions = [-1, +1, width, -width];
            let ghostDirection = directions[Math.floor(Math.random() * directions.length)];
            
            ghost.timerId = setInterval(function() {
                squares[ghost.currentIndex].classList.remove(ghost.className, 'ghost', 'scared-ghost');
                
                if (!squares[ghost.currentIndex + ghostDirection].classList.contains('wall') && !squares[ghost.currentIndex + ghostDirection].classList.contains('ghost')) {
                    ghost.currentIndex += ghostDirection;
                } else {
                    ghostDirection = directions[Math.floor(Math.random() * directions.length)];
                }
                
                squares[ghost.currentIndex].classList.add(ghost.className, 'ghost');
                if (ghost.isScared) squares[ghost.currentIndex].classList.add('scared-ghost');
                
                if (ghost.isScared && squares[ghost.currentIndex].classList.contains('pac-man')) {
                    squares[ghost.currentIndex].classList.remove(ghost.className, 'ghost', 'scared-ghost');
                    ghost.currentIndex = ghost.startIndex; 
                    score += 100;
                    scoreDisplay.innerHTML = score; 
                    squares[ghost.currentIndex].classList.add(ghost.className, 'ghost');
                }
                checkForGameOver();
            }, ghost.speed);
            ghostTimerIds.push(ghost.timerId);
        }

        function checkForGameOver() {
            if (squares[pacmanCurrentIndex].classList.contains('ghost') && !squares[pacmanCurrentIndex].classList.contains('scared-ghost')) {
                isGameOver = true; 
                ghosts.forEach(ghost => clearInterval(ghost.timerId));
                saveBestScore(score);
                document.getElementById('finalScore').innerText = score;
                document.getElementById('gameOverModal').classList.remove('hidden');
                document.getElementById('gameOverModal').classList.add('flex');
            }
        }

        function checkForWin() {
            const remainingDots = squares.filter(s => (s.classList.contains('pac-dot') || s.classList.contains('power-pellet')) && !s.classList.contains('eaten-dot')).length;
            if (remainingDots === 0) {
                isGameOver = true; 
                ghosts.forEach(ghost => clearInterval(ghost.timerId));
                saveBestScore(score);
                document.getElementById('gameResultTitle').innerText = "YOU WIN!";
                document.getElementById('finalScore').innerText = score;
                document.getElementById('gameOverModal').classList.remove('hidden');
                document.getElementById('gameOverModal').classList.add('flex');
            }
        }
    }
});