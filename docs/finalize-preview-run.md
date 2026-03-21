# Finalize preview run — LeadBTP SaaS

Date: 2026-03-21

## Scope reviewed
- `docs/vercel-runtime-review.md`
- `docs/phase6-go-check.md`
- `05-ops/qa/mvp-acceptance.md`
- passe ciblée sur les quick wins preview/runtime dans le repo

## Ce qui a été amélioré

### 1) Runtime preview moins fragile côté DB/env
Quick wins déjà intégrés et cohérents avec la revue Vercel :
- ajout d’une validation runtime explicite de `DATABASE_URL` via `src/lib/server/env.ts`
- bootstrap Prisma branché sur cette validation dans `src/lib/server/db.ts`
- ajout d’un helper `src/lib/server/safe-db.ts` pour :
  - tester la disponibilité DB
  - classifier les erreurs infra/runtime

### 2) Login durci en mode dégradé
- `getDemoPersonas()` retombe proprement sur une persona admin si la DB est indisponible
- `/login` affiche un warning de preview dégradée au lieu d’un crash implicite
- résultat : l’entrée dans la preview reste possible même si la base preview est absente/mal configurée

### 3) Inbox durcie
- `src/app/app/inbox/page.tsx` est maintenant wrap en chargement tolérant aux erreurs runtime
- en cas de DB cassée/incomplète, la page reste navigable et affiche un état dégradé explicite au lieu d’un 500
- c’était un des quick wins les plus utiles pour un repush propre

### 4) API leads plus honnête
- `src/app/api/leads/route.ts` distingue mieux :
  - erreurs payload métier -> `400`
  - erreurs infra/runtime -> `500`
- diagnostic preview plus propre, moins trompeur pour les tests

### 5) `.env.example` clarifié
- `DATABASE_URL` est maintenant clairement présenté comme variable runtime requise
- le reste est rangé en intégrations optionnelles/réservées

## Vérifications effectuées
- `npm run lint` ✅
- `npm run build` ✅

Aucune erreur de build/lint détectée pendant cette passe.

## Ce qui reste

### Encore non résolu à ce stade
1. **Migrations Prisma non prouvées/committées dans le repo**
   - c’est toujours le vrai risque opérationnel n°1 pour une preview Vercel fiable
   - si la DB preview n’a pas le bon schéma, la preview restera partiellement dégradée ou cassée

2. **Le verdict produit global ne change pas**
   - cette passe améliore la robustesse preview
   - elle ne valide pas magiquement les points déjà signalés comme non finalisés :
     - admin UI complètement opérable
     - inbox réellement “MVP final validée”
     - preuve stricte du scénario `missed_call_sms`
     - nettoyage total des KPI/fallbacks trompeurs si encore présents ailleurs

3. **Preview safe != MVP final validé**
   - on a réduit la casse runtime
   - on n’a pas élargi le scope, donc les réserves fonctionnelles des audits précédents restent valables

## Risque release
### Pour un repush / redéploiement preview
**Risque acceptable si l’objectif est un redéploiement propre de preview contrôlée.**

### Pour une validation “MVP final validé”
**Toujours non.**
La passe est utile et propre, mais elle ne ferme pas les gros sujets produit déjà listés dans `phase6-go-check.md`.

## Peut-on redéployer ?
**Oui, pour une preview contrôlée / repush propre : OUI.**

### Conditions minimales
- `DATABASE_URL` correcte côté environnement de déploiement
- DB accessible depuis le runtime
- schéma Prisma effectivement appliqué sur cette DB

### Formulation honnête
- **Redéploiement preview : ✅ oui**
- **Preview publique sans réserve : ⚠️ seulement si la DB preview est saine et que la démo reste cadrée honnêtement**
- **MVP final validé : ❌ non**

## Recommandation finale
Repush/redéploiement conseillé maintenant, parce que les quick wins runtime les plus évidents ont été traités et que build/lint passent.

Mais avant d’annoncer une preview “fiable”, il faut vérifier une dernière fois le point non négociable suivant :
- la DB de preview cible a bien le schéma attendu.
