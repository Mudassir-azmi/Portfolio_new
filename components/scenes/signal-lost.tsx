import type { ReactNode } from "react";
import GlitchText from "@/components/effects/glitch-text";
import Noise from "@/components/effects/noise";
import Scanlines from "@/components/effects/scanlines";
import { RealityProvider } from "@/components/reality/reality";

type Props = {
  code: string; // big status code, e.g. "404"
  title: string[]; // headline lines
  log: string[]; // terminal lines, shown one under another
  children: ReactNode; // actions (links / buttons)
};

// Full-screen "signal lost" scene shared by the 404 and error pages.
// Effects fade out in Clean mode and GlitchText stays still for reduced motion.
export default function SignalLost({ code, title, log, children }: Props) {
  return (
    <RealityProvider>
      <Noise />
      <Scanlines fixed />
      <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-void px-6 py-16 text-ink">
        <div className="relative z-10 w-full max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal glitch:animate-flicker">
            <span className="mr-2 inline-block size-2 rounded-full bg-signal align-middle glitch:animate-blink" />
            Error {code} · transmission interrupted
          </p>

          <GlitchText
            as="h1"
            lines={title}
            burstEvery={2600}
            split={3}
            className="mt-6 font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight sm:text-7xl"
          />

          <div className="mt-10 border border-line bg-abyss/80 p-5 font-mono text-sm leading-relaxed text-dim">
            {log.map((line, i) => (
              <p key={i}>
                <span className="mr-2 text-pulse">&gt;</span>
                {line}
              </p>
            ))}
            <p>
              <span className="mr-2 text-pulse">&gt;</span>
              <span className="inline-block h-4 w-2 translate-y-0.5 bg-ink glitch:animate-blink" />
            </p>
          </div>

          <div className="mt-10 flex flex-wrap gap-3 font-mono text-xs uppercase tracking-[0.14em]">{children}</div>
        </div>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-4 select-none font-display text-[38vw] font-bold leading-none text-surface sm:text-[24vw]"
        >
          {code}
        </span>
      </main>
    </RealityProvider>
  );
}

// Shared button / link look for the actions row.
export const primaryAction =
  "border border-ink bg-ink px-5 py-3 text-void transition-colors hover:border-signal hover:bg-signal hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pulse";
export const secondaryAction =
  "border border-line px-5 py-3 text-ink transition-colors hover:border-pulse hover:text-pulse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pulse";
