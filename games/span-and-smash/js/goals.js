import { createPart } from './parts.js';

export const MISSIONS = {
  yard: {
    title: 'The play yard',
    copy: 'A bridge, a test rig, and a drop cart. Run the yard, then rewind and make it your own.',
    ready: 'Free build',
  },
  bridge: {
    title: 'Bridge the gap',
    copy: 'Drag a beam between the two sockets. Get the green test ball across and onto the landing deck.',
    ready: 'Ball at launch',
  },
  tower: {
    title: 'Ten high',
    copy: 'Stack ten touching crates past the striped line. Hold the stack for one second under gravity.',
    ready: '0 / 10 crates',
  },
  demolition: {
    title: 'Demolition',
    copy: 'Place up to three charges by the marked pylons. Run the test and knock all three down.',
    ready: '0 / 3 pylons',
  },
};

const WEST_SOCKET = { x: 420, y: 363 };
const EAST_SOCKET = { x: 697, y: 393 };
const TOWER_LINE = 192;
const TARGET_X = [266, 562, 872];

function terrain(world, x, y, w, h, zone) {
  world.add({ kind: 'terrain', x, y, w, h, static: true, friction: 0.72, zone, fixture: true });
}

function socket(world, point) {
  return createPart(world, 'anchor', { ...point, fixture: true, socket: true, sensor: true });
}

export function buildSite(world, scene) {
  if (scene === 'yard' || scene === 'bridge') {
    terrain(world, 200, 451, 460, 192, 'west');
    terrain(world, 920, 474, 460, 178, 'east');
    terrain(world, 560, 566, 1180, 92, 'bed');
    socket(world, WEST_SOCKET);
    socket(world, EAST_SOCKET);
  }
  if (scene === 'tower') terrain(world, 560, 535, 1180, 110, 'deck');
  if (scene === 'demolition') {
    terrain(world, 560, 537, 1180, 110, 'deck');
    TARGET_X.forEach((x, i) => world.add({
      kind: 'target', x, y: 425, w: 29, h: 114, mass: 4, friction: 0.65,
      fixture: true, targetIndex: i, homeX: x,
    }));
  }
  if (scene === 'bridge') {
    const ball = createPart(world, 'ball', { x: 239, y: 337, testBall: true, fixture: true, restitution: 0.04 });
    ball.friction = 0.31;
  }
}

function span(world, left, right) {
  const dx = right.x - left.x;
  const dy = right.y - left.y;
  const length = Math.hypot(dx, dy);
  const beam = createPart(world, 'beam', {
    x: (left.x + right.x) / 2, y: (left.y + right.y) / 2, a: Math.atan2(dy, dx), w: length,
  });
  world.connect({ kind: 'pin', a: left, b: beam, ax: 0, ay: 0, bx: -length / 2, by: 0 });
  world.connect({ kind: 'pin', a: right, b: beam, ax: 0, ay: 0, bx: length / 2, by: 0 });
  return beam;
}

export function buildExample(world, scene) {
  if (scene === 'bridge' || scene === 'yard') {
    const [left, right] = world.bodies.filter(body => body.socket);
    span(world, left, right);
  }
  if (scene === 'tower') {
    for (let i = 0; i < 10; i++) createPart(world, 'box', { x: 560, y: 461 - i * 36 });
  }
  if (scene === 'demolition') {
    TARGET_X.forEach(x => createPart(world, 'bomb', { x: x - 49, y: 461 }));
  }
  if (scene !== 'yard') return;

  const beam = createPart(world, 'beam', { x: 273, y: 180, a: 0.24, w: 310, static: true, platform: true });
  createPart(world, 'beam', { x: 136, y: 254, a: -Math.PI / 2, w: 202, static: true, platform: true });
  createPart(world, 'beam', { x: 354, y: 279, a: -Math.PI / 2, w: 152, static: true, platform: true });
  const cart = createPart(world, 'beam', { x: 204, y: 120, a: 0.24, w: 124, h: 21, mass: 4, cart: true });
  const rear = createPart(world, 'wheel', { x: 161, y: 132, r: 22 });
  const front = createPart(world, 'wheel', { x: 246, y: 153, r: 22 });
  world.connect({ kind: 'pin', a: cart, b: rear, ax: -44, ay: 22, bx: 0, by: 0 });
  world.connect({ kind: 'pin', a: cart, b: front, ax: 44, ay: 22, bx: 0, by: 0 });
  createPart(world, 'box', { x: 208, y: 86, a: 0.24 });
  createPart(world, 'ball', { x: 289, y: 161, r: 21 });
  const counterweight = createPart(world, 'ball', { x: 545, y: 248, r: 27, testBall: true });
  world.connect({ kind: 'rope', a: beam, b: counterweight, ax: 155, ay: 0, bx: 0, by: 0 });

  for (let row = 0; row < 5; row++) {
    const x = 864 + (row % 2 ? 17 : 0);
    createPart(world, 'box', { x, y: 366 - row * 37 });
    createPart(world, 'box', { x: x + 38, y: 366 - row * 37 });
  }
  createPart(world, 'beam', { x: 900, y: 182, w: 151 });
  createPart(world, 'box', { x: 916, y: 152 });
  createPart(world, 'bomb', { x: 815, y: 364 });
  createPart(world, 'bomb', { x: 970, y: 364 });
  createPart(world, 'beam', { x: 1046, y: 327, a: Math.PI * 0.4, w: 112 });
  createPart(world, 'wheel', { x: 1021, y: 360 });
}

