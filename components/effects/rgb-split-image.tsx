import MediaImage from "@/components/media/media-image";

const CHANNELS = [
  { color: "#ff0000", shift: "group-hover/rgb:-translate-x-1.5 group-hover/rgb:translate-y-px" },
  { color: "#00ff00", shift: "" },
  { color: "#0000ff", shift: "group-hover/rgb:translate-x-1.5 group-hover/rgb:-translate-y-px" },
];

// Image that separates into true red / green / blue channels when an ancestor
// with `group/rgb` is hovered (Glitch mode only). Each channel = the image
// multiplied by a pure colour; screened together over black they rebuild the
// original, and offsetting them gives chromatic aberration. Pure CSS.
export default function RgbSplitImage({
  src,
  alt,
  sizes,
  className = "",
  imgClassName = "",
  priority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}) {
  return (
    <div className={`relative isolate overflow-hidden bg-black ${className}`}>
      <div className="absolute inset-0 transition-[opacity,transform] duration-500 group-hover/rgb:scale-[1.03] glitch:group-hover/rgb:opacity-0">
        <MediaImage src={src} alt={alt} sizes={sizes} priority={priority} className={imgClassName} />
      </div>
      {CHANNELS.map((c) => (
        <div
          key={c.color}
          aria-hidden="true"
          className={`absolute inset-0 hidden mix-blend-screen transition-transform duration-300 group-hover/rgb:scale-[1.03] glitch:block ${c.shift} opacity-0 group-hover/rgb:opacity-100`}
        >
          <div className="absolute inset-0 isolate">
            <MediaImage src={src} alt="" sizes={sizes} className={imgClassName} />
            <div className="absolute inset-0 mix-blend-multiply" style={{ background: c.color }} />
          </div>
        </div>
      ))}
    </div>
  );
}
