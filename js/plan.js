// =====================================================================
// plan.js – Zeichnet den Grundriss eines Stockwerks als SVG
// ---------------------------------------------------------------------
// Zwei Arten, je nachdem, was in data.js beim Stockwerk steht:
//
//   MIT Bild (bild: "plaene/...jpg"):
//     Das Grundriss-Bild liegt im Hintergrund, darüber die Route.
//
//   OHNE Bild (z. B. testdaten.js):
//     Der Plan wird aus den Daten gezeichnet: Kanten als graue Gänge,
//     Räume als Rechtecke, Treppe/Aufzug/Eingang als Kreis mit Buchstabe.
//
// optionen.graph = true zeigt zusätzlich alle Knoten und Kanten mit ids.
// Damit kannst du prüfen, ob deine Daten zum Bild passen.
//
// 1 Einheit im SVG = 1 Meter (wie die x/y-Koordinaten in data.js).
// =====================================================================

const SVG_NS = "http://www.w3.org/2000/svg";

// Größen in Metern (bzw. SVG-Einheiten)
const RAUM_BREITE = 18;
const RAUM_HOEHE = 10;
const RAND = 6; // freier Platz um den Plan herum

// Buchstaben für die Kreis-Symbole
const SYMBOLE = { treppe: "T", aufzug: "A", eingang: "E" };

// Erzeugt ein SVG-Element, z. B. svgElement("line", { x1: 0, y1: 0, ... })
function svgElement(name, attribute, text) {
  const el = document.createElementNS(SVG_NS, name);
  for (const key in attribute) {
    el.setAttribute(key, attribute[key]);
  }
  if (text !== undefined) el.textContent = text;
  return el;
}

// Zeichnet ein Stockwerk.
//   svg       – das <svg>-Element aus index.html
//   daten     – GEBAEUDE
//   stockwerk – Nummer des Stockwerks (0 = EG)
//   weg       – Liste von Knoten-ids (die Route) oder null
//   optionen  – { graph: true/false }
function zeichnePlan(svg, daten, stockwerk, weg, optionen) {
  const zeigeGraph = optionen && optionen.graph;
  const info = findeStockwerk(daten, stockwerk);
  const mitBild = Boolean(info && info.bild);

  // Alten Inhalt löschen
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  const knotenHier = daten.knoten.filter(function (k) {
    return k.stockwerk === stockwerk;
  });
  if (knotenHier.length === 0) return;

  // --- 1) Sichtbereich (viewBox) so wählen, dass alle Knoten passen ---
  // Wir nehmen ALLE Stockwerke, damit jeder Plan gleich groß ist und
  // die Treppe beim Umschalten an derselben Stelle bleibt.
  // Mit Bild brauchen wir weniger Rand (keine Raum-Rechtecke).
  const randX = mitBild ? RAND : RAUM_BREITE / 2 + RAND;
  const randY = mitBild ? RAND : RAUM_HOEHE / 2 + RAND;
  const xs = daten.knoten.map(function (k) { return k.x; });
  const ys = daten.knoten.map(function (k) { return k.y; });
  const minX = Math.min.apply(null, xs) - randX;
  const minY = Math.min.apply(null, ys) - randY;
  const maxX = Math.max.apply(null, xs) + randX;
  const maxY = Math.max.apply(null, ys) + randY;
  svg.setAttribute("viewBox", minX + " " + minY + " " + (maxX - minX) + " " + (maxY - minY));

  // --- 2) Hintergrund: Grundriss-Bild (falls vorhanden) ---
  if (mitBild) {
    svg.appendChild(svgElement("image", {
      href: info.bild, x: 0, y: 0, width: info.bildBreite, height: info.bildHoehe,
      class: "plan-bild"
    }));
  }

  // --- 3) Kanten: ohne Bild als graue Gänge, mit Bild nur bei "Graph zeigen" ---
  if (!mitBild || zeigeGraph) {
    daten.kanten.forEach(function (kante) {
      const a = findeKnoten(daten, kante.von);
      const b = findeKnoten(daten, kante.nach);
      if (a.stockwerk !== stockwerk || b.stockwerk !== stockwerk) return;
      svg.appendChild(svgElement("line", {
        x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: mitBild ? "kante" : "gang"
      }));
    });
  }

  // --- 4) Route: Linie zwischen aufeinanderfolgenden Knoten ---
  //     (nur Stücke, bei denen beide Knoten auf diesem Stockwerk liegen)
  if (weg) {
    for (let i = 0; i < weg.length - 1; i++) {
      const a = findeKnoten(daten, weg[i]);
      const b = findeKnoten(daten, weg[i + 1]);
      if (a.stockwerk !== stockwerk || b.stockwerk !== stockwerk) continue;
      svg.appendChild(svgElement("line", {
        x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: mitBild ? "route route-bild" : "route"
      }));
    }
  }

  // --- 5) Knoten zeichnen ---
  // Start und Ziel bekommen eine zusätzliche CSS-Klasse ("start"/"ziel").
  const startId = weg ? weg[0] : null;
  const zielId = weg ? weg[weg.length - 1] : null;

  knotenHier.forEach(function (k) {
    let markierung = "";
    if (k.id === startId) markierung = " start";
    if (k.id === zielId) markierung = " ziel";

    if (mitBild) {
      zeichneKnotenAufBild(svg, k, markierung, zeigeGraph);
    } else {
      zeichneKnotenOhneBild(svg, k, markierung);
    }
  });

  // --- 6) Hinweis an Treppe/Aufzug, wenn die Route das Stockwerk wechselt ---
  if (weg) {
    for (let i = 0; i < weg.length - 1; i++) {
      const a = findeKnoten(daten, weg[i]);
      const b = findeKnoten(daten, weg[i + 1]);
      if (a.stockwerk === stockwerk && b.stockwerk !== stockwerk) {
        const pfeil = b.stockwerk > a.stockwerk ? "↑ " : "↓ ";
        svg.appendChild(svgElement("text", { x: a.x + 3.8, y: a.y + 1, class: "wechsel" },
          pfeil + findeStockwerk(daten, b.stockwerk).kurz));
      }
    }
  }
}

