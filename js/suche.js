// =====================================================================
// suche.js – Eingabefeld mit Autovervollständigung
// ---------------------------------------------------------------------
// Beim Tippen erscheint unter dem Feld eine Liste passender Orte.
// Gesucht wird in Raumnummer UND Name ("21" findet 215, 216 …; "kunst"
// findet die Kunstsäle), Tippfehler sind erlaubt. Flurpunkte werden nicht angeboten.
// Im Ziel-Feld gibt es zusätzlich die Kategorien, z. B. "Nächstes WC".
// Bedienung: antippen/anklicken, oder Pfeiltasten + Enter, Esc schließt.
// =====================================================================

// ---------------------------------------------------------------------
// Suche, die auch Tippfehler verzeiht
// ---------------------------------------------------------------------
// 1. Text vereinfachen: klein, ä → ae, ß → ss, Satzzeichen weg.
//    "Raum 215", "R215", "r 215" → "215";  "U 29" → "u29";  "3o5" → "305".
// 2. Treffer, wenn der Text irgendwo vorkommt (Nummer, Name, Suchwörter).
//    Mehrere Wörter ("kunst saal") müssen alle vorkommen.
// 3. Nichts gefunden? Dann dürfen Wörter ab 4 Buchstaben ein bis zwei
//    Tippfehler haben ("mesna" → Mensa, "fysik" → Physik).
// Weitere Wörter, die man suchen kann, ohne dass sie im Namen stehen:

const SYNONYME = [
  { name: /aufzug/, woerter: "lift fahrstuhl" },
  { name: /treppe/, woerter: "treppenhaus stiege" },
  { name: /eingang/, woerter: "ausgang tuer" },
  { name: /^wc|toilette/, woerter: "toilette klo" },
  { name: /schulleitung/, woerter: "direktor direktorin rektor chef" },
  { name: /sekretariat/, woerter: "buero anmeldung" },
  { name: /mensa|speisesaal/, woerter: "kantine essen mittagessen cafeteria" },
  { name: /bibliothek|buecherei/, woerter: "bibliothek buecherei bib" },
  { name: /erste hilfe/, woerter: "sani sanitaeter krank verletzt arzt" },
  { name: /edv/, woerter: "computer informatik pc" },
  { name: /kunst fachlehrsaal/, woerter: "kunstsaal kunstraum" },
  { name: /physik fachlehrsaal/, woerter: "physiksaal physikraum" },
  { name: /musiksaal/, woerter: "musikraum" },
  { name: /klassenzimmer/, woerter: "klasse klassenraum" },
  { name: /lehrerzimmer/, woerter: "lehrer" },
  { name: /schulpsycholog/, woerter: "psychologe psychologin" },
  { name: /pausenhof/, woerter: "hof draussen" }
];

// Lehrkräfte (aus data.js, LEHRKRAEFTE) als zusätzliche Suchtreffer:
// "Huber" oder "029" → Eintrag "Huber, Johannes – Raum 029", der zum Raum führt.
const STOCK_NAMEN = { 0: "EG", 1: "1. OG", 2: "2. OG", 3: "3. OG" };
let lehrerCache = null;
function lehrerKnoten(daten) {
  if (lehrerCache) return lehrerCache;
  lehrerCache = [];
  if (typeof LEHRKRAEFTE === "undefined") return lehrerCache;
  LEHRKRAEFTE.forEach(function (e) {
    const name = e[0], raum = e[1];
    if (raum === "abwesend") {
      lehrerCache.push({ typ: "lehrer", abwesend: true, name: name + " – heute abwesend", stockwerk: 0 });
      return;
    }
    let zielId = raum, text = name + " – Raum " + raum;
    if (raum === "AULA") { zielId = "007"; text = name + " – Aula / Mensa"; }
    else if (/E$/.test(raum) && !findeKnotenOderNull(daten, raum)) {
      zielId = "MINT_TW";
      text = name + " – Raum " + raum + " (MINT-Gebäude, " + (STOCK_NAMEN[raum.charAt(0)] || "") + ")";
    }
    else if (raum === "U10.2") zielId = "U10";
    const ziel = findeKnotenOderNull(daten, zielId);
    if (!ziel) return; // Raum (noch) nicht im Plan
    lehrerCache.push({ id: ziel.id, typ: "lehrer", name: text,
      stockwerk: zielId === "MINT_TW" ? Number(raum.charAt(0)) : ziel.stockwerk,
      gesperrt: false, suchwoerter: raum + " " + ziel.id });
  });
  return lehrerCache;
}
function findeKnotenOderNull(daten, id) {
  return daten.knoten.find(function (k) { return k.id === id; }) || null;
}

