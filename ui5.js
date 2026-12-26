/* v4.4: layar pilih hero baru, ikon kepala, panel stat pertarungan, layar HP. Muat PALING AKHIR. */
(() => {
  const K = 2688 / 658, $ = s => document.querySelector(s);
  /* Potongan ikon kepala: [pusat X, atas, ukuran]. TUNE = geser per hero: [geser X, geser atas, tambah ukuran] */
  const G = { tanker: [[[94, 251, 407, 563], 60, 60], [[94, 251, 407, 563], 219, 60]], striker: [[[66, 170, 274, 379, 483, 587], 59, 52], [[117, 222, 326, 431, 536], 218, 52]],
    controller: [[[77, 203, 329, 454, 580], 55, 58], [[77, 203, 329, 454, 580], 210, 58]], support: [[[74, 201, 329, 456, 583], 90, 66]] };
  const TUNE = {};
  const head = (h, cls = '') => { const c = HeroArt.MAP[h.id]; if (!c) return h.sprite || '';
    const [sheet, col, row] = c, [xs, gy, gs] = G[sheet][row], [dx, dy, ds] = TUNE[h.id] || [0, 0, 0], y = gy + dy, s = gs + ds;
    return `<svg class="h5 ${cls}" viewBox="${(xs[col] + dx - s / 2) * K} ${y * K} ${s * K} ${s * K}" style="aspect-ratio:1;overflow:hidden"><image href="assets/rosters/${sheet}.jpeg" width="2688" height="1512"/></svg>`; };
  const BODY = { tanker: [[[94, 251, 407, 563], 60, 109, 100], [[94, 251, 407, 563], 219, 108, 100]], striker: [[[66, 170, 274, 379, 483, 587], 59, 118, 76], [[117, 222, 326, 431, 536], 218, 117, 76]],
    controller: [[[77, 203, 329, 454, 580], 56, 122, 108], [[77, 203, 329, 454, 580], 210, 126, 108]], support: [[[74, 201, 329, 456, 583], 86, 224, 114]] };
  window.HEAD = head;
  const hero = id => HERO_DATABASE.find(h => h.id === id);
  const KEY = 'mb-roster';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  let filter = 'Semua', picked = -1;

  /* ---------- Layar pilih hero ---------- */
  $('#screen-draft').insertAdjacentHTML('beforeend', '<div id="d5"><div id="d5l"><div id="d5f"></div><div id="d5g"></div></div><div id="d5r"></div></div>');
  const menu = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'm5', hidden: true }));
  const close = () => menu.hidden = true;
  function add(h) {
    const i = Draft.slots.findIndex(s => !s);
    if (i < 0 || Draft.getRoleCounts()[h.role] >= 2) return;
    Draft.slots[i] = h; SoundEngine.sfxSelect(); Draft.render();
  }
  function draw() {
    const counts = Draft.getRoleCounts(), saved = load();
    $('#d5f').innerHTML = ['Semua', 'Tanker', 'Striker', 'Controller', 'Support'].map(r => `<button data-f="${r}" class="${r === filter ? 'on' : ''}">${r}${r === 'Semua' ? '' : ` ${counts[r] || 0}/2`}</button>`).join('');
    $('#d5g').innerHTML = HERO_DATABASE.filter(h => filter === 'Semua' || h.role === filter).map(h =>
      `<div class="c5 ${Draft.slots.some(s => s?.id === h.id) ? 'in' : ''}" data-h="${h.id}">${head(h)}<span>${h.name}</span></div>`).join('');
    const slot = i => { const h = Draft.slots[i]; return `<div class="s5 ${picked === i ? 'sel' : ''}" data-s="${i}">${h ? `${head(h)}<span>${h.name}</span><button data-x="${i}">✕</button>` : `<i>${i < 3 ? 'Depan' : 'Belakang'}</i>`}</div>`; };
    $('#d5r').innerHTML = `<b>TEAM ROSTER</b><div class="row5">${[0, 1, 2].map(slot).join('')}</div><div class="row5 back">${[3, 4].map(slot).join('')}</div>
      <div style="font-size:11px;font-weight:800;color:#4ade80">${Object.entries(window.TAGS || {}).filter(([r]) => counts[r] > 1).map(([r, [t]]) => `🔗 2 ${r}: ${t}`).join(' • ') || '<span style="color:#94a3b8">Tag Tim: pilih 2 hero satu role untuk bonus</span>'}</div><small>Geser atau ketuk dua slot untuk bertukar posisi.</small><div class="save5">${[0, 1, 2].map(n => `<div><span>Tim ${n + 1}: ${saved[n] ? saved[n].filter(Boolean).map(id => hero(id)?.name).join(', ') : 'kosong'}</span>
      <button data-save="${n}">Simpan</button><button data-load="${n}" ${saved[n] ? '' : 'disabled'}>Muat</button></div>`).join('')}</div>`;
  }
  /* Gambar satu hero saja: svg dalam memotong lembar roster */
  const body = h => { const c = HeroArt.MAP[h.id]; if (!c) return `<div style="font-size:90px">${h.sprite}</div>`;
    const [sheet, col, row] = c, [xs, y, ht, w] = BODY[sheet][row];
    return `<svg viewBox="0 0 ${w} ${ht}" preserveAspectRatio="xMidYMax meet"><svg width="${w}" height="${ht}" viewBox="${(xs[col] - w / 2) * K} ${y * K} ${w * K} ${ht * K}" overflow="hidden"><image href="assets/rosters/${sheet}.jpeg" width="2688" height="1512"/></svg></svg>`; };
  const color = k => STATUS_DEFS[k].cat.startsWith('buff') ? 'g' : 'r';
  const keys = () => Object.keys(STATUS_DEFS).sort((a, b) => STATUS_DEFS[b].name.length - STATUS_DEFS[a].name.length);
  function paint(text, found) {
    const list = keys(), re = new RegExp(`\\b(${list.map(k => STATUS_DEFS[k].name).join('|')}|Barrier)\\b`, 'gi');
    return text.replace(re, m => { const k = list.find(x => STATUS_DEFS[x].name.toLowerCase() === m.toLowerCase());
      found.add(k || 'barrier'); return `<b class="${k ? color(k) : 's'}">${m}</b>`; });
  }
  function info(h) {
    const u = Battle.createUnitInstance(h, 'player', 0); // sama persis dengan yang dipakai di arena
    const stats = [['HP', u.maxHp], ['Damage', u.baseDmg], ['Armor', u.baseArmor], ['Speed', u.baseSpeed], ['Focus', u.focus], ['Resistance', u.res], ['Crit Rate', `${10 + (h.critBonus || 0) * 100}%`], ['Crit Damage', `${150 + (h.critDmgBonus || 0) * 100}%`], ['Special (awal/biaya)', `${u.specEnergy}/${h.specCost}`], ['Ultimate (awal/biaya)', `${u.ultEnergy}/${h.ultCost}`]];
    const found = new Set();
    const skills = [['passive', 'Pasif'], ['basic', 'Basic'], ['special', 'Special'], ['ultimate', 'Ultimate']].map(([k, l]) => `<p><b class="t">${l}: ${h.skills[k].name}</b><br>${paint(h.skills[k].desc, found)}</p>`).join('');
    const effects = [...found].sort((a, b) => (a === 'barrier' ? 'm' : color(a)).localeCompare(b === 'barrier' ? 'm' : color(b))).map(k => k === 'barrier'
      ? '<p><b class="s">🫧 Barrier</b><br>Perisai yang habis lebih dulu sebelum HP.</p>'
      : `<p><b class="${color(k)}">${StatusArt.ICONS[k] || '•'} ${STATUS_DEFS[k].name}</b><br>${STATUS_DEFS[k].desc}</p>`).join('');
    menu.className = 'full';
    menu.innerHTML = `<div class="info5"><div class="q st"><h3>${h.name} · ${h.role}</h3>${stats.map(([a, b]) => `<div><b class="t">${a}</b><span>${b}</span></div>`).join('')}</div>
      <div class="q art" style="background:radial-gradient(circle at 50% 40%,${{ Tanker: '#1d4ed8', Striker: '#b91c1c', Controller: '#6d28d9', Support: '#15803d' }[h.role]},#020617 80%)">${body(h)}<button data-close>✕ Tutup</button></div>
      <div class="q sk">${skills}</div><div class="q ef"><h3>Efek pada skill</h3>${effects || 'Tidak ada'}</div></div>`;
    menu.hidden = false;
  }
  function choose(h) {
    const has = Draft.slots.some(s => s?.id === h.id), block = has ? 'Sudah di roster' : Draft.getRoleCounts()[h.role] >= 2 ? `Sudah 2 ${h.role}` : !Draft.slots.includes(null) ? 'Roster penuh' : '';
    menu.className = '';
    menu.innerHTML = `<div class="pop5">${head(h)}<b>${h.name}</b><button data-add="${h.id}" ${block ? 'disabled' : ''}>${block || '➕ Masukkan ke roster'}</button><button data-info="${h.id}">ℹ️ Lihat informasi</button><button data-close>Batal</button></div>`;
    menu.hidden = false;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('#d5 [data-x],#d5 [data-s],#d5 [data-h],#d5 [data-f],#d5 [data-save],#d5 [data-load],#m5 button');
    if (e.target === menu) return close();
    if (!t) return;
    const d = t.dataset;
    if (d.close !== undefined) return close();
    if (d.add) { close(); return add(hero(d.add)); }
    if (d.info) return info(hero(d.info));
    if (d.h) return choose(hero(d.h));
    if (d.f) filter = d.f;
    else if (d.x !== undefined) { Draft.slots[+d.x] = null; picked = -1; return Draft.render(); }
    else if (d.s !== undefined) {
      const i = +d.s;
      if (picked < 0) picked = i; else { [Draft.slots[picked], Draft.slots[i]] = [Draft.slots[i], Draft.slots[picked]]; picked = -1; return Draft.render(); }
    } else if (d.save !== undefined) { const all = load(); all[+d.save] = Draft.slots.map(s => s?.id || null); try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} }
    else if (d.load !== undefined) { const ids = load()[+d.load] || []; ids.forEach((id, i) => Draft.slots[i] = id ? hero(id) || null : null); return Draft.render(); }
    draw();
  });
  const render = Draft.render;
  Draft.render = function (...a) { picked = -1; const out = render.apply(this, a); draw(); return out; };

  /* ---------- Ikon kepala di arena & antrean speed ---------- */
  const board = Battle.renderBoard;
  Battle.renderBoard = function (...a) {
    const out = board.apply(this, a);
    this.units.forEach(u => { const s = document.querySelector(`#${u.side}-slot-${u.slot} .unit-card svg.hero-sprite-25d`); if (s) s.outerHTML = head(u.hero, 'hero-sprite-25d'); });
    document.querySelectorAll('#turn-order-list .turn-item').forEach(el => {
      const u = this.units.find(x => x.uid === el.getAttribute('onclick')?.match(/'(.+)'/)?.[1]);
      if (u) el.firstElementChild.innerHTML = head(u.hero);
    });
    return out;
  };

  /* ---------- Panel stat kiri bawah ---------- */
  let sel = null, turn = null;
  ['onUnitClicked', 'inspectUnit'].forEach(n => { const o = Battle[n]; Battle[n] = function (uid, ...a) { sel = uid; turn = this.activeUnit; return o.call(this, uid, ...a); }; });
  $('.battle-left-bottom').insertAdjacentHTML('afterbegin', '<div id="p5"></div>');
  setInterval(() => {
    if (!$('#screen-battle.active') || !Battle.units.length) return;
    if (turn !== Battle.activeUnit) sel = null;
    fit();
    const u = Battle.units.find(x => x.uid === sel) || Battle.units.find(x => x.uid === Battle.lockedTargetUid && x.alive) || Battle.activeUnit;
    if (!u) return;
    const html = `<div class="id5"><b style="color:${u.side === 'player' ? '#60a5fa' : '#f87171'}">${u.hero.name}</b><span style="color:#38bdf8">🫧 Shield: ${Math.round(u.barrier || 0)}</span><span>❤️ HP: ${Math.max(0, Math.round(u.hp))}/${u.maxHp}</span></div>
      <div class="fx5">${u.statuses.map(s => `<span title="${STATUS_DEFS[s.key].name}: ${STATUS_DEFS[s.key].desc}" class="${STATUS_DEFS[s.key].cat.startsWith('buff') ? 'g' : 'r'}">${StatusArt.ICONS[s.key] || '•'} ${STATUS_DEFS[s.key].name} <sub>${s.duration > 20 ? '∞' : s.duration}</sub></span>`).join('') || '<i>Tanpa efek</i>'}</div>`;
    const box = $('#p5'); if (box.dataset.h !== html) box.innerHTML = box.dataset.h = html;
  }, 200);
  let tip;
  document.addEventListener('click', e => { tip?.remove(); const t = e.target.closest('.fx5 span'); if (t) tip = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'px-tip', textContent: t.title })); });

  document.head.insertAdjacentHTML('beforeend', `<style>
    #screen-draft.active{display:flex!important;flex-direction:column;height:100dvh;overflow:hidden}
    #screen-draft .draft-layout{display:none!important}#screen-draft .panel-header{flex:none}
    #d5{flex:1;min-height:0;display:flex;gap:8px;padding:6px;color:#f1f5f9}
    #d5l{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}#d5r{width:44%;max-width:520px;overflow:auto;background:#131b31;border-radius:10px;padding:8px;text-align:center}
    #d5 button,#m5 button{font:700 12px system-ui;background:#1e293b;color:#f1f5f9;border:1px solid #475569;border-radius:6px;padding:6px;cursor:pointer}#d5 button:disabled,#m5 button:disabled{opacity:.4}
    #d5f{display:flex;gap:4px}#d5f button{flex:1;padding:6px 1px}#d5f .on{background:#f59e0b;color:#111}
    #d5g{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:5px;align-content:start}
    .c5,.s5{position:relative;border:2px solid #a97c2f;border-radius:8px;padding:2px;font-size:10px;font-weight:700;text-align:center;cursor:pointer;min-width:0}
    .c5.in{border-color:#4ade80;opacity:.55}.c5 .h5,.s5 .h5{width:100%;display:block;border-radius:5px}.c5 span,.s5 span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .row5{display:flex;justify-content:center;gap:6px;margin:6px 0}.s5{width:30%;max-width:96px;min-height:56px}.s5 i{font-size:11px;color:#94a3b8;line-height:52px}.s5.sel{border-color:#38bdf8;box-shadow:0 0 10px #38bdf8}
    #d5 .s5 button{position:absolute;top:-6px;right:-6px;padding:1px 6px;background:#b91c1c}
    .save5 div{display:flex;gap:4px;align-items:center;margin-top:4px;font-size:10px;text-align:left}.save5 span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #m5{position:fixed;inset:0;z-index:950;background:#000a;display:flex;align-items:center;justify-content:center;color:#f1f5f9;font-family:system-ui}#m5[hidden]{display:none}
    .pop5{background:#131b31;border:2px solid #a97c2f;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px;width:220px;text-align:center}.pop5 .h5{width:90px;margin:auto;border-radius:8px}
    #m5.full{justify-content:flex-end;padding:6px}.info5{position:relative;width:44%;min-width:300px;height:100%;background:#131b31;border:2px solid #a97c2f;border-radius:12px;display:flex;flex-direction:column;padding:8px}
    .info5>button{position:absolute;right:8px;top:8px}.art5{flex:none;height:38%}.art5 svg{height:100%!important;width:100%!important}.txt5{flex:1;min-height:0;overflow:auto;font-size:12px;line-height:1.45}
    .st5{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.st5 span{background:#1e293b;border-radius:5px;padding:2px 5px}.st5 b{display:block;color:#fbbf24}
    .unit-card svg.h5{border-radius:8px}#turn-order-list .h5{width:30px;height:30px;border-radius:50%}
    #p5{display:flex;gap:6px;align-items:center;font-size:11px;color:#f1f5f9;text-align:left;min-width:0}#p5>.h5{width:42px;height:42px;flex:none;border-radius:8px}
    .fx5{display:flex;flex-wrap:wrap;gap:2px}.fx5 span{font-size:13px;border-radius:4px;padding:0 2px;cursor:pointer}.fx5 .g{background:#14532d}.fx5 .r{background:#7f1d1d}.fx5 sub{font-size:8px}
    #screen-battle .skill-btn .skill-icon-25d{width:34px!important;height:34px!important;min-width:34px;flex:none}
    @media (orientation:landscape) and (max-height:520px){
      html,body{overflow:hidden!important;height:100dvh;overscroll-behavior:none}.screen.active{max-height:100dvh}
      #screen-draft .panel-header{padding:2px 8px!important;min-height:0!important}#screen-draft h2{font-size:13px}#draft-mode-info{font-size:9px}#screen-draft .panel-header button{font-size:10px!important;padding:3px 6px!important}
      .row5{margin:3px 0}.s5{max-width:66px}#d5r small{display:none}
      #screen-battle .unit-card .hero-sprite-25d{height:46px!important;width:46px!important;margin:auto!important}
      #screen-battle .unit-card :has(>.hero-sprite-25d){height:46px!important}
      #screen-battle .battle-left-bottom{max-height:52px!important;overflow:hidden}#screen-battle .active-unit-banner{display:none!important}
      #screen-battle .skill-btn{position:relative;overflow:visible!important}#screen-battle .skill-btn .skill-icon-25d{width:30px!important;height:30px!important;min-width:30px}
    }
  </style>`);
  /* v4.4: ketuk kartu mana pun = tampilkan infonya di kiri bawah */
  document.addEventListener('click', e => {
    const m = e.target.closest('.unit-card')?.closest('.unit-anchor')?.id.match(/(player|enemy)-slot-(\d)/);
    const u = m && Battle.units.find(x => x.side === m[1] && x.slot === +m[2]);
    if (u) { sel = u.uid; turn = Battle.activeUnit; }
  }, true);

  /* v4.4: jeda 1,5 detik sebelum giliran pertama */
  let waiting = false, timer;
  const next = Battle.nextTick, start = Battle.start;
  Battle.start = function (...a) { clearTimeout(timer); waiting = true; return start.apply(this, a); };
  Battle.nextTick = function (...a) {
    if (!waiting) return next.apply(this, a);
    waiting = false; this.isBusy = true;
    const units = this.units;
    $('#active-unit-banner').textContent = '⚔️ Bersiap...';
    timer = setTimeout(() => { if (this.units === units && $('#screen-battle.active')) next.apply(this, a); }, 1500);
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
    #m5.full{justify-content:center;padding:6px}
    .info5{width:min(1000px,100%);height:100%;min-width:0;display:grid;grid-template-columns:repeat(20,minmax(0,1fr));grid-template-rows:minmax(0,1fr) minmax(0,1fr);gap:4px;background:#a97c2f;padding:3px;border:0;border-radius:10px;flex-direction:row}
    .info5 .q{background:#131b31;border-radius:6px;padding:8px;overflow:auto;min-height:0;font-size:12px;line-height:1.45}
    .info5 .st{grid-column:span 8}.info5 .art{grid-column:span 12;position:relative;overflow:hidden;padding:4px}.info5 .sk{grid-column:span 13}.info5 .ef{grid-column:span 7}
    .info5 .art>svg{width:100%;height:100%;display:block}.info5 .art button{position:absolute;right:6px;top:6px}
    .info5 h3{margin:0 0 4px;font-size:14px}.info5 p{margin:0 0 8px}
    .info5 .st>div{display:flex;justify-content:space-between;border-bottom:1px solid #334155}
    .info5 .t{color:#fbbf24}.info5 .g{color:#4ade80}.info5 .r{color:#f87171}.info5 .s{color:#38bdf8}
    @media (max-height:520px){.info5 .q{font-size:10px;padding:5px;line-height:1.35}.info5 h3{font-size:11px}}
    @media (orientation:landscape) and (max-height:600px),(orientation:landscape) and (pointer:coarse){
      #screen-battle .active-unit-banner,#screen-battle .battle-effects-panel{display:none!important}
      #screen-battle .battle-bottombar{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center;height:auto!important;min-height:66px;padding:3px 10px calc(3px + env(safe-area-inset-bottom)) 6px!important;overflow:visible!important}
      #screen-battle .battle-left-bottom{display:block!important;flex:1;min-width:0;max-width:none!important;max-height:62px!important;overflow:auto!important}
      #screen-battle .skill-panel-wrapper{flex:none;width:auto!important}
      #screen-battle .skill-btn{width:54px!important;height:58px!important;border-radius:14px!important}
    }
  </style>`);
  /* v4.4: kartu diskalakan agar tidak terpotong di layar apa pun */
  function fit() {
    const stage = $('#battle-stage');
    if (!stage.clientHeight) return;
    document.querySelectorAll('#screen-battle .staggered-board').forEach(board => {
      const cards = [...board.querySelectorAll('.unit-card')];
      if (!cards.length) return;
      board.style.zoom = 1;
      const r = cards.map(c => c.getBoundingClientRect());
      const h = Math.max(...r.map(x => x.bottom)) - Math.min(...r.map(x => x.top)), w = Math.max(...r.map(x => x.right)) - Math.min(...r.map(x => x.left));
      board.style.zoom = Math.min(1, (stage.clientHeight - 48) / h, (stage.clientWidth / 2 - 30) / w);
    });
  }
  const paintBoard = Battle.renderBoard;
  Battle.renderBoard = function (...a) { const out = paintBoard.apply(this, a); fit(); return out; };
  addEventListener('resize', () => setTimeout(fit, 250));

  document.head.insertAdjacentHTML('beforeend', `<style>
    #screen-battle .battle-stage{display:flex!important;flex-direction:row!important;justify-content:space-between!important;align-items:center!important;overflow:hidden;min-height:0!important}
    #screen-battle .team-side{position:static!important;transform:none!important;margin:0!important;width:50%!important;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center}
    #screen-battle .staggered-board{display:flex!important;flex-direction:row!important;align-items:center;gap:14px!important;height:auto!important;transform:none!important;margin:0!important;padding:0!important}
    #screen-battle .board-col{display:flex!important;flex-direction:column;justify-content:center;gap:8px!important;height:auto!important;transform:none!important;margin:0!important;padding:0!important}
    #screen-battle .unit-anchor{transform:none!important;margin:0!important}
    #screen-battle .unit-card .hero-sprite-25d{width:clamp(34px,9vh,76px)!important;height:clamp(34px,9vh,76px)!important;margin:auto!important}
    #screen-battle .unit-card :has(>.hero-sprite-25d){height:auto!important;min-height:0!important}
    #screen-battle .active-unit-banner{display:block!important;font-size:0!important}
    #screen-battle .active-unit-banner>*:not(.easy-tip){display:none!important}
    #screen-battle .battle-effects-panel{display:none!important}
    #screen-battle .battle-bottombar{display:flex!important;flex-direction:row!important;align-items:center;gap:10px}
    #screen-battle .battle-left-bottom{display:block!important;flex:1;min-width:0;max-width:none!important;max-height:none!important;overflow:visible!important}
    #screen-battle #p5{display:grid;grid-template-columns:minmax(130px,190px) minmax(0,1fr);gap:0;height:76px;border:1px solid #a97c2f;border-radius:8px;background:#0f172a;font-size:12px}
    .id5{display:flex;flex-direction:column;justify-content:center;padding:2px 8px;border-right:1px solid #a97c2f;font-weight:800;line-height:1.5;white-space:nowrap}.id5 b{font-size:14px}
    #screen-battle .fx5{align-content:center;justify-content:center;overflow:auto;padding:4px;gap:4px;min-height:0;max-height:74px}
    #screen-battle .fx5 span{font-size:12px;font-weight:800;padding:1px 6px;color:#fff}
    @media (max-height:600px){#screen-battle #p5{height:58px;font-size:10px;grid-template-columns:128px minmax(0,1fr)}.id5 b{font-size:11px}#screen-battle .fx5{max-height:56px}#screen-battle .fx5 span{font-size:10px}
      #screen-battle .unit-card .hero-sprite-25d{width:38px!important;height:38px!important}}
  </style>`);
  /* v4.5: angka di penjelasan status diukur dari engine (termasuk Resistance untuk Defense Up/Down) */
  [['getEffectiveDamage', 'offense_up', 'Damage'], ['getEffectiveDamage', 'offense_down', 'Damage'], ['getEffectiveArmor', 'defense_up', 'Armor'], ['getEffectiveArmor', 'defense_down', 'Armor'], ['getEffectiveSpeed', 'speed_up', 'Speed'], ['getEffectiveSpeed', 'slow', 'Speed']].forEach(([fn, key, label]) => {
    const u = st => ({ side: '-', hero: { id: '' }, baseDmg: 1000, baseArmor: 1000, baseSpeed: 1000, res: 1000, maxHp: 1, hp: 1, statuses: st });
    const d = Math.round((Battle[fn](u([{ key, duration: 1 }])) / Battle[fn](u([])) - 1) * 100);
    let extra = '';
    if (key === 'offense_up') extra = ' dan Focus +50%';
    if (key === 'defense_up' || key === 'defense_down') {
      const r = Math.round((Battle.getEffectiveResist(u([{ key, duration: 1 }])) / Battle.getEffectiveResist(u([])) - 1) * 100);
      extra = ` dan Resistance ${r > 0 ? '+' : ''}${r}%`;
    }
    STATUS_DEFS[key].desc = `${label} ${d > 0 ? '+' : ''}${d}%${extra}.`;
  });
  /* v5.0: Tag Tim di Panduan */
  const guide = UI.switchGuideTab;
  UI.switchGuideTab = function (tab, btn) {
    guide.call(this, tab, btn);
    if (tab === 'basics' || tab === 'pemula') document.getElementById('guide-content').insertAdjacentHTML('afterbegin',
      `<div class="guide-section"><h3>🔗 Tag Tim</h3>${Object.entries(window.TAGS || {}).map(([r, [t]]) => `<p>• <b>2 ${r}:</b> kedua ${r} mendapat ${t}.</p>`).join('')}<p>Berlaku untuk tim kita dan musuh. Statistik di pilih hero belum termasuk bonus ini.</p></div>`);
  };
  Draft.render();
})();