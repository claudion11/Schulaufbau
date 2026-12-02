# Wegtest: Befunde (Stand 27.11.2026)

Geprüft mit `node tests/wegtest.js`, `node tests/waende.js` und `node tests/browser.js`
(siehe unten). Alle Stockwerke, alle Orte, normal und barrierefrei.

## In Ordnung

| Prüfung | Ergebnis |
|---|---|
| Daten (`pruefeDaten`) | keine Warnung |
| Jeder Ort von jedem Ort erreichbar | ja (18 090 Wege) |
| Dijkstra = A* = unabhängige Nachrechnung | ja, bei allen Wegen gleich lang |
| „kehre um“ in der Anleitung | kommt nie vor (normal und barrierefrei) |
| „Gehe 0 m“ | kommt nie vor |
| Treppen/Aufzug | wechseln nur über Treppe oder Aufzug, Treppe immer genau 1 Stockwerk, gleiche Treppe übereinander |
| Browser | 2 324 Routen über die Oberfläche: Meldung, Schritte und Linien im Plan stimmen, keine JS-Fehler |

## Behoben: Wege durch Wände

Vorher liefen **235** Kanten durch eine Wand, jetzt **101** (der Rest siehe unten).

- **1. OG:** Die Wegpunkte waren aus dem EG kopiert. Der Grundriss des 1. OG (aus dem
  Fluchtplan) hat aber andere Wände – besonders die Halle an der Treppe Nordwest. 20
  Wegpunkte lagen in Wänden und wurden in den Gang geschoben, 65 Kanten durch Wände
  wurden um die Wand herumgeführt oder (wenn es eh eine andere Verbindung gab) gelöscht.
- **UG:** dasselbe, 14 Wegpunkte verschoben, 19 Kanten neu gelegt (Flur Mittelbau,
  Übergang Nordbau ↔ Erweiterungsbau unter dem MINT-Tower).
- **3. OG am Aufzug:** 3 Wegpunkte verschoben, 4 Kanten neu gelegt.
- Neue Wegpunkte heißen `r_U_…`, `r_1_…`, `r_3_…` und stehen am Ende von `knoten` bzw. `kanten`.
- Neue Kanten haben Längen mit einer Nachkommastelle (z. B. 2.3 m). Die App rundet deshalb
  jetzt die Meter in Anleitung und Meldung, und der Vergleich Dijkstra/A* hat 1 cm Spielraum.
- Die Wege ändern sich kaum: höchstens 4 m länger (UG, MINT-Tower → U30/U31), viele sind etwas kürzer, weil die Längen jetzt genauer sind.

Vorher/Nachher-Bilder: `tests/bilder/` (rot = Kante durch eine Wand).

## Offen: bitte vor Ort prüfen (nicht geraten)

**1. Türen, die im Plan nicht eingezeichnet sind (wichtigster Rest).**
Die meisten der 101 Kanten gehen vom Flur in einen Raum, und im Plan ist an dieser Stelle
keine Türlücke. Wo genau die Tür ist, steht nicht im Plan – deshalb nicht verändert:

- UG: U25/U26, U27/U28, U30/U31, U34, U37/U38, Technik Erweiterungsbau West, Putzraum A/B,
  U05, U11, U12, U14, U16.01, U17, U19
- 1. OG: 104, 105, 109, 110, 112, 113, 114, 123, Empore
- 2. OG: 201, 202, 205, 206, 208, 227/228
- 3. OG: 305, 306, 315, 316, 317, 318

**2. Flur-Türen, die im Plan wie eine Wand aussehen.** Hier geht der Weg durch eine Linie,
die vermutlich eine Flurtür (Brandschutztür) ist:

- UG: zwischen Treppe Südwest und Archiv (US_B – US_C), zum Turm (US_F – T_T_U)
- 1. OG: Halle Nordwest → Flur (bei x 29,7 / y 39,7), Südhalle → Turm (F_S1_1 – Turm)
- 2. OG: Aufzug → Treppe Südwest (H2a/H2b), Flur 03 (M2 – C2_1 – C2_2)
- 3. OG: Turm → Flur 01 (F3_T – K3_2)
- EG: um die Treppenhäuser des MINT-Towers (Pausenhof)

## Geklärt mit Claudio (27.11.2026)

- **Barrierefrei:** 305–308 im 3. OG sind wegen der Stufen am Turm wirklich
  nicht barrierefrei erreichbar (ebenso die Eingänge mit Außentreppe). Die App sagt das
  mit „Ohne Treppen und Stufen gibt es keinen Weg …“. So richtig.
- **Korrektur 28.11.2026:** 315–318 liegen nicht hinter Stufen. Die Halle Nordwest im 3. OG
  ist eben mit dem Flur verbunden (wie im 2. OG); im Graph hing sie nur an der Treppe.
  Jetzt sind 315–318 über den Aufzug am Turm barrierefrei erreichbar.
- **Weg im UG über das EG:** Vom MINT-Tower-UG in den Südteil des UG darf (und soll) der
  Weg die MINT-Treppe hoch, über den Pausenhof und die Treppe Südwest wieder runter führen,
  wenn das kürzer ist (bis zu 25 m, 78 Wege). Darum ist das im Test nur ein Hinweis.

## Tests selbst starten

```
node tests/wegtest.js          # Logik: alle Paare, ca. 3 Minuten
node tests/waende.js bilder    # Kanten durch Wände + Bild pro Stockwerk (braucht Playwright)
node tests/browser.js bilder   # Gesamtcheck im Browser (braucht Playwright)
```
