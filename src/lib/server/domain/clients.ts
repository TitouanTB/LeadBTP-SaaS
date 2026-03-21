import type { ClientStatus, OnboardingStatus } from "@prisma/client";
import type { EntityId, Timestamped } from "./shared";

export type ClientRecord = Timestamped & {
  id: EntityId;
  name: string;
  slug: string;
  trade: string | null;
  serviceArea: string | null;
  phone: string | null;
  email: string | null;
  averageLeadValue: number | null;
  averageJobValue: number | null;
  status: ClientStatus;
  onboardingStatus: OnboardingStatus;
};

export type ClientIntakeSummary = {
  clientId: EntityId;
  status: string;
  completionScore: number;
  businessSummary: string | null;
};
