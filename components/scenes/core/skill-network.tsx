"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import PointerField from "@/components/effects/pointer-field";
import { useFx } from "@/components/reality/reality";
import type { Graph, GroupNode, SkillNode } from "./graph";

type Focus = { kind: "group"; node: GroupNode } | { kind: "skill"; node: SkillNode } | null;

const activate = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
};

export default function SkillNetwork({ graph, initials }: { graph: Graph; initials: string }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const fx = useFx();

  // Pause the SVG's own animations (pulses, particles) off screen and when effects are off.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    if (!fx) {
      el.pauseAnimations();
      return;
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.unpauseAnimations() : el.pauseAnimations()));
    io.observe(el);
    return () => io.disconnect();
  }, [fx]);

  const byId = useMemo(() => {
    const m = new Map<string, Focus>();
    graph.groups.forEach((g) => m.set(g.id, { kind: "group", node: g }));
    graph.skills.forEach((s) => m.set(s.id, { kind: "skill", node: s }));
    return m;
  }, [graph]);

  const focus = byId.get(selected ?? hover ?? "") ?? null;
  const toggle = (id: string) => setSelected((cur) => (cur === id ? null : id));

  // Which nodes and edges light up for the current focus.
  const lit = new Set<string>();
  const related = new Set<string>();
  if (focus?.kind === "skill") {
    lit.add(focus.node.id).add(`g${focus.node.group}`);
    focus.node.related.forEach((r) => related.add(r));
  } else if (focus?.kind === "group") {
    lit.add(focus.node.id);
    focus.node.skills.forEach((s) => lit.add(s));
  }
  const dim = focus !== null;

  const { cx, cy } = graph;
  const skillById = new Map(graph.skills.map((s) => [s.id, s]));

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* network (tablet and up) */}
      <PointerField className="relative hidden md:block lg:col-span-8">
        <svg ref={svg} viewBox={`0 0 ${graph.width} ${graph.height}`} className="h-auto w-full overflow-visible" role="group" aria-label="Skills network">
          <g style={{ transform: "translate(calc(var(--px, 0) * -14px), calc(var(--py, 0) * -10px))" }}>
            {/* co-usage links between skills */}
            {graph.links.map(([a, b]) => {
              const A = skillById.get(a)!;
              const B = skillById.get(b)!;
              const on = focus?.kind === "skill" && (focus.node.id === a || focus.node.id === b);
              return (
                <path
                  key={`${a}-${b}`}
                  d={`M${A.x},${A.y} Q${cx + (A.x + B.x - 2 * cx) * 0.15},${cy + (A.y + B.y - 2 * cy) * 0.15} ${B.x},${B.y}`}
                  fill="none"
                  strokeWidth={on ? 1.4 : 0.6}
                  strokeDasharray={on ? "4 6" : "2 6"}
                  className={`transition-[stroke,opacity] duration-300 ${on ? "animate-dash stroke-pulse clean:animate-none" : "stroke-line"} ${dim && !on ? "opacity-30" : ""}`}
                />
              );
            })}
            {/* core → group → skill */}
            {graph.groups.map((g) => {
              const groupOn = lit.has(g.id);
              return (
                <g key={g.id}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={g.x}
                    y2={g.y}
                    strokeWidth={groupOn ? 1.6 : 1}
                    strokeDasharray={groupOn ? "4 6" : undefined}
                    className={`transition-[stroke] duration-300 ${groupOn ? "animate-dash stroke-signal clean:animate-none clean:stroke-ink" : "stroke-line"}`}
                  />
                  {g.skills.map((sid) => {
                    const s = skillById.get(sid)!;
                    const on = lit.has(sid) && groupOn;
                    return (
                      <line
                        key={sid}
                        x1={g.x}
                        y1={g.y}
                        x2={s.x}
                        y2={s.y}
                        strokeWidth={on ? 1.2 : 0.8}
                        className={`transition-[stroke,opacity] duration-300 ${on ? "stroke-signal/80 clean:stroke-ink" : "stroke-line"} ${dim && !on && !related.has(sid) ? "opacity-40" : ""}`}
                      />
                    );
                  })}
                  {/* signal particle travelling core → group (Glitch mode) */}
                  <circle r="2" className="fill-pulse clean:hidden">
                    <animateMotion dur={`${2.4 + g.index * 0.35}s`} repeatCount="indefinite" path={`M${cx},${cy} L${g.x},${g.y}`} />
                  </circle>
                </g>
              );
            })}
          </g>

          <g style={{ transform: "translate(calc(var(--px, 0) * 10px), calc(var(--py, 0) * 8px))" }}>
            {/* core */}
            <g aria-hidden="true">
              <circle cx={cx} cy={cy} r="46" className="fill-none stroke-signal/30 clean:stroke-line">
                <animate attributeName="r" values="40;58;40" dur="3.2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.8;0;0.8" dur="3.2s" repeatCount="indefinite" />
              </circle>
              <circle cx={cx} cy={cy} r="38" className="fill-void stroke-signal clean:stroke-ink" strokeWidth="1.5" />
              <text x={cx} y={cy + 7} textAnchor="middle" className="fill-ink font-display text-[22px] font-bold">
                {initials}
              </text>
              <text x={cx} y={cy + 62} textAnchor="middle" className="fill-dim font-mono text-[11px] tracking-[0.14em]">
                CORE
              </text>
            </g>

            {/* groups */}
            {graph.groups.map((g) => {
              const on = lit.has(g.id);
              const isSel = selected === g.id;
              return (
                <g
                  key={g.id}
                  role="button"
                  data-cursor="select"
                  tabIndex={0}
                  aria-pressed={isSel}
                  aria-label={`${g.name}: ${g.skills.length} skills`}
                  onClick={() => toggle(g.id)}
                  onKeyDown={activate(() => toggle(g.id))}
                  onPointerEnter={() => setHover(g.id)}
                  onPointerLeave={() => setHover(null)}
                  className="group cursor-pointer outline-none"
                >
                  <circle cx={g.x} cy={g.y} r="22" className="fill-transparent stroke-pulse opacity-0 group-focus-visible:opacity-100" strokeWidth="1.5" />
                  <circle
                    cx={g.x}
                    cy={g.y}
                    r={on ? 11 : 9}
                    strokeWidth="1.5"
                    className={`transition-all duration-300 ${on ? "fill-signal stroke-signal clean:fill-ink clean:stroke-ink" : "fill-void stroke-ink"}`}
                  />
                  <text
                    x={g.x}
                    y={g.y + 30}
                    textAnchor="middle"
                    className={`font-mono text-[12px] uppercase tracking-[0.1em] transition-colors ${on ? "fill-ink" : "fill-dim"}`}
                  >
                    {g.name}
                  </text>
                </g>
              );
            })}

            {/* skills */}
            {graph.skills.map((s) => {
              const on = lit.has(s.id);
              const rel = related.has(s.id);
              const isSel = selected === s.id;
              const cos = Math.cos(s.angle);
              const sin = Math.sin(s.angle);
              const anchor = cos > 0.25 ? "start" : cos < -0.25 ? "end" : "middle";
              const lx = s.x + cos * 14;
              const ly = s.y + sin * 14 + (anchor === "middle" ? (sin > 0 ? 12 : -4) : 4);
              return (
                <g
                  key={s.id}
                  role="button"
                  data-cursor="select"
                  tabIndex={0}
                  aria-pressed={isSel}
                  aria-label={`${s.name}${s.usedIn.length ? `, used in ${s.usedIn.length}` : ""}`}
                  onClick={() => toggle(s.id)}
                  onKeyDown={activate(() => toggle(s.id))}
                  onPointerEnter={() => setHover(s.id)}
                  onPointerLeave={() => setHover(null)}
                  className="group cursor-pointer outline-none"
                >
                  <circle cx={s.x} cy={s.y} r="16" className="fill-transparent stroke-pulse opacity-0 group-focus-visible:opacity-100" strokeWidth="1.5" />
                  <circle
                    cx={s.x}
                    cy={s.y}
                    r={on || rel ? 6.5 : 4.5}
                    className={`transition-all duration-300 ${
                      on ? "fill-signal clean:fill-ink" : rel ? "fill-pulse" : s.usedIn.length ? "fill-ink" : "fill-dim"
                    } ${dim && !on && !rel ? "opacity-40" : ""}`}
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor={anchor}
                    className={`text-[14px] transition-colors ${on ? "fill-ink font-semibold" : rel ? "fill-pulse" : "fill-dim"} group-hover:fill-ink`}
                  >
                    {s.name}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </PointerField>

      {/* list (phones) */}
      <div className="flex flex-col gap-6 md:hidden">
        {graph.groups.map((g) => (
          <div key={g.id}>
            <button
              type="button"
              onClick={() => toggle(g.id)}
              aria-pressed={selected === g.id}
              className={`mb-2 min-h-11 font-mono text-xs uppercase tracking-[0.12em] ${selected === g.id ? "text-signal" : "text-dim"}`}
            >
              {g.name}
            </button>
            <div className="flex flex-wrap gap-2">
              {g.skills.map((sid) => {
                const s = skillById.get(sid)!;
                const on = lit.has(sid);
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => toggle(sid)}
                    aria-pressed={selected === sid}
                    className={`min-h-11 border px-3 text-sm ${on ? "border-signal text-ink" : related.has(sid) ? "border-pulse text-pulse" : "border-line text-dim"}`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <DetailPanel graph={graph} focus={focus} selected={selected} onSelect={setSelected} />
    </div>
  );
}

function DetailPanel({
  graph,
  focus,
  selected,
  onSelect,
}: {
  graph: Graph;
  focus: Focus;
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const skillName = (id: string) => graph.skills.find((s) => s.id === id)?.name ?? id;
  const chip = "min-h-9 border border-line px-3 text-sm text-ink transition-colors hover:border-pulse hover:text-pulse";

  return (
    <aside aria-live="polite" className="border-l border-line pl-6 lg:col-span-4">
      <div key={focus?.node.id ?? "none"} className="glitch:animate-[reconstruct_0.45s_steps(5)_both]">
        {!focus && (
          <>
            <p className="font-mono text-[11px] tracking-[0.14em] text-dim">NODE INSPECTOR</p>
            <p className="mt-4 text-lg leading-relaxed text-ink">Hover a node to inspect it. Select one to trace where it&apos;s used and what it connects to.</p>
            <dl className="mt-8 grid grid-cols-3 gap-4 font-mono text-xs">
              {[
                ["GROUPS", graph.groups.length],
                ["NODES", graph.skills.length],
                ["LINKS", graph.links.length],
              ].map(([k, v]) => (
                <div key={k} className="border-t border-line pt-2">
                  <dt className="text-dim">{k}</dt>
                  <dd className="mt-1 text-lg text-ink">{String(v).padStart(2, "0")}</dd>
                </div>
              ))}
            </dl>
          </>
        )}

        {focus?.kind === "group" && (
          <>
            <p className="font-mono text-[11px] tracking-[0.14em] text-dim">
              GROUP {String(focus.node.index + 1).padStart(2, "0")} · {focus.node.skills.length} NODES
            </p>
            <h3 className="mt-3 font-display text-4xl font-bold uppercase leading-none tracking-[-0.02em]">{focus.node.name}</h3>
            <div className="mt-6 flex flex-wrap gap-2">
              {focus.node.skills.map((id) => (
                <button key={id} type="button" className={chip} onClick={() => onSelect(id)}>
                  {skillName(id)}
                </button>
              ))}
            </div>
          </>
        )}

        {focus?.kind === "skill" && (
          <>
            <p className="font-mono text-[11px] tracking-[0.14em] text-dim">
              NODE {focus.node.id.toUpperCase()} · {graph.groups[focus.node.group]?.name.toUpperCase()}
            </p>
            <h3 className="mt-3 font-display text-4xl font-bold leading-none tracking-[-0.02em]">{focus.node.name}</h3>

            <p className="mt-8 font-mono text-[11px] tracking-[0.14em] text-dim">USED IN</p>
            {focus.node.usedIn.length ? (
              <ul className="mt-2 flex flex-col">
                {focus.node.usedIn.map((u) => (
                  <li key={`${u.kind}-${u.title}`} className="flex justify-between gap-4 border-b border-line py-2 text-sm">
                    <span className="text-ink">{u.title}</span>
                    <span className="font-mono text-[11px] tracking-[0.1em] text-dim">{u.kind.toUpperCase()}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-dim">Not linked to a project or job yet.</p>
            )}

            {focus.node.related.length > 0 && (
              <>
                <p className="mt-8 font-mono text-[11px] tracking-[0.14em] text-dim">USED TOGETHER WITH</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {focus.node.related.map((id) => (
                    <button key={id} type="button" className={`${chip} border-pulse/50 text-pulse`} onClick={() => onSelect(id)}>
                      {skillName(id)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {selected && (
          <button type="button" onClick={() => onSelect(null)} className="mt-10 min-h-11 font-mono text-xs uppercase tracking-[0.12em] text-dim hover:text-ink">
            ← Clear selection
          </button>
        )}
      </div>
    </aside>
  );
}
