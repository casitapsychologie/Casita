# -*- coding: utf-8 -*-
"""« 2027 — L'année que je choisis. » : python3 build.py  ->  ../*.pdf
Pré-requis : node + playwright, pypdf, fonttools, brotli."""
import hashlib, json, os, re, subprocess, sys, tempfile
import art
from pypdf import PdfWriter
from pypdf.generic import (ArrayObject as A, BooleanObject, DecodedStreamObject, DictionaryObject as D, FloatObject as F,
                           NameObject as N, NumberObject as I, TextStringObject as T)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
TMP = os.environ.get("CARNET_TMP") or tempfile.mkdtemp()
MM = 72 / 25.4
NAMES = {"web": "Casita_2027_L-annee-que-je-choisis_interactif.pdf", "print": "Casita_2027_L-annee-que-je-choisis_a-imprimer.pdf"}


def fr(s):
    """Typographie française : apostrophes courbes et espaces insécables (hors balises)."""
    def t(x):
        x = x.replace("'", "’")
        x = re.sub(r" ([:;?!»])", "\u00a0\\1", x)
        return x.replace("« ", "«\u00a0")
    return "".join(p if p.startswith("<") else t(p) for p in re.split(r"(<[^>]+>)", s))


def field(name, tip, cls="", size=10, multi=True):
    return f'<div class="fld {cls}" data-f="{name}" data-tip="{tip}" data-size="{size}" data-multi="{int(multi)}"></div>'


def box(name, tip, cls=""):
    """Petite case à remplir au clavier : beaucoup de lecteurs mobiles ignorent les cases à cocher et boutons radio."""
    return f'<span class="bx {cls}" data-f="{name}" data-tip="{tip}" data-size="11" data-multi="0" data-box="1"></span>'


def q(title, hint, name, cls="", size=10):
    h = f'<p class="h">{hint}</p>' if hint else ""
    return f'<div class="q {cls}"><h3>{title}</h3>{h}{field(name, title, size=size)}</div>'


LOGO = '<svg class="lg" viewBox="0 0 46 44" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 32L23 6L41 32M11 39H35M23 32V39"/></svg>'
TABS = [(2, "nor", "Bilan"), (3, "ango", "Lâcher"), (4, "soi", "Les 12"), (5, "lie", "Ma vie"), (6, "valo", "Choix"), (7, "fray", "Agir"), (8, "ango", "Lettre")]
KEY = {n: k for n, k, _ in TABS}


def page(n, body, script="", title="", intro="", w="100mm", web=True):
    if n == 1:
        return f'<section class="pg p1" id="p1"><main>{body}</main></section>'
    c = art.CASAS[KEY[n]]
    tabs = '<nav>' + "".join(f'<a href="#p{i}" class="{"on" if i == n else ""}" style="--c:{art.CASAS[k]["c"]};--m:{art.CASAS[k]["m"]};--d:{art.CASAS[k]["d"]}">{t}</a>' for i, k, t in TABS) + '</nav>' if web else ""
    return f'''<section class="pg in p{n}" id="p{n}" style="--c:{c["c"]};--m:{c["m"]};--b:{c["b"]};--d:{c["d"]}"><img class="deco" src="hd{n}.jpg" alt="">{tabs}
<header>{LOGO}<b>Casita · 2027</b><em>{dict((i, t) for i, _, t in TABS)[n]}</em></header>
<h1><i>{script}</i> {title}</h1><p class="intro">{intro}</p><main>{body}</main></section>'''


