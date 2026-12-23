# -*- coding: utf-8 -*-
"""Feuilles volantes A4 sans texte : lignes 8 mm, carreaux 5 mm, points 5 mm, dans les six couleurs.
python3 hojas.py -> hojas/*.pdf"""
import importlib.util, os, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("agenda", f"{HERE}/build_d.py")
D = importlib.util.module_from_spec(_s)
_s.loader.exec_module(D)
_s = importlib.util.spec_from_file_location("maison", f"{HERE}/build_b.py")
B = importlib.util.module_from_spec(_s)
_s.loader.exec_module(B)
NAMES = [n for _, n, _ in D.SIX]
KEYS = [k for k, _, _ in D.SIX]
X0, Y0, W, H = 15, 37, 180, 230              # zone d'écriture, multiples de 5 mm


def bar(x, y, L, t, vert=False):
    """Trait en forme pleine à bouts ronds : les lecteurs PDF arrondissent l'épaisseur des traits simples, et certaines lignes paraissent plus fortes."""
    r_ = t / 2
    if vert:
        return f"M{x - r_:.4f} {y}V{y + L}A{r_} {r_} 0 0 0 {x + r_:.4f} {y + L}V{y}A{r_} {r_} 0 0 0 {x - r_:.4f} {y}Z"
    return f"M{x} {y - r_:.4f}H{x + L}A{r_} {r_} 0 0 1 {x + L} {y + r_:.4f}H{x}A{r_} {r_} 0 0 1 {x} {y - r_:.4f}Z"


def icon(i, cx, cy, d, w=2):
    c = D.PAL[KEYS[i]][0]
    return (f'<svg x="{cx - d / 2}" y="{cy - d / 2}" width="{d}" height="{d}" viewBox="{D.VB[i]}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">'
            + D.ICO[i].replace('class="k"', f'fill="{c}" stroke="none"') + "</svg>")


