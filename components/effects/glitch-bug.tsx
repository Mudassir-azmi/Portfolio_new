"use client";

import { useEffect, useRef } from "react";
import { useFx } from "@/components/reality/reality";
import { FX } from "@/lib/effects-config";

// The stray bug: a small circuit spider that lives on the page in Glitch mode.
// It rides the scroll on silk (never the cursor):
// - it sits on perches marked with data-bug-perch (data-bug-perch="text" measures
//   the text instead of the box; data-bug-label="..." names it in the bubble) and
//   crawls along a perch's border to stay in view;
// - scroll down: it drops off the perch on a thread and lowers itself with you,
//   swinging and bouncing on the silk; scroll up: it climbs back up the thread, or
//   casts a line to a perch above and reels itself in;
// - scrolling stops: it swings over onto the nearest perch, trailing its dragline;
// - portal jumps: it drops in from the top of the screen on a fresh thread.
// Idle: cleans its palps, peeks, wanders. Click it: it splits red/cyan and runs.
// Fast cursor at it: it flees (or zips up its thread). Hover its perch: it talks.
// Catch it enough: BUG FIXED, and it comes back a little later.

const C = { signal: "#ff244c", pulse: "#00e5ff" };
const VIEW = 200; // css px of the spider's own canvas
const HALF = VIEW / 2;
const UNITS = 46; // the spider is drawn in a ~46-unit leg span, scaled to FX.bug.size
const SPINNERET = 15.6; // units from the body centre to the silk exit

