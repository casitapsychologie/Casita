# -*- coding: utf-8 -*-
"""Outils « fait main » : marqueur, encre, branches, ruban, papier déchiré. Tout est vectoriel et tiré au sort avec une graine fixe."""
import math, random
INK = "#3a3432"
SOFT = "#7d726c"
MK = dict(ango="#e8b4b2", soi="#bcc2e4", valo="#aecbb3", fray="#ecbcae", nor="#d8c19f", lie="#abc2d4")   # marqueur
DP = dict(ango="#a85c5e", soi="#5f6ab0", valo="#4b7f57", fray="#b05b4a", nor="#8c6640", lie="#3f5c77")   # encre de couleur
f2 = lambda v: f"{v:.2f}"


def smooth(P, close=False):
    """Courbe douce passant par les points (Catmull-Rom)."""
    n = len(P)
    g = (lambda i: P[i % n]) if close else (lambda i: P[max(0, min(n - 1, i))])
    d = f"M{f2(P[0][0])} {f2(P[0][1])}"
    for i in range(n if close else n - 1):
        a, b, c, e = g(i - 1), g(i), g(i + 1), g(i + 2)
        d += f"C{f2(b[0] + (c[0] - a[0]) / 6)} {f2(b[1] + (c[1] - a[1]) / 6)} {f2(c[0] - (e[0] - b[0]) / 6)} {f2(c[1] - (e[1] - b[1]) / 6)} {f2(c[0])} {f2(c[1])}"
    return d + ("Z" if close else "")


def ink(d, c=INK, w=.3, fill="none", o=1):
    return f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{o}"/>'


def line(x1, y1, x2, y2, seed=0, c=INK, w=.3, j=.16):
    r = random.Random(f"l{seed}{x1}{y1}")
    n = max(2, int(math.hypot(x2 - x1, y2 - y1) / 14))
    return ink(smooth([(x1 + (x2 - x1) * i / n + r.uniform(-j, j), y1 + (y2 - y1) * i / n + r.uniform(-j, j)) for i in range(n + 1)]), c, w)


def frame(x, y, w, h, seed=0, c=INK, sw=.3, gap=None):
    """Cadre tracé à la main, traits qui se croisent un peu ; gap=(x1,x2) ouvre le haut pour un titre."""
    o = min(.7, w * .08)
    top = line(x - o, y, x + w + o, y, seed, c, sw) if not gap else line(x - o, y, gap[0], y, seed, c, sw) + line(gap[1], y, x + w + o, y, seed, c, sw)
    return top + line(x, y - o, x, y + h + o, seed, c, sw) + line(x - o, y + h, x + w + o, y + h, seed, c, sw) + line(x + w, y - o, x + w, y + h + o, seed, c, sw)


def marker(x, y, w, h, c, seed=0, tilt=0, o=.62):
    """Coup de surligneur : bouts irréguliers et deux passages."""
    r = random.Random(f"m{seed}{x}{y}")
    e = .55 * min(1, w / 14)
    def stroke(x, y, w, h):
        n = 5
        L = [(x + r.uniform(-e, e), y + h - h * i / n) for i in range(n + 1)]
        R = [(x + w + r.uniform(-e, e), y + h * i / n) for i in range(n + 1)]
        T = [(x + w * i / 6, y + r.uniform(-.14, .14)) for i in range(1, 6)]
        B = [(x + w - w * i / 6, y + h + r.uniform(-.14, .14)) for i in range(1, 6)]
        return "M" + "L".join(f"{f2(a)} {f2(b)}" for a, b in L + T + R + B) + "Z"
    s = f'<path d="{stroke(x, y, w, h)}" fill="{c}" opacity="{o}"/><path d="{stroke(x + w * .02, y + h * .5, w * .95, h * .46)}" fill="{c}" opacity="{o * .38:.2f}"/>'
    return f'<g transform="rotate({tilt} {f2(x + w / 2)} {f2(y + h / 2)})">{s}</g>'


def blob(cx, cy, r0, c, seed=0, o=.6):
    r = random.Random(f"b{seed}{cx}")
    P = [(cx + math.cos(a) * r0 * r.uniform(.92, 1.08), cy + math.sin(a) * r0 * r.uniform(.92, 1.08)) for a in (i * math.tau / 9 for i in range(9))]
    return f'<path d="{smooth(P, True)}" fill="{c}" opacity="{o}"/><path d="{smooth([(cx + (x - cx) * .8 + .3, cy + (y - cy) * .82 + .3) for x, y in P], True)}" fill="{c}" opacity="{o * .4:.2f}"/>'


def ring(cx, cy, r0, seed=0, c=INK, w=.3, a0=0, a1=360):
    """Cercle au feutre, pas tout à fait fermé."""
    r = random.Random(f"r{seed}{cx}")
    n = 14
    return ink(smooth([(cx + math.cos(a) * r0 * r.uniform(.988, 1.012), cy + math.sin(a) * r0 * r.uniform(.988, 1.012)) for a in (math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1))]), c, w)


