# Monde 2 — Prompt engineering (plan détaillé)

Public : quelqu'un qui écrit déjà des prompts et veut passer de l'intuition à une méthode d'ingénieur.
Fil rouge : un prompt est une **spécification** qu'on teste, pas une formule magique.
Faits qui vieillissent : on n'enseigne pas de syntaxe propre à un fournisseur ni d'astuce liée à une version de modèle ; on enseigne des principes durables, à vérifier par des tests.

## Niveau 1 — Anatomie d'un bon prompt
**Objectifs** : reconnaître les cinq briques (tâche, contexte, contraintes, format, critères de réussite) ; trouver la brique qui manque.
**Pièges** : ajouter des mots au lieu d'informations ; croire que toutes les briques sont toujours nécessaires.

## Niveau 2 — Clarté et spécificité
**Objectifs** : remplacer les adjectifs flous par des critères observables ; dire ce qu'on veut plutôt que ce qu'on ne veut pas ; expliquer le pourquoi.
**Pièges** : confondre long et précis ; laisser de l'implicite ; contraintes impossibles à vérifier.

## Niveau 3 — Rôles et prompt système
**Objectifs** : répartir règles durables (système) et demande du moment (utilisateur) ; utiliser un rôle à bon escient.
**Pièges** : croire que le rôle apporte des connaissances ; mettre un secret dans le prompt système ; le prendre pour une barrière de sécurité.

## Niveau 4 — Few-shot
**Objectifs** : choisir des exemples variés, justes et représentatifs ; repérer les biais qu'ils créent.
**Pièges** : exemples tous semblables, ordre ou étiquettes déséquilibrés, exemple qui contredit la consigne.

## Niveau 5 — Structurer avec des balises
**Objectifs** : séparer consignes, données et exemples ; placer les longs documents avant la question ; désigner une partie par son nom.
**Pièges** : croire que les balises protègent contre l'injection ; balises incohérentes ; croire à des noms magiques.

## Niveau 6 — Sorties structurées
**Objectifs** : choisir entre consigne, exemple et sortie contrainte par un schéma ; valider et relancer ; prévoir les valeurs absentes.
**Pièges** : confondre format valide et contenu juste ; champ obligatoire qui force l'invention ; relances sans limite.

## Niveau 7 — Raisonnement
**Objectifs** : savoir quand laisser réfléchir ; séparer réflexion et réponse finale ; mesurer le gain.
**Pièges** : raisonnement inutile sur une tâche simple ; prendre le raisonnement affiché pour une preuve.

## Niveau 8 — Chaînage de prompts
**Objectifs** : découper une tâche ; définir ce qui passe d'une étape à l'autre ; placer des contrôles ; paralléliser.
**Pièges** : erreurs qui se propagent ; découpage excessif ; perte d'information entre deux étapes.

## Niveau 9 — Anti-patterns
**Objectifs** : reconnaître contradictions, empilement de règles, menaces, négations sans alternative, demandes impossibles.
**Pièges** : corriger chaque cas par une règle de plus ; garder des consignes devenues inutiles.

## Niveau 10 — Itérer et versionner
**Objectifs** : jeu de tests, une modification à la fois, historique des versions, retour en arrière.
**Pièges** : juger sur un seul exemple ; régler le prompt sur les cas de test jusqu'à ne réussir que ceux-là.

## Niveau 11 — Boss
15 exercices mêlant les niveaux 1 à 10, au moins 6 cas pratiques, diagnostics ou comparaisons.
