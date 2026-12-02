# Schulnavi – Oskar-von-Miller-Gymnasium

Navigations-Webapp für das Schulgebäude. Reines HTML, CSS und JavaScript,
ohne Server, ohne Datenbank, ohne Build-Schritt.

**Starten:** `index.html` per Doppelklick im Browser öffnen (offline-Speicher klappt nur über
http(s), siehe „Offline“ unten).

## Zwei Ansichten: Besucher und Admin

Oben rechts schaltet man zwischen **Besucher** und **Admin** um. Die App merkt sich die
Wahl. Wer über einen QR-Code (`?ziel=…`) kommt, landet immer bei den Besuchern.

**Admin nur mit Passwort:** Besucher sehen den Umschalter gar nicht. Freischalten geht über
einen Link mit `#admin` am Ende oder 5× schnell aufs Logo tippen, dann das Passwort eingeben.
Das Gerät wird gemerkt (bis „Auf diesem Gerät abmelden“ unter Admin → Einstellungen).
Im Code steht nur ein Fingerabdruck des Passworts (`js/zugang.js`), nicht das Passwort selbst.
Neues Passwort: Fingerabdruck ausrechnen und in `js/zugang.js` eintragen, z. B. mit
`python3 -c "import hashlib,sys;print(hashlib.pbkdf2_hmac('sha256',sys.argv[1].encode(),bytes.fromhex('SALZ'),200000).hex())" 'NEUES-PASSWORT'`
(SALZ = `ADMIN_SALZ` aus der Datei). Grenze: Ohne Server ist das ein Türschloss, kein Tresor –
wer programmieren kann, kommt trotzdem rein. Der Admin ändert aber nur etwas auf dem eigenen Gerät.

### Besucher (Handy zuerst)

1. **Start** und **Ziel** eintippen – Raumnummer oder Name. Es geht alles: „215“, „R 215“,
   „U 29“, „Mensa“, „Kunstsaal“, „Lift“, „Direktor“. **Tippfehler sind erlaubt**
   („mesna“, „fysik“, „teater“).
2. Steht die Route da, schrumpft die Suche am Handy auf eine Zeile „Start → Ziel“
   (antippen = ändern). Der Plan bekommt so den meisten Platz.
3. Unten steht ein **Blatt**: Weg in Metern, Minuten und welche Stockwerke vorkommen.
   **▶** führt Schritt für Schritt, der Plan zoomt auf jedes Wegstück und wechselt bei
   Treppe oder Aufzug von selbst das Stockwerk. Griff hochziehen oder antippen = alle Schritte.
4. **In den Plan tippen**: Der Raum wird das Ziel und die Route kommt sofort. Gibt es zu dem
   Ort einen Text oder ein Foto (Tag der offenen Tür), erscheint erst eine Vorschau-Karte.
5. Schnellwahl: **Nächstes WC**, **Barrierefrei** (Rollstuhl-Symbol), **Was ist wo?**, **Ziel/Start im Plan**,
   **⇅** tauscht Start und Ziel.

### Admin

- **QR-Code** (Elternsprechtag): Ziel eintippen, Vorschlag antippen – schon steht ein großer
  QR-Code auf dem Bildschirm. Besucher scannen ihn und haben Start und Ziel fertig auf dem
  Handy. „Vollbild“ macht ihn bildschirmfüllend, „Zuletzt gezeigt“ holt frühere Ziele mit
  einem Tipp zurück. Start ist der Haupteingang (änderbar), „Barrierefrei“ macht eine Route ohne Treppen.
- **Orte**: Name, Plan-Beschriftung, Beschreibung, Text für den Tag der offenen Tür, Foto,
  „kein Zutritt“ und „rollstuhlgerecht“ ändern. Das gilt sofort, aber **nur in diesem Browser**.
  Damit es alle sehen: **Exportieren** und die Werte in `js/data.js` eintragen.
