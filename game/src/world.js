// Sunpetal Acres — world state and rules. Pure logic, no drawing.
import {
  BEDS, CROPS, CROP_BY_ID, SEASON_DAYS, SEASONS, START_COINS, START_SEEDS,
  WEATHERS, YEAR_DAYS, seasonOf,
} from './config.js';
import { mulberry32, pickWeighted } from './random.js';

export const STEP = 1 / 60;

export const QUESTS = [
  { id: 'harvest5', text: 'Harvest 5 crops', reward: 25, check: (s) => s.stats.harvested >= 5 },
  { id: 'tomato3', text: 'Harvest 3 tomatoes', reward: 30, check: (s) => (s.stats.byCrop.tomato || 0) >= 3 },
  { id: 'coins100', text: 'Earn 100 coins in total', reward: 35, check: (s) => s.stats.earned >= 100 },
  { id: 'pumpkin2', text: 'Harvest 2 pumpkins', reward: 40, check: (s) => (s.stats.byCrop.pumpkin || 0) >= 2 },
  { id: 'water20', text: 'Water 20 plots', reward: 20, check: (s) => s.stats.watered >= 20 },
  { id: 'harvest15', text: 'Harvest 15 crops', reward: 50, check: (s) => s.stats.harvested >= 15 },
  { id: 'berry2', text: 'Harvest 2 berry bushes', reward: 45, check: (s) => (s.stats.byCrop.berry || 0) >= 2 },
  { id: 'coins250', text: 'Earn 250 coins in total', reward: 60, check: (s) => s.stats.earned >= 250 },
];

function emptyPlot() {
  return { crop: null, growth: 0, water: 0, dryDays: 0, wilted: false, pest: false, sparkle: 0 };
}

export function freshState(seed) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < 16; i += 1) plots.push(emptyPlot());
  return {
    seed,
    day: 1,
    coins: START_COINS,
    score: 0,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    tool: 'water',
    selectedSeed: 'tomato',
    weather: 'sunny',
    weatherName: 'Sunny',
    over: false,
    started: false,
    muted: false,
    quests: [QUESTS[0], QUESTS[1], QUESTS[2]].map((q) => ({ ...q, done: false })),
    questSlot: 3,
    log: ['Welcome to Sunpetal Acres! Plant seeds, water them, harvest at ripeness.'],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0, pests: 0, byCrop: {} },
    time: 0,
    rng,
    floats: [], // {x, y, text, color, t}
    drops: [], // watering particles {x, y, vx, vy, t}
    rain: [],
  };
}

export function plotXY(index) {
  const bed = BEDS[Math.floor(index / 4)];
  const within = index % 4;
  const col = within % 2;
  const row = Math.floor(within / 2);
  const x = bed.x + 14 + col * 182;
  const y = bed.y + 16 + row * 116;
  return { x, y, w: 168, h: 102 };
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROP_BY_ID[plot.crop];
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.66) return 2;
  if (plot.growth >= 0.3) return 1;
  return 0;
}

export function isRipe(plot) {
  return plot.crop !== null && !plot.wilted && plot.growth >= 1;
}

export function growthRate(state, crop) {
  const season = seasonOf(state.day);
  let rate = 1;
  if (crop.best.includes(season)) rate = 1;
  else if (season === 3) rate = crop.hardy ? 0.5 : 0.25;
  else rate = 0.6;
  if (state.weather === 'sunny') rate *= 1.1;
  if (state.weather === 'rainy') rate *= 0.9;
  return rate;
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#fff', t: 0 });
  if (state.floats.length > 24) state.floats.shift();
}

export function log(state, msg) {
  state.log.unshift(msg);
  if (state.log.length > 5) state.log.pop();
}

export function plant(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop || plot.wilted) return false;
  const crop = CROP_BY_ID[state.selectedSeed];
  if ((state.seeds[crop.id] || 0) <= 0) {
    log(state, `No ${crop.name} seeds left — buy more at the seed shop!`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.water = 0;
  plot.dryDays = 0;
  state.stats.planted += 1;
  state.score += 2;
  const p = plotXY(index);
  addFloat(state, p.x + p.w / 2, p.y + 8, `Planted ${crop.name}`, '#cfe8a8');
  log(state, `Planted a ${crop.name} seed.`);
  return true;
}

export function water(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop || plot.wilted) return false;
  if (plot.water >= 2) return false;
  plot.water = Math.min(2, plot.water + 1);
  plot.dryDays = 0;
  state.stats.watered += 1;
  state.score += 1;
  const p = plotXY(index);
  for (let i = 0; i < 14; i += 1) {
    state.drops.push({
      x: p.x + p.w / 2 + (state.rng() - 0.5) * 90, y: p.y - 10,
      vx: (state.rng() - 0.5) * 30, vy: 120 + state.rng() * 80, t: 0,
    });
  }
  return true;
}

export function harvest(state, index) {
  const plot = state.plots[index];
  if (!plot || !isRipe(plot)) return false;
  const crop = CROP_BY_ID[plot.crop];
  state.harvest[crop.id] += 1;
  state.stats.harvested += 1;
  state.stats.byCrop[crop.id] = (state.stats.byCrop[crop.id] || 0) + 1;
  state.score += 10;
  const p = plotXY(index);
  addFloat(state, p.x + p.w / 2, p.y + 8, `+1 ${crop.name}`, '#ffd94d');
  log(state, `Harvested a ripe ${crop.name}!`);
  state.plots[index] = emptyPlot();
  checkQuests(state);
  return true;
}

