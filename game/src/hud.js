// hud.js — everything readable at a glance: title bar, spot buttons,
// power and tension meters, the catch card, and the log + shop panel.
// The panel always answers "what was today worth?".

import { SPOTS, SPECIES, GEAR, TIMES } from './species.js';
import { drawFish, drawSparkles } from './fish-art.js';
import { W, H, PANEL_X } from './scene.js';

const INK = '#f6e7c8';
const DIM = '#b9d2c6';
const AMBER = '#f2b75c';
const PANEL = 'rgba(7,38,50,0.92)';

export function layoutButtons(state) {
  const buttons = [];
  SPOTS.forEach((spot, i) => {
    buttons.push({ id: 'spot:' + spot.id, x: 24 + i * 196, y: H - 62, w: 184, h: 46 });
  });
  buttons.push({ id: 'sell', x: PANEL_X + 22, y: 512, w: 352, h: 40 });
  GEAR.forEach((gear, i) => {
    buttons.push({ id: 'gear:' + gear.id, x: PANEL_X + 22, y: 566 + i * 48, w: 352, h: 42 });
  });
  buttons.push({ id: 'help', x: PANEL_X - 58, y: 12, w: 42, h: 40 });
  buttons.push({ id: 'mute', x: PANEL_X - 108, y: 12, w: 42, h: 40 });
  return buttons;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelBox(ctx, x, y, w, h, fill = PANEL) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(242,183,92,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, state, t) {
  drawTopBar(ctx, state);
  drawSpotButtons(ctx, state);
  drawPrompt(ctx, state, t);
  if (state.phase === 'charging') drawPowerMeter(ctx, state);
  if (state.phase === 'reeling') drawTensionMeter(ctx, state, t);
  if (state.lastCatch && state.phase !== 'caught') drawLastCatchCard(ctx, state, t);
  if (state.phase === 'caught' && state.lastCatch) drawCatchCard(ctx, state, t);
  drawSidePanel(ctx, state, t);
  if (state.toast && state.toastT > 0) drawToast(ctx, state);
  if (state.help) drawHelp(ctx);
  if (state.phase === 'summary') drawSummary(ctx, state);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(5,30,42,0.78)'; ctx.fillRect(0, 0, PANEL_X, 64);
  ctx.fillStyle = AMBER; ctx.fillRect(0, 64, PANEL_X, 2);
  text(ctx, 'AMBERMERE', 24, 27, 30, INK, 'left', true);
  text(ctx, 'one evening at the lake', 26, 50, 15, DIM);
  const time = TIMES[state.timeIndex];
  const stats = [
    [`Day ${state.day}`, time.label],
    [`Casts ${state.castsLeft}`, 'left today'],
    [`${state.coins} coins`, 'in pocket'],
    [`${state.totalCatches}`, 'fish caught'],
  ];
  stats.forEach(([big, small], i) => {
    const x = 330 + i * 118;
    text(ctx, big, x, 25, 21, i === 2 ? AMBER : INK, 'center', true);
    text(ctx, small, x, 49, 13, DIM, 'center');
  });
  for (const [x, glyph] of [[PANEL_X - 108, state.muted ? '✕' : '♪'], [PANEL_X - 58, '?']]) {
    panelBox(ctx, x, 12, 42, 40, 'rgba(10,52,66,0.9)');
    text(ctx, glyph, x + 21, 33, 21, INK, 'center', true);
  }
}

function drawSpotButtons(ctx, state) {
  SPOTS.forEach((spot, i) => {
    const x = 24 + i * 196, y = H - 62;
    const active = state.spot.id === spot.id;
    panelBox(ctx, x, y, 184, 46, active ? 'rgba(140,72,40,0.94)' : 'rgba(7,38,50,0.88)');
    if (active) { ctx.strokeStyle = AMBER; ctx.lineWidth = 2.6; roundRect(ctx, x, y, 184, 46, 14); ctx.stroke(); }
    text(ctx, `${spot.key}  ${spot.name}`, x + 92, y + 17, 17, INK, 'center', true);
    text(ctx, spot.note, x + 92, y + 36, 12.5, active ? '#ffe3a3' : DIM, 'center');
  });
}

const PROMPTS = {
  ready: 'Hold SPACE or mouse to charge your cast — release in the amber',
  charging: 'Release to cast!',
  casting: '…',
  waiting: 'Watch the bobber. Strike the instant it plunges!',
  bite: 'NOW! Tap SPACE / click to set the hook!',
  reeling: 'Hold to reel, release to give line — keep tension in the GREEN',
  caught: 'Caught! Press SPACE to cast again',
  summary: 'The day is done',
};

function drawPrompt(ctx, state, t) {
  const msg = state.phase === 'bite' ? PROMPTS.bite : PROMPTS[state.phase] || '';
  if (!msg || msg === '…') return;
  const urgent = state.phase === 'bite';
  const w = Math.min(760, 34 + msg.length * 9.4);
  const x = (PANEL_X - w) / 2, y = H - 118;
  panelBox(ctx, x, y, w, 42, urgent ? 'rgba(150,52,32,0.95)' : 'rgba(7,38,50,0.85)');
  const scale = urgent ? 1 + Math.sin(t * 12) * 0.03 : 1;
  ctx.save(); ctx.translate(PANEL_X / 2, y + 21); ctx.scale(scale, scale);
  text(ctx, msg, 0, 0, urgent ? 23 : 19, urgent ? '#fff3cf' : INK, 'center', urgent);
  ctx.restore();
}

function meterFrame(ctx, x, y, w, label) {
  panelBox(ctx, x - 14, y - 34, w + 28, 86, 'rgba(7,38,50,0.9)');
  text(ctx, label, x + w / 2, y - 16, 17, INK, 'center', true);
}

function drawPowerMeter(ctx, state) {
  const x = 190, y = H - 196, w = 504;
  meterFrame(ctx, x, y, w, 'CAST POWER');
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#3f8f7a'); g.addColorStop(0.62, '#f2c14e'); g.addColorStop(0.85, '#e07b39'); g.addColorStop(1, '#c9503c');
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, x, y, w, 26, 13); ctx.fill();
  ctx.fillStyle = g; roundRect(ctx, x, y, Math.max(26, w * state.power), 26, 13); ctx.fill();
  // Sweet zone: far enough for the good water, not into the snags.
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3;
  roundRect(ctx, x + w * 0.58, y - 4, w * 0.27, 34, 8); ctx.stroke();
  text(ctx, 'sweet spot', x + w * 0.715, y + 44, 14, '#ffe3a3', 'center', true);
}

