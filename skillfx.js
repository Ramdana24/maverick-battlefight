/* Efek serangan per skill + kecepatan 0.75x default. Muat setelah fx.js. */
(() => {
  const layer = document.body.appendChild(document.createElement('div'));
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:390;overflow:hidden';
  const dur = ms => ms / (Battle.speedMult || 1), sleep = ms => new Promise(r => setTimeout(r, dur(ms)));
  const pos = u => { const r = document.getElementById(`${u.side}-slot-${u.slot}`)?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };
  const at = (x, y, s = 1, r = 0) => `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`;
  function el(css, frames, ms, text = '', delay = 0, easing = 'ease-out') {
    const e = document.createElement('div');
    e.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap;' + css; e.textContent = text; layer.appendChild(e);
    e.animate(frames, { duration: dur(ms), delay: dur(delay), easing, fill: 'both' });
    setTimeout(() => e.remove(), dur(ms + delay) + 40);
  }
  const glow = c => `background:${c};box-shadow:0 0 16px 5px ${c};`;
  const ring = (p, c, delay = 0, to = 1.8) => el(`width:${p.w}px;height:${p.w}px;border-radius:50%;border:5px solid ${c};box-shadow:0 0 20px ${c}`,
    [{ transform: at(p.x, p.y, .2), opacity: 1 }, { transform: at(p.x, p.y, to), opacity: 0 }], 450, '', delay);
  const burst = (p, c, n = 10, delay = 0) => { for (let i = 0; i < n; i++) { const g = i / n * 6.28;
    el(`width:9px;height:9px;border-radius:50%;${glow(c)}`, [{ transform: at(p.x, p.y), opacity: 1 }, { transform: at(p.x + Math.cos(g) * 85, p.y + Math.sin(g) * 85, .3), opacity: 0 }], 450, '', delay); } };
  const emo = (p, t, size, from, delay = 0, ms = 500) => el(`font-size:${size}px;filter:drop-shadow(0 0 10px #fff8)`,
    [{ transform: at(p.x + from[0], p.y + from[1], 1.4, from[2] || 0), opacity: 0 }, { transform: at(p.x, p.y, 1), opacity: 1, offset: .65 }, { transform: at(p.x, p.y, 1.15), opacity: 0 }], ms, t, delay, 'ease-in');
  const line = (p, c, rot, delay = 0, len = 1.5, th = 7) => el(`width:${p.w * len}px;height:${th}px;border-radius:9px;background:linear-gradient(90deg,transparent,${c},#fff,${c},transparent)`,
    [{ transform: at(p.x, p.y, .1, rot), opacity: 1 }, { transform: at(p.x, p.y, 1, rot), opacity: 1, offset: .55 }, { transform: at(p.x, p.y, 1.15, rot), opacity: 0 }], 300, '', delay);
  const fly = (a, b, css, ms, delay = 0, text = '', lift = 0, spin = 0) => { const r = spin ? 0 : Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    el(css, [{ transform: at(a.x, a.y, .5, r), opacity: 1 }, { transform: at((a.x + b.x) / 2, (a.y + b.y) / 2 - lift, 1.1, r + spin / 2), opacity: 1 }, { transform: at(b.x, b.y, 1, r + spin), opacity: 1, offset: .96 }, { transform: at(b.x, b.y, 1, r + spin), opacity: 0 }], ms, text, delay, 'ease-in'); };

  /* bentuk serangan: (asal, target, warna, ikon, besar) => lama sebelum kena (ms) */
  const SHAPE = {
    slash(a, t, c, i, k) { emo(t, i, 34 * k, [-60, -60, -90]); [-40, 40, 0].slice(0, k > 1 ? 3 : 2).forEach((r, n) => line(t, c, r, 280 + n * 90)); return 420; },
    smash(a, t, c, i, k) { emo(t, i, 52 * k, [0, -200], 0, 480); ring(t, c, 320); ring(t, c, 420, 2.6); burst(t, c, 12, 320); return 340; },
    claw(a, t, c, i, k) { [-18, 0, 18].forEach((dx, n) => line({ ...t, x: t.x + dx }, c, 65, n * 70, 1.3 * k, 6)); emo(t, i, 36 * k, [0, -50], 100); burst(t, c, 8, 260); return 320; },
    thrust(a, t, c, i, k) { fly(a, t, `width:${110 * k}px;height:${8 * k}px;border-radius:9px;background:linear-gradient(90deg,transparent,${c},#fff)`, 300); ring(t, c, 290); burst(t, c, 8, 290); return 310; },
    orb(a, t, c, i, k) { [0, 1, 2].slice(0, k > 1 ? 3 : 2).forEach(n => fly(a, t, `width:${24 * k}px;height:${24 * k}px;border-radius:50%;${glow(c)}`, 420, n * 110, '', 90 - n * 80)); ring(t, c, 430); burst(t, c, 10, 450); return 460; },
    arrow(a, t, c, i, k) { [-26, 0, 26].slice(k > 1 ? 0 : 1, k > 1 ? 3 : 2).forEach((dy, n) => fly(a, { ...t, y: t.y + dy }, `width:${70 * k}px;height:5px;background:linear-gradient(90deg,transparent,${c},#fff);filter:drop-shadow(0 0 7px ${c})`, 280, n * 90)); burst(t, c, 8, 300); return 330; },
    throw(a, t, c, i, k) { fly(a, t, `font-size:${38 * k}px;filter:drop-shadow(0 0 12px ${c})`, 480, 0, i, 90, 720); ring(t, c, 470); burst(t, c, 10, 470); return 480; },
    bolt(a, t, c, i, k) { (k > 1 ? [-34, 0, 34] : [0]).forEach((dx, n) => el(`width:26px;height:${t.y + 20}px;background:${c};filter:drop-shadow(0 0 12px ${c});clip-path:polygon(45% 0,75% 0,50% 38%,82% 36%,35% 100%,48% 55%,18% 57%)`,
      [{ transform: at(t.x + dx, t.y / 2), opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: .2, offset: .45 }, { opacity: 1, offset: .65 }, { transform: at(t.x + dx, t.y / 2), opacity: 0 }], 380, '', n * 120)); ring(t, c, 200); burst(t, c, 9, 200); return 300; },
    rain(a, t, c, i, k) { for (let n = 0; n < 7 * k; n++) emo({ ...t, x: t.x + (n * 37 % 90) - 45, y: t.y + (n * 23 % 50) - 20 }, i, 20 + 6 * k, [30, -220], n * 55, 400); ring(t, c, 500); return 480; },
    wave(a, t, c, i, k) { [0, 130, 260].slice(0, k > 1 ? 3 : 2).forEach(d => fly(a, t, `width:${40 * k}px;height:${100 * k}px;border-radius:50%;border-right:8px solid ${c};filter:drop-shadow(0 0 10px ${c})`, 420, d)); emo(t, i, 34 * k, [0, 0], 380); return 500; },
    swirl(a, t, c, i, k) { for (let n = 0; n < 8; n++) { const g = n * .785; el(`font-size:${22 * k}px;filter:drop-shadow(0 0 8px ${c})`, [{ transform: at(t.x + Math.cos(g) * 100, t.y + Math.sin(g) * 100), opacity: 0 }, { transform: at(t.x + Math.cos(g + 2) * 55, t.y + Math.sin(g + 2) * 55), opacity: 1, offset: .5 }, { transform: at(t.x, t.y, .3, 360), opacity: 0 }], 650, i, n * 25); } ring(t, c, 600); return 620; },
    pillar(a, t, c, i, k) { el(`width:${t.w * .9 * k}px;height:${t.y + 60}px;border-radius:40px;background:linear-gradient(90deg,transparent,${c},#fff,${c},transparent)`,
      [{ transform: at(t.x, t.y / 2) + ' scaleX(.05)', opacity: 0 }, { transform: at(t.x, t.y / 2) + ' scaleX(1.1)', opacity: .95, offset: .4 }, { transform: at(t.x, t.y / 2) + ' scaleX(.6)', opacity: 0 }], 750); emo(t, i, 44 * k, [0, 40], 150); burst(t, c, 14, 320); return 420; }
  };

  /* hero: warna, lalu basic / special / ultimate sebagai "bentuk ikon" */
  const R = '#ef4444', O = '#fb923c', Y = '#fde047', G = '#4ade80', C = '#67e8f9', B = '#60a5fa', P = '#c084fc', K = '#f472b6', W = '#f8fafc', S = '#d6b370';
  const FX = {
    kumbakarna:[R,'slash 🪓','smash 👹','slash 🪓'], atlas:[S,'smash 🪨','pillar 🗿','rain ☄️'], geb:[S,'smash 👊','throw 🪨','pillar 🔺'],
    fafnir:[G,'claw 🐲','wave ☠️','wave 🐉'], osiris:[G,'thrust 𓋹','swirl 👻','pillar ⚖️'], ymir:[C,'smash 🧊','pillar ❄️','rain 🧊'],
    ares:[R,'thrust 🗡️','wave 🛡️','slash ⚔️'], gatotkaca:[Y,'smash 👊','pillar 🛡️','smash ☄️'], nyx:[P,'slash 🗡️','swirl 🌫️','slash 🌙'],
    susanoo:[B,'slash 🌪️','bolt ⚡','swirl 🌩️'], heracles:[O,'smash 🦁','wave 🦁','pillar 💪'], camazotz:[R,'claw 🦇','swirl 🦇','claw 🩸'],
    hanxinye:[G,'throw 🎴','throw 🎲','rain 🎰'], tyr:[S,'throw 🪓','slash ⛓️','wave 📢'], cuchulainn:[R,'thrust 🔱','swirl 🩸','thrust 🔱'],
    artemis:[C,'arrow 🌙','rain 💎','arrow 🏹'], fujin:[G,'arrow 🌪️','swirl 🍃','arrow 💨'], agni:[O,'orb 🔥','smash ☀️','pillar 🔥'],
    hades:[P,'thrust 🔱','swirl 💀','wave 👻'], prometheus:[O,'orb 🔥','wave 🔥','pillar 🔥'], raijin:[Y,'bolt ⚡','wave 🥁','bolt ⚡'],
    chronos:[C,'slash ⌛','swirl 🌀','pillar 🕰️'], wukong:[Y,'thrust 🥢','smash ☁️','arrow 👁️'], moros:[P,'smash 🔨','rain ⏳','pillar 🔮'],
    babayaga:[K,'orb 🖋️','thrust 🧵','swirl 🪆'], harpocrates:[W,'thrust 🤫','wave 🔇','pillar 🔒'], oberon:[G,'orb ✨','swirl ✨','rain 🍃'],
    jormungandr:[G,'orb 🐍','claw 🦷','swirl 🐍'], loki:[G,'thrust 🗡️','swirl 🎭','rain 🃏'], asclepius:[G,'thrust 🐍','wave 💚','pillar ⚕️'],
    morrigan:[P,'orb 🏮','swirl 🐦‍⬛','wave 🩸'], skadi:[C,'arrow ❄️','swirl ❄️','rain ❄️'], baldur:[Y,'smash 🔨','pillar ✨','arrow ☀️'],
    anansi:[Y,'thrust 🕸️','swirl 🕸️','wave 🕷️']
  };

  const perform = Battle.performSkill;
  Battle.performSkill = async function (attacker, key, target) {
    const cfg = FX[attacker.hero.id], a = pos(attacker), sk = attacker.hero.skills[key];
    if (cfg && a && pos(target)) {
      const n = { basic: 1, special: 2, ultimate: 3 }[key], color = cfg[0], [shape, icon] = cfg[n].split(' ');
      const k = { 1: 1, 2: 1.3, 3: 1.7 }[n];
      if (n > 1) el(`font:900 ${n > 2 ? 30 : 20}px system-ui;color:${color};text-shadow:0 2px 6px #000`, [{ transform: at(innerWidth / 2, 110, .6), opacity: 0 }, { transform: at(innerWidth / 2, 110), opacity: 1, offset: .2 }, { transform: at(innerWidth / 2, 110), opacity: 1, offset: .8 }, { transform: at(innerWidth / 2, 100), opacity: 0 }], 1100, sk.name);
      if (n > 2) el('width:100vw;height:100vh;background:#000', [{ opacity: 0 }, { opacity: .55, offset: .25 }, { opacity: .55, offset: .75 }, { opacity: 0 }], 1100);
      ring(a, color, 0, 1.4); await sleep(n > 2 ? 450 : 180);
      const all = /semua musuh|seluruh musuh/i.test(sk.desc || '') ? this.getEnemies(attacker) : [target];
      const wait = all.map(u => SHAPE[shape](a, pos(u), color, icon, k));
      await sleep(Math.max(...wait));
    }
    await perform.call(this, attacker, key, target);
  };

  /* Kecepatan 0.75x sebagai default */
  const first = document.querySelector('.speed-btn[data-speed="1"]');
  if (first) {
    first.insertAdjacentHTML('beforebegin', '<button class="speed-btn" data-speed="0.75" onclick="Battle.setSpeed(0.75, this)">0.75x</button>');
    Battle.setSpeed(0.75, first.previousElementSibling);
  } else Battle.speedMult = 0.75;
})();
