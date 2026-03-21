export const clientRecord = {
  id: 'clt_dubois_couverture',
  name: 'Dubois Couverture',
  trade: 'Couvreur',
  city: 'Nantes',
  region: 'Loire-Atlantique',
  contact: 'Antoine Dubois',
  phone: '06 24 18 92 44',
  email: 'antoine@dubois-couverture.fr',
  website: 'dubois-couverture.fr',
  completion: 86,
  intakeStatus: 'Prêt à produire',
  siteStatus: 'Preview prête',
  deploymentStatus: 'Domaine en attente',
  businessSummary:
    'Entreprise familiale positionnée sur la couverture, la zinguerie et les urgences fuite avec une promesse de devis rapide et de chantier laissé propre.',
  priorities: ['Recherche de fuite', 'Rénovation toiture', 'Zinguerie'],
  targetZones: ['Nantes', 'Rezé', 'Vertou', 'Saint-Sébastien-sur-Loire'],
  businessGoal: 'Obtenir surtout des appels qualifiés sur les demandes urgentes et les rénovations complètes.',
  blockers: [
    '2 avis Google à valider avant publication finale',
    'Zone secondaire à confirmer autour de Carquefou',
  ],
};

export const intakeSections = [
  {
    title: 'Identité entreprise',
    score: 'Complet',
    items: ['SIREN vérifié', 'Coordonnées et zones couvertes remplies', 'Google Business Profile relié'],
  },
  {
    title: 'Offre & services',
    score: 'Solide',
    items: ['3 services prioritaires hiérarchisés', 'Délais d’intervention précisés', 'Panier moyen indicatif ajouté'],
  },
  {
    title: 'Différenciation',
    score: 'Correct',
    items: ['Intervention sous 48h', 'Chantiers laissés propres', 'Garantie décennale renseignée'],
  },
  {
    title: 'Preuves & assets',
    score: 'Action requise',
    items: ['12 photos chantier reçues', 'Logo HD reçu', '2 avis supplémentaires recommandés'],
  },
  {
    title: 'Objectifs business',
    score: 'Complet',
    items: ['Appels en priorité', 'Zones urgences définies', 'Service le plus rentable identifié'],
  },
  {
    title: 'Style & inspiration',
    score: 'Complet',
    items: ['Style premium sobre', 'Références locales validées', 'Préférence photo chantier réel'],
  },
] as const;

export const assetSummary = [
  ['Photos chantier', '12 reçues', 'Fort'],
  ['Avis clients', '3 utilisables', 'À renforcer'],
  ['Branding', 'Logo + palette validés', 'Fort'],
  ['Avant / après', '2 séries propres', 'Correct'],
] as const;

export const siteSections = [
  {
    title: 'Hero local',
    status: 'Fort',
    note: 'Promesse claire, photo réelle et CTA visible au-dessus de la ligne de flottaison.',
    fields: ['H1 métier + ville', 'Sous-promesse', 'Badges de réassurance', 'Formulaire 3 champs'],
  },
  {
    title: 'Réassurance rapide',
    status: 'Correct',
    note: 'Les garanties et délais sont là, mais la preuve sociale peut être encore densifiée.',
    fields: ['Années d’expérience', 'Note Google', 'Garantie décennale', 'Délai d’intervention'],
  },
  {
    title: 'Services prioritaires',
    status: 'Fort',
    note: '3 services alignés avec les demandes rentables et les urgences.',
    fields: ['Recherche de fuite', 'Rénovation toiture', 'Zinguerie'],
  },
  {
    title: 'Galerie & avis',
    status: 'À renforcer',
    note: 'La galerie est bonne, mais il manque encore deux avis pour une confiance plus forte.',
    fields: ['12 photos retenues', '3 avis publiables', '1 cas avant / après'],
  },
  {
    title: 'Zone d’intervention',
    status: 'Fort',
    note: 'Ciblage local crédible et utile pour le SEO local et les CTA.',
    fields: ['Nantes', 'Rezé', 'Vertou', 'Saint-Sébastien'],
  },
  {
    title: 'CTA final',
    status: 'Correct',
    note: 'Le fond est là, mais une réassurance finale additionnelle améliorerait la conversion.',
    fields: ['Formulaire étendu', 'Numéro cliquable', 'Rappel sous 24h'],
  },
] as const;

export const leads = [
  {
    id: 'lead_001',
    name: 'Lucie Martin',
    service: 'Recherche de fuite',
    city: 'Rezé',
    source: 'Formulaire hero',
    createdAt: 'Il y a 8 min',
    status: 'Nouveau',
    urgency: 'Urgent',
    phone: '06 81 22 10 44',
    note: 'Souhaite un rappel avant 10h, infiltration visible au plafond du salon.',
    nextAction: 'Appeler maintenant',
  },
  {
    id: 'lead_002',
    name: 'Thomas Bernard',
    service: 'Réfection zinguerie',
    city: 'Nantes',
    source: 'CTA final',
    createdAt: 'Hier · 18:12',
    status: 'Contacté',
    urgency: 'Normal',
    phone: '06 72 19 33 58',
    note: 'Photos reçues, devis à envoyer avant lundi.',
    nextAction: 'Préparer devis',
  },
  {
    id: 'lead_003',
    name: 'Atelier Rivière',
    service: 'Maintenance toiture',
    city: 'Vertou',
    source: 'Sticky call widget',
    createdAt: 'Hier · 11:40',
    status: 'Devis envoyé',
    urgency: 'À relancer',
    phone: '02 40 18 27 19',
    note: 'Relance recommandée sous 24h pour arbitrage avec un concurrent.',
    nextAction: 'Envoyer relance',
  },
  {
    id: 'lead_004',
    name: 'Sophie Jamin',
    service: 'Rénovation toiture',
    city: 'Saint-Herblain',
    source: 'Formulaire hero',
    createdAt: 'Jeudi · 15:04',
    status: 'En attente',
    urgency: 'Suivi',
    phone: '06 43 55 91 04',
    note: 'Attend un second passage pour confirmer l’étendue du chantier.',
    nextAction: 'Replanifier visite',
  },
] as const;

export const pipelineStages = [
  {
    name: 'Nouveau',
    count: 4,
    revenue: '18,4k€',
    description: 'Leads entrants à qualifier ou rappeler très vite.',
    items: ['Lucie Martin', 'Entreprise Delaunay'],
  },
  {
    name: 'Contacté',
    count: 3,
    revenue: '12,8k€',
    description: 'Échange lancé, infos collectées, décision en préparation.',
    items: ['Thomas Bernard', 'Sophie Jamin'],
  },
  {
    name: 'Devis envoyé',
    count: 2,
    revenue: '21,3k€',
    description: 'Moment sensible : relance propre et rapide recommandée.',
    items: ['Atelier Rivière', 'SCI Mimosas'],
  },
  {
    name: 'Signé',
    count: 1,
    revenue: '9,6k€',
    description: 'Chantiers gagnés, intégrés au ROI simple visible par l’artisan.',
    items: ['Mme Le Bihan'],
  },
  {
    name: 'Perdu',
    count: 1,
    revenue: '4,2k€',
    description: 'Perdus documentés pour garder une lecture honnête de la perf.',
    items: ['Cabinet Lenoir'],
  },
] as const;

export const inboxHighlights = [
  ['Lucie Martin', 'Nouveau lead site · recherche de fuite', 'SMS de confirmation envoyé automatiquement'],
  ['Thomas Bernard', 'Échange après appel', 'Le client attend le devis PDF lundi matin'],
  ['Atelier Rivière', 'Relance devis', 'Dernière réponse il y a 21h'],
] as const;
