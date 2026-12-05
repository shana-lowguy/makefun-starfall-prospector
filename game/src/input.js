// Keyboard and mouse input. Keys are tracked as a live set; a click on the
// canvas sets an autopilot target in world coordinates (the camera offset is
// supplied by the game when it reads the click).
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    target: null, // {x, y} world point the autopilot steers toward, or null
    clicked: false, // a fresh click this frame (consumed by the game loop)
    clickPoint: null,
    pressed: new Set(), // keys pressed since last frame (for one-shot actions)
  };

  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) state.pressed.add(e.key.toLowerCase());
    keys.add(e.key.toLowerCase());
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  const blur = () => {
    keys.clear();
    state.target = null;
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.clicked = true;
    state.clickPoint = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });

  state.isDown = (k) => keys.has(k);
  state.wasPressed = (k) => state.pressed.has(k);
  state.endFrame = () => {
    state.pressed.clear();
    state.clicked = false;
    state.clickPoint = null;
  };
  return state;
}