def leaf(x, y, ang, L, wd, c, tint, w=.25, vein=True):
    ca, sa = math.cos(ang), math.sin(ang)
    q = lambda u, v: f"{f2(x + u * ca - v * sa)} {f2(y + u * sa + v * ca)}"
    d = f"M{q(0, 0)}C{q(L * .3, -wd)} {q(L * .75, -wd * .9)} {q(L, 0)}C{q(L * .75, wd * .9)} {q(L * .3, wd)} {q(0, 0)}Z"
    off = f'<path d="{d}" fill="{tint}" opacity=".7" transform="translate(.35 .3)"/>' if tint else ""
    return off + ink(d, c, w) + (ink(f"M{q(L * .12, 0)}L{q(L * .72, 0)}", c, w * .6) if vein else "")


def branch(x, y, ang, L, kind="olivo", c=INK, tint=None, seed=0, curve=.25, s=1, w=.28):
    """Rameau : (x, y) pied, ang en degrés (-90 = vers le haut), L longueur en mm."""
    r = random.Random(f"br{seed}{x}{y}")
    a, P, n = math.radians(ang), [], 12
    for i in range(n + 1):
        u = i / n
        P.append((x, y))
        x, y = x + math.cos(a + curve * u) * L / n, y + math.sin(a + curve * u) * L / n
    at = lambda u: (lambda k, f: (P[k][0] + (P[k + 1][0] - P[k][0]) * f, P[k][1] + (P[k + 1][1] - P[k][1]) * f))(min(n - 1, int(u * n)), u * n - min(n - 1, int(u * n)))
    out = ink(smooth(P), c, w)
    m = {"olivo": int(L / (5.2 * s)), "euca": int(L / (5.4 * s)), "lavanda": int(L * .5 / (2 * s)), "gyp": int(L / (6.5 * s))}[kind]
    for i in range(m):
        u = (.18 + .78 * i / max(1, m - 1)) if kind != "lavanda" else (.5 + .5 * i / max(1, m - 1))
        px, py = at(u)
        dirr = a + curve * u
        for side in (-1, 1):
            k = 1 - .35 * u
            if kind == "olivo":
                out += leaf(px, py, dirr + side * r.uniform(.6, .85), 6.3 * s * k * r.uniform(.9, 1.1), 1.25 * s * k, c, tint, w * .85)
            elif kind == "euca":
                out += leaf(px, py, dirr + side * r.uniform(.85, 1.1), 4.6 * s * k * r.uniform(.9, 1.1), 2.3 * s * k, c, tint, w * .85, False)
            elif kind == "lavanda":
                out += leaf(px, py, dirr + side * .55, 2.5 * s, .85 * s, c, tint, w * .8, False)
            else:
                ln = L * .26 * k * r.uniform(.8, 1.15)
                b = dirr + side * r.uniform(.45, .75)
                qx, qy = px + math.cos(b) * ln, py + math.sin(b) * ln
                out += ink(f"M{f2(px)} {f2(py)}Q{f2(px + math.cos(dirr) * ln * .5)} {f2(py + math.sin(dirr) * ln * .5)} {f2(qx)} {f2(qy)}", c, w * .7)
                for z in (-.7, 0, .7):
                    zx, zy = qx + math.cos(b + z) * 1.7 * s, qy + math.sin(b + z) * 1.7 * s
                    out += ink(f"M{f2(qx)} {f2(qy)}L{f2(zx)} {f2(zy)}", c, w * .6) + f'<circle cx="{f2(zx)}" cy="{f2(zy)}" r="{.72 * s:.2f}" fill="{tint or "#fff"}" stroke="{c}" stroke-width="{w * .7:.2f}"/>'
    if kind in ("olivo", "euca"):
        out += leaf(P[-1][0], P[-1][1], a + curve, (5 if kind == "olivo" else 3.6) * s * .8, (1 if kind == "olivo" else 1.6) * s * .8, c, tint, w * .85, kind == "olivo")
    return out


