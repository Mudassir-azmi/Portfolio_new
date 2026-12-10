"use client";

import { createContext, use, useCallback, useSyncExternalStore, type ReactNode } from "react";

export type Reality = "glitch" | "clean";

// Fired on window when the user switches mode (detail = new mode). Used by the wipe.
export const REALITY_EVENT = "gd:reality";

// The mode lives on <html data-reality>, set before paint by app/layout.tsx.
// This store reads it, so every component agrees and there's no flash.
const listeners = new Set<() => void>();

function read(): Reality {
  return document.documentElement.getAttribute("data-reality") === "clean" ? "clean" : "glitch";
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function write(mode: Reality) {
  if (mode === read()) return;
  document.documentElement.setAttribute("data-reality", mode);
  try {
    localStorage.setItem("gd-reality", mode);
  } catch {}
  listeners.forEach((l) => l());
  window.dispatchEvent(new CustomEvent<Reality>(REALITY_EVENT, { detail: mode }));
}

const RealityContext = createContext<{ mode: Reality; setMode: (m: Reality) => void } | null>(null);

export function RealityProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, read, () => "glitch" as Reality);
  const setMode = useCallback((m: Reality) => write(m), []);
  return <RealityContext value={{ mode, setMode }}>{children}</RealityContext>;
}

export function useReality() {
  const ctx = use(RealityContext);
  if (!ctx) throw new Error("useReality must be used inside <RealityProvider>");
  return ctx;
}

// Live prefers-reduced-motion.
const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => false);
}

// Weak devices or data-saver: set before paint as <html data-lowpower>.
export function isLowPower() {
  return typeof document !== "undefined" && document.documentElement.hasAttribute("data-lowpower");
}

// True when motion effects should run: Glitch mode and no reduced-motion preference.
export function useFx() {
  const { mode } = useReality();
  const reduced = useReducedMotion();
  return mode === "glitch" && !reduced;
}
