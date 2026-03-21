import { PipelineStage, SiteStatus } from "@prisma/client";
import { resolveScopedClientId } from "@/lib/server/demo-auth";
import {
  getClientOperationalSnapshot,
  getPipelineReadyState,
  listClients,
  listConversationsByClient,
  listLeadsByClient,
} from "@/lib/server";
import {
  assetSummary,
  clientRecord,
  inboxHighlights,
  intakeSections,
  leads as mockLeads,
  pipelineStages as mockPipelineStages,
  siteSections,
} from "@/lib/mock-data";

export const dynamic = "force-dynamic";

function formatCurrency(value?: number | string | null) {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (numeric === null || numeric === undefined || Number.isNaN(numeric)) return "—";
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(numeric);
}

function formatDateRelative(date?: Date | string | null) {
  if (!date) return "—";
  const value = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - value.getTime();
  const minutes = Math.max(1, Math.round(diff / 60000));
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.round(hours / 24);
  return `Il y a ${days} j`;
}

function titleCaseStage(stage: PipelineStage) {
  switch (stage) {
    case PipelineStage.new:
      return "Nouveau";
    case PipelineStage.quote_sent:
      return "Devis envoyé";
    case PipelineStage.waiting:
      return "En attente";
    case PipelineStage.won:
      return "Signé";
    case PipelineStage.lost:
      return "Perdu";
  }
}

function intakeStatusLabel(status?: string | null) {
  if (status === "ready") return "Prêt à produire";
  if (status === "completed") return "Complet";
  if (status === "in_progress") return "En cours";
  return status ? status.replace(/_/g, " ") : "Brouillon";
}

function siteStatusLabel(status?: SiteStatus | null) {
  if (status === SiteStatus.preview) return "Preview prête";
  if (status === SiteStatus.live) return "Publié";
  return "Brouillon";
}

function jsonStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

async function getScopedClient(clientSlug?: string | null) {
  const clients = await listClients();
  const scopedClientId = await resolveScopedClientId(clientSlug);
  const target = scopedClientId ? clients.find((client) => client.id === scopedClientId) ?? null : null;

  return { clients, target, scopedClientId };
}

export async function getAdminData() {
  try {
    const clients = await listClients();
    const recent = clients.slice(0, 6).map((client) => {
      const intake = client.intakes?.[0];
      const site = client.sites?.[0];
      return {
        name: client.name,
        slug: client.slug,
        trade: [client.trade, client.serviceArea].filter(Boolean).join(" · ") || "Client à cadrer",
        intake: intakeStatusLabel(intake?.status),
        site: siteStatusLabel(site?.status),
        missing:
          intake?.completionScore && intake.completionScore >= 70
            ? "Dossier exploitable, vérifier preuves et publication"
            : "Compléter intake, assets ou site avant preview",
      };
    });

    const active = clients.length;
    const avgCompletion =
      clients.length > 0
        ? Math.round(
            clients.reduce((sum, client) => sum + (client.intakes?.[0]?.completionScore ?? 0), 0) / clients.length,
          )
        : 0;
    const previews = clients.filter((client) => client.sites.some((site) => site.status === SiteStatus.preview)).length;
    const live = clients.filter((client) => client.sites.some((site) => site.status === SiteStatus.live)).length;

    const timeline = clients.slice(0, 3).map((client) => [
      formatDateRelative(client.updatedAt),
      client.name,
      `${intakeStatusLabel(client.intakes?.[0]?.status)} · ${siteStatusLabel(client.sites?.[0]?.status)}`,
    ] as const);

    return {
      metrics: [
        ["Clients actifs", String(active), `${Math.max(0, active - live)} dossiers encore à faire progresser.`],
        ["Complétude moyenne", `${avgCompletion}%`, "Mesurée depuis les intakes réellement enregistrés."],
        ["Previews prêtes", String(previews), "Sites en statut preview côté base."],
        ["Déploiements", String(live), "Clients déjà passés en live."],
      ] as const,
      clients: recent.length > 0 ? recent : null,
      timeline: timeline.length > 0 ? timeline : null,
    };
  } catch {
    return { metrics: null, clients: null, timeline: null };
  }
}

