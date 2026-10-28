// =====================================================================
// graph.js – Hilfsfunktionen rund um den Graphen
// ---------------------------------------------------------------------
// Wird von Dijkstra (und später A*) benutzt.
// =====================================================================

// Sucht einen Knoten anhand seiner id. Gibt undefined zurück, wenn es
// ihn nicht gibt.
function findeKnoten(daten, id) {
  return daten.knoten.find(function (k) { return k.id === id; });
}

// Baut aus der Kantenliste eine "Nachbarliste" (Adjazenzliste).
// Ergebnis sieht so aus:
//   {
//     "K1": [ { id: "K2", laenge: 30 }, { id: "E0", laenge: 15 }, ... ],
//     "K2": [ ... ],
//     ...
//   }
// So kann der Algorithmus für jeden Knoten schnell nachschauen,
// wohin man von dort direkt gehen kann.
function erstelleNachbarliste(daten) {
  const nachbarn = {};

  // Jeder Knoten bekommt zuerst eine leere Liste.
  daten.knoten.forEach(function (k) {
    nachbarn[k.id] = [];
  });

  // Jede Kante wird in BEIDE Richtungen eingetragen.
  daten.kanten.forEach(function (kante) {
    nachbarn[kante.von].push({ id: kante.nach, laenge: kante.laenge });
    nachbarn[kante.nach].push({ id: kante.von, laenge: kante.laenge });
  });

  return nachbarn;
}

// Prüft die Daten auf typische Tippfehler und gibt Warnungen in der
// Konsole aus. Sehr nützlich, wenn du später die echten Daten einträgst!
// Gibt true zurück, wenn alles in Ordnung ist.
function pruefeDaten(daten) {
  let ok = true;
  const gesehen = {};

  daten.knoten.forEach(function (k) {
    if (gesehen[k.id]) {
      console.warn("Doppelte Knoten-id:", k.id);
      ok = false;
    }
    gesehen[k.id] = true;
  });

  daten.kanten.forEach(function (kante, i) {
    if (!gesehen[kante.von] || !gesehen[kante.nach]) {
      console.warn("Kante Nr. " + i + " verweist auf unbekannten Knoten:", kante);
      ok = false;
    }
    if (!(kante.laenge > 0)) {
      console.warn("Kante Nr. " + i + " hat keine gültige Länge:", kante);
      ok = false;
    }
  });

  return ok;
}
