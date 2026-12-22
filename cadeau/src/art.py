# -*- coding: utf-8 -*-
"""Illustrations aquarelle + encre du carnet (même recette que les stickers de l'agenda Casita 2027).
Unités : millimètres sur une page de 148 x 210."""
import math
import random

TERRA, SAUGE, SABLE = "#c87060", "#5a9465", "#a07850"


def _hex(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def mix(a, b, t):
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(_hex(a), _hex(b)))


_n = 0


def reset():
    global _n
    _n = 0


def wash(shape, op=.9, seed=1, rough=5, edge=.45, freq=.045):
    """Lavis : bords irréguliers, auréole de pigment, grain du papier."""
    global _n
    _n += 1
    u = f"w{_n}"
    return f'''<filter id="{u}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="4" seed="{seed}" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="{rough}" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feGaussianBlur in="d" stdDeviation=".16" result="b"/>
<feMorphology in="b" operator="erode" radius="{edge}" result="e"/><feGaussianBlur in="e" stdDeviation="{edge * .7:.2f}" result="e2"/>
<feComposite in="b" in2="e2" operator="out" result="edge"/>
<feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="{seed + 7}" result="g"/>
<feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -.9 1.2" result="ga"/>
<feComposite in="b" in2="ga" operator="in" result="grain"/>
<feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="{seed + 11}" result="p"/>
<feColorMatrix in="p" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.9 0 0 0 -.2" result="pa"/>
<feComposite in="grain" in2="pa" operator="in" result="pool"/>
<feComponentTransfer in="grain" result="rest"><feFuncA type="linear" slope=".5"/></feComponentTransfer>
<feComponentTransfer in="edge" result="edge2"><feFuncA type="linear" slope=".6"/></feComponentTransfer>
<feMerge><feMergeNode in="rest"/><feMergeNode in="pool"/><feMergeNode in="edge2"/></feMerge></filter>
<g filter="url(#{u})" opacity="{op}">{shape}</g>'''


def ink(shape, w=.32, col=None, op=.9):
    return (f'<g fill="none" stroke="{col or mix(TERRA, "#2b2230", .45)}" stroke-width="{w}" opacity="{op}" '
            f'stroke-linecap="round" stroke-linejoin="round">{shape}</g>')


def splat(cx, cy, r0, r1, col, seed, n=7):
    r = random.Random(seed)
    o = ""
    for _ in range(n):
        a, d = r.uniform(0, 6.28), r.uniform(r0, r1)
        o += f'<circle cx="{cx + d * math.cos(a):.1f}" cy="{cy + d * math.sin(a):.1f}" r="{r.uniform(.2, .75):.2f}" fill="{col}" opacity=".4"/>'
    return o


# ---------- icônes rondes, format 100 x 100, comme les stickers de l'agenda ----------
ICONS = {
    # nom : (couleur, aplats, traits)
    "pas": (TERRA, '<path d="M24 74V62H42V50H60V38H78V74Z"/>', '<path d="M20 74H80M24 74V62H42V50H60V38H78V74M69 38V22L79 26L69 30"/>'),
    "obstacle": (SABLE, '<path d="M24 72C20 52 34 36 50 36C68 36 80 52 76 72Z"/>', '<path d="M18 72H82M24 72C20 52 34 36 50 36C68 36 80 52 76 72M42 50L50 58L46 68M62 47L66 55"/>'),
    "strategie": (SAUGE, '<path d="M20 62C34 34 66 34 80 62V68C66 46 34 46 20 68Z"/>', '<path d="M20 62C34 34 66 34 80 62M20 68C34 46 66 46 80 68M35 45V54M50 41V51M65 45V54M18 77C26 72 32 82 40 77S54 72 62 77S76 82 82 77"/>'),
    "depart": (TERRA, '<path d="M30 64A20 20 0 0 1 70 64Z"/>', '<path d="M18 64H82M30 64A20 20 0 0 1 70 64M50 36V26M27 44L20 37M73 44L80 37M32 73H68M41 81H59"/>'),
}


def sticker(name, cx, cy, d, seed):
    col, w, l = ICONS[name]
    k = d / 100
    return (f'<circle cx="{cx}" cy="{cy + d * .02:.2f}" r="{d * .5:.2f}" fill="#7a3a3a" opacity=".09"/><circle cx="{cx}" cy="{cy}" r="{d * .49:.2f}" fill="#fffdfa"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{d * .445:.2f}" fill="none" stroke="{col}" stroke-width=".12" opacity=".6"/>'
            + wash(f'<ellipse cx="{cx}" cy="{cy}" rx="{d * .34:.2f}" ry="{d * .31:.2f}" fill="{mix(col, "#ffffff", .55)}"/>', .6, seed, rough=d * .12, edge=.15, freq=1.2 / d)
            + f'<g transform="translate({cx} {cy}) scale({k * .76:.4f}) translate(-50 -50)">'
            + wash(f'<g fill="{mix(col, "#ffffff", .12)}" transform="translate(2.5 2)">{w}</g>', .8, seed + 3, rough=6, edge=1.2)
            + ink(l, 2.5, mix(col, "#2b2230", .35), 1) + '</g>' + splat(cx, cy, d * .32, d * .42, col, seed, 4))


