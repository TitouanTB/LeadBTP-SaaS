# Phase 6 — Go / No-Go Check MVP

Audit quasi-final rédigé le 2026-03-21 à partir de :
- `/home/titou/.openclaw/workspace/10-control-tower/phase6-final-mvp-brief.md`
- `/home/titou/projects/LeadBTP-SaaS/docs/tester-review.md`
- `/home/titou/projects/LeadBTP-SaaS/docs/phase4-review.md`
- `/home/titou/.openclaw/workspace/05-ops/qa/mvp-acceptance.md`

## Scope reviewed
- Priorités phase 6 :
  1. vraie UI admin création/config client + intake
  2. auth moins démo, plus produit
  3. inbox renforcée
  4. scénario `missed_call_sms` démontré de bout en bout
- Critères d’acceptation MVP complets : auth, clients, intake, site, formulaire -> lead, inbox, automations, pipeline, ROI, admin, preview/deploy.
- État observé via les revues précédentes : fort progrès sur le noyau réel `site -> lead -> pipeline -> log`, mais plusieurs points sensibles restent partiellement prouvés ou encore trop “preview”.

## Checks passed
Les points suivants peuvent être considérés comme suffisamment avancés pour une validation partielle ou une démonstration honnête :

### 1) Noyau métier désormais crédible
- Build, lint et validation Prisma passent.
- Le schéma data MVP est solide et cohérent avec la promesse produit.
- Le flux central existe enfin côté produit :
  - login démo par persona,
  - accès protégés `/admin` et `/app` à l’échelle de la preview,
  - création de lead via formulaire public,
  - lecture leads/pipeline depuis la DB,
  - mutation de stage,
  - apparition d’un log d’automation dans le scénario visible principal.

### 2) Séparation de zones mieux démontrée qu’en phase 4
- La phase 4 était encore no-go clair sur auth/guards.
- En phase 6, il y a au moins un vrai cookie httpOnly et des guards de layouts.
- Cela suffit pour une preview contrôlée où l’on veut montrer une séparation admin / artisan plus crédible qu’avant.

### 3) Le parcours “site -> lead -> pipeline” devient enfin montrable
- C’est le progrès majeur entre phase 4 et phase 6.
- On n’est plus seulement dans de la lecture de données ou des actions back-end isolées.
- Il existe désormais un flux démontrable à l’écran, au moins pour le scénario principal de capture et suivi de lead.

### 4) Seed de démo disponible
- Un seed existe pour peupler au moins 2 clients et quelques scénarios.
- Cela améliore fortement la reproductibilité d’une review ou d’une preview.

## Issues found
Voici ce qui reste bloquant ou insuffisamment prouvé pour déclarer le MVP “final validé”.

### Bloquants majeurs
#### 1) Admin minimal pas encore validé au niveau exigé
Le critère release dit explicitement :
- l’admin peut créer/configurer un client,
- l’admin peut intervenir sans passer par des manipulations techniques opaques.

Or, l’audit testeur indique encore :
- actions serveur présentes,
- mais pas de preuve de formulaire UI branché pour création/config client + intake.

Conséquence :
- l’admin lit certaines données,
- mais l’exploitation MVP reste incomplète si la création/configuration passe encore par DB/code ou par un parcours UI non prouvé.

**Statut : bloquant release.**

#### 2) Inbox simple non prouvée comme réellement exploitable
Le scope MVP exige :
- regroupement lisible des échanges,
- distinction auto/manuelle,
- historique minimum compréhensible,
- usage mobile acceptable.

L’audit phase 6 dit au contraire :
- pas de vraie page inbox dédiée,
- lecture partielle de conversations,
- envoi sortant existant mais timeline insuffisamment claire,
- distinction auto/manuelle pas nette.

**Statut : bloquant release si l’inbox reste dans cet état.**

#### 3) Scénario `missed_call_sms` toujours non démontré de bout en bout
C’est une priorité explicite de la phase 6 et un critère MVP explicite.
Pourtant le scénario visible/prouvé reste surtout `quote_followup`.
Le SMS appel manqué n’est pas encore démontré de façon claire, fiable et lisible côté produit.

**Statut : bloquant release tant qu’un arbitrage explicite n’a pas été fait.**
Deux options seulement :
- soit il est réellement finalisé et prouvé,
- soit il est sorti noir sur blanc du scope MVP validable.

#### 4) KPI statiques / fallbacks encore incompatibles avec une validation finale propre
Les critères MVP interdisent :
- KPI trompeurs,
- données cosmétiques présentées comme réelles.

Or il reste encore selon l’audit :
- métriques statiques très crédibles sur la home,
- fallbacks premium trop convaincants sur plusieurs écrans critiques.

Risque direct :
- la preview raconte plus que ce que la DB prouve réellement,
- un humain peut valider à tort un état produit non réellement atteint.

**Statut : bloquant pour validation finale et gênant pour preview publique si non signalé.**

### Bloquants moyens à élevés
#### 5) Auth encore acceptable pour preview contrôlée, pas pour “MVP produit final validé”
Il y a un progrès réel depuis la phase 4.
Mais l’audit testeur rappelle :
- pseudo-auth de démo par persona,
- pas de vraie gestion utilisateurs,
- pas de reset password prouvé ni process manuel documenté confirmé,
- pas de preuve robuste de scoping par vrai user DB.

