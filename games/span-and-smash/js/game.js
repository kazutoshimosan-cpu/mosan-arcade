import { World, localPoint } from './physics.js';
import { BuildTools, TOOL_HINTS, TOOL_ORDER } from './tools.js';
import { YardRenderer } from './render.js';
import { buildExample, buildSite, MISSIONS, Objective } from './goals.js';

const DT = 1 / 120;
const $ = id => document.getElementById(id);
const canvas = $('yard');
const world = new World();
const renderer = new YardRenderer(canvas);
const bestScores = new Map();
const undoStack = [];
const particles = [];
const blasts = [];
const trails = [];
const speeds = [1, 0.5, 0.25];
const speedLabels = ['1×', '½×', '¼×'];
let speedIndex = 0;
let scene = 'yard';
let objective;
let playing = false;
let windOn = false;
let testStart = null;
let grab = null;
let activePointer = null;
let accumulator = 0;
let feedbackUntil = 0;
let impactBudget = 0;
let spentCharges = 0;

const tools = new BuildTools(world, {
  selection(kind) {
    for (const button of $('toolbox').querySelectorAll('[data-tool]')) {
      const active = button.dataset.tool === kind;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    $('tool-help').textContent = TOOL_HINTS[kind];
    feedbackUntil = 0;
  },
  before: rememberBuild,
  after: updateReadouts,
  feedback: notify,
  allow(kind) {
    if (scene === 'demolition' && kind === 'bomb' && spentCharges + world.bodies.filter(body => body.kind === 'bomb').length >= 3) {
      notify(spentCharges ? 'Charge budget used · rewind for a fresh test.' : 'Three charges available · erase one to move it.');
      return false;
    }
    return true;
  },
});

function notify(message) {
  $('tool-help').textContent = message;
  feedbackUntil = performance.now() + 2800;
}

function rememberBuild() {
  undoStack.push({ world: world.snapshot(), spentCharges, objective: { ...objective }, testStart });
  if (undoStack.length > 32) undoStack.shift();
}

function setEnvironment() {
  world.gravity = Number($('gravity').value);
  world.wind = windOn ? 90 : 0;
  $('gravity-value').textContent = `${(world.gravity / 760).toFixed(2)} g`;
  $('wind').textContent = windOn ? 'Wind on' : 'Wind off';
  $('wind').setAttribute('aria-pressed', String(windOn));
}

function clearEffects() {
  particles.length = 0;
  blasts.length = 0;
  trails.length = 0;
  impactBudget = 0;
}

function loadSite(next, showExample = false) {
  setPlaying(false);
  releaseGrab();
  tools.cancel(true);
  world.restore(new World().snapshot());
  setEnvironment();
  scene = next;
  objective = new Objective(scene);
  $('announcement').textContent = '';
  testStart = null;
  spentCharges = 0;
  undoStack.length = 0;
  clearEffects();
  buildSite(world, scene);
  if (showExample) buildExample(world, scene);
  tools.select({ yard: 'beam', bridge: 'beam', tower: 'box', demolition: 'bomb' }[scene]);
  $('objective-title').textContent = MISSIONS[scene].title;
  $('objective-copy').textContent = MISSIONS[scene].copy;
  $('demo').textContent = scene === 'yard' ? 'Load showpiece' : 'Load example';
  for (const button of $('missions').querySelectorAll('[data-scene]')) {
    const active = button.dataset.scene === scene;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  updateReadouts();
}

function setPlaying(on) {
  playing = on;
  accumulator = 0;
  $('play').textContent = on ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(on));
  document.body.dataset.mode = on ? 'running' : 'building';
  $('mode-label').textContent = on ? 'Simulation live' : 'Build mode';
  if (!on) releaseGrab();
}

function startTest() {
  if (!testStart) {
    testStart = { world: world.snapshot(), edits: undoStack.slice(), spentCharges };
    objective.begin(world);
  }
  let delay = scene === 'yard' ? 1.45 : 0.82;
  for (const bomb of world.bodies.filter(body => body.kind === 'bomb' && body.fuse === undefined)) {
    bomb.fuse = delay;
    bomb.fuseDuration = delay;
    delay += scene === 'yard' ? 0.13 : 0.24;
  }
}

function toggleRun() {
  if (!playing) {
    tools.cancel(true);
    startTest();
  }
  setPlaying(!playing);
  updateReadouts();
}

function rewind() {
  setPlaying(false);
  if (!testStart) return;
  world.restore(testStart.world);
  setEnvironment();
  objective = new Objective(scene);
  spentCharges = testStart.spentCharges;
  undoStack.splice(0, undoStack.length, ...testStart.edits);
  testStart = null;
  $('announcement').textContent = '';
  clearEffects();
  updateReadouts();
  notify('Rewound to your build.');
}

function undo() {
  if (playing || !undoStack.length) return;
  const previous = undoStack.pop();
  world.restore(previous.world);
  setEnvironment();
  testStart = previous.testStart;
  spentCharges = previous.spentCharges;
  Object.assign(objective, previous.objective);
  clearEffects();
  updateReadouts();
  notify('Last build edit undone.');
}

function updateReadouts() {
  const total = [...bestScores.values()].reduce((sum, item) => sum + item.points, 0);
  $('score').textContent = String(total).padStart(4, '0');
  $('parts-count').textContent = String(world.bodies.filter(body => !body.fixture).length +
    world.joints.filter(joint => joint.kind === 'spring' || joint.kind === 'rope').length);
  $('objective-status').textContent = objective.status;
  $('objective-status').classList.toggle('is-cleared', objective.passed);
  $('rewind').disabled = !testStart;
  $('undo').disabled = playing || !undoStack.length;
  for (const marks of $('missions').querySelectorAll('[data-progress]')) {
    const best = bestScores.get(marks.dataset.progress);
    if (best) marks.textContent = '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars);
  }
}

function scatter(x, y, count, speed, palette, size) {
  for (let n = 0; n < count && particles.length < 300; n++) {
    const direction = Math.random() * Math.PI * 2;
    const velocity = speed * (0.23 + Math.random() * 0.77);
    const duration = 0.28 + Math.random() * 0.55;
    particles.push({ x, y, vx: Math.cos(direction) * velocity, vy: Math.sin(direction) * velocity,
      r: size * (0.4 + Math.random() * 0.6), color: palette[n % palette.length], max: duration, life: duration });
  }
}

function explode(charge) {
  world.remove(charge);
  spentCharges++;
  const colors = ['#fae59c', '#ff9b45', '#ff633b', '#d9a27d', '#5c4346'];
  scatter(charge.x, charge.y - 5, 54, 510, colors, 5);
  blasts.push({ x: charge.x, y: charge.y - 4, life: 0.63, max: 0.63, r: 146 });
  for (const body of world.bodies) {
    if (body.static) continue;
    const dx = body.x - charge.x;
    const dy = body.y - charge.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 156) continue;
    if (body.kind === 'bomb') body.fuse = Math.min(body.fuse ?? 1, 0.11);
    const kick = 1150 * (1 - distance / 172) / Math.sqrt(Math.max(1, body.mass));
    body.vx += kick * dx / Math.max(10, distance);
    body.vy += kick * Math.min(-0.34, dy / Math.max(10, distance));
    body.av += Math.sign(dx || 1) * Math.min(9, kick / 58);
  }
}

