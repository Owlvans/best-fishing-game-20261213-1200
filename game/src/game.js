// game.js — the state machine: cast, wait, strike, reel, land, sell.
// Reading the fish (its runs, the bobber, the clock) beats mashing.

import { SPOTS, SPECIES, GEAR, pickFish, rollWeight, fishValue, byId } from './species.js';
import { WATER_Y } from './scene.js';
import { sfx } from './audio.js';

export function newGame(rand = Math.random) {
  return {
    rand,
    phase: 'ready', phaseT: 0,
    day: 1, castsLeft: 12, timeIndex: 2, // start at dusk: the pretty hour
    spot: SPOTS[1],
    power: 0, powerDir: 1,
    bobber: { x: 620, y: WATER_Y + 6 },
    castFrom: { x: 0, y: 0 }, castTo: { x: 0, y: 0 },
    biteIn: 0, nibbleT: 0, pendingFish: null, biteWindow: 0,
    hooked: null, tension: 0, distance: 1, surge: 0, surgeIn: 2,
    redT: 0, slackT: 0, reelClickT: 0,
    coins: 40, bucket: [], bucketValue: 0, soldToday: 0, dayEarned: 0,
    caughtToday: 0, totalCatches: 0, bestToday: null, lastCatch: null,
    log: {}, speciesCaught: 0,
    gear: { rod: 0, lure: 0, line: 0 },
    greenZone: [0.42, 0.74],
    shadows: makeShadows(rand),
    toast: '', toastT: 0, help: false, paused: false, muted: false,
    holding: false,
  };
}

function makeShadows(rand) {
  return Array.from({ length: 6 }, (_, i) => ({
    species: SPECIES[Math.floor(rand() * SPECIES.length)].id,
    x: 360 + rand() * 460, y: WATER_Y + 66 + rand() * 150,
    size: 30 + rand() * 34, dir: rand() > 0.5 ? 1 : -1,
    speed: 14 + rand() * 26, phase: i * 1.7,
  }));
}

function setPhase(state, phase) { state.phase = phase; state.phaseT = 0; }
function toast(state, msg) { state.toast = msg; state.toastT = 2.6; }

export function greenZoneFor(state) {
  const widen = state.gear.rod * 0.035;
  return [0.42 - widen, 0.74 + widen];
}

// --- player verbs -----------------------------------------------------------

export function pressDown(state) {
  state.holding = true;
  if (state.help) { state.help = false; return; }
  if (state.phase === 'ready') {
    if (state.castsLeft <= 0) { endDay(state); return; }
    state.power = 0; state.powerDir = 1;
    setPhase(state, 'charging');
  } else if (state.phase === 'bite') {
    hookFish(state);
  } else if (state.phase === 'waiting') {
    scareFish(state, 'Too soon — you scared it off!');
  } else if (state.phase === 'caught') {
    nextCast(state);
  } else if (state.phase === 'summary') {
    startNextDay(state);
  }
}

export function pressUp(state) {
  state.holding = false;
  if (state.phase === 'charging') releaseCast(state);
}

export function chooseSpot(state, spotId) {
  if (state.phase !== 'ready' && state.phase !== 'caught') return;
  const spot = SPOTS.find((s) => s.id === spotId);
  if (spot) { state.spot = spot; toast(state, `${spot.name} — ${spot.note}`); }
}

export function sellBucket(state) {
  if (!state.bucket.length) { sfx.deny(); toast(state, 'The bucket is empty.'); return; }
  state.coins += state.bucketValue;
  state.soldToday += state.bucketValue;
  state.dayEarned += state.bucketValue;
  toast(state, `Sold for ${state.bucketValue} coins.`);
  sfx.coin();
  state.bucket = []; state.bucketValue = 0;
}

export function buyGear(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  if (level >= gear.levels.length - 1) { sfx.deny(); toast(state, `${gear.name} is already masterwork.`); return; }
  const cost = gear.cost[level + 1];
  if (state.coins < cost) { sfx.deny(); toast(state, `Need ${cost} coins for ${gear.levels[level + 1]}.`); return; }
  state.coins -= cost;
  state.gear[gearId] = level + 1;
  state.greenZone = greenZoneFor(state);
  sfx.coin();
  toast(state, `${gear.name} upgraded: ${gear.levels[level + 1]}!`);
}

// --- the cast cycle ---------------------------------------------------------

function releaseCast(state) {
  state.castsLeft -= 1;
  const sweet = state.power >= 0.58 && state.power <= 0.85;
  const overshot = state.power > 0.93;
  const reach = 360 + state.power * 460 + state.gear.rod * 14;
  state.castFrom = { x: 344, y: WATER_Y - 202 };
  state.castTo = { x: Math.min(848, reach), y: WATER_Y + 6 };
  state.castSweet = sweet; state.castOvershot = overshot;
  setPhase(state, 'casting');
  sfx.cast();
}

