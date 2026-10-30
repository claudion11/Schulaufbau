// =====================================================================
// data.js – Gebäudedaten Oskar-von-Miller-Gymnasium (NUR Daten!)
// ---------------------------------------------------------------------
// Das Gebäude ist ein GRAPH:
//   - knoten: Orte (Räume, Flurkreuzungen, Treppen, Aufzüge, Eingänge)
//   - kanten: begehbare Verbindungen zwischen zwei Knoten, Länge in Metern
//
// Koordinaten x/y in METERN, gemessen ab der linken oberen Ecke des
// Grundriss-Bildes. x wächst nach rechts, y nach UNTEN.
// Tipp: Haken bei "Graph zeigen" setzen und in den Plan tippen –
// dann zeigt die App die x/y-Werte der angetippten Stelle an.
//
// Erlaubte Typen: "raum", "flur", "treppe", "aufzug", "eingang"
//
// Stockwerke: "nummer" wird bei den Knoten benutzt (0 = EG, 1 = 1. Stock ...),
// "name" erscheint in der Anleitung, "kurz" auf den Stockwerk-Knöpfen.
// "bild" ist der Grundriss als Hintergrund; bildBreite/bildHoehe = Größe
// des Bildes in Metern (Bildbreite in Pixeln geteilt durch Pixel pro Meter).
//
// Barrierefrei: Ist die Option an, sind alle Knoten vom Typ "treppe"
// gesperrt. Gibt es woanders Stufen, schreibe bei der Kante
// stufen: true  dazu – dann ist auch sie gesperrt.
//
// Für A* wichtig: Eine Kante darf nie KÜRZER sein als die Luftlinie
// zwischen ihren beiden Knoten (sonst warnt die Konsole).
//
// ---------------------------------------------------------------------
// STAND: ENTWURF, aus dem Architektenplan abgelesen (braun-architekten.de)
//   - Der Plan hat KEINE Raumnummern. Die ids (W1, O3, CH1 ...) sind
//     ausgedacht. Bitte durch die echten Raumnummern ersetzen!
//   - Maßstab geschätzt über die Raumflächen im Plan: 12,5 px = 1 m.
//   - Längen = Luftlinie (aufgerundet). Echte Wege sind etwas länger.
//   - Unsicher und im Gebäude zu prüfen: alles mit "(vermutet)",
//     die Tür zwischen Mensa und Aula, Lage der Eingänge und WCs.
//   - 2. OG: nur der Westflügel, abgelesen vom Flucht- und Rettungsplan
//     (Foto, entzerrt auf den EG-Plan). Raumnummern von dort:
//     "OG2_OVM_15" -> "215" (so stehen sie auch im Stundenplan).
//   - 1. OG fehlt noch: Die Treppe Nordwest führt deshalb direkt vom EG
//     ins 2. OG. Aufzüge im 2. OG sind auf dem Foto nicht zu sehen.
// =====================================================================

