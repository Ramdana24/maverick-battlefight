/* ==========================================================================
   MAVERICK BATTLEFIGHT v4.0 — CORE COMBAT & UI ENGINE
   Created & Designed by Ramdana Damarjati
   ========================================================================== */
const HeroArt = {
  // Koordinat grid otomatis (sheet, kolom ke-x dari 0, baris ke-y dari 0, totalKolom, totalBaris)
  MAP: {
    // TANKER (2 baris x 4 kolom)
    kumbakarna: ['tanker', 0, 0, 4, 2], atlas: ['tanker', 1, 0, 4, 2], geb: ['tanker', 2, 0, 4, 2], fafnir: ['tanker', 3, 0, 4, 2],
    osiris:     ['tanker', 0, 1, 4, 2], ymir:  ['tanker', 1, 1, 4, 2], ares: ['tanker', 2, 1, 4, 2], gatotkaca: ['tanker', 3, 1, 4, 2],

    // STRIKER (Baris 1: 6 kolom | Baris 2: 5 kolom)
    nyx:        ['striker', 0, 0, 6, 2], susanoo: ['striker', 1, 0, 6, 2], heracles: ['striker', 2, 0, 6, 2],
    camazotz:   ['striker', 3, 0, 6, 2], hanxinye:['striker', 4, 0, 6, 2], tyr:      ['striker', 5, 0, 6, 2],
    cuchulainn: ['striker', 0, 1, 5, 2], artemis: ['striker', 1, 1, 5, 2], fujin:    ['striker', 2, 1, 5, 2],
    agni:       ['striker', 3, 1, 5, 2], hades:   ['striker', 4, 1, 5, 2],

    // CONTROLLER (2 baris x 5 kolom)
    prometheus: ['controller', 0, 0, 5, 2], raijin:      ['controller', 1, 0, 5, 2], chronos: ['controller', 2, 0, 5, 2], wukong: ['controller', 3, 0, 5, 2], moros: ['controller', 4, 0, 5, 2],
    babayaga:   ['controller', 0, 1, 5, 2], harpocrates: ['controller', 1, 1, 5, 2], oberon:  ['controller', 2, 1, 5, 2], jormungandr: ['controller', 3, 1, 5, 2], loki: ['controller', 4, 1, 5, 2],

    // SUPPORT (1 baris x 5 kolom)
    asclepius:  ['support', 0, 0, 5, 1], morrigan: ['support', 1, 0, 5, 1], skadi: ['support', 2, 0, 5, 1], baldur: ['support', 3, 0, 5, 1], anansi: ['support', 4, 0, 5, 1]
  },

  CUSTOM_POS: {
    // Striker baris 2 (5 kolom)
    cuchulainn: [6, 86, 560, 228],
    artemis:    [28, 86, 560, 228],
    fujin:      [50, 86, 560, 228],
    agni:       [72, 86, 560, 228],
    hades:      [94, 86, 560, 228],
    // Striker baris 1 (6 kolom) - geser background-position agar pas di tengah tiap kartu
    nyx:        [0, 14, 670, 228],
    susanoo:    [19.5, 14, 670, 228],
    heracles:   [39.5, 14, 670, 228],
    camazotz:   [59.5, 14, 670, 228],
    hanxinye:   [79.5, 14, 670, 228],
    tyr:        [100, 14, 670, 228]
  },

  render(hero) {
    const cfg = this.MAP[hero.id];
    if (!cfg) return hero.sprite;
    const [sheet, col, row, cols, rows] = cfg;
    const custom = this.CUSTOM_POS[hero.id];
    let xPct, yPct, bgSizeX, bgSizeY;
    if (custom) {
      [xPct, yPct, bgSizeX, bgSizeY] = custom;
    } else {
      xPct = cols > 1 ? (col / (cols - 1)) * 100 : 50;
      yPct = rows === 1 ? 50 : (row === 0 ? 24 : 80);
      bgSizeX = cols * 106;
      bgSizeY = rows === 1 ? 122 : rows * 118;
    }
    return `<span class="hero-sprite-25d" data-hero-id="${hero.id}" style="background-image:url('assets/rosters/${sheet}.jpeg');background-size:${bgSizeX}% ${bgSizeY}%;background-position:${xPct}% ${yPct}%;"></span>`;
  }
};

const StatusArt = {
  spriteReady: false,
  spriteChecked: false,

  ensureSpriteProbe() {
    if (this.spriteChecked || typeof Image === 'undefined') return;
    this.spriteChecked = true;
    const probe = new Image();
    probe.onload = () => {
      this.spriteReady = true;
      if (typeof Battle !== 'undefined' && Battle.units && Battle.units.length) {
        Battle.renderBoard();
      }
    };
    probe.onerror = () => {
      this.spriteReady = false;
    };
    probe.src = 'assets/statuses.jpeg';
  },

  // Koordinat persis (x%, y%, bgSizeX%, bgSizeY%) pada assets/statuses.jpeg
  COORDS: {
    // 1. Efek Positif Umum (Hijau Pill)
    offense_up:   [10.2, 18.5, 1180, 920], defense_up:   [22.4, 18.5, 1180, 920], speed_up:     [34.6, 18.5, 1180, 920], evade:        [46.8, 18.5, 1180, 920],
    deflect:      [59.0, 18.5, 1180, 920], regeneration: [71.2, 18.5, 1180, 920], counter:      [83.4, 18.5, 1180, 920], taunt:        [95.6, 18.5, 1180, 920],
    stealth:      [10.2, 34.2, 1180, 920], immunity:     [22.4, 34.2, 1180, 920], safeguard:    [34.6, 34.2, 1180, 920], deathproof:   [46.8, 34.2, 1180, 920],

    // 2. Efek Positif Spesial (Biru Heksagonal)
    barrier:      [8.8,  60.5, 1220, 740], precision:    [21.6, 60.5, 1220, 740],
    insurance:    [8.8,  84.5, 1220, 740], revive_once:  [21.6, 84.5, 1220, 740],

    // 3. Efek Negatif Umum (Merah Pill)
    trauma:       [36.5, 57.5, 1250, 940], disrupt:      [48.5, 57.5, 1250, 940], defense_down: [60.5, 57.5, 1250, 940],
    offense_down: [72.5, 57.5, 1250, 940], slow:         [84.5, 57.5, 1250, 940], bleed:        [96.5, 57.5, 1250, 940],
    ability_block:[36.5, 72.5, 1250, 940], blind:        [48.5, 72.5, 1250, 940], heal_block:   [60.5, 72.5, 1250, 940],
    stun:         [72.5, 72.5, 1250, 940], silent:       [84.5, 72.5, 1250, 940],

    // 4. Efek Negatif Spesial (Kuning Heksagonal)
    corrupt:      [60.8, 91.5, 1320, 780], limited:      [74.2, 91.5, 1320, 780], tragedy:      [87.6, 91.5, 1320, 780]
  },

  ICONS: {
    offense_up: '⚔️', defense_up: '🛡️', speed_up: '💨', evade: '👻',
    deflect: '🔄', regeneration: '💚', counter: '↩️', taunt: '🎯',
    stealth: '👁️', immunity: '✨', safeguard: '🔒', deathproof: '💀',
    barrier: '🫧', precision: '🎯', insurance: '🛡️', revive_once: '✝️',
    trauma: '💔', disrupt: '🚫', defense_down: '🔻', offense_down: '⬇️',
    slow: '🐌', bleed: '🩸', ability_block: '🔇', blind: '🙈',
    heal_block: '⛔', stun: '💫', silent: '🤫',
    corrupt: '☠️', limited: '⏳', tragedy: '🥀'
  },

  render(s) {
    this.ensureSpriteProbe();
    const def = STATUS_DEFS[s.key];
    if (!def) return '';
    const c = this.COORDS[s.key];
    const stackHtml = def.stack && s.stacks > 1 ? `<span class="st-stack-num">×${s.stacks}</span>` : '';
    const durHtml = `<span class="st-dur-num">${s.duration}</span>`;
    const fallbackIcon = this.ICONS[s.key] || def.short || '•';
    const titleText = `${def.name}: ${def.desc} (${s.duration} giliran${s.stacks > 1 ? ', ×' + s.stacks : ''})`;

    if (c && this.spriteReady) {
      return `<span class="st-icon-25d has-sprite ${def.cat}" title="${titleText}" style="background-image:url('assets/statuses.jpeg');background-repeat:no-repeat;background-position:${c[0]}% ${c[1]}%;background-size:${c[2]}% ${c[3]}%;">${durHtml}${stackHtml}</span>`;
    }
    return `<span class="st-badge fallback-only ${def.cat}" title="${titleText}"><span class="st-fallback-label">${fallbackIcon}</span>${durHtml}${stackHtml}</span>`;
  }
};

const SkillVfxArt = {
  MAP: {
    kumbakarna: ['tanker1', 'wide4', 0, 0], atlas: ['tanker1', 'wide4', 1, 0], geb: ['tanker1', 'wide4', 2, 0], fafnir: ['tanker1', 'wide4', 3, 0],
    osiris:     ['tanker2', 'wide4', 0, 0], ymir:  ['tanker2', 'wide4', 1, 0], ares:['tanker2', 'wide4', 2, 0], gatotkaca: ['tanker2', 'wide4', 3, 0],

    nyx:        ['striker1', 'wide4', 0, 0], susanoo: ['striker1', 'wide4', 1, 0], heracles: ['striker1', 'wide4', 2, 0], camazotz: ['striker1', 'wide4', 3, 0],
    hanxinye:   ['striker2', 'wide4', 0, 0], tyr:     ['striker2', 'wide4', 1, 0], cuchulainn:['striker2', 'wide4', 2, 0], artemis:  ['striker2', 'wide4', 3, 0],
    fujin:      ['striker3', 'wide3', 0, 0], agni:    ['striker3', 'wide3', 1, 0], hades:     ['striker3', 'wide3', 2, 0],

    prometheus: ['controller_skills', 'grid2x5', 0, 0], raijin:      ['controller_skills', 'grid2x5', 0, 1],
    chronos:    ['controller_skills', 'grid2x5', 1, 0], wukong:      ['controller_skills', 'grid2x5', 1, 1],
    moros:      ['controller_skills', 'grid2x5', 2, 0], babayaga:    ['controller_skills', 'grid2x5', 2, 1],
    harpocrates:['controller_skills', 'grid2x5', 3, 0], oberon:      ['controller_skills', 'grid2x5', 3, 1],
    jormungandr:['controller_skills', 'grid2x5', 4, 0], loki:        ['controller_skills', 'grid2x5', 4, 1],

    asclepius:  ['support_skills', 'grid1x5', 0, 0], morrigan: ['support_skills', 'grid1x5', 1, 0], skadi: ['support_skills', 'grid1x5', 2, 0],
    baldur:     ['support_skills', 'grid1x5', 3, 0], anansi:   ['support_skills', 'grid1x5', 4, 0]
  },

  renderIcon(hero, skillKey) {
    const cfg = this.MAP[hero.id];
    const fallback = hero.skills[skillKey].icon;
    if (!cfg) return fallback;
    const [file, layout, r, c] = cfg;
    const skIdx = { basic: 0, special: 1, ultimate: 2, passive: 3 }[skillKey] || 0;

    if (layout === 'wide4' || layout === 'wide3') {
      const totalRows = layout === 'wide4' ? 4 : 3;
      const xList = [21.3, 32.1, 42.9, 53.7];
      const yStart = layout === 'wide4' ? 23.5 : 27.5;
      const yStep  = layout === 'wide4' ? 21.8 : 29.5;
      return `<span class="skill-icon-25d" style="background-image:url('assets/skills/${file}.png');background-size:1320% ${totalRows * 145}%;background-position:${xList[skIdx]}% ${yStart + r * yStep}%;"></span>`;
    }
    if (layout === 'grid2x5') {
      const baseX = c === 0 ? 22.8 : 71.8;
      const dx = (skIdx % 2) * 6.4;
      const baseY = 17.5 + r * 17.8;
      const dy = Math.floor(skIdx / 2) * 5.2;
      return `<span class="skill-icon-25d" style="background-image:url('assets/skills/${file}.png');background-size:1650% 1950%;background-position:${baseX + dx}% ${baseY + dy}%;"></span>`;
    }
    if (layout === 'grid1x5') {
      const dx = (skIdx % 2) * 7.8;
      const baseY = 17.5 + r * 17.8;
      const dy = Math.floor(skIdx / 2) * 5.2;
      return `<span class="skill-icon-25d" style="background-image:url('assets/skills/${file}.png');background-size:1350% 1950%;background-position:${26.5 + dx}% ${baseY + dy}%;"></span>`;
    }
    return fallback;
  },

  playVfx(hero, targetUnit) {
    const cfg = this.MAP[hero.id];
    const anchor = document.getElementById(`${targetUnit.side}-slot-${targetUnit.slot}`);
    const stage = document.getElementById('battle-stage');
    if (!cfg || !anchor || !stage) return;
    const [file, layout, r, c] = cfg;

    let bgStyle = '';
    if (layout === 'wide4' || layout === 'wide3') {
      const totalRows = layout === 'wide4' ? 4 : 3;
      const yStart = layout === 'wide4' ? 23.5 : 27.5;
      const yStep  = layout === 'wide4' ? 21.8 : 29.5;
      bgStyle = `background-image:url('assets/skills/${file}.png');background-size:320% ${totalRows * 145}%;background-position:88% ${yStart + r * yStep}%;`;
    } else if (layout === 'grid2x5') {
      const xPos = c === 0 ? 41.5 : 90.5;
      const yPos = 19.5 + r * 17.8;
      bgStyle = `background-image:url('assets/skills/${file}.png');background-size:640% 1100%;background-position:${xPos}% ${yPos}%;`;
    } else if (layout === 'grid1x5') {
      const yPos = 19.5 + r * 17.8;
      bgStyle = `background-image:url('assets/skills/${file}.png');background-size:520% 1100%;background-position:47.5% ${yPos}%;`;
    }

    const rect = anchor.getBoundingClientRect(), sRect = stage.getBoundingClientRect();
    const vfx = document.createElement('div');
    vfx.className = 'battle-vfx-overlay';
    vfx.style.cssText = `${bgStyle}left:${rect.left - sRect.left - 16}px;top:${rect.top - sRect.top + 12}px;`;
    document.getElementById('floating-texts-layer').appendChild(vfx);
    setTimeout(() => vfx.remove(), 900);
  }
};

