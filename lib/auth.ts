import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_DAYS, signSession, verifySession } from "./session";
import { adminHref } from "./admin-path";
import { bumpSessionEpoch, sessionEpoch } from "./admin-state";

const hash = (s: string) => createHash("sha256").update(s).digest();

export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error("ADMIN_PASSWORD is not set");
  return timingSafeEqual(hash(input), hash(expected));
}

// The visitor's IP as Vercel (or another proxy in front) reports it.
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown";
}

export async function startSession(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, await signSession(await sessionEpoch()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function isAdmin(): Promise<boolean> {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value, sessionEpoch);
}

// Logging out ends the session on the server too, on every device. Only a
// signed-in admin can do that, so strangers can't log you out.
export async function endSession(): Promise<void> {
  if (await isAdmin()) await bumpSessionEpoch().catch(() => {});
  (await cookies()).delete(SESSION_COOKIE);
}

// Call at the top of every admin Server Action: actions are public endpoints,
// so the proxy check alone is not enough.
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect(adminHref("/login"));
}
