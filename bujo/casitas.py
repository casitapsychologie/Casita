# -*- coding: utf-8 -*-
"""La casita vit les douze mois. casa(m) : la maison du mois ; escena(m) : page d'ouverture ; objeto(m) : petit dessin.
Origine des dessins : milieu du bas, y vers le haut négatif."""
import math, random
from mano import INK, SOFT, MK, DP, f2, smooth, star
W, FLAT = .4, False                                 # épaisseur du trait ; FLAT = au trait seul, à colorier
PAPER = "#fffefc"
A, S_, V_, F_, N_, L_ = (MK[k] for k in ("ango", "soi", "valo", "fray", "nor", "lie"))
_n = [0]


def put(fn, x, y, k=1, a=0, *q, **kw):
    """Place un dessin ; le trait garde la même épaisseur quelle que soit l'échelle."""
    global W
    w, W = W, W / k
    s = f'<g transform="translate({f2(x)} {f2(y)}) rotate({a}) scale({k})">{fn(*q, **kw)}</g>'
    W = w
    return s


def sh(d, c=None, paper=True, w=1, o=.72, ink=INK, dx=.7):
    """Forme : papier, couleur un peu décalée comme au marqueur, puis trait."""
    s = f'<path d="{d}" fill="{PAPER}"/>' if paper else ""
    if c and not FLAT:
        s += f'<path d="{d}" fill="{c}" opacity="{o}" transform="translate({dx} {dx * .8:.2f})"/>'
    return s + (f'<path d="{d}" fill="none" stroke="{ink}" stroke-width="{W * w:.3f}" stroke-linecap="round" stroke-linejoin="round"/>' if w else "")


def ln(d, w=1, c=INK, o=1):
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{W * w:.3f}" stroke-linecap="round" stroke-linejoin="round" opacity="{o}"/>'


def poly(P, close=True, j=.22, seed=0):
    """Segments à main levée, légèrement bombés."""
    r = random.Random(f"{seed}{P}")
    d = f"M{f2(P[0][0])} {f2(P[0][1])}"
    for (a, b), (x, y) in zip(P, P[1:] + (P[:1] if close else [])):
        d += f"Q{f2((a + x) / 2 + r.uniform(-j, j))} {f2((b + y) / 2 + r.uniform(-j, j))} {f2(x)} {f2(y)}"
    return d + ("Z" if close else "")


box = lambda x, y, w, h: poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)])
rbox = lambda x, y, w, h, r: f"M{x + r} {y}H{x + w - r}Q{x + w} {y} {x + w} {y + r}V{y + h - r}Q{x + w} {y + h} {x + w - r} {y + h}H{x + r}Q{x} {y + h} {x} {y + h - r}V{y + r}Q{x} {y} {x + r} {y}Z"


def circ(x, y, r, ry=None, seed=0):
    q = random.Random(f"{seed}{x}{y}")
    return smooth([(x + math.cos(i * math.tau / 10) * r * q.uniform(.985, 1.015), y + math.sin(i * math.tau / 10) * (ry or r) * q.uniform(.985, 1.015)) for i in range(10)], True)


def clip(d, inner):
    _n[0] += 1
    return f'<clipPath id="k{_n[0]}"><path d="{d}"/></clipPath><g clip-path="url(#k{_n[0]})">{inner}</g>'


def arch(x, y, w, h):
    r = w / 2
    return f"M{f2(x - r)} {f2(y)}V{f2(y - h + r)}C{f2(x - r)} {f2(y - h - r * .28)} {f2(x + r)} {f2(y - h - r * .28)} {f2(x + r)} {f2(y - h + r)}V{f2(y)}Z"


def window(x, y, w=8, h=11, c=None, cross=True):
    return sh(arch(x, y, w, h), c, dx=.4) + (ln(f"M{f2(x)} {f2(y)}V{f2(y - h + .4)}M{f2(x - w / 2)} {f2(y - h * .45)}H{f2(x + w / 2)}", .7) if cross else "")


def door(x, y, w=10, h=16, c=None):
    return sh(arch(x, y, w, h), c, dx=.4) + ln(circ(x + w * .27, y - h * .42, .5), .9)


