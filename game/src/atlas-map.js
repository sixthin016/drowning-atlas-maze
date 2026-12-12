// The atlas panel: parchment that inks itself in as corridors are
// walked, so the map filling up is the run's own progress bar.
import { PANEL_BOX, PALETTE } from "./config.js";
import { key } from "./maze-generator.js";
import { roundRect, chartedPercent } from "./render.js";

export function drawAtlasPanel(ctx, game) {
  const box = PANEL_BOX;
  ctx.fillStyle = "#102b38";
  roundRect(ctx, box.x - 6, box.y - 6, box.w + 12, box.h + 12, 14);
  ctx.fill();
  ctx.strokeStyle = "#2e6b6a";
  ctx.lineWidth = 2;
  roundRect(ctx, box.x - 6, box.y - 6, box.w + 12, box.h + 12, 14);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("A T L A S", box.x + box.w / 2, box.y + 38);
  ctx.font = "20px Georgia, serif";
  ctx.fillStyle = "#bfe3d8";
  ctx.fillText(chartedPercent(game) + "% charted", box.x + box.w / 2, box.y + 66);

  const { maze } = game;
  const mapW = box.w - 36;
  const mapH = 400;
  const s = Math.min(mapW / maze.cols, mapH / maze.rows);
  const ox = box.x + (box.w - s * maze.cols) / 2;
  const oy = box.y + 84;
  ctx.fillStyle = "#081a24";
  ctx.fillRect(ox - 4, oy - 4, s * maze.cols + 8, s * maze.rows + 8);

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const seen = game.explored.has(key(x, y));
      if (!seen) continue;
      if (maze.walls.has(key(x, y))) {
        ctx.fillStyle = "#26555a";
      } else {
        const d = game.tideDist.get(key(x, y));
        ctx.fillStyle = d !== undefined && d <= game.tideFront ? "#2a7fc4" : "#e8d5a3";
      }
      ctx.fillRect(ox + x * s, oy + y * s, s + 0.5, s + 0.5);
    }
  }

  // The walked trail, inked as a thin red thread.
  if (game.trail.length > 1) {
    ctx.strokeStyle = "rgba(228,87,46,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    game.trail.forEach((point, i) => {
      const x = ox + point.x * s;
      const y = oy + point.y * s;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  for (const mark of game.chalkMarks) {
    const [x, y] = mark.split(",").map(Number);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ox + x * s + 2, oy + y * s + 2);
    ctx.lineTo(ox + (x + 1) * s - 2, oy + (y + 1) * s - 2);
    ctx.moveTo(ox + (x + 1) * s - 2, oy + y * s + 2);
    ctx.lineTo(ox + x * s + 2, oy + (y + 1) * s - 2);
    ctx.stroke();
  }

  for (const seal of maze.seals) {
    if (seal.taken || !game.explored.has(key(seal.x, seal.y))) continue;
    diamond(ctx, ox + (seal.x + 0.5) * s, oy + (seal.y + 0.5) * s, Math.max(5, s * 0.42), PALETTE.gold);
  }
  // The gate beacon shows even through uncharted stone: worth finding.
  const gateX = ox + (maze.gate.x + 0.5) * s;
  const gateY = oy + (maze.gate.y + 0.5) * s;
  ctx.save();
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 14;
  diamond(ctx, gateX, gateY, Math.max(7, s * 0.55), game.gateOpen ? "#fff3c4" : PALETTE.gold);
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = "bold 17px Georgia, serif";
  ctx.fillText(game.gateOpen ? "EXIT OPEN" : "EXIT", gateX, gateY - Math.max(10, s * 0.7));

  for (const eel of game.eels) {
    if (!game.explored.has(key(Math.floor(eel.x), Math.floor(eel.y)))) continue;
    ctx.fillStyle = PALETTE.eel;
    ctx.beginPath();
    ctx.arc(ox + eel.x * s, oy + eel.y * s, Math.max(3.5, s * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.cloak;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox + game.player.x * s, oy + game.player.y * s, Math.max(5, s * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const legendY = oy + s * maze.rows + 34;
  ctx.textAlign = "left";
  ctx.font = "19px Georgia, serif";
  const legend = [
    [PALETTE.cloak, "you, with the lantern"],
    [PALETTE.gold, game.gateOpen ? "exit — open, run for it" : "exit — locked by seals"],
    ["#2a7fc4", "flooded corridor"],
    [PALETTE.eel, "tide eel"],
  ];
  legend.forEach(([colour, label], i) => {
    const y = legendY + i * 27;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(box.x + 30, y - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dcefe8";
    ctx.fillText(label, box.x + 48, y);
  });
}

function diamond(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.75, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.75, y);
  ctx.closePath();
  ctx.fill();
}
