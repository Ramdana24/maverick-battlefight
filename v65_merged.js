/* v5.4: tampilan HP di luar pertarungan, Lawan Teman (1 perangkat), Simpan/Muat progres. Muat paling akhir. */
(() => {
  const B = Battle, $ = s => document.querySelector(s), H = id => HERO_DATABASE.find(h => h.id === id);
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };
  const PICK = 60, turnSecs = () => window.PICK6 ? 90 : 60, vs = () => Game.difficulty === 'versus';
  window.MULT.versus = 1;
  const screen = (id, title) => { $('#screen-guide').insertAdjacentHTML('afterend', `<section id="${id}" class="screen"><div class="panel-header"><button class="btn-back" onclick="UI.showScreen('screen-main')">⬅ Kembali</button><h2>${title}</h2><div class="spacer"></div></div><div id="${id}-box" class="x54"></div></section>`); return $(`#${id}-box`); };

  /* ---------- Lawan Teman ---------- */
  const box = screen('screen-vs', 'LAWAN TEMAN');
  let teams = [[], []], p = 0, left = 0, timer = null, backup = null;
  const stop = () => { clearInterval(timer); timer = null; };
  const full = (t, h) => t.length >= 5 || t.filter(id => H(id).role === h.role).length >= 2;
  const fill = t => { for (const h of [...HERO_DATABASE].sort(() => Math.random() - .5)) if (!t.includes(h.id) && !full(t, h)) t.push(h.id); };
  function ready() {
    stop();
    box.innerHTML = `<h3>Berikan perangkat ke Pemain ${p + 1}</h3><p>Waktu memilih ${PICK} detik. Kalau habis, sisa hero diisi acak. Tiap giliran ${TURN} detik, lewat itu hero jalan otomatis.</p><button class="btn-primary">Pemain ${p + 1} siap</button>`;
    box.querySelector('button').onclick = () => { left = PICK; draw(); timer = setInterval(() => { if (--left <= 0) done(); else $('#vs-time').textContent = left; }, 1000); };
  }
  function done() { fill(teams[p]); stop(); if (p === 0) { p = 1; ready(); } else { Game.difficulty = 'versus'; B.start(); } }
  function draw() {
    const t = teams[p];
    box.innerHTML = `<div class="x54-top"><b>Pemain ${p + 1} • ${t.length}/5 • ⏱ <span id="vs-time">${left}</span></b> <button class="btn-small" data-r>🎲 Isi acak</button> <button class="btn-primary" data-ok ${t.length < 5 ? 'disabled' : ''}>Siap ✔</button></div>
      <div class="x54-grid">${HERO_DATABASE.map(h => `<button data-h="${h.id}" class="${t.includes(h.id) ? 'on' : ''}" ${!t.includes(h.id) && full(t, h) ? 'disabled' : ''}>${HeroArt.render(h)}<span>${h.name}</span><small>${h.role}</small></button>`).join('')}</div>`;
    box.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const id = b.dataset.h; t.includes(id) ? t.splice(t.indexOf(id), 1) : t.push(id); draw(); });
    box.querySelector('[data-r]').onclick = () => { fill(t); draw(); };
    box.querySelector('[data-ok]').onclick = done;
  }
  const openVs = () => { teams = [[], []]; p = 0; if (!backup) backup = [...Game.activeChallenges]; Game.activeChallenges.clear(); Game.difficulty = 'versus'; ready(); UI.showScreen('screen-vs'); };
  const labels = () => { const l = document.querySelectorAll('#screen-battle .side-label'); if (l[1]) { l[0].textContent = vs() ? 'PEMAIN 1' : 'TIM KITA'; l[1].textContent = vs() ? 'PEMAIN 2' : 'TIM MUSUH'; } };
  wrap(B, 'generateEnemyTeam', (o, fresh) => { if (!vs()) return o(fresh); Game.lastEnemyIds = teams[1]; return teams[1].map(H); });
  wrap(B, 'start', (o, ...a) => { if (vs()) Draft.slots = teams[0].map(H); idle = 0; labels(); return o(...a); });
  wrap(B, 'confirmExitToDraft', (o, ...a) => { if (!vs()) return o(...a); B.isOver = true; openVs(); });
  wrap(B, 'finishMatch', (o, title, desc) => o(vs() ? title.replace(/KEMENANGAN/, 'PEMAIN 1 MENANG').replace(/KEKALAHAN/, 'PEMAIN 2 MENANG') : title, desc));
  wrap(B, 'renderSkillBar', (o, u, i) => { o(u, i); if (vs() && !i) $('#active-unit-banner').insertAdjacentHTML('afterbegin', `<b style="color:${u.side === 'player' ? '#60a5fa' : '#f87171'}">PEMAIN ${u.side === 'player' ? 1 : 2} <span id="vs-turn"></span></b> `); });
  let idle = 0, key = '';
  document.addEventListener('pointerdown', () => idle = 0, true);
  setInterval(() => {
    const u = B.activeUnit;
    if (!vs() || !u || B.isOver || B.isBusy || !$('#screen-battle.active') || !$('#modal-overlay').classList.contains('hidden')) return;
    const k = u.uid + B.globalActionCount; if (k !== key) { key = k; idle = 0; }
    const tag = $('#vs-turn'); if (tag) tag.textContent = `⏱${Math.max(0, turnSecs() - ++idle)}`;
    if (idle < turnSecs()) return;
    const t = [...B.getValidTargets(u)].sort((a, b) => a.hp - b.hp)[0];
    if (!t) return;
    B.lockedTargetUid = t.uid;
    const ok = (e, c) => u[e] >= u.hero[c] && !B.hasStatus(u, 'ability_block');
    B.triggerSkillButton(ok('ultEnergy', 'ultCost') ? 'ultimate' : ok('specEnergy', 'specCost') ? 'special' : 'basic');
  }, 1000);

  /* ---------- Simpan / Muat ---------- */
  const sbox = screen('screen-save', 'SIMPAN PROGRES');
  const mine = k => /^(mbf|mb_|mb5|maverick)/i.test(k) || k === 'mb-roster';
  const code = () => { const d = {}; try { Object.keys(localStorage).filter(mine).forEach(k => d[k] = localStorage.getItem(k)); } catch (_) {} return btoa(unescape(encodeURIComponent(JSON.stringify(d)))); };
  function openSave() {
    sbox.innerHTML = `<p>Progres tersimpan otomatis di browser ini. Supaya tidak hilang saat data browser dihapus atau ganti HP, <b>unduh file cadangan</b>.</p>
      <button class="btn-primary" data-d>💾 Unduh cadangan</button> <label class="btn-secondary">📂 Pulihkan dari file<input type="file" accept=".txt" hidden></label><p id="s-msg"></p>`;
    const msg = t => $('#s-msg').textContent = t;
    sbox.querySelector('[data-d]').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code()], { type: 'text/plain' })); a.download = `maverick-save-${new Date().toISOString().slice(0, 10)}.txt`; a.click(); msg('File cadangan diunduh.'); };
    sbox.querySelector('input').onchange = async e => {
      try { const d = JSON.parse(decodeURIComponent(escape(atob((await e.target.files[0].text()).trim())))); const list = Object.entries(d).filter(([k]) => mine(k)); if (!list.length) throw 0; list.forEach(([k, v]) => localStorage.setItem(k, v)); location.reload(); }
      catch (_) { msg('File tidak dikenali, atau berisi progres kosong.'); }
    };
    UI.showScreen('screen-save');
  }

  const anchor = $('#screen-main button[onclick="UI.openGuide()"]');
  anchor.insertAdjacentHTML('beforebegin', '<button class="btn-secondary" id="btn-vs">👥 LAWAN TEMAN</button>');
  anchor.insertAdjacentHTML('afterend', '<button class="btn-secondary" id="btn-save">💾 SIMPAN</button>');
  $('#btn-vs').onclick = openVs; $('#btn-save').onclick = openSave;
  wrap(UI, 'showScreen', (o, id) => {
    if (id !== 'screen-vs' && id !== 'screen-battle') stop();
    if (id === 'screen-main') { if (backup) { backup.forEach(x => Game.activeChallenges.add(x)); backup = null; } if (vs()) Game.difficulty = 'medium'; }
    o(id);
  });

  /* ---------- Tampilan ---------- */
  document.head.insertAdjacentHTML('beforeend', `<style>
  .x54{max-width:900px;width:100%;box-sizing:border-box;margin:0 auto;padding:10px;text-align:center}.x54-top{position:sticky;top:0;z-index:5;background:#0b0f19;padding:6px}
  .x54-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:6px}
  .x54-grid button{background:#151b2b;border:2px solid #334155;border-radius:8px;color:#fff;padding:3px;font-size:11px}.x54-grid button.on{border-color:#fbbf24;background:#3b2f0b}.x54-grid button:disabled{opacity:.3}
  .x54-grid span,.x54-grid small{display:block}.x54-grid svg.hero-sprite-25d{height:56px!important;width:100%!important}
  #screen-vs,#screen-save{overflow-y:auto}
  @media (orientation:landscape) and (max-height:520px){
    .panel-header{padding:3px 8px!important;min-height:0!important}.panel-header h2{font-size:14px!important}.panel-subtitle{display:none}
    #screen-main .main-container{display:grid!important;grid-template-columns:1fr 1.6fr;grid-template-rows:auto auto 1fr;gap:4px 16px;align-items:center;width:96vw!important;max-width:none!important;height:96dvh;padding:8px!important;margin:auto}
    #screen-main .main-container>:not(.menu-buttons){grid-column:1}#screen-main .game-title{font-size:26px!important;margin:0!important}#screen-main .version-badge,#screen-main .creator-credit{font-size:10px!important;margin:0!important}
    #screen-main .menu-buttons{grid-column:2;grid-row:1/4;display:grid!important;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:8px!important;height:100%;margin:0!important;max-width:none!important}
    #screen-main .menu-buttons button{margin:0!important;padding:4px!important;font-size:13px!important;width:100%!important}
    #screen-main .menu-buttons .btn-primary{grid-column:span 2;font-size:18px!important}
    .difficulty-grid{grid-template-columns:repeat(5,1fr)!important;gap:6px!important;padding:6px!important}
    .diff-card{padding:6px!important;min-height:0!important;display:flex;flex-direction:column;justify-content:space-between;height:calc(100dvh - 60px)}
    .diff-card h3{font-size:13px!important;margin:0!important}.diff-icon{font-size:24px!important;margin:0!important}.diff-sub{font-size:9px!important;margin:0!important}
    .diff-card ul{font-size:10px!important;padding-left:12px!important;margin:0!important}.diff-card li:not(:has(b)){display:none}.diff-card button{font-size:11px!important;padding:6px 2px!important}
    #challenge-list{grid-template-columns:repeat(4,1fr)!important;gap:5px!important;padding:5px!important}#challenge-list>*{padding:5px!important;font-size:10px!important;min-width:0}#challenge-list p{font-size:9px!important;margin:2px 0 0!important}
    #screen-challenge small{display:none}#screen-challenge p{margin:4px 0!important}
    #screen-guide .guide-tabs{flex-wrap:nowrap!important;overflow-x:auto;padding:3px!important}.guide-tabs button{font-size:10px!important;white-space:nowrap;padding:4px 8px!important}#guide-content{font-size:12px;padding:8px!important}
    #adv-box{font-size:12px;padding:6px!important}#adv-box h3{margin:4px 0!important;font-size:14px}.adv{gap:5px!important;margin:5px 0!important;flex-wrap:nowrap;overflow-x:auto}.adv.small{flex-wrap:wrap}.adv .btn-secondary{font-size:11px;padding:6px!important;flex-basis:160px!important}
  }
  </style>`);
})();
 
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
    const out = o(...a), pick = Game.difficulty === 'versus' && window.PICK6;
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
    box.innerHTML = `<div class="x54-top"><button class="btn-small" data-back>⬅ ${p ? 'Pemain 1' : 'Pengaturan'}</button> <b>Pemain ${p + 1} • ${t.length}/5 • ⏱ <span id="vs6-time">${left}</span></b> <button class="btn-small" data-r>🎲 Isi acak</button> <button class="btn-primary" data-ok ${ok ? '' : 'disabled'}>${cfg.mod && !mods[p] ? 'Pilih 1 modifier' : 'Siap ✔'}</button></div><div class="form65">${window.formation65(t)}</div>${picker}
      <div class="x54-grid">${HERO_DATABASE.map(h => `<button data-h="${h.id}" class="${t.includes(h.id) ? 'on' : ''}" ${!t.includes(h.id) && full(t, h) ? 'disabled' : ''}>${HEAD(h)}<span>${h.name}</span><small>${h.role}</small></button>`).join('')}</div>`;
    const each = (s, f) => box.querySelectorAll(s).forEach(b => b.onclick = () => { f(b); });
    box.querySelector('.form65').onswap65 = (i, j) => { [t[i], t[j]] = [t[j], t[i]]; draw(); };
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
 
