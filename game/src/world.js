// VELA DRIFT — the world: one star system, its sites, rocks and rules.
// One clear job: build the system from a seed and step its simulation.
import {
  ASTEROID_COUNT, SCAN, SHIP, SITES, STATION, SURVEY,
  WORLD_HEIGHT, WORLD_WIDTH, STAR_COUNT,
} from './config.js';
import { makeRng, range, jitter } from './random.js';
import { applyThrust, coastShip, createShip, shipSpeed, stopShip } from './ship.js';
import { createScanner, fireScan, stepScanner } from './scan.js';
import { createLog, logDiscovery, logNote } from './discoverylog.js';

export const EVENT_NONE = 0;
export const EVENT_SURVEYED = 1;
export const EVENT_SCANNED = 2;
export const EVENT_DOCKED = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_COMPLETE = 32;
export const EVENT_REVEALED = 64;

export function createWorld(seed) {
  const rng = makeRng(seed);
  const sites = SITES.map((site) => ({
    ...site,
    x: site.x + jitter(rng, 70),
    y: site.y + jitter(rng, 70),
    surveyed: false,
    revealed: !site.hidden,
    surveyProgress: 0,
  }));
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i += 1) {
    let x = range(rng, 300, WORLD_WIDTH - 300);
    let y = range(rng, 300, WORLD_HEIGHT - 300);
    let tries = 0;
    while (tries < 20 && tooCloseToSites(x, y, sites)) {
      x = range(rng, 300, WORLD_WIDTH - 300);
      y = range(rng, 300, WORLD_HEIGHT - 300);
      tries += 1;
    }
    const points = [];
    const corners = 7 + Math.floor(rng() * 4);
    for (let c = 0; c < corners; c += 1) {
      points.push({ a: (c / corners) * Math.PI * 2, r: range(rng, 0.7, 1.15) });
    }
    asteroids.push({
      x, y,
      radius: range(rng, 16, 42),
      vx: range(rng, -12, 12),
      vy: range(rng, -12, 12),
      angle: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.25, 0.25),
      points,
      shade: 90 + Math.floor(rng() * 50),
    });
  }
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      depth: 0.25 + rng() * 0.75,
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      r: range(rng, 320, 620),
      hue: [265, 210, 330, 190, 15][i % 5],
    });
  }
  return {
    seed,
    sites,
    asteroids,
    stars,
    nebulae,
    station: { ...STATION },
    ship: createShip(STATION.x + 130, STATION.y + 40),
    scanner: createScanner(),
    log: createLog(),
    rng: makeRng((seed ^ 0x9e3779b9) >>> 0),
    clock: 0,
    ore: 0,
    data: 0,
    credits: 40,
    discoveries: 0,
    surveying: null,
    docked: false,
    over: false,
    overReason: '',
    complete: false,
    particles: [],
    waypoint: null,
    targetSite: null,
  };
}

function tooCloseToSites(x, y, sites) {
  for (const site of sites) if (Math.hypot(site.x - x, site.y - y) < site.radius + 160) return true;
  if (Math.hypot(STATION.x - x, STATION.y - y) < 260) return true;
  return false;
}

export function surveyRange(site) {
  return site.radius + 90;
}

export function nearestUnsurveyedSite(world) {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (site.surveyed || (site.hidden && !site.revealed)) continue;
    const d = Math.hypot(site.x - world.ship.x, site.y - world.ship.y);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}

export function worldScore(world) {
  return world.discoveries * 100 + world.ore * 2 + world.data * 3 + world.credits;
}

/**
 * Step the simulation dt seconds. Input: { ax, ay, scan, survey, dock }.
 * Returns an event bitmask. Surveying needs the ship slow and in range;
 * docking at Port Vela refuels and repairs for credits.
 */
