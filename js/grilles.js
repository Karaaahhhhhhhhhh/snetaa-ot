/* =========================================================
   Grilles & rémunérations : grilles indiciaires des personnels
   de l'Éducation nationale (titulaires, contractuels, AESH, AED,
   administratifs), heures supplémentaires (HSA / HSE),
   primes et indemnités, simulateur de rémunération.
   Données de référence vérifiées le 08/12/2026 ; à revoir à
   chaque revalorisation (point d'indice, grilles, taux).
   ========================================================= */
'use strict';
const Grilles = {
  MAJ: '2026-12-08',
  POINT: 4.92278,          // valeur mensuelle brute du point (décret 2023-519, depuis le 01/07/2023, gelée en 2024, 2025, 2026)
  IM_MIN: 366,             // indice majoré minimum de la fonction publique depuis le 01/01/2024
  SMIC: 1867.02,           // SMIC brut mensuel temps plein retenu pour l'indemnité différentielle
  NET_TIT: 0.794,          // net ≈ brut × 0,794 (pension civile 11,10 %, CSG/CRDS) : titulaires, hors primes
  NET_CONT: 0.804,         // net ≈ brut × 0,804 (régime général + IRCANTEC) : contractuels, hors primes
  HEA: { HEA1: 895, HEA2: 930, HEA3: 977, HEB1: 977, HEB2: 1018, HEB3: 1072 },
  CATS: ['Enseignants & éducation (titulaires)', 'Contractuels enseignants, CPE, PsyEN', 'Accompagnement & vie scolaire', 'Administratifs (titulaires)'],
  /* corps : grades : échelons [libellé, indice brut, indice majoré (nombre ou 'HEA1'…), durée] */
  CORPS: [
    { id: 'plp', cat: 0, nom: 'PLP · Certifiés · PEPS · CPE · PsyEN · Professeurs des écoles', court: 'PLP, certifiés, CPE…', tit: true,
      note: 'Grille commune aux professeurs de lycée professionnel, certifiés, professeurs d\'EPS, CPE, psychologues de l\'Éducation nationale et professeurs des écoles (PPCR, indices au 01/01/2024). Durées en classe normale : 6e et 8e échelons raccourcis d\'un an pour 30 % des collègues après le rendez-vous de carrière. Hors classe accessible à partir du 9e échelon + 2 ans ; classe exceptionnelle à partir du 3e échelon de la hors classe (vivier 1) ou au choix (vivier 2).',
      grades: [
        { nom: 'Classe normale', ech: [['1', 444, 395, '1 an'], ['2', 513, 446, '1 an'], ['3', 523, 453, '2 ans'], ['4', 542, 466, '2 ans'], ['5', 562, 481, '2 ans 6 mois'], ['6', 582, 497, '3 ans (2 ans pour 30 %)'], ['7', 619, 524, '3 ans'], ['8', 668, 562, '3 ans 6 mois (2 ans 6 mois pour 30 %)'], ['9', 712, 595, '4 ans'], ['10', 763, 634, '4 ans'], ['11', 821, 678, '—']] },
        { nom: 'Hors classe', ech: [['1', 712, 595, '2 ans'], ['2', 757, 629, '2 ans'], ['3', 815, 673, '2 ans 6 mois'], ['4', 876, 720, '2 ans 6 mois'], ['5', 939, 768, '3 ans'], ['6', 995, 811, '3 ans'], ['7', 1015, 826, '—']] },
        { nom: 'Classe exceptionnelle', ech: [['1', 850, 700, '2 ans'], ['2', 903, 740, '2 ans'], ['3', 956, 780, '2 ans 6 mois'], ['4', 1027, 835, '3 ans'], ['Échelon spécial HEA 1', 'HEA', 'HEA1', '1 an'], ['Échelon spécial HEA 2', 'HEA', 'HEA2', '1 an'], ['Échelon spécial HEA 3', 'HEA', 'HEA3', '—']] }
      ] },
    { id: 'agreg', cat: 0, nom: 'Professeurs agrégés', court: 'Agrégés', tit: true,
      note: 'Indices au 01/01/2024. Hors classe : 4 échelons dont le dernier en hors échelle A ; classe exceptionnelle : jusqu\'à la hors échelle B.',
      grades: [
        { nom: 'Classe normale', ech: [['1', 525, 455, '1 an'], ['2', 591, 503, '1 an'], ['3', 611, 518, '2 ans'], ['4', 649, 547, '2 ans'], ['5', 698, 584, '2 ans 6 mois'], ['6', 748, 623, '3 ans'], ['7', 803, 664, '3 ans'], ['8', 869, 715, '3 ans 6 mois'], ['9', 931, 762, '4 ans'], ['10', 988, 805, '4 ans'], ['11', 1027, 835, '—']] },
        { nom: 'Hors classe', ech: [['1', 931, 762, '2 ans'], ['2', 988, 805, '2 ans'], ['3', 1027, 835, '3 ans'], ['4 · HEA 1', 'HEA', 'HEA1', '1 an'], ['4 · HEA 2', 'HEA', 'HEA2', '1 an'], ['4 · HEA 3', 'HEA', 'HEA3', '—']] },
        { nom: 'Classe exceptionnelle', ech: [['1', 1027, 835, '2 ans 6 mois'], ['2 · HEA 1', 'HEA', 'HEA1', '1 an'], ['2 · HEA 2', 'HEA', 'HEA2', '1 an'], ['2 · HEA 3', 'HEA', 'HEA3', '1 an'], ['Échelon spécial HEB 1', 'HEB', 'HEB1', '1 an'], ['Échelon spécial HEB 2', 'HEB', 'HEB2', '1 an'], ['Échelon spécial HEB 3', 'HEB', 'HEB3', '—']] }
      ] },
    { id: 'contr', cat: 1, nom: 'Enseignants, CPE et PsyEN contractuels', court: 'Contractuels', tit: false,
      note: 'Grilles de référence du décret 2016-1171 et de l\'arrêté du 29/08/2016, augmentées des 5 points d\'indice attribués au 01/01/2024 (la grille académique d\'Orléans-Tours de 2017 affiche les indices sans ces 5 points : vérifier sur le contrat ou l\'avenant). Le recteur fixe l\'indice dans ces bornes. Dans l\'académie d\'Orléans-Tours (grille académique de 2017), le recrutement se fait au niveau 3 et l\'expérience professionnelle reprise fait monter d\'un niveau par tranche de 3 ans ; la rémunération est réexaminée au moins tous les 3 ans. Pour estimer le niveau d\'un collègue selon son expérience : menu Adhérents → Reclassement. Sous l\'indice 366, le traitement est porté au minimum de la fonction publique.',
      grades: [
        { nom: '1re catégorie (diplôme permettant de présenter le concours interne)', ech: [['Niveau 1', 408, 372, ''], ['Niveau 2', 441, 393, ''], ['Niveau 3', 469, 415, ''], ['Niveau 4', 500, 436, ''], ['Niveau 5', 529, 458, ''], ['Niveau 6', 560, 480, ''], ['Niveau 7', 591, 503, ''], ['Niveau 8', 623, 528, ''], ['Niveau 9', 657, 553, ''], ['Niveau 10', 690, 578, ''], ['Niveau 11', 722, 603, ''], ['Niveau 12', 755, 628, ''], ['Niveau 13', 791, 655, ''], ['Niveau 14', 830, 685, ''], ['Niveau 15', 869, 715, ''], ['Niveau 16', 910, 746, ''], ['Niveau 17', 966, 788, ''], ['Niveau 18', 1015, 826, '']] },
        { nom: '2e catégorie (bac + 2)', ech: [['Niveau 1', 340, 326, ''], ['Niveau 2', 363, 342, ''], ['Niveau 3', 386, 359, ''], ['Niveau 4', 419, 377, ''], ['Niveau 5', 442, 394, ''], ['Niveau 6', 465, 412, ''], ['Niveau 7', 493, 430, ''], ['Niveau 8', 536, 462, ''], ['Niveau 9', 579, 494, ''], ['Niveau 10', 621, 526, ''], ['Niveau 11', 662, 558, ''], ['Niveau 12', 705, 590, ''], ['Niveau 13', 751, 625, '']] }
      ] },
    { id: 'aesh', cat: 2, nom: 'AESH (accompagnants des élèves en situation de handicap)', court: 'AESH', tit: false,
      note: 'Grille nationale (arrêté publié au JO du 14/07/2023, + 5 points au 01/01/2024), 11 échelons, avancement tous les 3 ans. Montants à temps plein : multiplier par la quotité (24 h/semaine ≈ 62 %). Une indemnité différentielle porte le traitement au niveau du SMIC sur les premiers échelons. S\'y ajoute l\'indemnité de fonctions (1 529 € brut par an à temps plein).',
      grades: [{ nom: 'Grille unique', ech: [['1', '', 371, '3 ans'], ['2', '', 375, '3 ans'], ['3', '', 380, '3 ans'], ['4', '', 385, '3 ans'], ['5', '', 395, '3 ans'], ['6', '', 405, '3 ans'], ['7', '', 415, '3 ans'], ['8', '', 425, '3 ans'], ['9', '', 435, '3 ans'], ['10', '', 445, '3 ans'], ['11', '', 455, '—']] }] },
    { id: 'aed', cat: 2, nom: 'AED (assistants d\'éducation)', court: 'AED', tit: false,
      note: 'Pas de grille nationale par échelons : en CDD (6 ans au plus), indice minimum 366 complété par l\'indemnité différentielle jusqu\'au SMIC ; en CDI, indice 375, réexaminé au moins tous les 3 ans après l\'entretien professionnel (arrêté du 27/12/2024). Certaines académies ont adopté une grille de progression pour les CDI.',
      grades: [{ nom: 'Indices de référence', ech: [['CDD', 367, 366, '6 ans au plus'], ['CDI', '', 375, 'réexamen tous les 3 ans']] }] },
    { id: 'adj', cat: 3, nom: 'Adjoints administratifs (catégorie C) · ADJAENES', court: 'Adjoints admin. (C)', tit: true,
      note: 'Échelles C1, C2, C3 communes à toute la catégorie C (adjoints administratifs, adjoints techniques, ATRF de même échelle). Les premiers échelons, sous le SMIC, sont complétés par l\'indemnité différentielle.',
      grades: [
        { nom: 'Adjoint administratif (C1)', ech: [['1', 367, 366, '1 an'], ['2', 368, 367, '1 an'], ['3', 370, 368, '1 an'], ['4', 371, 369, '1 an'], ['5', 374, 370, '1 an'], ['6', 378, 371, '1 an'], ['7', 381, 372, '3 ans'], ['8', 387, 373, '3 ans'], ['9', 401, 376, '3 ans'], ['10', 419, 377, '4 ans'], ['11', 432, 387, '—']] },
        { nom: 'Adjoint administratif principal de 2e classe (C2)', ech: [['1', 368, 367, '1 an'], ['2', 371, 369, '1 an'], ['3', 376, 370, '1 an'], ['4', 387, 373, '1 an'], ['5', 396, 374, '1 an'], ['6', 404, 376, '1 an'], ['7', 416, 377, '2 ans'], ['8', 430, 385, '2 ans'], ['9', 446, 397, '3 ans'], ['10', 461, 409, '3 ans'], ['11', 473, 417, '4 ans'], ['12', 486, 425, '—']] },
        { nom: 'Adjoint administratif principal de 1re classe (C3)', ech: [['1', 388, 373, '1 an'], ['2', 397, 375, '1 an'], ['3', 412, 376, '2 ans'], ['4', 430, 385, '2 ans'], ['5', 448, 398, '2 ans'], ['6', 460, 408, '2 ans'], ['7', 478, 420, '3 ans'], ['8', 499, 435, '3 ans'], ['9', 525, 455, '3 ans'], ['10', 558, 478, '—']] }
      ] },
    { id: 'saenes', cat: 3, nom: 'Secrétaires administratifs (catégorie B) · SAENES', court: 'SAENES (B)', tit: true,
      note: 'Grille du nouvel espace statutaire de la catégorie B, commune aux secrétaires administratifs de l\'État.',
      grades: [
        { nom: 'Classe normale', ech: [['1', 389, 373, '1 an'], ['2', 395, 374, '1 an'], ['3', 397, 375, '1 an'], ['4', 401, 376, '1 an'], ['5', 415, 377, '2 ans'], ['6', 431, 386, '2 ans'], ['7', 452, 401, '2 ans'], ['8', 478, 420, '3 ans'], ['9', 500, 436, '3 ans'], ['10', 513, 446, '3 ans'], ['11', 538, 462, '3 ans'], ['12', 563, 482, '4 ans'], ['13', 597, 508, '—']] },
        { nom: 'Classe supérieure', ech: [['1', 401, 376, '1 an'], ['2', 415, 377, '1 an'], ['3', 429, 384, '2 ans'], ['4', 444, 395, '2 ans'], ['5', 458, 406, '2 ans'], ['6', 480, 421, '2 ans'], ['7', 506, 441, '3 ans'], ['8', 528, 457, '3 ans'], ['9', 542, 466, '3 ans'], ['10', 567, 485, '3 ans'], ['11', 599, 509, '4 ans'], ['12', 638, 539, '—']] },
        { nom: 'Classe exceptionnelle', ech: [['1', 446, 397, '1 an'], ['2', 461, 409, '2 ans'], ['3', 484, 424, '2 ans'], ['4', 513, 446, '2 ans'], ['5', 547, 470, '2 ans'], ['6', 573, 489, '3 ans'], ['7', 604, 513, '3 ans'], ['8', 638, 539, '3 ans'], ['9', 660, 556, '3 ans'], ['10', 684, 574, '3 ans'], ['11', 707, 592, '—']] }
      ] },
    { id: 'aae', cat: 3, nom: 'Attachés d\'administration de l\'État (catégorie A) · AAE', court: 'Attachés (A)', tit: true,
      note: 'Corps interministériel (CIGeM). L\'échelon spécial de la hors classe est en hors échelle A.',
      grades: [
        { nom: 'Attaché d\'administration', ech: [['1', 444, 395, '1 an 6 mois'], ['2', 469, 415, '2 ans'], ['3', 499, 435, '2 ans'], ['4', 525, 455, '2 ans'], ['5', 567, 485, '2 ans 6 mois'], ['6', 611, 518, '3 ans'], ['7', 653, 550, '3 ans'], ['8', 693, 580, '3 ans'], ['9', 732, 610, '3 ans'], ['10', 778, 645, '4 ans'], ['11', 821, 678, '—']] },
        { nom: 'Attaché principal', ech: [['1', 593, 505, '2 ans'], ['2', 639, 540, '2 ans'], ['3', 693, 580, '2 ans'], ['4', 732, 610, '2 ans'], ['5', 791, 655, '2 ans'], ['6', 843, 695, '2 ans 6 mois'], ['7', 896, 735, '2 ans 6 mois'], ['8', 946, 773, '3 ans'], ['9', 995, 811, '3 ans'], ['10', 1015, 826, '—']] },
        { nom: 'Attaché hors classe', ech: [['1', 797, 660, '2 ans'], ['2', 850, 700, '2 ans'], ['3', 896, 735, '2 ans'], ['4', 946, 773, '2 ans 6 mois'], ['5', 995, 811, '3 ans'], ['6', 1027, 835, '—'], ['Échelon spécial HEA 1', 'HEA', 'HEA1', '1 an'], ['Échelon spécial HEA 2', 'HEA', 'HEA2', '1 an'], ['Échelon spécial HEA 3', 'HEA', 'HEA3', '—']] }
      ] }
  ],
  /* HSA : [catégorie, ORS, taux annuel, 1re HSA, HSE] — montants bruts pour 1 h hebdomadaire sur l'année */
  HS: [
    ['Certifié, PLP — classe normale', 18, 1218.96, 1462.75, 42.32],
    ['Certifié, PLP — hors classe ou classe exceptionnelle', 18, 1340.85, 1609.02, 46.56],
    ['Certifié, PLP — classe normale, maximum de service de 20 h (ex. PEPS)', 20, 1097.06, 1316.47, 38.09],
    ['Certifié, PLP — HC ou CE, maximum de service de 20 h (ex. PEPS)', 20, 1206.77, 1448.12, 41.90],
    ['Agrégé — classe normale (15 h)', 15, 1758.57, 2110.28, 61.06],
    ['Agrégé — classe normale (17 h)', 17, 1551.68, 1862.01, 53.88],
    ['Agrégé — hors classe ou classe exceptionnelle (15 h)', 15, 1934.43, 2321.31, 67.17],
    ['Agrégé — hors classe ou classe exceptionnelle (17 h)', 17, 1706.85, 2048.22, 59.27],
    ['Chargé d\'enseignement d\'EPS — classe normale', 20, 940.63, 1128.76, 32.66],
    ['Chargé d\'enseignement d\'EPS — HC ou CE', 20, 1034.69, 1241.63, 35.93],
    ['Contractuel — 1re catégorie', 18, 1275.76, 1530.91, 44.30],
    ['Contractuel — 2e catégorie', 18, 1082.63, 1299.16, 37.59],
    ['Contractuel — 3e catégorie (ancienne)', 18, 989.48, 1187.38, 34.36],
    ['Maître auxiliaire — catégorie I', 18, 1003.11, 1203.73, 34.83],
    ['Maître auxiliaire — catégorie II', 18, 929.27, 1115.12, 32.27]
  ],
  /* primes et indemnités (montants annuels bruts à temps plein) */
  PRIMES: [
    ['Enseignants', 'ISOE part fixe (suivi et orientation des élèves), second degré', 2550, 'versée mensuellement (212,50 €)'],
    ['Enseignants', 'Indemnité de sujétion des professeurs documentalistes', 2550, 'versée mensuellement (212,50 €)'],
    ['Éducation', 'Indemnité forfaitaire des CPE', 2743.97, 'versée mensuellement (228,66 €)'],
    ['Orientation', 'Indemnité de fonctions des PsyEN EDO', 3338.16, 'versée mensuellement (278,18 €)'],
    ['Éducation prioritaire', 'Indemnité REP', 1734, 'enseignants exerçant en REP'],
    ['AESH', 'Indemnité de fonctions des AESH', 1529, 'proratisée selon la quotité'],
    ['Tous', 'Prime d\'attractivité', null, 'montant dégressif selon l\'échelon (débuts de carrière) : voir le bulletin de paie'],
    ['Tous', 'Indemnité de résidence', null, '3 % du traitement en zone 1, 1 % en zone 2, 0 % en zone 3'],
    ['Tous', 'Supplément familial de traitement', null, 'selon le nombre d\'enfants et l\'indice']
  ],
  SOURCES: [
    ['Valeur du point d\'indice (4,92278 €, gelée en 2026) — DGAFP', 'https://www.fonction-publique.gouv.fr/files/files/publications/stats-rapides/itb_gi_2026_t2.pdf'],
    ['Grilles certifiés, PLP, CPE, PsyEN — emploi-collectivites.fr', 'https://www.emploi-collectivites.fr/grille-indiciaire-etat-professeur-certifie-assimile/0/5575.htm'],
    ['Déroulé de carrière PLP et CPE depuis le 01/01/2024 — SNUEP', 'https://snuep.fr/wp-content/uploads/2025/10/deroule-carriere-et-indices.pdf'],
    ['Grilles agrégés — emploi-collectivites.fr', 'https://www.emploi-collectivites.fr/grille-indiciaire-etat-professeur-agrege/0/5573.htm'],
    ['Taux HSA et HSE (note de service 2024-595)', 'https://info.agriculture.gouv.fr/boagri/instruction-2024-595/telechargement'],
    ['Grilles des contractuels (décret 2016-1171) — SNES Clermont', 'https://clermont.snes.edu/IMG/pdf/grilles_indiciaires_des_personnels_nontit_decret_2016.pdf'],
    ['Grille académique des contractuels d\'Orléans-Tours — SNES Orléans', 'https://www.orleans.snes.edu/IMG/pdf/nouvelle_grille_indiciaire_pour_les_contractuel-le-s.pdf'],
    ['Grille AESH — SNES-FSU', 'https://www.snes.edu/article/salaires-aesh-septembre-2023/'],
    ['Primes et indemnités — SNES-FSU', 'https://www.snes.edu/ma-carriere/comprendre-sa-remuneration-salaire-primes-indemnites/'],
    ['Indemnité REP — education.gouv.fr', 'https://www.education.gouv.fr/la-remuneration-des-enseignants-7565'],
    ['Adjoints administratifs C1, C2, C3 — cap-public.fr', 'https://cap-public.fr/grille-indiciaire-adjoint-administratif-etat'],
    ['Secrétaires administratifs — rdvemploipublic.fr', 'https://rdvemploipublic.fr/grilles-indiciaires/etat/secretaire-administratif-des-administrations-de-l-etat'],
    ['Attachés d\'administration — emploi-collectivites.fr', 'https://www.emploi-collectivites.fr/grille-indiciaire-etat-attache-administration-corps-interministeriel-cigem/1/5051.htm']
  ],
  _onglet: 'grilles', _corps: 'plp', _q: '',
  im(v) { return typeof v === 'number' ? v : (Grilles.HEA[v] || 0); },
  brut(im) { return Math.round(Grilles.im(im) * Grilles.POINT * 100) / 100; },
  /* traitement effectivement versé : minimum de traitement, puis SMIC par indemnité différentielle */
  verse(im) { const b = Grilles.brut(Math.max(Grilles.im(im), Grilles.IM_MIN)); return { b, diff: Math.max(0, Math.round((Grilles.SMIC - b) * 100) / 100) }; },
  corps(id) { return Grilles.CORPS.find(c => c.id === id) || Grilles.CORPS[0]; },
  imTxt(v) { return typeof v === 'number' ? String(v) : `${v.replace(/(\d)$/, ' $1')} <span class="mut small">(≈ ${Grilles.HEA[v]})</span>`; },
  onglet(k) { Grilles._onglet = k; Grilles.render(); },
  choisir(id) { Grilles._corps = id; Grilles._onglet = 'grilles'; Grilles.render(); },
  render() {
    const m = $('#main'); if (!m) return;
    m.innerHTML = `<div class="pagehead"><h1>💶 Grilles & rémunérations</h1>
      <div class="noprint" style="display:flex;gap:.4rem;flex-wrap:wrap"><button class="btn sm sec" onclick="Grilles.exporter()">⬇ Excel (toutes les grilles)</button><button class="btn sm sec" onclick="window.print()">🖨 Imprimer</button></div></div>
      <div class="alert" style="margin-bottom:.6rem">Point d'indice : <b>${Grilles.POINT.toLocaleString('fr-FR', { minimumFractionDigits: 5 })} € brut par mois</b> (${(Grilles.POINT * 12).toLocaleString('fr-FR', { minimumFractionDigits: 4 })} € par an), inchangé depuis le 01/07/2023. Traitement brut = indice majoré × valeur du point. Le net affiché est une <b>estimation</b> hors primes, avant prélèvement à la source. Données vérifiées le ${fmtDate(Grilles.MAJ)}.</div>
      ${UI.tabs('grtabs', [['grilles', 'Grilles indiciaires'], ['hs', 'Heures sup (HSA / HSE)'], ['primes', 'Primes & indemnités'], ['simu', 'Simulateur'], ['sources', 'Sources']], Grilles._onglet, 'Grilles.onglet')}
      <div id="grbody"></div>`;
    const b = $('#grbody');
    b.innerHTML = Grilles['v_' + Grilles._onglet]();
    if (Grilles._onglet === 'simu') Grilles.simCalc();
  },
  v_grilles() {
    const c = Grilles.corps(Grilles._corps);
    const chips = Grilles.CATS.map((cat, i) => `<div class="gr-cat"><div class="small mut">${esc(cat)}</div>${Grilles.CORPS.filter(x => x.cat === i).map(x => `<button class="gr-chip ${x.id === c.id ? 'on' : ''}" onclick="Grilles.choisir('${x.id}')">${esc(x.court)}</button>`).join('')}</div>`).join('');
    const coef = c.tit ? Grilles.NET_TIT : Grilles.NET_CONT;
    const tables = c.grades.map(g => `<h3 style="margin:1rem 0 .3rem">${esc(g.nom)}</h3><div class="tablewrap"><table class="tbl gr-tbl" data-notx="1"><thead><tr><th>Échelon</th><th>Durée</th><th class="right">Indice brut</th><th class="right">Indice majoré</th><th class="right">Brut mensuel</th><th class="right">Net estimé</th><th class="right">Brut annuel</th></tr></thead><tbody>${g.ech.map(([e, ib, im, d]) => {
      const v = Grilles.verse(im); const brutIdx = Grilles.brut(im); const note = Grilles.im(im) < Grilles.IM_MIN ? ` <span class="mut small" title="Traitement porté à l'indice minimum ${Grilles.IM_MIN}">→ ${Grilles.IM_MIN}</span>` : '';
      const smic = v.diff > 0 ? `<br><span class="small" style="color:var(--bord)" title="Indemnité différentielle jusqu'au SMIC">+ ${fmtEUR(v.diff)} (SMIC)</span>` : '';
      return `<tr><td><b>${esc(e)}</b></td><td class="small">${esc(d)}</td><td class="right">${esc(ib)}</td><td class="right">${Grilles.imTxt(im)}${note}</td><td class="right nowrap">${fmtEUR(v.b)}${smic}</td><td class="right nowrap">${fmtEUR((v.b + v.diff) * coef)}</td><td class="right nowrap">${fmtEUR(v.b * 12)}</td></tr>`;
    }).join('')}</tbody></table></div>`).join('');
    return `<div class="card noprint">${chips}</div>
      <div class="card"><h2 style="margin-top:0">${esc(c.nom)}</h2><p class="small">${esc(c.note)}</p>${tables}
      <p class="small mut">Net estimé : brut × ${String(coef).replace('.', ',')} (${c.tit ? 'titulaire : retenue pour pension civile, CSG, CRDS' : 'contractuel : régime général, IRCANTEC, CSG, CRDS'}), hors primes et indemnités. HEA / HEB : hors échelle, montant indiqué avec l'indice équivalent.</p></div>`;
  },
  v_hs() {
    const r = Grilles.HS.map(([l, ors, t, t1, hse]) => `<tr><td>${esc(l)}</td><td class="right">${ors} h</td><td class="right nowrap">${fmtEUR(t1)}</td><td class="right nowrap">${fmtEUR(t1 / 9)}</td><td class="right nowrap">${fmtEUR(t)}</td><td class="right nowrap">${fmtEUR(t / 9)}</td><td class="right nowrap"><b>${fmtEUR(hse)}</b></td></tr>`).join('');
    return `<div class="card"><h2 style="margin-top:0">Heures supplémentaires</h2>
      <p class="small"><b>HSA</b> (heure supplémentaire année) : 1 heure hebdomadaire toute l'année, payée en 9 mensualités d'octobre à juin. La <b>1re HSA</b> est majorée de 20 % (si le service l'impose). <b>HSE</b> (heure supplémentaire effective, ponctuelle) : 1/36 du taux annuel de l'HSA majoré de 25 %. Montants bruts.</p>
      <div class="tablewrap"><table class="tbl" data-notx="1"><thead><tr><th>Catégorie</th><th class="right">Maximum de service</th><th class="right">1re HSA / an</th><th class="right">par mois (÷ 9)</th><th class="right">HSA suivante / an</th><th class="right">par mois (÷ 9)</th><th class="right">HSE (l'heure)</th></tr></thead><tbody>${r}</tbody></table></div>
      <p class="small mut">Les PLP relèvent des mêmes taux que les certifiés. Taux calculés sur la valeur du point en vigueur depuis le 01/07/2023. Les heures supplémentaires sont exonérées d'impôt sur le revenu dans la limite annuelle légale et bénéficient d'une réduction de cotisations salariales.</p></div>`;
  },
  v_primes() {
    return `<div class="card"><h2 style="margin-top:0">Primes & indemnités principales</h2><div class="tablewrap"><table class="tbl" data-notx="1"><thead><tr><th>Public</th><th>Indemnité</th><th class="right">Montant annuel brut</th><th class="right">par mois</th><th>Précision</th></tr></thead><tbody>${Grilles.PRIMES.map(([p, l, m, d]) => `<tr><td class="small">${esc(p)}</td><td><b>${esc(l)}</b></td><td class="right nowrap">${m == null ? '—' : fmtEUR(m)}</td><td class="right nowrap">${m == null ? '—' : fmtEUR(m / 12)}</td><td class="small">${esc(d)}</td></tr>`).join('')}</tbody></table></div>
      <p class="small mut">Montants à temps plein, à proratiser selon la quotité. D'autres indemnités existent selon les fonctions (professeur principal, tutorat, coordination, direction déléguée aux formations, ULIS, SEGPA, etc.) : les vérifier sur le bulletin de paie ou auprès de la section.</p></div>`;
  },
  v_simu() {
    const opts = Grilles.CORPS.map(c => `<option value="${c.id}" ${c.id === Grilles._corps ? 'selected' : ''}>${esc(c.court)}</option>`).join('');
    return `<div class="card"><h2 style="margin-top:0">Simulateur de rémunération mensuelle</h2>
      <div class="frow">
        <div class="f"><label>Corps / statut</label><select id="sm_c" onchange="Grilles._corps=this.value;Grilles.simGrades()">${opts}</select></div>
        <div class="f"><label>Grade / catégorie</label><select id="sm_g" onchange="Grilles.simEch()"></select></div>
        <div class="f"><label>Échelon / niveau</label><select id="sm_e" onchange="Grilles.simCalc()"></select></div>
        <div class="f"><label>Quotité (%)</label><input id="sm_q" type="number" min="10" max="100" step="1" value="100" oninput="Grilles.simCalc()"></div>
        <div class="f"><label>Nombre d'HSA (par semaine)</label><input id="sm_hsa" type="number" min="0" max="10" step="1" value="0" oninput="Grilles.simCalc()"></div>
        <div class="f"><label>Taux HSA / HSE</label><select id="sm_hst" onchange="Grilles.simCalc()">${Grilles.HS.map((h, i) => `<option value="${i}">${esc(h[0])}</option>`).join('')}</select></div>
        <div class="f"><label>HSE dans le mois</label><input id="sm_hse" type="number" min="0" max="100" step="1" value="0" oninput="Grilles.simCalc()"></div>
        <div class="f"><label>Indemnité de résidence</label><select id="sm_ir" onchange="Grilles.simCalc()"><option value="0">Zone 3 (0 %)</option><option value="0.01">Zone 2 (1 %)</option><option value="0.03">Zone 1 (3 %)</option></select></div>
        <div class="f"><label>Prime ou indemnité annuelle (€ brut)</label><input id="sm_pr" type="number" min="0" step="1" value="0" oninput="Grilles.simCalc()" title="Ex. ISOE 2550, CPE 2743.97, AESH 1529"></div>
      </div>
      <div id="sm_res"></div>
      <p class="small mut">Estimation indicative : le net réel dépend de la mutuelle, du supplément familial, des primes propres à chaque situation, du taux de prélèvement à la source et des cotisations exactes. Les HSA sont comptées en moyenne sur 12 mois (versées en réalité d'octobre à juin).</p></div>`;
  },
  simGrades() {
    const c = Grilles.corps(Grilles._corps); const g = $('#sm_g'); if (!g) return;
    g.innerHTML = c.grades.map((x, i) => `<option value="${i}">${esc(x.nom)}</option>`).join('');
    const hs = $('#sm_hst'); if (hs) hs.value = c.id === 'agreg' ? '4' : c.id === 'contr' ? '10' : '0';
    Grilles.simEch();
  },
  simEch() {
    const c = Grilles.corps(Grilles._corps); const g = c.grades[+($('#sm_g').value || 0)] || c.grades[0];
    $('#sm_e').innerHTML = g.ech.map((e, i) => `<option value="${i}">${esc(e[0])} — IM ${typeof e[2] === 'number' ? e[2] : e[2] + ' (' + Grilles.HEA[e[2]] + ')'}</option>`).join('');
    Grilles.simCalc();
  },
  simCalc() {
    const sg = $('#sm_g'); if (!sg) return;
    if (!sg.options.length) { Grilles.simGrades(); return; }
    const c = Grilles.corps(Grilles._corps); const g = c.grades[+sg.value] || c.grades[0]; const e = g.ech[+$('#sm_e').value] || g.ech[0];
    const q = Math.min(100, Math.max(1, num($('#sm_q').value) || 100)) / 100;
    const v = Grilles.verse(e[2]);
    const trait = v.b * q, diff = v.diff * q, ir = trait * num($('#sm_ir').value);
    const hs = Grilles.HS[+$('#sm_hst').value] || Grilles.HS[0]; const nh = Math.max(0, Math.round(num($('#sm_hsa').value)));
    const hsa = nh ? (hs[3] + (nh - 1) * hs[2]) / 12 : 0; const hse = Math.max(0, num($('#sm_hse').value)) * hs[4];
    const prime = num($('#sm_pr').value) * q / 12;
    const coef = c.tit ? Grilles.NET_TIT : Grilles.NET_CONT;
    const netTrait = (trait + diff + ir) * coef, netPrimes = prime * 0.85, netHS = (hsa + hse) * 0.88;
    const brutTot = trait + diff + ir + prime + hsa + hse, netTot = netTrait + netPrimes + netHS;
    const row = (l, b) => b ? `<tr><td>${l}</td><td class="right nowrap">${fmtEUR(b)}</td></tr>` : '';
    $('#sm_res').innerHTML = `<div class="tiles" style="margin-top:.8rem"><div class="tile" style="cursor:default"><div class="small mut">Brut mensuel</div><div style="font-size:1.5rem;font-weight:700">${fmtEUR(brutTot)}</div></div><div class="tile" style="cursor:default;border-top-color:var(--bord)"><div class="small mut">Net estimé (avant impôt)</div><div style="font-size:1.5rem;font-weight:700">${fmtEUR(netTot)}</div></div><div class="tile" style="cursor:default"><div class="small mut">Brut annuel</div><div style="font-size:1.5rem;font-weight:700">${fmtEUR(brutTot * 12)}</div></div></div>
      <table class="tbl" data-notx="1" style="max-width:520px"><tbody>${row(`Traitement indiciaire (IM ${Math.max(Grilles.im(e[2]), Grilles.IM_MIN)}${q < 1 ? ', ' + Math.round(q * 100) + ' %' : ''})`, trait)}${row('Indemnité différentielle (SMIC)', diff)}${row('Indemnité de résidence', ir)}${row('Prime / indemnité (÷ 12)', prime)}${row(`HSA (${nh}, moyenne sur 12 mois)`, hsa)}${row('HSE du mois', hse)}</tbody></table>`;
  },
  v_sources() {
    return `<div class="card"><h2 style="margin-top:0">Sources et mise à jour</h2><ul>${Grilles.SOURCES.map(([l, u]) => `<li><a href="${esc(lienSur(u))}" target="_blank" rel="noopener">${esc(l)}</a></li>`).join('')}</ul>
      <p class="small">Ces données sont des références générales : en cas de doute, le bulletin de paie, l'arrêté de classement ou le contrat font foi. À la prochaine revalorisation (point d'indice, grilles, taux d'HSA), demander la mise à jour du module.</p></div>`;
  },
  exporter() {
    const sheets = {};
    Grilles.CORPS.forEach(c => {
      const rows = []; const coef = c.tit ? Grilles.NET_TIT : Grilles.NET_CONT;
      c.grades.forEach(g => g.ech.forEach(([e, ib, im, d]) => { const v = Grilles.verse(im); rows.push({ Grade: g.nom, 'Échelon': e, 'Durée': d, 'Indice brut': ib, 'Indice majoré': typeof im === 'number' ? im : im + ' (' + Grilles.HEA[im] + ')', 'Brut mensuel': v.b, 'Indemnité différentielle SMIC': v.diff || '', 'Net estimé': Math.round((v.b + v.diff) * coef * 100) / 100, 'Brut annuel': Math.round(v.b * 1200) / 100 }); }));
      sheets[c.court.replace(/[\\/?*[\]:]/g, ' ')] = rows;
    });
    sheets['HSA HSE'] = Grilles.HS.map(([l, ors, t, t1, hse]) => ({ 'Catégorie': l, 'Maximum de service': ors, '1re HSA annuelle': t1, 'HSA suivante annuelle': t, 'HSE (heure)': hse }));
    sheets['Primes'] = Grilles.PRIMES.map(([p, l, m, d]) => ({ Public: p, Indemnité: l, 'Montant annuel brut': m == null ? '' : m, Précision: d }));
    exportXLSX('Grilles_remunerations_EN_' + Grilles.MAJ + '.xlsx', sheets);
  }
};
App.routes['grilles'] = function () { Grilles.render(); };