def house(w=60, h=46, rh=27, roof=A, win=None, dc=N_, chim=True, wall=None, shut=None, round_=True):
    """La maison Casita : toit en pente, fenêtres en arche."""
    o = w * .1
    s = sh(box(w * .2, -h - rh * .92, w * .13, rh * .62), None) + sh(box(w * .18, -h - rh * .98, w * .17, 2.6), None) if chim else ""
    s += sh(box(-w / 2, -h, w, h), wall, o=.35)
    s += sh(poly([(-w / 2 - o, -h + o * .5), (0, -h - rh), (w / 2 + o, -h + o * .5)]), roof)
    if round_:
        s += sh(circ(0, -h - rh * .36, w * .075), None) + ln(f"M0 {f2(-h - rh * .36 - w * .075)}V{f2(-h - rh * .36 + w * .075)}M{f2(-w * .075)} {f2(-h - rh * .36)}H{f2(w * .075)}", .7)
    ww, wh, win = w * .15, h * .27, win or [None] * 5
    P = [(-w * .3, -h * .56), (0, -h * .56), (w * .3, -h * .56), (-w * .3, -h * .12), (w * .3, -h * .12)]
    for (x, y), c in zip(P, win):
        if shut:
            for z in (-1, 1):
                s += sh(box(x + z * ww * (.5 if z > 0 else .9), y - wh * .92, ww * .4, wh * .92), shut, dx=.3)
        s += window(x, y, ww, wh, c)
    return s + door(0, 0, w * .17, h * .37, dc)


def smoke(x, y, k=1):
    return f'<g transform="translate({x} {y}) scale({k})">{ln("M0 0C5 -5 -5 -9 0 -14C5 -20 14 -18 13 -12C12 -7 5 -8 6.500 -12")}</g>'


def wind(x, y, k=1):
    return f'<g transform="translate({x} {y}) scale({k})">{ln("M0 0C8 -4 14 3 22 -1C29 -5 26 -12 21 -11C17 -10 18 -5 21 -6M6 4.500C12 2 17 6 24 3.500", .9, SOFT)}</g>'


def flake(x, y, r=2.6):
    s = ""
    for i in range(3):
        a = math.radians(60 * i + 8)
        c, q = math.cos(a), math.sin(a)
        s += f"M{f2(x - c * r)} {f2(y - q * r)}L{f2(x + c * r)} {f2(y + q * r)}"
        for z in (-1, 1):
            for b in (-.6, .6):
                s += f"M{f2(x + z * c * r * .55)} {f2(y + z * q * r * .55)}L{f2(x + z * c * r * .55 + z * math.cos(a + b) * r * .4)} {f2(y + z * q * r * .55 + z * math.sin(a + b) * r * .4)}"
    return ln(s, .8, DP["lie"])


# ---------- les douze maisons ----------
def c1():
    s = house(60, 46, 27, None, [None, N_, None, None, None], F_)
    snow = smooth([(-37, -42), (-34, -48), (-18, -61), (-4, -75.500), (0, -78), (4, -75.500), (18, -61), (34, -48), (37, -42), (33, -40.500), (29, -44.500), (24, -44), (20, -49), (14, -49.500), (10, -57), (5, -58), (0, -65), (-5, -59), (-9, -57), (-13, -50), (-19, -50.500), (-24, -43.500), (-29, -45), (-33, -40.500)], True)
    s += sh(snow, L_, o=.3) + sh(smooth([(10.500, -73), (12, -77), (17, -78), (22, -76.500), (23, -72.500), (17, -71.500)], True), L_, o=.3)
    return s + "".join(sh(smooth([(x - 4.7, y), (x - 2, y - 2), (x + 2, y - 2), (x + 4.7, y), (x, y + 1)], True), L_, o=.3, dx=.3) for x, y in ((-18, -25), (0, -25), (18, -25), (-18, -4.800), (18, -4.800)))


def c2():
    s = ln("M-46 5H44Q53 5 55 -2", 1.3) + ln("M-44 7.200H46Q56 7.200 58 -.500", 1.3) + sh(box(-22, 0, 9, 5), None) + sh(box(13, 0, 9, 5), None) + house(54, 40, 24, F_, [None, None, None, S_, S_], L_)
    for x, z in ((-34, -7), (35, -9)):
        s += ln(f"M{x} -30L{x + z} 6", 1.2) + ln(circ(x + z * .87, 1.500, 2.4, .9)) + sh(box(x - 1, -34, 2.4, 6), A, dx=.2)
    return s


def egg(w=20, h=27, c=(A, S_, N_), p=0):
    d = f"M0 0C{f2(-w * .62)} 0 {f2(-w * .62)} {f2(-h * .56)} {f2(-w * .3)} {f2(-h * .86)}Q0 {f2(-h * 1.13)} {f2(w * .3)} {f2(-h * .86)}C{f2(w * .62)} {f2(-h * .56)} {f2(w * .62)} 0 0 0Z"
    z, q = h / 27, ""
    zig = lambda y, a, st: "M" + "L".join(f"{f2(-w * .7 + st * i)} {f2(y + (a if i % 2 else -a))}" for i in range(int(w * 1.4 / st) + 2))
    wav = lambda y, a, st: smooth([(-w * .7 + st * i, y + (a if i % 2 else -a)) for i in range(int(w * 1.4 / st) + 2)])
    dots = lambda y, r, st: "".join(sh(circ(-w * .7 + st * i, y, r), c[2], dx=.15) for i in range(int(w * 1.4 / st) + 2))
    band = lambda y, hh, k: "" if FLAT else f'<rect x="{-w}" y="{f2(y)}" width="{2 * w}" height="{f2(hh)}" fill="{k}" opacity=".7"/>'
    if p == 0:
        q = band(-h * .72, h * .17, c[0]) + ln(wav(-h * .72, .5 * z, 2.6 * z)) + ln(wav(-h * .55, .5 * z, 2.6 * z)) + ln(zig(-h * .635, .9 * z, 1.8 * z)) + band(-h * .24, h * .12, c[1]) + ln(wav(-h * .24, .4 * z, 2 * z)) + ln(wav(-h * .12, .4 * z, 2 * z)) + dots(-h * .84, .9 * z, 3.6 * z)
    elif p == 1:
        q = "".join(dots(-h * (.1 + .17 * i), 1.15 * z, 5 * z) for i in range(6))
    else:
        q = "".join(band(-h * (.2 + .24 * i), h * .11, c[i % 3]) + ln(zig(-h * (.2 + .24 * i), .7 * z, 1.9 * z)) + ln(zig(-h * (.09 + .24 * i), .7 * z, 1.9 * z)) for i in range(4))
    return sh(d) + clip(d, q) + ln(d)


