import { PipelineStage } from "@prisma/client";
import { db } from "@/lib/server/db";
import type { LeadCreateInput } from "@/lib/server/domain/leads";

export async function listLeadsByClient(clientId: string) {
  return db.lead.findMany({
    where: { clientId },
    orderBy: { createdAt: "desc" },
    include: {
      contact: true,
      site: true,
      conversations: true,
    },
  });
}

export async function getPipelineSummary(clientId: string) {
  const grouped = await db.lead.groupBy({
    by: ["pipelineStage"],
    where: { clientId },
    _count: { _all: true },
  });

  const stages: PipelineStage[] = [
    PipelineStage.new,
    PipelineStage.quote_sent,
    PipelineStage.waiting,
    PipelineStage.won,
    PipelineStage.lost,
  ];

  return stages.reduce<Record<PipelineStage, number>>(
    (acc, stage) => {
      acc[stage] = grouped.find((entry) => entry.pipelineStage === stage)?._count._all ?? 0;
      return acc;
    },
    {
      new: 0,
      quote_sent: 0,
      waiting: 0,
      won: 0,
      lost: 0,
    },
  );
}

export async function createLeadPlaceholder(input: LeadCreateInput) {
  const contact = await db.contact.create({
    data: {
      clientId: input.clientId,
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      sourceFirst: input.source,
    },
  });

  const lead = await db.lead.create({
    data: {
      clientId: input.clientId,
      siteId: input.siteId,
      contactId: contact.id,
      source: input.source,
      pipelineStage: PipelineStage.new,
      serviceRequested: input.serviceRequested,
      message: input.message,
      postcode: input.postcode,
    },
  });

  return { contact, lead };
}
