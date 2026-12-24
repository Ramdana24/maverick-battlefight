/* ==========================================================================
   MAVERICK BATTLEFIGHT v1.0 — DATABASE & STATUS DEFINITIONS
   Created & Designed by Ramdana Damarjati
   ========================================================================== */

const STATUS_DEFS = {
  // 1. EFEK POSITIF UMUM (HIJAU - buff-common)
  offense_up:   { name: 'Offense Up',   short: 'ATK↑', cat: 'buff-common', desc: 'Meningkatkan Damage sebesar +50%.' },
  defense_up:   { name: 'Defense Up',   short: 'DEF↑', cat: 'buff-common', desc: 'Meningkatkan Armor sebesar +50%.' },
  speed_up:     { name: 'Speed Up',     short: 'SPD↑', cat: 'buff-common', desc: 'Meningkatkan Speed sebesar +30%.' },
  evade:        { name: 'Evade',        short: 'EVD',  cat: 'buff-common', stack: true, max: 5, desc: 'Mengelak 100% dari 1 serangan berikutnya (maksimal 5 stack).' },
  deflect:      { name: 'Deflect',      short: 'DFL',  cat: 'buff-common', stack: true, max: 5, desc: 'Memberikan 60% peluang menangkis efek negatif yang masuk (berkurang 1 stack saat menahan).' },
  regeneration: { name: 'Regeneration', short: 'REG',  cat: 'buff-common', stack: true, max: 5, desc: 'Memulihkan +10% Max HP pada awal giliran (maksimal 5 stack).' },
  counter:      { name: 'Counter',      short: 'CNT',  cat: 'buff-common', stack: true, max: 5, desc: 'Menyerang balik musuh dengan Basic Skill saat diserang (maksimal 5 stack).' },
  taunt:        { name: 'Taunt',        short: 'TNT',  cat: 'buff-common', desc: 'Memaksa musuh menargetkan karakter ini terlebih dahulu.' },
  stealth:      { name: 'Stealth',      short: 'STL',  cat: 'buff-common', desc: 'Tidak dapat ditargetkan langsung kecuali semua musuh yang hidup juga Stealth.' },
  immunity:     { name: 'Immunity',     short: 'IMM',  cat: 'buff-common', desc: 'Kebal dari semua efek negatif baru (tidak menghapus yang sudah ada).' },
  safeguard:    { name: 'Safeguard',    short: 'SFG',  cat: 'buff-common', desc: 'Mencegah semua efek positif pada karakter ini dihapus atau dibalik.' },
  deathproof:   { name: 'Deathproof',   short: 'DTH',  cat: 'buff-common', stack: true, max: 5, desc: 'Menahan serangan mematikan dan menyisakan 1 HP (berkurang 1 stack).' },

  // 2. EFEK POSITIF SPESIAL (BIRU - buff-special)
  barrier:      { name: 'Barrier',      short: 'BAR',  cat: 'buff-special', desc: 'Perisai pelindung HP tambahan (maksimal 50% Max HP).' },
  precision:    { name: 'Precision',    short: 'PRC',  cat: 'buff-special', desc: 'Serangan tidak dapat dielak (Evade) dan peluang efek negatif +100%.' },
  insurance:    { name: 'Insurance',    short: 'INS',  cat: 'buff-special', desc: 'Jika efek positif dihapus/dibalik, mengembalikan hingga 3 buff acak dan memulihkan 5% HP per buff.' },
  revive_once:  { name: 'Revive Once',  short: 'REV',  cat: 'buff-special', desc: 'Bangkit kembali 1x saat gugur dengan 75% Max HP (-50% Speed Bar).' },

  // 3. EFEK NEGATIF UMUM (MERAH - debuff-common)
  trauma:        { name: 'Trauma',        short: 'TRM', cat: 'debuff-common', desc: 'Mencegah efek pemulihan HP (Heal/Restore), tetapi regenerasi/barrier tetap berjalan.' },
  disrupt:       { name: 'Disrupt',       short: 'DSR', cat: 'debuff-common', desc: 'Mencegah karakter menerima efek positif baru.' },
  defense_down:  { name: 'Defense Down',  short: 'DEF↓',cat: 'debuff-common', desc: 'Menurunkan Armor sebesar -50%.' },
  offense_down:  { name: 'Offense Down',  short: 'ATK↓',cat: 'debuff-common', desc: 'Menurunkan Damage sebesar -50%.' },
  slow:          { name: 'Slow',          short: 'SLW', cat: 'debuff-common', desc: 'Menurunkan Speed sebesar -30%.' },
  bleed:         { name: 'Bleed',         short: 'BLD', cat: 'debuff-common', stack: true, max: 5, desc: 'Mengurangi 5% Max HP setiap awal giliran (maksimal 5 stack).' },
  ability_block: { name: 'Ability Block', short: 'ABL', cat: 'debuff-common', desc: 'Mengunci penggunaan Special dan Ultimate (hanya bisa Basic).' },
  blind:         { name: 'Blind',         short: 'BLN', cat: 'debuff-common', desc: 'Serangan berikutnya dipastikan meleset (100% miss).' },
  heal_block:    { name: 'Heal Block',    short: 'HLB', cat: 'debuff-common', desc: 'Memblokir semua bentuk pemulihan HP termasuk Regeneration dan Lifesteal.' },
  stun:          { name: 'Stun',          short: 'STN', cat: 'debuff-common', desc: 'Melewati 1 giliran penuh dan tidak bisa melakukan Counter/Assist.' },
  silent:        { name: 'Silent',        short: 'SLN', cat: 'debuff-common', desc: 'Menonaktifkan seluruh efek Passive sementara.' },

  // 4. EFEK NEGATIF SPESIAL (KUNING - debuff-special)
  corrupt: { name: 'Corrupt', short: 'CRP', cat: 'debuff-special', desc: 'Memangkas jumlah efek positif baru yang masuk menjadi 50% + 1 acak.' },
  limited: { name: 'Limited', short: 'LMT', cat: 'debuff-special', desc: 'Membatasi maksimal 3 efek positif aktif; sisanya dikurangi durasinya 5 giliran.' },
  tragedy: { name: 'Tragedy', short: 'TRG', cat: 'debuff-special', desc: 'Mencegah penyebaran efek positif, perpanjangan efek negatif, dan pencurian HP.' }
};

