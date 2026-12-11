# Résultats des élections professionnelles 2026 — académie d'Orléans-Tours

Outils hors application qui ont servi, le soir du 10/12/2026, à mettre en forme les résultats proclamés au rectorat.

- `data.json` : les 23 scrutins (voix, sièges, inscrits, votants, blancs ; résultats 2022 du CSA-A).
- `listes_fo.json` : listes FNEC FP-FO déposées au CSA-A et à la CAPA 2nd degré (ordre de la liste).
- `gen.py` : compte rendu 2 pages par scrutin (2026 + comparaison 2022) et recueil avec page de bilan FO :
  `python3 gen.py sortie.pdf SYNTH csaa capa2 …`
- `cr.py` : compte rendu « résultats 2026 seuls » (CSA et CAPA en tête avec les listes FO, puis tous les scrutins, puis récapitulatif des sièges) :
  `python3 cr.py sortie.pdf adherents.json`
  où `adherents.json` = `{"csaa": ["NOM Prénom", …], "capa2": [...]}` désigne les adhérents SNETAA à surligner.
  **Ce fichier d'adhésion ne doit jamais être versé dans le dépôt** (donnée syndicale personnelle).

Bilan FO : 16 sièges sur 174 (CSA-A 1, CAPA 2nd degré 2, CSA-SD 28/37/41/45 : 1/3/1/1, CAPD 28 : 1, CAPD 37 : 4, CCP contractuels enseignants 1, CCP AED-AESH 1).
Points restant à vérifier sur les PV : inscrits du CSA-SD 45, petits chiffres du CSA-SD 18, écart d'une voix au PV de la CAPA perdir, inscrits/votants de la CAPD 45.
