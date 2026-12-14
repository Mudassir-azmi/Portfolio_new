// Single source of truth for site content: the admin forms are generated from
// SECTIONS, and the public site reads the matching types via getSection().
// Safe to import from client and server code.

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "url"
  | "email"
  | "month" // stored as "YYYY-MM"
  | "boolean"
  | "image" // URL of an uploaded image
  | "file" // URL of an uploaded file (e.g. resume PDF)
  | "document" // URL of an uploaded PDF or image; fills `previewField` with an image of it
  | "tags" // string[], typed comma-separated
  | "lines" // string[], one per line
  | "list"; // array of objects described by `fields`

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  help?: string;
  fields?: Field[]; // for "list"
  itemLabel?: string; // for "list": "Add <itemLabel>"
  titleField?: string; // for "list": field shown as the item's title
  previewField?: string; // for "document": sibling image field that gets the auto-made preview
};

// ---- data types -----------------------------------------------------------

export type Profile = {
  name: string;
  headline: string;
  role: string;
  company: string;
  bio: string;
  location: string;
  photo: string;
  yearsExperience: string;
  resume: string;
  availability: string;
};

export type EducationItem = {
  degree: string;
  field: string;
  institution: string;
  university: string;
  location: string;
  start: string;
  end: string;
  score: string;
  description: string;
};

export type ExperienceItem = {
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  current: boolean;
  summary: string;
  highlights: string[];
  tech: string[];
  url: string;
};

export type Screenshot = { image: string; caption: string };

export type ProjectItem = {
  title: string;
  summary: string;
  description: string;
  role: string;
  year: string;
  tech: string[];
  cover: string;
  screenshots: Screenshot[];
  github: string;
  live: string;
  featured: boolean;
};

export type SkillGroup = { name: string; items: string[] };

export type AchievementItem = {
  title: string;
  issuer: string;
  date: string;
  url: string;
  description: string;
  certificate?: string; // PDF or image (older items may not have it)
  preview?: string; // image shown on the site
};

export type ContactLink = { label: string; url: string };

export type SectionData = {
  profile: Profile;
  education: { items: EducationItem[] };
  experience: { items: ExperienceItem[] };
  projects: { items: ProjectItem[] };
  skills: { groups: SkillGroup[] };
  achievements: { items: AchievementItem[] };
  contact: { email: string; phone: string; message: string; links: ContactLink[] };
  site: {
    title: string;
    initials: string;
    description: string;
    keywords: string[];
    twitter: string;
    googleVerification: string;
    bingVerification: string;
  };
};

export type SectionKey = keyof SectionData;

export const DEFAULTS: SectionData = {
  profile: {
    name: "",
    headline: "",
    role: "",
    company: "",
    bio: "",
    location: "",
    photo: "",
    yearsExperience: "",
    resume: "",
    availability: "",
  },
  education: { items: [] },
  experience: { items: [] },
  projects: { items: [] },
  skills: { groups: [] },
  achievements: { items: [] },
  contact: { email: "", phone: "", message: "", links: [] },
  site: { title: "", initials: "", description: "", keywords: [], twitter: "", googleVerification: "", bingVerification: "" },
};

// ---- form definitions -----------------------------------------------------

export type SectionDef = {
  key: SectionKey;
  label: string;
  description: string;
  fields: Field[];
};

