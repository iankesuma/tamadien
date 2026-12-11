// 100% procedural WebAudio: 43 SFX + 2 BGM loops (Beranda 116 BPM, game 138 BPM), no audio files.

type Note = [freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number];

const S = (name: string[]) => name;

const RECIPES: Record<string, { notes: Note[]; noise?: number }> = {
  click: { notes: [[680, 0.05, 'square', 0.18]] },
  tap: { notes: [[520, 0.04, 'triangle', 0.16]] },
  nav: { notes: [[440, 0.05, 'sine', 0.14], [660, 0.06, 'sine', 0.1]] },
  page: { notes: [[300, 0.06, 'sine', 0.12, 500]] },
  toggle: { notes: [[700, 0.04, 'square', 0.12], [900, 0.04, 'square', 0.1]] },
  success: { notes: [[523, 0.09, 'triangle', 0.22], [659, 0.09, 'triangle', 0.22], [784, 0.16, 'triangle', 0.24]] },
  complete: { notes: [[587, 0.08, 'square', 0.18], [880, 0.14, 'square', 0.18]] },
  error: { notes: [[220, 0.12, 'sawtooth', 0.16], [180, 0.16, 'sawtooth', 0.14]] },
  warn: { notes: [[330, 0.1, 'square', 0.14], [330, 0.1, 'square', 0.14]] },
  coin: { notes: [[988, 0.06, 'square', 0.16], [1319, 0.12, 'square', 0.14]] },
  coin_big: { notes: [[784, 0.06, 'square', 0.18], [1047, 0.06, 'square', 0.18], [1568, 0.14, 'square', 0.16]] },
  levelup: { notes: [[523, 0.1, 'triangle', 0.2], [659, 0.1, 'triangle', 0.2], [784, 0.1, 'triangle', 0.2], [1047, 0.24, 'triangle', 0.22]] },
  badge: { notes: [[880, 0.08, 'sine', 0.2], [1175, 0.08, 'sine', 0.2], [1568, 0.2, 'sine', 0.18]] },
  pop: { notes: [[600, 0.05, 'sine', 0.18, 900]] },
  eat: { notes: [[240, 0.06, 'square', 0.14], [200, 0.06, 'square', 0.12], [260, 0.06, 'square', 0.12]], noise: 0.03 },
  bath: { notes: [[900, 0.08, 'sine', 0.12, 1400], [1100, 0.08, 'sine', 0.1, 1600]], noise: 0.05 },
  play: { notes: [[520, 0.07, 'triangle', 0.16, 780], [660, 0.07, 'triangle', 0.14, 880]] },
  sleep: { notes: [[392, 0.2, 'sine', 0.12, 262], [262, 0.3, 'sine', 0.1, 196]] },
  egg: { notes: [[300, 0.08, 'triangle', 0.14, 420], [420, 0.1, 'triangle', 0.12, 360]] },
  hatch: { notes: [[400, 0.08, 'square', 0.16], [600, 0.08, 'square', 0.16], [900, 0.2, 'triangle', 0.2]] },
  care: { notes: [[700, 0.06, 'sine', 0.14], [900, 0.08, 'sine', 0.12]] },
  plant: { notes: [[300, 0.08, 'triangle', 0.14, 360], [360, 0.1, 'triangle', 0.12]] },
  water: { notes: [[500, 0.12, 'sine', 0.1, 300]], noise: 0.06 },
  harvest: { notes: [[660, 0.07, 'triangle', 0.18], [880, 0.07, 'triangle', 0.18], [1100, 0.16, 'triangle', 0.16]] },
  buy: { notes: [[660, 0.06, 'square', 0.14], [880, 0.1, 'square', 0.14]] },
  equip: { notes: [[480, 0.06, 'square', 0.12], [720, 0.08, 'square', 0.12]] },
  quest: { notes: [[784, 0.08, 'triangle', 0.18], [988, 0.08, 'triangle', 0.18], [1319, 0.18, 'triangle', 0.16]] },
  game_start: { notes: [[392, 0.1, 'square', 0.16], [523, 0.1, 'square', 0.16], [659, 0.1, 'square', 0.16], [784, 0.18, 'square', 0.16]] },
  game_end: { notes: [[784, 0.1, 'triangle', 0.18], [659, 0.1, 'triangle', 0.18], [523, 0.2, 'triangle', 0.18]] },
  win: { notes: [[523, 0.1, 'triangle', 0.2], [659, 0.1, 'triangle', 0.2], [784, 0.1, 'triangle', 0.2], [1047, 0.3, 'triangle', 0.22]] },
  lose: { notes: [[392, 0.14, 'sawtooth', 0.14, 300], [294, 0.22, 'sawtooth', 0.12, 220]] },
  star: { notes: [[1047, 0.05, 'sine', 0.16], [1568, 0.08, 'sine', 0.14]] },
  whistle: { notes: [[1200, 0.08, 'sine', 0.12, 1800], [1600, 0.1, 'sine', 0.1, 2200]] },
  splash: { notes: [], noise: 0.08 },
  unlock: { notes: [[300, 0.08, 'square', 0.14], [600, 0.12, 'square', 0.14]] },
  pin_ok: { notes: [[880, 0.07, 'sine', 0.16], [1175, 0.12, 'sine', 0.14]] },
  pin_bad: { notes: [[200, 0.1, 'square', 0.16], [160, 0.14, 'square', 0.14]] },
  verify: { notes: [[700, 0.06, 'triangle', 0.14], [900, 0.08, 'triangle', 0.14]] },
  approve: { notes: [[784, 0.08, 'triangle', 0.18], [1047, 0.14, 'triangle', 0.16]] },
  reject: { notes: [[300, 0.12, 'sawtooth', 0.14, 200]] },
  magic: { notes: [[523, 0.06, 'sine', 0.14], [784, 0.06, 'sine', 0.14], [1047, 0.06, 'sine', 0.14], [1568, 0.12, 'sine', 0.12]] },
  swoosh: { notes: [[900, 0.08, 'sine', 0.1, 300]], noise: 0.03 },
  tick: { notes: [[1200, 0.02, 'square', 0.05]] },
  wrong: { notes: [[175, 0.16, 'square', 0.14]] },
  right: { notes: [[784, 0.06, 'square', 0.16], [1047, 0.1, 'square', 0.14]] },
  sleep_zzz: { notes: [[330, 0.24, 'sine', 0.1, 262]] },
  heart: { notes: [[660, 0.06, 'sine', 0.14], [880, 0.08, 'sine', 0.12]] },
  reset: { notes: [[600, 0.08, 'triangle', 0.14, 400], [400, 0.12, 'triangle', 0.12, 250]] },
};

