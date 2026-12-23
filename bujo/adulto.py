# -*- coding: utf-8 -*-
"""Trois directions adultes pour les ouvertures de mois : la vue (V1), l'architecture (V2), le chiffre (V3)."""
import math, random
import diario as D
from mano import INK, SOFT, MK, DP, f2, smooth, marker
_n = [0]
P = lambda d, c, o=1: f'<path d="{d}" fill="{c}" opacity="{o}"/>'
L = lambda d, w=.25, c=INK, o=1, dash="": f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{o}" {f"stroke-dasharray=\'{dash}\'" if dash else ""}/>'
C = lambda x, y, r, c, o=1: f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" opacity="{o}"/>'
pl = lambda pts, z=True: "M" + "L".join(f"{f2(a)} {f2(b)}" for a, b in pts) + ("Z" if z else "")


def clip(d, inner):
    _n[0] += 1
    return f'<clipPath id="q{_n[0]}"><path d="{d}"/></clipPath><g clip-path="url(#q{_n[0]})">{inner}</g>'


def hatch(d, gap=1.5, ang=45, w=.16, c=INK, o=.75):
    """Ombre à la plume."""
    return clip(d, f'<g transform="rotate({ang} 74 120)">' + "".join(L(f"M-80 {f2(y * gap - 60)}H230", w, c, o) for y in range(int(360 / gap))) + "</g>")


def ridge(y, a, seed, x0=0, x1=148, step=7, base=210):
    r = random.Random(seed)
    pts = [(x0, y)]
    x = x0
    while x < x1:
        x += step * r.uniform(.6, 1.5)
        pts.append((x, y + a * r.uniform(-1, 1)))
    return pl(pts + [(x1 + 20, base), (x0, base)])


soft = lambda pts, base=210: smooth(pts) + f"V{base}H{pts[0][0]}Z"
arch = lambda x, y, w, h: f"M{x} {y + h}V{y + w / 2}A{w / 2} {w / 2} 0 0 1 {x + w} {y + w / 2}V{y + h}Z"


