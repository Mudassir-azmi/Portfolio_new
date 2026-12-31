// Admin security state in Neon: the session epoch (bumped on logout to end
// every session) and failed sign-in attempts (for the login limit).
// Used by proxy.ts too, so it opens its own client instead of importing
// lib/db.ts (which is marked server-only for the React server graph).
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | undefined;

function db(): NeonQueryFunction<false, false> {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Add it to .env");
  client ??= neon(process.env.DATABASE_URL);
  return client;
}

// ---- session epoch --------------------------------------------------------

export async function sessionEpoch(): Promise<number> {
  const rows = (await db()`select session_epoch from admin_state where id = 1`) as { session_epoch: number }[];
  return rows[0]?.session_epoch ?? 0;
}

export async function bumpSessionEpoch(): Promise<void> {
  await db()`
    insert into admin_state (id, session_epoch) values (1, 1)
    on conflict (id) do update set session_epoch = admin_state.session_epoch + 1`;
}

// ---- failed sign-ins ------------------------------------------------------

export const LOGIN_WINDOW_MIN = 15;
export const LOGIN_MAX_PER_IP = 5;
export const LOGIN_MAX_TOTAL = 50; // across all IPs, so rotating IPs doesn't help

export type AttemptCheck = { id: string } | { lockedMinutes: number };

// Records this attempt first, then counts, so a burst of parallel requests
// all see each other. A refused attempt is removed again, so hammering a
// locked login does not keep it locked forever.
export async function beginAttempt(ip: string): Promise<AttemptCheck> {
  const sql = db();
  const [row] = (await sql`insert into login_attempts (ip) values (${ip}) returning id`) as { id: string }[];
  const [c] = (await sql`
    select
      count(*) filter (where ip = ${ip})::int as ip_count,
      count(*)::int as total,
      extract(epoch from (min(at) filter (where ip = ${ip} and id <> ${row.id}) + make_interval(mins => ${LOGIN_WINDOW_MIN}) - now()))::float as ip_wait,
      extract(epoch from (min(at) filter (where id <> ${row.id}) + make_interval(mins => ${LOGIN_WINDOW_MIN}) - now()))::float as total_wait
    from login_attempts
    where at > now() - make_interval(mins => ${LOGIN_WINDOW_MIN})`) as {
    ip_count: number;
    total: number;
    ip_wait: number | null;
    total_wait: number | null;
  }[];
  // counts include this attempt, so "more than the limit" means the limit is used up
  const wait = c.ip_count > LOGIN_MAX_PER_IP ? c.ip_wait : c.total > LOGIN_MAX_TOTAL ? c.total_wait : undefined;
  if (wait === undefined) return { id: row.id };
  await sql`delete from login_attempts where id = ${row.id}`;
  return { lockedMinutes: Math.max(1, Math.ceil((wait ?? 60) / 60)) };
}

// Right password: forget this IP's failures (and this attempt).
export async function clearAttempts(ip: string): Promise<void> {
  await db()`delete from login_attempts where ip = ${ip} or at < now() - interval '1 day'`;
}

// Wrong password: the attempt row stays and counts. Old rows are pruned here.
export async function pruneAttempts(): Promise<void> {
  await db()`delete from login_attempts where at < now() - interval '1 day'`;
}
