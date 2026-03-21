# Phase 3 Review — LeadBTP SaaS

Audit réalisé le 2026-03-21 sur l’état réel du repo en phase 3.

## Scope reviewed
- Brief phase 3 : `10-control-tower/phase3-brief.md`
- Audit phase 2 : `docs/phase2-review.md`
- Garde-fous MVP : `docs/mvp-build-guardrails.md`
- Repo applicatif : routes `src/app/*`, couche serveur `src/lib/server/*`, schéma `prisma/schema.prisma`
- Vérifications d’exécution : `npm run build`, `npm run lint`, `npx prisma validate`

## Checks passed
- **Le build passe toujours** : `npm run build` OK.
- **Le lint est réparé** : `npm run lint` OK. C’est un vrai progrès par rapport à la phase 2.
- **Le schéma Prisma reste crédible et orienté MVP** avec les entités coeur : clients, intakes, sites, contacts, leads, conversations, messages, automations, automation_logs.
- **Une vraie couche de services métier apparaît** dans `src/lib/server/services/business.ts` avec de la logique utile, pas seulement du typage :
  - création client,
  - mise à jour intake + score de complétude,
  - ingestion lead depuis formulaire,
  - création de conversation/message inbound,
  - changement d’étape pipeline,
  - bootstrap d’automations,
  - scheduling simple de relance devis avec anti-doublon,
  - snapshot opérationnel et état de readiness.
- **La structure produit reste propre et lisible** : séparation landing / admin / app artisan / couche serveur.
- **Le repo progresse réellement vers le flux central** sur le plan back-end : on voit enfin la tentative sérieuse de relier `lead -> conversation -> message -> pipeline -> automation log`.

## Issues found

### 1) Progrès réel depuis la phase 2
La phase 3 n’est pas vide. Il y a du progrès concret.

Ce qui a réellement avancé :
- le lint n’est plus cassé ;
- la logique métier centrale n’est plus seulement implicite dans la doc ;
- l’ingestion d’un lead depuis un formulaire existe sous forme de service transactionnel ;
- le pipeline peut être mis à jour côté service ;
- une première logique d’automations existe avec déduplication minimale pour la relance devis ;
- un état de préparation client/pipeline est calculable.

Verdict sur ce point :
**la phase 3 a réellement renforcé le coeur métier back-end du MVP.**
Ce n’est plus seulement un joli shell avec schéma Prisma.

### 2) Ce qui reste encore factice
Malgré cette progression, la majeure partie de la démonstration produit visible reste encore **factice côté interface**.

#### Pages toujours branchées sur du mock
Les vues principales lisent encore des données hardcodées :
- `src/app/page.tsx`
- `src/app/admin/page.tsx`
- `src/app/admin/clients/page.tsx`
- `src/app/admin/site-engine/page.tsx`
- `src/app/app/page.tsx`
- `src/app/app/leads/page.tsx`
- `src/app/app/pipeline/page.tsx`
- `src/lib/mock-data.ts`

Donc aujourd’hui :
- les métriques restent marketing / démo,
- les listes de leads restent simulées,
- le pipeline affiché reste simulé,
- la fiche client admin reste simulée,
- la preview site-engine reste simulée.

#### Pas de colle applicative visible
La logique métier existe, mais elle n’est **pas branchée au produit**.
Je n’ai trouvé :
- aucune route API applicative,
- aucun `route.ts` métier,
- aucune server action,
- aucun formulaire connecté,
- aucun appel depuis les pages vers `src/lib/server/*`.

Autrement dit :
**le back-end avance, mais l’application n’en profite pas encore.**

#### Auth toujours absente
Il y a du typage de rôles dans `src/lib/server/domain/auth.ts`, mais pas de preuve de :
- login,
- session,
- middleware,
- protection de routes,
- séparation réelle admin / artisan,
- scope client effectif au niveau UI.

Donc la séparation produit reste encore surtout visuelle.

#### Automations encore non exécutées en vrai
Oui, il y a de la logique de scheduling et de logs.
Mais non, il n’y a pas encore de moteur démontré bout en bout :
- pas d’exécution réelle observable d’automation,
- pas de sortie SMS réelle ou simulation applicative visible,
- pas d’écran de logs branché,
- pas de preuve qu’une action pipeline dans l’UI déclenche vraiment une suite d’effets visibles.

#### ROI toujours non crédible en interface
Le point ROI reste faible en preview :
- les KPI affichés dans l’app sont encore codés en dur ;
- le calcul système existe partiellement via groupements et snapshot, mais n’est pas exposé dans les écrans ;
- le produit montré à l’écran ne prouve pas encore que les chiffres viennent de données réelles.

### 3) Points bloquants avant phase 4
Voici les blocages les plus importants avant de prétendre entrer proprement en phase 4.

