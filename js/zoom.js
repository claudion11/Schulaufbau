// =====================================================================
// zoom.js – Zoomen und Verschieben des Plans
// ---------------------------------------------------------------------
// IDEE:
//   Ein SVG zeigt immer den Bereich, der in seiner "viewBox" steht
//   (x, y, Breite, Höhe – bei uns in Metern). Zoomen heißt einfach:
//   einen KLEINEREN Bereich zeigen. Verschieben heißt: den Bereich
//   woanders hinlegen. Weil der Plan aus Vektoren besteht, zeichnet der
//   Browser ihn dabei jedes Mal neu – deshalb bleibt alles scharf.
//
// Bedienung:
//   Handy:  zwei Finger zoomen, ein Finger verschiebt (wenn gezoomt),
//           doppelt tippen zoomt hinein
//   PC:     Mausrad zoomt, ziehen verschiebt, Doppelklick zoomt hinein
//   Knöpfe: +  −  ⤢ (ganzer Plan)
//
// Damit es sich "flüssig" anfühlt (Ideen aus Apples Design-Vorträgen):
//   - Feder statt fester Animation: Knöpfe und Auto-Zoom gleiten weich ans
//     Ziel und starten immer dort, wo der Plan GERADE ist. Fasst man den
//     Plan währenddessen an, stoppt die Bewegung sofort.
//   - Schwung: Schnippt man den Plan weg, gleitet er weiter und bremst ab.
//   - Gummiband: Über den Rand hinaus gibt der Plan nach und federt zurück.
//   - Wer am Handy "Bewegung reduzieren" eingestellt hat, bekommt keine
//     Animation, sondern sofort das Ergebnis.
// =====================================================================

const MAX_ZOOM = 10;
const FEDER_ANTWORT = 0.35; // Sekunden: wie schnell die Feder ihr Ziel erreicht
const BREMSE = 0.998;       // Schwung: wie stark pro Millisekunde abgebremst wird

let zoomSvg = null;
let zoomBasis = null;   // ganzer Plan: { x, y, b, h }
let zoomAnsicht = null; // gerade sichtbarer Ausschnitt: { x, y, b, h }
let zoomGezogen = false; // true, wenn die letzte Geste ein Ziehen war
let feder = null;
let letzterFaktor = null; // zuletzt angewendeter Zoom (für weniger Arbeit beim Verschieben)
let entzerrTimer = null;        // laufende Feder-Animation: { ziel, v (Geschwindigkeit), zeit, raf }

// Wie stark ist gerade gezoomt? 1 = ganzer Plan, 2 = doppelt so groß ...
function zoomFaktor() {
  return zoomBasis.b / zoomAnsicht.b;
}

// Nach jedem Neuzeichnen aufrufen: Übernimmt die viewBox von zeichnePlan()
// als "ganzen Plan". Ist der Plan gleich geblieben, bleibt der Zoom erhalten.
function zoomNeuerPlan() {
  const vb = zoomSvg.viewBox.baseVal;
  const neu = { x: vb.x, y: vb.y, b: vb.width, h: vb.height };
  const gleich = zoomBasis && neu.x === zoomBasis.x && neu.y === zoomBasis.y &&
    neu.b === zoomBasis.b && neu.h === zoomBasis.h;
  if (!gleich) {
    stoppeFeder();
    zoomBasis = neu;
    zoomAnsicht = { x: neu.x, y: neu.y, b: neu.b, h: neu.h };
  }
  letzterFaktor = null; // neu gezeichnet: Markierungen und Namen neu einrichten
  zoomAnwenden();
  clearTimeout(entzerrTimer);
  beschriftungenEntzerren();
}

