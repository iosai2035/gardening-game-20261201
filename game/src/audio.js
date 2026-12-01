// All sound is synthesised with WebAudio — no audio files, no network, nothing to
// load. Each effect is a few oscillators and a short envelope: a soft pluck for planting,
// filtered noise for the watering can, a bright pop for harvest, a two-note chime for
// coins, and a gentle birdsong arpeggio when a day ends. The context is created on the
// first user gesture, so browsers never block it; M mutes everything.

export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  /** A short tone: frequency, seconds, shape, and how loud. */
  function tone(freq, duration, type, volume, when = 0, slideTo = null) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  /** Filtered noise, for water: a burst of high frequencies that fades like a splash. */
  function splash(duration) {
    if (!context || muted) return;
    const start = context.currentTime;
    const length = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400;
    filter.Q.value = 0.8;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.5, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock,
    /** True when sound is off. */
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    plant() {
      if (!ensure()) return;
      tone(392, 0.12, 'triangle', 0.5);
      tone(523, 0.16, 'triangle', 0.4, 0.06);
    },
    water() {
      if (!ensure()) return;
      splash(0.5);
      tone(660, 0.2, 'sine', 0.15, 0.05, 880);
    },
    harvest() {
      if (!ensure()) return;
      tone(523, 0.1, 'square', 0.25);
      tone(784, 0.18, 'square', 0.22, 0.07);
    },
    coin() {
      if (!ensure()) return;
      tone(988, 0.1, 'sine', 0.4);
      tone(1319, 0.22, 'sine', 0.35, 0.08);
    },
    error() {
      if (!ensure()) return;
      tone(180, 0.16, 'sawtooth', 0.2, 0, 140);
    },
    dayEnd() {
      if (!ensure()) return;
      // A little birdsong arpeggio as the sun sets.
      tone(880, 0.12, 'sine', 0.25);
      tone(1109, 0.12, 'sine', 0.22, 0.1);
      tone(1319, 0.2, 'sine', 0.22, 0.2);
    },
    win() {
      if (!ensure()) return;
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, index) => tone(freq, 0.3, 'triangle', 0.4, index * 0.13));
    },
  };
}
