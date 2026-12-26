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
  const hasTrauma = u => B.hasStatus(u, 'trauma');
  const removeDebuffs = (u, list = null) => {
    if (hasTrauma(u)) return [];
    const bad = list ? list.filter(s => STATUS_DEFS[s.key]?.cat?.startsWith('debuff')) : cat(u, 'debuff');
    if (!bad.length) return [];
    u.statuses = u.statuses.filter(s => !bad.includes(s));
    return bad;
  };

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

  /* Angka Offense Up & Speed Up sesuai aturan (Slow -25%) */
  STATUS_DEFS.offense_up.desc = 'Damage +50% dan Focus +50%.';
  STATUS_DEFS.speed_up.desc = 'Speed +25%.';
  B.getEffectiveSpeed = u => Math.max(20, Math.round(u.baseSpeed * (has(u, 'speed_up') ? 1.25 : 1) * (has(u, 'slow') ? .75 : 1)));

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
    if (is(t, 'kumbakarna') && hpPct(t) < .35 && !t.p35) { t.p35 = true; removeDebuffs(t, t.statuses.filter(s => s.key === 'heal_block')); give(t, [['defense_up'], ['regeneration', 2]], 2); }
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
      special: (a, t, hit) => {
        const bad = cat(a, 'debuff');
        const removed = removeDebuffs(a);
        if (removed.length > 0) restore(a, a.maxHp * .05 * removed.length);
        give(a, [['taunt'], ['defense_up']], 2);
        hit(t, 300, { piercing: true });
        curse(a, t, 'blind', 1);
      },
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

