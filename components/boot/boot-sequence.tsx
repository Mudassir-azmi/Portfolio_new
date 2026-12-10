"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FX } from "@/lib/effects-config";

// Terminal-style intro, about 2–3 s. Plays once per browser session, never in
// Clean mode, can be skipped (button or Esc), and also waits for the page to load.
// The server renders it so it covers the page before hydration; a script in
// app/layout.tsx hides it before paint when it shouldn't play.

const LINES = [
  { text: "INITIALIZING DIGITAL ENVIRONMENT...", tone: "head" },
  { text: "Loading visual engine ............ OK", tone: "dim" },
  { text: "Connecting digital nodes ......... OK", tone: "dim" },
  { text: "Synchronizing interface .......... OK", tone: "dim" },
  { text: "Establishing dimensional link .... OK", tone: "dim" },
  { text: "WARNING: UNKNOWN SIGNAL DETECTED", tone: "warn" },
  { text: "DIMENSION ACCESS GRANTED.", tone: "ok" },
] as const;
const TOTAL = LINES.reduce((n, l) => n + l.text.length, 0);
const CHARS_PER_TICK = FX.boot.charsPerTick;
const TICK_MS = FX.boot.tick;
const MAX_WAIT_MS = 6000; // stop waiting for slow assets after this

type Phase = "typing" | "granted" | "done";

// How many characters of each line are typed, and which line has the cursor.
function layoutLines(chars: number) {
  let left = chars;
  let cursorPlaced = false;
  return LINES.map((line, i) => {
    const shown = Math.max(0, Math.min(line.text.length, left));
    left -= line.text.length;
    const cursor = !cursorPlaced && (shown < line.text.length || i === LINES.length - 1);
    if (cursor) cursorPlaced = true;
    return { line, shown, cursor };
  });
}

function shouldSkip() {
  const d = document.documentElement;
  return d.getAttribute("data-boot") === "seen" || d.getAttribute("data-reality") === "clean";
}

export default function BootSequence() {
  const [phase, setPhase] = useState<Phase>("typing");
  const [chars, setChars] = useState(0);
  const skipRef = useRef<() => void>(() => {});

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem("gd-boot", "1");
    } catch {}
    document.documentElement.setAttribute("data-boot", "seen");
    document.documentElement.style.overflow = "";
    setPhase("done");
  }, []);

  useEffect(() => {
    if (shouldSkip()) {
      queueMicrotask(finish);
      return;
    }
    let alive = true;
    const timers: number[] = [];
    document.documentElement.style.overflow = "hidden";

    const loaded = new Promise<void>((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", () => resolve(), { once: true });
      timers.push(window.setTimeout(resolve, MAX_WAIT_MS));
    });

    let typed = 0;
    let granted = false;
    const grant = () => {
      if (!alive || granted) return;
      granted = true;
      window.clearInterval(typer);
      setChars(TOTAL);
      setPhase("granted");
      timers.push(window.setTimeout(() => alive && finish(), 480));
    };
    const typer = window.setInterval(() => {
      typed = Math.min(TOTAL, typed + CHARS_PER_TICK);
      setChars(typed);
      if (typed >= TOTAL) {
        window.clearInterval(typer);
        loaded.then(() => timers.push(window.setTimeout(grant, 260)));
      }
    }, TICK_MS);
    skipRef.current = grant;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") grant();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      alive = false;
      window.clearInterval(typer);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [finish]);

  if (phase === "done") return null;

  const pct = Math.round((chars / TOTAL) * 100);
  const visible = layoutLines(chars);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      className="boot-overlay fixed inset-0 z-[100] flex animate-failsafe flex-col justify-center bg-void px-[8vw] font-mono"
    >
      <button
        type="button"
        onClick={() => skipRef.current()}
        className="absolute right-[4vw] top-6 min-h-11 border border-line px-4 text-xs uppercase tracking-[0.12em] text-dim transition-colors hover:border-ink hover:text-ink"
      >
        Skip intro →
      </button>

      <div className="flex max-w-3xl animate-flicker flex-col gap-2.5">
        {visible.map(({ line, shown, cursor }, i) => {
          if (shown === 0 && !cursor) return null;
          const tone =
            line.tone === "warn"
              ? "text-signal [text-shadow:-2px_0_rgba(0,229,255,.7),2px_0_rgba(255,36,76,.7)]"
              : line.tone === "ok"
                ? "text-pulse"
                : line.tone === "head"
                  ? "text-ink"
                  : "text-dim";
          const size = line.tone === "head" || line.tone === "ok" ? "text-base sm:text-lg" : "text-xs sm:text-sm";
          return (
            <p key={i} className={`min-h-[1.4em] tracking-[0.04em] ${tone} ${size}`}>
              {line.text.slice(0, shown)}
              {cursor && <span className="ml-1 inline-block h-[1.05em] w-[0.6em] animate-blink bg-pulse align-[-0.15em]" />}
            </p>
          );
        })}
      </div>

      <div className="mt-9 flex max-w-3xl items-center gap-4">
        <div className="h-0.5 flex-1 bg-line">
          <div className="h-full bg-signal transition-[width] duration-100" style={{ width: `${pct}%` }} />
        </div>
        <span className="min-w-11 text-right text-xs text-dim">{pct}%</span>
      </div>

      {/* CRT scanlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.04)_0_1px,transparent_1px_3px)]"
      />

      {phase === "granted" && (
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-void">
          <div className="relative font-display text-[clamp(40px,7vw,110px)] font-bold tracking-[-0.03em]">
            <span className="absolute inset-0 -translate-x-2 animate-slice text-signal mix-blend-screen">ACCESS GRANTED</span>
            <span className="absolute inset-0 translate-x-2 animate-slice text-pulse mix-blend-screen [animation-delay:60ms]">ACCESS GRANTED</span>
            <span className="relative text-ink">ACCESS GRANTED</span>
          </div>
          <div className="absolute inset-0 animate-flash bg-ink" />
        </div>
      )}
    </div>
  );
}
