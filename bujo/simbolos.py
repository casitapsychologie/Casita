# -*- coding: utf-8 -*-
"""Petits signes de Casita : les symboles du site sur leurs cercles de couleur, et le toit du logo."""
import math
import random
from mano import MK, DP, f2, smooth
KEYS = ["ango", "soi", "valo", "fray", "nor", "lie"]
cos, sin, pi = math.cos, math.sin, math.pi

fl = lambda d, c, o=.5: f'<path d="{d}" fill="{c}" opacity="{o}"/>'


def circ(x, y, r, seed=0, j=.006):
    q = random.Random(f"{seed}{x}{y}{r}")
    return smooth([(x + cos(i * pi / 8) * r * q.uniform(1 - j, 1 + j), y + sin(i * pi / 8) * r * q.uniform(1 - j, 1 + j)) for i in range(16)], True)


OTRO = ["lie", "ango", "fray", "lie", "ango", "nor", "nor", "nor", "ango", "nor", "soi", "ango"]


def mini(m, x, y, k, icon):
    """Le symbole du site sur ses deux cercles de couleur, pour les pages intérieures."""
    a, b = MK[KEYS[m % 6]], MK[OTRO[m]]
    return fl(circ(x - 1.5 * k, y - 1.2 * k, 9.5 * k), a, .6) + fl(circ(x + 6 * k, y + 5.500 * k, 5.200 * k), b, .5) + icon(m % 6, x, y, 15 * k)


def logo(x, y, k=1, c=DP["ango"], w=.45):
    """Le petit toit du logo."""
    return f'<g transform="translate({f2(x - 23 * k * .2)} {f2(y - 39 * k * .2)}) scale({k * .2})" fill="none" stroke="{c}" stroke-width="{w / k / .2:.2f}" stroke-linecap="round" stroke-linejoin="round"><path d="M5 32L23 6L41 32M11 39H35M23 32V39"/></g>'
