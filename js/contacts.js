/* =========================================================
   Contacts utiles : annuaire de l'académie d'Orléans-Tours
   (rectorat, DSDEN, corps d'inspection, chefs d'établissement,
   UD / UL FO, syndicats de la FNEC FP-FO).
   Données importées depuis un fichier (CSV, Excel ou VCF), jamais
   incluses dans le code public. Chaque fiche garde sa source, la
   date de validité de l'information et la trace de ses mises à jour.
   Les modifications d'un membre de l'équipe sont des propositions,
   validées par l'administrateur.
   ========================================================= */
'use strict';
const Contacts = {
  f: { q: '', cat: '', dep: '', val: '', tri: 'cat' }, tab: 'liste', lim: 150,
  CATS: ['Rectorat', 'Corps d\'inspection', 'DSDEN 18', 'DSDEN 28', 'DSDEN 36', 'DSDEN 37', 'DSDEN 41', 'DSDEN 45', 'Établissements 2nd degré', 'FO - Unions', 'FNEC FP-FO', 'Autres'],
  DEPS: [['18', 'Cher'], ['28', 'Eure-et-Loir'], ['36', 'Indre'], ['37', 'Indre-et-Loire'], ['41', 'Loir-et-Cher'], ['45', 'Loiret']],
  CHAMPS: [['cat', 'Catégorie'], ['dep', 'Département'], ['entite', 'Service / établissement'], ['service', 'Bureau, pôle, division'], ['fonction', 'Fonction'], ['prenom', 'Prénom'], ['nom', 'Nom'],
    ['email', 'Courriel (vérifié)'], ['emailPres', 'Courriel présumé (non vérifié)'], ['tel', 'Téléphone direct'], ['std', 'Standard'], ['adresse', 'Adresse'], ['uai', 'UAI'], ['source', 'Source'], ['validite', 'Validité de l\'information'], ['note', 'Remarque']],
  ID: /^[a-z0-9]{6,24}$/,
  /* ---------- données ---------- */
  base() { if (!D.contacts || typeof D.contacts !== 'object') D.contacts = { lignes: [], maj: null }; if (!Array.isArray(D.contacts.lignes)) D.contacts.lignes = []; return D.contacts; },
  lignes() { return Contacts.base().lignes.filter(c => c && Contacts.ID.test(c.id)); },
  /* organigramme officiel de la DSDEN du Cher 2026-2027 : ajouté une fois ; une fiche existante de la même personne dans le même service est mise à jour */
  /* organigrammes 2026-2027 des autres DSDEN (28, 36, 45) et chefs d'établissement : même principe, un drapeau par DSDEN */
  integrerOrgas() {
    if (typeof ORGAS_DSDEN_2026 === 'undefined') return;
    const M = D.meta.majFaites = D.meta.majFaites || {}, B = Contacts.base(), coupe = nc => { const t = nc.split(' '), k = t.findIndex(w => w === w.toUpperCase() && /[A-ZÀ-Ý]{2}/.test(w)); return [t.slice(0, k).join(' '), t.slice(k).join(' ')]; };
    ORGAS_DSDEN_2026.forEach(O => {
      const cle = O.cle || ('orga_' + O.cat.replace(/\W/g, '') + (O.version > 1 ? '_v' + O.version : '')); if (M[cle]) return; let n = 0, m = 0;
      if (O.version > 1) B.lignes = B.lignes.filter(c => !(c.cat === O.cat && String(c.source || '').startsWith(O.source))); // version corrigée : on remplace les lignes de la version précédente
      const pose = (v, match) => { const ex = B.lignes.find(match); if (ex) { Object.keys(v).forEach(f => { if (v[f]) ex[f] = v[f]; }); m++; } else { B.lignes.push(Object.assign({ id: uid() }, v)); n++; } };
      O.L.forEach(([service, fonction, nomc, tel, email, note, plus]) => {
        const [prenom, nom] = coupe(nomc);
        pose(Object.assign({ cat: O.cat, dep: O.dep, entite: O.entite, service, fonction, prenom, nom, tel, email, std: O.std, adresse: O.adresse, source: O.source, validite: O.validite, note: [note, O.note].filter(Boolean).join(' · ') }, plus || {}),
          c => c.cat === O.cat && norm(c.nom || '') === norm(nom) && norm(c.prenom || '') === norm(prenom) && norm(c.service || '') === norm(service));
      });
      (O.chefs || []).forEach(([etab, ville, fonction, nomc]) => {
        const [prenom, nom] = coupe(nomc), e = Contacts.etabDe(etab, ville, O.dep);
        pose({ cat: 'Établissements 2nd degré', dep: O.dep, entite: e ? e.nom : etab + ', ' + ville, uai: e ? e.uai : '', fonction, prenom, nom, source: O.source, validite: O.validite },
          c => c.cat === 'Établissements 2nd degré' && norm(c.nom || '') === norm(nom) && norm(c.prenom || '') === norm(prenom) && (e ? c.uai === e.uai : norm(c.entite || '') === norm(etab + ', ' + ville)));
      });
      M[cle] = todayISO(); log('Contacts utiles', O.source + ' : ' + n + ' ajoutés, ' + m + ' mis à jour');
    });
  },
  etabDe(etab, ville, dep) {
    const mt = t => SEP.mots(t).filter(w => !['college', 'clg', 'erea', 'ecole', 'lycee', 'polyvalent'].includes(w)), mots = mt(etab), col = /coll/i.test(etab);
    let best = null, bs = 0;
    D.etablissements.forEach(x => {
      if ((dep && x.dep !== dep) || x.type === 'SEP' || norm(x.ville || '') !== norm(ville) || col !== /coll|CLG/i.test((x.type || '') + ' ' + (x.nom || ''))) return;
      const s = mt(x.nom || '').filter(w => mots.includes(w)).length; if (s > bs) { bs = s; best = x; }
    });
    return best;
  },
  /* chefs d'établissement intégrés avant le chargement des établissements : on retrouve leur UAI dès que possible */
  rattacherChefs() {
    Contacts.lignes().filter(c => c.cat === 'Établissements 2nd degré' && !c.uai && /^Organigramme DSDEN/.test(c.source || '') && /, /.test(c.entite || '')).forEach(c => {
      const i = c.entite.lastIndexOf(', '), e = Contacts.etabDe(c.entite.slice(0, i), c.entite.slice(i + 2), c.dep);
      if (e) { c.uai = e.uai; c.entite = e.nom; }
    });
  },
  integrerDSDEN18() {
    if (typeof DSDEN18_2026 === 'undefined' || (D.meta.majFaites || {}).dsden18_2026) return;
    const O = DSDEN18_2026, B = Contacts.base(); let n = 0, m = 0;
    O.L.forEach(([service, fonction, nomc, tel, email]) => {
      const t = nomc.split(' '), k = t.findIndex(w => w === w.toUpperCase() && /[A-ZÀ-Ý]{2}/.test(w));
      const prenom = t.slice(0, k).join(' '), nom = t.slice(k).join(' ');
      const ex = B.lignes.find(c => c.cat === 'DSDEN 18' && norm(c.nom || '') === norm(nom) && norm(c.prenom || '') === norm(prenom) && norm(c.service || '') === norm(service));
      const v = { cat: 'DSDEN 18', dep: '18', entite: O.entite, service, fonction, prenom, nom, tel, email, std: O.std, adresse: O.adresse, source: O.source, validite: O.validite };
      if (ex) { Object.keys(v).forEach(f => { if (v[f]) ex[f] = v[f]; }); m++; } else { B.lignes.push(Object.assign({ id: uid() }, v)); n++; }
    });
    (D.meta.majFaites = D.meta.majFaites || {}).dsden18_2026 = todayISO();
    if (n || m) log('Contacts utiles', 'Organigramme DSDEN 18 2026-2027 : ' + n + ' ajoutés, ' + m + ' mis à jour');
  },
  get(id) { return Contacts.lignes().find(c => c.id === id); },
  props() { if (!Array.isArray(D.contactsProp)) D.contactsProp = []; return D.contactsProp; },
  attente() { return Contacts.props().filter(p => p.statut === 'attente' && Contacts.ID.test(p.id)); },
  peutVoir() { return can('ann.voir') || (ME && ME.role === 'admin'); },
  peutModifier() { return can('ann.modifier') || (ME && ME.role === 'admin'); },
  estAdmin() { return !!(ME && Droits.roles(ME).includes('admin')); },
  full(c) { return [c.prenom, c.nom].filter(Boolean).join(' '); },
  titre(c) { return Contacts.full(c) || c.fonction || c.service || c.entite || '(sans nom)'; },
  cle(c) { return norm([c.cat, c.entite, c.fonction, c.prenom, c.nom, c.uai].join('|')); },

  /* ---------- date de validité ---------- */
  /* texte libre (« 26/11/2026 », « 10/2026 », « 2026-2027 », « rentrée 2025-2026 », « vers 2022 »…) → date ISO approchée */
  dateDe(t) {
    const s = String(t || '');
    let m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return `${m[3]}-${pad2(+m[2])}-${pad2(+m[1])}`;
    m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
    m = s.match(/\b(\d{1,2})\/(\d{4})\b/); if (m) return `${m[2]}-${pad2(+m[1])}-15`;
    m = s.match(/(\d{4})\s*-\s*(\d{4})/); if (m) return `${m[1]}-09-01`;
    m = s.match(/\b(20\d{2})\b/); if (m) return `${m[1]}-06-30`;
    return '';
  },
  /* date de référence : la plus récente entre la date de la source et la dernière vérification */
  dateRef(c) { return [Contacts.dateDe(c.validite), (c.verifieLe || '').slice(0, 10)].filter(Boolean).sort().pop() || ''; },
  mois(iso) { if (!iso) return null; const d = new Date(iso + 'T12:00:00'); return (Date.now() - d) / (30.44 * 86400000); },
  etat(c) {
    const m = Contacts.mois(Contacts.dateRef(c));
    if (c.aVerifier && !c.verifieLe) return { k: 'w', l: 'à vérifier' };
    if (m == null) return { k: 'ko', l: 'date inconnue' };
    if (m <= 6) return { k: 'ok', l: 'récente' };
    if (m <= 18) return { k: 'w', l: 'à revoir' };
    return { k: 'ko', l: 'ancienne' };
  },
  badge(c) {
    const e = Contacts.etat(c), maj = c.verifieLe ? `vérifiée le ${fmtDate(c.verifieLe)}${c.verifiePar ? ' par ' + esc(c.verifiePar) : ''}` : '';
    return `<span class="tag ${e.k}" title="${esc('Validité : ' + (c.validite || 'non précisée') + (maj ? ' — ' + maj : ''))}">📅 Validité : ${esc(c.validite || 'non précisée')} (${esc(e.l)})</span>${maj ? ` <span class="tag ok">✔ ${maj}</span>` : ''}`;
  },

  /* ---------- import ---------- */
  /* CSV séparé par « ; » ou « , », guillemets doublés, BOM toléré */
  csv(txt) {
    txt = String(txt || '').replace(/^\uFEFF/, '');
    const sep = (txt.split(/\r?\n/)[0].match(/;/g) || []).length >= (txt.split(/\r?\n/)[0].match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
      if (ch === '"') q = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  },
  /* VCF 3.0 / 4.0 : une fiche par carte, catégories et note conservées */
  vcf(txt) {
    const un = String(txt || '').replace(/\r?\n[ \t]/g, ''), out = [];
    const dec = v => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
    un.split(/BEGIN:VCARD/i).slice(1).forEach(b => {
      const o = {}, mails = [], tels = [];
      b.split(/\r?\n/).forEach(l => {
        const i = l.indexOf(':'); if (i < 0) return; const k = l.slice(0, i).split(';')[0].toUpperCase(), v = l.slice(i + 1), p = l.slice(0, i).toUpperCase();
        if (k === 'N') { const n = v.split(';'); o.nom = dec(n[0] || ''); o.prenom = dec(n[1] || ''); }
        else if (k === 'FN') o.fn = dec(v);
        else if (k === 'ORG') { const n = v.split(/(?<!\\);/); o.entite = dec(n[0] || ''); o.service = dec(n[1] || ''); }
        else if (k === 'TITLE') o.fonction = dec(v);
        else if (k === 'EMAIL') mails.push(v.trim());
        else if (k === 'TEL') (/MAIN/.test(p) ? (o.std = v.trim()) : tels.push(v.trim()));
        else if (k === 'ADR') o.adresse = dec(v).split(';').filter(x => x.trim() && x !== 'France').join(', ');
        else if (k === 'CATEGORIES') o.cats = dec(v).split(',');
        else if (k === 'NOTE') o.noteBrute = dec(v);
      });
      o.email = mails.join(' ; '); o.tel = tels.join(' ; ');
      const nb = o.noteBrute || '';
      const g = re => { const m = nb.match(re); return m ? m[1].trim() : ''; };
      o.uai = g(/UAI\s+(0\d{6}[A-Z])/); o.source = g(/Source\s*:\s*([^\n]+)/); o.validite = g(/Validit[ée][^:]*:\s*([^\n]+)/); o.emailPres = g(/présumé[^:]*:\s*(\S+@\S+)/);
      o.note = nb.split('\n').filter(l => !/^(UAI|Source|Validit|Courriel présumé)/.test(l)).join(' ; ');
      o.cat = (o.cats || []).find(c => Contacts.CATS.includes(c)) || 'Autres';
      if (!o.prenom && o.nom === o.fn) o.nom = ''; // fiche de service : « N » reprend le nom affiché
      if (!o.nom && o.fn) o.entite = o.entite || o.fn;
      const dp = Contacts.DEPS.find(([, n]) => (o.cats || []).includes(n)); o.dep = dp ? dp[0] : (o.uai ? o.uai.slice(1, 3) : '');
      out.push(o);
    });
    return out;
  },
  COLS: { cat: ['categorie', 'catégorie'], dep: ['departement', 'département', 'dep'], entite: ['entite', 'entité', 'service / établissement', 'organisation'], service: ['service', 'bureau'], fonction: ['fonction', 'titre'], prenom: ['prenom', 'prénom'], nom: ['nom'],
    email: ['email', 'courriel', 'mail'], emailPres: ['email_presume', 'courriel présumé'], tel: ['telephone', 'téléphone'], std: ['telephone_standard', 'standard'], adresse: ['adresse'], uai: ['uai'], source: ['source'], validite: ['date_info', 'validité', 'validite', 'date de validité'], note: ['note', 'remarque'] },
  depuisTableau(rows) {
    if (!rows.length) return [];
    const h = rows[0].map(x => norm(x));
    const idx = {}; Object.entries(Contacts.COLS).forEach(([k, al]) => { const i = h.findIndex(x => al.some(a => x === norm(a))); if (i >= 0) idx[k] = i; });
    if (idx.nom == null && idx.entite == null) throw new Error('colonnes « nom » ou « entite » introuvables');
    return rows.slice(1).map(r => { const o = {}; Object.entries(idx).forEach(([k, i]) => { o[k] = String(r[i] == null ? '' : r[i]).trim(); }); return o; });
  },
  propre(o) {
    const c = { id: uid() };
    Contacts.CHAMPS.forEach(([k]) => { c[k] = String(o[k] == null ? '' : o[k]).trim().slice(0, 600); });
    if (!Contacts.CATS.includes(c.cat)) c.cat = /^DSDEN\s*\d{2}$/.test(c.cat) ? c.cat : 'Autres';
    c.dep = (c.dep.match(/\d{2}/) || [''])[0];
    c.email = c.email.split(/[;,\s]+/).map(normEmail).filter(x => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(x)).join(' ; ');
    c.emailPres = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c.emailPres) ? c.emailPres.toLowerCase() : '';
    c.uai = c.uai ? normUAI(c.uai) : '';
    c.aVerifier = /v[ée]rifier|ancien|confirmer/i.test(c.note + ' ' + c.validite + ' ' + c.source);
    return c;
  },
  async importer() {
    if (!Contacts.estAdmin() && !can('ann.importer')) return UI.toast('Import réservé à l\'administrateur', 'r');
    const f = await pickFile('.csv,.vcf,.xlsx,.xls,.ods,.txt'); if (!f) return;
    let lus;
    try {
      if (/\.vcf$/i.test(f.name)) lus = Contacts.vcf(await readFile(f, 'text'));
      else if (/\.(csv|txt)$/i.test(f.name)) lus = Contacts.depuisTableau(Contacts.csv(await readFile(f, 'text')));
      else { const sh = await readSheetFile(f); const n = Object.keys(sh)[0]; lus = Contacts.depuisTableau(sh[n].map(r => Array.isArray(r) ? r : Object.values(r))); }
    } catch (e) { return UI.toast('Fichier illisible : ' + e.message, 'r'); }
    lus = (lus || []).map(Contacts.propre).filter(c => c.nom || c.entite || c.email || c.tel);
    if (!lus.length) return UI.toast('Aucune fiche trouvée dans ce fichier', 'r');
    const B = Contacts.base(), avant = new Map(B.lignes.map(c => [Contacts.cle(c), c]));
    const garde = B.lignes.filter(c => c.majLe || c.ajoutManuel); // fiches modifiées ou créées dans l'application : jamais écrasées
    const cles = new Set(garde.map(Contacts.cle)); let nNew = 0, nMaj = 0, nGardees = 0;
    const res = garde.slice();
    lus.forEach(c => {
      const k = Contacts.cle(c), old = avant.get(k);
      if (cles.has(k)) { nGardees++; return; }
      if (old) { c.id = old.id; c.verifieLe = old.verifieLe || ''; c.verifiePar = old.verifiePar || ''; nMaj++; } else nNew++;
      cles.add(k); res.push(c);
    });
    const ok = await UI.confirm(`<p><b>${plural(lus.length, 'fiche lue', 'fiches lues')}</b> dans « ${esc(f.name)} ».</p><ul><li>${plural(nNew, 'nouvelle fiche', 'nouvelles fiches')}</li><li>${plural(nMaj, 'fiche remplacée', 'fiches remplacées')} par la version du fichier</li><li>${plural(nGardees, 'fiche modifiée', 'fiches modifiées')} dans l'application : conservée${nGardees > 1 ? 's' : ''} telle${nGardees > 1 ? 's' : ''} quelle${nGardees > 1 ? 's' : ''}</li><li>${plural(Math.max(0, B.lignes.length - garde.length - nMaj), 'ancienne fiche absente', 'anciennes fiches absentes')} du fichier : retirée${B.lignes.length - garde.length - nMaj > 1 ? 's' : ''}</li></ul>`, 'Importer');
    if (!ok) return;
    B.lignes = res; B.maj = { date: nowISO(), fichier: f.name, n: res.length };
    save(); log('Annuaire des contacts utiles importé', `${f.name} : ${res.length} fiches (${nNew} nouvelles, ${nMaj} remplacées, ${nGardees} conservées)`);
    UI.toast('Annuaire importé : ' + plural(res.length, 'fiche'), 'g'); App.route();
  },

  /* ---------- filtres ---------- */
  filtre() {
    const f = Contacts.f, q = norm(f.q);
    let l = Contacts.lignes().filter(c => (!f.cat || c.cat === f.cat) && (!f.dep || c.dep === f.dep) && (!q || norm(Object.values(c).join(' ')).includes(q)));
    if (f.val) l = l.filter(c => { const e = Contacts.etat(c); return f.val === 'recentes' ? e.k === 'ok' : f.val === 'averifier' ? (c.aVerifier && !c.verifieLe) : f.val === 'anciennes' ? e.k === 'ko' : f.val === 'modifiees' ? !!c.majLe : true; });
    const enAtt = new Set(Contacts.attente().map(p => p.cid));
    if (f.val === 'propositions') l = l.filter(c => enAtt.has(c.id));
    const ord = c => Contacts.CATS.indexOf(c.cat);
    if (f.tri === 'date') l.sort((a, b) => (Contacts.dateRef(a) || '0') < (Contacts.dateRef(b) || '0') ? -1 : 1);
    else if (f.tri === 'nom') l.sort((a, b) => (a.nom || a.entite).localeCompare(b.nom || b.entite, 'fr'));
    else l.sort((a, b) => ord(a) - ord(b) || (a.dep || '').localeCompare(b.dep || '') || (a.entite || '').localeCompare(b.entite || '', 'fr') || (a.service || '').localeCompare(b.service || '', 'fr'));
    return l;
  },
  set(k, v) { Contacts.f[k] = v; Contacts.lim = 150; App.route(); },

  /* ---------- affichage ---------- */
  coords(c) {
    const m = s => String(s || '').split(/\s*;\s*/).filter(x => /@/.test(x));
    const t = s => String(s || '').split(/\s*[;/]\s*/).filter(x => /\d{2}/.test(x));
    const sujet = encodeURIComponent('[SNETAA-FO] ');
    return [
      ...m(c.email).map(x => `<a href="mailto:${esc(x)}?subject=${sujet}">✉ ${esc(x)}</a>`),
      ...t(c.tel).map(x => `<a href="tel:${esc(phoneIntl(x))}">☎ ${esc(x)}</a>`),
      c.std && !t(c.tel).includes(c.std) ? `<a class="mut" href="tel:${esc(phoneIntl(c.std))}">☎ standard ${esc(c.std)}</a>` : '',
      c.emailPres ? `<span class="small mut" title="Construit sur le modèle prénom.nom : non vérifié">✉? ${esc(c.emailPres)} <i>(présumé)</i></span>` : ''
    ].filter(Boolean).join('<br>');
  },
  carte(c, enAtt) {
    const ed = Contacts.peutModifier();
    return `<div class="ct-fiche" style="border-top:1px solid #eee;padding:.55rem 0;display:flex;flex-wrap:wrap;gap:.4rem 1rem;align-items:flex-start">
      <div style="flex:1 1 230px;min-width:0"><b>${esc(Contacts.titre(c))}</b>${Contacts.full(c) && c.fonction ? `<div class="small">${esc(c.fonction)}</div>` : ''}${c.service ? `<div class="small mut">${esc(c.service)}</div>` : ''}${c.uai ? `<div class="small mut">UAI ${esc(c.uai)}${c.adresse ? ' · ' + GPS.lien(c.adresse) : ''}</div>` : (c.adresse && !c.std ? `<div class="small mut">${GPS.lien(c.adresse)}</div>` : '')}</div>
      <div class="small" style="flex:1 1 210px;min-width:0;overflow-wrap:anywhere">${Contacts.coords(c) || '<span class="mut">pas de coordonnées directes</span>'}</div>
      <div class="small" style="flex:1 1 220px;min-width:0">${Contacts.badge(c)}${c.majLe ? `<div class="mut">✎ modifiée le ${fmtDate(c.majLe)}${c.majPar ? ' par ' + esc(c.majPar) : ''}</div>` : ''}${enAtt ? '<div><span class="tag v">proposition en attente de validation</span></div>' : ''}${c.note ? `<div class="mut">${esc(c.note)}</div>` : ''}<div class="mut" style="font-size:.72rem">Source : ${esc(c.source || 'non précisée')}</div></div>
      ${ed ? `<div class="nowrap"><button class="btn sm sec" title="Modifier / mettre à jour" onclick="Contacts.editer('${c.id}')">✎</button> <button class="btn sm ghost" title="Je viens de vérifier : information à jour" onclick="Contacts.verifier('${c.id}')">✔</button></div>` : ''}</div>`;
  },
  page() {
    if (!Contacts.peutVoir()) { $('#main').innerHTML = '<div class="card">Accès non autorisé.</div>'; return; }
    const B = Contacts.base(), L_ = Contacts.lignes(), adm = Contacts.estAdmin(), att = Contacts.attente();
    let h = `<div class="pagehead"><div><h1>Contacts utiles</h1><div class="mut small">Rectorat, DSDEN, inspection, chefs d'établissement, UD / UL FO et syndicats de la FNEC FP-FO. Chaque fiche affiche la <b>date de validité</b> de l'information et sa source.${B.maj ? ` Annuaire importé le ${fmtDate(B.maj.date)} (« ${esc(B.maj.fichier)} »).` : ''}</div></div>
      <div class="actions">${adm || can('ann.importer') ? '<button class="btn sec" onclick="Contacts.importer()">⇪ Importer / mettre à jour (CSV, VCF, Excel)</button>' : ''}${Contacts.peutModifier() ? '<button class="btn sec" onclick="Contacts.editer()">+ Ajouter un contact</button>' : ''}${L_.length ? '<button class="btn sec" onclick="Contacts.exporter(\'csv\')">⇩ CSV</button><button class="btn sec" onclick="Contacts.exporter(\'vcf\')">⇩ VCF</button>' : ''}</div></div>`;
    if (!L_.length) { $('#main').innerHTML = h + `<div class="card"><p>L'annuaire n'est pas encore importé.${adm ? ' Importe le fichier <b>annuaire_academie_orleans_tours.csv</b> (ou le VCF) avec le bouton ci-dessus.' : ' Il arrivera avec la prochaine mise à jour envoyée par le secrétaire académique.'}</p></div>`; return; }
    if (adm && att.length) h += UI.tabs('cttabs', [['liste', 'Annuaire'], ['prop', `Propositions à valider (${att.length})`]], Contacts.tab, '(k=>{Contacts.tab=k;App.route()})');
    if (adm && att.length && Contacts.tab === 'prop') { $('#main').innerHTML = h + Contacts.pageProps(); return; }
    const st = { ok: 0, w: 0, ko: 0 }; L_.forEach(c => st[Contacts.etat(c).k]++);
    h += `<div class="tiles"><div class="tile g" onclick="Contacts.set('val','recentes')"><div class="n">${st.ok}</div><div class="l">informations récentes (moins de 6 mois)</div></div>
      <div class="tile o" onclick="Contacts.set('val','averifier')"><div class="n">${st.w}</div><div class="l">à vérifier ou à revoir (6 à 18 mois)</div></div>
      <div class="tile v" onclick="Contacts.set('val','anciennes')"><div class="n">${st.ko}</div><div class="l">anciennes ou sans date (plus de 18 mois)</div></div>
      <div class="tile b" onclick="Contacts.set('val','')"><div class="n">${L_.length}</div><div class="l">fiches au total</div></div></div>`;
    const l = Contacts.filtre(), f = Contacts.f, enAtt = new Set(att.map(p => p.cid));
    const cats = Contacts.CATS.filter(c => L_.some(x => x.cat === c));
    h += `<div class="card noprint"><div class="toolbar" style="flex-wrap:wrap">
      <input type="search" id="ctq" placeholder="Nom, fonction, service, établissement, ville, UAI…" value="${esc(f.q)}" style="flex:1 1 220px;min-width:0" oninput="Contacts.f.q=this.value;Contacts.lim=150;clearTimeout(Contacts._t);Contacts._t=setTimeout(()=>{App.route();const i=document.querySelector('#ctq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},300)">
      <select onchange="Contacts.set('cat',this.value)">${UI.opts(cats, f.cat, 'Toutes les catégories')}</select>
      <select onchange="Contacts.set('dep',this.value)">${UI.opts(Contacts.DEPS.map(([k, n]) => [k, k + ' ' + n]), f.dep, 'Tous les départements')}</select>
      <select onchange="Contacts.set('val',this.value)">${UI.opts([['recentes', 'Récentes'], ['averifier', 'À vérifier'], ['anciennes', 'Anciennes ou sans date'], ['modifiees', 'Modifiées dans l\'application'], ['propositions', 'Propositions en attente']], f.val, 'Toutes les validités')}</select>
      <select onchange="Contacts.set('tri',this.value)">${UI.opts([['cat', 'Tri par service'], ['nom', 'Tri par nom'], ['date', 'Les plus anciennes d\'abord']], f.tri)}</select></div>
      <p class="small mut" style="margin:.4rem 0 0">${plural(l.length, 'fiche')} · 📅 = date de validité de l'information (vert : moins de 6 mois ; orange : à vérifier ou 6 à 18 mois ; rouge : plus ancienne). « ✔ » note que tu viens de vérifier une fiche ; « ✎ » la corrige. Les courriels « présumés » sont construits sur le modèle prénom.nom et doivent être vérifiés dans l'<a href="https://bv.ac-orleans-tours.fr/annuaire/Login.jsp" target="_blank" rel="noopener">annuaire académique</a>.</p></div>`;
    const vis = l.slice(0, Contacts.lim); let grp = '', html = '';
    vis.forEach(c => {
      const g = f.tri === 'cat' ? c.cat + ' — ' + (c.entite || '') : '';
      if (g !== grp) { if (grp) html += '</div>'; html += `<div class="card"><h3 style="margin:0 0 .3rem;color:#601080">${esc(c.entite || c.cat)}</h3><div class="small mut">${esc(c.cat)}${c.dep ? ' · ' + esc(c.dep) : ''}${c.std && f.tri === 'cat' ? ' · standard <a href="tel:' + esc(phoneIntl(c.std)) + '">' + esc(c.std) + '</a>' : ''}${c.adresse && !c.uai ? ' · ' + GPS.lien(c.adresse) : ''}</div>`; grp = g || 'x'; }
      html += Contacts.carte(c, enAtt.has(c.id));
    });
    if (grp) html += '</div>';
    if (!f.tri || f.tri !== 'cat') html = `<div class="card">${vis.map(c => `<div class="small mut" style="margin-top:.4rem">${esc(c.cat)} — ${esc(c.entite || '')}</div>` + Contacts.carte(c, enAtt.has(c.id))).join('')}</div>`;
    h += html || '<p class="mut">Aucune fiche ne correspond.</p>';
    if (l.length > vis.length) h += `<p style="text-align:center"><button class="btn sec" onclick="Contacts.lim+=300;App.route()">Afficher ${Math.min(300, l.length - vis.length)} fiches de plus (${l.length - vis.length} restantes)</button></p>`;
    $('#main').innerHTML = h;
  },

  /* ---------- modification / mise à jour ---------- */
  async editer(id) {
    if (!Contacts.peutModifier()) return;
    const c0 = id ? Contacts.get(id) : null; if (id && !c0) return;
    const c = Object.assign({ cat: Contacts.f.cat || 'Autres', dep: Contacts.f.dep || '' }, c0 || {});
    const prop = !Contacts.estAdmin();
    const champ = ([k, l]) => {
      if (k === 'cat') return `<div class="f"><label>${l}</label><select id="ct_cat">${UI.opts(Contacts.CATS, c.cat)}</select></div>`;
      if (k === 'dep') return `<div class="f"><label>${l}</label><select id="ct_dep">${UI.opts(Contacts.DEPS.map(([a, n]) => [a, a + ' ' + n]), c.dep, '—')}</select></div>`;
      if (k === 'note') return `<div class="f" style="grid-column:1/-1"><label>${l}</label><textarea id="ct_note" style="min-height:60px">${esc(c.note || '')}</textarea></div>`;
      return `<div class="f"><label>${l}</label><input id="ct_${k}" value="${esc(c[k] || '')}"></div>`;
    };
    const html = `${prop ? '<p class="small"><span class="tag v">Proposition</span> Ta modification sera envoyée à l\'administrateur avec ton prochain retour et appliquée après sa validation.</p>' : ''}
      <div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:.5rem">${Contacts.CHAMPS.map(champ).join('')}</div>
      <div class="card" style="margin-top:.6rem;background:#faf6fc"><label style="display:flex;gap:.5rem;align-items:flex-start"><input type="checkbox" id="ct_verif" ${c0 ? '' : 'checked'}> <span><b>J'ai vérifié ces informations aujourd'hui</b> (${fmtDate(todayISO())}) : la date de validité devient « vérifiée le ${fmtDate(todayISO())} ».</span></label>
      <div class="f" style="margin-top:.4rem"><label>Comment as-tu vérifié ? (facultatif : site, appel, mail reçu…)</label><input id="ct_comment" placeholder="ex. organigramme DSDEN de janvier 2027, appel au secrétariat"></div></div>
      ${c0 && c0.histo && c0.histo.length ? `<details style="margin-top:.5rem"><summary class="small">Historique des mises à jour (${c0.histo.length})</summary><ul class="small">${c0.histo.slice(-15).reverse().map(x => `<li>${fmtDT(x.d)} — ${esc(x.par || '')} : ${esc(x.ch || '')}</li>`).join('')}</ul></details>` : ''}`;
    const btns = [{ label: 'Annuler' }];
    if (c0 && Contacts.estAdmin()) btns.unshift({ label: 'Supprimer la fiche', cls: 'danger', value: 'del' });
    btns.push({ label: prop ? 'Proposer la modification' : 'Enregistrer', value: 'ok' });
    const r = await UI.modal(c0 ? 'Mettre à jour un contact' : 'Nouveau contact', html, btns.map(b => Object.assign({}, b, b.value === 'ok' ? { onClick: m => Contacts.lire(m) } : {})), { wide: true });
    if (r === 'del') return Contacts.supprimer(c0.id);
    if (!r || typeof r !== 'object') return;
    Contacts.enregistrer(c0, r.vals, r.verif, r.comment);
  },
  lire(m) {
    const vals = {}; Contacts.CHAMPS.forEach(([k]) => { const el = m.querySelector('#ct_' + k); vals[k] = el ? el.value.trim() : ''; });
    if (!vals.nom && !vals.entite && !vals.fonction) { UI.toast('Indique au moins un nom, une fonction ou un service', 'r'); return false; }
    return { vals, verif: m.querySelector('#ct_verif').checked, comment: m.querySelector('#ct_comment').value.trim() };
  },
  diff(a, b) { return Contacts.CHAMPS.map(([k, l]) => (String(a[k] || '') !== String(b[k] || '') ? l : '')).filter(Boolean); },
  appliquer(c0, vals, verif, comment, par, date) {
    const d = date || nowISO(), B = Contacts.base();
    let c = c0 ? Contacts.get(c0.id || c0) : null;
    const neuf = Contacts.propre(Object.assign({}, c || {}, vals)); neuf.aVerifier = c ? c.aVerifier : neuf.aVerifier;
    const ch = c ? Contacts.diff(c, neuf) : ['création'];
    if (!c) { c = neuf; c.ajoutManuel = d; B.lignes.push(c); } else { const id = c.id; Contacts.CHAMPS.forEach(([k]) => { c[k] = neuf[k]; }); c.id = id; }
    c.majLe = d.slice(0, 10); c.majPar = par || '';
    if (verif) { c.verifieLe = d.slice(0, 10); c.verifiePar = par || ''; c.aVerifier = false; if (!vals.validite || vals.validite === (c0 && c0.validite)) c.validite = 'vérifiée le ' + fmtDate(d.slice(0, 10)); }
    c.histo = (c.histo || []).concat([{ d, par: par || '', ch: (ch.join(', ') || 'aucun champ') + (verif ? ' ; vérifiée' : '') + (comment ? ' (' + comment + ')' : '') }]).slice(-50);
    return { c, ch };
  },
  enregistrer(c0, vals, verif, comment) {
    const qui = ME.prenom + ' ' + ME.nom;
    if (!Contacts.estAdmin()) {
      Contacts.props().push({ id: uid(), cid: c0 ? c0.id : '', vals, verif, comment, par: ME.id, parNom: qui, date: nowISO(), statut: 'attente', avant: c0 ? Object.fromEntries(Contacts.CHAMPS.map(([k]) => [k, c0[k] || ''])) : null });
      save(); log('Contact utile : modification proposée', (c0 ? Contacts.titre(c0) : 'nouveau contact') + ' — ' + (vals.entite || ''));
      UI.toast('Proposition enregistrée : elle partira avec ton prochain retour', 'g'); return App.route();
    }
    const { c, ch } = Contacts.appliquer(c0, vals, verif, comment, qui);
    save(); log(c0 ? 'Contact utile mis à jour' : 'Contact utile ajouté', Contacts.titre(c) + ' (' + (c.entite || '') + ') : ' + ch.join(', '));
    UI.toast('Fiche enregistrée', 'g'); App.route();
  },
  async verifier(id) {
    const c = Contacts.get(id); if (!c) return;
    const comment = await UI.prompt('Information vérifiée', `Tu confirmes que la fiche « ${Contacts.titre(c)} » est à jour aujourd'hui (${fmtDate(todayISO())}). Comment l'as-tu vérifiée ? (facultatif)`, '');
    if (comment == null) return;
    Contacts.enregistrer(c, Object.fromEntries(Contacts.CHAMPS.map(([k]) => [k, c[k] || ''])), true, comment.trim());
  },
  async supprimer(id) {
    const c = Contacts.get(id); if (!c || !Contacts.estAdmin()) return;
    if (!await UI.confirm(`Supprimer la fiche « ${esc(Contacts.titre(c))} » ?`, 'Supprimer')) return;
    const B = Contacts.base(); B.lignes = B.lignes.filter(x => x.id !== id); save(); log('Contact utile supprimé', Contacts.titre(c) + ' (' + (c.entite || '') + ')'); App.route();
  },

  /* ---------- propositions de l'équipe (validées par l'administrateur) ---------- */
  pageProps() {
    const l = Contacts.attente().sort((a, b) => a.date < b.date ? -1 : 1);
    return `<div class="card"><p class="small mut">Modifications proposées par les membres de l'équipe. Rien n'est changé dans l'annuaire tant que tu ne valides pas.</p>${l.map(p => {
      const c = p.cid ? Contacts.get(p.cid) : null, av = c || p.avant || {};
      const lignes = Contacts.CHAMPS.filter(([k]) => String(av[k] || '') !== String(p.vals[k] || '')).map(([k, lab]) => `<tr><td class="small">${esc(lab)}</td><td class="small mut">${esc(av[k] || '—')}</td><td class="small"><b>${esc(p.vals[k] || '—')}</b></td></tr>`).join('');
      return `<div style="border-top:1px solid #eee;padding:.6rem 0"><b>${esc(c ? Contacts.titre(c) : 'Nouveau contact : ' + Contacts.titre(p.vals))}</b> <span class="small mut">— proposé par ${esc(p.parNom || '')} le ${fmtDT(p.date)}${p.verif ? ' · vérifiée par le membre' : ''}${p.comment ? ' (' + esc(p.comment) + ')' : ''}</span>${p.cid && !c ? ' <span class="tag ko">fiche supprimée depuis</span>' : ''}
        <div class="tablewrap"><table><thead><tr><th>Champ</th><th>Avant</th><th>Proposé</th></tr></thead><tbody>${lignes || '<tr><td colspan="3" class="small mut">Aucun champ changé (simple vérification)</td></tr>'}</tbody></table></div>
        <button class="btn sm" onclick="Contacts.trancher('${p.id}',true)">✓ Valider</button> <button class="btn sm ghost" onclick="Contacts.trancher('${p.id}',false)">✕ Refuser</button></div>`;
    }).join('')}</div>`;
  },
  trancher(id, ok) {
    const p = Contacts.props().find(x => x.id === id && x.statut === 'attente'); if (!p || !Contacts.estAdmin()) return;
    const u = D.users.find(x => x.id === p.par);
    if (ok) {
      const c0 = p.cid ? Contacts.get(p.cid) : null;
      if (p.cid && !c0) { p.statut = 'refusee'; save(); UI.toast('La fiche a été supprimée entre-temps', 'r'); return App.route(); }
      Contacts.appliquer(c0, p.vals, p.verif, p.comment, (u ? u.prenom + ' ' + u.nom : p.parNom) + ' (validé par ' + ME.prenom + ' ' + ME.nom + ')', p.date);
    }
    p.statut = ok ? 'validee' : 'refusee'; p.traite = { d: nowISO(), par: ME.id };
    save(); log('Contact utile : proposition ' + (ok ? 'validée' : 'refusée'), Contacts.titre(p.vals) + ' — ' + (p.parNom || ''));
    if (!Contacts.attente().length) Contacts.tab = 'liste';
    App.refresh();
  },
  /* retour d'un militant : seules ses propres propositions, s'il a le droit de modifier l'annuaire */
  pourRetour() { return Contacts.props().filter(p => p.par === ME.id && p.statut === 'attente'); },
  appliquerRetour(liste, exp, perms) {
    if (!perms.has('ann.modifier') || !Array.isArray(liste)) return 0;
    let n = 0;
    liste.forEach(p => {
      if (!p || !Contacts.ID.test(p.id || '') || typeof p.vals !== 'object' || Contacts.props().some(x => x.id === p.id)) return;
      const vals = {}; Contacts.CHAMPS.forEach(([k]) => { vals[k] = String((p.vals || {})[k] || '').slice(0, 600); });
      Contacts.props().push({ id: p.id, cid: Contacts.ID.test(p.cid || '') ? p.cid : '', vals, verif: !!p.verif, comment: String(p.comment || '').slice(0, 300), par: exp.id, parNom: exp.prenom + ' ' + exp.nom, date: typeof p.date === 'string' ? p.date.slice(0, 30) : nowISO(), statut: 'attente', avant: null });
      n++;
    });
    return n;
  },
  /* paquet d'équipe : l'annuaire validé ; les propositions encore en attente du membre restent sur son appareil */
  integrer(ct) {
    if (!ct || !Array.isArray(ct.lignes)) return;
    D.contacts = { lignes: ct.lignes.filter(c => c && Contacts.ID.test(c.id || '')), maj: ct.maj || null };
    const ids = new Set(D.contacts.lignes.map(c => c.id));
    D.contactsProp = Contacts.props().filter(p => p.statut === 'attente' && (!p.cid || ids.has(p.cid)));
  },

  /* ---------- export ---------- */
  exporter(fmt) {
    const l = Contacts.filtre(), d = todayISO();
    if (fmt === 'csv') {
      const cols = Contacts.CHAMPS.concat([['verifieLe', 'Vérifiée le'], ['verifiePar', 'Vérifiée par'], ['majLe', 'Modifiée le'], ['majPar', 'Modifiée par']]);
      const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const txt = '\uFEFF' + [cols.map(c => q(c[1])).join(';')].concat(l.map(c => cols.map(([k]) => q(c[k])).join(';'))).join('\r\n');
      download(`contacts_utiles_${d}.csv`, txt, 'text/csv;charset=utf-8');
    } else {
      const e = s => String(s || '').replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
      const out = l.map(c => {
        const fn = Contacts.full(c) ? Contacts.full(c) + ' (' + (c.fonction || '') + ' - ' + (c.entite || '') + ')' : (c.entite || '') + ' - ' + (c.fonction || c.service || '');
        const v = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + e(fn), 'N:' + (Contacts.full(c) ? e(c.nom) + ';' + e(c.prenom) : e(fn)) + ';;;', 'ORG:' + e(c.entite) + (c.service ? ';' + e(c.service) : '')];
        if (c.fonction) v.push('TITLE:' + e(c.fonction));
        String(c.email || '').split(/\s*;\s*/).filter(x => /@/.test(x)).forEach(x => v.push('EMAIL;TYPE=WORK,INTERNET:' + x));
        String(c.tel || '').split(/\s*[;/]\s*/).filter(x => /\d{2}/.test(x)).forEach(x => v.push('TEL;TYPE=WORK,VOICE:' + x));
        if (c.std) v.push('TEL;TYPE=WORK,MAIN:' + c.std);
        if (c.adresse) v.push('ADR;TYPE=WORK:;;' + e(c.adresse) + ';;;;France');
        v.push('CATEGORIES:Annuaire académie,' + e(c.cat));
        v.push('NOTE:' + e([c.uai ? 'UAI ' + c.uai : '', c.emailPres ? 'Courriel présumé (NON vérifié) : ' + c.emailPres : '', c.note, 'Source : ' + (c.source || ''), 'Validité de l\'information : ' + (c.validite || ''), c.verifieLe ? 'Vérifiée le ' + fmtDate(c.verifieLe) + (c.verifiePar ? ' par ' + c.verifiePar : '') : ''].filter(Boolean).join('\n')));
        v.push('END:VCARD'); return v.join('\r\n');
      });
      download(`contacts_utiles_${d}.vcf`, out.join('\r\n') + '\r\n', 'text/vcard;charset=utf-8');
    }
    log('Contacts utiles exportés', fmt.toUpperCase() + ' : ' + l.length + ' fiches');
  }
};
App.routes['contacts'] = () => Contacts.page();
