# -*- coding: utf-8 -*-
"""« Mes notes, pièce par pièce » / « Mis notas, cuarto por cuarto » : python3 build.py -> ./*.pdf
Réutilise les polices, le style et les champs PDF de cadeau/src."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, f"{HERE}/../cadeau/src")
import art
import build as b

b.OUT = HERE
b.NAMES = {"web": "Casita_Carnet-de-notes_interactif.pdf", "print": "Casita_Carnet-de-notes_a-imprimer.pdf",
           "web_es": "Casita_Cuaderno-de-notas_interactivo.pdf", "print_es": "Casita_Cuaderno-de-notas_para-imprimir.pdf"}
b.TITLE = {"fr": "Mes notes, pièce par pièce.", "es": "Mis notas, cuarto por cuarto."}
b.SUBJECT = {"fr": "Un carnet de notes comme une maison.", "es": "Un cuaderno de notas como una casa."}

SIX = [("ango", "Angö", "#f0cccc"), ("soi", "Soï", "#d0d4f0"), ("valo", "Valö", "#c0dcc8"), ("fray", "Fräy", "#f0d0c8"), ("nor", "Nör", "#ddd0c0"), ("lie", "Lië", "#ccdae5")]
TX = {
    "fr": dict(
        brand="Casita · Psychologie &amp; bien-être", kind="Carnet de notes", t="Mes notes,<br><i>pièce par pièce.</i>", s="Une petite maison où déposer ce que tu penses.",
        own="Ce carnet est à", by="Par Jennyfer Rodríguez, psychologue clinicienne", plan="le plan", home="de la maison",
        intro="Six pièces, six couleurs. Range tes notes où tu veux : il n'y a pas de mauvaise porte.", here="Ici, je range…", pp="pages",
        web="<b>Pour t'y retrouver</b> Touche une pièce pour y aller, puis « Plan » en bas de page pour revenir. Enregistre ton PDF après avoir écrit : tes notes restent sur ton appareil.",
        prt="<b>Pour t'y retrouver</b> Donne un nom à chaque pièce, ou garde le sien. Tu peux réimprimer seulement les pages dont tu as besoin.",
        title="Titre", date="Date", keep="À retenir", back="Plan", start="Pour commencer, si tu veux", casa=lambda n: f"la casita {'d’' if n[0] == 'A' else 'de '}{n}", note="Notes",
        rooms=[("S'apaiser", "La pièce calme, pour poser ce qui pèse.", ["En ce moment, mon corps…", "Ce qui m'apaise…", "Je peux remettre à demain…"]),
               ("Se comprendre", "Le miroir, pour se regarder avec douceur.", ["Je remarque que…", "J'ai besoin de…", "Ce qui me ressemble…"]),
               ("Se reconstruire", "L'atelier, pour réparer sans se presser.", ["Aujourd'hui, j'ai réussi à…", "À quelqu'un que j'aime, je dirais…", "Une force que j'oublie souvent…"]),
               ("Oser", "La porte d'entrée, pour faire un pas dehors.", ["Ce qui me fait un peu peur…", "Le plus petit pas possible…", "Et si ça se passait bien…"]),
               ("Donner du sens", "La fenêtre, pour voir plus loin.", ["Ce qui compte pour moi…", "Je me sens en vie quand…", "J'aimerais aller vers…"]),
               ("Se relier", "La grande table, pour les autres et pour soi.", ["Avec cette personne, je me sens…", "Une limite que je pose…", "J'aimerais dire merci à…"])]),
    "es": dict(
        brand="Casita · Psicología &amp; bienestar", kind="Cuaderno de notas", t="Mis notas,<br><i>cuarto por cuarto.</i>", s="Una casita donde dejar lo que piensas.",
        own="Este cuaderno es de", by="Por Jennyfer Rodríguez, psicóloga clínica", plan="el plano", home="de la casa",
        intro="Seis cuartos, seis colores. Guarda tus notas donde quieras: aquí no hay puerta equivocada.", here="Aquí guardo…", pp="páginas",
        web="<b>Para orientarte</b> Toca un cuarto para entrar y «Plano», al pie de la página, para volver. Guarda tu PDF después de escribir: tus notas se quedan en tu dispositivo.",
        prt="<b>Para orientarte</b> Ponle nombre a cada cuarto, o quédate con el suyo. Puedes volver a imprimir solo las páginas que necesites.",
        title="Título", date="Fecha", keep="Para recordar", back="Plano", start="Para empezar, si quieres", casa=lambda n: f"la casita de {n}", note="Notas",
        rooms=[("Calmarme", "El cuarto tranquilo, para dejar lo que pesa.", ["Ahora mismo, mi cuerpo…", "Lo que me calma…", "Puedo dejar para mañana…"]),
               ("Comprenderme", "El espejo, para mirarme con cariño.", ["Me doy cuenta de que…", "Necesito…", "Lo que se parece a mí…"]),
               ("Reconstruirme", "El taller, para reparar sin prisa.", ["Hoy logré…", "A alguien que quiero le diría…", "Una fortaleza que suelo olvidar…"]),
               ("Atreverme", "La puerta de entrada, para dar un paso afuera.", ["Lo que me da un poco de miedo…", "El paso más pequeño posible…", "¿Y si saliera bien?"]),
               ("Dar sentido", "La ventana, para ver más lejos.", ["Lo que me importa…", "Me siento con vida cuando…", "Me gustaría ir hacia…"]),
               ("Vincularme", "La mesa grande, para los demás y para mí.", ["Con esta persona me siento…", "Un límite que pongo…", "Me gustaría darle las gracias a…"])]),
}
N = 4                                            # pages de notes par pièce
door = lambda i: 3 + i * (N + 1)                 # page d'entrée de la pièce i


def ring(k, n, r, cls="rg", label=True):
    c = art.CASAS[k]
    return f'<div class="{cls}" style="--c:{c["c"]};--b:{c["b"]};--r:{r}"><span>{b.LOGO}</span>{n if label else ""}</div>'


def dots():
    return '<svg class="dt" viewBox="0 0 114 150" preserveAspectRatio="xMidYMin slice">' + "".join(f'<path d="M2 {3 + 5 * j}H113"/>' for j in range(30)) + "</svg>"


def pages(v):
    web, t = v.startswith("web"), TX[b.lang(v)]
    f = b.field
    P = [f'''<section class="pg p1" id="p1"><main><svg class="o" viewBox="0 0 148 210"><circle cx="4" cy="2" r="46" fill="#f9dfdc"/><circle cx="143" cy="50" r="20" fill="#eef0f9"/><circle cx="145" cy="209" r="38" fill="#e4eee4"/></svg><div class="frame"></div>
<div class="mark">{b.LOGO}</div><div class="cbrand">{t["brand"]}</div><div class="kind">{t["kind"]}</div><div class="ct nt">{t["t"]}</div><div class="cs">{t["s"]}</div>
<div class="rings">{"".join(ring(k, n, r, "") for k, n, r in SIX)}</div>
<div class="own"><span>{t["own"]}</span>{f("nom", t["own"], size=11, multi=False)}</div><div class="by">{t["by"]}</div></main></section>''']

    def head(k, lab):
        c = art.CASAS[k]
        return f'style="--c:{c["c"]};--m:{c["m"]};--b:{c["b"]};--d:{c["d"]}"', f'<header>{b.LOGO}Casita<em>{lab}</em></header>'

    st, hd = head("ango", t["back"])
    cards = "".join(f'''<div class="room" style="--c:{art.CASAS[k]["c"]};--b:{art.CASAS[k]["b"]};--d:{art.CASAS[k]["d"]}"><a class="go" href="#p{door(i)}">{ring(k, n, r, label=False)}<div><h3>{t["rooms"][i][0]}</h3><p class="h">{n} · {t["pp"]} {door(i)}–{door(i) + N}</p></div></a>
<p class="lb2">{t["here"]}</p>{f(f"piece_{i + 1}", f"{n} : {t['here']}", "line", 10, False)}</div>''' for i, (k, n, r) in enumerate(SIX))
    P.append(f'''<section class="pg in" id="p2" {st}><svg class="deco" viewBox="0 0 60 62"><circle cx="54" cy="4" r="31" fill="var(--b)"/></svg>{hd}<h1><i>{t["plan"]}</i> {t["home"]}</h1><p class="intro">{t["intro"]}</p>
<main><div class="rooms">{cards}</div><div class="note">{t["web"] if web else t["prt"]}</div></main></section>''')
    for i, (k, n, r) in enumerate(SIX):
        verb, line, starts = t["rooms"][i]
        st, hd = head(k, n)
        P.append(f'''<section class="pg door" id="p{door(i)}" {st}><main><svg class="o" viewBox="0 0 148 210"><rect width="148" height="210" fill="var(--b)"/><path d="M28 210V92L74 50L120 92V210Z" fill="#fff" opacity=".72"/></svg>
{ring(k, n, r, "rg big1", False)}<p class="casa">{t["casa"](n)}</p><h2>{verb}</h2><p class="cs">{line}</p>
<div class="starts"><p class="lb">{t["start"]}</p>{"".join(f"<p>{s}</p>" for s in starts)}</div></main></section>''')
        for j in range(N):
            p, a = door(i) + 1 + j, f"n{i + 1}_{j + 1}"
            tip = f"{n}, {t['note']} {j + 1}"
            body = f'<div class="sheet {"dotted" if j == 2 else ""}">{dots() if j == 2 else ""}{f(a, tip, size=11)}</div>'
            if j == 3:
                body += f'<div class="keep"><p class="lb">{t["keep"]}</p>{f(a + "_r", tip + " : " + t["keep"], size=11)}</div>'
            P.append(f'''<section class="pg in nts" id="p{p}" {st}>{hd}<main><div class="tt"><span>{t["title"]}</span>{f(a + "_t", tip + " : " + t["title"], "line", 12, False)}<span>{t["date"]}</span>{f(a + "_d", tip + " : " + t["date"], "line dd", 10, False)}</div>{body}</main>
<footer><a href="#p2">{b.LOGO}{t["back"]}</a><span>{p}</span></footer></section>''')
    h = "".join(P)
    return b.fr(h) if b.lang(v) == "fr" else h


b.pages = pages
b.CSS += '''
.kind{position:relative;margin-top:21mm;font:400 23pt/1 S;color:#c98080}.nt{font-size:41pt;margin-top:3mm}.p1 .rings{margin-top:15mm}
.rg span{display:flex;align-items:center;justify-content:center;width:13mm;height:13mm;border-radius:50%;background:var(--b);box-shadow:inset 0 0 0 .7mm var(--b),inset 0 0 0 .9mm var(--r);color:var(--c)}.rg .lg{width:7mm;stroke-width:1.7}
.rooms{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:2.8mm}
.room{background:#fff;border:.25mm solid #ecdcd6;border-top:.7mm solid var(--c);border-radius:1.8mm;padding:4mm 4mm 4.5mm;display:flex;flex-direction:column}.go{display:flex;align-items:center;gap:3mm;color:inherit}
.room h3{font:600 14pt/1.1 C;letter-spacing:0;text-transform:none;color:#4d2f2f;white-space:nowrap}.room .lb2{margin-top:auto}.room .fld{flex:none;height:8mm}
.door{text-align:center}.door main{display:block;margin:0}.print .door rect{fill:#fff}.print .door path[opacity]{fill:var(--b);opacity:1}.print .door .rg span{background:#fff;box-shadow:inset 0 0 0 .7mm #fff,inset 0 0 0 .9mm var(--r)}
.big1{position:relative;margin-top:74mm}.big1 span{width:26mm;height:26mm;margin:0 auto}.big1 .lg{width:14mm;stroke-width:1.4}
.casa{position:relative;font:400 19pt/1 S;color:var(--c);margin-top:7mm}h2{position:relative;font:400 35pt/1.05 C;color:#4d2f2f;margin-top:2mm}.door .cs{margin-top:3mm}
.starts{position:relative;margin-top:14mm;font:italic 500 12pt/1.75 C;color:#5a3a3a}.starts .lb{font:700 6.6pt/1 M;margin-bottom:2.4mm}
.tt{display:flex;align-items:flex-end;gap:2.4mm;font:italic 500 11pt C;color:#6a4a4a}.tt .dd{flex:none;width:27mm}.nts main{margin-top:3mm;gap:3.4mm}
.sheet{flex:1;position:relative;display:flex;background:#fff;border:.25mm solid #ecdcd6;border-radius:1.8mm;padding:2mm 2.4mm}.sheet .fld,.keep .fld{flex:1}.dt{position:absolute;left:4mm;right:4mm;top:3mm;width:calc(100% - 8mm);height:calc(100% - 6mm)}.dt path{stroke:var(--m);stroke-width:.55;stroke-linecap:round;stroke-dasharray:0 5;fill:none}
.keep{height:33mm;background:var(--b);border-radius:1.8mm;padding:3mm 2.4mm 2mm;display:flex;flex-direction:column}.keep .lb{margin-left:1.4mm}.web .keep .fld{background:#fff;border-radius:1.2mm;margin-top:1.6mm}
.print .sheet{border-color:var(--b)}.print .dotted u{display:none}
footer{display:flex;justify-content:space-between;align-items:center;margin-top:2.6mm;font-size:7.4pt;letter-spacing:.08em;color:var(--d)}footer a{color:inherit;display:flex;align-items:center;gap:1.4mm;padding:.6mm 3mm .6mm 0}footer .lg{width:4mm}
'''

if __name__ == "__main__":
    m = b.render()
    for v in b.NAMES:
        b.interactive(m[v]["R"], v) if v.startswith("web") else b.printable(v)
    for x in b.NAMES.values():
        print(x, round(os.path.getsize(f"{HERE}/{x}") / 1e6, 2), "Mo")
