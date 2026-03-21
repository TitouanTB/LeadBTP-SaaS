# Tester Review — LeadBTP SaaS MVP

Audit réalisé le 2026-03-21 comme si le repo passait en revue finale avant validation humaine.

## Scope reviewed
- Critères QA MVP : `/home/titou/.openclaw/workspace/05-ops/qa/mvp-acceptance.md`
- Audit précédent : `docs/phase4-review.md`
- Garde-fous build MVP : `docs/mvp-build-guardrails.md`
- Repo applicatif : `src/app/*`, `src/lib/*`, `prisma/schema.prisma`, `scripts/seed-demo.mjs`
- Vérifications rapides : `npm run build`, `npm run lint`, `npx prisma validate`

## Checks passed
- Build OK.
- Lint OK.
- Prisma validate OK.
- Le schéma data MVP est crédible : clients, intakes, sites, contacts, leads, conversations, messages, automations, automation_logs.
- Il existe désormais un vrai flux testable côté code :
  - login démo par persona,
  - protections de layouts `/admin` et `/app`,
  - création de lead via formulaire public (`/`),
  - lecture leads/pipeline depuis DB,
  - mutation de stage,
  - log automation visible sur `/app/pipeline` quand les conditions sont réunies.
- Un seed de démo existe (`scripts/seed-demo.mjs`) pour peupler au moins 2 clients et quelques scénarios.

## Parcours à tester en priorité

### 1) Auth démo et séparation des zones
- Aller sur `/login`
- Entrer en admin ops
- Vérifier accès `/admin`, `/admin/clients`, `/admin/site-engine`
- Vérifier redirection si on tente `/app`
- Se déconnecter, se reconnecter en artisan d’un client
- Vérifier accès `/app`, `/app/leads`, `/app/pipeline`
- Vérifier redirection si on tente `/admin`

**But humain** : confirmer que la séparation de zones fonctionne vraiment côté expérience, même si c’est encore une pseudo-auth de démo.

### 2) Flux public site -> lead
- Ouvrir `/?client=<slug>` avec un client seedé
- Soumettre le formulaire hero avec téléphone ou email
- Vérifier qu’aucune erreur UI silencieuse n’apparaît
- Ouvrir `/app/leads?client=<slug>`
- Vérifier :
  - le lead est visible,
  - la source est correcte,
  - la conversation liée existe,
  - le message inbound existe,
  - le bon client est utilisé

**But humain** : prouver le flux central réel sans bricolage externe.

### 3) Mutation pipeline -> log visible
- Depuis `/app/leads?client=<slug>` ou `/app/pipeline?client=<slug>`
- Prendre un lead en `new`
- Le passer en `quote_sent`
- Vérifier ensuite sur `/app/pipeline` :
  - le stage a changé,
  - la valeur pipeline a bougé si montant fourni,
  - un log d’automation apparaît si l’automation `quote_followup` est activée,
  - aucun doublon évident n’est créé si on refait la même action

### 4) Parcours artisan mobile
- Tester `/app`, `/app/leads`, `/app/pipeline` en largeur mobile
- Vérifier lisibilité, formulaires, boutons, selects, badges, sticky panels
- Vérifier qu’aucun CTA critique n’est hors écran ou pénible à utiliser au pouce

### 5) Parcours admin de lecture réelle
- Ouvrir `/admin`
- Comparer ce qui est affiché avec l’état réel seedé
- Ouvrir `/admin/clients?client=<slug>`
- Ouvrir `/admin/site-engine?client=<slug>`
- Vérifier si l’interface montre clairement des données réelles ou si elle peut encore raconter une histoire “premium” même sans vraie donnée utile

## Issues found

### 1) Le flux lead est enfin montrable, mais l’admin MVP reste incomplet
Les actions serveur `createClientAction` et `saveIntakeAction` existent, mais je n’ai trouvé **aucun formulaire UI branché** dessus.

Conséquence :
- on peut lire un client,
- on peut ingérer un lead,
- mais on ne peut pas encore valider le critère MVP “un admin peut créer/configurer un client” depuis l’interface normale.

Verdict QA : **bloquant partiel** pour l’acceptation admin minimal.

### 2) L’auth n’est pas une auth produit, seulement une auth de démo
Oui, il y a maintenant un vrai cookie httpOnly et des guards sur les layouts.
Mais :
- pas de vrai provider d’auth,
- pas de reset password,
- pas de gestion utilisateurs réelle,
- pas de preuve que les données sont scopées par un vrai user DB,
- le login consiste à choisir une persona de démo.

