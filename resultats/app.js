/* Résultats des élections professionnelles 2026 — académie d'Orléans-Tours
   Application autonome : données dans le téléphone (localStorage + IndexedDB pour les photos). */
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'resultats2026';
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const sp = t => t.replace(/[\u202f\u00a0]/g, ' ');
const fmt = n => n == null ? '' : sp(Number(n).toLocaleString('fr-FR'));
const pc = (n, d) => n == null || !isFinite(n) ? '' : n.toLocaleString('fr-FR', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }).replace(/[\u202f\u00a0]/g, ' ') + ' %';
const uid = () => Math.random().toString(36).slice(2, 9);
const now = () => new Date().toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

/* ---------- Données de départ ---------- */
const OS_PUBLIC = [['FSU', 'FSU'], ['UNSA', 'UNSA Éducation'], ['FO', 'FNEC FP-FO'], ['CFDT', 'SGEN-CFDT'], ['SNALC', 'SNALC'], ['CGT', "CGT Éduc'action"], ['SUD', 'SUD Éducation']];
const OS_PRIVE = [['SPELC', 'SPELC'], ['CFDT', 'FEP-CFDT'], ['CFTC', 'SNEC-CFTC'], ['FO', 'FNEC FP-FO'], ['CGT', 'CGT Enseignement privé'], ['SUD', 'SUNDEP-Solidaires'], ['UNSA', 'UNSA'], ['SNALC', 'SNALC']];
const DEPS = [['18', 'Cher'], ['28', 'Eure-et-Loir'], ['36', 'Indre'], ['37', 'Indre-et-Loire'], ['41', 'Loir-et-Cher'], ['45', 'Loiret']];
const FO_CAPA = `THEBAUT Laurent|Lycée Pothier, Orléans (45)
LOHR Isabelle|Collège Georges Brassens, Esvres (37)
DENAGE Christophe|LPO Henri Brisson, Vierzon (18)|S
DESPLANCHES François|Collège Saint-Exupéry, Le Controis-en-Sologne (41)
HOIBIAN Marion|Collège Étienne Dolet, Orléans (45)
EPRINCHARD Yannick|Lycée Albert Bayet, Tours (37)
QUESSARD Gilles|Collège Marie Curie, Saint-Laurent-Nouan (41)
BORSIER Karine|Collège Saint-Exupéry, Saint-Jean-de-Braye (45)
SICARD Lucile|Collège Saint-Exupéry, Le Controis-en-Sologne (41)
DESSET Carine|Collège Louis Armand, Dreux (28)
SOTIN Camille|Lycée Maurice Genevoix, Ingré (45)
OUIDJDI Habib|LP Gilbert Courtois, Dreux (28)
CARRION Laurent|Lycée Vaucanson, Tours (37)
NAVARRO Muriel|Lycée Léonard de Vinci, Amboise (37)
ENGRY Romélie|Collège Léon Delagrange, Neuville-aux-Bois (45)
FLORECK Ludwig|Collège Louis Pasteur, Morée (41)
BERGON Cécile|Collège Rabelais, Tours (37)
BRUNEAU Emmanuel|Collège Alice et Jean Pelletier, Orléans (45)
IVANOV Axelle|Collège Coubertin, Saint-Jean-de-Braye (45)
ESTEPA Sara|Collège Coubertin, Saint-Jean-de-Braye (45)
PETIT Stéphane|Collège Léonard de Vinci, Tours (37)
MEURQUIN Cédric|Collège Coubertin, Saint-Jean-de-Braye (45)
BOILEAU Patricia|Collège Hélène Boucher, Chartres (28)
LE BRAS Léa|Collège Georges Brassens, Esvres (37)
QUILLET Pierre|Collège Coubertin, Saint-Jean-de-Braye (45)
MOZAS Cécile|Lycée Léonard de Vinci, Amboise (37)
BAZIN-KRETZSCHMAR Timothée|Lycée Vaucanson, Tours (37)
BARTHÈS Simon|Lycée Maurice Genevoix, Ingré (45)
GHAZALI Hayat|Collège Beaulieu, Joué-lès-Tours (37)
VARENNES Sophie|Collège Malraux, Amboise (37)
PEILLON Florian|Collège Montjoie, Saran (45)
PETIT Pierre|LPO Pasteur, Le Blanc (36)
GUILLERM Valérie|LP Denis Papin, Romorantin (41)|S
SERRANO Anne-Sophie|Lycée Thérèse Planiol, Loches (37)
DREVET Christelle|Lycée Vaucanson, Tours (37)
GRUVIER Stéphanie|Lycée Léonard de Vinci, Amboise (37)
AUDEBERT Pauline|LGT Grandmont, Tours (37)
CROIZAT Aude|Lycée Vaucanson, Tours (37)`;
const FO_CSAA = `NAVARRO-GOBET Muriel|PLC, Lycée Vinci, Amboise (37)
DENAGE Christophe|PLP, Lycée Brisson, Vierzon (18)|S
JAUVIS Thibaut|PE, École du Grand Clair, Germigny-des-Prés (45)
JEANSON Ségolène|AAE, Collège Rabelais, Tours (37)
DEGERT Anne-Sophie|Perdir, Collège Jeanne d'Arc, Orléans (45)
TESSIER Sylvaine|PE, École Janvoie, Buzançais
DESSET Carine|PLC, Collège Armand, Dreux (28)
DESPLANCHES François|PEPS, Collège Saint-Exupéry, Contres (41)
GLEHEN Cécile|PE, École Berthelot, Dreux (28)
LOMBARD Manuela|AESH, École Mignonne, Joué-lès-Tours (37)
MEURQUIN Cédric|PLC, Collège De Coubertin, Saint-Jean-de-Braye (45)
LEBASTARD-HERMIER Noémie|PE, École Rabelais-Richelieu, Amboise (37)
GUILLERM Valérie|PLP, Lycée Papin, Romorantin (41)|S
LAMOUREUX Aurore|PE, École Decourtye, Chaudon (28)
LOHR Isabelle|PLC, Collège Brassens, Esvres (37)
QUESSARD Gilles|PLC, Collège Curie, Saint-Laurent-Nouan (41)
VIGNERON Nathalie|SAENES, Circonscription, Loches (37)
SOTIN Camille|PLC, Lycée Genevoix, Ingré (45)
LOISEL Géraldine|AED, Lycée Papin, Romorantin (41)
OLMEDO Salomé|PE, École Mignonne, Joué-lès-Tours (37)`;
const candid = t => t.split('\n').map((l, i) => { const [nom, info, s] = l.split('|'); return { rang: i + 1, nom, info, snetaa: s === 'S' }; });

