# -*- coding: utf-8 -*-
"""Bullet journal Casita 2027 « fait main », à remplir et à décorer : 200 pages A5, ES + FR.
python3 diario.py -> 2027/*.pdf"""
import calendar, datetime as dt, importlib.util, os, shutil, subprocess, tempfile
from fontTools.ttLib import TTFont
from mano import *
import textos as X
HERE = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault("CARNET_TMP", tempfile.mkdtemp())


def load(name, path):
    s = importlib.util.spec_from_file_location(name, f"{HERE}/{path}")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


V, b = load("maquette", "muestra_mano.py"), load("cadeau", "../cadeau/src/build.py")
KEYS, NAMES, icon, Y = V.KEYS, V.NAMES, V.icon, 2027
b.OUT = f"{HERE}/2027"
b.NAMES = {"web_es": "Casita_Bullet-journal-2027_ES_interactivo.pdf", "print_es": "Casita_Bullet-journal-2027_ES_para-imprimir.pdf",
           "web": "Casita_Bullet-journal-2027_FR_interactif.pdf", "print": "Casita_Bullet-journal-2027_FR_a-imprimer.pdf"}
b.TITLE = dict(es="Bullet journal Casita 2027", fr="Bullet journal Casita 2027")
b.SUBJECT = dict(es="Un lugar para escucharte, a tu manera.", fr="Un lieu pour t'écouter, à ta façon.")
FONT = dict(L="over-the-rainbow", N="mynerve", H="shadows-into-light")
TT = {k: TTFont(f"{HERE}/fonts/{v}-latin-400-normal.woff2") for k, v in FONT.items()}
LG, WEB, P, FL, LK = "es", True, 0, [], []
T_ = lambda s: str(s).split("|")[0 if LG == "es" else -1]
MES = ["enero|janvier", "febrero|février", "marzo|mars", "abril|avril", "mayo|mai", "junio|juin", "julio|juillet", "agosto|août", "septiembre|septembre", "octubre|octobre", "noviembre|novembre", "diciembre|décembre"]
DIA = ["lunes|lundi", "martes|mardi", "miércoles|mercredi", "jueves|jeudi", "viernes|vendredi", "sábado|samedi", "domingo|dimanche"]
GRID = [calendar.Calendar().monthdayscalendar(Y, m) for m in range(1, 13)]
# semaines rangées dans le mois de leur jeudi ; la première (28 déc. - 3 janv.) ouvre janvier
WEEKS = [[] for _ in range(12)]
_d = dt.date(2026, 12, 28)
while _d.year < 2028:
    q = _d + dt.timedelta(3)
    WEEKS[0 if q.year < Y else q.month - 1].append(_d)
    _d += dt.timedelta(7)
START, n = [], 7
for m in range(12):
    START.append(n)
    n += 6 + 2 * len(WEEKS[m])
HOUSE = n                                          # 6 casitas, deux pages chacune, puis 4 pages
TOTAL = HOUSE + 15
WHITE = "#ffffff"


def wid(s, f, size):
    c, h, u = TT[f].getBestCmap(), TT[f]["hmtx"], TT[f]["head"].unitsPerEm
    return sum(h[c.get(ord(x), c[ord("n")])][0] for x in s) * size / u


def t(x, y, s, size=3.7, f="H", c=INK, a="start", ex="", mw=0):
    s = T_(s)
    if not s:
        return ""
    if mw:
        size = min(size, size * mw / max(.1, wid(s, f, size)))
    return f'<text x="{f2(x)}" y="{f2(y)}" font-family="{f}" font-size="{size:.2f}" fill="{c}" text-anchor="{a}" {ex}>{s}</text>'


def big(x, y, s, size, c=INK, a="middle", mw=0):
    s = T_(s)
    if mw:
        size = min(size, size * mw / wid(s, "L", size))
    for z in "zx":
        s = s.replace(z, f'<tspan font-family="N" font-size="{size * 1.03:.2f}">{z}</tspan>')
    return f'<text x="{f2(x)}" y="{f2(y)}" font-family="L" font-size="{size:.2f}" fill="{c}" text-anchor="{a}" stroke="{c}" stroke-width="{size * .0075:.3f}" stroke-linejoin="round">{s}</text>'


def tag(x, y, s, c, seed=0, size=3.9, mw=60):
    s = T_(s)
    size = min(size, size * (mw - 7) / wid(s, "N", size))
    w = wid(s, "N", size) + 7
    return marker(x, y - size * 1.08, w, size * 1.56, c, seed, -.6) + t(x + w / 2, y, s, size, "N", a="middle")


def F(name, tip, x, y, w, h, size=10, multi=False, box=False):
    d = dict(p=P - 1, x=x, y=y, w=w, h=h, f=name, tip=T_(tip), size=str(size), multi=str(int(multi)))
    FL.append({**d, "box": "1"} if box else d)
    return ""


def K(x, y, w, h, page):
    LK.append((P - 1, x, y, w, h, page - 1))
    return ""


def rule(name, tip, x, y, w, seed=0, c="#b9aca4", size=9.5, h=6):
    """Ligne à remplir."""
    F(name, tip, x, y - h + .3, w, h, size)
    return line(x, y, x + w, y, seed, c, .2)


def cal(m, x, y, dx, dy, size=3.1, hi=None, mc="#ccc", hc=SOFT, weeks=False):
    s = marker(x - dx * .55, y + dy * (hi + 1) - size * .98, dx * 7.05, size * 1.45, mc, m, 0, .7) if hi is not None else ""
    s += "".join(t(x + dx * j, y, d, size * .95, "H", hc, "middle") for j, d in enumerate("LMXJVSD" if LG == "es" else "LMMJVSD"))
    for r, w in enumerate(GRID[m]):
        s += "".join(t(x + dx * j, y + dy * (r + 1), d, size, "H", INK, "middle") for j, d in enumerate(w) if d)
        if weeks:
            s += t(x + dx * 7.5, y + dy * (r + 1), dt.date(Y, m + 1, next(v for v in w if v)).isocalendar()[1], size * .85, "H", hc, "middle")
    return s


def foot(m=None):
    s = t(74, 205.5, P, 3.2, c=SOFT, a="middle")
    if WEB:
        s += t(12, 205.5, "año|année", 3.4, c=SOFT) + K(10, 200.5, 12, 8, 4) + t(136, 205.5, "índice|index", 3.4, c=SOFT, a="end") + K(125, 200.5, 13, 8, 6)
        if m is not None:
            s += t(25, 205.5, MES[m], 3.4, c=SOFT) + K(23.5, 200.5, 20, 8, START[m] + 1)
    return s


