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
  const clear = (u, list) => u.statuses = u.statuses.filter(s => !list.includes(s));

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
    const evades = B.getStatusStacks(t, 'evade');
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
    if (is(t, 'harpocrates') && low(t, .5) && !t.p50 && cat(t, 'debuff').length) {
      t.p50 = true; const l = B.getAllies(t).filter(x => x !== t), to = l.find(x => x.hero.role === 'Tanker') || top(l, x => x.hp);
      if (to) { const bad = cat(t, 'debuff'); bad.forEach(s => B.addStatus(to, s.key, s.duration, s.stacks)); clear(t, bad); }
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
    if (key === 'basic' && !assisting) { const c = B.getAllies(a).find(x => x !== a && is(x, 'chronos')); if (c && Math.random() < .6) await assist(c, t); }
    if (key !== 'basic') {
      B.getAllies(a).filter(x => x !== a && is(x, 'raijin')).forEach(r => { const l = B.getEnemies(r); if (l.length) passive(r, mix(l)[0], 150, { piercing: true }); });
      if (is(a, 'moros') && Math.random() < .5) { const l = B.getEnemies(a); if (l.length) curse(a, mix(l)[0], ['stun'], 1); }
    }
    B.renderBoard();
  });
})();
