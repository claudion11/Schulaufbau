// =====================================================================
// aenderungen.js – Änderungen aus dem Admin-Bereich über data.js legen
// ---------------------------------------------------------------------
// Im Admin (Reiter "Orte") kann man Texte eines Ortes ändern: Name,
// Kurzname, Beschreibung, Stand, Foto, gesperrt, barrierefrei.
// Diese Änderungen speichert der Browser (localStorage) – sie gelten also
// nur auf DIESEM Gerät. Damit alle Besucher sie sehen, im Admin auf
// "Exportieren" tippen und die Werte in js/data.js übernehmen.
//
// Wege (Knoten-Lage, Kanten) ändert der Admin bewusst NICHT: die müssen
// zum Plan passen und werden mit den Tests in tests/ geprüft.
//
// Läuft direkt nach data.js, also bevor irgendetwas die Daten benutzt.
// =====================================================================

const AENDERUNGEN_SCHLUESSEL = "schulnavi-aenderungen";

// Diese Felder darf der Admin ändern
const AENDERBARE_FELDER = ["name", "kurz", "info", "stand", "foto", "gesperrt", "barrierefrei"];

// Die Originalwerte aus data.js (zum Vergleichen und Zurücksetzen)
const ORIGINAL_WERTE = {};
GEBAEUDE.knoten.forEach(function (k) {
  const o = {};
  AENDERBARE_FELDER.forEach(function (f) { o[f] = k[f]; });
  ORIGINAL_WERTE[k.id] = o;
});

// { "215": { info: "...", stand: "..." }, ... }
function ladeAenderungen() {
  try {
    const roh = localStorage.getItem(AENDERUNGEN_SCHLUESSEL);
    const daten = roh ? JSON.parse(roh) : {};
    return daten && typeof daten === "object" ? daten : {};
  } catch (fehler) {
    return {};
  }
}

function speichereAenderungen(alle) {
  try {
    if (Object.keys(alle).length === 0) localStorage.removeItem(AENDERUNGEN_SCHLUESSEL);
    else localStorage.setItem(AENDERUNGEN_SCHLUESSEL, JSON.stringify(alle));
    return true;
  } catch (fehler) {
    return false; // z. B. privater Modus: Änderung gilt dann nur bis zum Neuladen
  }
}

// Setzt einen Wert bei einem Knoten. Leerer Text / false = Feld weg.
function setzeFeld(k, feld, wert) {
  if (wert === "" || wert === false || wert === undefined || wert === null) delete k[feld];
  else k[feld] = wert;
}

// Alle gespeicherten Änderungen auf GEBAEUDE anwenden
function wendeAenderungenAn() {
  const alle = ladeAenderungen();
  Object.keys(alle).forEach(function (id) {
    const k = GEBAEUDE.knoten.find(function (x) { return x.id === id; });
    if (!k) return; // Ort gibt es in data.js nicht mehr
    AENDERBARE_FELDER.forEach(function (f) {
      if (Object.prototype.hasOwnProperty.call(alle[id], f)) setzeFeld(k, f, alle[id][f]);
    });
    if (!k.name) k.name = ORIGINAL_WERTE[id].name; // Name darf nie leer sein
  });
}

wendeAenderungenAn();