export async function getClientFocusData(clientSlug?: string | null) {
  try {
    const { clients, target, scopedClientId } = await getScopedClient(clientSlug);
    if (!target || !scopedClientId) {
      return { clients, selectedClient: null, requiresClientSelection: clients.length > 1 };
    }

    const snapshot = await getClientOperationalSnapshot(target.id);
    const intake = snapshot.client?.intakes?.[0];
    const site = snapshot.client?.sites?.[0];
    const proofs = jsonStringArray(intake?.proofJson);
    const areas = jsonStringArray(intake?.areasJson);
    const services = jsonStringArray(intake?.servicesJson);
    const offers = jsonStringArray(intake?.offersJson);
    const automationEnabled = snapshot.client?.automations.filter((item) => item.enabled).length ?? 0;

    return {
      clients,
      selectedClient: target,
      requiresClientSelection: false,
      header: {
        name: target.name,
        trade: target.trade,
        city: target.serviceArea,
        summary: intake?.businessSummary ?? "Résumé business encore en cours de consolidation.",
        contact: target.name,
        phone: target.phone,
        email: target.email,
        region: target.serviceArea,
        intakeStatus: intakeStatusLabel(intake?.status),
        siteStatus: siteStatusLabel(site?.status),
        deploymentStatus: site?.deploymentUrl ? "Domaine connecté" : "Domaine en attente",
      },
      quickStats: [
        ["Complétude dossier", `${intake?.completionScore ?? 0}%`, "Calculée depuis l’intake réel stocké."],
        ["Assets exploitables", String(proofs.length), "Preuves/éléments détectés dans le dossier actuel."],
        ["Leads 30 jours", String(snapshot.leads.length), "Fenêtre actuelle basée sur les leads existants récupérés."],
        ["Valeur moyenne", formatCurrency(Number(target.averageLeadValue ?? 0) || null), "Valeur moyenne lead côté fiche client."],
      ] as const,
      priorities: services.length > 0 ? services : offers,
      targetZones: areas,
      businessGoal: offers[0] ?? "Objectif business à préciser dans l’intake.",
      intakeSections: [
        {
          title: "Identité entreprise",
          score: target.phone || target.email ? "Complet" : "Action requise",
          items: [target.trade ?? "Métier à préciser", target.serviceArea ?? "Zone à préciser", target.email ?? target.phone ?? "Contact manquant"],
        },
        {
          title: "Offre & services",
          score: services.length > 0 ? "Solide" : "Action requise",
          items: services.length > 0 ? services : ["Aucun service structuré enregistré"],
        },
        {
          title: "Différenciation",
          score: intake?.businessSummary ? "Correct" : "Action requise",
          items: intake?.businessSummary ? [intake.businessSummary] : ["Résumé business manquant"],
        },
        {
          title: "Preuves & assets",
          score: proofs.length >= 3 ? "Fort" : proofs.length > 0 ? "Correct" : "Action requise",
          items: proofs.length > 0 ? proofs : ["Aucune preuve structurée enregistrée"],
        },
        {
          title: "Objectifs business",
          score: offers.length > 0 ? "Complet" : "Action requise",
          items: offers.length > 0 ? offers : ["Objectifs business manquants"],
        },
      ],
      assetSummary: [
        ["Preuves listées", `${proofs.length} reçues`, proofs.length >= 3 ? "Fort" : proofs.length > 0 ? "Correct" : "À renforcer"],
        ["Zones couvertes", `${areas.length} zones`, areas.length > 0 ? "Fort" : "À renforcer"],
        ["Automations actives", `${automationEnabled} actives`, automationEnabled > 0 ? "Correct" : "À renforcer"],
        ["Sites liés", `${snapshot.client?.sites.length ?? 0} site`, (snapshot.client?.sites.length ?? 0) > 0 ? "Fort" : "À renforcer"],
      ] as const,
      blockers: snapshot.readyState.blockers,
      siteSections: services.length > 0 || areas.length > 0 ? [
        {
          title: "Hero local",
          status: target.trade && target.serviceArea ? "Fort" : "À renforcer",
          note: "Promesse et localité dérivées de la fiche client et du site existant.",
          fields: [target.trade ?? "Métier", target.serviceArea ?? "Zone", site?.siteName ?? "Nom du site"],
        },
        {
          title: "Services prioritaires",
          status: services.length > 0 ? "Fort" : "À renforcer",
          note: "Services issus de l’intake JSON existant.",
          fields: services.length > 0 ? services : ["Aucun service enregistré"],
        },
        {
          title: "Zone d’intervention",
          status: areas.length > 0 ? "Fort" : "À renforcer",
          note: "Zones utilisables côté SEO local et CTA.",
          fields: areas.length > 0 ? areas : ["Zone non renseignée"],
        },
        {
          title: "Conversion",
          status: snapshot.leads.length > 0 ? "Correct" : "À renforcer",
          note: "Préparé pour brancher formulaire → lead → conversation proprement.",
          fields: [String(snapshot.leads.length) + " lead(s)", String(snapshot.conversations.length) + " conversation(s)", site?.deploymentUrl ?? "Preview à connecter"],
        },
      ] : null,
      qualityChecks: [
        "Hero local lisible en moins de 3 secondes sur mobile",
        "CTA visible dès l’ouverture avec numéro cliquable",
        `Complétude intake actuelle : ${intake?.completionScore ?? 0}%`,
        `Blockers détectés : ${snapshot.readyState.blockers.length}`,
      ],
    };
  } catch {
    return null;
  }
}

