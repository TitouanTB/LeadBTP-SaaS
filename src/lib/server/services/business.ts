import {
  AutomationRunStatus,
  AutomationType,
  ConversationChannel,
  ConversationStatus,
  LeadSource,
  LeadStatus,
  MessageDirection,
  MessageStatus,
  PipelineStage,
  Prisma,
} from "@prisma/client";
import { db } from "@/lib/server/db";

const DEFAULT_PIPELINE_STAGES: PipelineStage[] = [
  PipelineStage.new,
  PipelineStage.quote_sent,
  PipelineStage.waiting,
  PipelineStage.won,
  PipelineStage.lost,
];

export type CreateClientInput = {
  name: string;
  slug: string;
  trade?: string | null;
  serviceArea?: string | null;
  phone?: string | null;
  email?: string | null;
  averageLeadValue?: number | null;
  averageJobValue?: number | null;
};

export type UpsertIntakeInput = {
  clientId: string;
  status?: string;
  businessSummary?: string | null;
  services?: string[];
  areas?: string[];
  proofs?: string[];
  offers?: string[];
  branding?: Record<string, unknown> | null;
  assets?: Record<string, unknown> | null;
};

export type IngestLeadInput = {
  clientId: string;
  siteId?: string | null;
  source?: LeadSource;
  fullName?: string | null;
  phone?: string | null;
  email?: string | null;
  serviceRequested?: string | null;
  message?: string | null;
  postcode?: string | null;
  estimatedValue?: number | null;
};

export type CreateConversationMessageInput = {
  conversationId: string;
  body: string;
  direction: MessageDirection;
  status?: MessageStatus;
  sentByUserId?: string | null;
  providerMessageId?: string | null;
};

export type PipelineReadyState = {
  clientId: string;
  clientReady: boolean;
  siteReady: boolean;
  intakeReady: boolean;
  automationReady: boolean;
  pipelineReady: boolean;
  blockers: string[];
};

function toDecimal(value?: number | null) {
  if (value === null || value === undefined) return undefined;
  return new Prisma.Decimal(value);
}

function toJsonValue(value?: Record<string, unknown> | null) {
  if (!value) return Prisma.JsonNull;
  return value as Prisma.InputJsonValue;
}

function compactStrings(values: Array<string | null | undefined>) {
  return values.map((value) => value?.trim()).filter((value): value is string => Boolean(value));
}

function normalizePhone(phone?: string | null) {
  if (!phone) return null;
  const digits = phone.replace(/[^\d+]/g, "").trim();
  return digits.length > 0 ? digits : null;
}

function normalizeEmail(email?: string | null) {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  return normalized.length > 0 ? normalized : null;
}

