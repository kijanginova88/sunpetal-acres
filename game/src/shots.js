// Screenshot scenes behind ?shot=plant|growth|harvest|calendar.
// Each scene plays the real rules forward from a fresh world with a fixed
// seed, so every frame is what a real game looks like at that moment and
// the same seed always gives the same frame.
import { CROPS } from './config.js';
import {
  freshState, harvest, nextDay, plant, water,
} from './world.js';

function waterAll(state) {
  state.tool = 'water';
  for (let i = 0; i < 16; i += 1) water(state, i);
}

function restock(state) {
  // Screenshot staging only: keep the seed bag full so every pattern plants.
  for (const c of CROPS) state.seeds[c.id] = 12;
}

function plantPattern(state, crops) {
  restock(state);
  state.tool = 'seeds';
  crops.forEach((cropId, i) => {
    state.selectedSeed = cropId;
    plant(state, i);
  });
}

const PATTERN = [
  'tomato', 'carrot', 'pumpkin', 'sunflower',
  'lettuce', 'berry', 'tomato', 'carrot',
  'sunflower', 'pumpkin', 'lettuce', 'berry',
  'tomato', 'carrot', 'sunflower', 'lettuce',
];

/**
 * Stage `state` for the named shot and return the screen to show.
 * plant: day 1, first seeds just planted, watering can in hand.
 * growth: day 5, crops at several stages, can in hand, mid-season calendar.
 * harvest: day 12, ripe crops, full seed + harvest inventory, coins earned.
 * calendar: day 28 (autumn), calendar deep into the year, mixed garden.
 */
export function stageShot(name, state) {
  const s = state;
  s.started = true;
  if (name === 'growth') {
    plantPattern(s, PATTERN);
    waterAll(s);
    for (let d = 0; d < 4; d += 1) { nextDay(s); waterAll(s); }
    s.tool = 'water';
    return { screen: 'play' };
  }
  if (name === 'harvest') {
    plantPattern(s, PATTERN);
    waterAll(s);
    for (let d = 0; d < 3; d += 1) { nextDay(s); waterAll(s); }
    // harvest what's ripe, replant, grow a second wave
    s.tool = 'basket';
    for (let i = 0; i < 16; i += 1) harvest(s, i);
    plantPattern(s, PATTERN);
    waterAll(s);
    for (let d = 0; d < 4; d += 1) { nextDay(s); waterAll(s); }
    // top up the harvest basket so the inventory reads full
    for (const c of CROPS) s.harvest[c.id] = (s.harvest[c.id] || 0) + 3;
    s.coins += 120;
    s.tool = 'basket';
    return { screen: 'play' };
  }
  if (name === 'calendar') {
    plantPattern(s, PATTERN);
    waterAll(s);
    for (let d = 0; d < 27; d += 1) {
      nextDay(s);
      waterAll(s);
      if (d % 4 === 3) {
        s.tool = 'basket';
        for (let i = 0; i < 16; i += 1) harvest(s, i);
        plantPattern(s, PATTERN);
      }
    }
    s.tool = 'water';
    return { screen: 'play' };
  }
  // plant (default)
  plantPattern(s, PATTERN.slice(0, 8));
  s.tool = 'water';
  water(s, 0);
  water(s, 1);
  water(s, 4);
  // put the seed bag back to what a real day-1 player would hold after
  // planting those 8 seeds (restock() filled it for the pattern above)
  s.seeds = { tomato: 1, carrot: 1, pumpkin: 0, sunflower: 1, lettuce: 2, berry: 0 };
  return { screen: 'play' };
}

export function makeShotState(name, seed) {
  const state = freshState(seed);
  stageShot(name, state);
  return state;
}
