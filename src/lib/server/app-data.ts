import { PipelineStage } from "@prisma/client";
import { resolveScopedClientId } from "@/lib/server/demo-auth";
import { getClientOperationalSnapshot } from "@/lib/server/services/business";
import { listClients } from "@/lib/server/repositories/clients";

export async function loadWorkspaceSnapshot(clientSlug?: string | null) {
  try {
    const clients = await listClients();
    const scopedClientId = await resolveScopedClientId(clientSlug);
    const selectedClient = scopedClientId ? clients.find((client) => client.id === scopedClientId) ?? null : null;

    if (!selectedClient) {
      return {
        ok: true as const,
        clients,
        primaryClient: null,
        snapshot: null,
      };
    }

    const snapshot = await getClientOperationalSnapshot(selectedClient.id);

    return {
      ok: true as const,
      clients,
      primaryClient: selectedClient,
      snapshot,
    };
  } catch (error) {
    return {
      ok: false as const,
      clients: [],
      primaryClient: null,
      snapshot: null,
      error: error instanceof Error ? error.message : "Unknown data access failure",
    };
  }
}

export function formatCurrency(value: number | string | null | undefined) {
  if (value === null || value === undefined) return "—";
  const numeric = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numeric)) return "—";
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(numeric);
}

export function summarizePipelineValue(
  leads: Array<{ pipelineStage: PipelineStage; estimatedValue: unknown; wonAmount: unknown }>,
) {
  return leads.reduce(
    (acc, lead) => {
      const estimated = Number(lead.estimatedValue ?? 0);
      const won = Number(lead.wonAmount ?? 0);

      if (
        lead.pipelineStage === PipelineStage.new ||
        lead.pipelineStage === PipelineStage.quote_sent ||
        lead.pipelineStage === PipelineStage.waiting
      ) {
        acc.openValue += Number.isFinite(estimated) ? estimated : 0;
      }

      if (lead.pipelineStage === PipelineStage.won) {
        acc.wonValue += Number.isFinite(won) ? won : Number.isFinite(estimated) ? estimated : 0;
      }

      return acc;
    },
    { openValue: 0, wonValue: 0 },
  );
}
