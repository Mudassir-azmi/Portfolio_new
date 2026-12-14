import type { MetadataRoute } from "next";
import { getSeo } from "@/lib/seo";

// Web app manifest: name, colours and icons used when the site is installed or
// pinned, and read by some crawlers.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { name, title, description } = await getSeo();
  return {
    name: title,
    short_name: name.length > 12 ? name.split(/\s+/)[0] : name,
    description,
    start_url: "/",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    icons: [
      { src: "/icon", sizes: "64x64", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
