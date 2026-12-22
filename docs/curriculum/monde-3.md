# Monde 3 — Agents et skills (plan détaillé)

Public : quelqu'un qui sait écrire un prompt testé et veut confier des tâches à plusieurs étapes à un agent, sans perdre le contrôle.
Fil rouge : un agent, c'est un modèle, des outils et une boucle. Sa qualité dépend surtout de ce qu'il voit, de ce qu'il peut faire et de ce qui l'arrête.
Faits qui vieillissent : le format des skills (niveau 9) est vérifié dans la documentation officielle. Aucun nom d'outil du marché, aucun prix.
Règle : au moins 30 % de cas, diagnostics ou comparaisons par niveau.

## Niveau 1 — Qu'est-ce qu'un agent
**Objectifs** : distinguer appel simple, workflow fixe et agent ; choisir le plus simple qui suffit.
**Pièges** : appeler « agent » n'importe quel chatbot ; choisir un agent quand les étapes sont connues.

## Niveau 2 — La boucle agentique
**Objectifs** : suivre la boucle décider → agir → observer ; savoir qui exécute l'outil ; fixer des conditions d'arrêt.
**Pièges** : croire que le modèle exécute lui-même ; oublier que l'historique est renvoyé à chaque tour.

## Niveau 3 — Planification
**Objectifs** : découper en étapes vérifiables ; réviser un plan ; savoir s'en passer.
**Pièges** : plan suivi malgré une découverte contraire ; plan trop détaillé trop tôt.

## Niveau 4 — Mémoire
**Objectifs** : distinguer contexte, résumé et mémoire persistante ; choisir quoi garder ; corriger un souvenir périmé.
**Pièges** : tout garder ; mémoriser une information non vérifiée ou sensible.

## Niveau 5 — Outils pour agents
**Objectifs** : nommer, décrire et limiter un outil ; renvoyer des erreurs utiles ; moindre privilège.
**Pièges** : outils qui se ressemblent ; outil tout-puissant ; résultats énormes.

## Niveau 6 — Sous-agents et orchestration
**Objectifs** : savoir quand déléguer ; écrire une bonne mission ; paralléliser sans conflit.
**Pièges** : sous-agent sans contexte ; deux agents qui modifient la même chose ; coût multiplié.

## Niveau 7 — Gestion des erreurs
**Objectifs** : distinguer erreur passagère et définitive ; limiter les essais ; prévoir repli et validation humaine.
**Pièges** : relancer une action non répétable ; erreur masquée ; boucle sans progrès.

## Niveau 8 — Instructions système d'agent
**Objectifs** : objectif, limites, critères de fin, conduite en cas de doute.
**Pièges** : absence de critère de fin ; règle sans raison ; contradiction avec les outils disponibles.

## Niveau 9 — Concevoir une skill
**Objectifs** : écrire une description qui déclenche ; répartir instructions, ressources et scripts ; divulgation progressive.
**Pièges** : description vague ; tout mettre dans le fichier principal ; installer une skill inconnue sans la lire.

## Niveau 10 — Limites et risques
**Objectifs** : repérer les actions irréversibles, la dérive d'objectif et les coûts ; doser l'autonomie.
**Pièges** : confirmation demandée pour tout (donc plus lue) ; confiance dans le compte rendu de l'agent.

## Niveau 11 — Boss
15 exercices mêlant les niveaux 1 à 10.
