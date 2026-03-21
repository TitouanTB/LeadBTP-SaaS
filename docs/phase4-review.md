# Phase 4 Review — LeadBTP SaaS

Audit réalisé le 2026-03-21 sur l’état réel du repo en phase 4.

## Scope reviewed
- Brief phase 4 : `/home/titou/.openclaw/workspace/10-control-tower/phase4-brief.md`
- Audit phase 3 : `docs/phase3-review.md`
- Garde-fous MVP : `docs/mvp-build-guardrails.md`
- Repo applicatif : `src/app/*`, `src/lib/*`, `prisma/schema.prisma`
- Vérifications d’exécution : `npm run build`, `npm run lint`, `npx prisma validate`

## Checks passed
- **Le build passe** : `npm run build` OK.
- **Le lint passe** : `npm run lint` OK.
- **Le schéma Prisma reste solide et pertinent pour le MVP** : clients, intakes, sites, contacts, leads, conversations, messages, automations, automation_logs.
- **La couche métier back-end est réelle** et meilleure qu’en phase 3 :
  - création client,
  - upsert intake,
  - ingestion lead transactionnelle,
  - création conversation + message inbound,
  - mutation de pipeline,
  - scheduling minimal de relance devis,
  - snapshot opérationnel et lecture readiness.
- **Il y a enfin de vrais entrypoints applicatifs** :
  - `src/app/api/leads/route.ts`
  - `src/app/actions.ts`
- **Les vues admin/app consomment désormais des données réelles quand la base répond** via `src/lib/dashboard-data.ts` et les repositories serveur.
- **Le coeur de la boucle centrale devient visible en lecture** : on peut désormais afficher des leads, conversations, compteurs pipeline et résumé ROI depuis la base, au moins côté code.

## Issues found

### 1) Oui, la phase 4 améliore réellement la montrabilité
Par rapport à la phase 3, il y a un vrai pas en avant.

Ce qui a réellement bougé :
- les pages ne sont plus seulement branchées sur du mock statique ;
- l’app sait lire des données DB pour `/admin`, `/app`, `/app/leads`, `/app/pipeline` ;
- une route API d’ingestion lead existe ;
- des server actions existent pour créer client, intake, lead, message et changement de stage ;
- le pipeline et les KPI affichés peuvent maintenant être dérivés de données réelles.

Verdict sur ce point :
**la phase 4 transforme enfin une partie du backend en preview lisible.**
Ce n’est plus seulement une architecture prometteuse.

### 2) Mais le parcours E2E montrable reste encore incomplet
Le problème principal n’est pas la lecture des données.
Le problème principal est la **démonstration d’action complète depuis l’interface**.

J’ai trouvé des server actions dans `src/app/actions.ts`, mais je n’ai trouvé **aucun formulaire branché** ni usage visible de ces actions dans les pages.
Recherche effectuée : les exports existent, mais ne sont appelés nulle part dans `src/app/*` ou `src/components/*`.

Conséquence :
- on peut lire des leads si la base contient déjà des données ;
- on peut appeler l’API `/api/leads` si on passe par un client externe ou du bricolage manuel ;
- mais on ne peut pas encore montrer proprement, depuis la preview elle-même :
  `site visible -> soumission formulaire -> lead apparaît -> conversation liée -> stage modifié -> trace visible`

Donc :
**la boucle centrale est partiellement branchée, mais pas encore démontrable sans manipulation externe.**

### 3) Auth minimale crédible : toujours non prouvée
C’était une priorité explicite du brief phase 4.
Or je n’ai pas trouvé de preuve de :
- login,
- session,
- middleware,
- protection de routes,
- séparation réelle admin / artisan,
- sélection de client basée sur l’utilisateur connecté.

`src/lib/server/domain/auth.ts` ne contient encore que du typage.
Il n’y a pas de `middleware.ts`, pas de provider d’auth, pas de guard serveur visible.

