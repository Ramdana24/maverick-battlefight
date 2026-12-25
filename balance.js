/* Keseimbangan v3.1. Muat setelah patch_v15.js. Hapus baris <script>-nya untuk kembali ke semula. */
(() => {
  const list = Object.values(HERO_DATABASE);
  list.forEach(h => {
    h.hp = Math.round(h.hp * 2);                       // HP +100%
    if (h.role === 'Support') h.armor = Math.round(h.armor * 1.3);
    h.specStart = h.specCost - 1;
    h.ultStart = h.role === 'Support' ? 1 : 2;
  });
  const get = id => list.find(h => h.id === id);
  Object.assign(get('hades'), { specCost: 4, specStart: 3, ultCost: 6, ultStart: 2 });
  ['skadi', 'cuchulainn', 'geb'].forEach(id => { const h = get(id); h.specStart = h.specCost; h.ultStart++; });
  ['geb','osiris','ares','nyx','hanxinye','cuchulainn','raijin','wukong','moros','harpocrates','loki','skadi','morrigan']
    .forEach(id => { const h = get(id); h.specStart = h.specCost; });
  Object.assign(get('babayaga'), { ultCost: 6, ultStart: 2 });
  get('babayaga').skills.passive.desc = 'Sebelum giliran musuh mulai, kendalikan 1 musuh acak menyerang musuh yang dapat giliran (-30% Damage). HP tim <25% kurangi Crit musuh -20%.';
  get('fujin').skills.passive.desc = '15% peluang mengelak. Tiap mengelak hapus 1 debuff diri. Sekali per match, saat Controller/Striker musuh HP <30%: balik 3 buff-nya, serang Basic & Stun (1).';
  get('skadi').armor = 350;
  get('skadi').skills.passive.desc = 'Tiap musuh gugur, beri +1 energi Special & +1 energi Ultimate ke diri atau 1 sekutu acak. Saat HP <50% pertama kali salin buff sekutu acak, dapat Barrier 20% Max HP & 2 Regeneration (2 giliran).';
})();

/* v4.3: HP Tanker -15%, Support +10% */
HERO_DATABASE.forEach(h => { if (h.role === 'Tanker') h.hp = Math.round(h.hp * 0.85); if (h.role === 'Support') h.hp = Math.round(h.hp * 1.1); });