const GEBAEUDE = {
  stockwerke: [
    { nummer: 0, name: "Erdgeschoss", kurz: "EG",
      bild: "plaene/grundriss_eg.jpg", bildBreite: 145.3, bildHoehe: 160 },
    { nummer: 2, name: "2. Stock", kurz: "2. OG",
      bild: "plaene/grundriss_og2.jpg", bildBreite: 145.3, bildHoehe: 160 }
  ],

  knoten: [

    // --- Westflügel ---
    { id: "F_NW",   name: "Eingangshalle Nordwest", typ: "flur", stockwerk: 0, x: 32.0, y: 37.6 },
    { id: "F_W1",   name: "Flur West 1", typ: "flur", stockwerk: 0, x: 29.6, y: 48.0 },
    { id: "F_W2",   name: "Flur West 2", typ: "flur", stockwerk: 0, x: 29.8, y: 57.6 },
    { id: "F_W3",   name: "Flur West 3", typ: "flur", stockwerk: 0, x: 30.6, y: 67.2 },
    { id: "F_W4",   name: "Flur West 4", typ: "flur", stockwerk: 0, x: 32.4, y: 76.8 },
    { id: "F_W5",   name: "Flur West 5", typ: "flur", stockwerk: 0, x: 34.8, y: 86.4 },
    { id: "F_W6",   name: "Flur West 6", typ: "flur", stockwerk: 0, x: 37.2, y: 95.2 },
    { id: "F_W7",   name: "Flur West 7", typ: "flur", stockwerk: 0, x: 40.4, y: 104.0 },
    { id: "E_W",    name: "Eingang West (Siegfriedstraße)", typ: "eingang", stockwerk: 0, x: 25.4, y: 43.6 },
    { id: "E_W2",   name: "Seiteneingang West", typ: "eingang", stockwerk: 0, x: 30.8, y: 84.8 },
    { id: "H_NW",   name: "Ausgang Hof Nordwest", typ: "eingang", stockwerk: 0, x: 40.8, y: 43.6 },
    { id: "T_NW",   name: "Treppe Nordwest", typ: "treppe", stockwerk: 0, x: 36.4, y: 42.8 },
    { id: "MU1",    name: "Musiksaal (96 m²)", typ: "raum", stockwerk: 0, x: 28.0, y: 29.6 },
    { id: "MU2",    name: "Musik-/Mehrzweckraum (129 m²)", typ: "raum", stockwerk: 0, x: 42.0, y: 29.6 },
    { id: "MUNR",   name: "Musik-Nebenraum", typ: "raum", stockwerk: 0, x: 24.4, y: 36.8 },
    { id: "R79",    name: "Raum 79 m² (Nordwest)", typ: "raum", stockwerk: 0, x: 41.6, y: 37.2 },
    { id: "W1",     name: "Klassenzimmer West 1 (60 m²)", typ: "raum", stockwerk: 0, x: 34.8, y: 50.4 },
    { id: "WC_W",   name: "WC Schülerinnen", typ: "raum", stockwerk: 0, x: 34.4, y: 57.8 },
    { id: "W2",     name: "Klassenzimmer West 2 (68 m²)", typ: "raum", stockwerk: 0, x: 35.6, y: 64.0 },
    { id: "W3",     name: "Klassenzimmer West 3 (68 m²)", typ: "raum", stockwerk: 0, x: 37.6, y: 74.0 },
    { id: "W4",     name: "Klassenzimmer West 4 (64 m²)", typ: "raum", stockwerk: 0, x: 40.0, y: 84.0 },
    { id: "W5",     name: "Klassenzimmer West 5 (62 m²)", typ: "raum", stockwerk: 0, x: 42.8, y: 93.2 },
    { id: "W6",     name: "Klassenzimmer West 6 (52 m²)", typ: "raum", stockwerk: 0, x: 45.2, y: 101.6 },
    { id: "WC_B",   name: "WC barrierefrei", typ: "raum", stockwerk: 0, x: 47.2, y: 105.0 },

    // --- Südwesten ---
    { id: "F_SW",   name: "Treppenhalle Südwest", typ: "flur", stockwerk: 0, x: 47.2, y: 112.0 },
    { id: "F_SW2",  name: "Flur zur Mensa", typ: "flur", stockwerk: 0, x: 57.6, y: 118.4 },
    { id: "F_SW3",  name: "Flur Südwest", typ: "flur", stockwerk: 0, x: 53.6, y: 126.4 },
    { id: "F_S1",   name: "Flur Süd", typ: "flur", stockwerk: 0, x: 59.6, y: 136.4 },
    { id: "F_T",    name: "Halle am Turm", typ: "flur", stockwerk: 0, x: 64.0, y: 134.4 },
    { id: "T_SW",   name: "Treppe Südwest", typ: "treppe", stockwerk: 0, x: 49.2, y: 115.2 },
    { id: "A_W",    name: "Aufzug West (vermutet)", typ: "aufzug", stockwerk: 0, x: 46.8, y: 110.0 },
    { id: "T_T",    name: "Treppe im Turm", typ: "treppe", stockwerk: 0, x: 68.4, y: 140.0 },
    { id: "E_T",    name: "Eingang Turm (Süd)", typ: "eingang", stockwerk: 0, x: 69.0, y: 146.0 },
    { id: "DZ_THV", name: "Dienstzimmer Hausverwalter", typ: "raum", stockwerk: 0, x: 38.8, y: 116.4 },
    { id: "WC_L",   name: "WC Lehrer", typ: "raum", stockwerk: 0, x: 54.4, y: 120.4 },
    { id: "EH",     name: "Erste-Hilfe-Raum", typ: "raum", stockwerk: 0, x: 53.2, y: 139.2 },
    { id: "ES1",    name: "Elternsprechzimmer 1", typ: "raum", stockwerk: 0, x: 55.4, y: 141.8 },
    { id: "ES2",    name: "Elternsprechzimmer 2", typ: "raum", stockwerk: 0, x: 57.2, y: 145.0 },

    // --- Süden ---
    { id: "MENSA",  name: "Mensa / Aula (Westteil)", typ: "raum", stockwerk: 0, x: 74.4, y: 123.6 },
    { id: "AULA",   name: "Aula / Mensa (Ostteil)", typ: "raum", stockwerk: 0, x: 98.4, y: 110.8 },

    // --- Osten ---
    { id: "F_SO",   name: "Halle Südost", typ: "flur", stockwerk: 0, x: 110.4, y: 106.4 },
    { id: "F_O1",   name: "Flur Ost 1", typ: "flur", stockwerk: 0, x: 109.8, y: 98.0 },
    { id: "F_O2",   name: "Halle Ost (Zugang barrierefrei)", typ: "flur", stockwerk: 0, x: 108.0, y: 90.4 },
    { id: "F_O3",   name: "Flur Ost 3", typ: "flur", stockwerk: 0, x: 107.6, y: 80.8 },
    { id: "F_O4",   name: "Flur Ost 4", typ: "flur", stockwerk: 0, x: 106.4, y: 70.4 },
    { id: "F_O5",   name: "Flur Ost 5", typ: "flur", stockwerk: 0, x: 105.6, y: 60.8 },
    { id: "F_O6",   name: "Flur Ost 6", typ: "flur", stockwerk: 0, x: 104.8, y: 51.2 },
    { id: "F_O7",   name: "Flur Ost 7", typ: "flur", stockwerk: 0, x: 104.4, y: 41.6 },
    { id: "T_SO",   name: "Treppe Südost (rund)", typ: "treppe", stockwerk: 0, x: 112.4, y: 114.0 },
    { id: "E_SO",   name: "Eingang Südost", typ: "eingang", stockwerk: 0, x: 118.2, y: 116.4 },
    { id: "T_O",    name: "Treppe Ost", typ: "treppe", stockwerk: 0, x: 104.4, y: 90.8 },
    { id: "E_B",    name: "Zugang barrierefrei", typ: "eingang", stockwerk: 0, x: 102.6, y: 94.8 },
    { id: "A_O",    name: "Aufzug Ost (vermutet)", typ: "aufzug", stockwerk: 0, x: 105.8, y: 96.8 },
    { id: "WC_LI",  name: "WC Lehrerinnen", typ: "raum", stockwerk: 0, x: 115.2, y: 109.8 },
    { id: "KIOSK",  name: "Küche Pausenverkauf", typ: "raum", stockwerk: 0, x: 106.0, y: 101.2 },
    { id: "AM_DZ",  name: "Dienstzimmer (Ost)", typ: "raum", stockwerk: 0, x: 113.6, y: 84.0 },
    { id: "O1",     name: "Klassenzimmer Ost 1 (53 m²)", typ: "raum", stockwerk: 0, x: 111.6, y: 41.6 },
    { id: "O2",     name: "Klassenzimmer Ost 2 (62 m²)", typ: "raum", stockwerk: 0, x: 111.8, y: 50.0 },
    { id: "O3",     name: "Klassenzimmer Ost 3 (55 m²)", typ: "raum", stockwerk: 0, x: 112.2, y: 59.6 },
    { id: "O4",     name: "Klassenzimmer Ost 4 (55 m²)", typ: "raum", stockwerk: 0, x: 112.6, y: 67.6 },
    { id: "O5",     name: "Klassenzimmer Ost 5 (69 m²)", typ: "raum", stockwerk: 0, x: 113.0, y: 76.4 },

    // --- Norden ---
    { id: "F_NO",   name: "Halle Nordost", typ: "flur", stockwerk: 0, x: 106.4, y: 29.2 },
    { id: "F_N1",   name: "Flur Nord 1", typ: "flur", stockwerk: 0, x: 96.0, y: 27.6 },
    { id: "F_N2",   name: "Flur Nord 2", typ: "flur", stockwerk: 0, x: 87.6, y: 27.8 },
    { id: "T_NO",   name: "Treppe Nordost", typ: "treppe", stockwerk: 0, x: 109.2, y: 32.8 },
    { id: "T_N",    name: "Treppe Nord", typ: "treppe", stockwerk: 0, x: 87.0, y: 30.0 },
    { id: "WC_S",   name: "WC Schüler", typ: "raum", stockwerk: 0, x: 116.4, y: 37.6 },
    { id: "CH1",    name: "Chemie-Lehrsaal 1 (72 m²)", typ: "raum", stockwerk: 0, x: 96.4, y: 22.8 },
    { id: "CHN1",   name: "Chemie-Nebenraum 1 (50 m²)", typ: "raum", stockwerk: 0, x: 105.6, y: 22.8 },
    { id: "CH2",    name: "Chemie-Lehrsaal 2 (71 m²)", typ: "raum", stockwerk: 0, x: 114.8, y: 22.8 },
    { id: "KU",     name: "Kunstsaal / Mehrzweckraum", typ: "raum", stockwerk: 0, x: 92.8, y: 32.8 },
    { id: "CHN2",   name: "Chemie-Nebenraum 2 (33 m²)", typ: "raum", stockwerk: 0, x: 101.2, y: 32.8 },
    { id: "WERK",   name: "Werkstatt", typ: "raum", stockwerk: 0, x: 87.6, y: 25.0 },

    // ================= 2. STOCK (nur Westflügel) =================
    { id: "F2_NW",  name: "Halle 2. OG Nordwest", typ: "flur", stockwerk: 2, x: 32.0, y: 38.5 },
    { id: "T3",     name: "Treppe Nordwest", typ: "treppe", stockwerk: 2, x: 34.5, y: 45.5 },
    { id: "F2_1",   name: "Flur 2. OG West 1", typ: "flur", stockwerk: 2, x: 29.1, y: 48.0 },
    { id: "F2_2",   name: "Flur 2. OG West 2", typ: "flur", stockwerk: 2, x: 29.7, y: 57.0 },
    { id: "F2_3",   name: "Flur 2. OG West 3", typ: "flur", stockwerk: 2, x: 30.6, y: 66.8 },
    { id: "F2_4",   name: "Flur 2. OG West 4", typ: "flur", stockwerk: 2, x: 31.7, y: 75.8 },
    { id: "F2_5",   name: "Flur 2. OG West 5", typ: "flur", stockwerk: 2, x: 33.1, y: 84.7 },
    { id: "F2_6",   name: "Flur 2. OG West 6", typ: "flur", stockwerk: 2, x: 34.7, y: 93.7 },
    { id: "F2_7",   name: "Flur 2. OG West 7", typ: "flur", stockwerk: 2, x: 36.5, y: 103.0 },
    { id: "215",    name: "Kunst-Fachlehrsaal 1", typ: "raum", stockwerk: 2, x: 28.5, y: 29.1 },
    { id: "216",    name: "Kunst-Fachlehrsaal 2", typ: "raum", stockwerk: 2, x: 42.6, y: 30.2 },
    { id: "217",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 42.0, y: 40.2 },
    { id: "214.1",  name: "Kunst-Nebenraum", typ: "raum", stockwerk: 2, x: 24.8, y: 39.4 },
    { id: "218",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 34.3, y: 52.4 },
    { id: "WC2_H",  name: "WC Herren (2. OG)", typ: "raum", stockwerk: 2, x: 34.1, y: 59.1 },
    { id: "221",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 35.1, y: 67.7 },
    { id: "222",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 36.3, y: 78.3 },
    { id: "223",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 37.4, y: 88.0 },
    { id: "224",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 38.8, y: 96.9 },
    { id: "225",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 41.5, y: 106.6 }
  ],

  // Kanten gelten in BEIDE Richtungen.
  kanten: [

    // Westflügel
    { von: "F_NW", nach: "E_W", laenge: 9 },
    { von: "F_NW", nach: "H_NW", laenge: 11 },
    { von: "F_NW", nach: "T_NW", laenge: 7 },
    { von: "F_NW", nach: "MU1", laenge: 9 },
    { von: "F_NW", nach: "MU2", laenge: 13 },
    { von: "F_NW", nach: "MUNR", laenge: 8 },
    { von: "F_NW", nach: "R79", laenge: 10 },
    { von: "F_NW", nach: "F_W1", laenge: 11 },
    { von: "F_W1", nach: "W1", laenge: 6 },
    { von: "F_W1", nach: "F_W2", laenge: 10 },
    { von: "F_W2", nach: "WC_W", laenge: 5 },
    { von: "F_W2", nach: "F_W3", laenge: 10 },
    { von: "F_W3", nach: "W2", laenge: 6 },
    { von: "F_W3", nach: "F_W4", laenge: 10 },
    { von: "F_W4", nach: "W3", laenge: 6 },
    { von: "F_W4", nach: "F_W5", laenge: 10 },
    { von: "F_W5", nach: "W4", laenge: 6 },
    { von: "F_W5", nach: "E_W2", laenge: 5 },
    { von: "F_W5", nach: "F_W6", laenge: 10 },
    { von: "F_W6", nach: "W5", laenge: 6 },
    { von: "F_W6", nach: "F_W7", laenge: 10 },
    { von: "F_W7", nach: "W6", laenge: 6 },
    { von: "F_W7", nach: "WC_B", laenge: 7 },
    { von: "F_W7", nach: "F_SW", laenge: 11 },

    // Südwesten, Mensa und Turm
    { von: "F_SW", nach: "T_SW", laenge: 4 },
    { von: "F_SW", nach: "A_W", laenge: 3 },
    { von: "F_SW", nach: "DZ_THV", laenge: 10 },
    { von: "F_SW", nach: "F_SW2", laenge: 13 },
    { von: "F_SW", nach: "F_SW3", laenge: 16 },
    { von: "F_SW2", nach: "WC_L", laenge: 4 },
    { von: "F_SW2", nach: "MENSA", laenge: 18 },
    { von: "F_SW3", nach: "F_S1", laenge: 12 },
    { von: "F_S1", nach: "EH", laenge: 7 },
    { von: "F_S1", nach: "ES1", laenge: 7 },
    { von: "F_S1", nach: "ES2", laenge: 9 },
    { von: "F_S1", nach: "F_T", laenge: 5 },
    { von: "F_T", nach: "T_T", laenge: 8 },
    { von: "F_T", nach: "E_T", laenge: 13 },
    { von: "F_T", nach: "MENSA", laenge: 15 },
    // unsicher: gibt es hier eine offene Tür zwischen Mensa und Aula?
    { von: "MENSA", nach: "AULA", laenge: 28 },
    { von: "AULA", nach: "F_SO", laenge: 13 },

    // Osten
    { von: "F_SO", nach: "T_SO", laenge: 8 },
    { von: "F_SO", nach: "E_SO", laenge: 13 },
    { von: "F_SO", nach: "WC_LI", laenge: 6 },
    { von: "F_SO", nach: "F_O1", laenge: 9 },
    { von: "F_O1", nach: "KIOSK", laenge: 5 },
    { von: "F_O1", nach: "F_O2", laenge: 8 },
    { von: "F_O2", nach: "T_O", laenge: 4 },
    { von: "F_O2", nach: "E_B", laenge: 7 },
    { von: "F_O2", nach: "A_O", laenge: 7 },
    { von: "F_O2", nach: "F_O3", laenge: 10 },
    { von: "F_O3", nach: "AM_DZ", laenge: 7 },
    { von: "F_O3", nach: "O5", laenge: 7 },
    { von: "F_O3", nach: "F_O4", laenge: 11 },
    { von: "F_O4", nach: "O4", laenge: 7 },
    { von: "F_O4", nach: "F_O5", laenge: 10 },
    { von: "F_O5", nach: "O3", laenge: 7 },
    { von: "F_O5", nach: "F_O6", laenge: 10 },
    { von: "F_O6", nach: "O2", laenge: 8 },
    { von: "F_O6", nach: "F_O7", laenge: 10 },
    { von: "F_O7", nach: "O1", laenge: 8 },
    { von: "F_O7", nach: "F_NO", laenge: 13 },

    // Norden
    { von: "F_NO", nach: "WC_S", laenge: 14 },
    { von: "F_NO", nach: "T_NO", laenge: 5 },
    { von: "F_NO", nach: "CH2", laenge: 11 },
    { von: "F_NO", nach: "CHN1", laenge: 7 },
    { von: "F_NO", nach: "F_N1", laenge: 11 },
    { von: "F_N1", nach: "CH1", laenge: 5 },
    { von: "F_N1", nach: "KU", laenge: 7 },
    { von: "F_N1", nach: "CHN2", laenge: 8 },
    { von: "F_N1", nach: "F_N2", laenge: 9 },
    { von: "F_N2", nach: "T_N", laenge: 3 },
    { von: "F_N2", nach: "WERK", laenge: 3 },

    // 2. Stock (Westflügel)
    { von: "F2_NW", nach: "T3", laenge: 8 },
    { von: "F2_NW", nach: "215", laenge: 11 },
    { von: "F2_NW", nach: "216", laenge: 14 },
    { von: "F2_NW", nach: "217", laenge: 11 },
    { von: "F2_NW", nach: "214.1", laenge: 8 },
    { von: "F2_NW", nach: "F2_1", laenge: 10 },
    { von: "F2_1", nach: "218", laenge: 7 },
    { von: "F2_1", nach: "F2_2", laenge: 10 },
    { von: "F2_2", nach: "WC2_H", laenge: 5 },
    { von: "F2_2", nach: "F2_3", laenge: 10 },
    { von: "F2_3", nach: "221", laenge: 5 },
    { von: "F2_3", nach: "F2_4", laenge: 10 },
    { von: "F2_4", nach: "222", laenge: 6 },
    { von: "F2_4", nach: "F2_5", laenge: 10 },
    { von: "F2_5", nach: "223", laenge: 6 },
    { von: "F2_5", nach: "F2_6", laenge: 10 },
    { von: "F2_6", nach: "224", laenge: 6 },
    { von: "F2_6", nach: "F2_7", laenge: 10 },
    { von: "F2_7", nach: "225", laenge: 7 },

    // Treppe Nordwest: EG <-> 2. OG (zwei Stockwerke, deshalb "gefühlt" 24 m).
    // Sobald das 1. OG eingetragen ist: hier einen Knoten im 1. OG dazwischen setzen.
    { von: "T_NW", nach: "T3", laenge: 24 }
  ]
};
