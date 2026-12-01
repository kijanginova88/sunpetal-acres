// Sunpetal Acres — entry point: canvas setup, game loop, input wiring.
import { H, W } from './config.js';
import { freshState, update } from './world.js';
import { render } from './render.js';
import { clickAt, keyDown } from './input.js';
import { makeShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

let state;
if (shotName) {
  state = makeShotState(shotName, seed);
} else {
  state = freshState(seed);
}

let mouse = { x: -100, y: -100 };
if (shotName) {
  // Stage the tool in hand over a plot so screenshots show it in use:
  // the watering can over a planted plot, the basket over a ripe one.
  mouse = shotName === 'harvest' ? { x: 300, y: 380 } : { x: 200, y: 210 };
}
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  scale = Math.min(w / W, h / H);
  offsetX = (w - W * scale) / 2;
  offsetY = (h - H * scale) / 2;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
}

function toGame(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - offsetX) / scale,
    y: (clientY - rect.top - offsetY) / scale,
  };
}

function describe() {
  const ripe = state.plots.filter((p) => p.crop && p.growth >= 1 && !p.wilted).length;
  const planted = state.plots.filter((p) => p.crop).length;
  return `Day ${state.day} of 40. ${planted} plots planted, ${ripe} ripe. ${state.coins} coins, score ${state.score}.`;
}

canvas.addEventListener('mousemove', (e) => {
  mouse = toGame(e.clientX, e.clientY);
});
canvas.addEventListener('mouseleave', () => {
  mouse = { x: -100, y: -100 };
});
canvas.addEventListener('click', (e) => {
  const p = toGame(e.clientX, e.clientY);
  const action = clickAt(state, p.x, p.y);
  if (action === 'restart') {
    state = freshState(seed);
    state.started = true;
  }
  status.textContent = describe();
});
window.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
  const action = keyDown(state, e.key);
  if (action === 'restart') {
    state = freshState(seed);
    state.started = true;
  }
  status.textContent = describe();
});

window.addEventListener('resize', resize);
resize();
status.textContent = describe();

// Expose a tiny hook for automated play-testing (no network, no cheating):
// window.__garden = { state, clickAt, keyDown } lets a test driver click
// plots and read the world back.
window.__garden = {
  get state() { return state; },
  clickAt: (x, y) => clickAt(state, x, y),
  keyDown: (k) => keyDown(state, k),
  describe,
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(state, dt);
  ctx.clearRect(0, 0, W, H);
  render(ctx, state, mouse);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
