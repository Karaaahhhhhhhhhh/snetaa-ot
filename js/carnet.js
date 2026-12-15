/* =====================================================================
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
(function () {
'use strict';
const CS_CSS = '.cs,.cs-mbg,.cs-toast,#printzone{--v:#601080;--v2:#7a2a9c;--vp:#f3e9f8;--o:#E86800;--op:#fff1e4;--c:#C80030;--cp:#fde8ee;--b:#1d2b4f;--ok:#17804a;--okp:#e5f5ec;--g:#6b6478;--l:#e6dfec;--bg:#faf7fc;--r:12px}.cs *,.cs-mbg *{box-sizing:border-box}body.cs{margin:0;background:var(--bg)}.cs,.cs-mbg{color:#221a2b;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.cs button,.cs-mbg button,.cs input,.cs-mbg input,.cs select,.cs-mbg select,.cs textarea,.cs-mbg textarea{font:inherit;color:inherit}.cs header.top{position:sticky;top:0;z-index:20;background:var(--v);color:#fff;padding:10px 14px calc(10px);display:flex;align-items:center;gap:10px;box-shadow:0 2px 8px #0002}.cs header.top h1{font-size:17px;margin:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cs header.top .sub{font-size:12px;opacity:.85}.cs .back{background:#fff2;border:0;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer}.cs main{max-width:980px;margin:0 auto;padding:12px 12px 90px}.cs nav.tabs{position:fixed;bottom:0;left:0;right:0;z-index:20;background:#fff;border-top:1px solid var(--l);display:flex;justify-content:center;padding-bottom:env(safe-area-inset-bottom)}.cs nav.tabs button{flex:1;max-width:160px;border:0;background:none;padding:8px 2px 7px;font-size:11.5px;color:var(--g);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px}.cs nav.tabs button b{font-size:19px;font-weight:400;line-height:1.1}.cs nav.tabs button.on{color:var(--v);font-weight:600}.cs .card{background:#fff;border:1px solid var(--l);border-radius:var(--r);padding:12px 14px;margin:0 0 12px}.cs .card h2,.cs .card h3{margin:0 0 8px;color:var(--v)}.cs .card h2{font-size:17px}.cs .card h3{font-size:15px}.cs .row,.cs-mbg .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.cs .grow{flex:1;min-width:150px}.cs .btn,.cs-mbg .btn{border:0;border-radius:9px;background:var(--v);color:#fff;padding:8px 13px;cursor:pointer;font-weight:600;white-space:nowrap}.cs .btn.o,.cs-mbg .btn.o{background:var(--o)}.cs .btn.r,.cs-mbg .btn.r{background:var(--c)}.cs .btn.ok,.cs-mbg .btn.ok{background:var(--ok)}.cs .btn.sec,.cs-mbg .btn.sec{background:var(--vp);color:var(--v)}.cs .btn.ghost,.cs-mbg .btn.ghost{background:none;color:var(--v);border:1px solid var(--l)}.cs .btn.sm,.cs-mbg .btn.sm{padding:5px 9px;font-size:13px;font-weight:500}.cs .btn:disabled,.cs-mbg .btn:disabled{opacity:.45;cursor:default}.cs input[type=text],.cs-mbg input[type=text],.cs input[type=search],.cs-mbg input[type=search],.cs input[type=date],.cs-mbg input[type=date],.cs input[type=time],.cs-mbg input[type=time],.cs input[type=email],.cs-mbg input[type=email],.cs input[type=tel],.cs-mbg input[type=tel],.cs input[type=password],.cs-mbg input[type=password],.cs input[type=number],.cs-mbg input[type=number],.cs select,.cs-mbg select,.cs textarea,.cs-mbg textarea{width:100%;border:1px solid #d6cbe0;border-radius:9px;padding:8px 10px;background:#fff}.cs textarea,.cs-mbg textarea{resize:vertical;min-height:70px}.cs label.f,.cs-mbg label.f{display:block;margin:0 0 8px}.cs label.f span,.cs-mbg label.f span{display:block;font-size:12.5px;color:var(--g);margin-bottom:2px}.cs .mut,.cs-mbg .mut{color:var(--g)}.cs .small,.cs-mbg .small{font-size:13px}.cs .tiny,.cs-mbg .tiny{font-size:11.5px}.cs .tag,.cs-mbg .tag{display:inline-block;border-radius:20px;padding:1px 8px;font-size:12px;background:var(--vp);color:var(--v);white-space:nowrap}.cs .tag.o,.cs-mbg .tag.o{background:var(--op);color:#a24800}.cs .tag.r,.cs-mbg .tag.r{background:var(--cp);color:var(--c)}.cs .tag.ok,.cs-mbg .tag.ok{background:var(--okp);color:var(--ok)}.cs .tag.b,.cs-mbg .tag.b{background:#e7ebf4;color:var(--b)}.cs .list .it{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid #f0eaf4}.cs .list .it:first-child{border-top:0}.cs .it .t{font-weight:600}.cs .clic{cursor:pointer}.cs .chips,.cs-mbg .chips{display:flex;gap:6px;flex-wrap:wrap}.cs .chip,.cs-mbg .chip{border:1px solid #d6cbe0;background:#fff;border-radius:20px;padding:5px 11px;cursor:pointer;font-size:13.5px;line-height:1.25;text-align:left}.cs .chip small,.cs-mbg .chip small{display:block;font-size:11px;color:var(--g)}.cs .chip.on,.cs-mbg .chip.on{background:var(--v);border-color:var(--v);color:#fff}.cs .chip.on small,.cs-mbg .chip.on small{color:#f0e0fa}.cs .chip.adm,.cs-mbg .chip.adm{border-color:#b9c3dc}.cs .chip.fo,.cs-mbg .chip.fo{border-color:#e9b98d}.cs .chip.org,.cs-mbg .chip.org{border-style:dashed}.cs .scrollx{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}.cs .scrollx .chip{flex:none}.cs .note{border-left:4px solid var(--l);padding:6px 10px;margin:6px 0;background:#fff;border-radius:0 9px 9px 0}.cs .note.question{border-color:var(--b)}.cs .note.reponse{border-color:#5c7cc4}.cs .note.engagement{border-color:var(--ok)}.cs .note.info{border-color:#aaa}.cs .note.verifier{border-color:var(--c);background:#fff8fa}.cs .note.intervention{border-color:var(--o)}.cs .note.declaration{border-color:var(--v)}.cs .note .h{font-size:12px;color:var(--g)}.cs .note .h b{color:#221a2b}.cs .tbl{width:100%;border-collapse:collapse;font-size:14px}.cs .tbl th,.cs .tbl td{border-bottom:1px solid #efe8f3;padding:6px 5px;text-align:left;vertical-align:top}.cs .tbl th{font-size:12px;color:var(--g);font-weight:600}.cs .alert,.cs-mbg .alert{border-radius:10px;padding:9px 12px;margin:0 0 12px;background:var(--op);color:#7a3a00;font-size:14px}.cs .alert.i,.cs-mbg .alert.i{background:#eef1f8;color:var(--b)}.cs .alert.r,.cs-mbg .alert.r{background:var(--cp);color:#8a0021}.cs .alert.ok,.cs-mbg .alert.ok{background:var(--okp);color:#0e5a33}.cs .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:12px}.cs .tile{background:#fff;border:1px solid var(--l);border-radius:var(--r);padding:10px;cursor:pointer}.cs .tile .n{font-size:22px;font-weight:700;color:var(--v)}.cs .tile .l{font-size:12.5px;color:var(--g)}.cs .seg{display:inline-flex;border:1px solid #d6cbe0;border-radius:9px;overflow:hidden}.cs .seg button{border:0;background:#fff;padding:6px 10px;cursor:pointer;font-size:13px;border-left:1px solid #eee}.cs .seg button:first-child{border-left:0}.cs .seg button.on{background:var(--v);color:#fff}.cs .vote button.on.pour{background:var(--ok)}.cs .vote button.on.contre{background:var(--c)}.cs .vote button.on.abst{background:var(--o)}.cs .vote button.on.nppv{background:var(--g)}.cs .stab{display:flex;gap:4px;overflow-x:auto;margin:-2px 0 12px;position:sticky;top:52px;z-index:15;background:var(--bg);padding:6px 0}.cs .stab button{flex:none;border:1px solid var(--l);background:#fff;border-radius:20px;padding:6px 12px;cursor:pointer;font-size:13.5px}.cs .stab button.on{background:var(--v);color:#fff;border-color:var(--v)}.cs .saisie{position:sticky;bottom:62px;z-index:10;background:#fff;border:2px solid var(--v);border-radius:var(--r);padding:10px;box-shadow:0 4px 18px #60108022;margin-top:10px}.cs .mic.on{background:var(--c);animation:pulse 1.2s infinite}\n@keyframes pulse{50%{opacity:.6}}.cs-mbg{position:fixed;inset:0;background:#0006;z-index:50;display:flex;align-items:flex-end;justify-content:center}.cs-mod{background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:680px;max-height:90vh;overflow:auto;padding:16px}\n@media(min-width:700px){.cs-mbg{align-items:center}.cs-mod{border-radius:16px}}.cs-mod h2{margin:0 0 10px;color:var(--v);font-size:17px}.cs-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:80px;background:#221a2b;color:#fff;padding:9px 16px;border-radius:20px;z-index:60;font-size:14px;max-width:90vw}.cs .nowrap{white-space:nowrap}.cs .chk,.cs-mbg .chk{display:flex;gap:8px;align-items:flex-start;margin:6px 0;cursor:pointer}.cs .chk input,.cs-mbg .chk input{margin-top:3px;flex:none;width:18px;height:18px}\n@media(max-width:480px){.cs .seg button{padding:6px 7px;font-size:12.5px}.cs .vote td:first-child{font-size:13px}}.cs .retard{color:var(--c);font-weight:600}.cs .empty,.cs-mbg .empty{text-align:center;color:var(--g);padding:24px 8px}.cs-cr{font:11pt/1.45 Georgia,"Times New Roman",serif;color:#111}.cs-cr .bandeau{border-bottom:3px solid var(--v);padding-bottom:6px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:flex-end;gap:10px}.cs-cr .bandeau .org{font:700 13pt system-ui,sans-serif;color:var(--v)}.cs-cr .bandeau .doc{font:9pt system-ui,sans-serif;color:var(--c);text-transform:uppercase;letter-spacing:.04em}.cs-cr h1{font:700 16pt system-ui,sans-serif;color:var(--v);margin:6px 0 2px}.cs-cr h2{font:700 12.5pt system-ui,sans-serif;color:var(--v);border-bottom:1px solid #e3d4ec;padding-bottom:2px;margin:16px 0 6px;break-after:avoid}.cs-cr h3{font:700 11pt system-ui,sans-serif;color:#a24800;margin:10px 0 4px;break-after:avoid}.cs-cr p{margin:3px 0 5px}.cs-cr .qui{font-weight:700}.cs-cr .meta{font:9.5pt system-ui,sans-serif;color:#555}.cs-cr table{border-collapse:collapse;width:100%;font:9.5pt system-ui,sans-serif;margin:4px 0 8px;break-inside:avoid}.cs-cr th,.cs-cr td{border:1px solid #d9cde3;padding:3px 6px;text-align:left;vertical-align:top}.cs-cr th{background:#f5eef9}.cs-cr .eng{border-left:3px solid var(--ok);padding-left:8px}.cs-cr .verif{color:var(--c)}.cs-cr .pied{margin-top:18px;font:8.5pt system-ui,sans-serif;color:#777;border-top:1px solid #ddd;padding-top:4px}\n.cs-in nav.tabs{position:static;border:0;background:none;justify-content:flex-start;gap:6px;flex-wrap:wrap;margin:0 0 10px;padding:0}\n.cs-in nav.tabs button{flex:none;max-width:none;flex-direction:row;gap:6px;border:1px solid var(--l);border-radius:20px;padding:6px 12px;background:#fff;font-size:13.5px}\n.cs-in nav.tabs button b{font-size:15px}.cs-in nav.tabs button.on{background:var(--v);color:#fff;border-color:var(--v)}\n.cs-in .cs-bar{display:flex;align-items:center;gap:10px;margin:0 0 10px}.cs-in .cs-bar h1{margin:0;font-size:20px;color:var(--v)}.cs-in .cs-bar .back{background:var(--vp);color:var(--v)}\n.cs-in.en-seance nav.tabs{display:none}\n.cs-in main{padding:0;max-width:none}.cs-in .stab{position:static}.cs-in .saisie{bottom:8px}';
(function () { if (document.getElementById('cs-style')) return; const st = document.createElement('style'); st.id = 'cs-style'; st.textContent = CS_CSS; document.head.appendChild(st); })();

/* =====================================================================
   CARNET DE SÉANCE — prise de notes pour les instances et réunions
   Conçu pour fonctionner seul (fichier autonome, hors ligne) ET pour
   devenir un module de l'application SNETAA-FO Orléans-Tours :
   tout l'accès aux données passe par l'objet Hote (à remplacer à
   l'intégration : D.seances, D.contacts, D.personnes, csSave()).
   ===================================================================== */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const txt = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 300);
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const hm = iso => { const d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const fdate = d => d ? new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
const fcourt = d => d ? d.split('-').reverse().join('/') : '';

/* ---------- Hôte : stockage local (mode autonome) ---------- */
const CLE = 'carnet-seance-v1';
const INTEGRE = typeof App !== 'undefined' && !!App.routes && typeof save === 'function' && typeof D !== 'undefined';
const CsHote = INTEGRE ? CsHoteApp() : {
  mode: 'autonome',
  charger() { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } },
  enregistrer(S) { try { localStorage.setItem(CLE, JSON.stringify(S)); return true; } catch (e) { toast('⚠ Enregistrement impossible sur cet appareil (mémoire pleine ou navigation privée). Fais une sauvegarde.'); return false; } }
};