function scrutinsDepart() {
  const L = (os) => os.map(([id, nom]) => ({ id, nom, present: true, voix: null, pct: null, siegesOff: null, candidats: null, p22: null, s22: null }));
  const S = (o) => Object.assign({ id: uid(), type: 'CSA', groupe: 'Académie', sieges: null, sansSieges: false, inscrits: null, votants: null, blancs: null, exprimes: null, listes: L(OS_PUBLIC), verifie: false, note: '', maj: null, fo: null, aVerifier: false }, o);
  const t = [
    S({ id: 'csaa', court: 'CSA académique', nom: "Comité social d'administration académique (CSA-A)", type: 'CSA', sieges: 10, fo: candid(FO_CSAA) }),
    S({ id: 'capa', court: 'CAPA enseignants 2nd degré', nom: 'CAPA agrégés, certifiés, PEPS, PLP, CPE, PsyEN… (2nd degré)', type: 'CAP', sieges: 19, fo: candid(FO_CAPA) }),
    S({ id: 'capa-enc', court: "CAPA personnels d'encadrement", nom: "CAPA des personnels d'encadrement", type: 'CAP', aVerifier: true }),
    S({ id: 'ccp-ens', court: 'CCP contractuels enseignants, CPE, PsyEN', nom: "CCP des contractuels d'enseignement, d'éducation et psychologues", type: 'CCP', aVerifier: true }),
    S({ id: 'ccp-aed', court: 'CCP contractuels AED, AESH', nom: "CCP des contractuels de surveillance et d'accompagnement (AED, AESH)", type: 'CCP', aVerifier: true }),
    S({ id: 'ccp-atss', court: 'CCP contractuels ATSS', nom: 'CCP des contractuels administratifs, techniques, sociaux et de santé', type: 'CCP', aVerifier: true }),
  ];
  DEPS.forEach(([n, d]) => t.push(S({ id: 'csasd' + n, court: 'CSA-SD ' + n + ' ' + d, nom: "CSA spécial départemental " + d + ' (' + n + ')', type: 'CSA', groupe: 'CSA spéciaux départementaux', sieges: 10, aVerifier: true })));
  DEPS.forEach(([n, d]) => t.push(S({ id: 'capd' + n, court: 'CAPD ' + n + ' ' + d, nom: 'CAPD des professeurs des écoles ' + d + ' (' + n + ')', type: 'CAP', groupe: '1er degré : CAPD', aVerifier: true })));
  t.push(S({ id: 'ccma', court: 'CCMA (privé sous contrat)', nom: 'Commission consultative mixte académique (maîtres du privé)', type: 'CAP', groupe: 'Enseignement privé', listes: L(OS_PRIVE), aVerifier: true }));
  t.push(S({ id: 'csamen', court: 'CSA ministériel (voix de l\'académie)', nom: "CSA ministériel de l'Éducation nationale : voix dans l'académie", type: 'CSA', groupe: 'National (part de l\'académie)', sansSieges: true }));
  return t;
}


/* Résultats nationaux du CSA ministériel MEN 2026 (relevé du 10/12/2026), ajoutés sans toucher à la saisie existante */
const CSAMEN_NAT = [['FSU', 'FSU', 143459, 6, 34.05, 6], ['UNSA', 'UNSA Éducation', 85829, 3, 19.37, 3], ['FO', 'FNEC FP-FO', 57735, 2, 14.05, 2], ['CGT', "CGT Éduc'action", 32479, 1, 6.64, 1], ['SNALC', 'SNALC', 30413, 1, 6.21, 1], ['CFDT', 'SGEN-CFDT', 26927, 1, 7.80, 1], ['SUD', 'SUD Éducation', 24463, 1, 5.09, 1],
  ['SNE', 'SNE-CSEN', 9239, 0, 2.41, 0], ['S2DE', "S2DE (directeurs d'école)", 7593, 0, null, null], ['AD', 'Action & Démocratie CFE-CGC', 3632, 0, 1.47, 0], ['SNCL', 'SNCL-SIES-SAGES (nom à confirmer)', 3388, 0, 0.89, 0], ['CFTC', 'CFTC', 3358, 0, 0.49, 0],
  ['STC', 'STC Éducation', 1341, 0, 0.37, 0], ['SENRES', 'SENRES', 1232, 0, 0.22, 0], ['SNAPEN', 'SNAPEN', 1208, 0, 0.34, 0], ['SPEG', 'SPEG', 1182, 0, 0.32, 0], ['ULDC', 'ULDC', 906, 0, null, null], ['FENUAPE', 'FEN-UAPE', 718, 0, 0.03, 0], ['UDAS', 'UDAS', 642, 0, 0.15, 0], ['ASAMEN', 'ASAMEN (nom à confirmer)', 239, 0, 0.08, 0], ['EIL', 'EIL Convergence', 94, 0, 0.03, 0]];
function majDonnees() {
  if (ST.scrutins.some(s => s.id === 'csamen-nat') || (ST.ajouts || []).includes('csamen-nat')) return;
  ST.scrutins.push({ id: 'csamen-nat', court: 'CSA ministériel MEN : résultat national', nom: "Comité social d'administration ministériel de l'Éducation nationale : résultats nationaux", type: 'CSA', groupe: 'National', sieges: 15, sansSieges: false, inscrits: null, votants: null, blancs: null, exprimes: 436077,
    listes: CSAMEN_NAT.map(([id, nom, voix, so, p22, s22]) => ({ id, nom, present: true, voix, pct: null, siegesOff: so, candidats: null, p22, s22 })),
    verifie: false, note: "Relevé du tableau du bureau de vote électronique le 10/12/2026, sous réserve de la proclamation officielle. Exprimés = somme des voix des listes. SGEN-CFDT lu 26 927 (cohérent avec 6,17 %). Deux noms illisibles déduits de 2022.", maj: now(), fo: null });
  (ST.ajouts = ST.ajouts || []).push('csamen-nat'); saveNow();
}

let ST;
function load() { try { ST = JSON.parse(localStorage.getItem(KEY)); } catch (e) { ST = null; } if (!ST || !ST.scrutins) ST = { v: 1, scrutins: scrutinsDepart(), cree: now() }; }
let saveT; function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { toast('⚠ Enregistrement impossible : mémoire pleine ?'); } }, 150); }
function saveNow() { clearTimeout(saveT); localStorage.setItem(KEY, JSON.stringify(ST)); }
const sc = id => ST.scrutins.find(s => s.id === id);