type Rect = { x: number; y: number; w: number; h: number };
type Pt = { x: number; y: number; tx: number; ty: number };
type Anchor = { el: HTMLElement | null; s: number; fx: number; fy: number };
type Mode = "hidden" | "perched" | "travel" | "dangle" | "split" | "fixing";
type Idle = "rest" | "walk" | "groom" | "peek";
type Paths = { abdomen: Path2D; carapace: Path2D };
type Pose = {
  heading: number;
  gait: number;
  move: number;
  t: number;
  groom: number;
  flail: number;
  head: number;
  curl: number;
  dpr: number;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const MESSAGES: ((l: string) => string)[] = [
  (l) => `bug found in: ${l}`,
  () => "0 bugs here. suspicious.",
  (l) => `patching ${l}...`,
  () => "it works on my machine",
  (l) => `${l}: stable. for now.`,
  () => "not a bug. a feature.",
  (l) => `spinning a web around ${l}`,
  () => "the world wide web, literally",
];

// ---------- geometry: perches and their borders (document coordinates) ----------

function rectOf(el: HTMLElement): Rect | null {
  if (!el.isConnected) return null;
  let b: DOMRect;
  if (el.dataset.bugPerch === "text") {
    const range = document.createRange();
    range.selectNodeContents(el);
    b = range.getBoundingClientRect();
  } else b = el.getBoundingClientRect();
  if (b.width < 12 || b.height < 6) return null;
  return { x: b.left + window.scrollX, y: b.top + window.scrollY, w: b.width, h: b.height };
}

const perim = (r: Rect) => 2 * (r.w + r.h);

// s runs clockwise from the top-left corner.
function onPerim(r: Rect, s: number): Pt {
  const P = perim(r);
  s = ((s % P) + P) % P;
  if (s < r.w) return { x: r.x + s, y: r.y, tx: 1, ty: 0 };
  s -= r.w;
  if (s < r.h) return { x: r.x + r.w, y: r.y + s, tx: 0, ty: 1 };
  s -= r.h;
  if (s < r.w) return { x: r.x + r.w - s, y: r.y + r.h, tx: -1, ty: 0 };
  s -= r.w;
  return { x: r.x, y: r.y + r.h - s, tx: 0, ty: -1 };
}

function nearestS(r: Rect, px: number, py: number): number {
  const cx = clamp(px, r.x, r.x + r.w);
  const cy = clamp(py, r.y, r.y + r.h);
  const opts: [number, number][] = [
    [Math.hypot(px - cx, py - r.y), cx - r.x],
    [Math.hypot(px - (r.x + r.w), py - cy), r.w + (cy - r.y)],
    [Math.hypot(px - cx, py - (r.y + r.h)), r.w + r.h + (r.x + r.w - cx)],
    [Math.hypot(px - r.x, py - cy), 2 * r.w + r.h + (r.y + r.h - cy)],
  ];
  opts.sort((a, b) => a[0] - b[0]);
  return opts[0][1];
}

// Signed shortest way round the border from a to b.
function perimDelta(P: number, a: number, b: number) {
  return ((((b - a) % P) + P * 1.5) % P) - P / 2;
}

function pointOf(a: Anchor): Pt | null {
  if (!a.el) return { x: a.fx, y: a.fy, tx: 1, ty: 0 };
  const r = rectOf(a.el);
  return r ? onPerim(r, a.s) : null;
}

function labelOf(el: HTMLElement | null) {
  if (!el) return "this page";
  const l = el.dataset.bugLabel || el.textContent?.replace(/\s+/g, " ").trim() || "this block";
  return l.length > 34 ? `${l.slice(0, 32)}…` : l;
}

// Best perch with a border point inside the vertical band [top, bot].
function pickPerch(
  from: { x: number; y: number },
  top: number,
  bot: number,
  opts: { dir?: number; avoid?: { x: number; y: number }; exclude?: HTMLElement | null; minDist?: number } = {},
): Anchor {
  const left = window.scrollX + 16;
  const right = window.scrollX + window.innerWidth - 16;
  let best: Anchor | null = null;
  let bestScore = Infinity;
  for (const el of document.querySelectorAll<HTMLElement>("[data-bug-perch]")) {
    if (el === opts.exclude || el.closest("dialog")) continue;
    const r = rectOf(el);
    if (!r || r.y > bot || r.y + r.h < top || r.x > right || r.x + r.w < left) continue;
    const s = nearestS(r, clamp(from.x, left, right), clamp(from.y, Math.max(r.y, top), Math.min(r.y + r.h, bot)));
    const p = onPerim(r, s);
    if (p.y < top || p.y > bot || p.x < left || p.x > right) continue;
    const dist = Math.hypot(p.x - from.x, p.y - from.y);
    if (opts.minDist && dist < opts.minDist) continue;
    let score = dist;
    if (opts.dir && (p.y - from.y) * opts.dir < -20) score += 700;
    if (opts.avoid) {
      const d = Math.hypot(p.x - opts.avoid.x, p.y - opts.avoid.y);
      if (d < 280) score += (280 - d) * 6;
    }
    if (score < bestScore) {
      bestScore = score;
      best = { el, s, fx: 0, fy: 0 };
    }
  }
  return best ?? { el: null, s: 0, fx: clamp(from.x, left + 40, right - 40), fy: (top + bot) / 2 };
}

// ---------- drawing (body space: +x forward, +y right side) ----------

function makePaths(): Paths {
  const abdomen = new Path2D();
  abdomen.moveTo(-0.6, 0);
  abdomen.bezierCurveTo(-0.6, -5, -5, -7.1, -8, -6.9);
  abdomen.bezierCurveTo(-12.6, -6.6, -15.7, -3.6, -15.7, 0);
  abdomen.bezierCurveTo(-15.7, 3.6, -12.6, 6.6, -8, 6.9);
  abdomen.bezierCurveTo(-5, 7.1, -0.6, 5, -0.6, 0);
  abdomen.closePath();

  const carapace = new Path2D();
  carapace.moveTo(0.5, 0);
  carapace.bezierCurveTo(0.5, -3.8, 3.4, -4.7, 5.6, -4.6);
  carapace.bezierCurveTo(8.5, -4.4, 10.3, -2.6, 10.3, 0);
  carapace.bezierCurveTo(10.3, 2.6, 8.5, 4.4, 5.6, 4.6);
  carapace.bezierCurveTo(3.4, 4.7, 0.5, 3.8, 0.5, 0);
  carapace.closePath();
  return { abdomen, carapace };
}

// Four legs a side; tetrapod gait (1 and 3 of one side with 2 and 4 of the other).
const LEGS = [
  { hip: [7.4, 3], foot: [21, 13.5], l1: 10, l2: 13 },
  { hip: [5.8, 3.9], foot: [11, 19.5], l1: 9.5, l2: 12.5 },
  { hip: [4, 4.1], foot: [-3, 18.5], l1: 8.5, l2: 11.5 },
  { hip: [2.3, 3.4], foot: [-14, 15.5], l1: 10, l2: 12.5 },
] as const;

function drawLeg(ctx: CanvasRenderingContext2D, hx: number, hy: number, fx: number, fy: number, l1: number, l2: number, side: number) {
  const d = clamp(Math.hypot(fx - hx, fy - hy), Math.abs(l1 - l2) + 0.1, l1 + l2 - 0.1);
  const base = Math.atan2(fy - hy, fx - hx);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  let kx = hx + Math.cos(base + a) * l1;
  let ky = hy + Math.sin(base + a) * l1;
  const k2x = hx + Math.cos(base - a) * l1;
  const k2y = hy + Math.sin(base - a) * l1;
  if (k2y * side > ky * side) {
    kx = k2x;
    ky = k2y;
  }
  const ex = hx + Math.cos(base) * d;
  const ey = hy + Math.sin(base) * d;
  // a short tarsus that hooks back toward the body
  const ta = Math.atan2(ey - ky, ex - kx) + side * 0.5;
  const tx = ex + Math.cos(ta) * 2.4;
  const ty = ey + Math.sin(ta) * 2.4;

  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kx, ky);
  ctx.lineTo(ex, ey);
  ctx.lineTo(tx, ty);
  ctx.strokeStyle = "#040406";
  ctx.lineWidth = 1.9;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kx, ky);
  ctx.lineTo(ex, ey);
  ctx.strokeStyle = "#373744";
  ctx.lineWidth = 0.65;
  ctx.stroke();
  // glowing knee joint and a tiny band near the foot
  ctx.fillStyle = "rgba(0,229,255,0.75)";
  ctx.beginPath();
  ctx.arc(kx, ky, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,36,76,0.6)";
  ctx.beginPath();
  ctx.arc(ex, ey, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpider(ctx: CanvasRenderingContext2D, P: Paths, p: Pose) {
  const { heading: h, t } = p;
  // light from the screen's top-left, so the sheen stays put while it turns
  const lx = -0.5 * Math.cos(-h) + 0.85 * Math.sin(-h);
  const ly = -0.5 * Math.sin(-h) - 0.85 * Math.cos(-h);

  // contact shadow: further away and softer while it hangs off the page
  ctx.save();
  ctx.translate(2.2 + p.curl * 7, 3.4 + p.curl * 10);
  ctx.rotate(h);
  ctx.scale(1, 0.72);
  const sg = ctx.createRadialGradient(-3, 0, 1, -3, 0, 19);
  sg.addColorStop(0, `rgba(0,0,0,${0.55 - p.curl * 0.25})`);
  sg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(-3, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.rotate(h);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // legs
  for (const side of [-1, 1]) {
    LEGS.forEach((L, i) => {
      const group = (i + (side < 0 ? 0 : 1)) % 2;
      const ph = p.gait + group * Math.PI;
      const hx = L.hip[0];
      const hy = side * L.hip[1];
      let fx = L.foot[0] + Math.sin(ph) * 4 * p.move;
      let fy = side * (L.foot[1] - Math.max(0, Math.cos(ph)) * 2 * p.move);
      if (p.curl > 0.01) {
        // hanging: legs draw in and twitch
        const c = p.curl * 0.42;
        fx = fx + (hx - fx) * c + Math.sin(t * 9 + i * 1.3 + side) * 0.9 * p.curl;
        fy = fy + (hy - fy) * c + Math.cos(t * 7 + i) * 0.7 * p.curl;
      }
      if (p.flail > 0.01) {
        fx += Math.sin(t * 31 + i * 2.1 + side) * 3.6 * p.flail;
        fy += Math.cos(t * 27 + i * 1.7) * 3 * p.flail;
      }
      drawLeg(ctx, hx, hy, fx, fy, L.l1, L.l2, side);
    });
  }

  // abdomen
  const ag = ctx.createLinearGradient(0, -7, 0, 7);
  ag.addColorStop(0, "#1c1c28");
  ag.addColorStop(0.5, "#060609");
  ag.addColorStop(1, "#1c1c28");
  ctx.fillStyle = ag;
  ctx.fill(P.abdomen);
  ctx.save();
  ctx.clip(P.abdomen);
  const ig = ctx.createLinearGradient(-16, -7, 0, 7);
  ig.addColorStop(0, "rgba(255,36,76,0.18)");
  ig.addColorStop(0.5, "rgba(0,0,0,0)");
  ig.addColorStop(1, "rgba(0,229,255,0.18)");
  ctx.fillStyle = ig;
  ctx.fillRect(-16, -8, 17, 16);
  // folium: a row of chevrons down the back, pulsing one after another
  for (let i = 0; i < 4; i++) {
    const x = -3.2 - i * 2.8;
    const w = 3.4 - i * 0.55;
    const glow = 0.45 + 0.55 * Math.max(0, Math.sin(t * 3 - i * 0.9));
    ctx.beginPath();
    ctx.moveTo(x + 1.1, -w);
    ctx.lineTo(x - 0.5, 0);
    ctx.lineTo(x + 1.1, w);
    ctx.strokeStyle = i % 2 ? `rgba(255,36,76,${glow})` : `rgba(0,229,255,${glow})`;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  // circuit traces on the flanks
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-2.4, side * 4.3);
    ctx.lineTo(-7.5, side * 5.4);
    ctx.lineTo(-12, side * 3.8);
    ctx.strokeStyle = side < 0 ? "rgba(0,229,255,0.45)" : "rgba(255,36,76,0.45)";
    ctx.lineWidth = 0.4;
    ctx.stroke();
    ctx.fillStyle = side < 0 ? C.pulse : C.signal;
    ctx.beginPath();
    ctx.arc(-12, side * 3.8, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  const sx = -7.5 + lx * 4.5;
  const sy = ly * 4.5;
  const sh = ctx.createRadialGradient(sx, sy, 0, sx, sy, 8);
  sh.addColorStop(0, "rgba(255,255,255,0.28)");
  sh.addColorStop(0.45, "rgba(255,255,255,0.07)");
  sh.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(-16, -8, 17, 16);
  ctx.restore();
  const rg = ctx.createLinearGradient(-16, 0, 0, 0);
  rg.addColorStop(0, C.signal);
  rg.addColorStop(1, C.pulse);
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = rg;
  ctx.lineWidth = 0.65;
  ctx.stroke(P.abdomen);
  ctx.globalAlpha = 1;
  // spinnerets
  ctx.fillStyle = "#14141c";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(-15.6, side * 0.7, 0.9, 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // front group: palps, fangs, carapace, eyes (turns for peeking / looking at you)
  ctx.save();
  ctx.translate(3, 0);
  ctx.rotate(p.head);
  ctx.translate(-3, 0);

  for (const side of [-1, 1]) {
    // pedipalps; the left one cleans the fangs while grooming
    const g = side < 0 ? p.groom * (0.5 + 0.5 * Math.sin(t * 15)) : p.groom * (0.5 + 0.5 * Math.sin(t * 15 + Math.PI));
    const sway = Math.sin(t * 2.3 + side) * 0.35;
    const mx = 11.6;
    const my = side * 3.6;
    const tx = 13.6 + (11.4 - 13.6) * g;
    const ty = side * (3 + sway - (3 + sway - 1) * g);
    ctx.beginPath();
    ctx.moveTo(9.2, side * 2.4);
    ctx.lineTo(mx, my);
    ctx.lineTo(tx, ty);
    ctx.strokeStyle = "#08080c";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = "#3a3a47";
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.fillStyle = "#1e1e28";
    ctx.beginPath();
    ctx.arc(tx, ty, 0.85, 0, Math.PI * 2);
    ctx.fill();
    // chelicerae with fang tips
    ctx.fillStyle = "#101017";
    ctx.beginPath();
    ctx.ellipse(10.6, side * 1.15, 1.4, 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,36,76,0.8)";
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.moveTo(11.6, side * 1.3);
    ctx.quadraticCurveTo(12.4, side * 0.9, 12, side * 0.3);
    ctx.stroke();
  }

  const cg = ctx.createLinearGradient(0, 0, 10, 0);
  cg.addColorStop(0, "#08080c");
  cg.addColorStop(1, "#1b1b25");
  ctx.fillStyle = cg;
  ctx.fill(P.carapace);
  ctx.save();
  ctx.clip(P.carapace);
  const qx = 5 + lx * 2.6;
  const qy = ly * 2.6;
  const qg = ctx.createRadialGradient(qx, qy, 0, qx, qy, 4.4);
  qg.addColorStop(0, "rgba(255,255,255,0.3)");
  qg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = qg;
  ctx.fillRect(0, -5, 11, 10);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 0.4;
  ctx.stroke(P.carapace);
  // radial grooves from the fovea
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  for (const a of [-2.3, -1.6, 1.6, 2.3]) {
    ctx.moveTo(4.4, 0);
    ctx.lineTo(4.4 + Math.cos(a) * 3.4, Math.sin(a) * 3.4);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.beginPath();
  ctx.ellipse(4.4, 0, 0.8, 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // eight eyes: two big glowing front eyes, six small ones behind
  const blink = Math.sin(t * 0.7) > 0.985 ? 0.2 : 1;
  const eyes: [number, number, number][] = [
    [8.7, 1.15, 0.95],
    [7.9, 2.55, 0.55],
    [6.9, 1.5, 0.5],
    [6.4, 2.95, 0.45],
  ];
  for (const side of [-1, 1]) {
    eyes.forEach(([x, y, r], i) => {
      ctx.save();
      ctx.shadowColor = C.signal;
      ctx.shadowBlur = (i === 0 ? 6 : 3) * p.dpr;
      ctx.fillStyle = i === 0 ? C.signal : "#c41a3a";
      ctx.globalAlpha = blink;
      ctx.beginPath();
      ctx.arc(x, side * y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(9, side * 1.15 - 0.35, 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

// ---------- component ----------

export default function GlitchBug() {
  const on = useFx() && FX.bug.enabled;
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hit = useRef<HTMLDivElement>(null);
  const silkSvg = useRef<SVGSVGElement>(null);
  const silkLine = useRef<SVGPathElement>(null);
  const silkGlow = useRef<SVGPathElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const bubbleText = useRef<HTMLSpanElement>(null);
  const squeak = useRef<HTMLSpanElement>(null);
  const toast = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    const wr = wrap.current;
    const ht = hit.current;
    if (!on || !cv || !wr || !ht) return;
    const main = cv.getContext("2d");
    if (!main) return;

    const B = FX.bug;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const k = (B.size * (fine ? 1 : 0.85)) / UNITS;
    const S = VIEW * dpr;
    cv.width = cv.height = S;
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = c.height = S;
      return [c, c.getContext("2d")!] as const;
    };
    const [buf, bctx] = mk();
    const [red, rctx] = mk();
    const [cyan, cctx] = mk();
    const paths = makePaths();

    // --- state ---
    let mode: Mode = "hidden";
    const pos = { x: 0, y: 0 };
    let anchor: Anchor = { el: null, s: 0, fx: 0, fy: 0 };
    let sTarget = 0;
    let heading = Math.PI / 2;
    let gait = 0;
    let move = 0;
    let groom = 0;
    let head = 0;
    let flail = 0;
    let curl = 0;
    let glitch = 0;
    let alpha = 0;
    let split = 0;
    let skipping = false;
    let skipSpeed = 0;
    let fleeing = false;
    let modeStart = 0;
    let catches = 0;
    let respawnAt = 0;
    let readyAt = 0;
    let started = false;
    let idle: Idle = "rest";
    let idleUntil = 0;
    let lastSy = window.scrollY;
    let vel = 0;
    let scrollDir = 1;
    let lastScrollAt = -1e9;
    let wasScrolling = false;
    let lastRetarget = 0;
    let scareUntil = 0;
    let last = performance.now();
    let frame = 0;
    const timers: number[] = [];

    // the thread it hangs from, and the dragline it leaves behind
    const dg = { ax: 0, ay: 0, len: 0, lenV: 0, th: 0, thV: 0, home: null as Anchor | null, zipUntil: 0, lastLand: 0 };
    const silk = { ax: 0, ay: 0, alpha: 0, grow: 1, attached: false };

    const ptr = { x: -999, y: -999, vx: 0, vy: 0, at: 0, over: null as HTMLElement | null, overSince: 0 };
    const bub = { shown: false, text: "", typed: 0, until: 0, forEl: null as HTMLElement | null, hover: false };

    const ready = () => {
      const d = document.documentElement;
      return d.style.overflow !== "hidden" && !d.hasAttribute("data-rebuild");
    };
    const band = (a: number, b: number) => [window.scrollY + window.innerHeight * a, window.scrollY + window.innerHeight * b] as const;

    const setText = (el: HTMLElement | null, text: string) => {
      if (el && el.textContent !== text) el.textContent = text;
    };

    function showBubble(hover: boolean, now: number) {
      if (!anchor.el && hover) return;
      const msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)](labelOf(anchor.el));
      bub.shown = true;
      bub.text = msg;
      bub.typed = 0;
      bub.hover = hover;
      bub.until = hover ? Infinity : now + B.bubbleFor;
      bub.forEl = anchor.el;
      setText(bubbleText.current, "");
      bubble.current?.setAttribute("data-show", "");
    }
    function hideBubble() {
      if (!bub.shown) return;
      bub.shown = false;
      bubble.current?.removeAttribute("data-show");
    }

    // Hang from (ax, ay). The spider stays where it is; the thread is measured to it.
    function startDangle(ax: number, ay: number, home: Anchor | null, now: number) {
      const dx = pos.x - ax;
      const dy = pos.y - ay;
      dg.ax = ax;
      dg.ay = ay;
      dg.home = home;
      dg.len = Math.max(1, Math.hypot(dx, dy));
      dg.lenV = 0;
      dg.th = clamp(Math.atan2(dx, Math.max(1, dy)), -1.1, 1.1);
      dg.thV = rand(-0.5, 0.5);
      dg.zipUntil = 0;
      dg.lastLand = now;
      silk.ax = ax;
      silk.ay = ay;
      silk.attached = true;
      silk.alpha = 1;
      silk.grow = dg.len > 30 ? 0 : 1; // a cast line shoots out to its anchor
      mode = "dangle";
      modeStart = now;
      skipping = fleeing = false;
      hideBubble();
    }

    // Scrolling down: let go of the perch and lower itself from where it stands.
    function dangleDown(now: number) {
      startDangle(pos.x, pos.y, anchor.el ? { ...anchor } : null, now);
    }

    // Scrolling up: cast a line to a perch above, or to the top of the screen.
    function dangleUp(now: number) {
      const [top, bot] = band(0.04, 0.4);
      const next = pickPerch(pos, top, bot, { dir: -1, exclude: anchor.el });
      const p = next.el ? pointOf(next) : null;
      if (p && p.y < pos.y - 30) startDangle(p.x, p.y, next, now);
      else startDangle(pos.x, window.scrollY - 40, null, now);
    }

    // Drop in from the top of the screen over a perch near the middle.
    function dropIn(now: number) {
      const [top, bot] = band(0.25, 0.75);
      const vw = window.innerWidth;
      const next = pickPerch({ x: window.scrollX + vw * rand(0.25, 0.75), y: (top + bot) / 2 }, top, bot);
      const p = next.el ? pointOf(next) : null;
      const x = clamp(p ? p.x : window.scrollX + vw * rand(0.25, 0.75), window.scrollX + 40, window.scrollX + vw - 40);
      pos.x = x;
      pos.y = window.scrollY - 24;
      anchor = { el: null, s: 0, fx: x, fy: pos.y };
      heading = Math.PI / 2;
      startDangle(x, window.scrollY - 30, null, now);
      silk.grow = 1;
      dg.lenV = 600;
      glitch = 1;
    }

    function spawn(now: number) {
      catches = 0;
      alpha = 0;
      idle = "groom";
      idleUntil = now + 2200;
      dropIn(now);
    }

    function travelTo(a: Anchor, opts: { flee?: boolean } = {}) {
      anchor = a;
      mode = "travel";
      fleeing = !!opts.flee;
      skipping = false;
      silk.attached = false; // the dragline stays behind and fades
      hideBubble();
    }

    function flee(now: number) {
      scareUntil = now + 1400;
      const [top, bot] = band(0.12, 0.88);
      const avoid = { x: ptr.x + window.scrollX, y: ptr.y + window.scrollY };
      const next = pickPerch(pos, top, bot, { avoid, exclude: anchor.el, minDist: 140 });
      if (!next.el && anchor.el && mode === "perched") {
        // nowhere else to go: run to the far side of this perch
        const r = rectOf(anchor.el);
        if (r) {
          sTarget = anchor.s + perim(r) / 2;
          fleeing = true;
          return;
        }
      }
      travelTo(next, { flee: true });
    }

    function settleToCorner() {
      if (!anchor.el) return;
      const r = rectOf(anchor.el);
      if (!r) return;
      const P = perim(r);
      const top = window.scrollY + 40;
      const bot = window.scrollY + window.innerHeight - 40;
      let best = anchor.s;
      let bestD = Infinity;
      for (const c of [0, r.w, r.w + r.h, 2 * r.w + r.h]) {
        const p = onPerim(r, c);
        if (p.y < top || p.y > bot) continue;
        const d = Math.abs(perimDelta(P, anchor.s, c));
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      sTarget = best;
    }

    function nextIdle(now: number) {
      const roll = Math.random();
      idle = roll < 0.4 ? "walk" : roll < 0.65 ? "groom" : roll < 0.8 ? "peek" : "rest";
      if (idle === "walk") {
        const r = anchor.el ? rectOf(anchor.el) : null;
        if (!r) idle = "rest";
        else {
          const top = window.scrollY + 30;
          const bot = window.scrollY + window.innerHeight - 30;
          let dir = Math.random() < 0.5 ? -1 : 1;
          const dist = rand(50, 170);
          let target = anchor.s + dir * dist;
          let p = onPerim(r, target);
          if (p.y < top || p.y > bot) {
            dir = -dir;
            target = anchor.s + dir * dist;
            p = onPerim(r, target);
          }
          if (p.y < top || p.y > bot) idle = "rest";
          else sTarget = target;
        }
      }
      idleUntil =
        now +
        (idle === "walk" ? 9000 : idle === "groom" ? rand(1600, 2600) : idle === "peek" ? rand(1400, 2200) : rand(900, 2000));
    }

    function onCatch(e: PointerEvent) {
      e.preventDefault();
      e.stopPropagation();
      if (mode !== "perched" && mode !== "travel" && mode !== "dangle") return;
      const now = performance.now();
      catches++;
      hideBubble();
      mode = "split";
      modeStart = now;
      glitch = 1;
      const el = squeak.current;
      if (el) {
        const x = pos.x - window.scrollX;
        const y = pos.y - window.scrollY - 16;
        el.textContent = ["squeak!", "eek!", "hey!", "ow!"][Math.floor(Math.random() * 4)];
        el.animate(
          [
            { transform: `translate(${x}px, ${y}px) translate(-50%, -100%) scale(0.6)`, opacity: 0 },
            { transform: `translate(${x}px, ${y - 10}px) translate(-50%, -100%) scale(1)`, opacity: 1, offset: 0.2 },
            { transform: `translate(${x}px, ${y - 36}px) translate(-50%, -100%) scale(1)`, opacity: 0 },
          ],
          { duration: 800, easing: "cubic-bezier(.2,.7,.3,1)" },
        );
      }
    }
    const stopClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    function showToast() {
      const el = toast.current;
      if (!el) return;
      el.textContent = "BUG FIXED ✓";
      el.setAttribute("data-show", "");
      timers.push(window.setTimeout(() => el.removeAttribute("data-show"), 2600));
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const now = performance.now();
      const dt = Math.max(1, now - ptr.at) / 1000;
      if (now - ptr.at < 100) {
        ptr.vx = ptr.vx * 0.5 + ((e.clientX - ptr.x) / dt) * 0.5;
        ptr.vy = ptr.vy * 0.5 + ((e.clientY - ptr.y) / dt) * 0.5;
      } else ptr.vx = ptr.vy = 0;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.at = now;
      const over = (e.target as Element | null)?.closest?.<HTMLElement>("[data-bug-perch]") ?? null;
      if (over !== ptr.over) {
        ptr.over = over;
        ptr.overSince = now;
      }
    };

    // --- render: spider into a buffer, then RGB fringes, slices and split copies ---
    function render(now: number) {
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, S, S);
      bctx.setTransform(dpr * k, 0, 0, dpr * k, HALF * dpr, HALF * dpr);
      drawSpider(bctx, paths, { heading, gait, move, t: now / 1000, groom, flail, head, curl, dpr });

      for (const [c, color] of [
        [rctx, C.signal],
        [cctx, C.pulse],
      ] as const) {
        c.globalCompositeOperation = "source-over";
        c.clearRect(0, 0, S, S);
        c.drawImage(buf, 0, 0);
        c.globalCompositeOperation = "source-in";
        c.fillStyle = color;
        c.fillRect(0, 0, S, S);
        c.globalCompositeOperation = "source-over";
      }

      const m = main!;
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.clearRect(0, 0, S, S);
      const fringe = (0.7 + glitch * 5) * dpr;
      const jitter = glitch > 0.08 ? (Math.random() - 0.5) * glitch * 4 * dpr : 0;
      const px = -Math.sin(heading) * split * dpr;
      const py = Math.cos(heading) * split * dpr;
      const sf = split / 16;
      m.globalAlpha = alpha * (0.7 + sf * 0.3);
      m.drawImage(red, -fringe + px + jitter, py);
      m.drawImage(cyan, fringe - px - jitter, -py);
      m.globalAlpha = alpha * (1 - sf * 0.85);
      if (glitch > 0.08) {
        const n = 8;
        const hgt = S / n;
        for (let i = 0; i < n; i++) {
          const off = Math.random() < 0.55 ? (Math.random() - 0.5) * glitch * 18 * dpr : 0;
          m.drawImage(buf, 0, i * hgt, S, hgt, off, i * hgt, S, hgt);
        }
      } else m.drawImage(buf, 0, 0);
      m.globalAlpha = 1;
    }

    function drawSilk(sxv: number, sy: number, show: boolean) {
      const svg = silkSvg.current;
      if (!svg) return;
      if (!show || silk.alpha < 0.01) {
        svg.style.opacity = "0";
        return;
      }
      // silk leaves from the spinnerets at the back of the abdomen
      const ex = pos.x - Math.cos(heading) * SPINNERET * k - sxv;
      const ey = pos.y - Math.sin(heading) * SPINNERET * k - sy;
      const axs = silk.ax - sxv;
      const ays = silk.ay - sy;
      const x0 = ex + (axs - ex) * silk.grow;
      const y0 = ey + (ays - ey) * silk.grow;
      const bow = mode === "dangle" ? -dg.thV * Math.min(dg.len, 600) * 0.08 : 0;
      const d = `M${x0.toFixed(1)},${y0.toFixed(1)} Q${((x0 + ex) / 2 + bow).toFixed(1)},${((y0 + ey) / 2).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
      silkLine.current?.setAttribute("d", d);
      silkGlow.current?.setAttribute("d", d);
      svg.style.opacity = String(silk.alpha * alpha);
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const sxv = window.scrollX;
      const sy = window.scrollY;
      const vh = window.innerHeight;
      const vw = window.innerWidth;

      // scroll tracking
      const dy = sy - lastSy;
      const jumped = Math.abs(dy) > vh * 1.1;
      if (Math.abs(dy) > 0.5) {
        lastScrollAt = now;
        scrollDir = Math.sign(dy);
      }
      if (dt > 0) vel += ((jumped ? 0 : dy / dt) - vel) * 0.25;
      lastSy = sy;
      const scrolling = now - lastScrollAt < B.settleAfter;

      // start once the boot intro and swarm are done
      if (!started) {
        if (ready()) {
          readyAt ||= now;
          if (now - readyAt > B.startDelay) {
            started = true;
            spawn(now);
          }
        }
        wr!.style.visibility = "hidden";
        return;
      }

      // portal jump: a fresh thread from the top of the new scene
      if (jumped && mode !== "hidden" && mode !== "fixing") {
        dropIn(now);
        hideBubble();
      }

      let moved = 0;
      let wantHeading: number | null = null;
      const speedBase = scrolling ? B.walk * 2.5 + Math.abs(vel) * B.follow : B.walk * 2.2;

      // ---- modes ----
      if (mode === "hidden") {
        if (respawnAt && now > respawnAt && ready()) {
          respawnAt = 0;
          spawn(now);
        }
      } else if (mode === "split") {
        const pr = (now - modeStart) / 520;
        split = Math.sin(clamp(pr, 0, 1) * Math.PI) * 16;
        flail = 0.7;
        glitch = Math.max(glitch, 0.6);
        if (pr >= 1) {
          split = 0;
          if (catches >= B.catches) {
            mode = "fixing";
            modeStart = now;
            silk.attached = false;
            showToast();
          } else {
            mode = "travel";
            flee(now);
          }
        }
      } else if (mode === "fixing") {
        glitch = 1;
        if (now - modeStart > 650) {
          mode = "hidden";
          catches = 0;
          respawnAt = now + B.respawn;
        }
      } else if (mode === "dangle") {
        const zip = now < dg.zipUntil;
        const target = zip ? B.minThread : Math.max(B.minThread, sy + vh * B.hangAt - dg.ay);
        const kS = zip ? B.spring * 3 : B.spring;
        const prevV = dg.lenV;
        dg.lenV += ((target - dg.len) * kS - dg.lenV * B.damping) * dt;
        dg.len = Math.max(2, dg.len + dg.lenV * dt);
        // never let it leave the screen on a fast scroll
        const yScr = dg.ay + Math.cos(dg.th) * dg.len - sy;
        if (yScr < vh * 0.06 && dg.ay - sy < vh * 0.06) {
          dg.len += vh * 0.06 - yScr;
          dg.lenV = Math.max(0, dg.lenV);
        } else if (yScr > vh * 0.94) {
          dg.len = Math.max(2, dg.len - (yScr - vh * 0.94));
          dg.lenV = Math.min(0, dg.lenV);
        }
        // pendulum swing, nudged by jerks on the line and a faint breeze
        const jerk = dg.lenV - prevV;
        dg.thV += (-(B.swing / Math.max(dg.len, 30)) * Math.sin(dg.th) - dg.thV * 0.7) * dt;
        // kicks are scaled by thread length so a long line doesn't fling it far
        const reach = Math.min(1, 140 / Math.max(dg.len, 1));
        dg.thV += Math.abs(jerk) * 0.0004 * reach * (dg.th === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dg.th));
        dg.thV += Math.sin(t * 0.8) * 0.06 * reach * dt;
        dg.th += dg.thV * dt;
        // limit the swing in pixels, and keep it inside the screen's left and right edges
        const margin = (B.size * k) / 2 + 12;
        const swingPx = Math.min(B.maxSwing, dg.len);
        const lo = Math.max(-swingPx, sxv + margin - dg.ax);
        const hi = Math.min(swingPx, sxv + vw - margin - dg.ax);
        const off = Math.sin(clamp(dg.th, -1.1, 1.1)) * dg.len;
        const offC = lo <= hi ? clamp(off, lo, hi) : (lo + hi) / 2;
        if (offC !== off || Math.abs(dg.th) > 1.1) {
          dg.th = Math.asin(clamp(offC / Math.max(dg.len, 1), -1, 1));
          dg.thV *= -0.25; // bounce softly off the limit
        }
        const nx = dg.ax + Math.sin(dg.th) * dg.len;
        const ny = dg.ay + Math.cos(dg.th) * dg.len;
        pos.x = nx;
        pos.y = ny;
        if (dg.lenV < -20) moved = Math.abs(dg.lenV) * dt * 0.6; // legs climb the thread
        wantHeading = Math.atan2(ny - dg.ay, nx - dg.ax); // head down, silk up
        silk.grow = Math.min(1, silk.grow + dt * 7);

        if (!zip && dg.home && target <= B.minThread + 1 && dg.len < B.minThread + 4) {
          // climbed all the way back: step onto the perch it hangs from
          travelTo(dg.home);
        } else if (!scrolling && now - lastScrollAt > B.landAfter && now - dg.lastLand > 400 && Math.abs(dg.lenV) < 60) {
          // scrolling stopped: swing over onto something nearby
          dg.lastLand = now;
          const [top, bot] = band(0.1, 0.92);
          const next = pickPerch(pos, top, bot);
          const p = next.el ? pointOf(next) : null;
          if (p && Math.hypot(p.x - pos.x, p.y - pos.y) < vh * 0.55) travelTo(next);
        }
      } else if (mode === "travel") {
        let p = pointOf(anchor);
        if (!p) {
          const [top, bot] = band(0.15, 0.85);
          anchor = pickPerch(pos, top, bot, { dir: scrollDir });
          p = pointOf(anchor)!;
        }
        // the page moved the destination away: go by silk instead
        if (scrolling && !fleeing && now - lastRetarget > 200) {
          lastRetarget = now;
          const [top, bot] = band(0.15, 0.85);
          if (p.y < top) dangleUp(now);
          else if (p.y > bot) dangleDown(now);
        }
      }

      if (mode === "travel") {
        const p = pointOf(anchor) ?? { x: pos.x, y: pos.y, tx: 1, ty: 0 };
        const dx = p.x - pos.x;
        const dyy = p.y - pos.y;
        const dist = Math.hypot(dx, dyy);
        const onScreenY = pos.y - sy;
        if (!skipping && (dist > vh * B.skipAt || onScreenY < -60 || onScreenY > vh + 60)) {
          skipping = true;
          skipSpeed = dist / 0.24;
        }
        const speed = skipping ? Math.max(skipSpeed, speedBase) : fleeing ? B.flee : Math.min(B.maxSpeed, speedBase);
        if (skipping) glitch = Math.max(glitch, 0.9);
        const step = speed * dt;
        if (dist <= step || dist < 0.5) {
          pos.x = p.x;
          pos.y = p.y;
          moved = dist;
          mode = "perched";
          sTarget = anchor.s;
          if (skipping) glitch = 0.6;
          skipping = fleeing = false;
          if (!scrolling) settleToCorner();
          idle = "rest";
          idleUntil = now + rand(600, 1400);
          if (!fine && !scrolling && Math.random() < 0.3) showBubble(false, now);
        } else {
          pos.x += (dx / dist) * step;
          pos.y += (dyy / dist) * step;
          moved = step;
          wantHeading = Math.atan2(dyy, dx);
        }
      }

      if (mode === "perched") {
        const [top, bot] = band(0.16, 0.84);
        const r = anchor.el ? rectOf(anchor.el) : null;
        let go: "down" | "up" | null = null;
        if (anchor.el && !r) go = "down";
        else if (!anchor.el) {
          if (scrolling) go = anchor.fy < top ? "down" : anchor.fy > bot ? "up" : null;
          else if (now - lastRetarget > 1500) {
            // on bare page: look for a real perch now and then
            lastRetarget = now;
            const [t2, b2] = band(0.1, 0.9);
            const next = pickPerch(pos, t2, b2);
            if (next.el) travelTo(next);
          }
        } else if (r && scrolling) {
          if (r.y + r.h < top) go = "down";
          else if (r.y > bot) go = "up";
          else {
            // crawl along the border to stay in view
            const p = onPerim(r, sTarget);
            if (p.y < top || p.y > bot) {
              const yy = clamp(p.y, Math.max(top, r.y), Math.min(bot, r.y + r.h));
              sTarget = p.x - r.x < r.w / 2 ? 2 * r.w + r.h + (r.y + r.h - yy) : r.w + (yy - r.y);
            }
          }
        }

        if (go === "down") dangleDown(now);
        else if (go === "up") dangleUp(now);
        else if (mode === "perched" && r && anchor.el) {
          if (!scrolling && wasScrolling) {
            settleToCorner();
            idle = "rest";
            idleUntil = now + rand(500, 1200);
          }
          // idle life
          if (!scrolling && now - lastScrollAt > B.idleAfter) {
            if (idle === "walk" && Math.abs(perimDelta(perim(r), anchor.s, sTarget)) < 0.5) idleUntil = Math.min(idleUntil, now);
            if (now > idleUntil) nextIdle(now);
          }
          const P = perim(r);
          const d = perimDelta(P, anchor.s, sTarget);
          const speed = fleeing ? B.flee : idle === "walk" && !scrolling ? B.walk : Math.min(B.maxSpeed, speedBase);
          const step = Math.min(Math.abs(d), speed * dt);
          if (step > 0.01) {
            anchor.s += Math.sign(d) * step;
            moved = step;
          } else if (fleeing) fleeing = false;
          const p = onPerim(r, anchor.s);
          pos.x = p.x;
          pos.y = p.y;
          if (step > 0.01) wantHeading = Math.atan2(p.ty * Math.sign(d), p.tx * Math.sign(d));
          else {
            // resting: line up with the edge, whichever way is closer
            const a = Math.atan2(p.ty, p.tx);
            wantHeading = Math.abs(wrapAngle(a - heading)) < Math.PI / 2 ? a : a + Math.PI;
          }
        }
      }
      wasScrolling = scrolling;

      // scared by a fast cursor coming at it
      if (fine && (mode === "perched" || mode === "travel" || mode === "dangle") && !fleeing && now > scareUntil && now - ptr.at < 90) {
        const bx = pos.x - sxv - ptr.x;
        const by = pos.y - sy - ptr.y;
        const d = Math.hypot(bx, by);
        const sp = Math.hypot(ptr.vx, ptr.vy);
        if (d < 120 && sp > B.scareSpeed && ptr.vx * bx + ptr.vy * by > 0) {
          if (mode === "dangle") {
            dg.zipUntil = now + 1100; // zips up its thread, then lowers back down
            scareUntil = now + 1800;
          } else flee(now);
        }
      }

      // talk when you hover the thing it sits on
      const hovering = fine && mode === "perched" && !!anchor.el && ptr.over === anchor.el && now - ptr.at < 4000;
      if (hovering && !bub.shown && bub.forEl !== anchor.el && now - ptr.overSince > B.hoverDelay) showBubble(true, now);
      if (!hovering && bub.hover) {
        hideBubble();
        if (ptr.over !== bub.forEl) bub.forEl = null;
      }
      if (!fine && bub.shown && now > bub.until) hideBubble();
      if (bub.forEl && ptr.over !== bub.forEl && !bub.shown) bub.forEl = null;

      // ---- body animation ----
      if (wantHeading !== null) heading += wrapAngle(wantHeading - heading) * Math.min(1, dt * (skipping ? 30 : mode === "dangle" ? 8 : 12));
      gait += (moved / (10 * k)) * Math.PI;
      move += ((dt > 0 && moved / dt > 4 ? 1 : 0) - move) * Math.min(1, dt * 12);
      const groomOn = mode === "perched" && !scrolling && idle === "groom" && !bub.shown;
      groom += ((groomOn ? 1 : 0) - groom) * Math.min(1, dt * 6);
      curl += ((mode === "dangle" || (mode === "split" && silk.attached) ? 1 : 0) - curl) * Math.min(1, dt * 6);
      let headTarget = Math.sin(t * 0.9) * 0.05;
      if (bub.shown && bub.hover) {
        const a = Math.atan2(ptr.y - (pos.y - sy), ptr.x - (pos.x - sxv));
        headTarget = clamp(wrapAngle(a - heading), -0.45, 0.45);
      } else if (mode === "perched" && idle === "peek" && !scrolling) headTarget = Math.sin(t * 1.7) * 0.35;
      head += (headTarget - head) * Math.min(1, dt * 8);
      if (mode !== "split") flail = Math.max(0, flail - dt * 4);
      glitch = Math.max(skipping || mode === "fixing" ? 0.9 : 0, glitch - dt * 2.4);
      const alphaTarget = mode === "hidden" || mode === "fixing" ? 0 : 1;
      alpha += (alphaTarget - alpha) * Math.min(1, dt * (mode === "fixing" ? 5 : 4));
      if (!silk.attached) silk.alpha = Math.max(0, silk.alpha - dt * 1.4);

      // ---- place and paint ----
      const dialogOpen = !!document.querySelector("dialog[open]");
      const visible = alpha > 0.01 && !dialogOpen;
      const x = pos.x - sxv;
      const y = pos.y - sy;
      const onScreen = x > -HALF && x < vw + HALF && y > -HALF && y < vh + HALF;
      wr!.style.visibility = visible && onScreen ? "visible" : "hidden";
      ht!.style.pointerEvents = visible && onScreen && (mode === "perched" || mode === "travel" || mode === "dangle") ? "auto" : "none";
      if (visible && onScreen) {
        wr!.style.transform = `translate3d(${x - HALF}px, ${y - HALF}px, 0)`;
        render(now);
      }
      drawSilk(sxv, sy, visible);

      // bubble follows the spider, typing as it goes
      const bel = bubble.current;
      if (bel && bub.shown) {
        if (dialogOpen || !onScreen) hideBubble();
        bub.typed = Math.min(bub.text.length, bub.typed + dt * 48);
        setText(bubbleText.current, bub.text.slice(0, Math.floor(bub.typed)));
        const w = bel.offsetWidth;
        const h = bel.offsetHeight;
        const bx = clamp(x - w / 2, 8, vw - w - 8);
        const by = Math.max(8, y - h - 22 * k);
        bel.style.transform = `translate3d(${bx}px, ${by}px, 0)`;
      }
    }

    ht.addEventListener("pointerdown", onCatch);
    ht.addEventListener("click", stopClick);
    window.addEventListener("pointermove", onMove, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach((id) => window.clearTimeout(id));
      ht.removeEventListener("pointerdown", onCatch);
      ht.removeEventListener("click", stopClick);
      window.removeEventListener("pointermove", onMove);
    };
  }, [on]);

  if (!on) return null;

  return (
    <>
      <svg ref={silkSvg} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[84] size-full opacity-0">
        <path ref={silkGlow} fill="none" stroke="#00e5ff" strokeOpacity={0.18} strokeWidth={3} strokeLinecap="round" />
        <path ref={silkLine} fill="none" stroke="#f5f5f5" strokeOpacity={0.7} strokeWidth={0.8} strokeLinecap="round" />
      </svg>
      <div
        ref={wrap}
        aria-hidden="true"
        className="pointer-events-none invisible fixed left-0 top-0 z-[85] size-[200px] will-change-transform"
      >
        <canvas ref={canvas} className="absolute inset-0 size-full" />
        <div ref={hit} data-cursor="catch" className="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full" />
      </div>
      <div
        ref={bubble}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[86] max-w-[min(280px,80vw)] border border-pulse/40 bg-void/90 px-3 py-2 font-mono text-[11px] leading-snug tracking-[0.06em] text-ink opacity-0 shadow-[0_0_24px_rgba(0,229,255,0.12)] backdrop-blur-sm transition-opacity duration-200 data-[show]:opacity-100"
      >
        <span className="text-pulse">{"> "}</span>
        <span ref={bubbleText} />
        <span className="ml-0.5 inline-block animate-blink text-pulse">_</span>
      </div>
      <span
        ref={squeak}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[86] font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-signal opacity-0"
      />
      <div
        ref={toast}
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-8 left-1/2 z-[86] -translate-x-1/2 translate-y-3 border border-pulse/50 bg-void/90 px-5 py-3 font-mono text-xs tracking-[0.16em] text-pulse opacity-0 shadow-[0_0_30px_rgba(0,229,255,0.18)] transition-[opacity,translate] duration-300 data-[show]:translate-y-0 data-[show]:opacity-100"
      />
    </>
  );
}