- **Test**: Jede Route einzeln auf dem Plan ansehen – Start wählen, Ziele filtern (Stockwerk,
  Name, nur Auffälligkeiten, barrierefrei), mit ◀ ▶ blättern oder „Abspielen“. Darunter
  „Alle Paare prüfen“ (alle 18.090 Routen im Browser) und Zahlen zu den Daten.
- **Einstellungen**: **Adresse der App** (die steckt im QR-Code – muss die echte
  GitHub-Pages-Adresse sein!), Algorithmus (Auto/Dijkstra/A*), Vergleich Dijkstra/A* bei der
  Route anzeigen, Graph im Plan.

Der Admin hat kein Passwort: Er ändert nichts für andere Geräte, nur im eigenen Browser.

| Handy (390 px) | Desktop |
|---|---|
| ![Route am Handy](docs/screenshots/handy-route.png) | ![Route am Desktop](docs/screenshots/desktop-route.png) |

![Admin: QR-Code am Empfang](docs/screenshots/admin-qr.png)

## Testen

- `node tests/alle-routen.js` – rechnet **alle 18.090 Routen** zwischen allen Orten mit
  Dijkstra und A* (ca. 3 Min.). Prüft: Gibt es immer einen Weg? Gleiche Länge bei beiden?
  Klappt die Textanleitung? Zeigt außerdem, welche Ziele ohne Treppe nicht erreichbar sind.
- `node tests/browser.js` – Gesamtcheck über die Oberfläche im echten Browser (Playwright).
- `node tests/suche.js` – zeigt, was die Suche bei typischen Eingaben und Tippfehlern findet
  (eigene Wörter: `node tests/suche.js mesna "R 215"`).
- Im Browser: `python3 -m http.server`, dann `http://localhost:8000` öffnen.

Stand 27.11.2026: alle Routen gefunden, Dijkstra = A* überall, keine Fehler in der Konsole,
Handy und Desktop ohne seitliches Scrollen, offline (Flugmodus) funktioniert die Route weiter.
Ohne Treppen nicht erreichbar sind nur die Räume 305–308 im 3. OG (Stufen am Turm); die App
sagt das dann klar. 315–318 erreicht man mit dem Aufzug (seit 28.11.2026).

## Ordnerstruktur

```
index.html        Die Seite (lädt alle Skripte in fester Reihenfolge)
css/style.css     Aussehen / Handy-Layout
js/data.js        NUR Daten: Stockwerke, Knoten, Kanten (echtes EG, Entwurf)
js/testdaten.js   Erfundene Testdaten (EG + 1. Stock) zum Ausprobieren
plaene/           Grundrisse als Vektorgrafik in .js-Dateien (bleiben beim Zoomen scharf)
tests/            Prüfprogramme für Routen und Suche (mit Node starten)
docs/screenshots/ Bilder für diese Anleitung
js/graph.js       Hilfsfunktionen: Nachbarliste, Datenprüfung
js/dijkstra.js    Dijkstra-Algorithmus
js/astar.js       A*-Algorithmus (Luftlinie als Heuristik)
js/plan.js        SVG-Grundriss + Route
js/zoom.js        Zoomen und Verschieben des Plans
js/suche.js       Suche mit Autovervollständigung (verzeiht Tippfehler)
js/anleitung.js   Textbeschreibung der Route
js/app.js         Verbindet alles mit der Oberfläche
js/oberflaeche.js Umschalter Besucher/Admin, Blatt unten, Kurzzeile der Suche
js/admin.js       Admin: QR-Code, Orte, Prüfung, Einstellungen
js/aenderungen.js Änderungen aus dem Admin (Browser-Speicher) über data.js legen
js/qrcode.js      Fremde Bibliothek für QR-Codes (MIT-Lizenz, nicht ändern)
tools/artefakt.js Packt alles in eine einzige HTML-Datei (zum Verschicken/Vorschau)
```

