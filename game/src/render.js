// Gobble Dash — the painter: every pixel of the game is drawn here with canvas calls.
// No images, no fonts from the network; the turkey, the farmer, the farm, the kitchen and
// every screen are shapes in code, in one coherent autumn palette (see config.js).
import {
  ESCAPE_DISTANCE, FARMER_MAX_GAP, FARMER_WARN_GAP, GROUND_Y, PALETTE, STAGE_NAMES, TURKEY, VIEW,
} from './config.js';
import { AGAIN_BUTTON, START_BUTTON } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function shadowText(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = 'rgba(40, 16, 4, 0.55)';
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x + 2, y + 3);
  text(ctx, str, x, y, size, color, align, weight);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  // --- backgrounds ---

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    if (state.stage === 1) {
      // The kitchen: warm wall above, wooden floor below.
      g.addColorStop(0, '#d99a63');
      g.addColorStop(0.62, PALETTE.kitchenWall);
      g.addColorStop(0.62, PALETTE.kitchenFloor);
      g.addColorStop(1, '#5e3517');
    } else {
      g.addColorStop(0, PALETTE.skyTop);
      g.addColorStop(0.55, PALETTE.skyMid);
      g.addColorStop(0.8, PALETTE.skyLow);
      g.addColorStop(0.8, PALETTE.grass);
      g.addColorStop(1, PALETTE.groundDark);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawSunAndClouds(state) {
    if (state.stage === 1) {
      // Kitchen window with a pumpkin pie cooling on the sill.
      ctx.fillStyle = '#ffe9b8';
      roundRect(ctx, 640, 60, 220, 150, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(744, 60, 12, 150);
      ctx.fillRect(640, 128, 220, 12);
      ctx.fillStyle = '#f7b267';
      ellipse(ctx, 700, 105, 34, 30);
      ctx.fillStyle = '#8d5a2b';
      ellipse(ctx, 800, 175, 52, 14);
      ctx.fillStyle = '#e67e22';
      ellipse(ctx, 800, 172, 44, 10);
      return;
    }
    // Low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ellipse(ctx, 800, 110, 46, 46);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ellipse(ctx, 800, 110, 70, 70);
    // Clouds drift with the scroll.
    ctx.fillStyle = 'rgba(255, 240, 214, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 260 - state.scroll * 0.12) % 1100 + 1100) % 1100 - 60;
      const cy = 56 + i * 34;
      ellipse(ctx, cx, cy, 52, 18);
      ellipse(ctx, cx + 34, cy + 6, 38, 14);
      ellipse(ctx, cx - 36, cy + 8, 34, 12);
    }
  }

  function drawHills(state) {
    if (state.stage === 1) {
      // Hanging pots and a shelf of jars on the kitchen wall.
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(60, 70);
      ctx.lineTo(300, 70);
      ctx.stroke();
      ctx.fillStyle = '#3d3d3d';
      ellipse(ctx, 110, 96, 26, 12);
      ellipse(ctx, 190, 96, 22, 11);
      ellipse(ctx, 260, 96, 24, 12);
      ctx.fillStyle = '#c0392b';
      ellipse(ctx, 420, 90, 16, 20);
      ctx.fillStyle = '#e67e22';
      ellipse(ctx, 460, 90, 16, 20);
      ctx.fillStyle = '#f1c40f';
      ellipse(ctx, 500, 90, 16, 20);
      // A shelf of preserves and a framed picture of a prize turkey.
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(40, 212, 180, 10);
      ctx.fillStyle = '#c0392b';
      ellipse(ctx, 72, 198, 13, 15);
      ctx.fillStyle = '#e67e22';
      ellipse(ctx, 112, 198, 13, 15);
      ctx.fillStyle = '#f1c40f';
      ellipse(ctx, 152, 198, 13, 15);
      ctx.fillStyle = '#7e2c22';
      ctx.fillRect(250, 150, 90, 70);
      ctx.fillStyle = '#ffe8c2';
      ctx.fillRect(258, 158, 74, 54);
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(ctx, 295, 196, 16, 13);
      ctx.fillStyle = '#d9a066';
      ellipse(ctx, 308, 182, 7, 7);
      return;
    }
    // Far hill, near hill, then the red barn.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 380);
    for (let x = 0; x <= VIEW.width; x += 60) {
      ctx.lineTo(x, 360 + Math.sin((x + state.scroll * 0.05) * 0.008) * 22);
    }
    ctx.lineTo(VIEW.width, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 420);
    for (let x = 0; x <= VIEW.width; x += 60) {
      ctx.lineTo(x, 408 + Math.sin((x + state.scroll * 0.1) * 0.01) * 16);
    }
    ctx.lineTo(VIEW.width, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // The barn, sliding past slowly.
    const barnX = ((420 - state.scroll * 0.25) % 1400 + 1400) % 1400 - 200;
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(barnX, 300, 170, 120);
    ctx.fillStyle = PALETTE.barnDark;
    ctx.beginPath();
    ctx.moveTo(barnX - 12, 302);
    ctx.lineTo(barnX + 85, 236);
    ctx.lineTo(barnX + 182, 302);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe8c2';
    ctx.fillRect(barnX + 66, 340, 38, 80);
    ctx.strokeStyle = '#ffe8c2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(barnX + 66, 340);
    ctx.lineTo(barnX + 104, 420);
    ctx.moveTo(barnX + 104, 340);
    ctx.lineTo(barnX + 66, 420);
    ctx.stroke();
  }

  function drawGround(state) {
    const gy = GROUND_Y;
    if (state.stage === 1) {
      ctx.fillStyle = PALETTE.kitchenFloor;
      ctx.fillRect(0, gy, VIEW.width, VIEW.height - gy);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let x = 0; x < VIEW.width; x += 90) ctx.fillRect(x, gy + 26, 88, 3);
      return;
    }
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, gy, VIEW.width, VIEW.height - gy);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, gy, VIEW.width, 12);
    // Grass tufts and fallen leaves scrolling past.
    ctx.strokeStyle = PALETTE.grassDry;
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const x = ((i * 97 - state.scroll) % 1050 + 1050) % 1050 - 40;
      ctx.beginPath();
      ctx.moveTo(x, gy + 12);
      ctx.lineTo(x + 4, gy + 2);
      ctx.moveTo(x + 8, gy + 12);
      ctx.lineTo(x + 10, gy + 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#d35400';
    for (let i = 0; i < 10; i += 1) {
      const x = ((i * 173 - state.scroll * 1.3) % 1050 + 1050) % 1050 - 40;
      ellipse(ctx, x, gy + 42 + (i % 3) * 12, 7, 3);
    }
    if (state.stage === 2) {
      // The forest gate at the end of the run: two pines and a wooden arch.
      const gateX = 880 - Math.max(0, (ESCAPE_DISTANCE - state.distance) * 8);
      ctx.fillStyle = '#2d5016';
      ctx.beginPath();
      ctx.moveTo(gateX - 30, gy);
      ctx.lineTo(gateX, gy - 150);
      ctx.lineTo(gateX + 30, gy);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(gateX + 90, gy);
      ctx.lineTo(gateX + 120, gy - 150);
      ctx.lineTo(gateX + 150, gy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(gateX + 24, gy - 130, 14, 130);
      ctx.fillRect(gateX + 82, gy - 130, 14, 130);
      ctx.fillRect(gateX + 14, gy - 142, 122, 16);
      text(ctx, 'FOREST GATE', gateX + 75, gy - 152, 13, '#ffe8c2');
    }
  }

  function drawLeaves(state) {
    for (const leaf of state.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(Math.sin(state.time * 2 + leaf.phase) * 0.8);
      ctx.fillStyle = leaf.color;
      ellipse(ctx, 0, 0, leaf.size, leaf.size * 0.45);
      ctx.restore();
    }
  }

  // --- characters and things ---

  function drawTurkey(state) {
    const t = state.turkey;
    if (t.dead) return; // the end screen shows the farmer holding the turkey instead
    ctx.save();
    ctx.translate(t.x + TURKEY.width / 2, t.y + TURKEY.height);
    if (t.feather > 0) {
      ctx.fillStyle = 'rgba(241, 196, 15, 0.35)';
      ellipse(ctx, 0, -28, 40, 34);
    }
    if (t.invincible > 0 && t.feather <= 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    const legSwing = t.onGround ? Math.sin(t.runPhase) * 10 : 6;
    const squash = t.onGround ? 1 + Math.sin(t.runPhase * 2) * 0.03 : 1;
    // Legs.
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -12);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Tail fan: five feathers fanning out behind.
    const tailColors = [PALETTE.featherRed, PALETTE.featherOrange, PALETTE.featherGold, PALETTE.featherOrange, PALETTE.featherRed];
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.save();
      ctx.translate(-14, -30);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = tailColors[i];
      ellipse(ctx, 0, -22, 8, 24);
      ctx.fillStyle = '#f5d76e';
      ellipse(ctx, 0, -38, 4, 7);
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.save();
    ctx.scale(1, squash);
    ellipse(ctx, 0, -26, 26, 24);
    ctx.restore();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ellipse(ctx, -2, -26, 15, 11);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ellipse(ctx, -4, -30, 10, 5);
    // Neck and head.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 16, -48, 9, 16);
    ctx.fillStyle = '#d9a066';
    ellipse(ctx, 20, -62, 11, 10);
    // Beak, wattle, eye.
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.moveTo(28, -64);
    ctx.lineTo(40, -60);
    ctx.lineTo(28, -57);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.featherRed;
    ellipse(ctx, 26, -54, 4, 7);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 23, -65, 2.4, 2.4);
    ctx.restore();
    if (t.hidden) {
      // A "shhh" bubble while the turkey hides behind the hay.
      ctx.fillStyle = 'rgba(255, 248, 220, 0.95)';
      roundRect(ctx, t.x - 8, t.y - 92, 66, 26, 12);
      ctx.fill();
      text(ctx, 'shhh!', t.x + 25, t.y - 79, 15, '#5e3517');
    }
  }

  function drawFarmer(state) {
    const f = state.farmer;
    // The farmer runs behind the turkey, `gap` px back; he is drawn at the turkey's x minus the gap.
    const x = state.turkey.x - f.gap;
    const y = GROUND_Y;
    const bob = Math.abs(Math.sin(f.runPhase)) * 4;
    ctx.save();
    ctx.translate(x + 29, y - bob);
    if (f.mode === 'stunned') {
      // Dizzy: stars circling his hat.
      ctx.fillStyle = PALETTE.featherGold;
      for (let i = 0; i < 3; i += 1) {
        const a = state.time * 3 + (i * Math.PI * 2) / 3;
        ellipse(ctx, Math.cos(a) * 26, -104 + Math.sin(a) * 6, 4, 4);
      }
    }
    // Legs, running.
    const swing = f.mode === 'search' ? Math.sin(f.runPhase * 0.4) * 4 : Math.sin(f.runPhase) * 12;
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(-8 + swing, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(8 - swing, 0);
    ctx.stroke();
    // Body: red shirt, blue overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -20, -72, 40, 42, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-16, -52, 32, 22);
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(-16, -58, 6, 6);
    ctx.fillRect(10, -58, 6, 6);
    // Arms: one pumping, one holding the carving knife.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-18, -64);
    ctx.lineTo(-28, -46 - swing * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, -64);
    ctx.lineTo(30, -52);
    ctx.stroke();
    // The carving knife, glinting.
    ctx.save();
    ctx.translate(32, -50);
    ctx.rotate(0.5 + Math.sin(state.time * 2) * 0.08);
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-4, 0, 8, 12);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.lineTo(2, -26);
    ctx.lineTo(-2, -26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Head, beard, straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 0, -84, 13, 14);
    ctx.fillStyle = '#e8e0d0';
    ellipse(ctx, 0, -74, 11, 8);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 5, -88, 2, 2);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 0, -94, 22, 6);
    ellipse(ctx, 0, -100, 13, 8);
    ctx.fillStyle = '#8d5a2b';
    ctx.fillRect(-13, -98, 26, 3);
    ctx.restore();
    if (f.mode === 'search') {
      text(ctx, '?', x + 29, y - 128, 26, '#ffe8c2');
    }
  }

  function drawItem(state, item) {
    const bob = Math.sin(state.time * 3 + item.phase) * 5;
    ctx.save();
    if (item.kind === 'fence') {
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(item.x, item.y + 8, 6, item.h - 8);
      ctx.fillRect(item.x + item.w - 6, item.y + 8, 6, item.h - 8);
      ctx.fillRect(item.x - 4, item.y + 12, item.w + 8, 7);
      ctx.fillRect(item.x - 4, item.y + 30, item.w + 8, 7);
    } else if (item.kind === 'pumpkin') {
      ctx.fillStyle = '#e67e22';
      ellipse(ctx, item.x + item.w / 2, item.y + item.h / 2, 23, 18);
      ctx.fillStyle = '#d35400';
      ellipse(ctx, item.x + item.w / 2 - 10, item.y + item.h / 2, 8, 16);
      ellipse(ctx, item.x + item.w / 2 + 10, item.y + item.h / 2, 8, 16);
      ctx.fillStyle = '#27ae60';
      ctx.fillRect(item.x + item.w / 2 - 2, item.y - 4, 5, 9);
      ctx.fillStyle = '#1a1a1a';
      ellipse(ctx, item.x + item.w / 2 - 8, item.y + 14, 2.5, 3.5);
      ellipse(ctx, item.x + item.w / 2 + 8, item.y + 14, 2.5, 3.5);
    } else if (item.kind === 'hay') {
      ctx.fillStyle = '#d9a441';
      roundRect(ctx, item.x, item.y, item.w, item.h, 12);
      ctx.fill();
      ctx.strokeStyle = '#b07f2a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(item.x + 6, item.y + 10 + i * 12);
        ctx.lineTo(item.x + item.w - 6, item.y + 10 + i * 12);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff3c4';
      text(ctx, 'HIDE!', item.x + item.w / 2, item.y - 12, 12, '#fff3c4');
    } else if (item.kind === 'knife') {
      ctx.translate(item.x + item.w / 2, item.y + item.h / 2);
      ctx.rotate(0.6);
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-20, -4, 12, 8);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.lineTo(18, -3);
      ctx.lineTo(20, 0);
      ctx.lineTo(18, 3);
      ctx.lineTo(-8, 5);
      ctx.closePath();
      ctx.fill();
    } else if (item.kind === 'oven') {
      ctx.fillStyle = PALETTE.ovenBody;
      roundRect(ctx, item.x, item.y, item.w, item.h, 8);
      ctx.fill();
      ctx.fillStyle = '#222';
      roundRect(ctx, item.x + 10, item.y + 14, item.w - 20, 28, 4);
      ctx.fill();
      ctx.fillStyle = '#9aa5ad';
      ctx.fillRect(item.x + 14, item.y + 6, item.w - 28, 5);
      if (item.flame === 1) {
        // The oven door is open and fire licks along the ground in front of it:
        // jump the whole thing, a little later than a fence.
        ctx.fillStyle = PALETTE.ovenHot;
        ctx.beginPath();
        ctx.moveTo(item.x - 40, item.y + item.h);
        ctx.quadraticCurveTo(item.x - 34, item.y + item.h - 34, item.x - 18, item.y + item.h - 6);
        ctx.quadraticCurveTo(item.x - 10, item.y + item.h - 26, item.x + 2, item.y + item.h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(item.x - 28, item.y + item.h);
        ctx.quadraticCurveTo(item.x - 24, item.y + item.h - 18, item.x - 12, item.y + item.h - 4);
        ctx.quadraticCurveTo(item.x - 6, item.y + item.h - 14, item.x + 2, item.y + item.h);
        ctx.closePath();
        ctx.fill();
        text(ctx, 'HOT!', item.x + item.w / 2, item.y - 14, 16, '#ff6b35');
      } else {
        text(ctx, 'cool... for now', item.x + item.w / 2, item.y - 14, 11, '#ffe8c2');
      }
    } else if (item.kind === 'pin') {
      ctx.translate(item.x + item.w / 2, item.y + item.h / 2);
      ctx.rotate(Math.sin(item.phase) * 0.25);
      ctx.fillStyle = '#d9c39a';
      roundRect(ctx, -28, -8, 56, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#8d5a2b';
      ellipse(ctx, -28, 0, 6, 8);
      ellipse(ctx, 28, 0, 6, 8);
    } else if (item.kind === 'corn') {
      ctx.translate(item.x + item.w / 2, item.y + bob);
      ctx.fillStyle = '#f1c40f';
      ellipse(ctx, 0, 0, 10, 15);
      ctx.fillStyle = '#d4a017';
      for (let r = -1; r <= 1; r += 1) {
        ctx.beginPath();
        ctx.moveTo(-8, r * 8);
        ctx.lineTo(8, r * 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#27ae60';
      ctx.beginPath();
      ctx.moveTo(-8, 8);
      ctx.lineTo(-14, 20);
      ctx.lineTo(-2, 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, 8);
      ctx.lineTo(14, 20);
      ctx.lineTo(2, 14);
      ctx.closePath();
      ctx.fill();
    } else if (item.kind === 'bell') {
      ctx.translate(item.x + item.w / 2, item.y + bob);
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.arc(0, 0, 14, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-14, 0, 28, 6);
      ctx.fillStyle = '#8d5a2b';
      ellipse(ctx, 0, 10, 4, 4);
      ctx.fillStyle = '#fff3c4';
      ellipse(ctx, -5, -6, 3, 3);
    } else if (item.kind === 'feather') {
      ctx.translate(item.x + item.w / 2, item.y + bob);
      ctx.rotate(0.4);
      ctx.fillStyle = PALETTE.featherGold;
      ellipse(ctx, 0, 0, 7, 18);
      ctx.fillStyle = '#fff3c4';
      ellipse(ctx, 0, -8, 3, 8);
    }
    ctx.restore();
  }

  // --- HUD and screens ---

  function drawHearts(state) {
    for (let i = 0; i < 3; i += 1) {
      const x = 26 + i * 30;
      const y = 78;
      ctx.fillStyle = i < state.lives ? '#e74c3c' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 5);
      ctx.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
      ctx.fill();
    }
  }

  function drawHud(state) {
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 12, 12, 300, 96, 12);
    ctx.fill();
    text(ctx, `SCORE ${state.score}`, 26, 32, 20, PALETTE.hudText, 'left');
    text(ctx, `${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 26, 58, 15, '#ffd166', 'left');
    drawHearts(state);
    text(ctx, STAGE_NAMES[state.stage], 948, 30, 15, PALETTE.hudText, 'right');
    text(ctx, `CORN ${state.corn}`, 948, 54, 15, '#ffd166', 'right');
    if (state.feather > 0) text(ctx, `FEATHER ${Math.ceil(state.feather)}s`, 948, 78, 15, '#f1c40f', 'right');
    // The farmer-gap bar: how close the farmer is behind the turkey.
    const gapRatio = Math.max(0, Math.min(1, state.farmer.gap / FARMER_MAX_GAP));
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 330, 14, 300, 30, 10);
    ctx.fill();
    const barColor = state.farmer.gap <= FARMER_WARN_GAP ? PALETTE.danger : PALETTE.safe;
    ctx.fillStyle = barColor;
    roundRect(ctx, 336, 20, 288 * gapRatio, 18, 7);
    ctx.fill();
    text(ctx, 'FARMER', 480, 29, 13, '#ffffff');
    if (state.spotted) {
      ctx.fillStyle = `rgba(231, 76, 60, ${0.25 + 0.15 * Math.sin(state.time * 8)})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      shadowText(ctx, 'SPOTTED! RUN!', VIEW.width / 2, 130, 34, '#ff6b5e');
    }
    if (state.messageTimer > 0 && state.message) {
      shadowText(ctx, state.message, VIEW.width / 2, 168, 20, '#ffe8c2');
    }
    // Controls hint, small, at the bottom.
    text(ctx, '← → move · SPACE jump · DOWN: hide behind hay · P pause · M mute', VIEW.width / 2, 524, 13, 'rgba(255,232,194,0.75)');
  }

  function drawPanel(x, y, w, h) {
    ctx.fillStyle = 'rgba(46, 24, 8, 0.88)';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 18);
    ctx.stroke();
  }

  function drawButton(rect, label, enabled = true) {
    ctx.fillStyle = enabled ? '#e67e22' : '#7a6a55';
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffe8c2';
    ctx.lineWidth = 2;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
    ctx.stroke();
    text(ctx, label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1, 22, '#fff8e6');
  }

  function drawTitle(state, best) {
    drawSky(state);
    drawSunAndClouds(state);
    drawHills(state);
    drawGround(state);
    drawLeaves(state);
    drawTurkey(state);
    drawFarmer(state);
    ctx.fillStyle = 'rgba(46, 24, 8, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    shadowText(ctx, 'GOBBLE DASH', VIEW.width / 2, 108, 64, '#ffd166');
    shadowText(ctx, 'The Great Turkey Escape', VIEW.width / 2, 168, 26, '#ffe8c2');
    drawPanel(230, 200, 500, 176);
    text(ctx, 'Thanksgiving is coming. Farmer Jed has the oven on', 480, 228, 17, PALETTE.hudText);
    text(ctx, 'and the carving knife out. You are the turkey.', 480, 254, 17, PALETTE.hudText);
    text(ctx, 'Run 1000 m to the forest gate. Jump fences, dodge', 480, 286, 17, PALETTE.hudText);
    text(ctx, 'knives, hide in the hay — and do not get caught.', 480, 312, 17, PALETTE.hudText);
    text(ctx, 'Corn +50 · Bell distracts the farmer · Golden feather = unstoppable', 480, 344, 14, '#ffd166');
    drawButton(START_BUTTON, '▶  START RUN');
    text(ctx, 'Keyboard: ← → move · SPACE jump · DOWN hide · P pause', 480, 486, 14, '#ffe8c2');
    text(ctx, 'Mouse: click to steer and jump · Click START to play', 480, 508, 14, '#ffe8c2');
    if (best > 0) text(ctx, `Best score this visit: ${best}`, 480, 56, 16, '#ffd166');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(30, 12, 2, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawPanel(330, 200, 300, 140);
    shadowText(ctx, 'PAUSED', 480, 244, 40, '#ffe8c2');
    text(ctx, 'Press P or click to keep running', 480, 296, 16, PALETTE.hudText);
  }

  function drawOver(state, best) {
    drawSky(state);
    drawGround(state);
    drawLeaves(state);
    for (const item of state.items) drawItem(state, item);
    // The farmer, holding the turkey by the legs, knife raised in triumph —
    // drawn at the left, clear of the panel.
    const fx = 120;
    const fy = GROUND_Y;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(-12, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -20, -72, 40, 42, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-16, -52, 32, 22);
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 0, -84, 13, 14);
    ctx.fillStyle = '#e8e0d0';
    ellipse(ctx, 0, -74, 11, 8);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 0, -94, 22, 6);
    ellipse(ctx, 0, -100, 13, 8);
    ctx.restore();
    // The turkey, upside down in the farmer's hand.
    ctx.save();
    ctx.translate(fx + 34, fy - 60);
    ctx.rotate(Math.PI * 0.9);
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 0, -26, 26, 24);
    ctx.fillStyle = '#d9a066';
    ellipse(ctx, 20, -62, 11, 10);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 23, -65, 2.4, 2.4);
    ctx.restore();
    ctx.fillStyle = 'rgba(46, 24, 8, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawPanel(230, 96, 500, 300);
    shadowText(ctx, 'CAUGHT!', 480, 152, 54, '#ff6b5e');
    text(ctx, 'Farmer Jed got you. The oven was already warm...', 480, 206, 18, PALETTE.hudText);
    text(ctx, `You ran ${Math.floor(state.distance)} m · Score ${state.score} · Corn ${state.corn}`, 480, 244, 18, '#ffd166');
    text(ctx, `Best score this visit: ${Math.max(best, state.score)}`, 480, 276, 16, PALETTE.hudText);
    text(ctx, 'The forest gate was so close. Try again, turkey!', 480, 312, 16, PALETTE.hudText);
    drawButton(AGAIN_BUTTON, '↻  RUN AGAIN');
    text(ctx, 'Press R or click RUN AGAIN', 480, 516, 14, '#ffe8c2');
  }

  function drawEscaped(state, best) {
    drawSky(state);
    drawSunAndClouds(state);
    drawHills(state);
    drawGround(state);
    drawLeaves(state);
    drawTurkey(state);
    ctx.fillStyle = 'rgba(46, 24, 8, 0.35)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawPanel(230, 96, 500, 300);
    shadowText(ctx, 'ESCAPED!', 480, 152, 54, '#7bc96f');
    text(ctx, 'You slipped through the forest gate. Free at last!', 480, 206, 18, PALETTE.hudText);
    text(ctx, `1000 m run · Score ${state.score} (incl. +1000 escape bonus)`, 480, 244, 18, '#ffd166');
    text(ctx, `Best score this visit: ${Math.max(best, state.score)}`, 480, 276, 16, PALETTE.hudText);
    text(ctx, 'Farmer Jed is still searching the haystacks.', 480, 312, 16, PALETTE.hudText);
    drawButton(AGAIN_BUTTON, '↻  RUN AGAIN');
    text(ctx, 'Press R or click RUN AGAIN', 480, 516, 14, '#ffe8c2');
  }

  function drawPlay(state) {
    drawSky(state);
    drawSunAndClouds(state);
    drawHills(state);
    drawGround(state);
    drawLeaves(state);
    for (const item of state.items) drawItem(state, item);
    drawFarmer(state);
    drawTurkey(state);
    drawHud(state);
  }

  return {
    draw(state, screen, best) {
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PLAY) drawPlay(state);
      else if (screen === SCREEN_PAUSED) {
        drawPlay(state);
        drawPaused();
      } else if (screen === SCREEN_OVER) drawOver(state, best);
      else if (screen === SCREEN_ESCAPED) drawEscaped(state, best);
    },
  };
}