// Gibt eine Ansicht zurück, die innerhalb des Plans liegt und erlaubt
// gezoomt ist (zwischen 1-fach und MAX_ZOOM).
function begrenzt(a) {
  const faktor = Math.min(MAX_ZOOM, Math.max(1, zoomBasis.b / a.b));
  const b = zoomBasis.b / faktor;
  const h = zoomBasis.h / faktor;
  return {
    x: Math.min(Math.max(a.x, zoomBasis.x), zoomBasis.x + zoomBasis.b - b),
    y: Math.min(Math.max(a.y, zoomBasis.y), zoomBasis.y + zoomBasis.h - h),
    b: b,
    h: h
  };
}

// Schreibt zoomAnsicht in die viewBox und passt alles andere an.
// frei = true: darf über den Rand hinaus (für Gummiband und Feder).
function zoomAnwenden(frei) {
  // Nicht weiter rauszoomen als der ganze Plan, nicht weiter rein als MAX_ZOOM
  const faktor = Math.min(MAX_ZOOM, Math.max(1, zoomBasis.b / zoomAnsicht.b));
  zoomAnsicht.b = zoomBasis.b / faktor;
  zoomAnsicht.h = zoomBasis.h / faktor;

  // Nicht aus dem Plan herausschieben
  if (!frei) zoomAnsicht = begrenzt(zoomAnsicht);

  zoomSvg.setAttribute("viewBox",
    zoomAnsicht.x + " " + zoomAnsicht.y + " " + zoomAnsicht.b + " " + zoomAnsicht.h);

  // Markierungen und Beschriftungen gleich groß halten: Wird der Plan
  // 3x so groß, machen wir sie 1/3 so groß – auf dem Bildschirm bleibt
  // ihre Größe dadurch gleich.
  // Schneller (gegen Ruckeln am iPad): Beim reinen Verschieben ändert sich
  // die Größe nicht – dann bleiben Markierungen und Beschriftungen, wie sie
  // sind. Das Ausblenden überlappender Namen ist teuer und passiert erst,
  // wenn der Finger kurz still steht.
  if (faktor !== letzterFaktor) {
    letzterFaktor = faktor;
    const s = 1 / faktor;
    zoomSvg.querySelectorAll(".fest").forEach(function (g) {
      g.setAttribute("transform", "translate(" + g.dataset.x + " " + g.dataset.y + ") scale(" + s + ")");
    });
    // Gezoomt: Ein Finger verschiebt den Plan (statt die Seite zu scrollen)
    zoomSvg.classList.toggle("gezoomt", faktor > 1.01);
    clearTimeout(entzerrTimer);
    entzerrTimer = setTimeout(beschriftungenEntzerren, 120);
  }
}

// Raumnamen, die sich überdecken würden, ausblenden. Der Reihe nach:
// Ein Name wird nur gezeigt, wenn er keinen schon gezeigten berührt.
// Beim Reinzoomen rücken die Räume auseinander – dann passen mehr.
function beschriftungenEntzerren() {
  const gezeigt = [];
  zoomSvg.querySelectorAll(".raum-label").forEach(function (text) {
    text.style.visibility = "visible";
    const r = text.getBoundingClientRect();
    const ueberlappt = gezeigt.some(function (g) {
      return r.left < g.right && r.right > g.left && r.top < g.bottom && r.bottom > g.top;
    });
    if (ueberlappt) {
      text.style.visibility = "hidden";
    } else {
      gezeigt.push(r);
    }
  });
}

// ----- Feder-Animation -----
// Eine "kritisch gedämpfte" Feder zieht die Ansicht zum Ziel: schnell am
// Anfang, sanft am Ende, ohne über das Ziel hinauszuschießen. Anders als
// eine Animation mit fester Dauer kann man sie jederzeit unterbrechen oder
// ihr ein neues Ziel geben – sie startet immer vom aktuellen Zustand und
// behält ihre Geschwindigkeit, deshalb ruckelt nichts.

// Hat jemand am Gerät "Bewegung reduzieren" eingeschaltet?
function wenigerBewegung() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function stoppeFeder() {
  if (feder) cancelAnimationFrame(feder.raf);
  feder = null;
}