/* ---------- Référentiels ---------- */
const GROUPES = { admin: ['Administration', 'b'], fo: ['FO (fédération, UD, UL)', 'o'], snetaa: ['SNETAA-FO', ''], syndicat: ['Autres syndicats', 'r'], autre: ['Autres', 'b'] };
const TYPES = [
  ['csa', 'CSA académique', 'instance'], ['csas', 'CSA spécial / départemental', 'instance'], ['f3sct', 'F3SCT académique', 'instance'], ['capa', 'CAPA second degré', 'instance'],
  ['gt', 'Groupe de travail', 'instance'], ['audience', 'Audience (rectorat, DSDEN…)', 'instance'],
  ['bureau', 'Bureau académique SNETAA-FO', 'interne'], ['conseil', 'Conseil syndical académique', 'interne'], ['ag', 'Assemblée générale des adhérents', 'interne'],
  ['fnec', 'Réunion FNEC FP-FO', 'interne'], ['autre', 'Autre réunion', 'interne']
];
const ORGS_DEFAUT = ['FNEC FP-FO', 'FSU', 'UNSA Éducation', 'SGEN-CFDT', 'SNALC', 'CGT Éduc\'action', 'SUD Éducation'];
const NATURES = { info: 'Information', vote: 'Vote', avis: 'Avis', debat: 'Échange', declaration: 'Déclaration' };
const NTYPES = [
  ['intervention', '💬', 'Intervention'], ['question', '❓', 'Question'], ['reponse', '↩️', 'Réponse'], ['engagement', '🤝', 'Engagement'],
  ['declaration', '📜', 'Déclaration'], ['info', 'ℹ️', 'Information'], ['verifier', '⚠️', 'À vérifier']
];
const ROLES = { president: 'Présidence', admin: 'Administration', nous: 'Nos représentants', elu: 'Élu·e / représentant·e', expert: 'Expert', invite: 'Invité·e', participant: 'Participant·e' };
const CHOIX = [['pour', 'Pour'], ['contre', 'Contre'], ['abst', 'Abstention'], ['nppv', 'Ne prend pas part']];

/* ---------- État ---------- */
let S = INTEGRE ? null : CsHote.charger();
function initS() {
  if (!S || typeof S !== 'object') S = {};
  S.v = 1; S.interlocuteurs = Array.isArray(S.interlocuteurs) ? S.interlocuteurs : [];
  S.seances = Array.isArray(S.seances) ? S.seances : [];
  S.orgs = Array.isArray(S.orgs) && S.orgs.length ? S.orgs : ORGS_DEFAUT.slice();
  S.prefs = Object.assign({ entete: 'SNETAA-FO Orléans-Tours', lastBackup: null, lastImport: null }, S.prefs || {});
}
initS();
const csSave = () => CsHote.enregistrer(S);
function toast(m) { const t = document.createElement('div'); t.className = 'cs-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }

/* ---------- Fenêtres ---------- */
function modal(titre, html, boutons) {
  return new Promise(res => {
    const bg = document.createElement('div'); bg.className = 'cs cs-mbg';
    bg.innerHTML = `<div class="cs-mod"><h2>${titre}</h2><div class="mb">${html}</div><div class="row" style="justify-content:flex-end;margin-top:12px">${(boutons || [{ l: 'Fermer' }]).map((b, i) => `<button class="btn ${b.c || (i ? '' : 'ghost')}" data-i="${i}">${b.l}</button>`).join('')}</div></div>`;
    document.body.appendChild(bg);
    const fin = v => { bg.remove(); res(v); };
    bg.addEventListener('click', e => { if (e.target === bg) fin(null); });
    bg.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { const bt = (boutons || [])[+b.dataset.i]; if (bt && bt.f) { const r = await bt.f(bg); if (r === false) return; fin(r === undefined ? true : r); } else fin(bt ? bt.v : null); });
    const f = bg.querySelector('input,textarea,select'); if (f) setTimeout(() => f.focus(), 50);
  });
}
const confirmer = (m, l) => modal('Confirmation', `<p>${m}</p>`, [{ l: 'Annuler', v: false }, { l: l || 'Confirmer', c: 'r', v: true }]);

/* =====================================================================
   INTERLOCUTEURS
   ===================================================================== */
const CsI = {
  get: id => S.interlocuteurs.find(x => x.id === id),
  nom(x) { return x ? [x.prenom, (x.nom || '').toUpperCase()].filter(Boolean).join(' ') : '?'; },
  qual(x) { return x ? [x.fonction, x.org].filter(Boolean).join(' – ') : ''; },
  /* « l'orateur » d'une note : interlocuteur, ou organisation (org:FSU) */
  libelle(ref, opts) {
    if (!ref) return 'Non attribué';
    if (ref.startsWith('org:')) return ref.slice(4);
    const x = CsI.get(ref); if (!x) return 'Personne supprimée';
    if (opts && opts.fonctionSeule && x.groupe === 'admin' && x.fonction) return x.fonction.charAt(0).toUpperCase() + x.fonction.slice(1);
    return CsI.nom(x);
  },
  f: { q: '', g: '' },
  page() {
    const l = S.interlocuteurs.filter(x => (!CsI.f.g || x.groupe === CsI.f.g) && (!CsI.f.q || norm(CsI.nom(x) + ' ' + CsI.qual(x) + ' ' + (x.email || '')).includes(norm(CsI.f.q))))
      .sort((a, b) => (a.nom || '').localeCompare(b.nom || '', 'fr'));
    const n = g => S.interlocuteurs.filter(x => x.groupe === g).length;
    return `${S.interlocuteurs.length ? '' : `<div class="alert i"><b>Aucun interlocuteur pour l'instant.</b> Importe la sauvegarde de l'application SNETAA-FO (annuaire du rectorat et des DSDEN, UD/UL FO, adhérents, membres du national), ou ajoute-les à la main.</div>`}
    <div class="card"><div class="row"><input type="search" class="grow" placeholder="Rechercher un nom, une fonction, un service…" value="${esc(CsI.f.q)}" oninput="CsI.f.q=this.value;CsI.maj()">
      <button class="btn" onclick="CsI.editer()">＋ Ajouter</button><button class="btn sec" onclick="CsImp.ouvrir()">⇪ Importer</button></div>
      <div class="chips" style="margin-top:8px"><button class="chip ${CsI.f.g ? '' : 'on'}" onclick="CsI.f.g='';CsApp.rendre()">Tous (${S.interlocuteurs.length})</button>${Object.keys(GROUPES).map(g => `<button class="chip ${CsI.f.g === g ? 'on' : ''}" onclick="CsI.f.g='${g}';CsApp.rendre()">${GROUPES[g][0]} (${n(g)})</button>`).join('')}</div></div>
    <div class="card list" id="ilist">${CsI.lignes(l)}</div>`;
  },
  lignes(l) {
    if (!l.length) return '<div class="empty">Aucun résultat.</div>';
    return l.slice(0, 300).map(x => `<div class="it clic" onclick="CsI.fiche('${x.id}')"><div class="grow"><div class="t">${esc(CsI.nom(x))} ${x.src && x.src !== 'manuel' ? '<span class="tag b tiny">importé</span>' : ''}</div><div class="small mut">${esc(CsI.qual(x))}</div></div><span class="tag ${GROUPES[x.groupe] ? GROUPES[x.groupe][1] : ''}">${esc((GROUPES[x.groupe] || ['?'])[0])}</span></div>`).join('') + (l.length > 300 ? `<p class="mut small">… ${l.length - 300} de plus : affine la recherche.</p>` : '');
  },
  maj() { const l = S.interlocuteurs.filter(x => (!CsI.f.g || x.groupe === CsI.f.g) && (!CsI.f.q || norm(CsI.nom(x) + ' ' + CsI.qual(x) + ' ' + (x.email || '')).includes(norm(CsI.f.q)))).sort((a, b) => (a.nom || '').localeCompare(b.nom || '', 'fr')); $('#ilist').innerHTML = CsI.lignes(l); },
  async editer(id, rappel) {
    const x = id ? CsI.get(id) : { groupe: 'admin' };
    const r = await modal(id ? 'Modifier l\'interlocuteur' : 'Nouvel interlocuteur', `
      <div class="row"><label class="f grow"><span>Prénom</span><input type="text" id="e_p" value="${esc(x.prenom)}"></label><label class="f grow"><span>Nom</span><input type="text" id="e_n" value="${esc(x.nom)}"></label></div>
      <label class="f"><span>Fonction</span><input type="text" id="e_f" value="${esc(x.fonction)}" placeholder="Secrétaire générale, IEN-ET, DRH…"></label>
      <label class="f"><span>Organisation, service</span><input type="text" id="e_o" value="${esc(x.org)}" placeholder="Rectorat – DRH, DSDEN 18, FSU…" list="dl_o"><datalist id="dl_o">${S.orgs.map(o => `<option value="${esc(o)}">`).join('')}</datalist></label>
      <label class="f"><span>Groupe</span><select id="e_g">${Object.keys(GROUPES).map(g => `<option value="${g}" ${x.groupe === g ? 'selected' : ''}>${GROUPES[g][0]}</option>`).join('')}</select></label>
      <div class="row"><label class="f grow"><span>Courriel</span><input type="email" id="e_m" value="${esc(x.email)}"></label><label class="f grow"><span>Téléphone</span><input type="tel" id="e_t" value="${esc(x.tel)}"></label></div>
      <label class="f"><span>Remarque</span><input type="text" id="e_r" value="${esc(x.note)}"></label>
      ${x.src && x.src !== 'manuel' ? '<p class="tiny mut">Fiche importée : une modification faite ici sera conservée lors des prochains imports.</p>' : ''}`,
      [{ l: 'Annuler' }, { l: 'Enregistrer', f: m => {
        const g = s => m.querySelector(s).value.trim();
        if (!g('#e_n') && !g('#e_f')) { toast('Indique au moins un nom ou une fonction'); return false; }
        const o = id ? x : { id: uid(), src: 'manuel' };
        Object.assign(o, { prenom: g('#e_p'), nom: g('#e_n'), fonction: g('#e_f'), org: g('#e_o'), groupe: g('#e_g'), email: g('#e_m'), tel: g('#e_t'), note: g('#e_r') });
        if (id) o.modifLocale = true; else S.interlocuteurs.push(o);
        csSave(); return o.id;
      } }]);
    if (r && rappel) rappel(r); else if (r) CsApp.rendre();
    return r;
  },
  async fiche(id) {
    const x = CsI.get(id); if (!x) return;
    const hist = [];
    S.seances.forEach(s => (s.notes || []).filter(n => n.qui === id).forEach(n => hist.push({ s, n })));
    const eng = []; S.seances.forEach(s => (s.suites || []).filter(u => u.qui === id).forEach(u => eng.push({ s, u })));
    hist.sort((a, b) => b.n.t.localeCompare(a.n.t));
    const r = await modal(esc(CsI.nom(x)), `<p class="mut" style="margin-top:-6px">${esc(CsI.qual(x))}</p>
      ${x.email ? `<p class="small">✉ <a href="mailto:${esc(x.email)}">${esc(x.email)}</a></p>` : ''}${x.tel ? `<p class="small nowrap">☎ <a href="tel:${esc(x.tel.replace(/\s/g, ''))}">${esc(x.tel)}</a></p>` : ''}${x.note ? `<p class="small">${esc(x.note)}</p>` : ''}
      <h3 style="color:var(--v);font-size:14.5px">Engagements et suites (${eng.length})</h3>${eng.length ? eng.map(({ s, u }) => `<div class="note engagement"><div class="h">${fcourt(s.date)} · ${esc(CsSeance.titre(s))} ${u.fait ? '<span class="tag ok">fait</span>' : '<span class="tag o">en attente</span>'}</div>${esc(u.texte)}</div>`).join('') : '<p class="mut small">Aucun.</p>'}
      <h3 style="color:var(--v);font-size:14.5px">Ses prises de parole (${hist.length})</h3>${hist.length ? hist.slice(0, 40).map(({ s, n }) => `<div class="note ${n.type}"><div class="h">${fcourt(s.date)} · ${esc(CsSeance.titre(s))}</div>${esc(n.texte)}</div>`).join('') : '<p class="mut small">Aucune.</p>'}`,
      [{ l: 'Fermer' }, { l: '🗑 Supprimer', c: 'r', v: 'del' }, { l: '✏ Modifier', v: 'edit' }]);
    if (r === 'edit') CsI.editer(id);
    if (r === 'del') {
      const usage = hist.length + eng.length + S.seances.filter(s => (s.participants || []).some(p => p.id === id)).length;
      if (await confirmer(`Supprimer ${esc(CsI.nom(x))} ?` + (usage ? ` Ses notes resteront, marquées « Personne supprimée ».` : ''), 'Supprimer')) { S.interlocuteurs = S.interlocuteurs.filter(y => y.id !== id); csSave(); CsApp.rendre(); }
    }
  }
};

