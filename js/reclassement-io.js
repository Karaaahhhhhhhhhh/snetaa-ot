/* =========================================================
   Reclassement : import / export d'une simulation et
   récapitulatif clair à remettre au collègue.
   Format texte (préparé avec Claude, compétence « dossier-conseil-syndical ») :
     === RECLASSEMENT ===
     ref: 2026-12-02-reprise-anciennete-q7m4   (même ref = mise à jour de la simulation)
     nom: DUPONT
     prenom: Marie
     nom_naissance: MARTIN
     mail: marie.dupont@exemple.fr
     telephone: 06 12 34 56 78
     mode: contractuel | laureat
     categorie: 1 | 2 | MD1 | MD2                (contractuel)
     recrutement: 15/09/2026                     (contractuel : 1er recrutement)
     indice: 415
     indice_justifie: oui | non
     corps: PLP · concours: externe · date_effet: 01/09/2027 · discipline: pro | generale   (lauréat)
     naissance: 18/11/1980 · naissance_justifiee: oui
     --- PÉRIODE
     du: 30/08/2012
     au: 23/02/2026
     nature: privé | contractuel | contractuel public non enseignant | AED | sous contrat | hors contrat | alternant | étranger | fonctionnaire A | fonctionnaire B | service national
     employeur: Crédit Mutuel, chargée de clientèle
     quotite: 100
     lien: oui                                   (activité privée en lien avec la discipline)
     origine: pièce | déclaré
     piece: Attestation employeur
     remarque: texte libre (motif de doute, quotité inconnue…)
     --- NOTES
     texte libre sur plusieurs lignes
     === FIN ===
   Accepte aussi le JSON {"type":"snetaa-reclassement","version":1,"simulations":[…]}.
   ========================================================= */