function computeIntakeCompletion(input: UpsertIntakeInput) {
  const checks = [
    Boolean(input.businessSummary?.trim()),
    compactStrings(input.services ?? []).length > 0,
    compactStrings(input.areas ?? []).length > 0,
    compactStrings(input.proofs ?? []).length > 0,
    compactStrings(input.offers ?? []).length > 0,
    Boolean(input.branding && Object.keys(input.branding).length > 0),
  ];

  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function pipelineStageToLeadStatus(stage: PipelineStage): LeadStatus {
  switch (stage) {
    case PipelineStage.new:
      return LeadStatus.new;
    case PipelineStage.quote_sent:
    case PipelineStage.waiting:
      return LeadStatus.contacted;
    case PipelineStage.won:
      return LeadStatus.qualified;
    case PipelineStage.lost:
      return LeadStatus.archived;
    default:
      return LeadStatus.new;
  }
}

export async function createClient(input: CreateClientInput) {
  return db.client.create({
    data: {
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      trade: input.trade?.trim() || null,
      serviceArea: input.serviceArea?.trim() || null,
      phone: normalizePhone(input.phone),
      email: normalizeEmail(input.email),
      averageLeadValue: toDecimal(input.averageLeadValue),
      averageJobValue: toDecimal(input.averageJobValue),
    },
  });
}

export async function upsertClientIntake(input: UpsertIntakeInput) {
  const completionScore = computeIntakeCompletion(input);

  const existing = await db.intake.findFirst({
    where: { clientId: input.clientId },
    orderBy: { updatedAt: "desc" },
  });

  const payload: Prisma.IntakeUncheckedUpdateInput = {
    status: input.status ?? (completionScore >= 80 ? "ready" : "draft"),
    completionScore,
    businessSummary: input.businessSummary?.trim() || null,
    servicesJson: compactStrings(input.services ?? []),
    areasJson: compactStrings(input.areas ?? []),
    proofJson: compactStrings(input.proofs ?? []),
    offersJson: compactStrings(input.offers ?? []),
    brandingJson: toJsonValue(input.branding),
    assetsJson: toJsonValue(input.assets),
  };

  if (existing) {
    return db.intake.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return db.intake.create({
    data: {
      clientId: input.clientId,
      status: input.status ?? (completionScore >= 80 ? "ready" : "draft"),
      completionScore,
      businessSummary: input.businessSummary?.trim() || null,
      servicesJson: compactStrings(input.services ?? []),
      areasJson: compactStrings(input.areas ?? []),
      proofJson: compactStrings(input.proofs ?? []),
      offersJson: compactStrings(input.offers ?? []),
      brandingJson: toJsonValue(input.branding),
      assetsJson: toJsonValue(input.assets),
    },
  });
}

export async function ingestLeadFromForm(input: IngestLeadInput) {
  const source = input.source ?? LeadSource.website_form;
  const phone = normalizePhone(input.phone);
  const email = normalizeEmail(input.email);

  if (!phone && !email) {
    throw new Error("Lead ingestion requires at least a phone or an email.");
  }

  return db.$transaction(async (tx) => {
    const existingContact = await tx.contact.findFirst({
      where: {
        clientId: input.clientId,
        OR: [
          ...(phone ? [{ phone }] : []),
          ...(email ? [{ email }] : []),
        ],
      },
      orderBy: { createdAt: "asc" },
    });

    const contact = existingContact
      ? await tx.contact.update({
          where: { id: existingContact.id },
          data: {
            fullName: input.fullName?.trim() || existingContact.fullName,
            phone: phone ?? existingContact.phone,
            email: email ?? existingContact.email,
          },
        })
      : await tx.contact.create({
          data: {
            clientId: input.clientId,
            fullName: input.fullName?.trim() || null,
            phone,
            email,
            sourceFirst: source,
          },
        });

    const lead = await tx.lead.create({
      data: {
        clientId: input.clientId,
        siteId: input.siteId ?? null,
        contactId: contact.id,
        source,
        status: LeadStatus.new,
        pipelineStage: PipelineStage.new,
        serviceRequested: input.serviceRequested?.trim() || null,
        message: input.message?.trim() || null,
        postcode: input.postcode?.trim() || null,
        estimatedValue: toDecimal(input.estimatedValue),
      },
    });

    const conversation = await tx.conversation.create({
      data: {
        clientId: input.clientId,
        contactId: contact.id,
        leadId: lead.id,
        channel: source === LeadSource.sms ? ConversationChannel.sms : ConversationChannel.form,
        status: ConversationStatus.open,
        lastMessageAt: new Date(),
      },
    });

    const inboundBody = compactStrings([
      input.serviceRequested,
      input.message,
      input.postcode ? `CP ${input.postcode}` : null,
    ]).join(" · ");

    const message = await tx.message.create({
      data: {
        conversationId: conversation.id,
        clientId: input.clientId,
        contactId: contact.id,
        channel: conversation.channel,
        direction: MessageDirection.inbound,
        body: inboundBody || "Nouveau lead entrant",
        status: MessageStatus.received,
      },
    });

    await tx.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: message.createdAt },
    });

    return {
      dedupedContact: Boolean(existingContact),
      contact,
      lead,
      conversation: { ...conversation, lastMessageAt: message.createdAt },
      message,
    };
  });
}