# ------------------------------------------------------------------ contenu
def pages(v):
    web = v == "web"
    P = []
    six = "".join(f'<div style="--c:{c};--b:{b_};--r:{r_}"><span>{LOGO}</span>{n}</div>' for n, c, b_, r_ in [   # les six collections, couleurs du site
        ("Angö", "#c98080", "#fce8e8", "#f0cccc"), ("Soï", "#7a85c8", "#eef0f9", "#d0d4f0"), ("Valö", "#5a9465", "#eef5ee", "#c0dcc8"),
        ("Fräy", "#c87060", "#fdf0ec", "#f0d0c8"), ("Nör", "#a07850", "#f5ede5", "#ddd0c0"), ("Lië", "#3f5c77", "#e8eef3", "#ccdae5")])
    P.append(page(1, f'''<svg class="o" viewBox="0 0 148 210"><circle cx="4" cy="2" r="46" fill="#f9dfdc"/><circle cx="143" cy="50" r="20" fill="#eef0f9"/><circle cx="145" cy="209" r="38" fill="#e4eee4"/></svg><div class="frame"></div>
<div class="mark">{LOGO}</div><div class="cbrand">Casita · Psychologie &amp; bien-être</div>
<div class="big">2027</div><div class="ct">L'année<br><i>que je choisis.</i></div>
<div class="cs">Un petit carnet pour faire de la place à ce qui compte.</div><div class="rings">{six}</div>
<div class="own"><span>Ce carnet est à</span>{field("prenom", "Ce carnet est à (prénom)", size=11, multi=False)}</div>
<div class="by">Par Jennyfer Rodríguez, psychologue clinicienne</div>'''))

    note = ("<b>Pour garder tes réponses</b> Touche une zone pour écrire, puis enregistre ton PDF. Tes mots restent sur ton appareil : ce carnet n'envoie rien et ne collecte rien."
            if web else "<b>À ton rythme</b> Une page par jour ou tout en une soirée : choisis un stylo que tu aimes, un coin tranquille, et laisse des blancs si tu en as besoin.")
    P.append(page(2, f'''<div class="q"><h3>En trois mots, mon année 2026 a été…</h3>
<div class="three">{"".join(field(f"bilan_mot{i}", f"Mot {i} sur 3", "line", 12, False) for i in (1, 2, 3))}</div></div>
<div class="cols">{q("Un moment que je veux garder", "Une image, une voix, un lieu.", "bilan_moment")}{q("Ce qui m'a fait du bien", "Même tout petit, même une seule fois.", "bilan_bien")}</div>
<div class="cols">{q("Ce qui m'a demandé du courage", "Y compris ce que personne n'a vu.", "bilan_courage")}{q("Ce qui a été difficile", "Et ce qui m'a permis de tenir.", "bilan_difficile")}</div>
{q("Ce que cette année m'a appris sur moi", "", "bilan_appris", "short")}
<div class="note">{note}</div>''', "faire le bilan", "de mon année",
        "Avant de choisir la suite, regarde le chemin parcouru. Sans te juger : juste te souvenir. Si une question pèse trop lourd aujourd'hui, passe à la suivante.", web=web))

    P.append(page(3, f'''<div class="st">
{q("Une habitude", "Elle a peut-être eu son utilité. Aujourd'hui, elle me fatigue.", "laisser_habitude", "a")}
{q("Une attente", "La mienne ou celle des autres : je n'ai plus besoin d'être…", "laisser_attente", "b")}
{q("Une obligation", "Je peux arrêter de dire oui à…", "laisser_obligation", "a")}
{q("Un comportement", "Quand ça ne va pas, j'aimerais ne plus…", "laisser_comportement", "b")}</div>
<div class="q give"><h3>Et dans l'espace libéré, j'accueille…</h3>{field("laisser_accueillir", "Dans l'espace libéré, j'accueille…")}</div>''',
        "ce que je souhaite", "laisser derrière moi",
        "On ne lâche pas tout en une nuit. Nommer ce qui ne te convient plus, c'est déjà lui donner moins de place.", web=web))

    seeds = ["Un lieu où aller", "Une saveur à découvrir", "Une personne à revoir", "Une première fois", "Une chose à apprendre", "Un livre, un film, un concert",
             "Une chose à créer de mes mains", "Un moment rien qu'à moi", "Une petite peur à apprivoiser", "Un geste pour quelqu'un", "Une fête à inventer", "Une envie qui attend son tour"]
    P.append(page(4, '<div class="twelve">' + "".join(
        f'<div class="it"><b>{i}</b><div><div class="sd">{s}{box(f"liste_vecu{i}", f"Envie {i} vécue : écris x") if web else '<span class="ck"></span>'}</div>{field(f"liste_{i}", f"Envie {i} : {s}", "two", 10)}</div></div>'
        for i, s in enumerate(seeds, 1)) + '</div><p class="legend">' + ('<span class="bx demo">x</span> écris un x quand c\'est vécu, sans date limite' if web else '<span class="ck"></span> à cocher quand c\'est vécu, sans date limite') + '</p>',
        "ma liste", "des 12", "Douze choses à vivre, minuscules ou immenses. Les pistes sont là pour t'inspirer : écris ce que tu veux.", web=web))

    dims = [("sante", "Santé", "Corps, sommeil, soins"), ("relations", "Relations", "Famille, amitiés, amour"),
            ("travail", "Vie professionnelle", "Travail, études, projets"), ("essor", "Développement personnel", "Apprendre, créer, oser"),
            ("plaisir", "Plaisir", "Jouer, savourer, rire"), ("equilibre", "Équilibre", "Rythme, limites, repos")]
    def scale(k, n):
        if web:
            return f'<div class="sc"><em>Ma note</em>{box(f"dim_{k}", f"{n} : ma note de 1 (peu nourrie) à 5 (bien nourrie)", "nb")}<em>sur 5</em></div>'
        return '<div class="sc"><em>peu</em>' + '<span class="rd"></span>' * 5 + '<em>bien</em></div>'
    P.append(page(5, '<div class="six">' + "".join(
        f'''<div class="dim" style="--c:{art.CASAS[z]["c"]};--b:{art.CASAS[z]["b"]};--d:{art.CASAS[z]["d"]}"><img src="ic_{k}.png" alt=""><h3>{n}</h3><p class="h">{h}</p>
{scale(k, n)}
<p class="lb">Ce qui me ferait du bien</p>{field(f"dim_{k}_bien", f"{n} : ce qui me ferait du bien", size=9)}
<p class="foc">{box(f"dim_{k}_choix", f"{n} : écris x pour y mettre plus d'attention") if web else '<span class="ck"></span>'}J'y mets plus d'attention{" <em>(x)</em>" if web else ""}</p></div>'''
        for (k, n, h), z in zip(dims, ["ango", "lie", "fray", "soi", "nor", "valo"])) + '</div>', "les six dimensions", "de ma vie",
        ("Aujourd'hui, chacune est-elle peu (1) ou bien nourrie (5) ? " if web else "Aujourd'hui, à quel point chacune est-elle nourrie ? ") + "Une note basse n'est pas un échec, c'est une information. Choisis ensuite une ou deux dimensions, pas les six.", "104mm", web=web))

    P.append(page(6, '<div class="five">' + "".join(
        f'''<div class="res" style="--c:{art.CASAS[z]["c"]};--b:{art.CASAS[z]["b"]};--d:{art.CASAS[z]["d"]}"><b>{i}</b><img src="gr_{i}.png" alt=""><div><p class="lb">En 2027, je choisis de…</p>{field(f"resolution_{i}", f"Résolution {i} : en 2027, je choisis de…", "line", 11, False)}
<p class="lb2">Parce que c'est important pour moi de…</p>{field(f"resolution_{i}_sens", f"Résolution {i} : pourquoi c'est important pour moi", "line soft", 10, False)}</div></div>'''
        for i, z in enumerate(["ango", "soi", "valo", "fray", "nor"], 1)) + '</div><div class="note"><b>Une petite boussole</b> Dis ce que tu veux vivre plutôt que ce que tu veux éviter. Vérifie que l\'envie vient de toi, pas d\'un « il faudrait ». Et si tu n\'en as que deux, c\'est très bien aussi.</div>',
        "mes cinq résolutions", "essentielles", "Pas une liste de reproches : cinq choix qui te ressemblent. Relis tes pages précédentes et garde ce qui revient.", web=web))

    heads = [("pas", "Mon premier pas", "Faisable en dix minutes"), ("obstacle", "Ce qui peut gêner", "Fatigue, temps, peur…"),
             ("strategie", "Ma stratégie", "Si ça arrive, alors je…"), ("depart", "Je commence", "Quel jour, où ?")]
    ks = ["pas", "obstacle", "strategie", "depart"]
    P.append(page(7, '<div class="hd">' + "".join(f'<div><img src="ic_{k}.png" alt=""><h3>{t}</h3><p class="h">{h}</p></div>' for k, t, h in heads) + '</div><div class="act">' + "".join(
        f'<div class="row"><div class="rt"><b>{i}</b>{field(f"resolution_{i}", f"Résolution {i}", "line", 11, False)}</div><div class="cells">'
        + "".join(field(f"action_{i}_{k}", f"Résolution {i} : {t}", size=8.5) for k, (_, t, _) in zip(ks, heads)) + '</div></div>'
        for i in range(1, 6)) + '</div>', "du souhait", "à l'action",
        ("Tes résolutions s'affichent ici toutes seules. " if web else "Recopie tes résolutions, même en un mot. ") + "Pour chacune, prévois un pas si petit qu'il passe même un jour sans énergie.", "96mm", web=web))

    end = "<b>Avant de fermer</b> Enregistre ton PDF, puis mets un rappel en décembre 2027 pour te relire." if web else "<b>Avant de fermer</b> Range ce carnet dans un endroit sûr et mets un rappel en décembre 2027 pour relire cette lettre."
    P.append(page(8, f'''<div class="idea"><span>J'espère que tu as…</span><span>Si tu as changé de route…</span><span>N'oublie pas que tu sais…</span></div>
<div class="let"><p class="dear">À moi, en décembre 2027,</p>{field("lettre", "Ma lettre à mon moi de décembre 2027", size=11)}
<div class="sig"><span>Écrite le</span>{field("lettre_date", "Lettre écrite le", "line", 10, False)}<span>Avec tendresse,</span>{field("lettre_signature", "Signature", "line", 11, False)}</div></div>
<div class="note">{end}</div>
<p class="care">Ce carnet est un outil de réflexion personnelle, il ne remplace pas un accompagnement. En cas de détresse ou d'idées suicidaires, en France : 3114, gratuit, 24 h/24.<br>Offert par Casita · Jennyfer Rodríguez, psychologue clinicienne · <a href="https://casita-psychologie.com">casita-psychologie.com</a></p>''',
        "une lettre à mon moi", "de décembre 2027", "Écris-toi comme à quelqu'un que tu aimes. Quoi qu'il se passe d'ici là, ces mots t'attendront.", "88mm", web=web))
    return fr("".join(P))


