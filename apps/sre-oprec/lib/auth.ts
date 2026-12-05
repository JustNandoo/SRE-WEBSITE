import crypto from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "sre_admin";
const MAX_AGE = 60 * 60 * 8;

function sign(v: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) throw new Error("SESSION_SECRET belum diset");
  return crypto.createHmac("sha256", secret).update(v).digest("hex");
}
const sha = (s: string) => crypto.createHash("sha256").update(s).digest();

export function checkCredentials(u: string, p: string) {
  const eu = process.env.ADMIN_USERNAME, ep = process.env.ADMIN_PASSWORD;
  if (!eu || !ep) return false;
  const a = crypto.timingSafeEqual(sha(u), sha(eu));
  const b = crypto.timingSafeEqual(sha(p), sha(ep));
  return a && b;
}
export function createSessionValue() {
  const v = String(Date.now() + MAX_AGE * 1000);
  return `${v}.${sign(v)}`;
}
export const cookieOptions = {
  httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE
};
export function isAdmin(): boolean {
  try {
    const c = cookies().get(COOKIE)?.value;
    if (!c) return false;
    const [v, s] = c.split(".");
    if (!v || !s) return false;
    const a = Buffer.from(sign(v)), b = Buffer.from(s);
    return a.length === b.length && crypto.timingSafeEqual(a, b) && Number(v) > Date.now();
  } catch { return false; }
}
