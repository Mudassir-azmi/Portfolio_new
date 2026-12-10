"use client";

import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { getLenis } from "@/components/effects/smooth-scroll";
import { SCENES, type Dimension } from "@/components/scenes/nav-items";

// Scene-to-scene travel for the one-page site.
// Glitch mode: the current scene fragments, bands sweep in with a routing label,
// the page jumps, then the bands sweep out while the target scene rebuilds.
// Clean mode: smooth scroll. Reduced motion: instant jump.
// Every in-page link (<a href="#id">) and the keys 0–5 go through travel().
// Add data-travel="smooth" to a link to always smooth-scroll instead,
// or data-travel="native" to leave it to the browser (the skip link).

const OUT_MS = 360;
const IN_MS = 440;
const SETTLE_MS = 650;
const BANDS = 10;

type Phase = "idle" | "out" | "in";
type PortalApi = { travel: (id: string) => void; active: string };

const PortalContext = createContext<PortalApi | null>(null);

export function usePortal() {
  const ctx = use(PortalContext);
  if (!ctx) throw new Error("usePortal must be used inside <PortalProvider>");
  return ctx;
}

function sceneById(id: string): Dimension | undefined {
  return SCENES.find((s) => s.id === id);
}

function jumpTo(el: HTMLElement) {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, { immediate: true, force: true });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: "instant" });
}

function focusScene(el: HTMLElement) {
  const target = el.querySelector<HTMLElement>("[data-scene-focus]") ?? el;
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

export function PortalProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [target, setTarget] = useState<Dimension | null>(null);
  const [active, setActive] = useState("entry");
  const busy = useRef(false);
  const timers = useRef<number[]>([]);

  const travel = useCallback((id: string, smooth = false) => {
    const el = document.getElementById(id);
    if (!el || busy.current) return;
    if (document.documentElement.style.overflow === "hidden") return; // boot intro running
    history.replaceState(null, "", id === "entry" ? location.pathname + location.search : `#${id}`);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clean = document.documentElement.getAttribute("data-reality") === "clean";

    if (reduced) {
      jumpTo(el);
      focusScene(el);
      return;
    }
    if (clean || smooth) {
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(el, { duration: 1.1, onComplete: () => focusScene(el) });
      else {
        el.scrollIntoView({ behavior: "smooth" });
        timers.current.push(window.setTimeout(() => focusScene(el), 900));
      }
      return;
    }

    busy.current = true;
    const from = document.querySelector<HTMLElement>(`[data-scene="${active}"]`);
    setTarget(sceneById(id) ?? null);
    setPhase("out");
    if (from && from !== el) from.setAttribute("data-fragment", "");

    timers.current.push(
      window.setTimeout(() => {
        from?.removeAttribute("data-fragment");
        jumpTo(el);
        el.setAttribute("data-reconstruct", "");
        setPhase("in");
      }, OUT_MS),
      window.setTimeout(() => {
        setPhase("idle");
        busy.current = false;
        focusScene(el);
      }, OUT_MS + IN_MS),
      window.setTimeout(() => el.removeAttribute("data-reconstruct"), OUT_MS + SETTLE_MS),
    );
  }, [active]);

  // Intercept in-page links.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a || a.dataset.travel === "native") return;
      const id = decodeURIComponent(a.getAttribute("href")!.slice(1)) || "entry";
      const resolved = id === "top" ? "entry" : id;
      if (!document.getElementById(resolved)) return;
      e.preventDefault();
      travel(resolved, a.dataset.travel === "smooth");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [travel]);

  // Keys 0–5 jump to a scene (ignored while typing or with modifiers).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      const scene = SCENES.find((s) => s.num === `0${e.key}`);
      if (scene) travel(scene.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [travel]);

  // Track which scene holds the line 40% down the viewport.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current = "entry";
      for (const s of SCENES) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      setActive((prev) => (prev === current ? prev : current));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  return (
    <PortalContext value={{ travel, active }}>
      {children}
      {phase !== "idle" && <PortalOverlay phase={phase} target={target} />}
    </PortalContext>
  );
}

function PortalOverlay({ phase, target }: { phase: Exclude<Phase, "idle">; target: Dimension | null }) {
  return (
    <div className="fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      {Array.from({ length: BANDS }, (_, i) => {
        const tint = i % 4 === 1 ? "bg-signal/15" : i % 4 === 3 ? "bg-pulse/10" : "bg-void";
        const edge = i % 3 === 0 ? "border-t border-signal/70" : i % 3 === 1 ? "border-t border-pulse/50" : "";
        return (
          <div
            key={i}
            className={`absolute inset-x-0 ${phase === "out" ? "animate-band-in" : "animate-band-out"}`}
            style={{
              top: `${(i * 100) / BANDS}%`,
              height: `${100 / BANDS + 0.2}%`,
              ["--dir" as string]: i % 2 ? -1 : 1,
              animationDelay: `${(i % 5) * 14}ms`,
            }}
          >
            <div className={`h-full w-full bg-void ${edge}`}>
              <div className={`h-full w-full ${tint}`} />
            </div>
          </div>
        );
      })}

      {target && (
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center gap-3 transition-opacity duration-200 ${
            phase === "out" ? "opacity-100 delay-150" : "opacity-0"
          }`}
        >
          <span className="font-mono text-xs tracking-[0.16em] text-dim">ROUTING SIGNAL →</span>
          <span className="relative font-display text-[clamp(40px,8vw,120px)] font-bold uppercase leading-none tracking-[-0.04em]">
            <span className="absolute inset-0 -translate-x-1.5 text-signal mix-blend-screen">
              {target.num} {target.label}
            </span>
            <span className="absolute inset-0 translate-x-1.5 text-pulse mix-blend-screen">
              {target.num} {target.label}
            </span>
            <span className="relative text-ink">
              {target.num} {target.label}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