Conséquence produit :
- `/admin` et `/app` restent accessibles comme simples zones d’interface ;
- l’isolation client n’est pas démontrée au niveau expérience réelle ;
- l’invariant “aucune donnée cross-client” n’est pas encore prouvé en contexte utilisateur.

Donc :
**sur l’axe auth / sécurité produit, la phase 4 est encore no-go pour une preview publique.**

### 4) Le scoping client reste fragile et même trompeur en l’état
Plusieurs loaders (`getClientFocusData`, `getAppLeadsData`, `getPipelineData`, `getArtisanHomeData`, `loadWorkspaceSnapshot`) prennent simplement **le premier client de la liste** :
- `const target = clients[0]`
- `const primaryClient = clients[0]`

Ce choix est acceptable pour une preview interne mono-client.
Il ne l’est pas pour une preview publique ou une lecture SaaS crédible.

Risques :
- le mauvais client peut être affiché par défaut ;
- la séparation admin / artisan n’existe pas réellement ;
- le produit peut paraître multi-tenant alors qu’il est encore “first record wins”.

Donc :
**la lecture multi-client reste structurellement fragile malgré le bon schéma.**

### 5) La preview reste encore capable de masquer ses manques avec du fallback premium
C’est probablement le point ops/QA le plus dangereux.

Les pages principales utilisent encore des fallbacks premium en cas d’absence de données ou d’erreur :
- `src/app/admin/page.tsx`
- `src/app/admin/clients/page.tsx`
- `src/app/admin/site-engine/page.tsx`
- `src/app/app/page.tsx`
- `src/app/app/leads/page.tsx`
- `src/app/app/pipeline/page.tsx`
- `src/lib/dashboard-data.ts`

Le problème n’est pas d’avoir un fallback de sécurité.
Le problème est qu’il est **visuellement trop convaincant**.

Concrètement, si la base tombe, est vide, ou est mal branchée :
- la preview reste jolie,
- les métriques restent vendeuses,
- la démo continue à raconter un produit “vivant”,
- alors qu’on n’est plus en train de montrer le vrai système.

Pour un audit honnête :
**ce fallback protège le rendu, mais dégrade la confiance produit.**
Avant preview publique, il faut soit le retirer sur les écrans critiques, soit le rendre explicitement identifiable comme mode démo/mock.

### 6) Logs / automations : le fond progresse, la preuve visible reste insuffisante
La logique d’automation existe et la planification quote follow-up est réelle côté service.
Mais je n’ai pas trouvé :
- écran dédié de logs métier,
- timeline explicite d’événements critiques,
- preuve UI qu’un changement de stage déclenche bien un scheduling visible,
- lecture simple “event -> trace -> statut”.

Oui, les données peuvent exister en base.
Non, la preview ne le prouve pas encore proprement à l’écran.

Conséquence :
- on peut raconter l’automation,
- mais on ne peut pas encore la **montrer** de façon nette et crédible.

### 7) ROI : plus honnête qu’avant, mais encore dépendant de données faibles
Le ROI est mieux qu’en phase 3, car il peut désormais être calculé à partir des leads et montants réels disponibles.
C’est un vrai progrès.

Mais la robustesse reste moyenne parce que :
- les montants peuvent retomber sur `averageLeadValue` client quand les leads sont peu renseignés ;
- l’écran reste une lecture très simple, pas encore une preuve commerciale forte ;
- il n’y a pas de garde visible contre l’absence de données suffisantes.

Verdict :
**ROI montrable en interne, encore fragile pour convaincre publiquement sans disclaimer.**

### 8) Déploiement preview public : toujours fragile côté exploitation
Je n’ai pas trouvé de :
- seed de démo,
- migration Prisma versionnée visible,
- scénario de reset de démo,
- test automatisé,
- procédure de preview reproductible documentée.

Le repo build, mais l’exploitation preview reste vulnérable à :
- base vide,
- données incohérentes,
- ordre de setup oublié,
- démo non reproductible d’une machine à l’autre.

