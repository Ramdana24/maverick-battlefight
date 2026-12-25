/* Skill & pasif 8 Tanker sesuai deskripsi. Muat TEPAT setelah engine.js. */
(() => {
  const B = Battle, H = HERO_DATABASE;
  const hero = id => Object.values(H).find(h => h.id === id);
  hero('kumbakarna').skills.basic.desc = 'Serang target utama sebesar 200% Damage dan terapkan 1 Bleed.';
  const wrap = (n, f) => { const o = B[n]; B[n] = function (...a) { return f.call(this, o.bind(this), ...a); }; };
  const is = (u, id) => u && u.hero.id === id && !B.hasStatus(u, 'silent');
  const has = (u, k) => B.hasStatus(u, k);
  const hpPct = u => u.hp / u.maxHp;
  const cat = (u, c) => u.statuses.filter(s => STATUS_DEFS[s.key].cat.startsWith(c));
  const give = (u, list, dur) => list.forEach(([k, n = 1]) => B.addStatus(u, k, dur, n));
  const curse = (by, t, k, dur, n = 1) => B.addStatus(t, k, dur, n, by);
  const energy = u => { u.specEnergy++; u.ultEnergy++; };
  const restore = (u, amt) => B.healUnit(u, Math.round(amt));

  /* Buff: Safeguard melindungi semua; Revive Once & Insurance tidak bisa disentuh */
  const movable = u => has(u, 'safeguard') ? [] : cat(u, 'buff').filter(s => !['revive_once', 'insurance'].includes(s.key));
  function strip(t, n = 99, list = movable(t).slice(0, n)) {
    if (!list.length) return 0;
    t.statuses = t.statuses.filter(s => !list.includes(s));
    B.floatText(t, `-${list.length} Buff`, '#38bdf8');
    if (has(t, 'insurance')) {
      B.consumeStack(t, 'insurance');
      ['offense_up', 'defense_up', 'speed_up', 'evade', 'deflect', 'regeneration'].sort(() => Math.random() - .5).slice(0, 3).forEach(k => { B.addStatus(t, k, 2); restore(t, t.maxHp * .05); });
    }
    return list.length;
  }
  const copy = (from, to, n = 99) => { const l = movable(from).slice(0, n); l.forEach(s => B.addStatus(to, s.key, s.duration, s.stacks)); return l; };

  /* Angka Offense Up & Speed Up sesuai aturanmu */
  STATUS_DEFS.offense_up.desc = 'Damage +50% dan Focus +50%.';
  STATUS_DEFS.speed_up.desc = 'Speed +25%.';
  B.getEffectiveSpeed = u => Math.max(20, Math.round(u.baseSpeed * (has(u, 'speed_up') ? 1.25 : 1) * (has(u, 'slow') ? .7 : 1)));

  wrap('addStatus', (o, t, k, d, s, src) => {
    const boost = src && has(src, 'offense_up');
    if (boost) src.focus *= 1.5;
    const ok = o(t, k, d, s, src);
    if (boost) src.focus /= 1.5;
    if (!ok) return ok;
    if (is(t, 'ymir') && ['trauma', 'disrupt', 'ability_block'].includes(k)) t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * .1));
    if (k === 'taunt') B.getEnemies(t).filter(e => is(e, 'gatotkaca') && !is(t, 'gatotkaca')).forEach(g => B.addStatus(g, 'taunt', d));
    if (k === 'speed_up') B.getEnemies(t).filter(e => is(e, 'ares')).forEach(a => B.dealDamage(a, t, 350 + 25 * cat(t, 'buff').length, { isReactive: true }));
    return ok;
  });

  wrap('dealDamage', (o, a, t, pct, opts = {}) => {
    if (!t?.alive) return 0;
    if ((is(t, 'geb') && hpPct(t) > .7) || (is(t, 'ares') && hpPct(t) < .5)) pct *= .75;
    if (is(t, 'fafnir') && hpPct(t) < .25) pct *= .8;
    if (is(a, 'osiris')) opts = { ...opts, bonusCrit: (opts.bonusCrit || 0) + .2 };
    const kumba = is(t, 'kumbakarna');
    const out = o(a, t, pct, kumba || opts.noCounter ? { ...opts, isReactive: true } : opts);
    if (is(a, 'osiris') && out) restore(a, out * .25);
    if (!t.alive) return out;
    if (kumba && !opts.noCounter && a.alive && a.side !== t.side) {
      window.playCounterAnim?.(t, a);
      B.dealDamage(t, a, 200, { noCounter: true }); B.dealDamage(t, a, 50, { noCounter: true, piercing: true });
      curse(t, a, 'bleed', 1);
    }
    if (is(t, 'kumbakarna') && hpPct(t) < .35 && !t.p35) { t.p35 = true; t.statuses = t.statuses.filter(s => s.key !== 'heal_block'); give(t, [['defense_up'], ['regeneration', 2]], 2); }
    if (is(t, 'gatotkaca') && hpPct(t) < .5 && !t.p50) { t.p50 = true; give(t, [['defense_up'], ['deflect', 2]], 2); energy(t); }
    return out;
  });

  /* HP curian: Max HP pindah, tembus Heal Block, batal jika pencuri kena Tragedy */
  const take = (thief, v, amt) => {
    if (has(thief, 'tragedy') || !v.alive) return 0;
    const n = Math.max(0, Math.min(Math.round(amt), v.hp - 1));
    v.maxHp -= n; v.hp = Math.min(v.hp - n, v.maxHp); thief.maxHp += n; thief.hp += n;
    return n;
  };
  B.stealAndDistributeHp = async function (thief, v, amt) {
    const n = take(thief, v, amt);
    if (!n) return 0;
    await window.playHpStealStreamAnim?.(thief, v, n);
    const allies = this.getAllies(thief).filter(x => x !== thief), share = Math.round(n * .25);
    await window.playHpDistributeAnim?.(thief, allies, share);
    allies.forEach(x => x.hp = Math.min(x.maxHp, x.hp + share));
    this.renderBoard(); return n;
  };

  wrap('triggerOnSpawnPassives', o => {
    o();
    B.units.forEach(u => {
      if (u.hero.id === 'atlas') give(u, [['taunt'], ['defense_up']], 1);
      if (u.hero.id === 'fafnir') give(u, [['defense_up']], 2);
    });
  });
  wrap('startUnitTurn', (o, u) => {
    if (u.alive) {
      const allies = B.getAllies(u).filter(x => x !== u);
      if (is(u, 'fafnir')) restore(u, u.maxHp * .2);
      if (is(u, 'geb') && allies.some(x => hpPct(x) < .5)) give(u, [['taunt'], ['deflect', 2], ['regeneration', 2]], 1);
      if (is(u, 'ymir') && allies.some(x => x.hero.role === 'Support' && hpPct(x) < .5)) give(u, [['taunt'], ['deflect', 3]], 1);
    }
    return o(u);
  });
  wrap('handleUnitDeath', (o, t, k) => {
    const silent = has(t, 'silent'), slot = t.slot;
    o(t, k);
    if (t.alive || silent) return;
    if (t.hero.id === 'atlas') B.getAllies(t).filter(x => (B.ADJACENT_MAP[slot] || []).includes(x.slot)).forEach(energy);
    if (t.hero.id === 'osiris') B.getEnemies(t).forEach(e => curse(t, e, 'slow', 2));
  });

  /* ---------- Skill: (diri, target, serang, semuaMusuh) ---------- */
  const SK = {
    kumbakarna: {
      basic: (a, t, hit) => { hit(t, 200); curse(a, t, 'bleed', 1); },
      special: (a, t, hit) => { const bad = cat(a, 'debuff'); a.statuses = a.statuses.filter(s => !bad.includes(s)); if (bad.length) restore(a, a.maxHp * .05 * bad.length); give(a, [['taunt'], ['defense_up']], 2); hit(t, 300, { piercing: true }); curse(a, t, 'blind', 1); },
      ultimate: (a, t, hit) => { hit(t, 250 + 25 * cat(a, 'buff').length, { piercing: true }); curse(a, t, 'limited', 2); }
    },
    atlas: {
      basic: (a, t, hit) => { hit(t, 200); curse(a, t, 'offense_down', 1); },
      special: (a, t, hit) => { strip(t, 2); hit(t, 400); curse(a, t, 'stun', 1); },
      ultimate: (a, t, hit, all) => { const pct = 300 + 50 * all.length; all.forEach(e => { strip(e, 1); hit(e, pct); curse(a, e, 'slow', 2); }); give(a, [['taunt']], 1); give(a, [['deathproof', 2]], 2); }
    },
    geb: {
      basic: (a, t, hit) => { hit(t, 300); give(a, [['defense_up']], 1); },
      special: (a, t, hit) => { hit(t, 300); curse(a, t, 'silent', 1); curse(a, t, 'ability_block', 1); },
      ultimate: (a, t, hit, all) => { all.forEach(e => { hit(e, 400); copy(e, a); }); give(a, [['taunt']], 2); }
    },
    fafnir: {
      basic: (a, t, hit) => { hit(t, 250); curse(a, t, 'offense_down', 1); curse(a, t, 'defense_down', 1); },
      special: (a, t, hit) => { movable(t).forEach(s => s.duration--); t.statuses = t.statuses.filter(s => s.duration > 0); hit(t, 300); curse(a, t, 'stun', 1); curse(a, t, 'bleed', 1, 3); curse(a, t, 'trauma', 1); },
      ultimate: (a, t, hit, all) => { all.forEach(e => hit(e, 400)); [...all].sort(() => Math.random() - .5).slice(0, 2).forEach(e => curse(a, e, 'ability_block', 1)); all.forEach(e => curse(a, e, 'limited', 2)); }
    },
    osiris: {
      basic: (a, t, hit) => { hit(t, 300); a.stolen ||= 0; a.base ||= a.maxHp; a.stolen += take(a, t, Math.min(t.maxHp * .05, a.base * .25 - a.stolen)); },
      special: async (a, t, hit) => {
        t.barrier = Math.round(t.barrier * .5); strip(t, 2); hit(t, 200);
        for (const x of B.getAllies(a).filter(x => x !== a && !has(x, 'stun')).sort(() => Math.random() - .5).slice(0, 2)) if (t.alive) window.strike(x, t);
        give(a, [['deflect', 3], ['regeneration', 3]], 3);
      },
      ultimate: (a, t, hit) => { t.barrier = 0; hit(t, 400, { piercing: has(t, 'taunt'), bonusCrit: 1 }); give(a, [['insurance']], 3); }
    },
    ymir: {
      basic: (a, t, hit) => { if (t.barrier) { B.addBarrier(a, t.barrier); t.barrier = 0; } hit(t, 350); },
      special: a => { give(a, [['taunt'], ['defense_up'], ['immunity'], ['safeguard']], 2); restore(a, a.maxHp * .3); B.getAllies(a).filter(x => x !== a).forEach(x => restore(x, x.maxHp * .2)); },
      ultimate: (a, t, hit) => { hit(t, 600); ['stun', 'trauma', 'defense_down'].forEach(k => curse(a, t, k, 2)); }
    },
    ares: {
      basic: (a, t, hit) => { hit(t, 350); strip(t, 1, copy(t, a, 1)); },
      special: (a, t, hit) => { give(a, [['taunt'], ['defense_up'], ['immunity'], ['deflect']], 1); hit(t, 400); curse(a, t, 'slow', 2); },
      ultimate: (a, t, hit, all) => { all.forEach(e => { if (e.barrier) { B.addBarrier(a, e.barrier); e.barrier = 0; } hit(e, 500); curse(a, e, 'bleed', 2, 3); if (e.hero.role === 'Striker') curse(a, e, Math.random() < .5 ? 'limited' : 'tragedy', 2); }); }
    },
    gatotkaca: {
      basic: (a, t, hit) => { const p = has(t, 'immunity') || has(t, 'safeguard'); copy(t, a); hit(t, 300, { piercing: p }); },
      special: (a, t, hit) => { B.addBarrier(a, Math.round(a.maxHp * .2)); give(a, [['defense_up'], ['taunt'], ['counter', 2]], 2); hit(t, 400); },
      ultimate: (a, t, hit, all) => {
        let n = 0;
        all.forEach(e => { hit(e, 500); const l = copy(e, a, 3); n += l.length; strip(e, 3, l); });
        if (n) restore(a, a.maxHp * Math.min(.5, n * .1));
        give(a, [['revive_once']], 99); give(a, [['insurance']], 2);
      }
    }
  };

  Object.assign(window.SKILLS ||= {}, SK);
  wrap('performSkill', async (o, a, key, t) => {
    const run = SK[a.hero.id]?.[key];
    if (!run) return o(a, key, t);
    const sk = a.hero.skills[key];
    B.log(`${a.hero.name} memakai [${sk.name}]`, key === 'ultimate');
    if (key === 'ultimate') { SoundEngine.sfxUltimate(); a.ultEnergy = 0; }
    if (key === 'special') { SoundEngine.sfxBuff(); a.specEnergy = 0; }
    const hit = (x, pct, opts) => { if (x.alive && a.alive) B.dealDamage(a, x, pct, opts); };
    await run(a, t, hit, B.getEnemies(a));
    if (is(a, 'atlas') && Math.random() < .25) { const es = B.getEnemies(a); if (es.length) curse(a, es[Math.random() * es.length | 0], 'stun', 1); }
    B.renderBoard();
  });
})();
