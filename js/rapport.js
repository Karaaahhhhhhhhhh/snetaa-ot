/* =========================================================
   « État des lieux » des élections, imprimable en PDF (A4) à tout moment :
   chiffres clés (académie, PLP, nos collègues), départements, établissements
   où ça vote peu, et liste de nos collègues à faire voter (par établissement),
   pour toute l'académie, un département ou les contacts d'un militant.
   ========================================================= */
'use strict';
const Rapport = {
  ouvrir() {
    const deps = Object.entries(Partic.DEPS).map(([k, n]) => [k, k + ' – ' + n]);
    const mils = D.users.filter(u => u.actif !== false && Votants.vis().some(p => p.militant === u.id)).map(u => [u.id, (u.prenom + ' ' + u.nom).trim()]);
    UI.modal('État des lieux des élections (PDF)', `<p class="small mut">Le document s'ouvre dans la fenêtre d'impression : choisis <b>« Enregistrer au format PDF »</b> comme imprimante pour obtenir le fichier, puis envoie-le à tes militants.</p>
      <div class="f"><label>Pour qui ?</label><select id="rp_p"><option value="">Toute l'académie</option><optgroup label="Un département">${UI.opts(deps)}</optgroup>${mils.length ? `<optgroup label="Les collègues suivis par un militant">${mils.map(m => `<option value="m:${esc(m[0])}">${esc(m[1])}</option>`).join('')}</optgroup>` : ''}</select></div>
      <label class="chk" style="display:block"><input type="checkbox" id="rp_l" checked> Liste nominative de nos collègues qui n'ont pas encore (tout) voté</label>
      <label class="chk" style="display:block"><input type="checkbox" id="rp_t"> Avec leurs numéros de téléphone (document à ne pas diffuser au-delà des militants)</label>
      <label class="chk" style="display:block"><input type="checkbox" id="rp_a" checked> Seulement les adhérents et sympathisants (sans les simples contacts)</label>`,
      [{ label: 'Annuler' }, { label: '📄 Créer le PDF', onClick: m => { Rapport.imprimer({ p: m.querySelector('#rp_p').value, liste: m.querySelector('#rp_l').checked, tel: m.querySelector('#rp_t').checked, noyau: m.querySelector('#rp_a').checked }); } }]);
  },
  depDe(p) { const u = P.uais(p)[0] || ''; if (u) return u.slice(1, 3); const e = (p.vote && p.vote.elec) || {}; return String(e.cp || '').slice(0, 2); },
  imprimer(o) {
    const dep = /^\d\d$/.test(o.p) ? o.p : '', mil = o.p.startsWith('m:') ? o.p.slice(2) : '';
    const titrePer = dep ? dep + ' – ' + Partic.DEPS[dep] : mil ? 'Collègues suivis par ' + userName(mil) : 'Académie d\'Orléans-Tours';
    let nous = Partic.nosVotes().filter(([p]) => (!dep || Rapport.depDe(p) === dep) && (!mil || p.militant === mil) && (!o.noyau || ['adherent', 'sympathisant'].includes(p.categorie)));
    const pc = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0, f = n => String(n).replace('.', ',') + ' %';
    const cnt = l => ({ n: l.length, tout: l.filter(x => x[1] === 'tout').length, partiel: l.filter(x => x[1] === 'partiel').length, rien: l.filter(x => x[1] === 'rien').length });
    const C = cnt(nous), adhAJ = cnt(nous.filter(([p]) => p.categorie === 'adherent' && P.cotis(p) === 'ajour')), symp = cnt(nous.filter(([p]) => p.categorie === 'sympathisant'));
    const pa = Partic.d(), el = D.meta.elections, jr = Math.max(0, Math.ceil((new Date(el.fin + 'T17:00') - new Date()) / 86400000));
    let aca = null, plp = null, depT = '', etabT = '';
    if (pa) {
      const csa = Partic.csaIdx(), filt = x => !dep || String(pa.E[x[0]][1]).startsWith(dep);
      aca = Partic.agr(x => x[2] === csa && filt(x), () => 't').t || [0, 0]; plp = Partic.agr(x => x[2] === csa && filt(x) && Partic.estPLP(x[1]), () => 't').t || [0, 0];
      const refP = Partic.pct(plp);
      if (!dep && !mil) {
        const dA = Partic.agr(x => x[2] === csa, x => String(pa.E[x[0]][1]).slice(0, 2)), dP = Partic.agr(x => x[2] === csa && Partic.estPLP(x[1]), x => String(pa.E[x[0]][1]).slice(0, 2));
        depT = `<h2>Participation par département</h2><table><thead><tr><th>Département</th><th class="n">Ensemble (CSA)</th><th class="n">PLP</th><th class="n">Nos collègues : ont tout voté</th><th class="n">À relancer</th></tr></thead><tbody>${Object.keys(Partic.DEPS).map(d => { const c = cnt(nous.filter(([p]) => Rapport.depDe(p) === d)); return `<tr><td>${d} – ${Partic.DEPS[d]}</td><td class="n">${Partic.fp(dA[d])}</td><td class="n">${Partic.fp(dP[d])}</td><td class="n">${c.tout} / ${c.n}</td><td class="n"><b>${c.n - c.tout}</b></td></tr>`; }).join('')}</tbody></table>`;
      }
      let le = Partic.lignesEtabs().filter(e => (!dep || String(e.cp).startsWith(dep)) && e.plp[0] >= 5);
      if (mil) { const u = new Set(nous.map(([p]) => P.uais(p)[0]).filter(Boolean).map(u => (typeof SEP !== 'undefined' && SEP.racine) ? SEP.racine(u) : u)); le = le.filter(e => u.has(e.uai)); }
      le.sort((a, b) => Partic.pct(a.plp) - Partic.pct(b.plp) || b.plp[0] - a.plp[0]);
      etabT = `<h2>Établissements où les PLP votent le moins</h2><p class="m">Au moins 5 PLP inscrits${dep ? ' dans le département' : ''}. Moyenne des PLP${dep ? ' du département' : ' de l\'académie'} : <b>${f(Math.round(refP * 10) / 10)}</b>.</p>
        <table><thead><tr><th>Établissement</th><th class="n">PLP : votants / inscrits</th><th class="n">Participation PLP</th><th class="n">Ensemble</th><th class="n">Nos collègues à relancer</th></tr></thead><tbody>${le.slice(0, mil ? 40 : 30).map(e => `<tr${Partic.pct(e.plp) < refP / 2 ? ' class="alerte"' : ''}><td>${esc(e.nom.split(' - ')[0])} <span class="m">${esc(e.cp)}</span></td><td class="n">${e.plp[1]} / ${e.plp[0]}</td><td class="n"><b>${Partic.fp(e.plp)}</b></td><td class="n">${Partic.fp(e.t)}</td><td class="n">${e.nous.relancer || ''}</td></tr>`).join('')}</tbody></table>`;
    }
    // liste nominative par établissement
    let listeT = '';
    if (o.liste) {
      const g = {}; nous.filter(x => x[1] !== 'tout').forEach(([p, st]) => { const k = (Rapport.depDe(p) || '??') + '\u0001' + (P.etab(p) || ((p.vote.elec || {}).etab) || 'Établissement non renseigné'); (g[k] = g[k] || []).push([p, st]); });
      const ks = Object.keys(g).sort((a, b) => g[b].length - g[a].length || (a < b ? -1 : 1));
      listeT = `<h2 class="saut">Nos collègues à faire voter (${nous.filter(x => x[1] !== 'tout').length})</h2><p class="m">Pas encore voté, ou voté seulement à une partie de leurs scrutins académiques, d'après la dernière liste d'émargement. Classés par établissement.</p>
        ${ks.map(k => { const [d, et] = k.split('\u0001'); return `<div class="bloc"><h3>${esc(et)} <span class="m">(${d}) · ${g[k].length}</span></h3><table class="liste"><colgroup><col style="width:30%"><col style="width:15%"><col><col style="width:17%">${o.tel ? '<col style="width:13%">' : ''}</colgroup><tbody>${g[k].sort((a, b) => (a[0].nom + a[0].prenom).localeCompare(b[0].nom + b[0].prenom, 'fr')).map(([p, st]) => `<tr><td><b>${esc(p.nom)}</b> ${esc(p.prenom)}</td><td>${p.categorie === 'adherent' ? 'Adhérent' + (P.cotis(p) === 'ajour' ? '' : ' (ancien)') : p.categorie === 'sympathisant' ? 'Sympathisant' : 'Contact'}</td><td>${st === 'rien' ? 'Pas encore voté' : 'Reste : ' + esc(Scrutins.etat(p).manque.map(s => s.nom).join(', '))}</td><td class="m">${esc(userName(p.militant) || '')}</td>${o.tel ? `<td class="nw">${telsDe(p).map(t => (t.mobile ? '' : '☎ ') + esc(t.n)).join('<br>') || '<i>aucun</i>'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`; }).join('') || '<p>Tous nos collègues de cette liste ont voté. 🎉</p>'}`;
    }
    const der = Partic.derListe();
    const html = `<div class="rp">
      <div class="tete"><img src="img/logo-snetaa.png" alt=""><div><div class="t1">Élections professionnelles 2026</div><div class="t2">État des lieux — ${esc(titrePer)}</div><div class="t3">Au ${new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })} · vote jusqu'au ${fmtDate(el.fin)} à 17h (${jr ? 'J-' + jr : 'dernier jour'})</div></div></div>
      <div class="kpis">
        ${aca ? `<div class="k"><div class="v">${Partic.fp(aca)}</div><div class="l">participation ${dep ? 'dans le département' : 'dans l\'académie'} (CSA, ${aca[1]} / ${aca[0]})</div></div><div class="k o"><div class="v">${Partic.fp(plp)}</div><div class="l">des PLP ont voté (${plp[1]} / ${plp[0]})</div></div>` : ''}
        <div class="k g"><div class="v">${f(pc(C.tout, C.n))}</div><div class="l">de nos collègues ont tout voté (${C.tout} / ${C.n})</div></div>
        <div class="k r"><div class="v">${C.n - C.tout}</div><div class="l">à relancer : ${C.rien} pas encore, ${C.partiel} en partie</div></div></div>
      <table class="mini"><tbody><tr><td>Adhérents à jour</td><td class="n">${adhAJ.tout} / ${adhAJ.n} ont tout voté (${f(pc(adhAJ.tout, adhAJ.n))})</td><td>Sympathisants</td><td class="n">${symp.tout} / ${symp.n} (${f(pc(symp.tout, symp.n))})</td></tr></tbody></table>
      ${depT}${etabT}${listeT}
      <div class="pied">SNETAA-FO Orléans-Tours · document interne, à ne pas diffuser · Sources : ${pa ? 'fichier statistique du rectorat (extraction du ' + fmtDT(pa.extrait) + ')' : 'pas de fichier statistique du rectorat importé'}${der ? ', liste d\'émargement importée le ' + fmtDT(der.date) : ''} · Les scrutins nationaux (CSA ministériel, CAPN) ne sont pas consultables par les délégués académiques.</div></div>`;
    let z = $('#printzone'); if (!z) { z = document.createElement('div'); z.id = 'printzone'; document.body.appendChild(z); }
    z.innerHTML = html; document.body.classList.add('printing');
    const fin = () => { document.body.classList.remove('printing'); z.innerHTML = ''; window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    const im = z.querySelector('img'); const go = () => setTimeout(() => window.print(), 150);
    if (im && !im.complete) { im.onload = go; im.onerror = go; } else go();
  }
};
