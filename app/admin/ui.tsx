import type { ReactNode } from "react";

// Shared admin styles, so every tab, button and field looks the same.
// Phones get 44px tap targets and 16px field text (stops iOS zooming on focus).
const base =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors sm:min-h-9 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:pointer-events-none disabled:opacity-40";

// Image types the server accepts for upload (no SVG: it can carry scripts).
export const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif";

export const btn = {
  primary: `${base} bg-neutral-900 text-white hover:bg-neutral-700`,
  secondary: `${base} border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100`,
  ghost: `${base} text-neutral-700 hover:bg-neutral-100`,
  danger: `${base} border border-neutral-300 bg-white text-red-600 hover:border-red-300 hover:bg-red-50`,
};

export const input =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 sm:py-2 sm:text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900";

export function PanelHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-5">
      <div>
        <h2 className="text-xl font-semibold text-neutral-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-neutral-500">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500">{children}</p>;
}
