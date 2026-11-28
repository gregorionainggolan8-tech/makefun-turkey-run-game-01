// Gobble Dash — boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between five
// screens: title, play, paused, caught and escaped. The best score lives in memory only —
// this game never writes a cookie, localStorage or a service worker, so it runs the same
// on the hosted page that forbids them.
//
// ?seed=N fixes the run's randomness. ?shot=title|play|kitchen|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady and
// document.body.dataset.shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import {
  EVENT_BELL, EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_FEATHER, EVENT_FOUND,
  EVENT_HIDE, EVENT_HIT, EVENT_SPOTTED, createWorld,
} from './world.js';
import {
  SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      document.body.dataset.shotReady = '1';
      document.body.dataset.shotScreen = scene.screen;
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, audio);
  let screen = SCREEN_TITLE;
  let best = 0; // best score of this visit, memory only
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.gobble();
    audio.startMusic();
    announce('Playing. Three lives. Run 1000 metres to the forest gate.');
  }

  function endRun(over) {
    if (world.state.score > best) best = world.state.score;
    screen = over === 'escaped' ? SCREEN_ESCAPED : SCREEN_OVER;
    audio.stopMusic();
    if (over === 'escaped') {
      audio.fanfare();
      announce(`Escaped! Score ${world.state.score}. Best ${best}.`);
    } else {
      audio.caught();
      announce(`Caught. Score ${world.state.score}. Best ${best}.`);
    }
  }

  function playEvents(events) {
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_BELL) audio.bell();
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_HIDE) audio.hide();
    if (events & EVENT_FOUND) audio.gobble();
    if (events & EVENT_SPOTTED) {
      audio.spotted();
      announce('Spotted! The farmer is close behind you!');
    }
    if (events & EVENT_HIT) {
      audio.hurt();
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_CAUGHT) endRun('caught');
    else if (events & EVENT_ESCAPED) endRun('escaped');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (screen === SCREEN_TITLE && (actions & ACTION_CONFIRM)) startGame();
    else if (screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
      if (actions & (ACTION_CONFIRM | ACTION_RESTART)) startGame();
    } else if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, 0, false, false, true);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const jump = input.takeJump();
    const events = world.step(STEP, input.steer(world.state.turkey.x), jump, input.hiding(), false);
    playEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting knives fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click START to run from the farmer.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
