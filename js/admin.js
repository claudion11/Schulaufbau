// =====================================================================
// admin.js – Admin-Bereich (Umschalter oben rechts)
// ---------------------------------------------------------------------
// Vier Reiter:
//   QR-Code      Am Empfang (z. B. Elternsprechtag): Ziel eintippen, ein
//                großer QR-Code erscheint. Besucher scannen ihn und haben
//                Start und Ziel schon drin (Link ...?start=E_HAUPT&ziel=215).
//   Orte         Texte der Orte ändern (Vorschau, Tag der offenen Tür).
//                Gilt sofort in diesem Browser, Export für data.js.
//   Test         Jede Route einzeln auf dem Plan ansehen (test.js), alle
//                Paare prüfen, Zahlen zu den Daten.
//   Einstellungen  Adresse der App für die QR-Codes, Algorithmus,
//                Vergleich Dijkstra/A*, Graph im Plan.
// Zugang nur mit Passwort, das Gerät wird gemerkt (zugang.js). Der Admin
// ändert ohnehin nichts für andere Geräte (nur dieser Browser).
// =====================================================================

// ----- Reiter -----
const adminReiter = document.querySelectorAll(".admin-reiter [data-reiter]");
let aktiverReiter = "empfang";

function zeigeReiter(name) {
  aktiverReiter = name;
  adminReiter.forEach(function (r) { r.setAttribute("aria-selected", r.dataset.reiter === name ? "true" : "false"); });
  document.querySelectorAll(".admin-seite").forEach(function (s) { s.hidden = s.dataset.seite !== name; });
  if (name === "orte") baueOrteListe();
  if (name === "pruefung") { zeigeZahlen(); if (typeof testOeffnen === "function") testOeffnen(); }
}
adminReiter.forEach(function (r) {
  r.addEventListener("click", function () { zeigeReiter(r.dataset.reiter); });
});

