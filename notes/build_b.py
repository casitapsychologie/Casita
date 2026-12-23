# -*- coding: utf-8 -*-
"""Version B du carnet de notes : la maison vue en coupe. python3 build_b.py -> version-b/*.pdf"""
import importlib.util, os
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("notas", f"{HERE}/build.py")
A = importlib.util.module_from_spec(_s)
_s.loader.exec_module(A)
b, art, TX, SIX, N, door = A.b, A.art, A.TX, A.SIX, A.N, A.door
TX["fr"]["web"] = "<b>Pour t'y retrouver</b> Touche une pièce pour y entrer. En bas de chaque page, la petite maison t'emmène d'une pièce à l'autre. Enregistre ton PDF : tes notes restent sur ton appareil."
TX["es"]["web"] = "<b>Para orientarte</b> Toca un cuarto para entrar. Al pie de cada página, la casita te lleva de un cuarto a otro. Guarda tu PDF: tus notas se quedan en tu dispositivo."
b.OUT = f"{HERE}/version-b"
b.NAMES = {k: v.replace(".pdf", "_version-B.pdf") for k, v in b.NAMES.items()}
FULL = dict(ango="#b9696b", soi="#6f78b0", valo="#5c8a68", fray="#c0705a", nor="#a07c52", lie="#4b6883")

# meubles au trait, 40 x 30, sol à y = 28 ; class f = aplat de la couleur de la pièce
ROOMS = [
    '<path class="f" d="M9 17V10q0-3 3-3h8q3 0 3 3V17z"/><rect class="f" x="6" y="17" width="20" height="8" rx="2"/><path d="M9 25v3M23 25v3M33 28V10M30 28h6"/><path class="f" d="M29 10l2-6h4l2 6z"/>',
    '<path class="f" d="M12 28V12a7 7 0 0 1 14 0V28z"/><path d="M15 25V12.500a4 4 0 0 1 3-3.800M31 23q-4-3-3-8q4 2 3 8q4-2 4-8q-4 1-4 8"/><path class="f" d="M29 28l-1-5h6l-1 5z"/>',
    '<path d="M5 17H35M8 17V28M32 17V28M8 23H32"/><path class="f" d="M14 17q-4-5 1-10h5q5 5 1 10z"/><path d="M17 7l2 3-2 2 2 5M27 13l-1-6M30 13l1-6"/><path class="f" d="M26 17v-4h5v4z"/>',
    '<path d="M12 28V5h16V28M7 28H33"/><circle class="f" cx="24" cy="13" r="2.600"/><path class="f" d="M12 5l8 3V28H12z"/><circle cx="17.800" cy="18" r=".5"/>',
    '<rect x="10" y="4" width="20" height="15"/><path class="f" d="M10 15q5-5 10-1t10-2v7H10z"/><circle class="f" cx="25" cy="8.500" r="2"/><path d="M20 4V19M10 4q1 9-4 16M30 4q-1 9 4 16M9 28v-4H31v4"/>',
    '<path d="M20 0V4M8 17H32M12 17V28M28 17V28M4 28V11M4 21H9V28M36 28V11M36 21H31V28"/><path class="f" d="M15 9a5 5 0 0 1 10 0z"/><path class="f" d="M14 17v-3h4v3zM22 17v-3h4v3z"/>']


def furn(i, w=40, h=30, x=0, y=0, col=None):
    return f'<svg class="fu" x="{x}" y="{y}" width="{w}" height="{h}" viewBox="0 0 40 30" style="--k:{col or "var(--d)"}">{ROOMS[i]}</svg>'


def mini(cur):
    """Petite maison de navigation : six pièces cliquables, la pièce ouverte est pleine."""
    cells = "".join(f'<a href="#p{door(i)}"><rect x="{1 + 11 * (i % 2)}" y="{9 + 6 * (i // 2)}" width="10" height="5" fill="{FULL[k] if i == cur else art.CASAS[k]["b"]}" stroke="{FULL[k]}" stroke-width=".35"/></a>' for i, (k, _, _) in enumerate(SIX))
    return f'<svg class="mini" viewBox="0 0 23 27"><path d="M0 8L11.500 1L23 8" fill="none" stroke="var(--d)" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/>{cells}</svg>'