// Plan OHNE Bild: Raum als Rechteck, Treppe/Aufzug/Eingang als Kreis.
function zeichneKnotenOhneBild(svg, k, markierung) {
  if (k.typ === "raum") {
    svg.appendChild(svgElement("rect", {
      x: k.x - RAUM_BREITE / 2, y: k.y - RAUM_HOEHE / 2,
      width: RAUM_BREITE, height: RAUM_HOEHE, rx: 1,
      class: "raum" + markierung
    }));
    svg.appendChild(svgElement("text", { x: k.x, y: k.y - 0.4, class: "raum-nr" }, k.id));
    svg.appendChild(svgElement("text", { x: k.x, y: k.y + 3.2, class: "raum-name" }, kurzName(k.name)));
  } else if (SYMBOLE[k.typ]) {
    svg.appendChild(svgElement("circle", { cx: k.x, cy: k.y, r: 3, class: "symbol" + markierung }));
    svg.appendChild(svgElement("text", { x: k.x, y: k.y + 1.1, class: "symbol-text" }, SYMBOLE[k.typ]));
    svg.appendChild(svgElement("text", { x: k.x, y: k.y + 6.2, class: "raum-name" }, k.name));
  }
  // Flurkreuzungen (typ "flur") zeichnen wir nicht – sie sind Teil der Gänge.
}

// Plan MIT Bild: Das Bild zeigt schon die Räume. Wir markieren nur
// Start und Ziel – und bei "Graph zeigen" alle Knoten mit ihrer id.
function zeichneKnotenAufBild(svg, k, markierung, zeigeGraph) {
  if (markierung) {
    svg.appendChild(svgElement("circle", { cx: k.x, cy: k.y, r: 2.2, class: "marke" + markierung }));
  } else if (zeigeGraph) {
    svg.appendChild(svgElement("circle", { cx: k.x, cy: k.y, r: 0.9, class: "knoten-punkt " + k.typ }));
  }
  if (zeigeGraph) {
    svg.appendChild(svgElement("text", { x: k.x + 1.4, y: k.y - 1, class: "knoten-id" }, k.id));
  }
}

// Kürzt lange Namen, damit sie ins Rechteck passen.
function kurzName(name) {
  return name.length > 14 ? name.slice(0, 13) + "…" : name;
}
