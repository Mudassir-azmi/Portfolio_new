import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_INTERNAL, adminBase } from "./lib/admin-path";
import { SESSION_COOKIE, verifySession } from "./lib/session";
import { sessionEpoch } from "./lib/admin-state";

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

// Serves the admin area at its secret address (ADMIN_PATH), hides /admin behind
// a 404, and sends anyone not signed in to the login page.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const base = adminBase();
  const hidden = base !== ADMIN_INTERNAL;

  // the real folder name is not a way in when a secret address is set
  if (hidden && under(pathname, ADMIN_INTERNAL)) {
    return NextResponse.rewrite(new URL("/__not-found", request.url)); // no such route → 404 page
  }
  if (!under(pathname, base)) return NextResponse.next();

  const internal = ADMIN_INTERNAL + pathname.slice(base.length);
  if (internal !== `${ADMIN_INTERNAL}/login`) {
    const ok = await verifySession(request.cookies.get(SESSION_COOKIE)?.value, sessionEpoch);
    if (!ok) return NextResponse.redirect(new URL(`${base}/login`, request.url));
  }
  return hidden ? NextResponse.rewrite(new URL(internal + search, request.url)) : NextResponse.next();
}

export const config = {
  // the secret address is only known at runtime, so look at every page request
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.[A-Za-z0-9]+$).*)"],
};
