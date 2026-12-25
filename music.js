/* v4.1: musik orkestra sintesis untuk menu, pilih hero, dan pertarungan. Muat paling akhir. */
(() => {
  const S = SoundEngine;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  let ctx, out, verb, noise, timer, mode = null, step = 0, next = 0;

  /* melodi: per birama 8 not seperdelapan (nomor MIDI, 0 = diam, -1 = tahan) */
  const line = s => s.split(' ').map(Number);
  const SONG = {
    menu: { bpm: 72, chords: [[50,57,62,65],[46,53,58,62],[41,53,57,60],[48,55,60,64]],
      lead: line('74 -1 -1 -1 77 -1 76 74  70 -1 -1 -1 74 -1 -1 -1  72 -1 -1 -1 69 -1 72 74  76 -1 -1 -1 -1 -1 0 0') },
    draft: { bpm: 100, chords: [[50,57,62,65],[48,55,60,64],[46,53,58,62],[45,52,57,61]],
      lead: line('69 0 74 0 77 -1 76 0  67 0 72 0 76 -1 74 0  65 0 70 0 74 -1 72 0  64 0 69 0 73 -1 -1 0') },
    battle: { bpm: 140, chords: [[38,50,57,62],[38,50,57,62],[34,46,53,58],[36,48,55,60],[38,50,57,62],[41,53,60,65],[43,55,58,62],[45,52,57,61]],
      lead: line('62 -1 -1 65 -1 -1 69 -1  74 -1 -1 -1 72 -1 69 -1  70 -1 -1 69 -1 -1 65 -1  67 -1 -1 -1 64 -1 67 -1  69 -1 -1 74 -1 -1 77 -1  76 -1 -1 -1 72 -1 -1 -1  74 -1 70 -1 67 -1 70 -1  69 -1 -1 -1 73 -1 76 -1') }
  };

  function env(node, t, a, d, v, wet) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    node.connect(g); g.connect(out);
    if (wet) g.connect(verb);
  }
  /* satu nada: beberapa osilator sedikit fals + filter */
  function voice(type, m, t, a, d, v, cut, detune = [-7, 7], wet = true) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut * .5, t); f.frequency.linearRampToValueAtTime(cut, t + a + .05);
    detune.forEach(c => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz(m); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + d + .05); });
    env(f, t, a, d, v, wet);
  }
  function drum(t, v, from = 120, to = 42, d = .4) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + d * .6);
    env(o, t, .005, d, v, true); o.start(t); o.stop(t + d + .05);
  }
  function hiss(t, v, d, freq, a = .002) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq;
    s.connect(f); env(f, t, a, d, v, d > .1); s.start(t); s.stop(t + d + .05);
  }

  function play(t) {
    const song = SONG[mode], s16 = 15 / song.bpm, i = step % 16, bar = Math.floor(step / 16);
    const chord = song.chords[bar % song.chords.length], bars = song.lead.length / 8;
    const round = Math.floor(bar / bars); // putaran: aransemen berganti agar tidak monoton
    if (i === 0) chord.slice(1).forEach(m => voice('sawtooth', m, t, s16 * 4, s16 * 17, mode === 'battle' ? .025 : .035, mode === 'menu' ? 1100 : 1500));
    if (i % 2 === 0) {
      const at = (bar % bars) * 8 + i / 2, m = song.lead[at];
      if (m > 0 && (mode === 'menu' || round % 3 !== 0)) {
        let n = 1; while (song.lead[at + n] === -1) n++;
        const d = s16 * 2 * n;
        if (mode === 'battle') voice('sawtooth', m, t, .05, d * 1.05, .07, 2400, [-10, 0, 10]);
        else voice('triangle', m, t, mode === 'menu' ? .12 : .02, d * 1.3, .13, 3500, [-4, 4]);
      }
    }
    if (mode === 'menu') {
      if (i % 2 === 0) voice('triangle', chord[[0,1,2,3,2,1,2,3][i / 2]] + 12, t, .005, .9, .05, 2500, [0]); // harpa
      if (i === 0) { voice('sine', chord[0] - 12, t, .3, s16 * 16, .16, 600, [0], false); drum(t, bar % 2 ? .25 : .4, 90, 38, .9); }
    } else if (mode === 'draft') {
      if (i % 2 === 0) voice('square', chord[[0,2,1,2][(i / 2) % 4]], t, .005, .18, .05, 1300, [0]); // petikan
      if (i === 0 || i === 6 || i === 10) drum(t, i ? .2 : .38);
      if (i % 4 === 2) hiss(t, .05, .05, 6000);
      if (i === 0) voice('sine', chord[0] - 12, t, .05, s16 * 14, .14, 500, [0], false);
    } else {
      if (i % 2 === 0) voice('sawtooth', chord[0] + (i % 8 === 6 ? 12 : 0), t, .008, s16 * 1.8, .1, 900, [-6, 6], false); // ostinato
      if ([0, 3, 6, 8, 11].includes(i)) drum(t, i % 8 ? .35 : .6, 140, 40, .35);
      if (i === 4 || i === 12) { hiss(t, .22, .18, 1800); drum(t, .2, 240, 110, .15); }
      hiss(t, i % 4 === 2 ? .05 : .022, .035, 8000);
      if (round % 2 === 1 && (i === 0 || i === 10)) chord.slice(1).forEach(m => voice('sawtooth', m + 12, t, .02, s16 * 3, .03, 2800));
      if (bar % 8 === 7 && i >= 8) drum(t, .15 + (i - 8) * .05, 180, 70, .18); // fill
      if (bar % 8 === 0 && i === 0) hiss(t, .16, 1.4, 5000); // simbal
    }
  }

  function setup() {
    out = ctx.createGain(); out.gain.setValueAtTime(.0001, ctx.currentTime); out.gain.linearRampToValueAtTime(.8, ctx.currentTime + 1);
    const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
    const make = (sec, decay) => { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** decay; return b; };
    verb = ctx.createConvolver(); verb.buffer = make(2.2, 3); const w = ctx.createGain(); w.gain.value = .35; verb.connect(w); w.connect(out);
    noise = make(1.5, 0); S.bgmOut = comp;
  }
  const wanted = () => { const id = document.querySelector('.screen.active')?.id; return id === 'screen-battle' ? 'battle' : id === 'screen-draft' ? 'draft' : 'menu'; };

  S.stopBgm = function () {
    clearInterval(timer); timer = null; mode = null; S.isPlayingMusic = false;
    if (out) { const old = out; old.gain.setTargetAtTime(.0001, ctx.currentTime, .15); setTimeout(() => old.disconnect(), 900); out = null; }
  };
  S.startBgm = function () {
    const m = wanted();
    if (!S.musicEnabled) return S.stopBgm();
    S.init(); ctx = S.ctx;
    S.currentMode = m;
    if (mode === m) return;
    S.stopBgm(); setup();
    mode = m; step = 0; next = ctx.currentTime + .1; S.isPlayingMusic = true;
    timer = setInterval(() => {
      if (next < ctx.currentTime) next = ctx.currentTime + .05;
      while (next < ctx.currentTime + .25) { play(next); next += 15 / SONG[mode].bpm; step++; }
    }, 60);
  };

  const showScreen = UI.showScreen;
  UI.showScreen = function (id) { showScreen.call(this, id); if (S.ctx) S.startBgm(); };
  const finish = Battle.finishMatch;
  Battle.finishMatch = function (title, desc) {
    finish.call(this, title, desc);
    S.stopBgm();
    if (!S.musicEnabled || !S.ctx) return;
    ctx = S.ctx; setup(); // jingle menang / kalah
    const win = title.includes('KEMENANGAN'), t = ctx.currentTime + .1;
    (win ? [62, 66, 69, 74] : [62, 58, 55, 50]).forEach((m, i) => voice('sawtooth', m, t + i * .22, .03, i === 3 ? 2 : .5, .09, 2200));
    drum(t + .66, .6, 100, 36, 1.2);
  };
  document.addEventListener('pointerdown', () => { if (S.musicEnabled && !S.isPlayingMusic) S.startBgm(); }, { once: true });
})();
