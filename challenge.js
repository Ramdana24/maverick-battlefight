/* Start di layar Challenge. AI Normal. */
(() => {
  const B = Battle, $ = s => document.querySelector(s), CH = window.CHCFG ||= { from: 1, to: .52, p: .55 };
  const BOBOT = { krisis: 21, hp_boost: 17, dendam: 15, dmg_boost: 13, bekal: 10, enemy_barrier: 10, kulit: 9, enemy_speed: 9, nyawa: 8, spec_ablock: 6, ult_blind: 5, racun: 6, warm: 5, martyr_clean: 4, kiamat: 4, low_healblock: 2 };
  MULT.challenge = 1;
  const old = B.start;
  B.start = function (...a) {
    if (Game.difficulty === 'challenge') { const sum = l => l.reduce((t, id) => t + (BOBOT[id] || 10), 0); MULT.challenge = CH.from + (CH.to - CH.from) * (sum([...Game.activeChallenges]) / sum(CHALLENGE_MODIFIERS.map(m => m.id))) ** CH.p; }
    return old.apply(this, a);
  };
  $('#challenge-list').insertAdjacentHTML('beforebegin', '<p style="text-align:center"><button class="btn-primary" id="btn-ch">⚔️ START CHALLENGE</button><br><small>Makin banyak modifier, makin sulit.</small></p>');
  $('#btn-ch').onclick = () => { Game.selectDifficulty('challenge'); $('#draft-mode-info').textContent = 'Challenge • Maksimal 2 Hero per Role'; };
})();
