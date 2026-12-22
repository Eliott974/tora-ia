# Plan de l'application — Tora IA

> Nom de travail : **Tora IA** (« tora » = tigre en japonais). La mascotte s'appelle **Tora**. Nom modifiable avant la phase 2.

## 1. Écrans

| Écran | Contenu |
|---|---|
| **Accueil / Carte** | Chemin sinueux vertical : mondes (bannière colorée + Tora dans la tenue du monde), niveaux en pastilles (verrouillé / disponible / terminé / parfait, avec une icône différente pour chaque état, pas seulement une couleur), boss en fin de monde. En haut : flamme de série, XP, gels, coffres. |
| **Carte de cours** | 5 à 10 lignes + un exemple concret. Bouton « C'est parti ». Toujours consultable pendant le niveau via « Rappel ». |
| **Exercice** | Barre de progression, consigne, zone de réponse, bouton « Vérifier ». Puis un panneau de retour : ✓ ou ✗ (icône + texte + couleur), explication détaillée, « Piège à retenir », pour les cas pratiques une conséquence expliquée pour chaque choix. Compteur de combo. |
| **Fin de niveau** | Score, XP gagnés (détaillés), série, badges débloqués, coffre éventuel, Tora en célébration ou en encouragement, boutons « Rejouer mes erreurs » et « Continuer ». |
| **Révisions du jour** | Questions ratées arrivées à échéance (Leitner), nombre affiché sur l'accueil. |
| **Défi du jour** | 5 questions tirées de tout le contenu déjà débloqué, le même tirage pour toute la journée (graine = date). |
| **Profil / Stats** | Niveau de joueur et titre, précision par monde, 5 notions les plus ratées, temps passé, calendrier de régularité, record de série. |
| **Badges** | Grille d'au moins 40 badges (obtenus / à obtenir avec la condition visible). |
| **Garde-robe de Tora** | Tenues, couleurs, accessoires débloqués via les coffres. |
| **Réglages** | Objectif quotidien (5/10/15 min), thème (clair/sombre/auto), taille du texte (4 crans), sons, haptique, heure de rappel + fichier calendrier, export / import, réinitialisation (double confirmation), état du stockage persistant, date du dernier export. |

## 2. Mécaniques de jeu (règles précises, toutes testées automatiquement)

