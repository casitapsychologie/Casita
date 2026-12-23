# -*- coding: utf-8 -*-
"""Bullet journal Casita complet, 152 pages A5, ES + FR : python3 build.py -> final/*.pdf
Interactif : liens et champs texte ; à imprimer : fond blanc."""
import importlib.util, json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault("CARNET_TMP", tempfile.mkdtemp())


def load(name, path):
    s = importlib.util.spec_from_file_location(name, f"{HERE}/{path}")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


V, X, b = load("muestra", "muestra.py"), load("textos", "textos.py"), load("cadeau", "../cadeau/src/build.py")
PAL, KEYS, NAMES, icon, ln, rr, sg, INK, SOFT = V.PAL, V.KEYS, V.NAMES, V.icon, V.ln, V.rr, V.sg, V.INK, V.SOFT
b.OUT = f"{HERE}/final"
b.NAMES = {"web_es": "Casita_Bullet-journal_ES_interactivo.pdf", "print_es": "Casita_Bullet-journal_ES_para-imprimir.pdf",
           "web": "Casita_Bullet-journal_FR_interactif.pdf", "print": "Casita_Bullet-journal_FR_a-imprimer.pdf"}
b.TITLE = {"es": "Bullet journal Casita", "fr": "Bullet journal Casita"}
b.SUBJECT = {"es": "Un lugar para escucharte, no una lista para rendir más.", "fr": "Un lieu pour t'écouter, pas une liste pour en faire plus."}
LG, WEB, P, FL, LK = "es", True, 0, [], []
FIRST, PER = 7, 10                                 # premier mois, pages par mois
HOUSE = FIRST + 12 * PER                           # première page des casitas (4 pages chacune)
LAST = HOUSE + 24
pm = lambda m, k=0: FIRST + PER * m + k            # k : 0 mois, 1 fenêtres, 2 gestes, 3-7 semaines, 8 libre, 9 porte
T_ = lambda s: s.split("|")[0 if LG == "es" else -1]


def t(x, y, s, size=3, f="M", c=INK, a="start", extra="", mw=0):
    s = T_(s) if "|" in str(s) else str(s)
    return V.t(x, y, s, size, f, c, a, extra + (f' data-mw="{mw}"' if mw else ""))


def cap(x, y, s, c, a="start", size=2.25, mw=0):
    return t(x, y, T_(s).upper() if "|" in s else s.upper(), size, "B", c, a, 'letter-spacing=".28"', mw)


def dots(x, y, w, h, c):
    return f'<path fill="none" stroke="{c}" stroke-opacity=".55" stroke-width=".52" stroke-linecap="round" stroke-dasharray="0 5" d="' + "".join(f"M{x} {y + 5 * j}h{w + .1}" for j in range(int(h / 5 + .01) + 1)) + '"/>'


def F(name, tip, x, y, w, h, size=9, multi=False, box=False):
    d = dict(p=P - 1, x=x, y=y, w=w, h=h, f=name, tip=T_(tip) if "|" in tip else tip, size=str(size), multi=str(int(multi)))
    FL.append({**d, "box": "1"} if box else d)
    return ""


def K(x, y, w, h, page):
    LK.append((P - 1, x, y, w, h, page - 1))
    return ""


def head(i, a, bb, sub="", y=21):
    c = PAL[KEYS[i]][0]
    s = f'<text x="14.600" y="{y}" data-mw="{120}"><tspan font-family="S" font-size="8.500" fill="{c}">{T_(a)}</tspan><tspan font-family="C" font-size="9" fill="{INK}" dx="1.800">{T_(bb)}</tspan></text>'
    return s + (t(14, y + 6.5, sub, 4.1, "CI", SOFT, mw=120) if sub else "")


def strap(m, i):
    """Bandeau du mois : le nom, écrit une fois, se recopie sur les dix pages."""
    c, _, mm, d = PAL[KEYS[i]]
    K(13, 7, 14, 5, pm(m))
    F(f"mes_{m + 1}", f"Nombre del mes {m + 1}|Nom du mois {m + 1}", 28, 6.6, 34, 5, 8.5)
    return cap(14, 10.5, f"mes {m + 1}|mois {m + 1}", d) + ln(28, 11.4, 34, mm)


def foot(i, m=None):
    s = ""
    for j in range(6):
        x = 74 + (j - 2.5) * 10
        if j == i:
            s += f'<circle cx="{x}" cy="200" r="3.800" fill="{PAL[KEYS[j]][1]}"/>'
        s += f'<g opacity="{1 if j == i else .5}">{icon(j, x, 200, 4.6, 2)}</g>' + K(x - 4.5, 195.8, 9, 8.4, HOUSE + 4 * j)
    if WEB:
        s += t(14, 201, "índice|index", 2.6, "M", SOFT) + K(12.5, 197, 12, 6, 4) + t(26, 201, "año|année", 2.6, "M", SOFT) + K(24.7, 197, 11, 6, 5)
    return s + t(134, 201, P, 2.6, "M", SOFT, "end")


