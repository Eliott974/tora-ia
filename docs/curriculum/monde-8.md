# Monde 8 — Claude Code (plan détaillé)

Fil rouge : on ne lit pas forcément le code, mais on peut exiger des **preuves**.
Tout ce qui décrit une fonction du produit est `volatile`, avec la page exacte de code.claude.com.

Niveaux : 1 Ce qu'est Claude Code ; 2 CLAUDE.md et mémoire ; 3 Permissions et modes ; 4 Mode plan et méthode ; 5 Commandes et skills ; 6 Sous-agents ; 7 Hooks ; 8 MCP dans Claude Code ; 9 Vérifier sans savoir lire le code ; 10 Workflows d'équipe ; 11 Boss.

## Faits vérifiés le 22/12/2026 (code.claude.com/docs/en/…)
- **overview** : terminal, VS Code, JetBrains, application de bureau, web ; même moteur partout.
- **memory** : projet `./CLAUDE.md`, personnel `~/.claude/CLAUDE.md`, local `CLAUDE.local.md` ; viser moins de 200 lignes ; imports `@chemin` (ne réduisent pas le contexte) ; c'est du **contexte, pas une contrainte** ; pour bloquer : hook ou règle.
- **permission-modes** : default (« Manual »), acceptEdits, plan, auto (contrôle automatique), dontAsk, bypassPermissions (environnement isolé). `Shift+Tab` change de mode.
- **permissions** : ordre deny, ask, allow ; le premier qui correspond gagne ; `Bash(npm test)` = commande exacte.
- **skills** : `SKILL.md`, `.claude/skills/` ou `~/.claude/skills/` ; la description sert à décider ; `/nom` ; `disable-model-invocation: true` ; les commandes personnalisées sont fusionnées dans les skills.
- **sub-agents** : contexte séparé, `.claude/agents/`, liste d'outils, reçoit la consigne et non la conversation.
- **hooks** : PreToolUse (code 2 = bloque), PostToolUse (l'outil a déjà tourné), Stop, SessionStart ; s'exécutent avec les droits de l'utilisateur.
- **mcp** : portées local, project (`.mcp.json`), user ; approbation des serveurs de projet en session interactive.
- **checkpointing** : `/rewind` ; ne couvre pas les changements faits par des commandes shell ni les effets extérieurs ; ne remplace pas Git.

## Compléments de la relecture (22/12/2026)
- **Mode auto** : souvent le mode de départ (terminal, VS Code) ; un second modèle contrôle les actions ; les règles de refus et « demander » restent actives.
- Une règle de refus Bash reconnaît une écriture de commande, ce n'est pas une frontière de sécurité ; `Read` refusé n'arrête pas un script qui ouvre le fichier.
- **Mémoire automatique** active par défaut en local (`/memory`).
- `acceptEdits` approuve aussi des suppressions dans le dossier du projet.
- Un hook en panne laisse en général passer l'action. Les descriptions d'outils MCP sont chargées au besoin par défaut.
- **À revérifier après le 16/02/2027** : niveaux 3, 7 et 8 (changement annoncé des demandes en mode plan).
