import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { DEMO_MODE } from "@/lib/config";
import { normalizeName } from "@/lib/normalize";
import { checkSchema } from "@/lib/validators";
import { ipOf, limited } from "@/lib/rate";

export const dynamic = "force-dynamic";
const json = (b: unknown, status = 200) => NextResponse.json(b, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (limited(`check:${ipOf(req)}`, 15, 60_000)) return json({ error: "rate_limited" }, 429);
  const parsed = checkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { name, code } = parsed.data;

  // Hanya mengembalikan SATU hasil untuk satu kecocokan nama persis; tidak pernah daftar.
  const matches = await db.participant.findMany({
    where: {
      nameNorm: normalizeName(name),
      ...(code ? { code: code.toUpperCase() } : {}),
      ...(DEMO_MODE ? {} : { isSample: false })
    },
    take: 3
  });
  if (matches.length === 0) return json({ status: "not_found" });
  if (matches.length > 1) return json({ status: "need_code" });

  const p = matches[0];
  const ok = p.status === "ACCEPTED";
  return json({
    status: "ok",
    name: p.name,
    result: p.status,
    division: p.division || null,
    link: ok ? process.env.WA_GROUP_LINK || null : null,
    formLink: ok ? process.env.GFORM_LINK || null : null,
    isSample: p.isSample
  });
}
