// Gobble Dash — the world: one run of a turkey fleeing the farmer from the farmyard,
// through the farmhouse kitchen, to the forest gate. It owns the state, the spawning, the
// farmer's chase, search and stun, and every collision. It draws nothing and hears nothing:
// render.js paints this state and main.js plays its sounds.
import {
  BASE_SPEED, BELL_GAP_BONUS, BELL_POINTS, CORN_POINTS, ESCAPE_DISTANCE, FARMER_CATCH_GAP,
  FARMER_MAX_GAP, FARMER_START_GAP, FEATHER_POINTS, FEATHER_SECONDS, FOREST_DISTANCE, GROUND_Y, HIDE_GAP_BONUS,
  HIDE_SECONDS, JUMP_VELOCITY, LIVES, MAX_SPEED, METRE_POINTS, METRES_PER_PX, SPEED_PER_METRE,
  STAGE2_DISTANCE, STUMBLE_SECONDS, TURKEY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1; // the turkey took a hit (lost a life or stumbled)
export const EVENT_CORN = 2;
export const EVENT_BELL = 4;
export const EVENT_FEATHER = 8;
export const EVENT_CAUGHT = 16; // the farmer grabbed the turkey: run over
export const EVENT_ESCAPED = 32; // the turkey reached the forest gate: run won
export const EVENT_HIDE = 64; // the turkey ducked behind a hay bale
export const EVENT_FOUND = 128; // the farmer gave up searching and fell back
export const EVENT_SPOTTED = 256; // the farmer closed in enough to trigger the warning

export const KIND_FENCE = 'fence';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_HAY = 'hay';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';
export const KIND_PIN = 'pin';
export const KIND_CORN = 'corn';
export const KIND_BELL = 'bell';
export const KIND_FEATHER = 'feather';

// Widths and heights (px) of everything that can be hit or collected.
const SIZES = {
  [KIND_FENCE]: { w: 34, h: 52 },
  [KIND_PUMPKIN]: { w: 46, h: 38 },
  [KIND_HAY]: { w: 70, h: 54 },
  [KIND_KNIFE]: { w: 40, h: 14 },
  [KIND_OVEN]: { w: 84, h: 56 },
  [KIND_PIN]: { w: 56, h: 18 },
  [KIND_CORN]: { w: 30, h: 34 },
  [KIND_BELL]: { w: 30, h: 34 },
  [KIND_FEATHER]: { w: 30, h: 34 },
};

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      distance: 0, // metres run
      score: 0,
      lives: LIVES,
      corn: 0,
      best: 0, // best score of this visit only (kept in memory, never stored)
      speed: BASE_SPEED,
      scroll: 0, // px of world scrolled past
      turkey: {
        x: TURKEY.runX, y: GROUND_Y - TURKEY.height, w: TURKEY.width, h: TURKEY.height,
        vy: 0, onGround: true, hidden: false, facing: 1, runPhase: 0, stumble: 0, invincible: 0,
        feather: 0, dead: false,
      },
      farmer: {
        gap: FARMER_START_GAP, // px behind the turkey
        mode: 'chase', // chase | search | stunned
        timer: 0, runPhase: 0, throwTimer: 3.5, searchHay: null,
        nextSprint: 9, sprint: 0, // the farmer sprints in bursts to close the gap
      },
      items: [], // obstacles and pickups, all moving left at the scroll speed
      leaves: [], // drifting autumn leaves for atmosphere
      spawnTimer: 1.1,
      pickupTimer: 2.2,
      spotted: false, // the warning is showing
      stage: 0,
      over: null, // 'caught' | 'escaped' once the run ends
      message: '', // a short floating note ("SPOTTED!", "+50", ...)
      messageTimer: 0,
    };
  }

  function stageOf(distance) {
    if (distance >= FOREST_DISTANCE) return 2;
    if (distance >= STAGE2_DISTANCE) return 1;
    return 0;
  }

  function spawnObstacle() {
    const stage = state.stage;
    const roll = random.next();
    let kind;
    if (stage === 0) {
      kind = roll < 0.34 ? KIND_FENCE : roll < 0.62 ? KIND_PUMPKIN : roll < 0.9 ? KIND_HAY : KIND_FENCE;
    } else if (stage === 1) {
      kind = roll < 0.3 ? KIND_OVEN : roll < 0.55 ? KIND_PIN : roll < 0.8 ? KIND_KNIFE : KIND_HAY;
    } else {
      kind = roll < 0.4 ? KIND_FENCE : roll < 0.7 ? KIND_PUMPKIN : KIND_HAY;
    }
    // A spawned knife must not fly into a lane that already holds a ground
    // obstacle near the turkey: the pair would be unjumpable, however well timed.
    if (kind === KIND_KNIFE) {
      const crowded = state.items.some((item) => item.active
        && (item.kind === KIND_FENCE || item.kind === KIND_PUMPKIN || item.kind === KIND_HAY || item.kind === KIND_OVEN || item.kind === KIND_PIN)
        && item.x > state.turkey.x - 50 && item.x < state.turkey.x + 520);
      if (crowded) return;
    }
    const size = SIZES[kind];
    const item = {
      kind, active: true, x: 1000, y: GROUND_Y - size.h, w: size.w, h: size.h,
      vy: 0, phase: random.range(0, Math.PI * 2), flame: 0, flameTimer: random.range(0.4, 1.4),
    };
    if (kind === KIND_KNIFE) {
      // A knife the farmer hurls in a low arc from the left, at the turkey's chest:
      // a standing turkey is hit, a jumping turkey is missed.
      item.x = 60;
      item.y = GROUND_Y - 60;
      item.vy = -180;
      item.vx = 430;
    }
    if (kind === KIND_PIN) item.y = GROUND_Y - size.h + 4;
    if (kind === KIND_OVEN) {
      // Ovens arrive with their fire already up, so the player sees the danger
      // from across the room; the flame then cycles on and off as usual.
      item.flame = 1;
      item.flameTimer = random.range(1.2, 2.0);
    }
    state.items.push(item);
  }

  function spawnPickup() {
    const roll = random.next();
    const kind = roll < 0.62 ? KIND_CORN : roll < 0.85 ? KIND_BELL : KIND_FEATHER;
    const size = SIZES[kind];
    const height = random.pick([GROUND_Y - 110, GROUND_Y - 170, GROUND_Y - 60]);
    state.items.push({
      kind, active: true, x: 1000, y: height, w: size.w, h: size.h,
      vy: 0, phase: random.range(0, Math.PI * 2), flame: 0, flameTimer: 0,
    });
  }

  function spawnLeaf() {
    state.leaves.push({
      x: 980, y: random.range(20, 240), vy: random.range(18, 46), vx: random.range(-30, -8),
      size: random.range(5, 10), phase: random.range(0, Math.PI * 2),
      color: random.pick(['#e67e22', '#c0392b', '#f1c40f', '#d35400']),
    });
  }

  function turkeyBox() {
    const t = state.turkey;
    // A ducking turkey is a shorter target.
    const h = t.hidden ? t.h * 0.62 : t.h;
    return { x: t.x + 4, y: t.y + (t.h - h), w: t.w - 8, h };
  }

  function hitTurkey(kind) {
    const t = state.turkey;
    if (t.invincible > 0 || t.feather > 0 || t.hidden) return EVENT_NONE;
    state.lives -= 1;
    t.invincible = 1.4;
    t.stumble = STUMBLE_SECONDS;
    state.message = kind === KIND_KNIFE ? 'OUCH! A knife!' : kind === KIND_OVEN ? 'HOT! The oven!' : 'THUD!';
    state.messageTimer = 1.2;
    if (state.lives <= 0) {
      // Out of lives the turkey drops; the farmer closes in and grabs it.
      state.farmer.gap = FARMER_CATCH_GAP;
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  function reset() {
    const best = state.best;
    const next = freshState();
    next.best = best;
    Object.assign(state, next);
    for (let i = 0; i < 14; i += 1) spawnLeaf();
  }

  /**
   * Advance the world one fixed step. `steer` is -1, 0 or 1, `jump` a fresh jump press,
   * `hide` true while Down / S is held. Returns a bitmask of EVENT_* for sounds and screens.
   * When `attract` is true the title screen's idle farm runs behind the title (no farmer).
   */
  function step(dt, steer, jump, hide, attract = false) {
    state.time += dt;
    let events = EVENT_NONE;
    const t = state.turkey;
    const f = state.farmer;

    // Drifting leaves, always.
    if (state.leaves.length < 16 && random.next() < dt * 2) spawnLeaf();
    for (const leaf of state.leaves) {
      leaf.x += (leaf.vx - state.speed * 0.25) * dt;
      leaf.y += leaf.vy * dt + Math.sin(state.time * 2 + leaf.phase) * 12 * dt;
      if (leaf.x < -20 || leaf.y > 560) {
        leaf.x = 980;
        leaf.y = random.range(10, 200);
      }
    }

    if (attract) {
      // The title screen's farm: the turkey trots in place, the world scrolls slowly,
      // and the farmer runs just behind it, close enough to see.
      t.runPhase += dt * 9;
      f.gap = 130;
      f.runPhase += dt * 10;
      state.scroll += 60 * dt;
      return events;
    }
    if (state.over) return events;

    // --- the turkey ---
    if (t.stumble > 0) t.stumble -= dt;
    if (t.invincible > 0) t.invincible -= dt;
    if (t.feather > 0) t.feather -= dt;
    // Hiding first: a hidden turkey freezes the world — it crouches behind the bale
    // while the farmer searches, so the scroll, the distance and the hazards all wait.
    let nearHay = null;
    for (const item of state.items) {
      if (item.active && item.kind === KIND_HAY && Math.abs(item.x - t.x) < 70 && t.onGround) nearHay = item;
    }
    const wasHidden = t.hidden;
    t.hidden = Boolean(hide && nearHay && t.onGround);
    if (t.hidden && !wasHidden) {
      events |= EVENT_HIDE;
      f.mode = 'search';
      f.timer = HIDE_SECONDS;
      f.searchHay = nearHay;
      state.message = 'Hiding... shhh!';
      state.messageTimer = 1.4;
    }
    if (!t.hidden && wasHidden && f.mode === 'search') {
      f.mode = 'chase'; // slipped out early: the farmer is back on the trail
    }
    const runSpeed = BASE_SPEED + Math.min(MAX_SPEED - BASE_SPEED, state.distance * SPEED_PER_METRE);
    state.speed = t.hidden ? 0 : t.stumble > 0 ? runSpeed * 0.42 : runSpeed * (t.feather > 0 ? 1.18 : 1);
    if (jump && t.onGround && !t.hidden) {
      t.vy = JUMP_VELOCITY;
      t.onGround = false;
    }
    if (!t.onGround) {
      t.vy += 1900 * dt;
      t.y += t.vy * dt;
      if (t.y >= GROUND_Y - t.h) {
        t.y = GROUND_Y - t.h;
        t.vy = 0;
        t.onGround = true;
      }
    }
    // Steering: the turkey roams a band of the screen; the world does the running.
    const steerSpeed = 300;
    if (steer !== 0) {
      t.x = Math.max(TURKEY.minX, Math.min(TURKEY.maxX, t.x + steer * steerSpeed * dt));
      t.facing = steer;
    }
    t.runPhase += dt * (8 + state.speed / 60);

    // --- distance, score, stage ---
    state.scroll += state.speed * dt;
    state.distance += state.speed * METRES_PER_PX * dt;
    state.score += Math.floor(state.speed * METRES_PER_PX * dt * METRE_POINTS);
    const stage = stageOf(state.distance);
    if (stage !== state.stage) {
      state.stage = stage;
      state.message = stage === 1 ? 'Into the kitchen — watch the oven!' : 'The forest gate is near!';
      state.messageTimer = 2;
    }

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      // Never spawn a ground obstacle while a knife is crossing the turkey: a
      // knife and a fence arriving together would be unjumpable, however well timed.
      const knifeNear = state.items.some((item) => item.active && item.kind === KIND_KNIFE && item.x > state.turkey.x - 100 && item.x < state.turkey.x + 420);
      if (knifeNear) {
        state.spawnTimer = 0.5;
      } else {
        spawnObstacle();
        // Obstacles never arrive closer than about 1.1 s apart: a jump lasts 0.80 s
        // in the air, so a closer pair would be unjumpable, however well timed.
        const gap = Math.max(1.25, 2.0 - state.distance * 0.001);
        state.spawnTimer = gap * (0.9 + random.next() * 0.35);
      }
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer = 2.4 + random.next() * 2.2;
    }

    // --- the farmer ---
    f.runPhase += dt * 10;
    f.throwTimer -= dt;
    if (f.mode === 'stunned') {
      f.timer -= dt;
      if (f.timer <= 0) f.mode = 'chase';
    } else if (f.mode === 'search') {
      f.timer -= dt;
      // The farmer creeps up to the hay bale, peers in, finds nothing.
      if (f.timer <= 0) {
        f.mode = 'chase';
        f.gap = Math.min(FARMER_MAX_GAP, f.gap + HIDE_GAP_BONUS);
        events |= EVENT_FOUND;
        state.message = 'He lost you! Run!';
        state.messageTimer = 1.4;
      }
    } else {
      // Chase: the farmer gains whenever the turkey stumbles, loses a little
      // ground when it runs clean — and sprints in bursts, so he is often in view.
      // Bells and good hiding are what pull him back.
      f.nextSprint -= dt;
      if (f.nextSprint <= 0) {
        f.sprint = 2.2;
        f.nextSprint = 10 + random.next() * 4;
      }
      let drift;
      if (f.sprint > 0) {
        f.sprint -= dt;
        drift = -45;
      } else if (t.stumble > 0) drift = -55;
      else if (t.hidden) drift = 0;
      else drift = 7;
      f.gap = Math.max(FARMER_CATCH_GAP - 1, Math.min(FARMER_MAX_GAP, f.gap + drift * dt));
      if (f.throwTimer <= 0 && f.gap < 260 && state.distance > 60) {
        // The farmer hurls a carving knife at the turkey, in a low arc — but only
        // into a clear lane: a knife arriving together with a fence would be
        // unjumpable, however well timed.
        const crowded = state.items.some((item) => item.active
          && (item.kind === KIND_FENCE || item.kind === KIND_PUMPKIN || item.kind === KIND_HAY || item.kind === KIND_OVEN || item.kind === KIND_PIN)
          && item.x > t.x - 50 && item.x < t.x + 520);
        if (crowded) {
          f.throwTimer = 1.0;
        } else {
          const size = SIZES[KIND_KNIFE];
          state.items.push({
            kind: KIND_KNIFE, active: true, x: Math.max(20, t.x - f.gap + 40), y: GROUND_Y - 60,
            w: size.w, h: size.h, vy: -180, phase: 0, flame: 0, flameTimer: 0,
          });
          f.throwTimer = 4.5 + random.next() * 2;
        }
      }
    }
    const wasSpotted = state.spotted;
    state.spotted = f.gap <= 130 && f.mode !== 'stunned';
    if (state.spotted && !wasSpotted) events |= EVENT_SPOTTED;

    // --- items: move, animate, collide ---
    const box = turkeyBox();
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE && item.vy !== 0) {
        // A thrown knife arcs: it flies right and falls.
        item.x += 430 * dt;
        item.vy += 900 * dt;
        item.y += item.vy * dt;
        if (item.y > GROUND_Y + 40) item.active = false;
      } else {
        item.x -= state.speed * dt;
      }
      if (item.kind === KIND_OVEN) {
        item.flameTimer -= dt;
        if (item.flameTimer <= 0) {
          item.flame = item.flame === 0 ? 1 : 0;
          item.flameTimer = item.flame === 1 ? random.range(0.9, 1.5) : random.range(0.7, 1.3);
        }
      }
      if (item.kind === KIND_PIN) item.phase += dt * 6;
      if (item.x < -140) {
        item.active = false;
        continue;
      }
      if (item.kind === KIND_CORN || item.kind === KIND_BELL || item.kind === KIND_FEATHER) {
        const bob = Math.sin(state.time * 3 + item.phase) * 5;
        const pickupBox = { x: item.x, y: item.y + bob, w: item.w, h: item.h };
        if (overlaps(box, pickupBox)) {
          item.active = false;
          if (item.kind === KIND_CORN) {
            state.score += CORN_POINTS;
            state.corn += 1;
            state.message = `+${CORN_POINTS} corn!`;
            state.messageTimer = 0.9;
            events |= EVENT_CORN;
          } else if (item.kind === KIND_BELL) {
            state.score += BELL_POINTS;
            f.mode = 'stunned';
            f.timer = 2.2;
            f.gap = Math.min(FARMER_MAX_GAP, f.gap + BELL_GAP_BONUS);
            state.message = 'DING! The farmer is distracted!';
            state.messageTimer = 1.6;
            events |= EVENT_BELL;
          } else {
            state.score += FEATHER_POINTS;
            t.feather = FEATHER_SECONDS;
            t.invincible = FEATHER_SECONDS;
            state.message = 'Golden feather! Unstoppable!';
            state.messageTimer = 1.6;
            events |= EVENT_FEATHER;
          }
        }
        continue;
      }
      // Obstacles: an oven only burns while its flame is up, and then its fire
      // licks 40 px along the ground in front of the door — jump it like any
      // obstacle, a little later than a fence. A hidden turkey is never hit.
      if (t.hidden) continue;
      const hitBox = item.kind === KIND_OVEN && item.flame === 1
        ? { x: item.x - 40, y: item.y + 3, w: item.w + 37, h: item.h - 3 }
        : { x: item.x + 3, y: item.y + 3, w: item.w - 6, h: item.h - 3 };
      if (overlaps(box, hitBox)) {
        item.active = false;
        const result = hitTurkey(item.kind);
        events |= result;
        if (events & EVENT_CAUGHT) break;
      }
    }
    state.items = state.items.filter((item) => item.active);

    // --- caught or escaped ---
    if (f.gap <= FARMER_CATCH_GAP && !state.over) {
      state.over = 'caught';
      t.dead = true;
      events |= EVENT_CAUGHT;
    }
    if (state.distance >= ESCAPE_DISTANCE && !state.over) {
      state.over = 'escaped';
      state.score += 1000;
      events |= EVENT_ESCAPED;
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;
    return events;
  }

  return { state, reset, step, stageOf };
}
