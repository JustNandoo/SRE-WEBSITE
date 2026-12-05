import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { participantSchema, toData } from "@/lib/validators";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  const p = participantSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 400 });
  try {
    // Menyimpan perubahan dari admin menjadikan data ini data asli (isSample=false).
    const item = await db.participant.update({ where: { id: params.id }, data: { ...toData(p.data), isSample: false } });
    return NextResponse.json({ item });
  } catch (e: any) {
    if (e?.code === "P2002") return NextResponse.json({ error: "NRP sudah terdaftar untuk peserta lain." }, { status: 409 });
    if (e?.code === "P2025") return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });
    console.error("Gagal memperbarui peserta:", e);
    return NextResponse.json({ error: e?.message || "Gagal memperbarui database." }, { status: 500 });
  }
}
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  await db.participant.deleteMany({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
