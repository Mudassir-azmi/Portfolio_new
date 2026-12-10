"use client";

import { useEffect, useRef } from "react";
import MediaImage from "@/components/media/media-image";
import { safeUrl } from "@/lib/safe-url";
import type { ArchiveRecord } from "./records";

const btn =
  "inline-flex min-h-11 items-center border border-line px-4 font-mono text-xs uppercase tracking-[0.1em] text-ink transition-colors hover:border-ink";

// Full-screen certificate view. Esc, Close or a click outside the picture closes it.
export default function CertViewer({ record, onClose }: { record: ArchiveRecord | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const r = record;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const root = document.documentElement;
    if (r && !d.open) {
      d.showModal();
      root.style.overflow = "hidden"; // also pauses Lenis
    } else if (!r && d.open) {
      d.close();
      root.style.overflow = "";
    }
  }, [r]);

  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  const file = r ? safeUrl(r.certificate) : null;
  const verify = r ? safeUrl(r.url) : null;
  const isPdf = !!file && /\.pdf(\?|$)/i.test(file);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="cert-viewer-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-void/95 p-0 text-ink backdrop:bg-void/80 backdrop:backdrop-blur-sm"
    >
      {r && (
        <div data-lenis-prevent="" className="flex h-full flex-col" onClick={(e) => e.target === e.currentTarget && onClose()}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-[4vw] py-3">
            <div className="min-w-0">
              <p className="font-mono text-[11px] tracking-[0.12em] text-dim">
                {r.id} · CERTIFICATE{r.org && ` · ${r.org.toUpperCase()}`}
              </p>
              <h3 id="cert-viewer-title" className="truncate font-display text-lg font-bold">
                {r.title}
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {isPdf && (
                <a href={file!} target="_blank" rel="noreferrer" className={btn}>
                  Open PDF ↗
                </a>
              )}
              {verify && (
                <a href={verify} target="_blank" rel="noreferrer" className={`${btn} border-pulse/60 text-pulse hover:bg-pulse hover:text-void`}>
                  Verify ↗
                </a>
              )}
              <button type="button" autoFocus onClick={onClose} className={btn}>
                Close ✕
              </button>
            </div>
          </div>

          <div className="relative min-h-0 flex-1 p-[4vw]" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="relative h-full w-full">
              <MediaImage src={r.preview} alt={`${r.title} certificate`} sizes="92vw" fit="contain" priority />
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