// Kleine Hilfe: Element mit Klasse und Text bauen (Texte nie als HTML!)
function el(name, klasse, text) {
  const e = document.createElement(name);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

function speichern(schluessel, wert) {
  try { localStorage.setItem(schluessel, JSON.stringify(wert)); } catch (fehler) { /* egal */ }
}
function laden(schluessel, standard) {
  try {
    const roh = localStorage.getItem(schluessel);
    return roh ? JSON.parse(roh) : standard;
  } catch (fehler) {
    return standard;
  }
}

// =====================================================================
// QR-Code am Empfang
// =====================================================================

const qrForm = document.getElementById("qr-form");
const qrZiel = document.getElementById("qr-ziel");
const qrStart = document.getElementById("qr-start");
const qrBarrierefrei = document.getElementById("qr-barrierefrei");
const qrMeldung = document.getElementById("qr-meldung");
const qrBuehne = document.getElementById("qr-buehne");
let qrAktuell = null; // { start, ziel, bf, link }

// Ort oder Kategorie ("Nächstes WC") zu einer id
function ortOderKategorie(id) {
  return findeKnoten(GEBAEUDE, id) ||
    kategorieKnoten(GEBAEUDE).find(function (k) { return k.id === id; }) || null;
}

// Start: zuletzt benutzt, sonst der Haupteingang
const standardStart = ortOderKategorie(laden("schulnavi-qr-start", "E_HAUPT")) ||
  GEBAEUDE.knoten.find(function (k) { return k.typ === "eingang"; });
setzeEingabe(qrStart, standardStart);

richteSucheEin(GEBAEUDE, qrStart, document.getElementById("qr-start-liste"), false);
// Ziel aus der Liste gewählt: sofort den QR-Code zeigen (schnell am Empfang)
richteSucheEin(GEBAEUDE, qrZiel, document.getElementById("qr-ziel-liste"), true, function () {
  zeigeQrAusFormular();
});

qrForm.addEventListener("submit", function (e) {
  e.preventDefault();
  zeigeQrAusFormular();
});
qrBarrierefrei.addEventListener("change", function () { if (qrAktuell) zeigeQrAusFormular(); });

function qrFehler(text) {
  qrMeldung.textContent = text;
  qrMeldung.hidden = false;
}

function zeigeQrAusFormular() {
  qrMeldung.hidden = true;
  const startId = idAusEingabe(GEBAEUDE, qrStart, false);
  const zielId = idAusEingabe(GEBAEUDE, qrZiel, true);
  if (!zielId) {
    qrFehler(qrZiel.value.trim() === "" ? "Bitte ein Ziel eintippen."
      : "„" + qrZiel.value.trim() + "“ ist nicht eindeutig. Bitte einen Vorschlag aus der Liste wählen.");
    qrZiel.focus();
    return;
  }
  if (!startId) {
    qrFehler("Der Start ist nicht eindeutig. Bitte einen Vorschlag aus der Liste wählen.");
    return;
  }
  speichern("schulnavi-qr-start", startId);
  zeigeQr(startId, zielId, qrBarrierefrei.checked, true);
}

// Adresse, unter der die App im Internet steht (Einstellungen)
function appAdresse() {
  return document.getElementById("app-adresse").value.trim();
}

function qrLink(startId, zielId, bf) {
  let basis = appAdresse() || (location.origin + location.pathname);
  basis = basis.split("#")[0].split("?")[0];
  return basis + "?start=" + encodeURIComponent(startId) + "&ziel=" + encodeURIComponent(zielId) + (bf ? "&bf=1" : "");
}

// Route ausrechnen (für die Zeile unter dem Ziel und die Prüfung, ob es geht)
function qrRoute(startId, zielId, bf) {
  const optionen = { barrierefrei: bf };
  if (zielId.charAt(0) === "@") {
    const kat = ortOderKategorie(zielId);
    return dijkstraZumNaechsten(GEBAEUDE, startId, function (k) {
      return k.kategorie === kat.kategorie && (!bf || k.barrierefrei === true);
    }, optionen);
  }
  return dijkstra(GEBAEUDE, startId, zielId, optionen);
}

function zeigeQr(startId, zielId, bf, merken) {
  const start = ortOderKategorie(startId);
  const ziel = ortOderKategorie(zielId);
  if (!start || !ziel) return;
  const route = qrRoute(startId, zielId, bf);
  if (!route) {
    qrFehler("Von " + anzeigeName(start) + " gibt es keinen Weg zu " + anzeigeName(ziel) +
      (bf ? " ohne Treppen. Haken „Barrierefrei“ weglassen?" : "."));
    return;
  }

  const link = qrLink(startId, zielId, bf);
  qrAktuell = { start: startId, ziel: zielId, bf: bf, link: link };

  // QR-Code als SVG (Fehlerkorrektur M: verträgt Spiegelungen am Bildschirm)
  const qr = qrcode(0, "M");
  qr.addData(link);
  qr.make();
  document.getElementById("qr-bild").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true,
    alt: "QR-Code zur Route nach " + anzeigeName(ziel) });

  // Texte: Ziel groß, darunter Stockwerk, Weg, Dauer
  const endOrt = findeKnoten(GEBAEUDE, route.weg[route.weg.length - 1]);
  document.getElementById("qr-titel").textContent = zielId.charAt(0) === "@"
    ? ziel.name + ": " + anzeigeName(endOrt) : anzeigeName(ziel);
  const minuten = Math.max(1, Math.round(route.laenge / 70));
  document.getElementById("qr-unter").textContent = findeStockwerk(GEBAEUDE, endOrt.stockwerk).name +
    " · ab " + anzeigeName(start) + " · ca. " + minuten + " Min. zu Fuß" + (bf ? " · ohne Treppen" : "");
  document.getElementById("qr-link").textContent = link;

  qrBuehne.hidden = false;
  document.body.classList.add("qr-offen");

  if (merken) merkeQr(qrAktuell);
}

// ----- Verlauf: die letzten QR-Codes zum schnellen Wiederzeigen -----
function merkeQr(q) {
  const liste = laden("schulnavi-qr-verlauf", []).filter(function (x) {
    return !(x.start === q.start && x.ziel === q.ziel && x.bf === q.bf);
  });
  liste.unshift({ start: q.start, ziel: q.ziel, bf: q.bf });
  speichern("schulnavi-qr-verlauf", liste.slice(0, 8));
  baueVerlauf();
}

