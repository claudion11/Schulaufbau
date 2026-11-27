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

// Ab wie viel Metern Abweichung zählt ein Knick für die Anleitung?
const GLAETTEN_M = 3;

// Die Wegpunkte machen die Route genau (um Wände herum, durch Türen).
// Für die Anleitung zählt aber nur die grobe Form – sonst hieße es bei
// jeder Tür "biege ab". Deshalb behalten wir nur die wichtigen Punkte:
// Start, Ziel, Stockwerkwechsel und Knicke, die mehr als GLAETTEN_M vom
// geraden Weg abweichen (Douglas-Peucker-Verfahren).
// Rückgabe: { punkte: [Knoten ...], meter: [Meter bis zum nächsten Punkt ...] }
function wichtigePunkte(daten, k) {
  const behalten = {};
  behalten[0] = true;
  behalten[k.length - 1] = true;
  for (let i = 0; i < k.length - 1; i++) {
    if (k[i].stockwerk !== k[i + 1].stockwerk) { behalten[i] = true; behalten[i + 1] = true; }
  }

  // Abstand des Punkts p von der Strecke a-b
  function abstand(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  // Douglas-Peucker: weitester Punkt von der Geraden – liegt er zu weit
  // weg, ist er ein echter Knick; dann beide Hälften genauso prüfen.
  function glaetten(von, bis) {
    let weitester = -1, max = GLAETTEN_M;
    for (let i = von + 1; i < bis; i++) {
      const d = abstand(k[i], k[von], k[bis]);
      if (d > max) { max = d; weitester = i; }
    }
    if (weitester >= 0) {
      behalten[weitester] = true;
      glaetten(von, weitester);
      glaetten(weitester, bis);
    }
  }
  // jedes Stück auf einem Stockwerk einzeln glätten
  const feste = Object.keys(behalten).map(Number).sort(function (a, b) { return a - b; });
  for (let j = 0; j < feste.length - 1; j++) {
    if (k[feste[j]].stockwerk === k[feste[j + 1]].stockwerk) glaetten(feste[j], feste[j + 1]);
  }

  const indizes = Object.keys(behalten).map(Number).sort(function (a, b) { return a - b; });
  const meter = [];
  for (let j = 0; j < indizes.length - 1; j++) {
    let summe = 0;
    for (let i = indizes[j]; i < indizes[j + 1]; i++) {
      if (k[i].stockwerk === k[i + 1].stockwerk) summe += kantenLaenge(daten, k[i].id, k[i + 1].id);
    }
    meter.push(summe);
  }
  return { punkte: indizes.map(function (i) { return k[i]; }), meter: meter, indizes: indizes };
}

// Erstellt die Liste der Schritte: [{ text: "...", stockwerk: 0, bereich: [Knoten ...] }, ...]
// bereich = die Knoten dieses Wegstücks; beim Antippen zoomt der Plan darauf.
function erstelleAnleitung(daten, weg) {
  const alle = weg.map(function (id) { return findeKnoten(daten, id); });
  const geglaettet = wichtigePunkte(daten, alle);
  const k = geglaettet.punkte;

  // Alle echten Routenknoten zwischen zwei geglätteten Punkten (von..bis),
  // nur auf dem angegebenen Stockwerk
  function bereich(von, bis, stockwerk) {
    return alle.slice(geglaettet.indizes[von], geglaettet.indizes[bis] + 1)
      .filter(function (knoten) { return knoten.stockwerk === stockwerk; });
  }
  const ziel = k[k.length - 1];
  const schritte = [];

  if (k.length === 1) {
    return [{ text: "Du bist schon am Ziel: " + anzeigeName(ziel) + ".", stockwerk: ziel.stockwerk, bereich: [ziel] }];
  }

  schritte.push({ text: "Start: " + anzeigeName(k[0]), stockwerk: k[0].stockwerk, bereich: [k[0]] });

  let meter = 0;     // seit dem letzten Schritt gelaufene Meter
  let abschnitt = 0; // wo das aktuelle Wegstück angefangen hat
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
      schritte.push({ text: text, stockwerk: k[j].stockwerk, bereich: bereich(i, j, k[j].stockwerk) });
      abschnitt = j;
      i = j;
      continue;
    }

    // --- Fall 2: normales Gehen auf einem Stockwerk ---
    meter += geglaettet.meter[i];
    const c = k[i + 2];

    if (!c) {
      // b ist das Ziel
      schritte.push({ text: "Gehe " + Math.round(meter) + " m geradeaus bis zum Ziel.", stockwerk: b.stockwerk,
        bereich: bereich(abschnitt, i + 1, b.stockwerk) });
    } else if (c.stockwerk !== b.stockwerk) {
      // b ist Treppe/Aufzug, danach geht es in ein anderes Stockwerk
      const wohin = b.typ === "aufzug" ? "zum Aufzug" : "zur " + b.name;
      schritte.push({ text: "Gehe " + Math.round(meter) + " m bis " + wohin + ".", stockwerk: b.stockwerk,
        bereich: bereich(abschnitt, i + 1, b.stockwerk) });
      meter = 0;
      abschnitt = i + 1;
    } else {
      const richtung = abbiegen(a, b, c);
      if (richtung === "um") {
        schritte.push({ text: "Gehe " + Math.round(meter) + " m, dann kehre um.", stockwerk: b.stockwerk,
          bereich: bereich(abschnitt, i + 1, b.stockwerk) });
        meter = 0;
        abschnitt = i + 1;
      } else if (richtung) {
        schritte.push({ text: "Gehe " + Math.round(meter) + " m geradeaus, dann biege " + richtung + " ab.", stockwerk: b.stockwerk,
          bereich: bereich(abschnitt, i + 1, b.stockwerk) });
        meter = 0;
        abschnitt = i + 1;
      }
      // geradeaus: Meter einfach weiter aufsummieren
    }
    i++;
  }

  schritte.push({ text: "Ziel erreicht: " + anzeigeName(ziel) + ".", stockwerk: ziel.stockwerk, bereich: [ziel] });
  return schritte;
}
