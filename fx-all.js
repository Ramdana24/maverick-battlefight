/* Animasi untuk semua perubahan yang belum punya adegan. Muat paling akhir. */
(() => {
  const B = Battle, layer = document.body.appendChild(document.createElement('div'));
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:410;overflow:hidden';
  const dur = ms => ms / (B.speedMult || 1);
  const pos = u => { const r = document.getElementById(`${u.side}-slot-${u.slot}`)?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
  const at = (p, s = 1, dy = 0, rot = 0) => `translate(${p.x}px,${p.y + dy}px) translate(-50%,-50%) rotate(${rot}deg) scale(${s})`;
  function el(css, frames, ms, text = '', delay = 0) {
    const e = document.createElement('div');
    e.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap;font:900 15px system-ui;text-shadow:0 2px 4px #000;' + css; e.textContent = text; layer.appendChild(e);
    e.animate(frames, { duration: dur(ms), delay: dur(delay), fill: 'both', easing: 'ease-out' });
    setTimeout(() => e.remove(), dur(ms + delay) + 60);
  }
  const note = (u, text, color, row = 0) => { const p = pos(u); if (p) el(`color:${color}`, [{ transform: at(p, .5, 20 + row * 18), opacity: 0 }, { transform: at(p, 1.15, 4 + row * 18), opacity: 1, offset: .25 }, { transform: at(p, 1, -30 + row * 18), opacity: 0 }], 1100, text); };
  const orb = (u, v, color, delay = 0) => { const a = pos(u), b = pos(v); if (a && b) el(`width:16px;height:16px;border-radius:50%;background:${color};box-shadow:0 0 14px 6px ${color}`,
    [{ transform: at(a), opacity: 1 }, { transform: at({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 1.4, -70), opacity: 1 }, { transform: at(b, .6), opacity: .2 }], 600, '', delay); };
  const big = (u, icon, color) => { const p = pos(u); if (p) el(`font-size:40px;filter:drop-shadow(0 0 10px ${color})`, [{ transform: at(p, .3), opacity: 0 }, { transform: at(p, 1.3), opacity: 1, offset: .35 }, { transform: at(p, 1, -30), opacity: 0 }], 850, icon); };

  /* Semua serangan di luar tombol skill: counter, assist, balasan pasif, kendali */
  const deal = B.dealDamage;
  B.dealDamage = function (a, t, pct, opts = {}) {
    if (a && t && a !== this.activeUnit && !this.isOver) {
      orb(a, t, a.side === t.side ? '#e879f9' : '#fbbf24');
      const p = pos(t);
      if (p) [35, -35].forEach(r => el('width:110px;height:6px;border-radius:6px;background:linear-gradient(90deg,transparent,#fff,transparent)', [{ transform: at(p, .1, 0, r), opacity: 1 }, { transform: at(p, 1.1, 0, r), opacity: 0 }], 320, '', 420));
    }
    return deal.call(this, a, t, pct, opts);
  };

  /* Efek yang bekerja di awal giliran */
  const turn = B.startUnitTurn;
  B.startUnitTurn = function (u) {
    if (u.alive) [['bleed', '🩸', '#ef4444'], ['regeneration', '💚', '#4ade80'], ['stun', '💫', '#fde047']].forEach(([k, i, c]) => { if (this.hasStatus(u, k)) big(u, i, c); });
    return turn.call(this, u);
  };

  /* Pantau perubahan: dihapus, dibalik, dipindah, disalin, durasi, Barrier, Max HP, energi, Speed Bar, gugur */
  const snap = u => ({ s: new Map(u.statuses.map(x => [x.key, x.duration])), bar: u.barrier || 0, max: u.maxHp, hp: u.hp, sp: u.speedBar, e: u.specEnergy + u.ultEnergy, alive: u.alive });
  let last = new Map();
  setInterval(() => {
    if (!document.getElementById('screen-battle').classList.contains('active')) return;
    const now = (B.units || []).map(u => [u, snap(u)]);
    const moved = now.filter(([u, n]) => last.has(u) && Math.abs(n.sp - last.get(u).sp) >= 5);
    const gone = [], came = [], lose = [], gain = [];
    now.forEach(([u, n]) => {
      const o = last.get(u);
      if (!o) return;
      if (o.alive && !n.alive) return big(u, '💀', '#94a3b8');
      if (!n.alive) return;
      let row = 0;
      o.s.forEach((d, k) => {
        if (!n.s.has(k)) { gone.push([u, k]); note(u, `${StatusArt.ICONS[k] || '•'} ${STATUS_DEFS[k].name} hilang`, '#cbd5e1', row++); }
        else if (n.s.get(k) > d) note(u, `⏳ ${STATUS_DEFS[k].name} +${n.s.get(k) - d}`, '#fbbf24', row++);
        else if (n.s.get(k) < d && u !== B.activeUnit) note(u, `⌛ ${STATUS_DEFS[k].name} -${d - n.s.get(k)}`, '#fb923c', row++);
      });
      n.s.forEach((d, k) => !o.s.has(k) && came.push([u, k]));
      if (o.bar > 0 && !n.bar) big(u, '💥', '#7dd3fc');
      if (n.max < o.max) { lose.push(u); note(u, `Max HP -${o.max - n.max}`, '#f87171', row++); }
      if (n.max > o.max) { gain.push(u); note(u, `Max HP +${n.max - o.max}`, '#4ade80', row++); }
      else if (n.max === o.max && n.hp > o.hp) { big(u, '✚', '#4ade80'); note(u, `+${n.hp - o.hp}`, '#86efac', row++); }
      if (u !== B.activeUnit && n.e !== o.e) note(u, `⚡ Energi ${n.e > o.e ? '+' : ''}${n.e - o.e}`, '#fde047', row++);
      if (moved.length <= 4 && u !== B.activeUnit && Math.abs(n.sp - o.sp) >= 5) note(u, n.sp > o.sp ? '⏩ Speed Bar naik' : '⏪ Speed Bar turun', '#67e8f9', row++);
    });
    gone.forEach(([u, k]) => came.filter(([v, j]) => j === k && v !== u).forEach(([v], i) => orb(u, v, '#c084fc', i * 90)));
    lose.forEach(v => gain.forEach((g, i) => orb(v, g, '#f43f5e', i * 90)));
    last = new Map(now);
  }, 120);
})();
