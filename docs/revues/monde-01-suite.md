# Relecture du contenu — monde 1, niveaux 4 à 11 (22/12/2026)

92 exercices relus en entier par un agent séparé, en lecture seule. Tous les calculs ont été refaits. 63 exercices jugés sans défaut ; les autres ont été corrigés ci-dessous.

## Corrections faites
- **Chiffres incohérents** : n09-e05 (la facture est multipliée par 6, pas par 3) ; n11-e01 (coût par message, et non total) ; n09-e11 (95 % d'entrée au lieu de 85 %).
- **Fait daté** : n06 (carte et e05). Des API récentes ne proposent plus temperature, top-p et top-k. Vérifié dans la documentation officielle, marqué `volatile`.
- **Exactitude** : n04-e10 (l'attention agit aussi pendant la génération) ; n04-e04 (l'exemple contredisait la règle « on ne regarde pas la suite ») ; n09-e04 (délai compatible avec un traitement par lots).
- **Ambiguïtés levées** : n10-e02 (« gratuit à l'usage »), n11-e13 (ordre), n11-e02 (extrait abrégé), n06-e11.
- **Réponses devinables** : la bonne réponse des comparaisons était « B » 7 fois sur 8, quatre ont été inversées ; n05-e04 et e09, n06-e01, n11-e04 et cinq vrai-faux rééquilibrés ; la carte du boss ne donne plus une réponse ; la carte n04 donne moins directement celle de e03.
- **Mauvaises réponses peu plausibles** : n04-e07, n08-e07, n11-e04.
- **Forme** : n05-e10, n07-e11, n10-e09, étiquette de n06-e02.

## Nouveaux contrôles automatiques (bloquants)
Par monde, à partir de 6 cas : la bonne justification d'un vrai-faux n'est pas la plus longue dans plus de 70 % des cas ; les comparaisons ne donnent pas la même lettre dans plus de 70 % des cas.

## Assumé
- n11-e06 (boss) reprend volontairement la notion de n05-e07, avec la réponse inversée.

## Non vérifié sur source
Affirmations générales jugées sur connaissances : prix d'écriture du cache, raisonnement facturé en sortie, part des paramètres dans le feed-forward, perte due à la quantification. Elles sont formulées avec prudence (« en général », « souvent »).
