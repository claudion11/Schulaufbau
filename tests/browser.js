// =====================================================================
// tests/browser.js – Gesamtcheck im echten Browser (Playwright)
// ---------------------------------------------------------------------
// Starten (im Projektordner):   node tests/browser.js [Ordner für Bilder]
//
// Öffnet index.html, rechnet viele Routen über die Oberfläche
// (berechneRoute aus app.js) und prüft:
//   - keine JavaScript-Fehler
//   - Meldung "ok" mit Metern, Anleitung mit Schritten, Route im Plan
//   - jedes Stockwerk lässt sich anzeigen
// Optional: Bildschirmfotos einiger Routen zur Sichtkontrolle.
// =====================================================================

const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

async function main() {
  const bildOrdner = process.argv[2];
  const browser = await chromium.launch();
  const seite = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const fehler = [];
  seite.on("pageerror", function (e) { fehler.push("Seitenfehler: " + e.message); });
  seite.on("console", function (m) { if (m.type() === "error") fehler.push("Konsole: " + m.text()); });
  await seite.goto("file://" + path.join(__dirname, "..", "index.html"));
  await seite.waitForFunction(function () { return typeof berechneRoute === "function"; });

  // Paare: alle Orte von/zum Haupteingang + jedes Stockwerk mit jedem (Stichprobe)
  const ergebnis = await seite.evaluate(function () {
    const orte = GEBAEUDE.knoten.filter(function (k) { return k.typ !== "flur"; });
    const paare = [];
    orte.forEach(function (k) { if (k.id !== "E_HAUPT") { paare.push(["E_HAUPT", k.id]); paare.push([k.id, "E_HAUPT"]); } });
    for (let i = 0; i < orte.length; i += 3) for (let j = 1; j < orte.length; j += 7) if (i !== j) paare.push([orte[i].id, orte[j].id]);
    const probleme = [];
    let ok = 0;
    [false, true].forEach(function (bf) {
      barrierefreiFeld.checked = bf;
      paare.forEach(function (p) {
        setzeEingabe(startFeld, findeKnoten(GEBAEUDE, p[0]));
        setzeEingabe(zielFeld, findeKnoten(GEBAEUDE, p[1]));
        berechneRoute();
        const art = meldung.className;
        const schritte = document.querySelectorAll("#anleitung li").length;
        const linien = document.querySelectorAll("#plan .route").length;
        // so viele Linien muss der angezeigte Plan haben (Wegstücke auf diesem Stockwerk)
        let erwartet = 0;
        (aktuellerWeg || []).forEach(function (id, i, w) {
          if (i === 0) return;
          const a = findeKnoten(GEBAEUDE, w[i - 1]), b = findeKnoten(GEBAEUDE, id);
          if (a.stockwerk === aktuellesStockwerk && b.stockwerk === aktuellesStockwerk) erwartet++;
        });
        if (/ok/.test(art) && schritte >= 2 && linien === erwartet) { ok++; return; }
        // Barrierefrei darf es "keinen Weg" geben – aber nur mit Erklärung
        if (bf && /fehler/.test(art) && /Ohne Treppen/.test(meldung.textContent)) { ok++; return; }
        probleme.push((bf ? "[barrierefrei] " : "") + p[0] + " → " + p[1] + ": " + meldung.textContent + " (Schritte " + schritte + ", Linien " + linien + " statt " + erwartet + ")");
      });
    });
    barrierefreiFeld.checked = false;
    // jedes Stockwerk anzeigen
    GEBAEUDE.stockwerke.forEach(function (s) { zeigeStockwerk(s.nummer, true); });
    return { paare: paare.length * 2, ok: ok, probleme: probleme };
  });
  console.log(ergebnis.paare + " Routen über die Oberfläche berechnet, " + ergebnis.ok + " in Ordnung.");
  ergebnis.probleme.slice(0, 30).forEach(function (p) { console.log("  " + p); });

  if (bildOrdner) {
    fs.mkdirSync(bildOrdner, { recursive: true });
    const beispiele = [["E_HAUPT", "121", 1], ["E_HAUPT", "123", 1], ["T_NW_U", "U43", -1], ["MINT_TW_U", "U36", -1], ["E_HAUPT", "326", 3]];
    for (const b of beispiele) {
      await seite.evaluate(function (b) {
        setzeEingabe(startFeld, findeKnoten(GEBAEUDE, b[0]));
        setzeEingabe(zielFeld, findeKnoten(GEBAEUDE, b[1]));
        berechneRoute();
        zeigeStockwerk(b[2], true);
      }, b);
      await seite.waitForTimeout(600);
      await seite.screenshot({ path: path.join(bildOrdner, "route_" + b[0] + "_" + b[1].replace("/", "-") + ".png") });
    }
  }
  await browser.close();
  fehler.forEach(function (f) { console.log("  " + f); });
  if (fehler.length === 0 && ergebnis.probleme.length === 0) console.log("Browser-Check in Ordnung ✓");
  process.exitCode = fehler.length || ergebnis.probleme.length ? 1 : 0;
}

main();
