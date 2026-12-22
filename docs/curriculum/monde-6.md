# Monde 6 — Évaluation et qualité (plan détaillé)

Fil rouge : une impression n'est pas une mesure. On décide de ce qu'est une bonne réponse **avant** de regarder les résultats.
Déjà vu, à ne pas répéter : jeu de tests d'un prompt (monde 2, niveau 10), évaluation d'un RAG (monde 4, niveau 8), journal d'un agent (monde 3, niveau 10), calcul du coût d'un appel (monde 1, niveau 9).

| Niveau | Objectifs | Pièges |
|---|---|---|
| 1. Pourquoi évaluer | critères écrits, référence de départ, évaluation comme cahier des charges | juger sur trois exemples choisis |
| 2. Construire un jeu de tests | cas courants, limites, adverses ; part mise de côté ; données fictives | jeu trop facile ou trop proche des exemples du prompt |
| 3. Métriques | exactitude, précision, rappel, F1 ; classes rares | 99 % d'exactitude sans rien détecter |
| 4. LLM-juge | grille, comparaison par paires, biais, calibrage | croire le juge sans le comparer à des humains |
| 5. Évaluation humaine | consignes, double lecture, accord, évaluation à l'aveugle | confondre désaccord et erreur |
| 6. Tests de régression | seuils, cas bloquants, intégration continue, hasard | relancer jusqu'à ce que ça passe |
| 7. Observabilité et traces | trace, étape, identifiant ; données masquées | journaliser tout, ou rien d'utile |
| 8. Coûts et latence en production | percentiles, budget, alerte, coût par tâche réussie | la moyenne cache les pires cas |
| 9. Dérives | données, modèle, usages ; échantillonnage | croire qu'un système inchangé reste bon |
| 10. Diagnostiquer un système | reproduire, isoler, corriger, tester | corriger avant de reproduire |
| 11. Boss | mélange | |
