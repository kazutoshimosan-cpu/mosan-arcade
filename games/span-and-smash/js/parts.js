export const PARTS = {
  beam:   { label: 'Beam',   w: 120, h: 16, mass: 3.5, friction: 0.7, restitution: 0.12 },
  ball:   { label: 'Ball',   r: 18, mass: 5, friction: 0.48, restitution: 0.32 },
  box:    { label: 'Box',    w: 36, h: 36, mass: 2.8, friction: 0.76, restitution: 0.08 },
  wheel:  { label: 'Wheel',  r: 25, mass: 3.2, friction: 0.94, restitution: 0.19 },
  spring: { label: 'Spring' },
  rope:   { label: 'Rope' },
  bomb:   { label: 'Bomb',   r: 18, mass: 2.2, friction: 0.61, restitution: 0.23 },
  eraser: { label: 'Eraser' },
  anchor: { label: 'Anchor', r: 10, static: true, friction: 0.85, restitution: 0.06 },
  target: { label: 'Target', w: 46, h: 46, mass: 2.6, friction: 0.65, restitution: 0.08 },
};

export function createPart(world, kind, options = {}) {
  const part = PARTS[kind];
  if (!part || (!part.w && !part.r)) return null;
  const body = { ...part, ...options, kind };
  if (kind === 'beam' && options.mass === undefined) body.mass = body.w / 36;
  return world.add(body);
}

function stroke(ctx, points, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function disc(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function rounded(ctx, x, y, w, h, radius, fill, outline, lineWidth = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function rivet(ctx, x, y, size = 3) {
  disc(ctx, x, y + 0.7, size + 1, '#583b31');
  disc(ctx, x, y, size, '#f7d994');
  disc(ctx, x, y + 0.3, size * 0.45, '#796050');
  disc(ctx, x - size * 0.3, y - size * 0.4, size * 0.24, '#fff3d0');
}

function drawBeam(ctx, { w, h, id = 0 }) {
  const face = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  face.addColorStop(0, '#f9c575');
  face.addColorStop(0.25, '#e59b4b');
  face.addColorStop(0.77, '#c87d3c');
  face.addColorStop(1, '#a45930');
  rounded(ctx, -w / 2, -h / 2, w, h, 2.5, face, '#51352e');
  stroke(ctx, [[-w / 2 + 4, -h / 2 + 2], [w / 2 - 4, -h / 2 + 2]], '#ffdf9c');
  for (let index = 0; index < 5; index++) {
    const y = -h * 0.25 + index * h * 0.12;
    const x = -w / 2 + 9 + ((id + index) * 17) % (w / 4);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + w * 0.16, y - 3, w / 6, y + 2, w / 2 - 10, y - 1);
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = index % 2 ? '#9b5431aa' : '#fadb9388';
    ctx.stroke();
  }
  if (w > 54) {
    const knot = w * (((id * 17) % 19) / 48 - 0.2);
    for (const ring of [1, 0.66, 0.32]) {
      ctx.beginPath();
      ctx.ellipse(knot, h * 0.06, 8 * ring, 2.9 * ring, 0.08, 0, Math.PI * 2);
      ctx.strokeStyle = '#834c34a8';
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }
  }
  rivet(ctx, -w / 2 + 6, 0, 2.4);
  rivet(ctx, w / 2 - 6, 0, 2.4);
}

function drawBox(ctx, { w, h, kind, cleared, targetIndex }) {
  const target = kind === 'target';
  const frame = target ? '#473539' : '#4d372e';
  const fill = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  fill.addColorStop(0, target ? '#e8915f' : '#e7b773');
  fill.addColorStop(1, target ? '#9f5144' : '#a56438');
  rounded(ctx, -w / 2, -h / 2, w, h, 2, fill, frame, 2);
  const edge = Math.min(w, h) * 0.13;
  for (let board = 1; board < 4; board++) {
    const x = w * (board / 4 - 0.5);
    stroke(ctx, [[x, -h / 2 + 1], [x, h / 2 - 1]], '#51373188', 1.3);
    stroke(ctx, [[x + 1.2, -h / 2 + 1], [x + 1.2, h / 2 - 1]], '#ffe0a657', 0.6);
  }
  const rim = target ? '#edac71' : '#ecc488';
  stroke(ctx, [[-w / 2 + edge, h / 2 - edge], [w / 2 - edge, -h / 2 + edge]], frame, edge * 1.35);
  stroke(ctx, [[-w / 2 + edge, h / 2 - edge], [w / 2 - edge, -h / 2 + edge]], rim, edge * 0.9);
  ctx.strokeStyle = rim;
  ctx.lineWidth = edge * 0.65;
  ctx.strokeRect(-w / 2 + edge * 0.7, -h / 2 + edge * 0.7, w - edge * 1.4, h - edge * 1.4);
  for (const x of [-w / 2 + edge, w / 2 - edge]) {
    for (const y of [-h / 2 + edge, h / 2 - edge]) rivet(ctx, x, y, 1.3);
  }
  if (target) {
    const size = Math.min(w, h) * 0.36;
    const center = h > w * 2 ? -h * 0.17 : 0;
    disc(ctx, 0, center, size + 1.8, '#503c36');
    disc(ctx, 0, center, size, cleared ? '#b8babb' : '#fff4da');
    disc(ctx, 0, center, size * 0.72, cleared ? '#6e8584' : '#c34836');
    disc(ctx, 0, center, size * 0.46, '#fff4da');
    disc(ctx, 0, center, size * 0.23, cleared ? '#6e8584' : '#c34836');
    if (h > w * 2 && Number.isInteger(targetIndex)) {
      rounded(ctx, -w * 0.32, h * 0.14, w * 0.64, 18, 1.4, '#f7d691', '#69473e', 1.4);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#65433c';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`0${targetIndex + 1}`, 0, h * 0.14 + 9.7);
    }
  }
}

function drawBall(ctx, { r, testBall }) {
  const metal = ctx.createRadialGradient(-r * 0.36, -r * 0.43, 0, 0, 0, r);
  metal.addColorStop(0, testBall ? '#fbfaca' : '#fff8dc');
  metal.addColorStop(0.27, testBall ? '#c0de8c' : '#b1cbca');
  metal.addColorStop(0.57, testBall ? '#6ea67e' : '#597e89');
  metal.addColorStop(0.84, testBall ? '#3e675e' : '#2a4459');
  metal.addColorStop(1, testBall ? '#284941' : '#172a3c');
  disc(ctx, 0, 0, r + 0.8, testBall ? '#2c493e' : '#293c46');
  disc(ctx, 0, 0, r, metal);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.51, r * 0.88, -0.68, 0, Math.PI * 2);
  ctx.strokeStyle = '#d9e6db79';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.93, Math.PI * 0.17, Math.PI * 0.69);
  ctx.strokeStyle = '#edb477a0';
  ctx.stroke();
}

