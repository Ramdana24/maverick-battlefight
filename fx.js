/* Efek visual & potongan hero. Muat paling akhir. Logika game tidak diubah. */
(() => {
  const layer = document.body.appendChild(document.createElement('div'));
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:400;overflow:hidden';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .fx{position:absolute;left:0;top:0;white-space:nowrap;font-weight:900;text-shadow:0 2px 4px #000}
    .st-badge.fallback-only{display:inline-flex!important;position:relative;align-items:center;justify-content:center;width:24px;height:24px;margin:1px;border-radius:6px;font-size:14px;opacity:1!important;visibility:visible!important;background:#14532d;border:1.5px solid #4ade80}
    .st-badge.fallback-only[class*=debuff]{background:#7f1d1d;border-color:#f87171}
    .st-badge .st-dur-num{position:absolute;right:-3px;bottom:-4px;font-size:9px;background:#000;color:#fff;border-radius:4px;padding:0 3px}
    svg.hero-sprite-25d{display:block;margin:auto;background:none!important;overflow:hidden}
    .hero-cards-grid svg.hero-sprite-25d{height:96px!important}
  </style>`);

  /* ---------- antrean: efek tampil berurutan, tidak bertumpuk ---------- */
  let cursor = 0;
  const dur = ms => ms / (Battle.speedMult || 1);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function seq(fn, hold = 0, from = cursor) {
    const now = performance.now(), start = Math.max(now, from);
    cursor = Math.max(cursor, start + dur(hold));
    setTimeout(fn, start - now);
    return sleep(cursor - now);
  }

  /* ---------- alat gambar ---------- */
  function pos(u) {
    const r = document.getElementById(`${u.side}-slot-${u.slot}`)?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : null;
  }
  const at = (p, s = 1, rot = 0, dy = 0) => `translate(${p.x}px,${p.y + dy}px) translate(-50%,-50%) scale(${s}) rotate(${rot}deg)`;
  function add(css, frames, ms, html = '', easing = 'ease-out') {
    const e = document.createElement('div');
    e.className = 'fx'; e.style.cssText = css; e.innerHTML = html; layer.appendChild(e);
    e.animate(frames, { duration: dur(ms), easing, fill: 'both' });
    setTimeout(() => e.remove(), dur(ms) + 30);
  }
  const word = (p, text, color, size = 20, ms = 900, dy = -40) => add(`color:${color};font-size:${size}px`,
    [{ transform: at(p, .3, 0, dy), opacity: 0 }, { transform: at(p, 1.25, 0, dy), opacity: 1, offset: .2 },
     { transform: at(p, 1, 0, dy - 10), opacity: 1, offset: .75 }, { transform: at(p, 1, 0, dy - 34), opacity: 0 }], ms, text);
  const ring = (p, color, from = .2, to = 1.7, ms = 600) => add(`width:${p.w}px;height:${p.w}px;border:4px solid ${color};border-radius:50%;box-shadow:0 0 18px ${color},inset 0 0 18px ${color}`,
    [{ transform: at(p, from), opacity: 1 }, { transform: at(p, to), opacity: 0 }], ms);
  const orb = (a, b, color, ms, lift = -50, size = 16) => add(`width:${size}px;height:${size}px;border-radius:50%;background:${color};box-shadow:0 0 14px 6px ${color}`,
    [{ transform: at(a) }, { transform: at({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 1.3, 0, lift) }, { transform: at(b, .7) }], ms, '', 'ease-in-out');
  const stream = (a, b, color, n, ms) => { for (let i = 0; i < n; i++) setTimeout(() => orb(a, b, color, ms, -70 + i * 22, 16 - i), dur(i * 70)); };
  const slash = (p, color, rot) => add(`width:${p.w * 1.4}px;height:7px;border-radius:9px;background:linear-gradient(90deg,transparent,${color},#fff,transparent)`,
    [{ transform: at(p, .1, rot), opacity: 1 }, { transform: at(p, 1.1, rot), opacity: 1, offset: .5 }, { transform: at(p, 1.2, rot), opacity: 0 }], 320);
  const dome = (p, ms, frames) => add(`width:${p.w * 1.15}px;height:${p.h}px;border-radius:46%;border:3px solid #e0f2fe;background:radial-gradient(circle,transparent 45%,rgba(186,230,253,.55));box-shadow:0 0 22px #7dd3fc`, frames, ms);
  const on = (u, f, hold, from) => { const p = pos(u); return p ? seq(() => f(p), hold, from) : Promise.resolve(); };

  /* ---------- teks angka: ikut antrean, tidak saling menimpa ---------- */
  const stack = {};
  Battle.floatText = function (u, text, color = '#fff', cls = '') {
    on(u, p => {
      const n = stack[u.uid] = (stack[u.uid] || 0) + 1;
      setTimeout(() => stack[u.uid]--, dur(600));
      word(p, text, color, /crit/.test(cls) ? 24 : 17, 1100, (n - 1) % 4 * 22 - 20);
    }, 90);
  };

  /* ---------- Barrier: diperoleh, diserap, pecah ---------- */
  window.playBarrierAnim = u => on(u, p => {
    dome(p, 800, [{ transform: at(p, 1.8), opacity: 0 }, { transform: at(p, .95), opacity: 1, offset: .4 }, { transform: at(p, 1.05), opacity: 1, offset: .7 }, { transform: at(p, 1), opacity: 0 }]);
    word(p, '🫧', '#fff', 30);
  }, 350);
  const deal = Battle.dealDamage;
  Battle.dealDamage = function (attacker, target, mult, opts) {
    const before = target?.barrier || 0, t0 = cursor;
    const out = deal.call(this, attacker, target, mult, opts);
    const used = before - (target?.barrier || 0);
    if (used > 0) on(target, p => {
      dome(p, 450, [{ transform: at(p), opacity: 1 }, { transform: at(p, .85), opacity: 1, offset: .3 }, { transform: at(p, 1.05), opacity: 0 }]);
      word(p, `🫧 -${used}`, '#bae6fd', 18, 900, 14);
      if (!target.barrier) {
        for (let i = 0; i < 10; i++) { const g = i * .63, q = { x: p.x + Math.cos(g) * 90, y: p.y + Math.sin(g) * 90 };
          add('width:12px;height:18px;background:#e0f2fe;clip-path:polygon(50% 0,100% 100%,0 70%)', [{ transform: at(p), opacity: 1 }, { transform: at(q, .6, 220), opacity: 0 }], 650); }
        word(p, 'BARRIER PECAH!', '#7dd3fc', 17, 1000, 36);
      }
    }, 200, t0);
    return out;
  };

  /* ---------- Buff / debuff: ikon dan nama terlihat saat diterima ---------- */
  window.playStatusApplyAnim = null;
  const addSt = Battle.addStatus;
  Battle.addStatus = function (target, key, ...rest) {
    const ok = addSt.call(this, target, key, ...rest);
    if (ok) on(target, p => {
      const d = STATUS_DEFS[key], buff = d.cat.startsWith('buff'), c = buff ? '#4ade80' : '#f87171', move = buff ? 40 : -40;
      add(`font-size:34px`, [{ transform: at(p, .4, 0, move), opacity: 0 }, { transform: at(p, 1.3), opacity: 1, offset: .4 }, { transform: at(p, 1), opacity: 1, offset: .7 }, { transform: at(p, .5, 0, -move / 2), opacity: 0 }], 750, StatusArt.ICONS[key] || '•');
      ring(p, c, buff ? .3 : 1.6, buff ? 1.4 : .4, 550);
      word(p, d.name, c, 13, 850, 30);
    }, 230);
    return ok;
  };
  window.playHealAnim = u => on(u, p => { ring(p, '#4ade80'); for (let i = 0; i < 6; i++) word({ ...p, x: p.x + (i - 2.5) * 15 }, '✚', '#86efac', 16, 700 + i * 60, 30 - i % 3 * 16); }, 250);

  /* ---------- Counter ---------- */
  window.playCounterAnim = (def, atk) => {
    const a = pos(atk);
    return on(def, d => {
      add('font-size:54px', [{ transform: at(d, 2.4, -40), opacity: 0 }, { transform: at(d, 1), opacity: 1, offset: .3 }, { transform: at(d, 1), opacity: 1, offset: .75 }, { transform: at(d, 1.3), opacity: 0 }], 650, '🛡️');
      word(d, '↩ COUNTER!', '#fbbf24', 24);
      setTimeout(() => { if (!a) return; orb(d, a, '#fbbf24', 260, -10, 24); setTimeout(() => { slash(a, '#f59e0b', 45); slash(a, '#f59e0b', -45); }, dur(250)); }, dur(330));
    }, 680);
  };

  /* ---------- Mind control ---------- */
  window.playMindControlLightningAnim = (caster, puppet, victim) => {
    const c = pos(caster || Battle.activeUnit), m = pos(puppet), v = pos(victim);
    if (!c || !m || !v) return Promise.resolve();
    return seq(() => {
      stream(c, m, '#c084fc', 6, 420);
      setTimeout(() => {
        add('font-size:60px', [{ transform: at(m, .3, 0), opacity: 0 }, { transform: at(m, 1.2, 360), opacity: 1, offset: .4 }, { transform: at(m, 1, 900), opacity: 0 }], 900, '🌀', 'linear');
        ring(m, '#a855f7', 1.6, .5);
        word(m, 'DIKENDALIKAN', '#d8b4fe', 17);
      }, dur(420));
      setTimeout(() => { stream(m, v, '#e879f9', 3, 300); setTimeout(() => slash(v, '#d946ef', 30), dur(330)); }, dur(950));
    }, 1350);
  };

  /* ---------- Curi HP lalu sebar ---------- */
  window.playHpStealStreamAnim = (thief, victim, amount) => {
    const t = pos(thief), v = pos(victim);
    if (!t || !v) return Promise.resolve();
    return seq(() => {
      ring(v, '#ef4444', 1.5, .3); word(v, `-${amount} HP dicuri`, '#f87171', 18);
      setTimeout(() => stream(v, t, '#f43f5e', 8, 550), dur(200));
      setTimeout(() => { ring(t, '#f43f5e'); word(t, `+${amount} HP`, '#4ade80', 20); }, dur(1000));
    }, 1500);
  };
  window.playHpDistributeAnim = (thief, allies, share) => {
    const t = pos(thief);
    if (!t) return Promise.resolve();
    return seq(() => {
      ring(t, '#4ade80', .3, 2.4, 700);
      allies.forEach(a => { const p = pos(a); if (!p) return; stream(t, p, '#4ade80', 4, 600);
        const blocked = Battle.hasStatus(a, 'heal_block') || Battle.hasStatus(a, 'trauma');
        setTimeout(() => { ring(p, blocked ? '#ef4444' : '#4ade80'); word(p, blocked ? 'Heal Blocked!' : `+${share}`, blocked ? '#f87171' : '#86efac', 18); }, dur(750)); });
    }, 1400);
  };

  /* ---------- Revive once, Deathproof ---------- */
  window.playReviveAnim = u => on(u, p => {
    add('font-size:48px', [{ transform: at(p, 2, 0, -60), opacity: 0 }, { transform: at(p), opacity: 1, offset: .35 }, { transform: at(p), opacity: 1, offset: .7 }, { transform: at(p, .2), opacity: 0 }], 800, '💀');
    setTimeout(() => {
      add(`width:${p.w * .8}px;height:${p.y + p.h / 2}px;background:linear-gradient(90deg,transparent,#fde68a,#fff,#fde68a,transparent)`,
        [{ transform: at({ x: p.x, y: (p.y + p.h / 2) / 2 }, 0.05), opacity: 0 }, { transform: at({ x: p.x, y: (p.y + p.h / 2) / 2 }), opacity: .95, offset: .35 }, { transform: at({ x: p.x, y: (p.y + p.h / 2) / 2 }, 1), opacity: 0 }], 950);
      ring(p, '#fde047', .2, 2.2, 800); word(p, '✝ BANGKIT!', '#fef08a', 26, 1100);
    }, dur(750));
  }, 1700);
  window.playDeathproofAnim = u => on(u, p => { ring(p, '#f87171', 2, .6); word(p, '💀 TAHAN MATI! 1 HP', '#fca5a5', 19); }, 600);

  /* ---------- Multi-hit, area, assist ---------- */
  const fire = window.playFireballHitAnim;
  window.playFireballHitAnim = async (a, t, n, total) => {
    await seq(() => {}, 0); // tunggu efek sebelumnya
    if (fire) await fire(a, t, n, total);
    const p = pos(t); if (!p) return;
    slash(p, '#fb923c', n % 2 ? 35 : -35); ring(p, '#fdba74', .2, 1.1, 350);
    word({ ...p, x: p.x + (t.side === 'enemy' ? -p.w * .6 : p.w * .6) }, `HIT ${n}/${total}`, '#fdba74', 15 + n * 3, 700);
  };
  window.playSplashCrescentAnim = u => on(u, p => { slash(p, '#fde047', 90); ring(p, '#fde047', .3, 1.5, 450); }, 130);
  window.playAllyFlameCommandAnim = (ally, target) => {
    const a = pos(ally), t = pos(target);
    if (!a || !t) return Promise.resolve();
    return seq(() => { ring(a, '#fb923c'); word(a, 'ASSIST!', '#fdba74', 20); setTimeout(() => orb(a, t, '#fb923c', 380, -90, 26), dur(250)); setTimeout(() => slash(t, '#f97316', -25), dur(620)); }, 850);
  };

  /* Giliran berikutnya menunggu semua efek selesai */
  const perform = Battle.performSkill;
  Battle.performSkill = async function (attacker, key, target) {
    const d = (attacker.hero.skills[key].desc || '').toLowerCase();
    if (/kendalikan|adu domba|paksa |perintah.*musuh/.test(d)) {
      const puppets = this.getEnemies(attacker).filter(e => e.uid !== target.uid).slice(0, d.includes('2 musuh') ? 2 : 1);
      await Promise.all(puppets.map(m => window.playMindControlLightningAnim(attacker, m, target)));
    }
    await perform.call(this, attacker, key, target);
    await sleep(Math.max(0, cursor - performance.now()));
  };

  /* ---------- Potongan gambar hero: kotak pas per karakter, tanpa gepeng ---------- */
  const K = 2688 / 658; // koordinat diukur pada pratinjau selebar 658 px
  const GRID = { // [pusatX tiap kolom], atas, tinggi, lebar
    tanker: [[[94, 251, 407, 563], 61, 126, 148], [[94, 251, 407, 563], 219, 127, 148]],
    striker: [[[68, 172, 276, 381, 485, 589], 61, 119, 96], [[119, 224, 328, 433, 538], 219, 119, 96]],
    controller: [[[77, 203, 329, 454, 580], 56, 122, 108], [[77, 203, 329, 454, 580], 210, 126, 108]],
    support: [[[74, 201, 329, 456, 583], 86, 224, 114]]
  };
  const fallback = HeroArt.render;
  HeroArt.render = function (hero) {
    const cfg = this.MAP[hero.id];
    if (!cfg) return fallback.call(this, hero);
    const [sheet, col, row] = cfg, [xs, y, h, w] = GRID[sheet][row];
    return `<svg class="hero-sprite-25d" style="width:auto!important;max-width:100%;aspect-ratio:${w}/${h}" viewBox="${(xs[col] - w / 2) * K} ${y * K} ${w * K} ${h * K}" preserveAspectRatio="xMidYMid meet"><image href="assets/rosters/${sheet}.jpeg" width="2688" height="1512"/></svg>`;
  };

  /* Ikon status: pakai emoji (potongan statuses.jpeg sering meleset) */
  StatusArt.spriteChecked = true; StatusArt.spriteReady = false;
  Draft.render();
})();