export async function getAppLeadsData(clientSlug?: string | null) {
  try {
    const { clients, target, scopedClientId } = await getScopedClient(clientSlug);
    if (!target || !scopedClientId) {
      return { clients, selectedClient: null, requiresClientSelection: clients.length > 1, leads: [], summary: [] as const };
    }

    const [leads, conversations] = await Promise.all([
      listLeadsByClient(target.id),
      listConversationsByClient(target.id),
    ]);

    const mapped = leads.map((lead) => ({
      id: lead.id,
      conversationId: lead.conversations[0]?.id ?? null,
      name: lead.contact.fullName || lead.contact.phone || lead.contact.email || "Lead sans nom",
      service: lead.serviceRequested || "Demande à qualifier",
      city: lead.postcode || target.serviceArea || "Zone non précisée",
      source: lead.source,
      createdAt: formatDateRelative(lead.createdAt),
      status: titleCaseStage(lead.pipelineStage),
      urgency: lead.pipelineStage === PipelineStage.new ? "Urgent" : lead.pipelineStage === PipelineStage.quote_sent ? "À relancer" : "Normal",
      phone: lead.contact.phone || "—",
      note: lead.message || "Aucun message prospect enregistré.",
      nextAction:
        lead.pipelineStage === PipelineStage.new
          ? "Appeler maintenant"
          : lead.pipelineStage === PipelineStage.quote_sent
            ? "Relancer devis"
            : "Mettre à jour",
      history: [
        `Lead reçu ${formatDateRelative(lead.createdAt)}`,
        `${lead.conversations.length} conversation(s) liée(s)`,
        lead.site?.siteName ? `Site source : ${lead.site.siteName}` : "Source site à confirmer",
      ],
    }));

    const newCount = mapped.filter((lead) => lead.status === "Nouveau").length;
    const relanceCount = mapped.filter((lead) => lead.status === "Devis envoyé").length;
    const urgentCount = mapped.filter((lead) => lead.urgency === "Urgent").length;
    const latestConversation = conversations[0];

    return {
      clients,
      selectedClient: target,
      requiresClientSelection: false,
      summary: [
        ["Nouveaux leads", String(newCount), "Calcul réel depuis les leads en stage nouveau."],
        ["Temps de rappel cible", urgentCount > 0 ? "< 10 min" : "Sous contrôle", "Signal UI prêt pour une vraie priorisation mobile."],
        ["Relances en attente", String(relanceCount), "Déduit des leads actuellement en devis envoyé."],
      ] as const,
      client: target,
      leads: mapped,
      featuredLead: mapped[0] ?? null,
      latestConversation,
    };
  } catch {
    return null;
  }
}

