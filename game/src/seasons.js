// The calendar: four seasons of ten days each, and the weather. The season is
// more than a backdrop — each crop grows twice as fast in its favourite season,
// so the calendar is the plan. Weather is rolled at day's end: rain waters every
// bed for free, sun dries them, cloud does nothing.

import { SEASONS, SEASON_DAYS, WEATHER_ODDS } from './config.js';
import { rollWeather } from './random.js';

/** A fresh calendar: Spring, day 1, sunny. */
export function createCalendar() {
  return { seasonIndex: 0, dayInSeason: 1, totalDays: 1, weather: 'sunny' };
}

/** Name of the season the calendar is in. */
export function seasonName(calendar) {
  return SEASONS[calendar.seasonIndex % SEASONS.length];
}

/** Advance one day. Returns { seasonChanged, weather } for the day-end card. */
export function advanceDay(calendar, random) {
  const weather = rollWeather(random, WEATHER_ODDS);
  calendar.weather = weather;
  calendar.totalDays += 1;
  let seasonChanged = false;
  calendar.dayInSeason += 1;
  if (calendar.dayInSeason > SEASON_DAYS) {
    calendar.dayInSeason = 1;
    calendar.seasonIndex = (calendar.seasonIndex + 1) % SEASONS.length;
    seasonChanged = true;
  }
  return { seasonChanged, weather };
}

/** How far through the season the calendar is, 0..1, for the progress bar. */
export function seasonProgress(calendar) {
  return (calendar.dayInSeason - 1) / SEASON_DAYS;
}

/** Plain words for the weather, used by the day-end card and the top bar. */
export function weatherLabel(weather) {
  if (weather === 'rainy') return 'Rain';
  if (weather === 'cloudy') return 'Cloudy';
  return 'Sunny';
}

/** A short line about the new season, for the day-end card. */
export function seasonLine(name) {
  if (name === 'Spring') return 'Spring rain wakes the soil.';
  if (name === 'Summer') return 'Summer sun — Sunberries race ahead.';
  if (name === 'Autumn') return 'Autumn gold — Moonmelons love this.';
  return 'Winter hush — Starcarrots dig deep.';
}
