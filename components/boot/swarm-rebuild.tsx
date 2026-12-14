"use client";

import { useEffect, useRef, useState } from "react";
import { isLowPower } from "@/components/reality/reality";
import { FX } from "@/lib/effects-config";

// After the terminal intro: particles swarm in from the edges and assemble the
// landing name, then hand over to the real text. The boot sets
// <html data-rebuild="swarm"> (which hides the landing content via the
// `rebuild:` variant) and fires "gd:rebuild". This component switches to
// data-rebuild="settle" (content fades back in) and then clears the attribute.
// Esc, a click or a tap skips straight to the finished page.

export const REBUILD_EVENT = "gd:rebuild";

type Particle = {
  sx: number; sy: number; // start
  cx: number; cy: number; // curve control point
  tx: number; ty: number; // target pixel of the name
  delay: number;
  size: number;
  color: number; // index into FLIGHT
  x: number; y: number; // current position
};

const INK = "rgba(245,245,245,0.95)";
const FLIGHT = ["rgba(245,245,245,0.85)", "rgba(255,36,76,0.95)", "rgba(0,229,255,0.95)"];

// Draw each line of the headline onto an offscreen canvas at its on-screen
// position and pick the filled pixels as particle targets.
function sampleTargets(h1: HTMLElement, max: number) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const off = document.createElement("canvas");
  off.width = W;
  off.height = H;
  const ctx = off.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "alphabetic";

  // base (non-channel) layer of GlitchText: one block span per line. A line can
  // wrap (phones put one word per line), so each word is drawn where the
  // browser actually laid it out.
  const lines = h1.querySelectorAll<HTMLElement>(":scope > [aria-hidden] > span:last-child > span");
  const range = document.createRange();
  let fontSize = 16;
  lines.forEach((line) => {
    const node = line.firstChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const text = node.textContent ?? "";
    const cs = getComputedStyle(line);
    fontSize = parseFloat(cs.fontSize) || fontSize;
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing;
    for (const m of text.matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      const mt = ctx.measureText(m[0]);
      const asc = mt.fontBoundingBoxAscent || fontSize * 0.8;
      // a text range's box is the font's content area: its top sits one ascent above the baseline;
      // stretch to the laid-out width so canvas letter-spacing quirks can't drift the targets
      ctx.save();
      ctx.translate(r.left, r.top + asc);
      if (mt.width > 0) ctx.scale(r.width / mt.width, 1);
      ctx.fillText(m[0], 0, 0);
      ctx.restore();
    }
  });

  const step = Math.max(2, Math.round(fontSize / 45));
  const data = ctx.getImageData(0, 0, W, H).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    }
  }
  // random subset when there are too many
  for (let i = pts.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts.slice(0, max);
}

function buildParticles(targets: [number, number][]): Particle[] {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const R = Math.hypot(W, H) * 0.6;
  return targets.map(([tx, ty], i) => {
    let sx: number, sy: number;
    if (Math.random() < 0.7) {
      // from beyond the screen edges, all around
      const a = Math.random() * Math.PI * 2;
      const d = R * (0.9 + Math.random() * 0.5);
      sx = W / 2 + Math.cos(a) * d;
      sy = H / 2 + Math.sin(a) * d;
    } else {
      // loose dust already on screen
      sx = Math.random() * W;
      sy = Math.random() * H;
    }
    // bend the path sideways so the swarm swirls instead of flying straight
    const mx = (sx + tx) / 2;
    const my = (sy + ty) / 2;
    const len = Math.hypot(tx - sx, ty - sy) || 1;
    const bend = (Math.random() - 0.5) * len * 0.7;
    return {
      sx, sy, tx, ty,
      cx: mx + (-(ty - sy) / len) * bend,
      cy: my + ((tx - sx) / len) * bend,
      delay: Math.random() * FX.rebuild.spread,
      size: Math.random() < 0.15 ? 2.5 : 1.6,
      color: i % 5 === 0 ? 1 : i % 4 === 0 ? 2 : 0,
      x: sx, y: sy,
    };
  });
}

function setStage(stage: "settle" | null) {
  const d = document.documentElement;
  if (stage) d.setAttribute("data-rebuild", stage);
  else {
    d.removeAttribute("data-rebuild");
    d.style.overflow = "";
  }
}

export default function SwarmRebuild() {
  const [active, setActive] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const start = () => setActive(true);
    window.addEventListener(REBUILD_EVENT, start);
    // the event may have fired before this listener was attached
    if (document.documentElement.getAttribute("data-rebuild") === "swarm") queueMicrotask(start);
    return () => window.removeEventListener(REBUILD_EVENT, start);
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const h1 = document.querySelector<HTMLElement>("#entry h1");
    let frame = 0;
    let done = false;

    const end = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(frame);
      setStage("settle");
      // not cleared on cleanup: it must run after the canvas unmounts
      window.setTimeout(() => setStage(null), FX.rebuild.settle + 400);
      setActive(false);
    };

    const r = h1?.getBoundingClientRect();
    const onScreen = r && r.bottom > 0 && r.top < window.innerHeight;
    if (!canvas || !ctx || !h1 || !onScreen || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(end);
      return;
    }

    const small = window.innerWidth < 640;
    const max = isLowPower() ? FX.rebuild.lowPowerParticles : small ? FX.rebuild.mobileParticles : FX.rebuild.maxParticles;
    const particles = buildParticles(sampleTargets(h1, max));
    if (!particles.length) {
      queueMicrotask(end);
      return;
    }

    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const flight = FX.rebuild.flight;
    const arrive = flight + FX.rebuild.spread;
    const total = arrive + FX.rebuild.settle;
    const groups: Particle[][] = [[], [], [], []]; // FLIGHT colours + INK
    let settling = false;
    let t0 = 0;

    const draw = (now: number) => {
      if (!t0) t0 = now;
      const t = now - t0;
      ctx.clearRect(0, 0, W, H);

      if (t >= arrive && !settling) {
        settling = true;
        setStage("settle"); // real text fades in under the fading particles
      }
      ctx.globalAlpha = settling ? Math.max(0, 1 - (t - arrive) / FX.rebuild.settle) : 1;

      groups.forEach((g) => (g.length = 0));
      for (const p of particles) {
        const k = Math.min(1, Math.max(0, (t - p.delay) / flight));
        const e = 1 - Math.pow(1 - k, 3); // ease out
        const u = 1 - e;
        // quadratic bezier: start → control → target
        let x = u * u * p.sx + 2 * u * e * p.cx + e * e * p.tx;
        let y = u * u * p.sy + 2 * u * e * p.cy + e * e * p.ty;
        if (k < 1) {
          // a little shimmer while in flight
          x += Math.sin(t * 0.02 + p.delay) * 1.5 * u;
          y += Math.cos(t * 0.017 + p.delay) * 1.5 * u;
        }
        p.x = x;
        p.y = y;
        groups[e > 0.92 ? 3 : p.color].push(p);
      }
      groups.forEach((g, i) => {
        ctx.fillStyle = i === 3 ? INK : FLIGHT[i];
        for (const p of g) ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });

      if (t >= total) {
        done = true;
        window.setTimeout(() => setStage(null), 400);
        setActive(false);
        return;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", end);
    window.addEventListener("resize", end);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", end);
      window.removeEventListener("resize", end);
    };
  }, [active]);

  if (!active) return null;
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95] h-full w-full" />;
}