/* ---------- Photos (IndexedDB) ---------- */
const PH = {
  db: null,
  open() { return this.db ? Promise.resolve(this.db) : new Promise((ok, ko) => { const r = indexedDB.open('resultats2026-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(this.db = r.result); r.onerror = () => ko(r.error); }); },
  async put(k, v) { const d = await this.open(); return new Promise(ok => { const t = d.transaction('p', 'readwrite'); t.objectStore('p').put(v, k); t.oncomplete = ok; }); },
  async get(k) { const d = await this.open(); return new Promise(ok => { const r = d.transaction('p').objectStore('p').get(k); r.onsuccess = () => ok(r.result); }); },
  async del(k) { const d = await this.open(); return new Promise(ok => { const t = d.transaction('p', 'readwrite'); t.objectStore('p').delete(k); t.oncomplete = ok; }); },
  reduire(file) { return new Promise(ok => { const img = new Image(); img.onload = () => { const m = 1600, k = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .72)); URL.revokeObjectURL(img.src); }; img.src = URL.createObjectURL(file); }); }
};

/* ---------- Calculs ---------- */
function calc(s) {
  const L = s.listes.filter(l => l.present);
  const sumV = L.reduce((a, l) => a + (num(l.voix) || 0), 0);
  const blancs = num(s.blancs), votants = num(s.votants), inscrits = num(s.inscrits);
  let E = num(s.exprimes);
  const Eauto = votants != null && blancs != null ? votants - blancs : null;
  if (E == null) E = Eauto != null ? Eauto : (sumV || null);
  // voix estimées depuis un % saisi
  const R = L.map(l => { let v = num(l.voix), est = false; if (v == null && num(l.pct) != null && E) { v = Math.round(num(l.pct) * E / 100); est = true; } return { l, v, est, pct: v != null && E ? v * 100 / E : num(l.pct), q: 0, r: 0, tie: false }; });
  const S = num(s.sieges);
  let Q = null, tie = false;
  if (!s.sansSieges && S && E && R.every(x => x.v != null) && R.length) {
    Q = E / S;
    R.forEach(x => { x.q = Math.floor(x.v * S / E + 1e-9); });
    let reste = S - R.reduce((a, x) => a + x.q, 0);
    while (reste > 0) {
      let best = null;
      for (const x of R) {
        if (!x.v) continue;
        if (!best) { best = [x]; continue; }
        const b = best[0], a1 = x.v * (b.q + b.r + 1), a2 = b.v * (x.q + x.r + 1);
        if (a1 > a2) best = [x]; else if (a1 === a2) best.push(x);
      }
      if (!best) break;
      if (best.length > 1) {
        const mv = Math.max(...best.map(x => x.v)); best = best.filter(x => x.v === mv);
        if (best.length > 1 && s.type === 'CSA') { const mc = Math.max(...best.map(x => num(x.l.candidats) || 0)); if (mc) best = best.filter(x => (num(x.l.candidats) || 0) === mc); }
        if (best.length > 1) { best.forEach(x => x.tie = true); tie = true; }
      }
      best[0].r++; reste--;
    }
  }
  R.forEach(x => { x.calc = Q != null ? x.q + x.r : null; x.off = num(x.l.siegesOff); x.total = x.off != null ? x.off : x.calc; });
  const R2 = R.slice().sort((a, b) => (b.v || 0) - (a.v || 0)); R2.forEach((x, i) => x.rang = x.v != null ? i + 1 : null);
  const alertes = [];
  if (inscrits != null && votants != null && votants > inscrits) alertes.push('Plus de votants que d\'inscrits.');
  if (num(s.exprimes) != null && Eauto != null && num(s.exprimes) !== Eauto) alertes.push('Exprimés ≠ votants − blancs et nuls (' + fmt(Eauto) + ').');
  if (E && sumV && R.every(x => !x.est && x.v != null) && sumV !== E) alertes.push('Total des voix des listes (' + fmt(sumV) + ') ≠ exprimés (' + fmt(E) + ').');
  if (tie) alertes.push('Égalité parfaite pour un siège au reste : départage par tirage au sort.');
  if (R.some(x => x.off != null && x.calc != null && x.off !== x.calc)) alertes.push('Sièges officiels différents du calcul de l\'application : vérifie la saisie.');
  if (!s.sansSieges && !S) alertes.push('Nombre de sièges à pourvoir non saisi : les sièges ne sont pas calculés.');
  const saisies = R.filter(x => x.v != null).length;
  const etat = s.verifie ? 'verifie' : !saisies && votants == null ? 'vide' : saisies === R.length && R.length && (votants != null || E) ? 'complet' : 'partiel';
  const fo = R.find(x => x.l.id === 'FO') || null;
  return { R, E, Eauto, Q, S, sumV, inscrits, votants, blancs, part: inscrits && votants != null ? votants * 100 / inscrits : null, alertes, etat, fo, tie };
}
const ETATS = { vide: 'à saisir', partiel: 'en cours', complet: 'complet', verifie: 'vérifié' };

/* ---------- Interface ---------- */
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600); }
function sheet(html) { $('#sheet .sh').innerHTML = html; $('#sheet').classList.remove('hidden'); }
function closeSheet() { $('#sheet').classList.add('hidden'); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });

let route = { p: 'home' };
function go(p, arg) { route = { p, arg }; history.pushState(route, ''); render(); window.scrollTo(0, 0); }
window.addEventListener('popstate', e => { route = e.state || { p: 'home' }; render(); });
$$('#bar button').forEach(b => b.onclick = () => go(b.dataset.go));
$('#back').onclick = () => history.back();
$('#menuBtn').onclick = () => menu();

function render() {
  $$('#bar button').forEach(b => b.classList.toggle('on', b.dataset.go === route.p));
  $('#back').classList.toggle('hidden', route.p === 'home');
  const P = { home, scrutin: pScrutin, fo: pFO, sieges: pSieges, export: pExport, candidats: pCandidats }[route.p] || home;
  P(route.arg);
}

function home() {
  $('#titre').textContent = 'Résultats 2026 · Orléans-Tours';
  const cs = ST.scrutins.map(s => [s, calc(s)]);
  const fini = cs.filter(([, c]) => c.etat === 'complet' || c.etat === 'verifie').length;
  const inst = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let h = inst ? '' : `<div class="card" style="border:2px solid #E86800"><b>📲 Installer l'application sur ce téléphone</b><div class="small mut">Elle aura son icône sur l'écran d'accueil et marchera sans réseau.</div><button class="btn o big" onclick="installer()">📲 Installer maintenant</button></div>`;
  h += `<div class="card"><b>${fini} / ${cs.length} scrutins saisis</b><div class="prog"><i style="width:${cs.length ? fini * 100 / cs.length : 0}%"></i></div>
    <div class="small mut">Touche un scrutin pour saisir. Tout est enregistré dans le téléphone au fil de la frappe, même sans réseau.</div></div>`;
  let g = null;
  cs.forEach(([s, c]) => {
    if (s.groupe !== g) { g = s.groupe; h += `<h2>${esc(g)}</h2>`; }
    const fo = c.fo && c.fo.v != null ? `${pc(c.fo.pct, 1)}${c.fo.total != null ? '<br>' + c.fo.total + ' siège' + (c.fo.total > 1 ? 's' : '') : ''}` : (c.fo ? '' : '<span class="mut">pas de liste FO</span>');
    h += `<button class="sc" onclick="go('scrutin','${s.id}')"><span class="dot ${c.etat}"></span><span class="nm"><b>${esc(s.court)}</b><span class="small mut">${ETATS[c.etat]}${c.part != null ? ' · participation ' + pc(c.part, 1) : ''}${s.sieges ? ' · ' + s.sieges + ' sièges' : (s.sansSieges ? '' : ' · <span style="color:#C80030">sièges ?</span>')}</span></span><span class="fo">${fo}</span></button>`;
  });
  h += `<button class="btn sec big" onclick="ajouterScrutin()">➕ Ajouter un scrutin</button>`;
  $('#main').innerHTML = h;
}