// Bewegt die Ansicht weich zum Ziel. geschw (optional) = Startgeschwindigkeit
// in Metern pro Sekunde, z. B. vom Finger beim Loslassen.
function zoomAnimiere(ziel, geschw) {
  ziel = begrenzt(ziel);
  if (wenigerBewegung()) {
    stoppeFeder();
    zoomAnsicht = ziel;
    zoomAnwenden();
    return;
  }
  // Neues Ziel während einer laufenden Bewegung: Geschwindigkeit mitnehmen
  const v = geschw || (feder ? feder.v : { x: 0, y: 0, b: 0 });
  if (feder) cancelAnimationFrame(feder.raf);
  feder = { ziel: ziel, v: { x: v.x, y: v.y, b: v.b || 0 }, zeit: performance.now() };
  feder.raf = requestAnimationFrame(federSchritt);
}

// Ein Bild (Frame) der Feder: Kraft = Federkraft zum Ziel + Dämpfung.
function federSchritt(jetzt) {
  const dt = Math.min(0.05, Math.max(0, (jetzt - feder.zeit) / 1000));
  feder.zeit = jetzt;
  const w = 2 * Math.PI / FEDER_ANTWORT; // "Steifheit" der Feder
  let fertig = true;

  ["x", "y", "b"].forEach(function (k) {
    // in kleinen Zeitschritten rechnen, damit es stabil bleibt
    let rest = dt;
    while (rest > 0) {
      const schritt = Math.min(rest, 1 / 240);
      const beschleunigung = -w * w * (zoomAnsicht[k] - feder.ziel[k]) - 2 * w * feder.v[k];
      feder.v[k] += beschleunigung * schritt;
      zoomAnsicht[k] += feder.v[k] * schritt;
      rest -= schritt;
    }
    if (Math.abs(zoomAnsicht[k] - feder.ziel[k]) > 0.01 || Math.abs(feder.v[k]) > 0.01) fertig = false;
  });
  zoomAnsicht.h = zoomAnsicht.b * zoomBasis.h / zoomBasis.b;

  if (fertig) {
    zoomAnsicht = feder.ziel;
    feder = null;
    zoomAnwenden();
    return;
  }
  zoomAnwenden(true);
  feder.raf = requestAnimationFrame(federSchritt);
}

// Schwung: Wie weit gleitet etwas noch, das mit Geschwindigkeit v
// losgelassen wurde und dann abbremst? (Wie beim Scrollen am Handy.)
function schwungWeg(v) {
  return (v / 1000) * BREMSE / (1 - BREMSE);
}

// Gummiband: Je weiter man über den Rand zieht, desto weniger folgt der
// Plan – wie ein echtes Gummiband, das immer stärker zurückzieht.
function gummiband(roh, min, max, groesse) {
  function nachgeben(zuWeit) {
    return (zuWeit * groesse * 0.55) / (groesse + 0.55 * zuWeit);
  }
  if (roh < min) return min - nachgeben(min - roh);
  if (roh > max) return max + nachgeben(roh - max);
  return roh;
}

// ----- Zoomen -----

// Zoomt um "faktor" (2 = doppelt so groß) – der Punkt px/py (in Metern)
// bleibt dabei an derselben Stelle auf dem Bildschirm.
// weich = true: mit Feder-Animation (für Knöpfe und Doppeltippen).
function zoomen(faktor, px, py, weich) {
  // Läuft schon eine Animation, zählt ihr Ziel (zweimal "+" = 4-fach)
  const von = weich && feder ? feder.ziel : zoomAnsicht;
  const neueBreite = von.b / faktor;
  const neueHoehe = von.h / faktor;
  const ziel = {
    x: px - (px - von.x) * (neueBreite / von.b),
    y: py - (py - von.y) * (neueHoehe / von.h),
    b: neueBreite,
    h: neueHoehe
  };
  if (weich) {
    zoomAnimiere(ziel);
  } else {
    zoomAnsicht = ziel;
    zoomAnwenden();
  }
}

