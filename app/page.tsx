import { getSection } from "@/lib/content";
import { safeUrl } from "@/lib/safe-url";
import { siteUrl } from "@/lib/site-url";
import BootSequence from "@/components/boot/boot-sequence";
import SwarmRebuild from "@/components/boot/swarm-rebuild";
import Displacement from "@/components/effects/displacement";
import GlitchBug from "@/components/effects/glitch-bug";
import DistortionCursor from "@/components/effects/distortion-cursor";
import Noise from "@/components/effects/noise";
import RealityWipe from "@/components/effects/reality-wipe";
import ScreenTear from "@/components/effects/screen-tear";
import Scanlines from "@/components/effects/scanlines";
import SmoothScroll from "@/components/effects/smooth-scroll";
import DimensionNav from "@/components/portal/dimension-nav";
import { PortalProvider } from "@/components/portal/portal";
import { RealityProvider } from "@/components/reality/reality";
import Gallery from "@/components/scenes/gallery/gallery";
import Identity from "@/components/scenes/identity";
import Landing, { initialsOf } from "@/components/scenes/landing";
import Archive from "@/components/scenes/archive/archive";
import Contact from "@/components/scenes/contact/contact";
import SystemCore from "@/components/scenes/core/system-core";
import EndSequence from "@/components/scenes/end-sequence";

export default async function Home() {
  const [profile, site, projects, skills, experience, education, achievements, contact] = await Promise.all([
    getSection("profile"),
    getSection("site"),
    getSection("projects"),
    getSection("skills"),
    getSection("experience"),
    getSection("education"),
    getSection("achievements"),
    getSection("contact"),
  ]);
  const initials = site.initials || initialsOf(profile.name) || "GD";

  // Structured data so search engines understand who this page is about.
  const home = siteUrl().href;
  const personId = `${home}#person`;
  const person = {
    "@type": "Person",
    "@id": personId,
    name: profile.name || undefined,
    url: home,
    jobTitle: profile.role || undefined,
    description: profile.headline || undefined,
    image: safeUrl(profile.photo) || undefined,
    email: contact.email ? `mailto:${contact.email}` : undefined,
    worksFor: profile.company ? { "@type": "Organization", name: profile.company } : undefined,
    address: profile.location ? { "@type": "PostalAddress", addressLocality: profile.location } : undefined,
    alumniOf: [...new Set(education.items.map((e) => e.institution || e.university).filter(Boolean))].map((name) => ({
      "@type": "EducationalOrganization",
      name,
    })),
    knowsAbout: skills.groups.flatMap((g) => g.items).slice(0, 30),
    sameAs: contact.links.map((l) => safeUrl(l.url)).filter(Boolean),
    hasCredential: achievements.items
      .filter((a) => a.title)
      .map((a) => ({
        "@type": "EducationalOccupationalCredential",
        name: a.title,
        recognizedBy: a.issuer ? { "@type": "Organization", name: a.issuer } : undefined,
        url: safeUrl(a.url) || undefined,
      })),
  };
  const projectWorks = projects.items
    .filter((p) => p.title)
    .map((p) => ({
      "@type": "CreativeWork",
      name: p.title,
      description: p.summary || undefined,
      image: safeUrl(p.cover) || undefined,
      url: safeUrl(p.live) || safeUrl(p.github) || undefined,
      keywords: p.tech.length ? p.tech.join(", ") : undefined,
      creator: { "@id": personId },
    }));
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${home}#website`,
        url: home,
        name: site.title || profile.name || undefined,
        description: site.description || profile.headline || undefined,
        inLanguage: "en",
        publisher: { "@id": personId },
      },
      {
        "@type": "ProfilePage",
        "@id": `${home}#profile`,
        url: home,
        isPartOf: { "@id": `${home}#website` },
        mainEntity: { "@id": personId },
        hasPart: projectWorks.length ? projectWorks : undefined,
      },
      person,
    ],
  };

  return (
    <RealityProvider>
      <script
        type="application/ld+json"
        // escape "<" so content can never close the script tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <a
        href="#main"
        data-travel="native"
        className="sr-only z-[110] bg-ink px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-void focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <SmoothScroll />
      <BootSequence />
      <SwarmRebuild />
      <Noise />
      <Scanlines fixed />
      <Displacement />
      <ScreenTear />
      <RealityWipe />
      <DistortionCursor />
      <GlitchBug />
      <PortalProvider>
        <DimensionNav />
        <main id="main" tabIndex={-1} className="outline-none">
          <Landing profile={profile} site={site} />
          <Identity profile={profile} initials={initials} />
          <Gallery items={projects.items} />
          <SystemCore groups={skills.groups} projects={projects.items} jobs={experience.items} initials={initials} />
          <Archive jobs={experience.items} education={education.items} certs={achievements.items} />
          <Contact contact={contact} location={profile.location} />
        </main>
        <EndSequence name={profile.name} />
      </PortalProvider>
    </RealityProvider>
  );
}
