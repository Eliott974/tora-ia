# Monde 7 — Sécurité, données et conformité (plan détaillé)

Fil rouge : supposer que le modèle peut se tromper ou être trompé, et construire autour.
Ce monde donne des repères, **pas un conseil juridique** : la carte des niveaux 7 et 8 le dit.
Déjà vu, à ne pas répéter : injection (mondes 3, 4, 5), portées et OAuth (monde 5, niveau 4), trio dangereux (monde 5, niveau 6).

Niveaux : 1 Panorama des risques ; 2 Injection de prompt ; 3 Défenses ; 4 Fuites de données ; 5 Droits d'accès et cloisonnement ; 6 Clés et passerelles de modèles ; 7 RGPD ; 8 AI Act ; 9 Journalisation et audit ; 10 Cas de crise ; 11 Boss.

## Faits vérifiés le 22/12/2026
**AI Act** (digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai ; ai-act-service-desk.ec.europa.eu, articles 4 et 50, calendrier)
- Quatre niveaux : inacceptable, haut risque, risque de transparence, minimal.
- Interdictions et maîtrise de l'IA : depuis le 2 février 2025. Modèles à usage général : 2 août 2025. Transparence (art. 50) : 2 août 2026.
- « AI Omnibus » en vigueur le 27 juillet 2026 : haut risque annexe III reporté au **2 décembre 2027**, produits (annexe I) au **2 août 2028** ; nouvelle interdiction (contenus sexuels non consentis) depuis le 2 décembre 2026.
- Article 4 modifié : pas d'obligation de garantir un niveau précis à chaque personne.
- Haut risque : tri de CV, notation d'examens, score de crédit. Interdits : notation sociale, émotions au travail et à l'école.
- Fournisseur : développe et met sur le marché sous son nom ; déployeur : utilise sous son autorité, hors usage personnel (art. 3). Déployeur d'un haut risque : supervision humaine compétente, journaux gardés au moins six mois, salariés informés (art. 26).
- Sanctions maximales (art. 99) : 35 M€ ou 7 % pour les interdictions ; 15 M€ ou 3 % pour la plupart des autres obligations ; plafond le plus bas des deux pour les PME.

**RGPD** (cnil.fr, chapitres 2 à 5, bases légales, violations)
- Six bases légales ; minimisation et durée limitée (art. 5) ; réponse sous un mois, prolongeable de deux (art. 12) ; contrat avec le sous-traitant (art. 28).
- Violation : autorité dans les 72 h si possible, sauf absence de risque ; personnes prévenues si risque élevé (art. 33 et 34) ; registre interne dans tous les cas.
- AIPD si risque élevé (art. 35) ; décision exclusivement automatisée (art. 22) ; transferts : adéquation ou garanties (art. 45 et 46).
- Pseudonymisation : réversible, la donnée reste personnelle ; anonymisation : irréversible (cnil.fr, page anonymisation). AIPD : liste de la CNIL ou au moins deux critères sur neuf.

**OWASP Top 10 LLM 2026** (genai.owasp.org/top-10-for-llm-applications-2026/) : injection de prompt en première place, puis divulgation d'informations, pouvoir d'agir excessif, chaîne d'approvisionnement, empoisonnement…

- À surveiller : un projet européen (« Digital Omnibus ») pourrait porter le délai de notification des violations de 72 à 96 heures ; rien en vigueur au 22/12/2026 (source secondaire).
- Arrêt de la Cour de justice C-413/23 P (04/09/2025) : une donnée pseudonymisée n'est pas personnelle « en toute hypothèse et pour toute personne ».