// Zoomt (weich) so, dass der Bereich minX..maxX / minY..maxY (in Metern)
// gut sichtbar ist – z. B. die ganze Route.
function zoomAufBereich(minX, minY, maxX, maxY, rand) {
  minX -= rand; minY -= rand; maxX += rand; maxY += rand;
  // Faktor so wählen, dass Breite UND Höhe hineinpassen
  const faktor = Math.min(zoomBasis.b / (maxX - minX), zoomBasis.h / (maxY - minY));
  const b = zoomBasis.b / faktor;
  const h = zoomBasis.h / faktor;
  zoomAnimiere({ x: (minX + maxX) / 2 - b / 2, y: (minY + maxY) / 2 - h / 2, b: b, h: h });
}

// Ganzen Plan zeigen (weich)
function zoomZuruecksetzen() {
  zoomAnimiere({ x: zoomBasis.x, y: zoomBasis.y, b: zoomBasis.b, h: zoomBasis.h });
}

// Rechnet eine Bildschirm-Position (z. B. vom Finger) in Plan-Meter um.
function zoomPunkt(clientX, clientY) {
  const p = zoomSvg.createSVGPoint();
  p.x = clientX;
  p.y = clientY;
  return p.matrixTransform(zoomSvg.getScreenCTM().inverse());
}

// Wie viele Meter entspricht ein Bildschirm-Pixel gerade?
function meterProPixel() {
  return 1 / zoomSvg.getScreenCTM().a;
}

