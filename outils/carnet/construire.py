#!/usr/bin/env python3
"""Fabrique js/carnet.js (module de l'application) à partir de la source autonome
outils/carnet/source.html, puis la version autonome « Carnet de seance.html »
(un seul fichier, hors ligne) à partir de js/carnet.js. Usage : python3 outils/carnet/construire.py"""
import re, pathlib, sys
R = pathlib.Path(__file__).resolve().parents[2]
src = (R / 'outils/carnet/source.html').read_text(encoding='utf-8')
css = re.search(r'<style>(.*?)</style>', src, re.S).group(1)
js = re.search(r"<script>\n'use strict';(.*?)</script>", src, re.S).group(1)

# ---------- CSS : tout est cantonné à .cs ----------
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
css = re.sub(r'@media print\{.*?\n\}', '', css, flags=re.S)
css = css.replace(':root{', '.cs,.cs-mbg,.cs-toast,#printzone{')
css = css.replace('html,body{margin:0;background:var(--bg);color:#221a2b;', 'body.cs{margin:0;background:var(--bg)}\n.cs,.cs-mbg{color:#221a2b;')
css = css.replace('.modal-bg', '.cs-mbg').replace('.modal ', '.cs-mod ').replace('.modal{', '.cs-mod{').replace('.modal h2', '.cs-mod h2').replace('.toast{', '.cs-toast{')
css = css.replace('.cr ', '.cs-cr ').replace('.cr{', '.cs-cr{').replace('#print{display:none}', '')
def prefixe(m):
    sel, corps = m.group(1), m.group(2)
    s = sel.strip()
    if s.startswith('@') or re.fullmatch(r'[\d%]+', s) or s.startswith('to') or s.startswith('from'): return m.group(0)
    parts = []
    for p in s.split(','):
        p = p.strip()
        if p.startswith(('.cs', 'body.cs', '#printzone')): parts.append(p)
        elif p == '*': parts.append('.cs *,.cs-mbg *')
        else: parts.append('.cs ' + p + ',.cs-mbg ' + p if p.startswith(('button', 'input', 'select', 'textarea', '.btn', 'label', '.row', '.chk', '.chip', '.mut', '.small', '.tiny', 'code', '.tag', '.alert', '.empty')) else '.cs ' + p)
    return ','.join(parts) + '{' + corps + '}'
css = re.sub(r'([^{}@]+)\{([^{}]*)\}', prefixe, css)
css += """
.cs-in nav.tabs{position:static;border:0;background:none;justify-content:flex-start;gap:6px;flex-wrap:wrap;margin:0 0 10px;padding:0}
.cs-in nav.tabs button{flex:none;max-width:none;flex-direction:row;gap:6px;border:1px solid var(--l);border-radius:20px;padding:6px 12px;background:#fff;font-size:13.5px}
.cs-in nav.tabs button b{font-size:15px}.cs-in nav.tabs button.on{background:var(--v);color:#fff;border-color:var(--v)}
.cs-in .cs-bar{display:flex;align-items:center;gap:10px;margin:0 0 10px}.cs-in .cs-bar h1{margin:0;font-size:20px;color:var(--v)}.cs-in .cs-bar .back{background:var(--vp);color:var(--v)}
.cs-in.en-seance nav.tabs{display:none}
.cs-in main{padding:0;max-width:none}.cs-in .stab{position:static}.cs-in .saisie{bottom:8px}
"""
css = re.sub(r'\n\s*\n', '\n', css).strip()

# ---------- JS : objets préfixés Cs, encapsulés ----------
NOMS = ['I', 'Seance', 'Prep', 'Notes', 'Votes', 'Suites', 'CR', 'Imp', 'Sauv', 'App', 'Hote', 'Crypt']
EXPOSES = NOMS + ['Inst']
for n in NOMS:
    js = re.sub(r'(?<![\w.$])' + n + r'(?=\.)', 'Cs' + n, js)
    js = js.replace('const ' + n + ' = ', 'const Cs' + n + ' = ')
js = js.replace('({ prep: Prep, notes: Notes, votes: Votes, suites: Suites, cr: CR }[', '({ prep: CsPrep, notes: CsNotes, votes: CsVotes, suites: CsSuites, cr: CsCR }[')
for a, b in [("bg.className = 'modal-bg'", "bg.className = 'cs cs-mbg'"), ('<div class="modal">', '<div class="cs-mod">'), ("'.modal-bg'", "'.cs-mbg'"),
             ("t.className = 'toast'", "t.className = 'cs-toast'"), ('<div class="cr">', '<div class="cs-cr">'),
             ("$('#titre')", "$('#cs-titre')"), ("$('#soustitre')", "$('#cs-sous')"), ("$('#btnBack')", "$('#cs-back')"), ("$('#tabs')", "$('#cs-tabs')"), ("$('#main').innerHTML = ({", "$('#cs-main').innerHTML = ({")]:
    assert a in js, a; js = js.replace(a, b)
