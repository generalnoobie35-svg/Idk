export class GameAudio {
  private ctx?: AudioContext;
  enabled = true;
  volume = 0.35;
  private getContext() {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }
  tone(freq: number, duration = 0.08, type: OscillatorType = 'square', gain = 0.12) {
    if (!this.enabled) return;
    const c = this.getContext(), osc = c.createOscillator(), amp = c.createGain();
    osc.type = type; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain * this.volume, c.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(amp); amp.connect(c.destination); osc.start(); osc.stop(c.currentTime + duration);
  }
  shot() { this.tone(105, .11, 'sawtooth', .22); }
  reload() { this.tone(380, .07, 'triangle'); setTimeout(() => this.tone(230, .08, 'triangle'), 120); }
  hit() { this.tone(720, .045, 'sine', .1); }
  click() { this.tone(520, .035, 'square', .06); }
  step() { this.tone(78, .025, 'triangle', .035); }
}
export const audio = new GameAudio();
