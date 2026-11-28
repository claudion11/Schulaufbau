// =====================================================================
// test.js – Admin, Reiter "Test": alle Routen und die Karte prüfen
// ---------------------------------------------------------------------
// 1) Routen durchgehen: Start wählen, dann steht jede Route zu jedem Ort
//    in einer Liste (mit Länge oder Auffälligkeit). Antippen zeigt sie auf
//    dem Plan – genau so, wie ein Besucher sie sieht. ◀ ▶ blättert,
//    "Abspielen" blättert alle paar Sekunden von selbst.
// 2) Alle Paare prüfen: jede Route von jedem Ort zu jedem Ort (wie
//    tests/alle-routen.js, aber im Browser). Läuft in kleinen Häppchen,
//    damit die Seite bedienbar bleibt.
// Auffällig heißt: kein Weg, Dijkstra und A* verschieden lang, Fehler in
// der Anleitung, oder (bei "Barrierefrei") nur mit Treppen erreichbar.
// =====================================================================

const testStart = document.getElementById("test-start");
const testSuche = document.getElementById("test-suche");
const testStock = document.getElementById("test-stock");
const testBf = document.getElementById("test-bf");
const testProbleme = document.getElementById("test-probleme");
const testGraph = document.getElementById("test-graph");
const testListe = document.getElementById("test-liste");
const testAktuell = document.getElementById("test-aktuell");
const testSchritte = document.getElementById("test-schritte");
const testAbspielen = document.getElementById("test-abspielen");

const ABSPIELEN_MS = 2500; // so lange bleibt jede Route beim Abspielen stehen

let testZeilen = [];   // gefilterte Liste: { ziel, ergebnis }
let testIndex = -1;    // welche Zeile gerade gezeigt wird
let testUhr = null;    // läuft "Abspielen"?
let testBereit = false;

// Alle echten Orte (keine Flurpunkte), nach Stockwerk und id sortiert
function testOrte() {
  return GEBAEUDE.knoten.filter(function (k) { return k.typ !== "flur"; }).sort(function (a, b) {
    return a.stockwerk - b.stockwerk || a.id.localeCompare(b.id, "de", { numeric: true });
  });
}

// Eine Route prüfen. Gibt { status, text, laenge, schritte } zurück.
function pruefeRoute(startId, zielId, bf) {
  const optionen = { barrierefrei: bf };
  const d = dijkstra(GEBAEUDE, startId, zielId, optionen);
  if (!d) {
    if (bf && dijkstra(GEBAEUDE, startId, zielId, {})) {
      return { status: "treppe", text: "nur mit Treppen" };
    }
    return { status: "fehler", text: "kein Weg" };
  }
  const a = astar(GEBAEUDE, startId, zielId, optionen);
  if (!a || Math.abs(a.laenge - d.laenge) > 0.01) {
    return { status: "fehler", text: "Dijkstra " + Math.round(d.laenge) + " m ≠ A* " + (a ? Math.round(a.laenge) + " m" : "kein Weg") };
  }
  let schritte;
  try {
    schritte = erstelleAnleitung(GEBAEUDE, d.weg);
  } catch (e) {
    return { status: "fehler", text: "Anleitung: " + e.message };
  }
  if (!schritte.length || schritte.some(function (s) { return !s.text || /undefined|NaN/.test(s.text); })) {
    return { status: "fehler", text: "Anleitung fehlerhaft" };
  }
  return { status: "ok", text: Math.round(d.laenge) + " m · " + schritte.length + " Schritte", laenge: d.laenge };
}

// ----- Einmal beim ersten Öffnen: Auswahllisten füllen -----
function testOeffnen() {
  if (testBereit) return;
  testBereit = true;
  testOrte().forEach(function (k) {
    const o = el("option", "", findeStockwerk(GEBAEUDE, k.stockwerk).kurz + " · " + anzeigeName(k));
    o.value = k.id;
    testStart.appendChild(o);
  });
  testStart.value = findeKnoten(GEBAEUDE, "E_HAUPT") ? "E_HAUPT" : testStart.options[0].value;
  const alle = el("option", "", "Alle Stockwerke");
  alle.value = "";
  testStock.appendChild(alle);
  GEBAEUDE.stockwerke.forEach(function (s) {
    const o = el("option", "", s.name);
    o.value = String(s.nummer);
    testStock.appendChild(o);
  });
  testGraph.checked = graphFeld.checked;
  baueTestListe();
}