export async function getPipelineData(clientSlug?: string | null) {
  try {
    const { clients, target, scopedClientId } = await getScopedClient(clientSlug);
    if (!target || !scopedClientId) {
      return { clients, selectedClient: null, requiresClientSelection: clients.length > 1, stages: [], roiSummary: [] as const };
    }

    const [leads, readyState, snapshot] = await Promise.all([
      listLeadsByClient(target.id),
      getPipelineReadyState(target.id),
      getClientOperationalSnapshot(target.id),
    ]);
    const stages = [PipelineStage.new, PipelineStage.waiting, PipelineStage.quote_sent, PipelineStage.won, PipelineStage.lost].map((stage) => {
      const items = leads.filter((lead) => lead.pipelineStage === stage);
      const value = items.reduce((sum, lead) => sum + Number(lead.wonAmount ?? lead.quotedAmount ?? lead.estimatedValue ?? target.averageLeadValue ?? 0), 0);
      return {
        name: titleCaseStage(stage),
        count: items.length,
        revenue: formatCurrency(value),
        description:
          stage === PipelineStage.new
            ? "Leads entrants à qualifier ou rappeler très vite."
            : stage === PipelineStage.quote_sent
              ? "Moment sensible : relance propre et rapide recommandée."
              : stage === PipelineStage.won
                ? "Chantiers gagnés, visibles dans le ROI simple."
                : stage === PipelineStage.lost
                  ? "Perdus documentés pour garder une lecture honnête."
                  : "Leads en cours de décision ou de suivi.",
        items: items.slice(0, 4).map((lead) => lead.contact.fullName || lead.serviceRequested || "Lead sans nom"),
      };
    });

    const openLeads = leads.filter(
      (lead) => lead.pipelineStage !== PipelineStage.won && lead.pipelineStage !== PipelineStage.lost,
    );
    const pipelineValue = openLeads.reduce(
      (sum, lead) => sum + Number(lead.quotedAmount ?? lead.estimatedValue ?? target.averageLeadValue ?? 0),
      0,
    );
    const wonCount = leads.filter((lead) => lead.pipelineStage === PipelineStage.won).length;

    return {
      clients,
      selectedClient: target,
      requiresClientSelection: false,
      roiSummary: [
        ["Leads ouverts", String(openLeads.length), "Base réelle calculée depuis les stages ouverts."],
        ["Valeur pipeline", formatCurrency(pipelineValue), "Somme des montants estimés/quoted disponibles."],
        ["Chantiers signés", String(wonCount), `Blockers pipeline restants : ${readyState.blockers.length}.`],
      ] as const,
      client: target,
      stages,
      readyState,
      automationLogs: snapshot.automationLogs.map((log) => ({
        id: log.id,
        type: log.automation.type,
        status: log.status,
        reason: log.reason,
        scheduledFor: log.scheduledFor ? formatDateRelative(log.scheduledFor) : "—",
        leadLabel: log.lead?.contact.fullName || log.lead?.serviceRequested || "Lead lié",
      })),
    };
  } catch {
    return null;
  }
}

export async function getArtisanHomeData(clientSlug?: string | null) {
  try {
    const { clients, target, scopedClientId } = await getScopedClient(clientSlug);
    if (!target || !scopedClientId) {
      return { clients, selectedClient: null, requiresClientSelection: clients.length > 1, metrics: [] as const, conversations: [] as const };
    }

    const [leads, conversations] = await Promise.all([
      listLeadsByClient(target.id),
      listConversationsByClient(target.id),
    ]);

    const newCount = leads.filter((lead) => lead.pipelineStage === PipelineStage.new).length;
    const waitingReply = conversations.filter((conversation) => conversation.status === "open").length;
    const quoteFollowups = leads.filter((lead) => lead.pipelineStage === PipelineStage.quote_sent).length;
    const estimatedCa = leads.reduce(
      (sum, lead) => sum + Number(lead.quotedAmount ?? lead.estimatedValue ?? target.averageLeadValue ?? 0),
      0,
    );

    return {
      clients,
      selectedClient: target,
      requiresClientSelection: false,
      metrics: [
        ["Nouveaux leads", String(newCount), "Dont demandes réellement stockées en base."],
        ["À rappeler", String(waitingReply), "Conversations ouvertes encore actives."],
        ["Devis à relancer", String(quoteFollowups), "Leads en devis envoyé à sécuriser."],
        ["CA estimé", formatCurrency(estimatedCa), "Lecture simple issue des montants disponibles."],
      ] as const,
      conversations: conversations.slice(0, 4).map((conversation) => [
        conversation.contact.fullName || conversation.contact.phone || "Contact",
        conversation.lead?.serviceRequested || "Conversation active",
        conversation.messages.at(-1)?.body || "Pas encore de message utile",
      ] as const),
    };
  } catch {
    return null;
  }
}

