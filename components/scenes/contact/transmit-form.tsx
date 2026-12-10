"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendMessage, type SendState } from "@/app/contact-actions";

const field =
  "w-full border-0 border-b border-line bg-transparent px-0 py-3 text-base text-ink placeholder:text-dim outline-none transition-colors focus:border-pulse";
const label = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

// Message form → messages table (read them in /admin → Messages).
export default function TransmitForm() {
  const [state, action, pending] = useActionState<SendState, FormData>(sendMessage, null);
  const form = useRef<HTMLFormElement>(null);
  const started = useRef<HTMLInputElement>(null);

  // Start time for the minimum-fill-time spam check (set after hydration).
  useEffect(() => {
    if (started.current) started.current.value = String(Date.now());
  }, [state]);

  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="flex flex-col gap-7">
      <p className="font-mono text-xs tracking-[0.12em] text-dim">{"// TRANSMIT MESSAGE"}</p>
      <div className="grid gap-7 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className={label}>Name</span>
          <input name="name" required maxLength={100} autoComplete="name" className={field} placeholder="Your name" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>Email</span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={field} placeholder="you@domain.com" />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className={label}>Message</span>
        <textarea name="message" required minLength={10} maxLength={5000} rows={4} className={`${field} resize-y`} placeholder="What should we build?" />
      </label>

      {/* spam guards */}
      <input ref={started} type="hidden" name="t" defaultValue="" />
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 bg-ink px-7 font-mono text-xs uppercase tracking-[0.14em] text-void transition-colors hover:bg-pulse disabled:opacity-50"
        >
          {pending ? "Transmitting…" : "Transmit →"}
        </button>
        <p role="status" className="font-mono text-xs tracking-[0.08em]">
          {state?.ok && <span className="text-pulse">&gt; PACKET DELIVERED. ACK RECEIVED.</span>}
          {state?.error && <span className="text-signal">&gt; ERROR: {state.error}</span>}
        </p>
      </div>
    </form>
  );
}
