(() => {
  'use strict';

  const params = new URLSearchParams(location.search);
  const parsedSeed = Number.parseInt(params.get('seed') ?? '', 10);
  const seed = Number.isSafeInteger(parsedSeed) ? parsedSeed : 1129;
  const sceneName = params.get('scene');
  const fixed = Ember.createScene(sceneName, seed);
  const canvas = document.querySelector('#screen');
  const action = document.querySelector('#action');
  const sound = document.querySelector('#sound');
  const announce = document.querySelector('#announce');
  const audio = Ember.createAudio();
  const controls = Ember.createControls(command);
  const draw = Ember.createPresentation(canvas.getContext('2d', { alpha: false }), Ember.createStage(seed));
  const stepMs = 1000 / 60;
  let match = fixed ?? Ember.createMatch(seed);
  let last = performance.now();
  let lag = 0;
  let displayed;
  let staged = Boolean(fixed);

  function command(type) {
    if (type === 'mute') {
      audio.toggle();
      audio.unlock();
      sound.setAttribute('aria-pressed', String(!audio.muted));
      draw(match, audio.muted, staged ? sceneName : null);
      return;
    }
    if ((type === 'start' && match.phase === 'title') || (type === 'rematch' && match.phase === 'result')) {
      audio.unlock();
      controls.clear();
      match = Ember.createMatch(seed);
      Ember.beginRound(match);
      if (staged) {
        staged = false;
        last = performance.now();
        requestAnimationFrame(loop);
      }
      syncMenu();
      draw(match, audio.muted);
    }
  }

  function syncMenu() {
    if (match.phase === displayed) return;
    displayed = match.phase;
    action.hidden = displayed !== 'title' && displayed !== 'result';
    if (!action.hidden) action.style.top = (Ember.MENU_Y[displayed] - 24) / 8 + '%';
    action.textContent = displayed === 'title' ? 'Start duel' : 'Rematch';
    switch (displayed) {
      case 'title': announce.textContent = 'Ember Clash. Start duel.'; break;
      case 'intro': announce.textContent = 'Round ' + match.round; break;
      case 'fight': announce.textContent = 'Fight!'; break;
      case 'outro': announce.textContent = match.reason === 'ko' ? 'Knockout!' : 'Time up!'; break;
      case 'result': announce.textContent = match.winner === null ? 'Draw match. Rematch?' : match.fighters[match.winner].style.name + ' wins. Rematch?'; break;
    }
  }

  function loop(now) {
    lag += Math.min(100, now - last);
    last = now;
    while (lag >= stepMs) {
      lag -= stepMs;
      Ember.stepMatch(match, controls.sample());
      for (const event of match.events) audio.playEvent(event);
    }
    audio.playMusic(match.phase);
    syncMenu();
    draw(match, audio.muted);
    requestAnimationFrame(loop);
  }

  function inspect() {
    const { phase, frame, phaseFrame, clock, timer, round, wins, winner, roundWinner, reason, hitstop, events } = match;
    const fighters = match.fighters.map(({ id, x, y, health, meter, face, grounded, guard, pose, stun, attack }) => ({
      id, x, y, health, meter, face, grounded, guard, pose, stun, attack: attack ? { type: attack.type, age: attack.age } : null,
    }));
    const projectiles = match.projectiles.map(({ id, player, x, y }) => ({ id, player, x, y }));
    return { phase, frame, phaseFrame, clock, timer, round, wins: [...wins], winner, roundWinner, reason, hitstop,
      muted: audio.muted, fighters, projectiles, events: events.map((event) => ({ ...event })) };
  }

  action.addEventListener('click', () => command(match.phase === 'title' ? 'start' : 'rematch'));
  sound.addEventListener('click', () => command('mute'));
  sound.setAttribute('aria-pressed', 'true');
  window.__ember = Object.freeze({ inspect });
  syncMenu();
  draw(match, audio.muted, staged ? sceneName : null);
  if (staged) window.__shotReady = true;
  else requestAnimationFrame(loop);
})();