/* Skill & pasif 11 Striker. Muat tepat setelah skills-tanker.js. */
(() => {
  const B = Battle;
  const wrap = (n, f) => { const o = B[n]; B[n] = function (...a) { return f.call(this, o.bind(this), ...a); }; };
  const is = (u, id) => u && u.hero.id === id && !B.hasStatus(u, 'silent');
  const has = (u, k) => B.hasStatus(u, k);
  const low = (u, x) => u.alive && u.hp / u.maxHp < x;
  const cat = (u, c) => u.statuses.filter(s => STATUS_DEFS[s.key].cat.startsWith(c));
  const rand = l => l[Math.random() * l.length | 0];
  const give = (u, keys, d, n = 1) => keys.forEach(k => B.addStatus(u, k, d, n));
  const curse = (by, t, keys, d, n = 1) => keys.forEach(k => B.addStatus(t, k, d, n, by));
  const heal = (u, v) => B.healUnit(u, Math.round(v));
  const bar = (u, v) => u.speedBar = Math.max(0, u.speedBar + v);
  const around = t => [t, ...B.getAllies(t).filter(e => (B.ADJACENT_MAP[t.slot] || []).includes(e.slot))];
  const basic = u => +(u.hero.skills.basic.desc.match(/(\d+)%/)?.[1] || 200);
  const passive = (a, t, pct, o = {}) => B.dealDamage(a, t, pct, { ...o, isReactive: true, noCounter: true });
  const cleanse = (u, n = 99) => { if (B.hasStatus(u, 'trauma')) return; const bad = cat(u, 'debuff').slice(0, n); u.statuses = u.statuses.filter(s => !bad.includes(s)); };

  const movable = u => has(u, 'safeguard') ? [] : cat(u, 'buff').filter(s => !['revive_once', 'insurance'].includes(s.key));
  function strip(t, n = 99, flip = false) {
    const l = movable(t).slice(0, n);
    if (!l.length) return 0;
    t.statuses = t.statuses.filter(s => !l.includes(s));
    if (flip) { const to = { offense_up: 'offense_down', defense_up: 'defense_down', speed_up: 'slow', regeneration: 'bleed' };
      l.forEach(s => to[s.key] && B.addStatus(t, to[s.key], s.duration, s.stacks)); }
    B.floatText(t, flip ? `${l.length} Buff dibalik` : `-${l.length} Buff`, '#38bdf8');
    if (has(t, 'insurance')) { B.consumeStack(t, 'insurance'); ['offense_up', 'defense_up', 'speed_up', 'evade', 'deflect', 'regeneration'].sort(() => Math.random() - .5).slice(0, 3).forEach(k => { B.addStatus(t, k, 2); heal(t, t.maxHp * .05); }); }
    return l.length;
  }
  const shorten = (t, n) => { movable(t).forEach(s => s.duration -= n); t.statuses = t.statuses.filter(s => s.duration > 0); };

  wrap('addStatus', (o, t, k, d, s, src) => {
    if ((k === 'evade' || k === 'deathproof') && low(t, .25) && B.getEnemies(t).some(e => is(e, 'camazotz'))) return false;
    const ok = o(t, k, d, s, src);
    if (ok && k === 'stealth') B.getEnemies(t).filter(e => is(e, 'hades')).forEach(h => { give(h, ['precision'], 2); passive(h, t, basic(h)); });
    return ok;
  });

  let counterBy = null;
  wrap('dealDamage', (o, a, t, pct, opts = {}) => {
    if (!t?.alive) return 0;
    if (a === counterBy) { pct = basic(a); counterBy = null; } // counter = damage Basic
    const dodge = is(t, 'nyx') ? .25 : is(t, 'fujin') ? .15 : 0;
    if (!has(a, 'precision') && Math.random() < dodge) { B.floatText(t, 'DODGE!', '#38bdf8'); if (is(t, 'fujin')) cleanse(t, 1); return 0; }
    const x = { ...opts };
    const add = (c, d = 0) => { x.bonusCrit = (x.bonusCrit || 0) + c; x.bonusCritDmg = (x.bonusCritDmg || 0) + d; };
    if (is(a, 'nyx')) add(.15, .5);
    if (is(a, 'susanoo')) add(.3);
    if (is(a, 'heracles')) add(0, .5);
    if (is(a, 'hanxinye')) add(.1);
    if (B.getEnemies(a).some(e => is(e, 'artemis'))) add(0, -.25);
    const stacks = B.getStatusStacks(t, 'counter'), evades = B.getStatusStacks(t, 'evade');
    if (stacks && !x.isReactive) counterBy = t;
    const out = o(a, t, pct, x);
    counterBy = null;
    if (out && a.prdMisses === 0) { if (is(a, 'susanoo')) heal(a, out * .4); if (is(a, 'hanxinye')) heal(a, a.maxHp * .1); }
    if (is(t, 'fujin') && B.getStatusStacks(t, 'evade') < evades) cleanse(t, 1);
    if (is(t, 'tyr') && B.getStatusStacks(t, 'counter') < stacks && a.alive && !has(t, 'tragedy')) {
      const n = Math.min(a.hp - 1, Math.round(a.maxHp * .05));
      if (n > 0) { a.maxHp -= n; a.hp = Math.min(a.hp - n, a.maxHp); t.maxHp += n; t.hp += n; B.floatText(t, `+${n} HP curian`, '#4ade80'); }
    }
    if (is(t, 'artemis') && t.alive && !opts.noCounter && a.side !== t.side) { const s = B.getEnemies(t).find(e => e.hero.role === 'Support'); if (s) passive(t, s, basic(t)); }
    if (is(t, 'heracles') && low(t, .5) && !t.p50) { t.p50 = true; give(t, ['defense_up'], 2); t.specEnergy++; }
    if (is(t, 'tyr') && low(t, .5) && !t.p50) { t.p50 = true; give(t, ['counter'], 3, 3); give(t, ['deathproof'], 3); give(t, ['regeneration'], 3, 3); give(t, ['speed_up'], 2); }
    if (is(t, 'cuchulainn') && low(t, .25) && !t.p25) { t.p25 = true; give(t, ['deathproof'], 3, 2); heal(t, t.maxHp * .25); }
    if (is(t, 'agni')) {
      if (low(t, .5) && !t.p50) { t.p50 = true; give(t, ['speed_up'], 2); }
      if (low(t, .2) && !t.p20) { t.p20 = true; const f = [...B.getEnemies(t)].sort((p, q) => q.baseSpeed - p.baseSpeed)[0];
        if (f) { const v = Math.round(f.baseSpeed * .1); f.baseSpeed -= v; t.baseSpeed += v; B.stealAndDistributeHp(t, f, f.maxHp * .1); } }
    }
    if (low(t, .25) && !t.p_cam) { t.p_cam = true; B.getEnemies(t).filter(e => is(e, 'camazotz')).forEach(c => bar(c, 10)); }
    if (low(t, .3) && !t.p_fu && ['Controller', 'Striker'].includes(t.hero.role)) {
      const f = B.getEnemies(t).find(e => is(e, 'fujin'));
      if (f && !f.usedFu) { f.usedFu = true; t.p_fu = true; strip(t, 3, true); passive(f, t, basic(f)); curse(f, t, ['stun'], 1); }
    }
    return out;
  });

  wrap('triggerOnSpawnPassives', o => { o(); B.units.forEach(u => { if (u.hero.id === 'susanoo') bar(u, 10); if (u.hero.id === 'artemis') give(u, ['precision'], 2); }); });
  wrap('startUnitTurn', (o, u) => {
    if (u.alive && is(u, 'nyx')) { const t = B.getEnemies(u).find(e => low(e, .25)); if (t) passive(u, t, 200, { piercing: true }); }
    if (u.alive && is(u, 'agni')) give(u, [rand(['offense_up', 'defense_up', 'speed_up', 'evade', 'deflect', 'regeneration'])], 2);
    return o(u);
  });

  /* (diri, target, serang, semuaMusuh) */
  const SK = {
    nyx: [
      (a, t, hit) => { hit(t, 250); curse(a, t, ['bleed'], 2, 2); curse(a, t, ['defense_down'], 1); },
      (a, t, hit) => { around(t).forEach(e => { hit(e, 300); curse(a, e, ['slow'], 2); }); give(a, ['stealth'], 2); },
      (a, t, hit) => { t.barrier = 0; strip(t); hit(t, 450); curse(a, t, ['heal_block'], 2); curse(a, t, ['trauma'], 1); }],
    susanoo: [
      (a, t, hit) => { hit(t, 175, { piercing: true }); curse(a, t, ['bleed'], 2, 2); bar(a, 5); },
      (a, t, hit, all) => { all.forEach(e => e.barrier = 0); all.filter(e => (e.slot <= 2) === (t.slot <= 2)).forEach(e => { hit(e, 250, { piercing: true }); curse(a, e, ['bleed'], 2); curse(a, e, ['disrupt', 'trauma'], 1); }); },
      (a, t, hit, all) => all.forEach(e => { shorten(e, 2); hit(e, 250, { piercing: true }); curse(a, e, ['bleed'], 2, 2); curse(a, e, ['heal_block', 'corrupt'], 2); })],
    heracles: [
      (a, t, hit) => { give(a, ['offense_up'], 1); hit(t, 250); },
      (a, t, hit) => { give(a, ['defense_up', 'speed_up', 'offense_up'], 2); const p = 300 + 10 * cat(a, 'buff').length; around(t).slice(0, 3).forEach(e => hit(e, p)); },
      (a, t, hit) => { cleanse(a); if (!hit(t, 500, { piercing: has(t, 'immunity') || has(t, 'safeguard') })) give(a, ['immunity'], 2); }],
    camazotz: [
      (a, t, hit) => { hit(t, 200); curse(a, t, ['bleed'], 2, 2); },
      (a, t, hit, all) => { all.forEach(e => { hit(e, 200); curse(a, e, ['bleed'], 2, 2); }); if (all.length) curse(a, rand(all), ['ability_block'], 2); give(a, ['speed_up'], 2); give(a, ['immunity'], 1); },
      (a, t, hit) => { strip(t, 99, true); hit(t, 500); curse(a, t, ['trauma', 'disrupt'], 1); curse(a, t, ['bleed'], 2, 3); }],
    hanxinye: [
      (a, t, hit) => { const r = t.hero.role; if (r === 'Striker') curse(a, t, ['offense_down'], 2); hit(t, 300, { piercing: r === 'Tanker', bonusCrit: r === 'Controller' ? .25 : 0 }); if (r === 'Support' && !B.forced) hit(t, 150); },
      (a, t, hit) => { const clean = !cat(t, 'debuff').length; hit(t, 300, { bonusCrit: .35, bonusCritDmg: .5 + Math.random() }); const d = Math.random() * 3 | 0; if (d) curse(a, t, ['stun'], d); if (clean) B.getAllies(a).forEach(x => cat(x, 'buff').forEach(s => s.duration++)); },
      async (a, t, hit) => { hit(t, 400); await B.stealAndDistributeHp(a, t, t.maxHp * .1); curse(a, t, Object.keys(STATUS_DEFS).filter(k => STATUS_DEFS[k].cat === 'debuff-common' && !['stun', 'ability_block'].includes(k)).sort(() => Math.random() - .5).slice(0, 5), 2); }],
    tyr: [
      (a, t, hit) => { hit(t, 300); bar(a, 5); },
      (a, t, hit) => { give(a, ['counter'], 3, 3); give(a, ['offense_up'], 2); hit(t, 400, { piercing: t.barrier > 0 || ['safeguard', 'immunity', 'taunt'].some(k => has(t, k)) }); },
      (a, t, hit) => { cleanse(a); B.getAllies(a).forEach(x => give(x, ['speed_up', 'safeguard'], 2)); const n = cat(t, 'buff').length; hit(t, 400 + 50 * n, { bonusCrit: n ? 0 : .5 }); }],
    cuchulainn: [
      (a, t, hit) => { hit(t, 200); curse(a, t, ['bleed'], 2, 2); },
      async (a, t, hit) => { await B.stealAndDistributeHp(a, t, t.maxHp * .15); hit(t, 200); give(a, ['deflect'], 2, 2); give(a, ['defense_up'], 2); },
      (a, t, hit) => { const s = Math.round(a.hp * .3); a.hp -= s; const l = B.getAllies(a).filter(x => x !== a);
        if (!has(a, 'tragedy')) l.forEach(x => x.hp = Math.min(x.maxHp, x.hp + Math.round(s * 2 / l.length)));
        shorten(t, 2); give(a, ['precision', 'offense_up', 'speed_up', 'safeguard'], 2); hit(t, 400, { piercing: true }); }],
    artemis: [
      (a, t, hit) => hit(t, 200 + 25 * cat(t, 'buff').length, { piercing: true }),
      (a, t, hit) => { const l = around(t); l.forEach(e => e.barrier = 0); for (let i = 0; i < 3; i++) l.forEach(e => hit(e, 100, { piercing: true })); l.forEach(e => curse(a, e, ['slow', 'heal_block'], 2)); },
      (a, t, hit) => { t.barrier = 0; strip(t, 99, true); hit(t, 400, { piercing: true }); curse(a, t, ['trauma', 'disrupt', 'limited'], 2); }],
    fujin: [
      (a, t, hit, all) => { hit(t, 250, { piercing: true }); const s = !B.forced && all.find(e => has(e, 'stealth')); if (s) { hit(s, 200, { piercing: true }); bar(s, -10); } },
      (a, t, hit, all) => { give(a, ['evade'], 2, 2); give(a, ['precision'], 2, 2); all.forEach(e => { hit(e, 220); curse(a, e, ['heal_block', 'defense_down'], 2); }); },
      (a, t, hit) => { t.barrier = 0; for (let i = 0; i < 5; i++) hit(t, 75, { piercing: true }); curse(a, t, ['blind', 'slow'], 2); }],
    agni: [
      (a, t, hit) => { const b = cat(t, 'buff').length; hit(t, 300); if (b) give(a, ['speed_up'], 1); },
      (a, t, hit) => around(t).forEach(e => { strip(e, 3); hit(e, 400); curse(a, e, ['heal_block', 'tragedy'], 2); }),
      (a, t, hit) => { t.barrier = 0; strip(t, 99, true); hit(t, 500, { piercing: true }); curse(a, t, ['stun', 'tragedy'], 2); }],
    hades: [
      (a, t, hit) => { hit(t, 200); if (Math.random() < .5) give(a, ['evade'], 2); },
      (a, t, hit, all) => { give(a, ['stealth'], 2); let n = 0; all.forEach(e => { hit(e, 280); n += strip(e, 2, true); curse(a, e, ['disrupt', 'defense_down'], 1); }); bar(a, 2 * n); },
      (a, t, hit, all) => { shorten(t, 2); const pool = [t, ...[...all, ...all].filter((e, i, l) => e !== t || i !== l.indexOf(t)).sort(() => Math.random() - .5)].slice(0, 3 + (Math.random() * 3 | 0));
        pool.forEach(e => { hit(e, 300, { piercing: true, bonusCrit: e.barrier ? .3 : 0 }); curse(a, e, ['trauma', 'corrupt'], 1); }); }]
  };

  Object.assign(window.SKILLS ||= {}, SK);
  wrap('performSkill', async (o, a, key, t) => {
    const run = SK[a.hero.id]?.[['basic', 'special', 'ultimate'].indexOf(key)];
    if (!run) return o(a, key, t);
    B.log(`${a.hero.name} memakai [${a.hero.skills[key].name}]`, key === 'ultimate');
    if (key === 'ultimate') { SoundEngine.sfxUltimate(); a.ultEnergy = 0; }
    if (key === 'special') { SoundEngine.sfxBuff(); a.specEnergy = 0; }
    const hit = (x, pct, opts) => x.alive && a.alive ? B.dealDamage(a, x, pct, opts) : 0;
    await run(a, t, hit, B.getEnemies(a));
    B.renderBoard();
  });
})();
/* Skill & pasif 10 Controller. Muat tepat setelah skills-striker.js. */
(() => {
  const B = Battle;
  const wrap = (n, f) => { const o = B[n]; B[n] = function (...a) { return f.call(this, o.bind(this), ...a); }; };
  const is = (u, id) => u && u.alive && u.hero.id === id && !B.hasStatus(u, 'silent');
  const has = (u, k) => B.hasStatus(u, k);
  const low = (u, x) => u.alive && u.hp / u.maxHp < x;
  const cat = (u, c) => u.statuses.filter(s => STATUS_DEFS[s.key].cat.startsWith(c));
  const mix = l => [...l].sort(() => Math.random() - .5);
  const give = (u, keys, d, n = 1) => keys.forEach(k => B.addStatus(u, k, d, n));
  const curse = (by, t, keys, d, n = 1) => keys.forEach(k => B.addStatus(t, k, d, n, by));
  const heal = (u, v) => B.healUnit(u, Math.round(v));
  const around = t => [t, ...B.getAllies(t).filter(e => e !== t && (B.ADJACENT_MAP[t.slot] || []).includes(e.slot))];
  const basic = u => +(u.hero.skills.basic.desc.match(/(\d+)%/)?.[1] || 200);
  const passive = (a, t, pct, o = {}) => B.dealDamage(a, t, pct, { ...o, isReactive: true, noCounter: true });
  const top = (l, f) => [...l].sort((p, q) => f(q) - f(p))[0];
  const clear = (u, list) => {
    if (B.hasStatus(u, 'trauma') && list.some(s => STATUS_DEFS[s.key]?.cat?.startsWith('debuff'))) return;
    u.statuses = u.statuses.filter(s => !list.includes(s));
  };

  const movable = u => has(u, 'safeguard') ? [] : cat(u, 'buff').filter(s => !['revive_once', 'insurance'].includes(s.key));
  function strip(t, n = 99, flip = false, list = mix(movable(t)).slice(0, n)) {
    if (!list.length) return;
    clear(t, list);
    const to = { offense_up: 'offense_down', defense_up: 'defense_down', speed_up: 'slow', regeneration: 'bleed' };
    if (flip) list.forEach(s => to[s.key] && B.addStatus(t, to[s.key], s.duration, s.stacks));
    B.floatText(t, flip ? `${list.length} Buff dibalik` : `-${list.length} Buff`, '#38bdf8');
    if (has(t, 'insurance')) { B.consumeStack(t, 'insurance'); mix(['offense_up', 'defense_up', 'speed_up', 'evade', 'deflect', 'regeneration']).slice(0, 3).forEach(k => { B.addStatus(t, k, 2); heal(t, t.maxHp * .05); }); }
  }
  const shorten = (t, n) => { movable(t).forEach(s => s.duration -= n); t.statuses = t.statuses.filter(s => s.duration > 0); };
  const spread = (from, list, to) => { if (!has(from, 'tragedy')) to.forEach(x => list.filter(s => !['safeguard', 'immunity', 'revive_once', 'insurance'].includes(s.key)).forEach(s => B.addStatus(x, s.key, s.duration, s.stacks))); };

  let assisting = false;
  async function assist(u, t) {
    if (!u?.alive || !t.alive || has(u, 'stun')) return;
    const was = assisting; assisting = true;
    try { await window.playAllyFlameCommandAnim?.(u, t); window.strike(u, t); } finally { assisting = was; }
  }
  const control = (puppet, victim, mod) => { if (puppet && victim.alive && puppet !== victim) window.strike(puppet, victim, mod, true); };

  wrap('addStatus', (o, t, k, d, s, src) => {
    const def = STATUS_DEFS[k];
    if (is(t, 'moros') && !t.flipped && def.cat.startsWith('debuff')) {
      t.flipped = true;
      const to = { offense_down: 'offense_up', defense_down: 'defense_up', slow: 'speed_up', bleed: 'regeneration', stun: 'speed_up' }[k] || 'defense_up';
      B.floatText(t, 'Debuff dibalik!', '#c084fc'); return o(t, to, d, s);
    }
    const ok = o(t, k, d, s, src);
    return ok;
  });

  wrap('dealDamage', (o, a, t, pct, opts = {}) => {
    if (!t?.alive) return 0;
    const dodge = is(t, 'wukong') ? .1 : is(t, 'oberon') ? .15 : 0;
    let out = 0;
    if (!has(a, 'precision') && Math.random() < dodge) B.floatText(t, 'DODGE!', '#38bdf8');
    else {
      if (is(a, 'prometheus') && low(t, .25)) pct *= 1.15;
      if (B.getEnemies(a).some(e => is(e, 'babayaga') && B.getAllies(e).reduce((n, x) => n + x.hp, 0) / B.getAllies(e).reduce((n, x) => n + x.maxHp, 0) < .25)) opts = { ...opts, bonusCrit: (opts.bonusCrit || 0) - .20 };
      if (is(a, 'wukong')) opts = { ...opts, bonusCritDmg: (opts.bonusCritDmg || 0) + .15 };
      out = o(a, t, pct, opts);
    }
    if (is(t, 'oberon') && !out) heal(t, t.maxHp * .05);
    if (is(a, 'wukong') && !out && !low(a, .5) && B.getStatusStacks(a, 'evade') < 2) give(a, ['evade'], 2);
    if (is(t, 'moros') && out) heal(t, t.maxHp * .05);
    if (is(t, 'prometheus') && low(t, .25) && !t.p25) { t.p25 = true; give(t, ['speed_up'], 2); }
    if (is(t, 'raijin') && low(t, .5) && !t.p50) { t.p50 = true; give(t, ['evade', 'precision'], 1); }
    if (is(t, 'loki') && low(t, .4) && !t.p40) { t.p40 = true; clear(t, cat(t, 'debuff')); t.specEnergy++; t.speedBar += 35; }
    if (is(t, 'harpocrates') && low(t, .5) && !t.p50 && !has(t, 'trauma') && cat(t, 'debuff').length) {
      const l = B.getAllies(t).filter(x => x !== t), to = l.find(x => x.hero.role === 'Tanker') || top(l, x => x.hp);
      if (to) {
        const bad = cat(t, 'debuff'), before = t.statuses.length;
        clear(t, bad);
        if (t.statuses.length < before) {
          t.p50 = true;
          bad.forEach(s => B.addStatus(to, s.key, s.duration, s.stacks));
        }
      }
    }
    if (out && t.alive && a.side !== t.side && !opts.noCounter && t.hero.role === 'Tanker') B.getAllies(t).filter(x => is(x, 'jormungandr')).forEach(j => passive(j, a, basic(j)));
    return out;
  });

  wrap('triggerOnSpawnPassives', o => { o(); B.units.forEach(u => { if (u.hero.id === 'raijin') give(u, ['speed_up'], 1); if (u.hero.id === 'oberon') give(u, ['evade'], 2); }); });
  wrap('startUnitTurn', (o, u) => {
    if (u.alive) {
      B.getEnemies(u).filter(e => is(e, 'babayaga')).forEach(() => { const l = B.getAllies(u).filter(x => x !== u); if (l.length) control(mix(l)[0], u, .70); });
      if (is(u, 'jormungandr')) { u.base ||= u.maxHp; B.getEnemies(u).forEach(e => {
        const n = Math.max(0, Math.min(Math.round(e.maxHp * .02), Math.round(u.base * .25) - (u.stolen || 0), e.hp - 1));
        if (n && !has(u, 'tragedy')) { u.stolen = (u.stolen || 0) + n; e.maxHp -= n; e.hp = Math.min(e.hp - n, e.maxHp); u.maxHp += n; u.hp += n; } }); }
    }
    return o(u);
  });

  /* (diri, target, serang, semuaMusuh, sekutuLain) */
  const SK = {
    prometheus: [
      (a, t, hit) => { hit(t, 250); curse(a, t, ['heal_block'], 1); },
      (a, t, hit, all) => { strip(t, 2, true); all.forEach(e => { hit(e, 250); curse(a, e, ['defense_down', 'bleed'], 2); }); give(a, ['deflect'], 2, 2); },
      (a, t, hit, all) => { give(a, ['precision'], 2); all.forEach(e => hit(e, 400, { piercing: true })); if (all.length && Math.random() < .5) curse(a, mix(all)[0], ['stun'], 1); }],
    raijin: [
      (a, t, hit) => hit(t, 200 + 10 * cat(t, 'debuff').length),
      (a, t, hit) => { shorten(t, 1); hit(t, cat(t, 'buff').length ? 450 : 300); curse(a, t, ['slow'], 2); curse(a, t, ['offense_down'], 1); },
      (a, t, hit, all, mates) => { const f = top(all, e => e.baseSpeed); if (f) strip(f, 3); all.forEach(e => hit(e, 200, { piercing: true })); [a, ...mates].forEach(x => give(x, ['safeguard', 'offense_up'], 2)); }],
    chronos: [
      (a, t, hit) => { const l = movable(t).slice(0, 2); hit(t, 250); l.forEach(s => B.addStatus(a, s.key, s.duration, s.stacks)); if (!l.length && !B.forced) hit(t, 100); },
      (a, t, hit, all) => { B.addBarrier(a, Math.round(a.maxHp * .15)); all.filter(e => (e.slot <= 2) === (t.slot <= 2)).forEach(e => { hit(e, 250); curse(a, e, ['heal_block', 'offense_down'], 2); }); },
      (a, t, hit) => { shorten(t, 2); hit(t, 450); curse(a, t, ['ability_block'], 2); give(a, ['counter'], 3, 2); }],
    wukong: [
      (a, t, hit) => { let r = hit(t, 250); curse(a, t, ['slow'], 1); if (!r && !B.forced) { hit(t, 250); curse(a, t, ['slow'], 1); } },
      (a, t, hit, all) => all.forEach(e => { e.speedBar = Math.max(0, e.speedBar - 15); hit(e, 350); curse(a, e, ['heal_block'], 2); }),
      (a, t, hit) => { give(a, ['precision'], 2); const l = around(t); l.forEach(e => strip(e, 2)); hit(t, 400); l.forEach(e => curse(a, e, ['blind'], 2)); }],
    moros: [
      (a, t, hit) => { hit(t, 250); cat(t, 'debuff').forEach(s => s.duration++); },
      (a, t, hit) => { around(t).forEach(e => strip(e)); hit(t, 300); give(a, ['immunity', 'safeguard'], 1); },
      (a, t, hit, all) => all.forEach(e => { hit(e, 400); curse(a, e, ['trauma'], 1); curse(a, e, ['defense_down'], 2); })],
    babayaga: [
      async (a, t, hit, all, mates) => { hit(t, 100); const x = top(mates, u => u.hero.dmg); if (x && t.alive && !B.forced) await assist(x, t); },
      (a, t, hit, all, mates) => { const bad = cat(t, 'debuff'); hit(t, 300); around(t).slice(1).forEach(e => bad.forEach(s => B.addStatus(e, s.key, s.duration, s.stacks, a))); [a, ...mates].forEach(x => give(x, ['offense_up', 'safeguard'], 2)); },
      (a, t, hit, all) => { hit(t, 400); all.filter(e => e !== t).sort((p, q) => Math.abs(p.slot - t.slot) - Math.abs(q.slot - t.slot)).slice(0, 2).forEach(e => control(e, t, 1)); curse(a, t, ['bleed'], 2, 2); curse(a, t, ['trauma'], 2); }],
    harpocrates: [
      (a, t, hit, all) => { hit(t, 100); hit(t, 100, { piercing: true }); const e = mix(all.filter(x => x !== t && ['Support', 'Controller'].includes(x.hero.role)))[0]; if (e) cat(t, 'debuff').forEach(s => B.addStatus(e, s.key, s.duration, s.stacks, a)); },
      (a, t, hit, all, mates) => { all.forEach(e => { strip(e, 2, true); hit(e, 150); hit(e, 150, { piercing: true }); }); mates.filter(x => x.hero.role === 'Striker').forEach(x => spread(x, movable(x), [a, ...mates].filter(y => y !== x))); },
      (a, t, hit, all, mates) => { let pool = 0; all.forEach(e => {
          if (!has(a, 'tragedy')) { const n = Math.max(0, Math.min(Math.round(e.maxHp * .05), e.hp - 1)); e.maxHp -= n; e.hp = Math.min(e.hp - n, e.maxHp); a.maxHp += n; a.hp += n; pool += n; }
          const r = e.hero.role; if (r === 'Striker') curse(a, e, ['ability_block'], 1); if (r === 'Tanker') curse(a, e, ['slow'], 2); if (r === 'Controller') curse(a, e, ['silent'], 1); if (r === 'Support' && e.specEnergy > 0) e.specEnergy--; });
        if (!has(a, 'tragedy') && mates.length) mates.forEach(x => x.hp = Math.min(x.maxHp, x.hp + Math.round(pool * 1.5 / mates.length))); }],
    oberon: [
      (a, t, hit) => { hit(t, 250); movable(a).forEach(s => s.duration++); },
      (a, t, hit) => { hit(t, 300); curse(a, t, ['ability_block'], 1); curse(a, t, ['offense_down'], 2); give(a, ['evade'], 2); },
      (a, t, hit, all) => { give(a, ['offense_up', 'insurance'], 2); all.forEach(e => { hit(e, 450); curse(a, e, ['silent', 'tragedy'], 1); }); }],
    jormungandr: [
      (a, t, hit) => { hit(t, 250); curse(a, t, ['heal_block'], 2); },
      (a, t, hit) => { around(t).forEach(e => strip(e, 2, true)); hit(t, 400); curse(a, t, ['ability_block', 'bleed', 'defense_down'], 2); },
      (a, t, hit) => { strip(t); curse(a, t, ['limited', 'slow'], 2); hit(t, 400, { piercing: true }); }],
    loki: [
      async (a, t, hit, all, mates) => { hit(t, 220); if (!B.forced && !assisting && mates.length) await assist(mix(mates)[0], t); },
      (a, t, hit, all) => { clear(a, cat(a, 'debuff')); give(a, ['stealth'], 1); hit(t, 135, { piercing: true }); mix(all.filter(e => e !== t)).slice(0, 2).forEach(e => control(e, t, 1.35)); curse(a, t, ['heal_block', 'bleed'], 1); },
      async (a, t, hit, all, mates) => { give(a, ['offense_up', 'speed_up'], 1); hit(t, 180); await assist(mix(mates)[0], t); const e = top(all.filter(x => x !== t), x => x.hero.dmg); if (e) control(e, t, 1.35); }]
  };

  window._afterControllerSkill = async function (a, key, t) {
    if (key === 'basic' && !assisting) {
      const c = B.getAllies(a).find(x => x !== a && is(x, 'chronos'));
      if (c && Math.random() < .6) await assist(c, t);
    }
    if (key !== 'basic') {
      B.getAllies(a).filter(x => x !== a && is(x, 'raijin')).forEach(r => { const l = B.getEnemies(r); if (l.length) passive(r, mix(l)[0], 150, { piercing: true }); });
      if (is(a, 'moros') && Math.random() < .5) { const l = B.getEnemies(a); if (l.length) curse(a, mix(l)[0], ['stun'], 1); }
    }
  };

  Object.assign(window.SKILLS ||= {}, SK);
  wrap('performSkill', async (o, a, key, t) => {
    const run = SK[a.hero.id]?.[['basic', 'special', 'ultimate'].indexOf(key)];
    if (!run) await o(a, key, t);
    else {
      B.log(`${a.hero.name} memakai [${a.hero.skills[key].name}]`, key === 'ultimate');
      if (key === 'ultimate') { SoundEngine.sfxUltimate(); a.ultEnergy = 0; }
      if (key === 'special') { SoundEngine.sfxBuff(); a.specEnergy = 0; }
      const hit = (x, pct, opts) => x.alive && a.alive ? B.dealDamage(a, x, pct, opts) : 0;
      await run(a, t, hit, B.getEnemies(a), B.getAllies(a).filter(x => x !== a));
    }
    await window._afterControllerSkill(a, key, t);
    B.renderBoard();
  });
})();

