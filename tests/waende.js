// =====================================================================
// tests/waende.js – Läuft eine Kante durch eine Wand?
// ---------------------------------------------------------------------
// Starten (im Projektordner):   node tests/waende.js [Ordner für Bilder]
// Braucht Playwright (require("playwright")).
//
// So geht es:
//   1. Jeder Grundriss wird im Browser gezeichnet – NUR die Wände
//      (Klasse plan-dunkel), schwarz auf weiß, 20 Pixel pro Meter.
//   2. Jede Kante auf diesem Stockwerk wird alle 5 cm abgetastet. Liegt
//      ein Stück von mehr als WAND_CM auf schwarzen Pixeln, ist das ein
//      Befund ("durch die Wand").
//   3. Optional: Bild pro Stockwerk mit allen Kanten (grün = frei,
//      rot = durch die Wand) zur Sichtkontrolle.
// =====================================================================

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { chromium } = require("playwright");

const WURZEL = path.join(__dirname, "..");
const PX_PRO_M = 20;
const WAND_CM = 20;   // ab so viel Wand am Stück zählt es

// Quadratisches Verdicken / Verdünnen einer 0/1-Maske um r Pixel
function dilatiere(m, W, H, r) { return morph(m, W, H, r, 1); }
function erodiere(m, W, H, r) { return morph(m, W, H, r, 0); }
function morph(m, W, H, r, wert) {
  // erst waagrecht, dann senkrecht (geht, weil das Quadrat trennbar ist)
  const tmp = new Uint8Array(W * H), out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 1 - wert;
    for (let d = -r; d <= r; d++) { const xx = x + d; if (xx >= 0 && xx < W && m[y * W + xx] === wert) { v = wert; break; } }
    tmp[y * W + x] = v;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 1 - wert;
    for (let d = -r; d <= r; d++) { const yy = y + d; if (yy >= 0 && yy < H && tmp[yy * W + x] === wert) { v = wert; break; } }
    out[y * W + x] = v;
  }
  return out;
}

function ladeDaten() {
  const k = { window: {}, console: console };
  k.window = k;
  vm.createContext(k);
  vm.runInContext(fs.readFileSync(path.join(WURZEL, "js/data.js"), "utf8") + ";this.GEBAEUDE=GEBAEUDE", k);
  fs.readdirSync(path.join(WURZEL, "plaene")).forEach(function (f) {
    if (f.endsWith(".js")) vm.runInContext(fs.readFileSync(path.join(WURZEL, "plaene", f), "utf8"), k);
  });
  return { daten: k.GEBAEUDE, plaene: k.PLAENE };
}

// SVG mit nur den Wänden, in Metern (wie plan.js)
function wandSvg(info, plan, extra) {
  const w = info.planBreite * PX_PRO_M, h = info.planHoehe * PX_PRO_M;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' +
    info.planX + " " + info.planY + " " + info.planBreite + " " + info.planHoehe + '">' +
    "<style>svg{--plan-dunkel:#000;--plan-mittel:" + (extra ? "#ccc" : "transparent") + "}.plan-hell{fill:" + (extra ? "#eee" : "none") + "}.plan-mittel{fill:" + (extra ? "#ccc" : "none") + "}.plan-dunkel{fill:#000}</style>" +
    '<rect x="-1000" y="-1000" width="3000" height="3000" fill="#fff"/>' +
    '<g transform="translate(' + info.planX + " " + info.planY + ") scale(" + (info.planBreite / plan.breite) + " " + (info.planHoehe / plan.hoehe) + ')">' +
    plan.inhalt + "</g>" + (extra || "") + "</svg>";
}

