# -*- coding: utf-8 -*-
"""Illustrations aquarelle + encre du carnet (même recette que les stickers de l'agenda Casita 2027).
Unités : millimètres sur une page de 148 x 210."""
import math
import random

TERRA, SAUGE, SABLE = "#b86f66", "#6f9074", "#a07f5c"
# tons de l'agenda 2027, un peu plus sourds.  c : filets, m : lignes, b : fond pâle, d : texte
CASAS = {
    "ango": dict(c="#bd7b7b", m="#e3c4c1", b="#f8ebe8", d="#8f5353"), "soi": dict(c="#858aae", m="#cdcfe0", b="#efeff5", d="#565b86"),
    "valo": dict(c="#6b8a70", m="#c5d4c7", b="#ecf1ea", d="#476249"), "fray": dict(c="#b8705c", m="#e5c8bd", b="#f8ece6", d="#8f4c3b"),
    "nor": dict(c="#a08362", m="#ddcfbd", b="#f5eee5", d="#75583a"), "lie": dict(c="#5b7489", m="#c5d0d9", b="#ebeff2", d="#3f5c77")}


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


def leaf(L, w):
    return f"M0 0C{L * .28:.2f} {-w:.2f} {L * .72:.2f} {-w * .9:.2f} {L:.2f} 0C{L * .72:.2f} {w * .9:.2f} {L * .28:.2f} {w:.2f} 0 0Z"


# ---------- icônes rondes, format 100 x 100, comme les stickers de l'agenda ----------
ICONS = {
    # nom : (couleur, aplats, traits)
    "sante": (SAUGE, '<path d="M50 74C20 54 24 28 40 28C47 28 50 35 50 38C50 35 53 28 60 28C76 28 80 54 50 74Z"/>',
              '<path d="M50 74C20 54 24 28 40 28C47 28 50 35 50 38C50 35 53 28 60 28C76 28 80 54 50 74Z"/><path d="M27 51H40L45 42L52 60L57 51H73"/>'),
    "relations": (TERRA, '<path d="M24 44H48V56C48 66 24 66 24 56Z"/><path d="M52 44H76V56C76 66 52 66 52 56Z"/>',
                  '<path d="M24 44H48V56C48 66 24 66 24 56Z"/><path d="M52 44H76V56C76 66 52 66 52 56Z"/><path d="M24 48C15 47 15 58 25 58M76 48C85 47 85 58 75 58M20 72H80M36 37C33 33 39 31 36 26M64 37C61 33 67 31 64 26"/>'),
    "travail": (SABLE, '<path d="M24 40H76V72H24Z"/>',
                '<path d="M24 40H76V72H24Z"/><path d="M40 40V32H60V40M24 53C40 60 60 60 76 53M46 54H54V61H46Z"/>'),
    "essor": (SAUGE, '<path d="M50 72C42 65 30 65 22 68V46C30 43 42 44 50 50C58 44 70 43 78 46V68C70 65 58 65 50 72Z"/>',
              '<path d="M50 72C42 65 30 65 22 68V46C30 43 42 44 50 50C58 44 70 43 78 46V68C70 65 58 65 50 72ZM50 72V32"/><path d="M50 40C40 40 37 33 37 28C46 28 50 33 50 40ZM50 35C50 27 55 22 63 22C63 30 58 35 50 35Z"/>'),
    "plaisir": (TERRA, '<circle cx="50" cy="50" r="25"/>',
                '<circle cx="50" cy="50" r="25"/><circle cx="50" cy="50" r="20.5"/><path d="M50 50V30M50 50L67 40M50 50L67 60M50 50V70M50 50L33 60M50 50L33 40"/>'),
    "equilibre": (SABLE, '<ellipse cx="50" cy="68" rx="27" ry="8"/><ellipse cx="51" cy="53" rx="19" ry="7"/><ellipse cx="49" cy="40" rx="12" ry="6"/>',
                  '<ellipse cx="50" cy="68" rx="27" ry="8"/><ellipse cx="51" cy="53" rx="19" ry="7"/><ellipse cx="49" cy="40" rx="12" ry="6"/><path d="M50 34C50 27 55 23 61 23C61 30 57 34 50 34Z"/>'),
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


def growth(i, x, y):
    """De la graine à la fleur : une étape par résolution."""
    H = [3, 7, 10, 13, 14][i]
    f, l = "", f'<path d="M{x - 5} {y}C{x - 2} {y - .8} {x + 2} {y - .8} {x + 5} {y}M{x} {y - .5}C{x - .6} {y - H * .5:.1f} {x + .6} {y - H * .7:.1f} {x} {y - H}"/>'
    f += f'<path d="M{x - 5} {y}C{x - 3} {y - 2.4} {x + 3} {y - 2.4} {x + 5} {y}Z" fill="#c39a72"/>'
    for h, s, L in [[(3, 1, 3), (3, -1, 3)], [(7, 1, 4), (7, -1, 4)], [(10, 1, 3.6), (10, -1, 3.6), (5.5, 1, 4), (5, -1, 4)], [(9, 1, 4), (8, -1, 4), (5, 1, 4.6), (4, -1, 4.6)], [(8, 1, 4), (7, -1, 4), (4.5, 1, 4.6), (3.6, -1, 4.6)]][i]:
        t = f'translate({x} {y - h}) rotate({-38 if s > 0 else -142})'
        f += f'<path transform="translate(.3 .3) {t}" d="{leaf(L, L * .3)}" fill="{SAUGE}"/>'
        l += f'<path transform="{t}" d="{leaf(L, L * .3)}"/>'
    if i == 3:
        f += f'<ellipse cx="{x + .2}" cy="{y - 14}" rx="1.5" ry="2.2" fill="{TERRA}"/>'
        l += f'<path d="M{x} {y - 12}C{x - 2.4} {y - 13.6} {x - 1} {y - 16} {x} {y - 16.6}C{x + 1} {y - 16} {x + 2.4} {y - 13.6} {x} {y - 12}"/>'
    if i == 4:
        for a in range(0, 360, 60):
            t = f'translate({x} {y - 15}) rotate({a + 30})'
            f += f'<path transform="translate(.25 .25) {t}" d="{leaf(3.9, 1.35)}" fill="#c17a70"/>'
            l += f'<path transform="{t}" d="{leaf(3.9, 1.35)}"/>'
        f += f'<circle cx="{x}" cy="{y - 15}" r="1" fill="#7d4038"/>'
    return wash(f, .9, i + 3, rough=.7, edge=.2, freq=.15) + ink(l, .28, mix(SAUGE, "#2b2230", .6))


def svg(inner, W=148, H=210, X=0, Y=0):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W * 8}" height="{H * 8}" viewBox="{X} {Y} {W} {H}">{inner}</svg>'
