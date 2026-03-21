import type { AutomationRunStatus, AutomationType } from "@prisma/client";
import type { EntityId } from "./shared";

export type AutomationRecord = {
  id: EntityId;
  clientId: EntityId;
  type: AutomationType;
  enabled: boolean;
  settingsJson: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AutomationLogRecord = {
  id: EntityId;
  automationId: EntityId;
  clientId: EntityId;
  leadId: EntityId | null;
  conversationId: EntityId | null;
  status: AutomationRunStatus;
  reason: string | null;
  scheduledFor: Date | null;
  executedAt: Date | null;
  dedupeKey: string | null;
  createdAt: Date;
};

export const AUTOMATION_TYPES: AutomationType[] = ["missed_call_sms", "quote_followup"];
