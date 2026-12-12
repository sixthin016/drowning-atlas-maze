// Tuning for every depth of the atlas, plus the shared palette.
export const VIEW = { width: 1280, height: 720 };
export const MAZE_BOX = { x: 18, y: 86, w: 884, h: 612 };
export const PANEL_BOX = { x: 918, y: 86, w: 344, h: 612 };

export const DEPTHS = [
  { name: "The Shallow Steps", cols: 21, rows: 15, seals: 3, eels: 1, seconds: 150, tideDelay: 26, tideEvery: 2.6, loops: 7, cracks: 4, currents: 0 },
  { name: "The Sunken Market", cols: 25, rows: 17, seals: 3, eels: 2, seconds: 165, tideDelay: 22, tideEvery: 2.3, loops: 9, cracks: 7, currents: 0 },
  { name: "The Bell Vaults", cols: 27, rows: 19, seals: 3, eels: 2, seconds: 180, tideDelay: 18, tideEvery: 2.0, loops: 11, cracks: 10, currents: 5 },
  { name: "The Ink Galleries", cols: 31, rows: 21, seals: 3, eels: 3, seconds: 195, tideDelay: 15, tideEvery: 1.8, loops: 13, cracks: 13, currents: 8 },
  { name: "The Last Chart Room", cols: 33, rows: 23, seals: 4, eels: 4, seconds: 220, tideDelay: 12, tideEvery: 1.6, loops: 16, cracks: 16, currents: 11 },
];

export const PALETTE = {
  ink: "#07151d",
  deep: "#0b2431",
  wallTop: "#2e6b6a",
  wallFace: "#173f47",
  wallEdge: "#57a08b",
  floorA: "#c9b083",
  floorB: "#b89a6d",
  water: "rgba(38,132,196,0.72)",
  waterLine: "#9fdcff",
  gold: "#ffc93c",
  goldDark: "#b97a12",
  cloak: "#e4572e",
  paper: "#f2e3bb",
  chalk: "#ffffff",
  eel: "#7ee08a",
  danger: "#ff5a5a",
};

export const PLAYER = { radius: 0.32, speed: 4.35, dashSpeed: 8.6, dashTime: 0.16, dashCooldown: 1.15 };
export const START_STOCK = { flares: 3, chalk: 6, hearts: 3 };
