import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | undefined;

// Neon SQL client (HTTP driver; works on Vercel serverless and edge).
export function sql<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. Add it to .env");
  }
  client ??= neon(process.env.DATABASE_URL);
  return client(strings, ...values) as Promise<T[]>;
}
