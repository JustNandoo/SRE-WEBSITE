import { NextResponse } from "next/server";
import { announcementClient, announcementReleaseState } from "@/lib/finalAnnouncementServer";
import { isWhatsAppInvite } from "@/lib/finalAnnouncement";

export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  if (!input || typeof input.name !== "string" || input.name.trim().length < 2 || input.name.length > 150) {
    return json({ error: "Masukkan nama lengkap yang valid." }, 400);
  }
  const state = await announcementReleaseState();
  if (state === "closed") return json({ status: "unreleased" }, 403);
  const client = announcementClient();
  if (!client || state === "unavailable") return json({ error: "Pengumuman belum tersedia." }, 503);
  const { data, error } = await client.rpc("check_final_acceptance", { p_name: input.name });
  if (error) return json({ error: "Pengumuman belum dapat diakses. Silakan coba lagi." }, 503);
  if (data?.result === "UNRELEASED") return json({ status: "unreleased" }, 403);
  if (!data || !["ACCEPTED", "REJECTED", "NOT_FOUND"].includes(data.result)) return json({ error: "Gagal memuat hasil." }, 503);
  if (data.result === "NOT_FOUND") return json({ status: "not_found" });
  if (data.result === "ACCEPTED" && !isWhatsAppInvite(data.link || "")) return json({ error: "Pengumuman belum siap." }, 503);
  return json({ status: "ok", ...data, name: data.name || input.name.trim(), link: data.result === "ACCEPTED" ? data.link : null, formLink: null });
}