function baueVerlauf() {
  const liste = laden("schulnavi-qr-verlauf", []).filter(function (x) {
    return ortOderKategorie(x.start) && ortOderKategorie(x.ziel);
  });
  const box = document.getElementById("qr-verlauf");
  box.innerHTML = "";
  document.getElementById("qr-verlauf-karte").hidden = liste.length === 0;
  liste.forEach(function (x) {
    const b = el("button", "chip", anzeigeName(ortOderKategorie(x.ziel)) + (x.bf ? " · ohne Treppen" : ""));
    b.type = "button";
    b.title = "ab " + anzeigeName(ortOderKategorie(x.start));
    b.addEventListener("click", function () {
      setzeEingabe(qrZiel, ortOderKategorie(x.ziel));
      setzeEingabe(qrStart, ortOderKategorie(x.start));
      qrBarrierefrei.checked = x.bf;
      zeigeQr(x.start, x.ziel, x.bf, true);
    });
    box.appendChild(b);
  });
}
baueVerlauf();

function schliesseQr() {
  qrBuehne.hidden = true;
  document.body.classList.remove("qr-offen");
  if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
}

document.getElementById("qr-zu").addEventListener("click", function () {
  schliesseQr();
  qrZiel.value = "";
  delete qrZiel.dataset.id;
  qrZiel.focus();
});

document.getElementById("qr-vollbild").addEventListener("click", function () {
  if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); return; }
  if (qrBuehne.requestFullscreen) qrBuehne.requestFullscreen().catch(function () {});
});
document.addEventListener("fullscreenchange", function () {
  document.getElementById("qr-vollbild").textContent = document.fullscreenElement ? "Vollbild aus" : "Vollbild";
});

document.getElementById("qr-kopieren").addEventListener("click", function () {
  if (!qrAktuell) return;
  const knopf = this;
  function fertig(text) {
    knopf.textContent = text;
    setTimeout(function () { knopf.textContent = "Link kopieren"; }, 1500);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(qrAktuell.link).then(function () { fertig("Kopiert ✓"); },
      function () { fertig("Geht hier nicht"); });
  } else {
    fertig("Geht hier nicht");
  }
});

// "Route im Plan": dieselbe Route wie der Besucher sie sieht
document.getElementById("qr-plan").addEventListener("click", function () {
  if (!qrAktuell) return;
  setzeEingabe(startFeld, ortOderKategorie(qrAktuell.start));
  setzeEingabe(zielFeld, ortOderKategorie(qrAktuell.ziel));
  barrierefreiFeld.checked = qrAktuell.bf;
  schliesseZielInfo();
  rundgangBeenden();
  berechneRoute();
  schliesseQr();
});

// =====================================================================
// Orte bearbeiten
// =====================================================================

const orteSuche = document.getElementById("orte-suche");
const orteStock = document.getElementById("orte-stock");
const orteListe = document.getElementById("orte-liste");
const ortForm = document.getElementById("ort-form");
let bearbeiteterOrt = null;

// Stockwerk-Auswahl füllen
(function () {
  const alle = el("option", "", "Alle Stockwerke");
  alle.value = "";
  orteStock.appendChild(alle);
  GEBAEUDE.stockwerke.forEach(function (s) {
    const o = el("option", "", s.name);
    o.value = String(s.nummer);
    orteStock.appendChild(o);
  });
})();
orteSuche.addEventListener("input", baueOrteListe);
orteStock.addEventListener("change", baueOrteListe);

function istGeaendert(id) {
  return Object.prototype.hasOwnProperty.call(ladeAenderungen(), id);
}

function baueOrteListe() {
  const text = vereinfache(orteSuche.value);
  const stock = orteStock.value;
  const orte = GEBAEUDE.knoten.filter(function (k) {
    if (k.typ === "flur") return false;
    if (stock !== "" && String(k.stockwerk) !== stock) return false;
    return text === "" || vereinfache(k.id + " " + k.name + " " + (k.kurz || "")).indexOf(text) !== -1;
  });
  document.getElementById("orte-anzahl").textContent = orte.length + (orte.length === 1 ? " Ort" : " Orte");
  orteListe.innerHTML = "";
  orte.slice(0, 300).forEach(function (k) {
    const li = el("li");
    const b = el("button", bearbeiteterOrt === k ? "gewaehlt" : "");
    b.type = "button";
    b.appendChild(el("strong", "", anzeigeName(k)));
    const marken = el("span", "marken");
    marken.appendChild(el("span", "marke-text", findeStockwerk(GEBAEUDE, k.stockwerk).kurz));
    if (k.info) marken.appendChild(el("span", "marke-text gut", "Info"));
    if (k.stand) marken.appendChild(el("span", "marke-text gut", "Stand"));
    if (k.foto) marken.appendChild(el("span", "marke-text gut", "Foto"));
    if (k.gesperrt) marken.appendChild(el("span", "marke-text grau", "kein Zutritt"));
    if (istGeaendert(k.id)) marken.appendChild(el("span", "marke-text neu", "geändert"));
    b.appendChild(marken);
    b.addEventListener("click", function () { bearbeiteOrt(k); });
    li.appendChild(b);
    orteListe.appendChild(li);
  });
  zeigeAenderungenInfo();
}

// Formular für einen Ort
function bearbeiteOrt(k) {
  bearbeiteterOrt = k;
  ortForm.innerHTML = "";
  ortForm.hidden = false;

  ortForm.appendChild(el("h2", "", anzeigeName(k)));
  ortForm.appendChild(el("p", "leise-text", "id " + k.id + " · " + k.typ + " · " +
    findeStockwerk(GEBAEUDE, k.stockwerk).name + " · x " + k.x + " / y " + k.y));

  function textFeld(feld, beschriftung, mehrzeilig, hilfe) {
    const id = "ort-" + feld;
    ortForm.appendChild(Object.assign(el("label", "", beschriftung), { htmlFor: id }));
    const f = el(mehrzeilig ? "textarea" : "input");
    f.id = id;
    f.name = feld;
    f.value = k[feld] || "";
    if (mehrzeilig) f.rows = 3;
    if (hilfe) f.placeholder = hilfe;
    ortForm.appendChild(f);
  }
  function hakenFeld(feld, beschriftung) {
    const l = el("label", "schalter");
    const f = el("input");
    f.type = "checkbox";
    f.name = feld;
    f.checked = Boolean(k[feld]);
    l.appendChild(f);
    l.appendChild(document.createTextNode(" " + beschriftung));
    ortForm.appendChild(l);
  }
  textFeld("name", "Name");
  textFeld("kurz", "Beschriftung im Plan (kurz)", false, k.id);
  textFeld("info", "Beschreibung (Vorschau)", true, "Was ist dort?");
  textFeld("stand", "Tag der offenen Tür", true, "Was passiert dort?");
  textFeld("foto", "Foto (Datei)", false, "fotos/" + k.id.replace("/", "-") + ".jpg");
  hakenFeld("gesperrt", "Kein Zutritt für Besucher");
  hakenFeld("barrierefrei", "Rollstuhlgerecht (z. B. barrierefreies WC)");

  const reihe = el("div", "knopf-reihe");
  const ok = el("button", "haupt-knopf", "Speichern");
  ok.type = "submit";
  const plan = el("button", "leise", "Im Plan zeigen");
  plan.type = "button";
  plan.addEventListener("click", function () {
    aktuellerWeg = [k.id];
    schliesseQr();
    zeigeStockwerk(k.stockwerk, true);
  });
  const zurueck = el("button", "leise", "Original");
  zurueck.type = "button";
  zurueck.title = "Werte aus data.js wiederherstellen";
  zurueck.addEventListener("click", function () {
    const alle = ladeAenderungen();
    delete alle[k.id];
    speichereAenderungen(alle);
    AENDERBARE_FELDER.forEach(function (f) { setzeFeld(k, f, ORIGINAL_WERTE[k.id][f]); });
    nachOrtAenderung(k);
  });
  reihe.appendChild(ok);
  reihe.appendChild(plan);
  reihe.appendChild(zurueck);
  ortForm.appendChild(reihe);
  ortForm.appendChild(el("p", "admin-meldung", ""));
  ortForm.lastChild.hidden = true;

  baueOrteListe();
  ortForm.scrollIntoView({ behavior: wenigerBewegung() ? "auto" : "smooth", block: "start" });
}

ortForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const k = bearbeiteterOrt;
  if (!k) return;
  const neu = {};
  AENDERBARE_FELDER.forEach(function (f) {
    const feld = ortForm.elements[f];
    neu[f] = feld.type === "checkbox" ? feld.checked : feld.value.trim();
  });
  if (!neu.name) neu.name = ORIGINAL_WERTE[k.id].name;

  // Nur speichern, was sich vom Original unterscheidet
  const anders = {};
  AENDERBARE_FELDER.forEach(function (f) {
    const original = ORIGINAL_WERTE[k.id][f];
    const gleich = (original === undefined || original === false || original === "")
      ? (neu[f] === "" || neu[f] === false) : neu[f] === original;
    if (!gleich) anders[f] = neu[f];
    setzeFeld(k, f, neu[f]);
  });
  const alle = ladeAenderungen();
  if (Object.keys(anders).length > 0) alle[k.id] = anders; else delete alle[k.id];
  const gespeichert = speichereAenderungen(alle);
  nachOrtAenderung(k, gespeichert ? "Gespeichert ✓" : "Gilt bis zum Neuladen (Browser speichert nichts).");
});

function nachOrtAenderung(k, text) {
  bearbeiteOrt(k);
  zeigeStockwerk(aktuellesStockwerk, false); // Beschriftung neu zeichnen
  if (text) {
    const m = ortForm.querySelector(".admin-meldung");
    m.textContent = text;
    m.hidden = false;
  }
}

// ----- Export -----
function zeigeAenderungenInfo() {
  const n = Object.keys(ladeAenderungen()).length;
  document.getElementById("aenderungen-info").textContent = n === 0
    ? "Keine Änderungen – alles wie in data.js."
    : n + (n === 1 ? " Ort ist" : " Orte sind") + " in diesem Browser geändert.";
}

document.getElementById("aenderungen-export").addEventListener("click", function () {
  const alle = ladeAenderungen();
  const feld = document.getElementById("aenderungen-text");
  const zeilen = ["// Änderungen aus dem Admin – bei jedem Ort in js/data.js eintragen:"];
  Object.keys(alle).forEach(function (id) {
    zeilen.push("// " + id);
    zeilen.push(JSON.stringify(alle[id], null, 2));
  });
  feld.value = Object.keys(alle).length ? zeilen.join("\n") : "// Keine Änderungen.";
  feld.hidden = false;
  feld.select();
});

document.getElementById("aenderungen-weg").addEventListener("click", function () {
  const alle = ladeAenderungen();
  Object.keys(alle).forEach(function (id) {
    const k = findeKnoten(GEBAEUDE, id);
    if (k) AENDERBARE_FELDER.forEach(function (f) { setzeFeld(k, f, ORIGINAL_WERTE[id][f]); });
  });
  speichereAenderungen({});
  document.getElementById("aenderungen-text").hidden = true;
  if (bearbeiteterOrt) bearbeiteOrt(bearbeiteterOrt); else baueOrteListe();
  zeigeStockwerk(aktuellesStockwerk, false);
});

// =====================================================================
// Prüfung
// =====================================================================

function zahl(wert, text) {
  const d = el("div", "zahl");
  d.appendChild(el("strong", "", String(wert)));
  d.appendChild(el("span", "", text));
  return d;
}

function zeigeZahlen() {
  const box = document.getElementById("pruefung-zahlen");
  box.innerHTML = "";
  const orte = GEBAEUDE.knoten.filter(function (k) { return k.typ !== "flur"; });
  box.appendChild(zahl(orte.filter(function (k) { return k.typ === "raum"; }).length, "Räume"));
  box.appendChild(zahl(GEBAEUDE.knoten.length, "Knoten"));
  box.appendChild(zahl(GEBAEUDE.kanten.length, "Kanten"));
  box.appendChild(zahl(GEBAEUDE.stockwerke.length, "Stockwerke"));
  box.appendChild(zahl(orte.filter(function (k) { return k.gesperrt; }).length, "ohne Zutritt"));
  box.appendChild(zahl(orte.filter(function (k) { return k.info || k.stand; }).length, "mit Text"));
}

