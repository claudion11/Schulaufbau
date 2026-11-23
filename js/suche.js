// =====================================================================
// suche.js – Eingabefeld mit Autovervollständigung
// ---------------------------------------------------------------------
// Beim Tippen erscheint unter dem Feld eine Liste passender Orte.
// Gesucht wird in Raumnummer UND Name ("r10" findet R101, R102, R103;
// "chem" findet den Chemiesaal). Flurkreuzungen werden nicht angeboten.
// Im Ziel-Feld gibt es zusätzlich die Kategorien, z. B. "Nächstes WC".
// Bedienung: antippen/anklicken, oder Pfeiltasten + Enter, Esc schließt.
// =====================================================================

// Gibt bis zu 8 Knoten zurück, die zum Suchtext passen.
// Kategorien ("Nächstes WC") kommen zuerst, dann Treffer, die mit dem
// Suchtext ANFANGEN.
function sucheKnoten(daten, text, mitKategorien) {
  const t = text.trim().toLowerCase();
  if (t === "") return [];

  const kandidaten = (mitKategorien ? kategorieKnoten(daten) : []).concat(daten.knoten);
  const treffer = kandidaten.filter(function (k) {
    if (k.typ === "flur") return false;
    const woerter = k.id + " " + k.name + " " + (k.suchwoerter || "");
    return woerter.toLowerCase().indexOf(t) !== -1;
  });

  function punkte(k) {
    if (k.typ === "kategorie") return 2;
    return (k.id.toLowerCase().indexOf(t) === 0 || k.name.toLowerCase().indexOf(t) === 0) ? 1 : 0;
  }
  treffer.sort(function (a, b) { return punkte(b) - punkte(a); });
  return treffer.slice(0, 8);
}

// Findet zu einem Eingabefeld die Knoten-id, oder null.
//   1. Wurde etwas aus der Liste gewählt? Dann steht die id in input.dataset.id
//   2. Sonst: genauer Treffer bei id, Name oder Anzeigename
//   3. Sonst: wenn die Suche genau EINEN Treffer hat, nimm den
function idAusEingabe(daten, input, mitKategorien) {
  if (input.dataset.id) return input.dataset.id;

  const t = input.value.trim().toLowerCase();
  const kandidaten = (mitKategorien ? kategorieKnoten(daten) : []).concat(daten.knoten);
  const genau = kandidaten.find(function (k) {
    return k.id.toLowerCase() === t || k.name.toLowerCase() === t ||
      anzeigeName(k).toLowerCase() === t;
  });
  if (genau) return genau.id;

  const treffer = sucheKnoten(daten, input.value, mitKategorien);
  return treffer.length === 1 ? treffer[0].id : null;
}

// Trägt einen Knoten in ein Eingabefeld ein.
function setzeEingabe(input, knoten) {
  input.value = anzeigeName(knoten);
  input.dataset.id = knoten.id;
}

// Macht aus einem <input> und einer leeren <ul> eine Suche mit Vorschlägen.
// mitKategorien = true: auch "Nächstes WC" usw. vorschlagen (nur beim Ziel).
// beiWahl (optional): Funktion, die nach dem Auswählen aufgerufen wird.
function richteSucheEin(daten, input, liste, mitKategorien, beiWahl) {
  let treffer = [];
  let markiert = -1; // welcher Vorschlag mit den Pfeiltasten gewählt ist

  function schliesse() {
    liste.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }

  function waehle(knoten) {
    setzeEingabe(input, knoten);
    schliesse();
    if (beiWahl) beiWahl(knoten);
  }

  // Liste neu aufbauen
  function zeige() {
    liste.innerHTML = "";
    if (treffer.length === 0) {
      schliesse();
      return;
    }
    treffer.forEach(function (k, i) {
      const li = document.createElement("li");
      li.id = liste.id + "-" + i;
      li.setAttribute("role", "option");
      if (i === markiert) {
        li.className = "markiert";
        input.setAttribute("aria-activedescendant", li.id);
      }
      li.textContent = anzeigeName(k);

      const stock = document.createElement("span");
      stock.className = "vorschlag-stock";
      stock.textContent = k.typ === "kategorie" ? "automatisch" :
        findeStockwerk(daten, k.stockwerk).kurz + (k.gesperrt ? " · 🔒 kein Zutritt" : "");
      li.appendChild(stock);

      // Maus: mousedown verhindern, damit das Feld den Fokus behält,
      // dann beim Klick auswählen.
      li.addEventListener("mousedown", function (e) { e.preventDefault(); });
      li.addEventListener("click", function () { waehle(k); });

      // Finger (Handy): direkt beim Loslassen auswählen. preventDefault
      // verhindert den "Geister-Klick", der sonst danach auf dem Element
      // UNTER der (dann geschlossenen) Liste landen würde.
      // Wurde der Finger bewegt (Wischen), wählen wir nichts aus.
      let gewischt = false;
      li.addEventListener("touchstart", function () { gewischt = false; }, { passive: true });
      li.addEventListener("touchmove", function () { gewischt = true; }, { passive: true });
      li.addEventListener("touchend", function (e) {
        if (gewischt) return;
        e.preventDefault();
        waehle(k);
      });
      liste.appendChild(li);
    });
    liste.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  // Bei jedem Tastendruck neu suchen
  input.addEventListener("input", function () {
    delete input.dataset.id; // Text wurde geändert → alte Auswahl gilt nicht mehr
    treffer = sucheKnoten(daten, input.value, mitKategorien);
    markiert = treffer.length > 0 ? 0 : -1;
    zeige();
  });

  // Beim Antippen alles markieren, damit man gleich neu tippen kann
  input.addEventListener("focus", function () { input.select(); });

  input.addEventListener("keydown", function (e) {
    if (liste.hidden) return;
    if (e.key === "ArrowDown") {
      markiert = (markiert + 1) % treffer.length;
      zeige();
      e.preventDefault();
    } else if (e.key === "ArrowUp") {
      markiert = (markiert - 1 + treffer.length) % treffer.length;
      zeige();
      e.preventDefault();
    } else if (e.key === "Enter" && markiert >= 0) {
      waehle(treffer[markiert]);
      e.preventDefault(); // Formular noch NICHT abschicken
    } else if (e.key === "Escape") {
      schliesse();
    }
  });

  // Beim Verlassen des Felds schließen – mit kurzer Verzögerung, damit ein
  // Antippen der Liste auf jedem Gerät noch ankommt.
  input.addEventListener("blur", function () {
    setTimeout(function () {
      if (document.activeElement !== input) schliesse();
    }, 200);
  });
}
