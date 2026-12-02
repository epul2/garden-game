// The four crops of Sprout & Seasons. Each one is a real choice: a fast cheap
// crop that pays little, or a slow dear one that pays a lot — and each has a
// favourite season where a watered day counts double, so what you plant depends
// on what the calendar says.
//
// A crop's growth is counted in watered days. `growDays` watered days bring it
// from seed to ready; a dry day adds nothing. Stages shown on screen:
//   0 seed · 1 sprout · 2 young · 3 grown · 4 ready to harvest

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Grown', 'Ready'];

export const CROPS = {
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    blurb: 'Fast and sunny',
    seedPrice: 5,
    sellPrice: 12,
    growDays: 3,
    favourite: 'Summer',
    leaf: '#3f9e3a',
    stem: '#2f7d2c',
    fruit: '#e83e4f',
    fruitShape: 'berry',
  },
  cloudberry: {
    id: 'cloudberry',
    name: 'Cloudberry',
    blurb: 'Soft spring fruit',
    seedPrice: 8,
    sellPrice: 20,
    growDays: 4,
    favourite: 'Spring',
    leaf: '#58a83e',
    stem: '#3c8a34',
    fruit: '#f2a7c3',
    fruitShape: 'berry',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    blurb: 'Big autumn prize',
    seedPrice: 12,
    sellPrice: 30,
    growDays: 5,
    favourite: 'Autumn',
    leaf: '#2f8f46',
    stem: '#26753a',
    fruit: '#7ec850',
    fruitShape: 'melon',
  },
  starcarrot: {
    id: 'starcarrot',
    name: 'Starcarrot',
    blurb: 'Slow winter gold',
    seedPrice: 20,
    sellPrice: 55,
    growDays: 7,
    favourite: 'Winter',
    leaf: '#4caf50',
    stem: '#388e3c',
    fruit: '#ff8c2f',
    fruitShape: 'carrot',
  },
};

/** The crops in shop order. */
export const CROP_ORDER = ['sunberry', 'cloudberry', 'moonmelon', 'starcarrot'];

/** Look a crop up by id; unknown ids fall back to Sunberry. */
export function cropById(id) {
  return CROPS[id] ?? CROPS.sunberry;
}

/**
 * Which stage a crop shows for `progress` watered days out of `growDays`:
 * ready at the full count, the earlier stages spread evenly before it.
 */
export function stageFor(progress, growDays) {
  if (progress >= growDays) return 4;
  if (progress <= 0) return 0;
  // A third of the way there shows the next stage, so every crop visits
  // sprout, young and grown on its way to ready.
  return 1 + Math.floor((progress / growDays) * 3);
}

/** Growth points one watered day is worth, doubled in the favourite season. */
export function growthForDay(crop, seasonName) {
  return seasonName === crop.favourite ? 2 : 1;
}
