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
const vergleich = document.getElementById("vergleich");
const barrierefreiFeld = document.getElementById("barrierefrei");
const graphFeld = document.getElementById("graph-zeigen");
const koordinaten = document.getElementById("koordinaten");

// Die beiden Algorithmen. Beide haben dieselben Parameter und dieselbe
// Rückgabe – deshalb kann man sie einfach austauschen.
const ALGORITHMEN = {
  dijkstra: { name: "Dijkstra", funktion: dijkstra },
  astar:    { name: "A*",       funktion: astar }
};

// Modus "Auto": Das Navi entscheidet selbst.
//   A* ist schneller und findet denselben Weg – aber nur, wenn die
//   Luftlinie nie länger ist als der echte Weg. Ist in data.js eine Kante
//   kürzer als die Luftlinie (z. B. Tippfehler), nehmen wir Dijkstra,
//   der braucht keine Schätzung und ist immer richtig.
// Die Daten ändern sich nicht, also reicht es, das einmal zu prüfen.
const AUTO_WAHL = luftlinieIstSicher(GEBAEUDE) ? "astar" : "dijkstra";
const AUTO_GRUND = AUTO_WAHL === "astar"
  ? "Luftlinie passt zu allen Kanten, A* ist schneller"
  : "eine Kante ist kürzer als die Luftlinie, A* wäre unsicher";

// Ist "Auto" angeklickt?
function istAuto() {
  return document.querySelector('input[name="algo"]:checked').value === "auto";
}

// Welcher Algorithmus rechnet? ("dijkstra" oder "astar")
function gewaehlterAlgorithmus() {
  return istAuto() ? AUTO_WAHL : document.querySelector('input[name="algo"]:checked').value;
}

// Was gerade angezeigt wird
let aktuellesStockwerk = 0;
let aktuellerWeg = null;

// Zeigt einen Text im Meldungsfeld. art: "ok" oder "fehler"
function zeigeMeldung(text, art) {
  meldung.textContent = text;
  meldung.className = "meldung " + art;
}

// Welche Stockwerke kommen in der Route vor?
// Nur Stockwerke, auf denen man läuft – beim Durchfahren mit dem Aufzug
// (z. B. EG -> 3. OG hält im 2. OG) zählt das 2. OG nicht.
function stockwerkeDerRoute() {
  if (!aktuellerWeg) return [];
  const k = aktuellerWeg.map(function (id) { return findeKnoten(GEBAEUDE, id); });
  return k.filter(function (knoten, i) {
    const vorher = k[i - 1], nachher = k[i + 1];
    const durchfahren = vorher && nachher &&
      vorher.stockwerk !== knoten.stockwerk && nachher.stockwerk !== knoten.stockwerk;
    return !durchfahren;
  }).map(function (knoten) { return knoten.stockwerk; });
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
    knopf.addEventListener("click", function () { zeigeStockwerk(s.nummer, true); });
    stockwerkLeiste.appendChild(knopf);
  });
}

// Schaltet auf ein Stockwerk um und zeichnet alles neu.
// aufRouteZoomen = true: danach so zoomen, dass man die Route gut sieht.
function zeigeStockwerk(nummer, aufRouteZoomen) {
  aktuellesStockwerk = nummer;
  zeichnePlan(planSvg, GEBAEUDE, nummer, aktuellerWeg, { graph: graphFeld.checked });
  zoomNeuerPlan();
  if (aufRouteZoomen) zoomAufRoute(nummer);
  zeichneStockwerkKnoepfe();

  // Schritte des aktuellen Stockwerks hervorheben
  Array.prototype.forEach.call(anleitungListe.children, function (li) {
    li.classList.toggle("aktiv", Number(li.dataset.stockwerk) === nummer);
  });

  // Oberfläche (oberflaeche.js) nachziehen: Kurzzeile, Stockwerk-Kette ...
  if (typeof oberflaecheNeu === "function") oberflaecheNeu();
}

