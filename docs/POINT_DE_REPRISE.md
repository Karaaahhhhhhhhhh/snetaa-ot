# Point de reprise — application SNETAA-FO Orléans-Tours

État au 29/11/2026 : **version n°73** en ligne (https://karaaahhhhhhhhhh.github.io/snetaa-ot/, dépôt `Karaaahhhhhhhhhh/snetaa-ot`, branche `main`).

- **n°73** : Paramètres → lien du guide de vote : le gestionnaire inline plantait (apostrophe non échappée « d'origine ») donc rien n'était enregistré → Params.lienVote() + bouton « 💾 Enregistrer » (et Entrée), ajoute https:// si absent, affiche le lien réellement utilisé, et remplace l'ancien lien dans les SMS préparés non envoyés.

- **n°72** : SMS correctif revus (« notre SMS du 2 décembre » au lieu de « tout à l'heure », + « On compte vraiment sur toi pour voter et faire voter ») ; majCorrectifV2() (drapeau `correctifV2`, appelée dans migrate) met à jour les 2 modèles et régénère les SMS préparés non envoyés de ces lots.

- **n°71** : AnneesAdh (js/suivi.js) — colonne « Dernière adhésion » (période + date de paiement, couleur selon l'ancienneté, triable) dans le fichier adhérents et le cahier de votants, + export ; bouton « 📅 Années d'adhésion » : cases par année de début de la dernière période (+ « adhérent sans cotisation »), raccourcis 1/2/3/5 dernières années ; réglage commun aux deux listes `D.meta.anneesMasquees` (sympathisants/contacts sans cotisation toujours affichés ; Dest « Choisir par catégories » non filtré).

- **n°70** : import national → colonnes « Nom de famille / patronymique / naissance / JF » reconnues pour `nomNaissance` (avant, « Nom de famille » tombait sur `nom` par inclusion), « nom d'usage / marital / épouse » pour `nom` ; à la mise à jour, l'ancien nom passe dans `nomsAutres` (recherche + rapprochement des fiches à l'import par nom d'usage, de famille ou ancien nom).

- **n°69** (js/suivi.js) : nom d'usage (`nom`) / nom de famille (`nomNaissance`) ; `p.suiviAdhesion` {etat futur|encours, depuis, derniere, relances[], note} → relance à 14 j sans cotisation de la période ni relance notée (SuiviAdh, page #/adhesions-attente, alerte + tuile accueil, puce « ⏳ Adhésions en attente », modèles relance-adh-encours / sms-relance-adh), clôture auto à la cotisation (P.touch + migrate, passe en adhérent) ; interventions en plusieurs étapes `i.etapes[{date, quoi, texte, pieces[image|mail|fichier]}]`, statut en cours/clôturée (ancien « terminée » = clôturée, ancien `detail` affiché en étape), page #/interventions ; Pieces (images réduites 1600 px JPEG, coller Ctrl+V, .eml, copie de mail collée, fichiers ≤ 3 Mo) ; Dictee (Web Speech fr-FR, bouton 🎤 sur toutes les textareas et inputs .dictable, ponctuation dictée).

- **n°68** : DSDEN 45 corrigée d'après le PDF officiel (docs/organigramme_DSDEN45_2026-2027.pdf, lien dans l'onglet DSDEN) — plus aucun « ? à vérifier » ; `version: 2` dans ORGAS_DSDEN_2026 → integrerOrgas supprime les lignes de l'ancienne version (même cat + source) puis réintègre (drapeau `orga_DSDEN45_v2`).
Ce fichier sert à reprendre le travail dans une nouvelle conversation sans relire l'historique.

## Architecture
- Application web locale (PWA, GitHub Pages), sans serveur ni base en ligne : scripts classiques (`js/*.js`, objets globaux), données dans IndexedDB (objet `D`, sauvegarde différée par `save()`).
- Noyau `js/core.js` : `D`, `ME` (utilisateur), `can(perm)`, `PERMS`, `REF`, `P` (personnes), `App.routes`, `UI.modal/toast/confirm/prompt`, `$`/`$$`, `log()`, `exportXLSX`, `APP_VERSION`.
- Équipe : sections chiffrées par membre via Dropbox (`invitation.js` → `sousEnsemble`, `votants.js` → retours `donneesRetour/appliquerRetour`). Les règles d'accès sont appliquées en construisant la section de chaque membre.
- Cache hors ligne : `sw.js` (`CACHE 'snetaa-ot-vNN'`, réseau d'abord).

## Modules récents
- `js/frais.js` : fiches de frais **libres** (une fiche regroupe tous les frais depuis la précédente), déplacements repliables avec récapitulatif, convocation exigée par déplacement, justificatifs photographiés (stockés **sur l'appareil**, IndexedDB `snetaa-frais-photos`) lus par OCR (Tesseract, `lib/frais/`), émetteurs reconnus (`EMETTEURS`) et appris (`prof().emetteurs`), relevés multi-lignes (`p.lignes`, surlignage sur le PDF), justificatif partagé (`p.liens`), PDF jsPDF, circuit trésorerie (statuts brouillon / envoyée / à corriger / validée / payée). Barème : 0,20 €/km, péage et parking 100 %, repas au réel plafonné à 10 € sur justificatif (`D.meta.frais.baremes`).
- `js/reudocs.js` : convocation, ordre du jour, formulaire « Exercice du droit syndical » pré-rempli (pdf-lib sur `lib/docs/formulaire-droit-syndical-vierge.pdf`), invitation des membres du SNETAA national, envoi Thunderbird (mailto) et ZIP + CSV pour Mail Merge, lieux de réunion (dont UD/UL FO de l'académie). Documents imprimables : couleurs en filets et texte, **pas d'aplats foncés**.
- `js/carriere.js` : barème des cotisations (indicatif : adhésions et cotisations gérées par le national), grille PDF à diffuser.
- `js/params.js` : carte (lieux de réunion et UD/UL FO en calque), utilisateurs et droits, membres extérieurs (`categorie: 'externe'`, hors votants et relances). Membre extérieur (v41) : fonction au choix ou libre (`Users.FONCTIONS_EXT`), date de naissance facultative ; sans date, l'invitation exige un 3e code dicté au téléphone, intégré à la clé de chiffrement du fichier (`verif: 'appel'`).
- `js/demo.js` (v42) : rôle `decouverte` pour les membres extérieurs (case cochée par défaut à la création, case aussi sur la fiche, onglet Accès). Leur invitation ne contient qu'un jeu fictif (`Demo.jeu`, 60 fiches, téléphones 06 39 98 réservés à la fiction) ; sur leur appareil : rôle admin local, `D.meta.demo` + `demoFige` (seul l'état d'activation est enregistré, `_saveNow` et `beforeunload` n'écrivent plus), envois Dropbox bloqués, bandeau violet. Retours d'un compte découverte refusés.
- v44 : `SEP` (core.js) rattache chaque section d'enseignement professionnel à son lycée (adresse, coordonnées, nom ; choix manuel dans « Modifier » l'établissement) ; `SEP.racine(uai)` sert dans P.uais / P.etab, Mandats.s1, périmètres, listes et carte (SEP masquées). Fiche établissement : « Équipe de direction » tirée des Contacts utiles (UAI du lycée et de ses SEP). Page « Rectorat, DPE & DSDEN » : onglet « Personnels des DSDEN » (Contacts catégories DSDEN xx).
- v46 : réunions `r.format` (presentiel | visio | mixte) + `r.visio` {lien https, outil, ident, code} ; en mixte `x.visio` par participant ; « ✉ Envoyer le lien » = mailto en copie cachée (lots de 40), `x.lienEnvoye` ; lien repris dans convocations, invitation du national, PDF (lieuDe) et résumé WhatsApp.
- v48 : catégorie de publications « Défends tes droits » ; fiches livrées avec l'application dans `droits/` et déclarées dans `Pubs.INTEGREES` (ajoutées d'office sur chaque appareil). Fiche n° 1 : PFMP (01/12/2026).
- v49-v50 : `majPonctuelles()` (core.js, à la connexion de l'administrateur, une fois par appareil via `D.meta.majFaites`) : mandat S2 du 41 ajouté à la fiche EXISTANTE de Valérie GUILLERM (déjà adhérente et trésorière ; recherche souple, jamais de création ; v50 supprime le doublon éventuellement créé par la v49). Fiche DTD n° 1 définitive.
- v51 : catégorie « Élections professionnelles » ; listes et professions de foi FNEC FP-FO 2026 (CSA académique, CAPA des professeurs) dans `elections/`, déclarées dans `Pubs.INTEGREES`, et rappelées en tête du cahier de votants (`Votants.docsFO`).
- v52 : `Mails` (core.js) : adresses académiques (@ac-…fr) vs personnelles ; filtre du cahier de votants ; envoi de mails limité par défaut aux adresses personnelles (`Comm.adr`). Modèles `sms-v26-*` / `mail-v26-guide` (ajoutés d'office), variable {lien_vote} = `LIEN_GUIDE_VOTE` → page publique `voter.html` (guide de vote FNEC FP-FO) + PDF `elections/Guide_vote_FNEC_FP-FO_2026.pdf`.
- v56 : `js/destinataires.js` (`Dest`) : composer une liste de destinataires par cases à cocher (profil, situation, responsabilités, département, élections, joignabilité ; OU dans un bloc, ET entre blocs ; choix gardés en localStorage), retrait individuel, puis `Comm.envoyerSelection`. Boutons dans Mails & SMS types, Adhérents et Cahier de votants. v55 : `Comm.visuel` / `Comm.voir` / `Comm.png` (aperçu du message reçu).
- v57 : `js/smsprep.js` (`SmsPrep`) : SMS préparés sur l'ordinateur (`D.envoisPrep`, textes personnalisés figés), transportés par la sauvegarde Dropbox, envoyés un par un depuis le téléphone (page « SMS préparés », envoi noté dans les fiches).
- v58 : `D.envoisANoter` : chaque préparation d'envoi (CSV, copie cachée, un par un) garde la liste exacte des destinataires ; bloc « Envois préparés » sur la page Mails & SMS types (voir la liste, noter comme envoyé, renvoyer) ; `Comm.noterCSV()` note un envoi à partir du fichier CSV de publipostage.
- v63 : SMS préparés modifiables : « Trier les destinataires » (critères de `Dest` appliqués aux SMS en attente → retirer / ne garder qu'eux / déplacer vers un nouveau lot avec un autre modèle), « Ajouter des destinataires » (`Dest.ouvrir(lot)`), retrait individuel. v62 : `Sauv.redirect()` sans index.html (Dropbox depuis l'appli installée).
- v66 : `js/data-dsden18.js` (organigramme DSDEN 18 2026-2027, 126 personnes) intégré une fois dans les Contacts utiles (`Contacts.integrerDSDEN18`, flag `majFaites.dsden18_2026`) ; PDF dans `docs/`, lien dans l'onglet Personnels des DSDEN.
- v67 : `js/data-dsden-autres.js` (`ORGAS_DSDEN_2026` : DSDEN 28, 36, 45 + SAGIPE et SAGAH académiques + 37 chefs d'établissement de l'Indre) intégré une fois par DSDEN (`Contacts.integrerOrgas`, flags `majFaites.orga_DSDENxx`) ; chefs rattachés à leur UAI par `Contacts.rattacherChefs()` en fin de migrate. Postes 11xx du 28 convertis en 02 36 15 11 xx. Lignes « ? » à vérifier (surtout 45).
- `js/contacts.js` (v43) : « Contacts utiles » (menu Vie syndicale) — annuaire rectorat, DSDEN, inspection, chefs d'établissement, UD/UL FO, syndicats FNEC FP-FO. Données dans `D.contacts` (jamais dans le code : import CSV/VCF/Excel par l'administrateur, fichier `annuaire_academie_orleans_tours.csv`). Chaque fiche : source, **validité** (texte → date approchée `Contacts.dateDe`), état récente / à revoir / ancienne (6 et 18 mois), vérification (`verifieLe/verifiePar`), modification (`majLe/majPar`, `histo`). Un réimport ne remplace jamais une fiche modifiée ou créée dans l'application. Droits `ann.voir / ann.modifier / ann.importer` ; les modifications des membres sont des propositions (`D.contactsProp`) envoyées avec le retour et validées par l'administrateur (onglet « Propositions à valider », badge dans le menu). Courriels prénom.nom seulement en champ « présumé ».
- `js/videos.js` + `js/data-medias.js` : vidéos FNEC FP-FO, SNETAA-FO, podcasts « La Revue de presse des PLP ».
- `docs/Mode_emploi_frais_convocations.pdf` : mode d'emploi infographique pour les collègues.

## Sécurité (v40, audit du 28/11/2026)
- Identifiants : tout fichier reçu passe par `jsonSur()` et la base par `Ids.assainir()` (au `migrate`) ; ne jamais insérer dans un `onclick` une valeur qui n'est pas un identifiant vérifié.
- Retours des militants : `Votants.appliquerRetour(r, exp)` exige l'expéditeur vérifié par sa clé ; périmètre via `Secu.perimetreIds(u)`.
- Code personnel : `Auth.verifierPin(u, pin)` (PBKDF2 600 000, format `p2$`) ; ne plus comparer `hashPin` à la main.
- Chiffrement : `Crypto.ITER` = 600 000, champ `it` dans les fichiers. Sauvegardes toujours chiffrées.
- CSP dans `index.html` : ajouter tout nouveau service en ligne à `connect-src` / `img-src`.
- Restent à faire après le 10/12 : base chiffrée sur l'appareil, domaine dédié (Pupitre partage l'origine), SheetJS 0.20.3 (fichier à récupérer sur cdn.sheetjs.com, bloqué ici). Rapport d'audit : document « Audit de sécurité — Application SNETAA-FO Orléans-Tours (v39) ».
- Après le 10/12 : retirer toute la partie élections / cahier de votants, effacer les intentions de vote, garder un fichier de sympathisants (futurs adhérents) avec relances.

## Règles à respecter
- Aucune donnée personnelle d'adhérent dans le code public ; jamais la signature manuscrite dans le dépôt (elle reste dans les données de l'application).
- Sauvegardes Dropbox chiffrées par mot de passe obligatoire ; code d'invitation par SMS individuel.
- Photos des justificatifs : sur l'appareil et dans le PDF, jamais envoyées ailleurs ; seules les coordonnées nécessaires au calcul d'itinéraire partent vers l'IGN.
- Mails : ouverts dans Thunderbird (mailto), objet préfixé « [SNETAA-FO] » ; « SNETAA » sans « -FO » dans les mails au national ; capa@ pour les adhérents, contact@ pour le national et le rectorat.

## Méthode de travail
- Copie de travail → dépôt : copier sans les fichiers `tmp_*`, vérifier `git fetch` (une autre session peut publier), incrémenter `APP_VERSION` (core.js) et `CACHE` (sw.js), commit, push.
- Tests : Playwright (Chrome) sur un serveur local, création d'un compte de test, contrôle des calculs, de l'OCR sur des tickets d'essai, du PDF, des règles d'accès et de l'affichage à 390 px sans défilement horizontal.

## En attente / idées
- Améliorer la lecture des vrais relevés de péage mensuels (en attente d'exemples réels).
- Compléter les adresses des unions locales FO (Vierzon, Dreux, Vendôme…) ; Montargis, Gien, Pithiviers corrigées en v43 (site UD FO 45).
- Contacts utiles : adjoints des chefs d'établissement non trouvés ; SPASEEN-FO (fiches du site national en erreur) ; DSDEN 37 services issus d'un annuaire de 2024.