function pScrutin(id) {
  const s = sc(id); if (!s) return go('home');
  $('#titre').textContent = s.court;
  const c = calc(s);
  const i = ST.scrutins.indexOf(s), prev = ST.scrutins[i - 1], next = ST.scrutins[i + 1];
  const inp = (k, lab, val, auto) => `<div class="f"><label>${lab}</label><input class="num${auto ? ' auto' : ''}" inputmode="numeric" enterkeyhint="next" data-k="${k}" value="${val == null ? '' : val}" placeholder="${auto != null ? esc(auto) : ''}"></div>`;
  let h = `<div class="small mut">${esc(s.nom)}</div>
  <div class="card"><div class="grid">
    ${inp('inscrits', 'Inscrits', s.inscrits)}${inp('votants', 'Votants', s.votants)}
    ${inp('blancs', 'Blancs et nuls', s.blancs)}${inp('exprimes', 'Exprimés', s.exprimes, c.Eauto != null ? fmt(c.Eauto) + ' (calcul)' : '')}
    ${s.sansSieges ? '' : inp('sieges', 'Sièges titulaires à pourvoir', s.sieges)}
    <div class="f"><label>Participation</label><div style="font-size:1.25rem;font-weight:700;padding:.45rem 0;color:var(--v)" id="partv">${c.part != null ? pc(c.part) : '–'}</div></div>
  </div>${s.aVerifier && !s.sansSieges ? '<div class="small mut" style="margin-top:.3rem">Nombre de sièges : recopie celui affiché par le rectorat.</div>' : ''}
  ${c.Q ? `<div class="small mut" id="qv">Quotient électoral : ${c.Q.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} voix par siège</div>` : '<div class="small mut" id="qv"></div>'}</div>
  <div id="al">${c.alertes.map(a => `<div class="alert">${esc(a)}</div>`).join('')}</div>
  <h2>Listes</h2><div class="small mut">Saisis les voix (ou le % si seul le % s'affiche). Les sièges se calculent ; corrige-les seulement si le résultat officiel diffère.</div>`;
  c.R.forEach(x => {
    const l = x.l, fo = l.id === 'FO';
    h += `<div class="lst${fo ? ' fo' : ''}" data-l="${l.id}"><div class="lh"><b>${esc(l.nom)}</b><span class="rg small mut">${x.rang ? x.rang + '<sup>e</sup>' : ''}</span><button class="x" onclick="absente('${s.id}','${l.id}')" title="Pas de liste à ce scrutin">✕</button></div>
      <div class="lrow"><div class="f"><label>Voix</label><input class="num" inputmode="numeric" enterkeyhint="next" data-lk="voix" value="${l.voix == null ? '' : l.voix}"></div>
      <div class="f"><label>%</label><input class="num${l.voix != null ? ' auto' : ''}" inputmode="decimal" enterkeyhint="next" data-lk="pct" value="${l.voix != null ? '' : (l.pct == null ? '' : l.pct)}" placeholder="${x.pct != null ? x.pct.toFixed(2).replace('.', ',') : ''}"></div>
      ${s.sansSieges ? '<div></div>' : `<div class="f"><label>Sièges</label><input class="num${l.siegesOff == null ? ' auto' : ''}" inputmode="numeric" enterkeyhint="next" data-lk="siegesOff" value="${l.siegesOff == null ? '' : l.siegesOff}" placeholder="${x.calc == null ? '' : x.calc}"></div>`}</div>
      <div class="seat">${seatTxt(x, s)}</div></div>`;
  });
  const abs = s.listes.filter(l => !l.present);
  if (abs.length) h += `<div class="small mut">Pas de liste : ${abs.map(l => `<button class="x" onclick="absente('${s.id}','${l.id}',true)">↺ ${esc(l.nom)}</button>`).join(' ')}</div>`;
  h += `<button class="btn sec" onclick="ajouterListe('${s.id}')">➕ Autre liste</button>`;
  if (s.fo) h += `<button class="btn o" onclick="go('candidats','${s.id}')">⭐ Liste FO et élus SNETAA</button>`;
  h += `<h2>Compléments</h2><div class="card"><div class="f"><label>Remarque (recours, égalité, rectification…)</label><textarea data-k="note" rows="2">${esc(s.note)}</textarea></div>
    <div style="margin-top:.5rem"><label class="btn sec" style="cursor:pointer">📷 Photo de l'écran<input type="file" accept="image/*" capture="environment" class="hidden" onchange="ajPhoto('${s.id}',this)"></label> <button class="btn sec" onclick="partagerScrutin('${s.id}')">📤 Envoyer ce résultat</button> <button class="btn sec" onclick="cmp22('${s.id}')">📈 Rappel 2022</button></div>
    <div class="photos" id="photos"></div></div>
  <label class="chk card"><input type="checkbox" ${s.verifie ? 'checked' : ''} onchange="verif('${s.id}',this.checked)"> <b>Résultat vérifié</b> (conforme à la proclamation)</label>
  <div class="nav2">${prev ? `<button class="btn sec" onclick="go('scrutin','${prev.id}')">‹ ${esc(prev.court)}</button>` : ''}${next ? `<button class="btn" onclick="go('scrutin','${next.id}')">${esc(next.court)} ›</button>` : ''}</div>
  <button class="x" style="margin-top:1rem" onclick="suppScrutin('${s.id}')">🗑 Supprimer ce scrutin</button> <button class="x" onclick="renommer('${s.id}')">✎ Renommer</button> <button class="x" onclick="raz('${s.id}')">↺ Vider la saisie</button>`;
  $('#main').innerHTML = h;
  // saisie
  $$('[data-k]').forEach(el => el.addEventListener('input', () => { const k = el.dataset.k; s[k] = k === 'note' ? el.value : num(el.value.replace(/\s/g, '').replace(',', '.')); s.maj = now(); save(); maj(s); }));
  $$('[data-lk]').forEach(el => el.addEventListener('input', () => { const l = s.listes.find(z => z.id === el.closest('[data-l]').dataset.l); l[el.dataset.lk] = num(el.value.replace(/\s/g, '').replace(',', '.')); s.maj = now(); save(); maj(s); }));
  // « suivant » du clavier
  const champs = $$('input.num');
  champs.forEach((el, k) => el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const n = champs[k + 1]; if (n) n.focus(); else el.blur(); } }));
  photos(s);
}
function seatTxt(x, s) {
  if (s.sansSieges) return x.v != null ? `${fmt(x.v)} voix${x.est ? ' (estimées)' : ''} · ${pc(x.pct)}` : '';
  if (x.calc == null) return x.v != null ? `${fmt(x.v)} voix${x.est ? ' (estimées depuis le %)' : ''} · ${pc(x.pct)}` : '';
  const d = `${x.q} au quotient + ${x.r} au reste`;
  return `<b>${x.total} siège${x.total > 1 ? 's' : ''}</b> ${x.off != null && x.off !== x.calc ? `<span class="tag r">officiel ; calcul : ${x.calc}</span>` : `(${d})`}${x.tie ? ' <span class="tag w">égalité</span>' : ''}${x.est ? ' <span class="tag w">voix estimées</span>' : ''} · ${pc(x.pct)}`;
}
function maj(s) {
  const c = calc(s);
  $('#partv').textContent = c.part != null ? pc(c.part) : '–';
  $('#qv').textContent = c.Q ? 'Quotient électoral : ' + c.Q.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' voix par siège' : '';
  const ex = $('[data-k="exprimes"]'); if (ex) ex.placeholder = c.Eauto != null ? fmt(c.Eauto) + ' (calcul)' : '';
  $('#al').innerHTML = c.alertes.map(a => `<div class="alert">${esc(a)}</div>`).join('');
  c.R.forEach(x => {
    const b = $(`[data-l="${x.l.id}"]`); if (!b) return;
    $('.seat', b).innerHTML = seatTxt(x, s); $('.rg', b).innerHTML = x.rang ? x.rang + '<sup>e</sup>' : '';
    const p = $('[data-lk="pct"]', b); p.placeholder = x.pct != null ? x.pct.toFixed(2).replace('.', ',') : ''; p.classList.toggle('auto', x.l.voix != null);
    const so = $('[data-lk="siegesOff"]', b); if (so) { so.placeholder = x.calc == null ? '' : x.calc; so.classList.toggle('auto', x.l.siegesOff == null); }
  });
}
function absente(id, lid, remettre) { const s = sc(id), l = s.listes.find(z => z.id === lid); l.present = !!remettre; if (!remettre) { l.voix = l.pct = l.siegesOff = null; } save(); render(); }
function ajouterListe(id) { const n = prompt('Nom de la liste (organisation syndicale) :'); if (!n) return; sc(id).listes.push({ id: uid(), nom: n.trim(), present: true, voix: null, pct: null, siegesOff: null, candidats: null, p22: null, s22: null }); save(); render(); }
function verif(id, v) { const s = sc(id); s.verifie = v; save(); if (v) { toast('✔ ' + s.court + ' vérifié'); } }
function suppScrutin(id) { const s = sc(id); if (!confirm('Supprimer « ' + s.court + ' » ? (par exemple s\'il n\'y a pas eu de scrutin)')) return; ST.scrutins.splice(ST.scrutins.indexOf(s), 1); saveNow(); go('home'); }
function renommer(id) { const s = sc(id); const n = prompt('Nom court du scrutin :', s.court); if (!n) return; s.court = n.trim(); const l = prompt('Intitulé complet :', s.nom); if (l) s.nom = l.trim(); save(); render(); }
function raz(id) { const s = sc(id); if (!confirm('Vider toute la saisie de « ' + s.court + ' » ?')) return; Object.assign(s, { inscrits: null, votants: null, blancs: null, exprimes: null, verifie: false }); s.listes.forEach(l => Object.assign(l, { voix: null, pct: null, siegesOff: null })); save(); render(); }
function ajouterScrutin() {
  const groupes = [...new Set(ST.scrutins.map(s => s.groupe))];
  sheet(`<h3>Ajouter un scrutin</h3>
  <div class="f"><label>Nom court</label><input id="ns_c" placeholder="ex. CAPA ATRF"></div>
  <div class="f" style="margin-top:.4rem"><label>Type</label><select id="ns_t"><option value="CSA">CSA (égalité : plus de candidats)</option><option value="CAP">CAP / CCM</option><option value="CCP">CCP</option></select></div>
  <div class="f" style="margin-top:.4rem"><label>Rubrique</label><select id="ns_g">${groupes.map(g => `<option>${esc(g)}</option>`).join('')}<option value="Autres scrutins">Autres scrutins</option></select></div>
  <div class="f" style="margin-top:.4rem"><label>Sièges titulaires (vide si non concerné)</label><input id="ns_s" inputmode="numeric"></div>
  <label class="chk" style="margin-top:.5rem"><input type="checkbox" id="ns_p"> Enseignement privé (listes du privé)</label>
  <button class="btn big" onclick="ajSc()">Ajouter</button><button class="btn sec big" onclick="closeSheet()">Annuler</button>`);
}
function ajSc() {
  const c = $('#ns_c').value.trim(); if (!c) return toast('Donne un nom');
  const os = $('#ns_p').checked ? OS_PRIVE : OS_PUBLIC, g = $('#ns_g').value;
  const s = { id: uid(), court: c, nom: c, type: $('#ns_t').value, groupe: g, sieges: num($('#ns_s').value), sansSieges: !$('#ns_s').value, inscrits: null, votants: null, blancs: null, exprimes: null, listes: os.map(([id, nom]) => ({ id, nom, present: true, voix: null, pct: null, siegesOff: null, candidats: null, p22: null, s22: null })), verifie: false, note: '', fo: null };
  let k = -1; ST.scrutins.forEach((z, i) => { if (z.groupe === g) k = i; });
  ST.scrutins.splice(k < 0 ? ST.scrutins.length : k + 1, 0, s); saveNow(); closeSheet(); go('scrutin', s.id);
}
function cmp22(id) {
  const s = sc(id);
  sheet(`<h3>Rappel 2022 : ${esc(s.court)}</h3><div class="small mut">Facultatif : pour afficher l'évolution dans le bilan.</div>
  ${s.listes.filter(l => l.present).map(l => `<div class="lrow" style="grid-template-columns:1.4fr 1fr 1fr;margin:.35rem 0" data-l22="${l.id}"><div style="align-self:center"><b>${esc(l.nom)}</b></div><div class="f"><label>% 2022</label><input class="num" inputmode="decimal" data-k22="p22" value="${l.p22 == null ? '' : String(l.p22).replace('.', ',')}"></div><div class="f"><label>Sièges 2022</label><input class="num" inputmode="numeric" data-k22="s22" value="${l.s22 == null ? '' : l.s22}"></div></div>`).join('')}
  <button class="btn big" onclick="closeSheet();render()">Fermer</button>`);
  $$('[data-k22]').forEach(el => el.oninput = () => { const l = s.listes.find(z => z.id === el.closest('[data-l22]').dataset.l22); l[el.dataset.k22] = num(el.value.replace(',', '.')); save(); });
}
async function ajPhoto(id, inp) { const f = inp.files[0]; if (!f) return; const s = sc(id); const k = id + '_' + Date.now(); await PH.put(k, await PH.reduire(f)); (s.photos = s.photos || []).push(k); save(); toast('📷 Photo ajoutée'); photos(s); }
async function photos(s) { const z = $('#photos'); if (!z || !s.photos) return; z.innerHTML = ''; for (const k of s.photos) { const d = await PH.get(k); if (d) { const i = new Image(); i.src = d; i.onclick = () => sheet(`<img src="${d}" style="width:100%"><button class="btn r" onclick="suppPhoto('${s.id}','${k}')">🗑 Supprimer</button><button class="btn sec" onclick="closeSheet()">Fermer</button>`); z.appendChild(i); } } }
async function suppPhoto(id, k) { const s = sc(id); s.photos = s.photos.filter(x => x !== k); await PH.del(k); save(); closeSheet(); render(); }