// Zoomt auf den Teil der Route, der auf diesem Stockwerk liegt.
// Ohne Route: ganzen Plan zeigen.
function zoomAufRoute(nummer) {
  const hier = (aktuellerWeg || [])
    .map(function (id) { return findeKnoten(GEBAEUDE, id); })
    .filter(function (k) { return k.stockwerk === nummer; });
  if (hier.length === 0) {
    zoomZuruecksetzen();
    return;
  }
  const xs = hier.map(function (k) { return k.x; });
  const ys = hier.map(function (k) { return k.y; });
  // Mindestens 30 x 30 m zeigen, damit man bei kurzen Wegen die Umgebung sieht
  const mx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
  const my = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
  const halbB = Math.max(10, (Math.max.apply(null, xs) - Math.min.apply(null, xs)) / 2);
  const halbH = Math.max(10, (Math.max.apply(null, ys) - Math.min.apply(null, ys)) / 2);
  zoomAufBereich(mx - halbB, my - halbH, mx + halbB, my + halbH, 4);
}

// Schreibt die Textanleitung. Antippen eines Schritts zeigt sein Stockwerk.
function zeigeAnleitung(schritte) {
  anleitungListe.innerHTML = "";
  schritte.forEach(function (schritt, nr) {
    const li = document.createElement("li");
    li.dataset.stockwerk = schritt.stockwerk;

    const knopf = document.createElement("button");
    knopf.type = "button";
    const symbol = document.createElement("span");
    symbol.className = "schritt-symbol";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = schrittSymbol(schritt.text, nr, schritte.length);
    knopf.appendChild(symbol);
    const text = document.createElement("span");
    text.className = "schritt-text";
    text.textContent = schritt.text;
    knopf.appendChild(text);
    const stock = document.createElement("span");
    stock.className = "schritt-stock";
    stock.textContent = findeStockwerk(GEBAEUDE, schritt.stockwerk).kurz;
    knopf.appendChild(stock);
    knopf.addEventListener("click", function () { naviGehe(nr); });

    li.appendChild(knopf);
    anleitungListe.appendChild(li);
  });
  naviNeu(schritte); // Leiste "Schritt für Schritt" (navi.js)
}

// Kleines Symbol vor jedem Schritt – aus dem Text der Anleitung erraten.
// (Nur Deko: der Text sagt immer alles.)
function schrittSymbol(text, nr, anzahl) {
  const t = text.toLowerCase();
  if (nr === 0) return "●";
  if (nr === anzahl - 1 || /ziel erreicht/.test(t)) return "⚑";
  if (/aufzug/.test(t)) return "⇅";
  if (/treppe.*(oben|hoch|rauf)/.test(t)) return "↗";
  if (/treppe.*(unten|runter|hinab)/.test(t)) return "↘";
  if (/links/.test(t)) return "↰";
  if (/rechts/.test(t)) return "↱";
  return "↑";
}

// Ein Schritt wurde angetippt: Stockwerk zeigen und auf genau dieses
// Wegstück zoomen (mindestens 8 x 8 m plus Rand – nah genug für Türen).
// Am Handy steht der Plan über den Schritten – dann den Plan samt der
// Leisten darüber (Rundgang, Schritt für Schritt) ins Bild holen.
function zeigeSchritt(schritt, li) {
  zeigeStockwerk(schritt.stockwerk, false);
  Array.prototype.forEach.call(anleitungListe.children, function (x) { x.classList.toggle("gewaehlt", x === li); });

  const b = schritt.bereich || [];
  if (b.length === 0) { zoomAufRoute(schritt.stockwerk); return; }
  const xs = b.map(function (k) { return k.x; });
  const ys = b.map(function (k) { return k.y; });
  const mx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
  const my = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
  const halbB = Math.max(3, (Math.max.apply(null, xs) - Math.min.apply(null, xs)) / 2);
  const halbH = Math.max(3, (Math.max.apply(null, ys) - Math.min.apply(null, ys)) / 2);
  zoomAufBereich(mx - halbB, my - halbH, mx + halbB, my + halbH, 1.5);

  const rahmen = document.querySelector(".plan-rahmen").getBoundingClientRect();
  if (rahmen.top < 0 || rahmen.bottom > window.innerHeight) {
    const oben = [rundgangLeiste, naviLeiste].find(function (el) { return !el.hidden; });
    const wie = wenigerBewegung() ? "auto" : "smooth";
    if (oben) oben.scrollIntoView({ behavior: wie, block: "start" });
    else planSvg.scrollIntoView({ behavior: wie, block: "center" });
  }
}

