// Tweakables for Tornado Storms. All times are in game ticks (20 ticks = 1 second).

export const CONFIG = {
  chatPrefix: "§8[§6Tornado§8] §r",

  // Automatic spawning during thunderstorms: chance per storm start (0-1)
  autoSpawnChance: 0.35,
  // Delay after a thunderstorm starts before a tornado may spawn (ticks)
  autoSpawnDelay: 600,
  // Default tornado duration in ticks
  defaultDuration: 2400,
  // Maximum number of tornadoes active at once
  maxTornadoes: 3,

  // Movement
  moveSpeed: 0.35,
  wanderTurnSpeed: 0.15,

  // Suction
  suctionRadiusBase: 18,   // blocks, plus 4 per intensity level
  suctionStrengthBase: 0.05, // plus 0.02 per intensity level
  coreDamageBase: 2,       // damage per pulse inside the core, plus 2 per level
  coreRadius: 3,

  // Block destruction (intensity levels 2+ = F2 and stronger)
  breakIntervalBase: 16,   // ticks between break pulses, minus 2 per level
  breakRadiusBase: 2,      // plus 1 per intensity level
  breakHeight: 4,

  // Warning
  sirenSound: "mob.wither.spawn",
  sirenInterval: 100,
  chatPrefix: "§8[§cTornado§8]§r "
};

// Fujita scale: intensity level -> data
export const FUJITA = {
  f0: { level: 0, duration: 1200, label: "F0 - Light Tornado" },
  f1: { level: 1, duration: 1800, label: "F1 - Moderate Tornado" },
  f2: { level: 2, duration: 2400, label: "F2 - Significant Tornado" },
  f3: { level: 3, duration: 3000, label: "F3 - Severe Tornado" },
  f4: { level: 4, duration: 3600, label: "F4 - Devastating Tornado" },
  f5: { level: 5, duration: 4800, label: "F5 - Incredible Tornado" }
};
