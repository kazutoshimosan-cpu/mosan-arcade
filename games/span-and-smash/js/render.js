import { worldPoint } from './physics.js';
import { PARTS, drawLink, drawPart } from './parts.js';

export const YARD_WIDTH = 1120;
export const YARD_HEIGHT = 560;

const INK = '#223d42';
const PAPER = '#fbf0d2';
const CORAL = '#bd4f3d';
const MINT = '#55a08b';

function shape(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function number(seed) {
  const value = Math.sin(seed * 39.679 + 9.82) * 104003.43;
  return value - Math.floor(value);
}

function text(ctx, string, x, y, size, fill, align = 'left') {
  ctx.font = `700 ${size}px ui-monospace, Menlo, monospace`;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(string, x, y);
}

function paintSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, YARD_HEIGHT * 0.8);
  sky.addColorStop(0, '#a6bebb');
  sky.addColorStop(0.45, '#d7d2b5');
  sky.addColorStop(0.76, '#f6d5a6');
  sky.addColorStop(1, '#edd1aa');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, YARD_WIDTH, YARD_HEIGHT);

  const halo = ctx.createRadialGradient(880, 118, 28, 880, 118, 145);
  halo.addColorStop(0, '#ffefc4b9');
  halo.addColorStop(1, '#ffefc400');
  circle(ctx, 880, 118, 145, halo);
  circle(ctx, 880, 118, 40, '#fff2c8');

  ctx.save();
  ctx.globalAlpha = 0.37;
  for (const [x, y, w] of [[65, 88, 300], [537, 103, 172], [827, 154, 250], [265, 161, 126], [11, 180, 146]]) {
    shape(ctx, [[x, y], [x + w * 0.17, y - 5], [x + w * 0.36, y - 5], [x + w * 0.46, y - 12],
      [x + w * 0.62, y - 13], [x + w * 0.73, y - 5], [x + w, y - 2], [x + w * 0.75, y + 2],
      [x + w * 0.36, y + 4]], '#fff4d3');
  }
  ctx.restore();
}

function paintRidges(ctx) {
  shape(ctx, [[0, 269], [56, 236], [102, 193], [147, 209], [184, 183], [237, 241], [286, 211],
    [342, 229], [386, 212], [454, 253], [504, 233], [553, 267], [640, 247], [688, 203],
    [720, 196], [773, 231], [817, 226], [869, 256], [936, 223], [983, 169], [1020, 209],
    [1075, 186], [1120, 209], [1120, 560], [0, 560]], '#a8ada0');
  shape(ctx, [[0, 269], [102, 193], [153, 264], [184, 183], [234, 243], [286, 211], [317, 246],
    [389, 232], [454, 253], [553, 273], [602, 296], [0, 310]], '#c7c2a8');
  shape(ctx, [[656, 250], [720, 196], [756, 247], [818, 271], [871, 253], [935, 224], [983, 169],
    [1018, 228], [1075, 186], [1120, 216], [1120, 299], [848, 289]], '#c7c0a5');
  shape(ctx, [[0, 306], [76, 259], [121, 273], [151, 246], [213, 271], [235, 266], [307, 320],
    [389, 291], [435, 321], [494, 309], [551, 351], [633, 328], [670, 341], [748, 306],
    [810, 314], [854, 292], [888, 307], [942, 258], [971, 270], [1002, 252], [1046, 274],
    [1120, 237], [1120, 560], [0, 560]], '#969a8b');
  shape(ctx, [[0, 351], [88, 317], [175, 326], [234, 316], [305, 366], [381, 340], [440, 372],
    [481, 366], [550, 391], [619, 381], [676, 406], [765, 360], [809, 368], [892, 328],
    [965, 351], [1032, 313], [1120, 301], [1120, 560], [0, 560]], '#a8a18a');
  shape(ctx, [[0, 420], [88, 409], [148, 376], [256, 383], [341, 426], [424, 410], [451, 421],
    [536, 408], [614, 446], [679, 440], [760, 398], [848, 425], [984, 383], [1058, 392],
    [1120, 351], [1120, 560], [0, 560]], '#c2a987');
  shape(ctx, [[0, 481], [145, 465], [240, 441], [329, 458], [412, 469], [505, 454], [605, 480],
    [697, 473], [829, 451], [972, 457], [1120, 420], [1120, 560], [0, 560]], '#d0b08b');

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  line(ctx, [[0, 373], [176, 356], [255, 367], [344, 394], [458, 383], [510, 397]], '#ecd8ab74', 2);
  line(ctx, [[556, 442], [655, 428], [691, 410], [719, 383], [809, 381], [903, 353], [1016, 357], [1120, 325]], '#ebd0a265', 3);
  line(ctx, [[751, 438], [791, 419], [916, 421], [963, 406], [1051, 404]], '#e4cba698', 1.6);
  for (const [x, y, slope, scale] of [[55, 342, -0.23, 0.85], [275, 353, 0.29, 0.62], [471, 390, 0.2, 0.48], [738, 392, -0.41, 0.67], [999, 330, -0.24, 0.75]]) {
    for (let i = 0; i < 8; i++) {
      const dx = i * 8 + number(i + x) * 6;
      const h = (6 + number(i + y) * 14) * scale;
      const baseY = y + dx * slope;
      shape(ctx, [[x + dx - h * 0.27, baseY], [x + dx, baseY - h], [x + dx + h * 0.25, baseY]], '#6e85746e');
    }
  }
  ctx.restore();
}

