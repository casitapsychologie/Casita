# -*- coding: utf-8 -*-
"""Dossier clinique pour psychologues (anamnèse, suivi, bilan final) : python3 build.py -> ./*.pdf (A4)
Page dessinée en 148 x 210 mm puis agrandie en A4, pour garder les réglages du carnet."""
import importlib.util, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("agenda", f"{HERE}/../notes/build_d.py")
D = importlib.util.module_from_spec(_s)
_s.loader.exec_module(D)
from contenu import ANAMNESE, SUIVI, BILAN
from pypdf import PdfWriter
b = D.b
K = 210 / 148
b.OUT = HERE
b.NAMES = {"web": "Casita-Pro_Dossier-clinique_interactif.pdf", "print": "Casita-Pro_Dossier-clinique_a-imprimer.pdf",
           "web_es": "Casita-Pro_Expediente-clinico_interactivo.pdf", "print_es": "Casita-Pro_Expediente-clinico_para-imprimir.pdf"}
b.TITLE = {"fr": "Dossier clinique : anamnèse, suivi, bilan final", "es": "Expediente clínico: anamnesis, seguimiento, balance final"}
b.SUBJECT = {"fr": "Trame d'entretien pour psychologues", "es": "Guía de entrevista para profesionales de la psicología"}
PARTS = [("lie", "Anamnèse|Anamnesis", "Comprendre la personne, sa demande et son histoire.|Comprender a la persona, su demanda y su historia.", 5),
         ("valo", "Suivi|Seguimiento", "Garder le fil, séance après séance.|No perder el hilo, sesión tras sesión.", 2),
         ("ango", "Bilan final|Balance final", "Conclure, transmettre et prévenir la rechute.|Cerrar, transmitir y prevenir la recaída.", 4)]
SESS = 8                                          # fiches de séance (version à remplir)
UI = {"fr": dict(t="Dossier<br><i>clinique</i>", k="pour les psychologues", s="Anamnèse, suivi de cas et bilan final.", code="Dossier", conf="Confidentiel", som="Sommaire", pro="Professionnel(le)", op="Dossier ouvert le", cd="Code du dossier",
                 use="Avant de commencer", tips=["<b>Un guide, pas un interrogatoire.</b> Choisissez les questions utiles, dans l'ordre qui convient. L'anamnèse peut prendre plusieurs séances.",
                      "<b>Utilisez un code</b> plutôt qu'un nom : celui de la couverture se recopie en haut de chaque page.",
                      "<b>Données de santé.</b> Enregistrez ce fichier sur un support chiffré, protégé par un mot de passe. Évitez l'e-mail ordinaire et le cloud personnel.",
                      "<b>N'écrivez que l'utile.</b> La personne peut demander à consulter son dossier. Séparez les faits, ses paroles et vos hypothèses.",
                      "<b>Les notes de 0 à 10</b> servent à dialoguer et à comparer dans le temps. Elles ne remplacent ni une échelle validée, ni votre jugement clinique."],
                 foot="Cette trame ne pose pas de diagnostic. Adaptez-la à votre titre, à votre code de déontologie et à la loi de votre pays, y compris pour la durée de conservation."),
      "es": dict(t="Expediente<br><i>clínico</i>", k="para profesionales de la psicología", s="Anamnesis, seguimiento de caso y balance final.", code="Expediente", conf="Confidencial", som="Índice", pro="Profesional", op="Fecha de apertura", cd="Código del expediente",
                 use="Antes de empezar", tips=["<b>Una guía, no un interrogatorio.</b> Elija las preguntas útiles, en el orden que convenga. La anamnesis puede tomar varias sesiones.",
                      "<b>Use un código</b> en lugar de un nombre: el de la portada se copia en la parte superior de cada página.",
                      "<b>Datos de salud.</b> Guarde este archivo en un soporte cifrado, protegido con contraseña. Evite el correo corriente y la nube personal.",
                      "<b>Escriba solo lo útil.</b> La persona puede pedir acceso a su expediente. Separe los hechos, sus palabras y sus propias hipótesis.",
                      "<b>Las notas de 0 a 10</b> sirven para dialogar y comparar en el tiempo. No reemplazan una escala validada ni su juicio clínico."],
                 foot="Esta guía no establece diagnósticos. Adáptela a su título, a su código deontológico y a la ley de su país, también para el tiempo de conservación.")}


