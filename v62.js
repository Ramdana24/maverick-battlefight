/* v6.2: penanda giliran, konfirmasi, ingat pengaturan, tutorial, PWA. Muat PALING AKHIR. */
(() => {
  const B = Battle, $ = s => document.querySelector(s), S = SoundEngine;
  const vs = () => Game.difficulty === 'versus';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };

  /* Konfirmasi sebelum Restart, dan Keluar di Lawan Teman / Petualangan */
  const ask = (title, text, yes) => UI.showModal(title, text, [
    { text: 'Batal', cls: 'btn-secondary', action: () => UI.closeModal() },
    { text: 'Ya', cls: 'btn-danger', action: () => { UI.closeModal(); yes(); } }]);
  wrap(B, 'restartMatch', (o, ...a) => Game.difficulty === 'adventure' ? o(...a) : ask('Ulangi pertarungan?', 'Pertandingan saat ini akan hilang.', () => o(...a)));
  wrap(B, 'confirmExitToDraft', (o, ...a) => vs() || Game.difficulty === 'adventure' ? ask('Keluar dari pertarungan?', 'Pertandingan saat ini akan hilang.', () => o(...a)) : o(...a));

  /* Ingat speed, musik, SFX */
  const set = get('mb5-set', {});
  const keep = () => put('mb5-set', { speed: B.speedMult, music: S.musicEnabled, sfx: S.sfxEnabled });
  const speedBtn = [...document.querySelectorAll('.speed-btn')].find(b => b.textContent === `${set.speed}x`);
  if (speedBtn) B.setSpeed(set.speed, speedBtn);
  if (set.music === false) { S.musicEnabled = false; S.stopBgm(); $('#btn-music-toggle').textContent = '🎵 Musik: OFF'; $('#btn-battle-music').textContent = '🔇'; }
  if (set.sfx === false) { S.sfxEnabled = false; $('#btn-sfx-toggle').textContent = '🔊 SFX: OFF'; }
  wrap(B, 'setSpeed', (o, ...a) => { o(...a); keep(); });
  ['toggleMusic', 'toggleSfx'].forEach(n => wrap(S, n, (o, ...a) => { o(...a); keep(); }));

  /* Lawan Teman: penanda giliran di tengah atas arena */
  const turn = document.createElement('div');
  turn.id = 'turn62'; turn.hidden = true;
  $('#battle-stage').appendChild(turn);
  const autoBtn = () => [...document.querySelectorAll('.battle-right-controls button')].find(b => /Auto/.test(b.textContent));
  setInterval(() => {
    const u = B.activeUnit, show = vs() && u && !B.isOver, auto = autoBtn();
    turn.hidden = !show;
    if (auto) { auto.hidden = vs(); if (vs() && auto.classList.contains('px-on')) auto.click(); }
    if (!show) return;
    const p = u.side === 'player' ? 1 : 2, time = $('#vs-turn')?.textContent || '';
    turn.className = `p${p}`;
    turn.textContent = `${p === 1 ? '◀ ' : ''}GILIRAN PEMAIN ${p}${p === 2 ? ' ▶' : ''} ${time}`;
    const meta = $('#rt-stats .hsi-hero-meta');
    if (meta) meta.textContent = meta.textContent.replace('Tim Kita', 'Pemain 1').replace('Tim Musuh', 'Pemain 2');
  }, 200);

  /* Tutorial pertarungan pertama */
  const STEPS = [
    ['.enemy-side .unit-card', '1. Ketuk musuh untuk memilih target.'],
    ['#skill-buttons-container .skill-btn:nth-child(1)', '2. BASIC selalu bisa dipakai, gratis.'],
    ['#skill-buttons-container .skill-btn:nth-child(2)', '3. SPECIAL perlu energi. Angkanya: energi sekarang / biaya.'],
    ['#skill-buttons-container .skill-btn:nth-child(3)', '4. ULTIMATE paling kuat. Pakai saat energinya penuh.'],
    ['#p5', '5. Di sini HP, Shield, dan efek hero yang kamu ketuk.'],
    ['#turn-order-list', '6. Urutan giliran. Makin cepat hero, makin sering jalan.']];
  let step = -1;
  const hole = Object.assign(document.createElement('div'), { id: 'tut62', hidden: true });
  const card = Object.assign(document.createElement('div'), { id: 'tutc62', hidden: true });
  document.body.append(hole, card);
  const end = () => { step = -1; hole.hidden = card.hidden = true; put('mb5-tut', 1); };
  function draw() {
    const [sel, text] = STEPS[step], r = $(sel)?.getBoundingClientRect();
    if (!r || !r.width) return next();
    Object.assign(hole.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' });
    hole.hidden = card.hidden = false;
    card.style.top = r.top > innerHeight / 2 ? '22%' : '62%';
    card.innerHTML = `<p>${text}</p><button class="btn-small">Lewati</button> <button class="btn-primary">${step === STEPS.length - 1 ? 'Mulai main' : 'Lanjut'}</button>`;
    card.children[1].onclick = end; card.children[2].onclick = () => next();
  }
  function next() { if (++step >= STEPS.length) end(); else draw(); }
  setInterval(() => {
    if (!$('#screen-battle.active')) { hole.hidden = card.hidden = true; step = -1; return; }
    if (step < 0 && !get('mb5-tut') && !vs() && !B.isBusy && !B.isOver && B.activeUnit?.side === 'player') next();
  }, 500);
  $('.guide-tabs').insertAdjacentHTML('beforeend', '<button class="btn-small" id="tut-again">🎓 Ulangi tutorial</button>');
  $('#tut-again').onclick = () => { put('mb5-tut', 0); $('#tut-again').textContent = '✔ Tutorial muncul di pertarungan berikutnya'; };

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

  document.head.insertAdjacentHTML('beforeend', `<style>
    #battle-stage{position:relative}
    .easy-tip{position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:40;background:#000d;padding:3px 12px;border-radius:8px;white-space:nowrap;pointer-events:none}
    @media (orientation:landscape) and (max-height:520px){.easy-tip{bottom:70px}}
    #turn62{position:absolute;top:4px;left:50%;transform:translateX(-50%);z-index:30;white-space:nowrap;font:900 20px system-ui;color:#fff;padding:5px 18px;border-radius:20px;border:2px solid #fff;pointer-events:none}
    #turn62.p1{background:#1d4ed8}#turn62.p2{background:#b91c1c}#turn62[hidden]{display:none}
    #tut62{position:fixed;z-index:960;border:3px solid #fbbf24;border-radius:10px;box-shadow:0 0 0 9999px #000a;pointer-events:none}
    #tutc62{position:fixed;z-index:970;left:50%;transform:translateX(-50%);width:min(360px,86vw);background:#131b31;color:#fff;border:2px solid #fbbf24;border-radius:12px;padding:10px;text-align:center;font:600 14px system-ui}
    #tut62[hidden],#tutc62[hidden]{display:none}
    .x54-grid .h5{width:52px!important;height:52px!important;margin:auto;display:block;border-radius:6px}.x62d{display:none}
    @media (orientation:landscape) and (max-height:520px){
      #turn62{font-size:13px;padding:2px 10px}
      #vs6{max-width:none;padding:3px 8px}.x54-top{padding:2px!important;font-size:12px}.x54-top button{padding:3px 10px!important;font-size:11px!important}
      .x60m{margin-bottom:2px!important;gap:4px!important}.x60m div{display:grid!important;grid-template-columns:1fr 1fr;gap:2px!important;align-content:start}.x60m div>b{grid-column:span 2;font-size:10px}
      .x60m button{font-size:10px!important;padding:3px 1px!important}.x60m small{display:none!important}.x62d{display:block;font-size:10px;margin:1px;min-height:13px}
      .x54-grid{grid-template-columns:repeat(12,minmax(0,1fr))!important;gap:3px!important}.x54-grid button{padding:1px!important;font-size:8px!important;overflow:hidden;white-space:nowrap}.x54-grid small{display:none!important}.x54-grid .h5{width:38px!important;height:38px!important}
    }
  </style>`);
})();

