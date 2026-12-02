// The garden's state and rules: twelve beds, a pocket of seeds and coins, the
// tool in hand, and the particles that make watering and harvesting feel alive.
// Nothing here touches the screen — the renderer reads this state, and the input
// layer calls these actions. Pure enough to run in Node for tests.

import { BEDS, PANEL, START_COINS, START_SEEDS, TOOLS, WATER_DRY_PER_DAY, WATER_FULL } from './config.js';
import { CROP_ORDER, cropById, growthForDay, stageFor } from './plants.js';
import { advanceDay, createCalendar, seasonName } from './seasons.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_DAY_ENDED = 8;
export const EVENT_NO_SEED = 16;
export const EVENT_NO_COINS = 32;

/** One bed: empty soil, or a crop growing in it. */
function emptyBed() {
  return { crop: null, progress: 0, water: 0, flash: 0 };
}

/** A fresh garden: empty beds, starter seeds and coins, trowel in hand. */
export function createWorld(random) {
  const beds = [];
  for (let i = 0; i < BEDS.cols * BEDS.rows; i += 1) beds.push(emptyBed());
  return {
    random,
    beds,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvested: { sunberry: 0, cloudberry: 0, moonmelon: 0, starcarrot: 0 },
    earned: 0,
    tool: TOOLS.PLANT,
    selectedCrop: 'sunberry',
    calendar: createCalendar(),
    particles: [],
    toast: '',
    toastTime: 0,
    dayEnd: null,
    hoverBed: -1,
    mouse: { x: -100, y: -100, inside: false },
  };
}

/** Reset a world to its fresh state (new game, or a staged screenshot). */
export function resetWorld(world) {
  const fresh = createWorld(world.random);
  Object.assign(world, fresh);
}

/** Centre of a bed in field coordinates, for drawing and hit tests. */
export function bedCentre(index) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: BEDS.x + col * (BEDS.w + BEDS.gapX) + BEDS.w / 2,
    y: BEDS.y + row * (BEDS.h + BEDS.gapY) + BEDS.h / 2,
  };
}

/** Which bed (if any) a point in field coordinates falls on. */
export function bedAt(world, x, y) {
  for (let i = 0; i < world.beds.length; i += 1) {
    const col = i % BEDS.cols;
    const row = Math.floor(i / BEDS.cols);
    const bx = BEDS.x + col * (BEDS.w + BEDS.gapX);
    const by = BEDS.y + row * (BEDS.h + BEDS.gapY);
    if (x >= bx && x < bx + BEDS.w && y >= by && y < by + BEDS.h) return i;
  }
  return -1;
}

/** Which shop row (if any) a point falls on, for picking a seed to plant. */
export function shopRowAt(x, y) {
  const listX = PANEL.x + 16;
  const listY = PANEL.y + 296;
  const rowH = 62;
  if (x < listX || x >= listX + PANEL.w - 32 || y < listY) return -1;
  const row = Math.floor((y - listY) / rowH);
  return row >= 0 && row < CROP_ORDER.length ? row : -1;
}

/** Stage a bed shows right now, -1 when it holds nothing. */
export function bedStage(bed) {
  if (!bed.crop) return -1;
  return stageFor(bed.progress, cropById(bed.crop).growDays);
}

/** Is this bed ready to harvest? */
export function bedReady(bed) {
  return bed.crop !== null && bed.progress >= cropById(bed.crop).growDays;
}

/** Buy one seed of a crop; returns false when the pocket cannot pay. */
export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (world.coins < crop.seedPrice) return false;
  world.coins -= crop.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  return true;
}

/** Plant the selected seed in an empty bed. Returns an event flag. */
export function plantIn(world, index) {
  const bed = world.beds[index];
  if (!bed || bed.crop) return EVENT_NONE;
  const cropId = world.selectedCrop;
  if ((world.seeds[cropId] ?? 0) <= 0) return EVENT_NO_SEED;
  world.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.progress = 0;
  bed.water = 30;
  bed.flash = 0.6;
  spawnSprout(world, index);
  return EVENT_PLANTED;
}

/** Water a bed: full moisture, droplets in the air. */
export function waterBed(world, index) {
  const bed = world.beds[index];
  if (!bed || !bed.crop) return EVENT_NONE;
  bed.water = WATER_FULL;
  bed.flash = 0.6;
  spawnDroplets(world, index);
  return EVENT_WATERED;
}

