# -*- coding: utf-8 -*-
"""Kit de pegatinas Casita : planches A4 à découper + PNG transparents. python3 pegatinas.py -> 2027/"""
import glob, json, os, subprocess, tempfile, zipfile
import diario as D
from diario import *
TMP = tempfile.mkdtemp()
A = lambda t_, k: V.Z.D.PAL[k][1]


def todo():
    """{planche: [(nom, dessin)]}"""
    col = [MK[k] for k in KEYS]
    S = [[], [], [], []]
    M_ = [x.split("|")[0] for x in MES]
    for i in range(12):
        c, w = MK[KEYS[i % 6]], min(44, wid(T_(MES[i]), "L", 10.5))
        S[0].append((f"mes-{i + 1:02}-{M_[i]}", t(0, 12, i + 1, 44, "N", c, "middle", f'stroke="{c}" stroke-width="1.8" stroke-linejoin="round"') + big(0, 2.5, MES[i], 10.5, mw=44)))
    S[0] += [(f"techito-{i + 1}", D.Z.fl(D.Z.circ(0, 0, 8), col[i], .7) + D.Z.logo(0, 3.6, 1.3, DP[KEYS[i]], .5)) for i in range(6)]
    for i in range(6):
        S[1].append((f"washi-{i + 1}", washi(0, 0, 58, 8, 0, col[i], ("rayas", "puntos")[i % 2])))
        S[1].append((f"marcador-{i + 1}", marker(0, 0, 50, 7.5, col[i], i, -.5)))
    S[1] += [(f"papel-{i + 1}", torn(0, 0, 50, 34, V.Z.D.PAL[KEYS[i]][1], i)) for i in range(4)] + [(f"foto-{i + 1}", polaroid(0, 0, 40, 46, col[i], 0)) for i in (0, 2, 5)]
    W = ["por hacer|à faire", "importante|important", "cita|rendez-vous", "terapia|thérapie", "cumpleaños|anniversaire", "descanso|repos", "día libre|jour libre", "llamar|appeler", "comprar|acheter", "viaje|voyage", "solo para mí|rien que pour moi", "médico|médecin", "notas|notes", "no olvidar|à ne pas oublier"]
    S[2] += [(f"palabra-{i + 1}", tag(0, 0, a, col[i % 6], i, 4.8, 70)) for i, a in enumerate(W)]
    Q = ["hoy, con calma|aujourd'hui, doucement", "decir que no también es cuidar|dire non, c'est aussi prendre soin", "un hueco en blanco no rompe nada|un jour en blanc n'abîme rien", "ir despacio también es ir|aller lentement, c'est aller", "me hizo bien|ça m'a fait du bien", "lo suelto|je lâche", "esto puede esperar|ça peut attendre", "estoy aprendiendo|j'apprends"]
    for i, a in enumerate(Q):
        w = wid(T_(a), "L", 7.2)
        S[2].append((f"frase-{i + 1}", marker(-2, -4, w + 4, 4.6, col[(i + 1) % 6], i, -.6) + big(0, 0, a, 7.2, a="start")))
    for i in range(6):
        S[3].append((f"casita-{i + 1}", blob(0, 0, 8, col[i], i, .75) + icon(i, 0, 0, 10)))
    for i, k in enumerate(("todo", "done", "move", "free", "date", "note", "feel", "home")):
        S[3] += [(f"signo-{k}-{j + 1}", blob(0, 0, 4, col[(i + 3 * j) % 6], i + j, .75) + SG(k, 0, 0, INK, 1.8)) for j in range(2)]
    S[3] += [(f"dia-{i + 1}", big(0, 0, a, 8.5, DP[KEYS[i % 6]])) for i, a in enumerate(DIA)]
    S[3] += [(f"num-{i}", t(0, 0, i, 9.5, "N", DP[KEYS[i % 6]], ex=f'stroke="{DP[KEYS[i % 6]]}" stroke-width=".3"')) for i in range(1, 32)]
    return S


FILT = '<filter id="b" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="{0}" result="g"/><feComponentTransfer in="g" result="o"><feFuncA type="linear" slope="40" intercept="-1.2"/></feComponentTransfer><feFlood flood-color="#cfc4bc"/><feComposite in2="o" operator="in" result="e"/><feComponentTransfer in="g" result="p"><feFuncA type="linear" slope="40" intercept="-3"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite in2="p" operator="in" result="w"/><feMerge><feMergeNode in="e"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
R = """const{chromium}=require('playwright');(async()=>{const[,,T,...L]=process.argv,b=await chromium.launch();
await Promise.all(L.map(async l=>{const p=await b.newPage({deviceScaleFactor:3.125});await p.goto(`file://${T}/${l}.html`);await p.evaluate(()=>document.fonts.ready);
const z=await p.evaluate(()=>[...document.querySelectorAll('body>svg')].map(s=>{const g=s.querySelector('g.s'),b=g.getBBox(),m=2.6;s.setAttribute('viewBox',[b.x-m,b.y-m,b.width+2*m,b.height+2*m].join(' '));s.style.width=(b.width+2*m)+'mm';s.style.height=(b.height+2*m)+'mm';return[s.id,b.width+2*m,b.height+2*m]}));
for(const[i]of z)await p.locator('#'+i).screenshot({path:`${T}/${l}/${i}.png`,omitBackground:true});require('fs').writeFileSync(`${T}/${l}.json`,JSON.stringify(z))}));await b.close()})()"""
P_ = """const{chromium}=require('playwright');(async()=>{const[,,T,...L]=process.argv,b=await chromium.launch();await Promise.all(L.map(async l=>{const p=await b.newPage();await p.goto(`file://${T}/h_${l}.html`);await p.evaluate(()=>document.fonts.ready);await p.pdf({path:`${T}/${l}.pdf`,preferCSSPageSize:true,printBackground:true})}));await b.close()})()"""

