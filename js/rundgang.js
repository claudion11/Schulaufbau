// =====================================================================
// rundgang.js – "Was ist wo?" und Rundgänge (Tag der offenen Tür)
// ---------------------------------------------------------------------
// "Was ist wo?": Liste aller Orte mit einem Stand (Feld "stand" in
//   data.js), nach Stockwerk sortiert. Antippen öffnet die Vorschau-Karte.
// Rundgang: Stationen aus data.js (rundgaenge) der Reihe nach ablaufen.
//   Erst geht es vom Start zur 1. Station, dann mit "Nächste Station"
//   von dort zur 2. usw. Link zum direkten Starten: ?rundgang=<id>
// =====================================================================

const staendeKnopf = document.getElementById("staende-knopf");
const staendeListe = document.getElementById("staende");
const rundgangLeiste = document.getElementById("rundgang-leiste");
const rundgangText = document.getElementById("rundgang-text");
const rundgangWeiterKnopf = document.getElementById("rundgang-weiter");

// Der laufende Rundgang: { r: Rundgang aus data.js, nr: Index der Station } oder null
let rundgang = null;

// ----- "Was ist wo?" -----

function zeigeStaende(an) {
  staendeListe.hidden = !an;
  staendeKnopf.setAttribute("aria-expanded", an ? "true" : "false");
  if (an) {
    baueStaende();
    if (typeof blattGross === "function") blattGross();
  }
}

// Baut die Liste neu auf (nur mit textContent – Texte aus data.js werden
// nie als HTML eingefügt).
function baueStaende() {
  staendeListe.innerHTML = "";
  const kopf = document.createElement("h2");
  kopf.textContent = "Was ist wo?";
  staendeListe.appendChild(kopf);

  // Rundgänge oben
  (GEBAEUDE.rundgaenge || []).forEach(function (r) {
    const karte = document.createElement("div");
    karte.className = "rundgang-karte";
    const titel = document.createElement("strong");
    titel.textContent = r.name;
    const info = document.createElement("span");
    info.textContent = r.stationen.length + " Stationen: " + r.stationen.map(function (id) {
      const k = findeKnoten(GEBAEUDE, id);
      return k ? (k.kurz || k.name) : id;
    }).join(" → ");
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.textContent = "Rundgang starten";
    knopf.addEventListener("click", function () { starteRundgang(r); });
    karte.appendChild(titel);
    karte.appendChild(info);
    karte.appendChild(knopf);
    staendeListe.appendChild(karte);
  });

  // Stände nach Stockwerk
  // Räume ohne Zutritt für Besucher gehören nicht in die Liste
  const mitStand = GEBAEUDE.knoten.filter(function (k) { return k.stand && !k.gesperrt; });
  if (mitStand.length === 0) {
    const leer = document.createElement("p");
    leer.className = "ziel-leer";
    leer.textContent = "Noch keine Stände eingetragen.";
    staendeListe.appendChild(leer);
    return;
  }
  GEBAEUDE.stockwerke.forEach(function (s) {
    const hier = mitStand.filter(function (k) { return k.stockwerk === s.nummer; });
    if (hier.length === 0) return;
    const h = document.createElement("h3");
    h.textContent = s.name;
    staendeListe.appendChild(h);
    const ul = document.createElement("ul");
    hier.forEach(function (k) {
      const li = document.createElement("li");
      const knopf = document.createElement("button");
      knopf.type = "button";
      const name = document.createElement("strong");
      name.textContent = anzeigeName(k);
      const stand = document.createElement("span");
      stand.textContent = k.stand;
      knopf.appendChild(name);
      knopf.appendChild(stand);
      knopf.addEventListener("click", function () {
        zeigeStaende(false);
        zeigeZielInfo(k);
      });
      li.appendChild(knopf);
      ul.appendChild(li);
    });
    staendeListe.appendChild(ul);
  });
}

staendeKnopf.addEventListener("click", function () { zeigeStaende(staendeListe.hidden); });

// ----- Rundgang -----

function station(nr) {
  return findeKnoten(GEBAEUDE, rundgang.r.stationen[nr]);
}

// Gibt es nach der aktuellen Station noch eine?
function rundgangHatNaechste() {
  return rundgang !== null && rundgang.nr < rundgang.r.stationen.length - 1;
}

function starteRundgang(r) {
  zeigeStaende(false);
  schliesseZielInfo();
  rundgang = { r: r, nr: 0 };
  rundgangRoute();
}

// Route zur aktuellen Station berechnen. Ab der 2. Station ist der
// Start die vorige Station.
function rundgangRoute() {
  if (rundgang.nr > 0) setzeEingabe(startFeld, station(rundgang.nr - 1));
  setzeEingabe(zielFeld, station(rundgang.nr));
  berechneRoute();
  rundgangZeichnen();
}

function rundgangWeiter() {
  if (!rundgangHatNaechste()) return;
  rundgang.nr++;
  rundgangRoute();
}

// beenden: Rundgang abbrechen (z. B. weil man selbst ein anderes Ziel wählt)
function rundgangBeenden() {
  if (rundgang === null) return;
  rundgang = null;
  rundgangZeichnen();
  naviZeichnen();
}

function rundgangZeichnen() {
  rundgangLeiste.hidden = rundgang === null;
  if (rundgang === null) return;
  const s = station(rundgang.nr);
  const gesamt = rundgang.r.stationen.length;
  rundgangText.textContent = "";
  const kopf = document.createElement("strong");
  kopf.textContent = rundgang.r.name + " · Station " + (rundgang.nr + 1) + " von " + gesamt + ": ";
  rundgangText.appendChild(kopf);
  rundgangText.appendChild(document.createTextNode(s.kurz || s.name));
  if (s.stand) {
    const stand = document.createElement("span");
    stand.className = "rundgang-stand";
    stand.textContent = s.stand;
    rundgangText.appendChild(stand);
  }
  const letzte = !rundgangHatNaechste();
  rundgangWeiterKnopf.hidden = letzte;
  document.getElementById("rundgang-ende").textContent = letzte ? "Fertig" : "Beenden";
  if (letzte) {
    rundgangText.appendChild(document.createTextNode(" – letzte Station!"));
  }
  naviZeichnen();
}

rundgangWeiterKnopf.addEventListener("click", rundgangWeiter);
document.getElementById("rundgang-ende").addEventListener("click", rundgangBeenden);
