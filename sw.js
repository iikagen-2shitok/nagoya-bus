// scripts/build_sw.js が作ったファイル。手で直さない
// ひと組の中身を まるごと しまってから使う。電波が弱くても・なくても、しまった中身ですぐ開く。新しい組は、全部そろってから入れかえる
const NAME = 'nbn-fbf3a5567f32', FILES = ["aizu.mp3","data/bus.json","data/shops.json","fonts/ZenMaru-Bold.woff2","fonts/ZenMaru-Medium.woff2","img/b-happy.webp","img/b-surprise.webp","img/b-think.webp","img/b-wink.webp","img/bow.webp","img/c-driver.webp","img/c-greet.webp","img/c-point.webp","img/cap.webp","img/cry.webp","img/drive.webp","img/driver.webp","img/greet.webp","img/happy.webp","img/icon-192.png","img/icon-512.png","img/icon.png","img/point.webp","img/sleep.webp","img/surprise.webp","img/think.webp","img/wink.webp","index.html","js/app.js","js/config.js","js/core.js","js/i18n.js","js/native.js","js/privacy.js","js/weather.js","js/yomi.js","manifest.json","style.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting(), x => caches.delete(NAME).then(() => { throw x; }))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('nbn-') && x !== NAME).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/(privacy|guide|google[0-9a-z]+)\.html$/.test(u.pathname)) return; // 読みもののページは そのまま ひらく
  e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
