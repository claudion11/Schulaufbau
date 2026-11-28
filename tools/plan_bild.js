// =====================================================================
// tools/plan_bild.js – Wände eines Grundrisses als Schwarz-Weiß-Bild
// Aufruf: node tools/plan_bild.js plaene/grundriss_ug.js ug bild.png 0.25
// Wird von tools/grundflaeche.py benutzt.
// =====================================================================
const { chromium } = require("playwright"); const fs = require("fs");
(async () => {
  const [datei, name, out, faktor] = process.argv.slice(2);
  global.window = {}; const P = new Function("window", fs.readFileSync(datei, "utf8") + "; return PLAENE;")(global.window)[name];
  const f = Number(faktor), w = Math.round(P.breite * f), h = Math.round(P.hoehe * f);
  const html = '<html><body style="margin:0;background:#fff"><svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + P.breite + ' ' + P.hoehe + '" shape-rendering="crispEdges"><style>.plan-dunkel{fill:#000}.plan-hell,.plan-mittel{fill:none}</style>' + P.inhalt + '</svg></body></html>';
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.setContent(html); await p.screenshot({ path: out }); await b.close(); console.log(w, h);
})();
