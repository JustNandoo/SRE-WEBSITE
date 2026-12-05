import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { importSchema, toData } from "@/lib/validators";

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  const p = importSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) {
    const i = p.error.issues[0];
    const row = typeof i.path[1] === "number" ? ` (baris data ke-${i.path[1] + 1})` : "";
    return NextResponse.json({ error: `${i.message}${row}` }, { status: 400 });
  }
  const codes = p.data.rows.map((r) => r.code);
  if (new Set(codes).size !== codes.length) return NextResponse.json({ error: "CSV berisi kode peserta ganda." }, { status: 400 });
  for (let i = 0; i < p.data.rows.length; i += 100) {
    await db.$transaction(
      p.data.rows.slice(i, i + 100).map((r) => {
        const d = { ...toData(r), isSample: false };
        return db.participant.upsert({ where: { code: d.code }, update: d, create: d });
      })
    );
  }
  return NextResponse.json({ imported: p.data.rows.length });
}
