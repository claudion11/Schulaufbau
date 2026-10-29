// =====================================================================
// app.js – Steuert die Webapp
// ---------------------------------------------------------------------
// Verbindet Eingabe, Algorithmus, Plan und Stockwerk-Knöpfe.
// =====================================================================

const planSvg = document.getElementById("plan");
const meldung = document.getElementById("meldung");
const startFeld = document.getElementById("start");
const zielFeld = document.getElementById("ziel");
const stockwerkLeiste = document.getElementById("stockwerke");

// Was gerade angezeigt wird
let aktuellesStockwerk = 0;
let aktuellerWeg = null;

// Zeigt einen Text im Meldungsfeld. art: "ok" oder "fehler"
function zeigeMeldung(text, art) {
  meldung.textContent = text;
  meldung.className = "meldung " + art;
}

// Welche Stockwerke kommen in der Route vor?
function stockwerkeDerRoute() {
  if (!aktuellerWeg) return [];
  return aktuellerWeg.map(function (id) { return findeKnoten(GEBAEUDE, id).stockwerk; });
}

// Zeichnet die Knöpfe "EG", "1. OG", ... und markiert das aktuelle.
// Stockwerke, durch die die Route führt, bekommen einen Punkt.
function zeichneStockwerkKnoepfe() {
  stockwerkLeiste.innerHTML = "";
  const routenStockwerke = stockwerkeDerRoute();

  GEBAEUDE.stockwerke.forEach(function (s) {
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.textContent = s.kurz;
    knopf.setAttribute("aria-pressed", s.nummer === aktuellesStockwerk ? "true" : "false");
    if (routenStockwerke.indexOf(s.nummer) !== -1) knopf.classList.add("mit-route");
    knopf.addEventListener("click", function () { zeigeStockwerk(s.nummer); });
    stockwerkLeiste.appendChild(knopf);
  });
}

// Schaltet auf ein Stockwerk um und zeichnet alles neu.
function zeigeStockwerk(nummer) {
  aktuellesStockwerk = nummer;
  zeichnePlan(planSvg, GEBAEUDE, nummer, aktuellerWeg);
  zeichneStockwerkKnoepfe();
}

// Liest die Eingabefelder, berechnet die Route und zeigt alles an.
function berechneRoute() {
  const startId = idAusEingabe(GEBAEUDE, startFeld);
  const zielId = idAusEingabe(GEBAEUDE, zielFeld);

  aktuellerWeg = null;

  if (!startId || !zielId) {
    const feld = !startId ? startFeld : zielFeld;
    zeigeMeldung(feld.value.trim() === ""
      ? "Bitte gib " + (feld === startFeld ? "einen Start" : "ein Ziel") + " ein."
      : "„" + feld.value.trim() + "“ wurde nicht eindeutig gefunden. Wähle einen Vorschlag aus der Liste.",
      "fehler");
    zeigeStockwerk(aktuellesStockwerk);
    return;
  }

  const start = findeKnoten(GEBAEUDE, startId);
  const ziel = findeKnoten(GEBAEUDE, zielId);
  setzeEingabe(startFeld, start);
  setzeEingabe(zielFeld, ziel);

  const ergebnis = dijkstra(GEBAEUDE, startId, zielId);

  if (ergebnis === null) {
    zeigeMeldung("Von " + anzeigeName(start) + " nach " + anzeigeName(ziel) +
      " gibt es keinen Weg. Die beiden Orte sind im Plan nicht verbunden.", "fehler");
    zeigeStockwerk(start.stockwerk);
    return;
  }

  aktuellerWeg = ergebnis.weg;
  // ca. 70 m pro Minute zu Fuß
  const minuten = Math.max(1, Math.round(ergebnis.laenge / 70));
  zeigeMeldung(ergebnis.laenge + " m · ca. " + minuten + " Min. zu Fuß", "ok");
  zeigeStockwerk(start.stockwerk); // automatisch den Plan vom Start zeigen

  // Zum Vergleich (später mit A*) auch in die Konsole
  console.log("Dijkstra:", ergebnis);
}

// Formular abschicken (Knopf oder Enter-Taste) → Route berechnen
document.getElementById("suche").addEventListener("submit", function (e) {
  e.preventDefault(); // Seite nicht neu laden
  berechneRoute();
});

// Knopf ⇅: Start und Ziel tauschen
document.getElementById("tauschen").addEventListener("click", function () {
  const s = { value: startFeld.value, id: startFeld.dataset.id };
  startFeld.value = zielFeld.value;
  zielFeld.value = s.value;
  if (zielFeld.dataset.id) startFeld.dataset.id = zielFeld.dataset.id; else delete startFeld.dataset.id;
  if (s.id) zielFeld.dataset.id = s.id; else delete zielFeld.dataset.id;
  berechneRoute();
});

// Beim Start: Daten prüfen, Suche einrichten, Beispielroute zeigen
pruefeDaten(GEBAEUDE);
richteSucheEin(GEBAEUDE, startFeld, document.getElementById("start-liste"));
richteSucheEin(GEBAEUDE, zielFeld, document.getElementById("ziel-liste"));
setzeEingabe(startFeld, findeKnoten(GEBAEUDE, "E0"));
setzeEingabe(zielFeld, findeKnoten(GEBAEUDE, "R103"));
berechneRoute();
