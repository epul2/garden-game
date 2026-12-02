// The painter: everything on screen is drawn here, in field coordinates
// (1280x800), from the world's state. No game rule lives here — this file only
// turns beds, crops, seasons and particles into pictures.

import { BEDS, FIELD, FONT, PALETTE, PANEL, TOOLS } from './config.js';
import { CROP_ORDER, STAGE_NAMES, cropById } from './plants.js';
import { seasonName, seasonProgress, weatherLabel } from './seasons.js';
import { bedCentre, bedReady, bedStage, totalHarvested } from './world.js';

export const SCREEN_PLAY = 'play';

/** Clickable rects, shared with input.js so clicks land where buttons are. */
export const END_DAY_BUTTON = { x: 1124, y: 14, w: 128, h: 46 };
export const MUTE_BUTTON = { x: 1068, y: 14, w: 46, h: 46 };
export const TOOL_BUTTONS = [
  { tool: TOOLS.PLANT, x: PANEL.x + 16, y: 140, w: 100, h: 52 },
  { tool: TOOLS.WATER, x: PANEL.x + 124, y: 140, w: 100, h: 52 },
  { tool: TOOLS.HARVEST, x: PANEL.x + 232, y: 140, w: 100, h: 52 },
];

/** Buy button for a shop row (row 0..3). */
export function buyButtonRect(row) {
  return { x: PANEL.x + PANEL.w - 84, y: PANEL.y + 296 + row * 62 + 12, w: 68, h: 36 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, angle, len, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at a growth stage, swaying gently with the wind. */
function drawPlant(ctx, crop, stage, cx, baseY, now, bedIndex, ready) {
  const sway = Math.sin(now * 1.6 + bedIndex * 1.3) * 0.05;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway);
  if (stage === 0) {
    // Seeds: three small dots pressed into the soil.
    ctx.fillStyle = '#d9c39a';
    ellipse(ctx, -14, -4, 4, 3);
    ellipse(ctx, 2, -2, 4, 3);
    ellipse(ctx, 14, -5, 4, 3);
  } else if (stage === 1) {
    // Sprout: two tiny leaves.
    leaf(ctx, 0, -6, -0.7, 22, crop.leaf);
    leaf(ctx, 0, -6, 0.7, 22, crop.leaf);
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -10);
    ctx.stroke();
  } else {
    const height = stage === 2 ? 52 : stage === 3 ? 78 : 96;
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = stage === 2 ? 4 : 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -height / 2, 0, -height);
    ctx.stroke();
    const leafLen = stage === 2 ? 26 : 36;
    leaf(ctx, 0, -height * 0.35, -0.9, leafLen, crop.leaf);
    leaf(ctx, 0, -height * 0.55, 0.9, leafLen, crop.leaf);
    leaf(ctx, 0, -height * 0.7, -0.5, leafLen * 0.9, crop.leaf);
    leaf(ctx, 0, -height * 0.7, 0.5, leafLen * 0.9, crop.leaf);
    if (stage === 3) {
      // Buds, not yet fruit.
      ctx.fillStyle = crop.fruit;
      ctx.globalAlpha = 0.75;
      ellipse(ctx, -12, -height - 2, 5, 5);
      ellipse(ctx, 12, -height - 6, 5, 5);
      ctx.globalAlpha = 1;
    }
    if (stage === 4) {
      drawFruit(ctx, crop, height);
    }
  }
  ctx.restore();
  if (ready) {
    // A golden ring says "pick me".
    ctx.save();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65 + Math.sin(now * 4) * 0.25;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 46, 62, 52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** The fruit of a ready crop, by its shape. */
function drawFruit(ctx, crop, height) {
  ctx.fillStyle = crop.fruit;
  if (crop.fruitShape === 'melon') {
    ellipse(ctx, -16, -height - 8, 20, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-16, -height - 8, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 18, -height - 2, 14, 11);
  } else if (crop.fruitShape === 'carrot') {
    // Orange root peeking out of the soil, green tops above.
    ctx.beginPath();
    ctx.moveTo(-10, -height - 4);
    ctx.lineTo(10, -height - 4);
    ctx.lineTo(0, -height + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -6, -height - 12, 5, 8);
    ellipse(ctx, 6, -height - 12, 5, 8);
  } else {
    // Berries: a little cluster at the top.
    ellipse(ctx, -14, -height - 4, 8, 8);
    ellipse(ctx, 2, -height - 12, 9, 9);
    ellipse(ctx, 16, -height - 2, 8, 8);
    ellipse(ctx, -2, -height + 2, 7, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ellipse(ctx, -1, -height - 15, 3, 3);
  }
}

/** One soil bed, its crop, its wetness, and its hover glow. */
function drawBed(ctx, world, index, now) {
  const bed = world.beds[index];
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  const x = BEDS.x + col * (BEDS.w + BEDS.gapX);
  const y = BEDS.y + row * (BEDS.h + BEDS.gapY);
  const wet = bed.water > 0;
  ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
  roundRect(ctx, x, y, BEDS.w, BEDS.h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.soilEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = wet ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let f = 1; f <= 3; f += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 18, y + (f * BEDS.h) / 4);
    ctx.lineTo(x + BEDS.w - 18, y + (f * BEDS.h) / 4);
    ctx.stroke();
  }
  if (wet) {
    ctx.fillStyle = 'rgba(79,179,232,0.18)';
    roundRect(ctx, x + 6, y + 6, BEDS.w - 12, BEDS.h - 12, 14);
    ctx.fill();
  }
  const c = bedCentre(index);
  if (bed.crop) {
    const crop = cropById(bed.crop);
    const stage = bedStage(bed);
    drawPlant(ctx, crop, stage, c.x, y + BEDS.h - 42, now, index, bedReady(bed));
    // Water meter: a thin blue bar under the plant.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, c.x - 40, y + BEDS.h - 22, 80, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#4fb3e8';
    roundRect(ctx, c.x - 40, y + BEDS.h - 22, 80 * (bed.water / 100), 8, 4);
    ctx.fill();
    // Stage label.
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.name} · ${STAGE_NAMES[stage]}`, c.x, y + 24);
  } else {
    // Empty bed invites planting.
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Empty — plant a seed', c.x, y + BEDS.h / 2);
  }
  if (world.hoverBed === index) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    roundRect(ctx, x - 3, y - 3, BEDS.w + 6, BEDS.h + 6, 20);
    ctx.stroke();
  }
  if (bed.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${bed.flash * 0.4})`;
    roundRect(ctx, x, y, BEDS.w, BEDS.h, 18);
    ctx.fill();
  }
}