def c3():
    s = sh(box(15, -103, 8, 22), None) + sh(box(13.800, -105, 10.400, 2.6), None)
    d = "M0 0C-49 0 -49 -55 -24 -84Q0 -111 24 -84C49 -55 49 0 0 0Z"
    top = smooth([(-60, -58)] + [(-48 + 8 * i, -58 + (3 if i % 2 else -3)) for i in range(13)] + [(60, -58)])
    q = ("" if FLAT else f'<path d="{top}V-120H-60Z" fill="{A}" opacity=".72"/>') + ln(top) + ln(smooth([(-48 + 8 * i, -53 + (3 if i % 2 else -3)) for i in range(13)]))
    q += "".join(sh(circ(-36 + 9 * i, -66 - (4 if i % 2 else 0), 1.5), None) for i in range(9)) + ln("M" + "L".join(f"{-40 + 5 * i} {-79 + (2.500 if i % 2 else -2.500)}" for i in range(17))) + ln(smooth([(-40 + 6 * i, -87 + (1.200 if i % 2 else -1.200)) for i in range(14)]))
    q += ("" if FLAT else f'<rect x="-60" y="-8" width="120" height="9" fill="{V_}" opacity=".7"/>') + ln(smooth([(-60 + 5 * i, -8 + (1 if i % 2 else -1)) for i in range(25)]))
    return s + sh(d) + clip(d, q) + ln(d, 1.15) + window(-20, -26, 11, 16, S_) + window(20, -26, 11, 16, N_) + window(0, -33, 11, 15) + sh(poly([(-12, -21), (0, -29), (12, -21)]), F_) + door(0, 0, 13, 20, L_)


def umbrella(r=12, c=(S_, None), pole=0, hook=True):
    P, n = [], 6
    s = ln(f"M0 {f2(-r * .98)}V{f2(-r * 1.14)}", 1.6)
    xs = [-r, -r * .72, -r * .27, r * .27, r * .72, r]
    if pole:
        s += ln(f"M0 0V{pole}", 1.4) + (ln(f"M0 {pole}q0 {f2(r * .2)} {f2(r * .13)} {f2(r * .2)}q{f2(r * .13)} 0 {f2(r * .13)} {f2(-r * .16)}", 1.6) if hook else "")
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        k = c[i % 2]
        s += sh(f"M{f2(a)} 0Q{f2(a * .95)} {f2(-r * .8)} 0 {f2(-r * .985)}Q{f2(b * .95)} {f2(-r * .8)} {f2(b)} 0Q{f2((a + b) / 2)} {f2(-r * .13)} {f2(a)} 0Z", k, dx=.25)
    return s


def c4():
    return put(umbrella, 0, -62, 1, 0, 52, (S_, None), 30, False) + house(56, 40, 23, A, [None, None, None, None, None], V_, chim=False, round_=False)


def shirt(c=L_):
    return sh(poly([(-3, -17), (-9.500, -14), (-12, -7.500), (-8.500, -6), (-7, -9), (-7, 0), (7, 0), (7, -9), (8.500, -6), (12, -7.500), (9.500, -14), (3, -17)]), c) + sh("M-3 -17Q0 -12.500 3 -17Z")


def sock(c=A):
    return sh(poly([(-2.500, -13), (2.500, -13), (2.500, -5), (7, -2.500), (6.500, 0), (.5, 0), (-2.500, -3)]), c) + ln("M-2.500 -10.500H2.500")


def sheet(c=N_):
    return sh(poly([(-9, -20), (9, -20), (8.500, 0), (3, -1), (-3, 0), (-9, -1)]), c) + ln("M-9 -5Q0 -4 8.700 -5M-9 -7Q0 -6 8.800 -7")


def c5():
    s = house(50, 46, 24, V_, [None, F_, None, None, None], A, shut=N_)
    return s


