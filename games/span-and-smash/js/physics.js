const CONTACT_SKIN = 1.25;
const CONTACT_SLOP = 0.25;
const SOLVER_PASSES = 18;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dot = (ax, ay, bx, by) => ax * bx + ay * by;
const cross = (ax, ay, bx, by) => ax * by - ay * bx;

export function worldPoint(body, x, y) {
  if (!body) return { x, y };
  const c = Math.cos(body.a);
  const s = Math.sin(body.a);
  return { x: body.x + c * x - s * y, y: body.y + s * x + c * y };
}

export function localPoint(body, x, y) {
  if (!body) return { x, y };
  const c = Math.cos(body.a);
  const s = Math.sin(body.a);
  const dx = x - body.x;
  const dy = y - body.y;
  return { x: c * dx + s * dy, y: -s * dx + c * dy };
}

function bodyAxes(body) {
  const c = Math.cos(body.a);
  const s = Math.sin(body.a);
  return [{ x: c, y: s, half: body.w / 2 }, { x: -s, y: c, half: body.h / 2 }];
}

function bounds(body) {
  if (body.r) return { x: body.r + CONTACT_SKIN, y: body.r + CONTACT_SKIN };
  const [u, v] = bodyAxes(body);
  return {
    x: Math.abs(u.x) * u.half + Math.abs(v.x) * v.half + CONTACT_SKIN,
    y: Math.abs(u.y) * u.half + Math.abs(v.y) * v.half + CONTACT_SKIN,
  };
}

function projectedRadius(axes, nx, ny) {
  return Math.abs(dot(axes[0].x, axes[0].y, nx, ny)) * axes[0].half
    + Math.abs(dot(axes[1].x, axes[1].y, nx, ny)) * axes[1].half;
}

function clipEdge(points, nx, ny, limit) {
  if (points.length < 2) return points.filter(point => dot(point.x, point.y, nx, ny) <= limit);
  const [a, b] = points;
  const da = dot(a.x, a.y, nx, ny) - limit;
  const db = dot(b.x, b.y, nx, ny) - limit;
  if (da > 0 && db > 0) return [];
  if (da <= 0 && db <= 0) return points;
  const t = da / (da - db);
  const cut = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  return da > 0 ? [cut, b] : [a, cut];
}

function boxManifold(a, b) {
  const axesA = bodyAxes(a);
  const axesB = bodyAxes(b);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let best = null;
  for (const [owner, axes] of [[a, axesA], [b, axesB]]) {
    for (let i = 0; i < 2; i++) {
      const { x, y } = axes[i];
      const offset = dot(dx, dy, x, y);
      const depth = projectedRadius(axesA, x, y) + projectedRadius(axesB, x, y) - Math.abs(offset);
      if (depth < -CONTACT_SKIN) return null;
      if (!best || depth < best.depth - 0.025) {
        const direction = offset < 0 ? -1 : 1;
        best = { owner, axis: i, depth, nx: x * direction, ny: y * direction };
      }
    }
  }

  const reference = best.owner;
  const incident = reference === a ? b : a;
  const referenceAxes = reference === a ? axesA : axesB;
  const incidentAxes = reference === a ? axesB : axesA;
  const outward = reference === a ? 1 : -1;
  const nx = best.nx * outward;
  const ny = best.ny * outward;
  const faceHalf = referenceAxes[best.axis].half;
  const side = referenceAxes[1 - best.axis];
  const faceX = reference.x + nx * faceHalf;
  const faceY = reference.y + ny * faceHalf;

  const faceDot = incidentAxes.map(axis => dot(axis.x, axis.y, nx, ny));
  const incidentIndex = Math.abs(faceDot[0]) > Math.abs(faceDot[1]) ? 0 : 1;
  const opposite = incidentAxes[incidentIndex];
  const edge = incidentAxes[1 - incidentIndex];
  const sign = faceDot[incidentIndex] > 0 ? -1 : 1;
  const edgeX = incident.x + opposite.x * opposite.half * sign;
  const edgeY = incident.y + opposite.y * opposite.half * sign;
  let points = [
    { x: edgeX - edge.x * edge.half, y: edgeY - edge.y * edge.half },
    { x: edgeX + edge.x * edge.half, y: edgeY + edge.y * edge.half },
  ];
  const centerProjection = dot(faceX, faceY, side.x, side.y);
  points = clipEdge(points, side.x, side.y, centerProjection + side.half);
  points = clipEdge(points, -side.x, -side.y, -centerProjection + side.half);
  points = points.flatMap(point => {
    const depth = dot(faceX - point.x, faceY - point.y, nx, ny);
    return depth >= -CONTACT_SKIN
      ? [{ x: point.x + nx * depth * 0.5, y: point.y + ny * depth * 0.5, depth }]
      : [];
  });
  return points.length ? { nx: best.nx, ny: best.ny, points } : null;
}

