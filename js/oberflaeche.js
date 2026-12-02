// =====================================================================
// oberflaeche.js – Umschalter Besucher/Admin, Blatt und Kurzzeile
// ---------------------------------------------------------------------
// Rechnet nichts aus, sondern kümmert sich nur ums Aussehen:
//   - Umschalter oben: Besucher <-> Admin (merkt sich die Wahl, Link mit
//     #admin öffnet gleich den Admin). Admin nur mit Passwort, siehe zugang.js
//   - Handy: das "Blatt" unten ist klein (Zusammenfassung + Schritt-Leiste)
//     oder groß (alle Schritte). Griff antippen oder hochziehen.
//   - Handy: steht eine Route da, schrumpft die Suche auf eine Zeile
//     "Start → Ziel". Antippen klappt sie wieder auf.
//   - Zeile unter der Meldung: durch welche Stockwerke die Route führt.
// oberflaecheNeu() ruft app.js nach jedem Neuzeichnen auf.
// =====================================================================

const MODUS_SCHLUESSEL = "schulnavi-modus";
const blatt = document.getElementById("blatt");
const blattGriff = document.getElementById("blatt-griff");
const suchKarte = document.getElementById("suche");
const suchKurz = document.getElementById("such-kurz");
const routeKette = document.getElementById("route-kette");

// Handy-Ansicht? (muss zur Grenze in style.css passen)
function istHandy() {
  return !window.matchMedia("(min-width: 900px)").matches;
}

// ----- Besucher / Admin -----
// beiModuswechsel: andere Teile (admin.js) können sich hier eintragen
const beiModuswechsel = [];

function aktuellerModus() {
  return document.body.dataset.modus;
}

function setzeModus(modus, merken) {
  // Admin nur auf freigeschalteten Geräten (zugang.js), sonst erst Passwort
  if (modus === "admin" && !zugangAnzeigen()) {
    zeigeLogin(function () { setzeModus("admin", merken); });
    return;
  }
  document.body.dataset.modus = modus;
  document.querySelectorAll("[data-nur]").forEach(function (el) {
    el.hidden = el.dataset.nur !== modus;
  });
  document.getElementById("modus-besucher").setAttribute("aria-pressed", modus === "besucher" ? "true" : "false");
  document.getElementById("modus-admin").setAttribute("aria-pressed", modus === "admin" ? "true" : "false");
  if (merken) {
    try { localStorage.setItem(MODUS_SCHLUESSEL, modus); } catch (fehler) { /* egal */ }
  }
  beiModuswechsel.forEach(function (f) { f(modus); });
}

document.getElementById("modus-besucher").addEventListener("click", function () { setzeModus("besucher", true); });
document.getElementById("modus-admin").addEventListener("click", function () { setzeModus("admin", true); });

// ----- Blatt (nur Handy) -----
function blattGross() {
  if (!istHandy()) return;
  blatt.dataset.gross = "true";
  blattGriff.setAttribute("aria-expanded", "true");
}
function blattKlein() {
  blatt.dataset.gross = "false";
  blattGriff.setAttribute("aria-expanded", "false");
  blatt.querySelector(".blatt-inhalt").scrollTop = 0;
}
blattGriff.addEventListener("click", function () {
  if (blatt.dataset.gross === "true") blattKlein(); else blattGross();
});

// Am Griff ziehen: nach oben = groß, nach unten = klein
(function () {
  let startY = null;
  blattGriff.addEventListener("pointerdown", function (e) { startY = e.clientY; });
  window.addEventListener("pointerup", function (e) {
    if (startY === null) return;
    const dy = e.clientY - startY;
    startY = null;
    if (dy < -30) blattGross();
    if (dy > 30) blattKlein();
  });
})();

// Blatt groß und man tippt daneben (oben auf den Rest): wieder klein
document.addEventListener("pointerdown", function (e) {
  if (blatt.dataset.gross === "true" && !blatt.contains(e.target)) blattKlein();
});

// Ein Schritt angetippt (Handy, Blatt groß): Blatt klein machen, damit
// man den Plan mit dem Wegstück sieht.
document.getElementById("anleitung").addEventListener("click", function () {
  if (istHandy()) blattKlein();
});

