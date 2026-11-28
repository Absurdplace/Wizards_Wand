// Tiny synthesized lo-fi sounds (no audio files needed).

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'square', vol = 0.06, slideTo?: number) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(start: number, dur: number, vol = 0.05, hp = 1200) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + start;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  tap: () => tone(660, 0, 0.05, 'square', 0.035),
  blip: () => tone(880 + Math.random() * 120, 0, 0.03, 'square', 0.02),
  coin: (delay = 0) => { tone(988, delay, 0.07, 'square', 0.05); tone(1319, delay + 0.07, 0.16, 'square', 0.05); },
  bonus: (delay = 0) => { tone(784, delay, 0.08); tone(988, delay + 0.08, 0.08); tone(1568, delay + 0.16, 0.22); },
  thud: (delay = 0) => { tone(140, delay, 0.18, 'triangle', 0.14, 60); noise(delay, 0.08, 0.04, 400); },
  flip: () => { noise(0, 0.12, 0.06, 2500); tone(520, 0.05, 0.08, 'triangle', 0.04, 880); },
  laugh: (delay = 0) => { [740, 660, 588, 494].forEach((f, i) => tone(f, delay + i * 0.11, 0.09, 'square', 0.045, f * 0.94)); },
  grumble: (delay = 0) => { tone(196, delay, 0.18, 'sawtooth', 0.04, 165); tone(175, delay + 0.2, 0.25, 'sawtooth', 0.04, 147); },
  fanfare: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, i === 5 ? 0.5 : 0.11, 'square', 0.05)); },
  bong: (delay = 0) => { tone(196, delay, 2.2, 'sine', 0.12); tone(392, delay, 1.5, 'sine', 0.05); tone(587, delay, 0.9, 'triangle', 0.025); },
  tick: () => tone(1800, 0, 0.02, 'square', 0.012),
  thunder: (delay = 0) => { noise(delay, 1.6, 0.05, 60); tone(55, delay, 1.4, 'triangle', 0.07, 35); },
  boom: () => { noise(0, 0.45, 0.12, 120); tone(90, 0, 0.4, 'triangle', 0.16, 40); },
  whoosh: () => { noise(0, 0.3, 0.05, 3000); tone(400, 0, 0.25, 'sine', 0.03, 900); },
  reveal: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.12, 'square', 0.045)); },
  error: () => { tone(220, 0, 0.09, 'square', 0.05); tone(185, 0.1, 0.14, 'square', 0.05); },
};
