/* Animasi pertarungan. Dimuat SETELAH engine.js, tanpa mengubah logika game. */
(() => {
  const RANGED_ROLES = ['Controller', 'Support'];
  const RANGED_IDS = ['artemis'];               // tambah id hero jarak jauh di sini
  const COLOR = { basic: '#e2e8f0', special: '#38bdf8', ultimate: '#fbbf24' };

  const dur = ms => ms / Battle.speedMult;      // ikut tombol 1x / 1.5x / 2x
  const anchorOf = u => document.getElementById(`${u.side}-slot-${u.slot}`);
  const cardOf = u => anchorOf(u)?.querySelector('.unit-card');

  // Jalankan animasi dan tunggu selesai (timeout jaga-jaga jika tab tidak aktif)
  function play(el, frames, ms, opts = {}) {
    if (!el) return Promise.resolve();
    const a = el.animate(frames, { duration: dur(ms), fill: 'forwards', ...opts });
    return Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, dur(ms) + 150))]);
  }

  function center(el, stage) {
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
  }

  async function projectile(from, to, stage, color, size) {
    const p = document.createElement('div');
    p.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;border-radius:50%;z-index:60;pointer-events:none;background:${color};box-shadow:0 0 18px 8px ${color};`;
    stage.appendChild(p);
    const at = (pt, s) => `translate(${pt.x - size / 2}px,${pt.y - size / 2}px) scale(${s})`;
    await play(p, [{ transform: at(from, 0.4) }, { transform: at(to, 1.2) }], 320, { easing: 'cubic-bezier(.5,0,.9,.6)' });
    p.remove();
  }

  const original = Battle.performSkill;

  Battle.performSkill = async function (attacker, skillKey, target) {
    const stage = document.getElementById('battle-stage');
    const card = cardOf(attacker), victim = cardOf(target);
    if (!stage || !card || !victim) return original.call(this, attacker, skillKey, target);

    const home = anchorOf(attacker);
    home.style.position = 'relative';
    home.style.zIndex = 50;
    const color = COLOR[skillKey];
    const ranged = RANGED_ROLES.includes(attacker.hero.role) || RANGED_IDS.includes(attacker.hero.id);
    const a = center(card, stage), b = center(victim, stage);
    const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / dist, uy = (b.y - a.y) / dist;
    const move = (d, s = 1) => `translate(${ux * d}px,${uy * d}px) scale(${s})`;
    let dim;

    // 1. Ultimate: layar menggelap dan karakter membesar
    if (skillKey === 'ultimate') {
      dim = document.createElement('div');
      dim.style.cssText = 'position:absolute;inset:0;background:#000;z-index:4;pointer-events:none;';
      stage.appendChild(dim);
      play(dim, [{ opacity: 0 }, { opacity: 0.6 }], 250);
      home.parentElement.closest('.team-side').style.zIndex = 20;
      victim.closest('.team-side').style.zIndex = 10;
      await play(card, [{ transform: move(0), filter: 'none' }, { transform: move(0, 1.3), filter: `drop-shadow(0 0 16px ${color})` }], 420, { easing: 'ease-out' });
    }
    const teams = [card.closest('.team-side'), victim.closest('.team-side')];
    teams[0].style.zIndex = 20;

    // 2. Ancang-ancang
    await play(card, [{ transform: move(0) }, { transform: move(-18, 0.96) }], 150, { easing: 'ease-out' });

    // 3. Maju (jarak dekat) atau tembak (jarak jauh)
    const reach = Math.max(0, dist - 80);
    if (ranged) {
      play(card, [{ transform: move(-18, 0.96) }, { transform: move(16, 1.06) }], 140);
      await projectile(a, b, stage, color, skillKey === 'ultimate' ? 34 : 20);
    } else {
      await play(card, [{ transform: move(-18, 0.96) }, { transform: move(reach, 1.1) }], 260, { easing: 'cubic-bezier(.6,0,.2,1)' });
    }

    // 4. Kena: damage dan efek muncul tepat di sini
    await original.call(this, attacker, skillKey, target);
    play(victim, [
      { transform: 'translate(0,0)', filter: 'brightness(3)' },
      { transform: `translate(${ux * 20}px,${uy * 20}px) rotate(${ux * 7}deg)`, filter: 'brightness(1.8)', offset: 0.25 },
      { transform: `translate(${-ux * 6}px,0)`, offset: 0.65 },
      { transform: 'translate(0,0)', filter: 'brightness(1)' }
    ], 340, { fill: 'none' });
    const power = { basic: 3, special: 6, ultimate: 12 }[skillKey];
    play(stage, [0, 1, -1, 0.6, -0.4, 0].map(k => ({ transform: `translate(${k * power}px,${-k * power / 2}px)` })), 260, { fill: 'none' });

    // 5. Hit stop, lalu kembali ke posisi
    await new Promise(r => setTimeout(r, dur(skillKey === 'ultimate' ? 220 : 90)));
    await play(card, [
      { transform: ranged ? move(16, 1.06) : move(reach, 1.1), filter: 'none' },
      { transform: move(0), filter: 'none' }
    ], 300, { easing: 'cubic-bezier(.2,.7,.3,1)' });

    if (dim) { await play(dim, [{ opacity: 0.6 }, { opacity: 0 }], 180); dim.remove(); }
    card.getAnimations().forEach(x => x.cancel());
    home.style.zIndex = home.style.position = '';
    teams.forEach(t => t.style.zIndex = '');
  };
})();

// Visual helper untuk skill yang memerintahkan sekutu/musuh menyerang (Assist / Mind Control)
window.playAssistAnim = function (attacker, target, labelText = 'ASSIST!') {
  if (!attacker || !target) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  const aEl = document.getElementById(`${attacker.side}-slot-${attacker.slot}`);
  const tEl = document.getElementById(`${target.side}-slot-${target.slot}`);
  if (!stage || !layer || !aEl || !tEl) return;

  const card = aEl.querySelector('.unit-card');
  if (card) {
    card.classList.remove('assist-active');
    void card.offsetWidth;
    card.classList.add('assist-active');
  }

  const sRect = stage.getBoundingClientRect();
  const aRect = aEl.getBoundingClientRect();
  const tRect = tEl.getBoundingClientRect();
  const x1 = aRect.left - sRect.left + aRect.width / 2;
  const y1 = aRect.top - sRect.top + aRect.height / 2;
  const x2 = tRect.left - sRect.left + tRect.width / 2;
  const y2 = tRect.top - sRect.top + tRect.height / 2;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

  const beam = document.createElement('div');
  beam.className = 'assist-beam-line';
  beam.style.left = `${x1}px`;
  beam.style.top = `${y1}px`;
  beam.style.width = `${dist}px`;
  beam.style.transform = `rotate(${angle}deg)`;
  layer.appendChild(beam);
  setTimeout(() => beam.remove(), 580);

  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(attacker, labelText, '#facc15');
  }
};

// Visual helper untuk serangan berantai (Chain) ke target terdekat
window.playChainAnim = function (fromUnit, toUnit) {
  if (!fromUnit || !toUnit) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  const aEl = document.getElementById(`${fromUnit.side}-slot-${fromUnit.slot}`);
  const tEl = document.getElementById(`${toUnit.side}-slot-${toUnit.slot}`);
  if (!stage || !layer || !aEl || !tEl) return;

  const sRect = stage.getBoundingClientRect();
  const aRect = aEl.getBoundingClientRect();
  const tRect = tEl.getBoundingClientRect();
  const x1 = aRect.left - sRect.left + aRect.width / 2;
  const y1 = aRect.top - sRect.top + aRect.height / 2;
  const x2 = tRect.left - sRect.left + tRect.width / 2;
  const y2 = tRect.top - sRect.top + tRect.height / 2;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

  const arc = document.createElement('div');
  arc.className = 'chain-arc-line';
  arc.style.left = `${x1}px`;
  arc.style.top = `${y1}px`;
  arc.style.width = `${dist}px`;
  arc.style.transform = `rotate(${angle}deg)`;
  layer.appendChild(arc);
  setTimeout(() => arc.remove(), 580);

  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(toUnit, 'CHAIN!', '#38bdf8');
  }
};

// Visual helper untuk efek bulan sabit pada serangan area sekitar (Splash)
window.playSplashCrescentAnim = function (targetUnit) {
  if (!targetUnit) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  const tEl = document.getElementById(`${targetUnit.side}-slot-${targetUnit.slot}`);
  if (!stage || !layer || !tEl) return;

  const sRect = stage.getBoundingClientRect();
  const tRect = tEl.getBoundingClientRect();
  const cx = tRect.left - sRect.left + tRect.width / 2;
  const cy = tRect.top - sRect.top + tRect.height / 2;

  const fx = document.createElement('div');
  fx.className = 'splash-crescent-fx';
  fx.style.left = `${cx}px`;
  fx.style.top = `${cy}px`;
  layer.appendChild(fx);
  setTimeout(() => fx.remove(), 580);
};

// Aliran warna hijau tua saat mencuri HP dari A ke B
window.playHpStealStreamAnim = async function (fromUnit, toUnit, amount = 0) {
  if (!fromUnit || !toUnit) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  const aEl = document.getElementById(`${fromUnit.side}-slot-${fromUnit.slot}`);
  const bEl = document.getElementById(`${toUnit.side}-slot-${toUnit.slot}`);
  if (!stage || !layer || !aEl || !bEl) return;

  const sRect = stage.getBoundingClientRect();
  const aR = aEl.getBoundingClientRect();
  const bR = bEl.getBoundingClientRect();
  const x1 = aR.left - sRect.left + aR.width / 2;
  const y1 = aR.top - sRect.top + aR.height / 2;
  const x2 = bR.left - sRect.left + bR.width / 2;
  const y2 = bR.top - sRect.top + bR.height / 2;
  const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

  const line = document.createElement('div');
  line.className = 'hp-stream-line';
  line.style.left = `${x1}px`;
  line.style.top = `${y1}px`;
  line.style.width = `${dist}px`;
  line.style.transform = `rotate(${angle}deg)`;
  layer.appendChild(line);

  const orb = document.createElement('div');
  orb.className = 'hp-stream-orb';
  layer.appendChild(orb);

  const ms = Math.max(140, 420 / (Battle.speedMult || 1));
  const anim = orb.animate([
    { left: `${x1}px`, top: `${y1}px`, transform: 'translate(-50%,-50%) scale(0.8)' },
    { left: `${x2}px`, top: `${y2}px`, transform: 'translate(-50%,-50%) scale(1.35)' }
  ], { duration: ms, easing: 'cubic-bezier(.35,0,.2,1)', fill: 'forwards' });

  await Promise.race([anim.finished.catch(() => {}), new Promise(r => setTimeout(r, ms + 80))]);
  line.remove();
  orb.remove();

  if (typeof Battle !== 'undefined' && Battle.floatText && amount > 0) {
    Battle.floatText(toUnit, `CURI +${amount} HP`, '#10b981');
  }
};

// Aliran distribusi HP dari B ke semua sekutu
window.playHpDistributeAnim = async function (sourceUnit, allies = [], perAllyAmount = 0) {
  if (!sourceUnit || !Array.isArray(allies) || allies.length === 0) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  const sEl = document.getElementById(`${sourceUnit.side}-slot-${sourceUnit.slot}`);
  if (!stage || !layer || !sEl) return;

  const sRect = stage.getBoundingClientRect();
  const sR = sEl.getBoundingClientRect();
  const x1 = sR.left - sRect.left + sR.width / 2;
  const y1 = sR.top - sRect.top + sR.height / 2;
  const ms = Math.max(140, 380 / (Battle.speedMult || 1));

  const tasks = allies.map(ally => new Promise(resolve => {
    const aEl = document.getElementById(`${ally.side}-slot-${ally.slot}`);
    if (!aEl) return resolve();
    const aR = aEl.getBoundingClientRect();
    const x2 = aR.left - sRect.left + aR.width / 2;
    const y2 = aR.top - sRect.top + aR.height / 2;
    const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
    const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

    const line = document.createElement('div');
    line.className = 'hp-stream-line distribute';
    line.style.left = `${x1}px`;
    line.style.top = `${y1}px`;
    line.style.width = `${dist}px`;
    line.style.transform = `rotate(${angle}deg)`;
    layer.appendChild(line);

    const orb = document.createElement('div');
    orb.className = 'hp-stream-orb';
    layer.appendChild(orb);

    const anim = orb.animate([
      { left: `${x1}px`, top: `${y1}px`, transform: 'translate(-50%,-50%) scale(1.1)' },
      { left: `${x2}px`, top: `${y2}px`, transform: 'translate(-50%,-50%) scale(0.95)' }
    ], { duration: ms, easing: 'ease-out', fill: 'forwards' });

    Promise.race([anim.finished.catch(() => {}), new Promise(r => setTimeout(r, ms + 80))]).then(() => {
      line.remove();
      orb.remove();
      if (typeof Battle !== 'undefined' && Battle.floatText && perAllyAmount > 0) {
        Battle.floatText(ally, `+${perAllyAmount} HP`, '#34d399');
      }
      resolve();
    });
  }));

  await Promise.all(tasks);
};

// Sambaran petir berantai (1 sambaran per target, misal 3 hero = 3 sambaran petir)
window.playLightningStrikeAnim = async function (fromUnit, toUnit) {
  if (!fromUnit || !toUnit) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  const aEl = document.getElementById(`${fromUnit.side}-slot-${fromUnit.slot}`);
  const bEl = document.getElementById(`${toUnit.side}-slot-${toUnit.slot}`);
  if (!stage || !layer || !aEl || !bEl) return;

  const sRect = stage.getBoundingClientRect();
  const aR = aEl.getBoundingClientRect();
  const bR = bEl.getBoundingClientRect();
  const x1 = aR.left - sRect.left + aR.width / 2;
  const y1 = aR.top - sRect.top + aR.height / 2;
  const x2 = bR.left - sRect.left + bR.width / 2;
  const y2 = bR.top - sRect.top + bR.height / 2;

  const mx1 = (x1 + x2) * 0.33 + (Math.random() * 28 - 14);
  const my1 = (y1 + y2) * 0.33 + (Math.random() * 28 - 14);
  const mx2 = (x1 + x2) * 0.66 + (Math.random() * 28 - 14);
  const my2 = (y1 + y2) * 0.66 + (Math.random() * 28 - 14);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'chain-bolt-svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('class', 'chain-bolt-path');
  path.setAttribute('d', `M ${x1} ${y1} L ${mx1} ${my1} L ${mx2} ${my2} L ${x2} ${y2}`);
  svg.appendChild(path);
  layer.appendChild(svg);

  const tCard = bEl.querySelector('.unit-card');
  if (tCard) {
    tCard.animate([
      { filter: 'brightness(2.6)' },
      { filter: 'brightness(1)' }
    ], { duration: Math.max(120, 260 / (Battle.speedMult || 1)) });
  }

  const ms = Math.max(120, 300 / (Battle.speedMult || 1));
  await new Promise(r => setTimeout(r, ms));
  svg.remove();
};

// Efek tebasan 1 jalur ke samping (Row damage)
window.playRowSideSlashAnim = async function (targets = []) {
  if (!Array.isArray(targets) || targets.length === 0) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  if (!stage || !layer) return;

  const sRect = stage.getBoundingClientRect();
  const rects = targets.map(t => document.getElementById(`${t.side}-slot-${t.slot}`)?.getBoundingClientRect()).filter(Boolean);
  if (rects.length === 0) return;

  const minX = Math.min(...rects.map(r => r.left)) - sRect.left;
  const maxX = Math.max(...rects.map(r => r.right)) - sRect.left;
  const avgY = rects.reduce((acc, r) => acc + (r.top + r.height / 2), 0) / rects.length - sRect.top;

  const beam = document.createElement('div');
  beam.className = 'row-slash-beam';
  beam.style.left = `${(minX + maxX) / 2}px`;
  beam.style.top = `${avgY}px`;
  beam.style.width = `${Math.max(120, maxX - minX + 40)}px`;
  layer.appendChild(beam);

  const ms = Math.max(140, 360 / (Battle.speedMult || 1));
  await new Promise(r => setTimeout(r, ms));
  beam.remove();
};

// Semburan api saat memerintahkan sekutu menyerang target utama
window.playAllyFlameCommandAnim = async function (allyUnit, targetUnit, labelText = 'ASSIST!') {
  if (!allyUnit || !targetUnit) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  const aEl = document.getElementById(`${allyUnit.side}-slot-${allyUnit.slot}`);
  const tEl = document.getElementById(`${targetUnit.side}-slot-${targetUnit.slot}`);
  if (!stage || !layer || !aEl || !tEl) return;

  const card = aEl.querySelector('.unit-card');
  if (card) {
    card.classList.remove('assist-active');
    void card.offsetWidth;
    card.classList.add('assist-active');
  }

  const sRect = stage.getBoundingClientRect();
  const aR = aEl.getBoundingClientRect();
  const tR = tEl.getBoundingClientRect();
  const x1 = aR.left - sRect.left + aR.width / 2;
  const y1 = aR.top - sRect.top + aR.height / 2;
  const x2 = tR.left - sRect.left + tR.width / 2;
  const y2 = tR.top - sRect.top + tR.height / 2;
  const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

  const beam = document.createElement('div');
  beam.className = 'ally-flame-beam';
  beam.style.left = `${x1}px`;
  beam.style.top = `${y1}px`;
  beam.style.width = `${dist}px`;
  beam.style.transform = `rotate(${angle}deg)`;
  layer.appendChild(beam);

  const burst = document.createElement('div');
  burst.className = 'ally-flame-burst';
  burst.style.left = `${x2}px`;
  burst.style.top = `${y2}px`;
  layer.appendChild(burst);

  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(allyUnit, labelText, '#fb923c');
  }

  const ms = Math.max(160, 440 / (Battle.speedMult || 1));
  await new Promise(r => setTimeout(r, ms));
  beam.remove();
  burst.remove();
};

// Sambaran petir merah muda berbalut hitam saat musuh dikendalikan menyerang rekannya sendiri
window.playMindControlLightningAnim = async function (controllerUnit, controlledEnemy, allyVictim, labelText = 'CONTROL!') {
  if (!controlledEnemy || !allyVictim) return;
  const stage = document.getElementById('battle-stage');
  const layer = document.getElementById('floating-texts-layer');
  const eEl = document.getElementById(`${controlledEnemy.side}-slot-${controlledEnemy.slot}`);
  const vEl = document.getElementById(`${allyVictim.side}-slot-${allyVictim.slot}`);
  if (!stage || !layer || !eEl || !vEl) return;

  const sRect = stage.getBoundingClientRect();
  const centerOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left - sRect.left + r.width / 2, y: r.top - sRect.top + r.height / 2 };
  };

  const ePt = centerOf(eEl);
  const vPt = centerOf(vEl);
  const pts = [ePt, vPt];

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'control-bolt-svg');

  const buildZigzag = (p1, p2) => {
    const m1x = (p1.x + p2.x) * 0.33 + (Math.random() * 26 - 13);
    const m1y = (p1.y + p2.y) * 0.33 + (Math.random() * 26 - 13);
    const m2x = (p1.x + p2.x) * 0.66 + (Math.random() * 26 - 13);
    const m2y = (p1.y + p2.y) * 0.66 + (Math.random() * 26 - 13);
    return `M ${p1.x} ${p1.y} L ${m1x} ${m1y} L ${m2x} ${m2y} L ${p2.x} ${p2.y}`;
  };

  for (let i = 0; i < pts.length - 1; i++) {
    const d = buildZigzag(pts[i], pts[i + 1]);
    const aura = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    aura.setAttribute('class', 'control-bolt-aura');
    aura.setAttribute('d', d);
    const core = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    core.setAttribute('class', 'control-bolt-core');
    core.setAttribute('d', d);
    svg.appendChild(aura);
    svg.appendChild(core);
  }
  layer.appendChild(svg);

  const eCard = eEl.querySelector('.unit-card');
  const vCard = vEl.querySelector('.unit-card');
  const flashMs = Math.max(160, 380 / (Battle.speedMult || 1));
  if (eCard) eCard.animate([{ filter: 'brightness(0.4) drop-shadow(0 0 12px #ec4899)' }, { filter: 'brightness(1)' }], { duration: flashMs });
  if (vCard) vCard.animate([{ filter: 'brightness(2.2) drop-shadow(0 0 14px #f472b6)' }, { filter: 'brightness(1)' }], { duration: flashMs });

  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(controlledEnemy, labelText, '#f472b6');
  }

  await new Promise(r => setTimeout(r, flashMs + 60));
  svg.remove();
};

function _stageCenterOf(unit) {
  const stage = document.getElementById('battle-stage');
  const el = unit ? document.getElementById(`${unit.side}-slot-${unit.slot}`) : null;
  if (!stage || !el) return null;
  const sRect = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - sRect.left + r.width / 2, y: r.top - sRect.top + r.height / 2, el };
}

window.playCounterAnim = async function (counterUnit, targetUnit) {
  const info = _stageCenterOf(counterUnit);
  if (!info || !info.el) return;
  const card = info.el.querySelector('.unit-card');
  if (card) {
    card.classList.remove('fx-counter');
    void card.offsetWidth;
    card.classList.add('fx-counter');
  }
  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(counterUnit, 'COUNTER!', '#fb923c');
  }
  const ms = Math.max(120, 320 / ((typeof Battle !== 'undefined' && Battle.speedMult) || 1));
  await new Promise(r => setTimeout(r, ms));
  if (card) card.classList.remove('fx-counter');
};

window.playReviveAnim = async function (unit) {
  const layer = document.getElementById('floating-texts-layer');
  const info = _stageCenterOf(unit);
  if (!layer || !info) return;
  const ring = document.createElement('div');
  ring.className = 'fx-revive-ring';
  ring.style.left = `${info.x}px`;
  ring.style.top = `${info.y}px`;
  layer.appendChild(ring);
  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(unit, 'REVIVE!', '#fef08a');
  }
  const ms = Math.max(180, 650 / ((typeof Battle !== 'undefined' && Battle.speedMult) || 1));
  await new Promise(r => setTimeout(r, ms));
  ring.remove();
};

window.playDeathproofAnim = async function (unit) {
  const info = _stageCenterOf(unit);
  if (!info || !info.el) return;
  const card = info.el.querySelector('.unit-card');
  if (card) {
    card.classList.remove('fx-deathproof');
    void card.offsetWidth;
    card.classList.add('fx-deathproof');
  }
  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(unit, 'DEATHPROOF!', '#facc15');
  }
  const ms = Math.max(140, 480 / ((typeof Battle !== 'undefined' && Battle.speedMult) || 1));
  await new Promise(r => setTimeout(r, ms));
  if (card) card.classList.remove('fx-deathproof');
};

window.playHealAnim = function (unit) {
  const layer = document.getElementById('floating-texts-layer');
  const info = _stageCenterOf(unit);
  if (!layer || !info) return;
  const aura = document.createElement('div');
  aura.className = 'fx-heal-aura';
  aura.style.left = `${info.x}px`;
  aura.style.top = `${info.y}px`;
  layer.appendChild(aura);
  setTimeout(() => aura.remove(), 600);
};

window.playBarrierAnim = function (unit) {
  const layer = document.getElementById('floating-texts-layer');
  const info = _stageCenterOf(unit);
  if (!layer || !info) return;
  const dome = document.createElement('div');
  dome.className = 'fx-barrier-dome';
  dome.style.left = `${info.x}px`;
  dome.style.top = `${info.y}px`;
  layer.appendChild(dome);
  setTimeout(() => dome.remove(), 580);
};

window.playStatusApplyAnim = function (unit, isBuff = true) {
  const layer = document.getElementById('floating-texts-layer');
  const info = _stageCenterOf(unit);
  if (!layer || !info) return;
  const ring = document.createElement('div');
  ring.className = 'fx-status-ring';
  ring.style.left = `${info.x}px`;
  ring.style.top = `${info.y}px`;
  ring.style.setProperty('--status-fx-color', isBuff ? '#4ade80' : '#f87171');
  layer.appendChild(ring);
  setTimeout(() => ring.remove(), 500);
};

window.playStunSkipAnim = async function (unit) {
  const info = _stageCenterOf(unit);
  if (!info || !info.el) return;
  const card = info.el.querySelector('.unit-card');
  if (card) {
    card.classList.remove('fx-stun-skip');
    void card.offsetWidth;
    card.classList.add('fx-stun-skip');
  }
  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(unit, 'STUNNED!', '#eab308');
  }
  const ms = Math.max(140, 440 / ((typeof Battle !== 'undefined' && Battle.speedMult) || 1));
  await new Promise(r => setTimeout(r, ms));
  if (card) card.classList.remove('fx-stun-skip');
};

window.playImpostorSpawnAnim = function (unit) {
  const info = _stageCenterOf(unit);
  if (!info || !info.el) return;
  const card = info.el.querySelector('.unit-card');
  if (card) {
    card.classList.remove('fx-impostor-spawn');
    void card.offsetWidth;
    card.classList.add('fx-impostor-spawn');
  }
  if (typeof Battle !== 'undefined' && Battle.floatText) {
    Battle.floatText(unit, 'IMPOSTOR!', '#4ade80');
  }
};

window.playCycleEnergyAnim = function () {
  const layer = document.getElementById('floating-texts-layer');
  if (!layer) return;
  const banner = document.createElement('div');
  banner.className = 'fx-cycle-banner';
  layer.appendChild(banner);
  setTimeout(() => banner.remove(), 750);
};
