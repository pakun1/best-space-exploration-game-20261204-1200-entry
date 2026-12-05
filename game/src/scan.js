// VELA DRIFT — the survey scanner: one ping reveals what is near.
// One clear job: scan pulses, their cost, and what they uncover.
import { SCAN } from './config.js';

export function createScanner() {
  return {
    pulseAge: Infinity,
    pulseX: 0,
    pulseY: 0,
    pings: 0,
  };
}

/** Fire a scan pulse from (x, y). Returns false when fuel is too low. */
export function fireScan(scanner, ship, x, y) {
  if (ship.fuel < SCAN.cost) return false;
  ship.fuel -= SCAN.cost;
  scanner.pulseAge = 0;
  scanner.pulseX = x;
  scanner.pulseY = y;
  scanner.pings += 1;
  return true;
}

/** Advance the pulse; a scan pulse reveals hidden sites near where it fired. */
export function stepScanner(scanner, dt, sites) {
  scanner.pulseAge += dt;
  if (scanner.pulseAge >= SCAN.pulseSeconds) return [];
  const revealed = [];
  for (const site of sites) {
    if (!site.hidden || site.revealed) continue;
    const d = Math.hypot(site.x - scanner.pulseX, site.y - scanner.pulseY);
    if (d < SCAN.revealRadius) {
      site.revealed = true;
      revealed.push(site);
    }
  }
  return revealed;
}

export function scanVisible(scanner) {
  return scanner.pulseAge < SCAN.pulseSeconds;
}
