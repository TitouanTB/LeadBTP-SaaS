# MVP Manual Test Plan

## Objectif
Valider rapidement le MVP en mode preview/démo contrôlée sans dépendre immédiatement d'une DB parfaitement branchée en production.

## Préparation
- lancer l'app localement ou en preview
- vérifier que `npm run build` et `npm run lint` passent
- si seed DB indisponible, utiliser le mode démo/fallback honnête déjà en place

## Parcours à tester

### 1. Landing
- ouvrir `/`
- vérifier que la promesse est claire
- vérifier que le ton carte/trial est rassurant
- vérifier que le sélecteur client / mode démo est lisible

### 2. Login / accès
- ouvrir `/login`
- vérifier que les personas de démo sont compréhensibles
- vérifier que le message "pas débité maintenant" est visible si présent

### 3. Admin
- ouvrir `/admin`
- vérifier lisibilité générale
- ouvrir `/admin/clients`
- créer un client via formulaire
- modifier / compléter l'intake
- vérifier les blockers / readiness affichés

### 4. Site engine / intake
- ouvrir `/admin/site-engine`
- vérifier structure guided sections
- vérifier score / checklist / preview illustratif

### 5. Leads
- ouvrir `/app/leads`
- créer un lead si l'UI le permet ou passer par landing
- vérifier apparition du lead
- vérifier next action / source / urgence
- envoyer un message sortant

### 6. Pipeline
- ouvrir `/app/pipeline`
- changer le stage d'un lead
- vérifier mise à jour de la valeur / état
- vérifier la logique visible du pipeline

### 7. Inbox
- ouvrir `/app/inbox`
- vérifier timeline conversationnelle
- vérifier distinction entrant/sortant/système
- déclencher le scénario missed_call_sms de démo si disponible
- vérifier log visible et conversation créée

### 8. ROI / home app
- ouvrir `/app`
- vérifier que les KPI ne mentent pas
- vérifier que les états vides restent honnêtes

## Critères de validation humaine
- navigation fluide
- aucune incohérence majeure de copy
- aucune erreur visuelle critique mobile
- boucle produit compréhensible
- démo missed_call_sms montrable
- admin + intake suffisamment crédibles
- inbox suffisamment convaincante pour un MVP

## Bugs à noter
- crash
- erreur d'état
- action sans feedback
- donnée incohérente
- élément trop fake/trompeur
- wording faible ou non crédible
