# -*- coding: utf-8 -*-
"""Version C du carnet de notes : papeterie, toile de lin et grandes lettres. python3 build_c.py -> version-c/*.pdf"""
import importlib.util, os
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("notas", f"{HERE}/build.py")
A = importlib.util.module_from_spec(_s)
_s.loader.exec_module(A)
b, art, TX, SIX, N, door = A.b, A.art, A.TX, A.SIX, A.N, A.door
b.OUT = f"{HERE}/version-c"
b.NAMES = {k: v.replace(".pdf", "_version-C.pdf") for k, v in b.NAMES.items()}
INK = dict(ango="#a85d60", soi="#666fa6", valo="#527d5f", fray="#b06450", nor="#8d6b42", lie="#456079")
TX["fr"]["web"] = "<b>Pour t'y retrouver</b> Touche une ligne pour y aller. En bas de chaque page, les six points changent de chapitre. Enregistre ton PDF : tes notes restent sur ton appareil."
TX["es"]["web"] = "<b>Para orientarte</b> Toca una línea para ir. Al pie de cada página, los seis puntos cambian de capítulo. Guarda tu PDF: tus notas se quedan en tu dispositivo."


def linen(path, rgb=(104, 128, 112)):
    """Toile de lin : fils horizontaux et verticaux irréguliers."""
    r, W, H = np.random.default_rng(27), 1184, 1680
    def threads(w, h):
        n = r.normal(0, 1, (h // 4 + 1, w // 70 + 2)).astype("float32")
        im = Image.fromarray(n).resize((w, h // 4 + 1), Image.BICUBIC)
        a = np.repeat(np.asarray(im), 4, axis=0)[:h]
        return a * .6 + np.tile(np.array([-.9, .5, .7, -.3]), h // 4 + 1)[:h, None]
    t = threads(W, H) + threads(H, W).T + r.normal(0, .35, (H, W))
    y, x = np.mgrid[0:H, 0:W]
    light = 5 * (1 - x / W) - 4 * y / H
    a = np.clip(np.array(rgb)[None, None] + (t * 5.5 + light)[..., None], 0, 255).astype("uint8")
    Image.fromarray(a).filter(ImageFilter.GaussianBlur(.6)).save(path, quality=80)


def points(cur):
    return '<div class="pts">' + "".join(f'<a href="#p{door(i)}"><span style="background:{INK[k] if i == cur else "none"};border-color:{INK[k]}"></span></a>' for i, (k, _, _) in enumerate(SIX)) + "</div>"


def pages(v):
    web, t, f = v.startswith("web"), TX[b.lang(v)], b.field
    st = lambda k: (lambda c: f'style="--c:{c["c"]};--m:{c["m"]};--b:{c["b"]};--d:{c["d"]};--f:{INK[k]}"')(art.CASAS[k])
    P = [f'''<section class="pg lin" id="p1"><main><div class="spine"></div><div class="rib"></div><div class="label"><div class="in2">{b.LOGO}
<div class="cb">{t["brand"]}</div><div class="cti">{t["t"]}</div><div class="own"><span>{t["own"]}</span>{f("nom", t["own"], size=11, multi=False)}</div></div></div><div class="by">{t["by"]}</div></main></section>''']
    rows = "".join(f'''<div class="rw" {st(k)}><a href="#p{door(i)}"><b>{n[0]}</b><div><h3>{t["rooms"][i][0]}</h3><p class="h">{n}</p></div><em>{door(i)}</em></a><div class="wr"><span>{t["here"]}</span>{f(f"piece_{i + 1}", f"{n} : {t['here']}", "line", 10, False)}</div></div>''' for i, (k, n, _) in enumerate(SIX))
    P.append(f'''<section class="pg toc" id="p2" {st("ango")}><p class="tk">{t["kind"]}</p><h1>{t["plan"].capitalize()} <i>{t["home"]}</i></h1><main><div class="rws">{rows}</div><div class="nt2">{t["web"] if web else t["prt"]}</div></main></section>''')
    for i, (k, n, _) in enumerate(SIX):
        verb, line, starts = t["rooms"][i]
        P.append(f'''<section class="pg cap" id="p{door(i)}" {st(k)}><main><div class="ltr">{n[0]}</div><p class="nm">{n}</p>
<div class="bot"><h2>{verb}</h2><p class="cs">{line}</p><div class="st3">{"".join(f"<p>{s}</p>" for s in starts)}</div></div></main></section>''')
        for j in range(N):
            p, a = door(i) + 1 + j, f"n{i + 1}_{j + 1}"
            tip = f"{n}, {t['note']} {j + 1}"
            main = f'<div class="sh {"dotted" if j == 2 else ""}">{A.dots() if j == 2 else ""}{f(a, tip, size=11)}</div>'
            if j == 3:
                main += f'<div class="kp"><p>{t["keep"]}</p>{f(a + "_r", tip + " : " + t["keep"], size=11)}</div>'
            P.append(f'''<section class="pg pap" id="p{p}" {st(k)}><div class="top"><b>{n[0]}</b><div class="ttl">{f(a + "_t", tip + " : " + t["title"], "line", 14, False)}<span>{t["title"]}</span></div><div class="dte">{f(a + "_d", tip + " : " + t["date"], "line", 10, False)}<span>{t["date"]}</span></div></div>
<main>{main}</main><footer><a href="#p2">{t["back"]}</a>{points(i)}<span>{p}</span></footer></section>''')
    h = "".join(P)
    return b.fr(h) if b.lang(v) == "fr" else h


b.pages = pages
b.CSS += '''
.lin{background:#688070 url(linen.jpg) center/100% 100%;text-align:center}.lin main{display:block;margin:0}.spine{position:absolute;left:0;top:0;bottom:0;width:13mm;background:linear-gradient(90deg,rgba(30,45,36,.34),rgba(30,45,36,.12) 70%,rgba(30,45,36,.3) 96%,rgba(255,255,255,.12))}
.rib{position:absolute;right:21mm;top:0;width:5mm;height:210mm;background:linear-gradient(90deg,#b56f6c,#cf8c86 45%,#b56f6c)}
.label{position:absolute;left:32mm;right:19mm;top:38mm;height:106mm;background:#fbf5ec;box-shadow:0 0 0 .2mm rgba(60,50,40,.18)}.in2{position:absolute;inset:3mm;border:.25mm solid #b98a7c;display:flex;flex-direction:column;align-items:center;padding:9mm 5mm 7mm;color:#a85d60}.in2 .lg{width:12mm;stroke-width:1.5}
.cb{font-size:5.900pt;font-weight:500;letter-spacing:.2em;text-transform:uppercase;margin-top:4mm;color:#8a5a55;white-space:nowrap}.cti{font:400 29pt/1.08 C;color:#4a3030;margin-top:12mm}.cti i{color:#a85d60;white-space:nowrap}
.lin .own{position:static;margin-top:auto;width:100%;align-items:flex-end}.lin .own span{font-size:6pt;letter-spacing:.12em}.lin .by{bottom:13mm;left:13mm;color:#f4ede0;font-size:10.500pt}
.toc,.pap{background:#fdf9f2}.toc{padding:17mm 15mm 9mm}.tk{font-size:6.800pt;letter-spacing:.22em;text-transform:uppercase;color:#8a5a55}.toc h1{font:400 36pt/1 C;margin-top:3mm}.toc h1 i{font:italic 400 36pt/1 C;display:inline;color:var(--f)}.toc main{margin-top:8mm}
.rws{flex:1;display:flex;flex-direction:column}.rw{flex:1;border-top:.25mm solid #d9c8b8;display:flex;flex-direction:column;justify-content:center;gap:1mm}.rw a{display:flex;align-items:center;gap:5mm;color:inherit}.rw b{font:400 34pt/.8 C;color:var(--f);width:12mm;text-align:center}.rw a>div{flex:1;display:flex;align-items:baseline;gap:3mm}.rw h3{font:400 19pt/1 C;letter-spacing:0;text-transform:none;color:#4a3030}.rw .h{letter-spacing:.14em;text-transform:uppercase;font-size:6.600pt;color:var(--d)}.rw em{font:italic 500 13pt C;font-variant-numeric:lining-nums;color:var(--f)}
.wr{display:flex;align-items:flex-end;gap:2mm;margin-left:17mm;font:italic 500 9.800pt C;color:#6a4a4a}.wr .fld{height:6mm;min-height:0;border-color:var(--m)}.nt2{border-top:.25mm solid #d9c8b8;padding-top:3.500mm;font-size:7.500pt;line-height:1.5;color:#5a3a3a}.nt2 b{color:var(--d);margin-right:1mm}
.cap{background:var(--f);color:#fdf9f2}.cap main{display:block;margin:0}.ltr{position:absolute;left:0;width:148mm;top:-4mm;text-align:center;font:400 430pt/1 C;color:#fff;opacity:.17}
.cap .nm{position:absolute;left:15mm;top:16mm;font-size:8pt;font-weight:500;letter-spacing:.3em;text-transform:uppercase}.bot{position:absolute;left:15mm;right:15mm;bottom:17mm}.cap h2{font:400 47pt/1 C;color:#fff;margin:0}.cap .cs{font-size:14pt;color:#fdf9f2;margin-top:3mm}.st3{border-top:.25mm solid rgba(255,255,255,.6);margin-top:8mm;padding-top:5mm;font:italic 500 12.500pt/1.65 C}
.pap{padding:11mm 15mm 7mm}.top{display:flex;align-items:flex-start;gap:4mm}.top b{font:400 37pt/.72 C;color:var(--f);width:13mm;padding-top:1.500mm}.ttl{flex:1}.dte{width:26mm}.top .fld{height:8mm;border-color:var(--f);border-width:.25mm}.top span{display:block;font-size:6pt;letter-spacing:.16em;text-transform:uppercase;color:var(--d);margin-top:1mm}
.pap main{margin-top:4mm;gap:4mm}.sh{flex:1;position:relative;display:flex}.sh .fld,.kp .fld{flex:1}.kp{height:36mm;border-top:.25mm solid var(--f);border-bottom:.25mm solid var(--f);padding:2.500mm 0 1.500mm;display:flex;flex-direction:column}.kp p{font:italic 500 13pt/1 C;color:var(--f)}
.pap footer{align-items:center;letter-spacing:.06em}.pap footer>*{min-width:18mm}.pap footer>span{text-align:right}.pts{display:flex}.pts a{padding:1.600mm 2mm}.pts span{width:3.600mm;height:3.600mm;border-radius:50%;border:.35mm solid}
.print .lin,.print .toc,.print .pap{background:#fff}.print .spine,.print .rib{display:none}.print .label{left:20mm;right:20mm;top:32mm;height:125mm;background:none;box-shadow:none}.print .lin .by{left:0;color:#5a3a3a}
.print .cap{background:#fff;color:#4a3030}.print .ltr{color:var(--b);opacity:1}.print .cap h2{color:var(--f)}.print .cap .cs{color:#5a3a3a}.print .st3{border-color:var(--m)}.print .cap .nm{color:var(--d)}
'''

if __name__ == "__main__":
    os.makedirs(b.OUT, exist_ok=True)
    for v in b.NAMES:
        if v.startswith("web"):
            os.makedirs(f"{b.TMP}/{v}", exist_ok=True)
            linen(f"{b.TMP}/{v}/linen.jpg")
    m = b.render()
    for v in b.NAMES:
        b.interactive(m[v]["R"], v) if v.startswith("web") else b.printable(v)
    for x in b.NAMES.values():
        print(x, round(os.path.getsize(f"{b.OUT}/{x}") / 1e6, 2), "Mo")
