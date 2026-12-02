// =====================================================================
// tests/wegtest.js – Prüft ALLE Wege zwischen allen Orten automatisch
// ---------------------------------------------------------------------
// Starten (im Projektordner):   node tests/wegtest.js
//
// Geprüft wird:
//   1. Daten (pruefeDaten aus graph.js)
//   2. Jeder Ort ist von jedem Ort erreichbar (normal und barrierefrei)
//   3. Dijkstra und A* liefern gleich lange Wege, und die Länge stimmt
//      mit einer unabhängigen Nachrechnung überein
//   4. Keine Anweisung "kehre um" und kein "Gehe 0 m" in der Anleitung
//   5. Stockwerkwechsel nur über Treppe/Aufzug, Treppe nur 1 Stockwerk
//      pro Kante, gleiche Treppe übereinander; kein Umweg über ein
//      anderes Stockwerk, wenn Start und Ziel auf demselben liegen
//   6. (mit --waende) Keine Kante läuft durch eine Wand – siehe
//      tests/waende.js, braucht Playwright
//
// Ergebnis: Liste der Befunde; Rückgabewert 1, wenn etwas falsch ist.
// =====================================================================

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const WURZEL = path.join(__dirname, "..");

// Lädt die App-Skripte wie im Browser in einen gemeinsamen Kontext.
function ladeApp() {
  const kontext = { console: { warn: function () { kontext.warnungen.push(Array.from(arguments)); }, log: function () {} },
    warnungen: [], window: {} };
  kontext.window = kontext;
  vm.createContext(kontext);
  ["js/data.js", "js/graph.js", "js/dijkstra.js", "js/astar.js", "js/anleitung.js"].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(WURZEL, f), "utf8") + "\n;this.GEBAEUDE = typeof GEBAEUDE !== 'undefined' ? GEBAEUDE : this.GEBAEUDE;", kontext, { filename: f });
  });
  return kontext;
}

// Unabhängiger Dijkstra (alle Entfernungen von einem Start) zum Vergleich.
function alleEntfernungen(daten, nachbarn, startId) {
  const dist = {}; daten.knoten.forEach(function (k) { dist[k.id] = Infinity; });
  dist[startId] = 0;
  const offen = [[0, startId]];
  while (offen.length) {
    offen.sort(function (a, b) { return a[0] - b[0]; });
    const [d, id] = offen.shift();
    if (d > dist[id]) continue;
    nachbarn[id].forEach(function (n) {
      const nd = d + n.laenge;
      if (nd < dist[n.id] - 1e-9) { dist[n.id] = nd; offen.push([nd, n.id]); }
    });
  }
  return dist;
}

