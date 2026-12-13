// audio.js — every sound synthesized with WebAudio: sword swings, bow
// shots, fireball booms, healing chimes, UI ticks and a quiet lute-ish
// arpeggio under the battle. No audio files, nothing fetched.

let ctx = null;
let muted = false;
let musicTimer = null;
let chordStep = 0;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 1200, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  unlock() { ensure(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { noise(0.12, 0.05, 500); tone(220, 0.1, 'triangle', 0.04, 180); },
  swing() { noise(0.14, 0.09, 2400); },
  bow() { tone(900, 0.16, 'sawtooth', 0.03, 300); noise(0.1, 0.05, 3000); },
  hit() { noise(0.16, 0.16, 700); tone(140, 0.18, 'square', 0.08, 70); },
  crit() { noise(0.25, 0.2, 900); tone(1200, 0.3, 'square', 0.07, 200); tone(90, 0.35, 'sine', 0.18, 45); },
  miss() { noise(0.18, 0.07, 3200); },
  fireball() { noise(0.55, 0.22, 300); tone(80, 0.55, 'sine', 0.2, 38); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.07, null, i * 0.09)); },
  poison() { tone(340, 0.3, 'sawtooth', 0.05, 170); },
  death() { tone(300, 0.5, 'triangle', 0.1, 60); noise(0.4, 0.08, 400); },
  levelup() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, null, i * 0.11)); },
  turn() { tone(392, 0.22, 'triangle', 0.08); tone(587, 0.3, 'triangle', 0.08, null, 0.13); },
  enemyTurn() { tone(233, 0.3, 'triangle', 0.09); tone(175, 0.4, 'triangle', 0.09, null, 0.15); },
  victory() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.16)); },
  defeat() { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.6, 'triangle', 0.1, null, i * 0.22)); },
  coin() { tone(988, 0.12, 'square', 0.05); tone(1319, 0.25, 'square', 0.05, null, 0.09); },
  error() { tone(160, 0.18, 'square', 0.06, 120); },
};

// A slow minor arpeggio — plucked-string triangles over a low root.
const CHORDS = [[110, 220, 262, 330], [87, 175, 220, 262], [98, 196, 247, 294], [110, 220, 262, 349]];
export function startMusic() {
  if (musicTimer || !ensure()) return;
  const playBar = () => {
    if (!muted) {
      const chord = CHORDS[chordStep % CHORDS.length];
      chordStep++;
      tone(chord[0], 2.6, 'sine', 0.05);
      chord.slice(1).forEach((f, i) => tone(f, 1.1, 'triangle', 0.035, null, 0.35 + i * 0.42));
      tone(chord[3] * 2, 0.8, 'triangle', 0.02, null, 1.7);
    }
  };
  playBar();
  musicTimer = setInterval(playBar, 2900);
}
