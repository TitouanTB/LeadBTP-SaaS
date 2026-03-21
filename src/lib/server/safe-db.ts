import { Prisma } from "@prisma/client";
import { db } from "@/lib/server/db";

const DB_UNAVAILABLE_PATTERNS = [
  "missing required env: database_url",
  "can't reach database server",
  "authentication failed",
  "database",
  "prisma client could not locate",
  "the table",
  "does not exist",
  "relation",
  "connect",
  "timeout",
];

export async function isDbAvailable() {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

export function isRuntimeInfrastructureError(error: unknown) {
  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientKnownRequestError ||
    error instanceof Prisma.PrismaClientUnknownRequestError ||
    error instanceof Prisma.PrismaClientRustPanicError ||
    error instanceof Prisma.PrismaClientValidationError
  ) {
    return true;
  }

  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return DB_UNAVAILABLE_PATTERNS.some((pattern) => message.includes(pattern));
}
