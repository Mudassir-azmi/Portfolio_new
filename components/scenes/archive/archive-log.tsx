"use client";

import { useEffect, useId, useRef, useState } from "react";
import MediaImage from "@/components/media/media-image";
import { safeUrl } from "@/lib/safe-url";
import CertViewer from "./cert-viewer";
import type { ArchiveRecord, RecordKind } from "./records";

const FILTERS: { key: "ALL" | RecordKind; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "WORK", label: "Work" },
  { key: "EDU", label: "Education" },
  { key: "CERT", label: "Certifications" },
];
const KIND_TONE: Record<RecordKind, string> = {
  WORK: "text-signal clean:text-ink",
  EDU: "text-pulse clean:text-ink",
  CERT: "text-ink",
};

export default function ArchiveLog({ records }: { records: ArchiveRecord[] }) {
  const [filter, setFilter] = useState<"ALL" | RecordKind>("ALL");
  const [open, setOpen] = useState<string | null>(null);
  const [viewing, setViewing] = useState<ArchiveRecord | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const shown = filter === "ALL" ? records : records.filter((r) => r.kind === filter);

  // Rows and the spine reveal as they scroll into view.
  useEffect(() => {
    const root = list.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    root.querySelectorAll("[data-reveal]:not([data-in])").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [shown]);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-xs">
        <span className="text-dim">
          $ grep --type=<span className="text-ink">{filter.toLowerCase()}</span> archive.log
        </span>
        <div role="group" aria-label="Filter records" className="flex flex-wrap gap-1">
          {FILTERS.map((f) => {
            const n = f.key === "ALL" ? records.length : records.filter((r) => r.kind === f.key).length;
            if (f.key !== "ALL" && n === 0) return null;
            const on = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.key)}
                className={`min-h-11 border px-3 uppercase tracking-[0.1em] transition-colors ${on ? "border-ink bg-ink text-void" : "border-line text-dim hover:text-ink"}`}
              >
                {f.label} <span className={on ? "text-void/70" : "text-dim"}>{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div ref={list} className="relative">
        {/* spine */}
        <div
          aria-hidden="true"
          data-reveal=""
          className="absolute bottom-0 left-[5px] top-0 w-px origin-top scale-y-0 bg-line transition-transform duration-[1400ms] ease-out data-[in]:scale-y-100 md:left-[7px]"
        />
        <ol className="flex flex-col">
          {shown.map((r, i) => (
            <Row
              key={r.id}
              record={r}
              index={i}
              open={open === r.id}
              onToggle={() => setOpen(open === r.id ? null : r.id)}
              onView={() => setViewing(r)}
            />
          ))}
        </ol>
      </div>
      <CertViewer record={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

function Row({
  record: r,
  index,
  open,
  onToggle,
  onView,
}: {
  record: ArchiveRecord;
  index: number;
  open: boolean;
  onToggle: () => void;
  onView: () => void;
}) {
  const panel = useId();
  const url = safeUrl(r.url);
  const preview = safeUrl(r.preview);
  const file = safeUrl(r.certificate);
  return (
    <li
      data-reveal=""
      style={{ transitionDelay: `${Math.min(index, 6) * 70}ms` }}
      className="relative translate-y-4 pl-8 opacity-0 transition-[opacity,transform] duration-700 data-[in]:translate-y-0 data-[in]:opacity-100 md:pl-12"
    >
      {/* node on the spine */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-6 size-[11px] border transition-colors md:size-[15px] ${
          open ? "border-signal bg-signal clean:border-ink clean:bg-ink" : r.current ? "border-pulse bg-void" : "border-line bg-void"
        }`}
      >
        {r.current && <span className="absolute inset-[2px] animate-blink bg-pulse clean:animate-none" />}
      </span>

      <button
        type="button"
        onClick={onToggle}
        data-bug-perch=""
        data-bug-label={r.title}
        aria-expanded={open}
        aria-controls={panel}
        className={`group grid w-full grid-cols-1 gap-x-6 gap-y-1 border-b border-line py-5 text-left transition-colors lg:grid-cols-[190px_110px_70px_1fr_auto] lg:items-baseline ${
          open ? "bg-surface/60" : "hover:bg-surface/40"
        }`}
      >
        <span className="font-mono text-xs tracking-[0.06em] text-dim">{r.when}</span>
        <span className="hidden font-mono text-xs text-dim lg:inline">{r.id}</span>
        <span className={`font-mono text-xs tracking-[0.12em] ${KIND_TONE[r.kind]}`}>{r.kind}</span>
        <span className="min-w-0">
          <span className="font-display text-xl font-bold leading-tight text-ink sm:text-2xl">{r.title}</span>
          {r.org && <span className="mt-0.5 block text-sm text-dim lg:ml-3 lg:inline">{"// "}{r.org}</span>}
        </span>
        <span aria-hidden="true" className={`hidden font-mono text-xs text-dim transition-transform duration-300 lg:inline ${open ? "rotate-45 text-ink" : "group-hover:text-ink"}`}>
          +
        </span>
      </button>

      {/* animated panel */}
      <div
        id={panel}
        role="region"
        aria-label={`${r.title} details`}
        className={`grid transition-[grid-template-rows] duration-500 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="overflow-hidden" inert={!open}>
          <div className={`grid gap-8 border-b border-line py-8 md:grid-cols-12 ${open ? "glitch:animate-[reconstruct_0.5s_steps(6)_both]" : ""}`}>
            <div className="md:col-span-7">
              {preview && (
                <button
                  type="button"
                  onClick={onView}
                  data-cursor="view"
                  data-displace=""
                  aria-label={`View ${r.title} certificate`}
                  className="group/cert relative mb-6 block aspect-[1.414] w-full max-w-xl overflow-hidden border border-line bg-surface transition-colors hover:border-ink"
                >
                  <MediaImage src={preview} alt="" sizes="(min-width: 768px) 36rem, 92vw" fit="contain" className="p-2" />
                  <span className="absolute inset-x-0 bottom-0 bg-void/85 px-3 py-2 text-left font-mono text-[11px] tracking-[0.12em] text-pulse backdrop-blur-sm">
                    VIEW CERTIFICATE ⤢
                  </span>
                </button>
              )}
              {r.summary && <p className="whitespace-pre-line text-base leading-relaxed text-ink/90">{r.summary}</p>}
              {r.highlights.length > 0 && (
                <ul className="mt-5 flex flex-col gap-2.5">
                  {r.highlights.map((h, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed text-dim">
                      <span aria-hidden="true" className="font-mono text-pulse">&gt;</span>
                      {h}
                    </li>
                  ))}
                </ul>
              )}
              {!r.summary && r.highlights.length === 0 && !preview && <p className="font-mono text-xs tracking-[0.1em] text-dim">NO FURTHER DATA ON RECORD.</p>}
            </div>
            <dl className="flex flex-col gap-4 font-mono text-xs tracking-[0.08em] md:col-span-4 md:col-start-9">
              <div className="border-t border-line pt-2">
                <dt className="text-dim">RECORD</dt>
                <dd className="mt-1 text-ink">
                  {r.id} · {r.kind}
                  {r.current && <span className="text-pulse"> · RUNNING</span>}
                </dd>
              </div>
              {r.location && (
                <div className="border-t border-line pt-2">
                  <dt className="text-dim">LOCATION</dt>
                  <dd className="mt-1 text-ink">{r.location}</dd>
                </div>
              )}
              {r.score && (
                <div className="border-t border-line pt-2">
                  <dt className="text-dim">SCORE</dt>
                  <dd className="mt-1 text-ink">{r.score}</dd>
                </div>
              )}
              {r.tech.length > 0 && (
                <div className="border-t border-line pt-2">
                  <dt className="text-dim">TOOLS</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {r.tech.map((t) => (
                      <span key={t} className="border border-line px-2 py-1 text-ink">
                        {t}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              {file && !preview && (
                <div className="border-t border-line pt-2">
                  <dt className="text-dim">CERTIFICATE</dt>
                  <dd className="mt-1">
                    <a href={file} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-pulse underline-offset-4 hover:underline">
                      VIEW CERTIFICATE ↗
                    </a>
                  </dd>
                </div>
              )}
              {url && (
                <div className="border-t border-line pt-2">
                  <dt className="text-dim">{r.kind === "CERT" ? "CREDENTIAL" : "SOURCE"}</dt>
                  <dd className="mt-1">
                    <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-pulse underline-offset-4 hover:underline">
                      {r.kind === "CERT" ? "VERIFY ↗" : "OPEN LINK ↗"}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </li>
  );
}
