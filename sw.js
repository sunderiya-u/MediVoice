"use strict";
const PREFIX = "medivoice-static-" + self.registration.scope + "-";
const CACHE = PREFIX + "v1";
const ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./data/mn.json",
  "./data/en.json",
  "./manifest.json",
  "./assets/icons/bathroom.svg",
  "./assets/icons/breathing.svg",
  "./assets/icons/dizzy.svg",
  "./assets/icons/explain.svg",
  "./assets/icons/fever.svg",
  "./assets/icons/food.svg",
  "./assets/icons/help.svg",
  "./assets/icons/medivoice-192.png",
  "./assets/icons/medivoice-512.png",
  "./assets/icons/medivoice.svg",
  "./assets/icons/nausea.svg",
  "./assets/icons/no.svg",
  "./assets/icons/nurse.svg",
  "./assets/icons/repeat.svg",
  "./assets/icons/rest.svg",
  "./assets/icons/water.svg",
  "./assets/icons/yes.svg"
];
const scope = self.registration.scope;
const allowed = new Set(ASSETS.map(path => new URL(path,scope).href));
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX) && key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const req=event.request;
  if(req.method!=="GET" || !allowed.has(req.url)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached=await cache.match(req);
    if(cached) return cached;
    return fetch(req); // No arbitrary or sensitive data is added to the cache.
  }));
});