'use strict';
const ReclassIO = {
  CH: { ref: 'ref', nom: 'nom', prenom: 'prenom', nomnaissance: 'nomNaissance', mail: 'mail', email: 'mail', courriel: 'mail', telephone: 'tel', tel: 'tel', portable: 'tel', etablissement: 'etab', mode: 'mode', onglet: 'mode', categorie: 'categorie', recrutement: 'recrutement', daterecrutement: 'recrutement', indice: 'indice', indicejustifie: 'indiceJ', corps: 'corps', concours: 'concours', dateeffet: 'dateEffet', discipline: 'discipline', reglepriv: 'reglePrive', regleprive: 'reglePrive', naissance: 'naissance', datenaissance: 'naissance', naissancejustifiee: 'naissanceJ', notifieechelon: 'nEch', notifieannees: 'nA', notifiemois: 'nM', notifiejours: 'nJ', notifiedate: 'nDate', notes: 'notes' },
  CHP: { du: 'debut', debut: 'debut', au: 'fin', fin: 'fin', nature: 'nature', type: 'nature', employeur: 'employeur', fonction: 'employeur', quotite: 'quotite', lien: 'lien', origine: 'source', source: 'source', piece: 'piece', justificatif: 'piece', remarque: 'remarque', note: 'remarque', temps: 'temps', categorie: 'categorie', indice: 'indice' },
  oui(v) { return /^(oui|o|yes|true|1|x|vrai)$/i.test(String(v || '').trim()); },
  date(v) { return DossImp.dateISO(v); },
  nature(s) {
    const k = String(s || '').trim(); if (Reclass.TYPES.some(t => t[0] === k)) return k;
    s = norm(s);
    if (/altern/.test(s)) return 'contr_alt';
    if (/aed|aesh|avs|surveill|assistant|mi se/.test(s)) return 'aed';
    if (/hors contrat/.test(s)) return 'ens_prive_hc';
    if (/sous contrat|delegue|maitre aux/.test(s)) return 'ens_prive_sc';
    if (/etranger/.test(s)) return 'etranger';
    if (/fonctionnaire.*\ba\b|categorie a/.test(s)) return 'fonct_A';
    if (/fonctionnaire/.test(s)) return 'fonct_BC';
    if (/service national|militaire/.test(s)) return 'serv_nat';
    if (/non enseignant|autre fonction publique|etablissement public|collectivite|hopital|autre ministere/.test(s)) return 'contr_autre';
    if (/contractuel|vacataire|greta|enseignant/.test(s)) return 'contr_ens';
    return 'prive';
  },
  piece(s) { const n = norm(s); if (!n) return ''; return Reclass.PIECES.find(p => norm(p) === n) || Reclass.PIECES.find(p => norm(p).includes(n) || n.includes(norm(p))) || 'Autre pièce'; },
  lire(txt) {
    txt = String(txt || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
    if (/^[\[{]/.test(txt)) {
      const o = jsonSur(txt), l = Array.isArray(o) ? o : (o.simulations || [o]);
      return l.map(s => { const r = { periodes: [] }; Object.keys(s || {}).forEach(k => { const c = ReclassIO.CH[norm(k).replace(/ /g, '')]; if (c && typeof s[k] !== 'object') r[c] = String(s[k] == null ? '' : s[k]).trim(); });
        r.periodes = (s.periodes || []).map(x => { const p = {}; Object.keys(x || {}).forEach(k => { const c = ReclassIO.CHP[norm(k).replace(/ /g, '')]; if (c) p[c] = String(x[k] == null ? '' : x[k]).trim(); }); return p; }); return r; });
    }
    const l = [];
    txt.split(/^={3,}\s*RECLASSEMENT\s*={3,}\s*$/mi).slice(1).forEach(bloc => {
      bloc = bloc.split(/^={3,}\s*FIN\s*={3,}\s*$/mi)[0];
      const s = { periodes: [] }; let cur = null, notes = null;
      bloc.split('\n').forEach(li => {
        if (/^-{3,}\s*P[ÉE]RIODE/i.test(li)) { cur = {}; s.periodes.push(cur); notes = null; return; }
        if (/^-{3,}\s*NOTES?/i.test(li)) { notes = []; cur = null; s._notes = notes; return; }
        if (notes) { notes.push(li); return; }
        const r = li.match(/^\s*([A-Za-zÀ-ÿ _'-]+?)\s*:\s*(.*)$/); if (!r) return;
        const k = norm(r[1]).replace(/ /g, '');
        if (cur) { const c = ReclassIO.CHP[k]; if (c) cur[c] = r[2].trim(); }
        else { const c = ReclassIO.CH[k]; if (c) s[c] = r[2].trim(); }
      });
      if (s._notes) { s.notes = [s.notes, s._notes.join('\n').trim()].filter(Boolean).join('\n'); delete s._notes; }
      l.push(s);
    });
    return l;
  },
  /* fabrique un objet simulation à partir des champs lus */
  normaliser(s) {
    const mode = /contr|indice/i.test(s.mode || '') ? 'contr' : (/laur|titul|concours/i.test(s.mode || '') ? 'lau' : (s.recrutement || s.categorie ? 'contr' : 'lau'));
    const cat = String(s.categorie || '1').toUpperCase().replace(/\s/g, ''), cats = ['1', '2', 'MD1', 'MD2'];
    const periodes = (s.periodes || []).map(x => {
      const piece = ReclassIO.piece(x.piece), src = /pi[eè]ce|justifi|📎/i.test(x.source || '') || (!x.source && piece) ? 'piece' : 'declare';
      let rem = String(x.remarque || '').trim(); if (x.piece && piece === 'Autre pièce' && norm(x.piece) !== norm('Autre pièce')) rem = [rem, 'pièce : ' + x.piece].filter(Boolean).join(' · ');
      return { id: uid(), type: ReclassIO.nature(x.nature), employeur: String(x.employeur || '').trim(), debut: ReclassIO.date(x.debut), fin: ReclassIO.date(x.fin), quotite: Math.max(0, Math.min(100, num(x.quotite) || 100)), temps: /partiel/i.test(x.temps || '') ? 'partiel' : 'incomplet', categorie: /^[ABC]$/i.test(x.categorie || '') ? x.categorie.toUpperCase() : 'A', indice: String(x.indice || '').replace(/\D/g, ''), lien: ReclassIO.oui(x.lien), source: src, piece: src === 'piece' ? (piece || 'Autre pièce') : '', remarque: rem };
    }).filter(x => x.debut && x.fin && x.fin >= x.debut);
    const ref = norm(s.ref || '').replace(/ /g, '-').slice(0, 70);
    return {
      ref, nom: String(s.nom || '').trim(), prenom: String(s.prenom || '').trim(), mail: normEmail(s.mail), tel: normPhone(s.tel),
      sim: { id: ref ? ('rc_' + ref).replace(/[^A-Za-z0-9_.:-]/g, '-').slice(0, 80) : uid(), ref, pid: '', nomLibre: [String(s.nom || '').toUpperCase(), cap(s.prenom || '')].join(' ').trim(), mode,
        corps: ['PLP', 'CERT', 'PEPS', 'CPE', 'PE'].includes(String(s.corps || '').toUpperCase()) ? String(s.corps).toUpperCase() : 'PLP',
        concours: ['externe', 'interne', '3e', 'reserve', 'liste'].find(c => norm(s.concours || '').startsWith(norm(c))) || (/troisi/i.test(s.concours || '') ? '3e' : 'externe'),
        disciplinePro: !/gen/i.test(s.discipline || ''), dateNaissance: ReclassIO.date(s.naissance), srcNaissance: ReclassIO.oui(s.naissanceJ) ? 'piece' : 'declare',
        dateEffet: ReclassIO.date(s.dateEffet) || Reclass.anneeScol(), reglePrive: ['public', 'prorata', 'plein'].includes(s.reglePrive) ? s.reglePrive : 'public',
        indiceContr: String(s.indice || '').replace(/\D/g, ''), srcIndice: ReclassIO.oui(s.indiceJ) ? 'piece' : 'declare',
        notifie: { ech: String(s.nEch || '').replace(/\D/g, ''), a: s.nA || '', m: s.nM || '', j: s.nJ || '', date: ReclassIO.date(s.nDate), source: 'piece' },
        categorieContr: cats.includes(cat) ? cat : '1', dateRecrutement: ReclassIO.date(s.recrutement), periodes, notes: String(s.notes || '').trim(), cree: nowISO(), par: ME.id, importeLe: todayISO() }
    };
  },
  /* ---------- Import ---------- */
  async ouvrir(pid) {
    if (!can('adh.modifier')) return UI.toast('Droit « Modifier les fiches » nécessaire', 'r');
    const r = await UI.modal('Importer une simulation de reclassement', `<p class="small">Choisis le fichier <code>reclassement_….txt</code> préparé avec Claude <b>ou</b> colle son texte. La simulation est rangée sur la fiche du collègue (onglet Reclassement), avec ses périodes, leurs justificatifs et les remarques. Réimporter la même <code>ref</code> <b>remplace</b> la simulation existante.</p>
      <p><button class="btn sec" onclick="pickFile('.txt,.json,.md').then(f=>f&&readFile(f,'text')).then(t=>{if(t)document.getElementById('ri_t').value=t})">Choisir un fichier…</button></p>
      <div class="f"><textarea id="ri_t" data-nodictee="1" style="min-height:220px;font-family:monospace;font-size:.8rem" placeholder="=== RECLASSEMENT ===
nom: …
mode: contractuel
--- PÉRIODE
du: …
au: …
nature: privé
=== FIN ==="></textarea></div>`,
      [{ label: 'Annuler', value: null }, { label: 'Analyser', onClick: m => m.querySelector('#ri_t').value }], { wide: true });
    if (!r) return;
    let l; try { l = ReclassIO.lire(r).map(ReclassIO.normaliser).filter(x => x.sim.periodes.length || x.nom); } catch (e) { return UI.toast('Texte illisible : ' + e.message, 'r'); }
    if (!l.length) return UI.toast('Aucune simulation trouvée (il faut un bloc « === RECLASSEMENT === … === FIN === »)', 'r');
    ReclassIO._l = l.map(x => {
      const deja = (D.reclassements || []).find(y => y.id === x.sim.id), c = DossImp.candidats(x), forcee = pid && P.get(pid);
      return { x, c, deja, choix: forcee ? pid : deja && deja.pid ? deja.pid : (c.length && (c.length === 1 || c[0].s > c[1].s) && c[0].s >= 6 ? c[0].p.id : '') };
    });
    ReclassIO.apercu();
  },
  opts(y) {
    const vus = new Set(), o = [];
    const opt = (p, info) => { if (!p || vus.has(p.id)) return; vus.add(p.id); o.push(`<option value="${p.id}" ${y.choix === p.id ? 'selected' : ''}>${esc(P.full(p))} — ${esc(REF.categories[p.categorie] || p.categorie)}${P.etab(p) ? ' · ' + esc(P.etab(p)) : ''}${info ? ' (' + esc(info) + ')' : ''}</option>`); };
    y.c.forEach(({ p, r }) => opt(p, r)); (y.trouves || []).forEach(p => opt(p, 'recherche')); if (y.choix) opt(P.get(y.choix), '');
    return `<option value="" ${!y.choix ? 'selected' : ''}>— sans fiche (nom libre : ${esc(y.x.sim.nomLibre || '?')}) —</option>${o.join('')}`;
  },
  chercher(i, q) {
    const y = ReclassIO._l[i]; q = norm(q); y.trouves = q.length < 2 ? [] : P.visibles().filter(p => p.categorie !== 'externe' && norm(P.full(p) + ' ' + (p.nomNaissance || '') + ' ' + (p.email || '') + ' ' + P.etab(p)).includes(q)).slice(0, 15);
    const s = document.getElementById('ri_s' + i); if (s) s.innerHTML = ReclassIO.opts(y);
  },
  resume(d) {
    if (d.mode === 'contr') { const A = Reclass.calcContr(d, true), B = Reclass.calcContr(d, false); if (B.erreur) return B.erreur; return `pièces seules : niveau ${A.niveau} (IM ${ReclassIO.imC(A)}) · avec déclarations : niveau ${B.niveau} (IM ${ReclassIO.imC(B)})`; }
    const A = Reclass.calc(d, true), B = Reclass.calc(d, false); if (B.erreur) return B.erreur;
    return `pièces seules : ${A.final.ech}e échelon (IM ${A.final.im}) · avec déclarations : ${B.final.ech}e échelon (IM ${B.final.im})`;
  },
  imC(r) { return r.md ? r.im : r.im5; },
  apercu() {
    const l = ReclassIO._l;
    UI.modal(plural(l.length, 'simulation') + ' à importer', l.map((y, i) => {
      const d = y.x.sim, nP = d.periodes.filter(p => p.source === 'piece').length;
      return `<div class="card" style="margin:.4rem 0"><div><b>${esc(d.nomLibre || 'Sans nom')}</b> <span class="tag v">${d.mode === 'contr' ? 'Indice de contractuel' : 'Classement de lauréat'}</span> ${y.deja ? '<span class="tag w">déjà importée : sera remplacée</span>' : ''}</div>
        <div class="small mut">${plural(d.periodes.length, 'période')} dont ${nP} justifiée(s) par une pièce${d.mode === 'contr' ? ` · recrutement le ${fmtDate(d.dateRecrutement) || '?'} · indice actuel ${esc(d.indiceContr || '?')}` : ` · effet au ${fmtDate(d.dateEffet)}`}</div>
        <div class="small" style="margin-top:.2rem">Estimation : <b>${esc(ReclassIO.resume(d))}</b></div>
        <div class="frow" style="margin-top:.3rem"><div class="f" style="flex:2"><label>Fiche du collègue</label><select id="ri_s${i}" onchange="ReclassIO._l[${i}].choix=this.value">${ReclassIO.opts(y)}</select></div>
        <div class="f"><label>Chercher une autre fiche</label><input placeholder="nom, mail, établissement…" oninput="ReclassIO.chercher(${i},this.value)"></div></div>
        <details><summary class="small">Voir les périodes</summary><div class="tablewrap"><table><thead><tr><th>Nature</th><th>Employeur / fonction</th><th>Période</th><th>Quotité</th><th>Origine</th></tr></thead><tbody>${d.periodes.map(p => `<tr><td class="small">${esc(Reclass.court(p.type))}${p.lien ? ' · lien' : ''}</td><td class="small">${esc(p.employeur)}${p.remarque ? `<br><i class="mut">${esc(p.remarque)}</i>` : ''}</td><td class="small nowrap">${fmtDate(p.debut)} → ${fmtDate(p.fin)}</td><td class="small">${p.quotite} %</td><td class="small">${p.source === 'piece' ? '📎 ' + esc(p.piece) : '🗣 déclaré'}</td></tr>`).join('')}</tbody></table></div></details></div>`;
    }).join('') + '<p class="small mut">Les simulations restent sur cet appareil et dans la sauvegarde chiffrée ; elles ne sont pas transmises aux membres de l\'équipe.</p>',
      [{ label: 'Annuler' }, { label: 'Importer', onClick: () => ReclassIO.importer() }], { wide: true });
  },
  importer() {
    D.reclassements = D.reclassements || []; let n = 0, dernier = null;
    ReclassIO._l.forEach(y => {
      const d = JSON.parse(JSON.stringify(y.x.sim)); d.pid = y.choix && P.get(y.choix) ? y.choix : '';
      if (y.deja) { d.cree = y.deja.cree || d.cree; d.par = y.deja.par || d.par; }
      d.maj = nowISO(); d.majPar = ME.id; d.resume = Reclass.resumeDe(d);
      const i = D.reclassements.findIndex(x => x.id === d.id); if (i >= 0) D.reclassements[i] = d; else D.reclassements.push(d);
      log('Simulation de reclassement importée', Reclass.nom(d)); n++; dernier = d;
    });
    save(); UI.toast(plural(n, 'simulation importée', 'simulations importées'), 'g');
    if (n === 1 && dernier) Reclass.ouvrir(dernier.id); else App.route();
  },
  /* ---------- Export (même format, pour reprendre la simulation ailleurs ou avec Claude) ---------- */
  texte(d) {
    const p = d.pid ? P.get(d.pid) : null, L = ['=== RECLASSEMENT ==='], o = (k, v) => { if (v !== '' && v != null) L.push(k + ': ' + v); };
    o('ref', d.ref || d.id); o('nom', p ? p.nom : (d.nomLibre || '').split(' ')[0]); o('prenom', p ? p.prenom : (d.nomLibre || '').split(' ').slice(1).join(' ')); if (p) { o('nom_naissance', p.nomNaissance || ''); o('mail', p.email || ''); o('telephone', mobileDe(p) || ''); }
    o('mode', d.mode === 'contr' ? 'contractuel' : 'laureat');
    if (d.mode === 'contr') { o('categorie', d.categorieContr); o('recrutement', fmtDate(d.dateRecrutement)); }
    else { o('corps', d.corps); o('concours', d.concours); o('date_effet', fmtDate(d.dateEffet)); o('discipline', d.disciplinePro ? 'pro' : 'generale'); o('regle_prive', d.reglePrive); if (d.notifie && d.notifie.ech) { o('notifie_echelon', d.notifie.ech); o('notifie_annees', d.notifie.a); o('notifie_mois', d.notifie.m); o('notifie_jours', d.notifie.j); o('notifie_date', fmtDate(d.notifie.date)); } }
    o('indice', d.indiceContr); if (d.indiceContr) o('indice_justifie', d.srcIndice === 'piece' ? 'oui' : 'non');
    o('naissance', fmtDate(d.dateNaissance)); if (d.dateNaissance) o('naissance_justifiee', d.srcNaissance === 'piece' ? 'oui' : 'non');
    (d.periodes || []).forEach(x => { L.push('--- PÉRIODE'); o('du', fmtDate(x.debut)); o('au', fmtDate(x.fin)); o('nature', x.type); o('employeur', x.employeur); o('quotite', x.quotite || 100); if (x.type === 'prive') o('lien', x.lien ? 'oui' : 'non'); if (x.temps === 'partiel') o('temps', 'partiel'); if (x.type === 'contr_autre') o('categorie', x.categorie || 'A'); if (x.type === 'fonct_A') o('indice', x.indice); o('origine', x.source === 'piece' ? 'pièce' : 'déclaré'); if (x.source === 'piece') o('piece', x.piece); o('remarque', x.remarque); });
    if (d.notes) { L.push('--- NOTES'); L.push(d.notes); }
    L.push('=== FIN ==='); return L.join('\n') + '\n';
  },
  exporter() { const d = Reclass.cur; if (!d) return; Reclass.figerMode(); download('reclassement_' + todayISO() + '.txt', ReclassIO.texte(d), 'text/plain;charset=utf-8'); },

  /* ---------- Récapitulatif pour le collègue ---------- */
  /* une ligne lisible par période : durée, prise en compte, durée retenue, justificatif */
  lignes(d, B) {
    const contr = d.mode === 'contr';
    return (d.periodes || []).slice().sort((a, b) => (a.debut || '').localeCompare(b.debut || '')).map(x => {
      const L = { x, brut: 0, retenu: 0, taux: '', pourquoi: '' };
      if (contr) {
        const dr = d.dateRecrutement, fin = x.fin >= dr ? Reclass.veille(dr) : x.fin;
        if (!dr || x.debut >= dr) { L.pourquoi = 'période postérieure au recrutement (comptera pour les réévaluations)'; return L; }
        L.brut = Reclass.j(x.debut, Reclass.lendemain(fin)); L.retenu = B.ret[x.id] || 0;
        const c = Reclass.contrCoef(x); L.taux = c === 1 ? '100 %' : c ? '2/3' : 'non retenue';
        if (!c) L.pourquoi = x.type === 'prive' ? 'sans rapport retenu avec la discipline enseignée' : 'non prise en compte par la grille';
        else if (Number(x.quotite || 100) < 100) L.pourquoi = 'au prorata de la quotité (' + x.quotite + ' %)';
        const theorique = L.brut * c * Math.min(100, Number(x.quotite || 100)) / 100;
        if (c && L.retenu + 1 < theorique) L.pourquoi = [L.pourquoi, 'en partie déjà comptée par une autre période (chevauchement)'].filter(Boolean).join(' ; ');
      } else {
        const l = B.lignes.find(y => y.per.id === x.id) || {}; L.brut = l.brut || 0; L.retenu = l.retenu || 0; L.taux = l.exclue ? 'non retenue' : (l.taux || 'non retenue');
        L.pourquoi = l.exclue || (l.note || []).join(' ; ');
        if (l.groupe) L.pourquoi = [L.pourquoi, 'reprise calculée sur l\'ensemble des services contractuels'].filter(Boolean).join(' ; ');
      }
      return L;
    });
  },
  defautEtapes(d) {
    const tel = (D.meta.syndicat || {}).tel || '', mail = (D.meta.syndicat || {}).mail || '';
    return d.mode === 'contr' ? [
      'Demandez par écrit au rectorat (votre gestionnaire) le réexamen de votre classement, si ce n\'est pas déjà fait. Gardez une copie datée.',
      'Envoyez les justificatifs marqués « à fournir » dès que le rectorat les demande.',
      'Sans réponse sous deux mois, ou en cas de refus : la contestation d\'une décision sur la rémunération passe d\'abord par le médiateur académique, dans un délai de deux mois. Nous vous accompagnons.',
      'Tenez-nous informés de chaque réponse' + (mail ? ' : ' + mail : '') + (tel ? ' · ' + tel : '') + '.'
    ].join('\n') : [
      'Comparez cette estimation avec l\'arrêté de classement du rectorat.',
      'Si votre classement est inférieur, vous pouvez en demander la révision par écrit, avec les justificatifs : le délai de recours est de deux mois à compter de la notification de l\'arrêté.',
      'Envoyez les justificatifs marqués « à fournir ».',
      'Tenez-nous informés de chaque réponse' + (mail ? ' : ' + mail : '') + (tel ? ' · ' + tel : '') + '.'
    ].join('\n');
  },
  async recap() {
    const d = Reclass.cur; if (!d) return; Reclass.figerMode();
    const B = d.mode === 'contr' ? Reclass.calcContr(d, false) : Reclass.calc(d, false); if (B.erreur) return UI.toast(B.erreur, 'r');
    const r = await UI.modal('Récapitulatif pour le collègue', `<p class="small">Document clair, à remettre ou à envoyer au collègue (PDF via « Enregistrer au format PDF » à l'impression). Il ne contient ni tes notes ni les remarques internes des périodes.</p>
      <div class="f"><label>Prochaines étapes (une par ligne)</label><textarea id="rr_e" style="min-height:130px">${esc(d.recapEtapes || ReclassIO.defautEtapes(d))}</textarea></div>
      <div class="frow"><label class="chk"><input type="checkbox" id="rr_m" checked> Afficher les montants (gain brut mensuel estimé)</label>
      <label class="chk"><input type="checkbox" id="rr_n" checked> Montrer les périodes non retenues et pourquoi</label></div>`,
      [{ label: 'Annuler', value: null }, { label: '📋 Copier un résumé (mail)', onClick: m => ({ etapes: m.querySelector('#rr_e').value, montants: m.querySelector('#rr_m').checked, non: m.querySelector('#rr_n').checked, copier: true }) }, { label: '📄 Récapitulatif PDF', onClick: m => ({ etapes: m.querySelector('#rr_e').value, montants: m.querySelector('#rr_m').checked, non: m.querySelector('#rr_n').checked }) }], { wide: true });
    if (!r) return;
    d.recapEtapes = r.etapes.trim() === ReclassIO.defautEtapes(d).trim() ? '' : r.etapes;
    if (r.copier) return copyText(ReclassIO.resumeTexte(d, r));
    ReclassIO.imprimerRecap(d, r);
  },
  /* chiffres clés communs au PDF et au résumé texte */
  chiffres(d) {
    const contr = d.mode === 'contr', A = contr ? Reclass.calcContr(d, true) : Reclass.calc(d, true), B = contr ? Reclass.calcContr(d, false) : Reclass.calc(d, false);
    const act = Number(d.indiceContr || 0);
    if (contr) {
      const g = Reclass.GRILLE[B.cat], md = B.md, imN = n => md ? g[n - 1] : g[n - 1] + 5;
      let nivAct = 0; if (act) for (let n = 3; n <= g.length; n++) if (imN(n) <= act) nivAct = n;
      return { contr, A, B, act, nivAct, imA: ReclassIO.imC(A), imB: ReclassIO.imC(B), imN, gainA: act ? (ReclassIO.imC(A) - act) * Reclass.POINT : 0, gainB: act ? (ReclassIO.imC(B) - act) * Reclass.POINT : 0 };
    }
    const n = d.notifie || {}, imNot = n.ech ? Reclass.IM[Number(n.ech) - 1] : 0;
    return { contr, A, B, act: imNot, imA: A.final.im, imB: B.final.im, gainA: imNot ? (A.final.im - imNot) * Reclass.POINT : 0, gainB: imNot ? (B.final.im - imNot) * Reclass.POINT : 0 };
  },
  aFournir(d) { return (d.periodes || []).filter(x => x.source !== 'piece').map(x => ({ x, quoi: Reclass.pieceConseillee(x.type) })); },
  resumeTexte(d, o) {
    const C = ReclassIO.chiffres(d), p = d.pid ? P.get(d.pid) : null, L = [];
    L.push('Estimation de votre ' + (C.contr ? 'classement de contractuel·le' : 'classement') + ' — SNETAA-FO Orléans-Tours, ' + fmtDate(todayISO()));
    L.push('');
    if (C.contr) {
      if (C.act) L.push('Aujourd\'hui : indice majoré ' + C.act + (C.nivAct ? ' (niveau ' + C.nivAct + ')' : '') + '.');
      L.push('Avec les justificatifs déjà fournis : niveau ' + C.A.niveau + ', indice majoré ' + C.imA + (o.montants && C.act && C.gainA > 0 ? ', soit environ ' + fmtEUR(C.gainA) + ' brut de plus par mois' : '') + '.');
      if (C.B.niveau !== C.A.niveau) L.push('Si toutes vos expériences déclarées sont justifiées : niveau ' + C.B.niveau + ', indice majoré ' + C.imB + (o.montants && C.act && C.gainB > 0 ? ', soit environ ' + fmtEUR(C.gainB) + ' brut de plus par mois' : '') + '.');
      L.push('Expérience prise en compte : ' + Reclass.amj(C.B.total) + '.');
    } else {
      L.push('Avec les justificatifs déjà fournis : ' + C.A.final.ech + 'e échelon, indice majoré ' + C.imA + '.');
      if (C.B.final.ech !== C.A.final.ech) L.push('Si toutes vos déclarations sont justifiées : ' + C.B.final.ech + 'e échelon, indice majoré ' + C.imB + '.');
    }
    L.push(''); L.push('Vos expériences :');
    ReclassIO.lignes(d, C.B).filter(l => o.non || l.retenu > 0).forEach(l => L.push('- ' + fmtDate(l.x.debut) + ' → ' + fmtDate(l.x.fin) + ' · ' + (l.x.employeur || Reclass.court(l.x.type)) + ' : ' + (l.retenu > 0 ? Reclass.amj(l.retenu) + ' retenus (' + l.taux + ')' : 'non retenue') + (l.pourquoi ? ' — ' + l.pourquoi : '') + (l.x.source === 'piece' ? '' : ' [justificatif à fournir]')));
    const af = ReclassIO.aFournir(d); if (af.length) { L.push(''); L.push('Justificatifs à fournir :'); af.forEach(a => L.push('- ' + (a.x.employeur || Reclass.court(a.x.type)) + ' (' + fmtDate(a.x.debut) + ' → ' + fmtDate(a.x.fin) + ') : ' + a.quoi)); }
    const et = String(o.etapes || '').split('\n').map(s => s.trim()).filter(Boolean); if (et.length) { L.push(''); L.push('Prochaines étapes :'); et.forEach((s, i) => L.push((i + 1) + '. ' + s)); }
    L.push(''); L.push('Il s\'agit d\'une estimation établie d\'après les règles en vigueur et les informations transmises : elle n\'engage pas l\'administration. Seule la décision du rectorat fait foi.');
    return L.join('\n');
  },
  imprimerRecap(d, o) {
    const C = ReclassIO.chiffres(d), p = d.pid ? P.get(d.pid) : null, nom = Reclass.nom(d), sy = D.meta.syndicat || {};
    const lignes = ReclassIO.lignes(d, C.B), af = ReclassIO.aFournir(d), et = String(o.etapes || '').split('\n').map(s => s.trim()).filter(Boolean);
    const eur = v => v > 0 ? '+ ' + fmtEUR(v).replace(/\s/g, ' ') : '';
    let tuiles, echelle = '';
    if (C.contr) {
      tuiles = `<div class="k"><div class="ic">📍</div><div class="v">${C.act || '—'}</div><div class="l">Votre indice aujourd'hui${C.nivAct ? ' · niveau ' + C.nivAct : ''}</div></div>
        <div class="k g"><div class="ic">📎</div><div class="v">${C.imA}</div><div class="l">Estimation avec les justificatifs fournis · niveau ${C.A.niveau}${o.montants && C.gainA > 0 ? `<br><b class="nw">${eur(C.gainA)} brut/mois</b>` : ''}</div></div>
        ${C.B.niveau !== C.A.niveau ? `<div class="k"><div class="ic">🗂</div><div class="v">${C.imB}</div><div class="l">Si toutes vos expériences sont justifiées · niveau ${C.B.niveau}${o.montants && C.gainB > 0 ? `<br><b class="nw">${eur(C.gainB)} brut/mois</b>` : ''}</div></div>` : ''}`;
      const hi = Math.min(Reclass.NIVMAX[C.B.cat], Math.max(C.B.niveau + 1, (C.nivAct || 3) + 4, 8));
      echelle = `<div class="echelle">${Array.from({ length: hi - 2 }, (_, i) => i + 3).map(n => `<div class="niv${n === C.nivAct ? ' act' : ''}${n === C.A.niveau ? ' estA' : ''}${n === C.B.niveau ? ' estB' : ''}"><div class="nn">niveau ${n}</div><div class="im">IM ${C.imN(n)}</div><div class="ex">${n === 3 ? '0 à 2 ans' : (2 + 3 * (n - 4)) + ' à ' + (5 + 3 * (n - 4)) + ' ans'}</div>${n === C.nivAct ? '<div class="m1">vous êtes ici</div>' : ''}${n === C.B.niveau ? '<div class="m2">estimation</div>' : (n === C.A.niveau ? '<div class="m2">estimation</div>' : '')}</div>`).join('')}</div>
        <p class="m">Niveaux de la grille académique des contractuels (1re catégorie : grille du 25/10/2017, indices actuels). On monte d'un niveau par tranche de 3 ans d'expérience reprise.</p>`;
    } else {
      tuiles = `${C.act ? `<div class="k"><div class="ic">📍</div><div class="v">${d.notifie.ech}<sup>e</sup></div><div class="l">Échelon notifié · IM ${C.act}</div></div>` : ''}
        <div class="k g"><div class="ic">📎</div><div class="v">${C.A.final.ech}<sup>e</sup></div><div class="l">Estimation avec les justificatifs fournis · IM ${C.imA}${o.montants && C.gainA > 0 ? `<br><b class="nw">${eur(C.gainA)} brut/mois</b>` : ''}</div></div>
        ${C.B.final.ech !== C.A.final.ech ? `<div class="k"><div class="ic">🗂</div><div class="v">${C.B.final.ech}<sup>e</sup></div><div class="l">Si toutes vos déclarations sont justifiées · IM ${C.imB}</div></div>` : ''}`;
    }
    const tab = lignes.filter(l => o.non || l.retenu > 0).map(l => `<tr class="${l.retenu > 0 ? '' : 'non'}"><td class="nw">${fmtDate(l.x.debut)}<br>→ ${fmtDate(l.x.fin)}</td><td><b>${esc(l.x.employeur || Reclass.court(l.x.type))}</b><br><span class="m">${esc(Reclass.court(l.x.type))}${Number(l.x.quotite || 100) < 100 ? ' · ' + esc(l.x.quotite) + ' %' : ''}</span></td><td>${esc(Reclass.amj(l.brut))}</td><td>${l.retenu > 0 ? `<span class="pill ok">✔ ${esc(l.taux)}</span>` : '<span class="pill ko">✖ non retenue</span>'}${l.pourquoi ? `<div class="m">${esc(l.pourquoi)}</div>` : ''}</td><td><b>${l.retenu > 0 ? esc(Reclass.amj(l.retenu)) : '—'}</b></td><td>${l.x.source === 'piece' ? '<span class="pill ok">✔ fourni</span>' : '<span class="pill w">⚠ à fournir</span>'}</td></tr>`).join('');
    const html = `<div class="rp recap"><div class="tete"><img src="img/logo-snetaa.png" alt=""><div><div class="t1">${C.contr ? 'Votre classement de contractuel·le : notre estimation' : 'Votre classement : notre estimation'}</div><div class="t2">${esc(nom)}</div><div class="t3">${C.contr ? 'Recrutement le ' + fmtDate(d.dateRecrutement) : esc(d.corps) + ' · effet au ' + fmtDate(d.dateEffet)} · établi le ${fmtDate(todayISO())} par le SNETAA-FO Orléans-Tours</div></div></div>
      <h2>📊 En bref</h2><div class="kpis">${tuiles}</div>${echelle}
      <p class="cle">Expérience reprise dans notre calcul : <b>${esc(Reclass.amj(C.B.total))}</b>${C.contr ? ' (100 % pour l\'enseignement, 2/3 pour une expérience professionnelle en lien avec la discipline enseignée, au prorata de la quotité)' : ''}.</p>
      <h2>🧾 Vos expériences, une par une</h2>
      <table class="liste"><thead><tr><th style="width:16%">Période</th><th>Employeur / fonction</th><th style="width:12%">Durée</th><th style="width:23%">Prise en compte</th><th style="width:12%">Durée retenue</th><th style="width:12%">Justificatif</th></tr></thead><tbody>${tab || '<tr><td colspan="6">Aucune période</td></tr>'}</tbody></table>
      ${af.length ? `<div class="bloc"><h2>📎 Justificatifs à réunir</h2><ul class="coches">${af.map(a => `<li>☐ <b>${esc(a.x.employeur || Reclass.court(a.x.type))}</b> <span class="nw">(${fmtDate(a.x.debut)} → ${fmtDate(a.x.fin)})</span> : ${esc(a.quoi)}</li>`).join('')}</ul></div>` : '<p class="cle">✔ Toutes les périodes sont justifiées.</p>'}
      ${et.length ? `<div class="bloc"><h2>➡ Prochaines étapes</h2><ol class="etapes">${et.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
      <div class="alerte">⚠ Estimation établie d'après les règles en vigueur et les informations que vous nous avez transmises. Elle n'engage pas l'administration : seule la décision du rectorat fait foi.</div>
      <div class="pied">SNETAA-FO Orléans-Tours${sy.mail ? ' · <span class="nw">' + esc(sy.mail) + '</span>' : ''}${sy.tel ? ' · <span class="nw">' + esc(sy.tel) + '</span>' : ''} · Le syndicat de l'enseignement professionnel</div></div>`;
    let z = $('#printzone'); if (!z) { z = document.createElement('div'); z.id = 'printzone'; document.body.appendChild(z); }
    z.innerHTML = html; document.body.classList.add('printing');
    const titre = document.title; document.title = 'Recapitulatif_classement_' + todayISO();
    const fin = () => { document.body.classList.remove('printing'); z.innerHTML = ''; document.title = titre; window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    const im = z.querySelector('img'); const go = () => setTimeout(() => window.print(), 150);
    if (im && !im.complete) { im.onload = go; im.onerror = go; } else go();
    if (p) log('Récapitulatif de reclassement édité', P.full(p));
  }
};
if (typeof module !== 'undefined') module.exports = ReclassIO;
