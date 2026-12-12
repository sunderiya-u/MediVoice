"use strict";
const PREFIX = "medivoice-static-" + self.registration.scope + "-";
importScripts("./js/mn-audio.js");
const CACHE = PREFIX + (globalThis.MEDIVOICE_CACHE_VERSION || "v1.1-dev");
const ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./js/mn-audio.js",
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
  "./assets/icons/yes.svg",
  ...Object.values(globalThis.MEDIVOICE_MN_AUDIO || {}).map(path => "./" + path)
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
    if(cached) {
      const range = req.headers.get("range");
      if (!range || !req.url.endsWith(".wav")) return cached;
      const bytes = await cached.arrayBuffer();
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+bytes.byteLength}});
      const start = match[1] ? Number(match[1]) : Math.max(0,bytes.byteLength-Number(match[2]));
      const end = match[1] && match[2] ? Math.min(Number(match[2]),bytes.byteLength-1) : bytes.byteLength-1;
      if (start >= bytes.byteLength || end < start) return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+bytes.byteLength}});
      return new Response(bytes.slice(start,end+1),{status:206,headers:{
        "Content-Type":"audio/wav","Accept-Ranges":"bytes","Content-Length":String(end-start+1),"Content-Range":`bytes ${start}-${end}/${bytes.byteLength}`
      }});
    }
    return fetch(req); // No arbitrary or sensitive data is added to the cache.
  }));
});
