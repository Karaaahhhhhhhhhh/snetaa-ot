/* =========================================================
   Tableaux « comme dans Excel » : sur tout tableau de l'application,
   clic sur un titre de colonne → tri croissant / décroissant (avec priorités 1, 2, 3…),
   filtre par cases à cocher, colonne masquée ; bouton « ⚙ Colonnes » pour réafficher
   ou ajouter des colonnes (tableaux de personnes : toutes les données de la fiche).
   Réglages mémorisés par tableau sur cet appareil.
   ========================================================= */
'use strict';
/* colonnes ajoutables aux tableaux de personnes (lignes data-pid) */
const ColP = [
  ['nomUsage', 'Nom d\'usage', p => p.nom],
  ['nomFamille', 'Nom de famille', p => p.nomNaissance || ''],
  ['prenom', 'Prénom', p => p.prenom],
  ['civilite', 'Civilité', p => p.civilite || ''],
  ['categorie', 'Catégorie', p => REF.categories[p.categorie] || p.categorie || ''],
  ['statut', 'Statut', p => STATUT(p.statut)[1] || p.statut || ''],
  ['discipline', 'Discipline', p => p.discipline || ''],
  ['grade', 'Grade', p => p.grade || ''],
  ['echelon', 'Échelon', p => p.echelon || ''],
  ['etab', 'Établissement', p => P.etab(p)],
  ['dep', 'Département', p => { const u = P.uais(p)[0] || ''; return u ? u.slice(1, 3) : ''; }],
  ['email', 'Courriel', p => p.email || ''],
  ['tel', 'Téléphone portable', p => mobileDe(p)],
  ['telFixe', 'Téléphone fixe', p => telsDe(p).filter(t => !t.mobile).map(t => t.n).join(', ')],
  ['telsTous', 'Tous les numéros', p => telsDe(p).map(t => t.n).join(', ')],
  ['sansPortable', 'Sans portable', p => mobileDe(p) ? '' : 'Pas de portable'],
  ['typeReglement', 'Mode de règlement (national)', p => p.typeReglement || ''],
  ['situationPart', 'Situation particulière (national)', p => p.situationParticuliere || ''],
  ['s1Nat', 'S1 (national)', p => p.s1Nat || ''],
  ['naissance', 'Date de naissance', p => fmtDate(p.dateNaissance)],
  ['age', 'Âge', p => p.dateNaissance ? String(Math.floor((Date.now() - new Date(p.dateNaissance + 'T12:00')) / 31557600000)) : ''],
  ['numAdh', 'N° adhérent', p => p.numAdherent || ''],
  ['premAdh', 'Première adhésion', p => fmtDate(p.datePremiereAdhesion)],
  ['derAdh', 'Dernière adhésion', p => (typeof AnneesAdh !== 'undefined' && AnneesAdh.de(p) || {}).periode || ''],
  ['derCotis', 'Date dernière cotisation', p => fmtDate((typeof AnneesAdh !== 'undefined' && AnneesAdh.de(p) || {}).date)],
  ['cotis', 'Cotisation', p => ({ ajour: 'À jour', retard: 'En retard', ancien: 'Ancien adhérent', nonadh: 'Non adhérent' })[P.cotis(p)] || P.cotis(p) || ''],
  ['militant', 'Militant référent', p => userName(p.militant) || ''],
  ['intention', 'Intention de vote', p => p.vote ? intention(p.vote.intention)[1] : ''],
  ['aVote', 'Vote', p => !p.vote ? '' : p.vote.aVote ? 'A tout voté' : Scrutins.etat(p).aucun ? 'Pas encore voté' : 'Voté en partie'],
  ['manque', 'Scrutin(s) manquant(s)', p => p.vote && !p.vote.aVote ? Scrutins.etat(p).manque.map(s => s.nom).join(', ') : ''],
  ['heureVote', 'Premier vote (date et heure)', p => { const h = Object.values((p.vote || {}).heures || {}).sort()[0]; return h ? fmtDate(h.slice(0, 10)) + ' ' + h.slice(11, 16) : ''; }],
  ['statutElec', 'Statut (liste d\'émargement)', p => ((p.vote || {}).elec || {}).statut || ''],
  ['corpsElec', 'Corps (liste d\'émargement)', p => ((p.vote || {}).elec || {}).corps || ''],
  ['etabElec', 'Établissement (liste d\'émargement)', p => ((p.vote || {}).elec || {}).etab || ''],
  ['nbContacts', 'Contacts de campagne', p => String(((p.vote || {}).contacts || []).length)],
  ['derContact', 'Dernier contact', p => { const c = ((p.vote || {}).contacts || []).map(c => c.date).sort().pop(); return c ? fmtDate(c) : ''; }],
  ['suiviAdh', 'Suivi d\'adhésion', p => typeof SuiviAdh !== 'undefined' && SuiviAdh.de(p) ? SuiviAdh.court(SuiviAdh.de(p).etat) : ''],
  ['interv', 'Interventions en cours', p => String((p.interventions || []).filter(i => i.statut === 'en cours').length || '')],
  ['maj', 'Fiche modifiée le', p => fmtDate((p.maj || '').slice(0, 10))]
];

