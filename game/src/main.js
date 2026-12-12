// The run itself: depths, the rising tide, eels, tools and winning.
// Chart the city, lift its brass seals, and leave before the sea
// finishes reading the map over your shoulder.
import { DEPTHS, PLAYER, START_STOCK, MAZE_BOX } from "./config.js";
import { generateMaze, tideDistances, neighbours, key, DIRS } from "./maze-generator.js";
import { makeRandom, seedFromText } from "./random.js";
import { input, listenInput, moveVector, takePress, clearPresses } from "./input.js";
import { wakeAudio, toggleMute, sounds } from "./audio.js";
import { drawGame } from "./render.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);

export const game = {
  scene: "title",
  depthIndex: 0,
  seedBase: params.has("seed") ? seedFromText(params.get("seed")) : 20261212,
  maze: null,
  tideDist: null,
  player: null,
  eels: [],
  explored: new Set(),
  trail: [],
  chalkMarks: new Set(),
  particles: [],
  flare: null,
  banner: "",
  bannerUntil: 0,
  elapsed: 0,
  timeLeft: 0,
  steps: 0,
  lastCell: "",
  hearts: START_STOCK.hearts,
  flares: START_STOCK.flares,
  chalk: START_STOCK.chalk,
  sealsHeld: 0,
  gateOpen: false,
  tideFront: -1,
  shake: 0,
  muted: false,
  totalSteps: 0,
  totalTime: 0,
  grade: "",
  frozen: false,
  now: 0,
  rng: makeRandom(7),
};

export function cellSize() {
  return Math.min(MAZE_BOX.w / game.maze.cols, MAZE_BOX.h / game.maze.rows);
}
export function mazeOrigin() {
  const s = cellSize();
  return {
    x: MAZE_BOX.x + (MAZE_BOX.w - s * game.maze.cols) / 2,
    y: MAZE_BOX.y + (MAZE_BOX.h - s * game.maze.rows) / 2,
    s,
  };
}
export const cellOf = (p) => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
export const isWall = (x, y) => game.maze.walls.has(key(x, y));
export const isFlooded = (x, y) => {
  const d = game.tideDist.get(key(x, y));
  return d !== undefined && d <= game.tideFront;
};
export const isCollapsed = (x, y) => {
  const crack = game.maze.cracks.get(key(x, y));
  return crack && crack.state === "gone";
};
export const blocked = (x, y) => isWall(x, y) || isCollapsed(x, y);

export function startDepth(index, keepStock = false) {
  game.depthIndex = index;
  const depth = DEPTHS[index];
  game.maze = generateMaze(depth, game.seedBase + index * 7919);
  game.tideDist = tideDistances(game.maze);
  game.player = {
    x: game.maze.start.x + 0.5,
    y: game.maze.start.y + 0.5,
    facing: { x: 1, y: 0 },
    dashLeft: 0,
    dashWait: 0,
    iframes: 0,
    wetTime: 0,
    stepClock: 0,
  };
  game.eels = game.maze.eelSpawns.map((s, i) => ({
    x: s.x + 0.5, y: s.y + 0.5, dir: DIRS[i % 4], speed: 1.55 + index * 0.18,
    scared: 0, phase: i * 1.7, target: null,
  }));
  game.explored = new Set();
  game.trail = [{ x: game.player.x, y: game.player.y }];
  game.chalkMarks = new Set();
  game.particles = [];
  game.flare = null;
  game.elapsed = 0;
  game.timeLeft = depth.seconds;
  game.steps = 0;
  game.lastCell = key(game.maze.start.x, game.maze.start.y);
  game.sealsHeld = 0;
  game.gateOpen = false;
  game.tideFront = -1;
  if (!keepStock) {
    game.hearts = START_STOCK.hearts;
    game.flares = START_STOCK.flares;
    game.chalk = START_STOCK.chalk;
  }
  revealAround(game.player.x, game.player.y, 2.6);
  showBanner("DEPTH " + ["I", "II", "III", "IV", "V"][index] + " — " + depth.name, 2.6);
  game.scene = "playing";
}

