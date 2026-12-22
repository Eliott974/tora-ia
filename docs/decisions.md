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

## 2026-12-21 — Phase 2

14. **Plugin Preact pour Vite retiré** : il tirait une dépendance avec 5 alertes de sécurité modérées. La JSX est configurée directement dans Vite (zéro alerte `npm audit`).
15. **Seule requête réseau possible à l'exécution : la vérification de mise à jour du service worker, vers le site d'origine uniquement** (aucune donnée personnelle). Safari la fait de toute façon pour toute appli web installée. Hors ligne, elle échoue silencieusement. Sans elle, impossible de recevoir les nouveaux mondes.
16. **Service worker : `ignoreVary`** lors de la lecture du cache. Sans cela, l'appli ne démarrait pas hors ligne quand le serveur envoie un en-tête `Vary` (détecté par le test automatique).
17. **Pas de rechargement au premier lancement** : la page ne se recharge que lors d'une vraie mise à jour (bandeau « Mettre à jour »).
18. **Écrans de lancement non mis en cache** par le service worker (iOS garde le sien à l'installation) : 12 images de moins à télécharger.
19. **Contenu chargé niveau par niveau** (petits fichiers séparés), tous mis en cache à l'installation.
20. **Format d'exercice figé dès la phase 2** pour les 10 types (schéma + contrôle qualité). Les types « à choix » (QCM, vrai-faux, cas, diagnostic, comparaison, estimation) sont jouables ; ordre, relier, trous et repère l'erreur arrivent en phase 3.
21. **Estimation** : les tranches restent affichées dans l'ordre croissant (exception assumée à la règle du mélange, sinon l'exercice perd son sens).
22. **Test sur iPhone en phase 2 via le réseau local** (`npm run iphone`) : l'interface est testable, mais pas l'installation hors ligne, qui exige HTTPS. Le test complet de l'installation se fera sur GitHub Pages en phase 7, avec ton accord.
23. **Pas d'anti-« farm » supplémentaire** : un boss raté rapporte les XP de ses bonnes réponses à chaque essai, et « Rejouer mes erreurs » donne 5 XP par bonne réponse. Se tromper exprès rapporte moins que bien répondre ; l'appli est mono-joueur, l'effort reste récompensé.
24. **Version minimale visée : iOS 16.4** (installation, couleurs `color-mix`, unités `dvh`). Les iPhone plus anciens ne sont pas pris en charge.
25. **Plusieurs onglets ouverts sur ordinateur** : le dernier qui enregistre l'emporte. Risque accepté (usage principal : l'appli installée sur iPhone, une seule fenêtre).
26. **Jamais d'écriture avant une lecture réussie du stockage** ; les données illisibles sont copiées sous `save-backup-<date>` avant tout remplacement.
27. **Contrôle anti-biais dans le contenu** : la bonne réponse ne doit pas être la plus longue dans plus de 50 % des questions à choix unique d'un niveau (bloquant).

## 2026-12-21 — Mascotte et phase 3