function circleManifold(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const depth = a.r + b.r - distance;
  if (depth < -CONTACT_SKIN) return null;
  const nx = distance > 1e-7 ? dx / distance : 1;
  const ny = distance > 1e-7 ? dy / distance : 0;
  const offset = a.r - depth * 0.5;
  return { nx, ny, points: [{ x: a.x + nx * offset, y: a.y + ny * offset, depth }] };
}

function circleBoxManifold(circle, box) {
  const center = localPoint(box, circle.x, circle.y);
  const hx = box.w / 2;
  const hy = box.h / 2;
  const edgeX = clamp(center.x, -hx, hx);
  const edgeY = clamp(center.y, -hy, hy);
  const dx = edgeX - center.x;
  const dy = edgeY - center.y;
  const distance = Math.hypot(dx, dy);
  let nx, ny, depth;
  if (distance > 1e-7) {
    nx = dx / distance;
    ny = dy / distance;
    depth = circle.r - distance;
  } else if (hx - Math.abs(center.x) < hy - Math.abs(center.y)) {
    nx = center.x < 0 ? 1 : -1;
    ny = 0;
    depth = circle.r + hx - Math.abs(center.x);
  } else {
    nx = 0;
    ny = center.y < 0 ? 1 : -1;
    depth = circle.r + hy - Math.abs(center.y);
  }
  if (depth < -CONTACT_SKIN) return null;
  const c = Math.cos(box.a);
  const s = Math.sin(box.a);
  const worldX = c * nx - s * ny;
  const worldY = s * nx + c * ny;
  const offset = circle.r - depth * 0.5;
  return {
    nx: worldX, ny: worldY,
    points: [{ x: circle.x + worldX * offset, y: circle.y + worldY * offset, depth }],
  };
}

function collide(a, b) {
  if (a.r && b.r) return circleManifold(a, b);
  if (a.r) return circleBoxManifold(a, b);
  if (b.r) {
    const manifold = circleBoxManifold(b, a);
    if (manifold) {
      manifold.nx *= -1;
      manifold.ny *= -1;
    }
    return manifold;
  }
  return boxManifold(a, b);
}

const inverseMass = body => body?.im ?? 0;
const inverseInertia = body => body?.ii ?? 0;
const pairKey = (a, b) => a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;

function pointVelocity(body, rx, ry) {
  if (!body) return { x: 0, y: 0 };
  return { x: body.vx - body.av * ry, y: body.vy + body.av * rx };
}

function applyImpulse(body, rx, ry, x, y) {
  if (!body?.im) return;
  body.vx += x * body.im;
  body.vy += y * body.im;
  body.av += cross(rx, ry, x, y) * body.ii;
}

function pushPair(contact, x, y) {
  applyImpulse(contact.a, contact.ax, contact.ay, -x, -y);
  applyImpulse(contact.b, contact.bx, contact.by, x, y);
}

function effectiveMass(contact, nx, ny) {
  const leverA = cross(contact.ax, contact.ay, nx, ny);
  const leverB = cross(contact.bx, contact.by, nx, ny);
  return inverseMass(contact.a) + inverseMass(contact.b)
    + inverseInertia(contact.a) * leverA * leverA
    + inverseInertia(contact.b) * leverB * leverB;
}

function relativeVelocity(contact) {
  const a = pointVelocity(contact.a, contact.ax, contact.ay);
  const b = pointVelocity(contact.b, contact.bx, contact.by);
  return { x: b.x - a.x, y: b.y - a.y };
}

