const Haptics = {
  enabled: true,
  pulse(p) { if (!this.enabled) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
};
const AudioEngine = {
  ctx: null,
  muted: false,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
    }
    if (this.ctx.state === 'suspended' && this.ctx.resume) { try { this.ctx.resume(); } catch (e) {} }
  },
  playTone(freq, type = 'sine', duration = 0.15, delay = 0, vol = 0.14) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(this.ctx.currentTime + delay);
    osc.stop(this.ctx.currentTime + delay + duration);
  },
  click() { Haptics.pulse(8); this.playTone(540, 'triangle', 0.065, 0, 0.1); },
  wrong() {
    Haptics.pulse([30, 40, 30]);
    this.playTone(190, 'sawtooth', 0.16, 0, 0.11);
    this.playTone(145, 'sawtooth', 0.2, 0.1, 0.11);
  },
  xp() {
    Haptics.pulse(15);
    this.playTone(587.33, 'sine', 0.11, 0, 0.13);
    this.playTone(880, 'sine', 0.2, 0.08, 0.13);
  },
  victory() {
    Haptics.pulse([25, 40, 25, 40, 70]);
    [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
      this.playTone(f, 'triangle', 0.24, i * 0.085, 0.15);
    });
  },
  smash() { Haptics.pulse(12); this.playTone(230, 'square', 0.08, 0, 0.11); }
};