def pages(v):
    web, lg = v.startswith("web"), b.lang(v)
    u, n = UI[lg], [0]
    tr = lambda s: s.split("|")[-1 if lg == "es" else 0]
    plain = lambda s: tr(s).replace('"', "")
    pid = ["x"]

    def fid():
        n[0] += 1
        return f"{pid[0]}_{n[0]}"

    line = lambda tip, size=9: b.field(fid(), tip or "—", "line", size, False)

    def block(x):
        k = x[0]
        if k == "L":
            rows = "".join('<div class="ln">' + "".join(f'<div style="flex:{f}"><span>{tr(t)}</span>{line(plain(t))}</div>' for t, f in row) + "</div>" for row in x[2])
            return f'<div class="card ls">{f"<h3>{tr(x[1])}</h3>" if x[1] else ""}{rows}</div>'
        if k in "TP":
            hint = f'<p class="h">{tr(x[2])}</p>' if x[2] else ""
            inner = b.field(fid(), plain(x[1]), size=9) if k == "T" else (D.A.dots() if web else '<div class="gd2"></div>')
            return f'<div class="card tx {"pl" if k == "P" else ""}" style="flex:{x[3]} 1 0"><h3>{tr(x[1])}</h3>{hint}{inner}</div>'
        if k == "C":
            return f'<div class="ck0"><h3>{tr(x[1])}</h3><div>' + "".join(f'<span class="op">{b.box(fid(), plain(x[1]) + " : " + plain(o) + " (x)")}{tr(o)}</span>' for o in x[2]) + "</div></div>"
        if k == "N":
            return f'<div class="ck0 nt0"><h3>{tr(x[1])}</h3><div>' + "".join(f'<span class="op">{b.field(fid(), plain(o) + " (0-10)", "nbx", 9, False)}{tr(o)}</span>' for o in x[2]) + "</div></div>"
        if k == "R":
            return f'<div class="rw0" style="flex:{x[2]} 1 0">' + "".join(block(y) for y in x[1]) + "</div>"
        if k == "I":
            return f'<p class="info">{tr(x[1])}</p>'
        _, lab, cols, rows, f = x
        lead = [] if isinstance(rows, int) else rows
        short = {"0-3": 9, "N°": 8, "Dose": 18, "Depuis": 18, "Départ": 13, "Fin": 13, "Actuel": 13, "État 0-10": 17, "Risque": 15, "Départ 0-10": 17, "Oui / non": 14, "Âge / année": 19, "Accord": 14, "Date": 19, "Avec qui": 34}
        w = lambda c, i: f'width:{short[c.split("|")[0]]}mm' if c.split("|")[0] in short else (f"width:{44 if len(cols) < 4 else 32}mm" if lead and i == 0 else "")
        h = "".join(f'<th style="{w(c, i)}">{tr(c)}</th>' for i, c in enumerate(cols))
        body = ""
        for r in range(len(lead) or rows):
            name = tr(lead[r]) if lead else str(r + 1)
            cells = [f"<td class='ld'>{name}</td>"] if lead else (["<td class='nn'>%d</td>" % (r + 1)] if cols[0] == "N°" else [])
            cells += [f'<td>{b.field(fid(), (name + ", " + (plain(c) or plain(lab))).replace(chr(34), ""), "cell", 8.5, not web or (c.split("|")[0] not in short))}</td>' for c in cols[len(cells):]]
            body += f"<tr>{''.join(cells)}</tr>"
        return f'<div class="tb" style="flex:{f} 1 0">{f"<h3>{tr(lab)}</h3>" if lab else ""}<table><thead><tr>{h}</tr></thead><tbody>{body}</tbody></table></div>'

    sessions = SESS if web else 1
    seq = [(0, p, None) for p in ANAMNESE] + [(1, SUIVI[0], None)] + [(1, SUIVI[1], i + 1) for i in range(sessions)] + [(1, p, None) for p in SUIVI[2:]] + [(2, p, None) for p in BILAN]
    first, start = 3, {}
    for i, (q, *_) in enumerate(seq):
        start.setdefault(q, first + i)

    def st(k):
        return D.st(k)

    code = lambda: b.field("code", u["cd"], "line", 9, False)
    P = [f'''<section class="pg co" id="p1" {st("lie")}><main><div class="mk">{b.LOGO}Casita · Pro</div><p class="k0">{u["k"]}</p><p class="t0">{u["t"]}</p><p class="cs">{u["s"]}</p>
<div class="prt">{"".join(f'<a href="#p{start[i]}" {st(k)}><div class="md2">{D.ic(ic, 1.7)}</div><b>{tr(t)}</b><span>{tr(s)}</span></a>' for i, (k, t, s, ic) in enumerate(PARTS))}</div>
<div class="card ls cv2"><div class="ln"><div style="flex:1"><span>{u["cd"]}</span>{code()}</div><div style="flex:1"><span>{u["op"]}</span>{line(u["op"])}</div></div><div class="ln"><div style="flex:1"><span>{u["pro"]}</span>{line(u["pro"])}</div></div></div>
<p class="cf">{u["conf"]}</p></main></section>''']
    toc = ""
    for i, (k, t, _, _) in enumerate(PARTS):
        items, seen = "", False
        for j, (q, pg, s) in enumerate(seq):
            if q != i or (s and s > 1):
                continue
            sep = " " if not pg[1] or tr(pg[1]).split()[0] in ("et", "des", "de", "du", "à", "y", "para") else (" : " if lg == "fr" else ": ")
            nm = (tr(pg[0]) + sep + tr(pg[1])).strip()
            if s:
                nm += f" (×{sessions})" if sessions > 1 else (" (à dupliquer)" if lg == "fr" else " (para copiar)")
            items += f'<a href="#p{first + j}"><span>{nm[0].upper() + nm[1:]}</span><i></i><em>{first + j}</em></a>'
        toc += f'<div class="tc" {st(k)}><h2>{tr(t)}</h2>{items}</div>'
    P.append(f'''<section class="pg cl" id="p2" {st("lie")}><div class="hh"><div>{b.LOGO}<b>Casita · Pro</b><em>{u["som"]}</em></div></div><main><div class="tcs"><div>{toc.split('<div class="tc"')[0]}<div class="tc"{toc.split('<div class="tc"')[1]}</div><div>{"".join('<div class="tc"' + z for z in toc.split('<div class="tc"')[2:])}</div></div>
<div class="use"><h1><i>{u["use"]}</i></h1>{"".join(f"<p>{x}</p>" for x in u["tips"])}</div><p class="ft0">{u["foot"]}</p></main></section>''')
    for j, (q, (a, c, intro, blocks), s) in enumerate(seq):
        p, (k, part, _, _) = first + j, PARTS[q]
        pid[0], n[0] = (f"seance{s}" if s else f"p{q + 1}_{[z for z in range(len(seq)) if seq[z][0] == q and (not seq[z][2] or seq[z][2] == 1)].index(j) + 1}"), 0
        ttl = f"<i>{tr(a)}</i> {tr(c) if c else (s if web else '')}"
        tabs = "".join(f'<a href="#p{start[i]}" class="{"on" if i == q else ""}" {st(z[0])}>{tr(z[1])}</a>' for i, z in enumerate(PARTS))
        P.append(f'''<section class="pg cl" id="p{p}" {st(k)}><div class="hh"><div>{b.LOGO}<b>{tr(part)}</b></div><div class="cdx"><span>{u["code"]}</span>{code()}</div></div><h1>{ttl}</h1>{f'<p class="it0">{tr(intro)}</p>' if intro else ""}
<main>{"".join(block(x) for x in blocks)}</main><footer><div class="tabs"><a class="sm" href="#p2">{u["som"]}</a>{tabs}</div><span class="cfd">{u["conf"]}</span><span>{p}</span></footer></section>''')
    h = "".join(P)
    return b.fr(h) if lg == "fr" else h


