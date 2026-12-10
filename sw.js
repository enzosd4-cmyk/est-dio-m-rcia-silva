/* Service worker: deixa o site abrir rápido e funcionar mesmo com internet fraca */
var VERSAO = "ms-v5";
var ARQUIVOS = [
  "./", "./index.html", "./style.css", "./script.js", "./equipe.js", "./firebase-config.js", "./manifest.json",
  "./icones/icone-192.png", "./icones/icone-512.png",
  "./midia/logo.png", "./midia/cabelo.jpg", "./midia/pes.jpg", "./midia/perfil.jpg",
  "./midia/poster-video1.jpg", "./midia/poster-video2.jpg"
];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(VERSAO).then(function(c){ return c.addAll(ARQUIVOS); }));
  self.skipWaiting();
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(nomes){
    return Promise.all(nomes.filter(function(n){ return n !== VERSAO; }).map(function(n){ return caches.delete(n); }));
  }));
  self.clients.claim();
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET" || req.url.indexOf(".mp4") > -1) return;
  if(new URL(req.url).origin !== location.origin) return;   // Firebase e outros sites não passam pelo cache   // vídeos vêm direto da rede
  e.respondWith(
    fetch(req).then(function(res){
      var copia = res.clone();
      caches.open(VERSAO).then(function(c){ c.put(req, copia); });
      return res;
    }).catch(function(){ return caches.match(req).then(function(r){ return r || caches.match("./index.html"); }); })
  );
});