/* Skill & pasif 5 Support + pasif Oberon. Muat tepat setelah skills-controller.js (sebelum skills-rules.js). */
(() => {
  const B = Battle;
  const wrap = (n, f) => { const o = B[n]; B[n] = function (...a) { return f.call(this, o.bind(this), ...a); }; };
  const is = (u, id) => u && u.alive && u.hero.id === id && !B.hasStatus(u, 'silent');
  const has = (u, k) => B.hasStatus(u, k);
  const low = (u, x) => u.alive && u.hp / u.maxHp < x;
  const cat = (u, c) => u.statuses.filter(s => STATUS_DEFS[s.key].cat.startsWith(c));
  const mix = l => [...l].sort(() => Math.random() - .5);
  const give = (u, keys, d, n = 1) => keys.forEach(k => B.addStatus(u, k, d, n));
  const curse = (by, t, keys, d, n = 1) => keys.forEach(k => B.addStatus(t, k, d, n, by));
  const heal = (u, v) => B.healUnit(u, Math.round(v));
  const lowest = l => [...l].sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp)[0];
  const highest = l => [...l].sort((p, q) => q.hp - p.hp)[0];
  const clear = (u, list) => {
    if (B.hasStatus(u, 'trauma') && list.some(s => STATUS_DEFS[s.key]?.cat?.startsWith('debuff'))) return;
    u.statuses = u.statuses.filter(s => !list.includes(s));
  };
  const drop = (u, k) => clear(u, u.statuses.filter(s => s.key === k));
  const passive = (a, t, pct, o = {}) => B.dealDamage(a, t, pct, { ...o, isReactive: true, noCounter: true });
  const COMMON = () => Object.keys(STATUS_DEFS).filter(k => STATUS_DEFS[k].cat === 'buff-common');

  const movable = u => has(u, 'safeguard') ? [] : cat(u, 'buff').filter(s => !['revive_once', 'insurance'].includes(s.key));
  const spread = (from, list, to) => { if (!has(from, 'tragedy')) to.forEach(x => list.filter(s => !['safeguard', 'immunity', 'revive_once', 'insurance'].includes(s.key)).forEach(s => B.addStatus(x, s.key, s.duration, s.stacks))); };
  const FLIP = { offense_down: 'offense_up', defense_down: 'defense_up', slow: 'speed_up', bleed: 'regeneration', stun: 'speed_up' };
  function flip(u, n) {
    if (has(u, 'trauma')) return 0;
    const l = mix(cat(u, 'debuff')).slice(0, n);
    clear(u, l); l.forEach(s => B.addStatus(u, FLIP[s.key] || 'defense_up', Math.max(1, s.duration), s.stacks));
    return l.length;
  }
  function steal(a, enemies, mates) { // 5% HP tiap musuh, dibagikan 150%
    if (has(a, 'tragedy')) return;
    let pool = 0;
    enemies.forEach(e => { const n = Math.max(0, Math.min(Math.round(e.maxHp * .05), e.hp - 1)); e.maxHp -= n; e.hp = Math.min(e.hp - n, e.maxHp); a.maxHp += n; a.hp += n; pool += n; });
    mates.forEach(x => x.hp = Math.min(x.maxHp, x.hp + Math.round(pool * 1.5 / mates.length)));
  }

  const SK = {
    asclepius: [
      (a, t, hit) => { hit(t, 250); curse(a, t, ['defense_down'], 1); },
      (a, t, hit, all, mates) => { [a, ...mates].forEach(x => { const d = mix(cat(x, 'debuff'))[0]; if (d) clear(x, [d]); heal(x, a.maxHp * .15); give(x, ['defense_up'], 2); }); if (all.length) curse(a, mix(all)[0], ['blind'], 1); },
      (a, t, hit, all, mates) => {
        const dead = mix(B.units.filter(u => u.side === a.side && !u.alive && !u.isImpostor && !u.noRevive))[0];
        if (dead) { dead.alive = true; dead.statuses = []; dead.hp = Math.round(dead.maxHp * .5); dead.speedBar = 0; window.playReviveAnim?.(dead); give(dead, ['deathproof'], 3); }
        else { const x = lowest([a, ...mates]); clear(x, cat(x, 'debuff')); give(x, ['deathproof'], 3, 2); heal(x, x.maxHp * .2); }
        const f = [...B.getAllies(a)].filter(x => x !== a && !has(x, 'stun')).sort((p, q) => q.baseSpeed - p.baseSpeed)[0], e = lowest(B.getEnemies(a));
        if (f && e) window.strike(f, e, 1.5);
      }],
    morrigan: [
      (a, t, hit) => { hit(t, 300); give(a, ['regeneration'], 2, 2); },
      (a, t, hit, all, mates) => { const l = [a, ...mates]; l.forEach(x => { B.addBarrier(x, Math.round(x.maxHp * .1)); give(x, ['deflect'], 2, 2); give(x, ['defense_up'], 2); if (x.hero.role === 'Controller') give(x, ['stealth'], 2); }); give(highest(l), ['taunt'], 1); },
      (a, t, hit, all, mates) => { give(a, ['stealth'], 2); give(a, ['deflect'], 2, 2); all.forEach(e => hit(e, 200, { piercing: true })); const l = B.getEnemies(a); steal(a, l, mates); if (l.length) curse(a, lowest(l), ['trauma', 'disrupt'], 1); }],
    skadi: [
      (a, t, hit) => { give(a, ['offense_up'], 1); hit(t, 200); curse(a, t, ['slow'], 1); },
      (a, t, hit, all, mates) => { spread(a, movable(t), [a, ...mates]); hit(t, 350); const x = highest([a, ...mates]); give(x, ['taunt', 'immunity', 'defense_up'], 1); give(x, ['deflect', 'regeneration'], 2, 2); },
      (a, t, hit, all, mates) => { all.forEach(e => { hit(e, 200); hit(e, 100, { piercing: true }); }); [a, ...mates].forEach(x => give(x, ['immunity', 'defense_up'], 2)); const l = B.getEnemies(a); if (l.length) curse(a, mix(l)[0], ['disrupt'], 2); }],
    baldur: [
      (a, t, hit, all, mates) => { hit(t, 300); const x = mix([a, ...mates].filter(u => cat(u, 'debuff').length))[0]; if (x) flip(x, 1); },
      (a, t, hit, all, mates) => { hit(t, 300); curse(a, t, ['tragedy'], 2); const o = mix(all.filter(e => e !== t))[0]; if (o) curse(a, o, ['tragedy'], 2); [a, ...mates].forEach(x => B.addBarrier(x, Math.round(x.maxHp * .2))); },
      (a, t, hit, all, mates) => { [a, ...mates].forEach(x => give(x, ['defense_up', 'immunity'], 2));
        [...mates].sort((p, q) => q.baseSpeed - p.baseSpeed).slice(0, 2).forEach(x => { const e = lowest(B.getEnemies(a)); if (e && !has(x, 'stun')) window.strike(x, e, 1.25); });
        const e = lowest(B.getEnemies(a)); if (e) { const l = movable(e); l.forEach(s => B.addStatus(a, s.key, s.duration, s.stacks)); clear(e, l); } }],
    anansi: [
      (a, t, hit, all, mates) => { hit(t, 200); const e = highest(B.getEnemies(a)), x = lowest([a, ...mates]); if (e && !has(a, 'tragedy')) { const n = Math.max(0, Math.min(Math.round(e.maxHp * .05), e.hp - 1)); e.maxHp -= n; e.hp = Math.min(e.hp - n, e.maxHp); x.maxHp += n; x.hp += n; } },
      (a, t, hit, all, mates) => { spread(a, movable(t), [a, ...mates]); const v = Math.round(t.maxHp * .15); hit(t, 300); [a, ...mates].forEach(x => B.addBarrier(x, v)); },
      (a, t, hit, all, mates) => { [a, ...mates].forEach(x => { const n = flip(x, 3); if (n) heal(x, x.maxHp * .1 * n); }); mix(all).slice(0, 2).forEach(e => curse(a, e, ['corrupt'], 2)); give(a, ['stealth'], 2); }]
  };

  const hitBy = new Set();
  wrap('addStatus', (o, t, k, d, s, src) => {
    const def = STATUS_DEFS[k], ok = o(t, k, d, s, src);
    if (!ok) return ok;
    if (def.cat.startsWith('buff')) B.getEnemies(t).filter(e => is(e, 'anansi')).forEach(n => { const l = B.getAllies(n); o(mix(l)[0], mix(COMMON())[0], 1, 1); });
    else if (src && src.side !== t.side) {
      // Oberon: 1 buff umum per serangan, selama buffnya belum 3
      if (is(t, 'oberon') && !hitBy.has(t)) {
        hitBy.add(t); queueMicrotask(() => hitBy.delete(t));
        if (cat(t, 'buff').length < 3) o(t, mix(COMMON().filter(x => !['safeguard', 'taunt', 'immunity'].includes(x) && !has(t, x)))[0] || 'evade', 2, 1);
      }
      if (is(t, 'anansi') && !has(t, 'trauma')) {
        const x = highest(B.getAllies(t).filter(u => u !== t)), m = mix(cat(t, 'debuff'))[0];
        if (x && m) {
          const before = t.statuses.length;
          clear(t, [m]);
          if (t.statuses.length < before) o(x, m.key, m.duration, m.stacks);
        }
      }
    }
    return ok;
  });
  wrap('dealDamage', (o, a, t, pct, opts) => {
    const out = o(a, t, pct, opts);
    if (is(t, 'morrigan') && low(t, .5) && !t.p50) { t.p50 = true; give(t, ['stealth'], 2); heal(t, (t.maxHp - t.hp) * .3); }
    if (is(t, 'skadi') && low(t, .5) && !t.p50) { t.p50 = true; const x = mix(B.getAllies(t).filter(u => u !== t && movable(u).length))[0]; if (x) spread(x, movable(x), [t]); B.addBarrier(t, Math.round(t.maxHp * .2)); give(t, ['regeneration'], 2, 2); }
    if (t && low(t, .25)) B.getAllies(t).filter(u => u !== t && is(u, 'baldur')).forEach(b => { t.saved ||= 0; if (t.saved < 2) { t.saved++; heal(t, b.maxHp * .1); } });
    if (is(t, 'baldur') && low(t, .3) && !t.p30) { t.p30 = true; B.getEnemies(t).forEach(e => { passive(t, e, 200, { piercing: true }); curse(t, e, ['silent'], 1); }); }
    return out;
  });
  wrap('handleUnitDeath', (o, t, k) => {
    o(t, k);
    if (t.alive) return;
    if (k?.hero.id === 'hades') t.noRevive = true;
    B.getEnemies(t).filter(e => is(e, 'skadi')).forEach(s => { const x = Math.random() < .5 ? s : mix(B.getAllies(s))[0]; x.specEnergy++; x.ultEnergy++; });
  });
  wrap('startUnitTurn', (o, u) => {
    if (u.alive) {
      const l = B.getAllies(u);
      if (is(u, 'asclepius')) { const x = lowest(l.filter(y => has(y, 'heal_block'))); if (x) drop(x, 'heal_block'); B.getEnemies(u).filter(e => low(e, .5)).forEach(e => curse(u, e, ['defense_down'], 1)); }
      if (is(u, 'morrigan')) { const x = lowest(l.filter(y => has(y, 'bleed'))); if (x) drop(x, 'bleed'); }
    }
    return o(u);
  });

  Object.assign(window.SKILLS ||= {}, SK);
  wrap('performSkill', async (o, a, key, t) => {
    const run = SK[a.hero.id]?.[['basic', 'special', 'ultimate'].indexOf(key)];
    if (!run) return o(a, key, t);
    B.log(`${a.hero.name} memakai [${a.hero.skills[key].name}]`, key === 'ultimate');
    if (key === 'ultimate') { SoundEngine.sfxUltimate(); a.ultEnergy = 0; }
    if (key === 'special') { SoundEngine.sfxBuff(); a.specEnergy = 0; }
    const hit = (x, pct, opts) => x.alive && a.alive ? B.dealDamage(a, x, pct, opts) : 0;
    await run(a, t, hit, B.getEnemies(a), B.getAllies(a).filter(x => x !== a));
    await window._afterControllerSkill?.(a, key, t);
    B.renderBoard();
  });
})();