def pages(v):
    web, t, f = v.startswith("web"), TX[b.lang(v)], b.field
    st = lambda k: (lambda c: f'style="--c:{c["c"]};--m:{c["m"]};--b:{c["b"]};--d:{c["d"]};--f:{FULL[k]}"')(art.CASAS[k])
    rooms = "".join(f'<rect x="{33 + 42 * (i % 2)}" y="{103 + 27 * (i // 2)}" width="40" height="25" fill="{art.CASAS[k]["b"]}" style="--f:{FULL[k]}"/><g style="--f:{FULL[k]}">{furn(i, 32, 24, 37 + 42 * (i % 2), 105.6 + 27 * (i // 2), art.CASAS[k]["d"])}</g>' for i, (k, _, _) in enumerate(SIX))
    P = [f'''<section class="pg cov" id="p1"><main><svg class="o" viewBox="0 0 148 210"><rect class="sky" width="148" height="184"/><path d="M96 90V77h8v18z" fill="#f3ddd3"/><path d="M31 101V184H117V101L74 74Z" fill="#fdf7f4"/><path d="M25 104L74 73L123 104" fill="none" stroke="#e7b9a6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="74" cy="91" r="5" fill="#f3ddd3"/>{rooms}</svg>
<div class="cb">{t["brand"]}</div><div class="ck1">{t["kind"]}</div><div class="cti">{t["t"]}</div>
<div class="own"><span>{t["own"]}</span>{f("nom", t["own"], size=11, multi=False)}</div><div class="by">{t["by"]}</div></main></section>''']
    cards = "".join(f'''<div class="rm" {st(k)}><a href="#p{door(i)}">{furn(i)}<h3>{t["rooms"][i][0]}</h3><p class="h">{n} · {t["pp"]} {door(i)}–{door(i) + N}</p></a><p class="lb2">{t["here"]}</p>{f(f"piece_{i + 1}", f"{n} : {t['here']}", "line", 10, False)}</div>''' for i, (k, n, _) in enumerate(SIX))
    P.append(f'''<section class="pg pl" id="p2" {st("ango")}><svg class="roof" viewBox="0 0 148 62"><path d="M12 60L74 10L136 60Z" fill="var(--b)"/><path d="M8 60L74 7L140 60" fill="none" stroke="var(--f)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
<h1><i>{t["plan"]}</i>{t["home"]}</h1><main><div class="gr">{cards}</div><div class="note">{(t["web"] if web else t["prt"])}</div></main></section>''')
    for i, (k, n, _) in enumerate(SIX):
        verb, line, starts = t["rooms"][i]
        P.append(f'''<section class="pg dr" id="p{door(i)}" {st(k)}><main><svg class="o" viewBox="0 0 148 210"><rect class="wall" width="148" height="210"/><path d="M24 210V100a50 50 0 0 1 100 0V210Z" fill="#fdf7f4"/><path d="M19 210V100a55 55 0 0 1 110 0V210" fill="none" class="arch" stroke-width=".5"/></svg>
<p class="nm">{n}</p>{furn(i)}<h2>{verb}</h2><p class="cs">{line}</p><div class="starts"><p class="lb">{t["start"]}</p>{"".join(f"<p>{s}</p>" for s in starts)}</div></main></section>''')
        for j in range(N):
            p, a = door(i) + 1 + j, f"n{i + 1}_{j + 1}"
            tip = f"{n}, {t['note']} {j + 1}"
            body = f'<div class="sh {"dotted" if j == 2 else ""}">{A.dots() if j == 2 else ""}{f(a, tip, size=11)}</div>'
            if j == 3:
                body += f'<div class="kp"><p class="lb">{t["keep"]}</p>{f(a + "_r", tip + " : " + t["keep"], size=11)}</div>'
            P.append(f'''<section class="pg nb" id="p{p}" {st(k)}><div class="band"><div class="who"><i>{verb}</i><span>{n}</span></div>
<div class="tt"><span>{t["title"]}</span>{f(a + "_t", tip + " : " + t["title"], "line", 12, False)}<span>{t["date"]}</span>{f(a + "_d", tip + " : " + t["date"], "line dd", 10, False)}</div></div><main>{body}</main>
<footer><a href="#p2">{t["back"]}</a>{mini(i)}<span>{p}</span></footer></section>''')
    h = "".join(P)
    return b.fr(h) if b.lang(v) == "fr" else h


