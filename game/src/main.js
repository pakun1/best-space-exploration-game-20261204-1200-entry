// VELA DRIFT — boot, game loop, screens and HUD.
// One clear job: run the game in the browser and keep the interface honest.
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createWorld, stepWorld, worldScore, surveyRange, EVENT_COMPLETE, EVENT_DOCKED, EVENT_HIT, EVENT_OVER, EVENT_REVEALED, EVENT_SCANNED, EVENT_SURVEYED } from './world.js';
import { cameraFor, drawMinimap, drawScene } from './render.js';
import { attachInput, readThrust, takeClick, takeDock, takeScan, createInput } from './input.js';
import { createSound, playDock, playHit, playReveal, playScan, playSurvey, toggleMute, unlockSound } from './sound.js';
import { stageShot } from './shots.js';
import { formatClock } from './discoverylog.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const mini = document.getElementById('minimap');
const miniCtx = mini.getContext('2d');

const world = createWorld(seed);
const input = createInput();
const sound = createSound();

let screen = 'title';
let bannerText = '';
let bannerUntil = 0;
let lastLogCount = -1;
let frozenTime = 0;

const el = (id) => document.getElementById(id);
const hud = {
  clock: el('hud-clock'),
  score: el('hud-score'),
  fuel: el('fuel-fill'),
  fuelText: el('fuel-text'),
  hull: el('hull-fill'),
  hullText: el('hull-text'),
  ore: el('res-ore'),
  data: el('res-data'),
  credits: el('res-credits'),
  discoveries: el('res-discoveries'),
  log: el('log-list'),
  banner: el('banner'),
  title: el('screen-title'),
  complete: el('screen-complete'),
  over: el('screen-over'),
  completeStats: el('complete-stats'),
  overReason: el('over-reason'),
};

function showBanner(text, seconds) {
  bannerText = text;
  bannerUntil = world.clock + seconds;
  hud.banner.textContent = text;
  hud.banner.classList.add('show');
}

function hideBanner() {
  hud.banner.classList.remove('show');
}

function startGame() {
  if (screen !== 'title') return;
  screen = 'play';
  hud.title.classList.add('hidden');
  unlockSound(sound);
}

function restartGame() {
  const fresh = createWorld(seed);
  Object.keys(fresh).forEach((key) => {
    world[key] = fresh[key];
  });
  screen = 'play';
  bannerText = '';
  hideBanner();
  hud.complete.classList.add('hidden');
  hud.over.classList.add('hidden');
  hud.title.classList.add('hidden');
  lastLogCount = -1;
}

function handleEvents(events) {
  if (events & EVENT_SCANNED) playScan(sound);
  if (events & EVENT_SURVEYED) {
    playSurvey(sound);
    const last = world.log.entries[world.log.entries.length - 1];
    if (last) showBanner(`DISCOVERY — ${last.site.toUpperCase()}`, 4);
  }
  if (events & EVENT_DOCKED) playDock(sound);
  if (events & EVENT_HIT) playHit(sound);
  if (events & EVENT_REVEALED) {
    playReveal(sound);
    showBanner('NEW SIGNAL — AN ANOMALY ANSWERS THE SCAN', 4);
  }
  if (events & EVENT_COMPLETE) {
    screen = 'complete';
    hud.completeStats.textContent =
      `Survey complete in ${formatClock(world.clock)} — ${world.discoveries} sites, ` +
      `${world.ore} ore, ${world.data} data, ${world.credits} credits. Score ${worldScore(world)}.`;
    hud.complete.classList.remove('hidden');
  }
  if (events & EVENT_OVER) {
    screen = 'over';
    hud.overReason.textContent = world.overReason;
    hud.over.classList.remove('hidden');
  }
}