const Game = {
  difficulty: 'medium',
  activeChallenges: new Set(),
  lastLocationId: null,
  lastEnemyIds: [],

  init() {
    this.renderChallenges();
    UI.switchGuideTab('basics', document.querySelector('.tab-btn'));
    Draft.init();
    document.body.addEventListener('click', () => {
      if (SoundEngine.musicEnabled && !SoundEngine.isPlayingMusic) {
        SoundEngine.startBgm('menu');
      }
    }, { once: true });
  },

  selectDifficulty(diff) {
    SoundEngine.sfxSelect();
    this.difficulty = diff;
    const labelMap = { medium: 'MEDIUM', hard: 'HARD', expert: 'EXPERT' };
    document.getElementById('draft-mode-info').textContent =
      `Kesulitan: ${labelMap[diff]} • Maksimal 2 Hero per Role`;
    UI.showScreen('screen-draft');
  },

  renderChallenges() {
    const container = document.getElementById('challenge-list');
    container.innerHTML = '';
    CHALLENGE_MODIFIERS.forEach(ch => {
      const isActive = this.activeChallenges.has(ch.id);
      const card = document.createElement('div');
      card.className = `challenge-card ${isActive ? 'active' : ''}`;
      card.innerHTML = `
        <div class="challenge-top">
          <h4>${isActive ? '🔥' : '⚪'} ${ch.name}</h4>
          <span>${isActive ? 'AKTIF' : 'Nonaktif'}</span>
        </div>
        <p>${ch.desc}</p>
      `;
      card.onclick = () => {
        SoundEngine.sfxSelect();
        if (this.activeChallenges.has(ch.id)) this.activeChallenges.delete(ch.id);
        else this.activeChallenges.add(ch.id);
        document.getElementById('active-challenge-badge').textContent = this.activeChallenges.size;
        this.renderChallenges();
      };
      container.appendChild(card);
    });
  },

  resetChallenges() {
    SoundEngine.sfxSelect();
    this.activeChallenges.clear();
    document.getElementById('active-challenge-badge').textContent = '0';
    this.renderChallenges();
  }
};

const UI = {
  showScreen(id) {
    SoundEngine.sfxSelect();
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    if (id === 'screen-battle') SoundEngine.startBgm('battle');
    else SoundEngine.startBgm('menu');
  },

  openDifficultySelect() { this.showScreen('screen-difficulty'); },
  openGuide() { this.showScreen('screen-guide'); },

  confirmExitGame() {
    SoundEngine.sfxSelect();
    this.showModal(
      'Keluar dari Maverick Battlefight?',
      'Terima kasih telah bermain game karya Ramdana Damarjati. Apakah Anda yakin ingin menutup permainan?',
      [
        { text: 'Batal', cls: 'btn-secondary', action: () => this.closeModal() },
        { text: 'Ya, Keluar', cls: 'btn-danger', action: () => {
            SoundEngine.stopBgm();
            window.close();
            document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:#0b0e17;color:#f59e0b;text-align:center;"><h1>MAVERICK BATTLEFIGHT v4.0</h1><p style="color:#94a3b8;">Created by Ramdana Damarjati — Sesi permainan ditutup.</p><button onclick="location.reload()" style="padding:10px 20px;border-radius:8px;background:#f59e0b;font-weight:700;cursor:pointer;">Muat Ulang Game</button></div>';
          }
        }
      ]
    );
  },

  showModal(title, desc, buttons = []) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-desc').textContent = desc;
    const actions = document.getElementById('modal-actions');
    actions.innerHTML = '';
    buttons.forEach(b => {
      const btn = document.createElement('button');
      btn.className = b.cls || 'btn-primary';
      btn.textContent = b.text;
      btn.onclick = b.action;
      actions.appendChild(btn);
    });
    document.getElementById('modal-overlay').classList.remove('hidden');
  },

  closeModal() { document.getElementById('modal-overlay').classList.add('hidden'); },

  switchGuideTab(tab, btnEl) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    const box = document.getElementById('guide-content');

    if (tab === 'basics') {
      box.innerHTML = `
        <div class="guide-section">
          <h3>1. Formasi 5v5 Selang-Seling & Aturan Tim</h3>
          <p>• Setiap tim terdiri dari <strong>5 Karakter</strong> dengan batas <strong>maksimal 2 karakter per Role</strong> (Tanker, Striker, Controller, Support).</p>
          <p>• <strong>Baris Depan (Slot A, B, C)</strong> dan <strong>Baris Belakang (Slot D di antara A-B, Slot E di antara B-C)</strong> menentukan jangkauan <em>Splash</em> dan <em>1 Jalur (Row)</em>.</p>
          <p>• Setiap karakter memperoleh <strong>+1 energi Special & +1 energi Ultimate</strong> setiap gilirannya tiba.</p>
        </div>
        <div class="guide-section">
          <h3>2. Urutan Eksekusi & Mekanik Khusus</h3>
          <p>• Setiap klausa dalam deskripsi skill dijalankan <strong>berurutan dari awal kalimat ke akhir kalimat</strong>.</p>
          <p>• Serangan tambahan dari <strong>Counter, Assist, dan Passive Trigger</strong> tidak dapat memicu reaksi berantai.</p>
          <p>• <strong>Loki:</strong> Mekanisme Impostor saat gugur telah dihapus; fokus pada adu domba, Stealth, dan manipulasi giliran.</p>
        </div>`;
    } else if (tab === 'statuses') {
      const groups = [
        { title: '🟢 Efek Positif Umum (Hijau)', cat: 'buff-common', color: '#22c55e' },
        { title: '🔵 Efek Positif Spesial (Biru)', cat: 'buff-special', color: '#38bdf8' },
        { title: '🔴 Efek Negatif Umum (Merah)', cat: 'debuff-common', color: '#ef4444' },
        { title: '🟡 Efek Negatif Spesial (Kuning)', cat: 'debuff-special', color: '#eab308' }
      ];
      box.innerHTML = groups.map(g => {
        const items = Object.values(STATUS_DEFS).filter(s => s.cat === g.cat);
        return `<div class="guide-section"><h3>${g.title}</h3><div class="status-pill-grid">${items.map(s => `<div class="status-doc-item" style="border-left-color:${g.color}"><strong>${s.name} (${s.short}):</strong><br>${s.desc}</div>`).join('')}</div></div>`;
      }).join('');
    } else if (tab === 'formulas') {
      box.innerHTML = `
        <div class="guide-section">
          <h3>1. Urutan Pertahanan & Kalkulasi Damage</h3>
          <p>1. <strong>Evade / Blind:</strong> Jika penyerang kena Blind atau target punya Evade (tanpa Precision), serangan meleset 100%.</p>
          <p>2. <strong>Critical Hit (PRD):</strong> Menggunakan sistem <em>Pseudo-Random Distribution</em> (dasar 10% peluang, 150% Critical Damage).</p>
          <p>3. <strong>Armor Reduction:</strong> Damage fisik dikurangi oleh Armor (<em>Piercing Damage</em> menembus 100% Armor & Defense Up).</p>
          <p>4. <strong>Barrier → HP → Deathproof / Revive Once:</strong> Damage memotong Barrier terlebih dahulu sebelum menyentuh HP.</p>
        </div>
        <div class="guide-section">
          <h3>2. Peluang Efek Negatif (Focus vs Resistance)</h3>
          <p>• Dicek melalui <strong>Immunity</strong> → <strong>Deflect (60%)</strong> → <strong>Focus vs Resistance</strong> (terjamin masuk jika penyerang memiliki <strong>Precision</strong>).</p>
        </div>`;
    } else if (tab === 'roster') {
      box.innerHTML = HERO_DATABASE.map(h => `
        <div class="guide-section">
          <h3>${h.sprite} ${h.name} — [${h.role}] (${h.origin})</h3>
          <p style="color:#94a3b8;font-size:0.84rem;margin-bottom:6px;">HP: ${h.hp} | DMG: ${h.dmg} | ARM: ${h.armor} | SPD: ${h.speed} | FOC: ${h.focus} | RES: ${h.res}</p>
          <p><strong>Basic (${h.skills.basic.name}):</strong> ${h.skills.basic.desc}</p>
          <p><strong>Special (${h.skills.special.name} • ${h.specStart}/${h.specCost}):</strong> ${h.skills.special.desc}</p>
          <p><strong>Ultimate (${h.skills.ultimate.name} • ${h.ultStart}/${h.ultCost}):</strong> ${h.skills.ultimate.desc}</p>
          <p><strong>Passive (${h.skills.passive.name}):</strong> ${h.skills.passive.desc}</p>
        </div>`).join('');
    }
  }
};

