# Plan général des 10 mondes

Chaque monde compte 10 niveaux et 1 boss (11 exercices par niveau, 15 par boss, seuil du boss : 80 %).
Difficulté : niveaux 1 à 3 = notions et définitions, 4 à 7 = mécanismes et compromis, 8 à 10 = cas réels et diagnostic.
Le plan détaillé de chaque monde (objectifs, notions, pièges, exemples) sera écrit dans `monde-N.md` juste avant de construire ses niveaux.

---

## Monde 1 — Fondations des LLM *(Tora en kimono d'élève)*
1. **Ce qu'est un LLM** : prédiction du token suivant, modèle de base contre modèle assistant, ce qu'un LLM n'est pas (base de données, moteur de recherche).
2. **Tokens et tokenisation** : sous-mots (BPE), pourquoi le français et le code coûtent plus de tokens, ordres de grandeur tokens/mots.
3. **Fenêtre de contexte** : entrée + sortie, limite de sortie, effet « perdu au milieu », coût d'un long contexte.
4. **Embeddings et attention (conceptuel)** : vecteurs de sens, self-attention, têtes multiples, pourquoi le coût croît avec la longueur.
5. **Transformer de bout en bout** : couches, positions, décodage autorégressif, KV cache, prefill contre génération.
6. **Échantillonnage** : temperature, top-p, top-k, pénalités de fréquence et de présence, sorties déterministes ou non.
7. **Hallucinations et limites** : causes (complétion plausible, date de coupure, contexte manquant), parades, calibration.
8. **Entraînement et alignement** : pré-entraînement, fine-tuning supervisé, RLHF et alternatives, raisonnement étendu, ce que « alignement » veut dire.
9. **Coûts et latence** : prix entrée/sortie, cache de prompt, traitement par lots, temps jusqu'au premier token, débit.
10. **Choisir un modèle** : grands et petits modèles, multimodal, quantification (idée), local contre cloud, ouvert contre propriétaire.
11. 🐯 **Boss du monde 1**

## Monde 2 — Prompt engineering *(bandeau de calligraphe)*
1. **Anatomie d'un bon prompt** : tâche, contexte, contraintes, format attendu, critères de réussite.
2. **Clarté et spécificité** : instructions positives, public visé, éviter l'implicite.
3. **Rôles et prompt système** : ce qui va dans le système et ce qui va dans le message utilisateur, persona, limites.
4. **Few-shot** : choisir et varier les exemples, biais introduits par les exemples, nombre utile.
5. **Structurer avec des balises** : séparer instructions et données (balises XML, délimiteurs), documents longs en premier.
6. **Sorties structurées** : JSON, schémas, sorties contraintes, validation et nouvelle tentative.
7. **Raisonnement** : laisser réfléchir avant de répondre, raisonnement étendu, quand c'est inutile.
8. **Chaînage de prompts** : découper une tâche, passer les résultats, vérifier entre deux étapes.
9. **Anti-patterns** : instructions contradictoires, majuscules et menaces, prompts trop longs, demandes de « ne pas halluciner ».
10. **Itérer et versionner** : jeu de tests, changer une seule chose à la fois, historique des versions, régressions.
11. 🐯 **Boss du monde 2**

## Monde 3 — Agents et skills *(armure légère de samouraï)* — ≥ 30 % de cas pratiques
1. **Qu'est-ce qu'un agent** : workflow fixe contre agent, boucle percevoir → décider → agir → observer.
2. **La boucle agentique** : appels d'outils successifs, condition d'arrêt, budget d'itérations.
3. **Planification** : décomposition, plan révisable, mode plan, quand ne pas planifier.
4. **Mémoire** : contexte, résumé et compactage, mémoire persistante dans des fichiers, oubli volontaire.
5. **Outils pour agents** : bien nommer, décrire, limiter ; outils trop larges ; principe du moindre privilège.
6. **Sous-agents et orchestration** : délégation, contexte isolé, parallélisme, coût, schémas orchestrateur et exécutants.
7. **Gestion des erreurs** : nouvelles tentatives, repli, boucles infinies, validation humaine.
8. **Écrire des instructions système d'agent** : objectifs, limites, critères de fin, ton, exemples.
9. **Concevoir une skill** : description qui déclenche, instructions, ressources et scripts, divulgation progressive.
10. **Limites et risques** : actions irréversibles, dérive d'objectif, coût qui explose, surveillance.
11. 🐯 **Boss du monde 3**