document.getElementById("pruefung-los").addEventListener("click", function () {
  const box = document.getElementById("pruefung-ergebnis");
  box.innerHTML = "";
  const start = findeKnoten(GEBAEUDE, "E_HAUPT") || standardStart;
  const orte = GEBAEUDE.knoten.filter(function (k) { return k.typ !== "flur" && k.id !== start.id; });
  const keinWeg = [], keinBf = [], ungleich = [];
  orte.forEach(function (k) {
    const d = dijkstra(GEBAEUDE, start.id, k.id, {});
    if (!d) { keinWeg.push(k); return; }
    const a = astar(GEBAEUDE, start.id, k.id, {});
    if (!a || Math.abs(a.laenge - d.laenge) > 0.01) ungleich.push(k);
    if (k.typ !== "treppe" && !dijkstra(GEBAEUDE, start.id, k.id, { barrierefrei: true })) keinBf.push(k);
  });
  const vermutet = GEBAEUDE.knoten.filter(function (k) { return /vermutet/i.test(k.name); });

  function zeile(gut, titel, liste) {
    const d = el("div", "pruefung-zeile " + (gut ? "gut" : "achtung"));
    d.appendChild(el("strong", "", (gut ? "✓ " : "! ") + titel));
    if (liste && liste.length) {
      d.appendChild(el("span", "", liste.map(function (k) { return k.kurz || k.id; }).join(", ")));
    }
    box.appendChild(d);
  }
  zeile(pruefeDaten(GEBAEUDE), "Daten ohne Tippfehler (ids, Kanten, Längen, Rundgänge)");
  zeile(keinWeg.length === 0, keinWeg.length === 0 ? "Alle " + orte.length + " Orte vom " + start.name + " erreichbar"
    : keinWeg.length + " Orte ohne Weg vom " + start.name, keinWeg);
  zeile(ungleich.length === 0, ungleich.length === 0 ? "Dijkstra und A* finden überall gleich lange Wege"
    : ungleich.length + " Orte: Dijkstra und A* unterschiedlich", ungleich);
  zeile(keinBf.length === 0, keinBf.length === 0 ? "Alles ohne Treppen erreichbar"
    : keinBf.length + " Orte nur über Treppen oder Stufen erreichbar", keinBf);
  zeile(vermutet.length === 0, vermutet.length === 0 ? "Keine „(vermutet)“-Orte"
    : vermutet.length + " Orte noch „(vermutet)“ – im Gebäude prüfen", vermutet);
  zeile(luftlinieIstSicher(GEBAEUDE), "Luftlinie passt zu allen Kanten (Auto nimmt " + (AUTO_WAHL === "astar" ? "A*" : "Dijkstra") + ")");
});

// =====================================================================
// Einstellungen
// =====================================================================

// Adresse der App: Läuft die App schon unter ihrer echten Adresse (http/https,
// z. B. GitHub Pages), nehmen wir die. Sonst (Datei, Vorschau) steht hier
// eine Vermutung, die man prüfen und ändern muss.
const adresseFeld = document.getElementById("app-adresse");
const VERMUTETE_ADRESSE = "https://claudion11.github.io/Schulaufbau/";
function echteAdresse() {
  return /^https?:$/.test(location.protocol) && !/claude|localhost|127\.0\.0\.1/.test(location.hostname)
    ? location.origin + location.pathname.replace(/index\.html$/, "") : "";
}
adresseFeld.value = laden("schulnavi-app-adresse", "") || echteAdresse() || VERMUTETE_ADRESSE;

function adresseHinweis() {
  const h = document.getElementById("app-adresse-hinweis");
  if (echteAdresse() && appAdresse() === echteAdresse()) {
    h.textContent = "✓ Das ist die Adresse, unter der die App gerade läuft.";
  } else {
    h.textContent = "Bitte prüfen: Unter dieser Adresse muss die App im Internet erreichbar sein, sonst führt der QR-Code ins Leere.";
  }
}
adresseFeld.addEventListener("change", function () {
  speichern("schulnavi-app-adresse", appAdresse());
  adresseHinweis();
  if (qrAktuell) zeigeQr(qrAktuell.start, qrAktuell.ziel, qrAktuell.bf, false);
});
adresseHinweis();

// Algorithmus merken (app.js rechnet bei jeder Änderung neu)
document.querySelectorAll('input[name="algo"]').forEach(function (r) {
  r.addEventListener("change", function () { speichern("schulnavi-algo", r.value); });
});
(function () {
  const algo = laden("schulnavi-algo", "auto");
  const r = document.getElementById("algo-" + algo);
  if (r && !r.checked) { r.checked = true; berechneRoute(); }
})();

// Beim Wechsel zu "Besucher": QR-Code zu
beiModuswechsel.push(function (modus) {
  if (modus === "besucher") schliesseQr();
  if (modus === "admin" && aktiverReiter === "empfang" && !istHandy()) {
    setTimeout(function () { qrZiel.focus(); }, 0);
  }
});
zeigeReiter("empfang");
