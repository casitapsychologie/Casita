# -*- coding: utf-8 -*-
"""Ouvertures de mois : le symbole de chaque casita (ceux du site), traversé par la saison.
Dessins centrés sur (0,0), environ 100 mm de large."""
import math, random
from mano import INK, SOFT, MK, DP, f2, smooth
KEYS = ["ango", "soi", "valo", "fray", "nor", "lie"]
VIA = ["apaciguarse|s'apaiser", "comprenderse|se comprendre", "reconstruirse|se reconstruire", "atreverse|oser", "dar sentido|donner du sens", "mis relaciones|se relier"]
W, FLAT = .55, False
cos, sin, pi = math.cos, math.sin, math.pi


def put(fn, x, y, k=1, *a):
    global W
    w, W = W, W / k
    s = f'<g transform="translate({f2(x)} {f2(y)}) scale({k})">{fn(*a)}</g>'
    W = w
    return s


ln = lambda d, c, w=1, o=1: f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{W * w:.3f}" stroke-linecap="round" stroke-linejoin="round" opacity="{o}"/>'
fl = lambda d, c, o=.5: "" if FLAT else f'<path d="{d}" fill="{c}" opacity="{o}"/>'


def circ(x, y, r, seed=0, j=.006):
    q = random.Random(f"{seed}{x}{y}{r}")
    return smooth([(x + cos(i * pi / 8) * r * q.uniform(1 - j, 1 + j), y + sin(i * pi / 8) * r * q.uniform(1 - j, 1 + j)) for i in range(16)], True)


dot = lambda x, y, r, c, o=1: f'<circle cx="{f2(x)}" cy="{f2(y)}" r="{f2(r)}" fill="{c}" opacity="{o}"/>'
ray = lambda x, y, a, r0, r1: f"M{f2(x + cos(a) * r0)} {f2(y + sin(a) * r0)}L{f2(x + cos(a) * r1)} {f2(y + sin(a) * r1)}"
snow = lambda n, c, seed, y0=-58, y1=-8, x=56: "".join(dot(r.uniform(-x, x), r.uniform(y0, y1), r.uniform(.35, .95), c, .7) for r in [random.Random(seed)] for _ in range(n))


def m1():
    """Angö · la vague s'apaise sous le soleil bas de janvier."""
    c, d = MK["ango"], DP["ango"]
    s = fl(circ(14, -14, 34), c, .55) + fl(circ(-20, 6, 22), MK["lie"], .32) + snow(26, d, 4, -58, -22)
    for i in range(9):
        a = 15 * (1 - i / 8.6) ** 1.5
        s += ln(smooth([(-58 + 4 * j, 2 + 6.6 * i - a * sin(j * pi / 5) * (1 - abs(j - 14.5) / 24)) for j in range(30)]), d, 1.15 if i == 0 else .8, 1 - i * .07)
    return s


def m2():
    """Soï · la trace dans la neige devient spirale."""
    c, d = MK["soi"], DP["soi"]
    s = fl(smooth([(-60, 44), (-38, 6), (-26, -8), (-14, 8), (6, 34), (20, 44)]) + "Z", MK["lie"], .38) + fl(circ(12, -14, 36), c, .5)
    s += ln(smooth([(-60, 44), (-38, 6), (-26, -8), (-14, 8), (-6, 19)]), DP["lie"], .8) + ln("M-33 0L-28 5L-25 0L-20 6L-17.500 3", DP["lie"], .7)
    sp = lambda k: [(12 + cos(t) * (2 + 4.35 * t) * k, -14 + sin(t) * (2 + 4.35 * t) * k) for t in (i * pi / 8 for i in range(37))]
    a, b = sp(.5), sp(.565)
    tail = lambda p, y: f"C{f2(p[0] - 17)} {f2(p[1] - 3)} {f2(p[0] - 32)} {y - 12} {f2(p[0] - 14)} {y - 3}S44 {y + 1} 60 {y - 5}"
    s += ln(smooth(a) + tail(a[-1], 53), d, 1.2) + ln(smooth(b[10:]) + tail(b[-1], 58), d, .7, .6)
    return s + dot(12, -14, 1.6, d) + snow(16, d, 8, -58, -6)


def egg(x, y, k):
    P = [(0, -34), (12, -28), (21, -12), (24, 5), (19, 20), (0, 28), (-19, 20), (-24, 5), (-21, -12), (-12, -28)]
    return smooth([(x + a * k, y + b * k) for a, b in P], True)


