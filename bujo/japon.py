# -*- coding: utf-8 -*-
"""Direction japonaise minimaliste. J1 : encre au pinceau ; J2 : estampe en kakemono. Un seul accent vermillon, sceau « casita »."""
import math, random
import diario as D
from adulto import P, L, C, pl, clip, soft
from mano import SOFT, f2, smooth
SUMI, RED, IND = "#2b2928", "#c0452f", "#3a5069"
_g = [0]


def path(pts, n=140):
    """Points réguliers sur une courbe Catmull-Rom."""
    g = lambda i: pts[max(0, min(len(pts) - 1, i))]
    o = []
    for i in range(len(pts) - 1):
        a, b, c, e = g(i - 1), g(i), g(i + 1), g(i + 2)
        k = max(2, n // (len(pts) - 1))
        for j in range(k):
            t = j / k
            o.append(tuple(.5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - e[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + e[z]) * t ** 3) for z in (0, 1)))
    return o + [pts[-1]]


def brush(pts, w, c=SUMI, seed=0, dry=.45, o=.92, head=.06, tail=.5):
    """Trait de pinceau : attaque ronde, pression qui varie, fin sèche où les poils se séparent."""
    r = random.Random(seed)
    Q = path(pts)
    N = len(Q) - 1
    nm = []
    for i in range(N + 1):
        a, b = Q[max(0, i - 1)], Q[min(N, i + 1)]
        d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        nm.append((-(b[1] - a[1]) / d, (b[0] - a[0]) / d))
    ph = r.uniform(0, 6)
    W = lambda t: w * min(1, (t / head) ** .5 if t < head else 1) * (1 - (1 - tail) * t ** 2) * (1 + .1 * math.sin(5 * t + ph))
    s = ""
    hairs = 15
    for h in range(hairs):
        u = (h + .5) / hairs * 2 - 1
        stop = 1 - dry * r.random() ** 1.3 * (.5 + .5 * abs(u))
        gap = (r.uniform(.45, .9), r.uniform(.02, .09)) if r.random() < dry else None
        spans = [(0, stop)] if not gap or gap[0] + gap[1] >= stop else [(0, gap[0]), (sum(gap), stop)]
        for a, b in spans:
            i0, i1 = int(a * N), int(b * N)
            if i1 - i0 < 3:
                continue
            A, B = [], []
            for i in range(i0, i1 + 1):
                t = i / N
                hw = W(t) / hairs * 1.35 * min(1, (i1 - i) / 5 + .15)
                m = u * W(t) + r.uniform(-.012, .012) * w
                x, y = Q[i][0] + nm[i][0] * m, Q[i][1] + nm[i][1] * m
                A.append((x + nm[i][0] * hw, y + nm[i][1] * hw))
                B.append((x - nm[i][0] * hw, y - nm[i][1] * hw))
            s += pl(A + B[::-1])
    return P(s, c, o)


