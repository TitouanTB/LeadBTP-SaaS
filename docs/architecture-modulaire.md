# Architecture modulaire - LeadBTP SaaS

## Objectif
Construire un SaaS simple, modulaire et scalable, centré sur la récupération et la conversion de leads pour artisans BTP.

## Principe
Le produit est séparé en 2 couches :
1. **Site Engine** — acquisition et capture
2. **SaaS Core** — traitement, conversion, suivi, ROI

---

## 1. Site Engine

### 1.1 Site Builder Admin
Permet à Titouan de produire un site client en interne.

#### Rôle
- saisir les infos client
- générer le contenu assisté
- prévisualiser
- valider visuellement
- lancer le déploiement

#### Sorties
- structure du site
- contenu
- assets
- config domaine
- repo/site déployé

### 1.2 Website Factory
Système de production de pages orienté conversion.

#### Composants
- sections standardisées
- widgets de conversion
- blocs métier
- blocs local SEO
- galerie / preuve sociale
- CTA persistants

#### Règle
Même ossature stratégique, rendu fortement personnalisé.

### 1.3 Deploy Engine
Déploie les sites clients.

#### Rôle
- push vers repo dédié client
- déploiement Vercel
- connexion domaine
- HTTPS

#### MVP
- V1 manuelle/assistée possible côté admin
- automatisation complète ensuite

---

## 2. SaaS Core

### 2.1 Auth Module
#### Rôle
- login admin
- login artisan
- rôles
- reset mot de passe

#### Tech
- Supabase Auth

### 2.2 Clients Module
#### Rôle
- gérer les comptes artisans
- stocker leur plan, secteur, config, valeur lead
- stocker leur état d'activation

### 2.3 Leads Module
#### Rôle
- centraliser tous les leads
- stocker statut, montant, RDV, source
- servir de base au pipeline et ROI

#### Sources
- formulaire site
- SMS
- email plus tard
- referral

### 2.4 Conversations / Inbox Module
#### Rôle
- regrouper les échanges par contact
- afficher les messages entrants/sortants
- montrer les messages auto
- permettre la réponse artisan

#### Canaux MVP
- SMS
- formulaire
- referral

#### Hors MVP initial si besoin
- email inbound complet

### 2.5 Automations Module
#### Rôle
- exécuter les scénarios automatiques
- journaliser chaque envoi
- éviter les doublons
- respecter les horaires

#### MVP recommandé
1. SMS appel manqué
2. relances devis
3. rappels RDV
4. funnel avis

#### V2+
- referral client
- réactivation anciens clients
- campagnes importées

### 2.6 Pipeline Module
#### Rôle
- visualiser l'état commercial des leads
- suivre les colonnes métier
- montrer l'urgence
- permettre les changements de statut

#### Colonnes MVP
- nouveau
- devis_envoye
- en_attente
- signe
- perdu

### 2.7 ROI Module
#### Rôle
- prouver la valeur du système
- calculer leads, appels récupérés, relances, avis, valeur estimée
- soutenir la rétention

#### Principe
Le ROI doit être simple, concret et compréhensible en 10 secondes.

### 2.8 Notifications Module
#### Rôle
- notifier l'artisan
- notifier l'admin

#### MVP
- email récap
- alertes simples

#### V2
- push mobile

---

## 3. Admin Layer

### 3.1 Admin Dashboard
Pour Titouan.

#### Rôle
- créer/configurer clients
- gérer les sites
- activer les automations
- voir l'état des déploiements
- piloter les campagnes et imports

### 3.2 Internal Ops Tools
#### Rôle
- imports CSV
- QA
- relances manuelles
- debug webhooks
- revue des automations

---

## 4. Data model - vue logique

### Noyau
- users
- clients
- sites
- leads
- conversations
- messages
- automations
- automation_logs
- message_templates

### Extensions
- avis_funnels
- referrals_leadbtp
- referrals_clients
- campagnes_anciens_clients
- prospects_anciens

---

## 5. Priorité MVP réelle

### À construire d'abord
1. auth
2. clients
3. leads
4. site form ingestion
5. inbox SMS/form
6. SMS appel manqué
7. relances devis
8. pipeline
9. ROI simple
10. admin minimal

### À repousser
- email inbound complet
- referral complet
- campagnes anciens clients
- PWA poussée
- WhatsApp
- scoring IA lead
- PDF reporting

---

## 6. Ordre de build recommandé

### Phase 1
- auth
- clients
- leads
- admin minimal
- structure DB

### Phase 2
- form ingestion
- conversations
- messages
- inbox MVP

### Phase 3
- automations MVP
- logs
- templates messages

### Phase 4
- pipeline
- ROI dashboard

### Phase 5
- site builder admin + website factory ops

---

## 7. Règles d'architecture
- mobile-first côté artisan
- admin séparé de l'expérience artisan
- automations toujours journalisées
- chaque feature doit soutenir récupération ou conversion
- éviter les modules gadgets
- privilégier la lisibilité à la sophistication
