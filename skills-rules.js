/* Aturan counter / assist / mind control. Muat tepat setelah skills-controller.js.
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