#### Blocage A — pas de parcours end-to-end visible
Le plus gros sujet reste inchangé :
le flux central n’est toujours pas **démontrable depuis l’interface**.

Il faut pouvoir montrer sans bricolage :
`client configuré -> formulaire soumis -> lead créé -> conversation créée -> lead visible -> statut modifié -> log visible -> KPI cohérent`

Tant que ce parcours n’est pas montrable en live, la phase 3 reste techniquement prometteuse mais produit-faible.

#### Blocage B — absence totale d’entrypoints applicatifs
Les services métier n’ont pas encore de point d’entrée produit.
Il manque au minimum :
- route handlers ou server actions,
- validation d’input,
- retours d’erreur utilisables,
- branchement UI -> service,
- mutations démontrables.

Sans ça, la logique métier est stockée dans le repo mais pas livrée.

#### Blocage C — auth / isolation client non prouvées
Le garde-fou “aucune donnée cross-client” ne peut pas être considéré comme tenu tant qu’on n’a pas :
- authentification minimale,
- contexte utilisateur,
- scoping client effectif,
- protection de routes.

Le modèle permet l’isolation, mais le produit ne la prouve pas encore.

#### Blocage D — pas de seed, pas de migration visible, pas de scénario de démo robuste
Je n’ai pas trouvé de :
- seed de démo,
- tests,
- fichiers de migration Prisma visibles,
- scénario de preview reproductible.

Donc même si la logique avance, la démo reste fragile et difficile à reproduire proprement.

#### Blocage E — preview encore trop “premium” visuellement par rapport au réel métier
Le risque narratif reste important :
les écrans paraissent plus avancés que le produit réel.

C’est dangereux parce que la qualité visuelle peut faire croire que :
- les leads sont vivants,
- les conversations sont réelles,
- le pipeline est connecté,
- le ROI est calculé,

alors qu’à l’écran ce n’est pas encore prouvé.

### 4) Crédibilité de la preview
#### Crédibilité technique interne
**Moyenne à bonne (≈ 6/10).**

Pourquoi :
- build OK,
- lint OK,
- schéma sérieux,
- services métier utiles,
- direction back-end cohérente avec le MVP.

#### Crédibilité produit visible
**Faible à moyenne (≈ 4.5/10).**

Pourquoi :
- ce qu’on voit à l’écran reste largement simulé,
- le parcours central n’est pas visible bout en bout,
- l’auth et l’isolation ne sont pas prouvées,
- les KPI ROI affichés ne sont pas encore crédibles comme chiffres système.

#### Crédibilité de la preview client externe
**Encore insuffisante** si elle est présentée comme un SaaS qui fonctionne déjà.

Elle devient acceptable seulement si elle est vendue honnêtement comme :
- une base UX solide,
- un back-end métier en cours de branchement,
- une preview interne avancée,
- pas encore une démo commerciale finale.

## Release risk
**Élevé** si la phase 3 est présentée comme un MVP réellement opérationnel.

**Modéré** si elle est présentée comme une avancée structurelle sérieuse avec backend métier en place mais UI encore non branchée.

Le principal risque est un écart trop grand entre :
- la promesse visuelle,
- et la réalité démontrable du produit.

## Required fixes
Ordre recommandé avant d’ouvrir sereinement la phase 4 :

1. **Brancher un premier flux réel dans l’interface**
   - un formulaire ou action réelle,
   - ingestion via le service métier existant,
   - apparition du lead dans une vraie vue.

2. **Remplacer les mocks sur `/app/leads`**
   - liste réelle,
   - source réelle,
   - statut réel,
   - prochaine action dérivée du système.

3. **Brancher `/app/pipeline` sur les vraies données**
   - comptages par stage,
   - valeur estimée cohérente,
   - mutation réelle de statut.

4. **Rendre visible au moins un log métier**
   - ingestion reçue,
   - relance planifiée,
   - message créé,
   - erreur visible si échec.

5. **Mettre une auth minimale + scope client**
   - même simple,
   - mais réelle,
   - avec séparation admin / artisan démontrable.

6. **Préparer une seed et un scénario de preview reproductible**
   - client de démo,
   - site de démo,
   - 3-5 leads,
   - 1 conversation,
   - 1 log d’automation,
   - script ou procédure simple de remise en état.

7. **Réduire progressivement la dette de mock visible**
   - commencer par les pages les plus critiques pour la preuve métier,
   - ne pas laisser les écrans premium raconter un produit qui n’existe pas encore.

---

## Verdict simple
La phase 3 a **réellement fait progresser le MVP côté coeur métier**, surtout par l’apparition d’une logique serveur crédible.

Mais la phase 3 n’a **pas encore converti cette logique en produit visible et démontrable**.

En clair :
**le repo est maintenant plus crédible comme backend MVP en construction, mais la preview reste encore trop maquettée pour soutenir seule la promesse produit avant phase 4.**
