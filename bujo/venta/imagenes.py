# -*- coding: utf-8 -*-
"""Images de vente (Gumroad) à partir des vraies pages. python3 venta/imagenes.py DOSSIER_PNG_STICKERS"""
import os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ".")
import diario as D
PNG, T = os.path.abspath(sys.argv[1]), tempfile.mkdtemp()
PDF = dict(es="2027/Casita_Bullet-journal-2027_ES_interactivo.pdf", fr="2027/Casita_Bullet-journal-2027_FR_interactif.pdf")
STK = dict(es="2027/Casita_Pegatinas_ES_para-imprimir.pdf", fr="2027/Casita_Autocollants_FR_a-imprimer.pdf")
W = 60                                                    # une semaine d'avril
PAGES = sorted({1, 8, 9, 10, 16, 17, 24, 38, W, W + 1, D.HOUSE, D.HOUSE + 2, *D.START})


def rast(a):
    pdf, n, out, r = a
    subprocess.run(["pdftoppm", "-r", str(r), "-f", str(n), "-l", str(n), "-singlefile", "-png", pdf, out], check=True)


with ThreadPoolExecutor(4) as ex:
    list(ex.map(rast, [(PDF[l], n, f"{T}/{l}{n}", 150) for l in PDF for n in PAGES] + [(STK[l], n, f"{T}/s{l}{n}", 90) for l in STK for n in range(1, 5)]))

K = [D.MK[k] for k in D.KEYS]
HAND = dict(es=["clase de cerámica 18 h", "¡por fin terminé el informe!", "sopa y a dormir", "terapia, 10 h", "llorar un poco. bien.", "comprar pan y flores", "llamar a mi hermana", "hoy me escuché", "antes de decir sí"],
            fr=["cours de céramique 18 h", "enfin fini le rapport !", "soupe et au lit", "thérapie, 10 h", "pleurer un peu. bien.", "acheter du pain, des fleurs", "appeler ma sœur", "j'ai pris le temps", "avant de dire oui"])


def mm(l, w):
    """largeur de page en px -> div en millimètres mis à l'échelle"""
    return w / (148 * 96 / 25.4)


def page(l, n, x, y, w, r=0, extra=""):
    k = mm(l, w)
    return f'<div class=p style="left:{x}px;top:{y}px;transform:rotate({r}deg);width:{w}px;height:{w * 210 / 148}px"><div class=in style="transform:scale({k})"><img class=f src="{T}/{l}{n}.png">{extra}</div></div>'


def deco(l):
    st = lambda n, x, y, w, r=0: f'<img src="{PNG}/{l}/{n}.png" style="left:{x}mm;top:{y}mm;width:{w}mm;transform:rotate({r}deg)">'
    h = lambda x, y, s, c="#3f4f78", z=4.6, r=-1: f'<text x="{x}" y="{y}" font-family="H" font-size="{z}" fill="{c}" transform="rotate({r} {x} {y})">{s}</text>'
    a = HAND[l]
    bars = "".join(D.marker(24.6 + 5.8 * j, 170 - 5 * (v - 2), 4.4, 5 * (v - 2) - .4, K[j % 6], j, 0, .8) for j, v in enumerate((7, 8, 6, 7.5, 8, 9, 8)))
    tx = "".join(h(80, y, s) for y, s in zip((40, 48, 56, 98, 106, 156, 164), a))
    s2 = h(99, 124, a[7], "#2f5f45", 4.7, 4) + h(99, 132, a[8], "#2f5f45", 4.7, 4)
    sv = lambda q: f'<svg viewBox="0 0 148 210">{q}</svg>'
    return sv(bars + tx) + st("casita-1", 60, 14, 13, 8) + st("signo-feel-1", 126, 36, 9, -8) + st("palabra-4", 110, 88, 22, 3) + st("papel-3", 94, 109, 42, 4) + st("washi-4", 103, 107, 24, -3) + st("mes-04-abril", 108, 164, 22, 3) + st("frase-5", 76, 178, 30, -3) + sv(s2)


def stick(l, n, x, y, w, r=0):
    return f'<img class=s src="{PNG}/{l}/{n}.png" style="left:{x}px;top:{y}px;width:{w}px;transform:rotate({r}deg)">'


def tit(s, x, y, z, c, w=0, al="left"):
    """titre manuscrit sur trait de feutre"""
    f = z * 1.0
    ww = D.wid(s, "L", 1) * f
    x0 = x if al == "left" else x - ww / 2
    return f'<svg class=o viewBox="0 0 1280 720">{D.marker(x0 - z * .25, y - z * .32, ww + z * .5, z * .36, c, len(s), -1.2, .7)}<g>{D.big(x0, y, s, f, a="start")}</g></svg>'