// Wie oft wird jede Kante von kürzesten Wegen zwischen zwei Orten benutzt?
// (Kanten, die nie benutzt werden, sind harmlos – aber trotzdem falsch.)
function wegNutzung(daten, K) {
  const nb = {}; daten.knoten.forEach(function (k) { nb[k.id] = []; });
  daten.kanten.forEach(function (k) { nb[k.von].push([k.nach, k.laenge]); nb[k.nach].push([k.von, k.laenge]); });
  const orte = daten.knoten.filter(function (k) { return k.typ !== "flur"; });
  const zaehler = {};
  orte.forEach(function (s) {
    const dist = {}, vor = {}; dist[s.id] = 0;
    const offen = [[0, s.id]];
    while (offen.length) {
      offen.sort(function (a, b) { return a[0] - b[0]; });
      const [d, id] = offen.shift();
      if (d > dist[id]) continue;
      nb[id].forEach(function (n) {
        const nd = d + n[1];
        if (dist[n[0]] === undefined || nd < dist[n[0]] - 1e-9) { dist[n[0]] = nd; vor[n[0]] = id; offen.push([nd, n[0]]); }
      });
    }
    orte.forEach(function (z) {
      let id = z.id;
      while (vor[id] !== undefined && id !== s.id) {
        const p = vor[id];
        zaehler[p + "|" + id] = (zaehler[p + "|" + id] || 0) + 1;
        zaehler[id + "|" + p] = (zaehler[id + "|" + p] || 0) + 1;
        id = p;
      }
    });
  });
  return zaehler;
}

