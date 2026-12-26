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
