import { PrismaClient } from "@prisma/client";
import { normalizeName } from "../lib/normalize";
const db = new PrismaClient();
// SEMUA data di bawah adalah CONTOH (isSample = true), bukan peserta asli.
const samples = [
  { code: "DEMO-001", name: "Contoh Lolos", status: "ACCEPTED" as const },
  { code: "DEMO-002", name: "Contoh Belum Lolos", status: "REJECTED" as const },
  { code: "DEMO-003", name: "Contoh Kembar", status: "ACCEPTED" as const },
  { code: "DEMO-004", name: "Contoh Kembar", status: "REJECTED" as const }
];
async function main() {
  for (const s of samples) {
    await db.participant.upsert({
      where: { code: s.code },
      update: { ...s, nameNorm: normalizeName(s.name), isSample: true },
      create: { ...s, nameNorm: normalizeName(s.name), isSample: true }
    });
  }
  console.log(`Seeded ${samples.length} data CONTOH (isSample=true).`);
}
main().finally(() => db.$disconnect());
