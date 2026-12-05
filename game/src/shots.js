// Fixed scenes for the entry's screenshots (?shot=start|play|end&seed=1).
// Each one sets the game to a real, reachable state and draws one frame from it,
// so the screenshots are renders of the game's own code, not mock-ups.
export function applyShot(game, shot, helpers) {
  const { world, ship } = game;
  if (shot === 'start') {
    // Title screen over the home station, ship parked beside it.
    game.state = 'title';
    ship.x = world.home.x + 90;
    ship.y = world.home.y + 40;
    ship.angle = -0.6;
    game.cam.x = Math.max(0, Math.min(3600 - 1280, ship.x - 640));
    game.cam.y = Math.max(0, Math.min(2400 - 800, ship.y - 400));
    return;
  }
  if (shot === 'play') {
    // Mid-mission: two sites surveyed, ship closing on Vespera, log entries live.
    game.state = 'playing';
    const vespera = world.sites.find((s) => s.id === 'vespera');
    const keth = world.sites.find((s) => s.id === 'keth');
    const icemere = world.sites.find((s) => s.id === 'icemere');
    game.missionTime = 94;
    // Pretend two surveys already happened, through the same code path the
    // game uses (so the cargo, credits and log match a real run).
    helpers.surveySite(keth);
    helpers.surveySite(icemere);
    game.state = 'playing'; // surveySite may flip to complete; keep playing here
    ship.x = vespera.x - vespera.radius - 420;
    ship.y = vespera.y + 90;
    ship.vx = 60;
    ship.vy = -10;
    ship.angle = 0.15;
    ship.thrusting = true;
    game.cam.x = Math.max(0, Math.min(3600 - 1280, ship.x - 640));
    game.cam.y = Math.max(0, Math.min(2400 - 800, ship.y - 400));
    game.input.target = { x: vespera.x, y: vespera.y };
    helpers.addLog('Approaching Vespera — hold SPACE in range to scan.');
    return;
  }
  if (shot === 'end') {
    // Mission complete: every site surveyed, summary on screen.
    game.state = 'playing';
    game.missionTime = 218;
    for (const s of [...world.sites]) helpers.surveySite(s);
    ship.x = world.home.x + 110;
    ship.y = world.home.y - 60;
    ship.angle = Math.PI;
    game.cam.x = Math.max(0, Math.min(3600 - 1280, ship.x - 640));
    game.cam.y = Math.max(0, Math.min(2400 - 800, ship.y - 400));
    return;
  }
}