- **Déblocage** : les niveaux d'un monde s'ouvrent dans l'ordre ; terminer le boss (≥ 80 %) ouvre le monde suivant. Un niveau normal est « terminé » dès qu'on va au bout (aucun seuil : une erreur ne bloque jamais). Tout niveau terminé peut être rejoué.
- **XP** : bonne réponse 10 XP ; bonus de combo (+2 par bonne réponse à partir de 3 d'affilée, plafonné à +10) ; niveau fini +20 ; niveau parfait +15 ; boss réussi +50 ; révision réussie 5 XP ; défi du jour fini +30. Rejouer un niveau rapporte la moitié des XP (pas de farm infini, mais ça reste utile).
- **Niveaux de joueur** : seuils croissants (environ 25 paliers). **10 titres** : Apprenti → Curieux → Bricoleur de prompts → Explorateur → Artisan → Praticien → Ingénieur → Ingénieur confirmé → Expert → Architecte IA.
- **Série** : un jour compte dès qu'on termine une activité (niveau, révision ou défi). Le jour change à minuit, heure locale. Un jour manqué consomme automatiquement un gel s'il y en a un. Sinon la série repart à 0, le record est conservé.
- **Gel de série** : 1 gel gagné tous les 500 XP cumulés (max 2 en réserve). On ne dépense pas ses XP.
- **Objectif quotidien** : temps actif passé dans les exercices (5/10/15 min). L'atteindre donne un coffre.
- **Combos** : à 3, 5 et 10 bonnes réponses d'affilée, effet visuel + son + haptique.
- **Coffres** : gagnés à la fin d'un boss, à l'objectif quotidien et aux paliers de série. Un coffre donne toujours un cosmétique **non encore possédé** (pas de doublon, pas de hasard frustrant) ou, si tout est débloqué, des XP.
- **Révision espacée (Leitner, 5 boîtes)** : une question ratée va en boîte 1. Échéances : boîte 1 → 1 jour, 2 → 3 jours, 3 → 7 jours, 4 → 16 jours, 5 → 35 jours. Réussie, elle monte d'une boîte ; ratée, elle redescend en boîte 1. Après la boîte 5, elle est « maîtrisée ».
- **Badges (≥ 40)** : séries (3, 7, 14, 30, 60, 100, 365 jours), mondes terminés (10), boss parfaits, niveaux parfaits (1, 10, 50), combos (5, 10, 15), vitesse (niveau sans erreur en moins de 3 min), régularité (objectif atteint 7 jours de suite), révisions (50, 200 maîtrisées), défis du jour (7, 30), explorateur de types (avoir réussi chaque type d'exercice), oiseau de nuit / lève-tôt, retour après une pause, sauvegarde exportée, etc.

## 3. Types d'exercices (11)

`qcm` (une ou plusieurs bonnes réponses) · `vrai-faux` (avec justification à choisir) · `ordre` · `relier` · `trous` · `erreur` (repère l'erreur dans un prompt, une instruction système ou un schéma d'outil) · `comparaison` (A ou B et pourquoi) · `cas` (scénario de 3 à 5 lignes, retour sur chaque choix) · `diagnostic` (lire une sortie ou une trace et trouver la cause) · `estimation` (ordre de grandeur en tranches) · `boss` = mélange de tous les types.

Toutes les réponses se donnent en touchant l'écran (pas de saisie libre, qu'on ne peut pas corriger de façon fiable hors ligne). Les options sont mélangées à chaque passage.

## 4. Architecture technique

- **Preact + TypeScript + Vite.** Preact donne des composants et un état comme React pour environ 4 Ko, donc une appli rapide sur iPhone et facile à maintenir. Vite transforme tout en fichiers statiques embarqués, sans aucun serveur ni CDN, et reste gratuit et très répandu.
- **Aucune dépendance à l'exécution en dehors de Preact.** Outils de développement uniquement : Vite, TypeScript, Vitest (tests), Ajv (validation des schémas JSON), Playwright (test hors ligne).
- **Polices** : celles du système (`ui-rounded` donne SF Pro Rounded sur iPhone). Rien à télécharger.
- **Sons** : synthétisés en direct avec la Web Audio API, donc aucun fichier et aucun problème de droits.
- **Tigre** : SVG dessiné à la main, composé en couches (corps, expression, tenue, accessoire) pour combiner les humeurs et les cosmétiques.
- **Service worker écrit à la main** : met en cache toute l'appli à l'installation, puis ne fait plus aucune requête vers l'extérieur.
- **Politique de sécurité du contenu (CSP)** dans la page : interdit tout chargement venant d'un autre site, même en cas de bug.
- **Contenu** : `content/monde-NN/niveau-NN.json`, validé par `content/schema.json` à chaque build et à chaque test. Le texte du contenu est toujours affiché comme du texte, jamais interprété comme du HTML.
- **Stockage** : IndexedDB (petit module maison), numéro de version du format et migrations successives testées. `navigator.storage.persist()` est appelé au lancement.
- **Sauvegarde** : export en fichier `.json` (partager / enregistrer dans Fichiers sur iPhone), import avec validation et aperçu avant d'écraser.

## 5. Modèle de données (sauvegarde)

```
{ version, createdAt, settings{dailyGoalMin, theme, textScale, sound, haptics, reminderTime},
  player{xp, freezes, freezesEarnedAtXp, streak{current, best, lastActiveDay}, activeSecondsByDay{}},
  levels{ [levelId]: {completed, bestScore, perfect, attempts, lastPlayed} },
  answers{ [exerciseId]: {seen, correct, wrong, box, dueDay} },
  badges{ [badgeId]: unlockedAt }, cosmetics{owned[], equipped{}}, chests, lastExportAt }
```

## 6. Format d'un exercice (exemple QCM)

```json
{ "id": "m1-n03-e07", "type": "qcm", "difficulty": 3, "tags": ["temperature"],
  "question": "…", "options": [{"id": "a", "text": "…", "correct": true, "feedback": "…"}],
  "explanation": "…", "trap": "…",
  "volatile": false, "source": null, "verifiedAt": null }
```
`volatile: true` signale un fait qui vieillit ; il impose `source` et `verifiedAt`.

## 7. Qualité et tests

- **Tests unitaires** : série (jours, gels, fuseaux, changement d'heure), XP, niveaux de joueur, déblocages, Leitner, badges, coffres, migrations, export/import (aller-retour identique, fichier corrompu refusé).
- **Tests de contenu** : schéma respecté, au moins une bonne réponse, une seule si le type l'exige, identifiants uniques, pas de question en double (comparaison du texte normalisé), explications de longueur minimale, nombre d'exercices par niveau, part de cas pratiques par monde, répartition des types.
- **Test hors ligne (Playwright)** : premier chargement, puis coupure réseau, rechargement, parcours d'un niveau. Le test échoue si une seule requête part vers l'extérieur. Un contrôle statique vérifie aussi qu'aucune URL externe n'apparaît dans les fichiers produits.
- **Revue par agent séparé** après chaque phase (code) et après chaque monde (contenu).

## 8. Estimation du volume de contenu

10 mondes × (10 niveaux de 11 exercices + 1 boss de 15) = **1 250 exercices** et 110 niveaux.
