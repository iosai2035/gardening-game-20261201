// The gardener: where they stand, which way they face, and what they are doing with
// the watering can. Movement is free — the gardener walks the paths between the beds —
// and the watering animation is a short timer the renderer reads, so a splash shows
// exactly while the water is falling.

import { FIELD, GARDENER, GARDEN, PLOT, PLOTS } from './config.js';

/** Plot (row, col) to the centre of its soil, in logical pixels. */
export function plotCentre(row, col) {
  return {
    x: GARDEN.x + col * (PLOT.width + PLOT.gapX) + PLOT.width / 2,
    y: GARDEN.y + row * (PLOT.height + PLOT.gapY) + PLOT.height / 2,
  };
}

/** Which plot, if any, contains the logical point (x, y). */
export function plotAtPoint(x, y) {
  for (let row = 0; row < PLOTS.rows; row += 1) {
    for (let col = 0; col < PLOTS.cols; col += 1) {
      const left = GARDEN.x + col * (PLOT.width + PLOT.gapX);
      const top = GARDEN.y + row * (PLOT.height + PLOT.gapY);
      if (x >= left && x <= left + PLOT.width && y >= top && y <= top + PLOT.height) {
        return { row, col };
      }
    }
  }
  return null;
}

export function createGardener() {
  const start = plotCentre(1, 1);
  const gardener = {
    x: start.x,
    y: start.y + PLOT.height / 2 + 46,
    facing: 1, // 1 = right, -1 = left
    moving: false,
    // Seconds left of the watering animation; the can tips while this is above zero.
    watering: 0,
    // The plot being watered, so the droplets fall on the right soil.
    wateringPlot: null,
    // Walk-cycle phase, for the little bob while moving.
    walkPhase: 0,
  };

  function reset() {
    const home = plotCentre(1, 1);
    gardener.x = home.x;
    gardener.y = home.y + PLOT.height / 2 + 46;
    gardener.facing = 1;
    gardener.moving = false;
    gardener.watering = 0;
    gardener.wateringPlot = null;
    gardener.walkPhase = 0;
  }

  /** Move by a unit direction for dt seconds, staying inside the garden paths. */
  function move(dx, dy, dt) {
    const length = Math.hypot(dx, dy);
    if (length === 0) {
      gardener.moving = false;
      return;
    }
    const nx = dx / length;
    const ny = dy / length;
    gardener.x = Math.min(FIELD.width - 40, Math.max(40, gardener.x + nx * GARDENER.speed * dt));
    gardener.y = Math.min(560, Math.max(70, gardener.y + ny * GARDENER.speed * dt));
    if (nx !== 0) gardener.facing = nx > 0 ? 1 : -1;
    gardener.moving = true;
    gardener.walkPhase += dt * 11;
  }

  /** Start the watering animation on a plot; it lasts just under a second. */
  function startWatering(plot) {
    gardener.watering = 0.85;
    gardener.wateringPlot = plot;
  }

  function step(dt) {
    if (gardener.watering > 0) {
      gardener.watering = Math.max(0, gardener.watering - dt);
      if (gardener.watering === 0) gardener.wateringPlot = null;
    }
  }

  return { gardener, reset, move, startWatering, step };
}
