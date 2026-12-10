"use client";

import { useCallback, useEffect, useState } from "react";
import { getLenis } from "@/components/effects/smooth-scroll";
import ProjectCard from "./project-card";
import ProjectDetail from "./project-detail";
import type { ProjectView } from "./types";

type Slot = { col: string; aspect: string; sizes: string };

// Asymmetric placement: featured projects take wide slots alternating sides,
// the rest cycle through staggered sizes. Single column on mobile.
function slotFor(p: ProjectView, featuredIndex: number, restIndex: number): Slot {
  if (p.featured) {
    return {
      col: featuredIndex % 2 ? "md:col-span-8 md:col-start-5" : "md:col-span-8",
      aspect: "aspect-[16/10]",
      sizes: "(min-width: 768px) 66vw, 100vw",
    };
  }
  const cycle: Slot[] = [
    { col: "md:col-span-5", aspect: "aspect-[4/5]", sizes: "(min-width: 768px) 42vw, 100vw" },
    { col: "md:col-span-6 md:col-start-7 md:mt-24", aspect: "aspect-[16/11]", sizes: "(min-width: 768px) 50vw, 100vw" },
    { col: "md:col-span-4 md:col-start-2", aspect: "aspect-square", sizes: "(min-width: 768px) 34vw, 100vw" },
    { col: "md:col-span-6 md:col-start-7 md:-mt-10", aspect: "aspect-[16/10]", sizes: "(min-width: 768px) 50vw, 100vw" },
  ];
  return cycle[restIndex % cycle.length];
}

const HASH_PREFIX = "#project-";

export default function GalleryGrid({ projects }: { projects: ProjectView[] }) {
  const [open, setOpen] = useState<number | null>(null);

  const indexFromHash = useCallback(() => {
    if (!location.hash.startsWith(HASH_PREFIX)) return -1;
    const slug = decodeURIComponent(location.hash.slice(HASH_PREFIX.length));
    return projects.findIndex((p) => p.slug === slug);
  }, [projects]);

  const openAt = (i: number) => {
    history.pushState({ gdProject: true }, "", `${HASH_PREFIX}${projects[i].slug}`);
    setOpen(i);
  };

  const navigate = (i: number) => {
    history.replaceState(history.state, "", `${HASH_PREFIX}${projects[i].slug}`);
    setOpen(i);
  };

  const close = () => {
    if (history.state?.gdProject) history.back(); // popstate below closes it
    else {
      history.replaceState(null, "", "#projects");
      setOpen(null);
    }
  };

  // Back/forward buttons, and opening from a shared link (#project-<slug>).
  useEffect(() => {
    const sync = () => {
      const i = indexFromHash();
      setOpen(i >= 0 ? i : null);
    };
    window.addEventListener("popstate", sync);
    queueMicrotask(() => {
      if (indexFromHash() < 0) return;
      const section = document.getElementById("projects");
      if (section) {
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(section, { immediate: true, force: true });
        else section.scrollIntoView();
      }
      sync();
    });
    return () => window.removeEventListener("popstate", sync);
  }, [indexFromHash]);

  const slots: Slot[] = [];
  for (let i = 0, f = 0, r = 0; i < projects.length; i++) {
    slots.push(projects[i].featured ? slotFor(projects[i], f++, r) : slotFor(projects[i], f, r++));
  }

  return (
    <>
      <ul className="grid grid-cols-1 gap-y-14 md:grid-cols-12 md:gap-x-6 md:gap-y-20">
        {projects.map((p, i) => (
          <li key={p.slug} className={slots[i].col}>
            <ProjectCard project={p} aspect={slots[i].aspect} sizes={slots[i].sizes} onOpen={() => openAt(i)} />
          </li>
        ))}
      </ul>
      <ProjectDetail projects={projects} index={open} onClose={close} onNavigate={navigate} />
    </>
  );
}
