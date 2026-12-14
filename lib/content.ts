import "server-only";
import { cacheTag } from "next/cache";
import { sql } from "./db";
import { withDefaults, type SectionData, type SectionKey } from "./sections";

export const CONTENT_TAG = "content";

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export type ContentRow = { key: string; data: Json; updated_at: string };

export type FileRow = {
  id: string;
  key: string;
  url: string;
  name: string;
  mime: string;
  size: number;
  created_at: string;
};

// All reads of site content go through here. Cached until an admin save
// calls updateTag(CONTENT_TAG).
export async function getContent<T = Record<string, Json>>(key: string): Promise<T | null> {
  "use cache";
  cacheTag(CONTENT_TAG);
  if (!process.env.DATABASE_URL) return null;
  const rows = await sql<{ data: T }>`select data from content where key = ${key}`;
  return rows[0]?.data ?? null;
}

// When any content last changed (for the sitemap's lastModified).
export async function getLastUpdated(): Promise<string | undefined> {
  "use cache";
  cacheTag(CONTENT_TAG);
  if (!process.env.DATABASE_URL) return undefined;
  const rows = await sql<{ updated: string | null }>`select max(updated_at) as updated from content`;
  return rows[0]?.updated ? new Date(rows[0].updated).toISOString() : undefined;
}

// Admin-only, uncached.
export async function listContent(): Promise<ContentRow[]> {
  return sql<ContentRow>`select key, data, updated_at from content order by key`;
}

export async function saveContent(key: string, data: Json): Promise<void> {
  await sql`
    insert into content (key, data, updated_at)
    values (${key}, ${JSON.stringify(data)}::jsonb, now())
    on conflict (key) do update set data = excluded.data, updated_at = now()`;
}

export async function deleteContent(key: string): Promise<void> {
  await sql`delete from content where key = ${key}`;
}

export async function listFiles(): Promise<FileRow[]> {
  return sql<FileRow>`select id, key, url, name, mime, size, created_at from files order by created_at desc`;
}

// Typed read of one section, with defaults for missing fields.
export async function getSection<K extends SectionKey>(key: K): Promise<SectionData[K]> {
  return withDefaults(key, await getContent(key));
}
