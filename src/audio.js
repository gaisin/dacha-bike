export class Sound {
  constructor() { this.b = {}; this.on = true; this.raw = {}; }
  async load() { const l = await fetch('assets/snd/index.json').then(r => r.json()); await Promise.all(Object.entries(l).map(async ([k, f]) => { this.raw[k] = await fetch('assets/snd/' + f).then(r => r.arrayBuffer()); })); }
  async start() {
    if (this.ctx) return this.ctx.resume(); const c = this.ctx = new AudioContext(), m = this.master = c.createGain(); m.gain.value = 0; m.connect(c.destination); m.gain.linearRampToValueAtTime(0.9, c.currentTime + 2);
    await Promise.all(Object.entries(this.raw).map(async ([k, d]) => { this.b[k] = await c.decodeAudioData(d.slice(0)); }));
    this.l = {}; for (const [k, g, lp] of [['gravel', 0, 6500], ['wind', 0.10, 1800], ['birds', 0.30, 14000], ['crickets', 0.20, 15000]]) if (this.b[k]) this.l[k] = this.loop(k, g, lp); this.next = 9;
  }
  loop(k, g, lp) { const c = this.ctx, s = c.createBufferSource(), G = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.b[k]; s.loop = true; s.loopStart = 0.05; s.loopEnd = s.buffer.duration - 0.05; f.type = 'lowpass'; f.frequency.value = lp; G.gain.value = g; s.connect(f).connect(G).connect(this.master); s.start(0, Math.random() * s.buffer.duration * 0.7); return { s, G, f }; }
  update(dt, r) {
    if (!this.l) return; const t = this.ctx.currentTime, v = Math.abs(r.v), set = (p, x) => p.setTargetAtTime(x, t, 0.12); if (this.l.gravel) { set(this.l.gravel.G.gain, Math.min(0.75, v * 0.13) * (1 - 0.35 * r.off)); set(this.l.gravel.s.playbackRate, 0.72 + v * 0.06); set(this.l.gravel.f.frequency, 1500 + v * 900 - r.off * 1200); } if (this.l.wind) set(this.l.wind.G.gain, 0.08 + v * v * 0.006);
    if ((this.next -= dt) < 0 && this.b.dog) { const D = ['dog', 'dog2', 'dog3'][Math.random() * 3 | 0]; this.next = 18 + Math.random() * 30; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(), p = this.ctx.createStereoPanner(); s.buffer = this.b[D] ?? this.b.dog; g.gain.value = 0.10 + Math.random() * 0.08; f.type = 'lowpass'; f.frequency.value = 1500; p.pan.value = Math.random() * 1.6 - 0.8; s.connect(f).connect(p).connect(g).connect(this.master); s.start(); }
  }
  bell() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime; for (const d of [0, 0.16]) for (const [f, a] of [[2350, 0.10], [3720, 0.06], [5900, 0.025]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(a, t + d + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, t + d + 1.1); o.connect(g).connect(this.master); o.start(t + d); o.stop(t + d + 1.2); } }
  mute() { this.on = !this.on; this.master?.gain.setTargetAtTime(this.on ? 0.9 : 0, this.ctx.currentTime, 0.1); }
}
