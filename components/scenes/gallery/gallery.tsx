import type { ProjectItem } from "@/lib/sections";
import GalleryGrid from "./gallery-grid";
import { toViews } from "./types";

// 02 — The Glitch Gallery.
export default function Gallery({ items }: { items: ProjectItem[] }) {
  const projects = toViews(items);
  const featured = projects.filter((p) => p.featured).length;

  return (
    <section id="projects" data-scene="projects" aria-labelledby="projects-title" className="relative border-t border-line px-[4vw] py-28 md:py-36">
      <div className="mb-16 grid gap-8 md:mb-24 md:grid-cols-12">
        <div className="md:col-span-8">
          <p className="mb-4 font-mono text-xs tracking-[0.12em] text-signal clean:text-dim">{"// DIMENSION 02 — THE GLITCH GALLERY"}</p>
          <h2
            id="projects-title"
            data-bug-perch="text"
            data-scene-focus=""
            tabIndex={-1}
            className="font-display text-[clamp(56px,11vw,180px)] font-bold uppercase leading-[0.85] tracking-[-0.045em] outline-none"
          >
            Projects
          </h2>
        </div>
        <dl className="grid grid-cols-2 content-end gap-x-8 gap-y-3 font-mono text-xs tracking-[0.08em] md:col-span-4">
          <div className="border-t border-line pt-2">
            <dt className="text-dim">RECORDS</dt>
            <dd className="text-ink">{String(projects.length).padStart(2, "0")}</dd>
          </div>
          <div className="border-t border-line pt-2">
            <dt className="text-dim">FEATURED</dt>
            <dd className="text-ink">{String(featured).padStart(2, "0")}</dd>
          </div>
          <p className="col-span-2 font-sans text-sm leading-relaxed tracking-normal text-dim">
            Archived experiments. Hover to inspect a signal, select one to open the full record.
          </p>
        </dl>
      </div>

      {projects.length ? (
        <GalleryGrid projects={projects} />
      ) : (
        <div className="border border-dashed border-line px-6 py-20 text-center font-mono text-xs tracking-[0.12em] text-dim">
          <p className="text-ink">ARCHIVE EMPTY</p>
          <p className="mt-2">0 EXPERIMENTS INDEXED · RECORDS PENDING</p>
        </div>
      )}
    </section>
  );
}
