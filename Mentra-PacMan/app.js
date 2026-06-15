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
            if(themeBtn) themeBtn.innerText = '☀️';
        } else {
            htmlEl.classList.remove('dark');
            if(themeBtn) themeBtn.innerText = '🌙';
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
        if(langBtn) langBtn.innerText = t.langBtn;
        
        const backBtn = document.getElementById('t-backBtn');
        const highSc = document.getElementById('t-highScore');
        const curSc = document.getElementById('t-currentScore');
        
        if(backBtn) backBtn.innerText = t.back;
        if(highSc) highSc.innerText = t.high;
        if(curSc) curSc.innerText = t.cur;
    }

    function toggleLanguage() {
        currentLang = currentLang === "en" ? "ar" : "en";
        localStorage.setItem("MentraSuite_Lang", currentLang);
        applyLanguage(currentLang);
    }

    if(themeBtn) themeBtn.addEventListener('click', toggleTheme);
    if(langBtn) langBtn.addEventListener('click', toggleLanguage);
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
        if (!db.objectStoreNames.contains("UserData")) {
            // كإجراء احتياطي لو المتجر مش موجود
            document.getElementById('startModal').classList.remove('hidden');
            document.getElementById('startModal').classList.add('flex');
            setupRegistration();
            return;
        }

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
        document.getElementById('playerInfoBar').classList.add('flex');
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
            if(!name) return alert(currentLang === 'ar' ? "أدخل اسمك أولاً!" : "Enter Name!");
            const tx = db.transaction(["UserData"], "readwrite");
            tx.objectStore("UserData").put({ id: "profile", name: name, avatar: selected });
            
            playerName = name; playerAvatar = selected;
            document.getElementById('startModal').classList.add('hidden');
            document.getElementById('startModal').classList.remove('flex');
            updatePlayerUI();
            startGameLogic();
        };
    }

    /* =========================================================
       3. محرك اللعبة المطور (سريع جداً وخفيف على الموبايل)
    ========================================================= */
    let ghostTimerIds = [];

    // حقن CSS حماية المتاهة
    const styleFix = document.createElement('style');
    styleFix.innerHTML = `
        .grid { 
            display: grid !important;
            grid-template-columns: repeat(28, 1fr) !important;
            grid-template-rows: repeat(28, 1fr) !important;
            width: 100% !important;
            max-width: min(95vw, 62vh) !important;
            aspect-ratio: 1 / 1 !important;
            margin: 15px auto !important;
            direction: ltr !important; 
            position: relative; 
            background-color: #000 !important; 
            box-sizing: border-box !important;
            border: 4px solid #1e40af !important;
            border-radius: 12px !important;
            overflow: hidden !important; 
            contain: strict !important; /* قفل الـ Layout لتسريع الريندر */
        }
        
        .grid div { 
            width: 100%; height: 100%; box-sizing: border-box; position: relative; 
        }
        
        .grid div.pac-man {
            background-color: #FFD700 !important; 
            border-radius: 50% !important;
            box-shadow: 0 0 14px #FFD700, inset 0 0 4px #000 !important;
            z-index: 999 !important;
            transform: scale(1.15) translateZ(0) !important; /* استخدام كارت الشاشة */
            will-change: transform;
        }

        .grid div.ghost {
            border-radius: 50% 50% 0 0 !important;
            z-index: 990 !important;
            transform: scale(1.1) translateZ(0) !important;
            will-change: transform;
        }
        
        .grid div.blinky { background-color: #FF0000 !important; box-shadow: 0 0 12px #FF0000 !important; }
        .grid div.pinky  { background-color: #FFB8FF !important; box-shadow: 0 0 12px #FFB8FF !important; }
        .grid div.inky   { background-color: #00FFFF !important; box-shadow: 0 0 12px #00FFFF !important; }
        .grid div.clyde  { background-color: #FFB852 !important; box-shadow: 0 0 12px #FFB852 !important; }
        
        .grid div.scared-ghost {
            background-color: #3d00ff !important;
            box-shadow: 0 0 14px #3d00ff, inset 0 0 4px #fff !important;
        }

        .eaten-dot {
            background: transparent !important;
            box-shadow: none !important;
        }
    `;
    document.head.appendChild(styleFix);

    function startGameLogic() {
        ghostTimerIds.forEach(id => clearInterval(id));
        ghostTimerIds = [];
        
        const grid = document.querySelector('.grid');
        if (!grid) return;
        grid.innerHTML = ''; 

        const scoreDisplay = document.getElementById('score');
        const width = 28;
        let score = 0;
        let isGameOver = false;
        
        // التحسين الذهبي: حساب إجمالي النقاط في الذاكرة بدل البحث في الـ DOM
        let totalDotsInGame = 0; 
        
        if(scoreDisplay) scoreDisplay.innerHTML = score; 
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

        // التحسين الذهبي 2: استخدام DocumentFragment لبناء المتاهة في الذاكرة ثم وضعها مرة واحدة
        const fragment = document.createDocumentFragment();

        function createBoard() {
            for (let i = 0; i < layout.length; i++) {
                const square = document.createElement('div');
                squares.push(square);
                
                if (layout[i] === 0) {
                    square.classList.add('pac-dot');
                    totalDotsInGame++; // إضافة للذاكرة
                } else if (layout[i] === 1) {
                    square.classList.add('wall');
                } else if (layout[i] === 2) {
                    square.classList.add('ghost-lair');
                } else if (layout[i] === 3) {
                    square.classList.add('power-pellet');
                    totalDotsInGame++; // إضافة للذاكرة
                }
                
                fragment.appendChild(square);
            }
            grid.appendChild(fragment); // وضع الـ 784 مربع دفعة واحدة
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
            
            // تسريع عملية فحص الجدران
            const nextSquare = squares[pacmanCurrentIndex + direction];
            if (nextSquare && !nextSquare.classList.contains('wall') && !nextSquare.classList.contains('ghost-lair')) {
                nextIndex += direction;
            }

            pacmanCurrentIndex = nextIndex;

            // البوابات الجانبية
            if (pacmanCurrentIndex === 364) pacmanCurrentIndex = 391;
            else if (pacmanCurrentIndex === 391) pacmanCurrentIndex = 364;

            squares[pacmanCurrentIndex].classList.add('pac-man');
            
            // تدوير باكمان بسلاسة 
            let rot = '0deg';
            if (direction === -1) rot = '180deg';
            else if (direction === -width) rot = '270deg';
            else if (direction === width) rot = '90deg';
            
            squares[pacmanCurrentIndex].style.transform = `scale(1.15) rotate(${rot}) translateZ(0)`;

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
            if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.code) > -1) {
                e.preventDefault(); // منع الصفحة من السكرول أثناء اللعب بالأسهم
            }
            if (e.key === "ArrowLeft" || e.key === "a") handleInput(-1);
            else if (e.key === "ArrowRight" || e.key === "d") handleInput(1);
            else if (e.key === "ArrowUp" || e.key === "w") handleInput(-width);
            else if (e.key === "ArrowDown" || e.key === "s") handleInput(width);
        });

        // ربط أزرار الموبايل
        const mobileControls = { 'btn-up': -width, 'btn-down': width, 'btn-left': -1, 'btn-right': 1 };
        for (const [id, dir] of Object.entries(mobileControls)) {
            const btn = document.getElementById(id);
            if(btn) {
                btn.addEventListener('touchstart', (e) => { 
                    e.preventDefault(); // لمنع الضغط المزدوج
                    handleInput(dir); 
                }, {passive: false});
                btn.addEventListener('mousedown', () => { handleInput(dir); });
            }
        }

        function pacDotEaten() {
            const currentSquare = squares[pacmanCurrentIndex];
            if (currentSquare.classList.contains('pac-dot') && !currentSquare.classList.contains('eaten-dot')) {
                score += 10; 
                totalDotsInGame--; // إنقاص من الذاكرة
                if(scoreDisplay) scoreDisplay.innerHTML = score;
                currentSquare.classList.add('eaten-dot');
            }
        }

        function powerPelletEaten() {
            const currentSquare = squares[pacmanCurrentIndex];
            if (currentSquare.classList.contains('power-pellet') && !currentSquare.classList.contains('eaten-dot')) {
                score += 50; 
                totalDotsInGame--; // إنقاص من الذاكرة
                if(scoreDisplay) scoreDisplay.innerHTML = score;
                currentSquare.classList.add('eaten-dot');
                ghosts.forEach(ghost => ghost.isScared = true);
                setTimeout(() => ghosts.forEach(ghost => ghost.isScared = false), 8000);
            }
        }

        /* =========================================================
           4. نظام حركة الأشباح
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
                if(isGameOver) return;

                squares[ghost.currentIndex].classList.remove(ghost.className, 'ghost', 'scared-ghost');
                
                const nextSquare = squares[ghost.currentIndex + ghostDirection];
                if (nextSquare && !nextSquare.classList.contains('wall') && !nextSquare.classList.contains('ghost')) {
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
                    if(scoreDisplay) scoreDisplay.innerHTML = score; 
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
                const modal = document.getElementById('gameOverModal');
                if(modal) {
                    modal.classList.remove('hidden');
                    modal.classList.add('flex');
                }
            }
        }

        // تم الاستغناء عن الفلتر المدمر للمعالج، واستخدام الذاكرة فقط! 🚀
        function checkForWin() {
            if (totalDotsInGame <= 0) {
                isGameOver = true; 
                ghosts.forEach(ghost => clearInterval(ghost.timerId));
                saveBestScore(score);
                
                const title = document.getElementById('gameResultTitle');
                if(title) title.innerText = currentLang === 'ar' ? "أنت فزت!" : "YOU WIN!";
                
                document.getElementById('finalScore').innerText = score;
                const modal = document.getElementById('gameOverModal');
                if(modal) {
                    modal.classList.remove('hidden');
                    modal.classList.add('flex');
                }
            }
        }
    }
});