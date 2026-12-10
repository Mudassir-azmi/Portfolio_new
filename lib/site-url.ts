// Public address of the site, used for absolute links (sitemap, social previews,
// structured data). Set NEXT_PUBLIC_SITE_URL once you have a domain; on Vercel
// the production URL is picked up automatically.
export function siteUrl(): URL {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}
