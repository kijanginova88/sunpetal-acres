// Sunpetal Acres — canvas renderer. All art is drawn in code.
import {
  BED_H, BED_W, BEDS, CROPS, CROP_BY_ID, H, PANEL_W, PANEL_X, SEASONS, TOOLS, W,
  dayInSeason, seasonOf,
} from './config.js';
import { isRipe, plotXY, stageOf } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(255, 251, 235, 0.94)';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 84, 40, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color || '#3a2a18';
  ctx.font = `${weight || 600} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, crop, stage, cx, baseY, s, sparkle) {
  // s = scale; baseY = soil line. Stages: 0 seed, 1 sprout, 2 growing, 3 mature.
  if (stage === 0) {
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4 * s, 7 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // a fresh seed shows a tiny green sprout poking out of the mound
    ctx.strokeStyle = '#7cc24a';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 4 * s);
    ctx.lineTo(cx, baseY - 12 * s);
    ctx.stroke();
    leaf(ctx, cx, baseY - 10 * s, 8 * s, -0.8, '#7cc24a');
    leaf(ctx, cx, baseY - 10 * s, 8 * s, 0.8, '#7cc24a');
    return;
  }
  const h = stage === 1 ? 16 : stage === 2 ? 30 : 44;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - h * s);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, cx, baseY - 12 * s, 14 * s, -0.7, crop.leaf);
    leaf(ctx, cx, baseY - 12 * s, 14 * s, 0.7, crop.leaf);
    return;
  }
  leaf(ctx, cx, baseY - h * 0.45 * s, 20 * s, -0.9, crop.leaf);
  leaf(ctx, cx, baseY - h * 0.6 * s, 20 * s, 0.9, crop.leaf);
  leaf(ctx, cx, baseY - h * 0.8 * s, 16 * s, -0.4, crop.leaf);
  if (stage === 2) return;
  // mature: fruit / flower per crop
  const top = baseY - h * s;
  if (crop.id === 'sunflower') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 13 * s, top - 6 * s + Math.sin(a) * 13 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit2;
    ctx.beginPath();
    ctx.arc(cx, top - 6 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 7 * s, baseY - 2 * s);
    ctx.lineTo(cx + 7 * s, baseY - 2 * s);
    ctx.lineTo(cx, baseY - 20 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.fruit2;
    ctx.fillRect(cx - 5 * s, baseY - 6 * s, 10 * s, 3 * s);
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx - 6 * s, baseY - 8 * s, 9 * s, 0, Math.PI * 2);
    ctx.arc(cx + 6 * s, baseY - 8 * s, 9 * s, 0, Math.PI * 2);
    ctx.arc(cx, baseY - 14 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 * s, 16 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruit2;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 * s, 8 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.id === 'berry') {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-10, -8], [8, -12], [0, -20], [-4, -4], [10, -2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit2;
    ctx.beginPath();
    ctx.arc(cx - 10 * s, baseY - 8 * s, 2 * s, 0, Math.PI * 2);
    ctx.arc(cx, baseY - 20 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else { // tomato
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-11, -10], [10, -14], [0, -22], [-3, -4]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit2;
    ctx.beginPath();
    ctx.arc(cx - 12 * s, baseY - 12 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.arc(cx - 1 * s, baseY - 24 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (sparkle !== undefined) {
    const a = sparkle * Math.PI * 2;
    ctx.fillStyle = `rgba(255, 240, 150, ${0.5 + 0.5 * Math.sin(a)})`;
    const sx = cx + Math.cos(a * 2) * 22 * s;
    const sy = top - 10 * s + Math.sin(a * 3) * 8 * s;
    ctx.beginPath();
    ctx.arc(sx, sy, 3 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWateringCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.fillStyle = '#4a90d9';
  rr(ctx, -16 * s, -14 * s, 30 * s, 24 * s, 5 * s);
  ctx.fill();
  ctx.fillStyle = '#3a78b8';
  ctx.beginPath();
  ctx.moveTo(12 * s, -8 * s);
  ctx.lineTo(30 * s, -18 * s);
  ctx.lineTo(30 * s, -12 * s);
  ctx.lineTo(12 * s, -2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f66a0';
  ctx.beginPath();
  ctx.arc(31 * s, -17 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f66a0';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(-16 * s, -2 * s, 9 * s, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7fb7ff';
  ctx.fillRect(-12 * s, -11 * s, 22 * s, 4 * s);
  ctx.restore();
}

function drawBee(ctx, x, y, t) {
  const bob = Math.sin(t * 3 + x) * 4;
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 2, y + bob - 4);
  ctx.lineTo(x - 2, y + bob + 4);
  ctx.moveTo(x + 2, y + bob - 4);
  ctx.lineTo(x + 2, y + bob + 4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(x - 3, y + bob - 6, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

export function render(ctx, state, mouse) {
  const season = SEASONS[seasonOf(state.day)];
  const t = state.time;

  // --- sky ---
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // sun + clouds
  ctx.fillStyle = state.weather === 'cloudy' ? '#ffe9a8' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(1120, 66, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const cloudX = (t * 6) % 1400;
  for (const [cx, cy, s] of [[(cloudX + 200) % 1400 - 60, 60, 1], [(cloudX + 700) % 1400 - 60, 100, 0.7], [(cloudX + 1100) % 1400 - 60, 46, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 26 * s, cy + 4, 28 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26 * s, cy + 4, 28 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // hills
  ctx.fillStyle = season.leaf;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(300, 96, 640, 140);
  ctx.quadraticCurveTo(980, 180, 1280, 120);
  ctx.lineTo(1280, 170);
  ctx.lineTo(0, 170);
  ctx.closePath();
  ctx.fill();

  // grass
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 132, W, H - 132);

  // fence along the back
  ctx.fillStyle = '#a9804f';
  ctx.fillRect(0, 132, W, 8);
  for (let x = 20; x < W; x += 90) {
    ctx.fillRect(x, 108, 10, 34);
    ctx.beginPath();
    ctx.moveTo(x, 108);
    ctx.lineTo(x + 5, 100);
    ctx.lineTo(x + 10, 108);
    ctx.closePath();
    ctx.fill();
  }

  // pond + flowers decoration (bottom-left corner garden edge)
  ctx.fillStyle = '#7cc4e8';
  ctx.beginPath();
  ctx.ellipse(120, 748, 70, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(104, 744, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- garden beds ---
  state.plots.forEach((plot, i) => {
    const bedIdx = Math.floor(i / 4);
    const bed = BEDS[bedIdx];
    if (i % 4 === 0) {
      // bed frame
      ctx.fillStyle = '#8a5a2b';
      rr(ctx, bed.x - 8, bed.y - 8, BED_W + 16, BED_H + 16, 10);
      ctx.fill();
      ctx.fillStyle = '#a06a35';
      rr(ctx, bed.x - 8, bed.y - 8, BED_W + 16, 14, 8);
      ctx.fill();
      text(ctx, `Bed ${bedIdx + 1}`, bed.x + 4, bed.y - 20, 13, '#5b3d1e', 'left', 700);
    }
    const p = plotXY(i);
    // soil
    ctx.fillStyle = plot.water > 0 ? '#5d3d22' : '#7a5230';
    rr(ctx, p.x, p.y, p.w, p.h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let d = 0; d < 8; d += 1) {
      ctx.beginPath();
      ctx.arc(p.x + 14 + ((i * 37 + d * 53) % (p.w - 28)), p.y + 12 + ((d * 29 + i * 11) % (p.h - 24)), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    for (let f = 1; f < 3; f += 1) {
      ctx.beginPath();
      ctx.moveTo(p.x + 8, p.y + (p.h / 3) * f);
      ctx.lineTo(p.x + p.w - 8, p.y + (p.h / 3) * f);
      ctx.stroke();
    }
    // water level indicator
    if (plot.crop && !plot.wilted) {
      ctx.fillStyle = '#4a90d9';
      for (let w = 0; w < plot.water; w += 1) {
        ctx.beginPath();
        ctx.arc(p.x + p.w - 16 - w * 16, p.y + 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (plot.water === 0) {
        text(ctx, 'thirsty!', p.x + p.w - 8, p.y + 14, 11, '#ffe9a8', 'right', 700);
      }
    }
    if (plot.crop) {
      const crop = CROP_BY_ID[plot.crop];
      const cx = p.x + p.w / 2;
      const baseY = p.y + p.h - 14;
      if (plot.wilted) {
        ctx.strokeStyle = '#8a7a5a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, baseY);
        ctx.lineTo(cx - 8, baseY - 22);
        ctx.moveTo(cx, baseY);
        ctx.lineTo(cx + 9, baseY - 18);
        ctx.stroke();
        text(ctx, 'wilted', cx, p.y + 16, 11, '#ffd9a0', 'center', 700);
      } else {
        drawCrop(ctx, crop, stageOf(plot), cx, baseY, 1, isRipe(plot) ? plot.sparkle : undefined);
        if (isRipe(plot)) {
          ctx.fillStyle = 'rgba(255, 217, 77, 0.92)';
          rr(ctx, cx - 34, p.y + 4, 68, 18, 9);
          ctx.fill();
          text(ctx, 'RIPE!', cx, p.y + 13, 11, '#5b3d1e', 'center', 800);
        }
      }
      if (plot.pest) {
        const px = p.x + p.w - 30;
        const py = p.y + p.h - 26;
        ctx.fillStyle = '#3a2a18';
        ctx.beginPath();
        ctx.ellipse(px, py, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3a2a18';
        ctx.lineWidth = 1.5;
        for (let l = 0; l < 6; l += 1) {
          const a = (l / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(px + Math.cos(a) * 8, py + Math.sin(a) * 5);
          ctx.lineTo(px + Math.cos(a) * 13, py + Math.sin(a) * 9);
          ctx.stroke();
        }
        text(ctx, 'PEST!', px, py - 16, 11, '#ff5b5b', 'center', 800);
      }
    }
  });

  // scarecrow between beds
  ctx.save();
  ctx.translate(868, 300);
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(0, 52);
  ctx.moveTo(-30, -28);
  ctx.lineTo(30, -28);
  ctx.stroke();
  // straw hands
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.arc(-32, -28, 6, 0, Math.PI * 2);
  ctx.arc(32, -28, 6, 0, Math.PI * 2);
  ctx.fill();
  // head + wide straw hat
  ctx.fillStyle = '#f2d8a0';
  ctx.beginPath();
  ctx.arc(0, -62, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98a2e';
  ctx.beginPath();
  ctx.ellipse(0, -72, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-11, -84, 22, 12);
  // checked shirt
  ctx.fillStyle = '#b8452f';
  ctx.beginPath();
  ctx.moveTo(-24, -30);
  ctx.lineTo(24, -30);
  ctx.lineTo(16, 6);
  ctx.lineTo(-16, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4ecd4';
  ctx.fillRect(-24, -14, 48, 5);
  ctx.restore();

  // bees
  drawBee(ctx, 300 + Math.sin(t * 0.7) * 40, 180 + Math.cos(t * 0.9) * 12, t);
  drawBee(ctx, 620 + Math.cos(t * 0.5) * 50, 480 + Math.sin(t * 0.8) * 10, t + 2);

  // watering droplets
  ctx.fillStyle = '#6db3f2';
  for (const d of state.drops) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // rain
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120, 170, 220, 0.6)';
    ctx.lineWidth = 2;
    for (const r of state.rain) {
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 4, r.y + 12);
      ctx.stroke();
    }
  }

  // floating texts
  for (const f of state.floats) {
    ctx.globalAlpha = 1 - f.t / 1.4;
    text(ctx, f.text, f.x, f.y - f.t * 34, 15, f.color, 'center', 800);
    ctx.globalAlpha = 1;
  }

  renderTopBar(ctx, state);
  renderPanel(ctx, state);
  renderToolbar(ctx, state);

  // watering-can cursor (in hand)
  if (mouse && state.started && !state.over && state.tool === 'water') {
    drawWateringCan(ctx, mouse.x, mouse.y - 18, 1.1, -0.15);
  }
  if (mouse && state.started && !state.over && state.tool === 'seeds') {
    const crop = CROP_BY_ID[state.selectedSeed];
    ctx.fillStyle = 'rgba(255,251,235,0.9)';
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y - 14, 13, 0, Math.PI * 2);
    ctx.fill();
    drawCrop(ctx, crop, 1, mouse.x, mouse.y - 2, 0.9);
  }
  if (mouse && state.started && !state.over && state.tool === 'basket') {
    ctx.fillStyle = '#a06a35';
    ctx.beginPath();
    ctx.moveTo(mouse.x - 16, mouse.y - 22);
    ctx.lineTo(mouse.x + 16, mouse.y - 22);
    ctx.lineTo(mouse.x + 12, mouse.y - 2);
    ctx.lineTo(mouse.x - 12, mouse.y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.arc(mouse.x - 4, mouse.y - 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath();
    ctx.arc(mouse.x + 6, mouse.y - 26, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!state.started) renderTitle(ctx, state);
  if (state.over) renderGameOver(ctx, state);
}

function renderTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(58, 42, 24, 0.88)';
  rr(ctx, 16, 10, 856, 52, 12);
  ctx.fill();
  text(ctx, '🌻 Sunpetal Acres', 32, 36, 22, '#ffe9a8', 'left', 800);
  const season = SEASONS[seasonOf(state.day)];
  text(ctx, `${season.name} · Day ${dayInSeason(state.day)}/10`, 300, 36, 16, '#ffffff', 'left', 700);
  text(ctx, `Year day ${state.day}/40`, 470, 36, 14, '#ffe9a8', 'left', 600);
  text(ctx, state.weather === 'rainy' ? '🌧 Rainy' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny', 600, 36, 14, '#ffffff', 'left', 600);
  text(ctx, `🪙 ${state.coins}`, 700, 36, 18, '#ffd94d', 'left', 800);
  text(ctx, `★ ${state.score}`, 800, 36, 18, '#ffffff', 'left', 800);
}

function renderPanel(ctx, state) {
  const x = PANEL_X;
  let y = 78;
  // --- Season calendar ---
  panel(ctx, x, y, PANEL_W, 218);
  text(ctx, '📅 Season Calendar', x + 16, y + 22, 16, '#3a2a18', 'left', 800);
  const season = SEASONS[seasonOf(state.day)];
  text(ctx, `${season.name} — Year ${Math.ceil(state.day / 40)}`, x + PANEL_W - 16, y + 22, 13, '#7a5a30', 'right', 600);
  // season tabs
  SEASONS.forEach((s, i) => {
    const bx = x + 16 + i * 86;
    ctx.fillStyle = i === seasonOf(state.day) ? s.accent : '#e8dcc0';
    rr(ctx, bx, y + 38, 80, 22, 8);
    ctx.fill();
    text(ctx, s.name, bx + 40, y + 49, 12, i === seasonOf(state.day) ? '#fff' : '#6b4a2a', 'center', 700);
  });
  // day grid 10 days
  for (let d = 1; d <= 10; d += 1) {
    const gx = x + 16 + ((d - 1) % 5) * 68;
    const gy = y + 70 + Math.floor((d - 1) / 5) * 44;
    const isToday = d === dayInSeason(state.day);
    const past = d < dayInSeason(state.day);
    ctx.fillStyle = isToday ? '#ffcf3f' : past ? '#d8e8b8' : '#f4ecd4';
    rr(ctx, gx, gy, 60, 38, 8);
    ctx.fill();
    ctx.strokeStyle = isToday ? '#c98a2e' : 'rgba(120,84,40,0.25)';
    ctx.lineWidth = isToday ? 2.5 : 1;
    ctx.stroke();
    text(ctx, `${d}`, gx + 30, gy + 19, 14, '#3a2a18', 'center', isToday ? 800 : 600);
    if (isToday) text(ctx, 'today', gx + 30, gy + 31, 9, '#7a5a30', 'center', 700);
  }
  text(ctx, 'Next season in ' + (10 - dayInSeason(state.day)) + ' days', x + 16, y + 168, 12, '#7a5a30', 'left', 600);
  text(ctx, `Winter slows growth — plant hardy crops!`, x + 16, y + 190, 12, '#7a5a30', 'left', 600);
  y += 230;

  // --- Seed inventory ---
  panel(ctx, x, y, PANEL_W, 148);
  text(ctx, '🌱 Seed Inventory', x + 16, y + 20, 15, '#3a2a18', 'left', 800);
  text(ctx, 'click a seed to select it', x + PANEL_W - 16, y + 20, 11, '#7a5a30', 'right', 600);
  CROPS.forEach((crop, i) => {
    const gx = x + 12 + (i % 3) * 118;
    const gy = y + 34 + Math.floor(i / 3) * 54;
    const selected = state.selectedSeed === crop.id && state.tool === 'seeds';
    ctx.fillStyle = selected ? '#ffe9a8' : '#f4ecd4';
    rr(ctx, gx, gy, 110, 46, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#c98a2e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawCrop(ctx, crop, 3, gx + 18, gy + 40, 0.55);
    text(ctx, crop.name, gx + 36, gy + 16, 12, '#3a2a18', 'left', 700);
    text(ctx, `×${state.seeds[crop.id] || 0} · ${crop.seed}c`, gx + 36, gy + 33, 11, '#7a5a30', 'left', 600);
  });
  y += 160;

  // --- Harvest inventory + market ---
  panel(ctx, x, y, PANEL_W, 150);
  text(ctx, '🧺 Harvest Inventory', x + 16, y + 20, 15, '#3a2a18', 'left', 800);
  const totalHarvest = CROPS.reduce((n, c) => n + (state.harvest[c.id] || 0), 0);
  text(ctx, `${totalHarvest} crops`, x + PANEL_W - 16, y + 20, 12, '#7a5a30', 'right', 700);
  CROPS.forEach((crop, i) => {
    const gx = x + 12 + (i % 3) * 118;
    const gy = y + 34 + Math.floor(i / 3) * 40;
    ctx.fillStyle = '#f4ecd4';
    rr(ctx, gx, gy, 110, 32, 8);
    ctx.fill();
    drawCrop(ctx, crop, 3, gx + 16, gy + 28, 0.42);
    text(ctx, `${crop.name} ×${state.harvest[crop.id] || 0}`, gx + 32, gy + 12, 11, '#3a2a18', 'left', 700);
    text(ctx, `sell ${crop.sell}c each`, gx + 32, gy + 25, 10, '#7a5a30', 'left', 600);
  });
  // sell-all button
  ctx.fillStyle = totalHarvest > 0 ? '#4da33a' : '#b8b09a';
  rr(ctx, x + 16, y + 116, 150, 26, 8);
  ctx.fill();
  text(ctx, 'Sell all harvest', x + 91, y + 129, 13, '#ffffff', 'center', 800);
  ctx.fillStyle = '#4a90d9';
  rr(ctx, x + 178, y + 116, 170, 26, 8);
  ctx.fill();
  text(ctx, 'Buy seeds (shop)', x + 263, y + 129, 13, '#ffffff', 'center', 800);
  y += 162;

  // --- Quests ---
  panel(ctx, x, y, PANEL_W, 96);
  text(ctx, '🏅 Season Quests', x + 16, y + 18, 14, '#3a2a18', 'left', 800);
  state.quests.forEach((q, i) => {
    const qy = y + 38 + i * 19;
    text(ctx, q.done ? '✓' : '○', x + 16, qy, 13, q.done ? '#4da33a' : '#7a5a30', 'left', 800);
    text(ctx, q.text, x + 36, qy, 12, q.done ? '#8a8a7a' : '#3a2a18', 'left', q.done ? 600 : 700);
    text(ctx, `+${q.reward}c`, x + PANEL_W - 16, qy, 12, '#c98a2e', 'right', 700);
  });
}

function renderToolbar(ctx, state) {
  // toolbelt + next day, bottom of garden area
  const y = 712;
  panel(ctx, 24, y, 848, 66, 'rgba(255, 251, 235, 0.94)');
  TOOLS.forEach((tool, i) => {
    const bx = 40 + i * 150;
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#ffcf3f' : '#efe6cc';
    rr(ctx, bx, y + 10, 140, 46, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#c98a2e';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (tool.id === 'water') drawWateringCan(ctx, bx + 24, y + 33, 0.8, -0.2);
    if (tool.id === 'seeds') drawCrop(ctx, CROP_BY_ID[state.selectedSeed], 1, bx + 24, y + 50, 0.9);
    if (tool.id === 'basket') {
      ctx.fillStyle = '#a06a35';
      ctx.beginPath();
      ctx.moveTo(bx + 10, y + 24);
      ctx.lineTo(bx + 38, y + 24);
      ctx.lineTo(bx + 34, y + 46);
      ctx.lineTo(bx + 14, y + 46);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e23b2e';
      ctx.beginPath();
      ctx.arc(bx + 24, y + 20, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tool.id === 'shovel') {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx + 16, y + 46);
      ctx.lineTo(bx + 30, y + 20);
      ctx.stroke();
      ctx.fillStyle = '#b8b8b8';
      ctx.beginPath();
      ctx.moveTo(bx + 30, y + 20);
      ctx.lineTo(bx + 38, y + 28);
      ctx.lineTo(bx + 32, y + 34);
      ctx.lineTo(bx + 26, y + 26);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, `${tool.key} ${tool.name}`, bx + 48, y + 24, 12, '#3a2a18', 'left', 700);
    text(ctx, tool.hint, bx + 48, y + 40, 9.5, '#7a5a30', 'left', 600);
  });
  // Next Day button
  ctx.fillStyle = '#e2722f';
  rr(ctx, 660, y + 10, 196, 46, 10);
  ctx.fill();
  text(ctx, '⏭  Next Day  (Space)', 758, y + 33, 15, '#ffffff', 'center', 800);

  // log line
  text(ctx, state.log[0] || '', 24, 700, 13, '#fff8e0', 'left', 600);
}

function renderTitle(ctx, state) {
  ctx.fillStyle = 'rgba(30, 40, 20, 0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 170, 700, 430, 'rgba(255, 251, 235, 0.97)');
  text(ctx, '🌻 Sunpetal Acres', 640, 225, 40, '#3a6e1e', 'center', 800);
  text(ctx, 'A cozy gardening game — grow a year of harvests!', 640, 262, 17, '#7a5a30', 'center', 600);
  const lines = [
    '🌱 Pick a seed, click an empty plot to plant it.',
    '💧 Water every day — thirsty crops stop growing and wilt.',
    '🌧 Rain waters for free. ☀ Sun speeds growth. ❄ Winter slows it.',
    '🧺 Harvest ripe crops, sell them at the market, buy more seeds.',
    '🏅 Finish season quests for bonus coins. 🐛 Shoo pests with the shovel.',
    '📅 Watch the season calendar: each crop loves a different season.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 300 + i * 28, 15, '#3a2a18', 'center', 600));
  ctx.fillStyle = '#4da33a';
  rr(ctx, 490, 490, 300, 52, 12);
  ctx.fill();
  text(ctx, '▶  Start Gardening', 640, 516, 20, '#ffffff', 'center', 800);
  text(ctx, 'Mouse to plant, water & harvest · Keys 1-4 tools · Space = next day · M = mute', 640, 568, 13, '#7a5a30', 'center', 600);
}

function renderGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(30, 40, 20, 0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 200, 600, 360, 'rgba(255, 251, 235, 0.97)');
  text(ctx, '🎉 The Year Is Done!', 640, 250, 34, '#3a6e1e', 'center', 800);
  text(ctx, `Final score: ${state.score}   ·   Coins: ${state.coins}`, 640, 300, 18, '#3a2a18', 'center', 700);
  text(ctx, `Planted ${state.stats.planted} · Watered ${state.stats.watered} · Harvested ${state.stats.harvested}`, 640, 336, 15, '#7a5a30', 'center', 600);
  text(ctx, `Sold ${state.stats.sold} crops for ${state.stats.earned} coins · Pests shooed ${state.stats.pests}`, 640, 364, 15, '#7a5a30', 'center', 600);
  const rank = state.score >= 600 ? 'Master Gardener 🌻' : state.score >= 350 ? 'Green Thumb 🌱' : state.score >= 150 ? 'Sprouting Gardener 🌿' : 'First Seeds 🌰';
  text(ctx, `Rank: ${rank}`, 640, 410, 20, '#c98a2e', 'center', 800);
  ctx.fillStyle = '#4da33a';
  rr(ctx, 490, 450, 300, 48, 12);
  ctx.fill();
  text(ctx, '↻  Play Again', 640, 474, 18, '#ffffff', 'center', 800);
}
