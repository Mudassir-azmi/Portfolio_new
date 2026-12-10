"use client";

import { useReality, type Reality } from "./reality";

const OPTIONS: { value: Reality; label: string }[] = [
  { value: "glitch", label: "Glitch" },
  { value: "clean", label: "Clean" },
];

// Two-way switch. The highlight slides to the chosen mode.
export default function RealitySwitch() {
  const { mode, setMode } = useReality();
  const glitch = mode === "glitch";
  return (
    <div role="group" aria-label="Reality mode" className="relative grid grid-cols-2 border border-line font-mono text-xs uppercase tracking-[0.1em]">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1/2 transition-[translate,background-color] duration-300 ease-[cubic-bezier(0.7,0,0.3,1)] ${
          glitch ? "translate-x-0 bg-signal" : "translate-x-full bg-ink"
        }`}
      />
      {OPTIONS.map((o) => {
        const active = mode === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => setMode(o.value)}
            className={`relative min-h-11 px-3.5 transition-colors duration-300 ${active ? "text-void" : "text-dim hover:text-ink"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
