# Schulnavi – Oskar-von-Miller-Gymnasium

Navigations-Webapp für das Schulgebäude. Reines HTML, CSS und JavaScript,
ohne Server, ohne Datenbank, ohne Build-Schritt.

**Starten:** `index.html` per Doppelklick im Browser öffnen.

## Ordnerstruktur

```
index.html        Die Seite (lädt alle Skripte in fester Reihenfolge)
css/style.css     Aussehen / Handy-Layout
js/data.js        NUR Daten: Stockwerke, Knoten, Kanten
js/graph.js       Hilfsfunktionen: Nachbarliste, Datenprüfung
js/dijkstra.js    Dijkstra-Algorithmus
js/astar.js       A*-Algorithmus            (Etappe 4)
js/plan.js        SVG-Grundriss + Route     (Etappe 2)
js/anleitung.js   Textbeschreibung der Route (Etappe 2/3)
js/app.js         Verbindet alles mit der Oberfläche
```

## Etappen

1. Daten + Dijkstra, Ausgabe in der Konsole ✅
2. SVG-Anzeige des Grundrisses mit Route
3. Suche mit Autovervollständigung + Stockwerke
4. A* (umschaltbar) + Barrierefrei-Option