function syncHud() {
  const ship = world.ship;
  hud.clock.textContent = formatClock(world.clock);
  hud.score.textContent = String(worldScore(world));
  hud.fuel.style.width = `${ship.fuel}%`;
  hud.fuelText.textContent = `${Math.round(ship.fuel)} / 100`;
  hud.hull.style.width = `${ship.hull}%`;
  hud.hullText.textContent = `${Math.round(ship.hull)} / 100`;
  hud.ore.textContent = String(world.ore);
  hud.data.textContent = String(world.data);
  hud.credits.textContent = String(world.credits);
  hud.discoveries.textContent = `${world.discoveries} / ${world.sites.length}`;
  if (bannerText && world.clock > bannerUntil) {
    bannerText = '';
    hideBanner();
  }
  if (world.log.entries.length !== lastLogCount) {
    lastLogCount = world.log.entries.length;
    hud.log.innerHTML = world.log.entries
      .slice(-8)
      .map((e) => {
        const reward = e.reward ? ` <span class="log-reward">+${e.reward.ore} ore · +${e.reward.data} data · +${e.reward.credits} cr</span>` : '';
        return `<li><span class="log-time">${e.time}</span> <b>${e.site}</b> — ${e.text}${reward}</li>`;
      })
      .join('');
    hud.log.scrollTop = hud.log.scrollHeight;
  }
}

function handleClick(click) {
  if (!click || screen !== 'play') return;
  const camera = cameraFor(world);
  const wx = click.x + camera.x;
  const wy = click.y + camera.y;
  let best = null;
  let bestD = 70;
  for (const site of world.sites) {
    if (site.hidden && !site.revealed) continue;
    const d = Math.hypot(site.x - wx, site.y - wy);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  const stationD = Math.hypot(world.station.x - wx, world.station.y - wy);
  if (stationD < 90) {
    world.waypoint = { x: world.station.x, y: world.station.y, label: 'PORT VELA' };
    return;
  }
  world.waypoint = best
    ? { x: best.x, y: best.y, label: best.name.toUpperCase() }
    : { x: wx, y: wy, label: 'WAYPOINT' };
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (screen === 'play') {
    const thrust = readThrust(input);
    const events = stepWorld(world, {
      ax: thrust.ax,
      ay: thrust.ay,
      scan: takeScan(input),
      survey: input.surveyHeld,
      dock: takeDock(input),
    }, dt);
    handleEvents(events);
    handleClick(takeClick(input));
  } else if (screen === 'title') {
    takeClick(input);
    if (input.anyKey) startGame();
  }
  syncHud();
  const camera = cameraFor(world);
  drawScene(ctx, world, camera, now / 1000);
  drawMinimap(miniCtx, world, mini.width, mini.height);
  requestAnimationFrame(frame);
}

attachInput(input, canvas, () => unlockSound(sound));
// Debug handle for headless play-testing (read-only state inspection).
window.__vela = { world, get screen() { return screen; } };
window.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') {
    const muted = toggleMute(sound);
    showBanner(muted ? 'SOUND OFF' : 'SOUND ON', 1.5);
  }
  if ((event.key === 'r' || event.key === 'R') && screen !== 'title') restartGame();
  if (event.key === 'Enter' && screen === 'title') startGame();
});

if (shotName) {
  // Screenshot mode: stage the scene once and freeze it — the frame the
  // capture takes is exactly the staged state, every time. The title
  // overlay stays down: a shot shows the game being played, not its menu.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  hud.title.classList.add('hidden');
  frozenTime = world.clock;
  if (staged.banner) showBanner(staged.banner, 3600);
  if (staged.screen === 'complete') {
    hud.completeStats.textContent =
      `Survey complete in ${formatClock(world.clock)} — ${world.discoveries} sites, ` +
      `${world.ore} ore, ${world.data} data, ${world.credits} credits. Score ${worldScore(world)}.`;
    hud.complete.classList.remove('hidden');
  }
  syncHud();
  const camera = cameraFor(world);
  drawScene(ctx, world, camera, frozenTime);
  drawMinimap(miniCtx, world, mini.width, mini.height);
  document.title = `VELA DRIFT — shot ${shotName}`;
} else {
  hud.title.classList.remove('hidden');
  requestAnimationFrame(frame);
}
