// Procedural audio: every sound effect and the music are synthesised at runtime,
// so the game ships with no audio files.
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);   // MIDI note -> Hz

class GameAudio {
  constructor() {
    this.ctx = null;
    this.vol = { music: Number(localStorage.getItem('vm_music') ?? 0.5), sfx: Number(localStorage.getItem('vm_sfx') ?? 0.7) };
    this.mood = 'day';
    this.amb = { rain: 0, fire: 0, cave: false, night: false, outdoors: true };
  }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createDynamicsCompressor();
    this.master.connect(c.destination);
    this.sfxGain = c.createGain(); this.sfxGain.connect(this.master);
    this.musicGain = c.createGain(); this.musicGain.connect(this.master);
    this.ambGain = c.createGain(); this.ambGain.connect(this.master);
    this.applyVolumes();

    // Shared white noise
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Reverb from a generated impulse response
    this.reverb = c.createConvolver();
    const len = c.sampleRate * 2.8, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    this.reverb.buffer = ir;
    this.reverbOut = c.createGain(); this.reverbOut.gain.value = 0.35;
    this.reverb.connect(this.reverbOut); this.reverbOut.connect(this.master);

    // Music echo
    this.delay = c.createDelay(); this.delay.delayTime.value = 0.42;
    const fb = c.createGain(); fb.gain.value = 0.32;
    const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2200;
    this.delay.connect(dl); dl.connect(fb); fb.connect(this.delay); dl.connect(this.musicGain);

