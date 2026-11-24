# Schulnavi – Oskar-von-Miller-Gymnasium

Navigations-Webapp für das Schulgebäude. Reines HTML, CSS und JavaScript,
ohne Server, ohne Datenbank, ohne Build-Schritt.

**Starten:** `index.html` per Doppelklick im Browser öffnen.

## Ordnerstruktur

```
index.html        Die Seite (lädt alle Skripte in fester Reihenfolge)
css/style.css     Aussehen / Handy-Layout
js/data.js        NUR Daten: Stockwerke, Knoten, Kanten (echtes EG, Entwurf)
js/testdaten.js   Erfundene Testdaten (EG + 1. Stock) zum Ausprobieren
plaene/           Grundrisse als Vektorgrafik in .js-Dateien (bleiben beim Zoomen scharf)
js/graph.js       Hilfsfunktionen: Nachbarliste, Datenprüfung
js/dijkstra.js    Dijkstra-Algorithmus
js/astar.js       A*-Algorithmus (Luftlinie als Heuristik)
js/plan.js        SVG-Grundriss + Route
js/zoom.js        Zoomen und Verschieben des Plans
js/suche.js       Suche mit Autovervollständigung
js/anleitung.js   Textbeschreibung der Route
js/app.js         Verbindet alles mit der Oberfläche
```

## Etappen

1. Daten + Dijkstra, Ausgabe in der Konsole ✅
2. SVG-Anzeige des Grundrisses mit Route ✅
3. Suche mit Autovervollständigung + Stockwerke + Textanleitung ✅
4. A* (umschaltbar) + Barrierefrei-Option ✅

Danach dazugekommen: echte Grundrisse (EG, 2. OG West), scharfes Zoomen,
Modus „Auto“ (das Navi wählt den Algorithmus) und „Nächstes WC“.

## Nächstes WC – und warum hier Dijkstra gewinnt

Knoten mit `kategorie: "wc"` in `data.js` sind WCs. „Nächstes WC“ sucht das
nächstgelegene davon (`dijkstraZumNaechsten` in `dijkstra.js`): Dijkstra
macht Knoten nach Entfernung fertig, das erste WC ist also das nächste.
A* braucht ein festes Ziel und muss jedes WC einzeln suchen
(`astarZumNaechsten` in `astar.js`). Über alle Startpunkte untersucht
Dijkstra dabei 1196 Knoten, A* 5628. Auto nimmt deshalb bei mehreren
möglichen Zielen Dijkstra, bei nur einem A*.

## Daten

`js/data.js` enthält einen **Entwurf** aus zwei Quellen:

- **EG**: Grundriss der Architekten (braun-architekten.de), mit `potrace`
  in eine Vektorgrafik umgewandelt (`plaene/grundriss_eg.js`); der Teil
  des Max-Gymnasiums ist blass.
- **2. OG, Westflügel**: Räume und Nummern vom Flucht- und Rettungsplan
  („OG2_OVM_15“ → „215“). Als Grundriss dient der EG-Plan mit neuen
  Beschriftungen (`plaene/grundriss_og2.js`), weil die Wände übereinander liegen.
- Nur der OvM-Teil (Westflügel, Mensa-Westhälfte, MINT-Tower);
  der Ostteil gehört zum Max-Gymnasium und ist nicht enthalten.
- **3. OG, Westflügel**: Räume 319–326 vom Fluchtplan („OG3_OVM_22“ → „322“),
  mit Aufzug und Turmtreppe am Südende (`plaene/grundriss_og3.js`).
- Das 1. OG fehlt noch; Treppen und Aufzug führen vorerst direkt vom EG nach oben.

- Der EG-Plan hat keine Raumnummern: die ids (W1, MU1, ES1 …) sind Platzhalter.
- Maßstab geschätzt über die Raumflächen: 12,5 Bildpixel = 1 m.
- Mit „Graph zeigen“ siehst du alle Knoten und Kanten über dem Bild und
  kannst durch Antippen x/y-Koordinaten für neue Knoten ablesen.

**Bildrechte:** Der Grundriss stammt von der Website der Architekten.
Für ein öffentliches Repo vorher um Erlaubnis fragen oder das Repo privat halten.

## Flüssige Bedienung (nach dem Skill „apple-design“)

Ideen aus Apples Design-Vorträgen, umgesetzt ohne Bibliothek in `js/zoom.js`
und `css/style.css`:

- **Feder statt fester Animation:** Zoom-Knöpfe und Auto-Zoom gleiten weich
  ans Ziel, starten immer beim aktuellen Zustand und lassen sich jederzeit
  mit dem Finger anhalten.
