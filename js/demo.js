/* =========================================================
   Profil « Découverte » (membres extérieurs)
   - côté administrateur : l'invitation d'un compte au rôle « decouverte »
     ne contient AUCUNE donnée réelle, seulement un jeu fictif (Demo.jeu) ;
   - côté invité : tous les droits de l'administrateur principal, mais rien
     n'est enregistré (l'état initial est figé, cf. _saveNow) et aucun envoi
     vers Dropbox n'est possible.
   ========================================================= */
'use strict';
const Demo = {
  PRENOMS_F: ['Camille', 'Léa', 'Manon', 'Chloé', 'Sarah', 'Julie', 'Laura', 'Émilie', 'Claire', 'Nadia', 'Sophie', 'Inès', 'Aurélie', 'Mélanie', 'Karima', 'Hélène'],
  PRENOMS_M: ['Thomas', 'Nicolas', 'Julien', 'Mehdi', 'Antoine', 'Maxime', 'Romain', 'Kevin', 'Olivier', 'Sébastien', 'Yanis', 'Laurent', 'Pierre', 'Hugo', 'David', 'Franck'],
  NOMS: ['MARTINEAU', 'LEFEVRE', 'GARNIER', 'ROUSSEL', 'BENOIT', 'CHEVALIER', 'FAURE', 'MASSON', 'BRUNET', 'GAUTIER', 'PERRIN', 'MOREL', 'GIRAUD', 'LEMAIRE', 'CARON', 'RENAUD', 'FLEURY', 'AUBERT', 'BARBIER', 'COLIN', 'VIDAL', 'MEUNIER', 'PICARD', 'ROGER', 'LECLERC', 'HAMEL', 'BRETON', 'GUERIN', 'BOYER', 'ROCHE'],
  /* générateur pseudo-aléatoire reproductible : le même jeu à chaque invitation */
  _alea(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },
  actif() { return !!(typeof D !== 'undefined' && D && D.meta && D.meta.demo); },

  jeu(u) {
    const r = Demo._alea(20261128), pick = a => a[Math.floor(r() * a.length)];
    const lycees = (D.etablissements || []).filter(e => !e.manuel && /lyc|LP|EREA/i.test((e.type || '') + ' ' + (e.nom || '')) && e.uai).slice(0, 400);
    const etabs = lycees.length ? lycees : (D.etablissements || []).filter(e => e.uai).slice(0, 50);
    const disc = (D.disciplines || []).filter(d => /^P/.test(d[0])).map(d => d[0]);
    const ilYa1an = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
    const perAct = P.periode('scolaire'), perPrec = P.periode('scolaire', ilYa1an);
    const ps = [];
    for (let i = 0; i < 60; i++) {
      const f = r() < .45, prenom = pick(f ? Demo.PRENOMS_F : Demo.PRENOMS_M), nom = pick(Demo.NOMS), e = pick(etabs) || {};
      const cat = i < 42 ? 'adherent' : (i < 54 ? 'sympathisant' : 'contact');
      const st = r() < .8 ? 'PLP' : pick(['CONTR', 'AESH', 'CPE', 'PLP_STAG', 'RETR']);
      const etat = r();
      const cot = cat !== 'adherent' ? [] : etat < .65 ? [{ id: uid(), periode: perAct }, { id: uid(), periode: perPrec }] : etat < .85 ? [{ id: uid(), periode: perPrec }] : [];
      const tel = '06 39 98 ' + String(10 + i).padStart(2, '0') + ' ' + String(Math.floor(r() * 90) + 10); // plage réservée à la fiction (ARCEP)
      ps.push(P.fix({
        id: 'demo' + String(i).padStart(3, '0'), created: nowISO(), demo: true, categorie: cat, civilite: f ? 'Mme' : 'M.', prenom, nom,
        email: norm(prenom).replace(/ /g, '') + '.' + norm(nom).replace(/ /g, '') + '@exemple.fr', telPortable: tel.replace(/ /g, ''),
        dateNaissance: (1965 + Math.floor(r() * 35)) + '-' + String(1 + Math.floor(r() * 12)).padStart(2, '0') + '-' + String(1 + Math.floor(r() * 28)).padStart(2, '0'),
        statut: st, discipline: STATUT(st)[2] && disc.length ? pick(disc) : '', academie: D.meta.syndicat.academie, calendrier: 'scolaire',
        affectations: e.uai ? [{ uai: e.uai, nom: e.nom || '', ville: e.ville || '', principal: true }] : [],
        cotisations: cot, numAdherent: cat === 'adherent' ? String(900000 + i) : '', notes: 'Fiche fictive (démonstration)'
      }));
    }
    // quelques mandats fictifs pour voir S1 / S2 / trésorerie
    const deps = Array.from(new Set(ps.map(p => P.dep(p)).filter(Boolean)));
    ps.slice(0, 6).forEach((p, i) => { p.mandats.push({ id: uid(), type: 'S1', uai: (p.affectations[0] || {}).uai || '', debut: '2025-09-01', fin: '', par: '', precision: '' }); });
    deps.slice(0, 3).forEach((d, i) => { const p = ps[6 + i]; p.mandats.push({ id: uid(), type: 'S2', dep: d, debut: '2025-09-01', fin: '', par: '', precision: '' }); });
    ps[10].mandats.push({ id: uid(), type: 'TRES', debut: '2025-09-01', fin: '', par: '', precision: '' });
    const usr = JSON.parse(JSON.stringify(u)); delete usr.pin; delete usr.salt; delete usr.invitation;
    return {
      demo: true, personnes: ps, users: [usr], roles: D.roles, modeles: D.modeles,
      publications: (D.publications || []).filter(x => x.url && !x.fichier), disciplines: D.disciplines, bareme: D.bareme || [], etablissements: [],
      reunions: [], frais: [], fraisFiches: [], treso: null, sections: [], national: null, dpe: null, contacts: null, validations: [],
      meta: { syndicat: D.meta.syndicat, elections: D.meta.elections, frais: D.meta.frais, exerciceDebutMois: D.meta.exerciceDebutMois, lockMinutes: D.meta.lockMinutes || 15, mailNational: D.meta.mailNational, mailsAcademies: D.meta.mailsAcademies, equipeLien: '', equipeDepot: '' }
    };
  },

  /* côté invité */
  activer(user) { D.meta.demo = true; D.meta.demoFige = false; user.role = 'admin'; user.permsMoins = []; },
  bandeau() {
    const old = document.getElementById('demoBand'); if (old) old.remove();
    if (!Demo.actif()) return;
    document.body.insertAdjacentHTML('beforeend', `<div id="demoBand" style="position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#601080;color:#fff;font-size:.8rem;text-align:center;padding:.35rem .6rem;box-shadow:0 -2px 6px rgba(0,0,0,.2)"><b>Mode découverte</b> : données fictives, rien n'est enregistré ni envoyé. Recharger la page remet tout à zéro.</div>`);
  }
};
/* en mode découverte, aucun envoi vers Dropbox (sauvegardes, équipe, retours) */
(function () {
  if (!window.fetch) return;
  const f = window.fetch.bind(window);
  window.fetch = (u, o) => (Demo.actif() && /dropbox/i.test(String(u && u.url || u))) ? Promise.reject(new Error('Mode découverte : aucun envoi n\'est fait')) : f(u, o);
})();
