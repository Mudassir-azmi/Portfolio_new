import type { Metadata } from "next";
import { Inter, Space_Grotesk, Space_Mono } from "next/font/google";
import { getSection } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const display = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "700"],
});
const mono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});
const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const [site, profile] = await Promise.all([getSection("site"), getSection("profile")]);
  const title = site.title || [profile.name, profile.role].filter(Boolean).join(" · ") || "Portfolio";
  const description =
    site.description ||
    profile.headline ||
    ([profile.role, profile.company && `at ${profile.company}`].filter(Boolean).join(" ") || undefined);
  return {
    metadataBase: siteUrl(),
    title: { default: title, template: `%s · ${profile.name || title}` },
    description,
    alternates: { canonical: "/" },
    openGraph: { type: "profile", url: "/", siteName: profile.name || title, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

// Runs before first paint: picks Reality Mode (saved choice, else Clean for
// reduced-motion users, else Glitch), marks the boot intro as already seen, and
// flags weak devices / data-saver as low power (drops grain and particles).
const beforePaint = `(function(){try{var d=document.documentElement;var m=localStorage.getItem("gd-reality");if(m!=="glitch"&&m!=="clean")m=matchMedia("(prefers-reduced-motion: reduce)").matches?"clean":"glitch";d.setAttribute("data-reality",m);if(sessionStorage.getItem("gd-boot"))d.setAttribute("data-boot","seen");var n=navigator,c=n.connection;if((c&&c.saveData)||(n.hardwareConcurrency&&n.hardwareConcurrency<4)||(n.deviceMemory&&n.deviceMemory<=2))d.setAttribute("data-lowpower","")}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-reality="glitch"
      suppressHydrationWarning
      className={`${display.variable} ${mono.variable} ${sans.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: beforePaint }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
