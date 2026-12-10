"use client";

import { useSyncExternalStore } from "react";

// Visitor's local time, ticking each second. Renders a placeholder on the server.
function subscribe(cb: () => void) {
  const id = window.setInterval(cb, 1000);
  return () => window.clearInterval(id);
}
const getTime = () => new Date().toLocaleTimeString("en-GB", { hour12: false });

export default function LocalClock() {
  const time = useSyncExternalStore(subscribe, getTime, () => "--:--:--");
  return <span suppressHydrationWarning>{time}</span>;
}
