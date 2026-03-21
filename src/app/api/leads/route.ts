import { NextResponse } from "next/server";
import { ingestLeadFromForm } from "@/lib/server/services/business";
import { isRuntimeInfrastructureError } from "@/lib/server/safe-db";

function asOptionalString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asOptionalNumber(value: unknown) {
  if (typeof value !== "number") return null;
  return Number.isFinite(value) ? value : null;
}

function isLeadPayloadError(error: unknown) {
  return error instanceof Error && (
    error.message === "Lead ingestion requires at least a phone or an email." ||
    error.message === "clientId is required"
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const clientId = asOptionalString(body.clientId);

    if (!clientId) {
      return NextResponse.json({ error: "clientId is required" }, { status: 400 });
    }

    const result = await ingestLeadFromForm({
      clientId,
      siteId: asOptionalString(body.siteId),
      fullName: asOptionalString(body.fullName),
      phone: asOptionalString(body.phone),
      email: asOptionalString(body.email),
      serviceRequested: asOptionalString(body.serviceRequested),
      message: asOptionalString(body.message),
      postcode: asOptionalString(body.postcode),
      estimatedValue: asOptionalNumber(body.estimatedValue),
    });

    return NextResponse.json(
      {
        ok: true,
        dedupedContact: result.dedupedContact,
        leadId: result.lead.id,
        conversationId: result.conversation.id,
        messageId: result.message.id,
      },
      { status: 201 },
    );
  } catch (error) {
    if (isLeadPayloadError(error)) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }

    const errorMessage = isRuntimeInfrastructureError(error)
      ? "Runtime data access failure"
      : "Lead ingestion failed";

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 },
    );
  }
}