for a in ['JSON.stringify(o).replace', "$('#print')"]:
    pass
js = re.sub(r'(?<![\w.])save\(\)', 'csSave()', js).replace('const save = () =>', 'const csSave = () =>')
# remplacements de blocs propres à l'intégration
def rempl(a, b):
    global js
    assert js.count(a) == 1, a[:80]; js = js.replace(a, b)
rempl("const CLE = 'carnet-seance-v1';\nconst CsHote = {", "const CLE = 'carnet-seance-v1';\nconst INTEGRE = typeof App !== 'undefined' && !!App.routes && typeof save === 'function' && typeof D !== 'undefined';\nconst CsHote = INTEGRE ? CsHoteApp() : {")
rempl("let S = CsHote.charger();", "let S = INTEGRE ? null : CsHote.charger();")
rempl("  imprimer() { const s = CsSeance.get(CsSeance.cur); $('#print').innerHTML = CsCR.html(s); const t = document.title; document.title = 'CR ' + CsSeance.titre(s) + ' ' + s.date; window.print(); setTimeout(() => { document.title = t; }, 800); },",
      """  imprimer() {
    const s = CsSeance.get(CsSeance.cur); let z = $('#printzone'); if (!z) { z = document.createElement('div'); z.id = 'printzone'; document.body.appendChild(z); }
    z.innerHTML = CsCR.html(s); document.body.classList.add('printing'); const t = document.title; document.title = 'CR ' + CsSeance.titre(s) + ' ' + s.date;
    const fin = () => { document.body.classList.remove('printing'); z.innerHTML = ''; document.title = t; window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin); setTimeout(() => window.print(), 120);
  },""")
rempl("  rendre() {\n", "  rendre() {\n    if (!$('#cs-main')) return;\n")
rempl("});\nCsApp.rendre();\n", "});\nif (!INTEGRE) CsApp.rendre();\n")
integ = (R / 'outils/carnet/integration.js').read_text(encoding='utf-8')
entete = """/* =====================================================================
   CARNET DE SÉANCE — prise de notes des instances et réunions syndicales
   (CSA-A, F3SCT-A, CAPA, audiences, bureau, conseil, AG, FNEC FP-FO) :
   préparation, notes par orateur, votes par organisation, engagements
   et suites, compte rendu PDF et texte pour La Lettre.
   FICHIER GÉNÉRÉ par outils/carnet/construire.py à partir de
   outils/carnet/source.html et outils/carnet/integration.js : modifier
   ces deux fichiers, pas celui-ci.
   Module de l'application (route #/carnet, D.seances, D.carnet) et
   cœur de la version autonome « Carnet de seance.html ».
   ===================================================================== */
"""
sortie = entete + "(function () {\n'use strict';\nconst CS_CSS = " + repr(css).replace('\\n', '\\n') + ";\n" \
    + "(function () { if (document.getElementById('cs-style')) return; const st = document.createElement('style'); st.id = 'cs-style'; st.textContent = CS_CSS; document.head.appendChild(st); })();\n" \
    + js.replace("\nCsApp.rendre", "\nCsApp.rendre") + "\n" + integ \
    + "\nObject.assign(window, { " + ', '.join('Cs' + n for n in EXPOSES if n not in ('Hote',)) + " });\n})();\n"
(R / 'js/carnet.js').write_text(sortie, encoding='utf-8')

# ---------- version autonome ----------
coquille = """<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#601080">
<title>Carnet de séance</title>
@@TETE@@
<style>#printzone{display:none}@media print{@page{size:A4;margin:16mm 15mm}body.printing>*:not(#printzone){display:none!important}body.printing{background:#fff}body.printing #printzone{display:block}}</style>
</head>
<body class="cs">
<header class="top"><button class="back" id="cs-back" style="display:none" onclick="CsApp.retour()">‹</button><div style="flex:1;min-width:0"><h1 id="cs-titre">Carnet de séance</h1><div class="sub" id="cs-sous">SNETAA-FO · FNEC FP-FO Orléans-Tours</div></div><button class="back" id="cs-inst" style="display:none" onclick="CsInst.installer()" title="Installer le carnet">📲 Installer</button></header>
<main id="cs-main"></main>
<nav class="tabs" id="cs-tabs"></nav>
<script>
""" + sortie.replace('</script', '<\\/script') + "</script>\n</body>\n</html>\n"
import base64
fav = base64.b64encode((R / 'carnet/favicon-64.png').read_bytes()).decode()
(R / 'outils/carnet/Carnet de seance.html').write_text(coquille.replace('@@TETE@@', '<link rel="icon" type="image/png" href="data:image/png;base64,' + fav + '">'), encoding='utf-8')
(R / 'carnet/index.html').write_text(coquille.replace('@@TETE@@', '<meta name="description" content="Carnet de séance : prise de notes des instances et réunions syndicales, hors ligne.">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" type="image/png" href="favicon-64.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Carnet">'), encoding='utf-8')
print('ok', len(sortie))
