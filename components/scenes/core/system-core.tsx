import type { ExperienceItem, ProjectItem, SkillGroup } from "@/lib/sections";
import { buildGraph } from "./graph";
import SkillNetwork from "./skill-network";

// 03 — The System Core: skills as an interactive network.
export default function SystemCore({
  groups,
  projects,
  jobs,
  initials,
}: {
  groups: SkillGroup[];
  projects: ProjectItem[];
  jobs: ExperienceItem[];
  initials: string;
}) {
  const graph = buildGraph(groups, projects, jobs);
  return (
    <section id="core" data-scene="core" aria-labelledby="core-title" className="relative overflow-hidden border-t border-line px-[4vw] py-28 md:py-36">
      <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="mb-4 font-mono text-xs tracking-[0.12em] text-signal clean:text-dim">{"// DIMENSION 03 — SYSTEM CORE"}</p>
          <h2
            id="core-title"
            data-bug-perch="text"
            data-scene-focus=""
            tabIndex={-1}
            className="font-display text-[clamp(52px,10vw,170px)] font-bold uppercase leading-[0.85] tracking-[-0.045em] outline-none"
          >
            System Core
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-dim">
          Every skill is a node. Lines show where skills were used together in real projects and jobs.
        </p>
      </div>
      {graph.skills.length ? (
        <SkillNetwork graph={graph} initials={initials} />
      ) : (
        <div className="border border-dashed border-line px-6 py-20 text-center font-mono text-xs tracking-[0.12em] text-dim">
          <p className="text-ink">CORE OFFLINE</p>
          <p className="mt-2">NO NODES REGISTERED</p>
        </div>
      )}
    </section>
  );
}
