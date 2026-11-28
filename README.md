# Gobble Dash — The Great Turkey Escape

[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/gregorionainggolan8-tech/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/gregorionainggolan8-tech/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An entry for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).

Thanksgiving is coming. Farmer Jed has the oven on and the carving knife out — and
you are the turkey. Run 1000 metres from the farmyard, through the farmhouse kitchen,
to the forest gate. Jump fences and pumpkins, dodge the carving knives the farmer
hurls at you, time the oven's flames, hide in the hay bales when he gets too close,
and grab corn, bells and golden feathers on the way. Get caught and it's dinner time.

## How to play

- **← → / A D** — move (the turkey roams a band of the screen)
- **SPACE / ↑ / W** — jump
- **↓ / S** — duck and hide behind a hay bale (the farmer searches, then gives up)
- **Click** — steer toward that spot and jump
- **P** — pause · **R** — run again · **M** — mute

HUD: score, distance to the 1000 m forest gate, 3 lives, stage, corn count, and a
farmer-gap bar — when it turns red and **SPOTTED!** flashes, he is right behind you.
A bell distracts him, a golden feather makes you unstoppable for 5 seconds.

All art is drawn in code on canvas and all sound is synthesised with WebAudio —
no downloaded images, audio or fonts, no network requests. The best score lives in
memory only (no cookies, no localStorage), so the game runs the same on the hosted
page that forbids them.

## Play it locally

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Screenshot scenes: `?shot=title|play|kitchen|end` (add `&seed=N` to fix the run).

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning numbers, autumn palette, stages
- `game/src/random.js` — seeded random (replayable runs and screenshots)
- `game/src/audio.js` — synthesised WebAudio sounds and the folk tune
- `game/src/input.js` — keyboard and mouse
- `game/src/world.js` — the run: spawning, physics, the farmer's chase/search/stun
- `game/src/render.js` — all canvas art, HUD, title / pause / caught / escaped screens
- `game/src/shots.js` — staged screenshot scenes with an autopilot
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — copies `game/` and `screenshots/` to `/output`, writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