CSS = '''
@page{size:148mm 210mm;margin:0}*{box-sizing:border-box;margin:0;padding:0}
@font-face{font-family:C;font-weight:400;src:url(FONTS/cormorant-garamond-latin-400-normal.woff2)}@font-face{font-family:C;font-weight:500;src:url(FONTS/cormorant-garamond-latin-500-normal.woff2)}
@font-face{font-family:C;font-weight:600;src:url(FONTS/cormorant-garamond-latin-600-normal.woff2)}@font-face{font-family:C;font-style:italic;font-weight:400;src:url(FONTS/cormorant-garamond-latin-400-italic.woff2)}
@font-face{font-family:C;font-style:italic;font-weight:500;src:url(FONTS/cormorant-garamond-latin-500-italic.woff2)}@font-face{font-family:S;src:url(FONTS/dancing-script-latin-600-normal.woff2)}
@font-face{font-family:M;font-weight:400;src:url(FONTS/dm-sans-latin-400-normal.woff2)}@font-face{font-family:M;font-weight:500;src:url(FONTS/dm-sans-latin-500-normal.woff2)}@font-face{font-family:M;font-weight:700;src:url(FONTS/dm-sans-latin-700-normal.woff2)}
body{font-family:M;color:#5a3a3a;-webkit-print-color-adjust:exact}a{text-decoration:none}
.pg{width:148mm;height:210mm;position:relative;overflow:hidden;page-break-after:always;background:#fdf7f4;display:flex;flex-direction:column}.pg:last-child{page-break-after:auto}
.in{padding:9mm 15.5mm 8mm 9mm}.lg{width:5mm;flex:none}
nav{position:absolute;right:0;top:0;bottom:0;width:11.5mm;background:#f6ebe7;padding-top:9mm;display:flex;flex-direction:column;align-items:stretch}
nav a{height:13mm;color:var(--d);font-weight:500;font-size:5.8pt;letter-spacing:.03em;display:flex;align-items:center;justify-content:center;border-bottom:.2mm solid #e9d6d0}nav a.on{background:var(--d);color:#fff;font-weight:700}
header{display:flex;align-items:center;gap:1.8mm;font-size:6.6pt;letter-spacing:.2em;text-transform:uppercase;color:var(--d)}header em{font-style:normal;color:#7a5c5c;letter-spacing:.14em;margin-left:1mm}
.deco{position:absolute;right:8mm;top:0;width:60mm;height:62mm}.pg>*:not(.deco):not(nav){position:relative}
h1{font:400 28pt/1 C;font-variant-numeric:lining-nums;color:#4d2f2f;letter-spacing:-.01em;margin-top:3.4mm}h1 i{font:400 21pt/1 S;color:var(--c);display:block}
.intro{font:italic 500 11.4pt/1.2 C;color:#6a4a4a;margin-top:2mm;max-width:90mm}.p8 .intro{max-width:78mm!important}
main{flex:1;min-height:0;display:flex;flex-direction:column;gap:2.8mm;margin-top:3.6mm}
h3,.lb{font-weight:700;font-size:7.3pt;line-height:1.25;letter-spacing:.06em;text-transform:uppercase;color:var(--d)}.h{font-size:7.4pt;line-height:1.3;color:#7a5c5c;margin-top:.4mm}
.q{flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;background:#fff;border:.25mm solid #f0dcd8;border-radius:1.8mm;padding:2.4mm 3mm 1.6mm}.q .fld{flex:1;margin:.8mm -1.4mm 0}
.cols{flex:1.3;display:flex;gap:2.8mm}.p2 main>.q:first-child{flex:none;padding-bottom:3mm;background:var(--b);border-color:var(--b)}.short{flex:.8}
.fld{position:relative;min-height:6mm}.fld.line{border-bottom:.3mm solid var(--c);flex:1;height:7.4mm}
.three{display:flex;gap:5mm}.three .fld{margin:0}
.note{background:var(--b);border-radius:1.8mm;padding:2.2mm 3.4mm;font-size:7.6pt;line-height:1.42;color:#5a3a3a}.note b{color:var(--d);margin-right:1mm}
.p1{text-align:center;background:radial-gradient(ellipse 90mm 75mm at 50% 42%,#fce8e8 0,#fdf7f4 100%)}.print .p1{background:#fff}
.p1 main{display:block;margin:0}.o{position:absolute;left:0;top:0;width:148mm;height:210mm}
.frame{position:absolute;inset:6mm;border:.22mm solid #dfbdb8;border-radius:5mm}
.mark{position:relative;margin-top:19mm;color:#c98080;line-height:0}.mark .lg{width:15mm;stroke-width:1.5}
.cbrand{position:relative;margin-top:5mm;font-size:7pt;font-weight:500;letter-spacing:.24em;text-transform:uppercase;color:#9b5c5c}
.big{position:relative;font:400 84pt/.8 C;font-variant-numeric:lining-nums;letter-spacing:.02em;color:#5a3a3a;margin-top:12mm}
.ct{position:relative;font:400 33pt/1.02 C;color:#5a3a3a;margin-top:6.5mm}.ct i{color:#c98080}
.cs{position:relative;font:italic 500 12pt/1.3 C;color:#7a5c5c;margin-top:4.5mm}
.rings{position:relative;display:flex;justify-content:center;gap:4mm;margin-top:11mm}.rings div{width:14mm;font-size:6.4pt;letter-spacing:.12em;text-transform:uppercase;color:#7a5c5c}
.rings span{display:flex;align-items:center;justify-content:center;width:14mm;height:14mm;border-radius:50%;background:var(--b);box-shadow:inset 0 0 0 .7mm var(--b),inset 0 0 0 .9mm var(--r);color:var(--c);margin-bottom:1.6mm}.rings .lg{width:7.4mm;stroke-width:1.7}
.own{position:absolute;left:30mm;right:30mm;bottom:24mm;display:flex;align-items:flex-end;gap:2.4mm}.own span{font-size:6.8pt;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:#9b5c5c;white-space:nowrap;padding-bottom:.6mm}.own .fld{border-bottom:.3mm solid #cf9d98;flex:1;height:7mm}
.by{position:absolute;left:0;right:0;bottom:12.5mm;font:italic 500 10pt C;color:#7a5c5c}
.st{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:2.8mm}.give{flex:.24;background:var(--b);border-color:var(--b)}.web .give .fld{background:#fff;border-radius:2mm;margin:1.2mm -.6mm .6mm}
.twelve{flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(6,1fr);grid-auto-flow:column;gap:2mm 2.8mm}
.it{display:flex;gap:2mm;min-height:0;background:#fff;border:.25mm solid #e6e4f2;border-radius:1.8mm;padding:1.7mm 1.8mm 1mm}.it>b{width:7.4mm;font:400 20pt/.95 C;font-variant-numeric:lining-nums;color:var(--d);text-align:center;flex:none}.it>div{flex:1;display:flex;flex-direction:column;min-width:0}
.sd{font:italic 500 9.7pt/1.1 C;color:#6a4a4a;display:flex;justify-content:space-between;align-items:center;gap:1mm;height:5.6mm;white-space:nowrap}.it .fld{flex:1;margin-left:-1mm}
.ck,.rd{display:inline-block;width:3.7mm;height:3.7mm;border:.28mm solid var(--c);border-radius:1mm;background:#fff;flex:none}.rd{border-radius:50%;width:4.3mm;height:4.3mm}
.bx{display:inline-block;width:6.6mm;height:5.4mm;border:.28mm solid var(--c);border-radius:1.4mm;background:#fff;flex:none}.bx.nb{width:10mm;height:6mm}.bx.demo{font:400 10pt/4.6mm M;text-align:center;height:5mm}.foc em{font-style:normal;color:var(--d)}
.legend{font-size:7.4pt;color:#7a5c5c;display:flex;align-items:center;gap:1.6mm;justify-content:center}
.six{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:2.8mm}
.dim{background:#fff;border:.25mm solid #ecdcd6;border-top:.7mm solid var(--c);border-radius:1.8mm;padding:2.4mm 3mm 2mm;display:flex;flex-direction:column;position:relative;min-height:0}.dim img{position:absolute;right:1.4mm;top:1.2mm;width:12.4mm}
.dim h3{font:600 11.2pt/1.1 C;letter-spacing:0;text-transform:none;color:#4d2f2f;white-space:nowrap}
.sc{display:flex;align-items:center;gap:1.7mm;margin:1mm 0 1.1mm}.sc em{font-style:normal;font-size:7.2pt;color:#6a4a4a}
.dim .lb{font-size:6.2pt}.dim .fld{flex:1;margin:.7mm 0 1.2mm;background:var(--b);border-radius:1.2mm}.foc{display:flex;align-items:center;gap:1.6mm;font-size:7.4pt}
.five{flex:1;display:flex;flex-direction:column;gap:2.2mm}.res{flex:1;display:flex;gap:3mm;align-items:center;background:#fff;border:.25mm solid #ecdcd6;border-radius:1.8mm;padding:1.4mm 4mm 1.8mm 3mm}.res>div{flex:1}.res>b{font:400 27pt/1 C;font-variant-numeric:lining-nums;color:var(--c);width:6mm;text-align:center}.res>img{width:14.5mm;flex:none}
.res .fld{height:6.4mm;border-color:var(--c)}.lb2{font:italic 500 9.8pt/1 C;color:#6a4a4a;margin-top:1.4mm}.res .lb{font-size:6.6pt}
.hd{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm;text-align:center}.hd img{width:11.5mm;display:block;margin:0 auto .8mm}.hd h3{font-size:6.4pt;letter-spacing:.05em}.hd .h{font-size:6.8pt}
.act{flex:1;display:flex;flex-direction:column;gap:2mm}.row{flex:1;display:flex;flex-direction:column;min-height:0;background:#fff;border:.25mm solid #ecdcd6;border-radius:1.8mm;padding:1mm 1.6mm 1.6mm}.rt{display:flex;align-items:center;gap:2mm}.rt b{width:5mm;font:400 17pt/.95 C;font-variant-numeric:lining-nums;color:var(--d);text-align:center;flex:none}.rt .fld{height:6mm;min-height:0;border-color:var(--m)}
.cells{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:1.4mm;margin-top:1.2mm}.cells .fld{background:var(--b);border-radius:1.2mm;min-height:0}
.idea{display:flex;gap:2mm;justify-content:space-between;white-space:nowrap;font:italic 500 11pt/1 C;color:var(--d)}.idea span{background:var(--b);border-radius:1.8mm;padding:1.6mm 3.4mm}
.let{flex:1;background:#fff;border:.25mm solid #f0dcd8;border-radius:1.8mm;padding:4mm 5mm 3.6mm;display:flex;flex-direction:column}.dear{font:400 16pt/1 S;color:var(--c)}
.let>.fld{flex:1;margin:1.4mm -1.4mm 0}.sig{display:flex;align-items:flex-end;gap:2mm;margin-top:2mm;font:italic 500 10.5pt C;color:#6a4a4a}.sig span{white-space:nowrap}.sig .fld{height:6.4mm}
.care{font-size:6.6pt;line-height:1.45;color:#7a5c5c;text-align:center;margin-bottom:-2mm}.care a{color:var(--d)}
/* à imprimer : fond blanc, sans onglets, lignes d'écriture de 7,5 à 8,8 mm une fois en A4 */
.print .pg{background:#fff}.print .in{padding:9mm 12mm 8mm}.print .deco{right:0}.print .intro{max-width:92mm}.print .dim .fld,.print .cells .fld{background:none}.print .fld u{position:absolute;left:1.4mm;right:1.4mm;border-top:.2mm solid var(--m)}.print .dim .fld u,.print .cells .fld u{left:1mm;right:1mm}.print .sd{height:4.6mm}
'''

