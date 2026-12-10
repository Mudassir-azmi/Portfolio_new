"use client";

import { useActionState } from "react";
import { login } from "../actions";
import { btn, input } from "../ui";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
    <form action={action} className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Admin</h1>
        <p className="mt-1 text-sm text-neutral-500">Sign in to edit your site.</p>
      </div>
      <input
        type="password"
        name="password"
        placeholder="Password"
        aria-label="Password"
        required
        autoFocus
        className={input}
      />
      <button disabled={pending} className={btn.primary}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
    </main>
  );
}
