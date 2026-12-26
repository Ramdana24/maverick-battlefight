/* Keseimbangan v3.1. Muat setelah patch_v15.js. Hapus baris <script>-nya untuk kembali ke semula. */
(() => {
  const list = Object.values(HERO_DATABASE);
  list.forEach(h => {
    h.hp = Math.round(h.hp * 2);                       // HP +100%
    if (h.role === 'Support') h.armor = Math.round(h.armor * 1.3);
    h.specStart = h.specCost - 1;
    h.ultStart = h.role === 'Support' ? 1 : 2;
  });
  const get = id => list.find(h => h.id === id);
  Object.assign(get('hades'), { specCost: 4, specStart: 3, ultCost: 6, ultStart: 2 });
  ['skadi', 'cuchulainn', 'geb'].forEach(id => { const h = get(id); h.specStart = h.specCost; h.ultStart++; });
  ['geb','osiris','ares','nyx','hanxinye','cuchulainn','raijin','wukong','moros','harpocrates','loki','skadi','morrigan']
    .forEach(id => { const h = get(id); h.specStart = h.specCost; });
  Object.assign(get('babayaga'), { ultCost: 6, ultStart: 2 });
  get('babayaga').skills.passive.desc = 'Sebelum giliran musuh mulai, kendalikan 1 musuh acak menyerang musuh yang dapat giliran (-30% Damage). HP tim <25% kurangi Crit musuh -20%.';
  get('fujin').skills.passive.desc = '15% peluang mengelak. Tiap mengelak hapus 1 debuff diri. Sekali per match, saat Controller/Striker musuh HP <30%: balik 3 buff-nya, serang Basic & Stun (1).';
  get('skadi').armor = 350;
  get('skadi').skills.passive.desc = 'Tiap musuh gugur, beri +1 energi Special & +1 energi Ultimate ke diri atau 1 sekutu acak. Saat HP <50% pertama kali salin buff sekutu acak, dapat Barrier 20% Max HP & 2 Regeneration (2 giliran).';
})();

/* v4.3: HP Tanker -15%, Support +10% */
HERO_DATABASE.forEach(h => { if (h.role === 'Tanker') h.hp = Math.round(h.hp * 0.85); if (h.role === 'Support') h.hp = Math.round(h.hp * 1.1); });

/* v5.0: Tanker +5% HP, Support -10% HP */
HERO_DATABASE.forEach(h => { if (h.role === 'Tanker') h.hp = Math.round(h.hp * 1.05); if (h.role === 'Support') h.hp = Math.round(h.hp * 0.9); });

/* v5.0: Tag Tim. Dua hero satu role = keduanya dapat bonus (berlaku untuk kedua tim) */
window.TAGS = {
  Tanker: ['+10% Max HP', u => { u.maxHp = u.hp = Math.round(u.maxHp * 1.1); }],
  Controller: ['+10% Focus', u => { u.focus = Math.round(u.focus * 1.1); }],
  Striker: ['+10% Damage', u => { u.baseDmg = Math.round(u.baseDmg * 1.1); }],
  Support: ['+10% Speed', u => { u.baseSpeed = Math.round(u.baseSpeed * 1.1); }]
};
(() => {
  const spawn = Battle.triggerOnSpawnPassives;
  Battle.triggerOnSpawnPassives = function (...a) {
    ['player', 'enemy'].forEach(side => Object.entries(TAGS).forEach(([role, [, apply]]) => {
      const pair = this.units.filter(u => u.side === side && !u.isImpostor && u.hero.role === role);
      if (pair.length > 1) pair.slice(0, 2).forEach(apply); // batas kelas Bebas: hanya 2 hero
    }));
    return spawn.apply(this, a);
  };
})();

/* v5.1 */
(() => {
  const B = Battle, get = id => HERO_DATABASE.find(h => h.id === id);
  HERO_DATABASE.forEach(h => { if (h.role === 'Controller') h.focus = Math.round(h.focus * 0.9); });
  const hades = get('hades'); hades.speed = 128; hades.skills.basic.desc = hades.skills.basic.desc.replace('300%', '200%');
  ['hanxinye', 'prometheus'].forEach(id => { const h = get(id); h.critBonus = 0.05; h.skills.passive.desc += ' Basic Crit +5% (statistik dasar).'; });
  STATUS_DEFS.defense_up.desc = 'Armor +100% dan Resistance +50%.';
  STATUS_DEFS.defense_down.desc = 'Armor -50% dan Resistance -33%.';
  STATUS_DEFS.precision.desc = 'Serangan tidak dapat dielak (Evade/Blind), Focus +60% saat memasang debuff, dan lebih mudah menembus Deflect.';
  const AURA = window.AURA = { anansi: 'Max HP seluruh tim +8%', baldur: 'Armor seluruh tim +12% dari Armor dasar', skadi: 'Barrier musuh berkurang 25%',
    morrigan: 'Crit seluruh tim +7% dan Crit Damage +10%', asclepius: 'tiap awal giliran, sekutu memulihkan 7% HP yang hilang' };
  Object.entries(AURA).forEach(([id, t]) => get(id).skills.passive.desc += ` Aura (selama hidup): ${t}.`);

  const wrap = (n, f) => { const o = B[n]; B[n] = function (...a) { return f.call(this, o.bind(this), ...a); }; };
  wrap('dealDamage', (o, a, t, pct, opts = {}) => o(a, t, pct, a?.hero.critBonus ? { ...opts, bonusCrit: (opts.bonusCrit || 0) + a.hero.critBonus } : opts));
  /* Buff yang didapat di giliran sendiri tidak dikurangi di akhir giliran itu */
  wrap('triggerOnSpawnPassives', (o, ...a) => { B.turnUnit = null; return o(...a); });
  wrap('startUnitTurn', (o, u) => { B.turnUnit = u; return o(u); });
  wrap('addStatus', (o, t, k, d = 1, ...r) => {
    const ok = o(t, k, d, ...r);
    if (ok && t === B.turnUnit && STATUS_DEFS[k].cat.startsWith('buff')) { const s = t.statuses.find(x => x.key === k); if (s && s.duration <= d) s.fresh = true; }
    return ok;
  });
  wrap('tickUnitStatuses', (o, u) => { u.statuses.forEach(s => { if (s.fresh) { s.duration++; delete s.fresh; } }); B.turnUnit = null; return o(u); });
})();

