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
  const cleanse = (u, n = 99) => { const bad = cat(u, 'debuff').slice(0, n); u.statuses = u.statuses.filter(s => !bad.includes(s)); };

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
      (a, t, hit) => { hit(t, 300); if (Math.random() < .5) give(a, ['evade'], 2); },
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