/* =====================================================================
   IMPORT DEPUIS L'APPLICATION SNETAA-FO (sauvegarde chiffrée ou non)
   ===================================================================== */
const CsCrypt = {
  unb64(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
  b64(buf) { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); },
  async cle(pass, salt, it) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async dechiffrer(o, pass) {
    const it = Math.min(Math.max(+o.it || 150000, 100000), 5000000);
    const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: CsCrypt.unb64(o.iv) }, await CsCrypt.cle(pass, CsCrypt.unb64(o.salt), it), CsCrypt.unb64(o.data));
    return JSON.parse(new TextDecoder().decode(d));
  },
  async chiffrer(obj, pass, marque) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await CsCrypt.cle(pass, salt, 600000), new TextEncoder().encode(JSON.stringify(obj)));
    return JSON.stringify(Object.assign({ it: 600000, salt: CsCrypt.b64(salt), iv: CsCrypt.b64(iv), data: CsCrypt.b64(d) }, marque));
  }
};
const CsImp = {
  ouvrir() {
    modal('Importer des interlocuteurs', `
      <p><b>Depuis l'application SNETAA-FO</b> : choisis une sauvegarde (fichier .json, chiffré ou non). Le mot de passe sert seulement à l'ouvrir sur cet appareil ; seuls les noms, fonctions et coordonnées professionnelles sont repris.</p>
      <p><button class="btn" onclick="$('#f_snetaa').click()">📂 Choisir la sauvegarde SNETAA-FO</button><input type="file" id="f_snetaa" accept=".json,.txt,application/json" hidden onchange="CsImp.fichier(this.files[0]);this.value=''"></p>
      <hr style="border:0;border-top:1px solid var(--l)">
      <p><b>Depuis un tableau</b> (CSV, séparateur « ; » ou « , ») avec en-têtes : <code>prenom;nom;fonction;organisation;groupe;email;telephone</code>. Groupe : admin, fo, snetaa, syndicat ou autre.</p>
      <p><button class="btn sec" onclick="$('#f_csv').click()">📄 Choisir un fichier CSV</button><input type="file" id="f_csv" accept=".csv,.txt,text/csv" hidden onchange="CsImp.csv(this.files[0]);this.value=''"></p>
      ${S.prefs.lastImport ? `<p class="tiny mut">Dernier import : ${new Date(S.prefs.lastImport).toLocaleString('fr-FR')}</p>` : ''}`);
  },
  async fichier(f) {
    if (!f) return;
    document.querySelectorAll('.cs-mbg').forEach(b => b.remove());
    let o; try { o = JSON.parse(await f.text()); } catch (e) { return toast('Fichier illisible (JSON attendu).'); }
    if (o && o.snetaaEnc) {
      const pass = await modal('Sauvegarde chiffrée', `<label class="f"><span>Mot de passe de la sauvegarde</span><input type="password" id="pw" autocomplete="off"></label><p class="tiny mut">Le déchiffrement prend quelques secondes.</p>`,
        [{ l: 'Annuler' }, { l: 'Ouvrir', f: m => m.querySelector('#pw').value || false }]);
      if (!pass) return;
      toast('Déchiffrement…');
      try { o = await CsCrypt.dechiffrer(o, pass); } catch (e) { return toast('Mot de passe incorrect.'); }
    }
    if (o && o.carnetEnc) return toast('Ceci est une sauvegarde du carnet : utilise l\'onglet Sauvegarde.');
    if (!o || (!o.contacts && !Array.isArray(o.personnes))) return toast('Ce fichier n\'est pas une sauvegarde de l\'application SNETAA-FO.');
    CsImp.choisir(CsImp.extraire(o));
  },
  /* Ne garde que le strict nécessaire : rien sur l'adhésion, la santé, la date de naissance… */
  extraire(D) {
    const L = { annuaire: [], fo: [], militants: [], adherents: [], externes: [] };
    const lignes = (D.contacts && Array.isArray(D.contacts.lignes)) ? D.contacts.lignes : [];
    lignes.forEach(c => {
      if (!c || (!c.nom && !c.fonction)) return;
      const fo = /^(FO|FNEC)/i.test(c.cat || '');
      (fo ? L.fo : L.annuaire).push({ src: 'annuaire', srcId: txt(c.id, 40), prenom: txt(c.prenom, 60), nom: txt(c.nom, 80), fonction: txt(c.fonction, 120),
        org: txt([c.entite, c.service].filter(Boolean).join(' – '), 160), groupe: fo ? 'fo' : 'admin', email: txt(c.email || '', 120), tel: txt(c.tel || c.std || '', 30), cat: txt(c.cat, 40) });
    });
    const libM = { S1: 'Délégué·e d\'établissement', S1A: 'Délégué·e suppléant·e', S2: 'Secrétaire départemental·e', S2A: 'Secrétaire départemental·e adjoint·e', S3: 'Secrétaire académique', S3A: 'Secrétaire académique adjoint·e', TRES: 'Trésorier·e académique', TRESA: 'Trésorier·e adjoint·e', SEC: 'Secrétariat académique', BUR: 'Bureau académique', CSA: 'Conseil syndical académique', REP: 'Représentant·e désigné·e' };
    const auj = today();
    (Array.isArray(D.personnes) ? D.personnes : []).forEach(p => {
      if (!p || p.archive || !p.nom) return;
      const mand = (p.mandats || []).filter(m => m && (!m.fin || m.fin >= auj)).map(m => (libM[m.type] || m.type) + (m.dep ? ' ' + m.dep : ''));
      const aff = (p.affectations || []).find(a => a && a.principal) || (p.affectations || [])[0];
      const base = { srcId: txt(p.id, 40), prenom: txt(p.prenom, 60), nom: txt(p.nom, 80), email: txt(p.email || p.emailPro || '', 120), tel: txt(p.telPortable || '', 30) };
      if (p.categorie === 'externe') L.externes.push(Object.assign(base, { src: 'externe', fonction: txt(p.fonctionExterieure || 'Membre extérieur', 120), org: txt(p.organisation || 'SNETAA national', 120), groupe: 'snetaa' }));
      else if (p.categorie === 'adherent') (mand.length ? L.militants : L.adherents).push(Object.assign(base, { src: 'adherent', fonction: txt(mand.join(', ') || 'Adhérent·e', 160), org: txt('SNETAA-FO' + (aff && aff.nom ? ' – ' + aff.nom : ''), 160), groupe: 'snetaa' }));
    });
    return L;
  },
  async choisir(L) {
    const opts = [['annuaire', 'Annuaire institutionnel (rectorat, DSDEN, inspection, chefs d\'établissement)', true], ['fo', 'UD, UL FO et syndicats de la FNEC FP-FO', true], ['externes', 'Membres extérieurs (SNETAA national…)', true], ['militants', 'Militants ayant un mandat (S1, S2, S3, bureau, conseil…)', true], ['adherents', 'Tous les autres adhérents', false]];
    const r = await modal('Que veux-tu reprendre ?', opts.map(([k, l, d]) => `<label class="chk"><input type="checkbox" id="c_${k}" ${d && L[k].length ? 'checked' : ''} ${L[k].length ? '' : 'disabled'}><span>${l} <b>(${L[k].length})</b></span></label>`).join('') +
      `<p class="tiny mut">Un nouvel import met à jour les fiches déjà reprises (sauf celles que tu as modifiées ici) et ajoute les nouvelles. Rien n'est envoyé en ligne.</p>`,
      [{ l: 'Annuler' }, { l: 'Importer', f: m => opts.filter(([k]) => m.querySelector('#c_' + k).checked).map(([k]) => k) }]);
    if (!r || !r.length) return;
    let n = 0, u = 0;
    r.forEach(k => L[k].forEach(c => {
      const ex = S.interlocuteurs.find(x => x.src === c.src && x.srcId === c.srcId && c.srcId);
      if (ex) { if (!ex.modifLocale) { Object.assign(ex, c); u++; } }
      else { S.interlocuteurs.push(Object.assign({ id: uid() }, c)); n++; }
    }));
    S.prefs.lastImport = new Date().toISOString(); csSave();
    document.querySelectorAll('.cs-mbg').forEach(b => b.remove());
    toast(`${n} interlocuteur(s) ajouté(s), ${u} mis à jour`); CsApp.aller('inter');
  },
  async csv(f) {
    if (!f) return;
    document.querySelectorAll('.cs-mbg').forEach(b => b.remove());
    const t = (await f.text()).replace(/^﻿/, ''); const ls = t.split(/\r?\n/).filter(x => x.trim());
    if (ls.length < 2) return toast('Fichier vide.');
    const sep = (ls[0].match(/;/g) || []).length >= (ls[0].match(/,/g) || []).length ? ';' : ',';
    const coupe = l => { const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o.map(x => x.trim()); };
    const h = coupe(ls[0]).map(norm), col = (...k) => h.findIndex(x => k.some(y => x.startsWith(y)));
    const ci = { p: col('prenom'), n: col('nom'), f: col('fonction'), o: col('organisation', 'service', 'entite'), g: col('groupe'), m: col('email', 'courriel', 'mail'), t: col('tel') };
    if (ci.n < 0) return toast('Colonne « nom » introuvable.');
    let n = 0;
    ls.slice(1).forEach(l => { const v = coupe(l), g = i => i >= 0 ? txt(v[i], 160) : ''; if (!g(ci.n) && !g(ci.f)) return;
      const gr = norm(g(ci.g)); S.interlocuteurs.push({ id: uid(), src: 'manuel', prenom: g(ci.p), nom: g(ci.n), fonction: g(ci.f), org: g(ci.o), groupe: GROUPES[gr] ? gr : 'admin', email: g(ci.m), tel: g(ci.t) }); n++; });
    csSave(); document.querySelectorAll('.cs-mbg').forEach(b => b.remove()); toast(n + ' interlocuteur(s) ajouté(s)'); CsApp.aller('inter');
  }
};

/* =====================================================================
   SÉANCES
   ===================================================================== */
