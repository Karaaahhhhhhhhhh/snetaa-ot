/* =========================================================
   Participation aux élections professionnelles : import des fichiers d'émargement
   du rectorat (Emargements_BCVE_… .zip ou .csv, ANONYMES : statut, corps, établissement,
   code postal, scrutin, date d'émargement) et statistiques.
   On garde le dernier fichier en détail (il contient toutes les heures de vote depuis l'ouverture)
   et, pour chaque fichier reçu, les totaux (évolution).
   ========================================================= */
'use strict';
const Partic = {
  DEPS: { '18': 'Cher', '28': 'Eure-et-Loir', '36': 'Indre', '37': 'Indre-et-Loire', '41': 'Loir-et-Cher', '45': 'Loiret' },
  f: { q: '', dep: '', type: 'lp', nous: '', tri: 'plp', sens: -1, lim: 100000 },
  d() { return D.participation; },

  /* ---------- lecture des fichiers ---------- */
  async importer() {
    const f = await pickFile('.zip,.csv,text/csv,application/zip'); if (!f) return;
    UI.toast('Lecture du fichier…');
    try {
      let txt, nom = f.name, buf = await f.arrayBuffer();
      if (/\.zip$/i.test(f.name) || new Uint8Array(buf.slice(0, 2)).join() === '80,75') {
        const e = (await Partic.dezip(buf)).find(x => /\.csv$/i.test(x.nom)); if (!e) return UI.toast('Aucun fichier .csv dans ce zip', 'r');
        nom = e.nom; txt = new TextDecoder('utf-8').decode(e.data);
      } else txt = decodeText(buf);
      Partic.integrer(txt, nom, f.lastModified);
    } catch (x) { console.error(x); UI.toast('Fichier illisible : ' + x.message, 'r'); }
  },
  /* lecteur zip minimal (répertoire central + DecompressionStream) */
  async dezip(buf) {
    const v = new DataView(buf), u8 = new Uint8Array(buf); let i = buf.byteLength - 22;
    while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) throw new Error('zip invalide');
    let n = v.getUint16(i + 10, true), p = v.getUint32(i + 16, true); const out = [];
    while (n--) {
      const meth = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const nom = new TextDecoder().decode(u8.slice(p + 46, p + 46 + ln)); p += 46 + ln + lx + lc;
      const d0 = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), brut = u8.slice(d0, d0 + csize);
      let data = brut;
      if (meth === 8) data = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      else if (meth !== 0) continue;
      out.push({ nom: nom.split('/').pop(), data });
    }
    return out;
  },
  csv(txt) { // ; séparateur, champs entre guillemets
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ';') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  },
  extraction(nom, lm) {
    const m = /(\d{4})-(\d{2})-(\d{2})_(\d{2})h(\d{2})/.exec(nom || '');
    return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}` : new Date(lm || Date.now()).toISOString().slice(0, 16);
  },
  court(s) {
    return s.replace(/ de l'académie d'Orléans-Tours/g, '').replace(/^Comité social d'administration de proximité.*/, 'CSA de proximité (académique)')
      .replace(/^Commission administrative paritaire académique des enseignants du 2d degré.*/, 'CAPA enseignants 2nd degré, CPE, PsyEN')
      .replace(/^Commission administrative paritaire départementale des instituteurs et professeurs des écoles d[eu]s? ?(l'|la |le )?/, 'CAPD 1er degré – ')
      .replace(/^Commission administrative paritaire académique des /, 'CAPA ').replace(/^Commission consultative paritaire des contractuels /, 'CCP contractuels ')
      .replace(/^Commission consultative mixte /, 'CCM ').replace(/éducation nationale/g, 'EN');
  },
  integrer(txt, nom, lm) {
    const rows = Partic.csv(txt.replace(/^﻿/, '')), h = (rows.shift() || []).map(x => norm(x));
    const col = re => h.findIndex(x => re.test(x));
    const ci = { t: col(/^statut/), c: col(/^corps/), e: col(/^etablissement/), cp: col(/code postal/), s: col(/scrutin/), d: col(/date/) };
    if (Object.values(ci).some(x => x < 0)) return UI.toast('Ce n\'est pas un fichier d\'émargement du rectorat (colonnes attendues : Statut, Corps, Etablissement…, Nom du scrutin, Date et heure de l\'émargement)', 'r');
    const idx = (tab, map, k) => { let i = map.get(k); if (i === undefined) { i = tab.length; tab.push(k); map.set(k, i); } return i; };
    const E = [], C = [], S = [], T = [], mE = new Map(), mC = new Map(), mS = new Map(), mT = new Map(), R = new Map(), H = {};
    let n = 0, v = 0;
    rows.forEach(r => {
      if (r.length < 6) return;
      const e = idx(E, mE, r[ci.e] + '\u0001' + r[ci.cp]), c = idx(C, mC, r[ci.c] || '?'), s = idx(S, mS, r[ci.s]), t = idx(T, mT, r[ci.t] || '?'), k = e + ',' + c + ',' + s + ',' + t;
      const x = R.get(k) || [e, c, s, t, 0, 0]; x[4]++; n++;
      const d = r[ci.d]; if (d) {
        x[5]++; v++; const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2})/.exec(d);
        if (m) { const hk = `${m[3]}-${m[2]}-${m[1]} ${m[4]}`, dep = String(r[ci.cp] || '').slice(0, 2), plp = /lyc[ée]e professionnel/i.test(r[ci.c]);
          [['S' + s, 1], ['D' + dep, Partic.estCSA(r[ci.s])], ['PLP', plp && Partic.estCSA(r[ci.s])]].forEach(([g, ok]) => { if (!ok) return; (H[g] = H[g] || {})[hk] = (H[g][hk] || 0) + 1; }); }
      }
      R.set(k, x);
    });
    if (!n) return UI.toast('Fichier vide', 'r');
    const ext = Partic.extraction(nom, lm), old = Partic.d();
    if (old && old.extrait && ext < old.extrait && !confirm('Ce fichier (' + fmtDT(ext) + ') est plus ancien que celui déjà importé (' + fmtDT(old.extrait) + '). L\'importer quand même ?')) return;
    const Et = E.map(k => { const [nm, cp] = k.split('\u0001'); return [nm, cp, Partic.uaiDe(nm, cp)]; });
    const p = { annee: (D.meta.elections.debut || ext).slice(0, 4), extrait: ext, fichier: nom, E: Et, C, S, T, R: Array.from(R.values()), H, imports: (old && old.imports) || [] };
    const csa = S.findIndex(Partic.estCSA), tot = (fn) => p.R.filter(fn).reduce((a, x) => [a[0] + x[4], a[1] + x[5]], [0, 0]);
    const tc = tot(x => x[2] === csa), plp = tot(x => x[2] === csa && /lyc[ée]e professionnel/i.test(C[x[1]]));
    p.imports = p.imports.filter(i => i.extrait !== ext).concat([{ extrait: ext, fichier: nom, recu: nowISO(), lignes: n, votes: v, csaI: tc[0], csaV: tc[1], plpI: plp[0], plpV: plp[1] }]).sort((a, b) => a.extrait < b.extrait ? -1 : 1);
    D.participation = p; save(); log('Participation importée', nom + ' : ' + v + ' émargements');
    UI.toast(`Fichier du ${fmtDT(ext)} intégré : ${v} émargements sur ${n} inscriptions`, 'g');
    App.go('participation'); App.route();
  },
  estCSA(s) { return /^Comit[ée] social d'administration/i.test(s || ''); },
  /* rapprochement avec nos établissements (même département, mots du nom en commun) */
  GEN: new Set(['lycee', 'lp', 'l', 'p', 'college', 'ecole', 'professionnel', 'polyvalent', 'general', 'technologique', 'et', 'de', 'des', 'du', 'la', 'le', 'les', 'metiers', 'lycees', 'd', 'l', 'section', 'enseignement', 'maternelle', 'elementaire', 'primaire', 'agricole', 'prive', 'public', 'site', 'annexe']),
  mots(s) { return norm(String(s).split(' - ')[0]).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !Partic.GEN.has(w)); },
  uaiDe(nom, cp) {
    if (!D.etablissements || !/^(18|28|36|37|41|45)/.test(cp || '')) return '';
    const m = Partic.mots(nom); if (!m.length) return '';
    const lp = /professionnel|L\.P\./i.test(nom), lyc = /lyc[ée]e|L\.P\./i.test(nom), clg = /coll[èe]ge/i.test(nom);
    let best = '', bs = 0;
    D.etablissements.forEach(e => {
      if (String(e.cp || e.dep || '').slice(0, 2) !== cp.slice(0, 2) || ['SEP', 'SGT'].includes(e.type)) return;
      if (clg !== (e.type === 'CLG') && (clg || lyc)) return;
      const em = new Set(Partic.mots(e.nom)); let sc = m.filter(w => em.has(w)).length; if (!sc) return;
      if (e.cp === cp) sc += .5; if (lp && e.type === 'LP') sc += .3;
      if (sc > bs) { bs = sc; best = e.uai; }
    });
    return bs >= 1 ? best : '';
  },

  /* ---------- calculs ---------- */
  agr(filtre, cle) {
    const p = Partic.d(), m = {};
    p.R.forEach(x => { if (filtre && !filtre(x)) return; const k = cle(x); const a = m[k] = m[k] || [0, 0]; a[0] += x[4]; a[1] += x[5]; });
    return m;
  },
  pct(a) { return a && a[0] ? a[1] / a[0] * 100 : 0; },
  fp(a) { return Partic.pct(a).toFixed(1).replace('.', ',') + ' %'; },
  barre(a, ref) {
    const v = Partic.pct(a), c = ref == null ? '#601080' : v >= ref ? '#2e7d32' : v >= ref * .7 ? '#E86800' : '#C80030';
    return `<span style="display:inline-block;width:70px;height:8px;background:#eee;border-radius:4px;vertical-align:middle;margin-right:.3rem"><span style="display:block;height:100%;width:${Math.min(100, v * 2)}%;background:${c};border-radius:4px"></span></span>${Partic.fp(a)}`;
  },
  derListe() { return (D.emargements || []).filter(e => e.type === 'votants').sort((a, b) => a.date < b.date ? -1 : 1).pop(); },
  /* nos collègues du cahier de votants et leur situation : tout / partiel / rien */
  nosVotes() { const l = typeof Votants !== 'undefined' ? Votants.vis() : P.visibles(); return l.filter(p => p.vote && (typeof AnneesAdh === 'undefined' || AnneesAdh.visible(p))).map(p => [p, p.vote.aVote ? 'tout' : Scrutins.etat(p).aucun ? 'rien' : 'partiel']); },
  csaIdx() { return Partic.d().S.findIndex(Partic.estCSA); },
  estPLP(ci) { return /lyc[ée]e professionnel/i.test(Partic.d().C[ci]); },
  courbe(groupes, inscrits) {
    // cumul horaire depuis l'ouverture ; groupes = [[libellé, clé H, couleur, inscrits]]
    const p = Partic.d(), heures = Array.from(new Set(groupes.flatMap(g => Object.keys(p.H[g[1]] || {})))).sort();
    if (!heures.length) return '<p class="mut small">Pas encore d\'émargement horodaté.</p>';
    const W = 640, Hh = 200, pl = 40, pb = 28, series = groupes.map(g => { let c = 0; return heures.map(h => { c += (p.H[g[1]] || {})[h] || 0; return g[3] ? c / g[3] * 100 : 0; }); });
    const max = Math.max(1, ...series.flat()) * 1.1, X = i => pl + (heures.length < 2 ? 0 : i * (W - pl - 10) / (heures.length - 1)), Y = y => Hh - pb - y / max * (Hh - pb - 10);
    const jours = []; heures.forEach((h, i) => { if (!i || h.slice(0, 10) !== heures[i - 1].slice(0, 10)) jours.push([i, h]); });
    return `<svg viewBox="0 0 ${W} ${Hh}" style="width:100%;max-width:720px;height:auto" role="img" aria-label="Participation cumulée">
      ${[0, .25, .5, .75, 1].map(k => `<line x1="${pl}" x2="${W - 10}" y1="${Y(max * k)}" y2="${Y(max * k)}" stroke="#eee"/><text x="${pl - 4}" y="${Y(max * k) + 4}" font-size="10" text-anchor="end" fill="#888">${(max * k).toFixed(max < 10 ? 1 : 0)} %</text>`).join('')}
      ${jours.map(([i, h]) => `<line x1="${X(i)}" x2="${X(i)}" y1="10" y2="${Hh - pb}" stroke="#ddd" stroke-dasharray="3 3"/><text x="${X(i) + 3}" y="${Hh - 10}" font-size="10" fill="#666">${h.slice(8, 10)}/${h.slice(5, 7)}</text>`).join('')}
      ${series.map((s, k) => `<polyline fill="none" stroke="${groupes[k][2]}" stroke-width="2.2" points="${s.map((y, i) => X(i).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ')}"/>`).join('')}
    </svg><div class="small">${groupes.map((g, k) => `<span style="margin-right:1rem"><span style="display:inline-block;width:14px;height:3px;background:${g[2]};vertical-align:middle"></span> ${esc(g[0])} : <b>${series[k][series[k].length - 1].toFixed(1).replace('.', ',')} %</b></span>`).join('')}</div>`;
  },

  /* ---------- page ---------- */
  page() {
    const p = Partic.d(), imp = (can('vot.modifier') ? `<button class="btn" onclick="Partic.importer()">⇧ Importer le fichier statistique du rectorat</button>` : '') + `<button class="btn sec" onclick="Rapport.ouvrir()">📄 État des lieux (PDF)</button>`;
    const tete = `<div class="pagehead"><div><h1>Participation (fichiers du rectorat)</h1><div class="mut">${p ? `Dernier fichier : extraction du <b>${fmtDT(p.extrait)}</b> · ${plural(p.imports.length, 'fichier')} reçu(s)` : 'Aucun fichier importé.'}</div></div><div class="toolbar">${imp}${p ? '<button class="btn sec" onclick="Partic.exporter()">Exporter (Excel)</button>' : ''}</div></div>
      <div class="alert small"><b>Deux sources se complètent :</b> le <b>fichier statistique du rectorat</b> (zip importé ici : tous les électeurs, votants ou non → taux de participation par établissement, corps, département) et la <b>liste d'émargement nominative</b> récupérée sur le portail du bureau de vote (importée dans <a href="#/emargement">Qui a voté ?</a>${Partic.derListe() ? ', dernière liste importée le ' + fmtDT(Partic.derListe().date) : ''} → qui, parmi nos collègues, a voté et à quels scrutins). Les colonnes « Nos collègues » croisent les deux.</div>`;
    if (!p) { $('#main').innerHTML = tete; return; }
    const csa = Partic.csaIdx(), C = p.C, E = p.E;
    const tCSA = Partic.agr(x => x[2] === csa, () => 't').t || [0, 0], tPLP = Partic.agr(x => x[2] === csa && Partic.estPLP(x[1]), () => 't').t || [0, 0], tous = Partic.agr(null, () => 't').t;
    const refPLP = Partic.pct(tPLP), refAll = Partic.pct(tCSA);
    const deps = Partic.agr(x => x[2] === csa, x => String(E[x[0]][1]).slice(0, 2)), depsPLP = Partic.agr(x => x[2] === csa && Partic.estPLP(x[1]), x => String(E[x[0]][1]).slice(0, 2));
    const scr = Partic.agr(null, x => x[2]), corps = Partic.agr(x => x[2] === csa, x => x[1]);
    const coul = ['#601080', '#E86800', '#C80030', '#1f3a5f', '#2e7d32', '#00838f'];
    const evol = p.imports.length > 1 ? `<div class="tablewrap"><table><thead><tr><th>Fichier (extraction)</th><th>CSA : votants</th><th>CSA : taux</th><th>PLP : votants</th><th>PLP : taux</th></tr></thead><tbody>${p.imports.slice().reverse().map(i => `<tr><td>${fmtDT(i.extrait)}</td><td>${i.csaV} / ${i.csaI}</td><td>${Partic.fp([i.csaI, i.csaV])}</td><td>${i.plpV} / ${i.plpI}</td><td>${Partic.fp([i.plpI, i.plpV])}</td></tr>`).join('')}</tbody></table></div>` : '';
    $('#main').innerHTML = tete + `
      <div class="tiles"><div class="tile v"><div class="n">${Partic.fp(tCSA)}</div><div class="l">participation au CSA académique (${tCSA[1]} / ${tCSA[0]} électeurs)</div></div>
        <div class="tile o"><div class="n">${Partic.fp(tPLP)}</div><div class="l">PLP au CSA (${tPLP[1]} / ${tPLP[0]})</div></div>
        <div class="tile b"><div class="n">${tous[1]}</div><div class="l">émargements, tous scrutins (${Partic.fp(tous)})</div></div></div>
      <div class="grid g2"><div class="card"><h3 style="margin-top:0">Évolution de la participation (CSA académique)</h3>${Partic.courbe([['Ensemble', 'S' + csa, '#601080', tCSA[0]], ['PLP', 'PLP', '#E86800', tPLP[0]]])}${evol}</div>
        <div class="card"><h3 style="margin-top:0">Par département (CSA)</h3><div class="tablewrap"><table><thead><tr><th>Département</th><th>Ensemble</th><th>PLP</th></tr></thead><tbody>${Object.keys(Partic.DEPS).map(d => `<tr class="click" onclick="Partic.f.dep='${d}';Partic.page()"><td>${d} – ${Partic.DEPS[d]}</td><td>${Partic.barre(deps[d], refAll)} <span class="small mut">${(deps[d] || [0, 0])[1]}/${(deps[d] || [0])[0]}</span></td><td>${Partic.barre(depsPLP[d], refPLP)} <span class="small mut">${(depsPLP[d] || [0, 0])[1]}/${(depsPLP[d] || [0])[0]}</span></td></tr>`).join('')}</tbody></table></div>
        ${Partic.courbe(Object.keys(Partic.DEPS).map((d, k) => [d + ' ' + Partic.DEPS[d], 'D' + d, coul[k], (deps[d] || [0])[0]]))}</div></div>
      ${Partic.priorites(refPLP)}
      <div class="card"><h3 style="margin-top:0">Par établissement</h3>${Partic.tableEtabs(refPLP, refAll)}</div>
      <div class="grid g2"><div class="card"><h3 style="margin-top:0">Par scrutin</h3><div class="tablewrap"><table><thead><tr><th>Scrutin</th><th>Inscrits</th><th>Participation</th></tr></thead><tbody>${Object.entries(scr).sort((a, b) => b[1][0] - a[1][0]).map(([s, a]) => `<tr><td title="${esc(p.S[s])}">${esc(Partic.court(p.S[s]))}</td><td>${a[0]}</td><td class="nowrap">${Partic.barre(a)}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="card"><h3 style="margin-top:0">Par corps (CSA)</h3><div class="tablewrap" style="max-height:520px;overflow:auto"><table><thead><tr><th>Corps</th><th>Électeurs</th><th>Participation</th></tr></thead><tbody>${Object.entries(corps).sort((a, b) => b[1][0] - a[1][0]).map(([c, a]) => `<tr ${Partic.estPLP(c) ? 'style="background:#fff3e6;font-weight:600"' : ''}><td>${esc(C[c])}</td><td>${a[0]}</td><td class="nowrap">${Partic.barre(a, refAll)}</td></tr>`).join('')}</tbody></table></div></div></div>`;
  },
  /* établissements où nous avons des adhérents ou des contacts et où les PLP votent moins que la moyenne */
  lignesEtabs() {
    const p = Partic.d(), csa = Partic.csaIdx(), m = {}, nous = Etabs.compte ? Etabs.compte() : {};
    const parRac = {}; Object.entries(nous).forEach(([u, c]) => { const r = (typeof SEP !== 'undefined' && SEP.racine) ? SEP.racine(u) : u; const a = parRac[r] = parRac[r] || { adh: 0, aj: 0, symp: 0 }; a.adh += c.adh; a.aj += c.aj; a.symp += c.symp; });
    Partic.nosVotes().forEach(([p, st]) => { const u = P.uais(p)[0]; if (!u) return; const r = (typeof SEP !== 'undefined' && SEP.racine) ? SEP.racine(u) : u; const a = parRac[r] = parRac[r] || { adh: 0, aj: 0, symp: 0 }; a.suivis = (a.suivis || 0) + 1; if (st === 'tout') a.ont = (a.ont || 0) + 1; else a.relancer = (a.relancer || 0) + 1; });
    // une ligne par établissement : la SEP d'un lycée polyvalent est regroupée avec son lycée
    p.R.forEach(x => { if (x[2] !== csa) return; const [nom, cp, uai] = p.E[x[0]], k = uai || 'i' + x[0];
      const e = m[k] = m[k] || { nom, cp, uai, t: [0, 0], plp: [0, 0] }; if (/^Section d/i.test(e.nom) && !/^Section d/i.test(nom)) { e.nom = nom; e.cp = cp; }
      e.t[0] += x[4]; e.t[1] += x[5]; if (Partic.estPLP(x[1])) { e.plp[0] += x[4]; e.plp[1] += x[5]; } });
    return Object.values(m).map(e => Object.assign(e, { nous: Object.assign({ adh: 0, aj: 0, symp: 0, suivis: 0, ont: 0, relancer: 0 }, (e.uai && parRac[e.uai]) || {}) }));
  },
  priorites(refPLP) {
    const l = Partic.lignesEtabs().filter(e => e.plp[0] >= 3 && e.nous.relancer > 0 && Partic.pct(e.plp) < refPLP).sort((a, b) => b.nous.relancer * (refPLP - Partic.pct(b.plp) + 1) - a.nous.relancer * (refPLP - Partic.pct(a.plp) + 1));
    if (!l.length) return '';
    return `<div class="card" style="border-left:4px solid #C80030"><h3 style="margin-top:0">🎯 À relancer en priorité</h3><p class="small mut" style="margin-top:-.3rem">Établissements où des collègues de notre cahier n'ont pas encore (tout) voté et où les PLP votent moins que la moyenne académique des PLP (${refPLP.toFixed(1).replace('.', ',')} %). Clic : ouvre le cahier de votants filtré sur l'établissement.</p>
      <div class="tablewrap"><table><thead><tr><th>Établissement</th><th>PLP : participation</th><th>Nos collègues à relancer</th><th>Nos collègues qui ont voté</th></tr></thead><tbody>${l.slice(0, 25).map(e => `<tr class="click" onclick="Partic.versCahier('${e.uai}')"><td><b>${esc(e.nom.split(' - ')[0])}</b> <span class="small mut">${esc(e.cp)}</span></td><td class="nowrap">${Partic.barre(e.plp, refPLP)} <span class="small mut">${e.plp[1]}/${e.plp[0]}</span></td><td><b style="color:#C80030">${e.nous.relancer}</b></td><td>${e.nous.ont}</td></tr>`).join('')}</tbody></table></div></div>`;
  },
  versCahier(uai) { if (!uai) return; Votants.f = Object.assign({}, Votants.f, { etab: uai, q: '' }); App.go('votants'); },
  tableEtabs(refPLP, refAll) {
    const f = Partic.f, q = norm(f.q);
    let l = Partic.lignesEtabs().filter(e => (!f.dep || String(e.cp).startsWith(f.dep)) && (!q || norm(e.nom + ' ' + e.cp).includes(q))
      && (f.type !== 'lp' || e.plp[0] > 0) && (!f.nous || e.nous.adh + e.nous.symp > 0));
    const v = { nom: e => norm(e.nom), ins: e => e.t[0], pct: e => Partic.pct(e.t), plp: e => e.plp[0], plpPct: e => Partic.pct(e.plp), nous: e => e.nous.adh * 1000 + e.nous.symp }[f.tri] || (e => Partic.pct(e.t));
    l.sort((a, b) => (v(a) < v(b) ? -1 : v(a) > v(b) ? 1 : 0) * f.sens);
    const th = (k, t) => `<th class="click" onclick="Partic.f.sens=Partic.f.tri==='${k}'?-Partic.f.sens:1;Partic.f.tri='${k}';Partic.page()">${t}${f.tri === k ? (f.sens > 0 ? ' ▲' : ' ▼') : ''}</th>`;
    return `<div class="toolbar"><input placeholder="Rechercher un établissement…" value="${esc(f.q)}" oninput="Partic.f.q=this.value;clearTimeout(Partic._t);Partic._t=setTimeout(()=>{Partic.page();const i=document.querySelector('[data-pq]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},300)" data-pq>
      <select onchange="Partic.f.dep=this.value;Partic.page()">${UI.opts(Object.entries(Partic.DEPS).map(([k, n]) => [k, k + ' – ' + n]), f.dep, 'Tous départements')}</select>
      <select onchange="Partic.f.type=this.value;Partic.page()">${UI.opts([['lp', 'Établissements avec des PLP'], ['', 'Tous les établissements']], f.type)}</select>
      <label class="chk"><input type="checkbox" ${f.nous ? 'checked' : ''} onchange="Partic.f.nous=this.checked?'1':'';Partic.page()"> Seulement là où nous avons des adhérents / contacts</label></div>
      <div class="small mut">${plural(l.length, 'établissement')}</div>
      <div class="tablewrap"><table><thead><tr>${th('nom', 'Établissement')}${th('ins', 'Électeurs')}${th('pct', 'Participation')}${th('plp', 'PLP')}${th('plpPct', 'Participation PLP')}${th('nous', 'Nos adh. / contacts')}<th>Nos collègues : ont voté</th><th>Nos collègues : à relancer</th></tr></thead><tbody>
      ${l.slice(0, f.lim).map(e => `<tr ${e.uai ? `class="click" onclick="Partic.versCahier('${e.uai}')"` : ''}><td>${esc(e.nom.split(' - ')[0])} <span class="small mut">${esc(e.cp)}</span></td><td>${e.t[0]}</td><td class="nowrap">${Partic.barre(e.t, refAll)}</td><td>${e.plp[0] || ''}</td><td class="nowrap">${e.plp[0] ? Partic.barre(e.plp, refPLP) + ` <span class="small mut">${e.plp[1]}/${e.plp[0]}</span>` : ''}</td><td>${e.nous.adh || e.nous.symp ? e.nous.adh + ' / ' + e.nous.symp : ''}</td><td>${e.nous.ont || ''}</td><td>${e.nous.relancer ? '<b style="color:#C80030">' + e.nous.relancer + '</b>' : ''}</td></tr>`).join('')}</tbody></table></div>
      ${l.length > f.lim ? `<p><button class="btn sec sm" onclick="Partic.f.lim+=300;Partic.page()">Afficher plus</button></p>` : ''}`;
  },
  exporter() {
    const p = Partic.d(), csa = Partic.csaIdx(), r = a => Math.round(Partic.pct(a) * 10) / 10;
    exportXLSX('participation_' + p.extrait.replace(/[:T]/g, '-'), {
      'Établissements (CSA)': Partic.lignesEtabs().sort((a, b) => a.cp < b.cp ? -1 : 1).map(e => ({ 'Établissement': e.nom, 'Code postal': e.cp, UAI: e.uai, 'Électeurs': e.t[0], 'Votants': e.t[1], 'Participation %': r(e.t), 'PLP électeurs': e.plp[0], 'PLP votants': e.plp[1], 'PLP participation %': r(e.plp), 'Nos adhérents': e.nous.adh, 'Nos contacts': e.nous.symp })),
      'Scrutins': Object.entries(Partic.agr(null, x => x[2])).map(([s, a]) => ({ Scrutin: p.S[s], Inscrits: a[0], Votants: a[1], 'Participation %': r(a) })),
      'Corps (CSA)': Object.entries(Partic.agr(x => x[2] === csa, x => x[1])).map(([c, a]) => ({ Corps: p.C[c], 'Électeurs': a[0], Votants: a[1], 'Participation %': r(a) })),
      'Évolution': p.imports.map(i => ({ Extraction: fmtDT(i.extrait), Fichier: i.fichier, 'CSA électeurs': i.csaI, 'CSA votants': i.csaV, 'CSA %': r([i.csaI, i.csaV]), 'PLP électeurs': i.plpI, 'PLP votants': i.plpV, 'PLP %': r([i.plpI, i.plpV]) }))
    });
  }
};
App.routes.participation = () => Partic.page();
