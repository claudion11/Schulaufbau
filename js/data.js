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
// "plan" ist der Name des Grundrisses aus dem Ordner plaene/ (z. B. "eg"
// für plaene/grundriss_eg.js). planX/planY = linke obere Ecke in Metern,
// planBreite/planHoehe = Größe in Metern. Die App zeigt genau diesen Bereich.
// beschriften: true -> die App schreibt die Raumnummern in den Plan
// (für Stockwerke, deren Grundriss keine eigene Beschriftung hat).
// "kurz" bei einem Knoten = kurze Beschriftung im Plan (sonst die id).
//
// Kategorien ("Nächstes WC"): Knoten mit  kategorie: "wc"  gehören dazu.
// Die App sucht dann automatisch das nächstgelegene davon. Weitere
// Kategorien (z. B. "ausgang") einfach unten bei "kategorien" ergänzen.
// barrierefrei: true  bei einem Knoten heißt: rollstuhlgerecht (wird bei
// der Option "Barrierefrei" bevorzugt, z. B. das barrierefreie WC).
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
//   - Der Plan hat KEINE Raumnummern. Die ids (W1, MU1, ES1 ...) sind
//     ausgedacht. Bitte durch die echten Raumnummern ersetzen!
//   - Maßstab geschätzt über die Raumflächen im Plan: 12,5 px = 1 m
//     (bezogen auf das Bild in 1816 px Breite).
//   - Längen = Luftlinie (aufgerundet). Echte Wege sind etwas länger.
//   - Nur der Teil des Oskar-von-Miller-Gymnasiums: Westflügel, Mensa
//     (Westhälfte) und MINT-Tower. Der Ostteil gehört zum Max-Gymnasium.
//   - Für Besucher unwichtige Räume (Hausverwalter-Wohnung, Dienstzimmer,
//     Lehrer-WC) sind weggelassen. Die Schrift im EG-Plan ist entfernt,
//     die App schreibt die Raumnamen selbst ("kurz" bzw. id).
//   - Unsicher und im Gebäude zu prüfen: alles mit "(vermutet)",
//     Lage der Eingänge und WCs.
//   - 2. OG: nur der Westflügel, abgelesen vom Flucht- und Rettungsplan.
//     Grundriss = EG-Plan mit Beschriftungen vom 2. OG (die Wände liegen
//     übereinander; kleine Abweichungen möglich). Raumnummern vom Fluchtplan:
//     "OG2_OVM_15" -> "215" (so stehen sie auch im Stundenplan).
//   - 3. OG: Westflügel vom Fluchtplan ("OG3_OVM_22" -> "322"). Dort ist
//     neben dem Turm ein Aufzug eingezeichnet – damit ist der Aufzug im EG
//     bestätigt. Der Aufzug hält in jedem Stockwerk. Die Treppe im Turm
//     ist eine EIGENE Treppe (nicht die am Haupteingang); wo sie unten
//     ankommt, wissen wir noch nicht.
//   - 1. OG fehlt noch: Treppen und Aufzug führen deshalb direkt vom EG
//     ins 2./3. OG. Im 2. OG fehlt der Süden; den Aufzug-Halt dort haben
//     wir wie in EG und 3. OG ans Südende des Flurs gesetzt.
// =====================================================================

