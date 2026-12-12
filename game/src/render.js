// Drawing the drowned city: raised stone walls, wet sand corridors,
// blue water claiming the south, and one warm colour reserved for
// the way out so the eye can always find it.
import { VIEW, MAZE_BOX, PANEL_BOX, PALETTE, DEPTHS } from "./config.js";
import { key } from "./maze-generator.js";
import { drawAtlasPanel } from "./atlas-map.js";
import { drawHud, drawBanner, formatClock } from "./hud.js";

const ROMAN = ["I", "II", "III", "IV", "V"];

export function drawGame(ctx, game) {
  ctx.save();
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (game.shake > 0) {
    const jolt = game.shake * 14;
    ctx.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
  }
  drawMaze(ctx, game);
  drawAtlasPanel(ctx, game);
  drawHud(ctx, game, ROMAN);
  drawBanner(ctx, game);
  if (game.scene === "title") drawTitle(ctx, game);
  if (game.scene === "paused") drawVeil(ctx, "PAUSED", "P to keep charting · R restarts this depth");
  if (game.scene === "cleared") drawCleared(ctx, game, ROMAN);
  if (game.scene === "drowned") drawDrowned(ctx, game);
  if (game.scene === "victory") drawVictory(ctx, game);
  ctx.restore();
}

function geometry(game) {
  const s = Math.min(MAZE_BOX.w / game.maze.cols, MAZE_BOX.h / game.maze.rows);
  return {
    s,
    x: MAZE_BOX.x + (MAZE_BOX.w - s * game.maze.cols) / 2,
    y: MAZE_BOX.y + (MAZE_BOX.h - s * game.maze.rows) / 2,
  };
}

