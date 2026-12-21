# Revue de code — phase 2 (21/12/2026)

Revue faite par un agent séparé, sans accès en écriture. Corrections faites ensuite, puis vérifiées par les tests.

## Bloquants (corrigés)
| # | Défaut | Correction | Test qui le prouve |
|---|---|---|---|
| B1 | Une sauvegarde vierge pouvait écraser la vraie progression (lecture ratée au démarrage, sauvegarde d'une version plus récente, sortie de l'appli avant la fin du chargement). | Aucune écriture tant que la lecture n'a pas réussi ; copie de secours des données illisibles ; bandeau « Relancer ». | `tests/store.test.ts` (6 tests) |
| B2 | Après une mise à jour sur GitHub Pages (cache serveur de 10 min), le service worker pouvait mélanger l'ancien `index.html` et les nouveaux fichiers : écran blanc. | Téléchargement des fichiers en contournant le cache HTTP (`cache: 'reload'`). | e2e « mise à jour publiée sous un sous-dossier… » (échoue si on retire la correction, vérifié) |

## Importants (corrigés)
- I1 Chargement infini si un niveau ne se charge pas → écran d'erreur + « Réessayer ».
- I2 Fin de niveau écrite après 250 ms seulement → écriture immédiate, écriture avant d'appliquer une mise à jour, écoute de `pagehide`, bandeau de mise à jour masqué pendant un niveau.
- I3 Une double tape sur « Vérifier » sautait l'explication → protection de 450 ms (test e2e).
- I4 Connexion IndexedDB jamais recréée après une coupure iOS → nouvelle tentative automatique, fermeture propre sur `versionchange`.
- I5 Mise à jour impossible dans la même session que la première installation → rechargement déclenché par la demande de l'utilisateur (test e2e sans rechargement initial).
- I6 Safari et l'appli installée ont des stockages séparés sur iOS → bandeau d'avertissement quand l'appli est ouverte dans Safari.

## Mineurs
Corrigés : accès direct à un niveau verrouillé (M1, test e2e), précision faussée par « Rejouer mes erreurs » (M3, test), types d'exercice non jouables refusés par le contrôleur (M4), date d'export comparée en heure locale (M5), profil au niveau maximal (M6), taille du fichier vérifiée avant lecture (M8), échec d'import signalé (M9), double tape sur « Exporter » (M10), base et cache propres au dossier de publication (M11), défilement respectant « Réduire les animations » et couleur de barre d'état suivant le thème (M14), libellés VoiceOver des groupes de boutons (M15), icônes Vrai/Faux après correction (M16), focus sur le titre du retour (M17), contraste du combo et des options atténuées, tigres décoratifs masqués à VoiceOver (M19), clé manquante (M20).

Non corrigés, assumés (voir decisions.md) : M2 (XP des boss ratés et des erreurs rejouées), M12 (plusieurs onglets sur ordinateur), M13 (iOS 16.4 minimum), M18 (piège du focus dans les fenêtres : phase 6). M7 (série et gels) : prévu en phase 3.

## Restent à vérifier sur un vrai iPhone
Stockage séparé Safari / appli installée ; feuille de partage pour l'export et import depuis Fichiers ; reprise après longue mise en arrière-plan ; installation et mise à jour en HTTPS (phase 7) ; encoche et barre du bas en texte A++ ; VoiceOver.