export const SECTIONS: SectionDef[] = [
  {
    key: "profile",
    label: "Profile",
    description: "Who you are. Shown on the landing scene and in Identity.",
    fields: [
      { name: "name", label: "Full name", type: "text" },
      { name: "headline", label: "Headline", type: "text", placeholder: "e.g. Building healthcare software", help: "One line under your name." },
      { name: "role", label: "Current role", type: "text", placeholder: "Software Engineer" },
      { name: "company", label: "Current company", type: "text" },
      { name: "bio", label: "Bio", type: "textarea", help: "2–4 sentences." },
      { name: "location", label: "City", type: "text", help: "Optional." },
      { name: "yearsExperience", label: "Years of experience", type: "text", placeholder: "e.g. 2+" },
      { name: "availability", label: "Availability", type: "text", placeholder: "e.g. Open to opportunities", help: "Leave empty to hide." },
      { name: "photo", label: "Photo", type: "image", help: "Shown in black and white." },
      { name: "resume", label: "Resume (PDF)", type: "file", help: "Adds a download button." },
    ],
  },
  {
    key: "education",
    label: "Education",
    description: "Degrees and courses. Shown in the Archive.",
    fields: [
      {
        name: "items",
        label: "Education",
        type: "list",
        itemLabel: "education",
        titleField: "degree",
        fields: [
          { name: "degree", label: "Degree / course", type: "text", placeholder: "e.g. B.Tech" },
          { name: "field", label: "Field of study", type: "text" },
          { name: "institution", label: "Institution", type: "text" },
          { name: "university", label: "University / board", type: "text", help: "Optional." },
          { name: "location", label: "City", type: "text" },
          { name: "start", label: "Start", type: "text", placeholder: "YYYY-MM or YYYY" },
          { name: "end", label: "End", type: "text", placeholder: "YYYY-MM or YYYY" },
          { name: "score", label: "Score", type: "text", placeholder: "e.g. 8.2 CGPA", help: "Optional." },
          { name: "description", label: "Notes", type: "textarea", help: "Optional." },
        ],
      },
    ],
  },
  {
    key: "experience",
    label: "Experience",
    description: "Jobs and internships, newest first. Shown in the Archive.",
    fields: [
      {
        name: "items",
        label: "Experience",
        type: "list",
        itemLabel: "job",
        titleField: "company",
        fields: [
          { name: "role", label: "Job title", type: "text" },
          { name: "company", label: "Company", type: "text" },
          { name: "location", label: "City / remote", type: "text" },
          { name: "start", label: "Start", type: "text", placeholder: "YYYY-MM or YYYY" },
          { name: "end", label: "End", type: "text", placeholder: "YYYY-MM or YYYY", help: "Leave empty if current." },
          { name: "current", label: "I currently work here", type: "boolean" },
          { name: "summary", label: "What you work on", type: "textarea" },
          { name: "highlights", label: "Achievements", type: "lines", help: "One per line." },
          { name: "tech", label: "Tech used", type: "tags", help: "Comma-separated." },
          { name: "url", label: "Company website", type: "url" },
        ],
      },
    ],
  },
  {
    key: "projects",
    label: "Projects",
    description: "Shown in the Glitch Gallery. Featured projects get the large slots.",
    fields: [
      {
        name: "items",
        label: "Projects",
        type: "list",
        itemLabel: "project",
        titleField: "title",
        fields: [
          { name: "title", label: "Name", type: "text" },
          { name: "summary", label: "One-line summary", type: "text" },
          { name: "description", label: "Description", type: "textarea" },
          { name: "role", label: "Your role", type: "text" },
          { name: "year", label: "Year", type: "text", placeholder: "2026" },
          { name: "tech", label: "Tech stack", type: "tags", help: "Comma-separated." },
          { name: "featured", label: "Featured", type: "boolean" },
          { name: "cover", label: "Cover image", type: "image" },
          {
            name: "screenshots",
            label: "Screenshots",
            type: "list",
            itemLabel: "screenshot",
            titleField: "caption",
            fields: [
              { name: "image", label: "Image", type: "image" },
              { name: "caption", label: "Caption", type: "text" },
            ],
          },
          { name: "github", label: "GitHub link", type: "url" },
          { name: "live", label: "Live link", type: "url" },
        ],
      },
    ],
  },
  {
    key: "skills",
    label: "Skills",
    description: "Grouped skills. Drawn as the System Core network.",
    fields: [
      {
        name: "groups",
        label: "Skill groups",
        type: "list",
        itemLabel: "group",
        titleField: "name",
        fields: [
          { name: "name", label: "Group", type: "text", placeholder: "e.g. Frontend" },
          { name: "items", label: "Skills", type: "tags", help: "Comma-separated." },
        ],
      },
    ],
  },
  {
    key: "achievements",
    label: "Achievements",
    description: "Certifications, awards, hackathons. Shown in the Archive.",
    fields: [
      {
        name: "items",
        label: "Achievements",
        type: "list",
        itemLabel: "achievement",
        titleField: "title",
        fields: [
          { name: "title", label: "Title", type: "text" },
          { name: "issuer", label: "Issued by", type: "text" },
          { name: "date", label: "Date", type: "text", placeholder: "YYYY-MM or YYYY" },
          { name: "url", label: "Verification link", type: "url", help: "Optional. e.g. Credly or the issuer's verify page." },
          {
            name: "certificate",
            label: "Certificate",
            type: "document",
            previewField: "preview",
            help: "Upload the PDF or an image. A PDF's first page becomes the preview automatically.",
          },
          { name: "preview", label: "Preview image", type: "image", help: "Filled in for you. Replace it if you want a different picture." },
          { name: "description", label: "Notes", type: "textarea" },
        ],
      },
    ],
  },
  {
    key: "contact",
    label: "Contact",
    description: "The communication terminal.",
    fields: [
      { name: "email", label: "Public email", type: "email" },
      { name: "phone", label: "Phone", type: "text", help: "Optional. Leave empty to hide." },
      { name: "message", label: "Short note", type: "textarea", help: "Shown above the links." },
      {
        name: "links",
        label: "Links",
        type: "list",
        itemLabel: "link",
        titleField: "label",
        fields: [
          { name: "label", label: "Label", type: "text", placeholder: "LinkedIn" },
          { name: "url", label: "URL", type: "url" },
        ],
      },
    ],
  },
  {
    key: "site",
    label: "Site",
    description: "Browser title, logo initials and search engine settings.",
    fields: [
      { name: "title", label: "Site title", type: "text" },
      { name: "initials", label: "Logo initials", type: "text", placeholder: "e.g. MMA" },
      { name: "description", label: "Search description", type: "textarea", help: "About 150 characters." },
      { name: "keywords", label: "Search keywords", type: "tags", placeholder: "e.g. software engineer, full stack, healthcare", help: "Extra search terms. Your name, role and top skills are added automatically." },
      { name: "twitter", label: "X / Twitter handle", type: "text", placeholder: "@handle", help: "Optional. Credits you on shared link cards." },
      { name: "googleVerification", label: "Google Search Console code", type: "text", help: "Optional. The content value of Google's HTML-tag verification." },
      { name: "bingVerification", label: "Bing Webmaster code", type: "text", help: "Optional. The content value of Bing's msvalidate.01 tag." },
    ],
  },
];

