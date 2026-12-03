import { NextResponse } from "next/server";
import { z } from "zod";
import { COOKIE, checkCredentials, cookieOptions, createSessionValue } from "@/lib/auth";
import { ipOf, limited } from "@/lib/rate";

export async function POST(req: Request) {
  if (limited(`login:${ipOf(req)}`, 8, 10 * 60_000)) return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
  const body = z.object({ username: z.string().max(100), password: z.string().max(200) }).safeParse(await req.json().catch(() => null));
  if (!body.success || !checkCredentials(body.data.username, body.data.password))
    return NextResponse.json({ error: "Username atau password salah." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, createSessionValue(), cookieOptions);
  return res;
}