export async function appendConversationMessage(input: CreateConversationMessageInput) {
  const conversation = await db.conversation.findUnique({
    where: { id: input.conversationId },
    select: {
      id: true,
      clientId: true,
      contactId: true,
      channel: true,
    },
  });

  if (!conversation) {
    throw new Error("Conversation not found.");
  }

  const message = await db.message.create({
    data: {
      conversationId: conversation.id,
      clientId: conversation.clientId,
      contactId: conversation.contactId,
      channel: conversation.channel,
      direction: input.direction,
      body: input.body.trim(),
      status: input.status ?? (input.direction === MessageDirection.inbound ? MessageStatus.received : MessageStatus.sent),
      sentByUserId: input.sentByUserId ?? null,
      providerMessageId: input.providerMessageId ?? null,
    },
  });

  await db.conversation.update({
    where: { id: conversation.id },
    data: {
      lastMessageAt: message.createdAt,
      status: ConversationStatus.open,
    },
  });

  return message;
}

export async function moveLeadToStage(params: {
  clientId: string;
  leadId: string;
  stage: PipelineStage;
  quotedAmount?: number | null;
  wonAmount?: number | null;
}) {
  const existingLead = await db.lead.findFirst({
    where: {
      id: params.leadId,
      clientId: params.clientId,
    },
  });

  if (!existingLead) {
    throw new Error("Lead not found for client.");
  }

  const now = new Date();
  const quoteSentAt = params.stage === PipelineStage.quote_sent ? existingLead.quoteSentAt ?? now : existingLead.quoteSentAt;
  const wonAt = params.stage === PipelineStage.won ? existingLead.wonAt ?? now : null;
  const lostAt = params.stage === PipelineStage.lost ? existingLead.lostAt ?? now : null;

  return db.lead.update({
    where: { id: existingLead.id },
    data: {
      pipelineStage: params.stage,
      status: pipelineStageToLeadStatus(params.stage),
      quotedAmount: params.quotedAmount !== undefined ? toDecimal(params.quotedAmount) : undefined,
      wonAmount: params.wonAmount !== undefined ? toDecimal(params.wonAmount) : undefined,
      quoteSentAt,
      wonAt,
      lostAt,
    },
  });
}

export async function ensureDefaultAutomations(clientId: string) {
  const automations = await Promise.all(
    [AutomationType.missed_call_sms, AutomationType.quote_followup].map((type) =>
      db.automation.upsert({
        where: { clientId_type: { clientId, type } },
        update: {},
        create: {
          clientId,
          type,
          enabled: false,
          settingsJson: {},
        },
      }),
    ),
  );

  return automations;
}

export async function scheduleQuoteFollowupIfEligible(params: {
  clientId: string;
  leadId: string;
  conversationId: string;
  delayHours?: number;
}) {
  const automation = await db.automation.findUnique({
    where: {
      clientId_type: {
        clientId: params.clientId,
        type: AutomationType.quote_followup,
      },
    },
  });

  if (!automation || !automation.enabled) {
    return { scheduled: false, reason: "automation_disabled" as const };
  }

  const lead = await db.lead.findFirst({
    where: {
      id: params.leadId,
      clientId: params.clientId,
      pipelineStage: PipelineStage.quote_sent,
    },
  });

  if (!lead) {
    return { scheduled: false, reason: "lead_not_in_quote_stage" as const };
  }

  const dedupeKey = `quote_followup:${params.clientId}:${params.leadId}:${lead.quoteSentAt?.toISOString() ?? "pending"}`;
  const existing = await db.automationLog.findUnique({ where: { dedupeKey } });

  if (existing) {
    return { scheduled: false, reason: "duplicate" as const, log: existing };
  }

  const scheduledFor = new Date(Date.now() + (params.delayHours ?? 24) * 60 * 60 * 1000);

  const log = await db.automationLog.create({
    data: {
      automationId: automation.id,
      clientId: params.clientId,
      leadId: params.leadId,
      conversationId: params.conversationId,
      status: AutomationRunStatus.scheduled,
      reason: "Quote follow-up scheduled from pipeline stage change",
      scheduledFor,
      dedupeKey,
      payloadJson: {
        automationType: AutomationType.quote_followup,
        delayHours: params.delayHours ?? 24,
      },
    },
  });

  return { scheduled: true, log };
}