## Monde 4 — RAG *(lunettes de bibliothécaire)*
1. **Pourquoi le RAG** : connaissances privées ou récentes, RAG contre fine-tuning contre contexte long.
2. **Ingestion et découpage** : taille, chevauchement, découpage par structure, métadonnées.
3. **Embeddings** : choix du modèle, multilingue, normalisation, similarité cosinus.
4. **Bases vectorielles** : index approximatifs (HNSW, IVF), filtres par métadonnées, compromis vitesse/rappel.
5. **Recherche hybride** : mots-clés (BM25) + vecteurs, fusion des classements, termes exacts et codes.
6. **Reranking** : cross-encoder, top-k en deux étages, coût contre gain.
7. **Construire le prompt RAG** : ordre des passages, citations, consigne « réponds seulement si c'est dans les sources ».
8. **Évaluer un RAG** : rappel de la recherche, fidélité, pertinence, jeu de questions de référence.
9. **Échecs courants** : mauvais découpage, PDF mal extraits, question vague, seuils mal réglés, documents en double.
10. **Mettre à jour et faire évoluer** : ré-indexation incrémentale, versions d'index, réécriture de requête, RAG agentique.
11. 🐯 **Boss du monde 4**

## Monde 5 — Outils, MCP et intégrations *(ceinture à outils)*
1. **Tool calling** : le modèle propose un appel, l'application l'exécute, renvoie le résultat ; tour par tour.
2. **Schémas d'outils** : JSON Schema, types, champs requis, énumérations, descriptions qui guident.
3. **API REST** : verbes, codes de statut, pagination, limites de débit, idempotence.
4. **Authentification** : clés d'API, jetons, OAuth 2 (rôles, consentement, portées), où ranger les secrets.
5. **MCP : les bases** : hôte, client, serveur ; outils, ressources, prompts ; transports local et distant.
6. **MCP en pratique** : choisir ou écrire un serveur, permissions, confiance envers un serveur tiers.
7. **Webhooks et événements** : push contre interrogation régulière, signatures, nouvelles tentatives, doublons.
8. **Automatisation sans code** : Make, n8n, Power Automate ; déclencheurs, étapes, quand passer au code.
9. **Fiabilité des appels** : délais d'expiration, nouvelles tentatives avec attente croissante, disjoncteur, journalisation.
10. **Concevoir une intégration complète** : de la demande métier à l'outil, gestion des erreurs, tests.
11. 🐯 **Boss du monde 5**

## Monde 6 — Évaluation et qualité *(blouse de laborantin)*
1. **Pourquoi évaluer** : les ressentis trompent, la non-régression, l'évaluation comme spécification.
2. **Construire un jeu de tests** : cas typiques, cas limites, cas adverses, taille utile, données réalistes.
3. **Métriques** : exactitude, précision/rappel, correspondance exacte, métriques de texte et leurs limites.
4. **LLM-juge** : grilles, comparaison par paires, biais (position, longueur, complaisance), calibrage avec des humains.
5. **Évaluation humaine** : accord entre annotateurs, consignes, coût.
6. **Tests de régression** : lancer à chaque changement de prompt ou de modèle, seuils, intégration continue.
7. **Observabilité et traces** : ce qu'il faut journaliser, identifiants de trace, lire une trace d'agent.
8. **Coûts et latence en production** : suivi par fonctionnalité, budgets, alertes.
9. **Dérives** : changement de modèle, changement des données, échantillonnage de la production, boucle de retour.
10. **Diagnostiquer un système** : de la plainte utilisateur à la cause, en passant par les traces et le jeu de tests.
11. 🐯 **Boss du monde 6**

