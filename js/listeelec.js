/* =========================================================
   Liste électorale (émargement nominatif) : TOUTES les personnes des listes d'émargement
   récupérées sur le portail du bureau de vote (favori « 📥 Récupérer la liste »),
   émargées et, si on l'importe aussi, non émargées → totalité des électeurs,
   taux d'avancement par statut, corps, établissement, département, scrutin, jour…
   Données gardées SUR CET APPAREIL seulement (hors sauvegardes et hors mises à jour d'équipe).
   ========================================================= */
'use strict';
const LE = {
  K: 'liste-elec', d: null, _idx: null,
  f: { q: '', statut: '', corps: '', dep: '', etat: '', nous: '', etab: '', tri: 'nom', lim: 300, grp: 'statut' },
  vide() { return { v: 1, maj: '', sources: [], civ: [], st: [], co: [], sc: [], et: [], p: [], r: [] }; },
  async charger() { if (!LE.d) LE.d = (await Store.get(LE.K)) || LE.vide(); LE.index(); return LE.d; },
  async enregistrer() { LE.d.maj = nowISO(); await Store.set(LE.K, LE.d); LE.index(); },
  /* index de travail : personnes → lignes (scrutins) */
  index() {
    const d = LE.d, pers = d.p.map((x, i) => ({ i, civ: d.civ[x[0]] || '', nom: x[1], prenom: x[2], st: d.st[x[3]] || '', co: d.co[x[4]] || '', et: (d.et[x[5]] || ['', ''])[0], cp: (d.et[x[5]] || ['', ''])[1], ei: x[5], sc: [] }));
    d.r.forEach(([pi, si, dt]) => { if (pers[pi]) pers[pi].sc.push([si, dt]); });
    pers.forEach(p => { p.nv = p.sc.filter(x => x[1]).length; p.n = p.sc.length; p.etat = !p.nv ? 'aucun' : p.nv === p.n ? 'tout' : 'partiel'; p.prem = p.sc.map(x => x[1]).filter(Boolean).sort()[0] || ''; p.dep = String(p.cp).slice(0, 2); });
    LE._idx = pers; LE._nous = null;
  },
  aNon() { return (LE.d.sources || []).some(s => s.non > 0); },
  /* ---------- import ---------- */
  async importer() {
    await LE.charger();
    const fs = await pickFile('.csv,.txt', true); if (!fs || !fs.length) return;
    let bilan = { lignes: 0, votes: 0, non: 0, nouvellesP: 0 }; const votants = [];
    for (const f of fs) {
      const rows = Partic.csv(decodeText(await readFile(f)).replace(/^﻿/, '')), h = (rows.shift() || []).map(x => norm(x));
      const c = re => h.findIndex(x => re.test(x));
      // colonne de la date d'ÉMARGEMENT uniquement (jamais une autre date : naissance, connexion, envoi…)
      let dti = h.findIndex(x => /emarg/.test(x) && /date|heure/.test(x)); if (dti < 0) dti = h.findIndex(x => /^date( et heure)?$/.test(x));
      const ci = { civ: c(/^civilite/), nom: c(/^nom$/), pre: c(/^prenom/), st: c(/^statut/), co: c(/^corps/), sc: c(/scrutin/), et: c(/^etablissement/), cp: c(/code postal/), dt: dti };
      if (ci.nom < 0 || ci.pre < 0 || ci.sc < 0) { UI.toast(f.name + ' : colonnes Nom, Prénom, Scrutin introuvables', 'r'); continue; }
      const re = /(\d{2})\/(\d{2})\/(\d{4})\D+(\d{2}):(\d{2})/, nDates = ci.dt < 0 ? 0 : rows.filter(r => re.test(r[ci.dt] || '')).length;
      const nPers = new Set(rows.map(r => norm(r[ci.nom]) + '|' + norm(r[ci.pre]))).size;
      const type = await UI.modal('Quelle liste ?', `${/INCOMPLET/i.test(f.name) ? '<div class="alert r"><b>Fichier incomplet</b> : le favori n\'a pas pu lire toutes les pages du portail. Importe-le quand même, puis relance une extraction complète.</div>' : ''}<p><b>${esc(f.name)}</b> : ${rows.length} lignes (<b>${nPers} personnes</b>), dont <b>${nDates}</b> avec une date et une heure d'émargement${ci.dt >= 0 ? ` (colonne « ${esc(h[ci.dt])} »)` : ' (aucune colonne de date d\'émargement trouvée)'}.</p>
        <p>Ce fichier est la liste :</p><div class="pill-select" style="display:grid;gap:.4rem">
        <label class="chk"><input type="radio" name="le_t" value="emarge" ${nDates ? 'checked' : ''}> <b>« Émargé »</b> ou <b>« Émargé + Non émargé »</b> : les dates d'émargement présentes sont enregistrées comme votes, les lignes sans date restent « pas encore voté »</label>
        <label class="chk"><input type="radio" name="le_t" value="non" ${nDates ? '' : 'checked'}> <b>« Non émargé »</b> : des personnes qui n'ont PAS encore voté (aucun vote enregistré, sert seulement à connaître tous les électeurs et à mettre à jour les fiches)</label></div>
        ${!nDates ? '' : '<p class="small mut">Une liste « Non émargé » ne contient normalement aucune date d\'émargement.</p>'}`,
        [{ label: 'Ignorer ce fichier', value: null }, { label: 'Importer', onClick: m => (m.querySelector('input[name=le_t]:checked') || {}).value || null }]);
      if (!type) continue;
      if (type === 'non') ci.dt = -1; // une liste « Non émargé » n'enregistre jamais de vote
      const r = LE.fusionner(rows, ci, votants); Object.keys(bilan).forEach(k => bilan[k] += r[k]);
      LE.d.sources.push({ fichier: f.name, recu: nowISO(), type, lignes: r.lignes, votes: r.votes, non: r.non });
    }
    if (!bilan.lignes) return;
    await LE.enregistrer(); log('Liste électorale importée', fs.map(f => f.name).join(', ') + ' : ' + bilan.lignes + ' lignes');
    const ch = await UI.modal('Liste d\'émargement intégrée', `<ul><li><b>${bilan.lignes}</b> lignes lues : <b>${bilan.votes}</b> votes, <b>${bilan.non}</b> scrutins non émargés</li><li><b>${bilan.nouvellesP}</b> nouvelle(s) personne(s) ; liste totale : <b>${LE._idx.length}</b> électeurs</li></ul>
      ${LE.aNon() ? '' : '<p class="small alert w">Pour avoir la totalité des électeurs et les taux d\'avancement, récupère aussi la liste en cochant <b>« Non émargé »</b> sur le portail et importe-la ici (une fois suffit, puis chaque jour la liste des émargés).</p>'}
      ${votants.length ? '<p>Cocher aussi « a voté » pour nos collègues du cahier de votants ?</p>' : '<p class="small">Aucun vote dans ce fichier : le cahier de votants n\'est pas modifié (seules les fiches sont mises à jour).</p>'}`, votants.length ? [{ label: 'Plus tard', value: false }, { label: 'Mettre à jour le cahier', value: true }] : [{ label: 'OK', value: false }]);
    if (ch && votants.length) await Votants.croiser(votants, { fichier: fs.map(f => f.name).join(', ') }, 'votants');
    // mise à jour des fiches (affectation, statut, civilité) : la liste d'émargement est la source la plus récente → appliquée d'office
    if (can('vot.modifier')) {
      const reint = Controle.reintegrer(), nRep = Controle.reporterTous();
      if (reint.length || nRep) await UI.modal('Cahier de votants remis à jour', `${reint.length ? `<p><b>${plural(reint.length, 'personne retirée du cahier a été réintégrée', 'personnes retirées du cahier ont été réintégrées')}</b> : elles figurent dans la liste importée${reint.some(p => p.vote.aVote || Object.keys(p.vote.scrutins || {}).length) ? ', et leurs votes ont été repris' : ''}.</p><p class="small">${reint.slice(0, 30).map(p => esc(P.full(p)) + ' <span class="mut">(retirée pour : ' + esc(p.vote.reintegre.motifRetrait) + ')</span>').join('<br>')}${reint.length > 30 ? '<br>…' : ''}</p>` : ''}${nRep ? `<p>${plural(nRep, 'fiche retrouvée par rapprochement a reçu ses votes', 'fiches retrouvées par rapprochement ont reçu leurs votes')} de la liste.</p>` : ''}`, [{ label: 'OK', value: true }]);
    }
    if (can('adh.modifier')) {
      const R = MajLE.analyser(); MajLE.majElec(R); const r = MajLE.appliquer(true);
      if (r.modifs || R.ambigus.length) { await UI.modal('Fiches mises à jour', `<p><b>${plural(r.fiches, 'fiche mise à jour', 'fiches mises à jour')}</b> d'après la liste électorale (la plus récente) : ${R.etab.length} affectation(s), ${R.statut.length} statut(s), ${R.civ.length} civilité(s).</p>${R.ambigus.length ? `<p class="small">${plural(R.ambigus.length, 'homonyme')} à vérifier à la main (plusieurs électeurs du même nom).</p>` : ''}<p class="small mut">Chaque modification peut être annulée une à une dans « 🔄 Mettre à jour les fiches ».</p>`, [{ label: 'OK', value: false }, { label: 'Voir le détail', value: true }]) && App.go('maj-fiches-liste'); }
    }
    App.route();
  },
  fusionner(rows, ci, votants) {
    const d = LE.d, idx = (tab, v) => { let i = tab.indexOf(v); if (i < 0) { i = tab.length; tab.push(v); } return i; };
    const etIdx = new Map(d.et.map((e, i) => [e[0] + '\u0001' + e[1], i]));
    const pk = new Map(d.p.map((x, i) => [norm(x[1]) + '|' + norm(x[2]) + '|' + x[5], i]));
    const rk = new Map(d.r.map((x, i) => [x[0] + ',' + x[1], i]));
    const b = { lignes: 0, votes: 0, non: 0, nouvellesP: 0 };
    rows.forEach(r => {
      const nom = (r[ci.nom] || '').trim(), pre = (r[ci.pre] || '').trim(); if (!nom || !pre) return; b.lignes++;
      const ek = (r[ci.et] || '').trim() + '\u0001' + (r[ci.cp] || '').trim(); let ei = etIdx.get(ek); if (ei === undefined) { ei = d.et.length; d.et.push(ek.split('\u0001')); etIdx.set(ek, ei); }
      const k = norm(nom) + '|' + norm(pre) + '|' + ei; let pi = pk.get(k);
      if (pi === undefined) { pi = d.p.length; d.p.push([idx(d.civ, (r[ci.civ] || '').trim()), nom, pre, idx(d.st, (r[ci.st] || '').replace(/\s+/g, '').trim()), idx(d.co, (r[ci.co] || '').trim()), ei]); pk.set(k, pi); b.nouvellesP++; }
      else { const x = d.p[pi]; if (r[ci.st]) x[3] = idx(d.st, r[ci.st].replace(/\s+/g, '').trim()); if (r[ci.co]) x[4] = idx(d.co, r[ci.co].trim()); }
      const si = idx(d.sc, (r[ci.sc] || '').trim()), m = /(\d{2})\/(\d{2})\/(\d{4})\D+(\d{2}):(\d{2})(?::(\d{2}))?/.exec(r[ci.dt] || ''), dt = m ? `${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:${m[6] || '00'}` : '';
      const ri = rk.get(pi + ',' + si);
      if (ri === undefined) { rk.set(pi + ',' + si, d.r.length); d.r.push([pi, si, dt]); } else if (dt && !d.r[ri][2]) d.r[ri][2] = dt; // un vote n'est jamais « dé-voté »
      if (dt) { b.votes++; votants.push({ nom, prenom: pre, etab: r[ci.et] || '', cp: r[ci.cp] || '', corps: r[ci.co] || '', statutElec: (r[ci.st] || '').replace(/\s+/g, ''), scrutin: r[ci.sc] || '', dateVote: r[ci.dt] || '' }); } else b.non++;
    });
    return b;
  },
  /* repartir de zéro : efface la liste importée puis réimporte plusieurs fichiers d'un coup (ex. ancien « Non émargé » + « Émargé » du jour) */
  async repartir() {
    if (!await UI.confirm(`<p><b>Repartir de zéro avec tes fichiers</b></p><ol class="small" style="margin:.3rem 0 0 1.1rem"><li>la liste électorale de cet appareil est effacée (les votes cochés dans le cahier, les personnes retirées et les rapprochements confirmés sont conservés) ;</li><li>tu choisis <b>tous tes fichiers d'un coup</b> (Ctrl + clic) : par exemple l'ancien « Non émargé » et l'« Émargé » de ce matin ;</li><li>pour chacun, tu indiques s'il s'agit d'une liste « Émargé » ou « Non émargé » ; ils sont fusionnés sans doublon ;</li><li>le contrôle cahier ↔ liste est refait.</li></ol>`, 'Choisir les fichiers')) return;
    LE.d = LE.vide(); await Store.set(LE.K, LE.d); LE.index(); if (typeof Controle !== 'undefined') Controle.invalider(); log('Liste électorale effacée (repartir de zéro)', '');
    await LE.importer(); if ((LE._idx || []).length) App.go('controle-liste'); else App.route();
  },
  async vider() {
    if (!await UI.confirm('Effacer de cet appareil toute la liste électorale importée ? (les votes déjà cochés dans le cahier de votants sont conservés)', 'Effacer')) return;
    LE.d = LE.vide(); await Store.set(LE.K, LE.d); LE.index(); log('Liste électorale effacée', ''); App.route();
  },
  /* ---------- nos collègues ---------- */
  nous() {
    if (LE._nous) return LE._nous; const m = new Map();
    D.personnes.forEach(p => [p.nom, p.nomNaissance, ...(p.nomsAutres || [])].filter(Boolean).forEach(n => { const k = norm(n) + '|' + norm(p.prenom); if (!m.has(k)) m.set(k, p); }));
    LE._nous = new Map(LE._idx.map(x => [x.i, m.get(norm(x.nom) + '|' + norm(x.prenom))]).filter(x => x[1]));
    return LE._nous;
  },
  court(s) { return typeof Partic !== 'undefined' ? Partic.court(s) : s; },
  /* ---------- page ---------- */
  async page() {
    await LE.charger();
    const d = LE.d, L = LE._idx, non = LE.aNon(), f = LE.f;
    const tete = `<div class="pagehead"><div><h1>Électeurs et émargement</h1><div class="mut">${L.length ? `${L.length} électeurs · ${d.r.length} inscriptions aux scrutins · mise à jour le ${fmtDT(d.maj)}` : 'Aucune liste importée.'}</div></div>
      <div class="toolbar">${can('vot.modifier') ? '<button class="btn" onclick="LE.importer()">⇪ Importer une liste d\'émargement (CSV)</button>' : ''}${L.length ? '<button class="btn sec" onclick="LE.exporter()">Exporter (Excel)</button>' : ''}${L.length ? '<a class="btn sec" href="#/controle-liste">🔎 Contrôle cahier ↔ liste</a>' : ''}${L.length && can('adh.modifier') ? '<a class="btn sec" href="#/maj-fiches-liste">🔄 Mettre à jour les fiches</a>' : ''}${L.length && can('vot.modifier') ? '<button class="btn sec" onclick="LE.repartir()" title="Efface la liste puis réimporte plusieurs fichiers d\'un coup">♻ Repartir de zéro avec mes fichiers</button><button class="btn ghost" onclick="LE.vider()">Effacer la liste</button>' : ''}</div></div>
      <div class="alert small">Importe ici les fichiers <b>emargement_….csv</b> produits par le favori « 📥 Récupérer la liste » (voir <a href="#/emargement">Qui a voté ?</a>) : <b>une fois la liste « Non émargé »</b> (totalité des électeurs), puis <b>chaque jour la liste « Émargé »</b>. Un vote déjà connu n'est jamais retiré. Ces données nominatives de toute l'académie restent <b>sur cet appareil uniquement</b> (ni sauvegarde, ni mise à jour d'équipe) ; efface-les après les élections.</div>
      ${!non && L.length ? '<div class="alert w small">Seuls les émargés sont connus : les taux ne seront complets qu\'après l\'import de la liste <b>« Non émargé »</b>.</div>' : ''}`;
    if (!L.length) { $('#main').innerHTML = tete; return; }
    const cnt = l => ({ n: l.length, v: l.filter(x => x.nv).length, t: l.filter(x => x.etat === 'tout').length });
    const T = cnt(L), pc = (a, b) => b ? (a / b * 100).toFixed(1).replace('.', ',') + ' %' : '—';
    const nousM = LE.nous(), nousL = L.filter(x => nousM.has(x.i)), Tn = cnt(nousL);
    // regroupements
    const G = { statut: ['Statut', x => x.st || '—'], corps: ['Corps', x => x.co || '—'], dep: ['Département', x => x.dep ? x.dep + ' ' + ((typeof Partic !== 'undefined' && Partic.DEPS[x.dep]) || '') : '—'], etab: ['Établissement', x => (x.et || '—') + (x.cp ? ' (' + x.cp + ')' : '')], scrutin: ['Scrutin', null], jour: ['Jour du premier vote', x => x.prem ? x.prem.slice(0, 10) : 'pas encore voté'], heure: ['Heure du premier vote', x => x.prem ? x.prem.slice(11, 13) + ' h' : 'pas encore voté'] };
    let grpT = '';
    if (f.grp === 'scrutin') {
      const m = {}; d.r.forEach(([pi, si, dt]) => { const a = m[si] = m[si] || [0, 0]; a[0]++; if (dt) a[1]++; });
      grpT = `<table><thead><tr><th>Scrutin</th><th class="num">${non ? 'Inscrits' : 'Lignes connues'}</th><th class="num">Votants</th><th class="num">Taux</th></tr></thead><tbody>${Object.entries(m).sort((a, b) => b[1][0] - a[1][0]).map(([si, a]) => `<tr><td title="${esc(d.sc[si])}">${esc(LE.court(d.sc[si]))}</td><td class="num">${a[0]}</td><td class="num">${a[1]}</td><td class="num">${non ? pc(a[1], a[0]) : '—'}</td></tr>`).join('')}</tbody></table>`;
    } else {
      const fn = G[f.grp][1], m = new Map(); L.forEach(x => { const k = fn(x); (m.get(k) || m.set(k, []).get(k)).push(x); });
      grpT = `<table><thead><tr><th>${G[f.grp][0]}</th><th class="num">Électeurs</th><th class="num">Ont voté (au moins 1 scrutin)</th><th class="num">Taux</th><th class="num">Ont tout voté</th><th class="num">Taux</th><th class="num">Nos collègues</th></tr></thead><tbody>${[...m.entries()].map(([k, l]) => { const c = cnt(l), nn = l.filter(x => nousM.has(x.i)).length; return `<tr><td>${esc(k)}</td><td class="num">${c.n}</td><td class="num">${c.v}</td><td class="num">${non ? pc(c.v, c.n) : '—'}</td><td class="num">${c.t}</td><td class="num">${non ? pc(c.t, c.n) : '—'}</td><td class="num">${nn || ''}</td></tr>`; }).join('')}</tbody></table>`;
    }
    // évolution jour par jour (cumul)
    const jours = {}; L.forEach(x => { if (x.prem) jours[x.prem.slice(0, 10)] = (jours[x.prem.slice(0, 10)] || 0) + 1; }); let cum = 0;
    const evol = Object.keys(jours).sort().map(j => { cum += jours[j]; return `<tr><td>${fmtDate(j)}</td><td class="num">+${jours[j]}</td><td class="num">${cum}</td><td class="num">${non ? pc(cum, T.n) : '—'}</td></tr>`; }).join('');
    // liste des personnes
    const q = norm(f.q), opt = (arr, v, lab) => `<select onchange="LE.f.${lab}=this.value;LE.f.lim=300;LE.page()"><option value="">${{ statut: 'Tous statuts', corps: 'Tous corps', dep: 'Tous départements' }[lab]}</option>${arr.map(a => `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>`;
    let l = L.filter(x => (!q || norm(x.nom + ' ' + x.prenom + ' ' + x.et + ' ' + x.cp).includes(q)) && (!f.statut || x.st === f.statut) && (!f.corps || x.co === f.corps) && (!f.dep || x.dep === f.dep) && (!f.etab || norm(x.et).includes(norm(f.etab)))
      && (!f.etat || (f.etat === 'votant' ? x.nv > 0 : x.etat === f.etat)) && (!f.nous || (f.nous === 'oui') === nousM.has(x.i)));
    const tri = { nom: x => norm(x.nom + ' ' + x.prenom), etab: x => x.cp + norm(x.et) + norm(x.nom), corps: x => norm(x.co) + norm(x.nom), statut: x => x.st + norm(x.nom), etat: x => ({ aucun: 0, partiel: 1, tout: 2 })[x.etat] + norm(x.nom), vote: x => (x.prem || 'z') }[f.tri];
    l.sort((a, b) => tri(a) < tri(b) ? -1 : tri(a) > tri(b) ? 1 : 0);
    const uniq = k => [...new Set(L.map(x => x[k]).filter(Boolean))].sort();
    const ligne = x => { const p = nousM.get(x.i); return `<tr><td><b>${esc(x.nom)}</b> ${esc(x.prenom)} <span class="small mut">${esc(x.civ)}</span></td><td class="small">${esc(x.st)}</td><td class="small">${esc(x.co)}</td><td class="small">${esc(x.et)} <span class="mut">${esc(x.cp)}</span></td>
      <td class="small">${x.sc.map(([si, dt]) => `<span class="tag ${dt ? 'ok' : 'ko'}" title="${esc(d.sc[si])}${dt ? ' · ' + fmtDate(dt.slice(0, 10)) + ' ' + dt.slice(11, 16) : ' · pas encore voté'}">${dt ? '✔' : '✗'} ${esc(LE.court(d.sc[si]).replace(/ \(.*\)/, '').slice(0, 26))}</span>`).join(' ')}</td>
      <td class="small nowrap">${x.prem ? fmtDate(x.prem.slice(0, 10)) + ' ' + x.prem.slice(11, 16) : ''}</td><td class="small">${p ? `<a href="#/fiche/${p.id}">${esc(REF.categories[p.categorie] || 'fiche')}</a>` : ''}</td></tr>`; };
    $('#main').innerHTML = tete + `
      <div class="tiles"><div class="tile v"><div class="n">${T.n}</div><div class="l">électeurs connus</div></div>
        <div class="tile g"><div class="n">${non ? pc(T.v, T.n) : T.v}</div><div class="l">${non ? 'ont voté à au moins un scrutin (' + T.v + ')' : 'ont voté à au moins un scrutin'}</div></div>
        <div class="tile o"><div class="n">${non ? pc(T.t, T.n) : T.t}</div><div class="l">ont voté à tous leurs scrutins${non ? ' (' + T.t + ')' : ''}</div></div>
        <div class="tile b"><div class="n">${Tn.n ? pc(Tn.t, Tn.n) : '—'}</div><div class="l">de nos collègues retrouvés ont tout voté (${Tn.t} / ${Tn.n})</div></div></div>
      <div class="card"><div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center"><h3 style="margin:0;flex:1">Taux d'avancement par catégorie</h3>${Object.entries(G).map(([k, g]) => `<button class="btn sm ${f.grp === k ? '' : 'sec'}" onclick="LE.f.grp='${k}';LE.page()">${g[0]}</button>`).join('')}</div>
        <div class="tablewrap" style="max-height:520px;overflow:auto">${grpT}</div><p class="small mut">Clic sur un titre de colonne : trier, filtrer (comme dans Excel).</p></div>
      <div class="grid g2"><div class="card"><h3 style="margin-top:0">Évolution jour par jour</h3><div class="tablewrap"><table><thead><tr><th>Jour</th><th class="num">Nouveaux votants</th><th class="num">Cumul</th><th class="num">Taux</th></tr></thead><tbody>${evol}</tbody></table></div></div>
        <div class="card"><h3 style="margin-top:0">Fichiers importés</h3><div class="tablewrap"><table><thead><tr><th>Fichier</th><th>Importé le</th><th class="num">Votes</th><th class="num">Non émargés</th></tr></thead><tbody>${d.sources.slice().reverse().map(s => `<tr><td class="small">${esc(s.fichier)}</td><td class="small">${fmtDT(s.recu)}</td><td class="num">${s.votes}</td><td class="num">${s.non}</td></tr>`).join('')}</tbody></table></div></div></div>
      <div class="card"><h3 style="margin-top:0">Tous les électeurs</h3>
        <div class="toolbar"><input placeholder="Nom, prénom, établissement…" value="${esc(f.q)}" data-leq oninput="LE.f.q=this.value;clearTimeout(LE._t);LE._t=setTimeout(()=>{LE.f.lim=300;LE.page().then(()=>{const i=document.querySelector('[data-leq]');i.focus();i.setSelectionRange(i.value.length,i.value.length)})},350)">
          ${opt(uniq('st'), f.statut, 'statut')}${opt(uniq('co'), f.corps, 'corps')}${opt(uniq('dep'), f.dep, 'dep')}
          <input placeholder="Établissement…" value="${esc(f.etab)}" onchange="LE.f.etab=this.value;LE.f.lim=300;LE.page()" style="max-width:180px">
          <select onchange="LE.f.etat=this.value;LE.f.lim=300;LE.page()">${UI.opts([['votant', 'A voté (au moins 1)'], ['tout', 'A tout voté'], ['partiel', 'A voté en partie'], ['aucun', 'N\'a pas voté']], f.etat, 'Vote : tous')}</select>
          <select onchange="LE.f.nous=this.value;LE.page()">${UI.opts([['oui', 'Dans notre fichier'], ['non', 'Pas dans notre fichier']], f.nous, 'Tous')}</select>
          <select onchange="LE.f.tri=this.value;LE.page()">${UI.opts([['nom', 'Tri : nom'], ['etab', 'Tri : établissement'], ['corps', 'Tri : corps'], ['statut', 'Tri : statut'], ['etat', 'Tri : vote (pas voté d\'abord)'], ['vote', 'Tri : date du vote']], f.tri)}</select></div>
        <div class="small mut">${l.length} électeur(s)${l.length > f.lim ? ` · ${f.lim} premiers affichés` : ''}</div>
        <div class="tablewrap"><table data-notx="1"><thead><tr><th>Électeur</th><th>Statut</th><th>Corps</th><th>Établissement</th><th>Scrutins</th><th>Premier vote</th><th>Notre fichier</th></tr></thead><tbody>${l.slice(0, f.lim).map(ligne).join('')}</tbody></table></div>
        ${l.length > f.lim ? `<p><button class="btn sec sm" onclick="LE.f.lim+=1000;LE.page()">Afficher plus</button></p>` : ''}</div>`;
    LE._vue = l;
  },
  exporter() {
    const d = LE.d, l = LE._vue || LE._idx, nousM = LE.nous();
    exportXLSX('electeurs_' + todayISO(), {
      'Électeurs': l.map(x => ({ Civilité: x.civ, Nom: x.nom, Prénom: x.prenom, Statut: x.st, Corps: x.co, Établissement: x.et, 'Code postal': x.cp, 'Scrutins votés': x.nv, 'Scrutins': x.n, Vote: { tout: 'tout voté', partiel: 'en partie', aucun: 'pas voté' }[x.etat], 'Premier vote': x.prem.replace('T', ' '), 'Détail': x.sc.map(([si, dt]) => LE.court(d.sc[si]) + ' : ' + (dt ? dt.replace('T', ' ') : 'non')).join(' | '), 'Notre fichier': nousM.has(x.i) ? (REF.categories[nousM.get(x.i).categorie] || 'oui') : '' }))
    });
  }
};
App.routes['liste-electorale'] = () => LE.page();

/* =========================================================
   Contrôle cahier de votants ↔ liste électorale (n°95)
   Toute personne du cahier absente de la liste électorale importée
   est signalée ; on peut la retirer du cahier avec un motif
   (p.vote.horsListe = { motif, date, par }) pour ne plus la relancer.
   ========================================================= */
const Controle = {
  MOTIFS: ['Absent(e) de la liste électorale', 'Retraité(e)', 'Muté(e) hors académie', 'A quitté l\'Éducation nationale', 'Disponibilité / congé parental', 'Enseignement privé', 'Décédé(e)', 'Doublon d\'une autre fiche', 'Ne vote pas (autre raison)'],
  sel: new Set(), _ch: false,
  mots(s) { return norm(s).split(' ').filter(Boolean); },
  pre1(s) { return Controle.mots(s)[0] || ''; },
  /* index de la liste électorale par premier prénom */
  idx() {
    if (Controle._i && Controle._iFor === LE._idx) return Controle._i;
    const m = new Map(); (LE._idx || []).forEach(x => { const k = Controle.pre1(x.prenom); (m.get(k) || m.set(k, []).get(k)).push(x); });
    Controle._i = m; Controle._iFor = LE._idx; return m;
  },
  noms(p) { return [p.nom, p.nomNaissance, ...(p.nomsAutres || [])].filter(Boolean).map(n => Controle.mots(n)).filter(a => a.length); },
  /* correspondance large (pour ne jamais signaler à tort) : même 1er prénom, et nom identique ou inclus (nom composé, nom d'usage + naissance) */
  /* correspondance : lien confirmé à la main (p.leCle), puis nom + 1er prénom (large), puis rapprochement sûr (fautes, inversion, prénom composé…) */
  trouve(p) {
    if (p.leVerifie) return { manuel: true, nom: p.nom, prenom: p.prenom, et: 'vérifié à la main', cp: '', st: '', co: '', sc: [], nv: 0 };
    if (p.leCle) { const x = (LE._idx || []).find(y => norm(y.nom) + '|' + norm(y.prenom) === p.leCle); if (x) return x; }
    const cands = Controle.idx().get(Controle.pre1(p.prenom)) || [];
    const ns = Controle.noms(p);
    const x = cands.find(x => { const a = Controle.mots(x.nom); return ns.some(b => b.every(w => a.includes(w)) || a.every(w => b.includes(w))); });
    if (x) return x;
    const sq = Controle.sqIdx(), sp = Controle.sq(p.prenom), sp1 = Controle.sq(Controle.pre1(p.prenom));
    for (const n of [p.nom, p.nomNaissance, ...(p.nomsAutres || [])].filter(Boolean)) { const k = Controle.sq(n); const y = sq.get(k + '|' + sp) || sq.get(k + '|1:' + sp1); if (y) return y; }
    const r = Controle.rapprocher(p); return r.sur || null;
  },
  /* comparaison « écrasée » : sans espaces, tirets, apostrophes ni caractères invisibles (DE LA FONTAINE = DELAFONTAINE, Jean Marc = Jean-Marc = JEANMARC) */
  sq(s) { return norm(s).replace(/ /g, ''); },
  sqIdx() {
    if (Controle._sq && Controle._sqFor === LE._idx) return Controle._sq;
    const m = new Map(); (LE._idx || []).forEach(x => { const k = Controle.sq(x.nom); m.set(k + '|' + Controle.sq(x.prenom), x); if (!m.has(k + '|1:' + Controle.sq(Controle.pre1(x.prenom)))) m.set(k + '|1:' + Controle.sq(Controle.pre1(x.prenom)), x); });
    Controle._sq = m; Controle._sqFor = LE._idx; return m;
  },
  /* « Pourquoi absent ? » : ce que contient la liste pour ce nom, caractère par caractère */
  pourquoi(pid) {
    const p = P.get(pid), L = LE._idx || [], k = Controle.sq(p.nom), kn = p.nomNaissance ? Controle.sq(p.nomNaissance) : '';
    const memeNom = L.filter(x => { const a = Controle.sq(x.nom); return a === k || (kn && a === kn) || a.includes(k) || k.includes(a) && a.length >= 4; }).slice(0, 12);
    const memePre = L.filter(x => Controle.sq(x.prenom) === Controle.sq(p.prenom)).length;
    const code = s => [...String(s || '')].map(c => /[A-Za-zÀ-ÿ0-9 \-']/.test(c) ? '' : `<span class="tag ko" title="caractère spécial">U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}</span>`).join('');
    const srcs = (LE.d.sources || []).map(s => `${esc(s.fichier)} (${s.type === 'non' ? 'non émargés' : 'émargés'}, ${s.lignes} lignes, reçu le ${fmtDT(s.recu)})`).join('<br>');
    UI.modal('Pourquoi « ' + P.full(p) + ' » est absent(e) ?', `<p>Fiche : nom <b>« ${esc(p.nom)} »</b>${code(p.nom)}${p.nomNaissance ? `, nom de naissance <b>« ${esc(p.nomNaissance)} »</b>${code(p.nomNaissance)}` : ''}, prénom <b>« ${esc(p.prenom)} »</b>${code(p.prenom)}.</p>
      <p>Électeurs de la liste importée sur cet appareil avec ce nom (ou un nom qui le contient) : ${memeNom.length ? '' : '<b>aucun</b>.'}</p>
      ${memeNom.length ? `<div class="tablewrap"><table data-notx="1"><tbody>${memeNom.map(x => `<tr><td><b>${esc(x.nom)}</b>${code(x.nom)} <b>${esc(x.prenom)}</b>${code(x.prenom)}</td><td class="small">${esc(x.et)} ${esc(x.cp)} · ${esc(x.co || x.st)}</td>${can('vot.modifier') ? `<td><button class="btn sm" onclick="UI.close();Controle.lier('${p.id}','${esc(norm(x.nom) + '|' + norm(x.prenom)).replace(/'/g, "\\'")}')">✔ C'est lui / elle</button></td>` : ''}</tr>`).join('')}</tbody></table></div>` : ''}
      <p class="small">${memePre} électeur(s) portent exactement ce prénom. Liste importée : ${L.length} électeurs, à partir de :<br>${srcs || 'aucun fichier'}</p>
      <p class="small mut">Si la personne figure dans ton fichier d'émargement mais pas ici, c'est que ce fichier n'a pas été importé sur cet appareil (ou a été ignoré à l'import) : réimporte-le dans « Électeurs & émargement ».</p>`, [{ label: 'Fermer' }], { wide: true });
  },
  /* index de rapprochement : mots du nom, 1er prénom, établissement */
  ridx() {
    if (Controle._ri && Controle._riFor === LE._idx) return Controle._ri;
    const parMot = new Map(), parEt = new Map(), add = (m, k, x) => { if (!k) return; (m.get(k) || m.set(k, []).get(k)).push(x); };
    (LE._idx || []).forEach(x => { Controle.mots(x.nom).forEach(w => { if (w.length >= 3) add(parMot, w, x); if (w.length >= 4) { add(parMot, 'n4:' + w.slice(0, 4), x); add(parMot, 'f4:' + w.slice(-4), x); } }); Controle.mots(x.prenom).forEach(w => w.length >= 3 && add(parMot, 'p:' + w, x)); add(parEt, x.ei, x); });
    const uaiEt = new Map(); (LE.d.et || []).forEach((e, i) => { const u = typeof Partic !== 'undefined' ? Partic.uaiDe(e[0], String(e[1] || '')) : ''; if (u) uaiEt.set(i, u); });
    Controle._ri = { parMot, parEt, uaiEt }; Controle._riFor = LE._idx; return Controle._ri;
  },
  /* score d'un électeur pour une fiche ; nom 0-3, prénom 0-3, établissement 0/2 */
  noter(p, x) {
    const R = Controle.ridx(), M = Controle.mots, a = M(x.nom), ap = M(x.prenom), ns = Controle.noms(p), pp = M(p.prenom), p1 = pp[0] || '', x1 = ap[0] || '';
    let nom = 0; ns.forEach(b => { if (b.every(w => a.includes(w)) || a.every(w => b.includes(w))) nom = 3; else if (nom < 3) { const jb = b.join(''), ja = a.join(''); if (b.some(w => w.length >= 4 && a.includes(w))) nom = Math.max(nom, 2.5); else if (Math.min(jb.length, ja.length) >= 4 && Controle.dist(jb, ja) <= (jb.length >= 8 ? 2 : 1)) nom = Math.max(nom, 2); } });
    let pre = 0; if (p1 && p1 === x1) pre = 3; else if (p1 && (ap.includes(p1) || pp.includes(x1))) pre = 2.5; else if (p1.length >= 4 && Controle.dist(p1, x1) <= 1) pre = 2; else if (p1 && x1 && p1[0] === x1[0]) pre = 0.5;
    const inv = ns.some(b => b.some(w => ap.includes(w))) && pp.some(w => a.includes(w));
    const u = R.uaiEt.get(x.ei), etab = u && (p.affectations || []).some(af => af.uai && MajLE.memeEtab(af.uai, u)) ? 2 : 0;
    return { x, nom, pre, etab, inv, s: inv ? 6 + etab : nom + pre + etab };
  },
  rapprocher(p) {
    if (!LE._idx || !LE._idx.length) return { sur: null, cands: [] };
    const sig = [p.nom, p.prenom, p.nomNaissance, (p.nomsAutres || []).join(','), (p.leNon || []).join(','), (p.affectations || []).map(a => a.uai).join(',')].join('|');
    if (Controle._rcFor !== LE._idx) { Controle._rc = new Map(); Controle._rcFor = LE._idx; }
    const c0 = Controle._rc.get(p.id); if (c0 && c0.sig === sig) return c0.r;
    const r = Controle._rapprocher(p); Controle._rc.set(p.id, { sig, r }); return r;
  },
  _rapprocher(p) {
    const R = Controle.ridx(), set = new Set(), M = Controle.mots;
    Controle.noms(p).forEach(b => b.forEach(w => { (R.parMot.get(w) || []).forEach(x => set.add(x)); if (w.length >= 4) { (R.parMot.get('n4:' + w.slice(0, 4)) || []).forEach(x => set.add(x)); (R.parMot.get('f4:' + w.slice(-4)) || []).forEach(x => set.add(x)); } }));
    M(p.prenom).forEach(w => (R.parMot.get(w) || []).forEach(x => { if (set.size < 4000) set.add(x); })); // inversion nom / prénom, fautes sur le nom
    M(p.prenom).forEach(w => (R.parMot.get('p:' + w) || []).forEach(x => set.add(x)));
    (p.affectations || []).forEach(af => { if (!af.uai) return; R.uaiEt.forEach((u, ei) => { if (MajLE.memeEtab(af.uai, u)) (R.parEt.get(ei) || []).forEach(x => set.add(x)); }); });
    const nv = p.leNon || [];
    const l = [...set].filter(x => !nv.includes(norm(x.nom) + '|' + norm(x.prenom))).map(x => Controle.noter(p, x)).filter(c => c.inv || (c.nom >= 2 && c.pre >= 2) || (c.nom >= 2.5 && c.etab) || (c.pre >= 2.5 && c.etab) || (c.nom >= 3 && c.pre >= 0.5)).sort((a, b) => b.s - a.s);
    const best = l[0], second = l[1];
    const surOk = best && (best.inv || (best.nom >= 2.5 && best.pre >= 2.5) || (best.nom >= 2 && best.pre >= 2 && best.etab)) && (!second || second.s < best.s - 0.9);
    return { sur: surOk ? best.x : null, cands: l.slice(0, 4) };
  },
  raison(c) { return [c.inv ? 'nom et prénom inversés' : '', c.nom >= 3 ? 'même nom' : c.nom >= 2.5 ? 'nom proche (nom composé, d\'usage ou de naissance)' : c.nom >= 2 ? 'nom à 1-2 lettres près' : '', c.pre >= 3 ? 'même prénom' : c.pre >= 2.5 ? 'prénom composé' : c.pre >= 2 ? 'prénom à 1 lettre près' : c.pre ? 'même initiale' : '', c.etab ? 'même établissement' : ''].filter(Boolean).join(', '); },
  /* « c'est la même personne » : lien mémorisé + votes de la liste reportés sur la fiche */
  lier(pid, cle) {
    Controle.invalider();
    const p = P.get(pid), x = (LE._idx || []).find(y => norm(y.nom) + '|' + norm(y.prenom) === cle); if (!p || !x) return;
    p.leCle = cle; if (norm(x.nom) !== norm(p.nom) && !Controle.noms(p).some(b => b.join(' ') === norm(x.nom))) p.nomsAutres = Array.from(new Set([...(p.nomsAutres || []), x.nom]));
    Controle.reporterVotes(p, x); P.touch(p); D.meta.equipeModif = nowISO(); log('Rapprochement avec la liste électorale', P.full(p) + ' = ' + x.nom + ' ' + x.prenom); save(); App.route();
  },
  pasLui(pid, cle) { Controle.invalider(); const p = P.get(pid); if (!p) return; p.leNon = Array.from(new Set([...(p.leNon || []), cle])); P.touch(p); save(); App.route(); },
  reporterVotes(p, x) {
    p.vote = p.vote || { contacts: [] }; p.vote.heures = p.vote.heures || {};
    x.sc.forEach(([si, dt]) => { if (!dt) return; const k = Scrutins.deLibelle(LE.d.sc[si] || ''); if (!k) return; Scrutins.marquer(p, k, dt.slice(0, 10), 'liste électorale (rapprochement)'); if (!p.vote.heures[k]) p.vote.heures[k] = dt; });
    p.vote.elec = Object.assign({}, p.vote.elec || {}, { corps: x.co, statut: x.st, etab: x.et, cp: x.cp, vu: todayISO() }); if (Scrutins.sync) Scrutins.sync(p);
  },
  /* reporte les votes de la liste sur les fiches retrouvées par rapprochement (le croisement des votes ne les avait pas reconnues) */
  reporterTous() {
    let n = 0; Controle.cahier().concat(Controle.retires()).forEach(p => { const x = Controle.trouve(p); if (!x || !x.nv) return; const av = JSON.stringify(p.vote.scrutins || {}); Controle.reporterVotes(p, x); if (JSON.stringify(p.vote.scrutins || {}) !== av) { P.touch(p); n++; } });
    if (n) { D.meta.equipeModif = nowISO(); log('Votes reportés depuis la liste électorale', plural(n, 'fiche')); save(); }
    return n;
  },
  dist(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; },
  /* électeurs proches (homonyme de nom, ou même prénom et nom à 1-2 lettres près) */
  proches(p) {
    const n = norm(p.nom), pr = Controle.pre1(p.prenom), r = [];
    (LE._idx || []).forEach(x => { const xn = norm(x.nom); if (xn === n || (Controle.pre1(x.prenom) === pr && Controle.dist(xn, n) <= 2)) r.push(x); });
    return r.slice(0, 4);
  },
  cahier() { return P.visibles().filter(p => !p.archive && p.statut !== 'RETR' && p.categorie !== 'externe' && !(p.vote && p.vote.horsListe)); },
  absents() {
    if (!LE._idx || !LE._idx.length) return [];
    const now = Date.now(); if (Controle._ab && Controle._abFor === LE._idx && now - Controle._abT < 15000) return Controle._ab.filter(p => Votants.ep(p));
    Controle._ab = Controle.cahier().filter(p => !Controle.trouve(p)); Controle._abFor = LE._idx; Controle._abT = now; return Controle._ab;
  },
  invalider() { Controle._ab = null; },
  retires() { return P.visibles().filter(p => p.vote && p.vote.horsListe); },
  badge() {
    if (!LE._idx) { if (!Controle._ch) { Controle._ch = true; LE.charger().then(() => UI.renderNav()).catch(() => { }); } return 0; }
    return Controle.absents().length;
  },
  retirer(ids, motif) {
    Controle.invalider();
    motif = String(motif || '').trim(); if (!motif) { UI.toast('Indique un motif', 'r'); return; }
    let n = 0; ids.forEach(id => { const p = P.get(id); if (!p) return; p.vote = p.vote || { contacts: [] }; p.vote.horsListe = { motif, date: nowISO(), par: ME ? ME.id : '' }; P.touch(p); n++; });
    if (n) { log('Retrait du cahier de votants', n + ' fiche(s) : ' + motif); D.meta.equipeModif = nowISO(); }
    Controle.sel.clear(); UI.toast(plural(n, 'personne retirée', 'personnes retirées') + ' du cahier', 'g'); UI.renderNav(); App.route();
  },
  retirerUn(id) { const i = document.querySelector(`[data-motif="${id}"]`); Controle.retirer([id], i ? i.value : ''); },
  retirerSel() { if (!Controle.sel.size) return UI.toast('Coche au moins une personne', 'r'); Controle.retirer([...Controle.sel], $('#ctl_motif').value); },
  remettre(id) { Controle.remettreIds([id]); },
  /* « est bien électeur » : vérifié un à un par le secrétaire, la fiche n'est plus signalée absente */
  verifier(ids) {
    Controle.invalider(); let n = 0;
    ids.forEach(id => { const p = P.get(id); if (!p || p.leVerifie) return; p.leVerifie = { date: nowISO(), par: ME.id }; P.touch(p); n++; });
    if (!n) return UI.toast('Aucune personne cochée', 'r');
    log('Électeurs validés à la main', plural(n, 'personne')); D.meta.equipeModif = nowISO(); Controle.sel.clear(); save();
    UI.toast(plural(n, 'personne validée', 'personnes validées') + ' comme électeur', 'g'); UI.renderNav(); App.route();
  },
  /* personnes retirées du cahier mais présentes dans la liste importée : remises d'office (et leurs votes repris) */
  reintegrer() {
    Controle.invalider(); const l = Controle.retires().filter(p => { const x = Controle.trouve(p); return x && !x.manuel; });
    l.forEach(p => { p.vote.reintegre = { date: nowISO(), motifRetrait: p.vote.horsListe.motif }; delete p.vote.horsListe; const x = Controle.trouve(p); if (x && x.nv) Controle.reporterVotes(p, x); P.touch(p); });
    if (l.length) { log('Réintégrées dans le cahier (présentes dans la liste électorale)', l.map(p => P.full(p)).join(', ')); D.meta.equipeModif = nowISO(); save(); }
    return l;
  },
  verifierSel() { Controle.verifier([...Controle.sel]); },
  annulerVerif(id) { Controle.invalider(); const p = P.get(id); if (!p) return; delete p.leVerifie; P.touch(p); save(); App.route(); },
  cocherAge() {
    const l = Controle.absents().filter(p => National.retraite(p) || (National.age(p) || 0) >= National.AGE_RETRAITE);
    Controle.sel = new Set(l.map(p => p.id)); $$('input.ctlsel').forEach(c => { const id = c.closest('tr').dataset.pid; c.checked = Controle.sel.has(id); });
    const e = $('#ctl_n'); if (e) e.textContent = Controle.sel.size; const m = $('#ctl_motif'); if (m) m.value = 'Retraité(e)';
    UI.toast(plural(l.length, 'personne cochée', 'personnes cochées') + ' : vérifie la liste, puis « Retirer la sélection »', 'g');
  },
  selR: new Set(), fR: { cat: '', motif: '' },
  remettreIds(ids) {
    Controle.invalider();
    let n = 0; ids.forEach(id => { const p = P.get(id); if (!p || !p.vote || !p.vote.horsListe) return; delete p.vote.horsListe; P.touch(p); n++; });
    if (!n) return UI.toast('Aucune personne cochée', 'r');
    D.meta.equipeModif = nowISO(); log('Remis dans le cahier de votants', plural(n, 'personne')); Controle.selR.clear(); save();
    UI.toast(plural(n, 'personne remise', 'personnes remises') + ' dans le cahier', 'g'); UI.renderNav(); App.route();
  },
  async remettreSel() {
    const ids = [...Controle.selR]; if (!ids.length) return UI.toast('Coche d\'abord les personnes à remettre', 'r');
    if (!await UI.confirm(`Remettre <b>${plural(ids.length, 'personne')}</b> dans le cahier de votants ? Elles compteront de nouveau dans le taux et les relances.`, 'Remettre')) return;
    Controle.remettreIds(ids);
  },
  cocherR(on) { $$('input.retsel').forEach(c => { if (c.closest('tr').style.display === 'none') return; c.checked = on; on ? Controle.selR.add(c.value) : Controle.selR.delete(c.value); }); Controle.majNR(); },
  majNR() { const e = $('#ret_n'); if (e) e.textContent = Controle.selR.size; },
  exporter() {
    exportXLSX('Cahier_absents_liste_electorale_' + todayISO() + '.xlsx', { Absents: Controle.absents().map(p => ({ Nom: p.nom, Prénom: p.prenom, 'Nom de naissance': p.nomNaissance || '', 'Âge': National.age(p) == null ? '' : National.age(p), 'Retraite': National.retraite(p) ? 'retraité·e' : (National.age(p) || 0) >= National.AGE_RETRAITE ? 'probable' : '', Catégorie: p.categorie, Statut: STATUT(p.statut)[1], Établissement: P.etab(p), Militant: userName(p.militant), 'Électeurs proches': Controle.proches(p).map(x => x.nom + ' ' + x.prenom + ' (' + x.et + ')').join(' ; ') })) });
  },
  async page() {
    await LE.charger();
    const L = LE._idx, non = LE.aNon(), mod = can('vot.modifier');
    let h = `<div class="pagehead"><div><h1>Contrôle cahier ↔ liste électorale</h1><div class="mut">Les personnes du cahier de votants qui n'apparaissent pas dans la liste électorale importée</div></div>
      <div class="toolbar"><a class="btn sec" href="#/liste-electorale">🗳 Électeurs & émargement</a></div></div>`;
    if (!L.length) { $('#main').innerHTML = h + `<div class="alert w">Aucune liste électorale importée sur cet appareil : importe d'abord les fichiers <b>emargement_….csv</b> (« Non émargé » et « Émargé ») dans <a href="#/liste-electorale">Électeurs & émargement</a>.</div>`; return; }
    if (!non) h += `<div class="alert r"><b>Attention : seuls les émargés ont été importés.</b> Une personne absente peut simplement ne pas avoir encore voté. Importe la liste <b>« Non émargé »</b> avant de retirer qui que ce soit.</div>`;
    Controle.invalider(); const reint = Controle.reintegrer(); if (reint.length) UI.toast(plural(reint.length, 'personne retirée réintégrée', 'personnes retirées réintégrées') + ' dans le cahier : elles figurent dans la liste électorale', 'g');
    const nRep = Controle.reporterTous(); if (nRep) UI.toast(plural(nRep, 'fiche retrouvée par rapprochement', 'fiches retrouvées par rapprochement') + ' : votes de la liste reportés', 'g');
    const ab = Controle.absents(), re = Controle.retires();
    const dl = `<datalist id="ctl_motifs">${Controle.MOTIFS.map(m => `<option value="${esc(m)}">`).join('')}</datalist>`;
    h += dl + `<div class="tiles"><div class="tile" style="cursor:default"><div class="n">${Controle.cahier().length}</div><div class="l">personnes dans le cahier</div></div><div class="tile" style="cursor:default;border-top-color:var(--bord)"><div class="n">${ab.length}</div><div class="l">absentes de la liste électorale</div></div><div class="tile" style="cursor:default;border-top-color:#E86800"><div class="n">${ab.filter(p => National.retraite(p) || (National.age(p) || 0) >= National.AGE_RETRAITE).length}</div><div class="l">dont retraité·es ou ${National.AGE_RETRAITE} ans et plus (retraite probable)</div></div><div class="tile" style="cursor:default"><div class="n">${re.length}</div><div class="l">déjà retirées du cahier</div></div><div class="tile" style="cursor:default"><div class="n">${L.length}</div><div class="l">électeurs dans la liste importée</div></div></div>
      <div class="alert small">Rapprochement automatique : même nom et même prénom (nom d'usage, de naissance ou autre nom connu, noms et prénoms composés), puis fautes de frappe, nom et prénom inversés, prénom composé, même établissement. Les cas sûrs sont reconnus d'office (et leurs votes reportés) ; pour les autres, les électeurs ressemblants sont proposés : <b>« ✔ C'est lui / elle »</b> lie la fiche à l'électeur (et reporte ses votes), « ✗ » écarte la proposition. Une personne retirée disparaît du cahier, des relances et des envois, mais sa fiche est conservée et peut être remise à tout moment.</div>`;
    if (ab.length) {
      h += `<div class="card"><div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center"><h3 style="margin:0;flex:1">${plural(ab.length, 'personne absente', 'personnes absentes')} de la liste électorale</h3><button class="btn sm sec" onclick="Controle.exporter()">Exporter (Excel)</button></div>
        ${mod ? `<div class="toolbar" style="margin:.6rem 0"><button class="btn sm sec" onclick="Controle.cocherAge()" title="Coche les absents retraités connus ou de ${National.AGE_RETRAITE} ans ou plus">☑ Cocher les retraités et retraites probables (${ab.filter(p => National.retraite(p) || (National.age(p) || 0) >= National.AGE_RETRAITE).length})</button> <label class="small"><input type="checkbox" onchange="Controle.sel.clear();if(this.checked)Controle.absents().forEach(p=>Controle.sel.add(p.id));document.querySelectorAll('input.ctlsel').forEach(c=>c.checked=this.checked);document.getElementById('ctl_n').textContent=Controle.sel.size"> tout cocher</label> <input id="ctl_motif" list="ctl_motifs" placeholder="Motif pour la sélection" style="min-width:260px" value="Absent(e) de la liste électorale"> <button class="btn sm" style="background:#1a7f37" onclick="Controle.verifierSel()" title="Les personnes cochées sont bien sur la liste électorale (vérifié)">✔ Électeurs vérifiés (sélection)</button> <button class="btn sm" onclick="Controle.retirerSel()">Retirer la sélection (<span id="ctl_n">0</span>)</button></div>` : ''}
        <div class="tablewrap"><table data-tx="controle-liste"><thead><tr>${mod ? '<th></th>' : ''}<th>Nom</th><th>Prénom</th><th>Âge</th><th>Catégorie</th><th>Statut</th><th>Établissement</th><th>Militant</th><th>Électeurs proches dans la liste</th>${mod ? '<th>Motif</th><th></th>' : ''}</tr></thead><tbody>${ab.map(p => {
          const pr = Controle.rapprocher(p).cands;
          const ag = National.age(p), retr = National.retraite(p), prob = !retr && (ag || 0) >= National.AGE_RETRAITE;
          return `<tr data-pid="${p.id}">${mod ? `<td><input type="checkbox" class="ctlsel" ${Controle.sel.has(p.id) ? 'checked' : ''} onchange="this.checked?Controle.sel.add('${p.id}'):Controle.sel.delete('${p.id}');document.getElementById('ctl_n').textContent=Controle.sel.size"></td>` : ''}<td><a href="#/fiche/${p.id}"><b>${esc(p.nom)}</b></a>${p.nomNaissance ? `<br><span class="small mut">né(e) ${esc(p.nomNaissance)}</span>` : ''}<br><button class="btn sm ghost" style="padding:.05rem .4rem" onclick="Controle.pourquoi('${p.id}')">🔍 Pourquoi ?</button></td><td>${esc(p.prenom)}</td><td class="num" data-v="${ag == null ? '' : ag}">${ag == null ? '<span class="mut small">?</span>' : ag}${retr ? '<br><span class="tag ko small">retraité·e</span>' : prob ? '<br><span class="tag w small" title="' + National.AGE_RETRAITE + ' ans ou plus : retraite probable">retraite ?</span>' : ''}</td><td class="small">${esc(REF.categories[p.categorie] || p.categorie || '')}${p.categorie === 'adherent' ? '<br>' + P.cotisTag(p) : ''}</td><td class="small">${esc(STATUT(p.statut)[1])}</td><td class="small">${esc(P.etab(p))}</td><td class="small">${esc(userName(p.militant))}</td>
            <td class="small">${pr.length ? pr.map(c => { const x = c.x, k = norm(x.nom) + '|' + norm(x.prenom); return `<div style="padding:.15rem 0"><b>${esc(x.nom)} ${esc(x.prenom)}</b> <span class="mut">${esc(x.et)} ${esc(x.cp)} · ${esc(x.co || x.st)}${x.nv ? ' · a voté' : ''}</span><br><span class="mut">${esc(Controle.raison(c))}</span>${mod ? ` <button class="btn sm" onclick="Controle.lier('${p.id}','${esc(k).replace(/'/g, "\\'")}')">✔ C'est lui / elle</button> <button class="btn sm ghost" onclick="Controle.pasLui('${p.id}','${esc(k).replace(/'/g, "\\'")}')">✗</button>` : ''}</div>`; }).join('<hr style="margin:.2rem 0;border:0;border-top:1px dashed var(--line)">') : '<span class="mut">aucun électeur ressemblant</span>'}</td>
            ${mod ? `<td><input data-motif="${p.id}" list="ctl_motifs" placeholder="Motif" style="min-width:190px" value="${retr || prob ? 'Retraité(e)' : 'Absent(e) de la liste électorale'}"></td><td class="nowrap"><button class="btn sm" style="background:#1a7f37" onclick="Controle.verifier(['${p.id}'])" title="J'ai vérifié : cette personne est bien sur la liste électorale">✔ Électeur vérifié</button> <button class="btn sm" onclick="Controle.retirerUn('${p.id}')">Retirer</button></td>` : ''}</tr>`;
        }).join('')}</tbody></table></div></div>`;
    } else h += `<div class="alert g">✔ Toutes les personnes du cahier de votants figurent dans la liste électorale importée.</div>`;
    if (re.length) {
      const fR = Controle.fR, cats = [...new Set(re.map(p => p.categorie || ''))].sort(), motifs = [...new Set(re.map(p => p.vote.horsListe.motif || ''))].sort();
      if (fR.cat && !cats.includes(fR.cat)) fR.cat = ''; if (fR.motif && !motifs.includes(fR.motif)) fR.motif = '';
      const trouves = re.filter(p => Controle.trouve(p));
      const reV = re.filter(p => (!fR.cat || (p.categorie || '') === fR.cat) && (!fR.motif || p.vote.horsListe.motif === fR.motif));
      const sel = (k, v, opts, lib) => `<select onchange="Controle.fR.${k}=this.value;Controle.selR.clear();Controle.page()"><option value="">${lib}</option>${opts.map(o => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(k === 'cat' ? (REF.categories[o] || o || '—') : (o || '—'))} (${re.filter(p => (k === 'cat' ? (p.categorie || '') : p.vote.horsListe.motif) === o).length})</option>`).join('')}</select>`;
      h += `<div class="card"><h3 style="margin-top:0">Retirées du cahier de votants (${re.length})</h3>
        ${mod ? `<div class="toolbar" style="margin:.4rem 0">${sel('cat', fR.cat, cats, 'Toutes catégories')}${sel('motif', fR.motif, motifs, 'Tous motifs')}
          <button class="btn sm sec" onclick="Controle.cocherR(true)">Tout cocher (affichées)</button><button class="btn sm sec" onclick="Controle.cocherR(false)">Tout décocher</button>
          <button class="btn sm" onclick="Controle.remettreSel()">↶ Remettre dans le cahier (<span id="ret_n">${Controle.selR.size}</span>)</button>${trouves.length ? `<button class="btn sm" style="background:#1a7f37" onclick="Controle.selR=new Set(${esc(JSON.stringify(trouves.map(p => p.id)))});Controle.remettreSel()">↶ Remettre les ${trouves.length} retrouvé(e)s dans la liste</button>` : ''}</div>
          <p class="small mut" style="margin:.2rem 0">Clique sur un titre de colonne pour trier ou filtrer (établissement, date, motif…) ; « Tout cocher » ne coche que les lignes affichées.</p>` : ''}
        <div class="tablewrap"><table data-tx="controle-retires"><thead><tr>${mod ? '<th></th>' : ''}<th>Nom</th><th>Prénom</th><th>Catégorie</th><th>Établissement</th><th>Motif</th><th>Retiré(e) le</th><th>Par</th><th>Dans la liste ?</th>${mod ? '<th></th>' : ''}</tr></thead><tbody>${reV.map(p => { const t = Controle.trouve(p); return `<tr data-pid="${p.id}">${mod ? `<td><input type="checkbox" class="retsel" value="${p.id}" ${Controle.selR.has(p.id) ? 'checked' : ''} onchange="this.checked?Controle.selR.add(this.value):Controle.selR.delete(this.value);Controle.majNR()"></td>` : ''}<td><a href="#/fiche/${p.id}"><b>${esc(p.nom)}</b></a></td><td>${esc(p.prenom)}</td><td class="small">${esc(REF.categories[p.categorie] || p.categorie || '')}</td><td class="small">${esc(P.etab(p))}</td><td>${esc(p.vote.horsListe.motif)}</td><td class="small">${fmtDT(p.vote.horsListe.date)}</td><td class="small">${esc(userName(p.vote.horsListe.par))}</td><td class="small">${t ? `<span class="tag w">⚠ trouvé(e) : ${esc(t.et)}</span>` : 'non'}</td>${mod ? `<td><button class="btn sm sec" onclick="Controle.remettre('${p.id}')">↶ Remettre</button></td>` : ''}</tr>`; }).join('')}</tbody></table></div></div>`;
    }
    const ver = Controle.cahier().filter(p => p.leVerifie);
    if (ver.length) h += `<details class="card"><summary><b>Validées à la main comme électeurs (${ver.length})</b> <span class="small mut">absentes de la liste importée, mais vérifiées une à une</span></summary><div class="tablewrap"><table data-notx="1"><tbody>${ver.map(p => `<tr><td><a href="#/fiche/${p.id}"><b>${esc(P.full(p))}</b></a></td><td class="small">${esc(P.etab(p))}</td><td class="small">validé le ${fmtDT(p.leVerifie.date)} par ${esc(userName(p.leVerifie.par))}</td>${mod ? `<td><button class="btn sm sec" onclick="Controle.annulerVerif('${p.id}')">↶ Annuler</button></td>` : ''}</tr>`).join('')}</tbody></table></div></details>`;
    $('#main').innerHTML = h;
  }
};
App.routes['controle-liste'] = () => Controle.page();

/* =========================================================
   Mise à jour des fiches depuis la liste électorale (n°100)
   Pour chaque fiche reconnue sans ambiguïté (nom + prénom, nom de naissance
   ou autre nom ; établissement pour départager), propose : affectation
   principale, statut (d'après statut + corps de la liste), civilité.
   Rien n'est appliqué sans validation (cases à cocher).
   ========================================================= */
const MajLE = {
  NE_PAS_ECRASER: { DOC: ['CERT'], DDFPT: ['PLP', 'CERT', 'AGREG', 'CONTR'], PERDIR: [] },
  statutDe(st, co) {
    const c = norm(co), s = norm(st), stag = s === 'stagiaire';
    if (/lycee professionnel/.test(c)) return stag ? 'PLP_STAG' : 'PLP';
    if (/certifies/.test(c)) return 'CERT';
    if (/agreges|chaires sup/.test(c)) return 'AGREG';
    if (/professeurs ecoles|instituteurs/.test(c)) return 'PE';
    if (/accompagnants eleves/.test(c)) return 'AESH';
    if (/assistant d education/.test(c)) return 'AED';
    if (/conseillers principaux education/.test(c)) return 'CPE';
    if (/psychologues/.test(c)) return 'PSYEN';
    if (/personnels direction/.test(c)) return 'PERDIR';
    if (/infirmi|service social|medecins/.test(c)) return 'SANTE';
    if (/adj admi|secretaires admi|attaches admi|adj tech|techniciens|ingenieurs|administrateurs/.test(c)) return 'ADM';
    if (/contractuel|maitre delegue|maitres auxiliaires|professeur contractuel/.test(c)) return 'CONTR';
    return ''; // EPS, inspecteurs, non applicable… : pas de correspondance sûre
  },
  _res: null, coch: new Set(),
  /* même établissement : même UAI racine, ou SEP non rattachée et lycée du même code postal dont le nom est repris */
  memeEtab(a, b) {
    if (!a || !b) return false; const ra = SEP.racine(a), rb = SEP.racine(b); if (ra === rb) return true;
    const ea = D.etablissements.find(x => x.uai === a), eb = D.etablissements.find(x => x.uai === b); if (!ea || !eb || String(ea.cp).slice(0, 2) !== String(eb.cp).slice(0, 2) || (String(ea.cp) !== String(eb.cp) && norm(ea.ville || '') !== norm(eb.ville || ''))) return false;
    const [s, l] = SEP.est(ea) ? [ea, eb] : SEP.est(eb) ? [eb, ea] : [null, null]; if (!s) return false;
    const ms = SEP.mots(s.nom), ml = SEP.mots(l.nom); return ml.length > 0 && ml.every(w => ms.includes(w));
  },
  analyser() {
    const L = LE._idx || [], byN = new Map();
    L.forEach(x => { const k = norm(x.nom) + '|' + norm(x.prenom); (byN.get(k) || byN.set(k, []).get(k)).push(x); });
    const R = { etab: [], statut: [], civ: [], elec: [], ambigus: [], reconnus: 0 };
    D.personnes.filter(p => !p.archive && p.statut !== 'RETR').forEach(p => {
      const noms = [p.nom, p.nomNaissance, ...(p.nomsAutres || [])].filter(Boolean);
      let c = Array.from(new Set(noms.flatMap(n => byN.get(norm(n) + '|' + norm(p.prenom)) || [])));
      if (!c.length) { const x = Controle.trouve(p); if (!x || x.manuel) return; c = [x]; }
      const racines = P.uais(p), uaiDe = x => { const u = Partic.uaiDe(x.et, String(x.cp || '')); return u ? SEP.racine(u) : ''; };
      const dejaLa = u => !!u && (p.affectations || []).some(a => MajLE.memeEtab(a.uai, u));
      if (c.length > 1) { const c2 = c.filter(x => dejaLa(uaiDe(x))); if (c2.length) c = c2; }
      const memeStatut = c.every(x => x.st === c[0].st && x.co === c[0].co);
      if (c.length > 1 && !memeStatut) { R.ambigus.push([p, c]); return; }
      R.reconnus++; const x = c[0];
      // informations de la liste (servent au calcul des scrutins) : enregistrées sans demander
      if (!p.vote.elec || p.vote.elec.statut !== x.st || p.vote.elec.corps !== x.co || (c.length === 1 && p.vote.elec.etab !== x.et)) R.elec.push([p, { corps: x.co, statut: x.st, etab: c.length === 1 ? x.et : (p.vote.elec || {}).etab || '', cp: c.length === 1 ? x.cp : (p.vote.elec || {}).cp || '', vu: todayISO() }]);
      // affectation (seulement si une seule ligne : pas de complément de service ambigu)
      if (c.length === 1) {
        const u = uaiDe(x);
        const pr = (p.affectations || []).find(a => a.principal) || (p.affectations || [])[0];
        if (u && !dejaLa(u)) { const e = D.etablissements.find(y => y.uai === u); R.etab.push({ id: 'e' + p.id, p, avant: P.etab(p) || '—', apres: (e ? e.nom + (e.ville ? ' (' + e.ville + ')' : '') : x.et), liste: x.et + ' ' + x.cp, uai: u }); }
        else if (u && pr && !MajLE.memeEtab(pr.uai, u)) R.etab.push({ id: 'e' + p.id, p, avant: P.etab(p) || '—', apres: 'principal : ' + x.et, liste: x.et + ' ' + x.cp, uai: u, principalSeul: true });
        else if (!u && x.et && norm(P.etab(p)) !== norm(x.et)) R.etab.push({ id: 'e' + p.id, p, avant: P.etab(p) || '—', apres: x.et + ' (établissement hors de notre référentiel)', liste: x.et + ' ' + x.cp, uai: '', nomSeul: x.et });
      }
      const ns = MajLE.statutDe(x.st, x.co);
      if (ns && ns !== p.statut && !(MajLE.NE_PAS_ECRASER[p.statut] && (MajLE.NE_PAS_ECRASER[p.statut].length === 0 || MajLE.NE_PAS_ECRASER[p.statut].includes(ns))))
        R.statut.push({ id: 's' + p.id, p, avant: p.statut ? STATUT(p.statut)[1] : '—', apres: STATUT(ns)[1], liste: x.st + ' · ' + x.co, code: ns });
      const civ = /^m(\.|onsieur)?$/i.test(x.civ) ? 'M.' : /^(mme|madame)$/i.test(x.civ) ? 'Mme' : '';
      if (civ && !p.civilite) R.civ.push({ id: 'c' + p.id, p, avant: '—', apres: civ, liste: x.civ, civ });
    });
    MajLE._res = R; MajLE.coch = new Set([...R.etab, ...R.statut, ...R.civ].map(c => c.id));
    return R;
  },
  async page() {
    await LE.charger();
    let h = `<div class="pagehead"><div><h1>Mettre à jour les fiches depuis la liste électorale</h1><div class="mut">Affectation, statut et civilité des personnes de notre fichier reconnues dans la liste d'émargement</div></div><div class="toolbar"><a class="btn sec" href="#/liste-electorale">🗳 Électeurs & émargement</a></div></div>`;
    if (!LE._idx.length) { $('#main').innerHTML = h + '<div class="alert w">Aucune liste électorale importée sur cet appareil.</div>'; return; }
    const R = MajLE._res || MajLE.analyser();
    const sect = (k, titre, l) => !l.length ? '' : `<div class="card"><div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center"><h3 style="margin:0;flex:1">${titre} (${l.length})</h3><button class="btn sm sec" onclick="MajLE.tout('${k}',true)">Tout cocher</button><button class="btn sm sec" onclick="MajLE.tout('${k}',false)">Tout décocher</button></div>
      <div class="tablewrap"><table data-tx="majle-${k}"><thead><tr><th></th><th>Nom</th><th>Dans notre fichier</th><th>Devient</th><th>Selon la liste électorale</th></tr></thead><tbody>${l.map(c => `<tr data-pid="${c.p.id}"><td><input type="checkbox" class="mle mle-${k}" data-id="${c.id}" ${MajLE.coch.has(c.id) ? 'checked' : ''} onchange="this.checked?MajLE.coch.add('${c.id}'):MajLE.coch.delete('${c.id}');MajLE.compte()"></td><td><a href="#/fiche/${c.p.id}"><b>${esc(P.full(c.p))}</b></a><div class="small mut">${esc(c.p.categorie || '')}</div></td><td class="small"><span class="diffold">${esc(c.avant)}</span></td><td class="small"><b>${esc(c.apres)}</b></td><td class="small mut">${esc(c.liste)}</td></tr>`).join('')}</tbody></table></div></div>`;
    const n = R.etab.length + R.statut.length + R.civ.length;
    h += `<div class="tiles"><div class="tile" style="cursor:default"><div class="n">${R.reconnus}</div><div class="l">fiches reconnues dans la liste</div></div><div class="tile" style="cursor:default"><div class="n">${R.etab.length}</div><div class="l">affectations différentes</div></div><div class="tile" style="cursor:default"><div class="n">${R.statut.length}</div><div class="l">statuts différents</div></div><div class="tile" style="cursor:default"><div class="n">${R.civ.length}</div><div class="l">civilités à compléter</div></div></div>
      <div class="alert small">La liste d'émargement du rectorat est récente et officielle : elle fait foi pour l'affectation et le statut au moment du vote. Vérifie quand même les lignes surprenantes (complément de service, changement en cours d'année, homonyme). Les DDFPT, documentalistes et personnels de direction ne sont jamais rétrogradés. Les fiches non cochées ne sont pas modifiées.</div>
      ${n ? `<div class="card" style="position:sticky;top:110px;z-index:5"><button class="btn" onclick="MajLE.appliquer()">✓ Appliquer les <span id="mle_n">${MajLE.coch.size}</span> modification(s) cochée(s)</button> <button class="btn sec" onclick="MajLE._res=null;MajLE.page()">↻ Recalculer</button></div>` : '<div class="alert g">✔ Les fiches reconnues sont déjà à jour (affectation, statut, civilité).</div>'}
      ${MajLE.derniere()}
      ${sect('etab', '🏫 Affectation principale', R.etab)}${sect('statut', '👤 Statut', R.statut)}${sect('civ', 'Civilité', R.civ)}
      ${R.ambigus.length ? `<details class="card"><summary><b>Homonymes à vérifier à la main (${R.ambigus.length})</b> <span class="small mut">plusieurs électeurs portent ce nom avec des statuts différents : aucune modification proposée</span></summary>${R.ambigus.map(([p, c]) => `<div class="small" style="padding:.3rem 0;border-top:1px solid #eee"><a href="#/fiche/${p.id}"><b>${esc(P.full(p))}</b></a> (${esc(P.etab(p))}) : ${c.map(x => esc(x.st + ' · ' + x.co + ' · ' + x.et + ' ' + x.cp)).join(' | ')}</div>`).join('')}</details>` : ''}`;
    $('#main').innerHTML = h;
  },
  compte() { const e = $('#mle_n'); if (e) e.textContent = MajLE.coch.size; },
  tout(k, on) { $$('input.mle-' + k).forEach(c => { c.checked = on; on ? MajLE.coch.add(c.dataset.id) : MajLE.coch.delete(c.dataset.id); }); MajLE.compte(); },
  /* informations de vote (statut, corps, établissement de la liste) : toujours mises à jour, sans demander */
  majElec(R) { R.elec.forEach(([p, e]) => { p.vote.elec = Object.assign({}, p.vote.elec || {}, e); if (typeof Scrutins !== 'undefined' && Scrutins.sync) Scrutins.sync(p); }); return R.elec.length; },
  appliquer(silencieux) {
    const R = MajLE._res; if (!R) return; const fait = new Map(), add = (p, f) => { const l = fait.get(p) || []; l.push(f); fait.set(p, l); };
    const trace = []; const note = (c, champ, avant) => trace.push({ pid: c.p.id, champ, avant, libAvant: c.avant, libApres: c.apres });
    R.etab.filter(c => MajLE.coch.has(c.id)).forEach(c => {
      const p = c.p, e = D.etablissements.find(y => y.uai === c.uai);
      note(c, 'affectations', JSON.parse(JSON.stringify(p.affectations || [])));
      if (c.principalSeul) { const b = p.affectations.find(x => MajLE.memeEtab(x.uai, c.uai)); if (b) { p.affectations.forEach(x => x.principal = x === b); p.affectations.sort((x, y) => y.principal - x.principal); add(p, 'affectations'); add(p, 'etabUAI'); add(p, 'etabNom'); return; } }
      let a = p.affectations.find(x => x.principal) || p.affectations[0];
      if (!a) { a = { uai: '', nom: '', ville: '', principal: true }; p.affectations.push(a); }
      p.affectationsAnciennes = [...(p.affectationsAnciennes || []), { uai: a.uai, nom: a.nom, ville: a.ville, jusqu: todayISO(), source: 'liste électorale' }].filter(x => x.uai || x.nom);
      a.uai = c.uai; a.nom = e ? e.nom : (c.nomSeul || c.apres); a.ville = e ? e.ville || '' : ''; a.principal = true; a.source = 'liste électorale'; p.affectations.forEach(x => { if (x !== a) x.principal = false; });
      add(p, 'affectations'); add(p, 'etabUAI'); add(p, 'etabNom'); // la liste électorale prime : protégée contre l'écrasement par un fichier national plus ancien
    });
    R.statut.filter(c => MajLE.coch.has(c.id)).forEach(c => { note(c, 'statut', c.p.statut || ''); c.p.statut = c.code; add(c.p, 'statut'); });
    R.civ.filter(c => MajLE.coch.has(c.id)).forEach(c => { note(c, 'civilite', c.p.civilite || ''); c.p.civilite = c.civ; add(c.p, 'civilite'); });
    MajLE.majElec(R);
    fait.forEach((f, p) => P.touch(p, f));
    if (fait.size) { log('Fiches mises à jour depuis la liste électorale', plural(fait.size, 'fiche') + ' (affectation ' + R.etab.filter(c => MajLE.coch.has(c.id)).length + ', statut ' + R.statut.filter(c => MajLE.coch.has(c.id)).length + ', civilité ' + R.civ.filter(c => MajLE.coch.has(c.id)).length + ')'); D.meta.equipeModif = nowISO(); }
    if (trace.length) D.meta.majLE = { date: nowISO(), modifs: trace };
    save(); if (!silencieux) UI.toast(plural(fait.size, 'fiche mise à jour', 'fiches mises à jour'), 'g');
    MajLE._res = null; if (!silencieux) MajLE.page();
    return { fiches: fait.size, modifs: trace.length };
  },
  /* annuler une modification de la dernière mise à jour */
  annuler(i) {
    const m = D.meta.majLE, t = m && m.modifs[i]; const p = t && P.get(t.pid); if (!p) return;
    p[t.champ] = t.avant; P.touch(p, [t.champ]); t.annule = nowISO(); log('Mise à jour depuis la liste électorale annulée', P.full(p) + ' : ' + t.champ); save(); MajLE.page();
  },
  derniere() {
    const m = D.meta.majLE; if (!m || !m.modifs.length) return '';
    const lib = { affectations: 'Affectation', statut: 'Statut', civilite: 'Civilité' };
    return `<details class="card"><summary><b>Dernière mise à jour des fiches : ${fmtDT(m.date)}</b> <span class="small mut">${plural(m.modifs.filter(x => !x.annule).length, 'modification')} appliquée(s) — cliquer pour voir ou annuler</span></summary>
      <div class="tablewrap" style="max-height:50vh;overflow:auto"><table data-notx="1"><thead><tr><th>Nom</th><th>Champ</th><th>Avant</th><th>Après</th><th></th></tr></thead><tbody>${m.modifs.map((t, i) => { const p = P.get(t.pid); return p ? `<tr><td><a href="#/fiche/${p.id}"><b>${esc(P.full(p))}</b></a></td><td class="small">${lib[t.champ] || t.champ}</td><td class="small"><span class="diffold">${esc(t.libAvant)}</span></td><td class="small"><b>${esc(t.libApres)}</b></td><td>${t.annule ? '<span class="small mut">annulée</span>' : can('adh.modifier') ? `<button class="btn sm sec" onclick="MajLE.annuler(${i})">↶ Annuler</button>` : ''}</td></tr>` : ''; }).join('')}</tbody></table></div></details>`;
  }
};
App.routes['maj-fiches-liste'] = () => { MajLE._res = null; MajLE.page(); };
