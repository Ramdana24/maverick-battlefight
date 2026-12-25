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
  const clear = (u, list) => u.statuses = u.statuses.filter(s => !list.includes(s));
  const drop = (u, k) => clear(u, u.statuses.filter(s => s.key === k));
  const passive = (a, t, pct, o = {}) => B.dealDamage(a, t, pct, { ...o, isReactive: true, noCounter: true });
  const COMMON = () => Object.keys(STATUS_DEFS).filter(k => STATUS_DEFS[k].cat === 'buff-common');

  const movable = u => has(u, 'safeguard') ? [] : cat(u, 'buff').filter(s => !['revive_once', 'insurance'].includes(s.key));
  const spread = (from, list, to) => { if (!has(from, 'tragedy')) to.forEach(x => list.filter(s => !['safeguard', 'immunity', 'revive_once', 'insurance'].includes(s.key)).forEach(s => B.addStatus(x, s.key, s.duration, s.stacks))); };
  const FLIP = { offense_down: 'offense_up', defense_down: 'defense_up', slow: 'speed_up', bleed: 'regeneration', stun: 'speed_up' };
  function flip(u, n) {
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
      if (is(t, 'anansi')) { const x = highest(B.getAllies(t).filter(u => u !== t)), m = mix(cat(t, 'debuff'))[0]; if (x && m) { clear(t, [m]); o(x, m.key, m.duration, m.stacks); } }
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
    B.renderBoard();
  });
})();
