# Monde 5 — Outils, MCP et intégrations (plan détaillé)

Fil rouge : relier un modèle au monde réel, c'est surtout prévoir **qui a le droit**, **ce qui se répète** et **ce qui échoue**.
Sources vérifiées le 22/12/2026 : spécification MCP 2026-07-28, documentation Claude (tool use), MDN et RFC 9110 (HTTP), oauth.net, documentation n8n et Power Automate.
Faits qui vieillissent : les exercices qui reposent sur un détail de MCP, d'OAuth ou d'un outil précis sont marqués `volatile` ; les principes généraux ne le sont pas. Noms des automatisations (m05-n08-e02) : Power Automate (learn.microsoft.com/en-us/power-automate/flow-types), n8n (docs.n8n.io/key-concept-glossary.md), Make (help.make.com/create-your-first-scenario). On n'enseigne pas les parties de MCP dépréciées (roots, sampling), ni les prix.

## Niveau 1 — Tool calling
**Objectifs** : suivre l'aller-retour demande, exécution, résultat ; valider avant d'exécuter ; appels parallèles.
**Pièges** : croire que le modèle exécute ; oublier de renvoyer l'erreur.

## Niveau 2 — Schémas d'outils
**Objectifs** : types, champs requis, énumérations, descriptions ; validation par le programme.
**Pièges** : champ requis que personne ne connaît ; schéma valide mais valeur absurde.

## Niveau 3 — API REST
**Objectifs** : verbes, codes de statut, pagination, limites de débit, idempotence.
**Pièges** : 200 ne veut pas dire « bon résultat » ; première page prise pour le tout.

## Niveau 4 — Authentification
**Objectifs** : identité et autorisation ; clé, jeton, OAuth ; portées ; rangement des secrets.
**Pièges** : clé dans le code ou dans le prompt ; portée trop large.

## Niveau 5 — MCP : les bases
**Objectifs** : hôte, client, serveur ; outils, ressources, prompts ; transport local ou distant.
**Pièges** : confondre MCP et modèle ; croire que MCP remplace les API.

## Niveau 6 — MCP en pratique
**Objectifs** : choisir un serveur, limiter ses droits, évaluer la confiance, décider s'il en faut un.
**Pièges** : faire confiance à une description d'outil ; cumuler données privées, contenu inconnu et envoi externe.

## Niveau 7 — Webhooks et événements
**Objectifs** : recevoir plutôt qu'interroger ; signature ; doublons ; réponse rapide.
**Pièges** : traiter deux fois ; faire confiance à un appel non signé.

## Niveau 8 — Automatisation sans code
**Objectifs** : déclencheur, étapes, conditions ; choisir entre outil visuel et code.
**Pièges** : aucun suivi des échecs ; boucle qui se déclenche elle-même.

## Niveau 9 — Fiabilité des appels
**Objectifs** : délai d'expiration, nouvelles tentatives, disjoncteur, file d'attente, journal.
**Pièges** : tentatives qui se multiplient ; journal contenant des secrets.

## Niveau 10 — Concevoir une intégration
**Objectifs** : partir du besoin, choisir la source de vérité, prévoir les échecs, tester, mettre en service.
**Pièges** : automatiser un processus mal compris ; pas de responsable.

## Niveau 11 — Boss
15 exercices mêlant les niveaux 1 à 10.
