(() => {
  'use strict';

  const INK = '#161221';
  const CREAM = '#fff0d1';
  const PAPER = '#e0cbb5';
  const RED = '#ff7558';
  const BLUE = '#91f8ff';
  const sans = 'Arial, sans-serif';
  const MENU_Y = { title: 528, result: 371 };

  function path(ctx, points, fill, stroke, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function line(ctx, x1, y1, x2, y2, color, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function label(ctx, value, x, y, options = {}) {
    const { color = CREAM, size = 14, align = 'left', weight = 700, tracking = 2, slant = false } = options;
    ctx.save();
    ctx.font = (slant ? 'italic ' : '') + weight + ' ' + size + 'px ' + sans;
    ctx.letterSpacing = tracking + 'px';
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
    ctx.restore();
  }

  function display(ctx, value, center, baseline, width, height, light, dark = light) {
    ctx.save();
    ctx.font = 'italic 900 ' + height + 'px ' + sans;
    const original = ctx.measureText(value).width;
    ctx.translate(center, baseline);
    ctx.scale(width / original, 1);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#170f22';
    ctx.lineWidth = 11;
    ctx.strokeText(value, 2, 5);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#704041';
    ctx.strokeText(value, 0, 0);
    const fill = ctx.createLinearGradient(0, -height * 0.72, 0, -1);
    fill.addColorStop(0, light);
    fill.addColorStop(1, dark);
    ctx.fillStyle = fill;
    ctx.fillText(value, 0, 0);
    ctx.restore();
  }

  function diamond(ctx, x, y, radius, fill, stroke) {
    path(ctx, [[x, y - radius], [x + radius, y], [x, y + radius], [x - radius, y]], fill, stroke);
  }

  function frame(ctx, muted) {
    const trim = '#eed3a16c';
    line(ctx, 25, 20, 25, 56, trim);
    line(ctx, 25, 20, 64, 20, trim);
    line(ctx, 1255, 20, 1255, 56, trim);
    line(ctx, 1216, 20, 1255, 20, trim);
    line(ctx, 25, 779, 25, 743, trim);
    line(ctx, 25, 779, 64, 779, trim);
    line(ctx, 1255, 779, 1255, 743, trim);
    line(ctx, 1216, 779, 1255, 779, trim);
    label(ctx, muted ? 'SOUND OFF  M' : 'SOUND ON  M', 1239, 37, { align: 'right', tracking: 1.2, size: 10, color: PAPER });
  }

  function button(ctx, word, centerY, key) {
    const x = 512, y = centerY - 24, w = 256, h = 48;
    path(ctx, [[x + 8, y + 5], [x + w + 4, y + 5], [x + w - 4, y + h + 5], [x, y + h + 5]], '#100b19');
    path(ctx, [[x + 8, y], [x + w + 4, y], [x + w - 4, y + h], [x, y + h]], CREAM, '#fff9e7');
    path(ctx, [[x + w - 48, y], [x + w + 4, y], [x + w - 4, y + h], [x + w - 56, y + h]], '#e3b781');
    label(ctx, word, x + 29, y + 30, { size: 16, color: INK, tracking: 1.65, weight: 900, slant: true });
    label(ctx, key, x + w - 23, y + 29, { size: key.length > 1 ? 9 : 13, color: INK, tracking: 0.4, align: 'center' });
  }

  function titlePanels(ctx) {
    path(ctx, [[34, 646], [1246, 646], [1246, 766], [34, 766]], '#12101de9', '#d6aa724d');
    line(ctx, 640, 665, 640, 748, '#d6aa7240');
    const controls = [
      { x: 61, keys: ['A / D', 'W', 'S', 'F', 'G', 'H'] },
      { x: 666, keys: ['← / →', '↑', '↓', 'K', 'L', 'O'] },
    ];
    for (let i = 0; i < 2; i++) {
      const { x, keys } = controls[i];
      const fighter = Ember.roster[i];
      label(ctx, 'P' + (i + 1), x, 676, { color: fighter.color, size: 11 });
      label(ctx, fighter.name, x + 31, 677, { size: 16, weight: 900, slant: true });
      label(ctx, fighter.technique, x + 545, 677, { align: 'right', size: 11, color: fighter.color, tracking: 1.3 });
      const actions = ['MOVE', 'JUMP', 'GUARD', 'JAB', 'KICK', 'SPECIAL'];
      for (let k = 0; k < keys.length; k++) {
        const px = x + k * 92;
        ctx.fillStyle = '#332b35';
        ctx.fillRect(px, 693, 79, 28);
        ctx.strokeStyle = k === 5 ? fighter.color : '#c2a08755';
        ctx.strokeRect(px + 0.5, 693.5, 78, 27);
        label(ctx, keys[k], px + 40, 712, { align: 'center', size: 14, tracking: 0.25, color: k === 5 ? fighter.pale : CREAM });
        label(ctx, actions[k], px + 40, 742, { align: 'center', size: 10, tracking: 1.25, color: PAPER });
      }
    }
  }

  function title(ctx, drawStage, match, muted) {
    drawStage(ctx, { frame: 105, focus: 640, scene: 'title' });
    const haze = ctx.createRadialGradient(640, 360, 70, 640, 370, 570);
    haze.addColorStop(0, '#130d21a9');
    haze.addColorStop(0.65, '#160f2290');
    haze.addColorStop(1, '#160f2200');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, 1280, 646);
    for (const f of match.fighters) {
      Ember.drawFighter(ctx, { ...f, x: f.index === 0 ? 226 : 1054, y: 642, scale: 1.54, pose: 'idle', phase: 0.2 }, 101);
    }
    frame(ctx, muted);
    label(ctx, 'EMBER SHRINE', 42, 37, { color: PAPER, size: 10, tracking: 2.6 });
    diamond(ctx, 640, 214, 7, '#fbb06f', '#ffdfab');
    line(ctx, 482, 220, 623, 220, '#f7c28c7c');
    line(ctx, 657, 220, 798, 220, '#f7c28c7c');
    label(ctx, 'LOCAL VERSUS  /  2 PLAYERS', 640, 193, { align: 'center', size: 13, color: CREAM, tracking: 4.3 });
    display(ctx, 'EMBER', 635, 340, 487, 137, '#fff2d4', '#f8b193');
    display(ctx, 'CLASH', 639, 455, 563, 171, '#ffdb9b', '#ec623e');
    button(ctx, 'START DUEL', MENU_Y.title, 'ENTER');
    label(ctx, 'FIRST TO TWO ROUNDS', 640, 577, { align: 'center', size: 12, tracking: 3.1, color: CREAM });
    titlePanels(ctx);
  }

  function healthPanel(ctx, f, won) {
    const x = f.index === 0 ? 53 : 1227;
    const dir = f.index === 0 ? 1 : -1;
    const local = (u, v) => [x + u * dir, v];
    ctx.save();
    ctx.textAlign = dir > 0 ? 'left' : 'right';
    label(ctx, f.style.name, x + dir * 45, 78, { color: CREAM, size: 29, weight: 900, tracking: 1.2, align: ctx.textAlign, slant: true });
    label(ctx, f.style.epithet, x + dir * 481, 75, { color: f.style.pale, size: 10, tracking: 1.6, align: dir > 0 ? 'right' : 'left' });
    path(ctx, [local(0, 50), local(34, 50), local(28, 79), local(0, 79)], f.style.color);
    label(ctx, 'P' + (f.index + 1), x + dir * 14, 69, { align: 'center', color: INK, size: 12, tracking: 0.5, weight: 900 });
    const meterShape = (len) => [local(0, 89), local(len, 89), local(Math.max(0, len - 8), 112), local(0, 112)];
    path(ctx, [local(-4, 85), local(489, 85), local(479, 116), local(-4, 116)], '#120e1c', '#e3b98d85');
    path(ctx, meterShape(483), '#392739');
    path(ctx, meterShape(f.trail * 4.83), '#cde3ba');
    if (f.health) {
      const fill = ctx.createLinearGradient(0, 89, 0, 112);
      fill.addColorStop(0, f.style.pale);
      fill.addColorStop(0.19, f.style.color);
      fill.addColorStop(1, f.style.low);
      path(ctx, meterShape(f.health * 4.83), fill);
      line(ctx, ...local(0, 91), ...local(f.health * 4.83 - 2, 91), '#fff0d18a');
    }
    for (let i = 0; i < 2; i++) diamond(ctx, x + dir * (9 + i * 25), 132, 7, i < won ? f.style.pale : '#201725', f.style.color);
    ctx.restore();
  }

  function specialMeter(ctx, f, flash) {
    const x = f.index === 0 ? 53 : 1227, dir = f.index === 0 ? 1 : -1;
    const align = dir > 0 ? 'left' : 'right';
    const ready = f.meter >= 100;
    const local = (u, v) => [x + u * dir, v];
    label(ctx, f.style.technique, x, 704, { align, size: 16, slant: true, weight: 900, color: f.style.pale, tracking: 1.15 });
    const charge = ready ? (f.index === 0 ? 'H' : 'O') + ' · READY' : 'SUPER';
    label(ctx, charge, x + dir * 324, 704, { align: dir > 0 ? 'right' : 'left', size: 11, color: ready ? f.style.pale : PAPER, tracking: 2 });
    for (let i = 0; i < 5; i++) {
      const start = i * 66;
      const active = Math.max(0, Math.min(1, (f.meter - i * 20) / 20));
      path(ctx, [local(start, 718), local(start + 61, 718), local(start + 55, 735), local(start - 5, 735)], '#292536', '#daa49960');
      if (active) {
        const len = 61 * active;
        path(ctx, [local(start + 1, 720), local(start + len - 1, 720), local(start + len - 5, 733), local(start - 3, 733)],
          ready && flash ? f.style.pale : f.style.color);
      }
    }
    const keys = f.index === 0 ? 'A D MOVE   W JUMP   S GUARD    F G H ATTACK' : '← → MOVE   ↑ JUMP   ↓ GUARD    K L O ATTACK';
    label(ctx, keys, x, 757, { size: 10, color: '#ead2b7', tracking: 1, align });
  }

  function drawHUD(ctx, match, muted) {
    const header = ctx.createLinearGradient(0, 0, 0, 170);
    header.addColorStop(0, '#160e23e5');
    header.addColorStop(1, '#200e2100');
    ctx.fillStyle = header;
    ctx.fillRect(0, 0, 1280, 170);
    const footer = ctx.createLinearGradient(0, 661, 0, 800);
    footer.addColorStop(0, '#150f2000');
    footer.addColorStop(0.68, '#140f1ec4');
    footer.addColorStop(1, '#140f1e');
    ctx.fillStyle = footer;
    ctx.fillRect(0, 661, 1280, 139);
    frame(ctx, muted);
    for (let i = 0; i < 2; i++) {
      healthPanel(ctx, match.fighters[i], match.wins[i]);
      specialMeter(ctx, match.fighters[i], Math.floor(match.frame / 10) % 2 === 0);
    }
    const time = String(Math.max(0, Math.ceil(match.timer / 60))).padStart(2, '0');
    path(ctx, [[572, 54], [708, 54], [719, 67], [700, 122], [580, 122], [561, 67]], '#1b1327', '#f6bc815e', 1.4);
    label(ctx, time, 640, 105, { size: 56, align: 'center', color: Number(time) < 12 ? RED : CREAM, weight: 900, slant: true, tracking: -3 });
    label(ctx, 'ROUND ' + match.round, 640, 139, { size: 11, align: 'center', color: CREAM, tracking: 2.5 });
    label(ctx, 'EMBER SHRINE', 640, 756, { size: 10, align: 'center', color: '#d0b39c', tracking: 3 });
  }

  function combatMessage(ctx, match) {
    if (match.phase === 'intro') {
      const fight = match.phaseFrame >= 52;
      display(ctx, fight ? 'FIGHT!' : 'ROUND ' + match.round, 640, 365, fight ? 340 : 407, 94, CREAM, '#fbc488');
      return;
    }
    if (match.phase === 'outro') {
      display(ctx, match.reason === 'ko' ? 'K.O.' : 'TIME!', 640, 327, 323, 122, CREAM, '#fa8053');
      const caption = match.roundWinner === null ? 'DRAW ROUND' : match.fighters[match.roundWinner].style.name + ' TAKES ROUND ' + match.round;
      label(ctx, caption, 640, 369, { align: 'center', tracking: 3.3, size: 15 });
      return;
    }
    if (match.phase === 'result') {
      const f = match.fighters[match.winner];
      ctx.save();
      ctx.translate(0, 281);
      ctx.scale(1, 0.66);
      ctx.translate(0, -281);
      const field = ctx.createRadialGradient(640, 281, 58, 640, 281, 402);
      field.addColorStop(0, '#120b1bea');
      field.addColorStop(0.56, '#120b1ba3');
      field.addColorStop(1, '#120b1b00');
      ctx.fillStyle = field;
      ctx.fillRect(238, -121, 804, 804);
      ctx.restore();
      const title = f ? f.style.name + ' WINS' : 'DRAW MATCH';
      label(ctx, match.reason === 'ko' ? 'K.O.  /  MATCH COMPLETE' : 'TIME UP  /  MATCH COMPLETE', 640, 188,
        { align: 'center', tracking: 4, size: 14 });
      display(ctx, title, 640, 280, 485, 94, CREAM, f?.style.color ?? '#fbb076');
      label(ctx, match.wins.join('    —    '), 640, 320, { align: 'center', tracking: 4, size: 23 });
      button(ctx, 'REMATCH', MENU_Y.result, 'R');
      return;
    }
    const mark = match.marks.at(-1);
    if (!mark || match.clock - mark.at > 29) return;
    let phrase = '';
    if (mark.kind === 'counter') phrase = 'COUNTER HIT';
    else if (mark.kind === 'block') phrase = 'GUARD';
    else if (mark.kind === 'launch' || mark.kind === 'throw' || mark.type === 'special') phrase = match.fighters[mark.player].style.technique;
    if (!phrase) return;
    const color = mark.kind === 'block' ? BLUE : mark.player === 0 ? RED : BLUE;
    path(ctx, [[524, 213], [769, 213], [756, 243], [511, 243]], '#21132cda', color);
    label(ctx, phrase, 640, 233, { align: 'center', color: CREAM, size: 15, weight: 900, tracking: 2.8, slant: true });
  }

  function createPresentation(ctx, drawStage) {
    return (match, muted, fixedScene) => {
      if (match.phase === 'title') {
        title(ctx, drawStage, match, muted);
        return;
      }
      const focus = (match.fighters[0].x + match.fighters[1].x) * 0.5;
      const scene = fixedScene || (match.phase === 'result' ? 'ko' : 'fight');
      drawStage(ctx, { frame: match.clock, focus, scene });
      ctx.save();
      ctx.translate(Math.sin(match.frame * 2.1) * match.shake, Math.cos(match.frame * 2.8) * match.shake * 0.49);
      for (const f of match.fighters) Ember.drawFighter(ctx, f, match.clock);
      Ember.drawCombatEffects(ctx, match);
      ctx.restore();
      if (match.phase === 'result') combatMessage(ctx, match);
      drawHUD(ctx, match, muted);
      if (match.phase !== 'result') combatMessage(ctx, match);
    };
  }

  Object.assign(globalThis.Ember ??= {}, { createPresentation, MENU_Y });
})();
