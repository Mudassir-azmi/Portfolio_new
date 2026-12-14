"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type Ref,
} from "react";
import { useFx } from "@/components/reality/reality";
import { FX } from "@/lib/effects-config";

const GLYPHS = "!<>-_\\/[]{}=+*^?#%&$01";

export type GlitchHandle = { burst: () => void };

type Props = {
  ref?: Ref<GlitchHandle>; // call ref.current.burst() to trigger from a parent
  lines: string[];
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  burstEvery?: number; // ms between automatic bursts (0 = never)
  hoverBurst?: boolean;
  scramble?: boolean; // swap characters during a burst
  split?: number; // px of resting RGB separation
  id?: string;
  "data-scene-focus"?: string;
  "data-displace"?: string;
  "data-bug-perch"?: string;
  "data-bug-label"?: string;
};

// Text with red/cyan channel layers that follow the pointer (via --px/--py from
// a PointerField) and break into slices in short bursts. Glitch mode only;
// automatic bursts pause while the text is off screen.
export default function GlitchText({
  lines,
  as: Tag = "span",
  className = "",
  style,
  burstEvery = 0,
  hoverBurst = true,
  scramble = true,
  split = 4,
  ref,
  ...rest
}: Props) {
  const glitch = useFx();
  const [burst, setBurst] = useState(false);
  const [shown, setShown] = useState(lines);
  const [onScreen, setOnScreen] = useState(false);
  const timers = useRef<number[]>([]);
  const el = useRef<HTMLElement>(null);

  const fire = useCallback(() => {
    if (!glitch || document.hidden) return;
    setBurst(true);
    if (scramble) {
      let step = 0;
      const id = window.setInterval(() => {
        step++;
        setShown(
          lines.map((line) =>
            line
              .split("")
              .map((ch) => (ch !== " " && Math.random() < 0.35 - step * 0.05 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ch))
              .join(""),
          ),
        );
        if (step >= FX.glitch.scrambleSteps) {
          window.clearInterval(id);
          setShown(lines);
        }
      }, FX.glitch.scrambleTick);
      timers.current.push(id);
    }
    timers.current.push(window.setTimeout(() => setBurst(false), FX.glitch.burstLength));
  }, [glitch, lines, scramble]);

  useImperativeHandle(ref, () => ({ burst: fire }), [fire]);

  useEffect(() => {
    const node = el.current;
    if (!node || !burstEvery || !glitch) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(node);
    return () => io.disconnect();
  }, [burstEvery, glitch]);

  useEffect(() => {
    if (!burstEvery || !glitch || !onScreen) return;
    let id = 0;
    const loop = () => {
      id = window.setTimeout(() => {
        fire();
        loop();
      }, burstEvery * (0.7 + Math.random() * 0.6));
    };
    loop();
    return () => window.clearTimeout(id);
  }, [burstEvery, glitch, onScreen, fire]);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
  }, []);

  const text = glitch ? shown : lines;
  const kick = burst ? split * 2.5 : 0;
  const body = text.map((l, i) => (
    <span key={i} className="block">
      {l}
    </span>
  ));

  return (
    <Tag {...rest} ref={el} className={`relative ${className}`} style={style} onPointerEnter={hoverBurst ? fire : undefined}>
      <span className="sr-only">{lines.join(" ")}</span>
      <span aria-hidden="true" className="relative block">
        <span
          className={`absolute inset-0 text-signal mix-blend-screen transition-opacity duration-500 clean:opacity-0 ${burst ? "animate-slice" : ""}`}
          style={{ transform: `translate(calc(var(--px, 0) * -16px - ${split + kick}px), calc(var(--py, 0) * 5px))` }}
        >
          {body}
        </span>
        <span
          className={`absolute inset-0 text-pulse mix-blend-screen transition-opacity duration-500 clean:opacity-0 ${burst ? "animate-slice [animation-delay:60ms]" : ""}`}
          style={{ transform: `translate(calc(var(--px, 0) * 16px + ${split + kick}px), calc(var(--py, 0) * -5px))` }}
        >
          {body}
        </span>
        <span className="relative block">{body}</span>
      </span>
    </Tag>
  );
}
