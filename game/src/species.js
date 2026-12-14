// species.js — the lake's fish, spots, gear and times of day.
// Every species has its own silhouette, palette, fight and price, so a
// catch reads as that fish and the log fills with recognisable shapes.

export const TIMES = [
  { id: 'dawn',  label: 'Dawn',  sky: ['#f7c873', '#e8836b', '#27566b'], sun: 0.72, light: 0.9 },
  { id: 'day',   label: 'Day',   sky: ['#bfe3e2', '#6fb3b8', '#1d5a6e'], sun: 0.30, light: 1.0 },
  { id: 'dusk',  label: 'Dusk',  sky: ['#f6a95c', '#c95d63', '#173f57'], sun: 0.80, light: 0.82 },
  { id: 'night', label: 'Night', sky: ['#274b6d', '#173a56', '#0a2a3d'], sun: 0.22, light: 0.55 },
];

export const SPOTS = [
  { id: 'reeds',   name: 'Reed Shallows', key: '1', depth: 'shallow', note: 'Small fish, fast bites',
    pool: ['perch', 'sunfish', 'minnow', 'pike'] },
  { id: 'log',     name: 'Sunken Log',    key: '2', depth: 'mid',     note: 'Trout hide in the timber',
    pool: ['trout', 'perch', 'catfish', 'bass'] },
  { id: 'channel', name: 'Deep Channel',  key: '3', depth: 'deep',    note: 'Slow, heavy, valuable',
    pool: ['bass', 'catfish', 'sturgeon', 'koi'] },
];

// fight: how hard it runs. run: surge rhythm. value: coins per kilo.
export const SPECIES = [
  { id: 'minnow',   name: 'Glass Minnow',   rarity: 'Common',    kg: [0.05, 0.3],  value: 18,  fight: 0.25, body: '#bfe0d8', belly: '#eef7ee', fin: '#7fb8ad', pattern: 'stripe',  times: ['dawn', 'day'] },
  { id: 'sunfish',  name: 'Amber Sunfish',  rarity: 'Common',    kg: [0.2, 0.8],   value: 26,  fight: 0.35, body: '#f2a541', belly: '#ffe3a3', fin: '#c95d63', pattern: 'disc',    times: ['day', 'dusk'] },
  { id: 'perch',    name: 'Barred Perch',   rarity: 'Common',    kg: [0.3, 1.4],   value: 30,  fight: 0.45, body: '#7fa653', belly: '#e8e3b8', fin: '#e07b39', pattern: 'bars',    times: ['dawn', 'day', 'dusk'] },
  { id: 'trout',    name: 'Ember Trout',    rarity: 'Uncommon',  kg: [0.6, 2.6],   value: 48,  fight: 0.65, body: '#5d8a8a', belly: '#f4d8b8', fin: '#d96f4e', pattern: 'spots',   times: ['dawn', 'dusk'] },
  { id: 'bass',     name: 'Lantern Bass',   rarity: 'Uncommon',  kg: [0.8, 3.8],   value: 55,  fight: 0.75, body: '#4e7d5a', belly: '#dfe6bd', fin: '#33523d', pattern: 'stripe',  times: ['day', 'dusk', 'night'] },
  { id: 'pike',     name: 'Reed Pike',      rarity: 'Rare',      kg: [1.2, 5.5],   value: 72,  fight: 0.9,  body: '#6d8f4e', belly: '#e6e8c4', fin: '#a84e32', pattern: 'long',    times: ['dawn', 'day'] },
  { id: 'catfish',  name: 'Whisker Catfish',rarity: 'Rare',      kg: [1.5, 7.0],   value: 80,  fight: 0.95, body: '#5b6b8c', belly: '#c9cfdd', fin: '#39445e', pattern: 'whiskers',times: ['dusk', 'night'] },
  { id: 'koi',      name: 'Moon Koi',       rarity: 'Legendary', kg: [1.0, 4.0],   value: 160, fight: 0.8,  body: '#f3ead8', belly: '#ffffff', fin: '#e4572e', pattern: 'patches', times: ['night', 'dawn'] },
  { id: 'sturgeon', name: 'Old Sturgeon',   rarity: 'Legendary', kg: [4.0, 14.0],  value: 120, fight: 1.25, body: '#7c8794', belly: '#d8dde2', fin: '#4c565f', pattern: 'plates',  times: ['night', 'dusk'] },
];

export const byId = (id) => SPECIES.find((s) => s.id === id);

export const GEAR = [
  { id: 'rod',  name: 'Willow Rod',   levels: ['Bamboo', 'Willow', 'Carbon', 'Master'],    cost: [0, 60, 140, 300], blurb: 'Wider green tension zone' },
  { id: 'lure', name: 'Ember Lure',   levels: ['Worm', 'Spinner', 'Ember', 'Moonmoth'],   cost: [0, 50, 120, 260], blurb: 'Faster, rarer bites' },
  { id: 'line', name: 'Braided Line', levels: ['Twine', 'Nylon', 'Braid', 'Silksteel'],   cost: [0, 45, 110, 240], blurb: 'Line survives the red longer' },
];

// Pick a fish for a spot at a time of day; lure level bends the odds rare.
export function pickFish(spot, timeId, lureLevel, rand) {
  const pool = spot.pool.map(byId).filter(Boolean);
  const weighted = pool.map((s) => {
    let w = s.rarity === 'Common' ? 5 : s.rarity === 'Uncommon' ? 3 : s.rarity === 'Rare' ? 1.6 : 0.55;
    if (s.times.includes(timeId)) w *= 2.1; else w *= 0.35;
    if (s.rarity === 'Rare' || s.rarity === 'Legendary') w *= 1 + lureLevel * 0.45;
    return { s, w };
  });
  let total = weighted.reduce((a, b) => a + b.w, 0);
  let roll = rand() * total;
  for (const { s, w } of weighted) { roll -= w; if (roll <= 0) return s; }
  return weighted[weighted.length - 1].s;
}

export function rollWeight(species, rand) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rand(), 1.6); // most fish modest, a few are trophies
  return Math.round((lo + (hi - lo) * t) * 100) / 100;
}

export function fishValue(species, kg) {
  const rarityBonus = { Common: 0, Uncommon: 4, Rare: 12, Legendary: 40 }[species.rarity] || 0;
  return Math.max(2, Math.round(species.value * kg) + rarityBonus);
}