// Text vereinfachen (siehe oben, Schritt 1)
function vereinfache(text) {
  return String(text).toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

// Suchtext vorbereiten: "Raum 215" → "215", "U 29" → "u29", "3o5" → "305"
function bereiteSuchtextVor(text) {
  let t = vereinfache(text);
  t = t.replace(/^(raum|zimmer|nr|nummer)\s*/, "");
  t = t.replace(/^r\s*(?=\d)/, "");                       // r215 → 215
  t = t.replace(/^([a-z])\s+(\d)/, "$1$2");               // u 29 → u29
  t = t.replace(/^(\d+)\s+(\d+)$/, "$1$2");               // 2 15 → 215
  if (/\d/.test(t) && /^[\do]+$/.test(t)) t = t.replace(/o/g, "0"); // 3o5 → 305
  return t;
}

// Alle Wörter, unter denen ein Knoten gefunden wird (vereinfacht)
function suchText(k) {
  const name = vereinfache(k.name);
  let text = vereinfache(k.id || "") + " " + name + " " + vereinfache(k.suchwoerter || "");
  SYNONYME.forEach(function (s) { if (s.name.test(name)) text += " " + s.woerter; });
  return text;
}

// Wie viele Tippfehler liegen zwischen a und b? (Buchstabe falsch, fehlt,
// zu viel oder zwei vertauscht zählen je 1 – "Damerau-Levenshtein")
function tippfehler(a, b) {
  const d = [];
  for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (let j = 0; j <= b.length; j++) { d[0][j] = j; }
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const kosten = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + kosten);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

// Für den Tippfehler-Vergleich: wie gesprochen schreiben, damit "fysik"
// zu "physik" und "teater" zu "theater" passt (ph → f, th → t, ck → k …,
// doppelte Buchstaben einfach).
function wieGesprochen(text) {
  return text.replace(/ph/g, "f").replace(/th/g, "t").replace(/ck/g, "k")
    .replace(/tz/g, "z").replace(/ie/g, "i").replace(/([a-z])\1/g, "$1");
}

// Kleinste Zahl Tippfehler zwischen dem Suchwort und dem ANFANG eines
// Worts im Suchtext ("physi" passt zum Anfang von "physik").
function besterTippfehler(wort, text) {
  let best = Infinity;
  wort = wieGesprochen(wort);
  wieGesprochen(text).split(" ").forEach(function (w) {
    for (let l = wort.length - 1; l <= wort.length + 1; l++) {
      if (l < 1 || l > w.length) continue;
      best = Math.min(best, tippfehler(wort, w.slice(0, l)));
    }
  });
  return best;
}

// Gibt bis zu 8 Knoten zurück, die zum Suchtext passen.
// Kategorien ("Nächstes WC") kommen zuerst, dann genaue Raumnummern, dann
// Treffer, die mit dem Suchtext ANFANGEN, dann der Rest.
function sucheKnoten(daten, text, mitKategorien) {
  const t = bereiteSuchtextVor(text);
  if (t === "") return [];
  const kompakt = t.replace(/ /g, "");
  const woerter = t.split(" ");

  const kandidaten = (mitKategorien ? kategorieKnoten(daten) : []).concat(daten.knoten, lehrerKnoten(daten))
    .filter(function (k) { return k.typ !== "flur"; })
    .map(function (k) { return { k: k, text: suchText(k), id: k.typ === "lehrer" ? "" : vereinfache(k.id).replace(/ /g, "") }; });

  function passtGenau(c) {
    if (c.text.replace(/ /g, "").indexOf(kompakt) !== -1) return true;
    return woerter.every(function (w) { return c.text.indexOf(w) !== -1; });
  }
  function punkte(c) {
    if (c.k.typ === "kategorie") return 3;
    if (c.id === kompakt) return 2;
    const anfang = (" " + c.text).indexOf(" " + woerter[0]) !== -1;
    return anfang ? 1 : 0;
  }

  let treffer = kandidaten.filter(passtGenau);
  treffer.sort(function (a, b) { return punkte(b) - punkte(a); });

  // Nichts gefunden → Tippfehler erlauben
  if (treffer.length === 0) {
    const lange = woerter.filter(function (w) { return w.length >= 4 && !/\d/.test(w); });
    if (lange.length === 0) return [];
    treffer = kandidaten.map(function (c) {
      let summe = 0;
      const ok = lange.every(function (w) {
        const f = besterTippfehler(w, c.text);
        summe += f;
        return f <= (w.length >= 5 ? 2 : 1);
      });
      c.fehler = ok ? summe : Infinity;
      return c;
    }).filter(function (c) { return c.fehler !== Infinity; });
    treffer.sort(function (a, b) { return a.fehler - b.fehler; });
    // nur die besten behalten (sonst kommen bei 2 Fehlern zu viele Zufallstreffer)
    if (treffer.length > 0) {
      const beste = treffer[0].fehler;
      treffer = treffer.filter(function (c) { return c.fehler === beste; });
    }
  }
  return treffer.slice(0, 8).map(function (c) { return c.k; });
}

// Findet zu einem Eingabefeld die Knoten-id, oder null.
//   1. Wurde etwas aus der Liste gewählt? Dann steht die id in input.dataset.id
//   2. Sonst: genauer Treffer bei id, Name oder Anzeigename
//   3. Sonst: wenn die Suche genau EINEN Treffer hat, nimm den
function idAusEingabe(daten, input, mitKategorien) {
  if (input.dataset.id) return input.dataset.id;

  const t = input.value.trim().toLowerCase();
  const kompakt = bereiteSuchtextVor(input.value).replace(/ /g, "");
  const kandidaten = (mitKategorien ? kategorieKnoten(daten) : []).concat(daten.knoten);
  // Raumnummer (auch "R215", "Raum 215") geht immer vor
  const nummer = kandidaten.find(function (k) {
    return k.id.toLowerCase() === t ||
      (k.typ !== "flur" && kompakt !== "" && vereinfache(k.id).replace(/ /g, "") === kompakt);
  });
  if (nummer) return nummer.id;
  // Name nur, wenn es ihn genau EINMAL gibt ("Klassenzimmer" gibt es oft)
  const genau = kandidaten.filter(function (k) {
    return k.typ !== "flur" && (k.name.toLowerCase() === t || anzeigeName(k).toLowerCase() === t);
  });
  if (genau.length === 1) return genau[0].id;

  const treffer = sucheKnoten(daten, input.value, mitKategorien);
  return treffer.length === 1 ? treffer[0].id : null;
}

// Trägt einen Knoten in ein Eingabefeld ein.
function setzeEingabe(input, knoten) {
  input.value = anzeigeName(knoten);
  input.dataset.id = knoten.id;
}

// Macht aus einem <input> und einer leeren <ul> eine Suche mit Vorschlägen.
// mitKategorien = true: auch "Nächstes WC" usw. vorschlagen (nur beim Ziel).
// beiWahl (optional): Funktion, die nach dem Auswählen aufgerufen wird.
function richteSucheEin(daten, input, liste, mitKategorien, beiWahl) {
  let treffer = [];
  let markiert = -1; // welcher Vorschlag mit den Pfeiltasten gewählt ist

  function schliesse() {
    liste.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }

  function waehle(knoten) {
    if (knoten.abwesend) return; // Lehrkraft heute nicht da
    if (knoten.typ === "lehrer") { // zum Raum der Lehrkraft
      const raum = daten.knoten.find(function (k) { return k.id === knoten.id; });
      setzeEingabe(input, raum);
      input.value = knoten.name;
      schliesse();
      if (beiWahl) beiWahl(raum);
      return;
    }
    setzeEingabe(input, knoten);
    schliesse();
    if (beiWahl) beiWahl(knoten);
  }

  // Liste neu aufbauen
  function zeige() {
    liste.innerHTML = "";
    if (treffer.length === 0) {
      if (input.value.trim() === "") { schliesse(); return; }
      // Nichts gefunden: das ehrlich sagen, statt die Liste still zu schließen
      const leer = document.createElement("li");
      leer.className = "leer";
      leer.setAttribute("role", "option");
      leer.setAttribute("aria-disabled", "true");
      leer.textContent = "Nichts gefunden – versuch die Raumnummer, z. B. „215“";
      liste.appendChild(leer);
      liste.hidden = false;
      input.setAttribute("aria-expanded", "true");
      return;
    }
    treffer.forEach(function (k, i) {
      const li = document.createElement("li");
      li.id = liste.id + "-" + i;
      li.setAttribute("role", "option");
      if (i === markiert) {
        li.className = "markiert";
        input.setAttribute("aria-activedescendant", li.id);
      }
      li.textContent = anzeigeName(k);

      const stock = document.createElement("span");
      stock.className = "vorschlag-stock";
      stock.textContent = k.typ === "kategorie" ? "automatisch" : k.abwesend ? "" :
        findeStockwerk(daten, k.stockwerk).kurz + (k.gesperrt ? " · kein Zutritt" : "");
      li.appendChild(stock);

      // Maus: mousedown verhindern, damit das Feld den Fokus behält,
      // dann beim Klick auswählen.
      li.addEventListener("mousedown", function (e) { e.preventDefault(); });
      li.addEventListener("click", function () { waehle(k); });

      // Finger (Handy): direkt beim Loslassen auswählen. preventDefault
      // verhindert den "Geister-Klick", der sonst danach auf dem Element
      // UNTER der (dann geschlossenen) Liste landen würde.
      // Wurde der Finger bewegt (Wischen), wählen wir nichts aus.
      let gewischt = false;
      li.addEventListener("touchstart", function () { gewischt = false; }, { passive: true });
      li.addEventListener("touchmove", function () { gewischt = true; }, { passive: true });
      li.addEventListener("touchend", function (e) {
        if (gewischt) return;
        e.preventDefault();
        waehle(k);
      });
      liste.appendChild(li);
    });
    liste.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  // Bei jedem Tastendruck neu suchen
  input.addEventListener("input", function () {
    delete input.dataset.id; // Text wurde geändert → alte Auswahl gilt nicht mehr
    treffer = sucheKnoten(daten, input.value, mitKategorien);
    markiert = treffer.length > 0 ? 0 : -1;
    zeige();
  });

  // Beim Antippen alles markieren, damit man gleich neu tippen kann
  input.addEventListener("focus", function () { input.select(); });

  input.addEventListener("keydown", function (e) {
    if (liste.hidden) return;
    if (treffer.length === 0) { if (e.key === "Escape") schliesse(); return; }
    if (e.key === "ArrowDown") {
      markiert = (markiert + 1) % treffer.length;
      zeige();
      e.preventDefault();
    } else if (e.key === "ArrowUp") {
      markiert = (markiert - 1 + treffer.length) % treffer.length;
      zeige();
      e.preventDefault();
    } else if (e.key === "Enter" && markiert >= 0) {
      waehle(treffer[markiert]);
      e.preventDefault(); // Formular noch NICHT abschicken
    } else if (e.key === "Escape") {
      schliesse();
    }
  });

  // Beim Verlassen des Felds schließen – mit kurzer Verzögerung, damit ein
  // Antippen der Liste auf jedem Gerät noch ankommt.
  input.addEventListener("blur", function () {
    setTimeout(function () {
      if (document.activeElement !== input) schliesse();
    }, 200);
  });
}
