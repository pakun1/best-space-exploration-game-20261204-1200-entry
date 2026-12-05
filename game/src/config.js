// VELA DRIFT — tuning and world definition.
// One clear job: every number and name the game runs on, in one place.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 2400;

export const SHIP = {
  accel: 260,
  maxSpeed: 320,
  drag: 0.12,
  radius: 14,
  startFuel: 100,
  maxFuel: 100,
  thrustBurn: 2.4,
  startHull: 100,
  maxHull: 100,
  asteroidDamage: 8,
};

export const SCAN = {
  radius: 950,
  cost: 2,
  revealRadius: 1250,
  pulseSeconds: 1.1,
};

export const SURVEY = {
  seconds: 2.2,
  maxSpeed: 60,
  refuelRate: 2,
  repairRate: 2,
};

export const SCORE = {
  perDiscovery: 100,
  perOre: 2,
  perData: 3,
  perCredit: 1,
};

// Survey sites of the Vela system. Names, palettes and discoveries are
// original to this game. The Choir is hidden until a scan reveals it.
export const SITES = [
  {
    id: 'ember',
    name: 'Ember',
    kind: 'planet',
    x: 520, y: 420, radius: 62,
    palette: ['#7a2e12', '#c65a1e', '#e88a3a'],
    survey: { ore: 12, data: 5, credits: 20 },
    find: 'Basalt plains and old lava tubes. Core samples read 4.1 billion years.',
  },
  {
    id: 'tethys',
    name: 'Tethys',
    kind: 'planet',
    x: 1250, y: 300, radius: 54,
    palette: ['#0b3d66', '#1e7fa8', '#7fd4e8'],
    survey: { ore: 6, data: 10, credits: 25 },
    find: 'A world ocean, 40 km deep. Something large moves under the ice shelf.',
  },
  {
    id: 'karg',
    name: 'Karg',
    kind: 'planet',
    x: 2400, y: 500, radius: 108,
    palette: ['#8a6a2f', '#c9a24d', '#e8d28a'],
    rings: true,
    survey: { ore: 8, data: 8, credits: 30 },
    find: 'Ringed gas giant. Shepherd moons herd ice into braided bands.',
  },
  {
    id: 'lumen',
    name: 'Lumen',
    kind: 'planet',
    x: 3050, y: 1100, radius: 58,
    palette: ['#bfe8f2', '#7fb8d4', '#e8f7ff'],
    survey: { ore: 7, data: 9, credits: 22 },
    find: 'Nitrogen geysers vent on a 6-hour cycle. The spray freezes mid-air.',
  },
  {
    id: 'voss',
    name: 'Voss',
    kind: 'planet',
    x: 2600, y: 1900, radius: 66,
    palette: ['#a8763e', '#d4a05a', '#f2d49a'],
    survey: { ore: 14, data: 4, credits: 18 },
    find: 'Desert ruins in a perfect grid. No doorways. No bones. Only dust.',
  },
  {
    id: 'nadir',
    name: 'Nadir',
    kind: 'planet',
    x: 900, y: 2000, radius: 48,
    palette: ['#2a2a3a', '#4a4a66', '#8a8aa8'],
    survey: { ore: 10, data: 7, credits: 28 },
    find: 'A rogue planetoid, barely lit. Its shadow side is colder than space.',
  },
  {
    id: 'choir',
    name: 'The Choir',
    kind: 'anomaly',
    x: 1900, y: 1300, radius: 40,
    hidden: true,
    palette: ['#5a2a8a', '#9a5ae8', '#d4a0ff'],
    survey: { ore: 0, data: 25, credits: 50 },
    find: 'A signal that sings in prime numbers. It knows the ship is here.',
  },
];

export const STATION = {
  id: 'port-vela',
  name: 'Port Vela',
  x: 400, y: 1200, radius: 70,
  dockRange: 170,
};

export const ASTEROID_COUNT = 26;
export const STAR_COUNT = 420;
