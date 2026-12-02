// The screenshot scenes behind ?shot=garden|watering|harvest|season. Each one
// sets the world to a fixed, hand-built state — real crops at real stages, a
// real calendar, a real inventory — so the frame is what a played garden looks
// like, and the same seed always gives the same frame. No scene is faked with
// paint that the rules could not produce.

import { SEASONS } from './config.js';
import { TOOLS } from './config.js';
import { bedCentre } from './world.js';

/** Plant a crop in a bed at a chosen progress and water level. */
function setBed(world, index, crop, progress, water) {
  const bed = world.beds[index];
  bed.crop = crop;
  bed.progress = progress;
  bed.water = water;
}

/** Put coins, seeds and harvest tallies where the scene needs them. */
function setPocket(world, coins, seeds, harvested, earned) {
  world.coins = coins;
  world.seeds = { ...seeds };
  world.harvested = { ...harvested };
  world.earned = earned;
}

/** Move the calendar to a season and day. */
function setCalendar(world, season, day, totalDays, weather) {
  world.calendar.seasonIndex = SEASONS.indexOf(season);
  world.calendar.dayInSeason = day;
  world.calendar.totalDays = totalDays;
  world.calendar.weather = weather;
}

/**
 * Stage the named scene on `world` and return the cursor the shot should show
 * (a watering can over a bed, or none) plus a toast line, if the scene has one.
 */
export function stageShot(name, world) {
  // Start from a clean garden every time.
  for (const bed of world.beds) {
    bed.crop = null;
    bed.progress = 0;
    bed.water = 0;
    bed.flash = 0;
  }
  world.particles = [];
  world.toast = '';
  world.toastTime = 0;
  world.dayEnd = null;

  if (name === 'watering') {
    // Spring day 3: young crops, can in hand, droplets over one bed.
    setCalendar(world, 'Spring', 3, 3, 'sunny');
    setPocket(world, 26, { sunberry: 2, cloudberry: 1, moonmelon: 0, starcarrot: 0 }, { sunberry: 0, cloudberry: 0, moonmelon: 0, starcarrot: 0 }, 0);
    setBed(world, 0, 'sunberry', 2, 100);
    setBed(world, 1, 'sunberry', 1, 0);
    setBed(world, 2, 'cloudberry', 2, 40);
    setBed(world, 4, 'cloudberry', 1, 0);
    setBed(world, 5, 'sunberry', 0, 0);
    setBed(world, 8, 'moonmelon', 1, 0);
    world.tool = TOOLS.WATER;
    world.selectedCrop = 'sunberry';
    const c = bedCentre(0);
    world.mouse = { x: c.x + 40, y: c.y - 30, inside: true };
    world.hoverBed = 0;
    // Droplets pour from the can's spout, arcing down onto the plant.
    for (let i = 0; i < 12; i += 1) {
      world.particles.push({
        x: c.x + 78 - i * 7,
        y: c.y - 22 + i * 5,
        vx: 0, vy: 120, gravity: 0, life: 1, maxLife: 1, size: 4, colour: '#4fb3e8', shape: 'drop',
      });
    }
    return;
  }

  if (name === 'harvest') {
    // Autumn day 9: several crops ready, basket in hand, coins just earned.
    setCalendar(world, 'Autumn', 9, 29, 'sunny');
    setPocket(world, 148, { sunberry: 1, cloudberry: 0, moonmelon: 2, starcarrot: 1 }, { sunberry: 5, cloudberry: 3, moonmelon: 2, starcarrot: 0 }, 96);
    setBed(world, 0, 'moonmelon', 5, 60);
    setBed(world, 1, 'moonmelon', 5, 80);
    setBed(world, 2, 'sunberry', 3, 40);
    setBed(world, 4, 'cloudberry', 4, 20);
    setBed(world, 5, 'moonmelon', 3, 100);
    setBed(world, 6, 'sunberry', 3, 0);
    setBed(world, 8, 'moonmelon', 5, 60);
    setBed(world, 9, 'starcarrot', 4, 30);
    world.tool = TOOLS.HARVEST;
    world.selectedCrop = 'moonmelon';
    const c = bedCentre(1);
    world.mouse = { x: c.x + 30, y: c.y - 40, inside: true };
    world.hoverBed = 1;
    world.toast = '+30 coins — Moonmelon harvested!';
    world.toastTime = 10;
    for (let i = 0; i < 14; i += 1) {
      world.particles.push({
        x: c.x - 50 + i * 8,
        y: c.y - 40 + (i % 4) * 12,
        vx: 0, vy: 0, gravity: 0, life: 1, maxLife: 1, size: 4, colour: '#ffd94d', shape: 'star',
      });
    }
    return;
  }

  if (name === 'season') {
    // Winter day 2: the garden in snow light, slow Starcarrots under way.
    setCalendar(world, 'Winter', 2, 32, 'cloudy');
    setPocket(world, 74, { sunberry: 0, cloudberry: 1, moonmelon: 0, starcarrot: 3 }, { sunberry: 6, cloudberry: 4, moonmelon: 3, starcarrot: 1 }, 182);
    setBed(world, 0, 'starcarrot', 4, 70);
    setBed(world, 1, 'starcarrot', 3, 100);
    setBed(world, 2, 'starcarrot', 5, 40);
    setBed(world, 4, 'moonmelon', 5, 0);
    setBed(world, 5, 'sunberry', 3, 0);
    setBed(world, 6, 'cloudberry', 4, 60);
    setBed(world, 8, 'starcarrot', 2, 80);
    setBed(world, 9, 'starcarrot', 6, 100);
    world.tool = TOOLS.PLANT;
    world.selectedCrop = 'starcarrot';
    world.mouse = { x: -100, y: -100, inside: false };
    world.hoverBed = -1;
    return;
  }

  // Cover: Summer day 6, a lush garden at every stage at once.
  setCalendar(world, 'Summer', 6, 16, 'sunny');
  setPocket(world, 63, { sunberry: 2, cloudberry: 1, moonmelon: 1, starcarrot: 1 }, { sunberry: 2, cloudberry: 1, moonmelon: 0, starcarrot: 0 }, 32);
  setBed(world, 0, 'sunberry', 3, 100);
  setBed(world, 1, 'cloudberry', 2, 60);
  setBed(world, 2, 'sunberry', 1, 0);
  setBed(world, 3, 'moonmelon', 4, 80);
  setBed(world, 4, 'moonmelon', 5, 100);
  setBed(world, 5, 'cloudberry', 4, 40);
  setBed(world, 6, 'starcarrot', 3, 70);
  setBed(world, 7, 'sunberry', 0, 30);
  setBed(world, 8, 'cloudberry', 1, 0);
  setBed(world, 9, 'moonmelon', 2, 60);
  setBed(world, 10, 'starcarrot', 5, 90);
  setBed(world, 11, 'sunberry', 3, 100);
  world.tool = TOOLS.WATER;
  world.selectedCrop = 'sunberry';
  const c = bedCentre(4);
  world.mouse = { x: c.x + 44, y: c.y - 36, inside: true };
  world.hoverBed = 4;
  // Droplets pour from the can's spout, arcing down onto the plant.
  for (let i = 0; i < 10; i += 1) {
    world.particles.push({
      x: c.x + 82 - i * 7,
      y: c.y - 28 + i * 5,
      vx: 0, vy: 120, gravity: 0, life: 1, maxLife: 1, size: 4, colour: '#4fb3e8', shape: 'drop',
    });
  }
}
