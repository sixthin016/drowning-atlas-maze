// Deterministic staged moments for screenshots: the real game,
// posed mid-run so a still frame shows what playing it feels like.
import { key } from "./maze-generator.js";

function revealFraction(game, fraction) {
  const cells = [];
  for (const [k, d] of game.maze.distFromStart) {
    const [x, y] = k.split(",").map(Number);
    cells.push({ x, y, d });
  }
  cells.sort((a, b) => a.d - b.d);
  const count = Math.floor(cells.length * fraction);
  for (let i = 0; i < count; i++) {
    game.explored.add(key(cells[i].x, cells[i].y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      game.explored.add(key(cells[i].x + dx, cells[i].y + dy));
  }
}

function placePlayerAtDistance(game, target) {
  let best = null;
  for (const [k, d] of game.maze.distFromStart) {
    if (Math.abs(d - target) > 6) continue;
    const [x, y] = k.split(",").map(Number);
    if (x < 7 || x > game.maze.cols - 8 || y < 4 || y > game.maze.rows - 5) continue;
    if (!best || Math.abs(d - target) < Math.abs(best.d - target)) best = { x, y, d };
  }
  if (!best) best = { x: game.maze.start.x, y: game.maze.start.y, d: 0 };
  game.player.x = best.x + 0.5;
  game.player.y = best.y + 0.5;
  game.player.facing = { x: 1, y: 0 };
  game.trail = [];
  let cx = game.maze.start.x;
  let cy = game.maze.start.y;
  // Walk the trail greedily toward the player for an honest ink line.
  for (let step = 0; step < 220 && (cx !== best.x || cy !== best.y); step++) {
    game.trail.push({ x: cx + 0.5, y: cy + 0.5 });
    let moved = false;
    for (const [dx, dy] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (game.maze.walls.has(key(nx, ny))) continue;
      const here = Math.abs(cx - best.x) + Math.abs(cy - best.y);
      const there = Math.abs(nx - best.x) + Math.abs(ny - best.y);
      if (there < here) {
        cx = nx;
        cy = ny;
        moved = true;
        break;
      }
    }
    if (!moved) break;
  }
  game.trail.push({ x: game.player.x, y: game.player.y });
  return best;
}

function floodTo(game, front) {
  game.tideFront = front;
}

export function stageShot(game, name, helpers) {
  const { startDepth, revealAround, showBanner, burst } = helpers;
  game.frozen = true;
  game.now = 42;

  if (name === "title") {
    startDepth(0);
    game.scene = "title";
    revealFraction(game, 0.55);
    floodTo(game, 7);
    game.steps = 0;
    game.timeLeft = 150;
    game.banner = "";
    return;
  }

  if (name === "tools") {
    startDepth(2);
    const spot = placePlayerAtDistance(game, 34);
    revealFraction(game, 0.52);
    revealAround(game.player.x, game.player.y, 3);
    floodTo(game, 9);
    game.elapsed = 71;
    game.timeLeft = 109;
    game.steps = 168;
    game.sealsHeld = 1;
    game.maze.seals[0].taken = true;
    game.hearts = 3;
    game.flares = 2;
    game.chalk = 3;
    game.flare = { x: game.player.x + 2.4, y: game.player.y - 0.4, vx: 0, vy: 0, life: 2 };
    revealAround(game.flare.x, game.flare.y, 3.4);
    for (const [dx, dy] of [[-3, 1], [0, 3], [3, 2]]) {
      const x = spot.x + dx;
      const y = spot.y + dy;
      if (!game.maze.walls.has(key(x, y))) game.chalkMarks.add(key(x, y));
    }
    let cracksShown = 0;
    for (const crack of game.maze.cracks.values()) {
      if (cracksShown >= 2) break;
      if (Math.abs(crack.x - spot.x) + Math.abs(crack.y - spot.y) < 8) {
        crack.state = cracksShown ? "gone" : "breaking";
        game.explored.add(key(crack.x, crack.y));
        cracksShown++;
      }
    }
    if (game.eels[0]) {
      game.eels[0].x = game.player.x + 3.6;
      game.eels[0].y = game.player.y + 0.5;
      game.eels[0].dir = { x: 1, y: 0 };
      game.eels[0].scared = 2;
      game.explored.add(key(Math.floor(game.eels[0].x), Math.floor(game.eels[0].y)));
    }
    burst(game.flare.x, game.flare.y, "#ffd76a", 18);
    showBanner("Flare away — the atlas remembers what it sees", 99);
    game.scene = "playing";
    return;
  }

  if (name === "gate") {
    startDepth(2);
    game.player.x = game.maze.gate.x + 0.5;
    game.player.y = game.maze.gate.y + 1.4;
    if (game.maze.walls.has(key(game.maze.gate.x, game.maze.gate.y + 1))) {
      game.player.y = game.maze.gate.y + 0.5;
    }
    game.player.facing = { x: 0, y: -1 };
    revealFraction(game, 0.97);
    floodTo(game, 16);
    game.elapsed = 118;
    game.timeLeft = 62;
    game.steps = 286;
    game.sealsHeld = 3;
    for (const seal of game.maze.seals) seal.taken = true;
    game.gateOpen = true;
    game.hearts = 2;
    game.flares = 2;
    game.chalk = 4;
    game.grade = "A";
    burst(game.maze.gate.x + 0.5, game.maze.gate.y + 0.5, "#ffc93c", 26);
    showBanner("Every seal lifted — the gold gate stands open", 99);
    game.scene = "cleared";
    return;
  }

  // Cover: depth III mid-run, everything the game is in one frame.
  startDepth(2);
  const spot = placePlayerAtDistance(game, 38);
  revealFraction(game, 0.62);
  revealAround(game.player.x, game.player.y, 3);
  floodTo(game, 13);
  game.elapsed = 73;
  game.timeLeft = 107;
  game.steps = 214;
  game.sealsHeld = 2;
  game.maze.seals[0].taken = true;
  game.maze.seals[1].taken = true;
  game.hearts = 2;
  game.flares = 2;
  game.chalk = 4;
  if (game.eels[0]) {
    game.eels[0].x = game.player.x - 2.1;
    game.eels[0].y = game.player.y + 0.1;
    game.eels[0].dir = { x: 1, y: 0 };
    game.explored.add(key(Math.floor(game.eels[0].x), Math.floor(game.eels[0].y)));
  }
  if (game.eels[1]) {
    game.eels[1].x = Math.min(game.maze.cols - 2, spot.x + 6) + 0.5;
    game.eels[1].y = Math.max(1, spot.y - 5) + 0.5;
    game.eels[1].dir = { x: -1, y: 0 };
  }
  showBanner("The tide is coming in — watch the blue", 99);
  game.scene = "playing";
}