if __name__ == "__main__":
    KIT = {}
    for l in ("es", "fr"):
        D.LG = l
        KIT[l] = todo()
        os.makedirs(f"{TMP}/{l}")
        q = "".join(f'<svg id="{a}"><defs>{FILT.format(.75)}</defs><g class="s" filter="url(#b)">{z}</g></svg>'.replace('id="b"', f'id="b{a}"').replace("#b)", f"#b{a})") for s in KIT[l] for a, z in s)
        open(f"{TMP}/{l}.html", "w").write(f'<!doctype html><meta charset="utf-8"><style>{CSS}body>svg{{display:block;margin:4mm}}</style>{q}')
    open(f"{TMP}/r.js", "w").write(R)
    open(f"{TMP}/p.js", "w").write(P_)
    subprocess.run(["node", f"{TMP}/r.js", TMP, "es", "fr"], check=True)
    from PIL import Image                               # on rogne le vide laissé autour des dessins
    for l in ("es", "fr"):
        z = []
        for i, *_ in json.load(open(f"{TMP}/{l}.json")):
            im = Image.open(f"{TMP}/{l}/{i}.png").convert("RGBA")
            im = im.crop(im.getchannel("A").getbbox())
            im.save(f"{TMP}/{l}/{i}.png", optimize=True)
            z.append((i, *(v * 25.4 / 300 for v in im.size)))
        json.dump(z, open(f"{TMP}/{l}.json", "w"))
    HEAD = ["los doce meses|les douze mois", "cintas, papeles y fotos|rubans, papiers et photos", "palabras|mots", "símbolos, signos y fechas|symboles, signes et dates"]
    for l in ("es", "fr"):
        D.LG, h, sz = l, "", {i: (w, z) for i, w, z in json.load(open(f"{TMP}/{l}.json"))}
        for n, s in enumerate(KIT[l]):
            h += f'<section><svg style="position:absolute;left:0;top:0;width:210mm;height:24mm" viewBox="0 0 210 24">{big(12, 17, HEAD[n], 10, a="start")}{t(198, 17, "Casita", 4.6, c=SOFT, a="end")}</svg>'
            y, rows = 26, []
            names, H = [a for a, _ in s], lambda R: sum(max(sz[a][1] for a in r_) + 2.5 for r_ in R)
            while True:                                 # on répète les motifs tant que la feuille a de la place
                R, r_, xx = [], [], 0
                for a in names:
                    if r_ and xx + sz[a][0] > 188:
                        R, r_, xx = R + [r_], [], 0
                    r_.append(a)
                    xx += sz[a][0] + 2
                R += [r_]
                if rows and y + H(R) > 288:
                    break
                rows, names = R, names + [a for a, _ in s]
            if len(rows) and n in (0, 2, 3):            # puis des rangées entières, pour finir la feuille
                for r_ in list(rows):
                    if y + H(rows + [r_]) < 288:
                        rows.append(r_)
            for row in rows:
                hh, gap = max(sz[a][1] for a in row), 2
                x = 105 - (sum(sz[a][0] for a in row) + gap * (len(row) - 1)) / 2
                for a in row:
                    w, z = sz[a]
                    h += f'<img src="{l}/{a}.png" style="left:{x:.2f}mm;top:{y + (hh - z) / 2:.2f}mm;width:{w:.2f}mm">'
                    x += w + gap
                y += hh + 2.5
            print(l, n + 1, sum(map(len, rows)), "pegatinas, hasta", round(y), "mm")
            assert y < 291, "déborde"
            h += "</section>"
        open(f"{TMP}/h_{l}.html", "w").write(f'<!doctype html><html lang="{l}"><meta charset="utf-8"><style>{CSS}@page{{size:210mm 297mm;margin:0}}section{{position:relative;width:210mm;height:297mm;overflow:hidden;break-after:page}}section:last-child{{break-after:auto}}img{{position:absolute}}</style>{h}')
    subprocess.run(["node", f"{TMP}/p.js", TMP, "es", "fr"], check=True)
    if os.environ.get("KEEP"):
        subprocess.run(["cp", "-r", f"{TMP}/es", os.environ["KEEP"]], check=True)
    from pypdf import PdfWriter
    for l, a in (("es", "Casita_Pegatinas_ES"), ("fr", "Casita_Autocollants_FR")):
        w = PdfWriter(clone_from=f"{TMP}/{l}.pdf")
        assert len(w.pages) == 4
        w.add_metadata({"/Title": a.replace("_", " "), "/Author": "Casita"})
        w.write(f"{HERE}/2027/{a}_{'para-imprimir' if l == 'es' else 'a-imprimer'}.pdf")
        with zipfile.ZipFile(f"{HERE}/2027/{a}_tablet.zip" if l == "es" else f"{HERE}/2027/{a}_tablette.zip", "w") as z:
            for f in sorted(glob.glob(f"{TMP}/{l}/*.png")):
                z.write(f, f"{a}/{os.path.basename(f)}")
