import { PARTS, createPart } from './parts.js';
import { localPoint, worldPoint } from './physics.js';

export const TOOL_ORDER = ['beam', 'ball', 'box', 'wheel', 'spring', 'rope', 'bomb', 'eraser', 'anchor'];

export const TOOL_HINTS = {
  beam: 'Drag end to end · snap to pins',
  ball: 'Click to place · drag to size',
  box: 'Click to place · R to rotate',
  wheel: 'Place near a beam to fit an axle',
  spring: 'Drag between two parts',
  rope: 'Drag between two parts',
  bomb: 'Place charges · Play starts the fuse',
  eraser: 'Click any placed part to remove it',
  anchor: 'Place a fixed pin anywhere',
};

const LINK_TOOLS = new Set(['spring', 'rope']);
const ALIGNMENT_RANGE = 14;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function gridPoint(point, precise) {
  const snap = value => precise ? value : Math.round(value / 10) * 10;
  return { x: clamp(snap(point.x), 10, 1110), y: clamp(snap(point.y), 12, 545) };
}

function nearestSocket(world, point, precise) {
  let nearest = null;
  let range = precise ? 10 : 21;
  for (const body of world.bodies) {
    const ends = body.kind === 'anchor' ? [0] : body.kind === 'beam' ? [-body.w / 2, body.w / 2] : [];
    for (const end of ends) {
      const socket = worldPoint(body, end, 0);
      const gap = distance(socket, point);
      if (gap >= range) continue;
      range = gap;
      nearest = { ...socket, body, local: { x: end, y: 0 } };
    }
  }
  return nearest ?? gridPoint(point, precise);
}

function attachment(world, point, precise) {
  const socket = nearestSocket(world, point, precise);
  if (socket.body) return socket;
  const body = world.hit(point.x, point.y);
  return body ? { ...point, body, local: localPoint(body, point.x, point.y) } : socket;
}

function alignCrate(world, point) {
  let best = ALIGNMENT_RANGE;
  let snapped = point;
  for (const body of world.bodies) {
    const tilt = body.a - Math.round(body.a / (Math.PI / 2)) * (Math.PI / 2);
    if (body.kind !== 'box' || Math.abs(tilt) > 0.12) continue;
    const top = { x: body.x, y: body.y - body.h };
    const gap = distance(point, top);
    if (gap < best) {
      best = gap;
      snapped = top;
    }
  }
  return snapped;
}

export class BuildTools {
  constructor(world, callbacks) {
    this.world = world;
    this.callbacks = callbacks;
    this.kind = 'beam';
    this.angle = 0;
    this.pointer = null;
    this.start = null;
    this.precise = false;
  }

  select(kind) {
    if (!TOOL_ORDER.includes(kind)) return;
    this.kind = kind;
    this.start = null;
    this.angle = 0;
    this.callbacks.selection(kind);
  }

  rotate() {
    this.angle += Math.PI / 12;
  }

  move(point, precise = false) {
    this.pointer = point;
    this.precise = precise;
  }

  begin(point, precise) {
    this.move(point, precise);
    this.start = LINK_TOOLS.has(this.kind) ? attachment(this.world, point, precise)
      : this.kind === 'beam' ? nearestSocket(this.world, point, precise)
        : gridPoint(point, precise);
  }

  cancel(leave = false) {
    this.start = null;
    if (leave) this.pointer = null;
  }

