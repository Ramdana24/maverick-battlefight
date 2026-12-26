/* ==========================================================================
   VFX FIX PATCH — vfx_fix.js
   Menimpa SkillVfxArt.playVfx + injeksi CSS agar potongan VFX 34 hero presisi.
   Muat SETELAH engine.js: <script src="vfx_fix.js"></script>
   ========================================================================== */
(function () {
  'use strict';

  if (typeof SkillVfxArt === 'undefined') {
    console.warn('[vfx_fix] SkillVfxArt tidak ditemukan. Pastikan engine.js dimuat lebih dulu.');
    return;
  }

  // Injeksi CSS ukuran kotak VFX agar proporsional dan tidak terpotong
  const styleId = 'vfx-fix-style';
  if (!document.getElementById(styleId)) {
    const css = document.createElement('style');
    css.id = styleId;
    css.textContent = `
      .battle-vfx-overlay {
        position: absolute;
        width: 145px;
        height: 92px;
        border-radius: 14px;
        overflow: hidden;
        background: transparent;
        pointer-events: none;
        z-index: 45;
        animation: vfxImpactBurst 0.85s forwards cubic-bezier(0.22, 1, 0.36, 1);
        box-shadow: 0 0 20px rgba(245, 158, 11, 0.45);
        mix-blend-mode: screen;
      }
      .battle-vfx-overlay svg {
        display: block;
        width: 100%;
        height: 100%;
      }
    `;
    document.head.appendChild(css);
  }

  // Koordinat persis kotak ilustrasi VFX [xKiri%, yAtas%, lebar%, tinggi%] per baris (r) & kolom (c)
  function getVfxBoxPct(layout, r, c) {
    if (layout === 'wide4') {
      // 4 baris hero (r = 0..3), kotak ilustrasi VFX di sisi kanan (x: 75%..98%)
      return { x: 75.5, y: 3.0 + r * 24.2, w: 22.5, h: 21.5 };
    }
    if (layout === 'wide3') {
      // 3 baris hero (r = 0..2), kotak ilustrasi VFX di sisi kanan (x: 75%..98%)
      return { x: 75.5, y: 4.0 + r * 32.0, w: 22.5, h: 28.0 };
    }
    if (layout === 'grid2x5') {
      // 5 baris (r = 0..4) x 2 kolom hero (c = 0 kiri, c = 1 kanan)
      const x = c === 0 ? 33.5 : 82.5;
      return { x, y: 11.5 + r * 17.8, w: 15.5, h: 15.5 };
    }
    if (layout === 'grid1x5') {
      // 5 baris (r = 0..4) x 1 kolom hero di tengah
      return { x: 38.0, y: 11.5 + r * 17.8, w: 19.0, h: 15.5 };
    }
    return null;
  }

  SkillVfxArt.playVfx = function (hero, targetUnit) {
    const cfg = this.MAP[hero.id];
    const anchor = document.getElementById(`${targetUnit.side}-slot-${targetUnit.slot}`);
    const stage = document.getElementById('battle-stage');
    if (!cfg || !anchor || !stage) return;

    const [file, layout, r, c] = cfg;
    const box = getVfxBoxPct(layout, r, c);
    if (!box) return;

    const imgUrl = `assets/skills/${file}.png`;
    const probe = new Image();

    probe.onload = () => {
      const iw = probe.naturalWidth, ih = probe.naturalHeight;
      const cropX = (box.x / 100) * iw;
      const cropY = (box.y / 100) * ih;
      const cellW = (box.w / 100) * iw;
      const cellH = (box.h / 100) * ih;

      const vbW = 145, vbH = 92;
      const scaleX = vbW / cellW;
      const scaleY = vbH / cellH;

      const rect = anchor.getBoundingClientRect();
      const sRect = stage.getBoundingClientRect();

      const wrap = document.createElement('div');
      wrap.className = 'battle-vfx-overlay';
      wrap.style.left = `${rect.left - sRect.left - 16}px`;
      wrap.style.top  = `${rect.top - sRect.top + 12}px`;
      wrap.innerHTML = `<svg viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        <image href="${imgUrl}"
               x="${-cropX * scaleX}" y="${-cropY * scaleY}"
               width="${iw * scaleX}" height="${ih * scaleY}"
               preserveAspectRatio="none"/>
      </svg>`;

      const layer = document.getElementById('floating-texts-layer');
      if (layer) layer.appendChild(wrap);
      setTimeout(() => wrap.remove(), 900);
    };

    probe.src = imgUrl;
  };
})();