export async function triggerMissedCallSmsDemo(params: {
  clientId: string;
  fullName?: string | null;
  phone: string;
  serviceRequested?: string | null;
  note?: string | null;
}) {
  const phone = normalizePhone(params.phone);

  if (!phone) {
    throw new Error("A valid phone is required to simulate a missed call SMS.");
  }

  return db.$transaction(async (tx) => {
    const automation = await tx.automation.findUnique({
      where: {
        clientId_type: {
          clientId: params.clientId,
          type: AutomationType.missed_call_sms,
        },
      },
    });

    const contact = await tx.contact.upsert({
      where: {
        id: `${params.clientId}:${phone}`,
      },
      update: {
        fullName: params.fullName?.trim() || undefined,
        phone,
      },
      create: {
        id: `${params.clientId}:${phone}`,
        clientId: params.clientId,
        fullName: params.fullName?.trim() || null,
        phone,
        sourceFirst: LeadSource.sms,
      },
    });

    const lead = await tx.lead.create({
      data: {
        clientId: params.clientId,
        contactId: contact.id,
        source: LeadSource.sms,
        status: LeadStatus.new,
        pipelineStage: PipelineStage.new,
        serviceRequested: params.serviceRequested?.trim() || "Appel manqué",
        message: params.note?.trim() || "Appel manqué détecté, SMS automatique envoyé.",
      },
    });

    const conversation = await tx.conversation.create({
      data: {
        clientId: params.clientId,
        contactId: contact.id,
        leadId: lead.id,
        channel: ConversationChannel.sms,
        status: ConversationStatus.open,
        lastMessageAt: new Date(),
      },
    });

    const inbound = await tx.message.create({
      data: {
        conversationId: conversation.id,
        clientId: params.clientId,
        contactId: contact.id,
        channel: ConversationChannel.sms,
        direction: MessageDirection.system,
        body: "Appel manqué détecté sur la ligne locale.",
        status: MessageStatus.received,
      },
    });

    const dedupeKey = `missed_call_sms:${params.clientId}:${lead.id}`;
    const log = automation
      ? await tx.automationLog.create({
          data: {
            automationId: automation.id,
            clientId: params.clientId,
            leadId: lead.id,
            conversationId: conversation.id,
            status: automation.enabled ? AutomationRunStatus.sent : AutomationRunStatus.skipped,
            reason: automation.enabled
              ? "SMS appel manqué envoyé automatiquement depuis le scénario démo"
              : "Automation missed_call_sms désactivée",
            executedAt: new Date(),
            dedupeKey,
            payloadJson: {
              automationType: AutomationType.missed_call_sms,
              demo: true,
            },
          },
        })
      : null;

    if (automation?.enabled && log) {
      const smsBody = `Bonjour${contact.fullName ? ` ${contact.fullName}` : ""}, nous avons vu votre appel manqué. Répondez à ce SMS et on vous rappelle rapidement.`;
      const outbound = await tx.message.create({
        data: {
          conversationId: conversation.id,
          clientId: params.clientId,
          contactId: contact.id,
          channel: ConversationChannel.sms,
          direction: MessageDirection.outbound,
          body: smsBody,
          status: MessageStatus.sent,
          automationLogId: log.id,
        },
      });

      await tx.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: outbound.createdAt },
      });

      return { contact, lead, conversation, inbound, outbound, log };
    }

    await tx.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: inbound.createdAt },
    });

    return { contact, lead, conversation, inbound, outbound: null, log };
  });
}

