"use client";

import { useEffect, useRef } from "react";
import GlitchText from "@/components/effects/glitch-text";
import RgbSplitImage from "@/components/effects/rgb-split-image";
import { safeUrl } from "@/lib/safe-url";
import type { ProjectView } from "./types";
import { FX } from "@/lib/effects-config";

// Morph: the record grows out of its card's cover on open and shrinks back into
// it on close (Glitch mode, motion allowed, card on screen). Otherwise it just cuts.
function coverRect(slug: string | undefined) {
  if (!slug) return null;
  const root = document.documentElement;
  if (root.dataset.reality !== "glitch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const r = document.querySelector(`[data-cover="${CSS.escape(slug)}"]`)?.getBoundingClientRect();
  return r && r.bottom > 0 && r.top < window.innerHeight && r.width > 0 ? r : null;
}

function morph(d: HTMLDialogElement, r: DOMRect, dir: "in" | "out") {
  const from = `inset(${r.top}px ${window.innerWidth - r.right}px ${window.innerHeight - r.bottom}px ${r.left}px)`;
  const box = [{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px)" }];
  const fade = [{ opacity: 0 }, { opacity: 1 }];
  const opts: KeyframeAnimationOptions = {
    duration: dir === "in" ? 520 : 360,
    easing: "cubic-bezier(0.7, 0, 0.2, 1)",
    fill: "forwards",
    direction: dir === "in" ? "normal" : "reverse",
  };
  const anims = [d.animate(box, opts)];
  try {
    anims.push(d.animate(fade, { ...opts, pseudoElement: "::backdrop" }));
  } catch {}
  return anims;
}

const btn =
  "min-h-11 border border-line px-4 font-mono text-xs uppercase tracking-[0.1em] text-dim transition-colors hover:border-ink hover:text-ink disabled:opacity-30";

// Full-screen record view. Esc / Close / browser Back all close it.
export default function ProjectDetail({
  projects,
  index,
  onClose,
  onNavigate,
}: {
  projects: ProjectView[];
  index: number | null;
  onClose: () => void;
  onNavigate: (i: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const anims = useRef<Animation[]>([]);
  const shownSlug = useRef<string | undefined>(undefined);
  const p = index === null ? null : projects[index];

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const root = document.documentElement;
    const stop = () => {
      anims.current.forEach((a) => a.cancel());
      anims.current = [];
    };
    if (index !== null) {
      const slug = projects[index]?.slug;
      stop();
      if (!d.open) {
        const r = coverRect(slug);
        d.showModal();
        if (r) anims.current = morph(d, r, "in");
      }
      shownSlug.current = slug;
      root.style.overflow = "hidden"; // also pauses Lenis (autoToggle)
      scroller.current?.scrollTo({ top: 0 });
    } else if (d.open) {
      const finish = () => {
        d.close();
        stop();
        root.style.overflow = "";
      };
      const r = coverRect(shownSlug.current);
      if (!r) return finish();
      stop();
      anims.current = morph(d, r, "out");
      // a cancelled animation (record reopened mid-close) rejects: then don't close
      anims.current[0].finished.then(finish, () => {});
    }
  }, [index, projects]);

  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  const total = projects.length;
  const go = (d: number) => index !== null && onNavigate((index + d + total) % total);
  const links = p
    ? ([
        ["GitHub", safeUrl(p.github)],
        ["Live", safeUrl(p.live)],
      ].filter(([, u]) => u) as [string, string][])
    : [];

  return (
    <dialog
      ref={dialog}
      aria-labelledby="project-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-void p-0 text-ink backdrop:bg-void"
    >
      <div ref={scroller} data-lenis-prevent="" className="h-full overflow-y-auto overscroll-contain">
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-void/90 px-[4vw] py-3 backdrop-blur">
          <p className="font-mono text-xs tracking-[0.12em] text-dim">
            <span className="text-pulse">{p?.code}</span> / {String(total).padStart(3, "0")} · RECORD OPEN
          </p>
          <div className="flex gap-2">
            {total > 1 && (
              <>
                <button type="button" className={btn} onClick={() => go(-1)} aria-label="Previous project">
                  ← Prev
                </button>
                <button type="button" className={btn} onClick={() => go(1)} aria-label="Next project">
                  Next →
                </button>
              </>
            )}
            <button type="button" className={`${btn} text-ink`} onClick={onClose} autoFocus>
              Close ✕
            </button>
          </div>
        </div>

        {p && (
          <article key={p.slug} className="px-[4vw] pb-24 pt-12 glitch:animate-[reconstruct_0.6s_steps(7)_both] md:pt-20">
            <header className="mb-14 max-w-6xl">
              <p className="mb-4 font-mono text-xs tracking-[0.12em] text-signal clean:text-dim">
                {"// ARCHIVED EXPERIMENT"}
                {p.year && ` · ${p.year}`}
                {p.featured && " · FEATURED"}
              </p>
              <GlitchText
                as="h2"
                id="project-detail-title"
                lines={[p.title]}
                burstEvery={FX.glitch.detailBurstEvery}
                className="font-display text-[clamp(44px,8vw,128px)] font-bold uppercase leading-[0.88] tracking-[-0.04em] text-ink"
              />
              {p.summary && <p className="mt-6 max-w-3xl text-xl leading-relaxed text-ink/90">{p.summary}</p>}
            </header>

            <div className="mb-16 grid gap-12 md:grid-cols-12">
              <div className="md:col-span-7">
                {p.description ? (
                  <p className="whitespace-pre-line text-base leading-[1.75] text-dim">{p.description}</p>
                ) : (
                  <p className="font-mono text-xs tracking-[0.1em] text-dim">NO DESCRIPTION ON RECORD.</p>
                )}
              </div>
              <dl className="flex flex-col gap-5 font-mono text-xs tracking-[0.08em] md:col-span-4 md:col-start-9">
                {p.role && (
                  <div className="border-t border-line pt-2">
                    <dt className="text-dim">ROLE</dt>
                    <dd className="mt-1 font-sans text-sm tracking-normal text-ink">{p.role}</dd>
                  </div>
                )}
                {p.year && (
                  <div className="border-t border-line pt-2">
                    <dt className="text-dim">YEAR</dt>
                    <dd className="mt-1 text-ink">{p.year}</dd>
                  </div>
                )}
                {p.tech.length > 0 && (
                  <div className="border-t border-line pt-2">
                    <dt className="text-dim">STACK</dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {p.tech.map((t) => (
                        <span key={t} className="border border-line px-2 py-1 text-ink">
                          {t}
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
                {links.length > 0 && (
                  <div className="border-t border-line pt-2">
                    <dt className="text-dim">LINKS</dt>
                    <dd className="mt-2 flex flex-wrap gap-2">
                      {links.map(([label, url]) => (
                        <a
                          key={label}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center border border-pulse/60 px-4 text-pulse transition-colors hover:bg-pulse hover:text-void"
                        >
                          {label.toUpperCase()} ↗
                        </a>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {(p.cover || p.screenshots.length > 0) && (
              <div className="grid gap-6 md:grid-cols-2">
                {p.cover && (
                  <figure className="group/rgb md:col-span-2">
                    <RgbSplitImage src={p.cover} alt={`${p.title} cover`} sizes="92vw" priority className="aspect-[16/9] border border-line" />
                  </figure>
                )}
                {p.screenshots
                  .filter((s) => s.image)
                  .map((s, i) => (
                    <figure key={`${s.image}-${i}`} className="group/rgb">
                      <RgbSplitImage src={s.image} alt={s.caption || `${p.title} screenshot ${i + 1}`} sizes="(min-width: 768px) 46vw, 92vw" className="aspect-[16/10] border border-line" />
                      <figcaption className="mt-2 font-mono text-[11px] tracking-[0.1em] text-dim">
                        FIG.{String(i + 1).padStart(2, "0")} {s.caption && `— ${s.caption.toUpperCase()}`}
                      </figcaption>
                    </figure>
                  ))}
              </div>
            )}

            <div className="mt-20 flex flex-wrap justify-between gap-4 border-t border-line pt-6">
              <button type="button" className={btn} onClick={onClose}>
                ← Back to gallery
              </button>
              {total > 1 && (
                <button type="button" className={btn} onClick={() => go(1)}>
                  Next record: {projects[(index! + 1) % total].title} →
                </button>
              )}
            </div>
          </article>
        )}
      </div>
    </dialog>
  );
}
