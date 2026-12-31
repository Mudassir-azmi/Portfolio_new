// The public address of the admin area. The pages live in app/admin, but when
// ADMIN_PATH is set (e.g. "/control-7f3k9x") they are served only there and
// /admin itself answers 404. Shared by proxy.ts and server code.

export const ADMIN_INTERNAL = "/admin";

export function adminBase(): string {
  const raw = (process.env.ADMIN_PATH ?? "").trim().replace(/\/+$/, "");
  if (!raw) return ADMIN_INTERNAL;
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  if (!/^\/[A-Za-z0-9_-]{6,}$/.test(path)) {
    throw new Error('ADMIN_PATH must be one segment of 6+ letters, digits, "-" or "_", e.g. /control-7f3k9x');
  }
  return path;
}

// "/admin/login" → "/control-7f3k9x/login"
export function adminHref(sub = ""): string {
  return `${adminBase()}${sub}`;
}
