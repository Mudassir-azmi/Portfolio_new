import { Suspense } from "react";
import { connection } from "next/server";
import { listContent, listFiles, type FileRow } from "@/lib/content";
import { SECTIONS, withDefaults } from "@/lib/sections";
import { listMessages, type MessageRow } from "@/lib/messages";
import { deleteMessage, removeFile, setMessageRead } from "./actions";
import AdminTabs from "./admin-tabs";
import MediaUploader from "./media-uploader";
import { btn, Empty, PanelHeader } from "./ui";

export default function AdminPage() {
  return (
    <main>
      <h1 className="sr-only">Admin</h1>
      <Suspense fallback={<p className="flex h-dvh items-center justify-center text-sm text-neutral-500">Loading…</p>}>
        <Editor />
      </Suspense>
    </main>
  );
}

async function Editor() {
  await connection(); // always fresh, never prerendered
  const [rows, files, messages] = await Promise.all([listContent(), listFiles(), listMessages()]);
  const stored = new Map(rows.map((r) => [r.key, r.data]));
  const tabs = SECTIONS.map((def) => ({
    def,
    initial: withDefaults(def.key, stored.get(def.key)) as Record<string, unknown>,
  }));
  return (
    <AdminTabs
      tabs={tabs}
      files={files}
      media={<Media files={files} />}
      messages={<Messages messages={messages} />}
      unread={messages.filter((m) => !m.read).length}
    />
  );
}

function Media({ files }: { files: FileRow[] }) {
  return (
    <div className="flex flex-col gap-6">
      <PanelHeader title="Media" description="Images and PDFs in your Neon storage. Pick them from any image or file field." actions={<MediaUploader />} />
      {files.length === 0 ? (
        <Empty>No files yet. Upload images or PDFs to use them anywhere on the site.</Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {files.map((f) => (
            <li key={f.id} className="flex flex-col gap-2 rounded-lg border border-neutral-200 bg-white p-2 text-xs">
              {f.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.url} alt={f.name} className="aspect-square w-full rounded object-cover" />
              ) : (
                <a href={f.url} target="_blank" rel="noreferrer" className="flex aspect-square w-full items-center justify-center rounded bg-neutral-100 font-medium text-neutral-600">
                  PDF
                </a>
              )}
              <span className="truncate text-neutral-800" title={f.name}>{f.name}</span>
              <input readOnly value={f.url} aria-label={`URL of ${f.name}`} className="rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1.5 text-neutral-600" />
              <form action={removeFile}>
                <button className={`${btn.danger} w-full`}>Delete</button>
                <input type="hidden" name="id" value={f.id} />
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Messages({ messages }: { messages: MessageRow[] }) {
  return (
    <div className="flex flex-col gap-6">
      <PanelHeader title="Messages" description="Sent from the contact form on your site." />
      {messages.length === 0 ? (
        <Empty>No messages yet.</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {messages.map((m) => (
            <li key={m.id} className={`rounded-lg border bg-white p-4 ${m.read ? "border-neutral-200" : "border-neutral-900"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-neutral-900">
                  {!m.read && <span className="mr-2 inline-block size-2 rounded-full bg-amber-500" aria-label="unread" />}
                  {m.name}{" "}
                  <a href={`mailto:${m.email}`} className="break-all font-normal text-blue-700 underline">
                    {m.email}
                  </a>
                </p>
                <time className="text-xs text-neutral-500" dateTime={new Date(m.created_at).toISOString()}>
                  {new Date(m.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-neutral-700">{m.body}</p>
              <div className="mt-4 flex gap-2">
                <form action={setMessageRead}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="read" value={m.read ? "false" : "true"} />
                  <button className={btn.secondary}>{m.read ? "Mark unread" : "Mark read"}</button>
                </form>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <button className={btn.danger}>Delete</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
