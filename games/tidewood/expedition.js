(() => {
  'use strict';

  const Tidewood = globalThis.Tidewood;
  const query = new URLSearchParams(location.search);
  const scenes = new Set(['title', 'day', 'night', 'build']);
  const namedScene = scenes.has(query.get('scene')) ? query.get('scene') : null;
  const verify = query.get('verify') === '1';
  const STEP = 1 / 60;
  const VISUAL_TIME = { title: 10.8, day: 24.3, night: 19.4, build: 34.6 };
  const controls = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'ShiftLeft', 'ShiftRight', 'KeyE', 'Space', 'KeyF', 'KeyB', 'Digit1', 'Digit2',
    'Digit3', 'KeyN', 'KeyM', 'KeyP', 'KeyR', 'Enter', 'Escape',
  ]);
  const held = new Set();
  const pressed = new Set();
  const model = Tidewood.createSurvival({ seed: query.get('seed') ?? undefined, scene: namedScene ?? 'title' });
  const field = Tidewood.createFieldRenderer(document.getElementById('island'), model);
  const sound = Tidewood.makeSoundscape();
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  const titleScreen = byId('title-screen');
  const hud = byId('hud');
  const endScreen = byId('end-screen');
  const resultLabel = byId('result-label');
  const resultTitle = byId('result-title');
  const resultDetail = byId('result-detail');
  const restartButton = byId('restart-button');
  const muteButton = byId('mute-button');
  const buildButton = byId('build-button');
  const buildMenu = byId('build-menu');
  const hint = byId('field-hint');
  const notice = byId('field-notice');
  const dayFlash = byId('day-flash');
  const dayLabel = byId('day-label');
  const clockPeriod = byId('clock-period');
  const clockValue = byId('clock-value');
  const dial = byId('clock-face').getContext('2d');
  const meters = ['health', 'hunger'].map(name => ({ name, value: byId(`${name}-value`), bar: byId(`${name}-meter`) }));
  const pockets = ['wood', 'stone', 'berries'].map(name => ({ name, value: byId(`${name}-count`) }));
  const recipeButtons = [['campfire', 'build-fire'], ['shelter', 'build-shelter'], ['torch', 'build-torch']].map(
    ([name, id]) => ({ name, button: byId(id), recipe: Tidewood.recipes[name] })
  );
  let preview = Boolean(namedScene);
  let previousFrame = null;
  let accumulated = 0;
  let time = namedScene ? VISUAL_TIME[namedScene] : VISUAL_TIME.title;
  let rescueTime = 0;
  let flashUntil = -1;
  let flashMessage = '';
  let hintText = '';
  let previousStatus;

  for (const canvas of document.querySelectorAll('.item-art')) {
    Tidewood.drawItem(canvas.getContext('2d'), canvas.dataset.item);
  }

  function resize() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    stage.style.setProperty('--stage-scale', String(scale));
  }
  resize();
  window.addEventListener('resize', resize);

  function changeText(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }

  function renderHud() {
    const { day, night, player: p, inventory, status } = model;
    titleScreen.hidden = status !== 'title';
    hud.hidden = status === 'title';
    endScreen.hidden = !['paused', 'lost', 'won'].includes(status);
    if (status !== previousStatus) {
      updateResult(status);
      previousStatus = status;
    }
    if (status === 'title') return;
    changeText(dayLabel, `Day ${String(day).padStart(2, '0')}`);
    changeText(clockPeriod, night ? 'Nightfall' : 'Daylight');
    const remaining = Math.ceil(Math.max(0, (night ? Tidewood.CYCLE : Tidewood.DAYLIGHT) - model.time));
    const minutes = String(Math.floor(remaining / 60)).padStart(2, '0');
    const seconds = String(remaining % 60).padStart(2, '0');
    changeText(clockValue, `${minutes}:${seconds} to ${night ? 'dawn' : 'dusk'}`);
    Tidewood.drawTimeDial(dial, model.time, night);
    for (const {name, value, bar} of meters) {
      changeText(value, String(Math.ceil(p[name])));
      bar.style.width = `${p[name]}%`;
    }
    for (const {name, value} of pockets) changeText(value, String(inventory[name]));
    buildMenu.hidden = !model.buildOpen || status !== 'playing';
    buildButton.setAttribute('aria-expanded', String(!buildMenu.hidden));
    if (!buildMenu.hidden) {
      for (const {button, recipe} of recipeButtons) {
        button.dataset.affordable = String(inventory.wood >= recipe.wood && inventory.stone >= recipe.stone);
      }
    }
    dayFlash.hidden = !(status === 'playing' && time < flashUntil);
    changeText(dayFlash, flashMessage);
    updateHint(status);
    notice.dataset.kind = model.notice?.kind === 'warn' ? 'danger' : model.notice?.kind ?? '';
    changeText(notice, status === 'playing' ? model.notice?.message ?? '' : '');
  }

  function updateHint(status) {
    let next = '';
    if (status === 'playing' && !model.buildOpen) {
      const resource = model.harvest.target ?? model.nearResource;
      if (model.nearShelter && model.night) next = '<kbd>N</kbd> Sleep until dawn';
      else if (model.harvest.target) next = `<kbd>E</kbd> Gathering ${itemName(model.harvest.target.type)}`;
      else if (model.nearFire && model.night) next = 'Campfire warmth · Wolves keep their distance';
      else if (pursued()) next = '<kbd>SPACE</kbd> Swing at wolves';
      else if (model.nearShelter) next = 'Shelter · Sleep here after dark';
      else if (resource) next = `<kbd>E</kbd> Gather ${itemName(resource.type)}`;
    }
    if (next !== hintText) {
      hint.innerHTML = next;
      hintText = next;
    }
  }

  function itemName(type) {
    return { tree: 'wood', rock: 'stone', berries: 'berries' }[type];
  }

  function pursued() {
    return model.wolves.some(wolf => Math.hypot(wolf.x - model.player.x, wolf.y - model.player.y) < 115);
  }

  function updateResult(status) {
    endScreen.dataset.state = status;
    if (status === 'playing' || status === 'title') return;
    const label = restartButton.firstElementChild;
    if (status === 'paused') {
      changeText(resultLabel, 'TIDEWOOD');
      changeText(resultTitle, 'Expedition paused');
      changeText(resultDetail, 'Press P to return to the island.');
      changeText(label, 'Resume');
    } else if (status === 'won') {
      changeText(resultLabel, 'DAY 06 · RESCUE');
      changeText(resultTitle, 'A sail at dawn');
      changeText(resultDetail, 'You survived five nights. A rescue boat has sighted Tidewood.');
      changeText(label, 'Play again');
    } else if (status === 'lost') {
      changeText(resultLabel, `DAY ${String(model.day).padStart(2, '0')} · EXPEDITION ENDED`);
      changeText(resultTitle, 'The island endures');
      const count = model.survived;
      changeText(resultDetail, `You survived ${count} full ${count === 1 ? 'day' : 'days'}. The sixth dawn brings a way home.`);
      changeText(label, 'Try again');
    }
  }

  function processEvents() {
    for (const {type} of model.drainEvents()) {
      sound.event(type);
      if (type === 'night' || type === 'dawn') {
        flashUntil = time + 3.2;
        flashMessage = type === 'night' ? 'Nightfall' : `Day ${model.day} · Dawn`;
      }
      if (type === 'start') {
        rescueTime = 0;
        flashUntil = -1;
      }
    }
  }

  function render() {
    field(time, rescueTime);
    renderHud();
    sound.tick(model, model.status === 'playing' && !preview);
    window.tidewoodReady = true;
  }

  function step() {
    model.update(STEP, { held, pressed });
    pressed.clear();
    processEvents();
  }

  function toggleMute() {
    const muted = sound.toggleMute();
    muteButton.textContent = muted ? '×' : '♪';
    muteButton.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  }

  function onKeyDown(event) {
    if (!controls.has(event.code) || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof HTMLButtonElement && (event.code === 'Space' || event.code === 'Enter')) return;
    event.preventDefault();
    if (event.repeat) return;
    sound.unlock();
    preview = false;
    if (event.code === 'KeyM') {
      toggleMute();
      return;
    }
    held.add(event.code);
    pressed.add(event.code);
  }

  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', event => held.delete(event.code));
  addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      held.clear();
      pressed.clear();
      if (model.status === 'playing' && !preview && !verify) model.act('pause');
    }
  });

  function buttonAction(action, button) {
    sound.unlock();
    preview = false;
    model.act(action);
    button.blur();
    processEvents();
    render();
  }

  byId('start-button').addEventListener('click', event => buttonAction('start', event.currentTarget));
  restartButton.addEventListener('click', event => buttonAction(model.status === 'paused' ? 'pause' : 'restart', event.currentTarget));
  buildButton.addEventListener('click', event => buttonAction('build', event.currentTarget));
  for (const {name, button} of recipeButtons) {
    button.addEventListener('click', event => buttonAction(name, event.currentTarget));
  }
  muteButton.addEventListener('click', () => {
    sound.unlock();
    toggleMute();
    muteButton.blur();
  });

  function frame(milliseconds) {
    const delta = previousFrame === null ? 0 : Math.min(.1, (milliseconds - previousFrame) / 1000);
    previousFrame = milliseconds;
    if (!preview && !verify) {
      accumulated += delta;
      while (accumulated >= STEP) {
        step();
        accumulated -= STEP;
      }
      if (model.status !== 'paused' && model.status !== 'lost') time += delta;
      if (model.status === 'won') rescueTime += delta;
      render();
    }
    requestAnimationFrame(frame);
  }

  window.tidewoodState = () => ({ ...model.snapshot(), preview });
  if (verify) {
    window.tidewoodAdvance = seconds => {
      if (!Number.isFinite(seconds) || seconds < 0 || seconds > 180) throw new RangeError('Advance by 0–180 seconds.');
      const frames = Math.round(seconds / STEP);
      for (let i = 0; i < frames; i++) step();
      time += frames * STEP;
      if (model.status === 'won') rescueTime += frames * STEP;
      render();
      return window.tidewoodState();
    };
  }
  render();
  if (!verify) requestAnimationFrame(frame);
})();
