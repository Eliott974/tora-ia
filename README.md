# Tora IA

Une appli d'entraînement quotidien, dans l'esprit de Duolingo, pour devenir ingénieur IA : 10 mondes, 110 niveaux, 1 253 exercices corrigés et expliqués. Gratuite, sans compte, sans publicité, sans traqueur. Une fois installée, elle marche sans connexion.

**L'appli : https://eliott974.github.io/tora-ia/**

## Installer sur iPhone

1. Ouvre l'adresse ci-dessus dans **Safari**.
2. Touche **Partager** (parfois rangé dans le menu de la barre d'adresse), puis **« Sur l'écran d'accueil »**.
3. Ouvre Tora depuis son icône, une première fois avec du réseau. Ensuite, elle marche hors ligne.

La progression faite dans Safari et celle de l'appli installée sont séparées : joue toujours depuis l'icône.

## Mode d'emploi

- **Parcours** : termine un niveau pour ouvrir le suivant. Une erreur ne bloque jamais. Seul le boss demande 80 % pour ouvrir le monde suivant, et tu peux le retenter autant que tu veux.
- **Pages** : balaye, ou touche « Suite ». Pour quitter un niveau, touche la croix en haut à gauche.
- **Révisions** : une question ratée revient après 1, 3, 7, 16 puis 35 jours, jusqu'à être maîtrisée.
- **Défi du jour** : 5 questions tirées des niveaux que tu as terminés.
- **Série** : une partie par jour suffit. Un gel (un tous les 500 XP, deux en réserve au maximum) protège un jour manqué.
- **Rappel** : Réglages → Rappel quotidien crée un fichier. Enregistre-le dans Fichiers, puis ouvre-le pour l'ajouter au Calendrier.

## Protéger sa progression

Tout est enregistré **uniquement sur ton téléphone**. Supprimer l'icône efface la progression, et iOS peut aussi effacer les données d'une appli web.

- **Exporter**, une fois par semaine : Réglages → « Exporter ma progression » → « Enregistrer dans Fichiers ». L'appli te le rappelle.
- **Changer de téléphone, ou tout récupérer** : installe l'appli, puis Réglages → « Importer une sauvegarde ».

## Mettre à jour

Quand une nouvelle version existe, un bandeau « Mettre à jour » apparaît sur la carte (il faut du réseau). La progression est conservée. Ferme ensuite complètement l'appli et rouvre-la.

## En cas de problème

| Problème | Solution |
|---|---|
| Pas de bandeau de mise à jour | Attends 10 minutes, ferme complètement l'appli et rouvre-la avec du réseau. |
| Pas de son | Vérifie le bouton silencieux, le volume, puis Réglages → Effets sonores. |
| Pas de vibration | Selon la version d'iOS, elles peuvent être indisponibles. |
| « Impossible d'enregistrer la progression » | Exporte tout de suite ta progression (Réglages) avant de fermer l'appli, puis libère de la place sur l'iPhone. |
| « Lecture du stockage impossible » | Touche « Relancer ». Ne supprime pas l'icône. |
| Progression disparue | Importe ta dernière sauvegarde. |

## Entretien du contenu

136 questions portent sur des informations qui vieillissent (outils, modèles, lois). Chacune a une source officielle et une date de vérification. Tous les trois mois environ, demande à Claude Code :

> Lance `npm run perimes`, revérifie chaque information dans sa source officielle, corrige ce qui a changé et mets les dates à jour.

À revérifier en priorité après le 16 février 2027 : monde 8, niveaux 3, 7 et 8, car Claude Code a annoncé un changement du mode plan. La commande est alors `npm run perimes -- 30`.

## Pour développer

Il faut Node.js 24 ou plus récent.

```bash
npm install                      # une fois
npx playwright install chromium  # une fois, pour les tests
npm run dev                      # http://localhost:5173
npm test                         # contenu et tests unitaires
npm run test:offline             # construction et tests dans un navigateur
npm run perimes                  # informations à revérifier
```

Preact, TypeScript et Vite. Aucun serveur : `npm run build` produit des fichiers statiques dans `dist/`, publiés sur la branche `gh-pages`. Le contenu est dans `content/`, les choix techniques dans [docs/decisions.md](docs/decisions.md), les règles de travail dans [CLAUDE.md](CLAUDE.md).
