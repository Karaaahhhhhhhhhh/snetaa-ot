/* =========================================================
   Compte rendu de suivi d'un adhérent, d'un sympathisant ou d'un militant (PDF)
   Rassemble sur un document imprimable tous les éléments du dossier :
   identité, coordonnées, situation professionnelle, adhésion, mandats,
   interventions suivies (étapes et pièces), messages archivés, mutations,
   reclassements, notes. L'utilisateur choisit les parties et les interventions.
   ========================================================= */
'use strict';
const CR = {
  PARTIES: [
    ['coord', 'Coordonnées'],
    ['pro', 'Situation professionnelle et affectation(s)'],
    ['adh', 'Adhésion et cotisations'],
    ['mand', 'Mandats'],
    ['interv', 'Interventions suivies (dossiers, étapes)'],
    ['pdoss', 'Pièces justificatives du dossier'],
    ['msg', 'Messages archivés et contacts'],
    ['mut', 'Mutations'],
    ['recl', 'Reclassements'],
    ['notes', 'Notes de la fiche']
  ],
  hist() { return can('adh.historique'); },
  /* parties disponibles pour cette fiche (on ne propose pas une partie vide) */
  dispo(p) {
    const n = {
      coord: true, pro: true, adh: true,
      mand: (p.mandats || []).length > 0,
      interv: CR.hist() && (p.interventions || []).length > 0,
      pdoss: CR.hist() && (p.piecesDossier || []).length > 0,
      msg: CR.hist() && ((p.messages || []).length + ((p.vote && p.vote.contacts) || []).length) > 0,
      mut: (p.mutations || []).length > 0,
      recl: (D.reclassements || []).some(x => x.pid === p.id),
      notes: !!p.notes
    };
    return CR.PARTIES.filter(([k]) => n[k]);
  },
  ouvrir(pid) {
    const p = P.get(pid); if (!p) return;
    const parts = CR.dispo(p);
    const iv = CR.hist() ? (p.interventions || []).slice().sort((a, b) => (Interv.ouverte(b) - Interv.ouverte(a)) || (Interv.derniere(a) < Interv.derniere(b) ? 1 : -1)) : [];
    const html = `<p class="small">Le compte rendu rassemble les éléments du dossier de <b>${esc(P.full(p))}</b> dans un document imprimable. Dans la fenêtre d'impression, choisis <b>« Enregistrer au format PDF »</b>.</p>
      <h3 style="margin:.6rem 0 .3rem">Parties à inclure</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:.15rem .8rem">${parts.map(([k, l]) => `<label class="chk"><input type="checkbox" class="cr_p" value="${k}" checked> ${esc(l)}</label>`).join('')}</div>
      ${iv.length ? `<h3 style="margin:.8rem 0 .3rem">Interventions à inclure</h3>
        <div class="toolbar" style="gap:.3rem;margin-bottom:.3rem"><button class="btn sm sec" onclick="CR.coche(null)">Toutes</button><button class="btn sm sec" onclick="CR.coche('ouv')">En cours seulement</button><button class="btn sm sec" onclick="CR.coche('aucune')">Aucune</button></div>
        <div style="max-height:30vh;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:.3rem .5rem">${iv.map(i => `<label class="chk" style="display:flex;gap:.4rem;align-items:flex-start;margin:.2rem 0"><input type="checkbox" class="cr_i" value="${esc(i.id)}" data-ouv="${Interv.ouverte(i) ? 1 : ''}" checked><span><span class="tag ${Interv.ouverte(i) ? 'w' : 'ok'}">${Interv.ouverte(i) ? 'En cours' : 'Clôturée'}</span> <b>${esc(i.objet || i.type || 'Intervention')}</b> <span class="small mut">contact le ${fmtDate(i.date)} · ${plural(Interv.etapes(i).length, 'étape')}</span></span></label>`).join('')}</div>` : ''}
      <h3 style="margin:.8rem 0 .3rem">Options</h3>
      <label class="chk"><input type="checkbox" id="cr_pj" checked> Joindre les pièces (captures d'écran, contenu des mails)</label><br>
      <label class="chk"><input type="checkbox" id="cr_conf" checked> Mention « Document interne et confidentiel »</label>
      <div class="card" style="margin-top:.6rem;padding:.5rem .7rem;border-left:4px solid #601080"><label class="chk" style="font-weight:600"><input type="checkbox" id="cr_anon" onchange="CR.anonMaj()"> 🕶 Anonymiser le document</label>
        <div class="small mut" id="cr_anon_d" style="margin:.2rem 0 0 1.6rem">Remplace le nom et le prénom du collègue par « le collègue », retire ses coordonnées, son n° d'adhérent, sa date de naissance et le nom de son établissement (seul le département reste), masque les adresses mail et les numéros de téléphone dans tous les textes, et ne reproduit pas les captures d'écran (elles peuvent montrer des noms).</div>
        <div class="alert w small" id="cr_anon_w" style="display:none;margin:.4rem 0 0">Les noms d'autres personnes cités dans les textes (chef d'établissement, collègues…) ne peuvent pas être repérés automatiquement : relis le PDF avant de le transmettre.</div></div>`;
    UI.modal('Compte rendu de suivi (PDF)', html, [
      { label: 'Annuler' },
      { label: '📄 Créer le PDF', onClick: m => {
        const o = { parties: $$('.cr_p', m).filter(c => c.checked).map(c => c.value), interv: $$('.cr_i', m).filter(c => c.checked).map(c => c.value), pj: $('#cr_pj', m).checked, conf: $('#cr_conf', m).checked, anon: $('#cr_anon', m).checked };
        if (o.anon) { o.parties = o.parties.filter(k => k !== 'coord'); }
        if (!o.parties.length) { UI.toast('Coche au moins une partie', 'r'); return false; }
        setTimeout(() => CR.imprimer(pid, o), 50);
      } }
    ], { wide: true });
  },
  anonMaj() {
    const on = $('#cr_anon').checked, c = $('#modal .cr_p[value="coord"]');
    if (c) { c.checked = !on; c.disabled = on; }
    $('#cr_anon_w').style.display = on ? '' : 'none';
  },
  /* jetons à masquer : nom(s), prénom(s), parties locales des adresses mail */
  jetons(p) {
    const l = [p.nom, p.prenom, p.nomNaissance, ...(p.nomsAutres || []), ...(p.prenomsAutres || [])]
      .flatMap(x => String(x || '').split(/[\s\-']+/)).map(x => x.trim()).filter(x => x.length >= 2);
    return Array.from(new Set(l)).sort((a, b) => b.length - a.length);
  },
  masquer(txt, jet) {
    let t = String(txt || '');
    t = t.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[adresse mail masquée]');
    t = t.replace(/(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g, '[téléphone masqué]');
    jet.forEach(j => { const r = new RegExp('(^|[^\\p{L}])' + j.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'giu'); t = t.replace(r, '$1[X]'); });
    return t.replace(/\[X\](\s+\[X\])+/g, '[X]');
  },
  /* passe sur tout le texte du document une fois construit */
  anonymiser(z, p) {
    const jet = CR.jetons(p), w = document.createTreeWalker(z, NodeFilter.SHOW_TEXT); let n; const l = [];
    while ((n = w.nextNode())) l.push(n);
    l.forEach(x => { const v = CR.masquer(x.nodeValue, jet); if (v !== x.nodeValue) x.nodeValue = v; });
    $$('img', z).forEach(i => i.setAttribute('alt', ''));
  },
  coche(mode) { $$('#modal .cr_i').forEach(c => { c.checked = mode === null ? true : mode === 'ouv' ? !!c.dataset.ouv : false; }); },

  /* ---------- construction du document ---------- */
  depLib(p) { const d = P.dep(p); return d ? (REF.departements[d] || '') + ' (' + d + ')' : ''; },
  mandLib(m, o) { return o && o.anon ? (Mandats.type(m.type)[1] || 'Mandat') : Mandats.libelle(m); },
  kv(l) { const r = l.filter(x => x[1]); return r.length ? `<table class="mini kvt">${r.map(([a, b]) => `<tr><td class="kl">${esc(a)}</td><td>${b}</td></tr>`).join('')}</table>` : '<p class="m">Non renseigné.</p>'; },
  canal(c) { return (REF.canaux.find(x => x[0] === c) || ['', c || ''])[1]; },
  pieces(l, pj) {
    if (!l || !l.length) return '';
    if (!pj) return `<div class="m">${plural(l.length, 'pièce jointe', 'pièces jointes')} (non reproduites)</div>`;
    const im = l.filter(x => x.type === 'image'), au = l.filter(x => x.type !== 'image');
    if (pj === 'sansimages' && im.length) return `<div class="m">${plural(im.length, 'capture d\'écran non reproduite', 'captures d\'écran non reproduites')} (anonymisation)</div>` + CR.pieces(au, true);
    return (im.length ? `<div class="pjs">${im.map(x => `<img class="pj" src="${fichierSur(x.data)}" alt="${esc(x.nom || '')}">`).join('')}</div>` : '')
      + au.map(x => x.type === 'mail'
        ? `<div class="mailpj"><b>✉ ${esc(x.objet || x.nom || 'Mail')}</b>${x.de ? ' — de ' + esc(x.de) : ''}${x.a ? ' — à ' + esc(x.a) : ''}${x.date ? ' — ' + esc(/^\d{4}-\d{2}-\d{2}$/.test(x.date) ? fmtDate(x.date) : fmtDT(x.date)) : ''}<div class="txt">${esc(x.texte || '')}</div></div>`
        : `<div class="m">📎 ${esc(x.nom || 'fichier joint')} (fichier joint, non reproduit)</div>`).join('');
  },
  html(p, o) {
    const has = k => o.parties.includes(k);
    const st = STATUT(p.statut), cat = REF.categories[p.categorie] || '';
    const ivs = (p.interventions || []).filter(i => o.interv.includes(i.id)).sort((a, b) => (Interv.ouverte(b) - Interv.ouverte(a)) || (Interv.derniere(a) < Interv.derniere(b) ? 1 : -1));
    const mandEnCours = Mandats.de(p);
    const nOuv = (p.interventions || []).filter(Interv.ouverte).length, nTot = (p.interventions || []).length;
    const aff = (p.affectations || []).find(a => a.principal) || (p.affectations || [])[0];
    let h = `<div class="rp cr"><div class="tete"><img src="img/logo-snetaa.png" alt=""><div style="flex:1"><div class="t1">Compte rendu de suivi</div><div class="t2">${o.anon ? 'Dossier anonymisé' : esc(p.civilite ? p.civilite + ' ' : '') + esc(P.full(p))}</div>
      <div class="t3">${esc([cat, st[1], o.anon ? CR.depLib(p) : aff ? aff.nom + (aff.ville ? ' (' + aff.ville + ')' : '') : ''].filter(Boolean).join(' · '))}<br>Établi le ${fmtDate(todayISO())}${typeof ME !== 'undefined' && ME && userName(ME.id) ? ' par ' + esc(userName(ME.id)) : ''} · SNETAA-FO Orléans-Tours</div></div></div>
      ${o.conf ? '<div class="conf">Document interne et confidentiel : il contient des données personnelles. Ne pas diffuser.</div>' : ''}
      <div class="kpis"><div class="k"><div class="v">${esc(cat || '—')}</div><div class="l">${esc({ ajour: 'Cotisation à jour', retard: 'Cotisation à relancer', ancien: 'Ancien adhérent', inconnu: 'Cotisation non renseignée' }[P.cotis(p)] || '')}</div></div>
        <div class="k o"><div class="v">${nOuv}</div><div class="l">intervention(s) en cours sur ${nTot}</div></div>
        <div class="k g"><div class="v">${mandEnCours.length}</div><div class="l">mandat(s) en cours${mandEnCours.length ? ' : ' + esc(mandEnCours.map(m => CR.mandLib(m, o)).join(', ')) : ''}</div></div></div>`;

    if (has('coord')) {
      const tels = telsDe(p, true).map(t => `<span class="nw">${t.mobile ? 'Portable' : 'Fixe'} : ${esc(t.n)}</span>`).join('<br>');
      const adr = [p.adresse, [p.cp, p.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');
      h += `<div class="bloc"><h2>Coordonnées</h2>${CR.kv([
        ['N° adhérent', esc(p.numAdherent || '')], ['Nom de famille', p.nomNaissance && norm(p.nomNaissance) !== norm(p.nom) ? esc(p.nomNaissance) : ''], ['Date de naissance', p.dateNaissance ? fmtDate(p.dateNaissance) : ''],
        ['Courriel personnel', esc(p.email || '')], ['Courriel académique', esc(p.emailPro || '')], ['Téléphone(s)', tels], ['Adresse', esc(adr)]])}
        ${fauxListe(p).length ? `<div class="m">⚠ Informations déclarées fausses : ${esc(fauxListe(p).map(x => x.valeur).join(', '))}</div>` : ''}</div>`;
    }
    if (has('pro')) {
      h += `<div class="bloc"><h2>Situation professionnelle</h2>${CR.kv([
        ['Statut / corps', esc(st[1] || '')], ['Discipline', esc(p.discipline ? p.discipline + ' — ' + discLabel(p.discipline) : '')], ['Carrière', esc(Carriere.resume(p) || '')],
        ['Corps antérieurs', esc((p.statutsAnterieurs || []).map(s => STATUT(s)[1] || s).join(', '))], ['Département', esc(P.dep(p) ? P.dep(p) + ' ' + (REF.departements[P.dep(p)] || '') : '')],
        ['Militant référent', esc(userName(p.militant) || '')],
        ['Affectation(s)', o.anon ? esc(CR.depLib(p) ? 'établissement · ' + CR.depLib(p) : '') : (p.affectations || []).map(a => `${a.principal ? '★ ' : ''}<b>${esc(a.nom || '')}</b> ${esc([a.uai, a.ville, a.quotite].filter(Boolean).join(' · '))}`).join('<br>')]])}</div>`;
    }
    if (has('adh')) {
      const l = (p.cotisations || []).slice().sort((a, b) => a.periode < b.periode ? 1 : -1);
      const s = SuiviAdh.de(p);
      h += `<div class="bloc"><h2>Adhésion et cotisations</h2>${CR.kv([
        ['Catégorie', esc(cat)], ['Calendrier', p.calendrier === 'civil' ? 'Civil (janvier → décembre)' : 'Scolaire (septembre → août)'], ['Ancienneté', esc(P.anciennete(p) || '')],
        ['Suivi d\'adhésion', s ? esc(SuiviAdh.court(s.etat)) + ' depuis le ' + fmtDate(s.depuis) : ''], ['Ne souhaite pas adhérer', p.refusAdhesion ? 'oui' : '']])}
        ${l.length ? `<table><thead><tr><th>Période</th><th>Date de paiement</th><th class="n">Montant</th><th>Mode</th></tr></thead><tbody>${l.map(c => `<tr><td>${esc(c.periode)}</td><td>${fmtDate(c.date)}</td><td class="n">${c.montant ? fmtEUR(c.montant) : ''}</td><td>${esc(c.mode || '')}</td></tr>`).join('')}</tbody></table>` : '<p class="m">Aucune cotisation enregistrée.</p>'}</div>`;
    }
    if (has('mand')) {
      const l = (p.mandats || []).slice().sort((a, b) => (b.debut || '') < (a.debut || '') ? -1 : 1);
      h += `<div class="bloc"><h2>Mandats</h2><table><thead><tr><th>Mandat</th><th>Du</th><th>Au</th><th></th></tr></thead><tbody>${l.map(m => `<tr><td>${esc(CR.mandLib(m, o))}</td><td class="nw">${fmtDate(m.debut)}</td><td class="nw">${fmtDate(m.fin)}</td><td>${Mandats.actif(m) ? 'en cours' : ''}</td></tr>`).join('')}</tbody></table></div>`;
    }
    if (has('interv') && CR.hist()) {
      h += `<h2>Interventions suivies (${ivs.length})</h2>` + (ivs.map(i => {
        const et = Interv.etapes(i), ouv = Interv.ouverte(i);
        return `<div class="dos"><div class="dh"><span class="etat ${ouv ? 'ouv' : ''}">${ouv ? 'En cours' : 'Clôturée'}</span> <b>${esc(i.objet || i.type || 'Intervention')}</b></div>
          <div class="m">${esc([i.objet ? i.type : '', CR.canal(i.canal), 'premier contact le ' + fmtDate(i.date), !ouv && i.dateCloture ? 'clôturée le ' + fmtDate(i.dateCloture) : '', i.auteur ? 'suivie par ' + userName(i.auteur) : ''].filter(Boolean).join(' · '))}</div>
          ${et.map(e => `<div class="etape"><div class="eh">${fmtDate(e.date)} — ${esc(e.quoi || 'Étape')}${e.auteur ? ' <span class="m">(' + esc(userName(e.auteur)) + ')</span>' : ''}</div>${(e.participants || []).length && typeof Part !== 'undefined' ? '<div class="m">👥 ' + esc(Part.texte(e.participants)) + '</div>' : ''}${e.texte ? `<div class="txt">${esc(e.texte)}</div>` : ''}${CR.pieces(e.pieces, o.pj)}</div>`).join('') || '<p class="m">Aucune étape notée.</p>'}</div>`;
      }).join('') || '<p class="m">Aucune intervention retenue.</p>');
    }
    if (has('pdoss') && CR.hist()) {
      const l = (p.piecesDossier || []).slice().sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1);
      h += `<h2>Pièces justificatives (${l.length})</h2>` + l.map(x => { const iv = x.iid && (p.interventions || []).find(i => i.id === x.iid);
        return `<div class="etape"><div class="eh">${fmtDate(x.date)} — ${esc(x.nature || 'Pièce')}${x.titre ? ' : ' + esc(x.titre) : ''}</div>${iv ? `<div class="m">Rattachée à : ${esc(iv.objet || iv.type || 'Intervention')}</div>` : ''}${CR.pieces(x.fichiers, o.pj)}</div>`; }).join('');
    }
    if (has('msg') && CR.hist()) {
      const items = [...(p.messages || []).map(m => ({ d: m.date, k: 'm', o: m })), ...((p.vote && p.vote.contacts) || []).map(c => ({ d: c.date, k: 'c', o: c }))].sort((a, b) => (a.d || '') < (b.d || '') ? 1 : -1);
      h += `<h2>Messages archivés et contacts (${items.length})</h2>` + items.map(({ k, o: m }) => k === 'm'
        ? `<div class="etape"><div class="eh">${fmtDT(m.date)} — ${esc({ mail: 'Mail', sms: 'SMS', wa: 'WhatsApp' }[m.canal] || m.canal || '')} ${m.sens === 'recu' ? 'reçu' : 'envoyé'}${m.de ? ' <span class="m">de ' + esc(m.de) + '</span>' : ''}</div>${m.objet ? '<b>' + esc(m.objet) + '</b>' : ''}<div class="txt">${esc(m.contenu || '')}</div>${m.pj ? `<div class="m">📎 ${esc(m.pj.nom)}</div>` : ''}</div>`
        : `<div class="etape"><div class="eh">${fmtDate(m.date)} — Contact élections (${esc(CR.canal(m.canal))})${m.par ? ' par ' + esc(userName(m.par)) : ''}</div><div class="txt">${esc(m.resultat || '')}</div></div>`).join('');
    }
    if (has('mut')) {
      const l = (p.mutations || []).slice().sort((a, b) => (b.annee || '').localeCompare(a.annee || ''));
      h += `<h2>Mutations</h2>` + l.map(m => `<div class="dos"><div class="dh"><b>${esc(m.annee || '')} · ${esc(Mutations.type(m.type))}</b>${' — ' + esc(Mutations.res(m.resultat || 'encours')) + (m.voeuObtenu ? ' : ' + esc(m.voeuObtenu) : '') + (m.dateResultat ? ' (' + fmtDate(m.dateResultat) + ')' : '')}</div>
        ${CR.kv([['Demande', m.dateDemande ? 'déposée le ' + fmtDate(m.dateDemande) + (m.phase ? ' · ' + esc(m.phase) : '') : ''], ['Motifs', esc((m.motifs || []).join(', '))], ['Barème retenu', m.bareme ? esc(m.bareme) + ' pts' + (m.baremeConteste ? ' (contesté : ' + esc(m.baremeConteste) + ')' : '') : ''], ['Recours', m.recours ? esc(m.recours) + (m.issueRecours ? ' → ' + esc(m.issueRecours) : '') : ''], ['Notes', m.notes ? `<span class="txt">${esc(m.notes)}</span>` : '']])}
        ${(m.voeux || []).length ? `<table><thead><tr><th>Rang</th><th>Vœu</th><th>Code</th><th>Barème</th></tr></thead><tbody>${m.voeux.map((v, i) => `<tr><td>${i + 1}</td><td>${esc(v.voeu)}</td><td>${esc(v.code || '')}</td><td>${esc(v.bareme || '')}</td></tr>`).join('')}</tbody></table>` : ''}
        ${(m.echanges || []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(e => `<div class="etape"><div class="eh">${fmtDate(e.date)}${e.source ? ' — ' + esc(e.source) : ''}</div><div class="txt">${esc(e.texte || '')}</div></div>`).join('')}</div>`).join('');
    }
    if (has('recl')) {
      const l = (D.reclassements || []).filter(x => x.pid === p.id);
      h += `<div class="bloc"><h2>Reclassements</h2>` + l.map(d => `<div class="etape"><div class="eh">${d.mode === 'contr' ? 'Indice de contractuel · recrutement ' + fmtDate(d.dateRecrutement) : esc(d.corps || '') + ' · ' + esc(d.concours || '') + ' · effet ' + fmtDate(d.dateEffet)}</div><div>${esc(d.resume || 'non calculée')}</div><div class="m">${plural((d.periodes || []).length, 'période')}, dont ${(d.periodes || []).filter(x => x.source === 'piece').length} justifiée(s) par une pièce</div></div>`).join('') + `<div class="m">Le détail de chaque estimation s'édite depuis l'onglet Reclassement (« Fiche PDF »).</div></div>`;
    }
    if (has('notes') && p.notes) h += `<div class="bloc"><h2>Notes de la fiche</h2><div class="txt">${esc(p.notes)}</div></div>`;
    h += `<div class="pied">SNETAA-FO Orléans-Tours · Compte rendu de suivi ${o.anon ? '(dossier anonymisé)' : 'de ' + esc(P.full(p))} établi le ${fmtDate(todayISO())} à partir de l'application de gestion syndicale.${o.conf ? ' Document interne et confidentiel.' : ''}</div></div>`;
    return h;
  },
  imprimer(pid, o) {
    const p = P.get(pid); if (!p) return;
    let z = $('#printzone'); if (!z) { z = document.createElement('div'); z.id = 'printzone'; document.body.appendChild(z); }
    if (o.anon) o.pj = o.pj ? 'sansimages' : false;
    z.innerHTML = CR.html(p, o); if (o.anon) CR.anonymiser(z, p); document.body.classList.add('printing');
    log('Compte rendu de suivi (PDF)' + (o.anon ? ' anonymisé' : ''), P.full(p));
    const fin = () => { document.body.classList.remove('printing'); z.innerHTML = ''; window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    const ims = Array.from(z.querySelectorAll('img')).filter(i => !i.complete);
    Promise.all(ims.map(i => new Promise(r => { i.onload = r; i.onerror = r; }))).then(() => setTimeout(() => window.print(), 150));
  }
};
if (typeof module !== 'undefined') module.exports = CR;
