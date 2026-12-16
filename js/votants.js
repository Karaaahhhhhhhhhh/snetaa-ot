/* =========================================================
   Élections professionnelles : cahier de votants, répartition,
   paquets militants, listes de votants (émargement), bilan
   ========================================================= */
'use strict';
const Votants = {
  /* Les retraités ne votent pas aux élections professionnelles : ils sont exclus du cahier de votants */
  ep(p) { return !p.archive && p.statut !== 'RETR' && p.categorie !== 'externe' && !(p.vote && p.vote.horsListe); }, // horsListe : retiré(e) du cahier (absent(e) de la liste électorale), voir Controle
  vis() { return P.visibles().filter(Votants.ep); },
  /* relais d'établissement : collègue qui a voté (au moins un scrutin) dans un établissement où d'autres collègues du cahier n'ont pas tout voté */
  /* établissement d'après la liste électorale (rectorat) quand la fiche n'en a pas */
  etabElec(p) {
    let et = '', cp = ''; const e = p.vote && p.vote.elec;
    if (e && e.etab) { et = e.etab; cp = e.cp || ''; }
    else if (typeof Controle !== 'undefined' && LE._idx && LE._idx.length) { const x = Controle.trouve(p); if (x && !x.manuel && x.et) { et = x.et; cp = x.cp || ''; } }
    if (!et) return null;
    const u = typeof Partic !== 'undefined' ? Partic.uaiDe(et, String(cp)) : ''; const r = u && D.etablissements.find(y => y.uai === u);
    return { uai: u || '', nom: r ? r.nom : et, ville: r ? r.ville || '' : '' };
  },
  /* complète l'affectation des fiches du cahier qui n'ont pas d'établissement, d'après la liste électorale */
  completerEtabs() {
    let n = 0;
    Votants.vis().forEach(p => {
      if (P.etab(p) || P.uais(p).length) return; const e = Votants.etabElec(p); if (!e) return;
      p.affectations = (p.affectations || []).filter(a => a.uai || a.nom); p.affectations.push({ uai: e.uai, nom: e.nom, ville: e.ville, principal: true, source: 'liste électorale' }); P.touch(p, ['affectations', 'etabUAI', 'etabNom']); n++;
    });
    if (n) { log('Établissements complétés d\'après la liste électorale', plural(n, 'fiche')); D.meta.equipeModif = nowISO(); save(); }
    return n;
  },
  cleEtab(p) { const u = P.uais(p); return u.length ? u : (P.etab(p) ? ['nom:' + norm(P.etab(p))] : []); },
  relais() {
    if (Votants._rel && Votants._relT === D.meta.majTs) return Votants._rel;
    const parE = new Map(); Votants.vis().forEach(p => Votants.cleEtab(p).forEach(u => { const l = parE.get(u) || parE.set(u, []).get(u); l.push(p); }));
    const m = new Map();
    parE.forEach((l, u) => { const non = l.filter(p => !p.vote.aVote); if (!non.length) return; l.filter(p => !Scrutins.etat(p).aucun).forEach(p => { const x = m.get(p.id) || m.set(p.id, { uais: [], non: [] }).get(p.id); x.uais.push(u); non.forEach(q => { if (q !== p && !x.non.includes(q)) x.non.push(q); }); }); });
    [...m.keys()].forEach(k => { if (!m.get(k).non.length) m.delete(k); });
    Votants._rel = m; return m;
  },
  voirRelais(pid) {
    const p = P.get(pid), x = Votants.relais().get(pid); if (!x) return;
    const etabs = x.uais.map(u => { if (String(u).startsWith('nom:')) return P.etab(p); const e = SEP.etab(u) || D.etablissements.find(y => y.uai === u); return e ? e.nom : u; }).join(', ');
    UI.modal('🤝 ' + P.full(p) + ' peut relayer', `<p><b>${esc(P.full(p))}</b> a voté${p.vote.aVote ? ' à tous ses scrutins' : ' (au moins un scrutin)'}. Dans son établissement (${esc(etabs)}), <b>${plural(x.non.length, 'collègue n\'a', 'collègues n\'ont')}</b> pas encore tout voté :</p>
      <div class="tablewrap" style="max-height:45vh;overflow:auto"><table data-notx="1"><tbody>${x.non.map(q => `<tr><td><a href="#/fiche/${q.id}" onclick="UI.close()"><b>${esc(P.full(q))}</b></a><div class="small mut">${esc(q.discipline || STATUT(q.statut)[1] || '')}</div></td><td>${Scrutins.badge(q)}</td><td class="small">${esc(userName(q.militant))}</td></tr>`).join('')}</tbody></table></div>
      <p class="small">Appelle ${esc(p.prenom)} et demande-lui de rappeler à ces collègues de voter (le guide : ${esc(lienGuideVote())}).</p>
      <p>${telsHtml(p, ' · ') || '<span class="mut">pas de téléphone sur la fiche</span>'}</p>`, [{ label: 'Fermer' }, ...(can('vot.modifier') ? [{ label: '+ Noter le contact', onClick: () => { setTimeout(() => Votants.contact(pid), 50); } }] : [])], { wide: true });
  },
  /* ni portable ni adresse mail personnelle valide : à contacter autrement (fixe, établissement, collègue, S1…) */
  injoignable(p) { return !(mobileDe(p)) && !(Mails.perso(p) && !p.emailInvalide); },
  voirInjoignables(ids) {
    const ps = (ids ? ids.map(P.get).filter(Boolean) : Votants.vis()).filter(Votants.injoignable);
    if (!ps.length) return UI.toast('Tout le monde a un portable ou une adresse mail personnelle', 'g');
    Votants._inj = ps.map(p => p.id);
    const autres = p => [telsDe(p).map(t => '☎ ' + t.n).join(' · '), Mails.toutes(p).map(m => '✉ ' + m + (Mails.acad(m) ? ' (académique : pas pendant les élections)' : '')).join(' · ')].filter(Boolean).join('<br>') || '<span class="mut">aucune coordonnée</span>';
    UI.modal(`📵 ${plural(ps.length, 'personne injoignable', 'personnes injoignables')} par SMS ou mail perso`, `<p class="small">Ni portable ni adresse mail personnelle : à contacter autrement (fixe, établissement, délégué S1, un collègue du même établissement, de vive voix…). Pense à compléter la fiche dès que tu obtiens un numéro ou une adresse.</p>
      <div class="tablewrap" style="max-height:55vh;overflow:auto"><table data-notx="1"><thead><tr><th>Nom</th><th>Établissement</th><th>Autres coordonnées</th><th>Militant</th><th>Vote</th><th></th></tr></thead><tbody>${ps.map(p => `<tr><td><b>${esc(P.full(p))}</b><div class="small mut">${esc(p.categorie || '')}</div></td><td class="small">${esc(P.etab(p))}</td><td class="small">${autres(p)}</td><td class="small">${esc(userName(p.militant))}</td><td>${Scrutins.badge(p)}</td><td class="nowrap"><button class="btn sm sec" onclick="UI.close();App.go('fiche/${p.id}')">Fiche</button> ${can('vot.modifier') ? `<button class="btn sm sec" onclick="UI.close();Votants.contact('${p.id}')">+ contact</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`,
      [{ label: 'Fermer' }, { label: 'Exporter (Excel)', onClick: () => { Votants.exporterInj(); return false; } }, { label: 'Les afficher dans le cahier', onClick: () => { Votants.f.mail = 'injoignable'; Votants.f.vote = ''; App.go('votants'); Votants.page(); } }], { wide: true });
  },
  exporterInj() {
    exportXLSX('Injoignables_' + todayISO() + '.xlsx', { Injoignables: (Votants._inj || []).map(P.get).filter(Boolean).map(p => ({ Nom: p.nom, Prénom: p.prenom, Catégorie: p.categorie, Établissement: P.etab(p), 'Téléphones (fixes)': telsDe(p).map(t => t.n).join(' / '), 'Mails (académiques)': Mails.toutes(p).join(' / '), Militant: userName(p.militant), 'A voté à tout': p.vote.aVote ? 'oui' : 'non' })) });
  },
  f: { q: '', cat: '', int: '', mil: '', etab: '', dep: '', contact: '', vote: '', lim: 100000 },
  lastContact(p) { const c = p.vote.contacts; return c.length ? c.reduce((a, b) => (a.date || '') > (b.date || '') ? a : b) : null; },
  filtered() {
    const f = Votants.f, q = norm(f.q);
    return Votants.vis().filter(p => {
      if (!AnneesAdh.visible(p)) return false;
      if (f.cat === 'ajour' && !(p.categorie === 'adherent' && P.cotis(p) === 'ajour')) return false;
      if (f.cat === 'nonajour' && !(p.categorie === 'adherent' && P.cotis(p) !== 'ajour')) return false;
      if (['sympathisant', 'contact'].includes(f.cat) && p.categorie !== f.cat) return false;
      if (f.int === '_vide' ? p.vote.intention : (f.int && p.vote.intention !== f.int)) return false;
      if (f.mil === '_none' ? p.militant : (f.mil && p.militant !== f.mil)) return false;
      if (f.etab && !P.uais(p).includes(f.etab) && P.etab(p) !== f.etab) return false;
      if (f.dep && P.dep(p) !== f.dep) return false;
      if (f.mail === 'injoignable' ? !Votants.injoignable(p) : (f.mail && Mails.type(p) !== f.mail)) return false;
      if (f.contact === 'oui' && !p.vote.contacts.length) return false;
      if (f.contact === 'non' && p.vote.contacts.length) return false;
      if (f.vote === 'oui' && !p.vote.aVote) return false;
      if (f.vote === 'non' && p.vote.aVote) return false;
      if (f.vote === 'partiel' && (p.vote.aVote || Scrutins.etat(p).aucun)) return false;
      if (f.vote === 'rien' && !Scrutins.etat(p).aucun) return false;
      if (f.vote === 'relais' && !Votants.relais().has(p.id)) return false;
      if (q && !norm([p.nom, p.prenom, P.etabs(p), p.discipline, p.email, telsDe(p).map(t => t.n).join(' ')].join(' ')).includes(q)) return false;
      return true;
    }).sort((a, b) => norm(P.etab(a) + P.full(a)) < norm(P.etab(b) + P.full(b)) ? -1 : 1);
  },
  etabOptions() {
    const m = new Map(); P.visibles().forEach(p => p.affectations.forEach(a => { if (a.uai && SEP.m.has(a.uai)) { const r = SEP.etab(a.uai); if (r) a = { uai: r.uai, nom: r.nom, ville: r.ville }; } const k = a.uai || a.nom; if (k && !m.has(k)) m.set(k, (a.nom || a.uai) + (a.ville ? ' (' + a.ville + ')' : '')); }));
    return Array.from(m.entries()).sort((a, b) => a[1] < b[1] ? -1 : 1);
  },
  setF(k, v) { Votants.f[k] = v; Votants.f.lim = 100000; Votants.renderList(); },
  /* listes et professions de foi de la FNEC FP-FO (publications « Élections professionnelles ») */
  docsFO() {
    const l = typeof Pubs !== 'undefined' ? Pubs.elections() : []; if (!l.length) return '';
    return `<details class="card noprint" style="border-left:4px solid #601080"><summary style="cursor:pointer"><b>🗳 Listes et professions de foi FNEC FP-FO</b> <span class="small mut">(${l.length} documents à partager)</span></summary>
      ${l.map(x => `<div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;padding:.35rem 0;border-top:1px solid #eee"><a href="${esc(lienSur(x.url))}" target="_blank" rel="noopener" style="flex:1 1 220px">${esc(x.titre.replace(/^Élections 2026 – /, ''))}</a><button class="btn sm sec" onclick="copyText(${JSON.stringify(x.url).replace(/"/g, '&quot;')})">Copier le lien</button></div>`).join('')}</details>`;
  },
  page() {
    const f = Votants.f;
    const paquet = D.meta.paquet;
    $('#main').innerHTML = `<div class="pagehead"><div><h1>Cahier de votants</h1><div class="mut small">Élections professionnelles du ${fmtDate(D.meta.elections.debut)} au ${fmtDate(D.meta.elections.fin)}</div>${(() => { const n = typeof Controle !== 'undefined' && LE._idx && LE._idx.length ? Controle.absents().length : 0; return n ? `<div class="small" style="margin-top:.3rem"><a href="#/controle-liste" style="color:var(--bord);font-weight:600">⚠ ${n} personne${n > 1 ? 's' : ''} du cahier absente${n > 1 ? 's' : ''} de la liste électorale : vérifier</a></div>` : ''; })()}</div>
      <div class="actions">${can('vot.modifier') ? `<button class="btn" onclick="Votants.saisieRapide()">+ Saisie rapide d'un sympathisant</button>` : ''}
      <button class="btn sec" onclick="Votants.imprimer()">🖨 Imprimer le cahier</button>
      ${can('adh.exporter') ? `<button class="btn sec" onclick="Votants.exporter()">Exporter</button>` : ''}
      ${paquet ? `<button class="btn red" onclick="${D.meta.invitation && D.meta.invitation.cle ? 'Equipe.envoyerRetour()' : 'Votants.exporterRetour()'}">⇧ Renvoyer mon retour au responsable</button>` : ''}</div></div>
      ${paquet ? `<div class="alert">Paquet reçu le ${fmtDate(paquet.date)} de ${esc(paquet.de || 'la section')}. Quand tu as fait tes appels, clique sur « Renvoyer mon retour » et transmets le fichier obtenu.</div>` : ''}
      <p class="small mut noprint">Les adhérents retraités (${P.visibles().filter(p => p.statut === 'RETR').length}) ne votent pas aux élections professionnelles : ils n'apparaissent pas dans le cahier.</p>
      <div id="votpart"></div>
      ${Votants.docsFO()}
      <div class="card noprint"><div class="toolbar">
        <input type="search" placeholder="Rechercher…" value="${esc(f.q)}" oninput="Votants.f.q=this.value;Votants.renderDeb()" style="flex:1;min-width:200px">
        <select onchange="Votants.setF('cat',this.value)">${UI.opts([['ajour', 'Adhérents à jour'], ['nonajour', 'Adhérents non à jour / anciens'], ['sympathisant', 'Sympathisants'], ['contact', 'Contacts']], f.cat, 'Tout le monde')}</select>
        <select onchange="Votants.setF('mail',this.value)" title="Pendant les élections, pas d'envoi sur l'adresse académique">${UI.opts([['perso', 'Avec adresse mail personnelle'], ['acad', 'Adresse académique seulement'], ['aucun', 'Sans adresse mail'], ['injoignable', '📵 Ni portable ni mail perso']], f.mail || '', 'Toutes adresses mail')}</select>
        <select onchange="Votants.setF('int',this.value)">${UI.opts(REF.intentions.filter(i => i[0]).map(i => [i[0], i[1]]), f.int, 'Toutes intentions')}<option value="_vide" ${f.int === '_vide' ? 'selected' : ''}>Non renseignée</option></select>
        <select onchange="Votants.setF('etab',this.value)" style="max-width:240px">${UI.opts(Votants.etabOptions(), f.etab, 'Tous établissements')}</select>
        <select onchange="Votants.setF('dep',this.value)">${UI.opts(Object.entries(REF.departements).map(([k, v]) => [k, k + ' ' + v]), f.dep, 'Tous dép.')}</select>
        ${can('adh.voir_tout') ? `<select onchange="Votants.setF('mil',this.value)">${UI.militantsOpts(f.mil, 'Tous militants')}<option value="_none" ${f.mil === '_none' ? 'selected' : ''}>Sans militant</option></select>` : ''}
        <select onchange="Votants.setF('contact',this.value)">${UI.opts([['oui', 'Déjà contactés'], ['non', 'Jamais contactés']], f.contact, 'Contactés ou non')}</select>
        <select onchange="Votants.setF('vote',this.value)">${UI.opts([['oui', 'A voté à tout'], ['partiel', 'A voté en partie (scrutin manquant)'], ['non', 'N\'a pas (encore) tout voté'], ['rien', 'N\'a voté à aucun scrutin'], ['relais', '🤝 Relais possibles (a voté, collègues à relancer dans son établ.)']], f.vote, 'Vote : tous')}</select>
        ${AnneesAdh.bouton('votants')}
        <button class="btn sm sec" onclick="Rapport.ouvrir()">📄 État des lieux (PDF)</button>
        <button class="btn sm" onclick="TX.exporter(document.querySelector('#votlist table'),'xlsx')" title="La liste telle qu'elle est affichée : filtres, tri, colonnes">⬇ Excel de la liste affichée</button><button class="btn sm" onclick="TX.exporter(document.querySelector('#votlist table'),'pdf')">📄 PDF de la liste affichée</button>
      </div><div class="toolbar"><span id="selinfo" class="small mut"></span>
        ${can('com.envoyer') ? `<button class="btn sm sec" onclick="Comm.envoyerSelection(Votants.ids())">✉ Mail / SMS type</button> <button class="btn sm sec" onclick="Dest.ouvrir()">👥 Choisir par catégories</button>` : ''}
        ${can('vot.modifier') ? `<button class="btn sm sec" onclick="Votants.bulkIntention()">Intention de vote</button>` : ''}
        ${can('vot.modifier') ? `<button class="btn sm sec" style="color:var(--bord)" onclick="Votants.bulkRetirer()" title="Retirer les personnes cochées du cahier (ne votent pas dans l'académie, retraitées, parties…) : elles ne comptent plus dans le taux et ne sont plus relancées">🚫 Retirer du cahier</button>` : ''}
        ${can('vot.repartir') ? `<button class="btn sm sec" onclick="UI.sel.size||Votants.ids().forEach(id=>UI.sel.add(id));Adh.bulkMilitant()">⚑ Attribuer un militant</button>` : ''}
      </div></div><div id="votlist"></div>`;
    Votants.renderList();
    if (typeof LE !== 'undefined') (LE._idx ? Promise.resolve() : LE.charger()).then(() => { const n = can('vot.modifier') ? Votants.completerEtabs() : 0; if (n) { UI.toast(plural(n, 'établissement complété', 'établissements complétés') + ' d\'après la liste électorale', 'g'); if ($('#votlist')) Votants.renderList(); } else if ($('#votpart')) Votants.renderPart(Votants.filtered()); }).catch(() => { });
  },
  ids() { return UI.sel.size ? Array.from(UI.sel) : TX.garder('votants', Votants.filtered().map(p => p.id)); },
  renderDeb: debounce(() => Votants.renderList(), 200),
  /* taux de participation du cahier (toutes les personnes du cahier, hors retirées) et de la sélection filtrée */
  taux(l) { let t = 0, pa = 0, r = 0; l.forEach(p => { if (p.vote.aVote) t++; else if (Scrutins.etat(p).aucun) r++; else pa++; }); return { n: l.length, t, pa, r }; },
  renderPart(l) {
    const box = $('#votpart'); if (!box) return;
    const all = Votants.vis(), T = Votants.taux(all), F = Votants.taux(l), pc = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0, fr = v => String(v).replace('.', ',') + ' %';
    const filtre = l.length !== all.length;
    const ret = P.visibles().filter(p => p.vote && p.vote.horsListe).length;
    const abs = typeof Controle !== 'undefined' && LE._idx && LE._idx.length ? Controle.absents().length : 0;
    const barre = X => `<div style="display:flex;height:16px;border-radius:8px;overflow:hidden;background:#eee;margin:.35rem 0"><span title="Ont voté à tout" style="width:${pc(X.t, X.n)}%;background:#1a7f37"></span><span title="Ont voté en partie" style="width:${pc(X.pa, X.n)}%;background:#E86800"></span><span title="N'ont voté à rien" style="width:${pc(X.r, X.n)}%;background:#C80030"></span></div>`;
    const b = (k, n, lib, c) => `<button class="btn sm ${Votants.f.vote === k ? '' : 'sec'}" style="border-left:5px solid ${c}" onclick="Votants.f.vote=Votants.f.vote==='${k}'?'':'${k}';Votants.page()">${n} ${lib}</button>`;
    box.innerHTML = `<div class="card" style="border-top:4px solid #601080"><div style="display:flex;flex-wrap:wrap;gap:1.2rem;align-items:center">
      <div><div class="small mut">Participation de notre cahier</div><div style="font-size:2.2rem;font-weight:800;color:#601080;line-height:1.1">${fr(pc(T.t + T.pa, T.n))}</div><div class="small">ont voté au moins une fois · <b>${fr(pc(T.t, T.n))}</b> à tous leurs scrutins</div></div>
      <div style="flex:1;min-width:260px">${barre(T)}<div class="small"><span style="color:#1a7f37">■</span> ${T.t} ont tout voté · <span style="color:#E86800">■</span> ${T.pa} en partie · <span style="color:#C80030">■</span> ${T.r} rien voté · sur <b>${T.n}</b> personnes du cahier</div>
      ${filtre ? `<div class="small mut" style="margin-top:.3rem">Sélection affichée : ${F.n} personnes · ${fr(pc(F.t + F.pa, F.n))} ont voté au moins une fois · ${fr(pc(F.t, F.n))} à tout</div>` : ''}</div></div>
      <div class="toolbar" style="margin-top:.6rem"><span class="small"><b>À mobiliser :</b></span>${b('rien', T.r, 'n\'ont voté à rien', '#C80030')}${b('partiel', T.pa, 'ont un scrutin manquant', '#E86800')}${b('oui', T.t, 'ont tout voté', '#1a7f37')}
      ${(() => { const n = Votants.relais().size; return n ? `<button class="btn sm sec" style="border-left:5px solid #1a7f37" onclick="Votants.f.vote=Votants.f.vote==='relais'?'':'relais';Votants.page()" title="Collègues qui ont voté et peuvent relancer ceux de leur établissement">🤝 ${n} relais possible${n > 1 ? 's' : ''}</button>` : ''; })()}
      ${(() => { const n = all.filter(p => !p.vote.aVote && Votants.injoignable(p)).length; return n ? `<button class="btn sm sec" style="border-left:5px solid #601080" onclick="Votants.voirInjoignables(Votants.vis().filter(p=>!p.vote.aVote).map(p=>p.id))" title="N'ont pas tout voté et n'ont ni portable ni adresse mail personnelle">📵 ${n} sans portable ni mail perso</button>` : ''; })()}
      ${abs ? `<a class="btn sm sec" href="#/controle-liste" style="color:var(--bord)">⚠ ${abs} absent${abs > 1 ? 's' : ''} de la liste électorale</a>` : ''}${ret ? `<a class="btn sm ghost" href="#/controle-liste">${ret} retiré${ret > 1 ? 's' : ''} du cahier</a>` : ''}</div>
      <p class="small mut" style="margin:.3rem 0 0">Le taux ne compte que les personnes du cahier : coche celles qui ne votent pas dans l'académie (parties, retraitées, absentes de la liste…) puis « 🚫 Retirer du cahier » ; le taux se recalcule aussitôt.</p></div>`;
  },
  bulkRetirer() {
    const ids = UI.sel.size ? Array.from(UI.sel) : []; if (!ids.length) return UI.toast('Coche d\'abord les personnes à retirer', 'r');
    UI.modal('Retirer du cahier de votants', `<p>${plural(ids.length, 'personne cochée', 'personnes cochées')} : ${ids.slice(0, 8).map(id => esc(P.full(P.get(id)))).join(', ')}${ids.length > 8 ? '…' : ''}</p>
      <div class="f"><label>Motif</label><input id="rc_m" list="rc_ml" value="" placeholder="Ex. : absent(e) de la liste électorale"><datalist id="rc_ml">${Controle.MOTIFS.map(m => `<option value="${esc(m)}">`).join('')}</datalist></div>
      <p class="small mut">Les fiches sont conservées ; elles quittent le cahier, le taux et les relances. On peut les remettre depuis « Contrôle cahier ↔ liste ».</p>`,
      [{ label: 'Annuler' }, { label: 'Retirer', onClick: m => { const v = m.querySelector('#rc_m').value.trim(); if (!v) { UI.toast('Indique un motif', 'r'); return false; } Controle.retirer(ids, v); } }]);
  },
  renderList() {
    Votants._rel = null; const REL = Votants.relais();
    const l = Votants.filtered(), lim = Votants.f.lim;
    Votants.renderPart(l);
    const nContact = l.filter(p => p.vote.contacts.length).length, nVote = l.filter(p => p.vote.aVote).length, nSur = l.filter(p => ['sur', 'probable'].includes(p.vote.intention)).length;
    const ed = can('vot.modifier');
    $('#votlist').innerHTML = `<p class="small"><b>${plural(l.length, 'personne')}</b> · ${nContact} contactée(s) · ${nSur} vote FO sûr ou probable · <b>${nVote} ont voté</b></p>
      <div class="tablewrap"><table data-tx="votants"><thead><tr><th><input type="checkbox" onclick="UI.selAll(Votants._ids,this.checked)"></th><th>Nom</th><th class="hide-m">Situation</th><th>Dernière adhésion</th><th>Établissement</th><th>Intention de vote</th><th class="hide-m">Dernier contact</th><th class="hide-m">Militant</th><th>Voté</th><th></th></tr></thead><tbody>
      ${l.slice(0, lim).map(p => {
      const lc = Votants.lastContact(p), it = intention(p.vote.intention), tels = telsHtml(p, ' · ');
      const rel = REL.get(p.id);
      return `<tr data-pid="${p.id}"${rel ? ' class="relais"' : ''}><td><input type="checkbox" class="rowsel" ${UI.sel.has(p.id) ? 'checked' : ''} onchange="UI.selToggle('${p.id}',this.checked)"></td>
        <td><a href="#/fiche/${p.id}"><b>${esc(P.full(p))}</b></a>${rel ? ` <button type="button" class="tag relaistag" onclick="Votants.voirRelais('${p.id}')" title="A voté ; ${rel.non.length} collègue(s) de son établissement n'ont pas tout voté : il ou elle peut les relancer">🤝 relais · ${rel.non.length} à relancer</button>` : ''}<div class="small mut">${esc(p.discipline || STATUT(p.statut)[0] || '')}${tels ? ' · ' + tels : ''}${!mobileDe(p) ? ` <a href="#" class="tag ko" style="text-decoration:none" title="Pas de portable : clique pour en ajouter un" onclick="event.preventDefault();Adh.ajoutPortable('${p.id}')">📵 + portable</a>` : ''}</div></td>
        <td class="hide-m">${P.cotisTag(p)}</td><td class="nowrap">${AnneesAdh.cellule(p)}</td><td class="small">${esc(P.etab(p)) || (() => { const e = p.vote && p.vote.elec && p.vote.elec.etab; return e ? esc(e) + ' <span class="mut">(liste élect.)</span>' : '<span class="mut">—</span>'; })()}</td>
        <td>${ed ? `<select style="border-left:6px solid ${it[2]};min-width:150px" onchange="Votants.setInt('${p.id}',this.value);this.style.borderLeftColor=intention(this.value)[2]">${UI.opts(REF.intentions.map(i => [i[0], i[1]]), p.vote.intention)}</select>` : `<span class="dot" style="background:${it[2]}"></span>${esc(it[1])}`}</td>
        <td class="small hide-m">${lc ? fmtDate(lc.date) + ' · ' + esc((REF.canaux.find(c => c[0] === lc.canal) || ['', ''])[1]) : '<span class="mut">—</span>'}</td>
        <td class="small hide-m">${esc(userName(p.militant))}</td>
        <td>${Scrutins.badge(p)}${Relais.relaisDe(p) ? ` <span class="tag" title="Relais : ${esc(P.full(Relais.relaisDe(p)))}">🤝</span>` : ''}</td>
        <td class="nowrap">${ed ? `<button class="btn sm sec" onclick="Votants.contact('${p.id}')">+ contact</button>` : ''}</td></tr>`;
    }).join('')}</tbody></table></div>${l.length > lim ? `<p><button class="btn sec" onclick="Votants.f.lim+=500;Votants.renderList()">Afficher plus (${l.length - lim})</button></p>` : ''}`;
    Votants._ids = l.slice(0, lim).map(p => p.id); UI.selInfo();
  },
  setInt(id, v) { const p = P.get(id); p.vote.intention = v; p.vote.intMaj = nowISO(); P.touch(p); },
  bulkIntention() {
    const ids = Votants.ids();
    UI.modal('Intention de vote', `<p>${plural(ids.length, 'personne')}.</p><select id="bi">${UI.opts(REF.intentions.map(i => [i[0], i[1]]), '')}</select>`, [{ label: 'Annuler' }, { label: 'Appliquer', onClick: m => { ids.forEach(id => Votants.setInt(id, m.querySelector('#bi').value)); App.route(); } }]);
  },
  contact(id) {
    const p = P.get(id);
    UI.modal('Contact avec ' + P.full(p), `<div class="frow"><div class="f"><label>Date</label><input type="date" id="vc_d" value="${todayISO()}"></div><div class="f"><label>Canal</label><select id="vc_c">${UI.opts(REF.canaux, 'tel')}</select></div><div class="f"><label>Intention de vote</label><select id="vc_i">${UI.opts(REF.intentions.map(i => [i[0], i[1]]), p.vote.intention)}</select></div></div>
      <div class="f"><label>Résultat / remarques</label><div class="pill-select" style="margin-bottom:.4rem">${['Pas de réponse, message laissé', 'Va voter FO', 'Besoin d\'aide pour voter (identifiants)', 'A déjà voté', 'À rappeler', 'Ne souhaite pas être contacté'].map(t => `<button type="button" onclick="document.getElementById('vc_r').value=this.textContent">${esc(t)}</button>`).join('')}</div><textarea id="vc_r"></textarea></div>
      <label class="chk"><input type="checkbox" id="vc_v" ${p.vote.aVote ? 'checked' : ''}> A déjà voté (déclaratif)</label>`,
      [{ label: 'Annuler' }, {
        label: 'Enregistrer', onClick: m => {
          p.vote.contacts.push({ id: uid(), date: m.querySelector('#vc_d').value, canal: m.querySelector('#vc_c').value, resultat: m.querySelector('#vc_r').value, par: ME.id });
          p.vote.intention = m.querySelector('#vc_i').value; p.vote.intMaj = nowISO();
          if (m.querySelector('#vc_v').checked && !p.vote.aVote) Scrutins.marquer(p, null, todayISO(), 'déclaratif');
          P.touch(p); log('Contact élections', P.full(p)); App.route();
        }
      }]);
  },
  etabDiff(p) {
    const e = p.vote.elec; if (!e || !e.etab || typeof Partic === 'undefined' || !P.uais(p).length) return false;
    const u = Partic.uaiDe(e.etab, e.cp); if (!u) return false; const r = x => (typeof SEP !== 'undefined' && SEP.racine) ? SEP.racine(x) : x;
    return !P.uais(p).some(x => x === u || r(x) === r(u));
  },
  ficheVote(p) {
    const ed = can('vot.modifier');
    return `<div class="card"><div class="kv"><div>Intention de vote</div><div>${ed ? `<select style="max-width:260px" onchange="Votants.setInt('${p.id}',this.value)">${UI.opts(REF.intentions.map(i => [i[0], i[1]]), p.vote.intention)}</select>` : esc(intention(p.vote.intention)[1])}</div>
      <div>Militant référent</div><div>${can('vot.repartir') ? `<select style="max-width:260px" onchange="P.get('${p.id}').militant=this.value;P.touch(P.get('${p.id}'))">${UI.militantsOpts(p.militant, '—')}</select>` : esc(userName(p.militant))}</div>
      <div>Inscrit sur la liste électorale</div><div>${p.vote.electeur ? 'oui (' + fmtDate(p.vote.electeur) + ')' : '<span class="mut">non vérifié</span>'}</div>
      <div>A voté</div><div>${Scrutins.pour(p).map(s => `<button class="btn sm ${p.vote.scrutins[s.k] ? 'ok' : 'ghost'}" style="margin:0 .2rem .2rem 0" ${ed ? `onclick="Scrutins.basculer('${p.id}','${s.k}')"` : 'disabled'} title="${p.vote.scrutins[s.k] ? 'voté le ' + Scrutins.heure(p, s.k) : 'pas encore'}${Scrutins.verifiable(s) ? '' : ' (scrutin national : non consultable, non pris en compte)'}">${p.vote.scrutins[s.k] ? '✔' : '○'} ${esc(s.nom)}</button>`).join('')} ${ed ? `<button class="btn sm ghost" onclick="Votants.toggleVote('${p.id}')">${p.vote.aVote ? 'tout annuler' : 'a voté pour tout'}</button>` : ''}<div class="small mut">${p.vote.sourceVote ? 'source : ' + esc(p.vote.sourceVote) : ''}</div></div>
      ${p.vote.elec ? `<div>Selon la liste d'émargement</div><div class="small">${esc([p.vote.elec.statut, p.vote.elec.corps].filter(Boolean).join(' · '))}${p.vote.elec.etab ? '<br>' + esc(p.vote.elec.etab) + ' ' + esc(p.vote.elec.cp) : ''}${Votants.etabDiff(p) ? ' <span class="tag w" title="L\'établissement de la liste ne correspond pas à celui de la fiche">⚠ établissement différent</span>' : ''}${p.vote.elec.statut && (/contractuel/i.test(p.vote.elec.statut) !== ['CONTR', 'AED', 'AESH'].includes(p.statut)) ? ' <span class="tag w" title="Le statut de la liste d\'émargement (titulaire / contractuel) diffère de celui de la fiche : c\'est celui de la liste qui est utilisé pour les scrutins">⚠ statut différent</span>' : ''}<br><span class="mut">${Object.keys(p.vote.heures || {}).map(k => esc((Scrutins.liste().find(s => s.k === k) || { nom: 'vote' }).nom) + ' : ' + Scrutins.heure(p, k)).join(' · ')}</span></div>` : ''}
      <div>Relais</div><div>${Relais.relaisDe(p) ? `<a href="#/fiche/${Relais.relaisDe(p).id}">${esc(P.full(Relais.relaisDe(p)))}</a>` : '<span class="mut">aucun</span>'} ${can('vot.repartir') ? `<button class="btn sm ghost" onclick="Relais.definir('${p.id}')">${Relais.relaisDe(p) ? 'changer' : 'désigner un relais'}</button>` : ''}${Relais.suivis(p.id).length ? `<div class="small">Relais pour : ${Relais.suivis(p.id).map(x => esc(P.full(x))).join(', ')} · <a href="#/relais">voir</a></div>` : ''}</div></div>
      ${ed ? `<p><button class="btn" onclick="Votants.contact('${p.id}')">+ Noter un contact</button></p>` : ''}
      <h3>Contacts de campagne</h3>${p.vote.contacts.slice().reverse().map(c => `<div class="small" style="margin:.3rem 0"><b>${fmtDate(c.date)}</b> · ${esc((REF.canaux.find(x => x[0] === c.canal) || ['', c.canal])[1])} · ${esc(userName(c.par))} — ${esc(c.resultat || '')}</div>`).join('') || '<p class="mut">Aucun contact</p>'}</div>`;
  },
  toggleVote(id) { const p = P.get(id); if (p.vote.aVote) { p.vote.scrutins = {}; Scrutins.sync(p); } else Scrutins.marquer(p, null, todayISO(), 'manuel'); P.touch(p); save(); App.route(); },

  /* Saisie rapide (en chaîne) */
  saisieRapide() {
    const dl = `<datalist id="dl_vetab">${D.etablissements.map(e => `<option value="${esc(e.nom + ' — ' + (e.ville || '') + ' — ' + e.uai)}">`).join('')}${Votants.etabOptions().filter(e => !D.etablissements.some(x => x.uai === e[0])).map(e => `<option value="${esc(e[1])}">`).join('')}</datalist>`;
    const html = `${dl}<div class="frow"><div class="f"><label>Nom *</label><input id="sr_nom" autocomplete="off"></div><div class="f"><label>Prénom</label><input id="sr_prenom" autocomplete="off"></div><div class="f"><label>Catégorie</label><select id="sr_cat">${UI.opts([['sympathisant', 'Sympathisant'], ['contact', 'Contact'], ['adherent', 'Adhérent']], Votants._lastCat || 'sympathisant')}</select></div></div>
      <div class="frow"><div class="f"><label>Statut</label><select id="sr_st">${UI.opts(REF.statuts.map(s => [s[0], s[1]]), Votants._lastSt || 'PLP')}</select></div><div class="f"><label>Discipline</label><input id="sr_disc" list="dl_disc2" placeholder="code ou nom"><datalist id="dl_disc2">${D.disciplines.map(d => `<option value="${esc(d[0])}">${esc(d[1])}</option>`).join('')}</datalist></div>
      <div class="f" style="grid-column:span 2"><label>Établissement</label><input id="sr_etab" list="dl_vetab" value="${esc(Votants._lastEtab || '')}"></div></div>
      <div class="frow"><div class="f"><label>Portable</label><input id="sr_tel" inputmode="tel"></div><div class="f"><label>Courriel</label><input id="sr_mail" type="email"></div><div class="f"><label>Intention de vote</label><select id="sr_int">${UI.opts(REF.intentions.map(i => [i[0], i[1]]), '')}</select></div><div class="f"><label>Militant</label><select id="sr_mil">${UI.militantsOpts(Votants._lastMil || ME.id, '—')}</select></div></div>
      <div class="f"><label>Remarque</label><input id="sr_note"></div><div id="sr_warn"></div><p class="small mut" id="sr_count"></p>`;
    UI.modal('Saisie rapide', html, [{ label: 'Fermer' }, { label: 'Enregistrer et fermer', onClick: m => Votants.srSave(m, false) }, { label: 'Enregistrer et suivant ↵', onClick: m => Votants.srSave(m, true) }], { wide: true });
    $('#sr_nom').addEventListener('input', () => { const n = norm($('#sr_nom').value); const l = n.length > 2 ? D.personnes.filter(p => norm(p.nom) === n) : []; $('#sr_warn').innerHTML = l.length ? `<div class="alert w small">Déjà dans le fichier : ${l.slice(0, 5).map(p => `<a href="#/fiche/${p.id}" onclick="UI.close()">${esc(P.full(p))}</a> (${esc(P.etab(p))})`).join(', ')}</div>` : ''; });
  },
  srSave(m, next) {
    const g = s => m.querySelector(s).value.trim();
    if (!g('#sr_nom')) { UI.toast('Nom obligatoire', 'r'); return false; }
    const ev = g('#sr_etab'); let aff = [];
    if (ev) { const uai = (ev.match(/\b\d{7}[A-Z]\b/i) || [])[0]; const e = uai ? D.etablissements.find(x => x.uai === uai.toUpperCase()) : null; aff = [e ? { uai: e.uai, nom: e.nom, ville: e.ville, principal: true } : { uai: uai || '', nom: ev.split(' — ')[0].replace(/\s*\([^)]*\)\s*$/, ''), ville: ((ev.match(/\(([^)]*)\)\s*$/) || [])[1] || ''), principal: true }]; }
    const st = g('#sr_st');
    const p = P.nouveau({ categorie: g('#sr_cat'), nom: g('#sr_nom').toUpperCase(), prenom: cap(g('#sr_prenom')), statut: st, discipline: Import.discFromText(g('#sr_disc'), st) || g('#sr_disc').toUpperCase(), affectations: aff, telPortable: normPhone(g('#sr_tel')), email: normEmail(g('#sr_mail')), militant: g('#sr_mil'), notes: g('#sr_note'), ajoutManuel: g('#sr_cat') === 'adherent', origine: 'cahier', dateAjout: todayISO() });
    p.vote.intention = g('#sr_int');
    D.personnes.push(p); P.touch(p); log('Saisie rapide', P.full(p));
    Votants._lastEtab = ev; Votants._lastSt = st; Votants._lastMil = g('#sr_mil'); Votants._lastCat = g('#sr_cat');
    Votants._nSaisis = (Votants._nSaisis || 0) + 1;
    if (next) { ['#sr_nom', '#sr_prenom', '#sr_tel', '#sr_mail', '#sr_note', '#sr_disc'].forEach(s => m.querySelector(s).value = ''); m.querySelector('#sr_int').value = ''; $('#sr_warn').innerHTML = ''; $('#sr_count').textContent = Votants._nSaisis + ' fiche(s) saisie(s) dans cette série — dernière : ' + P.full(p); m.querySelector('#sr_nom').focus(); if ($('#votlist')) Votants.renderList(); return false; }
    App.route();
  },
  exporter() {
    exportXLSX('cahier_votants_' + todayISO() + '.xlsx', { 'Cahier de votants': TX.garder('votants', Votants.filtered().map(p => p.id)).map(P.get).map(p => { const lc = Votants.lastContact(p); return Object.assign(Adh.row(p), { 'Dernier contact': lc ? fmtDate(lc.date) + ' ' + (lc.resultat || '') : '', 'Nb contacts': p.vote.contacts.length, 'Date du vote': fmtDate(p.vote.dateVote) }); }) });
  },
  imprimer() {
    const l = Votants.filtered(); const groups = {};
    l.forEach(p => { const k = P.etab(p) || 'Sans établissement'; (groups[k] = groups[k] || []).push(p); });
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Cahier de votants</title><style>body{font:10pt system-ui,Arial;margin:1cm}h1{font-size:14pt;color:#1b2a4a}h2{font-size:11pt;background:#e8edf6;padding:3px 6px;margin:14px 0 4px;color:#1b2a4a;page-break-after:avoid}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:3px 5px;font-size:9pt;text-align:left}th{background:#f2f2f2}.c{width:22px}img{height:40px}</style></head><body>
      <div style="display:flex;align-items:center;gap:12px"><img src="${new URL('img/logo-snetaa.png', location.href).href}"><h1>Cahier de votants — ${esc(D.meta.syndicat.academie)} — édité le ${fmtDate(todayISO())}</h1></div>
      ${Object.entries(groups).sort().map(([e, ps]) => `<h2>${esc(e)} (${ps.length})</h2><table><tr><th>Nom</th><th>Statut / disc.</th><th>Téléphone</th><th>Situation</th><th>Intention</th><th>Militant</th><th class="c">Contacté</th><th class="c">A voté</th></tr>${ps.map(p => `<tr><td><b>${esc(P.full(p))}</b></td><td>${esc(STATUT(p.statut)[0] + ' ' + (p.discipline || ''))}</td><td class="nowrap">${telsDe(p).map(t => (t.mobile ? '' : '☎ ') + esc(t.n)).join('<br>') || '<b>📵 aucun</b>'}${telsDe(p).length && !mobileDe(p) ? '<br><small>📵 pas de portable</small>' : ''}</td><td>${esc(p.categorie === 'adherent' ? ({ ajour: 'Adh. à jour', retard: 'Adh. à relancer', ancien: 'Ancien adh.', inconnu: 'Adhérent' }[P.cotis(p)]) : REF.categories[p.categorie])}</td><td>${esc(p.vote.intention ? intention(p.vote.intention)[1] : '')}</td><td>${esc(userName(p.militant))}</td><td class="c">${p.vote.contacts.length ? '✔' : '☐'}</td><td class="c">${p.vote.aVote ? '✔' : '☐'}</td></tr>`).join('')}</table>`).join('')}
      <script>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  },

  /* ---------- Répartition entre militants & paquets ---------- */
  repartition() {
    const vis = P.visibles();
    const users = D.users.filter(u => u.actif !== false);
    const stat = uid => { const l = vis.filter(p => p.militant === uid); return [l.length, l.filter(p => p.vote.contacts.length).length, l.filter(p => ['sur', 'probable'].includes(p.vote.intention)).length, l.filter(p => p.vote.aVote).length]; };
    const sans = vis.filter(p => !p.militant);
    $('#main').innerHTML = `<div class="pagehead"><div><h1>Répartition entre militants</h1><div class="mut small">Chaque militant contacte les personnes qui lui sont attribuées.</div></div>
      <div class="actions"><button class="btn" onclick="Droits.choisirMilitant()">+ Désigner un militant</button> <button class="btn sec" onclick="App.go('users')">Comptes et droits</button></div></div>
      <div class="tablewrap"><table><thead><tr><th>Militant</th><th>Établissements suivis</th><th class="num">Attribués</th><th class="num">Contactés</th><th class="num">FO sûr/probable</th><th class="num">Ont voté</th><th></th></tr></thead><tbody>
      ${users.map(u => { const s = stat(u.id); const et = Droits.perimetre(u).etabs; return `<tr><td><b>${esc(u.prenom + ' ' + u.nom)}</b><div class="small mut">${esc(Droits.libelle(u))}${u.tel ? ' · ' + esc(u.tel) : ''}</div></td><td class="small">${et.map(x => esc((D.etablissements.find(e => e.uai === x) || { nom: x }).nom)).join(', ') || '<span class="mut">—</span>'} <button class="btn sm ghost" onclick="Votants.etabsMilitant('${u.id}')">modifier</button></td><td class="num">${s[0]}</td><td class="num">${s[1]}</td><td class="num">${s[2]}</td><td class="num">${s[3]}</td><td class="nowrap"><button class="btn sm sec" onclick="Votants.filtreMil('${u.id}')">Voir</button> <button class="btn sm" onclick="Votants.exporterPaquet('${u.id}')">⇩ Paquet</button></td></tr>`; }).join('')}
      <tr><td><i>Sans militant</i></td><td></td><td class="num"><b>${sans.length}</b></td><td colspan="3"></td><td><button class="btn sm sec" onclick="Votants.filtreMil('_none')">Voir</button></td></tr></tbody></table></div>
      <div class="grid g2" style="margin-top:1rem"><div class="card"><h3 style="margin-top:0">Attribution automatique</h3>
        <p class="small">1) Indique pour chaque militant les établissements qu'il suit (bouton « modifier »). 2) Attribue d'un coup toutes les personnes <b>sans militant</b> de ces établissements.</p>
        <button class="btn" onclick="Votants.autoEtab()">Attribuer selon les établissements</button>
        <p class="small" style="margin-top:1rem">Ou répartir équitablement les personnes sans militant entre plusieurs militants (en gardant ensemble les collègues d'un même établissement) :</p>
        <button class="btn sec" onclick="Votants.autoEquitable()">Répartition équitable…</button></div>
      <div class="card"><h3 style="margin-top:0">Paquets militants (travail hors ligne)</h3>
        <p class="small">Le bouton « Paquet » crée un fichier qui ne contient <b>que les contacts du militant</b>, protégé par un mot de passe. Le militant l'ouvre dans l'application sur son téléphone ou son ordinateur (« Ouvrir un paquet militant » sur l'écran de connexion), fait ses appels, puis te renvoie son « retour ».</p>
        <button class="btn" onclick="Votants.importerRetour()">⇧ Intégrer un retour de militant</button></div></div>`;
  },
  filtreMil(id) { Votants.f = Object.assign({}, Votants.f, { mil: id, q: '', cat: '', int: '', etab: '', contact: '', vote: '' }); App.go('votants'); },
  etabsMilitant(uid) {
    const u = D.users.find(x => x.id === uid); u.perimetre = u.perimetre || { etabs: [], deps: [] };
    const opts = Votants.etabOptions();
    UI.modal('Établissements suivis par ' + u.prenom + ' ' + u.nom, `<input placeholder="Filtrer…" oninput="$$('.emil').forEach(l=>l.style.display=norm(l.textContent).includes(norm(this.value))?'':'none')"><div style="max-height:50vh;overflow:auto;margin-top:.5rem">${opts.map(([k, l]) => `<label class="chk emil"><input type="checkbox" value="${esc(k)}" ${u.perimetre.etabs.includes(k) ? 'checked' : ''}> ${esc(l)}</label>`).join('') || '<p class="mut">Aucun établissement : importe le fichier adhérents ou la liste des établissements.</p>'}</div>`,
      [{ label: 'Annuler' }, { label: 'Enregistrer', onClick: m => { u.perimetre.etabs = $$('.emil input', m).filter(c => c.checked).map(c => c.value); save(); App.route(); } }]);
  },
  autoEtab() {
    let n = 0;
    D.personnes.filter(p => !p.militant && !p.archive).forEach(p => {
      const u = D.users.find(u => u.actif !== false && Droits.perimetre(u).etabs.some(e => P.uais(p).includes(e) || P.etab(p) === e));
      if (u) { p.militant = u.id; n++; }
    });
    save(); log('Attribution automatique', n + ' personnes'); UI.toast(plural(n, 'personne') + ' attribuée(s)', 'g'); App.route();
  },
  autoEquitable() {
    UI.modal('Répartition équitable', `<p class="small">Les personnes sans militant seront réparties entre les militants cochés, établissement par établissement.</p>${D.users.filter(u => u.actif !== false).map(u => `<label class="chk"><input type="checkbox" class="aeq" value="${u.id}" ${u.role === 'militant' ? 'checked' : ''}> ${esc(u.prenom + ' ' + u.nom)}</label>`).join('')}`,
      [{ label: 'Annuler' }, {
        label: 'Répartir', onClick: m => {
          const us = $$('.aeq', m).filter(c => c.checked).map(c => c.value); if (!us.length) return false;
          const load = Object.fromEntries(us.map(u => [u, D.personnes.filter(p => p.militant === u).length]));
          const groups = {}; D.personnes.filter(p => !p.militant && !p.archive).forEach(p => { const k = P.etab(p) || '?'; (groups[k] = groups[k] || []).push(p); });
          Object.values(groups).sort((a, b) => b.length - a.length).forEach(g => { const u = us.reduce((a, b) => load[a] <= load[b] ? a : b); g.forEach(p => p.militant = u); load[u] += g.length; });
          save(); log('Répartition équitable'); App.route();
        }
      }]);
  },
  async exporterPaquet(uid) {
    const u = D.users.find(x => x.id === uid);
    const l = D.personnes.filter(p => p.militant === uid && !p.archive);
    if (!l.length) return UI.toast('Aucun contact attribué à ce militant', 'r');
    const pass = await UI.modal('Paquet pour ' + u.prenom + ' ' + u.nom, `<p>${plural(l.length, 'contact')}. Le fichier contient des données personnelles : protège-le par un mot de passe que tu communiqueras au militant <b>par un autre canal</b> (SMS, téléphone).</p><div class="f"><label>Mot de passe du paquet</label><input id="pk_p" type="text" value="${Math.random().toString(36).slice(2, 8)}"></div><label class="chk"><input type="checkbox" id="pk_h"> Inclure l'historique des interventions</label>`,
      [{ label: 'Annuler', value: null }, { label: 'Créer le paquet', onClick: m => ({ p: m.querySelector('#pk_p').value, h: m.querySelector('#pk_h').checked }) }]);
    if (!pass) return;
    const keep = ['id', 'civilite', 'nom', 'prenom', 'categorie', 'statut', 'discipline', 'affectations', 'email', 'emailInvalide', 'telPortable', 'telsAutres', 'telFixe', 'calendrier', 'cotisations', 'militant', 'vote', 'notes', 'academie'];
    const paquet = {
      type: 'paquet-militant', version: 1, date: nowISO(), de: ME.prenom + ' ' + ME.nom,
      militant: { id: u.id, prenom: u.prenom, nom: u.nom, email: u.email, tel: u.tel },
      personnes: l.map(p => { const o = {}; keep.forEach(k => o[k] = p[k]); if (pass.h) o.interventions = p.interventions; return o; }),
      modeles: D.modeles, meta: { syndicat: D.meta.syndicat, elections: D.meta.elections }, etablissements: D.etablissements.filter(e => l.some(p => P.uais(p).includes(e.uai))), disciplines: D.disciplines
    };
    const txt = pass.p && Crypto.ok() ? await Crypto.encrypt(paquet, pass.p) : JSON.stringify(paquet);
    download(`paquet_${norm(u.prenom + '_' + u.nom).replace(/ /g, '_')}_${todayISO()}.snetaa`, txt, 'application/json');
    log('Paquet militant exporté', u.prenom + ' ' + u.nom + ' (' + l.length + ')');
  },
  /* sur l'appareil du militant */
  async ouvrirPaquetDepuisLogin() {
    const f = await pickFile('.snetaa,.json'); if (!f) return;
    let pk; try { pk = await readJSONMaybeEncrypted(f); } catch (e) { return UI.toast(e.message, 'r'); }
    if (!pk || pk.type !== 'paquet-militant') return UI.toast('Ce fichier n\'est pas un paquet militant', 'r');
    const existing = D.users.find(u => u.id === pk.militant.id);
    if (D.users.length && !existing) { if (!await UI.confirm('Cette application contient déjà d\'autres données. Ajouter quand même le paquet ?', 'Ajouter')) return; }
    let user = existing;
    if (!user) {
      const pin = await UI.prompt('Bienvenue ' + pk.militant.prenom, 'Choisis un code personnel (6 à 10 chiffres) pour protéger l\'accès :', '', 'password');
      const errp = pin ? Secu.pinValide(pin) : 'Code personnel obligatoire'; if (errp) return UI.toast(errp, 'r');
      const salt = uid(); user = Object.assign({}, pk.militant, { role: 'militant', salt, pin: await Auth.hashPin(pin, salt), actif: true, perimetre: { etabs: [], deps: [] } });
      D.users.push(user);
    }
    pk.personnes.forEach(np => { const p = P.get(np.id); if (p) { p.vote = np.vote; Object.assign(p, { email: np.email, telPortable: np.telPortable, telsAutres: np.telsAutres || p.telsAutres, affectations: np.affectations, militant: np.militant }); } else D.personnes.push(P.fix(np)); });
    if (!D.modeles.length || pk.modeles) D.modeles = pk.modeles || D.modeles;
    D.meta.syndicat = pk.meta.syndicat; D.meta.elections = pk.meta.elections; D.meta.paquet = { date: pk.date, de: pk.de };
    (pk.etablissements || []).forEach(e => { if (!D.etablissements.some(x => x.uai === e.uai)) D.etablissements.push(e); });
    if (pk.disciplines) D.disciplines = pk.disciplines;
    await _saveNow(); UI.toast('Paquet ouvert : ' + plural(pk.personnes.length, 'contact'), 'g'); Auth.render();
  },
  donneesRetour() {
    const dp = (D.meta.paquet && D.meta.paquet.date) || '';
    const l = D.personnes.filter(p => p.militant === ME.id || (p.created || '') > dp || (p.maj || '') > dp || (p.vote.contacts || []).some(c => (c.date || '') >= dp.slice(0, 10)));
    const ret = { type: 'retour-militant', version: 1, date: nowISO(), militant: { id: ME.id, prenom: ME.prenom, nom: ME.nom }, personnes: l.map(p => ({ id: p.id, nom: p.nom, prenom: p.prenom, civilite: p.civilite, categorie: p.categorie, statut: p.statut, discipline: p.discipline, affectations: p.affectations, email: p.email, telPortable: p.telPortable, telFixe: p.telFixe, notes: p.notes, vote: p.vote, interventions: p.interventions, messages: p.messages, created: p.created, localEdits: p.localEdits, aValider: p.aValider || null })) };
    ret.validations = (D.validations || []).filter(v => v.par === ME.id);
    ret.frais = Frais.pourRetour((D.meta.paquet && D.meta.paquet.date) || '');
    ret.contactsProp = Contacts.pourRetour();
    ret.journal = D.journal.filter(j => j.u === ME.id || !j.u).slice(0, 5000);
    return ret;
  },
  async exporterRetour() {
    const ret = Votants.donneesRetour();
    const pass = await UI.prompt('Renvoyer mon retour', 'Mot de passe pour protéger le fichier (le même que celui du paquet, par exemple) :', '', 'text');
    if (pass == null) return;
    if (pass.length < 8 || !Crypto.ok()) return UI.toast('Mot de passe obligatoire (8 caractères minimum)', 'r');
    const txt = await Crypto.encrypt(ret, pass);
    download(`retour_${norm(ME.prenom + '_' + ME.nom).replace(/ /g, '_')}_${todayISO()}.snetaa`, txt, 'application/json');
    UI.modal('Retour prêt', `<p>Le fichier a été téléchargé. Envoie-le par mail au responsable (${esc(D.meta.syndicat.mail)}) et communique-lui le mot de passe par SMS.</p>`, [{ label: 'OK' }]);
  },
  async importerRetour() {
    const f = await pickFile('.snetaa,.json'); if (!f) return;
    let brut; try { brut = jsonSur(await readFile(f, 'text')); } catch (e) { return UI.toast('Fichier illisible', 'r'); }
    if (!brut || (!brut.snetaaEnc && brut.type !== 'retour-equipe')) return UI.modal('Retour refusé', '<p>Ce fichier n\'est pas chiffré : par sécurité, seuls les retours chiffrés sont acceptés. Demande au militant de le renvoyer depuis son application (« Envoyer mon retour »).</p>', [{ label: 'OK' }]);
    let r, exp;
    if (brut.type === 'retour-equipe') {
      exp = D.users.find(x => x.id === brut.userId); if (!exp || !exp.invitation || !exp.invitation.secret || exp.actif === false) return UI.toast('Expéditeur inconnu ou révoqué', 'r');
      try { r = await Crypto.decrypt(brut.data, exp.invitation.secret); } catch (e) { return UI.toast('Retour illisible (clé)', 'r'); }
    } else {
      try { r = await readJSONMaybeEncrypted(f); } catch (e) { return UI.toast(e.message, 'r'); }
      exp = r && r.militant && D.users.find(x => x.id === r.militant.id && x.actif !== false);
      if (!exp) return UI.toast('Expéditeur inconnu ou révoqué', 'r');
    }
    if (!r || r.type !== 'retour-militant') return UI.toast('Ce fichier n\'est pas un retour de militant', 'r');
    let st; try { st = Votants.appliquerRetour(r, exp); } catch (e) { return UI.toast('Retour refusé : ' + e.message, 'r'); }
    UI.modal('Retour intégré', `<p>Retour de <b>${esc(r.militant.prenom + ' ' + r.militant.nom)}</b> du ${fmtDT(r.date)} :</p><ul><li>${st.nMaj} fiches mises à jour</li><li>${st.nContacts} nouveaux contacts notés</li><li>${st.nNew} nouvelles personnes ajoutées (à valider)</li><li>${st.nVal} modification(s) proposée(s) → <a href="#/validations" onclick="UI.close()">à valider</a></li><li>${st.nJ} action(s) ajoutée(s) au journal</li>${st.nCt ? `<li>${st.nCt} mise(s) à jour proposée(s) pour les contacts utiles → <a href="#/contacts" onclick="UI.close()">à valider</a></li>` : ''}${st.nFrais ? `<li>${st.nFrais} déclaration(s) de frais mise(s) à jour</li>` : ''}</ul>`, [{ label: 'OK' }]);
    App.route();
  },
  /* exp = utilisateur dont la clé personnelle a déchiffré le retour (expéditeur vérifié).
     Le contenu du retour ne peut ni changer d'expéditeur, ni toucher une fiche hors de son périmètre. */
  appliquerRetour(r, exp) {
    if (!exp) throw new Error('expéditeur non vérifié');
    if (Droits.roles(exp).includes('decouverte')) throw new Error('compte en mode découverte (données fictives)');
    if (Droits.roles(exp).includes('admin')) throw new Error('un administrateur n\'envoie pas de retour');
    const perms = Droits.perms(exp), autorises = Secu.perimetreIds(exp);
    r.militant = { id: exp.id, prenom: exp.prenom, nom: exp.nom };
    const CHAMPS_NOUVEAU = ['id', 'nom', 'prenom', 'civilite', 'categorie', 'statut', 'discipline', 'affectations', 'email', 'telPortable', 'telFixe', 'telsAutres', 'notes', 'vote', 'interventions', 'messages', 'piecesDossier', 'created'];
    r.personnes = (Array.isArray(r.personnes) ? r.personnes : []).filter(np => np && typeof np.id === 'string' && (!P.get(np.id) || autorises.has(np.id)));
    r.validations = (Array.isArray(r.validations) ? r.validations : []).filter(v => v && v.par === exp.id && (autorises.has(v.pid) || r.personnes.some(n => n.id === v.pid)));
    r.journal = (Array.isArray(r.journal) ? r.journal : []).map(j => Object.assign({}, j, { u: exp.id }));
    let nMaj = 0, nNew = 0, nContacts = 0;
    r.personnes.forEach(np => {
      np.vote = np.vote && typeof np.vote === 'object' ? np.vote : { contacts: [] }; np.vote.contacts = Array.isArray(np.vote.contacts) ? np.vote.contacts : [];
      if (!perms.has('vot.modifier')) np.vote = { contacts: [] };
      if (!perms.has('adh.modifier') && !perms.has('com.envoyer')) { np.interventions = []; np.messages = []; }
      let p = P.get(np.id);
      if (!p) {
        if (!perms.has('vot.modifier') && !perms.has('adh.modifier')) return;
        const o = {}; CHAMPS_NOUVEAU.forEach(k => { if (np[k] !== undefined) o[k] = np[k]; });
        if (!['adherent', 'sympathisant', 'contact'].includes(o.categorie)) o.categorie = 'contact';
        p = P.fix(Object.assign(o, { militant: exp.id, ajoutManuel: o.categorie === 'adherent', aValider: { date: np.created || r.date, par: exp.id } })); D.personnes.push(p); nNew++; return;
      }
      const ids = new Set(p.vote.contacts.map(c => c.id));
      np.vote.contacts.forEach(c => { if (!ids.has(c.id)) { p.vote.contacts.push(c); nContacts++; } });
      if ((np.vote.intMaj || '') >= (p.vote.intMaj || '')) { p.vote.intention = np.vote.intention; p.vote.intMaj = np.vote.intMaj; }
      Object.entries(np.vote.scrutins || {}).forEach(([k, d]) => { p.vote.scrutins = p.vote.scrutins || {}; if (!p.vote.scrutins[k]) p.vote.scrutins[k] = d; });
      if (np.vote.relais && !p.vote.relais) p.vote.relais = np.vote.relais;
      if (np.vote.aVote && !p.vote.aVote) { p.vote.aVote = true; p.vote.dateVote = np.vote.dateVote; p.vote.sourceVote = np.vote.sourceVote; }
      Scrutins.sync(p);
      /* coordonnées et notes modifiées par le militant : soumises à la validation de l'administrateur */
      const champs = {};
      ['email', 'telPortable', 'telFixe', 'notes'].forEach(k => { if (np[k] && np[k] !== p[k] && !(r.validations || []).some(v => v.pid === p.id && v.statut === 'attente' && v.champs && v.champs[k])) champs[k] = { avant: p[k] || '', apres: np[k] }; });
      if (Object.keys(champs).length && !(D.validations || []).some(v => v.pid === p.id && v.statut === 'attente' && v.par === r.militant.id && JSON.stringify(v.champs) === JSON.stringify(champs))) { D.validations = D.validations || []; D.validations.push({ id: uid(), pid: p.id, nom: P.full(p), type: 'modif', champs, date: r.date, par: r.militant.id, statut: 'attente', source: 'retour' }); }
      const ch = [];
      ['interventions', 'messages', 'piecesDossier'].forEach(k => { p[k] = p[k] || []; const s = new Set(p[k].map(x => x.id)); (np[k] || []).forEach(x => { if (!s.has(x.id)) p[k].push(x); }); });
      if (ch.length) P.touch(p, ch); nMaj++;
    });
    /* propositions faites sur l'appareil du militant (modifications, radiations…) */
    D.validations = D.validations || []; let nVal = 0;
    (r.validations || []).forEach(v => { if (!D.validations.some(x => x.id === v.id) && v.statut === 'attente' && P.get(v.pid)) { D.validations.push(Object.assign({}, v, { source: 'retour' })); nVal++; } });
    let nFrais = 0; if (r.frais) nFrais = Frais.appliquerRetour(r.frais, exp, perms);
    const nCt = Contacts.appliquerRetour(r.contactsProp, exp, perms);
    const nJ = Params.journalFusion(r.journal, r.militant.prenom + ' ' + r.militant.nom);
    D.meta.equipeModif = nowISO(); save(); log('Retour militant intégré', `${r.militant.prenom} ${r.militant.nom} : ${nVal} proposition(s) à valider, ${nJ} action(s) ajoutée(s) au journal, ${nMaj} fiches, ${nNew} nouvelles, ${nContacts} contacts, ${nCt} proposition(s) pour les contacts utiles`);
    return { nMaj, nNew, nContacts, nVal, nJ, nFrais, nCt };
  },

  /* ---------- Listes de votants (émargement quotidien) ---------- */
  emargement() {
    const h = D.emargements.slice().reverse();
    const vis = Votants.vis(); const nous = vis.filter(p => p.categorie === 'adherent' && P.cotis(p) !== 'ancien' || p.categorie === 'sympathisant');
    const nonVot = nous.filter(p => !p.vote.aVote);
    $('#main').innerHTML = `<div class="pagehead"><div><h1>Qui a voté ?</h1><div class="mut small">Chaque jour du ${fmtDate(D.meta.elections.debut)} au ${fmtDate(D.meta.elections.fin)}, importe la liste des personnes ayant voté : elle est croisée avec le fichier adhérents et le cahier de votants.</div></div>
      <div class="actions"><button class="btn" onclick="Votants.importEmarg('votants')">⇪ Importer la liste des votants du jour</button><button class="btn sec" onclick="Votants.importEmarg('electeurs')">Importer la liste électorale</button></div></div>
      <div class="tiles"><div class="tile g"><div class="n">${nous.length - nonVot.length}</div><div class="l">adhérents & sympathisants ayant voté</div></div><div class="tile o" onclick="Votants.f=Object.assign(Votants.f,{vote:'non',cat:''});App.go('votants')"><div class="n">${nonVot.length}</div><div class="l">pas encore voté → à relancer</div></div>
      <div class="tile"><div class="n">${nous.length ? Math.round((nous.length - nonVot.length) / nous.length * 100) : 0} %</div><div class="l">participation de nos contacts</div></div></div>
      <div class="card"><h3 style="margin-top:0">Relancer ceux qui n'ont pas encore voté</h3><div class="toolbar">
        <button class="btn sm" onclick="Comm.envoyerSelection(Votants.nonVotants('ajour'),null,'relance-vote')">Adhérents à jour (${Votants.nonVotants('ajour').length})</button>
        <button class="btn sm" onclick="Comm.envoyerSelection(Votants.nonVotants('adh'),null,'relance-vote')">Tous les adhérents non votants (${Votants.nonVotants('adh').length})</button>
        <button class="btn sm" onclick="Comm.envoyerSelection(Votants.nonVotants('fo'),null,'relance-vote')">Votes FO sûrs/probables non votants (${Votants.nonVotants('fo').length})</button>
        <button class="btn sm" onclick="Comm.envoyerSelection(Votants.nonVotants('symp'),null,'relance-vote')">Sympathisants non votants (${Votants.nonVotants('symp').length})</button>
        <button class="btn sm sec" onclick="Votants.exportNonVotants()">Exporter par militant</button></div></div>
      ${Votants.carteRecup()}
      <div class="card"><h3 style="margin-top:0">🗳 Analyse complète de l'émargement</h3><p class="small">Pour garder <b>tous les électeurs</b> des listes (pas seulement nos collègues), les trier par établissement, corps, statut, et voir les taux d'avancement catégorie par catégorie : <a class="btn sm" href="#/liste-electorale">Électeurs &amp; émargement</a></p></div>
      ${Fusion.carte()}
      <h2>Historique des imports</h2><div class="tablewrap"><table><thead><tr><th>Date de la liste</th><th>Type</th><th>Fichier</th><th class="num">Lignes</th><th class="num">Reconnues dans notre fichier</th><th class="num">Nouveaux votants parmi nos contacts</th></tr></thead><tbody>
      ${h.map(e => `<tr><td>${fmtDate(e.dateListe)}</td><td>${e.type === 'electeurs' ? 'Liste électorale' : 'Votants'}</td><td class="small">${esc(e.fichier)}</td><td class="num">${e.lignes}</td><td class="num">${e.reconnus}</td><td class="num">${e.nouveaux}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">Aucune liste importée</td></tr>'}</tbody></table></div>`;
  },
  /* favori « Récupérer la liste » pour le portail du bureau de vote (outils/recup-emargement.js) */
  carteRecup() {
    if (!Votants._bm) fetch('outils/recup-emargement.js').then(r => r.text()).then(t => { Votants._bm = 'javascript:' + encodeURIComponent(t.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '').replace(/[ \t]+\/\/ [^\n]*/g, '').replace(/\n\s*/g, ' ')) /* sur une seule ligne : les navigateurs suppriment les retours à la ligne des favoris */; const a = $('#bm_emarg'); if (a) a.href = Votants._bm; }).catch(() => { });
    return `<div class="card"><h3 style="margin-top:0">📥 Récupérer la liste depuis le portail du bureau de vote (sur ordinateur)</h3>
      <ol class="small" style="margin:.3rem 0 .6rem 1.1rem;padding:0;line-height:1.6">
        <li><b>Une seule fois (et de nouveau après la mise à jour n°125)</b> : supprime l'ancien favori, affiche la barre des favoris (Ctrl + Maj + B) puis <b>glisse ce bouton dans la barre des favoris</b> : <a id="bm_emarg" class="btn sm" href="${Votants._bm || '#'}" onclick="event.preventDefault();UI.toast('Glisse ce bouton dans ta barre de favoris, ne clique pas dessus ici','r')" draggable="true">📥 Récupérer la liste</a></li>
        <li>Sur le portail du bureau de vote, laisse le nom vide, coche <b>« Emargé » ET « Non émargé »</b> (toute la liste électorale en un seul fichier : votes datés + électeurs qui n'ont pas voté), clique « Rechercher » et attends que le tableau s'affiche.</li>
        <li>Clique le favori <b>📥 Récupérer la liste</b> : il lit chaque page et clique lui-même sur la flèche « page suivante », en attendant 0,8 à 2,2 secondes (durée aléatoire au millième, et une courte pause de 3 à 6 s toutes les 15 pages) entre deux pages, seulement une fois la page précédente entièrement affichée, et s'arrête si le portail demande une vérification. Tu peux l'arrêter à tout moment. Il choisit tout seul le <b>maximum de lignes par page</b> proposé par le portail, patiente jusqu'à 1 min 30 si une page est lente, et vérifie à la fin qu'il a lu <b>toutes les pages</b> (« liste complète »). S'il a dû s'arrêter, le fichier est nommé <b>…_INCOMPLET.csv</b> : reclique sur le favori, il propose de <b>reprendre à la page suivante</b> ; importe ensuite les deux fichiers ensemble.</li>
        <li>À la fin, un fichier <b>emargement_….csv</b> est téléchargé : importe-le ici avec <b>« ⇪ Importer la liste des votants du jour »</b>.</li></ol>
      <p class="small mut" style="margin:0">Le favori ne fait que lire la page affichée dans ton navigateur : rien n'est envoyé ailleurs. Si le portail bloque le favori, appuie sur F12, onglet « Console », et colle le contenu du fichier <a href="outils/recup-emargement.js" target="_blank" rel="noopener">recup-emargement.js</a>. Ne garde pas le fichier CSV après l'import (il contient les noms de toute l'académie).</p></div>`;
  },
  nonVotants(k) {
    return Votants.vis().filter(p => !p.vote.aVote && (
      k === 'ajour' ? p.categorie === 'adherent' && P.cotis(p) === 'ajour' :
        k === 'adh' ? p.categorie === 'adherent' :
          k === 'fo' ? ['sur', 'probable'].includes(p.vote.intention) :
            p.categorie === 'sympathisant')).map(p => p.id);
  },
  exportNonVotants() {
    const sheets = {}; const l = Votants.vis().filter(p => !p.vote.aVote && (p.categorie !== 'adherent' || P.cotis(p) !== 'ancien'));
    l.forEach(p => { const k = userName(p.militant) || 'Sans militant'; (sheets[k] = sheets[k] || []).push({ Nom: P.full(p), Établissement: P.etab(p), Portable: p.telPortable, Courriel: p.email, Situation: p.categorie === 'adherent' ? 'Adhérent' : REF.categories[p.categorie], Intention: intention(p.vote.intention)[1] }); });
    exportXLSX('non_votants_' + todayISO() + '.xlsx', sheets);
  },
  importEmarg(type) {
    Mapper.open({
      titre: type === 'electeurs' ? 'Liste électorale — colonnes' : 'Liste des votants — colonnes', profil: 'emarg-' + type,
      intro: type === 'votants' ? 'Si le fichier contient une colonne « a voté » (oui/non), associe-la ; sinon toutes les lignes seront considérées comme ayant voté.' : '',
      fields: [['nom', 'Nom', ['nom', 'nom usage', 'nom d usage']], ['prenom', 'Prénom', ['prenom']], ['nomNaissance', 'Nom de naissance', ['nom de naissance', 'nom patronymique']], ['dateNaissance', 'Date de naissance', ['date de naissance', 'date naissance', 'naissance']], ['etab', 'Établissement ou UAI', ['etablissement', 'uai', 'rne', 'affectation']], ['cp', 'Code postal', ['code postal', 'cp']], ['corps', 'Corps', ['corps']], ['statutElec', 'Statut (titulaire, contractuel…)', ['statut']], ['aVote', 'A voté (oui/non)', ['a vote', 'vote', 'votant', 'emarge', 'emargement', 'statut vote']], ['dateVote', 'Date du vote', ['date vote', 'date du vote', 'date emargement', 'date d emargement', 'date et heure de l emargement', 'emarge le', 'horodatage']], ['scrutin', 'Scrutin (facultatif)', ['scrutin', 'election', 'instance', 'cap', 'csa']]],
      onDone: (rows, info) => Votants.croiser(rows, info, type)
    });
  },
  async croiser(rows, info, type) {
    const dl = await UI.prompt('Date de la liste', 'Date à laquelle la liste a été arrêtée (AAAA-MM-JJ) :', todayISO(), 'date');
    if (!dl) return;
    let scr = '';
    if (type === 'votants') {
      const aCol = rows.some(r => r.scrutin);
      scr = await UI.modal('Pour quel scrutin ?', `<p class="small">Les personnes de cette liste ont voté pour :</p><div class="f"><select id="sc_k">${aCol ? '<option value="_col">le scrutin indiqué dans la colonne « Scrutin » du fichier</option>' : ''}<option value="">tous leurs scrutins (liste globale)</option>${Scrutins.liste().map(s => `<option value="${esc(s.k)}">${esc(s.nom)}</option>`).join('')}</select></div>`, [{ label: 'Annuler', value: null }, { label: 'Continuer', onClick: m => m.querySelector('#sc_k').value }]);
      if (scr == null) return;
    }
    const kDe = r => scr !== '_col' ? scr : Scrutins.deLibelle(r.scrutin); let inconnus = 0;
    const byKey = {}, byLoose = {};
    D.personnes.forEach(p => { if (p.dateNaissance) byKey[P.key(p)] = p; [P.keyLoose(p), p.nomNaissance ? norm(p.nomNaissance) + '|' + norm(p.prenom) : null].filter(Boolean).forEach(k => (byLoose[k] = byLoose[k] || []).push(p)); });
    let rec = 0, nouv = 0; const nonTrouves = [], vus = new Map();
    rows.forEach(r => {
      const o = { nom: String(r.nom || '').toUpperCase(), prenom: String(r.prenom || ''), dateNaissance: parseDate(r.dateNaissance) };
      if (!o.nom) return;
      if (type === 'votants' && r.aVote !== undefined && (String(r.aVote).trim() === '' || /^(non|n|0|false|faux|non vote|non emarge|non émargé)$/i.test(String(r.aVote).trim()))) return; // colonne « émargé » vide ou « non » : pas voté
      let p = o.dateNaissance && byKey[P.key(o)];
      if (!p) {
        let l = (byLoose[P.keyLoose(o)] || []).concat(r.nomNaissance ? (byLoose[norm(r.nomNaissance) + '|' + norm(o.prenom)] || []) : []);
        l = Array.from(new Set(l)).filter(x => !o.dateNaissance || !x.dateNaissance || x.dateNaissance === o.dateNaissance);
        if (l.length > 1 && r.etab) { const e = norm(r.etab), u0 = typeof Partic !== 'undefined' ? Partic.uaiDe(r.etab, String(r.cp || '')) : ''; const l2 = l.filter(x => P.uais(x).some(u => norm(u) === e || (u0 && (u === u0 || (typeof SEP !== 'undefined' && SEP.racine && SEP.racine(u) === SEP.racine(u0))))) || norm(P.etab(x)).includes(e) || e.includes(norm(P.etab(x)))); if (l2.length) l = l2; }
        if (l.length === 1) p = l[0];
      }
      if (!p) { nonTrouves.push(o); return; }
      rec++; if (!vus.has(p.id)) vus.set(p.id, { complet: !!p.vote.aVote });
      if (type === 'votants' && /enseignement priv/i.test(String(r.scrutin || ''))) p.vote.prive = true;
      if (type === 'votants' && (r.corps || r.statutElec || r.etab)) p.vote.elec = { corps: String(r.corps || ''), statut: String(r.statutElec || ''), etab: String(r.etab || ''), cp: String(r.cp || ''), vu: dl };
      if (type === 'electeurs') { p.vote.electeur = dl; }
      else { const k = kDe(r); if (k === null) { inconnus++; return; } const avant = Scrutins.etat(p).faits.length; Scrutins.marquer(p, k, parseDate(r.dateVote) || dl, 'liste du ' + fmtDate(dl)); if (Scrutins.etat(p).faits.length > avant) nouv++;
        const hm = /(\d{2})\/(\d{2})\/(\d{4})\D+(\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(r.dateVote || '')); if (hm) { const h = `${hm[3]}-${hm[2]}-${hm[1]}T${hm[4]}:${hm[5]}:${hm[6] || '00'}`, kk = k || '_'; p.vote.heures = p.vote.heures || {}; if (!p.vote.heures[kk] || h < p.vote.heures[kk]) p.vote.heures[kk] = h; } }
    });
    const pers = [...vus.keys()].map(P.get).filter(Boolean), complets = pers.filter(p => p.vote.aVote), nouvComplets = complets.filter(p => !vus.get(p.id).complet), partiels = pers.filter(p => !p.vote.aVote && !Scrutins.etat(p).aucun);
    pers.forEach(p => P.touch(p));
    D.emargements.push({ id: uid(), date: nowISO(), dateListe: dl, type, fichier: info.fichier, lignes: rows.length, reconnus: rec, nouveaux: nouv, personnes: pers.length, complets: complets.length, partiels: partiels.length, par: ME.id });
    log(type === 'electeurs' ? 'Liste électorale importée' : 'Liste des votants importée', `${info.fichier} : ${rec} reconnus, ${nouv} nouveaux votants`);
    save(); App.route();
    UI.modal('Croisement terminé', `${inconnus ? `<p class="alert w">${inconnus} ligne(s) avec un scrutin non reconnu n'ont pas été cochées (vérifie la liste des scrutins dans Paramètres).</p>` : ''}${type === 'votants' && pers.length ? `<p><b>${plural(pers.length, 'personne')}</b> de notre fichier figurent dans la liste (${rec} lignes).</p><ul><li><b>${complets.length}</b> ${complets.length > 1 ? 'ont' : 'a'} voté à tous ses scrutins académiques${nouvComplets.length ? ` (dont <b>${nouvComplets.length}</b> depuis le dernier import)` : ''}</li><li><b>${partiels.length}</b> ${partiels.length > 1 ? 'n\'ont' : 'n\'a'} voté qu'en partie : <a href="#/votants" onclick="Votants.f.vote='partiel';UI.close()">les voir</a> (modèle de SMS « il te reste un scrutin »)</li></ul>` : `<p><b>${rec}</b> personnes de la liste figurent dans notre fichier${type === 'votants' ? `, dont <b>${nouv}</b> nouveaux votes de scrutin depuis la dernière liste` : ''}.</p>`}<p class="small mut">${nonTrouves.length} lignes ne correspondent à personne de notre fichier (collègues non adhérents ni sympathisants : normal).</p>`, [{ label: 'OK' }]);
  },

  /* ---------- Analyse des votes de nos collègues (listes d'émargement nominatives) ---------- */
  statsVote(tous) {
    const avecInfo = tous.filter(p => Object.keys(p.vote.scrutins || {}).length); if (!avecInfo.length) return '';
    const st = p => p.vote.aVote ? 'tout' : Scrutins.etat(p).aucun ? 'rien' : 'partiel';
    const ligne = (lib, l) => { const t = l.length, a = l.filter(p => st(p) === 'tout').length, b = l.filter(p => st(p) === 'partiel').length; return t ? `<tr><td>${lib}</td><td class="num">${t}</td><td class="num">${a} <span class="small mut">(${Math.round(a / t * 100)} %)</span></td><td class="num">${b}</td><td>${UI.bars ? `<span style="display:inline-block;width:70px;height:8px;background:#eee;border-radius:4px"><span style="display:block;height:100%;width:${Math.round((a + b) / t * 100)}%;background:linear-gradient(90deg,#2e7d32 ${Math.round(a / Math.max(1, a + b) * 100)}%,#E86800 0)"></span></span>` : ''}</td></tr>` : ''; };
    const cats = [['Adhérents à jour', tous.filter(p => p.categorie === 'adherent' && P.cotis(p) === 'ajour')], ['Adhérents non à jour', tous.filter(p => p.categorie === 'adherent' && P.cotis(p) !== 'ajour')], ['Sympathisants', tous.filter(p => p.categorie === 'sympathisant')], ['Autres contacts', tous.filter(p => !['adherent', 'sympathisant'].includes(p.categorie))]];
    const ints = REF.intentions.map(i => [esc(i[1]), tous.filter(p => (p.vote.intention || '') === i[0])]);
    const joints = [['Joints pendant la campagne (appel, SMS, mail…)', tous.filter(p => p.vote.contacts.length)], ['Jamais joints', tous.filter(p => !p.vote.contacts.length)]];
    // vote dans les 2 jours qui suivent un de nos contacts
    const premier = p => Object.values(p.vote.heures || {}).sort()[0] || Object.values(p.vote.scrutins || {}).sort()[0] || '';
    const apres = tous.filter(p => { const v = premier(p).slice(0, 10); return v && p.vote.contacts.some(c => c.date && c.date <= v && v <= ajoutJoursISO(c.date, 2)); });
    const parJour = {}, parHeure = Array(24).fill(0);
    tous.forEach(p => { const v = premier(p); if (!v) return; parJour[v.slice(0, 10)] = (parJour[v.slice(0, 10)] || 0) + 1; if (v.length > 12) parHeure[+v.slice(11, 13)]++; });
    const nh = parHeure.reduce((a, b) => a + b, 0), maxH = Math.max(1, ...parHeure);
    const T = (titre, rows) => `<div class="tablewrap"><table><thead><tr><th>${titre}</th><th class="num">Personnes</th><th class="num">Ont tout voté</th><th class="num">En partie</th><th></th></tr></thead><tbody>${rows.map(([l, x]) => ligne(l, x)).join('')}</tbody></table></div>`;
    return `<div class="card"><h3 style="margin-top:0">Nos collègues et le vote <span class="small mut">(d'après les listes d'émargement)</span></h3>
      <div class="grid g2"><div>${T('Catégorie', cats)}${T('Contact pendant la campagne', joints)}<p class="small">🗓 <b>${apres.length}</b> collègue(s) ont voté dans les 2 jours qui ont suivi un de nos contacts (appel, SMS ou mail noté dans l'application).</p></div>
        <div>${T('Intention de vote notée', ints)}</div></div>
      <div class="grid g2"><div><h4>Premier vote, par jour</h4>${UI.bars(Object.keys(parJour).sort().map(d => [fmtDate(d), parJour[d]]))}</div>
        ${nh ? `<div><h4>Heure du premier vote</h4><div style="display:flex;align-items:flex-end;gap:2px;height:110px">${parHeure.map((n, h) => `<div title="${h}h : ${n}" style="flex:1;background:#601080;opacity:${n ? .35 + .65 * n / maxH : .08};height:${Math.max(2, n / maxH * 100)}%"></div>`).join('')}</div><div class="small mut" style="display:flex;justify-content:space-between"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div><p class="small mut">Utile pour choisir l'heure des prochains envois.</p></div>` : ''}</div></div>`;
  },

  /* ---------- Tableau de bord élections ---------- */
  bilan() {
    const vis = Votants.vis();
    const adhAJ = vis.filter(p => p.categorie === 'adherent' && P.cotis(p) === 'ajour');
    const symp = vis.filter(p => p.categorie === 'sympathisant');
    const tous = vis.filter(p => p.categorie !== 'adherent' || P.cotis(p) !== 'ancien');
    const pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '—';
    const voted = l => l.filter(p => p.vote.aVote).length;
    const parInt = REF.intentions.map(i => [i[1], tous.filter(p => (p.vote.intention || '') === i[0]).length, i[2]]);
    const mils = D.users.filter(u => u.actif !== false).map(u => { const l = tous.filter(p => p.militant === u.id); return [u.prenom + ' ' + u.nom, l.length, l.filter(p => p.vote.contacts.length).length, voted(l)]; }).filter(x => x[1]);
    const etabs = {}; tous.forEach(p => { const k = P.etab(p) || '?'; etabs[k] = etabs[k] || [0, 0, 0]; etabs[k][0]++; if (p.vote.aVote) etabs[k][1]++; if (['sur', 'probable'].includes(p.vote.intention)) etabs[k][2]++; });
    const jours = D.emargements.filter(e => e.type === 'votants').sort((a, b) => a.dateListe < b.dateListe ? -1 : 1);
    let cum = 0; const evol = jours.map(e => { cum += e.nouveaux; return [fmtDate(e.dateListe), cum]; });
    $('#main').innerHTML = `<div class="pagehead"><div><h1>Tableau de bord élections</h1><div class="mut small">${fmtDate(D.meta.elections.debut)} → ${fmtDate(D.meta.elections.fin)}</div></div><div class="actions"><button class="btn" onclick="Rapport.ouvrir()">📄 État des lieux (PDF)</button><button class="btn sec" onclick="window.print()">🖨 Imprimer</button></div></div>
      <div class="tiles"><div class="tile"><div class="n">${adhAJ.length}</div><div class="l">adhérents à jour</div></div><div class="tile g"><div class="n">${pct(voted(adhAJ), adhAJ.length)}</div><div class="l">des adhérents à jour ont voté (${voted(adhAJ)})</div></div>
      <div class="tile v"><div class="n">${symp.length}</div><div class="l">sympathisants</div></div><div class="tile g"><div class="n">${pct(voted(symp), symp.length)}</div><div class="l">des sympathisants ont voté (${voted(symp)})</div></div>
      <div class="tile o"><div class="n">${pct(tous.filter(p => p.vote.contacts.length).length, tous.length)}</div><div class="l">de nos contacts déjà joints</div></div></div>
      <div class="grid g2"><div class="card"><h3 style="margin-top:0">Intentions de vote (${tous.length} personnes)</h3>${UI.bars(parInt, tous.length)}</div>
      <div class="card"><h3 style="margin-top:0">Votes de nos contacts, jour après jour</h3>${evol.length ? UI.bars(evol) : '<p class="mut">Aucune liste de votants importée.</p>'}</div></div>
      ${Votants.statsVote(tous)}
      <div class="card"><h3 style="margin-top:0">Par militant</h3><div class="tablewrap"><table><thead><tr><th>Militant</th><th class="num">Contacts</th><th class="num">Joints</th><th class="num">Ont voté</th><th>Avancement des appels</th></tr></thead><tbody>${mils.map(m => `<tr><td>${esc(m[0])}</td><td class="num">${m[1]}</td><td class="num">${m[2]}</td><td class="num">${m[3]}</td><td style="min-width:140px"><div class="bar"><span style="width:${m[1] ? m[2] / m[1] * 100 : 0}%"></span></div></td></tr>`).join('') || '<tr><td colspan="5" class="mut">Aucune répartition</td></tr>'}</tbody></table></div></div>
      <div class="card"><h3 style="margin-top:0">Par établissement</h3><div class="tablewrap" style="max-height:60vh"><table><thead><tr><th>Établissement</th><th class="num">Contacts</th><th class="num">FO sûr/probable</th><th class="num">Ont voté</th><th class="num">Participation</th></tr></thead><tbody>${Object.entries(etabs).sort((a, b) => b[1][0] - a[1][0]).map(([e, v]) => `<tr><td>${esc(e)}</td><td class="num">${v[0]}</td><td class="num">${v[2]}</td><td class="num">${v[1]}</td><td class="num">${pct(v[1], v[0])}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
};
App.routes.votants = () => Votants.page();
App.routes.repartition = () => Votants.repartition();
App.routes.emargement = () => Votants.emargement();
App.routes.bilan = () => Votants.bilan();
