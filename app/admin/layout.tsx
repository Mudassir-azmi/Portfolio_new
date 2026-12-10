import type { Metadata } from "next";

// Admin reads cookies and the database at request time, so it can't be prerendered.
export const instant = false;

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-neutral-50 text-neutral-900 [color-scheme:light]">{children}</div>;
}