export function showBanner(text, seconds = 2) {
  game.banner = text;
  game.bannerUntil = game.now + seconds;
}

export function revealAround(cx, cy, radius) {
  const r = Math.ceil(radius);
  for (let y = Math.floor(cy) - r; y <= Math.floor(cy) + r; y++)
    for (let x = Math.floor(cx) - r; x <= Math.floor(cx) + r; x++)
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= radius) game.explored.add(key(x, y));
}

function collides(x, y) {
  const r = PLAYER.radius;
  for (let cy = Math.floor(y - r); cy <= Math.floor(y + r); cy++)
    for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
      if (!blocked(cx, cy)) continue;
      const nearX = Math.max(cx, Math.min(x, cx + 1));
      const nearY = Math.max(cy, Math.min(y, cy + 1));
      if (Math.hypot(x - nearX, y - nearY) < r) return true;
    }
  return false;
}

function movePlayer(dt) {
  const p = game.player;
  const move = moveVector();
  if (move.x || move.y) p.facing = move;
  p.dashWait = Math.max(0, p.dashWait - dt);
  p.iframes = Math.max(0, p.iframes - dt);
  if ((takePress("shift") || takePress(" ")) && p.dashWait <= 0 && (move.x || move.y)) {
    p.dashLeft = PLAYER.dashTime;
    p.dashWait = PLAYER.dashCooldown;
    sounds.dash();
    burst(p.x, p.y, "#bfe9ff", 10);
  }
  const speed = p.dashLeft > 0 ? PLAYER.dashSpeed : PLAYER.speed;
  p.dashLeft = Math.max(0, p.dashLeft - dt);
  const cell = cellOf(p);
  const current = game.maze.currents.get(key(cell.x, cell.y));
  const push = current ? 1.5 : 0;
  const vx = move.x * speed + (current ? current.dir.x * push : 0);
  const vy = move.y * speed + (current ? current.dir.y * push : 0);
  // Axis-separated movement with a gentle cornering assist: if one
  // axis is blocked, slide toward the corridor centre on the other.
  if (!collides(p.x + vx * dt, p.y)) p.x += vx * dt;
  else if (vx !== 0) {
    const centre = Math.floor(p.y) + 0.5;
    const slide = Math.sign(centre - p.y) * Math.min(Math.abs(centre - p.y), 2.4 * dt);
    if (!collides(p.x, p.y + slide)) p.y += slide;
  }
  if (!collides(p.x, p.y + vy * dt)) p.y += vy * dt;
  else if (vy !== 0) {
    const centre = Math.floor(p.x) + 0.5;
    const slide = Math.sign(centre - p.x) * Math.min(Math.abs(centre - p.x), 2.4 * dt);
    if (!collides(p.x + slide, p.y)) p.x += slide;
  }
  if (move.x || move.y) {
    p.stepClock -= dt;
    if (p.stepClock <= 0) {
      p.stepClock = 0.34;
      sounds.step();
      if (isFlooded(cell.x, cell.y)) burst(p.x, p.y, "#9fdcff", 5);
    }
  }
  const nowCell = cellOf(p);
  const nowKey = key(nowCell.x, nowCell.y);
  if (nowKey !== game.lastCell) {
    game.lastCell = nowKey;
    game.steps++;
    game.trail.push({ x: p.x, y: p.y });
    if (game.trail.length > 900) game.trail.shift();
  }
  revealAround(p.x, p.y, 2.6);
}

export function burst(x, y, colour, count) {
  for (let i = 0; i < count; i++) {
    const angle = game.rng.next() * Math.PI * 2;
    const speed = 0.6 + game.rng.next() * 1.8;
    game.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.6,
      life: 0.5 + game.rng.next() * 0.5, colour,
    });
  }
}