def writing(name, tip, x, y, w, h, c, m, kind="dots", size=9.5):
    """Zone d'écriture : pointillés, plus un champ texte dans la version interactive."""
    F(name, tip, x - 2, y - 4.4, w + 4, h + 5.4, size, True)
    return dots(x, y, w, h, c)


def cover():
    s = V.cover().replace(V.dots(14, 15, 120, 180, "#c98080"), dots(14, 15, 120, 180, "#c98080"))
    for a, z in (("Un lugar para escucharte,", "Un lieu pour t'écouter,"), ("no una lista para rendir más.", "pas une liste pour en faire plus.")):
        s = s.replace(a, a if LG == "es" else z)
    F("nombre", "Tu nombre|Ton prénom", 52, 141.5, 44, 6.4, 11)
    return s if WEB else s.replace('fill="url(#g)"', 'fill="#fff"')


def bienvenida():
    c, bg, m, d = PAL[KEYS[0]]
    s = head(0, "bienvenida|bienvenue", "a tu casa|chez toi", "Este cuaderno no te pide hacer más. Te ayuda a escucharte mejor.|Ce carnet ne te demande pas d'en faire plus. Il t'aide à t'écouter.")
    L = [("Empieza cualquier día|Commence n'importe quel jour", "No lleva fechas. Tu primer mes es hoy, no en enero.|Il n'a pas de dates. Ton premier mois commence aujourd'hui."),
         ("Cada mes, diez páginas|Chaque mois, dix pages", "Mes, ventanas, gestos, cinco semanas, una hoja libre y la puerta.|Mois, fenêtres, gestes, cinq semaines, une page libre et la porte."),
         ("Las seis casitas|Les six casitas", "Al final, cada casita tiene su tema y tres hojas de puntos libres.|À la fin, chaque casita a son thème et trois pages à points libres."),
         ("Deja huecos|Laisse des blancs", "Un día vacío no es un fracaso. Vuelve cuando puedas, sin ponerte al día.|Un jour vide n'est pas un échec. Reviens quand tu peux, sans rien rattraper.")]
    L.append(("Guarda lo que escribes|Enregistre ce que tu écris", "Guarda el PDF después de escribir. Tus palabras se quedan en tu dispositivo.|Enregistre le PDF après avoir écrit. Tes mots restent sur ton appareil.") if WEB else
             ("Imprime a tu manera|Imprime à ta façon", "Todo el cuaderno, o solo las diez páginas de un mes. En hojas A5, o dos páginas por hoja A4.|Tout le carnet, ou seulement les dix pages d'un mois. En A5, ou deux pages par feuille A4."))
    for j, (a, z) in enumerate(L):
        y = 34 + 25.3 * j
        s += rr(14, y, 120, 23, "#fff", m) + f'<circle cx="25" cy="{y + 11.5}" r="5.500" fill="{bg}"/>' + t(25, y + 13.7, j + 1, 6.2, "C", d, "middle") + t(36, y + 9.6, a, 5.6, "C", d, mw=95)
        w, out = T_(z).split(". ", 1), y + 14.6
        for q in w:
            s += t(36, out, q.rstrip(".") + ".", 2.85, "M", SOFT, mw=95)
            out += 4.1
    s += rr(14, 161.5, 120, 31, bg) + t(74, 172, "No tienes que habitar todas las habitaciones a la vez.|Tu n'as pas à habiter toutes les pièces à la fois.", 5.4, "S", d, "middle", mw=112)
    s += t(74, 180, "Este cuaderno acompaña, no sustituye a una terapia.|Ce carnet accompagne, il ne remplace pas une thérapie.", 4, "CI", SOFT, "middle", mw=112) + t(74, 186, "Si un día pesa demasiado, ve a la última página.|Si un jour pèse trop lourd, va à la dernière page.", 4, "CI", SOFT, "middle", mw=112)
    K(14, 182, 120, 6, LAST + 1)
    return s + foot(0)


