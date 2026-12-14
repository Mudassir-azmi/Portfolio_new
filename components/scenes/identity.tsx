import RgbSplitImage from "@/components/effects/rgb-split-image";
import type { Profile } from "@/lib/sections";
import { safeUrl } from "@/lib/safe-url";

// 01 — Identity. Quieter, editorial: monochrome photo, large statement, facts.
export default function Identity({ profile, initials }: { profile: Profile; initials: string }) {
  const statement =
    profile.headline || [profile.role, profile.company && `at ${profile.company}`].filter(Boolean).join(" ") || profile.name;
  const facts = [
    ["Role", profile.role],
    ["Company", profile.company],
    ["Experience", profile.yearsExperience && `${profile.yearsExperience} years`],
    ["Location", profile.location],
    ["Status", profile.availability],
  ].filter(([, v]) => v) as [string, string][];
  const resume = safeUrl(profile.resume);

  return (
    <section id="identity" data-scene="identity" aria-labelledby="identity-title" className="relative border-t border-line bg-abyss px-[4vw] py-28 md:py-40">
      <div className="grid gap-14 md:grid-cols-12 md:gap-10">
        <figure className="group/rgb md:col-span-5">
          <div className="relative" data-displace="" data-bug-perch="" data-bug-label="the profile photo">
            {profile.photo ? (
              <RgbSplitImage
                src={profile.photo}
                alt={profile.name ? `Portrait of ${profile.name}` : "Portrait"}
                sizes="(min-width: 768px) 40vw, 92vw"
                className="aspect-[4/5] border border-line"
                imgClassName="grayscale contrast-125"
              />
            ) : (
              <div aria-hidden="true" className="flex aspect-[4/5] items-center justify-center border border-line bg-void bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.03)_0_1px,transparent_1px_4px)]">
                <span className="font-display text-[clamp(80px,14vw,220px)] font-bold tracking-[-0.06em] text-line">{initials}</span>
              </div>
            )}
            {/* corner marks */}
            <span aria-hidden="true" className="absolute -left-2 -top-2 size-4 border-l border-t border-signal clean:border-dim" />
            <span aria-hidden="true" className="absolute -bottom-2 -right-2 size-4 border-b border-r border-pulse clean:border-dim" />
          </div>
          <figcaption className="mt-4 flex justify-between font-mono text-[11px] tracking-[0.12em] text-dim">
            <span>SUBJECT_001 · MONO FEED</span>
            {profile.location && <span>{profile.location.toUpperCase()}</span>}
          </figcaption>
        </figure>

        <div className="flex flex-col justify-center md:col-span-6 md:col-start-7">
          <p className="mb-6 font-mono text-xs tracking-[0.12em] text-signal clean:text-dim">{"// DIMENSION 01 — IDENTITY"}</p>
          <h2
            id="identity-title"
            data-bug-perch="text"
            data-scene-focus=""
            tabIndex={-1}
            className="font-display text-[clamp(36px,5.2vw,76px)] font-bold leading-[1.02] tracking-[-0.03em] text-ink outline-none"
          >
            {statement}
          </h2>

          {profile.bio && <p className="mt-8 max-w-xl whitespace-pre-line text-lg leading-[1.7] text-dim">{profile.bio}</p>}

          {facts.length > 0 && (
            <dl className="mt-12 grid grid-cols-1 border-t border-line sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line py-3 sm:odd:border-r sm:odd:pr-6 sm:even:pl-6">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-dim">{k}</dt>
                  <dd className="text-right text-sm text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-10 flex flex-wrap gap-3">
            {resume && (
              <a
                href={resume}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 bg-ink px-5 font-mono text-xs uppercase tracking-[0.12em] text-void transition-colors hover:bg-pulse"
              >
                Download resume ↓
              </a>
            )}
            <a
              href="#contact"
              className="inline-flex min-h-11 items-center gap-2 border border-line px-5 font-mono text-xs uppercase tracking-[0.12em] text-ink transition-colors hover:border-ink"
            >
              Open channel →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