# ---------- 1 · la vue depuis la casita ----------
def v1(m):
    x, y, w, h = 33, 54, 82, 126
    A = arch(x, y, w, h)
    if m == 1:
        s = P("M0 0H148V210H0Z", "#dfe0ea") + C(92, 88, 9, "#f6efe6") + P(pl([(20, 132), (44, 104), (52, 110), (66, 88), (80, 108), (90, 100), (120, 134), (120, 210), (20, 210)]), "#b9c2d4")
        s += P(pl([(66, 88), (59, 99), (65, 104), (69, 99), (73, 106), (77, 104)]), "#f1f1f4") + P(pl([(20, 140), (36, 126), (58, 142), (84, 122), (104, 138), (120, 128), (120, 210), (20, 210)]), "#8b9ab3")
        s += P(soft([(20, 152), (50, 144), (84, 150), (120, 141)]), "#e9eaef") + P(soft([(20, 163), (60, 158), (92, 166), (120, 156)]), "#f8f6f3")
        s += P(pl([(88, 151), (88, 145), (93, 140), (98, 145), (98, 151)]), "#4c5468") + P(pl([(91.8, 149), (91.8, 146), (94.2, 146), (94.2, 149)]), "#e8c27a")
        return s and frame1(A, s + L("M92 153C80 158 96 164 82 170S70 178 66 184M94 153C83 159 99 164 85 171S73 179 69 184", .22, "#7b88a0"), x, y, w, h)
    if m == 2:
        s = P("M0 0H148V210H0Z", "#f1e3d8") + C(60, 112, 15, "#e9bfa6") + P(soft([(20, 128), (50, 118), (82, 126), (120, 114)]), "#c9d0c0") + P(soft([(20, 140), (56, 134), (90, 142), (120, 132)]), "#a3b39f") + P(soft([(20, 156), (60, 149), (96, 157), (120, 150)]), "#7d9280")
        r = random.Random(5)
        eg = ""
        for ex, k, c, a in ((60, 1, "#efe2d2", -5), (76, 1.12, "#a9bcc6", 7), (90, .92, "#d3a897", 16)):
            d = "M0 0C-8.500 0 -8.500 -11 -5 -17Q0 -24 5 -17C8.500 -11 8.500 0 0 0Z"
            sp = "".join(C(f2(r.uniform(-7, 7)), f2(r.uniform(-20, 0)), f2(r.uniform(.15, .5)), "#5c4a42", .55) for _ in range(34))
            eg += f'<ellipse cx="{ex + 5}" cy="180.400" rx="{10 * k}" ry="1.300" fill="#5c4a42" opacity=".22"/><g transform="translate({ex} 180.500) rotate({a}) scale({k})">{P(d, c)}{clip(d, P("M2 2C10 -4 8 -16 2 -24H14V4Z", "#5c4a42", .13) + sp)}</g>'
        return frame1(A, s, x, y, w, h) + eg
    if m == 7:
        s = P("M0 0H148V210H0Z", "#f0dccb") + C(74, 116, 17, "#d98f6f") + P("M20 118H130V210H20Z", "#5f849b") + P("M20 130H130V210H20Z", "#4f748c") + P("M20 148H130V210H20Z", "#41637b")
        s += "".join(L(f"M{f2(74 - q)} {f2(yy)}H{f2(74 + q)}", .7, "#eab79c", .9) for yy, q in ((121, 14), (124.5, 10), (128.5, 12), (133, 7), (138, 8.5), (144, 4.5), (151, 5)))
        s += P("M98 122L98 108Q104 115 105.500 122Z", "#fbf6ef") + P("M97 122V111Q93 117 92.500 122Z", "#e8ddd0") + P("M91 123H107Q105 126 102 126H95Q92 126 91 123Z", "#33475a")
        return frame1(A, s, x, y, w, h)
    s = P("M0 0H148V210H0Z", "#4a4a63") + C(82, 92, 19, "#ecd9b4") + C(76, 88, 3, "#dcc59b", .7) + C(88, 97, 4.2, "#dcc59b", .6) + C(85, 83, 1.8, "#dcc59b", .7)
    s += P(soft([(20, 134), (52, 120), (86, 130), (120, 116)]), "#6d5f72") + P(soft([(20, 150), (50, 138), (84, 147), (120, 134)]), "#a0695a") + P(soft([(20, 164), (58, 153), (96, 164), (120, 154)]), "#c48b5f") + P(soft([(20, 176), (64, 168), (120, 176)]), "#7a4b42")
    s += P(pl([(50, 157), (50, 145), (55, 139), (60, 145), (60, 156)]), "#3a3345") + P(pl([(53.500, 151), (53.500, 147.500), (56.500, 147.500), (56.500, 151)]), "#f0c878")
    return frame1(A, s + "".join(L(f"M{a} {b}q1.600 -1.500 2.600 .2q1.200 -1.600 2.800 -.4", .3, "#f0e4d0") for a, b in ((48, 104), (54, 99), (44, 97))), x, y, w, h)


def frame1(A, s, x, y, w, h):
    o = clip(A, s) + L(A, .45) + L(arch(x - 3.5, y - 3.5, w + 7, h + 3.5), .22)
    o += L(f"M{x + w / 2} {y}V{y + h}M{x} {y + h * .42}H{x + w}", 1.5, "#fdfaf6") + L(f"M{x + w / 2 - .75} {y}V{y + h}M{x + w / 2 + .75} {y}V{y + h}M{x} {y + h * .42 - .75}H{x + w}M{x} {y + h * .42 + .75}H{x + w}", .16)
    return o + P(f"M{x - 9} {y + h}H{x + w + 9}V{y + h + 3.500}H{x - 9}Z", "#fdfaf6") + L(f"M{x - 9} {y + h}H{x + w + 9}V{y + h + 3.500}H{x - 9}Z", .32)


