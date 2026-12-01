// Sunnybrook Garden — every tuning number, colour and layout constant in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** A game day lasts this many real seconds before the player sleeps or it ends itself. */
export const DAY_SECONDS = 90;

/** Days in one season, and seasons in one year. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = DAYS_PER_SEASON * SEASONS.length; // 28

/** The harvest-festival goal: reach this many coins to win the season. */
export const GOAL_COINS = 300;

/** Coins the gardener starts with. */
export const START_COINS = 40;

/** The garden beds: 4 columns by 4 rows of plots, drawn as one fenced field. */
export const PLOTS = { cols: 4, rows: 4 };
export const PLOT = { width: 200, height: 100, gapX: 30, gapY: 30 };
export const GARDEN = { x: 195, y: 84 };

/** Soil moisture: 0 is bone dry, 1 is freshly watered. */
export const SOIL = {
  /** Moisture lost per game day on a dry day. */
  dryPerDay: 0.45,
  /** Growth is multiplied by this when the soil is dry. */
  dryGrowth: 0.05,
  /** A crop left dry for this many whole days wilts. */
  wiltAfterDays: 1,
  /** A wilted crop dies if it stays dry this many more days. */
  diesAfterDays: 1,
};

/** The gardener: speed in logical pixels per second, and interaction reach. */
export const GARDENER = {
  radius: 20,
  speed: 340,
  /** How close the gardener must be to a plot for E / Space to work on it. */
  reach: 150,
  /** Water the can holds; one watering uses one unit. */
  canCapacity: 6,
};

/** Rain waters every plot and skips the day's drying. */
export const WEATHER = {
  /** Chance each new day is rainy (higher in Spring and Autumn). */
  rainChance: { Spring: 0.3, Summer: 0.12, Autumn: 0.28, Winter: 0.2 },
  /** Chance of a cloudy day (no effect but the sky). */
  cloudChance: 0.25,
};

/** Season growth multipliers: crops love their own season and sulk in Winter. */
export const SEASON_GROWTH = { Spring: 1.15, Summer: 1.25, Autumn: 1.0, Winter: 0.55 };

/** A crop sold in its favourite season fetches this multiplier. */
export const SEASON_PRICE_BONUS = 1.5;

export const PALETTE = {
  backdrop: '#2c4a2e',
  skyDay: '#8ec9e8',
  skyDusk: '#f2a65a',
  skyNight: '#1d2b4a',
  grass: '#69a84f',
  grassDark: '#5a9443',
  path: '#d9b380',
  fence: '#8a5a2b',
  wood: '#a06a35',
  soilDry: '#a9743f',
  soilWet: '#6e4526',
  soilRow: '#8a5f36',
  hud: '#23401f',
  hudEdge: '#3f6b34',
  panel: '#fdf6e3',
  panelEdge: '#c9a86a',
  text: '#f4f1de',
  textDark: '#2e2a1e',
  muted: '#b9c4a8',
  coin: '#f2c94c',
  water: '#4fc3f7',
  tomato: '#e5534b',
  carrot: '#f08c1e',
  pumpkin: '#e8862a',
  sunflower: '#f2c94c',
  strawberry: '#e83e6b',
  lettuce: '#7bc043',
  leaf: '#3e8e2f',
  leafLight: '#6fbf4a',
  stem: '#2f7a24',
  wilt: '#a08c5a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'sunnybrook-garden.best';
