// =====================================================================
// app.js – Steuert die Webapp
// ---------------------------------------------------------------------
// Etappe 1: Noch keine Oberfläche. Die Ergebnisse erscheinen in der
// Konsole (F12) UND zusätzlich als Text auf der Seite.
// =====================================================================

// Schreibt eine Zeile in die Konsole und auf die Seite (Kasten "ausgabe").
function ausgeben(text, istFehler) {
  if (istFehler) {
    console.error(text);
  } else {
    console.log(text);
  }
  const kasten = document.getElementById("ausgabe");
  if (kasten) {
    kasten.textContent += (istFehler ? "FEHLER: " : "") + text + "\n\n";
  }
}

// Berechnet eine Route und schreibt das Ergebnis in die Konsole.
// Du kannst diese Funktion auch selbst in der Konsole aufrufen:
//   testeRoute("E0", "R004")
function testeRoute(startId, zielId) {
  const start = findeKnoten(GEBAEUDE, startId);
  const ziel = findeKnoten(GEBAEUDE, zielId);

  if (!start || !ziel) {
    ausgeben("Unbekannter Raum: " + (!start ? startId : zielId), true);
    return;
  }

  const ergebnis = dijkstra(GEBAEUDE, startId, zielId);

  if (ergebnis === null) {
    ausgeben("Kein Weg gefunden von " + start.name + " nach " + ziel.name +
      ". Diese Räume sind nicht miteinander verbunden.", true);
    return;
  }

  // ids in lesbare Namen umwandeln
  const namen = ergebnis.weg.map(function (id) {
    return findeKnoten(GEBAEUDE, id).name;
  });

  ausgeben(
    "Route " + start.name + " → " + ziel.name + ": " + ergebnis.laenge + " m" +
    " (" + ergebnis.besucht + " Knoten besucht)\n   " + namen.join(" → ")
  );
  return ergebnis;
}

// Beim Laden der Seite: Hinweistext entfernen (JavaScript läuft ja),
// Daten prüfen und ein paar Testrouten ausgeben.
const ausgabeKasten = document.getElementById("ausgabe");
if (ausgabeKasten) ausgabeKasten.textContent = "";
pruefeDaten(GEBAEUDE);
ausgeben("=== Testrouten (Dijkstra) ===");
testeRoute("E0", "R004");    // Eingang → Physiksaal: 90 m
testeRoute("R001", "R003");  // Sekretariat → Bibliothek: 60 m
testeRoute("R002", "R002");  // Start = Ziel: 0 m
testeRoute("E0", "R099");    // nicht verbunden → Fehlermeldung

// Wandelt eine Eingabe in eine Knoten-id um. Erlaubt sind die id
// ("r001") oder der Name ("bibliothek") – Groß/Kleinschreibung egal.
function eingabeZuId(text) {
  const t = text.trim().toLowerCase();
  const knoten = GEBAEUDE.knoten.find(function (k) {
    return k.id.toLowerCase() === t || k.name.toLowerCase() === t;
  });
  return knoten ? knoten.id : text.trim();
}

// Knopf "Route berechnen": Kasten leeren, Felder auslesen, Route testen.
document.getElementById("knopf").addEventListener("click", function () {
  document.getElementById("ausgabe").textContent = "";
  const startId = eingabeZuId(document.getElementById("start").value);
  const zielId = eingabeZuId(document.getElementById("ziel").value);
  testeRoute(startId, zielId);
});