# ---------- ouverture ----------
def cover():
    s = marker(28, 78, 92, 15, MK["ango"], 1, -1.2, .6) + big(74, 89, "bullet", 24.5) + big(80, 117, "journal", 24.5) + line(40, 130, 108, 130, 3)
    s += t(74, 138, "un lugar para escucharte, a tu manera|un lieu pour t'écouter, à ta façon", 4.3, "N", a="middle", mw=112)
    s += "".join(blob(74 + (j - 2.5) * 14, 151, 5, MK[k], j, .55) + icon(j, 74 + (j - 2.5) * 14, 151, 6) for j, k in enumerate(KEYS))
    s += t(56, 175, "de|de", 4.5, "N") + rule("nombre", "Tu nombre|Ton prénom", 64, 175.6, 60, 4, INK, 13, 8)
    s += branch(20, 199, -84, 38, "olivo", tint=MK["valo"], seed=2, curve=.3) + branch(26, 200, -50, 24, "gyp", tint=MK["ango"], seed=3, curve=.2) + branch(13, 198, -100, 29, "euca", tint=MK["lie"], seed=5, curve=-.1)
    return s + t(134, 197, Y, 10, a="end", c=DP["ango"], ex='letter-spacing=".6"') + star(120, 66, 1.8) + star(126, 73, 1.1) + star(31, 71, 1.3)


def tuyo():
    s = marker(20, 21, 104, 7, MK["ango"], 3, -1) + big(74, 28, "es tuyo|il est à toi", 21, mw=112)
    s += t(74, 41, "No hay una forma correcta de llenarlo.|Il n'y a pas de bonne façon de le remplir.", 4.6, a="middle", mw=120)
    L = ["escribe torcido, tacha, vuelve a empezar|écris de travers, rature, recommence", "colorea las ramitas, o déjalas en línea|colorie les branches, ou laisse-les au trait", "pega fotos, entradas, hojas secas, pegatinas|colle des photos, des tickets, des feuilles séchées",
         "cambia el nombre de lo que no te sirva|change le nom de ce qui ne te sert pas", "dibuja encima, aunque digas que no sabes|dessine par-dessus, même si tu dis ne pas savoir", "deja páginas vacías: también cuentan|laisse des pages vides : elles comptent aussi"]
    for j, a in enumerate(L):
        y = 57 + 13.5 * j
        s += blob(21, y - 1.4, 3.4, MK[KEYS[j]], j, .75) + ink(f"M{19.4} {y - 1.3}L{20.7} {y + .2}L{23} {y - 3}", INK, .4) + t(29, y, a, 4.5, mw=105)
    s += torn(18, 138, 112, 40, "#f7e6e2", 3, -.6)
    for j, a in enumerate(["En tablet: escribe y dibuja con lápiz, o toca las líneas para teclear.|Sur tablette : écris au stylet, ou touche les lignes pour taper.", "Guarda el PDF después de escribir.|Enregistre le PDF après avoir écrit.", "Lo que escribes se queda en tu dispositivo.|Ce que tu écris reste sur ton appareil."] if WEB else
                          ["Imprímelo en A5, o dos páginas por hoja A4.|Imprime-le en A5, ou deux pages par feuille A4.", "Papel algo grueso si usas marcadores.|Un papier un peu épais si tu utilises des feutres.", "También puedes imprimir solo un mes.|Tu peux aussi n'imprimer qu'un mois."]):
        s += t(74, 151 + 8.5 * j, a, 4.2, a="middle", mw=100)
    return s + washi(74, 138, 26, 6, -2, MK["nor"], "puntos") + t(74, 191, "Este cuaderno acompaña, no sustituye a una terapia.|Ce carnet accompagne, il ne remplace pas une thérapie.", 3.7, c=SOFT, a="middle", mw=120) + foot()