function paintTerrain(ctx, body) {
  const x = body.x - body.w / 2;
  const y = body.y - body.h / 2;
  const w = body.w;
  const h = body.h;
  if (x >= YARD_WIDTH || x + w <= 0 || y >= YARD_HEIGHT || y + h <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const rock = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 210));
  rock.addColorStop(0, '#b97d5c');
  rock.addColorStop(0.35, '#9a634e');
  rock.addColorStop(0.62, '#76564c');
  rock.addColorStop(1, '#394e50');
  ctx.fillStyle = rock;
  ctx.fillRect(x, y, w, h);

  let seam = [[x - 5, y + 10], [x + w + 5, y + 10]];
  const strata = ['#d29a70', '#bc7957', '#a36450', '#865f54', '#665955', '#4f5553', '#405657', '#395253'];
  for (let layer = 0; layer < strata.length; layer++) {
    const floor = [];
    for (let offset = 0; offset <= w + 58; offset += 58) {
      const index = offset / 58;
      const variance = number(index + layer * 7 + x) * 20;
      floor.push([x - 2 + offset, y + 22 + layer * 24 + index * 0.75 + variance]);
    }
    shape(ctx, [...seam, ...floor.slice().reverse()], strata[layer]);
    line(ctx, floor, layer < 4 ? '#efaf824f' : '#202d3266', 1.5);
    seam = floor;
  }

  for (let index = 0; index < w / 9; index++) {
    const px = x + number(index + x + 1) * w;
    const py = y + 22 + number(index + y + 49) * Math.min(h, YARD_HEIGHT - y);
    const delta = 7 + number(index + 76) * 29;
    const shade = index % 3 ? '#684b405a' : '#edbf8c53';
    shape(ctx, [[px, py], [px + delta, py - 5], [px + delta * 0.62, py + 1], [px + 3, py + 3]], shade);
  }
  for (let index = 0; index < w / 75; index++) {
    const px = x + index * 75 + 24 + number(index + y) * 21;
    const py = y + 16 + number(index + w) * Math.min(h, YARD_HEIGHT - y) * 0.62;
    const length = 37 + number(index + h) * 80;
    const fracture = [[px + 27, py], [px + 16, py + length * 0.4], [px + 19, py + length * 0.58], [px + 2, py + length]];
    line(ctx, fracture.map(([fx, fy]) => [fx + 2, fy]), '#ffe1a629', 1.5);
    line(ctx, fracture, '#332e3969', 1.4);
  }

  const west = body.zone === 'west';
  const east = body.zone === 'east';
  if (west || east) {
    const rim = west ? x + w : x;
    const dir = west ? -1 : 1;
    shape(ctx, [[rim, y], [rim + dir * 43, y], [rim + dir * 30, y + 44], [rim + dir * 47, y + 92],
      [rim + dir * 12, y + 128], [rim + dir * 23, y + 190], [rim, y + 240]], '#453e3e59');
    line(ctx, [[rim + dir * 1, y + 10], [rim + dir * 1, y + h]], '#65483d', 2);
  }

  ctx.fillStyle = '#193e43';
  ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = '#f4ca7f';
  ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = '#5f8077';
  ctx.fillRect(x, y + 4, w, 2);
  for (let offset = 12; offset < w; offset += 34) circle(ctx, x + offset, y + 8, 1.2, '#d5a468');
  if (west || east) {
    const edge = west ? x + w - 73 : x;
    ctx.fillStyle = '#d18e4b';
    ctx.fillRect(edge, y + 2, 73, 10);
    ctx.save();
    ctx.beginPath();
    ctx.rect(edge, y + 2, 73, 10);
    ctx.clip();
    for (let index = -1; index < 8; index++) {
      const left = edge + index * 13;
      shape(ctx, [[left, y + 12], [left + 6, y + 12], [left + 16, y + 2], [left + 10, y + 2]], '#3c4541');
    }
    ctx.restore();
  }
  ctx.restore();
}