function main() {
  const app = ladeApp();
  const D = app.GEBAEUDE;
  const knotenNach = {}; D.knoten.forEach(function (k) { knotenNach[k.id] = k; });
  const befunde = [];
  // hinweis = true: kein Fehler im Programm, aber etwas, das man vor Ort klären sollte
  function befund(art, text, hinweis) { befunde.push({ art: art, text: text, hinweis: !!hinweis }); }

  // ---------- 1. Daten ----------
  app.warnungen.length = 0;
  app.pruefeDaten(D);
  app.warnungen.forEach(function (w) { befund("daten", w.map(function (x) { return typeof x === "string" ? x : JSON.stringify(x); }).join(" ")); });

  // Orte = alles, was man in der Suche wählen kann (kein Flurpunkt)
  const orte = D.knoten.filter(function (k) { return k.typ !== "flur"; });

  // ---------- 5a. Treppen/Aufzug-Kanten ----------
  D.kanten.forEach(function (k) {
    const a = knotenNach[k.von], b = knotenNach[k.nach];
    if (!a || !b || a.stockwerk === b.stockwerk) return;
    const art = a.typ === "aufzug" && b.typ === "aufzug" ? "aufzug" : a.typ === "treppe" && b.typ === "treppe" ? "treppe" : null;
    if (!art) { befund("etage", "Stockwerkwechsel nicht über Treppe/Aufzug: " + a.id + " (" + a.typ + ") – " + b.id + " (" + b.typ + ")"); return; }
    if (art === "treppe" && Math.abs(a.stockwerk - b.stockwerk) !== 1)
      befund("etage", "Treppe überspringt ein Stockwerk: " + a.id + " – " + b.id);
    if (a.name !== b.name) befund("etage", "Kante verbindet verschiedene Treppen/Aufzüge: " + a.id + " (" + a.name + ") – " + b.id + " (" + b.name + ")");
    const versatz = Math.hypot(a.x - b.x, a.y - b.y);
    if (versatz > 12) befund("etage", "Treppe/Aufzug liegt übereinander weit auseinander (" + versatz.toFixed(1) + " m): " + a.id + " – " + b.id);
  });

  // ---------- 2./3./4./5b. alle Paare ----------
  [false, true].forEach(function (barrierefrei) {
    const opt = barrierefrei ? { barrierefrei: true } : undefined;
    const tag = barrierefrei ? " [barrierefrei]" : "";
    const nachbarn = app.erstelleNachbarliste(D, opt);
    // Nur Ziele, die barrierefrei überhaupt Sinn ergeben (keine Treppe als Ziel)
    // Barrierefrei: nur Orte, die man vom Aufzug im EG aus ohne Stufen erreicht.
    // Alle anderen werden einmal als "nicht barrierefrei erreichbar" gemeldet.
    let ziele = orte.filter(function (k) { return !(barrierefrei && k.typ === "treppe"); });
    if (barrierefrei) {
      const vomAufzug = alleEntfernungen(D, nachbarn, "A_W");
      const fehlt = ziele.filter(function (k) { return vomAufzug[k.id] === Infinity; });
      fehlt.forEach(function (k) {
        befund("barrierefrei", "Ohne Stufen nicht erreichbar: " + k.id + " (" + k.name + ", Stockwerk " + k.stockwerk + ")", true);
      });
      ziele = ziele.filter(function (k) { return vomAufzug[k.id] !== Infinity; });
    }
    const unerreichbar = {};
    let paare = 0, umkehr = 0;

    ziele.forEach(function (s) {
      const ref = alleEntfernungen(D, nachbarn, s.id);
      ziele.forEach(function (z) {
        if (s.id === z.id) return;
        paare++;
        if (ref[z.id] === Infinity) {
          const key = z.id; (unerreichbar[key] = unerreichbar[key] || []).push(s.id);
          return;
        }
        const dj = app.dijkstra(D, s.id, z.id, opt);
        const as = app.astar(D, s.id, z.id, opt);
        if (!dj || !as) { befund("algo", "Weg fehlt" + tag + ": " + s.id + " → " + z.id + " (Dijkstra " + !!dj + ", A* " + !!as + ")"); return; }
        if (Math.abs(dj.laenge - ref[z.id]) > 1e-6) befund("algo", "Dijkstra nicht kürzester Weg" + tag + ": " + s.id + " → " + z.id);
        if (Math.abs(as.laenge - dj.laenge) > 1e-6) befund("algo", "A* ≠ Dijkstra" + tag + ": " + s.id + " → " + z.id + " (" + as.laenge + " / " + dj.laenge + " m)");

        // Länge des Wegs nachrechnen
        let summe = 0;
        for (let i = 0; i < dj.weg.length - 1; i++) summe += app.kantenLaenge(D, dj.weg[i], dj.weg[i + 1]);
        if (Math.abs(summe - dj.laenge) > 1e-6) befund("algo", "Weglänge passt nicht zur Summe der Kanten: " + s.id + " → " + z.id);

        // Anleitung
        const schritte = app.erstelleAnleitung(D, dj.weg);
        schritte.forEach(function (st) {
          if (/kehre um/.test(st.text)) { umkehr++; befund("umkehr", "„kehre um“" + tag + ": " + s.id + " → " + z.id + ": " + st.text); }
          if (/Gehe 0 m/.test(st.text)) befund("anleitung", "„Gehe 0 m“" + tag + ": " + s.id + " → " + z.id + ": " + st.text);
        });

        // Stockwerke entlang des Wegs
        const stockwerke = dj.weg.map(function (id) { return knotenNach[id].stockwerk; });
        if (s.stockwerk === z.stockwerk && stockwerke.some(function (st) { return st !== s.stockwerk; }))
          befund("umweg", "Weg über anderes Stockwerk" + tag + ": " + s.id + " → " + z.id + " (" + Array.from(new Set(stockwerke)).join(",") + ")", true);
        // hoch und wieder runter (oder umgekehrt)?
        let richtung = 0;
        for (let i = 0; i < stockwerke.length - 1; i++) {
          const d = Math.sign(stockwerke[i + 1] - stockwerke[i]);
          if (d === 0) continue;
          if (richtung !== 0 && d !== richtung && s.stockwerk !== z.stockwerk) {
            befund("etage", "Stockwerk hoch UND runter" + tag + ": " + s.id + " → " + z.id + " (" + stockwerke.filter(function (v, i, a) { return i === 0 || v !== a[i - 1]; }).join("→") + ")");
            break;
          }
          richtung = d;
        }
      });
    });

    Object.keys(unerreichbar).forEach(function (z) {
      befund("erreichbar", "Nicht erreichbar" + tag + ": " + z + " (" + knotenNach[z].name + ", " + knotenNach[z].stockwerk + ") von " + unerreichbar[z].length + " Orten, z. B. " + unerreichbar[z].slice(0, 3).join(", "));
    });
    console.log((barrierefrei ? "Barrierefrei" : "Normal") + ": " + paare + " Paare geprüft, " + umkehr + " × kehre um");
  });

  // ---------- Ausgabe ----------
  const nachArt = {};
  befunde.forEach(function (b) { (nachArt[b.art] = nachArt[b.art] || []).push(b.text); });
  Object.keys(nachArt).forEach(function (art) {
    console.log("\n== " + art + " (" + nachArt[art].length + ")" + (befunde.find(function (b) { return b.art === art; }).hinweis ? " – Hinweis" : ""));
    nachArt[art].slice(0, process.argv.includes("--alle") ? 1e9 : 40).forEach(function (t) { console.log("  " + t); });
  });
  const fehler = befunde.filter(function (b) { return !b.hinweis; });
  if (fehler.length === 0) console.log("\nKeine Fehler ✓" + (befunde.length ? " (" + befunde.length + " Hinweise)" : ""));
  if (process.argv.includes("--json")) fs.writeFileSync(process.argv[process.argv.indexOf("--json") + 1], JSON.stringify(befunde, null, 1));
  process.exitCode = fehler.length ? 1 : 0;
}

main();
