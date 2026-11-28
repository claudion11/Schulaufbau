# =====================================================================
# tools/grundflaeche.py – graue Bodenfläche für einen Grundriss aus Fotos
# ---------------------------------------------------------------------
# Die Pläne von EG, 2. und 3. OG (Architektenplan) haben eine hellgraue
# Bodenfläche. Die Pläne aus den Fluchtplan-Fotos (UG, 1. OG) haben nur
# Wände. Dieses Programm rechnet die Fläche AUS DEN WÄNDEN SELBST aus –
# nichts wird geschätzt oder dazugezeichnet:
#   1. Wände als Bild zeichnen (tools/plan_bild.js, Playwright)
#   2. Wände um R Pixel verdicken: Tür- und Fensterlücken gehen zu
#   3. Von außen auffüllen: alles, was nicht erreicht wird, ist innen
#   4. Um R Pixel wieder schrumpfen (= ursprüngliche Wandlage)
#   5. Fläche als SVG-Pfad (class "plan-hell") vorne in den Plan schreiben
#
# Aufruf (im Projektordner, braucht Python mit Pillow und numpy):
#   python3 tools/grundflaeche.py ug
# Nochmal aufrufen ersetzt die alte Fläche.
# =====================================================================
import os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

FAKTOR = 0.5    # Bild in halber Plangröße (1 Pixel ≈ 5 cm)
R = 24          # schließt Lücken bis ca. 2,4 m (Türen, Fenster, Eingänge)
MARKE_START = "<!--grundflaeche-->"
MARKE_ENDE = "<!--/grundflaeche-->"

def flaeche(bild):
    wand = Image.open(bild).convert("L").point(lambda v: 255 if v < 128 else 0)
    w, h = wand.size
    rand = 3 * R + 4
    g = Image.new("L", (w + 2 * rand, h + 2 * rand), 0)
    g.paste(wand, (rand, rand))
    g = g.filter(ImageFilter.MaxFilter(2 * R + 1))
    ImageDraw.floodfill(g, (0, 0), 128)
    innen = g.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MinFilter(2 * R + 1))
    # Treppenstufen am Rand glätten (weichzeichnen, dann wieder hart)
    innen = innen.filter(ImageFilter.GaussianBlur(3)).point(lambda v: 255 if v >= 128 else 0)
    return np.array(innen.crop((rand, rand, rand + w, rand + h))) > 0

def pfad(maske):
    # Jede Zeile in Streifen zerlegen; gleiche Streifen untereinander
    # werden zu einem Rechteck zusammengefasst (ein Pfad, keine Nähte).
    teile, offen = [], {}
    for y in range(maske.shape[0] + 1):
        zeile = maske[y] if y < maske.shape[0] else np.zeros(maske.shape[1], bool)
        d = np.diff(np.concatenate(([0], zeile.astype(np.int8), [0])))
        laeufe = set(zip(np.where(d == 1)[0], np.where(d == -1)[0]))
        for lauf in list(offen):
            if lauf not in laeufe:
                y0 = offen.pop(lauf)
                teile.append("M%d %dh%dv%dh-%dz" % (lauf[0], y0, lauf[1] - lauf[0], y - y0, lauf[1] - lauf[0]))
        for lauf in laeufe:
            offen.setdefault(lauf, y)
    return "".join(teile)

def main(name):
    datei = os.path.join("plaene", "grundriss_%s.js" % name)
    text = open(datei, encoding="utf8").read()
    text = re.sub(re.escape(MARKE_START) + ".*?" + re.escape(MARKE_ENDE), "", text, flags=re.S)
    with tempfile.TemporaryDirectory() as tmp:
        ohne = os.path.join(tmp, "plan.js")
        open(ohne, "w", encoding="utf8").write(text)
        bild = os.path.join(tmp, "waende.png")
        subprocess.run(["node", "tools/plan_bild.js", ohne, name, bild, str(FAKTOR)], check=True)
        maske = flaeche(bild)
    s = 1 / FAKTOR
    g = MARKE_START + '<g class=\\"plan-hell\\" transform=\\"scale(%g %g)\\"><path d=\\"%s\\"/></g>' % (s, s, pfad(maske)) + MARKE_ENDE
    text = text.replace('inhalt: "', 'inhalt: "' + g, 1)
    open(datei, "w", encoding="utf8").write(text)
    print("%s: Bodenfläche eingetragen (%.0f %% des Bildes)" % (datei, 100 * maske.mean()))

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "ug")