def m3():
    """Valö · deux bras autour de l'œuf : Pâques."""
    c, d = MK["valo"], DP["valo"]
    s = fl(circ(-12, -10, 38), c, .5) + fl(circ(24, 22, 24), MK["fray"], .42) + f'<path d="{egg(0, 2, 1)}" fill="#fffdfa" opacity=".6"/>'
    s += ln(egg(0, 2, 1), d, 1.2) + "".join(ln(egg(0, 2 + 5.2 * i, 1 - .19 * i), d, .7, .9 - .1 * i) for i in range(1, 5)) + dot(0, 24, 1.7, DP["fray"])
    for z in (-1, 1):
        for i in range(3):
            s += ln(smooth([(z * (32 + 6.5 * i), -40 + 4 * i), (z * (40 + 6.5 * i), -20), (z * (42.5 + 6.5 * i), 2), (z * (40 + 6.5 * i), 24), (z * (32 + 6.5 * i), 44 - 4 * i)]), d, (1.2, .8, .7)[i], (1, .7, .45)[i])
    return s


def m4():
    """Frayi · le toit tient sous la pluie d'avril."""
    c, d = MK["fray"], DP["fray"]
    s = fl(circ(10, 14, 36), c, .5) + fl(circ(-26, -20, 22), MK["lie"], .35)
    r = random.Random(11)
    roof = lambda x: -22 + abs(x) * 1.18
    for i in range(33):
        x = -56 + 3.5 * i
        e = min(54, roof(x) - 5)
        t = -56 + r.uniform(0, 14)
        while t < e - 4:
            l = min(r.uniform(9, 22), e - t)
            s += ln(f"M{f2(x)} {f2(t)}V{f2(t + l)}", DP["lie"], .65, r.uniform(.45, .9))
            t += l + r.uniform(3, 8)
    s += ln("M-46 32.500Q-23 5 0 -22Q24 6 46 32.500", d, 1.35) + ln("M-39 33.500Q-19 10 0 -13Q20 11 39 33.500", d, .7, .6)
    s += ln("M-30 47C-18 47 -16 34 -6 32S4 20 14 16", d, 1.2) + dot(14, 16, 1.700, d)
    return s + ln("M-30 54H30", d, 1.2)


def m5():
    """Nor · l'horloge devient soleil : les jours s'allongent."""
    c, d = MK["nor"], DP["nor"]
    s = fl(circ(0, 0, 33), c, .55) + fl(circ(30, -30, 17), MK["ango"], .4)
    for i in range(72):
        a = i * pi / 36 - pi / 2
        l = 6 + 15 * (.5 + .5 * sin(a * 1 - 2.2)) + (3 if i % 6 == 0 else 0)
        s += ln(ray(0, 0, a, 37, 37 + l), d, .95 if i % 6 == 0 else .6, .95 if i % 6 == 0 else .6)
    return s + ln(circ(0, 0, 33), d, 1.2) + ln(circ(0, 0, 28.5), d, .6, .55) + ln("M0 -21V0L15 13", d, 1.35) + dot(0, 0, 1.8, d)


def m6():
    """Lië · le soleil et la lune se touchent au solstice."""
    d = DP["lie"]
    s = fl(circ(-17, 0, 32), MK["nor"], .55) + fl(circ(17, 0, 32), MK["lie"], .55)
    s += "".join(ln(ray(-17, 0, a, 36, 36 + (9 if i % 2 else 5)), DP["nor"], .7, .85) for i, a in enumerate(pi * .36 + j * pi * 1.28 / 24 for j in range(25)))
    s += "".join(ln(f"M{f2(17 + (R * cos(-pi * .34)))} {f2(R * sin(-pi * .34))}A{R} {R} 0 0 1 {f2(17 + R * cos(pi * .34))} {f2(R * sin(pi * .34))}", d, .7, o) for R, o in ((36.5, .8), (41, .55), (45.5, .35)))
    s += ln(circ(-17, 0, 32), DP["nor"], 1.2) + ln(circ(17, 0, 32), d, 1.2)
    for i in range(1, 6):                               # l'espace partagé
        y = -27 + 9 * i
        h = math.sqrt(32 ** 2 - y * y) - 17
        s += ln(f"M{f2(-h + 1.5)} {y}H{f2(h - 1.5)}", INK, .65, .75)
    return s


