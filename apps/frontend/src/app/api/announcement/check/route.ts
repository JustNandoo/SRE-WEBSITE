import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  if (!input || typeof input.name !== "string" || input.name.trim().length < 2 || input.name.length > 150) {
    return json({ error: "Masukkan nama lengkap yang valid." }, 400);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return json({ error: "Pengumuman belum tersedia." }, 503);
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc("check_final_acceptance", { p_name: input.name });
  if (error) return json({ error: "Pengumuman belum dapat diakses. Silakan coba lagi." }, 503);
  if (data.result === "NOT_FOUND") return json({ status: "not_found" });
  return json({ status: "ok", ...data, name: data.name || input.name.trim(), link: null, formLink: null, isSample: false });
}
