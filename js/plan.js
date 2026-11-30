// =====================================================================
// plan.js – Zeichnet den Grundriss eines Stockwerks als SVG
// ---------------------------------------------------------------------
// Zwei Arten, je nachdem, was in data.js beim Stockwerk steht:
//
//   MIT Grundriss (plan: "eg" -> Datei plaene/grundriss_eg.js):
//     Der Grundriss (Vektorgrafik) liegt im Hintergrund, darüber die Route.
//
//   OHNE Grundriss (z. B. testdaten.js):
//     Der Plan wird aus den Daten gezeichnet: Kanten als graue Gänge,
//     Räume als Rechtecke, Treppe/Aufzug/Eingang als Kreis mit Buchstabe.
//
// optionen.graph = true zeigt zusätzlich alle Knoten und Kanten mit ids.
// Damit kannst du prüfen, ob deine Daten zum Grundriss passen.
//
// Markierungen und Beschriftungen kommen in eine Gruppe mit der Klasse
// "fest". zoom.js hält sie beim Zoomen gleich groß auf dem Bildschirm.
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
  const mitBild = Boolean(info && info.plan); // mit Grundriss im Hintergrund?

  // Alten Inhalt löschen
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  const knotenHier = daten.knoten.filter(function (k) {
    return k.stockwerk === stockwerk;
  });
  if (knotenHier.length === 0) return;

  // --- 1) Sichtbereich (viewBox) ---
  // Mit Grundriss: genau der Bereich aus data.js (planX, planY ...).
  // Ohne Bild: so, dass alle Knoten ALLER Stockwerke passen – dann ist
  // jeder Plan gleich groß und die Treppe bleibt beim Umschalten an
  // derselben Stelle.
  if (mitBild) {
    svg.setAttribute("viewBox", info.planX + " " + info.planY + " " +
      info.planBreite + " " + info.planHoehe);
  } else {
    const xs = daten.knoten.map(function (k) { return k.x; });
    const ys = daten.knoten.map(function (k) { return k.y; });
    const minX = Math.min.apply(null, xs) - RAUM_BREITE / 2 - RAND;
    const minY = Math.min.apply(null, ys) - RAUM_HOEHE / 2 - RAND;
    const maxX = Math.max.apply(null, xs) + RAUM_BREITE / 2 + RAND;
    const maxY = Math.max.apply(null, ys) + RAUM_HOEHE / 2 + RAND;
    svg.setAttribute("viewBox", minX + " " + minY + " " + (maxX - minX) + " " + (maxY - minY));
  }

  // --- 2) Hintergrund: Grundriss (falls vorhanden) ---
  if (mitBild) {
    const grundriss = grundrissGruppe(info);
    if (grundriss) svg.appendChild(grundriss);
  }

  // --- 2b) Gesperrte Räume (kein Zutritt für Besucher): grau schraffiert ---
  const gesperrtHier = knotenHier.filter(function (k) { return k.gesperrt && k.flaeche; });
  // dazu Sperrflächen ohne eigenen Ort (stockwerke[].sperrflaechen)
  if (mitBild && info && info.sperrflaechen) {
    gesperrtHier.push({ flaeche: info.sperrflaechen });
  }
  if (gesperrtHier.length > 0) {
    // Muster: schräge Striche, einmal pro Plan definiert
    const defs = svgElement("defs", {});
    const muster = svgElement("pattern", { id: "schraffur", width: 1.2, height: 1.2,
      patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
    muster.appendChild(svgElement("rect", { width: 1.2, height: 1.2, class: "schraffur-grund" }));
    muster.appendChild(svgElement("line", { x1: 0, y1: 0, x2: 0, y2: 1.2, class: "schraffur-strich" }));
    defs.appendChild(muster);
    svg.appendChild(defs);
    gesperrtHier.forEach(function (k) {
      // eine Fläche [[x,y],...] oder mehrere [[[x,y],...], [[x,y],...]]
      const flaechen = Array.isArray(k.flaeche[0][0]) ? k.flaeche : [k.flaeche];
      flaechen.forEach(function (f) {
        svg.appendChild(svgElement("polygon", {
          points: f.map(function (p) { return p[0] + "," + p[1]; }).join(" "),
          class: "gesperrt-flaeche"
        }));
      });
    });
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

  // Raumnummern in den Plan schreiben (wenn beschriften: true in data.js)
  if (mitBild && info.beschriften) {
    knotenHier.forEach(function (k) {
      if (k.typ !== "raum") return;
      festeGruppe(svg, k.x, k.y).appendChild(
        // Bei Start/Ziel sitzt dort der runde Punkt – Schrift darunter setzen
        svgElement("text", { x: 0, y: (k.id === startId || k.id === zielId) ? 5.6 : 1.1,
          class: "raum-label" + (k.gesperrt ? " gesperrt" : "") },
          k.kurz || k.id));
    });
  }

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
      // Nur wo man auf dieses Stockwerk gelaufen ist (nicht beim Durchfahren)
      const gelaufen = i === 0 || findeKnoten(daten, weg[i - 1]).stockwerk === stockwerk;
      if (a.stockwerk === stockwerk && b.stockwerk !== stockwerk && gelaufen) {
        // Ziel-Stockwerk: mehrere Wechsel am Stück zählen als einer (EG -> 3. OG)
        let j = i + 1;
        while (j < weg.length - 1 &&
          findeKnoten(daten, weg[j + 1]).stockwerk !== findeKnoten(daten, weg[j]).stockwerk) j++;
        const zielStock = findeKnoten(daten, weg[j]).stockwerk;
        const pfeil = zielStock > a.stockwerk ? "↑ " : "↓ ";
        const text = svgElement("text", { x: 3.8, y: 1, class: "wechsel" },
          pfeil + findeStockwerk(daten, zielStock).kurz);
        if (mitBild) {
          festeGruppe(svg, a.x, a.y).appendChild(text);
        } else {
          text.setAttribute("x", a.x + 3.8);
          text.setAttribute("y", a.y + 1);
          svg.appendChild(text);
        }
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
// Alles steht in einer "festen" Gruppe um den Knoten herum (Punkt 0/0
// = Knoten), damit zoom.js es beim Zoomen gleich groß halten kann.
function zeichneKnotenAufBild(svg, k, markierung, zeigeGraph) {
  if (!markierung && !zeigeGraph) return;
  const gruppe = festeGruppe(svg, k.x, k.y);
  if (markierung) {
    gruppe.appendChild(svgElement("circle", { r: 2.2, class: "marke" + markierung }));
  } else {
    gruppe.appendChild(svgElement("circle", { r: 0.9, class: "knoten-punkt " + k.typ }));
  }
  if (zeigeGraph) {
    gruppe.appendChild(svgElement("text", { x: 1.4, y: -1, class: "knoten-id" }, k.id));
  }
}

// Holt den Grundriss aus plaene/grundriss_....js und macht daraus eine
// SVG-Gruppe an der richtigen Stelle (in Metern). Weil der Grundriss aus
// Vektor-Pfaden besteht, bleibt er beim Zoomen scharf.
// Das Umwandeln dauert etwas, deshalb machen wir es pro Plan nur einmal
// und merken uns das Ergebnis (planSpeicher).
const planSpeicher = {};

function grundrissGruppe(info) {
  if (!window.PLAENE || !PLAENE[info.plan]) {
    console.warn("Grundriss fehlt: plaene/grundriss_" + info.plan + ".js ist nicht geladen.");
    return null;
  }
  if (!planSpeicher[info.plan]) {
    const p = PLAENE[info.plan];
    // Text -> SVG-Elemente (der DOMParser versteht SVG-Text)
    const doc = new DOMParser().parseFromString(
      '<svg xmlns="' + SVG_NS + '">' + p.inhalt + "</svg>", "image/svg+xml");
    const gruppe = svgElement("g", { class: "grundriss" });
    Array.from(doc.documentElement.childNodes).forEach(function (kind) {
      gruppe.appendChild(document.importNode(kind, true));
    });
    // Pixel des Grundrisses -> Meter: verschieben und skalieren
    gruppe.setAttribute("transform", "translate(" + info.planX + " " + info.planY + ") scale(" +
      (info.planBreite / p.breite) + " " + (info.planHoehe / p.hoehe) + ")");
    planSpeicher[info.plan] = gruppe;
  }
  return planSpeicher[info.plan];
}

// Legt eine Gruppe an der Stelle x/y an. Ihr Inhalt wird relativ zu x/y
// gezeichnet und von zoom.js beim Zoomen gegen-skaliert.
function festeGruppe(svg, x, y) {
  const g = svgElement("g", { class: "fest", transform: "translate(" + x + " " + y + ")" });
  g.dataset.x = x;
  g.dataset.y = y;
  svg.appendChild(g);
  return g;
}

// Kürzt lange Namen, damit sie ins Rechteck passen.
function kurzName(name) {
  return name.length > 14 ? name.slice(0, 13) + "…" : name;
}
