/* ==========================================================================
   MAVERICK BATTLEFIGHT v1.0 — CORE COMBAT & UI ENGINE
   Created & Designed by Ramdana Damarjati
   ========================================================================== */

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
    const labelMap = { medium: 'MEDIUM', hard: 'SULIT', expert: 'EXPERT' };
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
      'Keluar dari Maverick Battlefight v1.0?',
      'Terima kasih telah bermain game karya Ramdana Damarjati. Apakah Anda yakin ingin menutup permainan?',
      [
        { text: 'Batal', cls: 'btn-secondary', action: () => this.closeModal() },
        { text: 'Ya, Keluar', cls: 'btn-danger', action: () => {
            SoundEngine.stopBgm();
            window.close();
            document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:#0b0e17;color:#f59e0b;text-align:center;"><h1>MAVERICK BATTLEFIGHT v1.0</h1><p style="color:#94a3b8;">Created by Ramdana Damarjati — Sesi permainan ditutup.</p><button onclick="location.reload()" style="padding:10px 20px;border-radius:8px;background:#f59e0b;font-weight:700;cursor:pointer;">Muat Ulang Game</button></div>';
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
          <p>• <strong>Loki Hitam (Impostor):</strong> Saat Loki gugur, ia bangkit di slot ke-6 sisi papan musuh selama 3 giliran dan dikendalikan pemain untuk menyerang musuh dengan mengabaikan Taunt & Stealth.</p>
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
      <div class="standing-figure-wrap"><div class="standing-aura"></div><div class="standing-figure">${hero.sprite}</div></div>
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
        el.innerHTML = `<div class="slot-avatar">${h.sprite}</div><div class="slot-name">${h.name}</div><div style="font-size:0.62rem;color:#94a3b8;">${h.role}</div>`;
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
        card.innerHTML = `<div class="hero-face">${h.sprite}</div><div class="hero-pick-name">${h.name}</div><div class="hero-pick-origin">${h.origin}</div>`;
        card.onclick = () => this.toggleHero(h.id);
        grid.appendChild(card);
      });
      group.appendChild(grid);
      container.appendChild(group);
    });
  }
};

