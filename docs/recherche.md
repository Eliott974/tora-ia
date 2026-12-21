# Recherche — ce qui marche en formation IA et en apprentissage ludique

*Synthèse rédigée le 21/12/2026. Idées reprises, jamais de texte ni de visuel copié.*

## Ce que font bien les références

| Source | Ce qui est bien fait | Idée reprise pour Tora |
|---|---|---|
| **Duolingo** | Leçons très courtes, série quotidienne, gel de série, célébrations des paliers, chemin visuel. Leur propre blog relie l'atteinte d'une série de 7 jours à une forte hausse de la complétion (chiffre interne, non vérifié de façon indépendante). | Série + flamme, gel de série (max 2 en réserve), animation aux paliers 3/7/30/100 jours, carte en chemin sinueux. **Sans vies ni cœurs.** |
| **Critiques de la gamification** (étude arXiv sur Duolingo, The Decision Lab « streak creep ») | La pression de la série peut prendre le pas sur l'envie d'apprendre ; perdre une longue série pousse certains à abandonner. | Gel de série gagné automatiquement, perte de série adoucie (« record » conservé et mis en valeur), aucune notification culpabilisante. |
| **Brilliant** | On apprend en résolvant, pas en lisant ; retour pendant que le raisonnement est encore frais ; la confusion est normale. | Cartes de cours très courtes, puis exercices immédiats ; l'explication après chaque réponse est le cœur du produit. |
| **Recherche en sciences cognitives** (revue sur l'effet de test, Karpicke 2025, Butler & Roediger) | Se tester bat la relecture ; un retour explicatif renforce l'effet et corrige les fausses idées que les QCM peuvent installer. | Chaque question a une explication détaillée + un « piège à retenir » ; révisions espacées ; types variés (pas que du QCM). |
| **Anthropic Academy / Claude Academy** | Cours gratuits et courts, du débutant à l'avancé (Claude Code, skills, MCP, API), avec certificats. Le catalogue évolue vite. | Progression du concept vers la pratique ; contenu sur Claude Code vérifié dans la doc officielle au moment de l'écriture. |
| **Hugging Face (cours MCP, Agents, LLM)** | Unités « fondamentaux » puis unités « cas d'usage », quiz à la fin de chaque unité. | Mondes = unités, boss en fin de monde, cas pratiques qui montent en puissance. |
| **DeepLearning.AI (short courses)** | Cours de 1 à 2 h centrés sur un sujet précis ; récompense de fin simple. | Niveaux mono-sujet de 5 à 8 minutes. |
| **OpenAI Cookbook** | Recettes concrètes et classées (RAG, évaluations, conception pilotée par les évals) ; contenu ancien archivé avec avertissement. | Cas pratiques ancrés dans des situations réelles ; métadonnée « vérifié le » sur les faits qui vieillissent. |
| **Microsoft Learn / Google Skills Boost** | XP, niveaux, badges, trophées de parcours ; défis à durée limitée. | XP et niveaux de joueur, badges par monde, défi du jour. (Pas de ligues : appli mono-joueur.) |
| **roadmap.sh (AI Engineer)** | Une carte claire des sujets : LLM, inférence, embeddings, bases vectorielles, RAG, prompts, agents. | Vérification que les 10 mondes couvrent bien le socle attendu d'un ingénieur IA. |

## Contraintes techniques vérifiées (iPhone / Safari)

- **Notifications** : sur iPhone, une appli web installée sur l'écran d'accueil peut recevoir des notifications push depuis iOS 16.4, **mais uniquement envoyées par un serveur**. Safari n'a pas d'API pour programmer une notification locale. Une appli 100 % locale ne peut donc pas envoyer de rappel fiable. → Alternatives honnêtes : (1) l'appli génère un **fichier calendrier (.ics)** de rappel quotidien à l'heure choisie, avec alarme, à importer dans Calendrier ; (2) un guide pas à pas pour une **automatisation Raccourcis** iOS « tous les jours à 19 h, ouvrir Tora » ; (3) un bandeau de rappel dans l'appli.
- **Vibrations** : `navigator.vibrate()` **n'existe pas dans Safari iOS**. Il existe une astuce non standard (case à cocher de type `switch`, iOS 18+) qui déclenche un léger retour haptique. → On l'utilise si elle marche, sinon rien ; vibrations classiques sur Android/ordinateur.
- **Effacement des données** : la règle d'effacement après 7 jours sans visite concerne Safari ; une appli installée sur l'écran d'accueil a son propre compteur, et WebKit accorde plus facilement le stockage persistant à ces applis. Ce n'est pas une garantie. → Demande de stockage persistant au lancement, **export de sauvegarde** facile et rappel régulier d'exporter.

## Choix de conception qui en découlent

1. **Apprendre en faisant** : carte de cours de 5 à 10 lignes, puis 8 à 12 exercices ; l'explication est la partie la plus soignée.
2. **Motivation sans punition** : XP, série, gel, combos, coffres, cosmétiques. Une erreur ne bloque rien, elle revient simplement en révision.
3. **Révision espacée Leitner à 5 boîtes** : simple, prévisible et testable. FSRS est plus précis selon ses propres benchmarks, mais c'est surtout utile pour des milliers de cartes révisées pendant des années. Le format de données permettra de changer plus tard.
4. **Variété des formats** : 11 types d'exercices, au moins 30 % de cas pratiques dès le monde 3, difficulté de la définition vers le raisonnement sur des cas réels.
5. **Faits datés** : tout fait qui vieillit (noms de modèles, fonctionnalités d'outils, prix) porte une source et une date de vérification ; on privilégie les concepts durables aux détails de version.

## Sources consultées
- Duolingo : https://blog.duolingo.com/how-duolingo-streak-builds-habit · https://blog.duolingo.com/duolingo-streak-research/
- Critiques : https://arxiv.org/pdf/2203.16175.pdf · https://thedecisionlab.com/fr-CA/insights/consumer-insights/streak-creep-the-perils-of-too-much-gamification
- Brilliant : https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/ · https://brilliant.org/help/why-brilliant/
- Effet de test : https://pmc.ncbi.nlm.nih.gov/articles/PMC10409703 · https://learninglab.psych.purdue.edu/downloads/2025/2025_Karpicke_Retrieval_Based_Learning_Review.pdf · https://www.cmu.edu/teaching/resources/instructionalstrategies/activelearningstrategies/retrievalpractice/
- Anthropic Academy : https://anthropic.skilljar.com/ · https://claude.com/resources/courses
- Hugging Face : https://huggingface.co/learn/mcp-course/unit0/introduction
- DeepLearning.AI : https://tinkerllm.com/blog/deeplearning-ai-short-courses-review/
- OpenAI Cookbook : https://developers.openai.com/cookbook
- Microsoft Learn / Google : https://learn.microsoft.com/en-us/answers/questions/2284512/how-do-xp-points-work-in-microsoft-learn · https://cloud.google.com/blog/topics/training-certifications/the-arcade-with-google-cloud-game-helps-boost-cloud-skills
- roadmap.sh : https://roadmap.sh/ai-engineer
- Notifications iOS : https://github.com/Jack-Fox01/Milky/issues/3 · https://www.mobiloud.com/blog/pwa-push-notifications/
- Vibration : https://developer.mozilla.org/docs/Web/API/Vibration_API · https://caniuse.com/mdn-api_navigator_vibrate · https://www.mintlify.com/lochie/web-haptics/advanced/browser-support
- Stockage : https://webkit.org/?p=14403 · https://www.theregister.com/2020/03/26/apple_relax_were_not_totally/
- Révision espacée : https://expertium.github.io/Benchmark.html · https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm
