import { createClient } from "@supabase/supabase-js";
import type { AnnouncementReleaseState } from "./finalAnnouncement";

export function announcementClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

export async function announcementReleaseState(): Promise<AnnouncementReleaseState> {
  try {
    const client = announcementClient();
    if (!client) return "unavailable";
    const { data, error } = await client.rpc("get_final_announcement_status");
    if (error || typeof data?.released !== "boolean") return "unavailable";
    return data.released ? "released" : "closed";
  } catch { return "unavailable"; }
}
