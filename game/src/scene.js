// scene.js — the lake itself: sky, far shore, water, dock and angler.
// Everything is drawn each frame from state; the mood follows the clock.

import { TIMES, byId } from './species.js';
import { drawFish } from './fish-art.js';

export const W = 1280, H = 720;
export const PANEL_X = 884;
export const WATER_Y = 452;
export const ANGLER = { x: 176, y: WATER_Y - 6 };

function seeded(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

export function rodTip(state) {
  const bend = state.phase === 'reeling' ? state.tension * 46
    : state.phase === 'charging' ? state.power * 30 : 8;
  const lift = state.phase === 'charging' ? -state.power * 26
    : state.phase === 'casting' ? -34 : 0;
  return { x: ANGLER.x + 168 - bend * 0.55, y: ANGLER.y - 196 + bend + lift };
}

export function drawScene(ctx, state, t) {
  const time = TIMES[state.timeIndex];
  drawSky(ctx, time, t);
  drawFarShore(ctx, time);
  drawWater(ctx, state, time, t);
  drawSpotDressing(ctx, state, t);
  drawShadows(ctx, state, t);
  drawDock(ctx, t);
  drawLineAndBobber(ctx, state, t);
  drawAngler(ctx, state, t);
  if (state.phase === 'reeling' && state.hooked) drawLeapingFish(ctx, state, t);
  drawFireflies(ctx, time, t);
}

function drawSky(ctx, time, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, time.sky[2]); g.addColorStop(0.55, time.sky[1]); g.addColorStop(1, time.sky[0]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_X, WATER_Y);
  const sunX = 640, sunY = 90 + time.sun * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
  glow.addColorStop(0, time.id === 'night' ? 'rgba(230,240,255,0.85)' : 'rgba(255,214,140,0.95)');
  glow.addColorStop(0.18, time.id === 'night' ? 'rgba(180,205,240,0.35)' : 'rgba(255,170,90,0.5)');
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, PANEL_X, WATER_Y);
  ctx.fillStyle = time.id === 'night' ? '#eef3ff' : '#ffe9b0';
  ctx.beginPath(); ctx.arc(sunX, sunY, time.id === 'night' ? 26 : 38, 0, Math.PI * 2); ctx.fill();
  if (time.id === 'night') {
    ctx.fillStyle = time.sky[2];
    ctx.beginPath(); ctx.arc(sunX + 14, sunY - 8, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const sx = seeded(i) * PANEL_X, sy = seeded(i + 90) * 260;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Slow clouds catching the light.
  ctx.fillStyle = time.id === 'night' ? 'rgba(40,70,100,0.55)' : 'rgba(255,225,190,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((seeded(i + 7) * 1100 + t * (4 + i * 2)) % 1150) - 120;
    const cy = 56 + seeded(i + 20) * 130;
    for (const [dx, dy, r] of [[0, 0, 46], [42, 8, 34], [-44, 10, 30], [8, -14, 30]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Birds heading home at dusk and dawn.
  if (time.id === 'dusk' || time.id === 'dawn') {
    ctx.strokeStyle = 'rgba(20,44,58,0.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const bx = ((t * 26 + i * 130) % 1050) - 60;
      const by = 92 + i * 17 + Math.sin(t * 2 + i) * 5;
      const flap = Math.sin(t * 9 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function pine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - h * 0.16, 4, h * 0.16);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1), y = baseY - h * (0.14 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h * 0.42); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
}

function drawFarShore(ctx, time) {
  // Two ridge lines, then the pine shore.
  for (const [base, amp, color] of [[WATER_Y - 118, 92, 'rgba(38,84,104,0.75)'], [WATER_Y - 66, 62, 'rgba(22,62,78,0.9)']]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= PANEL_X; x += 44) {
      ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.008 + base)) * amp - seeded(x + base) * 22);
    }
    ctx.lineTo(PANEL_X, WATER_Y); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#0d3342'; ctx.fillRect(0, WATER_Y - 26, PANEL_X, 28);
  for (let i = 0; i < 46; i++) {
    const x = seeded(i + 300) * PANEL_X;
    pine(ctx, x, WATER_Y - 18, 44 + seeded(i + 400) * 66, i % 3 ? '#0d3342' : '#11404f');
  }
  if (time.id === 'night' || time.id === 'dusk') {
    // A far cabin window, lit.
    ctx.fillStyle = '#0a2a38'; ctx.fillRect(742, WATER_Y - 58, 52, 34);
    ctx.beginPath(); ctx.moveTo(736, WATER_Y - 58); ctx.lineTo(768, WATER_Y - 80); ctx.lineTo(800, WATER_Y - 58); ctx.fill();
    ctx.fillStyle = '#ffca7a'; ctx.fillRect(758, WATER_Y - 48, 13, 15);
  }
}