# ---------- les six casitas de l'agenda 2027 ----------
FACE = "#4d2f2f"
CASAS = {  # c : trait, m : corps, b : fond pastel, d : texte
    "ango": dict(c="#c98080", m="#f3c8c8", b="#fce8e8", d="#9b5c5c"), "soi": dict(c="#7a85c8", m="#d0d4f0", b="#edeffb", d="#5a67b5"),
    "valo": dict(c="#5a9465", m="#c0dcc8", b="#edf5ee", d="#446b4a"), "fray": dict(c="#c87060", m="#f0d0c8", b="#fdeeea", d="#a04a3a"),
    "nor": dict(c="#a07850", m="#ddd0c0", b="#f5ede5", d="#7d5a38"), "lie": dict(c="#3f5c77", m="#ccdae5", b="#e8eef3", d="#3f5c77")}


def _acc(k):
    col, mid = CASAS[k]["c"], CASAS[k]["m"]
    if k == "nor":
        return "".join(f'<circle cx="{60 + 4.2 * x}" cy="{8 + 4.2 * y}" r="3.4" fill="{mid}" stroke="{col}" stroke-width="1.3"/>'
                       for x, y in [(0, -1), (.95, -.31), (.59, .81), (-.59, .81), (-.95, -.31)]) + f'<circle cx="60" cy="8" r="2.4" fill="{col}"/>'
    d = {"ango": "M50 12a5 5 0 0 1 9-3a6 6 0 0 1 11 3a4 4 0 0 1 0 8H52a4 4 0 0 1-2-8z",
         "soi": "M60 2l2.4 5 5.4.6-4 3.7 1.1 5.3L60 14l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z",
         "valo": "M60 9C56 2 49 3 48 6C51 10 56 11 60 9zM60 8C64 1 71 2 72 5C69 9 64 10 60 8z",
         "fray": "M60 0c.8 5 3 7.2 8 8c-5 .8-7.2 3-8 8c-.8-5-3-7.2-8-8c5-.8 7.2-3 8-8z",
         "lie": "M60 16c-6-4-8.5-6.5-8.5-9.5c0-2.6 2-4.4 4.3-4.4c1.8 0 3.3 1 4.2 2.6c.9-1.6 2.4-2.6 4.2-2.6c2.3 0 4.3 1.8 4.3 4.4c0 3-2.5 5.5-8.5 9.5z"}[k]
    stem = f'<path d="M60 16V8" stroke="{col}" stroke-width="2.4" stroke-linecap="round"/>' if k == "valo" else ""
    return stem + f'<path d="{d}" fill="{"#fff" if k == "ango" else mid}" stroke="{col}" stroke-width="1.6" stroke-linejoin="round"/>'


def casita(k, mm, cls=""):
    """Le logo Casita devenu personnage : toit = corps, ligne = patte, base = sol."""
    c = CASAS[k]
    return f'''<svg class="cas {cls}" style="width:{mm}mm;height:{mm}mm" viewBox="0 0 120 108" aria-hidden="true">
<path d="M60 20Q63 20 65 23L101 80Q104 86 97 86H23Q16 86 19 80L55 23Q57 20 60 20Z" fill="{c['m']}" stroke="{c['c']}" stroke-width="4" stroke-linejoin="round"/>
<path d="M60 86V102M30 102H90" stroke="{c['c']}" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="50.5" cy="64" rx="2.6" ry="3.2" fill="{FACE}"/><ellipse cx="69.5" cy="64" rx="2.6" ry="3.2" fill="{FACE}"/><circle cx="51.3" cy="62.8" r=".9" fill="#fff"/><circle cx="70.3" cy="62.8" r=".9" fill="#fff"/>
<path d="M56.5 69.5q1.75 2.2 3.5 0q1.75 2.2 3.5 0" stroke="{FACE}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="43" cy="71" rx="4.6" ry="2.6" fill="#f0a0a0" opacity=".7"/><ellipse cx="77" cy="71" rx="4.6" ry="2.6" fill="#f0a0a0" opacity=".7"/>{_acc(k)}</svg>'''


def lineup():
    row = [("lie", 15, 0), ("ango", 19, 2.6), ("soi", 22, 4.2), ("valo", 31, 6.6), ("fray", 22, 4.2), ("nor", 19, 2.6), ("lie", 15, 0)]
    return '<div class="lineup">' + "".join(f'<span style="margin-bottom:{b}mm">{casita(k, s)}</span>' for k, s, b in row) + '<i></i></div>'


def svg(inner, W=148, H=210):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W * 8}" height="{H * 8}" viewBox="0 0 {W} {H}">{inner}</svg>'
