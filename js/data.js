// =====================================================================
// data.js – Gebäudedaten (NUR Daten, keine Logik!)
// ---------------------------------------------------------------------
// Das Gebäude ist ein GRAPH:
//   - knoten: Orte (Räume, Flurkreuzungen, Treppen, Aufzüge, Eingänge)
//   - kanten: begehbare Verbindungen zwischen zwei Knoten, Länge in Metern
//
// Koordinaten x/y: Position auf dem Grundriss (Einheit: Meter).
//   x wächst nach rechts, y wächst nach UNTEN (wie später im SVG).
//
// Erlaubte Typen: "raum", "flur", "treppe", "aufzug", "eingang"
//
// Treppen/Aufzüge: Für jedes Stockwerk gibt es einen eigenen Knoten
// (z. B. "T0" im EG, "T1" im 1. OG). Eine Kante zwischen ihnen
// verbindet die Stockwerke.
//
// ACHTUNG: Das hier sind TESTDATEN (erfunden), nicht der echte Plan.
// =====================================================================

const GEBAEUDE = {
  stockwerke: [
    { nummer: 0, name: "Erdgeschoss" }
  ],

  knoten: [
    // --- Flurkreuzungen (der Hauptflur verläuft waagrecht bei y = 20) ---
    { id: "K1", name: "Flur West",  typ: "flur", stockwerk: 0, x: 10, y: 20 },
    { id: "K2", name: "Flur Mitte", typ: "flur", stockwerk: 0, x: 40, y: 20 },
    { id: "K3", name: "Flur Ost",   typ: "flur", stockwerk: 0, x: 70, y: 20 },

    // --- Eingang ---
    { id: "E0", name: "Haupteingang", typ: "eingang", stockwerk: 0, x: 10, y: 35 },

    // --- Räume ---
    { id: "R001", name: "Sekretariat",  typ: "raum", stockwerk: 0, x: 10, y: 5 },
    { id: "R002", name: "Lehrerzimmer", typ: "raum", stockwerk: 0, x: 40, y: 5 },
    { id: "R003", name: "Bibliothek",   typ: "raum", stockwerk: 0, x: 40, y: 35 },
    { id: "R004", name: "Physiksaal",   typ: "raum", stockwerk: 0, x: 70, y: 5 },

    // --- Treppe und Aufzug (führen später in den 1. Stock) ---
    { id: "T0", name: "Treppe Ost", typ: "treppe", stockwerk: 0, x: 80, y: 20 },
    { id: "A0", name: "Aufzug",     typ: "aufzug", stockwerk: 0, x: 70, y: 35 },

    // --- Absichtlich NICHT verbunden, um die Fehlermeldung zu testen ---
    { id: "R099", name: "Abstellraum (Test: kein Weg)", typ: "raum", stockwerk: 0, x: 90, y: 5 }
  ],

  // Kanten gelten in BEIDE Richtungen (man kann hin und zurück gehen).
  kanten: [
    // Hauptflur
    { von: "K1", nach: "K2", laenge: 30 },
    { von: "K2", nach: "K3", laenge: 30 },

    // Räume, Eingang, Treppe, Aufzug an den Flur anschließen
    { von: "E0",   nach: "K1", laenge: 15 },
    { von: "R001", nach: "K1", laenge: 15 },
    { von: "R002", nach: "K2", laenge: 15 },
    { von: "R003", nach: "K2", laenge: 15 },
    { von: "R004", nach: "K3", laenge: 15 },
    { von: "T0",   nach: "K3", laenge: 10 },
    { von: "A0",   nach: "K3", laenge: 15 }
  ]
};
