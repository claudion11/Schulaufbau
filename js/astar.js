// =====================================================================
// astar.js – Kürzester Weg mit dem A*-Algorithmus ("A-Stern")
// ---------------------------------------------------------------------
// A* ist Dijkstra mit einem "Richtungsgefühl".
//
// Dijkstra nimmt immer den Knoten mit der kleinsten Entfernung vom
// START. Er breitet sich dadurch in ALLE Richtungen gleich aus – auch
// weg vom Ziel.
//
// A* nimmt stattdessen den Knoten mit dem kleinsten Wert
//     f = g + h
//   g = bekannte Entfernung vom Start (wie bei Dijkstra)
//   h = geschätzte Reststrecke zum Ziel = Luftlinie ("Heuristik")
// Knoten, die in Richtung Ziel liegen, kommen dadurch früher dran.
// Meist muss A* deshalb weniger Knoten untersuchen.
//
// Warum ist das Ergebnis trotzdem der kürzeste Weg?
//   Die Luftlinie ist nie länger als der echte Weg (man kann nicht
//   durch Wände gehen). Eine Schätzung, die nie zu viel schätzt, nennt
//   man "zulässig" – damit findet A* garantiert den kürzesten Weg.
//
// Der Code ist absichtlich fast genauso aufgebaut wie dijkstra.js,
// damit du die beiden Zeile für Zeile vergleichen kannst.
// Der einzige echte Unterschied ist in Schritt 1 markiert.
// =====================================================================

// Parameter und Rückgabe wie bei dijkstra().
function astar(daten, startId, zielId, optionen) {
  const nachbarn = erstelleNachbarliste(daten, optionen);
  const ziel = findeKnoten(daten, zielId);

  const entfernung = {}; // g: bekannte Entfernung vom Start
  const schaetzung = {}; // h: Luftlinie zum Ziel (wird nur einmal berechnet)
  const vorgaenger = {};
  const fertig = {};

  daten.knoten.forEach(function (k) {
    entfernung[k.id] = Infinity;
    schaetzung[k.id] = luftlinie(k, ziel);
    vorgaenger[k.id] = null;
    fertig[k.id] = false;
  });
  entfernung[startId] = 0;

  let besucht = 0;

  while (true) {
    // 1) Den noch nicht fertigen Knoten mit dem kleinsten f = g + h suchen.
    //    >>> HIER ist der Unterschied zu Dijkstra (dort nur g). <<<
    let aktuell = null;
    let bestesF = Infinity;
    daten.knoten.forEach(function (k) {
      if (fertig[k.id]) return;
      const f = entfernung[k.id] + schaetzung[k.id];
      if (f < bestesF) {
        bestesF = f;
        aktuell = k.id;
      }
    });

    // 2) Kein erreichbarer Knoten mehr übrig → es gibt keinen Weg.
    if (aktuell === null) {
      return null;
    }

    // 3) Diesen Knoten als fertig markieren.
    fertig[aktuell] = true;
    besucht++;

    // 4) Ziel erreicht? Dann Weg zusammenbauen (Funktion aus dijkstra.js).
    if (aktuell === zielId) {
      return {
        weg: wegZurueckverfolgen(vorgaenger, zielId),
        laenge: entfernung[zielId],
        besucht: besucht
      };
    }

    // 5) Nachbarn prüfen – genau wie bei Dijkstra.
    nachbarn[aktuell].forEach(function (n) {
      if (fertig[n.id]) return;

      const neueEntfernung = entfernung[aktuell] + n.laenge;
      if (neueEntfernung < entfernung[n.id]) {
        entfernung[n.id] = neueEntfernung;
        vorgaenger[n.id] = aktuell;
      }
    });
  }
}

// A* zum NÄCHSTEN passenden Knoten (z. B. "irgendein WC").
// A* braucht für seine Schätzung (Luftlinie) EIN festes Ziel. Bei
// mehreren möglichen Zielen bleibt nur: jedes einzeln suchen und das
// kürzeste nehmen. "besucht" zählt alle Suchen zusammen – daran sieht
// man, warum hier Dijkstra besser ist.
function astarZumNaechsten(daten, startId, passt, optionen) {
  let bestes = null;
  let besuchtGesamt = 0;
  let suchen = 0;
  daten.knoten.forEach(function (k) {
    if (!passt(k)) return;
    const ergebnis = astar(daten, startId, k.id, optionen);
    suchen++;
    if (ergebnis === null) return;
    besuchtGesamt += ergebnis.besucht;
    if (bestes === null || ergebnis.laenge < bestes.laenge) bestes = ergebnis;
  });
  if (bestes === null) return null;
  return { weg: bestes.weg, laenge: bestes.laenge, besucht: besuchtGesamt, suchen: suchen };
}