export const SFX_KEYS = Object.keys(RECIPES); // 43

const MUSIC: Record<'home' | 'game', { bpm: number; bass: number[]; lead: number[] }> = {
  home: {
    bpm: 116,
    bass: [131, 0, 165, 0, 196, 0, 165, 0, 147, 0, 175, 0, 220, 0, 175, 0],
    lead: [523, 0, 659, 784, 0, 659, 523, 0, 587, 0, 740, 880, 0, 740, 587, 0],
  },
  game: {
    bpm: 138,
    bass: [110, 110, 165, 110, 131, 131, 196, 131, 147, 147, 220, 147, 165, 165, 247, 165],
    lead: [440, 554, 659, 554, 494, 587, 740, 587, 523, 659, 784, 659, 587, 740, 880, 740],
  },
};

class SoundEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicGain: GainNode | null = null;
  sfxGain: GainNode | null = null;
  volBgm = 0.5;
  volSfx = 0.9;
  muted = false;
  mood: 'home' | 'game' | null = null;
  private timer: any = null;
  private step = 0;

  ensure(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    try {
      const C = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!C) return null;
      this.ctx = new C();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.volBgm;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.volSfx;
      this.sfxGain.connect(this.master);
      return this.ctx;
    } catch {
      return null;
    }
  }

  setVolumes(bgm: number, sfx: number) {
    this.volBgm = Math.max(0, Math.min(1, bgm));
    this.volSfx = Math.max(0, Math.min(1, sfx));
    if (this.musicGain) this.musicGain.gain.value = this.muted ? 0 : this.volBgm * 0.5;
    if (this.sfxGain) this.sfxGain.gain.value = this.muted ? 0 : this.volSfx;
  }

  toggleMute() {
    this.muted = !this.muted;
    this.setVolumes(this.volBgm, this.volSfx);
    if (!this.muted) this.resumeMusic();
    return this.muted;
  }

  play(key: string, gainScale = 1) {
    const ctx = this.ensure();
    if (!ctx || !this.sfxGain || this.muted) return;
    const r = RECIPES[key] || RECIPES.click;
    let t = ctx.currentTime + 0.005;
    for (const [freq, dur, type, gain, slideTo] of r.notes) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain * gainScale), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.sfxGain);
      o.start(t);
      o.stop(t + dur + 0.02);
      t += dur * 0.85;
    }
    if (r.noise) {
      const len = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.5;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = r.noise * gainScale * 2;
      src.connect(g).connect(this.sfxGain);
      src.start(ctx.currentTime);
    }
  }

  startMusic(mood: 'home' | 'game') {
    const ctx = this.ensure();
    if (!ctx) return;
    if (this.mood === mood && this.timer) return;
    this.stopMusic();
    this.mood = mood;
    this.step = 0;
    const cfg = MUSIC[mood];
    const stepMs = (60000 / cfg.bpm) / 2; // eighth notes
    this.timer = setInterval(() => {
      if (!this.ctx || !this.musicGain) return;
      if (this.muted || this.volBgm <= 0.001) return;
      const i = this.step % 16;
      const t = this.ctx.currentTime + 0.02;
      const bass = cfg.bass[i];
      const lead = cfg.lead[i];
      if (bass) this.tone(bass / 2, 0.22, 'triangle', 0.22, t, this.musicGain);
      if (lead) this.tone(lead, 0.16, 'sine', 0.14, t, this.musicGain);
      if (i % 4 === 0) this.tone(60, 0.08, 'sine', 0.1, t, this.musicGain);
      this.step++;
    }, stepMs);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, t: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.mood = null;
  }

  resumeMusic() {
    if (this.mood) this.startMusic(this.mood);
  }
}

export const sound = new SoundEngine();

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    sound.ensure();
    sound.resumeMusic();
  }
});
