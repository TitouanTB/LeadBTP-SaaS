import { PrismaClient } from "@prisma/client";

declare global {
  var __leadbtpPrisma: PrismaClient | undefined;
}

const prismaClient = new PrismaClient({
  log: ["warn", "error"],
});

export const db = globalThis.__leadbtpPrisma ?? prismaClient;

if (process.env.NODE_ENV !== "production") {
  globalThis.__leadbtpPrisma = db;
}
