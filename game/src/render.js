// Drawing only: the garden's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Every plant is drawn procedurally from its crop and stage — no images — so a
// bed reads at a glance: seeds are dots, sprouts are two leaves, ripe plants carry their
// fruit in the crop's own colour. The HUD never hides: the season calendar, the seed and
// harvest inventories and the watering can are on screen in every play frame, because
// those are what the screenshots must show.

import { DAY_SECONDS, FIELD, FONT, GARDEN, PALETTE, PLOT, PLOTS, SEASONS } from './config.js';
import { CROPS, CROP_BY_ID, STAGES, stageAt } from './crops.js';
import { plotCentre } from './player.js';
import { basketValue, shopRows, stallRows } from './shop.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** The seed bar's slots, for click handling: index -> rectangle in logical pixels. */
export const SEED_SLOTS = CROPS.map((crop, index) => ({
  crop,
  x: 16 + index * 130,
  y: 592,
  width: 120,
  height: 92,
}));
export const HARVEST_PANEL = { x: 972, y: 584, width: 292, height: 116 };
export const TOOL_PANEL = { x: 800, y: 584, width: 160, height: 116 };
/** The pond the gardener refills the can at. */
export const POND = { x: 98, y: 470, rx: 62, ry: 40 };
/** The shop panel's clickable rows, laid out beside the panel drawing below. */
export const SHOP_PANEL = { x: 290, y: 80, width: 700, height: 560 };
export const SHOP_ROWS = CROPS.map((crop, index) => ({
  crop,
  x: SHOP_PANEL.x + 24,
  y: 200 + index * 54,
  width: SHOP_PANEL.width - 48,
  height: 46,
}));
export const SHOP_SELL = { x: SHOP_PANEL.x + 24, y: 566, width: 220, height: 44 };
export const SHOP_CLOSE = { x: SHOP_PANEL.x + SHOP_PANEL.width - 144, y: 566, width: 120, height: 44 };

