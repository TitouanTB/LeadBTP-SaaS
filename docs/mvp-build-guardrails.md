# MVP Build Guardrails — LeadBTP SaaS

## Scope reviewed
- `05-ops/qa/mvp-acceptance.md`
- `00-core/product-fiche-v2.md`
- `docs/architecture-modulaire.md`
- État actuel du repo audité le 2026-03-21

## Checks passed
- Repo propre, sans changements non commités.
- Build Next.js passe.
- Base technique initiale présente : Next.js + Prisma + docs de cadrage.

## Issues found
- Le produit n’est encore qu’au stade bootstrap : page d’accueil minimale, aucun module MVP visible.
- Aucun vrai flux métier livré pour auth, clients, leads, inbox, pipeline, ROI, automations.
- Schéma Prisma quasi vide : pas de modèle de données MVP.
- Aucun test présent.
- Le script `npm run lint` est cassé (`next lint` invalide avec Next 16 dans l’état actuel).
- Risque élevé de dérive scope/design avant d’avoir validé les flux cœur.

## Release risk
**Critique tant que les garde-fous ci-dessous ne sont pas respectés.**

## Required fixes
- Réparer la commande de lint avant d’empiler des features.
- Livrer les flux MVP dans l’ordre noyau data -> ingestion -> vue artisan -> automations -> ROI.
- Refuser tout build “joli” sans traçabilité, isolation client et mobile usable.

---

# Checklist stricte du build en cours

## 1) Invariants non négociables
- [ ] **Un seul flux central vrai** : `site/form -> lead -> conversation -> pipeline -> ROI`.
- [ ] **Aucune donnée cross-client** à aucun moment.
- [ ] **Chaque automation est journalisée** avec client, lead/contact, type, statut, timestamp.
- [ ] **Aucun lead perdu silencieusement** : succès visible ou erreur visible/loggée.
- [ ] **Mobile-first réel** sur site public + vues artisan critiques.
- [ ] **Les chiffres ROI viennent de vraies données système**, jamais de placeholders maquillés.
- [ ] **L’admin minimal suffit pour opérer le MVP** sans passer par DB/code pour le parcours normal.
- [ ] **Preview démontrable** : au moins un client de démo peut être montré sans bricolage caché.

## 2) Ordre de build imposé
- [ ] D’abord : modèles de données MVP (`clients`, `users`, `leads`, `conversations`, `messages`, `automation_logs`, états pipeline).
- [ ] Ensuite : auth + isolation client.
- [ ] Ensuite : ingestion formulaire site vers lead.
- [ ] Ensuite : inbox/conversation lisible.
- [ ] Ensuite : pipeline simple.
- [ ] Ensuite : automations MVP prioritaires seulement (`SMS appel manqué`, `relances devis`).
- [ ] Ensuite : dashboard ROI simple.
- [ ] Le site engine/design ne doit pas retarder le flux lead-to-ROI.

## 3) Erreurs à éviter absolument
- [ ] Ne pas construire l’UI avant la structure de données et les statuts métier.
- [ ] Ne pas lancer de fausse inbox sans regroupement clair par contact.
- [ ] Ne pas lancer d’automations sans anti-doublon minimum.
- [ ] Ne pas afficher des KPI “vendeurs” si les sources sont incomplètes.
- [ ] Ne pas multiplier les canaux hors scope (WhatsApp, email inbound complet, referral complet, PWA poussée).
- [ ] Ne pas dépendre d’actions manuelles opaques non documentées pour preview/deploy.
- [ ] Ne pas considérer “ça build” comme “c’est acceptable”.

## 4) Minimum acceptable pour la première preview
- [ ] Login fonctionnel pour admin et artisan, avec séparation basique des accès.
- [ ] Création/config minimale d’un client possible.
- [ ] Une page/site de démo mobile propre avec CTA + formulaire.
- [ ] Soumission formulaire -> lead créé en base -> rattaché au bon client.
- [ ] Le lead apparaît dans une vue exploitable (liste, inbox ou pipeline cohérents).
- [ ] Changement de statut pipeline disponible au minimum : `nouveau`, `devis_envoye`, `en_attente`, `signe`, `perdu`.
- [ ] Au moins un log métier visible pour prouver la traçabilité d’un événement critique.
- [ ] Dashboard ROI minimal montrant au moins : nombre de leads, répartition pipeline, valeur estimée si configurée.
- [ ] Preview stable sur mobile, sans écran cassé ni CTA invisible.

## 5) Définition stricte de “preview acceptable”
La première preview est **acceptable** seulement si elle permet de montrer un parcours complet et crédible :

`client configuré -> site visible -> formulaire soumis -> lead reçu -> lead consultable -> statut modifiable -> trace/log visible -> ROI simple cohérent`

Si un maillon manque, la preview reste **interne/incomplète**, pas “présentable client”.