Donc :
**la prévisibilité opérationnelle n’est pas encore au niveau “deploy preview public serein”.**

## Release risk
**Élevé** si la phase 4 est présentée comme un SaaS déjà proprement démontrable en public.

**Modéré** si elle est présentée comme une preview interne avancée, avec vraies lectures DB, premiers entrypoints métier, mais encore sans auth réelle ni E2E UI complet.

Le risque principal n’est plus “rien ne fonctionne”.
Le risque principal est maintenant :
**la preview paraît plus finie et plus fiable qu’elle ne l’est réellement.**

## Required fixes
Ordre recommandé avant un deploy preview public.

1. **Finir un vrai parcours E2E visible depuis l’interface**
   - page/site de démo avec formulaire branché,
   - soumission réelle,
   - lead visible immédiatement dans `/app/leads`,
   - conversation liée visible,
   - passage de stage visible,
   - trace visible du changement.

2. **Mettre une auth minimale réelle**
   - login simple,
   - session,
   - protection de `/admin` et `/app`,
   - contexte utilisateur minimal,
   - séparation admin / artisan démontrable.

3. **Supprimer le pilotage “premier client de la liste” sur les écrans critiques**
   - sélection explicite du client de démo,
   - ou contexte session-scopé,
   - mais plus de `clients[0]` silencieux pour raconter le produit.

4. **Rendre les fallbacks honnêtes**
   - soit désactiver les faux KPI sur les écrans clés,
   - soit afficher explicitement “mode démo / données simulées”,
   - surtout sur `/admin`, `/app/leads`, `/app/pipeline`.

5. **Rendre visible au moins un log métier utile**
   - lead ingéré,
   - devis envoyé,
   - relance planifiée,
   - message outbound créé,
   - échec lisible si quelque chose casse.

6. **Stabiliser la preview ops**
   - seed de démo,
   - procédure de reset,
   - migration versionnée,
   - scénario de démo reproductible,
   - dataset minimum cohérent.

7. **Durcir la crédibilité ROI**
   - distinguer clairement chiffres réels vs estimations fallback,
   - éviter les montants trop “vendeurs” quand les données sont faibles,
   - garder la lecture simple mais prouvable.

## Ce qui devient montrable maintenant
À date, on peut montrer honnêtement :
- une **base produit sérieuse** avec structure cohérente,
- des **vues branchées à la DB** quand les données existent,
- une **lecture admin/app plus crédible qu’avant**,
- un **pipeline et des KPIs simples** alimentés par de vraies entités,
- une **ingestion lead disponible côté API**,
- une **progression réelle** vers le noyau `lead -> conversation -> pipeline -> ROI`.

En d’autres termes :
**oui, la phase 4 est montrable comme preview interne avancée.**

## Ce qui reste fragile
- auth inexistante en pratique ;
- séparation admin/artisan seulement visuelle ;
- scoping client basé sur le premier enregistrement ;
- absence de formulaire UI branché au flux réel ;
- automations/logs encore peu démontrables à l’écran ;
- preview capable de masquer ses pannes via des fallbacks premium ;
- absence de seed/reset/tests pour une démo robuste.

## Verdict simple
**Verdict global : NO-GO pour un deploy preview public présenté comme produit crédible prêt à être montré sans précaution.**

**Verdict secondaire : GO pour une preview interne / démo contrôlée** si elle est présentée honnêtement comme :
- une base très sérieuse,
- avec vraies lectures DB et premiers points d’entrée métier,
- mais encore sans auth crédible,
- sans parcours E2E UI fini,
- et avec une dette de fallback/mock encore trop élevée pour une exposition publique.

La phase 4 a clairement fait franchir un cap.
Mais ce cap est :
**“on commence enfin à montrer le vrai système”**,
pas encore
**“on peut ouvrir une preview publique sans risque narratif ni risque produit”.**