const GEBAEUDE = {
  // Schnellziele: "Nächstes ..." – die App sucht den nächstgelegenen Knoten
  // mit dieser kategorie.
  kategorien: [
    { id: "wc", name: "Nächstes WC", suchwoerter: "toilette klo" }
  ],

  stockwerke: [
    { nummer: 0, name: "Erdgeschoss", kurz: "EG",
      plan: "eg", planX: 18, planY: 18, planBreite: 74, planHoehe: 132, beschriften: true },
    { nummer: 2, name: "2. Stock", kurz: "2. OG",
      plan: "og2", planX: 18, planY: 18, planBreite: 74, planHoehe: 132, beschriften: true },
    { nummer: 3, name: "3. Stock", kurz: "3. OG",
      plan: "og3", planX: 18, planY: 18, planBreite: 74, planHoehe: 132, beschriften: true }
  ],

  knoten: [

    // --- Westflügel ---
    { id: "F_NW",   name: "Eingangshalle Nordwest", typ: "flur", stockwerk: 0, x: 32.0, y: 37.6 },
    { id: "F_W1",   name: "Flur West 1", typ: "flur", stockwerk: 0, x: 29.6, y: 48.0 },
    { id: "F_W2",   name: "Flur West 2", typ: "flur", stockwerk: 0, x: 29.8, y: 57.6 },
    { id: "F_W3",   name: "Flur West 3", typ: "flur", stockwerk: 0, x: 30.6, y: 67.2 },
    { id: "F_W4",   name: "Flur West 4", typ: "flur", stockwerk: 0, x: 32.4, y: 76.8 },
    { id: "F_W5",   name: "Flur West 5", typ: "flur", stockwerk: 0, x: 34.7, y: 86.4 },
    { id: "F_W6",   name: "Flur West 6", typ: "flur", stockwerk: 0, x: 37.2, y: 95.2 },
    { id: "F_W7",   name: "Flur West 7", typ: "flur", stockwerk: 0, x: 40.4, y: 104.0 },
    { id: "E_HAUPT", name: "Haupteingang", typ: "eingang", stockwerk: 0, x: 39.4, y: 121.0 },
    { id: "E_W2",   name: "Seiteneingang West", typ: "eingang", stockwerk: 0, x: 30.8, y: 84.8 },
    { id: "H_NW",   name: "Pausenhof-Eingang", typ: "eingang", stockwerk: 0, x: 40.8, y: 43.6 },
    { id: "T_NW",   name: "Treppe Nordwest", typ: "treppe", stockwerk: 0, x: 36.4, y: 42.8 },
    { id: "MU1",    name: "Musiksaal (96 m²)", kurz: "Musik 1", typ: "raum", stockwerk: 0, x: 28.0, y: 29.6 },
    { id: "MU2",    name: "Musik-/Mehrzweckraum (129 m²)", kurz: "Musik 2", typ: "raum", stockwerk: 0, x: 42.0, y: 29.6 },
    { id: "MUNR",   name: "Musik-Nebenraum", kurz: "Musik NR", typ: "raum", stockwerk: 0, x: 24.4, y: 36.8 },
    { id: "R79",    name: "Raum 79 m² (Nordwest)", typ: "raum", stockwerk: 0, x: 41.6, y: 37.2 },
    { id: "W1",     name: "Klassenzimmer West 1 (60 m²)", typ: "raum", stockwerk: 0, x: 34.8, y: 50.4 },
    { id: "WC_W",   name: "WC Schülerinnen", kurz: "WC", typ: "raum", kategorie: "wc", stockwerk: 0, x: 34.4, y: 57.8 },
    { id: "W2",     name: "Klassenzimmer West 2 (68 m²)", typ: "raum", stockwerk: 0, x: 35.6, y: 64.0 },
    { id: "W3",     name: "Klassenzimmer West 3 (68 m²)", typ: "raum", stockwerk: 0, x: 37.6, y: 74.0 },
    { id: "W4",     name: "Klassenzimmer West 4 (64 m²)", typ: "raum", stockwerk: 0, x: 40.0, y: 84.0 },
    { id: "W5",     name: "Klassenzimmer West 5 (62 m²)", typ: "raum", stockwerk: 0, x: 42.8, y: 93.2 },
    { id: "W6",     name: "Klassenzimmer West 6 (52 m²)", typ: "raum", stockwerk: 0, x: 45.2, y: 101.6 },
    { id: "WC_B",   name: "WC barrierefrei", kurz: "WC", typ: "raum", kategorie: "wc", barrierefrei: true, stockwerk: 0, x: 47.2, y: 105.0 },

    // --- Südwesten ---
    { id: "F_SW",   name: "Treppenhalle Südwest", typ: "flur", stockwerk: 0, x: 47.9, y: 112.8 },
    { id: "F_SW3",  name: "Gewölbehalle Süd", typ: "flur", stockwerk: 0, x: 53.4, y: 126.6 },
    { id: "F_S1",   name: "Flur Süd", typ: "flur", stockwerk: 0, x: 59.6, y: 136.4 },
    { id: "F_T",    name: "Halle am Turm", typ: "flur", stockwerk: 0, x: 64.0, y: 134.4 },
    { id: "T_SW",   name: "Treppe Südwest (am Haupteingang)", typ: "treppe", stockwerk: 0, x: 49.2, y: 115.2 },
    { id: "A_W",    name: "Aufzug (am Turm)", typ: "aufzug", stockwerk: 0, x: 46.8, y: 110.0 },
    { id: "T_T",    name: "Treppe im Turm", typ: "treppe", stockwerk: 0, x: 68.4, y: 140.0 },
    { id: "E_T",    name: "Eingang Turm (Süd)", typ: "eingang", stockwerk: 0, x: 69.0, y: 146.0 },
    { id: "EH",     name: "Erste-Hilfe-Raum", kurz: "Erste Hilfe", typ: "raum", stockwerk: 0, x: 53.2, y: 139.2 },
    { id: "ES1",    name: "Elternsprechzimmer 1", kurz: "Eltern 1", typ: "raum", stockwerk: 0, x: 55.4, y: 141.8 },
    { id: "ES2",    name: "Elternsprechzimmer 2", kurz: "Eltern 2", typ: "raum", stockwerk: 0, x: 57.2, y: 145.0 },

    // --- Süden ---
    { id: "MENSA",  name: "Mensa / Aula (Westteil)", kurz: "Mensa", typ: "raum", stockwerk: 0, x: 74.4, y: 123.6 },

    // --- MINT-Tower (Neubau im Hof; im EG nur die zwei Treppenhäuser) ---
    { id: "E_MINT",  name: "Eingang unter dem MINT-Tower (barrierefrei)", typ: "eingang", stockwerk: 0, x: 68.0, y: 26.0 },
    { id: "HOF",     name: "Pausenhof (beim MINT-Tower)", kurz: "Pausenhof", typ: "raum", stockwerk: 0, x: 68.0, y: 40.4 },
    { id: "MINT_TW", name: "MINT-Tower Treppenhaus West", typ: "treppe", stockwerk: 0, x: 57.8, y: 34.0 },
    { id: "MINT_A",  name: "MINT-Tower Aufzug", typ: "aufzug", stockwerk: 0, x: 60.6, y: 33.4 },
    { id: "MINT_TO", name: "MINT-Tower Treppenhaus Ost", typ: "treppe", stockwerk: 0, x: 74.8, y: 34.0 },

    // ================= 2. STOCK (nur Westflügel) =================
    { id: "F2_NW",  name: "Halle 2. OG Nordwest", typ: "flur", stockwerk: 2, x: 32.0, y: 37.6 },
    { id: "T3",     name: "Treppe Nordwest", typ: "treppe", stockwerk: 2, x: 36.4, y: 42.8 },
    { id: "F2_1",   name: "Flur 2. OG West 1", typ: "flur", stockwerk: 2, x: 29.6, y: 48.0 },
    { id: "F2_2",   name: "Flur 2. OG West 2", typ: "flur", stockwerk: 2, x: 29.8, y: 57.6 },
    { id: "F2_3",   name: "Flur 2. OG West 3", typ: "flur", stockwerk: 2, x: 30.6, y: 67.2 },
    { id: "F2_4",   name: "Flur 2. OG West 4", typ: "flur", stockwerk: 2, x: 32.4, y: 76.8 },
    { id: "F2_5",   name: "Flur 2. OG West 5", typ: "flur", stockwerk: 2, x: 34.7, y: 86.4 },
    { id: "F2_6",   name: "Flur 2. OG West 6", typ: "flur", stockwerk: 2, x: 37.2, y: 95.2 },
    { id: "F2_7",   name: "Flur 2. OG West 7", typ: "flur", stockwerk: 2, x: 40.4, y: 104.0 },
    { id: "215",    name: "Kunst-Fachlehrsaal 1", typ: "raum", stockwerk: 2, x: 28.0, y: 29.6 },
    { id: "216",    name: "Kunst-Fachlehrsaal 2", typ: "raum", stockwerk: 2, x: 42.0, y: 29.6 },
    { id: "217",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 41.6, y: 37.2 },
    { id: "214.1",  name: "Kunst-Nebenraum", typ: "raum", stockwerk: 2, x: 24.4, y: 36.8 },
    { id: "218",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 34.8, y: 50.4 },
    { id: "WC2_H",  name: "WC Herren (2. OG)", kurz: "WC H", typ: "raum", kategorie: "wc", stockwerk: 2, x: 34.4, y: 57.8 },
    { id: "221",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 35.6, y: 64.0 },
    { id: "222",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 37.6, y: 74.0 },
    { id: "223",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 40.0, y: 84.0 },
    { id: "224",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 42.8, y: 93.2 },
    { id: "A_2",    name: "Aufzug (am Turm)", typ: "aufzug", stockwerk: 2, x: 46.8, y: 110.0 },
    { id: "225",    name: "Klassenraum", typ: "raum", stockwerk: 2, x: 45.2, y: 101.6 },

    // ================= 3. STOCK (nur Westflügel) =================
    { id: "T3_3",  name: "Treppe Nordwest", typ: "treppe", stockwerk: 3, x: 36.4, y: 42.8 },
    { id: "F3_1",  name: "Flur 3. OG West 1", typ: "flur", stockwerk: 3, x: 29.6, y: 48.0 },
    { id: "F3_2",  name: "Flur 3. OG West 2", typ: "flur", stockwerk: 3, x: 29.8, y: 57.6 },
    { id: "F3_3",  name: "Flur 3. OG West 3", typ: "flur", stockwerk: 3, x: 30.6, y: 67.2 },
    { id: "F3_4",  name: "Flur 3. OG West 4", typ: "flur", stockwerk: 3, x: 32.4, y: 76.8 },
    { id: "F3_5",  name: "Flur 3. OG West 5", typ: "flur", stockwerk: 3, x: 34.7, y: 86.4 },
    { id: "F3_6",  name: "Flur 3. OG West 6", typ: "flur", stockwerk: 3, x: 37.2, y: 95.2 },
    { id: "F3_7",  name: "Flur 3. OG West 7", typ: "flur", stockwerk: 3, x: 40.4, y: 104.0 },
    { id: "F3_T",  name: "Flur 3. OG am Turm", typ: "flur", stockwerk: 3, x: 47.9, y: 112.8 },
    { id: "309",   name: "Turm (Treppenhaus)", typ: "treppe", stockwerk: 3, x: 49.2, y: 115.2 },
    { id: "A_3",   name: "Aufzug (am Turm)", typ: "aufzug", stockwerk: 3, x: 46.8, y: 110.0 },
    { id: "319",   name: "Klassen- und Kursraum", typ: "raum", stockwerk: 3, x: 34.8, y: 50.4 },
    { id: "WC3_D", name: "WC Damen (3. OG)", kurz: "WC D", typ: "raum", kategorie: "wc", stockwerk: 3, x: 34.4, y: 57.8 },
    { id: "322",   name: "Klassen- und Kursraum", typ: "raum", stockwerk: 3, x: 35.6, y: 64.0 },
    { id: "323",   name: "Klassen- und Kursraum", typ: "raum", stockwerk: 3, x: 37.6, y: 74.0 },
    { id: "324",   name: "Klassen- und Kursraum", typ: "raum", stockwerk: 3, x: 40.0, y: 84.0 },
    { id: "325",   name: "Klassen- und Kursraum", typ: "raum", stockwerk: 3, x: 42.8, y: 93.2 },
    { id: "326",   name: "Klassen- und Kursraum", typ: "raum", stockwerk: 3, x: 45.2, y: 101.6 },

    // ================= WEGPUNKTE =================
    // Automatisch berechnet (Pfadsuche auf dem Grundriss), damit die Route
    // um Wände herum und durch Türen führt statt quer durch die Mauer.
    // typ "flur" -> sie erscheinen nicht in der Suche.
    // Stockwerk 0
    { id: "w_F_NW_H_NW_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 36.01, y: 42.48 },
    { id: "w_F_NW_MU1_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 29.20, y: 32.27 },
    { id: "w_F_NW_MU2_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 36.35, y: 32.10 },
    { id: "w_F_NW_MUNR_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 29.20, y: 35.84 },
    { id: "w_F_NW_MUNR_2", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 25.46, y: 36.35 },
    { id: "w_F_NW_R79_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 36.69, y: 39.59 },
    { id: "w_F_NW_F_W1_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 30.22, y: 43.85 },
    { id: "w_F_W1_W1_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 31.07, y: 52.36 },
    { id: "w_F_W3_W2_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 33.12, y: 67.17 },
    { id: "w_F_W4_W3_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 34.14, y: 77.56 },
    { id: "w_F_W5_W4_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 36.35, y: 87.09 },
    { id: "w_F_W5_E_W2_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 31.07, y: 86.24 },
    { id: "w_F_W6_W5_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 38.91, y: 96.29 },
    { id: "w_F_W7_W6_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 42.65, y: 103.27 },
    { id: "w_F_W7_WC_B_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 42.48, y: 107.02 },
    { id: "w_F_W7_F_SW_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 45.89, y: 114.00 },
    { id: "w_E_HAUPT_F_SW_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 45.89, y: 118.25 },
    { id: "w_F_SW_A_W_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 45.21, y: 113.83 },
    { id: "w_F_SW_A_W_2", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 44.53, y: 110.76 },
    { id: "w_F_SW_A_W_3", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 46.23, y: 109.91 },
    { id: "w_F_SW_F_SW3_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 49.12, y: 121.15 },
    { id: "w_F_W7_A_W_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 42.48, y: 107.02 },
    { id: "w_F_W7_A_W_2", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 45.04, y: 107.53 },
    { id: "w_F_S1_EH_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 53.38, y: 139.37 },
    { id: "w_F_S1_ES1_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 55.93, y: 139.20 },
    { id: "w_F_S1_ES2_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 55.93, y: 139.20 },
    { id: "w_F_S1_F_T_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 63.43, y: 133.58 },
    { id: "w_F_T_T_T_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 64.62, y: 136.47 },
    { id: "w_F_T_T_T_2", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 64.62, y: 138.18 },
    { id: "w_F_T_T_T_3", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 65.81, y: 138.86 },
    { id: "w_F_T_T_T_4", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 67.68, y: 138.18 },
    { id: "w_F_T_E_T_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 64.62, y: 136.47 },
    { id: "w_F_T_E_T_2", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 63.26, y: 139.71 },
    { id: "w_F_T_E_T_3", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 69.05, y: 146.01 },
    { id: "w_HOF_MINT_TW_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 59.00, y: 37.55 },
    { id: "w_HOF_MINT_A_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 59.00, y: 37.55 },
    { id: "w_HOF_MINT_A_2", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 59.17, y: 31.25 },
    { id: "w_HOF_MINT_A_3", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 60.70, y: 32.27 },
    { id: "w_HOF_MINT_TO_1", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 73.98, y: 31.07 },
    { id: "w_HOF_MINT_TO_2", name: "Wegpunkt", typ: "flur", stockwerk: 0, x: 74.66, y: 32.27 },
    // Stockwerk 2
    { id: "w_F2_NW_215_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 29.20, y: 32.27 },
    { id: "w_F2_NW_216_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 36.35, y: 32.10 },
    { id: "w_F2_NW_217_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 36.69, y: 39.59 },
    { id: "w_F2_NW_214.1_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 29.20, y: 35.84 },
    { id: "w_F2_NW_214.1_2", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 25.46, y: 36.35 },
    { id: "w_F2_NW_F2_1_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 30.22, y: 43.85 },
    { id: "w_F2_1_218_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 31.07, y: 52.36 },
    { id: "w_F2_3_221_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 33.12, y: 67.17 },
    { id: "w_F2_4_222_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 34.14, y: 77.56 },
    { id: "w_F2_5_223_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 36.35, y: 87.09 },
    { id: "w_F2_6_224_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 38.91, y: 96.29 },
    { id: "w_F2_7_225_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 42.65, y: 103.27 },
    { id: "w_F2_7_A_2_1", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 42.48, y: 107.02 },
    { id: "w_F2_7_A_2_2", name: "Wegpunkt", typ: "flur", stockwerk: 2, x: 45.04, y: 107.53 },
    // Stockwerk 3
    { id: "w_T3_3_F3_1_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 30.05, y: 45.72 },
    { id: "w_F3_1_319_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 31.07, y: 52.36 },
    { id: "w_F3_3_322_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 33.12, y: 67.17 },
    { id: "w_F3_4_323_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 34.14, y: 77.56 },
    { id: "w_F3_5_324_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 36.35, y: 87.09 },
    { id: "w_F3_6_325_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 38.91, y: 96.29 },
    { id: "w_F3_7_326_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 42.65, y: 103.27 },
    { id: "w_F3_7_F3_T_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 45.89, y: 114.00 },
    { id: "w_F3_T_A_3_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 45.21, y: 113.83 },
    { id: "w_F3_T_A_3_2", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 44.53, y: 110.76 },
    { id: "w_F3_T_A_3_3", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 46.23, y: 109.91 },
    { id: "w_F3_7_A_3_1", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 42.48, y: 107.02 },
    { id: "w_F3_7_A_3_2", name: "Wegpunkt", typ: "flur", stockwerk: 3, x: 45.04, y: 107.53 }
  ],

  // Kanten gelten in BEIDE Richtungen.
  kanten: [

    // Westflügel
    { von: "F_NW", nach: "w_F_NW_H_NW_1", laenge: 7 },
    { von: "w_F_NW_H_NW_1", nach: "H_NW", laenge: 5 },
    { von: "F_NW", nach: "T_NW", laenge: 7 },
    { von: "F_NW", nach: "w_F_NW_MU1_1", laenge: 7 },
    { von: "w_F_NW_MU1_1", nach: "MU1", laenge: 3 },
    { von: "F_NW", nach: "w_F_NW_MU2_1", laenge: 8 },
    { von: "w_F_NW_MU2_1", nach: "MU2", laenge: 7 },
    { von: "F_NW", nach: "w_F_NW_MUNR_1", laenge: 4 },
    { von: "w_F_NW_MUNR_1", nach: "w_F_NW_MUNR_2", laenge: 4 },
    { von: "w_F_NW_MUNR_2", nach: "MUNR", laenge: 2 },
    { von: "F_NW", nach: "w_F_NW_R79_1", laenge: 6 },
    { von: "w_F_NW_R79_1", nach: "R79", laenge: 6 },
    { von: "F_NW", nach: "w_F_NW_F_W1_1", laenge: 7 },
    { von: "w_F_NW_F_W1_1", nach: "F_W1", laenge: 5 },
    { von: "F_W1", nach: "w_F_W1_W1_1", laenge: 5 },
    { von: "w_F_W1_W1_1", nach: "W1", laenge: 5 },
    { von: "F_W1", nach: "F_W2", laenge: 10 },
    { von: "F_W2", nach: "WC_W", laenge: 5 },
    { von: "F_W2", nach: "F_W3", laenge: 10 },
    { von: "F_W3", nach: "w_F_W3_W2_1", laenge: 3 },
    { von: "w_F_W3_W2_1", nach: "W2", laenge: 5 },
    { von: "F_W3", nach: "F_W4", laenge: 10 },
    { von: "F_W4", nach: "w_F_W4_W3_1", laenge: 2 },
    { von: "w_F_W4_W3_1", nach: "W3", laenge: 5 },
    { von: "F_W4", nach: "F_W5", laenge: 10 },
    { von: "F_W5", nach: "w_F_W5_W4_1", laenge: 2 },
    { von: "w_F_W5_W4_1", nach: "W4", laenge: 5 },
    // Seiteneingang West: Außentreppe
    { von: "F_W5", nach: "w_F_W5_E_W2_1", laenge: 4 },
    { von: "w_F_W5_E_W2_1", nach: "E_W2", laenge: 2, stufen: true },
    { von: "F_W5", nach: "F_W6", laenge: 10 },
    { von: "F_W6", nach: "w_F_W6_W5_1", laenge: 3 },
    { von: "w_F_W6_W5_1", nach: "W5", laenge: 5 },
    { von: "F_W6", nach: "F_W7", laenge: 10 },
    { von: "F_W7", nach: "w_F_W7_W6_1", laenge: 3 },
    { von: "w_F_W7_W6_1", nach: "W6", laenge: 4 },
    { von: "F_W7", nach: "w_F_W7_WC_B_1", laenge: 4 },
    { von: "w_F_W7_WC_B_1", nach: "WC_B", laenge: 6 },
    { von: "F_W7", nach: "w_F_W7_F_SW_1", laenge: 12 },
    { von: "w_F_W7_F_SW_1", nach: "F_SW", laenge: 3 },

    // Südwesten, Mensa und Turm
    // Haupteingang: Windfang neben dem Dienstzimmer THV, mit Stufen
    { von: "E_HAUPT", nach: "w_E_HAUPT_F_SW_1", laenge: 8, stufen: true },
    { von: "w_E_HAUPT_F_SW_1", nach: "F_SW", laenge: 6 },
    { von: "F_SW", nach: "T_SW", laenge: 4 },
    { von: "F_SW", nach: "w_F_SW_A_W_1", laenge: 3 },
    { von: "w_F_SW_A_W_1", nach: "w_F_SW_A_W_2", laenge: 4 },
    { von: "w_F_SW_A_W_2", nach: "w_F_SW_A_W_3", laenge: 2 },
    { von: "w_F_SW_A_W_3", nach: "A_W", laenge: 1 },
    { von: "F_SW", nach: "w_F_SW_F_SW3_1", laenge: 9 },
    { von: "w_F_SW_F_SW3_1", nach: "F_SW3", laenge: 7 },
    { von: "F_SW3", nach: "F_S1", laenge: 12 },
    { von: "F_W7", nach: "w_F_W7_A_W_1", laenge: 4 },
    { von: "w_F_W7_A_W_1", nach: "w_F_W7_A_W_2", laenge: 3 },
    { von: "w_F_W7_A_W_2", nach: "A_W", laenge: 4 },
    { von: "F_S1", nach: "w_F_S1_EH_1", laenge: 7 },
    { von: "w_F_S1_EH_1", nach: "EH", laenge: 1 },
    { von: "F_S1", nach: "w_F_S1_ES1_1", laenge: 5 },
    { von: "w_F_S1_ES1_1", nach: "ES1", laenge: 3 },
    { von: "F_S1", nach: "w_F_S1_ES2_1", laenge: 5 },
    { von: "w_F_S1_ES2_1", nach: "ES2", laenge: 6 },
    { von: "F_S1", nach: "w_F_S1_F_T_1", laenge: 5 },
    { von: "w_F_S1_F_T_1", nach: "F_T", laenge: 1 },
    { von: "F_T", nach: "w_F_T_T_T_1", laenge: 3 },
    { von: "w_F_T_T_T_1", nach: "w_F_T_T_T_2", laenge: 2 },
    { von: "w_F_T_T_T_2", nach: "w_F_T_T_T_3", laenge: 2 },
    { von: "w_F_T_T_T_3", nach: "w_F_T_T_T_4", laenge: 2 },
    { von: "w_F_T_T_T_4", nach: "T_T", laenge: 2 },
    // Eingang Turm: Außentreppe
    { von: "F_T", nach: "w_F_T_E_T_1", laenge: 3 },
    { von: "w_F_T_E_T_1", nach: "w_F_T_E_T_2", laenge: 4 },
    { von: "w_F_T_E_T_2", nach: "w_F_T_E_T_3", laenge: 9 },
    { von: "w_F_T_E_T_3", nach: "E_T", laenge: 1, stufen: true },
    { von: "F_T", nach: "MENSA", laenge: 15 },

    // Barrierefreier Zugang: von der Karl-Theodor-Straße durch den Eingang
    // unter dem MINT-Tower in den Pausenhof, dann durch den Pausenhof-Eingang
    // ins Gebäude. Von dort auch zu den Treppenhäusern des MINT-Towers.
    { von: "E_MINT", nach: "HOF", laenge: 15 },
    { von: "H_NW", nach: "HOF", laenge: 28 },
    { von: "HOF", nach: "w_HOF_MINT_TW_1", laenge: 10 },
    { von: "w_HOF_MINT_TW_1", nach: "MINT_TW", laenge: 4 },
    { von: "HOF", nach: "w_HOF_MINT_A_1", laenge: 10 },
    { von: "w_HOF_MINT_A_1", nach: "w_HOF_MINT_A_2", laenge: 7 },
    { von: "w_HOF_MINT_A_2", nach: "w_HOF_MINT_A_3", laenge: 2 },
    { von: "w_HOF_MINT_A_3", nach: "MINT_A", laenge: 2 },
    { von: "HOF", nach: "w_HOF_MINT_TO_1", laenge: 12 },
    { von: "w_HOF_MINT_TO_1", nach: "w_HOF_MINT_TO_2", laenge: 2 },
    { von: "w_HOF_MINT_TO_2", nach: "MINT_TO", laenge: 2 },

    // 2. Stock (Westflügel)
    { von: "F2_NW", nach: "T3", laenge: 7 },
    { von: "F2_NW", nach: "w_F2_NW_215_1", laenge: 7 },
    { von: "w_F2_NW_215_1", nach: "215", laenge: 3 },
    { von: "F2_NW", nach: "w_F2_NW_216_1", laenge: 8 },
    { von: "w_F2_NW_216_1", nach: "216", laenge: 7 },
    { von: "F2_NW", nach: "w_F2_NW_217_1", laenge: 6 },
    { von: "w_F2_NW_217_1", nach: "217", laenge: 6 },
    { von: "F2_NW", nach: "w_F2_NW_214.1_1", laenge: 4 },
    { von: "w_F2_NW_214.1_1", nach: "w_F2_NW_214.1_2", laenge: 4 },
    { von: "w_F2_NW_214.1_2", nach: "214.1", laenge: 2 },
    { von: "F2_NW", nach: "w_F2_NW_F2_1_1", laenge: 7 },
    { von: "w_F2_NW_F2_1_1", nach: "F2_1", laenge: 5 },
    { von: "F2_1", nach: "w_F2_1_218_1", laenge: 5 },
    { von: "w_F2_1_218_1", nach: "218", laenge: 5 },
    { von: "F2_1", nach: "F2_2", laenge: 10 },
    { von: "F2_2", nach: "WC2_H", laenge: 5 },
    { von: "F2_2", nach: "F2_3", laenge: 10 },
    { von: "F2_3", nach: "w_F2_3_221_1", laenge: 3 },
    { von: "w_F2_3_221_1", nach: "221", laenge: 5 },
    { von: "F2_3", nach: "F2_4", laenge: 10 },
    { von: "F2_4", nach: "w_F2_4_222_1", laenge: 2 },
    { von: "w_F2_4_222_1", nach: "222", laenge: 5 },
    { von: "F2_4", nach: "F2_5", laenge: 10 },
    { von: "F2_5", nach: "w_F2_5_223_1", laenge: 2 },
    { von: "w_F2_5_223_1", nach: "223", laenge: 5 },
    { von: "F2_5", nach: "F2_6", laenge: 10 },
    { von: "F2_6", nach: "w_F2_6_224_1", laenge: 3 },
    { von: "w_F2_6_224_1", nach: "224", laenge: 5 },
    { von: "F2_6", nach: "F2_7", laenge: 10 },
    { von: "F2_7", nach: "w_F2_7_225_1", laenge: 3 },
    { von: "w_F2_7_225_1", nach: "225", laenge: 4 },
    { von: "F2_7", nach: "w_F2_7_A_2_1", laenge: 4 },
    { von: "w_F2_7_A_2_1", nach: "w_F2_7_A_2_2", laenge: 3 },
    { von: "w_F2_7_A_2_2", nach: "A_2", laenge: 4 },

    // Treppe Nordwest: EG <-> 2. OG (zwei Stockwerke, deshalb "gefühlt" 24 m).
    // Sobald das 1. OG eingetragen ist: hier einen Knoten im 1. OG dazwischen setzen.
    { von: "T_NW", nach: "T3", laenge: 24 },

    // 3. Stock (Westflügel)
    { von: "T3_3", nach: "w_T3_3_F3_1_1", laenge: 7 },
    { von: "w_T3_3_F3_1_1", nach: "F3_1", laenge: 3 },
    { von: "F3_1", nach: "w_F3_1_319_1", laenge: 5 },
    { von: "w_F3_1_319_1", nach: "319", laenge: 5 },
    { von: "F3_1", nach: "F3_2", laenge: 10 },
    { von: "F3_2", nach: "WC3_D", laenge: 5 },
    { von: "F3_2", nach: "F3_3", laenge: 10 },
    { von: "F3_3", nach: "w_F3_3_322_1", laenge: 3 },
    { von: "w_F3_3_322_1", nach: "322", laenge: 5 },
    { von: "F3_3", nach: "F3_4", laenge: 10 },
    { von: "F3_4", nach: "w_F3_4_323_1", laenge: 2 },
    { von: "w_F3_4_323_1", nach: "323", laenge: 5 },
    { von: "F3_4", nach: "F3_5", laenge: 10 },
    { von: "F3_5", nach: "w_F3_5_324_1", laenge: 2 },
    { von: "w_F3_5_324_1", nach: "324", laenge: 5 },
    { von: "F3_5", nach: "F3_6", laenge: 10 },
    { von: "F3_6", nach: "w_F3_6_325_1", laenge: 3 },
    { von: "w_F3_6_325_1", nach: "325", laenge: 5 },
    { von: "F3_6", nach: "F3_7", laenge: 10 },
    { von: "F3_7", nach: "w_F3_7_326_1", laenge: 3 },
    { von: "w_F3_7_326_1", nach: "326", laenge: 4 },
    { von: "F3_7", nach: "w_F3_7_F3_T_1", laenge: 12 },
    { von: "w_F3_7_F3_T_1", nach: "F3_T", laenge: 3 },
    { von: "F3_T", nach: "309", laenge: 4 },
    { von: "F3_T", nach: "w_F3_T_A_3_1", laenge: 3 },
    { von: "w_F3_T_A_3_1", nach: "w_F3_T_A_3_2", laenge: 4 },
    { von: "w_F3_T_A_3_2", nach: "w_F3_T_A_3_3", laenge: 2 },
    { von: "w_F3_T_A_3_3", nach: "A_3", laenge: 1 },
    { von: "F3_7", nach: "w_F3_7_A_3_1", laenge: 4 },
    { von: "w_F3_7_A_3_1", nach: "w_F3_7_A_3_2", laenge: 3 },
    { von: "w_F3_7_A_3_2", nach: "A_3", laenge: 4 },

    // Zwischen den Stockwerken:
    // Treppe Nordwest 2. OG <-> 3. OG
    { von: "T3", nach: "T3_3", laenge: 12 },
    // Aufzug: hält in jedem Stockwerk. Gefühlte Länge mit Wartezeit (und oft
    // braucht man einen Schlüssel) – so nimmt man normalerweise die Treppe,
    // barrierefrei den Aufzug. Das 1. OG fehlt noch: Sobald es da ist, einen
    // Knoten "A_1" dazwischen setzen (A_W - A_1 - A_2).
    { von: "A_W", nach: "A_2", laenge: 40 },
    { von: "A_2", nach: "A_3", laenge: 15 },

    // ================= SICHTVERBINDUNGEN =================
    // Automatisch: Flur- und Wegpunkte, die sich direkt sehen können (freie
    // Linie ohne Wand, höchstens 12 m), sind direkt verbunden. So findet der
    // Algorithmus Abkürzungen statt Umwegen über einzelne Flurpunkte.
    { von: "F_W7", nach: "w_F_SW_A_W_1", laenge: 11 },
    { von: "F_SW3", nach: "w_E_HAUPT_F_SW_1", laenge: 12 },
    { von: "F_S1", nach: "w_F_T_T_T_2", laenge: 6 },
    { von: "F_S1", nach: "w_F_T_E_T_2", laenge: 5 },
    { von: "F3_2", nach: "w_T3_3_F3_1_1", laenge: 12 },
    { von: "F3_7", nach: "w_F3_T_A_3_1", laenge: 11 },
    { von: "w_F_NW_MU1_1", nach: "w_F_NW_F_W1_1", laenge: 12 },
    { von: "w_F_NW_MUNR_1", nach: "w_F_NW_F_W1_1", laenge: 9 },
    { von: "w_F_W5_W4_1", nach: "w_F_W5_E_W2_1", laenge: 6 },
    { von: "w_F_W7_WC_B_1", nach: "w_E_HAUPT_F_SW_1", laenge: 12 },
    { von: "w_F_W7_F_SW_1", nach: "w_E_HAUPT_F_SW_1", laenge: 5 },
    { von: "w_F_W7_F_SW_1", nach: "w_F_SW_A_W_1", laenge: 1 },
    { von: "w_F_W7_F_SW_1", nach: "w_F_SW_F_SW3_1", laenge: 8 },
    { von: "w_E_HAUPT_F_SW_1", nach: "w_F_SW_A_W_1", laenge: 5 },
    { von: "w_E_HAUPT_F_SW_1", nach: "w_F_SW_A_W_2", laenge: 8 },
    { von: "w_E_HAUPT_F_SW_1", nach: "w_F_SW_F_SW3_1", laenge: 5 },
    { von: "w_E_HAUPT_F_SW_1", nach: "w_F_W7_A_W_1", laenge: 12 },
    { von: "w_F_SW_A_W_1", nach: "w_F_SW_F_SW3_1", laenge: 9 },
    { von: "w_F_S1_EH_1", nach: "w_F_S1_ES1_1", laenge: 3 },
    { von: "w_F_S1_EH_1", nach: "w_F_S1_ES2_1", laenge: 3 },
    { von: "w_F2_NW_215_1", nach: "w_F2_NW_F2_1_1", laenge: 12 },
    { von: "w_F2_NW_214.1_1", nach: "w_F2_NW_F2_1_1", laenge: 9 },
    { von: "w_F3_7_F3_T_1", nach: "w_F3_T_A_3_1", laenge: 1 }
  ]
};
