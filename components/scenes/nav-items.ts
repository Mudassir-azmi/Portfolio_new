// The scenes, in page order. `id` is the section's element id and anchor target.
export type Dimension = { id: string; num: string; label: string };

export const ENTRY: Dimension = { id: "entry", num: "00", label: "Entry" };

export const DIMENSIONS: Dimension[] = [
  { id: "identity", num: "01", label: "Identity" },
  { id: "projects", num: "02", label: "Projects" },
  { id: "core", num: "03", label: "System Core" },
  { id: "archive", num: "04", label: "Archive" },
  { id: "contact", num: "05", label: "Contact" },
];

export const SCENES: Dimension[] = [ENTRY, ...DIMENSIONS];
