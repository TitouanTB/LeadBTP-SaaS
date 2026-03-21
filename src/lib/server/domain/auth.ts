import type { UserRole } from "@prisma/client";
import type { EntityId, Timestamped } from "./shared";

export type AuthUser = Timestamped & {
  id: EntityId;
  authUserId: string | null;
  email: string;
  fullName: string | null;
  role: UserRole;
};

export type SessionActor = {
  userId: EntityId;
  clientId?: EntityId;
  role: UserRole;
};

export const ADMIN_ROLES: UserRole[] = ["super_admin", "admin_ops"];
export const CLIENT_ROLES: UserRole[] = ["client_owner", "client_member"];
