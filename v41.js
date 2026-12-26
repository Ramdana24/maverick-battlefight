/* v4.1: mode Easy & Champion, statistik real-time, timer 6 menit, auto saat diam 3 menit, menu Patch. Muat paling akhir. */
(() => {
  const B = Battle;
  const CHAMP = window.CHAMP ||= { ult: 1, teams: ['gatotkaca fujin chronos babayaga anansi', 'atlas hades heracles oberon baldur', 'ymir susanoo camazotz jormungandr morrigan'] };
  // Pengali HP & damage musuh per mode, hasil kalibrasi simulasi pasca v6.0 & v6.5 (Expert ~35-40% win, Champion ~25% win)
  const MULT = window.MULT ||= { easy: .955, medium: 1.04, hard: 1.03, expert: 1.04, champion: 1.065 };
  const EXPERT = ['atlas hades heracles oberon baldur', 'ymir susanoo camazotz jormungandr morrigan', 'kumbakarna nyx agni wukong asclepius'];
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };
  const pct = m => Math.round(Math.abs(m - 1) * 100);
  const $ = s => document.querySelector(s);

  /* ---------- Mode ---------- */
  wrap(Game, 'selectDifficulty', (o, d) => {
    o(d);
    if (d === 'easy' || d === 'champion') $('#draft-mode-info').textContent = `Kesulitan: ${d.toUpperCase()} • Maksimal 2 Hero per Role`;
  });
  wrap(B, 'generateEnemyTeam', (o, fresh = true) => {
    const pool = { expert: EXPERT, champion: CHAMP.teams }[Game.difficulty];
    if (!pool || !fresh) return o(fresh);
    Game.lastEnemyIds = pool[Math.random() * pool.length | 0].split(' ');
    return Game.lastEnemyIds.map(id => HERO_DATABASE.find(h => h.id === id));
  });
  wrap(B, 'createUnitInstance', (o, hero, side, slot) => {
    const u = o(hero, side, slot), d = Game.difficulty;
    if (side !== 'enemy') return u;
    u.maxHp = u.hp = Math.round(u.maxHp * MULT[d]);
    u.baseDmg = Math.round(u.baseDmg * MULT[d]);
    if (d === 'champion') u.ultEnergy = Math.min(hero.ultCost, u.ultEnergy + CHAMP.ult);
    return u;
  });
  wrap(B, 'renderSkillBar', (o, u, inspect) => {
    o(u, inspect);
    if (Game.difficulty === 'easy' && !inspect && u.side === 'player')
      document.getElementById('active-unit-banner').insertAdjacentHTML('beforeend', '<div class="easy-tip">💡 Pilih target. Pakai Ulti atau Special kalau energinya penuh.</div>');
  });
  const bonus = d => MULT[d] === 1 ? 'normal' : `${MULT[d] > 1 ? '+' : '-'}${pct(MULT[d])}%`;
  const card = (d, cls, icon, sub, items) => `<div class="diff-card ${cls}" onclick="Game.selectDifficulty('${d}')"><div class="diff-icon">${icon}</div><h3>${d.toUpperCase()}</h3><p class="diff-sub">${sub}</p><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn-primary">Pilih ${d[0].toUpperCase() + d.slice(1)}</button></div>`;
  ['medium', 'hard', 'expert'].forEach((d, i) => document.querySelectorAll('.difficulty-grid .diff-card ul')[i]?.insertAdjacentHTML('beforeend', `<li>HP & damage musuh: <b>${bonus(d)}</b>.</li>`));
  $('.difficulty-grid').insertAdjacentHTML('afterbegin', card('easy', '', '🌱', 'Untuk belajar', [`HP & damage musuh: <b>${bonus('easy')}</b>.`, 'Ada petunjuk di tiap giliranmu.']));
  $('.difficulty-grid').insertAdjacentHTML('beforeend', card('champion', 'expert', '🏆', 'Di atas Expert', [`HP & damage musuh: <b>${bonus('champion')}</b>.`, `<b>+${CHAMP.ult} energi Ultimate</b> di awal.`, 'Tim Expert terkuat hasil simulasi.']));

  /* ---------- AI musuh: Hard incar HP terendah; Expert & Champion juga dahulukan Support/Controller ---------- */
  wrap(B, 'performSkill', (o, a, key, t) => {
    const d = Game.difficulty;
    if (a.side === 'enemy' && !a.isImpostor && ['hard', 'expert', 'champion'].includes(d) && (d !== 'hard' || Math.random() < .5)) {
      const score = u => d === 'hard' ? u.hp + (u.barrier || 0) : (u.hp + (u.barrier || 0)) / u.maxHp - (['Support', 'Controller'].includes(u.hero.role) ? .35 : 0);
      t = [...B.getValidTargets(a)].sort((p, q) => score(p) - score(q))[0] || t;
    }
    return o(a, key, t);
  });

  /* ---------- Statistik real-time: nilai dasar tetap, selisih ditulis + / - ---------- */
  let sel = null, turnOf = null;
  wrap(B, 'onUnitClicked', (o, uid) => { sel = uid; turnOf = B.activeUnit; o(uid); });
  wrap(B, 'inspectUnit', (o, uid, e) => { sel = uid; turnOf = B.activeUnit; o(uid, e); });
  const PASSIVE = { nyx: [15, 50], susanoo: [30, 0], heracles: [0, 50], hanxinye: [10, 0], osiris: [20, 0], wukong: [0, 15] };
  function panel() {
    const side = $('.battle-log-sidebar');
    if (!side || !B.units.length) return;
    let box = document.getElementById('rt-stats');
    if (!box) { box = document.createElement('div'); box.id = 'rt-stats'; side.appendChild(box); }
    if (turnOf !== B.activeUnit) sel = null;
    const u = B.units.find(x => x.uid === sel) || B.activeUnit || B.units[0], h = u.hero;
    const alive = (s, id) => B.units.some(x => x.alive && !x.isImpostor && x.side === s && x.hero.id === id);
    const has = k => B.hasStatus(u, k), p = has('silent') ? [0, 0] : PASSIVE[h.id] || [0, 0];
    const mor = alive(u.side, 'morrigan'), art = alive(u.side === 'player' ? 'enemy' : 'player', 'artemis');
    const baseCrit = 10 + (h.critBonus || 0) * 100;
    const baseCritDmg = 150 + (h.critDmgBonus || 0) * 100;
    const row = (label, base, now, unit = '') => { const d = Math.round(now - base);
      return `<div class="hsi-row"><span class="hsi-label">${label}</span><span class="hsi-val">${base}${unit}${d ? ` <b style="color:${d > 0 ? '#4ade80' : '#f87171'}">${d > 0 ? '+' : ''}${d}${unit}</b>` : ''}</span></div>`; };
    const html = `<div class="hsi-hero-name">${h.name}</div><div class="hsi-hero-meta">${u.side === 'player' ? 'Tim Kita' : 'Tim Musuh'} • ${h.role}${u.alive ? '' : ' • Gugur'}</div>
      <div class="hsi-row"><span class="hsi-label">HP</span><span class="hsi-val">${Math.max(0, Math.round(u.hp))}/${u.maxHp}</span></div>
      <div class="hsi-row"><span class="hsi-label">Barrier</span><span class="hsi-val">${Math.round(u.barrier || 0)}</span></div>
      ${row('Max HP', h.hp, u.maxHp)}${row('Damage', h.dmg, B.getEffectiveDamage(u))}${row('Armor', h.armor, B.getEffectiveArmor(u))}${row('Speed', h.speed, B.getEffectiveSpeed(u))}
      ${row('Focus', h.focus, u.focus * (has('offense_up') ? 1.5 : 1))}${row('Resist', h.res, B.getEffectiveResist(u))}
      ${row('Crit', baseCrit, Math.min(100, baseCrit + (u.prdMisses || 0) * 4 + p[0] + (mor ? 7 : 0)), '%')}${row('Crit DMG', baseCritDmg, baseCritDmg + p[1] + (mor ? 10 : 0) - (art ? 25 : 0), '%')}
      <div class="hsi-section-title">Efek aktif</div>${u.statuses.map(s => `<div style="font-size:11px">${StatusArt.ICONS[s.key] || '•'} ${STATUS_DEFS[s.key].name}${s.stacks > 1 ? ' x' + s.stacks : ''} (${s.duration > 20 ? '∞' : s.duration})</div>`).join('') || '<div style="font-size:11px;color:#94a3b8">Tidak ada</div>'}`;
    if (box.dataset.h !== html) box.innerHTML = box.dataset.h = html;
  }

  /* ---------- Timer 6 menit & diam 3 menit ---------- */
  const LIMIT = 360, IDLE = 180;
  const limit = () => (Game.difficulty === 'versus' && window.VSTIME) || ({ expert: 480, champion: 600 }[Game.difficulty] || LIMIT);
  let left = LIMIT, idle = 0, last = Date.now(), expired = false;
  const autoBtn = () => [...document.querySelectorAll('.battle-right-controls button')].find(b => /Auto/.test(b.textContent));
  const clock = document.createElement('span');
  clock.id = 'match-clock';
  $('.battle-center-info').appendChild(clock);
  const show = () => { const s = Math.ceil(Math.max(0, left)); clock.textContent = isFinite(s) ? `⏱ ${s / 60 | 0}:${String(s % 60).padStart(2, '0')}` : '⏱ ∞'; clock.style.cssText = `font-weight:900;margin-left:8px;color:${s <= 60 ? '#f87171' : '#fde047'}`; };
  wrap(B, 'start', (o, ...a) => {
    left = limit(); idle = 0; expired = false; sel = null; last = Date.now();
    const b = autoBtn(); if (b?.classList.contains('px-on')) b.click(); // auto tidak terbawa dari laga sebelumnya
    show(); return o(...a);
  });
  wrap(B, 'finishMatch', (o, title, desc) => o(expired ? title.replace('BATAS 20 RONDE', 'WAKTU HABIS') : title, expired && desc ? `Waktu ${limit() / 60} menit habis. ${desc.replace('Batas 20 Ronde tercapai! ', '')}` : desc));
  ['pointerdown', 'keydown'].forEach(n => document.addEventListener(n, () => idle = 0, true));
  setInterval(() => {
    const now = Date.now(), dt = (now - last) / 1000; last = now;
    if (!$('#screen-battle')?.classList.contains('active')) return;
    panel();
    if (B.isOver || !document.getElementById('modal-overlay').classList.contains('hidden')) return;
    left -= Game.difficulty === 'adventure' ? 0 : dt; idle += dt; show(); clock.hidden = Game.difficulty === 'adventure';
    const b = autoBtn();
    if (idle >= IDLE && Game.difficulty !== 'versus' && b && !b.classList.contains('px-on')) { b.click(); B.log('🤖 3 menit tanpa sentuhan: Auto Battle aktif.', true); }
    if (!B.isBusy && (B.activeUnit?.side === 'player' || Game.difficulty === 'versus') && !B.getEnemies(B.activeUnit).length) { B.isBusy = true; B.nextTick(); } // cegah macet
    if (left <= 0) {
      expired = true;
      B.globalActionCount = Math.max(200, B.globalActionCount);
      // Kalau sedang menunggu pemain, langsung nilai; kalau sedang animasi, dinilai setelah aksi selesai
      if (!B.isBusy && (B.activeUnit?.side === 'player' || Game.difficulty === 'versus')) { B.isBusy = true; B.nextTick(); }
    }
  }, 250);

  /* ---------- Menu Patch ---------- */
  const LOG = window.PATCHES;
  $('#screen-guide').insertAdjacentHTML('afterend', `<section id="screen-patch" class="screen"><div class="panel-header"><button class="btn-back" onclick="UI.showScreen('screen-main')">⬅ Kembali ke Layar Utama</button><h2>CATATAN PATCH</h2><div class="spacer"></div></div>
    <div style="max-width:700px;margin:auto;padding:16px;line-height:1.7">${LOG.map(([v, l]) => `<h3>Versi ${v}</h3><ul style="margin:6px 0 18px 20px">${l.map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}</div></section>`);
  $('#screen-main button[onclick="UI.openGuide()"]').insertAdjacentHTML('afterend', `<button class="btn-secondary" onclick="UI.showScreen('screen-patch')">🛠️ PATCH</button>`);

  document.head.insertAdjacentHTML('beforeend', `<style>
    .difficulty-grid{grid-template-columns:repeat(auto-fit,minmax(190px,1fr))!important}
    #hero-stat-inspector{display:none!important}
    #rt-stats{overflow-y:auto;min-height:0;flex:1;padding:6px}
    .easy-tip{font-size:11px;color:#86efac}
    #screen-draft .hero-pick-card .hero-face{width:100%!important;max-width:92px;height:auto!important;aspect-ratio:3/4;margin:0 auto 8px!important;padding:4px!important;box-sizing:border-box;overflow:hidden;border-radius:10px!important;background:#0b1220!important;display:flex!important;align-items:flex-end;justify-content:center}
    #screen-draft .hero-pick-card .hero-face svg.hero-sprite-25d{width:100%!important;height:100%!important;aspect-ratio:auto!important;border-radius:6px}
    @media (orientation:landscape) and (max-height:520px){.easy-tip{font-size:9px}#screen-battle .v4-est{display:none}}
  </style>`);

  /* ---------- Versi & Panduan otomatis ---------- */
  const VER = LOG[0][0];
  document.title = `Maverick Battlefight v${VER} — By Ramdana Damarjati`;
  $('.version-badge').textContent = `VERSION ${VER} • 5V5 TACTICAL TURN-BASED`;
  $('#screen-guide h2').textContent = `PANDUAN MAVERICK BATTLEFIGHT v${VER}`;
  const rosterTab = $('.tab-btn[onclick*="roster"]');
  if (rosterTab) rosterTab.textContent = `4. Direktori ${HERO_DATABASE.length} Karakter`;
  /* Persentase efek diukur dari fungsi engine yang sedang berlaku */
  const effect = (fn, key) => {
    const u = st => ({ side: '-', hero: { id: '' }, baseDmg: 1000, baseArmor: 1000, baseSpeed: 1000, maxHp: 1, hp: 1, statuses: st });
    const d = Math.round((B[fn](u([{ key, duration: 1 }])) / B[fn](u([])) - 1) * 100);
    return `<p>• <strong>${STATUS_DEFS[key].name}:</strong> ${d > 0 ? '+' : ''}${d}%</p>`;
  };
  const sec = (title, lines) => `<div class="guide-section"><h3>${title}</h3>${lines.map(x => `<p>• ${x}</p>`).join('')}</div>`;
  wrap(UI, 'switchGuideTab', (o, tab, btn) => {
    o(tab, btn);
    const box = document.getElementById('guide-content');
    if (tab === 'basics') box.innerHTML = sec('Tim & giliran', ['5 hero per tim, maksimal 2 per role. Tiga di depan, dua di belakang.', 'Semua hero hidup mendapat +1 energi Special dan Ultimate tiap 10 giliran.', 'Serangan tambahan (Counter, Assist, Pasif) tidak memicu reaksi berantai.'])
      + sec('Batas pertarungan', [`20 ronde atau ${LIMIT / 60} menit (Expert 8, Champion 10), mana yang lebih dulu. Pemenang: hero hidup terbanyak, lalu total HP.`, `Auto Battle aktif setelah ${IDLE / 60} menit tanpa sentuhan.`])
      + sec('Tingkat kesulitan (HP & damage musuh)', Object.keys(MULT).filter(d => d !== 'challenge' && d !== 'adventure' && d !== 'versus').map(d => `<strong>${d.toUpperCase()}:</strong> ${bonus(d)}${d === 'champion' ? `, +${CHAMP.ult} energi Ultimate di awal` : ''}`));
    if (tab === 'formulas') box.innerHTML = sec('Damage', ['Blind atau Evade membuat serangan meleset, kecuali penyerang punya Precision.', 'Crit: dasar 10% (naik 4% tiap gagal crit), damage 150%.', 'Armor mengurangi damage sebesar Armor / (Armor + 650). Piercing mengabaikannya.', 'Barrier habis dulu sebelum HP. Maksimal 50% Max HP.'])
      + sec('Debuff', ['Deflect menahan 70% (50% jika penyerang punya Precision, yang juga menambah Focus 60%).', 'Tanpa Deflect: peluang = Focus / (Focus + Resist) + 25%, antara 15% dan 95%. Defense Up/Down ikut mengubah Resist.'])
      + `<div class="guide-section"><h3>Besar efek status saat ini</h3>${[['getEffectiveDamage', 'offense_up'], ['getEffectiveDamage', 'offense_down'], ['getEffectiveArmor', 'defense_up'], ['getEffectiveArmor', 'defense_down'], ['getEffectiveSpeed', 'speed_up'], ['getEffectiveSpeed', 'slow']].map(x => effect(...x)).join('')}<p>• <strong>Resistance:</strong> Defense Up +50%, Defense Down -33%</p></div>`;
  });

  /* Detail hero di layar pilih: energi ikut data */
  wrap(Draft, 'showStandingPreview', (o, h) => {
    o(h);
    document.querySelector('#hero-standing-showcase .hero-crit-spd-box')?.insertAdjacentHTML('beforeend', `<br><b>Energi Special:</b> ${h.specStart}/${h.specCost} &bull; <b>Ultimate:</b> ${h.ultStart}/${h.ultCost} (awal/biaya)`);
  });
})();