    this.startAmbience();
    this.nextNote = c.currentTime + 0.5;
    this.step = 0;
    setInterval(() => this.scheduleMusic(), 150);
    setInterval(() => this.ambientTick(), 250);
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.musicGain.gain.value = this.vol.music * 0.5;
    this.sfxGain.gain.value = this.vol.sfx;
    this.ambGain.gain.value = this.vol.sfx * 0.8;
  }
  setVolume(kind, v) { this.vol[kind] = v; localStorage.setItem(`vm_${kind}`, v); this.applyVolumes(); }

  // ---------- building blocks ----------
  env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide, out, attack = 0.005, verb = 0 } = {}) {
    const c = this.ctx; if (!c || !(vol > 0.0005)) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    this.env(g, t, attack, vol, dur);
    o.connect(g); g.connect(out || this.sfxGain);
    if (verb) { const s = c.createGain(); s.gain.value = verb; g.connect(s); s.connect(this.reverb); }
    o.start(t); o.stop(t + attack + dur + 0.05);
  }
  hiss(dur, { vol = 0.3, type = 'bandpass', f = 1000, f2, q = 1, at = 0, out, verb = 0 } = {}) {
    const c = this.ctx; if (!c || !(vol > 0.0005)) return;
    const t = c.currentTime + at, src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noise; src.loop = true;
    flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
    this.env(g, t, 0.004, vol, dur);
    src.connect(flt); flt.connect(g); g.connect(out || this.sfxGain);
    if (verb) { const s = c.createGain(); s.gain.value = verb; g.connect(s); s.connect(this.reverb); }
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }

  // ---------- sound effects ----------
  play(name, vol = 1) {
    if (!this.ctx) return;
    const v = vol, cave = this.amb.cave ? 0.4 : 0;
    switch (name) {
      case 'swing': this.hiss(0.14, { vol: 0.25 * v, f: 700, f2: 3200, q: 1.2, verb: cave }); break;
      case 'hit':
        this.tone(170, 0.12, { vol: 0.5 * v, slide: 55, verb: cave });
        this.hiss(0.05, { vol: 0.3 * v, type: 'highpass', f: 1800 }); break;
      case 'chop':
        this.tone(140, 0.09, { type: 'triangle', vol: 0.45 * v, slide: 90, verb: cave });
        this.hiss(0.07, { vol: 0.3 * v, f: 900, q: 2 }); break;
      case 'pick':
        this.tone(1900, 0.12, { type: 'square', vol: 0.06 * v, slide: 1500, verb: 0.3 });
        this.tone(2600, 0.2, { type: 'triangle', vol: 0.1 * v, verb: 0.4 });
        this.hiss(0.04, { vol: 0.25 * v, type: 'highpass', f: 3000 }); break;
      case 'splash':
        this.hiss(0.35, { vol: 0.25 * v, f: 1200, f2: 400, q: 0.8 }); break;
      case 'sizzle':
        this.hiss(0.5, { vol: 0.12 * v, type: 'highpass', f: 4000 }); break;
      case 'fall':
        this.hiss(0.6, { vol: 0.3 * v, f: 600, f2: 150, q: 0.8, verb: cave });
        this.tone(70, 0.5, { vol: 0.5 * v, slide: 40, at: 0.45 }); break;
      case 'warn':
        this.tone(330, 0.18, { type: 'sawtooth', vol: 0.08 * v, slide: 520, verb: 0.4 }); break;
      case 'boom':
        this.tone(90, 0.45, { vol: 0.6 * v, slide: 35, verb: 0.3 + cave });
        this.hiss(0.4, { vol: 0.35 * v, f: 500, f2: 120, q: 0.7 }); break;
      case 'crit':
        this.play('hit', v);
        this.tone(1400, 0.25, { type: 'triangle', vol: 0.15 * v, slide: 1800, verb: 0.5 }); break;
      case 'hurt':
        this.tone(240, 0.16, { type: 'square', vol: 0.12 * v, slide: 110 });
        this.hiss(0.08, { vol: 0.25 * v, f: 500 }); break;
      case 'death':
        this.tone(420, 0.4, { type: 'triangle', vol: 0.22 * v, slide: 70, verb: 0.3 });
        this.hiss(0.3, { vol: 0.2 * v, type: 'lowpass', f: 1500, f2: 200 }); break;
      case 'coin':
        this.tone(988, 0.07, { type: 'square', vol: 0.08 * v });
        this.tone(1319, 0.22, { type: 'square', vol: 0.08 * v, at: 0.07 }); break;
      case 'item':
        [660, 880, 1175].forEach((f, i) => this.tone(f, 0.18, { type: 'triangle', vol: 0.15 * v, at: i * 0.07, verb: 0.3 })); break;
      case 'levelup':
        [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => this.tone(NOTE(n), 0.5, { type: 'triangle', vol: 0.16 * v, at: i * 0.08, verb: 0.6 }));
        this.hiss(1.2, { vol: 0.08 * v, type: 'highpass', f: 6000, verb: 0.6 }); break;
      case 'potion':
        for (let i = 0; i < 5; i++) this.tone(300 + Math.random() * 500, 0.06, { vol: 0.12 * v, at: i * 0.06, slide: 900 + Math.random() * 300 }); break;
      case 'step': this.hiss(0.04, { vol: 0.05 * v, type: 'lowpass', f: 600 }); break;
      case 'ui': this.tone(720, 0.05, { type: 'triangle', vol: 0.1 * v }); break;
      case 'buy': this.play('coin', v); this.tone(523, 0.2, { type: 'triangle', vol: 0.08 * v, at: 0.12 }); break;
      case 'portal':
        this.hiss(0.9, { vol: 0.25 * v, f: 3000, f2: 200, q: 2, verb: 0.6 });
        this.tone(200, 0.9, { vol: 0.15 * v, slide: 60, verb: 0.6 }); break;
      case 'chat': this.tone(1046, 0.05, { type: 'sine', vol: 0.06 * v }); break;
      case 'thunder':
        this.hiss(3.5, { vol: 0.5 * v, type: 'lowpass', f: 400, f2: 60, out: this.ambGain, verb: 0.8 });
        this.tone(45, 2.5, { vol: 0.3 * v, slide: 30, out: this.ambGain }); break;
      case 'talk': [523, 659].forEach((f, i) => this.tone(f, 0.08, { type: 'triangle', vol: 0.08 * v, at: i * 0.06 })); break;
    }
  }

  // ---------- ambience ----------
  startAmbience() {
    const c = this.ctx;
    const loop = (type, f, q = 0.7) => {
      const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const flt = c.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(flt); flt.connect(g); g.connect(this.ambGain); src.start();
      return { g, flt };
    };
    this.rainLoop = loop('bandpass', 1400, 0.4);
    this.windLoop = loop('lowpass', 350);
    this.fireLoop = loop('lowpass', 700);
    this.drone = c.createOscillator(); this.drone.type = 'sine'; this.drone.frequency.value = 55;
    this.droneGain = c.createGain(); this.droneGain.gain.value = 0;
    this.drone.connect(this.droneGain); this.droneGain.connect(this.ambGain); this.drone.start();
  }

  setAmbience(a) {
    Object.assign(this.amb, a);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.rainLoop.g.gain.setTargetAtTime(this.amb.rain && this.amb.outdoors ? 0.35 : 0, t, 1.5);
    this.windLoop.g.gain.setTargetAtTime(this.amb.outdoors ? 0.06 + (this.amb.rain ? 0.08 : 0) : 0.03, t, 2);
    this.fireLoop.g.gain.setTargetAtTime(this.amb.fire * 0.12, t, 0.3);
    this.droneGain.gain.setTargetAtTime(this.amb.cave ? 0.05 : 0, t, 2);
    const mood = this.amb.cave ? 'cave' : this.amb.night ? 'night' : 'day';
    if (mood !== this.mood) { this.mood = mood; this.step = 0; }
  }

  ambientTick() {
    const a = this.amb, r = Math.random();
    if (a.fire > 0.05 && r < a.fire * 0.8) this.hiss(0.02, { vol: 0.15 * a.fire, type: 'highpass', f: 2500, out: this.ambGain });
    if (a.cave) {
      if (r < 0.04) { const f = 900 + Math.random() * 900; this.tone(f, 0.12, { vol: 0.08, slide: f * 0.5, out: this.ambGain, verb: 0.9 }); }
      return;
    }
    if (!a.outdoors || a.rain) return;
    if (!a.night && r < 0.06) {   // birdsong
      const base = 2200 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) this.tone(base * (1 + Math.random() * 0.2), 0.06, { vol: 0.035, at: i * 0.09, slide: base * 1.4, out: this.ambGain, verb: 0.2 });
    }
    if (a.night && r < 0.5) {    // crickets
      for (let i = 0; i < 3; i++) this.tone(4200, 0.025, { vol: 0.015, at: i * 0.05, out: this.ambGain });
    }
  }

  // ---------- generative music ----------
  scheduleMusic() {
    const c = this.ctx;
    if (!c || this.vol.music <= 0) { if (c) this.nextNote = Math.max(this.nextNote, c.currentTime + 0.1); return; }
    const songs = {
      day: { bpm: 84, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], scale: [69, 72, 74, 76, 79, 81, 84], density: 0.5, wave: 'triangle' },
      night: { bpm: 64, chords: [[57, 60, 64], [52, 55, 59], [53, 57, 60], [50, 53, 57]], scale: [69, 72, 76, 77, 81], density: 0.28, wave: 'sine' },
      cave: { bpm: 56, chords: [[50, 53, 57], [49, 53, 56], [50, 53, 58], [45, 49, 52]], scale: [62, 63, 65, 68, 69, 74], density: 0.2, wave: 'sine' },
    };
    const song = songs[this.mood];
    const beat = 60 / song.bpm / 2;   // eighth notes
    while (this.nextNote < c.currentTime + 0.6) {
      const t = this.nextNote - c.currentTime;
      const bar = Math.floor(this.step / 16) % song.chords.length;
      const chord = song.chords[bar];
      if (this.step % 16 === 0) {
        chord.forEach((n) => this.pad(NOTE(n), beat * 16, t, song.wave));
        this.tone(NOTE(chord[0] - 12), beat * 14, { vol: 0.1, at: t, attack: 0.08, out: this.musicGain });
      }
      if (this.step % 2 === 0 && Math.random() < song.density) {
        const pool = song.scale.filter((n) => chord.some((cn) => (n - cn) % 12 === 0) || Math.random() < 0.5);
        const n = pool[Math.floor(Math.random() * pool.length)];
        this.pluck(NOTE(n), t, song.wave);
      }
      this.step++;
      this.nextNote += beat;
    }
  }
  pad(freq, dur, at, wave) {
    const c = this.ctx, t = c.currentTime + at;
    const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 900;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.5);
    for (const det of [-6, 6]) {
      const o = c.createOscillator(); o.type = wave === 'sine' ? 'sine' : 'triangle'; o.frequency.value = freq; o.detune.value = det;
      o.connect(flt); o.start(t); o.stop(t + dur + 1.6);
    }
    flt.connect(g); g.connect(this.musicGain);
    const s = c.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(this.reverb);
  }
  pluck(freq, at, wave) {
    const c = this.ctx, t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = wave; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(g); g.connect(this.musicGain); g.connect(this.delay);
    const s = c.createGain(); s.gain.value = 0.4; g.connect(s); s.connect(this.reverb);
    o.start(t); o.stop(t + 1.2);
  }
}

export const audio = new GameAudio();