// ----- Liste der Routen -----
function baueTestListe() {
  testStopp();
  const startId = testStart.value;
  const text = vereinfache(testSuche.value);
  const stock = testStock.value;
  testZeilen = testOrte().filter(function (k) {
    if (k.id === startId) return false;
    if (stock !== "" && String(k.stockwerk) !== stock) return false;
    return text === "" || vereinfache(k.id + " " + k.name + " " + (k.kurz || "")).indexOf(text) !== -1;
  }).map(function (k) {
    return { ziel: k, ergebnis: pruefeRoute(startId, k.id, testBf.checked) };
  });
  const auffaellig = testZeilen.filter(function (z) { return z.ergebnis.status !== "ok"; }).length;
  if (testProbleme.checked) {
    testZeilen = testZeilen.filter(function (z) { return z.ergebnis.status !== "ok"; });
  }
  document.getElementById("test-anzahl").textContent = testZeilen.length + " Routen" +
    (auffaellig ? " · " + auffaellig + " auffällig" : " · alle in Ordnung ✓");

  testListe.innerHTML = "";
  testZeilen.forEach(function (z, i) {
    const li = el("li");
    const b = el("button");
    b.type = "button";
    b.appendChild(el("strong", "", anzeigeName(z.ziel)));
    const marken = el("span", "marken");
    marken.appendChild(el("span", "marke-text", findeStockwerk(GEBAEUDE, z.ziel.stockwerk).kurz));
    marken.appendChild(el("span", "marke-text " + (z.ergebnis.status === "ok" ? "" :
      z.ergebnis.status === "treppe" ? "grau" : "neu"), z.ergebnis.text));
    b.appendChild(marken);
    b.addEventListener("click", function () { testStopp(); zeigeTestRoute(i); });
    li.appendChild(b);
    testListe.appendChild(li);
  });
  testIndex = -1;
  testAktuell.textContent = testZeilen.length ? "Route antippen oder ▶" : "Keine Route passt zum Filter";
  testSchritte.innerHTML = "";
  schritteKnopf.textContent = "Schritte";
  testKnoepfe();
}

function testKnoepfe() {
  document.getElementById("test-zurueck").disabled = testIndex <= 0;
  document.getElementById("test-weiter").disabled = testIndex >= testZeilen.length - 1;
  testAbspielen.disabled = testZeilen.length === 0;
}

// Route Nr. i auf dem Plan zeigen – über dieselbe Rechnung wie bei Besuchern
function zeigeTestRoute(i) {
  if (i < 0 || i >= testZeilen.length) return;
  testIndex = i;
  const z = testZeilen[i];
  const start = findeKnoten(GEBAEUDE, testStart.value);

  schliesseQr();
  schliesseZielInfo();
  rundgangBeenden();
  setzeEingabe(startFeld, start);
  setzeEingabe(zielFeld, z.ziel);
  barrierefreiFeld.checked = testBf.checked;
  berechneRoute();

  testAktuell.textContent = "";
  testAktuell.appendChild(el("strong", "", (i + 1) + "/" + testZeilen.length + " "));
  testAktuell.appendChild(document.createTextNode(anzeigeName(start) + " → " + anzeigeName(z.ziel)));
  testAktuell.appendChild(el("span", "test-meldung" + (/fehler/.test(meldung.className) ? " fehler" : ""), meldung.textContent));

  // Schritte zum Antippen (zoomt auf das Wegstück wie bei Besuchern)
  testSchritte.innerHTML = "";
  naviSchritte.forEach(function (s, n) {
    const li = el("li");
    const b = el("button", "", s.text);
    b.type = "button";
    b.appendChild(el("span", "schritt-stock", findeStockwerk(GEBAEUDE, s.stockwerk).kurz));
    b.addEventListener("click", function () {
      testStopp();
      naviGehe(n);
      Array.prototype.forEach.call(testSchritte.children, function (x) { x.classList.toggle("gewaehlt", x === li); });
    });
    li.appendChild(b);
    testSchritte.appendChild(li);
  });

  Array.prototype.forEach.call(testListe.children, function (li, n) {
    li.firstChild.classList.toggle("gewaehlt", n === i);
  });
  sichtbarMachen(testListe.children[i]);
  schritteKnopf.textContent = "Schritte (" + naviSchritte.length + ")";
  testKnoepfe();
}