function measureStack(bodies) {
  const crates = bodies.filter(body => body.kind === 'box' && body.y < 480).sort((a, b) => b.y - a.y);
  const supports = [];
  let height = 0;
  let atLine = false;
  for (const crate of crates) {
    let count = crate.y > 454 ? 1 : 0;
    for (const lower of supports) {
      const rise = lower.crate.y - crate.y;
      if (rise > 21 && rise < 43 && Math.abs(lower.crate.x - crate.x) < 27) count = Math.max(count, lower.count + 1);
    }
    if (count > 0) supports.push({ crate, count });
    height = Math.max(height, count);
    if (count >= 10 && crate.y - crate.h / 2 < TOWER_LINE) atLine = true;
  }
  return { height, atLine };
}

export class Objective {
  constructor(scene) {
    this.scene = scene;
    this.status = MISSIONS[scene].ready;
    this.elapsed = 0;
    this.hold = 0;
    this.passed = false;
    this.stars = 0;
    this.score = 0;
  }

  begin(world) {
    const ball = world.bodies.find(body => body.testBall);
    if (this.scene === 'bridge' && ball) {
      ball.vx = 258;
      ball.av = ball.vx / ball.r;
    }
  }

  judge(world, dt, spentCharges) {
    if (this.passed || this.scene === 'yard') return false;
    this.elapsed += dt;
    let complete = false;
    if (this.scene === 'bridge') {
      const ball = world.bodies.find(body => body.testBall);
      if (ball) {
        complete = ball.x > 755 && ball.y > 329 && ball.y < 385;
        this.status = ball.y > 435 ? 'Ball in the ravine · rewind to retry'
          : `${Math.max(0, Math.min(100, Math.round((ball.x - 239) / 5.16)))}% across`;
      }
    }
    if (this.scene === 'tower') {
      const stack = measureStack(world.bodies);
      this.hold = stack.atLine ? this.hold + dt : 0;
      complete = this.hold >= 1;
      this.status = this.hold ? `Holding ${Math.min(1, this.hold).toFixed(1)} / 1.0 s` : `${Math.min(10, stack.height)} / 10 crates linked`;
    }
    if (this.scene === 'demolition') {
      const down = world.bodies.filter(body => body.kind === 'target' && targetDown(body)).length;
      complete = down === TARGET_X.length;
      this.status = `${down} / 3 pylons down`;
    }

    if (complete) {
      const designed = world.bodies.filter(body => !body.fixture).length + spentCharges;
      this.passed = true;
      const times = { bridge: [4, 7], tower: [4, 8], demolition: [4, 8] }[this.scene];
      this.stars = this.elapsed <= times[0] ? 3 : this.elapsed <= times[1] ? 2 : 1;
      this.score = this.stars * 300 + Math.max(0, 100 - designed * 4);
      this.status = `Cleared · ${'★'.repeat(this.stars)}${'☆'.repeat(3 - this.stars)}`;
    }
    return this.passed;
  }

  overlay(world) {
    return {
      sockets: ['yard', 'bridge'].includes(this.scene) ? [WEST_SOCKET, EAST_SOCKET] : undefined,
      start: this.scene === 'bridge' ? { x: 225, y: 355 } : undefined,
      finish: this.scene === 'bridge' ? { x: 752, y: 385 } : undefined,
      lineY: this.scene === 'tower' ? TOWER_LINE : undefined,
      targets: this.scene === 'demolition' ? world.bodies.filter(body => body.kind === 'target').map(body => ({
        x: body.homeX, y: 482, down: targetDown(body),
      })) : undefined,
      passed: this.passed,
    };
  }
}

function targetDown(body) {
  return Math.abs(Math.cos(body.a)) < 0.55 || body.y > 458;
}