/** The top bar: title, coins, season calendar, weather, End Day. */
function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(58,44,28,0.92)';
  roundRect(ctx, 16, 10, FIELD.width - 32, 66, 14);
  ctx.fill();
  // Little sprout mark + title.
  ctx.fillStyle = '#7fbf5a';
  leaf(ctx, 52, 52, -0.6, 26, '#7fbf5a');
  leaf(ctx, 52, 52, 0.6, 26, '#5da83f');
  ctx.fillStyle = '#fff8e7';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('SPROUT & SEASONS', 72, 52);
  // Coins.
  ctx.fillStyle = '#e8a91c';
  ctx.beginPath();
  ctx.arc(348, 43, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a10';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('C', 348, 48);
  ctx.fillStyle = '#fff8e7';
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(String(world.coins), 370, 51);
  // Season calendar.
  const season = seasonName(world.calendar);
  ctx.fillStyle = '#fff8e7';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${season} · Day ${world.calendar.dayInSeason}/10`, 660, 40);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  roundRect(ctx, 540, 50, 240, 9, 4);
  ctx.fill();
  const filled = 240 * seasonProgress(world.calendar);
  if (filled > 0) {
    ctx.fillStyle = '#ffd94d';
    roundRect(ctx, 540, 50, filled, 9, 4);
    ctx.fill();
  }
  // Weather.
  ctx.fillStyle = '#d9f0c9';
  ctx.font = `16px ${FONT}`;
  ctx.fillText(weatherLabel(world.calendar.weather), 880, 48);
  // Mute button.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, MUTE_BUTTON.x, MUTE_BUTTON.y, MUTE_BUTTON.w, MUTE_BUTTON.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('♪', MUTE_BUTTON.x + 23, MUTE_BUTTON.y + 32);
  // End Day button.
  ctx.fillStyle = '#e8a91c';
  roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 10);
  ctx.fill();
  ctx.fillStyle = '#3a2c1c';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('END DAY', END_DAY_BUTTON.x + 64, END_DAY_BUTTON.y + 30);
}

/** The right panel: tools, seed shop, harvest tally. */
function drawPanel(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('TOOLS  (keys 1-2-3)', PANEL.x + 16, PANEL.y + 28);
  const toolLabels = { plant: 'Plant', water: 'Water', harvest: 'Harvest' };
  for (const btn of TOOL_BUTTONS) {
    const active = world.tool === btn.tool;
    ctx.fillStyle = active ? '#2f6b2a' : '#efe3c8';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#1e4d1c' : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = active ? '#fff8e7' : PALETTE.ink;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(toolLabels[btn.tool], btn.x + btn.w / 2, btn.y + 31);
  }
  const crop = cropById(world.selectedCrop);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Planting: ${crop.name} — ${crop.blurb}`, PANEL.x + 16, PANEL.y + 222);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('SEED SHOP  (click to pick · BUY for more)', PANEL.x + 16, PANEL.y + 262);
  CROP_ORDER.forEach((id, row) => {
    const c = cropById(id);
    const y = PANEL.y + 296 + row * 62;
    const picked = world.selectedCrop === id;
    if (picked) {
      ctx.fillStyle = '#e6f3d8';
      roundRect(ctx, PANEL.x + 8, y - 6, PANEL.w - 16, 56, 10);
      ctx.fill();
    }
    ctx.fillStyle = c.fruit;
    ellipse(ctx, PANEL.x + 34, y + 20, 11, 11);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(c.name, PANEL.x + 54, y + 18);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`${c.growDays}d · sells ${c.sellPrice} · loves ${c.favourite}`, PANEL.x + 54, y + 38);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`x${world.seeds[id] ?? 0}`, PANEL.x + PANEL.w - 108, y + 26);
    const buy = buyButtonRect(row);
    const afford = world.coins >= c.seedPrice;
    ctx.fillStyle = afford ? '#e8a91c' : '#cbb98f';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 8);
    ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`BUY ${c.seedPrice}`, buy.x + buy.w / 2, buy.y + 24);
  });
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST', PANEL.x + 16, PANEL.y + 556);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  const parts = CROP_ORDER.filter((id) => (world.harvested[id] ?? 0) > 0)
    .map((id) => `${cropById(id).name} x${world.harvested[id]}`);
  const tallyLines = [];
  if (parts.length === 0) {
    tallyLines.push('Nothing harvested yet — plant, water, wait.');
  } else {
    let line = '';
    for (const part of parts) {
      const next = line === '' ? part : `${line}  ·  ${part}`;
      if (ctx.measureText(next).width > PANEL.w - 32 && line !== '') {
        tallyLines.push(line);
        line = part;
      } else {
        line = next;
      }
    }
    if (line !== '') tallyLines.push(line);
  }
  tallyLines.forEach((line, i) => {
    ctx.fillText(line, PANEL.x + 16, PANEL.y + 582 + i * 21);
  });
  const tallyBottom = PANEL.y + 582 + tallyLines.length * 21;
  ctx.fillText(`Harvested: ${totalHarvested(world)} crops · Earned: ${world.earned} coins`, PANEL.x + 16, tallyBottom + 6);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('Tip: water every day. Rain waters for free.', PANEL.x + 16, tallyBottom + 28);
}

