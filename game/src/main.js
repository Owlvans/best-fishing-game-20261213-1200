// main.js — boot, the frame loop, and keyboard + mouse input.
// Hold to charge / reel, release to cast / give line; 1-3 spots,
// H help, M mute, P pause. ?shot=cover|bite|caught|cast poses a state.

import { newGame, update, pressDown, pressUp, chooseSpot, sellBucket, buyGear, poseForShot } from './game.js';
import { drawScene, W, H } from './scene.js';
import { drawHud, layoutButtons } from './hud.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const state = newGame(shot ? mulberry(20261214) : Math.random);
if (shot) poseForShot(state, shot);
window.__ambermere = state; // play-test hook: lets a driver read the phase

function mulberry(seed) {
  return function next() {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(state, dt);
  else state.phaseT += dt; // posed shots still breathe: ripples, wiggle
  const t = now / 1000;
  ctx.clearRect(0, 0, W, H);
  drawScene(ctx, state, t);
  drawHud(ctx, state, t);
  if (state.paused) {
    ctx.fillStyle = 'rgba(4,22,30,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f6e7c8'; ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — P to resume', W / 2, H / 2);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

function hitButton(point) {
  return layoutButtons(state).find((b) =>
    point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
}

canvas.addEventListener('pointerdown', (event) => {
  const button = hitButton(canvasPoint(event));
  if (button) { activate(button.id); return; }
  pressDown(state);
});
window.addEventListener('pointerup', () => pressUp(state));

function activate(id) {
  if (id.startsWith('spot:')) chooseSpot(state, id.slice(5));
  else if (id === 'sell') sellBucket(state);
  else if (id.startsWith('gear:')) buyGear(state, id.slice(5));
  else if (id === 'help') state.help = !state.help;
  else if (id === 'mute') { state.muted = !state.muted; setMuted(state.muted); }
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); pressDown(state); }
  else if (key === '1') chooseSpot(state, 'reeds');
  else if (key === '2') chooseSpot(state, 'log');
  else if (key === '3') chooseSpot(state, 'channel');
  else if (key === 'h' || key === '?') state.help = !state.help;
  else if (key === 'm') activate('mute');
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 's') sellBucket(state);
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') pressUp(state);
});