function useTools() {
  const p = game.player;
  if ((takePress("c") || takePress("mouse-right")) && game.chalk > 0) {
    const cell = cellOf(p);
    const k = key(cell.x, cell.y);
    if (!game.chalkMarks.has(k)) {
      game.chalkMarks.add(k);
      game.chalk--;
      sounds.chalk();
      showBanner("Chalk mark left — it shows on your atlas", 1.4);
    }
  }
  if ((takePress("f") || takePress("mouse-left")) && game.flares > 0 && !game.flare) {
    const origin = mazeOrigin();
    const aimX = (input.mouse.x - origin.x) / origin.s;
    const aimY = (input.mouse.y - origin.y) / origin.s;
    let dx = aimX - p.x;
    let dy = aimY - p.y;
    const length = Math.hypot(dx, dy) || 1;
    if (length < 0.4) { dx = p.facing.x; dy = p.facing.y; }
    const norm = Math.hypot(dx, dy);
    game.flare = { x: p.x, y: p.y, vx: (dx / norm) * 7, vy: (dy / norm) * 7, life: 2.6 };
    game.flares--;
    sounds.flare();
    showBanner("Flare away — the atlas remembers what it sees", 1.6);
  }
}

function updateFlare(dt) {
  const flare = game.flare;
  if (!flare) return;
  flare.life -= dt;
  const nx = flare.x + flare.vx * dt;
  const ny = flare.y + flare.vy * dt;
  if (isWall(Math.floor(nx), Math.floor(ny))) {
    flare.vx *= 0.25;
    flare.vy *= 0.25;
  } else {
    flare.x = nx;
    flare.y = ny;
  }
  revealAround(flare.x, flare.y, 3.4);
  for (const eel of game.eels)
    if (Math.hypot(eel.x - flare.x, eel.y - flare.y) < 4) eel.scared = 2.2;
  if (game.rng.next() < 0.7) burst(flare.x, flare.y, "#ffd76a", 2);
  if (flare.life <= 0) game.flare = null;
}

function eelSeesPlayer(eel) {
  const p = game.player;
  const dx = p.x - eel.x;
  const dy = p.y - eel.y;
  if (Math.hypot(dx, dy) > 5.5) return false;
  if (Math.abs(dx) > 0.45 && Math.abs(dy) > 0.45) return false;
  const steps = Math.ceil(Math.hypot(dx, dy) * 3);
  for (let i = 1; i < steps; i++)
    if (isWall(Math.floor(eel.x + (dx * i) / steps), Math.floor(eel.y + (dy * i) / steps))) return false;
  return true;
}