def clave():
    s = big(74, 27, "mi clave|ma clé", 21, mw=100) + line(20, 25, 34, 24.6, 1) + line(114, 24.6, 128, 25, 2)
    L = [("todo", "por hacer|à faire"), ("done", "hecho|fait"), ("move", "lo muevo|je déplace"), ("free", "lo suelto|je lâche"), ("date", "cita|rendez-vous"), ("note", "nota|note"), ("feel", "emoción|émotion"), ("home", "algo que me cuidó|un geste doux")]
    for j, (k, a) in enumerate(L):
        x, y = 22 + 60 * (j % 2), 46 + 11.5 * (j // 2)
        s += blob(x, y, 3.8, MK[KEYS[j % 6]], j, .6) + SG(k, x, y, INK, 1.6) + t(x + 8, y + 1.5, a, 4.4)
    s += tag(16, 99, "mis propios signos|mes signes à moi", MK["soi"], 3)
    for j in range(6):
        x, y = 22 + 60 * (j % 2), 110 + 11.5 * (j // 2)
        s += ring(x, y, 3.6, j) + F(f"signo{j + 1}", "Tu signo|Ton signe", x - 3, y - 3, 6, 6, 11, box=True) + rule(f"signo{j + 1}_t", "Lo que significa|Ce qu'il veut dire", x + 8, y + 2.5, 40, j)
    s += tag(16, 148, "mis colores|mes couleurs", MK["valo"], 5) + t(18, 156, "Elige un color para cada cosa que te importe.|Choisis une couleur pour chaque chose qui compte.", 3.8, c=SOFT, mw=112)
    for j in range(8):
        x, y = 22 + 60 * (j % 2), 165 + 9 * (j // 2)
        s += ink(smooth([(x - 4, y - 2.4), (x + 4, y - 2.6), (x + 4.2, y + 2.2), (x - 4.1, y + 2.4)], False) + "Z", INK, .28) + rule(f"color{j + 1}", "Lo que representa este color|Ce que représente cette couleur", x + 8, y + 2.5, 40, j + 9)
    return s + foot()


def SG(k, x, y, c, r):
    q = {"todo": f'<circle r="{r * .5}" fill="{c}" stroke="none"/>', "done": f'<path d="M{-r} 0L{-r * .3} {r * .75}L{r} {-r * .8}"/>', "move": f'<path d="M{-r} 0H{r}M{r * .3} {-r * .7}L{r} 0L{r * .3} {r * .7}"/>', "free": f'<path d="M{-r * 1.2} 0Q{-r * .6} {-r} 0 0T{r * 1.2} 0"/>',
         "date": f'<circle r="{r * .85}"/>', "note": f'<path d="M{-r} 0H{r}"/>', "feel": f'<path d="M0 {r}C{-r * 2} {-r * .2} {-r * .8} {-r * 1.5} 0 {-r * .4}C{r * .8} {-r * 1.5} {r * 2} {-r * .2} 0 {r}Z"/>', "home": f'<path d="M{-r * 1.2} {r * .1}L0 {-r}L{r * 1.2} {r * .1}M{-r * .8} {-r * .1}V{r}H{r * .8}V{-r * .1}"/>'}
    return f'<g transform="translate({f2(x)} {f2(y)})" fill="none" stroke="{c}" stroke-width=".4" stroke-linecap="round" stroke-linejoin="round">{q[k]}</g>'


def year(h):
    s = ""
    for q in range(6):
        m, k = q + 6 * h, KEYS[q]
        cx, y = (42, 105)[q % 2] + h, 28 + 60 * (q // 2)
        s += t(cx, y + 2.6, m + 1, 19, "N", MK[k], "middle", f'stroke="{MK[k]}" stroke-width="1"') + big(cx, y, MES[m], 8.3)
        w = wid(T_(MES[m]), "L", 8.3) / 2 + 2
        s += (line(cx - 23, y + .4, cx - w, y + .1, q, w=.27) + line(cx + w, y + .1, cx + 23, y + .4, q + 9, w=.27) if w < 20 else "") + cal(m, cx - 18.5, y + 10, 5.3, 5.2, 3.1, hc=DP[k], weeks=True) + K(cx - 24, y - 14, 48, 56, START[m])
    return s + foot()


def indice():
    s = marker(38, 20, 72, 7, MK["lie"], 3, -1) + big(74, 27, "mi índice|mon index", 21, mw=100) + t(74, 38, "Para encontrar después lo que inventes.|Pour retrouver plus tard ce que tu inventes.", 4.2, a="middle", c=SOFT)
    for j in range(17):
        y = 52 + 8.4 * j
        s += rule(f"indice{j + 1}", "Tema|Sujet", 16, y, 98, j) + rule(f"indice{j + 1}_p", "Página|Page", 119, y, 14, j + 30)
    return s + t(126, 45, "pág.|page", 3.6, a="middle", c=SOFT) + foot()


# ---------- mois ----------
INV = ["dibuja lo primero que ves por la ventana|dessine la première chose que tu vois par la fenêtre", "llena la página de un solo color|remplis la page d'une seule couleur", "pega aquí algo que encontraste en la calle|colle ici quelque chose trouvé dans la rue", "dibuja tu casa ideal, con todas sus puertas|dessine ta maison idéale, avec toutes ses portes",
       "haz garabatos mientras suena una canción|gribouille le temps d'une chanson", "dibuja con la otra mano|dessine avec l'autre main", "pinta el calor|peins la chaleur", "pega una entrada, un ticket, un mapa|colle un billet, un ticket, une carte", "dibuja un árbol y todo lo que sostiene|dessine un arbre et tout ce qu'il porte",
       "escribe una palabra y decórala hasta el borde|écris un mot et décore-le jusqu'au bord", "dibuja lo que te da calma|dessine ce qui t'apaise", "llena la página de pequeñas cosas buenas|remplis la page de petites bonnes choses"]


def art(m):
    """Grand dessin au trait, à colorier."""
    K_ = ["olivo", "euca", "gyp", "lavanda"]
    k1, k2, k3 = K_[m % 4], K_[(m + 1) % 4], K_[(m + 2) % 4]
    q = m % 6
    B = lambda x, y, a, L, k, cv=.15, s=1.25: branch(x, y, a, L, k, INK, WHITE, m * 7 + int(x), cv, s, .32)
    if q == 0:                                     # bocal
        return jar(74, 194, WHITE, m, 1.32)
    if q == 1:                                     # couronne
        s = ""
        for i in range(9):
            a = math.radians(40 * i)
            s += branch(74 + 42 * math.cos(a), 118 + 42 * math.sin(a), 40 * i + 90, 31, (k1, k2, k3)[i % 3], INK, WHITE, i + m, .72, 1.05, .3)
        return s
    if q == 2:                                     # bouquet noué
        s = "".join(B(74 + d * .16, 160, -90 + d, L, k, d / 260) for d, L, k in ((-46, 58, k2), (44, 60, k3), (-25, 78, k1), (24, 80, k2), (0, 92, k1)))
        s += "".join(ink(f"M{74 + d * .16:.1f} 160L{74 - d * .3:.1f} 193", INK, .32) for d in (-46, 44, -25, 24, 0))
        return s + washi(74, 163, 25, 7, -3, MK[KEYS[q]], "rayas")
    if q == 3:                                     # guirlandes suspendues
        return "".join(B(x, 0, 90, L, k, cv, 1.15) for x, L, k, cv in ((14, 62, k1, .1), (27, 44, k2, -.08), (122, 40, k2, .08), (134, 66, k1, -.1))) + "".join(B(x, 203, -90, L, k, cv, 1.15) for x, L, k, cv in ((16, 40, k3, .15), (133, 46, k3, -.15)))
    if q == 4:                                     # pré
        return "".join(B(x, 203, a, L, k, cv) for x, a, L, k, cv in ((12, -84, 52, k1, .1), (27, -94, 78, k2, .06), (42, -86, 46, k3, -.1), (57, -92, 66, k1, .1), (74, -88, 90, k2, -.05), (90, -92, 54, k3, .1), (104, -86, 74, k1, .08), (120, -95, 50, k2, -.1), (134, -90, 82, k3, -.08)))
    s = "".join(line(*p, i, INK, .4) for i, p in enumerate(((44, 90, 44, 176), (104, 90, 104, 176), (74, 66, 74, 176), (44, 126, 104, 126), (36, 177, 112, 177), (36, 182, 112, 182), (36, 177, 36, 182), (112, 177, 112, 182))))   # fenêtre
    s += ink("M44 90C46 58 102 58 104 90", INK, .4) + ink("M50 177L52.500 164H67.500L70 177M51.500 164V160.500H68.500V164", INK, .36) + "".join(B(60 + d / 12, 160.5, -90 + d, L, k, d / 300, .95) for d, L, k in ((-28, 33, k1), (30, 30, k2), (2, 46, k1)))
    return s + B(28, 203, -86, 50, k3, .1) + B(122, 203, -95, 58, k2, -.1)


def portada(m):
    k = KEYS[m % 6]
    y = 34 if m % 6 != 1 else 122
    if m % 6 == 3:
        y = 104
    s = art(m) + marker(74 - 42, y - 8.5, 84, 9, MK[k], m, -1.3) + big(74, y, MES[m], 29 if m % 6 != 1 else 19, mw=104 if m % 6 not in (1, 3) else (62 if m % 6 == 1 else 84))
    return s + foot(m)


def mes_a(m):
    k, n = KEYS[m % 6], f"m{m + 1}"
    c, d = MK[k], DP[k]
    s = marker(18, 22, 74, 7, c, 4, -1.3) + big(55, 32, MES[m], 23, mw=74) + star(12, 18, 1.5) + star(98, 20, 1.2)
    s += cal(m, 17, 48, 8.3, 7.2, 4.1)
    s += t(88, 48, "prioridades|priorités", 4.2, "N") + line(86, 50.6, 118, 50.4, 1, d, .4)
    for j in range(4):
        s += blob(90, 59 + 9.5 * j, 3, c, j) + t(90, 60.3 + 9.5 * j, j + 1, 4, a="middle") + rule(f"{n}_prio{j + 1}", "Prioridad|Priorité", 96, 61.2 + 9.5 * j, 38, j)
    s += tag(14, 108, "lo que me cuida|ce qui me fait du bien", c, 5, mw=58)
    for j in range(4):
        s += t(16, 118.4 + 9 * j, "•", 4.4, c=d) + rule(f"{n}_cuida{j + 1}", "Lo que me cuida|Ce qui me fait du bien", 20, 119.4 + 9 * j, 48, j)
    s += tag(84, 108, "por hacer|à faire", c, 6)
    for j in range(6):
        s += frame(85, 114.8 + 9 * j, 3.4, 3.4, j, INK, .26) + F(f"{n}_hacer{j + 1}_x", "Hecho (x)|Fait (x)", 84.6, 114.2 + 9 * j, 4.2, 4.8, 10, box=True) + rule(f"{n}_hacer{j + 1}", "Por hacer|À faire", 92, 119.4 + 9 * j, 42, j)
    s += frame(15, 163, 60, 32, 2, gap=(20, 60)) + tag(22, 164.5, "recordatorio|pour me rappeler", c, 7, mw=37) + F(f"{n}_recordatorio", "Un recordatorio amable|Un rappel doux", 18, 169, 54, 24, 11, True)
    return s + washi(73, 194, 19, 5.4, -38, MK["nor"], "puntos") + branch(111, 200, -94, 27, ("olivo", "euca", "gyp", "lavanda")[m % 4], INK, WHITE, m, .1, 1) + branch(116, 200, -74, 24, ("lavanda", "olivo", "euca", "gyp")[m % 4], INK, WHITE, m + 3, .15, .9) + foot(m)


def mes_b(m):
    k, n = KEYS[m % 6], f"m{m + 1}"
    c = MK[k]
    s = big(74, 23, MES[m], 18.5, mw=78)
    w0 = min(78, wid(T_(MES[m]), "L", 18.5)) / 2 + 4
    s += line(16, 21, 74 - w0, 20.6, 1) + line(74 + w0, 20.6, 132, 21, 2)
    W, y0, y1 = GRID[m], 32, 39.4
    r_, w = len(W), 17.2
    h = 90 / r_
    s += marker(14, y0, w * 7, 7.4, c, 3, 0, .8) + "".join(t(14 + w * (j + .5), y0 + 5.2, T_(d)[:3], 4, a="middle") for j, d in enumerate(DIA))
    s += "".join(line(13.4, y1 + h * i, 14 + w * 7 + .6, y1 + h * i, i, w=.25) for i in range(r_ + 1)) + line(14, y0, 14 + w * 7, y0, 77, w=.25) + "".join(line(14 + w * i, y0 - .5, 14 + w * i, y1 + 90.5, 20 + i, w=.25) for i in range(8))
    for r, q in enumerate(W):
        for j, d in enumerate(q):
            if d:
                s += t(14 + w * j + 1.6, y1 + h * r + 4.5, d, 3.8) + F(f"{n}_dia{d}", f"Día {d}|Jour {d}", 14.4 + w * j, y1 + h * r + 5, w - .8, h - 5.4, 7.5, True)
    s += torn(14, 139, 80, 58, V.Z.D.PAL[k][1], 4) + tag(18, 143, "notas|notes", c, 8, 4.8) + F(f"{n}_notas", "Notas|Notes", 18, 148, 72, 46, 10.5, True)
    return s + branch(114, 200, -92, 48, ("euca", "gyp", "olivo", "lavanda")[m % 4], INK, WHITE, 4, .14, 1.1) + branch(115, 200, -118, 30, "olivo", INK, WHITE, 6, -.1) + branch(115, 200, -64, 30, "lavanda", INK, WHITE, 7, .1) + washi(114.5, 194, 25, 7, -4, c, "rayas") + foot(m)


def polaroid(x, y, w, h, c, ang, label=""):
    s = f'<g transform="rotate({ang} {x + w / 2} {y + h / 2})"><rect x="{x + .6}" y="{y + .8}" width="{w}" height="{h}" fill="#8a7468" opacity=".16"/><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#fffefd" stroke="#d9cfc7" stroke-width=".22"/><rect x="{x + 3.5}" y="{y + 3.5}" width="{w - 7}" height="{h - 16}" fill="{c}" opacity=".22"/>'
    return s + (t(x + w / 2, y + h - 5, label, 3.9, a="middle", c=SOFT, mw=w - 5) if label else "") + "</g>"


def mes_c(m):
    k, n = KEYS[m % 6], f"m{m + 1}"
    c, d, bg = MK[k], DP[k], V.Z.D.PAL[k][1]
    r_ = len(GRID[m])
    s = big(50, 31, MES[m], 23, d, mw=78) + frame(14, 43, 62, 50, 3, d, .3) + cal(m, 21, 50.5, 8, 40 / (r_ + .4), 3.8)
    s += tag(86, 49, "me gustaría|j'aimerais", c, 3)
    for j in range(5):
        s += t(87, 58.8 + 8.4 * j, "•", 4.4, c=d) + rule(f"{n}_gustaria{j + 1}", "Me gustaría|J'aimerais", 91, 59.8 + 8.4 * j, 43, j)
    s += torn(13, 100, 63, 62, bg, 3, -1) + big(40, 112.5, "este mes|ce mois-ci", 10.5, d, mw=46)
    for j in range(5):
        s += frame(18.5, 118.5 + 8.6 * j, 3.4, 3.4, j, INK, .26) + F(f"{n}_mes{j + 1}_x", "Hecho (x)|Fait (x)", 18, 117.8 + 8.6 * j, 4.4, 4.8, 10, box=True) + rule(f"{n}_mes{j + 1}", "Este mes|Ce mois-ci", 25, 122.6 + 8.6 * j, 46, j, "#9c918a")
    s += washi(20, 160.5, 21, 6.5, -6, MK[KEYS[(m + 3) % 6]], "puntos") + polaroid(84, 104, 49, 57, c, 3, "una foto, un dibujo…|une photo, un dessin…") + washi(107, 104, 20, 6, -3, MK["nor"], "puntos")
    s += torn(14, 169, 60, 29, V.Z.D.PAL[KEYS[(m + 3) % 6]][1], 5, .8) + tag(18, 176.5, "recordatorio|pour me rappeler", MK[KEYS[(m + 3) % 6]], 9, 3.6, 48) + F(f"{n}_recordatorio", "Un recordatorio amable|Un rappel doux", 18, 179, 52, 16, 11, True)
    s += tag(82, 173, "notas|notes", c, 12) + F(f"{n}_notas", "Notas|Notes", 82, 176, 33, 21, 9.5, True)
    return s + branch(127, 200, -96, 32, ("lavanda", "euca", "olivo", "gyp")[m % 4], INK, WHITE, 3, .1) + branch(129, 200, -78, 25, "lavanda", INK, WHITE, 4, .2) + foot(m)


def ventanas(m):
    k, n, N = KEYS[(m + 4) % 6], f"m{m + 1}", calendar.monthrange(Y, m + 1)[1]
    s = marker(22, 21, 104, 7, MK[k], 3, -1) + big(74, 28, "mis ventanas|mes fenêtres", 20, mw=112) + t(74, 39, "cada noche, un color, un dibujo, una letra|chaque soir, une couleur, un dessin, une lettre", 4.2, a="middle", mw=112)
    s += line(13, 71, 74, 45, 1, w=.45) + line(74, 45, 135, 71, 2, w=.45) + line(21, 68, 21, 167, 3, w=.4) + line(127, 68, 127, 167, 4, w=.4) + line(14, 167, 134, 167, 5, w=.4)
    for i in range(N):
        x, y = 27.3 + 13.7 * (i % 7), 74 + 18.4 * (i // 7)
        s += ink(f"M{f2(x)} {f2(y + 14)}V{f2(y + 5)}C{f2(x)} {f2(y - 1)} {f2(x + 10.4)} {f2(y - 1)} {f2(x + 10.4)} {f2(y + 5)}V{f2(y + 14)}Z", INK, .27, WHITE) + t(x + 1, y + 13, i + 1, 2.8, c=SOFT) + F(f"{n}_v{i + 1}", f"Ventana {i + 1}|Fenêtre {i + 1}", x + 1.7, y + 2, 7, 8.4, 15, box=True)
    x0 = 27.3 + 13.7 * (N % 7)
    if N > 28:
        s += t((x0 + 122) / 2, 156, "¿cuál quiero recordar?|laquelle ai-je envie de garder ?", 4, a="middle", c=SOFT, mw=120 - x0) + rule(f"{n}_v_recordar", "La que quiero recordar|Celle que je veux garder", x0 + 1, 163.5, 120 - x0, 8)
    s += t(74, 175.5, "mis colores de este mes|mes couleurs de ce mois", 4, "N", a="middle")
    for j in range(6):
        x, y = 18 + 40 * (j % 3), 184 + 10 * (j // 3)
        s += ring(x, y, 2.9, j) + F(f"{n}_c{j + 1}", "Letra|Lettre", x - 2.6, y - 2.8, 5.2, 5.4, 10, box=True) + rule(f"{n}_c{j + 1}_t", "Cómo estuve|Comment j'étais", x + 5, y + 2.4, 29, j)
    return s + foot(m)


def gestos(m):
    n, N = f"m{m + 1}", calendar.monthrange(Y, m + 1)[1]
    k0 = KEYS[(m + 5) % 6]
    s = marker(14, 21, 58, 6.5, MK[k0], 2, -1) + big(43, 27, "mis gestos|mes gestes", 15, mw=58) + t(43, 36.4, "pequeños y a mi manera|petits et à ma façon", 3.7, a="middle", mw=56)
    G = GRID[m]
    dy = 6 if len(G) < 6 else 5.1
    for i, (cx, cy) in enumerate(((40, 70), (107, 46), (40, 123), (107, 101), (40, 178), (107, 156))):
        k, R = KEYS[i], 23.5
        s += ring(cx, cy, R, i, DP[k], .32, -36, 208) + blob(cx - 16.5, cy - 17.5, 6.2, MK[k], i, .8) + icon(i, cx - 16.5, cy - 17.5, 7.2) + rule(f"{n}_g{i + 1}", "Mi gesto|Mon geste", cx - 8.5, cy - 16.8, 29, i, DP[k], 10)
        for r, w in enumerate(G):
            for j, d in enumerate(w):
                if d:
                    x, y = cx - 15.6 + 5.2 * j, cy - 9 + dy * r
                    s += t(x, y, d, 3.5, a="middle") + F(f"{n}_g{i + 1}_{d}", f"Día {d} (x)|Jour {d} (x)", x - 2.5, y - 3.9, 5, 5, 13, box=True)
    s += marker(79, 188.4, 56, 5.4, MK["ango"], 6, -1) + marker(84, 194.8, 46, 5.2, MK["ango"], 7, -1, .5) + t(107, 192.5, "un hueco en blanco|un jour en blanc", 4.2, a="middle") + t(107, 198.8, "no rompe nada|n'abîme rien", 4.2, a="middle")
    return s + foot(m)


def libre(m=None, inv=None):
    """Page vraiment libre : aucun champ, pour pouvoir dessiner au stylet."""
    return (t(74, 198, inv, 4.1, c=SOFT, a="middle", mw=110) if inv else "") + foot(m)


# ---------- semaines ----------
def otro(d, m):
    """Le mois, quand le jour n'appartient pas à celui du chapitre."""
    return "" if d.month == m + 1 else " · " + T_(MES[d.month - 1])[:4 if LG == "fr" else 3]


def day(x, y, d, name, c, w, n, h, size=10):
    """Bandeau de marqueur, numéro, et place pour écrire."""
    num = f"{d.day:02}"
    return marker(x, y - 4.6, w, 6, c, d.day, -1, .72) + t(x + 2.5, y + 1.6, num, 9.6, ex=f'stroke="{INK}" stroke-width=".14"') + t(x + 14.5, y - .2, T_(name) + otro(d, MM), 3.7, "N", ex='letter-spacing=".3"') + F(f"{n}_{d.isoformat()}", name, x, y + 3, w, h, size, True)


def ask(m, w):
    return star(17, 196.6, 1.1, SOFT) + t(74, 198, X.MESES[m][1][w], 4.1, c=SOFT, a="middle", mw=108) + star(131, 196.6, 1.1, SOFT)


def sem(m, w, side):
    global MM
    MM = m
    mon = WEEKS[m][w]
    D_ = [mon + dt.timedelta(i) for i in range(7)]
    n, lay = f"s{mon.isoformat()}", (sum(len(z) for z in WEEKS[:m]) + w) % 3
    col = lambda i: MK[KEYS[(m + i) % 6]]
    c = col(0)
    num = mon.isocalendar()[1]
    rng = f"{D_[0].day} {T_(MES[D_[0].month - 1])[:4 if LG == 'fr' else 3]} – {D_[6].day} {T_(MES[D_[6].month - 1])[:4 if LG == 'fr' else 3]}"
    hi = next(r for r, z in enumerate(GRID[m]) if D_[3].day in z) if D_[3].month == m + 1 else 0
    if lay == 0 and side == 0:
        s = big(38, 31, MES[m], 19, mw=54) + cal(m, 17, 44, 6, 6, 3.4, hi, col(1)) + big(36, 104, "sueño|sommeil", 16.5, mw=50)
        s += line(22, 116, 22, 170, 1) + line(22, 170, 66, 170, 2) + "".join(t(18.8, 171 - 5 * j, j + 2, 3.2, c=SOFT, a="middle") for j in range(1, 11))
        for j, a in enumerate("LMXJVSD" if LG == "es" else "LMMJVSD"):
            s += t(27 + 5.8 * j, 175.5, a, 3.4, a="middle") + F(f"{n}_sueno{j + 1}", "Horas de sueño|Heures de sommeil", 24.2 + 5.8 * j, 177, 5.6, 5.4, 8)
        s += t(44, 188, "sin perseguir un número|sans courir après un chiffre", 3.6, c=SOFT, a="middle", mw=56)
        return s + "".join(day(78, 28 + 58 * i, D_[i], DIA[i], col(i), 58, n, 47) for i in range(3)) + foot(m)
    if lay == 0:
        s = "".join(day(12, y, D_[3 + i], DIA[3 + i], col(3 + i), 58, n, h) for i, (y, h) in enumerate(((28, 34), (72, 34), (116, 28), (154, 28))))
        s += big(108, 31, "notas|notes", 16.5) + "".join(blob(83, 44.5 + 12 * j, 2.5, MK[KEYS[j]], j, .85) + rule(f"{n}_nota{j + 1}", "Nota|Note", 88, 46.8 + 12 * j, 47, j) for j in range(6))
        s += marker(79, 126, 57, 6.6, c, 5, -1.5, .75) + big(107.5, 131.6, "semana que viene|semaine prochaine", 7.4, mw=52)
        s += "".join(ring(82, 141 + 8.5 * j, .65, j, w=.27) + rule(f"{n}_viene{j + 1}", "La semana que viene|La semaine prochaine", 85, 143 + 8.5 * j, 50, j) for j in range(3))
        return s + branch(134, 192, -128, 27, ("olivo", "gyp", "euca", "lavanda")[w % 4], INK, WHITE, 9 + w, .3, .95) + ask(m, w) + foot(m)
    if lay == 1 and side == 0:
        s = big(16, 25, f"semana {num}|semaine {num}", 15, a="start", mw=70) + t(134, 24, rng, 4.2, "N", a="end")
        for i in range(4):
            y = 33 + 41 * i
            s += frame(14, y, 120, 37, i + w, gap=(16, 54)) + marker(17, y - 2.6, 36, 6, col(i), i, -.8, .78) + t(20, y + 2.6, D_[i].day, 6.6, ex=f'stroke="{INK}" stroke-width=".1"') + t(29, y + 2, T_(DIA[i]) + otro(D_[i], m), 3.7, "N", mw=23) + F(f"{n}_{D_[i].isoformat()}", DIA[i], 17, y + 5.5, 114, 30, 10.5, True)
        return s + foot(m)
    if lay == 1:
        s = ""
        for i in range(4, 7):
            y = 20 + 41 * (i - 4)
            s += frame(14, y, 120, 37, i + w, gap=(16, 54)) + marker(17, y - 2.6, 36, 6, col(i), i, -.8, .78) + t(20, y + 2.6, D_[i].day, 6.6, ex=f'stroke="{INK}" stroke-width=".1"') + t(29, y + 2, T_(DIA[i]) + otro(D_[i], m), 3.7, "N", mw=23) + F(f"{n}_{D_[i].isoformat()}", DIA[i], 17, y + 5.5, 114, 30, 10.5, True)
        s += polaroid(18, 143, 46, 46, c, -2.5) + washi(41, 143, 20, 5.6, 2, col(3), "rayas") + tag(74, 150, "me hizo bien|ça m'a fait du bien", c, 5, mw=58)
        s += "".join(ring(76, 160 + 8.5 * j, .65, j, w=.27) + rule(f"{n}_bien{j + 1}", "Me hizo bien|Ça m'a fait du bien", 79, 162 + 8.5 * j, 54, j) for j in range(4))
        return s + ask(m, w) + foot(m)
    def bigd(x, y, i, w_, h):
        a, z = D_[i].day, T_(DIA[i])
        x1 = x + wid(str(a), "N", 15) + 3
        o = t(x, y + 2.6, a, 15, "N", col(i), ex=f'stroke="{col(i)}" stroke-width=".9"') + big(x1, y, z, 7.6, a="start") + t(x + w_, y - 2, otro(D_[i], m)[3:], 3.4, "N", SOFT, "end")
        return o + line(x1 + wid(z, "L", 7.6) + 2, y + .3, x + w_, y + .1, i, w=.27) + F(f"{n}_{D_[i].isoformat()}", DIA[i], x, y + 6, w_, h, 10, True)
    if side == 0:
        return big(16, 25, f"semana {num}|semaine {num}", 15, a="start", mw=70) + t(134, 24, rng, 4.2, "N", a="end") + "".join(bigd(14 + 63 * (i % 2), 50 + 80 * (i // 2), i, 57, 62) for i in range(4)) + foot(m)
    s = bigd(14, 30, 4, 57, 62) + bigd(77, 30, 5, 57, 62) + bigd(14, 114, 6, 57, 68)
    s += torn(76, 104, 59, 56, V.Z.D.PAL[KEYS[m % 6]][1], w, 1) + tag(80, 112, "quiero recordar|je veux garder", c, 4, 3.8, 50) + F(f"{n}_recordar", "Quiero recordar|Je veux garder", 80, 116, 51, 41, 10.5, True)
    return s + washi(106, 104, 20, 5.6, -3, col(3), "puntos") + branch(133, 191, -140, 28, ("euca", "olivo", "lavanda", "gyp")[w % 4], INK, WHITE, 3 + w, .35, .9) + ask(m, w) + foot(m)


# ---------- casitas et fin ----------
def cuatro(name, L, c, y0=54):
    s = ""
    for j, a in enumerate(L):
        x, y = 14 + 63 * (j % 2), y0 + 74 * (j // 2)
        s += tag(x, y, a, c[j], j, 3.9, 58) + F(f"{name}_{j + 1}", a, x, y + 4, 57, 62, 10.5, True)
    return s


def casa(j):
    a, sub, L = X.CASA[j]
    k = KEYS[j]
    s = blob(24, 23, 8.5, MK[k], j, .75) + icon(j, 24, 23, 10.5) + big(38, 28, NAMES[j], 20, DP[k], a="start") + t(134, 27, a, 4.6, "N", a="end", mw=60) + t(74, 41, sub, 4.2, c=SOFT, a="middle", mw=120)
    return s + cuatro(f"casa{j + 1}", L, [MK[k]] * 4) + foot()


def fin():
    s = marker(20, 21, 108, 7, MK["soi"], 3, -1) + big(74, 28, X.FIN[0], 18, mw=112) + t(74, 41, "Vuelve atrás, mira, quédate con lo que importa.|Reviens en arrière, regarde, garde ce qui compte.", 4.2, c=SOFT, a="middle", mw=120)
    return s + cuatro("fin", [a.replace("prendre soin maintenant", "prendre soin") for a in X.FIN[2]], [MK[KEYS[i]] for i in (0, 2, 4, 5)]) + foot()


def prueba():
    s = big(74, 25, "pruebo aquí|j'essaie ici", 16, mw=110) + t(74, 41, "Marcadores, plumas, acuarela, pegamento: antes de estrenarlos en otra página.|Feutres, plumes, aquarelle, colle : avant de les utiliser sur une autre page.", 4, c=SOFT, a="middle", mw=122)
    for j in range(15):
        x, y = 14 + 41 * (j % 3), 48 + 15 * (j // 3)
        s += frame(x, y, 13, 9, j, INK, .27) + line(x + 16, y + 8.6, x + 37, y + 8.6, j, "#b9aca4", .2)
    for j, k in enumerate(("olivo", "euca", "gyp", "lavanda")):
        s += branch(26 + 32 * j, 192, -90, 56, k, INK, WHITE, j, .06, 1.2, .32)
    return s + t(74, 198.5, "y para colorear sin pensar|et pour colorier sans réfléchir", 4, c=SOFT, a="middle") + foot()


def ayuda():
    k = "lie"
    s = marker(18, 21, 112, 7, MK[k], 3, -1) + big(74, 28, "si hoy pesa demasiado|si aujourd'hui pèse trop", 16, mw=114) + t(74, 41, "Pedir ayuda también es un gesto de cuidado.|Demander de l'aide, c'est aussi prendre soin de soi.", 4.4, a="middle", mw=118)
    s += torn(14, 49, 120, 50, V.Z.D.PAL[k][1], 3) + t(74, 60, "Si estás en peligro o piensas en hacerte daño, llama ahora.|Si tu es en danger ou si tu penses à te faire du mal, appelle.", 4.3, "N", a="middle", mw=112)
    N = [[("024", "España, conducta suicida"), ("3114", "Francia, suicidio"), ("112", "emergencias, Unión Europea")], [("3114", "prévention du suicide, France"), ("15", "SAMU, France"), ("112", "urgences, Union européenne")]][LG == "fr"]
    s += "".join(t(35 + 39 * j, 77, a, 11, "N", DP[k], "middle") + t(35 + 39 * j, 84, z, 3.8, a="middle", mw=36) for j, (a, z) in enumerate(N))
    s += t(74, 94, "¿Otro país? Busca hoy tu número local y anótalo aquí.|Un autre pays ? Cherche ton numéro local et note-le ici.", 3.9, c=SOFT, a="middle", mw=112)
    s += tag(14, 112, "a quién puedo llamar|qui je peux appeler", MK["ango"], 4)
    for j in range(4):
        s += rule(f"ayuda_n{j + 1}", "Nombre|Nom", 16, 123 + 8.5 * j, 66, j) + rule(f"ayuda_t{j + 1}", "Teléfono|Téléphone", 88, 123 + 8.5 * j, 45, j + 5)
    return s + tag(14, 162, "lo que me ayuda a pasar una hora difícil|ce qui m'aide à traverser une heure difficile", MK["valo"], 6, mw=110) + F("ayuda_hora", "Lo que me ayuda|Ce qui m'aide", 14, 166, 120, 33, 10.5, True) + foot()


def book():
    L = [cover, tuyo, clave, lambda: year(0), lambda: year(1), indice]
    for m in range(12):
        L += [lambda m=m: portada(m), lambda m=m: (mes_a, mes_b, mes_c)[m % 3](m), lambda m=m: ventanas(m), lambda m=m: gestos(m), lambda m=m: libre(m, INV[m])]
        L += [lambda m=m, w=w, z=z: sem(m, w, z) for w in range(len(WEEKS[m])) for z in (0, 1)] + [lambda m=m: libre(m)]
    for j in range(6):
        L += [lambda j=j: casa(j), libre]
    return L + [fin, prueba, libre, ayuda]


JS = """const{chromium}=require('playwright');(async()=>{const T=process.argv[2],b=await chromium.launch();
await Promise.all(process.argv.slice(3).map(async v=>{const p=await b.newPage();await p.goto('file://'+T+'/'+v+'.html');await p.evaluate(()=>document.fonts.ready);
const o=await p.evaluate(()=>[...document.querySelectorAll('svg.p')].flatMap((s,n)=>{const S=s.getBoundingClientRect(),k=148/S.width;return[...s.querySelectorAll('text')].map(t=>{const r=t.getBoundingClientRect();return[n+1,t.textContent.slice(0,40),+((r.left-S.left)*k).toFixed(1),+((r.right-S.left)*k).toFixed(1)]}).filter(t=>t[2]<8.5||t[3]>139.5)}));
console.log(v,'hors marge:',JSON.stringify(o.slice(0,12)));await p.pdf({path:T+'/'+v+'.pdf',preferCSSPageSize:true,printBackground:true,timeout:0})}));await b.close()})()"""
CSS = "@page{size:148mm 210mm;margin:0}body{margin:0;-webkit-print-color-adjust:exact}svg.p{display:block;width:148mm;height:210mm;break-after:page}svg.p:last-child{break-after:auto}" + "".join(f"@font-face{{font-family:{k};src:url(file://{HERE}/fonts/{v}-latin-400-normal.woff2)}}" for k, v in FONT.items())


def stamp(w, bg):
    """Papier à points : un seul dessin, partagé par toutes les pages (fichier dix fois plus léger)."""
    from pypdf import PdfReader
    from pypdf.generic import ArrayObject, DecodedStreamObject, DictionaryObject, NameObject as N
    p = PdfReader(bg).pages[0]
    x = DecodedStreamObject()
    x.set_data(p.get_contents().get_data())
    x.update({N("/Type"): N("/XObject"), N("/Subtype"): N("/Form"), N("/BBox"): p.mediabox, N("/Resources"): p["/Resources"].get_object().clone(w)})
    ref = w._add_object(x.flate_encode())
    d = DecodedStreamObject()
    d.set_data(b"q /CasitaBg Do Q\n")
    d = w._add_object(d)
    for g in w.pages:
        r = g["/Resources"].get_object()
        if "/XObject" not in r:
            r[N("/XObject")] = DictionaryObject()
        r["/XObject"].get_object()[N("/CasitaBg")] = ref
        c = g.raw_get("/Contents")
        c = list(c.get_object()) if isinstance(c.get_object(), ArrayObject) else [c]
        g[N("/Contents")] = ArrayObject([d] + c)


if __name__ == "__main__":
    os.makedirs(b.OUT, exist_ok=True)
    assert TOTAL == 200 and all(s % 2 for s in START), (TOTAL, START)
    data, page = {}, lambda i, z: f'<!doctype html><html lang="{i}"><meta charset="utf-8"><title>Casita</title><style>{CSS}</style>{z}'
    dots = "".join(f"M4 {5 * j}h140.1" for j in range(1, 42))
    for v, col in (("bg_web", '<rect width="148" height="210" fill="#fcf9f5"/>'), ("bg_print", "")):
        open(f"{b.TMP}/{v}.html", "w").write(page("es", f'<svg class="p" viewBox="0 0 148 210">{col}<path d="{dots}" stroke="#a99b91" stroke-width=".42" stroke-linecap="round" stroke-dasharray="0 5" opacity=".8"/></svg>'))
    for v in b.NAMES:
        LG, WEB, FL, LK, body = b.lang(v), v.startswith("web"), [], [], ""
        for P, f in enumerate(book(), 1):
            body += f'<svg class="p" viewBox="0 0 148 210">{f()}</svg>'
        assert P == 200, P
        open(f"{b.TMP}/{v}.html", "w").write(page(LG, b.fr(body) if LG == "fr" else body))
        data[v] = (FL, LK)
    open(f"{b.TMP}/r.js", "w").write(JS)
    subprocess.run(["node", f"{b.TMP}/r.js", b.TMP, "bg_web", "bg_print", *b.NAMES], check=True)
    from pypdf import PdfWriter
    from pypdf.annotations import Link
    from pypdf.generic import Fit
    os.makedirs(f"{b.TMP}/h/fonts", exist_ok=True)     # le texte tapé prend lui aussi l'écriture à la main
    shutil.copy(f"{HERE}/fonts/mynerve-latin-400-normal.woff2", f"{b.TMP}/h/fonts/dm-sans-latin-400-normal.woff2")
    b.HERE = f"{b.TMP}/h"
    for v, (fl, lk) in data.items():
        LG = b.lang(v)
        w = PdfWriter(clone_from=f"{b.TMP}/{v}.pdf")
        assert len(w.pages) == 200, len(w.pages)
        stamp(w, f"{b.TMP}/bg_{v.split('_')[0]}.pdf")
        if v.startswith("web"):
            H, k = float(w.pages[0].mediabox.height), b.MM
            for p, x, y, ww, h, to in lk:
                w.add_annotation(p, Link(rect=(x * k, H - (y + h) * k, (x + ww) * k, H - y * k), target_page_index=to, fit=Fit.fit()))
            for a, to in [(str(Y), 4), (T_("índice|index"), 6)] + [(T_(MES[m]), START[m]) for m in range(12)] + [(NAMES[j], HOUSE + 2 * j) for j in range(6)] + [(T_("ayuda|aide"), 200)]:
                w.add_outline_item(a, to - 1)
            w.write(f"{b.TMP}/{v}.pdf")
            b.interactive(fl, v)
        else:
            b.meta(w, v, T_(" (para imprimir)| (à imprimer)"))
            w.write(f"{b.OUT}/{b.NAMES[v]}")
        print(b.NAMES[v], len(fl) if v.startswith("web") else 0, "champs", round(os.path.getsize(f"{b.OUT}/{b.NAMES[v]}") / 1e6, 2), "Mo")
