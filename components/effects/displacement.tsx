"use client";

import { useEffect, useRef } from "react";
import { useFx } from "@/components/reality/reality";
import { FX } from "@/lib/effects-config";

// Pixel displacement for elements marked data-displace. While the pointer moves
// over one, a shared SVG filter shifts its pixels; faster movement = stronger
// shift, and it settles back to sharp when the pointer stops. Glitch mode only.
export default function Displacement() {
  const fx = useFx();
  const map = useRef<SVGFEDisplacementMapElement>(null);
  const noise = useRef<SVGFETurbulenceElement>(null);

  useEffect(() => {
    if (!fx) return;
    let active: HTMLElement | null = null;
    let scale = 0;
    let frame = 0;
    let last = { x: 0, y: 0, t: 0 };
    let seed = 1;

    const clear = () => {
      if (active) active.style.filter = "";
      active = null;
      scale = 0;
    };

    const tick = () => {
      frame = 0;
      scale *= FX.displace.settle;
      if (scale < 0.4) {
        map.current?.setAttribute("scale", "0");
        if (active) active.style.filter = "";
        return;
      }
      map.current?.setAttribute("scale", scale.toFixed(1));
      noise.current?.setAttribute("seed", String((seed = (seed % 97) + 1)));
      frame = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>("[data-displace]") ?? null;
      if (el !== active) {
        clear();
        active = el;
      }
      if (!active || (document.querySelector("dialog[open]") && !active.closest("dialog"))) return;
      const now = performance.now();
      const dt = Math.max(16, now - last.t);
      const speed = Math.hypot(e.clientX - last.x, e.clientY - last.y) / dt; // px per ms
      last = { x: e.clientX, y: e.clientY, t: now };
      scale = Math.min(FX.displace.maxScale, Math.max(scale, speed * 14));
      if (scale > 0.4) active.style.filter = "url(#gd-displace)";
      if (!frame) frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      clear();
    };
  }, [fx]);

  return (
    <svg aria-hidden="true" className="pointer-events-none absolute size-0" focusable="false">
      <filter id="gd-displace" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
        <feTurbulence ref={noise} type="fractalNoise" baseFrequency="0.012 0.18" numOctaves="1" seed="1" result="n" />
        <feDisplacementMap ref={map} in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