JS = r'''
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const T=process.argv[2],b=await chromium.launch();const jobs=JSON.parse(fs.readFileSync(T+'/jobs.json'));
await Promise.all([0,1,2,3].map(async k=>{const p=await b.newPage({deviceScaleFactor:2});
for(const j of jobs.filter((_,i)=>i%4===k)){await p.setViewportSize({width:j.w,height:j.h});await p.setContent(`<style>body{margin:0;background:${j.bg||'transparent'}}svg{display:block}</style>`+fs.readFileSync(T+'/'+j.svg));
 await p.screenshot(j.bg?{path:T+'/'+j.out,type:'jpeg',quality:84}:{path:T+'/'+j.out,omitBackground:true});}
await p.close()}));const p=await b.newPage({viewport:{width:900,height:1200}});const out={};
for(const v of ['web','print']){await p.goto('file://'+T+'/'+v+'/index.html');await p.evaluate(()=>document.fonts.ready);
 out[v]=await p.evaluate(v=>{const mm=96/25.4,R=[],bad=[];
  document.querySelectorAll('.pg').forEach((g,n)=>{const G=g.getBoundingClientRect();
   if(v==='print')g.querySelectorAll('.fld:not(.line)').forEach(f=>{const h=f.getBoundingClientRect().height/mm,k=Math.max(1,Math.floor((h+.1)/5.2)),L=Math.min(h/k,6.2);for(let i=0;i<k;i++){const u=document.createElement('u');u.style.top=(h-(f.closest(".dim,.cells")?1.4:.6)-(k-1-i)*L)+'mm';f.appendChild(u)}});
   const m=g.querySelector('main').getBoundingClientRect();
   g.querySelectorAll('main *').forEach(e=>{const r=e.getBoundingClientRect();if(r.bottom>m.bottom+2&&!e.closest('.own')&&!e.closest('.care'))bad.push([n+1,e.className||e.tagName,(r.bottom-m.bottom)/mm]);if(e.scrollWidth>e.clientWidth+1&&e.clientWidth)bad.push([n+1,'W',e.className||e.tagName,e.textContent.slice(0,30)])});
   g.querySelectorAll('[data-f]').forEach(e=>{const r=e.getBoundingClientRect();R.push({p:n,x:(r.left-G.left)/mm,y:(r.top-G.top)/mm,w:r.width/mm,h:r.height/mm,...e.dataset})})});
  return {R,bad}},v);
 await p.pdf({path:T+'/'+v+'.pdf',preferCSSPageSize:true,printBackground:true,tagged:true,outline:false});}
fs.writeFileSync(T+'/m.json',JSON.stringify(out));await b.close()})()
'''


