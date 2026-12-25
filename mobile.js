/* Tampilan HP landscape. Muat paling akhir. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
  #rotate-hint{display:none}
  @media (orientation:portrait) and (max-width:820px){
    #rotate-hint{display:flex;position:fixed;inset:0;z-index:2000;background:#020617;color:#fff;align-items:center;justify-content:center;text-align:center;padding:24px;font:700 20px/1.6 system-ui}
  }
  @media (orientation:landscape) and (max-height:520px){
    #screen-battle.active{display:flex!important;flex-direction:column;height:100dvh;overflow:hidden;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)}
    .turn-order-sidebar,.battle-log-sidebar,.side-label,.location-badge{display:none!important}
    .battle-topbar{flex:none;flex-wrap:nowrap!important;overflow-x:auto;padding:2px 6px!important;gap:6px;font-size:11px}
    .battle-topbar button{font-size:10px!important;padding:3px 6px!important;white-space:nowrap}
    .battle-main-area{flex:1;min-height:0;display:flex!important}
    .battle-stage{flex:1;display:flex!important;flex-direction:row!important;justify-content:space-between!important;align-items:center;padding:0 4px!important;overflow:hidden}
    .team-side{position:static!important;width:auto!important;max-width:49%!important;transform:none!important;margin:0!important;padding:0!important}
    .staggered-board{display:flex!important;flex-direction:row!important;align-items:center;gap:6px!important;margin:0!important;padding:0!important}
    .board-col{display:flex!important;flex-direction:column;justify-content:center;gap:3px!important;transform:none!important;margin:0!important;padding:0!important}
    .unit-anchor{width:auto!important;transform:none!important;margin:0!important}
    .unit-card{width:17vw!important;max-width:130px;min-width:0!important;padding:2px!important}
    .unit-card .hero-sprite-25d{height:11vh!important;width:auto!important;max-width:100%}
    .unit-name,.hp-num{font-size:8px!important;line-height:1.1}
    .battle-bottombar{flex:none;display:flex!important;flex-wrap:nowrap!important;justify-content:space-between;align-items:center;padding:3px 8px calc(3px + env(safe-area-inset-bottom))!important;height:auto!important;min-height:0!important}
    .battle-left-bottom{font-size:10px;max-width:40%;max-height:52px;overflow:auto}
    .skill-buttons-container{display:flex!important;gap:6px}
    .skill-btn{width:54px!important;height:54px!important;min-width:0!important;padding:2px!important;border-radius:50%!important}
    .skill-btn .skill-label{font-size:8px!important}
    .skill-tooltip{position:fixed!important;left:auto!important;right:8px;bottom:66px!important;width:min(320px,60vw);max-height:50vh;overflow:auto;font-size:11px}
  }
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="rotate-hint">📱↻<br>Putar HP ke posisi landscape</div>');
  const hide = () => document.getElementById('skill-tooltip').classList.add('hidden');
  document.addEventListener('touchend', hide);
  document.addEventListener('click', async e => {
    if (!matchMedia('(pointer:coarse)').matches || !e.target.closest('.btn-primary')) return;
    try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (_) {}
  }, true);
})();

/* v4.2: HP landscape, kartu diringkas lalu diskalakan agar semua hero muat */
(() => {
  const phone = matchMedia('(orientation:landscape) and (max-height:520px)');
  document.head.insertAdjacentHTML('beforeend', `<style>
  @media (orientation:landscape) and (max-height:520px){
    #screen-battle .battle-topbar{padding:1px 6px!important;min-height:0!important}
    #screen-battle .turn-order-sidebar{padding:1px 6px!important;max-height:34px!important;min-height:0!important}
    #screen-battle #turn-order-list{padding:0!important}
    #screen-battle #turn-order-list .turn-item{flex:0 0 34px!important;width:34px;height:32px;overflow:hidden}
    #screen-battle .turn-item>div{display:none}
    #screen-battle .turn-item .hero-sprite-25d{height:28px!important}
    #screen-battle .battle-main-area{display:flex!important;flex:1 1 0!important;min-height:0;overflow:hidden}
    #screen-battle .battle-bottombar{flex:none!important;height:56px!important;overflow:hidden}
    #screen-battle .battle-effects-panel{display:none!important}
    #screen-battle .battle-stage{min-height:0!important;height:100%;gap:4px!important}
    #screen-battle .unit-card{width:92px!important;min-height:0!important;height:auto!important;padding:2px 4px!important}
    #screen-battle .unit-card>*{min-height:0!important;margin-top:0!important;margin-bottom:1px!important}
    #screen-battle .unit-card .hero-sprite-25d{height:30px!important;width:auto!important}
    #screen-battle .unit-card :has(>.hero-sprite-25d){height:30px!important;width:100%!important}
    #screen-battle .battle-bottombar{flex-direction:row!important;padding:2px 8px!important}
    #screen-battle .skill-panel-wrapper{width:auto!important;flex:none}
    #screen-battle .skill-btn{width:46px!important;height:46px!important}
    #screen-battle .battle-left-bottom{flex:1;max-width:none;max-height:48px}
    .v4-pips{font-size:6px}
  }
  </style>`);
  function fit() {
    const stage = document.getElementById('battle-stage');
    document.querySelectorAll('#screen-battle .staggered-board').forEach(board => {
      board.style.zoom = 1;
      if (!phone.matches || !stage.clientHeight) return;
      const r = board.getBoundingClientRect();
      board.style.zoom = Math.min(1, (stage.clientHeight - 16) / r.height, (stage.clientWidth / 2 - 8) / r.width);
    });
  }
  const render = Battle.renderBoard;
  Battle.renderBoard = function (...a) { const out = render.apply(this, a); fit(); return out; };
  addEventListener('resize', () => setTimeout(fit, 200));
})();
