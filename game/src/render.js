// VELA DRIFT — canvas rendering: space, planets, ship and effects.
// One clear job: draw the world as the player (and the judge) sees it.
import { VIEW_HEIGHT, VIEW_WIDTH, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { surveyRange } from './world.js';
import { shipSpeed } from './ship.js';

/** Camera: top-left world coordinate of the 1280x720 view. */
export function cameraFor(world) {
  const ship = world.ship;
  return {
    x: Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, ship.x - VIEW_WIDTH / 2)),
    y: Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, ship.y - VIEW_HEIGHT / 2)),
  };
}

export function drawScene(ctx, world, camera, time) {
  drawSpace(ctx, world, camera, time);
  drawStation(ctx, world, camera, time);
  for (const site of world.sites) drawSite(ctx, world, site, camera, time);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock, camera);
  drawWaypoint(ctx, world, camera);
  drawScanPulse(ctx, world, camera);
  drawParticles(ctx, world, camera);
  drawShip(ctx, world, camera, time);
  drawSurveyRing(ctx, world, camera);
}

function drawSpace(ctx, world, camera, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  g.addColorStop(0, '#070b1e');
  g.addColorStop(0.55, '#050814');
  g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const neb of world.nebulae) {
    const sx = neb.x - camera.x;
    const sy = neb.y - camera.y;
    if (sx < -neb.r || sx > VIEW_WIDTH + neb.r || sy < -neb.r || sy > VIEW_HEIGHT + neb.r) continue;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
    rg.addColorStop(0, `hsla(${neb.hue}, 70%, 36%, 0.30)`);
    rg.addColorStop(1, `hsla(${neb.hue}, 70%, 32%, 0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(sx - neb.r, sy - neb.r, neb.r * 2, neb.r * 2);
  }
  for (const star of world.stars) {
    const sx = star.x - camera.x * star.depth;
    const sy = star.y - camera.y * star.depth;
    if (sx < 0 || sx > VIEW_WIDTH || sy < 0 || sy > VIEW_HEIGHT) continue;
    const tw = 0.6 + 0.4 * Math.sin(time * 1.7 + star.twinkle);
    ctx.fillStyle = `rgba(235, 240, 255, ${(0.9 * tw).toFixed(3)})`;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
}

function drawStation(ctx, world, camera, time) {
  const s = world.station;
  const sx = s.x - camera.x;
  const sy = s.y - camera.y;
  if (sx < -160 || sx > VIEW_WIDTH + 160 || sy < -160 || sy > VIEW_HEIGHT + 160) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.25) * 0.03);
  ctx.strokeStyle = '#8fb8d4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5a7a94';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#d4e8f2';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + time * 0.05;
    ctx.fillStyle = '#e8b64a';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * s.radius, Math.sin(a) * s.radius, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawLabel(ctx, sx, sy - s.radius - 14, 'PORT VELA — home station', '#8fb8d4');
}

function drawSite(ctx, world, site, camera, time) {
  if (site.hidden && !site.revealed) return;
  const sx = site.x - camera.x;
  const sy = site.y - camera.y;
  if (sx < -260 || sx > VIEW_WIDTH + 260 || sy < -260 || sy > VIEW_HEIGHT + 260) return;
  const [dark, mid, light] = site.palette;
  if (site.rings) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(232, 210, 138, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.9, site.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 210, 138, 0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 2.25, site.radius * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const g = ctx.createRadialGradient(sx - site.radius * 0.35, sy - site.radius * 0.4, site.radius * 0.1, sx, sy, site.radius);
  g.addColorStop(0, light);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius, 0, Math.PI * 2);
  ctx.fill();
  if (site.id === 'ember') {
    ctx.fillStyle = 'rgba(40, 10, 4, 0.5)';
    for (const [cx, cy, cr] of [[-18, 8, 9], [14, -14, 7], [6, 18, 11], [24, 10, 5]]) {
      ctx.beginPath();
      ctx.arc(sx + cx, sy + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (site.id === 'lumen') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - site.radius * 0.72, site.radius * 0.7, site.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (site.kind === 'anomaly') {
    const pulse = 1 + 0.18 * Math.sin(time * 3);
    ctx.strokeStyle = `rgba(212, 160, 255, ${0.55 + 0.3 * Math.sin(time * 3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius * pulse + 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  const surveyed = site.surveyed;
  ctx.strokeStyle = surveyed ? 'rgba(120, 220, 140, 0.9)' : 'rgba(232, 210, 138, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash(surveyed ? [] : [6, 6]);
  ctx.beginPath();
  ctx.arc(sx, sy, surveyRange(site), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const label = surveyed
    ? `${site.name.toUpperCase()} — SURVEYED ✓`
    : `${site.name.toUpperCase()} — press F to survey`;
  drawLabel(ctx, sx, sy - site.radius - 14, label, surveyed ? '#78dc8c' : '#e8d28a');
}

function drawAsteroid(ctx, rock, camera) {
  const sx = rock.x - camera.x;
  const sy = rock.y - camera.y;
  if (sx < -80 || sx > VIEW_WIDTH + 80 || sy < -80 || sy > VIEW_HEIGHT + 80) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rock.angle);
  ctx.fillStyle = `rgb(${rock.shade}, ${rock.shade}, ${rock.shade + 12})`;
  ctx.strokeStyle = 'rgba(200, 200, 220, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  rock.points.forEach((p, i) => {
    const px = Math.cos(p.a) * rock.radius * p.r;
    const py = Math.sin(p.a) * rock.radius * p.r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWaypoint(ctx, world, camera) {
  if (!world.waypoint) return;
  const ship = world.ship;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  const wx = world.waypoint.x - camera.x;
  const wy = world.waypoint.y - camera.y;
  ctx.strokeStyle = 'rgba(127, 212, 232, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(wx, wy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#7fd4e8';
  ctx.lineWidth = 2;
  ctx.strokeRect(-7, -7, 14, 14);
  ctx.restore();
  const km = Math.round(Math.hypot(world.waypoint.x - ship.x, world.waypoint.y - ship.y) / 10);
  drawLabel(ctx, wx, wy - 18, `${world.waypoint.label} — ${km} km`, '#7fd4e8');
}

function drawScanPulse(ctx, world, camera) {
  const scanner = world.scanner;
  if (scanner.pulseAge >= 1.1) return;
  const t = scanner.pulseAge / 1.1;
  const sx = scanner.pulseX - camera.x;
  const sy = scanner.pulseY - camera.y;
  ctx.strokeStyle = `rgba(127, 212, 232, ${(1 - t).toFixed(3)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, 30 + t * 950, 0, Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, world, camera) {
  for (const p of world.particles) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world, camera, time) {
  const ship = world.ship;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  const blink = ship.invulnerableUntil > world.clock && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flame = 16 + Math.sin(time * 40) * 5;
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + flame);
    fg.addColorStop(0, '#ffd76a');
    fg.addColorStop(1, 'rgba(232, 106, 74, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flame);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  if (!blink) {
    ctx.fillStyle = '#e8ecf4';
    ctx.strokeStyle = '#7fa8c4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(12, 12);
    ctx.lineTo(5, 8);
    ctx.lineTo(-5, 8);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e86a4a';
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawLabel(ctx, sx, sy + 30, 'SS KESTREL', '#e8ecf4');
}

function drawSurveyRing(ctx, world, camera) {
  const site = world.surveying;
  if (!site) return;
  const sx = site.x - camera.x;
  const sy = site.y - camera.y;
  ctx.strokeStyle = '#78dc8c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius + 26, -Math.PI / 2, -Math.PI / 2 + site.surveyProgress * Math.PI * 2);
  ctx.stroke();
  drawLabel(ctx, sx, sy + site.radius + 34, `SURVEYING ${site.name.toUpperCase()} ${Math.round(site.surveyProgress * 100)}%`, '#78dc8c');
}

function drawLabel(ctx, x, y, text, color) {
  ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(x - w / 2 - 6, y - 11, w + 12, 18);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

/** The corner minimap: the whole Vela system, sites, station and ship. */
export function drawMinimap(ctx, world, width, height) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.8)';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(127, 184, 212, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
  const kx = width / WORLD_WIDTH;
  const ky = height / WORLD_HEIGHT;
  ctx.fillStyle = '#8fb8d4';
  ctx.fillRect(world.station.x * kx - 3, world.station.y * ky - 3, 6, 6);
  for (const site of world.sites) {
    if (site.hidden && !site.revealed) continue;
    ctx.fillStyle = site.surveyed ? '#78dc8c' : '#e8d28a';
    ctx.beginPath();
    ctx.arc(site.x * kx, site.y * ky, site.kind === 'anomaly' ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.waypoint) {
    ctx.strokeStyle = '#7fd4e8';
    ctx.strokeRect(world.waypoint.x * kx - 4, world.waypoint.y * ky - 4, 8, 8);
  }
  const ship = world.ship;
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(ship.x * kx, ship.y * ky);
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.5, 5);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
