import { ImageResponse } from "next/og";
import { getSection } from "@/lib/content";

export const alt = "Portfolio preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The card shown when the site is shared (LinkedIn, X, Slack, WhatsApp...).
export default async function OpengraphImage() {
  const [profile, site] = await Promise.all([getSection("profile"), getSection("site")]);
  const name = (profile.name || site.title || "Portfolio").toUpperCase();
  const role = [profile.role, profile.company && `@ ${profile.company}`].filter(Boolean).join(" ");
  const fontSize = Math.min(150, Math.floor(1900 / Math.max(8, name.length)));
  const title = { position: "absolute" as const, top: 0, left: 0, fontSize, fontWeight: 700, letterSpacing: -6, lineHeight: 1 };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#050505",
          backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 4px)",
          color: "#f5f5f5",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 4, color: "#85858f" }}>
          <span style={{ color: "#ff244c" }}>{"// SIGNAL DETECTED"}</span>
          <span>THE GLITCH DIMENSION</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", position: "relative", height: fontSize * 1.05 }}>
            <div style={{ ...title, color: "#ff244c", transform: "translateX(-7px)" }}>{name}</div>
            <div style={{ ...title, color: "#00e5ff", transform: "translateX(7px)" }}>{name}</div>
            <div style={{ ...title, color: "#f5f5f5" }}>{name}</div>
          </div>
          {role && <div style={{ display: "flex", marginTop: 28, fontSize: 36, color: "#85858f" }}>{role}</div>}
        </div>

        <div style={{ display: "flex", height: 4, width: "100%" }}>
          <div style={{ flex: 3, background: "#ff244c" }} />
          <div style={{ flex: 1, background: "#00e5ff" }} />
          <div style={{ flex: 6, background: "#292932" }} />
        </div>
      </div>
    ),
    size,
  );
}