export const SECTION_KEYS = SECTIONS.map((s) => s.key);

export function isSectionKey(key: string): key is SectionKey {
  return (SECTION_KEYS as string[]).includes(key);
}

// Fill missing fields with defaults (stored data may predate a new field).
export function withDefaults<K extends SectionKey>(key: K, data: unknown): SectionData[K] {
  const base = DEFAULTS[key];
  if (!data || typeof data !== "object" || Array.isArray(data)) return structuredClone(base);
  return { ...structuredClone(base), ...(data as object) } as SectionData[K];
}

// Empty values for a new list item.
export function emptyItem(fields: Field[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.name, emptyValue(f)]));
}

function emptyValue(f: Field): unknown {
  switch (f.type) {
    case "boolean":
      return false;
    case "tags":
    case "lines":
    case "list":
      return [];
    default:
      return "";
  }
}

// Trim strings and drop empty tags/lines before saving.
export function clean(fields: Field[], value: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...value };
  for (const f of fields) {
    const v = value[f.name];
    if (f.type === "tags" || f.type === "lines") {
      out[f.name] = Array.isArray(v) ? v.map((s) => String(s).trim()).filter(Boolean) : [];
    } else if (f.type === "list") {
      out[f.name] = Array.isArray(v)
        ? v.map((item) => clean(f.fields ?? [], (item ?? {}) as Record<string, unknown>))
        : [];
    } else if (f.type === "boolean") {
      out[f.name] = Boolean(v);
    } else if (typeof v === "string") {
      out[f.name] = v.trim();
    } else if (v == null) {
      out[f.name] = "";
    }
  }
  return out;
}
