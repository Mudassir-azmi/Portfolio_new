"use client";

import { useEffect } from "react";
import "./globals.css";

// Replaces the root layout when it fails, so it brings its own document and
// keeps to plain markup: no fonts, providers or effects that might fail too.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased [color-scheme:dark]">
      <body className="flex min-h-full items-center justify-center bg-void px-6 py-16 font-mono text-ink">
        <title>System fault</title>
        <main className="w-full max-w-xl">
          <p className="text-xs uppercase tracking-[0.2em] text-signal">Critical error · signal lost</p>
          <h1 className="mt-6 text-4xl font-bold uppercase leading-tight tracking-tight sm:text-6xl">
            System
            <br />
            offline
          </h1>
          <div className="mt-8 border border-line bg-abyss p-5 text-sm leading-relaxed text-dim">
            <p>
              <span className="mr-2 text-pulse">&gt;</span>the whole site failed to load
            </p>
            <p>
              <span className="mr-2 text-pulse">&gt;</span>try again in a moment
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3 text-xs uppercase tracking-[0.14em]">
            <button
              type="button"
              onClick={() => retry()}
              className="cursor-pointer border border-ink bg-ink px-5 py-3 uppercase text-void hover:border-signal hover:bg-signal hover:text-ink"
            >
              Retry transmission
            </button>
            {/* plain <a>: a full reload is the safest way back after the root layout failed */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="border border-line px-5 py-3 hover:border-pulse hover:text-pulse">
              Reload site
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
