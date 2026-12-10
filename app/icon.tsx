import { ImageResponse } from "next/og";
import { getSection } from "@/lib/content";
import { shortInitials } from "@/lib/initials";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

// Favicon: the initials on black with a red/cyan split.
export default async function Icon() {
  const [site, profile] = await Promise.all([getSection("site"), getSection("profile")]);
  const text = (site.initials ? site.initials.slice(0, 2) : shortInitials(profile.name) || "GD").toUpperCase();
  const letter = { position: "absolute" as const, fontSize: 34, fontWeight: 700, letterSpacing: -2 };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#050505", position: "relative" }}>
        <div style={{ ...letter, color: "#ff244c", transform: "translateX(-2px)" }}>{text}</div>
        <div style={{ ...letter, color: "#00e5ff", transform: "translateX(2px)" }}>{text}</div>
        <div style={{ ...letter, color: "#f5f5f5" }}>{text}</div>
      </div>
    ),
    size,
  );
}