function evolveEffects(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 410 * dt;
    particle.vx *= 0.981;
    if (particle.life <= 0) particles.splice(i, 1);
  }
  for (let i = blasts.length - 1; i >= 0; i--) {
    blasts[i].life -= dt;
    if (blasts[i].life <= 0) blasts.splice(i, 1);
  }
  for (let i = trails.length - 1; i >= 0; i--) {
    trails[i].alpha -= 2.7 * dt;
    if (trails[i].alpha <= 0) trails.splice(i, 1);
  }
}

function simulate(dt) {
  const bombs = world.bodies.filter(body => body.kind === 'bomb' && body.fuse !== undefined);
  for (const charge of bombs) {
    charge.fuse -= dt;
    if (charge.fuse <= 0) explode(charge);
  }
  world.step(dt);
  impactBudget -= dt;
  if (impactBudget <= 0) {
    const impact = world.impacts.find(event => event.force > 150);
    if (impact) {
      scatter(impact.x, impact.y, 7, Math.min(164, impact.force * 0.37), ['#f2d3a3', '#dca879', '#eb974a'], 3.3);
      impactBudget = 0.054;
    }
  }
  for (const body of [...world.bodies]) {
    if (body.static) continue;
    if (!body.fixture && (body.y > 850 || body.x < -410 || body.x > 1530)) world.remove(body);
    if (body.testBall && Math.hypot(body.vx, body.vy) > 125 && Math.floor(world.time / dt) % 5 === 0) {
      trails.push({ x: body.x, y: body.y, r: body.r * 0.61, alpha: 0.34 });
    }
  }
  evolveEffects(dt);
  if (objective.judge(world, dt, spentCharges)) {
    const best = bestScores.get(scene);
    if (!best || objective.score > best.points) bestScores.set(scene, { points: objective.score, stars: objective.stars });
    $('announcement').textContent = `${MISSIONS[scene].title} cleared. ${objective.score} points.`;
    notify(`${objective.score} points · ${objective.stars} ${objective.stars === 1 ? 'star' : 'stars'}`);
  }
}

function singleStep() {
  setPlaying(false);
  tools.cancel();
  startTest();
  for (let i = 0; i < 8; i++) simulate(DT);
  updateReadouts();
}