tx = lambda s, x, y, w, z=27, c="#5d524d", al="left": f'<div class=t style="left:{x}px;top:{y}px;width:{w}px;font-size:{z}px;color:{c};text-align:{al}">{s}</div>'
LOGO = lambda x, y, k: f'<svg class=o viewBox="0 0 1280 720">{D.Z.logo(x, y, k, D.DP["ango"], 1.6)}</svg>'


def slides(l):
    q = lambda a, b: a if l == "es" else b
    D.LG = l
    n = len([f for f in os.listdir(f"{PNG}/{l}") if f.endswith(".png")])
    A = [tit("bullet", 80, 235, 118, K[0]) + tit("journal", 80, 375, 118, K[0]).replace(D.marker(80 - 118 * .25, 375 - 118 * .32, D.wid("journal", "L", 1) * 118 + 59, 118 * .36, K[0], 7, -1.2, .7), "")
         + tx("2027", 168, 408, 300, 60, D.DP["ango"]) + LOGO(325, 462, 5)
         + tx(q("un lugar para escucharte,<br>a tu manera", "un lieu pour t'écouter,<br>à ta façon"), 82, 520, 460, 34) + tx(q("200 páginas con fechas · pegatinas incluidas", "200 pages datées · autocollants inclus"), 82, 630, 520, 25, "#8b7d76")
         + page(l, D.START[1], 935, 150, 300, 7) + page(l, D.START[2], 545, 175, 290, -7) + page(l, 1, 720, 62, 400, 0)]
    c = tit(q("doce meses, doce portadas", "douze mois, douze couvertures"), 640, 92, 58, K[1], al="c")
    for i, s in enumerate(D.START):
        c += page(l, s, 72 + 193 * (i % 6), 136 + 288 * (i // 6), 172)
    A.append(c)
    A.append(tit(q("cada mes, a tu ritmo", "chaque mois, à ton rythme"), 640, 92, 58, K[2], al="c")
             + "".join(page(l, p, 60 + 298 * i, 140, 266, r) for i, (p, r) in enumerate(((8, -1.2), (24, .8), (9, -.6), (10, 1.2))))
             + "".join(tx(s, 50 + 298 * i, 545, 286, 27, al="center") for i, s in enumerate(q(("prioridades<br>y lo que me cuida", "el mes<br>de un vistazo", "una ventana para<br>colorear cada noche", "seis pequeños gestos<br>para seguir"), ("priorités et<br>ce qui me fait du bien", "le mois<br>d'un coup d'œil", "une fenêtre à<br>colorier chaque soir", "six petits gestes<br>à suivre")))))
    A.append(tit(q("tu semana,", "ta semaine,"), 70, 190, 72, K[3]) + tit(q("tu manera", "ta façon"), 70, 290, 72, K[4])
             + tx(q("Escribe, pega, dibuja, tacha.<br>Deja huecos: también cuentan.", "Écris, colle, dessine, rature.<br>Laisse des vides : ils comptent aussi."), 72, 345, 430, 31)
             + tx(q("53 semanas con sus fechas,<br>tres diseños que se alternan<br>y una pregunta suave cada semana.", "53 semaines datées,<br>trois mises en page qui alternent<br>et une question douce par semaine."), 72, 460, 430, 28, "#8b7d76")
             + page(l, W, 545, 100, 340, -2) + page(l, W, 885, 82, 365, 2, deco(l)) + tx(q("así la recibes", "telle que tu la reçois"), 545, 610, 340, 26, al="center") + tx(q("así puede quedar", "telle qu'elle peut devenir"), 885, 625, 365, 26, al="center"))
    A.append(tit(q("pegatinas incluidas", "autocollants inclus"), 640, 92, 62, K[5], al="c")
             + "".join(f'<div class=p style="left:{70 + 292 * i}px;top:142px;width:264px;height:{264 * 297 / 210:.0f}px;transform:rotate({(-1.4, .8, -.7, 1.3)[i]}deg)"><img style="width:100%;height:100%" src="{T}/s{l}{i + 1}.png"></div>' for i in range(4))
             + tx(q(f"4 hojas A4 para imprimir y recortar<br>y {n} imágenes con fondo transparente para tu tableta", f"4 planches A4 à imprimer et à découper<br>et {n} images à fond transparent pour ta tablette"), 140, 575, 1000, 31, al="center"))
    L = q([("el cuaderno para rellenar en pantalla", "PDF interactivo, 200 páginas"), ("el cuaderno para imprimir", "PDF A5, fondo blanco, 200 páginas"), ("las pegatinas para imprimir", "PDF, 4 hojas A4"), ("las pegatinas para tableta", f"{n} imágenes PNG transparentes")],
          [("le carnet à remplir à l'écran", "PDF interactif, 200 pages"), ("le carnet à imprimer", "PDF A5, fond blanc, 200 pages"), ("les autocollants à imprimer", "PDF, 4 planches A4"), ("les autocollants pour tablette", f"{n} images PNG transparentes")])
    s = tit(q("lo que recibes", "ce que tu reçois"), 80, 140, 74, K[0])
    s += f'<svg class=o viewBox="0 0 1280 720">' + "".join(D.blob(108, 226 + 88 * i, 21, K[i], i, .8) + f'<text x="108" y="236" transform="translate(0 {88 * i})" font-family="N" font-size="28" text-anchor="middle" fill="#3a3432">{i + 1}</text>' for i in range(4)) + "</svg>"
    s += "".join(tx(a, 150, 194 + 88 * i, 560, 33, "#3a3432") + tx(b, 150, 234 + 88 * i, 560, 25, "#8b7d76") for i, (a, b) in enumerate(L))
    s += tx(q("Producto digital: no se envía nada por correo.<br>Acompaña, no sustituye a una terapia.", "Produit numérique : rien n'est envoyé par la poste.<br>Il accompagne, il ne remplace pas une thérapie."), 82, 590, 640, 25, "#8b7d76")
    A.append(s + page(l, D.START[8], 965, 130, 265, 6) + page(l, W + 1, 720, 200, 265, -5) + page(l, 1, 830, 110, 300, 0) + stick(l, "mes-07-julio", 700, 85, 105, -8) + stick(l, "casita-5", 1150, 555, 90, 6))
    return A


css = D.CSS.split("body{", 1)[1].split("}", 1)[1].split("@font-face", 1)[1]
css = "@font-face" + css + """
*{box-sizing:border-box}body{margin:0}.w{position:relative;width:1280px;height:720px;overflow:hidden;background:#fbf4f0 radial-gradient(#e3d3cb 1px,transparent 1.3px) 0 0/24px 24px}
.q{width:720px}.p{position:absolute;background:#fdfaf6;box-shadow:0 5px 22px #8a74683d,0 1px 3px #8a746840;overflow:hidden}.in{position:absolute;left:0;top:0;width:148mm;height:210mm;transform-origin:0 0}
.in .f{left:0;top:0;width:148mm;height:210mm}.in img{position:absolute}.in svg{position:absolute;left:0;top:0;width:148mm;height:210mm}
.o{position:absolute;left:0;top:0;width:1280px;height:720px}.t{position:absolute;font-family:H;line-height:1.32}.s{position:absolute}"""


def mini(l):
    """vignette carrée 720 x 720"""
    s = tit("bullet", 330, 190, 150, K[0], al="c")
    s += f'<svg class=o viewBox="0 0 1280 720">{D.big(375, 345, "journal", 150)}</svg>' + page(l, D.START[1], 40, 440, 230, -7) + page(l, D.START[2], 450, 440, 230, 7) + page(l, 8, 235, 415, 250, 0)
    return s


names = ["1_portada", "2_doce-meses", "3_cada-mes", "4_tu-semana", "5_pegatinas", "6_que-recibes"], ["1_couverture", "2_douze-mois", "3_chaque-mois", "4_ta-semaine", "5_autocollants", "6_ce-que-tu-recois"]
J = []
for l, N in zip(("es", "fr"), names):
    os.makedirs(f"venta/{l}", exist_ok=True)
    B = "".join(f'<div class=w id=a{i}>{s}</div>' for i, s in enumerate(slides(l))) + f'<div class="w q" id=a6>{mini(l)}</div>'
    open(f"{T}/{l}.html", "w").write(f"<!doctype html><meta charset=utf-8><style>{css}</style>{B}")
    J.append([f"file://{T}/{l}.html", [os.path.abspath(f"venta/{l}/{x}.png") for x in N + [("miniatura", "vignette")[l == "fr"]]]])
import json
open(T + "/x.js", "w").write("const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();await Promise.all(%s.map(async([u,L])=>{const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});await p.goto(u);await p.evaluate(()=>document.fonts.ready);for(let i=0;i<L.length;i++)await p.locator('#a'+i).screenshot({path:L[i]})}));await b.close()})()" % json.dumps(J))
subprocess.run(["node", T + "/x.js"], check=True)
