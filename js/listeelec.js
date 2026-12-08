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
      <div class="toolbar">${can('vot.modifier') ? '<button class="btn" onclick="LE.importer()">⇪ Importer une liste d\'émargement (CSV)</button>' : ''}${L.length ? '<button class="btn sec" onclick="LE.exporter()">Exporter (Excel)</button>' : ''}${L.length ? '<a class="btn sec" href="#/controle-liste">🔎 Contrôle cahier ↔ liste</a>' : ''}${L.length && can('vot.modifier') ? '<button class="btn ghost" onclick="LE.vider()">Effacer la liste</button>' : ''}</div></div>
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
  trouve(p) {
    const cands = Controle.idx().get(Controle.pre1(p.prenom)) || []; if (!cands.length) return null;
    const ns = Controle.noms(p);
    return cands.find(x => { const a = Controle.mots(x.nom); return ns.some(b => b.every(w => a.includes(w)) || a.every(w => b.includes(w))); }) || null;
  },
  dist(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; },
  /* électeurs proches (homonyme de nom, ou même prénom et nom à 1-2 lettres près) */
  proches(p) {
    const n = norm(p.nom), pr = Controle.pre1(p.prenom), r = [];
    (LE._idx || []).forEach(x => { const xn = norm(x.nom); if (xn === n || (Controle.pre1(x.prenom) === pr && Controle.dist(xn, n) <= 2)) r.push(x); });
    return r.slice(0, 4);
  },
  cahier() { return P.visibles().filter(p => !p.archive && p.statut !== 'RETR' && p.categorie !== 'externe' && !(p.vote && p.vote.horsListe)); },
  absents() { if (!LE._idx || !LE._idx.length) return []; return Controle.cahier().filter(p => !Controle.trouve(p)); },
  retires() { return P.visibles().filter(p => p.vote && p.vote.horsListe); },
  badge() {
    if (!LE._idx) { if (!Controle._ch) { Controle._ch = true; LE.charger().then(() => UI.renderNav()).catch(() => { }); } return 0; }
    return Controle.absents().length;
  },
  retirer(ids, motif) {
    motif = String(motif || '').trim(); if (!motif) { UI.toast('Indique un motif', 'r'); return; }
    let n = 0; ids.forEach(id => { const p = P.get(id); if (!p) return; p.vote = p.vote || { contacts: [] }; p.vote.horsListe = { motif, date: nowISO(), par: ME ? ME.id : '' }; P.touch(p); n++; });
    if (n) { log('Retrait du cahier de votants', n + ' fiche(s) : ' + motif); D.meta.equipeModif = nowISO(); }
    Controle.sel.clear(); UI.toast(plural(n, 'personne retirée', 'personnes retirées') + ' du cahier', 'g'); UI.renderNav(); App.route();
  },
  retirerUn(id) { const i = document.querySelector(`[data-motif="${id}"]`); Controle.retirer([id], i ? i.value : ''); },
  retirerSel() { if (!Controle.sel.size) return UI.toast('Coche au moins une personne', 'r'); Controle.retirer([...Controle.sel], $('#ctl_motif').value); },
  remettre(id) { const p = P.get(id); if (!p || !p.vote) return; delete p.vote.horsListe; P.touch(p); D.meta.equipeModif = nowISO(); log('Remis dans le cahier de votants', P.full(p)); UI.renderNav(); App.route(); },
  exporter() {
    exportXLSX('Cahier_absents_liste_electorale_' + todayISO() + '.xlsx', { Absents: Controle.absents().map(p => ({ Nom: p.nom, Prénom: p.prenom, 'Nom de naissance': p.nomNaissance || '', Catégorie: p.categorie, Statut: STATUT(p.statut)[1], Établissement: P.etab(p), Militant: userName(p.militant), 'Électeurs proches': Controle.proches(p).map(x => x.nom + ' ' + x.prenom + ' (' + x.et + ')').join(' ; ') })) });
  },
  async page() {
    await LE.charger();
    const L = LE._idx, non = LE.aNon(), mod = can('vot.modifier');
    let h = `<div class="pagehead"><div><h1>Contrôle cahier ↔ liste électorale</h1><div class="mut">Les personnes du cahier de votants qui n'apparaissent pas dans la liste électorale importée</div></div>
      <div class="toolbar"><a class="btn sec" href="#/liste-electorale">🗳 Électeurs & émargement</a></div></div>`;
    if (!L.length) { $('#main').innerHTML = h + `<div class="alert w">Aucune liste électorale importée sur cet appareil : importe d'abord les fichiers <b>emargement_….csv</b> (« Non émargé » et « Émargé ») dans <a href="#/liste-electorale">Électeurs & émargement</a>.</div>`; return; }
    if (!non) h += `<div class="alert r"><b>Attention : seuls les émargés ont été importés.</b> Une personne absente peut simplement ne pas avoir encore voté. Importe la liste <b>« Non émargé »</b> avant de retirer qui que ce soit.</div>`;
    const ab = Controle.absents(), re = Controle.retires();
    const dl = `<datalist id="ctl_motifs">${Controle.MOTIFS.map(m => `<option value="${esc(m)}">`).join('')}</datalist>`;
    h += dl + `<div class="tiles"><div class="tile" style="cursor:default"><div class="n">${Controle.cahier().length}</div><div class="l">personnes dans le cahier</div></div><div class="tile" style="cursor:default;border-top-color:var(--bord)"><div class="n">${ab.length}</div><div class="l">absentes de la liste électorale</div></div><div class="tile" style="cursor:default"><div class="n">${re.length}</div><div class="l">déjà retirées du cahier</div></div><div class="tile" style="cursor:default"><div class="n">${L.length}</div><div class="l">électeurs dans la liste importée</div></div></div>
      <div class="alert small">Correspondance volontairement large : même premier prénom et même nom (nom d'usage, nom de naissance ou autre nom connu, nom composé accepté). Les « électeurs proches » signalent une faute de frappe ou un changement de nom possible : <b>dans ce cas, corrige plutôt la fiche</b> que de la retirer. Une personne retirée disparaît du cahier, des relances et des envois, mais sa fiche est conservée et peut être remise à tout moment.</div>`;
    if (ab.length) {
      h += `<div class="card"><div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center"><h3 style="margin:0;flex:1">${plural(ab.length, 'personne absente', 'personnes absentes')} de la liste électorale</h3><button class="btn sm sec" onclick="Controle.exporter()">Exporter (Excel)</button></div>
        ${mod ? `<div class="toolbar" style="margin:.6rem 0"><label class="small"><input type="checkbox" onchange="Controle.sel.clear();if(this.checked)Controle.absents().forEach(p=>Controle.sel.add(p.id));document.querySelectorAll('input.ctlsel').forEach(c=>c.checked=this.checked);document.getElementById('ctl_n').textContent=Controle.sel.size"> tout cocher</label> <input id="ctl_motif" list="ctl_motifs" placeholder="Motif pour la sélection" style="min-width:260px" value="Absent(e) de la liste électorale"> <button class="btn sm" onclick="Controle.retirerSel()">Retirer la sélection (<span id="ctl_n">0</span>)</button></div>` : ''}
        <div class="tablewrap"><table data-tx="controle-liste"><thead><tr>${mod ? '<th></th>' : ''}<th>Nom</th><th>Prénom</th><th>Catégorie</th><th>Statut</th><th>Établissement</th><th>Militant</th><th>Électeurs proches dans la liste</th>${mod ? '<th>Motif</th><th></th>' : ''}</tr></thead><tbody>${ab.map(p => {
          const pr = Controle.proches(p);
          return `<tr data-pid="${p.id}">${mod ? `<td><input type="checkbox" class="ctlsel" ${Controle.sel.has(p.id) ? 'checked' : ''} onchange="this.checked?Controle.sel.add('${p.id}'):Controle.sel.delete('${p.id}');document.getElementById('ctl_n').textContent=Controle.sel.size"></td>` : ''}<td><a href="#/fiche/${p.id}"><b>${esc(p.nom)}</b></a>${p.nomNaissance ? `<br><span class="small mut">né(e) ${esc(p.nomNaissance)}</span>` : ''}</td><td>${esc(p.prenom)}</td><td class="small">${esc(p.categorie || '')}</td><td class="small">${esc(STATUT(p.statut)[1])}</td><td class="small">${esc(P.etab(p))}</td><td class="small">${esc(userName(p.militant))}</td>
            <td class="small">${pr.length ? pr.map(x => `${esc(x.nom)} ${esc(x.prenom)}<br><span class="mut">${esc(x.et)} ${esc(x.cp)} · ${esc(x.st)}</span>`).join('<hr style="margin:.2rem 0;border:0;border-top:1px dashed var(--line)">') : '<span class="mut">aucun</span>'}</td>
            ${mod ? `<td><input data-motif="${p.id}" list="ctl_motifs" placeholder="Motif" style="min-width:190px" value="Absent(e) de la liste électorale"></td><td><button class="btn sm" onclick="Controle.retirerUn('${p.id}')">Retirer</button></td>` : ''}</tr>`;
        }).join('')}</tbody></table></div></div>`;
    } else h += `<div class="alert g">✔ Toutes les personnes du cahier de votants figurent dans la liste électorale importée.</div>`;
    if (re.length) h += `<div class="card"><h3 style="margin-top:0">Retirées du cahier de votants (${re.length})</h3><div class="tablewrap"><table data-tx="controle-retires"><thead><tr><th>Nom</th><th>Prénom</th><th>Établissement</th><th>Motif</th><th>Retiré(e) le</th><th>Par</th><th>Dans la liste ?</th>${mod ? '<th></th>' : ''}</tr></thead><tbody>${re.map(p => { const t = Controle.trouve(p); return `<tr data-pid="${p.id}"><td><a href="#/fiche/${p.id}"><b>${esc(p.nom)}</b></a></td><td>${esc(p.prenom)}</td><td class="small">${esc(P.etab(p))}</td><td>${esc(p.vote.horsListe.motif)}</td><td class="small">${fmtDT(p.vote.horsListe.date)}</td><td class="small">${esc(userName(p.vote.horsListe.par))}</td><td class="small">${t ? `<span class="tag w">⚠ trouvé(e) : ${esc(t.et)}</span>` : 'non'}</td>${mod ? `<td><button class="btn sm sec" onclick="Controle.remettre('${p.id}')">↶ Remettre</button></td>` : ''}</tr>`; }).join('')}</tbody></table></div></div>`;
    $('#main').innerHTML = h;
  }
};
App.routes['controle-liste'] = () => Controle.page();
