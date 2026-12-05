// All drawing: the starfield, the map, the ship, and the HUD (resources, log,
// minimap). The canvas is world-space with a camera that follows the ship;
// the HUD is drawn in screen space afterwards.
import { CONFIG } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, game, time) {
  const { world, ship, cam } = game;
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.fillStyle = '#070a18';
  ctx.fillRect(0, 0, W, H);

  // Starfield, drawn in world space so it scrolls with the camera.
  for (const s of world.stars) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
    const a = 0.45 + 0.4 * Math.sin(time * 1.3 + s.twinkle);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Orbit guides around home.
  ctx.strokeStyle = '#ffffff14';
  ctx.lineWidth = 1;
  for (const s of world.sites) {
    ctx.beginPath();
    ctx.ellipse(world.home.x - cam.x, world.home.y - cam.y, s.orbit, s.orbit * 0.75, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Drifting rocks.
  ctx.fillStyle = '#8a8fa8';
  for (const r of world.rocks) {
    const rx = r.x - cam.x;
    const ry = r.y - cam.y;
    if (rx < -20 || rx > W + 20 || ry < -20 || ry > H + 20) continue;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(r.rot + time * r.spin);
    ctx.beginPath();
    ctx.moveTo(-r.r, -r.r * 0.4);
    ctx.lineTo(-r.r * 0.3, -r.r);
    ctx.lineTo(r.r, -r.r * 0.5);
    ctx.lineTo(r.r * 0.7, r.r * 0.7);
    ctx.lineTo(-r.r * 0.6, r.r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawHome(ctx, game);
  for (const s of world.sites) drawSite(ctx, game, s, time);
  drawShip(ctx, game, time);
  drawAutopilot(ctx, game);
}

function drawHome(ctx, game) {
  const { world, cam } = game;
  const x = world.home.x - cam.x;
  const y = world.home.y - cam.y;
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  if (x < -80 || x > W + 80 || y < -80 || y > H + 80) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#7fd0ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#12324a';
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7fd0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-58, 0);
  ctx.lineTo(58, 0);
  ctx.moveTo(0, -58);
  ctx.lineTo(0, 58);
  ctx.stroke();
  ctx.fillStyle = '#bfe9ff';
  ctx.font = 'bold 13px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MERIDIAN GATE', 0, 66);
  ctx.restore();
}

function drawSite(ctx, game, s, time) {
  const { cam } = game;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  if (x < -120 || x > W + 120 || y < -120 || y > H + 120) return;
  ctx.save();
  ctx.translate(x, y);
  // Glow for unsurveyed sites so the player can spot them.
  if (!s.surveyed) {
    const pulse = 0.25 + 0.12 * Math.sin(time * 2 + s.x);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface detail: a darker band and a crater or two.
  ctx.fillStyle = '#00000033';
  ctx.beginPath();
  ctx.ellipse(0, s.radius * 0.25, s.radius * 0.9, s.radius * 0.32, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-s.radius * 0.35, -s.radius * 0.3, s.radius * 0.16, 0, Math.PI * 2);
  ctx.arc(s.radius * 0.3, s.radius * 0.1, s.radius * 0.11, 0, Math.PI * 2);
  ctx.fill();
  if (s.surveyed) {
    ctx.strokeStyle = '#7fe0c0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7fe0c0';
    ctx.font = 'bold 12px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', 0, s.radius + 26);
  } else {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name.toUpperCase(), 0, -s.radius - 12);
    ctx.font = '12px "DejaVu Sans", sans-serif';
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText(`${s.kind} · ${s.resource} ${s.amount}`, 0, s.radius + 22);
  }
  ctx.restore();
}

function drawShip(ctx, game, time) {
  const { ship, cam } = game;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8ecf5';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a6ea5';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Scan progress ring around the ship.
  if (ship.scanning) {
    ctx.strokeStyle = '#7fe0c0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ship.scanProgress);
    ctx.stroke();
  }
}

function drawAutopilot(ctx, game) {
  const { ship, cam, input } = game;
  if (!input.target) return;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  const tx = input.target.x - cam.x;
  const ty = input.target.y - cam.y;
  ctx.strokeStyle = '#ffd16688';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(tx, ty, 8, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawHud(ctx, game) {
  const W = CONFIG.viewWidth;
  const { ship, cargo, credits, world, log, missionTime } = game;
  const surveyed = world.sites.filter((s) => s.surveyed).length;

  // Top bar.
  ctx.fillStyle = '#0b1020cc';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STARFALL PROSPECTOR', 14, 29);
  ctx.font = '13px "DejaVu Sans", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`Fuel ${Math.round(ship.fuel)}%`, 240, 29);
  ctx.fillStyle = '#fff';
  ctx.fillText(`◈ Ore ${cargo.ore}   ❄ Ice ${cargo.ice}   ✦ Exotic ${cargo.exotic}`, 380, 29);
  ctx.fillStyle = '#7fe0c0';
  ctx.fillText(`₡ ${credits} credits`, 660, 29);
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText(`Sites ${surveyed}/${world.sites.length}`, 800, 29);
  const mins = Math.floor(missionTime / 60);
  const secs = Math.floor(missionTime % 60).toString().padStart(2, '0');
  ctx.fillText(`⏱ ${mins}:${secs}`, 920, 29);

  // Fuel bar.
  ctx.fillStyle = '#ffffff22';
  ctx.fillRect(240, 34, 110, 5);
  ctx.fillStyle = ship.fuel > 25 ? '#7fe0c0' : '#ff6b5e';
  ctx.fillRect(240, 34, 110 * (ship.fuel / 100), 5);

  // Log panel, bottom left.
  const lines = log.slice(-4);
  ctx.fillStyle = '#0b1020b8';
  roundRect(ctx, 12, CONFIG.viewHeight - 30 - lines.length * 20 - 8, 470, lines.length * 20 + 14, 6);
  ctx.fill();
  ctx.font = '12px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'left';
  lines.forEach((entry, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#fff' : '#9fb2d8';
    ctx.fillText(entry, 20, CONFIG.viewHeight - 34 - (lines.length - 1 - i) * 20);
  });

  // Minimap, top right.
  const mw = 150;
  const mh = 100;
  const mx = W - mw - 12;
  const my = 56;
  ctx.fillStyle = '#0b1020b8';
  roundRect(ctx, mx, my, mw, mh, 6);
  ctx.fill();
  const sx = mw / CONFIG.worldWidth;
  const sy = mh / CONFIG.worldHeight;
  ctx.fillStyle = '#7fd0ff';
  ctx.beginPath();
  ctx.arc(mx + world.home.x * sx, my + world.home.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const s of world.sites) {
    ctx.fillStyle = s.surveyed ? '#7fe0c0' : s.color;
    ctx.beginPath();
    ctx.arc(mx + s.x * sx, my + s.y * sy, s.surveyed ? 2.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(mx + ship.x * sx, my + ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff88';
  ctx.strokeRect(mx, my, mw, mh);

  // Hint line under the top bar.
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '12px "DejaVu Sans", sans-serif';
  ctx.fillText('Arrows / WASD fly · Click to autopilot · SPACE scans a site in range · R restarts', 14, 64);
}

export function drawOverlay(ctx, game, title, lines, footer) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.fillStyle = '#05070fd9';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = '900 54px "DejaVu Serif", serif';
  ctx.fillText(title, W / 2, H / 2 - 90);
  ctx.font = '17px "DejaVu Sans", sans-serif';
  ctx.fillStyle = '#cfe0ff';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, H / 2 - 40 + i * 28));
  ctx.font = 'bold 15px "DejaVu Sans", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(footer, W / 2, H / 2 + 60);
}
