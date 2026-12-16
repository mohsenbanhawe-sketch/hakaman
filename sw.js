// يحفظ ملفات التطبيق فقط ليعمل بدون إنترنت. لا يرى بياناتك ولا يرسلها لأي مكان.
const C = 'hakaman-v14';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
// cache:'reload' يتخطى ذاكرة المتصفح المؤقتة علشان نحفظ أحدث نسخة فعلاً
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // صفحة التطبيق: من الإنترنت أولاً (أحدث نسخة)، ولو مفيش نت من النسخة المحفوظة
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok) caches.open(C).then(c => c.put('./index.html', r.clone()));
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // باقي الملفات (أيقونات وغيرها): المحفوظ أولاً مع تحديثه في الخلفية
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