function texteScrutin(s) {
  const c = calc(s);
  let t = `${s.court} : résultats ${c.inscrits != null ? '\nInscrits ' + fmt(c.inscrits) : ''}${c.votants != null ? ' · votants ' + fmt(c.votants) + (c.part != null ? ' (' + pc(c.part, 1) + ')' : '') : ''}${c.E ? ' · exprimés ' + fmt(c.E) : ''}\n`;
  c.R.slice().sort((a, b) => (b.v || 0) - (a.v || 0)).forEach(x => { t += `${x.l.id === 'FO' ? '⭐ ' : '• '}${x.l.nom} : ${x.v != null ? fmt(x.v) + ' voix, ' + pc(x.pct) : '?'}${x.total != null ? ', ' + x.total + ' siège' + (x.total > 1 ? 's' : '') : ''}\n`; });
  return t;
}
async function partagerScrutin(id) { const t = texteScrutin(sc(id)); if (navigator.share) { try { await navigator.share({ text: t }); } catch (e) { } } else { await navigator.clipboard.writeText(t); toast('Copié'); } }

/* ---------- Liste FO, élus, SNETAA ---------- */
function elus(s) {
  const c = calc(s); const n = c.fo ? c.fo.total || 0 : 0;
  return (s.fo || []).map(k => ({ ...k, statut: k.rang <= n ? 'titulaire' : k.rang <= 2 * n ? 'suppléant(e)' : '' }));
}
function pCandidats(id) {
  const s = sc(id); $('#titre').textContent = 'Liste FO · ' + s.court;
  const c = calc(s), n = c.fo ? c.fo.total || 0 : 0;
  let h = `<div class="card small">FO : <b>${n} siège${n > 1 ? 's' : ''}</b>${c.fo && c.fo.total == null ? ' (pas encore calculé)' : ''}. Titulaires = ${n ? '1 à ' + n : '–'} ; suppléant(e)s = ${n ? (n + 1) + ' à ' + 2 * n : '–'} (ordre de la liste).<br>Coche <b>SNETAA</b> pour chaque adhérent du SNETAA-FO.</div>`;
  elus(s).forEach((k, i) => {
    h += `<label class="cand${k.statut ? ' elu' : ''}"><span class="r">${k.rang}.</span><span class="n"><b>${esc(k.nom)}</b><br><span class="small mut">${esc(k.info || '')}</span>${k.statut ? `<br><span class="tag ${k.statut === 'titulaire' ? 'g' : 'w'}">${k.statut}</span>` : ''}</span><span class="small">SNETAA</span><input type="checkbox" ${k.snetaa ? 'checked' : ''} onchange="snetaa('${s.id}',${i},this.checked)"></label>`;
  });
  h += `<button class="btn sec big" onclick="go('scrutin','${s.id}')">‹ Retour à la saisie</button>`;
  $('#main').innerHTML = h;
}
function snetaa(id, i, v) { sc(id).fo[i].snetaa = v; save(); }