function updateEels(dt) {
  const p = game.player;
  for (const eel of game.eels) {
    eel.scared = Math.max(0, eel.scared - dt);
    const cell = cellOf(eel);
    const centred = Math.abs(eel.x - (cell.x + 0.5)) < 0.09 && Math.abs(eel.y - (cell.y + 0.5)) < 0.09;
    if (centred || blocked(cell.x + eel.dir.x, cell.y + eel.dir.y)) {
      eel.x = cell.x + 0.5;
      eel.y = cell.y + 0.5;
      let options = neighbours(game.maze.walls, cell)
        .filter((d) => !isCollapsed(cell.x + d.x, cell.y + d.y));
      if (!options.length) continue;
      const back = options.filter((d) => !(d.x === -eel.dir.x && d.y === -eel.dir.y));
      if (back.length) options = back;
      if (eel.scared > 0) {
        options.sort((a, b) =>
          Math.hypot(cell.x + b.x - p.x, cell.y + b.y - p.y) -
          Math.hypot(cell.x + a.x - p.x, cell.y + a.y - p.y));
        eel.dir = options[0];
      } else if (eelSeesPlayer(eel)) {
        options.sort((a, b) =>
          Math.hypot(cell.x + a.x - p.x, cell.y + a.y - p.y) -
          Math.hypot(cell.x + b.x - p.x, cell.y + b.y - p.y));
        eel.dir = options[0];
      } else if (game.rng.next() < 0.55 || blocked(cell.x + eel.dir.x, cell.y + eel.dir.y)) {
        eel.dir = game.rng.pick(options);
      }
    }
    const pace = eel.scared > 0 ? eel.speed * 1.35 : eelSeesPlayer(eel) ? eel.speed * 1.22 : eel.speed;
    eel.x += eel.dir.x * pace * dt;
    eel.y += eel.dir.y * pace * dt;
    if (Math.hypot(eel.x - p.x, eel.y - p.y) < 0.55 && p.iframes <= 0) {
      game.hearts--;
      p.iframes = 1.4;
      game.shake = 0.35;
      sounds.hurt();
      burst(p.x, p.y, "#ff8a7a", 16);
      const away = Math.atan2(p.y - eel.y, p.x - eel.x);
      const kx = p.x + Math.cos(away) * 0.9;
      const ky = p.y + Math.sin(away) * 0.9;
      if (!collides(kx, ky)) { p.x = kx; p.y = ky; }
      showBanner(game.hearts > 0 ? "A tide eel tears a page from you" : "The eels take the last page", 1.8);
      if (game.hearts <= 0) endRun(false, "The eels kept the atlas.");
    }
  }
}

function updateHazards(dt) {
  const depth = DEPTHS[game.depthIndex];
  const p = game.player;
  const cell = cellOf(p);
  // The tide claims corridors in breach order once its delay passes.
  if (game.elapsed > depth.tideDelay) {
    const front = Math.floor((game.elapsed - depth.tideDelay) / depth.tideEvery);
    if (front > game.tideFront) {
      game.tideFront = front;
      if (front === 0) showBanner("The tide is coming in — watch the blue", 2.4);
    }
  }
  if (isFlooded(cell.x, cell.y)) {
    p.wetTime += dt;
    if (p.wetTime > 0.25 && game.rng.next() < 0.3) burst(p.x, p.y, "#9fdcff", 3);
    if (p.wetTime > 1.1) {
      game.hearts--;
      p.wetTime = 0;
      sounds.splash();
      game.shake = 0.3;
      showBanner("The water takes your footing — get to dry stone", 2);
      if (game.hearts <= 0) endRun(false, "The atlas went under with you.");
    }
  } else {
    p.wetTime = 0;
  }
  // Cracked floors remember being stepped on, briefly.
  for (const crack of game.maze.cracks.values()) {
    if (crack.state === "sound" && crack.x === cell.x && crack.y === cell.y) {
      crack.state = "breaking";
      crack.timer = 0.65;
    } else if (crack.state === "breaking") {
      crack.timer -= dt;
      if (crack.timer <= 0 && !(crack.x === cell.x && crack.y === cell.y)) {
        crack.state = "gone";
        sounds.crack();
        burst(crack.x + 0.5, crack.y + 0.5, "#8a7350", 12);
      }
    }
  }
}

function checkPickups() {
  const p = game.player;
  for (const seal of game.maze.seals) {
    if (seal.taken) continue;
    if (Math.hypot(seal.x + 0.5 - p.x, seal.y + 0.5 - p.y) < 0.55) {
      seal.taken = true;
      game.sealsHeld++;
      sounds.seal();
      burst(seal.x + 0.5, seal.y + 0.5, "#ffc93c", 22);
      const needed = game.maze.seals.length;
      if (game.sealsHeld >= needed && !game.gateOpen) {
        game.gateOpen = true;
        sounds.gateOpen();
        showBanner("Every seal lifted — the gold gate stands open", 2.8);
      } else {
        showBanner("Brass seal " + game.sealsHeld + " of " + needed + " — the gate still waits", 2);
      }
    }
  }
  const gate = game.maze.gate;
  if (Math.hypot(gate.x + 0.5 - p.x, gate.y + 0.5 - p.y) < 0.5) {
    if (game.gateOpen) {
      clearDepth();
    } else if (game.now > (game.lockedAt || 0) + 1.2) {
      game.lockedAt = game.now;
      sounds.locked();
      showBanner("Locked. It wants " + (game.maze.seals.length - game.sealsHeld) + " more brass seal(s).", 1.8);
    }
  }
}

