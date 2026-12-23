# -*- coding: utf-8 -*-
"""Version D du carnet de notes : style de l'agenda Casita 2027, icônes du site. python3 build_d.py -> version-d/*.pdf"""
import importlib.util, os
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("notas", f"{HERE}/build.py")
A = importlib.util.module_from_spec(_s)
_s.loader.exec_module(A)
b, art, TX, SIX, N, door = A.b, A.art, A.TX, A.SIX, A.N, A.door
b.OUT = f"{HERE}/version-d"
b.TITLE = {"fr": "Mon carnet Casita notes", "es": "Mi cuaderno Casita notas"}
b.SUBJECT = {"fr": "Un endroit pour revenir à toi, page après page.", "es": "Un lugar para volver a ti, página a página."}
b.NAMES = {k: v.replace(".pdf", "_version-D.pdf") for k, v in b.NAMES.items()}
# couleurs de l'agenda : trait, fond, onglet, texte
PAL = dict(ango=("#c98080", "#fce8e8", "#f3c9c7", "#8f4a4c"), soi=("#7a85c8", "#eef0f9", "#d0d4f0", "#4d5796"), valo=("#5a9465", "#eef5ee", "#c0dcc8", "#386544"),
           fray=("#c87060", "#fdf0ec", "#f3d0c8", "#96473a"), nor=("#a07850", "#f5ede5", "#ddd0c0", "#74532f"), lie=("#3f5c77", "#e8eef3", "#ccdae5", "#34506a"))
# icônes de index.html, tracés identiques (Fräy : celle du programme « Oser enfin », le triangle évoque un danger en grand)
VB = ["7 7 46 46", "11 6 48 48", "3 3 54 54", "2 3 52 52", "9 9 42 42", "9 9 42 42"]
ICO = ['<path d="M10 30Q18 10 30 30Q42 50 50 30" opacity=".5"/><path d="M16 30Q22 14 30 30Q38 46 44 30"/><circle cx="30" cy="30" r="2.5" class="k"/>',
       '<path d="M30 30C30 24 36 18 42 20C48 22 48 32 42 38C36 44 24 44 18 36C12 28 16 14 28 10C40 6 54 14 54 30"/><path d="M30 30V50" stroke="#c98080" stroke-width="1.5"/>',
       '<path d="M14 8Q10 30 14 52M46 8Q50 30 46 52"/><circle cx="30" cy="30" r="7" stroke="#c98080" stroke-width="1.5"/>',
       '<path d="M6 50C10 50 12 38 18 34C24 30 26 22 32 16C36 12 40 10 50 8M50 8H44M50 8V14"/>',
       '<circle cx="30" cy="30" r="16"/><path d="M30 18V30L40 40"/><circle cx="30" cy="30" r="2.5" class="k"/>',
       '<circle cx="20" cy="30" r="8"/><circle cx="40" cy="30" r="8"/><path d="M28 24Q30 18 32 24M28 36Q30 42 32 36" stroke-width="1.5"/>']