function drawTensionMeter(ctx, state, t) {
  const x = 170, y = H - 208, w = 544;
  const fish = state.hooked;
  meterFrame(ctx, x, y, w, fish ? `LINE TENSION — ${fish.species.name} ${fish.kg.toFixed(2)} kg` : 'LINE TENSION');
  const [g0, g1] = state.greenZone;
  ctx.fillStyle = '#31566b'; roundRect(ctx, x, y, w, 28, 14); ctx.fill();
  ctx.fillStyle = '#7a4a2b'; roundRect(ctx, x, y, w * g0, 28, 14); ctx.fill();           // slack
  ctx.fillStyle = '#3fae6a'; ctx.fillRect(x + w * g0, y, w * (g1 - g0), 28);              // green
  ctx.fillStyle = '#e8a13c'; ctx.fillRect(x + w * g1, y, w * (0.88 - g1), 28);            // strain
  ctx.fillStyle = '#c9503c'; roundRect(ctx, x + w * 0.88, y, w * 0.12, 28, 14); ctx.fill(); // snap
  text(ctx, 'SLACK', x + w * g0 / 2, y + 14, 13, '#ffe3a3', 'center', true);
  text(ctx, 'GREEN', x + w * (g0 + g1) / 2, y + 14, 15, '#eaffea', 'center', true);
  text(ctx, 'SNAP!', x + w * 0.94, y + 14, 13, '#fff3cf', 'center', true);
  const nx = x + w * Math.min(1, state.tension);
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath(); ctx.moveTo(nx, y + 2); ctx.lineTo(nx - 8, y - 9); ctx.lineTo(nx + 8, y - 9); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y, 5, 34);
  // Distance bar: the fish coming to the dock.
  const dy = y + 40;
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, x, dy, w, 12, 6); ctx.fill();
  ctx.fillStyle = AMBER; roundRect(ctx, x, dy, Math.max(12, w * (1 - state.distance)), 12, 6); ctx.fill();
  text(ctx, state.surge > 0 ? 'IT RUNS! Give line!' : 'reeling in…', x + w / 2, dy + 24, 15,
    state.surge > 0 ? '#ffb59a' : DIM, 'center', state.surge > 0);
}

function rarityColor(rarity) {
  return { Common: '#b9d2c6', Uncommon: '#8fd0a8', Rare: '#8fc7e8', Legendary: '#ffd98a' }[rarity] || INK;
}

