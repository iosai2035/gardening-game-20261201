// The garden itself: the plots, the soil, the crops growing in them, and the farm clock
// (day, season, weather). No drawing and no browser in here — step() advances one fixed
// step and returns what happened as bit flags, so the caller can react and play sounds
// without the garden knowing about screens. The rules are the game:
//  - a crop only grows while its soil is wet; dry soil stalls it
//  - a crop left dry a whole day wilts, and dies if it stays dry another day
//  - rain soaks every plot; Winter slows everything down
//  - each season pays a bonus on its own crop, so what to plant is a real choice

import {
  DAY_SECONDS, DAYS_PER_SEASON, GARDENER, PLOTS, SEASONS, SEASON_DAYS,
  SEASON_GROWTH, SOIL, WEATHER,
} from './config.js';
import { CROP_BY_ID, sellPriceOf } from './crops.js';
import { pick } from './random.js';

export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_DAY_END = 8;
export const EVENT_SEASON = 16;
export const EVENT_WILTED = 32;
export const EVENT_DIED = 64;
export const EVENT_RAIN = 128;

/** A plot's soil: 0 = untilled grass, 1 = tilled and ready. Tilling is free and instant. */
export const SOIL_GRASS = 0;
export const SOIL_TILLED = 1;

/** A plot's plant: crop id, growth 0..1, days dry in a row, wilted or dead. */
function emptyPlant() {
  return { cropId: null, progress: 0, dryDays: 0, wilted: false, dead: false };
}