/* v6.5: panduan aura & jenis damage, geser posisi hero, tombol HP. Muat PALING AKHIR. */
(() => {
  const B = Battle, $ = s => document.querySelector(s), H = id => HERO_DATABASE.find(h => h.id === id);
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };
  const sec = (t, html) => `<div class="guide-section"><h3>${t}</h3>${html}</div>`;
  const list = l => l.map(x => `<p>• ${x}</p>`).join('');

  function auraDamage() {
    const hit = (arm, mult = 1, pierce) => Math.round(2000 * 2 * mult * (pierce ? 1 : 1 - arm / (arm + 650)));
    const rows = [['Damage biasa', hit(580)], ['Damage biasa, target Defense Up (Armor ×2)', hit(1160)], ['Damage biasa, target Defense Down (Armor ×0,5)', hit(290)],
      ['Crit (×150%)', hit(580, 1.5)], ['Piercing (abaikan Armor)', hit(580, 1, true)]];
    return sec('✨ Aura Support', list(Object.entries(window.AURA).map(([id, t]) => `<strong>${H(id).name}:</strong> ${t}.`))
        + list(['Aktif selama Support pemilik aura masih hidup, termasuk saat terkena Silent.', 'Berlaku untuk tim mana pun yang memilikinya, termasuk musuh.']))
      + sec('⚔️ Jenis damage', list(['<strong>Biasa:</strong> Damage hero × persen skill, dikurangi Armor sebesar Armor / (Armor + 650).',
        '<strong>Piercing:</strong> menembus seluruh Armor, jadi Defense Up tidak membantu.', '<strong>Crit:</strong> peluang dasar 10% (naik 4% tiap gagal), damage 150% ditambah bonus Crit Damage.',
        '<strong>Bleed:</strong> 5% Max HP per tumpukan di awal giliran korban. Mengabaikan Armor dan Barrier.', '<strong>Barrier:</strong> menyerap damage serangan sebelum HP.',
        'Counter, Assist, dan serangan pasif memakai aturan yang sama. Beberapa Tanker punya pengurang damage dari pasifnya.']))
      + sec('Contoh: Damage 2000, skill 200%, target Armor 580', `<div class="v4-stats"><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>`);
  }
  $('.guide-tabs').insertAdjacentHTML('beforeend', `<button class="tab-btn" onclick="UI.switchGuideTab('aura', this)">✨ Aura & Damage</button>`);
  wrap(UI, 'switchGuideTab', (o, tab, btn) => {
    if (tab !== 'aura' && tab !== 'statuses') return o(tab, btn);
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    $('#guide-content').innerHTML = tab === 'aura' ? auraDamage() : [['✨ Buff', true], ['☠️ Debuff', false]].map(([t, buff]) =>
      sec(t, list(Object.entries(STATUS_DEFS).filter(([, d]) => d.cat.startsWith('buff') === buff).map(([k, d]) => `${StatusArt.ICONS[k] || '•'} <strong>${d.name}:</strong> ${d.desc}`)))).join('');
  });

  /* Geser (drag & drop) posisi hero: pilih hero, Petualangan, Lawan Teman */
  const ITEM = '#d5 .s5[data-s], [data-pos]';
  let from = null;
  document.addEventListener('pointerdown', e => { from = e.target.closest('button[data-x]') ? null : e.target.closest(ITEM); if (from) from.style.opacity = .5; }, true);
  document.addEventListener('pointercancel', () => { if (from) from.style.opacity = ''; from = null; }, true);
  document.addEventListener('pointerup', e => {
    const a = from, b = document.elementFromPoint(e.clientX, e.clientY)?.closest(ITEM); from = null;
    if (!a) return;
    a.style.opacity = '';
    if (!b || a === b) return;
    if (a.dataset.s !== undefined && b.dataset.s !== undefined) { const i = +a.dataset.s, j = +b.dataset.s; [Draft.slots[i], Draft.slots[j]] = [Draft.slots[j], Draft.slots[i]]; Draft.render(); }
    else if (a.parentElement === b.parentElement) a.parentElement.onswap65?.(+a.dataset.pos, +b.dataset.pos);
  }, true);
  window.formation65 = ids => ids.map((id, i) => `<span data-pos="${i}"><small>${i < 3 ? 'Depan' : 'Belakang'}</small>${H(id).name}</span>`).join('');
  wrap(UI, 'showScreen', (o, id) => {
    o(id);
    const run = window.ADV?.run;
    if (id !== 'screen-adv' || !run || run.offer || run.swap) return;
    const row = Object.assign(document.createElement('div'), { className: 'form65' });
    const draw = () => row.innerHTML = formation65(run.team);
    row.onswap65 = (i, j) => { [run.team[i], run.team[j]] = [run.team[j], run.team[i]]; try { localStorage.setItem('mbf_adv', JSON.stringify(run)); } catch (_) {} draw(); };
    draw(); $('#adv-box h3')?.after(row);
  });

  document.head.insertAdjacentHTML('beforeend', `<style>
    #d5 .s5,[data-pos]{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
    .form65{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin:4px 0}.form65 span{background:#151b2b;border:2px solid #334155;border-radius:8px;padding:4px 10px;min-width:70px;font-size:12px;text-align:center}.form65 small{display:block;color:#94a3b8;font-size:9px}
    .panel-header{position:sticky;top:0;z-index:60}
    @media (max-height:520px){.panel-header{padding-left:max(10px,env(safe-area-inset-left))!important}.panel-header .btn-back{min-height:40px;min-width:110px;font-size:13px!important;padding:6px 14px!important;position:relative;z-index:61;touch-action:manipulation}}
  </style>`);

  /* Tanpa mengubah anim.js & ui5.js: sembunyikan lapisan gelap Ultimate, tampilkan Crit Damage asli */
  window.HEAD ||= h => HeroArt.render(h);
  new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    if (n.parentElement?.id === 'battle-stage' && n.style.background.startsWith('rgb(0, 0, 0)')) n.style.display = 'none';
    const info = n.matches('.info5') ? n : n.querySelector('.info5'), h = info && HERO_DATABASE.find(y => info.querySelector('h3')?.textContent.startsWith(y.name + ' ·'));
    if (h?.critDmgBonus) info.querySelectorAll('.st div').forEach(d => { if (d.firstChild.textContent === 'Crit Damage') d.lastChild.textContent = `${150 + h.critDmgBonus * 100}%`; });
  }))).observe(document.body, { childList: true, subtree: true });
})();