function drawMaze(ctx, game) {
  const { maze } = game;
  const g = geometry(game);
  const px = (cx) => g.x + cx * g.s;
  const py = (cy) => g.y + cy * g.s;

  ctx.fillStyle = "#0a1f2a";
  roundRect(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.w + 12, MAZE_BOX.h + 12, 14);
  ctx.fill();

  // Corridor floors first, with a wet checker so routes read at a glance.
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (maze.walls.has(key(x, y))) continue;
      ctx.fillStyle = (x + y) % 2 ? PALETTE.floorA : PALETTE.floorB;
      ctx.fillRect(px(x), py(y), g.s + 1, g.s + 1);
      const crack = maze.cracks.get(key(x, y));
      if (crack) drawCrack(ctx, crack, px(x), py(y), g.s, game.now);
      const current = maze.currents.get(key(x, y));
      if (current) drawCurrent(ctx, current, px(x), py(y), g.s, game.now);
      if (game.chalkMarks.has(key(x, y))) drawChalk(ctx, px(x), py(y), g.s);
    }
  }

  drawGate(ctx, game, px(maze.gate.x), py(maze.gate.y), g.s);
  for (const seal of maze.seals)
    if (!seal.taken) drawSeal(ctx, px(seal.x), py(seal.y), g.s, game.now);

  // Flooded corridors: translucent blue with a moving foam edge.
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const d = game.tideDist.get(key(x, y));
      if (d === undefined || d > game.tideFront) continue;
      ctx.fillStyle = PALETTE.water;
      ctx.fillRect(px(x), py(y), g.s + 1, g.s + 1);
      ctx.strokeStyle = "rgba(190,235,255,0.75)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const wave = Math.sin(game.now * 3 + x * 1.3 + y) * g.s * 0.08;
      ctx.moveTo(px(x) + 2, py(y) + g.s * 0.35 + wave);
      ctx.quadraticCurveTo(px(x) + g.s / 2, py(y) + g.s * 0.2 + wave, px(x) + g.s - 2, py(y) + g.s * 0.35 + wave);
      ctx.stroke();
      if ((x * 7 + y * 13) % 5 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(px(x) + g.s * 0.7, py(y) + g.s * (0.65 - ((game.now * 0.25 + x * 0.1) % 0.4)), 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Walls as raised blocks: bright top, dark southern face, cast shadow.
  const lift = Math.max(4, g.s * 0.24);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!maze.walls.has(key(x, y))) continue;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(px(x) + 3, py(y) + lift + 3, g.s, g.s);
      ctx.fillStyle = PALETTE.wallFace;
      ctx.fillRect(px(x), py(y) + lift, g.s + 1, g.s - lift + 1);
      ctx.fillStyle = (x * 3 + y * 5) % 4 === 0 ? "#35807a" : PALETTE.wallTop;
      ctx.fillRect(px(x), py(y), g.s + 1, g.s - lift + 1);
      ctx.fillStyle = PALETTE.wallEdge;
      ctx.fillRect(px(x), py(y), g.s + 1, 2.5);
      if ((x + y * 2) % 6 === 0) {
        ctx.fillStyle = "rgba(140,220,170,0.5)";
        ctx.beginPath();
        ctx.arc(px(x) + g.s * 0.3, py(y) + g.s * 0.35, g.s * 0.13, 0, Math.PI * 2);
        ctx.arc(px(x) + g.s * 0.55, py(y) + g.s * 0.3, g.s * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (game.flare) drawFlare(ctx, game, px(game.flare.x), py(game.flare.y), g.s);
  for (const eel of game.eels) drawEel(ctx, eel, px(eel.x), py(eel.y), g.s, game.now);
  drawPlayer(ctx, game, px(game.player.x), py(game.player.y), g.s);

  for (const p of game.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Lantern light: the city dims away from the cartographer, never to black.
  const lx = px(game.player.x);
  const ly = py(game.player.y);
  const glow = ctx.createRadialGradient(lx, ly, g.s * 1.2, lx, ly, g.s * 10);
  glow.addColorStop(0, "rgba(255,190,90,0.20)");
  glow.addColorStop(0.45, "rgba(4,20,32,0.05)");
  glow.addColorStop(1, "rgba(3,14,24,0.34)");
  ctx.fillStyle = glow;
  ctx.fillRect(MAZE_BOX.x, MAZE_BOX.y, MAZE_BOX.w, MAZE_BOX.h);
  if (game.flare) {
    const fx = px(game.flare.x);
    const fy = py(game.flare.y);
    const flareGlow = ctx.createRadialGradient(fx, fy, 4, fx, fy, g.s * 4.2);
    flareGlow.addColorStop(0, "rgba(255,225,140,0.55)");
    flareGlow.addColorStop(1, "rgba(255,180,60,0)");
    ctx.fillStyle = flareGlow;
    ctx.fillRect(fx - g.s * 4.2, fy - g.s * 4.2, g.s * 8.4, g.s * 8.4);
  }
}

function drawGate(ctx, game, x, y, s) {
  const open = game.gateOpen;
  const pulse = 0.75 + Math.sin(game.now * 4) * 0.25;
  ctx.save();
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = open ? 26 * pulse : 18;
  ctx.fillStyle = open ? "#ffe9a3" : "#d99a1f";
  roundRect(ctx, x + s * 0.08, y - s * 0.28, s * 0.84, s * 1.28, s * 0.4);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = open ? "#fff7d6" : "#8a6414";
  roundRect(ctx, x + s * 0.24, y - s * 0.1, s * 0.52, s * 1.1, s * 0.26);
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldDark;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + s * (0.34 + i * 0.16), y - s * 0.02);
    ctx.lineTo(x + s * (0.34 + i * 0.16), y + s * 0.98);
    ctx.stroke();
  }
  if (!open) {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x + s / 2, y + s * 0.48, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5e430d";
    ctx.beginPath();
    ctx.arc(x + s / 2, y + s * 0.44, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + s / 2 - 2, y + s * 0.46, 4, s * 0.14);
  }
  ctx.restore();
  ctx.font = "bold " + Math.max(16, s * 0.5) + "px Georgia, serif";
  ctx.textAlign = "center";
  const label = open ? "EXIT OPEN" : "EXIT";
  const labelW = ctx.measureText(label).width + 16;
  ctx.fillStyle = "rgba(5,24,34,0.88)";
  roundRect(ctx, x + s / 2 - labelW / 2, y - s * 0.95, labelW, Math.max(22, s * 0.62), 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(label, x + s / 2, y - s * 0.95 + Math.max(17, s * 0.47));
}

function drawSeal(ctx, x, y, s, now) {
  const bob = Math.sin(now * 3.2 + x) * s * 0.06;
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2 + bob);
  ctx.rotate(Math.sin(now * 2 + y) * 0.25);
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.34);
  ctx.lineTo(s * 0.26, 0);
  ctx.lineTo(0, s * 0.34);
  ctx.lineTo(-s * 0.26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrack(ctx, crack, x, y, s, now) {
  if (crack.state === "gone") {
    ctx.fillStyle = "#241a10";
    ctx.fillRect(x, y, s + 1, s + 1);
    ctx.fillStyle = "rgba(120,190,230,0.5)";
    ctx.fillRect(x + 3, y + s * 0.7, s - 6, 3);
    return;
  }
  ctx.strokeStyle = crack.state === "breaking" ? "#7a2d12" : "#6d5836";
  ctx.lineWidth = crack.state === "breaking" ? 3 : 2;
  const jitter = crack.state === "breaking" ? Math.sin(now * 40) * 1.5 : 0;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.15 + jitter, y + s * 0.2);
  ctx.lineTo(x + s * 0.45, y + s * 0.48);
  ctx.lineTo(x + s * 0.35, y + s * 0.82);
  ctx.moveTo(x + s * 0.45, y + s * 0.48);
  ctx.lineTo(x + s * 0.82, y + s * 0.38);
  ctx.moveTo(x + s * 0.45, y + s * 0.48);
  ctx.lineTo(x + s * 0.72, y + s * 0.8);
  ctx.stroke();
}

function drawCurrent(ctx, current, x, y, s, now) {
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.rotate(Math.atan2(current.dir.y, current.dir.x));
  ctx.strokeStyle = "rgba(30,110,160,0.85)";
  ctx.lineWidth = 3;
  const slide = ((now * 0.9) % 0.3) - 0.15;
  for (const off of [-0.18, 0.08]) {
    ctx.beginPath();
    ctx.moveTo(s * (off + slide), -s * 0.18);
    ctx.lineTo(s * (off + 0.16 + slide), 0);
    ctx.lineTo(s * (off + slide), s * 0.18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawChalk(ctx, x, y, s) {
  ctx.strokeStyle = PALETTE.chalk;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + s * 0.28, y + s * 0.28);
  ctx.lineTo(x + s * 0.72, y + s * 0.72);
  ctx.moveTo(x + s * 0.72, y + s * 0.28);
  ctx.lineTo(x + s * 0.28, y + s * 0.72);
  ctx.stroke();
}

function drawFlare(ctx, game, x, y, s) {
  ctx.save();
  ctx.shadowColor = "#ffd76a";
  ctx.shadowBlur = 30;
  ctx.fillStyle = "#fff6cf";
  ctx.beginPath();
  ctx.arc(x, y, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEel(ctx, eel, x, y, s, now) {
  const angle = Math.atan2(eel.dir.y, eel.dir.x);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  for (let i = 4; i >= 0; i--) {
    const wiggle = Math.sin(now * 9 + eel.phase + i * 1.1) * s * 0.09;
    ctx.fillStyle = i === 0 ? "#a8f0ae" : "#4fae63";
    ctx.beginPath();
    ctx.ellipse(-i * s * 0.2, wiggle, s * (0.24 - i * 0.025), s * (0.17 - i * 0.018), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#12351c";
  ctx.beginPath();
  ctx.arc(s * 0.1, -s * 0.08, 2.6, 0, Math.PI * 2);
  ctx.arc(s * 0.1, s * 0.08, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  for (const off of [-0.07, 0, 0.07]) {
    ctx.beginPath();
    ctx.moveTo(s * 0.24, s * off);
    ctx.lineTo(s * 0.34, s * (off + 0.03));
    ctx.lineTo(s * 0.24, s * (off + 0.06));
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, game, x, y, s) {
  const p = game.player;
  if (p.iframes > 0 && Math.floor(game.now * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.34, s * 0.3, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Orange cloak: the one warm figure against teal stone and blue water.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.42);
  ctx.quadraticCurveTo(x + s * 0.34, y - s * 0.1, x + s * 0.28, y + s * 0.36);
  ctx.quadraticCurveTo(x, y + s * 0.24, x - s * 0.28, y + s * 0.36);
  ctx.quadraticCurveTo(x - s * 0.34, y - s * 0.1, x, y - s * 0.42);
  ctx.fill();
  ctx.fillStyle = "#f6c99b";
  ctx.beginPath();
  ctx.arc(x, y - s * 0.3, s * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a2d12";
  ctx.beginPath();
  ctx.arc(x, y - s * 0.38, s * 0.18, Math.PI, Math.PI * 2);
  ctx.fill();
  // Lantern held toward the facing direction.
  const lx = x + p.facing.x * s * 0.42;
  const ly = y + p.facing.y * s * 0.3 + s * 0.05;
  ctx.strokeStyle = "#5e430d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + p.facing.x * s * 0.18, y);
  ctx.lineTo(lx, ly - s * 0.12);
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = "#ffcf6a";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#ffe9a3";
  roundRect(ctx, lx - s * 0.11, ly - s * 0.14, s * 0.22, s * 0.28, 4);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawVeil(ctx, title, line) {
  ctx.fillStyle = "rgba(4,16,24,0.72)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = "center";
  ctx.font = "bold 64px Georgia, serif";
  ctx.fillText(title, VIEW.width / 2, 330);
  ctx.font = "26px Georgia, serif";
  ctx.fillText(line, VIEW.width / 2, 390);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = "rgba(4,16,24,0.55)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.gold;
  ctx.font = "bold 68px Georgia, serif";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 18;
  ctx.fillText("THE DROWNING ATLAS", 470, 238);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "italic 30px Georgia, serif";
  ctx.fillText("Chart the sunken city. Lift its brass seals. Leave before the tide does.", 470, 292);
  ctx.font = "25px Georgia, serif";
  const lines = [
    "WASD / arrows — move        SHIFT — dash        F or click — flare",
    "C or right-click — chalk mark        P — pause        R — restart        M — mute",
    "Your atlas fills in as you walk. Blue water closes corridors behind you.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 470, 372 + i * 44));
  ctx.fillStyle = PALETTE.gold;
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText("Click or press Enter to begin Depth I", 470, 560);
}

function statBlock(ctx, game, heading, lines) {
  ctx.fillStyle = "rgba(4,16,24,0.62)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.gold;
  ctx.font = "bold 54px Georgia, serif";
  ctx.fillText(heading, 460, 218);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "29px Georgia, serif";
  lines.forEach((line, i) => ctx.fillText(line, 460, 300 + i * 48));
}

function drawCleared(ctx, game, roman) {
  statBlock(ctx, game, "DEPTH " + roman[game.depthIndex] + " CHARTED", [
    "Time " + formatClock(game.elapsed) + "   ·   Steps " + game.steps + "   ·   Seals " + game.sealsHeld + "/" + game.maze.seals.length,
    "Hearts left " + game.hearts + "   ·   Flares " + game.flares + "   ·   Chalk " + game.chalk,
    "Grade  " + game.grade,
    "Next: DEPTH " + roman[game.depthIndex + 1] + " — " + DEPTHS[game.depthIndex + 1].name,
    "Press Enter to go deeper",
  ]);
}

function drawDrowned(ctx, game) {
  statBlock(ctx, game, "THE ATLAS DROWNS", [
    game.endReason || "The water finished the map.",
    "Depth " + ROMAN[game.depthIndex] + "   ·   Time " + formatClock(game.elapsed) + "   ·   Steps " + game.steps,
    "Seals " + game.sealsHeld + "/" + game.maze.seals.length + "   ·   Charted " + chartedPercent(game) + "% of the city",
    "Press R to chart it again",
  ]);
}

function drawVictory(ctx, game) {
  statBlock(ctx, game, "THE ATLAS IS COMPLETE", [
    "All five depths charted and escaped.",
    "Total time " + formatClock(game.totalTime) + "   ·   Total steps " + game.totalSteps,
    "Final grade  " + game.grade,
    "Press R for a new expedition",
  ]);
}

export function chartedPercent(game) {
  let open = 0;
  let seen = 0;
  for (let y = 0; y < game.maze.rows; y++)
    for (let x = 0; x < game.maze.cols; x++) {
      if (game.maze.walls.has(key(x, y))) continue;
      open++;
      if (game.explored.has(key(x, y))) seen++;
    }
  return open ? Math.round((seen / open) * 100) : 0;
}

export { PANEL_BOX };
