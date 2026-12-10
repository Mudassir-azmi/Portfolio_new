import type { AchievementItem, EducationItem, ExperienceItem } from "@/lib/sections";

export type RecordKind = "WORK" | "EDU" | "CERT";
export type ArchiveRecord = {
  id: string; // REC-0001 = oldest
  kind: RecordKind;
  title: string;
  org: string;
  when: string; // "2025.07 → 2025.09", "2025.07 → NOW", "DATE PENDING"
  current: boolean;
  location: string;
  summary: string;
  highlights: string[];
  tech: string[];
  score: string;
  url: string;
  certificate: string; // CERT only: PDF or image
  preview: string; // CERT only: image of the certificate
};

// "2025-07" → 2025*12+6, "2025" → mid-year. Empty → null.
function parse(d: string): number | null {
  const m = /^(\d{4})(?:-(\d{1,2}))?/.exec(d.trim());
  if (!m) return null;
  return Number(m[1]) * 12 + (m[2] ? Number(m[2]) - 1 : 6);
}
const fmt = (d: string) => d.trim().replace("-", ".");

function range(start: string, end: string, current: boolean) {
  if (current) return start ? `${fmt(start)} → NOW` : "ACTIVE · NOW";
  if (start && end && start !== end) return `${fmt(start)} → ${fmt(end)}`;
  if (end || start) return fmt(end || start);
  return "DATE PENDING";
}

export function buildRecords(jobs: ExperienceItem[], edu: EducationItem[], certs: AchievementItem[]): ArchiveRecord[] {
  type Draft = Omit<ArchiveRecord, "id"> & { sort: number };
  const drafts: Draft[] = [
    ...jobs
      .filter((j) => j.role || j.company)
      .map((j) => ({
        kind: "WORK" as const,
        title: j.role || j.company,
        org: j.role ? j.company : "",
        when: range(j.start, j.end, j.current),
        current: j.current,
        location: j.location,
        summary: j.summary,
        highlights: j.highlights,
        tech: j.tech,
        score: "",
        url: j.url,
        certificate: "",
        preview: "",
        sort: j.current ? Infinity : parse(j.end) ?? parse(j.start) ?? Number.MAX_SAFE_INTEGER,
      })),
    ...edu
      .filter((e) => e.degree || e.institution)
      .map((e) => ({
        kind: "EDU" as const,
        title: [e.degree, e.field].filter(Boolean).join(" — "),
        org: [e.institution, e.university].filter(Boolean).join(", "),
        when: range(e.start, e.end, false),
        current: false,
        location: e.location,
        summary: e.description,
        highlights: [],
        tech: [],
        score: e.score,
        url: "",
        certificate: "",
        preview: "",
        sort: parse(e.end) ?? parse(e.start) ?? Number.MAX_SAFE_INTEGER,
      })),
    ...certs
      .filter((c) => c.title)
      .map((c) => ({
        kind: "CERT" as const,
        title: c.title,
        org: c.issuer,
        when: range("", c.date, false),
        current: false,
        location: "",
        summary: c.description,
        highlights: [],
        tech: [],
        score: "",
        url: c.url,
        certificate: c.certificate ?? "",
        preview: c.preview ?? "",
        sort: parse(c.date) ?? Number.MAX_SAFE_INTEGER,
      })),
  ];

  // Newest first; current, then undated, then by date. IDs count up from the oldest.
  drafts.sort((a, b) => b.sort - a.sort);
  return drafts.map(({ sort: _sort, ...r }, i) => ({ ...r, id: `REC-${String(drafts.length - i).padStart(4, "0")}` }));
}
