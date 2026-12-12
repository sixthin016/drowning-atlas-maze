// Keyboard and mouse, translated into intentions the game loop reads.
export const input = {
  keys: new Set(),
  mouse: { x: 640, y: 360, down: false },
  pressed: new Set(),
};

const PREVENT = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", " "]);

export function listenInput(canvas, onAnyKey) {
  window.addEventListener("keydown", (event) => {
    const name = event.key.toLowerCase();
    if (PREVENT.has(name)) event.preventDefault();
    if (!event.repeat) input.pressed.add(name);
    input.keys.add(name);
    onAnyKey(name);
  });
  window.addEventListener("keyup", (event) => input.keys.delete(event.key.toLowerCase()));
  canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener("mousedown", (event) => {
    input.mouse.down = true;
    input.pressed.add(event.button === 2 ? "mouse-right" : "mouse-left");
    onAnyKey("mouse");
  });
  window.addEventListener("mouseup", () => { input.mouse.down = false; });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
}

export function moveVector() {
  let x = 0;
  let y = 0;
  if (input.keys.has("a") || input.keys.has("arrowleft")) x -= 1;
  if (input.keys.has("d") || input.keys.has("arrowright")) x += 1;
  if (input.keys.has("w") || input.keys.has("arrowup")) y -= 1;
  if (input.keys.has("s") || input.keys.has("arrowdown")) y += 1;
  const length = Math.hypot(x, y);
  return length ? { x: x / length, y: y / length } : { x: 0, y: 0 };
}

export function takePress(name) {
  if (!input.pressed.has(name)) return false;
  input.pressed.delete(name);
  return true;
}

export function clearPresses() {
  input.pressed.clear();
}