/* ---------- Bilan FO ---------- */
function bilanFO() {
  return ST.scrutins.map(s => { const c = calc(s); return { s, c, fo: c.fo }; }).filter(x => x.fo && (x.fo.v != null || x.fo.total != null));
}
function pFO() {
  $('#titre').textContent = 'Bilan Force ouvrière';
  const B = bilanFO();
  const tot = B.reduce((a, x) => a + (x.fo.total || 0), 0);
  let h = `<div class="card"><b>FNEC FP-FO : ${tot} siège${tot > 1 ? 's' : ''}</b> sur ${B.length} scrutin${B.length > 1 ? 's' : ''} saisi${B.length > 1 ? 's' : ''}.</div>`;
  if (!B.length) h += '<div class="alert">Aucun résultat FO saisi pour l\'instant.</div>';
  B.forEach(({ s, c, fo }) => {
    const nb = c.R.filter(x => x.v != null).length;
    const d = fo.l.p22 != null && fo.pct != null ? fo.pct - fo.l.p22 : null, ds = fo.l.s22 != null && fo.total != null ? fo.total - fo.l.s22 : null;
    const devant = c.R.filter(x => x.rang && fo.rang && x.rang === fo.rang - 1)[0], derriere = c.R.filter(x => x.rang && fo.rang && x.rang === fo.rang + 1)[0];
    const el = s.fo ? elus(s).filter(k => k.statut === 'titulaire') : [];
    h += `<div class="card" onclick="go('scrutin','${s.id}')"><h3>${esc(s.court)}</h3>
      <div><span class="tag o">${fo.rang ? fo.rang + '<sup>e</sup> sur ' + nb : '–'}</span> <b>${fmt(fo.v)}</b> voix · <b>${pc(fo.pct)}</b>${fo.total != null ? ` · <b>${fo.total}</b> siège${fo.total > 1 ? 's' : ''} sur ${c.S}` : ''}</div>
      ${d != null || ds != null ? `<div class="small">Évolution / 2022 : ${d != null ? (d >= 0 ? '+' : '') + d.toFixed(2).replace('.', ',') + ' pt' : ''}${ds != null ? ' · ' + (ds >= 0 ? '+' : '') + ds + ' siège(s)' : ''}</div>` : ''}
      <div class="small mut">${devant ? 'Devant FO : ' + esc(devant.l.nom) + ' (' + pc(devant.pct, 1) + ', écart ' + fmt(devant.v - fo.v) + ' voix)' : 'FO en tête'}${derriere ? ' · derrière : ' + esc(derriere.l.nom) + ' (' + pc(derriere.pct, 1) + ')' : ''}</div>
      ${el.length ? `<div class="small" style="margin-top:.3rem">Élus titulaires FO : ${el.map(k => esc(k.nom) + (k.snetaa ? ' <span class="tag v">SNETAA</span>' : '')).join(', ')}</div>` : ''}</div>`;
  });
  $('#main').innerHTML = h;
}

/* ---------- Récapitulatif des sièges ---------- */
function osCols() { const m = new Map(); ST.scrutins.forEach(s => s.listes.forEach(l => { if (l.present && !m.has(l.id)) m.set(l.id, l.nom); })); return [...m]; }
function recapSieges() {
  const cols = osCols(); const lignes = [];
  ST.scrutins.filter(s => !s.sansSieges).forEach(s => { const c = calc(s); const r = { s, c, v: {} }; c.R.forEach(x => r.v[x.l.id] = x.total); lignes.push(r); });
  const tot = {}; cols.forEach(([id]) => tot[id] = lignes.reduce((a, r) => a + (r.v[id] || 0), 0));
  return { cols, lignes, tot };
}
function pSieges() {
  $('#titre').textContent = 'Sièges par instance';
  const { cols, lignes, tot } = recapSieges();
  let h = `<div class="small mut">Sièges de titulaires obtenus (calcul ou saisie officielle). Colonne FO surlignée.</div><div class="scroll"><table class="t"><tr><th>Instance</th><th>Sièges</th>${cols.map(([id, n]) => `<th${id === 'FO' ? ' style="background:#E86800"' : ''}>${esc(id === 'FO' ? 'FO' : n.split(' ')[0])}</th>`).join('')}</tr>`;
  lignes.forEach(r => { h += `<tr onclick="go('scrutin','${r.s.id}')"><td>${esc(r.s.court)}</td><td>${r.s.sieges || '?'}</td>${cols.map(([id]) => `<td${id === 'FO' ? ' style="background:#fff3e6;font-weight:700"' : ''}>${r.v[id] == null ? (r.s.listes.some(l => l.id === id && l.present) ? '·' : '') : r.v[id]}</td>`).join('')}</tr>`; });
  h += `<tr><td><b>Total</b></td><td></td>${cols.map(([id]) => `<td><b>${tot[id]}</b></td>`).join('')}</tr></table></div>
  <div class="small mut" style="margin-top:.4rem">« · » : liste présente, résultat pas encore saisi.</div>`;
  $('#main').innerHTML = h;
}