function prepareContact(a, b, manifold, point, dt, previous) {
  const { nx, ny } = manifold;
  const contact = {
    a, b, nx, ny, x: point.x, y: point.y,
    ax: point.x - a.x, ay: point.y - a.y,
    bx: point.x - b.x, by: point.y - b.y,
    localA: localPoint(a, point.x, point.y), localB: localPoint(b, point.x, point.y),
    friction: Math.sqrt(a.friction * b.friction), normalImpulse: 0, tangentImpulse: 0,
  };
  contact.normalMass = 1 / effectiveMass(contact, nx, ny);
  contact.tangentMass = 1 / effectiveMass(contact, -ny, nx);
  const velocity = relativeVelocity(contact);
  const normalSpeed = dot(velocity.x, velocity.y, nx, ny);
  // The skin lets a resting contact use its cached support impulse. For an
  // approach that crosses the gap this tick, use the actual incoming speed.
  const gapSpeed = Math.min(0, point.depth) / dt;
  const closing = normalSpeed < gapSpeed;
  const bounce = closing && normalSpeed < -58 ? -normalSpeed * Math.max(a.restitution, b.restitution) : 0;
  const correction = point.depth > CONTACT_SLOP
    ? Math.min((point.depth - CONTACT_SLOP) * 0.23 / dt, 180)
    : gapSpeed;
  contact.targetSpeed = bounce > 0 ? Math.max(correction, bounce) : correction;
  if (previous && dot(nx, ny, previous.nx, previous.ny) > 0.93) {
    let nearest = null;
    let bestDistance = 100;
    for (const old of previous.points) {
      if (old.matched) continue;
      const distance = Math.hypot(old.localA.x - contact.localA.x, old.localA.y - contact.localA.y)
        + Math.hypot(old.localB.x - contact.localB.x, old.localB.y - contact.localB.y);
      if (distance < bestDistance && distance < 12) {
        bestDistance = distance;
        nearest = old;
      }
    }
    if (nearest) {
      nearest.matched = true;
      contact.normalImpulse = nearest.normalImpulse * 0.87;
      contact.tangentImpulse = nearest.tangentImpulse * 0.87;
    }
  }
  contact.impact = closing && normalSpeed < -82
    ? Math.min(850, -normalSpeed * Math.sqrt(contact.normalMass))
    : 0;
  return contact;
}

function solveContact(contact) {
  const { nx, ny } = contact;
  const velocity = relativeVelocity(contact);
  const normalSpeed = dot(velocity.x, velocity.y, nx, ny);
  const oldNormal = contact.normalImpulse;
  contact.normalImpulse = Math.max(0, oldNormal + (contact.targetSpeed - normalSpeed) * contact.normalMass);
  const normalChange = contact.normalImpulse - oldNormal;
  pushPair(contact, nx * normalChange, ny * normalChange);

  const afterNormal = relativeVelocity(contact);
  const tangentSpeed = dot(afterNormal.x, afterNormal.y, -ny, nx);
  const oldTangent = contact.tangentImpulse;
  const frictionLimit = contact.normalImpulse * contact.friction;
  contact.tangentImpulse = clamp(oldTangent - tangentSpeed * contact.tangentMass, -frictionLimit, frictionLimit);
  const tangentChange = contact.tangentImpulse - oldTangent;
  pushPair(contact, -ny * tangentChange, nx * tangentChange);
}

