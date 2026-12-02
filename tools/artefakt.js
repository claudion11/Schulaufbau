// =====================================================================
// tools/artefakt.js – Die ganze App in EINE HTML-Datei packen
// ---------------------------------------------------------------------
// Starten (im Projektordner):   node tools/artefakt.js [ausgabe.html]
// (ohne Angabe: schulnavi-einzeldatei.html im Projektordner)
//
// Nimmt index.html und schreibt CSS, alle Skripte und das Logo direkt
// hinein. So kann man die App als eine einzige Datei verschicken oder als
// Vorschau hochladen. Für GitHub Pages braucht man das NICHT – dort
// laufen die normalen Dateien.
// =====================================================================

const fs = require("fs");
const path = require("path");
const ordner = path.join(__dirname, "..");
// --ohne-geruest: ohne <!DOCTYPE>, <html>, <head>, <body> (für Claude-Artefakte,
// die das Gerüst selbst drumherum setzen)
const ohneGeruest = process.argv.indexOf("--ohne-geruest") !== -1;
const ausgabe = process.argv.slice(2).filter(function (a) { return a.indexOf("--") !== 0; })[0] ||
  path.join(ordner, "schulnavi-einzeldatei.html");

function lies(datei) { return fs.readFileSync(path.join(ordner, datei), "utf8"); }

let html = lies("index.html");

// Stylesheet einbauen
html = html.replace('<link rel="stylesheet" href="css/style.css">', function () {
  return "<style>\n" + lies("css/style.css") + "\n</style>";
});

// Manifest und Offline gibt es in einer Einzeldatei nicht
html = html.replace(/\s*<!-- Als App[^>]*-->/, "");
html = html.replace(/\s*<link rel="manifest"[^>]*>/, "");
html = html.replace(/\s*<link rel="apple-touch-icon"[^>]*>/, "");

// Logo als data:-Adresse (Favicon und Bild in der Kopfleiste)
const logo = "data:image/svg+xml;base64," + Buffer.from(lies("icons/icon.svg")).toString("base64");
html = html.split('href="icons/icon.svg"').join('href="' + logo + '"');
html = html.split('src="icons/icon.svg"').join('src="' + logo + '"');

// Skripte einbauen ("</script" im Inhalt würde das Skript zu früh beenden)
html = html.replace(/<script src="([^"]+)"><\/script>/g, function (_, datei) {
  return "<script>\n" + lies(datei).replace(/<\/script/gi, "<\\/script") + "\n</script>";
});

if (ohneGeruest) {
  html = html.replace(/<!DOCTYPE html>\s*/i, "")
    .replace(/<html[^>]*>\s*/i, "").replace(/<\/html>\s*$/i, "")
    .replace(/<head>\s*/i, "").replace(/<\/head>\s*/i, "")
    .replace(/<meta charset[^>]*>\s*/i, "").replace(/<meta name="viewport"[^>]*>\s*/i, "")
    .replace(/<body([^>]*)>/i, '<script>document.body.dataset.modus = "besucher";</script>')
    .replace(/<\/body>\s*/i, "");
}

fs.writeFileSync(ausgabe, html);
console.log("Geschrieben: " + ausgabe + " (" + Math.round(html.length / 1024) + " KB)");