def m7():
    """Angö · la même vague, l'été, devenue mer."""
    c, d = MK["ango"], DP["ango"]
    s = fl(circ(0, -14, 30), c, .6) + ln(circ(0, -14, 30), d, .7, .6)
    w = lambda x, k: 13 * sin(x * pi / 36) * k
    for i in range(9):
        k = 1 - i * .085
        P = [(-60 + 6 * j, 6 + 5.4 * i - w(-60 + 6 * j + 3 * i, k)) for j in range(21)]
        if i == 0 and not FLAT:
            s += f'<path d="{smooth(P)}V56H-60Z" fill="#fffdfa"/><path d="{smooth(P)}V56H-60Z" fill="{MK["lie"]}" opacity=".32"/>'
        s += ln(smooth(P), DP["lie"] if i else d, 1.25 if i == 0 else .75, 1 - i * .06)
    return s + dot(0, 6, 2, d)


def m8():
    """Soï · la spirale est un coquillage."""
    c, d = MK["soi"], DP["soi"]
    b, a0 = .1756, 1.95
    q = lambda t: (-7 + a0 * math.exp(b * t) * cos(-t - .35), 2 + a0 * math.exp(b * t) * sin(-t - .35))
    T = 6 * pi
    s = fl(circ(-6, 0, 42), c, .5) + fl(circ(34, 28, 20), MK["nor"], .45)
    s += ln(smooth([q(i * pi / 10) for i in range(int(T / pi * 10) + 1)]), d, 1.25)
    for i in range(27):
        t = 2 * pi + .15 + i * (T - 2 * pi - .15) / 26
        x1, y1 = q(t)
        x0, y0 = q(t - 2 * pi)
        xm, ym = q(t - .32)
        xm, ym = -7 + (xm + 7) * .64, 2 + (ym - 2) * .64
        s += ln(f"M{f2(x0)} {f2(y0)}Q{f2(xm)} {f2(ym)} {f2(x1)} {f2(y1)}", d, .65, .75)
    return s + "".join(ln(smooth([(-58 + 11.6 * j, 50 + 4 * i + 1.2 * sin(j + i)) for j in range(11)]), DP["nor"], .7, .75 - .2 * i) for i in range(3))


def m9():
    """Valö · les bras s'ouvrent comme un livre : la rentrée."""
    c, d = MK["valo"], DP["valo"]
    s = fl(circ(0, 14, 38), c, .48) + fl(circ(0, -34, 14), MK["ango"], .55)
    for z in (-1, 1):
        for i in range(8):
            x, y = 9 + 7 * i, -14 + 1.1 * i + .5 * i * i
            s += ln(f"M0 48C{f2(z * (2 + 1.6 * i))} {f2(34 - i)} {f2(z * (x * .55))} {f2(y + 24 - 2.6 * i)} {f2(z * x)} {f2(y)}", d, 1.25 if i == 7 else .7, 1 if i == 7 else .55 + .05 * i)
        s += ln(f"M0 48C{z * 10} 42 {z * 34} 44 {z * 52} 52M{z * 58} 18Q{z * 57} 36 {z * 52} 52", d, 1.2)
    return s + ln("M0 48V-4", d, 1.1) + ln(circ(0, -34, 14), DP["ango"], 1.2) + ln(circ(0, -34, 8), DP["ango"], .6, .6) + dot(0, -34, 1.6, DP["ango"])


def m10():
    """Frayi · le chemin monte jusqu'à la lune d'octobre."""
    c, d = MK["fray"], DP["fray"]
    s = fl(circ(27, -32, 20), MK["nor"], .7) + ln(circ(27, -32, 20), DP["nor"], .9)
    for pts, k, o in ((((-58, 50), (-26, -10), (8, 50)), MK["nor"], .42), (((-22, 50), (18, -24), (58, 50)), c, .5), (((-44, 50), (-6, 12), (32, 50)), MK["ango"], .5)):
        p = "M" + "L".join(f"{a} {b_}" for a, b_ in pts)
        s += f'<path d="{p}Z" fill="#fffdfa"/>' + fl(p + "Z", k, o) + ln(p, d, 1.1)
        (ax, ay), (tx, ty), (bx, by) = pts
        s += "".join(ln(f"M{f2(tx + (bx - tx) * j / 12)} {f2(ty + (by - ty) * j / 12)}L{f2(tx + (bx - tx) * j / 12 * .30)} {f2(ty + (by - ty) * j / 12 + 1.2)}", d, .5, .5) for j in range(2, 12))
    return s + ln("M-60 50H60", d, 1.1) + ln("M-52 58C-24 58 -30 40 -12 36S6 24 0 14S8 4 11 -6S16 -26 27 -32", INK, 1.35) + dot(27, -32, 2, INK)


