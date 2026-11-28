// Every sound is synthesised here: no files, no samples. Short blips for digging and placing, cracks
// and rumbles for a failing tower, a bright chime for a keelstone, a low tide under the music.

let shared = null;

/** One speaker for the whole page, so a restart never opens a second AudioContext. */
export function sharedSfx() {
  if (!shared) shared = createSfx();
  return shared;
}

export function createSfx() {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let musicTimer = 0;
  let noteIndex = 0;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.34;
    musicBus.connect(master);
  }

  function tone(freq, dur, options = {}) {
    if (!ctx) return;
    const { type = 'sine', gain = 0.18, slide = 0, delay = 0, bus = master } = options;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), start + dur);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.02, dur * 0.3));
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp).connect(bus);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function hiss(dur, options = {}) {
    if (!ctx) return;
    const { gain = 0.12, freq = 900, q = 1.1, delay = 0, sweep = 0 } = options;
    const start = ctx.currentTime + delay;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < frames; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.6 + white * 0.4;
      data[i] = last;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, start);
    if (sweep !== 0) filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq + sweep), start + dur);
    filter.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    source.connect(filter).connect(amp).connect(master);
    source.start(start);
  }

  const SCALE = [220, 261.63, 293.66, 349.23, 392, 440];

  return {
    ensure,
    muted: () => muted,
    toggleMuted() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    /** A soft pad and a slow arpeggio: after each delivery the key climbs a step. */
    music(dt, delivered) {
      if (!ctx || muted) return;
      musicTimer -= dt;
      if (musicTimer > 0) return;
      musicTimer = 1.5;
      const shift = Math.min(4, delivered);
      const freq = SCALE[(noteIndex * 3 + shift) % SCALE.length];
      noteIndex += 1;
      tone(freq, 1.6, { type: 'triangle', gain: 0.055, bus: musicBus });
      tone(freq * 1.5, 1.2, { type: 'sine', gain: 0.03, bus: musicBus, delay: 0.18 });
      if (noteIndex % 4 === 1) tone(110 - shift * 4, 3.2, { type: 'sine', gain: 0.06, bus: musicBus });
    },
    dig(kind) {
      hiss(0.1, { gain: 0.09, freq: kind === 'slate' ? 1400 : 800, q: 1.4 });
    },
    place() {
      tone(180, 0.09, { type: 'square', gain: 0.09, slide: -40 });
      hiss(0.06, { gain: 0.05, freq: 2200 });
    },
    crack() {
      tone(240, 0.06, { type: 'sawtooth', gain: 0.05, slide: -90 });
      hiss(0.07, { gain: 0.05, freq: 3000 });
    },
    collapse() {
      hiss(0.5, { gain: 0.16, freq: 420, sweep: -300, q: 0.6 });
      tone(70, 0.5, { type: 'sine', gain: 0.16, slide: -30 });
    },
    pickup() {
      tone(660, 0.09, { type: 'triangle', gain: 0.08, slide: 220 });
    },
    deliver() {
      tone(523.25, 0.2, { type: 'triangle', gain: 0.13 });
      tone(784, 0.3, { type: 'triangle', gain: 0.11, delay: 0.1 });
      tone(1046.5, 0.45, { type: 'sine', gain: 0.09, delay: 0.2 });
    },
    hurt() {
      tone(140, 0.24, { type: 'sawtooth', gain: 0.16, slide: -80 });
      hiss(0.2, { gain: 0.1, freq: 600 });
    },
    win() {
      [523.25, 659.25, 784, 1046.5].forEach((f, i) => tone(f, 0.6, { type: 'triangle', gain: 0.12, delay: i * 0.13 }));
    },
    lose() {
      [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, 0.55, { type: 'sine', gain: 0.14, delay: i * 0.16 }));
      hiss(0.9, { gain: 0.08, freq: 300 });
    },
    /** The gloam's warning, once every few seconds when it gets close. */
    gloamPulse() {
      tone(58, 0.7, { type: 'sine', gain: 0.16, slide: 12 });
      hiss(0.5, { gain: 0.05, freq: 220, q: 0.7 });
    },
  };
}