// Liest die Eingabefelder, berechnet die Route und zeigt alles an.
function berechneRoute() {
  const startId = idAusEingabe(GEBAEUDE, startFeld, false);
  const zielId = idAusEingabe(GEBAEUDE, zielFeld, true);

  aktuellerWeg = null;
  zeigeAnleitung([]);
  vergleich.innerHTML = "";

  if (!startId || !zielId) {
    const feld = !startId ? startFeld : zielFeld;
    zeigeMeldung(feld.value.trim() === ""
      ? "Bitte gib " + (feld === startFeld ? "einen Start" : "ein Ziel") + " ein."
      : "„" + feld.value.trim() + "“ wurde nicht eindeutig gefunden. Wähle einen Vorschlag aus der Liste.",
      "fehler");
    zeigeStockwerk(aktuellesStockwerk, true);
    return;
  }

  // Kategorien ("Nächstes WC") haben eine id mit @ vorne
  if (startId.charAt(0) === "@") {
    zeigeMeldung("„" + startFeld.value + "“ geht nur als Ziel. Wähle als Start einen Ort.", "fehler");
    zeigeStockwerk(aktuellesStockwerk, true);
    return;
  }

  const start = findeKnoten(GEBAEUDE, startId);
  setzeEingabe(startFeld, start);
  merkeStandort(startId);
  const optionen = { barrierefrei: barrierefreiFeld.checked };

  if (zielId.charAt(0) === "@") {
    const kategorie = kategorieKnoten(GEBAEUDE).find(function (k) { return k.id === zielId; });
    berechneNaechstes(start, kategorie, optionen);
    return;
  }

  const ziel = findeKnoten(GEBAEUDE, zielId);
  setzeEingabe(zielFeld, ziel);

  const algo = gewaehlterAlgorithmus();
  const ergebnis = ALGORITHMEN[algo].funktion(GEBAEUDE, startId, zielId, optionen);

  if (ergebnis === null) {
    // Gibt es wenigstens einen Weg MIT Treppen? Dann sagen wir das dazu.
    const mitTreppen = optionen.barrierefrei && dijkstra(GEBAEUDE, startId, zielId, {});
    let text = mitTreppen
      ? "Ohne Treppen und Stufen gibt es keinen Weg von " + anzeigeName(start) + " nach " +
        anzeigeName(ziel) + "."
      : "Von " + anzeigeName(start) + " nach " + anzeigeName(ziel) +
        " gibt es keinen Weg. Die beiden Orte sind im Plan nicht verbunden.";

    // Start ist ein Eingang mit Stufen? Dann Eingänge vorschlagen, von denen
    // aus das Ziel barrierefrei erreichbar ist.
    if (mitTreppen && start.typ === "eingang") {
      const andere = GEBAEUDE.knoten.filter(function (k) {
        return k.typ === "eingang" && k.id !== startId &&
          dijkstra(GEBAEUDE, k.id, zielId, optionen) !== null;
      });
      if (andere.length > 0) {
        text += " Barrierefrei geht es über: " +
          andere.map(function (k) { return k.name; }).join(", ") + ".";
      }
    }
    if (mitTreppen) text += " Schalte „Barrierefrei“ aus, um den Weg mit Treppe zu sehen.";

    zeigeMeldung(text, "fehler");
    zeigeStockwerk(start.stockwerk, true);
    return;
  }

  zeigeVergleich(startId, zielId, optionen, algo);
  aktuellerWeg = ergebnis.weg;
  // ca. 70 m pro Minute zu Fuß
  const minuten = Math.max(1, Math.round(ergebnis.laenge / 70));
  zeigeMeldung(Math.round(ergebnis.laenge) + " m · ca. " + minuten + " Min. zu Fuß", "ok");
  zeigeAnleitung(erstelleAnleitung(GEBAEUDE, ergebnis.weg));
  zeigeStockwerk(start.stockwerk, true); // Plan vom Start zeigen, auf Route zoomen

  console.log(ALGORITHMEN[algo].name + ":", ergebnis);
}

