import type { ProjectItem } from "@/lib/sections";

export type ProjectView = ProjectItem & { slug: string; code: string };

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

// Featured first (keeping admin order otherwise), with stable slugs and codes.
export function toViews(items: ProjectItem[]): ProjectView[] {
  const used = new Set<string>();
  const ordered = [...items.filter((p) => p.featured), ...items.filter((p) => !p.featured)].filter((p) => p.title.trim());
  return ordered.map((p, i) => {
    let slug = slugify(p.title) || `project-${i + 1}`;
    while (used.has(slug)) slug += "-x";
    used.add(slug);
    return { ...p, slug, code: `EXP-${String(i + 1).padStart(3, "0")}` };
  });
}
