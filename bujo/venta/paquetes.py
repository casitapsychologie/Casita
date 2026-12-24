# -*- coding: utf-8 -*-
"""Archives à déposer sur Gumroad, une par langue : python3 venta/paquetes.py DOSSIER_DE_SORTIE
(noms des PNG traduits en français, aussi dans 2027/Casita_Autocollants_FR_tablette.zip)"""
import glob, os, sys, zipfile
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
M = "janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre".split()
R = dict(dia="jour", foto="photo", frase="phrase", marcador="feutre", num="chiffre", palabra="mot", papel="papier", signo="signe", techito="toit", casita="casita", washi="washi")


def fr(n):
    p = n[:-4].split("-")
    if p[0] in ("mes", "mois"): return f"mois-{p[1]}-{M[int(p[1]) - 1]}.png"
    return "-".join([R.get(p[0], p[0])] + p[1:]) + ".png"


def png(f, ren):
    with zipfile.ZipFile(f) as z:
        return [(ren(os.path.basename(i)), z.read(i)) for i in z.namelist() if i.endswith(".png")]


for l, kit, leer, dos in (("ES", "Casita_Pegatinas_ES_tablet.zip", "LEEME.txt", "pegatinas-tableta"), ("FR", "Casita_Autocollants_FR_tablette.zip", "LISEZ-MOI.txt", "autocollants-tablette")):
    P = png("2027/" + kit, fr if l == "FR" else str)
    assert len({n for n, _ in P}) == len(P) == 119
    if l == "FR":
        with zipfile.ZipFile("2027/" + kit, "w", zipfile.ZIP_DEFLATED) as z:
            for n, d in P: z.writestr(n, d)
    o = f"{sys.argv[1]}/Casita_Bullet-journal-2027_{l}.zip"
    with zipfile.ZipFile(o, "w", zipfile.ZIP_DEFLATED) as z:
        z.write("venta/" + leer, leer)
        for f in sorted(glob.glob(f"2027/*_{l}_*.pdf")): z.write(f, os.path.basename(f))
        for n, d in P: z.writestr(f"{dos}/{n}", d)
    z = zipfile.ZipFile(o)
    print(o, z.testzip(), len(z.namelist()), sorted({n.split("/")[-1].split("-")[0] for n in z.namelist() if "/" in n}))