export function stepWorld(world, input, dt) {
  if (world.over || world.complete) return EVENT_NONE;
  let events = EVENT_NONE;
  world.clock += dt;
  const ship = world.ship;

  applyThrust(ship, input.ax || 0, input.ay || 0, dt);
  coastShip(ship, dt);
  ship.x = Math.max(20, Math.min(WORLD_WIDTH - 20, ship.x));
  ship.y = Math.max(20, Math.min(WORLD_HEIGHT - 20, ship.y));

  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < 0 || rock.x > WORLD_WIDTH) rock.vx *= -1;
    if (rock.y < 0 || rock.y > WORLD_HEIGHT) rock.vy *= -1;
  }

  const revealed = stepScanner(world.scanner, dt, world.sites);
  if (revealed.length > 0) {
    events |= EVENT_REVEALED;
    for (const site of revealed) logNote(world.log, world.clock, `Scan picked up a signal: ${site.name}.`);
  }
  if (input.scan) {
    if (fireScan(world.scanner, ship, ship.x, ship.y)) {
      events |= EVENT_SCANNED;
      spawnParticles(world, ship.x, ship.y, 14, '#7fd4e8');
    }
  }

  // Docking at Port Vela: refuel and repair, paid in credits.
  const stationD = Math.hypot(STATION.x - ship.x, STATION.y - ship.y);
  const nearStation = stationD < STATION.dockRange && shipSpeed(ship) < 80;
  if (input.dock && nearStation) {
    const fuelNeed = SHIP.maxFuel - ship.fuel;
    const hullNeed = SHIP.maxHull - ship.hull;
    const fuelBuy = Math.min(fuelNeed, world.credits * SURVEY.refuelRate);
    const fuelCost = Math.ceil(fuelBuy / SURVEY.refuelRate);
    ship.fuel += fuelBuy;
    world.credits -= fuelCost;
    const hullBuy = Math.min(hullNeed, world.credits * SURVEY.repairRate);
    const hullCost = Math.ceil(hullBuy / SURVEY.repairRate);
    ship.hull += hullBuy;
    world.credits -= hullCost;
    if (fuelBuy > 0 || hullBuy > 0) {
      events |= EVENT_DOCKED;
      logNote(world.log, world.clock, `Docked at Port Vela: +${Math.round(fuelBuy)} fuel, +${Math.round(hullBuy)} hull.`);
    }
    world.docked = true;
  } else {
    world.docked = false;
  }

  // Surveying: hold still near a site and the scan runs.
  let inSurvey = null;
  for (const site of world.sites) {
    if (site.surveyed || (site.hidden && !site.revealed)) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (d < surveyRange(site)) {
      inSurvey = site;
      break;
    }
  }
  if (input.survey && inSurvey && shipSpeed(ship) < SURVEY.maxSpeed) {
    world.surveying = inSurvey;
    inSurvey.surveyProgress += dt / SURVEY.seconds;
    if (world.rng() < dt * 8) spawnParticles(world, ship.x, ship.y, 1, '#e8d28a');
    if (inSurvey.surveyProgress >= 1) {
      inSurvey.surveyed = true;
      world.discoveries += 1;
      world.ore += inSurvey.survey.ore;
      world.data += inSurvey.survey.data;
      world.credits += inSurvey.survey.credits;
      logDiscovery(world.log, world.clock, inSurvey, inSurvey.survey);
      spawnParticles(world, inSurvey.x, inSurvey.y, 26, inSurvey.palette[2]);
      events |= EVENT_SURVEYED;
      world.surveying = null;
      if (world.discoveries >= world.sites.length) {
        world.complete = true;
        events |= EVENT_COMPLETE;
      }
    }
  } else if (world.surveying && (!input.survey || inSurvey !== world.surveying)) {
    world.surveying = null;
  }

  // Asteroid hits.
  if (world.clock > ship.invulnerableUntil) {
    for (const rock of world.asteroids) {
      const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (d < rock.radius + SHIP.radius) {
        ship.hull -= SHIP.asteroidDamage;
        ship.invulnerableUntil = world.clock + 1;
        const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx += Math.cos(push) * 140;
        ship.vy += Math.sin(push) * 140;
        spawnParticles(world, ship.x, ship.y, 18, '#e86a4a');
        events |= EVENT_HIT;
        if (ship.hull <= 0) {
          ship.hull = 0;
          world.over = true;
          world.overReason = 'Hull destroyed by an asteroid field.';
          events |= EVENT_OVER;
        }
        break;
      }
    }
  }

  if (!world.over && ship.fuel <= 0 && shipSpeed(ship) < 5) {
    world.over = true;
    world.overReason = 'Out of fuel, adrift between the stars.';
    events |= EVENT_OVER;
  }

  stepParticles(world, dt);
  return events;
}

function spawnParticles(world, x, y, count, color) {
  const rng = world.rng;
  for (let i = 0; i < count; i += 1) {
    const a = rng() * Math.PI * 2;
    const speed = 30 + rng() * 120;
    world.particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.6 + rng() * 0.7,
      age: 0,
      color,
      size: 1.5 + rng() * 2.5,
    });
  }
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  Object.keys(fresh).forEach((key) => {
    world[key] = fresh[key];
  });
}