const Draft = {
  slots: [null, null, null, null, null],
  init() { this.render(); },
  getRoleCounts() {
    const counts = { Tanker: 0, Striker: 0, Controller: 0, Support: 0 };
    this.slots.forEach(h => { if (h) counts[h.role]++; });
    return counts;
  },
  toggleHero(heroId) {
    SoundEngine.sfxSelect();
    const hero = HERO_DATABASE.find(h => h.id === heroId);
    if (!hero) return;
    this.showStandingPreview(hero);
    const existingIdx = this.slots.findIndex(s => s && s.id === heroId);
    if (existingIdx !== -1) { this.slots[existingIdx] = null; this.render(); return; }
    if (this.getRoleCounts()[hero.role] >= 2) return;
    const emptyIdx = this.slots.findIndex(s => s === null);
    if (emptyIdx === -1) return;
    this.slots[emptyIdx] = hero;
    this.render();
  },
  removeSlot(idx) {
    if (!this.slots[idx]) return;
    SoundEngine.sfxSelect();
    this.slots[idx] = null;
    this.render();
  },
  clearTeam() {
    SoundEngine.sfxSelect();
    this.slots = [null, null, null, null, null];
    this.render();
  },
  autoFill() {
    SoundEngine.sfxSelect();
    const pool = [...HERO_DATABASE].sort(() => Math.random() - 0.5);
    const picked = [];
    const counts = { Tanker: 0, Striker: 0, Controller: 0, Support: 0 };
    for (const h of pool) {
      if (picked.length === 5) break;
      if (counts[h.role] < 2) { picked.push(h); counts[h.role]++; }
    }
    this.slots = picked;
    if (picked[0]) this.showStandingPreview(picked[0]);
    this.render();
  },
  showStandingPreview(hero) {
    const box = document.getElementById('hero-standing-showcase');
    const roleColors = { Tanker: '#3b82f6', Striker: '#ef4444', Controller: '#a855f7', Support: '#10b981' };
    box.innerHTML = `
      <div class="standing-figure-wrap"><div class="standing-aura"></div><div class="standing-figure">${HeroArt.render(hero)}</div></div>
      <div class="showcase-name">${hero.name}</div>
      <span class="showcase-role" style="background:${roleColors[hero.role]};color:#fff;">${hero.role} • ${hero.origin}</span>
      <div class="showcase-stats">
        <span>HP: <b>${hero.hp}</b></span><span>DMG: <b>${hero.dmg}</b></span><span>ARM: <b>${hero.armor}</b></span>
        <span>SPD: <b>${hero.speed}</b></span><span>FOC: <b>${hero.focus}</b></span><span>RES: <b>${hero.res}</b></span>
      </div>
      <p class="showcase-desc">${hero.design}</p>`;
  },

  render() {
    const counts = this.getRoleCounts();
    document.getElementById('role-counter-bar').innerHTML = `
      <span>🛡️ Tanker: <b>${counts.Tanker}/2</b></span><span>⚔️ Striker: <b>${counts.Striker}/2</b></span>
      <span>🌀 Controller: <b>${counts.Controller}/2</b></span><span>💚 Support: <b>${counts.Support}/2</b></span>`;
    const slotLabels = ['A (Depan)', 'B (Tengah)', 'C (Depan)', 'D (Belakang)', 'E (Belakang)'];
    document.querySelectorAll('.slot-card').forEach((el, idx) => {
      const h = this.slots[idx];
      if (h) {
        el.classList.add('filled');
        el.innerHTML = `<div class="slot-avatar">${HeroArt.render(h)}</div><div class="slot-name">${h.name}</div><div style="font-size:0.62rem;color:#94a3b8;">${h.role}</div>`;
      } else {
        el.classList.remove('filled');
        el.innerHTML = `<span>+ Slot ${slotLabels[idx]}</span>`;
      }
    });
    document.getElementById('btn-start-battle').disabled = !this.slots.every(s => s !== null);
    const roles = ['Tanker', 'Striker', 'Controller', 'Support'];
    const icons = { Tanker: '🛡️', Striker: '⚔️', Controller: '🌀', Support: '💚' };
    const container = document.getElementById('roster-sorted-container');
    container.innerHTML = '';
    roles.forEach(role => {
      const heroes = HERO_DATABASE.filter(h => h.role === role);
      const group = document.createElement('div');
      group.className = 'role-group';
      group.innerHTML = `<div class="role-group-header ${role}">${icons[role]} ${role.toUpperCase()} (${heroes.length} Karakter)</div>`;
      const grid = document.createElement('div');
      grid.className = 'hero-cards-grid';
      heroes.forEach(h => {
        const selected = this.slots.some(s => s && s.id === h.id);
        const disabledRole = !selected && counts[role] >= 2;
        const card = document.createElement('div');
        card.className = `hero-pick-card ${selected ? 'selected' : ''} ${disabledRole ? 'disabled-role' : ''}`;
        card.innerHTML = `<div class="hero-face">${HeroArt.render(h)}</div><div class="hero-pick-name">${h.name}</div><div class="hero-pick-origin">${h.origin}</div>`;
        card.onclick = () => this.toggleHero(h.id);
        grid.appendChild(card);
      });
      group.appendChild(grid);
      container.appendChild(group);
    });
  }
};

