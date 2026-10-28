// =====================================================================
// app.js – Steuert die Webapp
// ---------------------------------------------------------------------
// Etappe 1: Noch keine Oberfläche, nur Ausgaben in der Konsole (F12).
// =====================================================================

// Berechnet eine Route und schreibt das Ergebnis in die Konsole.
// Du kannst diese Funktion auch selbst in der Konsole aufrufen:
//   testeRoute("E0", "R004")
function testeRoute(startId, zielId) {
  const start = findeKnoten(GEBAEUDE, startId);
  const ziel = findeKnoten(GEBAEUDE, zielId);

  if (!start || !ziel) {
    console.error("Unbekannter Raum: " + (!start ? startId : zielId));
    return;
  }

  const ergebnis = dijkstra(GEBAEUDE, startId, zielId);

  if (ergebnis === null) {
    console.error("Kein Weg gefunden von " + start.name + " nach " + ziel.name +
      ". Diese Räume sind nicht miteinander verbunden.");
    return;
  }

  // ids in lesbare Namen umwandeln
  const namen = ergebnis.weg.map(function (id) {
    return findeKnoten(GEBAEUDE, id).name;
  });

  console.log(
    "Route " + start.name + " → " + ziel.name + ": " + ergebnis.laenge + " m" +
    " (" + ergebnis.besucht + " Knoten besucht)\n   " + namen.join(" → ")
  );
  return ergebnis;
}

// Beim Laden der Seite: Daten prüfen und ein paar Testrouten ausgeben.
pruefeDaten(GEBAEUDE);
console.log("=== Testrouten (Dijkstra) ===");
testeRoute("E0", "R004");    // Eingang → Physiksaal: 90 m
testeRoute("R001", "R003");  // Sekretariat → Bibliothek: 60 m
testeRoute("R002", "R002");  // Start = Ziel: 0 m
testeRoute("E0", "R099");    // nicht verbunden → Fehlermeldung
