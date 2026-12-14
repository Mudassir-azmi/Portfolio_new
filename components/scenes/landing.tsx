import type { CSSProperties } from "react";
import type { Profile, SectionData } from "@/lib/sections";
import { initialsOf } from "@/lib/initials";
import GlitchText from "@/components/effects/glitch-text";
import ParticleField from "@/components/effects/particle-field";
import PointerField from "@/components/effects/pointer-field";
import ScrollFade from "@/components/effects/scroll-fade";
import RealitySwitch from "@/components/reality/reality-switch";
import LocalClock from "@/components/ui/local-clock";
import { DIMENSIONS } from "./nav-items";
import { FX } from "@/lib/effects-config";

// Split a name into two balanced lines for the oversized headline.
function headlineLines(name: string): string[] {
  const words = name.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words.length ? words : ["YOUR NAME"];
  let best = [words.join(" ")];
  let bestMax = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const max = Math.max(a.length, b.length);
    if (max < bestMax) {
      best = [a, b];
      bestMax = max;
    }
  }
  return best;
}

export { initialsOf };

export default function Landing({ profile, site }: { profile: Profile; site: SectionData["site"] }) {
  const lines = headlineLines(profile.name);
  const longest = Math.max(...lines.map((l) => l.length));
  // on phones the name wraps one word per line, so size it by the longest word
  const longestWord = Math.max(...lines.flatMap((l) => l.split(" ").map((w) => w.length)));
  const initials = site.initials || initialsOf(profile.name) || "GD";
  const roleLine = [profile.role, profile.company].filter(Boolean).join(" @ ");
  const meta = [
    profile.yearsExperience && { k: "EXP", v: `${profile.yearsExperience} YRS` },
    profile.location && { k: "LOC", v: profile.location.toUpperCase() },
    { k: "SIGNAL", v: "98.2%" },
  ].filter(Boolean) as { k: string; v: string }[];

  return (
    <PointerField id="entry" data-scene="entry" aria-label="Entry" role="region" className="relative isolate min-h-svh overflow-hidden">
      {/* corrupted-space background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-10 -z-10 bg-[linear-gradient(#15151c_1px,transparent_1px),linear-gradient(90deg,#15151c_1px,transparent_1px)] bg-[size:80px_80px] transition-opacity duration-500 clean:opacity-40"
        style={{ transform: "translate(calc(var(--px, 0) * -18px), calc(var(--py, 0) * -18px))" }}
      />
      <div className="absolute inset-0 -z-10" style={{ transform: "translate(calc(var(--px, 0) * -40px), calc(var(--py, 0) * -40px))" }}>
        <ParticleField />
      </div>

      <ScrollFade className="flex min-h-svh flex-col gap-6 px-[4vw] pb-8 pt-6">
        {/* top bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 font-mono text-xs tracking-[0.08em] text-dim rebuild:opacity-0 settle:transition-opacity settle:delay-200 settle:duration-500">
          <div className="flex flex-wrap items-center gap-6">
            <a href="#entry" data-travel="smooth" className="font-display text-base font-bold tracking-tight text-ink" aria-label={`${profile.name || "Home"}, back to top`}>
              {initials}
              <span className="text-signal">_</span>
            </a>
            <span className="hidden sm:inline">GD//SYS_v1.0</span>
            <span>
              LOCAL <span className="text-ink"><LocalClock /></span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <RealitySwitch />
          </div>
        </header>

        {/* hero */}
        <div
          className="flex flex-1 flex-col justify-center"
          style={{ opacity: "calc(1 - var(--s, 0) * 1.4)", transform: "translateY(calc(var(--s, 0) * -90px))" }}
        >
          <p className="mb-5 font-mono text-xs tracking-[0.12em] text-signal clean:text-dim rebuild:opacity-0 settle:transition-opacity settle:delay-100 settle:duration-500">
            {"// ENTRY POINT · "}
            {initials}-0001
          </p>
          <GlitchText
            as="h1"
            data-scene-focus=""
            data-bug-perch="text"
            data-bug-label="the entry point"
            data-displace=""
            lines={lines}
            burstEvery={FX.glitch.landingBurstEvery}
            className="font-display font-bold uppercase leading-[0.84] tracking-[-0.045em] text-ink [font-size:min(13rem,calc(88vw/var(--fit-word)))] sm:[font-size:min(13rem,calc(88vw/var(--fit-line)))] rebuild:opacity-0 settle:transition-opacity settle:duration-[450ms]"
            split={4}
            // scales so the longest line (phones: longest word) fills ~88% of the width
            style={{ "--fit-line": (longest * 0.62).toFixed(2), "--fit-word": (longestWord * 0.62).toFixed(2) } as CSSProperties}
          />

          <div className="mt-8 flex flex-wrap items-baseline gap-x-10 gap-y-3 rebuild:opacity-0 settle:transition-opacity settle:delay-150 settle:duration-500">
            {roleLine && <p className="font-mono text-sm text-ink sm:text-base">{roleLine}</p>}
            {profile.headline && <p className="max-w-md text-base leading-relaxed text-dim">{profile.headline}</p>}
            {profile.availability && (
              <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.1em] text-pulse">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-pulse opacity-60 clean:hidden" />
                  <span className="relative inline-flex size-2 rounded-full bg-pulse" />
                </span>
                {profile.availability}
              </p>
            )}
          </div>
        </div>

        {/* footer row: metadata + dimension panel */}
        <div className="flex flex-col gap-8 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between rebuild:opacity-0 settle:transition-opacity settle:delay-200 settle:duration-500">
          <div className="flex flex-col gap-1.5 font-mono text-xs tracking-[0.08em] text-dim">
            {meta.map((m) => (
              <span key={m.k}>
                {m.k} <span className="text-ink">{m.v}</span>
              </span>
            ))}
            <a href="#identity" data-travel="smooth" className="mt-3 inline-flex min-h-11 items-center gap-2 text-ink hover:text-pulse">
              SCROLL ↓ TO DESCEND
            </a>
          </div>

          <nav aria-label="Dimensions" className="flex w-full flex-col items-start border-t border-line pt-3 sm:w-auto sm:items-end sm:pl-6">
            <span className="mb-1.5 font-mono text-[11px] tracking-[0.14em] text-dim">SELECT DIMENSION</span>
            {DIMENSIONS.map((d) => (
              <a
                key={d.id}
                href={`#${d.id}`}
                className="group flex min-h-11 items-baseline gap-3.5 text-dim transition-[color,transform] duration-200 hover:translate-x-2.5 hover:text-ink sm:hover:-translate-x-2.5"
              >
                <span className="font-mono text-xs text-pulse">{d.num}</span>
                <span className="font-display text-xl font-medium uppercase tracking-[0.02em] sm:text-2xl">— {d.label}</span>
              </a>
            ))}
          </nav>
        </div>
      </ScrollFade>
    </PointerField>
  );
}
