# Monde 4 — RAG (plan détaillé)

RAG : retrieval-augmented generation, ou génération appuyée sur une recherche.
Fil rouge : un RAG est une **chaîne** (préparer, chercher, trier, rédiger). Avant d'accuser le modèle, on regarde ce qu'il a reçu.
Faits qui vieillissent : aucun nom de produit ni de modèle d'embeddings ; tailles et seuils présentés comme des points de départ à mesurer.
Règle : au moins 30 % de cas, diagnostics ou comparaisons par niveau.

## Niveau 1 — Pourquoi le RAG
**Objectifs** : expliquer la chaîne ; choisir entre RAG, contexte long, fine-tuning et simple requête à une base.
**Pièges** : croire que le RAG supprime les hallucinations ; croire que le modèle apprend les documents.

## Niveau 2 — Ingestion et découpage
**Objectifs** : extraire un texte propre ; découper selon la structure ; chevauchement ; métadonnées.
**Pièges** : tableaux cassés ; morceau incompréhensible hors de son contexte.

## Niveau 3 — Embeddings
**Objectifs** : similarité de sens, cosinus, normalisation, multilingue ; même modèle pour documents et questions.
**Pièges** : proche ne veut pas dire vrai ; comparer des vecteurs de modèles différents ; négation et chiffres.

## Niveau 4 — Bases vectorielles
**Objectifs** : recherche exacte ou approchée ; HNSW et IVF en intuition ; filtres ; compromis vitesse et rappel.
**Pièges** : base spécialisée inutile à petite échelle ; droits d'accès filtrés trop tard.

## Niveau 5 — Recherche hybride
**Objectifs** : forces des mots-clés (BM25) et des vecteurs ; fusion par rangs (RRF).
**Pièges** : additionner des scores qui n'ont pas la même échelle.

## Niveau 6 — Reranking
**Objectifs** : deux étages ; différence entre bi-encodeur et cross-encoder ; nombre de candidats.
**Pièges** : un reranker ne retrouve pas un passage absent des candidats.

## Niveau 7 — Construire le prompt RAG
**Objectifs** : délimiter et numéroter les passages ; citer ; savoir dire « pas trouvé » ; traiter les contradictions.
**Pièges** : citation présente mais fausse ; trop de passages ; document qui contient des ordres.

## Niveau 8 — Évaluer un RAG
**Objectifs** : mesurer séparément recherche et rédaction ; rappel, précision, fidélité ; jeu de référence avec questions sans réponse.
**Pièges** : une seule note globale ; questions écrites en recopiant les documents.

## Niveau 9 — Échecs courants
**Objectifs** : diagnostiquer extraction, découpage, recherche, prompt, doublons, versions.
**Pièges** : changer de modèle avant d'avoir lu les passages reçus.

## Niveau 10 — Mettre à jour et faire évoluer
**Objectifs** : indexation incrémentale, suppression, changement de modèle d'embeddings, réécriture de question, RAG agentique.
**Pièges** : document supprimé mais toujours dans l'index ; mélange de deux modèles.

## Niveau 11 — Boss
15 exercices mêlant les niveaux 1 à 10.
