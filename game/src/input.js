// Input: mouse clicks and keyboard, mapped to game actions.
// Hit regions mirror the renderer's layout exactly.
import { CROPS, PANEL_X, TOOLS } from './config.js';
import {
  buySeed, clearPlot, harvest, nextDay, plant, plotXY, sellAll, sellCrop, water,
} from './world.js';
import { sfx } from './audio.js';

export function hitRegions(state) {
  const regions = [];
  // title / game-over buttons first: they overlay the garden and must win
  // over any plot region beneath them.
  if (!state.started) regions.push({ kind: 'start', x: 490, y: 490, w: 300, h: 52 });
  if (state.over) regions.push({ kind: 'restart', x: 490, y: 450, w: 300, h: 48 });
  // plots
  state.plots.forEach((plot, i) => {
    const p = plotXY(i);
    regions.push({ kind: 'plot', index: i, x: p.x, y: p.y, w: p.w, h: p.h });
  });
  // toolbelt
  TOOLS.forEach((tool, i) => {
    regions.push({ kind: 'tool', tool: tool.id, x: 40 + i * 150, y: 722, w: 140, h: 46 });
  });
  regions.push({ kind: 'nextday', x: 660, y: 722, w: 196, h: 46 });
  // seed inventory (select seed)
  CROPS.forEach((crop, i) => {
    const gx = PANEL_X + 12 + (i % 3) * 118;
    const gy = 78 + 230 + 34 + Math.floor(i / 3) * 54;
    regions.push({ kind: 'seed', crop: crop.id, x: gx, y: gy, w: 110, h: 46 });
  });
  // harvest inventory rows (click to sell one crop) + sell-all + shop
  CROPS.forEach((crop, i) => {
    const gx = PANEL_X + 12 + (i % 3) * 118;
    const gy = 78 + 230 + 160 + 34 + Math.floor(i / 3) * 40;
    regions.push({ kind: 'sell', crop: crop.id, x: gx, y: gy, w: 110, h: 32 });
  });
  regions.push({ kind: 'sellall', x: PANEL_X + 16, y: 78 + 230 + 160 + 116, w: 150, h: 26 });
  regions.push({ kind: 'shop', x: PANEL_X + 178, y: 78 + 230 + 160 + 116, w: 170, h: 26 });
  return regions;
}

export function pickRegion(state, x, y) {
  for (const r of hitRegions(state)) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

export function clickAt(state, x, y) {
  if (!state.started) {
    const r = pickRegion(state, x, y);
    if (r && r.kind === 'start') {
      state.started = true;
      sfx('day', state.muted);
      return 'start';
    }
    return null;
  }
  if (state.over) {
    const r = pickRegion(state, x, y);
    if (r && r.kind === 'restart') return 'restart';
    return null;
  }
  const r = pickRegion(state, x, y);
  if (!r) return null;
  if (r.kind === 'tool') {
    state.tool = r.tool;
    return `tool:${r.tool}`;
  }
  if (r.kind === 'seed') {
    state.selectedSeed = r.crop;
    state.tool = 'seeds';
    return `seed:${r.crop}`;
  }
  if (r.kind === 'nextday') {
    nextDay(state);
    sfx('day', state.muted);
    return 'nextday';
  }
  if (r.kind === 'sellall') {
    if (sellAll(state)) sfx('coin', state.muted);
    return 'sellall';
  }
  if (r.kind === 'shop') {
    // quick shop: buy 3 of the currently selected seed
    if (buySeed(state, state.selectedSeed, 3)) sfx('buy', state.muted);
    else sfx('error', state.muted);
    return 'shop';
  }
  if (r.kind === 'sell') {
    if (sellCrop(state, r.crop)) sfx('coin', state.muted);
    else sfx('error', state.muted);
    return `sell:${r.crop}`;
  }
  if (r.kind === 'plot') {
    const plot = state.plots[r.index];
    if (state.tool === 'water') {
      if (water(state, r.index)) sfx('water', state.muted);
      else sfx('error', state.muted);
      return 'water';
    }
    if (state.tool === 'seeds') {
      if (plant(state, r.index)) sfx('plant', state.muted);
      else sfx('error', state.muted);
      return 'plant';
    }
    if (state.tool === 'basket') {
      if (harvest(state, r.index)) sfx('harvest', state.muted);
      else sfx('error', state.muted);
      return 'harvest';
    }
    if (state.tool === 'shovel') {
      if (plot.pest || plot.wilted || plot.crop) {
        clearPlot(state, r.index);
        sfx('plant', state.muted);
      } else sfx('error', state.muted);
      return 'shovel';
    }
  }
  return null;
}

export function keyDown(state, key) {
  if (key === 'm' || key === 'M') {
    state.muted = !state.muted;
    return 'mute';
  }
  if (!state.started || state.over) {
    if ((key === ' ' || key === 'Enter') && !state.started) {
      state.started = true;
      return 'start';
    }
    if ((key === ' ' || key === 'Enter' || key === 'r' || key === 'R') && state.over) return 'restart';
    return null;
  }
  if (key === ' ') {
    nextDay(state);
    sfx('day', state.muted);
    return 'nextday';
  }
  const tool = TOOLS.find((t) => t.key === key);
  if (tool) {
    state.tool = tool.id;
    return `tool:${tool.id}`;
  }
  // 5..0 select a seed crop directly
  const idx = ['5', '6', '7', '8', '9', '0'].indexOf(key);
  if (idx >= 0 && idx < CROPS.length) {
    state.selectedSeed = CROPS[idx].id;
    state.tool = 'seeds';
    state.selectedSeed = CROPS[idx].id;
    return `seed:${CROPS[idx].id}`;
  }
  return null;
}