/* Aturan counter / assist / mind control. Muat tepat setelah skills-support.js.
   Efek Basic ikut; serangan lanjutan tidak; mind control hanya efek negatif; tidak memicu counter. */
(() => {
  const B = Battle;
  const wrap = (n, f) => { const o = B[n]; B[n] = function (...a) { return f.call(this, o.bind(this), ...a); }; };
  const mcFor = u => B.forced?.mc && u === B.forced.a;

  window.strike = function (a, t, mult = 1, mc = false) {
    if (!a?.alive || !t?.alive || a === t) return;
    const prev = B.forced, keep = { bar: a.speedBar, max: a.maxHp, hp: a.hp };
    B.forced = { a, mult, mc };
    try {
      const sk = window.SKILLS?.[a.hero.id], run = sk && (sk.basic || sk[0]);
      const hit = (x, pct, opts) => x.alive && a.alive ? B.dealDamage(a, x, pct, opts) : 0;
      if (run) run(a, t, hit, B.getEnemies(a), B.getAllies(a).filter(x => x !== a));
      else hit(t, +(a.hero.skills.basic.desc.match(/(\d+)%/)?.[1] || 200));
      if (mc) { a.speedBar = Math.min(a.speedBar, keep.bar); a.maxHp = Math.min(a.maxHp, keep.max); a.hp = Math.min(a.hp, keep.hp); }
    } finally { B.forced = prev; }
  };

  wrap('addStatus', (o, t, k, ...r) => mcFor(t) && STATUS_DEFS[k].cat.startsWith('buff') ? false : o(t, k, ...r));
  wrap('addBarrier', (o, u, ...r) => mcFor(u) ? undefined : o(u, ...r));
  wrap('healUnit', (o, u, ...r) => mcFor(u) ? undefined : o(u, ...r));

  let counterBy = null;
  wrap('dealDamage', (o, a, t, pct, opts = {}) => {
    if (a === counterBy && opts.isReactive && !opts.noCounter) { counterBy = null; return window.strike(a, t); }
    if (B.forced?.a === a) { pct *= B.forced.mult; opts = { ...opts, noCounter: true }; }
    if (t && B.hasStatus(t, 'counter') && !opts.isReactive && !opts.noCounter) counterBy = t;
    const out = o(a, t, pct, opts);
    if (counterBy === t) counterBy = null;
    return out;
  });
})();