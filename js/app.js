// =====================================================================
// app.js – Steuert die Webapp
// ---------------------------------------------------------------------
// Verbindet Eingabe, Algorithmus, Plan, Stockwerk-Knöpfe und Anleitung.
// =====================================================================

const planSvg = document.getElementById("plan");
const meldung = document.getElementById("meldung");
const startFeld = document.getElementById("start");
const zielFeld = document.getElementById("ziel");
const stockwerkLeiste = document.getElementById("stockwerke");
const anleitungListe = document.getElementById("anleitung");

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

  // Schritte des aktuellen Stockwerks hervorheben
  Array.prototype.forEach.call(anleitungListe.children, function (li) {
    li.classList.toggle("aktiv", Number(li.dataset.stockwerk) === nummer);
  });
}

// Schreibt die Textanleitung. Antippen eines Schritts zeigt sein Stockwerk.
function zeigeAnleitung(schritte) {
  anleitungListe.innerHTML = "";
  schritte.forEach(function (schritt) {
    const li = document.createElement("li");
    li.dataset.stockwerk = schritt.stockwerk;

    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.textContent = schritt.text;
    const stock = document.createElement("span");
    stock.className = "schritt-stock";
    stock.textContent = findeStockwerk(GEBAEUDE, schritt.stockwerk).kurz;
    knopf.appendChild(stock);
    knopf.addEventListener("click", function () { zeigeStockwerk(schritt.stockwerk); });

    li.appendChild(knopf);
    anleitungListe.appendChild(li);
  });
}

// Liest die Eingabefelder, berechnet die Route und zeigt alles an.
function berechneRoute() {
  const startId = idAusEingabe(GEBAEUDE, startFeld);
  const zielId = idAusEingabe(GEBAEUDE, zielFeld);

  aktuellerWeg = null;
  zeigeAnleitung([]);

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
  zeigeAnleitung(erstelleAnleitung(GEBAEUDE, ergebnis.weg));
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
