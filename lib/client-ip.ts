import "server-only";
import { headers } from "next/headers";

// The visitor's IP as Vercel (or another proxy in front) reports it.
// Used only for rate limits; never shown on the site.
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown";
}