Aussehen ändern: Alle Farben und Größen stehen oben in `css/style.css` als Variablen
(z. B. `--akzent` für das Orange).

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
- **UG bis 3. OG**: siehe Abschnitt „Stockwerke: UG bis 3. OG“ unten.
- Nur der OvM-Teil (Westflügel, Mensa-Westhälfte, MINT-Tower);
  der Ostteil gehört zum Max-Gymnasium und ist nicht enthalten.

- Die Raumnummern stammen aus der Raumtabelle 2024/25 der Schule.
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

## Tests: alle Wege automatisch prüfen

Im Ordner `tests/` (läuft mit Node, nicht im Browser der Besucher):

- `node tests/wegtest.js` – alle Orte zu allen Orten (normal und barrierefrei): erreichbar?
  Dijkstra = A*? keine „kehre um“-Anweisung? Treppen nur 1 Stockwerk, gleiche Treppe übereinander?
- `node tests/waende.js bilder` – läuft eine Kante durch eine Wand? Malt jedes Stockwerk mit allen
  Kanten (grün = frei, rot = durch die Wand). Braucht Playwright.
- `node tests/browser.js bilder` – Gesamtcheck: über 2 000 Routen über die echte Oberfläche.

Ergebnisse und offene Fragen: `tests/BEFUNDE.md`.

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

Ab 900 px Breite (z. B. iPad quer, Laptop am Empfang) stehen Suche und Schritte bzw.
der Admin links, der Plan füllt rechts die ganze Höhe.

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
- `&bf=1` dazu – Route ohne Treppen.

Am einfachsten macht man solche QR-Codes im **Admin → QR-Code**.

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

## Stockwerke: UG bis 3. OG

Alle Stockwerke kommen aus den **Flucht- und Rettungsplänen** (Fotos), die Raumnamen aus der
**Raumtabelle 2024/25** (bei Widerspruch gilt die Tabelle).

**So wurden die Fotos vermessen (nicht geschätzt):** In jedem Foto und im EG-Plan wurden dieselben
festen Punkte gesucht – Gebäudeecken, die zwei halbrunden Erker am Flur, die Turmtreppe T2, im UG
auch die Treppenhäuser des Erweiterungsbaus. Aus 6–9 solchen Punktpaaren wird eine
**Homographie** berechnet: eine Umrechnung, die auch die Schräglage des Fotos herausrechnet.
Die Punkte passen danach auf 0,5–1 m genau. Zur Kontrolle wurde jedes umgerechnete Foto
halbdurchsichtig über den EG-Plan gelegt – Wände, Erker und Treppen liegen aufeinander.
Danach konnte jeder Raum direkt in Metern abgelesen werden.

- **UG:** Nordbau (U29 Theater, U30/U31 Kunst-/Theatersammlung, U34 Werken, Technik, Lager),
  Mittelbau (U36, U39–U43, WCs), Erweiterungsbau unter dem MINT-Tower (U08E/U09E EDV, Technik),
  Südbau (Archiv, Lager, Werkstatt …) und der Bibliotheksflügel unter der Aula (U08–U11).
  Der Grundriss ist aus dem Foto erzeugt (`plaene/grundriss_ug.js`, nur Wände).
- **1. OG:** Physik im Nordbau, Klassenzimmer im Mittelbau, Verwaltung im Südbau.
- **2. OG:** dazu der Südbau (201–209) und das WC 227/228.
- **3. OG:** Nordbau 315–318 (vier Räume um den Flur 14), Südbau 305–307.
- 1.–3. OG nutzen den EG-Grundriss (die Wände liegen übereinander), die App schreibt die Nummern.
- Treppen: Nordwest (UG–3. OG), Südwest am Haupteingang (UG–3. OG), im Turm (UG–2. OG),
  MINT-Tower (UG–EG). Aufzug am Turm in allen Stockwerken, MINT-Aufzug UG–EG.
- Aufzug: jedes Stockwerk direkt mit jedem anderen verbunden – die Wartezeit zählt nur einmal pro Fahrt.