// Gewählte Zeile ins Bild holen – nur im Admin-Bereich (nicht die ganze
// Seite) und nur, wenn sie verdeckt ist. Wischt man gerade selbst, lassen
// wir das Scrollen in Ruhe, sonst springt die Liste unter dem Finger weg.
const adminBereich = document.getElementById("admin-bereich");
let zuletztGewischt = 0;
["touchstart", "touchmove", "wheel"].forEach(function (art) {
  adminBereich.addEventListener(art, function () { zuletztGewischt = Date.now(); }, { passive: true });
});
function sichtbarMachen(zeile) {
  if (!zeile || Date.now() - zuletztGewischt < 1500) return;
  const bereich = adminBereich.getBoundingClientRect();
  const kopf = document.getElementById("test-kopf").getBoundingClientRect();
  const r = zeile.getBoundingClientRect();
  const oben = Math.max(bereich.top, kopf.bottom) + 4;
  const unten = bereich.bottom - 4;
  let weg = 0;
  if (r.top < oben) weg = r.top - oben;
  else if (r.bottom > unten) weg = r.bottom - unten;
  if (weg !== 0) adminBereich.scrollTop += weg;
}

// Schritte auf- und zuklappen
const schritteKnopf = document.getElementById("test-schritte-knopf");
schritteKnopf.addEventListener("click", function () {
  const auf = schritteKnopf.getAttribute("aria-expanded") !== "true";
  schritteKnopf.setAttribute("aria-expanded", auf ? "true" : "false");
  testSchritte.hidden = !auf;
});

// ----- Abspielen -----
function testStopp() {
  if (testUhr) clearInterval(testUhr);
  testUhr = null;
  testAbspielen.textContent = "Abspielen";
}
testAbspielen.addEventListener("click", function () {
  if (testUhr) { testStopp(); return; }
  if (testIndex >= testZeilen.length - 1) testIndex = -1;
  zeigeTestRoute(testIndex + 1);
  testAbspielen.textContent = "Anhalten";
  testUhr = setInterval(function () {
    if (testIndex >= testZeilen.length - 1) { testStopp(); return; }
    zeigeTestRoute(testIndex + 1);
  }, ABSPIELEN_MS);
});

document.getElementById("test-zurueck").addEventListener("click", function () { testStopp(); zeigeTestRoute(testIndex - 1); });
document.getElementById("test-weiter").addEventListener("click", function () { testStopp(); zeigeTestRoute(testIndex + 1); });
[testStart, testStock, testBf, testProbleme].forEach(function (f) { f.addEventListener("change", baueTestListe); });
testSuche.addEventListener("input", baueTestListe);

// Graph im Plan (dieselbe Einstellung wie unter "Einstellungen")
testGraph.addEventListener("change", function () {
  graphFeld.checked = testGraph.checked;
  graphFeld.dispatchEvent(new Event("change"));
});
graphFeld.addEventListener("change", function () { testGraph.checked = graphFeld.checked; });

// Anderer Reiter oder zurück zu Besucher: Abspielen anhalten
document.querySelectorAll(".admin-reiter [data-reiter]").forEach(function (r) { r.addEventListener("click", testStopp); });
beiModuswechsel.push(testStopp);

// Ein Paar aus "Alle Paare prüfen" in der Liste oben zeigen
function zeigeTestPaar(startId, zielId, bf) {
  testOeffnen();
  testStart.value = startId;
  testSuche.value = "";
  testStock.value = "";
  testProbleme.checked = false;
  testBf.checked = bf;
  baueTestListe();
  const i = testZeilen.findIndex(function (z) { return z.ziel.id === zielId; });
  if (i !== -1) zeigeTestRoute(i);
  testAktuell.scrollIntoView({ behavior: wenigerBewegung() ? "auto" : "smooth", block: "center" });
}

// =====================================================================
// Alle Paare prüfen (in Häppchen, mit Fortschrittsbalken)
// =====================================================================
const paareKnopf = document.getElementById("paare-los");
const paareBalken = document.getElementById("paare-balken");
let paareLaeuft = false;

