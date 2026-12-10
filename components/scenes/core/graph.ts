import type { ExperienceItem, ProjectItem, SkillGroup } from "@/lib/sections";

export type Usage = { title: string; kind: "Project" | "Work" };
export type SkillNode = {
  id: string;
  name: string;
  group: number;
  x: number;
  y: number;
  angle: number; // radians, for label placement
  usedIn: Usage[];
  related: string[]; // skill ids used together somewhere
};
export type GroupNode = { id: string; name: string; index: number; x: number; y: number; skills: string[] };
export type Graph = {
  width: number;
  height: number;
  cx: number;
  cy: number;
  groups: GroupNode[];
  skills: SkillNode[];
  links: [string, string][]; // co-usage links between skills
};

// Skill ↔ tech matching. Names match exactly after normalising (case, spaces,
// dots, a trailing ".js"), plus a short list of known alternate names.
// No prefix matching: "Java" must never match "JavaScript".
const norm = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/(?<=.)\.?js$/, "") // "React.js" / "NodeJS" -> "react" / "node", but "JS" stays "js"
    .replace(/[^a-z0-9+#]/g, "");

// alternate name -> one shared key. Add entries here when two spellings mean the same thing.
const ALIASES: Record<string, string> = {
  js: "javascript",
  ecmascript: "javascript",
  ts: "typescript",
  llms: "llm",
  llmintegration: "llm",
  largelanguagemodels: "llm",
  generativeai: "genai",
  postgresql: "postgres",
  mongo: "mongodb",
  k8s: "kubernetes",
  msnet: "net",
  dotnet: "net",
  amazonwebservices: "aws",
  machinelearning: "ml",
  artificialintelligence: "ai",
  "cc++": "c++", // "C/C++"
  cpp: "c++",
  golang: "go",
};
const key = (s: string) => {
  const n = norm(s);
  return ALIASES[n] ?? n;
};
const matches = (a: string, b: string) => {
  const x = key(a);
  return x !== "" && x === key(b);
};

// Skills sit evenly on an outer ellipse in group order; each group node sits
// on an inner ellipse at the average angle of its skills, so nothing overlaps.
export function buildGraph(groups: SkillGroup[], projects: ProjectItem[], jobs: ExperienceItem[]): Graph {
  const width = 1200;
  const height = 780;
  const cx = width / 2;
  const cy = height / 2;
  const clean = groups
    .map((g) => ({ name: g.name.trim(), items: g.items.map((s) => s.trim()).filter(Boolean) }))
    .filter((g) => g.name && g.items.length);

  const sources: { title: string; kind: Usage["kind"]; tech: string[] }[] = [
    ...projects.filter((p) => p.title).map((p) => ({ title: p.title, kind: "Project" as const, tech: p.tech })),
    ...jobs.filter((j) => j.company || j.role).map((j) => ({ title: j.company || j.role, kind: "Work" as const, tech: j.tech })),
  ];

  const total = clean.reduce((n, g) => n + g.items.length, 0);
  const skills: SkillNode[] = [];
  const groupNodes: GroupNode[] = [];
  let k = 0;
  clean.forEach((g, gi) => {
    const ids: string[] = [];
    let sumX = 0;
    let sumY = 0;
    g.items.forEach((name, si) => {
      const angle = -Math.PI / 2 + ((k + 0.5) / total) * Math.PI * 2;
      k++;
      const id = `s${gi}-${si}`;
      ids.push(id);
      sumX += Math.cos(angle);
      sumY += Math.sin(angle);
      skills.push({
        id,
        name,
        group: gi,
        angle,
        x: cx + Math.cos(angle) * 400,
        y: cy + Math.sin(angle) * 285,
        usedIn: sources.filter((s) => s.tech.some((t) => matches(t, name))).map(({ title, kind }) => ({ title, kind })),
        related: [],
      });
    });
    const a = Math.atan2(sumY, sumX);
    groupNodes.push({ id: `g${gi}`, name: g.name, index: gi, x: cx + Math.cos(a) * 205, y: cy + Math.sin(a) * 145, skills: ids });
  });

  // Related = used together in the same project or job.
  const links: [string, string][] = [];
  for (let i = 0; i < skills.length; i++) {
    for (let j = i + 1; j < skills.length; j++) {
      const a = skills[i];
      const b = skills[j];
      if (a.usedIn.some((u) => b.usedIn.some((v) => v.title === u.title && v.kind === u.kind))) {
        a.related.push(b.id);
        b.related.push(a.id);
        links.push([a.id, b.id]);
      }
    }
  }

  return { width, height, cx, cy, groups: groupNodes, skills, links };
}