def m11():
    """Nor · la nuit gagne sur l'horloge ; une lumière reste."""
    c, d = MK["nor"], DP["nor"]
    s = fl(circ(0, 0, 38), c, .5) + fl(circ(-30, 28, 20), MK["soi"], .4)
    y, g = -14, 4.6
    while y < 37:
        h = math.sqrt(max(0, 38 ** 2 - y * y))
        s += ln(f"M{f2(-h)} {f2(y)}H{f2(h)}", d, .6, .75)
        y, g = y + g, g * .9 if g > 1.3 else g
    s += ln(circ(0, 0, 38), d, 1.25) + ln(circ(0, 0, 43), d, .65, .5) + "".join(ln(ray(0, 0, i * pi / 6, 46, 50 if i % 3 else 53), d, .8, .8) for i in range(12))
    return s + f'<path d="{circ(14, 14, 7.5)}" fill="#fdf3dc"/>' + fl(circ(14, 14, 7.5), "#f0cf86", .8) + ln("M0 -26V0L14 14", d, 1.4) + dot(0, 0, 1.8, d) + ln(circ(14, 14, 7.5), d, 1)


def m12():
    """Lië · deux cercles reliés, suspendus à un même fil."""
    d = DP["lie"]
    A = lambda x, y, r, c, dd, n: fl(circ(x, y, r), c, .55) + ln(circ(x, y, r), dd, 1.2) + "".join(ln(f"M{f2(x - math.sqrt(r * r - q * q))} {f2(y + q)}Q{x} {f2(y + q + 5)} {f2(x + math.sqrt(r * r - q * q))} {f2(y + q)}", dd, .6, .7) for q in (r * (-.55 + 1.1 * i / (n - 1)) for i in range(n)))
    s = ln("M-15 -58V-19M19 -58V-4M-42 -58V10M44 -58V-24", d, .65, .8) + A(-15, 3, 22, MK["lie"], d, 5) + A(19, 18, 22, MK["ango"], DP["ango"], 4) + A(-42, 17, 7, MK["valo"], DP["valo"], 2) + A(44, -18, 6, MK["nor"], DP["nor"], 2)
    X, Y = 2.4, 9.5
    return s + ln(f"M{X} {Y - 8}Q{X + .8} {Y - .8} {X + 6} {Y}Q{X + .8} {Y + .8} {X} {Y + 8}Q{X - .8} {Y + .8} {X - 6} {Y}Q{X - .8} {Y - .8} {X} {Y - 8}Z", INK, .9) + snow(20, d, 21, 30, 56)


SIM = [m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12]


def logo(x, y, k=1, c=DP["ango"], w=.45):
    """Le petit toit du logo."""
    return f'<g transform="translate({f2(x - 23 * k * .2)} {f2(y - 39 * k * .2)}) scale({k * .2})" fill="none" stroke="{c}" stroke-width="{w / k / .2:.2f}" stroke-linecap="round" stroke-linejoin="round"><path d="M5 32L23 6L41 32M11 39H35M23 32V39"/></g>'


OTRO = ["lie", "ango", "fray", "lie", "ango", "nor", "nor", "nor", "ango", "nor", "soi", "ango"]


def mini(m, x, y, k, icon):
    """Le symbole du site sur ses deux cercles de couleur, pour les pages intérieures."""
    a, b = MK[KEYS[m % 6]], MK[OTRO[m]]
    return fl(circ(x - 1.5 * k, y - 1.2 * k, 9.5 * k), a, .6) + fl(circ(x + 6 * k, y + 5.500 * k, 5.200 * k), b, .5) + icon(m % 6, x, y, 15 * k)


def linea(m, x, y, k):
    """Le grand dessin au trait seul, à colorier."""
    global W, FLAT
    o, W, FLAT = (W, FLAT), .4, True
    s = put(SIM[m], x, y, k)
    W, FLAT = o
    return s
