/* ==========================================================================
   MAVERICK BATTLEFIGHT v1.0 — ORIGINAL SYNTHESIZER AUDIO ENGINE
   Created & Designed by Ramdana Damarjati
   ========================================================================== */

const SoundEngine = {
  ctx: null,
  musicEnabled: true,
  sfxEnabled: true,
  isPlayingMusic: false,
  musicTimer: null,
  stepIndex: 0,
  currentMode: 'menu',

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  toggleMusic() {
    this.init();
    this.musicEnabled = !this.musicEnabled;
    const label = `🎵 Musik: ${this.musicEnabled ? 'ON' : 'OFF'}`;
    const btnMain = document.getElementById('btn-music-toggle');
    const btnBattle = document.getElementById('btn-battle-music');
    if (btnMain) btnMain.textContent = label;
    if (btnBattle) btnBattle.textContent = this.musicEnabled ? '🎵' : '🔇';

    if (this.musicEnabled) {
      this.startBgm(this.currentMode || 'menu');
    } else {
      this.stopBgm();
    }
  },

  toggleSfx() {
    this.init();
    this.sfxEnabled = !this.sfxEnabled;
    const btn = document.getElementById('btn-sfx-toggle');
    if (btn) btn.textContent = `🔊 SFX: ${this.sfxEnabled ? 'ON' : 'OFF'}`;
    if (this.sfxEnabled) this.playTone(520, 'sine', 0.12, 0.15);
  },

  playTone(freq, type = 'triangle', duration = 0.25, gainVal = 0.12, delay = 0) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  },

  startBgm(mode = 'menu') {
    this.currentMode = mode;
    if (!this.musicEnabled) return;
    this.init();
    this.stopBgm();
    this.isPlayingMusic = true;
    this.stepIndex = 0;

    const menuMelody = [293.66, 349.23, 440.00, 523.25, 440.00, 392.00, 349.23, 329.63];
    const menuBass   = [146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 110.00, 110.00];

    const battleMelody = [
      293.66, 440.00, 415.30, 440.00, 523.25, 440.00, 349.23, 392.00,
      293.66, 440.00, 587.33, 523.25, 440.00, 392.00, 349.23, 329.63
    ];
    const battleBass   = [
      146.83, 146.83, 146.83, 146.83, 174.61, 174.61, 130.81, 130.81,
      146.83, 146.83, 196.00, 196.00, 174.61, 174.61, 110.00, 110.00
    ];

    const tempoMs = mode === 'battle' ? 260 : 480;

    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.isPlayingMusic) return;
      if (mode === 'battle') {
        const note = battleMelody[this.stepIndex % battleMelody.length];
        const bass = battleBass[this.stepIndex % battleBass.length];
        this.playTone(note, 'triangle', 0.24, 0.055);
        if (this.stepIndex % 2 === 0) {
          this.playTone(bass, 'sawtooth', 0.28, 0.04);
        }
      } else {
        const note = menuMelody[this.stepIndex % menuMelody.length];
        const bass = menuBass[this.stepIndex % menuBass.length];
        this.playTone(note, 'sine', 0.45, 0.06);
        this.playTone(bass, 'triangle', 0.48, 0.045);
      }
      this.stepIndex++;
    }, tempoMs);
  },

  stopBgm() {
    this.isPlayingMusic = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  },

  sfxSelect() {
    if (!this.sfxEnabled) return;
    this.init();
    this.playTone(587.33, 'sine', 0.12, 0.12);
    this.playTone(880.00, 'sine', 0.16, 0.10, 0.06);
  },

  sfxHit(isCrit = false) {
    if (!this.sfxEnabled) return;
    this.init();
    if (isCrit) {
      this.playTone(180, 'sawtooth', 0.25, 0.18);
      this.playTone(740, 'square', 0.20, 0.14, 0.04);
    } else {
      this.playTone(150, 'triangle', 0.18, 0.15);
    }
  },

  sfxBuff() {
    if (!this.sfxEnabled) return;
    this.init();
    this.playTone(440, 'sine', 0.15, 0.10);
    this.playTone(554.37, 'sine', 0.15, 0.10, 0.07);
    this.playTone(659.25, 'sine', 0.22, 0.12, 0.14);
  },

  sfxUltimate() {
    if (!this.sfxEnabled) return;
    this.init();
    this.playTone(220, 'sawtooth', 0.35, 0.16);
    this.playTone(329.63, 'triangle', 0.35, 0.15, 0.08);
    this.playTone(440, 'triangle', 0.40, 0.16, 0.16);
    this.playTone(659.25, 'sine', 0.45, 0.18, 0.24);
  }
};
