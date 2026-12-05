// The star map: home station, survey sites placed on their orbits, and the
// background starfield. Everything is placed from the seed, so the map is
// identical every time the same seed is used.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const cx = CONFIG.worldWidth / 2;
  const cy = CONFIG.worldHeight / 2;

  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      r: 0.6 + rng() * 1.6,
      twinkle: rng() * Math.PI * 2,
      warm: rng() < 0.25,
    });
  }

  const sites = CONFIG.sites.map((s) => {
    const x = cx + Math.cos(s.angle) * s.orbit;
    const y = cy + Math.sin(s.angle) * s.orbit * 0.75;
    return { ...s, x, y, surveyed: false, scanned: 0 };
  });

  // A few drifting asteroids for scenery and the odd bump.
  const rocks = [];
  for (let i = 0; i < 26; i++) {
    rocks.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      r: 4 + rng() * 10,
      rot: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 0.4,
    });
  }

  return {
    seed,
    home: { x: cx, y: cy, name: CONFIG.homeName, radius: 46 },
    sites,
    stars,
    rocks,
  };
}

// The nearest unsurveyed site to a point, for the nav hint.
export function nearestSite(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    if (s.surveyed) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best ? { site: best, dist: bestD } : null;
}
