import { PrismaClient } from "@prisma/client";
const g = globalThis as unknown as { prisma?: PrismaClient };

export const db = new PrismaClient();
if (process.env.NODE_ENV !== "production") {
  if (g.prisma) {
    try { g.prisma.$disconnect(); } catch {}
  }
  g.prisma = db;
}
