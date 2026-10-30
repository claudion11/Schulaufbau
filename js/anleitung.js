// =====================================================================
// anleitung.js – Macht aus einer Route eine Textbeschreibung
// ---------------------------------------------------------------------
// Beispiel: ["R001","K1","K2","K3","T0","T1","K6","R103"] wird zu
//   1. Start: R001 · Sekretariat
//   2. Gehe 15 m geradeaus, dann biege links ab.
//   3. Gehe 60 m geradeaus bis zur Treppe Ost.
//   4. Nimm die Treppe nach oben bis zum 1. Stock.
//   ...
// Jeder Schritt merkt sich sein Stockwerk, damit man beim Antippen
// den passenden Plan zeigen kann.
// =====================================================================

// Ab wie viel Grad Richtungsänderung sagen wir "abbiegen"?
const ABBIEGEN_AB_GRAD = 30;

// Gibt "links", "rechts", "scharf links", "scharf rechts", "um" oder
// null (= geradeaus) zurück,
// wenn man von a über b nach c geht.
function abbiegen(a, b, c) {
  // Richtung vorher (a→b) und nachher (b→c) als Vektoren
  const x1 = b.x - a.x, y1 = b.y - a.y;
  const x2 = c.x - b.x, y2 = c.y - b.y;

  // Winkel zwischen den beiden Richtungen (in Grad, -180 bis 180).
  // Kreuzprodukt > 0 heißt rechts herum, weil y im Plan nach UNTEN wächst.
  const kreuz = x1 * y2 - y1 * x2;
  const punkt = x1 * x2 + y1 * y2;
  const winkel = Math.atan2(kreuz, punkt) * 180 / Math.PI;

  if (Math.abs(winkel) < ABBIEGEN_AB_GRAD) return null;
  if (Math.abs(winkel) > 175) return "um";              // echte Kehrtwende
  if (Math.abs(winkel) > 120) return winkel > 0 ? "scharf rechts" : "scharf links";
  return winkel > 0 ? "rechts" : "links";
}

// Erstellt die Liste der Schritte: [{ text: "...", stockwerk: 0 }, ...]
function erstelleAnleitung(daten, weg) {
  const k = weg.map(function (id) { return findeKnoten(daten, id); });
  const ziel = k[k.length - 1];
  const schritte = [];

  if (k.length === 1) {
    return [{ text: "Du bist schon am Ziel: " + anzeigeName(ziel) + ".", stockwerk: ziel.stockwerk }];
  }

  schritte.push({ text: "Start: " + anzeigeName(k[0]), stockwerk: k[0].stockwerk });

  let meter = 0; // seit dem letzten Schritt gelaufene Meter
  let i = 0;

  while (i < k.length - 1) {
    const a = k[i];
    const b = k[i + 1];

    // --- Fall 1: Stockwerkwechsel (Treppe oder Aufzug) ---
    if (a.stockwerk !== b.stockwerk) {
      // Mehrere Stockwerke am Stück zusammenfassen (EG → 1. → 2. Stock)
      let j = i + 1;
      while (j < k.length - 1 && k[j + 1].stockwerk !== k[j].stockwerk) j++;

      const nachOben = k[j].stockwerk > a.stockwerk;
      const stockName = findeStockwerk(daten, k[j].stockwerk).name;
      const text = a.typ === "aufzug"
        ? "Fahre mit dem Aufzug nach " + (nachOben ? "oben" : "unten") + " bis zum " + stockName + "."
        : "Nimm die Treppe nach " + (nachOben ? "oben" : "unten") + " bis zum " + stockName + ".";
      schritte.push({ text: text, stockwerk: k[j].stockwerk });
      i = j;
      continue;
    }

    // --- Fall 2: normales Gehen auf einem Stockwerk ---
    meter += kantenLaenge(daten, a.id, b.id);
    const c = k[i + 2];

    if (!c) {
      // b ist das Ziel
      schritte.push({ text: "Gehe " + meter + " m geradeaus bis zum Ziel.", stockwerk: b.stockwerk });
    } else if (c.stockwerk !== b.stockwerk) {
      // b ist Treppe/Aufzug, danach geht es in ein anderes Stockwerk
      const wohin = b.typ === "aufzug" ? "zum Aufzug" : "zur " + b.name;
      schritte.push({ text: "Gehe " + meter + " m bis " + wohin + ".", stockwerk: b.stockwerk });
      meter = 0;
    } else {
      const richtung = abbiegen(a, b, c);
      if (richtung === "um") {
        schritte.push({ text: "Gehe " + meter + " m, dann kehre um.", stockwerk: b.stockwerk });
        meter = 0;
      } else if (richtung) {
        schritte.push({ text: "Gehe " + meter + " m geradeaus, dann biege " + richtung + " ab.", stockwerk: b.stockwerk });
        meter = 0;
      }
      // geradeaus: Meter einfach weiter aufsummieren
    }
    i++;
  }

  schritte.push({ text: "Ziel erreicht: " + anzeigeName(ziel) + ".", stockwerk: ziel.stockwerk });
  return schritte;
}