function drawLastCatchCard(ctx, state, t) {
  const c = state.lastCatch;
  const x = PANEL_X - 304, y = 80, w = 282, h = 132;
  panelBox(ctx, x, y, w, h, 'rgba(7,38,50,0.88)');
  text(ctx, 'LAST CATCH', x + 16, y + 20, 13, AMBER, 'left', true);
  if (c.isNew) text(ctx, 'NEW SPECIES!', x + w - 16, y + 20, 13, '#ffd98a', 'right', true);
  drawFish(ctx, c.species, x + 86, y + 74, 62, 1, t * 4);
  text(ctx, c.species.name, x + 168, y + 52, 19, INK, 'left', true);
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.value} coins`, x + 168, y + 78, 16, AMBER);
  text(ctx, c.species.rarity, x + 168, y + 102, 14, rarityColor(c.species.rarity), 'left', true);
}

function drawCatchCard(ctx, state, t) {
  const c = state.lastCatch;
  const pop = Math.min(1, state.phaseT * 3.2);
  const w = 430, h = 300, x = (PANEL_X - w) / 2, y = 118;
  ctx.save();
  ctx.translate(PANEL_X / 2, y + h / 2); ctx.scale(0.7 + pop * 0.3, 0.7 + pop * 0.3); ctx.translate(-PANEL_X / 2, -(y + h / 2));
  panelBox(ctx, x, y, w, h, 'rgba(8,44,58,0.96)');
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, c.isNew ? 'NEW SPECIES!' : 'CAUGHT!', PANEL_X / 2, y + 34, 30, '#ffd98a', 'center', true);
  drawSparkles(ctx, PANEL_X / 2, y + 128, 150, t);
  drawFish(ctx, c.species, PANEL_X / 2, y + 128, 118, 1, t * 5);
  text(ctx, c.species.name, PANEL_X / 2, y + 208, 32, INK, 'center', true);
  text(ctx, `${c.kg.toFixed(2)} kg   ·   ${c.species.rarity}   ·   ${c.value} coins`, PANEL_X / 2, y + 244, 20, AMBER, 'center', true);
  text(ctx, `Catch #${state.totalCatches} — into the bucket it goes`, PANEL_X / 2, y + 274, 16, DIM, 'center');
  ctx.restore();
}

