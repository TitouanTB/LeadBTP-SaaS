import type { LeadSource, LeadStatus, PipelineStage } from "@prisma/client";
import type { EntityId, Timestamped } from "./shared";

export type LeadRecord = Timestamped & {
  id: EntityId;
  clientId: EntityId;
  siteId: EntityId | null;
  contactId: EntityId;
  source: LeadSource;
  status: LeadStatus;
  pipelineStage: PipelineStage;
  serviceRequested: string | null;
  message: string | null;
  postcode: string | null;
  estimatedValue: number | null;
  quotedAmount: number | null;
  wonAmount: number | null;
  quoteSentAt: Date | null;
  wonAt: Date | null;
  lostAt: Date | null;
};

export type LeadCreateInput = {
  clientId: EntityId;
  siteId?: EntityId | null;
  fullName?: string | null;
  phone?: string | null;
  email?: string | null;
  serviceRequested?: string | null;
  message?: string | null;
  postcode?: string | null;
  source: LeadSource;
};
