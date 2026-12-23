# -*- coding: utf-8 -*-
"""Bullet journal Casita, style « fait main » : maquette de 10 pages 2027 (ES). python3 muestra_mano.py"""
import calendar, datetime, importlib.util, os, subprocess, tempfile
from mano import *
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("hojas", f"{HERE}/../notes/hojas.py")
Z = importlib.util.module_from_spec(_s)
_s.loader.exec_module(Z)
KEYS, NAMES = Z.KEYS, Z.NAMES
MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
Y = 2027


def t(x, y, s, size=3.4, f="H", c=INK, a="start", ex=""):
    size = round(size * 1.1, 2) if f == "H" else size
    return f'<text x="{f2(x)}" y="{f2(y)}" font-family="{f}" font-size="{size}" fill="{c}" text-anchor="{a}" {ex}>{s}</text>'


def big(x, y, s, size, c=INK, a="middle", w=.12):
    """Lettrage à l'encre, un peu engraissé pour ressembler à un feutre fin."""
    for z in "zx":                                # ces deux lettres se lisent mal dans Over the Rainbow
        s = s.replace(z, f'<tspan font-family="N" font-size="{size * .74:.2f}">{z}</tspan>')
    return t(x, y, s, size * .72, "L", c, a, f'stroke="{c}" stroke-width="{w}" stroke-linejoin="round"')


def tag(x, y, s, c, seed=0, size=4.2, w=None):
    """Titre manuscrit sur un coup de marqueur."""
    w = w or len(s) * size * .56 + 7
    return marker(x, y - size * .98, w, size * 1.42, c, seed, -.6) + t(x + w / 2, y, s, size * .9, "N", INK, "middle")


def icon(i, cx, cy, d, c=INK, w=1.9):
    return (f'<svg x="{f2(cx - d / 2)}" y="{f2(cy - d / 2)}" width="{d}" height="{d}" viewBox="{Z.D.VB[i]}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">'
            + Z.D.ICO[i].replace('class="k"', f'fill="{c}" stroke="none"').replace('stroke="#c98080"', "") + "</svg>")


def cal(m, x, y, dx, dy, size=2.9, head=True, hi=None, mc="#ccc", circ=(), weeks=False, hc=SOFT):
    s, W = "", calendar.Calendar().monthdayscalendar(Y, m)
    if hi is not None:
        s += marker(x - dx * .55, y + dy * (hi + (1 if head else 0)) - size * .98, dx * 7.05, size * 1.45, mc, m, 0, .7)
    if head:
        s += "".join(t(x + dx * j, y, d, size * .92, "H", hc, "middle") for j, d in enumerate("LMXJVSD"))
        y += dy
    for r, w in enumerate(W):
        for j, d in enumerate(w):
            if d:
                if d in circ:
                    s += blob(x + dx * j, y + dy * r - size * .34, size * .82, mc, d, .75)
                s += t(x + dx * j, y + dy * r, d, size, "H", INK, "middle")
        if weeks:
            d = datetime.date(Y, m, next(v for v in w if v))
            s += t(x + dx * 7.5, y + dy * r, d.isocalendar()[1], size * .82, "H", hc, "middle")
    return s


def cover():
    s = marker(28, 78, 92, 15, MK["ango"], 1, -1.2, .6) + big(74, 89, "bullet", 34, w=.2) + big(80, 117, "journal", 34, w=.2)
    s += line(40, 130, 108, 130, 3) + t(74, 138, "un lugar para escucharte", 4.4, "N", a="middle", ex='letter-spacing=".25"')
    s += "".join(blob(74 + (j - 2.5) * 14, 154, 5, MK[k], j, .55) + icon(j, 74 + (j - 2.5) * 14, 154, 6) for j, k in enumerate(KEYS))
    s += branch(20, 199, -84, 38, "olivo", tint=MK["valo"], seed=2, curve=.3) + branch(26, 200, -50, 32, "gyp", tint=MK["ango"], seed=3, curve=.2) + branch(13, 198, -100, 29, "euca", tint=MK["lie"], seed=5, curve=-.1)
    s += t(136, 32, "casita", 4.4, a="end", c=SOFT, ex='letter-spacing=".3"') + t(134, 197, "2027", 9, a="end", c=DP["ango"], ex='letter-spacing=".6"')
    return s + star(120, 66, 1.8) + star(126, 73, 1.1) + star(31, 71, 1.3)


