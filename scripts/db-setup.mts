// Creates the tables. Run with: npm run db:setup
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env first.");
  process.exit(1);
}
const sql = neon(url);

// Site content: one JSON document per section (profile, projects, ...).
await sql`
  create table if not exists content (
    key        text primary key,
    data       jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now()
  )`;

// Uploaded pictures: bytes live in Neon Object Storage, this is the index.
await sql`
  create table if not exists files (
    id         uuid primary key default gen_random_uuid(),
    key        text not null unique,
    url        text not null,
    name       text not null,
    mime       text not null,
    size       integer not null,
    created_at timestamptz not null default now()
  )`;

// Messages sent from the contact terminal.
await sql`
  create table if not exists messages (
    id         uuid primary key default gen_random_uuid(),
    name       text not null,
    email      text not null,
    body       text not null,
    read       boolean not null default false,
    created_at timestamptz not null default now()
  )`;
await sql`create index if not exists messages_created_at on messages (created_at desc)`;
// Sender IP, only for the contact form's per-IP limit (never shown on the site).
await sql`alter table messages add column if not exists ip text`;
await sql`create index if not exists messages_ip_created_at on messages (ip, created_at)`;

// Admin security: the session epoch (bumped on logout to end every session).
await sql`
  create table if not exists admin_state (
    id            integer primary key check (id = 1),
    session_epoch integer not null default 0
  )`;
await sql`insert into admin_state (id) values (1) on conflict (id) do nothing`;

// Failed admin sign-ins, for the login limit. Rows older than a day are pruned.
await sql`
  create table if not exists login_attempts (
    id uuid primary key default gen_random_uuid(),
    ip text not null,
    at timestamptz not null default now()
  )`;
await sql`create index if not exists login_attempts_at on login_attempts (at)`;
await sql`create index if not exists login_attempts_ip_at on login_attempts (ip, at)`;

console.log("Tables ready: content, files, messages, admin_state, login_attempts");
