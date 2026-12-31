"use client";

import { useRef, useState, type ReactNode } from "react";
import type { FileRow } from "@/lib/content";
import type { SectionDef } from "@/lib/sections";
import { logout } from "./actions";
import SectionEditor from "./section-editor";
import { btn } from "./ui";

type Tab = { def: SectionDef; initial: Record<string, unknown> };
type Item = { key: string; label: string; badge?: number };

// Admin shell: fixed sidebar + a content area that scrolls on its own.
// The scrollbar space is always reserved, so switching tabs never shifts anything.
export default function AdminTabs({
  tabs,
  files,
  media,
  messages,
  unread,
}: {
  tabs: Tab[];
  files: FileRow[];
  media: ReactNode;
  messages: ReactNode;
  unread: number;
}) {
  const [active, setActive] = useState<string>(tabs[0]?.def.key ?? "media");
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const scroller = useRef<HTMLDivElement>(null);

  const groups: { title: string; items: Item[] }[] = [
    { title: "Content", items: tabs.map((t) => ({ key: t.def.key as string, label: t.def.label })) },
    { title: "Library", items: [{ key: "media", label: "Media", badge: files.length || undefined }] },
    { title: "Inbox", items: [{ key: "messages", label: "Messages", badge: unread || undefined }] },
  ];

  const open = (key: string) => {
    setActive(key);
    scroller.current?.scrollTo({ top: 0 });
  };

  const tab = (it: Item) => {
    const on = active === it.key;
    return (
      <button
        key={it.key}
        type="button"
        role="tab"
        id={`tab-${it.key}`}
        aria-selected={on}
        aria-controls={`panel-${it.key}`}
        onClick={(e) => {
          open(it.key);
          e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" }); // keep the chosen tab visible on phones
        }}
        className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 text-left text-sm font-medium transition-colors md:min-h-9 md:w-full ${
          on ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"
        }`}
      >
        <span className="flex-1">{it.label}</span>
        {/* fixed-size slots so badges and dots never change the width */}
        {it.badge !== undefined && (
          <span className={`min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums ${on ? "bg-white/20" : "bg-neutral-200 text-neutral-700"}`}>
            {it.badge}
          </span>
        )}
        <span
          className={`size-2 rounded-full ${dirty[it.key] ? "bg-amber-500" : "bg-transparent"}`}
          aria-label={dirty[it.key] ? "unsaved changes" : undefined}
        />
      </button>
    );
  };

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col border-b border-neutral-200 bg-white md:w-60 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:block md:px-5 md:py-6">
          <div>
            <p className="text-base font-semibold text-neutral-900">Admin</p>
            <p className="hidden text-xs text-neutral-500 md:mt-0.5 md:block">Everything on the site comes from here.</p>
          </div>
          <div className="flex gap-2 md:hidden">
            <a href="/" target="_blank" rel="noreferrer" className={btn.secondary}>
              View site ↗
            </a>
            <form action={logout}>
              <button className={btn.ghost}>Log out</button>
            </form>
          </div>
        </div>

        <nav
          role="tablist"
          aria-label="Sections"
          aria-orientation="vertical"
          className="flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] md:flex-1 md:flex-col md:gap-5 md:overflow-y-auto md:pb-6"
        >
          {groups.map((g) => (
            <div key={g.title} role="presentation" className="flex shrink-0 gap-1 md:flex-col">
              <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 md:block">{g.title}</p>
              {g.items.map(tab)}
            </div>
          ))}
        </nav>

        <div className="hidden flex-col gap-1 border-t border-neutral-200 p-3 md:flex">
          <a href="/" target="_blank" rel="noreferrer" className={`${btn.ghost} justify-start`}>
            View site ↗
          </a>
          <form action={logout}>
            <button className={`${btn.ghost} w-full justify-start`}>Log out</button>
          </form>
        </div>
      </aside>

      {/* relative: keeps the hidden (absolute) file inputs inside, so they never stretch the page */}
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        <div className="mx-auto w-full max-w-4xl px-4 py-6 md:px-10 md:py-10">
          {tabs.map((t) => (
            // Keep every editor mounted so unsaved edits survive switching tabs.
            <div key={t.def.key} role="tabpanel" id={`panel-${t.def.key}`} aria-labelledby={`tab-${t.def.key}`} hidden={active !== t.def.key}>
              <SectionEditor
                def={t.def}
                initial={t.initial}
                files={files}
                onDirtyChange={(d) => setDirty((s) => ({ ...s, [t.def.key]: d }))}
              />
            </div>
          ))}
          <div role="tabpanel" id="panel-media" aria-labelledby="tab-media" hidden={active !== "media"}>
            {media}
          </div>
          <div role="tabpanel" id="panel-messages" aria-labelledby="tab-messages" hidden={active !== "messages"}>
            {messages}
          </div>
        </div>
      </div>
    </div>
  );
}