/* v6.3: jeda, layar ganti pemain, getar, ringkasan kalah */
(() => {
  const B = Battle, $ = s => document.querySelector(s);
  const wrap = (n, f) => { const old = B[n]; B[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };
  const open = () => !$('#modal-overlay').classList.contains('hidden');
  /* Selama dialog terbuka (jeda, konfirmasi, ganti pemain), giliran berikutnya ditahan */
  wrap('nextTick', (o, ...a) => {
    if (!open() || B.isOver) return o(...a);
    const units = B.units; B.isBusy = true;
    const retry = () => { if (B.units !== units || B.isOver) return; if (open()) setTimeout(retry, 300); else o(...a); };
    setTimeout(retry, 300);
  });
  const dialog = (title, text, label) => UI.showModal(title, text, [{ text: label, cls: 'btn-primary', action: () => UI.closeModal() }]);
  const pause = Object.assign(document.createElement('button'), { className: 'btn-small', textContent: '⏸ Jeda' });
  pause.onclick = () => { if (!open() && !B.isOver) dialog('⏸ Jeda', 'Pertarungan berhenti setelah aksi yang sedang berjalan.', '▶ Lanjut'); };
  $('.battle-right-controls').prepend(pause);

  let side = null, seen = '', dealt = {};
  wrap('start', (o, ...a) => { side = null; seen = ''; dealt = {}; return o(...a); });
  wrap('renderSkillBar', (o, u, inspect) => {
    o(u, inspect);
    if (inspect || B.isOver || u !== B.activeUnit) return;
    const versus = Game.difficulty === 'versus';
    if (versus && window.SWAP63 && u.side !== side) { side = u.side; const p = u.side === 'player' ? 1 : 2; dialog(`Giliran Pemain ${p}`, `Berikan perangkat ke Pemain ${p}. Waktu berhenti sampai tombol ditekan.`, `Pemain ${p} siap`); }
    const key = u.uid + B.globalActionCount;
    if (key !== seen && (versus || u.side === 'player')) { seen = key; navigator.vibrate?.(u.ultEnergy >= u.hero.ultCost ? [60, 60, 60] : 40); }
  });
  wrap('dealDamage', (o, a, t, ...r) => {
    const before = t ? t.hp + (t.barrier || 0) : 0, out = o(a, t, ...r);
    if (a?.side === 'enemy' && t) dealt[a.hero.name] = (dealt[a.hero.name] || 0) + Math.max(0, before - t.hp - (t.barrier || 0));
    return out;
  });
  wrap('finishMatch', (o, title, desc) => {
    o(title, desc);
    if (Game.difficulty === 'versus' || !title.includes('KEKALAHAN')) return;
    const top = Object.entries(dealt).sort((x, y) => y[1] - x[1]).slice(0, 3);
    if (top.length) $('#modal-desc').insertAdjacentHTML('beforeend', `<h3>Musuh paling berbahaya</h3><p>${top.map(([n, v]) => `${n}: ${Math.round(v)} damage`).join('<br>')}</p><p>Coba incar mereka lebih dulu.</p>`);
  });
})();

/* v6.4: "Layar Utama" terpisah dari "Kembali ke langkah sebelumnya" */
(() => {
  const B = Battle, $ = s => document.querySelector(s);
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };
  const btn = (cls, text, onclick) => Object.assign(document.createElement('button'), { className: cls, textContent: text, onclick });
  document.querySelectorAll('.screen:not(#screen-draft) .panel-header .btn-back').forEach(b => b.textContent = b.closest('#screen-adv') ? '🏠 Layar Utama (tersimpan)' : '🏠 Layar Utama');

  /* Pilih hero: kembali ke pilihan kesulitan / challenge, tim tidak hilang */
  const home = $('#screen-draft .panel-header .btn-back');
  home.textContent = '🏠 Layar Utama';
  let kept = null;
  const prev = btn('btn-back', '', () => { kept = [...Draft.slots]; UI.showScreen(Game.difficulty === 'challenge' ? 'screen-challenge' : 'screen-difficulty'); });
  home.after(prev);
  wrap(Game, 'selectDifficulty', (o, d) => { o(d); if (kept && d !== 'adventure') { Draft.slots = kept; kept = null; Draft.render(); } });
  wrap(UI, 'showScreen', (o, id) => {
    if (id === 'screen-main') kept = null;
    if (id === 'screen-draft') { prev.hidden = Game.difficulty === 'adventure'; prev.textContent = Game.difficulty === 'challenge' ? '⬅ Pilih Modifier' : '⬅ Pilih Kesulitan'; }
    return o(id);
  });

  /* Di arena */
  const exit = $('.battle-left-controls .btn-danger-small');
  const main = btn('btn-small', '🏠 Layar Utama', () => UI.showModal('Ke Layar Utama?', 'Pertandingan saat ini akan hilang.', [
    { text: 'Batal', cls: 'btn-secondary', action: () => UI.closeModal() },
    { text: 'Ya', cls: 'btn-danger', action: () => { B.isOver = true; UI.closeModal(); SoundEngine.stopBgm(); UI.showScreen('screen-main'); SoundEngine.startBgm('menu'); } }]));
  exit.before(main);
  wrap(B, 'start', (o, ...a) => { exit.textContent = Game.difficulty === 'adventure' ? '⬅ Kembali ke Peta' : '⬅ Kembali ke Pilihan Hero'; return o(...a); });
})();
