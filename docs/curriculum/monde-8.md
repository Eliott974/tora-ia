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
