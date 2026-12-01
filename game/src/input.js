// Keyboard and pointer input. Held keys steer the gardener; one-shot presses (use the
// tool, sleep, open the shop, pause, sell, mute) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost and never counted twice.
// Mouse clicks carry their logical coordinates, so the loop can act on the plot under
// the pointer. Touch works through pointer events too.

export const ACTION_USE = 1;
export const ACTION_SLEEP = 2;
export const ACTION_SHOP = 4;
export const ACTION_PAUSE = 8;
export const ACTION_SELL = 16;
export const ACTION_MUTE = 32;
export const ACTION_CONFIRM = 64;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const USE = new Set(['KeyE', 'Space', 'Enter']);
const SLEEP = new Set(['KeyN']);
const SHOP = new Set(['KeyB']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SELL = new Set(['KeyV']);
const MUTE = new Set(['KeyM']);

export function createInput(target, onClick) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (USE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_USE | ACTION_CONFIRM;
    } else if (SLEEP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SLEEP;
    } else if (SHOP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SHOP;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SELL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SELL;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code.startsWith('Digit')) {
      // Digits 1..6 pick a seed straight from the inventory bar. Each digit rides
      // one bit of the flags (a shift, not a multiple: 0x100 * digit would share bits).
      const digit = Number(event.code.slice(5));
      if (digit >= 1 && digit <= 6 && !event.repeat) actions |= 1 << (8 + digit);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });

  // Clicks land on the canvas in window pixels; the caller scales them to the field.
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    onClick((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  });

  return {
    /** The steering direction: -1, 0 or 1 on each axis. */
    direction() {
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
