// Boot and the one loop: input is read every frame, the garden advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between five screens:
// title, play, paused, win and game over, with the seed shop as an overlay on play.
//
// ?seed=N fixes the weather rolls. ?shot=overview|watering|shop|harvest (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, GARDENER, GOAL_COINS, STEP } from './config.js';
import { CROPS } from './crops.js';
import { createRandom } from './random.js';
import {
  createGarden, EVENT_DAY_END, EVENT_DIED, EVENT_HARVESTED, EVENT_PLANTED,
  EVENT_RAIN, EVENT_SEASON, EVENT_WATERED, EVENT_WILTED,
} from './garden.js';
import { createGardener, plotAtPoint, plotCentre } from './player.js';
import {
  ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, ACTION_SHOP,
  ACTION_SLEEP, ACTION_USE, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  HARVEST_PANEL, POND, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  SCREEN_WIN, SEED_SLOTS, SHOP_CLOSE, SHOP_ROWS, SHOP_SELL,
  createRenderer,
} from './render.js';
import { stageShot, stageTitleGarden } from './shots.js';

const MAX_FRAME = 0.25;
const SHOT_TIME = 1.234; // fixed clock for screenshots, so sway and rain never differ

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const gardener = createGardener();
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden, gardener.gardener);
  let painted = 0;
  function paint() {
    renderer.draw(garden, gardener.gardener, scene.screen, scene.best, scene.shopOpen, null, SHOT_TIME);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, onClick);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let shopOpen = false;
  let won = false;
  let toast = null;
  let accumulator = 0;
  let last = performance.now();
  let clock = 0; // seconds since boot, for sway and rain

  stageTitleGarden(garden);

  // A small debug handle for play-testing: the live garden and gardener, and the
  // screen the game is on. It changes nothing about the game itself.
  window.__sunnybrook = {
    garden,
    gardener,
    screen: () => screen,
    shopOpen: () => shopOpen,
  };

  function announce(message) {
    status.textContent = message;
  }

  function showToast(message) {
    toast = { text: message, at: clock };
  }

  /** The plot nearest the gardener, when it is close enough to work on. */
  function nearestPlot() {
    let nearest = null;
    let nearestDistance = Infinity;
    for (const plot of garden.state.plots) {
      const centre = plotCentre(plot.row, plot.col);
      const distance = Math.hypot(centre.x - gardener.gardener.x, centre.y - gardener.gardener.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = plot;
      }
    }
    return nearestDistance <= GARDENER.reach ? nearest : null;
  }

  function nearPond() {
    const g = gardener.gardener;
    return Math.hypot(g.x - POND.x, g.y - POND.y) < 110;
  }

  /** What the tool does to one plot, with its sound and message. */
  function usePlot(plot) {
    if (!plot) {
      if (nearPond()) {
        garden.refillCan();
        audio.water();
        showToast('Can refilled at the pond — 6 water');
        return;
      }
      showToast('Walk up to a bed to work on it');
      return;
    }
    const before = garden.state.harvestedTotal;
    const events = garden.usePlot(plot);
    if (events & EVENT_HARVESTED) {
      audio.harvest();
      const gained = garden.state.harvestedTotal - before;
      showToast(`Harvested ${gained} crops — press V to sell`);
      announce(`Harvested ${gained} crops.`);
    } else if (events & EVENT_WATERED) {
      audio.water();
      gardener.startWatering(plot);
    } else if (events & EVENT_PLANTED) {
      audio.plant();
      const plant = plot.plant;
      if (plant.cropId) showToast(`Planted ${plant.cropId} — keep it watered!`);
      else if (plot.tilled) showToast('Soil tilled — ready for seeds');
      else showToast('Cleared the dead plant');
    } else {
      audio.error();
      const plant = plot.plant;
      if (plant.cropId && plant.progress < 1) {
        if (garden.state.waterLeft <= 0) showToast('The can is empty — refill at the pond');
        else if (plot.moisture >= 1) showToast('This soil is already soaked');
        else showToast('Nothing to do here yet');
      } else if (plant.cropId === null && plot.tilled) {
        showToast(`No ${garden.state.selectedSeed} seeds left — buy more (B)`);
      }
    }
  }

  /** Close the day: growth, weather, seasons, and the festival's judgement. */
  function closeDay(events) {
    if (events & EVENT_RAIN) showToast('Rain soaked every bed — free watering!');
    if (events & EVENT_WILTED) showToast('A crop wilted — water it today!');
    if (events & EVENT_DIED) showToast('A crop died of thirst… clear the plot and replant');
    if (events & EVENT_SEASON) {
      audio.dayEnd();
      showToast(`A new season begins: ${garden.season()} — new crops pay best now`);
      announce(`Season changed to ${garden.season()}.`);
    } else {
      audio.dayEnd();
    }
    if (garden.seasonOver()) {
      if (garden.state.coins >= GOAL_COINS) {
        won = true;
        screen = SCREEN_WIN;
        audio.win();
        announce('You won the Harvest Festival!');
      } else {
        screen = SCREEN_OVER;
        announce('The season is over.');
      }
      if (garden.state.harvestedTotal > best) {
        best = garden.state.harvestedTotal;
        saveBest(best);
      }
    }
  }

  function startGame() {
    garden.reset();
    gardener.reset();
    shopOpen = false;
    won = false;
    toast = null;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Till a plot, plant a seed, and keep it watered.');
  }

  function sellAll() {
    const earned = garden.sellHarvest();
    if (earned > 0) {
      audio.coin();
      showToast(`Sold the basket for ${earned} coins!`);
      announce(`Sold the harvest for ${earned} coins.`);
      if (!won && garden.state.coins >= GOAL_COINS) {
        won = true;
        screen = SCREEN_WIN;
        audio.win();
        announce('You won the Harvest Festival!');
      }
    } else {
      audio.error();
      showToast('The basket is empty — harvest ripe crops first');
    }
  }

  function buySeed(cropId) {
    if (garden.buySeed(cropId)) {
      audio.coin();
      showToast(`Bought a ${cropId} seed`);
    } else {
      audio.error();
      showToast('Not enough coins — sell your harvest (V)');
    }
  }

  /** Clicks, in fractions of the canvas: shop rows, seed slots, plots, or the pond. */
  function onClick(fx, fy) {
    audio.unlock();
    const view = renderer.view;
    const x = (fx * canvas.width - view.x) / view.scale;
    const y = (fy * canvas.height - view.y) / view.scale;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_WIN) {
      screen = SCREEN_PLAY; // the festival is won — keep gardening as long as you like
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (shopOpen) {
      for (const row of SHOP_ROWS) {
        if (x >= row.x && x <= row.x + row.width && y >= row.y && y <= row.y + row.height) {
          buySeed(row.crop.id);
          return;
        }
      }
      if (x >= SHOP_SELL.x && x <= SHOP_SELL.x + SHOP_SELL.width && y >= SHOP_SELL.y && y <= SHOP_SELL.y + SHOP_SELL.height) {
        sellAll();
        return;
      }
      if (x >= SHOP_CLOSE.x && x <= SHOP_CLOSE.x + SHOP_CLOSE.width && y >= SHOP_CLOSE.y && y <= SHOP_CLOSE.y + SHOP_CLOSE.height) {
        shopOpen = false;
        return;
      }
      return;
    }
    for (const slot of SEED_SLOTS) {
      if (x >= slot.x && x <= slot.x + slot.width && y >= slot.y && y <= slot.y + slot.height) {
        garden.state.selectedSeed = slot.crop.id;
        audio.plant();
        showToast(`${slot.crop.name} seeds selected`);
        return;
      }
    }
    if (x >= HARVEST_PANEL.x && x <= HARVEST_PANEL.x + HARVEST_PANEL.width && y >= HARVEST_PANEL.y && y <= HARVEST_PANEL.y + HARVEST_PANEL.height) {
      sellAll();
      return;
    }
    const plotPos = plotAtPoint(x, y);
    if (plotPos) {
      usePlot(garden.plotAt(plotPos.row, plotPos.col));
      return;
    }
    if (Math.hypot(x - POND.x, y - POND.y) < 70) {
      garden.refillCan();
      audio.water();
      showToast('Can refilled at the pond — 6 water');
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      showToast(muted ? 'Sound off' : 'Sound on');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_WIN) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_PAUSED) {
      // P (or Space) resumes a paused game; nothing else runs while paused.
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_SHOP) {
      shopOpen = !shopOpen;
      audio.plant();
      return;
    }
    if (actions & ACTION_SELL) {
      sellAll();
      return;
    }
    if (actions & ACTION_SLEEP) {
      closeDay(garden.endDay());
      return;
    }
    if (actions & ACTION_USE) usePlot(nearestPlot());
    // Digits 1..6 select a seed: each digit rides one bit of the flags.
    for (let digit = 1; digit <= CROPS.length; digit += 1) {
      if (actions & (1 << (8 + digit))) {
        garden.state.selectedSeed = CROPS[digit - 1].id;
        audio.plant();
        showToast(`${CROPS[digit - 1].name} seeds selected`);
      }
    }
  }

  function step() {
    const events = garden.step(STEP);
    if (events & EVENT_DAY_END) closeDay(events);
    gardener.step(STEP);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += dt;
    handleActions();
    if (screen === SCREEN_TITLE) {
      // The title garden sways gently; nothing grows until play starts.
    } else if (screen === SCREEN_PLAY) {
      const direction = input.direction();
      gardener.move(direction.x, direction.y, dt);
      accumulator += dt;
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(garden, gardener.gardener, screen, best, shopOpen, toast, clock);
  }

  // Leaving the tab pauses a running game rather than letting a day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunnybrook Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
