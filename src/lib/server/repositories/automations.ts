import { AutomationRunStatus } from "@prisma/client";
import { db } from "@/lib/server/db";

export async function listAutomationsByClient(clientId: string) {
  return db.automation.findMany({
    where: { clientId },
    orderBy: { createdAt: "asc" },
    include: {
      logs: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
}

export async function createAutomationLogPlaceholder(params: {
  automationId: string;
  clientId: string;
  leadId?: string;
  conversationId?: string;
  reason?: string;
  dedupeKey?: string;
}) {
  return db.automationLog.create({
    data: {
      automationId: params.automationId,
      clientId: params.clientId,
      leadId: params.leadId,
      conversationId: params.conversationId,
      status: AutomationRunStatus.scheduled,
      reason: params.reason,
      dedupeKey: params.dedupeKey,
      scheduledFor: new Date(),
      payloadJson: {
        placeholder: true,
      },
    },
  });
}
