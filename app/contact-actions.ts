"use server";

import { sql } from "@/lib/db";

export type SendState = { ok?: true; error?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Public contact form. Spam guards: hidden honeypot field, minimum fill time,
// length limits, at most 3 messages per email address per hour, and at most
// 20 messages in total per hour (so rotating fake emails can't flood the inbox).
export async function sendMessage(_prev: SendState, formData: FormData): Promise<SendState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const body = String(formData.get("message") ?? "").trim();
  const trap = String(formData.get("website") ?? "");
  const started = Number(formData.get("t") ?? 0);

  // Bots: pretend success so they don't retry.
  if (trap || !started || Date.now() - started < 3000) return { ok: true };

  if (!name || name.length > 100) return { error: "Name is required (max 100 characters)." };
  if (!EMAIL.test(email) || email.length > 200) return { error: "Enter a valid email address." };
  if (body.length < 10) return { error: "Message is too short (min 10 characters)." };
  if (body.length > 5000) return { error: "Message is too long (max 5000 characters)." };

  const [{ mine, total }] = await sql<{ mine: number; total: number }>`
    select count(*) filter (where lower(email) = lower(${email}))::int as mine, count(*)::int as total
    from messages where created_at > now() - interval '1 hour'`;
  if (mine >= 3 || total >= 20) return { error: "Too many messages right now. Try again later, or email directly." };

  await sql`insert into messages (name, email, body) values (${name}, ${email}, ${body})`;
  return { ok: true };
}
