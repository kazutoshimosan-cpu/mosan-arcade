(() => {
  'use strict';

  function polygon(ctx, points, color) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawImpact(ctx, mark, age) {
    const { x, y, kind, player, type } = mark;
    const guard = kind === 'block';
    const counter = kind === 'counter';
    const special = type === 'special';
    const color = guard ? '#a8ffff' : special && player === 1 ? '#8dfffb' : '#ff9c47';
    const size = guard ? 0.74 : counter || special ? 1.27 : 1;
    const fade = Math.max(0, 1 - age / (guard ? 23 : 34));
    if (!fade) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.globalAlpha = fade;
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 103);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'transparent');
    ctx.globalAlpha *= 0.57;
    ctx.fillStyle = glow;
    ctx.fillRect(-103, -103, 206, 206);
    ctx.globalAlpha = fade;
    if (guard) {
      ctx.strokeStyle = '#d4ffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38 + age * 0.75, 58 + age * 0.75, 0.22, -1.31, 1.31);
      ctx.stroke();
    } else {
      const ring = 37 + age * 2.15;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring * 1.33, ring * 0.55, -0.29, 0.1, 5.9);
      ctx.stroke();
      if (age < 12) {
        const star = [[-40, 2], [-16, -9], [-76, -40], [-16, -25], [-17, -66], [11, -24],
          [45, -38], [24, -10], [92, 4], [22, 10], [31, 37], [5, 21], [-30, 52], [-11, 10]];
        polygon(ctx, star, color);
        ctx.scale(0.58, 0.58);
        polygon(ctx, star, '#fffada');
        ctx.scale(1 / 0.58, 1 / 0.58);
      }
    }
    const random = Ember.seededRandom(mark.seed);
    for (let i = 0; i < 31; i++) {
      const theta = random() * Math.PI * 2;
      const radius = 19 + random() * 83 + age * (0.7 + random() * 3.5);
      const length = 5 + random() * 31;
      const vx = Math.cos(theta);
      const vy = Math.sin(theta) * 0.72;
      const px = vx * radius;
      const py = vy * radius;
      polygon(ctx, [[px, py - (i % 3 + 0.8)], [px + vx * length, py + vy * length], [px, py + (i % 3 + 0.8)],
        [px - vx * length * 0.27, py - vy * length * 0.27]], i % 4 === 0 ? '#fff4cd' : color);
    }
    ctx.restore();
  }

  function drawProjectile(ctx, shot, clock) {
    ctx.save();
    ctx.translate(shot.x, shot.y);
    ctx.scale(shot.face, 1);
    const glow = ctx.createRadialGradient(5, 0, 3, 0, 0, 78);
    glow.addColorStop(0, '#fff3ad');
    glow.addColorStop(0.28, '#ff6b48b0');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(-78, -78, 156, 156);
    for (let i = 0; i < 7; i++) {
      const offset = Math.sin(clock * 0.26 + i * 2.3) * (4 + i * 2);
      polygon(ctx, [[-150 + i * 13, offset * 2], [-27, -20 + offset], [27, -14 + offset * 0.4],
        [39, offset * 0.3], [16, 20 + offset], [-23, 13 + offset]], ['#da3448', '#ff6846', '#ffc468'][i % 3]);
    }
    polygon(ctx, [[-63, 2], [-14, -13], [23, -10], [39, 1], [21, 13], [-10, 10]], '#fff9cb');
    ctx.restore();
  }

  function drawSpecialRibbon(ctx, fighter) {
    const { attack, x, y } = fighter;
    if (!attack || attack.type !== 'special' || fighter.id !== 'marin' || attack.age < 7 || attack.age > 25) return;
    const phase = attack.age - 7;
    const opacity = Math.min(1, phase / 3, (19 - phase) / 7);
    ctx.save();
    ctx.translate(x, y - 116);
    ctx.scale(attack.face, 1);
    ctx.globalAlpha *= opacity;
    const sweep = ctx.createLinearGradient(0, 34, 252, -44);
    sweep.addColorStop(0, '#247ba500');
    sweep.addColorStop(0.52, '#2ac4f8b0');
    sweep.addColorStop(0.82, '#84fff8');
    sweep.addColorStop(1, '#e2fffd');
    ctx.beginPath();
    ctx.moveTo(-86, 79);
    ctx.bezierCurveTo(19, 113, 199, 20, 272, -69);
    ctx.bezierCurveTo(246, 16, 109, 124, 3, 102);
    ctx.quadraticCurveTo(-60, 95, -86, 79);
    ctx.fillStyle = sweep;
    ctx.fill();
    ctx.strokeStyle = '#deffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-35, 94);
    ctx.quadraticCurveTo(125, 107, 257, -38);
    ctx.stroke();
    ctx.strokeStyle = '#70dfe9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(41, 119);
    ctx.quadraticCurveTo(186, 88, 275, -39);
    ctx.stroke();
    ctx.restore();
  }

  function drawCombatEffects(ctx, match) {
    for (const shot of match.projectiles) drawProjectile(ctx, shot, match.clock);
    for (const fighter of match.fighters) drawSpecialRibbon(ctx, fighter);
    for (const mark of match.marks) {
      const age = match.clock - mark.at;
      if (mark.kind === 'launch' || mark.kind === 'throw') {
        if (age >= 22) continue;
        ctx.save();
        ctx.globalAlpha = (1 - age / 22) * 0.75;
        ctx.strokeStyle = mark.player === 0 ? '#ffad54' : '#8efbff';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.ellipse(mark.x, mark.y + 72, 17 + age * 2.4 + i * 11, 8 + age * 1.2 + i * 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else drawImpact(ctx, mark, age);
    }
  }

  Object.assign(globalThis.Ember ??= {}, { drawCombatEffects });
})();