## Monde 7 — Sécurité, données et conformité *(cape et bouclier)*
1. **Panorama des risques** : injection de prompt, fuite de données, actions non voulues, contenus nuisibles.
2. **Injection de prompt directe et indirecte** : documents, pages web, e-mails, résultats d'outils.
3. **Défenses** : séparation des données et des instructions, moindre privilège, confirmation humaine, filtres et leurs limites.
4. **Fuites de données** : dans les prompts, les journaux, les sorties, l'entraînement des fournisseurs ; minimisation.
5. **Droits d'accès et cloisonnement** : RAG avec permissions par document, multi-utilisateurs, bacs à sable.
6. **Gestion des clés et passerelles de modèles** : coffre-fort à secrets, rotation, passerelle centrale, quotas.
7. **RGPD** : base légale, minimisation, durée de conservation, droits des personnes, sous-traitants, transferts.
8. **AI Act** : approche par niveaux de risque, pratiques interdites, obligations de transparence, calendrier (vérifié à la date d'écriture).
9. **Journalisation et audit** : traçabilité sans stocker de données sensibles, conservation, investigation.
10. **Cas de crise** : réagir à une fuite ou à une injection réussie, post-mortem.
11. 🐯 **Boss du monde 7**

## Monde 8 — Claude Code et développement assisté par IA *(bandeau de codeur)*
*(Contenu vérifié dans la documentation officielle au moment de l'écriture, avec date de vérification.)*
1. **Ce qu'est Claude Code** : agent de code dans le terminal, l'application et l'IDE ; lecture, modification, exécution.
2. **CLAUDE.md et mémoire de projet** : quoi y mettre, niveaux (personnel, projet), garder court et vrai.
3. **Permissions et modes** : demander avant d'agir, accepter les modifications, mode plan, mode auto ; règles d'autorisation.
4. **Mode plan et méthode de travail** : explorer, planifier, coder, vérifier ; petites étapes.
5. **Commandes et skills** : commandes slash, skills, description qui déclenche, quand créer une skill.
6. **Sous-agents** : contexte séparé, spécialisation, revue par une seconde session.
7. **Hooks** : événements, automatiser formatage et tests, bloquer une action dangereuse.
8. **MCP dans Claude Code** : connecter des outils, portée, confiance.
9. **Vérifier du code sans savoir le lire** : tests, preuves d'exécution, revue indépendante, signaux d'alerte (tests supprimés, erreurs masquées, secrets dans le code).
10. **Workflows d'équipe** : Git, branches, pull requests, règles partagées, CI.
11. 🐯 **Boss du monde 8**

## Monde 9 — Systèmes locaux et infrastructure *(casque de chantier)*
1. **Pourquoi du local** : confidentialité, coût, hors ligne ; limites de qualité.
2. **Matériel** : VRAM, mémoire unifiée, bande passante mémoire, taille de modèle et mémoire nécessaire.
3. **Quantification en détail** : 16, 8 et 4 bits, formats (GGUF…), perte de qualité, calcul de mémoire.
4. **Ollama et outils pour le poste de travail** : télécharger, lancer, API locale compatible, limites.
5. **Servir à plusieurs : vLLM et équivalents** : traitement par lots continu, débit contre latence, mémoire paginée.
6. **Conteneurs** : image, conteneur, volumes, ports ; pourquoi Docker simplifie le déploiement.
7. **Secrets et environnements** : variables d'environnement, `.env` hors Git, dev/test/prod.
8. **Bases de données** : relationnelle, document, vectorielle, SQLite contre Postgres, sauvegardes.
9. **Notions de déploiement** : hébergement statique, serveur, serverless, GPU dans le cloud, supervision.
10. **Local contre cloud : décider** : coût total, volumétrie, données sensibles, qualité requise, étude de cas.
11. 🐯 **Boss du monde 9**

## Monde 10 — Former et accompagner *(toge de maître)*
1. **Apprentissage des adultes** : motivation, expérience, besoin d'utilité immédiate.
2. **Concevoir une formation** : objectifs observables, progression, évaluation alignée.
3. **Cas pratiques** : les construire réalistes, avec des données fictives, du simple au complexe.
4. **Vulgariser** : analogies justes et leurs limites, éviter le jargon, démonstrations.
5. **Ateliers et démonstrations en direct** : préparer un plan B, gérer les questions, faire pratiquer.
6. **Documentation** : guides, FAQ, fiches réflexes ; écrire pour être lu.
7. **Mesurer l'adoption** : utilisateurs actifs, cas d'usage, satisfaction ; éviter les métriques de vanité.
8. **Mesurer le gain de temps** : mesure avant/après, échantillons, honnêteté sur les limites.
9. **Résistance au changement** : peurs légitimes, ambassadeurs, petites victoires.
10. **Bâtir une communauté de pratique** : partage de prompts et de skills, gouvernance légère, amélioration continue.
11. 🐯 **Boss final — Architecte IA** : examen qui mélange les 10 mondes.
