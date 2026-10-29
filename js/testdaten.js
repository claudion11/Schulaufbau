// =====================================================================
// testdaten.js – ERFUNDENE Testdaten (EG + 1. Stock)
// Zum Ausprobieren: in index.html "js/data.js" durch "js/testdaten.js" ersetzen.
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
// Stockwerke: "nummer" wird bei den Knoten benutzt (0 = EG, 1 = 1. Stock ...),
// "name" erscheint in der Anleitung, "kurz" auf den Stockwerk-Knöpfen.
//
// Treppen/Aufzüge: Für jedes Stockwerk gibt es einen eigenen Knoten
// (z. B. "T0" im EG, "T1" im 1. OG). Eine Kante zwischen ihnen
// verbindet die Stockwerke.
//
// Barrierefrei: Ist die Option an, sind alle Knoten vom Typ "treppe"
// gesperrt. Gibt es woanders Stufen (z. B. 2 Stufen vor einem Raum),
// schreibe bei der Kante  stufen: true  dazu – dann ist auch sie gesperrt.
//
// Für A* wichtig: Eine Kante darf nie KÜRZER sein als die Luftlinie
// zwischen ihren beiden Knoten (sonst warnt die Konsole).
//
// ACHTUNG: Das hier sind TESTDATEN (erfunden), nicht der echte Plan.
// =====================================================================

const GEBAEUDE = {
  stockwerke: [
    { nummer: 0, name: "Erdgeschoss", kurz: "EG" },
    { nummer: 1, name: "1. Stock",    kurz: "1. OG" }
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

    // --- Treppe und Aufzug (führen in den 1. Stock) ---
    { id: "T0", name: "Treppe Ost", typ: "treppe", stockwerk: 0, x: 80, y: 20 },
    { id: "A0", name: "Aufzug",     typ: "aufzug", stockwerk: 0, x: 70, y: 35 },

    // --- Absichtlich NICHT verbunden, um die Fehlermeldung zu testen ---
    { id: "R099", name: "Abstellraum (Test: kein Weg)", typ: "raum", stockwerk: 0, x: 90, y: 5 },

    // ================= 1. STOCK =================
    // Treppe und Aufzug liegen genau über denen im EG (gleiche x/y).
    { id: "T1", name: "Treppe Ost", typ: "treppe", stockwerk: 1, x: 80, y: 20 },
    { id: "A1", name: "Aufzug",     typ: "aufzug", stockwerk: 1, x: 70, y: 35 },

    { id: "K4", name: "Flur West 1. Stock",  typ: "flur", stockwerk: 1, x: 20, y: 20 },
    { id: "K5", name: "Flur Mitte 1. Stock", typ: "flur", stockwerk: 1, x: 45, y: 20 },
    { id: "K6", name: "Flur Ost 1. Stock",   typ: "flur", stockwerk: 1, x: 70, y: 20 },

    { id: "R101", name: "Chemiesaal",      typ: "raum", stockwerk: 1, x: 20, y: 5 },
    { id: "R102", name: "Kunstraum",       typ: "raum", stockwerk: 1, x: 45, y: 35 },
    { id: "R103", name: "Informatikraum",  typ: "raum", stockwerk: 1, x: 70, y: 5 },
    { id: "R104", name: "Musikraum",       typ: "raum", stockwerk: 1, x: 45, y: 5 }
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
    { von: "A0",   nach: "K3", laenge: 15 },

    // 1. Stock
    { von: "K4",   nach: "K5", laenge: 25 },
    { von: "K5",   nach: "K6", laenge: 25 },
    { von: "R101", nach: "K4", laenge: 15 },
    { von: "R102", nach: "K5", laenge: 15 },
    { von: "R103", nach: "K6", laenge: 15 },
    { von: "T1",   nach: "K6", laenge: 10 },
    { von: "A1",   nach: "K6", laenge: 15 },
    // Test für "Barrierefrei": vor dem Musikraum sind Stufen
    { von: "R104", nach: "K5", laenge: 15, stufen: true },

    // Zwischen den Stockwerken. Die "Länge" ist hier gefühlt: Eine Treppe
    // ist anstrengender als 3 m Flur, beim Aufzug kommt Wartezeit dazu.
    { von: "T0", nach: "T1", laenge: 12 },
    { von: "A0", nach: "A1", laenge: 20 }
  ]
};
