"use client";

import { useState, type ChangeEvent } from "react";
import { uploadFile } from "./upload";
import { btn, IMAGE_TYPES } from "./ui";

// Uploads go straight from the browser to Neon Object Storage via a signed URL.
export default function MediaUploader() {
  const [status, setStatus] = useState("");

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    for (const file of files) {
      setStatus(`Uploading ${file.name}…`);
      const res = await uploadFile(file);
      if ("error" in res) return setStatus(res.error);
    }
    setStatus(files.length ? "Done" : "");
  }

  return (
    <div className="flex items-center gap-3">
      <label className={`${btn.primary} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neutral-900`}>
        Upload files
        <input type="file" accept={`${IMAGE_TYPES},application/pdf`} multiple onChange={onChange} className="sr-only" />
      </label>
      {status && <span className="text-sm text-neutral-600">{status}</span>}
    </div>
  );
}