// Ziel ist eine Kategorie, z. B. "Nächstes WC": den nächstgelegenen
// passenden Ort suchen. So entscheidet Auto:
//   - mehrere mögliche Ziele -> Dijkstra: findet das nächste in EINER
//     Suche. A* braucht für seine Luftlinien-Schätzung EIN festes Ziel
//     und müsste jedes einzeln suchen.
//   - nur ein mögliches Ziel (z. B. das einzige barrierefreie WC)
//     -> A*, wie bei einem normalen Ziel (wenn die Luftlinie sicher ist).
function berechneNaechstes(start, kategorie, optionen) {
  setzeEingabe(zielFeld, kategorie);

  // Welche Orte passen? Bei "Barrierefrei" nur rollstuhlgerechte.
  function passt(k) {
    return k.kategorie === kategorie.kategorie && (!optionen.barrierefrei || k.barrierefrei === true);
  }

  const anzahlZiele = GEBAEUDE.knoten.filter(passt).length;
  const algo = !istAuto() ? gewaehlterAlgorithmus() : (anzahlZiele === 1 ? AUTO_WAHL : "dijkstra");
  const d = dijkstraZumNaechsten(GEBAEUDE, start.id, passt, optionen);
  const a = astarZumNaechsten(GEBAEUDE, start.id, passt, optionen);
  const ergebnis = algo === "dijkstra" ? d : a;

  if (ergebnis === null) {
    zeigeMeldung("Von " + anzeigeName(start) + " aus ist kein Ziel für „" + kategorie.name + "“" +
      (optionen.barrierefrei ? " barrierefrei" : "") + " erreichbar.", "fehler");
    zeigeStockwerk(start.stockwerk, true);
    return;
  }

  const ziel = findeKnoten(GEBAEUDE, ergebnis.weg[ergebnis.weg.length - 1]);
  aktuellerWeg = ergebnis.weg;
  const minuten = Math.max(1, Math.round(ergebnis.laenge / 70));
  zeigeMeldung(kategorie.name + ": " + anzeigeName(ziel) + " · " + Math.round(ergebnis.laenge) +
    " m · ca. " + minuten + " Min. zu Fuß", "ok");

  // Vergleich: Dijkstra braucht 1 Suche, A* eine pro passendem Ort
  vergleich.innerHTML = "";
  const astarText = a.suchen === 1 ? "1 Suche" : a.suchen + " Suchen, eine pro Ziel";
  [["dijkstra", d, "1 Suche"], ["astar", a, astarText]].forEach(function (z) {
    const zeile = document.createElement("span");
    zeile.className = z[0] === algo ? "gewaehlt" : "";
    zeile.textContent = ALGORITHMEN[z[0]].name + ": " + z[1].besucht + " Knoten untersucht (" + z[2] + ")";
    vergleich.appendChild(zeile);
  });
  if (istAuto()) {
    const info = document.createElement("span");
    info.textContent = anzahlZiele === 1
      ? "Auto: " + ALGORITHMEN[algo].name + " gewählt (nur ein mögliches Ziel)"
      : "Auto: Dijkstra gewählt (" + anzahlZiele + " mögliche Ziele – A* braucht ein festes Ziel)";
    vergleich.appendChild(info);
  }

  zeigeAnleitung(erstelleAnleitung(GEBAEUDE, ergebnis.weg));
  zeigeStockwerk(start.stockwerk, true);
  console.log(ALGORITHMEN[algo].name + " (" + kategorie.name + "):", ergebnis);
}

// Rechnet die Route mit BEIDEN Algorithmen und zeigt, wie viele Knoten
// jeder untersuchen musste. Beide müssen dieselbe Länge finden!
function zeigeVergleich(startId, zielId, optionen, algo) {
  const d = dijkstra(GEBAEUDE, startId, zielId, optionen);
  const a = astar(GEBAEUDE, startId, zielId, optionen);

  vergleich.innerHTML = "";
  [["dijkstra", d], ["astar", a]].forEach(function (paar) {
    const zeile = document.createElement("span");
    zeile.className = paar[0] === algo ? "gewaehlt" : "";
    zeile.textContent = ALGORITHMEN[paar[0]].name + ": " + paar[1].besucht + " Knoten untersucht";
    vergleich.appendChild(zeile);
  });

  if (istAuto()) {
    const info = document.createElement("span");
    info.textContent = "Auto: " + ALGORITHMEN[algo].name + " gewählt (" + AUTO_GRUND + ")";
    vergleich.appendChild(info);
  }

  // Kanten haben auch Längen wie 2.3 m: beim Zusammenzählen entstehen
  // winzige Rundungsfehler, deshalb mit etwas Spielraum vergleichen.
  if (Math.abs(d.laenge - a.laenge) > 0.01) {
    const warnung = document.createElement("span");
    warnung.className = "warnung";
    warnung.textContent = "Achtung: unterschiedliche Längen (" + Math.round(d.laenge) + " m / " + Math.round(a.laenge) +
      " m). Prüfe in data.js, ob eine Kante kürzer als die Luftlinie ist.";
    vergleich.appendChild(warnung);
  }
}