b.pages = pages
b.CSS += '''
.cl{background:#fff;padding:7mm 9mm 5mm}.cl main{margin-top:2.200mm;gap:1.900mm}.cl .hh{height:5.500mm}.cdx{flex:none}.cdx span{letter-spacing:.12em;font-size:5.600pt}.cdx .fld{width:32mm;flex:none!important;height:5mm!important;min-height:0;border-color:var(--m)!important}
.cl h1{font-size:19pt;margin-top:1.500mm;white-space:nowrap}.cl h1 i{display:inline;font-size:18pt;color:var(--c);margin-right:.5mm}.it0{font:italic 500 8.800pt/1.2 C;color:#5a4a4a;margin-top:1mm}
.cl h3,.ck0 h3{font-size:5.900pt;letter-spacing:.09em;line-height:1.2}.cl .h{font-size:5.900pt;line-height:1.25;margin-top:.3mm}
.cl .card,.cv2{border-radius:1.800mm;border-width:.2mm;padding:1.700mm 2.300mm 1.500mm;min-height:0;min-width:0}.tx .fld{flex:1;min-height:0;margin:.3mm -1.200mm 0}.rw0{display:flex;gap:1.900mm;min-height:0}.rw0>*{flex:1 1 0!important}
.ls{flex:none;gap:.6mm}.ln{display:flex;gap:3.500mm}.ln>div{min-width:0}.ln span{display:block;font-size:5.900pt;line-height:1.15;color:#5a4a4a;margin-top:.7mm}.ln .fld{height:5.200mm;min-height:0;border-bottom-width:.2mm;border-color:var(--m)}
.ck0{background:var(--b);border-radius:1.800mm;padding:1.700mm 2.300mm;flex:none}.ck0>div{display:flex;flex-wrap:wrap;gap:1.100mm 4mm;margin-top:1mm}.op{display:flex;align-items:center;gap:1.200mm;font-size:6.500pt;color:#4a3838}.op .bx{width:4.300mm;height:4mm;border-width:.22mm;border-radius:.8mm}.nbx{width:8mm;height:4.600mm;min-height:0!important;border:.22mm solid var(--c);border-radius:.8mm;background:#fff;flex:none}
.tb{display:flex;flex-direction:column;min-height:0}.tb h3{margin-bottom:.8mm}.tb table{flex:1;width:100%;height:100%;border-collapse:collapse;table-layout:fixed}.tb th{background:var(--b);color:var(--d);font-size:5.700pt;font-weight:700;letter-spacing:.03em;text-align:left;padding:.9mm 1.200mm;height:4.500mm;line-height:1.1}.tb td{border:.2mm solid var(--m);padding:0;font-size:6.500pt;line-height:1.15;color:#4a3838;height:1mm}.tb th:empty{background:none}.ld{padding:.4mm 1.200mm!important}.nn{text-align:center;color:var(--d)!important}.cell{height:100%;min-height:0!important;width:100%}
.info{background:#fff;border:.22mm solid var(--c);border-radius:1.800mm;padding:1.400mm 2.300mm;font-size:6.500pt;line-height:1.35;color:#4a3838}.info b{color:var(--d);margin-right:1mm}
.pl .dt{position:static;flex:1;width:100%;height:auto;min-height:0;margin-top:1mm}.gd2{flex:1}
.cl footer{margin-top:2mm;font-size:6.200pt}.cl footer .tabs a{width:auto;padding:1mm 3mm;font-size:5.600pt;letter-spacing:.08em;border-radius:1.200mm}.cl footer a.sm{background:none;border:.2mm solid var(--m)}.cl footer a.on{background:var(--d);color:#fff}.cfd{letter-spacing:.14em;text-transform:uppercase;font-size:5.200pt;color:#8a7a7a;margin-left:auto;margin-right:4mm}
.co{background:linear-gradient(#fdf7f3,#f1f4f7);text-align:center}.co main{display:block;margin:0;padding:0 14mm}.co .mk{color:var(--d)}.co .mk .lg{color:var(--c)}.k0{font:400 20pt/1 S;color:#c98080;margin-top:14mm}.t0{font:400 47pt/.95 C;color:#33485c;margin-top:2mm}.t0 i{color:#c98080}.co .cs{margin-top:4mm}
.prt{display:flex;gap:3mm;margin-top:13mm}.prt a{flex:1;background:var(--b);border-radius:3.500mm;padding:4.500mm 2.500mm 4mm;color:inherit;display:flex;flex-direction:column;align-items:center}.md2{width:14mm;height:14mm;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}.md2 .ic{width:9mm}.prt b{font:400 15pt/1.1 C;color:#4a3030;margin-top:2.500mm}.prt span{font:italic 500 9pt/1.15 C;color:#5a4a4a;margin-top:1.200mm}
.cv2{margin-top:12mm;text-align:left;padding:3mm 4mm 4mm;gap:2mm}.cv2 .fld{height:6.500mm}.cf{margin-top:7mm;font-size:6.500pt;letter-spacing:.3em;text-transform:uppercase;color:var(--d)}
.tcs{display:flex;gap:7mm;margin-top:3mm}.tcs>div{flex:1}.cl h2{font:400 17pt/1 C;color:var(--d);margin:0 0 1.500mm;padding-bottom:1.300mm;border-bottom:.3mm solid var(--c)}.tc{margin-bottom:5mm}.tc a{display:flex;align-items:baseline;gap:1.500mm;color:#4a3838;font-size:7pt;padding:.85mm 0}.tc i{flex:1;border-bottom:.2mm dotted var(--c)}.tc em{font:500 9.500pt/1 C;font-variant-numeric:lining-nums;color:var(--d)}
.use{background:var(--b);border-radius:3mm;padding:4mm 6mm 5mm}.use h1{margin:0 0 1mm}.use p{font-size:7.300pt;line-height:1.45;color:#4a3838;margin-top:1.700mm}.use b{color:var(--d)}.ft0{font:italic 500 9pt/1.3 C;color:#5a4a4a;text-align:center;padding:1mm 8mm}
.print .co{background:#fff}.print .cell u,.print .nbx u{display:none}.print .tx .fld u{left:1.200mm;right:1.200mm;border-color:transparent}
.cl{position:relative}.cl .fld.line,.cdx .fld{border-color:transparent!important}.cl .tb td{border-color:transparent}.use{padding:6mm 8mm 7mm}.use p{font-size:8.200pt;margin-top:2.400mm}.ft0{font-size:10pt}
'''


