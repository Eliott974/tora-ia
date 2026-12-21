# Monde 1 — Fondations des LLM (plan détaillé)

Public : quelqu'un qui utilise déjà des assistants IA et veut comprendre ce qui se passe « sous le capot » au niveau d'un ingénieur, sans écrire de code.
Fil rouge : chaque notion est reliée à une conséquence pratique (qualité, coût, latence, fiabilité).
Faits qui vieillissent : on évite les noms de modèles et les prix précis ; quand un chiffre est utile, on donne un **ordre de grandeur** et on le présente comme tel.

---

## Niveau 1 — Ce qu'est un LLM
**Objectifs** : expliquer qu'un LLM prédit le token suivant ; distinguer modèle de base et modèle assistant ; savoir ce qu'un LLM n'est pas.
**Notions** : modèle de langage, prédiction du token suivant, distribution de probabilités, génération token par token (autorégressive), paramètres (poids appris), pré-entraînement sur de grands corpus, modèle de base vs modèle ajusté pour suivre des instructions, connaissance figée à une date de coupure, absence d'accès au web sauf si on lui donne un outil.
**Pièges** : croire que le modèle « cherche » la réponse dans une base ; croire qu'il « se souvient » d'une conversation précédente (sans mémoire fournie, chaque appel repart de zéro) ; confondre l'application (chat, outils, mémoire) et le modèle lui-même ; croire que plus de paramètres = toujours meilleur pour toute tâche.
**Carte de cours (exemple)** : « Le ciel est… » → le modèle donne une probabilité à chaque suite possible (« bleu » 60 %, « gris » 20 %…) puis en choisit une, et recommence.

## Niveau 2 — Tokens et tokenisation
**Objectifs** : expliquer ce qu'est un token ; estimer un nombre de tokens ; comprendre pourquoi la tokenisation explique certains comportements.
**Notions** : token = morceau de texte (mot, sous-mot, ponctuation, espace) ; vocabulaire fixe ; tokenisation en sous-mots (BPE et variantes) ; ordre de grandeur en anglais ≈ 0,75 mot par token (≈ 4 caractères) ; le français, les langues moins représentées et le code produisent souvent plus de tokens pour le même sens ; chiffres et noms rares découpés en morceaux ; chaque modèle a son propre tokenizer ; facturation et limites exprimées en tokens.
**Pièges** : croire que 1 token = 1 mot ; croire qu'un nombre de tokens est identique d'un modèle à l'autre ; oublier que les espaces et la ponctuation comptent ; s'étonner qu'un modèle peine à compter les lettres d'un mot (il voit des tokens, pas des lettres).
**Carte (exemple)** : « anticonstitutionnellement » peut devenir plusieurs tokens comme « anti / constitution / nelle / ment ».

