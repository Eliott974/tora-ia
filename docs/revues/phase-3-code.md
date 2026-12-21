# Revue de code — phase 3 (21/12/2026)

Revue faite par un agent séparé, sans accès en écriture. Aucun défaut bloquant. Corrections faites ensuite, puis vérifiées par les tests.

## Importants (corrigés)
| # | Défaut | Correction | Preuve |
|---|---|---|---|
| 1 | « Relie » débordait de l'écran à 320 px en texte A++. | Colonnes qui ne débordent plus ; une seule colonne sur petit écran ou en grand texte ; défilement vers les définitions après le choix d'un terme. | Test e2e « aucun débordement » (échoue avec l'ancienne mise en page, vérifié). Ce test a aussi trouvé deux débordements que la revue n'avait pas vus : le panneau « Aujourd'hui » et le profil, corrigés. |
| 2 | Texte à trous : choix cachés sous le bouton fixe, sans consigne. | Consigne ajoutée ; les choix défilent à l'écran et reçoivent le focus. | Test e2e « bonne réponse » |
| 3 | Révisions bloquées sur « Préparation… » si un niveau ne se charge pas. | Écran d'erreur avec « Réessayer ». | — |
| 4 | Révisions bloquées pour toujours si une question disparaît du contenu. | Les questions orphelines sont retirées des révisions. | Test unitaire |
| 5 | Défi du jour exploitable (rejouer pour les XP et le badge « parfait »). | Décision : seule la première tentative du jour compte ; rejouer = entraînement sans XP ; le défi ne pioche que dans les niveaux terminés. | Tests unitaires et e2e |
| 6 | VoiceOver perdait le focus (ordre, trous, nouvelle question, écran de fin). | Focus déplacé explicitement à chaque étape. | À confirmer sur iPhone |

## Mineurs (corrigés)
- Relier : les définitions ne sont plus jamais alignées en face de leur terme (test sur 1 500 tirages).
- Une partie commencée avant minuit compte pour la veille (test).
- Date de dernière activité « dans le futur » : ramenée à aujourd'hui, la série ne se fige plus (test).
- Temps actif : un seul plafond par question ; le temps passé en arrière-plan ne compte pas.
- Lève-tôt : de 5 h à 7 h seulement (test) ; badge « Prudent » et gels accordés immédiatement après un export ou un coffre ; pluriel des gels.
- Verrou contre une double fin de partie.
- Défi : chargement des niveaux en parallèle.
- Couleurs du retour « repère l'erreur » cohérentes avec les icônes ; libellés de « relier » en texte enrichi ; mots longs coupés dans les trous et les puces.
- Tests : la bonne réponse de chaque type interactif est vérifiée comme juste ; `playToEnd` échoue au lieu de se taire ; aller-retour export/import des données v2 ; le test de débordement vérifie que le texte A++ est réellement actif (sans quoi il ne prouvait rien).

## Non corrigés, assumés
- Retirer un élément au milieu de « Remets dans l'ordre » décale les suivants (comportement simple et prévisible).
- Après la migration v1 → v2, un coffre d'objectif peut être redonné une fois le jour même (sans gravité).

## À vérifier sur iPhone
VoiceOver sur les 4 nouveaux types ; fluidité du toucher ; tigres et animations dans WebKit ; iPhone SE en A++ ; changement d'heure réel.
