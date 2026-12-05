// VELA DRIFT — the survey ship SS Kestrel: thrust, drift and fuel.
// One clear job: how the ship moves and what moving costs.
import { SHIP } from './config.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.startFuel,
    hull: SHIP.startHull,
    thrusting: false,
    invulnerableUntil: 0,
  };
}

/** Apply a thrust vector (ax, ay in -1..1) for dt seconds. Burns fuel. */
export function applyThrust(ship, ax, ay, dt) {
  const mag = Math.hypot(ax, ay);
  if (mag < 0.05 || ship.fuel <= 0) {
    ship.thrusting = false;
    return;
  }
  const nx = ax / Math.max(mag, 1);
  const ny = ay / Math.max(mag, 1);
  const power = Math.min(mag, 1);
  ship.vx += nx * SHIP.accel * power * dt;
  ship.vy += ny * SHIP.accel * power * dt;
  ship.fuel = Math.max(0, ship.fuel - SHIP.thrustBurn * power * dt);
  ship.thrusting = true;
  if (power > 0.2) ship.angle = Math.atan2(ny, nx);
}

/** Coast the ship: drag slows it, speed is capped, position advances. */
export function coastShip(ship, dt) {
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function stopShip(ship) {
  ship.vx = 0;
  ship.vy = 0;
}
