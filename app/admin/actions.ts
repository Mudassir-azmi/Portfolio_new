"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag, refresh } from "next/cache";
import { checkPassword, clientIp, startSession, endSession, requireAdmin } from "@/lib/auth";
import { beginAttempt, clearAttempts, pruneAttempts } from "@/lib/admin-state";
import { adminHref } from "@/lib/admin-path";
import { CONTENT_TAG, saveContent, type Json } from "@/lib/content";
import { isSectionKey } from "@/lib/sections";
import { sql } from "@/lib/db";
import { presignUpload, publicUrl, deleteObject } from "@/lib/storage";

export type FormState = { error?: string; ok?: string } | null;
export type UploadMeta = { name: string; type: string; size: number };

const MAX_UPLOAD = 10 * 1024 * 1024; // 10 MB
// No SVG: an SVG file can carry scripts.
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "application/pdf",
];

// Failed sign-ins are limited per IP and in total (see lib/admin-state.ts).
// If the database can't be reached, sign-in is refused (fails closed).
export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const unavailable = { error: "Sign-in is unavailable right now. Try again later." };
  const ip = await clientIp();
  let attempt;
  try {
    attempt = await beginAttempt(ip);
  } catch {
    return unavailable;
  }
  if ("lockedMinutes" in attempt) {
    const m = attempt.lockedMinutes;
    return { error: `Too many attempts. Try again in ${m} min.` };
  }
  if (!checkPassword(String(formData.get("password") ?? ""))) {
    await new Promise((r) => setTimeout(r, 1000)); // slow down password guessing
    await pruneAttempts().catch(() => {});
    return { error: "Wrong password" };
  }
  try {
    await clearAttempts(ip);
    await startSession();
  } catch {
    return unavailable;
  }
  redirect(adminHref());
}

export async function logout(): Promise<void> {
  await endSession();
  redirect(adminHref("/login"));
}

// ---- content -------------------------------------------------------------

export async function saveSectionData(key: string, data: unknown): Promise<FormState> {
  await requireAdmin();
  if (!isSectionKey(key)) return { error: "Unknown section" };
  if (!data || typeof data !== "object" || Array.isArray(data)) return { error: "Invalid data" };
  if (JSON.stringify(data).length > 500_000) return { error: "Section is too large" };
  await saveContent(key, data as Json);
  updateTag(CONTENT_TAG);
  return { ok: "Saved" };
}

// ---- media (Neon Object Storage) ----------------------------------------

// Step 1: the browser asks for a signed URL, then PUTs the file to it.
export async function createUpload(
  { name, type, size }: UploadMeta,
): Promise<{ error: string } | { key: string; url: string }> {
  await requireAdmin();
  if (!ALLOWED_TYPES.includes(type)) return { error: "Only images and PDFs are allowed" };
  if (!Number.isSafeInteger(size) || size <= 0) return { error: "Empty or invalid file" };
  if (size > MAX_UPLOAD) return { error: "Max size is 10 MB" };
  const safe = String(name).toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-80);
  const key = `uploads/${randomUUID()}-${safe}`;
  return { key, url: await presignUpload(key, type, size) };
}

// Step 2: after the PUT succeeds, record the file.
export async function finishUpload(
  { key, name, type, size }: UploadMeta & { key: string },
): Promise<{ error: string } | { url: string }> {
  await requireAdmin();
  if (!key.startsWith("uploads/")) return { error: "Bad key" };
  const url = publicUrl(key);
  await sql`
    insert into files (key, url, name, mime, size)
    values (${key}, ${url}, ${name}, ${type}, ${size})
    on conflict (key) do nothing`;
  refresh();
  return { url };
}

export async function removeFile(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id"));
  const [file] = await sql<{ key: string }>`delete from files where id = ${id} returning key`;
  if (file) await deleteObject(file.key);
  refresh();
}

// ---- messages ------------------------------------------------------------

export async function setMessageRead(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id"));
  const read = formData.get("read") === "true";
  await sql`update messages set read = ${read} where id = ${id}`;
  refresh();
}

export async function deleteMessage(formData: FormData): Promise<void> {
  await requireAdmin();
  await sql`delete from messages where id = ${String(formData.get("id"))}`;
  refresh();
}
