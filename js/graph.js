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

// Gibt die Länge der Kante zwischen zwei Knoten zurück (egal in welcher
// Richtung sie in data.js eingetragen ist).
function kantenLaenge(daten, idA, idB) {
  const kante = daten.kanten.find(function (k) {
    return (k.von === idA && k.nach === idB) || (k.von === idB && k.nach === idA);
  });
  return kante.laenge;
}

// Gibt das Stockwerk-Objekt zu einer Nummer zurück, z. B. { nummer: 1, name: "1. Stock", ... }
function findeStockwerk(daten, nummer) {
  return daten.stockwerke.find(function (s) { return s.nummer === nummer; });
}

// Die Kategorien aus data.js als "Schein-Knoten" für Suche und Eingabefeld,
// z. B. { id: "@wc", name: "Nächstes WC", typ: "kategorie", kategorie: "wc" }.
// Das @ zeigt: Das ist kein echter Ort, sondern "der nächste passende".
function kategorieKnoten(daten) {
  return (daten.kategorien || []).map(function (kat) {
    return { id: "@" + kat.id, name: kat.name, typ: "kategorie", kategorie: kat.id,
      suchwoerter: kat.suchwoerter || "" };
  });
}

// So wird ein Knoten in der Suche und der Anleitung angezeigt.
// Räume mit Nummer ("R001 · Sekretariat"), alles andere nur mit Namen.
// Raumnummer nur vorne dran, wenn die id wirklich eine Nummer enthält
// ("215 · Kunst-Fachlehrsaal 1"), nicht bei Kürzeln wie MENSA oder HOF.
function anzeigeName(knoten) {
  return knoten.typ === "raum" && /\d/.test(knoten.id) ? knoten.id + " · " + knoten.name : knoten.name;
}

// Luftlinie zwischen zwei Knoten in Metern (Satz des Pythagoras).
// Das Stockwerk wird ignoriert – dadurch ist die Luftlinie nie länger
// als der echte Weg. Das braucht A* (siehe astar.js).
function luftlinie(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// Darf diese Kante benutzt werden?
// optionen.barrierefrei = true → keine Treppen und keine Kanten mit Stufen.
// "Treppe" heißt: mit der Treppe das Stockwerk wechseln. Über den Absatz
// eines Treppenhauses auf DEMSELBEN Stockwerk gehen ist erlaubt (z. B. zu
// 201 im 2. OG). Echte Stufen im Flur stehen als  stufen: true  in data.js.
function kanteErlaubt(daten, kante, optionen) {
  if (!optionen || !optionen.barrierefrei) return true;
  if (kante.stufen) return false;
  const a = findeKnoten(daten, kante.von);
  const b = findeKnoten(daten, kante.nach);
  const stockwerkWechsel = a.stockwerk !== b.stockwerk;
  return !(stockwerkWechsel && (a.typ === "treppe" || b.typ === "treppe"));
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
// Gesperrte Kanten (siehe kanteErlaubt) werden einfach weggelassen –
// für den Algorithmus gibt es sie dann gar nicht.
function erstelleNachbarliste(daten, optionen) {
  const nachbarn = {};

  // Jeder Knoten bekommt zuerst eine leere Liste.
  daten.knoten.forEach(function (k) {
    nachbarn[k.id] = [];
  });

  // Jede Kante wird in BEIDE Richtungen eingetragen.
  daten.kanten.forEach(function (kante) {
    if (!kanteErlaubt(daten, kante, optionen)) return;
    nachbarn[kante.von].push({ id: kante.nach, laenge: kante.laenge });
    nachbarn[kante.nach].push({ id: kante.von, laenge: kante.laenge });
  });

  return nachbarn;
}

// Ist diese Kante kürzer als die Luftlinie zwischen ihren Knoten?
// (0,5 m Spielraum für Rundungen.) Dann ist die Luftlinie keine sichere
// Schätzung mehr, und A* könnte einen zu langen Weg liefern.
function kuerzerAlsLuftlinie(daten, kante) {
  const luft = luftlinie(findeKnoten(daten, kante.von), findeKnoten(daten, kante.nach));
  return kante.laenge < luft - 0.5;
}

// Darf A* mit der Luftlinie benutzt werden? Ja, wenn KEINE Kante
// kürzer als die Luftlinie ist. (Wird für den Modus "Auto" gebraucht.)
function luftlinieIstSicher(daten) {
  return daten.kanten.every(function (kante) {
    return !kuerzerAlsLuftlinie(daten, kante);
  });
}

// Prüft die Daten auf typische Tippfehler und gibt Warnungen in der
// Konsole aus. Sehr nützlich, wenn du später die echten Daten einträgst!
// Gibt true zurück, wenn alles in Ordnung ist.
function pruefeDaten(daten) {
  let ok = true;
  const gesehen = {};

  daten.knoten.forEach(function (k) {
    if (!findeStockwerk(daten, k.stockwerk)) {
      console.warn("Knoten " + k.id + " hat ein unbekanntes Stockwerk:", k.stockwerk);
      ok = false;
    }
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
    } else if (gesehen[kante.von] && gesehen[kante.nach] && kuerzerAlsLuftlinie(daten, kante)) {
      console.warn("Kante Nr. " + i + " ist kürzer als die Luftlinie. " +
        "Dann findet A* evtl. nicht den kürzesten Weg (Auto nimmt deshalb Dijkstra):", kante);
      ok = false;
    }
  });

  // Rundgänge: jede Station muss ein echter Ort sein – und offen
  (daten.rundgaenge || []).forEach(function (r) {
    r.stationen.forEach(function (id) {
      if (!gesehen[id]) {
        console.warn("Rundgang " + r.id + ": unbekannte Station:", id);
        ok = false;
      } else if (findeKnoten(daten, id).gesperrt) {
        console.warn("Rundgang " + r.id + ": Station ohne Zutritt für Besucher:", id);
        ok = false;
      }
    });
  });

  return ok;
}