export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (plot.pest) {
    plot.pest = false;
    state.stats.pests += 1;
    state.score += 3;
    const p = plotXY(index);
    addFloat(state, p.x + p.w / 2, p.y + 8, 'Pest shooed! +3', '#ffb3c1');
    log(state, 'Shooed a pest away.');
    return true;
  }
  if (plot.wilted || plot.crop) {
    state.plots[index] = emptyPlot();
    log(state, plot.wilted ? 'Cleared a wilted plant.' : 'Cleared the plot.');
    return true;
  }
  return false;
}

export function buySeed(state, cropId, n) {
  const crop = CROP_BY_ID[cropId];
  const cost = crop.seed * n;
  if (state.coins < cost) {
    log(state, `Not enough coins for ${n}× ${crop.name} seeds (${cost}c).`);
    return false;
  }
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + n;
  state.score += 1;
  log(state, `Bought ${n}× ${crop.name} seeds for ${cost} coins.`);
  return true;
}

export function sellCrop(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  const n = state.harvest[cropId] || 0;
  if (n <= 0) return false;
  const gain = n * crop.sell;
  state.coins += gain;
  state.stats.earned += gain;
  state.stats.sold += n;
  state.score += n * 5;
  state.harvest[cropId] = 0;
  addFloat(state, 1070, 430, `+${gain} coins`, '#ffd94d');
  log(state, `Sold ${n}× ${crop.name} for ${gain} coins.`);
  checkQuests(state);
  return true;
}

export function sellAll(state) {
  let total = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    if (n > 0) {
      total += n * crop.sell;
      state.stats.earned += n * crop.sell;
      state.stats.sold += n;
      state.score += n * 5;
      state.harvest[crop.id] = 0;
    }
  }
  if (total > 0) {
    state.coins += total;
    log(state, `Sold the whole harvest for ${total} coins.`);
    checkQuests(state);
    return true;
  }
  log(state, 'Nothing to sell yet — harvest ripe crops first.');
  return false;
}

export function checkQuests(state) {
  for (const q of state.quests) {
    if (!q.done && q.check(state)) {
      q.done = true;
      state.coins += q.reward;
      state.score += 25;
      log(state, `Quest complete: ${q.text} (+${q.reward} coins!)`);
      addFloat(state, 1070, 300, `Quest! +${q.reward}c`, '#8be28b');
    }
  }
  // refill finished quest slots
  for (let i = 0; i < state.quests.length; i += 1) {
    if (state.quests[i].done && state.questSlot < QUESTS.length) {
      state.quests[i] = { ...QUESTS[state.questSlot], done: false };
      state.questSlot += 1;
    }
  }
}

function rollWeather(state) {
  const w = pickWeighted(state.rng, WEATHERS);
  state.weather = w.id;
  state.weatherName = w.name;
  if (w.id === 'rainy') {
    for (const plot of state.plots) {
      if (plot.crop && !plot.wilted) plot.water = Math.min(2, plot.water + 1);
    }
    log(state, 'Rain today — every planted plot got watered!');
  }
}

export function nextDay(state) {
  if (state.over) return false;
  // growth
  for (const plot of state.plots) {
    if (!plot.crop || plot.wilted) continue;
    if (plot.pest) continue; // pests stall growth
    if (plot.water > 0) {
      const crop = CROP_BY_ID[plot.crop];
      plot.growth = Math.min(1, plot.growth + (growthRate(state, crop) / crop.growDays));
      plot.water -= 1;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.wilted = true;
        log(state, `A ${CROP_BY_ID[plot.crop].name} wilted from thirst!`);
      }
    }
  }
  state.day += 1;
  if (state.day > YEAR_DAYS) {
    state.day = YEAR_DAYS;
    state.over = true;
    log(state, 'The year is over — what a harvest season!');
    return true;
  }
  rollWeather(state);
  // pests
  if (state.rng() < 0.18) {
    const grown = state.plots.map((p, i) => (p.crop && !p.wilted && !p.pest ? i : -1)).filter((i) => i >= 0);
    if (grown.length > 0) {
      const idx = grown[Math.floor(state.rng() * grown.length)];
      state.plots[idx].pest = true;
      log(state, 'Aphids! A pest is nibbling a crop — click it with the shovel to shoo it.');
    }
  }
  // season change message
  if ((state.day - 1) % SEASON_DAYS === 1) {
    log(state, `${SEASONS[seasonOf(state.day)].name} has arrived!`);
  }
  // rain ambience
  state.rain = [];
  if (state.weather === 'rainy') {
    for (let i = 0; i < 60; i += 1) {
      state.rain.push({ x: state.rng() * 1280, y: state.rng() * 800, v: 300 + state.rng() * 200 });
    }
  }
  return true;
}

export function update(state, dt) {
  state.time += dt;
  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < 1.4);
  for (const d of state.drops) {
    d.t += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }
  state.drops = state.drops.filter((d) => d.t < 0.8);
  for (const r of state.rain) {
    r.y += r.v * dt;
    if (r.y > 800) { r.y = -10; r.x = state.rng() * 1280; }
  }
  for (const plot of state.plots) {
    if (isRipe(plot)) plot.sparkle = (plot.sparkle + dt) % 1;
  }
}
