# Relecture du contenu — monde 9 (22/12/2026)

125 exercices et 11 cartes relus par un agent séparé, en lecture seule, et comparés aux documentations officielles (Ollama, vLLM, GGUF, Docker, SQLite, PostgreSQL, pgvector). Aucune lettre de bonne réponse fausse, calculs justes, 89 exercices sans correction demandée. Toutes les corrections ci-dessous ont été appliquées.

## Erreurs de fond corrigées
- **n06-e06** : redémarrer un conteneur ne télécharge pas une nouvelle image. Le cas parle maintenant d'une réinstallation sur un nouveau serveur.
- **n08-e08** : une transaction seule n'empêche pas toujours une double réservation (il faut un verrou ou une réservation conditionnelle).
- **n11-e12** : c'est la suppression du conteneur qui efface les données, pas son redémarrage.
- **n08-e05** : DROP et TRUNCATE ajoutés aux commandes à surveiller.
- **n10-e07** : écart de quatre points, et non trois. **n06** (carte et e01) : images trompeuses remplacées.

## Autres corrections
- **Six exercices remplacés** (doublons) : n01-e02, n07-e09, n08-e07, n09-e09, n11-e06, n11-e11.
- **Onze textes à trous** : options absurdes remplacées par des options plausibles.
- Comportement d'Ollama au-delà du contexte : formulation prudente ; sources corrigées (n03-e07, n03-e10, n04-e01).
- Exemple de la carte du niveau 10 changé (il donnait la réponse).

## Non vérifié
- Comportement exact d'Ollama quand le texte dépasse le contexte (non documenté dans les pages consultées).
- Tendances de qualité selon le nombre de bits : largement admises, sans source officielle.
- Formats de modèles pouvant exécuter du code (n04-e05), clauses de licences (n01-e07), rapidité avec laquelle une clé publiée est trouvée (n07-e10).
- Conseils de méthode des niveaux 7, 9 et 10 : cohérents, sans source.