def jar(cx, base, c, seed=0, k=1):
    """Bocal avec trois rameaux."""
    t = lambda x, y: (cx + x * k, base + y * k)
    p = lambda x, y: "%.2f %.2f" % t(x, y)
    s = ""
    for x, a, L, kind, cv in ((-2, -112, 39, "euca", -.12), (3, -66, 38, "gyp", .15), (0, -90, 47, "olivo", .1), (-3.5, -128, 27, "gyp", -.2), (4, -48, 26, "euca", .12)):
        X, Y = t(x, -23)
        s += branch(X, Y, a, L * k, kind, INK, c, f"{seed}{a}", cv, .8 * k, .26) + ink(f"M{f2(X)} {f2(Y)}L{p(-x * 1.4, -3.5)}", INK, .22)
    s += f'<path d="M{p(-8.6, -13)}V{f2(base - 4 * k)}Q{p(-8.6, -.8)} {p(-5, -.8)}H{f2(cx + 5 * k)}Q{p(8.6, -.8)} {p(8.6, -4)}V{f2(base - 13 * k)}Z" fill="{c}" opacity=".38"/>'
    s += ink(f"M{p(-6.2, -23)}C{p(-7, -20)} {p(-9.3, -20)} {p(-9.3, -16.5)}V{f2(base - 4 * k)}Q{p(-9.3, 0)} {p(-5.4, 0)}H{f2(cx + 5.4 * k)}Q{p(9.3, 0)} {p(9.3, -4)}V{f2(base - 16.5 * k)}C{p(9.3, -20)} {p(7, -20)} {p(6.2, -23)}", INK, .32)
    s += ink(f"M{p(-6.8, -23)}Q{p(0, -21.6)} {p(6.8, -23)}M{p(-6.8, -25.3)}Q{p(0, -23.9)} {p(6.8, -25.3)}M{p(-6.8, -25.3)}V{f2(base - 23 * k)}M{p(6.8, -25.3)}V{f2(base - 23 * k)}M{p(-7, -15)}V{f2(base - 6 * k)}", INK, .28)
    return s


def washi(cx, cy, w, h, ang, c, pat="rayas", seed=0):
    r = random.Random(f"w{seed}{cx}")
    n = 6
    L = [(-w / 2 + (.8 if i % 2 else 0) + r.uniform(-.1, .1), h / 2 - h * i / n) for i in range(n + 1)]
    R = [(w / 2 + (-.8 if i % 2 else 0) + r.uniform(-.1, .1), -h / 2 + h * i / n) for i in range(n + 1)]
    d = "M" + "L".join(f"{f2(a)} {f2(b)}" for a, b in L + R) + "Z"
    i = f"w{abs(hash((cx, cy, w, h, ang))) % 99999}"
    k = "".join(f'<path d="M{f2(x)} {-h}L{f2(x - h * 1.1)} {h}" stroke="#fff" stroke-width=".75" opacity=".6"/>' for x in (-w / 2 + 2.1 * z for z in range(int(w / 2.1) + 6))) if pat == "rayas" else \
        "".join(f'<circle cx="{f2(-w / 2 + 2.2 * a + (1.1 if b % 2 else 0))}" cy="{f2(-h / 2 + 1.3 + 1.7 * b)}" r=".38" fill="#fff" opacity=".75"/>' for a in range(int(w / 2.2) + 2) for b in range(int(h / 1.7) + 1))
    return f'<g transform="translate({cx} {cy}) rotate({ang})"><clipPath id="{i}"><path d="{d}"/></clipPath><path d="{d}" fill="{c}" opacity=".8"/><g clip-path="url(#{i})">{k}</g></g>'


def torn(x, y, w, h, c, seed=0, ang=0):
    """Papier déchiré : bord blanc irrégulier sous la couleur."""
    r = random.Random(f"t{seed}{x}{y}")
    def edge(j, d):
        P = []
        for (ax, ay), (bx, by) in zip(((x + d, y + d), (x + w - d, y + d), (x + w - d, y + h - d), (x + d, y + h - d)), ((x + w - d, y + d), (x + w - d, y + h - d), (x + d, y + h - d), (x + d, y + d))):
            n = int(math.hypot(bx - ax, by - ay) / 1.7)
            P += [(ax + (bx - ax) * i / n + r.uniform(-j, j), ay + (by - ay) * i / n + r.uniform(-j, j)) for i in range(n)]
        return "M" + "L".join(f"{f2(a)} {f2(b)}" for a, b in P) + "Z"
    e = edge(.32, 0)
    return f'<g transform="rotate({ang} {x + w / 2} {y + h / 2})"><path d="{e}" fill="#8a7468" opacity=".16" transform="translate(.5 .7)"/><path d="{e}" fill="#fffdfb"/><path d="{edge(.36, .95)}" fill="{c}"/></g>'


def star(x, y, r0=1.5, c=INK, w=.24):
    k = r0 * .18
    return ink(f"M{f2(x)} {f2(y - r0)}Q{f2(x + k)} {f2(y - k)} {f2(x + r0 * .8)} {f2(y)}Q{f2(x + k)} {f2(y + k)} {f2(x)} {f2(y + r0)}Q{f2(x - k)} {f2(y + k)} {f2(x - r0 * .8)} {f2(y)}Q{f2(x - k)} {f2(y - k)} {f2(x)} {f2(y - r0)}Z", c, w)


def check(x, y, s=2.9, seed=0, c=INK):
    return frame(x, y, s, s, f"c{seed}", c, .26).replace("NaN", "0")
