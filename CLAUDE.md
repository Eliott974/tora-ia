# CLAUDE.md — Tora IA

Appli d'entraînement type Duolingo pour devenir ingénieur IA. PWA mono-joueur, 100 % locale, 100 % gratuite.
Le propriétaire ne sait pas coder et ne relit pas le code : Claude est responsable de la qualité, des tests et de la sécurité. Explications en français simple.

## Contraintes non négociables
- Gratuit : aucune dépendance, aucun compte, aucune API payante.
- Hors ligne après installation : **aucune requête réseau à l'exécution**, aucun traqueur, aucune analytique, aucun CDN, aucune police externe. CSP `default-src 'self'` à conserver.
- PWA installable sur iPhone (Safari) : manifest, service worker, icônes, écran de lancement. Mobile d'abord.
- Pas de backend, pas de comptes, pas de classement, pas de partage en ligne.
- **Pas de vies ni de cœurs** : une erreur ne bloque jamais la progression (seul le boss a un seuil de 80 % pour débloquer le monde suivant).
- Aucune donnée d'employeur, aucun nom d'entreprise interne, aucune donnée confidentielle dans le contenu.
- Interface et questions en français ; termes techniques en anglais (prompt, token, embedding, RAG, MCP, tool calling…).
- Aucun secret ni clé dans le dépôt.
- **Ne rien publier en ligne (push, GitHub Pages) sans accord explicite du propriétaire.**

## Stack
Preact + TypeScript + Vite. Dev uniquement : Vitest, Ajv, Playwright. Aucune autre dépendance à l'exécution sans l'inscrire et la justifier dans `docs/decisions.md`.

## Contenu pédagogique
- Fichiers JSON dans `content/`, validés par `content/schema.json`. Le texte du contenu est toujours affiché comme texte (jamais `innerHTML` / `dangerouslySetInnerHTML`).
- Chaque exercice : une seule vérité défendable, mauvaises réponses plausibles, explication détaillée + « piège à retenir ». Les explications enseignent : c'est la partie la plus importante.
- Options mélangées à chaque passage. Pas de question piège sur des détails sans importance.
- ≥ 30 % de cas pratiques (`cas`, `diagnostic`, `comparaison`) à partir du monde 3.
- Faits qui vieillissent (modèles, fonctionnalités d'outils, prix, lois) : `volatile: true` + `source` (doc officielle) + `verifiedAt`. Vérifier dans la doc officielle avant d'écrire. Préférer les concepts durables.
- Avant de construire un monde : écrire `docs/curriculum/monde-N.md` (leçons, objectifs, notions, pièges).
- Après chaque monde : relecture par un agent séparé (exactitude, clarté, ambiguïté, cohérence des corrections) et liste des corrections dans `docs/revues/`.

## Méthode
- Travail par phases (voir `docs/plan-application.md`) ; s'arrêter à la fin de chaque phase, résumer, dire quoi tester sur iPhone.
- Après chaque phase de code : revue par un agent séparé, correction, résumé des risques restants.
- Décisions dans `docs/decisions.md`. En cas d'ambiguïté : demander au propriétaire.
- Ne jamais supprimer ou affaiblir un test pour le faire passer.

## Commandes (à compléter en phase 2)
```bash
npm install          # installer
npm run dev          # serveur local de développement
npm test             # tests unitaires + validation du contenu
npm run test:offline # vérification hors ligne (Playwright)
npm run build        # build statique dans dist/
```
