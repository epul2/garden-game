// Every tuning number, colour and layout constant for Sprout & Seasons, in one
// place. The garden is a fixed 1280x800 logical field; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

// Garden beds: 4 columns x 3 rows of soil plots, the hero of the screen.
export const BEDS = {
  cols: 4,
  rows: 3,
  x: 28,
  y: 96,
  w: 196,
  h: 196,
  gapX: 16,
  gapY: 16,
};

// Right-hand panel: tools, seed shop, harvest tally.
export const PANEL = { x: 908, y: 96, w: 344, h: 664 };

// A season lasts this many days; the calendar shows day X of 10.
export const SEASON_DAYS = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

// Coins the gardener starts with, and the seeds already in the pocket.
export const START_COINS = 40;
export const START_SEEDS = { sunberry: 3, cloudberry: 2, moonmelon: 1, starcarrot: 0 };

// Tools the player can hold: plant with the trowel, water with the can,
// harvest with the basket. Keys 1/2/3 switch, E ends the day, M mutes.
export const TOOLS = { PLANT: 'plant', WATER: 'water', HARVEST: 'harvest' };

// Soil moisture: watering fills a bed to 100; each night it dries by this much.
// A bed only feeds its crop while it still holds water at day's end.
export const WATER_FULL = 100;
export const WATER_DRY_PER_DAY = 55;

// Weather odds rolled at each day's end: rain waters every bed for free.
export const WEATHER = { SUNNY: 'sunny', RAINY: 'rainy', CLOUDY: 'cloudy' };
export const WEATHER_ODDS = { sunny: 0.6, rainy: 0.25, cloudy: 0.15 };

// How long the day-end card stays on screen, in seconds.
export const DAY_END_SECONDS = 1.6;

// Sway and sparkle: plants lean with the wind, water and harvest burst.
export const SWAY_SPEED = 1.6;
export const PARTICLE_MAX = 220;

export const PALETTE = {
  // Sky and grass shift with the season; these are the Spring defaults.
  skyTop: '#8ec9ee',
  skyBottom: '#d9f0c9',
  grass: '#7fbf5a',
  grassDark: '#6aa84c',
  fence: '#a9805a',
  soilDry: '#8a5f3c',
  soilWet: '#5d3f27',
  soilEdge: '#6e4a2d',
  panel: '#fff8e7',
  panelEdge: '#d9c39a',
  ink: '#3a2c1c',
  muted: '#8a7a63',
  gold: '#e8a91c',
  water: '#4fb3e8',
  toast: '#2f6b2a',
  // Season tints, applied over the field.
  seasonSky: {
    Spring: ['#8ec9ee', '#d9f0c9'],
    Summer: ['#6db9f2', '#ffe9a8'],
    Autumn: ['#e8a06a', '#f7d9a8'],
    Winter: ['#a8c4d8', '#eef3f6'],
  },
  seasonGrass: { Spring: '#7fbf5a', Summer: '#5da83f', Autumn: '#c98f3f', Winter: '#b9c4a8' },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-and-seasons.best';
