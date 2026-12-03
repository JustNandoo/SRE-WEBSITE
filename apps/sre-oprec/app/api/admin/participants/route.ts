import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { participantSchema, toData } from "@/lib/validators";

export const dynamic = "force-dynamic";
const deny = () => NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

export async function GET() {
  if (!isAdmin()) return deny();
  const items = await db.participant.findMany({ orderBy: [{ isSample: "desc" }, { name: "asc" }], take: 5000 });
  return NextResponse.json({ items });
}
export async function POST(req: Request) {
  if (!isAdmin()) return deny();
  const p = participantSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 400 });
  try {
    const item = await db.participant.create({ data: toData(p.data) });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e: any) {
    if (e?.code === "P2002") return NextResponse.json({ error: "NRP sudah terdaftar untuk peserta lain." }, { status: 409 });
    console.error("Gagal membuat peserta:", e);
    return NextResponse.json({ error: e?.message || "Gagal menyimpan ke database." }, { status: 500 });
  }
}
// Hapus semua data contoh: DELETE /api/admin/participants?samples=1
export async function DELETE(req: Request) {
  if (!isAdmin()) return deny();
  if (new URL(req.url).searchParams.get("samples") !== "1") return NextResponse.json({ error: "Parameter tidak valid" }, { status: 400 });
  const r = await db.participant.deleteMany({ where: { isSample: true } });
  return NextResponse.json({ deleted: r.count });
}
