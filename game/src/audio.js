// Sound effects synthesized with WebAudio: no audio files, nothing to load, fully offline.
// A gobble, a spotted alarm, a hit sting, a corn pop and a little escape jingle.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  /** One oscillator blip with an envelope; frequency may glide to `slideTo`. */
  function blip({ type = 'square', from = 440, to = null, at = 0, dur = 0.12, gain = 0.05 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + dur);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    gobble() {
      // A wobbly two-syllable gobble: quick pitch chops on a sawtooth.
      for (let i = 0; i < 5; i += 1) {
        blip({ type: 'sawtooth', from: 620 + (i % 2) * 160, to: 300, at: i * 0.055, dur: 0.06, gain: 0.035 });
      }
      blip({ type: 'sawtooth', from: 520, to: 240, at: 0.3, dur: 0.14, gain: 0.04 });
    },
    jump() {
      blip({ type: 'sine', from: 300, to: 660, dur: 0.11, gain: 0.04 });
    },
    corn() {
      blip({ type: 'triangle', from: 880, to: 1320, dur: 0.07, gain: 0.045 });
    },
    spotted() {
      blip({ type: 'square', from: 980, dur: 0.09, gain: 0.04 });
      blip({ type: 'square', from: 980, at: 0.13, dur: 0.09, gain: 0.04 });
    },
    hit() {
      blip({ type: 'sawtooth', from: 220, to: 60, dur: 0.28, gain: 0.07 });
    },
    caught() {
      blip({ type: 'triangle', from: 392, dur: 0.16, gain: 0.06 });
      blip({ type: 'triangle', from: 330, at: 0.16, dur: 0.16, gain: 0.06 });
      blip({ type: 'triangle', from: 262, at: 0.32, dur: 0.34, gain: 0.06 });
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => blip({ type: 'triangle', from: freq, at: i * 0.11, dur: 0.16, gain: 0.055 }));
    },
    thud() {
      blip({ type: 'sine', from: 140, to: 55, dur: 0.1, gain: 0.06 });
    },
    dash() {
      // A pepper-fire whoosh: a fast downward sweep with a hot edge.
      blip({ type: 'sawtooth', from: 900, to: 240, dur: 0.22, gain: 0.045 });
      blip({ type: 'sine', from: 1400, to: 500, dur: 0.18, gain: 0.03 });
    },
    ring() {
      // Two bright chimes, a feather's worth of sparkle.
      blip({ type: 'sine', from: 1568, dur: 0.1, gain: 0.04 });
      blip({ type: 'sine', from: 2093, at: 0.07, dur: 0.14, gain: 0.04 });
    },
    shave() {
      blip({ type: 'square', from: 1800, to: 2400, dur: 0.05, gain: 0.025 });
    },
    mission() {
      // A small fanfare: the plan, one errand richer.
      const notes = [659, 784, 988, 1319];
      notes.forEach((freq, i) => blip({ type: 'triangle', from: freq, at: i * 0.09, dur: 0.15, gain: 0.05 }));
    },
  };
}
