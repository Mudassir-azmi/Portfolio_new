"use client";

import { useId, useState, type ChangeEvent } from "react";
import type { FileRow } from "@/lib/content";
import { emptyItem, type Field } from "@/lib/sections";
import { pdfFirstPage } from "./pdf-preview";
import { uploadFile } from "./upload";
import { safeUrl } from "@/lib/safe-url";
import { btn, input, IMAGE_TYPES } from "./ui";

type Value = Record<string, unknown>;

const inputCls = input;
const smallBtn = btn.secondary;

// Renders every field of an object, e.g. a whole section or one list item.
export function FieldGroup({
  fields,
  value,
  onChange,
  files,
}: {
  fields: Field[];
  value: Value;
  onChange: (next: Value) => void;
  files: FileRow[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((f) => (
        <div
          key={f.name}
          className={
            f.type === "textarea" || f.type === "lines" || f.type === "list" || f.type === "image" || f.type === "file" || f.type === "document"
              ? "sm:col-span-2"
              : ""
          }
        >
          <FieldInput
            field={f}
            value={value[f.name]}
            onChange={(v) => onChange({ ...value, [f.name]: v })}
            // a document can also fill its preview field in the same update
            onChangeWithPreview={(url, preview) =>
              onChange({ ...value, [f.name]: url, ...(f.previewField && preview !== undefined ? { [f.previewField]: preview } : {}) })
            }
            files={files}
          />
        </div>
      ))}
    </div>
  );
}

function FieldInput({
  field,
  value,
  onChange,
  onChangeWithPreview,
  files,
}: {
  field: Field;
  value: unknown;
  onChange: (v: unknown) => void;
  onChangeWithPreview?: (url: string, preview?: string) => void;
  files: FileRow[];
}) {
  const id = useId();

  if (field.type === "list") {
    return <ListField field={field} value={Array.isArray(value) ? (value as Value[]) : []} onChange={onChange} files={files} />;
  }

  if (field.type === "boolean") {
    return (
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-neutral-800">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="size-4 accent-neutral-900"
        />
        {field.label}
      </label>
    );
  }

  const label = (
    <label htmlFor={id} className="mb-1 block text-sm font-medium text-neutral-800">
      {field.label}
    </label>
  );
  const help = field.help && <p className="mt-1 text-xs text-neutral-500">{field.help}</p>;

  if (field.type === "image" || field.type === "file" || field.type === "document") {
    return (
      <div>
        {label}
        <MediaField
          id={id}
          field={field}
          value={String(value ?? "")}
          onChange={field.type === "document" && onChangeWithPreview ? onChangeWithPreview : (url) => onChange(url)}
          files={files}
        />
        {help}
      </div>
    );
  }

  if (field.type === "textarea" || field.type === "lines") {
    const text = field.type === "lines" ? (Array.isArray(value) ? value.join("\n") : "") : String(value ?? "");
    return (
      <div>
        {label}
        <textarea
          id={id}
          rows={4}
          value={text}
          placeholder={field.placeholder}
          onChange={(e) => onChange(field.type === "lines" ? e.target.value.split("\n") : e.target.value)}
          className={inputCls}
        />
        {help}
      </div>
    );
  }

  if (field.type === "tags") {
    const arr = Array.isArray(value) ? (value as string[]) : [];
    const tags = arr.map((s) => s.trim()).filter(Boolean);
    return (
      <div>
        {label}
        <input
          id={id}
          value={arr.join(",")}
          placeholder={field.placeholder ?? "React, Next.js, PostgreSQL"}
          onChange={(e) => onChange(e.target.value.split(","))}
          className={inputCls}
        />
        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((t, i) => (
              <span key={`${t}-${i}`} className="rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700">
                {t}
              </span>
            ))}
          </div>
        )}
        {help}
      </div>
    );
  }

  const type = field.type === "month" ? "month" : field.type === "number" ? "number" : field.type === "url" ? "url" : field.type === "email" ? "email" : "text";
  return (
    <div>
      {label}
      <input
        id={id}
        type={type}
        value={String(value ?? "")}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
      {help}
    </div>
  );
}

