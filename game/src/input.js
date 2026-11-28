// Keyboard and mouse for Gobble Dash. Arrow keys / WASD move and jump, Down / S hides,
// Space or Enter confirms, P pauses, R restarts, M mutes. A mouse click during play steers
// the turkey toward that spot and jumps; a click on a title or end screen starts a run.
// Buttons are hit-tested here from the rectangles render.js draws, so the two agree.
import { VIEW } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

export const START_BUTTON = { x: 360, y: 398, width: 240, height: 62 };
export const AGAIN_BUTTON = { x: 360, y: 428, width: 240, height: 62 };

export function createInput(canvas, audio) {
  let actions = 0;
  let moveTargetX = null; // screen x the turkey is steering toward after a click, or null
  let jumpQueued = false;
  const keys = new Set();

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (audio) audio.unlock();
    if (key === ' ' || key === 'enter') {
      actions |= ACTION_CONFIRM;
      jumpQueued = true;
    }
    if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    if (key === 'r') actions |= ACTION_RESTART;
    if (key === 'm') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function onPointerDown(event) {
    if (audio) audio.unlock();
    const point = canvasPoint(event);
    actions |= ACTION_CONFIRM;
    jumpQueued = true;
    moveTargetX = point.x;
  }

  function onPointerMove(event) {
    if (event.buttons === 0) return;
    moveTargetX = canvasPoint(event).x;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);

  return {
    /** -1, 0 or 1: which way the turkey is steering this frame. */
    steer(turkeyX) {
      if (keys.has('arrowleft') || keys.has('a')) return -1;
      if (keys.has('arrowright') || keys.has('d')) return 1;
      if (moveTargetX !== null) {
        if (moveTargetX < turkeyX - 12) return -1;
        if (moveTargetX > turkeyX + 12) return 1;
        moveTargetX = null;
      }
      return 0;
    },
    /** True while the player holds Down / S: duck and hide behind a hay bale. */
    hiding() {
      return keys.has('arrowdown') || keys.has('s');
    },
    takeJump() {
      const queued = jumpQueued;
      jumpQueued = false;
      return queued;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
