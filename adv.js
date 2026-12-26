/* v5.3: Petualangan Berbahaya. 10 lantai + Bos, modifier, ganti hero, skor, leaderboard, auto save. */
(() => {
  const B = Battle, $ = s => document.querySelector(s), MULT = window.MULT, FLOORS = 10;
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };
  const CFG = window.ADVCFG ||= { k: .92, easy: [.80, .0135], hard: [.98, .0302], boss: 1.02 };
  const on = () => Game.difficulty === 'adventure', H = id => HERO_DATABASE.find(h => h.id === id);
  const shuffle = l => [...l].sort(() => Math.random() - .5);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  /* [nama, tingkat (0 = hadiah jalur mudah, 1 = jalur sulit), efek] */
  const MODS = {
    hp1: ['Tim: Max HP +5%', 0, { hp: .05 }], dm1: ['Tim: Damage +5%', 0, { dmg: .05 }], sp1: ['Tim: Speed +4%', 0, { spd: .04 }], br1: ['Tim: Barrier awal 8% HP', 0, { bar: .08 }],
    du1: ['Tim: Defense Up 1 giliran', 0, { st: ['player', 'defense_up', 1] }], od1: ['Musuh: Offense Down 1 giliran', 0, { st: ['enemy', 'offense_down', 1] }], sl1: ['Musuh: Slow 1 giliran', 0, { st: ['enemy', 'slow', 1] }],
    hp2: ['Tim: Max HP +10%', 1, { hp: .1 }], dm2: ['Tim: Damage +10%', 1, { dmg: .1 }], br2: ['Tim: Barrier awal 18% HP', 1, { bar: .18 }], ul2: ['Tim: +1 energi Ultimate awal', 1, { ult: 1 }],
    od2: ['Musuh: Offense Down 2 giliran', 1, { st: ['enemy', 'offense_down', 2] }], dd2: ['Musuh: Defense Down 2 giliran', 1, { st: ['enemy', 'defense_down', 2] }], eh2: ['Musuh: Max HP -8%', 1, { ehp: -.08 }]
  };
  const BOSSMOD = [['Aura Tirani: timmu Offense Down 2 giliran', ['player', 'offense_down', 2]], ['Belenggu Waktu: timmu Slow 2 giliran', ['player', 'slow', 2]], ['Benteng Gelap: tim Bos Defense Up 2 giliran', ['enemy', 'defense_up', 2]]];
  const META = ['atlas hades heracles oberon baldur', 'ymir susanoo camazotz jormungandr morrigan', 'kumbakarna nyx agni wukong asclepius'];
  let run = load('mbf_adv', null), stats = null;
  const save = () => store('mbf_adv', run);
  const randomTeam = () => { const n = {}, out = []; for (const h of shuffle(HERO_DATABASE)) if ((n[h.role] || 0) < 2 && out.length < 5) { n[h.role] = (n[h.role] || 0) + 1; out.push(h.id); } return out; };
  function floorSetup() {
    if (run.floor === FLOORS) { const team = shuffle(META)[0].split(' '); run.paths = [{ boss: true, hard: true, team, who: Math.random() * 5 | 0, mod: Math.random() * BOSSMOD.length | 0 }]; }
    else run.paths = [{ hard: false, team: randomTeam() }, { hard: true, team: run.floor >= 6 ? shuffle(META)[0].split(' ') : randomTeam() }];
  }
  const ADV = window.ADV = {
    newRun(team) { run = { team, floor: 0, mods: [], score: 0, time: 0, hero: {}, node: null, offer: null, swap: false }; floorSetup(); save(); },
    pick(i) { const p = run.node = run.paths[i], [a, s] = p.hard ? CFG.hard : CFG.easy; MULT.adventure = CFG.k * (p.boss ? CFG.boss : a + s * run.floor); save(); },
    win(alive) {
      const p = run.node; run.node = null; run.score += (p.boss ? 5000 : p.hard ? 2000 : 1000) + alive * 100;
      if (p.boss) return true;
      run.floor++; run.offer = shuffle(Object.keys(MODS).filter(k => MODS[k][1] === +p.hard)).slice(0, 3); run.swap = run.floor === 4 || run.floor === 8; floorSetup(); save(); return false;
    },
    take(i) { run.mods.push(run.offer[i]); run.offer = null; save(); },
    get run() { return run; }
  };
  MULT.adventure = 1;
  const eff = k => run.mods.reduce((t, id) => t + (MODS[id][2][k] || 0), 0);

  wrap(B, 'generateEnemyTeam', (o, fresh = true) => { if (!on() || !run?.node) return o(fresh); Game.lastEnemyIds = run.node.team; return run.node.team.map(H); });
  wrap(B, 'createUnitInstance', (o, hero, side, slot) => {
    const u = o(hero, side, slot);
    if (!on() || !run?.node) return u;
    if (side === 'player') { u.maxHp = u.hp = Math.round(u.maxHp * (1 + eff('hp'))); u.baseDmg = Math.round(u.baseDmg * (1 + eff('dmg'))); u.baseSpeed = Math.round(u.baseSpeed * (1 + eff('spd'))); u.ultEnergy = Math.min(hero.ultCost, u.ultEnergy + eff('ult')); }
    else { u.maxHp = u.hp = Math.round(u.maxHp * Math.max(.6, 1 + eff('ehp'))); if (run.node.boss && hero.id === run.node.team[run.node.who]) { u.isBoss = true; u.maxHp = u.hp = Math.round(u.maxHp * 1.5); u.baseDmg = Math.round(u.baseDmg * 1.2); } }
    return u;
  });
  wrap(B, 'start', (o, ...a) => {
    if (!on()) return o(...a);
    if (!run?.node) { if (!run) { if (Draft.slots.some(x => !x)) return; ADV.newRun(Draft.slots.map(h => h.id)); } return map(); }
    Draft.slots = run.team.map(H); stats = {};
    const out = o(...a), all = [...run.mods.map(id => MODS[id][2].st).filter(Boolean), ...(run.node.boss ? [BOSSMOD[run.node.mod][1]] : [])];
    B.units.forEach(u => {
      all.filter(s => s[0] === u.side).forEach(s => B.addStatus(u, s[1], s[2]));
      if (u.side === 'player' && eff('bar')) B.addBarrier(u, Math.round(u.maxHp * eff('bar')));
      if (u.isBoss) { B.addStatus(u, 'defense_up', 3); B.addStatus(u, 'immunity', 2); }
    });
    B.renderBoard(); return out;
  });
  /* AI Sulit + catatan performa + serangan Bos memberi Bleed */
  wrap(B, 'performSkill', (o, a, key, t) => {
    if (on() && run?.node?.hard && a.side === 'enemy' && Math.random() < .5) t = [...B.getValidTargets(a)].sort((p, q) => p.hp - q.hp)[0] || t;
    return o(a, key, t);
  });
  const st = u => (stats[u.hero.id] ||= { dmg: 0, tank: 0, help: 0, kill: 0 });
  wrap(B, 'dealDamage', (o, a, t, ...r) => {
    if (!on() || !stats || !t?.alive) return o(a, t, ...r);
    const before = t.hp, out = o(a, t, ...r), lost = Math.max(0, before - t.hp);
    if (a.side === 'player') { st(a).dmg += lost; if (!t.alive) st(a).kill++; } else st(t).tank += lost;
    if (a.isBoss && out && t.alive) B.addStatus(t, 'bleed', 2, 1, a);
    return out;
  });
  wrap(B, 'healUnit', (o, u, ...r) => { const b = u.hp; o(u, ...r); if (on() && stats && u.side === 'player' && B.activeUnit?.side === 'player') st(B.activeUnit).help += Math.max(0, u.hp - b); });
  wrap(B, 'renderBoard', (o, ...a) => { const out = o(...a); if (on()) B.units.filter(u => u.isBoss).forEach(u => $(`#${u.side}-slot-${u.slot} .unit-card`)?.classList.add('adv-boss')); return out; });

  const names = ids => ids.map(id => H(id).name).join(', ');
  const fmt = s => `${s / 60 | 0}m ${Math.round(s % 60)}d`;
  const board = () => { const l = load('mbf_board', []); return `<h3>🏆 Leaderboard</h3>${l.length ? `<table><tr><th>Tanggal</th><th>Waktu</th><th>Skor</th></tr>${l.map(x => `<tr><td>${x.date}</td><td>${fmt(x.time)}</td><td>${x.score}</td></tr>`).join('')}</table>` : '<p>Belum ada petualangan yang tamat.</p>'}`; };
  const btn = (attr, html) => `<button class="btn-secondary" ${attr}>${html}</button>`;
  let out = null;
  function map(extra = '') {
    const box = $('#adv-box'); let h = extra;
    if (!run) h += btn('data-new', 'Mulai petualangan baru');
    else {
      h += `<h3>${run.floor === FLOORS ? 'Ruang BOS' : `Lantai ${run.floor + 1} dari ${FLOORS}`} • Skor ${run.score}</h3><p>Tim: ${names(run.team)}<br>Modifier: ${run.mods.map(id => MODS[id][0]).join(' • ') || 'belum ada'}</p>`;
      if (run.offer) h += `<h3>Pilih 1 modifier</h3><div class="adv">${run.offer.map((id, i) => btn(`data-mod="${i}"`, MODS[id][0])).join('')}</div>`;
      else if (run.swap && out === null) h += `<h3>Mau ganti 1 hero?</h3><div class="adv">${run.team.map((id, i) => btn(`data-out="${i}"`, 'Ganti ' + H(id).name)).join('')}${btn('data-skip', 'Lanjutkan perjalanan')}</div>`;
      else if (run.swap) { const role = H(run.team[out]).role, ok = HERO_DATABASE.filter(x => !run.team.includes(x.id) && (x.role === role || run.team.filter(id => H(id).role === x.role).length < 2));
        h += `<h3>Pengganti ${H(run.team[out]).name}</h3><div class="adv small">${ok.map(x => btn(`data-in="${x.id}"`, `${x.name}<br><small>${x.role}</small>`)).join('')}${btn('data-cancel', 'Batal')}</div>`; }
      else h += `<div class="adv">${run.paths.map((p, i) => btn(`data-path="${i}"`, `<b>${p.boss ? '👑 BOS: ' + H(p.team[p.who]).name : p.hard ? '🔴 Jalur Sulit (AI Hard)' : '🟢 Jalur Mudah (AI Normal)'}</b><br>${names(p.team)}<br>${p.boss ? BOSSMOD[p.mod][0] : p.hard ? 'Hadiah: modifier kuat, skor 2000' : 'Hadiah: modifier biasa, skor 1000'}`)).join('')}</div>`;
      h += `<p>Kalah sekali, petualangan berakhir. Progres tersimpan otomatis.</p>${btn('data-quit', 'Hapus progres & mulai baru')}`;
    }
    box.innerHTML = h + board();
    const click = (k, f) => box.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b.getAttribute(`data-${k}`)));
    click('new', fresh); click('quit', () => { if (box.dataset.sure) { run = null; save(); fresh(); } else { box.dataset.sure = 1; box.querySelector('[data-quit]').textContent = 'Klik sekali lagi untuk menghapus'; } });
    click('mod', i => { ADV.take(+i); map(); });
    click('out', i => { out = +i; map(); }); click('cancel', () => { out = null; map(); });
    click('skip', () => { run.swap = false; save(); map(); });
    click('in', id => { run.team[out] = id; out = null; run.swap = false; save(); map(); });
    click('path', i => { ADV.pick(+i); B.start(); });
    delete box.dataset.sure;
    UI.showScreen('screen-adv');
  }
  const fresh = () => { run = null; save(); Game.selectDifficulty('adventure'); $('#draft-mode-info').textContent = 'Petualangan Berbahaya • Tim terkunci setelah mulai'; };

  wrap(B, 'finishMatch', (o, title, desc) => {
    o(title, desc);
    if (!on() || !run?.node) return;
    const win = title.includes('KEMENANGAN'), team = run.team;
    Object.entries(stats || {}).forEach(([id, x]) => run.hero[id] = (run.hero[id] || 0) + Math.round((x.dmg + x.tank * .8 + x.help * 1.2) / 100 + x.kill * 100));
    const done = win && ADV.win(B.units.filter(u => u.side === 'player' && u.alive).length);
    let summary = '';
    if (!win || done) {
      summary = `<h2>${done ? '🎉 Bos tumbang!' : '💀 Petualangan berakhir'}</h2><h3>Skor Overall: ${run.score}</h3><p>${Object.entries(run.hero).sort((a, b) => b[1] - a[1]).map(([id, v]) => `${H(id).name}: ${v}${team.includes(id) ? '' : ' (diganti)'}`).join('<br>')}</p>`;
      if (done) store('mbf_board', [...load('mbf_board', []), { date: new Date().toLocaleDateString('id-ID'), time: run.time, score: run.score }].sort((a, b) => b.score - a.score || a.time - b.time).slice(0, 10));
      run = null; save();
    }
    const acts = $('#modal-actions');
    acts.innerHTML = '<button class="btn-primary">Lanjut ➜</button>';
    acts.firstChild.onclick = () => { $('#modal-overlay').classList.add('hidden'); map(summary); };
  });
  wrap(B, 'restartMatch', (o, ...a) => on() ? B.log('Restart tidak tersedia di Petualangan.', true) : o(...a));
  wrap(B, 'confirmExitToDraft', (o, ...a) => { if (!on()) return o(...a); B.isOver = true; map('<p>Kamu mundur dari pertarungan.</p>'); });
  setInterval(() => { if (on() && run && !document.hidden && /screen-(adv|battle)/.test($('.screen.active')?.id)) { run.time++; if (run.time % 5 === 0) save(); } }, 1000);

  $('#screen-guide').insertAdjacentHTML('afterend', `<section id="screen-adv" class="screen"><div class="panel-header"><button class="btn-back" onclick="UI.showScreen('screen-main')">⬅ Kembali (progres tersimpan)</button><h2>PETUALANGAN BERBAHAYA</h2><div class="spacer"></div></div><div id="adv-box"></div></section>`);
  $('#screen-main button[onclick="UI.openGuide()"]').insertAdjacentHTML('beforebegin', '<button class="btn-secondary" id="btn-adv">🗺️ PETUALANGAN BERBAHAYA</button>');
  $('#btn-adv').onclick = () => { Game.activeChallengesBackup ||= [...Game.activeChallenges]; Game.activeChallenges.clear(); if (run) { Game.difficulty = 'adventure'; run.node = null; out = null; map(); } else fresh(); };
  wrap(UI, 'showScreen', (o, id) => { if ((id === 'screen-main' || id === 'screen-challenge') && Game.activeChallengesBackup) { Game.activeChallengesBackup.forEach(x => Game.activeChallenges.add(x)); Game.activeChallengesBackup = null; } o(id); });
  document.head.insertAdjacentHTML('beforeend', `<style>#adv-box{max-width:900px;margin:auto;padding:12px;text-align:center}#adv-box table{margin:auto;border-spacing:16px 4px}.adv{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0}.adv .btn-secondary{flex:1 1 220px;line-height:1.5}.adv.small .btn-secondary{flex:0 0 130px}#screen-adv,#screen-challenge{overflow-y:auto}
    .unit-card.adv-boss{box-shadow:0 0 0 3px #f43f5e,0 0 26px 8px #a855f7!important;animation:advb 1.2s infinite alternate}.adv-boss::before{content:'👑 BOS';position:absolute;top:-12px;left:4px;font:900 11px system-ui;color:#fde047;text-shadow:0 1px 3px #000;z-index:3}@keyframes advb{to{filter:brightness(1.35)}}</style>`);
})();