  preview() {
    const raw = this.pointer;
    if (!raw) return null;
    const { world, kind, start, precise } = this;
    const position = gridPoint(raw, precise);
    if (LINK_TOOLS.has(kind)) {
      const end = attachment(world, raw, precise);
      return { kind, start: start ?? end, end, x: end.x, y: end.y, snap: !!end.body,
        valid: !!start?.body && !!end.body && start.body !== end.body && distance(start, end) > 12 };
    }
    if (kind === 'eraser') {
      const body = world.hit(raw.x, raw.y);
      return { kind, ...raw, r: 13, valid: !!body && !body.fixture };
    }
    if (kind === 'beam') {
      const candidate = nearestSocket(world, raw, precise);
      if (start && distance(start, candidate) >= 26) {
        const a = Math.atan2(candidate.y - start.y, candidate.x - start.x);
        const w = Math.min(340, distance(start, candidate));
        const end = distance(start, candidate) > w ? { x: start.x + Math.cos(a) * w, y: start.y + Math.sin(a) * w } : candidate;
        return { kind, x: (start.x + end.x) / 2, y: (start.y + end.y) / 2, w, h: 16, a,
          start, end, snap: !!start.body || !!end.body, valid: true };
      }
      const offset = { x: Math.cos(this.angle) * 60, y: Math.sin(this.angle) * 60 };
      const left = nearestSocket(world, { x: position.x - offset.x, y: position.y - offset.y }, precise);
      const right = nearestSocket(world, { x: position.x + offset.x, y: position.y + offset.y }, precise);
      return { kind, x: (left.x + right.x) / 2, y: (left.y + right.y) / 2,
        a: Math.atan2(right.y - left.y, right.x - left.x), w: distance(left, right), h: 16,
        start: left, end: right, snap: !!left.body || !!right.body, valid: distance(left, right) >= 26 };
    }
    const { w, h, r } = PARTS[kind];
    const sized = start && (kind === 'ball' || kind === 'wheel') && distance(start, position) >= 9;
    const center = sized ? start : kind === 'box' && !precise ? alignCrate(world, position) : position;
    return { kind, ...center, a: this.angle, w, h, r: sized ? clamp(distance(start, position), 12, 39) : r,
      valid: true, snap: center !== position && !sized };
  }

  commit(point, precise) {
    this.move(point, precise);
    const preview = this.preview();
    this.start = null;
    if (!preview) return;
    const { kind } = preview;
    if (!preview.valid) {
      if (LINK_TOOLS.has(kind)) this.callbacks.feedback('Attach both ends to separate parts.');
      return;
    }
    if (kind === 'eraser') {
      const body = this.world.hit(point.x, point.y);
      if (!body || body.fixture) return;
      this.callbacks.before();
      this.world.remove(body);
      this.callbacks.after(kind);
      return;
    }
    if (!this.callbacks.allow(kind)) return;
    if (!LINK_TOOLS.has(kind) && this.world.bodies.length >= 155) {
      this.callbacks.feedback('Yard is full · erase a part to make room.');
      return;
    }
    if (this.world.joints.length >= 165) {
      this.callbacks.feedback('Joint limit reached · erase a connected part.');
      return;
    }
    this.callbacks.before();
    if (LINK_TOOLS.has(kind)) {
      const { start, end } = preview;
      this.world.connect({ kind, a: start.body, b: end.body,
        ax: start.local.x, ay: start.local.y, bx: end.local.x, by: end.local.y });
    } else {
      const { x, y, a, w, h, r } = preview;
      const body = createPart(this.world, kind, { x, y, a, w, h, r, sensor: kind === 'anchor' });
      if (kind === 'beam') {
        if (preview.start.body) this.pin(preview.start, body, -w / 2, 0);
        if (preview.end.body) this.pin(preview.end, body, w / 2, 0);
      }
      if (kind === 'wheel') this.attachAxle(body);
    }
    this.callbacks.after(kind);
  }

  pin(socket, body, x, y) {
    this.world.connect({ kind: 'pin', a: socket.body, b: body,
      ax: socket.local.x, ay: socket.local.y, bx: x, by: y });
  }

  attachAxle(wheel) {
    let nearest = null;
    let range = wheel.r + 15;
    for (const body of this.world.bodies) {
      if (body.kind !== 'beam') continue;
      const local = localPoint(body, wheel.x, wheel.y);
      const gap = Math.hypot(Math.max(0, Math.abs(local.x) - body.w / 2), Math.max(0, Math.abs(local.y) - body.h / 2));
      if (gap >= range) continue;
      nearest = { body, local };
      range = gap;
    }
    if (nearest) this.pin(nearest, wheel, 0, 0);
  }
}
