// One place to tune every Glitch-mode effect. Times are in ms.
export const FX = {
  glitch: {
    landingBurstEvery: 4200, // big name on the landing scene
    detailBurstEvery: 5000, // project title in the record view
    scrambleSteps: 6,
    scrambleTick: 55,
    burstLength: 470,
    contactBurstEvery: 6000,
  },
  particles: {
    density: 0.00006, // particles per px²
    max: 140,
    repelRadius: 140,
  },
  cursor: {
    ringLag: 0.18, // 0–1, lower = ring trails further behind
    trailLag: [0.12, 0.08], // red and cyan echo rings
  },
  displace: {
    maxScale: 28, // strongest pixel shift for fast pointer moves
    settle: 0.86, // how quickly the shift fades when the pointer stops (0–1)
  },
  tear: {
    every: 60_000, // average gap between rare screen tears
    jitter: 0.4, // ± fraction of `every`
    length: 220,
  },
  wipe: {
    length: 620, // Reality Mode switch wipe
  },
  boot: {
    charsPerTick: 3, // typing speed of the terminal intro
    tick: 22,
  },
} as const;
