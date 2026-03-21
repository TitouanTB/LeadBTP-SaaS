import { ConversationChannel, ConversationStatus, MessageDirection, MessageStatus } from "@prisma/client";
import { db } from "@/lib/server/db";

export async function listConversationsByClient(clientId: string) {
  return db.conversation.findMany({
    where: { clientId },
    orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
    include: {
      contact: true,
      lead: true,
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function createFormConversationPlaceholder(params: {
  clientId: string;
  contactId: string;
  leadId: string;
  body: string;
}) {
  return db.conversation.create({
    data: {
      clientId: params.clientId,
      contactId: params.contactId,
      leadId: params.leadId,
      channel: ConversationChannel.form,
      status: ConversationStatus.open,
      lastMessageAt: new Date(),
      messages: {
        create: {
          clientId: params.clientId,
          contactId: params.contactId,
          channel: ConversationChannel.form,
          direction: MessageDirection.system,
          body: params.body,
          status: MessageStatus.received,
        },
      },
    },
    include: {
      messages: true,
    },
  });
}
