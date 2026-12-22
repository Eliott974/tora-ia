# Revue — phase 7 (22/12/2026)

Revue par un agent séparé, en lecture seule, des versions 0.3.1 et 1.0.0. Aucun défaut bloquant.

## Importants (corrigés)
- Enregistrement impossible : le bandeau proposait « Relancer », ce qui aurait effacé la progression récente. Il propose maintenant « Exporter » (test e2e), et le README l'explique.
- Bandeaux des mondes verrouillés : le filtre gris ramenait le contraste à 2,95. Couleur assombrie calculée, testée à 4,5:1 au moins.

## Mineurs (corrigés)
Script `perimes` limité aux fichiers `.json` ; README précisé (version de Node, rappel, échéance de février 2027) ; test du balayage depuis le bord ; défi du jour ajouté au test de longue durée ; titres de tests plus exacts.

## Assumé
- Un joueur qui rate souvent accumule des révisions (simulation sur 400 jours, une séance de 15 par jour : jusqu'à 460 en attente à 70 % de réussite). Rien ne se bloque ; il peut enchaîner plusieurs séances.
- Juste après la mise à jour depuis 0.3.0, l'ancien geste retour peut subsister jusqu'à la fermeture complète de l'appli.

## Non vérifié sur un vrai iPhone
VoiceOver.