function drawWater(ctx, state, time, t) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, time.id === 'night' ? '#11455c' : '#2b7d8c');
  g.addColorStop(0.35, '#14586e'); g.addColorStop(1, '#072c3d');
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  // Sun glitter path.
  const sunX = 640;
  for (let i = 0; i < 90; i++) {
    const y = WATER_Y + 8 + seeded(i + 500) * (H - WATER_Y - 24);
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sunX + (seeded(i + 600) - 0.5) * 2 * spread + Math.sin(t * 2 + i) * 7;
    ctx.fillStyle = time.id === 'night' ? 'rgba(210,230,255,0.5)' : 'rgba(255,196,110,0.55)';
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.6 + i * 1.3));
    ctx.fillRect(x, y, 12 + seeded(i) * 26, 2.4);
  }
  ctx.globalAlpha = 1;
  // Gentle wave lines.
  ctx.strokeStyle = 'rgba(190,235,230,0.20)'; ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 26 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= PANEL_X; x += 26) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Depth shading toward the channel.
  const deep = ctx.createLinearGradient(480, 0, PANEL_X, 0);
  deep.addColorStop(0, 'rgba(3,24,36,0)'); deep.addColorStop(1, 'rgba(3,24,36,0.42)');
  ctx.fillStyle = deep; ctx.fillRect(480, WATER_Y, PANEL_X - 480, H - WATER_Y);
}