def render():
    jobs = []
    art.reset()
    for v, bg in (("web", "#fdf7f4"), ("print", "#ffffff")):
        os.makedirs(f"{TMP}/{v}", exist_ok=True)
        for n, f in enumerate([art.p2, art.p3, art.p4, art.p5, art.p6, art.p7, art.p8], 2):   # décor en haut de page
            open(f"{TMP}/{v}/hd{n}.svg", "w").write(art.header(f()))
            jobs.append(dict(svg=f"{v}/hd{n}.svg", out=f"{v}/hd{n}.jpg", w=480, h=496, bg=bg))
    small = {f"ic_{k}": art.svg(art.sticker(k, 8, 8, 15, 3 + 7 * i), 16, 16) for i, k in enumerate(art.ICONS)}
    small |= {f"gr_{i + 1}": art.svg(art.growth(i, 8, 20), 16, 21) for i in range(5)}
    for k, s in small.items():
        s = re.sub(r'width="(\d+)" height="(\d+)" viewBox', lambda m: f'width="{int(m[1]) * 2}" height="{int(m[2]) * 2}" viewBox', s, count=1)
        w, h = map(int, re.search(r'width="(\d+)" height="(\d+)" viewBox', s).groups())
        for v in NAMES:
            open(f"{TMP}/{v}/{k}.svg", "w").write(s)
            jobs.append(dict(svg=f"{v}/{k}.svg", out=f"{v}/{k}.png", w=w, h=h))
    for v in NAMES:
        open(f"{TMP}/{v}/index.html", "w").write(
            f'<!doctype html><html lang="fr" class="{v}"><meta charset="utf-8"><title>2027 — L’année que je choisis. | Casita</title><style>{CSS.replace("FONTS", "file://" + HERE + "/fonts")}</style><body>{pages(v)}</body></html>')
    for j in jobs:
        j["key"] = hashlib.sha1((open(f"{TMP}/{j['svg']}").read() + str(j.get("bg"))).encode()).hexdigest()
    old = json.load(open(f"{TMP}/done.json")) if os.path.exists(f"{TMP}/done.json") else {}
    done = {j["out"]: j["key"] for j in jobs}
    jobs = [j for j in jobs if old.get(j["out"]) != j["key"] or not os.path.exists(f"{TMP}/{j['out']}")]
    json.dump(jobs, open(f"{TMP}/jobs.json", "w"))
    open(f"{TMP}/r.js", "w").write(JS)
    subprocess.run(["node", f"{TMP}/r.js", TMP], check=True)
    json.dump(done, open(f"{TMP}/done.json", "w"))
    m = json.load(open(f"{TMP}/m.json"))
    for v in m:
        print(v, "champs:", len(m[v]["R"]), "débordements:", m[v]["bad"])
    return m


