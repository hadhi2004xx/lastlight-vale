// Synthesized sound for LASTLIGHT VALE: short oscillator blips, no
// audio files and no network. The context stays locked until the first
// key press or click (browser autoplay rules), and M toggles mute.
//
// The audio clock is used only to place notes on the sound card's own
// timeline; it never feeds the simulation, the RNG or any game state,
// so a muted or absent audio device changes nothing about a run.

// kind -> list of [waveform, startHz, endHz, seconds, delaySeconds]
const BLIPS = {
  chop: [['square', 170, 80, 0.07, 0]],
  mine: [['triangle', 940, 320, 0.06, 0], ['triangle', 1240, 480, 0.05, 0.05]],
  pick: [['sine', 620, 920, 0.08, 0]],
  build: [['triangle', 240, 380, 0.1, 0], ['triangle', 320, 470, 0.1, 0.09]],
  bite: [['sawtooth', 120, 55, 0.16, 0]],
  dawn: [['sine', 523, 523, 0.14, 0], ['sine', 784, 784, 0.2, 0.13]],
};

export function createSound() {
  let ctx = null;
  let muted = false;

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { ctx = new AC(); } catch { ctx = null; } }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }
  window.addEventListener('keydown', unlock);
  window.addEventListener('pointerdown', unlock);

  function blip(kind) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const notes = BLIPS[kind];
    if (!notes) return;
    const now = ctx.currentTime;
    for (const [wave, from, to, secs, delay] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + delay;
      osc.type = wave;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + secs);
      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + secs);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + secs + 0.02);
    }
  }

  function toggleMute() { muted = !muted; return muted; }

  return { blip, toggleMute, get muted() { return muted; }, get ready() { return !!ctx; } };
}
