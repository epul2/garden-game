// Tiny WebAudio sounds, oscillators only — no audio files, no network. A soft
// pluck for planting, a patter for watering, a little chime for harvest, and a
// low page-turn for the day ending. Everything is guarded: no audio context, no
// sound, no crash.

/** Make the sound board. Call unlock() from a user gesture first. */
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** One short tone: frequency slides from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, type, gainValue, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const start = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + seconds + 0.05);
    } catch {
      // A denied or suspended context stays silent.
    }
  }

  return {
    /** Call from a click or key press so the browser lets sound play. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    plant() {
      tone(320, 180, 0.14, 'triangle', 0.12);
    },
    water() {
      tone(900, 500, 0.1, 'sine', 0.07);
      tone(1100, 650, 0.1, 'sine', 0.05, 0.08);
      tone(800, 420, 0.12, 'sine', 0.05, 0.16);
    },
    harvest() {
      tone(523, 523, 0.1, 'sine', 0.1);
      tone(659, 659, 0.1, 'sine', 0.1, 0.09);
      tone(784, 784, 0.18, 'sine', 0.12, 0.18);
    },
    buy() {
      tone(700, 900, 0.08, 'square', 0.05);
    },
    denied() {
      tone(220, 160, 0.12, 'square', 0.05);
    },
    dayEnd() {
      tone(392, 392, 0.12, 'triangle', 0.08);
      tone(330, 330, 0.2, 'triangle', 0.08, 0.12);
    },
  };
}