def clave():
    c, bg, m, d = PAL[KEYS[0]]
    s = head(0, "mi clave|ma clé", "ocho signos|huit signes", "Escribe corto. Un signo, unas palabras, y listo.|Écris court. Un signe, quelques mots, et voilà.")
    L = [("todo", "Por hacer|À faire", "Una cosa concreta.|Une chose concrète."), ("done", "Hecho|Fait", "También cuenta lo pequeño.|Le petit compte aussi."), ("move", "Lo muevo|Je déplace", "A otro día, sin culpa.|À un autre jour, sans culpabilité."), ("free", "Lo suelto|Je lâche", "Ya no me toca o ya no importa.|Ce n'est plus à moi, ou plus important."),
         ("date", "Cita|Rendez-vous", "Con alguien, o conmigo.|Avec quelqu'un, ou avec moi."), ("note", "Nota|Note", "Algo que quiero recordar.|Une chose à retenir."), ("feel", "Emoción|Émotion", "Lo que siento, con su nombre.|Ce que je ressens, avec son nom."), ("home", "Casita|Casita", "Un gesto que me cuidó.|Un geste qui m'a fait du bien.")]
    for j, (k, a, z) in enumerate(L):
        x, y = 14 + 61 * (j % 2), 34 + 19 * (j // 2)
        s += rr(x, y, 59, 16.5, "#fff", m) + f'<circle cx="{x + 8}" cy="{y + 8.25}" r="5" fill="{bg}"/>' + sg(k, x + 8, y + 8.25, d, 1.9) + t(x + 15, y + 7.6, a, 4.7, "C") + t(x + 15, y + 12, z, 2.4, "M", SOFT, mw=43)
    s += rr(14, 113, 120, 40, bg) + cap(20, 121, "Un ejemplo|Un exemple", d)
    for j, (k, a) in enumerate([("done", "Llamar al dentista|Appeler le dentiste"), ("feel", "Inquietud antes de la reunión, 6/10|Inquiétude avant la réunion, 6/10"), ("home", "Diez minutos caminando sin el teléfono|Dix minutes de marche sans téléphone"), ("move", "Ordenar los papeles: el sábado|Trier les papiers : samedi")]):
        s += sg(k, 22, 128 + 6.3 * j, d, 1.3) + t(27, 129 + 6.3 * j, a, 4.6, "S")
    s += cap(14, 163, "Mis propios signos|Mes signes à moi", d)
    for j in range(6):
        x, y = 14 + 41 * (j % 3), 168 + 12 * (j // 3)
        s += f'<circle cx="{x + 3.500}" cy="{y + 3.500}" r="3.300" fill="#fff" stroke="{m}" stroke-width=".25"/>' + ln(x + 9, y + 6.5, 28, m)
        F(f"signo_{j + 1}", "Tu signo|Ton signe", x + .6, y + .4, 5.8, 5.8, 9, box=True)
        F(f"signo_{j + 1}_texto", "Lo que significa|Ce qu'il veut dire", x + 9, y + .6, 28, 5.6, 8.5)
    return s + foot(0)


def plano():
    s = head(1, "mi índice|mon index", "el plano de la casa|le plan de la maison", "Seis casitas, seis colores. Anota la página y vuelve cuando quieras.|Six casitas, six couleurs. Note la page et reviens quand tu veux.")
    for j in range(6):
        p, h0 = PAL[KEYS[j]], HOUSE + 4 * j
        x, y = 14 + 61 * (j % 2), 34 + 51.5 * (j // 2)
        s += rr(x, y, 59, 49, "#fff", p[2]) + f'<path d="M{x} {y + 14}V{y + 2.5}a2.500 2.500 0 0 1 2.500 -2.500H{x + 56.5}a2.500 2.500 0 0 1 2.500 2.500V{y + 14}Z" fill="{p[1]}"/>' + icon(j, x + 8.5, y + 7, 7.5, 2)
        s += t(x + 15, y + 6.9, NAMES[j], 5.4, "C", p[3]) + t(x + 15, y + 11, X.TEMA[j], 2.6, "M", SOFT, mw=42)
        K(x, y, 59, 14, h0)
        for k in range(5):
            yy = y + 21 + 6 * k
            s += ln(x + 4, yy, 41, p[2]) + ln(x + 48, yy, 7, p[2])
            if k < 2:
                pg = h0 + k
                s += t(x + 4, yy - 1.3, T_(X.CASA[j][0]) if not k else "tres hojas libres|trois pages libres", 2.8, "M", INK, mw=41) + t(x + 51.5, yy - 1.3, pg, 2.8, "M", p[3], "middle")
                K(x + 4, yy - 5, 51, 5.4, pg)
            else:
                F(f"indice_{j + 1}_{k}", f"{NAMES[j]}: tema|{NAMES[j]} : sujet", x + 4, yy - 5, 41, 5, 8.5)
                F(f"indice_{j + 1}_{k}_p", "Página|Page", x + 48, yy - 5, 7, 5, 8.5)
    return s + foot(1)


def ano():
    s = head(4, "mi año|mon année", "doce puertas|douze portes", "Escribe el nombre de cada mes, empezando por el tuyo.|Écris le nom de chaque mois, en commençant par le tien.")
    for m in range(12):
        c, bg, mm, d = PAL[KEYS[X.MESES[m][0]]]
        x, y = 14 + 40.66 * (m % 3), 34 + 40 * (m // 3)
        s += rr(x, y, 38.66, 38, "#fff", mm) + f'<circle cx="{x + 7}" cy="{y + 7}" r="4.300" fill="{bg}"/>' + t(x + 7, y + 8.7, m + 1, 4.8, "C", d, "middle") + ln(x + 13.5, y + 9.5, 21.5, mm) + K(x + 2.5, y + 2.5, 9, 9, pm(m))
        F(f"mes_{m + 1}", f"Nombre del mes {m + 1}|Nom du mois {m + 1}", x + 13.5, y + 4.2, 21.5, 5.2, 8.5)
        for q, (a, k) in enumerate((("mes|mois", 0), ("ventanas|fenêtres", 1), ("gestos|gestes", 2), ("puerta|porte", 9))):
            xx, yy = x + 3.2 + 15.2 * (q % 2), y + 17.3 + 6 * (q // 2)
            s += t(xx, yy, a, 2.45, "M", INK) + t(xx + (13.4 if q % 2 == 0 else 17.6), yy, pm(m, k), 2.3, "M", d, "end") + K(xx - 1, yy - 4, 15 if q % 2 == 0 else 19.5, 5.6, pm(m, k))
        s += t(x + 4, y + 32.6, "sem.", 2.4, "M", SOFT)
        for w in range(5):
            xx = x + 13.5 + 5 * w
            s += f'<circle cx="{xx}" cy="{y + 31.7}" r="2.150" fill="{bg}"/>' + t(xx, y + 32.6, w + 1, 2.4, "M", d, "middle") + K(xx - 2.5, y + 29, 5, 5.4, pm(m, 3 + w))
    return s + foot(4)


def cuatro(i, name, L, y0=34, h=38, gap=1.9):
    c, bg, m, d = PAL[KEYS[i]]
    s = ""
    for j, a in enumerate(L):
        y = y0 + (h + gap) * j
        s += rr(14, y, 120, h, "#fff", m) + t(20, y + 9, a, 5.6, "C", d, mw=108) + writing(f"{name}_{j + 1}", a, 21.5, y + 16, 105, h - 21, c, m)
    return s


def inicio():
    return head(5, X.INICIO[0], "", X.INICIO[1]) + cuatro(5, "inicio", X.INICIO[2]) + foot(5)


def mes(m):
    i = X.MESES[m][0]
    c, bg, mm, d = PAL[KEYS[i]]
    n = f"m{m + 1}"
    s = strap(m, i) + head(i, "mi mes|mon mois", "de un vistazo|en un coup d'œil", y=24)
    s += rr(14, 31, 70, 162, "#fff", mm)
    for j in range(31):
        y = 36 + 5.1 * j
        s += t(20, y + .9, j + 1, 2.7, "B" if (j + 1) % 7 == 0 else "M", d, "middle") + ln(25, y + 2, 55, mm, .16)
        F(f"{n}_dia{j + 1}", f"Día {j + 1}|Jour {j + 1}", 25, y - 2.9, 55, 4.9, 8)
    for y, h, k, a, z in ((31, 33, None, "La palabra del mes|Le mot du mois", ""), (66, 40, "todo", "Lo importante|L'essentiel", "Tres cosas, no más.|Trois choses, pas plus."), (108, 40, "home", "Lo que me va a cuidar|Ce qui me fera du bien", "Pequeño y posible.|Petit et possible."), (150, 43, "free", "Lo que dejo fuera|Ce que je laisse dehors", "Decir que no también es planear.|Dire non, c'est aussi planifier.")):
        s += rr(88, y, 46, h, "#fff" if k else bg, mm if k else bg) + cap(92, y + 6.5, a, d, size=2.05, mw=41) + (t(92, y + 10.6, z, 3.3, "CI", SOFT, mw=41) if z else "")
        if not k:
            s += ln(93, y + 23, 36, c)
            F(f"{n}_palabra", a, 93, y + 14, 36, 8.6, 13)
        for q in range(3 if k else 0):
            s += sg(k, 94, y + 18.3 + 7.6 * q, c, 1.05) + ln(98, y + 20 + 7.6 * q, 32, mm)
            F(f"{n}_{k}{q + 1}", a, 98, y + 14 + 7.6 * q, 32, 6, 8.5)
    return s + foot(i)


EMO = [("en calma|au calme", "C", 2), ("con energía|en énergie", "E", 4), ("sensible|sensible", "S", 0), ("con peso|lourd", "P|L", 5), ("revuelto|agité", "R|A", 3), ("no sé, y está bien|je ne sais pas", "N", 1)]


def ventanas(m):
    i = X.MESES[m][0]
    c, bg, mm, d = PAL[KEYS[i]]
    s = strap(m, i) + head(i, "mis ventanas|mes fenêtres", "cómo estuve|un mois en couleurs", ("Cada noche, escribe en la ventana la letra que se le parezca.|Chaque soir, écris dans la fenêtre la lettre qui lui ressemble." if WEB else "Cada noche, colorea la ventana con el color que se le parezca.|Chaque soir, colorie la fenêtre avec la couleur qui lui ressemble."), y=24)
    s += f'<path d="M14 62.500L74 37L134 62.500" fill="none" stroke="{d}" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/>' + rr(21, 62.5, 106, 95.5, "#fff", d, 1.5, .4)
    for n in range(31):
        x, y = 27 + 13.9 * (n % 7), 67 + 17.8 * (n // 7)
        s += f'<path d="M{x} {y + 14}V{y + 4}a5 4 0 0 1 10.600 0V{y + 14}Z" fill="{bg if WEB else "#fff"}" stroke="{c}" stroke-width=".28" stroke-linejoin="round"/>' + t(x + 5.3, y + 12.6, n + 1, 2.5, "M", d, "middle")
        F(f"m{m + 1}_ventana{n + 1}", f"Ventana del día {n + 1}|Fenêtre du jour {n + 1}", x + 1.8, y + 1.6, 7, 7.4, 13, box=True)
    s += t(97, 146, "¿Qué ventana|Quelle fenêtre", 4.2, "CI", SOFT, "middle") + t(97, 151, "quiero recordar?|ai-je envie de garder ?", 4.2, "CI", SOFT, "middle") + ln(73, 156, 49, mm)
    F(f"m{m + 1}_recordar", "La ventana que quiero recordar|La fenêtre que je veux garder", 73, 151.8, 49, 4.4, 8)
    for j, (a, l, z) in enumerate(EMO):
        p, x, y = PAL[KEYS[z]], 15 + 41 * (j % 3), 164 + 7.4 * (j // 3)
        s += rr(x, y, 6, 5, p[2], p[0], 1) + t(x + 3, y + 3.6, l, 3, "B", p[3], "middle") + t(x + 8.5, y + 3.5, a, 2.8, "M", INK, mw=31)
    s += t(74, 187.5, "Un mes con muchos colores no es un mes fallido: es un mes vivido.|Un mois de toutes les couleurs n'est pas un mois raté : c'est un mois vécu.", 4, "CI", SOFT, "middle", mw=120)
    return s + foot(i)


IDEAS = ["beber agua al despertar|boire de l'eau au réveil", "tres respiraciones largas|trois longues respirations", "salir a la luz|sortir à la lumière", "escribir a alguien|écrire à quelqu'un", "decir un «no» amable|dire un « non » gentil", "acostarme sin pantalla|me coucher sans écran"]


def gestos(m):
    i = X.MESES[m][0]
    c, bg, mm, d = PAL[KEYS[i]]
    s = strap(m, i) + head(i, "mis gestos|mes gestes", "lo que me sostiene|ce qui me soutient", "Elige pocos. Un hueco en blanco no rompe nada: mañana se sigue.|Choisis-en peu. Un blanc ne casse rien : demain, on continue.", y=24)
    for g in range(6):
        p, y = PAL[KEYS[g]], 43 + 16.6 * g
        s += rr(14, y - 6, 120, 15, "#fff", p[2]) + icon(g, 19, y - 2, 4.6, 2) + ln(17, y + 6, 27, p[2])
        F(f"m{m + 1}_gesto{g + 1}", f"Mi gesto {g + 1}|Mon geste {g + 1}", 17, y + .8, 27, 5.2, 8)
        for q in range(31):
            r = int(q > 15)
            x, yy = 49.5 + 5.35 * (q - 16 * r), y - 2 + 6.6 * r
            s += f'<circle cx="{x:.2f}" cy="{yy:.2f}" r="2.250" fill="{p[1]}" stroke="{p[0]}" stroke-width=".2"/>' + t(f"{x:.2f}", f"{yy + .7:.2f}", q + 1, 1.9, "M", p[3], "middle")
            F(f"m{m + 1}_gesto{g + 1}_{q + 1}", f"Día {q + 1} (x)|Jour {q + 1} (x)", x - 2.5, yy - 2.7, 5, 5.2, 11, box=True)
    s += rr(14, 142, 58, 51, bg) + cap(19, 149.5, "Ideas pequeñas|Petites idées", d)
    for j, a in enumerate(IDEAS):
        s += sg("home", 21, 155.5 + 5.9 * j, c, .95) + t(25, 156.4 + 5.9 * j, a, 2.8, "M", INK, mw=45)
    s += rr(76, 142, 58, 51, "#fff", mm) + cap(81, 149.5, "Lo que he notado|Ce que j'ai remarqué", d, mw=50) + writing(f"m{m + 1}_notado", "Lo que he notado|Ce que j'ai remarqué", 82.5, 157, 45, 30, c, mm)
    return s + foot(i)


DIAS = ["lunes|lundi", "martes|mardi", "miércoles|mercredi", "jueves|jeudi", "viernes|vendredi", "sábado|samedi", "domingo|dimanche"]


def semana(m, w):
    i = X.MESES[m][0]
    c, bg, mm, d = PAL[KEYS[i]]
    n = f"m{m + 1}s{w + 1}"
    s = strap(m, i) + t(134, 10.5, "del … al …|du … au …", 2.4, "M", SOFT, "end") + ln(86, 11.4, 33, mm) + F(f"{n}_fechas", "Del … al …|Du … au …", 86, 6.6, 33, 5, 8.5)
    s += head(i, "semana|semaine", str(w + 1), X.MESES[m][1][w], y=21)
    for j in range(8):
        x, y = 14 + 61 * (j % 2), 31.5 + 40.6 * (j // 2)
        if j < 7:
            s += rr(x, y, 59, 38.6, "#fff", mm) + t(x + 4, y + 7, DIAS[j], 5.2, "S", c)
            if WEB:
                s += t(x + 41, y + 6.6, "energía|énergie", 2.3, "M", SOFT, "end") + rr(x + 42.5, y + 3, 7, 5.2, "#fff", c, 1, .22) + t(x + 51, y + 6.6, "/ 5", 2.5, "M", SOFT)
                F(f"{n}_energia{j + 1}", "Energía, de 1 a 5|Énergie, de 1 à 5", x + 42.5, y + 3, 7, 5.2, 9, box=True)
            else:
                s += "".join(f'<circle cx="{x + 40.5 + 3.5 * z}" cy="{y + 5.400}" r="1.150" fill="none" stroke="{c}" stroke-width=".25"/>' for z in range(5))
            s += writing(f"{n}_dia{j + 1}", DIAS[j], x + 4.5, y + 14, 50, 20, c, mm, size=9)
        else:
            s += rr(x, y, 59, 38.6, bg, bg) + t(x + 4, y + 7.3, "Al cerrar la semana|Pour clore la semaine", 5, "S", d, mw=52)
            for z, (k, a) in enumerate((("done", "Me alegra haber…|Je me réjouis d'avoir…"), ("free", "Suelto…|Je lâche…"), ("home", "Me cuidó…|Ce qui m'a fait du bien…"))):
                yy = y + 13.4 + 8.8 * z
                s += sg(k, x + 5.5, yy, d, 1.1) + t(x + 9, yy + .8, a, 2.6, "M", SOFT) + ln(x + 9, yy + 5.9, 46, c, .16)
                F(f"{n}_cierre{z + 1}", a, x + 9, yy + 1.1, 46, 4.9, 8)
    if not WEB:
        s += t(134, 195.4, "Los cinco círculos: tu energía del día.|Les cinq cercles : ton énergie du jour.", 2.2, "M", SOFT, "end")
    return s + foot(i)


def libre(i, name, a, bb, m=None):
    c, bg, mm, d = PAL[KEYS[i]]
    top = strap(m, i) if m is not None else ""
    s = top + head(i, a, bb, y=24 if top else 21) + ln(82, 24.6 if top else 21.6, 52, mm)
    F(f"{name}_titulo", "Título|Titre", 82, 18.4 if top else 15.4, 52, 6, 10)
    y = 32 if top else 29
    return s + rr(14, y, 120, 193 - y, "#fff", mm) + writing(name, "Página libre|Page libre", 19, y + 7, 110, 193 - y - 13, c, mm, size=10) + foot(i)


def puerta(m):
    i = X.MESES[m][0]
    c, bg, mm, d = PAL[KEYS[i]]
    s = strap(m, i) + head(i, "la puerta|la porte", "de un mes a otro|d'un mois à l'autre", "Antes de pasar, mira lo que llevas en las manos.|Avant de passer, regarde ce que tu tiens dans les mains.", y=24)
    for j, (k, a, z) in enumerate((("done", "Me lo llevo|J'emporte", "Lo que funcionó, lo que aprendí, quien estuvo.|Ce qui a marché, ce que j'ai appris, qui a été là."), ("move", "Lo muevo|Je déplace", "Sigue siendo importante para mí, y le doy otra fecha.|C'est toujours important pour moi, et je lui donne une autre date."), ("free", "Lo suelto|Je lâche", "Lo que era de otros, lo que ya pasó, lo que pesa sin servir.|Ce qui était aux autres, ce qui est passé, ce qui pèse pour rien."))):
        y = 34.5 + 39 * j
        s += rr(14, y, 120, 37, "#fff", mm) + f'<circle cx="23" cy="{y + 8.5}" r="4.600" fill="{bg}"/>' + sg(k, 23, y + 8.5, d, 1.7) + t(31, y + 8, a, 6, "C", d) + t(31, y + 12.6, z, 2.7, "M", SOFT, mw=100) + writing(f"m{m + 1}_puerta{j + 1}", a, 24, y + 19, 100, 15, c, mm)
    s += rr(14, 152, 120, 41, bg) + t(74, 161, ("Una frase para quien entra en el próximo mes|Une phrase pour celle ou celui qui entre dans le mois suivant" if m < 11 else "Una frase para quien termina este año|Une phrase pour la personne qui termine cette année"), 5.6 if LG == "es" else 5, "S", d, "middle", mw=112)
    s += "".join(ln(24, 171 + 8 * z, 100, c, .16) for z in range(3))
    for z in range(3):
        F(f"m{m + 1}_frase{z + 1}", "Una frase para mí|Une phrase pour moi", 24, 165 + 8 * z, 100, 6, 10)
    return s + foot(i)


def casa(j):
    a, sub, L = X.CASA[j]
    return head(j, NAMES[j], a, sub) + cuatro(j, f"casa{j + 1}", L) + foot(j)


def fin():
    return head(1, X.FIN[0], "", X.FIN[1]) + cuatro(1, "fin", X.FIN[2]) + foot(1)


def ayuda():
    c, bg, m, d = PAL[KEYS[5]]
    s = head(5, "si hoy pesa|si aujourd'hui pèse", "demasiado|trop lourd", "Pedir ayuda también es un gesto de cuidado.|Demander de l'aide, c'est aussi prendre soin de soi.")
    s += rr(14, 34, 120, 53, bg) + t(74, 45, "Si estás en peligro o piensas en hacerte daño, llama ahora.|Si tu es en danger ou si tu penses à te faire du mal, appelle.", 4.7, "C", d, "middle", mw=113)
    N = [[("024", "España, conducta suicida", "gratis, 24 h"), ("3114", "Francia, prevención del suicidio", "gratis, 24 h"), ("112", "Emergencias", "en toda la Unión Europea")], [("3114", "France, prévention du suicide", "gratuit, 24 h/24"), ("15", "France, SAMU", "urgence médicale"), ("112", "Urgences", "dans toute l'Union européenne")]][LG == "fr"]
    for j, (n, a, z) in enumerate(N):
        x = 34 + 40 * j
        s += t(x, 63, n, 13, "C", d, "middle") + t(x, 70, a, 2.4, "M", INK, "middle", mw=39) + t(x, 74, z, 2.4, "M", SOFT, "middle", mw=39)
    s += t(74, 82.5, "¿Vives en otro país? Busca hoy tu número local y anótalo aquí abajo.|Tu vis dans un autre pays ? Cherche ton numéro local et note-le ci-dessous.", 3.6, "CI", SOFT, "middle", mw=113)
    y = 90
    s += rr(14, y, 120, 46, "#fff", m) + cap(20, y + 8, "Las personas a las que puedo llamar|Les personnes que je peux appeler", d)
    for q in range(4):
        yy = y + 17.5 + 7.6 * q
        s += ln(20, yy, 62, m) + ln(88, yy, 40, m)
        F(f"ayuda_nombre{q + 1}", "Nombre|Nom", 20, yy - 6, 62, 6)
        F(f"ayuda_tel{q + 1}", "Teléfono|Téléphone", 88, yy - 6, 40, 6)
    s += rr(14, 139, 120, 54, "#fff", m) + t(20, 148, "Lo que me ayuda a pasar una hora difícil|Ce qui m'aide à traverser une heure difficile", 5.4, "C", d, mw=108) + writing("ayuda_hora", "Lo que me ayuda|Ce qui m'aide", 21.5, 156, 105, 32, c, m)
    return s + foot(5)


def book():
    L = [cover, bienvenida, clave, plano, ano, inicio]
    for m in range(12):
        L += [lambda m=m: mes(m), lambda m=m: ventanas(m), lambda m=m: gestos(m)] + [lambda m=m, w=w: semana(m, w) for w in range(5)]
        L += [lambda m=m: libre(X.MESES[m][0], f"m{m + 1}_libre", "hoja libre|page libre", "", m), lambda m=m: puerta(m)]
    for j in range(6):
        L += [lambda j=j: casa(j)] + [lambda j=j, q=q: libre(j, f"casa{j + 1}_libre{q + 1}", NAMES[j], "hoja libre|page libre") for q in range(3)]
    return L + [fin, ayuda]


JS = """const{chromium}=require('playwright');(async()=>{const T=process.argv[2],b=await chromium.launch();
await Promise.all(process.argv.slice(3).map(async v=>{const p=await b.newPage();await p.goto('file://'+T+'/'+v+'.html');await p.evaluate(()=>document.fonts.ready);
const o=await p.evaluate(()=>[...document.querySelectorAll('svg.p')].flatMap((s,n)=>{const S=s.getBoundingClientRect(),k=148/S.width;return[...s.querySelectorAll('text')].flatMap(t=>{const r=t.getBoundingClientRect(),l=(r.left-S.left)*k,e=(r.right-S.left)*k,w=e-l,m=+t.dataset.mw||0;return(l<13||e>135||(m&&w>m))?[[n+1,t.textContent.slice(0,60),+w.toFixed(1),m]]:[]})}));
console.log(v,'trop large:',JSON.stringify(o.slice(0,25)));await p.pdf({path:T+'/'+v+'.pdf',preferCSSPageSize:true,printBackground:true,timeout:0})}));await b.close()})()"""

if __name__ == "__main__":
    os.makedirs(b.OUT, exist_ok=True)
    FT = os.path.abspath(f"{HERE}/../cadeau/src/fonts")
    fonts = dict(C="cormorant-garamond-latin-500-normal", CI="cormorant-garamond-latin-500-italic", S="dancing-script-latin-600-normal", M="dm-sans-latin-400-normal", B="dm-sans-latin-700-normal")
    css = "text,tspan{font-variant-numeric:lining-nums}@page{size:148mm 210mm;margin:0}body{margin:0;-webkit-print-color-adjust:exact}svg.p{display:block;width:148mm;height:210mm;break-after:page}svg.p:last-child{break-after:auto}" + "".join(f"@font-face{{font-family:{k};src:url(file://{FT}/{v}.woff2)}}" for k, v in fonts.items())
    data = {}
    for v in b.NAMES:
        LG, WEB, FL, LK = b.lang(v), v.startswith("web"), [], []
        body = ""
        for P, f in enumerate(book(), 1):
            body += f'<svg class="p" viewBox="0 0 148 210"><rect width="148" height="210" fill="{"#fdf8f5" if WEB else "#fff"}"/>{f()}</svg>'
        assert P == LAST + 1 == 152, P
        body = b.fr(body) if LG == "fr" else body
        open(f"{b.TMP}/{v}.html", "w").write(f'<!doctype html><html lang="{LG}"><meta charset="utf-8"><title>{b.TITLE[LG]}</title><style>{css}</style>{body}')
        data[v] = (FL, LK)
    open(f"{b.TMP}/r.js", "w").write(JS)
    subprocess.run(["node", f"{b.TMP}/r.js", b.TMP, *b.NAMES], check=True)
    from pypdf import PdfWriter
    from pypdf.annotations import Link
    from pypdf.generic import Fit
    for v, (fl, lk) in data.items():
        w = PdfWriter(clone_from=f"{b.TMP}/{v}.pdf")
        n = len(w.pages)
        assert n == 152, n
        if v.startswith("web"):
            H, k = float(w.pages[0].mediabox.height), b.MM
            for p, x, y, ww, h, to in lk:
                w.add_annotation(p, Link(rect=(x * k, H - (y + h) * k, (x + ww) * k, H - y * k), target_page_index=to, fit=Fit.fit()))
            es = b.lang(v) == "es"
            for a, to in [("Índice" if es else "Index", 4), ("Mi año" if es else "Mon année", 5)] + [(f"{'Mes' if es else 'Mois'} {m + 1}", pm(m)) for m in range(12)] + [(NAMES[j], HOUSE + 4 * j) for j in range(6)] + [("Ayuda" if es else "Aide", 152)]:
                w.add_outline_item(a, to - 1)
            w.write(f"{b.TMP}/{v}.pdf")
            b.interactive(fl, v)
        else:
            b.meta(w, v, " (para imprimir)" if b.lang(v) == "es" else " (à imprimer)")
            w.write(f"{b.OUT}/{b.NAMES[v]}")
        print(b.NAMES[v], n, "p,", len(fl) if v.startswith("web") else 0, "champs,", round(os.path.getsize(f"{b.OUT}/{b.NAMES[v]}") / 1e6, 2), "Mo")
