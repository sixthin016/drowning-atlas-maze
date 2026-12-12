// Every sound is synthesised live: drips, chimes, a gate groaning open.
let context = null;
let muted = false;

export function wakeAudio() {
  if (!context) {
    try {
      context = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      context = null;
    }
  }
  if (context && context.state === "suspended") context.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, length, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
  if (!context || muted) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + length);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(context.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

export const sounds = {
  step() { tone(180 + Math.random() * 60, 0.07, "triangle", 0.018, 90); },
  seal() { tone(880, 0.35, "sine", 0.09); tone(1318, 0.45, "sine", 0.07, null, 0.09); },
  gateOpen() { tone(196, 0.9, "sawtooth", 0.05, 392); tone(784, 0.7, "sine", 0.08, null, 0.25); },
  locked() { tone(140, 0.18, "square", 0.05, 110); },
  hurt() { tone(520, 0.3, "sawtooth", 0.08, 160); },
  flare() { tone(300, 0.5, "sine", 0.07, 1500); },
  chalk() { tone(1200, 0.06, "triangle", 0.04, 800); },
  crack() { tone(90, 0.35, "square", 0.06, 45); },
  dash() { tone(500, 0.16, "triangle", 0.04, 950); },
  splash() { tone(240, 0.4, "triangle", 0.06, 70); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, "sine", 0.08, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, "triangle", 0.08, null, i * 0.18)); },
};
