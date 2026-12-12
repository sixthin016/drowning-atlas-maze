// Procedural drowned-city layout: carved corridors, a few loops so a
// wrong turn is a detour rather than a dead sentence, and landmarks
// placed by walking distance so every seal is worth the swim.
import { makeRandom } from "./random.js";

export const key = (x, y) => x + "," + y;
export const DIRS = [
  { x: 1, y: 0, name: "east" },
  { x: -1, y: 0, name: "west" },
  { x: 0, y: 1, name: "south" },
  { x: 0, y: -1, name: "north" },
];

export function generateMaze(depth, seed) {
  const rng = makeRandom(seed);
  const { cols, rows } = depth;
  const walls = new Set();
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) walls.add(key(x, y));

  // Recursive backtracker over the odd lattice.
  const stack = [{ x: 1, y: 1 }];
  walls.delete(key(1, 1));
  const visited = new Set([key(1, 1)]);
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const options = DIRS.map((d) => ({ x: cell.x + d.x * 2, y: cell.y + d.y * 2, d }))
      .filter((n) => n.x > 0 && n.y > 0 && n.x < cols - 1 && n.y < rows - 1 && !visited.has(key(n.x, n.y)));
    if (!options.length) {
      stack.pop();
      continue;
    }
    const next = rng.pick(options);
    walls.delete(key(cell.x + next.d.x, cell.y + next.d.y));
    walls.delete(key(next.x, next.y));
    visited.add(key(next.x, next.y));
    stack.push({ x: next.x, y: next.y });
  }

  // Knock out a measured number of walls to create escape loops.
  let loops = depth.loops;
  let guard = 0;
  while (loops > 0 && guard++ < 400) {
    const x = 1 + rng.int(cols - 2);
    const y = 1 + rng.int(rows - 2);
    if (!walls.has(key(x, y))) continue;
    const horizontal = !walls.has(key(x - 1, y)) && !walls.has(key(x + 1, y));
    const vertical = !walls.has(key(x, y - 1)) && !walls.has(key(x, y + 1));
    if (horizontal !== vertical) {
      walls.delete(key(x, y));
      loops--;
    }
  }

  const start = { x: 1, y: rows - 2 };
  const dist = distances(walls, cols, rows, start);
  const open = [];
  for (let y = 1; y < rows - 1; y++)
    for (let x = 1; x < cols - 1; x++)
      if (!walls.has(key(x, y))) open.push({ x, y, d: dist.get(key(x, y)) ?? 0 });

  // The gate sits at the far end of the longest walk from the start.
  const byDistance = open.slice().sort((a, b) => b.d - a.d);
  const gate = { x: byDistance[0].x, y: byDistance[0].y };

  // Seals hide in far dead ends, spread apart from one another.
  const deadEnds = open.filter((c) => neighbours(walls, c).length === 1 && !(c.x === start.x && c.y === start.y));
  const sealPool = rng.shuffle(deadEnds.sort((a, b) => b.d - a.d).slice(0, 14));
  const seals = [];
  for (const cand of sealPool) {
    if (seals.length >= depth.seals) break;
    if (cand.x === gate.x && cand.y === gate.y) continue;
    if (seals.some((s) => Math.abs(s.x - cand.x) + Math.abs(s.y - cand.y) < 7)) continue;
    seals.push({ x: cand.x, y: cand.y, taken: false });
  }
  for (const cand of byDistance) {
    if (seals.length >= depth.seals) break;
    if (cand.x === gate.x && cand.y === gate.y) continue;
    if (seals.some((s) => s.x === cand.x && s.y === cand.y)) continue;
    seals.push({ x: cand.x, y: cand.y, taken: false });
  }

  const far = open.filter((c) => c.d > 12 && !(c.x === gate.x && c.y === gate.y));
  const eelSpawns = rng.shuffle(far).slice(0, depth.eels).map((c) => ({ x: c.x, y: c.y }));

  const middle = open.filter((c) => c.d > 5 && !seals.some((s) => s.x === c.x && s.y === c.y));
  const cracks = new Map();
  for (const c of rng.shuffle(middle).slice(0, depth.cracks))
    cracks.set(key(c.x, c.y), { x: c.x, y: c.y, state: "sound", timer: 0 });

  const currents = new Map();
  for (const c of rng.shuffle(middle).slice(0, depth.currents)) {
    const options = neighbours(walls, c);
    if (options.length) currents.set(key(c.x, c.y), { x: c.x, y: c.y, dir: rng.pick(options) });
  }

  return { cols, rows, walls, start, gate, seals, eelSpawns, cracks, currents, distFromStart: dist };
}

export function neighbours(walls, cell) {
  return DIRS.filter((d) => !walls.has(key(cell.x + d.x, cell.y + d.y)));
}

export function distances(walls, cols, rows, from) {
  const dist = new Map([[key(from.x, from.y), 0]]);
  const queue = [from];
  while (queue.length) {
    const cell = queue.shift();
    const d = dist.get(key(cell.x, cell.y));
    for (const dir of DIRS) {
      const nx = cell.x + dir.x;
      const ny = cell.y + dir.y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (walls.has(key(nx, ny)) || dist.has(key(nx, ny))) continue;
      dist.set(key(nx, ny), d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

// Distance from every corridor cell to the nearest breach in the
// southern sea wall: the order in which the tide will claim them.
export function tideDistances(maze) {
  const sources = [];
  for (let x = 1; x < maze.cols - 1; x += 4) {
    for (let y = maze.rows - 2; y > 0; y--) {
      if (!maze.walls.has(key(x, y))) {
        sources.push({ x, y });
        break;
      }
    }
  }
  const dist = new Map();
  const queue = [];
  for (const s of sources) {
    dist.set(key(s.x, s.y), 0);
    queue.push(s);
  }
  while (queue.length) {
    const cell = queue.shift();
    const d = dist.get(key(cell.x, cell.y));
    for (const dir of DIRS) {
      const nx = cell.x + dir.x;
      const ny = cell.y + dir.y;
      if (maze.walls.has(key(nx, ny)) || dist.has(key(nx, ny))) continue;
      dist.set(key(nx, ny), d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}
