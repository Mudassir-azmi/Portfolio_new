import Image from "next/image";

// next/image for uploaded media. Neon-hosted raster images are optimized and
// lazy-loaded; SVG, GIF and pasted external URLs are served as-is.
export default function MediaImage({
  src,
  alt,
  sizes,
  className = "",
  priority = false,
  fit = "cover",
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  fit?: "cover" | "contain";
}) {
  const optimizable = src.includes(".aws.neon.tech/") && !/\.(svg|gif)(\?|$)/i.test(src);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={!optimizable}
      className={`${fit === "contain" ? "object-contain" : "object-cover"} ${className}`}
    />
  );
}