// Richtet Maus, Finger und Knöpfe ein. Einmal beim Start aufrufen.
function richteZoomEin(svg, knopfRein, knopfRaus, knopfGanz) {
  zoomSvg = svg;

  // Knöpfe: um die Mitte des sichtbaren Bereichs zoomen
  function mitte() {
    return { x: zoomAnsicht.x + zoomAnsicht.b / 2, y: zoomAnsicht.y + zoomAnsicht.h / 2 };
  }
  knopfRein.addEventListener("click", function () { const m = mitte(); zoomen(2, m.x, m.y, true); });
  knopfRaus.addEventListener("click", function () { const m = mitte(); zoomen(0.5, m.x, m.y, true); });
  knopfGanz.addEventListener("click", zoomZuruecksetzen);

  // Mausrad: um die Mausposition zoomen
  svg.addEventListener("wheel", function (e) {
    e.preventDefault(); // Seite dabei nicht scrollen
    stoppeFeder();
    const p = zoomPunkt(e.clientX, e.clientY);
    zoomen(Math.exp(-e.deltaY * 0.002), p.x, p.y);
  }, { passive: false });

  // Doppelklick / doppelt tippen: hineinzoomen
  svg.addEventListener("dblclick", function (e) {
    e.preventDefault();
    const p = zoomPunkt(e.clientX, e.clientY);
    zoomen(2, p.x, p.y, true);
  });

  // Finger und Maus mit "Pointer Events": Jeder Finger ist ein Pointer.
  // 1 Pointer = verschieben, 2 Pointer = zoomen (Abstand der Finger).
  const pointer = new Map(); // id -> { x, y } (Bildschirm-Position)
  let startPos = null;
  let roh = null;     // Position beim Ziehen OHNE Gummiband (für Rand und Schwung)
  let verlauf = [];   // letzte Positionen mit Zeit -> Geschwindigkeit beim Loslassen

  function abstandUndMitte() {
    const p = Array.from(pointer.values());
    return {
      abstand: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
      x: (p[0].x + p[1].x) / 2,
      y: (p[0].y + p[1].y) / 2
    };
  }

  svg.addEventListener("pointerdown", function (e) {
    stoppeFeder(); // anfassen hält eine laufende Bewegung sofort an
    pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
    roh = null;
    verlauf = [];
    if (pointer.size === 1) {
      startPos = { x: e.clientX, y: e.clientY };
      zoomGezogen = false;
    }
  });

  svg.addEventListener("pointermove", function (e) {
    if (!pointer.has(e.pointerId)) return;
    const vorher = pointer.get(e.pointerId);

    if (pointer.size === 1) {
      // Verschieben – nur wenn gezoomt (sonst würde man die Seite blockieren)
      // und erst ab ein paar Pixeln Bewegung (sonst wäre es ein Antippen).
      if (Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y) > 6) zoomGezogen = true;
      if (zoomGezogen && zoomFaktor() > 1.01) {
        svg.setPointerCapture(e.pointerId);
        const m = meterProPixel();
        if (!roh) roh = { x: zoomAnsicht.x, y: zoomAnsicht.y };
        roh.x -= (e.clientX - vorher.x) * m;
        roh.y -= (e.clientY - vorher.y) * m;
        // 1:1 mit dem Finger – am Rand mit Gummiband
        zoomAnsicht.x = gummiband(roh.x, zoomBasis.x, zoomBasis.x + zoomBasis.b - zoomAnsicht.b, zoomAnsicht.b);
        zoomAnsicht.y = gummiband(roh.y, zoomBasis.y, zoomBasis.y + zoomBasis.h - zoomAnsicht.h, zoomAnsicht.h);
        zoomAnwenden(true);
        // Verlauf der letzten 100 ms merken (für die Geschwindigkeit)
        verlauf.push({ t: e.timeStamp, x: roh.x, y: roh.y });
        while (verlauf.length > 2 && e.timeStamp - verlauf[0].t > 100) verlauf.shift();
      }
      pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
    } else if (pointer.size === 2) {
      // Zwei Finger: Abstand vorher/nachher ergibt den Zoom-Faktor,
      // die Bewegung der Mitte verschiebt den Plan.
      zoomGezogen = true;
      roh = null;
      verlauf = [];
      const alt = abstandUndMitte();
      pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const neu = abstandUndMitte();
      const m = meterProPixel();
      zoomAnsicht.x -= (neu.x - alt.x) * m;
      zoomAnsicht.y -= (neu.y - alt.y) * m;
      zoomAnwenden();
      const p = zoomPunkt(neu.x, neu.y);
      zoomen(neu.abstand / alt.abstand, p.x, p.y);
    }
  });

  function loslassen(e) {
    pointer.delete(e.pointerId);
    if (pointer.size === 1) {
      // Von zwei auf einen Finger: dort weiter verschieben
      const p = Array.from(pointer.values())[0];
      startPos = { x: p.x, y: p.y };
      roh = null;
      verlauf = [];
    } else if (pointer.size === 0 && roh) {
      // Losgelassen nach dem Ziehen: mit Schwung weitergleiten. Die Feder
      // übernimmt die Geschwindigkeit des Fingers, deshalb gibt es keinen
      // Ruck zwischen Ziehen und Gleiten. Über den Rand gezogen? Dann
      // federt der Plan zurück (das Ziel wird in zoomAnimiere begrenzt).
      let v = { x: 0, y: 0, b: 0 };
      const z = verlauf[verlauf.length - 1];
      // Nur Schwung, wenn der Finger bis zuletzt in Bewegung war
      if (verlauf.length >= 2 && e.timeStamp - z.t < 80) {
        const a = verlauf[0];
        const sekunden = Math.max(0.016, (z.t - a.t) / 1000);
        v = { x: (z.x - a.x) / sekunden, y: (z.y - a.y) / sekunden, b: 0 };
      }
      zoomAnimiere({
        x: zoomAnsicht.x + schwungWeg(v.x),
        y: zoomAnsicht.y + schwungWeg(v.y),
        b: zoomAnsicht.b,
        h: zoomAnsicht.h
      }, v);
      roh = null;
      verlauf = [];
    }
  }
  svg.addEventListener("pointerup", loslassen);
  svg.addEventListener("pointercancel", loslassen);
}

// Für app.js: War die letzte Geste ein Ziehen/Zoomen (und kein Antippen)?
function zoomWarGeste() {
  return zoomGezogen;
}
