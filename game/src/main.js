// Boot and the one loop: input is read every frame, particles and flashes
// advance in real time, and the renderer paints what is there. The garden has
// no fail state — it grows, earns and turns with the seasons until the player
// stops.
//
// ?seed=N fixes the weather rolls. ?shot=garden|watering|harvest|season (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, FIELD } from './config.js';
import { createRandom } from './random.js';
import { createWorld, stepFx, totalHarvested } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best harvest lasts this visit.
  }
}

/** Announce a line for screen readers. */
function announce(message) {
  status.textContent = message;
}

/** Stage a screenshot scene, paint it, and flag it ready. */
function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** The live game: read input, age the effects, paint every frame. */
function runGame() {
  const input = createInput(canvas, world, audio);
  let best = readBest();
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    const actions = input.poll();
    if (actions & 1) announce('Seed planted.');
    else if (actions & 2) announce('Watered.');
    else if (actions & 4) {
      announce(world.toast);
      const total = totalHarvested(world);
      if (total > best) {
        best = total;
        saveBest(best);
      }
    } else if (actions & 8) {
      announce(`Day ${world.calendar.totalDays}. ${world.dayEnd ? world.dayEnd.lines.join(' ') : ''}`);
    } else if (actions & 16) announce('Seed bought.');
    else if (actions & 32) announce('Not enough coins.');
    stepFx(world, dt);
    renderer.draw(world, now / 1000);
  }

  announce('Sprout and Seasons. Pick a seed, plant it, water it, harvest it. Press E to end the day.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
