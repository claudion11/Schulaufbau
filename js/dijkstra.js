// =====================================================================
// dijkstra.js – Kürzester Weg mit dem Dijkstra-Algorithmus
// ---------------------------------------------------------------------
// IDEE:
//   Wir breiten uns vom Start aus wie eine Welle aus. Wir merken uns für
//   jeden Knoten die bisher kürzeste bekannte Entfernung vom Start.
//   In jedem Schritt nehmen wir den noch nicht fertigen Knoten mit der
//   KLEINSTEN Entfernung. Für diesen Knoten ist sicher, dass es keinen
//   kürzeren Weg mehr geben kann (alle Längen sind positiv).
//   Von ihm aus prüfen wir alle Nachbarn: Ist der Weg über ihn kürzer
//   als das, was wir bisher für den Nachbarn kannten? Dann merken wir
//   uns die neue Entfernung und den "Vorgänger".
//   Sobald das Ziel fertig ist, gehen wir die Vorgänger rückwärts ab
//   und erhalten den Weg.
// =====================================================================

// Parameter:
//   daten   – das GEBAEUDE-Objekt aus data.js
//   startId – id des Startknotens, z. B. "R001"
//   zielId  – id des Zielknotens, z. B. "R004"
//   optionen – z. B. { barrierefrei: true } (darf auch fehlen)
//
// Rückgabe:
//   { weg: ["R001", "K1", ...], laenge: 75, besucht: 6 }
//   oder null, wenn es keinen Weg gibt.
//   "besucht" = wie viele Knoten der Algorithmus fertig bearbeitet hat
//   (für den Vergleich mit A*).
function dijkstra(daten, startId, zielId, optionen) {
  // Ein festes Ziel ist nur ein Sonderfall von "nächster passender Knoten":
  // Es passt genau der Knoten mit dieser id.
  return dijkstraZumNaechsten(daten, startId, function (k) {
    return k.id === zielId;
  }, optionen);
}

// Wie dijkstra(), aber das Ziel ist der NÄCHSTE Knoten, für den
// passt(knoten) true ergibt – z. B. "irgendein WC".
//
// Warum geht das mit Dijkstra so einfach? Dijkstra macht Knoten in der
// Reihenfolge ihrer Entfernung vom Start "fertig". Der ERSTE passende
// Knoten, der fertig wird, ist deshalb automatisch der nächstgelegene.
// Man muss die Suche nur dort anhalten.
function dijkstraZumNaechsten(daten, startId, passt, optionen) {
  const nachbarn = erstelleNachbarliste(daten, optionen);

  // entfernung[id] = kürzeste bisher bekannte Entfernung vom Start
  // vorgaenger[id] = von welchem Knoten aus wir dorthin gekommen sind
  // fertig[id]     = true, wenn die Entfernung endgültig feststeht
  const entfernung = {};
  const vorgaenger = {};
  const fertig = {};

  // Am Anfang ist jeder Knoten "unendlich weit" weg – außer dem Start.
  daten.knoten.forEach(function (k) {
    entfernung[k.id] = Infinity;
    vorgaenger[k.id] = null;
    fertig[k.id] = false;
  });
  entfernung[startId] = 0;

  let besucht = 0;

  while (true) {
    // 1) Den noch nicht fertigen Knoten mit der kleinsten Entfernung suchen.
    //    (Einfache Variante: alle durchgehen. Für ein Schulgebäude mit ein
    //    paar hundert Knoten ist das schnell genug.)
    let aktuell = null;
    daten.knoten.forEach(function (k) {
      if (!fertig[k.id] && (aktuell === null || entfernung[k.id] < entfernung[aktuell])) {
        aktuell = k.id;
      }
    });

    // 2) Abbruch: Kein Knoten mehr übrig, oder der beste ist unerreichbar
    //    (Infinity). Dann gibt es keinen Weg zum Ziel.
    if (aktuell === null || entfernung[aktuell] === Infinity) {
      return null;
    }

    // 3) Diesen Knoten als fertig markieren.
    fertig[aktuell] = true;
    besucht++;

    // 4) Ziel erreicht? Dann sind wir fertig und bauen den Weg zusammen.
    if (passt(findeKnoten(daten, aktuell))) {
      return {
        weg: wegZurueckverfolgen(vorgaenger, aktuell),
        laenge: entfernung[aktuell],
        besucht: besucht
      };
    }

    // 5) Alle Nachbarn prüfen ("Kanten entspannen").
    nachbarn[aktuell].forEach(function (n) {
      if (fertig[n.id]) return; // schon endgültig – überspringen

      const neueEntfernung = entfernung[aktuell] + n.laenge;
      if (neueEntfernung < entfernung[n.id]) {
        entfernung[n.id] = neueEntfernung; // kürzerer Weg gefunden!
        vorgaenger[n.id] = aktuell;        // ... und zwar über "aktuell"
      }
    });
  }
}

// Geht vom Ziel aus die Vorgänger rückwärts bis zum Start und dreht
// die Liste dann um, damit sie vom Start zum Ziel geht.
function wegZurueckverfolgen(vorgaenger, zielId) {
  const weg = [];
  let id = zielId;
  while (id !== null) {
    weg.push(id);
    id = vorgaenger[id];
  }
  return weg.reverse();
}