function drawSpotDressing(ctx, state, t) {
  const spot = state.spot;
  if (spot.id === 'reeds') {
    ctx.strokeStyle = '#2e6b4f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = 356 + seeded(i + 700) * 210;
      const sway = Math.sin(t * 1.8 + i) * 6;
      ctx.beginPath(); ctx.moveTo(x, WATER_Y + 44);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - 26, x + sway, WATER_Y - 58 - seeded(i) * 40);
      ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = '#7a4a2b'; ctx.fillRect(x + sway - 3, WATER_Y - 92 - seeded(i) * 30, 6, 26); }
    }
    for (let i = 0; i < 6; i++) { // lily pads
      const x = 380 + seeded(i + 800) * 190, y = WATER_Y + 34 + seeded(i + 810) * 70;
      ctx.fillStyle = '#2f7d5c';
      ctx.beginPath(); ctx.ellipse(x, y, 26, 9, 0, 0.3, Math.PI * 2 - 0.3); ctx.fill();
      if (i === 2) { ctx.fillStyle = '#f6b8c8'; ctx.beginPath(); ctx.arc(x, y - 6, 7, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (spot.id === 'log') {
    ctx.save(); ctx.translate(560, WATER_Y + 26); ctx.rotate(-0.05);
    ctx.fillStyle = '#5a4030'; ctx.fillRect(-170, -14, 340, 30);
    ctx.fillStyle = '#6e5138'; ctx.fillRect(-170, -14, 340, 9);
    ctx.fillStyle = '#8a6a48';
    ctx.beginPath(); ctx.ellipse(170, 1, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(170, 1, 8, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#4a3426'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-60, -12); ctx.lineTo(-96, -52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(70, -12); ctx.lineTo(112, -44); ctx.stroke();
    ctx.restore();
  } else {
    // Channel buoy + mooring posts marking the deep water.
    const bob = Math.sin(t * 2.1) * 4;
    ctx.fillStyle = '#c9503c';
    ctx.beginPath(); ctx.moveTo(668, WATER_Y + 22 + bob); ctx.lineTo(692, WATER_Y + 22 + bob);
    ctx.lineTo(686, WATER_Y + 52 + bob); ctx.lineTo(674, WATER_Y + 52 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6e7c8'; ctx.fillRect(672, WATER_Y + 30 + bob, 16, 7);
    ctx.fillStyle = '#ffca7a'; ctx.beginPath(); ctx.arc(680, WATER_Y + 14 + bob, 6, 0, Math.PI * 2); ctx.fill();
    ripple(ctx, 680, WATER_Y + 54 + bob, 34 + Math.sin(t * 2) * 6, 0.4);
  }
}

export function ripple(ctx, x, y, r, alpha = 0.55) {
  ctx.strokeStyle = `rgba(210,240,235,${alpha})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(210,240,235,${alpha * 0.55})`;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.62, r * 0.19, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawShadows(ctx, state, t) {
  // Fish shadows cruising under the surface — the lake is alive.
  for (const shadow of state.shadows) {
    const sp = byId(shadow.species);
    drawFish(ctx, sp, shadow.x, shadow.y, shadow.size, shadow.dir, t * 5 + shadow.phase, true);
  }
  if (state.phase === 'waiting' || state.phase === 'bite') {
    const approaching = state.phase === 'bite' || state.biteIn < 1.4;
    if (approaching && state.pendingFish) {
      const bx = state.bobber.x, by = WATER_Y + 58;
      const k = state.phase === 'bite' ? 1 : 1 - state.biteIn / 1.4;
      drawFish(ctx, state.pendingFish, bx - 90 + k * 78, by, 44, 1, t * 7, true);
    }
  }
}

function drawDock(ctx, t) {
  ctx.fillStyle = '#4c3626';
  for (const px of [36, 128, 224]) ctx.fillRect(px, WATER_Y - 2, 16, 120);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#6b4c33' : '#75553a';
    ctx.fillRect(8 + i * 40, WATER_Y - 16, 38, 15);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(8, WATER_Y - 3, 280, 4);
  // Tackle box + bucket with the day's catch peeking out.
  ctx.fillStyle = '#a63d2e'; ctx.fillRect(52, WATER_Y - 46, 58, 30);
  ctx.fillStyle = '#c9503c'; ctx.fillRect(52, WATER_Y - 52, 58, 9);
  ctx.fillStyle = '#f6e7c8'; ctx.fillRect(76, WATER_Y - 40, 10, 8);
  ctx.fillStyle = '#33566b';
  ctx.beginPath(); ctx.moveTo(238, WATER_Y - 52); ctx.lineTo(282, WATER_Y - 52);
  ctx.lineTo(276, WATER_Y - 14); ctx.lineTo(244, WATER_Y - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fb8c9'; ctx.beginPath(); ctx.ellipse(260, WATER_Y - 52, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Lantern on a post: the amber heart of the palette.
  const flicker = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 5.3);
  const glow = ctx.createRadialGradient(306, WATER_Y - 118, 4, 306, WATER_Y - 118, 130);
  glow.addColorStop(0, `rgba(255,196,110,${0.75 * flicker})`); glow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = glow; ctx.fillRect(170, WATER_Y - 260, 280, 280);
  ctx.fillStyle = '#3a2a1e'; ctx.fillRect(302, WATER_Y - 108, 7, 94);
  ctx.fillStyle = '#2b2018'; ctx.fillRect(292, WATER_Y - 136, 28, 34);
  ctx.fillStyle = '#ffca7a'; ctx.fillRect(297, WATER_Y - 130, 18, 22);
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(306, WATER_Y - 119, 5, 0, Math.PI * 2); ctx.fill();
}

function drawAngler(ctx, state, t) {
  const { x, y } = ANGLER;
  const lean = state.phase === 'reeling' ? -state.tension * 10
    : state.phase === 'charging' ? state.power * 7 : Math.sin(t * 1.4) * 1.6;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(4, 2, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Legs + boots.
  ctx.strokeStyle = '#22384a'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -66); ctx.lineTo(-16, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -66); ctx.lineTo(24, -8); ctx.stroke();
  ctx.fillStyle = '#2b2018';
  ctx.fillRect(-30, -12, 24, 9); ctx.fillRect(14, -14, 26, 9);
  // Coat.
  const coat = ctx.createLinearGradient(0, -150, 0, -58);
  coat.addColorStop(0, '#b5533c'); coat.addColorStop(1, '#8c3d2c');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-20 + lean, -146); ctx.quadraticCurveTo(2 + lean, -158, 22 + lean, -144);
  ctx.lineTo(28, -62); ctx.quadraticCurveTo(0, -52, -26, -62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-24, -92, 50, 7); // belt
  // Head + hat + scarf.
  ctx.fillStyle = '#e8b08a'; ctx.beginPath(); ctx.arc(4 + lean, -166, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31566b';
  ctx.beginPath(); ctx.ellipse(4 + lean, -178, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-11 + lean, -196, 30, 20);
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-11 + lean, -182, 30, 5);
  ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-8 + lean, -150); ctx.quadraticCurveTo(-30, -128 + Math.sin(t * 3) * 4, -36, -104); ctx.stroke();
  // Arms to the rod grip.
  ctx.strokeStyle = '#a34a34'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(14 + lean, -134); ctx.lineTo(52, -112); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10 + lean, -124); ctx.lineTo(38, -100); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(52, -112, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(38, -100, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Rod, bent by power or tension.
  const tip = rodTip(state);
  const grip = { x: x + 40, y: y - 104 };
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 14);
  ctx.quadraticCurveTo(grip.x + 78, grip.y - 62, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(grip.x + 30, grip.y - 34);
  ctx.quadraticCurveTo(grip.x + 96, grip.y - 78, tip.x, tip.y); ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 8, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31566b'; ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 8, 5.5, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndBobber(ctx, state, t) {
  const tip = rodTip(state);
  const phase = state.phase;
  if (phase === 'ready' || phase === 'charging' || phase === 'caught' || phase === 'summary') {
    // Line hangs from the tip, lure dangling.
    const sway = Math.sin(t * 2.2) * 9;
    ctx.strokeStyle = 'rgba(246,231,200,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 14 + sway, tip.y + 66, tip.x + 6 + sway, tip.y + 118); ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.ellipse(tip.x + 6 + sway, tip.y + 126, 5, 9, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(tip.x + 6 + sway, tip.y + 119, 3.4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const b = state.bobber;
  const dip = phase === 'bite' ? 13 + Math.sin(t * 26) * 4 : Math.sin(t * 3.1) * 2.6;
  const by = b.y + dip;
  ctx.strokeStyle = phase === 'reeling' && state.tension > 0.82
    ? 'rgba(255,120,90,0.95)' : 'rgba(246,231,200,0.85)';
  ctx.lineWidth = phase === 'reeling' ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  const sag = phase === 'reeling' ? 4 : 34;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, by) + sag, b.x, by);
  ctx.stroke();
  if (phase !== 'reeling') {
    ripple(ctx, b.x, WATER_Y + 8, 26 + Math.sin(t * 3) * 6, phase === 'bite' ? 0.9 : 0.5);
    // Bobber: red top, white belly.
    ctx.fillStyle = '#f4f1e6'; ctx.beginPath(); ctx.arc(b.x, by, 9, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d64533'; ctx.beginPath(); ctx.arc(b.x, by, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2018'; ctx.fillRect(b.x - 1.6, by - 19, 3.2, 11);
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(b.x, by - 20, 3.6, 0, Math.PI * 2); ctx.fill();
  } else {
    ripple(ctx, b.x, WATER_Y + 10, 40 + Math.sin(t * 9) * 12, 0.85);
    for (let i = 0; i < 7; i++) { // spray where the fish fights
      const a = seeded(i + Math.floor(t * 6)) * Math.PI;
      ctx.fillStyle = 'rgba(220,245,245,0.9)';
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 34, WATER_Y + 4 - Math.sin(a) * 30, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (phase === 'bite') {
    const pop = 1 + Math.sin(t * 14) * 0.12;
    ctx.save(); ctx.translate(b.x, by - 74); ctx.scale(pop, pop);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8c3d2c'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.fillStyle = '#8c3d2c'; ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.restore();
  }
}

function drawLeapingFish(ctx, state, t) {
  const b = state.bobber;
  const leap = Math.abs(Math.sin(t * 2.6));
  const fx = b.x - 6, fy = WATER_Y - 16 - leap * 92;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(-0.5 + leap * 0.9);
  ctx.translate(-fx, -fy);
  drawFish(ctx, state.hooked.species, fx, fy, 58 + state.hooked.kg * 7, -1, t * 11);
  ctx.restore();
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = 'rgba(220,245,245,0.9)';
    ctx.beginPath();
    ctx.arc(fx + (seeded(i + Math.floor(t * 8)) - 0.5) * 90, fy + 26 + seeded(i + 9) * 44, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFireflies(ctx, time, t) {
  if (time.id !== 'night' && time.id !== 'dusk') return;
  for (let i = 0; i < 22; i++) {
    const x = 60 + seeded(i + 900) * 780 + Math.sin(t * 0.9 + i * 2) * 26;
    const y = WATER_Y - 40 - seeded(i + 950) * 190 + Math.cos(t * 1.3 + i) * 16;
    ctx.fillStyle = `rgba(255,220,130,${0.35 + 0.6 * Math.abs(Math.sin(t * 2.4 + i * 1.9))})`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}