function prepareJoint(joint, dt) {
  const { a, b } = joint;
  const p = worldPoint(a, joint.ax, joint.ay);
  const q = worldPoint(b, joint.bx, joint.by);
  const connection = {
    a, b, kind: joint.kind, impulse: 0,
    ax: a ? p.x - a.x : 0, ay: a ? p.y - a.y : 0,
    bx: b ? q.x - b.x : 0, by: b ? q.y - b.y : 0,
  };
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  if (joint.kind === "pin") {
    const ia = inverseInertia(a);
    const ib = inverseInertia(b);
    const sum = inverseMass(a) + inverseMass(b);
    const { ax, ay, bx, by } = connection;
    const xx = sum + ia * ay * ay + ib * by * by;
    const yy = sum + ia * ax * ax + ib * bx * bx;
    const xy = -(ia * ax * ay + ib * bx * by);
    const determinant = xx * yy - xy * xy;
    if (determinant < 1e-12) return null;
    return Object.assign(connection, {
      mx: yy / determinant, my: xx / determinant, mxy: -xy / determinant,
      biasX: clamp(dx * 0.26 / dt, -260, 260), biasY: clamp(dy * 0.26 / dt, -260, 260),
    });
  }
  const distance = Math.hypot(dx, dy);
  if (distance < 1e-5 && joint.kind === "rope") return null;
  connection.nx = distance > 1e-5 ? dx / distance : 1;
  connection.ny = distance > 1e-5 ? dy / distance : 0;
  const k = effectiveMass(connection, connection.nx, connection.ny);
  if (k < 1e-12) return null;
  const error = distance - joint.length;
  if (joint.kind === "rope") {
    connection.gamma = 0;
    connection.mass = 1 / k;
    connection.bias = clamp(error * (error > 0 ? 0.27 : 1) / dt, -1600, 260);
  } else {
    const omega = 2 * Math.PI * joint.frequency;
    const stiffness = omega * omega / k;
    const damping = 2 * joint.damping * omega / k;
    connection.gamma = 1 / (dt * (damping + dt * stiffness));
    connection.mass = 1 / (k + connection.gamma);
    connection.bias = clamp(error * dt * stiffness * connection.gamma, -380, 380);
  }
  return connection;
}

function solveJoint(connection) {
  const velocity = relativeVelocity(connection);
  if (connection.kind === "pin") {
    const x = velocity.x + connection.biasX;
    const y = velocity.y + connection.biasY;
    pushPair(connection, -(connection.mx * x + connection.mxy * y), -(connection.mxy * x + connection.my * y));
    return;
  }
  const { nx, ny } = connection;
  const speed = dot(velocity.x, velocity.y, nx, ny);
  const oldImpulse = connection.impulse;
  connection.impulse -= connection.mass * (speed + connection.bias + connection.gamma * oldImpulse);
  if (connection.kind === "rope") connection.impulse = Math.min(0, connection.impulse);
  const change = connection.impulse - oldImpulse;
  pushPair(connection, nx * change, ny * change);
}

export class World {
  constructor() {
    this.bodies = [];
    this.joints = [];
    this.gravity = 760;
    this.wind = 0;
    this.time = 0;
    this.impacts = [];
    this.nextId = 1;
    this.contactCache = new Map();
  }

  add(spec) {
    const { x, y, w = 32, h = 32, r = 0 } = spec;
    const defaultMass = r ? Math.PI * r * r / 850 : w * h / 850;
    const mass = Math.max(0.15, spec.mass ?? defaultMass);
    const inertia = r ? mass * r * r / 2 : mass * (w * w + h * h) / 12;
    const body = {
      kind: "box", a: 0, vx: 0, vy: 0, av: 0, static: false,
      friction: 0.65, restitution: 0.12, ...spec,
      id: this.nextId++, x, y, w, h, r, mass,
      im: spec.static ? 0 : 1 / mass, ii: spec.static ? 0 : 1 / inertia,
    };
    this.bodies.push(body);
    return body;
  }

  remove(body) {
    this.bodies = this.bodies.filter(part => part !== body);
    this.joints = this.joints.filter(joint => joint.a !== body && joint.b !== body);
    this.contactCache.clear();
  }

  connect(spec) {
    const { a = null, b = null, ax = 0, ay = 0, bx = 0, by = 0, kind = "pin" } = spec;
    if (a === b || (!a?.im && !b?.im)) return null;
    const p = worldPoint(a, ax, ay);
    const q = worldPoint(b, bx, by);
    const joint = {
      a, b, ax, ay, bx, by, kind,
      frequency: spec.frequency ?? 3.1, damping: spec.damping ?? 0.28,
      collide: spec.collide ?? kind !== "pin",
      length: Math.max(0, spec.length ?? Math.hypot(q.x - p.x, q.y - p.y)),
    };
    this.joints.push(joint);
    return joint;
  }