def ruled(i, style):
    """Zone d'écriture : cadre arrondi et lignes, carreaux ou points."""
    c, _, m, _ = D.PAL[KEYS[i]]
    s = f'<rect x="{X0}" y="{Y0}" width="{W}" height="{H}" rx="5" fill="#fff"/><g clip-path="url(#c)" fill="none" stroke="{m}">'
    if style == "rayas":
        s += "".join(f'<path fill="{m}" stroke="none" d="{bar(X0 + 6, Y0 + 13 + 8 * j, W - 12, .36)}"/>' for j in range(27))
    elif style == "cuadritos":
        s += "".join(f'<path fill="{m}" stroke="none" d="{bar(X0 + 5 * j, Y0, H, .26, True)}"/>' for j in range(1, W // 5))
        s += "".join(f'<path fill="{m}" stroke="none" d="{bar(X0, Y0 + 5 * j, W, .26)}"/>' for j in range(1, H // 5))
    else:
        s += f'<path stroke="{c}" stroke-opacity=".6" stroke-width=".6" stroke-linecap="round" stroke-dasharray="0 5" d="{"".join(f"M{X0 + 5} {Y0 + 5 * j}H{X0 + W - 4.9}" for j in range(1, H // 5))}"/>'
    return s + f'</g><rect x="{X0}" y="{Y0}" width="{W}" height="{H}" rx="5" fill="none" stroke="{m}" stroke-width=".4"/>'


def iconos(i):
    """Icône du site en haut, les six icônes en bas."""
    c, bg, m, _ = D.PAL[KEYS[i]]
    s = f'<circle cx="105" cy="20" r="11" fill="{bg}"/><circle cx="105" cy="20" r="9.900" fill="none" stroke="{c}" stroke-width=".22" stroke-dasharray="0 .888" stroke-linecap="round"/>{icon(i, 105, 20, 13, 1.7)}'
    s += f'<path d="M{X0 + 4} 20H89M121 20H{X0 + W - 4}" stroke="{m}" stroke-width=".35" stroke-linecap="round"/>'
    for j in range(6):
        x = 105 + (j - 2.5) * 14
        if j == i:
            s += f'<circle cx="{x}" cy="281" r="5.200" fill="{D.PAL[KEYS[j]][1]}"/>'
        s += f'<g opacity="{1 if j == i else .55}">{icon(j, x, 281, 6.2, 2)}</g>'
    return s


def nombres(i):
    """Nom de la casita en grand sur un bandeau, les six noms en bas."""
    c, bg, m, d = D.PAL[KEYS[i]]
    s = f'<path d="M0 0H210V{Y0 + 24}H0Z" fill="{bg}"/><text x="{X0 + 1}" y="27" font-family="C" font-size="21" fill="{d}">{NAMES[i]}</text>'
    s += f'<text x="{X0 + W - 1}" y="26.500" text-anchor="end" font-family="S" font-size="9.500" fill="{c}">casita</text>'
    for j in range(6):
        x, p = 105 + (j - 2.5) * 27, D.PAL[KEYS[j]]
        if j == i:
            s += f'<rect x="{x - 11.5}" y="276.500" width="23" height="9" rx="4.500" fill="{p[1]}"/>'
        s += f'<text x="{x}" y="282.700" text-anchor="middle" font-family="C" font-size="5.400" fill="{p[3] if j == i else p[0]}">{NAMES[j]}</text>'
    return s


def cuartos(i):
    """L'objet de la pièce posé sur la feuille, la petite maison en bas."""
    c, bg, m, d = D.PAL[KEYS[i]]
    s = f'<ellipse cx="105" cy="22" rx="27" ry="15" fill="{bg}"/><g style="--f:{c}">{B.furn(i, 36, 27, 87, Y0 - 25.3, d)}</g>'
    s += '<path d="M97 275.500L105 270.500L113 275.500" fill="none" stroke="%s" stroke-width=".5" stroke-linecap="round" stroke-linejoin="round"/>' % d
    for j in range(6):
        p = D.PAL[KEYS[j]]
        s += f'<rect x="{98.6 + 6.6 * (j % 2)}" y="{276.4 + 4 * (j // 2)}" width="6.200" height="3.600" rx=".5" fill="{p[0] if j == i else p[1]}" stroke="{p[0]}" stroke-width=".2"/>'
    return s


def sheet(i, style, paper, look=iconos):
    return (f'<svg class="p" viewBox="0 0 210 297"><defs><clipPath id="c"><rect x="{X0}" y="{Y0}" width="{W}" height="{H}" rx="5"/></clipPath></defs>'
            f'<rect width="210" height="297" fill="{"#fdf7f4" if paper else "#fff"}"/>{look(i)}{ruled(i, style)}</svg>')


if __name__ == "__main__":
    os.makedirs(f"{HERE}/hojas", exist_ok=True)
    T = tempfile.mkdtemp()
    css = "@page{size:210mm 297mm;margin:0}body{margin:0;-webkit-print-color-adjust:exact}.p{display:block;width:210mm;height:297mm;break-after:page}.p:last-child{break-after:auto}.fu{fill:none;stroke:var(--k);stroke-width:.8;stroke-linecap:round;stroke-linejoin:round;overflow:visible}.fu .f{fill:var(--f);fill-opacity:.38}"
    F = os.path.abspath(f"{HERE}/../cadeau/src/fonts")
    css += f"@font-face{{font-family:C;src:url(file://{F}/cormorant-garamond-latin-500-normal.woff2)}}@font-face{{font-family:S;src:url(file://{F}/dancing-script-latin-600-normal.woff2)}}"
    jobs = []
    for paper, name in ((True, "tablet"), (False, "imprimir")):
        for st in ("rayas", "cuadritos", "puntos"):
            jobs.append((f"Casita_hojas_{st}_{name}.pdf", [(i, st) for i in range(6)], paper, iconos))
        for look in (nombres, cuartos):
            jobs.append((f"Casita_hojas-{look.__name__}_{name}.pdf", [(i, st) for st in ("rayas", "cuadritos", "puntos") for i in range(6)], paper, look))
    js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();for(const f of process.argv.slice(3)){await p.goto('file://'+process.argv[2]+'/'+f+'.html');await p.evaluate(()=>document.fonts.ready);await p.pdf({path:process.argv[2]+'/'+f,preferCSSPageSize:true,printBackground:true})}await b.close()})()"
    open(f"{T}/r.js", "w").write(js)
    for f, L, paper, look in jobs:
        open(f"{T}/{f}.html", "w").write(f'<!doctype html><meta charset="utf-8"><style>{css}</style>' + "".join(sheet(i, s, paper, look) for i, s in L))
    subprocess.run(["node", f"{T}/r.js", T, *[j[0] for j in jobs]], check=True)
    from pypdf import PdfWriter
    for f, *_ in jobs:
        w = PdfWriter(clone_from=f"{T}/{f}")
        w.add_metadata({"/Title": f[:-4].replace("_", " "), "/Author": "Casita", "/Producer": "Casita", "/Creator": "Casita"})
        w.write(f"{HERE}/hojas/{f}")
        print(f, len(w.pages), os.path.getsize(f"{HERE}/hojas/{f}") // 1024, "Ko")