def note(c=S_, two=True):
    s = ln("M-4 -3V-21L7 -24V-6M-4 -17.500L7 -20.500", 1.2) if two else ln("M0 -3V-21Q6 -17 5 -11", 1.2)
    return s + (sh(circ(-6.500, -2.500, 3, 2.2), c, dx=.3) + sh(circ(4.500, -5.500, 3, 2.2), c, dx=.3) if two else sh(circ(-2.500, -2.500, 3, 2.2), c, dx=.3))


def bulbs(x1, y1, x2, y2, sag, n, seed=0):
    C = [A, N_, V_, S_, F_, L_]
    q = lambda t: (x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t))
    s = ln(smooth([q(i / 12) for i in range(13)]))
    for i in range(n):
        x, y = q((i + .5) / n)
        s += sh(box(x - .8, y, 1.6, 1.500), dx=.1) + sh(smooth([(x - .9, y + 1.500), (x - 1.9, y + 4), (x, y + 6), (x + 1.9, y + 4), (x + .9, y + 1.500)], True), C[(i + seed) % 6], dx=.2)
    return s


def c6():
    return house(58, 46, 26, L_, [N_, None, N_, None, N_], F_)


def c7():
    s = ln("M50 -10V-92M56 -10V-92", 1.1) + sh(rbox(46.500, -96, 13, 5, 2), A, dx=.3)
    s += "".join(sh(circ(x, 1, 4.500), None) + ln(circ(x, 1, 1.4)) for x in (-30, 30))
    s += sh(box(14, -88, 8, 16), None) + sh(box(12.800, -90, 10.400, 2.6), None)
    s += sh(rbox(-47, -58, 94, 56, 7), L_) + sh(poly([(-53, -55), (0, -90), (53, -55)]), F_)
    s += sh(circ(0, -67, 4.500)) + ln("M0 -71.500V-62.500M-4.500 -67H4.500", .7)
    for x in (-37, 31):
        s += sh(box(x, -55, 6, 53), N_, dx=.3) + sh(box(x - 1, -22, 8, 6), dx=.2) + ln(f"M{x + 3} -20V-17")
    s += window(-17, -28, 11, 16) + window(17, -28, 11, 16) + door(0, -2, 13, 21, A)
    s += f'<g transform="translate(-18 -13) rotate(-8)">{sh(circ(0, 0, 6, 5), V_, dx=.3)}{ln("M-3.500 1.500L-1 -2L1 .5L2.200 -1L4 1.500")}</g><g transform="translate(19 -14) rotate(7)">{sh(box(-6, -4, 12, 8), N_, dx=.3)}{ln(circ(2.500, -1, 1.500))}{ln("M-4 1.800Q-2 .6 0 1.800T4 1.800")}</g>'
    return s + ln("M47 -44Q60 -44 58 -34") + sh(poly([(55, -34), (61, -34), (62, -22), (58.500, -19.500), (54.500, -22)]), A, dx=.3) + ln(circ(58.300, -31.500, .8))


def hull(c=F_):
    return sh("M-46 -19Q0 -12 50 -21Q46 -4 34 0H-31Q-43 -5 -46 -19Z", c) + ln("M-44 -13Q0 -6 48 -15")


def c8():
    s = ln("M-32 -18V-82", 1.3) + sh("M-32 -82Q-25 -85 -19 -81T-7 -81L-9 -73Q-15 -71 -20 -73T-32 -72Z", A)
    s += put(house, 6, -14, .92, 0, 50, 36, 22, S_, [None, None, None, None, None], N_) + hull()
    s += "".join(sh(circ(x, y, 2.4)) for x, y in ((-24, -7.500), (-4, -6), (16, -6.500), (34, -9)))
    return s + ln("M50 -21L58 -26")


def book(w, h, c, t=0):
    s = sh(poly([(-w / 2, -h), (w / 2, -h), (w / 2, 0), (-w / 2, 0)]), c, dx=.4)
    return s + ln(f"M{-w / 2 + 6} {-h}V0M{-w / 2 + 8} {-h}V0M{w / 2 - 9} {-h}V0") + (sh(box(-9, -h * .72, 20, h * .44), dx=.1) if t else ln(f"M-10 {-h * .5}H14", .8))


def pencil(L=40, c=N_):
    return sh(poly([(-2.6, 0), (2.6, 0), (2.6, -L), (0, -L - 7), (-2.6, -L)]), c, dx=.3) + ln(f"M-2.6 {-L}Q-1.300 {-L + 1.500} 0 {-L}T2.6 {-L}M-.9 -4V{-L + 1}M.9 -4V{-L + 1}M-1 {-L - 4.300}H1M-2.6 -4H2.6M-2.6 -2.600H2.6", .8)