def meta(w, extra):
    w.add_metadata({"/Title": "2027 — L’année que je choisis." + extra, "/Author": "Casita · Jennyfer Rodríguez", "/Subject": "Un petit carnet pour faire de la place à ce qui compte.", "/Creator": "Casita", "/Producer": "Casita"})
    w.root_object[N("/ViewerPreferences")] = D({N("/DisplayDocTitle"): BooleanObject(True)})
    w.root_object[N("/Lang")] = T("fr-FR")


def embed(w):
    """DM Sans incrustée en WinAnsi : accents, œ et apostrophes courbes du téléphone s'affichent partout."""
    from fontTools.ttLib import TTFont
    from io import BytesIO
    tt = TTFont(f"{HERE}/fonts/dm-sans-latin-400-normal.woff2")
    tt.flavor = None
    b = BytesIO()
    tt.save(b)
    f = DecodedStreamObject()
    f.set_data(b.getvalue())
    f[N("/Length1")] = I(len(b.getvalue()))
    f = f.flate_encode()
    k, cm, hm, hh = 1000 / tt["head"].unitsPerEm, tt.getBestCmap(), tt["hmtx"], tt["hhea"]
    u = [bytes([c]).decode("cp1252", "ignore") for c in range(32, 256)]
    W = [round(hm[cm[ord(c)]][0] * k) if c and ord(c) in cm else 0 for c in u]
    missing = [c for c in u if c and ord(c) not in cm and ord(c) > 32 and c.isprintable()]
    if missing:
        print("glyphes absents :", "".join(missing))
    h = tt["head"]
    desc = w._add_object(D({N("/Type"): N("/FontDescriptor"), N("/FontName"): N("/CasitaDMSans"), N("/Flags"): I(32), N("/ItalicAngle"): I(0), N("/StemV"): I(80),
                            N("/FontBBox"): A([I(round(x * k)) for x in (h.xMin, h.yMin, h.xMax, h.yMax)]), N("/Ascent"): I(round(hh.ascent * k)),
                            N("/Descent"): I(round(hh.descent * k)), N("/CapHeight"): I(700), N("/FontFile2"): w._add_object(f)}))
    return w._add_object(D({N("/Type"): N("/Font"), N("/Subtype"): N("/TrueType"), N("/BaseFont"): N("/CasitaDMSans"), N("/FirstChar"): I(32), N("/LastChar"): I(255),
                            N("/Widths"): A([I(x) for x in W]), N("/Encoding"): N("/WinAnsiEncoding"), N("/FontDescriptor"): desc}))