/* v6.5 */
(() => {
  const B = Battle, get = id => HERO_DATABASE.find(h => h.id === id);
  get('jormungandr').speed = 118; get('baldur').speed = 111; get('hanxinye').focus = 1180;
  get('nyx').critDmgBonus = .2; get('wukong').critBonus = .05;
  get('wukong').dmg = Math.round(get('wukong').dmg * 1.1); get('wukong').hp = Math.round(get('wukong').hp * 1.08);
  get('hanxinye').dmg = Math.round(get('hanxinye').dmg * 1.05); // adjustment hasil simulasi: +5% DMG (tidak melampaui Nyx/Agni, tanpa ekstra +8% HP)
  const wrap = (n, f) => { const o = B[n]; B[n] = function (...a) { return f.call(this, o.bind(this), ...a); }; };
  wrap('dealDamage', (o, a, t, pct, opts = {}) => o(a, t, pct, a?.hero.critDmgBonus ? { ...opts, bonusCritDmg: (opts.bonusCritDmg || 0) + a.hero.critDmgBonus } : opts));
  STATUS_DEFS.slow.desc = 'Speed -25%.';
  STATUS_DEFS.trauma.desc = 'Debuff yang dimiliki tidak bisa dihapus atau dibalik (masih bisa disebarkan). Hilang hanya kalau durasinya habis atau dikurangi.';
  /* Trauma: kebalikan Immunity. Satu pintu untuk semua skill yang menghapus debuff. */
  wrap('createUnitInstance', (o, ...a) => {
    const u = o(...a); let list = u.statuses;
    Object.defineProperty(u, 'statuses', { enumerable: true, configurable: true, get: () => list, set: v => {
      if (u.alive && u.hp > 0 && list.some(s => s.key === 'trauma' && s.duration > 0))
        v = [...v, ...list.filter(s => !v.includes(s) && s.duration > 0 && STATUS_DEFS[s.key].cat.startsWith('debuff'))];
      list = v;
    } });
    return u;
  });
})();
/* v6.5: Bleed & Regeneration sesuai deskripsi (sebelumnya tidak berefek) */
(() => {
  const B = Battle, old = B.startUnitTurn;
  B.startUnitTurn = function (u) {
    if (u.alive) {
      const bleed = this.getStatusStacks(u, 'bleed'), regen = this.getStatusStacks(u, 'regeneration');
      if (this.hasStatus(u, 'regeneration')) this.healUnit(u, Math.round(u.maxHp * .1 * Math.max(1, regen)));
      if (this.hasStatus(u, 'bleed')) {
        const d = Math.round(u.maxHp * .05 * Math.max(1, bleed));
        u.hp -= d; this.floatText(u, `🩸 -${d}`, '#ef4444');
        if (u.hp <= 0) { if (this.hasStatus(u, 'deathproof')) { u.hp = 1; this.consumeStack(u, 'deathproof', 1); if (window.playDeathproofAnim) window.playDeathproofAnim(u); } else this.handleUnitDeath(u, null); }
      }
    }
    return old.call(this, u);
  };
})();
/* v6.5: Slow -25%, dan Moros tidak membalik debuff baru saat terkena Trauma */
(() => {
  const B = Battle, add = B.addStatus;
  B.getEffectiveSpeed = u => Math.max(20, Math.round(u.baseSpeed * (B.hasStatus(u, 'speed_up') ? 1.25 : 1) * (B.hasStatus(u, 'slow') ? .75 : 1)));
  B.addStatus = function (t, ...r) {
    if (t.hero.id !== 'moros' || t.flipped || !this.hasStatus(t, 'trauma')) return add.call(this, t, ...r);
    t.flipped = true; try { return add.call(this, t, ...r); } finally { t.flipped = false; }
  };
})();