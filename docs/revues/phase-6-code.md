# Revue de code — phase 6 (22/12/2026)

Revue faite par un agent séparé, en lecture seule, qui a aussi essayé l'appli construite dans Chromium.

## Bloquant (corrigé)
| Défaut | Correction | Preuve |
|---|---|---|
| L'appli se figeait à la dernière page de certains cours (14 niveaux en 320 px, 9 sur iPhone SE en texte A++) : le bouton passait sur deux lignes, la page rétrécissait, et le nombre de pages oscillait sans fin. | Pied et barre de hauteur fixe, libellés courts sur une ligne, et garde-fou contre l'oscillation dans `Pager`. | `pages.spec.ts` va maintenant jusqu'à la dernière page de chaque cours et exercice, y compris en 320×568 et en A++. |

## Importants (corrigés)
- Double tape sur « Suite » qui sautait la page suivante ou validait une réponse : boutons du bas ignorés 350 ms après chaque changement de page (test e2e pour « Vérifier »).
- Relier, un terme à la fois : défaire une paire annonçait encore « Tout est relié » (test e2e).
- « Revoir la question » mélangeait à nouveau les réponses : même ordre conservé (test e2e).
- « Revoir la question » n'était pas mesuré : ajouté à l'écran de mesure ; Relier corrigé s'affiche en liste quand les colonnes ne tiennent pas.
- Geste retour d'iOS pendant une partie : demande confirmation au lieu de perdre les réponses (test e2e ; à confirmer sur l'appli installée).

## Mineurs (corrigés)
Animation de changement de page coupée ; second doigt pendant un balayage ; terme à relier gardé dans la zone fixe ; défilement déclenché par VoiceOver converti en changement de page ; focus après « Revoir » ; accueil des révisions et du défi en 320 px ; sons en attente après une interruption.

## Assumé
- Revenir de la question à l'explication repart de sa première page.

## À vérifier sur iPhone
VoiceOver ; geste retour dans l'appli installée ; vibrations ; ajout du fichier de rappel au Calendrier depuis Fichiers.