- **Schwung:** Weggeschnippt gleitet der Plan weiter und bremst ab.
- **Gummiband:** Über den Rand gezogen gibt der Plan nach und federt zurück.
- **Sofortiges Feedback:** Knöpfe reagieren schon beim Drücken, ohne die
  Verzögerung, mit der Handys auf ein Doppeltippen warten.
- **Glas-Knöpfe** über dem Plan; bei „Transparenz reduzieren“ oder
  „Mehr Kontrast“ werden sie undurchsichtig.
- **„Bewegung reduzieren“** am Gerät: keine Animationen, sofort das Ergebnis.

## Wegpunkte – Route in der Flurmitte

Die Knoten in `data.js` (Räume, Flurpunkte) sind nur grob platziert. Damit
die Route nicht durch Wände geht und **parallel zum Gang** in der Flurmitte
läuft, wurde jede Verbindung automatisch auf dem Grundriss neu gelegt:

1. Für jede Stelle im Plan wird der Abstand zur nächsten Wand berechnet.
2. Eine Wegsuche (A* auf Pixeln) findet den Weg; Stellen nahe der Wand und
   außerhalb des Gebäudes sind „teuer“ – so bleibt der Weg in der Mitte.
3. Der Weg wird zu möglichst **langen geraden Stücken** vereinfacht, die
   nirgends näher an die Wand kommen als nötig → Wegpunkte `w_…`.
   Treppen und Aufzüge liegen in ihrer Mitte; dort zählen Stufen und
   Geländer nicht als Wand, damit der Weg gerade bis in die Mitte führt.
   Die halbrunde Treppe im Erker Nordwest (Halle → Pausenhof-Eingang
   Nordwest) hat feste Punkte `s_…` auf ihrer Mittellinie und Stufen.
   Der barrierefreie Zugang zum Pausenhof ist der Pausenhof-Eingang
   Südwest mit Rampe, gegenüber vom Haupteingang.
4. **Abkürzungen** (`v_…`) zwischen den Nachbarn eines Knotenpunkts,
   **Kreuzungen** (`x_…`), wo sich zwei Wege berühren, und **gerade
   Abkürzungen** zwischen nahen Wegpunkten verhindern Umwege und Knicke.

Alle diese Punkte haben den Typ `flur` und erscheinen nicht in der Suche.
Die Textanleitung glättet Knicke unter 3 m (`GLAETTEN_M` in `anleitung.js`).

## Tablet und PC

Ab 760 px Breite (z. B. iPad hoch und quer) stehen Bedienung und Schritte
links, die Karte rechts daneben und bleibt beim Scrollen stehen.

## Start und Ziel im Plan wählen

- **Start im Plan wählen**: Knopf drücken, Stockwerk wählen, auf die eigene Stelle tippen.
- **Ziel im Plan wählen**: genauso, aber der angetippte Raum wird das Ziel. Als Ziel kommen nur
  echte Orte infrage (Räume, Treppen, Eingänge …), keine Flurpunkte.

## Links mit Start und Ziel (für QR-Codes)

Hängt man `?start=…` und/oder `?ziel=…` an die Adresse, sind die Felder schon ausgefüllt.
Als Wert steht die id aus `js/data.js`, für Kategorien mit `@` davor:

- `index.html?start=E_HAUPT` – QR-Code am Haupteingang: Start ist schon richtig, man tippt nur das Ziel.
- `index.html?start=E_HAUPT&ziel=215` – direkt die Route zum Kunstsaal.
- `index.html?ziel=@wc` – nächstes WC.

Eine unbekannte id wird einfach ignoriert.

## Online stellen (z. B. Tag der offenen Tür)

Die App braucht keinen Server und keine Datenbank – es sind nur Dateien. Man kann den ganzen
Ordner (`index.html`, `css/`, `js/`, `plaene/`) auf jeden Webspace hochladen, z. B.:

- **auf die Schul- oder AK-Website** in einen Unterordner wie `…/schulnavi/` (per FTP oder über
  den Datei-Upload des CMS), oder
- **GitHub Pages**: im Repository unter *Settings → Pages* den Branch `main` wählen; die Seite
  ist dann kostenlos unter `https://<name>.github.io/<repo>/` erreichbar.

Danach für jeden Eingang einen QR-Code mit dem passenden `?start=`-Link drucken.

## Vorschau-Karte: erst sehen, was da ist

Wählt man ein Ziel (aus der Suche, mit „Ziel im Plan wählen“ oder einfach durch Antippen eines
Raums im Plan), erscheint zuerst eine Karte mit Foto, Beschreibung und dem Stand am Tag der
offenen Tür. Der Plan zeigt das Ziel als roten Punkt. Erst „Route anzeigen“ berechnet den Weg.
„Route berechnen“ und „Nächstes WC“ rechnen weiterhin sofort.

