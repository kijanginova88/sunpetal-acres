// Sunpetal Acres — configuration: crops, seasons, tools, layout.
// A complete, original gardening game. All art is drawn in code; no assets.
export const W = 1280;
export const H = 800;

export const SEASONS = [
  { name: 'Spring', days: 10, sky: ['#bfe8ff', '#e8f7d9'], grass: '#7ec850', accent: '#ff8fb3', leaf: '#5da83c' },
  { name: 'Summer', days: 10, sky: ['#8fd4ff', '#fff3c4'], grass: '#62b43c', accent: '#ffcf3f', leaf: '#3f9e2e' },
  { name: 'Autumn', days: 10, sky: ['#ffd9a0', '#ffe9c9'], grass: '#b98a3e', accent: '#ff7a2f', leaf: '#c96a1e' },
  { name: 'Winter', days: 10, sky: ['#cfe4f7', '#eef4fb'], grass: '#cfe0d8', accent: '#7fb7ff', leaf: '#7a9a8a' },
];

export const SEASON_DAYS = 10;
export const YEAR_DAYS = 40;

// crop: id, name, growDays, seedCost, sellPrice, hardy (winter growth), best seasons, colours
export const CROPS = [
  { id: 'tomato', name: 'Tomato', growDays: 3, seed: 6, sell: 14, hardy: false, best: [0, 1], leaf: '#3e8e2f', fruit: '#e23b2e', fruit2: '#ff6b4a' },
  { id: 'carrot', name: 'Carrot', growDays: 2, seed: 4, sell: 9, hardy: true, best: [0, 2], leaf: '#4da33a', fruit: '#ff8c2f', fruit2: '#ffb347' },
  { id: 'pumpkin', name: 'Pumpkin', growDays: 4, seed: 10, sell: 26, hardy: false, best: [2], leaf: '#4a7d2e', fruit: '#ff7f1a', fruit2: '#ffa940' },
  { id: 'sunflower', name: 'Sunflower', growDays: 3, seed: 5, sell: 12, hardy: false, best: [1], leaf: '#4a8a2f', fruit: '#ffcf3f', fruit2: '#8a5a2b' },
  { id: 'lettuce', name: 'Lettuce', growDays: 2, seed: 3, sell: 7, hardy: true, best: [0, 2], leaf: '#7cc24a', fruit: '#a8d94e', fruit2: '#cde89a' },
  { id: 'berry', name: 'Berry', growDays: 4, seed: 8, sell: 20, hardy: false, best: [1, 2], leaf: '#3c7a34', fruit: '#8e44ad', fruit2: '#c77dff' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'water', name: 'Watering Can', key: '1', hint: 'Water a plot' },
  { id: 'seeds', name: 'Seeds', key: '2', hint: 'Plant on empty plot' },
  { id: 'basket', name: 'Harvest Basket', key: '3', hint: 'Harvest ripe crops' },
  { id: 'shovel', name: 'Shovel', key: '4', hint: 'Clear wilted / pests' },
];

// Garden geometry: 4 raised beds, each 2x2 plots = 16 plots.
export const BEDS = [
  { x: 48, y: 150 }, { x: 468, y: 150 },
  { x: 48, y: 440 }, { x: 468, y: 440 },
];
export const BED_W = 380;
export const BED_H = 250;
export const PLOT = 168; // plot cell size inside a bed (with gaps)
export const PLOT_PAD = 14;

export const PANEL_X = 892;
export const PANEL_W = 364;

export const START_COINS = 40;
export const START_SEEDS = { tomato: 3, carrot: 3, pumpkin: 1, sunflower: 2, lettuce: 3, berry: 1 };

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', weight: 55 },
  { id: 'cloudy', name: 'Cloudy', weight: 25 },
  { id: 'rainy', name: 'Rainy', weight: 20 },
];

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / SEASON_DAYS));
}
export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}
export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}