# ---------- 2 · architecture à la plume, une seule couleur ----------
def v2(m):
    if m == 1:
        s = P(pl([(14, 150), (52, 86), (70, 112), (92, 70), (134, 150)]), MK["lie"], .3) + L(pl([(14, 150), (52, 86), (70, 112), (92, 70), (134, 150)], False), .3)
        for a in ([(52, 86), (60, 97.500), (54, 112), (62, 128), (56, 150), (90, 150), (70, 112)], [(92, 70), (134, 150), (100, 150), (105, 126), (96, 108), (100, 92)]):
            s += hatch(pl(a), 1.7, 58)
        F = pl([(56, 176), (80, 126), (104, 176)])
        s += P(F, "#fffefc") + P(pl([(80, 126), (104, 176), (116, 170), (90, 121)]), "#fffefc") + hatch(pl([(80, 126), (104, 176), (116, 170), (90, 121)]), .95, 62) + L(F, .4) + L(pl([(80, 126), (90, 121), (116, 170), (104, 176)], False), .4)
        s += L(pl([(66, 176), (80, 146), (94, 176)], False) + "M80 146V176M71.500 164.500H88.500M59 170H101" .replace("M59 170H101", ""), .25) + P(pl([(80, 146), (88.500, 164.500), (80, 164.500)]), "#e8c27a", .7)
        return s + L("M10 176H138", .4) + L("M20 182H70M84 182H126M36 187H60M74 187H112", .18, SOFT)
    if m == 2:
        s = ""
        for i in range(3):
            x = 24 + 36 * i
            s += hatch(arch(x, 92, 26, 84), 1.05, 50) + L(arch(x, 92, 26, 84), .35) + P(arch(x + 5, 98.5, 21, 77.5), "#f6e7dd") + clip(arch(x, 92, 26, 84), L(f"M{x + 5} 176V{92 + 17}A13 13 0 0 1 {x + 18} 96", .22))
        s += L("M14 176V74H134V176M14 80H134M14 176H134M11 74H137V70H11Z", .38)
        E = "M74 172C61 172 61 152 66.500 142Q74 129 81.500 142C87 152 87 172 74 172Z"
        s += P(pl([(76, 180), (128, 194), (116, 197), (70, 181)]), INK, .0) + hatch("M78 184C96 180 126 190 124 195C116 200 88 194 74 186Z", .9, 20)
        s += P("M64 172H84V186H64Z", "#fffefc") + hatch("M77 172H84V186H77Z", .9, 90) + L("M64 172H84V186H64ZM62 186H86", .38) + P(E, "#fffefc") + P(E, MK["fray"], .55) + clip(E, hatch("M80 128Q92 150 76 174H92V126Z", .95, 35)) + L(E, .42)
        return s + L("M14 190H56M102 200H134", .18, SOFT)
    if m == 7:
        s = C(48, 92, 13, MK["fray"], .8) + L("M14 118H134", .35) + "".join(L(f"M{a} {b}H{c}", .18, DP["lie"]) for a, b, c in ((16, 122, 60), (66, 122, 84), (22, 126, 48), (56, 126, 82), (14, 131, 40), (48, 131, 74), (18, 137, 58), (24, 144, 50), (14, 152, 36)))
        P0 = [(134, 84), (134, 194), (30, 194), (30, 186)]
        x, y = 30, 186
        while x < 104:
            P0 += [(x + 8, y), (x + 8, y - 7.6)]
            x, y = x + 8, y - 7.6
        P0 += [(110, y), (110, 84)]
        d = pl(P0)
        s += P(d, "#fffefc")
        x, y = 30, 186
        for i in range(10):
            s += hatch(f"M{x} {y}H{x + 8}V{194}H{x}Z", 1.1 + .0 * i, 90 if i % 2 else 90, .13, INK, .5)
            x, y = x + 8, y - 7.6
        s += L(d, .4) + hatch(arch(115, 92, 13, 25.6), .8, 50) + L(arch(115, 92, 13, 25.6), .32) + L("M110 84H137M110 117.600H134", .3) + L("M26 194H138", .4)
        return s
    s = C(96, 86, 22, MK["nor"], .75) + L("M96 64A22 22 0 1 1 95.900 64", .22)
    W = pl([(48, 178), (48, 96), (66, 74), (84, 96), (84, 178)])
    Q = pl([(84, 178), (84, 96), (66, 74), (78, 70), (98, 92), (98, 172)])
    s += P(W, "#fffefc") + P(Q, "#fffefc") + hatch(Q, .95, 50) + L(W, .4) + L(pl([(66, 74), (78, 70), (98, 92), (98, 172), (84, 178)], False) + "M84 96L98 92", .4)
    for i, (a, b) in enumerate(((54, 104), (68, 104), (54, 126), (68, 126), (54, 150))):
        s += (P(arch(a, b, 9, 14), "#e8c27a", .8) if i == 3 else hatch(arch(a, b, 9, 14), .7, 45)) + L(arch(a, b, 9, 14), .28)
    s += P(arch(68, 152, 10, 26), "#fffefc") + hatch(arch(68, 152, 10, 26), .7, 45) + L(arch(68, 152, 10, 26), .3)
    return s + hatch(pl([(48, 178), (84, 178), (52, 200), (10, 200)]), 1.1, 8) + L("M10 178H138", .4)