const Battle = {
  units: [], turnCount: 1, globalActionCount: 0, speedMult: 1, activeUnit: null,
  lockedTargetUid: null, inspectedUid: null, selectedSkillKey: 'basic', isBusy: false, isOver: false,
  ADJACENT_MAP: {
    0: [1, 3],
    1: [0, 2, 3, 4],
    2: [1, 4],
    3: [0, 1, 4],
    4: [1, 2, 3],
    5: [2, 4]
  },

  setSpeed(mult, btn) {
    this.speedMult = mult;
    document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
  },
  wait(ms) { return new Promise(res => setTimeout(res, Math.max(80, ms / (this.speedMult || 1)))); },

  confirmExitToDraft() {
    SoundEngine.sfxSelect();
    UI.showModal('Keluar dari Pertarungan?', 'Pertarungan saat ini akan dihentikan dan Anda akan kembali ke layar pilihan hero.', [
      { text: 'Lanjut Bertarung', cls: 'btn-secondary', action: () => UI.closeModal() },
      { text: 'Ya, Keluar', cls: 'btn-danger', action: () => { this.isOver = true; UI.closeModal(); UI.showScreen('screen-draft'); } }
    ]);
  },

  pickRandomLocation() {
    const pool = ARENA_LOCATIONS.filter(l => l.id !== Game.lastLocationId);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    Game.lastLocationId = chosen.id;
    document.getElementById('arena-location-badge').textContent = chosen.name;
    document.getElementById('battle-stage').style.background = chosen.bg;
  },

  generateEnemyTeam(forceNew = true) {
    if (!forceNew && Game.lastEnemyIds.length === 5) return Game.lastEnemyIds.map(id => HERO_DATABASE.find(h => h.id === id));
    let chosenIds = [];
    if (Game.difficulty === 'expert') {
      const metaComps = [
        ['ares', 'gatotkaca', 'nyx', 'hades', 'asclepius'],
        ['ymir', 'osiris', 'artemis', 'harpocrates', 'baldur'],
        ['atlas', 'loki', 'heracles', 'babayaga', 'morrigan'],
        ['fafnir', 'kumbakarna', 'camazotz', 'jormungandr', 'anansi']
      ];
      chosenIds = metaComps[Math.floor(Math.random() * metaComps.length)];
    } else if (Game.difficulty === 'hard') {
      const pickRole = (role, n) => HERO_DATABASE.filter(h => h.role === role).sort(() => Math.random() - 0.5).slice(0, n).map(h => h.id);
      chosenIds = [...pickRole('Tanker', 1), ...pickRole('Striker', 2), ...pickRole('Controller', 1), ...pickRole('Support', 1)];
    } else {
      const pool = [...HERO_DATABASE].sort(() => Math.random() - 0.5);
      const counts = { Tanker: 0, Striker: 0, Controller: 0, Support: 0 };
      for (const h of pool) {
        if (chosenIds.length === 5) break;
        if (counts[h.role] < 2) { chosenIds.push(h.id); counts[h.role]++; }
      }
    }
    Game.lastEnemyIds = chosenIds;
    return chosenIds.map(id => HERO_DATABASE.find(h => h.id === id));
  },

  createUnitInstance(hero, side, slot) {
    let maxHp = hero.hp, dmg = hero.dmg, speed = hero.speed, barrier = 0;
    if (side === 'enemy') {
      if (Game.activeChallenges.has('hp_boost')) maxHp = Math.round(maxHp * 1.40);
      if (Game.activeChallenges.has('dmg_boost')) dmg = Math.round(dmg * 1.25);
      if (Game.activeChallenges.has('enemy_speed')) speed = Math.round(speed * 1.15);
      if (Game.activeChallenges.has('enemy_barrier')) barrier = Math.round(maxHp * 0.20);
    }
    return {
      uid: `${side}_${slot}_${hero.id}`, hero, side, slot, isImpostor: false, impostorTurns: 0,
      alive: true, maxHp, hp: maxHp, barrier, baseDmg: dmg, baseArmor: hero.armor, baseSpeed: speed,
      barrierMax: barrier, barrierAbsorbed: 0, focus: hero.focus, res: hero.res, speedBar: 0, specEnergy: hero.specStart, ultEnergy: hero.ultStart,
      statuses: [], prdMisses: 0, flags: {}
    };
  },

  restartMatch() {
    SoundEngine.sfxSelect();
    this.isOver = true;
    this.isBusy = false;
    UI.closeModal();
    this.start(true);
    this.log('🔄 Pertarungan diulang dari awal dengan komposisi yang sama!', true);
  },

  start(reuseEnemies = false) {
    this.isOver = false; this.isBusy = false; this.turnCount = 1; this.globalActionCount = 0; this.units = [];
    document.getElementById('battle-log-list').innerHTML = '';
    document.getElementById('battle-diff-badge').textContent = Game.difficulty.toUpperCase();
    document.getElementById('enemy-slot-5').innerHTML = '';
    document.getElementById('enemy-slot-5').classList.add('hidden');
    this.pickRandomLocation();
    UI.showScreen('screen-battle');
    Draft.slots.forEach((h, idx) => this.units.push(this.createUnitInstance(h, 'player', idx)));
    this.generateEnemyTeam(!reuseEnemies).forEach((h, idx) => this.units.push(this.createUnitInstance(h, 'enemy', idx)));
    this.log(`Pertarungan dimulai di ${document.getElementById('arena-location-badge').textContent}!`, true);
    this.triggerOnSpawnPassives();
    this.renderBoard();
    this.nextTick();
  },

  triggerOnSpawnPassives() {
    this.units.forEach(u => {
      const id = u.hero.id;
      if (id === 'atlas') { this.addStatus(u, 'taunt', 1); this.addStatus(u, 'defense_up', 1); }
      if (id === 'fafnir') this.addStatus(u, 'defense_up', 2);
      if (id === 'osiris') { this.addStatus(u, 'revive_once', 99); this.addStatus(u, 'offense_up', 2); }
      if (id === 'nyx' || id === 'hades') this.addStatus(u, 'stealth', 1);
      if (id === 'susanoo') u.speedBar = Math.min(100, u.speedBar + 10);
      if (id === 'camazotz') this.getAllies(u).forEach(a => this.addStatus(a, 'counter', 2, 2));
      if (id === 'artemis') this.addStatus(u, 'precision', 2);
      if (id === 'prometheus') this.addBarrier(u, Math.round(u.maxHp * 0.10));
      if (id === 'raijin') this.addStatus(u, 'speed_up', 1);
      if (id === 'chronos') this.getEnemies(u).forEach(e => { const st = Math.round(e.maxHp * 0.05); e.hp = Math.max(1, e.hp - st); u.maxHp += st; u.hp += st; });
      if (id === 'wukong') this.getEnemies(u).forEach(e => this.addStatus(e, 'taunt', 1));
      if (id === 'loki') { this.addStatus(u, 'evade', 1, 1); this.addStatus(u, 'stealth', 1); }
      if (id === 'morrigan') { this.addStatus(u, 'evade', 1, 1); this.addStatus(u, 'regeneration', 2, 2); }
    });
  },

  log(msg, important = false) {
    const div = document.createElement('div');
    div.className = `log-entry ${important ? 'important' : ''}`;
    div.textContent = `• ${msg}`;
    document.getElementById('battle-log-list').prepend(div);
  },

  floatText(unit, text, color = '#ffffff', extraClass = '') {
    const anchor = document.getElementById(`${unit.side}-slot-${unit.slot}`);
    const stage = document.getElementById('battle-stage');
    if (!anchor || !stage) return;
    const rect = anchor.getBoundingClientRect(), sRect = stage.getBoundingClientRect();
    const pop = document.createElement('div');
    pop.className = `float-pop ${extraClass}`;
    pop.style.left = `${rect.left - sRect.left + 16}px`;
    pop.style.top = `${rect.top - sRect.top + 8}px`;
    pop.style.color = color;
    pop.textContent = text;
    document.getElementById('floating-texts-layer').appendChild(pop);
    setTimeout(() => pop.remove(), 1200);
  },

  getAllies(u) { return this.units.filter(x => x.alive && x.side === u.side); },
  getEnemies(u) { return this.units.filter(x => x.alive && x.side !== u.side); },
  hasStatus(u, key) { return u.statuses.some(s => s.key === key && s.duration > 0); },
  getStatusStacks(u, key) { const f = u.statuses.find(s => s.key === key); return f ? (f.stacks || 1) : 0; },

  getEffectiveSpeed(u) {
    let spd = u.baseSpeed;
    if (this.hasStatus(u, 'speed_up')) spd *= 1.25;
    if (this.hasStatus(u, 'slow')) spd *= 0.75;
    return Math.max(20, Math.round(spd));
  },

  getEffectiveDamage(u) {
    let dmg = u.baseDmg;
    if (this.hasStatus(u, 'offense_up')) dmg *= 1.50;
    if (this.hasStatus(u, 'offense_down')) dmg *= 0.50;
    if (u.hero.id === 'heracles' && !this.hasStatus(u, 'silent')) dmg *= (1.10 + 0.05 * this.getEnemies(u).length);
    if (u.hero.id === 'cuchulainn' && !this.hasStatus(u, 'silent')) dmg *= (1 + 0.15 * Math.floor((((u.maxHp - u.hp) / u.maxHp) * 100) / 30));
    if (u.hero.id === 'hades' && this.hasStatus(u, 'stealth') && !this.hasStatus(u, 'silent')) dmg *= 1.50;
    return Math.round(dmg);
  },

  getEffectiveResist(u) {
    return Math.round(u.res * (this.hasStatus(u, 'defense_up') ? 1.5 : 1) / (this.hasStatus(u, 'defense_down') ? 1.5 : 1));
  },

  getEffectiveArmor(u) {
    let arm = u.baseArmor;
    if (this.hasStatus(u, 'defense_up')) arm *= 2;
    if (this.hasStatus(u, 'defense_down')) arm *= 0.50;
    return Math.max(0, Math.round(arm));
  },

  addBarrier(u, amount) {
    if (!u.alive || amount <= 0) return;
    const cap = Math.max(1, Math.round(u.maxHp * 0.50));
    const prevBarrier = u.barrier || 0;
    u.barrier = Math.min(cap, prevBarrier + amount);
    u.barrierMax = u.barrier;
    u.barrierAbsorbed = 0;
    if (window.playBarrierAnim) window.playBarrierAnim(u);
    this.floatText(u, `+${amount} Barrier`, '#f8fafc');
    this.renderBoard();
  },

  healUnit(u, amount, bypass = false) {
    if (!u.alive || amount <= 0) return;
    if (!bypass && (this.hasStatus(u, 'heal_block'))) { this.floatText(u, 'Heal Blocked!', '#ef4444'); return; }
    const actual = Math.min(u.maxHp - u.hp, Math.round(amount));
    if (actual > 0) { u.hp += actual; if (window.playHealAnim) window.playHealAnim(u); this.floatText(u, `+${actual}`, '#4ade80'); }
  },

  addStatus(target, key, duration = 1, stacks = 1, source = null) {
    if (!target.alive) return false;
    const def = STATUS_DEFS[key];
    if (!def) return false;
    if (def.cat.startsWith('buff')) {
      if (this.hasStatus(target, 'disrupt')) return false;
      if (target.hero.id === 'camazotz' && target.hp / target.maxHp < 0.25 && (key === 'evade' || key === 'deathproof')) return false;
      if (this.hasStatus(target, 'limited') && target.statuses.filter(s => STATUS_DEFS[s.key].cat.startsWith('buff')).length >= 3) duration = Math.max(0, duration - 5);
      if (duration <= 0 || (this.hasStatus(target, 'corrupt') && Math.random() < 0.5)) return false;
    } else {
      if (target.isImpostor || this.hasStatus(target, 'immunity')) return false;
      if (key === 'ability_block' && target.hero.id === 'harpocrates' && target.hp / target.maxHp > 0.5 && !this.hasStatus(target, 'silent')) return false;
      if (key === 'stun' && (target.hero.id === 'ymir' || target.hero.id === 'asclepius') && !this.hasStatus(target, 'silent')) { this.addStatus(target, 'slow', 2); return false; }
      if (target.hero.id === 'hanxinye' && target.hp / target.maxHp > 0.75 && !this.hasStatus(target, 'silent') && Math.random() < 0.5) return false;
      // v3.0: Precision vs Deflect, lalu Focus vs Resistance
      const hasPrec = source && this.hasStatus(source, 'precision');
      const hasDefl = this.hasStatus(target, 'deflect');
      if (hasDefl) {
        this.consumeStack(target, 'deflect', 1);
        if (Math.random() > (hasPrec ? 0.5 : 0.3)) {
          if (window.playDeflectShieldAnim) window.playDeflectShieldAnim(target);
          this.floatText(target, 'DEFLECT!', '#7dd3fc');
          return false;
        }
      }
      const foc = source ? source.focus * (hasPrec ? 1.6 : 1) : 0; // v5.1: Precision = Focus +60%
      const chance = source ? Math.max(0.15, Math.min(0.95, foc / (foc + this.getEffectiveResist(target)) + 0.25)) : 1;
      if (Math.random() > chance) { this.floatText(target, 'DITAHAN!', '#94a3b8'); return false; }
    }
    const existing = target.statuses.find(s => s.key === key);
    if (existing) {
      if (def.stack) existing.stacks = Math.min(def.max || 5, (existing.stacks || 1) + stacks);
      existing.duration = Math.max(existing.duration, duration);
    } else {
      target.statuses.push({ key, duration, stacks: def.stack ? Math.min(def.max || 5, stacks) : 1 });
    }
    if (window.playStatusApplyAnim) window.playStatusApplyAnim(target, def.cat.startsWith('buff'));
    return true;
  },

  consumeStack(u, key, count = 1) {
    const idx = u.statuses.findIndex(s => s.key === key);
    if (idx === -1) return;
    u.statuses[idx].stacks -= count;
    if (u.statuses[idx].stacks <= 0) u.statuses.splice(idx, 1);
  },

  dealDamage(attacker, target, multPct, opts = {}) {
    if (!target || !target.alive) return 0;
    const hasPrec = this.hasStatus(attacker, 'precision');
    if (!hasPrec && this.hasStatus(attacker, 'blind')) {
      attacker.statuses.forEach(s => { if (s.key === 'blind') s.duration = 0; });
      attacker.statuses = attacker.statuses.filter(s => s.key !== 'blind');
      this.floatText(target, 'MISS!', '#94a3b8', 'callout-miss');
      return 0;
    }
    if (!hasPrec && this.hasStatus(target, 'evade')) {
      this.consumeStack(target, 'evade', 1);
      this.floatText(target, 'DODGE!', '#38bdf8', 'callout-evade');
      return 0;
    }
    let critChance = Math.min(1.0, 0.10 + (opts.bonusCrit || 0) + attacker.prdMisses * 0.04);
    const isCrit = Math.random() < critChance;
    attacker.prdMisses = isCrit ? 0 : attacker.prdMisses + 1;
    let raw = this.getEffectiveDamage(attacker) * (multPct / 100) * (isCrit ? (1.50 + (opts.bonusCritDmg || 0)) : 1);
    let finalDmg = opts.piercing ? raw : raw * (1 - this.getEffectiveArmor(target) / (this.getEffectiveArmor(target) + 650));
    finalDmg = Math.max(1, Math.round(finalDmg));
    SoundEngine.sfxHit(isCrit);

    let rem = finalDmg;
    if (target.barrier > 0) { const abs = Math.min(target.barrier, rem); target.barrier -= abs; target.barrierAbsorbed = (target.barrierAbsorbed || 0) + abs; rem -= abs; if (target.barrier <= 0) { target.barrier = 0; target.barrierMax = 0; target.barrierAbsorbed = 0; } }
    target.hp -= rem;
    const dmgLabel = `${isCrit ? '★ CRIT! ' : (opts.piercing ? 'PIERCE ' : '')}-${finalDmg}`;
    const dmgClass = isCrit ? 'crit' : (opts.piercing ? 'pierce' : '');
    this.floatText(target, dmgLabel, isCrit ? '#fbbf24' : (opts.piercing ? '#67e8f9' : '#ffffff'), dmgClass);

    if (target.hp <= 0) {
      if (this.hasStatus(target, 'deathproof')) { target.hp = 1; this.consumeStack(target, 'deathproof', 1); if (window.playDeathproofAnim) window.playDeathproofAnim(target); }
      else this.handleUnitDeath(target, attacker);
    } else if (!opts.isReactive && this.hasStatus(target, 'counter')) {
      this.consumeStack(target, 'counter', 1);
      if (window.playCounterAnim) window.playCounterAnim(target, attacker);
      this.dealDamage(target, attacker, 200, { isReactive: true });
    }
    return finalDmg;
  },

  handleUnitDeath(target, killer) {
    const antiRevive = killer && killer.hero.id === 'hades';
    if (!antiRevive && this.hasStatus(target, 'revive_once')) {
      target.statuses = []; target.hp = Math.round(target.maxHp * 0.75); target.speedBar = Math.max(0, target.speedBar - 50);
      if (window.playReviveAnim) window.playReviveAnim(target);
      this.log(`${target.hero.name} bangkit kembali!`, true);
      return;
    }
    target.hp = 0; target.alive = false; target.statuses = [];
    this.log(`${target.hero.name} gugur!`, true);
  },

  getValidTargets(attacker) {
    if (attacker.isImpostor) return this.units.filter(u => u.alive && u.side === 'enemy' && !u.isImpostor);
    const enemies = this.getEnemies(attacker);
    const nonStealth = enemies.filter(e => !this.hasStatus(e, 'stealth'));
    const pool = nonStealth.length > 0 ? nonStealth : enemies;
    const taunters = pool.filter(e => this.hasStatus(e, 'taunt'));
    return taunters.length > 0 ? taunters : pool;
  },

  async nextTick() {
    if (this.isOver) return;
    const pUnits = this.units.filter(u => u.alive && u.side === 'player');
    const eUnits = this.units.filter(u => u.alive && u.side === 'enemy' && !u.isImpostor);

    if (pUnits.length === 0 || eUnits.length === 0) {
      const pWon = pUnits.length > 0;
      this.finishMatch(
        pWon ? '🏆 KEMENANGAN!' : '💀 KEKALAHAN!',
        pWon ? 'Tim Anda berhasil menaklukkan seluruh pasukan musuh!' : 'Seluruh pasukan Anda gugur di arena!'
      );
      return;
    }

    if (this.globalActionCount >= 200) {
      let title = '🤝 PERTARUNGAN SERI (DRAW)!';
      let reason = '';
      if (pUnits.length !== eUnits.length) {
        const pWon = pUnits.length > eUnits.length;
        title = pWon ? '🏆 KEMENANGAN (BATAS 20 RONDE)!' : '💀 KEKALAHAN (BATAS 20 RONDE)!';
        reason = `Batas 20 Ronde tercapai! Pemenang ditentukan dari jumlah karakter hidup (Tim Kita: ${pUnits.length} vs Musuh: ${eUnits.length}).`;
      } else {
        const pTotalHp = pUnits.reduce((sum, u) => sum + u.hp, 0);
        const eTotalHp = eUnits.reduce((sum, u) => sum + u.hp, 0);
        if (pTotalHp !== eTotalHp) {
          const pWon = pTotalHp > eTotalHp;
          title = pWon ? '🏆 KEMENANGAN (BATAS 20 RONDE)!' : '💀 KEKALAHAN (BATAS 20 RONDE)!';
          reason = `Jumlah karakter hidup imbang (${pUnits.length} vs ${eUnits.length}). Pemenang ditentukan dari Total Sisa HP (Tim Kita: ${pTotalHp} HP vs Musuh: ${eTotalHp} HP).`;
        } else {
          reason = `Batas 20 Ronde tercapai! Jumlah karakter hidup (${pUnits.length}) dan Total Sisa HP (${pTotalHp} HP) kedua tim sama persis.`;
        }
      }
      this.log(`⏱️ ${reason}`, true);
      this.finishMatch(title, reason);
      return;
    }

    while (true) {
      const ready = this.units.filter(u => u.alive && u.speedBar >= 100).sort((a, b) => b.speedBar - a.speedBar);
      if (ready.length > 0) { await this.startUnitTurn(ready[0]); return; }
      this.units.forEach(u => { if (u.alive) u.speedBar += this.getEffectiveSpeed(u) * 0.08; });
    }
  },

  finishMatch(title, desc) {
    this.isOver = true;
    UI.showModal(title, desc, [
      { text: '🔄 Tanding Ulang', cls: 'btn-primary', action: () => { UI.closeModal(); this.start(true); } },
      { text: '👥 Ganti Hero', cls: 'btn-secondary', action: () => { UI.closeModal(); UI.showScreen('screen-draft'); } },
      { text: '🎲 Musuh Baru', cls: 'btn-secondary', action: () => { UI.closeModal(); this.start(false); } }
    ]);
  },

  async startUnitTurn(unit) {
    this.activeUnit = unit;
    // v3.0: unit yang gugur oleh pasif di awal giliran dilewati (mencegah game macet)
    if (!unit.alive) { unit.speedBar = 0; this.tickUnitStatuses(unit); this.renderBoard(); await this.wait(200); return this.nextTick(); }
    unit.speedBar = Math.max(0, unit.speedBar - 100);
    const currentRound = Math.floor(this.globalActionCount / 10) + 1;
    const cycleStep = this.globalActionCount % 10;
    document.getElementById('battle-turn-counter').textContent = `RONDE ${currentRound}/20 • ENERGI ${cycleStep}/10`;
    this.turnCount++;
    if (this.hasStatus(unit, 'stun')) { if (window.playStunSkipAnim) await window.playStunSkipAnim(unit); this.tickUnitStatuses(unit); this.renderBoard(); await this.wait(500); this.nextTick(); return; }
    this.selectedSkillKey = 'basic';
    this.inspectedUid = null;
    const validInit = this.getValidTargets(unit);
    this.lockedTargetUid = validInit.length > 0 ? validInit[0].uid : null;
    this.renderBoard();
    if (unit.side === 'player' || unit.isImpostor || (Game.difficulty === 'versus')) { this.isBusy = false; this.renderSkillBar(unit); }
    else {
      this.isBusy = true;
      document.getElementById('skill-buttons-container').innerHTML = '';
      document.getElementById('active-unit-banner').textContent = `Giliran Musuh: ${unit.hero.name}...`;
      await this.wait(600);
      const valid = this.getValidTargets(unit);
      if (valid.length > 0) {
        const sk = (unit.ultEnergy >= unit.hero.ultCost && !this.hasStatus(unit, 'ability_block')) ? 'ultimate' : ((unit.specEnergy >= unit.hero.specCost && !this.hasStatus(unit, 'ability_block')) ? 'special' : 'basic');
        await this.performSkill(unit, sk, valid[Math.floor(Math.random() * valid.length)]);
      }
      this.tickUnitStatuses(unit); this.renderBoard(); await this.wait(400); this.nextTick();
    }
  },

  tickUnitStatuses(u) {
    u.statuses.forEach(s => s.duration--);
    u.statuses = u.statuses.filter(s => s.duration > 0);
    if (u.isImpostor && --u.impostorTurns <= 0) { u.alive = false; document.getElementById('enemy-slot-5').classList.add('hidden'); }

    this.globalActionCount++;
    if (this.globalActionCount % 10 === 0) {
      this.units.forEach(unit => {
        if (unit.alive && !unit.isImpostor) {
          unit.specEnergy = Math.min(unit.hero.specCost, unit.specEnergy + 1);
          unit.ultEnergy = Math.min(unit.hero.ultCost, unit.ultEnergy + 1);
        }
      });
      if (window.playCycleEnergyAnim) window.playCycleEnergyAnim();
      this.log(`⚡ Siklus 10 Giliran tercapai! Seluruh karakter mendapat +1 Energi Special & Ultimate!`, true);
    }
  },

  inspectUnit(uid, event) {
    if (event) event.stopPropagation();
    const target = this.units.find(u => u.uid === uid);
    if (!target) return;
    SoundEngine.sfxSelect();
    this.inspectedUid = target.uid;
    this.renderBoard();
    this.renderSkillBar(target, true);
  },

  onUnitClicked(uid) {
    const clicked = this.units.find(u => u.uid === uid);
    if (!clicked || !clicked.alive) return;

    if (this.activeUnit && clicked.side === this.activeUnit.side && !this.activeUnit.isImpostor) {
      this.inspectUnit(uid);
      return;
    }

    if (!this.isBusy && this.activeUnit && (this.activeUnit.side === 'player' || this.activeUnit.isImpostor || (Game.difficulty === 'versus'))) {
      const valid = this.getValidTargets(this.activeUnit);
      if (valid.some(v => v.uid === clicked.uid)) {
        SoundEngine.sfxSelect();
        this.lockedTargetUid = clicked.uid;
        this.inspectedUid = null;
        this.renderBoard();
        this.renderSkillBar(this.activeUnit, false);
        return;
      } else {
        const reason = this.hasStatus(clicked, 'stealth') ? 'Tersembunyi (Stealth)!' : 'Harus serang Taunt!';
        this.floatText(clicked, reason, '#f97316');
        return;
      }
    }

    this.inspectUnit(uid);
  },

  async triggerSkillButton(key) {
    if (this.isBusy || !this.activeUnit) return;
    if (this.activeUnit.side !== 'player' && !this.activeUnit.isImpostor && !(Game.difficulty === 'versus')) return;

    const valid = this.getValidTargets(this.activeUnit);
    if (valid.length === 0) return;

    let target = valid.find(v => v.uid === this.lockedTargetUid) || valid[0];
    this.lockedTargetUid = target.uid;
    this.inspectedUid = null;

    this.isBusy = true;
    document.getElementById('skill-tooltip').classList.add('hidden');
    await this.performSkill(this.activeUnit, key, target);
    this.tickUnitStatuses(this.activeUnit);
    this.renderBoard();
    await this.wait(400);
    this.nextTick();
  },

  async stealAndDistributeHp(stealer, victim, amount) {
    if (!stealer || !victim || !victim.alive || amount <= 0) return 0;
    const stolen = Math.min(Math.max(1, victim.hp - 1), Math.round(amount));
    if (stolen <= 0) return 0;
    if (window.playHpStealStreamAnim) await window.playHpStealStreamAnim(stealer, victim, stolen);
    victim.hp = Math.max(1, victim.hp - stolen);
    stealer.stolenHpBonus = (stealer.stolenHpBonus || 0) + stolen;
    stealer.hp = Math.min(stealer.maxHp + stealer.stolenHpBonus, stealer.hp + stolen);

    const allies = this.getAllies(stealer).filter(a => a.uid !== stealer.uid);
    if (allies.length > 0) {
      const share = Math.max(1, Math.round(stolen * 0.25));
      if (window.playHpDistributeAnim) await window.playHpDistributeAnim(stealer, allies, share);
      allies.forEach(a => {
        if (this.hasStatus(a, 'heal_block')) return;
        a.hp = Math.min(a.maxHp, a.hp + share);
      });
    }
    this.renderBoard();
    return stolen;
  },

  async performSkill(attacker, skillKey, target) {
    const sk = attacker.hero.skills[skillKey];
    this.log(`${attacker.hero.name} memakai [${sk.name}] → ${target.hero.name}!`, skillKey === 'ultimate');
    SkillVfxArt.playVfx(attacker.hero, target);
    if (skillKey === 'ultimate') { SoundEngine.sfxUltimate(); attacker.ultEnergy = 0; }
    else if (skillKey === 'special') { SoundEngine.sfxBuff(); attacker.specEnergy = 0; }
    const mult = skillKey === 'ultimate' ? 420 : (skillKey === 'special' ? 320 : 240);
    const dLow = (sk.desc || '').toLowerCase();
    // Deteksi jumlah serangan (multi-hit) dari deskripsi skill: 2x / 3x / 2 kali / 3 kali / dll.
    const hitMatch = dLow.match(/(\d+)\s*(?:x|×|kali)\b/);
    let hitCount = hitMatch ? parseInt(hitMatch[1], 10) : 1;
    if (hitCount < 1) hitCount = 1;
    if (hitCount > 5) hitCount = 5;

    if (dLow.includes('laser') && window.playYellowLaserToTargetAnim) {
      await window.playYellowLaserToTargetAnim(attacker, target);
    }

    if (hitCount > 1) {
      const perHitMult = Math.max(1, Math.round(mult / hitCount));
      for (let h = 0; h < hitCount; h++) {
        if (!target.alive) break;
        if (window.playFireballHitAnim) {
          await window.playFireballHitAnim(attacker, target, h + 1, hitCount);
        }
        this.dealDamage(attacker, target, perHitMult, {
          piercing: skillKey === 'ultimate',
          isReactive: h > 0
        });
        this.renderBoard();
        if (h < hitCount - 1 && target.alive) {
          await this.wait(500);
        }
      }
    } else {
      this.dealDamage(attacker, target, mult, { piercing: skillKey === 'ultimate' });
    }

    if (dLow.includes('sekitar') || dLow.includes('sekitarnya') || dLow.includes('terdekat')) {
      if (window.playSplashCrescentAnim) window.playSplashCrescentAnim(target);
      const adjSlots = this.ADJACENT_MAP[target.slot] || [];
      const splashTargets = this.getEnemies(attacker).filter(e => e.uid !== target.uid && adjSlots.includes(e.slot));
      for (const st of splashTargets) {
        if (window.playSplashCrescentAnim) window.playSplashCrescentAnim(st);
        this.floatText(st, 'SPLASH!', '#fde047');
        this.dealDamage(attacker, st, Math.round(mult * 0.55), { isReactive: true });
      }
    }

    if (dLow.includes('berantai') || dLow.includes('memantul') || dLow.includes('petir')) {
      const chainTargets = [target, ...this.getEnemies(attacker).filter(e => e.uid !== target.uid)].slice(0, 3);
      let prev = attacker;
      for (let i = 0; i < chainTargets.length; i++) {
        const ct = chainTargets[i];
        if (!ct || !ct.alive) continue;
        if (window.playYellowLaserToTargetAnim) await window.playYellowLaserToTargetAnim(prev, ct);
        else if (window.playLightningStrikeAnim) await window.playLightningStrikeAnim(prev, ct);
        const strikeMult = i === 0 ? Math.round(mult * 0.5) : Math.round(mult * 0.65);
        this.dealDamage(attacker, ct, strikeMult, { isReactive: i > 0 });
        prev = ct;
      }
    }

    if (dLow.includes('1 jalur') || dLow.includes('sebaris') || dLow.includes('samping')) {
      const rowGroup = target.slot <= 2 ? [0, 1, 2] : [3, 4, 5];
      const rowTargets = this.getEnemies(attacker).filter(e => e.uid !== target.uid && rowGroup.includes(e.slot));
      if (rowTargets.length > 0) {
        if (!window.playRowPinkBlackLightningAnim && window.playRowSideSlashAnim) {
          await window.playRowSideSlashAnim(rowTargets);
        }
        for (const rt of rowTargets) {
          if (!rt.alive) continue;
          this.dealDamage(attacker, rt, Math.round(mult * 0.65), { isReactive: true });
        }
      }
    }

    // === PARSER: KURANGI DURASI BUFF / EFEK POSITIF ===
    if (dLow.includes('kurangi durasi') && (dLow.includes('buff') || dLow.includes('efek positif'))) {
      const durMatch = dLow.match(/kurangi durasi[^\d]*(\d+)/);
      const reduceBy = durMatch ? parseInt(durMatch[1], 10) : 1;
      const targets = dLow.includes('semua musuh') || dLow.includes('seluruh musuh')
        ? this.getEnemies(attacker)
        : [target];
      targets.forEach(t => {
        if (!t || !t.alive) return;
        const buffs = t.statuses.filter(s => STATUS_DEFS[s.key]?.cat?.startsWith('buff'));
        buffs.forEach(b => {
          b.duration -= reduceBy;
        });
        t.statuses = t.statuses.filter(s => s.duration > 0);
        this.floatText(t, `-${reduceBy} Buff Dur`, '#38bdf8');
      });
      this.renderBoard();
    }

    // === PARSER: TERAPKAN DEBUFF / EFEK NEGATIF DARI DESKRIPSI SKILL ===
    const debuffMap = [
      { key: 'offense_down', patterns: ['offense down', 'atk down', 'kurangi atk'] },
      { key: 'defense_down', patterns: ['defense down', 'def down', 'armor down', 'kurangi def'] },
      { key: 'slow', patterns: ['slow'] },
      { key: 'bleed', patterns: ['bleed', 'berdarah'] },
      { key: 'stun', patterns: ['stun'] },
      { key: 'blind', patterns: ['blind', 'buta'] },
      { key: 'heal_block', patterns: ['heal block', 'anti heal', 'blokir heal'] },
      { key: 'ability_block', patterns: ['ability block', 'blokir skill'] },
      { key: 'silent', patterns: ['silent', 'silence', 'bisu'] },
      { key: 'trauma', patterns: ['trauma'] },
      { key: 'disrupt', patterns: ['disrupt'] },
      { key: 'corrupt', patterns: ['corrupt'] },
      { key: 'limited', patterns: ['limited'] },
      { key: 'tragedy', patterns: ['tragedy'] }
    ];
    const isAoEDebuff = dLow.includes('semua musuh') || dLow.includes('seluruh musuh');
    const debuffTargets = isAoEDebuff ? this.getEnemies(attacker) : [target];
    debuffMap.forEach(item => {
      if (item.patterns.some(p => dLow.includes(p))) {
        let dur = 1;
        const namedDurMatch = dLow.match(new RegExp(item.patterns[0] + '[^\\d]*\\(?(\\d+)\\)?'));
        if (namedDurMatch) {
          dur = parseInt(namedDurMatch[1], 10);
        } else {
          const fallbackMatch = dLow.match(/terapkan[^\d]*(\d+)/);
          if (fallbackMatch) dur = parseInt(fallbackMatch[1], 10);
        }
        debuffTargets.forEach(dt => {
          if (!dt || !dt.alive) return;
          const applied = this.addStatus(dt, item.key, dur, 1, attacker);
          if (applied) {
            this.floatText(dt, STATUS_DEFS[item.key]?.short || item.key, '#ef4444');
          }
        });
      }
    });

    if (dLow.includes('curi hp') || dLow.includes('mencuri hp') || dLow.includes('steal hp')) {
      const stealAmt = Math.round(attacker.baseDmg * 0.85);
      await this.stealAndDistributeHp(attacker, target, stealAmt);
    }

    // === PARSER BARRIER / SHIELD DARI DESKRIPSI SKILL ===
    if (dLow.includes('barrier') || dLow.includes('shield')) {
      const pctMatch = dLow.match(/(\d+)\s*%\s*max\s*hp/);
      const pct = pctMatch ? parseInt(pctMatch[1], 10) : 15;
      const useTargetMaxHp = dLow.includes('max hp target');
      const refHp = useTargetMaxHp ? target.maxHp : attacker.maxHp;
      const shieldAmount = Math.max(1, Math.round(refHp * (pct / 100)));

      if (dLow.includes('seluruh tim') || dLow.includes('semua sekutu') || dLow.includes('rekan tim')) {
        this.getAllies(attacker).forEach(ally => {
          this.addBarrier(ally, shieldAmount);
        });
        this.log(`${attacker.hero.name} memberi Barrier +${shieldAmount} ke seluruh tim!`);
      } else {
        this.addBarrier(attacker, shieldAmount);
        this.log(`${attacker.hero.name} memperoleh Barrier +${shieldAmount}!`);
      }
    }

    const descLower = (sk.desc || '').toLowerCase();
    if (descLower.includes('assist') || descLower.includes('perintahkan') || descLower.includes('perintah ') || descLower.includes('paksa ') || descLower.includes('kendalikan ') || descLower.includes('adu domba')) {
      const allies = this.getAllies(attacker).filter(a => a.uid !== attacker.uid);
      const enemies = this.getEnemies(attacker).filter(e => e.uid !== target.uid);
      if (descLower.includes('musuh') || descLower.includes('kendalikan') || descLower.includes('adu domba')) {
        const count = descLower.includes('2 musuh') ? 2 : 1;
        const adjSlots = this.ADJACENT_MAP[target.slot] || [];
        const preferred = enemies.filter(e => adjSlots.includes(e.slot));
        const controlledList = [...preferred, ...enemies.filter(e => !preferred.includes(e))].slice(0, count);
        const fxTasks = [];
        const hits = [];
        for (const ctrlEnemy of controlledList) {
          if (!target.alive) continue;
          hits.push(ctrlEnemy);
          if (!window.playSwordPierceAnim && window.playMindControlLightningAnim) {
            fxTasks.push(window.playMindControlLightningAnim(null, ctrlEnemy, target, 'CONTROL!'));
          }
        }
        if (fxTasks.length > 0) await Promise.all(fxTasks);
        for (const ctrlEnemy of hits) {
          if (!target.alive) break;
          this.dealDamage(ctrlEnemy, target, 140, { isReactive: true });
        }
      } else if (allies.length > 0) {
        const caller = allies[Math.floor(Math.random() * allies.length)];
        if (target.alive) {
          if (window.playAllyFlameCommandAnim) {
            await window.playAllyFlameCommandAnim(caller, target, 'ASSIST!');
          }
          this.dealDamage(caller, target, 120, { isReactive: true });
        }
      }
    }
  },

  renderBoard() {
    this.units.forEach(u => {
      const anchor = document.getElementById(`${u.side}-slot-${u.slot}`);
      if (!anchor) return;
      const isTurn = this.activeUnit && this.activeUnit.uid === u.uid;
      const validTargets = (this.activeUnit && (this.activeUnit.side === 'player' || this.activeUnit.isImpostor || (Game.difficulty === 'versus')) && !this.isBusy)
        ? this.getValidTargets(this.activeUnit) : [];
      const isTargetable = validTargets.some(v => v.uid === u.uid);
      const isLocked = isTargetable && this.lockedTargetUid === u.uid;
      const buffBadges = u.statuses
        .filter(s => STATUS_DEFS[s.key]?.cat?.startsWith('buff'))
        .map(s => StatusArt.render(s)).join('');
      const debuffBadges = u.statuses
        .filter(s => STATUS_DEFS[s.key]?.cat?.startsWith('debuff'))
        .map(s => StatusArt.render(s)).join('');
      // Aturan: efek positif (buff) selalu di KIRI karakter, efek negatif (debuff) selalu di KANAN karakter
      const leftBadges = buffBadges;
      const rightBadges = debuffBadges;
      const hasTaunt = this.hasStatus(u, 'taunt');
      const hasStealth = this.hasStatus(u, 'stealth');
      const hasDeathproof = this.hasStatus(u, 'deathproof');
      const tauntBadge = hasTaunt ? `<div class="unit-side-badge taunt-left" title="Taunt">🛡️</div>` : '';
      const stealthBadge = hasStealth ? `<div class="unit-side-badge stealth-right" title="Stealth"><span class="eye-slash">👁️</span></div>` : '';

      anchor.innerHTML = `
        <div class="unit-card ${u.side} ${u.isImpostor ? 'impostor' : ''} ${isTurn ? 'is-turn' : ''} ${isTargetable ? 'targetable' : ''} ${isLocked ? 'locked-target' : ''} ${hasStealth ? 'stealth' : ''} ${hasDeathproof ? 'has-deathproof' : ''} ${!u.alive ? 'dead' : ''}"
             onclick="Battle.onUnitClicked('${u.uid}')">
          ${tauntBadge}
          ${stealthBadge}
          <div class="status-side status-left">${leftBadges}</div>
          <div class="status-side status-right">${rightBadges}</div>
          <div class="status-overhead"></div>
          <div class="unit-sprite">${HeroArt.render(u.hero)}</div>
          <div class="unit-name">${u.hero.name}</div>
          <div class="bars-wrap">
            ${(() => {
              const hasShield = u.barrier > 0;
              const cap = Math.max(1, u.barrierMax || u.barrier || Math.round(u.maxHp * 0.5));
              const whitePct = hasShield ? Math.max(0, Math.min(100, (u.barrier / cap) * 100)) : 0;
              const grayPct = hasShield ? Math.max(0, Math.min(100 - whitePct, ((u.barrierAbsorbed || 0) / cap) * 100)) : 0;
              return `<div class="shield-bar-bg ${hasShield ? 'active' : 'empty'}"><div class="barrier-fill ${hasShield ? 'has-barrier' : 'no-barrier'} barrier-white" style="width:${whitePct}%"></div><div class="barrier-absorbed" style="width:${grayPct}%"></div></div>`;
            })()}
            <div class="bar-bg"><div class="hp-fill" style="width:${Math.max(0,(u.hp/u.maxHp)*100)}%"></div></div>
            <div class="bar-bg" style="height:4px;"><div class="sb-fill" style="width:${Math.min(100,u.speedBar)}%"></div></div>
          </div>
          <div class="hp-num">${u.hp}/${u.maxHp}</div>
        </div>`;
    });

    const sorted = this.units.filter(u => u.alive).map(u => ({ u, eta: Math.max(0, (100 - u.speedBar) / this.getEffectiveSpeed(u)) })).sort((a, b) => a.eta - b.eta);
    document.getElementById('turn-order-list').innerHTML = sorted.map(({ u }) => `
      <div class="turn-item ${u.side}" style="cursor:pointer;" onclick="Battle.inspectUnit('${u.uid}')">
        <span>${u.hero.sprite}</span>
        <div style="flex:1;overflow:hidden;">
          <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${u.hero.name}</div>
          <div class="turn-sb-bar"><div class="turn-sb-fill" style="width:${Math.min(100,u.speedBar)}%"></div></div>
        </div>
      </div>`).join('');
  },

  renderSkillBar(u, isInspectMode = false) {
    const isEnemyInfo = u.side === 'enemy' && !u.isImpostor && !(Game.difficulty === 'versus');
    const canActNow = !isInspectMode && !this.isBusy && this.activeUnit && this.activeUnit.uid === u.uid && (u.side === 'player' || u.isImpostor || (Game.difficulty === 'versus'));

    if (isInspectMode) {
      const returnBtn = (this.activeUnit && (this.activeUnit.side === 'player' || this.activeUnit.isImpostor || (Game.difficulty === 'versus')) && !this.isBusy)
        ? ` <button class="btn-small" style="margin-left:8px;" onclick="Battle.inspectedUid=null;Battle.renderSkillBar(Battle.activeUnit, false)">↩ Kembali ke ${this.activeUnit.hero.name}</button>`
        : '';
      document.getElementById('active-unit-banner').innerHTML = `🔍 Inspeksi: <b>${u.hero.name}</b> (${u.hero.role}) — Sentuh/Arahkan ke Skill untuk Membaca${returnBtn}`;
    } else {
      const targetUnit = this.units.find(x => x.uid === this.lockedTargetUid);
      const tName = targetUnit ? targetUnit.hero.name : 'Musuh';
      document.getElementById('active-unit-banner').innerHTML = `⚔️ Giliran <b>${u.hero.name}</b> • Target: <span style="color:#fb923c;">${tName}</span> (Klik Skill untuk Menyerang)`;
    }

    const blocked = this.hasStatus(u, 'ability_block');
    const specBadge = isEnemyInfo ? `?/${u.hero.specCost}` : `${u.specEnergy}/${u.hero.specCost}`;
    const ultBadge  = isEnemyInfo ? `?/${u.hero.ultCost}`  : `${u.ultEnergy}/${u.hero.ultCost}`;

    const btns = [
      { key: 'basic',    label: 'BASIC',    energy: 'Gratis',   ready: canActNow, skill: u.hero.skills.basic },
      { key: 'special',  label: 'SPECIAL',  energy: specBadge,  ready: canActNow && !blocked && u.specEnergy >= u.hero.specCost, skill: u.hero.skills.special },
      { key: 'ultimate', label: 'ULTIMATE', energy: ultBadge,   ready: canActNow && !blocked && u.ultEnergy >= u.hero.ultCost,   skill: u.hero.skills.ultimate },
      { key: 'passive',  label: 'PASSIVE',  energy: 'Pasif',    ready: false,     skill: u.hero.skills.passive }
    ];

    const c = document.getElementById('skill-buttons-container');
    c.innerHTML = '';
    btns.forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'skill-btn';
      btn.disabled = !b.ready;
      if (b.key === 'passive') btn.style.opacity = '0.85';
      btn.innerHTML = `
        <span class="skill-energy-badge">${b.energy}</span>
        <span class="skill-icon">${SkillVfxArt.renderIcon(u.hero, b.key)}</span>
        <span class="skill-label">${b.label}</span>`;
      if (b.ready) {
        btn.onclick = () => this.triggerSkillButton(b.key);
      }
      const formatDesc = (desc) => (typeof SkillTextFormat !== 'undefined' ? SkillTextFormat.highlight(desc) : desc);
      btn.onmouseenter = () => {
        document.getElementById('tooltip-name').textContent = b.skill.name;
        document.getElementById('tooltip-cost').textContent = isEnemyInfo && (b.key === 'special' || b.key === 'ultimate') ? 'Energi: Tersembunyi' : `Energi: ${b.energy}`;
        document.getElementById('tooltip-desc').innerHTML = formatDesc(b.skill.desc);
        document.getElementById('skill-tooltip').classList.remove('hidden');
      };
      btn.onmouseleave = () => document.getElementById('skill-tooltip').classList.add('hidden');
      btn.ontouchstart = () => {
        document.getElementById('tooltip-name').textContent = b.skill.name;
        document.getElementById('tooltip-cost').textContent = isEnemyInfo && (b.key === 'special' || b.key === 'ultimate') ? 'Energi: Tersembunyi' : `Energi: ${b.energy}`;
        document.getElementById('tooltip-desc').innerHTML = formatDesc(b.skill.desc);
        document.getElementById('skill-tooltip').classList.remove('hidden');
      };
      c.appendChild(btn);
    });
  }
};

