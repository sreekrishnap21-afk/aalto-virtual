// Tiny synthesised sounds. Nothing plays before the first click.
export class Sound {
  ctx() { try { this.c = this.c || new (window.AudioContext || window.webkitAudioContext)(); if (this.c.state === 'suspended') this.c.resume(); return this.off ? null : this.c; } catch { return null; } }
  env(v, d, t = 0) { const c = this.c, g = c.createGain(); g.gain.setValueAtTime(v, c.currentTime + t); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t + d); g.connect(c.destination); return g; }
  blip(f, d = .18) { const c = this.ctx(); if (!c) return; const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(this.env(.13, d)); o.start(); o.stop(c.currentTime + d); }
  noise(d, shape = 1) { const c = this.c, b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, shape); const s = c.createBufferSource(); s.buffer = b; return s; }
  band(f, q) { const b = this.c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; }
  clap(rev) { const c = this.ctx(); if (!c) return; const s = this.noise(.05, 4), b = this.band(1500, .8), g = c.createGain(); g.gain.value = .9; s.connect(b).connect(g); g.connect(c.destination); if (rev) { const ir = c.createBuffer(2, c.sampleRate * rev, c.sampleRate); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.exp(-6.9 * i / a.length); } const v = c.createConvolver(); v.buffer = ir; const w = c.createGain(); w.gain.value = .9; g.connect(v).connect(w).connect(c.destination); } s.start(); }
  hiss() { const c = this.ctx(); if (!c) return; const s = this.noise(2.4, 1.6), b = this.band(5200, .5); s.connect(b).connect(this.env(.28, 2.3)); s.start(); }
  knock() { const c = this.ctx(); if (!c) return; const s = this.noise(.07, 5), b = this.band(900 + Math.random() * 500, 5); s.connect(b).connect(this.env(1.1, .12)); s.start(); }
  whoosh() { const c = this.ctx(); if (!c) return; const s = this.noise(.4, 1), b = this.band(600, 1); s.connect(b).connect(this.env(.2, .35)); s.start(); }
  splash() { const c = this.ctx(); if (!c) return; const s = this.noise(.9, 2), b = this.band(1100, .6); s.connect(b).connect(this.env(.5, .8)); s.start(); }
  note(f, d) { const c = this.ctx(); if (!c) return; [[f, 'sawtooth', .035], [f / 2, 'triangle', .1], [f * 1.5, 'sine', .02]].forEach(([q, t, v]) => { const o = c.createOscillator(); o.type = t; o.frequency.value = q; o.connect(this.env(v, d)); o.start(); o.stop(c.currentTime + d); }); }
  clink() { const c = this.ctx(); if (!c) return; [2300, 3410, 5120].forEach((f, i) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(this.env(.05 / (i + 1), .5)); o.start(); o.stop(c.currentTime + .5); }); }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.blip(f, .4), i * 130)); }
}
