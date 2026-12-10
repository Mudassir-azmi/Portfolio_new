// Turns the first page of a PDF into an image, in the browser (admin only).
// PDF.js is loaded on first use, so it never ships to the public site.

let worker: Worker | null = null;

export async function pdfFirstPage(src: Blob | string, width = 1600): Promise<Blob> {
  const pdfjs = await import("pdfjs-dist");
  if (!worker) {
    worker = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
    pdfjs.GlobalWorkerOptions.workerPort = worker;
  }

  const bytes =
    typeof src === "string"
      ? await fetch(src).then((r) => {
          if (!r.ok) throw new Error(`Could not download the PDF (${r.status})`);
          return r.arrayBuffer();
        })
      : await src.arrayBuffer();

  const task = pdfjs.getDocument({ data: new Uint8Array(bytes) });
  try {
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const scale = Math.min(3, width / page.getViewport({ scale: 1 }).width);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the preview"))), "image/webp", 0.9),
    );
  } finally {
    await task.destroy();
  }
}