function landCast(state) {
  state.bobber = { ...state.castTo };
  const timeId = ['dawn', 'day', 'dusk', 'night'][state.timeIndex];
  state.pendingFish = pickFish(state.spot, timeId, state.gear.lure, state.rand);
  const lureSpeed = 1 - state.gear.lure * 0.14;
  const spotSpeed = state.spot.id === 'reeds' ? 0.65 : state.spot.id === 'channel' ? 1.5 : 1;
  state.biteIn = (2.2 + state.rand() * 3.6) * lureSpeed * spotSpeed * (state.castSweet ? 0.7 : 1);
  state.nibbleT = 0.8 + state.rand();
  setPhase(state, 'waiting');
  sfx.plip();
  if (state.castOvershot) toast(state, 'Overshot into the snags — bites come slow.');
  else if (state.castSweet) toast(state, 'Perfect cast, right in the lie.');
}

function scareFish(state, msg) {
  toast(state, msg);
  sfx.splash();
  advanceClock(state);
  setPhase(state, 'ready');
}

function hookFish(state) {
  const species = state.pendingFish;
  const kg = rollWeight(species, state.rand);
  state.hooked = { species, kg, value: fishValue(species, kg) };
  state.tension = 0.52;
  state.distance = 0.38 + (state.bobber.x - 360) / 1100;
  state.surge = 0; state.surgeIn = 1.2 + state.rand() * 1.6;
  state.redT = 0; state.slackT = 0;
  state.greenZone = greenZoneFor(state);
  setPhase(state, 'reeling');
  sfx.hook();
}

function landFish(state) {
  const { species, kg, value } = state.hooked;
  const record = state.log[species.id];
  const isNew = !record;
  if (isNew) {
    state.log[species.id] = { count: 1, best: kg };
    state.speciesCaught += 1;
  } else {
    record.count += 1;
    record.best = Math.max(record.best, kg);
  }
  state.lastCatch = { species, kg, value, isNew };
  state.bucket.push(state.lastCatch);
  state.bucketValue += value;
  state.totalCatches += 1;
  state.caughtToday += 1;
  if (!state.bestToday || value > state.bestToday.value) state.bestToday = state.lastCatch;
  state.hooked = null;
  setPhase(state, 'caught');
  sfx.caught(); sfx.splash();
}

function loseFish(state, msg) {
  toast(state, msg);
  state.hooked = null;
  advanceClock(state);
  setPhase(state, 'ready');
}

function advanceClock(state) {
  state.timeIndex = (state.timeIndex + 1) % 4;
}

function nextCast(state) {
  advanceClock(state);
  if (state.castsLeft <= 0) { endDay(state); return; }
  setPhase(state, 'ready');
}

function endDay(state) {
  if (state.bucket.length) sellBucket(state);
  setPhase(state, 'summary');
}

function startNextDay(state) {
  state.day += 1;
  state.castsLeft = 12;
  state.timeIndex = 0; // dawn
  state.soldToday = 0; state.dayEarned = 0; state.caughtToday = 0; state.bestToday = null;
  setPhase(state, 'ready');
  toast(state, `Day ${state.day} — dawn on Ambermere.`);
}

// --- per-frame update -------------------------------------------------------

