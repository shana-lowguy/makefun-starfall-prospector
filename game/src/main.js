// Starfall Prospector — game loop, ship physics, scanning, and game states.
// Fly the survey ship, scan all six sites, and bring the cargo home in the log.
import { CONFIG } from './config.js';
import { buildWorld, nearestSite } from './world.js';
import { createInput } from './input.js';
import { drawWorld, drawHud, drawOverlay } from './render.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || null;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  canvas.width = CONFIG.viewWidth;
  canvas.height = CONFIG.viewHeight;
}
fitCanvas();

const world = buildWorld(seed);
const input = createInput(canvas);

const game = {
  world,
  input,
  ship: {
    x: world.home.x,
    y: world.home.y + 120,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: CONFIG.fuelMax,
    thrusting: false,
    scanning: null, // site being scanned, or null
    scanProgress: 0,
  },
  cam: { x: 0, y: 0 },
  cargo: { ore: 0, ice: 0, exotic: 0 },
  credits: 0,
  log: [],
  missionTime: 0,
  state: 'title', // title | playing | complete
};

function addLog(text) {
  const mins = Math.floor(game.missionTime / 60);
  const secs = Math.floor(game.missionTime % 60).toString().padStart(2, '0');
  game.log.push(`[${mins}:${secs}] ${text}`);
  const status = document.getElementById('status');
  if (status) status.textContent = text;
}

function startMission() {
  game.state = 'playing';
  game.missionTime = 0;
  addLog('Survey launched from Meridian Gate. Six sites on the chart.');
  const next = nearestSite(world, game.ship.x, game.ship.y);
  if (next) addLog(`Nearest site: ${next.site.name} (${Math.round(next.dist)} px out).`);
}

function completeMission() {
  game.state = 'complete';
  addLog(`All ${world.sites.length} sites surveyed. Mission complete.`);
}

function surveySite(site) {
  site.surveyed = true;
  game.cargo[site.resource] += site.amount;
  const earned = site.amount * CONFIG.prices[site.resource];
  game.credits += earned;
  addLog(`Surveyed ${site.name}: +${site.amount} ${site.resource}, +${earned} credits.`);
  if (world.sites.every((s) => s.surveyed)) completeMission();
  else {
    const next = nearestSite(world, game.ship.x, game.ship.y);
    if (next) addLog(`Next: ${next.site.name} (${Math.round(next.dist)} px).`);
  }
}

function update(dt) {
  if (game.state !== 'playing') return;
  game.missionTime += dt;
  const ship = game.ship;

  // Start / restart keys are handled in the frame handler below.
  const left = input.isDown('arrowleft') || input.isDown('a');
  const right = input.isDown('arrowright') || input.isDown('d');
  const up = input.isDown('arrowup') || input.isDown('w');
  const brake = input.isDown('arrowdown') || input.isDown('s');

  if (left) ship.angle -= CONFIG.turnRate * dt;
  if (right) ship.angle += CONFIG.turnRate * dt;

  // Autopilot: click a point and the ship steers toward it.
  if (input.clicked && input.clickPoint) {
    input.target = { x: input.clickPoint.x + game.cam.x, y: input.clickPoint.y + game.cam.y };
  }
  let autoThrust = false;
  if (input.target) {
    const dx = input.target.x - ship.x;
    const dy = input.target.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 24) {
      input.target = null;
    } else {
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-CONFIG.turnRate * dt, Math.min(CONFIG.turnRate * dt, diff));
      autoThrust = Math.abs(diff) < 0.6 && dist > 120;
      // Ease off and brake as the target comes close, so the ship settles
      // beside it instead of overshooting.
      if (dist <= 120) {
        const f = Math.pow(0.25, dt);
        ship.vx *= f;
        ship.vy *= f;
      }
    }
  }

  ship.thrusting = false;
  if ((up || autoThrust) && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * CONFIG.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * CONFIG.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelBurn * dt);
    ship.thrusting = true;
    input.target = up ? null : input.target; // manual thrust cancels autopilot
  } else {
    ship.fuel = Math.min(CONFIG.fuelMax, ship.fuel + CONFIG.fuelRegen * dt);
  }
  if (brake) {
    // Strong brake: shed most velocity within about a second.
    const f = Math.pow(0.25, dt);
    ship.vx *= f;
    ship.vy *= f;
  }

  // Gentle drag and a speed cap.
  const dragF = Math.pow(1 - CONFIG.drag, dt);
  ship.vx *= dragF;
  ship.vy *= dragF;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(CONFIG.worldWidth - 30, ship.x));
  ship.y = Math.max(30, Math.min(CONFIG.worldHeight - 30, ship.y));

  // Scanning: hold SPACE near an unsurveyed site.
  const near = world.sites.find(
    (s) => !s.surveyed && Math.hypot(s.x - ship.x, s.y - ship.y) < s.radius + CONFIG.scanRange,
  );
  if (near && input.isDown(' ')) {
    if (ship.scanning !== near) {
      ship.scanning = near;
      ship.scanProgress = 0;
      addLog(`Scanning ${near.name}…`);
    }
    ship.scanProgress += dt / CONFIG.scanTime;
    if (ship.scanProgress >= 1) {
      ship.scanning = null;
      ship.scanProgress = 0;
      surveySite(near);
    }
  } else {
    ship.scanning = null;
    ship.scanProgress = 0;
  }

  // Camera follows the ship, clamped to the world.
  game.cam.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, ship.x - CONFIG.viewWidth / 2));
  game.cam.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, ship.y - CONFIG.viewHeight / 2));
}

function draw(time) {
  drawWorld(ctx, game, time);
  if (game.state === 'playing' || game.state === 'complete') drawHud(ctx, game);
  if (game.state === 'title') {
    drawOverlay(
      ctx,
      game,
      'STARFALL PROSPECTOR',
      [
        'Six uncharted sites. One survey ship. A hold full of questions.',
        'Fly with arrows or WASD, click anywhere to autopilot there,',
        'and hold SPACE near a site to scan it. Survey them all.',
      ],
      'Press ENTER or click to launch',
    );
  } else if (game.state === 'complete') {
    const total = game.cargo.ore + game.cargo.ice + game.cargo.exotic;
    drawOverlay(
      ctx,
      game,
      'MISSION COMPLETE',
      [
        `All six sites surveyed — ${total} units of cargo secured.`,
        `Ore ${game.cargo.ore} · Ice ${game.cargo.ice} · Exotic ${game.cargo.exotic}`,
        `Final purse: ${game.credits} credits in ${Math.floor(game.missionTime / 60)}:${Math.floor(game.missionTime % 60).toString().padStart(2, '0')}.`,
      ],
      'Press R to fly again',
    );
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;

  if (game.state === 'title' && (input.wasPressed('enter') || input.clicked)) startMission();
  if (game.state === 'complete' && input.wasPressed('r')) {
    location.reload();
  }
  if (game.state === 'playing' && input.wasPressed('r')) {
    location.reload();
  }

  update(dt);
  draw(time);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Deterministic screenshots: ?shot=start|play|end&seed=1 renders a fixed scene.
if (shot) applyShot(game, shot, { addLog, surveySite, startMission });

requestAnimationFrame(frame);
