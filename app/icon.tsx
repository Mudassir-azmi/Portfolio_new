import { ImageResponse } from "next/og";
import { getSection } from "@/lib/content";
import { shortInitials } from "@/lib/initials";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

// The initials on black with a red/cyan split, drawn at any square size.
// Shared by the favicon, the Apple touch icon and the web manifest icons.
export async function renderIcon(px: number) {
  const [site, profile] = await Promise.all([getSection("site"), getSection("profile")]);
  const text = (site.initials ? site.initials.slice(0, 2) : shortInitials(profile.name) || "GD").toUpperCase();
  const k = px / 64;
  const letter = { position: "absolute" as const, fontSize: 34 * k, fontWeight: 700, letterSpacing: -2 * k };
  const shift = 2 * k;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#050505", position: "relative" }}>
        <div style={{ ...letter, color: "#ff244c", transform: `translateX(-${shift}px)` }}>{text}</div>
        <div style={{ ...letter, color: "#00e5ff", transform: `translateX(${shift}px)` }}>{text}</div>
        <div style={{ ...letter, color: "#f5f5f5" }}>{text}</div>
      </div>
    ),
    { width: px, height: px },
  );
}

export default function Icon() {
  return renderIcon(size.width);
}
