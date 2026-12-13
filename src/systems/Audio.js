import { AUDIO } from '../core/Constants.js';

const KEY = 'infinite-dungeon:mute';

// 음원 파일 없이 Web Audio API로 효과음을 만든다
const SOUNDS = {
  attack: s => s.noise(0.07, { vol: 0.35, type: 'highpass', freq: 2400 }),
  hit: s => {
    s.tone(240, 0.08, { to: 90, vol: 0.45 });
    s.noise(0.05, { vol: 0.3, type: 'lowpass', freq: 1800 });
  },
  hurt: s => {
    s.tone(320, 0.22, { type: 'sawtooth', to: 70, vol: 0.5 });
    s.noise(0.12, { vol: 0.35, type: 'lowpass', freq: 900 });
  },
  dash: s => s.noise(0.16, { vol: 0.3, type: 'bandpass', freq: 600, to: 3000 }),
  skill0: s => {
    s.tone(180, 0.25, { type: 'sawtooth', to: 720, vol: 0.3 });
    s.noise(0.25, { vol: 0.25, type: 'bandpass', freq: 800, to: 2600 });
  },
  skill1: s => {
    s.noise(0.5, { vol: 0.6, type: 'lowpass', freq: 3200, to: 200 });
    s.tone(1400, 0.08, { to: 120, vol: 0.35 });
  },
  skill2: s => [523, 659, 784, 1047].forEach((f, i) => s.tone(f, 0.16, { type: 'sine', vol: 0.35, delay: i * 0.07 })),
  item: s => {
    s.tone(880, 0.08, { type: 'triangle', vol: 0.4 });
    s.tone(1320, 0.14, { type: 'triangle', vol: 0.4, delay: 0.08 });
  },
  levelup: s => [392, 523, 659, 784, 1047].forEach((f, i) => s.tone(f, 0.14, { type: 'square', vol: 0.22, delay: i * 0.08 })),
  death: s => [392, 330, 262, 196].forEach((f, i) => s.tone(f, 0.3, { type: 'sawtooth', to: f * 0.8, vol: 0.3, delay: i * 0.22 })),
  boss: s => {
    s.tone(55, 1.2, { type: 'sawtooth', to: 41, vol: 0.5 });
    s.tone(82, 1.2, { type: 'square', to: 62, vol: 0.2, delay: 0.15 });
    s.noise(1, { vol: 0.3, type: 'lowpass', freq: 300 });
  },
};

class Sound {
  constructor() {
    this.ctx = null;
    this.last = {};
    try { this.muted = localStorage.getItem(KEY) === '1'; } catch { this.muted = false; }
    const unlock = () => this.unlock();
    for (const type of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(type, unlock, true);
  }

  // 브라우저 정책상 첫 클릭/터치/키 입력 안에서만 소리를 켤 수 있다
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : AUDIO.volume;
        this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 1.2);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch {}
  }

  get ready() { return !!this.ctx && this.ctx.state === 'running'; }

  setMuted(muted) {
    this.muted = muted;
    try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch {}
    if (this.master) this.master.gain.value = muted ? 0 : AUDIO.volume;
  }

  play(name) {
    if (this.muted || !this.ready || !SOUNDS[name]) return;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -1) < AUDIO.minGap) return;
    this.last[name] = now;
    try { SOUNDS[name](this); } catch {}
  }

  envelope(start, dur, vol) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    g.connect(this.master);
    return g;
  }

  tone(freq, dur, { type = 'square', to = freq, vol = 0.4, delay = 0 } = {}) {
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
    o.connect(this.envelope(t, dur, vol));
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, { vol = 0.3, type = 'lowpass', freq = 1000, to = freq, delay = 0 } = {}) {
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to !== freq) f.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
    src.connect(f);
    f.connect(this.envelope(t, dur, vol));
    src.start(t);
    src.stop(t + dur + 0.02);
  }
}

export const sound = new Sound();
