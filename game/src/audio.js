// Audio: synthesised WebAudio cues for every event — no audio files.
// The context is created on the first user input (browser autoplay rules);
// each cue is a short tone or filtered noise burst shaped by an envelope,
// from pearl-streak chimes that climb to the sentry-close warning.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      ctx = new AudioCtor();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, seconds, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    if (muted || !ensureContext()) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + seconds);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise(seconds, { freq = 800, gain = 0.1, delay = 0 } = {}) {
    if (muted || !ensureContext()) return;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(start);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    setMuted(value) { muted = value; },
    footstep(inWater) {
      if (inWater) noise(0.14, { freq: 900, gain: 0.07 });
      else noise(0.06, { freq: 500, gain: 0.035 });
    },
    splash() { noise(0.35, { freq: 1200, gain: 0.14 }); tone(220, 0.25, { slideTo: 90, gain: 0.06 }); },
    oilPickup() { tone(660, 0.12, { type: 'triangle', gain: 0.1 }); tone(990, 0.16, { type: 'triangle', gain: 0.1, delay: 0.08 }); },
    keyPickup() { [880, 1174, 1568].forEach((f, i) => tone(f, 0.18, { type: 'triangle', gain: 0.1, delay: i * 0.07 })); },
    gateOpen() { noise(0.5, { freq: 300, gain: 0.12 }); tone(140, 0.5, { type: 'sawtooth', slideTo: 70, gain: 0.05 }); tone(1318, 0.2, { gain: 0.07, delay: 0.35 }); },
    valveTurn() { tone(300, 0.4, { type: 'square', slideTo: 520, gain: 0.04 }); noise(0.7, { freq: 1600, gain: 0.08, delay: 0.15 }); },
    warningBell() { tone(1046, 0.5, { gain: 0.08 }); tone(1568, 0.4, { gain: 0.04 }); },
    deadEndThud() { tone(90, 0.22, { slideTo: 55, gain: 0.14 }); },
    // Still-air echo: a soft hollow knock and its return, quieter and
    // slower when the dead end is two cells off — heard before it is seen.
    deadEndEcho(dist = 1) {
      const gain = dist === 1 ? 0.075 : 0.045;
      const gap = dist === 1 ? 0.16 : 0.26;
      tone(196, 0.18, { type: 'triangle', slideTo: 147, gain });
      tone(147, 0.24, { type: 'triangle', slideTo: 110, gain: gain * 0.65, delay: gap });
      noise(0.12, { freq: 420, gain: gain * 0.5 });
    },
    doorOpen() { [523, 659, 784].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.1, delay: i * 0.1 })); },
    fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.42, { type: 'triangle', gain: 0.12, delay: i * 0.16 })); },
    pearlPickup(streak = 1) {
      // The chime climbs a step with every chained pearl.
      const lift = Math.pow(2, Math.min(6, streak - 1) / 6);
      [1318, 1760, 2349].forEach((f, i) => tone(f * lift, 0.16, { type: 'sine', gain: 0.09, delay: i * 0.06 }));
    },
    streakBonus() { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.2, { type: 'triangle', gain: 0.1, delay: i * 0.07 })); },
    depthChime() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.1, delay: i * 0.09 })); },
    sentryWarn() { tone(988, 0.11, { type: 'square', gain: 0.045 }); tone(740, 0.13, { type: 'square', gain: 0.045, delay: 0.12 }); },
    lowOil() { tone(440, 0.18, { type: 'triangle', gain: 0.09 }); tone(440, 0.18, { type: 'triangle', gain: 0.09, delay: 0.24 }); },
    currentSplash() { noise(0.3, { freq: 1400, gain: 0.1 }); tone(330, 0.22, { slideTo: 180, gain: 0.05 }); },
    sentryHit() { noise(0.25, { freq: 700, gain: 0.16 }); tone(196, 0.3, { type: 'sawtooth', slideTo: 82, gain: 0.1 }); },
    ambientDrip() { tone(1400 + Math.random() * 600, 0.09, { slideTo: 700, gain: 0.018 }); },
  };
}
