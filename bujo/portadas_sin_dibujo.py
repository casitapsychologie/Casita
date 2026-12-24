# -*- coding: utf-8 -*-
"""Trois propositions d'ouverture de mois sans illustration : python3 portadas_sin_dibujo.py sortie.png [es|fr]"""
import os, subprocess, sys, tempfile
import diario as D
from mano import *
KEYS = D.KEYS
PAL = lambda k: D.V.Z.D.PAL[k][1]
FR = ["empezar despacio|commencer doucement", "", "", "", "", "", "bajar el ruido|baisser le bruit", "", "volver a mi ritmo|revenir à mon rythme"]


def a(m):
    """Le grand chiffre au feutre, le nom écrit par-dessus."""
    k = KEYS[m % 6]
    w = D.wid(D.T_(D.MES[m]), "L", 25)
    f = min(1, 104 / w)
    w = w * f / 2 + 4
    s = D.t(74, 128, m + 1, 150, "N", MK[k], "middle", f'stroke="{MK[k]}" stroke-width="5" stroke-linejoin="round"') + D.big(74, 101, D.MES[m], 25, mw=104)
    if w < 56: s += line(14, 98, 74 - w, 97.6, 1, w=.4) + line(74 + w, 97.6, 134, 98, 2, w=.4)
    return s + D.tag(48.5, 158, "mi palabra para este mes|mon mot pour ce mois-ci", MK[k], 4, 4.6, 80) + line(30, 176, 118, 176, 5, w=.3) + star(22, 52, 2) + star(124, 60, 2.6) + star(129, 67, 1.4)


def b_(m):
    """Papiers déchirés, rubans et une photo à coller."""
    k, k2, k3 = KEYS[m % 6], KEYS[(m + 3) % 6], KEYS[(m + 4) % 6]
    s = torn(14, 60, 88, 104, PAL(k), m, -3) + torn(70, 118, 62, 62, PAL(k2), m + 4, 3)
    s += D.polaroid(36, 66, 74, 86, MK[k], 2, "una foto, un dibujo, un recorte…|une photo, un dessin, un collage…")
    s += washi(74, 65, 34, 8, -4, MK[k2], "rayas", 1) + washi(124, 179, 26, 7, -28, MK[k3], "puntos", 2) + washi(21, 158, 26, 7, 38, MK[k], "puntos", 3)
    w = min(104, D.wid(D.T_(D.MES[m]), "L", 27)) + 14
    return s + marker(74 - w / 2, 27.5, w, 9, MK[k], m, -1.3) + D.big(74, 36, D.MES[m], 27, mw=104) + D.t(77, 170, D.T_(FR[m]), 5.6, "H", INK)


def c(m):
    """La page de feutres : six traits de couleur, le mois en très grand."""
    s = ""
    for i in range(6):
        s += marker(16 + (i * 7 + m * 3) % 11, 58 + 15.5 * i, 104 + (i * 5 + m) % 12, 13, MK[KEYS[(m + i) % 6]], m * 7 + i, -1.6, .62)
    return s + D.big(74, 114, D.MES[m], 46, mw=124) + D.t(74, 172, D.T_(FR[m]), 7, "H", INK, "middle") + star(120, 48, 2.4) + star(127, 54, 1.4)


if __name__ == "__main__":
    D.LG, D.WEB = (sys.argv[2:] + ["es"])[0], False
    T = tempfile.mkdtemp()
    css = D.CSS.replace("@page{size:148mm 210mm;margin:0}", "") + "body{background:#e6dbd5;width:max-content;padding:9mm;display:grid;gap:9mm;grid-template-columns:22mm repeat(3,148mm);align-items:center}b{font:400 26mm N;color:#7d726c;text-align:center}.g{background:#fdfaf6 radial-gradient(#cfc4bc .2mm,transparent .25mm) 0 0/5mm 5mm;height:210mm;box-shadow:0 1mm 4mm #8a746855}.g svg.q{width:148mm;height:210mm}"
    h = "".join(f"<b>{n}</b>" + "".join(f'<div class=g><svg class=q viewBox="0 0 148 210">{fn(m)}</svg></div>' for m in (0, 6, 8)) for n, fn in (("A", a), ("B", b_), ("C", c)))
    open(T + "/x.html", "w").write(f"<!doctype html><meta charset=utf-8><style>{css}</style>{h}")
    open(T + "/x.js", "w").write("const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({deviceScaleFactor:1.4});await p.goto('file://%s/x.html');await p.evaluate(()=>document.fonts.ready);await p.locator('body').screenshot({path:'%s'});await b.close()})()" % (T, os.path.abspath(sys.argv[1])))
    subprocess.run(["node", T + "/x.js"], check=True)