function gradeFor() {
  const depth = DEPTHS[game.depthIndex];
  const ratio = game.timeLeft / depth.seconds;
  if (ratio > 0.45 && game.hearts === 3) return "S";
  if (ratio > 0.3) return "A";
  if (ratio > 0.15) return "B";
  return "C";
}

function clearDepth() {
  game.grade = gradeFor();
  game.totalSteps += game.steps;
  game.totalTime += game.elapsed;
  game.flares = Math.min(5, game.flares + 1);
  game.chalk = Math.min(9, game.chalk + 2);
  game.hearts = Math.min(3, game.hearts + 1);
  sounds.win();
  burst(game.maze.gate.x + 0.5, game.maze.gate.y + 0.5, "#ffc93c", 40);
  game.scene = game.depthIndex >= DEPTHS.length - 1 ? "victory" : "cleared";
  saveBest();
}

function saveBest() {
  try {
    const label = "drowning-atlas-best-" + game.depthIndex;
    const old = Number(localStorage.getItem(label) || 0);
    if (!old || game.elapsed < old) localStorage.setItem(label, String(Math.round(game.elapsed)));
  } catch {
    // A chart room with no shelves is still a chart room.
  }
}

function endRun(won, reason) {
  game.endReason = reason;
  game.scene = "drowned";
  sounds.lose();
}

function update(dt) {
  game.now += dt;
  game.shake = Math.max(0, game.shake - dt);
  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 2.2 * dt;
    particle.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);

  if (takePress("m")) {
    game.muted = toggleMute();
    showBanner(game.muted ? "Sound off" : "Sound on", 1);
  }
  if (game.scene === "title") {
    if (takePress("enter") || takePress("mouse-left") || takePress(" ")) {
      game.totalSteps = 0;
      game.totalTime = 0;
      startDepth(0);
    }
    return;
  }
  if (game.scene === "cleared") {
    if (takePress("enter") || takePress("mouse-left")) startDepth(game.depthIndex + 1, true);
    return;
  }
  if (game.scene === "drowned" || game.scene === "victory") {
    if (takePress("r") || takePress("enter")) {
      game.totalSteps = 0;
      game.totalTime = 0;
      startDepth(0);
    }
    return;
  }
  if (takePress("p") || takePress("escape")) {
    game.scene = game.scene === "paused" ? "playing" : "paused";
    return;
  }
  if (game.scene === "paused") return;
  if (takePress("r")) {
    startDepth(game.depthIndex, true);
    return;
  }
  if (takePress("n")) {
    game.seedBase = (game.seedBase * 1103515245 + 12345) >>> 0;
    startDepth(game.depthIndex, true);
    showBanner("A fresh atlas, charted from a new seed", 2);
    return;
  }
  game.elapsed += dt;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endRun(false, "The bell rang and the water answered.");
    return;
  }
  movePlayer(dt);
  useTools();
  updateFlare(dt);
  updateEels(dt);
  if (game.scene !== "playing") return;
  updateHazards(dt);
  if (game.scene !== "playing") return;
  checkPickups();
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!game.frozen) update(dt);
  else clearPresses();
  drawGame(ctx, game);
  requestAnimationFrame(frame);
}

listenInput(canvas, () => wakeAudio());
startDepth(2, false);
game.scene = "title";
if (params.has("shot")) stageShot(game, params.get("shot"), { startDepth, revealAround, showBanner, burst });
window.__atlas = game;
requestAnimationFrame(frame);
