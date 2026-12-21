# Journal des décisions

Format : date — décision — pourquoi — alternatives écartées.

## 2026-12-21 — Phase 1

1. **Nom de travail « Tora IA », dossier `~/tora-ia`.** Projet séparé de `~/learning_app` (ancienne appli Streamlit, non réutilisée : elle est en Python avec un serveur, incompatible avec une PWA hors ligne).
2. **Preact + TypeScript + Vite.** Composants légers (environ 4 Ko), sortie 100 % statique, outillage gratuit et répandu. *Écartés : React (plus lourd), Svelte (bon choix aussi, mais écosystème de test un peu moins standard), JavaScript sans framework (l'interface est trop riche pour rester maintenable).*
3. **Service worker écrit à la main** plutôt qu'un plugin : contrôle total, aucun appel réseau caché, facile à tester.
4. **CSP stricte (`default-src 'self'`)** : garantit qu'aucune ressource externe n'est chargée, même par erreur.
5. **Polices système + sons synthétisés (Web Audio)** : zéro fichier tiers, zéro question de licence.
6. **Révision espacée Leitner à 5 boîtes (1/3/7/16/35 jours).** Simple, prévisible, testable. *Écarté pour l'instant : FSRS (plus précis selon ses benchmarks, mais plus complexe et surtout utile à grande échelle).*
7. **Gel de série gagné tous les 500 XP (max 2)** au lieu de le payer en XP : on ne perd jamais de progression.
8. **Coffres sans hasard frustrant** : toujours un cosmétique nouveau.
9. **Réponses uniquement tactiles** (pas de saisie libre) : correction fiable hors ligne, confortable sur iPhone.
10. **Notifications** : pas de rappel local possible sur iPhone sans serveur. On propose un fichier calendrier `.ics` généré localement, un guide Raccourcis iOS et un bandeau dans l'appli. *Écarté : Web Push (il faut un serveur, ce qui contredit la contrainte « 100 % local »).*
11. **Haptique** : `navigator.vibrate` quand il existe ; astuce non standard du `switch` sur iOS 18+, en bonus et sans garantie.
12. **Faits datés** : champ `volatile` + `source` + `verifiedAt` dans le contenu pour tout ce qui vieillit.
13. **Volume** : 110 niveaux, 1 250 exercices (11 par niveau, 15 par boss).