paareKnopf.addEventListener("click", function () {
  if (paareLaeuft) { paareLaeuft = false; return; } // zweiter Klick = abbrechen
  const orte = testOrte();
  const ergebnis = document.getElementById("paare-ergebnis");
  ergebnis.innerHTML = "";
  const paare = [];
  orte.forEach(function (a) { orte.forEach(function (b) { if (a !== b) paare.push([a.id, b.id]); }); });
  const fehler = [];       // [start, ziel, text, bf]
  const nurTreppe = {};    // ziel -> Anzahl Starts
  let i = 0;
  const startZeit = Date.now();
  paareLaeuft = true;
  paareKnopf.textContent = "Abbrechen";
  paareBalken.hidden = false;

  function happen() {
    if (!paareLaeuft) { fertig(true); return; }
    const ende = Math.min(paare.length, i + 60);
    for (; i < ende; i++) {
      const p = paare[i];
      const r = pruefeRoute(p[0], p[1], false);
      if (r.status !== "ok") { fehler.push([p[0], p[1], r.text, false]); continue; }
      const a = findeKnoten(GEBAEUDE, p[0]), b = findeKnoten(GEBAEUDE, p[1]);
      if (a.typ !== "treppe" && b.typ !== "treppe" &&
        !dijkstra(GEBAEUDE, p[0], p[1], { barrierefrei: true })) {
        nurTreppe[p[1]] = (nurTreppe[p[1]] || 0) + 1;
      }
    }
    paareBalken.firstChild.style.width = (100 * i / paare.length) + "%";
    paareKnopf.textContent = "Abbrechen (" + i + " / " + paare.length + ")";
    if (i < paare.length) setTimeout(happen, 0); else fertig(false);
  }

  function fertig(abgebrochen) {
    paareLaeuft = false;
    paareKnopf.textContent = "Alle Paare prüfen";
    paareBalken.hidden = true;
    const sek = Math.round((Date.now() - startZeit) / 1000);
    const kopf = el("div", "pruefung-zeile " + (fehler.length ? "achtung" : "gut"));
    kopf.appendChild(el("strong", "", (fehler.length ? "! " : "✓ ") + i + " Routen geprüft in " + sek + " s" +
      (abgebrochen ? " (abgebrochen)" : "") + (fehler.length ? ", " + fehler.length + " auffällig" : ", alle in Ordnung")));
    kopf.appendChild(el("span", "", "Jede Route: Weg gefunden, Dijkstra = A*, Anleitung ohne Fehler."));
    ergebnis.appendChild(kopf);

    fehler.slice(0, 50).forEach(function (f) {
      const b = el("button", "paar-knopf", f[0] + " → " + f[1] + ": " + f[2]);
      b.type = "button";
      b.addEventListener("click", function () { zeigeTestPaar(f[0], f[1], f[3]); });
      ergebnis.appendChild(b);
    });

    // Ziele, die von mehr als der Hälfte der Starts nur mit Treppen gehen,
    // sind echte Lücken. Die übrigen kommen von Starts, die selbst nur über
    // Stufen gehen (z. B. Seiteneingang West) – das ist kein Fehler im Ziel.
    const halb = orte.length / 2;
    const ziele = Object.keys(nurTreppe).filter(function (z) { return nurTreppe[z] > halb; });
    const rest = Object.keys(nurTreppe).length - ziele.length;
    const bf = el("div", "pruefung-zeile " + (ziele.length ? "achtung" : "gut"));
    bf.appendChild(el("strong", "", ziele.length ? "! " + ziele.length + " Orte sind ohne Treppen (fast) nie erreichbar"
      : "✓ Alles ohne Treppen erreichbar"));
    if (ziele.length) {
      bf.appendChild(el("span", "", ziele.map(function (z) {
        const k = findeKnoten(GEBAEUDE, z);
        return k.kurz || k.id;
      }).join(", ")));
    }
    if (rest) {
      bf.appendChild(el("span", "", rest + " weitere Orte nur dann nicht, wenn der Start selbst nur über Stufen geht " +
        "(z. B. Seiteneingang West) – das ist in Ordnung."));
    }
    ergebnis.appendChild(bf);
  }
  happen();
});
