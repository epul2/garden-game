// Mouse and keyboard for the garden: clicks land on beds, shop rows and
// buttons; keys switch tools and end the day. Coordinates are translated from
// the page into the 1280x800 field, so clicks work at any window size.

import { TOOLS } from './config.js';
import { CROP_ORDER } from './plants.js';
import { bedAt, buySeed, endDay, shopRowAt, useToolOn } from './world.js';
import { END_DAY_BUTTON, MUTE_BUTTON, TOOL_BUTTONS, buyButtonRect } from './render.js';

export const ACTION_NONE = 0;
export const ACTION_PLANTED = 1;
export const ACTION_WATERED = 2;
export const ACTION_HARVESTED = 4;
export const ACTION_DAY_ENDED = 8;
export const ACTION_BOUGHT = 16;
export const ACTION_DENIED = 32;

/** Wire a canvas to a world. Returns { poll(dt), dismissDayEnd() }. */
export function createInput(canvas, world, audio) {
  let pending = ACTION_NONE;
  let dayEndDismissed = false;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }

  function inRect(rect, x, y) {
    return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
  }

  function clickAt(x, y) {
    audio.unlock();
    // A day-end card eats the click that dismisses it.
    if (world.dayEnd) {
      world.dayEnd = null;
      dayEndDismissed = true;
      return;
    }
    if (inRect(END_DAY_BUTTON, x, y)) {
      pending |= endDay(world) ? ACTION_DAY_ENDED : ACTION_NONE;
      audio.dayEnd();
      return;
    }
    if (inRect(MUTE_BUTTON, x, y)) {
      audio.toggleMute();
      return;
    }
    for (const btn of TOOL_BUTTONS) {
      if (inRect(btn, x, y)) {
        world.tool = btn.tool;
        return;
      }
    }
    for (let row = 0; row < CROP_ORDER.length; row += 1) {
      if (inRect(buyButtonRect(row), x, y)) {
        if (buySeed(world, CROP_ORDER[row])) {
          pending |= ACTION_BOUGHT;
          audio.buy();
        } else {
          pending |= ACTION_DENIED;
          audio.denied();
        }
        return;
      }
    }
    const shopRow = shopRowAt(x, y);
    if (shopRow >= 0) {
      world.selectedCrop = CROP_ORDER[shopRow];
      world.tool = TOOLS.PLANT;
      return;
    }
    const bed = bedAt(world, x, y);
    if (bed >= 0) {
      const events = useToolOn(world, bed);
      if (events === 1) {
        pending |= ACTION_PLANTED;
        audio.plant();
      } else if (events === 2) {
        pending |= ACTION_WATERED;
        audio.water();
      } else if (events === 4) {
        pending |= ACTION_HARVESTED;
        audio.harvest();
      } else if (events === 16) {
        pending |= ACTION_DENIED;
        audio.denied();
        world.toast = 'No seeds of that crop — buy some first!';
        world.toastTime = 2.0;
      }
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    clickAt(p.x, p.y);
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    world.mouse.x = p.x;
    world.mouse.y = p.y;
    world.mouse.inside = true;
    world.hoverBed = bedAt(world, p.x, p.y);
  });

  canvas.addEventListener('pointerleave', () => {
    world.mouse.inside = false;
    world.hoverBed = -1;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    audio.unlock();
    if (event.key === '1') world.tool = TOOLS.PLANT;
    else if (event.key === '2') world.tool = TOOLS.WATER;
    else if (event.key === '3') world.tool = TOOLS.HARVEST;
    else if (event.key === 'e' || event.key === 'E' || event.key === 'Enter') {
      if (world.dayEnd) {
        world.dayEnd = null;
        dayEndDismissed = true;
      } else {
        pending |= endDay(world) ? ACTION_DAY_ENDED : ACTION_NONE;
        audio.dayEnd();
      }
    } else if (event.key === 'm' || event.key === 'M') {
      audio.toggleMute();
    }
  });

  return {
    /** Actions since the last poll, for the main loop's announcements. */
    poll() {
      const actions = pending;
      pending = ACTION_NONE;
      return actions;
    },
    /** True when the last click dismissed the day-end card. */
    get dismissedDayEnd() {
      const value = dayEndDismissed;
      dayEndDismissed = false;
      return value;
    },
  };
}
