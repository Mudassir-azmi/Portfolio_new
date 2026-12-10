"use client";

import { useEffect } from "react";
import Lenis from "lenis";

let instance: Lenis | null = null;

// The running Lenis instance, if smooth scrolling is on (used by the portal).
export function getLenis(): Lenis | null {
  return instance;
}

// Lenis smooth scrolling. Off for reduced-motion users.
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // autoToggle: pauses while the boot intro locks scrolling (html overflow: hidden).
    // anchors: false, because the portal handles in-page links.
    instance = new Lenis({ autoRaf: true, anchors: false, autoToggle: true, lerp: 0.1 });
    return () => {
      instance?.destroy();
      instance = null;
    };
  }, []);
  return null;
}
