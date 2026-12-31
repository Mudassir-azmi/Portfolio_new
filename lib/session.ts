// Shared by proxy.ts and server code: sign/verify the admin session token.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "admin_session";
export const SESSION_DAYS = 1;

function key(): Uint8Array<ArrayBuffer> {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set (32+ characters)");
  }
  return new TextEncoder().encode(secret);
}

// A session is only valid for the "version" it was signed for. The version
// changes when SESSION_VERSION is bumped, when ADMIN_PASSWORD changes, or when
// the stored epoch moves (every logout), and that ends every open session.
// The token carries an HMAC of these, never the password itself.
async function sessionVersion(epoch: number): Promise<string> {
  const data = [process.env.SESSION_VERSION?.trim() || "1", process.env.ADMIN_PASSWORD ?? "", String(epoch)].join("\n");
  const hmac = await crypto.subtle.importKey("raw", key(), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", hmac, new TextEncoder().encode(data)));
  return Array.from(sig.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function signSession(epoch: number): Promise<string> {
  return new SignJWT({ role: "admin", ver: await sessionVersion(epoch) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());
}

// Checks the signature and expiry only. Use verifySession for the full check.
export async function verifyToken(token: string | undefined): Promise<{ ver: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload.role === "admin" && typeof payload.ver === "string" ? { ver: payload.ver } : null;
  } catch {
    return null;
  }
}

// Full check: signature, expiry, and the current session version.
// `epoch` is a function so the database is only asked when the token is sound.
export async function verifySession(token: string | undefined, epoch: () => Promise<number>): Promise<boolean> {
  const claims = await verifyToken(token);
  if (!claims) return false;
  try {
    return claims.ver === (await sessionVersion(await epoch()));
  } catch {
    return false; // database unreachable: fail closed
  }
}
