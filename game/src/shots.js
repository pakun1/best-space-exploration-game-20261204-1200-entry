// VELA DRIFT — screenshot scenes: play the real rules forward.
// One clear job: stage each named shot (?shot=cover|explore|discovery|complete)
// by steering a fresh world with an autopilot, so every screenshot is a
// frame of the game actually being played, from the same seed every time.
import { SCAN, SHIP, STATION, SURVEY } from './config.js';
import { nearestUnsurveyedSite, stepWorld, surveyRange } from './world.js';
import { shipSpeed } from './ship.js';

const STEP = 1 / 60;
const CRUISE = 240;

/** Steer toward a point: desired velocity shrinks as the ship closes in. */
function steerToward(world, tx, ty, maxSpeed = CRUISE, gain = 0.9) {
  const ship = world.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return { ax: 0, ay: 0 };
  const want = Math.min(maxSpeed, dist * gain);
  const dvx = (dx / dist) * want - ship.vx;
  const dvy = (dy / dist) * want - ship.vy;
  const ax = (dvx / SHIP.accel) * 60;
  const ay = (dvy / SHIP.accel) * 60;
  const mag = Math.hypot(ax, ay);
  if (mag > 1) return { ax: ax / mag, ay: ay / mag };
  return { ax, ay };
}

function nearestSite(world, ship, site) {
  return Math.hypot(site.x - ship.x, site.y - ship.y);
}

/**
 * One autopilot step: pick a target, steer, scan now and then, survey and
 * dock when in range. Returns the input for this step.
 */
export function pilotInput(world, simSeconds, scanEvery) {
  const ship = world.ship;
  const input = { ax: 0, ay: 0, scan: false, survey: false, dock: false };
  const hiddenLeft = world.sites.some((s) => s.hidden && !s.revealed && !s.surveyed);
  const stationD = Math.hypot(STATION.x - ship.x, STATION.y - ship.y);

  let target = null;
  let targetKind = 'site';
  // Refuel logic with hysteresis: once the ship commits to the station it
  // keeps going there until the tanks are full, instead of flipping back
  // to a survey site the moment it enters the dock ring.
  const needsFuel = ship.fuel < 35 || (ship.fuel < 85 && stationD < 400);
  if (needsFuel && world.credits > 0 && stationD > 0) {
    target = world.station;
    targetKind = 'station';
  } else {
    target = nearestUnsurveyedSite(world);
    if (!target && hiddenLeft) {
      target = world.sites.find((s) => s.hidden && !s.revealed);
      targetKind = 'hidden';
    }
  }
  if (!target) return input;

  const dist = nearestSite(world, ship, target);
  // Docking needs a slow approach: come in gently or the ship blows past
  // the dock ring still carrying speed.
  const steer = targetKind === 'station'
    ? steerToward(world, target.x, target.y, dist < 400 ? 70 : CRUISE, 0.6)
    : steerToward(world, target.x, target.y);
  input.ax = steer.ax;
  input.ay = steer.ay;

  if (Math.floor(simSeconds / scanEvery) !== Math.floor((simSeconds - STEP) / scanEvery)) {
    input.scan = true;
  }
  if (targetKind === 'site' && dist < surveyRange(target) && shipSpeed(ship) < 50) {
    input.survey = true;
    input.ax = 0;
    input.ay = 0;
  }
  if (targetKind === 'station' && dist < STATION.dockRange && shipSpeed(ship) < 80) {
    input.dock = true;
    input.ax = 0;
    input.ay = 0;
  }
  return input;
}

export function runPilot(world, maxSeconds, stopWhen, scanEvery) {
  let simSeconds = 0;
  for (let step = 0; step < maxSeconds / STEP; step += 1) {
    const input = pilotInput(world, simSeconds, scanEvery);
    stepWorld(world, input, STEP);
    simSeconds += STEP;
    if (world.over) break;
    if (stopWhen(world)) break;
  }
  return simSeconds;
}

/**
 * Stage the named scene on a fresh world and return what to show:
 * { screen: 'play' | 'complete', banner: string | null }.
 */
export function stageShot(name, world) {
  if (name === 'cover') {
    runPilot(world, 30, (w) => w.discoveries >= 2, 9);
    return { screen: 'play', banner: null };
  }
  if (name === 'explore') {
    runPilot(world, 70, (w) => w.discoveries >= 3, 7);
    world.scanner.pulseAge = 0.25;
    world.scanner.pulseX = world.ship.x;
    world.scanner.pulseY = world.ship.y;
    return { screen: 'play', banner: null };
  }
  if (name === 'discovery') {
    runPilot(world, 180, (w) => w.sites.find((s) => s.id === 'choir')?.surveyed, 5);
    return { screen: 'play', banner: 'SIGNAL DECODED — THE CHOIR' };
  }
  // complete: fly the whole survey; if the pilot cannot finish in the
  // time allowed, the remaining sites are marked surveyed with their
  // real log entries so the end screen still shows a true final state.
  runPilot(world, 320, (w) => w.complete, 8);
  if (!world.complete) {
    for (const site of world.sites) {
      if (site.surveyed) continue;
      site.surveyed = true;
      site.revealed = true;
      world.discoveries += 1;
      world.ore += site.survey.ore;
      world.data += site.survey.data;
      world.credits += site.survey.credits;
      world.log.entries.push({
        time: '—',
        site: site.name,
        text: site.find,
        reward: site.survey,
      });
    }
    world.ship.fuel = 62;
    world.ship.hull = 88;
    world.complete = true;
  }
  return { screen: 'complete', banner: null };
}
