"use client";

import { useRef } from "react";
import GlitchText, { type GlitchHandle } from "@/components/effects/glitch-text";
import RgbSplitImage from "@/components/effects/rgb-split-image";
import type { ProjectView } from "./types";

// One archived experiment. Hover: RGB-split image, glitching title, metadata.
export default function ProjectCard({
  project,
  aspect,
  sizes,
  onOpen,
}: {
  project: ProjectView;
  aspect: string;
  sizes: string;
  onOpen: () => void;
}) {
  const title = useRef<GlitchHandle>(null);
  const p = project;

  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerEnter={() => title.current?.burst()}
      onFocus={() => title.current?.burst()}
      aria-haspopup="dialog"
      data-cursor="open"
      className="group/rgb block w-full p-2 text-left transition-colors duration-500 hover:bg-surface focus-visible:bg-surface sm:p-3"
    >
      <div className="mb-3 flex items-center justify-between font-mono text-[11px] tracking-[0.12em] text-dim">
        <span>
          <span className="text-pulse">{p.code}</span>
          {p.year && <> · {p.year}</>}
        </span>
        {p.featured && <span className="text-signal clean:text-ink">FEATURED</span>}
      </div>

      <div data-cover={p.slug} data-displace="" data-bug-perch="" data-bug-label={p.title} className={`relative overflow-hidden border border-line ${aspect}`}>
        {p.cover ? (
          // RgbSplitImage is position: relative, so the wrapper does the filling.
          <div className="absolute inset-0">
            <RgbSplitImage src={p.cover} alt="" sizes={sizes} className="size-full" />
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-abyss bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.03)_0_1px,transparent_1px_4px)]">
            <span className="font-display text-[clamp(48px,8vw,120px)] font-bold tracking-[-0.04em] text-line transition-colors duration-500 group-hover/rgb:text-dim">
              {p.code.slice(-3)}
            </span>
          </div>
        )}
        {/* metadata revealed on hover */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-void/85 p-4 font-mono text-[11px] tracking-[0.08em] text-dim backdrop-blur-sm transition-transform duration-300 group-hover/rgb:translate-y-0 group-focus-visible/rgb:translate-y-0">
          {p.role && (
            <p>
              ROLE <span className="text-ink">{p.role.toUpperCase()}</span>
            </p>
          )}
          {p.tech.length > 0 && <p className="mt-1 line-clamp-2">STACK <span className="text-ink">{p.tech.join(" / ").toUpperCase()}</span></p>}
          <p className="mt-2 text-pulse">OPEN RECORD →</p>
        </div>
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <GlitchText
            ref={title}
            as="h3"
            lines={[p.title]}
            hoverBurst={false}
            split={2}
            className="font-display text-2xl font-bold uppercase leading-none tracking-[-0.02em] text-ink sm:text-3xl"
          />
          {p.summary && <p className="mt-2 max-w-prose text-sm leading-relaxed text-dim">{p.summary}</p>}
        </div>
        <span aria-hidden="true" className="mt-1 font-mono text-dim transition-transform duration-300 group-hover/rgb:-translate-y-1 group-hover/rgb:translate-x-1 group-hover/rgb:text-pulse">
          ↗
        </span>
      </div>
    </button>
  );
}
