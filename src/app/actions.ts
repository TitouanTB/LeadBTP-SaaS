"use server";

import { MessageDirection, PipelineStage, UserRole } from "@prisma/client";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/lib/server/demo-auth";
import { db } from "@/lib/server/db";
import {
  appendConversationMessage,
  createClient,
  ingestLeadFromForm,
  moveLeadToStage,
  scheduleQuoteFollowupIfEligible,
  triggerMissedCallSmsDemo,
  upsertClientIntake,
} from "@/lib/server/services/business";

function readString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readOptionalNumber(formData: FormData, key: string) {
  const value = readString(formData, key);
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function readStringList(formData: FormData, key: string) {
  return readString(formData, key)
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function createClientAction(formData: FormData) {
  const name = readString(formData, "name");
  const slug = readString(formData, "slug");

  if (!name || !slug) {
    throw new Error("Client name and slug are required.");
  }

  await createClient({
    name,
    slug,
    trade: readString(formData, "trade") || null,
    serviceArea: readString(formData, "serviceArea") || null,
    phone: readString(formData, "phone") || null,
    email: readString(formData, "email") || null,
    averageLeadValue: readOptionalNumber(formData, "averageLeadValue"),
    averageJobValue: readOptionalNumber(formData, "averageJobValue"),
  });

  revalidatePath("/admin");
  revalidatePath("/admin/clients");
}

export async function saveIntakeAction(formData: FormData) {
  const clientId = readString(formData, "clientId");

  if (!clientId) {
    throw new Error("clientId is required.");
  }

  await upsertClientIntake({
    clientId,
    businessSummary: readString(formData, "businessSummary") || null,
    services: readStringList(formData, "services"),
    areas: readStringList(formData, "areas"),
    proofs: readStringList(formData, "proofs"),
    offers: readStringList(formData, "offers"),
  });

  revalidatePath("/admin/clients");
  revalidatePath("/admin");
}

export async function ingestLeadAction(formData: FormData) {
  const clientId = readString(formData, "clientId");
  if (!clientId) {
    throw new Error("clientId is required.");
  }

  await ingestLeadFromForm({
    clientId,
    siteId: readString(formData, "siteId") || null,
    fullName: readString(formData, "fullName") || null,
    phone: readString(formData, "phone") || null,
    email: readString(formData, "email") || null,
    serviceRequested: readString(formData, "serviceRequested") || null,
    message: readString(formData, "message") || null,
    postcode: readString(formData, "postcode") || null,
    estimatedValue: readOptionalNumber(formData, "estimatedValue"),
  });

  revalidatePath("/app");
  revalidatePath("/app/leads");
  revalidatePath("/app/pipeline");
  revalidatePath("/admin");
}

export async function moveLeadStageAction(formData: FormData) {
  const clientId = readString(formData, "clientId");
  const leadId = readString(formData, "leadId");
  const stage = readString(formData, "stage") as PipelineStage;

  if (!clientId || !leadId || !Object.values(PipelineStage).includes(stage)) {
    throw new Error("Invalid pipeline update payload.");
  }

  const lead = await moveLeadToStage({
    clientId,
    leadId,
    stage,
    quotedAmount: readOptionalNumber(formData, "quotedAmount"),
    wonAmount: readOptionalNumber(formData, "wonAmount"),
  });

  if (stage === PipelineStage.quote_sent) {
    const conversation = await db.conversation.findFirst({
      where: { clientId, leadId },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });

    if (conversation) {
      await scheduleQuoteFollowupIfEligible({
        clientId,
        leadId: lead.id,
        conversationId: conversation.id,
      });
    }
  }

  revalidatePath("/app");
  revalidatePath("/app/leads");
  revalidatePath("/app/pipeline");
}

export async function sendConversationMessageAction(formData: FormData) {
  const conversationId = readString(formData, "conversationId");
  const body = readString(formData, "body");

  if (!conversationId || !body) {
    throw new Error("conversationId and body are required.");
  }

  await appendConversationMessage({
    conversationId,
    body,
    direction: MessageDirection.outbound,
  });

  revalidatePath("/app");
  revalidatePath("/app/leads");
  revalidatePath("/app/inbox");
}

export async function triggerMissedCallSmsDemoAction(formData: FormData) {
  const clientId = readString(formData, "clientId");
  const phone = readString(formData, "phone");

  if (!clientId || !phone) {
    throw new Error("clientId and phone are required.");
  }

  await triggerMissedCallSmsDemo({
    clientId,
    phone,
    fullName: readString(formData, "fullName") || null,
    serviceRequested: readString(formData, "serviceRequested") || null,
    note: readString(formData, "note") || null,
  });

  revalidatePath("/app");
  revalidatePath("/app/leads");
  revalidatePath("/app/inbox");
  revalidatePath("/app/pipeline");
}

export async function signInAsPersonaAction(formData: FormData) {
  const role = readString(formData, "role") as UserRole;
  const clientId = readString(formData, "clientId") || null;
  const label = readString(formData, "label") || "Session démo";
  const nextPath = readString(formData, "next") || "/";

  if (!Object.values(UserRole).includes(role)) {
    throw new Error("Invalid demo role.");
  }

  const store = await cookies();
  store.set(
    SESSION_COOKIE,
    JSON.stringify({ role, clientId, label }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    },
  );

  redirect(nextPath);
}

export async function signOutAction() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
