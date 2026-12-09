/* =========================================================
   Reclassement : estimation du classement d'un lauréat de concours
   (PLP et corps au coefficient 135) à partir de ses services
   antérieurs, et estimation de l'indice d'un contractuel d'après
   la grille académique.
   Textes : décret n° 51-1423 du 5 décembre 1951 modifié (décrets
   n° 2014-1006, 2022-708, 2023-729), décret n° 92-1189 (PLP),
   grilles indiciaires en vigueur. Recherche vérifiée le 08/12/2026.
   ESTIMATION SEULEMENT : chaque donnée garde son origine
   (déclarée par l'agent / justifiée par une pièce).
   ========================================================= */
'use strict';
const Reclass = {
  VERIFIE: '08/12/2026',
  /* ---------- Grille des PLP (et certifiés, PEPS, CPE, PE) : classe normale ---------- */
  DUREES: [360, 360, 720, 720, 900, 1080, 1080, 1260, 1440, 1440], // jours (année de 360 j) pour passer de l'échelon n à n+1
  IM: [395, 446, 453, 466, 481, 497, 524, 562, 595, 634, 678],     // indices majorés au 01/01/2024 (point 4,92278 €)
  POINT: 4.92278,
  seuils() { const s = [0]; Reclass.DUREES.forEach(d => s.push(s[s.length - 1] + d)); return s; },

  /* ---------- Types de services ---------- */
  TYPES: [
    ['contr_ens', 'Contractuel enseignant, CPE ou Psy-EN (public, Éducation nationale ou Agriculture, y compris GRETA et apprentissage)'],
    ['contr_alt', 'Contractuel alternant (préparation du concours)'],
    ['aed', 'AED, AESH, AVS, MI-SE, emploi d\'avenir professeur, apprenti professeur'],
    ['contr_autre', 'Contractuel public non enseignant (autre ministère, collectivité, hôpital…)'],
    ['prive', 'Activité professionnelle privée (salarié, indépendant, auto-entrepreneur, cadre…)'],
    ['ens_prive_sc', 'Enseignement privé sous contrat (maître délégué, auxiliaire)'],
    ['ens_prive_hc', 'Enseignement privé hors contrat'],
    ['etranger', 'Enseignement à l\'étranger (validé par le ministère des Affaires étrangères)'],
    ['fonct_A', 'Fonctionnaire de catégorie A (autre corps)'],
    ['fonct_BC', 'Fonctionnaire de catégorie B ou C'],
    ['serv_nat', 'Service national actif']
  ],
  PIECES: ['Contrat de travail', 'État des services (rectorat)', 'Certificat de travail', 'Attestation employeur', 'Bulletins de salaire (premier et dernier)', 'Arrêté de nomination / d\'échelon', 'Relevé de carrière (retraite)', 'Factures / immatriculation (indépendant)', 'Attestation du ministère des Affaires étrangères', 'Document militaire', 'Autre pièce'],
  typeLib(k) { return (Reclass.TYPES.find(t => t[0] === k) || [k, k])[1]; },
  court(k) { return { contr_ens: 'Contractuel enseignant (EN ou Agriculture)', contr_alt: 'Contractuel alternant', aed: 'AED / AESH', contr_autre: 'Contractuel non enseignant', prive: 'Activité privée', ens_prive_sc: 'Privé sous contrat', ens_prive_hc: 'Privé hors contrat', etranger: 'Étranger', fonct_A: 'Fonctionnaire A', fonct_BC: 'Fonctionnaire B/C', serv_nat: 'Service national' }[k] || k; },
  PUBLIC: ['contr_ens', 'contr_alt', 'aed', 'contr_autre', 'ens_prive_sc', 'ens_prive_hc', 'etranger', 'fonct_BC', 'fonct_A', 'serv_nat'],
  CONTR: ['contr_ens', 'contr_alt', 'aed', 'contr_autre'],

  /* ---------- Dates (convention des rectorats : mois de 30 jours, année de 360 jours) ---------- */
  p(iso) { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? [+m[1], +m[2], +m[3]] : null; },
  iso(y, m, d) { return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); },
  lendemain(iso) { const [y, m, d] = Reclass.p(iso); const t = new Date(Date.UTC(y, m - 1, d + 1)); return t.toISOString().slice(0, 10); },
  veille(iso) { const [y, m, d] = Reclass.p(iso); const t = new Date(Date.UTC(y, m - 1, d - 1)); return t.toISOString().slice(0, 10); },
  // jours (30/360) entre a inclus et b exclu
  j(a, b) { const A = Reclass.p(a), B = Reclass.p(b); if (!A || !B) return 0; return (B[0] - A[0]) * 360 + (B[1] - A[1]) * 30 + (Math.min(B[2], 30) - Math.min(A[2], 30)); },
  plus360(iso, n) { let [y, m, d] = Reclass.p(iso); d = Math.min(d, 30) + Math.round(n); while (d > 30) { d -= 30; m++; } while (m > 12) { m -= 12; y++; } const dim = new Date(Date.UTC(y, m, 0)).getUTCDate(); return Reclass.iso(y, m, Math.min(d, dim)); },
  amj(n) { n = Math.max(0, Math.round(n)); const a = Math.floor(n / 360), m = Math.floor((n % 360) / 30), d = n % 30; return [a ? a + (a > 1 ? ' ans' : ' an') : '', m ? m + ' mois' : '', d ? d + (d > 1 ? ' jours' : ' jour') : ''].filter(Boolean).join(' ') || '0 jour'; },
  anneeScol() { const d = new Date(); return (d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1) + '-09-01'; },

  /* ---------- Régime applicable selon la date d'effet du classement ---------- */
  regime(d) {
    const e = d.dateEffet || '';
    if (e >= '2023-09-01') return { k: 'R2023', lib: 'Règles du décret n° 2023-729 (classements prenant effet depuis le 1er septembre 2023)' };
    if (e >= '2022-09-01') return { k: 'R2022', lib: 'Règles de 2014, plus le décret n° 2022-708 pour le 3e concours (classements du 01/09/2022 au 31/08/2023)' };
    if (e >= '2014-09-01') return { k: 'R2014', lib: 'Règles du décret n° 2014-1006 (classements du 01/09/2014 au 31/08/2022)' };
    return { k: 'AVANT', lib: 'Classement antérieur au 1er septembre 2014 (règle du « butoir » indiciaire, non modélisée)' };
  },

  /* ---------- Quotité retenue ---------- */
  quot(per, regle) {
    const q = Math.max(0, Math.min(100, Number(per.quotite || 100))) / 100;
    if (per.type === 'contr_alt') return q;
    if (per.type === 'prive') { if (regle === 'prorata') return q; if (regle === 'plein') return 1; }
    if (per.temps === 'partiel') return 1;           // temps partiel = temps plein (art. 11-7)
    return q >= 0.5 ? 1 : q;                          // temps incomplet : prorata seulement sous le mi-temps
  },
  /* coefficient (part de la durée reprise) d'un type, régime donné ; null = règle par tranches (groupe) */
  coef(per, d, R) {
    const t = per.type;
    if (t === 'fonct_A') return 0;                    // traité à part (indice égal ou immédiatement supérieur)
    if (t === 'serv_nat' || t === 'etranger' || t === 'ens_prive_sc') return 1;
    if (t === 'ens_prive_hc') return 2 / 3;
    if (t === 'aed') return 100 / 135;
    if (t === 'fonct_BC') return 2 / 3;
    if (R === 'R2023') {
      if (t === 'contr_ens' || t === 'contr_alt') return 1;   // coefficient 135 / 135 (art. 11)
      if (t === 'contr_autre' || t === 'prive') return 2 / 3; // art. 11-5 et art. 7
    } else {
      if (t === 'contr_ens' || t === 'contr_alt') return null; // art. 11-5 ancien : catégorie A par tranches
      if (t === 'contr_autre') return null;
      if (t === 'prive') {
        if (R === 'R2022' && d.concours === '3e') return 2 / 3;
        return d.disciplinePro ? 2 / 3 : 0;                    // ancien art. 7 : enseignements techniques, après 20 ans
      }
    }
    return 0;
  },
  groupe(per) { const c = per.type === 'contr_autre' ? (per.categorie || 'A') : 'A'; return 'np' + c; },
  // ancien art. 11-5 : tranches selon la catégorie
  tranches(g, n) {
    const a = n / 360;
    if (g === 'npA') return 360 * (Math.min(a, 12) / 2 + Math.max(0, a - 12) * 3 / 4);
    if (g === 'npB') return 360 * (Math.max(0, Math.min(a, 16) - 7) * 6 / 16 + Math.max(0, a - 16) * 9 / 16);
    if (g === 'npC') return 360 * (Math.max(0, a - 10) * 6 / 16);
    return n;
  },

  /* ---------- Calcul du classement d'un lauréat ---------- */
  calc(d, piecesSeules) {
    const R = Reclass.regime(d).k, al = [], lignes = [], nom = d.dateEffet;
    if (!nom) return { erreur: 'Indique la date d\'effet du classement (en général le 1er septembre de l\'année de stage).' };
    const prives = d.reglePrive || 'public';
    let pers = (d.periodes || []).filter(x => x.type && x.debut && x.fin && x.fin >= x.debut && (!piecesSeules || x.source === 'piece'));
    // services postérieurs à la nomination : ignorés
    pers = pers.map(x => Object.assign({}, x, { fin: x.fin >= nom ? Reclass.veille(nom) : x.fin })).filter(x => x.fin >= x.debut);
    // ancien art. 7 : activité privée prise en compte à partir de 20 ans
    if (R !== 'R2023' && !(R === 'R2022' && d.concours === '3e')) {
      if (d.dateNaissance) { const [y, m, j] = Reclass.p(d.dateNaissance); const a20 = Reclass.iso(y + 20, m, j); pers = pers.map(x => x.type === 'prive' && x.debut < a20 ? Object.assign({}, x, { debut: a20, _age: true }) : x).filter(x => x.fin >= x.debut); }
      else if (pers.some(x => x.type === 'prive')) al.push('Date de naissance inconnue : l\'activité privée avant 20 ans n\'a pas pu être écartée (règle d\'avant 2023).');
    }
    // ancien art. 11-5 : une interruption de plus d'un an fait perdre les services contractuels antérieurs
    const exclus = new Set();
    if (R !== 'R2023') {
      const np = pers.filter(x => ['contr_ens', 'contr_alt', 'contr_autre'].includes(x.type)).sort((a, b) => b.fin.localeCompare(a.fin));
      let cur = nom, coupe = false;
      np.forEach(x => { if (coupe) { exclus.add(x.id); return; } const gap = (Date.parse(cur) - Date.parse(Reclass.lendemain(x.fin))) / 86400000; if (gap > 365) { coupe = true; exclus.add(x.id); } else if (x.debut < cur) cur = x.debut; });
      if (exclus.size) al.push('Règle d\'avant 2023 : des services contractuels séparés de la nomination (ou du contrat suivant) par plus d\'un an d\'interruption ne sont pas repris.');
    }
    // découpage du calendrier : une même période ne compte qu'une fois (la reprise la plus favorable)
    const nominal = x => { const c = Reclass.coef(x, d, R); return (c === null ? ({ npA: .5, npB: .375, npC: .375 }[Reclass.groupe(x)]) : c) * Reclass.quot(x, prives); };
    const util = pers.filter(x => !exclus.has(x.id) && x.type !== 'fonct_A');
    const pts = Array.from(new Set(util.flatMap(x => [x.debut, Reclass.lendemain(x.fin)]))).sort();
    const parPer = {}; util.forEach(x => parPer[x.id] = { brut: 0, pond: 0 });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], len = Reclass.j(a, b); if (len <= 0) continue;
      const cov = util.filter(x => x.debut <= a && Reclass.lendemain(x.fin) >= b); if (!cov.length) continue;
      cov.sort((u, v) => nominal(v) - nominal(u));
      const w = cov[0]; parPer[w.id].brut += len; parPer[w.id].pond += len * Reclass.quot(w, prives);
      cov.slice(1).forEach(x => { parPer[x.id].chev = (parPer[x.id].chev || 0) + len; });
    }
    const grp = {}; let total = 0;
    (d.periodes || []).forEach(x0 => {
      const x = pers.find(y => y.id === x0.id);
      const L = { per: x0, brut: x ? Reclass.j(x.debut, Reclass.lendemain(x.fin)) : 0, retenu: 0, taux: '', note: [] };
      if (piecesSeules && x0.source !== 'piece') { L.exclue = 'déclaration sans pièce'; lignes.push(L); return; }
      if (!x) { L.exclue = x0.fin && nom && x0.debut >= nom ? 'après la nomination' : 'dates incomplètes'; lignes.push(L); return; }
      if (exclus.has(x.id)) { L.exclue = 'interruption de plus d\'un an'; lignes.push(L); return; }
      if (x.type === 'fonct_A') { L.note.push('classement à l\'indice égal ou immédiatement supérieur (calcul à part)'); lignes.push(L); return; }
      if (x._age) L.note.push('compté à partir de 20 ans');
      const pp = parPer[x.id] || { brut: 0, pond: 0 }, c = Reclass.coef(x, d, R);
      if (pp.chev) L.note.push(Reclass.amj(pp.chev) + ' déjà comptés par une autre période');
      if (Reclass.quot(x, prives) < 1) L.note.push('quotité ' + (x.quotite || 100) + ' %');
      if (c === null) { const g = Reclass.groupe(x); grp[g] = (grp[g] || 0) + pp.pond; L.taux = { npA: '½ puis ¾', npB: '0, 6/16, 9/16', npC: '6/16 après 10 ans' }[g]; L.groupe = g; }
      else { L.retenu = pp.pond * c; total += L.retenu; L.taux = c === 1 ? '100 %' : c === 2 / 3 ? '2/3' : c === 100 / 135 ? '100/135' : Math.round(c * 100) + ' %'; if (!c) L.note.push(x.type === 'prive' ? 'activité privée non reprise pour ce concours avant 2023' : 'non repris'); }
      lignes.push(L);
    });
    Object.keys(grp).forEach(g => { const r = Reclass.tranches(g, grp[g]); total += r; lignes.filter(L => L.groupe === g).forEach(L => { L.retenuGroupe = r; }); });
    // bonification des contractuels alternants (art. 11-9, depuis 2023)
    let bonif = 0;
    if (R === 'R2023' && pers.some(x => x.type === 'contr_alt')) { bonif = 60; total += 60; }
    if (R === 'AVANT') al.push('Classement avant le 01/09/2014 : la reprise des contractuels dépendait aussi de leur ancien indice (« butoir ») ; le résultat ci-dessous n\'est qu\'un ordre de grandeur selon les règles de 2014.');
    if (d.dateEffet < '2017-09-01') al.push('Classement antérieur au 01/09/2017 : la grille a changé (PPCR) et l\'échelon a été reclassé en 2017 ; comparer avec prudence.');
    const res = Reclass.echelon(total);
    // fonctionnaire de catégorie A : indice égal ou immédiatement supérieur
    let alt = null;
    const fa = pers.filter(x => x.type === 'fonct_A' && Number(x.indice)).sort((a, b) => b.fin.localeCompare(a.fin))[0];
    if (fa) { const i = Reclass.IM.findIndex(v => v >= Number(fa.indice)); alt = i < 0 ? { ech: 11, reliquat: 0, im: Reclass.IM[10] } : { ech: i + 1, reliquat: 0, im: Reclass.IM[i] }; }
    else if (pers.some(x => x.type === 'fonct_A')) al.push('Fonctionnaire de catégorie A : indique l\'indice majoré détenu pour comparer.');
    let final = res, choix = 'reprise des services';
    if (alt && (alt.im > res.im || (alt.im === res.im && alt.reliquat > res.reliquat))) { final = alt; choix = 'classement à l\'indice égal ou immédiatement supérieur (fonctionnaire de catégorie A)'; }
    // maintien de la rémunération antérieure d'un contractuel
    const m = piecesSeules && d.indiceContr && d.srcIndice !== 'piece' ? { nonJustifie: true } : Reclass.maintien(d, pers, final);
    if (final.ech === 11) al.push('Le classement ne peut pas dépasser le 11e échelon de la classe normale (pas de classement dans un grade d\'avancement).');
    return { R, regimeLib: Reclass.regime(d).lib, lignes, total, bonif, res, alt, final, choix, maintien: m, alertes: al, prochain: final.ech < 11 ? Reclass.plus360(nom, Reclass.DUREES[final.ech - 1] - final.reliquat) : null };
  },
  echelon(total) {
    const s = Reclass.seuils(); let e = 1; for (let i = 1; i < s.length; i++) if (total >= s[i] - 1e-6) e = i + 1;
    return { ech: e, reliquat: Math.max(0, Math.floor(total - s[e - 1] + 1e-6)), im: Reclass.IM[e - 1] };
  },
  maintien(d, pers, final) {
    const ref = Number(d.indiceContr || 0); if (!ref) return null;
    const debut = Reclass.iso(Reclass.p(d.dateEffet)[0] - 1, Reclass.p(d.dateEffet)[1], Reclass.p(d.dateEffet)[2]);
    let n = 0; pers.filter(x => Reclass.CONTR.includes(x.type)).forEach(x => { const a = x.debut > debut ? x.debut : debut, b = Reclass.lendemain(x.fin); if (b > a) n += Reclass.j(a, b); });
    const ok = n >= 180, plaf = Reclass.IM[10];
    return { ref, jours: n, ok, applique: ok && ref > final.im, indice: Math.min(ref, plaf), plafonne: ref > plaf };
  },

  /* ---------- Indice d'un contractuel (grille académique Orléans-Tours, 25/10/2017) ---------- */
  /* Grilles académiques d'Orléans-Tours, tenues pour en vigueur jusqu'à preuve du contraire (documents fournis le 08/12/2026) :
     - contractuels enseignants, CPE, Psy-EN du public : grille du 25/10/2017 (niveaux 1 et 2 non utilisés) ;
     - maîtres délégués du privé sous contrat : grille mise à jour au 01/01/2024 (niveaux 1 et 2 non utilisés). */
  GRILLE: { 1: [367, 388, 410, 431, 453, 475, 498, 523, 548, 573, 598, 623, 650, 680, 710, 741, 783, 821], 2: [321, 337, 354, 372, 389, 407, 425, 457, 489, 521, 553, 585, 620],
    MD1: [376, 393, 415, 436, 458, 480, 503, 528, 553, 578, 603, 628, 655, 685, 715, 746, 788, 826], MD2: [366, 373, 377, 394, 412, 430, 462, 494, 526, 558, 590, 625] },
  // niveau maximal atteignable par la seule expérience (au-delà : 17-18 en 1re catégorie, sans tranche d'expérience)
  NIVMAX: { 1: 16, 2: 13, MD1: 16, MD2: 12 },
  CATLIB: { 1: 'contractuel du public, 1re catégorie', 2: 'contractuel du public, 2e catégorie', MD1: 'maître délégué, 1re catégorie', MD2: 'maître délégué, 2e catégorie' },
  MINI_TRAITEMENT: 366,
  contrCoef(per) {
    if (['contr_ens', 'contr_alt', 'ens_prive_sc', 'ens_prive_hc', 'etranger', 'aed'].includes(per.type)) return 1;
    if (per.type === 'prive') return per.lien ? 2 / 3 : 0;
    if (['contr_autre', 'fonct_A', 'fonct_BC'].includes(per.type)) return 2 / 3;
    return 0;
  },
  calcContr(d, piecesSeules, auJour) {
    const dr = auJour || d.dateRecrutement; if (!dr) return { erreur: 'Indique la date du premier recrutement comme contractuel dans l\'académie.' };
    const pers = (d.periodes || []).filter(x => x.type && x.debut && x.fin && x.fin >= x.debut && x.debut < dr && (!piecesSeules || x.source === 'piece')).map(x => Object.assign({}, x, { fin: x.fin >= dr ? Reclass.veille(dr) : x.fin }));
    const pts = Array.from(new Set(pers.flatMap(x => [x.debut, Reclass.lendemain(x.fin)]))).sort();
    const val = x => Reclass.contrCoef(x) * Math.max(0, Math.min(100, Number(x.quotite || 100))) / 100;
    const ret = {}; let total = 0;
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], len = Reclass.j(a, b); const cov = pers.filter(x => x.debut <= a && Reclass.lendemain(x.fin) >= b).sort((u, v) => val(v) - val(u)); if (!cov.length || len <= 0) continue; const r = len * val(cov[0]); ret[cov[0].id] = (ret[cov[0].id] || 0) + r; total += r; }
    const cat = Reclass.GRILLE[d.categorieContr] ? d.categorieContr : '1', g = Reclass.GRILLE[cat], X = (total + 1e-6) / 360;
    const niv = Math.min(Reclass.NIVMAX[cat], X < 2 ? 3 : 4 + Math.floor((X - 2) / 3));
    const md = /^MD/.test(cat), im = g[niv - 1];
    return { total, ret, cat, md, niveau: niv, im, im5: md ? im : im + 5, X, plafond: niv === Reclass.NIVMAX[cat] && (4 + Math.floor((X - 2) / 3)) > niv };
  },

  /* ---------- Page ---------- */
  cur: null, onglet: 'lau',
  nouveau(pid) {
    const p = pid ? P.get(pid) : null;
    Reclass.cur = { id: uid(), pid: pid || '', nomLibre: '', corps: 'PLP', concours: 'externe', disciplinePro: true, dateNaissance: p && p.dateNaissance || '', srcNaissance: p && p.dateNaissance ? 'piece' : 'declare', dateEffet: Reclass.anneeScol(), reglePrive: 'public', indiceContr: '', srcIndice: 'declare', notifie: { ech: '', a: '', m: '', j: '', date: '', source: 'declare' }, categorieContr: '1', dateRecrutement: '', periodes: [], notes: '', mode: 'lau', cree: nowISO(), par: ME.id };
    Reclass.onglet = 'lau'; Reclass.aller();
  },
  ouvrir(id) { const r = (D.reclassements || []).find(x => x.id === id); if (!r) return; Reclass.cur = JSON.parse(JSON.stringify(r)); Reclass.onglet = r.mode === 'contr' ? 'contr' : 'lau'; Reclass.aller(); },
  aller() { if (location.hash === '#/reclassement') App.route(); else App.go('reclassement'); },
  figerMode() { if (Reclass.cur && (Reclass.onglet === 'lau' || Reclass.onglet === 'contr')) Reclass.cur.mode = Reclass.onglet; },
  resumeDe(d) { if (d.mode === 'contr') { const r = Reclass.calcContr(d, false); return r.erreur ? '' : `contractuel : niveau ${r.niveau} (IM ${r.md ? r.im : r.im5}), ${Reclass.amj(r.total)} d'expérience`; } const r = Reclass.calc(d, false); return r.erreur ? '' : `${r.final.ech}e échelon, reliquat ${Reclass.amj(r.final.reliquat)} (IM ${r.final.im})`; },
  fermer() { Reclass.cur = null; App.route(); },
  page() {
    if (!Reclass.cur) return Reclass.liste();
    const d = Reclass.cur, p = d.pid ? P.get(d.pid) : null, ed = can('adh.modifier');
    const src = (k) => `<select class="rc-src" onchange="Reclass.cur.${k}=this.value;Reclass.maj()">${UI.opts([['declare', '🗣 déclaré par l\'agent'], ['piece', '📎 justifié par une pièce']], d[k])}</select>`;
    $('#main').innerHTML = `<div class="ph"><div><h1>Reclassement — estimation</h1><p class="sub">${p ? 'Fiche : <a href="#/fiche/' + esc(p.id) + '">' + esc(P.full(p)) + '</a>' : esc(d.nomLibre || 'Simulation sans fiche')} · règles vérifiées le ${Reclass.VERIFIE}</p></div>
      <div class="actions"><button class="btn sec" onclick="Reclass.fermer()">← Liste</button>${ed ? '<button class="btn" onclick="Reclass.enregistrer()">💾 Enregistrer</button>' : ''}<button class="btn sec" onclick="Reclass.imprimer()" title="Fiche technique (interne)">📄 Fiche PDF</button><button class="btn" onclick="ReclassIO.recap()" title="Document clair à remettre au collègue">🧾 Récapitulatif pour le collègue</button><button class="btn sec" onclick="ReclassIO.exporter()" title="Fichier texte réimportable">⇩ Exporter</button></div></div>
      <div class="card" style="border-left:4px solid #E86800"><b>Estimation, pas une décision.</b> <span class="small">Le calcul applique les textes tels que nous les comprenons ; le rectorat peut retenir d'autres périodes ou d'autres justificatifs. Chaque donnée porte son origine : <b>🗣 déclarée</b> par l'agent ou <b>📎 justifiée</b> par une pièce reçue. Deux résultats sont donnés : pièces seules, et pièces + déclarations.</span></div>
      ${UI.tabs('rctabs', [['lau', 'Classement du lauréat (titularisation)'], ['contr', 'Indice de contractuel'], ['regles', 'Règles & sources']], Reclass.onglet, '(k=>{Reclass.onglet=k;App.route()})')}
      <div id="rcbody"></div>`;
    $('#rcbody').innerHTML = Reclass.onglet === 'regles' ? Reclass.regles() : Reclass.formulaire(src) + '<div id="rcres"></div>';
    if (Reclass.onglet !== 'regles') { Reclass.rendrePeriodes(); Reclass.maj(); }
  },
  formulaire(src) {
    const d = Reclass.cur, lau = Reclass.onglet === 'lau';
    const lien = d.pid ? '' : `<div class="f" style="flex:2"><label>Nom (simulation sans fiche)</label><input value="${esc(d.nomLibre)}" oninput="Reclass.cur.nomLibre=this.value"></div><div class="f"><label>Lier à une fiche</label><input placeholder="Rechercher un nom…" oninput="Reclass.chercher(this.value)"><div id="rc_fi" class="small"></div></div>`;
    return `<div class="card"><h3 style="margin-top:0">L'agent</h3><div class="frow">${lien}
      <div class="f"><label>Date de naissance</label><input type="date" value="${esc(d.dateNaissance)}" onchange="Reclass.cur.dateNaissance=this.value;Reclass.maj()">${src('srcNaissance')}</div></div>
      ${lau ? `<div class="frow"><div class="f"><label>Corps</label><select onchange="Reclass.cur.corps=this.value;Reclass.maj()">${UI.opts([['PLP', 'Professeur de lycée professionnel'], ['CERT', 'Certifié (CAPES/CAPET)'], ['PEPS', 'Professeur d\'EPS'], ['CPE', 'CPE'], ['PE', 'Professeur des écoles']], d.corps)}</select></div>
        <div class="f"><label>Concours</label><select onchange="Reclass.cur.concours=this.value;Reclass.maj()">${UI.opts([['externe', 'Externe'], ['interne', 'Interne'], ['3e', 'Troisième concours'], ['reserve', 'Réservé / examen professionnalisé'], ['liste', 'Liste d\'aptitude / autre']], d.concours)}</select></div>
        <div class="f"><label>Discipline</label><select onchange="Reclass.cur.disciplinePro=this.value==='1';Reclass.maj()">${UI.opts([['1', 'Professionnelle ou technologique'], ['0', 'Générale']], d.disciplinePro ? '1' : '0')}</select></div>
        <div class="f"><label>Date d'effet du classement</label><input type="date" value="${esc(d.dateEffet)}" onchange="Reclass.cur.dateEffet=this.value;Reclass.maj()"></div></div>
      <div class="frow"><div class="f"><label>Dernier indice majoré de contractuel</label><input inputmode="numeric" value="${esc(d.indiceContr)}" oninput="Reclass.cur.indiceContr=this.value.replace(/\\D/g,'');Reclass.maj()" placeholder="ex. 453">${src('srcIndice')}</div>
        <div class="f"><label>Activité privée : quotité</label><select onchange="Reclass.cur.reglePrive=this.value;Reclass.maj()">${UI.opts([['public', 'Comme les services publics (prorata sous le mi-temps)'], ['prorata', 'Toujours au prorata de la quotité'], ['plein', 'Sans proratisation']], d.reglePrive)}</select><span class="small mut">Pratique variable selon les rectorats : à vérifier.</span></div></div>
      <details ${d.notifie && d.notifie.ech ? 'open' : ''}><summary style="cursor:pointer;font-weight:600">Classement notifié par le rectorat (pour comparer)</summary><div class="frow" style="margin-top:.5rem">
        <div class="f" style="max-width:110px"><label>Échelon</label><input inputmode="numeric" value="${esc(d.notifie.ech)}" oninput="Reclass.cur.notifie.ech=this.value;Reclass.maj()"></div>
        <div class="f" style="max-width:90px"><label>Reliquat : ans</label><input inputmode="numeric" value="${esc(d.notifie.a)}" oninput="Reclass.cur.notifie.a=this.value;Reclass.maj()"></div>
        <div class="f" style="max-width:90px"><label>mois</label><input inputmode="numeric" value="${esc(d.notifie.m)}" oninput="Reclass.cur.notifie.m=this.value;Reclass.maj()"></div>
        <div class="f" style="max-width:90px"><label>jours</label><input inputmode="numeric" value="${esc(d.notifie.j)}" oninput="Reclass.cur.notifie.j=this.value;Reclass.maj()"></div>
        <div class="f"><label>Arrêté notifié le</label><input type="date" value="${esc(d.notifie.date)}" onchange="Reclass.cur.notifie.date=this.value;Reclass.maj()"></div>
        <div class="f"><label>Origine</label><select onchange="Reclass.cur.notifie.source=this.value;Reclass.maj()">${UI.opts([['declare', '🗣 déclaré par l\'agent'], ['piece', '📎 arrêté transmis']], d.notifie.source)}</select></div></div></details>`
      : `<div class="frow"><div class="f"><label>Catégorie de contractuel</label><select onchange="Reclass.cur.categorieContr=this.value;Reclass.maj()">${UI.opts([['1', 'Public, 1re catégorie (lycée pro : tout diplôme ; général et techno : bac+3)'], ['2', 'Public, 2e catégorie (général et techno sous bac+3)'], ['MD1', 'Privé sous contrat : maître délégué 1re catégorie'], ['MD2', 'Privé sous contrat : maître délégué 2e catégorie']], d.categorieContr)}</select></div>
        <div class="f"><label>Premier recrutement dans l'académie</label><input type="date" value="${esc(d.dateRecrutement)}" onchange="Reclass.cur.dateRecrutement=this.value;Reclass.maj()"></div>
        <div class="f"><label>Indice actuel (fiche de paie)</label><input inputmode="numeric" value="${esc(d.indiceContr)}" oninput="Reclass.cur.indiceContr=this.value.replace(/\\D/g,'');Reclass.maj()">${src('srcIndice')}</div></div>
        <p class="small mut">Pour l'indice de contractuel, l'expérience privée ne compte que si elle est <b>en lien avec la discipline enseignée</b> (case « lien » dans le tableau).</p>`}
      </div>
      <div class="card"><h3 style="margin-top:0">Services et activités antérieurs</h3><div id="rcper"></div>
      <p><button class="btn sm" onclick="Reclass.ajouter()">+ Ajouter une période</button> <button class="btn sm ghost" onclick="Reclass.coller()">Coller plusieurs périodes…</button></p>
      <div class="f"><label>Notes</label><textarea oninput="Reclass.cur.notes=this.value" style="min-height:50px">${esc(d.notes || '')}</textarea></div></div>`;
  },
  rendrePeriodes() {
    const d = Reclass.cur, el = $('#rcper'); if (!el) return; const lau = Reclass.onglet === 'lau';
    el.innerHTML = d.periodes.length ? `<div class="tablewrap"><table><thead><tr><th>Nature</th><th>Employeur / fonction</th><th>Du</th><th>Au</th><th>Quotité %</th><th>Précision</th><th>Origine</th><th></th></tr></thead><tbody>${d.periodes.map((x, i) => `<tr>
      <td><select onchange="Reclass.setP(${i},'type',this.value,true)" style="max-width:190px">${UI.opts(Reclass.TYPES.map(t => [t[0], Reclass.court(t[0])]), x.type)}</select></td>
      <td><input value="${esc(x.employeur || '')}" oninput="Reclass.setP(${i},'employeur',this.value)" style="min-width:130px"><input class="small" value="${esc(x.remarque || '')}" oninput="Reclass.cur.periodes[${i}].remarque=this.value" placeholder="remarque interne (doute, quotité inconnue…)" style="min-width:130px;margin-top:.2rem;font-size:.78rem"></td>
      <td><input type="date" value="${esc(x.debut || '')}" onchange="Reclass.setP(${i},'debut',this.value)"></td>
      <td><input type="date" value="${esc(x.fin || '')}" onchange="Reclass.setP(${i},'fin',this.value)"></td>
      <td><input inputmode="numeric" value="${esc(x.quotite || 100)}" oninput="Reclass.setP(${i},'quotite',this.value)" style="width:60px"></td>
      <td class="small">${x.type === 'contr_autre' ? `cat. <select onchange="Reclass.setP(${i},'categorie',this.value)">${UI.opts(['A', 'B', 'C'], x.categorie || 'A')}</select>` : ''}
        ${Reclass.PUBLIC.includes(x.type) && x.type !== 'contr_alt' ? `<select onchange="Reclass.setP(${i},'temps',this.value)">${UI.opts([['incomplet', 'temps incomplet'], ['partiel', 'temps partiel']], x.temps || 'incomplet')}</select>` : ''}
        ${x.type === 'fonct_A' ? `IM détenu <input inputmode="numeric" value="${esc(x.indice || '')}" oninput="Reclass.setP(${i},'indice',this.value)" style="width:60px">` : ''}
        ${x.type === 'prive' && !lau ? `<label class="chk"><input type="checkbox" ${x.lien ? 'checked' : ''} onchange="Reclass.setP(${i},'lien',this.checked)"> lien avec la discipline</label>` : ''}</td>
      <td><select onchange="Reclass.setP(${i},'source',this.value,true)">${UI.opts([['declare', '🗣 déclaré'], ['piece', '📎 pièce']], x.source)}</select>${x.source === 'piece' ? `<br><select onchange="Reclass.setP(${i},'piece',this.value)" class="small">${UI.opts(Reclass.PIECES, x.piece, '— quelle pièce ? —')}</select>` : ''}</td>
      <td class="nowrap"><a href="#" title="Dupliquer" onclick="Reclass.dupliquer(${i});return false">⧉</a> <a href="#" title="Supprimer" onclick="Reclass.cur.periodes.splice(${i},1);Reclass.rendrePeriodes();Reclass.maj();return false">✕</a></td></tr>`).join('')}</tbody></table></div>` : '<p class="small mut">Aucune période. Ajoute chaque contrat, emploi ou activité (une ligne par période continue à quotité constante).</p>';
  },
  setP(i, k, v, rerender) { const x = Reclass.cur.periodes[i]; x[k] = v; if (k === 'source' && v !== 'piece') x.piece = ''; if (rerender) Reclass.rendrePeriodes(); Reclass.maj(); },
  ajouter() { Reclass.cur.periodes.push({ id: uid(), type: Reclass.onglet === 'contr' ? 'prive' : 'contr_ens', employeur: '', debut: '', fin: '', quotite: 100, temps: 'incomplet', categorie: 'A', source: 'declare', piece: '' }); Reclass.rendrePeriodes(); },
  dupliquer(i) { const x = JSON.parse(JSON.stringify(Reclass.cur.periodes[i])); x.id = uid(); x.debut = x.fin ? Reclass.lendemain(x.fin) : ''; x.fin = ''; Reclass.cur.periodes.splice(i + 1, 0, x); Reclass.rendrePeriodes(); },
  async coller() {
    const t = await UI.prompt('Coller des périodes', 'Une période par ligne : « du ; au ; nature ; employeur ; quotité ». Dates JJ/MM/AAAA. Nature : contractuel, alternant, AED, AESH, privé, sous contrat, hors contrat, étranger, fonctionnaire, service national. Elles sont enregistrées comme « déclarées ».', '', 'textarea');
    if (!t) return;
    const dt = s => { const m = String(s || '').trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); return m ? Reclass.iso(+m[3], +m[2], +m[1]) : (/^\d{4}-\d{2}-\d{2}$/.test(String(s).trim()) ? String(s).trim() : ''); };
    const ty = s => { s = norm(s); return /altern/.test(s) ? 'contr_alt' : /aed|aesh|avs|surveill|assistant/.test(s) ? 'aed' : /hors contrat/.test(s) ? 'ens_prive_hc' : /sous contrat|delegue/.test(s) ? 'ens_prive_sc' : /etranger/.test(s) ? 'etranger' : /fonctionnaire/.test(s) ? 'fonct_BC' : /service national|militaire/.test(s) ? 'serv_nat' : /contractuel|vacataire|greta/.test(s) ? 'contr_ens' : 'prive'; };
    let n = 0; t.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => { const c = l.split(/\t|;/).map(x => x.trim()); const a = dt(c[0]), b = dt(c[1]); if (!a || !b) return; Reclass.cur.periodes.push({ id: uid(), type: ty(c[2] || ''), employeur: c[3] || '', debut: a, fin: b, quotite: Number(String(c[4] || '100').replace(/[^\d.,]/g, '').replace(',', '.')) || 100, temps: 'incomplet', categorie: 'A', source: 'declare', piece: '' }); n++; });
    UI.toast(n + ' période(s) ajoutée(s)', n ? 'g' : 'r'); Reclass.rendrePeriodes(); Reclass.maj();
  },
  chercher(q) {
    const el = $('#rc_fi'); if (!el) return; q = norm(q); if (q.length < 2) { el.innerHTML = ''; return; }
    el.innerHTML = P.visibles().filter(p => norm(P.full(p)).includes(q)).slice(0, 8).map(p => `<div><a href="#" onclick="Reclass.lier('${p.id}');return false">${esc(P.full(p))}</a> <span class="mut">${esc(P.etab(p))}</span></div>`).join('') || '<span class="mut">aucune fiche</span>';
  },
  lier(pid) { const p = P.get(pid); if (!p) return; Reclass.cur.pid = pid; if (!Reclass.cur.dateNaissance && p.dateNaissance) { Reclass.cur.dateNaissance = p.dateNaissance; Reclass.cur.srcNaissance = 'piece'; } App.route(); },

  /* ---------- Affichage du résultat ---------- */
  maj() {
    const el = $('#rcres'); if (!el) return; const d = Reclass.cur;
    el.innerHTML = Reclass.onglet === 'contr' ? Reclass.htmlContr(d) : Reclass.htmlLau(d);
  },
  bloc(r, titre, couleur) {
    if (r.erreur) return `<div class="card"><p class="mut">${esc(r.erreur)}</p></div>`;
    const f = r.final, m = r.maintien;
    return `<div class="card" style="border-top:4px solid ${couleur}"><h3 style="margin-top:0">${titre}</h3>
      <div class="tiles"><div class="tile"><div class="n">${f.ech}<sup>e</sup></div><div class="l">échelon (classe normale)</div></div><div class="tile"><div class="n" style="font-size:1.15rem">${esc(Reclass.amj(f.reliquat))}</div><div class="l">ancienneté conservée dans l'échelon</div></div><div class="tile"><div class="n">${f.im}</div><div class="l">indice majoré (${fmtEUR(f.im * Reclass.POINT)} brut/mois)</div></div>
      ${m && m.applique && !m.nonJustifie ? `<div class="tile"><div class="n">${m.indice}</div><div class="l">indice maintenu à titre personnel${m.plafonne ? ' (plafonné)' : ''}</div></div>` : ''}</div>
      <p class="small">Ancienneté reprise : <b>${esc(Reclass.amj(r.total))}</b>${r.bonif ? ' (dont 2 mois de bonification d\'alternant)' : ''} · ${esc(r.choix)}${r.prochain ? ` · prochain échelon estimé le <b>${fmtDate(r.prochain)}</b> (à l'ancienneté, sans accélération de carrière)` : ''}</p>
      ${m && m.nonJustifie ? '<p class="small mut">Indice de contractuel seulement déclaré : maintien de rémunération non évalué sur pièces (joindre la dernière fiche de paie).</p>' : ''}
      ${m && !m.nonJustifie ? `<p class="small">${m.applique ? `Maintien de la rémunération de contractuel : l'indice ${m.ref} est supérieur à celui du classement, et l'agent compte ${esc(Reclass.amj(m.jours))} de services contractuels dans les 12 mois précédant la nomination (6 mois exigés).` : m.ok ? `Pas de maintien nécessaire : le classement (IM ${f.im}) est au moins égal à l'indice de contractuel (${m.ref}).` : `<span style="color:#C80030">Maintien de rémunération impossible : seulement ${esc(Reclass.amj(m.jours))} de services contractuels dans les 12 mois précédant la nomination (6 mois exigés).</span>`}</p>` : ''}</div>`;
  },
  htmlLau(d) {
    const A = Reclass.calc(d, true), B = Reclass.calc(d, false);
    if (B.erreur) return `<div class="card"><p class="mut">${esc(B.erreur)}</p></div>`;
    const decl = d.periodes.filter(x => x.source !== 'piece'), manq = d.periodes.filter(x => x.source === 'piece' && !x.piece);
    let comp = '';
    const n = d.notifie || {};
    if (n.ech) {
      const s = Reclass.seuils(), notif = s[Math.max(0, Math.min(10, Number(n.ech) - 1))] + Number(n.a || 0) * 360 + Number(n.m || 0) * 30 + Number(n.j || 0);
      const ecart = Math.round(B.total - notif), ecA = Math.round(A.total - notif);
      comp = `<div class="card" style="border-left:4px solid ${ecA > 30 ? '#C80030' : ecart > 30 ? '#E86800' : '#2e7d32'}"><h3 style="margin-top:0">Comparaison avec le classement notifié ${n.source === 'piece' ? '📎' : '🗣'}</h3>
        <p>Notifié : <b>${esc(n.ech)}<sup>e</sup> échelon</b>, reliquat ${esc(Reclass.amj(Number(n.a || 0) * 360 + Number(n.m || 0) * 30 + Number(n.j || 0)))}.</p>
        <p>Écart avec l'estimation sur pièces : <b>${ecA > 0 ? '+' : ''}${esc(ecA < 0 ? '−' + Reclass.amj(-ecA) : Reclass.amj(ecA))}</b> · avec les déclarations : <b>${ecart > 0 ? '+' : ''}${esc(ecart < 0 ? '−' + Reclass.amj(-ecart) : Reclass.amj(ecart))}</b></p>
        <p class="small">${ecA > 30 ? 'L\'estimation sur pièces dépasse le classement notifié : demander au rectorat le détail du calcul (périodes retenues, taux appliqués), puis, si l\'écart se confirme, former un recours gracieux auprès du recteur.' : ecart > 30 ? 'L\'écart vient des périodes seulement déclarées : réunir les pièces manquantes avant toute démarche.' : 'Pas d\'écart significatif (moins d\'un mois).'}
        ${n.date ? ` Recours contentieux possible devant le tribunal administratif dans les 2 mois suivant la notification (du ${fmtDate(n.date)}), soit jusqu'au <b>${fmtDate(Reclass.limite(n.date))}</b> ; un recours gracieux dans ce délai le prolonge une fois.` : ' Indique la date de notification pour calculer le délai de recours.'}</p></div>`;
    }
    const L = B.lignes.map(l => `<tr${l.exclue ? ' style="opacity:.55"' : ''}><td>${esc(Reclass.court(l.per.type))}${l.per.categorie && l.per.type === 'contr_autre' ? ' ' + esc(l.per.categorie) : ''}<div class="small mut">${esc(l.per.employeur || '')}</div></td><td class="nowrap small">${fmtDate(l.per.debut)} → ${fmtDate(l.per.fin)}</td><td class="small">${esc(Reclass.amj(l.brut))}</td><td>${esc(l.taux || '')}</td><td><b>${l.exclue ? '—' : l.groupe ? '<span class="small">voir total</span>' : esc(Reclass.amj(l.retenu))}</b></td><td>${l.per.source === 'piece' ? '📎 ' + esc(l.per.piece || 'pièce à préciser') : '🗣 déclaré'}</td><td class="small">${esc([l.exclue, ...l.note].filter(Boolean).join(' ; '))}</td></tr>`).join('');
    const grp = Array.from(new Set(B.lignes.filter(l => l.groupe).map(l => l.groupe))).map(g => `<tr><td colspan="4" class="small">Contractuels ${g.slice(2)} (ancien art. 11-5, par tranches)</td><td colspan="3"><b>${esc(Reclass.amj(B.lignes.find(l => l.groupe === g).retenuGroupe))}</b></td></tr>`).join('');
    return `<div class="card"><p class="small" style="margin:0"><b>Régime appliqué :</b> ${esc(B.regimeLib)}.${['CERT', 'PEPS', 'CPE', 'PE'].includes(d.corps) ? ' Même grille et même coefficient (135) que les PLP.' : ''}</p>
      ${B.alertes.length ? `<ul class="small" style="color:#a04000;margin:.4rem 0 0">${B.alertes.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}</div>
      <div class="grid g2">${Reclass.bloc(A, '📎 Sur pièces justificatives seules', '#2e7d32')}${Reclass.bloc(B, '🗣 + 📎 Avec les déclarations de l\'agent', '#601080')}</div>
      ${comp}
      <div class="card"><h3 style="margin-top:0">Détail des périodes (avec déclarations)</h3><div class="tablewrap"><table><thead><tr><th>Nature</th><th>Période</th><th>Durée</th><th>Taux</th><th>Reprise</th><th>Origine</th><th>Remarques</th></tr></thead><tbody>${L}${grp}</tbody></table></div>
      ${decl.length || manq.length ? `<h3>Pièces à réunir</h3><ul class="small">${decl.map(x => `<li>${esc(Reclass.court(x.type))} ${esc(x.employeur || '')} du ${fmtDate(x.debut)} au ${fmtDate(x.fin)} : ${esc(Reclass.pieceConseillee(x.type))}</li>`).join('')}${manq.map(x => `<li>${esc(Reclass.court(x.type))} du ${fmtDate(x.debut)} au ${fmtDate(x.fin)} : préciser la pièce reçue</li>`).join('')}${d.indiceContr && d.srcIndice !== 'piece' ? '<li>Dernier indice de contractuel : dernière fiche de paie</li>' : ''}${d.dateNaissance && d.srcNaissance !== 'piece' ? '<li>Date de naissance : pièce d\'identité (utile pour l\'activité privée avant 2023)</li>' : ''}</ul>` : '<p class="small" style="color:#2e7d32">Toutes les périodes sont justifiées par une pièce.</p>'}</div>`;
  },
  pieceConseillee(t) { return { contr_ens: 'état des services du rectorat employeur, ou contrats + premier et dernier bulletins', contr_alt: 'contrat d\'alternant', aed: 'contrats ou état des services', contr_autre: 'état des services avec la catégorie (A, B, C) et la quotité', prive: 'certificat de travail ou attestation employeur (dates, quotité) ; indépendant : immatriculation et factures', ens_prive_sc: 'état des services du rectorat', ens_prive_hc: 'contrats et bulletins', etranger: 'attestation validée par le ministère des Affaires étrangères', fonct_A: 'dernier arrêté d\'échelon et grille du corps', fonct_BC: 'dernier arrêté d\'échelon et état des services', serv_nat: 'état signalétique et des services militaires' }[t] || 'justificatif'; },
  limite(iso) { let [y, m, d] = Reclass.p(iso); m += 2; if (m > 12) { m -= 12; y++; } const dim = new Date(Date.UTC(y, m, 0)).getUTCDate(); let r = Reclass.iso(y, m, Math.min(d, dim)); const w = new Date(r + 'T12:00:00Z').getUTCDay(); if (w === 6) r = Reclass.lendemain(Reclass.lendemain(r)); else if (w === 0) r = Reclass.lendemain(r); return r; },
  htmlContr(d) {
    const A = Reclass.calcContr(d, true), B = Reclass.calcContr(d, false);
    if (B.erreur) return `<div class="card"><p class="mut">${esc(B.erreur)}</p></div>`;
    const ref = d.dateRef || todayISO(), C = ref > d.dateRecrutement ? Reclass.calcContr(d, false, Reclass.lendemain(ref)) : null;
    const imTile = r => r.md ? `<div class="tile"><div class="n">${r.im}</div><div class="l">indice majoré (grille au 01/01/2024)</div></div>` : `<div class="tile"><div class="n">${r.im}</div><div class="l">IM grille 2017${r.im5 !== r.im ? ` · ${r.im5} avec les 5 points de 2024 (à confirmer)` : ''}</div></div>`;
    const mini = r => (r.md ? r.im : r.im) < Reclass.MINI_TRAITEMENT ? `<p class="small" style="color:#a04000">Indice inférieur au minimum de traitement de la fonction publique (IM ${Reclass.MINI_TRAITEMENT}) : l'agent doit être payé au moins sur cette base.</p>` : '';
    const b = (r, t, c) => `<div class="card" style="border-top:4px solid ${c}"><h3 style="margin-top:0">${t}</h3><div class="tiles"><div class="tile"><div class="n" style="font-size:1.15rem">${esc(Reclass.amj(r.total))}</div><div class="l">expérience reprise</div></div><div class="tile"><div class="n">${r.niveau}</div><div class="l">niveau · ${esc(Reclass.CATLIB[r.cat])}</div></div>${imTile(r)}</div>${r.plafond ? '<p class="small">Niveau maximal atteignable par l\'expérience seule.</p>' : ''}${mini(r)}</div>`;
    const act = Number(d.indiceContr || 0);
    return `<div class="card small" style="border-left:4px solid #E86800">Grilles de l'académie d'Orléans-Tours, tenues pour en vigueur : contractuels du public (25/10/2017) et maîtres délégués du privé (01/01/2024). Entrée au niveau 3 (niveaux 1 et 2 non utilisés), puis un niveau par tranche de 3 ans d'expérience. Expérience reprise, au prorata de la quotité : 100 % pour l'enseignement dans le public ou le privé sous contrat (Éducation nationale ou Agriculture) et pour AED, AVS, AESH ; 2/3 pour l'expérience professionnelle <b>en rapport avec la discipline professionnelle ou technologique enseignée</b> ; 2/3 pour les fonctions exercées dans une autre fonction publique ou un autre ministère.${/^MD/.test(d.categorieContr) ? ' <b>Pour les maîtres délégués, les tranches d\'expérience sont supposées identiques à celles du public : à confirmer.</b>' : ''}</div>
      <div class="grid g2">${b(A, '📎 Au recrutement — pièces seules', '#2e7d32')}${b(B, '🗣 + 📎 Au recrutement — avec les déclarations', '#601080')}</div>
      <div class="card"><h3 style="margin-top:0">Niveau qui devrait être atteint aujourd'hui</h3>
        <div class="frow"><div class="f" style="max-width:220px"><label>À la date du</label><input type="date" value="${esc(ref)}" onchange="Reclass.cur.dateRef=this.value;Reclass.maj()"></div></div>
        ${C && !C.erreur ? `<p>En comptant aussi les services faits depuis le recrutement (à saisir comme périodes de contractuel), l'expérience atteint <b>${esc(Reclass.amj(C.total))}</b> : <b>niveau ${C.niveau}</b>, IM ${C.im}${C.im5 !== C.im ? ` (${C.im5} avec les 5 points de 2024)` : ''}.</p><p class="small mut">Suppose que chaque réévaluation (au moins tous les 3 ans) a été favorable ; un avis défavorable de l'inspection maintient 3 ans de plus au même niveau.</p>` : '<p class="small mut">Date postérieure au recrutement nécessaire.</p>'}
        ${act ? `<p>Indice actuel ${d.srcIndice === 'piece' ? '📎' : '🗣'} : <b>${act}</b>. ${C && !C.erreur && act < Math.min(C.im, C.im5) ? `<span style="color:#C80030">Inférieur à l'indice attendu (${C.md ? C.im : C.im5}) : demander au rectorat le calcul de l'expérience reprise et la date des réévaluations.</span>` : 'Cohérent avec le niveau attendu.'}</p>` : ''}</div>`;
  },
  regles() {
    return `<div class="card"><h3 style="margin-top:0">Lauréat de concours : ce qui est repris (classement prenant effet depuis le 01/09/2023)</h3>
      <div class="tablewrap"><table><thead><tr><th>Services ou activité</th><th>Reprise (PLP, certifié, PEPS, CPE, PE)</th><th>Texte (décret n° 51-1423)</th></tr></thead><tbody>
      <tr><td>Contractuel enseignant, CPE, Psy-EN (public), formation continue et apprentissage du ministère</td><td>100 % (coefficient 135/135)</td><td>art. 11</td></tr>
      <tr><td>AED, AESH, MI-SE, emploi d'avenir professeur, apprenti professeur</td><td>100/135 (≈ 74 %)</td><td>art. 11</td></tr>
      <tr><td>Contractuel alternant</td><td>services repris + bonification de 2 mois</td><td>art. 11-9</td></tr>
      <tr><td>Contractuel public non enseignant (catégorie A, B ou C)</td><td>2/3</td><td>art. 11-5</td></tr>
      <tr><td>Activité professionnelle hors fonction publique (salarié, indépendant, cadre ou non), sauf mandats d'élu local et responsabilités associatives</td><td>2/3, pour tous les concours</td><td>art. 7</td></tr>
      <tr><td>Enseignement privé sous contrat / hors contrat</td><td>100 % / 2/3</td><td>art. 7 bis</td></tr>
      <tr><td>Fonctionnaire de catégorie A / B ou C</td><td>indice égal ou immédiatement supérieur / 2/3</td><td>art. 11-2 / 11-3</td></tr>
      <tr><td>Temps partiel ; temps incomplet</td><td>comme un temps plein ; au prorata seulement sous le mi-temps</td><td>art. 11-7</td></tr>
      </tbody></table></div>
      <ul class="small"><li>Une même période ne compte qu'une fois ; on retient la reprise la plus favorable. Un fonctionnaire qui a aussi une expérience privée est classé selon la solution la plus favorable.</li>
      <li>Le classement ne peut pas placer l'agent dans un grade d'avancement (au plus le 11e échelon de la classe normale).</li>
      <li>Maintien de la rémunération de contractuel à titre personnel si le classement est moins favorable : il faut un emploi d'au moins 6 mois effectifs dans les 12 mois précédant la nomination ; plafond : traitement du dernier échelon du premier grade (art. 11 et 11-5).</li>
      <li>Calcul en mois de 30 jours et années de 360 jours (pratique des rectorats) ; heures au-delà d'un temps complet non comptées.</li>
      <li>Les décrets de 2022 et 2023 ne sont pas rétroactifs : un collègue classé avant le 01/09/2023 garde le classement calculé selon les règles de l'époque (réponses ministérielles aux questions écrites).</li></ul></div>
      <div class="card"><h3 style="margin-top:0">Règles antérieures (pour vérifier un classement ancien)</h3><ul class="small">
      <li><b>01/09/2014 → 31/08/2022</b> (décret n° 2014-1006) : contractuels de catégorie A (dont enseignants) repris pour moitié jusqu'à 12 ans, trois quarts au-delà ; catégorie B : rien les 7 premières années, 6/16 de 7 à 16 ans, 9/16 au-delà ; catégorie C : 6/16 au-delà de 10 ans. Services perdus si plus d'un an d'interruption avant la nomination. AED : 100/135. Activité privée : seulement pour les enseignements techniques et professionnels (CAPLP, CAPET), aux 2/3 à partir de 20 ans.</li>
      <li><b>01/09/2022 → 31/08/2023</b> (décret n° 2022-708) : en plus, activité privée aux 2/3 pour tous les lauréats du 3e concours.</li>
      <li><b>Avant le 01/09/2014</b> : clause du « butoir » (le classement ne pouvait pas dépasser l'indice de contractuel) ; non modélisée ici.</li></ul></div>
      <div class="card"><h3 style="margin-top:0">Grille de la classe normale (indices au 01/01/2024)</h3><div class="tablewrap"><table><thead><tr><th>Échelon</th>${Reclass.IM.map((v, i) => `<th>${i + 1}</th>`).join('')}</tr></thead><tbody><tr><td>Indice majoré</td>${Reclass.IM.map(v => `<td>${v}</td>`).join('')}</tr><tr><td>Durée</td>${Reclass.DUREES.map(v => `<td class="small">${esc(Reclass.amj(v))}</td>`).join('')}<td>—</td></tr><tr><td>Atteint après</td>${Reclass.seuils().map(v => `<td class="small">${v / 360} a</td>`).join('')}</tr></tbody></table></div><p class="small mut">Durées fixées par le décret n° 2017-786 ; accélération d'un an possible aux 6e et 8e échelons (rendez-vous de carrière), non prise en compte ici.</p></div>
      <div class="card"><h3 style="margin-top:0">Grilles des contractuels (Orléans-Tours)</h3><div class="tablewrap"><table><thead><tr><th>Niveau</th><th>Expérience</th><th>Public 1re cat. (2017)</th><th>Public 2e cat. (2017)</th><th>Maître délégué 1re cat. (2024)</th><th>Maître délégué 2e cat. (2024)</th></tr></thead><tbody>${Array.from({ length: 16 }, (_, i) => i + 3).map(n => `<tr><td>${n}</td><td class="small">${n === 3 ? 'moins de 2 ans' : n <= 16 ? (2 + 3 * (n - 4)) + ' à ' + (5 + 3 * (n - 4)) + ' ans' : '—'}</td><td>${Reclass.GRILLE[1][n - 1] || ''}</td><td>${Reclass.GRILLE[2][n - 1] || ''}</td><td>${Reclass.GRILLE.MD1[n - 1] || ''}</td><td>${Reclass.GRILLE.MD2[n - 1] || ''}</td></tr>`).join('')}</tbody></table></div><p class="small mut">Niveaux 1 et 2 non utilisés dans l'académie. Grilles tenues pour en vigueur jusqu'à un texte contraire.</p></div>
      <div class="card small"><h3 style="margin-top:0">Sources vérifiées le ${Reclass.VERIFIE}</h3><ul>
      <li>Décret n° 51-1423 du 5 décembre 1951, version en vigueur (Légifrance) ; décret n° 2023-729 du 7 août 2023 (JO du 8 août 2023, art. 25 : classements prenant effet à compter du 01/09/2023).</li>
      <li>Notices de classement des rectorats d'Orléans-Tours (04/10/2023), Paris (annexe DEP2, lauréats 2023 et suivants), Bordeaux (09/2023), La Réunion.</li>
      <li>devenirenseignant.gouv.fr (octobre 2025) : 100 % des services de contractuel enseignant, temps partiel compté comme temps plein, 2/3 de l'expérience privée.</li>
      <li>Réponses ministérielles (Assemblée nationale, Sénat 2024-2025) sur la non-rétroactivité des décrets de 2022 et 2023 ; tableau d'évolution SNEP-FSU (2023) ; guide CGT Educ'action 2011-2012 pour les règles anciennes.</li>
      <li>Grille indiciaire PLP : référentiel CISIRH (relevés emploi-collectivites.fr et juristique.org, 2026). Grilles des contractuels : académie d'Orléans-Tours, contractuels du public (25/10/2017) et maîtres délégués du privé (mise à jour du 01/01/2024).</li></ul>
      <p>Points incertains, à vérifier sur un cas réel : proratisation de l'activité privée selon la quotité ; conditions du maintien de rémunération pour les contractuels enseignants (art. 11) ; traitement des contractuels alternants ; application des 5 points de 2024 à la grille des contractuels du public ; tranches d'expérience des maîtres délégués.</p></div>`;
  },

  /* ---------- Enregistrement, liste, fiche ---------- */
  enregistrer() {
    if (!can('adh.modifier')) return; const d = Reclass.cur; D.reclassements = D.reclassements || [];
    d.maj = nowISO(); d.majPar = ME.id;
    Reclass.figerMode(); d.resume = Reclass.resumeDe(d);
    const i = D.reclassements.findIndex(x => x.id === d.id); const c = JSON.parse(JSON.stringify(d));
    if (i >= 0) D.reclassements[i] = c; else D.reclassements.push(c);
    save(); log('Simulation de reclassement enregistrée', Reclass.nom(d)); UI.toast('Simulation enregistrée', 'g');
  },
  nom(d) { const p = d.pid ? P.get(d.pid) : null; return p ? P.full(p) : (d.nomLibre || 'Sans nom'); },
  async suppr(id) { if (!await UI.confirm('Supprimer cette simulation de reclassement ?', 'Supprimer')) return; D.reclassements = (D.reclassements || []).filter(x => x.id !== id); save(); App.route(); },
  liste() {
    const l = (D.reclassements || []).slice().sort((a, b) => (b.maj || b.cree || '').localeCompare(a.maj || a.cree || ''));
    $('#main').innerHTML = `<div class="ph"><div><h1>Reclassement</h1><p class="sub">Estimer le classement d'un lauréat de concours (titularisation) ou l'indice d'un contractuel, à partir de ses services antérieurs. Règles vérifiées le ${Reclass.VERIFIE}.</p></div>
      <div class="actions">${can('adh.modifier') ? '<button class="btn" onclick="Reclass.nouveau()">+ Nouvelle simulation</button><button class="btn sec" onclick="ReclassIO.ouvrir()">⇪ Importer une simulation</button>' : ''}<button class="btn sec" onclick="Reclass.voirRegles()">Règles & sources</button></div></div>
      <div class="tablewrap"><table><thead><tr><th>Agent</th><th>Concours / date d'effet</th><th>Estimation</th><th>Périodes</th><th>Modifiée le</th><th></th></tr></thead><tbody>
      ${l.map(d => `<tr class="click" onclick="Reclass.ouvrir('${d.id}')"><td><b>${esc(Reclass.nom(d))}</b></td><td class="small">${d.mode === 'contr' ? 'Indice de contractuel · recrutement ' + fmtDate(d.dateRecrutement) : esc(d.corps || '') + ' ' + esc(d.concours || '') + ' · ' + fmtDate(d.dateEffet)}</td><td>${esc(d.resume || '')}</td><td class="small">${(d.periodes || []).length} (${(d.periodes || []).filter(x => x.source === 'piece').length} 📎)</td><td class="small">${fmtDate(d.maj || d.cree)}</td><td>${can('adh.modifier') ? `<button class="btn sm ghost" onclick="event.stopPropagation();Reclass.suppr('${d.id}')">✕</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">Aucune simulation enregistrée.</td></tr>'}</tbody></table></div>
      <p class="small mut">Les simulations restent sur cet appareil et dans la sauvegarde chiffrée ; elles ne sont pas transmises aux membres de l'équipe.</p>`;
  },
  voirRegles() { Reclass.cur = { periodes: [], notifie: {} }; Reclass.onglet = 'regles'; $('#main').innerHTML = `<div class="ph"><div><h1>Reclassement — règles & sources</h1></div><div class="actions"><button class="btn sec" onclick="Reclass.cur=null;App.route()">← Liste</button></div></div>` + Reclass.regles(); Reclass.cur = null; },
  tabFiche(p) {
    const l = (D.reclassements || []).filter(x => x.pid === p.id);
    return `<div class="toolbar">${can('adh.modifier') ? `<button class="btn" onclick="Reclass.nouveau('${p.id}')">+ Nouvelle simulation de reclassement</button> <button class="btn sec" onclick="ReclassIO.ouvrir('${p.id}')">⇪ Importer une simulation</button>` : ''}</div>
      ${l.map(d => `<div class="card" style="margin-top:1rem;cursor:pointer" onclick="Reclass.ouvrir('${d.id}')"><b>${d.mode === 'contr' ? 'Indice de contractuel · recrutement ' + fmtDate(d.dateRecrutement) : esc(d.corps || '') + ' · ' + esc(d.concours || '') + ' · effet ' + fmtDate(d.dateEffet)}</b><div>${esc(d.resume || 'non calculée')}</div><div class="small mut">${(d.periodes || []).length} période(s), dont ${(d.periodes || []).filter(x => x.source === 'piece').length} justifiée(s) · modifiée le ${fmtDate(d.maj || d.cree)}</div></div>`).join('') || '<p class="mut" style="margin-top:1rem">Aucune simulation.</p>'}`;
  },

  /* ---------- Fiche imprimable (PDF) ---------- */
  imprimer() {
    const d = Reclass.cur; if (!d) return;
    const lau = Reclass.onglet !== 'contr';
    const A = lau ? Reclass.calc(d, true) : Reclass.calcContr(d, true), B = lau ? Reclass.calc(d, false) : Reclass.calcContr(d, false);
    if (B.erreur) { UI.toast(B.erreur, 'r'); return; }
    const k = (r, t) => lau ? `<div class="k${t === 'p' ? ' g' : ''}"><div class="v">${r.final.ech}<sup>e</sup> éch.</div><div class="l">${t === 'p' ? 'Sur pièces seules' : 'Avec les déclarations'} : reliquat ${esc(Reclass.amj(r.final.reliquat))}, IM ${r.final.im}${r.maintien && r.maintien.applique ? ', indice maintenu ' + r.maintien.indice : ''}</div></div>` : `<div class="k${t === 'p' ? ' g' : ''}"><div class="v">niveau ${r.niveau}</div><div class="l">${t === 'p' ? 'Sur pièces seules' : 'Avec les déclarations'} : ${esc(Reclass.amj(r.total))} d'expérience, IM ${r.im}</div></div>`;
    const lignes = d.periodes.map(x => `<tr><td>${esc(Reclass.court(x.type))}${x.employeur ? ' — ' + esc(x.employeur) : ''}</td><td class="nw">${fmtDate(x.debut)} → ${fmtDate(x.fin)}</td><td class="n">${esc(x.quotite || 100)} %</td><td>${x.source === 'piece' ? 'Pièce : ' + esc(x.piece || 'à préciser') : 'Déclaré'}</td></tr>`).join('');
    const html = `<div class="rp"><div class="tete"><img src="img/logo-snetaa.png" alt=""><div><div class="t1">${lau ? 'Estimation de reclassement' : 'Estimation de l\'indice de contractuel'}</div><div class="t2">${esc(Reclass.nom(d))}</div><div class="t3">${lau ? esc(d.corps) + ' · concours ' + esc(d.concours) + ' · effet au ' + fmtDate(d.dateEffet) : 'Recrutement le ' + fmtDate(d.dateRecrutement)} · établie le ${fmtDate(todayISO())}</div></div></div>
      <div class="kpis">${k(A, 'p')}${k(B, 'd')}</div>
      ${lau ? `<p class="m">${esc(B.regimeLib)}.</p>` : ''}
      <h2>Périodes prises en compte</h2><table><thead><tr><th>Nature</th><th>Période</th><th class="n">Quotité</th><th>Origine</th></tr></thead><tbody>${lignes || '<tr><td colspan="4">Aucune</td></tr>'}</tbody></table>
      ${lau && B.alertes.length ? `<h2>Points d'attention</h2><ul>${B.alertes.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
      <div class="pied">SNETAA-FO Orléans-Tours · Estimation établie d'après le décret n° 51-1423 du 5 décembre 1951 modifié et les données transmises ; elle n'engage pas l'administration et peut comporter des erreurs. Seul l'arrêté de classement du recteur fait foi. Règles vérifiées le ${Reclass.VERIFIE}.</div></div>`;
    let z = $('#printzone'); if (!z) { z = document.createElement('div'); z.id = 'printzone'; document.body.appendChild(z); }
    z.innerHTML = html; document.body.classList.add('printing');
    const fin = () => { document.body.classList.remove('printing'); z.innerHTML = ''; window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    const im = z.querySelector('img'); const go = () => setTimeout(() => window.print(), 150);
    if (im && !im.complete) { im.onload = go; im.onerror = go; } else go();
  }
};
if (typeof App !== 'undefined') App.routes.reclassement = () => Reclass.page();
if (typeof module !== 'undefined') module.exports = Reclass;
