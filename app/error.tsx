"use client";

import { useEffect } from "react";
import Link from "next/link";
import SignalLost, { primaryAction, secondaryAction } from "@/components/scenes/signal-lost";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : "";

  return (
    <SignalLost
      code="500"
      title={["System fault", "Reality unstable"]}
      log={[
        "unexpected error while rendering this dimension",
        "core systems still online — a retry usually fixes it",
        ...(digest ? [`trace id: ${digest}`] : []),
      ]}
    >
      <button type="button" onClick={() => retry()} className={`${primaryAction} cursor-pointer uppercase`}>
        Retry transmission
      </button>
      <Link href="/" className={secondaryAction}>
        Return to Entry
      </Link>
    </SignalLost>
  );
}
