# Relecture du contenu — monde 1, niveaux 1 à 3 (21/12/2026)

Relecture par un agent séparé (exactitude, une seule vérité, distracteurs, cohérence, clarté). Calculs tous vérifiés justes ; champs d'API vérifiés dans la documentation officielle.

## Corrections faites
- **Biais de longueur** : la bonne réponse était la plus longue dans 92 % des questions à choix unique. Réécriture des options (distracteurs de même longueur, avec une justification apparente). Le contrôleur refuse désormais un niveau où ce taux dépasse 50 %.
- **Distracteurs absurdes remplacés par de vraies idées reçues** : n01-e03, e06, e09 ; n02-e01, e04, e05, e06, e07, e08, e11 ; n03-e01, e02, e04, e06, e07, e10.
- **Estimations** : la bonne tranche n'est plus toujours au milieu (n01-e09 en 1re position, n02-e10 et n03-e11 en dernière).
- **Faits rendus exacts ou nuancés** :
  - taille des vocabulaires (dizaines à centaines de milliers d'entrées) ;
  - les tokenizers ne sont pas « un par famille » ;
  - découpage des nombres par paquets de 3 chiffres, avec nouvelle illustration (n02-e06) ;
  - « ne revient pas en arrière » nuancé (n01-e02) ;
  - « n'apprend rien » précisé : les paramètres ne changent pas (n01-e06) ;
  - comptage des lettres « longtemps fréquent » (n01-e08) ;
  - recherche web faite par le modèle ou en amont par l'application (n01-e10) ;
  - modèles de base récents qui obéissent parfois (n01-e03) ;
  - origine 2023 de « lost in the middle » et atténuation récente (n03-e06) ;
  - durée limitée du cache de prompt (n03-e11).
- **Fait daté** : n03-e04 (`stop_reason` / `max_tokens`) marqué `volatile`, avec source officielle et date de vérification.
- **Doublons** : l'exemple de la carte n03 ne donne plus la réponse de n03-e03 ; l'estimation de l'historique est passée au niveau 3 (n03-e05), remplacée au niveau 2 par une estimation mots → tokens.
- **Progression** : n01-e09 ramené en difficulté 2 ; ajout sur la carte n01 de ce qu'est un token, pour que n01-e08 soit faisable.
- **Français et renvois** harmonisés (« monde 3 (Agents) »).

## Relecture des 4 exercices ajoutés en phase 3
- m01-n02-e12 (relier) : définitions de « Token » et « Sous-mot » rendues non interchangeables ; piège nuancé (ré-entraînement au moins partiel).
- m01-n03-e07 (repère l'erreur) : question reformulée (« corriger en priorité »), car plusieurs lignes contribuaient au dépassement ; retours ajoutés sur les lignes fenêtre, prompt système et historique ; arrondi corrigé (88 %).
- m01-n01-e12 (ordre) : « tiré » → « choisi » (cas temperature 0) ; l'élément « une seule fois, au début » ne trahit plus sa position ; piège précisé sur l'effet de la temperature.
- m01-n03-e12 (trous) : « chat simple » (beaucoup d'applis résument l'historique) ; piège nuancé.