/** Harvest a ready crop: coins in, tally up, bed empty again. */
export function harvestBed(world, index) {
  const bed = world.beds[index];
  if (!bed || !bedReady(bed)) return EVENT_NONE;
  const crop = cropById(bed.crop);
  world.coins += crop.sellPrice;
  world.earned += crop.sellPrice;
  world.harvested[bed.crop] = (world.harvested[bed.crop] ?? 0) + 1;
  world.toast = `+${crop.sellPrice} coins — ${crop.name} harvested!`;
  world.toastTime = 2.2;
  spawnSparkles(world, index, crop.fruit);
  bed.crop = null;
  bed.progress = 0;
  bed.water = 0;
  return EVENT_HARVESTED;
}

/** Apply the tool in hand to a bed. */
export function useToolOn(world, index) {
  if (world.tool === TOOLS.WATER) return waterBed(world, index);
  if (world.tool === TOOLS.HARVEST) return harvestBed(world, index);
  return plantIn(world, index);
}

/**
 * End the day: every watered bed grows (double in its favourite season),
 * soil dries, the weather is rolled — rain waters every bed — and the calendar
 * moves on. Returns the day-end summary for the card.
 */
export function endDay(world) {
  const season = seasonName(world.calendar);
  let grew = 0;
  let ready = 0;
  for (const bed of world.beds) {
    if (bed.crop && bed.water > 0) {
      bed.progress += growthForDay(cropById(bed.crop), season);
      grew += 1;
    }
    // Every bed dries overnight — empty beds too, so rain-wet empty soil
    // does not stay dark forever (review fix, msg 477).
    bed.water = Math.max(0, bed.water - WATER_DRY_PER_DAY);
    if (bed.crop && bedReady(bed)) ready += 1;
  }
  const { seasonChanged, weather } = advanceDay(world.calendar, world.random);
  if (weather === 'rainy') {
    for (const bed of world.beds) bed.water = WATER_FULL;
  }
  const lines = [];
  if (grew > 0) lines.push(`${grew} crop${grew === 1 ? '' : 's'} grew overnight.`);
  if (ready > 0) lines.push(`${ready} ready to harvest!`);
  if (weather === 'rainy') lines.push('Rain watered every bed.');
  if (seasonChanged) lines.push(`${seasonName(world.calendar)} begins.`);
  if (lines.length === 0) lines.push('A quiet night in the garden.');
  world.dayEnd = { lines, time: 0, weather, seasonChanged };
  return EVENT_DAY_ENDED;
}

/** Advance particles, flashes and toasts by dt seconds. */
export function stepFx(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const bed of world.beds) bed.flash = Math.max(0, bed.flash - dt);
  if (world.toastTime > 0) world.toastTime -= dt;
  if (world.dayEnd) {
    world.dayEnd.time += dt;
  }
}

/** A burst of blue droplets over a bed. */
function spawnDroplets(world, index) {
  const c = bedCentre(index);
  for (let i = 0; i < 16; i += 1) {
    world.particles.push({
      x: c.x - 40 + world.random.next() * 80,
      y: c.y - 70 - world.random.next() * 30,
      vx: (world.random.next() - 0.5) * 40,
      vy: 90 + world.random.next() * 90,
      gravity: 160,
      life: 0.7 + world.random.next() * 0.4,
      maxLife: 1.1,
      size: 3 + world.random.next() * 3,
      colour: '#4fb3e8',
      shape: 'drop',
    });
  }
}

/** A puff of green at planting time. */
function spawnSprout(world, index) {
  const c = bedCentre(index);
  for (let i = 0; i < 8; i += 1) {
    world.particles.push({
      x: c.x + (world.random.next() - 0.5) * 60,
      y: c.y + 30 - world.random.next() * 20,
      vx: (world.random.next() - 0.5) * 30,
      vy: -30 - world.random.next() * 40,
      gravity: -20,
      life: 0.6 + world.random.next() * 0.3,
      maxLife: 0.9,
      size: 3 + world.random.next() * 3,
      colour: '#7fbf5a',
      shape: 'leaf',
    });
  }
}

/** Golden sparkles when a crop is harvested. */
function spawnSparkles(world, index, colour) {
  const c = bedCentre(index);
  for (let i = 0; i < 18; i += 1) {
    world.particles.push({
      x: c.x + (world.random.next() - 0.5) * 90,
      y: c.y + (world.random.next() - 0.5) * 60,
      vx: (world.random.next() - 0.5) * 120,
      vy: -40 - world.random.next() * 90,
      gravity: 220,
      life: 0.8 + world.random.next() * 0.4,
      maxLife: 1.2,
      size: 3 + world.random.next() * 4,
      colour,
      shape: 'star',
    });
  }
}

/** Total crops harvested so far, for the best-harvest record. */
export function totalHarvested(world) {
  return Object.values(world.harvested).reduce((a, b) => a + b, 0);
}