function paintGrid(ctx) {
  ctx.save();
  ctx.fillStyle = '#26494d29';
  for (let x = 20; x < YARD_WIDTH; x += 20) {
    for (let y = 20; y < YARD_HEIGHT; y += 20) ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
  }
  ctx.restore();
}

function paintSocket(ctx, point, color = MINT) {
  circle(ctx, point.x, point.y, 9, PAPER);
  circle(ctx, point.x, point.y, 6.3, INK);
  circle(ctx, point.x, point.y, 3, color);
}

function paintFlag(ctx, point, label, passed = false) {
  const rootY = point.y;
  const y = rootY - 54;
  const x = point.x;
  const color = passed ? '#30715f' : INK;
  line(ctx, [[x, rootY], [x, y - 4]], PAPER, 5);
  line(ctx, [[x, rootY], [x, y - 4]], color, 2.4);
  const width = label.length * 7.1 + 20;
  shape(ctx, [[x, y - 4], [x + width, y - 4], [x + width - 9, y + 8], [x + width, y + 20], [x, y + 20]], color);
  text(ctx, label, x + 7, y + 8, 11, PAPER);
}

function paintObjective(ctx, objective) {
  if (!objective) return;
  if (objective.lineY !== undefined) {
    const lineY = objective.lineY;
    ctx.setLineDash([10, 7]);
    line(ctx, [[24, lineY], [YARD_WIDTH - 24, lineY]], objective.passed ? '#378a6e' : '#a85242', 2);
    ctx.setLineDash([]);
    ctx.fillStyle = INK;
    ctx.fillRect(24, lineY - 30, 111, 23);
    text(ctx, 'TARGET HEIGHT', 32, lineY - 18, 11, PAPER);
  }
  for (const point of objective.sockets || []) paintSocket(ctx, point);
  if (objective.start) paintFlag(ctx, objective.start, 'START');
  if (objective.finish) paintFlag(ctx, objective.finish, objective.passed ? 'CROSSED' : 'FINISH', objective.passed);
  for (const point of objective.targets || []) {
    const color = point.down ? '#367d64' : CORAL;
    const x = point.x;
    const y = point.y;
    line(ctx, [[x - 24, y - 2], [x - 24, y + 6], [x + 24, y + 6], [x + 24, y - 2]], PAPER, 4);
    line(ctx, [[x - 24, y - 2], [x - 24, y + 6], [x + 24, y + 6], [x + 24, y - 2]], color, 2);
  }
}

