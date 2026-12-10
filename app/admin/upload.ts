import { createUpload, finishUpload } from "./actions";

// Browser → signed URL → Neon Object Storage, then record it. Returns the public URL.
export async function uploadFile(file: File): Promise<{ url: string } | { error: string }> {
  const meta = { name: file.name, type: file.type, size: file.size };
  const res = await createUpload(meta);
  if ("error" in res) return res;
  const put = await fetch(res.url, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
  });
  if (!put.ok) return { error: `Upload failed (${put.status})` };
  return finishUpload({ ...meta, key: res.key });
}
