/* =========================================================
   Communication : mails et SMS types, envois
   ========================================================= */
'use strict';
const Comm = {
  VARS: [['prenom', 'Prénom'], ['scrutins_manquants', 'Scrutin(s) pas encore voté(s)'], ['nom', 'Nom'], ['civilite', 'Civilité'], ['etablissement', 'Établissement'], ['discipline', 'Discipline'], ['militant', 'Militant référent'], ['militant_tel', 'Tél. du militant'], ['date_debut', 'Début du vote'], ['lien_vote', 'Lien du guide de vote FNEC FP-FO'], ['date_fin', 'Fin du vote'], ['jours_restants', 'Jours restants'], ['periode', 'Période de cotisation'], ['tel_syndicat', 'Tél. syndicat'], ['mail_contact', 'Courriel institutionnel / questions sensibles (contact@)'], ['mail_syndicat', 'Mail syndicat'], ['signature', 'Signature'], ['bloc_maj', 'Bloc « vos informations »'], ['delegue', 'Délégué S1 de l\'établissement'], ['delegue_tel', 'Tél. du délégué S1'], ['montant_cotisation', 'Montant de cotisation'], ['cout_reel', 'Coût après crédit d\'impôt'], ['bulletin_adhesion', 'Lien du bulletin d\'adhésion'], ['publications', 'Publications épinglées'], ['journal', 'Dernier numéro de La Lettre (titre + lien)']],
  /* tout message de la catégorie « elections » contient le lien du guide de vote */
  avecLienVote(m) {
    if (!m || m.cat !== 'elections' || /\{lien_vote\}/.test(m.corps || '')) return m;
    if (m.canal === 'sms') m.corps = String(m.corps || '').replace(/\s*$/, '') + ' Guide pour voter : {lien_vote}';
    else {
      const ajout = 'Le guide pour voter FNEC FP-FO, étape par étape : {lien_vote}\n\n';
      const c = String(m.corps || ''), i = c.search(/\n(Bien )?[Ss]yndicalement|\n\{signature\}/);
      m.corps = i >= 0 ? c.slice(0, i).replace(/\s*$/, '') + '\n\n' + ajout + c.slice(i).replace(/^\n+/, '') : c.replace(/\s*$/, '') + '\n\n' + ajout.trim();
    }
    return m;
  },
  defaultModeles() { return Comm._defaut().map(Comm.avecLienVote); },
  _defaut() {
    const m = (id, canal, cat, nom, objet, corps) => ({ id, canal, cat, nom, objet, corps });
    return [
      m('vote-importance', 'mail', 'elections', 'Élections : pourquoi voter FO', '[SNETAA-FO] Élections professionnelles du {date_debut} au {date_fin} : votre voix compte',
        `Bonjour {prenom},\n\nDu {date_debut} au {date_fin}, nous voterons pour élire nos représentants dans les instances qui pèsent sur nos carrières : mutations, avancement, conditions de travail, défense des collègues.\n\nCes élections déterminent la représentativité de chaque organisation syndicale, et donc sa capacité à vous défendre et à se faire entendre face au ministère et au rectorat.\n\nVoter pour les listes Force Ouvrière (FNEC FP-FO et SNETAA-FO), c'est soutenir un syndicat libre et indépendant, qui défend la voie professionnelle, le statut des PLP et chaque collègue qui en a besoin.\n\nLe vote est électronique : pensez à vérifier dès maintenant que vous avez accès à votre espace électeur. En cas de difficulté, nous pouvons vous aider.\n\nN'hésitez pas à nous écrire (de préférence par mail à {mail_syndicat}) en indiquant vos nom, prénom, discipline, établissement et numéro de téléphone : nous vous rappellerons.\n\nBien syndicalement,\n\n{signature}`),
      m('vote-aide', 'mail', 'elections', 'Le SNETAA-FO peut vous aider', '[SNETAA-FO] Une question, une difficulté ? Nous sommes là',
        `Bonjour {prenom},\n\nMutation, carrière, rendez-vous de carrière, conflit, santé, temps partiel, retraite… Le SNETAA-FO accompagne chaque collègue qui le sollicite, adhérent ou non.\n\nPour nous joindre : écrivez-nous de préférence par mail à {mail_syndicat} en indiquant vos nom, prénom, discipline, établissement et numéro de téléphone. Nous vous rappellerons rapidement.\n\nEn cas d'urgence : {tel_syndicat}.\n\nEt du {date_debut} au {date_fin}, pour que nous puissions continuer à vous défendre : votez et faites voter Force Ouvrière !\n\nBien syndicalement,\n\n{signature}`),
      m('vote-ouvert', 'mail', 'elections', 'Le vote est ouvert', '[SNETAA-FO] Le vote est ouvert jusqu\'au {date_fin}',
        `Bonjour {prenom},\n\nLe vote électronique des élections professionnelles est ouvert jusqu'au {date_fin}. Cela ne prend que quelques minutes depuis votre espace électeur.\n\nIdentifiants perdus, difficulté de connexion ? Contactez-nous, nous vous aidons.\n\nVotez et faites voter FNEC FP-FO et SNETAA-FO !\n\nBien syndicalement,\n\n{signature}`),
      m('relance-vote', 'mail', 'elections', 'Relance : il reste quelques jours', '[SNETAA-FO] Plus que {jours_restants} jour(s) pour voter',
        `Bonjour {prenom},\n\nLe vote se termine le {date_fin}. Si vous ne l'avez pas encore fait, il est encore temps : chaque voix compte pour que Force Ouvrière continue de vous représenter et de vous défendre.\n\nBesoin d'aide pour voter (identifiants, connexion) ? Répondez simplement à ce mail ou appelez {militant} au {militant_tel}.\n\nBien syndicalement,\n\n{signature}`),
      m('sms-vote', 'sms', 'elections', 'SMS : votez FO', '', `Élections pro du {date_debut} au {date_fin} : chaque voix compte. Votez FNEC FP-FO et SNETAA-FO ! Besoin d'aide pour voter ? {militant} {militant_tel}`),
      m('sms-ouvert', 'sms', 'elections', 'SMS : vote ouvert', '', `{prenom}, le vote est ouvert jusqu'au {date_fin}. Votez FO ! Un souci de connexion ? Appelez-moi : {militant} {militant_tel}`),
      m('sms-relance', 'sms', 'elections', 'SMS : relance non votant', '', `{prenom}, plus que {jours_restants} jour(s) pour voter aux élections pro. Votre voix compte : votez FO ! Aide : {militant_tel}`),
      m('sms-v26-guide', 'sms', 'elections', 'SMS 2026 : guide de vote (lien)', '', `{prenom}, élections pro du jeudi 3 (8h) au jeudi 10 décembre (17h) : votez FNEC FP-FO, la fédération du SNETAA-FO ! Toutes les étapes pour voter, en images : {lien_vote} Besoin d'aide ? {militant} {militant_tel}`),
      m('sms-v26-etapes', 'sms', 'elections', 'SMS 2026 : voter en 3 étapes', '', `{prenom}, voter aux élections pro (3-10 déc.) : 1) Ouvrez votre espace électeur (identifiant = votre adresse mail académique + votre mot de passe). 2) Récupérez votre code de vote dans votre espace ENSAP. 3) Dans l'espace électeur, cliquez « Je vote », saisissez le code et choisissez FNEC FP-FO à CHAQUE scrutin. Guide : {lien_vote} SNETAA-FO`),
      m('sms-v26-scrutins', 'sms', 'elections', 'SMS 2026 : voter à tous ses scrutins', '', `{prenom}, vous avez plusieurs votes : CSA ministériel, CSA académique et CAP (titulaires) ou CCP (contractuels). À chaque scrutin, choisissez la liste FNEC FP-FO. Un seul vote oublié = une voix perdue ! Guide : {lien_vote}`),
      m('sms-v26-aide', 'sms', 'elections', 'SMS 2026 : problème de connexion', '', `{prenom}, mot de passe de l'espace électeur oublié ? Bouton « Mot de passe oublié » : un lien arrive sur votre messagerie académique. Pas d'accès ENSAP (contractuel, AED, AESH) ? Le code de vote s'obtient via FranceConnect dans l'espace électeur. Tout est ici : {lien_vote} Aide : {militant_tel}`),
      m('sms-v26-manque', 'sms', 'elections', 'SMS 2026 : il te reste un scrutin (tutoiement)', '', `{prenom}, merci d'avoir déjà voté ! Il te reste un vote à faire : {scrutins_manquants}. Reconnecte-toi au portail avec les mêmes identifiants, 2 minutes : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil Vote FNEC FP-FO jusqu'au 10/12 (17h). Guide : {lien_vote} {militant}`),
      m('sms-v26-dernier', 'sms', 'elections', 'SMS 2026 : dernier jour', '', `{prenom}, DERNIER JOUR : le vote ferme aujourd'hui à 17h. 5 minutes suffisent : espace électeur, code de vote, FNEC FP-FO à chaque scrutin. Guide : {lien_vote} Aide : {militant_tel}`),
      m('mail-v26-guide', 'mail', 'elections', 'Mail 2026 : comment voter FNEC FP-FO', '[SNETAA-FO] Élections du 3 au 10 décembre : comment voter FNEC FP-FO', `Bonjour {prenom},\n\nLes élections professionnelles ont lieu du jeudi 3 décembre (8 h) au jeudi 10 décembre 2026 (17 h), uniquement par internet.\n\nVoter se fait en 3 étapes :\n1. Ouvrez votre espace électeur. Identifiant : votre adresse mail académique ; mot de passe : celui que vous avez créé (sinon, « Mot de passe oublié »).\n2. Récupérez votre code de vote dans votre espace ENSAP (ensap.gouv.fr). Sans accès ENSAP (contractuels, AED, AESH) : code via FranceConnect dans l'espace électeur.\n3. Cliquez sur « Je vote », saisissez votre code de vote et choisissez la liste FNEC FP-FO, la fédération du SNETAA-FO.\n\nAttention : vous avez plusieurs scrutins (CSA ministériel, CSA académique, CAP ou CCP). Votez FNEC FP-FO à chacun d'eux.\n\nLe guide illustré, étape par étape : {lien_vote}\n\nUne difficulté ? Appelez {militant} au {militant_tel}, nous vous aidons.\n\nBien syndicalement,\n\n{signature}`),
      m('mail-v26-retr', 'mail', 'elections', 'Mail 2026 retraités : faites voter FO autour de vous', '[SNETAA-FO] Élections du 3 au 10 décembre : nous comptons sur vous !', `Bonjour {prenom},\n\nRetraité·e, vous ne votez plus aux élections professionnelles, mais vous restez une voix précieuse du SNETAA-FO.\n\nDu jeudi 3 décembre (8 h) au jeudi 10 décembre 2026 (17 h), vos anciens collègues, vos amis ou vos proches qui travaillent dans l'Éducation nationale (enseignants, CPE, AESH, AED, personnels administratifs…) élisent leurs représentants pour quatre ans. Le résultat pèsera sur leurs mutations, leurs carrières, leurs conditions de travail… et sur la défense de la voie professionnelle.\n\nNous vous demandons un petit geste militant : appelez, écrivez ou parlez à 2 ou 3 personnes de votre entourage et demandez-leur de voter FNEC FP-FO, la fédération du SNETAA-FO, à tous leurs scrutins.\n\nVous pouvez simplement leur transmettre ce lien, qui explique pas à pas comment voter : {lien_vote}\n\nVoter ne prend que quelques minutes, par internet, avec leur adresse mail académique et le code de vote déposé dans leur espace ENSAP.\n\nUn collègue bloqué ? Qu'il nous appelle au {tel_syndicat} : nous l'aidons.\n\nMerci pour votre fidélité et votre soutien.\n\nBien syndicalement,\n\n{signature}`),
      m('sms-v26-service', 'sms', 'elections', 'SMS 2026 : un service (tutoiement)', '', `Salut {prenom} ! Un service : aux élections pro de l'Éducation nationale (3 au 10/12), vote FO sur tous les scrutins stp, ça compte beaucoup. Ouvre ton espace électeur dès maintenant : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil Merci ! {militant}\nN'hésite pas à en parler à tes collègues et à tes proches de l'Éducation nationale ! Demande à 2 ou 3 d'entre eux de voter FNEC FP-FO (la fédération du SNETAA-FO) et transmets-leur ce mode d'emploi. Guide pour voter : {lien_vote}`),
      m('sms-v26-correctif', 'sms', 'elections', 'SMS 2026 : correctif du lien (tutoiement)', '', `{prenom}, toutes nos excuses : le lien du portail des élections de notre SMS du 2 décembre était faux. Le bon : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil Vote jusqu'au 10/12 (17h), FNEC FP-FO à tous tes scrutins. Guide : {lien_vote} On compte vraiment sur toi pour voter et faire voter autour de toi ! {militant}`),
      m('sms-v26-correctif-vous', 'sms', 'elections', 'SMS 2026 : correctif du lien (vouvoiement)', '', `{prenom}, toutes nos excuses : le lien du portail des élections de notre SMS du 2 décembre était erroné. Le bon : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil Vote jusqu'au 10/12 (17h), FNEC FP-FO à tous vos scrutins. Guide : {lien_vote} Nous comptons vraiment sur vous pour voter et faire voter autour de vous ! SNETAA-FO`),
      m('mail-v26-correctif', 'mail', 'elections', 'Mail 2026 : correctif du lien du portail', '[SNETAA-FO] Correctif : le bon lien pour voter aux élections professionnelles', `Bonjour {prenom},\n\nLe lien vers le portail des élections que nous vous avons envoyé précédemment était erroné. Toutes nos excuses pour ce désagrément.\n\nVoici la bonne adresse pour accéder à votre espace électeur :\nhttps://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil\n\nLe guide pour voter, étape par étape, a lui aussi été corrigé : {lien_vote}\n\nPour rappel, le vote est ouvert du jeudi 3 décembre (8 h) au jeudi 10 décembre 2026 (17 h). À chacun de vos scrutins, votez FNEC FP-FO, la fédération du SNETAA-FO.\n\nUne difficulté pour vous connecter ? Appelez {militant} au {militant_tel}, nous vous aidons.\n\nMerci de votre compréhension et de votre soutien.\n\nBien syndicalement,\n\n{signature}`),
      m('sms-v26-retr', 'sms', 'elections', 'SMS 2026 retraités : faites voter FO', '', `{prenom}, élections pro du 3 au 10 décembre : vous ne votez plus, mais vos anciens collègues et vos proches de l'Éducation nationale, oui ! Demandez à 2 ou 3 d'entre eux de voter FNEC FP-FO (la fédération du SNETAA-FO) et transmettez-leur ce mode d'emploi : {lien_vote} Merci ! SNETAA-FO`),
      m('sms-v26-retr-relance', 'sms', 'elections', 'SMS 2026 retraités : relance de fin de vote', '', `{prenom}, le vote ferme le jeudi 10 décembre à 17h. Avez-vous pu convaincre un ancien collègue ou un proche de voter FNEC FP-FO ? Il reste quelques jours, chaque voix compte ! Guide à transférer : {lien_vote} Merci, SNETAA-FO`),
      m('sms-v26-retr-transfert', 'sms', 'elections', 'SMS 2026 retraités : message à transférer', '', `Message à transférer à vos proches de l'Éducation nationale : « Élections pro du 3 au 10 décembre (17h) : je vote FNEC FP-FO à tous mes scrutins, avec mon adresse mail académique et mon code de vote ENSAP. Mode d'emploi : {lien_vote} » Merci {prenom} ! SNETAA-FO`),
      m('adhesion', 'mail', 'adhesion', 'Invitation à adhérer', '[SNETAA-FO] Rejoignez le SNETAA-FO',
        `Bonjour {prenom},\n\nLe SNETAA-FO défend les personnels de la voie professionnelle : PLP, contractuels, CPE, AED, AESH, DDFPT… Mutations, carrière, conditions de travail, conflits : nous accompagnons chaque collègue qui nous sollicite.\n\nAdhérer, c'est donner au syndicat les moyens de rester libre et indépendant, et de peser face au ministère et au rectorat. 66 % de la cotisation sont remboursés sous forme de crédit d'impôt.\n\nPour adhérer : {bulletin_adhesion}\n\nUne question ? Écrivez-nous à {mail_syndicat} en indiquant vos nom, prénom, discipline, établissement et numéro de téléphone : nous vous rappellerons.\n\nBien syndicalement,\n\n{signature}`),
      m('sms-adhesion', 'sms', 'adhesion', 'SMS : invitation à adhérer', '', `{prenom}, rejoignez le SNETAA-FO, le syndicat de la voie pro ! Adhésion : {bulletin_adhesion} (66 % remboursés en crédit d'impôt). {militant} {militant_tel}`),
      m('relance-cotis', 'mail', 'adhesion', 'Relance de cotisation', '[SNETAA-FO] Renouvellement de votre adhésion {periode}',
        `Bonjour {prenom},\n\nVous faisiez partie des adhérents du SNETAA-FO l'an dernier et nous vous en remercions. Sauf erreur de notre part, votre adhésion pour {periode} n'a pas encore été renouvelée.\n\nAdhérer, c'est donner au syndicat les moyens de rester indépendant et de défendre chaque collègue. Pour rappel, 66 % de la cotisation sont déductibles de l'impôt ou remboursés sous forme de crédit d'impôt.\n\nSi vous avez déjà renouvelé, merci de ne pas tenir compte de ce message et de nous le signaler.\n\nBien syndicalement,\n\n{signature}`),
      m('relance-adh-encours', 'mail', 'adhesion', 'Relance : adhésion en cours / futur adhérent', '[SNETAA-FO] Votre adhésion au SNETAA-FO',
        `Bonjour {prenom},\n\nIl y a quelques jours, vous nous avez fait part de votre souhait de rejoindre le SNETAA-FO, et nous vous en remercions.\n\nSauf erreur de notre part, nous n'avons pas encore reçu votre adhésion. Si vous avez besoin du bulletin ou d'un renseignement (montant, paiement en plusieurs fois, prélèvement), il suffit de répondre à ce message.\n\nPour adhérer : {bulletin_adhesion}\n\nPour rappel, 66 % de la cotisation sont remboursés sous forme de crédit d'impôt.\n\nSi vous avez déjà adhéré, merci de ne pas tenir compte de ce message.\n\nBien syndicalement,\n\n{signature}`),
      m('sms-relance-adh', 'sms', 'adhesion', 'SMS : relance adhésion en cours', '', `Bonjour {prenom}, sauf erreur nous n'avons pas encore reçu votre adhésion au SNETAA-FO. Besoin du bulletin ou d'un renseignement ? {bulletin_adhesion} {militant} {militant_tel}`),
      m('sms-cotis', 'sms', 'adhesion', 'SMS : relance cotisation', '', `Bonjour {prenom}, votre adhésion SNETAA-FO {periode} n'est pas encore renouvelée. On compte sur vous ! Questions : {mail_syndicat}`),
      m('maj-infos', 'mail', 'adhesion', 'Mise à jour des informations', '[SNETAA-FO] Vos coordonnées sont-elles à jour ?',
        `Bonjour {prenom},\n\nAfin que nous puissions vous informer et vous défendre au mieux, nous mettons à jour notre fichier. Voici les informations dont nous disposons vous concernant.\n\nMerci de répondre simplement à ce mail en corrigeant directement les lignes ci-dessous (sans modifier les lignes « ===== » ni la référence).\n\n{bloc_maj}\n\nCes informations sont réservées à l'usage du SNETAA-FO.\n\nBien syndicalement,\n\n{signature}`)
    ];
  },
  remplir(t, p) {
    const el = D.meta.elections; const mil = D.users.find(u => u.id === (p && p.militant)) || ME;
    const jr = Math.max(0, Math.ceil((new Date(el.fin + 'T23:59') - new Date()) / 86400000));
    const s = D.meta.syndicat;
    const s1 = p && P.uais(p).map(u => Mandats.s1(u)[0]).find(Boolean);
    const v = {
      lien_vote: lienGuideVote(),
      scrutins_manquants: p && p.vote && typeof Scrutins !== 'undefined' ? Scrutins.etat(p).manque.map(Scrutins.court).join(' et ') : '',
      bulletin_adhesion: (() => { const bu = (typeof Pubs !== "undefined" && Pubs) && Pubs.bulletin(); return bu ? (bu.url || 'le bulletin joint à ce message') : 'sur simple demande à ' + s.mail; })(),
      publications: (typeof Pubs !== "undefined" && Pubs) ? Pubs.epinglees().map(Pubs.ligne).join('\n') : '',
      journal: (typeof Journaux !== "undefined" && Journaux.dernier()) ? Journaux.texte(Journaux.dernier()) : '',
      montant_cotisation: p && Carriere.montant(p) ? fmtEUR(Carriere.montant(p)) : '', cout_reel: p && Carriere.montant(p) ? fmtEUR(Carriere.montant(p) - Carriere.credit(Carriere.montant(p))) : '',
      delegue: s1 ? P.full(s1.p) : (mil ? (mil.prenom + ' ' + mil.nom).trim() : ''), delegue_tel: s1 ? (s1.p.telPortable || s.tel) : ((mil && mil.tel) || s.tel),
      prenom: p ? p.prenom : '', nom: p ? p.nom : '', civilite: p ? (p.civilite === 'M.' ? 'Monsieur' : p.civilite === 'Mme' ? 'Madame' : '') : '',
      etablissement: p ? P.etab(p) : '', discipline: p ? discLabel(p.discipline) : '', militant: mil ? (mil.prenom + ' ' + mil.nom).trim() : '', militant_tel: (mil && mil.tel) || s.tel,
      date_debut: fmtDate(el.debut), date_fin: fmtDate(el.fin), jours_restants: jr, periode: P.periode(p ? p.calendrier : 'scolaire'), tel_syndicat: s.tel, mail_syndicat: s.mail, mail_contact: s.mailContact || s.mail, signature: s.signature, bloc_maj: p ? MajAdh.bloc(p) : ''
    };
    return String(t || '').replace(/\{(\w+)\}/g, (m, k) => v[k] !== undefined ? v[k] : m).replace(/Bonjour ,/g, 'Bonjour,').replace(/^ , /gm, '');
  },
  /* corps du message avec les publications choisies au moment de l'envoi */
  /* ---------- Visuel : le mail ou le SMS tel que le destinataire le reçoit (styles en ligne pour l'export en image) ---------- */
  _liens(t) { return esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)»])/g, '<span style="color:#0b57d0;text-decoration:underline;word-break:break-all">$1</span>').replace(/((?:\+33\s?|0)[1-9](?:[\s.]?\d{2}){4})/g, '<span style="white-space:nowrap">$1</span>'); },
  visuel(canal, objet, texte, dest) {
    const s = D.meta.syndicat || {}, moi = (ME && ((ME.prenom || '') + ' ' + (ME.nom || '')).trim()) || s.nom || 'SNETAA-FO';
    const h = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    if (canal === 'sms') return `<div class="visuel" style="width:320px;max-width:100%;margin:0 auto;background:#111;border-radius:34px;padding:12px;font-family:system-ui,-apple-system,Roboto,Arial,sans-serif">
      <div style="background:#fff;border-radius:24px;overflow:hidden">
        <div style="background:#f2f2f7;padding:10px 12px 8px;text-align:center;border-bottom:1px solid #ddd"><div style="width:40px;height:40px;border-radius:50%;background:#601080;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700">${esc((moi[0] || 'S').toUpperCase())}</div><div style="font-size:13px;font-weight:600;color:#111;margin-top:3px">${esc(moi)}</div><div style="font-size:11px;color:#777;white-space:nowrap">${esc(s.tel || '')}</div></div>
        <div style="padding:12px 10px 16px;min-height:220px;background:#fff"><div style="text-align:center;font-size:11px;color:#888;margin-bottom:8px">Aujourd'hui ${h}</div>
          <div style="max-width:86%;background:#e9e9eb;color:#111;border-radius:18px 18px 18px 4px;padding:9px 12px;font-size:14px;line-height:1.35;white-space:pre-wrap;overflow-wrap:anywhere">${Comm._liens(texte)}</div>
          <div style="font-size:10px;color:#999;margin:6px 4px 0">${texte.length} caractères · ${Math.ceil(texte.length / (/[^\x00-\x7F€£¥èéùìòÇØøÅåÄÖÑÜßÉ]/.test(texte) ? 67 : 153)) || 1} SMS facturé(s) environ</div></div>
      </div></div>`;
    return `<div class="visuel" style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #d0d4dc;border-radius:10px;overflow:hidden;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1f1f1f">
      <div style="background:#f3f4f8;padding:6px 12px;font-size:12px;color:#555;border-bottom:1px solid #e1e4ea">📥 Boîte de réception</div>
      <div style="padding:14px 16px 6px"><div style="font-size:18px;font-weight:600;margin-bottom:10px">${esc(objet || '(sans objet)')}</div>
        <div style="display:flex;gap:10px;align-items:center"><div style="width:38px;height:38px;flex:none;border-radius:50%;background:#601080;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">${esc((moi[0] || 'S').toUpperCase())}</div>
          <div style="min-width:0;font-size:13px"><div><b>${esc(moi)}</b> <span style="color:#666">&lt;${esc(s.mail || '')}&gt;</span></div><div style="color:#666">À : ${esc(dest || 'destinataire')}</div></div><div style="margin-left:auto;font-size:12px;color:#777;white-space:nowrap">${h}</div></div></div>
      <div style="padding:12px 16px 18px;font-size:14px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;border-top:1px solid #eee;margin-top:8px">${Comm._liens(texte)}</div></div>`;
  },
  /* personne fictive pour l'aperçu d'un modèle */
  exemple() { return { id: '', prenom: 'Camille', nom: 'MARTIN', civilite: 'Mme', email: 'camille.martin@exemple.fr', telPortable: '06 39 98 00 01', affectations: [], mandats: [], militant: ME && ME.id, vote: { contacts: [] } }; },
  voir(id) {
    const m = D.modeles.find(x => x.id === id); if (!m) return; const ex = Comm.exemple();
    const html = Comm.visuel(m.canal, Comm.remplir(m.objet || '', ex), Comm.remplir(m.corps || '', ex), m.canal === 'sms' ? ex.telPortable : ex.email);
    UI.modal((m.canal === 'sms' ? 'SMS' : 'Mail') + ' reçu : ' + m.nom, `<p class="small mut">Exemple pour une personne fictive (Camille MARTIN), tel que le destinataire le voit.</p><div id="vis_box" style="background:#eef0f5;padding:14px;border-radius:10px">${html}</div>`,
      [{ label: 'Fermer' }, { label: '⬇ Image (PNG)', onClick: () => { Comm.png('#vis_box .visuel', 'apercu_' + m.id); return false; } }], { wide: m.canal !== 'sms' });
  },
  async png(sel, nom) {
    const el = document.querySelector(sel); if (!el) return;
    try {
      const w = Math.ceil(el.getBoundingClientRect().width), hgt = Math.ceil(el.getBoundingClientRect().height), k = 2;
      const cl = el.cloneNode(true); cl.style.margin = '0'; cl.style.width = w + 'px'; cl.style.maxWidth = 'none'; cl.style.boxSizing = 'border-box'; const xml = new XMLSerializer().serializeToString(cl);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hgt}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${xml}</div></foreignObject></svg>`;
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
      const c = document.createElement('canvas'); c.width = w * k; c.height = hgt * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hgt); g.drawImage(img, 0, 0);
      const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = nom + '.png'; a.click(); UI.toast('Image téléchargée', 'g');
    } catch (e) { console.warn(e); UI.toast('Image impossible sur cet appareil : fais une capture d\'écran', 'r'); }
  },
  corps(p) {
    const mo = D.modeles.find(m => m.id === Comm.st.mo) || {};
    let t = Comm.remplir(mo.corps, p);
    const pubs = (Comm.st.pubs || []).map(id => Pubs.liste().find(x => x.id === id)).filter(Boolean);
    if (pubs.length) {
      const bloc = (Comm.st.canal === 'sms' ? '\n' : '\n\nÀ lire :\n') + pubs.map(x => Comm.st.canal === 'sms' ? x.titre + ' ' + (x.url || '') : Pubs.ligne(x)).join('\n');
      const i = t.search(/\n\s*Bien (syndicalement|cordialement)/);
      t = i >= 0 ? t.slice(0, i) + bloc + t.slice(i) : t + bloc;
    }
    return t;
  },
  /* ---------- Page « Mails & SMS types » : filtres + liste lisible ---------- */
  f: (() => { try { return JSON.parse(localStorage.getItem('snetaa-modeles-filtre')) || {}; } catch (e) { return {}; } })(),
  setF(k, v) { Comm.f[k] = v; try { localStorage.setItem('snetaa-modeles-filtre', JSON.stringify({ cat: Comm.f.cat || '', canal: Comm.f.canal || '' })); } catch (e) { } Comm.renderListe(); },
  cats() { const c = Object.assign({}, Comm.CATS); D.modeles.forEach(m => { if (m.cat && !c[m.cat]) c[m.cat] = m.cat; }); return c; },
  filtres() {
    const f = Comm.f, q = norm(f.q || '');
    return D.modeles.filter(m => (!f.cat || (m.cat || 'general') === f.cat) && (!f.canal || m.canal === f.canal) && (!q || norm(m.nom + ' ' + (m.objet || '') + ' ' + m.corps).includes(q)));
  },
  page() {
    const ed = can('com.modeles'), f = Comm.f, cats = Comm.cats();
    const nb = c => D.modeles.filter(m => (m.cat || 'general') === c && (!f.canal || m.canal === f.canal)).length;
    $('#main').innerHTML = `<div class="pagehead"><div><h1>Mails & SMS types</h1><div class="mut small">${plural(D.modeles.length, 'modèle')} · pour envoyer : sélectionne des personnes dans le <a href="#/votants">cahier de votants</a>, le <a href="#/adherents">fichier adhérents</a> ou <a href="#/emargement">Qui a voté ?</a>, puis « Mail / SMS type ».</div></div>
      <div class="actions">${can('com.envoyer') ? `<button class="btn" onclick="Dest.ouvrir()">👥 Choisir les destinataires</button> <button class="btn sec" onclick="Comm.noterCSV()" title="À partir du fichier CSV utilisé pour le publipostage">✓ Noter un envoi (fichier CSV)</button> ` : ''}${ed ? `<button class="btn sec" onclick="Comm.edit()">+ Nouveau modèle</button> <button class="btn sec" onclick="Comm.importer()">⇪ Importer</button> <button class="btn sec" onclick="Comm.exporter(Comm.filtres().map(m=>m.id))" title="Exporte les modèles affichés">⇩ Exporter</button>` : ''}</div></div>
      ${can('com.envoyer') ? Comm.blocANoter() : ''}
      <div class="card mo-bar">
        <div class="f" style="margin:0"><label>Rubrique</label><select id="mo_fcat" onchange="Comm.setF('cat',this.value)"><option value="">Toutes les rubriques</option>${Object.entries(cats).map(([c, l]) => `<option value="${c}" ${f.cat === c ? 'selected' : ''}>${esc(l)} (${nb(c)})</option>`).join('')}</select></div>
        <div class="f" style="margin:0"><label>Type</label><div class="pill-select" id="mo_fcanal">${[['', 'Tous'], ['mail', '✉ Mails'], ['sms', '📱 SMS']].map(([v, l]) => `<button type="button" class="${(f.canal || '') === v ? 'on' : ''}" onclick="Comm.setF('canal','${v}');$$('#mo_fcanal button').forEach(b=>b.classList.toggle('on',b===this));Comm.majCompteurs()">${l}</button>`).join('')}</div></div>
        <div class="f" style="margin:0;flex:1;min-width:180px"><label>Rechercher</label><input id="mo_fq" type="search" placeholder="mot du titre ou du texte…" value="${esc(f.q || '')}" oninput="Comm.setF('q',this.value)"></div>
      </div>
      <div id="mo_liste"></div>
      <details class="card small"><summary><b>Variables utilisables dans les modèles</b> (remplacées automatiquement à l'envoi)</summary><div class="mo-vars">${Comm.VARS.map(v => `<div><code>{${v[0]}}</code> ${esc(v[1])}</div>`).join('')}</div></details>`;
    Comm.renderListe();
  },
  majCompteurs() { const s = $('#mo_fcat'); if (!s) return; const v = s.value; const f = Comm.f, cats = Comm.cats(); s.innerHTML = `<option value="">Toutes les rubriques</option>` + Object.entries(cats).map(([c, l]) => `<option value="${c}">${esc(l)} (${D.modeles.filter(m => (m.cat || 'general') === c && (!f.canal || m.canal === f.canal)).length})</option>`).join(''); s.value = v; },
  surligne(t) { return esc(t).replace(/\{(\w+)\}/g, '<span class="mo-var">{$1}</span>'); },
  renderListe() {
    const el = $('#mo_liste'); if (!el) return;
    const ed = can('com.modeles'), cats = Comm.cats(), l = Comm.filtres();
    if (!l.length) { el.innerHTML = `<div class="card mut">Aucun modèle pour ce choix. ${Comm.f.cat || Comm.f.canal || Comm.f.q ? `<a href="#" onclick="Comm.f={};Comm.setF('q','');App.route();return false">Tout afficher</a>` : ''}</div>`; return; }
    const groupes = Comm.f.cat ? [[Comm.f.cat, l]] : Object.keys(cats).map(c => [c, l.filter(m => (m.cat || 'general') === c)]).filter(g => g[1].length);
    el.innerHTML = groupes.map(([c, ms]) => `<h2 class="mo-h">${esc(cats[c] || c)} <span class="mut small">${plural(ms.length, 'modèle')}</span></h2>
      <div class="mo-list">${ms.map(m => { const sms = m.canal === 'sms', n = sms ? Comm.remplir(m.corps, null).length : 0, apercu = String(m.corps || '').replace(/^Bonjour \{prenom\},?\s*/i, '').replace(/\s+/g, ' ').slice(0, 140);
        return `<details class="mo-item ${sms ? 'sms' : 'mail'}"><summary><span class="tag ${sms ? 'w' : 'v'}">${sms ? '📱 SMS' : '✉ Mail'}</span><span class="mo-t"><b>${esc(m.nom)}</b><span class="small mut">${sms ? `${n} car. · ${Math.ceil(n / 160) || 1} SMS — ` : (m.objet ? esc(m.objet) + ' — ' : '')}${esc(apercu)}…</span></span><span class="mo-ouvrir small">voir ▾</span></summary>
        <div class="mo-body">${m.objet ? `<div class="small"><b>Objet :</b> ${Comm.surligne(m.objet)}</div>` : ''}<div class="msg" style="max-height:none">${Comm.surligne(m.corps)}</div>
        <div class="actions" style="margin-top:.5rem"><button class="btn sm" onclick="Comm.voir('${m.id}')">👁 Voir ${sms ? 'le SMS' : 'le mail'} reçu</button> <button class="btn sm sec" onclick="Comm.copier('${m.id}')">Copier le texte</button>${ed ? ` <button class="btn sm ghost" onclick="Comm.edit('${m.id}')">Modifier</button> <button class="btn sm ghost" onclick="Comm.dupliquer('${m.id}')">Dupliquer</button> <button class="btn sm ghost" onclick="Comm.suppr('${m.id}')">Supprimer</button>` : ''}</div></div></details>`; }).join('')}</div>`).join('');
  },
  edit(id) {
    const m = id ? D.modeles.find(x => x.id === id) : { canal: 'mail', cat: 'elections', nom: '', objet: '[SNETAA-FO] ', corps: 'Bonjour {prenom},\n\n\n\nBien syndicalement,\n\n{signature}' };
    UI.modal(id ? 'Modifier le modèle' : 'Nouveau modèle', `<div class="frow"><div class="f"><label>Nom du modèle</label><input id="mo_n" value="${esc(m.nom)}"></div><div class="f"><label>Type</label><select id="mo_c">${UI.opts([['mail', 'Mail'], ['sms', 'SMS']], m.canal)}</select></div><div class="f"><label>Rubrique</label><select id="mo_cat">${UI.opts(Object.entries(Comm.CATS), m.cat)}</select></div></div>
      <div class="f"><label>Objet (mail)</label><input id="mo_o" value="${esc(m.objet || '')}"></div><div class="f"><label>Texte</label><textarea id="mo_t" style="min-height:260px" oninput="document.getElementById('mo_len').textContent=this.value.length+' caractères'">${esc(m.corps)}</textarea><span id="mo_len" class="small mut"></span></div>
      <div class="pill-select">${Comm.VARS.map(v => `<button type="button" onclick="const t=document.getElementById('mo_t');t.setRangeText('{${v[0]}}',t.selectionStart,t.selectionEnd,'end');t.focus()">${esc(v[1])}</button>`).join('')}</div>`,
      [{ label: 'Annuler' }, { label: 'Enregistrer', onClick: md => { Object.assign(m, { nom: md.querySelector('#mo_n').value || 'Sans titre', canal: md.querySelector('#mo_c').value, cat: md.querySelector('#mo_cat').value, objet: md.querySelector('#mo_o').value, corps: md.querySelector('#mo_t').value }); if (!id) { m.id = uid(); D.modeles.push(m); } save(); log('Modèle enregistré', m.nom); App.route(); } }], { wide: true });
  },
  /* ---------- Import / export de modèles ---------- */
  CATS: { elections: 'Élections', adhesion: 'Adhésion & relances', reunions: 'Réunions & instances', info: 'Information des collègues', militants: 'Messages aux militants', general: 'Général' },
  exporter(ids) {
    const l = D.modeles.filter(m => !ids || ids.includes(m.id)).map(m => ({ id: m.id, canal: m.canal, cat: m.cat, nom: m.nom, objet: m.objet || '', corps: m.corps }));
    download('modeles_SNETAA-FO_' + todayISO() + '.json', JSON.stringify({ type: 'snetaa-modeles', version: 1, date: nowISO(), modeles: l }, null, 2), 'application/json');
  },
  /* lit le format JSON ou le format texte « === MODELE === » */
  lire(txt) {
    txt = String(txt || '').replace(/^\uFEFF/, '').trim();
    if (/^[\[{]/.test(txt)) {
      const o = jsonSur(txt); const l = Array.isArray(o) ? o : (o.modeles || [o]);
      return l.map(m => ({ id: m.id, canal: m.canal || m.type, cat: m.cat || m.rubrique, nom: m.nom, objet: m.objet, corps: m.corps || m.texte }));
    }
    const l = [];
    txt.split(/^={3,}\s*MOD[EÈ]LE\s*={3,}\s*$/mi).slice(1).forEach(bloc => {
      bloc = bloc.split(/^={3,}\s*FIN\s*={3,}\s*$/mi)[0];
      const i = bloc.search(/^-{3,}\s*$/m); if (i < 0) return;
      const tete = bloc.slice(0, i), corps = bloc.slice(i).replace(/^-{3,}\s*\n?/, '').replace(/\s+$/, '');
      const m = { corps };
      tete.split('\n').forEach(li => { const r = li.match(/^\s*([a-zé]+)\s*:\s*(.*)$/i); if (r) m[norm(r[1]).replace(/ /g, '')] = r[2].trim(); });
      l.push({ id: m.id, canal: m.type || m.canal, cat: m.rubrique || m.cat, nom: m.nom, objet: m.objet, corps });
    });
    return l;
  },
  normaliser(m) {
    const canal = /sms|texto|whats/i.test(m.canal || '') ? 'sms' : 'mail';
    let cat = norm(m.cat || 'general').replace(/ /g, '');
    const alias = { election: 'elections', elections: 'elections', vote: 'elections', adhesion: 'adhesion', adhesions: 'adhesion', cotisation: 'adhesion', reunion: 'reunions', reunions: 'reunions', instance: 'reunions', information: 'info', info: 'info', militant: 'militants', militants: 'militants', general: 'general' };
    cat = alias[cat] || 'general';
    let objet = canal === 'mail' ? String(m.objet || '').trim() : '';
    if (canal === 'mail' && !/^\[SNETAA-FO\]/.test(objet)) objet = '[SNETAA-FO] ' + objet;
    const id = String(m.id || norm(m.nom || 'modele').replace(/ /g, '-')).slice(0, 60);
    return { id, canal, cat, nom: String(m.nom || 'Modèle importé').trim(), objet, corps: String(m.corps || '').replace(/\r\n/g, '\n') };
  },
  inconnues(m) { const ok = new Set(Comm.VARS.map(v => v[0])); return Array.from(new Set(((m.objet || '') + ' ' + m.corps).match(/\{([a-z_]+)\}/g) || [])).map(x => x.slice(1, -1)).filter(x => !ok.has(x)); },
  async importer() {
    const r = await UI.modal('Importer des modèles', `<p class="small">Choisis un fichier de modèles (<code>.json</code> ou <code>.txt</code>) <b>ou</b> colle directement le texte reçu (par exemple préparé par Claude).</p>
      <p><button class="btn sec" onclick="pickFile('.json,.txt').then(f=>f&&readFile(f,'text')).then(t=>{if(t)document.getElementById('im_t').value=t})">Choisir un fichier…</button></p>
      <div class="f"><textarea id="im_t" style="min-height:220px;font-family:monospace;font-size:.8rem" placeholder="=== MODELE ===
nom: …
type: mail
rubrique: elections
objet: [SNETAA-FO] …
---
Bonjour {prenom},
…
=== FIN ==="></textarea></div>`,
      [{ label: 'Annuler', value: null }, { label: 'Analyser', onClick: m => m.querySelector('#im_t').value }], { wide: true });
    if (!r) return;
    let l; try { l = Comm.lire(r).filter(m => m.corps).map(Comm.normaliser); } catch (e) { return UI.toast('Texte illisible : ' + e.message, 'r'); }
    if (!l.length) return UI.toast('Aucun modèle trouvé dans ce texte', 'r');
    Comm._imp = l;
    UI.modal(l.length + ' modèle(s) trouvé(s)', `<div class="tablewrap" style="max-height:55vh"><table><thead><tr><th></th><th>Modèle</th><th>Type</th><th>Rubrique</th><th>Remarques</th></tr></thead><tbody>${l.map((m, i) => {
        const ex = D.modeles.find(x => x.id === m.id); const inc = Comm.inconnues(m); const len = Comm.remplir(m.corps, null).length;
        return `<tr><td><input type="checkbox" class="im_c" data-i="${i}" checked></td><td><b>${esc(m.nom)}</b>${m.objet ? `<div class="small mut">${esc(m.objet)}</div>` : ''}</td><td>${m.canal === 'sms' ? 'SMS' : 'Mail'}</td><td class="small">${esc(Comm.CATS[m.cat])}</td>
          <td class="small">${ex ? '<span class="tag w">remplace « ' + esc(ex.nom) + ' »</span> ' : '<span class="tag ok">nouveau</span> '}${inc.length ? '<span class="tag ko">variables inconnues : ' + esc(inc.join(', ')) + '</span> ' : ''}${m.canal === 'sms' ? len + ' car. (≈ ' + Math.ceil(len / 160) + ' SMS)' : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <label class="chk"><input type="checkbox" id="im_keep"> Garder aussi les anciennes versions (ajouter en copie au lieu de remplacer)</label>`,
      [{ label: 'Annuler', value: null }, { label: 'Importer', onClick: md => {
        const keep = md.querySelector('#im_keep').checked; let n = 0;
        $$('.im_c', md).filter(c => c.checked).forEach(c => { const m = Object.assign({}, Comm._imp[+c.dataset.i]); const i = D.modeles.findIndex(x => x.id === m.id);
          if (i >= 0 && !keep) D.modeles[i] = m; else { if (i >= 0) { m.id = uid(); m.nom += ' (importé)'; } D.modeles.push(m); } n++; });
        save(); log('Modèles importés', n + ' modèle(s)'); UI.toast(n + ' modèle(s) importé(s)', 'g'); App.route(); } }], { wide: true });
  },
  copier(id) { const m = D.modeles.find(x => x.id === id); if (m) copyText((m.objet ? m.objet + '\n\n' : '') + m.corps); },
  dupliquer(id) { const m = D.modeles.find(x => x.id === id); D.modeles.push(Object.assign({}, m, { id: uid(), nom: m.nom + ' (copie)' })); save(); App.route(); },
  async suppr(id) { if (!await UI.confirm('Supprimer ce modèle ?', 'Supprimer')) return; D.modeles = D.modeles.filter(x => x.id !== id); save(); App.route(); },

  /* ---------- Envoi à une sélection ---------- */
  envoyerSelection(ids, canal, modeleId) {
    const ps = ids.map(P.get).filter(Boolean);
    if (!ps.length) return UI.toast('Aucune personne sélectionnée', 'r');
    let mo = modeleId ? D.modeles.find(m => m.id === modeleId) : null;
    if (!canal) canal = mo ? mo.canal : 'mail';
    Comm.st = { ps, canal, mo: mo && mo.canal === canal ? mo.id : (D.modeles.find(m => m.canal === canal) || {}).id };
    Comm.renderEnvoi();
  },
  renderEnvoi() {
    const st = Comm.st, ps = st.ps, mo = D.modeles.find(m => m.id === st.mo) || { objet: '', corps: '' };
    if (st.exclAcad === undefined) st.exclAcad = true;
    const avecMail = ps.filter(p => Comm.adr(p) && !p.emailInvalide), nAcad = st.exclAcad ? ps.filter(p => !p.emailInvalide && !Mails.perso(p) && Mails.toutes(p).length).length : 0, avecTel = ps.filter(p => p.telPortable || isMobile(p.telFixe));
    const cible = st.canal === 'sms' ? avecTel : avecMail;
    const ex = cible[0] || ps[0];
    const html = `${UI.tabs('cmtab', [['mail', `Mail (${avecMail.length})`], ['sms', `SMS (${avecTel.length})`]], st.canal, '(k=>{Comm.st.canal=k;Comm.st.mo=(D.modeles.find(m=>m.canal===k)||{}).id;Comm.renderEnvoi()})')}
      <div class="frow"><div class="f"><label>Modèle</label><select onchange="Comm.st.mo=this.value;Comm.renderEnvoi()">${Object.entries(Comm.cats()).map(([c, l]) => { const ms = D.modeles.filter(m => m.canal === st.canal && (m.cat || 'general') === c); return ms.length ? `<optgroup label="${esc(l)}">${ms.map(m => `<option value="${m.id}" ${m.id === st.mo ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></div></div>
      <p class="small">${plural(ps.length, 'personne')} sélectionnée(s), <b>${cible.length}</b> joignable(s) par ${st.canal === 'sms' ? 'SMS (portable connu)' : 'mail (adresse valide)'}.${ps.length - cible.length ? ` <span class="mut">${ps.length - cible.length} sans ${st.canal === 'sms' ? 'portable' : 'mail valide'}.</span>` : ''}</p>
      ${Pubs.liste().filter(x => x.url && x.categorie !== 'Bulletin d\'adhésion').length ? `<details ${(st.pubs || []).length ? 'open' : ''}><summary><b>Ajouter des liens vers des publications</b> (${(st.pubs || []).length} choisie(s))</summary><div style="max-height:160px;overflow:auto;margin:.4rem 0">${Pubs.liste().filter(x => x.url && x.categorie !== 'Bulletin d\'adhésion').sort((a, b) => (b.epingle ? 1 : 0) - (a.epingle ? 1 : 0) || ((a.date || '') < (b.date || '') ? 1 : -1)).map(x => `<label class="chk"><input type="checkbox" ${(st.pubs || []).includes(x.id) ? 'checked' : ''} onchange="Comm.st.pubs=Comm.st.pubs||[];this.checked?Comm.st.pubs.push('${x.id}'):Comm.st.pubs.splice(Comm.st.pubs.indexOf('${x.id}'),1);Comm.renderEnvoi()"> ${x.epingle ? '📌 ' : ''}${esc(x.titre)} <span class="small mut">${fmtDate(x.date)}</span></label>`).join('')}</div></details>` : ''}
      ${st.canal === 'mail' ? `<label class="chk" style="display:block;margin:.3rem 0"><input type="checkbox" ${st.exclAcad ? 'checked' : ''} onchange="Comm.st.exclAcad=this.checked;Comm.renderEnvoi()"> <b>N'utiliser que les adresses personnelles</b> (jamais d'adresse académique @ac-…fr : interdit pendant les élections)${nAcad ? ` — <span class="mut">${plural(nAcad, 'personne')} écartée(s) : adresse académique seulement</span>` : ''}</label>` : ''}
      <h3>Ce que recevra ${esc(ex ? P.full(ex) : '')}</h3><div id="env_vis" style="background:#eef0f5;padding:12px;border-radius:10px">${Comm.visuel(st.canal, st.canal === 'mail' ? Comm.remplir(mo.objet || '', ex) : '', Comm.corps(ex), ex ? (st.canal === 'sms' ? (ex.telPortable || ex.telFixe || '') : Comm.adr(ex)) : '')}</div>
      <div class="small" style="margin:.3rem 0 0;text-align:right"><a href="#" onclick="Comm.png('#env_vis .visuel','apercu_${st.canal}');return false">⬇ Enregistrer cet aperçu en image</a></div>
      <h3>Envoyer</h3>
      ${st.canal === 'mail' ? `<div class="grid g2"><div><b>Un par un (personnalisé)</b><p class="small mut">Ouvre chaque mail prérempli dans ta messagerie.</p><button class="btn sm" onclick="Comm.unParUn()">Voir la liste</button></div>
        <div><b>Publipostage personnalisé</b><p class="small mut">Fichier CSV pour Thunderbird (extension Mail Merge) : destinataire {{Email}}, objet {{Objet}}, corps {{Texte}}.</p><button class="btn sm" onclick="Comm.csv()">Télécharger le CSV</button></div>
        <div><b>Envoi groupé en copie cachée</b><p class="small mut">Un seul mail, sans personnalisation (le prénom est retiré). Par lots de 50 adresses.</p><button class="btn sm" onclick="Comm.cci()">Préparer les lots</button></div>
        <div><b>Copier les adresses</b><p class="small mut">Pour les coller dans ta messagerie.</p><button class="btn sm sec" onclick="copyText(Comm.st.cible.map(p=>Comm.adr(p)).join(', '))">Copier ${cible.length} adresses</button></div></div>`
        : `<div class="grid g2"><div><b>Un par un depuis le téléphone</b><p class="small mut">Sur mobile, chaque bouton ouvre l'application SMS avec le texte personnalisé.</p><button class="btn sm" onclick="Comm.unParUn()">Voir la liste</button></div>
        <div><b>📲 Préparer pour le téléphone</b><p class="small mut">Prépare ici tous les SMS personnalisés ; tu les envoies ensuite depuis ton téléphone (via la sauvegarde Dropbox).</p><button class="btn sm" onclick="SmsPrep.preparer()">Préparer ${cible.length} SMS</button></div>
        <div><b>Copier numéros et texte</b><p class="small mut">Pour un envoi groupé depuis ton téléphone ou un service d'envoi de SMS.</p><button class="btn sm sec" onclick="copyText(Comm.st.cible.map(p=>p.telPortable||p.telFixe).join(', '))">Copier les numéros</button> <button class="btn sm sec" onclick="Comm.csv()">CSV personnalisé</button></div></div>`}`;
    Comm.st.cible = cible;
    UI.modal('Envoyer un ' + (st.canal === 'sms' ? 'SMS' : 'mail') + ' type', html, [{ label: 'Fermer' }, { label: '✓ Noter l\'envoi dans les fiches', onClick: () => { Comm.noter(); } }], { wide: true, nofocus: true });
  },
  adr(p) { return Comm.st && Comm.st.exclAcad === false ? (p.email || Mails.toutes(p)[0] || '') : Mails.perso(p); },
  lien(p) {
    const mo = D.modeles.find(m => m.id === Comm.st.mo) || {};
    if (Comm.st.canal === 'sms') { const t = phoneIntl(p.telPortable || p.telFixe); return 'sms:' + t + (/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(Comm.corps(p)); }
    return mailto(Comm.adr(p), Comm.remplir(mo.objet, p), Comm.corps(p));
  },
  unParUn() {
    Comm.memoriser('un par un');
    const l = Comm.st.cible;
    UI.modal('Envoi un par un', `<div class="tablewrap" style="max-height:60vh"><table><tbody>${l.map((p, i) => `<tr><td><b>${esc(P.full(p))}</b><div class="small mut">${esc(Comm.st.canal === 'sms' ? (p.telPortable || p.telFixe) : Comm.adr(p))}</div></td><td class="right"><a class="btn sm" href="${esc(Comm.lien(p))}" target="_blank" rel="noopener" onclick="Comm.noter(['${p.id}']);this.textContent='✓ envoyé';this.classList.add('ok')">${Comm.st.canal === 'sms' ? 'SMS' : 'Mail'}</a></td></tr>`).join('')}</tbody></table></div>`, [{ label: 'Fermer' }], { wide: true });
  },
  csv() {
    Comm.memoriser('publipostage CSV');
    const mo = D.modeles.find(m => m.id === Comm.st.mo) || {};
    exportCSV((Comm.st.canal === 'sms' ? 'sms_' : 'publipostage_') + todayISO() + '.csv', Comm.st.cible.map(p => Comm.st.canal === 'sms' ? { Telephone: phoneIntl(p.telPortable || p.telFixe), Prenom: p.prenom, Nom: p.nom, Texte: Comm.corps(p) } : { Email: Comm.adr(p), Prenom: p.prenom, Nom: p.nom, Objet: Comm.remplir(mo.objet, p), Texte: Comm.corps(p) }), ',');
  },
  cci() {
    Comm.memoriser('copie cachée');
    const mo = D.modeles.find(m => m.id === Comm.st.mo) || {}; const l = Comm.st.cible.map(p => Comm.adr(p));
    const neutre = t => Comm.remplir(t, null).replace(/Bonjour\s*,/g, 'Bonjour,').replace(/\{\w+\}/g, '');
    const lots = []; for (let i = 0; i < l.length; i += 50) lots.push(l.slice(i, i + 50));
    UI.modal('Envoi groupé (copie cachée)', `<p class="small">Le mail est adressé à toi-même (${esc(D.meta.syndicat.mail)}) avec les destinataires en copie cachée.</p>${lots.map((lot, i) => `<p><a class="btn sm" target="_blank" rel="noopener" href="${esc(mailto(D.meta.syndicat.mail, neutre(mo.objet), neutre(Comm.corps(null)), '', lot.join(',')))}">Lot ${i + 1} (${lot.length} adresses)</a> <button class="btn sm sec" onclick="copyText(${JSON.stringify(lot.join(', ')).replace(/"/g, '&quot;')})">Copier les adresses</button></p>`).join('')}`, [{ label: 'Fermer' }]);
  },
  /* ---------- envois préparés à confirmer : on retrouve la liste exacte des destinataires ---------- */
  aNoter() { return (D.envoisANoter = D.envoisANoter || []); },
  memoriser(mode) {
    const st = Comm.st, mo = D.modeles.find(m => m.id === st.mo) || {}, ids = (st.cible || []).map(p => p.id); if (!ids.length) return;
    const l = Comm.aNoter(), cle = st.canal + '|' + (mo.id || '') + '|' + ids.slice().sort().join(',');
    const ex = l.find(e => !e.note && e.cle === cle);
    if (ex) { ex.date = nowISO(); ex.mode = mode; } else l.unshift({ id: uid(), cle, date: nowISO(), canal: st.canal, modele: mo.id || '', nom: mo.nom || '', ids, pubs: (st.pubs || []).slice(), mode, note: '' });
    if (l.length > 40) l.length = 40; save();
  },
  noterLot(id) {
    const e = Comm.aNoter().find(x => x.id === id); if (!e) return;
    const ids = e.ids.filter(i => P.get(i));
    Comm.st = { ps: [], canal: e.canal, mo: e.modele, pubs: e.pubs || [], exclAcad: true };
    Comm.noter(ids); e.note = nowISO(); save();
    UI.toast('Envoi noté dans ' + plural(ids.length, 'fiche'), 'g'); App.route();
  },
  retirerLot(id) { D.envoisANoter = Comm.aNoter().filter(e => e.id !== id); save(); App.route(); },
  voirLot(id) {
    const e = Comm.aNoter().find(x => x.id === id); if (!e) return; const ps = e.ids.map(P.get).filter(Boolean);
    UI.modal(e.nom || 'Envoi', `<p class="small">${e.canal === 'sms' ? 'SMS' : 'Mail'} préparé le ${fmtDT(e.date)} (${esc(e.mode)}) pour ${plural(ps.length, 'personne')} :</p><div style="max-height:55vh;overflow:auto">${ps.map(p => `<div class="small" style="padding:.15rem 0;border-bottom:1px solid #eee"><b>${esc(P.full(p))}</b> <span class="mut">${esc(e.canal === 'sms' ? (p.telPortable || p.telFixe || '') : Mails.perso(p) || p.email || '')}</span></div>`).join('')}</div>`,
      [{ label: 'Fermer' }, ...(e.note ? [] : [{ label: '✓ Noter comme envoyé', onClick: () => { Comm.noterLot(id); } }]), { label: 'Renvoyer à cette liste', onClick: () => { setTimeout(() => Comm.envoyerSelection(ps.map(p => p.id), e.canal, e.modele), 50); } }]);
  },
  blocANoter() {
    const l = Comm.aNoter().filter(e => !e.note), faits = Comm.aNoter().filter(e => e.note).slice(0, 5);
    if (!l.length && !faits.length) return '';
    return `<div class="card" style="border-left:4px solid #E86800"><h3 style="margin-top:0">📋 Envois préparés ${l.length ? `<span class="tag w">${l.length} à confirmer</span>` : ''}</h3>
      ${l.length ? '<p class="small mut" style="margin-top:-.3rem">La liste exacte des destinataires est gardée. Une fois les mails ou SMS réellement partis, clique « Noter comme envoyé ».</p>' : ''}
      ${[...l, ...faits].map(e => `<div style="display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;padding:.35rem 0;border-top:1px solid #eee"><div style="flex:1 1 220px;min-width:0"><b>${e.canal === 'sms' ? '📱' : '✉'} ${esc(e.nom || 'Message libre')}</b><div class="small mut">${fmtDT(e.date)} · ${plural(e.ids.length, 'personne')} · ${esc(e.mode)}${e.note ? ' · ✓ noté le ' + fmtDT(e.note) : ''}</div></div>
        <button class="btn sm ghost" onclick="Comm.voirLot('${e.id}')">Voir la liste</button>${e.note ? '' : ` <button class="btn sm" onclick="Comm.noterLot('${e.id}')">✓ Noter comme envoyé</button> <button class="btn sm ghost" title="Retirer sans noter" onclick="Comm.retirerLot('${e.id}')">✕</button>`}</div>`).join('')}</div>`;
  },
  /* noter un envoi à partir du fichier CSV de publipostage déjà utilisé */
  async noterCSV() {
    const f = await pickFile('.csv,.txt'); if (!f) return;
    let rows; try { const sh = await readSheetFile(f); rows = sh[Object.keys(sh)[0]] || []; } catch (e) { return UI.toast('Fichier illisible', 'r'); }
    const h = (rows[0] || []).map(x => norm(String(x))), ie = h.indexOf('email'), it = h.indexOf('telephone'), io = h.indexOf('objet');
    if (ie < 0 && it < 0) return UI.toast('Colonne « Email » ou « Telephone » introuvable', 'r');
    const canal = ie >= 0 ? 'mail' : 'sms', vis = P.visibles(), ok = new Set(), ko = [];
    const tel = v => String(v || '').replace(/\D/g, '').replace(/^33/, '0').slice(-9);
    rows.slice(1).forEach(r => {
      const v = String(r[canal === 'mail' ? ie : it] || '').trim(); if (!v) return;
      const p = canal === 'mail' ? vis.find(x => Mails.toutes(x).some(m => m.toLowerCase() === v.toLowerCase())) : vis.find(x => [x.telPortable, x.telFixe].some(t => t && tel(t) === tel(v)));
      p ? ok.add(p.id) : ko.push(v);
    });
    const obj = io >= 0 ? String((rows[1] || [])[io] || '') : '';
    const cands = D.modeles.filter(m => m.canal === canal), devine = cands.find(m => m.objet && obj && norm(obj).startsWith(norm(Comm.remplir(m.objet, null)).replace(/\{\w+\}/g, '').slice(0, 25))) || {};
    UI.modal('Noter un envoi depuis le fichier', `<p><b>${plural(ok.size, 'personne')}</b> reconnue(s) dans le fichier ${esc(f.name)}.${ko.length ? `<br><span class="small mut">${ko.length} non trouvée(s) : ${esc(ko.slice(0, 10).join(', '))}${ko.length > 10 ? '…' : ''}</span>` : ''}</p>
      <div class="f"><label>Modèle utilisé</label><select id="nc_m">${UI.opts(cands.map(m => [m.id, m.nom]), devine.id || '', '— Message libre —')}</select></div>`,
      [{ label: 'Annuler' }, { label: '✓ Noter comme envoyé', onClick: m => {
        const mo = D.modeles.find(x => x.id === m.querySelector('#nc_m').value) || {};
        const e = { id: uid(), cle: '', date: nowISO(), canal, modele: mo.id || '', nom: mo.nom || 'Message libre', ids: Array.from(ok), pubs: [], mode: 'fichier ' + f.name, note: '' };
        Comm.aNoter().unshift(e); Comm.noterLot(e.id);
      } }]);
  },
  noter(ids) {
    const mo = D.modeles.find(m => m.id === Comm.st.mo) || {}; const l = ids ? ids.map(P.get) : Comm.st.cible;
    l.forEach(p => {
      p.messages.push({ id: uid(), canal: Comm.st.canal, sens: 'envoye', date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16), de: Comm.st.canal === 'sms' ? (p.telPortable || p.telFixe) : p.email, objet: 'Modèle : ' + (mo.nom || ''), contenu: Comm.corps(p), par: ME.id });
      if (mo.cat === 'elections') p.vote.contacts.push({ id: uid(), date: todayISO(), canal: Comm.st.canal, resultat: (Comm.st.canal === 'sms' ? 'SMS' : 'Mail') + ' type envoyé : ' + mo.nom, par: ME.id });
      P.touch(p);
    });
    log('Envoi ' + Comm.st.canal, (mo.nom || '') + ' → ' + plural(l.length, 'personne'));
    if (!ids) UI.toast('Envoi noté dans ' + plural(l.length, 'fiche'), 'g');
  }
};
App.routes.modeles = () => Comm.page();
