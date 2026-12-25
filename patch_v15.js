/* ==========================================================================
   PATCH V3 — SKILL TEXT HIGHLIGHTER & LEFT FULL-ART POPOVER
   ========================================================================== */
const SkillTextFormat = (() => {
  const escapeHtml = (str = '') =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const BUFF_TERMS = [
    'Offense Up', 'Defense Up', 'Speed Up', 'Evade', 'Deflect', 'Regeneration',
    'Counter', 'Taunt', 'Stealth', 'Immunity', 'Safeguard', 'Deathproof',
    'Barrier', 'Precision', 'Insurance', 'Revive Once', 'Assist', 'Heal', 'Pulihkan'
  ];
  const DEBUFF_TERMS = [
    'Trauma', 'Disrupt', 'Defense Down', 'Offense Down', 'Slow', 'Bleed',
    'Ability Block', 'Blind', 'Heal Block', 'Heal Blocked', 'Stun', 'Silent',
    'Corrupt', 'Limited', 'Tragedy'
  ];
  const buildRe = (terms) => {
    const sorted = [...new Set(terms)].sort((a, b) => b.length - a.length);
    return new RegExp(`(?<![\w-])(${sorted.map(escapeRegExp).join('|')})(?![\w-])`, 'gi');
  };
  const debuffRe = buildRe(DEBUFF_TERMS);
  const buffRe = buildRe(BUFF_TERMS);
  const dmgRe = /(\b\d+\s*%\s*(?:Piercing\s+|Crit(?:ical)?\s+)?Damage\b|\b(?:Piercing|Crit(?:ical)?)\s+Damage\b|\bDamage\b|\bLifesteal\b)/gi;

  function highlight(rawText = '') {
    let text = escapeHtml(rawText);
    const tokens = [];
    const stash = (cls, m) => {
      const id = `@@TOK${tokens.length}@@`;
      tokens.push(`<span class="${cls}">${m}</span>`);
      return id;
    };
    text = text.replace(debuffRe, (m) => stash('desc-debuff', m));
    text = text.replace(buffRe, (m) => stash('desc-buff', m));
    text = text.replace(dmgRe, (m) => stash('desc-dmg', m));
    return text.replace(/@@TOK(\d+)@@/g, (_, i) => tokens[Number(i)]);
  }
  return { highlight };
})();

/* ==========================================================================
   MAVERICK BATTLEFIGHT v1.5 — PATCH: ENERGI AWAL, 5 AURA SUPPORT & RENDER
   Muat file ini SETELAH heroes.js, engine.js, dan anim.js di index.html:
     <script src="patch_v15.js"></script>
   ========================================================================== */
