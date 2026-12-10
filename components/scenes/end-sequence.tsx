"use client";

import { useEffect, useRef, useState } from "react";
import { useFx } from "@/components/reality/reality";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (a: number, b: number, p: number) => {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Cinematic exit. In Glitch mode, scrolling through it powers the screen off
// like a CRT: it collapses to a line, then a dot, then "signal terminated".
// Clean mode and reduced motion show a plain footer.
export default function EndSequence({ name }: { name: string }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const glitch = useFx();

  useEffect(() => {
    const el = section.current;
    const st = stage.current;
    if (!el || !st || !glitch) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - window.innerHeight));
      const sy = 1 - ease(0.38, 0.62, p) * 0.996;
      const sx = 1 - ease(0.62, 0.8, p) * 0.995;
      st.style.setProperty("--sy", sy.toFixed(4));
      st.style.setProperty("--sx", sx.toFixed(4));
      st.style.setProperty("--glow", ease(0.3, 0.7, p).toFixed(3));
      st.style.setProperty("--fin", ease(0.84, 0.95, p).toFixed(3));
      setDone((d) => (d === p > 0.86 ? d : p > 0.86));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [glitch]);

  const footer = (
    <div className="flex flex-col items-center gap-6 text-center">
      <p className="font-mono text-xs tracking-[0.16em] text-dim">{"// END OF TRANSMISSION"}</p>
      <p className="font-display text-[clamp(40px,8vw,120px)] font-bold uppercase leading-[0.9] tracking-[-0.04em] text-ink">
        Thanks for
        <br />
        visiting
      </p>
      <p className="font-mono text-xs tracking-[0.12em] text-dim">{name.toUpperCase()} · THE GLITCH DIMENSION</p>
    </div>
  );

  if (!glitch) {
    return (
      <footer className="border-t border-line px-[4vw] py-24">
        {footer}
        <div className="mt-10 flex justify-center">
          <a href="#entry" data-travel="smooth" className="min-h-11 border border-line px-5 py-3 font-mono text-xs uppercase tracking-[0.12em] text-ink hover:border-ink">
            Back to top ↑
          </a>
        </div>
      </footer>
    );
  }

  return (
    <footer ref={section} className="relative h-[260svh] border-t border-line">
      <div ref={stage} className="sticky top-0 flex h-svh items-center justify-center overflow-hidden bg-void">
        {/* the "screen" that powers off */}
        <div
          className="absolute inset-[4vw] flex items-center justify-center border border-line bg-abyss"
          style={{
            transform: "scale(var(--sx, 1), var(--sy, 1))",
            filter: "brightness(calc(1 + var(--glow, 0) * 2.5))",
            boxShadow: "0 0 calc(var(--glow, 0) * 60px) rgb(245 245 245 / calc(var(--glow, 0) * 0.6))",
          }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.04)_0_1px,transparent_1px_3px)]" />
          {footer}
        </div>

        {/* after power-off */}
        <div
          inert={!done}
          className="absolute inset-0 flex flex-col items-center justify-center gap-8"
          style={{ opacity: "var(--fin, 0)" }}
        >
          <p className="font-mono text-sm tracking-[0.2em] text-signal">SIGNAL TERMINATED</p>
          <a href="#entry" className="min-h-11 border border-line px-5 py-3 font-mono text-xs uppercase tracking-[0.12em] text-ink hover:border-ink">
            Re-enter the dimension ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