function drawWheel(ctx, { r }) {
  const sidewall = ctx.createLinearGradient(0, -r, 0, r);
  sidewall.addColorStop(0, '#54676a');
  sidewall.addColorStop(1, '#192b30');
  disc(ctx, 0, 0, r + 1, '#273539');
  disc(ctx, 0, 0, r, sidewall);
  for (let index = 0; index < 20; index++) {
    ctx.save();
    ctx.rotate(index * Math.PI / 10);
    stroke(ctx, [[r * 0.87, -1], [r * 0.98, 2]], '#142629', 2.2);
    ctx.restore();
  }
  disc(ctx, 0, 0, r * 0.72, '#0f272b');
  disc(ctx, 0, 0, r * 0.64, '#a76b41');
  for (let index = 0; index < 5; index++) {
    ctx.save();
    ctx.rotate(index * Math.PI * 0.4);
    stroke(ctx, [[r * 0.16, 0], [r * 0.61, -r * 0.06]], '#ffe0a0', r * 0.13);
    ctx.restore();
  }
  disc(ctx, 0, 0, r * 0.49, '#5c4438');
  disc(ctx, 0, 0, r * 0.41, '#dfad68');
  for (let index = 0; index < 5; index++) {
    const angle = index * Math.PI * 0.4;
    rivet(ctx, r * 0.29 * Math.cos(angle), r * 0.29 * Math.sin(angle), r * 0.05);
  }
  disc(ctx, 0, 0, r * 0.17, '#354c4d');
}