async function main() {
  const bildOrdner = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : null;
  const { daten, plaene } = ladeDaten();
  const K = {}; daten.knoten.forEach(function (k) { K[k.id] = k; });
  const nutzung = wegNutzung(daten, K);
  const browser = await chromium.launch();
  const seite = await browser.newPage();
  const befunde = [];

  for (const info of daten.stockwerke) {
    const plan = plaene[info.plan];
    if (!plan) continue;
    const w = info.planBreite * PX_PRO_M, h = info.planHoehe * PX_PRO_M;
    await seite.setViewportSize({ width: Math.ceil(w), height: Math.ceil(h) });
    await seite.setContent('<body style="margin:0">' + wandSvg(info, plan) + "</body>");
    if (process.argv.includes("--masken")) {
      const ordner = process.argv[process.argv.indexOf("--masken") + 1];
      fs.mkdirSync(ordner, { recursive: true });
      await seite.screenshot({ path: path.join(ordner, "wand_" + info.plan + ".png"), fullPage: true });
    }
    // Pixel holen: SVG in ein Canvas zeichnen
    const maskeText = await seite.evaluate(async function (args) {
      const svgText = new XMLSerializer().serializeToString(document.querySelector("svg"));
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
      await img.decode();
      const c = document.createElement("canvas"); c.width = args.w; c.height = args.h;
      const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, args.w, args.h).data;
      const out = new Array(args.w * args.h);
      for (let i = 0; i < out.length; i++) out[i] = d[i * 4] < 128 ? 1 : 0;
      return out.join("");
    }, { w: Math.ceil(w), h: Math.ceil(h) });
    const W = Math.ceil(w), H = Math.ceil(h);
    let roh = new Uint8Array(W * H);
    for (let i = 0; i < roh.length; i++) roh[i] = maskeText.charCodeAt(i) === 49 ? 1 : 0;
    // Pläne aus Fotos (UG, 1. OG) haben dicke Wände, aber auch Türbögen und
    // Symbole in derselben Farbe -> dünne Striche entfernen ("Öffnen").
    // Architektenpläne (EG, 2./3. OG) haben dünne Wandlinien -> etwas
    // verdicken, damit auch ein schräges Kreuzen sicher auffällt.
    const geoeffnet = dilatiere(erodiere(roh, W, H, 2), W, H, 2);
    let summeRoh = 0, summeOffen = 0;
    for (let i = 0; i < roh.length; i++) { summeRoh += roh[i]; summeOffen += geoeffnet[i]; }
    const duenn = summeOffen < 0.5 * summeRoh;
    const maske = duenn ? dilatiere(roh, W, H, 2) : geoeffnet;
    if (process.argv.includes("--masken")) {
      fs.writeFileSync(path.join(process.argv[process.argv.indexOf("--masken") + 1], "maske_" + info.plan + ".json"),
        JSON.stringify({ W: W, H: H, duenn: duenn, bits: Buffer.from(maske).toString("base64") }));
    }
    // Treppen/Aufzüge: Stufen und Symbole sind keine Wand (1 m um den Knoten)
    const frei = daten.knoten.filter(function (k) { return k.stockwerk === info.nummer && (k.typ === "treppe" || k.typ === "aufzug"); });
    function wand(x, y) {
      const px = Math.floor((x - info.planX) * PX_PRO_M), py = Math.floor((y - info.planY) * PX_PRO_M);
      if (px < 0 || py < 0 || px >= W || py >= H) return false;
      if (!maske[py * W + px]) return false;
      return !frei.some(function (k) { return Math.hypot(k.x - x, k.y - y) < 1.0; });
    }

    const linien = [];
    daten.kanten.forEach(function (kante) {
      const a = K[kante.von], b = K[kante.nach];
      if (a.stockwerk !== info.nummer || b.stockwerk !== info.nummer) return;
      if (kante.stufen) return; // Stufen sind im Plan als Striche gezeichnet
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const schritte = Math.max(1, Math.ceil(len / 0.05));
      let lauf = 0, maxLauf = 0, stelle = null;
      for (let i = 0; i <= schritte; i++) {
        const t = i / schritte, x = a.x + t * (b.x - a.x), y = a.y + t * (b.y - a.y);
        if (wand(x, y)) { lauf++; if (lauf > maxLauf) { maxLauf = lauf; stelle = [x, y]; } } else lauf = 0;
      }
      const cm = maxLauf * 5;
      const schlecht = cm > WAND_CM;
      const n = nutzung[a.id + "|" + b.id] || 0;
      if (schlecht) befunde.push({ stockwerk: info.nummer, von: a.id, nach: b.id, cm: cm, wege: n, x: +stelle[0].toFixed(1), y: +stelle[1].toFixed(1) });
      linien.push('<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + (schlecht ? "#e00" : "#2a2") +
        '" stroke-width="' + (schlecht ? 0.35 : 0.15) + '"/>');
      if (schlecht) linien.push('<circle cx="' + stelle[0] + '" cy="' + stelle[1] + '" r="0.8" fill="none" stroke="#e00" stroke-width="0.15"/>');
    });

    if (bildOrdner) {
      fs.mkdirSync(bildOrdner, { recursive: true });
      const punkte = daten.knoten.filter(function (k) { return k.stockwerk === info.nummer; }).map(function (k) {
        return '<circle cx="' + k.x + '" cy="' + k.y + '" r="' + (k.typ === "flur" ? 0.2 : 0.45) + '" fill="' + (k.typ === "flur" ? "#2a2" : "#06c") + '"/>' +
          (k.typ !== "flur" ? '<text x="' + (k.x + 0.6) + '" y="' + (k.y - 0.4) + '" font-size="1.1" font-family="sans-serif" fill="#036">' + k.id + "</text>" : "");
      }).join("");
      await seite.setContent('<body style="margin:0">' + wandSvg(info, plan, linien.join("") + punkte) + "</body>");
      await seite.screenshot({ path: path.join(bildOrdner, "kanten_" + info.plan + ".png"), fullPage: true });
    }
  }
  await browser.close();

  if (befunde.length === 0) console.log("Keine Kante läuft durch eine Wand ✓");
  else {
    console.log(befunde.length + " Kanten durch eine Wand (> " + WAND_CM + " cm):");
    befunde.forEach(function (b) { console.log("  Stock " + b.stockwerk + ": " + b.von + " – " + b.nach + "  (" + b.cm + " cm bei x=" + b.x + ", y=" + b.y + ", in " + b.wege + " Wegen)"); });
  }
  if (process.argv.includes("--json")) fs.writeFileSync(process.argv[process.argv.indexOf("--json") + 1], JSON.stringify(befunde, null, 1));
  process.exitCode = befunde.length ? 1 : 0;
}

main();
