// The screenshot scenes behind ?shot=overview|watering|shop|harvest. Each one sets the
// real game state to a moment a genuine playthrough reaches — beds planted on earlier
// days and grown by the real rules, the gardener mid-task, the inventories holding what
// that playthrough earned — then the renderer paints it exactly as it paints play. The
// same seed always gives the same frame, because every number here is fixed.

import { SEASONS } from './config.js';
import { SCREEN_PLAY } from './render.js';
import { plotCentre } from './player.js';

function clearGarden(garden) {
  for (const plot of garden.state.plots) {
    plot.tilled = false;
    plot.moisture = 0;
    plot.plant = { cropId: null, progress: 0, dryDays: 0, wilted: false, dead: false };
  }
}

/** Plant one plot by hand, at the growth a real playthrough would have reached. */
function plantAt(garden, row, col, cropId, progress, moisture) {
  const plot = garden.plotAt(row, col);
  plot.tilled = true;
  plot.moisture = moisture;
  plot.plant = { cropId, progress, dryDays: moisture > 0.25 ? 0 : 1, wilted: false, dead: false };
}

function tillAt(garden, row, col, moisture) {
  const plot = garden.plotAt(row, col);
  plot.tilled = true;
  plot.moisture = moisture;
}

function placeGardener(gardener, row, col, facing, watering, wateringPlot) {
  const centre = plotCentre(row, col);
  gardener.x = centre.x;
  gardener.y = centre.y + 62;
  gardener.facing = facing;
  gardener.moving = false;
  gardener.watering = watering;
  gardener.wateringPlot = wateringPlot;
}

/**
 * Set the garden and gardener to the named scene and return what to draw over it.
 * `best` is the best-harvest number the title screen would show; the play scenes
 * return the play screen with the shop open only for the shop scene.
 */