function ListField({
  field,
  value,
  onChange,
  files,
}: {
  field: Field;
  value: Value[];
  onChange: (v: Value[]) => void;
  files: FileRow[];
}) {
  const [open, setOpen] = useState<number | null>(null);
  const sub = field.fields ?? [];

  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
    if (open === i) setOpen(i + d);
  };
  const remove = (i: number) => {
    onChange(value.filter((_, j) => j !== i));
    setOpen(null);
  };
  const add = () => {
    onChange([...value, emptyItem(sub)]);
    setOpen(value.length);
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium text-neutral-800">{field.label}</legend>
      {value.length === 0 && <p className="text-sm text-neutral-500">Nothing added yet.</p>}
      {value.map((item, i) => {
        const title = String(item[field.titleField ?? ""] ?? "").trim() || `Untitled ${field.itemLabel ?? "item"}`;
        const isOpen = open === i;
        return (
          <div key={i} className="rounded-lg border border-neutral-200 bg-white">
            {/* phones: title on its own row, buttons under it */}
            <div className="flex flex-wrap items-center gap-2 p-2">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="flex min-h-11 min-w-0 basis-full items-center gap-2 rounded px-2 text-left text-sm font-medium text-neutral-900 hover:bg-neutral-50 sm:min-h-9 sm:flex-1 sm:basis-auto"
              >
                <span className="text-neutral-400">{isOpen ? "▾" : "▸"}</span>
                <span className="truncate">{title}</span>
              </button>
              <button type="button" className={smallBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${title} up`}>
                ↑
              </button>
              <button type="button" className={smallBtn} onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`Move ${title} down`}>
                ↓
              </button>
              <button type="button" className={btn.danger} onClick={() => remove(i)}>
                Remove
              </button>
            </div>
            {isOpen && (
              <div className="border-t border-neutral-200 p-3 sm:p-4">
                <FieldGroup fields={sub} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} files={files} />
              </div>
            )}
          </div>
        );
      })}
      <div>
        <button type="button" onClick={add} className={`${smallBtn} mt-1`}>
          + Add {field.itemLabel ?? "item"}
        </button>
      </div>
    </fieldset>
  );
}

function MediaField({
  id,
  field,
  value,
  onChange,
  files,
}: {
  id: string;
  field: Field;
  value: string;
  onChange: (url: string, preview?: string) => void; // preview only for "document"
  files: FileRow[];
}) {
  const [picking, setPicking] = useState(false);
  const [status, setStatus] = useState("");
  const isImage = field.type === "image";
  const isDoc = field.type === "document";
  const accept = isImage ? IMAGE_TYPES : isDoc ? `${IMAGE_TYPES},application/pdf` : "application/pdf";
  const choices = files.filter((f) =>
    isImage ? f.mime.startsWith("image/") : isDoc ? f.mime.startsWith("image/") || f.mime === "application/pdf" : f.mime === "application/pdf",
  );
  const safeValue = value ? safeUrl(value) : null; // never render javascript: or other odd links
  const valueIsImage = /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(value);

  // For documents: an image is its own preview; a PDF's first page is rendered and uploaded.
  async function withPreview(url: string, isPdf: boolean, source: Blob | string) {
    if (!isDoc) return onChange(url);
    if (!isPdf) return onChange(url, url);
    onChange(url);
    setStatus("Making preview…");
    try {
      const png = await pdfFirstPage(source);
      const name = (typeof source === "string" ? "certificate" : (source as File).name.replace(/\.pdf$/i, "")) + "-preview.webp";
      const res = await uploadFile(new File([png], name, { type: "image/webp" }));
      if ("error" in res) return setStatus(`Preview: ${res.error}`);
      onChange(url, res.url);
      setStatus("");
    } catch {
      setStatus("Couldn't make a preview from this PDF. Upload an image in Preview image instead.");
    }
  }

  async function onUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setStatus("Uploading…");
    const res = await uploadFile(file);
    if ("error" in res) return setStatus(res.error);
    setStatus("");
    await withPreview(res.url, file.type === "application/pdf", file);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        {safeValue && (isImage || (isDoc && valueIsImage)) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={safeValue} alt="" className="size-16 rounded-md border border-neutral-200 object-cover" />
        )}
        {safeValue && !isImage && !(isDoc && valueIsImage) && (
          <a href={safeValue} target="_blank" rel="noreferrer" className="text-sm text-blue-700 underline">
            Open current file
          </a>
        )}
        <label className={`${smallBtn} cursor-pointer`}>
          Upload
          <input type="file" accept={accept} onChange={onUpload} className="sr-only" />
        </label>
        <button type="button" className={smallBtn} onClick={() => setPicking(!picking)} aria-expanded={picking}>
          {picking ? "Close library" : "Choose from library"}
        </button>
        {value && (
          <button type="button" className={btn.danger} onClick={() => (isDoc ? onChange("", "") : onChange(""))}>
            Clear
          </button>
        )}
        {status && <span className="text-xs text-neutral-600">{status}</span>}
      </div>
      <input id={id} type="url" value={value} onChange={(e) => onChange(e.target.value)} placeholder="or paste a URL" className={inputCls} />
      {picking && (
        <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto rounded-md border border-neutral-200 p-2 sm:grid-cols-6">
          {choices.length === 0 && (
            <p className="col-span-full text-sm text-neutral-500">No {isImage ? "images" : isDoc ? "images or PDFs" : "PDFs"} uploaded yet.</p>
          )}
          {choices.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setPicking(false);
                void withPreview(f.url, f.mime === "application/pdf", f.url);
              }}
              className={`overflow-hidden rounded border text-left text-xs ${f.url === value ? "border-neutral-900 ring-1 ring-neutral-900" : "border-neutral-200"}`}
              title={f.name}
            >
              {f.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.url} alt={f.name} className="aspect-square w-full object-cover" />
              ) : (
                <span className="block truncate p-2">{f.name}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
