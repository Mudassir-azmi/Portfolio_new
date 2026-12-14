import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, Space_Mono } from "next/font/google";
import { getSeo } from "@/lib/seo";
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

export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
};

export async function generateMetadata(): Promise<Metadata> {
  const { site, profile, name, title, description, keywords, twitter } = await getSeo();
  const [firstName, ...rest] = (profile.name || "").trim().split(/\s+/);
  return {
    metadataBase: siteUrl(),
    title: { default: title, template: `%s · ${name}` },
    description,
    applicationName: name,
    keywords,
    authors: [{ name, url: siteUrl().href }],
    creator: name,
    publisher: name,
    category: "portfolio",
    alternates: { canonical: "/" },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    openGraph: {
      type: "profile",
      url: "/",
      siteName: name,
      title,
      description,
      locale: "en_US",
      firstName: firstName || undefined,
      lastName: rest.join(" ") || undefined,
    },
    twitter: { card: "summary_large_image", title, description, creator: twitter, site: twitter },
    verification: {
      google: site.googleVerification || undefined,
      other: site.bingVerification ? { "msvalidate.01": site.bingVerification } : undefined,
    },
    formatDetection: { telephone: false, email: false, address: false },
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
