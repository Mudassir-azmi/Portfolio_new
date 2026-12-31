import type { Metadata } from "next";
import Link from "next/link";
import SignalLost, { primaryAction, secondaryAction } from "@/components/scenes/signal-lost";

export const metadata: Metadata = {
  title: "Signal lost",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <SignalLost
      code="404"
      title={["Signal lost", "Dimension not found"]}
      log={[
        "routing request… failed",
        "no dimension exists at these coordinates",
        "it may have been moved, renamed or never existed",
      ]}
    >
      <Link href="/" className={primaryAction}>
        Return to Entry
      </Link>
      <Link href="/#projects" className={secondaryAction}>
        View projects
      </Link>
      <Link href="/#contact" className={secondaryAction}>
        Contact
      </Link>
    </SignalLost>
  );
}
