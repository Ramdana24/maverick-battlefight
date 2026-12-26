/* v6.0: energi per hero, modifier & pengaturan Lawan Teman. Muat PALING AKHIR. */
(() => {
  const B = Battle, $ = s => document.querySelector(s), H = id => HERO_DATABASE.find(h => h.id === id);
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };

  /* Energi: [awal Special, biaya Special (3-4), awal Ultimate, biaya Ultimate (4-5)] */
  const ENERGY = {"oberon":[2,3,2,4],"skadi":[3,3,3,4],"heracles":[2,4,2,5],"hanxinye":[2,3,2,4],"baldur":[2,3,2,4],"fafnir":[3,3,3,4],"prometheus":[2,3,2,4],"cuchulainn":[3,4,2,5],"geb":[2,3,2,4],"wukong":[2,3,2,4],"harpocrates":[3,3,3,4],"hades":[2,4,1,5],"nyx":[2,3,2,4],"moros":[2,3,2,4],"osiris":[3,3,3,4],"gatotkaca":[2,4,1,5],"kumbakarna":[2,3,2,4],"anansi":[1,4,1,5],"fujin":[1,4,1,5],"jormungandr":[3,4,2,5],"artemis":[2,3,2,4],"babayaga":[2,4,1,5],"atlas":[2,3,2,5],"chronos":[2,3,2,4],"ymir":[2,3,2,4],"camazotz":[2,3,2,4],"raijin":[3,3,3,4],"asclepius":[2,3,2,4],"loki":[3,3,3,4],"susanoo":[2,3,2,5],"ares":[3,4,2,5],"agni":[2,3,2,5],"morrigan":[2,3,2,4],"tyr":[2,3,2,4]};
  HERO_DATABASE.forEach(h => { const e = ENERGY[h.id]; if (e) [h.specStart, h.specCost, h.ultStart, h.ultCost] = e; });

  /* ---------- Modifier: pemain memilih SATU ---------- */
  const role = (r, f) => u => u.hero.role === r && f(u);
  const hp = (u, m) => u.maxHp = u.hp = Math.round(u.maxHp * m);
  const mul = (u, k, m) => u[k] = Math.round(u[k] * m);
  const MODS = window.MODS6 = {
    s_hp: ['Statistik', 'Vitalitas', 'Semua hero tim: Max HP +8%.', 'ally', u => hp(u, 1.08)],
    s_dmg: ['Statistik', 'Keganasan', 'Semua hero tim: Damage +7%.', 'ally', u => mul(u, 'baseDmg', 1.07)],
    s_def: ['Statistik', 'Baja', 'Semua hero tim: Armor dan Resistance +20%.', 'ally', u => { mul(u, 'baseArmor', 1.2); mul(u, 'res', 1.2); }],
    s_spd: ['Statistik', 'Kilat', 'Semua hero tim: Speed +6%.', 'ally', u => mul(u, 'baseSpeed', 1.06)],
    r_tank: ['Kelas', 'Tanker: Benteng', 'Tanker tim: Max HP +20%, Armor +30%, Damage +10%.', 'ally', role('Tanker', u => { hp(u, 1.2); mul(u, 'baseArmor', 1.3); mul(u, 'baseDmg', 1.1); })],
    r_strk: ['Kelas', 'Striker: Pemburu', 'Striker tim: Damage +18%.', 'ally', role('Striker', u => mul(u, 'baseDmg', 1.18))],
    r_ctrl: ['Kelas', 'Controller: Dalang', 'Controller tim: Focus +35% dan Speed +18%.', 'ally', role('Controller', u => { mul(u, 'focus', 1.35); mul(u, 'baseSpeed', 1.18); })],
    r_supp: ['Kelas', 'Support: Penjaga', 'Support tim: Max HP +25% dan Speed +12%.', 'ally', role('Support', u => { hp(u, 1.25); mul(u, 'baseSpeed', 1.12); })],
    a_def: ['Area', 'Formasi Kokoh', 'Saat muncul, semua sekutu mendapat Defense Up (2).', 'ally', u => B.addStatus(u, 'defense_up', 2)],
    a_bar: ['Area', 'Kubah Pelindung', 'Saat muncul, semua sekutu mendapat Barrier 12% Max HP.', 'ally', u => B.addBarrier(u, Math.round(u.maxHp * .12))],
    a_slow: ['Area', 'Lumpur Hisap', 'Saat muncul, semua musuh terkena Slow (1).', 'foe', u => B.addStatus(u, 'slow', 1)],
    a_weak: ['Area', 'Aura Gentar', 'Saat muncul, musuh baris depan terkena Offense Down (2).', 'foe', u => u.slot < 3 && B.addStatus(u, 'offense_down', 2)]
  };
  wrap(Game, 'selectDifficulty', (o, d) => { window.PICK6 = null; return o(d); });
  wrap(B, 'start', (o, ...a) => {
    const out = o(...a), pick = window.PICK6;
    if (!pick) return out;
    ['player', 'enemy'].forEach(side => { const m = MODS[pick[side]]; if (!m) return;
      B.units.filter(u => (u.side === side) === (m[3] === 'ally') && !u.isImpostor).forEach(m[4]);
      B.log(`Modifier ${side === 'player' ? 'Pemain 1' : 'Pemain 2'}: ${m[1]}`, true); });
    B.renderBoard(); return out;
  });

  /* ---------- Lawan Teman ---------- */
  if (!$('#btn-vs')) return;
  $('#screen-guide').insertAdjacentHTML('afterend', '<section id="screen-vs6" class="screen"><div class="panel-header"><button class="btn-back" onclick="UI.showScreen(\'screen-main\')">⬅ Kembali</button><h2>LAWAN TEMAN</h2><div class="spacer"></div></div><div id="vs6" class="x54"></div></section>');
  const box = $('#vs6'), cfg = { time: 6, limit: true, mod: false, rounds: 1, swap: true };
  let wins = [];
  try { Object.assign(cfg, JSON.parse(localStorage.getItem('mb5-vs'))); } catch (_) {}
  let on = false, teams, mods, p, backup, left = 0, timer = null;
  const stop = () => { clearInterval(timer); timer = null; }, secs = () => cfg.mod ? 90 : 60;
  const next = () => { stop(); if (p === 0) { p = 1; pass(); } else begin(); };
  function timeout() {
    fill(teams[p]); if (cfg.mod && !mods[p]) mods[p] = Object.keys(MODS)[Math.random() * 12 | 0]; next();
  }
  const full = (t, h) => t.length >= 5 || (cfg.limit && t.filter(id => H(id).role === h.role).length >= 2);
  const fill = t => { for (const h of [...HERO_DATABASE].sort(() => Math.random() - .5)) if (!t.includes(h.id) && !full(t, h)) t.push(h.id); };
  function settings() {
    stop(); on = false;
    const row = (label, key, opts) => `<div class="x60"><b>${label}</b>${opts.map(([v, t]) => `<button data-k="${key}" data-v="${v}" class="${String(cfg[key]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    box.innerHTML = row('Waktu', 'time', [[6, '6 menit'], [10, '10 menit'], [0, 'Tanpa batas']]) + row('Hero per kelas', 'limit', [[true, 'Maksimal 2'], [false, 'Bebas']])
      + row('Mode', 'mod', [[false, 'Normal'], [true, 'Modifier']]) + row('Jumlah game', 'rounds', [[1, '1x'], [2, '2x'], [3, '3x']]) + row('Layar ganti pemain', 'swap', [[true, 'Ya'], [false, 'Tidak']])
      + '<p>Tiap game maksimal 20 ronde. 2x/3x memakai tim yang sama; kalau jumlah menang imbang, poin kemenangan terbesar yang menang.</p><button class="btn-primary" data-go>OK ✔</button>';
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { cfg[b.dataset.k] = JSON.parse(b.dataset.v); settings(); });
    box.querySelector('[data-go]').onclick = () => { try { localStorage.setItem('mb5-vs', JSON.stringify(cfg)); } catch (_) {} wins = []; p = 0;
      if (cfg.limit) teams = teams.map(t => t.filter((id, i) => t.slice(0, i).filter(x => H(x).role === H(id).role).length < 2));
      pass(); };
  }
  function pass() {
    box.innerHTML = `<h3>Berikan perangkat ke Pemain ${p + 1}</h3><p>Waktu memilih ${secs()} detik. Kalau habis, yang belum dipilih diisi acak.</p><button class="btn-primary" data-go>Pemain ${p + 1} siap</button><p><button class="btn-small" data-back>⬅ Kembali ke ${p ? 'Pilihan Hero Pemain 1' : 'Pengaturan'}</button></p>`;
    box.querySelector('[data-back]').onclick = back;
    box.querySelector('[data-go]').onclick = pick;
  }
  function back() { if (p === 0) return settings(); p = 0; pick(); }
  function pick() { stop(); left = secs(); draw(); timer = setInterval(() => { if (--left <= 0) return timeout(); const e = $('#vs6-time'); if (e) e.textContent = left; }, 1000); };
  function draw() {
    const t = teams[p], ok = t.length === 5 && (!cfg.mod || mods[p]);
    const picker = !cfg.mod ? '' : `<div class="x60m">${['Statistik', 'Kelas', 'Area'].map(g => `<div><b>Modifier ${g}</b>${Object.entries(MODS).filter(([, m]) => m[0] === g).map(([id, m]) => `<button data-m="${id}" class="${mods[p] === id ? 'on' : ''}">${m[1]}<small>${m[2]}</small></button>`).join('')}</div>`).join('')}</div><p class="x62d">${mods[p] ? `<b>${MODS[mods[p]][1]}:</b> ${MODS[mods[p]][2]}` : ''}</p>`;
    box.innerHTML = `<div class="x54-top"><button class="btn-small" data-back>⬅ ${p ? 'Pemain 1' : 'Pengaturan'}</button> <b>Pemain ${p + 1} • ${t.length}/5 • ⏱ <span id="vs6-time">${left}</span></b> <button class="btn-small" data-r>🎲 Isi acak</button> <button class="btn-primary" data-ok ${ok ? '' : 'disabled'}>${cfg.mod && !mods[p] ? 'Pilih 1 modifier' : 'Siap ✔'}</button></div>${picker}
      <div class="x54-grid">${HERO_DATABASE.map(h => `<button data-h="${h.id}" class="${t.includes(h.id) ? 'on' : ''}" ${!t.includes(h.id) && full(t, h) ? 'disabled' : ''}>${HEAD(h)}<span>${h.name}</span><small>${h.role}</small></button>`).join('')}</div>`;
    const each = (s, f) => box.querySelectorAll(s).forEach(b => b.onclick = () => { f(b); });
    each('[data-h]', b => { const id = b.dataset.h; t.includes(id) ? t.splice(t.indexOf(id), 1) : t.push(id); draw(); });
    each('[data-m]', b => { mods[p] = b.dataset.m; draw(); });
    each('[data-back]', back);
    each('[data-r]', () => { fill(t); if (cfg.mod && !mods[p]) mods[p] = Object.keys(MODS)[Math.random() * 12 | 0]; draw(); });
    each('[data-ok]', next);
  }
  function begin() {
    on = true; Game.difficulty = 'versus'; window.VSTIME = cfg.time ? cfg.time * 60 : Infinity;
    window.SWAP63 = cfg.swap; window.PICK6 = cfg.mod ? { player: mods[0], enemy: mods[1] } : null; B.start();
  }
  /* Akhir tiap game: hitung poin, lanjut atau umumkan juara seri */
  wrap(B, 'finishMatch', (o, title, desc) => {
    o(title, desc);
    if (!on || Game.difficulty !== 'versus' || cfg.rounds < 2) return;
    const w = title.includes('KEMENANGAN') ? 'player' : title.includes('KEKALAHAN') ? 'enemy' : null;
    const alive = B.units.filter(u => u.alive && u.side === w && !u.isImpostor);
    const pts = !w ? 0 : Math.round(alive.reduce((t, u) => t + 1000 + 500 * Math.max(0, u.hp) / u.maxHp, 0) + Math.max(0, 200 - B.globalActionCount) * 5);
    wins.push({ w, pts });
    const count = s => wins.filter(x => x.w === s).length, best = s => Math.max(0, ...wins.filter(x => x.w === s).map(x => x.pts));
    const a = count('player'), b = count('enemy'), over = wins.length >= cfg.rounds || Math.max(a, b) > cfg.rounds / 2;
    const champ = a !== b ? (a > b ? 1 : 2) : best('player') === best('enemy') ? 0 : best('player') > best('enemy') ? 1 : 2;
    const list = wins.map((x, i) => `Game ${i + 1}: ${x.w ? `Pemain ${x.w === 'player' ? 1 : 2} (${x.pts} poin)` : 'Seri'}`).join('<br>');
    $('#modal-desc').insertAdjacentHTML('afterbegin', `<h2>${over ? (champ ? `🏆 JUARA: PEMAIN ${champ}` : '🤝 SERI') : `Skor ${a} - ${b}`}</h2><p>${list}</p>`);
    const acts = $('#modal-actions');
    acts.innerHTML = `<button class="btn-primary">${over ? 'Selesai' : `Lanjut game ${wins.length + 1} ➜`}</button>`;
    acts.firstChild.onclick = () => { $('#modal-overlay').classList.add('hidden'); if (over) open(); else begin(); };
  });
  function open() { teams = [[], []]; mods = [null, null]; backup ||= [...Game.activeChallenges]; Game.activeChallenges.clear(); Game.difficulty = 'versus'; settings(); UI.showScreen('screen-vs6'); }
  $('#btn-vs').onclick = open;
  wrap(B, 'generateEnemyTeam', (o, fresh) => { if (!on || Game.difficulty !== 'versus') return o(fresh); Game.lastEnemyIds = teams[1]; return teams[1].map(H); });
  wrap(B, 'start', (o, ...a) => {
    if (!on || Game.difficulty !== 'versus') return o(...a);
    let mine = teams[0].map(H);
    Object.defineProperty(Draft, 'slots', { configurable: true, enumerable: true, get: () => mine, set: () => {} }); // v54 tidak boleh menimpa tim
    try { return o(...a); } finally { Object.defineProperty(Draft, 'slots', { configurable: true, enumerable: true, writable: true, value: mine }); }
  });
  wrap(B, 'confirmExitToDraft', (o, ...a) => { if (!on || Game.difficulty !== 'versus') return o(...a); B.isOver = true; wins = []; p = 1; UI.showScreen('screen-vs6'); pick(); });
  wrap(UI, 'showScreen', (o, id) => { if (id !== 'screen-vs6') stop(); if (id === 'screen-main') { on = false; if (backup) { backup.forEach(x => Game.activeChallenges.add(x)); backup = null; } if (Game.difficulty === 'versus') Game.difficulty = 'medium'; } return o(id); });
  document.head.insertAdjacentHTML('beforeend', `<style>#screen-vs6{overflow-y:auto}.x60{display:flex;gap:6px;justify-content:center;align-items:center;margin:8px 0;flex-wrap:wrap}.x60 b{min-width:120px;text-align:right}
    .x60 button,.x60m button{background:#151b2b;color:#fff;border:2px solid #334155;border-radius:8px;padding:8px 12px;cursor:pointer}.x60 button.on,.x60m button.on{border-color:#fbbf24;background:#3b2f0b}
    .x60m{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px}.x60m div{display:flex;flex-direction:column;gap:4px}.x60m button{padding:4px;font-size:12px}.x60m small{display:block;font-size:10px;color:#cbd5e1}</style>`);
})();