(() => {
  // 1. Penyeimbangan Energi Awal 34 Hero (Special siap pakai giliran 1, Ultimate Ronde 2-3)
  if (typeof HERO_DATABASE !== 'undefined') {
    HERO_DATABASE.forEach(h => {
      h.specStart = h.specCost;
      if (h.ultCost >= 5) h.ultStart = h.role === 'Support' ? 2 : 3;
      if (h.id === 'prometheus' && h.skills && h.skills.ultimate) {
        h.skills.ultimate.icon = '🔥';
      }
    });
  }

  // 2. Helper 5 Aura Eksklusif Support (aktif selama Support hidup, hilang jika gugur)
  const hasAliveHero = (side, id) =>
    Battle.units.some(u => u.alive && !u.isImpostor && u.side === side && u.hero.id === id);

  Battle.recalculateSupportAuras = function () {
    this.units.forEach(u => {
      if (!u.alive) return;
      // Anansi: +20% Bonus Max HP ke seluruh sekutu
      if (u._baseMaxHp == null) u._baseMaxHp = u.maxHp;
      // v4.1: hanya tambah/cabut bonus aura, supaya Max HP curian tidak ter-reset
      const aura = hasAliveHero(u.side, 'anansi');
      if (aura !== !!u._aura) {
        const ratio = u.hp / Math.max(1, u.maxHp);
        const bonus = aura ? Math.round(u.maxHp * 0.20) : -u._aura;
        u._aura = aura ? bonus : 0;
        u.maxHp = Math.max(1, u.maxHp + bonus);
        u.hp = Math.max(1, Math.min(u.maxHp, Math.round(u.maxHp * ratio)));
      }
      // Skadi: Mengurangi total Barrier musuh sebesar 35%
      const enemySide = u.side === 'player' ? 'enemy' : 'player';
      if (hasAliveHero(enemySide, 'skadi')) {
        u.barrier = Math.min(u.barrier, Math.round(u.maxHp * 0.50 * 0.65));
      }
    });
  };

  // Baldur: +25% Base Armor ke seluruh sekutu
  const origArmor = Battle.getEffectiveArmor.bind(Battle);
  Battle.getEffectiveArmor = function (u) {
    let arm = origArmor(u);
    if (hasAliveHero(u.side, 'baldur')) {
      arm += Math.round(u.baseArmor * 0.25);
    }
    return arm;
  };

  // Skadi: -35% perolehan Barrier musuh
  const origAddBarrier = Battle.addBarrier.bind(Battle);
  Battle.addBarrier = function (u, amount) {
    const enemySide = u.side === 'player' ? 'enemy' : 'player';
    const scaled = hasAliveHero(enemySide, 'skadi') ? Math.round(amount * 0.65) : amount;
    return origAddBarrier(u, scaled);
  };

  // Morrigan: +10% Crit Chance & +15% Crit Damage ke seluruh sekutu
  const origDealDamage = Battle.dealDamage.bind(Battle);
  Battle.dealDamage = function (attacker, target, multPct, opts = {}) {
    const nextOpts = { ...opts };
    if (attacker && hasAliveHero(attacker.side, 'morrigan')) {
      nextOpts.bonusCrit = (nextOpts.bonusCrit || 0) + 0.10;
      nextOpts.bonusCritDmg = (nextOpts.bonusCritDmg || 0) + 0.15;
    }
    return origDealDamage(attacker, target, multPct, nextOpts);
  };

  // Hitung ulang aura saat start dan saat ada karakter gugur
  const origStart = Battle.start.bind(Battle);
  Battle.start = function (reuseEnemies = false) {
    origStart(reuseEnemies);
    this.recalculateSupportAuras();
    this.renderBoard();
  };

  const origDeath = Battle.handleUnitDeath.bind(Battle);
  Battle.handleUnitDeath = function (target, killer) {
    origDeath(target, killer);
    this.recalculateSupportAuras();
  };

  // Asclepius: Tiap awal giliran sekutu manapun, pulihkan 10% HP yang hilang
  const origStartTurn = Battle.startUnitTurn.bind(Battle);
  Battle.startUnitTurn = async function (unit) {
    this.recalculateSupportAuras();
    if (unit && unit.alive && !unit.isImpostor && hasAliveHero(unit.side, 'asclepius')) {
      const missing = unit.maxHp - unit.hp;
      if (missing > 0) this.healUnit(unit, Math.round(missing * 0.10));
    }
    return origStartTurn(unit);
  };

  // Render bar Shield/Barrier di bawah nama karakter (di atas bar HP) pada renderBoard()
  const origRenderBoard = Battle.renderBoard.bind(Battle);
  Battle.renderBoard = function () {
    origRenderBoard();
    this.units.forEach(u => {
      const anchor = document.getElementById(`${u.side}-slot-${u.slot}`);
      const barsWrap = anchor?.querySelector('.bars-wrap');
      if (!barsWrap) return;
      let shieldTrack = barsWrap.querySelector('.shield-bar-bg');
      if (!shieldTrack) {
        shieldTrack = document.createElement('div');
        shieldTrack.className = 'shield-bar-bg';
        const barEl = document.createElement('div');
        barEl.className = 'barrier-fill';
        shieldTrack.appendChild(barEl);
        barsWrap.insertBefore(shieldTrack, barsWrap.firstChild);
      }
      const barEl = shieldTrack.querySelector('.barrier-fill');
      const bVal = Math.max(0, u.barrier || 0);
      const bPct = Math.min(100, Math.max(0, (bVal / Math.max(1, u.maxHp)) * 100));
      if (barEl) {
        barEl.style.display = 'block';
        if (bVal > 0) {
          barEl.style.width = `${Math.max(6, bPct)}%`;
          barEl.classList.add('has-barrier');
          barEl.classList.remove('no-barrier');
        } else {
          barEl.style.width = '100%';
          barEl.classList.remove('has-barrier');
          barEl.classList.add('no-barrier');
        }
      }
    });
  };
})();

/* ==========================================================================
   PATCH TAMBAHAN: PANEL EFEK KIRI BAWAH, DRAG/SWAP FORMASI, STAT LENGKAP
   ========================================================================== */
