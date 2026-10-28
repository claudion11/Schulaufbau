// =====================================================================
// app.js – Steuert die Webapp
// ---------------------------------------------------------------------
// Etappe 2: Eingabe von Start und Ziel, Route auf dem SVG-Plan.
// =====================================================================

const planSvg = document.getElementById("plan");
const meldung = document.getElementById("meldung");

// Wandelt eine Eingabe in eine Knoten-id um. Erlaubt sind die id
// ("r001") oder der Name ("bibliothek") – Groß/Kleinschreibung egal.
function eingabeZuId(text) {
  const t = text.trim().toLowerCase();
  const knoten = GEBAEUDE.knoten.find(function (k) {
    return k.id.toLowerCase() === t || k.name.toLowerCase() === t;
  });
  return knoten ? knoten.id : text.trim();
}

// Zeigt einen Text im Meldungsfeld. art: "ok" oder "fehler"
function zeigeMeldung(text, art) {
  meldung.textContent = text;
  meldung.className = "meldung " + art;
}

// Liest die Eingabefelder, berechnet die Route und zeichnet sie.
function berechneRoute() {
  const startId = eingabeZuId(document.getElementById("start").value);
  const zielId = eingabeZuId(document.getElementById("ziel").value);
  const start = findeKnoten(GEBAEUDE, startId);
  const ziel = findeKnoten(GEBAEUDE, zielId);

  if (!start || !ziel) {
    zeigeMeldung("Den Raum „" + (!start ? startId : zielId) +
      "“ gibt es nicht. Prüfe die Schreibweise (z. B. R001 oder Bibliothek).", "fehler");
    zeichnePlan(planSvg, GEBAEUDE, 0, null);
    return;
  }

  const ergebnis = dijkstra(GEBAEUDE, startId, zielId);

  if (ergebnis === null) {
    zeigeMeldung("Von " + start.name + " nach " + ziel.name +
      " gibt es keinen Weg. Die beiden Orte sind im Plan nicht verbunden.", "fehler");
    zeichnePlan(planSvg, GEBAEUDE, start.stockwerk, null);
    return;
  }

  // ids in Namen umwandeln, Flurkreuzungen weglassen (für die Kurzinfo)
  const stationen = ergebnis.weg
    .map(function (id) { return findeKnoten(GEBAEUDE, id); })
    .filter(function (k) { return k.typ !== "flur"; })
    .map(function (k) { return k.name; });

  zeigeMeldung(ergebnis.laenge + " m  ·  " + stationen.join(" → "), "ok");
  zeichnePlan(planSvg, GEBAEUDE, start.stockwerk, ergebnis.weg);

  // Zum Vergleich (später mit A*) auch in die Konsole
  console.log("Dijkstra:", ergebnis);
}

// Formular abschicken (Knopf oder Enter-Taste) → Route berechnen
document.getElementById("suche").addEventListener("submit", function (e) {
  e.preventDefault(); // Seite nicht neu laden
  berechneRoute();
});

// Beim Start: Daten prüfen und gleich eine Beispielroute zeigen
pruefeDaten(GEBAEUDE);
berechneRoute();
