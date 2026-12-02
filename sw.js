// =====================================================================
// sw.js – Service Worker: macht die App offline nutzbar
// ---------------------------------------------------------------------
// Beim ersten Besuch speichert er alle Dateien der App im Browser
// (Cache). Danach kommt jede Datei sofort aus dem Cache – auch ohne
// Internet. Im Hintergrund holt er trotzdem die neueste Version aus dem
// Seit v9 gilt "erst Netz, dann Cache": mit Internet kommt immer die
// neueste Version, nur ohne Internet die gespeicherte.
//
// Kommt eine neue JS-Datei dazu: unten in DATEIEN eintragen und VERSION
// erhöhen. Grundrisse und Fotos liest er selbst aus data.js.
// =====================================================================

const VERSION = "schulnavi-v10";

const DATEIEN = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "icons/icon.svg",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "js/data.js",
  "js/aenderungen.js",
  "js/graph.js",
  "js/dijkstra.js",
  "js/astar.js",
  "js/plan.js",
  "js/zoom.js",
  "js/suche.js",
  "js/anleitung.js",
  "js/navi.js",
  "js/rundgang.js",
  "js/app.js",
  "js/zugang.js",
  "js/oberflaeche.js",
  "js/qrcode.js",
  "js/admin.js",
  "js/test.js"
];

// data.js lesen, um Grundrisse und Fotos zu finden
importScripts("js/data.js");
const GRUNDRISSE = GEBAEUDE.stockwerke
  .filter(function (s) { return s.plan; })
  .map(function (s) { return "plaene/grundriss_" + s.plan + ".js"; })
  .filter(function (datei, i, alle) { return alle.indexOf(datei) === i; }); // 1. OG nutzt den EG-Plan
const FOTOS = GEBAEUDE.knoten
  .filter(function (k) { return k.foto; })
  .map(function (k) { return k.foto; });

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (cache) {
    // App-Dateien müssen alle klappen, Fotos dürfen einzeln fehlen
    // cache: "reload" = am Browser-Cache vorbei, sonst landen alte Dateien im neuen Cache
    return cache.addAll(DATEIEN.concat(GRUNDRISSE).map(function (d) {
      return new Request(d, { cache: "reload" });
    })).then(function () {
      return Promise.all(FOTOS.map(function (f) { return cache.add(f).catch(function () {}); }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

// Alte Caches (frühere VERSION) löschen
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (namen) {
    return Promise.all(namen.filter(function (n) { return n !== VERSION; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  const anfrage = e.request;
  if (anfrage.method !== "GET" || new URL(anfrage.url).origin !== location.origin) return;

  e.respondWith(caches.open(VERSION).then(function (cache) {
    // Erst aus dem Netz (am Browser-Cache vorbei), damit Änderungen sofort da sind.
    // Ohne Internet: gespeicherte Version (?start=…&ziel=… gehört zur selben Seite).
    // Bei sehr langsamem WLAN nach 5 Sekunden die gespeicherte Version nehmen.
    const ausDemCache = function () {
      return cache.match(anfrage, { ignoreSearch: true });
    };
    const ausDemNetz = fetch(anfrage, { cache: "no-store" }).then(function (antwort) {
      if (antwort.ok) cache.put(anfrage.url.split("?")[0], antwort.clone());
      return antwort;
    });
    const langsam = new Promise(function (fertig) { setTimeout(fertig, 5000); })
      .then(ausDemCache).then(function (g) { return g || ausDemNetz; });
    return Promise.race([ausDemNetz, langsam]).catch(function () {
      return ausDemCache().then(function (g) { return g || Response.error(); });
    });
  }));
});