X = {"fr": dict(a="mon carnet", c="notes", s="Un endroit pour revenir à toi, page après page.", go="Commencer ›", k1="découvre", k2="les six casitas", sub="Six chemins vers l'intérieur. Chacun a sa couleur, son thème et ses phrases.",
               it="Mon intention ici", w="Un mot", h="Ce qui m'aide", ph="Phrase du jour", n="notes",
               q=[["Respire. Ici, tu es à l'abri.", "Une chose à la fois.", "Aller doucement, c'est aussi avancer.", "Se reposer n'est pas renoncer.", "Aujourd'hui, être là suffit."],
                  ["Se connaître, c'est rentrer chez soi.", "Ce que tu ressens a du sens.", "Regarde-toi avec curiosité, sans te juger.", "Tes besoins comptent.", "Aujourd'hui, je m'écoute."],
                  ["Tu es assez, comme tu es.", "Tu fais mieux que tu ne le crois.", "Fleurir prend du temps.", "Prendre soin de soi n'est pas égoïste.", "Je me parle avec tendresse."],
                  ["Même avec la peur, on avance.", "Un petit pas, avec courage.", "Aujourd'hui, je ne me cache pas.", "Commence, même imparfaitement.", "Aujourd'hui, j'ose."],
                  ["Ce qui compte finit par te trouver.", "Moins de bruit, plus de sens.", "Chaque jour compte.", "Le quotidien aussi est sacré.", "Je choisis l'essentiel."],
                  ["Bien aimer commence en soi.", "Certaines personnes sont une maison.", "Les limites aussi sont de l'amour.", "L'amour, c'est l'amour.", "Offre ta présence."]]),
     "es": dict(a="mi cuaderno", c="notas", s="Un lugar para volver a ti, página a página.", go="Empezar ›", k1="conoce a", k2="las seis casitas", sub="Seis caminos hacia el interior. Cada uno tiene su color, su tema y sus frases.",
               it="Mi intención aquí", w="Una palabra", h="Lo que me ayuda", ph="Frase del día", n="notas",
               q=[["Respira. Aquí estás a salvo.", "Una cosa a la vez.", "Ir despacio también es avanzar.", "Descansar no es rendirse.", "Hoy basta con estar."],
                  ["Conocerte es volver a casa.", "Lo que sientes tiene sentido.", "Mírate con curiosidad, no con juicio.", "Tus necesidades importan.", "Hoy me escucho."],
                  ["Eres suficiente, tal como eres.", "Lo estás haciendo mejor de lo que crees.", "Florecer lleva su tiempo.", "Cuidarte no es egoísmo.", "Me hablo con ternura."],
                  ["Con miedo también se avanza.", "Pequeño, constante, valiente.", "Hoy no me escondo.", "Empieza imperfecto. Pero empieza.", "Hoy me atrevo."],
                  ["Lo que importa te encuentra.", "Menos ruido, más sentido.", "Cada día suma.", "Lo cotidiano también es sagrado.", "Elijo lo esencial."],
                  ["Querer bien empieza por dentro.", "Hay personas que son casa.", "Los límites también son amor.", "El amor es amor.", "Regala presencia."]])}
TX["fr"]["web"] = "<b>Pour t'y retrouver</b> Touche une casita pour y entrer. En bas, les onglets de couleur changent de casita ; en haut, « Plan » ramène ici. Enregistre ton PDF : tes notes restent sur ton appareil."
TX["es"]["web"] = "<b>Para orientarte</b> Toca una casita para entrar. Abajo, las pestañas de color cambian de casita; arriba, «Plano» te trae aquí. Guarda tu PDF: tus notas se quedan en tu dispositivo."


def st(k):
    c, bg, m, d = PAL[k]
    return f'style="--c:{c};--b:{bg};--m:{m};--d:{d}"'


def ic(i, w=2):
    return f'<svg class="ic" viewBox="{VB[i]}" fill="none" stroke="var(--c)" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">{ICO[i]}</svg>'


def med(i, cls=""):
    return f'<div class="med {cls}" {st(SIX[i][0])}><svg class="ringd" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="var(--b)"/><circle cx="50" cy="50" r="45.500" fill="none" stroke="var(--c)" stroke-width=".7" stroke-dasharray=".1 2.283" stroke-linecap="round" opacity=".75"/></svg>{ic(i, 1.7)}</div>'


