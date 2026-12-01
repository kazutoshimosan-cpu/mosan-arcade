(() => {
  'use strict';

  const keys = new Set(['title', 'fight', 'special', 'ko']);
  const neutral = { axis: 0, guard: false, jump: false };

  function replay(match, ticks, onFrame = () => []) {
    for (let i = 0; i < ticks; i++) {
      const input = onFrame(i);
      Ember.stepMatch(match, [{ ...neutral, ...input[0] }, { ...neutral, ...input[1] }]);
    }
  }

  function setup(match, round, timer, left, right, wins = [0, 0]) {
    match.round = round;
    match.wins = wins;
    Ember.beginRound(match);
    replay(match, 79);
    match.timer = timer * 60;
    for (const [i, state] of [left, right].entries()) {
      Object.assign(match.fighters[i], state, { trail: state.health });
    }
  }

  function createScene(name, seed) {
    if (!keys.has(name)) return null;
    const match = Ember.createMatch(seed);
    const shift = Math.round((match.random() - 0.5) * 30);
    if (name === 'fight') {
      setup(match, 2, 68,
        { x: 571 + shift, health: 73, meter: 58 },
        { x: 751 + shift, health: 55, meter: 48 },
        [1, 0]);
      replay(match, 15, (frame) => [
        frame === 8 ? { attack: 'strong' } : null,
        frame === 0 ? { attack: 'strong' } : null,
      ]);
    }
    if (name === 'special') {
      setup(match, 2, 42,
        { x: 452 + shift, health: 64, meter: 78 },
        { x: 790 + shift, health: 38, meter: 100 },
        [1, 0]);
      replay(match, 11, (frame) => [null, frame === 0 ? { attack: 'special' } : null]);
    }
    if (name === 'ko') {
      setup(match, 3, 21,
        { x: 516 + shift, health: 43, meter: 56 },
        { x: 672 + shift, health: 14, meter: 53 },
        [1, 1]);
      replay(match, 132, (frame) => [frame === 0 ? { attack: 'strong' } : null, null]);
    }
    return match;
  }

  Object.assign(globalThis.Ember ??= {}, { createScene });
})();
