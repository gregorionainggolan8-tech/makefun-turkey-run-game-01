// Gobble Dash — the great turkey escape: every number that tunes the game lives here.
// One clear job: constants, the autumn palette and the two stages (farmyard, kitchen).
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 470;
export const STEP = 1 / 60;
export const ESCAPE_DISTANCE = 1000; // metres to the forest gate: reaching it means ESCAPED
export const STAGE2_DISTANCE = 400; // the farmyard ends and the farmhouse kitchen begins
export const FOREST_DISTANCE = 800; // the kitchen ends and the forest edge begins
export const LIVES = 3;
export const BASE_SPEED = 250; // px/s the world scrolls at the start
export const MAX_SPEED = 430;
export const SPEED_PER_METRE = 0.14;
export const GRAVITY = 1900;
export const JUMP_VELOCITY = -760;
export const METRES_PER_PX = 1 / 40;
export const FARMER_START_GAP = 200; // px behind the turkey when the run begins
export const FARMER_MAX_GAP = 260; // the farmer never falls further back than this
export const FARMER_CATCH_GAP = 34; // gap at or below this: the farmer grabs the turkey
export const FARMER_WARN_GAP = 130; // gap at or below this: the SPOTTED! warning shows
export const STUMBLE_SECONDS = 0.8; // how long a hit slows the turkey
export const HIDE_SECONDS = 2.6; // how long the farmer searches a hay bale
export const FEATHER_SECONDS = 5; // golden-feather invincibility
export const BELL_GAP_BONUS = 150; // px the farmer falls back when the bell rings
export const HIDE_GAP_BONUS = 130; // px the farmer falls back after a failed search
export const CORN_POINTS = 50;
export const BELL_POINTS = 100;
export const FEATHER_POINTS = 150;
export const METRE_POINTS = 10;

// The turkey's running box, and how far left and right it may roam on screen.
export const TURKEY = { width: 52, height: 56, minX: 90, maxX: 430, runX: 170 };
export const FARMER = { width: 58, height: 92 };

// Autumn palette: dusk orange sky, russet leaves, warm wood, deep kitchen browns.
export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e76f51',
  sun: '#ffd166',
  hillFar: '#8a5a3b',
  hillNear: '#6b4226',
  grass: '#7a8b3d',
  grassDry: '#b0893c',
  ground: '#7c4a21',
  groundDark: '#5e3517',
  barnRed: '#a63d2f',
  barnDark: '#7e2c22',
  wood: '#8b5a2b',
  woodDark: '#6b4226',
  kitchenWall: '#c98f5f',
  kitchenFloor: '#7a4a26',
  ovenBody: '#3d3d3d',
  ovenHot: '#ff6b35',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#4a2c17',
  turkeyBody: '#8d5a2b',
  turkeyDark: '#6b4226',
  turkeyWing: '#5e3a1a',
  featherRed: '#c0392b',
  featherOrange: '#e67e22',
  featherGold: '#f1c40f',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerSkin: '#f1c27d',
  farmerHat: '#d9a441',
  hudPanel: 'rgba(46, 24, 8, 0.72)',
  hudText: '#ffe8c2',
  danger: '#e74c3c',
  safe: '#7bc96f',
};

export const STAGE_NAMES = ['1 · THE FARMYARD', '2 · THE KITCHEN', '3 · THE FOREST EDGE'];