def pages(v):
    web, t, x, f = v.startswith("web"), TX[b.lang(v)], X[b.lang(v)], b.field
    last = door(5) + N

    def head(lab, p):
        nav = f'<nav><a href="#p{p - 1}">‹</a><a href="#p2">{t["back"]}</a>' + (f'<a href="#p{p + 1}">›</a>' if p < last else "") + "</nav>" if web else ""
        return f'<div class="hh"><div>{b.LOGO}<b>Casita</b><em>{lab}</em></div>{nav}</div>'

    def tabs(cur, p):
        return '<footer><div class="tabs">' + "".join(f'<a href="#p{door(i)}" class="{"on" if i == cur else ""}" {st(k)}>{n}</a>' for i, (k, n, _) in enumerate(SIX)) + f"</div><span>{p}</span></footer>"

    arc = "".join(med(i, f"m{i}") for i in range(6))
    go = f'<a class="go" href="#p2">{x["go"]}</a>' if web else ""
    P = [f'''<section class="pg cv" id="p1" style="--c:#dca9a4"><main><div class="mk">{b.LOGO}{t["brand"]}</div><p class="s1">{x["a"]}</p><p class="s2">Casita <i>{x["c"]}</i></p><p class="cs">{x["s"]}</p>
<div class="arc">{arc}<div class="gr0"></div></div><div class="ow"><span>{t["own"]}</span>{f("nom", t["own"], "line", 12, False)}</div><p class="by">{t["by"]}</p>{go}</main></section>''']
    cards = "".join(f'''<div class="cd" {st(k)}><a href="#p{door(i)}">{med(i)}<div><h3>Casita {n}</h3><p class="vb">{t["rooms"][i][0]}</p></div></a><p class="fr">{x["q"][i][0]}</p>
<div class="gd"><span>{t["here"]}</span>{f(f"piece_{i + 1}", f"{n} : {t['here']}", "line", 10, False)}</div></div>''' for i, (k, n, _) in enumerate(SIX))
    P.append(f'''<section class="pg ag" id="p2" {st("ango")}>{head(t["kind"], 2).split("<nav>")[0]}</div><h1 class="ce"><i>{x["k1"]}</i> {x["k2"]}</h1><p class="sb">{x["sub"]}</p><main><div class="cds">{cards}</div><p class="tip">{(t["web"] if web else t["prt"])}</p></main></section>'''.replace("</nav></div></div>", "</nav></div>"))
    for i, (k, n, _) in enumerate(SIX):
        verb, line, starts = t["rooms"][i]
        d, a = door(i), f"c{i + 1}"
        P.append(f'''<section class="pg ag" id="p{d}" {st(k)}>{head(verb, d)}<main><div class="tpp"><div class="lf"><p class="no">0{i + 1}</p><h2>{n}</h2><p class="pill">{b.LOGO}{verb}</p><p class="cs">{line}</p></div>{med(i, "xl")}</div>
<p class="qq">{x["q"][i][0]}</p><div class="card g2"><p class="lb">{x["it"]}</p>{f(a + "_int", f"{n} : {x['it']}", size=11)}</div>
<div class="two"><div class="card"><p class="lb">{x["w"]}</p>{f(a + "_mot", f"{n} : {x['w']}", "line", 11, False)}</div><div class="card"><p class="lb">{x["h"]}</p>{f(a + "_aide", f"{n} : {x['h']}", "line", 11, False)}</div></div>
<div class="card g3"><p class="lb">{t["start"]}</p>{"".join(f'<div class="sr"><p>{s}</p>{f(f"{a}_d{j}", f"{n} : {s}", "line", 11, False)}</div>' for j, s in enumerate(starts, 1))}</div></main>{tabs(i, d)}</section>''')
        for j in range(N):
            p, a = d + 1 + j, f"n{i + 1}_{j + 1}"
            tip = f"{n}, {t['note']} {j + 1}"
            main = f'<div class="card sh {"dotted" if j == 2 else ""}">{A.dots() if j == 2 else ""}{f(a, tip, size=11)}</div>'
            if j == 3:
                main += f'<div class="card kp"><p class="lb">{t["keep"]}</p>{f(a + "_r", tip + " : " + t["keep"], size=11)}</div>'
            P.append(f'''<section class="pg ag" id="p{p}" {st(k)}>{head(n, p)}<main><div class="nh"><p class="big0">{j + 1}</p><div class="tt2"><div><span>{t["title"]}</span>{f(a + "_t", tip + " : " + t["title"], "line", 12, False)}</div><div><span>{t["date"]}</span>{f(a + "_d", tip + " : " + t["date"], "line", 10, False)}</div></div>
<div class="fz">{ic(i, 2.2)}<div><p class="lb">{x["ph"]}</p><p class="fq">{x["q"][i][j + 1]}</p></div></div></div>{main}</main>{tabs(i, p)}</section>''')
    h = "".join(P)
    return b.fr(h) if b.lang(v) == "fr" else h