const CsSeance = {
  cur: null, vue: 'prep', point: null, qui: null, ntype: 'intervention',
  get: id => S.seances.find(s => s.id === id),
  type: k => TYPES.find(t => t[0] === k) || TYPES[TYPES.length - 1],
  titre(s) { return s.titre || CsSeance.type(s.type)[1]; },
  estInstance: s => CsSeance.type(s.type)[2] === 'instance',
  liste() {
    const a = S.seances.filter(s => s.date >= today()).sort((x, y) => (x.date + x.debut).localeCompare(y.date + y.debut));
    const p = S.seances.filter(s => s.date < today()).sort((x, y) => (y.date + y.debut).localeCompare(x.date + x.debut));
    const ouv = CsSuites.toutes().filter(x => !x.u.fait), ret = ouv.filter(x => x.u.echeance && x.u.echeance < today());
    const ligne = s => `<div class="it clic" onclick="CsSeance.ouvrir('${s.id}')"><div style="text-align:center;min-width:46px"><div style="font-size:20px;font-weight:700;color:var(--v)">${s.date ? +s.date.slice(8) : '?'}</div><div class="tiny mut">${s.date ? new Date(s.date + 'T12:00').toLocaleDateString('fr-FR', { month: 'short' }) : ''}</div></div>
      <div class="grow"><div class="t">${esc(CsSeance.titre(s))}</div><div class="small mut">${esc([s.debut, s.lieu].filter(Boolean).join(' · '))}</div>
      <div class="tiny" style="margin-top:3px">${(s.points || []).length} point(s) · ${(s.notes || []).length} note(s) ${(s.suites || []).filter(u => !u.fait).length ? `· <span class="tag o">${(s.suites || []).filter(u => !u.fait).length} suite(s)</span>` : ''} ${s.statut === 'close' ? '<span class="tag ok">close</span>' : ''}</div></div></div>`;
    return `<div class="tiles"><div class="tile" onclick="CsSeance.nouvelle()"><div class="n">＋</div><div class="l">Nouvelle séance</div></div>
      <div class="tile" onclick="CsApp.aller('suites')"><div class="n" style="color:${ret.length ? 'var(--c)' : 'var(--v)'}">${ouv.length}</div><div class="l">suites à donner${ret.length ? ` · <b class="retard">${ret.length} en retard</b>` : ''}</div></div>
      <div class="tile" onclick="CsApp.aller('inter')"><div class="n">${S.interlocuteurs.length}</div><div class="l">interlocuteurs</div></div></div>
      ${CsSauv.alerte()}
      <div class="card"><h2>À venir et aujourd'hui</h2><div class="list">${a.length ? a.map(ligne).join('') : '<div class="empty">Aucune séance prévue.</div>'}</div></div>
      <div class="card"><h2>Passées</h2><div class="list">${p.length ? p.map(ligne).join('') : '<div class="empty">—</div>'}</div></div>`;
  },
  async nouvelle() {
    const r = await modal('Nouvelle séance', `
      <label class="f"><span>Instance ou réunion</span><select id="n_t">${['instance', 'interne'].map(g => `<optgroup label="${g === 'instance' ? 'Instances et audiences' : 'Réunions syndicales'}">${TYPES.filter(t => t[2] === g).map(t => `<option value="${t[0]}">${t[1]}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label class="f"><span>Intitulé (facultatif)</span><input type="text" id="n_ti" placeholder="ex. CSA-A – carte des formations"></label>
      <div class="row"><label class="f grow"><span>Date</span><input type="date" id="n_d" value="${today()}"></label><label class="f" style="width:120px"><span>Début</span><input type="time" id="n_h" value="09:30"></label></div>
      <label class="f"><span>Lieu</span><input type="text" id="n_l" placeholder="Rectorat, salle…, visio" list="dl_l"><datalist id="dl_l">${[...new Set(S.seances.map(s => s.lieu).filter(Boolean))].map(l => `<option value="${esc(l)}">`).join('')}</datalist></label>
      <label class="chk"><input type="checkbox" id="n_r" checked> <span>Reprendre les participants de la dernière séance du même type</span></label>`,
      [{ l: 'Annuler' }, { l: 'Créer', f: m => { const g = s => m.querySelector(s); return { type: g('#n_t').value, titre: g('#n_ti').value.trim(), date: g('#n_d').value || today(), debut: g('#n_h').value, lieu: g('#n_l').value.trim(), rep: g('#n_r').checked }; } }]);
    if (!r) return;
    const s = { id: uid(), type: r.type, titre: r.titre, date: r.date, debut: r.debut, fin: '', lieu: r.lieu, statut: 'prep', participants: [], points: [], notes: [], suites: [], orgs: CsSeance.estInstance({ type: r.type }) ? S.orgs.slice() : [], creee: new Date().toISOString() };
    if (r.rep) { const prec = S.seances.filter(x => x.type === r.type).sort((a, b) => b.date.localeCompare(a.date))[0]; if (prec) { s.participants = prec.participants.filter(p => CsI.get(p.id)).map(p => Object.assign({}, p)); s.orgs = (prec.orgs || s.orgs).slice(); } }
    S.seances.push(s); csSave(); CsSeance.ouvrir(s.id, 'prep');
  },
  ouvrir(id, vue) { CsSeance.cur = id; CsSeance.vue = vue || (CsSeance.get(id).statut === 'prep' && !(CsSeance.get(id).notes || []).length ? 'prep' : 'notes'); CsSeance.point = null; CsSeance.qui = null; CsApp.aller('seance'); },
  page() {
    const s = CsSeance.get(CsSeance.cur); if (!s) return CsApp.aller('accueil');
    const vues = [['prep', '📋 Préparer'], ['notes', '✍ Notes'], ['votes', '🗳 Votes'], ['suites', '🤝 Suites'], ['cr', '📄 Compte rendu']];
    return `<div class="stab">${vues.map(([k, l]) => `<button class="${CsSeance.vue === k ? 'on' : ''}" onclick="CsSeance.vue='${k}';CsApp.rendre()">${l}</button>`).join('')}</div>` + ({ prep: CsPrep, notes: CsNotes, votes: CsVotes, suites: CsSuites, cr: CsCR }[CsSeance.vue]).page(s);
  }
};

/* ---------- Préparation : infos, participants, ordre du jour ---------- */
const CsPrep = {
  q: '',
  page(s) {
    const parts = s.participants.map(p => ({ p, x: CsI.get(p.id) })).filter(o => o.x);
    const ordre = ['president', 'admin', 'nous', 'elu', 'expert', 'invite', 'participant'];
    parts.sort((a, b) => ordre.indexOf(a.p.role) - ordre.indexOf(b.p.role) || (a.x.nom || '').localeCompare(b.x.nom || ''));
    return `<div class="card"><h2>Séance</h2>
      <label class="f"><span>Intitulé</span><input type="text" value="${esc(s.titre)}" placeholder="${esc(CsSeance.type(s.type)[1])}" onchange="CsPrep.set('titre',this.value)"></label>
      <div class="row"><label class="f grow"><span>Type</span><select onchange="CsPrep.set('type',this.value)">${TYPES.map(t => `<option value="${t[0]}" ${s.type === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select></label>
      <label class="f" style="width:150px"><span>Date</span><input type="date" value="${s.date}" onchange="CsPrep.set('date',this.value)"></label></div>
      <div class="row"><label class="f" style="width:110px"><span>Début</span><input type="time" value="${s.debut || ''}" onchange="CsPrep.set('debut',this.value)"></label><label class="f" style="width:110px"><span>Fin</span><input type="time" value="${s.fin || ''}" onchange="CsPrep.set('fin',this.value)"></label>
      <label class="f grow"><span>Lieu</span><input type="text" value="${esc(s.lieu)}" onchange="CsPrep.set('lieu',this.value)"></label></div>
      <div class="row"><button class="btn ok" onclick="CsSeance.vue='notes';CsPrep.set('statut','encours')">▶ Démarrer la prise de notes</button>${s.statut !== 'close' ? `<button class="btn ghost sm" onclick="CsPrep.set('statut','close')">Clore la séance</button>` : `<button class="btn ghost sm" onclick="CsPrep.set('statut','encours')">Rouvrir</button>`}<button class="btn ghost sm" onclick="CsPrep.dupliquer()">⧉ Dupliquer</button><button class="btn ghost sm" style="color:var(--c)" onclick="CsPrep.supprimer()">🗑</button></div></div>

      <div class="card"><h2>Ordre du jour (${s.points.length})</h2>
      <div class="list">${s.points.map((p, i) => `<div class="it"><b style="color:var(--v);min-width:20px">${i + 1}.</b><div class="grow"><input type="text" value="${esc(p.titre)}" onchange="CsPrep.pt('${p.id}','titre',this.value)">
        <div class="row" style="margin-top:4px"><select style="width:auto" onchange="CsPrep.pt('${p.id}','nature',this.value)">${Object.entries(NATURES).map(([k, l]) => `<option value="${k}" ${p.nature === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="btn ghost sm" ${i ? '' : 'disabled'} onclick="CsPrep.bouge(${i},-1)">↑</button><button class="btn ghost sm" ${i < s.points.length - 1 ? '' : 'disabled'} onclick="CsPrep.bouge(${i},1)">↓</button><button class="btn ghost sm" style="color:var(--c)" onclick="CsPrep.suppPt('${p.id}')">✕</button></div>
        <textarea placeholder="Notes de préparation, position à défendre, éléments du dossier…" style="margin-top:4px;min-height:44px" onchange="CsPrep.pt('${p.id}','prepa',this.value)">${esc(p.prepa || '')}</textarea></div></div>`).join('')}</div>
      <label class="f" style="margin-top:8px"><span>Ajouter des points (un par ligne, ou colle l'ordre du jour reçu)</span><textarea id="p_new" placeholder="Approbation du PV de la séance précédente&#10;Carte des formations professionnelles&#10;Questions diverses"></textarea></label>
      <button class="btn sec" onclick="CsPrep.ajoutPts()">＋ Ajouter</button></div>

      <div class="card"><h2>Déclaration liminaire</h2><textarea placeholder="Colle ici la déclaration lue en début de séance : elle sera reprise dans le compte rendu." onchange="CsPrep.set('liminaire',this.value)" style="min-height:90px">${esc(s.liminaire || '')}</textarea></div>

      <div class="card"><h2>Participants (${parts.length})</h2>
      <div class="list">${parts.map(({ p, x }) => `<div class="it"><div class="grow"><div class="t">${esc(CsI.nom(x))}</div><div class="small mut">${esc(CsI.qual(x))}</div></div>
        <select style="width:auto;max-width:46%" onchange="CsPrep.role('${x.id}',this.value)">${Object.entries(ROLES).map(([k, l]) => `<option value="${k}" ${p.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn ghost sm" onclick="CsPrep.retirer('${x.id}')">✕</button></div>`).join('') || '<div class="empty">Aucun participant.</div>'}</div>
      <div class="row" style="margin-top:8px"><input type="search" class="grow" id="p_q" placeholder="Ajouter : tape un nom, une fonction…" value="${esc(CsPrep.q)}" oninput="CsPrep.q=this.value;CsPrep.cherche()"><button class="btn sec sm" onclick="CsI.editer(null,id=>{CsPrep.ajout(id)})">＋ Nouveau</button></div>
      <div id="p_res" class="chips" style="margin-top:8px"></div></div>

      ${CsSeance.estInstance(s) || (s.orgs || []).length ? `<div class="card"><h2>Organisations syndicales présentes</h2><p class="small mut" style="margin-top:-4px">Pour les votes par organisation et pour attribuer une intervention à une organisation sans connaître le nom de l'orateur.</p>
      <div class="chips">${S.orgs.map((o, i) => `<button class="chip ${(s.orgs || []).includes(o) ? 'on' : ''}" onclick="CsPrep.org(${i})">${esc(o)}</button>`).join('')}<button class="chip" onclick="CsPrep.nouvOrg()">＋ autre</button></div></div>` : `<p><button class="btn ghost sm" onclick="CsPrep.set('orgs',S.orgs.slice())">Activer les votes par organisation</button></p>`}`;
  },
  s: () => CsSeance.get(CsSeance.cur),
  set(k, v) { CsPrep.s()[k] = typeof v === 'string' ? v.trim() : v; csSave(); CsApp.rendre(); },
  pt(id, k, v) { const p = CsPrep.s().points.find(x => x.id === id); if (p) { p[k] = v; csSave(); } },
  ajoutPts() { const s = CsPrep.s(); $('#p_new').value.split(/\r?\n/).map(l => l.replace(/^\s*([0-9]+[.)°-]|[-•*–])\s*/, '').trim()).filter(Boolean).forEach(t => s.points.push({ id: uid(), titre: t, nature: /vote|avis/i.test(t) ? 'vote' : /approbation|pv|procès/i.test(t) ? 'vote' : 'info', votes: {} })); csSave(); CsApp.rendre(); },
  bouge(i, d) { const p = CsPrep.s().points; [p[i], p[i + d]] = [p[i + d], p[i]]; csSave(); CsApp.rendre(); },
  async suppPt(id) { const s = CsPrep.s(), n = s.notes.filter(x => x.point === id).length; if (n && !await confirmer(`Ce point a ${n} note(s) : elles passeront en « hors ordre du jour ».`, 'Supprimer le point')) return; s.notes.forEach(x => { if (x.point === id) x.point = null; }); s.points = s.points.filter(x => x.id !== id); csSave(); CsApp.rendre(); },
  cherche() {
    const s = CsPrep.s(), q = norm(CsPrep.q), deja = new Set(s.participants.map(p => p.id));
    const l = q.length < 2 ? [] : S.interlocuteurs.filter(x => !deja.has(x.id) && norm(CsI.nom(x) + ' ' + CsI.qual(x)).includes(q)).slice(0, 12);
    $('#p_res').innerHTML = l.map(x => `<button class="chip ${x.groupe === 'admin' ? 'adm' : x.groupe === 'fo' || x.groupe === 'snetaa' ? 'fo' : ''}" onclick="CsPrep.ajout('${x.id}')">${esc(CsI.nom(x))}<small>${esc(CsI.qual(x).slice(0, 60))}</small></button>`).join('') || (q.length >= 2 ? '<span class="small mut">Personne : utilise « ＋ Nouveau ».</span>' : '');
  },
  ajout(id) { const s = CsPrep.s(), x = CsI.get(id); if (!x || s.participants.some(p => p.id === id)) return; s.participants.push({ id, role: x.groupe === 'admin' ? 'admin' : x.groupe === 'snetaa' || x.groupe === 'fo' ? 'nous' : 'elu' }); CsPrep.q = ''; csSave(); CsApp.rendre(); setTimeout(() => { const f = $('#p_q'); if (f) f.focus(); }, 30); },
  role(id, r) { const p = CsPrep.s().participants.find(x => x.id === id); if (p) { p.role = r; csSave(); } },
  retirer(id) { const s = CsPrep.s(); s.participants = s.participants.filter(p => p.id !== id); csSave(); CsApp.rendre(); },
  org(i) { const s = CsPrep.s(), o = typeof i === 'number' ? S.orgs[i] : i; if (!o) return; s.orgs = s.orgs || []; s.orgs = s.orgs.includes(o) ? s.orgs.filter(x => x !== o) : [...s.orgs, o]; csSave(); CsApp.rendre(); },
  async nouvOrg() { const o = await modal('Nouvelle organisation', '<label class="f"><span>Nom</span><input type="text" id="o_n"></label>', [{ l: 'Annuler' }, { l: 'Ajouter', f: m => m.querySelector('#o_n').value.trim() || false }]); if (o) { if (!S.orgs.includes(o)) S.orgs.push(o); CsPrep.org(o); } },
  dupliquer() { const s = CsPrep.s(), c = JSON.parse(JSON.stringify(s)); Object.assign(c, { id: uid(), date: today(), statut: 'prep', notes: [], suites: [], liminaire: '', creee: new Date().toISOString() }); c.points.forEach(p => { p.id = uid(); p.votes = {}; p.resultat = ''; }); S.seances.push(c); csSave(); CsSeance.ouvrir(c.id, 'prep'); toast('Séance dupliquée (participants et ordre du jour repris)'); },
  async supprimer() { if (await confirmer('Supprimer définitivement cette séance, ses notes et ses suites ?', 'Supprimer')) { S.seances = S.seances.filter(x => x.id !== CsSeance.cur); csSave(); CsApp.aller('accueil'); } }
};

/* ---------- Prise de notes en séance ---------- */
const CsNotes = {
  reco: null, ecoute: false, edit: null,
  orateurs(s) {
    const ordre = ['president', 'admin', 'expert', 'nous', 'elu', 'invite', 'participant'];
    return s.participants.map(p => ({ p, x: CsI.get(p.id) })).filter(o => o.x).sort((a, b) => ordre.indexOf(a.p.role) - ordre.indexOf(b.p.role));
  },
  page(s) {
    if (CsSeance.point && !s.points.some(p => p.id === CsSeance.point)) CsSeance.point = null;
    const pt = CsSeance.point, notes = s.notes.filter(n => (n.point || null) === pt).sort((a, b) => b.t.localeCompare(a.t));
    const ors = CsNotes.orateurs(s);
    const cls = x => x.groupe === 'admin' ? 'adm' : (x.groupe === 'snetaa' || x.groupe === 'fo') ? 'fo' : '';
    const ptObj = s.points.find(p => p.id === pt);
    return `<div class="card" style="padding:10px"><div class="small mut" style="margin-bottom:4px">Point en cours</div>
      <div class="scrollx"><button class="chip ${pt ? '' : 'on'}" onclick="CsSeance.point=null;CsApp.rendre()">Ouverture / hors ODJ<small>${s.notes.filter(n => !n.point).length} note(s)</small></button>${s.points.map((p, i) => `<button class="chip ${pt === p.id ? 'on' : ''}" onclick="CsSeance.point='${p.id}';CsApp.rendre()">${i + 1}. ${esc(p.titre.slice(0, 38))}${p.titre.length > 38 ? '…' : ''}<small>${NATURES[p.nature] || ''} · ${s.notes.filter(n => n.point === p.id).length} note(s)</small></button>`).join('')}<button class="chip" onclick="CsSeance.vue='prep';CsApp.rendre()">＋ point</button></div>
      ${ptObj && ptObj.prepa ? `<div class="alert i small" style="margin:8px 0 0"><b>Ta préparation :</b> ${esc(ptObj.prepa)}</div>` : ''}
      ${ptObj && (ptObj.nature === 'vote' || ptObj.nature === 'avis') ? `<p style="margin:8px 0 0"><button class="btn o sm" onclick="CsSeance.vue='votes';CsApp.rendre()">🗳 Saisir le vote de ce point</button></p>` : ''}</div>

      <div class="card"><h3>${ptObj ? esc(ptObj.titre) : 'Ouverture, déclarations, hors ordre du jour'} <span class="mut small">(${notes.length})</span></h3>
      ${notes.length ? notes.map(n => CsNotes.carte(s, n)).join('') : '<div class="empty small">Aucune note sur ce point.</div>'}</div>

      <div class="saisie" id="saisie">
        <div class="scrollx" style="margin-bottom:6px">${ors.map(({ x, p }) => `<button class="chip ${cls(x)} ${CsSeance.qui === x.id ? 'on' : ''}" onclick="CsNotes.qui('${x.id}')">${esc(x.prenom ? x.prenom.charAt(0) + '. ' + (x.nom || '') : CsI.nom(x))}<small>${esc((x.fonction || ROLES[p.role] || '').slice(0, 26))}</small></button>`).join('')}
          ${(s.orgs || []).map((o, i) => `<button class="chip org ${CsSeance.qui === 'org:' + o ? 'on' : ''}" onclick="CsNotes.quiOrg(${i})">${esc(o)}<small>organisation</small></button>`).join('')}
          <button class="chip" onclick="CsNotes.ajoutOrateur()">＋ orateur</button></div>
        <div class="scrollx" style="margin-bottom:6px">${NTYPES.map(([k, ic, l]) => `<button class="chip ${CsSeance.ntype === k ? 'on' : ''}" onclick="CsSeance.ntype='${k}';CsNotes.majType()" data-nt="${k}">${ic} ${l}</button>`).join('')}</div>
        <textarea id="n_txt" placeholder="${CsSeance.qui ? 'Ce que dit ' + esc(CsI.libelle(CsSeance.qui)) + '…' : 'Choisis l\'orateur puis écris (Ctrl+Entrée pour enregistrer)…'}" style="min-height:64px" onkeydown="if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();CsNotes.ajouter()}"></textarea>
        <div class="row" style="margin-top:6px"><button class="btn ${'webkitSpeechRecognition' in window || 'SpeechRecognition' in window ? '' : 'ghost'} mic ${CsNotes.ecoute ? 'on' : ''}" id="mic" onclick="CsNotes.dictee()" title="Dictée vocale">🎤</button>
          <span class="grow small mut" id="n_aide">${CsSeance.ntype === 'engagement' ? 'Un engagement crée aussi une suite à donner.' : ''}</span><button class="btn" onclick="CsNotes.ajouter()">Enregistrer</button></div></div>`;
  },
  carte(s, n) {
    const t = NTYPES.find(x => x[0] === n.type) || NTYPES[0];
    if (CsNotes.edit === n.id) return `<div class="note ${n.type}"><select id="ed_q" style="margin-bottom:4px"><option value="">Non attribué</option>${CsNotes.orateurs(s).map(({ x }) => `<option value="${x.id}" ${n.qui === x.id ? 'selected' : ''}>${esc(CsI.nom(x))}</option>`).join('')}${(s.orgs || []).map(o => `<option value="org:${esc(o)}" ${n.qui === 'org:' + o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
      <select id="ed_t" style="margin-bottom:4px">${NTYPES.map(([k, , l]) => `<option value="${k}" ${n.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select id="ed_p" style="margin-bottom:4px"><option value="">Ouverture / hors ODJ</option>${s.points.map((p, i) => `<option value="${p.id}" ${n.point === p.id ? 'selected' : ''}>${i + 1}. ${esc(p.titre)}</option>`).join('')}</select>
      <textarea id="ed_x">${esc(n.texte)}</textarea><div class="row" style="margin-top:4px;justify-content:flex-end"><button class="btn ghost sm" style="color:var(--c)" onclick="CsNotes.supprimer('${n.id}')">Supprimer</button><button class="btn ghost sm" onclick="CsNotes.edit=null;CsApp.rendre()">Annuler</button><button class="btn sm" onclick="CsNotes.valider('${n.id}')">OK</button></div></div>`;
    return `<div class="note ${n.type} clic" onclick="CsNotes.edit='${n.id}';CsApp.rendre()"><div class="h">${hm(n.t)} · ${t[1]} ${t[2]} · <b>${esc(CsI.libelle(n.qui))}</b></div>${esc(n.texte).replace(/\n/g, '<br>')}</div>`;
  },
  quiOrg(i) { const o = CsSeance.get(CsSeance.cur).orgs[i]; if (o) CsNotes.qui('org:' + o); },
  qui(id) { CsSeance.qui = CsSeance.qui === id ? null : id; const t = $('#n_txt').value; CsApp.rendre(); const f = $('#n_txt'); f.value = t; f.focus(); },
  majType() { document.querySelectorAll('[data-nt]').forEach(b => b.classList.toggle('on', b.dataset.nt === CsSeance.ntype)); $('#n_aide').textContent = CsSeance.ntype === 'engagement' ? 'Un engagement crée aussi une suite à donner.' : ''; $('#n_txt').focus(); },
  ajouter() {
    const s = CsSeance.get(CsSeance.cur), f = $('#n_txt'), t = f.value.trim(); if (!t) return f.focus();
    const n = { id: uid(), t: new Date().toISOString(), point: CsSeance.point, qui: CsSeance.qui, type: CsSeance.ntype, texte: t };
    s.notes.push(n);
    if (n.type === 'engagement') s.suites.push({ id: uid(), point: n.point, texte: t, qui: n.qui, note: n.id, echeance: '', fait: false, nature: 'engagement' });
    if (s.statut === 'prep') s.statut = 'encours';
    csSave(); if (CsNotes.ecoute) CsNotes.stop();
    const garde = CsSeance.qui; CsSeance.ntype = 'intervention'; CsApp.rendre(); CsSeance.qui = garde; $('#n_txt').focus();
  },
  valider(id) { const s = CsSeance.get(CsSeance.cur), n = s.notes.find(x => x.id === id); n.qui = $('#ed_q').value || null; n.type = $('#ed_t').value; n.point = $('#ed_p').value || null; n.texte = $('#ed_x').value.trim(); const u = s.suites.find(x => x.note === id); if (u) { u.texte = n.texte; u.qui = n.qui; u.point = n.point; } CsNotes.edit = null; csSave(); CsApp.rendre(); },
  async supprimer(id) { const s = CsSeance.get(CsSeance.cur); if (!await confirmer('Supprimer cette note ?', 'Supprimer')) return; s.notes = s.notes.filter(x => x.id !== id); s.suites = s.suites.filter(x => x.note !== id); CsNotes.edit = null; csSave(); CsApp.rendre(); },
  async ajoutOrateur() {
    const s = CsSeance.get(CsSeance.cur), deja = new Set(s.participants.map(p => p.id));
    const r = await modal('Ajouter un orateur', `<input type="search" id="ao_q" placeholder="Nom, fonction…" oninput="CsNotes._ao(this.value)"><div id="ao_r" class="chips" style="margin-top:8px"></div>`, [{ l: 'Fermer' }, { l: '＋ Nouvelle personne', c: 'sec', v: 'new' }]);
    if (r === 'new') CsI.editer(null, id => { CsSeance.get(CsSeance.cur).participants.push({ id, role: CsI.get(id).groupe === 'admin' ? 'admin' : 'participant' }); CsSeance.qui = id; csSave(); CsApp.rendre(); });
    CsNotes._deja = deja;
  },
  _ao(v) { const s = CsSeance.get(CsSeance.cur), q = norm(v), deja = new Set(s.participants.map(p => p.id)); $('#ao_r').innerHTML = q.length < 2 ? '' : S.interlocuteurs.filter(x => !deja.has(x.id) && norm(CsI.nom(x) + ' ' + CsI.qual(x)).includes(q)).slice(0, 12).map(x => `<button class="chip" onclick="CsNotes._aoOk('${x.id}')">${esc(CsI.nom(x))}<small>${esc(CsI.qual(x).slice(0, 50))}</small></button>`).join(''); },
  _aoOk(id) { const s = CsSeance.get(CsSeance.cur), x = CsI.get(id); s.participants.push({ id, role: x.groupe === 'admin' ? 'admin' : (x.groupe === 'snetaa' || x.groupe === 'fo') ? 'nous' : 'participant' }); CsSeance.qui = id; csSave(); document.querySelectorAll('.cs-mbg').forEach(b => b.remove()); CsApp.rendre(); },
  dictee() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return toast('Dictée non disponible dans ce navigateur : utilise le micro du clavier de ton téléphone.');
    if (CsNotes.ecoute) return CsNotes.stop();
    const r = new R(); r.lang = 'fr-FR'; r.continuous = true; r.interimResults = true;
    const f = $('#n_txt'), base = f.value ? f.value.replace(/\s*$/, ' ') : ''; let fixe = '';
    r.onresult = e => { let prov = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fixe += e.results[i][0].transcript; else prov += e.results[i][0].transcript; } const c = $('#n_txt'); if (c) c.value = base + fixe + prov; };
    r.onerror = e => { toast(e.error === 'not-allowed' ? 'Micro refusé : autorise-le dans le navigateur.' : e.error === 'network' ? 'La dictée du navigateur demande une connexion.' : 'Dictée interrompue.'); CsNotes.stop(); };
    r.onend = () => { if (CsNotes.ecoute) { try { r.start(); } catch (e) { CsNotes.stop(); } } };
    CsNotes.reco = r; CsNotes.ecoute = true; try { r.start(); } catch (e) { } const m = $('#mic'); if (m) m.classList.add('on');
  },
  stop() { CsNotes.ecoute = false; try { CsNotes.reco && CsNotes.reco.stop(); } catch (e) { } const m = $('#mic'); if (m) m.classList.remove('on'); }
};

/* ---------- Votes et avis ---------- */
const CsVotes = {
  page(s) {
    const pts = s.points.filter(p => p.nature === 'vote' || p.nature === 'avis');
    if (!s.points.length) return '<div class="empty">Ajoute d\'abord l\'ordre du jour (onglet Préparer).</div>';
    const parOrg = (s.orgs || []).length > 0;
    return `${pts.length ? '' : '<div class="alert i">Aucun point n\'est marqué « Vote » ou « Avis » : change la nature d\'un point dans « Préparer », ou saisis ci-dessous.</div>'}
      ${(pts.length ? pts : s.points).map((p, i) => { p.votes = p.votes || {}; const res = CsVotes.resultat(s, p);
        return `<div class="card"><h3>${s.points.indexOf(p) + 1}. ${esc(p.titre)}</h3>
        ${parOrg ? `<table class="tbl"><thead><tr><th>Organisation</th><th>Vote</th><th style="width:54px">Voix</th></tr></thead><tbody>${s.orgs.map((o, q) => { const v = p.votes[o] || {};
          return `<tr><td>${esc(o)}</td><td><div class="seg vote">${CHOIX.map(([k, l]) => `<button class="${k} ${v.c === k ? 'on' : ''}" onclick="CsVotes.set('${p.id}',${q},'c','${k}')">${({ pour: 'Pour', contre: 'Contre', abst: 'Abst.', nppv: 'NPPV' })[k]}</button>`).join('')}</div></td><td><input type="number" min="0" value="${v.n == null ? '' : v.n}" placeholder="—" onchange="CsVotes.set('${p.id}',${q},'n',this.value)"></td></tr>`; }).join('')}</tbody></table>`
          : `<div class="row">${CHOIX.map(([k, l]) => `<label class="f" style="width:110px"><span>${l}</span><input type="number" min="0" value="${p.votes[k] == null ? '' : p.votes[k]}" onchange="CsVotes.compte('${p.id}','${k}',this.value)"></label>`).join('')}</div>`}
        <div class="row" style="margin-top:6px"><span class="tag ${/défavorable|rejet/i.test(res) ? 'r' : /favorable|adopt/i.test(res) ? 'ok' : ''}">${esc(res || 'Résultat non saisi')}</span></div>
        <label class="f" style="margin-top:8px"><span>Résultat à faire figurer (laisse vide pour le calcul automatique)</span><input type="text" value="${esc(p.resultat || '')}" placeholder="ex. Avis défavorable unanime" onchange="CsVotes.res('${p.id}',this.value)"></label>
        <label class="f"><span>Explication de vote FO</span><textarea style="min-height:44px" onchange="CsVotes.expl('${p.id}',this.value)">${esc(p.explication || '')}</textarea></label></div>`; }).join('')}`;
  },
  p: id => CsSeance.get(CsSeance.cur).points.find(x => x.id === id),
  set(id, i, k, v) { const p = CsVotes.p(id), o = CsSeance.get(CsSeance.cur).orgs[i]; if (!o) return; p.votes = p.votes || {}; const e = p.votes[o] = p.votes[o] || {}; if (k === 'c') e.c = e.c === v ? null : v; else e.n = v === '' ? null : Math.max(0, +v); csSave(); CsApp.rendre(); },
  compte(id, k, v) { const p = CsVotes.p(id); p.votes = p.votes || {}; p.votes[k] = v === '' ? null : Math.max(0, +v); csSave(); CsApp.rendre(); },
  res(id, v) { CsVotes.p(id).resultat = v.trim(); csSave(); CsApp.rendre(); },
  expl(id, v) { CsVotes.p(id).explication = v.trim(); csSave(); },
  /* calcul : voix si saisies, sinon nombre d'organisations */
  resultat(s, p) {
    if (p.resultat) return p.resultat;
    const v = p.votes || {}; let c = { pour: 0, contre: 0, abst: 0, nppv: 0 }, any = false;
    if ((s.orgs || []).length) s.orgs.forEach(o => { const e = v[o]; if (e && e.c) { any = true; c[e.c] += e.n != null ? +e.n : 1; } });
    else CHOIX.forEach(([k]) => { if (v[k] != null) { any = true; c[k] = +v[k]; } });
    if (!any) return '';
    const det = `pour ${c.pour}, contre ${c.contre}, abstention ${c.abst}` + (c.nppv ? `, ne prennent pas part ${c.nppv}` : '');
    const tot = c.pour + c.contre + c.abst;
    const sens = c.pour > c.contre ? (p.nature === 'avis' ? 'Avis favorable' : 'Adopté') : c.contre > c.pour ? (p.nature === 'avis' ? 'Avis défavorable' : 'Rejeté') : 'Partage des voix';
    return (c.contre === tot && tot ? sens + ' unanime' : c.pour === tot && tot ? sens + ' à l\'unanimité' : sens) + ' (' + det + ')';
  }
};

/* ---------- Suites à donner (séance et toutes séances) ---------- */
const CsSuites = {
  toutes() { const l = []; S.seances.forEach(s => (s.suites || []).forEach(u => l.push({ s, u }))); return l; },
  page(s) {
    return `<div class="card"><h2>Suites de la séance</h2>${CsSuites.liste(s.suites.map(u => ({ s, u })), false)}
      <div class="row" style="margin-top:8px"><button class="btn sec" onclick="CsSuites.nouvelle()">＋ Action à mener</button></div></div>`;
  },
  global() {
    const l = CsSuites.toutes(), ouv = l.filter(x => !x.u.fait).sort((a, b) => (a.u.echeance || '9999').localeCompare(b.u.echeance || '9999')), faites = l.filter(x => x.u.fait);
    return `<div class="card"><h2>À suivre (${ouv.length})</h2>${CsSuites.liste(ouv, true)}</div><div class="card"><h2>Réglées (${faites.length})</h2>${CsSuites.liste(faites.slice(0, 50), true)}</div>`;
  },
  liste(l, avecSeance) {
    if (!l.length) return '<div class="empty small">Rien pour l\'instant. Note un « 🤝 Engagement » en séance, ou ajoute une action.</div>';
    return `<div class="list">${l.map(({ s, u }) => { const ret = !u.fait && u.echeance && u.echeance < today();
      return `<div class="it"><input type="checkbox" ${u.fait ? 'checked' : ''} style="margin-top:4px;width:20px;height:20px" onchange="CsSuites.fait('${s.id}','${u.id}',this.checked)">
      <div class="grow clic" onclick="CsSuites.editer('${s.id}','${u.id}')"><div style="${u.fait ? 'text-decoration:line-through;color:var(--g)' : ''}">${esc(u.texte)}</div>
      <div class="tiny mut">${u.nature === 'engagement' ? '<span class="tag ok">engagement</span> ' : '<span class="tag">action</span> '}${u.qui ? esc(CsI.libelle(u.qui)) + ' · ' : ''}${u.echeance ? `<span class="${ret ? 'retard' : ''}">échéance ${fcourt(u.echeance)}${ret ? ' (dépassée)' : ''}</span>` : 'sans échéance'}${avecSeance ? ' · ' + esc(CsSeance.titre(s)) + ' du ' + fcourt(s.date) : ''}</div></div></div>`; }).join('')}</div>`;
  },
  fait(sid, id, v) { const u = CsSeance.get(sid).suites.find(x => x.id === id); u.fait = v; u.faitLe = v ? today() : null; csSave(); CsApp.rendre(); },
  nouvelle() { CsSuites.editer(CsSeance.cur, null); },
  async editer(sid, id) {
    const s = CsSeance.get(sid), u = id ? s.suites.find(x => x.id === id) : { nature: 'action', point: CsSeance.point };
    const r = await modal(id ? 'Suite à donner' : 'Nouvelle action', `
      <label class="f"><span>Quoi</span><textarea id="u_t">${esc(u.texte)}</textarea></label>
      <div class="row"><label class="f grow"><span>Nature</span><select id="u_n"><option value="engagement" ${u.nature === 'engagement' ? 'selected' : ''}>Engagement pris (administration…)</option><option value="action" ${u.nature !== 'engagement' ? 'selected' : ''}>Action à mener (nous)</option></select></label>
      <label class="f" style="width:160px"><span>Échéance</span><input type="date" id="u_e" value="${u.echeance || ''}"></label></div>
      <label class="f"><span>Qui</span><select id="u_q"><option value="">—</option>${s.participants.map(p => CsI.get(p.id)).filter(Boolean).map(x => `<option value="${x.id}" ${u.qui === x.id ? 'selected' : ''}>${esc(CsI.nom(x))}</option>`).join('')}${(s.orgs || []).map(o => `<option value="org:${esc(o)}" ${u.qui === 'org:' + o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
      <label class="f"><span>Suivi (relances, réponse obtenue…)</span><textarea id="u_s" style="min-height:44px">${esc(u.suivi || '')}</textarea></label>`,
      [{ l: 'Annuler' }, ...(id ? [{ l: '📅 Agenda', c: 'sec', v: 'ics' }, { l: '🗑', c: 'r', v: 'del' }] : []), { l: 'Enregistrer', f: m => { const g = q => m.querySelector(q).value.trim(); if (!g('#u_t')) return false; return { texte: g('#u_t'), nature: g('#u_n'), echeance: g('#u_e'), qui: g('#u_q') || null, suivi: g('#u_s') }; } }]);
    if (r === 'del') { s.suites = s.suites.filter(x => x.id !== id); csSave(); return CsApp.rendre(); }
    if (r === 'ics') return CsSuites.ics(s, u);
    if (!r || typeof r !== 'object') return;
    if (id) Object.assign(u, r); else s.suites.push(Object.assign({ id: uid(), fait: false, point: CsSeance.point }, r));
    csSave(); CsApp.rendre();
  },
  ics(s, u) {
    if (!u.echeance) return toast('Indique d\'abord une échéance.');
    const d = u.echeance.replace(/-/g, ''), e = t => String(t || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const c = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Carnet de seance//FR', 'BEGIN:VEVENT', 'UID:' + u.id + '@carnet', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART;VALUE=DATE:' + d,
      'SUMMARY:' + e('Suite ' + CsSeance.titre(s) + ' : ' + u.texte.slice(0, 80)), 'DESCRIPTION:' + e(u.texte + '\n' + (u.qui ? CsI.libelle(u.qui) : '') + '\nSéance du ' + fcourt(s.date)), 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Rappel', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    telecharger(new Blob([c], { type: 'text/calendar' }), 'suite-' + u.echeance + '.ics');
  }
};

/* ---------- Compte rendu ---------- */
const CsCR = {
  o: { verif: false, fonctions: false, prepa: false, entete: null },
  page(s) {
    const o = CsCR.o; o.entete = o.entete || S.prefs.entete;
    const nv = s.notes.filter(n => n.type === 'verifier').length;
    return `<div class="card"><h2>Compte rendu</h2>
      <label class="f"><span>En-tête</span><select onchange="CsCR.o.entete=this.value;S.prefs.entete=this.value;csSave();CsCR.apercu()">${['SNETAA-FO Orléans-Tours', 'FNEC FP-FO Orléans-Tours', 'SNETAA-FO Orléans-Tours · FNEC FP-FO'].map(x => `<option ${o.entete === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="chk"><input type="checkbox" ${o.fonctions ? 'checked' : ''} onchange="CsCR.o.fonctions=this.checked;CsCR.apercu()"> <span>Désigner l'administration par les fonctions plutôt que par les noms (version à diffuser)</span></label>
      <label class="chk"><input type="checkbox" ${o.verif ? 'checked' : ''} onchange="CsCR.o.verif=this.checked;CsCR.apercu()"> <span>Inclure les notes « à vérifier » (${nv})</span></label>
      <label class="chk"><input type="checkbox" ${o.prepa ? 'checked' : ''} onchange="CsCR.o.prepa=this.checked;CsCR.apercu()"> <span>Inclure mes notes de préparation (version interne)</span></label>
      <div class="row" style="margin-top:8px"><button class="btn" onclick="CsCR.imprimer()">📄 PDF / imprimer</button><button class="btn sec" onclick="CsCR.texte()">📋 Texte pour La Lettre ou un mail</button></div>
      ${nv && !o.verif ? `<div class="alert r small" style="margin-top:10px">${nv} note(s) « à vérifier » non reprise(s) : relis-les avant diffusion.</div>` : ''}</div>
      <div class="card" style="overflow:auto"><div id="cr_ap" style="max-width:720px;margin:auto"></div></div>`;
  },
  apres() { CsCR.apercu(); },
  apercu() { const s = CsSeance.get(CsSeance.cur), e = $('#cr_ap'); if (s && e) e.innerHTML = CsCR.html(s); },
  qui(ref) { if (!ref) return ''; if (ref.startsWith('org:')) return ref.slice(4); const x = CsI.get(ref); if (!x) return ''; if (CsCR.o.fonctions && x.groupe === 'admin') return CsI.libelle(ref, { fonctionSeule: true }); return CsI.nom(x) + (x.fonction ? ' (' + x.fonction + ')' : ''); },
  notesDe(s, pt) {
    return s.notes.filter(n => (n.point || null) === pt && (CsCR.o.verif || n.type !== 'verifier')).sort((a, b) => a.t.localeCompare(b.t)).map(n => {
      const q = CsCR.qui(n.qui), lab = { question: 'Question', reponse: 'Réponse', engagement: 'Engagement', declaration: 'Déclaration', info: 'Information', verifier: 'À vérifier' }[n.type];
      return `<p class="${n.type === 'engagement' ? 'eng' : n.type === 'verifier' ? 'verif' : ''}">${q ? `<span class="qui">${esc(q)}</span>${lab && n.type !== 'intervention' ? ' <i>(' + lab.toLowerCase() + ')</i>' : ''} : ` : lab ? `<i>${lab} :</i> ` : ''}${esc(n.texte).replace(/\n/g, '<br>')}</p>`;
    }).join('');
  },
  html(s) {
    const t = CsSeance.type(s.type)[1], parts = s.participants.map(p => ({ p, x: CsI.get(p.id) })).filter(o => o.x);
    const gp = r => parts.filter(o => r.includes(o.p.role)).map(o => CsCR.o.fonctions && o.x.groupe === 'admin' ? esc(CsI.libelle(o.x.id, { fonctionSeule: true })) : esc(CsI.nom(o.x)) + (o.x.fonction ? ' <span class="meta">(' + esc(o.x.fonction) + ')</span>' : '')).join(', ');
    const pres = gp(['president']), adm = gp(['admin', 'expert']), nous = gp(['nous']), aut = gp(['elu', 'invite', 'participant']);
    const sui = s.suites || [];
    return `<div class="cs-cr"><div class="bandeau"><div class="org">${esc(CsCR.o.entete || S.prefs.entete)}</div><div class="doc">Compte rendu${CsCR.o.prepa ? ' · document interne' : ''}</div></div>
      <h1>${esc(CsSeance.titre(s))}</h1><p class="meta">${esc(s.titre && s.titre !== t ? t + ' · ' : '')}${fdate(s.date)}${s.debut ? ', ' + s.debut.replace(':', ' h ') : ''}${s.fin ? ' – ' + s.fin.replace(':', ' h ') : ''}${s.lieu ? ' · ' + esc(s.lieu) : ''}</p>
      ${pres || adm || nous || aut || (s.orgs || []).length ? `<h2>Participants</h2>${pres ? `<p><b>Présidence :</b> ${pres}</p>` : ''}${adm ? `<p><b>Pour l'administration :</b> ${adm}</p>` : ''}${(s.orgs || []).length ? `<p><b>Organisations syndicales :</b> ${s.orgs.map(esc).join(', ')}</p>` : ''}${nous ? `<p><b>Pour ${CsSeance.estInstance(s) ? 'la FNEC FP-FO' : 'le SNETAA-FO'} :</b> ${nous}</p>` : ''}${aut ? `<p><b>Autres participants :</b> ${aut}</p>` : ''}` : ''}
      ${s.liminaire ? `<h2>Déclaration liminaire</h2>${s.liminaire.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}` : ''}
      ${CsCR.notesDe(s, null) ? `<h2>Ouverture de la séance</h2>${CsCR.notesDe(s, null)}` : ''}
      ${s.points.map((p, i) => { const r = CsVotes.resultat(s, p), nb = CsCR.notesDe(s, p.id), v = p.votes || {};
        const tab = (s.orgs || []).length && s.orgs.some(o => v[o] && v[o].c) ? `<table><tr><th>Organisation</th><th>Vote</th><th>Voix</th></tr>${s.orgs.filter(o => v[o] && v[o].c).map(o => `<tr><td>${esc(o)}</td><td>${(CHOIX.find(c => c[0] === v[o].c) || ['', ''])[1]}</td><td>${v[o].n == null ? '' : v[o].n}</td></tr>`).join('')}</table>` : '';
        return `<h2>${i + 1}. ${esc(p.titre)}</h2>${CsCR.o.prepa && p.prepa ? `<p class="meta"><b>Préparation :</b> ${esc(p.prepa)}</p>` : ''}${nb || (r || p.explication ? '' : '<p class="meta">Pas d\'échange noté.</p>')}${p.explication ? `<p><b>Explication de vote FO :</b> ${esc(p.explication)}</p>` : ''}${tab}${r ? `<p><b>Résultat :</b> ${esc(r)}</p>` : ''}`; }).join('')}
      ${sui.length ? `<h2>Engagements et suites à donner</h2><table><tr><th>Quoi</th><th>Qui</th><th>Échéance</th><th>État</th></tr>${sui.map(u => `<tr><td>${esc(u.texte)}</td><td>${esc(CsCR.qui(u.qui))}</td><td>${fcourt(u.echeance)}</td><td>${u.fait ? 'fait' : 'à suivre'}</td></tr>`).join('')}</table>` : ''}
      <div class="pied">${esc(CsCR.o.entete || S.prefs.entete)} · compte rendu établi d'après les notes prises en séance, sous réserve du procès-verbal officiel.</div></div>`;
  },
  imprimer() {
    const s = CsSeance.get(CsSeance.cur); let z = $('#printzone'); if (!z) { z = document.createElement('div'); z.id = 'printzone'; document.body.appendChild(z); }
    z.innerHTML = CsCR.html(s); document.body.classList.add('printing'); const t = document.title; document.title = 'CR ' + CsSeance.titre(s) + ' ' + s.date;
    const fin = () => { document.body.classList.remove('printing'); z.innerHTML = ''; document.title = t; window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin); setTimeout(() => window.print(), 120);
  },
  /* texte brut pour La Lettre ou un mail : le syndicat parle, pas la personne */
  texte() {
    const s = CsSeance.get(CsSeance.cur), L = [];
    L.push(CsSeance.titre(s).toUpperCase() + ' – ' + fdate(s.date)); L.push('');
    if (s.liminaire) { L.push('Nous avons lu une déclaration liminaire (voir ci-dessous).'); L.push(''); }
    s.points.forEach((p, i) => {
      const r = CsVotes.resultat(s, p), eng = s.notes.filter(n => n.point === p.id && n.type === 'engagement'), nous = s.notes.filter(n => n.point === p.id && n.qui && (CsI.get(n.qui) || {}).groupe && ['snetaa', 'fo'].includes(CsI.get(n.qui).groupe) && n.type !== 'verifier');
      L.push((i + 1) + '. ' + p.titre);
      if (nous.length) L.push('Ce que nous avons porté : ' + nous.map(n => n.texte).join(' '));
      if (p.explication) L.push('Notre vote : ' + p.explication);
      if (r) L.push('Résultat : ' + r);
      eng.forEach(n => L.push('Engagement de l\'administration : ' + n.texte));
      L.push('');
    });
    const ouv = (s.suites || []).filter(u => !u.fait); if (ouv.length) { L.push('Nous resterons vigilants sur :'); ouv.forEach(u => L.push('– ' + u.texte + (u.echeance ? ' (échéance ' + fcourt(u.echeance) + ')' : ''))); L.push(''); }
    if (s.liminaire) { L.push('DÉCLARATION LIMINAIRE'); L.push(s.liminaire); }
    const t = L.join('\n').trim();
    modal('Texte à copier', `<p class="small mut">Base de rédaction : relis et reformule avant publication.</p><textarea id="cr_t" style="min-height:280px">${esc(t)}</textarea>`, [{ l: 'Fermer' }, { l: '📋 Copier', f: async m => { const v = m.querySelector('#cr_t').value; try { await navigator.clipboard.writeText(v); toast('Copié'); } catch (e) { m.querySelector('#cr_t').select(); document.execCommand('copy'); toast('Copié'); } return false; } }]);
  }
};

/* =====================================================================
   SAUVEGARDE
   ===================================================================== */
function telecharger(blob, nom) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
const CsSauv = {
  alerte() {
    const n = S.seances.reduce((a, s) => a + s.notes.length, 0); if (!n) return '';
    const j = S.prefs.lastBackup ? Math.floor((Date.now() - new Date(S.prefs.lastBackup)) / 864e5) : null;
    return j == null || j > 7 ? `<div class="alert clic" onclick="CsApp.aller('sauv')">💾 ${j == null ? 'Aucune sauvegarde faite' : 'Dernière sauvegarde il y a ' + j + ' jours'} : tes notes ne sont que sur cet appareil. <b>Sauvegarder</b></div>` : '';
  },
  page() {
    const taille = new Blob([JSON.stringify(S)]).size;
    return `<div class="card"><h2>Sauvegarde</h2><p class="small">Tout est enregistré <b>dans ce navigateur, sur cet appareil</b>, et fonctionne sans réseau. Une sauvegarde chiffrée permet de retrouver tes notes ou de les passer du téléphone à l'ordinateur.</p>
      <p class="small mut">Dernière sauvegarde : ${S.prefs.lastBackup ? new Date(S.prefs.lastBackup).toLocaleString('fr-FR') : 'jamais'} · ${S.seances.length} séance(s), ${S.interlocuteurs.length} interlocuteur(s) · ${(taille / 1024).toFixed(0)} Ko</p>
      <div class="row"><button class="btn" onclick="CsSauv.exporter()">💾 Sauvegarder (chiffré)</button><button class="btn sec" onclick="$('#f_rest').click()">⇪ Restaurer ou fusionner</button><input type="file" id="f_rest" accept=".json" hidden onchange="CsSauv.importer(this.files[0]);this.value=''"></div></div>
      <div class="card"><h2>Avec l'application SNETAA-FO</h2><p class="small">Le carnet existe aussi dans l'application SNETAA-FO (Vie syndicale → Carnet de séance). Pour y passer tes séances, notes et suites : sauvegarde ici, puis, dans le carnet de l'application, onglet Sauvegarde → « Reprendre une sauvegarde du carnet autonome ».</p></div>
      <div class="card"><h2>Effacer</h2><p class="small">Supprime toutes les données de cet appareil (pense à sauvegarder avant).</p><button class="btn r" onclick="CsSauv.effacer()">Tout effacer sur cet appareil</button></div>`;
  },
  async exporter() {
    const p = await modal('Mot de passe de la sauvegarde', `<label class="f"><span>Mot de passe (12 caractères minimum)</span><input type="password" id="s1" autocomplete="new-password"></label><label class="f"><span>Confirmation</span><input type="password" id="s2" autocomplete="new-password"></label><p class="tiny mut">Sans ce mot de passe, la sauvegarde est illisible, même pour toi.</p>`,
      [{ l: 'Annuler' }, { l: 'Sauvegarder', f: m => { const a = m.querySelector('#s1').value, b = m.querySelector('#s2').value; if (a.length < 12) { toast('12 caractères minimum'); return false; } if (a !== b) { toast('Les deux mots de passe diffèrent'); return false; } return a; } }]);
    if (!p) return; toast('Chiffrement…');
    S.prefs.lastBackup = new Date().toISOString();
    const c = await CsCrypt.chiffrer(S, p, { carnetEnc: 1 });
    telecharger(new Blob([c], { type: 'application/json' }), 'carnet-seance-' + today() + '.json'); csSave(); CsApp.rendre();
  },
  async importer(f) {
    if (!f) return; let o; try { o = JSON.parse(await f.text()); } catch (e) { return toast('Fichier illisible.'); }
    if (o.snetaaEnc) return toast('Sauvegarde de l\'appli SNETAA-FO : utilise « Importer » dans Interlocuteurs.');
    if (o.carnetEnc) { const p = await modal('Sauvegarde chiffrée', '<label class="f"><span>Mot de passe</span><input type="password" id="pw"></label>', [{ l: 'Annuler' }, { l: 'Ouvrir', f: m => m.querySelector('#pw').value || false }]); if (!p) return; try { o = await CsCrypt.dechiffrer(o, p); } catch (e) { return toast('Mot de passe incorrect.'); } }
    if (!Array.isArray(o.seances) || !Array.isArray(o.interlocuteurs)) return toast('Ce n\'est pas une sauvegarde du carnet.');
    const r = await modal('Restaurer', `<p>La sauvegarde contient ${o.seances.length} séance(s) et ${o.interlocuteurs.length} interlocuteur(s).</p><p><b>Fusionner</b> ajoute ce qui manque et garde la version la plus complète de chaque séance. <b>Remplacer</b> efface d'abord tout ce qui est sur cet appareil.</p>`, [{ l: 'Annuler' }, { l: 'Remplacer', c: 'r', v: 'rep' }, { l: 'Fusionner', v: 'fus' }]);
    if (!r) return;
    if (r === 'rep') S = o; else {
      o.interlocuteurs.forEach(x => { if (!S.interlocuteurs.some(y => y.id === x.id)) S.interlocuteurs.push(x); });
      o.seances.forEach(s => { const i = S.seances.findIndex(y => y.id === s.id); if (i < 0) S.seances.push(s); else if ((s.notes || []).length + (s.suites || []).length > S.seances[i].notes.length + S.seances[i].suites.length) S.seances[i] = s; });
      (o.orgs || []).forEach(x => { if (!S.orgs.includes(x)) S.orgs.push(x); });
    }
    initS(); csSave(); toast('Données restaurées'); CsApp.aller('accueil');
  },
  async effacer() { if (await confirmer('Effacer TOUTES les séances, notes, suites et interlocuteurs de cet appareil ?', 'Tout effacer')) { S = null; initS(); csSave(); CsApp.aller('accueil'); } }
};

/* =====================================================================
   NAVIGATION
   ===================================================================== */
const CsApp = {
  vue: 'accueil', pile: [],
  aller(v) { if (v !== CsApp.vue) CsApp.pile.push(CsApp.vue); CsApp.vue = v; CsApp.rendre(); window.scrollTo(0, 0); },
  retour() { if (CsApp.vue === 'seance') { CsApp.vue = 'accueil'; CsApp.pile = []; } else CsApp.vue = CsApp.pile.pop() || 'accueil'; CsApp.rendre(); },
  rendre() {
    if (!$('#cs-main')) return;
    if (CsNotes.ecoute && !(CsApp.vue === 'seance' && CsSeance.vue === 'notes')) CsNotes.stop();
    const s = CsApp.vue === 'seance' && CsSeance.get(CsSeance.cur);
    $('#cs-titre').textContent = s ? CsSeance.titre(s) : { accueil: 'Carnet de séance', inter: 'Interlocuteurs', suites: 'Suites à donner', sauv: 'Sauvegarde' }[CsApp.vue];
    $('#cs-sous').textContent = s ? fdate(s.date) + (s.lieu ? ' · ' + s.lieu : '') : 'SNETAA-FO · FNEC FP-FO Orléans-Tours';
    $('#cs-back').style.display = CsApp.vue === 'seance' ? '' : 'none';
    const tabs = [['accueil', '🗓', 'Séances'], ['suites', '🤝', 'Suites'], ['inter', '👥', 'Interlocuteurs'], ['sauv', '💾', 'Sauvegarde']];
    $('#cs-tabs').innerHTML = tabs.map(([k, i, l]) => `<button class="${CsApp.vue === k || (k === 'accueil' && CsApp.vue === 'seance') ? 'on' : ''}" onclick="CsApp.pile=[];CsApp.vue='${k}';CsApp.rendre();scrollTo(0,0)"><b>${i}</b>${l}</button>`).join('');
    $('#cs-main').innerHTML = ({ accueil: () => CsSeance.liste(), seance: () => CsSeance.page(), inter: () => CsI.page(), suites: () => CsSuites.global(), sauv: () => CsSauv.page() }[CsApp.vue] || CsSeance.liste)();
    if (CsApp.vue === 'seance' && CsSeance.vue === 'cr') CsCR.apres();
    if (CsApp.vue === 'seance' && CsSeance.vue === 'prep' && CsPrep.q) CsPrep.cherche();
  }
};
window.addEventListener('beforeunload', e => { if (CsNotes.ecoute) CsNotes.stop(); });
if (!INTEGRE) CsApp.rendre();

/* =====================================================================
   Intégration dans l'application SNETAA-FO Orléans-Tours
   (ajoutée à la fin de js/carnet.js par construire.py, dans la même portée)
   - données : D.seances (séances, notes, votes, suites) et D.carnet
     (interlocuteurs, organisations, réglages), incluses dans les
     sauvegardes chiffrées de l'application, jamais envoyées à l'équipe ;
   - interlocuteurs repris d'office de l'application à chaque ouverture :
     Contacts utiles (annuaire, FO), membres extérieurs, militants à mandat.
   ===================================================================== */
function CsHoteApp() {
  return {
    mode: 'integre',
    charger() {
      if (!Array.isArray(D.seances)) D.seances = [];
      if (!D.carnet || typeof D.carnet !== 'object') D.carnet = {};
      const c = D.carnet;
      if (!Array.isArray(c.interlocuteurs)) c.interlocuteurs = [];
      if (!Array.isArray(c.orgs) || !c.orgs.length) c.orgs = ORGS_DEFAUT.slice();
      if (!c.prefs || typeof c.prefs !== 'object') c.prefs = {};
      return { v: 1, seances: D.seances, interlocuteurs: c.interlocuteurs, orgs: c.orgs, prefs: c.prefs };
    },
    enregistrer(S) {
      const s = S.seances.find(x => x.id === CsSeance.cur); if (s) s.maj = new Date().toISOString();
      D.seances = S.seances; D.carnet = { interlocuteurs: S.interlocuteurs, orgs: S.orgs, prefs: S.prefs };
      save(); return true;
    }
  };
}
const CS_SYNC = [['annuaire', 'Annuaire institutionnel (rectorat, DSDEN, inspection, chefs d\'établissement)'], ['fo', 'UD, UL FO et syndicats de la FNEC FP-FO'], ['externes', 'Membres extérieurs (SNETAA national…)'], ['militants', 'Militants ayant un mandat (S1, S2, S3, bureau, conseil…)'], ['adherents', 'Tous les autres adhérents']];
const CS_SYNC_DEF = ['annuaire', 'fo', 'externes', 'militants'];
const CS_SYNC_COURT = { annuaire: 'annuaire institutionnel', fo: 'FO (UD, UL, FNEC FP-FO)', externes: 'membres extérieurs', militants: 'militants à mandat', adherents: 'autres adhérents' };
/* ajoute ou met à jour (sauf fiche modifiée dans le carnet) */
CsImp.fusion = function (L, cats) {
  let n = 0, u = 0;
  cats.forEach(k => (L[k] || []).forEach(c => {
    const ex = c.srcId && S.interlocuteurs.find(x => x.src === c.src && x.srcId === c.srcId);
    if (ex) { if (!ex.modifLocale && ['prenom', 'nom', 'fonction', 'org', 'email', 'tel'].some(f => (ex[f] || '') !== (c[f] || ''))) { Object.assign(ex, c); u++; } }
    else { S.interlocuteurs.push(Object.assign({ id: uid() }, c)); n++; }
  }));
  return { n, u };
};
CsImp.sync = function () {
  if (!INTEGRE) return { n: 0, u: 0 };
  const r = CsImp.fusion(CsImp.extraire(D), Array.isArray(S.prefs.sync) ? S.prefs.sync : CS_SYNC_DEF);
  if (r.n || r.u) { S.prefs.lastImport = new Date().toISOString(); csSave(); }
  return r;
};
const csOuvrirAutonome = CsImp.ouvrir;
CsImp.ouvrir = function () {
  if (!INTEGRE) return csOuvrirAutonome();
  const sel = Array.isArray(S.prefs.sync) ? S.prefs.sync : CS_SYNC_DEF;
  modal('Interlocuteurs repris de l\'application', `<p class="small">À chaque ouverture du carnet, ces fiches de l'application sont reprises et mises à jour (sauf celles que tu as modifiées dans le carnet). Seuls les noms, fonctions et coordonnées professionnelles sont repris.</p>
    ${CS_SYNC.map(([k, l]) => `<label class="chk"><input type="checkbox" id="cs_sy_${k}" ${sel.includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}
    <hr style="border:0;border-top:1px solid var(--l)">
    <p class="small"><b>Autres sources</b> : un tableau CSV (<code>prenom;nom;fonction;organisation;groupe;email;telephone</code>) ou une sauvegarde de la version autonome du carnet (onglet Sauvegarde).</p>
    <p><button class="btn sec sm" onclick="$('#f_csv2').click()">📄 Importer un CSV</button><input type="file" id="f_csv2" accept=".csv,.txt,text/csv" hidden onchange="CsImp.csv(this.files[0]);this.value=''"></p>`,
    [{ l: 'Annuler' }, { l: 'Enregistrer et mettre à jour', f: m => {
      S.prefs.sync = CS_SYNC.map(([k]) => k).filter(k => m.querySelector('#cs_sy_' + k).checked);
      const r = CsImp.sync(); csSave(); toast(`${r.n} interlocuteur(s) ajouté(s), ${r.u} mis à jour`); CsApp.rendre();
    } }]);
};
const csPageI = CsI.page;
CsI.page = function () {
  if (!INTEGRE) return csPageI();
  const sel = (Array.isArray(S.prefs.sync) ? S.prefs.sync : CS_SYNC_DEF).map(k => CS_SYNC_COURT[k] || k);
  return `<div class="alert ok small">Repris automatiquement de l'application : ${sel.length ? esc(sel.join(', ')) : 'rien'}. <a href="javascript:void 0" onclick="CsImp.ouvrir()">Régler</a></div>` + csPageI();
};
const csPageSauv = CsSauv.page, csAlerte = CsSauv.alerte;
CsSauv.alerte = () => INTEGRE ? '' : csAlerte();
CsSauv.page = function () {
  if (!INTEGRE) return csPageSauv();
  return `<div class="card"><h2>Où sont mes notes ?</h2><p class="small">Les séances, notes, votes, suites et interlocuteurs du carnet sont enregistrés avec les autres données de l'application, sur cet appareil, et compris dans ses <b>sauvegardes chiffrées</b>. Ils ne sont jamais envoyés aux membres de l'équipe.</p>
    ${can('adm.sauvegarde') ? `<button class="btn" onclick="App.go('sauvegarde')">💾 Ouvrir la page Sauvegarde</button>` : ''}</div>
    <div class="card"><h2>Version autonome du carnet</h2><p class="small">Le carnet existe aussi en fichier seul, utilisable hors de l'application. Pour passer de l'un à l'autre :</p>
    <p><a class="btn o" href="${CS_URL_AUTONOME}" target="_blank" rel="noopener">📲 Ouvrir et installer la version autonome</a></p>
    <div class="row"><button class="btn sec" onclick="$('#f_rest').click()">⇪ Reprendre une sauvegarde du carnet autonome</button><input type="file" id="f_rest" accept=".json" hidden onchange="CsSauv.importer(this.files[0]);this.value=''"><button class="btn ghost" onclick="CsSauv.exporter()">⇩ Exporter pour le carnet autonome</button></div></div>`;
};
const csRendre = CsApp.rendre;
CsApp.rendre = function () { csRendre(); const c = document.querySelector('.cs-in'); if (c) c.classList.toggle('en-seance', CsApp.vue === 'seance'); };
if (INTEGRE) {
  App.routes['carnet'] = function () {
    if (typeof can === 'function' && !can('reu.voir')) { $('#main').innerHTML = '<div class="alert r">Accès non autorisé.</div>'; return; }
    S = CsHote.charger(); initS(); CsImp.sync();
    $('#main').innerHTML = `<div class="cs cs-in"><div class="cs-bar"><button class="back btn sm" id="cs-back" style="display:none" onclick="CsApp.retour()">‹ Séances</button><div style="flex:1;min-width:0"><h1 id="cs-titre">Carnet de séance</h1><div class="small mut" id="cs-sous"></div></div></div><nav class="tabs" id="cs-tabs"></nav><main id="cs-main"></main></div>`;
    CsApp.rendre();
  };
}
/* ---------- Installation de la version autonome (icône sur l'écran d'accueil / le bureau) ---------- */
const CS_URL_AUTONOME = 'https://karaaahhhhhhhhhh.github.io/snetaa-ot/carnet/';
const CsInst = {
  evt: null,
  installee() { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } },
  ios() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  enLigne() { return /^https?:/.test(location.protocol) && /\/carnet\//.test(location.pathname); },
  async installer() {
    if (CsInst.evt) { CsInst.evt.prompt(); const r = await CsInst.evt.userChoice.catch(() => null); CsInst.evt = null; CsInst.maj(); if (r && r.outcome === 'accepted') toast('Carnet installé : son icône est sur ton écran d\'accueil.'); return; }
    modal('Installer le carnet', CsInst.aide(), [{ l: 'Fermer' }]);
  },
  aide() {
    if (!CsInst.enLigne()) return `<p>Pour avoir l'icône du carnet sur ton téléphone ou ton ordinateur, ouvre sa version en ligne puis installe-la :</p><p><a href="${CS_URL_AUTONOME}" target="_blank" rel="noopener"><b>${CS_URL_AUTONOME}</b></a></p><p class="small mut">Ensuite tout fonctionne sans réseau, et tes notes restent sur l'appareil. Elles ne passent pas d'elles-mêmes d'une version à l'autre : utilise la sauvegarde chiffrée.</p>`;
    if (CsInst.ios()) return `<ol><li>Ouvre cette page dans <b>Safari</b>.</li><li>Touche le bouton <b>Partager</b> (carré avec une flèche vers le haut).</li><li>Choisis <b>Sur l'écran d'accueil</b>, puis <b>Ajouter</b>.</li></ol>`;
    return `<ol><li><b>Android (Chrome)</b> : menu <b>⋮</b> → <b>Installer l'application</b> (ou « Ajouter à l'écran d'accueil »).</li><li><b>Ordinateur (Chrome, Edge)</b> : icône <b>⊕</b> ou écran avec flèche à droite de la barre d'adresse → <b>Installer</b>.</li></ol><p class="small mut">Le carnet s'ouvre alors dans sa propre fenêtre, avec son icône, même sans réseau.</p>`;
  },
  maj() { const b = $('#cs-inst'); if (b) b.style.display = !INTEGRE && !CsInst.installee() ? '' : 'none'; }
};
if (!INTEGRE) {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); CsInst.evt = e; CsInst.maj(); });
  window.addEventListener('appinstalled', () => { CsInst.evt = null; CsInst.maj(); });
  const csPageSauvAuto = CsSauv.page;
  CsSauv.page = function () {
    if (INTEGRE) return csPageSauvAuto();
    return (CsInst.installee() ? '' : `<div class="card"><h2>📲 Installer le carnet</h2><p class="small">Ajoute l'icône du carnet sur ton téléphone ou ton ordinateur : il s'ouvrira comme une application, même sans réseau.</p><button class="btn o" onclick="CsInst.installer()">Installer</button></div>`) + csPageSauvAuto();
  };
  if ('serviceWorker' in navigator && CsInst.enLigne()) navigator.serviceWorker.register('sw.js').catch(() => { });
  setTimeout(CsInst.maj, 0);
}

Object.assign(window, { CsI, CsSeance, CsPrep, CsNotes, CsVotes, CsSuites, CsCR, CsImp, CsSauv, CsApp, CsCrypt, CsInst });
})();
