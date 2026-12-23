# -*- coding: utf-8 -*-
"""Bullet journal Casita : maquette de 8 pages (A5, ES). python3 muestra.py -> *.pdf + aperçu"""
import importlib.util, os, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("hojas", f"{HERE}/../notes/hojas.py")
Z = importlib.util.module_from_spec(_s)
_s.loader.exec_module(Z)
PAL, KEYS, NAMES, icon = Z.D.PAL, Z.KEYS, Z.NAMES, Z.icon
TEMA = ["calmar la ansiedad", "conocerme", "tratarme bien", "atreverme", "cuidar mi energía", "mis vínculos"]
INK, SOFT = "#4a3030", "#6f5b5b"


def t(x, y, s, size=3, f="M", c=INK, a="start", extra=""):
    return f'<text x="{x}" y="{y}" font-family="{f}" font-size="{size}" fill="{c}" text-anchor="{a}" {extra}>{s}</text>'


def ln(x, y, L, c, w=.22, v=False):
    return f'<path fill="{c}" d="{Z.bar(x, y, L, w, v)}"/>'


def dots(x, y, w, h, c, step=5):
    return "".join(f'<circle cx="{x + step * i:.2f}" cy="{y + step * j:.2f}" r=".26" fill="{c}" fill-opacity=".55"/>' for j in range(int(h / step + .01) + 1) for i in range(int(w / step + .01) + 1))


def rr(x, y, w, h, fill="#fff", st="none", r=2.5, sw=.25):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{st}" stroke-width="{sw}"/>'


def cap(x, y, s, c, a="start", size=2.25):
    return t(x, y, s.upper(), size, "B", c, a, 'letter-spacing=".28"')


def head(i, a, b, sub=""):
    c, bg, m, d = PAL[KEYS[i]]
    s = f'<text x="14" y="21"><tspan font-family="S" font-size="8.500" fill="{c}">{a}</tspan><tspan font-family="C" font-size="9" fill="{INK}" dx="1.800">{b}</tspan></text>'
    return s + (t(14, 27.5, sub, 4.1, "CI", SOFT) if sub else "")


def foot(i, n):
    s = ""
    for j in range(6):
        x = 74 + (j - 2.5) * 10
        if j == i:
            s += f'<circle cx="{x}" cy="200" r="3.800" fill="{PAL[KEYS[j]][1]}"/>'
        s += f'<g opacity="{1 if j == i else .5}">{icon(j, x, 200, 4.6, 2)}</g>'
    return s + t(134, 201, n, 2.6, "M", SOFT, "end")


def sg(k, x, y, c, r=1.35):
    """Signes de la clé : dessinés, donc identiques partout."""
    g = f'<g transform="translate({x} {y})" fill="none" stroke="{c}" stroke-width=".42" stroke-linecap="round" stroke-linejoin="round">'
    q = {"todo": f'<circle r="{r * .5}" fill="{c}" stroke="none"/>', "done": f'<path d="M{-r} 0L{-r * .3} {r * .75}L{r} {-r * .8}"/>', "move": f'<path d="M{-r} 0H{r}M{r * .3} {-r * .7}L{r} 0L{r * .3} {r * .7}"/>',
         "free": f'<path d="M{-r * 1.2} 0Q{-r * .6} {-r} 0 0T{r * 1.2} 0"/>', "date": f'<circle r="{r * .85}"/>', "note": f'<path d="M{-r} 0H{r}"/>',
         "feel": f'<path d="M0 {r}C{-r * 2} {-r * .2} {-r * .8} {-r * 1.5} 0 {-r * .4}C{r * .8} {-r * 1.5} {r * 2} {-r * .2} 0 {r}Z"/>', "home": f'<path d="M{-r * 1.2} {r * .1}L0 {-r}L{r * 1.2} {r * .1}M{-r * .8} {-r * .1}V{r}H{r * .8}V{-r * .1}"/>'}
    return g + q[k] + "</g>"


def cover():
    s = '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf3f1"/><stop offset="1" stop-color="#f6efe8"/></linearGradient></defs><rect width="148" height="210" fill="url(#g)"/>'
    s += dots(14, 15, 120, 180, "#c98080")
    s += rr(29, 45, 90, 110, "#fff", "#f3c9c7", 4)
    s += '<path d="M69 63L74 56L79 63M70.500 65H77.500" fill="none" stroke="#c98080" stroke-width=".5" stroke-linecap="round" stroke-linejoin="round"/>'
    s += t(74, 81, "Bullet journal", 8.6, "S", "#c98080", "middle") + t(74, 100, "Casita", 23, "C", INK, "middle")
    s += t(74, 111, "Un lugar para escucharte,", 5, "CI", SOFT, "middle") + t(74, 117, "no una lista para rendir más.", 5, "CI", SOFT, "middle")
    for j in range(6):
        s += icon(j, 74 + (j - 2.5) * 12, 134, 7, 1.8)
    return s + ln(52, 148, 44, "#f3c9c7")


