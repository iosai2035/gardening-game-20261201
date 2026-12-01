// The seed catalogue: every crop the gardener can grow, as data. A crop is a small
// decision — fast cheap lettuce against slow rich pumpkin, a Spring strawberry against a
// Summer tomato — and each one is drawn differently at every stage, so a bed reads at a
// glance. Nothing here knows about the canvas; render.js turns these numbers into plants.

/** Growth stages, shared by every crop: seed, sprout, growing, flowering, ripe. */
export const STAGES = ['Seed', 'Sprout', 'Growing', 'Flowering', 'Ripe'];
export const STAGE_COUNT = STAGES.length;

/**
 * One crop definition:
 *  id: short key; name: shown in the shop and inventory; icon: the emoji-free glyph the
 *  HUD draws next to the name (a single letter keeps the interface language-free).
 *  seedPrice / sellPrice: coins. growDays: days from planting to ripe when watered.
 *  yield: how many fruits one harvest gives. season: the season that pays the bonus.
 *  height: the plant's full height in pixels at the ripe stage, for the renderer.
 *  fruit / leaf / flower: the colours that make this crop recognisable at every stage.
 *  regrows: when true, harvesting leaves the plant at the Flowering stage to fruit again.
 */
export const CROPS = [
  {
    id: 'lettuce', name: 'Lettuce', icon: 'L',
    seedPrice: 2, sellPrice: 7, growDays: 2, yield: 2, season: 'Spring',
    height: 34, fruit: '#7bc043', leaf: '#5da338', flower: '#d8f3b0', regrows: false,
    blurb: 'Fast and cheap — ready in 2 days.',
  },
  {
    id: 'carrot', name: 'Carrot', icon: 'C',
    seedPrice: 3, sellPrice: 8, growDays: 2, yield: 2, season: 'Autumn',
    height: 42, fruit: '#f08c1e', leaf: '#3e8e2f', flower: '#ffffff', regrows: false,
    blurb: 'Sweet roots, quick to the table.',
  },
  {
    id: 'strawberry', name: 'Strawberry', icon: 'S',
    seedPrice: 6, sellPrice: 14, growDays: 3, yield: 3, season: 'Spring',
    height: 40, fruit: '#e83e6b', leaf: '#2f7a24', flower: '#ffffff', regrows: true,
    blurb: 'Keeps fruiting after the first pick.',
  },
  {
    id: 'tomato', name: 'Tomato', icon: 'T',
    seedPrice: 4, sellPrice: 12, growDays: 3, yield: 3, season: 'Summer',
    height: 62, fruit: '#e5534b', leaf: '#3e8e2f', flower: '#f2d13d', regrows: true,
    blurb: 'Climbs high and fruits again and again.',
  },
  {
    id: 'sunflower', name: 'Sunflower', icon: 'F',
    seedPrice: 5, sellPrice: 15, growDays: 4, yield: 2, season: 'Summer',
    height: 78, fruit: '#f2c94c', leaf: '#3e8e2f', flower: '#f2c94c', regrows: false,
    blurb: 'Tall, sunny, and worth the wait.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', icon: 'P',
    seedPrice: 8, sellPrice: 25, growDays: 5, yield: 2, season: 'Autumn',
    height: 52, fruit: '#e8862a', leaf: '#2f7a24', flower: '#f2a65a', regrows: false,
    blurb: 'Slow, heavy, and the best payday.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));

/** The stage a crop shows at `progress` (0..1): seed, sprout, growing, flowering, ripe. */
export function stageAt(progress) {
  const clamped = Math.max(0, Math.min(1, progress));
  return Math.min(STAGE_COUNT - 1, Math.floor(clamped * STAGE_COUNT));
}

/** Coins one fruit of this crop sells for, with the in-season bonus applied. */
export function sellPriceOf(crop, season) {
  return season === crop.season ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

/** Days a crop still needs, from its progress, at the current season's growth speed. */
export function daysLeft(crop, progress, seasonGrowth) {
  if (progress >= 1) return 0;
  return Math.max(0.1, ((1 - progress) * crop.growDays) / seasonGrowth);
}
