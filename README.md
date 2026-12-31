# Portfolio

Next.js 16 (App Router, TypeScript, Tailwind v4) with an `/admin` area.
Data lives in **Neon Postgres**; pictures live in **Neon Object Storage**.

## Setup

1. In the Neon Console, open your project:
   - **Connect**: copy the pooled connection string → `DATABASE_URL`
   - **Object storage** tab → **New bucket**, access level **public_read** → its name goes in `NEON_BUCKET`
   - Get storage credentials with `neon env pull` (writes the `AWS_*` values), or create them in the console
2. Copy `.env.example` to `.env` and fill in every value.
   `SESSION_SECRET`: any random string of 32+ characters.
3. Create the tables:
   ```
   npm run db:setup
   ```
4. Start:
   ```
   npm run dev
   ```
   Site: http://localhost:3000. Admin: http://localhost:3000/admin (or your `ADMIN_PATH`, which hides `/admin`)

## Structure

| Path | What |
| --- | --- |
| `app/page.tsx` | Public site: boot, landing and the five scenes |
| `app/admin/` | Login, content editor, media library, Server Actions |
| `components/scenes/` | Landing, Identity, Gallery, System Core, Archive, Contact, ending |
| `components/effects/` | Reusable effects: glitch text, RGB split, particles, scanlines, grain, parallax, custom cursor, pixel displacement, screen tear, mode-switch wipe |
| `lib/effects-config.ts` | One place to tune every effect (burst timing, particles, cursor, tear, wipe, boot speed) |
| `components/reality/` | Glitch/Clean mode store, `useFx()` (Glitch mode and motion allowed), the switch |
| `components/portal/` | Scene-to-scene transitions and floating navigation |
| `components/boot/` | Terminal boot intro |
| `lib/sections.ts` | Content schema: admin forms and site types come from here |
| `app/contact-actions.ts` | Contact form → `messages` table |
| `proxy.ts` | Serves admin at `ADMIN_PATH` (404 on `/admin`), redirects to login when not signed in |
| `app/opengraph-image.tsx`, `app/icon.tsx` | Share-preview image and favicon, generated from your profile |
| `app/sitemap.ts`, `app/robots.ts`, `lib/site-url.ts` | Search engine files; the site address comes from `NEXT_PUBLIC_SITE_URL` or Vercel |
| `lib/db.ts` | Neon SQL client |
| `lib/content.ts` | All content reads and writes (public reads are cached) |
| `lib/storage.ts` | Neon Object Storage: signed uploads, public URLs, delete |
| `lib/auth.ts`, `lib/session.ts`, `lib/admin-state.ts` | Admin password check, signed 1-day session cookie, login limit, session revocation |
| `scripts/db-setup.mts` | Creates the `content`, `files`, `messages`, `admin_state` and `login_attempts` tables |

## Tables

- `content`: one JSON document per section (`profile`, `projects`, …), edited in `/admin`
- `files`: index of uploaded pictures (key, public URL, type, size). The bytes are in the bucket.
- `messages`: messages from the contact form, read in `/admin` → Messages
- `admin_state`: the session epoch; logging out bumps it, which ends every admin session
- `login_attempts`: failed admin sign-ins (pruned after a day)

## Admin security

- Sessions last 1 day. Logging out ends the session on every device, not just in this browser.
- Changing `ADMIN_PASSWORD`, or bumping `SESSION_VERSION`, logs out every session after a redeploy.
- Sign-in locks for 15 minutes after 5 wrong passwords from one IP, or 50 in total. If the database
  is unreachable, sign-in is refused.
- The admin area needs the `admin_state` and `login_attempts` tables: run `npm run db:setup` once
  (safe to rerun; it only adds what is missing).

## Certificates

In `/admin` → Achievements, each item has a **Certificate** field (PDF or image).
Uploading a PDF turns its first page into a preview image in your browser (PDF.js, admin only)
and fills **Preview image**. On the site, the certificate's Archive entry shows the preview; clicking it
opens a full-screen viewer with *Open PDF* and *Verify* (the verification link).

## Effects and accessibility

- **Glitch mode** (default) runs every effect. **Clean mode** turns them off and keeps a calm, readable site.
- Visitors with *reduce motion* switched on get no motion effects, even in Glitch mode.
- Weak devices and data-saver connections skip the film grain, particles and screen tear.
- The custom cursor only appears with a mouse or trackpad. Add `data-cursor="label"` to any element to show a label in it.
- Add `data-displace` to any element for the pixel shift on fast pointer moves.
- Keyboard: `Tab` first reaches *Skip to content*; keys `0`–`5` jump between sections.

## Deploy on Vercel

1. Push the repository to GitHub, then **Add New → Project** in Vercel and import it.
2. In **Settings → Environment Variables**, add everything from `.env`:
   `DATABASE_URL`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`,
   `NEON_BUCKET`, `ADMIN_PASSWORD`, `SESSION_SECRET`.
   Optional: `ADMIN_PATH`, `SESSION_VERSION`.
   Optional: `NEXT_PUBLIC_SITE_URL` once you have your own domain (e.g. `https://yourname.dev`).
3. Deploy. Run `npm run db:setup` whenever new tables are added (it only creates what is missing).
4. After a custom domain is added, set `NEXT_PUBLIC_SITE_URL` to it and redeploy, so share previews and the sitemap use it.
5. Check the share card with LinkedIn's Post Inspector after the first deploy.