(() => {
  const EFFECT_DESCRIPTIONS = {
    barrier: 'Menyerap damage masuk sebelum mengurangi HP utama unit.',
    aura_skadi: 'Aura Support aktif: mengurangi perolehan dan total Barrier musuh sebesar 35%.',
    aura_asclepius: 'Aura Support aktif: di awal giliran sekutu, memulihkan 10% dari HP yang hilang.',
    aura_morrigan: 'Aura Support aktif: menambah +10% Crit Rate dan +15% Crit Damage untuk sekutu.',
    aura_baldur: 'Aura Support aktif: menambah +25% Base Armor untuk seluruh sekutu.',
    aura_anansi: 'Aura Support aktif: menambah +20% Bonus Max HP untuk seluruh sekutu.'
  };

  let activeEffectKey = null;

  const ensureEffectTooltip = () => {
    let tip = document.getElementById('battle-effect-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'battle-effect-tooltip';
      tip.className = 'battle-effect-tooltip hidden';
      document.body.appendChild(tip);
    }
    return tip;
  };

  const hideEffectTooltip = () => {
    activeEffectKey = null;
    const tip = document.getElementById('battle-effect-tooltip');
    if (tip) {
      tip.classList.add('hidden');
      tip.innerHTML = '';
    }
    document.querySelectorAll('#battle-effects-panel .fx-chip.active').forEach(c => c.classList.remove('active'));
  };

  const showEffectTooltip = (chipEl, meta) => {
    const tip = ensureEffectTooltip();
    tip.innerHTML = `
      <div class="battle-effect-tooltip-head">
        <span>${meta.title}</span>
        <span style="display:flex;align-items:center;gap:6px;">
          <span class="battle-effect-tooltip-tag ${meta.kind}">${meta.kind}</span>
          <button type="button" class="battle-effect-tooltip-close" aria-label="Tutup">&times;</button>
        </span>
      </div>
      <div>${meta.desc}</div>
    `;
    tip.querySelector('.battle-effect-tooltip-close').onclick = (e) => {
      e.stopPropagation();
      hideEffectTooltip();
    };
    tip.classList.remove('hidden');
    document.querySelectorAll('#battle-effects-panel .fx-chip.active').forEach(c => c.classList.remove('active'));
    chipEl.classList.add('active');
  };

  if (!window._fxTooltipBound) {
    window._fxTooltipBound = true;
    document.addEventListener('click', (e) => {
      const tip = document.getElementById('battle-effect-tooltip');
      if (!tip || tip.classList.contains('hidden')) return;
      if (e.target.closest('#battle-effect-tooltip') || e.target.closest('#battle-effects-panel .fx-chip')) return;
      hideEffectTooltip();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideEffectTooltip();
    });
  }

  const renderEffectsPanel = (u) => {
    const el = document.getElementById('battle-effects-panel');
    if (!el || !u) return;
    const items = [];
    if (u.barrier > 0) {
      items.push({
        key: 'barrier',
        kind: 'barrier',
        label: `🛡 Barrier ${u.barrier}`,
        title: `Barrier (${u.barrier})`,
        desc: EFFECT_DESCRIPTIONS.barrier
      });
    }
    if (u.hero.id === 'skadi') items.push({ key: 'aura_skadi', kind: 'buff', label: '✨ Aura Skadi (-35% Barrier Musuh)', title: 'Aura Skadi', desc: EFFECT_DESCRIPTIONS.aura_skadi });
    if (u.hero.id === 'asclepius') items.push({ key: 'aura_asclepius', kind: 'buff', label: '✨ Aura Asclepius (+10% Missing HP)', title: 'Aura Asclepius', desc: EFFECT_DESCRIPTIONS.aura_asclepius });
    if (u.hero.id === 'morrigan') items.push({ key: 'aura_morrigan', kind: 'buff', label: '✨ Aura Morrigan (+10% Crit / +15% CritDMG)', title: 'Aura Morrigan', desc: EFFECT_DESCRIPTIONS.aura_morrigan });
    if (u.hero.id === 'baldur') items.push({ key: 'aura_baldur', kind: 'buff', label: '✨ Aura Baldur (+25% Armor)', title: 'Aura Baldur', desc: EFFECT_DESCRIPTIONS.aura_baldur });
    if (u.hero.id === 'anansi') items.push({ key: 'aura_anansi', kind: 'buff', label: '✨ Aura Anansi (+20% Max HP)', title: 'Aura Anansi', desc: EFFECT_DESCRIPTIONS.aura_anansi });

    (u.statuses || []).forEach((s, idx) => {
      const def = typeof STATUS_DEFS !== 'undefined' ? STATUS_DEFS[s.key] : null;
      const isDebuff = def && def.cat && def.cat.includes('debuff');
      const name = def ? def.name : s.key;
      const stacks = s.stacks && s.stacks > 1 ? ` x${s.stacks}` : '';
      const desc = (def && (def.desc || def.description)) || `Efek status ${name} aktif selama ${s.duration} giliran.`;
      items.push({
        key: `status_${s.key}_${idx}`,
        kind: isDebuff ? 'debuff' : 'buff',
        label: `${name}${stacks} (${s.duration}t)`,
        title: `${name}${stacks} • ${s.duration}t`,
        desc
      });
    });

    el.innerHTML = '';
    if (!items.length) {
      hideEffectTooltip();
      el.innerHTML = '<span style="color:#94a3b8;font-size:0.72rem;">Tidak ada efek aktif</span>';
      return;
    }

    let matchedEl = null;
    let matchedMeta = null;
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fx-chip ${item.kind}`;
      btn.textContent = item.label;
      btn.onclick = (e) => {
        e.stopPropagation();
        if (activeEffectKey === item.key) {
          hideEffectTooltip();
        } else {
          activeEffectKey = item.key;
          showEffectTooltip(btn, item);
        }
      };
      el.appendChild(btn);
      if (activeEffectKey === item.key) {
        matchedEl = btn;
        matchedMeta = item;
      }
    });

    if (matchedEl && matchedMeta) {
      showEffectTooltip(matchedEl, matchedMeta);
    }
  };

  if (typeof Battle !== 'undefined' && typeof Battle.renderSkillBar === 'function') {
    const origRenderSkillBar = Battle.renderSkillBar.bind(Battle);
    Battle.renderSkillBar = function (u, isInspectMode = false) {
      origRenderSkillBar(u, isInspectMode);
      renderEffectsPanel(u);
    };
  }

  if (typeof Draft !== 'undefined') {
    let pickedSlot = null;
    const origDraftRender = Draft.render.bind(Draft);
    Draft.render = function () {
      origDraftRender();
      document.querySelectorAll('#screen-draft .slot-card').forEach((el, idx) => {
        el.draggable = Boolean(this.slots[idx]);
        el.classList.toggle('swap-picked', pickedSlot === idx);
        el.ondragstart = e => {
          if (!this.slots[idx]) return;
          e.dataTransfer.setData('text/plain', String(idx));
        };
        el.ondragover = e => e.preventDefault();
        el.ondrop = e => {
          e.preventDefault();
          const from = Number(e.dataTransfer.getData('text/plain'));
          if (Number.isNaN(from) || from === idx) return;
          const tmp = this.slots[from];
          this.slots[from] = this.slots[idx];
          this.slots[idx] = tmp;
          pickedSlot = null;
          SoundEngine.sfxSelect();
          this.render();
        };
        el.onclick = () => {
          if (pickedSlot === null) {
            if (!this.slots[idx]) return;
            pickedSlot = idx;
            this.showStandingPreview(this.slots[idx]);
            this.render();
          } else if (pickedSlot === idx) {
            pickedSlot = null;
            this.render();
          } else {
            const tmp = this.slots[pickedSlot];
            this.slots[pickedSlot] = this.slots[idx];
            this.slots[idx] = tmp;
            pickedSlot = null;
            SoundEngine.sfxSelect();
            this.render();
          }
        };
      });
    };

    let currentPreviewHero = null;
    const roleColors = { Tanker: '#3b82f6', Striker: '#ef4444', Controller: '#a855f7', Support: '#10b981' };

    function closeFullArtPopover() {
      const pop = document.getElementById('hero-fullart-popover');
      if (!pop) return;
      pop.classList.add('hidden');
      pop.setAttribute('aria-hidden', 'true');
      pop.innerHTML = '';
    }

    function openFullArtPopover(hero) {
      const pop = document.getElementById('hero-fullart-popover');
      if (!pop || !hero) return;
      const color = roleColors[hero.role] || '#f59e0b';
      pop.innerHTML = `
        <div class="popover-head">
          <span>PREVIEW FULL ART — ${hero.name.toUpperCase()}</span>
          <button type="button" class="popover-close-btn" aria-label="Tutup">&times;</button>
        </div>
        <div class="popover-art-box">${HeroArt.render(hero)}</div>
        <div class="popover-meta">
          <span class="popover-role-pill" style="background:${color};">${hero.role} &bull; ${hero.origin}</span>
          <div class="popover-sub">${hero.design}</div>
        </div>
      `;
      pop.querySelector('.popover-close-btn').onclick = (e) => {
        e.stopPropagation();
        closeFullArtPopover();
      };
      pop.classList.remove('hidden');
      pop.setAttribute('aria-hidden', 'false');
    }

    if (!window._v3PopoverBound) {
      window._v3PopoverBound = true;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeFullArtPopover();
      });
      document.addEventListener('click', (e) => {
        const pop = document.getElementById('hero-fullart-popover');
        if (!pop || pop.classList.contains('hidden')) return;
        if (e.target.closest('#hero-fullart-popover') || e.target.closest('.hero-loupe-btn')) return;
        closeFullArtPopover();
      });
    }

    const origPreview = Draft.showStandingPreview.bind(Draft);
    Draft.showStandingPreview = function (hero) {
      origPreview(hero);
      currentPreviewHero = hero;
      const box = document.getElementById('hero-standing-showcase');
      if (!box || !hero || !hero.skills) return;

      const wrap = box.querySelector('.standing-figure-wrap');
      if (wrap && !wrap.querySelector('.hero-loupe-btn')) {
        const loupe = document.createElement('button');
        loupe.type = 'button';
        loupe.className = 'hero-loupe-btn';
        loupe.title = 'Lihat gambar penuh (Pop-up di kiri)';
        loupe.innerHTML = '&#128269;';
        loupe.onclick = (e) => {
          e.stopPropagation();
          const pop = document.getElementById('hero-fullart-popover');
          if (pop && !pop.classList.contains('hidden') && pop.dataset.heroId === hero.id) {
            closeFullArtPopover();
          } else {
            if (pop) pop.dataset.heroId = hero.id;
            openFullArtPopover(hero);
          }
        };
        wrap.appendChild(loupe);
      }

      const pop = document.getElementById('hero-fullart-popover');
      if (pop && !pop.classList.contains('hidden')) {
        pop.dataset.heroId = hero.id;
        openFullArtPopover(hero);
      }

      const h = SkillTextFormat.highlight;
      const critBox = document.createElement('div');
      critBox.className = 'hero-crit-spd-box';
      critBox.innerHTML = `<b>Crit Rate:</b> 10% (+PRD) &bull; <b>Crit DMG:</b> 150% &bull; <b>SPD:</b> ${hero.speed}`;
      box.appendChild(critBox);

      const SUPPORT_AURA_INFO = {
        anansi: {
          name: 'Aura Anansi',
          desc: 'Aura Support aktif: menambah +20% Bonus Max HP untuk seluruh sekutu selama Anansi masih hidup.'
        },
        baldur: {
          name: 'Aura Baldur',
          desc: 'Aura Support aktif: menambah +25% Base Armor untuk seluruh sekutu selama Baldur masih hidup.'
        },
        skadi: {
          name: 'Aura Skadi',
          desc: 'Aura Support aktif: mengurangi perolehan dan total Barrier musuh sebesar 35% selama Skadi masih hidup.'
        },
        morrigan: {
          name: 'Aura Morrigan',
          desc: 'Aura Support aktif: menambah +10% Crit Rate dan +15% Crit Damage untuk seluruh sekutu selama Morrigan masih hidup.'
        },
        asclepius: {
          name: 'Aura Asclepius',
          desc: 'Aura Support aktif: di awal giliran sekutu, memulihkan 10% dari HP yang hilang selama Asclepius masih hidup.'
        }
      };

      const auraInfo = hero.role === 'Support' ? SUPPORT_AURA_INFO[hero.id] : null;
      const auraHtml = auraInfo
        ? `<div><span class="skill-label-blue">Aura:</span> ${auraInfo.name} &mdash; ${h(auraInfo.desc)}</div>`
        : '';

      const extra = document.createElement('div');
      extra.className = 'hero-skills-section';
      extra.innerHTML = `
        <div class="hero-skills-heading">Skills</div>
        <div><span class="skill-label-blue">Basic:</span> ${hero.skills.basic.name} &mdash; ${h(hero.skills.basic.desc)}</div>
        <div><span class="skill-label-blue">Special:</span> ${hero.skills.special.name} &mdash; ${h(hero.skills.special.desc)}</div>
        <div><span class="skill-label-blue">Ultimate:</span> ${hero.skills.ultimate.name} &mdash; ${h(hero.skills.ultimate.desc)}</div>
        <div><span class="skill-label-blue">Passive:</span> ${hero.skills.passive.name} &mdash; ${h(hero.skills.passive.desc)}</div>
        ${auraHtml}
      `;
      box.appendChild(extra);
    };
    Draft.render();
  }
})();

/* ==========================================================================
   PATCH UI V6 — REAL-TIME STAT INSPECTOR (REPLACING BATTLE LOG SIDEBAR)
   ========================================================================== */
(() => {
  if (typeof Battle === 'undefined') return;

  const hasStatus = (u, key) =>
    Array.isArray(u.statuses) && u.statuses.some(s => s.key === key && (s.duration == null || s.duration > 0));

  const hasAliveHero = (side, id) =>
    (Battle.units || []).some(u => u.alive && !u.isImpostor && u.side === side && u.hero && u.hero.id === id);

  const fmtDelta = (base, finalVal, suffix = '') => {
    const diff = Math.round(finalVal - base);
    if (diff > 0) {
      return `${base}${suffix} <span class="hsi-delta-pos">(+${diff})</span>`;
    }
    if (diff < 0) {
      return `${base}${suffix} <span class="hsi-delta-neg">(${diff})</span>`;
    }
    return `${base}${suffix}`;
  };

  const computeStats = (u) => {
    const baseHp = u._baseMaxHp != null ? u._baseMaxHp : u.maxHp;
    const hpAura = hasAliveHero(u.side, 'anansi') ? Math.round(baseHp * 0.20) : 0;
    const finalHp = baseHp + hpAura;

    const baseAtk = u.baseAtk != null ? u.baseAtk : (u.hero && u.hero.dmg) || 0;
    let atk = baseAtk;
    const atkMods = [];
    if (hasStatus(u, 'offense_up')) {
      const d = Math.round(atk * 0.50);
      atk += d;
      atkMods.push({ kind: 'buff', text: `Offense Up (+50% / +${d})` });
    }
    if (hasStatus(u, 'offense_down')) {
      const d = Math.round(atk * 0.40);
      atk -= d;
      atkMods.push({ kind: 'debuff', text: `Offense Down (-40% / -${d})` });
    }

    const baseArm = u.baseArmor != null ? u.baseArmor : (u.hero && u.hero.armor) || 0;
    let arm = baseArm;
    const armMods = [];
    if (hasAliveHero(u.side, 'baldur')) {
      const d = Math.round(baseArm * 0.25);
      arm += d;
      armMods.push({ kind: 'aura', text: `Aura Baldur (+25% Armor / +${d})` });
    }
    if (hasStatus(u, 'defense_up')) {
      const d = Math.round(arm * 0.50);
      arm += d;
      armMods.push({ kind: 'buff', text: `Defense Up (+50% / +${d})` });
    }
    if (hasStatus(u, 'defense_down')) {
      const d = Math.round(arm * 0.40);
      arm -= d;
      armMods.push({ kind: 'debuff', text: `Defense Down (-40% / -${d})` });
    }

    const baseSpd = u.baseSpeed != null ? u.baseSpeed : (u.hero && u.hero.speed) || 100;
    let spd = baseSpd;
    const spdMods = [];
    if (hasStatus(u, 'speed_up')) {
      const d = Math.round(spd * 0.25);
      spd += d;
      spdMods.push({ kind: 'buff', text: `Speed Up (+25% / +${d})` });
    }
    if (hasStatus(u, 'slow')) {
      const d = Math.round(spd * 0.25);
      spd -= d;
      spdMods.push({ kind: 'debuff', text: `Slow (-25% / -${d})` });
    }

    const baseCrit = 10;
    const prd = (u.prdMisses || 0) * 4;
    const auraCrit = hasAliveHero(u.side, 'morrigan') ? 10 : 0;
    const prec = hasStatus(u, 'precision') ? 25 : 0;
    const critRate = Math.min(100, baseCrit + prd + auraCrit + prec);

    const baseCritDmg = 150;
    const auraCritDmg = hasAliveHero(u.side, 'morrigan') ? 15 : 0;
    const critDmg = baseCritDmg + auraCritDmg;

    const foc = u.baseFocus != null ? u.baseFocus : (u.hero && u.hero.focus) || 0;
    const res = u.baseRes != null ? u.baseRes : (u.hero && u.hero.res) || 0;

    return {
      baseHp, hpAura, finalHp,
      baseAtk, atk, atkMods,
      baseArm, arm, armMods,
      baseSpd, spd, spdMods,
      baseCrit, prd, auraCrit, prec, critRate,
      baseCritDmg, auraCritDmg, critDmg,
      foc, res
    };
  };

  let inspectedUnitRef = null;

  const ensureSidebarUI = () => {
    const sidebar = document.querySelector('.battle-log-sidebar');
    if (!sidebar) return null;
    const titleEl = sidebar.querySelector('.turn-sidebar-title');
    if (titleEl) titleEl.textContent = 'STATISTIK HERO';

    const logList = document.getElementById('battle-log-list');
    if (logList) logList.classList.add('hidden');

    let panel = document.getElementById('hero-stat-inspector');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'hero-stat-inspector';
      panel.className = 'hero-stat-inspector';
      sidebar.appendChild(panel);
    }
    return panel;
  };

  const renderHeroStatInspector = (unit) => {
    const panel = ensureSidebarUI();
    if (!panel) return;

    const targetUnit =
      (unit && unit.alive ? unit : null) ||
      (inspectedUnitRef && inspectedUnitRef.alive ? inspectedUnitRef : null) ||
      (Battle.activeUnit && Battle.activeUnit.alive ? Battle.activeUnit : null) ||
      (Battle.units || []).find(u => u.alive);

    if (!targetUnit) {
      panel.innerHTML = '<div style="color:#94a3b8;">Belum ada hero aktif.</div>';
      return;
    }

    inspectedUnitRef = targetUnit;
    const s = computeStats(targetUnit);
    const sideLabel = targetUnit.side === 'player' ? 'Tim Kita' : 'Tim Musuh';
    const roleLabel = (targetUnit.hero && targetUnit.hero.role) || '-';

    const modChips = [];
    if (s.hpAura > 0) modChips.push(`<div class="hsi-mod-chip aura">Aura Anansi: +${s.hpAura} Max HP</div>`);
    s.atkMods.forEach(m => modChips.push(`<div class="hsi-mod-chip ${m.kind}">${m.text}</div>`));
    s.armMods.forEach(m => modChips.push(`<div class="hsi-mod-chip ${m.kind}">${m.text}</div>`));
    s.spdMods.forEach(m => modChips.push(`<div class="hsi-mod-chip ${m.kind}">${m.text}</div>`));
    if (s.auraCrit > 0) modChips.push(`<div class="hsi-mod-chip aura">Aura Morrigan: +${s.auraCrit}% Crit Rate, +${s.auraCritDmg}% Crit DMG</div>`);
    if (s.prec > 0) modChips.push(`<div class="hsi-mod-chip buff">Precision: +${s.prec}% Crit Rate</div>`);
    if (targetUnit.barrier > 0) modChips.push(`<div class="hsi-mod-chip aura">Barrier Aktif: ${targetUnit.barrier}</div>`);

    panel.innerHTML = `
      <div class="hsi-header">
        <div class="hsi-hero-name">${targetUnit.hero.name} :</div>
        <div class="hsi-hero-meta">${sideLabel} &bull; ${roleLabel} &bull; HP ${Math.max(0, Math.round(targetUnit.hp))}/${s.finalHp}</div>
      </div>

      <div class="hsi-section-title">Statistik Dasar &amp; Real-Time</div>
      <div class="hsi-row"><span class="hsi-label">Shield</span><span class="hsi-val" style="color:#38bdf8;font-weight:800;">${Math.max(0, Math.round(targetUnit.barrier || 0))}</span></div>
      <div class="hsi-row"><span class="hsi-label">Max HP</span><span class="hsi-val">${fmtDelta(s.baseHp, s.finalHp)}</span></div>
      <div class="hsi-row"><span class="hsi-label">ATK</span><span class="hsi-val">${fmtDelta(s.baseAtk, s.atk)}</span></div>
      <div class="hsi-row"><span class="hsi-label">Armor</span><span class="hsi-val">${fmtDelta(s.baseArm, s.arm)}</span></div>
      <div class="hsi-row"><span class="hsi-label">Speed</span><span class="hsi-val">${fmtDelta(s.baseSpd, s.spd)}</span></div>
      <div class="hsi-row"><span class="hsi-label">Crit Rate</span><span class="hsi-val">${s.baseCrit}%${s.prd ? ` + PRD ${s.prd}%` : ''}${s.auraCrit ? ` <span class="hsi-delta-pos">(+${s.auraCrit}%)</span>` : ''}${s.prec ? ` <span class="hsi-delta-pos">(+${s.prec}%)</span>` : ''} = <b>${s.critRate}%</b></span></div>
      <div class="hsi-row"><span class="hsi-label">Crit DMG</span><span class="hsi-val">${s.baseCritDmg}%${s.auraCritDmg ? ` <span class="hsi-delta-pos">(+${s.auraCritDmg}%)</span>` : ''}</span></div>
      <div class="hsi-row"><span class="hsi-label">Focus / Res</span><span class="hsi-val">${s.foc} / ${s.res}</span></div>

      <div class="hsi-section-title">Manipulasi / Efek Aktif</div>
      <div class="hsi-mods">
        ${modChips.length ? modChips.join('') : '<div style="color:#94a3b8;font-size:0.7rem;">Tidak ada manipulasi statistik aktif.</div>'}
      </div>
    `;
  };

  if (typeof Battle.renderSkillBar === 'function') {
    const origSkillBar = Battle.renderSkillBar.bind(Battle);
    Battle.renderSkillBar = function (u, isInspectMode = false) {
      origSkillBar(u, isInspectMode);
      renderHeroStatInspector(u);
    };
  }

  const origBoard = Battle.renderBoard.bind(Battle);
  Battle.renderBoard = function () {
    origBoard();
    (this.units || []).forEach(u => {
      const anchor = document.getElementById(`${u.side}-slot-${u.slot}`);
      const card = anchor && anchor.querySelector('.unit-card');
      if (!card) return;
      card.addEventListener('click', () => {
        inspectedUnitRef = u;
        renderHeroStatInspector(u);
      }, { passive: true });
    });
    renderHeroStatInspector(this.activeUnit || inspectedUnitRef);
  };

  if (typeof Battle.start === 'function') {
    const origStart = Battle.start.bind(Battle);
    Battle.start = function (reuseEnemies = false) {
      inspectedUnitRef = null;
      const res = origStart(reuseEnemies);
      renderHeroStatInspector(this.activeUnit);
      return res;
    };
  }
})();

/* ==========================================================================
   PATCH UI V13 — RENDER TAUNT (LEFT) & STEALTH (RIGHT) BADGES
   ========================================================================== */
(() => {
  if (typeof Battle === 'undefined' || typeof Battle.renderBoard !== 'function') return;

  const origRenderBoardV13 = Battle.renderBoard.bind(Battle);
  Battle.renderBoard = function () {
    origRenderBoardV13();
    (this.units || []).forEach(u => {
      if (!u.alive) return;
      const anchor = document.getElementById(`${u.side}-slot-${u.slot}`);
      const card = anchor && anchor.querySelector('.unit-card');
      if (!card) return;

      // Clean old side badges if re-rendered
      card.querySelectorAll('.unit-side-badge').forEach(el => el.remove());

      const isTaunt = typeof this.hasStatus === 'function' && this.hasStatus(u, 'taunt');
      const isStealth = typeof this.hasStatus === 'function' && this.hasStatus(u, 'stealth');

      if (isTaunt) {
        const badge = document.createElement('div');
        badge.className = 'unit-side-badge taunt-left';
        badge.title = 'TAUNT: Wajib ditargetkan terlebih dahulu!';
        badge.innerHTML = '🛡️';
        card.appendChild(badge);
      }

      if (isStealth) {
        const badge = document.createElement('div');
        badge.className = 'unit-side-badge stealth-right';
        badge.title = 'STEALTH: Tidak dapat ditargetkan!';
        badge.innerHTML = '<span class="eye-slash">👁️</span>';
        card.appendChild(badge);
      }
    });
  };
})();

/* ==========================================================================
   PATCH UI V14 — COMBAT CALLOUTS (DEFLECT / MISS / EVADE) & ADVANCED HP BAR
   ========================================================================== */
(() => {
  if (typeof Battle === 'undefined') return;

  // 1. Auto-style floating text for Deflect, Miss, Evade (like Critical)
  if (typeof Battle.floatText === 'function') {
    const origFloatTextV14 = Battle.floatText.bind(Battle);
    Battle.floatText = function (target, text, color, extraClass = '') {
      const upper = String(text || '').toUpperCase();
      let cls = extraClass;
      if (!cls) {
        if (upper.includes('DEFLECT')) cls = 'callout-deflect';
        else if (upper.includes('EVADE')) cls = 'callout-evade';
        else if (upper.includes('MISS')) cls = 'callout-miss';
      }
      return origFloatTextV14(target, text, color, cls);
    };
  }

  // 2. Advanced HP Bar: Deathproof (Yellow tip), Reduced Max HP (Dark red), Stolen HP (Purple right tip)
  const renderAdvancedHpBar = (u) => {
    const anchor = document.getElementById(`${u.side}-slot-${u.slot}`);
    const card = anchor && anchor.querySelector('.unit-card');
    const hpBg = anchor && anchor.querySelector('.bars-wrap .bar-bg');
    if (!card || !hpBg) return;

    const baseMax = Math.max(1, u._baseMaxHp != null ? u._baseMaxHp : (u.maxHp || 1));
    const currentMax = Math.max(1, u.maxHp || 1);
    const stolen = Math.max(0, Math.round(u.stolenHpBonus || 0));
    const reducedMax = Math.max(0, baseMax - currentMax);
    const totalScale = Math.max(1, Math.max(baseMax, currentMax) + stolen); // v4.1: Max HP bisa melebihi nilai awal

    const hpPct = Math.min(100, Math.max(0, (Math.max(0, u.hp) / totalScale) * 100));
    const stolenPct = Math.min(100 - hpPct, Math.max(0, (stolen / totalScale) * 100));
    const reducedPct = Math.min(100 - hpPct - stolenPct, Math.max(0, (reducedMax / totalScale) * 100));

    let row = hpBg.querySelector('.hp-bar-row');
    if (!row) {
      row = document.createElement('div');
      row.className = 'hp-bar-row';
      hpBg.innerHTML = '';
      hpBg.appendChild(row);
    }

    row.innerHTML = `
      <div class="hp-main-fill" style="width:${hpPct}%;"></div>
      ${stolenPct > 0 ? `<div class="hp-stolen-fill" style="width:${stolenPct}%;"></div>` : ''}
      ${reducedPct > 0 ? `<div class="hp-reduced-fill" style="width:${reducedPct}%;"></div>` : ''}
    `;

    // Deathproof yellow tip at the right end of HP bar
    const hasDeathproof = typeof Battle.hasStatus === 'function' && Battle.hasStatus(u, 'deathproof');
    card.classList.toggle('has-deathproof', Boolean(hasDeathproof));
    let cap = hpBg.querySelector('.hp-deathproof-cap');
    if (hasDeathproof) {
      if (!cap) {
        cap = document.createElement('div');
        cap.className = 'hp-deathproof-cap';
        hpBg.appendChild(cap);
      }
    } else if (cap) {
      cap.remove();
    }

    // Update HP numeric text to reflect stolen HP in purple if present
    const hpNum = anchor.querySelector('.hp-num');
    if (hpNum && stolen > 0) {
      hpNum.innerHTML = `${Math.max(0, Math.round(u.hp))}/${currentMax} <span style="color:#c084fc;font-weight:900;">+${stolen}</span>`;
    }
  };

  if (typeof Battle.renderBoard === 'function') {
    const origRenderBoardV14 = Battle.renderBoard.bind(Battle);
    Battle.renderBoard = function () {
      origRenderBoardV14();
      (this.units || []).forEach(u => {
        if (!u.alive) return;
        renderAdvancedHpBar(u);
      });
    };
  }
})();