def c9():
    y, s = 0, ""
    for w, h, c, dx, t in ((100, 12, L_, 0, 0), (88, 10, F_, 4, 1), (94, 13, V_, -2, 0), (78, 10, S_, 2, 1)):
        s += put(book, dx, y, 1, 0, w, h, c, t)
        y -= h
    s += put(pencil, 13.500, y - 47, 1, 6, 24, N_) + put(house, 0, y, 1, 0, 52, 40, 23, A, [None, N_, None, None, None], V_, chim=False)
    return s


def pumpkin(c=F_, face=False):
    s = ln("M0 -14Q0 -19 4 -20.500", 1.600) + ln("M1 -18Q8 -23 9 -17.500Q9 -15 6.500 -15.500", .9)
    s += sh("M0 -15C-4 -17.500 -13 -16 -13 -7.500C-13 0 -5 1.200 0 0C5 1.200 13 0 13 -7.500C13 -16 4 -17.500 0 -15Z", c)
    return s + ln("M0 -15C-3.500 -12 -3.500 -3 0 0C3.500 -3 3.500 -12 0 -15M-4 -15.800C-10 -12 -9.500 -3 -5 .2M4 -15.800C10 -12 9.500 -3 5 .2")


def cat():
    return sh("M-4 0C-5.500 -6 -3 -8.500 -2.500 -10.500L-3 -14.500L-.8 -13L1.500 -14.500L1.800 -10.500C4.500 -8 4.500 -3 4 0Z", None).replace(PAPER, INK) + ln("M3.500 -.6Q10 0 9 5Q8.500 8 10.500 9", 2)


def c10():
    s = f'<g transform="skewX(-5)">{house(46, 58, 34, S_, [N_, None, None, None, N_], F_)}</g>'
    return s + put(cat, 19.800, -93, .85)


def mug(c=F_):
    return ln("M9 -13Q16.500 -13 15 -7.500Q13.500 -3 8 -3.500", 1.3) + sh("M-10 -16H10Q10.500 -5 6.500 0H-6.500Q-10.500 -5 -10 -16Z", c) + sh(circ(0, -16, 10, 2.1), N_, dx=.1) + "".join(ln(smooth([(x, -20), (x + 1.500, -23), (x - 1.500, -26), (x + .8, -29)])) for x in (-4, .5, 5))


def c11():
    s = house(60, 48, 27, L_, [None, None, None, None, None], N_, round_=False)
    hat = "M-17.500 -61C-15 -77 -6 -86 0 -86C6 -86 15 -77 17.500 -61Z"
    s += sh(circ(0, -89, 5), N_) + "".join(ln(f"M{f2(math.cos(a) * 1.500)} {f2(-89 + math.sin(a) * 1.500)}L{f2(math.cos(a) * 4)} {f2(-89 + math.sin(a) * 4)}", .7) for a in (i * math.tau / 9 for i in range(9)))
    s += sh(hat, A) + clip(hat, "".join(ln(f"M{x} -86Q{x * 2.2} -74 {x * 2.8} -60", .8) for x in (-6, -4, -2, 0, 2, 4, 6))) + sh(rbox(-20, -64, 40, 7.500, 3), F_) + "".join(ln(f"M{-17 + 3.4 * i} -62.500V-58", .8) for i in range(11))
    sc = "M-33 -28Q0 -20.500 33 -28L33 -19Q0 -11 -33 -19Z"
    end = poly([(13, -22), (23, -23.500), (25, 3), (15, 4)])
    st = lambda: "".join("" if FLAT else f'<path d="M{x} -32L{x + 5} -32L{x + 5} -8L{x} -8Z" fill="{N_}" opacity=".8"/>' for x in range(-32, 32, 11))
    s += sh(end, F_) + ln("M14 -13L23.700 -14M14.300 -9L24 -10M14.700 -3L24.500 -4M14.900 0L24.800 -1", .8) + "".join(ln(f"M{15.500 + 2.2 * i} {3.900 - .1 * i}V8") for i in range(5))
    return s + sh(sc, F_) + clip(sc, st() + "".join(ln(f"M{x} -31V-9", .7) for x in range(-32, 34, 11)) + "".join(ln(f"M{x + 5} -31V-9", .7) for x in range(-32, 34, 11))) + ln(sc) + sh(circ(18, -19, 6, 5.500), F_)


def bow(c=A):
    s = sh("M0 0C-5 -9 -17 -11 -17 -3C-17 4 -6 4 0 0Z", c) + sh("M0 0C5 -9 17 -11 17 -3C17 4 6 4 0 0Z", c) + ln("M-3 -1Q-9 -4 -12 -3M3 -1Q9 -4 12 -3", .8)
    return sh("M-1 1Q-5 8 -11 10L-8 11.500L-7.500 14.500Q-1 10 1 2Z", c) + sh("M1 1Q5 8 11 10L8 11.500L7.500 14.500Q1 10 -1 2Z", c) + s + sh(circ(0, 0, 2.8), c, dx=.2)