export function update(state, dt) {
  if (state.paused || state.help) return;
  state.phaseT += dt;
  if (state.toastT > 0) state.toastT -= dt;
  for (const shadow of state.shadows) {
    shadow.x += shadow.dir * shadow.speed * dt;
    if (shadow.x > 862) { shadow.dir = -1; }
    if (shadow.x < 330) { shadow.dir = 1; }
    shadow.y += Math.sin(state.phaseT + shadow.phase) * 4 * dt;
  }

  switch (state.phase) {
    case 'charging': {
      state.power += state.powerDir * dt * 1.15;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'casting': {
      const k = Math.min(1, state.phaseT / 0.62);
      const arc = Math.sin(k * Math.PI) * 150;
      state.bobber.x = state.castFrom.x + (state.castTo.x - state.castFrom.x) * k;
      state.bobber.y = state.castFrom.y + (state.castTo.y - state.castFrom.y) * k - arc;
      if (k >= 1) landCast(state);
      break;
    }
    case 'waiting': {
      state.biteIn -= dt;
      state.nibbleT -= dt;
      if (state.nibbleT <= 0 && state.biteIn > 0.7) {
        state.nibbleT = 0.7 + state.rand() * 1.1;
        sfx.nibble(); // a nibble is not the bite — wait for the plunge
      }
      if (state.biteIn <= 0) {
        state.biteWindow = 0.85 - Math.min(0.3, state.pendingFish.fight * 0.22);
        setPhase(state, 'bite');
        sfx.bite();
      }
      break;
    }
    case 'bite': {
      state.biteWindow -= dt;
      if (state.biteWindow <= 0) scareFish(state, 'It spat the hook — strike faster!');
      break;
    }
    case 'reeling': updateReel(state, dt); break;
    default: break;
  }
}

function updateReel(state, dt) {
  const fish = state.hooked;
  if (!fish) return;
  // The fish runs in surges you must read: tension spikes, give line.
  state.surgeIn -= dt;
  if (state.surge <= 0 && state.surgeIn <= 0) {
    state.surge = 0.55 + state.rand() * 0.7;
    state.surgeIn = 1.6 + state.rand() * 2.2 - fish.species.fight * 0.5;
    sfx.splash();
  }
  if (state.surge > 0) state.surge -= dt;

  const fight = fish.species.fight * (0.75 + fish.kg / 9);
  if (state.holding) {
    state.tension += dt * (0.62 + fight * 0.34 + (state.surge > 0 ? 0.55 : 0));
    state.reelClickT -= dt;
    if (state.reelClickT <= 0) { state.reelClickT = 0.09; sfx.click(); }
  } else {
    state.tension -= dt * (state.surge > 0 ? 0.34 : 0.72);
  }
  if (state.surge > 0 && !state.holding) state.distance += dt * 0.03 * fight;
  state.tension = Math.max(0, Math.min(1.05, state.tension));

  const [g0, g1] = state.greenZone;
  if (state.tension >= g0 && state.tension <= g1 && state.holding) {
    state.distance -= dt * Math.max(0.12, 0.34 - fight * 0.07);
  } else if (state.tension > g1 && state.holding) {
    state.distance -= dt * 0.12; // muscling it in, at a price
  }
  state.bobber.x = 330 + state.distance * 520;
  state.bobber.y = WATER_Y + 6;

  const lineGrace = 0.55 + state.gear.line * 0.45;
  if (state.tension > 0.93) {
    state.redT += dt;
    if (state.redT > lineGrace) { sfx.snap(); loseFish(state, 'SNAP! The line gave — ease off in the red.'); return; }
  } else state.redT = Math.max(0, state.redT - dt * 2);

  if (state.tension < 0.14) {
    state.slackT += dt;
    if (state.slackT > 1.5) { loseFish(state, 'Too much slack — it shook the hook free.'); return; }
  } else state.slackT = Math.max(0, state.slackT - dt * 2);

  if (state.distance <= 0.02) landFish(state);
}

// Deterministic states for screenshots: real game state, posed mid-action.
export function poseForShot(state, shot) {
  const seedLog = [
    ['perch', 2, 1.12], ['sunfish', 3, 0.64], ['trout', 1, 1.86],
    ['bass', 2, 2.74], ['minnow', 4, 0.21], ['catfish', 1, 3.9],
  ];
  for (const [id, count, best] of seedLog) state.log[id] = { count, best };
  state.speciesCaught = seedLog.length;
  state.coins = 186; state.totalCatches = 13; state.caughtToday = 5;
  state.castsLeft = 7; state.dayEarned = 214; state.soldToday = 128;
  const trout = byId('trout');
  state.lastCatch = { species: trout, kg: 1.86, value: 93, isNew: false };
  state.bestToday = state.lastCatch;
  state.bucket = [state.lastCatch, { species: byId('bass'), kg: 2.74, value: 155, isNew: false }];
  state.bucketValue = 248;
  state.gear = { rod: 1, lure: 1, line: 1 };
  state.greenZone = greenZoneFor(state);

  if (shot === 'cover') {
    state.timeIndex = 2; state.spot = SPOTS[2];
    const sturgeon = byId('sturgeon');
    state.hooked = { species: sturgeon, kg: 8.42, value: 1050 };
    state.tension = 0.63; state.distance = 0.42; state.surge = 0.4;
    state.bobber = { x: 330 + 0.42 * 520, y: WATER_Y + 6 };
    setPhase(state, 'reeling');
  } else if (shot === 'bite') {
    state.timeIndex = 0; state.spot = SPOTS[0];
    state.pendingFish = byId('pike');
    state.bobber = { x: 612, y: WATER_Y + 6 };
    state.biteWindow = 0.8;
    setPhase(state, 'bite');
  } else if (shot === 'caught') {
    state.timeIndex = 3; state.spot = SPOTS[2];
    const koi = byId('koi');
    state.lastCatch = { species: koi, kg: 2.87, value: 499, isNew: true };
    state.log.koi = { count: 1, best: 2.87 }; state.speciesCaught += 1;
    state.totalCatches = 14;
    setPhase(state, 'caught'); state.phaseT = 0.6;
  } else if (shot === 'cast') {
    state.timeIndex = 1; state.spot = SPOTS[1];
    state.power = 0.71;
    setPhase(state, 'charging');
  }
  return state;
}
