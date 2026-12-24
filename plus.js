/* Auto, lewati animasi, tekan lama, cut-in ultimate, MVP, musik & SFX, layar HP. Muat paling akhir. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .px-tip{position:fixed;left:12px;right:12px;bottom:110px;z-index:900;background:#0f172a;color:#f8fafc;border:2px solid #fbbf24;border-radius:10px;padding:12px;font:600 14px/1.5 system-ui;max-width:420px;margin:auto}
    .px-cut{position:fixed;inset:0;z-index:800;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;color:#fff;font-family:system-ui;text-shadow:0 3px 8px #000}
    .px-cut .hero-sprite-25d{height:68vh!important;width:auto!important;max-width:96vw}
    .px-on{background:#f59e0b!important;color:#111!important}
    .status-side [title]{-webkit-touch-callout:none;user-select:none}
    #modal-desc table{width:100%;margin-top:10px;font-size:12px;border-collapse:collapse}#modal-desc td,#modal-desc th{padding:3px 4px;text-align:right}#modal-desc td:first-child,#modal-desc th:first-child{text-align:left}
    @media (max-width:820px){
      .turn-order-sidebar,.battle-log-sidebar,.side-label{display:none!important}
      .battle-main-area{display:flex!important;overflow:hidden}
      .battle-stage{flex:1;width:100%!important;display:flex!important;flex-direction:row!important;justify-content:space-between!important;align-items:center}
      .staggered-board{display:flex!important;padding:0!important;margin:0!important}.board-col{display:flex;flex-direction:column;padding:0!important;margin:0!important;transform:none!important}
      .unit-anchor{transform:none!important;margin:0!important}
      #modal-desc{overflow-x:auto}#modal-desc table{font-size:10px}#modal-desc td,#modal-desc th{padding:2px}
      .battle-topbar{flex-wrap:wrap;gap:4px;padding:4px!important}
      .battle-bottombar{flex-wrap:wrap;justify-content:center;gap:6px;padding:6px!important}
      .battle-stage{padding:2px!important;gap:4px!important;min-width:0}
      .team-side{position:static!important;width:49%!important;max-width:49%!important;min-width:0!important;margin:0!important;padding:0!important;transform:none!important;display:flex;justify-content:center}.unit-anchor{width:auto!important}.staggered-board{gap:3px!important}.board-col{gap:4px!important}
      .unit-card{width:23vw!important;min-width:0!important;padding:3px!important}
      .unit-card .hero-sprite-25d{height:52px!important;width:auto!important;max-width:100%}
      .unit-name,.hp-num{font-size:9px!important}
    }
  </style>`);
  let auto = false, skip = false, actor = null, stats = {};
  const rawTimeout = window.setTimeout.bind(window);
  window.setTimeout = (f, ms, ...a) => rawTimeout(f, skip ? ms / 10 : ms, ...a);
  const rawAnimate = Element.prototype.animate;
  Element.prototype.animate = function (...args) { const x = rawAnimate.apply(this, args); if (skip) x.playbackRate = 10; return x; };

  /* Tombol */
  const bar = document.querySelector('.battle-right-controls');
  const button = (label, fn) => { const b = document.createElement('button'); b.className = 'btn-small'; b.textContent = label; b.onclick = () => b.classList.toggle('px-on', fn()); bar.prepend(b); };
  button('⏩ Lewati animasi', () => skip = !skip);
  button('🤖 Auto', () => auto = !auto);
  setInterval(() => {
    const u = Battle.activeUnit;
    if (!auto || Battle.isBusy || Battle.isOver || !u || u.side !== 'player' || !document.getElementById('modal-overlay').classList.contains('hidden')) return;
    const t = [...Battle.getValidTargets(u)].sort((a, b) => a.hp - b.hp)[0];
    if (!t) return;
    Battle.lockedTargetUid = t.uid;
    const ready = k => u[k === 'ultimate' ? 'ultEnergy' : 'specEnergy'] >= u.hero[k === 'ultimate' ? 'ultCost' : 'specCost'] && !Battle.hasStatus(u, 'ability_block');
    Battle.triggerSkillButton(ready('ultimate') ? 'ultimate' : ready('special') ? 'special' : 'basic');
  }, 500);

  /* Tekan lama ikon status */
  let hold, tip, eat = false;
  document.addEventListener('pointerdown', e => {
    tip?.remove(); eat = false;
    const el = e.target.closest('.status-side [title]');
    if (el) hold = rawTimeout(() => { eat = true; tip = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'px-tip', textContent: el.title })); }, 400);
  }, true);
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => clearTimeout(hold), true));
  document.addEventListener('click', e => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('.status-side')) e.preventDefault(); });

  /* Suara */
  const S = SoundEngine;
  const tone = (f, type, d, v, when = 0, to = f) => {
    const c = S.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
  };
  const sfx = (name) => { if (S.sfxEnabled === false) return; ({
    buff: () => [523, 659, 784].forEach((f, i) => tone(f, 'triangle', .18, .08, i * .06)),
    debuff: () => tone(300, 'sawtooth', .35, .07, 0, 90),
    heal: () => [440, 554, 659, 880].forEach((f, i) => tone(f, 'sine', .3, .08, i * .07)),
    barrier: () => { tone(900, 'sine', .5, .08, 0, 1500); tone(1350, 'sine', .4, .05, .05); },
    block: () => tone(1800, 'square', .12, .05, 0, 600),
    death: () => tone(220, 'sawtooth', .8, .12, 0, 40),
    revive: () => [392, 523, 659, 1047].forEach((f, i) => tone(f, 'triangle', .5, .1, i * .12))
  })[name](); };
  let music;
  const stop = S.stopBgm.bind(S), start = S.startBgm.bind(S);
  S.stopBgm = () => { clearInterval(music); music = null; stop(); };
  S.startBgm = function (mode) {
    S.stopBgm();
    if (mode !== 'battle') return start(mode);
    S.init(); S.isPlayingMusic = true;
    let n = 0; const bass = [73, 73, 87, 73, 98, 73, 87, 65];
    music = setInterval(() => {
      if (S.musicEnabled === false) return;
      tone(bass[(n >> 1) % 8], 'sawtooth', .13, .06);
      if (n % 4 === 0) tone(150, 'sine', .15, .2, 0, 40);
      if (n % 8 === 4) tone(220, 'square', .08, .05, 0, 110);
      tone(7000, 'square', .025, .012);
      if (n % 32 >= 16 && n % 2 === 0) tone([294, 349, 440, 392, 349, 330, 294, 262][(n >> 1) % 8], 'triangle', .2, .05);
      n++;
    }, 145);
  };

  /* Catat kontribusi */
  const st = u => stats[u.uid] ||= { u, dmg: 0, tank: 0, help: 0, ctrl: 0, kill: 0 };
  const wrap = (name, fn) => { const o = Battle[name]; Battle[name] = function (...a) { return fn.call(this, o.bind(this), ...a); }; };
  wrap('dealDamage', (o, a, t, ...r) => {
    if (!t?.alive) return o(a, t, ...r);
    const before = t.hp + (t.barrier || 0), out = o(a, t, ...r), lost = Math.max(0, before - t.hp - (t.barrier || 0));
    st(a).dmg += lost; st(t).tank += lost; if (!t.alive) { st(a).kill++; sfx('death'); }
    return out;
  });
  wrap('healUnit', (o, u, ...r) => { const b = u.hp; o(u, ...r); if (u.hp > b) { st(actor || u).help += u.hp - b; sfx('heal'); } });
  wrap('addBarrier', (o, u, ...r) => { const b = u.barrier || 0; o(u, ...r); if (u.barrier > b) { st(actor || u).help += u.barrier - b; sfx('barrier'); } });
  wrap('addStatus', (o, t, key, d, s, source) => {
    const ok = o(t, key, d, s, source), by = source || actor;
    if (ok) { const buff = STATUS_DEFS[key].cat.startsWith('buff'); if (by) st(by).ctrl++; sfx(buff ? 'buff' : 'debuff'); }
    return ok;
  });
  const revive = window.playReviveAnim; window.playReviveAnim = u => { sfx('revive'); return revive?.(u); };
  const counter = window.playCounterAnim; window.playCounterAnim = (a, b) => { sfx('block'); return counter?.(a, b); };

  /* Cut-in ultimate */
  wrap('performSkill', async (o, attacker, key, target) => {
    actor = attacker;
    if (key === 'ultimate' && !skip) {
      const h = attacker.hero, color = { Tanker: '#1d4ed8', Striker: '#b91c1c', Controller: '#6d28d9', Support: '#15803d' }[h.role];
      const c = document.body.appendChild(document.createElement('div'));
      c.className = 'px-cut'; c.style.background = `linear-gradient(105deg,#020617 15%,${color} 50%,#020617 85%)`;
      c.innerHTML = `${HeroArt.render(h)}<div style="font-size:clamp(22px,5vw,44px);font-weight:900">${h.skills.ultimate.name}</div><b>${h.name}</b>`;
      sfx('revive');
      c.animate([{ transform: 'translateX(100%)' }, { transform: 'none', offset: .18 }, { transform: 'none', offset: .85 }, { transform: 'translateX(-100%)' }], { duration: 1600, fill: 'both' });
      c.firstElementChild.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.12)' }], { duration: 1600, fill: 'both' });
      await new Promise(r => rawTimeout(r, 1600)); c.remove();
    }
    await o(attacker, key, target);
  });

  /* Mulai & hasil */
  wrap('start', (o, ...a) => { stats = {}; actor = null; const r = o(...a); S.startBgm('battle'); return r; });
  wrap('finishMatch', (o, ...a) => {
    o(...a); S.stopBgm();
    const score = x => Math.round(x.dmg + x.tank * .8 + x.help * 1.2 + x.ctrl * 300 + x.kill * 1000);
    const rows = Object.values(stats).filter(x => x.u.side === 'player').sort((p, q) => score(q) - score(p));
    if (!rows.length) return;
    document.getElementById('modal-desc').insertAdjacentHTML('beforeend', `<h3>🏅 MVP: ${rows[0].u.hero.name}</h3><table><tr><th>Hero</th><th>Damage</th><th>Ditahan</th><th>Heal+Barrier</th><th>Efek</th><th>KO</th><th>Poin</th></tr>${rows.map(x => `<tr><td>${x.u.hero.name}</td><td>${x.dmg}</td><td>${x.tank}</td><td>${x.help}</td><td>${x.ctrl}</td><td>${x.kill}</td><td>${score(x)}</td></tr>`).join('')}</table>`);
  });
})();
