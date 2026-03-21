import { db } from "@/lib/server/db";

export async function listClients() {
  return db.client.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      memberships: true,
      intakes: {
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
      sites: true,
      automations: true,
    },
  });
}

export async function getClientBySlug(slug: string) {
  return db.client.findUnique({
    where: { slug },
    include: {
      intakes: {
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
      sites: true,
      automations: true,
    },
  });
}