function drawSidePanel(ctx, state, t) {
  ctx.fillStyle = PANEL; ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = AMBER; ctx.fillRect(PANEL_X, 0, 2, H);
  const px = PANEL_X + 22, pw = W - PANEL_X - 44;
  text(ctx, "THE DAY'S LOG", px, 30, 22, INK, 'left', true);
  text(ctx, `${state.speciesCaught}/${SPECIES.length} species`, px + pw, 30, 16, AMBER, 'right', true);
  // Collection grid: silhouettes until caught, then the fish itself.
  SPECIES.forEach((species, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = px + col * 122, cy = 58 + row * 104;
    const record = state.log[species.id];
    panelBox(ctx, cx, cy, 112, 96, record ? 'rgba(16,70,86,0.95)' : 'rgba(10,44,58,0.8)');
    drawFish(ctx, species, cx + 56, cy + 36, 40, 1, record ? t * 3 + i : 0, !record);
    if (record) {
      text(ctx, species.name.replace('Whisker ', '').replace('Glass ', ''), cx + 56, cy + 68, 12.5, INK, 'center', true);
      text(ctx, `×${record.count} · best ${record.best.toFixed(2)}kg`, cx + 56, cy + 84, 11.5, AMBER, 'center');
    } else {
      text(ctx, '???', cx + 56, cy + 72, 15, DIM, 'center', true);
    }
  });
  // What the day was worth.
  const worthY = 382;
  panelBox(ctx, px, worthY, pw, 112, 'rgba(16,70,86,0.95)');
  text(ctx, 'WHAT TODAY WAS WORTH', px + 16, worthY + 22, 15, AMBER, 'left', true);
  const rows = [
    ['Fish in bucket', `${state.bucket.length} fish · ${state.bucketValue} coins`],
    ['Sold so far', `${state.soldToday} coins`],
    ['Best fish', state.bestToday ? `${state.bestToday.species.name} ${state.bestToday.kg.toFixed(2)}kg` : '—'],
    ['Day goal', `${state.dayEarned} / 300 coins`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, px + 16, worthY + 46 + i * 17, 14.5, DIM);
    text(ctx, v, px + pw - 16, worthY + 46 + i * 17, 14.5, INK, 'right', true);
  });
  // Sell + shop.
  const sell = { x: px, y: 512, w: pw, h: 40 };
  panelBox(ctx, sell.x, sell.y, sell.w, sell.h, state.bucket.length ? 'rgba(140,72,40,0.95)' : 'rgba(10,44,58,0.8)');
  text(ctx, state.bucket.length ? `SELL THE BUCKET  (+${state.bucketValue} coins)` : 'BUCKET EMPTY — GO FISH',
    px + pw / 2, sell.y + 20, 17, INK, 'center', true);
  GEAR.forEach((gear, i) => {
    const y = 566 + i * 48;
    const level = state.gear[gear.id];
    const maxed = level >= gear.levels.length - 1;
    const cost = maxed ? null : gear.cost[level + 1];
    const afford = !maxed && state.coins >= cost;
    panelBox(ctx, px, y, pw, 42, 'rgba(10,44,58,0.9)');
    text(ctx, `${gear.name}: ${gear.levels[level]}`, px + 14, y + 15, 15.5, INK, 'left', true);
    text(ctx, gear.blurb, px + 14, y + 32, 12, DIM);
    text(ctx, maxed ? 'MAX' : `▲ ${cost}`, px + pw - 14, y + 21, 17, afford ? '#8fd0a8' : '#8aa39a', 'right', true);
    for (let p = 0; p < gear.levels.length; p++) {
      ctx.fillStyle = p <= level ? AMBER : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(px + pw - 86 + p * 16, y + 33, 4, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function drawToast(ctx, state) {
  const w = 420, x = (PANEL_X - w) / 2, y = 84;
  ctx.globalAlpha = Math.min(1, state.toastT);
  panelBox(ctx, x, y, w, 44, 'rgba(90,40,28,0.94)');
  text(ctx, state.toast, PANEL_X / 2, y + 22, 19, '#ffe3a3', 'center', true);
  ctx.globalAlpha = 1;
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(4,22,30,0.82)'; ctx.fillRect(0, 0, PANEL_X, H);
  const x = 150, y = 110, w = 584, h = 470;
  panelBox(ctx, x, y, w, h, 'rgba(8,44,58,0.98)');
  text(ctx, 'HOW TO FISH AMBERMERE', PANEL_X / 2, y + 42, 28, '#ffd98a', 'center', true);
  const lines = [
    ['1 · Pick a spot', 'Keys 1–3 or click. Reeds bite fast, the channel hides giants.'],
    ['2 · Cast', 'Hold SPACE / mouse: power sweeps. Release in the amber sweet spot.'],
    ['3 · Strike', 'A shadow gathers, the bobber plunges, “!” — tap at once to hook.'],
    ['4 · Reel', 'Hold to reel, release to give line. Keep tension in the GREEN.'],
    ['', 'Red too long snaps the line. Slack too long and it shakes free.'],
    ['5 · Sell & upgrade', 'Sell the bucket, buy rod, lure and line in the shop panel.'],
    ['', 'Time turns with every cast: dawn, day, dusk, night.'],
    ['', 'Species keep their hours — Moon Koi only rise at night.'],
    ['Goal', 'Earn 300 coins in a day (12 casts), then do it richer tomorrow.'],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, x + 36, y + 96 + i * 40, 18, AMBER, 'left', true);
    text(ctx, v, x + 196, y + 96 + i * 40, 16.5, INK);
  });
  text(ctx, 'H / ? closes · M mute · P pause', PANEL_X / 2, y + h - 30, 16, DIM, 'center');
}

function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(4,22,30,0.78)'; ctx.fillRect(0, 0, PANEL_X, H);
  const x = 212, y = 150, w = 460, h = 380;
  panelBox(ctx, x, y, w, h, 'rgba(8,44,58,0.98)');
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, `DAY ${state.day} DONE`, PANEL_X / 2, y + 48, 34, '#ffd98a', 'center', true);
  const goalMet = state.dayEarned >= 300;
  text(ctx, goalMet ? 'Goal met — the lake provided.' : 'Short of the goal. Tomorrow, richer.',
    PANEL_X / 2, y + 88, 18, INK, 'center');
  const rows = [
    ['Earned today', `${state.dayEarned} coins`],
    ['Fish caught', `${state.caughtToday}`],
    ['Species in log', `${state.speciesCaught} / ${SPECIES.length}`],
    ['Coins in pocket', `${state.coins}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, x + 52, y + 140 + i * 42, 19, DIM);
    text(ctx, v, x + w - 52, y + 140 + i * 42, 19, INK, 'right', true);
  });
  text(ctx, 'Press SPACE for the next dawn', PANEL_X / 2, y + h - 40, 19, AMBER, 'center', true);
}
