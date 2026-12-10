// Animated digital grain. Glitch mode only.
export default function Noise({ opacity = 0.06 }: { opacity?: number }) {
  return (
    <div aria-hidden="true" className="gd-noise pointer-events-none fixed inset-0 z-40 overflow-hidden transition-opacity duration-500 clean:opacity-0">
      <svg className="absolute -inset-[10%] h-[120%] w-[120%] animate-grain clean:animate-none" style={{ opacity }}>
        <filter id="gd-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#gd-grain)" />
      </svg>
    </div>
  );
}