function paintBlast(ctx, blast) {
  const remaining = Math.max(0, blast.life / blast.max);
  const radius = (blast.r || 130) * (1 - remaining ** 2 * 0.84);
  ctx.save();
  ctx.globalAlpha = remaining ** 0.84;
  ctx.beginPath();
  ctx.arc(blast.x, blast.y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#fff0b5';
  ctx.lineWidth = 3 + remaining * 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(blast.x, blast.y, radius * 0.91, 0, Math.PI * 2);
  ctx.strokeStyle = '#f28c4a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(blast.x, blast.y, radius * 1.08, 0, Math.PI * 2);
  ctx.setLineDash([2, 9]);
  ctx.strokeStyle = '#b95d47';
  ctx.lineWidth = 1.9;
  ctx.stroke();
  ctx.setLineDash([]);
  const flash = ctx.createRadialGradient(blast.x, blast.y, 0, blast.x, blast.y, radius * 0.8);
  flash.addColorStop(0, '#fff7da');
  flash.addColorStop(0.35, '#ffd07dbb');
  flash.addColorStop(1, '#f18b4700');
  circle(ctx, blast.x, blast.y, radius * 0.8, flash);
  if (remaining > 0.65) {
    const hot = (remaining - 0.65) / 0.35;
    const points = [];
    for (let index = 0; index < 16; index++) {
      const angle = index * Math.PI / 8;
      const reach = radius * (index % 2 ? 0.12 : 0.19 + number(blast.y + index) * 0.22);
      points.push([blast.x + Math.cos(angle) * reach, blast.y + Math.sin(angle) * reach]);
    }
    ctx.globalAlpha = hot;
    shape(ctx, points, '#fff8cf');
    ctx.globalAlpha = remaining ** 0.84;
  }
  for (let index = 0; index < 13; index++) {
    const angle = index * Math.PI * 2 / 13 + number(blast.x + index) * 0.29;
    const end = radius * (0.86 + number(blast.y + index) * 0.34);
    const start = end * (0.66 + number(index) * 0.25);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    line(ctx, [[blast.x + dx * start, blast.y + dy * start], [blast.x + dx * end, blast.y + dy * end]],
      index % 3 === 0 ? '#fff3ab' : '#df894d', 1.6 + remaining * 1.9);
  }
  ctx.restore();
}

function paintDraftDimension(ctx, start, end, color) {
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (length < 28) return;
  const centerX = Math.max(36, Math.min(YARD_WIDTH - 36, (start.x + end.x) / 2));
  const centerY = Math.max(20, (start.y + end.y) / 2 - 22);
  const label = `${Math.round(length)} px`;
  const width = label.length * 7.2 + 12;
  ctx.fillStyle = color;
  ctx.fillRect(centerX - width / 2, centerY - 8, width, 17);
  text(ctx, label, centerX, centerY + 1, 11, PAPER, 'center');
}

function paintPreview(ctx, preview) {
  const color = preview.valid === false ? '#ac4940' : '#2b7566';
  ctx.save();
  ctx.globalAlpha = 0.72;
  if (preview.start && preview.end && (preview.kind === 'rope' || preview.kind === 'spring')) {
    drawLink(ctx, { kind: preview.kind }, preview.start, preview.end);
  } else {
    drawPart(ctx, { ...PARTS[preview.kind], ...preview });
  }
  ctx.restore();
  ctx.save();
  if (preview.start && preview.end) {
    for (const point of [preview.start, preview.end]) paintSocket(ctx, point, color);
    paintDraftDimension(ctx, preview.start, preview.end, color);
  }
  for (const link of preview.links || []) {
    if (link.start && link.end) line(ctx, [[link.start.x, link.start.y], [link.end.x, link.end.y]], color, 2);
  }
  if (Number.isFinite(preview.x) && Number.isFinite(preview.y)) {
    const margin = preview.r ? preview.r + 6 : 10;
    const x = preview.x;
    const y = preview.y;
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, margin, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    line(ctx, [[x - margin - 7, y], [x - margin + 1, y]], color, 2);
    line(ctx, [[x + margin - 1, y], [x + margin + 7, y]], color, 2);
    if (preview.snap) paintSocket(ctx, { x, y }, color);
  }
  ctx.restore();
}

export class YardRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(YARD_WIDTH * ratio);
    canvas.height = Math.round(YARD_HEIGHT * ratio);
    this.ratio = ratio;
    this.background = document.createElement('canvas');
    this.background.width = YARD_WIDTH;
    this.background.height = YARD_HEIGHT;
    const backdrop = this.background.getContext('2d');
    paintSky(backdrop);
    paintRidges(backdrop);
    this.terrain = document.createElement('canvas');
    this.terrain.width = YARD_WIDTH;
    this.terrain.height = YARD_HEIGHT;
    this.terrainKey = '';
  }

  toPoint(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * YARD_WIDTH / rect.width,
      y: (clientY - rect.top) * YARD_HEIGHT / rect.height,
    };
  }

  render(world, view) {
    const ctx = this.ctx;
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.drawImage(this.background, 0, 0);
    if (view.building) paintGrid(ctx);
    const terrainBodies = world.bodies.filter(body => body.kind === 'terrain');
    const terrainKey = terrainBodies.map(({ x, y, w, h, zone }) => `${x},${y},${w},${h},${zone}`).join('|');
    if (terrainKey !== this.terrainKey) {
      const layer = this.terrain.getContext('2d');
      layer.clearRect(0, 0, YARD_WIDTH, YARD_HEIGHT);
      for (const body of terrainBodies) paintTerrain(layer, body);
      this.terrainKey = terrainKey;
    }
    ctx.drawImage(this.terrain, 0, 0);
    paintObjective(ctx, view.objective);
    for (const trail of view.trails || []) {
      ctx.globalAlpha = Math.max(0, trail.alpha ?? 0.36);
      circle(ctx, trail.x, trail.y, trail.r ?? 2, trail.color || '#fff3c9');
    }
    ctx.globalAlpha = 1;
    for (const joint of world.joints) {
      if (joint.kind !== 'pin') drawLink(ctx, joint, worldPoint(joint.a, joint.ax, joint.ay), worldPoint(joint.b, joint.bx, joint.by));
    }
    for (const body of world.bodies) drawPart(ctx, body);
    for (const joint of world.joints) {
      if (joint.kind === 'pin') drawLink(ctx, joint, worldPoint(joint.a, joint.ax, joint.ay), worldPoint(joint.b, joint.bx, joint.by));
    }
    for (const blast of view.blasts || []) paintBlast(ctx, blast);
    for (const particle of view.particles || []) {
      ctx.globalAlpha = Math.max(0, Math.min(1, particle.life / particle.max));
      if (Math.hypot(particle.vx || 0, particle.vy || 0) > 130 && particle.r < 4) {
        line(ctx, [[particle.x, particle.y], [particle.x - particle.vx * 0.013, particle.y - particle.vy * 0.013]],
          particle.color || '#fff0bb', Math.max(1, particle.r));
      } else {
        circle(ctx, particle.x, particle.y, particle.r, particle.color || '#fff0bb');
      }
    }
    ctx.globalAlpha = 1;
    if (view.aim?.start && view.aim.end) {
      ctx.setLineDash([7, 5]);
      line(ctx, [[view.aim.start.x, view.aim.start.y], [view.aim.end.x, view.aim.end.y]], INK, 2.4);
      ctx.setLineDash([]);
      paintSocket(ctx, view.aim.end, PAPER);
    }
    if (view.preview) paintPreview(ctx, view.preview);
  }
}
