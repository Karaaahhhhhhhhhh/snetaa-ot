/* =====================================================================
   Intégration dans l'application SNETAA-FO Orléans-Tours
   (ajoutée à la fin de js/carnet.js par construire.py, dans la même portée)
   - données : D.seances (séances, notes, votes, suites) et D.carnet
     (interlocuteurs, organisations, réglages), incluses dans les
     sauvegardes chiffrées de l'application, jamais envoyées à l'équipe ;
   - interlocuteurs repris d'office de l'application à chaque ouverture :
     Contacts utiles (annuaire, FO), membres extérieurs, militants à mandat.
   ===================================================================== */
function CsHoteApp() {
  return {
    mode: 'integre',
    charger() {
      if (!Array.isArray(D.seances)) D.seances = [];
      if (!D.carnet || typeof D.carnet !== 'object') D.carnet = {};
      const c = D.carnet;
      if (!Array.isArray(c.interlocuteurs)) c.interlocuteurs = [];
      if (!Array.isArray(c.orgs) || !c.orgs.length) c.orgs = ORGS_DEFAUT.slice();
      if (!c.prefs || typeof c.prefs !== 'object') c.prefs = {};
      return { v: 1, seances: D.seances, interlocuteurs: c.interlocuteurs, orgs: c.orgs, prefs: c.prefs };
    },
    enregistrer(S) {
      const s = S.seances.find(x => x.id === CsSeance.cur); if (s) s.maj = new Date().toISOString();
      D.seances = S.seances; D.carnet = { interlocuteurs: S.interlocuteurs, orgs: S.orgs, prefs: S.prefs };
      save(); return true;
    }
  };
}
const CS_SYNC = [['annuaire', 'Annuaire institutionnel (rectorat, DSDEN, inspection, chefs d\'établissement)'], ['fo', 'UD, UL FO et syndicats de la FNEC FP-FO'], ['externes', 'Membres extérieurs (SNETAA national…)'], ['militants', 'Militants ayant un mandat (S1, S2, S3, bureau, conseil…)'], ['adherents', 'Tous les autres adhérents']];
const CS_SYNC_DEF = ['annuaire', 'fo', 'externes', 'militants'];
const CS_SYNC_COURT = { annuaire: 'annuaire institutionnel', fo: 'FO (UD, UL, FNEC FP-FO)', externes: 'membres extérieurs', militants: 'militants à mandat', adherents: 'autres adhérents' };
/* ajoute ou met à jour (sauf fiche modifiée dans le carnet) */
CsImp.fusion = function (L, cats) {
  let n = 0, u = 0;
  cats.forEach(k => (L[k] || []).forEach(c => {
    const ex = c.srcId && S.interlocuteurs.find(x => x.src === c.src && x.srcId === c.srcId);
    if (ex) { if (!ex.modifLocale && ['prenom', 'nom', 'fonction', 'org', 'email', 'tel'].some(f => (ex[f] || '') !== (c[f] || ''))) { Object.assign(ex, c); u++; } }
    else { S.interlocuteurs.push(Object.assign({ id: uid() }, c)); n++; }
  }));
  return { n, u };
};
CsImp.sync = function () {
  if (!INTEGRE) return { n: 0, u: 0 };
  const r = CsImp.fusion(CsImp.extraire(D), Array.isArray(S.prefs.sync) ? S.prefs.sync : CS_SYNC_DEF);
  if (r.n || r.u) { S.prefs.lastImport = new Date().toISOString(); csSave(); }
  return r;
};
const csOuvrirAutonome = CsImp.ouvrir;
CsImp.ouvrir = function () {
  if (!INTEGRE) return csOuvrirAutonome();
  const sel = Array.isArray(S.prefs.sync) ? S.prefs.sync : CS_SYNC_DEF;
  modal('Interlocuteurs repris de l\'application', `<p class="small">À chaque ouverture du carnet, ces fiches de l'application sont reprises et mises à jour (sauf celles que tu as modifiées dans le carnet). Seuls les noms, fonctions et coordonnées professionnelles sont repris.</p>
    ${CS_SYNC.map(([k, l]) => `<label class="chk"><input type="checkbox" id="cs_sy_${k}" ${sel.includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}
    <hr style="border:0;border-top:1px solid var(--l)">
    <p class="small"><b>Autres sources</b> : un tableau CSV (<code>prenom;nom;fonction;organisation;groupe;email;telephone</code>) ou une sauvegarde de la version autonome du carnet (onglet Sauvegarde).</p>
    <p><button class="btn sec sm" onclick="$('#f_csv2').click()">📄 Importer un CSV</button><input type="file" id="f_csv2" accept=".csv,.txt,text/csv" hidden onchange="CsImp.csv(this.files[0]);this.value=''"></p>`,
    [{ l: 'Annuler' }, { l: 'Enregistrer et mettre à jour', f: m => {
      S.prefs.sync = CS_SYNC.map(([k]) => k).filter(k => m.querySelector('#cs_sy_' + k).checked);
      const r = CsImp.sync(); csSave(); toast(`${r.n} interlocuteur(s) ajouté(s), ${r.u} mis à jour`); CsApp.rendre();
    } }]);
};
const csPageI = CsI.page;
CsI.page = function () {
  if (!INTEGRE) return csPageI();
  const sel = (Array.isArray(S.prefs.sync) ? S.prefs.sync : CS_SYNC_DEF).map(k => CS_SYNC_COURT[k] || k);
  return `<div class="alert ok small">Repris automatiquement de l'application : ${sel.length ? esc(sel.join(', ')) : 'rien'}. <a href="javascript:void 0" onclick="CsImp.ouvrir()">Régler</a></div>` + csPageI();
};
const csPageSauv = CsSauv.page, csAlerte = CsSauv.alerte;
CsSauv.alerte = () => INTEGRE ? '' : csAlerte();
CsSauv.page = function () {
  if (!INTEGRE) return csPageSauv();
  return `<div class="card"><h2>Où sont mes notes ?</h2><p class="small">Les séances, notes, votes, suites et interlocuteurs du carnet sont enregistrés avec les autres données de l'application, sur cet appareil, et compris dans ses <b>sauvegardes chiffrées</b>. Ils ne sont jamais envoyés aux membres de l'équipe.</p>
    ${can('adm.sauvegarde') ? `<button class="btn" onclick="App.go('sauvegarde')">💾 Ouvrir la page Sauvegarde</button>` : ''}</div>
    <div class="card"><h2>Version autonome du carnet</h2><p class="small">Le carnet existe aussi en fichier seul, utilisable hors de l'application. Pour passer de l'un à l'autre :</p>
    <p><a class="btn o" href="${CS_URL_AUTONOME}" target="_blank" rel="noopener">📲 Ouvrir et installer la version autonome</a></p>
    <div class="row"><button class="btn sec" onclick="$('#f_rest').click()">⇪ Reprendre une sauvegarde du carnet autonome</button><input type="file" id="f_rest" accept=".json" hidden onchange="CsSauv.importer(this.files[0]);this.value=''"><button class="btn ghost" onclick="CsSauv.exporter()">⇩ Exporter pour le carnet autonome</button></div></div>`;
};
const csRendre = CsApp.rendre;
CsApp.rendre = function () { csRendre(); const c = document.querySelector('.cs-in'); if (c) c.classList.toggle('en-seance', CsApp.vue === 'seance'); };
if (INTEGRE) {
  App.routes['carnet'] = function () {
    if (typeof can === 'function' && !can('reu.voir')) { $('#main').innerHTML = '<div class="alert r">Accès non autorisé.</div>'; return; }
    S = CsHote.charger(); initS(); CsImp.sync();
    $('#main').innerHTML = `<div class="cs cs-in"><div class="cs-bar"><button class="back btn sm" id="cs-back" style="display:none" onclick="CsApp.retour()">‹ Séances</button><div style="flex:1;min-width:0"><h1 id="cs-titre">Carnet de séance</h1><div class="small mut" id="cs-sous"></div></div></div><nav class="tabs" id="cs-tabs"></nav><main id="cs-main"></main></div>`;
    CsApp.rendre();
  };
}
/* ---------- Installation de la version autonome (icône sur l'écran d'accueil / le bureau) ---------- */
const CS_URL_AUTONOME = 'https://karaaahhhhhhhhhh.github.io/snetaa-ot/carnet/';
const CsInst = {
  evt: null,
  installee() { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } },
  ios() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  enLigne() { return /^https?:/.test(location.protocol) && /\/carnet\//.test(location.pathname); },
  async installer() {
    if (CsInst.evt) { CsInst.evt.prompt(); const r = await CsInst.evt.userChoice.catch(() => null); CsInst.evt = null; CsInst.maj(); if (r && r.outcome === 'accepted') toast('Carnet installé : son icône est sur ton écran d\'accueil.'); return; }
    modal('Installer le carnet', CsInst.aide(), [{ l: 'Fermer' }]);
  },
  aide() {
    if (!CsInst.enLigne()) return `<p>Pour avoir l'icône du carnet sur ton téléphone ou ton ordinateur, ouvre sa version en ligne puis installe-la :</p><p><a href="${CS_URL_AUTONOME}" target="_blank" rel="noopener"><b>${CS_URL_AUTONOME}</b></a></p><p class="small mut">Ensuite tout fonctionne sans réseau, et tes notes restent sur l'appareil. Elles ne passent pas d'elles-mêmes d'une version à l'autre : utilise la sauvegarde chiffrée.</p>`;
    if (CsInst.ios()) return `<ol><li>Ouvre cette page dans <b>Safari</b>.</li><li>Touche le bouton <b>Partager</b> (carré avec une flèche vers le haut).</li><li>Choisis <b>Sur l'écran d'accueil</b>, puis <b>Ajouter</b>.</li></ol>`;
    return `<ol><li><b>Android (Chrome)</b> : menu <b>⋮</b> → <b>Installer l'application</b> (ou « Ajouter à l'écran d'accueil »).</li><li><b>Ordinateur (Chrome, Edge)</b> : icône <b>⊕</b> ou écran avec flèche à droite de la barre d'adresse → <b>Installer</b>.</li></ol><p class="small mut">Le carnet s'ouvre alors dans sa propre fenêtre, avec son icône, même sans réseau.</p>`;
  },
  maj() { const b = $('#cs-inst'); if (b) b.style.display = !INTEGRE && !CsInst.installee() ? '' : 'none'; }
};
if (!INTEGRE) {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); CsInst.evt = e; CsInst.maj(); });
  window.addEventListener('appinstalled', () => { CsInst.evt = null; CsInst.maj(); });
  const csPageSauvAuto = CsSauv.page;
  CsSauv.page = function () {
    if (INTEGRE) return csPageSauvAuto();
    return (CsInst.installee() ? '' : `<div class="card"><h2>📲 Installer le carnet</h2><p class="small">Ajoute l'icône du carnet sur ton téléphone ou ton ordinateur : il s'ouvrira comme une application, même sans réseau.</p><button class="btn o" onclick="CsInst.installer()">Installer</button></div>`) + csPageSauvAuto();
  };
  if ('serviceWorker' in navigator && CsInst.enLigne()) navigator.serviceWorker.register('sw.js').catch(() => { });
  setTimeout(CsInst.maj, 0);
}
