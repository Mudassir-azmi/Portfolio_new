"use client";

import { useRef } from "react";
import { DIMENSIONS, ENTRY, SCENES } from "@/components/scenes/nav-items";
import { usePortal } from "./portal";

// Floating control panel shown once the visitor leaves the landing scene.
// Desktop: a vertical rail on the right edge. Mobile: a menu button + full-screen panel.
export default function DimensionNav() {
  const { active } = usePortal();
  const current = SCENES.find((s) => s.id === active) ?? ENTRY;
  const hidden = active === ENTRY.id;

  return (
    <>
      <DesktopRail active={active} hidden={hidden} />
      <MobileMenu active={active} hidden={hidden} currentLabel={`${current.num} ${current.label}`} />
    </>
  );
}

function DesktopRail({ active, hidden }: { active: string; hidden: boolean }) {
  const index = DIMENSIONS.findIndex((d) => d.id === active);
  return (
    <nav
      aria-label="Sector navigation"
      inert={hidden}
      className={`fixed right-5 top-1/2 z-50 hidden -translate-y-1/2 flex-col items-end gap-1 transition-[opacity,transform] duration-500 md:flex ${
        hidden ? "pointer-events-none translate-x-4 opacity-0" : "opacity-100"
      }`}
    >
      <span className="mb-2 font-mono text-[10px] tracking-[0.16em] text-dim">
        SECTOR <span className="text-ink">{String(Math.max(index + 1, 0)).padStart(2, "0")}</span>/05
      </span>
      <a
        href="#entry"
        className="group flex min-h-9 items-center gap-3 font-mono text-[11px] tracking-[0.12em] text-dim hover:text-ink"
      >
        <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 group-hover:max-w-40 group-hover:opacity-100 group-focus-visible:max-w-40 group-focus-visible:opacity-100">
          ENTRY
        </span>
        <span>00</span>
        <span className="h-px w-4 bg-line" />
      </a>
      {DIMENSIONS.map((d) => {
        const on = d.id === active;
        return (
          <a
            key={d.id}
            href={`#${d.id}`}
            aria-current={on ? "location" : undefined}
            className={`group flex min-h-9 items-center gap-3 font-mono text-[11px] tracking-[0.12em] transition-colors ${
              on ? "text-ink" : "text-dim hover:text-ink"
            }`}
          >
            <span
              className={`overflow-hidden whitespace-nowrap font-display text-sm font-medium uppercase tracking-[0.04em] transition-all duration-300 ${
                on
                  ? "max-w-40 opacity-100"
                  : "max-w-0 opacity-0 group-hover:max-w-40 group-hover:opacity-100 group-focus-visible:max-w-40 group-focus-visible:opacity-100"
              }`}
            >
              {d.label}
            </span>
            <span className={on ? "text-pulse" : ""}>{d.num}</span>
            <span className={`h-px transition-all duration-300 ${on ? "w-10 bg-signal clean:bg-ink" : "w-4 bg-line group-hover:w-7 group-hover:bg-dim"}`} />
          </a>
        );
      })}
      <span className="mt-3 font-mono text-[10px] tracking-[0.14em] text-dim">KEYS 0–5</span>
    </nav>
  );
}

function MobileMenu({ active, hidden, currentLabel }: { active: string; hidden: boolean; currentLabel: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        inert={hidden}
        onClick={() => dialog.current?.showModal()}
        className={`fixed bottom-4 left-4 z-50 flex min-h-11 items-center gap-3 border border-line bg-void/90 px-4 font-mono text-xs uppercase tracking-[0.1em] text-ink backdrop-blur transition-opacity duration-500 md:hidden ${
          hidden ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
        aria-haspopup="dialog"
      >
        <span className="text-pulse">Menu</span>
        <span className="text-dim">{currentLabel}</span>
      </button>

      <dialog
        ref={dialog}
        aria-label="Dimensions"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-void/97 p-0 text-ink backdrop:bg-void/80 open:flex open:flex-col"
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="flex items-center justify-between px-6 pt-6 font-mono text-xs tracking-[0.12em] text-dim">
          <span>SELECT DIMENSION</span>
          <button type="button" onClick={close} className="min-h-11 border border-line px-4 text-ink" autoFocus>
            CLOSE
          </button>
        </div>
        <nav aria-label="Dimensions" className="flex flex-1 flex-col justify-center gap-2 px-6">
          {[ENTRY, ...DIMENSIONS].map((d) => {
            const on = d.id === active;
            return (
              <a
                key={d.id}
                href={`#${d.id}`}
                onClick={close}
                aria-current={on ? "location" : undefined}
                className={`flex min-h-14 items-baseline gap-4 ${on ? "text-ink" : "text-dim"}`}
              >
                <span className="font-mono text-xs text-pulse">{d.num}</span>
                <span className="font-display text-4xl font-bold uppercase tracking-[-0.02em]">{d.label}</span>
              </a>
            );
          })}
        </nav>
      </dialog>
    </>
  );
}