function drawBomb(ctx, { r, fuse, id = 0 }) {
  const size = r * 1.63;
  const stick = size * 0.36;
  const red = ctx.createLinearGradient(0, -r, 0, r);
  red.addColorStop(0, '#fd9068');
  red.addColorStop(0.6, '#e35b46');
  red.addColorStop(1, '#a52e32');
  for (const x of [-size * 0.34, size * 0.34, 0]) {
    rounded(ctx, x - stick / 2, -size / 2, stick, size, 2.8, red, '#622e32', 1.65);
    stroke(ctx, [[x - stick * 0.22, -size * 0.4], [x - stick * 0.22, size * 0.4]], '#ffb18d', 1.2);
  }
  rounded(ctx, -size * 0.56, -r * 0.31, size * 1.12, r * 0.63, 1.5, '#f1cd89', '#5f3934', 1.3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#653d38';
  ctx.font = `bold ${r * 0.48}px monospace`;
  ctx.fillText('TNT', 0, 0.45);
  const spark = { x: r * 0.62, y: -r * 1.1 };
  ctx.beginPath();
  ctx.moveTo(0, -size / 2);
  ctx.quadraticCurveTo(r * 0.19, -r * 1.43, spark.x, spark.y);
  ctx.strokeStyle = '#463d32';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  if (Number.isFinite(fuse)) {
    const flare = 0.65 + Math.sin(fuse * 81 + id) * 0.3;
    disc(ctx, spark.x, spark.y, 4.5 * flare + 1.7, '#f99b4f');
    disc(ctx, spark.x, spark.y, 2.1, '#fff6bb');
    stroke(ctx, [[spark.x - 5, spark.y + 2], [spark.x + 7, spark.y - 4]], '#fadd9a', 1.1);
  }
}

function drawAnchor(ctx, body) {
  const r = Math.max(10, body.r || 0);
  const metal = ctx.createLinearGradient(0, -r, 0, r);
  metal.addColorStop(0, '#9ba9a0');
  metal.addColorStop(1, '#3a5356');
  const hex = [];
  for (let index = 0; index < 6; index++) {
    const angle = index * Math.PI / 3;
    hex.push([r * Math.sin(angle), r * Math.cos(angle)]);
  }
  ctx.beginPath();
  ctx.moveTo(hex[0][0], hex[0][1]);
  for (const point of hex.slice(1)) ctx.lineTo(point[0], point[1]);
  ctx.closePath();
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.strokeStyle = '#2b4447';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  disc(ctx, 0, 0, r * 0.56, '#d5d1ab');
  disc(ctx, 0, 0, r * 0.34, '#233738');
  disc(ctx, -0.5, -0.7, r * 0.14, '#7daa98');
}

const materialPainter = {
  beam: drawBeam, box: drawBox, target: drawBox, ball: drawBall,
  wheel: drawWheel, bomb: drawBomb, anchor: drawAnchor,
};

export function drawPart(ctx, body) {
  const paint = materialPainter[body.kind];
  if (!paint) return;
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.a || 0);
  paint(ctx, body);
  ctx.restore();
}

export function drawLink(ctx, joint, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  const points = [[0, 0], [distance, 0]];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (joint.kind === 'spring' && distance > 14) {
    const hooks = Math.min(9, distance * 0.16);
    const loops = Math.max(4, Math.min(12, Math.round((joint.length || distance) / 11)));
    const coils = [[0, 0], [hooks, 0]];
    for (let index = 0; index < loops * 2; index++) {
      const along = hooks + (distance - hooks * 2) * ((index + 0.5) / (loops * 2));
      coils.push([along, index % 2 ? -5.5 : 5.5]);
    }
    coils.push([distance - hooks, 0], [distance, 0]);
    stroke(ctx, coils, '#36474b', 4.7);
    stroke(ctx, coils, '#b7d9d1', 2.4);
  } else if (joint.kind === 'rope') {
    const sag = Math.min(80, Math.max(0, (joint.length || distance) - distance) * 0.7);
    const slope = Math.atan2(dy, dx);
    const cable = Array.from({ length: 15 }, (_, index) => {
      const progress = index / 14;
      const curve = 4 * progress * (1 - progress) * sag;
      return [distance * progress + Math.sin(slope) * curve, Math.cos(slope) * curve];
    });
    stroke(ctx, cable, '#493e36', 4);
    stroke(ctx, cable, '#e0bd7f', 2.2);
    ctx.setLineDash([2, 4]);
    stroke(ctx, cable, '#8f654b', 1.4);
    ctx.setLineDash([]);
  } else if (distance > 2) {
    stroke(ctx, points, '#4d5353', 3);
  }
  rivet(ctx, 0, 0, joint.kind === 'pin' ? 3 : 2.5);
  if (distance > 5) rivet(ctx, distance, 0, 2.5);
  ctx.restore();
}
