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
      const ci = { civ: c(/^civilite/), nom: c(/^nom$/), pre: c(/^prenom/), st: c(/^statut/), co: c(/^corps/), sc: c(/scrutin/), et: c(/^etablissement/), cp: c(/code postal/), dt: c(/date/) };
      if (ci.nom < 0 || ci.pre < 0 || ci.sc < 0) { UI.toast(f.name + ' : colonnes Nom, Prénom, Scrutin introuvables', 'r'); continue; }
      const r = LE.fusionner(rows, ci, votants); Object.keys(bilan).forEach(k => bilan[k] += r[k]);
      LE.d.sources.push({ fichier: f.name, recu: nowISO(), lignes: r.lignes, votes: r.votes, non: r.non });
    }
    await LE.enregistrer(); log('Liste électorale importée', fs.map(f => f.name).join(', ') + ' : ' + bilan.lignes + ' lignes');
    const ch = await UI.modal('Liste d\'émargement intégrée', `<ul><li><b>${bilan.lignes}</b> lignes lues : <b>${bilan.votes}</b> votes, <b>${bilan.non}</b> scrutins non émargés</li><li><b>${bilan.nouvellesP}</b> nouvelle(s) personne(s) ; liste totale : <b>${LE._idx.length}</b> électeurs</li></ul>
      ${LE.aNon() ? '' : '<p class="small alert w">Pour avoir la totalité des électeurs et les taux d\'avancement, récupère aussi la liste en cochant <b>« Non émargé »</b> sur le portail et importe-la ici (une fois suffit, puis chaque jour la liste des émargés).</p>'}
      <p>Cocher aussi « a voté » pour nos collègues du cahier de votants ?</p>`, [{ label: 'Plus tard', value: false }, { label: 'Mettre à jour le cahier', value: true }]);
    if (ch && votants.length) await Votants.croiser(votants, { fichier: fs.map(f => f.name).join(', ') }, 'votants');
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
      <div class="toolbar">${can('vot.modifier') ? '<button class="btn" onclick="LE.importer()">⇪ Importer une liste d\'émargement (CSV)</button>' : ''}${L.length ? '<button class="btn sec" onclick="LE.exporter()">Exporter (Excel)</button>' : ''}${L.length && can('vot.modifier') ? '<button class="btn ghost" onclick="LE.vider()">Effacer la liste</button>' : ''}</div></div>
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