b.pages = pages
b.CSS += '''
.fu{fill:none;stroke:var(--k);stroke-width:.8;stroke-linecap:round;stroke-linejoin:round;overflow:visible}.fu .f{fill:var(--f);fill-opacity:.42}
.cov,.dr{text-align:center}.cov main,.dr main{display:block;margin:0}.sky{fill:#8c4f53}.cov{background:#fdf7f4}
.cb{position:relative;margin-top:13mm;font-size:6.8pt;font-weight:500;letter-spacing:.24em;text-transform:uppercase;color:#f3ddd3}.ck1{position:relative;font:400 19pt/1 S;color:#efbfae;margin-top:7mm}
.cti{position:relative;font:400 36pt/1 C;color:#fdf7f4;margin-top:2.5mm}.cti i{color:#f6d5c8}.cov .own{bottom:13.500mm}.cov .by{bottom:6mm}
.pl{background:#fdf7f4;padding:0 12mm 8mm}.roof{position:absolute!important;left:0;top:0;width:148mm;height:62mm}.pl h1{text-align:center;margin-top:23mm;font-size:25pt}.pl h1 i{font-size:19pt}.pl main{margin-top:12.500mm;gap:2.400mm}
.gr{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:1.600mm;background:#fff;border:.5mm solid var(--f);padding:1.600mm}
.rm{background:var(--b);display:flex;flex-direction:column;align-items:center;text-align:center;padding:2mm 5mm 3mm}.rm .lb2{margin-top:auto;font-size:9.4pt;align-self:flex-start}.rm a{color:inherit;display:block}.rm .fu{width:25mm;height:18.700mm;display:block;margin:0 auto 1mm}.rm h3{font:600 14pt/1.1 C;letter-spacing:0;text-transform:none;color:#4d2f2f}.rm .fld{width:100%;flex:none;height:6mm;min-height:0;border-color:var(--f)}
.dr .wall{fill:var(--f)}.arch{stroke:#fdf7f4;opacity:.7}.nm{position:relative;font:400 30pt/1 C;color:#fdf7f4;margin-top:16mm}.dr .fu{position:relative;width:52mm;height:39mm;display:block;margin:35mm auto 0;stroke-width:.55}
.dr h2{font:400 34pt/1.05 C;margin-top:7mm}.dr .cs{margin-top:2.500mm}.dr .starts{margin-top:10mm}.dr .starts .lb{color:var(--d)}
.nb{background:#fff;padding:0 12mm 6mm}.band{background:var(--b);margin:0 -12mm;padding:8mm 12mm 4mm;border-bottom:.7mm solid var(--f)}.who{display:flex;justify-content:space-between;align-items:baseline;font-size:6.800pt;letter-spacing:.2em;text-transform:uppercase;color:var(--d)}.who i{font:400 18pt/1 S;letter-spacing:0;text-transform:none;color:var(--d)}
.band .tt{margin-top:2mm}.band .fld.line{border-color:var(--f)}.nb main{margin-top:3mm;gap:3mm}.sh{flex:1;position:relative;display:flex}.sh .fld,.kp .fld{flex:1}
.kp{height:34mm;background:var(--b);padding:3mm 3mm 2.500mm;display:flex;flex-direction:column;border-left:.9mm solid var(--f)}.web .kp .fld{background:#fff;margin-top:1.500mm}
.nb footer{margin-top:1mm;align-items:flex-end}.nb footer>*{width:20mm}.nb footer>span{text-align:right;justify-content:flex-end}.mini{width:14mm!important;height:16.400mm}
/* impression : teintes claires plutôt que des aplats */
.print .cov,.print .pl{background:#fff}.print .sky{fill:#f8e6e2}.print .cb,.print .ck1,.print .cti i{color:#9b5c5c}.print .cti{color:#5a3a3a}.print .dr .wall{fill:var(--b)}.print .nm{color:var(--d)}.print .arch{stroke:var(--f)}
'''

if __name__ == "__main__":
    os.makedirs(b.OUT, exist_ok=True)
    m = b.render()
    for v in b.NAMES:
        b.interactive(m[v]["R"], v) if v.startswith("web") else b.printable(v)
    for x in b.NAMES.values():
        print(x, round(os.path.getsize(f"{b.OUT}/{x}") / 1e6, 2), "Mo")