function releaseGrab() {
  if (!grab) return;
  const index = world.joints.indexOf(grab);
  if (index >= 0) world.joints.splice(index, 1);
  grab = null;
}

function eventPoint(event) {
  return renderer.toPoint(event.clientX, event.clientY);
}

canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || activePointer !== null) return;
  activePointer = event.pointerId;
  canvas.setPointerCapture(event.pointerId);
  canvas.focus({ preventScroll: true });
  const point = eventPoint(event);
  if (!playing) {
    tools.begin(point, event.shiftKey);
    return;
  }
  const body = world.hit(point.x, point.y);
  if (body && !body.static) {
    const local = localPoint(body, point.x, point.y);
    grab = world.connect({ kind: 'spring', a: body, b: null, ax: local.x, ay: local.y,
      bx: point.x, by: point.y, length: 0, frequency: 4.4, damping: 0.8 });
  }
});

canvas.addEventListener('pointermove', event => {
  const point = eventPoint(event);
  if (grab) {
    grab.bx = point.x;
    grab.by = point.y;
  } else if (!playing) {
    tools.move(point, event.shiftKey);
  }
});

canvas.addEventListener('pointerup', event => {
  if (event.pointerId !== activePointer) return;
  activePointer = null;
  if (playing) releaseGrab();
  else if (tools.start) tools.commit(eventPoint(event), event.shiftKey);
});

canvas.addEventListener('lostpointercapture', () => {
  if (activePointer === null) return;
  activePointer = null;
  tools.cancel(true);
  releaseGrab();
});

canvas.addEventListener('pointerleave', () => {
  if (activePointer === null) tools.cancel(true);
});

canvas.addEventListener('contextmenu', event => {
  event.preventDefault();
  tools.cancel(true);
  releaseGrab();
});

$('toolbox').addEventListener('click', event => {
  const button = event.target.closest('[data-tool]');
  if (button) tools.select(button.dataset.tool);
});
$('missions').addEventListener('click', event => {
  const button = event.target.closest('[data-scene]');
  if (button && button.dataset.scene !== scene) loadSite(button.dataset.scene);
});
$('play').addEventListener('click', toggleRun);
$('step').addEventListener('click', singleStep);
$('rewind').addEventListener('click', rewind);
$('undo').addEventListener('click', undo);
$('clear').addEventListener('click', () => loadSite(scene));
$('demo').addEventListener('click', () => loadSite(scene, true));
$('gravity').addEventListener('input', setEnvironment);
$('wind').addEventListener('click', () => {
  windOn = !windOn;
  setEnvironment();
});
$('speed')?.addEventListener('click', () => {
  speedIndex = (speedIndex + 1) % speeds.length;
  $('speed').textContent = speedLabels[speedIndex];
  $('speed').setAttribute('aria-label', `Simulation speed: ${speeds[speedIndex]} times`);
  $('speed').setAttribute('aria-pressed', String(speedIndex !== 0));
});

document.addEventListener('keydown', event => {
  if (event.code === 'Escape') tools.cancel(true);
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') tools.precise = true;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.repeat) return;
  const index = Number(event.key) - 1;
  if (event.key.length === 1 && TOOL_ORDER[index] && !event.metaKey && !event.ctrlKey) tools.select(TOOL_ORDER[index]);
  if (event.code === 'Space' && !event.target.closest('button, summary, a')) {
    event.preventDefault();
    toggleRun();
  }
  if (event.code === 'Period') singleStep();
  if (event.code === 'KeyR' && !event.metaKey && !event.ctrlKey) tools.rotate();
  if (event.code === 'KeyZ' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    undo();
  }
});

document.addEventListener('keyup', event => {
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') tools.precise = event.shiftKey;
});

window.addEventListener('blur', () => {
  activePointer = null;
  tools.cancel(true);
  tools.precise = false;
  releaseGrab();
});

let lastTime = performance.now();
let nextReadout = 0;
function frame(time) {
  const frameTime = Math.min(0.05, Math.max(0, (time - lastTime) / 1000));
  lastTime = time;
  if (playing) {
    accumulator += frameTime * speeds[speedIndex];
    while (accumulator >= DT) {
      simulate(DT);
      accumulator -= DT;
    }
  }
  if (feedbackUntil && time >= feedbackUntil) {
    $('tool-help').textContent = TOOL_HINTS[tools.kind];
    feedbackUntil = 0;
  }
  if (time >= nextReadout) {
    updateReadouts();
    nextReadout = time + 100;
  }
  renderer.render(world, { scene, preview: playing ? null : tools.preview(), building: !playing,
    particles, blasts, trails, objective: objective.overlay(world) });
  requestAnimationFrame(frame);
}

loadSite('yard', true);
requestAnimationFrame(frame);