Verdict QA : **suffisant pour preview contrôlée**, **insuffisant pour accepter “auth MVP” au sens produit réel**.

### 3) Le public site peut encore afficher des promesses statiques trop vendeuses
La home `/` contient encore des métriques statiques (`38 leads`, `4 min`, `12 devis relancés`, `6 sites publiés`) qui ne viennent pas visiblement de la DB.

C’est gênant parce que les garde-fous MVP disent explicitement :
- pas de KPI trompeur,
- pas de placeholder maquillé en réel.

Verdict QA : **incohérence produit/UX évidente**.

### 4) Les fallbacks restent trop élégants sur plusieurs écrans critiques
Les écrans `/app`, `/app/leads`, `/admin/clients`, `/admin/site-engine` basculent encore vers `fallbackData` si la donnée réelle n’est pas exploitable.

Risque :
- la preview continue à “bien raconter” même si la DB est vide ou mal branchée,
- un humain peut croire montrer le vrai système alors qu’il montre un mode démo implicite.

Verdict QA : **risque de tromperie involontaire pendant démo**.

### 5) Le flux inbox reste faible côté usage réel
Le produit parle d’“inbox simple”, mais en pratique :
- il n’existe pas de vraie page inbox dédiée,
- la home artisan n’affiche qu’un extrait de conversations,
- l’envoi de message sortant existe, mais sans vraie timeline conversationnelle lisible écran par écran,
- la distinction auto/manuelle n’est pas claire dans l’UI.

Verdict QA : **le concept est là, l’expérience inbox MVP n’est pas encore prouvée**.

### 6) L’automation visible couvre surtout la relance devis, pas le SMS appel manqué
Le schéma et le seed incluent `missed_call_sms`, mais le parcours visible et branché montre surtout `quote_followup`.
Je n’ai pas trouvé de déclencheur UI/flow clair pour prouver le scénario “SMS appel manqué” de bout en bout.

Verdict QA : **scope automation MVP encore asymétrique**.

### 7) Les erreurs utilisateur restent peu guidées
Les server actions lèvent des erreurs (`throw new Error(...)`), mais je n’ai pas vu de gestion UX soignée côté formulaires critiques.
Exemples probables :
- soumission sans client sélectionné,
- lead sans téléphone ni email,
- stage invalide,
- conversation introuvable.

Risque : Next peut afficher une erreur brute ou un comportement peu pédagogique.

### 8) Sélection client encore fragile côté UX
Le scoping est meilleur qu’en phase 4, mais il dépend encore beaucoup du paramètre `?client=` ou de la persona sélectionnée.
Sans slug explicite et avec plusieurs clients :
- certains écrans tombent sur état vide,
- d’autres peuvent afficher des fallbacks,
- l’expérience peut sembler incohérente si l’utilisateur oublie de choisir le bon client.

Verdict QA : **pas dangereux comme avant, mais encore fragile en démonstration réelle**.

### 9) Le repo n’est pas dans un état git “release clean”
`git status` montre plusieurs fichiers modifiés/non suivis.
Ce n’est pas un bug produit, mais c’est un signal ops : la base de review n’est pas complètement figée.

## Bugs / problèmes probables à rencontrer en test
- Le testeur pense valider l’admin complet alors qu’il n’y a pas de création/config client réellement faisable en UI.
- Un formulaire de lead échoue sans retour UX assez clair si aucun téléphone/email n’est fourni.
- Un humain oublie `?client=` et conclut à tort que certaines vues sont vides ou “cassées”.
- Une démo marche “trop bien” grâce aux fallbacks alors que la data réelle n’est pas au rendez-vous.
- Les KPI de home sont pris comme vrais alors qu’ils sont statiques.
- La mutation de stage peut être comprise comme suffisante pour “pipeline/inbox/ROI done”, alors que l’inbox reste encore superficielle.
- Le scénario `missed_call_sms` peut être annoncé comme inclus alors qu’il n’est pas prouvé visuellement.

## Points aveugles
- Aucune preuve de tests automatisés E2E ou même d’intégration.
- Aucune validation réelle multi-client agressive type tentative d’accès croisé malveillant.
- Aucune preuve de comportement si DB vide, seed absent, seed partiel ou seed incohérent.
- Aucune preuve de runbook preview/deploy/rollback dans ce repo pour un humain non auteur.
- Aucune preuve de vraie gestion erreur réseau/provider pour les messages/automations.
- Aucune preuve de traçabilité complète “qui a envoyé quoi” côté message manuel.
- Pas de validation explicite des secrets/env exposés ou non au frontend.
- Pas de preuve du parcours “reset password ou process manuel documenté” demandé dans les critères.

