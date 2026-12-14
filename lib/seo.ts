import "server-only";
import { getSection } from "./content";

// Title, description and keywords shared by page metadata, the web manifest and
// structured data, so search results and link previews always agree.
export async function getSeo() {
  const [site, profile, skills] = await Promise.all([getSection("site"), getSection("profile"), getSection("skills")]);
  const name = profile.name || site.title || "Portfolio";
  const title = site.title || [profile.name, profile.role].filter(Boolean).join(" · ") || "Portfolio";
  const description = trimTo(
    site.description ||
      profile.headline ||
      [profile.role, profile.company && `at ${profile.company}`, profile.location && `in ${profile.location}`]
        .filter(Boolean)
        .join(" ") ||
      `Portfolio of ${name}.`,
    160,
  );
  const keywords = unique([
    ...(site.keywords ?? []),
    profile.name,
    profile.role,
    profile.company,
    profile.location,
    ...skills.groups.flatMap((g) => g.items).slice(0, 15),
    "portfolio",
  ]);
  const twitter = site.twitter ? `@${site.twitter.replace(/^@/, "").trim()}` : undefined;
  return { site, profile, name, title, description, keywords, twitter };
}

function trimTo(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

function unique(values: (string | undefined)[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const t = v?.trim();
    if (t && !seen.has(t.toLowerCase())) {
      seen.add(t.toLowerCase());
      out.push(t);
    }
  }
  return out;
}
