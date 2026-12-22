# Monde 9 — Systèmes locaux et infrastructure (plan détaillé)

Fil rouge : local ou cloud est un choix de **contraintes** (données, volume, qualité, personnes pour l'entretien), pas une question de principe.
Déjà vu : quantification en intuition (monde 1, niveau 10), secrets (monde 5, niveau 4).

Niveaux : 1 Pourquoi du local ; 2 Matériel ; 3 Quantification en détail ; 4 Ollama et poste de travail ; 5 Servir à plusieurs : vLLM ; 6 Conteneurs ; 7 Secrets et environnements ; 8 Bases de données ; 9 Notions de déploiement ; 10 Local contre cloud ; 11 Boss.

## Faits vérifiés le 22/12/2026
- **Ollama** (docs.ollama.com/faq, /cloud, /api/openai-compatibility) : écoute par défaut sur 127.0.0.1:11434 ; API compatible OpenAI (sous-ensemble) ; modèle gardé 5 minutes en mémoire ; certains modèles « cloud » ne tournent pas en local. Le contexte par défaut varie selon les pages : on n'enseigne aucun chiffre, seulement « le vérifier ».
- **vLLM** (docs.vllm.ai/en/latest) : traitement par lots continu, PagedAttention, serveur compatible OpenAI, plusieurs matériels.
- **GGUF** (huggingface.co/docs/hub/gguf) : poids et métadonnées dans un fichier ; un « 4 bits » occupe environ 4,5 bits par poids.
- **Docker** (docs.docker.com) : image immuable ; ce qui est écrit dans un conteneur disparaît avec lui ; un volume persiste.
- **SQLite** (sqlite.org/whentouse.html) : lecteurs multiples, un seul écrivain à la fois ; à éviter en accès direct par le réseau.