def grad(d, stops, x1=0, y1=0, x2=0, y2=1):
    _g[0] += 1
    i = f"j{_g[0]}"
    return f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">' + "".join(f'<stop offset="{a}" stop-color="{c}" stop-opacity="{o}"/>' for a, c, o in stops) + f'</linearGradient><path d="{d}" fill="url(#{i})"/>'


def seal(x, y, k=1):
    """Sceau vermillon : la casita."""
    r = random.Random(2)
    e = lambda: r.uniform(-.14, .14)
    B = [(-4.500 + e(), -4.500 + e()), (0, -4.6 + e()), (4.500 + e(), -4.500 + e()), (4.6 + e(), 0), (4.500 + e(), 4.500 + e()), (0, 4.550 + e()), (-4.500 + e(), 4.500 + e()), (-4.6 + e(), 0)]
    return f'<g transform="translate({x} {y}) scale({k})">{P(pl(B), RED, .92)}{L("M-2.900 0L0 -2.800L2.900 0M-2 -.7V2.700H2V-.7M0 2.700V.9", .55, "#fdf8f2")}</g>'


hut = lambda x, y, k=1, c=SUMI: f'<g transform="translate({x} {y}) scale({k})">{P("M-4.6 -3.2L0 -7L4.6 -3.2L4.2 -2.900H-4.200Z", c)}{L("M-3 -3V0M3 -3V0M-3.800 0H3.800", .4, c)}{P("M-.9 0V-2H.9V0Z", RED)}</g>'
birds = lambda P_, c=SUMI: "".join(brush([(x - 2.6 * k, y - .9 * k), (x - 1 * k, y - 1.300 * k), (x, y), (x + 1.300 * k, y - 1.500 * k), (x + 3 * k, y - 1.200 * k)], .3 * k, c, i, .1, .85, .2, .2) for i, (x, y, k) in enumerate(P_))


# ---------- J1 · encre ----------
def j1(m):
    if m == 1:
        M = [(8, 168), (30, 150), (50, 124), (66, 102), (74, 97), (84, 103), (104, 131), (124, 152), (142, 164)]
        s = C(108, 78, 8.500, RED, .9) + grad(smooth(M) + "V186H8Z", [(0, "#4b5058", .42), (.45, "#8f959c", .2), (1, "#cfd2d4", 0)])
        s += P(smooth([(62, 107), (66, 102), (74, 97), (84, 103), (90, 110.500)]) + "L85 109L81 115L76 108L71 116L67 108.500Z", "#fdfaf6", .95)
        return s + brush(M, 1.9, seed=4, dry=.6, tail=.35) + hut(48, 178, 1) + brush([(20, 184), (52, 182), (88, 185)], .5, seed=5, dry=.7, o=.55)
    if m == 2:
        E = lambda x, y, k, a: [(x + k * (px * math.cos(a) - py * math.sin(a)), y + k * (px * math.sin(a) + py * math.cos(a))) for px, py in ((3, -38), (-9, -34), (-19, -19), (-22, -2), (-14, 12), (0, 16), (14, 12), (21, -2), (18, -19), (9, -33), (0, -37.500))]
        s = grad("M44 178C70 172 118 176 124 181C112 187 66 188 44 178Z", [(0, "#5a5d61", .32), (1, "#a9abad", 0)], 0, 0, 1, 0)
        s += brush(E(62, 160, 1.150, -.08), 2.300, seed=7, dry=.7, tail=.3)
        F = [(100 + a * .62, 177 + b * .62) for a, b in ((0, -26), (-9, -19), (-13, -8), (-9, 0), (0, 2.500), (9, 0), (13, -8), (9, -19))]
        return s + P(smooth(F, True), RED, .88)
    if m == 7:
        s = C(74, 104, 24, RED, .9)
        s += brush([(10, 141), (44, 138.500), (92, 141), (139, 138)], 2.800, seed=3, dry=.8, tail=.4) + brush([(28, 153), (70, 151), (124, 154)], 1.900, "#4d5a68", 8, .8, .75, .06, .3) + brush([(16, 165), (50, 163.500), (96, 166)], 1.200, "#6d7a87", 12, .85, .6, .06, .3) + brush([(70, 175), (98, 174), (128, 176)], .7, "#8c97a1", 13, .85, .55)
        return s + P("M112 135.500L112.400 121Q118 128 119.500 134.500Z", SUMI) + brush([(107, 136.500), (113, 138.500), (121, 136)], .7, seed=9, dry=.1)
    R = [(74 + 37 * math.cos(a), 112 + 37 * math.sin(a)) for a in (math.radians(112 + 33.500 * i) for i in range(11))]
    s = brush(R, 3.6, seed=21, dry=.85, tail=.45, head=.03)
    s += grad(soft([(8, 170), (44, 160), (84, 166), (142, 154)], 196), [(0, "#4b5058", .42), (.8, "#b9bcbe", 0)], 0, 0, .55, 1) + brush([(8, 170), (44, 160), (84, 166), (142, 154)], 1.300, seed=22, dry=.7, tail=.3)
    return s + hut(46, 160.500, 1.050) + birds([(78, 98, 1.300), (88, 104, 1.050), (92, 95, .9)])


# ---------- J2 · estampe ----------
def j2(m):
    x, y, w, h = 52, 22, 76, 162
    X, Y = x + w, y + h
    A = f"M{x} {y}H{X}V{Y}H{x}Z"
    bg = lambda *st: grad(A, st)
    if m == 1:
        s = bg((0, "#33475f", 1), (.2, "#7f93a6", 1), (.55, "#dfe1df", 1), (1, "#f3ede3", 1))
        M = [(44, 160), (66, 138), (82, 112), (90, 104), (97, 104), (106, 115), (120, 136), (136, 152)]
        s += grad(smooth(M) + "V200H44Z", [(0, "#4a5f77", 1), (.75, "#9fb0bd", .8), (1, "#f3ede3", 0)])
        s += P(smooth([(76, 121), (82, 111.300), (90, 103.400), (97, 103.400), (106, 114.300), (111, 122)]) + "L103 115L100 122L96 114L92 124L88 115L84 122Z", "#fbf8f2")
        r = random.Random(8)
        return clip(A, s + "".join(C(f2(r.uniform(x, X)), f2(r.uniform(y, 172)), f2(r.uniform(.25, .75)), "#fdfaf4", .95) for _ in range(90)) + hut(74, 176, 1.050))
    if m == 2:
        s = bg((0, "#e9dfcf", 1), (1, "#f1e9dc", 1))
        S = [(77, 62, 9, 12.500, -8, "#4d5a5f"), (102, 112, 12.500, 17, 10, RED), (72, 158, 6.500, 8.600, -14, "#8b8f8a")]
        eg = lambda cx, cy, a, b, r_: f'M{cx} {cy - b}C{cx + a * .8} {cy - b} {cx + a} {cy - b * .1} {cx + a} {cy + b * .25}C{cx + a} {cy + b * .8} {cx + a * .55} {cy + b} {cx} {cy + b}C{cx - a * .55} {cy + b} {cx - a} {cy + b * .8} {cx - a} {cy + b * .25}C{cx - a} {cy - b * .1} {cx - a * .8} {cy - b} {cx} {cy - b}Z'
        s += "".join(L(f"M{x} {f2(y + 2.4 * i)}H{X}", .28, "#a8957f") for i in range(68))
        for cx, cy, a, b, r_, c in S:
            s += f'<g transform="rotate({r_} {cx} {cy})">' + P(eg(cx, cy, a + 10.500, b + 10.500, 0), "#ede4d6") + "".join(L(eg(cx, cy, a + 2.100 * k, b + 2.100 * k, 0), .28, "#a8957f") for k in range(1, 6)) + P(eg(cx + .9, cy + 1.300, a, b, 0), "#6b5a4a", .28) + P(eg(cx, cy, a, b, 0), c) + "</g>"
        return clip(A, s)
    if m == 7:
        s = bg((0, "#c96a4a", 1), (.16, "#ecc4a4", 1), (.5, "#f4e8d8", 1), (1, "#f4e8d8", 1)) + C(90, 92, 19, RED)
        R = 7.6
        for j in range(17):
            yy = 128 + 3.8 * j
            c = ["#8fa9b8", "#6b8a9f", "#4f7089", "#3f5d77", "#334d66"][min(4, j // 3)]
            for i in range(-1, 7):
                cx = x + 2 * R * i + (R if j % 2 else 0)
                s += C(f2(cx), f2(yy + R), R, c) + "".join(f'<circle cx="{f2(cx)}" cy="{f2(yy + R)}" r="{q}" fill="none" stroke="#f4ecdf" stroke-width=".38"/>' for q in (R - .19, 5.300, 3, 1))
        return clip(A, s)
    s = bg((0, "#262f40", 1), (.35, "#4b5568", 1), (.75, "#b9a58e", 1), (1, "#d8b48c", 1)) + C(98, 76, 20, "#f1e3c6")
    for pts, c, e in (([(44, 124), (68, 112), (96, 122), (136, 108)], "#56566a", "#8d8184"), ([(44, 142), (72, 132), (104, 142), (136, 130)], "#7a4f49", "#b98f74"), ([(44, 162), (74, 152), (100, 160), (136, 150)], "#3a3038", "#6b4a45")):
        s += grad(soft(pts, 190), [(0, c, 1), (.55, e, .85), (1, e, .3)])
    return clip(A, s + hut(82, 156, 1.100, "#17141a") + birds([(74, 92, 1.300), (66, 98, 1), (82, 99, 1), (62, 88, .8)], "#f1e3c6"))


def page(v, m):
    a = D.T_(D.MES[m])
    if v == 1:
        return j1(m) + D.big(16, 34, a, 15, SUMI, a="start") + seal(130, 189) + D.t(16, 43, f"{m + 1:02}", 5, "N", SOFT)
    q = j2(m) + L("M52 22H128V184H52Z", .22, SUMI, .7)
    return q + f'<g transform="rotate(90 22 26)">{D.big(22, 26, a, 17, SUMI, a="start")}</g>' + D.t(20, 184, f"{m + 1:02}", 6, "N", SOFT) + seal(38, 180, 1)


if __name__ == "__main__":
    import os, subprocess, sys, tempfile
    T, D.LG, out = tempfile.mkdtemp(), "es", sys.argv[1]
    N = {1: "A · Tinta y pincel", 2: "B · Estampa japonesa"}
    css = D.CSS.replace("@page{size:148mm 210mm;margin:0}", "") + "body{background:#e6dbd5;width:max-content;padding:9mm;display:grid;gap:9mm;grid-template-columns:repeat(4,148mm)}.g{background:#fdfaf6;height:210mm;box-shadow:0 1mm 4mm #8a746855}svg{width:148mm;height:210mm}h2{grid-column:1/-1;font:400 13mm N;margin:3mm 0 -3mm;color:#3a3432}"
    for v in N:
        open(f"{T}/{v}.html", "w").write(f"<!doctype html><meta charset=utf-8><style>{css}</style><h2>{N[v]}</h2>" + "".join(f'<div class=g><svg viewBox="0 0 148 210">{page(v, m)}</svg></div>' for m in (1, 2, 7, 9)))
    open(f"{T}/r.js", "w").write("const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();await Promise.all([1,2].map(async v=>{const p=await b.newPage({deviceScaleFactor:1.3});await p.goto('file://%s/'+v+'.html');await p.evaluate(()=>document.fonts.ready);await p.locator('body').screenshot({path:'%s/japon_'+'ab'[v-1]+'.png'})}));await b.close()})()" % (T, out))
    subprocess.run(["node", f"{T}/r.js"], check=True)
