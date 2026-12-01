(() => {
  'use strict';

  const { createWorld, stepWorld, broadsideTarget, STEP } = TideWorld;
  const { stageVoyage, sceneNames } = TidePreview;
  const params = new URLSearchParams(location.search);
  const seed = params.get('seed') || '4107';
  const requested = params.get('scene');
  const manualClock = params.get('qa') === '1';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const byId = id => document.getElementById(id);
  const startButton = byId('start');
  const muteButton = byId('mute');
  const pauseButton = byId('pause');
  const reportButton = byId('report-action');
  const masthead = document.querySelector('.masthead');
  const instruments = TideHelm.createInstruments();
  const renderer = TideArt.createRenderer(byId('sea'));
  const sound = TideSound.createSoundscape();

  const steering = new Map([['KeyA', -1], ['ArrowLeft', -1], ['KeyD', 1], ['ArrowRight', 1]]);
  const sailTrim = new Map([['KeyW', 1], ['ArrowUp', 1], ['KeyS', -1], ['ArrowDown', -1]]);
  const held = new Set();
  const actions = { sails: [], left: false, right: false };
  let frozen = sceneNames.has(requested);
  let preview = stageVoyage(frozen ? requested : 'title', seed);
  let world = preview.world;
  let camera = { ...preview.camera };
  let screen = !frozen || requested === 'title' ? 'title' : 'play';
  let muted = false;
  let accumulator = 0;
  let tick = 0;
  let lastTime;
  let artTime = world.time;
  let painted = 0;
  let previousFocus;
  const eventHistory = [];

  function displayScreen() {
    document.body.dataset.screen = screen;
    const resumed = screen === 'title' || screen === 'play';
    byId('report').hidden = resumed;
    masthead.inert = !resumed;
    if (resumed) return;

    const paused = screen === 'paused';
    const won = screen === 'won';
    const heading = paused ? 'Voyage paused' : won ? 'Legendary pirate' : 'Lost at sea';
    byId('report-kicker').textContent = paused ? 'Captain’s log' : `${world.port.name} · Captain’s log`;
    byId('report-title').textContent = heading;
    byId('report-body').textContent = paused ? 'The crew is standing by.' : won
      ? 'The hoard is home. Your name will carry through every port in the Ember Keys.'
      : 'The Black Tern went beneath the swell. Unbanked cargo was lost.';
    byId('report-totals').hidden = paused;
    byId('report-gold').textContent = `${world.gold.toLocaleString('en-US')} G`;
    byId('report-sunk').textContent = world.sunk;
    reportButton.textContent = paused ? 'Resume voyage' : 'Sail again';
    byId('report-keys').textContent = paused ? 'Press P to resume' : 'Press R to start a new voyage';
    byId('announcement').textContent = heading;
    reportButton.focus({ preventScroll: true });
  }

  function clearHelm() {
    held.clear();
    actions.sails.length = 0;
    actions.left = false;
    actions.right = false;
  }

  function beginVoyage() {
    sound.activate();
    frozen = false;
    preview = null;
    world = createWorld(seed);
    camera = { x: world.player.x, y: world.player.y, zoom: 1.05 };
    screen = 'play';
    tick = 0;
    accumulator = 0;
    artTime = 0;
    eventHistory.length = 0;
    clearHelm();
    instruments.reset();
    instruments.setMessage('Take the helm', 'Trim sails with W / S. Turn across an enemy to fire.', 5.4);
    displayScreen();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (manualClock) paint();
  }

  function togglePause() {
    if (frozen || (screen !== 'play' && screen !== 'paused')) return;
    if (screen === 'play') previousFocus = document.activeElement;
    screen = screen === 'play' ? 'paused' : 'play';
    accumulator = 0;
    clearHelm();
    displayScreen();
    if (screen === 'play' && previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
  }

  function toggleAudio() {
    muted = !muted;
    sound.setMuted(muted);
    if (!muted && screen !== 'title') sound.activate();
    muteButton.querySelector('span').textContent = muted ? 'Sound off' : 'Sound on';
    muteButton.setAttribute('aria-pressed', String(muted));
    muteButton.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
  }

  function press(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const code = event.code;
    if (steering.has(code)) {
      if (screen === 'play' && !frozen) held.add(code);
    } else if (!event.repeat && code === 'KeyM') toggleAudio();
    else if (!event.repeat && (code === 'KeyP' || code === 'Escape')) togglePause();
    else if (!event.repeat && code === 'KeyR') beginVoyage();
    else if (!event.repeat && screen === 'title' && (code === 'Enter' || code === 'Space')) {
      if (document.activeElement instanceof HTMLButtonElement) return;
      beginVoyage();
    } else if (sailTrim.has(code) || code === 'KeyQ' || code === 'KeyE') {
      if (!event.repeat && screen === 'play' && !frozen) {
        if (sailTrim.has(code)) actions.sails.push(sailTrim.get(code));
        if (code === 'KeyQ') actions.left = true;
        if (code === 'KeyE') actions.right = true;
      }
    } else return;
    event.preventDefault();
  }

  function readHelm() {
    let left = false;
    let right = false;
    for (const code of held) {
      if (steering.get(code) < 0) left = true;
      else right = true;
    }
    const command = { turn: Number(right) - Number(left), sailDelta: actions.sails.shift() || 0, left: actions.left, right: actions.right };
    actions.left = actions.right = false;
    return command;
  }

  function followShip() {
    const { player } = world;
    const follow = reduceMotion.matches ? .17 : .085;
    const lead = reduceMotion.matches ? 0 : .43;
    camera.x += (player.x + player.vx * lead - camera.x) * follow;
    camera.y += (player.y + player.vy * lead - camera.y) * follow;
  }

  function advanceVoyage() {
    if (frozen || screen === 'title' || screen === 'paused') return [];
    const events = stepWorld(world, readHelm(), STEP);
    tick++;
    if (manualClock) for (const event of events) eventHistory.push({ ...event, tick });
    if (events.length > 0) {
      instruments.describe(events, world);
      for (const event of events) sound.report(event);
    }
    followShip();
    artTime = world.time;
    if (screen === 'play' && world.status !== 'play') {
      clearHelm();
      screen = world.status;
      displayScreen();
    }
    return events;
  }

  function paint() {
    let aim;
    if (!preview && screen === 'play') {
      const { player } = world;
      aim = {
        left: player.left <= 0 && !!broadsideTarget(world, player, player.heading - Math.PI / 2),
        right: player.right <= 0 && !!broadsideTarget(world, player, player.heading + Math.PI / 2)
      };
    }
    const view = renderer.draw(world, { scene: preview?.scene, camera, time: artTime, aim, reduceMotion: reduceMotion.matches });
    if (screen !== 'title') instruments.draw(world, view, preview?.notice, aim);
  }

  function onFrame(timestamp) {
    const elapsed = Math.min(.14, (timestamp - (lastTime ?? timestamp)) / 1000);
    lastTime = timestamp;
    if (!manualClock && !frozen) {
      if (screen === 'title') {
        if (!reduceMotion.matches) artTime += elapsed;
      } else if (screen !== 'paused') {
        accumulator += elapsed;
        while (accumulator >= STEP) {
          advanceVoyage();
          accumulator -= STEP;
        }
        if (screen === 'play') sound.score(world);
      }
    }
    if ((!manualClock && !frozen) || painted < 2) paint();
    painted++;
    if (frozen && painted === 2) window.__shotReady = true;
    requestAnimationFrame(onFrame);
  }

  startButton.addEventListener('click', beginVoyage);
  muteButton.addEventListener('click', toggleAudio);
  pauseButton.addEventListener('click', togglePause);
  reportButton.addEventListener('click', () => {
    if (screen === 'paused') togglePause();
    else beginVoyage();
  });
  addEventListener('keydown', press);
  addEventListener('keyup', event => held.delete(event.code));
  addEventListener('blur', clearHelm);
  addEventListener('resize', paint);

  if (manualClock) window.__tide = {
    state() {
      const { random, ...snapshot } = world;
      return structuredClone(snapshot);
    },
    screen: () => screen,
    history: () => eventHistory.map(event => ({ ...event })),
    step(ticks = 1) {
      const events = [];
      for (let index = 0; index < Math.min(3600, ticks); index++) events.push(...advanceVoyage());
      paint();
      return events;
    }
  };

  displayScreen();
  document.fonts.ready.then(() => requestAnimationFrame(onFrame));
})();