export function createGarden(random) {
  const plots = [];
  for (let row = 0; row < PLOTS.rows; row += 1) {
    for (let col = 0; col < PLOTS.cols; col += 1) {
      plots.push({
        row, col,
        tilled: false,
        moisture: 0,
        plant: emptyPlant(),
        // A little wobble so plants in a plot do not stand in a perfect line.
        lean: (random() - 0.5) * 10,
      });
    }
  }

  const state = {
    plots,
    day: 1,
    dayTime: 0, // seconds into the current day, 0..DAY_SECONDS
    weather: 'sunny', // sunny | cloudy | rainy
    coins: 40,
    seeds: { lettuce: 3, carrot: 3, tomato: 2, strawberry: 0, sunflower: 0, pumpkin: 0 },
    harvest: { lettuce: 0, carrot: 0, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 },
    harvestedTotal: 0,
    earnedTotal: 0,
    waterLeft: GARDENER.canCapacity,
    selectedSeed: 'tomato',
    seasonIndex: 0,
  };

  function season() {
    return SEASONS[state.seasonIndex];
  }

  function seasonGrowth() {
    return SEASON_GROWTH[season()];
  }

  function plotAt(row, col) {
    if (row < 0 || row >= PLOTS.rows || col < 0 || col >= PLOTS.cols) return null;
    return plots[row * PLOTS.cols + col];
  }

  /** The day's weather, rolled at dawn: rain is likelier in Spring and Autumn. */
  function rollWeather() {
    const rainChance = WEATHER.rainChance[season()];
    const roll = random();
    if (roll < rainChance) return 'rainy';
    if (roll < rainChance + WEATHER.cloudChance) return 'cloudy';
    return 'sunny';
  }

  function reset() {
    for (const plot of plots) {
      plot.tilled = false;
      plot.moisture = 0;
      plot.plant = emptyPlant();
    }
    // A neighbour left a half-grown starter garden: the player has crops to tend from
    // the first minute, and the title screen shows a living garden, not bare grass.
    const starter = [
      [0, 0, 'lettuce', 0.55, 0.7], [0, 1, 'tomato', 0.4, 0.65],
      [0, 2, 'carrot', 0.8, 0.75], [1, 0, 'sunflower', 0.3, 0.6],
      [1, 1, 'strawberry', 0.5, 0.7], [2, 2, 'pumpkin', 0.2, 0.5],
    ];
    for (const [row, col, cropId, progress, moisture] of starter) {
      const plot = plotAt(row, col);
      plot.tilled = true;
      plot.moisture = moisture;
      plot.plant = { cropId, progress, dryDays: 0, wilted: false, dead: false };
    }
    for (const [row, col] of [[0, 3], [1, 2], [1, 3], [2, 0], [2, 1], [3, 0]]) {
      const plot = plotAt(row, col);
      plot.tilled = true;
      plot.moisture = 0.3;
    }
    state.day = 1;
    state.dayTime = 0;
    state.weather = 'sunny';
    state.coins = 40;
    state.seeds = { lettuce: 3, carrot: 3, tomato: 2, strawberry: 0, sunflower: 0, pumpkin: 0 };
    state.harvest = { lettuce: 0, carrot: 0, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 };
    state.harvestedTotal = 0;
    state.earnedTotal = 0;
    state.waterLeft = GARDENER.canCapacity;
    state.selectedSeed = 'tomato';
    state.seasonIndex = 0;
  }

  /**
   * Use the tool in hand on a plot: till grass, plant the selected seed, water a planted
   * crop, or harvest a ripe one. Returns the events that happened, and the caller plays
   * the matching sound. Watering needs water in the can; planting needs a seed.
   */
  function usePlot(plot) {
    if (!plot) return 0;
    let events = 0;
    const plant = plot.plant;
    if (!plot.tilled) {
      plot.tilled = true;
      plot.moisture = 0.25;
      return EVENT_PLANTED;
    }
    if (plant.cropId === null) {
      const seedId = state.selectedSeed;
      if ((state.seeds[seedId] ?? 0) <= 0) return 0;
      state.seeds[seedId] -= 1;
      plant.cropId = seedId;
      plant.progress = 0;
      plant.dryDays = 0;
      plant.wilted = false;
      plant.dead = false;
      return EVENT_PLANTED;
    }
    if (plant.dead) {
      plot.plant = emptyPlant();
      return EVENT_PLANTED;
    }
    if (plant.progress >= 1) {
      const crop = CROP_BY_ID[plant.cropId];
      state.harvest[plant.cropId] += crop.yield;
      state.harvestedTotal += crop.yield;
      if (crop.regrows) {
        plant.progress = 0.6; // back to flowering: it fruits again
        plant.dryDays = 0;
        plant.wilted = false;
      } else {
        plot.plant = emptyPlant();
      }
      return EVENT_HARVESTED;
    }
    if (state.waterLeft > 0 && plot.moisture < 1) {
      state.waterLeft -= 1;
      plot.moisture = 1;
      plant.dryDays = 0;
      plant.wilted = false;
      return EVENT_WATERED;
    }
    return events;
  }

  /** Refill the watering can at the pond: free, instant, and always there. */
  function refillCan() {
    state.waterLeft = GARDENER.canCapacity;
  }

  /** Buy one seed of a crop; false when the gardener cannot afford it. */
  function buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (!crop || state.coins < crop.seedPrice) return false;
    state.coins -= crop.seedPrice;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    return true;
  }

  /** Sell the whole harvest basket at today's prices; returns the coins earned. */
  function sellHarvest() {
    let earned = 0;
    for (const cropId of Object.keys(state.harvest)) {
      const count = state.harvest[cropId];
      if (count <= 0) continue;
      earned += count * sellPriceOf(CROP_BY_ID[cropId], season());
      state.harvest[cropId] = 0;
    }
    state.coins += earned;
    state.earnedTotal += earned;
    return earned;
  }

  /** How many coins the current harvest basket would fetch right now. */
  function harvestValue() {
    let value = 0;
    for (const cropId of Object.keys(state.harvest)) {
      value += state.harvest[cropId] * sellPriceOf(CROP_BY_ID[cropId], season());
    }
    return value;
  }

  /**
   * Close the day: crops grow by the day's moisture, soil dries, wilt and death are
   * checked, the season may turn, and tomorrow's weather is rolled. Rain soaks the beds
   * before growth is counted, so a rainy day is a free watering for the whole garden.
   */
  function endDay() {
    let events = EVENT_DAY_END;
    const raining = state.weather === 'rainy';
    if (raining) events |= EVENT_RAIN;
    for (const plot of plots) {
      const plant = plot.plant;
      if (!plot.tilled || plant.cropId === null || plant.dead) {
        if (plot.tilled) plot.moisture = raining ? 1 : Math.max(0, plot.moisture - SOIL.dryPerDay);
        continue;
      }
      if (raining) plot.moisture = 1;
      const wet = plot.moisture > 0.25;
      const crop = CROP_BY_ID[plant.cropId];
      if (wet) {
        plant.progress = Math.min(1, plant.progress + seasonGrowth() / crop.growDays);
        plant.dryDays = 0;
        plant.wilted = false;
      } else {
        plant.dryDays += 1;
        if (plant.dryDays > SOIL.wiltAfterDays && !plant.wilted) {
          plant.wilted = true;
          events |= EVENT_WILTED;
        } else if (plant.dryDays > SOIL.wiltAfterDays + SOIL.diesAfterDays) {
          plant.dead = true;
          events |= EVENT_DIED;
        }
      }
      plot.moisture = raining ? 1 : Math.max(0, plot.moisture - SOIL.dryPerDay);
    }
    state.day += 1;
    state.dayTime = 0;
    state.waterLeft = GARDENER.canCapacity;
    const seasonIndex = Math.floor((state.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
    if (seasonIndex !== state.seasonIndex) {
      state.seasonIndex = seasonIndex;
      events |= EVENT_SEASON;
    }
    state.weather = rollWeather();
    return events;
  }

  /**
   * One fixed step of the day clock. The day ends by itself when the clock runs out, so
   * a player who never sleeps still sees the garden grow; sleeping (endDay) is the fast
   * way through a day. Returns the day-end events when the clock runs out, else 0.
   */
  function step(dt) {
    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) return endDay();
    return 0;
  }

  /** True when the season is over: day 29 starts a new year, and the festival is judged. */
  function seasonOver() {
    return state.day > SEASON_DAYS;
  }

  return {
    state, season, seasonGrowth, plotAt, reset, usePlot, refillCan,
    buySeed, sellHarvest, harvestValue, endDay, step, seasonOver,
  };
}
