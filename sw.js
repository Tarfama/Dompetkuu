/* sw.js: service worker supaya web bisa dibuka tanpa internet.
   Strategi: coba ambil versi terbaru dari internet, kalau gagal pakai simpanan.
   Kalau kamu menambah file baru, tambahkan juga ke daftar FILES dan naikkan VERSI. */
var VERSI="dompetku-v2";
var FILES=["./","index.html","style.css","app.js","batas.js","ai.js","ml.js","splash.js","manifest.json","icon-192.png","icon-512.png"];

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(VERSI).then(function(c){return c.addAll(FILES)}));
  self.skipWaiting();
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==VERSI}).map(function(k){return caches.delete(k)}));
  }));
  self.clients.claim();
});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET")return;
  e.respondWith(
    fetch(e.request).then(function(r){
      var salinan=r.clone();
      caches.open(VERSI).then(function(c){c.put(e.request,salinan)});
      return r;
    }).catch(function(){return caches.match(e.request)})
  );
});