/* ---------- Exports ---------- */
function pExport() {
  $('#titre').textContent = 'PDF, Excel et sauvegarde';
  const B = bilanFO();
  $('#main').innerHTML = `<div class="card"><b>Récapitulatif pour le SNETAA national</b><div class="small mut">PDF : bilan FO, sièges par instance, puis le détail de chaque scrutin. Excel : les mêmes tableaux, prêts à retravailler.</div>
    <button class="btn big o" onclick="exportPDF()">📄 Créer le PDF</button><button class="btn big g" onclick="exportXLSX()">📊 Créer le fichier Excel</button>
    <label class="chk small"><input type="checkbox" id="xVides"> Inclure les scrutins non saisis</label></div>
    <div class="card"><b>Texte rapide FO</b><div class="small mut">Pour un SMS ou un message instantané.</div><button class="btn sec big" onclick="partagerFO()">📤 Envoyer le bilan FO en texte</button></div>
    <div class="card"><b>Sauvegarde</b><div class="small mut">Pour récupérer la saisie sur l'ordinateur ou un autre téléphone.</div>
    <button class="btn sec big" onclick="exportJSON()">💾 Enregistrer une sauvegarde</button><label class="btn sec big" style="text-align:center">📂 Restaurer une sauvegarde<input type="file" accept=".json,application/json" class="hidden" onchange="importJSON(this)"></label></div>
    <div class="small mut">${B.length} scrutin(s) avec un résultat FO · dernière saisie : ${esc(ST.scrutins.map(s => s.maj).filter(Boolean).sort().pop() || '–')}</div>`;
}
const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}h${z(d.getMinutes())}`; };
async function livrer(blob, nom, titre) {
  const f = new File([blob], nom, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: titre }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast('⬇ ' + nom);
}
const aExporter = () => ST.scrutins.filter(s => ($('#xVides') && $('#xVides').checked) || calc(s).etat !== 'vide');
function imgData(src) { return new Promise(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); ok({ d: c.toDataURL('image/png'), w: i.width, h: i.height }); }; i.onerror = () => ok(null); i.src = src; }); }
async function exportPDF() {
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const V = [96, 16, 128], O = [232, 104, 0], W = doc.internal.pageSize.getWidth();
  const logo = await imgData('../img/logo-fo.png');
  const entete = (t) => { doc.setFillColor(...V); doc.rect(0, 0, W, 18, 'F'); if (logo) try { const lh = 14, lw = lh * logo.w / logo.h; doc.addImage(logo.d, 'PNG', W - 8 - lw, 2, lw, lh); } catch (e) { } doc.setTextColor(255); doc.setFontSize(13); doc.setFont('helvetica', 'bold'); doc.text(t, 10, 11.5); doc.setTextColor(0); doc.setFont('helvetica', 'normal'); };
  const L = aExporter(), B = bilanFO().filter(x => L.includes(x.s));
  entete('Élections professionnelles 2026 · Académie d\'Orléans-Tours');
  doc.setFontSize(10); doc.text(doc.splitTextToSize('Résultats relevés au rectorat le ' + now() + ' par le SNETAA-FO Orléans-Tours. Sous réserve des procès-verbaux officiels.', W - 20), 10, 25);
  const totFO = B.reduce((a, x) => a + (x.fo.total || 0), 0);
  doc.setFontSize(12); doc.setFont('helvetica', 'bold'); doc.setTextColor(...O); doc.text('Bilan FNEC FP-FO : ' + totFO + ' siège' + (totFO > 1 ? 's' : '') + ' de titulaire', 10, 36); doc.setTextColor(0); doc.setFont('helvetica', 'normal');
  doc.autoTable({ startY: 40, head: [['Scrutin', 'Rang FO', 'Voix FO', '% FO', 'Sièges FO', 'Évol. / 2022', 'Élus titulaires FO (SNETAA*)']],
    body: B.map(({ s, c, fo }) => { const el = s.fo ? elus(s).filter(k => k.statut === 'titulaire').map(k => k.nom + (k.snetaa ? '*' : '')).join(', ') : ''; const d = fo.l.p22 != null && fo.pct != null ? fo.pct - fo.l.p22 : null; return [s.court, fo.rang ? fo.rang + 'e / ' + c.R.filter(x => x.v != null).length : '', fmt(fo.v), pc(fo.pct), fo.total == null ? '' : fo.total + (c.S ? ' / ' + c.S : ''), d == null ? '' : (d >= 0 ? '+' : '') + d.toFixed(2).replace('.', ',') + ' pt' + (fo.l.s22 != null && fo.total != null ? ' ; ' + (fo.total - fo.l.s22 >= 0 ? '+' : '') + (fo.total - fo.l.s22) + ' s.' : ''), el]; }),
    styles: { fontSize: 8.5, cellPadding: 1.6, overflow: 'linebreak' }, headStyles: { fillColor: O }, columnStyles: { 0: { cellWidth: 42 }, 6: { cellWidth: 55 } } });
  doc.setFontSize(8); doc.text('* adhérent(e) du SNETAA-FO. Titulaires désignés dans l\'ordre de la liste.', 10, doc.lastAutoTable.finalY + 5);
  // sièges
  const { cols: cols0, lignes } = recapSieges(); const LS = lignes.filter(r => L.includes(r.s)); const cols = cols0.filter(([id]) => LS.some(r => r.s.listes.some(l => l.id === id && l.present)));
  doc.addPage(); entete('Sièges obtenus par instance');
  doc.autoTable({ startY: 24, head: [['Instance', 'Sièges', ...cols.map(([id, n]) => id === 'FO' ? 'FO' : n)]], body: [...LS.map(r => [r.s.court, r.s.sieges || '', ...cols.map(([id]) => r.v[id] == null ? '' : r.v[id])]), ['TOTAL', LS.reduce((a, r) => a + (r.s.sieges || 0), 0), ...cols.map(([id]) => LS.reduce((a, r) => a + (r.v[id] || 0), 0))]],
    styles: { fontSize: 8, cellPadding: 1.4, halign: 'center' }, columnStyles: { 0: { halign: 'left', cellWidth: 46 } }, headStyles: { fillColor: V, fontSize: 7.5 },
    didParseCell: d => { const k = d.column.index - 2; if (k >= 0 && cols[k] && cols[k][0] === 'FO') { d.cell.styles.fillColor = d.section === 'head' ? O : [255, 240, 225]; d.cell.styles.fontStyle = 'bold'; } if (d.row.index === LS.length && d.section === 'body') d.cell.styles.fontStyle = 'bold'; } });
  // détail
  doc.addPage(); entete('Détail des scrutins'); let y = 24;
  L.forEach(s => {
    const c = calc(s);
    if (y > 240) { doc.addPage(); entete('Détail des scrutins (suite)'); y = 24; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...V); doc.text(s.nom, 10, y, { maxWidth: W - 20 }); doc.setTextColor(0); doc.setFont('helvetica', 'normal');
    y += doc.splitTextToSize(s.nom, W - 20).length * 4.6;
    doc.setFontSize(8.5); doc.text(`Inscrits : ${fmt(c.inscrits) || '?'}   Votants : ${fmt(c.votants) || '?'}${c.part != null ? ' (' + pc(c.part) + ')' : ''}   Blancs et nuls : ${fmt(c.blancs) || '?'}   Exprimés : ${fmt(c.E) || '?'}${s.sansSieges ? '' : '   Sièges : ' + (s.sieges || '?') + (c.Q ? '   Quotient : ' + sp(c.Q.toLocaleString('fr-FR', { maximumFractionDigits: 2 })) : '')}${s.verifie ? '   [vérifié]' : ''}`, 10, y + 1); y += 3;
    doc.autoTable({ startY: y, head: [['Liste', 'Voix', '%', ...(s.sansSieges ? [] : ['Quotient', 'Reste', 'Sièges']), 'Rang']], body: c.R.slice().sort((a, b) => (b.v || 0) - (a.v || 0)).map(x => [x.l.nom, x.v == null ? '' : fmt(x.v) + (x.est ? ' (est.)' : ''), pc(x.pct), ...(s.sansSieges ? [] : [x.calc == null ? '' : x.q, x.calc == null ? '' : x.r, x.total == null ? '' : x.total + (x.off != null && x.off !== x.calc ? ' (off.)' : '')]), x.rang || '']),
      styles: { fontSize: 8, cellPadding: 1.2, halign: 'right' }, columnStyles: { 0: { halign: 'left', cellWidth: 55 } }, headStyles: { fillColor: [27, 42, 74] }, margin: { left: 10, right: 10 },
      didParseCell: d => { if (d.section === 'body' && /FO/.test(d.row.raw[0])) { d.cell.styles.fillColor = [255, 240, 225]; d.cell.styles.fontStyle = 'bold'; } } });
    y = doc.lastAutoTable.finalY + 3;
    const al = c.alertes.filter(a => !/non saisi/.test(a)); if (s.note || al.length) { doc.setFontSize(7.5); const t = doc.splitTextToSize([s.note, ...al].filter(Boolean).join(' · '), W - 20); doc.text(t, 10, y + 1); y += t.length * 3.4; }
    y += 5;
  });
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(120); doc.text('SNETAA-FO Orléans-Tours · élections professionnelles 2026 · page ' + i + '/' + n, W / 2, 291, { align: 'center' }); }
  await livrer(doc.output('blob'), `Resultats_elections_2026_Orleans-Tours_${stamp()}.pdf`, 'Résultats élections 2026');
}
function exportXLSX() {
  const wb = XLSX.utils.book_new(), L = aExporter();
  const B = bilanFO().filter(x => L.includes(x.s));
  const fo = B.map(({ s, c, fo }) => ({ Scrutin: s.court, 'Rang FO': fo.rang, 'Listes': c.R.filter(x => x.v != null).length, 'Voix FO': fo.v, '% FO': fo.pct == null ? null : +fo.pct.toFixed(2), 'Sièges FO': fo.total, 'Sièges à pourvoir': c.S, '% 2022': fo.l.p22, 'Sièges 2022': fo.l.s22, 'Évolution (pt)': fo.l.p22 != null && fo.pct != null ? +(fo.pct - fo.l.p22).toFixed(2) : null, 'Élus titulaires FO': s.fo ? elus(s).filter(k => k.statut === 'titulaire').map(k => k.nom + (k.snetaa ? ' (SNETAA)' : '')).join(', ') : '' }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(fo), 'Bilan FO');
  const { cols, lignes } = recapSieges();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lignes.filter(r => L.includes(r.s)).map(r => { const o = { Instance: r.s.court, 'Sièges à pourvoir': r.s.sieges }; cols.forEach(([id, n]) => o[n] = r.v[id]); return o; })), 'Sièges');
  const det = []; L.forEach(s => { const c = calc(s); c.R.slice().sort((a, b) => (b.v || 0) - (a.v || 0)).forEach(x => det.push({ Rubrique: s.groupe, Scrutin: s.court, Inscrits: c.inscrits, Votants: c.votants, 'Participation %': c.part == null ? null : +c.part.toFixed(2), 'Blancs et nuls': c.blancs, Exprimés: c.E, 'Sièges à pourvoir': s.sansSieges ? null : s.sieges, Quotient: c.Q == null ? null : +c.Q.toFixed(2), Liste: x.l.nom, Voix: x.v, 'Voix estimées': x.est ? 'oui' : '', '%': x.pct == null ? null : +x.pct.toFixed(2), 'Sièges au quotient': x.calc == null ? null : x.q, 'Sièges au reste': x.calc == null ? null : x.r, 'Sièges': x.total, 'Sièges officiels saisis': x.off, Rang: x.rang, '% 2022': x.l.p22, 'Sièges 2022': x.l.s22, Vérifié: s.verifie ? 'oui' : '', Remarque: s.note })); });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(det), 'Détail');
  const can = []; ST.scrutins.filter(s => s.fo).forEach(s => elus(s).forEach(k => can.push({ Scrutin: s.court, Rang: k.rang, Candidat: k.nom, Affectation: k.info, SNETAA: k.snetaa ? 'oui' : '', Statut: k.statut })));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(can), 'Listes FO');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  livrer(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Resultats_elections_2026_Orleans-Tours_${stamp()}.xlsx`, 'Résultats élections 2026');
}
async function partagerFO() {
  const B = bilanFO(); const tot = B.reduce((a, x) => a + (x.fo.total || 0), 0);
  let t = `Élections pro 2026, académie d'Orléans-Tours : bilan FNEC FP-FO (${now()})\nTotal : ${tot} siège(s) de titulaire\n`;
  B.forEach(({ s, c, fo }) => { const el = s.fo ? elus(s).filter(k => k.statut === 'titulaire') : []; t += `\n⭐ ${s.court} : ${fo.rang ? fo.rang + 'e' : ''} · ${fmt(fo.v)} voix · ${pc(fo.pct)}${fo.total != null ? ' · ' + fo.total + '/' + c.S + ' siège(s)' : ''}${el.length ? '\n   Élus : ' + el.map(k => k.nom + (k.snetaa ? ' (SNETAA)' : '')).join(', ') : ''}`; });
  if (navigator.share) { try { await navigator.share({ text: t }); } catch (e) { } } else { await navigator.clipboard.writeText(t); toast('Copié'); }
}
function exportJSON() { livrer(new Blob([JSON.stringify(ST, null, 1)], { type: 'application/json' }), `Resultats_2026_sauvegarde_${stamp()}.json`, 'Sauvegarde résultats'); }
function importJSON(inp) { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!d.scrutins) throw 0; if (!confirm('Remplacer la saisie actuelle par cette sauvegarde ?')) return; ST = d; saveNow(); toast('Sauvegarde restaurée'); go('home'); } catch (e) { alert('Fichier non reconnu.'); } }; r.readAsText(f); }

