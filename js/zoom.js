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
// =====================================================================

const MAX_ZOOM = 10;

let zoomSvg = null;
let zoomBasis = null;   // ganzer Plan: { x, y, b, h }
let zoomAnsicht = null; // gerade sichtbarer Ausschnitt: { x, y, b, h }
let zoomGezogen = false; // true, wenn die letzte Geste ein Ziehen war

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
    zoomBasis = neu;
    zoomAnsicht = { x: neu.x, y: neu.y, b: neu.b, h: neu.h };
  }
  zoomAnwenden();
}

// Schreibt zoomAnsicht in die viewBox und passt alles andere an.
function zoomAnwenden() {
  // Nicht weiter rauszoomen als der ganze Plan, nicht weiter rein als MAX_ZOOM
  const faktor = Math.min(MAX_ZOOM, Math.max(1, zoomBasis.b / zoomAnsicht.b));
  zoomAnsicht.b = zoomBasis.b / faktor;
  zoomAnsicht.h = zoomBasis.h / faktor;

  // Nicht aus dem Plan herausschieben
  zoomAnsicht.x = Math.min(Math.max(zoomAnsicht.x, zoomBasis.x), zoomBasis.x + zoomBasis.b - zoomAnsicht.b);
  zoomAnsicht.y = Math.min(Math.max(zoomAnsicht.y, zoomBasis.y), zoomBasis.y + zoomBasis.h - zoomAnsicht.h);

  zoomSvg.setAttribute("viewBox",
    zoomAnsicht.x + " " + zoomAnsicht.y + " " + zoomAnsicht.b + " " + zoomAnsicht.h);

  // Markierungen und Beschriftungen gleich groß halten: Wird der Plan
  // 3x so groß, machen wir sie 1/3 so groß – auf dem Bildschirm bleibt
  // ihre Größe dadurch gleich.
  const s = 1 / faktor;
  zoomSvg.querySelectorAll(".fest").forEach(function (g) {
    g.setAttribute("transform", "translate(" + g.dataset.x + " " + g.dataset.y + ") scale(" + s + ")");
  });

  // Gezoomt: Ein Finger verschiebt den Plan (statt die Seite zu scrollen)
  zoomSvg.classList.toggle("gezoomt", faktor > 1.01);

  beschriftungenEntzerren();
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

// Zoomt um "faktor" (2 = doppelt so groß) – der Punkt px/py (in Metern)
// bleibt dabei an derselben Stelle auf dem Bildschirm.
function zoomen(faktor, px, py) {
  const neueBreite = zoomAnsicht.b / faktor;
  const neueHoehe = zoomAnsicht.h / faktor;
  zoomAnsicht.x = px - (px - zoomAnsicht.x) * (neueBreite / zoomAnsicht.b);
  zoomAnsicht.y = py - (py - zoomAnsicht.y) * (neueHoehe / zoomAnsicht.h);
  zoomAnsicht.b = neueBreite;
  zoomAnsicht.h = neueHoehe;
  zoomAnwenden();
}

// Zoomt so, dass der Bereich minX..maxX / minY..maxY (in Metern) gut
// sichtbar ist – z. B. die ganze Route.
function zoomAufBereich(minX, minY, maxX, maxY, rand) {
  minX -= rand; minY -= rand; maxX += rand; maxY += rand;
  // Faktor so wählen, dass Breite UND Höhe hineinpassen
  const faktor = Math.min(zoomBasis.b / (maxX - minX), zoomBasis.h / (maxY - minY));
  zoomAnsicht.b = zoomBasis.b / faktor;
  zoomAnsicht.h = zoomBasis.h / faktor;
  zoomAnsicht.x = (minX + maxX) / 2 - zoomAnsicht.b / 2;
  zoomAnsicht.y = (minY + maxY) / 2 - zoomAnsicht.h / 2;
  zoomAnwenden();
}

// Ganzen Plan zeigen
function zoomZuruecksetzen() {
  zoomAnsicht = { x: zoomBasis.x, y: zoomBasis.y, b: zoomBasis.b, h: zoomBasis.h };
  zoomAnwenden();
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
  knopfRein.addEventListener("click", function () { const m = mitte(); zoomen(2, m.x, m.y); });
  knopfRaus.addEventListener("click", function () { const m = mitte(); zoomen(0.5, m.x, m.y); });
  knopfGanz.addEventListener("click", zoomZuruecksetzen);

  // Mausrad: um die Mausposition zoomen
  svg.addEventListener("wheel", function (e) {
    e.preventDefault(); // Seite dabei nicht scrollen
    const p = zoomPunkt(e.clientX, e.clientY);
    zoomen(Math.exp(-e.deltaY * 0.002), p.x, p.y);
  }, { passive: false });

  // Doppelklick / doppelt tippen: hineinzoomen
  svg.addEventListener("dblclick", function (e) {
    e.preventDefault();
    const p = zoomPunkt(e.clientX, e.clientY);
    zoomen(2, p.x, p.y);
  });

  // Finger und Maus mit "Pointer Events": Jeder Finger ist ein Pointer.
  // 1 Pointer = verschieben, 2 Pointer = zoomen (Abstand der Finger).
  const pointer = new Map(); // id -> { x, y } (Bildschirm-Position)
  let startPos = null;

  function abstandUndMitte() {
    const p = Array.from(pointer.values());
    return {
      abstand: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
      x: (p[0].x + p[1].x) / 2,
      y: (p[0].y + p[1].y) / 2
    };
  }

  svg.addEventListener("pointerdown", function (e) {
    pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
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
        zoomAnsicht.x -= (e.clientX - vorher.x) * m;
        zoomAnsicht.y -= (e.clientY - vorher.y) * m;
        zoomAnwenden();
      }
      pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
    } else if (pointer.size === 2) {
      // Zwei Finger: Abstand vorher/nachher ergibt den Zoom-Faktor,
      // die Bewegung der Mitte verschiebt den Plan.
      zoomGezogen = true;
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
    }
  }
  svg.addEventListener("pointerup", loslassen);
  svg.addEventListener("pointercancel", loslassen);
}

// Für app.js: War die letzte Geste ein Ziehen/Zoomen (und kein Antippen)?
function zoomWarGeste() {
  return zoomGezogen;
}
