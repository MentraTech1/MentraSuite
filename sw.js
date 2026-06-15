const CACHE_NAME = 'mentrasuite-v1';

// الملفات الأساسية التي نريد تحميلها وتخزينها فور دخول المستخدم للموقع
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.png',
  // يمكنك إضافة مسارات الألعاب الرئيسية هنا لضمان عملها أوفلاين
  './Mentra-2048/index.html',
  './Mentra-PacMan/index.html',
  './Mentra-TRex/index.html',
  './Mentra-Bird/index.html',
  './Mentra-Box/index.html',
  './Mentra-Space/index.html',
  './Mentra-Tetris/index.html',
  './Mentra-Memory/index.html',
  './Mentra-Snack/index.html'
];

// حدث التثبيت (Install) - حفظ الملفات الأساسية
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Caching core assets');
        return cache.addAll(CORE_ASSETS);
      })
  );
});

// حدث التفعيل (Activate) - مسح الكاش القديم إذا قمنا بتحديث الإصدار
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Clearing old cache');
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// حدث جلب البيانات (Fetch) - جلب من الكاش أولاً، وإذا لم يوجد يجلب من النت ويحفظه في الكاش
self.addEventListener('fetch', (event) => {
  // تخطي طلبات الـ API أو أي شيء ليس GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // إرجاع الملف من الكاش (العمل بدون إنترنت)
        return cachedResponse;
      }

      // إذا لم يكن في الكاش، نقوم بجلبه من الإنترنت
      return fetch(event.request).then((networkResponse) => {
        // التحقق من صحة الاستجابة قبل حفظها (يجب أن تكون 200 ومن نفس النطاق أو أصول مسموحة)
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type === 'error') {
          return networkResponse;
        }

        // نسخ الاستجابة لحفظها في الكاش لأن الاستجابة تستخدم مرة واحدة فقط
        const responseToCache = networkResponse.clone();

        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // إذا فشل الاتصال بالإنترنت والملف غير موجود في الكاش
        console.log('[Service Worker] Fetch failed, offline mode active.');
      });
    })
  );
});