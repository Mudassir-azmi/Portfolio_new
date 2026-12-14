import type { AchievementItem, EducationItem, ExperienceItem } from "@/lib/sections";
import ArchiveLog from "./archive-log";
import { buildRecords } from "./records";

// 04 — Digital Archive: experience, education and certifications as a system log.
export default function Archive({
  jobs,
  education,
  certs,
}: {
  jobs: ExperienceItem[];
  education: EducationItem[];
  certs: AchievementItem[];
}) {
  const records = buildRecords(jobs, education, certs);
  return (
    <section id="archive" data-scene="archive" aria-labelledby="archive-title" className="relative border-t border-line bg-abyss px-[4vw] py-28 md:py-36">
      <div className="mb-14 grid gap-6 md:grid-cols-12">
        <div className="md:col-span-8">
          <p className="mb-4 font-mono text-xs tracking-[0.12em] text-signal clean:text-dim">{"// DIMENSION 04 — DIGITAL ARCHIVE"}</p>
          <h2
            id="archive-title"
            data-bug-perch="text"
            data-scene-focus=""
            tabIndex={-1}
            className="font-display text-[clamp(52px,10vw,170px)] font-bold uppercase leading-[0.85] tracking-[-0.045em] outline-none"
          >
            Archive
          </h2>
        </div>
        <p className="self-end text-sm leading-relaxed text-dim md:col-span-4">
          Work, education and certifications, recovered from the system log. Newest records first. Open one to read it in full.
        </p>
      </div>
      {records.length ? (
        <ArchiveLog records={records} />
      ) : (
        <p className="border border-dashed border-line px-6 py-20 text-center font-mono text-xs tracking-[0.12em] text-dim">LOG EMPTY · NO RECORDS RECOVERED</p>
      )}
    </section>
  );
}