def clave():
    i = 0
    c, bg, m, d = PAL[KEYS[i]]
    s = head(i, "mi clave", "ocho signos", "Escribe corto. Un signo, unas palabras, y listo.")
    L = [("todo", "Por hacer", "Una cosa concreta."), ("done", "Hecho", "También cuenta lo pequeño."), ("move", "Lo muevo", "A otro día, sin culpa."), ("free", "Lo suelto", "Ya no me toca o ya no importa."),
         ("date", "Cita", "Con alguien, o conmigo."), ("note", "Nota", "Algo que quiero recordar."), ("feel", "Emoción", "Lo que siento, con su nombre."), ("home", "Casita", "Un gesto que me cuidó.")]
    for j, (k, a, b) in enumerate(L):
        x, y = 14 + 61 * (j % 2), 34 + 19 * (j // 2)
        s += rr(x, y, 59, 16.5, "#fff", m) + f'<circle cx="{x + 9}" cy="{y + 8.25}" r="5" fill="{bg}"/>' + sg(k, x + 9, y + 8.25, d, 1.9) + t(x + 17, y + 7.6, a, 4.7, "C", INK) + t(x + 17, y + 12, b, 2.55, "M", SOFT)
    s += rr(14, 113, 120, 40, bg) + cap(20, 121, "Un ejemplo", d)
    for j, (k, a) in enumerate([("done", "Llamar al dentista"), ("feel", "Inquietud antes de la reunión, 6/10"), ("home", "Diez minutos caminando sin el teléfono"), ("move", "Ordenar los papeles: el sábado")]):
        s += sg(k, 22, 128 + 6.3 * j, d, 1.3) + t(27, 129 + 6.3 * j, a, 4.6, "S", INK)
    s += cap(14, 163, "Mis propios signos", d)
    for j in range(6):
        x, y = 14 + 41 * (j % 3), 168 + 12 * (j // 3)
        s += f'<circle cx="{x + 3.500}" cy="{y + 3.500}" r="3.300" fill="#fff" stroke="{m}" stroke-width=".25"/>' + ln(x + 9, y + 6.5, 28, m)
    return s + foot(i, 2)


def plano():
    i = 1
    c, bg, m, d = PAL[KEYS[i]]
    s = head(i, "mi índice", "el plano de la casa", "Seis casitas, seis colores. Anota la página y vuelve cuando quieras.")
    for j in range(6):
        p = PAL[KEYS[j]]
        x, y = 14 + 61 * (j % 2), 34 + 51.5 * (j // 2)
        s += rr(x, y, 59, 49, "#fff", p[2]) + f'<path d="M{x} {y + 14}V{y + 2.5}a2.500 2.500 0 0 1 2.500 -2.500H{x + 56.5}a2.500 2.500 0 0 1 2.500 2.500V{y + 14}Z" fill="{p[1]}"/>' + icon(j, x + 8.5, y + 7, 7.5, 2)
        s += t(x + 15, y + 6.9, NAMES[j], 5.4, "C", p[3]) + t(x + 15, y + 11, TEMA[j], 2.6, "M", SOFT)
        for k in range(5):
            s += ln(x + 4, y + 21 + 6 * k, 41, p[2]) + ln(x + 48, y + 21 + 6 * k, 7, p[2])
    return s + foot(i, 3)


def mes():
    i = 4
    c, bg, m, d = PAL[KEYS[i]]
    s = head(i, "mi mes", "de un vistazo") + ln(96, 21, 38, m) + t(96, 25, "mes", 2.4, "M", SOFT)
    s += rr(14, 31, 70, 162, "#fff", m)
    for j in range(31):
        y = 36 + 5.1 * j
        s += t(20, y + .9, j + 1, 2.7, "B" if (j + 1) % 7 == 0 else "M", d, "middle") + ln(25, y + 2, 55, m, .16)
    for y, h, k, a, b in ((31, 33, None, "La palabra del mes", ""), (66, 40, "todo", "Lo importante", "Tres cosas, no más."), (108, 40, "home", "Lo que me va a cuidar", "Pequeño y posible."), (150, 43, "free", "Lo que dejo fuera", "Decir que no también es planear.")):
        s += rr(88, y, 46, h, bg if not k else "#fff", bg if not k else m) + cap(92, y + 6.5, a, d, size=2.05) + (t(92, y + 10.6, b, 3.3, "CI", SOFT) if b else "")
        if k:
            for z in range(3):
                s += sg(k, 94, y + 18.3 + 7.6 * z, c, 1.05) + ln(98, y + 20 + 7.6 * z, 32, m)
        else:
            s += ln(93, y + 23, 36, c)
    return s + foot(i, 4)


def ventanas():
    i = 5
    c, bg, m, d = PAL[KEYS[i]]
    s = head(i, "mis ventanas", "cómo estuve este mes", "Cada noche, colorea la ventana del día con el color que se le parezca.")
    s += f'<path d="M14 62L74 35L134 62" fill="none" stroke="{d}" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/>' + rr(21, 62, 106, 96, "#fff", d, 1.5, .4)
    n = 0
    for row in range(5):
        k = 7 if row < 4 else 3
        for q in range(k):
            n += 1
            x, y = 27 + 13.9 * q, 67 + 17.8 * row
            s += f'<path d="M{x} {y + 14}V{y + 4}a5 4 0 0 1 10.600 0V{y + 14}Z" fill="{bg}" stroke="{c}" stroke-width=".28" stroke-linejoin="round"/>' + t(x + 5.3, y + 12.4, n, 2.5, "M", d, "middle")
    s += t(97, 146, "¿Qué ventana", 4.2, "CI", SOFT, "middle") + t(97, 151, "quiero recordar?", 4.2, "CI", SOFT, "middle") + ln(74, 155.5, 47, m)
    for j, a in enumerate(("en calma", "con energía", "sensible", "con peso", "revuelto", "no sé, y está bien")):
        p, x, y = PAL[KEYS[[2, 4, 0, 5, 3, 1][j]]], 15 + 41 * (j % 3), 165 + 7 * (j // 3)
        s += rr(x, y, 5, 4.4, p[2], p[0], 1) + t(x + 7.5, y + 3.2, a, 2.8, "M", INK)
    s += t(74, 188, "Un mes con muchos colores no es un mes fallido: es un mes vivido.", 4.1, "CI", SOFT, "middle")
    return s + foot(i, 5)


def semana():
    i = 2
    c, bg, m, d = PAL[KEYS[i]]
    s = head(i, "mi semana", "un día a la vez") + ln(103, 21, 31, m) + t(103, 25, "del … al …", 2.4, "M", SOFT)
    D = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
    for j in range(8):
        x, y = 14 + 61 * (j % 2), 30 + 41.2 * (j // 2)
        last = j == 7
        s += rr(x, y, 59, 39, bg if last else "#fff", bg if last else m)
        if last:
            s += t(x + 4, y + 7.5, "Al cerrar la semana", 5.2, "S", d)
            for z, (k, a) in enumerate((("done", "Me alegra haber…"), ("free", "Suelto…"), ("home", "Me cuidó…"))):
                s += sg(k, x + 5.5, y + 13.8 + 8.6 * z, d, 1.1) + t(x + 9, y + 14.6 + 8.6 * z, a, 2.6, "M", SOFT) + ln(x + 9, y + 19 + 8.6 * z, 45, "#9cc2aa")
        else:
            s += t(x + 4, y + 7, D[j], 5.2, "S", c)
            for z in range(5):
                s += f'<circle cx="{x + 40.5 + 3.5 * z}" cy="{y + 5.400}" r="1.150" fill="none" stroke="{c}" stroke-width=".25"/>'
            s += dots(x + 4.5, y + 13.5, 50, 20, c)
    return s + t(134, 195.2, "Los cinco círculos: tu energía del día.", 2.3, "M", SOFT, "end") + foot(i, 6)


def gestos():
    i = 0
    c, bg, m, d = PAL[KEYS[i]]
    s = head(i, "mis gestos", "lo que me sostiene", "Elige pocos. Un hueco en blanco no rompe nada: mañana se sigue.")
    x0, y0 = 44.5, 41
    for g in range(6):
        p, y = PAL[KEYS[g]], y0 + 17 * g
        s += rr(14, y - 5.5, 120, 14.5, "#fff", p[2]) + icon(g, 19.5, y + 1.7, 5, 2) + ln(24.5, y + 4.8, 17, p[2])
        for q in range(31):
            r = 0 if q < 16 else 1
            s += f'<circle cx="{x0 + 3 + 5.4 * (q if not r else q - 16):.2f}" cy="{y - 1.3 + 6.2 * r:.2f}" r="2.150" fill="{p[1]}" stroke="{p[0]}" stroke-width=".22"/>' + t(f"{x0 + 3 + 5.4 * (q if not r else q - 16):.2f}", f"{y - .55 + 6.2 * r:.2f}", q + 1, 1.9, "M", p[3], "middle")
    s += rr(14, 142, 58, 50, bg) + cap(19, 149.5, "Ideas pequeñas", d)
    for j, a in enumerate(("beber agua al despertar", "tres respiraciones largas", "salir a la luz", "escribir a alguien", "decir un « no » amable", "acostarme sin pantalla")):
        s += sg("home", 21, 155.3 + 5.8 * j, c, .95) + t(25, 156.2 + 5.8 * j, a.replace("« ", "«").replace(" »", "»"), 2.8, "M", INK)
    s += rr(76, 142, 58, 50, "#fff", m) + cap(81, 149.5, "Lo que he notado", d) + dots(82, 156, 45, 30, c)
    return s + foot(i, 7)


def puente():
    i = 3
    c, bg, m, d = PAL[KEYS[i]]
    s = head(i, "la puerta", "de un mes a otro", "Antes de pasar, mira lo que llevas en las manos.")
    for y, h, k, a, b in ((33, 37, "done", "Me lo llevo", "Lo que funcionó, lo que aprendí, quien estuvo."), (72.5, 37, "move", "Lo muevo", "Sigue siendo importante para mí, y le doy otra fecha."), (112, 37, "free", "Lo suelto", "Lo que era de otros, lo que ya pasó, lo que pesa sin servir.")):
        s += rr(14, y, 120, h, "#fff", m) + f'<circle cx="23" cy="{y + 8.5}" r="4.600" fill="{bg}"/>' + sg(k, 23, y + 8.5, d, 1.7) + t(31, y + 8, a, 6, "C", d) + t(31, y + 12.6, b, 2.7, "M", SOFT) + dots(24, y + 19, 100, 15, c)
    s += rr(14, 151.5, 120, 41, bg) + t(74, 161, "Una frase para quien entra en el próximo mes", 5.6, "S", d, "middle")
    for z in range(3):
        s += ln(24, 171 + 8 * z, 100, "#e3aca1")
    return s + foot(i, 8)


PAGES = [cover, clave, plano, mes, ventanas, semana, gestos, puente]
if __name__ == "__main__":
    T, F = tempfile.mkdtemp(), os.path.abspath(f"{HERE}/../cadeau/src/fonts")
    fonts = dict(C="cormorant-garamond-latin-500-normal", CI="cormorant-garamond-latin-500-italic", S="dancing-script-latin-600-normal", M="dm-sans-latin-400-normal", B="dm-sans-latin-700-normal")
    css = "@page{size:148mm 210mm;margin:0}body{margin:0;-webkit-print-color-adjust:exact}svg.p{display:block;width:148mm;height:210mm;break-after:page}svg.p:last-child{break-after:auto}" + "".join(f"@font-face{{font-family:{k};src:url(file://{F}/{v}.woff2)}}" for k, v in fonts.items())
    body = "".join(f'<svg class="p" viewBox="0 0 148 210"><rect width="148" height="210" fill="#fdf8f5"/>{f()}</svg>' for f in PAGES)
    open(f"{T}/i.html", "w").write(f'<!doctype html><html lang="es"><meta charset="utf-8"><title>Bullet journal Casita (muestra)</title><style>{css}</style>{body}')
    js = """const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+process.argv[2]+'/i.html');await p.evaluate(()=>document.fonts.ready);
const o=await p.evaluate(()=>[...document.querySelectorAll('svg.p')].flatMap((s,n)=>{const S=s.getBoundingClientRect(),k=148/S.width,T=[...s.querySelectorAll('text')].map(t=>{const r=t.getBoundingClientRect();return[t.textContent,(r.left-S.left)*k,(r.right-S.left)*k]});return T.filter(t=>t[1]<13.5||t[2]>134.6).map(t=>[n+1,...t])}));
console.log('hors marge:',JSON.stringify(o));await p.pdf({path:process.argv[3],preferCSSPageSize:true,printBackground:true});await b.close()})()"""
    open(f"{T}/r.js", "w").write(js)
    out = f"{HERE}/Casita_Bullet-journal_muestra.pdf"
    subprocess.run(["node", f"{T}/r.js", T, out], check=True)
    subprocess.run(["pdftoppm", "-r", "150", "-png", out, f"{T}/q"], check=True)
    from PIL import Image
    M = Image.new("RGB", (4 * 660 + 20, 2 * 929 + 20), "#eadfd9")
    for n in range(8):
        im = Image.open(f"{T}/q-{n + 1}.png").convert("RGB").resize((640, 908), Image.LANCZOS)
        M.paste(im, (20 + 660 * (n % 4), 20 + 928 * (n // 4)))
    M.save(f"{HERE}/vista-previa_bullet-journal.png")
