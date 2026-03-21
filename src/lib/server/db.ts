import { PrismaClient } from "@prisma/client";
import { env } from "@/lib/server/env";

declare global {
  var __leadbtpPrisma: PrismaClient | undefined;
}

void env;

const prismaClient = new PrismaClient({
  log: ["warn", "error"],
});

export const db = globalThis.__leadbtpPrisma ?? prismaClient;

if (process.env.NODE_ENV !== "production") {
  globalThis.__leadbtpPrisma = db;
}
