// The screenshot scenes behind ?shot=title|play|kitchen|end (with &seed=N). Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot — jump the obstacle ahead, chase the lowest corn, hide when the farmer is close
// and a hay bale is near — so every frame is what a short real game looks like, and the same
// seed always gives the same frame. The end scene's pilot looks only a moment ahead, so it
// gets caught, as a hurried player is.
import { STEP, TURKEY } from './config.js';
import {
  EVENT_CAUGHT, EVENT_ESCAPED, KIND_HAY, KIND_KNIFE, KIND_OVEN,
} from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 30; // the scene ends early once the farmer sprints into view
const KITCHEN_SECONDS = 95; // long enough for the oven wait (20 s) to complete
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 0.85; // seconds the good pilot looks ahead
const HORIZON_END = 0.22; // seconds the doomed pilot looks ahead
const SAMPLE = 1 / 60; // fine enough that a knife's brief overlap window is never skipped
const MARGIN = 12;

/** Seconds until standing still runs the turkey into a hazard; Infinity when it never does. */
function timeToHazard(state, horizon) {
  const t = state.turkey;
  for (let time = SAMPLE; time <= horizon; time += SAMPLE) {
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE) {
        const x = item.x + 430 * time;
        const y = item.y + item.vy * time + 450 * time * time;
        if (x < t.x + t.w && x + item.w > t.x && y < t.y + t.h && y + item.h > t.y) return time;
      } else if (item.kind === KIND_OVEN) {
        // An oven is a low jumpable box in any state; when its flame is up, the
        // fire reaches 40 px along the ground in front of it, so jump a little later.
        const flameReach = item.flame === 1 ? 40 : 0;
        const x = item.x - flameReach - state.speed * time;
        if (x < t.x + t.w && x + item.w + flameReach > t.x) return time;
      } else if (item.kind === 'corn' || item.kind === 'bell' || item.kind === 'feather') {
        continue;
      } else {
        // Ground hazards are checked even while the turkey is airborne: the pilot
        // must not chase corn mid-jump into the next fence.
        const x = item.x - state.speed * time;
        if (x < t.x + t.w - MARGIN && x + item.w > t.x + MARGIN) return time;
      }
    }
  }
  return Infinity;
}

/** Jump when a hazard is near, drift back to the running spot, hide when the farmer is close. */
export function autopilot(state, horizon) {
  const t = state.turkey;
  const danger = timeToHazard(state, horizon);
  let jump = false;
  let hide = false;
  let steer = 0;
  if (danger < 0.18 && t.onGround) jump = true;
  // Hide when a hay bale is right beside the turkey and the farmer is closing in.
  for (const item of state.items) {
    if (item.active && item.kind === KIND_HAY && Math.abs(item.x - t.x) < 60 && t.onGround) {
      if (state.farmer.gap < 150) hide = true;
    }
  }
  // The pilot never chases corn: steering right compresses how fast hazards arrive
  // (the turkey runs toward them), so a corn chase can put the next hazard inside
  // the jump's recovery. It only drifts back to its running spot, where the jump
  // timing has its full margin; low corn still crosses the turkey's path by itself.
  if (!hide && danger > 0.6) {
    if (t.x > TURKEY.runX + 12) steer = -1;
    else if (t.x < TURKEY.runX - 12) steer = 1;
  }
  return { steer, jump, hide };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score.
 * `kitchen` runs until the world reaches the kitchen, so the frame shows the oven and the
 * carving knives; `end` runs until the turkey is caught and shows the CAUGHT! screen.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    // The kitchen is far in; a careless pilot may be caught on the way, so retry with a
    // wider look-ahead until one run reaches the kitchen (the seed stream is fixed, so
    // the retries are deterministic too). Once there, wait for a flaming oven to slide
    // into view, so the frame shows the kitchen's danger, not an empty wall.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      world.reset();
      const horizon = HORIZON_PLAY + attempt * 0.35;
      let waited = 0;
      for (let i = 0; i < KITCHEN_SECONDS / STEP; i += 1) {
        const pilot = autopilot(world.state, horizon);
        const events = world.step(STEP, pilot.steer, pilot.jump, pilot.hide, false);
        if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
        if (world.state.distance >= 430) {
          const ovenInView = world.state.items.some((item) => item.active && item.kind === KIND_OVEN && item.flame === 1 && item.x > 420 && item.x < 820);
          if (ovenInView) break;
          waited += STEP;
          if (waited > 20) break; // no oven showed: take the frame anyway
        }
      }
      if (world.state.distance >= 430 && !world.state.over) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let i = 0; i < limit / STEP; i += 1) {
    const pilot = autopilot(world.state, horizon);
    if (name === 'end' && i * STEP > 25) {
      // After 25 seconds the doomed pilot gives up jumping: a fence stops it, the
      // farmer closes in, and the run ends caught — as a hurried player is caught.
      pilot.jump = false;
      pilot.hide = false;
    }
    const events = world.step(STEP, pilot.steer, pilot.jump, pilot.hide, false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
    // The play scene waits for the farmer to sprint back into view, so the frame
    // shows the chase, not just the turkey running alone.
    if (name === 'play' && world.state.distance >= 100 && world.state.farmer.gap <= 200) break;
  }
  const state = world.state;
  if (state.over === 'escaped') return { screen: SCREEN_ESCAPED, best: state.score };
  if (state.over === 'caught') return { screen: SCREEN_OVER, best: state.score };
  return { screen: SCREEN_PLAY, best: state.score };
}
