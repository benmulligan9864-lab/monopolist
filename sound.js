// ===== Sound effects (made with code, no audio files needed) =====
const Sound = {
  ctx: null,
  // each note: [frequency, duration, wave, volume, delay]
  SFX: {
    click:   [[660, 0.04, 'square', 0.025]],
    cash:    [[988, 0.07, 'square', 0.04], [1319, 0.18, 'square', 0.04, 0.07]],
    build:   [[150, 0.14, 'triangle', 0.18], [220, 0.12, 'triangle', 0.12, 0.09]],
    alert:   [[440, 0.14, 'sawtooth', 0.04], [330, 0.2, 'sawtooth', 0.04, 0.14]],
    achieve: [[523, 0.1, 'sine', 0.08], [659, 0.1, 'sine', 0.08, 0.1], [784, 0.1, 'sine', 0.08, 0.2], [1046, 0.3, 'sine', 0.08, 0.3]],
    bad:     [[220, 0.22, 'sawtooth', 0.05], [160, 0.3, 'sawtooth', 0.05, 0.2]],
    whistle: [[1180, 0.25, 'sine', 0.05], [1480, 0.35, 'sine', 0.04, 0.05]],
    takeover:[[392, 0.12, 'square', 0.05], [523, 0.12, 'square', 0.05, 0.12], [784, 0.35, 'square', 0.05, 0.24]],
  },
  play(name) {
    if (typeof S !== 'undefined' && S && S.settings && S.settings.muted) return;
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const notes = this.SFX[name]; if (!notes) return;
      const t0 = this.ctx.currentTime;
      notes.forEach(([f, d, type = 'sine', v = 0.06, delay = 0]) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(v, t0 + delay);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + d);
        o.connect(g); g.connect(this.ctx.destination);
        o.start(t0 + delay); o.stop(t0 + delay + d + 0.02);
      });
    } catch (e) { /* sound is optional */ }
  },
};
