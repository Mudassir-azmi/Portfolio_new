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
  rebuild: {
    maxParticles: 4200, // swarm that assembles the name after the intro
    mobileParticles: 1600,
    lowPowerParticles: 800,
    flight: 950, // each particle's travel time
    spread: 400, // random start delay, so they don't all arrive at once
    settle: 450, // particles fade while the real text fades in
  },
  bug: {
    // the stray bug: a spider that rides the scroll on silk
    enabled: false as boolean, // switched off for now; set true to bring the spider back
    size: 46, // leg span in px (85% on touch screens)
    startDelay: 1800, // after the intro, before it drops in
    walk: 55, // px/s when wandering on its own
    follow: 0.9, // how much scroll speed adds to its crawl speed
    maxSpeed: 1400, // px/s cap while keeping up with the scroll
    flee: 720, // px/s when running from a click or a fast cursor
    skipAt: 0.7, // glitch-skips when its target is this many screens away
    hangAt: 0.42, // where it hangs on its thread while you scroll (fraction of screen height)
    minThread: 26, // px of silk at its shortest
    spring: 55, // how hard the silk pulls it to where it wants to hang
    damping: 8.5, // lower = more bounce on the thread
    swing: 1600, // pendulum strength of the swing
    maxSwing: 70, // px it may swing sideways from under its anchor
    landAfter: 650, // ms after scrolling stops before it swings onto a perch
    settleAfter: 220, // ms without scrolling that counts as stopped
    idleAfter: 5000, // ms still before it grooms, peeks and wanders
    scareSpeed: 900, // cursor speed (px/s) that scares it
    hoverDelay: 450, // ms hovering its perch before it talks
    bubbleFor: 2800, // ms a bubble stays on touch screens
    catches: 3, // clicks until BUG FIXED
    respawn: 4500, // ms before it comes back
  },
} as const;