def gift(w=18, h=15, c=V_, r=A):
    return sh(box(-w / 2, -h, w, h), c) + sh(box(-w / 2 - 1.200, -h - 3, w + 2.4, 4), c) + sh(box(-1.700, -h - 3, 3.4, h + 3), r, dx=.2) + put(bow, 0, -h - 3, .42, 0, r)


def c12():
    s = house(62, 48, 28, V_, [None, None, None, None, None], N_, chim=False, round_=False)
    s += sh("M-31 -27H31V-21.500H-31Z", A, dx=.3) + bulbs(-36, -46, 0, -75, 3, 5, 0) + bulbs(0, -75, 36, -46, 3, 5, 3)
    return s + put(bow, 0, -77, 1.150, 0, A)


CASA = [c1, c2, c3, c4, c5, c6, c7, c8, c9, c10, c11, c12]


# ---------- petits dessins (environ 24 mm de haut) ----------
def skis():
    k = lambda: sh("M-1.600 0V-21Q-1.600 -25.500 1.500 -26.500Q1.800 -25 1.600 -21V0Z", F_, dx=.2) + ln("M-1.600 -9H1.600M-1.600 -12H1.600", .8)
    p = lambda: ln("M0 0V-21", 1.2) + ln(circ(0, -2.500, 2, .8)) + sh(box(-.9, -24, 1.800, 5), S_, dx=.1)
    return put(p, 8, 0, 1, -14) + put(p, -8, 0, 1, 14) + put(k, 4, 0, 1, -16) + put(k, -4, 0, 1, 16)


def bigflake():
    return put(lambda: flake(0, 0, 1), 0, -12, 11.500) + ln(circ(0, -12, 3.2), .9, DP["lie"])


OBJ = [bigflake, skis, lambda: egg(19, 25, (A, S_, N_), 0), lambda: put(umbrella, 0, -11, 1, 0, 12.500, (S_, None), 8),
       lambda: ln("M-15 -22Q0 -19 15 -22") + put(shirt, 0, -3) + sh(box(-3.300, -21.500, 1.300, 3.4), N_, dx=.1) + sh(box(2, -21.500, 1.300, 3.4), N_, dx=.1), note,
       lambda: ln("M-5 -17V-21.500Q-5 -23 -3.500 -23H3.500Q5 -23 5 -21.500V-17", 1.3) + sh(rbox(-14, -17, 28, 17, 2.500), L_) + sh(box(-9.500, -17, 3, 17), N_, dx=.2) + sh(box(6.500, -17, 3, 17), N_, dx=.2) + sh(circ(0, -8.500, 3.4), A, dx=.2),
       lambda: ln("M0 -5V-25", 1.2) + sh("M1.500 -24Q11 -15 12 -7.500H1.500Z", None) + sh("M-1.500 -21Q-8 -14 -9.500 -7.500H-1.500Z", S_) + sh("M-13 -5H14Q12 0 8 0H-8Q-12 0 -13 -5Z", F_),
       lambda: put(book, 0, 0, 1, 0, 28, 5, L_) + put(book, 1, -5, 1, 0, 24, 5, A) + put(book, -1, -10, 1, 0, 26, 4.500, V_) + put(pencil, -11, -17.400, .8, 90, 22), pumpkin, mug, gift]


def objeto(m, x, y, k=1, a=0, flat=False):
    global FLAT
    o, FLAT = FLAT, flat
    s = put(OBJ[m], x, y, k, a)
    FLAT = o
    return s


# ---------- pages d'ouverture ----------
def hills(P, c=None, o=.35):
    d = smooth(P)
    return ("" if FLAT or not c else f'<path d="{d}V203H{P[0][0]}Z" fill="{c}" opacity="{o}"/>') + ln(d)


