/* =========================================================
   Communication : mails et SMS types, envois
   ========================================================= */
'use strict';
const Comm = {
  VARS: [['prenom', 'Prénom'], ['scrutins_manquants', 'Scrutin(s) pas encore voté(s)'], ['nom', 'Nom'], ['civilite', 'Civilité'], ['etablissement', 'Établissement'], ['discipline', 'Discipline'], ['militant', 'Militant référent'], ['militant_tel', 'Tél. du militant'], ['date_debut', 'Début du vote'], ['lien_vote', 'Lien du guide de vote FNEC FP-FO'], ['date_fin', 'Fin du vote'], ['jours_restants', 'Jours restants'], ['periode', 'Période de cotisation'], ['tel_syndicat', 'Tél. syndicat'], ['mail_contact', 'Courriel institutionnel / questions sensibles (contact@)'], ['mail_syndicat', 'Mail syndicat'], ['signature', 'Signature'], ['bloc_maj', 'Bloc « vos informations »'], ['delegue', 'Délégué S1 de l\'établissement'], ['delegue_tel', 'Tél. du délégué S1'], ['montant_cotisation', 'Montant de cotisation'], ['cout_reel', 'Coût après crédit d\'impôt'], ['bulletin_adhesion', 'Lien du bulletin d\'adhésion'], ['publications', 'Publications épinglées'], ['journal', 'Dernier numéro de La Lettre (titre + lien)']],
  /* tout message de la catégorie « elections » contient le lien du guide de vote */
  SANS_GUIDE: ['mail-v26-merci'], // messages d'après le vote : pas de guide
  avecLienVote(m) {
    if (!m || m.cat !== 'elections' || Comm.SANS_GUIDE.includes(m.id) || /\{lien_vote\}/.test(m.corps || '')) return m;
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
      m("vote-importance", "mail", "elections", "Élections : pourquoi voter FO (vous)", "[SNETAA-FO] Élections professionnelles : le vote est ouvert, votre voix compte", "Bonjour {prenom},\n\nLe vote des élections professionnelles est ouvert depuis le {date_debut} et se termine le {date_fin} à 17 h. Nous élisons nos représentants dans les instances qui pèsent sur nos carrières : mutations, avancement, conditions de travail, défense des collègues.\n\nCes élections fixent la représentativité de chaque syndicat pour quatre ans, et donc sa capacité à vous défendre face au ministère et au rectorat.\n\nVoter FNEC FP-FO, la fédération du SNETAA-FO, c'est soutenir un syndicat libre et indépendant, qui défend la voie professionnelle, le statut des PLP et chaque collègue qui en a besoin.\n\nSi vous n'avez pas encore voté, quelques minutes suffisent, par internet. Votez FNEC FP-FO à chacun de vos scrutins.\n\nUne difficulté ? Écrivez-nous à {mail_syndicat} ou appelez {militant} au {militant_tel} : nous vous aidons.\n\nBien syndicalement,\n\n{signature}"),
      m("vote-importance-tu", "mail", "elections", "Élections : pourquoi voter FO (tu)", "[SNETAA-FO] Élections professionnelles : le vote est ouvert, ta voix compte", "Bonjour {prenom},\n\nLe vote des élections professionnelles est ouvert depuis le {date_debut} et se termine le {date_fin} à 17 h. On élit nos représentants pour quatre ans dans les instances qui pèsent sur nos carrières : mutations, avancement, conditions de travail, défense des collègues.\n\nVoter FNEC FP-FO, la fédération du SNETAA-FO, c'est soutenir un syndicat libre et indépendant, qui défend la voie pro, le statut des PLP et chaque collègue qui en a besoin.\n\nSi tu n'as pas encore voté, ça prend quelques minutes, par internet. Vote FNEC FP-FO à chacun de tes scrutins.\n\nUn souci pour te connecter ? Écris-nous à {mail_syndicat} ou appelle {militant} au {militant_tel}, on t'aide.\n\nBien syndicalement,\n\n{signature}"),
      m("vote-aide", "mail", "elections", "Le SNETAA-FO peut vous aider (vous)", "[SNETAA-FO] Une question, une difficulté ? Nous sommes là", "Bonjour {prenom},\n\nMutation, carrière, rendez-vous de carrière, conflit, santé, temps partiel, retraite… Le SNETAA-FO accompagne chaque collègue qui le sollicite, adhérent ou non.\n\nPour nous joindre : écrivez-nous de préférence à {mail_syndicat} en indiquant vos nom, prénom, discipline, établissement et numéro de téléphone. Nous vous rappellerons rapidement. En cas d'urgence : {tel_syndicat}.\n\nLe vote des élections professionnelles est ouvert jusqu'au {date_fin} à 17 h : pour que nous puissions continuer à vous défendre, votez et faites voter FNEC FP-FO !\n\nBien syndicalement,\n\n{signature}"),
      m("vote-aide-tu", "mail", "elections", "Le SNETAA-FO peut vous aider (tu)", "[SNETAA-FO] Une question, une difficulté ? On est là", "Bonjour {prenom},\n\nMutation, carrière, rendez-vous de carrière, conflit, santé, temps partiel, retraite… Le SNETAA-FO accompagne chaque collègue qui le sollicite, adhérent ou non.\n\nPour nous joindre : écris-nous de préférence à {mail_syndicat} en indiquant ton nom, ta discipline, ton établissement et ton numéro de téléphone. On te rappelle rapidement. En cas d'urgence : {tel_syndicat}.\n\nLe vote des élections professionnelles est ouvert jusqu'au {date_fin} à 17 h : pour qu'on puisse continuer à défendre les collègues, vote et fais voter FNEC FP-FO !\n\nBien syndicalement,\n\n{signature}"),
      m("vote-ouvert", "mail", "elections", "Le vote est ouvert (vous)", "[SNETAA-FO] Le vote est ouvert jusqu'au {date_fin} à 17 h", "Bonjour {prenom},\n\nLe vote électronique des élections professionnelles a commencé le {date_debut} et reste ouvert jusqu'au {date_fin} à 17 h. Cela ne prend que quelques minutes depuis votre espace électeur.\n\nIdentifiants perdus, code de vote introuvable ? Contactez-nous, nous vous aidons.\n\nVotez et faites voter FNEC FP-FO, la fédération du SNETAA-FO, à chacun de vos scrutins !\n\nBien syndicalement,\n\n{signature}"),
      m("vote-ouvert-tu", "mail", "elections", "Le vote est ouvert (tu)", "[SNETAA-FO] Le vote est ouvert jusqu'au {date_fin} à 17 h", "Bonjour {prenom},\n\nLe vote électronique des élections professionnelles a commencé le {date_debut} et reste ouvert jusqu'au {date_fin} à 17 h. Ça prend quelques minutes depuis ton espace électeur.\n\nIdentifiants perdus, code de vote introuvable ? Contacte-nous, on t'aide.\n\nVote et fais voter FNEC FP-FO, la fédération du SNETAA-FO, à chacun de tes scrutins !\n\nBien syndicalement,\n\n{signature}"),
      m("relance-vote", "mail", "elections", "Relance : il reste quelques jours (vous)", "[SNETAA-FO] Plus que {jours_restants} jour(s) pour voter", "Bonjour {prenom},\n\nLe vote est ouvert depuis le {date_debut} et se termine le {date_fin} à 17 h. Si vous n'avez pas encore voté, il est encore temps : chaque voix compte pour que Force Ouvrière continue de vous représenter et de vous défendre.\n\nPensez à voter à tous vos scrutins : FNEC FP-FO à chaque fois.\n\nBesoin d'aide (identifiants, code de vote, connexion) ? Répondez simplement à ce mail ou appelez {militant} au {militant_tel}.\n\nBien syndicalement,\n\n{signature}"),
      m("relance-vote-tu", "mail", "elections", "Relance : il reste quelques jours (tu)", "[SNETAA-FO] Plus que {jours_restants} jour(s) pour voter", "Bonjour {prenom},\n\nLe vote est ouvert depuis le {date_debut} et se termine le {date_fin} à 17 h. Si tu n'as pas encore voté, il est encore temps : chaque voix compte pour que Force Ouvrière continue de représenter et de défendre les collègues.\n\nPense à voter à tous tes scrutins : FNEC FP-FO à chaque fois.\n\nBesoin d'aide (identifiants, code de vote, connexion) ? Réponds à ce mail ou appelle {militant} au {militant_tel}.\n\nBien syndicalement,\n\n{signature}"),
      m("sms-vote", "sms", "elections", "SMS : votez FO (vous)", "", "{prenom}, le vote des élections pro est ouvert jusqu'au {date_fin} (17h) : chaque voix compte. Votez FNEC FP-FO à tous vos scrutins ! Besoin d'aide ? {militant} {militant_tel}"),
      m("sms-vote-tu", "sms", "elections", "SMS : votez FO (tu)", "", "{prenom}, le vote des élections pro est ouvert jusqu'au {date_fin} (17h) : chaque voix compte. Vote FNEC FP-FO à tous tes scrutins ! Besoin d'aide ? {militant} {militant_tel}"),
      m("sms-ouvert", "sms", "elections", "SMS : vote ouvert (vous)", "", "{prenom}, le vote est ouvert depuis le {date_debut} et jusqu'au {date_fin} (17h). Votez FNEC FP-FO ! Un souci de connexion ? Appelez-moi : {militant} {militant_tel}"),
      m("sms-ouvert-tu", "sms", "elections", "SMS : vote ouvert (tu)", "", "{prenom}, le vote est ouvert depuis le {date_debut} et jusqu'au {date_fin} (17h). Vote FNEC FP-FO ! Un souci de connexion ? Appelle-moi : {militant} {militant_tel}"),
      m("sms-relance", "sms", "elections", "SMS : relance non votant (vous)", "", "{prenom}, plus que {jours_restants} jour(s) pour voter aux élections pro (fin le {date_fin} à 17h). Votre voix compte : votez FNEC FP-FO à tous vos scrutins ! Aide : {militant_tel}"),
      m("sms-relance-tu", "sms", "elections", "SMS : relance non votant (tu)", "", "{prenom}, plus que {jours_restants} jour(s) pour voter aux élections pro (fin le {date_fin} à 17h). Ta voix compte : vote FNEC FP-FO à tous tes scrutins ! Aide : {militant_tel}"),
      m("sms-v26-guide", "sms", "elections", "SMS 2026 : guide de vote (lien) (vous)", "", "{prenom}, le vote des élections pro est ouvert jusqu'au jeudi 10 décembre (17h) : votez FNEC FP-FO, la fédération du SNETAA-FO ! Toutes les étapes pour voter, en images : {lien_vote} Besoin d'aide ? {militant} {militant_tel}"),
      m("sms-v26-guide-tu", "sms", "elections", "SMS 2026 : guide de vote (lien) (tu)", "", "{prenom}, le vote des élections pro est ouvert jusqu'au jeudi 10 décembre (17h) : vote FNEC FP-FO, la fédération du SNETAA-FO ! Toutes les étapes pour voter, en images : {lien_vote} Besoin d'aide ? {militant} {militant_tel}"),
      m("sms-v26-etapes", "sms", "elections", "SMS 2026 : voter en 3 étapes (vous)", "", "{prenom}, le vote est ouvert jusqu'au 10/12 (17h). 1) Ouvrez votre espace électeur (adresse mail académique + mot de passe). 2) Récupérez votre code de vote dans votre espace ENSAP. 3) Cliquez « Je vote », saisissez le code et choisissez FNEC FP-FO à CHAQUE scrutin. Guide : {lien_vote} SNETAA-FO"),
      m("sms-v26-etapes-tu", "sms", "elections", "SMS 2026 : voter en 3 étapes (tu)", "", "{prenom}, le vote est ouvert jusqu'au 10/12 (17h). 1) Ouvre ton espace électeur (adresse mail académique + mot de passe). 2) Récupère ton code de vote dans ton espace ENSAP. 3) Clique « Je vote », saisis le code et choisis FNEC FP-FO à CHAQUE scrutin. Guide : {lien_vote} {militant}"),
      m("sms-v26-scrutins", "sms", "elections", "SMS 2026 : voter à tous ses scrutins (vous)", "", "{prenom}, vous avez plusieurs votes : CSA ministériel, CSA académique et CAP (titulaires) ou CCP (contractuels). À chaque scrutin, choisissez FNEC FP-FO. Un vote oublié = une voix perdue ! Vote ouvert jusqu'au 10/12 (17h). Guide : {lien_vote}"),
      m("sms-v26-scrutins-tu", "sms", "elections", "SMS 2026 : voter à tous ses scrutins (tu)", "", "{prenom}, tu as plusieurs votes : CSA ministériel, CSA académique et CAP (titulaires) ou CCP (contractuels). À chaque scrutin, choisis FNEC FP-FO. Un vote oublié = une voix perdue ! Vote ouvert jusqu'au 10/12 (17h). Guide : {lien_vote}"),
      m("sms-v26-aide", "sms", "elections", "SMS 2026 : problème de connexion (vous)", "", "{prenom}, mot de passe de l'espace électeur oublié ? Bouton « Mot de passe oublié » : un lien arrive sur votre messagerie académique. Pas d'accès ENSAP (contractuel, AED, AESH) ? Le code de vote s'obtient via FranceConnect dans l'espace électeur. Tout est ici : {lien_vote} Aide : {militant_tel}"),
      m("sms-v26-aide-tu", "sms", "elections", "SMS 2026 : problème de connexion (tu)", "", "{prenom}, mot de passe de l'espace électeur oublié ? Bouton « Mot de passe oublié » : un lien arrive sur ta messagerie académique. Pas d'accès ENSAP (contractuel, AED, AESH) ? Le code de vote s'obtient via FranceConnect dans l'espace électeur. Tout est ici : {lien_vote} Aide : {militant_tel}"),
      m("sms-v26-manque-vous", "sms", "elections", "SMS 2026 : il reste un scrutin (vous)", "", "{prenom}, merci d'avoir déjà voté ! Il vous reste un vote à faire : {scrutins_manquants}. Reconnectez-vous au portail avec les mêmes identifiants, 2 minutes : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil FNEC FP-FO jusqu'au 10/12 (17h). Guide : {lien_vote} SNETAA-FO"),
      m("sms-v26-manque", "sms", "elections", "SMS 2026 : il reste un scrutin (tu)", "", "{prenom}, merci d'avoir déjà voté ! Il te reste un vote à faire : {scrutins_manquants}. Reconnecte-toi au portail avec les mêmes identifiants, 2 minutes : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil FNEC FP-FO jusqu'au 10/12 (17h). Guide : {lien_vote} {militant}"),
      m("sms-v26-dernier", "sms", "elections", "SMS 2026 : dernier jour (vous)", "", "{prenom}, DERNIER JOUR : le vote ferme aujourd'hui à 17h. 5 minutes suffisent : espace électeur, code de vote, FNEC FP-FO à chaque scrutin. Guide : {lien_vote} Aide : {militant_tel}"),
      m("sms-v26-dernier-tu", "sms", "elections", "SMS 2026 : dernier jour (tu)", "", "{prenom}, DERNIER JOUR : le vote ferme aujourd'hui à 17h. 5 minutes suffisent : espace électeur, code de vote, FNEC FP-FO à chaque scrutin. Guide : {lien_vote} Je reste joignable : {militant_tel}"),
      m("mail-v26-guide", "mail", "elections", "Mail 2026 : comment voter FNEC FP-FO (vous)", "[SNETAA-FO] Le vote est ouvert jusqu'au 10 décembre : comment voter FNEC FP-FO", "Bonjour {prenom},\n\nLe vote des élections professionnelles a commencé le jeudi 3 décembre et reste ouvert jusqu'au jeudi 10 décembre 2026 à 17 h, uniquement par internet. Si vous n'avez pas encore voté, voici comment faire.\n\n1. Ouvrez votre espace électeur : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil\nIdentifiant : votre adresse mail académique ; mot de passe : celui que vous avez créé (sinon, « Mot de passe oublié »).\n2. Récupérez votre code de vote dans votre espace ENSAP (ensap.gouv.fr). Sans accès ENSAP (contractuels, AED, AESH) : code via FranceConnect dans l'espace électeur.\n3. Cliquez sur « Je vote », saisissez votre code de vote et choisissez la liste FNEC FP-FO, la fédération du SNETAA-FO.\n\nAttention : vous avez plusieurs scrutins (CSA ministériel, CSA académique, CAP ou CCP). Votez FNEC FP-FO à chacun d'eux.\n\nLe guide illustré, étape par étape : {lien_vote}\n\nUne difficulté ? Appelez {militant} au {militant_tel}, nous vous aidons.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-guide-tu", "mail", "elections", "Mail 2026 : comment voter FNEC FP-FO (tu)", "[SNETAA-FO] Le vote est ouvert jusqu'au 10 décembre : comment voter FNEC FP-FO", "Bonjour {prenom},\n\nLe vote des élections professionnelles a commencé le jeudi 3 décembre et reste ouvert jusqu'au jeudi 10 décembre 2026 à 17 h, uniquement par internet. Si tu n'as pas encore voté, voici comment faire.\n\n1. Ouvre ton espace électeur : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil\nIdentifiant : ton adresse mail académique ; mot de passe : celui que tu as créé (sinon, « Mot de passe oublié »).\n2. Récupère ton code de vote dans ton espace ENSAP (ensap.gouv.fr). Sans accès ENSAP (contractuels, AED, AESH) : code via FranceConnect dans l'espace électeur.\n3. Clique sur « Je vote », saisis ton code de vote et choisis la liste FNEC FP-FO, la fédération du SNETAA-FO.\n\nAttention : tu as plusieurs scrutins (CSA ministériel, CSA académique, CAP ou CCP). Vote FNEC FP-FO à chacun d'eux.\n\nLe guide illustré, étape par étape : {lien_vote}\n\nUne difficulté ? Appelle {militant} au {militant_tel}, on t'aide.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-retr", "mail", "elections", "Mail 2026 retraités : faites voter FO autour de vous (vous)", "[SNETAA-FO] Le vote est ouvert jusqu'au 10 décembre : nous comptons sur vous !", "Bonjour {prenom},\n\nRetraité·e, vous ne votez plus aux élections professionnelles, mais vous restez une voix précieuse du SNETAA-FO.\n\nLe vote a commencé le jeudi 3 décembre et se termine le jeudi 10 décembre 2026 à 17 h. Vos anciens collègues, vos amis ou vos proches qui travaillent dans l'Éducation nationale (enseignants, CPE, AESH, AED, administratifs…) élisent leurs représentants pour quatre ans. Le résultat pèsera sur leurs mutations, leurs carrières, leurs conditions de travail… et sur la défense de la voie professionnelle.\n\nNous vous demandons un petit geste militant : appelez, écrivez ou parlez à 2 ou 3 personnes de votre entourage et demandez-leur de voter FNEC FP-FO, la fédération du SNETAA-FO, à tous leurs scrutins, s'ils ne l'ont pas encore fait.\n\nVous pouvez simplement leur transmettre ce lien, qui explique pas à pas comment voter : {lien_vote}\n\nUn collègue bloqué ? Qu'il nous appelle au {tel_syndicat} : nous l'aidons.\n\nMerci pour votre fidélité et votre soutien.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-retr-tu", "mail", "elections", "Mail 2026 retraités : faites voter FO autour de vous (tu)", "[SNETAA-FO] Le vote est ouvert jusqu'au 10 décembre : on compte sur toi !", "Bonjour {prenom},\n\nÀ la retraite, tu ne votes plus aux élections professionnelles, mais tu restes une voix précieuse du SNETAA-FO.\n\nLe vote a commencé le jeudi 3 décembre et se termine le jeudi 10 décembre 2026 à 17 h. Tes anciens collègues, tes amis ou tes proches qui travaillent dans l'Éducation nationale (enseignants, CPE, AESH, AED, administratifs…) élisent leurs représentants pour quatre ans. Le résultat pèsera sur leurs mutations, leurs carrières, leurs conditions de travail… et sur la défense de la voie pro.\n\nUn petit geste militant : appelle, écris ou parle à 2 ou 3 personnes de ton entourage et demande-leur de voter FNEC FP-FO, la fédération du SNETAA-FO, à tous leurs scrutins, s'ils ne l'ont pas encore fait.\n\nTu peux simplement leur transmettre ce lien, qui explique pas à pas comment voter : {lien_vote}\n\nUn collègue bloqué ? Qu'il nous appelle au {tel_syndicat} : on l'aide.\n\nMerci pour ta fidélité et ton soutien.\n\nBien syndicalement,\n\n{signature}"),
      m("sms-v26-service-vous", "sms", "elections", "SMS 2026 : un service (vous)", "", "Bonjour {prenom} ! Un service : le vote des élections pro de l'Éducation nationale est ouvert jusqu'au jeudi 10/12 (17h). Votez FO à tous vos scrutins s'il vous plaît, cela compte beaucoup. Votre espace électeur : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil Merci ! {militant}\nN'hésitez pas à en parler à vos collègues et à vos proches de l'Éducation nationale : demandez à 2 ou 3 d'entre eux de voter FNEC FP-FO (la fédération du SNETAA-FO) et transmettez-leur ce mode d'emploi : {lien_vote}"),
      m("sms-v26-service", "sms", "elections", "SMS 2026 : un service (tu)", "", "Salut {prenom} ! Un service : le vote des élections pro de l'Éducation nationale est ouvert jusqu'au jeudi 10/12 (17h). Vote FO sur tous tes scrutins stp, ça compte beaucoup. Ton espace électeur : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil Merci ! {militant}\nN'hésite pas à en parler à tes collègues et à tes proches de l'Éducation nationale ! Demande à 2 ou 3 d'entre eux de voter FNEC FP-FO (la fédération du SNETAA-FO) et transmets-leur ce mode d'emploi : {lien_vote}"),
      m("sms-v26-correctif-vous", "sms", "elections", "SMS 2026 : correctif du lien (vous)", "", "{prenom}, toutes nos excuses : le lien du portail des élections de notre SMS du 2 décembre était erroné. Le bon : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil Vote jusqu'au 10/12 (17h), FNEC FP-FO à tous vos scrutins. Guide : {lien_vote} Nous comptons vraiment sur vous pour voter et faire voter autour de vous ! SNETAA-FO"),
      m("sms-v26-correctif", "sms", "elections", "SMS 2026 : correctif du lien (tu)", "", "{prenom}, toutes nos excuses : le lien du portail des élections de notre SMS du 2 décembre était faux. Le bon : https://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil Vote jusqu'au 10/12 (17h), FNEC FP-FO à tous tes scrutins. Guide : {lien_vote} On compte vraiment sur toi pour voter et faire voter autour de toi ! {militant}"),
      m("mail-v26-correctif", "mail", "elections", "Mail 2026 : correctif du lien du portail (vous)", "[SNETAA-FO] Correctif : le bon lien pour voter aux élections professionnelles", "Bonjour {prenom},\n\nLe lien vers le portail des élections que nous vous avons envoyé précédemment était erroné. Toutes nos excuses pour ce désagrément.\n\nVoici la bonne adresse pour accéder à votre espace électeur :\nhttps://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil\n\nLe guide pour voter, étape par étape, a lui aussi été corrigé : {lien_vote}\n\nLe vote est ouvert jusqu'au jeudi 10 décembre 2026 à 17 h. À chacun de vos scrutins, votez FNEC FP-FO, la fédération du SNETAA-FO.\n\nUne difficulté pour vous connecter ? Appelez {militant} au {militant_tel}, nous vous aidons.\n\nMerci de votre compréhension et de votre soutien.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-correctif-tu", "mail", "elections", "Mail 2026 : correctif du lien du portail (tu)", "[SNETAA-FO] Correctif : le bon lien pour voter aux élections professionnelles", "Bonjour {prenom},\n\nLe lien vers le portail des élections qu'on t'a envoyé précédemment était faux. Toutes nos excuses !\n\nVoici la bonne adresse pour accéder à ton espace électeur :\nhttps://electionspro2026.education-superieur-recherche-jeunesse-sports.gouv.fr/portail/accueil\n\nLe guide pour voter, étape par étape, a lui aussi été corrigé : {lien_vote}\n\nLe vote est ouvert jusqu'au jeudi 10 décembre 2026 à 17 h. À chacun de tes scrutins, vote FNEC FP-FO, la fédération du SNETAA-FO.\n\nUn souci pour te connecter ? Appelle {militant} au {militant_tel}, on t'aide.\n\nMerci de ta compréhension et de ton soutien.\n\nBien syndicalement,\n\n{signature}"),
      m("sms-v26-retr", "sms", "elections", "SMS 2026 retraités : faites voter FO (vous)", "", "{prenom}, le vote des élections pro est ouvert jusqu'au 10 décembre (17h) : vous ne votez plus, mais vos anciens collègues et vos proches de l'Éducation nationale, oui ! Demandez à 2 ou 3 d'entre eux de voter FNEC FP-FO (la fédération du SNETAA-FO) et transmettez-leur ce mode d'emploi : {lien_vote} Merci ! SNETAA-FO"),
      m("sms-v26-retr-tu", "sms", "elections", "SMS 2026 retraités : faites voter FO (tu)", "", "{prenom}, le vote des élections pro est ouvert jusqu'au 10 décembre (17h) : tu ne votes plus, mais tes anciens collègues et tes proches de l'Éducation nationale, oui ! Demande à 2 ou 3 d'entre eux de voter FNEC FP-FO (la fédération du SNETAA-FO) et transmets-leur ce mode d'emploi : {lien_vote} Merci ! {militant}"),
      m("sms-v26-retr-relance", "sms", "elections", "SMS 2026 retraités : relance de fin de vote (vous)", "", "{prenom}, le vote ferme le jeudi 10 décembre à 17h. Avez-vous pu convaincre un ancien collègue ou un proche de voter FNEC FP-FO ? Il reste quelques jours, chaque voix compte ! Guide à transférer : {lien_vote} Merci, SNETAA-FO"),
      m("sms-v26-retr-relance-tu", "sms", "elections", "SMS 2026 retraités : relance de fin de vote (tu)", "", "{prenom}, le vote ferme le jeudi 10 décembre à 17h. As-tu pu convaincre un ancien collègue ou un proche de voter FNEC FP-FO ? Il reste quelques jours, chaque voix compte ! Guide à transférer : {lien_vote} Merci, {militant}"),
      m("sms-v26-retr-transfert", "sms", "elections", "SMS 2026 retraités : message à transférer (vous)", "", "Message à transférer à vos proches de l'Éducation nationale : « Le vote des élections pro est ouvert jusqu'au 10 décembre (17h) : je vote FNEC FP-FO à tous mes scrutins, avec mon adresse mail académique et mon code de vote ENSAP. Mode d'emploi : {lien_vote} » Merci {prenom} ! SNETAA-FO"),
      m("sms-v26-retr-transfert-tu", "sms", "elections", "SMS 2026 retraités : message à transférer (tu)", "", "Message à transférer à tes proches de l'Éducation nationale : « Le vote des élections pro est ouvert jusqu'au 10 décembre (17h) : je vote FNEC FP-FO à tous mes scrutins, avec mon adresse mail académique et mon code de vote ENSAP. Mode d'emploi : {lien_vote} » Merci {prenom} ! {militant}"),
      m("mail-v26-anciens", "mail", "elections", "Mail 2026 anciens adhérents : votez FO… et revenez ! (vous)", "[SNETAA-FO] Élections professionnelles : nous comptons sur vous", "Bonjour {prenom},\n\nVous avez été adhérent·e du SNETAA-FO, et nous ne l'oublions pas. Merci pour la confiance que vous nous avez accordée.\n\nLe vote des élections professionnelles est ouvert jusqu'au jeudi 10 décembre 2026 à 17 h. Pour les quatre prochaines années, il décide de qui siégera face au rectorat et au ministère pour défendre nos mutations, nos carrières, nos conditions de travail et la voie professionnelle.\n\nSi vous n'avez pas encore voté, nous comptons sur vous : votez FNEC FP-FO, la fédération du SNETAA-FO, à chacun de vos scrutins. Le guide pas à pas : {lien_vote}\n\nEt si l'envie vous reprend de nous rejoindre, la porte est grande ouverte. Le syndicat ne vit que par ses adhérents : c'est ce qui lui permet de rester libre, indépendant et d'accompagner chaque collègue qui en a besoin. Pour rappel, 66 % de la cotisation sont remboursés sous forme de crédit d'impôt.\n\nPour réadhérer : {bulletin_adhesion}\n\nUne question, une difficulté pour voter ou dans votre carrière ? Appelez {militant} au {militant_tel} ou écrivez-nous à {mail_syndicat}.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-anciens-tu", "mail", "elections", "Mail 2026 anciens adhérents : votez FO… et revenez ! (tu)", "[SNETAA-FO] Élections professionnelles : on compte sur toi", "Bonjour {prenom},\n\nTu as été adhérent·e du SNETAA-FO, et on ne l'oublie pas. Merci pour la confiance que tu nous as accordée.\n\nLe vote des élections professionnelles est ouvert jusqu'au jeudi 10 décembre 2026 à 17 h. Pour les quatre prochaines années, il décide de qui siégera face au rectorat et au ministère pour défendre nos mutations, nos carrières, nos conditions de travail et la voie pro.\n\nSi tu n'as pas encore voté, on compte sur toi : vote FNEC FP-FO, la fédération du SNETAA-FO, à chacun de tes scrutins. Le guide pas à pas : {lien_vote}\n\nEt si l'envie te reprend de nous rejoindre, la porte est grande ouverte. Le syndicat ne vit que par ses adhérents : c'est ce qui lui permet de rester libre, indépendant et d'accompagner chaque collègue qui en a besoin. Pour rappel, 66 % de la cotisation sont remboursés en crédit d'impôt.\n\nPour réadhérer : {bulletin_adhesion}\n\nUne question, un souci pour voter ou dans ta carrière ? Appelle {militant} au {militant_tel} ou écris-nous à {mail_syndicat}.\n\nBien syndicalement,\n\n{signature}"),
      m("sms-v26-anciens", "sms", "elections", "SMS 2026 anciens adhérents : votez FO (vous)", "", "{prenom}, vous avez été adhérent·e du SNETAA-FO : merci ! Le vote des élections pro est ouvert jusqu'au 10/12 (17h). Nous comptons sur vous : FNEC FP-FO à tous vos scrutins. Guide : {lien_vote} Et la porte reste ouverte si vous souhaitez nous rejoindre à nouveau. {militant} {militant_tel}"),
      m("sms-v26-anciens-tu", "sms", "elections", "SMS 2026 anciens adhérents : votez FO (tu)", "", "{prenom}, tu as été adhérent·e du SNETAA-FO : merci ! Le vote des élections pro est ouvert jusqu'au 10/12 (17h). On compte sur toi : FNEC FP-FO à tous tes scrutins. Guide : {lien_vote} Et la porte reste ouverte si tu veux nous rejoindre à nouveau. {militant} {militant_tel}"),
      m("sms-v26-accompagne-tu", "sms", "elections", "SMS 2026 : collègue accompagné, voter et adhérer (tu)", "", "Bonjour {prenom}, je reviens vers toi et j'espère que tu vas bien. Les élections pro ont commencé et se terminent le 10/12 à 17h. C'est un moment extrêmement important pour nous : nous avons besoin de la voix de chacun. Peux-tu voter et faire voter FNEC FP-FO à tous tes scrutins ? Guide : {lien_vote} Et si tu veux nous rejoindre : {bulletin_adhesion} Merci ! {militant} {militant_tel}"),
      m("sms-v26-accompagne", "sms", "elections", "SMS 2026 : collègue accompagné, voter et adhérer (vous)", "", "Bonjour {prenom}, je reviens vers vous et j'espère que vous allez bien. Les élections pro ont commencé et se terminent le 10/12 à 17h. C'est un moment extrêmement important pour nous : nous avons besoin de la voix de chacun. Pouvez-vous voter et faire voter FNEC FP-FO à tous vos scrutins ? Guide : {lien_vote} Et pour nous rejoindre : {bulletin_adhesion} Merci ! {militant} {militant_tel}"),
      m("mail-v26-accompagne-tu", "mail", "elections", "Mail 2026 : collègue accompagné, voter et adhérer (tu)", "[SNETAA-FO] Élections professionnelles : nous avons besoin de ta voix", "Bonjour {prenom},\n\nJe reviens vers toi et j'espère que tu vas bien.\n\nLes élections professionnelles ont commencé et se terminent le jeudi 10 décembre 2026 à 17 h. C'est un moment extrêmement important pour nous : le nombre de voix obtenues décide, pour les quatre prochaines années, de nos moyens pour défendre les collègues face au rectorat et au ministère. Nous avons besoin de la voix de chacun.\n\nSi tu n'as pas encore voté, peux-tu voter FNEC FP-FO, la fédération du SNETAA-FO, à chacun de tes scrutins ? Et en parler autour de toi, à tes collègues : faire voter compte autant que voter. Le guide pas à pas : {lien_vote}\n\nSi tu souhaites aller plus loin et nous rejoindre, tu es le ou la bienvenue : c'est grâce à ses adhérents que le syndicat reste libre et indépendant et peut accompagner chaque collègue qui en a besoin. 66 % de la cotisation sont remboursés en crédit d'impôt. Pour adhérer : {bulletin_adhesion}\n\nUne question, un souci pour voter ? Appelle-moi au {militant_tel} ou écris-nous à {mail_syndicat}.\n\nMerci d'avance, et à bientôt.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-accompagne", "mail", "elections", "Mail 2026 : collègue accompagné, voter et adhérer (vous)", "[SNETAA-FO] Élections professionnelles : nous avons besoin de votre voix", "Bonjour {prenom},\n\nJe reviens vers vous et j'espère que vous allez bien.\n\nLes élections professionnelles ont commencé et se terminent le jeudi 10 décembre 2026 à 17 h. C'est un moment extrêmement important pour nous : le nombre de voix obtenues décide, pour les quatre prochaines années, de nos moyens pour défendre les collègues face au rectorat et au ministère. Nous avons besoin de la voix de chacun.\n\nSi vous n'avez pas encore voté, pouvez-vous voter FNEC FP-FO, la fédération du SNETAA-FO, à chacun de vos scrutins ? Et en parler autour de vous, à vos collègues : faire voter compte autant que voter. Le guide pas à pas : {lien_vote}\n\nSi vous souhaitez aller plus loin et nous rejoindre, vous êtes le ou la bienvenue : c'est grâce à ses adhérents que le syndicat reste libre et indépendant et peut accompagner chaque collègue qui en a besoin. 66 % de la cotisation sont remboursés en crédit d'impôt. Pour adhérer : {bulletin_adhesion}\n\nUne question, une difficulté pour voter ? Appelez-moi au {militant_tel} ou écrivez-nous à {mail_syndicat}.\n\nMerci d'avance, et à bientôt.\n\nBien syndicalement,\n\n{signature}"),
      m("sms-v26-j2-tu", "sms", "elections", "🔔 J-2 RELANCE FINALE : SMS (tu)", "", "{prenom}, le vote des élections pro ferme jeudi 10/12 à 17h. Si tu n'as pas encore voté, c'est le moment : 5 minutes suffisent avec ce guide {lien_vote} Un petit geste pour toi, capital pour nous : ta voix décide de ce qu'on pourra faire pour les collègues pendant 4 ans. Vote FNEC FP-FO ! Merci. {militant} {militant_tel}"),
      m("sms-v26-j2", "sms", "elections", "🔔 J-2 RELANCE FINALE : SMS (vous)", "", "Bonjour {prenom}, le vote des élections pro ferme jeudi 10/12 à 17h. Si vous n'avez pas encore voté, c'est le moment : 5 minutes suffisent avec ce guide {lien_vote} Un petit geste pour vous, capital pour nous : votre voix décide de ce que nous pourrons faire pour les collègues pendant 4 ans. Votez FNEC FP-FO ! Merci. {militant} {militant_tel}"),
      m("mail-v26-j2-tu", "mail", "elections", "🔔 J-2 RELANCE FINALE : mail (tu)", "[SNETAA-FO] Dernière ligne droite : le vote ferme jeudi à 17 h", "Bonjour {prenom},\n\nLe vote des élections professionnelles se termine le jeudi 10 décembre 2026 à 17 h. Après, ce sera trop tard.\n\nSi tu n'as pas encore voté, je te demande ce petit geste : il prend quelques minutes à peine. Tout est expliqué pas à pas dans ce guide : {lien_vote}\n\nCe petit geste a une importance capitale. Le nombre de voix obtenues fixe, pour les quatre années à venir, nos moyens pour défendre les personnels : être présents en CSA et en CAP, suivre les mutations et les carrières, accompagner chaque collègue qui a besoin d'aide, peser face au rectorat et au ministère pour la voie professionnelle. Chaque voix compte vraiment.\n\nAlors prends 5 minutes aujourd'hui ou demain : vote FNEC FP-FO, la fédération du SNETAA-FO, à chacun de tes scrutins. Et si tu peux, rappelle-le à un ou deux collègues autour de toi.\n\nUn souci pour voter (identifiant, mot de passe, scrutin introuvable) ? Appelle-moi au {militant_tel} : on règle ça ensemble en quelques minutes.\n\nMerci d'avance.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-j2", "mail", "elections", "🔔 J-2 RELANCE FINALE : mail (vous)", "[SNETAA-FO] Dernière ligne droite : le vote ferme jeudi à 17 h", "Bonjour {prenom},\n\nLe vote des élections professionnelles se termine le jeudi 10 décembre 2026 à 17 h. Après, ce sera trop tard.\n\nSi vous n'avez pas encore voté, je vous demande ce petit geste : il prend quelques minutes à peine. Tout est expliqué pas à pas dans ce guide : {lien_vote}\n\nCe petit geste a une importance capitale. Le nombre de voix obtenues fixe, pour les quatre années à venir, nos moyens pour défendre les personnels : être présents en CSA et en CAP, suivre les mutations et les carrières, accompagner chaque collègue qui a besoin d'aide, peser face au rectorat et au ministère pour la voie professionnelle. Chaque voix compte vraiment.\n\nAlors prenez 5 minutes aujourd'hui ou demain : votez FNEC FP-FO, la fédération du SNETAA-FO, à chacun de vos scrutins. Et si vous le pouvez, rappelez-le à un ou deux collègues autour de vous.\n\nUne difficulté pour voter (identifiant, mot de passe, scrutin introuvable) ? Appelez-moi au {militant_tel} : nous la réglerons ensemble en quelques minutes.\n\nMerci d'avance.\n\nBien syndicalement,\n\n{signature}"),
      m("sms-v26-h-tu", "sms", "elections", "⏰ DERNIÈRES HEURES : SMS (tu)", "", "{prenom}, c'est aujourd'hui : le vote ferme à 17h, ensuite ce sera trop tard. 5 minutes suffisent avec le guide {lien_vote} Ta voix compte vraiment pour défendre les collègues ces 4 prochaines années. Vote FNEC FP-FO maintenant ! Un souci ? Appelle-moi. {militant} {militant_tel}"),
      m("sms-v26-h", "sms", "elections", "⏰ DERNIÈRES HEURES : SMS (vous)", "", "Bonjour {prenom}, c'est aujourd'hui : le vote ferme à 17h, ensuite ce sera trop tard. 5 minutes suffisent avec le guide {lien_vote} Votre voix compte vraiment pour défendre les collègues ces 4 prochaines années. Votez FNEC FP-FO maintenant ! Un souci ? Appelez-moi. {militant} {militant_tel}"),
      m("mail-v26-h-tu", "mail", "elections", "⏰ DERNIÈRES HEURES : mail (tu)", "[SNETAA-FO] Aujourd'hui avant 17 h : il te reste quelques heures pour voter", "Bonjour {prenom},\n\nC'est aujourd'hui, jeudi 10 décembre, que le vote des élections professionnelles se termine, à 17 h précises. Après, le serveur ferme et il ne sera plus possible de voter.\n\nSi tu n'as pas encore voté, il te reste quelques heures. Ça prend 5 minutes, tout est expliqué pas à pas ici : {lien_vote}\n\nC'est un petit geste, mais il pèse lourd : le nombre de voix FO décidera de nos moyens pour défendre les personnels pendant les quatre prochaines années, dans les instances, sur les mutations, les carrières et dans chaque situation difficile où un collègue a besoin de nous.\n\nVote FNEC FP-FO, la fédération du SNETAA-FO, à chacun de tes scrutins, maintenant, avant que la journée ne t'échappe.\n\nTu bloques sur ton identifiant, ton mot de passe ou un scrutin ? Appelle-moi tout de suite au {militant_tel} : on règle ça ensemble en quelques minutes.\n\nMerci, du fond du cœur.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-h", "mail", "elections", "⏰ DERNIÈRES HEURES : mail (vous)", "[SNETAA-FO] Aujourd'hui avant 17 h : il vous reste quelques heures pour voter", "Bonjour {prenom},\n\nC'est aujourd'hui, jeudi 10 décembre, que le vote des élections professionnelles se termine, à 17 h précises. Après, le serveur ferme et il ne sera plus possible de voter.\n\nSi vous n'avez pas encore voté, il vous reste quelques heures. Cela prend 5 minutes, tout est expliqué pas à pas ici : {lien_vote}\n\nC'est un petit geste, mais il pèse lourd : le nombre de voix FO décidera de nos moyens pour défendre les personnels pendant les quatre prochaines années, dans les instances, sur les mutations, les carrières et dans chaque situation difficile où un collègue a besoin de nous.\n\nVotez FNEC FP-FO, la fédération du SNETAA-FO, à chacun de vos scrutins, maintenant, avant que la journée ne vous échappe.\n\nVous bloquez sur votre identifiant, votre mot de passe ou un scrutin ? Appelez-moi tout de suite au {militant_tel} : nous réglerons cela ensemble en quelques minutes.\n\nMerci, du fond du cœur.\n\nBien syndicalement,\n\n{signature}"),
      m("mail-v26-merci", "mail", "elections", "🙏 Mail 2026 : merci et résultats (vous)", "[SNETAA-FO] Élections professionnelles 2026 : merci pour votre confiance !", "Bonjour {prenom},\n\nLes élections professionnelles sont terminées. Au nom du SNETAA-FO Orléans-Tours, je tiens à vous remercier très sincèrement d'avoir voté et d'avoir donné votre voix aux listes de la FNEC FP-FO. Votre vote reconnaît le travail accompli par le SNETAA-FO pendant ces quatre années aux côtés des personnels. Il nous engage pour les quatre prochaines.\n\nCes résultats, nous les devons aussi à l'engagement des militantes et militants du SNETAA-FO. Pendant toute la durée du scrutin, ils se sont mobilisés sans compter pour voter et faire voter les adhérents, les sympathisants et les collègues. Qu'ils en soient chaleureusement remerciés.\n\nCe résultat est celui de la FNEC FP-FO, dont le SNETAA-FO est pleinement partie prenante. Dans chacune de ces instances, les représentants du SNETAA-FO défendront l'ensemble des personnels, tous corps confondus. Ils y porteront aussi la voix des PLP, des contractuels, des AED et des AESH de nos lycées professionnels, de nos SEP, de nos EREA et de nos SEGPA.\n\nLES RÉSULTATS EN BREF, POUR LES SCRUTINS QUI VOUS CONCERNENT :\n\n🔹 CSA académique : notre siège est confirmé, et de façon nette. Nous gagnons des voix et le siège est de nouveau acquis dès la première répartition. J'y serai de nouveau suppléant. Le CSA académique donne son avis sur les grands choix de l'académie : carte des formations, répartition des moyens et des emplois, organisation des services, lignes directrices de gestion (mobilité, promotions), égalité professionnelle, conditions de travail.\nC'est aussi du CSA académique que découle la F3SCT académique, l'instance chargée de la santé, de la sécurité et des conditions de travail des personnels, dont chacun mesure aujourd'hui l'importance. J'y occuperai très probablement de nouveau le siège de la FNEC FP-FO.\n\n🔹 CAPA des professeurs du second degré : nous gardons nos 2 sièges. J'y siégerai désormais comme suppléant, succédant à Jean-François OLMEDO, que nous remercions pour son engagement. Les sujets traités en CAPA sont devenus rares, mais ils restent décisifs pour les collègues concernés : recours sur le compte rendu de rendez-vous de carrière, refus de temps partiel, de formation ou de télétravail, et procédures disciplinaires.\n\n🔹 CCP des contractuels enseignants : nous reprenons le siège perdu en 2022. Nous y défendrons les professeurs contractuels, en particulier pour le disciplinaire, les licenciements, les recours sur l'entretien professionnel et les refus de temps partiel, de formation ou de télétravail.\n\n🔹 CCP des AED et AESH : nous y gagnons un siège pour la première fois. Nous y défendrons les AED et les AESH, en particulier pour le disciplinaire, les licenciements en cours de contrat, le non-renouvellement de contrat d'un collègue qui exerce un mandat syndical, les recours sur l'entretien professionnel et les refus de temps partiel, de formation ou de télétravail.\n\nET MAINTENANT, AU TRAVAIL !\n\nCes élections ont demandé beaucoup d'énergie, mais nous nous remettons dès aujourd'hui au travail. Nous continuons de suivre les dossiers en cours et nous préparons les prochaines séances. Dès mardi 15 décembre, je siégerai au CSA académique pour représenter la FNEC FP-FO et défendre les positions du SNETAA-FO et de la FNEC FP-FO sur plusieurs points. Le principal pour nous sera l'évolution de la carte des formations professionnelles.\n\nPendant ces quatre années, nous serons là pour vous informer, vous accompagner et vous défendre. Le SNETAA-FO Orléans-Tours, ce sont avant tout ses militantes et militants : Valérie, Pierre, Yannick, Géraldine, Jean-François… Ce sont des collègues de terrain qui travaillent comme vous dans nos établissements et qui sont vos relais au quotidien. Ce sont aussi des militants retraités qui continuent de nous faire profiter de leur longue expérience du syndicalisme et du conseil aux collègues. Ensemble, ils sont notre force pour les quatre années à venir. N'hésitez jamais à faire appel à nous.\n\nEncore un grand merci pour votre confiance.\n\nBien syndicalement,"),
      m("sms-v26-anciens-readh", "sms", "adhesion", "SMS anciens adhérents : revenir au SNETAA-FO (vous)", "", "{prenom}, merci pour votre soutien pendant les élections ! Le SNETAA-FO a besoin de toutes ses forces pour défendre la voie pro : et si vous nous rejoigniez à nouveau ? 66 % de la cotisation remboursés en crédit d'impôt. {bulletin_adhesion} {militant} {militant_tel}"),
      m("sms-v26-anciens-readh-tu", "sms", "adhesion", "SMS anciens adhérents : revenir au SNETAA-FO (tu)", "", "{prenom}, merci pour ton soutien pendant les élections ! Le SNETAA-FO a besoin de toutes ses forces pour défendre la voie pro : et si tu nous rejoignais à nouveau ? 66 % de la cotisation remboursés en crédit d'impôt. {bulletin_adhesion} {militant} {militant_tel}"),
      m("adhesion", "mail", "adhesion", "Invitation à adhérer (vous)", "[SNETAA-FO] Rejoignez le SNETAA-FO", "Bonjour {prenom},\n\nLe SNETAA-FO défend les personnels de la voie professionnelle : PLP, contractuels, CPE, AED, AESH, DDFPT… Mutations, carrière, conditions de travail, conflits : nous accompagnons chaque collègue qui nous sollicite.\n\nAdhérer, c'est donner au syndicat les moyens de rester libre et indépendant, et de peser face au ministère et au rectorat. 66 % de la cotisation sont remboursés sous forme de crédit d'impôt.\n\nPour adhérer : {bulletin_adhesion}\n\nUne question ? Écrivez-nous à {mail_syndicat} en indiquant vos nom, prénom, discipline, établissement et numéro de téléphone : nous vous rappellerons.\n\nBien syndicalement,\n\n{signature}"),
      m("adhesion-tu", "mail", "adhesion", "Invitation à adhérer (tu)", "[SNETAA-FO] Rejoins le SNETAA-FO", "Bonjour {prenom},\n\nLe SNETAA-FO défend les personnels de la voie pro : PLP, contractuels, CPE, AED, AESH, DDFPT… Mutations, carrière, conditions de travail, conflits : on accompagne chaque collègue qui nous sollicite.\n\nAdhérer, c'est donner au syndicat les moyens de rester libre et indépendant, et de peser face au ministère et au rectorat. 66 % de la cotisation sont remboursés en crédit d'impôt.\n\nPour adhérer : {bulletin_adhesion}\n\nUne question ? Écris-nous à {mail_syndicat} avec ton nom, ta discipline, ton établissement et ton numéro : on te rappelle.\n\nBien syndicalement,\n\n{signature}"),
      m("sms-adhesion", "sms", "adhesion", "SMS : invitation à adhérer (vous)", "", "{prenom}, rejoignez le SNETAA-FO, le syndicat de la voie pro ! Adhésion : {bulletin_adhesion} (66 % remboursés en crédit d'impôt). {militant} {militant_tel}"),
      m("sms-adhesion-tu", "sms", "adhesion", "SMS : invitation à adhérer (tu)", "", "{prenom}, rejoins le SNETAA-FO, le syndicat de la voie pro ! Adhésion : {bulletin_adhesion} (66 % remboursés en crédit d'impôt). {militant} {militant_tel}"),
      m("relance-cotis", "mail", "adhesion", "Relance de cotisation (vous)", "[SNETAA-FO] Renouvellement de votre adhésion {periode}", "Bonjour {prenom},\n\nVous faisiez partie des adhérents du SNETAA-FO l'an dernier et nous vous en remercions. Sauf erreur de notre part, votre adhésion pour {periode} n'a pas encore été renouvelée.\n\nAdhérer, c'est donner au syndicat les moyens de rester indépendant et de défendre chaque collègue. Pour rappel, 66 % de la cotisation sont remboursés sous forme de crédit d'impôt.\n\nPour renouveler : {bulletin_adhesion}\n\nSi vous avez déjà renouvelé, merci de ne pas tenir compte de ce message et de nous le signaler.\n\nBien syndicalement,\n\n{signature}"),
      m("relance-cotis-tu", "mail", "adhesion", "Relance de cotisation (tu)", "[SNETAA-FO] Renouvellement de ton adhésion {periode}", "Bonjour {prenom},\n\nTu faisais partie des adhérents du SNETAA-FO l'an dernier, merci ! Sauf erreur de notre part, ton adhésion pour {periode} n'a pas encore été renouvelée.\n\nAdhérer, c'est donner au syndicat les moyens de rester indépendant et de défendre chaque collègue. Pour rappel, 66 % de la cotisation sont remboursés en crédit d'impôt.\n\nPour renouveler : {bulletin_adhesion}\n\nSi tu as déjà renouvelé, ne tiens pas compte de ce message et dis-le-nous.\n\nBien syndicalement,\n\n{signature}"),
      m("relance-adh-encours", "mail", "adhesion", "Relance : adhésion en cours / futur adhérent (vous)", "[SNETAA-FO] Votre adhésion au SNETAA-FO", "Bonjour {prenom},\n\nIl y a quelques jours, vous nous avez fait part de votre souhait de rejoindre le SNETAA-FO, et nous vous en remercions.\n\nSauf erreur de notre part, nous n'avons pas encore reçu votre adhésion. Si vous avez besoin du bulletin ou d'un renseignement (montant, paiement en plusieurs fois, prélèvement), il suffit de répondre à ce message.\n\nPour adhérer : {bulletin_adhesion}\n\nPour rappel, 66 % de la cotisation sont remboursés sous forme de crédit d'impôt.\n\nSi vous avez déjà adhéré, merci de ne pas tenir compte de ce message.\n\nBien syndicalement,\n\n{signature}"),
      m("relance-adh-encours-tu", "mail", "adhesion", "Relance : adhésion en cours / futur adhérent (tu)", "[SNETAA-FO] Ton adhésion au SNETAA-FO", "Bonjour {prenom},\n\nIl y a quelques jours, tu nous as dit vouloir rejoindre le SNETAA-FO : merci !\n\nSauf erreur de notre part, on n'a pas encore reçu ton adhésion. Si tu as besoin du bulletin ou d'un renseignement (montant, paiement en plusieurs fois, prélèvement), réponds simplement à ce message.\n\nPour adhérer : {bulletin_adhesion}\n\nPour rappel, 66 % de la cotisation sont remboursés en crédit d'impôt.\n\nSi tu as déjà adhéré, ne tiens pas compte de ce message.\n\nBien syndicalement,\n\n{signature}"),
      m("sms-relance-adh", "sms", "adhesion", "SMS : relance adhésion en cours (vous)", "", "Bonjour {prenom}, sauf erreur nous n'avons pas encore reçu votre adhésion au SNETAA-FO. Besoin du bulletin ou d'un renseignement ? {bulletin_adhesion} {militant} {militant_tel}"),
      m("sms-relance-adh-tu", "sms", "adhesion", "SMS : relance adhésion en cours (tu)", "", "Salut {prenom}, sauf erreur on n'a pas encore reçu ton adhésion au SNETAA-FO. Besoin du bulletin ou d'un renseignement ? {bulletin_adhesion} {militant} {militant_tel}"),
      m("sms-cotis", "sms", "adhesion", "SMS : relance cotisation (vous)", "", "Bonjour {prenom}, votre adhésion SNETAA-FO {periode} n'est pas encore renouvelée. Nous comptons sur vous ! {bulletin_adhesion} Questions : {mail_syndicat}"),
      m("sms-cotis-tu", "sms", "adhesion", "SMS : relance cotisation (tu)", "", "Salut {prenom}, ton adhésion SNETAA-FO {periode} n'est pas encore renouvelée. On compte sur toi ! {bulletin_adhesion} Questions : {mail_syndicat}"),
      m("maj-infos", "mail", "adhesion", "Mise à jour des informations (vous)", "[SNETAA-FO] Vos coordonnées sont-elles à jour ?", "Bonjour {prenom},\n\nAfin que nous puissions vous informer et vous défendre au mieux, nous mettons à jour notre fichier. Voici les informations dont nous disposons vous concernant.\n\nMerci de répondre simplement à ce mail en corrigeant directement les lignes ci-dessous (sans modifier les lignes « ===== » ni la référence).\n\n{bloc_maj}\n\nCes informations sont réservées à l'usage du SNETAA-FO.\n\nBien syndicalement,\n\n{signature}"),
      m("maj-infos-tu", "mail", "adhesion", "Mise à jour des informations (tu)", "[SNETAA-FO] Tes coordonnées sont-elles à jour ?", "Bonjour {prenom},\n\nPour pouvoir t'informer et te défendre au mieux, on met à jour notre fichier. Voici les informations dont on dispose te concernant.\n\nMerci de répondre simplement à ce mail en corrigeant directement les lignes ci-dessous (sans modifier les lignes « ===== » ni la référence).\n\n{bloc_maj}\n\nCes informations sont réservées à l'usage du SNETAA-FO.\n\nBien syndicalement,\n\n{signature}")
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
      [{ label: 'Annuler' }, { label: 'Enregistrer', onClick: md => { Object.assign(m, { perso: true, nom: md.querySelector('#mo_n').value || 'Sans titre', canal: md.querySelector('#mo_c').value, cat: md.querySelector('#mo_cat').value, objet: md.querySelector('#mo_o').value, corps: md.querySelector('#mo_t').value }); if (!id) { m.id = uid(); D.modeles.push(m); } save(); log('Modèle enregistré', m.nom); App.route(); } }], { wide: true });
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
    const nAcad = st.exclAcad ? ps.filter(p => !p.emailInvalide && !Mails.perso(p) && Mails.toutes(p).length).length : 0;
    const R = Comm.repartir(), avecMail = R.mail, avecTel = R.sms;
    st.exclus = st.exclus || {};
    const cible = (st.canal === 'sms' ? avecTel : avecMail).filter(p => !st.exclus[p.id]);
    const nExcl = (st.canal === 'sms' ? avecTel : avecMail).length - cible.length;
    const ex = cible[0] || ps[0];
    const html = `${UI.tabs('cmtab', [['mail', `✉ Mail (${avecMail.length})`], ['sms', `📱 SMS (${avecTel.length})`]], st.canal, '(k=>{Comm.st.canal=k;Comm.st.mo=(D.modeles.find(m=>m.canal===k)||{}).id;Comm.renderEnvoi()})')}
      <div class="frow"><div class="f"><label>Modèle</label><select onchange="Comm.st.mo=this.value;Comm.renderEnvoi()">${Object.entries(Comm.cats()).map(([c, l]) => { const ms = D.modeles.filter(m => m.canal === st.canal && (m.cat || 'general') === c); return ms.length ? `<optgroup label="${esc(l)}">${ms.map(m => `<option value="${m.id}" ${m.id === st.mo ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></div></div>
      ${Comm.panneauRep(R)}
      <p class="small" id="env_cnt">${plural(ps.length, 'personne')} sélectionnée(s) : <b>${cible.length}</b> recevront ce ${st.canal === 'sms' ? 'SMS' : 'mail'} (répartition ci-dessus).${nExcl ? ` <span style="color:#C80030">${plural(nExcl, 'destinataire')} retiré(s) de la liste</span> — <a href="#" onclick="event.preventDefault();Comm.st.exclus={};Comm.renderEnvoi()">tout rétablir</a>` : ''}</p>
      ${Pubs.liste().filter(x => x.url && x.categorie !== 'Bulletin d\'adhésion').length ? `<details ${(st.pubs || []).length ? 'open' : ''}><summary><b>Ajouter des liens vers des publications</b> (${(st.pubs || []).length} choisie(s))</summary><div style="max-height:160px;overflow:auto;margin:.4rem 0">${Pubs.liste().filter(x => x.url && x.categorie !== 'Bulletin d\'adhésion').sort((a, b) => (b.epingle ? 1 : 0) - (a.epingle ? 1 : 0) || ((a.date || '') < (b.date || '') ? 1 : -1)).map(x => `<label class="chk"><input type="checkbox" ${(st.pubs || []).includes(x.id) ? 'checked' : ''} onchange="Comm.st.pubs=Comm.st.pubs||[];this.checked?Comm.st.pubs.push('${x.id}'):Comm.st.pubs.splice(Comm.st.pubs.indexOf('${x.id}'),1);Comm.renderEnvoi()"> ${x.epingle ? '📌 ' : ''}${esc(x.titre)} <span class="small mut">${fmtDate(x.date)}</span></label>`).join('')}</div></details>` : ''}
      ${st.canal === 'mail' ? `<label class="chk" style="display:block;margin:.3rem 0"><input type="checkbox" ${st.exclAcad ? 'checked' : ''} onchange="Comm.st.exclAcad=this.checked;Comm.renderEnvoi()"> <b>N'utiliser que les adresses personnelles</b> (jamais d'adresse académique @ac-…fr : interdit pendant les élections)${nAcad ? ` — <span class="mut">${plural(nAcad, 'personne')} écartée(s) : adresse académique seulement</span>` : ''}</label>` : ''}
      <h3>Ce que recevra ${esc(ex ? P.full(ex) : '')}</h3><div id="env_vis" style="background:#eef0f5;padding:12px;border-radius:10px">${Comm.visuel(st.canal, st.canal === 'mail' ? Comm.remplir(mo.objet || '', ex) : '', Comm.corps(ex), ex ? (st.canal === 'sms' ? (ex.telPortable || ex.telFixe || '') : Comm.adr(ex)) : '')}</div>
      <div class="small" style="margin:.3rem 0 0;text-align:right"><a href="#" onclick="Comm.png('#env_vis .visuel','apercu_${st.canal}');return false">⬇ Enregistrer cet aperçu en image</a></div>
      <h3>Envoyer</h3>
      ${st.canal === 'mail' ? `<div class="grid g2"><div><b>Un par un (personnalisé)</b><p class="small mut">Ouvre chaque mail prérempli dans ta messagerie.</p><button class="btn sm" onclick="Comm.unParUn()">Voir la liste</button></div>
        <div><b>Publipostage personnalisé</b><p class="small mut">Fichier CSV pour Thunderbird (extension Mail Merge) : destinataire {{Email}}, objet {{Objet}}, corps {{Texte}}.</p><button class="btn sm" onclick="Comm.verifier()">Vérifier les destinataires et télécharger le CSV</button></div>
        <div><b>Envoi groupé en copie cachée</b><p class="small mut">Un seul mail, sans personnalisation (le prénom est retiré). Par lots de 50 adresses.</p><button class="btn sm" onclick="Comm.cci()">Préparer les lots</button></div>
        <div><b>Copier les adresses</b><p class="small mut">Pour les coller dans ta messagerie.</p><button class="btn sm sec" onclick="copyText(Comm.st.cible.map(p=>Comm.adr(p)).join(', '))">Copier ${cible.length} adresses</button></div></div>`
        : `<div class="grid g2"><div><b>Un par un depuis le téléphone</b><p class="small mut">Sur mobile, chaque bouton ouvre l'application SMS avec le texte personnalisé.</p><button class="btn sm" onclick="Comm.unParUn()">Voir la liste</button></div>
        <div><b>📲 Préparer pour le téléphone</b><p class="small mut">Prépare ici tous les SMS personnalisés ; tu les envoies ensuite depuis ton téléphone (via la sauvegarde Dropbox).</p><button class="btn sm" onclick="SmsPrep.preparer()">Préparer ${cible.length} SMS</button></div>
        <div><b>Copier numéros et texte</b><p class="small mut">Pour un envoi groupé depuis ton téléphone ou un service d'envoi de SMS.</p><button class="btn sm sec" onclick="copyText(Comm.st.cible.map(p=>mobileDe(p)||(telsDe(p)[0]||{}).n||'').join(', '))">Copier les numéros</button> <button class="btn sm sec" onclick="Comm.verifier()">CSV personnalisé</button></div></div>`}`;
    Comm.st.cible = cible;
    UI.modal('Envoyer un ' + (st.canal === 'sms' ? 'SMS' : 'mail') + ' type', html, [{ label: 'Fermer' }, { label: '✓ Noter l\'envoi dans les fiches', onClick: () => { Comm.noter(); } }], { wide: true, nofocus: true });
  },
  /* répartition SMS / mail des personnes joignables par les deux canaux (évite les doublons) */
  repartir() {
    const st = Comm.st; st.rep = st.rep || {}; if (!st.repDef) st.repDef = 'sms';
    const m = p => !!(Comm.adr(p) && !p.emailInvalide), t = p => !!(mobileDe(p));
    const R = { deux: [], mailSeul: [], smsSeul: [], aucun: [], mail: [], sms: [] };
    st.ps.forEach(p => {
      const a = m(p), b = t(p);
      if (a && b) { R.deux.push(p); const c = st.rep[p.id] || st.repDef; if (c !== 'sms') R.mail.push(p); if (c !== 'mail') R.sms.push(p); }
      else if (a) { R.mailSeul.push(p); R.mail.push(p); } else if (b) { R.smsSeul.push(p); R.sms.push(p); } else R.aucun.push(p);
    });
    return R;
  },
  choixRep(pid, v) { Comm.st.rep[pid] = v; Comm.majRep(); },
  toutRep(v) { Comm.st.repDef = v; Comm.st.rep = {}; Comm.renderEnvoi(); },
  majRep() {
    const st = Comm.st, R = Comm.repartir(); st.exclus = st.exclus || {}; st.cible = (st.canal === 'sms' ? R.sms : R.mail).filter(p => !st.exclus[p.id]);
    const tb = $$('#cmtab button'); if (tb[0]) tb[0].textContent = `✉ Mail (${R.mail.length})`; if (tb[1]) tb[1].textContent = `📱 SMS (${R.sms.length})`;
    const c = $('#rep_cnt'); if (c) c.innerHTML = Comm.repResume(R);
    const e = $('#env_cnt b'); if (e) e.textContent = st.cible.length;
    R.deux.forEach(p => { const v = st.rep[p.id] || st.repDef; $$(`[data-rep="${p.id}"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === v)); });
  },
  repResume(R) {
    const d = R.deux.filter(p => (Comm.st.rep[p.id] || Comm.st.repDef) === 'deux').length;
    return `<b>${R.sms.length}</b> recevront un SMS · <b>${R.mail.length}</b> un mail${d ? ` · <span style="color:#C80030">${d} ${d > 1 ? 'recevront' : 'recevra'} les deux (doublon voulu)</span>` : ' · aucun doublon'}`;
  },
  panneauRep(R) {
    const st = Comm.st, nm = l => l.map(p => esc(P.full(p))).join(', ');
    const btn = (p, v, l) => `<button type="button" data-v="${v}" class="${(st.rep[p.id] || st.repDef) === v ? 'on' : ''}" onclick="Comm.choixRep('${p.id}','${v}')">${l}</button>`;
    return `<details class="card" ${R.deux.length ? 'open' : ''} style="margin:.4rem 0;padding:.6rem .8rem;border-left:4px solid #601080"><summary style="cursor:pointer"><b>Qui reçoit quoi ?</b> <span class="small" id="rep_cnt">${Comm.repResume(R)}</span></summary>
      <div class="small" style="margin:.4rem 0">📱 SMS seulement possible : <b>${R.smsSeul.length}</b> · ✉ mail seulement possible : <b>${R.mailSeul.length}</b> · joignables par les deux : <b>${R.deux.length}</b>${R.aucun.length ? ` · <a href="#" style="color:#C80030;font-weight:600" onclick="event.preventDefault();Votants.voirInjoignables(${esc(JSON.stringify(R.aucun.map(p => p.id)))})">📵 ni portable ni mail perso : ${R.aucun.length} → voir la liste</a>` : ''}</div>
      ${R.deux.length ? `<div class="toolbar" style="margin:.3rem 0"><span class="small">Pour les ${R.deux.length} joignables par les deux, tout mettre en :</span>
        <button class="btn sm ${st.repDef === 'sms' && !Object.keys(st.rep).length ? '' : 'sec'}" onclick="Comm.toutRep('sms')">📱 SMS</button><button class="btn sm ${st.repDef === 'mail' && !Object.keys(st.rep).length ? '' : 'sec'}" onclick="Comm.toutRep('mail')">✉ Mail</button><button class="btn sm ${st.repDef === 'deux' && !Object.keys(st.rep).length ? '' : 'sec'}" onclick="Comm.toutRep('deux')">Les deux</button></div>
      <div class="tablewrap" style="max-height:240px;overflow:auto"><table data-notx="1"><tbody>${R.deux.map(p => `<tr><td><b>${esc(P.full(p))}</b><div class="small mut">${esc(mobileDe(p) || (telsDe(p)[0] || {}).n || '' || '')} · ${esc(Comm.adr(p))}</div></td><td class="nowrap"><span class="seg" data-rep="${p.id}">${btn(p, 'sms', '📱 SMS')}${btn(p, 'mail', '✉ Mail')}${btn(p, 'deux', 'Les deux')}</span></td></tr>`).join('')}</tbody></table></div>` : ''}
      </details>`;
  },
  adr(p) { return Comm.st && Comm.st.exclAcad === false ? (p.email || Mails.toutes(p)[0] || '') : Mails.perso(p); },
  lien(p) {
    const mo = D.modeles.find(m => m.id === Comm.st.mo) || {};
    if (Comm.st.canal === 'sms') { const t = phoneIntl(mobileDe(p) || (telsDe(p)[0] || {}).n || ''); return 'sms:' + t + (/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(Comm.corps(p)); }
    return mailto(Comm.adr(p), Comm.remplir(mo.objet, p), Comm.corps(p));
  },
  unParUn() {
    Comm.memoriser('un par un');
    const l = Comm.st.cible;
    UI.modal('Envoi un par un', `<div class="tablewrap" style="max-height:60vh"><table><tbody>${l.map((p, i) => `<tr><td><b>${esc(P.full(p))}</b><div class="small mut">${esc(Comm.st.canal === 'sms' ? (mobileDe(p) || (telsDe(p)[0] || {}).n || '') : Comm.adr(p))}</div></td><td class="right"><a class="btn sm" href="${esc(Comm.lien(p))}" target="_blank" rel="noopener" onclick="Comm.noter(['${p.id}']);this.textContent='✓ envoyé';this.classList.add('ok')">${Comm.st.canal === 'sms' ? 'SMS' : 'Mail'}</a></td></tr>`).join('')}</tbody></table></div>`, [{ label: 'Fermer' }], { wide: true });
  },
  /* vérification des destinataires avant d'éditer le fichier de publipostage : lire, décocher, retirer */
  verifier() {
    const st = Comm.st, R = Comm.repartir(), sms = st.canal === 'sms'; st.exclus = st.exclus || {};
    const base = sms ? R.sms : R.mail;
    const coord = p => sms ? (mobileDe(p) || (telsDe(p)[0] || {}).n || '') : Comm.adr(p);
    const vus = {}; base.forEach(p => { const k = coord(p).toLowerCase().replace(/\s/g, ''); vus[k] = (vus[k] || 0) + 1; });
    const alertes = p => { const c = coord(p), k = c.toLowerCase().replace(/\s/g, ''), a = [];
      if (!c) a.push(['aucune ' + (sms ? 'numéro' : 'adresse'), 'r']);
      else if (!sms && !/^[^@\s,;]+@[^@\s,;]+\.[a-z]{2,}$/i.test(c)) a.push(['adresse douteuse', 'r']);
      if (!sms && /@ac-[a-z-]+\.fr$/i.test(c)) a.push(['académique', 'w']);
      if (c && vus[k] > 1) a.push(['en double', 'w']);
      return a.map(([t, cl]) => `<span class="tag ${cl}">${t}</span>`).join(' '); };
    const tri = base.slice().sort((a, b) => P.full(a).localeCompare(P.full(b), 'fr'));
    const html = `<p class="small">Lis la liste avant d'éditer le fichier. <b>Décoche</b> les personnes à qui ce ${sms ? 'SMS' : 'mail'} ne doit pas partir : elles ne seront pas dans le fichier (elles restent bien sûr dans le fichier des adhérents).</p>
      <div class="toolbar" style="margin:.3rem 0;flex-wrap:wrap;gap:.3rem"><input id="vd_q" placeholder="🔍 Chercher un nom ou une adresse" style="flex:1 1 220px" oninput="Comm.vdFiltre()">
        <button class="btn sm sec" onclick="Comm.vdTout(true)">Tout cocher</button><button class="btn sm sec" onclick="Comm.vdTout(false)">Tout décocher</button>
        ${sms ? '' : '<button class="btn sm sec" onclick="Comm.vdAcad()">Décocher les adresses académiques</button>'}</div>
      <p class="small" id="vd_cnt"></p>
      <div class="tablewrap" style="max-height:55vh;overflow:auto"><table data-notx="1"><thead><tr><th></th><th>Nom</th><th>${sms ? 'Portable' : 'Adresse mail'}</th><th></th></tr></thead><tbody>${tri.map(p => `<tr data-vd="${p.id}" data-q="${esc((P.full(p) + ' ' + coord(p)).toLowerCase())}" data-acad="${!sms && /@ac-[a-z-]+\.fr$/i.test(coord(p)) ? 1 : ''}" style="${st.exclus[p.id] ? 'opacity:.45' : ''}">
        <td><input type="checkbox" ${st.exclus[p.id] ? '' : 'checked'} onchange="Comm.vdMaj()" aria-label="Garder ${esc(P.full(p))}"></td>
        <td><b>${esc(P.full(p))}</b></td><td style="font-family:monospace;word-break:break-all">${esc(coord(p)) || '<span class="mut">—</span>'}</td><td class="nowrap">${alertes(p)}</td></tr>`).join('')}</tbody></table></div>`;
    UI.modal('Vérifier les destinataires', html, [
      { label: '← Retour', onClick: () => { Comm.vdLire(); setTimeout(() => Comm.renderEnvoi(), 30); } },
      { label: '⬇ Éditer le fichier', onClick: () => { const n = Comm.vdLire(); if (!n) { UI.toast('Aucun destinataire coché', 'r'); return false; } Comm.csv(); UI.toast('Fichier édité pour ' + plural(n, 'destinataire'), 'g'); setTimeout(() => Comm.renderEnvoi(), 30); } }
    ], { wide: true, nofocus: true });
    Comm.vdMaj();
  },
  vdLignes() { return $$('#modal tr[data-vd]'); },
  vdMaj() {
    let n = 0, t = 0; Comm.vdLignes().forEach(tr => { const c = tr.querySelector('input').checked; t++; if (c) n++; tr.style.opacity = c ? '' : '.45'; });
    const e = $('#vd_cnt'); if (e) e.innerHTML = `<b>${n}</b> destinataire(s) coché(s) sur ${t}${t - n ? ` · <span style="color:#C80030">${t - n} retiré(s)</span>` : ''}`;
    const b = $$('#modal .mfoot button')[1]; if (b) b.textContent = `⬇ Éditer le fichier (${n})`;
  },
  vdFiltre() { const q = ($('#vd_q').value || '').toLowerCase().trim(); Comm.vdLignes().forEach(tr => { tr.style.display = !q || tr.dataset.q.includes(q) ? '' : 'none'; }); },
  vdTout(v) { Comm.vdLignes().forEach(tr => { if (tr.style.display !== 'none') tr.querySelector('input').checked = v; }); Comm.vdMaj(); },
  vdAcad() { Comm.vdLignes().forEach(tr => { if (tr.dataset.acad) tr.querySelector('input').checked = false; }); Comm.vdMaj(); },
  /* enregistre les choix : décochés = exclus ; renvoie le nombre de cochés et met à jour la cible */
  vdLire() {
    const st = Comm.st; st.exclus = st.exclus || {}; let n = 0;
    Comm.vdLignes().forEach(tr => { const id = tr.dataset.vd; if (tr.querySelector('input').checked) { delete st.exclus[id]; n++; } else st.exclus[id] = 1; });
    const R = Comm.repartir(); st.cible = (st.canal === 'sms' ? R.sms : R.mail).filter(p => !st.exclus[p.id]); return n;
  },
  csv() {
    Comm.memoriser('publipostage CSV');
    const mo = D.modeles.find(m => m.id === Comm.st.mo) || {};
    exportCSV((Comm.st.canal === 'sms' ? 'sms_' : 'publipostage_') + todayISO() + '.csv', Comm.st.cible.map(p => Comm.st.canal === 'sms' ? { Telephone: phoneIntl(mobileDe(p) || (telsDe(p)[0] || {}).n || ''), Prenom: p.prenom, Nom: p.nom, Texte: Comm.corps(p) } : { Email: Comm.adr(p), Prenom: p.prenom, Nom: p.nom, Objet: Comm.remplir(mo.objet, p), Texte: Comm.corps(p) }), ',');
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
    UI.modal(e.nom || 'Envoi', `<p class="small">${e.canal === 'sms' ? 'SMS' : 'Mail'} préparé le ${fmtDT(e.date)} (${esc(e.mode)}) pour ${plural(ps.length, 'personne')} :</p><div style="max-height:55vh;overflow:auto">${ps.map(p => `<div class="small" style="padding:.15rem 0;border-bottom:1px solid #eee"><b>${esc(P.full(p))}</b> <span class="mut">${esc(e.canal === 'sms' ? (mobileDe(p) || (telsDe(p)[0] || {}).n || '') : Mails.perso(p) || p.email || '')}</span></div>`).join('')}</div>`,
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
      const p = canal === 'mail' ? vis.find(x => Mails.toutes(x).some(m => m.toLowerCase() === v.toLowerCase())) : vis.find(x => [x.telPortable, x.telFixe, ...(x.telsAutres || [])].some(t => t && tel(t) === tel(v)));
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
      p.messages.push({ id: uid(), canal: Comm.st.canal, sens: 'envoye', date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16), de: Comm.st.canal === 'sms' ? (mobileDe(p) || (telsDe(p)[0] || {}).n || '') : p.email, objet: 'Modèle : ' + (mo.nom || ''), contenu: Comm.corps(p), par: ME.id });
      if (mo.cat === 'elections') p.vote.contacts.push({ id: uid(), date: todayISO(), canal: Comm.st.canal, resultat: (Comm.st.canal === 'sms' ? 'SMS' : 'Mail') + ' type envoyé : ' + mo.nom, par: ME.id });
      P.touch(p);
    });
    log('Envoi ' + Comm.st.canal, (mo.nom || '') + ' → ' + plural(l.length, 'personne'));
    if (!ids) UI.toast('Envoi noté dans ' + plural(l.length, 'fiche'), 'g');
  }
};
App.routes.modeles = () => Comm.page();
