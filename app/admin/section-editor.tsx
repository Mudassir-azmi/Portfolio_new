"use client";

import { useState, useTransition } from "react";
import type { FileRow } from "@/lib/content";
import { clean, type SectionDef } from "@/lib/sections";
import { saveSectionData } from "./actions";
import { FieldGroup } from "./fields";
import { btn, PanelHeader } from "./ui";

type Value = Record<string, unknown>;

export default function SectionEditor({
  def,
  initial,
  files,
  onDirtyChange,
}: {
  def: SectionDef;
  initial: Value;
  files: FileRow[];
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [value, setValue] = useState<Value>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  const change = (next: Value) => {
    setValue(next);
    setMsg(null);
    if (!dirty) {
      setDirty(true);
      onDirtyChange(true);
    }
  };

  const save = () =>
    start(async () => {
      const data = clean(def.fields, value);
      const res = await saveSectionData(def.key, data);
      setMsg(res);
      if (res && !res.error) {
        setValue(data);
        setDirty(false);
        onDirtyChange(false);
      }
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="flex flex-col gap-6"
    >
      <PanelHeader title={def.label} description={def.description} />
      <FieldGroup fields={def.fields} value={value} onChange={change} files={files} />
      <div className="sticky bottom-0 -mx-4 flex min-h-14 items-center gap-3 border-t border-neutral-200 bg-neutral-50/95 px-4 py-3 backdrop-blur md:-mx-10 md:px-10">
        <button type="submit" disabled={pending || !dirty} className={btn.primary}>
          {pending ? "Saving…" : "Save"}
        </button>
        {dirty && !pending && <span className="text-sm text-amber-700">Unsaved changes</span>}
        {msg?.error && <span className="text-sm text-red-600">{msg.error}</span>}
        {msg?.ok && !dirty && <span className="text-sm text-green-700">{msg.ok}</span>}
      </div>
    </form>
  );
}