28. **Mascotte redessinée en style plat** (demande du propriétaire) : formes pleines, sans contour, ombres en aplat, grands yeux. Tigre original, aucun élément repris d'une autre marque. Galerie de contrôle visible uniquement en développement (`#/galerie`).
29. **Format de sauvegarde v2** : statistiques (badges) et paliers de gel. Migration v1 → v2 testée ; les paliers d'XP déjà franchis ne donnent pas de gels rétroactifs.
30. **Série** : un jour compte dès qu'une partie (niveau, erreurs rejouées, révisions, défi) est terminée. Les jours manqués sont couverts automatiquement par les gels disponibles ; s'il n'y en a pas assez, la série repart à 1 et les gels restants ne sont pas gaspillés. Horloge revenue en arrière : aucun effet.
31. **Objectif quotidien** : temps actif mesuré question par question (120 s maximum par question, 1 h maximum par partie). Premier passage de l'objectif dans la journée = 1 coffre.
32. **Coffres** : objectif quotidien et premier succès d'un boss. Toujours un cosmétique nouveau, sinon 50 XP.
33. **Révisions** : lots de 15 questions, 5 XP par bonne réponse ; elles comptent dans la précision (contrairement à « Rejouer mes erreurs »).
34. **Défi du jour** : 5 questions tirées des niveaux débloqués, même tirage toute la journée (graine = date), +30 XP la première fois ; rejoué = moitié des XP.
35. **54 badges** (exigence : 40).
36. **Interactions au toucher uniquement** pour ordre, relier, trous, erreur (pas de glisser-déposer) : plus fiable sur iPhone et accessible à VoiceOver.
37. **Carte** : le défilement automatique vers le prochain niveau garde visible le panneau « Aujourd'hui ».
38. **Défi du jour : seule la première tentative du jour compte** (score, XP, badge). Rejouer reste possible pour s'entraîner, sans XP. Le défi pioche uniquement dans les niveaux terminés.
39. **Une partie appartient au jour où elle a commencé** (pas d'effet de bord à minuit).
40. **Mise en page : aucune grille ne peut déborder** (`minmax(0, …)`) ; passage en une colonne sous 380 px ou en texte A++. Test automatique à 320 px en A++ sur tous les écrans.

## 2026-12-22 — Premier test dans le simulateur iPhone (iPhone 18 Pro)

41. **Test de l'installation possible en local** : le simulateur iOS traite `localhost` comme sûr. Installation, hors ligne et mise à jour s'y vérifient sans publier l'appli (complète la décision 22).
42. **Partage iOS sans `title`** : sinon « Enregistrer dans Fichiers » crée un second fichier `text.txt` à côté de la sauvegarde.
43. **Bandeaux importants collés en haut de l'écran** (mise à jour, erreur de stockage, messages des réglages) : la carte défile toute seule et les cachait.
44. **Espaces insécables ajoutés à l'affichage** (`src/lib/typo.ts`), jamais dans le contenu ni dans les extraits de code.
45. **Comparaisons : réponses numérotées 1, 2, 3**, car A et B désignent déjà les deux versions comparées.

## 2026-12-22 — Phase 4 : contenu des mondes 1 à 5

46. **Deux contrôles contre les réponses devinables**, bloquants dans `npm run validate` : par niveau, la bonne réponse ne peut être la plus longue que dans la moitié des questions à choix unique ; par monde, au plus 70 % de bonnes justifications plus longues (vrai-faux) et 70 % de réponses « A » ou « B » (comparaisons). En cas d'alerte, on allonge les mauvaises réponses, on n'assouplit pas la règle.
47. **MCP : on enseigne la version de juillet 2026** (sans session). Les parties dépréciées (roots, sampling) et les prix des outils d'automatisation ne sont pas enseignés.
48. **Règles enseignées « par défaut »** quand un fournisseur prévoit une exception (ex. modèles d'embeddings annoncés compatibles) : l'exception est citée et l'exercice marqué `volatile`.

## 2026-12-22 — Phase 5 : contenu des mondes 6 à 10

49. **Textes à trous : trois options du même registre.** Les options fantaisistes se devinent sans rien savoir ; elles ont été remplacées dans les mondes 6 à 10 après la relecture du monde 9.
50. **« Une skill » au féminin** dans tout le contenu.
51. **Claude Code (monde 8)** : on enseigne les principes, et les détails du produit sont marqués `volatile`. Niveaux 3, 7 et 8 à revérifier après le 16/02/2027 (changement annoncé des demandes en mode plan).
52. **Droit (monde 7)** : repères généraux seulement, avec renvoi vers la personne compétente ; l'appli ne donne pas de conseil juridique.
53. **Formation et adoption (monde 10)** : principes prudents, aucun pourcentage ni étude citée sans source ; les idées reçues ne sont mentionnées que pour les corriger.
54. **Vrai ou faux : le premier choix est définitif** (une consigne l'annonce). Les justifications, affichées ensuite, laissaient deviner la réponse alors qu'on pouvait encore la changer. Une erreur ne bloque toujours pas la progression.

## 2026-12-22 — Phase 6 : lecture sans défilement, sons, rappel

55. **Aucun défilement vertical dans un niveau** (demande du propriétaire après son premier test sur iPhone), sans réduire la police. Le cours, les questions, les explications, le rappel et la fin de partie passent sur des pages à balayer ou à faire avancer avec « Suite ». Le découpage dépend de l'écran et de la taille du texte. La carte, le profil, les badges, la garde-robe et les réglages restent des listes qui défilent.
56. **Explications moins répétitives** : la bonne réponse n'est affichée qu'une fois ; une séquence, des paires ou un texte déjà justes ne sont pas répétés. Aucun texte de cours n'a été supprimé. « Passer » saute la fin de l'explication, « Revoir la question » montre la question corrigée.
57. **Énoncé et réponses ensemble** : si tout ne tient pas, la situation passe sur une première page, et la question reste avec ses réponses.
58. **Relier** : si les deux colonnes ne tiennent pas, un terme à la fois avec toutes les définitions dessous.
59. **Sons synthétisés** (aucun fichier), en mode « ambiant » : le bouton silencieux de l'iPhone les coupe et la musique en cours continue.
60. **Vibrations sur iPhone sans garantie** : elles reposent sur un interrupteur natif caché, qu'iOS peut ignorer selon la version.
61. **Rappel quotidien par le Calendrier** (fichier `.ics`), et message sur la carte si la série du jour n'est pas encore assurée après l'heure choisie.
62. **Outil de mesure `#/mesure`** (développement uniquement) : affiche chaque cours et chaque exercice dans tous ses états et signale tout texte coupé.
63. **Pas d'historique de navigation dans l'appli installée sur iPhone** (test du propriétaire) : iOS faisait glisser une vieille image de l'écran précédent puis quittait la partie. Le geste depuis le bord gauche tourne maintenant la page précédente, comme un balayage normal ; on quitte avec la croix, qui demande confirmation. Dans Safari et sur Android, l'historique est conservé.
64. **La protection contre la double tape ne s'applique plus après un balayage** : elle avalait la première tape sur « Continuer ».

## 2026-12-22 — Phase 7 : derniers tests et mode d'emploi

65. **Simulation de plus d'un an** (`tests/parcours-sim.ts`) avec les vraies règles et le vrai contenu : le parcours se termine, la sauvegarde reste intacte, chaque badge peut être gagné. Elle a révélé que le badge « Combo ×20 » était impossible (15 questions au maximum par partie) : il devient « Combo ×15 ».
66. **Texte noir ou blanc selon la couleur du monde** (`src/lib/color.ts`), pour un contraste d'au moins 4,5:1. Les couleurs des mondes n'ont pas changé.
67. **`npm run perimes`** liste les informations à revérifier, groupées par source officielle.
68. **La carte annonce la fin du parcours** au lieu de promettre d'autres niveaux.
