import GlitchText from "@/components/effects/glitch-text";
import type { SectionData } from "@/lib/sections";
import { safeUrl } from "@/lib/safe-url";
import ConnectionStatus from "./connection-status";
import CopyEmail from "./copy-email";
import TransmitForm from "./transmit-form";
import { FX } from "@/lib/effects-config";

// 05 — Contact: a communication terminal.
export default function Contact({ contact, location }: { contact: SectionData["contact"]; location: string }) {
  const links = contact.links
    .map((l) => ({ label: l.label || "Link", url: safeUrl(l.url) }))
    .filter((l): l is { label: string; url: string } => Boolean(l.url));
  const email = contact.email.trim();

  return (
    <section id="contact" data-scene="contact" aria-labelledby="contact-title" className="relative overflow-hidden border-t border-line px-[4vw] py-28 md:py-36">
      {/* faint red/cyan light */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-10 size-[520px] rounded-full bg-signal/10 blur-[120px] clean:hidden" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 bottom-0 size-[440px] rounded-full bg-pulse/10 blur-[120px] clean:hidden" />

      <div className="relative grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="mb-4 font-mono text-xs tracking-[0.12em] text-signal clean:text-dim">{"// DIMENSION 05 — COMMUNICATION TERMINAL"}</p>
          <GlitchText
            as="h2"
            id="contact-title"
            data-scene-focus=""
            data-bug-perch="text"
            data-bug-label="the comms terminal"
            lines={["Open a", "channel"]}
            burstEvery={FX.glitch.contactBurstEvery}
            className="font-display text-[clamp(56px,11vw,180px)] font-bold uppercase leading-[0.84] tracking-[-0.045em] text-ink outline-none"
          />
          {contact.message && <p className="mt-8 max-w-xl whitespace-pre-line text-lg leading-relaxed text-dim">{contact.message}</p>}

          <div className="mt-12 flex flex-col">
            {email && (
              <div data-bug-perch="" data-bug-label="your inbox" className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-5">
                <a href={`mailto:${email}`} data-cursor="write" data-displace="" className="group min-w-0">
                  <span className="block font-mono text-[11px] tracking-[0.14em] text-dim">EMAIL</span>
                  <span className="block break-all font-display text-2xl font-bold text-ink transition-[color,text-shadow] group-hover:text-ink sm:text-4xl glitch:group-hover:[text-shadow:-3px_0_#ff244c,3px_0_#00e5ff]">
                    {email}
                  </span>
                </a>
                <CopyEmail email={email} />
              </div>
            )}
            {links.map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noreferrer"
                data-displace=""
                className="group relative flex items-center justify-between gap-4 overflow-hidden border-t border-line py-5 last:border-b"
              >
                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-surface transition-transform duration-500 group-hover:scale-x-100" />
                <span className="relative min-w-0">
                  <span className="block font-mono text-[11px] tracking-[0.14em] text-dim">{new URL(l.url).hostname.replace(/^www\./, "").toUpperCase()}</span>
                  <span className="block font-display text-3xl font-bold uppercase tracking-[-0.02em] text-ink transition-[text-shadow] sm:text-5xl glitch:group-hover:[text-shadow:-3px_0_#ff244c,3px_0_#00e5ff]">
                    {l.label}
                  </span>
                </span>
                <span aria-hidden="true" className="relative font-mono text-xl text-dim transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-pulse">
                  ↗
                </span>
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-12 lg:col-span-5 lg:pt-6">
          <ConnectionStatus node={location || "PRIMARY"} />
          <TransmitForm />
        </div>
      </div>
    </section>
  );
}