**Statut :**
- acceptable pour démo/preview contrôlée,
- insuffisant pour dire “auth MVP produit validée” au sens strict de la checklist.

#### 6) UX d’erreur encore trop faible sur parcours critiques
Les critères de release demandent :
- messages d’erreur compréhensibles,
- feedback clair succès/échec/chargement.

Le testeur signale encore des risques de :
- `throw new Error(...)` peu guidés,
- échecs de formulaires sans retour UX soigné,
- comportements ambigus si client absent, stage invalide, conversation introuvable, etc.

**Statut : non bloquant absolu pour démo interne, mais insuffisant pour validation finale propre.**

#### 7) Scoping client encore fragile en démo réelle
Même si la situation s’est améliorée depuis la phase 4, le scoping dépend encore beaucoup du `?client=` ou de la persona choisie.
Cela peut produire :
- écrans vides,
- lecture incohérente,
- confusion de démonstration.

**Statut : risque élevé de preview confuse, surtout en public.**

### Risques ops / validation
#### 8) Release pas encore “figée” de manière totalement propre
Le testeur signale un état git non parfaitement clean.
Ce n’est pas un bug produit, mais c’est un signal faible de release encore en mouvement.

#### 9) Documentation preview/deploy/rollback toujours insuffisamment consolidée
Les critères MVP demandent une preview/deploy reproductible et une base de runbook.
Le matériel fourni ici montre un progrès produit, mais pas encore une preuve quasi-opérationnelle complète et verrouillée.

## Release risk
### Verdict global
**NO-GO pour considérer le MVP comme “final validé” à cet instant.**

### Verdict secondaire
**GO possible pour une preview publique contrôlée / semi-publique honnête**, mais seulement si :
- les KPI statiques et fallbacks trompeurs sont retirés ou marqués explicitement,
- le statut “auth de démo renforcée” est assumé,
- on ne survend pas l’inbox,
- on ne prétend pas que `missed_call_sms` est validé s’il ne l’est pas.

### Ce qui est validable maintenant
On peut raisonnablement considérer comme validé ou quasi-validé :
- le noyau technique et data du MVP,
- le flux principal `site -> lead -> pipeline -> log visible`,
- une séparation admin/artisan plus crédible qu’en phase 4,
- une démonstration interne solide du cœur business,
- une preview avancée qui montre enfin du vrai produit.

### Ce qui bloque encore la validation finale MVP
Les 4 verrous les plus importants sont :
1. **Admin opérable réellement en UI** : création/config client + intake encore non prouvées.
2. **Inbox simple réellement exploitable** : toujours trop faible pour être validée comme module MVP fini.
3. **Automation `missed_call_sms` réellement démontrée** : toujours non prouvée en bout en bout.
4. **Vérité produit stricte** : suppression/marquage des KPI statiques et fallbacks trompeurs.

## Required fixes
Ordre recommandé avant un vrai “MVP final validé” :

1. **Prouver ou finir la vraie UI admin**
   - création client,
   - configuration minimale,
   - intake exploitable,
   - activation sans manipulation DB opaque.

2. **Décider immédiatement le sort de `missed_call_sms`**
   - soit le scénario est finalisé et démontré,
   - soit il est explicitement coupé du scope MVP validé.

3. **Rendre l’inbox honnêtement validable**
   - vue claire,
   - regroupement lisible,
   - distinction auto/manuelle,
   - traçabilité minimale,
   - usage mobile vérifié.

4. **Nettoyer toute tromperie UX/data**
   - suppression ou label explicite des KPI statiques,
   - suppression ou signalement explicite des fallbacks/mock sur écrans critiques.

5. **Durcir l’UX de feedback et d’erreur**
   - formulaires critiques,
   - mutations pipeline,
   - envoi message,
   - erreurs de contexte client.

6. **Clarifier le niveau réel d’auth pour release**
   - soit auth MVP mieux finalisée,
   - soit une position explicite “preview contrôlée seulement”.

7. **Figer le runbook de démonstration / preview**
   - seed,
   - étapes de test,
   - client(s) de démonstration,
   - procédure de vérification post-déploiement.

## Décision quasi-finale
### Peut-on considérer le MVP comme final validé ?
**Non.**
Le produit a franchi un vrai cap, mais il manque encore des validations sur des zones non négociables de la définition de done.

### Peut-on considérer la preview publique prête ?
**Pas complètement en l’état brut.**
**Oui, potentiellement en preview contrôlée**, si la présentation est honnête et si les éléments trompeurs restants sont nettoyés avant exposition.

### Formulation de décision simple
- **MVP final validé**: ❌ Non
- **Preview publique prête sans réserve**: ❌ Non
- **Preview avancée montrable avec cadrage honnête**: ✅ Oui
- **Go pour passage humain final après derniers correctifs ciblés**: ⚠️ Presque, mais pas encore

## Verdict simple
LeadBTP est **beaucoup plus proche d’un vrai MVP montrable** qu’en phase 4.
Le cœur business existe enfin de manière visible.

Mais tant que :
- l’admin opérable n’est pas prouvé,
- l’inbox n’est pas réellement validée,
- `missed_call_sms` n’est pas démontré ou arbitré,
- les KPI/fallbacks trompeurs ne sont pas nettoyés,

le verdict sérieux reste :

**NO-GO pour “MVP final validé”.**

En revanche :

**GO pour une preview avancée et honnête, à condition de ne pas survendre ce qui n’est pas encore réellement prouvé.**