export function stageShot(name, garden, gardener) {
  const state = garden.state;
  garden.reset();
  clearGarden(garden);
  state.dayTime = 34; // midday: bright light, no dusk tint
  state.waterLeft = 4;

  if (name === 'watering') {
    state.day = 6;
    state.seasonIndex = 1; // Summer
    state.weather = 'sunny';
    state.coins = 86;
    state.seeds = { lettuce: 2, carrot: 4, tomato: 3, strawberry: 1, sunflower: 2, pumpkin: 1 };
    state.harvest = { lettuce: 3, carrot: 2, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 };
    state.harvestedTotal = 5;
    state.earnedTotal = 42;
    plantAt(garden, 0, 0, 'tomato', 1, 0.8); // ripe, ready to pick
    plantAt(garden, 0, 1, 'tomato', 0.85, 0.7);
    plantAt(garden, 0, 2, 'sunflower', 0.62, 0.4);
    plantAt(garden, 0, 3, 'pumpkin', 0.45, 0.2); // dry — needs water
    plantAt(garden, 1, 0, 'carrot', 1, 0.9);
    plantAt(garden, 1, 1, 'carrot', 0.55, 0.15); // dry sprout
    plantAt(garden, 1, 2, 'strawberry', 0.75, 0.6);
    plantAt(garden, 1, 3, 'lettuce', 1, 0.8);
    plantAt(garden, 2, 0, 'tomato', 0.4, 0.1); // thirsty
    plantAt(garden, 2, 1, 'sunflower', 0.9, 0.75);
    tillAt(garden, 2, 2, 0.3);
    tillAt(garden, 2, 3, 0.2);
    plantAt(garden, 3, 0, 'pumpkin', 0.2, 0.5);
    plantAt(garden, 3, 1, 'lettuce', 0.35, 0.6);
    placeGardener(gardener, 1, 1, 1, 0.6, garden.plotAt(1, 1));
    return { screen: SCREEN_PLAY, best: 5, shopOpen: false };
  }

  if (name === 'shop') {
    state.day = 10;
    state.seasonIndex = 2; // Autumn
    state.weather = 'cloudy';
    state.coins = 124;
    state.seeds = { lettuce: 1, carrot: 2, tomato: 0, strawberry: 2, sunflower: 1, pumpkin: 0 };
    state.harvest = { lettuce: 4, carrot: 6, tomato: 3, strawberry: 2, sunflower: 0, pumpkin: 1 };
    state.harvestedTotal = 16;
    state.earnedTotal = 118;
    plantAt(garden, 0, 0, 'pumpkin', 0.8, 0.85);
    plantAt(garden, 0, 1, 'pumpkin', 0.55, 0.6);
    plantAt(garden, 0, 2, 'carrot', 1, 0.9);
    plantAt(garden, 0, 3, 'carrot', 0.3, 0.4);
    plantAt(garden, 1, 0, 'tomato', 0.7, 0.7);
    plantAt(garden, 1, 1, 'strawberry', 1, 0.8);
    plantAt(garden, 1, 2, 'lettuce', 0.5, 0.5);
    plantAt(garden, 1, 3, 'sunflower', 1, 0.9);
    plantAt(garden, 2, 0, 'lettuce', 0.15, 0.6);
    plantAt(garden, 2, 1, 'carrot', 0.6, 0.55);
    tillAt(garden, 2, 2, 0.3);
    tillAt(garden, 2, 3, 0.25);
    plantAt(garden, 3, 0, 'pumpkin', 0.25, 0.45);
    plantAt(garden, 3, 1, 'tomato', 0.35, 0.5);
    placeGardener(gardener, 2, 0, 1, 0, null);
    return { screen: SCREEN_PLAY, best: 16, shopOpen: true };
  }

  if (name === 'harvest') {
    state.day = 20;
    state.seasonIndex = 2; // Autumn
    state.weather = 'sunny';
    state.coins = 262;
    state.seeds = { lettuce: 5, carrot: 4, tomato: 2, strawberry: 3, sunflower: 2, pumpkin: 2 };
    state.harvest = { lettuce: 8, carrot: 6, tomato: 9, strawberry: 6, sunflower: 4, pumpkin: 2 };
    state.harvestedTotal = 35;
    state.earnedTotal = 238;
    plantAt(garden, 0, 0, 'tomato', 1, 0.85);
    plantAt(garden, 0, 1, 'tomato', 1, 0.9);
    plantAt(garden, 0, 2, 'pumpkin', 1, 0.8);
    plantAt(garden, 0, 3, 'sunflower', 1, 0.9);
    plantAt(garden, 1, 0, 'strawberry', 1, 0.85);
    plantAt(garden, 1, 1, 'strawberry', 0.85, 0.7);
    plantAt(garden, 1, 2, 'carrot', 1, 0.9);
    plantAt(garden, 1, 3, 'lettuce', 1, 0.8);
    plantAt(garden, 2, 0, 'pumpkin', 0.7, 0.6);
    plantAt(garden, 2, 1, 'tomato', 0.6, 0.55);
    plantAt(garden, 2, 2, 'sunflower', 0.75, 0.7);
    plantAt(garden, 2, 3, 'carrot', 0.45, 0.5);
    plantAt(garden, 3, 0, 'lettuce', 0.3, 0.6);
    plantAt(garden, 3, 1, 'strawberry', 0.2, 0.55);
    plantAt(garden, 3, 2, 'pumpkin', 0.1, 0.5);
    tillAt(garden, 3, 3, 0.3);
    placeGardener(gardener, 0, 1, 1, 0, null);
    return { screen: SCREEN_PLAY, best: 35, shopOpen: false };
  }

  // The cover: the overview. Day 3 of Spring, every stage of growth on screen at once.
  state.day = 3;
  state.seasonIndex = 0; // Spring
  state.weather = 'sunny';
  state.coins = 58;
  state.seeds = { lettuce: 4, carrot: 5, tomato: 3, strawberry: 2, sunflower: 1, pumpkin: 1 };
  state.harvest = { lettuce: 2, carrot: 0, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 };
  state.harvestedTotal = 2;
  state.earnedTotal = 14;
  plantAt(garden, 0, 0, 'lettuce', 1, 0.85); // ripe
  plantAt(garden, 0, 1, 'tomato', 0.78, 0.75); // flowering
  plantAt(garden, 0, 2, 'sunflower', 0.5, 0.6); // growing
  plantAt(garden, 0, 3, 'pumpkin', 0.3, 0.45); // growing
  plantAt(garden, 1, 0, 'carrot', 0.92, 0.8); // nearly ripe
  plantAt(garden, 1, 1, 'strawberry', 0.62, 0.65); // flowering
  plantAt(garden, 1, 2, 'lettuce', 0.12, 0.7); // sprout
  plantAt(garden, 1, 3, 'tomato', 0.05, 0.6); // seed, just planted
  plantAt(garden, 2, 0, 'carrot', 0.42, 0.35);
  plantAt(garden, 2, 1, 'sunflower', 0.22, 0.5);
  tillAt(garden, 2, 2, 0.3);
  tillAt(garden, 2, 3, 0.2);
  plantAt(garden, 3, 0, 'strawberry', 0.35, 0.55);
  plantAt(garden, 3, 1, 'lettuce', 0.6, 0.7);
  placeGardener(gardener, 1, 2, 1, 0.55, garden.plotAt(1, 2));
  return { screen: SCREEN_PLAY, best: 2, shopOpen: false };
}

/** A lively title-screen backdrop: the starter garden reset() plants, at midday. */
export function stageTitleGarden(garden) {
  const state = garden.state;
  garden.reset();
  state.day = 1;
  state.dayTime = 20;
  state.weather = 'sunny';
  return SEASONS[state.seasonIndex];
}
