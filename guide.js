/* Panduan pemula. Muat paling akhir. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin:10px 0 22px}
    .pg>div,.pg>details{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:12px;line-height:1.5;color:#e2e8f0}
    .pg b.i{display:block;font-size:30px}.pg summary{cursor:pointer;font-weight:800}
    .pg .hero-sprite-25d{height:110px!important;width:auto!important;margin:6px auto;display:block}
  </style>`);
  const cards = list => `<div class="pg">${list.map(([i, t, d]) => `<div><b class="i">${i}</b><b>${t}</b><br>${d}</div>`).join('')}</div>`;
  const ROLE = { Tanker: '🛡️', Striker: '⚔️', Controller: '🌀', Support: '💚' };

  function page() {
    const status = buff => cards(Object.entries(STATUS_DEFS).filter(([, d]) => d.cat.startsWith('buff') === buff).map(([k, d]) => [StatusArt.ICONS[k] || '•', d.name, d.desc]));
    const heroes = Object.keys(ROLE).map(role => `<h3>${ROLE[role]} ${role}</h3><div class="pg">${Object.values(HERO_DATABASE).filter(h => h.role === role).map(h =>
      `<details><summary>${h.sprite} ${h.name}</summary>${HeroArt.render(h)}<p>❤️ ${h.hp} HP · ⚔️ ${h.dmg} · 🛡️ ${h.armor} · 💨 ${h.speed}</p>${[['basic', 'Basic'], ['special', 'Special'], ['ultimate', 'Ultimate'], ['passive', 'Pasif']].map(([k, label]) => {
        const s = h.skills[k]; return s ? `<p>${s.icon || '✨'} <b>${label}: ${s.name}</b><br>${s.desc}</p>` : ''; }).join('')}</details>`).join('')}</div>`).join('');
    return `<div class="guide-section">
      <h3>🎮 Cara bermain</h3>${cards([['1️⃣', 'Pilih 5 hero', 'Maksimal 2 hero per role. Tiga di depan, dua di belakang. Tombol 🎲 Acak Tim bisa dipakai kalau bingung.'],
        ['2️⃣', 'Tunggu giliran', 'Daftar di kiri menunjukkan urutan. Hero yang lebih cepat lebih sering jalan.'],
        ['3️⃣', 'Klik musuh', 'Pilih target. Musuh dengan 🎯 Taunt harus diserang dulu, yang 👁️ Stealth tidak bisa dipilih selama ada target lain.'],
        ['4️⃣', 'Klik skill', 'Basic gratis. Special dan Ultimate perlu energi (angka di tombolnya).'],
        ['🏆', 'Menang', 'Kalahkan semua musuh. Di batas 20 ronde, pemenangnya yang punya lebih banyak hero hidup, lalu total HP terbanyak.']])}
      <h3>👥 Peran tim</h3>${cards([['🛡️', 'Tanker', 'Menahan serangan dan melindungi tim.'], ['⚔️', 'Striker', 'Penghasil damage utama.'], ['🌀', 'Controller', 'Mengganggu dan mengendalikan musuh.'], ['💚', 'Support', 'Memulihkan dan memperkuat tim.'], ['💡', 'Saran tim awal', '2 Tanker, 1 Striker, 1 Controller, 1 Support.']])}
      <h3>📊 Bar di kartu</h3>${cards([['⬜', 'Putih: Barrier', 'Perisai tambahan yang habis duluan sebelum HP. Maksimal 50% HP.'], ['🟥', 'Merah: HP', 'Habis berarti gugur.'], ['🟦', 'Biru: Kecepatan', 'Penuh berarti giliran jalan.']])}
      <h3>✨ Buff (efek baik)</h3>${status(true)}<h3>☠️ Debuff (efek buruk)</h3>${status(false)}
      <h3>📖 Hero dan skill (klik nama untuk membuka)</h3>${heroes}</div>`;
  }

  const tabs = document.querySelector('.guide-tabs');
  if (!tabs) return;
  tabs.insertAdjacentHTML('afterbegin', `<button class="tab-btn" id="tab-pemula" onclick="UI.switchGuideTab('pemula', this)">🌟 Mulai di Sini</button>`);
  const sw = UI.switchGuideTab;
  UI.switchGuideTab = function (tab, btn) {
    if (tab !== 'pemula') return sw.call(this, tab, btn);
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    document.getElementById('guide-content').innerHTML = page();
  };
  const open = UI.openGuide;
  UI.openGuide = function () { open.call(this); UI.switchGuideTab('pemula', document.getElementById('tab-pemula')); };
})();