def year(h):
    s = ""
    for q in range(6):
        m, k = q + 1 + 6 * h, KEYS[q]
        cx, y = (42, 105)[q % 2] + (1 if h else 0), 28 + 60 * (q // 2)
        s += t(cx, y + 2.6, m, 19, "N", MK[k], "middle", f'stroke="{MK[k]}" stroke-width="1"')
        n = MES[m - 1]
        w = len(n) * 1.55 + 4
        s += big(cx, y, n, 11.5, w=.08) + line(cx - 23, y + .4, cx - w, y + .1, q, w=.27) + line(cx + w, y + .1, cx + 23, y + .4, q + 9, w=.27)
        s += cal(m, cx - 18.5, y + 10, 5.3, 5.2, 2.75, True, weeks=True, hc=DP[k])
    return s


def month():
    k = "ango"
    c = MK[k]
    s = marker(20, 25, 74, 7, c, 4, -1.5) + big(56, 35, "enero", 37, w=.2) + star(17, 20, 1.6) + star(101, 23, 1.2) + star(105, 38, 1.7)
    s += cal(1, 17, 53, 8.3, 7.2, 3.8, True, mc=c, circ=(8,))
    s += t(88, 53, "prioridades", 4.2, "N") + line(86, 55.6, 118, 55.4, 1, DP[k], .4)
    for j, a in enumerate(("mi descanso", "mi trabajo", "mi gente", "algo solo mío")):
        s += blob(90, 63.4 + 9 * j, 3, c, j) + ring(90, 63.4 + 9 * j, 3, j, DP[k], .25, 20, 372) + t(90, 64.7 + 9 * j, j + 1, 3.6, a="middle") + t(97, 64.8 + 9 * j, a, 3.8)
    s += tag(14, 111, "lo que me cuida", c, 5) + branch(56, 114, -52, 13, "olivo", seed=8, s=.62, tint=c)
    for j, a in enumerate(("caminar por la mañana", "cenar sin el teléfono", "decir que no, con calma", "leer antes de dormir")):
        s += t(17, 121 + 8 * j, "•", 4, c=DP[k]) + t(21, 121 + 8 * j, a, 3.6)
    s += tag(86, 111, "por hacer", c, 6)
    for j, a in enumerate(("pedir la cita médica", "llamar a mamá", "ordenar los papeles", "", "")):
        s += frame(87, 118 + 8.4 * j, 3, 3, j, INK, .25) + t(94, 121 + 8.4 * j, a, 3.6) + line(93, 122.8 + 8.4 * j, 134, 122.7 + 8.4 * j, j, "#b9aca4", .2)
    s += frame(15, 162, 52, 33, 2, gap=(23, 59)) + tag(24, 163.5, "recordatorio", c, 7)
    for j, a in enumerate(("no tengo que llegar", "a todo para estar", "haciéndolo bien")):
        s += t(41, 173.5 + 6.6 * j, a, 3.9, a="middle")
    return s + washi(65, 194, 19, 5.4, -38, MK["nor"], "puntos") + jar(114, 200, c, 1, .56)


def grid():
    k = "valo"
    c = MK[k]
    s = big(74, 23, "marzo", 25, w=.17) + line(18, 21, 42, 20.6, 1, w=.28) + line(106, 20.6, 130, 21, 2, w=.28)
    x0, y0, w, h = 14, 34, 17.2, 17
    s += marker(x0, y0, w * 7, 7.4, c, 3, 0, .8)
    for j, d in enumerate("lun mar mié jue vie sáb dom".split()):
        s += t(x0 + w * (j + .5), y0 + 5.1, d, 3.6, a="middle")
    W = calendar.Calendar().monthdayscalendar(Y, 3)
    y1, n = y0 + 7.4, len(W)
    s += "".join(line(x0 - .6, y1 + h * i, x0 + w * 7 + .6, y1 + h * i, i, w=.25) for i in range(n + 1)) + line(x0, y0, x0 + w * 7, y0, 77, w=.25) + "".join(line(x0 + w * i, y0 - .5, x0 + w * i, y1 + h * n + .5, 20 + i, w=.25) for i in range(8))
    s += "".join(t(x0 + w * j + 2.2, y1 + h * r + 4.6, d, 3.5) for r, q in enumerate(W) for j, d in enumerate(q) if d)
    yb = y1 + h * n + 9
    s += torn(14, yb, 74, 197 - yb, "#e4eee4", 4) + marker(17, yb - 2, 34, 7, c, 8, -1.5, .8) + big(34, yb + 4.3, "notas", 14, w=.1)
    s += "".join(line(21, yb + 14 + 7.6 * j, 82, yb + 14 + 7.6 * j, j, "#9ab59f", .2) for j in range(int((197 - yb - 16) / 7.6) + 1))
    s += branch(112, 199, -92, 50, "euca", tint=c, seed=4, curve=.14, s=1.15) + branch(113, 199, -122, 28, "olivo", tint=c, seed=6, curve=-.1) + branch(113, 199, -62, 30, "lavanda", tint=MK["soi"], seed=7, curve=.1, s=1.05)
    return s + washi(112.5, 194, 27, 7, -4, c, "rayas")


def day(x, y, n, name, c, w, items=()):
    s = marker(x, y - 4.6, w, 6, c, n, -1, .72) + t(x + 2.5, y + 1.6, f"{n:02}", 9, ex=f'stroke="{INK}" stroke-width=".14" letter-spacing="-.2"') + t(x + 15.5, y - .2, name, 3.7, "N", ex='letter-spacing=".3"')
    return s + "".join(ring(x + 4, y + 7.7 + 6.4 * j, .62, j, w=.25) + t(x + 7, y + 9 + 6.4 * j, a, 3.4) for j, a in enumerate(items))


def week_l():
    c, d = MK["lie"], MK["nor"]
    s = big(38, 32, "enero", 27, w=.18) + cal(1, 17, 46, 6, 6, 3, True, hi=3, mc=d)
    s += big(35, 104, "sueño", 24, w=.16)
    x, y = 22, 176
    s += line(x, 122, x, y, 1) + line(x, y, x + 42, y, 2) + "".join(t(x - 3, y + 1 - 5.4 * j, j + 2, 2.7, c=SOFT, a="middle") for j in range(1, 9)) + "".join(t(x + 5 + 5.6 * j, y + 5, a, 2.9, a="middle") for j, a in enumerate("LMXJVSD"))
    s += "".join(marker(x + 3.3 + 5.6 * j, y - .4 - 5.4 * v, 3.3, 5.4 * v, k, j, 0, .75) for j, (v, k) in enumerate(((5, c), (6, d), (4, MK["ango"]))))
    s += t(17, 190, "horas dormidas,", 3.1, c=SOFT) + t(17, 194.5, "sin perseguir un número", 3.1, c=SOFT)
    s += day(78, 28, 18, "lunes", c, 58, ("empezar despacio", "enviar el informe", "llamar a Inés"))
    s += day(78, 86, 19, "martes", d, 58, ("terapia, 18 h", "comprar fruta"))
    return s + day(78, 144, 20, "miércoles", MK["ango"], 58, ("paseo al mediodía", "tarde sin pantallas"))


def week_r():
    c, d, e = MK["lie"], MK["nor"], MK["ango"]
    s = day(12, 28, 21, "jueves", d, 58, ("cena con Leo", "lavar la ropa")) + day(12, 74, 22, "viernes", c, 58, ("café largo, sola la mesa",)) + day(12, 120, 23, "sábado", e, 58) + day(12, 160, 24, "domingo", MK["valo"], 58, ("nada, a propósito",))
    s = s.replace("café largo, sola la mesa", "un café largo")
    s += big(108, 32, "notas", 24, w=.16)
    for j, (k, a, b) in enumerate((("ango", "bajar el ritmo", "no es rendirse"), ("soi", "hoy me reí", "a carcajadas"), ("valo", "empezar mal", "también es empezar"), ("nor", "beber agua,", "respirar"), ("lie", "responder a Ana", "con tiempo"))):
        s += blob(86, 45.5 + 14 * j, 2.6, MK[k], j, .85) + t(92, 45 + 14 * j, a, 3.4) + t(92, 49.6 + 14 * j, b, 3.4)
    s += marker(78, 133, 60, 6.6, c, 5, -2.5, .75) + big(108, 138.4, "semana que viene", 10.2, w=.1)
    s += "".join(ring(82, 151.5 + 7 * j, .62, j, w=.25) + t(85, 152.8 + 7 * j, a, 3.4) for j, a in enumerate(("pedir ayuda con la mudanza", "dejar una tarde libre")))
    return s + branch(134, 199, -128, 34, "olivo", tint=c, seed=9, curve=.3) + branch(136, 200, -158, 30, "gyp", tint=e, seed=2, curve=.15, s=.9)


def habits():
    s = marker(14, 21, 58, 6.5, MK["lie"], 2, -1) + big(43, 27, "mis gestos", 20.5, w=.16) + t(57, 35.2, "pequeños y míos", 3.6, a="middle", ex='letter-spacing=".2"')
    s += star(12, 13, 1.4) + star(77, 14, 1.1)
    H = [(40, 73, 0, "respirar"), (107, 49, 1, "escribir"), (40, 126, 2, "hablarme bien"), (107, 104, 3, "moverme"), (40, 181, 4, "dormir"), (107, 159, 5, "ver a alguien")]
    for cx, cy, i, n in H:
        k, R = KEYS[i], 23.5
        cy -= 3
        s += ring(cx, cy, R, i, DP[k], .32, -34 if len(n) > 11 else -56, 208) + blob(cx - 16.5, cy - 17.5, 6.4, MK[k], i, .8) + icon(i, cx - 16.5, cy - 17.5, 7.6) + t(cx - 8, cy - 18.5, n, 3.9, "N")
        for d in range(1, 32):
            r, j = (0, d) if d < 6 else ((d - 6) // 7 + 1, (d - 6) % 7) if d < 27 else (4, d - 26)
            s += t(cx - 15.6 + 5.2 * j, cy - 8.5 + 6 * r, d, 3.1, a="middle")
    s += marker(79, 188.4, 56, 5.4, MK["ango"], 6, -1) + marker(84, 194.8, 46, 5.2, MK["ango"], 7, -1, .5) + t(107, 192.3, "un hueco en blanco", 3.9, a="middle") + t(107, 198.2, "no rompe nada", 3.9, a="middle")
    return s


def collage():
    k = "soi"
    c = MK[k]
    s = big(50, 31, "agosto", 32, DP[k], w=.28)
    s += frame(14, 47, 62, 48, 3, DP[k], .3) + cal(8, 21, 54.5, 8, 6.1, 3.4)
    s += tag(88, 53, "me gustaría", c, 3)
    for j, a in enumerate(("nadar una vez", "perder la prisa", "ver la lluvia", "un libro, sin meta")):
        s += t(90, 63 + 7.6 * j, "•", 4, c=DP[k]) + t(94, 63 + 7.6 * j, a, 3.7)
    s += torn(13, 100, 62, 60, "#e4e7f5", 3, -1.2) + big(38, 113, "este mes", 15, DP[k], w=.13)
    for j, a in enumerate(("una siesta sin culpa", "un plan cancelado", "una carta", "", "")):
        s += frame(20, 119.5 + 7.6 * j, 3, 3, j, INK, .25) + t(26.5, 122.4 + 7.6 * j, a, 3.6)
    s += washi(22, 158, 21, 6.5, -6, MK["ango"], "puntos")
    s += f'<g transform="rotate(3 108 124)"><rect x="84.600" y="97.800" width="48" height="57" fill="#8a7468" opacity=".16"/><rect x="84" y="97" width="48" height="57" fill="#fffefd" stroke="#e6ddd6" stroke-width=".2"/><rect x="87.500" y="100.500" width="41" height="40" fill="{c}" opacity=".35"/>' + ink("M87.5 133C95 124 99 128 104 121C109 114 114 124 119 119C123 115 126 118 128.500 116", DP[k], .28) + ring(118, 109, 3.4, 2, DP[k], .28) + t(108, 148.6, "pega aquí tu foto", 3.8, a="middle", c=SOFT) + "</g>"
    s += washi(107, 97, 20, 6, -3, MK["nor"], "puntos")
    s += torn(14, 168, 58, 29, "#f7e6e2", 5, 1) + tag(20, 176, "recordatorio", MK["ango"], 9, 3.8) + t(43, 184.5, "ir despacio", 4, a="middle") + t(43, 190.8, "también es ir", 4, a="middle")
    s += tag(84, 169, "notas", c, 12) + "".join(line(85, 178 + 7.4 * j, 108, 178 + 7.4 * j, j, "#aeb3cf", .2) for j in range(3))
    return s + branch(129, 200, -95, 37, "lavanda", tint=c, seed=3, curve=.1, s=1.1) + branch(130, 200, -78, 30, "lavanda", tint=c, seed=4, curve=.2) + branch(128, 200, -108, 23, "lavanda", tint=MK["ango"], seed=5, curve=-.1)


def windows():
    k = "nor"
    s = marker(22, 23, 104, 7, MK[k], 3, -1) + big(74, 30, "mis ventanas", 28, w=.18) + t(74, 41, "cada noche, el color que se le parezca", 3.9, a="middle")
    s += line(13, 74, 74, 48, 1, w=.45) + line(74, 48, 135, 74, 2, w=.45) + line(21, 71, 21, 170, 3, w=.4) + line(127, 71, 127, 170, 4, w=.4) + line(14, 170, 134, 170, 5, w=.4)
    fill = [2, 0, 5, 2, 4, 3, 1, 2, 2, 0]
    for n in range(31):
        x, y = 27.3 + 13.7 * (n % 7), 77 + 18.4 * (n // 7)
        d = f"M{f2(x)} {f2(y + 14)}V{f2(y + 5)}C{f2(x)} {f2(y - 1)} {f2(x + 10.4)} {f2(y - 1)} {f2(x + 10.4)} {f2(y + 5)}V{f2(y + 14)}Z"
        if n < len(fill):
            s += f'<path d="{d}" fill="{MK[KEYS[fill[n]]]}" opacity=".75" transform="translate(.4 .3)"/>'
        s += ink(d, INK, .27) + t(x + 5.2, y + 12.2, n + 1, 3, a="middle")
    s += t(98, 159, "¿cuál quiero recordar?", 3.7, a="middle", c=SOFT) + line(73, 166, 122, 166, 8, "#b9aca4", .22)
    for j, (z, a) in enumerate(((2, "en calma"), (4, "con energía"), (0, "sensible"), (5, "con peso"), (3, "revuelto"), (1, "no sé, y está bien"))):
        x, y = 31 + 33 * (j % 3), 180 + 9 * (j // 3)
        s += blob(x, y, 2.7, MK[KEYS[z]], j, .85) + t(x + 5, y + 1.3, a, 3.6)
    return s + branch(9, 199, -84, 32, "euca", tint=MK["valo"], seed=3, curve=.12, s=.85) + branch(139, 199, -96, 26, "gyp", tint=MK["ango"], seed=4, curve=-.1, s=.85)


PAGES = [cover, windows, lambda: year(0), lambda: year(1), month, grid, week_l, week_r, habits, collage]
JS = """const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+process.argv[2]+'/i.html');await p.evaluate(()=>document.fonts.ready);
const o=await p.evaluate(()=>[...document.querySelectorAll('svg.p')].flatMap((s,n)=>{const S=s.getBoundingClientRect(),k=148/S.width;return[...s.querySelectorAll('text')].map(t=>{const r=t.getBoundingClientRect();return[n+1,t.textContent,+((r.left-S.left)*k).toFixed(1),+((r.right-S.left)*k).toFixed(1)]}).filter(t=>t[2]<9||t[3]>139)}));
console.log('hors marge:',JSON.stringify(o));await p.pdf({path:process.argv[3],preferCSSPageSize:true,printBackground:true});await b.close()})()"""

if __name__ == "__main__":
    T = tempfile.mkdtemp()
    dots = "".join(f"M4 {5 * j}h140.1" for j in range(1, 42))
    css = "@page{size:148mm 210mm;margin:0}body{margin:0;-webkit-print-color-adjust:exact}svg.p{display:block;width:148mm;height:210mm;break-after:page}svg.p:last-child{break-after:auto}" + "".join(f"@font-face{{font-family:{k};src:url(file://{HERE}/fonts/{v}-latin-400-normal.woff2)}}" for k, v in dict(L="over-the-rainbow", N="mynerve", H="shadows-into-light").items())
    body = "".join(f'<svg class="p" viewBox="0 0 148 210"><rect width="148" height="210" fill="#fcf9f5"/><path d="{dots}" stroke="#b7aaa1" stroke-width=".42" stroke-linecap="round" stroke-dasharray="0 5" opacity=".75"/>{f()}</svg>' for f in PAGES)
    open(f"{T}/i.html", "w").write(f'<!doctype html><html lang="es"><meta charset="utf-8"><title>Bullet journal Casita 2027 (muestra)</title><style>{css}</style>{body}')
    open(f"{T}/r.js", "w").write(JS)
    out = f"{HERE}/Casita_Bullet-journal_muestra-hecho-a-mano.pdf"
    subprocess.run(["node", f"{T}/r.js", T, out], check=True)
    subprocess.run(["pdftoppm", "-r", "150", "-png", out, f"{T}/q"], check=True)
    from PIL import Image, ImageDraw
    im = [Image.open(f"{T}/q-{n + 1:02}.png").convert("RGB") for n in range(10)]
    w, h = im[0].size
    for part, L in enumerate(((0, 1, 2, 3), (4, 5, 6, 7), (8, 9))):
        M = Image.new("RGB", (len(L) * w + 60 * (len(L) // 2) + 60, h + 120), "#e6dbd4")
        x = 60
        for a in range(0, len(L), 2):
            for b in (0, 1):
                M.paste(im[L[a + b]], (x + b * w, 60))
            g = ImageDraw.Draw(M, "RGBA")
            for z in range(26):
                g.line([(x + w - z, 60), (x + w - z, 60 + h)], fill=(110, 85, 70, 34 - z))
                g.line([(x + w + z, 60), (x + w + z, 60 + h)], fill=(110, 85, 70, 34 - z))
            x += 2 * w + 60
        M.save(f"{HERE}/vista-previa_hecho-a-mano_{part + 1}.png")
