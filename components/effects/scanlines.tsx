// CRT scanlines. Glitch mode only. Place inside a positioned parent, or use `fixed`.
export default function Scanlines({ fixed = false, strength = 0.035 }: { fixed?: boolean; strength?: number }) {
  return (
    <div
      aria-hidden="true"
      className={`${fixed ? "fixed" : "absolute"} pointer-events-none inset-0 z-40 transition-opacity duration-500 clean:opacity-0`}
      style={{
        background: `repeating-linear-gradient(0deg, rgba(255,255,255,${strength}) 0 1px, transparent 1px 3px)`,
      }}
    />
  );
}
