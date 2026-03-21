# Phase 2 Review — LeadBTP SaaS

Audit réalisé le 2026-03-21 sur l’état réel du repo.

## Scope reviewed
- Structure Next.js / Prisma du repo
- Pages visibles `src/app/*`
- Couche data `prisma/schema.prisma`
- Couche serveur `src/lib/server/*`
- Docs MVP et garde-fous existants
- Vérifications d’exécution : `npm run build`, `npm run lint`, `npx prisma validate`

## Checks passed
- Le repo a maintenant une vraie **fondation front visible** :
  - landing `/`
  - shell admin `/admin`
  - shell artisan `/app`
  - navigation cohérente
  - design system minimal homogène
- Le build de production **passe** (`npm run build`).
- Le schéma Prisma est **beaucoup plus avancé qu’un simple bootstrap** :
  - clients
  - users / memberships
  - intakes
  - sites
  - contacts
  - leads
  - conversations
  - messages
  - automations
  - automation_logs
- `npx prisma validate` passe : la base de modèle est donc au moins syntaxiquement exploitable.
- Une première couche de repositories serveur existe pour lire clients, leads, conversations et automations.
- La structure produit est plus lisible qu’en phase précédente : on voit enfin la séparation **landing / admin / app artisan / data layer**.

## Issues found

### 1) Ce qui est réellement devenu fonctionnel
Ce qui est **réellement** fonctionnel aujourd’hui :
- le projet **compile** et peut être montré comme prototype visuel ;
- les routes principales existent et rendent une interface propre ;
- la structure de données MVP est posée de manière crédible ;
- quelques fonctions serveur Prisma existent pour lister ou créer des entités de base.

En clair :
**la phase 2 a bien livré une fondation de démonstration UI + un modèle de données sérieux.**
Ce n’est plus un repo vide.

### 2) Ce qui reste factice / non livré métier
La quasi-totalité de la promesse produit reste encore **factice au sens opérationnel**.

#### UI encore statique
Les écrans `/`, `/admin`, `/admin/clients`, `/admin/site-engine`, `/app`, `/app/leads`, `/app/pipeline` affichent uniquement des **données codées en dur**.
Il n’y a :
- aucun branchement à la base,
- aucun chargement serveur visible dans les pages,
- aucun formulaire connecté,
- aucune mutation réelle,
- aucun état utilisateur/auth.

#### Couche serveur non branchée au produit
Les repositories Prisma existent, mais ils sont **isolés** :
- aucune route API,
- aucun server action,
- aucun usage depuis les pages,
- aucun flux end-to-end prouvé.

#### Ingestion lead absente
Le flux central promis n’existe pas encore :
`site/form -> lead -> conversation -> pipeline -> ROI`

Plus précisément :
- aucun formulaire public connecté,
- aucun endpoint d’ingestion,
- aucune preuve qu’un lead arrive en base depuis l’interface,
- aucune création automatique de conversation réellement intégrée à l’app.

#### Auth absente
L’architecture parle d’auth, mais dans le repo actuel il n’y a pas de login, pas de session, pas de protection d’accès, pas d’isolation effective par rôle côté interface.

#### Automations non réelles
Les automations sont seulement préparées dans le modèle et via des fonctions `*Placeholder`.
Il n’y a pas de moteur réellement exécutable pour :
- SMS appel manqué,
- relance devis,
- anti-doublon observable,
- logs métier montrés dans une UI.

#### ROI non réel
Les KPI affichés dans les écrans sont marketing / démo, pas calculés depuis des données système.
Donc la partie ROI est aujourd’hui **non crédible en démonstration produit**, sauf si elle est explicitement présentée comme maquette UI.

### 3) Blocages concrets à traiter ensuite
#### Blocage A — absence de parcours démontrable
Le plus gros blocage n’est pas le design :
c’est l’absence d’un **parcours complet testable**.

Tant qu’on ne peut pas montrer :
`création/config client -> soumission formulaire -> lead en base -> visibilité dans l’app -> changement de statut -> trace/log`
la preview reste une vitrine statique.

#### Blocage B — aucune couche d’accès applicative
Il manque la colle applicative :
- route handlers / server actions,
- validation d’input,
- mapping interface <-> repositories,
- gestion d’erreurs,
- retours utilisateur.

#### Blocage C — auth + séparation admin/artisan non prouvées
La séparation visuelle existe, la séparation produit non.
Sans auth minimale, toute preview “SaaS” manque de crédibilité.

#### Blocage D — lint cassé
`npm run lint` échoue actuellement avec une erreur de config ESLint / Next 16.
Ce n’est pas cosmétique :
ça affaiblit la sécurité de livraison de la suite.

#### Blocage E — zéro tests / zéro filet de sécurité
Pas de tests, pas de seed, pas de scénario de démo reproductible, pas de migration visible.
Donc chaque nouvelle étape risque de casser sans signal clair.

### 4) Niveau de crédibilité de la prochaine preview
#### Si on montre la preview maintenant
**Crédibilité faible à moyenne (≈ 3.5/10 comme preview produit, 6/10 comme preview direction artistique / structure).**

Pourquoi :
- le rendu est propre,
- la structure inspire plus confiance qu’avant,
- mais les chiffres, listes et workflows sont encore simulés,
- et aucun flux métier essentiel n’est démontré.

#### Ce qu’on peut honnêtement vendre maintenant
On peut dire :
- “la base UX / architecture du MVP prend forme”
- “le modèle data du coeur SaaS est posé”
- “les écrans cibles admin et artisan sont cadrés”

On ne peut pas encore dire sérieusement :
- “le SaaS marche”
- “les leads rentrent vraiment”
- “les automations tournent”
- “le ROI est calculé”

## Release risk
**Élevé** pour une preview présentée comme produit fonctionnel.

**Modéré** pour une preview explicitement présentée comme :
- fondation UI,
- architecture de navigation,
- structure data en cours de branchement.

Le risque principal est un écart entre la qualité visuelle et la réalité métier :
la preview peut sembler plus avancée qu’elle ne l’est vraiment.

## Required fixes
Priorité stricte pour rendre la phase suivante crédible :

1. **Réparer le lint**
   - remettre `npm run lint` en état avant d’empiler la suite.

2. **Créer un parcours end-to-end minimal réel**
   - un client de démo,
   - un formulaire connecté,
   - création de lead en base,
   - visibilité du lead dans une vue réelle,
   - changement de statut pipeline,
   - au moins un log métier visible.

3. **Brancher les pages aux données réelles**
   - commencer par `/app/leads` puis `/app/pipeline` puis `/admin`.
   - retirer progressivement les métriques hardcodées.

4. **Mettre une auth minimale**
   - admin vs artisan,
   - protection basique des routes,
   - client scope minimum.

5. **Rendre visible la traçabilité**
   - logs d’ingestion,
   - logs d’automation,
   - erreurs visibles plutôt que silencieuses.

6. **Préparer une démo reproductible**
   - seed de données,
   - scénario de preview,
   - checklist “ce qu’on montre / ce qu’on ne prétend pas encore”.

---

## Verdict simple
La phase 2 a **réellement amélioré la crédibilité structurelle** du produit :
- meilleure UI,
- meilleures routes,
- vrai schéma data,
- début de couche serveur.

Mais elle n’a **pas encore transformé le MVP en produit fonctionnel**.

Le repo est aujourd’hui :
**une bonne fondation de preview visuelle + data model crédible, mais encore loin d’une preview métier convaincante.**
