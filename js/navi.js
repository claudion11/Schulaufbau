// =====================================================================
// navi.js – Schritt für Schritt navigieren
// ---------------------------------------------------------------------
// Über dem Plan steht eine Leiste:  ◀  Schritt 2 von 7: Gehe 8 m …  ▶
// ▶ springt zum nächsten Schritt, der Plan zoomt auf genau dieses
// Wegstück. So muss man unterwegs nicht in der Liste suchen.
// Auch die Pfeiltasten ← und → funktionieren (am PC).
// Läuft ein Rundgang und ist man am Ende der Route, wird aus ▶
// "Nächste Station" (siehe rundgang.js).
// =====================================================================

const naviLeiste = document.getElementById("navi");
const naviText = document.getElementById("navi-text");
const naviZurueck = document.getElementById("navi-zurueck");
const naviWeiter = document.getElementById("navi-weiter");

let naviSchritte = []; // die Schritte der aktuellen Route
let naviIndex = -1;    // welcher Schritt gerade gezeigt wird (-1 = noch keiner)

// Neue Route: Leiste zurücksetzen (wird von zeigeAnleitung aufgerufen)
function naviNeu(schritte) {
  naviSchritte = schritte;
  naviIndex = -1;
  naviZeichnen();
}

// Zu Schritt i springen: Schritt markieren und auf ihn zoomen
function naviGehe(i) {
  if (naviSchritte.length === 0) return;
  naviIndex = Math.max(0, Math.min(naviSchritte.length - 1, i));
  zeigeSchritt(naviSchritte[naviIndex], anleitungListe.children[naviIndex]);
  naviZeichnen();
}

// Ist man am letzten Schritt und ein Rundgang hat noch Stationen?
function naviNaechsteStation() {
  return naviIndex === naviSchritte.length - 1 && rundgangHatNaechste();
}

function naviZeichnen() {
  naviLeiste.hidden = naviSchritte.length < 2;
  if (naviLeiste.hidden) return;

  if (naviIndex < 0) {
    naviText.textContent = "Schritt für Schritt: tippe auf ▶";
  } else {
    naviText.textContent = "";
    const nr = document.createElement("strong");
    nr.textContent = (naviIndex + 1) + "/" + naviSchritte.length + " ";
    naviText.appendChild(nr);
    naviText.appendChild(document.createTextNode(naviSchritte[naviIndex].text));
  }
  naviZurueck.disabled = naviIndex <= 0;

  if (naviNaechsteStation()) {
    naviWeiter.disabled = false;
    naviWeiter.textContent = "Station ▶";
    naviWeiter.setAttribute("aria-label", "Weiter zur nächsten Station");
  } else {
    naviWeiter.disabled = naviIndex >= naviSchritte.length - 1;
    naviWeiter.textContent = "▶";
    naviWeiter.setAttribute("aria-label", "Nächster Schritt");
  }
  naviWeiter.classList.toggle("station", naviNaechsteStation());
}

naviZurueck.addEventListener("click", function () { naviGehe(naviIndex - 1); });
naviWeiter.addEventListener("click", function () {
  if (naviNaechsteStation()) rundgangWeiter();
  else naviGehe(naviIndex + 1);
});

// Pfeiltasten – aber nicht, während man in ein Eingabefeld tippt
document.addEventListener("keydown", function (e) {
  if (naviLeiste.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
  const ziel = e.target;
  if (ziel && (ziel.tagName === "INPUT" || ziel.tagName === "TEXTAREA" || ziel.isContentEditable)) return;
  if (e.key === "ArrowRight" && !naviWeiter.disabled) { naviWeiter.click(); e.preventDefault(); }
  if (e.key === "ArrowLeft" && !naviZurueck.disabled) { naviGehe(naviIndex - 1); e.preventDefault(); }
});