/** The tool in hand, drawn at the mouse: trowel, can or basket. */
function drawCursor(ctx, world) {
  const m = world.mouse;
  if (!m.inside) return;
  ctx.save();
  ctx.translate(m.x, m.y);
  if (world.tool === TOOLS.WATER) {
    ctx.fillStyle = '#3f8fd2';
    roundRect(ctx, -16, -12, 30, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#2f6fa8';
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.lineTo(34, 4);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4fb3e8';
    ellipse(ctx, 38, 8, 3, 3);
    ellipse(ctx, 42, 14, 3, 3);
    ellipse(ctx, 34, 16, 3, 3);
  } else if (world.tool === TOOLS.HARVEST) {
    ctx.strokeStyle = '#8a5f3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, 16, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#a9805a';
    roundRect(ctx, -18, 0, 36, 16, 6);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#7a7a7a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.lineTo(10, 8);
    ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath();
    ctx.moveTo(8, 4);
    ctx.lineTo(20, 16);
    ctx.lineTo(12, 20);
    ctx.lineTo(2, 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Droplets, leaves and sparkles drifting through the air. */
function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.colour;
    if (p.shape === 'drop') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'leaf') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.5, p.x * 0.05, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.size);
      ctx.lineTo(p.x + p.size * 0.4, p.y - p.size * 0.4);
      ctx.lineTo(p.x + p.size, p.y);
      ctx.lineTo(p.x + p.size * 0.4, p.y + p.size * 0.4);
      ctx.lineTo(p.x, p.y + p.size);
      ctx.lineTo(p.x - p.size * 0.4, p.y + p.size * 0.4);
      ctx.lineTo(p.x - p.size, p.y);
      ctx.lineTo(p.x - p.size * 0.4, p.y - p.size * 0.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The day-end card: what the night did, over a dimmed garden. */
function drawDayEnd(ctx, world) {
  const card = world.dayEnd;
  if (!card) return;
  ctx.fillStyle = 'rgba(20,28,16,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 390, 260, 500, 250, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${world.calendar.totalDays} — ${weatherLabel(card.weather)}`, 640, 312);
  ctx.font = `18px ${FONT}`;
  card.lines.forEach((line, i) => {
    ctx.fillText(line, 640, 356 + i * 30);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Click anywhere to keep gardening', 640, 356 + card.lines.length * 30 + 18);
}

/** A short toast at the bottom of the garden. */
function drawToast(ctx, world) {
  if (world.toastTime <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.toastTime);
  ctx.fillStyle = PALETTE.toast;
  const w = 420;
  roundRect(ctx, (FIELD.width - w) / 2, 700, w, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(world.toast, FIELD.width / 2, 726);
  ctx.restore();
}

/** Season dressing: drifting leaves, petals, snow or sun rays. */
function drawSeasonDressing(ctx, world, now) {
  const season = seasonName(world.calendar);
  ctx.save();
  if (season === 'Autumn') {
    ctx.fillStyle = '#d98a3f';
    for (let i = 0; i < 10; i += 1) {
      const x = ((i * 137 + now * 22) % 1300) - 10;
      const y = 90 + ((i * 89 + now * 34) % 620);
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 4, Math.sin(now + i) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 14; i += 1) {
      const x = ((i * 173 + now * 14) % 1300) - 10;
      const y = 90 + ((i * 113 + now * 26) % 620);
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season === 'Spring') {
    ctx.fillStyle = 'rgba(242,167,195,0.8)';
    for (let i = 0; i < 8; i += 1) {
      const x = ((i * 211 + now * 18) % 1300) - 10;
      const y = 90 + ((i * 97 + now * 20) % 620);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Make a renderer for a canvas. `draw(world, now)` paints one frame. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(world, now) {
      const season = seasonName(world.calendar);
      const sky = PALETTE.seasonSky[season];
      const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
      grad.addColorStop(0, sky[0]);
      grad.addColorStop(1, sky[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      // Grass.
      ctx.fillStyle = PALETTE.seasonGrass[season];
      ctx.fillRect(0, 84, FIELD.width, FIELD.height - 84);
      ctx.fillStyle = PALETTE.grassDark;
      for (let i = 0; i < 40; i += 1) {
        const x = (i * 97) % FIELD.width;
        const y = 700 + ((i * 53) % 90);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 4, y - 10);
        ctx.lineTo(x + 8, y);
        ctx.fill();
      }
      // Fence along the back of the beds.
      ctx.fillStyle = PALETTE.fence;
      for (let x = 20; x < 880; x += 44) ctx.fillRect(x, 84, 8, 26);
      ctx.fillRect(16, 92, 868, 6);
      drawSeasonDressing(ctx, world, now);
      for (let i = 0; i < world.beds.length; i += 1) drawBed(ctx, world, i, now);
      drawPanel(ctx, world);
      drawTopBar(ctx, world);
      drawParticles(ctx, world);
      // Bottom hint.
      ctx.fillStyle = 'rgba(58,44,28,0.85)';
      roundRect(ctx, 28, 726, 852, 40, 12);
      ctx.fill();
      ctx.fillStyle = '#fff8e7';
      ctx.font = `15px ${FONT}`;
      ctx.textAlign = 'left';
      const hints = {
        plant: 'Click an empty bed to plant the picked seed. Click a seed in the shop to pick it.',
        water: 'Click a crop to water it — watered crops grow overnight.',
        harvest: 'Click a glowing crop to harvest it for coins.',
      };
      ctx.fillText(hints[world.tool], 44, 751);
      drawCursor(ctx, world);
      drawToast(ctx, world);
      drawDayEnd(ctx, world);
    },
  };
}
