import { getSection } from "@/lib/content";
import { safeUrl } from "@/lib/safe-url";
import { siteUrl } from "@/lib/site-url";
import BootSequence from "@/components/boot/boot-sequence";
import Displacement from "@/components/effects/displacement";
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
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name || undefined,
    url: siteUrl().href,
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
  };

  return (
    <RealityProvider>
      <script
        type="application/ld+json"
        // escape "<" so content can never close the script tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }}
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
      <Noise />
      <Scanlines fixed />
      <Displacement />
      <ScreenTear />
      <RealityWipe />
      <DistortionCursor />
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