// Formular abschicken (Knopf oder Enter-Taste) → Route berechnen
document.getElementById("suche").addEventListener("submit", function (e) {
  e.preventDefault(); // Seite nicht neu laden
  schliesseZielInfo();
  rundgangBeenden();
  berechneRoute();
});

// Algorithmus oder "Barrierefrei" geändert → sofort neu berechnen
document.querySelectorAll('input[name="algo"]').forEach(function (feld) {
  feld.addEventListener("change", berechneRoute);
});
barrierefreiFeld.addEventListener("change", berechneRoute);

// "Graph zeigen": Knoten und Kanten einblenden (zum Prüfen der Daten)
graphFeld.addEventListener("change", function () {
  koordinaten.hidden = !graphFeld.checked;
  zeigeStockwerk(aktuellesStockwerk, false); // Zoom beibehalten
});

// Antippen des Plans bei "Graph zeigen": x/y in Metern anzeigen.
// So findest du die Koordinaten für neue Knoten in data.js.
planSvg.addEventListener("click", function (e) {
  if (zoomWarGeste()) return; // war Verschieben/Zoomen, kein Antippen
  // Bildschirm-Pixel in SVG-Koordinaten (= Meter) umrechnen
  const p = zoomPunkt(e.clientX, e.clientY);

  // Einfach so auf einen Raum getippt: zeigen, was dort ist
  if (!planWahl && !graphFeld.checked) {
    const ort = naechsterKnoten(p, true);
    if (ort && luftlinie(ort, p) < 4) zeigeZielInfo(ort);
    return;
  }

  // "Start/Ziel im Plan wählen": angetippten Ort eintragen.
  // Als Ziel nur echte Orte (Räume, Treppen ...), keine Flurpunkte.
  if (planWahl) {
    const modus = planWahl;
    const ort = naechsterKnoten(p, modus === "ziel");
    planWahlModus(null);
    if (ort && modus === "start") {
      setzeEingabe(startFeld, ort);
      berechneRoute();
    } else if (ort) {
      zeigeZielInfo(ort); // erst zeigen, was dort ist
    }
    return;
  }

  const naechster = naechsterKnoten(p, false);
  koordinaten.textContent = "x: " + p.x.toFixed(1) + ", y: " + p.y.toFixed(1) +
    (naechster ? "  ·  nächster Knoten: " + naechster.id + " (" +
      luftlinie(naechster, p).toFixed(1) + " m entfernt)" : "");
});

// Sucht den Knoten auf dem aktuellen Stockwerk, der dem Punkt p am
// nächsten liegt (oder null, wenn es dort keine Knoten gibt).
// ohneFlur = true: Flurpunkte überspringen, nur echte Orte.
function naechsterKnoten(p, ohneFlur) {
  let naechster = null;
  GEBAEUDE.knoten.forEach(function (k) {
    if (k.stockwerk !== aktuellesStockwerk) return;
    if (ohneFlur && k.typ === "flur") return;
    if (!naechster || luftlinie(k, p) < luftlinie(naechster, p)) naechster = k;
  });
  return naechster;
}

// ----- Start oder Ziel im Plan wählen -----
// Knopf drücken, dann in den Plan tippen: Der nächste Ort wird Start
// bzw. Ziel. planWahl ist null (aus), "start" oder "ziel".
let planWahl = null;
const startKnopf = document.getElementById("standort-knopf");
const zielKnopf = document.getElementById("ziel-knopf");

function planWahlModus(modus) {
  planWahl = modus;
  startKnopf.setAttribute("aria-pressed", modus === "start" ? "true" : "false");
  zielKnopf.setAttribute("aria-pressed", modus === "ziel" ? "true" : "false");
  planSvg.classList.toggle("standort-modus", modus !== null);
  const hinweis = document.getElementById("plan-hinweis");
  hinweis.hidden = modus === null;
  if (modus === "start") {
    hinweis.textContent = "Tippe auf die Stelle, an der du gerade bist. Stockwerk vorher oben wählen.";
  } else if (modus === "ziel") {
    hinweis.textContent = "Tippe auf den Raum, zu dem du willst. Stockwerk vorher oben wählen.";
  }
}
function planWahlKnopf(knopf, modus) {
  knopf.addEventListener("click", function () {
    planWahlModus(planWahl === modus ? null : modus); // nochmal drücken = aus
    if (planWahl && typeof blattKlein === "function") blattKlein(); // Plan frei machen
  });
}
planWahlKnopf(startKnopf, "start");
planWahlKnopf(zielKnopf, "ziel");

