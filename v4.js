/* v4.0: challenge baru, tim Expert, perkiraan damage, titik energi, urutan giliran, statistik hero. */
(() => {
  const B = Battle, on = id => Game.activeChallenges.has(id);
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old ? old.bind(this) : () => {}, ...a); }; };
  const side = s => B.units.filter(u => u.alive && u.side === s);

  [['warm', 'Cupu', 'Pemanasan', 'Musuh mulai dengan Defense Up (1).'],
   ['bekal', 'Cupu', 'Bekal Perang', 'Musuh mendapat +1 energi Ultimate di awal.'],
   ['kulit', 'Berani', 'Kulit Batu', 'Armor musuh +30%.'],
   ['racun', 'Berani', 'Racun Arena', 'Tim kita mulai dengan 1 Bleed.'],
   ['dendam', 'Menantang', 'Dendam', 'Tiap musuh gugur, musuh tersisa +15% damage.'],
   ['krisis', 'Menantang', 'Krisis Energi', 'Tim kita hanya mendapat energi di tiap siklus genap.'],
   ['nyawa', 'Berbahaya', 'Nyawa Kedua', '1 musuh acak mendapat Revive Once.'],
   ['kiamat', 'Berbahaya', 'Kiamat', 'Mulai ronde 6, tim kita kehilangan 10% Max HP tiap ronde.']
  ].forEach(([id, tag, name, desc]) => CHALLENGE_MODIFIERS.push({ id, name: `[${tag}] ${name}`, desc }));

  wrap(B, 'start', (o, ...a) => {
    const r = o(...a);
    side('enemy').forEach(u => {
      if (on('warm')) B.addStatus(u, 'defense_up', 1);
      if (on('bekal')) u.ultEnergy = Math.min(u.hero.ultCost, u.ultEnergy + 1);
      if (on('kulit')) u.baseArmor = Math.round(u.baseArmor * 1.3);
    });
    if (on('racun')) side('player').forEach(u => B.addStatus(u, 'bleed', 2));
    const e = side('enemy'); if (on('nyawa') && e.length) B.addStatus(e[Math.random() * e.length | 0], 'revive_once', 99);
    B.renderBoard(); return r;
  });
  wrap(B, 'handleUnitDeath', (o, t, k) => { o(t, k); if (on('dendam') && !t.alive && t.side === 'enemy') side('enemy').forEach(u => u.baseDmg = Math.round(u.baseDmg * 1.15)); });
  wrap(B, 'performSkill', (o, ...a) => { B.units.forEach(u => u.before = [u.specEnergy, u.ultEnergy]); return o(...a); });
  wrap(window, 'playCycleEnergyAnim', (o, ...a) => {
    const cycle = B.globalActionCount / 10;
    side('player').forEach(u => {
      if (on('krisis') && cycle % 2 === 1 && u.before) [u.specEnergy, u.ultEnergy] = u.before;
      if (on('kiamat') && cycle >= 5) u.hp = Math.max(1, u.hp - Math.round(u.maxHp * .1));
    });
    return o(...a);
  });

  const TEAMS = ['gatotkaca fujin chronos babayaga anansi', 'atlas hades heracles oberon baldur', 'ymir susanoo camazotz jormungandr morrigan',
    'kumbakarna nyx agni wukong asclepius', 'fafnir artemis tyr moros skadi', 'osiris ares hanxinye raijin loki'];
  wrap(B, 'generateEnemyTeam', (o, fresh = true) => {
    if (Game.difficulty !== 'expert' || !fresh) return o(fresh);
    Game.lastEnemyIds = TEAMS[Math.random() * TEAMS.length | 0].split(' ');
    return Game.lastEnemyIds.map(id => HERO_DATABASE.find(h => h.id === id));
  });

  /* Perkiraan damage hit pertama ke target terpilih (tanpa crit & bonus pasif) */
  wrap(B, 'renderSkillBar', function (o, u, inspect) {
    o(u, inspect);
    const t = B.units.find(x => x.uid === B.lockedTargetUid && x.alive);
    if (inspect || !t || u.side !== 'player') return;
    const text = ['basic', 'special', 'ultimate'].map(k => {
      const d = u.hero.skills[k].desc, m = d.match(/(\d+)%(?:\s*(?:Piercing|Damage))/i);
      if (!m) return '';
      const hits = +(d.match(/sebanyak (\d+)x/i)?.[1] || 1), arm = B.getEffectiveArmor(t);
      const dmg = Math.round(B.getEffectiveDamage(u) * m[1] / 100 * hits * (/Piercing/i.test(d) ? 1 : 1 - arm / (arm + 650)));
      return `${{ basic: 'Basic', special: 'Special', ultimate: 'Ulti' }[k]} ±${dmg}${dmg >= t.hp + t.barrier ? ' 💀 BISA KO' : ''}`;
    }).filter(Boolean).join(' | ');
    document.getElementById('active-unit-banner').insertAdjacentHTML('beforeend', `<div class="v4-est">${text}</div>`);
  });

  wrap(B, 'renderBoard', o => {
    o();
    B.units.filter(u => u.alive && u.side === 'player').forEach(u => {
      const card = document.querySelector(`#player-slot-${u.slot} .unit-card`);
      if (!card) return;
      const dots = (n, max, c) => `<span style="color:${c}">${'●'.repeat(n)}</span><span style="color:#475569">${'●'.repeat(Math.max(0, max - n))}</span>`;
      card.querySelector('.v4-pips')?.remove();
      card.insertAdjacentHTML('beforeend', `<div class="v4-pips">${dots(u.specEnergy, u.hero.specCost, '#38bdf8')}<br>${dots(u.ultEnergy, u.hero.ultCost, '#fbbf24')}</div>`);
      card.classList.toggle('v4-ready', u.ultEnergy >= u.hero.ultCost);
    });
    document.querySelectorAll('#turn-order-list .turn-item').forEach(el => {
      const uid = el.getAttribute('onclick')?.match(/'(.+)'/)?.[1], u = B.units.find(x => x.uid === uid);
      if (u) el.firstElementChild.innerHTML = HeroArt.render(u.hero);
    });
  });

  const main = document.querySelector('.battle-main-area'), turns = document.querySelector('.turn-order-sidebar');
  main.parentNode.insertBefore(turns, main);
  document.head.insertAdjacentHTML('beforeend', `<style>
    #screen-battle .turn-order-sidebar{display:flex!important;flex:none;width:100%!important;height:auto!important;padding:2px 6px!important}
    #screen-battle .turn-order-sidebar .turn-sidebar-title{display:none}
    #screen-battle #turn-order-list{display:flex!important;flex-direction:row!important;gap:4px;overflow-x:auto}
    #screen-battle .turn-item{flex:0 0 46px;flex-direction:column;padding:2px!important;margin:0!important;font-size:8px;gap:1px!important}
    #screen-battle .turn-item .hero-sprite-25d{height:30px!important;width:auto!important;max-width:42px}
    #screen-battle .turn-item>div{width:100%;flex:none!important}
    .v4-pips{font-size:8px;line-height:1;text-align:center;letter-spacing:1px}
    .unit-card.v4-ready{box-shadow:0 0 0 2px #fbbf24,0 0 14px #fbbf24!important}
    .v4-est{font-size:11px;color:#fde68a}
    .v4-stats{overflow-x:auto}.v4-stats table{width:100%;border-collapse:collapse;font-size:12px;white-space:nowrap}
    .v4-stats td,.v4-stats th{border:1px solid #334155;padding:4px 6px;text-align:right}.v4-stats td:first-child{text-align:left}
  </style>`);

  wrap(UI, 'switchGuideTab', (o, tab, btn) => {
    o(tab, btn);
    if (tab !== 'pemula' && tab !== 'roster') return;
    const html = ['Tanker', 'Striker', 'Controller', 'Support'].map(role => `<h3>Statistik ${role}</h3><div class="v4-stats"><table><tr>${['Hero', 'HP', 'DMG', 'Armor', 'Speed', 'Focus', 'Res', 'Crit', 'Special (awal/cost)', 'Ultimate (awal/cost)'].map(x => `<th>${x}</th>`).join('')}</tr>${HERO_DATABASE.filter(h => h.role === role).map(h =>
      `<tr>${(u => [h.name, u.maxHp, u.baseDmg, u.baseArmor, u.baseSpeed, u.focus, u.res, '10% / 150%', `${u.specEnergy}/${h.specCost}`, `${u.ultEnergy}/${h.ultCost}`])(B.createUnitInstance(h, 'player', 0)).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`).join('');
    document.getElementById('guide-content').insertAdjacentHTML('afterbegin', html);
  });
})();

/* v4.1: tombol Pilih, warna label, bar Barrier */
(() => {
  const B = Battle;
  const wrap = (o, n, f) => { const old = o[n]; o[n] = function (...a) { return f.call(this, old.bind(this), ...a); }; };

  /* Klik hero = lihat detail dulu; masuk tim lewat tombol */
  const add = Draft.toggleHero.bind(Draft);
  let viewed = null;
  function button() {
    const box = document.getElementById('hero-standing-showcase'), name = box?.querySelector('.showcase-name');
    if (!viewed || !name) return;
    box.querySelector('.v4-pick')?.remove();
    const has = Draft.slots.some(s => s?.id === viewed.id);
    const block = !has && (Draft.getRoleCounts()[viewed.role] >= 2 ? `Sudah 2 ${viewed.role}` : !Draft.slots.includes(null) && 'Tim sudah penuh');
    const b = Object.assign(document.createElement('button'), { className: 'btn-primary v4-pick', textContent: block || (has ? '✖ Keluarkan' : '✔ Pilih'), disabled: !!block });
    b.onclick = () => add(viewed.id);
    name.after(b);
  }
  Draft.toggleHero = id => { SoundEngine.sfxSelect(); const h = HERO_DATABASE.find(x => x.id === id); if (h) Draft.showStandingPreview(h); };
  wrap(Draft, 'showStandingPreview', (o, h) => {
    o(h); viewed = h;
    document.querySelectorAll('#hero-standing-showcase .hero-skills-section > div').forEach(d => d.innerHTML = d.innerHTML.replace(/<\/span>\s*(.*?)\s*(?:—|&mdash;)\s*/, '</span> <b class="v4-name">$1</b><br>'));
    button();
  });
  wrap(Draft, 'render', o => { o(); button(); });

  /* Barrier: putih = sisa, abu-abu = bagian yang hilang dari perolehan terakhir */
  function track(u) {
    if (u.tracked) return u;
    let val = u.barrier || 0;
    u.peak = val; u.tracked = true;
    Object.defineProperty(u, 'barrier', { enumerable: true, configurable: true, get: () => val,
      set: v => { v = Math.max(0, v || 0); if (v > val) u.peak = v; val = v; } });
    return u;
  }
  wrap(B, 'createUnitInstance', (o, ...a) => track(o(...a)));
  wrap(B, 'addBarrier', (o, u, amt) => { track(u); o(u, amt); if (amt > 0 && u.barrier) u.peak = u.barrier; });
  /* Pengurangan dari aura Skadi: porsi putih tetap, tidak jadi abu-abu */
  wrap(B, 'recalculateSupportAuras', o => {
    const before = B.units.map(u => [track(u), u.barrier]);
    o();
    before.forEach(([u, v]) => { if (u.barrier < v) u.peak = u.peak * u.barrier / v; });
  });
  wrap(B, 'renderBoard', o => {
    o();
    B.units.forEach(u => {
      const bars = document.querySelector(`#${u.side}-slot-${u.slot} .bars-wrap`);
      track(u);
      if (!bars) return;
      bars.querySelector('.v4-shield')?.remove();
      if (u.alive && u.peak) bars.insertAdjacentHTML('afterbegin', `<div class="v4-shield"><i style="width:${Math.min(100, u.barrier / u.peak * 100)}%"></i></div>`);
    });
  });

  document.head.insertAdjacentHTML('beforeend', `<style>
    .bars-wrap .shield-bar-bg{display:none!important}
    .v4-shield{height:7px;background:#64748b;border-radius:3px;overflow:hidden;margin-bottom:2px}
    .v4-shield i{display:block;height:100%;background:#fff;transition:width .22s}
    .v4-pick{display:block;margin:8px auto;width:100%}.v4-pick:disabled{opacity:.5}
    .hero-pick-card.disabled-role{pointer-events:auto!important}
    #hero-standing-showcase .showcase-stats span{color:#fbbf24!important;font-weight:800}
    #hero-standing-showcase .showcase-stats b,#hero-standing-showcase .hero-crit-spd-box{color:#fff!important;font-weight:500}
    #hero-standing-showcase .hero-crit-spd-box b{color:#fbbf24;font-weight:800}
    #hero-standing-showcase .skill-label-blue{color:#fbbf24!important;font-weight:800}
    #hero-standing-showcase .v4-name{color:#67e8f9}
  </style>`);
})();

/* v4.2: perbaikan kolom arena setelah urutan giliran dipindah ke atas */
document.head.insertAdjacentHTML('beforeend', `<style>
  #screen-battle .battle-main-area{grid-template-columns:minmax(0,1fr) 236px!important}
  #screen-battle #turn-order-list .turn-item{flex:0 0 52px!important;width:52px;min-width:0!important}
  @media (max-width:1100px){#screen-battle .battle-main-area{grid-template-columns:minmax(0,1fr)!important}#screen-battle .battle-log-sidebar{display:none!important}}
</style>`);