b.pages = pages
b.CSS += '''
.ic .k{fill:var(--c);stroke:none}.med{position:relative;width:15mm;height:15mm;flex:none}.med svg{position:absolute}.ringd{inset:0;width:100%;height:100%}.med .ic{left:20%;top:20%;width:60%;height:60%}
.cv{background:linear-gradient(#fdf7f3,#fdf3f0 45%,#faeae7);text-align:center}.cv main{display:block;margin:0}.mk{margin-top:17mm;display:flex;justify-content:center;align-items:center;gap:2mm;font-size:6.800pt;font-weight:500;letter-spacing:.24em;text-transform:uppercase;color:#9b5c5c}.mk .lg{color:#c98080}
.s1{font:400 27pt/1 S;color:#c98080;margin-top:14mm}.s2{font:400 58pt/1 C;color:#5a3a3a;margin-top:1mm;white-space:nowrap}.s2 i{color:#c98080}.cv .cs{font-size:13pt;margin-top:3mm}
.arc{position:relative;height:52mm;margin-top:21mm}.arc .med{position:absolute}.gr0{position:absolute;left:14mm;right:14mm;bottom:2mm;height:3.600mm;border-radius:50%;background:#f3d9d4;z-index:0}.arc .med{z-index:1}
.m0{width:16mm!important;height:16mm!important;left:9mm;bottom:5mm}.m1{width:21mm!important;height:21mm!important;left:26.500mm;bottom:7mm}.m2{width:27mm!important;height:27mm!important;left:46mm;bottom:15mm}.m3{width:27mm!important;height:27mm!important;left:75mm;bottom:15mm}.m4{width:21mm!important;height:21mm!important;left:100.500mm;bottom:7mm}.m5{width:16mm!important;height:16mm!important;left:123mm;bottom:5mm}
.ow{position:absolute;left:42mm;right:42mm;bottom:25mm;display:flex;flex-direction:column-reverse}.ow span{font-size:6.500pt;letter-spacing:.2em;text-transform:uppercase;color:#9b5c5c;margin-top:1.800mm}.ow .fld{flex:none;height:8mm;border-color:#dca9a4}
.cv .by{bottom:10.500mm;left:12mm;right:auto;font-size:9.500pt}.go{position:absolute}.cv .go{right:12mm;bottom:9mm;background:#b96f70;color:#fff;border-radius:9mm;padding:2.300mm 5mm;font-size:7.600pt;font-weight:700;letter-spacing:.12em}
.ag{padding:8mm 10mm 6mm}.hh{display:flex;justify-content:space-between;align-items:center;height:6mm}.hh>div{display:flex;align-items:center;gap:1.600mm;font-size:6.300pt;letter-spacing:.2em;text-transform:uppercase;color:var(--c)}.hh b{color:var(--d)}.hh em{font-style:normal;color:#7a5c5c}.hh nav{display:flex;gap:1.500mm}.hh nav a{background:var(--b);color:var(--d);border-radius:5mm;padding:1.400mm 3.600mm;font-size:6.600pt;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
.ce{text-align:center;font-size:25pt;margin-top:3mm}.ce i{display:inline;font-size:23pt}.sb{text-align:center;font-size:7.600pt;color:#6a4a4a;margin-top:1.500mm}.ag main{margin-top:3.500mm;gap:2.800mm}
.cds{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:3mm}.cd{background:var(--b);border-radius:4mm;padding:3.500mm 4mm 4mm;display:flex;flex-direction:column}.cd a{display:flex;gap:3mm;align-items:center;color:inherit}.cd .med circle:first-child{fill:#fff}.cd h3{font:400 16pt/1 C;letter-spacing:0;text-transform:none;color:#5a3a3a}.vb{font-size:6.400pt;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--d);margin-top:1mm}
.fr{font:400 13pt/1.08 S;color:var(--d);margin-top:2.500mm;text-wrap:balance}.gd{margin-top:auto}.gd span{font:italic 500 9.500pt/1 C;color:#6a4a4a}.gd .fld{height:6.400mm;min-height:0}.tip{font-size:7.300pt;line-height:1.45;color:#5a3a3a;text-align:center;padding:0 4mm}.tip b{color:var(--d);margin-right:1mm}
.card{background:#fff;border:.25mm solid var(--m);border-radius:3mm;padding:2.800mm 3.500mm 3mm;display:flex;flex-direction:column}.lb{font-size:6.300pt;letter-spacing:.16em}.card>.fld:not(.line){flex:1}
.tpp{display:flex;justify-content:space-between;align-items:center}.lf{flex:1}.no{font:400 14pt/1 C;color:var(--c);letter-spacing:.1em}.ag h2{font:400 52pt/.95 C;color:#5a3a3a}.pill{display:inline-flex;align-items:center;gap:1.600mm;background:var(--b);color:var(--d);border-radius:5mm;padding:1.200mm 4mm 1.200mm 3mm;font-size:6.500pt;font-weight:700;letter-spacing:.16em;text-transform:uppercase;margin-top:3mm}.pill .lg{width:3.600mm}.lf .cs{margin-top:2.500mm;padding-right:4mm;font-size:12pt}
.xl{width:46mm;height:46mm}.xl .ic{stroke-width:1.300}.qq{font:400 19pt/1.1 S;color:var(--d);text-align:center;margin:1mm 0 .5mm;white-space:nowrap}.g2{flex:1}.two{display:flex;gap:2.800mm}.two .card{flex:1}.two .fld{flex:none;height:8mm;border-color:var(--m)}.g3{gap:1.400mm}.sr p{font:italic 500 11pt/1 C;color:#5a3a3a;margin-top:1mm}.sr .fld{height:7mm;border-color:var(--m)}
.nh{display:grid;grid-template-columns:auto 1fr 50mm;gap:3.500mm;align-items:center}.big0{font:400 46pt/.8 C;font-variant-numeric:lining-nums;color:var(--c);min-width:10mm;text-align:center}.tt2{display:flex;flex-direction:column;gap:.5mm}.tt2>div{display:flex;align-items:flex-end;gap:2mm;font:400 12pt/1.2 S;color:var(--d)}.tt2 .fld{height:7mm;border-color:var(--m)}
.fz{background:var(--b);border-radius:3mm;padding:2mm 3mm;display:flex;align-items:center;gap:2.500mm;min-height:17mm}.fz .ic{width:9mm;flex:none}.fz .lb{font-size:5.500pt}.fq{font:italic 500 11pt/1.12 C;color:#5a3a3a;margin-top:.8mm;text-wrap:balance}
.sh{flex:1;position:relative;padding:2mm 2.400mm}.sh .dt{left:4mm;top:3.500mm}.kp{height:35mm;background:var(--b);border-color:var(--b)}.web .kp .fld{background:#fff;border-radius:2mm;margin-top:1.500mm}
.ag footer{margin-top:3mm}.tabs{display:flex;gap:1.300mm}.ag footer a{justify-content:center;width:17.600mm;background:var(--m);color:var(--d);border-radius:2mm;padding:1.700mm 0;font-size:6.400pt;font-weight:700;letter-spacing:.12em;text-transform:uppercase}.ag footer a.on{background:var(--d);color:#fff}.ag footer>span{color:#7a5c5c}
.print .cv,.print .ag{background:#fff}
'''

if __name__ == "__main__":
    os.makedirs(b.OUT, exist_ok=True)
    m = b.render()
    for v in b.NAMES:
        b.interactive(m[v]["R"], v) if v.startswith("web") else b.printable(v)
    for x in b.NAMES.values():
        print(x, round(os.path.getsize(f"{b.OUT}/{x}") / 1e6, 2), "Mo")
