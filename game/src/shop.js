// The seed shop and the market stall: the economy's numbers, kept beside the garden so
// the renderer can draw the shop panel and the HUD from the same source of truth. Buying
// spends coins on seeds; selling turns the harvest basket into coins at today's prices,
// with a bonus when a crop is in its season. Nothing here draws anything.

import { CROPS, CROP_BY_ID, sellPriceOf } from './crops.js';

/** One row of the shop: the crop, its price, how many seeds the gardener holds. */
export function shopRows(gardenState, season) {
  return CROPS.map((crop) => ({
    crop,
    price: crop.seedPrice,
    owned: gardenState.seeds[crop.id] ?? 0,
    inSeason: crop.season === season,
  }));
}

/** One row of the market stall: the crop, how many are in the basket, what each pays. */
export function stallRows(gardenState, season) {
  return CROPS.filter((crop) => (gardenState.harvest[crop.id] ?? 0) > 0).map((crop) => ({
    crop,
    count: gardenState.harvest[crop.id],
    unitPrice: sellPriceOf(crop, season),
    total: gardenState.harvest[crop.id] * sellPriceOf(crop, season),
    inSeason: crop.season === season,
  }));
}

/** Coins the whole basket is worth right now. */
export function basketValue(gardenState, season) {
  return stallRows(gardenState, season).reduce((sum, row) => sum + row.total, 0);
}

/** The cheapest seed the gardener can still afford, for the hint line. */
export function affordableTip(gardenState) {
  const affordable = CROPS.filter((crop) => gardenState.coins >= crop.seedPrice);
  if (affordable.length === 0) return 'Sell your harvest (V) to earn coins for seeds.';
  const cheapest = affordable.reduce((a, b) => (a.seedPrice < b.seedPrice ? a : b));
  return `You can afford ${cheapest.name} seeds (${cheapest.seedPrice} coins each).`;
}

/** True when the gardener owns at least one seed of every crop. */
export function ownsEverySeed(gardenState) {
  return CROPS.every((crop) => (gardenState.seeds[crop.id] ?? 0) > 0);
}

export { CROP_BY_ID };