export async function getPipelineReadyState(clientId: string): Promise<PipelineReadyState> {
  const [client, intake, siteCount, automationCount, leadCount] = await Promise.all([
    db.client.findUnique({
      where: { id: clientId },
      select: {
        id: true,
        name: true,
        trade: true,
        serviceArea: true,
        phone: true,
        email: true,
      },
    }),
    db.intake.findFirst({
      where: { clientId },
      orderBy: { updatedAt: "desc" },
      select: {
        completionScore: true,
        businessSummary: true,
        servicesJson: true,
        areasJson: true,
      },
    }),
    db.site.count({
      where: {
        clientId,
      },
    }),
    db.automation.count({
      where: {
        clientId,
        type: { in: [AutomationType.missed_call_sms, AutomationType.quote_followup] },
      },
    }),
    db.lead.count({ where: { clientId, pipelineStage: { in: DEFAULT_PIPELINE_STAGES } } }),
  ]);

  const blockers: string[] = [];

  if (!client) {
    return {
      clientId,
      clientReady: false,
      siteReady: false,
      intakeReady: false,
      automationReady: false,
      pipelineReady: false,
      blockers: ["client_missing"],
    };
  }

  const clientReady = Boolean(client.name && (client.phone || client.email) && client.trade && client.serviceArea);
  const intakeReady = Boolean(
    intake &&
      intake.completionScore >= 60 &&
      intake.businessSummary &&
      Array.isArray(intake.servicesJson) &&
      intake.servicesJson.length > 0 &&
      Array.isArray(intake.areasJson) &&
      intake.areasJson.length > 0,
  );
  const siteReady = siteCount > 0;
  const automationReady = automationCount >= 2;
  const pipelineReady = clientReady && intakeReady && siteReady && automationReady;

  if (!clientReady) blockers.push("client_identity_incomplete");
  if (!intakeReady) blockers.push("intake_incomplete");
  if (!siteReady) blockers.push("site_missing");
  if (!automationReady) blockers.push("automations_missing");
  if (leadCount === 0) blockers.push("no_leads_yet");

  return {
    clientId,
    clientReady,
    intakeReady,
    siteReady,
    automationReady,
    pipelineReady,
    blockers,
  };
}

export async function getClientOperationalSnapshot(clientId: string) {
  const [client, leads, conversations, automationLogs, pipelineSummary, readyState] = await Promise.all([
    db.client.findUnique({
      where: { id: clientId },
      include: {
        intakes: { orderBy: { updatedAt: "desc" }, take: 1 },
        sites: true,
        automations: true,
      },
    }),
    db.lead.findMany({
      where: { clientId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { contact: true },
    }),
    db.conversation.findMany({
      where: { clientId },
      orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
      take: 20,
      include: {
        contact: true,
        messages: { orderBy: { createdAt: "asc" }, take: 10 },
      },
    }),
    db.automationLog.findMany({
      where: { clientId },
      orderBy: [{ createdAt: "desc" }],
      take: 10,
      include: {
        automation: true,
        lead: { include: { contact: true } },
        conversation: true,
      },
    }),
    db.lead.groupBy({
      by: ["pipelineStage"],
      where: { clientId },
      _count: { _all: true },
    }),
    getPipelineReadyState(clientId),
  ]);

  const stages = DEFAULT_PIPELINE_STAGES.reduce<Record<PipelineStage, number>>((acc, stage) => {
    acc[stage] = pipelineSummary.find((entry) => entry.pipelineStage === stage)?._count._all ?? 0;
    return acc;
  }, {
    new: 0,
    quote_sent: 0,
    waiting: 0,
    won: 0,
    lost: 0,
  });

  return {
    client,
    leads,
    conversations,
    automationLogs,
    stages,
    readyState,
  };
}
