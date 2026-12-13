// Input: keyboard and pointer, held keys plus queued one-shot presses. Held keys give a movement vector; one-shot
// presses (interact, mute, restart, pause) and clicks are queued so a press
// between frames is never lost. Clicks are reported in logical 1280x720
// coordinates, converted by the callback the boot code supplies.

const MOVE_KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};
const PRESS_KEYS = { KeyE: 'interact', KeyM: 'mute', KeyR: 'restart', KeyP: 'pause', Enter: 'confirm', Space: 'confirm' };

export function createInput(canvas, toLogical) {
  const held = new Set();
  const presses = [];
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (MOVE_KEYS[event.code] || event.code === 'Space') event.preventDefault();
    if (MOVE_KEYS[event.code]) held.add(event.code);
    if (PRESS_KEYS[event.code] && !event.repeat) presses.push(PRESS_KEYS[event.code]);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') held.add('Shift');
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') held.delete('Shift');
  });
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    if (point) clicks.push(point);
  });

  return {
    moveVector() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const dir = MOVE_KEYS[code];
        if (dir) { x += dir[0]; y += dir[1]; }
      }
      const length = Math.hypot(x, y);
      return length > 0 ? { x: x / length, y: y / length } : { x: 0, y: 0 };
    },
    isSprinting() { return held.has('Shift'); },
    takePresses() { return presses.splice(0, presses.length); },
    takeClicks() { return clicks.splice(0, clicks.length); },
  };
}