export const fallbackData = {
  admin: {
    metrics: null,
    clients: null,
    timeline: null,
  },
  clientFocus: {
    clients: [],
    selectedClient: null,
    requiresClientSelection: false,
    header: {
      name: clientRecord.name,
      trade: clientRecord.trade,
      city: clientRecord.city,
      summary: clientRecord.businessSummary,
      contact: clientRecord.contact,
      phone: clientRecord.phone,
      email: clientRecord.email,
      region: clientRecord.region,
      intakeStatus: clientRecord.intakeStatus,
      siteStatus: clientRecord.siteStatus,
      deploymentStatus: clientRecord.deploymentStatus,
    },
    quickStats: [
      ["Complétude dossier", `${clientRecord.completion}%`, "Le brief est exploitable, mais la preuve sociale peut encore monter."],
      ["Assets exploitables", "17", "Photos, logo, avant/après et coordonnées déjà consolidés."],
      ["Leads 30 jours", "14", "Le client a déjà une base crédible pour la première preview ROI."],
      ["Valeur moyenne", "1 850€", "Référence utile pour l’estimation simple du pipeline."],
    ] as const,
    priorities: clientRecord.priorities,
    targetZones: clientRecord.targetZones,
    businessGoal: clientRecord.businessGoal,
    intakeSections,
    assetSummary,
    blockers: clientRecord.blockers,
    siteSections,
    qualityChecks: [
      "Hero local lisible en moins de 3 secondes sur mobile",
      "CTA visible dès l’ouverture avec numéro cliquable",
      "Preuves chantier et avis réels présents avant le CTA final",
      "Zones d’intervention cohérentes avec la promesse locale",
    ],
  },
  leads: {
    clients: [],
    selectedClient: null,
    requiresClientSelection: false,
    summary: [
      ["Nouveaux leads", "4", "À traiter vite pour garder la promesse de rappel rapide."],
      ["Temps de rappel cible", "< 10 min", "Lecture mobile et CTA d’action visibles en permanence."],
      ["Relances en attente", "2", "Devis envoyés à sécuriser sans dérive CRM."],
    ] as const,
    leads: mockLeads,
    featuredLead: mockLeads[0],
    latestConversation: null,
  },
  pipeline: {
    clients: [],
    selectedClient: null,
    requiresClientSelection: false,
    roiSummary: [
      ["Leads ouverts", "10", "Base de calcul simple et lisible."],
      ["Valeur pipeline", "62,1k€", "Somme estimée des opportunités encore vivantes."],
      ["Chantiers signés", "1", "Déjà compté dans le ROI simple."],
    ] as const,
    stages: mockPipelineStages,
    readyState: null,
  },
  artisanHome: {
    clients: [],
    selectedClient: null,
    requiresClientSelection: false,
    metrics: [
      ["Nouveaux leads", "3", "Dont 2 demandes urgentes reçues aujourd’hui."],
      ["À rappeler", "2", "Prospects sans réponse depuis moins de 24h."],
      ["Devis à relancer", "1", "Relance recommandée avant demain midi."],
      ["CA estimé", "14,8k€", "Valeur potentielle des opportunités ouvertes."],
    ] as const,
    conversations: inboxHighlights,
  },
};
