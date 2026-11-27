// =====================================================================
// sw.js – Service Worker: macht die App offline nutzbar
// ---------------------------------------------------------------------
// Beim ersten Besuch speichert er alle Dateien der App im Browser
// (Cache). Danach kommt jede Datei sofort aus dem Cache – auch ohne
// Internet. Im Hintergrund holt er trotzdem die neueste Version aus dem
// Netz und legt sie für den nächsten Besuch ab ("stale-while-revalidate").
// Neue Daten in data.js sind also spätestens beim ZWEITEN Öffnen da.
//
// Kommt eine neue JS-Datei dazu: unten in DATEIEN eintragen und VERSION
// erhöhen. Grundrisse und Fotos liest er selbst aus data.js.
// =====================================================================

const VERSION = "schulnavi-v7";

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
    return cache.addAll(DATEIEN.concat(GRUNDRISSE)).then(function () {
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
    // ?start=…&ziel=… gehört zur selben Seite → ohne Parameter im Cache suchen
    return cache.match(anfrage, { ignoreSearch: true }).then(function (gespeichert) {
      const ausDemNetz = fetch(anfrage).then(function (antwort) {
        if (antwort.ok) cache.put(anfrage.url.split("?")[0], antwort.clone());
        return antwort;
      });
      if (gespeichert) {
        ausDemNetz.catch(function () {}); // offline: egal, wir haben ja die alte
        return gespeichert;
      }
      return ausDemNetz;
    });
  }));
});