// ----- Kurzzeile der Suche (nur Handy) -----
function sucheAufklappen() {
  suchKarte.classList.remove("kompakt");
  suchKurz.setAttribute("aria-expanded", "true");
}
function sucheZuklappen() {
  suchKarte.classList.add("kompakt");
  suchKurz.setAttribute("aria-expanded", "false");
}
suchKurz.addEventListener("click", function () {
  sucheAufklappen();
  blattKlein();
  zielFeld.focus();
});

// Abschicken: Tastatur schließen (Handy)
suchKarte.addEventListener("submit", function () {
  if (istHandy()) document.activeElement.blur();
});

// Text für die Kurzzeile: kurz halten ("305" statt "305 · Klassenzimmer")
function kurzText(feld) {
  const k = feld.dataset.id ? (findeKnoten(GEBAEUDE, feld.dataset.id) ||
    kategorieKnoten(GEBAEUDE).find(function (x) { return x.id === feld.dataset.id; })) : null;
  return k ? anzeigeName(k) : feld.value;
}

// Nach jedem Neuzeichnen (von app.js aufgerufen)
let letzterWeg = null;
function oberflaecheNeu() {
  const route = aktuellerWeg && aktuellerWeg.length > 1;

  // Stockwerk-Kette: "EG → 2. OG → 3. OG"
  const kette = [];
  stockwerkeDerRoute().forEach(function (s) { if (kette[kette.length - 1] !== s) kette.push(s); });
  routeKette.hidden = !route || kette.length < 2;
  routeKette.textContent = "";
  kette.forEach(function (s, i) {
    if (i > 0) routeKette.appendChild(document.createTextNode(" → "));
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = findeStockwerk(GEBAEUDE, s).kurz;
    b.classList.toggle("aktiv", s === aktuellesStockwerk);
    b.addEventListener("click", function () { zeigeStockwerk(s, true); });
    routeKette.appendChild(b);
  });

  // Neue Route? Dann Kurzzeile füllen und (Handy) Suche zuklappen
  if (aktuellerWeg !== letzterWeg) {
    letzterWeg = aktuellerWeg;
    document.getElementById("such-kurz-start").textContent = kurzText(startFeld);
    document.getElementById("such-kurz-ziel").textContent = kurzText(zielFeld);
    if (route && /ok/.test(meldung.className)) sucheZuklappen();
    else if (/fehler/.test(meldung.className)) sucheAufklappen();
  }
}

// Vergleich Dijkstra / A* nur auf Wunsch (Einstellung im Admin)
const vergleichSchalter = document.getElementById("vergleich-zeigen");
function vergleichAnzeigen() {
  document.body.classList.toggle("mit-vergleich", vergleichSchalter.checked);
  try { localStorage.setItem("schulnavi-vergleich", vergleichSchalter.checked ? "1" : ""); } catch (fehler) { /* egal */ }
}
try { vergleichSchalter.checked = localStorage.getItem("schulnavi-vergleich") === "1"; } catch (fehler) { /* egal */ }
vergleichSchalter.addEventListener("change", vergleichAnzeigen);
vergleichAnzeigen();

// Beim Start: Modus aus dem Link (#admin) oder dem letzten Besuch.
// Kommt jemand über einen QR-Code (?ziel=...), ist er immer Besucher.
(function () {
  let modus = "besucher";
  const mitZiel = new URLSearchParams(location.search).has("ziel");
  const frei = zugangAnzeigen();
  if (location.hash === "#admin") modus = "admin";
  else if (!mitZiel) {
    try { if (localStorage.getItem(MODUS_SCHLUESSEL) === "admin") modus = "admin"; } catch (fehler) { /* egal */ }
  }
  // Nicht freigeschaltet: Besucher. Nur bei #admin gleich nach dem Passwort fragen.
  if (modus === "admin" && !frei) {
    setzeModus("besucher", false);
    if (location.hash === "#admin") setzeModus("admin", true);
  } else {
    setzeModus(modus, false);
  }
  oberflaecheNeu();
})();