const Battle = {
  units: [], turnCount: 1, speedMult: 1, activeUnit: null, selectedSkillKey: 'basic', isBusy: false, isOver: false,
    ADJACENT_MAP: {
    0: new Array(1, 3),
    1: new Array(0, 2, 3, 4),
    2: new Array(1, 4),
    3: new Array(0, 1, 4),
    4: new Array(1, 2, 3),
    5: new Array(2, 4)
  },


  setSpeed(mult, btn) {
    this.speedMult = mult;
    document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
  },
  wait(ms) { return new Promise(res => setTimeout(res, Math.max(80, ms / this.speedMult))); },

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
      focus: hero.focus, res: hero.res, speedBar: 0, specEnergy: hero.specStart, ultEnergy: hero.ultStart,
      statuses: [], prdMisses: 0, flags: {}
    };
  },

  start(reuseEnemies = false) {
    this.isOver = false; this.isBusy = false; this.turnCount = 1; this.units = [];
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
      if (id === 'loki') { this.addStatus(u, 'evade', 1, 2); this.addStatus(u, 'stealth', 1); }
      if (id === 'morrigan') { this.addStatus(u, 'evade', 1, 1); this.addStatus(u, 'regeneration', 2, 2); }
    });
  },

  log(msg, important = false) {
    const div = document.createElement('div');
    div.className = `log-entry ${important ? 'important' : ''}`;
    div.textContent = `• ${msg}`;
    document.getElementById('battle-log-list').prepend(div);
  },

  floatText(unit, text, color = '#ffffff') {
    const anchor = document.getElementById(`${unit.side}-slot-${unit.slot}`);
    const stage = document.getElementById('battle-stage');
    if (!anchor || !stage) return;
    const rect = anchor.getBoundingClientRect(), sRect = stage.getBoundingClientRect();
    const pop = document.createElement('div');
    pop.className = 'float-pop';
    pop.style.left = `${rect.left - sRect.left + 20}px`;
    pop.style.top = `${rect.top - sRect.top + 10}px`;
    pop.style.color = color;
    pop.textContent = text;
    document.getElementById('floating-texts-layer').appendChild(pop);
    setTimeout(() => pop.remove(), 1100);
  },

  getAllies(u) { return this.units.filter(x => x.alive && x.side === u.side); },
  getEnemies(u) { return this.units.filter(x => x.alive && x.side !== u.side); },
  hasStatus(u, key) { return u.statuses.some(s => s.key === key && s.duration > 0); },
  getStatusStacks(u, key) { const f = u.statuses.find(s => s.key === key); return f ? (f.stacks || 1) : 0; },

  getEffectiveSpeed(u) {
    let spd = u.baseSpeed;
    if (this.hasStatus(u, 'speed_up')) spd *= 1.30;
    if (this.hasStatus(u, 'slow')) spd *= 0.70;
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

  getEffectiveArmor(u) {
    let arm = u.baseArmor;
    if (this.hasStatus(u, 'defense_up')) arm *= 1.50;
    if (this.hasStatus(u, 'defense_down')) arm *= 0.50;
    return Math.max(0, Math.round(arm));
  },

  addBarrier(u, amount) {
    if (!u.alive || amount <= 0) return;
    u.barrier = Math.min(Math.round(u.maxHp * 0.50), u.barrier + amount);
    this.floatText(u, `+${amount} Barrier`, '#38bdf8');
  },

  healUnit(u, amount, bypass = false) {
    if (!u.alive || amount <= 0) return;
    if (!bypass && (this.hasStatus(u, 'heal_block') || this.hasStatus(u, 'trauma'))) { this.floatText(u, 'Heal Blocked!', '#ef4444'); return; }
    const actual = Math.min(u.maxHp - u.hp, Math.round(amount));
    if (actual > 0) { u.hp += actual; this.floatText(u, `+${actual}`, '#4ade80'); }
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
      const hasPrec = source && this.hasStatus(source, 'precision');
      if (!hasPrec && this.hasStatus(target, 'deflect')) { this.consumeStack(target, 'deflect', 1); if (Math.random() < 0.60) return false; }
      if (!hasPrec && source && Math.random() > Math.max(0.15, Math.min(0.95, source.focus / (source.focus + target.res) + 0.35))) return false;
    }
    const existing = target.statuses.find(s => s.key === key);
    if (existing) {
      if (def.stack) existing.stacks = Math.min(def.max || 5, (existing.stacks || 1) + stacks);
      existing.duration = Math.max(existing.duration, duration);
    } else {
      target.statuses.push({ key, duration, stacks: def.stack ? Math.min(def.max || 5, stacks) : 1 });
    }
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
      attacker.statuses = attacker.statuses.filter(s => s.key !== 'blind');
      this.floatText(target, 'MISS!', '#94a3b8');
      return 0;
    }
    if (!hasPrec && this.hasStatus(target, 'evade')) {
      this.consumeStack(target, 'evade', 1);
      this.floatText(target, 'DODGE!', '#38bdf8');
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
    if (target.barrier > 0) { const abs = Math.min(target.barrier, rem); target.barrier -= abs; rem -= abs; }
    target.hp -= rem;
    this.floatText(target, `${isCrit ? 'CRIT ' : ''}-${finalDmg}`, isCrit ? '#f59e0b' : '#f87171');

    if (target.hp <= 0) {
      if (this.hasStatus(target, 'deathproof')) { target.hp = 1; this.consumeStack(target, 'deathproof', 1); }
      else this.handleUnitDeath(target, attacker);
    } else if (!opts.isReactive && this.hasStatus(target, 'counter')) {
      this.consumeStack(target, 'counter', 1);
      this.dealDamage(target, attacker, 200, { isReactive: true });
    }
    return finalDmg;
  },

  handleUnitDeath(target, killer) {
    const antiRevive = killer && killer.hero.id === 'hades';
    if (!antiRevive && this.hasStatus(target, 'revive_once')) {
      target.statuses = []; target.hp = Math.round(target.maxHp * 0.75); target.speedBar = Math.max(0, target.speedBar - 50);
      this.log(`${target.hero.name} bangkit kembali!`, true);
      return;
    }
    target.hp = 0; target.alive = false; target.statuses = [];
    this.log(`${target.hero.name} gugur!`, true);
    if (target.hero.id === 'loki' && !target.isImpostor) {
      const imp = this.createUnitInstance(target.hero, 'enemy', 5);
      imp.isImpostor = true; imp.impostorTurns = 3; imp.baseSpeed = 130; imp.speedBar = 80;
      this.addStatus(imp, 'deathproof', 3, 3); this.addStatus(imp, 'offense_up', 3); this.addStatus(imp, 'defense_up', 3);
      this.units = this.units.filter(u => !(u.side === 'enemy' && u.slot === 5));
      this.units.push(imp);
      document.getElementById('enemy-slot-5').classList.remove('hidden');
      this.log(`🃏 LOKI HITAM (IMPOSTOR) muncul di sisi musuh selama 3 giliran!`, true);
    }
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
    const pAlive = this.units.some(u => u.alive && u.side === 'player');
    const eAlive = this.units.some(u => u.alive && u.side === 'enemy' && !u.isImpostor);
    if (!pAlive || !eAlive) {
      this.isOver = true;
      UI.showModal(pAlive ? '🏆 KEMENANGAN!' : '💀 KEKALAHAN!', pAlive ? 'Tim Anda menang!' : 'Tim Anda gugur!', [
        { text: '🔄 Tanding Ulang', cls: 'btn-primary', action: () => { UI.closeModal(); this.start(true); } },
        { text: '👥 Ganti Hero', cls: 'btn-secondary', action: () => { UI.closeModal(); UI.showScreen('screen-draft'); } },
        { text: '🎲 Musuh Baru', cls: 'btn-secondary', action: () => { UI.closeModal(); this.start(false); } }
      ]);
      return;
    }
    while (true) {
      const ready = this.units.filter(u => u.alive && u.speedBar >= 100).sort((a, b) => b.speedBar - a.speedBar);
      if (ready.length > 0) { await this.startUnitTurn(ready[0]); return; }
      this.units.forEach(u => { if (u.alive) u.speedBar += this.getEffectiveSpeed(u) * 0.08; });
    }
  },

  async startUnitTurn(unit) {
    this.activeUnit = unit;
    unit.speedBar = Math.max(0, unit.speedBar - 100);
    document.getElementById('battle-turn-counter').textContent = `GILIRAN ${this.turnCount++}`;
    unit.specEnergy = Math.min(unit.hero.specCost, unit.specEnergy + 1);
    unit.ultEnergy = Math.min(unit.hero.ultCost, unit.ultEnergy + 1);
    if (this.hasStatus(unit, 'stun')) { this.tickUnitStatuses(unit); this.renderBoard(); await this.wait(500); this.nextTick(); return; }
    this.selectedSkillKey = 'basic';
    this.renderBoard();
    if (unit.side === 'player' || unit.isImpostor) { this.isBusy = false; this.renderSkillBar(unit); }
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
  },
  selectSkill(key) {
    if (!this.isBusy && this.activeUnit) {
      SoundEngine.sfxSelect();
      this.selectedSkillKey = key;
      this.renderSkillBar(this.activeUnit);
    }
  },

  async executePlayerAction(target) {
    if (this.isBusy || !this.activeUnit || !this.getValidTargets(this.activeUnit).some(v => v.uid === target.uid)) return;
    this.isBusy = true;
    document.getElementById('skill-tooltip').classList.add('hidden');
    await this.performSkill(this.activeUnit, this.selectedSkillKey, target);
    this.tickUnitStatuses(this.activeUnit);
    this.renderBoard();
    await this.wait(400);
    this.nextTick();
  },

  async performSkill(attacker, skillKey, target) {
    const sk = attacker.hero.skills[skillKey];
    this.log(`${attacker.hero.name} memakai [${sk.name}] → ${target.hero.name}!`, skillKey === 'ultimate');
    if (skillKey === 'ultimate') { SoundEngine.sfxUltimate(); attacker.ultEnergy = 0; }
    else if (skillKey === 'special') { SoundEngine.sfxBuff(); attacker.specEnergy = 0; }
    const mult = skillKey === 'ultimate' ? 420 : (skillKey === 'special' ? 320 : 240);
    this.dealDamage(attacker, target, mult, { piercing: skillKey === 'ultimate' });
    if (attacker.hero.id === 'loki' && !attacker.isImpostor) {
      attacker.hp = Math.max(1, attacker.hp - Math.round(attacker.maxHp * 0.08));
    }
  },

  renderBoard() {
    this.units.forEach(u => {
      const anchor = document.getElementById(`${u.side}-slot-${u.slot}`);
      if (!anchor) return;
      const isTurn = this.activeUnit && this.activeUnit.uid === u.uid;
      const isTargetable = (this.activeUnit && (this.activeUnit.side === 'player' || this.activeUnit.isImpostor) && !this.isBusy) && this.getValidTargets(this.activeUnit).some(v => v.uid === u.uid);
      const badges = u.statuses.map(s => { const d = STATUS_DEFS[s.key]; return d ? `<span class="st-badge ${d.cat}">${d.short}${s.duration}</span>` : ''; }).join('');
      anchor.innerHTML = `<div class="unit-card ${u.side} ${u.isImpostor ? 'impostor' : ''} ${isTurn ? 'is-turn' : ''} ${isTargetable ? 'targetable' : ''} ${!u.alive ? 'dead' : ''}" onclick="Battle.onUnitClicked('${u.uid}')"><div class="status-overhead">${badges}</div><div class="unit-sprite">${u.hero.sprite}</div><div class="unit-name">${u.hero.name}</div><div class="bars-wrap"><div class="bar-bg"><div class="hp-fill" style="width:${Math.max(0,(u.hp/u.maxHp)*100)}%"></div></div><div class="bar-bg" style="height:4px;"><div class="sb-fill" style="width:${Math.min(100,u.speedBar)}%"></div></div></div><div class="hp-num">${u.hp}/${u.maxHp}</div></div>`;
    });
    const sorted = this.units.filter(u => u.alive).map(u => ({ u, eta: Math.max(0, (100 - u.speedBar) / this.getEffectiveSpeed(u)) })).sort((a, b) => a.eta - b.eta);
    document.getElementById('turn-order-list').innerHTML = sorted.map(({ u }) => `<div class="turn-item ${u.side}"><span>${u.hero.sprite}</span><div style="flex:1;overflow:hidden;"><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${u.hero.name}</div><div class="turn-sb-bar"><div class="turn-sb-fill" style="width:${Math.min(100,u.speedBar)}%"></div></div></div></div>`).join('');
  },

  onUnitClicked(uid) {
    const t = this.units.find(u => u.uid === uid);
    if (t) this.executePlayerAction(t);
  },

  renderSkillBar(u) {
    document.getElementById('active-unit-banner').textContent = `${u.hero.name} (${u.hero.role}) — Pilih Skill lalu Klik Target Musuh`;
    const blocked = this.hasStatus(u, 'ability_block');
    const btns = [
      { key: 'basic', label: 'BASIC', energy: 'Gratis', ready: true, skill: u.hero.skills.basic },
      { key: 'special', label: 'SPECIAL', energy: `${u.specEnergy}/${u.hero.specCost}`, ready: !blocked && u.specEnergy >= u.hero.specCost, skill: u.hero.skills.special },
      { key: 'ultimate', label: 'ULTIMATE', energy: `${u.ultEnergy}/${u.hero.ultCost}`, ready: !blocked && u.ultEnergy >= u.hero.ultCost, skill: u.hero.skills.ultimate }
    ];
    const c = document.getElementById('skill-buttons-container');
    c.innerHTML = '';
    btns.forEach(b => {
      const btn = document.createElement('button');
      btn.className = `skill-btn ${this.selectedSkillKey === b.key ? 'selected-skill' : ''}`;
      btn.disabled = !b.ready;
      btn.innerHTML = `<span class="skill-energy-badge">${b.energy}</span><span class="skill-icon">${b.skill.icon}</span><span class="skill-label">${b.label}</span>`;
      btn.onclick = () => this.selectSkill(b.key);
      btn.onmouseenter = () => { document.getElementById('tooltip-name').textContent = b.skill.name; document.getElementById('tooltip-cost').textContent = `Energi: ${b.energy}`; document.getElementById('tooltip-desc').textContent = b.skill.desc; document.getElementById('skill-tooltip').classList.remove('hidden'); };
      btn.onmouseleave = () => document.getElementById('skill-tooltip').classList.add('hidden');
      c.appendChild(btn);
    });
  }
};

window.addEventListener('DOMContentLoaded', () => Game.init());