const TX = {
  ST: 'snetaa-tableaux',
  etats() { try { return JSON.parse(localStorage.getItem(TX.ST) || '{}'); } catch (e) { return {}; } },
  get(k) { return Object.assign({ tri: [], filtres: {}, caches: [], ajouts: [] }, TX.etats()[k] || {}); },
  set(k, v) { const e = TX.etats(); e[k] = v; try { localStorage.setItem(TX.ST, JSON.stringify(e)); } catch (x) { } },
  route() { return (location.hash.replace(/^#\/?/, '').split('/')[0] || 'accueil'); },
  cle(t) { if (t.dataset.tx) return t.dataset.tx; const l = $$('#main table').filter(x => !x.dataset.tx); return TX.route() + ':' + l.indexOf(t); },
  entetes(t) { const r = t.tHead && t.tHead.rows[t.tHead.rows.length - 1]; return r ? [...r.cells] : []; },
  lib(th) { return (th.dataset.lib || th.textContent || '').replace(/[▲▼]\s*\d*/g, '').trim(); },
  val(td) {
    if (!td) return '';
    if (td.dataset.v != null) return td.dataset.v;
    const s = td.querySelector('select'); if (s && s.selectedIndex >= 0) return s.options[s.selectedIndex].text.trim();
    return (td.innerText || td.textContent || '').replace(/\s+/g, ' ').trim();
  },
  cleTri(s) {
    if (!s) return [2, ''];
    let m = /^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2})[:h](\d{2}))?/.exec(s); if (m) return [0, +(m[3] + m[2] + m[1] + (m[4] || '00') + (m[5] || '00'))];
    m = /^(\d{4})(?:-(\d{4}))?$/.exec(s); if (m) return [0, +m[1]];
    const n = s.replace(/[\s  ]/g, '').replace(/^([-+]?\d+(?:[.,]\d+)?).*$/, '$1');
    if (/^[-+]?\d+(?:[.,]\d+)?$/.test(n)) return [0, parseFloat(n.replace(',', '.'))];
    return [1, norm(s)];
  },
  cmp(a, b) { return a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0); },
  /* ---------- mise en place ---------- */
  init() { if (TX._obs) return; TX._obs = new MutationObserver(debounce(TX.scan, 120)); TX._obs.observe(document.body, { childList: true, subtree: true }); },
  scan() {
    $$('#main table').forEach(t => {
      if (t.dataset.txok || t.dataset.notx || t.closest('.modal') || !t.tHead || !t.tBodies[0]) return;
      const h = TX.entetes(t), rows = [...t.tBodies[0].rows];
      if (h.length < 2 || rows.length < 3 || rows.some(r => r.cells.length !== h.length) || h.some(c => c.colSpan > 1)) return;
      t.dataset.txok = '1'; TX.monter(t);
    });
  },
  monter(t) {
    const k = TX.cle(t), st = TX.get(k), pers = !!t.tBodies[0].rows[0].dataset.pid;
    // colonnes ajoutées (tableaux de personnes)
    if (pers) st.ajouts.forEach(a => TX.ajouterCol(t, a));
    TX.entetes(t).forEach((th, i) => {
      if (th.querySelector('input')) return;
      th.removeAttribute('onclick'); th.dataset.lib = TX.lib(th); th.classList.add('txh');
      th.onclick = e => { e.stopPropagation(); TX.menu(t, th); };
    });
    if (!t._txbar) {
      const bar = document.createElement('div'); bar.className = 'txbar noprint';
      const w = t.closest('.tablewrap') || t; w.parentNode.insertBefore(bar, w); t._txbar = bar;
    }
    TX.appliquer(t);
  },
  ajouterCol(t, a) {
    const c = ColP.find(x => x[0] === a); if (!c || TX.entetes(t).some(th => th.dataset.ajout === a)) return;
    const hr = t.tHead.rows[t.tHead.rows.length - 1], th = document.createElement('th'); th.textContent = c[1]; th.dataset.ajout = a; th.dataset.lib = c[1];
    const fin = [...hr.cells].reverse().find(x => !x.textContent.trim() && !x.querySelector('input')); // avant une éventuelle colonne de boutons
    hr.insertBefore(th, fin && fin.cellIndex > 0 ? fin : null);
    const idx = th.cellIndex;
    [...t.tBodies[0].rows].forEach(r => { const p = P.get(r.dataset.pid), td = document.createElement('td'); td.className = 'small'; td.textContent = p ? c[2](p) : ''; r.insertBefore(td, r.cells[idx] || null); });
  },
  col(t, lib) { return TX.entetes(t).findIndex(th => th.dataset.lib === lib); },
  appliquer(t) {
    const k = TX.cle(t), st = TX.get(k), hs = TX.entetes(t), body = t.tBodies[0], rows = [...body.rows];
    // colonnes masquées
    hs.forEach((th, i) => { const off = st.caches.includes(th.dataset.lib); th.style.display = off ? 'none' : ''; rows.forEach(r => { if (r.cells[i]) r.cells[i].style.display = off ? 'none' : ''; }); });
    // filtres
    const fl = Object.entries(st.filtres).map(([lib, ex]) => [TX.col(t, lib), new Set(ex)]).filter(x => x[0] >= 0 && x[1].size);
    let n = 0; rows.forEach(r => { const ok = fl.every(([i, ex]) => !ex.has(TX.val(r.cells[i]))); r.style.display = ok ? '' : 'none'; if (ok) n++; });
    // tri (priorités)
    const tri = st.tri.map(([lib, s]) => [TX.col(t, lib), s]).filter(x => x[0] >= 0);
    if (tri.length) {
      const ks = new Map(rows.map(r => [r, tri.map(([i]) => TX.cleTri(TX.val(r.cells[i])))]));
      rows.map((r, j) => [r, j]).sort((a, b) => { for (let q = 0; q < tri.length; q++) { const ka = ks.get(a[0])[q], kb = ks.get(b[0])[q]; if (ka[0] === 2 && kb[0] !== 2) return 1; if (kb[0] === 2 && ka[0] !== 2) return -1; const c = TX.cmp(ka, kb) * tri[q][1]; if (c) return c; } return a[1] - b[1]; })
        .forEach(([r]) => body.appendChild(r));
    }
    // indicateurs dans les en-têtes
    hs.forEach(th => {
      if (!th.dataset.lib) return; const q = st.tri.findIndex(x => x[0] === th.dataset.lib), f = (st.filtres[th.dataset.lib] || []).length;
      th.innerHTML = esc(th.dataset.lib) + (q >= 0 ? ` <span class="txi">${st.tri[q][1] > 0 ? '▲' : '▼'}${st.tri.length > 1 ? q + 1 : ''}</span>` : '') + (f ? ' <span class="txi" title="Filtre actif">⏷</span>' : '') + ' <span class="txc">▾</span>';
    });
    const actif = st.tri.length || fl.length || st.caches.length || st.ajouts.length;
    if (t._txbar) t._txbar.innerHTML = `<span class="small mut">${n < rows.length ? `<b>${n}</b> ligne(s) affichée(s) sur ${rows.length}` : plural(rows.length, 'ligne')} · clic sur un titre de colonne : trier, filtrer, masquer</span>
      ${st.tri.length ? `<span class="small">Tri : ${st.tri.map(([l, s], i) => `${i + 1}. ${esc(l)} ${s > 0 ? '▲' : '▼'}`).join(' puis ')}</span>` : ''}
      <button class="btn sm sec" data-a="cols">⚙ Colonnes</button><button class="btn sm sec" data-a="xls" title="Exactement ce qui est affiché : lignes filtrées, ordre de tri, colonnes choisies">⬇ Excel</button><button class="btn sm sec" data-a="pdf" title="Exactement ce qui est affiché">📄 PDF</button>${actif ? '<button class="btn sm ghost" data-a="raz">Réinitialiser le tableau</button>' : ''}`;
    if (t._txbar) { t._txbar.querySelector('[data-a=xls]').onclick = () => TX.exporter(t, 'xlsx'); t._txbar.querySelector('[data-a=pdf]').onclick = () => TX.exporter(t, 'pdf'); t._txbar.querySelector('[data-a=cols]').onclick = () => TX.colonnes(t); const z = t._txbar.querySelector('[data-a=raz]'); if (z) z.onclick = () => { TX.set(k, { tri: [], filtres: {}, caches: [], ajouts: [] }); App.route(); }; }
    t.dataset.txactif = fl.length ? '1' : '';
  },
  /* ---------- export de la vue affichée (Excel ou PDF) ---------- */
  texte(td) {
    if (!td) return ''; if (td.dataset.x != null) return td.dataset.x; const s = td.querySelector('select'); if (s && s.selectedIndex >= 0) return s.options[s.selectedIndex].text.trim();
    const c = td.cloneNode(true); c.querySelectorAll('button, input, select, .noprint').forEach(x => x.remove());
    c.querySelectorAll('a[href^="tel:"], a[href^="mailto:"]').forEach(a => { const v = decodeURIComponent(a.getAttribute('href').replace(/^(tel|mailto):/, '').split('?')[0]); a.textContent = ' ' + (a.getAttribute('href').startsWith('tel:') ? v.replace(/^\+33/, '0') : v) + ' '; });
    c.querySelectorAll('[title]').forEach(x => { if (!(x.textContent || '').replace(/[\s\W]/g, '') && x.title) x.textContent = ' ' + x.title + ' '; });
    c.querySelectorAll('br, div, li').forEach(x => x.insertAdjacentText('beforebegin', ' · '));
    return (c.textContent || '').replace(/\s+/g, ' ').replace(/^( · )+|( · )+$/g, '').replace(/( · ){2,}/g, ' · ').trim();
  },
  contexte() {
    const l = [];
    $$('#main .toolbar select, #main .card select').forEach(s => { if (s.closest('table') || s.closest('.modal')) return; if (s.selectedIndex > 0) l.push(s.options[s.selectedIndex].text.trim()); });
    $$('#main input[type=search], #main .toolbar input:not([type])').forEach(i => { if (!i.closest('table') && i.value.trim()) l.push('recherche « ' + i.value.trim() + ' »'); });
    return l;
  },
  async exporter(t, fmt) {
    const hs = [...t.tHead.rows[t.tHead.rows.length - 1].cells], cols = hs.map((th, i) => [th, i]).filter(([th]) => th.style.display !== 'none' && (th.dataset.lib || '').trim());
    let rows = [...t.tBodies[0].rows].filter(r => r.style.display !== 'none');
    const coches = rows.filter(r => { const c = r.querySelector('input.rowsel'); return c && c.checked; });
    if (coches.length && coches.length < rows.length) { const ch = await UI.modal('Quelles lignes ?', `<p>${plural(coches.length, 'ligne cochée', 'lignes cochées')} sur ${rows.length} affichées.</p>`, [{ label: 'Toutes les lignes affichées', value: 'tout' }, { label: 'Seulement les cochées', value: 'coches' }]); if (ch == null) return; if (ch === 'coches') rows = coches; }
    const head = cols.map(([th]) => th.dataset.lib.trim()), body = rows.map(r => cols.map(([, i]) => TX.texte(r.cells[i])));
    const h1 = (($('#main h1') || {}).textContent || 'Liste').trim(), k = TX.cle(t), st = TX.get(k);
    const ctx = [...TX.contexte(), ...Object.entries(st.filtres || {}).filter(([, v]) => v && v.length).map(([c]) => 'filtre sur « ' + c + ' »'), ...(st.tri || []).map(([c, s]) => 'tri ' + c + (s > 0 ? ' ▲' : ' ▼'))];
    const nom = (h1 + '_' + todayISO()).replace(/[^\wÀ-ÿ-]+/g, '_');
    log('Export de liste', h1 + ' : ' + rows.length + ' lignes (' + fmt + ')');
    if (fmt === 'xlsx') {
      const ws = XLSX.utils.aoa_to_sheet([[h1 + ' — édité le ' + fmtDate(todayISO()) + ' — ' + plural(rows.length, 'ligne')], [ctx.length ? 'Critères : ' + ctx.join(' · ') : 'Critères : aucun (liste complète)'], [], head, ...body]);
      ws['!cols'] = head.map((h, j) => ({ wch: Math.min(50, Math.max(8, h.length + 2, ...body.slice(0, 300).map(r => String(r[j]).length))) }));
      ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + body.length, c: head.length - 1 } }) };
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Liste'); XLSX.writeFile(wb, nom + '.xlsx'); return;
    }
    const pdfTxt = v => String(v).replace(/✔|✓/g, 'oui').replace(/✗|✕/g, 'non').replace(/[▲]/g, '(croissant)').replace(/[▼]/g, '(décroissant)').replace(/[^\x20-\xFF€’–—…]/g, '').replace(/\s+/g, ' ').trim();
    const { jsPDF } = window.jspdf; const doc = new jsPDF({ orientation: head.length > 5 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' }); const W = doc.internal.pageSize.getWidth();
    doc.setFillColor(96, 16, 128); doc.rect(0, 0, W, 16, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(pdfTxt('SNETAA-FO ' + (D.meta.syndicat.academie || 'Orléans-Tours') + ' — ' + h1), 10, 10.5);
    doc.setTextColor(40); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    doc.text(pdfTxt('Édité le ' + fmtDate(todayISO()) + ' · ' + plural(rows.length, 'ligne') + ' · document interne, données personnelles : ne pas diffuser hors de l\'équipe'), 10, 21);
    const cl = doc.splitTextToSize(pdfTxt('Critères : ' + (ctx.length ? ctx.join(' · ') : 'aucun (liste complète)')), W - 20); doc.text(cl, 10, 25.5);
    doc.autoTable({ startY: 27 + cl.length * 3.6, head: [head.map(pdfTxt)], body: body.map(r => r.map(pdfTxt)), margin: { left: 8, right: 8 }, styles: { fontSize: head.length > 9 ? 6.5 : 7.5, cellPadding: 1.2, overflow: 'linebreak' }, headStyles: { fillColor: [96, 16, 128], textColor: 255 }, alternateRowStyles: { fillColor: [246, 242, 250] },
      didDrawPage: () => { doc.setFontSize(7); doc.setTextColor(120); doc.text('Page ' + doc.internal.getNumberOfPages(), W - 20, doc.internal.pageSize.getHeight() - 5); } });
    doc.save(nom + '.pdf');
  },
  maj(t, fn) { const k = TX.cle(t), st = TX.get(k); fn(st); TX.set(k, st); TX.appliquer(t); },
  /* ---------- menu d'une colonne ---------- */
  fermer() { $$('.txmenu').forEach(m => m.remove()); document.removeEventListener('click', TX._hors, true); },
  menu(t, th) {
    TX.fermer();
    const lib = th.dataset.lib, i = th.cellIndex, k = TX.cle(t), st = TX.get(k), ex = new Set(st.filtres[lib] || []);
    const vals = new Map(); [...t.tBodies[0].rows].forEach(r => { const v = TX.val(r.cells[i]); vals.set(v, (vals.get(v) || 0) + 1); });
    const liste = [...vals.keys()].sort((a, b) => TX.cmp(TX.cleTri(a), TX.cleTri(b)));
    const num = liste.filter(Boolean).every(v => TX.cleTri(v)[0] === 0), A = num ? 'Croissant (1 → 9)' : 'A → Z', Z = num ? 'Décroissant (9 → 1)' : 'Z → A';
    const pos = st.tri.findIndex(x => x[0] === lib);
    const m = document.createElement('div'); m.className = 'txmenu';
    m.innerHTML = `<div class="txt"><b>${esc(lib)}</b></div>
      <button data-s="1">▲ Trier ${A}</button><button data-s="-1">▼ Trier ${Z}</button>
      ${st.tri.length && pos !== 0 ? `<div class="small mut" style="padding:.2rem .5rem">Puis, en priorité ${pos >= 0 ? pos + 1 : st.tri.length + 1} :</div><button data-p="1">▲ ${A}</button><button data-p="-1">▼ ${Z}</button>` : ''}
      ${pos >= 0 ? '<button data-s="0">✕ Retirer ce tri</button>' : ''}${st.tri.length ? '<button data-s="raz">✕ Effacer tous les tris</button>' : ''}
      <hr><div class="txt small"><b>Filtrer</b> (cocher = afficher)</div><input type="search" placeholder="Rechercher une valeur…" class="txq">
      <label class="txv"><input type="checkbox" data-all> (Tout sélectionner)</label>
      <div class="txl">${liste.map(v => `<label class="txv"><input type="checkbox" value="${esc(v)}" ${ex.has(v) ? '' : 'checked'}> ${v ? esc(v.length > 70 ? v.slice(0, 70) + '…' : v) : '<i>(vide)</i>'} <span class="mut">${vals.get(v)}</span></label>`).join('')}</div>
      <div class="txok"><button class="btn sm" data-f="ok">Appliquer le filtre</button><button class="btn sm ghost" data-f="raz">Tout afficher</button></div>
      <hr><button data-h="1">🙈 Masquer cette colonne</button>`;
    document.body.appendChild(m);
    const r = th.getBoundingClientRect(); m.style.top = (window.scrollY + r.bottom + 2) + 'px'; m.style.left = Math.max(4, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - m.offsetWidth - 8)) + 'px';
    const cases = () => [...m.querySelectorAll('.txl input')];
    const all = m.querySelector('[data-all]'), syncAll = () => { const c = cases().filter(x => x.parentNode.style.display !== 'none'); all.checked = c.every(x => x.checked); };
    syncAll(); all.onchange = () => cases().forEach(x => { if (x.parentNode.style.display !== 'none') x.checked = all.checked; });
    m.querySelector('.txl').onchange = syncAll;
    m.querySelector('.txq').oninput = e => { const q = norm(e.target.value); cases().forEach(x => { x.parentNode.style.display = !q || norm(x.value).includes(q) ? '' : 'none'; }); syncAll(); };
    m.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s) TX.maj(t, s => { if (b.dataset.s === 'raz') s.tri = []; else if (b.dataset.s === '0') s.tri = s.tri.filter(x => x[0] !== lib); else s.tri = [[lib, +b.dataset.s]]; });
      else if (b.dataset.p) TX.maj(t, s => { const j = s.tri.findIndex(x => x[0] === lib); if (j >= 0) s.tri[j][1] = +b.dataset.p; else s.tri.push([lib, +b.dataset.p]); });
      else if (b.dataset.f === 'ok') TX.maj(t, s => { s.filtres[lib] = cases().filter(x => !x.checked).map(x => x.value); if (!s.filtres[lib].length) delete s.filtres[lib]; });
      else if (b.dataset.f === 'raz') TX.maj(t, s => { delete s.filtres[lib]; });
      else if (b.dataset.h) TX.maj(t, s => { s.caches.push(lib); delete s.filtres[lib]; });
      else return;
      TX.fermer(); TX.majListe(t);
    };
    TX._hors = e => { if (!m.contains(e.target) && e.target !== th) TX.fermer(); };
    setTimeout(() => document.addEventListener('click', TX._hors, true), 0);
  },
  /* ---------- choix des colonnes ---------- */
  colonnes(t) {
    const k = TX.cle(t), st = TX.get(k), pers = !!(t.tBodies[0].rows[0] || {}).dataset?.pid;
    const hs = TX.entetes(t).filter(th => th.dataset.lib && !th.dataset.ajout);
    UI.modal('Colonnes du tableau', `<p class="small mut">Coche les colonnes à afficher.${pers ? ' Tu peux aussi ajouter n\'importe quelle donnée des fiches.' : ''}</p>
      <h4 style="margin:.4rem 0">Colonnes du tableau</h4>${hs.map(th => `<label class="chk" style="display:block"><input type="checkbox" class="tx_c" value="${esc(th.dataset.lib)}" ${st.caches.includes(th.dataset.lib) ? '' : 'checked'}> ${esc(th.dataset.lib)}</label>`).join('')}
      ${pers ? `<h4 style="margin:.8rem 0 .4rem">Colonnes à ajouter</h4><div style="columns:2">${ColP.map(c => `<label class="chk" style="display:block"><input type="checkbox" class="tx_a" value="${c[0]}" ${st.ajouts.includes(c[0]) ? 'checked' : ''}> ${esc(c[1])}</label>`).join('')}</div>` : ''}`,
      [{ label: 'Annuler' }, { label: 'Appliquer', onClick: md => {
        st.caches = $$('.tx_c', md).filter(c => !c.checked).map(c => c.value);
        if (pers) { const avant = st.ajouts.join(); st.ajouts = $$('.tx_a', md).filter(c => c.checked).map(c => c.value); if (st.ajouts.join() !== avant) { TX.set(k, st); App.route(); return; } }
        TX.set(k, st); TX.appliquer(t); TX.majListe(t);
      } }]);
  },
  /* ---------- liens avec les listes (sélection, envois, exports) ---------- */
  majListe(t) { if (typeof UI.selInfo === 'function') UI.selInfo(); },
  table(k) { return $$('#main table').find(t => t.dataset.tx === k && t.dataset.txok); },
  /* identifiants des lignes affichées, dans l'ordre du tableau ; null si aucun filtre/tri n'est actif */
  ordre(k) {
    const t = TX.table(k); if (!t) return null; const st = TX.get(k);
    if (!st.tri.length && !Object.keys(st.filtres).length) return null;
    return [...t.tBodies[0].rows].filter(r => r.style.display !== 'none' && r.dataset.pid).map(r => r.dataset.pid);
  },
  garder(k, ids) { const o = TX.ordre(k); if (!o) return ids; const s = new Set(ids); return o.filter(id => s.has(id)); },
  visibles() { const t = $$('#main table').find(x => x.dataset.txactif && x.tBodies[0] && x.tBodies[0].rows[0] && x.tBodies[0].rows[0].dataset.pid); return t ? new Set([...t.tBodies[0].rows].filter(r => r.style.display !== 'none').map(r => r.dataset.pid)) : null; }
};
document.addEventListener('DOMContentLoaded', () => TX.init());
if (document.readyState !== 'loading') setTimeout(() => TX.init(), 0);