# Traits en formes pleines à bouts ronds : même épaisseur partout, quel que soit le zoom (voir notes/hojas.py)
LINES = r"""
  document.querySelectorAll('.cl').forEach(g=>{const G=g.getBoundingClientRect(),seen=new Set();let o='';
   const add=(x,y,l,vert,c)=>{const k=[x,y,l,vert].map(a=>typeof a=='number'?a.toFixed(1):a).join();if(seen.has(k))return;seen.add(k);const t=.24*mm,q=t/2;
    o+=`<path fill="${c}" d="${vert?`M${x-q} ${y}V${y+l}A${q} ${q} 0 0 0 ${x+q} ${y+l}V${y}A${q} ${q} 0 0 0 ${x-q} ${y}Z`:`M${x} ${y-q}H${x+l}A${q} ${q} 0 0 1 ${x+l} ${y+q}H${x}A${q} ${q} 0 0 1 ${x} ${y-q}Z`}"/>`};
   const c=getComputedStyle(g).getPropertyValue('--m');
   g.querySelectorAll('.tb table').forEach(e=>{const T=e.querySelector('tbody').getBoundingClientRect(),x=T.left-G.left,y=T.top-G.top;
    e.querySelectorAll('tbody tr').forEach((w,i)=>{const z=w.getBoundingClientRect();if(!i)add(x,y,T.width,false,c);add(x,z.bottom-G.top,T.width,false,c)});
    e.querySelectorAll('tbody tr:first-child td').forEach((w,i)=>{const z=w.getBoundingClientRect();if(!i)add(x,y,T.height,true,c);add(z.right-G.left,y,T.height,true,c)})});
   g.querySelectorAll('.fld.line').forEach(e=>{const z=e.getBoundingClientRect();add(z.left-G.left,z.bottom-G.top,z.width,false,c)});
   g.querySelectorAll('.tx .fld u').forEach(e=>{const z=e.getBoundingClientRect();add(z.left-G.left,z.top-G.top,z.width,false,c)});
   g.insertAdjacentHTML('beforeend',`<svg style="position:absolute;left:0;top:0;width:${G.width}px;height:${G.height}px" viewBox="0 0 ${G.width} ${G.height}">${o}</svg>`)});
"""
b.JS = b.JS.replace("  return {R,bad}},v);", LINES + "  return {R,bad}},v);")
assert LINES in b.JS


def a4(v):
    w = PdfWriter(clone_from=f"{b.TMP}/{v}.pdf")
    for p in w.pages:
        p.scale_to(210 * 72 / 25.4, 297 * 72 / 25.4)
    w.write(f"{b.TMP}/{v}.pdf")


if __name__ == "__main__":
    m = b.render()
    mm = b.MM
    for v in b.NAMES:
        if v.startswith("web"):
            a4(v)
            b.MM = mm * K                          # positions mesurées en A5, posées en A4
            b.interactive(m[v]["R"], v)
            b.MM = mm
        else:
            b.printable(v)
    for x in b.NAMES.values():
        print(x, round(os.path.getsize(f"{b.OUT}/{x}") / 1e6, 2), "Mo")