# ---------- 3 · le chiffre et quelques lignes ----------
def v3(m):
    k = {1: "lie", 2: "valo", 7: "fray", 9: "nor"}[m]
    c, d, n = MK[k], DP[k], str(m + 1)
    z = 190 if len(n) == 1 else 142
    s = f'<text x="74" y="{168 if len(n) == 1 else 156}" text-anchor="middle" font-family="N" font-size="{z}" fill="{c}" stroke="{c}" stroke-width="7" stroke-linejoin="round" opacity=".55">{n}</text>'
    if m == 1:
        for i in range(9):
            r = random.Random(3)
            pts = [(12 + 6.2 * j, 160 + 3.1 * i - (26 - 2.6 * i) * math.exp(-((j - 7) / 2.6) ** 2) - (42 - 4.4 * i) * math.exp(-((j - 13) / 2.8) ** 2) + r.uniform(-.8, .8)) for j in range(21)]
            s += L(smooth(pts), .26, d)
    if m == 2:
        for i in range(8):
            q = 1 - i * .115
            s += f'<g transform="translate(74 178) scale({q:.3f})">' + L("M0 0C-36 0 -37 -46 -20 -72Q0 -100 20 -72C37 -46 36 0 0 0Z", .26 / q, d) + "</g>"
    if m == 7:
        s += L("M88 96A19 19 0 1 1 87.900 96", .3, d) + "".join(L(smooth([(12 + 12.4 * j, 150 + 4.6 * i + 1.300 * math.sin(j * 1.3 + i * .9)) for j in range(11)]), .26, DP["lie"]) for i in range(10))
    if m == 9:
        s += L("M100 74A24 24 0 1 1 99.900 74", .3, d) + L("M106 78A20 20 0 1 0 116 112", .2, d) + "".join(L(smooth([(12, 164 + 4 * i), (44, 152 + 4.2 * i), (84, 166 + 3.8 * i), (136, 148 + 4.8 * i)]), .26, DP["fray"]) for i in range(9))
    return s


def page(v, m):
    a = D.MES[m]
    if v == 1:
        return v1(m) + D.big(74, 36, a, 20, mw=100)
    if v == 2:
        return v2(m) + D.big(16, 38, a, 20, a="start", mw=100) + D.t(134, 38, f"{m + 1:02}", 7, "N", SOFT, "end")
    return v3(m) + D.big(74, 34, a, 24, mw=104)


if __name__ == "__main__":
    import os, subprocess, sys, tempfile
    T = tempfile.mkdtemp()
    D.LG = "es"
    out = sys.argv[1]
    N = {1: "1 · La vista desde la casita", 2: "2 · Dibujo de arquitecto", 3: "3 · El número y la línea"}
    css = D.CSS.replace("@page{size:148mm 210mm;margin:0}", "") + "body{background:#e6dbd5;width:max-content;padding:9mm;display:grid;gap:9mm;grid-template-columns:repeat(4,148mm)}.g{background:#fdfaf6 radial-gradient(#cfc4bc .2mm,transparent .25mm) 0 0/5mm 5mm;height:210mm;box-shadow:0 1mm 4mm #8a746855}svg{width:148mm;height:210mm}h2{grid-column:1/-1;font:400 13mm N;margin:3mm 0 -3mm;color:#3a3432}"
    J = []
    for v in (1, 2, 3):
        q = f"<h2>{N[v]}</h2>" + "".join(f'<div class=g><svg viewBox="0 0 148 210">{page(v, m)}</svg></div>' for m in (1, 2, 7, 9))
        open(f"{T}/{v}.html", "w").write(f"<!doctype html><meta charset=utf-8><style>{css}</style>{q}")
    open(f"{T}/r.js", "w").write("const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();await Promise.all([1,2,3].map(async v=>{const p=await b.newPage({deviceScaleFactor:1.3});await p.goto('file://%s/'+v+'.html');await p.evaluate(()=>document.fonts.ready);await p.locator('body').screenshot({path:'%s/estilo_'+v+'.png'})}));await b.close()})()" % (T, out))
    subprocess.run(["node", f"{T}/r.js"], check=True)
