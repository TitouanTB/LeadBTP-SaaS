import type {
  ConversationChannel,
  ConversationStatus,
  MessageDirection,
  MessageStatus,
} from "@prisma/client";
import type { EntityId } from "./shared";

export type ConversationRecord = {
  id: EntityId;
  clientId: EntityId;
  contactId: EntityId;
  leadId: EntityId | null;
  channel: ConversationChannel;
  status: ConversationStatus;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type MessageRecord = {
  id: EntityId;
  conversationId: EntityId;
  clientId: EntityId;
  contactId: EntityId;
  channel: ConversationChannel;
  direction: MessageDirection;
  body: string;
  status: MessageStatus;
  sentByUserId: EntityId | null;
  automationLogId: EntityId | null;
  createdAt: Date;
};