// ----- Vorschau: Was ist am Ziel? -----
// Bevor die Route kommt, zeigt eine Karte Foto, Beschreibung und – für den
// Tag der offenen Tür – den Stand. Die Texte stehen in data.js bei jedem
// Ort (foto, info, stand). Fehlt etwas, wird es einfach weggelassen.
const zielInfo = document.getElementById("ziel-info");
let vorschauOrt = null;

const TYP_NAMEN = { raum: "Raum", treppe: "Treppe", aufzug: "Aufzug", eingang: "Eingang" };

function zeigeZielInfo(ort) {
  // Nichts über den Ort bekannt (kein Foto, keine Beschreibung, kein Stand)?
  // Dann gibt es nichts zu zeigen – gleich die Route dorthin.
  if (!(ort.foto || ort.info || ort.stand || ort.gesperrt)) {
    schliesseZielInfo();
    rundgangBeenden();
    setzeEingabe(zielFeld, ort);
    berechneRoute();
    return;
  }
  vorschauOrt = ort;
  const foto = document.getElementById("ziel-foto");
  if (ort.foto) {
    foto.src = ort.foto;
    foto.alt = "Foto: " + anzeigeName(ort);
    foto.hidden = false;
    foto.onerror = function () { foto.hidden = true; }; // Datei fehlt → kein kaputtes Bild
  } else {
    foto.hidden = true;
    foto.removeAttribute("src");
  }
  document.getElementById("ziel-titel").textContent = anzeigeName(ort);
  document.getElementById("ziel-ort").textContent =
    (TYP_NAMEN[ort.typ] || "Ort") + " · " + findeStockwerk(GEBAEUDE, ort.stockwerk).name;

  const beschreibung = document.getElementById("ziel-beschreibung");
  beschreibung.textContent = ort.info || "";
  beschreibung.hidden = !ort.info;
  const stand = document.getElementById("ziel-stand");
  stand.querySelector("span").textContent = ort.stand || "";
  stand.hidden = !ort.stand;
  document.getElementById("ziel-gesperrt").hidden = !ort.gesperrt;
  document.getElementById("ziel-leer").hidden = Boolean(ort.foto || ort.info || ort.stand || ort.gesperrt);

  zielInfo.hidden = false;

  // Im Plan nur das Ziel zeigen (roter Punkt), noch ohne Route
  aktuellerWeg = [ort.id];
  zeigeAnleitung([]);
  vergleich.innerHTML = "";
  meldung.textContent = "";
  meldung.className = "meldung";
  zeigeStockwerk(ort.stockwerk, true);
  if (typeof blattGross === "function") blattGross();
  zielInfo.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function schliesseZielInfo() {
  zielInfo.hidden = true;
  vorschauOrt = null;
}

document.getElementById("ziel-route").addEventListener("click", function () {
  rundgangBeenden();
  setzeEingabe(zielFeld, vorschauOrt);
  schliesseZielInfo();
  berechneRoute();
});
document.getElementById("ziel-zu").addEventListener("click", function () {
  schliesseZielInfo();
  berechneRoute(); // wieder die Route zum Ziel im Feld zeigen
});

// ----- Letzten Standort merken -----
// localStorage speichert Text im Browser dieses Handys – auch nach dem
// Schließen. try/catch, weil das z. B. im privaten Modus verboten sein kann.
const SPEICHER_SCHLUESSEL = "schulnavi-standort";

function merkeStandort(id) {
  try { localStorage.setItem(SPEICHER_SCHLUESSEL, id); } catch (fehler) { /* egal */ }
}

function gemerkterStandort() {
  try {
    const id = localStorage.getItem(SPEICHER_SCHLUESSEL);
    return id ? findeKnoten(GEBAEUDE, id) : null; // null, falls es den Ort nicht mehr gibt
  } catch (fehler) {
    return null;
  }
}

// Knopf ⇅: Start und Ziel tauschen
document.getElementById("tauschen").addEventListener("click", function () {
  const s = { value: startFeld.value, id: startFeld.dataset.id };
  startFeld.value = zielFeld.value;
  zielFeld.value = s.value;
  if (zielFeld.dataset.id) startFeld.dataset.id = zielFeld.dataset.id; else delete startFeld.dataset.id;
  if (s.id) zielFeld.dataset.id = s.id; else delete zielFeld.dataset.id;
  schliesseZielInfo();
  rundgangBeenden();
  berechneRoute();
});

// Beim Start: Daten prüfen, Zoom und Suche einrichten, Beispielroute zeigen
pruefeDaten(GEBAEUDE);
richteZoomEin(planSvg, document.getElementById("zoom-rein"),
  document.getElementById("zoom-raus"), document.getElementById("zoom-ganz"));
richteSucheEin(GEBAEUDE, startFeld, document.getElementById("start-liste"), false);
richteSucheEin(GEBAEUDE, zielFeld, document.getElementById("ziel-liste"), true, function (k) {
  if (k.typ === "kategorie") { schliesseZielInfo(); rundgangBeenden(); berechneRoute(); } else zeigeZielInfo(k);
});

// Schnellziel-Knöpfe ("Nächstes WC" ...) aus den Kategorien in data.js
kategorieKnoten(GEBAEUDE).forEach(function (kategorie) {
  const knopf = document.createElement("button");
  knopf.type = "button";
  knopf.className = "chip chip-ziel";
  knopf.textContent = kategorie.name;
  knopf.addEventListener("click", function () {
    setzeEingabe(zielFeld, kategorie);
    schliesseZielInfo();
    rundgangBeenden();
    berechneRoute();
  });
  // ganz vorne in die Schnellwahl (vor "Barrierefrei")
  const schnellziele = document.getElementById("schnellziele");
  schnellziele.insertBefore(knopf, schnellziele.firstChild);
});
// Start: der zuletzt benutzte Standort – sonst der erste Eingang.
// Ziel (Beispiel): der letzte Raum aus data.js.
const ersterEingang = GEBAEUDE.knoten.find(function (k) { return k.typ === "eingang"; });
const raeume = GEBAEUDE.knoten.filter(function (k) { return k.typ === "raum"; });
// Ein Link wie ...index.html?start=E_HAUPT&ziel=215 (z. B. hinter einem
// QR-Code am Eingang) gibt Start und/oder Ziel fest vor.
const adresse = new URLSearchParams(location.search);
function ausAdresse(name) {
  const id = adresse.get(name);
  return id ? (findeKnoten(GEBAEUDE, id) ||
    kategorieKnoten(GEBAEUDE).find(function (k) { return k.id === id; }) || null) : null;
}
const startAusLink = ausAdresse("start");
// ?bf=1: barrierefreie Route (ohne Treppen)
if (adresse.get("bf") === "1") barrierefreiFeld.checked = true;
setzeEingabe(startFeld, startAusLink || gemerkterStandort() || ersterEingang || GEBAEUDE.knoten[0]);
setzeEingabe(zielFeld, ausAdresse("ziel") || raeume[raeume.length - 1] || GEBAEUDE.knoten[1]);
// ?rundgang=<id> startet gleich einen Rundgang, sonst Beispielroute
const rundgangAusLink = (GEBAEUDE.rundgaenge || []).find(function (r) {
  return r.id === adresse.get("rundgang");
});
if (rundgangAusLink) starteRundgang(rundgangAusLink);
else berechneRoute();

// ----- Offline -----
// sw.js speichert alle Dateien im Browser. Danach funktioniert die App
// auch ohne Internet (z. B. bei schlechtem WLAN im Schulhaus).
// Das geht nur über http(s), nicht beim Öffnen per Doppelklick (file://).
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  // Übernimmt eine neue Version (neues sw.js), Seite einmal neu laden,
  // damit sofort die neuen Dateien zu sehen sind.
  const hatteAlten = !!navigator.serviceWorker.controller;
  let neuGeladen = false;
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (!hatteAlten || neuGeladen) return;
    neuGeladen = true;
    location.reload();
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function () {
    return navigator.serviceWorker.ready;
  }).then(function () {
    document.getElementById("offline-hinweis").hidden = false;
  }).catch(function () { /* z. B. im privaten Modus nicht erlaubt – dann eben online */ });
}
