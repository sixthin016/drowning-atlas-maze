// The counted run, always on screen: depth, clock, seals, steps,
// hearts and tool stock, in type large enough to read shrunken.
import { VIEW, PALETTE, DEPTHS } from "./config.js";
import { roundRect } from "./render.js";

export function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
}

export function drawHud(ctx, game, roman) {
  ctx.fillStyle = "#0b2431";
  ctx.fillRect(0, 0, VIEW.width, 74);
  ctx.fillStyle = "#2e6b6a";
  ctx.fillRect(0, 74, VIEW.width, 3);

  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("DEPTH " + roman[game.depthIndex], 22, 48);
  ctx.font = "italic 20px Georgia, serif";
  ctx.fillStyle = "#bfe3d8";
  ctx.fillText(DEPTHS[game.depthIndex].name, 196, 48);

  const urgent = game.timeLeft < 30 && game.scene === "playing";
  ctx.textAlign = "center";
  ctx.fillStyle = urgent && Math.floor(game.now * 3) % 2 ? PALETTE.danger : PALETTE.paper;
  ctx.font = "bold 42px Georgia, serif";
  ctx.fillText(formatClock(game.timeLeft), 560, 52);
  ctx.font = "17px Georgia, serif";
  ctx.fillStyle = "#bfe3d8";
  ctx.fillText("before the bell", 560, 70);

  ctx.textAlign = "left";
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText("SEALS " + game.sealsHeld + "/" + game.maze.seals.length, 680, 48);
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText("STEPS " + game.steps, 830, 48);

  for (let i = 0; i < 3; i++) drawHeart(ctx, 990 + i * 40, 38, 15, i < game.hearts);

  ctx.font = "bold 24px Georgia, serif";
  ctx.fillStyle = "#ffd76a";
  ctx.fillText("FLARE " + game.flares, 1118, 34);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("CHALK " + game.chalk, 1118, 64);
}

function drawHeart(ctx, x, y, r, full) {
  ctx.fillStyle = full ? "#ff5a5a" : "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.85);
  ctx.bezierCurveTo(x - r * 1.25, y - r * 0.1, x - r * 0.55, y - r * 1.05, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.55, y - r * 1.05, x + r * 1.25, y - r * 0.1, x, y + r * 0.85);
  ctx.fill();
}

export function drawBanner(ctx, game) {
  if (!game.banner || game.now > game.bannerUntil || game.scene === "title") return;
  ctx.font = "bold 27px Georgia, serif";
  const width = ctx.measureText(game.banner).width + 56;
  const x = (VIEW.width - 360 - width) / 2 + 10;
  ctx.fillStyle = "rgba(5,24,34,0.88)";
  roundRect(ctx, x, 92, width, 48, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  roundRect(ctx, x, 92, width, 48, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = "center";
  ctx.fillText(game.banner, x + width / 2, 125);
}
