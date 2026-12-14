import type { MetadataRoute } from "next";
import { getLastUpdated, getSection } from "@/lib/content";
import { safeUrl } from "@/lib/safe-url";
import { siteUrl } from "@/lib/site-url";

// One page, dated by the last admin save, with its main images listed so they
// can show up in image search.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [lastModified, profile, projects] = await Promise.all([
    getLastUpdated(),
    getSection("profile"),
    getSection("projects"),
  ]);
  const images = [profile.photo, ...projects.items.map((p) => p.cover)]
    .map((u) => safeUrl(u))
    .filter((u): u is string => Boolean(u));
  return [
    {
      url: siteUrl().href,
      lastModified,
      changeFrequency: "monthly",
      priority: 1,
      images: images.length ? images : undefined,
    },
  ];
}