## Niveau 3 — La fenêtre de contexte
**Objectifs** : savoir ce qui occupe le contexte ; comprendre la différence entre limite de contexte et limite de sortie ; anticiper les effets d'un long contexte.
**Notions** : fenêtre de contexte = nombre maximal de tokens que le modèle traite en une fois (prompt système + historique + documents + résultats d'outils + réponse) ; limite de sortie séparée (max tokens) ; une conversation renvoie tout l'historique à chaque tour ; troncature ou erreur quand on dépasse ; l'information au milieu d'un très long contexte peut être moins bien exploitée (« lost in the middle ») ; coût et latence croissent avec la taille du contexte ; stratégies : résumer, ne garder que l'utile, récupérer à la demande (RAG).
**Pièges** : croire qu'un grand contexte garantit que tout sera bien utilisé ; oublier que la réponse consomme aussi des tokens ; croire que le modèle « garde » le document entre deux conversations ; confondre fenêtre de contexte et mémoire à long terme.
**Carte (exemple)** : une conversation de 30 messages renvoie les 30 messages à chaque nouvelle question.

## Niveau 4 — Embeddings et attention (conceptuel)
**Objectifs** : expliquer un embedding ; expliquer intuitivement l'attention ; relier attention et coût.
**Notions** : chaque token devient un vecteur (embedding) ; sens proche = vecteurs proches ; self-attention : chaque token « regarde » les autres et pondère leur importance ; plusieurs têtes d'attention captent différentes relations ; le coût de l'attention standard croît à peu près avec le carré de la longueur ; embeddings de phrase utilisés pour la recherche sémantique (lien avec le monde 4).
**Pièges** : croire que l'attention est une « explication » fiable du raisonnement ; confondre embeddings internes du modèle et modèles d'embeddings dédiés à la recherche ; croire qu'un vecteur contient une définition lisible.

## Niveau 5 — Le transformer de bout en bout
**Objectifs** : décrire le trajet d'un prompt dans le modèle ; distinguer prefill et génération ; comprendre le KV cache.
**Notions** : empilement de couches (attention + réseau feed-forward) ; information de position ; décodeur seul pour la génération ; phase de prefill (tout le prompt traité en parallèle) puis génération token par token ; KV cache (on garde les calculs des tokens précédents) ; pourquoi le temps jusqu'au premier token dépend surtout de la taille du prompt et le temps total surtout du nombre de tokens générés ; lien avec le cache de prompt chez les fournisseurs.
**Pièges** : croire que la réponse est calculée d'un bloc ; croire que générer 1 000 tokens prend le même temps que 100 ; confondre KV cache (dans une requête) et cache de prompt (entre requêtes).

## Niveau 6 — Paramètres d'échantillonnage
**Objectifs** : choisir des réglages selon la tâche ; prévoir l'effet de chaque paramètre.
**Notions** : temperature (aplatit ou accentue la distribution ; proche de 0 = choix les plus probables) ; top-k (garder les k tokens les plus probables) ; top-p / nucleus (garder le plus petit ensemble dont la probabilité cumulée atteint p) ; pénalités de fréquence et de présence (réduire les répétitions) ; séquences d'arrêt ; même à temperature 0, la sortie n'est pas toujours parfaitement identique d'un appel à l'autre ; en général on règle temperature ou top-p, pas les deux en même temps ; certains modèles ou modes (raisonnement étendu) imposent ou ignorent certains réglages.
**Pièges** : croire que temperature 0 rend le modèle « plus intelligent » ou plus juste ; croire qu'une temperature élevée apporte de la « créativité » sans coût en cohérence ; confondre top-k et top-p.

## Niveau 7 — Hallucinations et limites
**Objectifs** : expliquer pourquoi un LLM invente ; reconnaître les situations à risque ; choisir des parades.
**Notions** : le modèle produit du texte plausible, pas vérifié ; causes : information absente, date de coupure, question qui présuppose un faux fait, pression à répondre, détails rares (citations, références, chiffres) ; parades : fournir les sources (RAG), autoriser « je ne sais pas », demander des citations vérifiables, vérifier par un outil, baisser la temperature pour les tâches factuelles (aide, ne suffit pas) ; autres limites : calcul exact, comptage, logique sur de longues chaînes, actualité.
**Pièges** : croire qu'écrire « n'hallucine pas » suffit ; croire qu'une réponse sûre d'elle est correcte ; croire que le RAG supprime totalement les hallucinations.

## Niveau 8 — Entraînement et alignement
**Objectifs** : décrire les grandes étapes de fabrication d'un assistant ; comprendre ce que change chaque étape.
**Notions** : pré-entraînement (prédire le token suivant sur un très grand corpus) ; ajustement supervisé sur des exemples de dialogues (instruction tuning) ; apprentissage par renforcement à partir de préférences (RLHF) et approches voisines (par exemple, principes écrits utilisés pour guider l'entraînement) ; entraînement au raisonnement étendu ; alignement = faire en sorte que le modèle soit utile, honnête et évite de nuire ; le fine-tuning par l'utilisateur ajoute un style ou un format plus qu'il n'apprend de nouveaux faits de façon fiable.
**Pièges** : croire que le fine-tuning est la meilleure façon d'ajouter des connaissances (souvent : RAG) ; croire que l'alignement est un simple filtre ajouté après coup.

## Niveau 9 — Coûts et latence
**Objectifs** : estimer le coût d'un usage ; identifier les leviers de réduction.
**Notions** : facturation par token d'entrée et de sortie, la sortie coûtant généralement plusieurs fois plus cher que l'entrée ; coût d'une conversation qui croît à chaque tour ; cache de prompt (réutiliser un préfixe identique, moins cher et plus rapide) ; traitement par lots asynchrone moins cher quand l'attente est acceptable ; choisir un modèle plus petit pour les tâches simples ; latence = temps jusqu'au premier token + temps de génération ; streaming améliore la latence perçue, pas le temps total.
**Pièges** : ne regarder que le prix d'entrée ; oublier les tokens de raisonnement facturés en sortie ; croire que le streaming réduit le coût.

## Niveau 10 — Choisir un modèle
**Objectifs** : construire une grille de choix ; arbitrer local vs cloud, grand vs petit.
**Notions** : critères (qualité sur sa tâche, coût, latence, taille de contexte, multimodalité, confidentialité, disponibilité) ; tester sur ses propres cas plutôt que sur des classements publics ; quantification (réduire la précision des poids pour gagner en mémoire et en vitesse, au prix d'un peu de qualité) ; modèles ouverts (poids téléchargeables) vs fermés (API) ; local = contrôle et confidentialité, mais matériel et maintenance.
**Pièges** : choisir sur un classement général ; croire qu'un modèle local est automatiquement gratuit ; croire que le plus grand modèle est toujours le bon choix.

## Niveau 11 — Boss
15 exercices mélangeant les niveaux 1 à 10, au moins 5 cas pratiques ou diagnostics (ex. : facture qui explose, réponse inventée, réponses non reproductibles, réponse coupée en plein milieu).