function menu() {
  sheet(`<h3>Menu</h3>
  <button class="btn sec big" onclick="closeSheet();ajouterScrutin()">➕ Ajouter un scrutin</button>
  <button class="btn sec big" onclick="closeSheet();go('export')">💾 Sauvegarde / restauration</button>
  <button class="btn sec big" onclick="aide()">❓ Règles de calcul des sièges</button>
  <button class="btn r big" onclick="toutEffacer()">🗑 Tout effacer et repartir de zéro</button>
  <button class="btn big" onclick="closeSheet()">Fermer</button>`);
}
function aide() {
  sheet(`<h3>Comment les sièges sont calculés</h3><div class="small">
  <p><b>Quotient électoral</b> = suffrages exprimés (hors blancs et nuls) ÷ nombre de sièges de titulaires. Chaque liste obtient autant de sièges qu'elle contient de fois le quotient : ce sont les sièges <b>au quotient</b>.</p>
  <p><b>Sièges restants</b> : attribués un par un à la <b>plus forte moyenne</b> (voix ÷ (sièges déjà obtenus + 1)) : ce sont les sièges <b>au reste</b>.</p>
  <p><b>Égalité de moyenne</b> : le siège va à la liste qui a le plus de voix ; à égalité de voix, pour un CSA, à celle qui a présenté le plus de candidats ; sinon tirage au sort (signalé par l'application).</p>
  <p><b>Désignation</b> : les titulaires sont pris dans l'ordre de la liste, puis les suppléants dans l'ordre de la liste. Les CSA spéciaux départementaux et les CCP sont pourvus par les organisations, sans liste nominative.</p>
  <p>Source : circulaire du 17 avril 2026, BO n° 20 du 14 mai 2026 (annexe 12). En cas d'écart, saisis les sièges officiels : ils priment et l'écart est signalé.</p></div>
  <button class="btn big" onclick="closeSheet()">Fermer</button>`);
}
function toutEffacer() { if (!confirm('Effacer TOUS les résultats saisis ?')) return; if (!confirm('Vraiment ? Pense à enregistrer une sauvegarde avant.')) return; ST = { v: 1, scrutins: scrutinsDepart(), cree: now() }; majDonnees(); saveNow(); closeSheet(); go('home'); }

let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
window.addEventListener('appinstalled', () => { toast('✔ Application installée'); render(); });
async function installer() {
  if (deferredInstall) { deferredInstall.prompt(); const r = await deferredInstall.userChoice; deferredInstall = null; if (r.outcome === 'accepted') toast('✔ Installation en cours'); return; }
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  sheet(`<h3>Installer sur l'écran d'accueil</h3><div class="small">${ios
    ? '<p>Sur iPhone, dans <b>Safari</b> :</p><p>1. Touche le bouton <b>Partager</b> (carré avec une flèche vers le haut), en bas de l\'écran.</p><p>2. Choisis <b>« Sur l\'écran d\'accueil »</b>, puis <b>Ajouter</b>.</p>'
    : '<p>Sur Android, dans <b>Chrome</b> :</p><p>1. Touche les <b>⋮</b> en haut à droite.</p><p>2. Choisis <b>« Installer l\'application »</b> ou <b>« Ajouter à l\'écran d\'accueil »</b>.</p><p>Si tu es dans l\'application Claude ou un autre navigateur intégré, ouvre d\'abord le lien dans Chrome (⋮ → « Ouvrir dans Chrome »).</p>'}
    <p>L\'icône « Résultats 2026 » apparaît ensuite sur ton écran d\'accueil.</p></div><button class="btn big" onclick="closeSheet()">Compris</button>`);
}
load(); majDonnees(); history.replaceState(route, ''); render();
window.addEventListener('pagehide', () => { try { saveNow(); } catch (e) { } });
document.addEventListener('visibilitychange', () => { if (document.hidden) try { saveNow(); } catch (e) { } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