  hit(x, y) {
    for (let index = this.bodies.length - 1; index >= 0; index--) {
      const body = this.bodies[index];
      const point = localPoint(body, x, y);
      if (body.r ? Math.hypot(point.x, point.y) <= body.r
        : Math.abs(point.x) <= body.w / 2 && Math.abs(point.y) <= body.h / 2) return body;
    }
    return null;
  }

  snapshot() {
    return structuredClone({
      bodies: this.bodies,
      joints: this.joints.map(joint => ({ ...joint, a: joint.a?.id ?? null, b: joint.b?.id ?? null })),
      gravity: this.gravity, wind: this.wind, time: this.time, nextId: this.nextId,
    });
  }

  restore(snapshot) {
    const data = structuredClone(snapshot);
    const byId = new Map(data.bodies.map(body => [body.id, body]));
    this.bodies = data.bodies;
    this.joints = data.joints.map(joint => ({ ...joint, a: byId.get(joint.a) ?? null, b: byId.get(joint.b) ?? null }));
    this.gravity = data.gravity;
    this.wind = data.wind;
    this.time = data.time;
    this.nextId = data.nextId;
    this.contactCache.clear();
    this.impacts = [];
  }

  collectContacts(dt) {
    const blocked = new Set(this.joints
      .filter(joint => !joint.collide && joint.a && joint.b)
      .map(joint => pairKey(joint.a, joint.b)));
    const sorted = this.bodies.filter(body => !body.sensor).map(body => {
      const half = bounds(body);
      return {
        body, minX: body.x - half.x, maxX: body.x + half.x,
        minY: body.y - half.y, maxY: body.y + half.y,
      };
    }).sort((a, b) => a.minX - b.minX);

    const groups = new Map();
    const contacts = [];
    for (let i = 0; i < sorted.length; i++) {
      const left = sorted[i];
      for (let j = i + 1; j < sorted.length; j++) {
        const right = sorted[j];
        if (right.minX > left.maxX) break;
        if (left.maxY < right.minY || right.maxY < left.minY) continue;
        const [a, b] = left.body.id < right.body.id ? [left.body, right.body] : [right.body, left.body];
        if (!a.im && !b.im) continue;
        const key = pairKey(a, b);
        if (blocked.has(key)) continue;
        const manifold = collide(a, b);
        if (!manifold) continue;
        const previous = this.contactCache.get(key);
        const points = manifold.points.map(point => prepareContact(a, b, manifold, point, dt, previous));
        const impact = points.reduce((loudest, point) => point.impact > loudest.impact ? point : loudest);
        if (impact.impact > 0) this.impacts.push({ x: impact.x, y: impact.y, force: impact.impact });
        groups.set(key, { nx: manifold.nx, ny: manifold.ny, points });
        contacts.push(...points);
      }
    }
    this.contactCache = groups;
    return contacts;
  }

  step(dt) {
    if (!(dt > 0)) return;
    this.impacts.length = 0;
    for (const body of this.bodies) {
      if (!body.im) continue;
      body.vx += this.wind * dt;
      body.vy += this.gravity * dt;
      body.av *= Math.max(0, 1 - 0.35 * dt);
    }
    const contacts = this.collectContacts(dt);
    const joints = this.joints.map(joint => prepareJoint(joint, dt)).filter(Boolean);
    for (const point of contacts) {
      const x = point.nx * point.normalImpulse - point.ny * point.tangentImpulse;
      const y = point.ny * point.normalImpulse + point.nx * point.tangentImpulse;
      pushPair(point, x, y);
    }
    for (let i = 0; i < SOLVER_PASSES; i++) {
      for (const point of contacts) solveContact(point);
      for (const joint of joints) solveJoint(joint);
    }
    for (const body of this.bodies) {
      if (!body.im) continue;
      body.vx = clamp(body.vx, -1900, 1900);
      body.vy = clamp(body.vy, -1900, 1900);
      body.av = clamp(body.av, -32, 32);
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      body.a += body.av * dt;
    }
    this.time += dt;
  }
}