def interactive(rects):
    w = PdfWriter(clone_from=f"{TMP}/web.pdf")
    H = float(w.pages[0].mediabox.height)
    font = lambda b, enc=True: w._add_object(D({N("/Type"): N("/Font"), N("/Subtype"): N("/Type1"), N("/BaseFont"): N(b), **({N("/Encoding"): N("/WinAnsiEncoding")} if enc else {})}))
    dr = D({N("/Font"): D({N("/DMSans"): embed(w), N("/Helv"): font("/Helvetica")})})
    fields, seen = A(), {}

    def widget(r, x0, y0, x1, y1, **kw):
        pg = w.pages[r["p"]]
        d = D({N("/Type"): N("/Annot"), N("/Subtype"): N("/Widget"), N("/Rect"): A([F(round(a, 2)) for a in (x0, y0, x1, y1)]), N("/F"): I(4), N("/P"): pg.indirect_reference})
        d.update({N("/" + k): v for k, v in kw.items()})
        ref = w._add_object(d)
        if "/Annots" not in pg:
            pg[N("/Annots")] = A()
        pg["/Annots"].append(ref)
        pg[N("/Tabs")] = N("/R")
        return ref, d

    for r in rects:
        x0, x1 = r["x"] * MM, (r["x"] + r["w"]) * MM
        y1, y0 = H - r["y"] * MM, H - (r["y"] + r["h"]) * MM
        multi = r["multi"] == "1"
        pad = 2 if multi else 0
        y0 += 0 if multi else .8
        base = {"MK": D(),  # sans /AP : chaque lecteur dessine la valeur, y compris la copie de la page 7
                "DA": T(f"/DMSans {r['size']} Tf 0.302 0.184 0.184 rg")}
        ref, d = widget(r, x0 + pad, y0 + pad, x1 - pad, y1 - pad, **base)
        top = {N("/FT"): N("/Tx"), N("/T"): T(r["f"]), N("/TU"): T(fr(r["tip"])), N("/V"): T(""), N("/Ff"): I((1 << 12) if multi else 0), N("/DA"): base["DA"]}
        if "box" in r:
            top.update({N("/Q"): I(1), N("/MaxLen"): I(1)})
        if r["f"] in seen:                       # même champ sur deux pages : la réponse se recopie seule
            pref, pd = seen[r["f"]]
            if "/Kids" not in pd:
                par = D({N(k): pd[k] for k in ("/FT", "/T", "/TU", "/V", "/Ff", "/DA")})
                par[N("/Kids")] = A([pref])
                parref = w._add_object(par)
                for k in ("/FT", "/T", "/TU", "/V", "/Ff"):
                    del pd[k]
                pd[N("/Parent")] = parref
                fields[fields.index(pref)] = parref
                seen[r["f"]] = (parref, par)
                pref, pd = parref, par
            d[N("/Parent")] = pref
            pd["/Kids"].append(ref)
        else:
            d.update(top)
            fields.append(ref)
            seen[r["f"]] = (ref, d)
    w.root_object[N("/AcroForm")] = w._add_object(D({N("/Fields"): fields, N("/DR"): dr, N("/NeedAppearances"): BooleanObject(True), N("/DA"): T("/DMSans 10 Tf 0.302 0.184 0.184 rg")}))
    meta(w, "")
    w.write(f"{OUT}/{NAMES['web']}")


def printable():
    w = PdfWriter(clone_from=f"{TMP}/print.pdf")
    for p in w.pages:
        p.scale_to(210 * MM, 297 * MM)
    meta(w, " (à imprimer, A4)")
    w.write(f"{OUT}/{NAMES['print']}")


if __name__ == "__main__":
    m = render()
    interactive(m["web"]["R"])
    printable()
    for f in NAMES.values():
        print(f, round(os.path.getsize(f"{OUT}/{f}") / 1e6, 2), "Mo")
