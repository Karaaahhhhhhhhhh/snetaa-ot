/* =========================================================
   Fusion de sauvegardes : au lieu de REMPLACER les données de l'appareil par une sauvegarde
   (ce qui effaçait les envois notés sur l'autre appareil), on additionne les deux :
   contacts de campagne, votes, messages, interventions, cotisations, envois préparés,
   journal… rien n'est perdu. Pour une même fiche, les champs simples viennent de la
   version modifiée le plus récemment ; les listes sont réunies.
   + Rattrapage des contacts à partir des envois (SMS préparés, mails mémorisés, fichiers
   de mails ou de SMS envoyés).
   ========================================================= */
'use strict';
const Fusion = {
  clone(o) { return JSON.parse(JSON.stringify(o)); },
  parId(a, b, choix) {
    const m = new Map(); (a || []).forEach(x => { if (x && x.id != null) m.set(x.id, x); });
    (b || []).forEach(y => { if (!y || y.id == null) return; const x = m.get(y.id); m.set(y.id, x ? (choix ? choix(x, y) : x) : y); });
    return [...m.values()];
  },
  minCles(a, b) { const r = Object.assign({}, b || {}, a || {}); Object.keys(b || {}).forEach(k => { if (a && a[k] && b[k] && b[k] < a[k]) r[k] = b[k]; }); return r; },
  intervention(a, b) {
    const [n, o] = (Interv && Interv.derniere ? (Interv.derniere(b) > Interv.derniere(a)) : false) ? [b, a] : [a, b];
    const r = Fusion.clone(n); r.etapes = Fusion.parId(n.etapes, o.etapes).sort((x, y) => (x.date || '') < (y.date || '') ? -1 : 1); return r;
  },
  personne(a, b) {
    const [n, o] = (b.maj || '') > (a.maj || '') ? [b, a] : [a, b];
    const r = Fusion.clone(n), ov = o.vote || {}; r.vote = r.vote || {};
    r.vote.contacts = Fusion.parId(r.vote.contacts, ov.contacts).sort((x, y) => (x.date || '') < (y.date || '') ? -1 : 1);
    r.vote.scrutins = Fusion.minCles(r.vote.scrutins, ov.scrutins); r.vote.heures = Fusion.minCles(r.vote.heures, ov.heures);
    if ((ov.intMaj || '') > (r.vote.intMaj || '') || (!r.vote.intention && ov.intention)) { r.vote.intention = ov.intention; r.vote.intMaj = ov.intMaj; }
    ['elec', 'electeur', 'prive', 'sourceVote', 'dateVote'].forEach(k => { if (r.vote[k] == null || r.vote[k] === '') { if (ov[k] != null) r.vote[k] = ov[k]; } });
    ['messages', 'cotisations', 'affectations'].forEach(k => { if (Array.isArray(r[k]) || Array.isArray(o[k])) r[k] = Fusion.parId(r[k], o[k]); });
    r.interventions = Fusion.parId(r.interventions, o.interventions, Fusion.intervention);
    r.nomsAutres = Array.from(new Set([...(r.nomsAutres || []), ...(o.nomsAutres || [])])); if (!r.nomsAutres.length) delete r.nomsAutres;
    if (r.suiviAdhesion && o.suiviAdhesion) r.suiviAdhesion.relances = Fusion.parId((r.suiviAdhesion.relances || []).map(x => Object.assign({ id: x.date + (x.canal || '') }, x)), (o.suiviAdhesion.relances || []).map(x => Object.assign({ id: x.date + (x.canal || '') }, x)));
    if (typeof Scrutins !== 'undefined' && Object.keys(r.vote.scrutins || {}).length) Scrutins.sync(r);
    if (typeof Interv !== 'undefined') Interv.nettoyer(r);
    return r;
  },
  lotSMS(a, b) {
    const r = Fusion.clone(a), m = new Map(r.items.map(i => [i.pid, i]));
    (b.items || []).forEach(i => { const x = m.get(i.pid); if (!x) { r.items.push(Fusion.clone(i)); return; } if (i.envoye && (!x.envoye || i.envoye < x.envoye)) x.envoye = i.envoye; });
    return r;
  },
  /* fusion complète : loc = données de l'appareil, dist = sauvegarde ; renvoie un nouvel objet et un bilan */
  fusionner(loc, dist) {
    const R = Fusion.clone(loc), bilan = { fiches: 0, nouvellesFiches: 0, contacts: 0, votes: 0 };
    const supp = Object.assign({}, (dist.meta || {}).supprimes || {}, (loc.meta || {}).supprimes || {});
    const nbC = l => l.reduce((n, p) => n + ((p.vote || {}).contacts || []).length, 0), nbV = l => l.reduce((n, p) => n + Object.keys((p.vote || {}).scrutins || {}).length, 0);
    const c0 = nbC(R.personnes), v0 = nbV(R.personnes), ids0 = new Set(R.personnes.map(p => p.id));
    const retires = new Set([...((loc.meta || {}).contactsRetires || []), ...((dist.meta || {}).contactsRetires || [])]);
    R.personnes = Fusion.parId(R.personnes, dist.personnes, Fusion.personne).filter(p => !(supp[p.id] && (p.maj || '') <= supp[p.id]));
    if (retires.size) R.personnes.forEach(p => { if (p.vote && p.vote.contacts) p.vote.contacts = p.vote.contacts.filter(c => !retires.has(c.id)); });
    bilan.nouvellesFiches = R.personnes.filter(p => !ids0.has(p.id)).length; bilan.contacts = nbC(R.personnes) - c0; bilan.votes = nbV(R.personnes) - v0;
    // comptes : l'invitation la plus récente (envoyée depuis l'un ou l'autre appareil) et toutes les anciennes clés sont gardées
    R.users = Fusion.parId(R.users, dist.users, (a, b) => { const r = Fusion.clone(a);
      if (b.invitation && (!r.invitation || (b.invitation.cree || '') > (r.invitation.cree || ''))) r.invitation = Fusion.clone(b.invitation);
      r.anciensSecrets = Array.from(new Set([...(a.anciensSecrets || []), ...(b.anciensSecrets || []), ...[a.invitation, b.invitation].filter(i => i && i.secret && i.secret !== (r.invitation || {}).secret).map(i => i.secret)])).slice(-8);
      if (!r.anciensSecrets.length) delete r.anciensSecrets; return r; });
    R.envoisPrep = Fusion.parId(R.envoisPrep, dist.envoisPrep, Fusion.lotSMS);
    R.envoisANoter = Fusion.parId(R.envoisANoter, dist.envoisANoter, (a, b) => (b.note && !a.note) ? b : a).sort((x, y) => (x.date || '') < (y.date || '') ? 1 : -1);
    R.journal = Fusion.parId(R.journal, dist.journal).sort((x, y) => (x.d || '') < (y.d || '') ? 1 : -1).slice(0, 20000);
    // toutes les autres collections : on ajoute ce qui manque (une version par identifiant)
    Object.keys(dist).forEach(k => {
      if (['personnes', 'envoisPrep', 'envoisANoter', 'journal', 'meta'].includes(k)) return;
      const a = R[k], b = dist[k];
      if (a == null) { R[k] = Fusion.clone(b); return; }
      if (Array.isArray(a) && Array.isArray(b)) { if (b.every(x => x && typeof x === 'object' && x.id != null)) R[k] = Fusion.parId(a, b, (x, y) => ((y.maj || y.modif || '') > (x.maj || x.modif || '')) ? y : x); return; }
      if (a && typeof a === 'object' && b && typeof b === 'object' && !Array.isArray(a)) Object.keys(b).forEach(k2 => { if (a[k2] == null) a[k2] = Fusion.clone(b[k2]); else if (Array.isArray(a[k2]) && Array.isArray(b[k2]) && b[k2].every(x => x && typeof x === 'object' && x.id != null)) a[k2] = Fusion.parId(a[k2], b[k2]); });
    });
    const M = R.meta = R.meta || {}, DM = dist.meta || {};
    M.majFaites = Object.assign({}, DM.majFaites || {}, M.majFaites || {}); M.intervFusionnees = Object.assign({}, DM.intervFusionnees || {}, M.intervFusionnees || {}); M.supprimes = supp; M.contactsRetires = [...retires];
    M.backups = Fusion.parId((M.backups || []).map(x => Object.assign({ id: (x.date || '') + (x.dest || '') }, x)), (DM.backups || []).map(x => Object.assign({ id: (x.date || '') + (x.dest || '') }, x))).sort((x, y) => (x.date || '') < (y.date || '') ? 1 : -1).slice(0, 50);
    Object.keys(DM).forEach(k => { if (M[k] == null) M[k] = Fusion.clone(DM[k]); });
    if ((DM.lastBackup || '') > (M.lastBackup || '')) M.lastBackup = DM.lastBackup;
    bilan.fiches = R.personnes.length;
    return { R, bilan };
  },
  async appliquer(o, source) {
    if (!o || !o.meta || !Array.isArray(o.personnes)) return UI.toast('Ce fichier n\'est pas une sauvegarde de l\'application', 'r');
    const { R, bilan } = Fusion.fusionner(D, o);
    D = R; migrate(); await _saveNow();
    log('Sauvegarde fusionnée', `${source || ''} : +${bilan.contacts} contacts, +${bilan.votes} votes, +${bilan.nouvellesFiches} fiches`);
    await UI.modal('Sauvegarde fusionnée', `<p>Les données de cet appareil et celles de la sauvegarde${o.meta.lastBackup ? ' du ' + fmtDT(o.meta.lastBackup) : ''} ont été <b>réunies</b> : rien n'a été effacé.</p>
      <ul><li><b>${bilan.contacts}</b> contact(s) de campagne récupéré(s)</li><li><b>${bilan.votes}</b> vote(s) de scrutin récupéré(s)</li><li><b>${bilan.nouvellesFiches}</b> fiche(s) ajoutée(s)</li></ul>
      <p class="small mut">Pense à faire une nouvelle sauvegarde Dropbox depuis cet appareil : l'autre appareil pourra alors la fusionner à son tour.</p>`, [{ label: 'OK' }]);
    App.route(); return true;
  },

  /* ---------- rattrapage des contacts ---------- */
  ajouterContact(p, date, canal, texte) {
    p.vote = p.vote || {}; p.vote.contacts = p.vote.contacts || [];
    if (p.vote.contacts.some(c => c.date === date && c.canal === canal)) return false;
    p.vote.contacts.push({ id: uid(), date, canal, resultat: texte, par: ME.id }); P.touch(p); return true;
  },
  /* contacts déduits des envois déjà enregistrés dans l'application (SMS préparés cochés, mails mémorisés) */
  depuisEnvois() {
    let n = 0;
    (D.envoisPrep || []).forEach(l => { if (l.cat !== 'elections') return; l.items.forEach(i => { const p = P.get(i.pid); if (p && i.envoye && Fusion.ajouterContact(p, i.envoye.slice(0, 10), 'sms', 'SMS type envoyé : ' + l.nom + ' (rattrapage)')) n++; }); });
    (D.envoisANoter || []).forEach(e => { const mo = D.modeles.find(m => m.id === e.modele); if (!e.note || !mo || mo.cat !== 'elections') return; e.ids.forEach(id => { const p = P.get(id); if (p && Fusion.ajouterContact(p, e.note.slice(0, 10), e.canal, (e.canal === 'sms' ? 'SMS' : 'Mail') + ' type envoyé : ' + e.nom + ' (rattrapage)')) n++; }); });
    return n;
  },
  /* retire les contacts ajoutés par un import de fichier (mails ou SMS envoyés) ; canal : 'sms', 'mail' ou '' (les deux) */
  annulerFichier(canal) {
    let n = 0, pers = 0;
    const ret = D.meta.contactsRetires = D.meta.contactsRetires || []; // pour qu'une fusion avec un autre appareil ne les fasse pas revenir
    D.personnes.forEach(p => { const l = (p.vote && p.vote.contacts) || []; const k = l.filter(c => { const out = /\(rattrapage depuis /.test(c.resultat || '') && (!canal || c.canal === canal); if (out) ret.push(c.id); return !out; }); if (k.length !== l.length) { n += l.length - k.length; pers++; p.vote.contacts = k; p.maj = nowISO(); } });
    if (n) { save(); log('Rattrapage annulé', n + ' contacts retirés (' + (canal || 'mails et SMS') + ', ' + pers + ' fiches)'); }
    return { n, pers };
  },
  async annulerUI() {
    const c = await UI.modal('Annuler un rattrapage par fichier', `<p>Retire les contacts ajoutés par « ✉ Importer des mails ou SMS envoyés ». Les contacts notés à la main, par les envois de l'application ou par les militants ne sont pas touchés.</p>`,
      [{ label: 'Fermer', value: null }, { label: 'Retirer ceux des mails', value: 'mail' }, { label: 'Retirer ceux des SMS', value: 'sms' }]);
    if (!c) return; const r = Fusion.annulerFichier(c); UI.toast(r.n + ' contact(s) retiré(s) sur ' + r.pers + ' fiche(s)', 'g'); App.route();
  },
  /* message syndical envoyé pendant la campagne ? (texte des modèles de l'application) */
  syndical(t) { return /SNETAA|FNEC|élections? pro|electionspro2026|espace électeur|Force Ouvri|\bFO\b|guide pour voter|guide pas à pas/i.test(t || '') || (lienGuideVote() && String(t || '').includes(lienGuideVote())); },
  /* fichier de mails envoyés (CSV, .eml, texte collé) ou de SMS envoyés (sauvegarde XML « SMS Backup & Restore », CSV) */
  async depuisFichier() {
    const fs = await pickFile('.csv,.txt,.xml,.eml,.mbox,.json', true); if (!fs || !fs.length) return;
    const opt = await UI.modal('Quels envois prendre en compte ?', `<p class="small mut">Ton téléphone et ta messagerie contiennent aussi des messages personnels : on ne garde que les envois syndicaux de la campagne.</p>
      <div class="frow"><div class="f"><label>Envoyés à partir du</label><input type="date" id="rf_du" value="${ajoutJoursISO(D.meta.elections.debut || todayISO(), -5)}"></div><div class="f"><label>jusqu'au</label><input type="date" id="rf_au" value="${todayISO()}"></div></div>
      <label class="chk" style="display:block"><input type="checkbox" id="rf_s" checked> Seulement les messages syndicaux (SMS contenant SNETAA, FNEC, FO, élections, le lien du guide ou du portail ; mails dont l'objet commence par [SNETAA-FO])</label>
      <div class="f"><label>Date à utiliser si le fichier n'indique pas la date d'envoi</label><input type="date" id="rf_d" value="${todayISO()}"></div>`,
      [{ label: 'Annuler', value: null }, { label: 'Importer', onClick: m => ({ du: m.querySelector('#rf_du').value, au: m.querySelector('#rf_au').value || '9999', synd: m.querySelector('#rf_s').checked, d: m.querySelector('#rf_d').value || todayISO() }) }]);
    if (!opt) return; const dateDef = opt.d, dansPeriode = d => (!opt.du || d >= opt.du) && d <= opt.au; let ecartes = 0;
    const parMail = new Map(), parTel = new Map();
    const ajoute = (m, k, p) => { if (!k) return; const l = m.get(k) || []; if (!l.includes(p)) l.push(p); m.set(k, l); };
    D.personnes.forEach(p => { [p.email, p.emailPerso, p.emailPro].filter(Boolean).forEach(m => ajoute(parMail, String(m).toLowerCase().trim(), p)); [p.telPortable, p.telFixe].filter(Boolean).forEach(t => ajoute(parTel, normPhone(t).slice(-9), p)); });
    const trouves = new Map(); // p.id -> {p, date, canal}
    const noter = (l, date, canal) => (l || []).forEach(p => { const k = p.id + canal + date; if (!trouves.has(k)) trouves.set(k, { p, date, canal }); });
    const dDe = s => { let m = /(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`; m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (m) return `${m[3]}-${pad2(m[2])}-${pad2(m[1])}`; m = /\b(\d{1,2}) (janv|févr|fevr|mars|avr|mai|juin|juil|août|aout|sept|oct|nov|déc|dec)\w*\.? (\d{4})/i.exec(s); if (m) { const mo = ['janv', 'fév', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'].findIndex(x => norm(m[2]).startsWith(norm(x).slice(0, 3))); if (mo >= 0) return `${m[3]}-${pad2(mo + 1)}-${pad2(m[1])}`; } m = /\b\w{3}, (\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(s); if (m) return `${m[3]}-${pad2(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(m[2]) + 1)}-${pad2(m[1])}`; return ''; };
    for (const f of fs) {
      const t = decodeText(await readFile(f));
      if (/<smses|<sms /i.test(t)) { // SMS Backup & Restore (Android) : type="2" = envoyé
        for (const m of t.matchAll(/<sms\b([^>]*)\/?>/gi)) { const at = m[1], g = k => (new RegExp('\\b' + k + '="([^"]*)"').exec(at) || [])[1] || ''; if (g('type') !== '2') continue; const d = g('date') ? (x => x.getFullYear() + '-' + pad2(x.getMonth() + 1) + '-' + pad2(x.getDate()))(new Date(+g('date'))) : dateDef; const corps = g('body').replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#10;/g, ' '); if (!dansPeriode(d) || (opt.synd && !Fusion.syndical(corps))) { ecartes++; continue; } noter(parTel.get(normPhone(g('address')).slice(-9)), d, 'sms'); }
        continue;
      }
      if (/^(From |Return-Path:|Message-ID:|Date: )/im.test(t)) { // .eml ou .mbox : un message par bloc « From » ou fichier
        t.split(/\r?\nFrom [^\r\n]*\r?\n/).forEach(bloc => { const hd = bloc.split(/\r?\n\r?\n/)[0].replace(/\r?\n[ \t]+/g, ' '); const d = dDe((/^Date: (.*)$/im.exec(hd) || [])[1] || '') || dateDef; if (!dansPeriode(d) || (opt.synd && !/SNETAA|FNEC|élections/i.test((/^Subject: (.*)$/im.exec(hd) || [])[1] || ''))) { ecartes++; return; } const dest = ((/^To: (.*)$/im.exec(hd) || [])[1] || '') + ' ' + ((/^Cc: (.*)$/im.exec(hd) || [])[1] || '') + ' ' + ((/^Bcc: (.*)$/im.exec(hd) || [])[1] || ''); (dest.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []).forEach(a => noter(parMail.get(a.toLowerCase()), d, 'mail')); });
        continue;
      }
      t.split(/\r?\n/).forEach(l => { const d = dDe(l) || dateDef; if (!dansPeriode(d) || (opt.synd && /sms|message|body|texte/i.test(t.slice(0, 300)) && !Fusion.syndical(l))) { ecartes++; return; } (l.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []).forEach(a => noter(parMail.get(a.toLowerCase()), d, 'mail')); (l.match(/(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g) || []).forEach(x => noter(parTel.get(normPhone(x).slice(-9)), d, 'sms')); });
    }
    let n = 0; trouves.forEach(({ p, date, canal }) => { if (Fusion.ajouterContact(p, date, canal, (canal === 'sms' ? 'SMS' : 'Mail') + ' envoyé (rattrapage depuis ' + fs.map(f => f.name).join(', ') + ')')) n++; });
    save(); log('Rattrapage des contacts', fs.map(f => f.name).join(', ') + ' : ' + n + ' contacts ajoutés');
    UI.modal('Rattrapage terminé', `<p><b>${new Set([...trouves.values()].map(x => x.p.id)).size}</b> personne(s) de notre fichier retrouvée(s) dans ${fs.length > 1 ? 'ces fichiers' : 'ce fichier'}, <b>${n}</b> contact(s) ajouté(s) (les contacts déjà notés le même jour ne sont pas doublés).</p><p class="small mut">${ecartes} message(s) écarté(s) : hors période ou non syndicaux. Aucun numéro ni texte de message n'est conservé : seules les fiches déjà présentes reçoivent une ligne « contact ».</p>`, [{ label: 'OK' }]).then(() => App.route());
  },
  carte() {
    return `<div class="card"><h3 style="margin-top:0">🧩 Rattraper les contacts de campagne</h3>
      <p class="small mut">Si des collègues apparaissent « non contactés » alors qu'ils l'ont été (envois faits sur un autre appareil, sauvegarde reprise par-dessus…).</p>
      <p style="display:flex;flex-wrap:wrap;gap:.4rem"><button class="btn sm" onclick="Params.restaurer(true)">⇪ Fusionner une sauvegarde (.snetaa)</button>
      <button class="btn sm sec" onclick="const n=Fusion.depuisEnvois();save();UI.toast(n+' contact(s) reconstitué(s) depuis les envois enregistrés','g');App.route()">↻ Reconstituer depuis les envois enregistrés</button>
      <button class="btn sm sec" onclick="Fusion.depuisFichier()">✉ Importer des mails ou SMS envoyés</button>
      <button class="btn sm ghost" onclick="Fusion.annulerUI()">↶ Annuler un import de mails ou SMS</button></p>
      <p class="small mut" style="margin:0">Mails : dans Thunderbird, sélectionne les messages du dossier « Envoyés » → clic droit → « Enregistrer sous » (fichiers .eml), ou exporte le dossier (module ImportExportTools NG, format .mbox ou CSV). SMS (Android) : application « SMS Backup &amp; Restore » → sauvegarde .xml. Un simple fichier texte ou CSV avec des adresses mail ou des numéros fonctionne aussi.</p></div>`;
  }
};