## Incohérences évidentes code / UX
1. **Les critères MVP exigent un admin opérable, mais l’UI n’offre pas encore la création/config client complète.**
2. **Les garde-fous refusent les KPI trompeurs, mais la homepage affiche encore des métriques statiques très crédibles.**
3. **Le scope MVP parle d’inbox simple, mais l’UI réelle ressemble davantage à une lecture partielle de conversations qu’à une inbox exploitable.**
4. **Le scope automation MVP cite 2 scénarios prioritaires, mais le repo ne prouve surtout qu’un seul scénario visible de manière convaincante.**
5. **Le login démo améliore la preview, mais ne doit pas être confondu avec une auth produit acceptable pour release.**

## Release risk
**Verdict actuel : NO-GO pour validation humaine finale du MVP si l’objectif est “prêt à passer en mains humaines comme produit MVP cohérent”.**

**Verdict secondaire : GO pour démo interne contrôlée** si on présente honnêtement le repo comme :
- une preview avancée,
- avec vrai flux lead/pipeline/log partiel,
- mais encore incomplète sur admin, inbox, auth produit et vérité des KPI.

## Checklist de validation humaine

### A. Flux cœur
- [ ] `/?client=<slug>` permet bien de créer un lead réel sans erreur silencieuse
- [ ] Le lead apparaît dans `/app/leads?client=<slug>`
- [ ] Une conversation liée existe vraiment
- [ ] Le message inbound est bien rattaché au bon contact et au bon client
- [ ] Le passage en `quote_sent` est visible dans `/app/pipeline`
- [ ] Un log visible apparaît si l’automation quote follow-up est active

### B. Auth / périmètre
- [ ] Un admin ne voit pas l’app artisan comme un artisan normal
- [ ] Un artisan ne peut pas ouvrir l’admin
- [ ] Le choix de persona scope bien le client attendu
- [ ] Aucun accès croisé entre clients lors des tests manuels
- [ ] Le caractère “démo auth” est bien assumé et non survendu

### C. Admin MVP
- [ ] Vérifier s’il existe vraiment un parcours UI complet pour créer un client
- [ ] Vérifier s’il existe vraiment un parcours UI complet pour saisir/éditer l’intake
- [ ] Vérifier qu’un client peut être rendu “activable” sans DB manuelle
- [ ] Vérifier qu’un ops peut préparer une preview sans passer par le code

### D. Inbox / messaging
- [ ] Vérifier si l’expérience mérite vraiment le nom d’“inbox simple”
- [ ] Vérifier la lisibilité d’un fil entrant/sortant
- [ ] Vérifier la distinction message auto / manuel
- [ ] Vérifier la traçabilité de ce qui a été envoyé

### E. Vérité produit
- [ ] Lister tous les KPI statiques encore visibles
- [ ] Supprimer ou marquer explicitement tout mode fallback/mock sur écran critique
- [ ] Vérifier que la démo ne raconte jamais plus que ce que la DB prouve réellement

### F. Mobile
- [ ] Tester home publique sur mobile
- [ ] Tester `/app` sur mobile
- [ ] Tester `/app/leads` sur mobile avec vrai lead
- [ ] Tester `/app/pipeline` sur mobile avec mutation de stage
- [ ] Vérifier qu’aucun formulaire critique n’est pénible à utiliser

## Required fixes avant passage humain sérieux
1. Brancher une vraie UI admin pour créer/configurer un client et son intake.
2. Retirer ou marquer clairement les KPI statiques/fallbacks sur les écrans critiques.
3. Décider noir sur blanc si `missed_call_sms` est vraiment dans le MVP validable maintenant.
4. Renforcer l’UX d’erreur sur les server actions critiques.
5. Clarifier si l’“inbox simple” est réellement acceptée en l’état ou doit encore être finie.
6. Figer un scénario de démo/review reproductible avec seed + étapes exactes.

## Verdict simple
**Le repo a clairement franchi un cap.**
Le flux `site -> lead -> pipeline -> log visible` commence à exister pour de vrai.

Mais en tant que testeur MVP avant passage à l’humain, je ne le considère **pas encore validé** parce que les trous restants touchent justement les critères les plus sensibles :
- admin opérable,
- auth acceptable,
- inbox crédible,
- vérité des KPI,
- scope automation réellement prouvé.