Die Inhalte stehen in `js/data.js` beim jeweiligen Ort – alles freiwillig:

```js
{ id: "215", name: "Kunst-Fachlehrsaal 1", typ: "raum", stockwerk: 2, x: 28.0, y: 29.6,
  foto: "fotos/215.jpg",
  info: "Hier hat die Oberstufe Kunst.",
  stand: "Ausstellung mit Bildern aus den Kunstkursen" },
```

Fotos kommen in den Ordner `fotos/` (Querformat, ca. 1200 px breit, klein halten).
Fehlt ein Foto, wird es einfach weggelassen.

## Schritt für Schritt

Über dem Plan steht eine Leiste **◀ 3/7 Gehe 80 m … ▶**. ▶ springt zum nächsten Schritt und
zoomt auf genau dieses Wegstück – so muss man unterwegs nicht in der Liste suchen. Am PC gehen
auch die Pfeiltasten ← →. Code: `js/navi.js`.

## „Was ist wo?“ und Rundgänge

- **Was ist wo?** listet alle Orte mit einem `stand` aus `js/data.js`, nach Stockwerk. Antippen
  öffnet die Vorschau-Karte.
- **Rundgänge** stehen in `js/data.js` unter `rundgaenge` (Liste von Knoten-ids). Erst geht es vom
  Start zur 1. Station, dann mit „Nächste Station“ (oder ▶ am Ende der Schritte) weiter.
  Direkt starten per Link: `index.html?rundgang=beispiel` – gut für einen QR-Code am Eingang.
  Wer selbst ein anderes Ziel wählt, beendet den Rundgang. Code: `js/rundgang.js`.

## Offline und „Zum Home-Bildschirm“

`sw.js` (Service Worker) speichert beim ersten Besuch alle Dateien im Browser. Danach läuft die
App auch ohne Internet – praktisch bei schlechtem WLAN im Schulhaus. `manifest.webmanifest` und
`icons/` machen sie zur „App“: im Browser *Teilen → Zum Home-Bildschirm*.

- Funktioniert nur über **http(s)**, also auf der Website – nicht beim Öffnen per Doppelklick.
- Änderungen (z. B. in `data.js`) kommen spätestens beim **zweiten** Öffnen an, weil erst die
  gespeicherte Version gezeigt und im Hintergrund die neue geholt wird.
- Neue JS-Datei? In `sw.js` bei `DATEIEN` eintragen und `VERSION` erhöhen.
- Grundrisse und Fotos findet `sw.js` selbst in `data.js`.

Lokal testen: im Projektordner `python3 -m http.server` starten und `http://localhost:8000` öffnen.

## Räume ohne Zutritt für Besucher

Räume mit `gesperrt: true` in `js/data.js` (z. B. 025 Musiksammlung, 214 Kunstsammlung):

- im Plan **grau schraffiert**, Beschriftung blasser,
- in der Vorschau-Karte: „Kein Zutritt für Besucher“,
- in der Suche mit „kein Zutritt“ markiert, aber findbar (man sieht, wo sie sind),
- nicht in „Was ist wo?“, und `pruefeDaten` warnt, wenn ein Rundgang hineinführt.

Die schraffierte Fläche kommt aus `flaeche: [[x, y], ...]` – dem Umriss des Raums in Metern.
Er wurde aus den Wänden im Grundriss ausgerechnet (vom Raumpunkt aus füllen, bis Wände kommen;
Türen und Fenster vorher geschlossen). Ohne `flaeche` ist nur die Beschriftung blasser.

## 1. OG

Nach dem Flucht- und Rettungsplan, komplett:

- **Nordbau:** 120–123 Physik (122 Physiksammlung gesperrt), über den EG-Räumen 025–028.
- **Mittelbau:** 124, 127–131 Klassenzimmer, 133/134 WC Schülerinnen.
- **Südbau (Verwaltung):** 114 Verwaltung, 113 Schulleitung, 112 Sekretariat Schulleitung,
  111 Stellv. Schulleitung, 109/110 Mitarbeiter, 107/108 Lehrerzimmer (gesperrt),
  104 Sekretariat, 105 Erste Hilfe. **Lage geschätzt** – im Gebäude prüfen und in `data.js`
  die x/y-Werte anpassen (mit „Graph zeigen“ kann man Koordinaten im Plan antippen).
- Treppen: Nordwest (EG–1.–2.–3. OG), am Haupteingang (T1) und im Turm (T2) EG–1. OG; Aufzug in allen Stockwerken.
- Grundriss: derselbe wie im EG (die Wände liegen übereinander), die App schreibt die Nummern.
- Das Wegenetz wurde aus dem EG übernommen (ohne Eingänge und Außenwege).
