import "server-only";
import { sql } from "./db";

export type MessageRow = { id: string; name: string; email: string; body: string; read: boolean; created_at: string };

export async function listMessages(): Promise<MessageRow[]> {
  return sql<MessageRow>`select id, name, email, body, read, created_at from messages order by created_at desc limit 500`;
}