def escena(m):
    s = ""
    FL = lambda *P: "".join(flake(*p) for p in P)
    if m == 0:
        s = hills([(8, 170), (30, 164), (60, 169), (95, 166), (118, 161), (140, 166)], L_, .22) + put(c1, 74, 171, 1.12) + smoke(89.500, 81, 1)
        s += "".join(ln(circ(74 + (3.4 if i % 2 else -3.4) + i * i * .32, 176.500 + 3.1 * i, 1.7, .9), .9, DP["lie"]) for i in range(7))
        return s + FL((22, 74, 4), (40, 104, 2.8), (18, 128, 3), (125, 112, 3.2), (131, 138, 2.6), (50, 68, 2.4), (28, 186, 2.6), (124, 184, 3.4), (116, 66, 2.6))
    if m == 1:
        s = ln(poly([(8, 124), (30, 88), (39, 100), (62, 62), (88, 104), (103, 84), (140, 138)], False, .8), 1)
        s += "" .join(sh(poly(P, j=.3), L_, o=.4, w=.9) for P in ([(30, 88), (22.500, 100.300), (27, 98.500), (30, 102), (33, 97), (37, 97.500)], [(62, 62), (50, 81), (56, 78), (61, 84), (66, 77), (74, 82)], [(103, 84), (95.500, 94), (100, 92), (104, 97), (107, 92.500), (111, 95)]))
        s = s + sh("M8 128Q60 146 140 187V203H8Z", L_, w=0, o=.22, dx=0) + ln("M8 128Q60 146 140 187", 1.1)
        s += put(c2, 79, 150, .98, 22) + ln("M8 135Q30 141 41 146M8 138.500Q28 144 39 149") + "".join(ln(f"M{a} {b}l-{q} -{q * .4:.1f}", .9, SOFT) for a, b, q in ((37, 116, 15), (33, 124, 11), (44, 109, 10)))
        return s + FL((18, 158, 3), (40, 176, 3.4), (70, 190, 2.8), (124, 66, 2.6), (20, 66, 3), (106, 62, 2.4), (126, 112, 3))
    if m == 2:
        s = ln(smooth([(10, 180), (34, 178), (74, 181), (112, 178), (138, 181)])) + put(c3, 74, 180, 1.05)
        E = ((23, 184, .95, -8, 1, (S_, None, S_)), (36, 193, .75, 12, 2, (N_, A, V_)), (118, 186, 1, 9, 0, (V_, N_, F_)), (131, 194, .7, -14, 1, (A, None, A)), (105, 196, .62, -6, 2, (L_, F_, S_)))
        return s + "".join(put(egg, x, y, k, a, 20, 27, c, p) for x, y, k, a, p, c in E)
    if m == 3:
        s = put(c4, 74, 176, 1.05)
        r = random.Random(4)
        s = "".join(ln(f"M{f2(x)} {f2(y)}l-1.300 6", 1, DP["lie"]) for x, y in ((12 + 9.700 * i + r.uniform(-2, 2), 50 + 17 * j + r.uniform(-5, 5)) for i in range(14) for j in range(8)) if not (14 < x < 134 and y > 104 - 38 * math.sqrt(max(0, 1 - ((x - 74) / 62) ** 2)))) + s
        s += "".join(sh(circ(x, y, w, w * .2), L_, o=.45) + ln(circ(x, y, w * .55, w * .1), .8) for x, y, w in ((40, 188, 20), (106, 192, 24), (76, 197, 10)))
        return s
    if m == 4:
        s = ln(smooth([(8, 184), (40, 182), (90, 185), (140, 183)])) + ln("M131 184V108M125 113H137", 1.5) + put(c5, 45, 183, 1.05)
        rope = lambda t, y1, y2, sg: (73 + (131 - 73) * t, y1 + (y2 - y1) * t + sg * 4 * t * (1 - t))
        for y1, y2, sg, L in ((132, 113, 7, ((.18, sock, A, 4), (.34, sock, A, -3), (.66, shirt, L_, 5))), (154, 150, 7, ((.25, shirt, S_, -4), (.68, sheet, N_, 3)))):
            s += ln(smooth([rope(i / 10, y1, y2, sg) for i in range(11)]))
            for t_, fn, c, a in L:
                x, y = rope(t_, y1, y2, sg)
                h = {sock: 13, shirt: 17, sheet: 20}[fn]
                w = {sock: 1.6, shirt: 2.6, sheet: 7.500}[fn]
                s += f'<g transform="rotate({a} {f2(x)} {f2(y)})">{put(fn, x, y + h, 1, 0, c)}{"".join(sh(box(x + z * w - .7, y - 1.300, 1.4, 3.6), F_, dx=.1) for z in (-1, 1))}</g>'
        s += "".join(wind(x, y) for x, y in ((86, 98), (100, 78), (28, 74)))
        return s + put(lambda: sh("M-7 -12H7L5.500 0H-5.500Z", L_) + ln("M-7 -12Q0 -23 7 -12") + "".join(ln(circ(a, b, c)) for a, b, c in ((-3, -14, 2.200), (1.500, -14.500, 2.600), (5, -13.500, 1.600))), 90, 195, 1)
    if m == 5:
        sun = circ(74, 118, 50)
        s = (f'<path d="{sun}" fill="{N_}" opacity=".55"/>' if not FLAT else "") + ln(sun, .9, DP["nor"]) + "".join(ln(f"M{f2(74 + math.cos(a) * 54)} {f2(118 + math.sin(a) * 54)}L{f2(74 + math.cos(a) * r)} {f2(118 + math.sin(a) * r)}", .9, DP["nor"]) for i, a in enumerate(math.radians(-172 + 14.900 * i) for i in range(12)) for r in ((60 if i % 2 else 63),))
        s += ln(smooth([(8, 184), (45, 183), (100, 185), (140, 183)])) + put(c6, 74, 184, 1.08) + ln("M14 184V120M134 184V120", 1.5) + bulbs(14, 121, 74, 106, 9, 8) + bulbs(74, 106, 134, 121, 9, 8, 2)
        return s + "".join(put(note, x, y, k, a, c, t_) for x, y, k, a, c, t_ in ((30, 166, .8, -10, A, True), (24, 148, .6, 12, V_, False), (120, 168, .75, 10, S_, True), (126, 148, .6, -8, F_, False)))
    if m == 6:
        s = ln(smooth([(8, 172), (50, 170), (100, 173), (140, 171)])) + ln("M8 194Q70 190 140 195") + "".join(ln(f"M{x} 183.500h9", 1.4) for x in range(14, 136, 18))
        s += "".join(ln(f"M{x} {y}h{w}", .9, SOFT) for x, y, w in ((9, 134, 12), (12, 144, 9), (9, 154, 11)))
        s += "".join(sh(smooth([(x, y), (x + 3 * k, y - 5 * k), (x + 9 * k, y - 6 * k), (x + 14 * k, y - 9 * k), (x + 20 * k, y - 5 * k), (x + 26 * k, y - 4 * k), (x + 27 * k, y), (x + 13 * k, y + .8)], True), L_, o=.3) for x, y, k in ((14, 78, 1), (98, 66, .8)))
        return s + put(c7, 72, 173.500, 1)
    if m == 7:
        s = (f'<path d="{circ(36, 148, 21)}" fill="{F_}" opacity=".55"/>' if not FLAT else "") + ln(circ(36, 148, 21), .9, DP["fray"])
        s += "".join(ln(f"M{x - 5} {y - 2}Q{x - 2} {y - 4.500} {x} {y}Q{x + 2} {y - 4.500} {x + 5} {y - 2}") for x, y in ((112, 82), (124, 92), (30, 88)))
        s += put(c8, 76, 165, 1.08, -3)
        for j in range(5):
            y, a = 163 + 8.500 * j, 2.3
            P = [(6 + 8.500 * i, y + (a if (i + j) % 2 else -a)) for i in range(17)]
            d = smooth(P)
            s += f'<path d="{d}V203H6Z" fill="{PAPER}"/>' + ("" if FLAT else f'<path d="{d}V203H6Z" fill="{L_}" opacity="{.2 + .09 * j:.2f}"/>') + ln(d, 1, DP["lie"])
        return s
    if m == 8:
        s = put(c9, 74, 191, 1.02) + ln("M10 191.500H138") + put(pencil, 17, 190, .8, 7, 34, A)
        return s + "".join(star(x, y, r_) for x, y, r_ in ((26, 98, 2.4), (122, 86, 2.8), (34, 74, 1.7), (116, 116, 1.6)))
    if m == 9:
        moon = circ(86, 104, 40)
        s = (f'<path d="{moon}" fill="{N_}" opacity=".5"/>' if not FLAT else "") + ln(moon, .9, DP["nor"]) + "".join(ln(circ(x, y, r_), .8, DP["nor"]) for x, y, r_ in ((112, 92, 5), (106, 118, 3.2), (116, 108, 2)))
        s += put(c10, 76, 162, .98) + sh("M8 184Q40 160 76 160Q112 160 140 180V203H8Z", None, w=0) + (f'<path d="M8 184Q40 160 76 160Q112 160 140 180V203H8Z" fill="{V_}" opacity=".35"/>' if not FLAT else "") + ln("M8 184Q40 160 76 160Q112 160 140 180") + ln("M72 160Q66 172 78 180T70 203M81 160Q77 171 90 181T86 203", .9)
        s += put(pumpkin, 34, 193, 1.15, -4) + put(pumpkin, 54, 197, .7, 6, N_) + put(pumpkin, 114, 195, .95, 5)
        return s + "".join(wind(x, y) for x, y in ((12, 122), (16, 98)))
    if m == 10:
        s = "".join(ln(smooth([(x, y), (x + w / 3, y - 1.200), (x + 2 * w / 3, y + 1.200), (x + w, y)]), .9, "#a99b91") for x, y, w in ((8, 92, 34), (14, 100, 22), (106, 84, 32), (112, 92, 22), (8, 142, 22), (118, 134, 22), (112, 150, 28)))
        s += put(c11, 66, 180, 1.12) + ln(smooth([(8, 181), (50, 180), (100, 182), (140, 180)]))
        return s + put(mug, 117, 192, 1.25)
    s = put(c12, 74, 178, 1.12) + ln(smooth([(8, 179), (45, 177), (100, 180), (140, 178)]))
    s += put(gift, 26, 186, 1, -3, 20, 16, S_, N_) + put(gift, 41, 194, .75, 4, 18, 13, F_, L_) + put(gift, 121, 187, 1.05, 3, 18, 21, L_, A) + put(gift, 105, 195, .7, -4, 20, 12, N_, V_)
    return s + FL((22, 76, 3.4), (38, 98, 2.6), (18, 124, 3), (128, 78, 3), (114, 100, 2.6), (130, 130, 3.2), (46, 62, 2.4), (106, 62, 2.4))