window.addEventListener('DOMContentLoaded', () => Game.init());

(function injectWhiteShieldBarCss() {
  const old = document.getElementById('liquid-shield-style');
  if (old) old.remove();
  if (document.getElementById('white-shield-style')) return;

  const st = document.createElement('style');
  st.id = 'white-shield-style';
  st.textContent = `
    .shield-bar-bg {
      position: relative;
      height: 7px !important;
      background: rgba(15, 23, 42, 0.75) !important;
      border-radius: 3px !important;
      overflow: hidden !important;
      margin-bottom: 2px !important;
      display: flex;
    }
    .shield-bar-bg.empty {
      height: 0px !important;
      margin-bottom: 0px !important;
      opacity: 0;
    }
    .shield-bar-bg .barrier-white {
      height: 100%;
      background: #f8fafc !important;
      box-shadow: 0 0 6px rgba(248, 250, 252, 0.7);
      transition: width 220ms ease;
    }
    .shield-bar-bg .barrier-absorbed {
      height: 100%;
      background: #64748b !important;
      transition: width 220ms ease;
    }
  `;
  document.head.appendChild(st);
})();

/* === PATCH V2.7 — ANIMASI 1 DETIK (SWORD PIERCE, ROW PINK-BLACK BOLT, STUN PERSISTEN, REVIVE NISAN, DEFLECT TAMENG) === */
(function attachBattleVfxPatchV27() {
  if (typeof Battle === 'undefined') return;

  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
  const getStageAndAnchor = (unit) => {
    const stage = document.getElementById('battle-stage');
    const layer = document.getElementById('floating-texts-layer');
    const anchor = document.getElementById(`${unit.side}-slot-${unit.slot}`);
    if (!stage || !layer || !anchor) return null;
    const s = stage.getBoundingClientRect();
    const r = anchor.getBoundingClientRect();
    return {
      stage, layer, anchor,
      x: r.left - s.left + r.width / 2,
      y: r.top - s.top + r.height / 2
    };
  };

  window.playSwordPierceAnim = async function (targetUnit, fromSide = 'front') {
    const info = getStageAndAnchor(targetUnit);
    if (!info) return;
    const el = document.createElement('div');
    el.className = `fx-sword-pierce ${fromSide === 'back' ? 'from-back' : 'from-front'}`;
    el.style.left = `${info.x}px`;
    el.style.top = `${info.y}px`;
    el.innerHTML = `
      <svg viewBox="0 0 120 44" width="118" height="44">
        <rect x="6" y="19" width="76" height="6" rx="2" fill="#e2e8f0" stroke="#09090b" stroke-width="2"/>
        <polygon points="82,14 116,22 82,30" fill="#f8fafc" stroke="#09090b" stroke-width="2"/>
        <rect x="20" y="10" width="7" height="24" rx="2" fill="#f472b6" stroke="#09090b" stroke-width="2"/>
        <rect x="6" y="17" width="14" height="10" rx="2" fill="#334155" stroke="#09090b" stroke-width="2"/>
      </svg>`;
    info.layer.appendChild(el);
    await sleepMs(1020);
    el.remove();
  };

  window.playRowPinkBlackLightningAnim = async function (attacker, rowTargets) {
    const stage = document.getElementById('battle-stage');
    const layer = document.getElementById('floating-texts-layer');
    if (!stage || !layer || !rowTargets || !rowTargets.length) return;
    const s = stage.getBoundingClientRect();

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'row-control-bolt-svg');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:45;';

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    grad.setAttribute('id', 'rowVerticalSlashGrad');
    grad.setAttribute('x1', '0%'); grad.setAttribute('y1', '0%');
    grad.setAttribute('x2', '0%'); grad.setAttribute('y2', '100%');
    const stops = [
      ['0%', '#09090b'],
      ['25%', '#f472b6'],
      ['50%', '#ffffff'],
      ['75%', '#ec4899'],
      ['100%', '#09090b']
    ];
    stops.forEach(([offset, color]) => {
      const st = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      st.setAttribute('offset', offset);
      st.setAttribute('stop-color', color);
      grad.appendChild(st);
    });
    defs.appendChild(grad);
    svg.appendChild(defs);

    const rendered = [];
    rowTargets.forEach((u) => {
      const a = document.getElementById(`${u.side}-slot-${u.slot}`);
      if (!a) return;
      const r = a.getBoundingClientRect();
      const cx = r.left - s.left + r.width / 2;
      const topY = Math.max(0, r.top - s.top - 26);
      const botY = r.bottom - s.top + 22;

      const aura = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      aura.setAttribute('x1', cx); aura.setAttribute('y1', topY);
      aura.setAttribute('x2', cx); aura.setAttribute('y2', botY);
      aura.setAttribute('stroke', '#09090b');
      aura.setAttribute('stroke-width', '18');
      aura.setAttribute('stroke-linecap', 'round');
      aura.style.filter = 'drop-shadow(0 0 10px rgba(244,114,182,0.95))';

      const blade = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      blade.setAttribute('x1', cx); blade.setAttribute('y1', topY);
      blade.setAttribute('x2', cx); blade.setAttribute('y2', botY);
      blade.setAttribute('stroke', 'url(#rowVerticalSlashGrad)');
      blade.setAttribute('stroke-width', '8');
      blade.setAttribute('stroke-linecap', 'round');

      const flash = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      flash.setAttribute('cx', cx);
      flash.setAttribute('cy', r.top - s.top + r.height / 2);
      flash.setAttribute('r', '26');
      flash.setAttribute('fill', 'rgba(244,114,182,0.35)');
      flash.setAttribute('stroke', '#fbcfe8');
      flash.setAttribute('stroke-width', '2.5');

      svg.appendChild(aura);
      svg.appendChild(blade);
      svg.appendChild(flash);
      rendered.push({ aura, blade, flash });
    });

    if (!rendered.length) return;
    layer.appendChild(svg);

    svg.animate([
      { opacity: 0, transform: 'scaleY(0.15)' },
      { opacity: 1, transform: 'scaleY(1.06)', offset: 0.25 },
      { opacity: 1, transform: 'scaleY(1)', offset: 0.7 },
      { opacity: 0, transform: 'scaleY(0.92)' }
    ], { duration: 950, easing: 'cubic-bezier(0.16,1,0.3,1)' });

    await sleepMs(950);
    svg.remove();
  };

  window.syncPersistentStunEffects = function () {
    const layer = document.getElementById('floating-texts-layer');
    if (!layer) return;
    layer.querySelectorAll('.fx-stun-persistent').forEach((n) => n.remove());

    const stage = document.getElementById('battle-stage');
    if (!stage) return;
    const s = stage.getBoundingClientRect();

    Battle.units.forEach((u) => {
      if (!u.alive || !Battle.hasStatus(u, 'stun')) return;
      const anchor = document.getElementById(`${u.side}-slot-${u.slot}`);
      if (!anchor) return;
      const r = anchor.getBoundingClientRect();
      const stunEl = document.createElement('div');
      stunEl.className = 'fx-stun-persistent';
      stunEl.style.left = `${r.left - s.left + r.width / 2}px`;
      stunEl.style.top = `${r.top - s.top - 12}px`;
      stunEl.innerHTML = `
        <svg viewBox="0 0 80 28" width="78" height="26">
          <ellipse cx="40" cy="14" rx="34" ry="8" fill="none" stroke="#facc15" stroke-width="2.5" stroke-dasharray="6 4"/>
          <circle cx="14" cy="13" r="4" fill="#fef08a" stroke="#09090b" stroke-width="1.2"/>
          <circle cx="40" cy="7" r="4.5" fill="#fde047" stroke="#09090b" stroke-width="1.2"/>
          <circle cx="66" cy="15" r="4" fill="#fef08a" stroke="#09090b" stroke-width="1.2"/>
        </svg>`;
      layer.appendChild(stunEl);
    });
  };

  window.playReviveAnim = async function (targetUnit) {
    const info = getStageAndAnchor(targetUnit);
    if (!info) return;
    const el = document.createElement('div');
    el.className = 'fx-tombstone-revive';
    el.style.left = `${info.x}px`;
    el.style.top = `${info.y}px`;
    el.innerHTML = `
      <svg viewBox="0 0 100 112" width="96" height="108">
        <ellipse cx="50" cy="98" rx="36" ry="9" fill="rgba(15,23,42,0.85)" stroke="#475569" stroke-width="2"/>
        <path d="M26,96 L26,44 Q26,16 50,16 Q74,16 74,44 L74,96 Z" fill="#64748b" stroke="#0f172a" stroke-width="3"/>
        <path d="M50,20 L44,44 L56,58 L47,76 L54,94" fill="none" stroke="#fef08a" stroke-width="3.5" stroke-linecap="round"/>
      </svg>`;
    info.layer.appendChild(el);
    await sleepMs(1150);
    el.remove();
  };

  window.playDeflectShieldAnim = async function (targetUnit) {
    const info = getStageAndAnchor(targetUnit);
    if (!info) return;
    const el = document.createElement('div');
    el.className = 'fx-deflect-shield';
    el.style.left = `${info.x}px`;
    el.style.top = `${info.y}px`;
    el.innerHTML = `
      <svg viewBox="0 0 96 104" width="92" height="98">
        <path d="M48,10 L82,24 L76,62 Q64,86 48,96 Q32,86 20,62 L14,24 Z" fill="#0284c7" stroke="#e0f2fe" stroke-width="3.5"/>
        <path d="M48,14 L43,42 L58,54 L45,76 L52,92" fill="none" stroke="#09090b" stroke-width="3.5"/>
        <path d="M48,14 L43,42 L58,54 L45,76 L52,92" fill="none" stroke="#fef08a" stroke-width="1.6"/>
      </svg>`;
    info.layer.appendChild(el);
    await sleepMs(1050);
    el.remove();
  };

  window.playYellowLaserToTargetAnim = async function (sourceUnit, targetUnit) {
    const stage = document.getElementById('battle-stage');
    const layer = document.getElementById('floating-texts-layer');
    if (!stage || !layer || !sourceUnit || !targetUnit) return;
    const s = stage.getBoundingClientRect();
    const srcEl = document.getElementById(`${sourceUnit.side}-slot-${sourceUnit.slot}`);
    const dstEl = document.getElementById(`${targetUnit.side}-slot-${targetUnit.slot}`);
    if (!srcEl || !dstEl) return;

    const r1 = srcEl.getBoundingClientRect();
    const r2 = dstEl.getBoundingClientRect();
    const x1 = r1.left - s.left + r1.width / 2;
    const y1 = r1.top - s.top + r1.height / 2;
    const x2 = r2.left - s.left + r2.width / 2;
    const y2 = r2.top - s.top + r2.height / 2;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:46;';

    const glow = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    glow.setAttribute('x1', x1); glow.setAttribute('y1', y1);
    glow.setAttribute('x2', x2); glow.setAttribute('y2', y2);
    glow.setAttribute('stroke', 'rgba(250,204,21,0.55)');
    glow.setAttribute('stroke-width', '16');
    glow.setAttribute('stroke-linecap', 'round');

    const beam = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    beam.setAttribute('x1', x1); beam.setAttribute('y1', y1);
    beam.setAttribute('x2', x2); beam.setAttribute('y2', y2);
    beam.setAttribute('stroke', '#fef08a');
    beam.setAttribute('stroke-width', '6');
    beam.setAttribute('stroke-linecap', 'round');

    const impact = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    impact.setAttribute('cx', x2); impact.setAttribute('cy', y2);
    impact.setAttribute('r', '18');
    impact.setAttribute('fill', 'rgba(254,240,138,0.45)');
    impact.setAttribute('stroke', '#facc15');
    impact.setAttribute('stroke-width', '3');

    svg.appendChild(glow);
    svg.appendChild(beam);
    svg.appendChild(impact);
    layer.appendChild(svg);

    svg.animate([
      { opacity: 0 },
      { opacity: 1, offset: 0.2 },
      { opacity: 1, offset: 0.75 },
      { opacity: 0 }
    ], { duration: 750, easing: 'ease-out' });

    await sleepMs(750);
    svg.remove();
  };

  window.playBarrierAnim = function (targetUnit) {
    const stage = document.getElementById('battle-stage');
    const layer = document.getElementById('floating-texts-layer');
    const anchor = document.getElementById(`${targetUnit.side}-slot-${targetUnit.slot}`);
    if (!stage || !layer || !anchor) return;
    const s = stage.getBoundingClientRect();
    const r = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.style.cssText = `position:absolute;left:${r.left - s.left + r.width / 2 - 36}px;top:${r.top - s.top + r.height / 2 - 36}px;width:72px;height:72px;border-radius:999px;border:2px solid rgba(186,230,253,0.95);background:radial-gradient(circle at 50% 65%, rgba(56,189,248,0.45), rgba(255,255,255,0.12) 70%, transparent);pointer-events:none;z-index:44;`;
    layer.appendChild(el);
    el.animate([
      { transform: 'scale(0.55)', opacity: 0.95 },
      { transform: 'scale(1.18)', opacity: 0.65, offset: 0.55 },
      { transform: 'scale(1.35)', opacity: 0 }
    ], { duration: 680, easing: 'ease-out' });
    setTimeout(() => el.remove(), 700);
  };

  window.playFireballHitAnim = async function (sourceUnit, targetUnit, hitIndex = 1, totalHits = 1) {
    const stage = document.getElementById('battle-stage');
    const layer = document.getElementById('floating-texts-layer');
    if (!stage || !layer || !sourceUnit || !targetUnit) return;
    const s = stage.getBoundingClientRect();
    const srcEl = document.getElementById(`${sourceUnit.side}-slot-${sourceUnit.slot}`);
    const dstEl = document.getElementById(`${targetUnit.side}-slot-${targetUnit.slot}`);
    if (!srcEl || !dstEl) return;

    const r1 = srcEl.getBoundingClientRect();
    const r2 = dstEl.getBoundingClientRect();
    const x1 = r1.left - s.left + r1.width / 2;
    const y1 = r1.top - s.top + r1.height / 2;
    const x2 = r2.left - s.left + r2.width / 2;
    const y2 = r2.top - s.top + r2.height / 2;

    const ball = document.createElement('div');
    ball.style.cssText = `
      position:absolute;
      left:${x1 - 14}px;
      top:${y1 - 14}px;
      width:28px;
      height:28px;
      border-radius:999px;
      background:radial-gradient(circle at 35% 35%, #fef08a 0%, #f97316 45%, #dc2626 85%, rgba(127,29,29,0.2) 100%);
      box-shadow:0 0 18px 6px rgba(249,115,22,0.85), 0 0 8px 2px rgba(254,240,138,0.95);
      pointer-events:none;
      z-index:48;
    `;
    layer.appendChild(ball);

    const dx = x2 - x1;
    const dy = y2 - y1;
    const arcLift = (hitIndex % 2 === 0 ? -18 : -34);
    await ball.animate([
      { transform: 'translate(0px, 0px) scale(0.75)', opacity: 0.9 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 + arcLift}px) scale(1.15)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.95)`, opacity: 1 }
    ], { duration: 280, easing: 'ease-in' }).finished;
    ball.remove();

    const burst = document.createElement('div');
    burst.style.cssText = `
      position:absolute;
      left:${x2 - 28}px;
      top:${y2 - 28}px;
      width:56px;
      height:56px;
      border-radius:999px;
      background:radial-gradient(circle, rgba(254,240,138,0.95) 0%, rgba(249,115,22,0.75) 50%, rgba(220,38,38,0) 80%);
      border:2px solid rgba(254,215,170,0.9);
      pointer-events:none;
      z-index:49;
    `;
    layer.appendChild(burst);
    await burst.animate([
      { transform: 'scale(0.4)', opacity: 1 },
      { transform: 'scale(1.35)', opacity: 0.85, offset: 0.55 },
      { transform: 'scale(1.75)', opacity: 0 }
    ], { duration: 220, easing: 'ease-out' }).finished;
    burst.remove();
  };

  const origAddStatus = Battle.addStatus.bind(Battle);
  Battle.addStatus = function (target, key, duration = 1, stacks = 1, source = null) {
    const res = origAddStatus(target, key, duration, stacks, source);
    if (key === 'stun') setTimeout(() => window.syncPersistentStunEffects(), 30);
    return res;
  };

  const origRenderBoard = Battle.renderBoard.bind(Battle);
  Battle.renderBoard = function () {
    origRenderBoard();
    window.syncPersistentStunEffects();
  };

  const origPerformSkill = Battle.performSkill.bind(Battle);
  Battle.performSkill = async function (attacker, skillKey, target) {
    const sk = attacker.hero.skills[skillKey];
    const descLower = (sk.desc || '').toLowerCase();

    if (descLower.includes('1 jalur') || descLower.includes('sebaris') || descLower.includes('samping')) {
      const rowGroup = target.slot <= 2 ? [0, 1, 2] : [3, 4, 5];
      const rowTargets = this.getEnemies(attacker).filter((e) => e.uid !== target.uid && rowGroup.includes(e.slot));
      if (rowTargets.length > 0) {
        await window.playRowPinkBlackLightningAnim(attacker, rowTargets);
      }
    }

    const isMindControl =
      descLower.includes('kendalikan') ||
      descLower.includes('adu domba') ||
      descLower.includes('paksa ') ||
      (descLower.includes('perintah') && descLower.includes('musuh'));

    if (isMindControl) {
      const enemies = this.getEnemies(attacker).filter((e) => e.uid !== target.uid);
      const allies = this.getAllies(attacker).filter((a) => a.uid !== attacker.uid);

      if (descLower.includes('2 musuh') && enemies.length >= 2) {
        await window.playSwordPierceAnim(target, 'front');
        await sleepMs(500);
        await window.playSwordPierceAnim(target, 'front');
      } else if (enemies.length >= 1 && allies.length >= 1) {
        await window.playSwordPierceAnim(target, 'front');
        await sleepMs(500);
        await window.playSwordPierceAnim(target, 'back');
      }
    }

    return origPerformSkill(attacker, skillKey, target);
  };
})();

(function injectStatusIconsFixCss() {
  const old = document.getElementById('status-icons-fix-style');
  if (old) old.remove();
  const st = document.createElement('style');
  st.id = 'status-icons-fix-style';
  st.textContent = `
    .unit-card {
      position: relative !important;
      overflow: visible !important;
    }
    .status-side {
      position: absolute !important;
      top: 50% !important;
      bottom: auto !important;
      transform: translateY(-50%) !important;
      display: flex !important;
      flex-direction: column !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 3px !important;
      z-index: 30 !important;
      pointer-events: auto !important;
      max-height: none !important;
      min-width: 22px !important;
    }
    /* Menempel langsung di tepi kartu karakter seperti badge Stealth Loki */
    .status-side.status-left {
      left: -12px !important;
      right: auto !important;
    }
    .status-side.status-right {
      right: -12px !important;
      left: auto !important;
    }
    .st-icon-25d, .st-badge {
      position: relative !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 22px !important;
      height: 22px !important;
      min-width: 22px !important;
      min-height: 22px !important;
      border-radius: 999px !important;
      border: 1.5px solid rgba(255,255,255,0.75) !important;
      background-color: #0f172a !important;
      box-shadow: 0 2px 6px rgba(0,0,0,0.75) !important;
      font-size: 11px !important;
      line-height: 1 !important;
      color: #fff !important;
      overflow: visible !important;
    }
    .st-icon-25d.has-sprite {
      background-color: #09090b !important;
    }
    .st-icon-25d.buff-common, .st-badge.buff-common { border-color: #22c55e !important; box-shadow: 0 0 6px rgba(34,197,94,0.7) !important; }
    .st-icon-25d.buff-special, .st-badge.buff-special { border-color: #38bdf8 !important; box-shadow: 0 0 6px rgba(56,189,248,0.7) !important; }
    .st-icon-25d.debuff-common, .st-badge.debuff-common { border-color: #ef4444 !important; box-shadow: 0 0 6px rgba(239,68,68,0.7) !important; }
    .st-icon-25d.debuff-special, .st-badge.debuff-special { border-color: #eab308 !important; box-shadow: 0 0 6px rgba(234,179,8,0.7) !important; }
    .st-fallback-label {
      font-size: 11px;
      pointer-events: none;
      line-height: 1;
      filter: drop-shadow(0 1px 2px #000);
    }
    .st-dur-num {
      position: absolute !important;
      right: -4px !important;
      bottom: -4px !important;
      min-width: 11px !important;
      height: 11px !important;
      padding: 0 2px !important;
      border-radius: 999px !important;
      background: #09090b !important;
      border: 1px solid rgba(255,255,255,0.75) !important;
      color: #fef08a !important;
      font-size: 8px !important;
      font-weight: 800 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      line-height: 1 !important;
    }
    .st-stack-num {
      position: absolute !important;
      left: -4px !important;
      top: -4px !important;
      min-width: 12px !important;
      height: 11px !important;
      padding: 0 2px !important;
      border-radius: 999px !important;
      background: #1d4ed8 !important;
      border: 1px solid #bfdbfe !important;
      color: #ffffff !important;
      font-size: 7.5px !important;
      font-weight: 800 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      line-height: 1 !important;
    }
  `;
  document.head.appendChild(st);
})();