const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy' };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, bold) {
    const key = `${bold ? 'b' : ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function ellipse(x, y, rx, ry, color) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  /** A leaf: an ellipse rotated toward `angle`, drawn from the stem tip. */
  function leaf(x, y, length, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(length / 2, 0, length / 2, length / 4.5, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  // ---- the garden ground ----

  function drawGround(state) {
    // Grass with a soft vertical gradient and a few darker tufts.
    const gradient = context.createLinearGradient(0, 64, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.grass);
    gradient.addColorStop(1, PALETTE.grassDark);
    context.fillStyle = gradient;
    context.fillRect(0, 64, FIELD.width, FIELD.height - 64);
    // Grass tufts, placed by a fixed hash so they never shimmer.
    for (let i = 0; i < 90; i += 1) {
      const hx = ((i * 137.5) % 1280);
      const hy = 80 + ((i * 89.3) % 480);
      if (hx > GARDEN.x - 20 && hx < GARDEN.x + 930 && hy > GARDEN.y - 10 && hy < GARDEN.y + 500) continue;
      context.strokeStyle = 'rgba(46, 110, 32, 0.55)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(hx, hy);
      context.lineTo(hx - 3, hy - 8);
      context.moveTo(hx + 3, hy);
      context.lineTo(hx + 5, hy - 9);
      context.stroke();
    }
    // The fence around the beds.
    context.strokeStyle = PALETTE.fence;
    context.lineWidth = 6;
    context.strokeRect(GARDEN.x - 26, GARDEN.y - 26, 890 + 52, 490 + 52);
    for (let x = GARDEN.x - 26; x <= GARDEN.x + 916; x += 74) {
      context.fillStyle = PALETTE.wood;
      context.fillRect(x - 4, GARDEN.y - 34, 8, 16);
      context.fillRect(x - 4, GARDEN.y + 490 + 18, 8, 16);
    }
    // The pond on the left, and the scarecrow on the right.
    ellipse(POND.x, POND.y, POND.rx, POND.ry, '#5aa8d8');
    ellipse(POND.x, POND.y, POND.rx - 10, POND.ry - 8, '#7cc0e8');
    text('POND', POND.x, POND.y + POND.ry + 18, 13, '#eaf6ff', 'center', true);
    text('refill can', POND.x, POND.y + POND.ry + 34, 11, '#cfe8f5', 'center');
    drawScarecrow(1150, 150);
    drawTree(90, 150);
    drawFlowers(1140, 480);
  }

  function drawScarecrow(x, y) {
    context.fillStyle = '#8a5a2b';
    context.fillRect(x - 3, y, 6, 74);
    context.fillRect(x - 26, y + 22, 52, 6);
    circle(x, y - 12, 13, '#f2d13d'); // straw head
    context.fillStyle = '#c98f2e';
    context.fillRect(x - 18, y - 26, 36, 6); // hat brim
    context.fillRect(x - 10, y - 40, 20, 16); // hat top
    context.fillStyle = '#4a7ab5';
    context.fillRect(x - 16, y + 28, 32, 30); // shirt
  }

  function drawTree(x, y) {
    context.fillStyle = '#6b4423';
    context.fillRect(x - 7, y + 20, 14, 44);
    circle(x, y, 34, '#3e8e2f');
    circle(x - 24, y + 12, 24, '#4da33a');
    circle(x + 24, y + 12, 24, '#357a28');
    circle(x - 8, y - 14, 10, '#e5534b');
    circle(x + 14, y + 2, 9, '#e5534b');
    circle(x + 2, y + 16, 8, '#e5534b');
  }

  function drawFlowers(x, y) {
    const colors = ['#e83e6b', '#f2c94c', '#ffffff', '#c77dff'];
    for (let i = 0; i < 6; i += 1) {
      const fx = x + (i % 3) * 34 - 34;
      const fy = y + Math.floor(i / 3) * 30;
      context.strokeStyle = '#2f7a24';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(fx, fy);
      context.lineTo(fx, fy - 14);
      context.stroke();
      circle(fx, fy - 18, 7, colors[i % colors.length]);
      circle(fx, fy - 18, 3, '#f2d13d');
    }
  }

  // ---- one plot ----

  function drawPlot(plot, time) {
    const left = GARDEN.x + plot.col * (PLOT.width + PLOT.gapX);
    const top = GARDEN.y + plot.row * (PLOT.height + PLOT.gapY);
    const cx = left + PLOT.width / 2;
    const soilY = top + PLOT.height - 14;
    // Soil: tilled beds are brown rows; untilled plots are grass with a dotted outline.
    if (plot.tilled) {
      const wet = plot.moisture > 0.25;
      context.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(left, top, PLOT.width, PLOT.height, 10);
      context.fill();
      context.fillStyle = PALETTE.soilRow;
      for (let r = 0; r < 3; r += 1) {
        context.fillRect(left + 10, top + 18 + r * 28, PLOT.width - 20, 5);
      }
      // A wet sheen so watered soil reads at a glance.
      if (wet) {
        context.fillStyle = 'rgba(79, 195, 247, 0.18)';
        roundRect(left, top, PLOT.width, PLOT.height, 10);
        context.fill();
      }
    } else {
      context.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      context.setLineDash([8, 6]);
      context.lineWidth = 2;
      roundRect(left + 4, top + 4, PLOT.width - 8, PLOT.height - 8, 10);
      context.stroke();
      context.setLineDash([]);
      text('till me', cx, top + PLOT.height / 2 + 5, 15, 'rgba(255,255,255,0.75)', 'center', true);
    }
    const plant = plot.plant;
    if (plant.cropId) drawCrop(plot, cx, soilY, time);
    // A ripe crop sparkles so the eye finds it.
    if (plant.cropId && plant.progress >= 1 && !plant.dead) {
      const twinkle = 0.5 + 0.5 * Math.sin(time * 4 + plot.row * 2 + plot.col);
      context.fillStyle = `rgba(255, 235, 120, ${0.35 + twinkle * 0.4})`;
      context.font = font(20, true);
      context.textAlign = 'center';
      context.fillText('✦', cx + 62, top + 22);
    }
    if (plant.dead) {
      text('dead — clear it', cx, top + 16, 13, '#ffd9d0', 'center', true);
    } else if (plant.wilted) {
      text('wilting! water me', cx, top + 16, 13, '#ffe9a8', 'center', true);
    }
  }

  /** One plant, drawn from its crop, stage and health, anchored at the soil line. */
  function drawCrop(plot, cx, soilY, time) {
    const plant = plot.plant;
    const crop = CROP_BY_ID[plant.cropId];
    const stage = stageAt(plant.progress);
    const sway = Math.sin(time * 1.6 + plot.row * 1.3 + plot.col * 2.1) * 2;
    const wilted = plant.wilted || plant.dead;
    const leafColor = wilted ? PALETTE.wilt : crop.leaf;
    const stemColor = wilted ? '#8a7a4a' : crop.stem;
    const height = crop.height * 1.15 * (0.35 + 0.65 * (stage / (STAGES.length - 1)));
    const x = cx + plot.lean + sway * (stage / 4);
    const base = soilY;

    context.save();
    if (stage === 0) {
      // Seeds: three dots tucked into the row.
      circle(x - 12, base - 4, 3.5, '#5e3d22');
      circle(x, base - 6, 3.5, '#4a2f1a');
      circle(x + 12, base - 4, 3.5, '#5e3d22');
      context.restore();
      return;
    }
    if (stage === 1) {
      // Sprout: two small leaves on a short stem.
      context.strokeStyle = stemColor;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x, base);
      context.lineTo(x, base - 14);
      context.stroke();
      leaf(x, base - 14, 16, -0.6, leafColor);
      leaf(x, base - 14, 16, Math.PI + 0.6, leafColor);
      context.restore();
      return;
    }
    // Stages 2..4: a stem, leaves, then flowers, then fruit — each crop's own shape.
    context.strokeStyle = stemColor;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x, base);
    context.quadraticCurveTo(x + sway, base - height * 0.6, x + sway * 1.4, base - height);
    context.stroke();
    const tipY = base - height;
    const tipX = x + sway * 1.4;
    leaf(x, base - height * 0.45, 26, -0.5, leafColor);
    leaf(x, base - height * 0.45, 26, Math.PI + 0.5, leafColor);
    leaf(x, base - height * 0.7, 22, -0.9, leafColor);
    leaf(x, base - height * 0.7, 22, Math.PI + 0.9, leafColor);
    if (stage === 2) {
      context.restore();
      return;
    }
    if (stage === 3) {
      // Flowering: small blossoms at the stem tips.
      for (const [bx, by] of [[tipX, tipY], [x - 14, base - height * 0.8], [x + 14, base - height * 0.8]]) {
        circle(bx, by, 6, wilted ? PALETTE.wilt : crop.flower);
        circle(bx, by, 2.5, '#f2d13d');
      }
      context.restore();
      return;
    }
    // Ripe: the fruit, drawn per crop so each one is recognisable.
    const fruit = wilted ? '#a08c5a' : crop.fruit;
    if (crop.id === 'lettuce') {
      circle(x - 10, base - 12, 13, fruit);
      circle(x + 10, base - 12, 13, '#8fce5e');
      circle(x, base - 20, 14, '#6fbf4a');
      leaf(x, base - 8, 20, -0.4, leafColor);
      leaf(x, base - 8, 20, Math.PI + 0.4, leafColor);
    } else if (crop.id === 'carrot') {
      leaf(x, base - 26, 24, -0.7, leafColor);
      leaf(x, base - 26, 24, Math.PI + 0.7, leafColor);
      leaf(x, base - 26, 20, -1.4, leafColor);
      ellipse(x, base - 6, 9, 7, fruit); // the orange shoulder poking out of the soil
    } else if (crop.id === 'strawberry') {
      ellipse(x, base - 14, 26, 12, leafColor);
      circle(x - 12, base - 18, 6, fruit);
      circle(x + 10, base - 16, 6, fruit);
      circle(x, base - 24, 6, fruit);
      circle(x - 12, base - 18, 2, '#ffd9e2');
      circle(x + 10, base - 16, 2, '#ffd9e2');
    } else if (crop.id === 'tomato') {
      circle(x - 12, base - height * 0.55, 8, fruit);
      circle(x + 12, base - height * 0.75, 8, fruit);
      circle(x, base - height * 0.95, 9, fruit);
      circle(x - 12, base - height * 0.55, 2.5, '#ff9d97');
      circle(x + 12, base - height * 0.75, 2.5, '#ff9d97');
    } else if (crop.id === 'sunflower') {
      circle(tipX, tipY, 15, fruit);
      circle(tipX, tipY, 7, '#6b4423');
      for (let p = 0; p < 8; p += 1) {
        const a = (p / 8) * Math.PI * 2;
        circle(tipX + Math.cos(a) * 15, tipY + Math.sin(a) * 15, 3.5, fruit);
      }
    } else if (crop.id === 'pumpkin') {
      ellipse(x, base - 12, 24, 15, fruit);
      context.strokeStyle = '#c96a1e';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x - 8, base - 24);
      context.quadraticCurveTo(x - 8, base - 8, x - 8, base + 2);
      context.moveTo(x + 8, base - 24);
      context.quadraticCurveTo(x + 8, base - 8, x + 8, base + 2);
      context.stroke();
    }
    context.restore();
  }

  // ---- the gardener ----

  function drawGardener(gardener, time) {
    const bob = gardener.moving ? Math.sin(gardener.walkPhase) * 3 : Math.sin(time * 2) * 1.2;
    const x = gardener.x;
    const y = gardener.y + bob * 0.4;
    // Shadow.
    ellipse(x, gardener.y + 26, 22, 7, 'rgba(0, 0, 0, 0.25)');
    // Legs.
    context.strokeStyle = '#3a5a8a';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(x - 6, y + 8);
    context.lineTo(x - 8, y + 24);
    context.moveTo(x + 6, y + 8);
    context.lineTo(x + 8, y + 24);
    context.stroke();
    // Body: a green apron over a shirt.
    context.fillStyle = '#4a7a3a';
    roundRect(x - 14, y - 12, 28, 24, 8);
    context.fill();
    context.fillStyle = '#6fbf4a';
    roundRect(x - 14, y - 12, 28, 10, 5);
    context.fill();
    // Head and straw hat.
    circle(x, y - 22, 11, '#f2c89b');
    context.fillStyle = '#f2d13d';
    ellipse(x, y - 28, 20, 6, '#f2d13d');
    context.fillRect(x - 8, y - 40, 16, 12);
    // The arm and the watering can in hand, on the facing side.
    const dir = gardener.facing;
    const canX = x + dir * 22;
    const canY = y - 4;
    context.strokeStyle = '#f2c89b';
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(x + dir * 10, y - 6);
    context.lineTo(canX - dir * 6, canY);
    context.stroke();
    // The can: blue body, spout, handle.
    const tipping = gardener.watering > 0;
    context.save();
    context.translate(canX, canY);
    context.rotate(tipping ? dir * -0.5 : 0);
    context.fillStyle = '#2f7fc2';
    roundRect(-11, -9, 22, 18, 5);
    context.fill();
    context.fillStyle = '#4fc3f7';
    context.fillRect(dir * 8, -4, dir * 14, 5);
    context.strokeStyle = '#2f7fc2';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(-dir * 11, 0, 7, Math.PI * 0.5, Math.PI * 1.5);
    context.stroke();
    context.restore();
    // Watering droplets from the spout to the plot.
    if (tipping && gardener.wateringPlot) {
      const target = plotCentre(gardener.wateringPlot.row, gardener.wateringPlot.col);
      const sx = canX + dir * 22;
      const sy = canY + 4;
      for (let i = 0; i < 9; i += 1) {
        const t = ((time * 2.4 + i / 9) % 1);
        const dx = sx + (target.x - sx) * t;
        const dy = sy + (target.y + 20 - sy) * t * t + Math.sin(t * Math.PI) * -18;
        circle(dx, dy, 2.5, '#7cc0e8');
      }
      // A splash ring on the soil.
      const splashR = 10 + 8 * Math.sin(time * 10);
      context.strokeStyle = 'rgba(124, 192, 232, 0.8)';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(target.x, target.y + 24, splashR, splashR * 0.4, 0, 0, Math.PI * 2);
      context.stroke();
    }
  }

  // ---- weather and time of day ----

  function drawWeather(state, time) {
    if (state.weather === 'cloudy' || state.weather === 'rainy') {
      for (let i = 0; i < 4; i += 1) {
        const cx = ((time * 12 + i * 340) % 1500) - 110;
        const cy = 96 + i * 34;
        ellipse(cx, cy, 52, 20, 'rgba(255, 255, 255, 0.75)');
        ellipse(cx + 34, cy + 6, 40, 16, 'rgba(255, 255, 255, 0.7)');
      }
    }
    if (state.weather === 'rainy') {
      context.strokeStyle = 'rgba(180, 220, 245, 0.7)';
      context.lineWidth = 2;
      for (let i = 0; i < 60; i += 1) {
        const rx = ((i * 97 + time * 260) % 1300) - 10;
        const ry = ((i * 173 + time * 620) % 640) + 60;
        context.beginPath();
        context.moveTo(rx, ry);
        context.lineTo(rx - 6, ry + 16);
        context.stroke();
      }
    }
    // Time-of-day tint: bright at noon, amber at dusk, deep blue near sleep.
    const dayFrac = state.dayTime / DAY_SECONDS;
    if (dayFrac > 0.72) {
      const strength = Math.min(0.34, (dayFrac - 0.72) * 1.2);
      context.fillStyle = `rgba(242, 140, 60, ${strength})`;
      context.fillRect(0, 64, FIELD.width, FIELD.height - 64);
    }
    if (dayFrac > 0.9) {
      const strength = Math.min(0.3, (dayFrac - 0.9) * 3);
      context.fillStyle = `rgba(20, 30, 70, ${strength})`;
      context.fillRect(0, 64, FIELD.width, FIELD.height - 64);
    }
  }

  // ---- the HUD: coins, calendar, goal ----

  function drawHud(garden, best) {
    const state = garden.state;
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, 64);
    context.fillStyle = PALETTE.hudEdge;
    context.fillRect(0, 62, FIELD.width, 2);
    text('🌻 Sunnybrook Garden', 18, 40, 22, PALETTE.text, 'left', true);
    // Coins.
    circle(332, 32, 13, PALETTE.coin);
    text('¢', 332, 37, 16, '#7a5b00', 'center', true);
    text(`${state.coins}`, 352, 41, 24, PALETTE.coin, 'left', true);
    // The season calendar: four seasons, seven day-dots each, today in gold.
    const calX = 470;
    SEASONS.forEach((seasonName, sIndex) => {
      const x = calX + sIndex * 118;
      const isCurrent = sIndex === state.seasonIndex;
      context.fillStyle = isCurrent ? '#f2c94c' : 'rgba(255,255,255,0.12)';
      roundRect(x, 10, 108, 44, 8);
      context.fill();
      text(seasonName, x + 54, 28, 13, isCurrent ? '#3a2f00' : PALETTE.text, 'center', true);
      for (let d = 0; d < 7; d += 1) {
        const dayNumber = sIndex * 7 + d + 1;
        const dotX = x + 14 + d * 13;
        const isToday = dayNumber === state.day;
        const isPast = dayNumber < state.day;
        circle(dotX, 44, 4.5, isToday ? '#e5534b' : isPast ? '#f2c94c' : 'rgba(255,255,255,0.45)');
      }
    });
    // Weather and the day counter.
    const wx = 960;
    if (state.weather === 'sunny') circle(wx, 26, 11, '#f2c94c');
    else if (state.weather === 'cloudy') ellipse(wx, 26, 14, 8, '#cfd8dc');
    else {
      ellipse(wx, 26, 14, 8, '#90a4ae');
      context.strokeStyle = '#4fc3f7';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(wx - 6, 34); context.lineTo(wx - 8, 42);
      context.moveTo(wx + 2, 34); context.lineTo(wx, 42);
      context.stroke();
    }
    text(WEATHER_LABEL[state.weather], wx + 18, 30, 13, PALETTE.text, 'left', true);
    text(`Day ${state.day} / 28`, wx, 52, 15, PALETTE.text, 'left', true);
    // The harvest-festival goal.
    const goalX = 1100;
    text('Harvest Festival goal', goalX, 22, 12, PALETTE.muted, 'left', true);
    context.fillStyle = 'rgba(255,255,255,0.15)';
    roundRect(goalX, 28, 160, 12, 6);
    context.fill();
    context.fillStyle = PALETTE.coin;
    const goalFrac = Math.min(1, state.coins / 300);
    roundRect(goalX, 28, 160 * goalFrac, 12, 6);
    context.fill();
    text(`${state.coins} / 300`, goalX, 58, 13, PALETTE.text, 'left', true);
  }

  // ---- the bottom bar: seeds, the can, the harvest basket ----

  function drawBottomBar(garden) {
    const state = garden.state;
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 576, FIELD.width, 144);
    context.fillStyle = PALETTE.hudEdge;
    context.fillRect(0, 576, FIELD.width, 2);
    text('SEEDS  ·  press 1–6 or click to choose', 16, 590, 12, PALETTE.muted, 'left', true);
    for (const slot of SEED_SLOTS) {
      const crop = slot.crop;
      const count = state.seeds[crop.id] ?? 0;
      const selected = state.selectedSeed === crop.id;
      context.fillStyle = selected ? '#f2c94c' : 'rgba(255,255,255,0.10)';
      roundRect(slot.x, slot.y, slot.width, slot.height, 10);
      context.fill();
      if (selected) {
        context.strokeStyle = '#fff3c4';
        context.lineWidth = 3;
        roundRect(slot.x, slot.y, slot.width, slot.height, 10);
        context.stroke();
      }
      circle(slot.x + 24, slot.y + 26, 15, crop.fruit);
      text(crop.icon, slot.x + 24, slot.y + 31, 15, '#fff', 'center', true);
      // The selected slot is gold, so its text goes dark to stay readable.
      const ink = selected ? '#3a2f00' : PALETTE.text;
      const sub = selected ? '#6b5a1e' : PALETTE.muted;
      text(crop.name, slot.x + 46, slot.y + 24, 15, ink, 'left', true);
      text(`${count} seeds`, slot.x + 46, slot.y + 44, 13, count > 0 ? sub : '#c0392b', 'left');
      text(`${crop.seedPrice}¢ each`, slot.x + 14, slot.y + 70, 13, selected ? '#7a5b00' : PALETTE.coin, 'left');
      text(crop.season === SEASONS[state.seasonIndex] ? '★ in season' : crop.season, slot.x + 14, slot.y + 86, 11, sub, 'left');
    }
    // The watering can in hand.
    context.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(TOOL_PANEL.x, TOOL_PANEL.y, TOOL_PANEL.width, TOOL_PANEL.height, 10);
    context.fill();
    text('WATERING CAN', TOOL_PANEL.x + 12, TOOL_PANEL.y + 20, 11, PALETTE.muted, 'left', true);
    context.fillStyle = '#2f7fc2';
    roundRect(TOOL_PANEL.x + 18, TOOL_PANEL.y + 34, 34, 26, 6);
    context.fill();
    context.fillStyle = '#4fc3f7';
    context.fillRect(TOOL_PANEL.x + 52, TOOL_PANEL.y + 42, 20, 7);
    text(`${state.waterLeft} / 6 water`, TOOL_PANEL.x + 82, TOOL_PANEL.y + 54, 14, PALETTE.text, 'left', true);
    text('Refill at the pond', TOOL_PANEL.x + 12, TOOL_PANEL.y + 82, 12, PALETTE.muted, 'left');
    text('E or click: use tool', TOOL_PANEL.x + 12, TOOL_PANEL.y + 100, 12, PALETTE.muted, 'left');
    // The harvest basket.
    context.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(HARVEST_PANEL.x, HARVEST_PANEL.y, HARVEST_PANEL.width, HARVEST_PANEL.height, 10);
    context.fill();
    text('HARVEST BASKET', HARVEST_PANEL.x + 12, HARVEST_PANEL.y + 20, 11, PALETTE.muted, 'left', true);
    let hx = HARVEST_PANEL.x + 10;
    for (const crop of CROPS) {
      const count = state.harvest[crop.id] ?? 0;
      circle(hx + 12, HARVEST_PANEL.y + 44, 11, crop.fruit);
      text(crop.icon, hx + 12, HARVEST_PANEL.y + 48, 11, '#fff', 'center', true);
      text(`×${count}`, hx + 26, HARVEST_PANEL.y + 48, 13, count > 0 ? PALETTE.text : PALETTE.muted, 'left');
      hx += 46;
    }
    const value = basketValue(state, SEASONS[state.seasonIndex]);
    text(`Basket worth ${value}¢  ·  press V to sell`, HARVEST_PANEL.x + 12, HARVEST_PANEL.y + 78, 13, value > 0 ? PALETTE.coin : PALETTE.muted, 'left');
    text('B shop · N sleep · P pause · M sound', HARVEST_PANEL.x + 12, HARVEST_PANEL.y + 100, 12, PALETTE.muted, 'left');
    // The day clock: a thin gold bar along the very bottom.
    const frac = Math.min(1, state.dayTime / DAY_SECONDS);
    context.fillStyle = 'rgba(255,255,255,0.15)';
    context.fillRect(0, 714, FIELD.width, 6);
    context.fillStyle = PALETTE.coin;
    context.fillRect(0, 714, FIELD.width * frac, 6);
  }

  // ---- panels ----

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 30;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 30, 20, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, width, height, 16);
    context.stroke();
    text(title, FIELD.width / 2, y + 62, 40, accent ?? '#2e7d32', 'center', true);
    lines.forEach((line, index) => {
      text(line, FIELD.width / 2, y + 108 + index * 30, 19, PALETTE.textDark, 'center');
    });
    text(prompt, FIELD.width / 2, y + height - 30, 20, '#2e7d32', 'center', true);
  }

  function drawTitle(garden, best) {
    const lines = [
      'Till the soil, plant seeds, water them, and sell the harvest',
      'before the Harvest Festival on Day 28 — reach 300 coins to win!',
      'Move with WASD or arrows · E or click uses the tool · 1–6 pick a seed',
      'B opens the shop · N sleeps to the next day · V sells the basket',
      best > 0 ? `Best harvest so far: ${best} crops` : 'Rain waters the beds for free. Winter slows everything down.',
    ];
    drawPanel('🌻 Sunnybrook Garden', lines, 'Press Space or click to start');
  }

  function drawShop(garden) {
    const state = garden.state;
    const season = SEASONS[state.seasonIndex];
    const p = SHOP_PANEL;
    context.fillStyle = 'rgba(20, 30, 20, 0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(p.x, p.y, p.width, p.height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(p.x, p.y, p.width, p.height, 16);
    context.stroke();
    text('🌱 Seed Shop & Market Stall', FIELD.width / 2, p.y + 48, 30, '#2e7d32', 'center', true);
    text(`You have ${state.coins} coins · ${season} — ${season} crops pay 1.5× when sold`, FIELD.width / 2, p.y + 78, 16, PALETTE.textDark, 'center');
    text('Click a row to buy one seed', FIELD.width / 2, p.y + 104, 14, '#7a7a6a', 'center');
    for (const row of shopRows(state, season)) {
      const r = SHOP_ROWS.find((s) => s.crop.id === row.crop.id);
      const affordable = state.coins >= row.price;
      context.fillStyle = affordable ? '#eef7e0' : '#f5e8e0';
      roundRect(r.x, r.y, r.width, r.height, 10);
      context.fill();
      circle(r.x + 24, r.y + 24, 14, row.crop.fruit);
      text(row.crop.icon, r.x + 24, r.y + 29, 13, '#fff', 'center', true);
      text(row.crop.name, r.x + 48, r.y + 20, 17, PALETTE.textDark, 'left', true);
      text(row.crop.blurb, r.x + 48, r.y + 38, 13, '#7a7a6a', 'left');
      text(`grows ${row.crop.growDays}d · sells ${row.crop.sellPrice}¢`, r.x + 330, r.y + 20, 14, PALETTE.textDark, 'left');
      text(row.inSeason ? '★ in season: sells 1.5×' : `loves ${row.crop.season}`, r.x + 330, r.y + 38, 13, row.inSeason ? '#c98f2e' : '#7a7a6a', 'left');
      text(`${row.price}¢`, r.x + r.width - 120, r.y + 27, 17, affordable ? '#2e7d32' : '#c0392b', 'right', true);
      text(`own ${row.owned}`, r.x + r.width - 10, r.y + 27, 14, PALETTE.textDark, 'right');
    }
    // The market stall: what the basket holds, and the sell button.
    const stall = stallRows(state, season);
    const total = basketValue(state, season);
    text(stall.length === 0 ? 'Your basket is empty — harvest ripe crops first.' : `Market stall: ${stall.map((s) => `${s.count}× ${s.crop.name}`).join(', ')}`, p.x + 24, 536, 15, PALETTE.textDark, 'left');
    context.fillStyle = total > 0 ? '#2e7d32' : '#9a9a8a';
    roundRect(SHOP_SELL.x, SHOP_SELL.y, SHOP_SELL.width, SHOP_SELL.height, 10);
    context.fill();
    text(`Sell all — ${total}¢`, SHOP_SELL.x + SHOP_SELL.width / 2, SHOP_SELL.y + 29, 17, '#fff', 'center', true);
    context.fillStyle = '#7a7a6a';
    roundRect(SHOP_CLOSE.x, SHOP_CLOSE.y, SHOP_CLOSE.width, SHOP_CLOSE.height, 10);
    context.fill();
    text('Close (B)', SHOP_CLOSE.x + SHOP_CLOSE.width / 2, SHOP_CLOSE.y + 29, 16, '#fff', 'center', true);
  }

  /** Paint one frame: the field, the gardener, the HUD and the bottom bar, then the
   *  panel for the screen the game is on. `time` is seconds since boot, for sway and rain. */
  function draw(garden, gardener, screen, best, shopOpen, toast, time) {
    const state = garden.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawGround(state);
    for (const plot of state.plots) drawPlot(plot, time);
    drawWeather(state, time);
    if (screen !== SCREEN_TITLE) drawGardener(gardener, time);
    drawHud(garden, best);
    drawBottomBar(garden);
    if (toast && toast.text) {
      const age = time - toast.at;
      if (age < 2.6) {
        const alpha = age < 2 ? 1 : 1 - (age - 2) / 0.6;
        context.globalAlpha = alpha;
        context.fillStyle = 'rgba(35, 64, 31, 0.92)';
        const w = context.measureText(toast.text).width + 40;
        roundRect((FIELD.width - w) / 2, 540, w, 34, 17);
        context.fill();
        context.font = font(16, true);
        context.fillStyle = '#fff';
        context.textAlign = 'center';
        context.fillText(toast.text, FIELD.width / 2, 562);
        context.globalAlpha = 1;
      }
    }
    if (shopOpen && screen === SCREEN_PLAY) drawShop(garden);
    if (screen === SCREEN_TITLE) drawTitle(garden, best);
    else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to keep gardening');
    } else if (screen === SCREEN_OVER) {
      drawPanel('The season is over', [
        `You earned ${state.earnedTotal} coins and harvested ${state.harvestedTotal} crops.`,
        `The Harvest Festival needed 300 coins — so close!`,
        best > 0 ? `Best harvest so far: ${best} crops.` : '',
      ], 'Press Space or click to plant a new season', '#8a5a2b');
    } else if (screen === SCREEN_WIN) {
      drawPanel('🎉 Harvest Festival!', [
        `You reached ${state.coins} coins — the festival is yours!`,
        `${state.harvestedTotal} crops harvested in ${state.day - 1} days.`,
        'Keep gardening as long as you like, or start a fresh season.',
      ], 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