const ARENA_LOCATIONS = [
  { id: 'sky_peak',    name: '🏔️ Puncak Awan Kuno',     bg: 'radial-gradient(circle at 50% 25%, #1e3a5f 0%, #0c1629 65%, #070b14 100%)' },
  { id: 'crystal_f',   name: '💎 Hutan Kristal Abadi',  bg: 'radial-gradient(circle at 50% 30%, #134e4a 0%, #092426 65%, #050f12 100%)' },
  { id: 'stone_ruins', name: '🏛️ Reruntuhan Pilar Batu', bg: 'radial-gradient(circle at 50% 25%, #44403c 0%, #1c1917 65%, #0c0a09 100%)' },
  { id: 'lava_valley', name: '🌋 Lembah Lava Purba',    bg: 'radial-gradient(circle at 50% 30%, #7f1d1d 0%, #2b0c0c 65%, #0f0505 100%)' },
  { id: 'astral_gard', name: '🌌 Taman Bintang Astral', bg: 'radial-gradient(circle at 50% 25%, #3b0764 0%, #17082b 65%, #090412 100%)' },
  { id: 'golden_sand', name: '🏜️ Lautan Pasir Emas',    bg: 'radial-gradient(circle at 50% 30%, #78350f 0%, #291407 65%, #0f0703 100%)' }
];

