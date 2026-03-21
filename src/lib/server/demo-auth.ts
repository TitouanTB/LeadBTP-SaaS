import { UserRole } from "@prisma/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { listClients } from "@/lib/server/repositories/clients";

const SESSION_COOKIE = "leadbtp_demo_session";

type DemoSessionCookie = {
  role: UserRole;
  clientId: string | null;
  label: string;
};

export type DemoSession = DemoSessionCookie & {
  isAuthenticated: boolean;
};

export async function readDemoSession(): Promise<DemoSession> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;

  if (!raw) {
    return { isAuthenticated: false, role: UserRole.client_member, clientId: null, label: "Invité" };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<DemoSessionCookie>;
    if (!parsed.role || !Object.values(UserRole).includes(parsed.role)) {
      throw new Error("Invalid role");
    }

    return {
      isAuthenticated: true,
      role: parsed.role,
      clientId: parsed.clientId ?? null,
      label: parsed.label?.trim() || "Session démo",
    };
  } catch {
    return { isAuthenticated: false, role: UserRole.client_member, clientId: null, label: "Invité" };
  }
}

export async function resolveScopedClientId(clientSlug?: string | null) {
  const session = await readDemoSession();

  try {
    const clients = await listClients();

    if (clientSlug) {
      const bySlug = clients.find((client) => client.slug === clientSlug);
      if (bySlug) return bySlug.id;
    }

    if (session.clientId && clients.some((client) => client.id === session.clientId)) {
      return session.clientId;
    }

    if (clients.length === 1) {
      return clients[0].id;
    }
  } catch {
    return session.clientId ?? null;
  }

  return null;
}

export async function requireDemoSession(allowedRoles: UserRole[], nextPath: string) {
  const session = await readDemoSession();

  if (!session.isAuthenticated) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!allowedRoles.includes(session.role)) {
    redirect(session.role === UserRole.super_admin || session.role === UserRole.admin_ops ? "/admin" : "/app");
  }

  return session;
}

export async function getDemoPersonas() {
  try {
    const clients = await listClients();

    return [
      {
        key: "admin_ops",
        label: "Admin ops démo",
        description: "Accès studio admin, clients, preview et contrôle global.",
        role: UserRole.admin_ops,
        clientId: null,
      },
      ...clients.map((client) => ({
        key: `client_owner_${client.id}`,
        label: `${client.name} · artisan`,
        description: `Accès artisan scoped explicitement à ${client.name}.`,
        role: UserRole.client_owner,
        clientId: client.id,
      })),
    ] as const;
  } catch {
    return [
      {
        key: "admin_ops",
        label: "Admin ops démo",
        description: "Accès studio admin en mode dégradé si la base preview est indisponible.",
        role: UserRole.admin_ops,
        clientId: null,
      },
    ] as const;
  }
}

export { SESSION_COOKIE };
