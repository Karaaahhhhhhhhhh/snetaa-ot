/* =========================================================
   Suivi des adhésions (futur adhérent, adhésion en cours, relance à 15 jours),
   interventions suivies en plusieurs étapes (pièces jointes : captures, mails, fichiers)
   et dictée vocale dans les zones de texte.
   ========================================================= */
'use strict';
function ajoutJoursISO(iso, n) { const d = new Date((iso || todayISO()) + 'T12:00'); d.setDate(d.getDate() + n); return dateObjToISO(d); }

/* ---------- Suivi d'adhésion ---------- */
const SuiviAdh = {
  DELAI: 14,
  ETATS: [['futur', 'Futur adhérent (a dit oui, n\'a pas encore adhéré)'], ['encours', 'Adhésion en cours (bulletin envoyé, paiement attendu)']],
  court(e) { return e === 'encours' ? 'Adhésion en cours' : 'Futur adhérent'; },
  /* cotisation enregistrée pour la période en cours (quelle que soit la catégorie de la fiche) */
  paye(p) { const t = todayISO(); return (p.cotisations || []).some(c => c.periode && P.periodeDebut(c.periode) <= t && t <= P.periodeFin(c.periode)); },
  de(p) { const s = p && p.suiviAdhesion; return s && s.etat ? s : null; },
  echeance(s) { return ajoutJoursISO(s.derniere || s.depuis, SuiviAdh.DELAI); },
  /* à relancer : 14 jours sans changement (pas de cotisation, pas de relance notée, pas de changement d'étape) */
  aRelancer(p) { const s = SuiviAdh.de(p); return !!s && !SuiviAdh.paye(p) && todayISO() >= SuiviAdh.echeance(s); },
  liste() { return P.visibles().filter(p => SuiviAdh.de(p)); },
  dus() { return SuiviAdh.liste().filter(SuiviAdh.aRelancer); },
  tag(p) {
    const s = SuiviAdh.de(p); if (!s) return '';
    if (SuiviAdh.paye(p)) return '<span class="tag ok">Adhésion reçue</span>';
    return SuiviAdh.aRelancer(p) ? `<span class="tag ko">⏳ ${esc(SuiviAdh.court(s.etat))} : à relancer</span>` : `<span class="tag w">⏳ ${esc(SuiviAdh.court(s.etat))}</span>`;
  },
  /* une cotisation enregistrée clôt le suivi */
  verifier(p) {
    const s = SuiviAdh.de(p); if (!s || !SuiviAdh.paye(p)) return;
    p.suiviAdhesion = null; if (['sympathisant', 'contact'].includes(p.categorie)) p.categorie = 'adherent';
    log('Adhésion réalisée', P.full(p) + ' (suivi ' + SuiviAdh.court(s.etat).toLowerCase() + ' clôturé)');
  },
  carte(p) {
    const s = SuiviAdh.de(p), mod = can('adh.modifier');
    if (!s) return SuiviAdh.paye(p) ? '' : `<div class="card"><h3 style="margin-top:0">Suivi d'adhésion</h3><p class="mut" style="margin:.2rem 0">Aucun suivi en cours.</p>${mod ? `<button class="btn sec sm" onclick="SuiviAdh.ouvrir('${p.id}')">⏳ Marquer comme futur adhérent / adhésion en cours</button>` : ''}</div>`;
    const ech = SuiviAdh.echeance(s), du = SuiviAdh.aRelancer(p);
    return `<div class="card" style="border-left:4px solid ${du ? 'var(--carmin,#C80030)' : 'var(--orange,#E86800)'}"><h3 style="margin-top:0">Suivi d'adhésion ${SuiviAdh.tag(p)}</h3><div class="kv">
      <div>Étape</div><div><b>${esc(SuiviAdh.court(s.etat))}</b> depuis le ${fmtDate(s.depuis)}</div>
      <div>Relances</div><div>${(s.relances || []).length ? (s.relances || []).map(r => fmtDate(r.date) + (r.canal ? ' (' + esc(r.canal) + ')' : '')).join(', ') : 'aucune'}</div>
      <div>Prochaine relance</div><div>${du ? `<b style="color:var(--carmin,#C80030)">à faire maintenant</b> (prévue le ${fmtDate(ech)})` : 'le ' + fmtDate(ech)}</div>
      ${s.note ? `<div>Note</div><div>${esc(s.note)}</div>` : ''}</div>
      ${mod ? `<p class="noprint" style="margin-bottom:0;display:flex;flex-wrap:wrap;gap:.4rem"><button class="btn ${du ? '' : 'sec'} sm" onclick="SuiviAdh.relancer('${p.id}')">📣 Relancer</button><button class="btn sec sm" onclick="SuiviAdh.ouvrir('${p.id}')">Modifier</button><button class="btn ghost sm" onclick="SuiviAdh.arreter('${p.id}')">Arrêter le suivi</button></p>` : ''}</div>`;
  },
  ouvrir(pid) {
    const p = P.get(pid), s = SuiviAdh.de(p) || { etat: 'futur', depuis: todayISO(), note: '' };
    UI.modal('Suivi d\'adhésion — ' + P.full(p), `<div class="frow"><div class="f"><label>Étape</label><select id="sa_e">${UI.opts(SuiviAdh.ETATS, s.etat)}</select></div><div class="f"><label>Depuis le</label><input type="date" id="sa_d" value="${esc(s.depuis)}"></div></div>
      <div class="f"><label>Note (ex. bulletin papier remis, paiement en 3 fois prévu…)</label><textarea id="sa_n" style="min-height:80px">${esc(s.note || '')}</textarea></div>
      <p class="small mut">Sans cotisation enregistrée ni relance notée pendant ${SuiviAdh.DELAI} jours, le collègue apparaît dans « Adhésions en attente » et sur l'accueil pour être relancé. L'enregistrement de sa cotisation clôt le suivi.</p>`,
      [{ label: 'Annuler' }, { label: 'Enregistrer', onClick: m => {
        const e = m.querySelector('#sa_e').value, d = m.querySelector('#sa_d').value || todayISO(), chg = !SuiviAdh.de(p) || SuiviAdh.de(p).etat !== e;
        p.suiviAdhesion = Object.assign({ relances: [] }, SuiviAdh.de(p) || {}, { etat: e, depuis: chg ? d : (d || s.depuis), note: m.querySelector('#sa_n').value.trim(), par: ME.id });
        if (chg || !p.suiviAdhesion.derniere) p.suiviAdhesion.derniere = d; // changement d'étape : le délai repart
        P.touch(p); log('Suivi d\'adhésion', P.full(p) + ' : ' + SuiviAdh.court(e)); App.route();
      } }]);
  },
  arreter(pid) {
    const p = P.get(pid);
    UI.confirm('Arrêter le suivi d\'adhésion de ' + esc(P.full(p)) + ' ?', 'Arrêter').then(ok => { if (!ok) return; p.suiviAdhesion = null; P.touch(p); log('Suivi d\'adhésion arrêté', P.full(p)); App.route(); });
  },
  relancer(pid) {
    const p = P.get(pid), tel = p.telPortable || p.telFixe;
    const b = (l, fn, cls) => `<button class="btn ${cls || 'sec'}" style="width:100%;justify-content:flex-start;margin:.2rem 0" onclick="${fn}">${l}</button>`;
    UI.modal('Relancer ' + P.full(p), `<p class="small mut">Choisis comment relancer, puis note la relance : le délai de ${SuiviAdh.DELAI} jours repart à zéro.</p>
      ${p.email && can('com.envoyer') ? b('✉ Préparer le mail de relance', `UI.close();Comm.envoyerSelection(['${pid}'],'mail','relance-adh-encours')`) : ''}
      ${tel && can('com.envoyer') ? b('💬 Préparer le SMS de relance', `UI.close();Comm.envoyerSelection(['${pid}'],'sms','sms-relance-adh')`) : ''}
      ${tel ? `<a class="btn sec" style="width:100%;justify-content:flex-start;margin:.2rem 0" href="tel:${esc(phoneIntl(tel))}">☎ Appeler ${esc(tel)}</a>` : ''}
      <hr><div class="frow"><div class="f"><label>Relance faite le</label><input type="date" id="sr_d" value="${todayISO()}"></div><div class="f"><label>Par</label><select id="sr_c">${UI.opts(['mail', 'SMS', 'téléphone', 'de vive voix', 'autre'], 'mail')}</select></div></div>`,
      [{ label: 'Fermer' }, { label: '✓ Noter la relance', onClick: m => SuiviAdh.noter(pid, m.querySelector('#sr_d').value, m.querySelector('#sr_c').value) }]);
  },
  noter(pid, date, canal) {
    const p = P.get(pid), s = SuiviAdh.de(p); if (!s) return;
    date = date || todayISO(); s.relances = s.relances || []; s.relances.push({ date, canal: canal || '', par: ME.id }); s.derniere = date;
    P.touch(p); log('Relance d\'adhésion', P.full(p) + ' (' + (canal || '') + ')'); UI.toast('Relance notée : prochaine le ' + fmtDate(SuiviAdh.echeance(s)), 'g'); App.route();
  },
  alerteAccueil() {
    if (!can('adh.voir')) return '';
    const d = SuiviAdh.dus(); if (!d.length) return '';
    return `<div class="alert w"><b>⏳ ${plural(d.length, 'adhésion')} en attente à relancer</b> (plus de ${SuiviAdh.DELAI} jours sans nouvelle) : ${d.slice(0, 6).map(p => `<a href="#/fiche/${p.id}" onclick="Adh.tab='cotis'">${esc(P.full(p))}</a>`).join(', ')}${d.length > 6 ? '…' : ''} — <a href="#/adhesions-attente">voir la liste</a></div>`;
  },
  page() {
    const l = SuiviAdh.liste().sort((a, b) => SuiviAdh.echeance(SuiviAdh.de(a)) < SuiviAdh.echeance(SuiviAdh.de(b)) ? -1 : 1);
    $('#main').innerHTML = `<div class="pagehead"><div><h1>Adhésions en attente</h1><div class="mut">Futurs adhérents et adhésions en cours. Relance conseillée tous les ${SuiviAdh.DELAI} jours tant que la cotisation n'est pas enregistrée.</div></div></div>
      <div class="card"><div class="tablewrap"><table><thead><tr><th>Collègue</th><th>Étape</th><th>Depuis</th><th>Relances</th><th>Prochaine relance</th><th>Établissement</th><th></th></tr></thead><tbody>
      ${l.map(p => { const s = SuiviAdh.de(p), du = SuiviAdh.aRelancer(p); return `<tr><td><a href="#/fiche/${p.id}" onclick="Adh.tab='cotis'"><b>${esc(P.full(p))}</b></a></td><td>${SuiviAdh.tag(p)}</td><td>${fmtDate(s.depuis)}</td><td>${(s.relances || []).length}</td><td>${du ? '<b style="color:var(--carmin,#C80030)">maintenant</b>' : fmtDate(SuiviAdh.echeance(s))}</td><td class="small">${esc(P.etab(p))}</td><td>${can('adh.modifier') ? `<button class="btn sm ${du ? '' : 'sec'}" onclick="SuiviAdh.relancer('${p.id}')">📣 Relancer</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="7" class="mut">Aucune adhésion en attente. Pour en suivre une : fiche du collègue → onglet « Adhésion & cotisations ».</td></tr>'}
      </tbody></table></div></div>`;
  }
};
App.routes['adhesions-attente'] = () => SuiviAdh.page();

/* ---------- Pièces jointes (captures, copies de mails, fichiers) ---------- */
const Pieces = {
  cur: [],
  MAX: 3 * 1024 * 1024,
  zone() {
    return `<div class="f"><label>Pièces jointes</label><div id="pz" class="piecezone" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="event.preventDefault();this.classList.remove('over');Pieces.fichiers(event.dataTransfer.files)">
      <div style="display:flex;flex-wrap:wrap;gap:.35rem"><button type="button" class="btn sec sm" onclick="Pieces.choisir('image/*')">🖼 Images / captures d'écran</button><button type="button" class="btn sec sm" onclick="Pieces.choisir('.eml,message/rfc822')">✉ Mail enregistré (.eml)</button><button type="button" class="btn sec sm" onclick="Pieces.collerMail()">📋 Coller la copie d'un mail</button><button type="button" class="btn sec sm" onclick="Pieces.choisir('.pdf,.txt,.doc,.docx,.odt,image/*')">📎 Autre fichier</button></div>
      <div class="small mut" style="margin-top:.3rem">Astuce : fais une capture (Windows + Maj + S) puis <b>Ctrl + V</b> ici pour la coller. Tu peux aussi glisser-déposer des fichiers.</div>
      <div id="pz_l">${Pieces.liste()}</div></div></div>`;
  },
  liste() { return Pieces.cur.map((x, i) => `<span class="piece">${x.type === 'image' ? `<img src="${fichierSur(x.data)}" alt="">` : x.type === 'mail' ? '✉' : '📎'} ${esc(x.nom)} <button type="button" class="btn ghost sm" onclick="Pieces.cur.splice(${i},1);Pieces.maj()" title="Retirer">✕</button></span>`).join(''); },
  maj() { const e = $('#pz_l'); if (e) e.innerHTML = Pieces.liste(); },
  armer(m, init) {
    Pieces.cur = (init || []).map(x => Object.assign({}, x)); Pieces.maj();
    m.onpaste = e => { // un seul gestionnaire, actif seulement quand la zone de pièces jointes est affichée
      if (!$('#pz')) return;
      const it = Array.from((e.clipboardData || {}).items || []).filter(x => x.kind === 'file');
      if (!it.length) return; e.preventDefault(); Pieces.fichiers(it.map(x => x.getAsFile()).filter(Boolean));
    };
  },
  async choisir(accept) { const l = await pickFile(accept, true); if (l && l.length) Pieces.fichiers(l); },
  async fichiers(list) {
    for (const f of Array.from(list || [])) {
      try {
        if (/\.eml$/i.test(f.name) || f.type === 'message/rfc822') { const e = Adh.parseEML(decodeText(await readFile(f))); Pieces.cur.push({ id: uid(), type: 'mail', nom: 'Mail : ' + (e.subject || f.name), de: e.from, a: e.to, objet: e.subject, date: e.date || '', texte: e.text }); continue; }
        if (/^image\//.test(f.type)) { const d = await Pieces.image(f); if (d) { Pieces.cur.push({ id: uid(), type: 'image', nom: f.name && f.name !== 'image.png' ? f.name : 'Capture du ' + new Date().toLocaleString('fr-FR'), data: d }); continue; } }
        if (f.size > Pieces.MAX) { UI.toast(f.name + ' : trop lourd (3 Mo maximum)', 'r'); continue; }
        Pieces.cur.push({ id: uid(), type: /^image\//.test(f.type) ? 'image' : 'fichier', nom: f.name, data: await readFile(f, 'dataurl') });
      } catch (x) { UI.toast('Impossible de lire ' + f.name, 'r'); }
    }
    Pieces.maj();
  },
  /* images réduites (1600 px, JPEG) pour ne pas alourdir la base et les sauvegardes */
  image(f) {
    return new Promise(res => {
      const u = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.82)); };
      im.onerror = () => { URL.revokeObjectURL(u); res(null); };
      im.src = u;
    });
  },
  collerMail() {
    const z = $('#pz'); if (!z || $('#pz_m')) return;
    z.insertAdjacentHTML('beforeend', `<div id="pz_m" style="margin-top:.5rem"><div class="frow"><div class="f"><label>De</label><input id="pz_de"></div><div class="f"><label>Objet</label><input id="pz_o"></div><div class="f"><label>Date</label><input id="pz_d" type="date" value="${todayISO()}"></div></div><textarea id="pz_t" style="min-height:120px" placeholder="Colle ici le texte du mail (Ctrl + V)"></textarea><button type="button" class="btn sm" style="margin-top:.3rem" onclick="Pieces.ajoutMail()">Ajouter ce mail</button></div>`);
    $('#pz_t').focus();
  },
  ajoutMail() {
    const t = $('#pz_t').value.trim(); if (!t) return UI.toast('Colle d\'abord le texte du mail', 'r');
    const o = $('#pz_o').value.trim(), de = $('#pz_de').value.trim();
    Pieces.cur.push({ id: uid(), type: 'mail', nom: 'Mail : ' + (o || t.split('\n')[0].slice(0, 60)), de, objet: o, date: $('#pz_d').value, texte: t });
    $('#pz_m').remove(); Pieces.maj();
  },
  /* affichage en lecture */
  html(l) {
    if (!l || !l.length) return '';
    const im = l.filter(x => x.type === 'image'), au = l.filter(x => x.type !== 'image');
    return `<div class="pieces">${im.map(x => `<img class="thumb" src="${fichierSur(x.data)}" alt="${esc(x.nom)}" title="${esc(x.nom)} (cliquer pour agrandir)" onclick="Pieces.voir(this.src)">`).join('')}</div>
      ${au.map(x => x.type === 'mail' ? `<details class="mailpj"><summary>✉ ${esc(x.objet || x.nom)}${x.de ? ' <span class="small mut">— ' + esc(x.de) + '</span>' : ''}${x.date ? ' <span class="small mut">' + esc(/^\d{4}-\d{2}-\d{2}$/.test(x.date) ? fmtDate(x.date) : fmtDT(x.date)) + '</span>' : ''}</summary>${x.a ? '<div class="small mut">À : ' + esc(x.a) + '</div>' : ''}<div class="msg">${esc(x.texte || '')}</div></details>` : `<div><a class="small" href="${fichierSur(x.data)}" download="${esc(x.nom)}" target="_blank" rel="noopener">📎 ${esc(x.nom)}</a></div>`).join('')}`;
  },
  voir(src) {
    const o = document.createElement('div'); o.className = 'imgzoom'; o.onclick = () => o.remove();
    o.innerHTML = `<img src="${fichierSur(src)}" alt=""><div class="small" style="color:#fff;margin-top:.4rem">Cliquer pour fermer</div>`; document.body.appendChild(o);
  }
};

/* ---------- Interventions en plusieurs étapes ---------- */
const Interv = {
  QUOI: ['Demande du collègue', 'Réponse apportée', 'Demande de précisions', 'Relance', 'Appel téléphonique', 'Mail envoyé', 'Mail reçu', 'Message vocal reçu', 'Rendez-vous / audience', 'Démarche auprès de l\'administration', 'Réponse de l\'administration', 'Note interne', 'Clôture'],
  filtre: 'tout',
  ouverte(i) { return i.statut === 'en cours'; },
  etapes(i) { const l = (i.etapes || []).slice(); if (i.detail) l.unshift({ id: '_', date: i.date, quoi: 'Détail', texte: i.detail, ancien: true }); return l.sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1); },
  derniere(i) { const l = Interv.etapes(i); return l.length ? l[l.length - 1].date : i.date; },
  ouvertes() { return P.visibles().flatMap(p => (p.interventions || []).filter(Interv.ouverte).map(i => ({ p, i }))); },
  /* ---------- fusion d'interventions ---------- */
  alias(id) { const m = (D.meta && D.meta.intervFusionnees) || {}; let k = id, n = 0; while (m[k] && n++ < 20) k = m[k]; return k; },
  versEtapes(i) { i.etapes = i.etapes || []; if (i.detail) { i.etapes.unshift({ id: 'det-' + i.id, date: i.date, quoi: 'Détail', texte: i.detail }); delete i.detail; } return i.etapes; },
  absorber(cible, src) {
    const et = Interv.versEtapes(cible), ids = new Set(et.map(e => e.id));
    Interv.versEtapes(src).forEach(e => { if (!ids.has(e.id)) { et.push(Object.assign({}, e, { origine: e.origine || src.objet || src.type || '' })); ids.add(e.id); } });
    et.sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1);
    if (src.date && (!cible.date || src.date < cible.date)) cible.date = src.date;
    if (Interv.ouverte(src) && !Interv.ouverte(cible)) { cible.statut = 'en cours'; cible.dateCloture = ''; }
    cible.fusionnees = Array.from(new Set([...(cible.fusionnees || []), src.id, ...(src.fusionnees || [])]));
  },
  /* applique les fusions mémorisées (après une reprise de sauvegarde ou un retour de militant) */
  nettoyer(p) {
    const m = (D.meta && D.meta.intervFusionnees) || {}; if (!p.interventions || !Object.keys(m).length) return;
    p.interventions.filter(i => m[i.id]).forEach(src => { const c = p.interventions.find(x => x.id === Interv.alias(src.id)); if (c && c !== src) { Interv.absorber(c, src); p.interventions = p.interventions.filter(x => x !== src); } });
  },
  fusionner(pid) {
    const p = P.get(pid), l = (p.interventions || []).slice().sort((a, b) => (Interv.ouverte(b) - Interv.ouverte(a)) || (Interv.derniere(a) < Interv.derniere(b) ? 1 : -1));
    if (l.length < 2) return UI.toast('Il faut au moins deux interventions', 'r');
    UI.modal('Fusionner des interventions — ' + P.full(p), `<p class="small">Coche les interventions à réunir et choisis celle qui <b>reste</b> (son objet et son type sont gardés). Toutes les étapes et pièces jointes sont regroupées dans l'ordre des dates ; si l'une est en cours, le dossier fusionné reste en cours.</p>
      <div class="tablewrap"><table data-notx="1"><thead><tr><th>Fusionner</th><th>Garder</th><th>Intervention</th><th>Étapes</th><th>Dernière date</th></tr></thead><tbody>${l.map((i, n) => `<tr><td><input type="checkbox" class="fz_c" value="${i.id}" checked></td><td><input type="radio" name="fz_r" value="${i.id}" ${n === 0 ? 'checked' : ''}></td><td><span class="tag ${Interv.ouverte(i) ? 'w' : 'ok'}">${Interv.ouverte(i) ? 'En cours' : 'Clôturée'}</span> <b>${esc(i.objet || i.type || 'Intervention')}</b><div class="small mut">${esc(i.type || '')} · ouverte le ${fmtDate(i.date)}</div></td><td class="num">${Interv.etapes(i).length}</td><td class="small">${fmtDate(Interv.derniere(i))}</td></tr>`).join('')}</tbody></table></div>`,
      [{ label: 'Annuler' }, { label: 'Fusionner', onClick: m => {
        const ids = [...m.querySelectorAll('.fz_c:checked')].map(c => c.value), k = (m.querySelector('input[name=fz_r]:checked') || {}).value;
        if (ids.length < 2) { UI.toast('Coche au moins deux interventions', 'r'); return false; }
        if (!ids.includes(k)) { UI.toast('L\'intervention gardée doit faire partie des cochées', 'r'); return false; }
        const c = p.interventions.find(x => x.id === k); D.meta.intervFusionnees = D.meta.intervFusionnees || {};
        ids.filter(x => x !== k).forEach(id => { const src = p.interventions.find(x => x.id === id); Interv.absorber(c, src); D.meta.intervFusionnees[id] = k; p.interventions = p.interventions.filter(x => x !== src); });
        Interv.versEtapes(c).push({ id: uid(), date: todayISO(), quoi: 'Note interne', texte: 'Fusion de ' + plural(ids.length - 1, 'intervention') + ' dans ce dossier.', auteur: ME.id });
        P.touch(p, ['interventions']); log('Interventions fusionnées', P.full(p) + ' : ' + ids.length + ' → « ' + (c.objet || c.type) + ' »'); Interv._ouvrir = k; save(); Adh.fiche(pid);
      } }], { wide: true });
  },
  datalist() { return `<datalist id="iv_q">${Interv.QUOI.map(q => `<option value="${esc(q)}">`).join('')}</datalist>`; },
  /* onglet Historique : interventions puis messages archivés */
  bloc(p) {
    const l = (p.interventions || []).slice(), nO = l.filter(Interv.ouverte).length, mod = can('adh.modifier');
    const vis = l.filter(i => Interv.filtre === 'tout' || (Interv.filtre === 'ouv') === Interv.ouverte(i))
      .sort((a, b) => (Interv.ouverte(b) - Interv.ouverte(a)) || (Interv.derniere(a) < Interv.derniere(b) ? 1 : -1));
    const fb = (k, t) => `<button class="btn sm ${Interv.filtre === k ? '' : 'sec'}" onclick="Interv.filtre='${k}';Adh.fiche('${p.id}')">${t}</button>`;
    return `<div class="card"><div style="display:flex;flex-wrap:wrap;gap:.4rem;align-items:center"><h3 style="margin:0;flex:1">Interventions</h3>${fb('ouv', 'En cours (' + nO + ')')}${fb('clo', 'Clôturées (' + (l.length - nO) + ')')}${fb('tout', 'Toutes (' + l.length + ')')}${mod ? `<button class="btn sm" onclick="Interv.nouvelle('${p.id}')">+ Nouvelle intervention</button>${l.length > 1 ? `<button class="btn sm sec" onclick="Interv.fusionner('${p.id}')" title="Réunir plusieurs interventions en un seul dossier">⧉ Fusionner</button>` : ''}<button class="btn sm sec" title="Importer un dossier de conseil préparé avec Claude" onclick="DossImp.ouvrir('${p.id}')">⇪ Importer un dossier</button>` : ''}</div>
      ${vis.map(i => Interv.carte(p, i)).join('') || '<p class="mut">Aucune intervention' + (l.length ? ' dans ce filtre' : '') + '.</p>'}${Interv.participations(p)}</div>${typeof PDoss !== 'undefined' ? PDoss.bloc(p) : ''}`;
  },
  /* étapes d'autres dossiers auxquelles cette personne a pris part (vocal envoyé, accompagnement…) */
  participations(p) {
    const r = [];
    (D.personnes || []).forEach(q => (q.interventions || []).forEach(i => Interv.etapes(i).forEach(e => (e.participants || []).forEach(x => { if (x.pid === p.id && q.id !== p.id) r.push({ q, i, e, x }); }))));
    if (!r.length) return '';
    r.sort((a, b) => (a.e.date || '') < (b.e.date || '') ? 1 : -1);
    return `<details style="margin-top:.6rem"><summary><b>A pris part à ${plural(r.length, 'étape')} dans d'autres dossiers</b></summary><table class="mini" style="margin-top:.4rem"><tbody>${r.map(({ q, i, e, x }) => `<tr><td class="nw">${fmtDate(e.date)}</td><td><a href="#/fiche/${q.id}">${esc(P.full(q))}</a> · ${esc(i.objet || i.type || 'Intervention')}</td><td>${esc(e.quoi || '')}</td><td class="mut">${esc(x.role || '')}</td></tr>`).join('')}</tbody></table></details>`;
  },
  carte(p, i) {
    const ouv = Interv.ouverte(i), et = Interv.etapes(i), mod = can('adh.modifier'), canal = (REF.canaux.find(c => c[0] === i.canal) || ['', i.canal || ''])[1];
    return `<details class="interv ${ouv ? 'ouv' : ''}" ${ouv || Interv._ouvrir === i.id ? 'open' : ''}><summary><span class="tag ${ouv ? 'w' : 'ok'}">${ouv ? 'En cours' : 'Clôturée'}</span> <b>${esc(i.objet || i.type || 'Intervention')}</b> <span class="small mut">${esc([i.objet ? i.type : '', canal, 'contact le ' + fmtDate(i.date), plural(et.length, 'étape'), et.length ? 'dernière le ' + fmtDate(Interv.derniere(i)) : '', !ouv && i.dateCloture ? 'clôturée le ' + fmtDate(i.dateCloture) : ''].filter(Boolean).join(' · '))}</span></summary>
      <div class="timeline" style="margin-top:.6rem">${et.map(e => `<div class="it"><b>${fmtDate(e.date)} — ${esc(e.quoi || 'Étape')}</b>${e.origine ? ' <span class="tag" title="Étape venue d\'une intervention fusionnée">' + esc(e.origine) + '</span>' : ''}${e.auteur ? ' <span class="small mut">par ' + esc(userName(e.auteur)) + '</span>' : ''} ${mod && !e.ancien ? `<button class="btn sm ghost noprint" onclick="Interv.etape('${p.id}','${i.id}','${e.id}')">Modifier</button>` : ''}${typeof Part !== 'undefined' ? Part.html(e.participants) : ''}${e.texte ? `<div class="msg">${esc(e.texte)}</div>` : ''}${Pieces.html(e.pieces)}</div>`).join('') || '<p class="mut small">Aucune étape notée.</p>'}</div>
      ${typeof PDoss !== 'undefined' ? PDoss.dansInterv(p, i) : ''}
      ${mod ? `<p class="noprint" style="display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:.2rem"><button class="btn sm" onclick="Interv.etape('${p.id}','${i.id}')">+ Ajouter une étape (réponse, relance…)</button>${typeof PDoss !== 'undefined' ? `<button class="btn sm sec" onclick="PDoss.editer('${p.id}','','${i.id}')">📁 Ajouter une pièce justificative</button>` : ''}${ouv ? `<button class="btn sm sec" onclick="Interv.statut('${p.id}','${i.id}',false)">✓ Clôturer</button>` : `<button class="btn sm sec" onclick="Interv.statut('${p.id}','${i.id}',true)">↺ Rouvrir</button>`}<button class="btn sm ghost" onclick="Interv.modifier('${p.id}','${i.id}')">Modifier l'en-tête</button><button class="btn sm ghost" onclick="Adh.supprItem('${p.id}','interventions','${i.id}')">Supprimer</button></p>` : ''}
      <div class="small mut">Ouverte par ${esc(userName(i.auteur) || '—')}</div></details>`;
  },
  entete(i) {
    return `<div class="frow"><div class="f"><label>Date du contact</label><input type="date" id="i_d" value="${esc(i.date || todayISO())}"></div><div class="f"><label>Type</label><select id="i_t">${UI.opts(REF.typesIntervention, i.type)}</select></div><div class="f"><label>Canal</label><select id="i_c">${UI.opts(REF.canaux, i.canal)}</select></div><div class="f"><label>Suivi</label><select id="i_s">${UI.opts([['en cours', 'En cours'], ['clôturée', 'Clôturée']], Interv.ouverte(i) ? 'en cours' : 'clôturée')}</select></div></div>
      <div class="f"><label>Objet</label><input id="i_o" class="dictable" value="${esc(i.objet || '')}" placeholder="ex. Refus de temps partiel, question sur la mutation…"></div>`;
  },
  lireEntete(m, i) {
    const s = m.querySelector('#i_s').value;
    Object.assign(i, { date: m.querySelector('#i_d').value || todayISO(), type: m.querySelector('#i_t').value, canal: m.querySelector('#i_c').value, objet: m.querySelector('#i_o').value.trim() });
    if (s !== (Interv.ouverte(i) ? 'en cours' : 'clôturée')) i.dateCloture = s === 'clôturée' ? todayISO() : '';
    i.statut = s;
  },
  nouvelle(pid) {
    const p = P.get(pid), i = { date: todayISO(), canal: 'tel', statut: 'en cours', type: REF.typesIntervention[0] }; Pieces.cur = [];
    UI.modal('Nouvelle intervention — ' + P.full(p), Interv.entete(i) + `<div class="f"><label>Ce que le collègue demande / premier échange</label><textarea id="i_x" style="min-height:140px"></textarea></div>` + Pieces.zone(),
      [{ label: 'Annuler' }, { label: 'Enregistrer', onClick: m => {
        Interv.lireEntete(m, i); const t = m.querySelector('#i_x').value.trim();
        if (!i.objet && !t && !Pieces.cur.length) { UI.toast('Indique au moins l\'objet ou la demande', 'r'); return false; }
        Object.assign(i, { id: uid(), auteur: ME.id, etapes: (t || Pieces.cur.length) ? [{ id: uid(), date: i.date, quoi: 'Demande du collègue', texte: t, pieces: Pieces.cur, auteur: ME.id }] : [] });
        p.interventions.push(i); Pieces.cur = []; P.touch(p); log('Intervention', P.full(p) + ' — ' + i.type); Interv._ouvrir = i.id; Adh.tab = 'hist'; App.route();
      } }], { wide: true });
    Pieces.armer($('#modal'));
  },
  modifier(pid, iid) {
    const p = P.get(pid), i = p.interventions.find(x => x.id === iid);
    UI.modal('Modifier l\'intervention', Interv.entete(i) + (i.detail ? `<div class="f"><label>Détail (ancienne saisie)</label><textarea id="i_x" style="min-height:120px">${esc(i.detail)}</textarea></div>` : ''),
      [{ label: 'Annuler' }, { label: 'Enregistrer', onClick: m => { Interv.lireEntete(m, i); if (m.querySelector('#i_x')) i.detail = m.querySelector('#i_x').value; P.touch(p); Interv._ouvrir = i.id; App.route(); } }], { wide: true });
  },
  /* « Quoi ? » : liste déroulante complète (plus de champ pré-rempli à effacer) + « Autre… » libre */
  choixQuoi(v) {
    const std = Interv.QUOI.includes(v), autre = v && !std;
    return `<select id="e_qs" onchange="const a=this.value==='__autre';document.getElementById('e_q').style.display=a?'':'none';if(a)document.getElementById('e_q').focus()">
      ${Interv.QUOI.map(q => `<option${q === v ? ' selected' : ''}>${esc(q)}</option>`).join('')}<option value="__autre"${autre ? ' selected' : ''}>Autre (préciser)…</option></select>
      <input id="e_q" placeholder="Préciser l'étape" value="${autre ? esc(v) : ''}" style="margin-top:.3rem;${autre ? '' : 'display:none'}">`;
  },
  lireQuoi(m) { const s = m.querySelector('#e_qs'); return s.value === '__autre' ? m.querySelector('#e_q').value.trim() : s.value; },
  etape(pid, iid, eid) {
    const p = P.get(pid), i = p.interventions.find(x => x.id === iid); i.etapes = i.etapes || [];
    const e = eid ? i.etapes.find(x => x.id === eid) : { date: todayISO(), quoi: Interv.ouverte(i) ? 'Réponse apportée' : 'Note interne', texte: '' };
    Pieces.cur = (e.pieces || []).map(x => Object.assign({}, x));
    UI.modal((eid ? 'Modifier l\'étape' : 'Nouvelle étape') + ' — ' + (i.objet || i.type), `<div class="frow"><div class="f"><label>Date</label><input type="date" id="e_d" value="${esc(e.date)}"></div><div class="f" style="flex:2"><label>Quoi ?</label>${Interv.choixQuoi(e.quoi)}</div></div>
      <div class="f"><label>Texte</label><textarea id="e_x" style="min-height:140px">${esc(e.texte || '')}</textarea></div>${typeof Transcr !== 'undefined' ? Transcr.zone() : ''}${typeof Part !== 'undefined' ? Part.zone() : ''}${Pieces.zone()}
      ${Interv.ouverte(i) ? '<label class="chk"><input type="checkbox" id="e_c"> Clôturer l\'intervention après cette étape</label>' : ''}`,
      [...(eid ? [{ label: 'Supprimer l\'étape', cls: 'red', onClick: () => { i.etapes = i.etapes.filter(x => x.id !== eid); P.touch(p); Interv._ouvrir = i.id; App.route(); } }] : []), { label: 'Annuler' }, { label: 'Enregistrer', onClick: m => {
        const t = m.querySelector('#e_x').value.trim(); if (!t && !Pieces.cur.length) { UI.toast('Étape vide : écris un texte ou joins un élément', 'r'); return false; }
        Object.assign(e, { date: m.querySelector('#e_d').value || todayISO(), quoi: Interv.lireQuoi(m) || 'Étape', texte: t, pieces: Pieces.cur, participants: typeof Part !== 'undefined' ? Part.cur.slice() : (e.participants || []) });
        if (!eid) { e.id = uid(); e.auteur = ME.id; i.etapes.push(e); }
        const c = m.querySelector('#e_c'); if ((c && c.checked) || /^clôture$/i.test(e.quoi)) { i.statut = 'clôturée'; i.dateCloture = e.date; }
        Pieces.cur = []; P.touch(p); log('Intervention : étape', P.full(p) + ' — ' + e.quoi); Interv._ouvrir = i.id; App.route();
      } }], { wide: true });
    Pieces.armer($('#modal'), e.pieces);
    if (typeof Part !== 'undefined') Part.armer(e.participants);
  },
  statut(pid, iid, ouvrir) {
    const p = P.get(pid), i = p.interventions.find(x => x.id === iid);
    i.statut = ouvrir ? 'en cours' : 'clôturée'; i.dateCloture = ouvrir ? '' : todayISO();
    P.touch(p); log(ouvrir ? 'Intervention rouverte' : 'Intervention clôturée', P.full(p) + ' — ' + (i.objet || i.type)); Interv._ouvrir = i.id; App.route();
  },
  page() {
    const l = Interv.ouvertes().sort((a, b) => Interv.derniere(a.i) < Interv.derniere(b.i) ? -1 : 1);
    const jours = d => Math.floor((Date.now() - new Date(d + 'T12:00')) / 86400000);
    $('#main').innerHTML = `<div class="pagehead"><div><h1>Interventions en cours</h1><div class="mut">Toutes les interventions non clôturées, de la plus ancienne dernière nouvelle à la plus récente.</div></div>${can('adh.modifier') ? '<div><button class="btn" onclick="DossImp.ouvrir()" title="Fichier dossier_….txt préparé avec Claude : il est rangé tout seul sur la fiche du collègue">⇪ Importer un dossier de conseil</button></div>' : ''}</div>
      <div class="card"><div class="tablewrap"><table><thead><tr><th>Collègue</th><th>Objet</th><th>Type</th><th>Contact le</th><th>Dernière étape</th><th>Étapes</th><th>Suivi par</th></tr></thead><tbody>
      ${l.map(({ p, i }) => { const j = jours(Interv.derniere(i)); return `<tr class="click" onclick="Adh.tab='hist';Interv._ouvrir='${i.id}';App.go('fiche/${p.id}')"><td><b>${esc(P.full(p))}</b></td><td>${esc(i.objet || '')}</td><td class="small">${esc(i.type || '')}</td><td>${fmtDate(i.date)}</td><td>${fmtDate(Interv.derniere(i))} <span class="tag ${j > 14 ? 'ko' : j > 7 ? 'w' : ''}">il y a ${plural(j, 'jour')}</span></td><td>${Interv.etapes(i).length}</td><td class="small">${esc(userName(i.auteur))}</td></tr>`; }).join('') || '<tr><td colspan="7" class="mut">Aucune intervention en cours.</td></tr>'}
      </tbody></table></div></div>`;
  }
};
App.routes.interventions = () => Interv.page();

/* ---------- Dictée vocale ---------- */
const Dictee = {
  SR: window.SpeechRecognition || window.webkitSpeechRecognition,
  actif: null,
  init() {
    if (!Dictee.SR || Dictee._obs) return;
    Dictee._obs = new MutationObserver(debounce(Dictee.equiper, 150)); Dictee._obs.observe(document.body, { childList: true, subtree: true }); Dictee.equiper();
  },
  equiper() {
    if (Dictee.actif && !Dictee.actif.t.isConnected) Dictee.stop();
    $$('textarea:not([data-dictee]), input.dictable:not([data-dictee])').forEach(t => {
      t.dataset.dictee = '1'; if (t.readOnly || t.disabled || t.closest('[data-nodictee]')) return;
      const w = document.createElement('span'); w.className = 'dictwrap'; t.parentNode.insertBefore(w, t); w.appendChild(t);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'micbtn noprint'; b.title = 'Dicter au micro (cliquer pour démarrer, recliquer pour arrêter)'; b.textContent = '🎤';
      b.onmousedown = e => e.preventDefault(); b.onclick = e => { e.preventDefault(); Dictee.basculer(t, b); }; w.appendChild(b);
    });
  },
  ponctue(s) {
    const R = [[/\s*\b(nouveau paragraphe)\b\s*/gi, '\n\n'], [/\s*\b(à la ligne|nouvelle ligne)\b\s*/gi, '\n'], [/\s*\bpoint d'interrogation\b/gi, ' ?'], [/\s*\bpoint d'exclamation\b/gi, ' !'], [/\s*\bpoints de suspension\b/gi, '…'], [/\s*\bpoint[- ]virgule\b/gi, ' ;'], [/\s*\bdeux[- ]points\b/gi, ' :'], [/\s*\bvirgule\b/gi, ','], [/\s*\bouvre[rz]? les guillemets\b\s*/gi, ' « '], [/\s*\bferme[rz]? les guillemets\b/gi, ' »'], [/\s*\bpoint\b(?=\s|$)/gi, '.']];
    R.forEach(([a, b]) => { s = s.replace(a, b); }); return s;
  },
  inserer(t, txt) {
    const v = t.value, a = t.selectionStart == null ? v.length : t.selectionStart, z = t.selectionEnd == null ? a : t.selectionEnd, av = v.slice(0, a);
    txt = Dictee.ponctue(txt.trim()); if (!txt) return;
    if (!av.trim() || /[.!?…]\s*$|\n\s*$/.test(av)) txt = txt.charAt(0).toUpperCase() + txt.slice(1);
    if (av && !/[\s\n(«]$/.test(av) && !/^[.,;:!?…)\n»]/.test(txt)) txt = ' ' + txt;
    t.value = av + txt + v.slice(z); const p = a + txt.length; t.setSelectionRange && t.setSelectionRange(p, p);
    t.dispatchEvent(new Event('input', { bubbles: true }));
  },
  basculer(t, b) {
    const deja = Dictee.actif && Dictee.actif.t === t; Dictee.stop(); if (deja) return;
    const r = new Dictee.SR(); r.lang = 'fr-FR'; r.continuous = true; r.interimResults = true;
    const st = Dictee.actif = { t, b, r, on: true };
    const pv = document.createElement('span'); pv.className = 'dictprev'; b.parentNode.appendChild(pv); st.pv = pv;
    r.onresult = e => { let inter = ''; for (let k = e.resultIndex; k < e.results.length; k++) { const s = e.results[k][0].transcript; if (e.results[k].isFinal) Dictee.inserer(t, s); else inter += s; } pv.textContent = inter ? '… ' + inter : '🎙 J\'écoute…'; };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { UI.toast('Micro refusé : autorise le micro pour ce site dans le navigateur', 'r'); Dictee.stop(); } else if (e.error === 'network') { UI.toast('Dictée indisponible sans connexion internet', 'r'); Dictee.stop(); } };
    r.onend = () => { if (Dictee.actif === st && st.on) { try { r.start(); } catch (x) { Dictee.stop(); } } };
    try { r.start(); b.classList.add('on'); pv.textContent = '🎙 J\'écoute…'; t.focus(); } catch (x) { UI.toast('Dictée impossible : ' + x.message, 'r'); Dictee.stop(); }
  },
  stop() {
    const st = Dictee.actif; if (!st) return; Dictee.actif = null; st.on = false;
    try { st.r.stop(); } catch (x) { } st.b.classList.remove('on'); if (st.pv) st.pv.remove();
  }
};
document.addEventListener('DOMContentLoaded', () => Dictee.init());
if (document.readyState !== 'loading') setTimeout(() => Dictee.init(), 0);

/* ---------- Année de dernière adhésion : affichage et filtre commun (fichier adhérents + cahier de votants) ---------- */
const AnneesAdh = {
  /* dernière période cotisée, son année (année de début), date de paiement si connue */
  de(p) {
    const per = P.derniere(p); if (!per) return null;
    const ds = (p.cotisations || []).filter(c => c.periode === per && c.date).map(c => c.date).sort();
    return { periode: per, annee: per.slice(0, 4), date: ds[ds.length - 1] || '' };
  },
  cle(p) { const d = AnneesAdh.de(p); return d ? d.annee : (p.categorie === 'adherent' ? '_aucune' : null); },
  masquees() { const m = D.meta.anneesMasquees; return Array.isArray(m) ? m : []; },
  visible(p) { const m = AnneesAdh.masquees(); if (!m.length) return true; const k = AnneesAdh.cle(p); return k === null || !m.includes(k); },
  /* cellule « dernière adhésion », couleur selon l'ancienneté */
  cellule(p) {
    const d = AnneesAdh.de(p); if (!d) return p.categorie === 'adherent' ? '<span class="mut small">inconnue</span>' : '<span class="mut small">—</span>';
    const age = +P.periode('scolaire').slice(0, 4) - +d.annee, cls = age <= 0 ? 'ok' : age === 1 ? 'w' : age <= 3 ? '' : 'ko';
    return `<span class="tag ${cls}" title="Dernière cotisation : ${esc(d.periode)}${d.date ? ' (payée le ' + fmtDate(d.date) + ')' : ''}">${esc(d.periode)}</span>${d.date ? `<div class="small mut">${fmtDate(d.date)}</div>` : ''}`;
  },
  tri(p) { const d = AnneesAdh.de(p); return d ? P.periodeFin(d.periode) + (d.date || '') : '0'; },
  /* bouton + panneau de cases à cocher par année */
  bouton(rafraichir) {
    const n = AnneesAdh.masquees().length;
    return `<button class="btn sm ${n ? '' : 'sec'}" onclick="AnneesAdh.panneau('${rafraichir}')" title="Choisir les années de dernière adhésion à afficher">📅 Années d'adhésion${n ? ' (' + n + ' masquée' + (n > 1 ? 's' : '') + ')' : ''}</button>`;
  },
  panneau(rafraichir) {
    const cnt = {}; P.visibles().forEach(p => { const k = AnneesAdh.cle(p); if (k !== null) cnt[k] = (cnt[k] || 0) + 1; });
    const ks = Object.keys(cnt).filter(k => k !== '_aucune').sort().reverse(); if (cnt._aucune) ks.push('_aucune');
    const m = AnneesAdh.masquees(), lib = k => k === '_aucune' ? 'Adhérent sans cotisation enregistrée' : k + ' <span class="small mut">(' + k + '-' + (+k + 1) + ' ou année civile ' + k + ')</span>';
    UI.modal('Années de dernière adhésion à afficher', `<p class="small mut">Décoche les années trop anciennes : ces collègues restent dans le fichier mais disparaissent de la liste des adhérents et du cahier de votants (et donc des envois faits depuis ces listes). Les sympathisants et contacts sans cotisation restent toujours affichés.</p>
      <p style="display:flex;flex-wrap:wrap;gap:.35rem"><button type="button" class="btn sm sec" onclick="AnneesAdh.garder(99)">Tout cocher</button>${[1, 2, 3, 5].map(n => `<button type="button" class="btn sm sec" onclick="AnneesAdh.garder(${n})">${n === 1 ? 'Année en cours seulement' : n + ' dernières années'}</button>`).join('')}</p>
      <div id="an_l">${ks.map(k => `<label class="chk" style="display:block;margin:.25rem 0"><input type="checkbox" class="an_c" value="${esc(k)}" ${m.includes(k) ? '' : 'checked'}> ${lib(k)} — <b>${cnt[k]}</b></label>`).join('') || '<p class="mut">Aucune cotisation enregistrée.</p>'}</div>`,
      [{ label: 'Annuler' }, { label: 'Appliquer', onClick: md => {
        D.meta.anneesMasquees = $$('.an_c', md).filter(c => !c.checked).map(c => c.value); save();
        UI.sel.clear(); if (rafraichir === 'votants') Votants.page(); else Adh.page();
      } }]);
  },
  garder(n) { const lim = +P.periode('scolaire').slice(0, 4) - n + 1; $$('.an_c').forEach(c => { c.checked = c.value === '_aucune' ? n === 99 : +c.value >= lim; }); }
};