const CHALLENGE_MODIFIERS = [
  { id: 'hp_boost',      name: 'Titan Endurance',    desc: 'Seluruh karakter musuh mendapatkan +40% Max HP tambahan di awal pertarungan.' },
  { id: 'dmg_boost',     name: 'Berserker Fury',     desc: 'Seluruh karakter musuh mendapatkan +25% Damage tambahan.' },
  { id: 'martyr_clean',  name: "Martyr's Cleansing", desc: 'Setiap kali 1 musuh gugur, seluruh efek negatif pada musuh yang tersisa dihapus.' },
  { id: 'ult_blind',     name: 'Eclipse Curse',      desc: 'Setiap kali karakter kita menggunakan Ultimate, ia terkena Blind (1 giliran).' },
  { id: 'low_healblock', name: 'Mortal Frailty',     desc: 'Setiap kali HP sekutu turun di bawah 25%, ia otomatis terkena Heal Block (2 giliran).' },
  { id: 'spec_ablock',   name: 'Silence Tax',        desc: 'Setiap kali karakter kita menggunakan Special, ia terkena Ability Block (1 giliran).' },
  { id: 'enemy_barrier', name: 'Aegis Vanguard',     desc: 'Seluruh karakter musuh memulai pertandingan dengan Barrier sebesar 20% Max HP.' },
  { id: 'enemy_speed',   name: 'Chrono Haste',       desc: 'Seluruh karakter musuh mendapatkan +15% Speed dasar tambahan.' }
];
const HERO_DATABASE = [
  // ================= 1. TANKER (8 HERO) =================
  {
    id: 'kumbakarna', name: 'Kumbakarna', origin: 'Mitologi Nusantara', role: 'Tanker', sprite: '👹',
    design: 'Raksasa berzirah perunggu dengan kapak perang kembar yang membalas setiap pukulan lawan.',
    hp: 14800, dmg: 950, armor: 640, speed: 98, focus: 900, res: 1350,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 4,
    skills: {
      basic: { name: 'Kapak Pembalas', icon: '🪓', desc: 'Serang target utama sebesar 220% Damage dan terapkan 1 Bleed.' },
      special: { name: 'Amarah Raksasa', icon: '🔥', desc: 'Hapus semua efek negatif pada diri sendiri, pulihkan 5% HP per efek negatif yang dihapus, dapatkan Taunt (2 giliran) & Defense Up (2 giliran), lalu serang target utama 300% Piercing Damage dan terapkan Blind (1 giliran).' },
      ultimate: { name: 'Tebasan Murka', icon: '💥', desc: 'Serang target utama sebesar 250% Piercing Damage + 25% per efek positif diri sendiri, lalu terapkan Limited (2 giliran).' },
      passive: { name: 'Kulit Baja', icon: '🛡️', desc: 'Jika diserang, Counter dengan Basic + 50% Piercing. Saat HP <35% pertama kali, hapus Heal Block lalu dapatkan Defense Up (2) & 2 Regeneration.' }
    }
  },
  {
    id: 'atlas', name: 'Atlas', origin: 'Mitologi Yunani', role: 'Tanker', sprite: '🗿',
    design: 'Titan perkasa pemikul pilar granit yang menghentak bumi untuk memicu gempa area.',
    hp: 14200, dmg: 920, armor: 600, speed: 95, focus: 1150, res: 1300,
    specStart: 2, specCost: 4, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Hantaman Granit', icon: '🪨', desc: 'Serang target utama sebesar 200% Damage dan terapkan Offense Down (1 giliran).' },
      special: { name: 'Retakan Pilar', icon: '🌋', desc: 'Hapus 2 efek positif pada target utama, serang 400% Damage, dan terapkan Stun (1 giliran).' },
      ultimate: { name: 'Gempa Langit', icon: '🌍', desc: 'Hapus 1 efek positif semua musuh, serang semua musuh 300% + 50% Damage per musuh, terapkan Slow (2), lalu dapatkan Taunt (1) & 2 Deathproof.' },
      passive: { name: 'Penopang Dunia', icon: '🏛️', desc: 'Saat muncul dapatkan Taunt (1) & Defense Up (1). Serangan punya 25% peluang Stun musuh acak. Saat gugur beri +1 energi Special & Ultimate ke sekutu sekitar.' }
    }
  },
  {
    id: 'geb', name: 'Geb', origin: 'Mitologi Mesir', role: 'Tanker', sprite: '🐊',
    design: 'Dewa bumi berkulit batu pasir berlapis emas dengan kristal pelindung sekutu terluka.',
    hp: 13800, dmg: 980, armor: 580, speed: 104, focus: 1100, res: 1320,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Tinju Gurun', icon: '🏜️', desc: 'Serang target utama sebesar 300% Damage, lalu dapatkan Defense Up (1 giliran).' },
      special: { name: 'Batu Pembungkam', icon: '🔇', desc: 'Serang target utama sebesar 300% Damage, lalu terapkan Silent (1 giliran) dan Ability Block (1 giliran).' },
      ultimate: { name: 'Benteng Firaun', icon: '🏯', desc: 'Serang semua musuh sebesar 400% Damage, salin semua efek positif semua musuh ke diri sendiri, kemudian dapatkan Taunt (2 giliran).' },
      passive: { name: 'Perisai Bumi', icon: '💎', desc: 'Dapatkan 25% Damage Reduction selama HP >70%. Jika ada sekutu HP <50%, dapatkan Taunt (1 giliran), 2 Deflect, dan 2 Regeneration.' }
    }
  },
  {
    id: 'fafnir', name: 'Fafnir', origin: 'Mitologi Nordik', role: 'Tanker', sprite: '🐉',
    design: 'Panglima bersisik naga baja gelap dengan perisai rune kuno dan regenerasi tinggi.',
    hp: 14500, dmg: 1000, armor: 650, speed: 96, focus: 1100, res: 1350,
    specStart: 2, specCost: 4, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Cakar Naga', icon: '爪', desc: 'Serang target utama sebesar 250% Damage, terapkan Offense Down (1) dan Defense Down (1).' },
      special: { name: 'Napas Terkutuk', icon: '🔥', desc: 'Kurangi durasi buff target 1 giliran, serang 300% Damage, terapkan Stun (1), 3 Bleed, dan Trauma (1).' },
      ultimate: { name: 'Raungan Nibelung', icon: '🐲', desc: 'Serang semua musuh sebesar 400% Damage, terapkan Ability Block pada 2 musuh acak, dan Limited (2) pada semua musuh.' },
      passive: { name: 'Sisik Abadi', icon: '🛡️', desc: 'Saat muncul dapatkan Defense Up (2). Setiap giliran pulihkan 20% Max HP. Jika HP <25% dapatkan 20% Damage Reduction.' }
    }
  },
  {
    id: 'osiris', name: 'Osiris', origin: 'Mitologi Mesir', role: 'Tanker', sprite: '🧟',
    design: 'Raja dunia bawah yang menyedot esensi hidup lawan dan bangkit dari kematian.',
    hp: 15000, dmg: 1050, armor: 520, speed: 94, focus: 850, res: 1250,
    specStart: 2, specCost: 4, ultStart: 2, ultCost: 5,
    skills: {
      basic: { name: 'Tongkat Arwah', icon: '🦯', desc: 'Serang target utama sebesar 300% Damage dan curi 5% Max HP target secara permanen (maksimal 25% Max HP).' },
      special: { name: 'Panggilan Duat', icon: '⚰️', desc: 'Kurangi Barrier target 50%, hapus 2 buff target, serang 200% Damage, perintahkan 2 sekutu acak Assist Basic, lalu dapatkan 3 Deflect & 3 Regeneration.' },
      ultimate: { name: 'Penghakiman Jiwa', icon: '⚖️', desc: 'Dapatkan +100% Crit Chance, hapus Barrier target, serang 400% Damage (Piercing jika target Taunt), lalu dapatkan 1 Insurance.' },
      passive: { name: 'Kebangkitan Raja', icon: '⚱️', desc: 'Saat muncul dapatkan Revive Once & Offense Up (2). +20% Crit Chance & 25% Lifesteal. Saat gugur terapkan Slow (2) ke semua musuh.' }
    }
  },
  {
    id: 'ymir', name: 'Ymir', origin: 'Mitologi Nordik', role: 'Tanker', sprite: '🧊',
    design: 'Raksasa gunung batu dan es abadi yang menyerap perisai lawan dan menjaga Support.',
    hp: 15500, dmg: 1080, armor: 680, speed: 90, focus: 950, res: 1400,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Genggaman Es', icon: '❄️', desc: 'Serap seluruh Barrier target utama ke diri sendiri, lalu serang target utama sebesar 350% Damage.' },
      special: { name: 'Benteng Gletser', icon: '🏔️', desc: 'Dapatkan Taunt (2), Defense Up (2), Immunity (2), dan Safeguard (2), lalu pulihkan 25% Max HP diri dan 15% semua sekutu.' },
      ultimate: { name: 'Runtuhan Jotun', icon: '☄️', desc: 'Serang target utama sebesar 600% Damage, terapkan Stun (2), Trauma (2), dan Defense Down (2).' },
      passive: { name: 'Pelindung Purba', icon: '🛡️', desc: 'Jika Support sekutu HP <50%, dapatkan Taunt (1) & 3 Deflect. Jika kena Trauma/Disrupt/Ability Block pulihkan 10% HP. Kebal Stun (ganti Slow 2).' }
    }
  },
  {
    id: 'ares', name: 'Ares', origin: 'Mitologi Yunani', role: 'Tanker', sprite: '🪖',
    design: 'Dewa perang Spartan yang menyedot perisai seluruh musuh dan menghukum percepatan lawan.',
    hp: 14000, dmg: 1040, armor: 610, speed: 100, focus: 1050, res: 1300,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Tombak Perang', icon: '🗡️', desc: 'Serang target utama sebesar 350% Damage, lalu salin dan hapus 1 efek positif pada target utama.' },
      special: { name: 'Phalanx Sparta', icon: '🛡️', desc: 'Dapatkan Taunt (1), Defense Up (1), Immunity (1), dan Deflect (1), lalu serang target utama 400% Damage & Slow (2).' },
      ultimate: { name: 'Amukan Medan Perang', icon: '⚔️', desc: 'Serap semua Barrier semua musuh, serang semua musuh 500% Damage + 3 Bleed. Terapkan Limited atau Tragedy (50:50) selama 2 giliran ke Striker musuh.' },
      passive: { name: 'Naluri Gladiator', icon: '🩸', desc: 'Jika HP <50% dapatkan 25% Damage Reduction. Jika musuh mengisi Speed Bar di luar normal, serang musuh tersebut dengan Basic + 25% per buff.' }
    }
  },
  {
    id: 'gatotkaca', name: 'Gatotkaca', origin: 'Mitologi Nusantara', role: 'Tanker', sprite: '🦸',
    design: 'Kesatria otot kawat tulang besi yang meniru setiap efek positif dan Taunt lawan.',
    hp: 14600, dmg: 1020, armor: 650, speed: 97, focus: 980, res: 1380,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Tinju Brajamusti', icon: '👊', desc: 'Salin semua efek positif target utama, lalu serang 300% Damage (Piercing jika target punya Immunity atau Safeguard).' },
      special: { name: 'Tulang Besi', icon: '🛡️', desc: 'Berikan Barrier diri 20% Max HP, dapatkan Defense Up (2) & Taunt (2), serang target utama 400% Damage, dan dapatkan 2 Counter.' },
      ultimate: { name: 'Terjangan Angkasa', icon: '⚡', desc: 'Serang semua musuh 500% Damage, salin & hapus 3 buff tiap musuh, pulihkan 10% HP per buff disalin (maks 50%), dapatkan 1 Revive Once & Insurance (2).' },
      passive: { name: 'Otot Kawat', icon: '💪', desc: 'Jika musuh mendapat Taunt, dapatkan Taunt dengan durasi sama. Saat HP <50% pertama kali, dapatkan Defense Up (2), 2 Deflect, +1 energi Special & Ultimate.' }
    }
  },

  // ================= 2. STRIKER (11 HERO) =================
  {
    id: 'nyx', name: 'Nyx', origin: 'Mitologi Yunani', role: 'Striker', sprite: '🥷',
    design: 'Dewi malam berjubah kabut gelap yang bersembunyi dan mengeksekusi target sekarat.',
    hp: 7800, dmg: 2150, armor: 170, speed: 129, focus: 1050, res: 820,
    specStart: 2, specCost: 3, ultStart: 2, ultCost: 5,
    skills: {
      basic: { name: 'Belati Bayangan', icon: '🗡️', desc: 'Serang target utama sebesar 250% Damage, lalu terapkan 2 Bleed dan Defense Down (1 giliran).' },
      special: { name: 'Tarian Kabut', icon: '🌑', desc: 'Serang target utama dan sekitarnya sebesar 300% Damage, terapkan Slow (2), lalu dapatkan Stealth (2 giliran).' },
      ultimate: { name: 'Eksekusi Malam', icon: '💀', desc: 'Hapus semua Barrier dan semua efek positif target utama, serang 450% Damage, lalu terapkan Heal Block (2) dan Trauma (1).' },
      passive: { name: 'Wujud Gelap', icon: '🦇', desc: 'Saat muncul dapatkan Stealth (1). +25% Evade, +15% Crit Chance, +50% Crit Damage. Jika ada musuh HP <25%, serang dengan 200% Piercing.' }
    }
  },
    {
    id: 'susanoo', name: 'Susanoo', origin: 'Mitologi Jepang', role: 'Striker', sprite: '👹',
    design: 'Dewa badai dan pedang yang membelah satu barisan musuh secepat kilat.',
    hp: 8400, dmg: 1980, armor: 220, speed: 126, focus: 1080, res: 900,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Tebasan Angin', icon: '⚔️', desc: 'Serang target utama sebesar 175% Piercing Damage, terapkan 2 Bleed, dan dapatkan +5% Speed Bar.' },
      special: { name: 'Kilat Kusanagi', icon: '⚡', desc: 'Hapus semua Barrier semua musuh, serang semua musuh dalam 1 jalur (row) sebesar 250% Piercing, terapkan Bleed (2), Disrupt (1), Trauma (1).' },
      ultimate: { name: 'Amukan Badai', icon: '🌪️', desc: 'Kurangi durasi buff semua musuh 2 giliran, serang semua musuh 250% Piercing, terapkan 2 Bleed, Heal Block (2), dan Corrupt (2).' },
      passive: { name: 'Jiwa Samurai', icon: '🗡️', desc: 'Saat muncul dapatkan +10% Speed Bar. +30% Crit Chance. Setiap kali Critical terpicu, pulihkan HP sebesar 40% x Damage.' }
    }
  },
  {
    id: 'heracles', name: 'Heracles', origin: 'Mitologi Yunani', role: 'Striker', sprite: '🦁',
    design: 'Pahlawan setengah dewa dengan pedang besar yang memancarkan gelombang berantai.',
    hp: 9400, dmg: 2050, armor: 270, speed: 116, focus: 850, res: 980,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Hantaman Singa', icon: '🦁', desc: 'Dapatkan Offense Up (1 giliran), lalu serang target utama sebesar 250% Damage.' },
      special: { name: 'Gelombang Nemea', icon: '🌊', desc: 'Dapatkan Defense Up (2), Speed Up (2), Offense Up (2), serang target utama dan berantai ke 2 musuh sekitar 300% + 10% per buff.' },
      ultimate: { name: 'Kekuatan Dewata', icon: '💥', desc: 'Hapus semua debuff diri, serang target utama 500% Damage (Piercing jika target punya Immunity/Safeguard). Jika dielak, dapat Immunity (2).' },
      passive: { name: 'Darah Titan', icon: '🔥', desc: 'Dapatkan +10% Damage + 5% per musuh di arena, serta +50% Crit Damage. Saat HP <50% pertama kali dapat Defense Up (2) & +1 energi Special.' }
    }
  },
  {
    id: 'camazotz', name: 'Camazotz', origin: 'Mitologi Maya', role: 'Striker', sprite: '🧛',
    design: 'Dewa kelelawar vampir yang semakin buas dan cepat saat mencium musuh sekarat.',
    hp: 8300, dmg: 2000, armor: 200, speed: 128, focus: 1120, res: 860,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Cakar Vampir', icon: '🩸', desc: 'Serang target utama sebesar 200% Damage dan terapkan 2 Bleed.' },
      special: { name: 'Teror Malam', icon: '🦇', desc: 'Serang semua musuh 200% Damage, terapkan 2 Bleed semua musuh & Ability Block (2) pada 1 musuh acak, lalu dapatkan Speed Up (2) & Immunity (1).' },
      ultimate: { name: 'Pesta Darah', icon: '🍷', desc: 'Balik (Flip) semua efek positif target utama, serang 500% Damage, lalu terapkan Trauma (1), Disrupt (1), dan 3 Bleed.' },
      passive: { name: 'Haus Darah', icon: '👁️', desc: 'Saat muncul terapkan 2 Counter ke seluruh tim. Tiap musuh HP <25% dapat +10% Speed Bar. Musuh HP <25% pertama kali tak bisa dapat Evade/Deathproof.' }
    }
  },
  {
    id: 'hanxinye', name: 'Han Xin Ye', origin: 'Mitologi Tiongkok', role: 'Striker', sprite: '🎲',
    design: 'Dewa Judi ahli strategi penuh risiko dengan dadu giok dan ledakan kritis acak.',
    hp: 9000, dmg: 1950, armor: 250, speed: 119, focus: 1100, res: 920,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Taruhan Takdir', icon: '🃏', desc: 'Efek sebelum serang sesuai role target: Tanker=Piercing, Controller=+25% Crit, Support=Follow-up 150%, Striker=Offense Down (2). Serang 300% Damage.' },
      special: { name: 'Dadu Giok', icon: '🎲', desc: 'Serang target utama 300% Damage (+35% Crit Chance, Crit Damage acak 200%-300%), terapkan Stun acak 0-2 giliran. Jika target tanpa debuff, perpanjang buff tim +1.' },
      ultimate: { name: 'Jackpot Kekacauan', icon: '🎰', desc: 'Serang target utama 400% Damage, curi 10% Max HP target, lalu terapkan 5 debuff acak (2 giliran) dari daftar Debuff Umum kecuali Stun & Ability Block.' },
      passive: { name: 'Keberuntungan Dewa', icon: '🍀', desc: 'Selama HP >75% punya +50% peluang pasif menahan efek negatif. +10% Crit Chance. Tiap Critical terpicu, pulihkan 10% Max HP.' }
    }
  },
  {
    id: 'tyr', name: 'Tyr', origin: 'Mitologi Nordik', role: 'Striker', sprite: '🪓',
    design: 'Dewa pertarungan jarak dekat yang semakin cepat dan tak terhentikan saat bertukar pukulan.',
    hp: 8800, dmg: 1960, armor: 230, speed: 122, focus: 880, res: 900,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Kapak Rantai', icon: '🪓', desc: 'Serang target utama sebesar 300% Damage dan dapatkan +5% Speed Bar.' },
      special: { name: 'Amukan Duel', icon: '⚔️', desc: 'Dapatkan 3 Counter & Offense Up (2), serang target utama 400% Damage (Piercing jika target punya Safeguard/Barrier/Immunity/Taunt).' },
      ultimate: { name: 'Teriakan Perang', icon: '📣', desc: 'Hapus semua debuff diri, dapatkan Speed Up (2) & Safeguard (2) seluruh tim, serang target 400% + 50% per buff target (+50% Crit jika target tanpa buff).' },
      passive: { name: 'Haus Pertarungan', icon: '🔥', desc: 'Setiap melakukan Counter, curi 5% Max HP musuh. Saat HP <50% pertama kali dapatkan 3 Counter, 1 Deathproof, 3 Regeneration, & Speed Up (2).' }
    }
  },
  {
    id: 'cuchulainn', name: 'Cu Chulainn', origin: 'Mitologi Keltik', role: 'Striker', sprite: '🔱',
    design: 'Kesatria bertato Keltik yang mengorbankan darahnya demi serangan tombak Gae Bolg.',
    hp: 9200, dmg: 1880, armor: 240, speed: 118, focus: 950, res: 950,
    specStart: 2, specCost: 3, ultStart: 2, ultCost: 5,
    skills: {
      basic: { name: 'Tusukan Berduri', icon: '🔱', desc: 'Serang target utama sebesar 200% Damage dan terapkan 2 Bleed (2 giliran).' },
      special: { name: 'Serapan Jiwa', icon: '🩸', desc: 'Curi 15% Max HP dari target utama, serang target utama 200% Damage, kemudian dapatkan 2 Deflect dan Defense Up (2).' },
      ultimate: { name: 'Tombak Gae Bolg', icon: '☄️', desc: 'Korbankan 40% Current HP diri, distribusikan 200% ke semua sekutu (tembus Heal Block), kurangi durasi buff target 2, dapat Precision/Offense/Speed/Safeguard (2), serang 250% Piercing.' },
      passive: { name: 'Amukan Warp Spasm', icon: '💢', desc: 'Dapatkan +15% Damage tiap kehilangan 30% HP. Saat HP <25% pertama kali dapatkan 2 Deathproof lalu pulihkan 25% Max HP.' }
    }
  },
  {
    id: 'artemis', name: 'Artemis', origin: 'Mitologi Yunani', role: 'Striker', sprite: '🏹',
    design: 'Dewi pemburu dengan panah penembus zirah yang mengincar Support barisan belakang.',
    hp: 7900, dmg: 2020, armor: 180, speed: 125, focus: 1120, res: 850,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Panah Bulan Sabit', icon: '🏹', desc: 'Serang target utama sebesar 200% Piercing Damage + 25% Damage per efek positif yang dimiliki target utama.' },
      special: { name: 'Hujan Kristal', icon: '❄️', desc: 'Hapus Barrier target utama & sekitar, serang target utama & sekitar 100% Piercing sebanyak 3x, terapkan Slow (2) & Heal Block (2).' },
      ultimate: { name: 'Panah Pemburu Dewa', icon: '🎯', desc: 'Hapus Barrier target utama, balik (Flip) semua buff target utama, serang 400% Piercing, terapkan Trauma (2), Disrupt (2), Limited (2).' },
      passive: { name: 'Mata Elang', icon: '🦅', desc: 'Saat muncul dapatkan Precision (2). Saat diserang, balas serang Support musuh (abaikan Taunt/Stealth) dengan Basic. Turunkan Crit Damage semua musuh -25%.' }
    }
  },
  {
    id: 'fujin', name: 'Fujin', origin: 'Mitologi Jepang', role: 'Striker', sprite: '🍃',
    design: 'Dewa angin super lincah yang melesatkan rentetan anak panah badai ke target tersembunyi.',
    hp: 8100, dmg: 1940, armor: 195, speed: 130, focus: 1100, res: 880,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Panah Topan', icon: '💨', desc: 'Serang target utama 250% Piercing; jika ada musuh Stealth, serang target Stealth itu 200% Piercing & kurangi Speed Bar 10%.' },
      special: { name: 'Badai Daun', icon: '🌪️', desc: 'Dapatkan 2 Evade & 2 Precision, serang semua musuh 300% Damage, terapkan Heal Block (2) & Defense Down (2) ke semua musuh.' },
      ultimate: { name: 'Rentetan Angin', icon: '🏹', desc: 'Hapus Barrier target utama, serang target utama 100% Piercing sebanyak 5x, lalu terapkan Blind (2) dan Slow (2).' },
      passive: { name: 'Ringan Seperti Angin', icon: '🍃', desc: '+20% Evade. Tiap mengelak balik 1 debuff diri. Jika Controller/Striker musuh HP <30% pertama kali, balik 3 buff-nya, serang Basic & Stun (1).' }
    }
  },
  {
    id: 'agni', name: 'Agni', origin: 'Mitologi Hindu', role: 'Striker', sprite: '🔥',
    design: 'Dewa api membara dengan ledakan tunggal dan area yang meluluhlantakkan pertahanan.',
    hp: 7700, dmg: 2100, armor: 165, speed: 124, focus: 1150, res: 840,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Bola Api Kembar', icon: '🔥', desc: 'Serang target utama sebesar 300% Damage; jika target utama memiliki efek positif, dapatkan Speed Up (1 giliran).' },
      special: { name: 'Ledakan Surya', icon: '💥', desc: 'Serang target utama & sekitar 400% Damage, hapus 3 efek positif, lalu terapkan Heal Block (2) & Tragedy (2).' },
      ultimate: { name: 'Pilar Neraka', icon: '🌋', desc: 'Hapus Barrier & balik semua buff target utama, berikan 500% Piercing Damage, lalu terapkan Stun (2) & Tragedy (2).' },
      passive: { name: 'Kobaran Abadi', icon: '☀️', desc: 'Setiap giliran dapat 1 buff umum acak. HP <50% pertama kali dapat Speed Up (2). HP <20% pertama kali curi 10% Speed & 10% HP musuh tercepat.' }
    }
  },
    {
    id: 'hades', name: 'Hades', origin: 'Mitologi Yunani', role: 'Striker', sprite: '💀',
    design: 'Penguasa dunia bawah dengan Helm Kegelapan yang menyegel jiwa musuh agar tak bisa bangkit.',
    hp: 8100, dmg: 2040, armor: 190, speed: 129, focus: 1180, res: 880,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Bident Kegelapan', icon: '🔱', desc: 'Serang target utama sebesar 300% Damage dan memiliki 50% peluang mendapatkan 1 Evade.' },
      special: { name: 'Selubung Alam Baka', icon: '🌑', desc: 'Dapatkan Stealth (2), serang semua musuh 350% Damage, balik 2 buff acak tiap musuh, dapat +2% Speed Bar x buff dibalik, terapkan Disrupt (1) & Defense Down (1).' },
      ultimate: { name: 'Pantulan Styx', icon: '⛓️', desc: 'Kurangi durasi buff target utama 2, serang 300% Piercing memantul 3-5 musuh acak (maks 2x per target), terapkan Trauma (1) & Corrupt (1). +30% Crit jika target punya Barrier.' },
      passive: { name: 'Helm Kegelapan', icon: '👑', desc: 'Saat muncul dapat Stealth (1). Saat Stealth +50% Damage. Jika musuh dapat Stealth, dapat Precision & serang Basic. Musuh yang dibunuh tak bisa di-Revive.' }
    }
  },


  // ================= 3. CONTROLLER (10 HERO) =================
  {
    id: 'prometheus', name: 'Prometheus', origin: 'Mitologi Yunani', role: 'Controller', sprite: '🔥',
    design: 'Titan pembawa api abadi yang membakar efek positif lawan menjadi kutukan.',
    hp: 8400, dmg: 1480, armor: 220, speed: 127, focus: 1500, res: 1050,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Bara Kutukan', icon: '🔥', desc: 'Serang target utama sebesar 250% Damage, lalu terapkan Heal Block (1 giliran).' },
      special: { name: 'Api Pembalik', icon: '💥', desc: 'Balik (Flip) 2 buff target utama, serang semua musuh 250% Damage, terapkan Defense Down (2) & Bleed (2) ke semua musuh, dapat 2 Deflect.' },
      ultimate: { name: 'Obor Surgawi', icon: ' torch', desc: 'Dapatkan Precision (2 giliran), serang semua musuh 400% Piercing Damage, dan memiliki 50% peluang menerapkan Stun pada 1 musuh acak.' },
      passive: { name: 'Rantai Titan', icon: '⛓️', desc: 'Saat muncul dapatkan Barrier 10% Max HP. +15% Damage melawan musuh HP <25%. Jika HP <25% dapatkan Speed Up (2).' }
    }
  },
  {
    id: 'raijin', name: 'Raijin', origin: 'Mitologi Jepang', role: 'Controller', sprite: '⚡',
    design: 'Dewa petir berlingkar gendang taiko yang menyambar musuh setiap sekutu beraksi.',
    hp: 8500, dmg: 1420, armor: 220, speed: 127, focus: 1480, res: 1050,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Sengatan Kilat', icon: '⚡', desc: 'Serang target utama sebesar 200% Damage + 10% Damage per efek negatif pada target utama.' },
      special: { name: 'Gendang Halilintar', icon: '🥁', desc: 'Kurangi durasi buff target utama 1 giliran, serang 300% Damage (+50% jika target punya buff), terapkan Slow (2) & Offense Down (1).' },
      ultimate: { name: 'Badai Guntur', icon: '⛈️', desc: 'Hapus 3 buff acak musuh tercepat, serang semua musuh 200% Piercing, dapatkan Safeguard (2) & Offense Up (2) seluruh tim.' },
      passive: { name: 'Kecepatan Petir', icon: '🌩️', desc: 'Saat muncul dapatkan Speed Up (1). Saat sekutu pakai Special/Ultimate, serang 1 musuh acak 150% Piercing. HP <50% pertama kali dapat Evade & Precision (1).' }
    }
  },
  {
    id: 'chronos', name: 'Chronos', origin: 'Mitologi Yunani', role: 'Controller', sprite: '⏳',
    design: 'Penguasa ruang-waktu yang membantu serangan Basic sekutu dan menyedot HP lawan.',
    hp: 8800, dmg: 1450, armor: 240, speed: 125, focus: 1450, res: 1100,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Irisan Dimensi', icon: '🗡️', desc: 'Serang target utama 250% Damage, salin 2 buff target; jika target tanpa buff, serang kembali 100% Damage.' },
      special: { name: 'Distorsi Ruang', icon: '🌀', desc: 'Dapatkan Barrier 15% Max HP, serang semua musuh dalam 1 jalur (row) target 250% Damage, terapkan Heal Block (2) & Offense Down (2).' },
      ultimate: { name: 'Kunci Astral', icon: '🔒', desc: 'Kurangi durasi buff target utama 2 giliran, serang 450% Damage, terapkan Ability Block (2) dan dapatkan 2 Counter.' },
      passive: { name: 'Bayangan Waktu', icon: '👥', desc: 'Saat muncul curi 5% HP semua musuh (menambah Max HP permanen). Tiap sekutu pakai Basic, bantu serang (Assist) dengan Basic (tanpa serangan lanjutan).' }
    }
  },
  {
    id: 'wukong', name: 'Sun Wukong', origin: 'Mitologi Tiongkok', role: 'Controller', sprite: '🐒',
    design: 'Raja Kera petarung lincah yang memprovokasi seluruh musuh sejak awal pertarungan.',
    hp: 9500, dmg: 1350, armor: 300, speed: 118, focus: 1500, res: 1180,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Tongkat Ruyi', icon: '🥢', desc: 'Serang target utama 250% Damage & Slow (1); jika target mengelak, serang kembali 250% Damage & Slow (1).' },
      special: { name: 'Guncangan Langit', icon: '💥', desc: 'Kurangi Speed Bar semua musuh sebesar 15%, kemudian serang semua musuh 350% Damage dan terapkan Heal Block (2).' },
      ultimate: { name: 'Mata Emas Berapi', icon: '👁️', desc: 'Dapatkan Precision (2), hapus 2 buff target utama & sekitar, serang target utama 400% Damage, terapkan Blind ke target & sekitar.' },
      passive: { name: 'Raja Pengacau', icon: '👑', desc: 'Saat muncul terapkan Taunt (1) ke semua musuh. Jika serangan diblok/dielak dapat 1 Evade (maks 2) saat HP >50%. +10% Evade & +15% Crit Damage.' }
    }
  },
  {
    id: 'moros', name: 'Moros', origin: 'Mitologi Yunani', role: 'Controller', sprite: '🎭',
    design: 'Dewa takdir tanpa wajah yang membekukan gerakan musuh dan memutar balik luka.',
    hp: 9200, dmg: 1400, armor: 270, speed: 122, focus: 1550, res: 1150,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Gada Takdir', icon: '🔨', desc: 'Serang target utama sebesar 250% Damage dan perpanjang durasi semua efek negatif pada target utama sebesar 1 giliran.' },
      special: { name: 'Runtuhan Waktu', icon: '⏳', desc: 'Hapus semua buff target utama & sekitar, serang 300% Damage, dapatkan Immunity (1) dan Safeguard (1).' },
      ultimate: { name: 'Kubah Keabadian', icon: '🌐', desc: 'Serang semua musuh sebesar 400% Damage, terapkan Trauma (1) dan Defense Down (2) pada semua musuh.' },
      passive: { name: 'Pemutar Balik', icon: '🔄', desc: 'Tiap pakai Special/Ultimate punya 50% peluang Stun (1) 1 musuh acak. Tiap diserang pulihkan 5% Max HP. Debuff pertama dibalik jadi buff.' }
    }
  },
  {
    id: 'babayaga', name: 'Baba Yaga', origin: 'Mitologi Slavia', role: 'Controller', sprite: '🧙‍♀️',
    design: 'Penyihir kutukan yang mengendalikan musuh untuk saling menyerang rekannya sendiri.',
    hp: 8400, dmg: 1250, armor: 210, speed: 120, focus: 1680, res: 1120,
    specStart: 2, specCost: 4, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Tinta Kutukan', icon: '🖌️', desc: 'Serang target utama sebesar 100% Damage, lalu perintahkan sekutu dengan Damage tertinggi menyerang target utama.' },
      special: { name: 'Benang Jiwa', icon: '🕸️', desc: 'Serang target utama 300% Damage, sebarkan debuff target ke musuh sekitar, terapkan Offense Up (2) & Safeguard (2) seluruh tim.' },
      ultimate: { name: 'Boneka Darah', icon: '🎎', desc: 'Serang target utama 400% Damage, kendalikan 2 musuh terdekat menyerang target utama, terapkan 2 Bleed & Trauma (2).' },
      passive: { name: 'Bisikan Sihir', icon: '🔮', desc: 'Sebelum giliran musuh mulai, kendalikan 1 musuh acak menyerang musuh yang dapat giliran (-25% Damage). HP tim <25% kurangi Crit musuh -25%.' }
    }
  },
  {
    id: 'harpocrates', name: 'Harpocrates', origin: 'Mitologi Yunani', role: 'Controller', sprite: '🤫',
    design: 'Dewa keheningan yang membungkam seluruh role musuh dan menyedot energi.',
    hp: 8600, dmg: 1320, armor: 220, speed: 119, focus: 1750, res: 1250,
    specStart: 2, specCost: 4, ultStart: 1, ultCost: 6,
    skills: {
      basic: { name: 'Tombak Sunyi', icon: '🔱', desc: 'Serang target utama 100% Damage + 100% Piercing, sebarkan debuff target ke 1 musuh Support atau Controller.' },
      special: { name: 'Gelombang Hening', icon: '🔕', desc: 'Balik 2 buff semua musuh, beri 150% Damage + 150% Piercing semua musuh, salin buff Striker sekutu & sebarkan ke seluruh tim.' },
      ultimate: { name: 'Segel Keheningan', icon: '🤐', desc: 'Curi 5% Max HP semua musuh & distribusi 150% ke tim; Striker=Ability Block, Tanker=Slow (2), Controller=Silent (1), Support=curi 1 energi Special.' },
      passive: { name: 'Aura Bisu', icon: '🛡️', desc: 'Kebal Ability Block selama HP >50%. Saat HP <50% pertama kali & kena debuff, pindahkan semua debuff ke Tanker/sekutu HP tertinggi.' }
    }
  },
  {
    id: 'oberon', name: 'Oberon', origin: 'Mitologi Keltik', role: 'Controller', sprite: '🧚',
    design: 'Raja peri bercahaya yang sulit ditangkap dan mengacaukan sihir lawan.',
    hp: 8000, dmg: 1380, armor: 195, speed: 129, focus: 1600, res: 1080,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Bola Cahaya', icon: '✨', desc: 'Serang target utama sebesar 250% Damage dan perpanjang durasi semua efek positif diri sendiri selama 1 giliran.' },
      special: { name: 'Serbuk Linglung', icon: '💫', desc: 'Serang target utama 300% Damage, terapkan Ability Block (1) & Offense Down (2), kemudian dapatkan 1 Evade.' },
      ultimate: { name: 'Simfoni Rimba', icon: '🎶', desc: 'Dapatkan Offense Up (2) & Insurance (2), serang semua musuh 450% Damage, terapkan Silent (1) & Tragedy (1) ke semua musuh.' },
      passive: { name: 'Sayap Kristal', icon: '🦋', desc: '+15% Evade; tiap mengelak pulihkan 5% Max HP. Tiap terkena debuff dari serangan, dapat 1 buff umum acak (maks 3, kecuali Safeguard/Taunt/Immunity).' }
    }
  },
  {
    id: 'jormungandr', name: 'Jormungandr', origin: 'Mitologi Nordik', role: 'Controller', sprite: '🐍',
    design: 'Ular raksasa dunia dengan bisa pekat yang melumpuhkan pemulihan musuh.',
    hp: 9100, dmg: 1360, armor: 250, speed: 115, focus: 1580, res: 1150,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Semburan Bisa', icon: '🧪', desc: 'Serang target utama sebesar 250% Damage dan terapkan Heal Block (2 giliran).' },
      special: { name: 'Taring Korosi', icon: '🐍', desc: 'Balik 2 buff target utama & sekitar, serang 400% Damage, terapkan Ability Block (2), Bleed (2), dan Defense Down (2) pada target utama.' },
      ultimate: { name: 'Lilitan Midgard', icon: '🌀', desc: 'Hapus semua buff target utama, terapkan Limited (2) & Slow (2), lalu serang target utama sebesar 400% Piercing Damage.' },
      passive: { name: 'Racun Dunia', icon: '☠️', desc: 'Tiap giliran curi 2% HP semua musuh (maks 25% Max HP). Jika Tanker sekutu diserang, balas serang penyerang dengan Basic Skill.' }
    }
  },
  {
    id: 'loki', name: 'Loki', origin: 'Mitologi Nordik', role: 'Controller', sprite: '🃏',
    design: 'Dewa tipu daya yang mengorbankan darahnya untuk adu domba dan bangkit sebagai Impostor.',
    hp: 8900, dmg: 1460, armor: 220, speed: 128, focus: 1620, res: 1120,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Tusukan Licik', icon: '🗡️', desc: 'Serang target utama 200% Damage + perintahkan 1 sekutu acak Assist (bukan saat Counter), lalu Loki kehilangan 5% Max HP (Lethal).' },
      special: { name: 'Ilusi Pengkhianat', icon: '🎭', desc: 'Hapus debuff diri, dapat Stealth (2), serang 150% Piercing, paksa 2 musuh terdekat serang target (+50% Damage), terapkan Heal Block (2) & 2 Bleed, lalu -10% Max HP.' },
      ultimate: { name: 'Sandiwara Ragnarök', icon: '🔥', desc: 'Dapat Offense Up (2) & Speed Up (2), serang target 200% Damage, perintah 1 sekutu & 1 musuh Damage tertinggi serang target (+50% Damage), lalu -15% Max HP.' },
      passive: { name: 'Bayangan Impostor', icon: '👤', desc: 'Muncul: 2 Evade & Stealth (1). Tiap giliran: -5% Max HP. HP <40% pertama kali: hapus debuff, +2 energi Special, +50% Speed Bar, -5% Max HP. Gugur: bangkit di sisi musuh (slot ke-6) selama 3 giliran dengan 3 Deathproof, Offense/Defense Up (3), Speed 130.' }
    }
  },

  // ================= 4. SUPPORT (5 HERO) =================
  {
    id: 'asclepius', name: 'Asclepius', origin: 'Mitologi Yunani', role: 'Support', sprite: '⚕️',
    design: 'Tabib agung yang menahan kematian dan membangkitkan kembali sekutu yang gugur.',
    hp: 9800, dmg: 1020, armor: 260, speed: 114, focus: 1100, res: 1350,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 6,
    skills: {
      basic: { name: 'Tongkat Ular', icon: '⚕️', desc: 'Serang target utama sebesar 250% Damage dan terapkan Defense Down (1 giliran).' },
      special: { name: 'Gelombang Pemulih', icon: '💚', desc: 'Hapus 1 debuff acak & pulihkan HP seluruh tim 15% Max HP karakter ini, terapkan Defense Up (2) semua sekutu, & Blind (1) 1 musuh acak.' },
      ultimate: { name: 'Mukjizat Kebangkitan', icon: '🌟', desc: 'Jika ada sekutu gugur, Revive 1 sekutu dengan 50% Max HP & 1 Deathproof; jika semua hidup, hapus debuff sekutu HP terendah, beri 2 Deathproof & pulihkan 20% HP. Perintah sekutu tercepat serang musuh HP terendah (+50% Damage).' },
      passive: { name: 'Penolak Maut', icon: '✨', desc: 'Tiap giliran hapus 1 Heal Block pada sekutu HP terendah. Terapkan Defense Down (1) musuh HP <50%. Kebal Stun (ganti Slow 2).' }
    }
  },
  {
    id: 'morrigan', name: 'Morrigan', origin: 'Mitologi Keltik', role: 'Support', sprite: '🪶',
    design: 'Dewi bayangan yang menyembunyikan sekutu dan membagi energi hidup menembus Heal Block.',
    hp: 9200, dmg: 1120, armor: 230, speed: 121, focus: 1350, res: 1280,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Lentera Roh', icon: '🏮', desc: 'Serang target utama sebesar 300% Damage dan dapatkan 2 Regeneration.' },
      special: { name: 'Selubung Gagak', icon: '🪶', desc: 'Beri Barrier tim 10% Max HP, terapkan 2 Deflect & Defense Up (2) semua sekutu, Stealth ke Controller sekutu, & Taunt (1) ke sekutu HP tertinggi.' },
      ultimate: { name: 'Transfer Kehidupan', icon: '🌌', desc: 'Dapat Stealth (2) & 2 Deflect, serang semua musuh 200% Piercing, curi 5% HP semua musuh & distribusi 150% merata ke tim (tembus Heal Block), terapkan Trauma (1) & Disrupt (1) musuh HP terendah.' },
      passive: { name: 'Bisikan Takdir', icon: '🖤', desc: 'Saat muncul dapat 1 Evade & 2 Regeneration. Tiap giliran hapus 1 Bleed sekutu HP terendah. Saat HP <50% dapat Stealth (2) & pulihkan 30% HP hilang.' }
    }
  },
  {
    id: 'skadi', name: 'Skadi', origin: 'Mitologi Nordik', role: 'Support', sprite: '❄️',
    design: 'Dewi musim dingin yang menyelimuti tim dengan perlindungan es dan mengisi energi jurus.',
    hp: 8900, dmg: 1150, armor: 210, speed: 116, focus: 1250, res: 1300,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Pecahan Es', icon: '❄️', desc: 'Serang target utama sebesar 200% Damage, dapatkan Offense Up (1 giliran), dan terapkan Slow (1 giliran).' },
      special: { name: 'Mantel Salju', icon: '🌨️', desc: 'Salin semua buff target utama & sebarkan ke semua sekutu, serang target 350% Damage, terapkan Taunt (1), Immunity (1), Defense Up (1), 2 Deflect, 2 Regeneration ke sekutu HP tertinggi.' },
      ultimate: { name: 'Badai Kristal', icon: '🏔️', desc: 'Serang semua musuh 200% Damage + 100% Piercing, dapatkan Immunity (2) & Defense Up (2) seluruh tim, terapkan Disrupt (2) ke 1 musuh acak.' },
      passive: { name: 'Aura Gletser', icon: '💠', desc: 'Tiap musuh gugur, beri +1 energi Special & +1 energi Ultimate ke diri atau 1 sekutu acak. Saat HP <50% pertama kali salin buff sekutu acak & dapat Barrier 20% Max HP.' }
    }
  },
  {
    id: 'baldur', name: 'Baldur', origin: 'Mitologi Nordik', role: 'Support', sprite: '☀️',
    design: 'Dewa cahaya pelindung yang memancarkan kubah perisai suci ke seluruh tim.',
    hp: 10800, dmg: 1050, armor: 340, speed: 108, focus: 1300, res: 1420,
    specStart: 2, specCost: 4, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Palu Cahaya', icon: '🔨', desc: 'Serang target utama sebesar 300% Damage, lalu balik (Flip) 1 efek negatif pada diri sendiri atau 1 sekutu acak.' },
      special: { name: 'Kubah Suci', icon: '🛡️', desc: 'Serang target utama 300% Damage, terapkan Tragedy (2) ke target utama & 1 musuh acak, lalu beri Barrier seluruh tim 20% Max HP.' },
      ultimate: { name: 'Sinar Pemurnian', icon: '🌟', desc: 'Terapkan Defense Up (2) & Immunity (2) seluruh tim, perintahkan 2 sekutu tercepat serang musuh HP terendah (+25% Damage), salin & hapus buff musuh HP terendah.' },
      passive: { name: 'Berkah Cahaya', icon: '💛', desc: 'Tiap sekutu HP <25%, pulihkan HP mereka 10% Max HP karakter ini (maks 2x per match). Saat HP <30% pertama kali serang semua musuh 200% Piercing & Silent (1).' }
    }
  },
  {
    id: 'anansi', name: 'Anansi', origin: 'Mitologi Afrika Barat', role: 'Support', sprite: '🕷️',
    design: 'Dewa penenun takdir yang menarik energi hidup musuh dan merajut perisai sekutu.',
    hp: 9600, dmg: 1150, armor: 250, speed: 120, focus: 1380, res: 1320,
    specStart: 2, specCost: 3, ultStart: 1, ultCost: 5,
    skills: {
      basic: { name: 'Benang Kehidupan', icon: '🕸️', desc: 'Serang target utama 200% Damage + curi 5% HP dari musuh HP tertinggi lalu pindahkan ke sekutu HP terendah.' },
      special: { name: 'Tenunan Takdir', icon: '🧶', desc: 'Serang target utama 300% Damage, salin & sebarkan semua buff target ke seluruh tim, beri Barrier seluruh tim 15% Max HP target utama.' },
      ultimate: { name: 'Pembalikan Jaring', icon: '🌀', desc: 'Balik 3 debuff pada seluruh tim, pulihkan 10% Max HP per debuff yang dibalik, terapkan Corrupt (2) pada 2 musuh acak, dapat Stealth (2).' },
      passive: { name: 'Peniru Kisah', icon: '✨', desc: 'Tiap musuh dapat buff, terapkan 1 buff umum acak (1 giliran) ke diri/sekutu. Tiap karakter ini kena debuff, pindahkan 1 debuff acak ke sekutu HP tertinggi.' }
    }
  }
];
