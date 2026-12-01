(() => {
  'use strict';

  const Tidewood = globalThis.Tidewood ??= {};
  const WIDTH = 1280;
  const HEIGHT = 800;
  const TAU = Math.PI * 2;
  const islandCenter = [660, 425];
  const coastAnchors = [
    [171, 451], [196, 384], [210, 343], [209, 275], [275, 213], [363, 171],
    [401, 123], [467, 105], [546, 124], [608, 125], [687, 96], [747, 110],
    [795, 145], [886, 139], [988, 161], [1057, 214], [1072, 280], [1061, 340],
    [1110, 385], [1162, 443], [1150, 505], [1110, 552], [1067, 564], [1029, 601],
    [1031, 632], [1090, 661], [1072, 704], [1007, 740], [915, 745], [851, 722],
    [770, 733], [697, 742], [622, 712], [558, 661], [492, 663], [423, 694],
    [339, 686], [286, 650], [276, 594], [252, 550], [187, 536],
  ];

  function randomFor(seed) {
    let state = 2166136261;
    for (const character of String(seed)) state = Math.imul(state ^ character.charCodeAt(0), 16777619);
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let mixed = Math.imul(state ^ state >>> 15, 1 | state);
      mixed = (mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed)) ^ mixed;
      return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
    };
  }

  function smoothLoop(anchors, subdivisions) {
    const outline = [];
    for (let index = 0; index < anchors.length; index++) {
      const point = (offset) => anchors[(index + offset + anchors.length) % anchors.length];
      const [before, start, end, after] = [-1, 0, 1, 2].map(point);
      for (let step = 0; step < subdivisions; step++) {
        const t = step / subdivisions;
        outline.push(start.map((value, axis) => 0.5 * (
          2 * value + (end[axis] - before[axis]) * t +
          (2 * before[axis] - 5 * value + 4 * end[axis] - after[axis]) * t * t +
          (-before[axis] + 3 * value - 3 * end[axis] + after[axis]) * t * t * t
        )));
      }
    }
    return outline;
  }

  function contour(points, scale, shiftX = 0, shiftY = 0, ripple = 0) {
    return points.map(([x, y], index) => {
      const distance = scale + ripple * Math.sin(index * 0.23) + ripple * 0.59 * Math.sin(index * 0.53);
      return [islandCenter[0] + (x - islandCenter[0]) * distance + shiftX,
        islandCenter[1] + (y - islandCenter[1]) * distance + shiftY];
    });
  }

  function pointInPolygon(points, x, y) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[j];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  }

  function makeTerrain(seed) {
    const random = randomFor(`shore:${seed}`);
    const anchors = coastAnchors.map(([x, y]) => [x + (random() - 0.5) * 28, y + (random() - 0.5) * 23]);
    const shore = smoothLoop(anchors, 5);
    const grass = contour(shore, 0.901, -3, -8, 0.016);
    return {
      shore,
      grass,
      isLand: (x, y) => pointInPolygon(shore, x, y),
      isGround: (x, y) => pointInPolygon(grass, x, y),
    };
  }

  function path(ctx, points, close = true) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index++) ctx.lineTo(...points[index]);
    if (close) ctx.closePath();
  }

  function fill(ctx, points, color, edge, width = 1) {
    path(ctx, points);
    ctx.fillStyle = color;
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function line(ctx, points, color, width = 1) {
    path(ctx, points, false);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function oval(ctx, x, y, rx, ry, color, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function inkWash(ctx, x, y, radius, colors, ratio = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ratio);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    for (const [stop, color] of colors) gradient.addColorStop(stop, color);
    oval(ctx, 0, 0, radius, radius, gradient);
    ctx.restore();
  }

  function makeLayer(width = WIDTH, height = HEIGHT) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function drawSea(ctx, terrain, seed) {
    const random = randomFor(`ocean:${seed}`);
    const ocean = ctx.createLinearGradient(70, 730, 1190, 40);
    ocean.addColorStop(0, '#143f48');
    ocean.addColorStop(0.48, '#1a6265');
    ocean.addColorStop(1, '#12434d');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    inkWash(ctx, 882, 425, 640, [[0, '#72a9918f'], [.61, '#4caa9e55'], [1, '#3d9a9200']], 0.73);
    inkWash(ctx, 410, 441, 540, [[0, '#80a88754'], [.63, '#69a98d56'], [1, '#5aab8b00']], 0.69);

    const navigationColors = ['#082f3c40', '#0e354649', '#327c7980', '#7db49a41', '#a4cab03b'];
    for (let index = 0; index < 905; index++) {
      const x = random() * WIDTH;
      const y = random() * HEIGHT;
      const length = 1 + random() ** 2 * 35;
      const ink = navigationColors[Math.floor(random() * navigationColors.length)];
      line(ctx, [[x, y], [x + length * 0.7, y - 0.8], [x + length, y - 0.3]], ink, random() < .13 ? 1.4 : .67);
    }

    const shelf = [
      [1.169, 8, 2, '#5590841c', '#83b6a225'],
      [1.139, 6, 2, '#55908426', '#83b6a236'],
      [1.112, 3, 3, '#478f7c9f', '#a8c5a251'],
      [1.079, 2, 3, '#548f78', '#a1b6937a'],
      [1.051, 1, 2, '#66a289', '#c4c9a78a'],
      [1.026, 0, 2, '#82af89', '#c2c998a0'],
    ];
    for (const [scale, x, y, color, edge] of shelf) {
      fill(ctx, contour(terrain.shore, scale, x, y, .012), color, edge, .85);
    }
    for (let index = 0; index < 375; index++) {
      const sample = Math.floor(random() * terrain.shore.length);
      const [sx, sy] = terrain.shore[sample];
      const scale = 1.011 + random() ** 1.9 * 0.14;
      const x = islandCenter[0] + (sx - islandCenter[0]) * scale;
      const y = islandCenter[1] + (sy - islandCenter[1]) * scale;
      const length = random() ** 2 * 14 + 1;
      const ink = random() < .46 ? '#e1d8a760' : '#264c507a';
      line(ctx, [[x, y], [x + length * .55, y - .9], [x + length, y - .6]], ink, .7 + random() * .55);
    }

    const skerries = [
      [111, 239, 16], [126, 248, 8], [85, 221, 9], [1162, 183, 16], [1189, 193, 10],
      [1178, 180, 5], [1147, 674, 12], [1171, 690, 9], [1066, 760, 13], [1086, 764, 8],
      [212, 642, 10], [220, 657, 5], [356, 735, 8],
    ];
    for (const [x, y, scale] of skerries) {
      oval(ctx, x, y + 2, scale * 1.8, scale * .8, '#66a08a70');
      oval(ctx, x, y, scale * 1.4, scale * .63, '#9cbb9870');
      drawRock(ctx, x, y, scale / 23, random, false);
      line(ctx, [[x - scale * 1.17, y + 4], [x - scale * .37, y + 6], [x + scale * .64, y + 5]], '#e7e4b797', 1.3);
    }
    drawCurrentEtchings(ctx, random);
  }

  function drawCurrentEtchings(ctx, random) {
    const currentFields = [[1174, 361, 81, 116], [1163, 608, 83, 53], [115, 479, 75, 85], [548, 735, 124, 32]];
    for (const [x, y, rx, ry] of currentFields) {
      for (let index = 0; index < 42; index++) {
        const angle = random() * TAU;
        const distance = Math.sqrt(random());
        const sx = x + Math.cos(angle) * rx * distance;
        const sy = y + Math.sin(angle) * ry * distance;
        const reach = 2 + random() ** 2 * (21 + distance * 12);
        const rise = 1.6 + random() * 2.6;
        const ink = index % 3 === 0 ? '#a2b8a26f' : '#a5c3aa40';
        ctx.beginPath();
        ctx.moveTo(sx - reach * .6, sy + rise);
        ctx.quadraticCurveTo(sx - reach * .15, sy - rise, sx + reach * .28, sy);
        ctx.quadraticCurveTo(sx + reach * .52, sy + rise * .8, sx + reach, sy - rise * .3);
        ctx.lineWidth = index % 4 === 0 ? 1.2 : .72;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
    }
  }

  function beachMarks(ctx, terrain, seed) {
    const random = randomFor(`beach:${seed}`);
    const shore = terrain.shore;
    fill(ctx, contour(shore, 1.003, 0, 2, .003), '#8c8663', '#e5d9a8', 1.1);
    fill(ctx, contour(shore, .992, 0, 0, .002), '#d3bc80', '#ece3b8', 1.6);
    const sand = ctx.createLinearGradient(230, 214, 1072, 670);
    sand.addColorStop(0, '#d9bd7d');
    sand.addColorStop(.58, '#dbc490');
    sand.addColorStop(1, '#e1c695');
    fill(ctx, contour(shore, .974, -1, -1, .004), sand, '#a68c64', 1.25);
    path(ctx, shore);
    ctx.save();
    ctx.clip();
    for (let index = 0; index < 1550; index++) {
      const sample = Math.floor(random() * shore.length);
      const [sx, sy] = shore[sample];
      const scale = .866 + random() * .135;
      const x = islandCenter[0] + (sx - islandCenter[0]) * scale;
      const y = islandCenter[1] + (sy - islandCenter[1]) * scale;
      const ink = random() < .55 ? '#8b715746' : '#f9e7b49c';
      const length = .4 + random() ** 2 * 8;
      line(ctx, [[x, y], [x + length, y - 1]], ink, .6 + random() * .65);
    }
    ctx.restore();

    for (let index = 0; index < shore.length; index += 3) {
      if (random() < .38) continue;
      const pieces = 2 + Math.floor(random() * 5);
      const outer = contour(shore, 1.011 + random() * .023, 0, 1, .004);
      const points = Array.from({ length: pieces }, (_, step) => outer[(index + step) % shore.length]);
      line(ctx, points, random() < .5 ? '#f5e9c29a' : '#f2ecc270', .75 + random() * 1.5);
    }
  }

  function drawMeadow(ctx, terrain, seed) {
    const random = randomFor(`grass:${seed}`);
    fill(ctx, contour(terrain.grass, 1.024, 2, 3, .007), '#655d41', '#aea269', 1.5);
    fill(ctx, contour(terrain.grass, 1.012, 1, 2, .004), '#927f50', '#5a6444', 1.2);
    fill(ctx, terrain.grass, '#657747', '#b3ae73', .8);
    ctx.save();
    path(ctx, terrain.grass);
    ctx.clip();
    const growth = ctx.createLinearGradient(625, 120, 783, 758);
    growth.addColorStop(0, '#294e43');
    growth.addColorStop(.4, '#576b46');
    growth.addColorStop(.73, '#79854e');
    growth.addColorStop(1, '#435e47');
    ctx.fillStyle = growth;
    ctx.fillRect(120, 65, 1080, 690);

    inkWash(ctx, 775, 427, 291, [[0, '#bdad68'], [.36, '#a6a366'], [.66, '#788553ab'], [1, '#78855300']], .71);
    inkWash(ctx, 1061, 468, 163, [[0, '#9e9655b0'], [.5, '#8d8d55a5'], [1, '#8d8d5500']], .73);
    inkWash(ctx, 541, 524, 211, [[0, '#969b58'], [.49, '#778a53a3'], [1, '#778a5300']], .63);
    inkWash(ctx, 406, 297, 252, [[0, '#2f5145'], [.66, '#30584c8c'], [1, '#30584c00']], .59);
    inkWash(ctx, 430, 468, 155, [[0, '#aca36a'], [.45, '#929357d4'], [1, '#8b925700']], .8);
    inkWash(ctx, 491, 342, 94, [[0, '#829053'], [.61, '#7b8f55a1'], [1, '#7b8f5500']], .68);
    inkWash(ctx, 844, 181, 264, [[0, '#1f4139'], [.63, '#294b42b0'], [1, '#294b4200']], .74);
    inkWash(ctx, 934, 660, 235, [[0, '#335747'], [.62, '#436249a6'], [1, '#48624900']], .68);

    drawTrails(ctx);
    const grassInks = ['#9c9a5a80', '#bcad717c', '#3b594477', '#53634285', '#2c534b76', '#e0c37c6e'];
    for (let index = 0; index < 4880; index++) {
      const x = 170 + random() * 1000;
      const y = 80 + random() * 675;
      const length = .6 + random() ** 1.8 * 14;
      const ink = grassInks[Math.floor(random() * grassInks.length)];
      const skew = .18 + .40 * Math.sin(x * .017 + y * .011);
      line(ctx, [[x, y], [x + length * .65, y + skew * length * .9], [x + length, y + skew * length]], ink, .45 + random() * .78);
    }
    for (let index = 0; index < 130; index++) {
      const x = 180 + random() * 990;
      const y = 90 + random() * 660;
      if (x > 702 && x < 915 && y > 375 && y < 506 && random() < .72) continue;
      drawGrassSprig(ctx, x, y, .4 + random() * 1.3, random);
    }
    drawWildflowerBanks(ctx, random);
    ctx.restore();
  }

  function drawWildflowerBanks(ctx, random) {
    const banks = [
      [411, 452, 53, 32, '#a9a4bf', '#6b7392'],
      [480, 487, 65, 27, '#d9ca83', '#aa9759'],
      [492, 358, 61, 27, '#bdb68c', '#899471'],
      [972, 538, 35, 18, '#dcca86', '#a69156'],
      [773, 571, 41, 19, '#d2c485', '#a5995e'],
    ];
    for (const [x, y, rx, ry, bright, shade] of banks) {
      inkWash(ctx, x, y, rx * 1.14, [[0, `${shade}48`], [.62, `${shade}31`], [1, `${shade}00`]], ry / rx);
      for (let index = 0; index < 63; index++) {
        const angle = random() * TAU;
        const reach = random() ** .76;
        const sx = x + Math.cos(angle) * rx * reach;
        const sy = y + Math.sin(angle) * ry * reach;
        const height = 2.8 + random() ** 1.9 * 6;
        line(ctx, [[sx - 1.8, sy], [sx + .5, sy - height], [sx + .75, sy - height * 1.12]], '#4d69458f', .7);
        line(ctx, [[sx - 1.1, sy - height * .32], [sx - 3.6, sy - height * .48]], '#7e8c52', .75);
        oval(ctx, sx + .5, sy - height, .65 + random(), .64 + random() * .65, index % 3 === 0 ? shade : bright, .23);
      }
    }
  }

  function drawTrails(ctx) {
    const trails = [
      [[1094, 491], [1020, 483], [989, 437], [902, 444], [812, 455], [731, 542], [610, 512], [544, 480], [512, 447], [477, 404]],
      [[740, 541], [743, 584], [796, 626], [852, 665], [908, 695]],
      [[813, 453], [829, 373], [846, 339], [857, 294], [903, 252], [911, 220]],
    ];
    ctx.save();
    ctx.lineCap = 'round';
    for (const points of trails) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (let index = 1; index < points.length - 1; index++) {
        const point = points[index];
        const next = points[index + 1];
        ctx.quadraticCurveTo(...point, (point[0] + next[0]) / 2, (point[1] + next[1]) / 2);
      }
      ctx.lineTo(...points[points.length - 1]);
      ctx.strokeStyle = '#cfb4771a';
      ctx.lineWidth = 30;
      ctx.stroke();
      ctx.strokeStyle = '#cfb47728';
      ctx.lineWidth = 15;
      ctx.stroke();
      ctx.strokeStyle = '#ead09422';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGrassSprig(ctx, x, y, size, random) {
    const ink = random() < .61 ? '#3d5d42a9' : '#dbbd7387';
    line(ctx, [[x - 4 * size, y - 5 * size], [x - 2 * size, y - 3 * size], [x, y]], ink, 0.8);
    line(ctx, [[x + 1 * size, y - 7 * size], [x + 1.4 * size, y - 4 * size], [x, y]], ink, 0.8);
    line(ctx, [[x + 5 * size, y - 4 * size], [x + 2.8 * size, y - 2 * size], [x, y]], ink, 0.8);
    if (random() < .22) {
      oval(ctx, x + size, y - 7 * size, 1.25 * size, .9 * size, '#d9b97a');
      oval(ctx, x - 4 * size, y - 5 * size, 1.15 * size, .85 * size, '#d5a36f');
    }
  }

  function drawPine(ctx, x, y, size, random, muted = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    const wide = .83 + random() * .35;
    const lean = -8 + random() * 16;
    const palettes = [
      ['#153c35', '#255247', '#3a694c', '#638658', '#9d9c5f'],
      ['#183c34', '#315448', '#4b704f', '#73905a', '#bed285'],
      ['#183c3d', '#254c48', '#34635a', '#567e64', '#9bac74'],
      ['#1f4137', '#385647', '#5a714e', '#8c985c', '#bca872'],
    ];
    const [shadow, dark, body, lit, ink] = palettes[Math.floor(random() * palettes.length)];
    oval(ctx, 17, 4, 39, 12, muted ? '#162c2834' : '#142b2866', .12);
    fill(ctx, [[-6, 0], [-4, -43], [4, -45], [6, -1], [15, 4], [1, 6], [-4, 5], [-14, 7]], '#453e2a', '#203d32');
    line(ctx, [[-2, -39], [-1, 0], [-7, 3]], '#b68b528d', 1.8);

    const layers = [
      [49, 46, 48], [64, 44, 37], [77, 40, 31], [88, 34, 23], [98, 35, 15],
    ];
    for (let layer = 0; layer < layers.length; layer++) {
      const [top, height, radius] = layers[layer];
      const oy = -top;
      const ox = lean * layer / 4;
      const left = radius * wide * (.83 + random() * .26);
      const right = radius * wide * (.82 + random() * .29);
      const drift = 3 + random() * 6;
      const needles = [
        [ox, oy], [ox + right * .32, oy + height * .49], [ox + right * .56, oy + height * .64],
        [ox + right * .5, oy + height * .62], [ox + right * .79, oy + height * .81],
        [ox + right, oy + height * .84], [ox + right * .75, oy + height * .91], [ox + right * .88, oy + height],
        [ox + right * .4, oy + height - drift], [ox + right * .47, oy + height + 2],
        [ox + right * .11, oy + height - 3], [ox - left * .14, oy + height + 2],
        [ox - left * .35, oy + height - drift], [ox - left * .69, oy + height - 2],
        [ox - left * .57, oy + height - drift - 4], [ox - left, oy + height - 4],
        [ox - left * .61, oy + height * .77], [ox - left * .75, oy + height * .77 - 4],
        [ox - left * .41, oy + height * .58], [ox - left * .48, oy + height * .52],
        [ox - left * .22, oy + height * .36],
      ];
      fill(ctx, needles, layer % 2 === 0 ? dark : shadow, shadow, 1.2);
      fill(ctx, [needles[0], needles[1], needles[4], [ox + right * .5, oy + height * .77],
        [ox + right * .27, oy + height * .71], [ox + right * .34, oy + height * .87],
        [ox - left * .03, oy + height * .78], [ox - left * .47, oy + height * .93], needles[15], ...needles.slice(16)], body);
      fill(ctx, [needles[0], [ox + 1, oy + height * .35], [ox - left * .09, oy + height * .52],
        [ox - left * .42, oy + height * .73], [ox - left * .32, oy + height * .58],
        needles[18], needles[19], needles[20]], lit);
      for (let etch = 0; etch < 6; etch++) {
        const reach = .12 + random() * .43;
        const ex = ox - left * reach;
        const ey = oy + height * (.36 + reach * .65 + random() * .15);
        line(ctx, [[ex - 4, ey + 1], [ex, ey], [ex + 4 + random() * 6, ey - 3]], etch % 3 === 0 ? ink : lit, .58 + random() * .53);
      }
      if (layer < 4) line(ctx, [needles[15], needles[16], needles[17]], '#c2c79940', .9);
    }
    ctx.restore();
  }

  function drawRock(ctx, x, y, size, random, moss = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    const ridgeline = -23 - random() * 7;
    const right = 23 + random() * 5;
    oval(ctx, 10, 4, 31, 10, '#0f2f3161', .06);
    const outline = [[-22, 5], [-29, -8], [-20, -21], [-6, ridgeline], [14, ridgeline + 5], [right, -11], [right - 2, 2], [14, 8], [-6, 9]];
    fill(ctx, outline, '#505b55', '#243939', 1.9);
    fill(ctx, [outline[1], outline[2], outline[3], outline[4], [8, -9], [-5, -5]], '#a2a08a');
    fill(ctx, [outline[1], [-5, -5], [-6, 7], outline[0]], '#75786a');
    fill(ctx, [[8, -9], outline[4], outline[5], [19, -5], [3, 2]], '#6f776d');
    fill(ctx, [[-5, -5], [8, -9], [3, 2], [19, -5], outline[6], outline[7], outline[8]], '#4f5f59');
    line(ctx, [outline[1], [-5, -5], [8, -9]], '#c4b99a', 1);
    line(ctx, [[-21, -12], [-15, -17], [-4, ridgeline + 5], [2, ridgeline + 5]], '#d0c6a4', .7);
    line(ctx, [[-10, -17], [-2, -18], [3, -15], [8, -16]], '#6c766a', .85);
    line(ctx, [[-18, 1], [-12, 3], [-5, 3], [-1, 7]], '#485953', .9);
    line(ctx, [[11, -5], [11, -1], [20, -2], [23, 0]], '#889180', .75);
    if (moss) {
      for (let patch = 0; patch < 13; patch++) {
        const sx = -21 + random() * 26;
        const sy = -17 + random() * 9 - Math.sin(sx * .08) * 5;
        const radius = .7 + random() ** 2 * 4.6;
        oval(ctx, sx, sy, radius * 1.2, radius * .48, patch % 3 ? '#727d50c7' : '#a7a364c9', -.28);
      }
    }
    ctx.restore();
  }

  function drawBerryBush(ctx, x, y, size, random, fruit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    oval(ctx, 9, 3, 26, 9, '#273a2c66');
    line(ctx, [[-11, -6], [-5, -2], [1, 1], [11, -12]], '#54472e', 2.3);
    const leaves = ['#294c39', '#3f5b38', '#577747', '#758650', '#9a9d56'];
    for (let index = 0; index < 39; index++) {
      const turn = index * 2.39996;
      const radius = 3 + (index / 38) ** .7 * 22;
      const lx = Math.cos(turn) * radius;
      const ly = -13 + Math.sin(turn) * radius * .65;
      const length = 2.6 + random() * 6;
      const color = leaves[Math.floor(random() * leaves.length)];
      oval(ctx, lx, ly, length, length * (.35 + random() * .23), color, turn + .78);
      if (index % 3 === 0) line(ctx, [[lx - 3, ly + 1], [lx, ly], [lx + 2, ly - 1]], '#b8b06b65', .65);
    }
    const count = fruit ? 8 + Math.floor(random() * 9) : 0;
    for (let index = 0; index < count; index++) {
      const bx = -19 + random() * 40;
      const by = -20 + random() * 15;
      oval(ctx, bx, by, 2.8, 2.8, '#482e34');
      oval(ctx, bx - .4, by - .4, 2.1, 2.1, index % 3 ? '#d75461' : '#a73c55');
      oval(ctx, bx - 1, by - 1.1, .74, .64, '#faba98');
    }
    ctx.restore();
  }

  function drawWoodland(ctx, terrain, seed) {
    const random = randomFor(`woods:${seed}`);
    const woodlands = [
      [327, 310, 98, 105, 20], [433, 224, 107, 88, 26], [563, 224, 124, 100, 21],
      [743, 224, 142, 107, 25], [939, 236, 122, 98, 26], [1018, 353, 71, 103, 19],
      [333, 555, 91, 96, 22], [463, 601, 99, 64, 17], [625, 655, 98, 63, 18],
      [855, 695, 113, 45, 18], [992, 672, 83, 71, 18],
    ];
    const trees = [];
    for (const [cx, cy, rx, ry, count] of woodlands) {
      for (let index = 0; index < count; index++) {
        const a = random() * TAU;
        const distance = Math.sqrt(random());
        const x = cx + Math.cos(a) * rx * distance;
        const y = cy + Math.sin(a) * ry * distance;
        if (!terrain.isGround(x, y) || (x > 590 && x < 963 && y > 345 && y < 617)) continue;
        const size = .27 + random() ** .78 * .45;
        trees.push([x, y, size, random()]);
      }
    }
    trees.sort((a, b) => a[1] - b[1]);
    for (const [x, y, size, variation] of trees) {
      const sprout = randomFor(`pine:${variation}`);
      if (variation < .055) drawRock(ctx, x, y, size * .82, sprout);
      else if (variation < .15) drawBerryBush(ctx, x, y, size * .9, sprout, false);
      else drawPine(ctx, x, y, size, sprout, true);
    }
  }

  function drawCliff(ctx, x, y, scale, seed) {
    const random = randomFor(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const top = [[-73, 3], [-59, -5], [-41, -10], [-30, -21], [-14, -17], [4, -29], [27, -24], [43, -14], [58, -14], [73, -1]];
    const face = top.map(([sx, sy], index) => [sx + 7 * Math.sin(index * 1.4), 15 + sy * .32 + random() * 8]);
    const lower = face.map(([sx, sy]) => [sx + 1 + random() * 5, sy + 4 + random() * 9]);
    fill(ctx, [...top, ...lower.toReversed()], '#374940', '#343f38', 1.4);
    fill(ctx, [...top, ...face.toReversed()], '#6f7960', '#354638', 1.3);
    for (let index = 1; index < top.length; index++) {
      const start = top[index];
      const end = face[index];
      const prev = top[index - 1];
      const prevFace = face[index - 1];
      if (index % 2 === 0) fill(ctx, [prev, start, end, prevFace], '#8b876a', '#4e5b4a', .6);
      line(ctx, [start, [start[0] - 4, (start[1] + end[1]) * .4], end, lower[index]], '#354b40', 1.2);
      line(ctx, [[start[0] + 4, start[1] + 5], [end[0] + 2, end[1] - 5]], '#b6aa7c', .9);
      line(ctx, [[prev[0] + 1, prev[1] + 9], [(prev[0] + start[0]) / 2 - 3, end[1] - 9], [end[0] - 3, end[1] - 8]], '#4b5b4b', .7);
    }
    line(ctx, top, '#b3ad75', 1.5);
    ctx.restore();
  }

  function drawCoastalDetails(ctx, terrain, seed) {
    const random = randomFor(`coastal:${seed}`);
    for (const [x, y, scale] of [[991, 204, .76], [1056, 265, .56], [445, 152, .74], [253, 372, .54], [928, 715, .73], [409, 658, .66]]) {
      if (terrain.isLand(x, y)) drawCliff(ctx, x, y, scale, `${seed}:${x}:${y}`);
    }
    drawWestHeadland(ctx, terrain, seed);
    for (let index = 0; index < 67; index++) {
      const [sx, sy] = terrain.shore[Math.floor(random() * terrain.shore.length)];
      const scale = .89 + random() * .073;
      const x = islandCenter[0] + (sx - islandCenter[0]) * scale;
      const y = islandCenter[1] + (sy - islandCenter[1]) * scale;
      const kind = random();
      if (kind < .21) drawRock(ctx, x, y, .12 + random() * .27, random, false);
      else if (kind < .75) drawGrassSprig(ctx, x, y, .26 + random() * 1.13, random);
    }
    drawDriftwood(ctx, 1086, 508, .7, -.47);
    drawDriftwood(ctx, 985, 702, .61, .13);
    drawDriftwood(ctx, 244, 462, .52, -1);
  }

  function drawWestHeadland(ctx, terrain, seed) {
    ctx.save();
    path(ctx, terrain.shore);
    ctx.clip();
    const cliffPatches = [[253, 389, .95], [267, 406, .84], [232, 415, .66], [286, 426, .57]];
    inkWash(ctx, 251, 412, 83, [[0, '#405748a5'], [.76, '#4c605079'], [1, '#51685100']], .68);
    for (const [x, y, scale] of cliffPatches) drawCliff(ctx, x, y, scale, `${seed}:west:${x}:${y}`);
    const rockRandom = randomFor(`${seed}:west-rocks`);
    for (const [x, y, scale] of [[195, 420, .55], [219, 435, .39], [242, 444, .22], [277, 448, .28], [319, 420, .38]]) {
      drawRock(ctx, x, y, scale, rockRandom, false);
    }
    ctx.restore();
  }

  function drawDriftwood(ctx, x, y, size, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    oval(ctx, 3, 5, 32, 6, '#4b573634');
    fill(ctx, [[-32, -3], [-15, -8], [-4, -7], [5, -3], [29, -5], [33, 1], [6, 4], [-12, 5], [-24, 2]], '#655a3f', '#514b38', 1.15);
    line(ctx, [[-30, -2], [-13, -5], [-3, -3], [6, -1], [28, -3]], '#bea773', 1.5);
    line(ctx, [[-5, -5], [-1, -9], [6, -17], [14, -18]], '#6d634a', 2.2);
    line(ctx, [[-9, 1], [0, 0], [15, .7], [26, -1]], '#aea06f', .85);
    ctx.restore();
  }

  function drawTreeStump(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    oval(ctx, 7, 5, 21, 8, '#2a3c335e');
    fill(ctx, [[-8, -11], [13, -9], [10, 1], [20, 5], [7, 3], [1, 7], [-6, 4], [-16, 6], [-10, 0]], '#5d4c31', '#342f25', 1.2);
    oval(ctx, 2, -10, 11.5, 5.2, '#c2a16f');
    oval(ctx, 2, -10, 7, 2.6, '#8d6c4b');
    oval(ctx, 2, -10.4, 5.7, 1.9, '#b59464');
    line(ctx, [[-5, -6], [-7, 0]], '#9c7949', .8);
    line(ctx, [[4, -6], [7, 2]], '#997448', .9);
    ctx.restore();
  }

  function paintResource(ctx, resource, x, y) {
    const random = randomFor(`${resource.id}:${resource.variant}`);
    const size = .89 + random() * .27;
    const { type, remaining } = resource;
    if (type === 'tree') {
      if (remaining > 0) drawPine(ctx, x, y, size * 1.08, random);
      else drawTreeStump(ctx, x, y, size);
    } else if (type === 'rock') {
      if (remaining > 0) {
        drawRock(ctx, x - 13 * size, y + 4 * size, size * .47, random);
        drawRock(ctx, x, y, size * 1.03, random);
        drawRock(ctx, x + 21 * size, y + 3 * size, size * .37, random);
      } else drawRock(ctx, x, y, size * .28, random, false);
    } else if (type === 'berries') {
      drawBerryBush(ctx, x, y, size * 1.17, random, remaining > 0);
    }
  }

  function drawShelter(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    oval(ctx, 25, 9, 81, 21, '#27393257', .08);
    fill(ctx, [[-69, 2], [-43, -8], [59, -9], [81, 2], [66, 12], [-32, 15]], '#6c6943', '#5b6244', 1);
    fill(ctx, [[-42, -48], [-19, -68], [49, -54], [53, -3], [-32, 9], [-48, -4]], '#8a683e', '#3c4032', 2.3);
    fill(ctx, [[-42, -47], [-32, -33], [-32, 9], [-48, -4]], '#5a5035', '#3f4332', 1.7);
    fill(ctx, [[-32, -33], [49, -46], [53, -3], [-32, 9]], '#a88048', '#443e2c', 1.9);
    for (let index = 0; index < 10; index++) {
      const sx = -30 + index * 9;
      line(ctx, [[sx, -39 - index * 1.2], [sx + 1, -14], [sx, 8 - index * 1.24]], '#554934', 1);
      if (index % 2 === 0) line(ctx, [[sx + 2, -29 - index], [sx + 3, 2 - index]], '#c59e60', 1.4);
    }
    fill(ctx, [[2, 3], [2, -30], [12, -39], [28, -40], [36, -28], [35, -2]], '#393e33', '#5b492d', 2.7);
    fill(ctx, [[8, -1], [8, -26], [15, -33], [26, -34], [31, -27], [31, -2]], '#343a34');
    fill(ctx, [[13, -3], [18, -14], [28, -15], [30, -3]], '#657459');
    line(ctx, [[14, -6], [19, -11], [27, -12]], '#bdad73', 1.8);
    line(ctx, [[2, 3], [35, -2]], '#d1a973', 2.3);
    fill(ctx, [[1, 5], [38, 0], [45, 9], [0, 16], [-12, 11]], '#8f7951', '#4e4c38', 1.5);
    line(ctx, [[-5, 12], [4, 14], [40, 8]], '#c7ac73', 1.1);

    fill(ctx, [[-63, -47], [-36, -93], [28, -111], [68, -62], [59, -46], [-39, -28]], '#473f2d', '#324039', 2.1);
    fill(ctx, [[-63, -47], [-36, -93], [28, -111], [-10, -77], [-38, -33]], '#6b7251', '#3b4b39', 1.15);
    fill(ctx, [[-36, -93], [28, -111], [68, -62], [-38, -33]], '#9a8451', '#414b38', 1.6);
    for (let row = 0; row < 6; row++) {
      const t = row / 6;
      const t1 = (row + 1) / 6;
      const start = [-36 - t * 2, -93 + t * 60];
      const end = [28 + t * 40, -111 + t * 49];
      const nextStart = [-36 - t1 * 2, -93 + t1 * 60];
      const nextEnd = [28 + t1 * 40, -111 + t1 * 49];
      fill(ctx, [start, end, nextEnd, nextStart], row % 2 === 0 ? '#9d8652' : '#aa9055', '#615b3c', .9);
      for (let tile = 1; tile < 10; tile++) {
        const u = (tile + (row % 2 ? .45 : 0)) / 10;
        const lx = start[0] + (end[0] - start[0]) * u;
        const ly = start[1] + (end[1] - start[1]) * u;
        const rx = nextStart[0] + (nextEnd[0] - nextStart[0]) * u;
        const ry = nextStart[1] + (nextEnd[1] - nextStart[1]) * u;
        line(ctx, [[lx, ly], [rx, ry]], tile % 3 === 0 ? '#c2ab6e' : '#756240', .75);
        line(ctx, [[lx + 2, ly + 3], [rx + 1, ry - 2]], '#dcc18588', .65);
      }
    }
    line(ctx, [[-62, -46], [-41, -83], [-35, -93], [28, -111], [68, -62], [-38, -33], [-62, -46]], '#c0a46b', 2.5);
    line(ctx, [[-59, -48], [-34, -88]], '#a7a26a', 1.2);
    line(ctx, [[-34, -88], [28, -107], [63, -65]], '#d5b67a', 1.15);
    fill(ctx, [[-26, -20], [-7, -23], [-7, -10], [-26, -7]], '#6b5f3e', '#483e2e', 1.4);
    fill(ctx, [[-24, -18], [-10, -20], [-10, -12], [-24, -10]], '#cfac69');
    line(ctx, [[-17, -19], [-17, -11]], '#644d33', 1.5);
    line(ctx, [[-24, -14], [-10, -16]], '#644d33', 1.5);

    line(ctx, [[53, 2], [55, -27], [58, -50]], '#453e30', 3.6);
    line(ctx, [[54, -2], [56, -27], [59, -50]], '#caa573', 1.05);
    const flutter = Math.sin(time * 4.7) * 2.6;
    fill(ctx, [[58, -47], [79, -51 + flutter], [74, -42 + flutter], [80, -35 + flutter], [57, -33]], '#af5946', '#673f35', 1.2);
    line(ctx, [[60, -44], [74, -47 + flutter]], '#e4996a', 1.1);
    ctx.restore();
  }

  function drawCampfire(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    const pulse = Math.sin(time * 9.6) * .22 + Math.sin(time * 14.3) * .12;
    inkWash(ctx, 0, 4, 70 + pulse * 11, [[0, '#ffa34897'], [.24, '#e6792e65'], [.6, '#d871291c'], [1, '#ca6d2800']], .58);
    oval(ctx, 5, 4, 30, 13, '#5749327d', .08);
    oval(ctx, 0, 2, 23, 10, '#503a2dbb', -.04);
    for (let stone = 0; stone < 9; stone++) {
      const angle = stone * TAU / 9;
      const sx = Math.cos(angle) * 21;
      const sy = Math.sin(angle) * 10;
      fill(ctx, [[sx - 6, sy + 2], [sx - 5, sy - 3], [sx, sy - 5], [sx + 6, sy - 2], [sx + 5, sy + 3], [sx + 1, sy + 5]], sy > 2 ? '#777261' : '#ac8e61', '#544737', 1.15);
      line(ctx, [[sx - 5, sy - 2], [sx, sy - 4], [sx + 4, sy - 2]], sy > 2 ? '#cba278' : '#f2b577', 1.05);
    }
    line(ctx, [[-15, 5], [14, -7]], '#563a29', 6);
    line(ctx, [[-12, -7], [14, 5]], '#5d3925', 6);
    line(ctx, [[-13, -7], [11, 4]], '#a8653b', 2.3);
    line(ctx, [[-11, 4], [12, -7]], '#a8693e', 2.25);
    const tip = Math.sin(time * 7.9) * 4;
    fill(ctx, [[-13, 0], [-17, -11], [-11, -23], [-12, -33], [-4, -23], [0, -39 - pulse * 7],
      [tip, -53 - pulse * 10], [8 + tip, -40], [9, -28], [15, -30], [17, -19], [14, -4], [7, 3]], '#d95d37', '#bd492d', .75);
    fill(ctx, [[-8, 1], [-11, -9], [-7, -20], [-4, -15], [3, -33 - pulse * 6], [tip + 1, -43 - pulse * 9],
      [8 + tip, -29], [7, -19], [12, -22], [13, -12], [7, 1]], '#ff9b4d');
    fill(ctx, [[-4, -1], [-3, -10], [2, -16], [3, -27 - pulse * 5], [9, -18], [7, -10], [8, -5], [4, 1]], '#ffe0a0');
    for (let spark = 0; spark < 12; spark++) {
      const age = (time * (.3 + (spark % 3) * .06) + spark * .171) % 1;
      const sx = Math.sin(age * 9 + spark) * (7 + age * 24);
      const sy = -13 - age * (72 + 5 * (spark % 4));
      ctx.globalAlpha = (1 - age) * .94;
      const radius = .5 + (1 - age) * 1.15;
      oval(ctx, sx, sy, radius, radius * 1.23, spark % 3 ? '#ff9a50' : '#ffe1a5');
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawStructure(ctx, structure, time) {
    if (structure.type === 'campfire') drawCampfire(ctx, structure.x, structure.y, time);
    else if (structure.type === 'shelter') drawShelter(ctx, structure.x, structure.y, time);
  }

  function drawBoat(ctx, progress, time) {
    const t = Math.max(0, Math.min(1, progress));
    const x = 1342 - 211 * t;
    const y = 686 - 76 * t + Math.sin(time * 2.7) * 1.6;
    ctx.save();
    ctx.translate(x, y);
    const wake = (1 - t * .7) * 81;
    line(ctx, [[23, 8], [42, 13], [wake, 9]], '#b0d4caa8', 1.8);
    line(ctx, [[23, 11], [52, 20], [wake + 8, 22]], '#c4e4d290', 1.35);
    oval(ctx, 12, 9, 46, 14, '#40666e78', .1);
    fill(ctx, [[-47, -6], [-33, -10], [-1, -10], [29, -6], [33, 4], [19, 11], [-20, 12], [-37, 6]], '#3f4d50', '#284549', 1.3);
    fill(ctx, [[-45, -6], [-27, -12], [-2, -12], [27, -7], [29, -2], [9,-2], [-22, 1]], '#b57454');
    line(ctx, [[-40, -5], [-21, 2], [3, 2], [28, -1]], '#dfac7a', 2);
    fill(ctx, [[-8, -10], [-6, -28], [15, -29], [22, -20], [24, -5]], '#dad0a7', '#5e5c4a', 1.4);
    fill(ctx, [[-4, -24], [10, -25], [10, -17], [-4, -17]], '#5c7d7c', '#425f61', 1.2);
    fill(ctx, [[14, -24], [16, -24], [20, -19], [20, -17], [14, -17]], '#648788');
    line(ctx, [[-9, -29], [16, -32], [21, -28]], '#ece2b5', 2.8);
    line(ctx, [[-2, -28], [1, -54]], '#d4c6a7', 1.6);
    fill(ctx, [[1, -53], [16, -55 + Math.sin(time * 6)], [12, -48], [16, -45], [0, -44]], '#c76046', '#815544', .7);
    oval(ctx, -29, -8, 3.5, 3, '#ffbc65');
    ctx.restore();
  }

  function createIslandArt(seed, terrain = makeTerrain(seed)) {
    const groundLayer = makeLayer();
    const ground = groundLayer.getContext('2d');
    drawSea(ground, terrain, seed);
    beachMarks(ground, terrain, seed);
    drawMeadow(ground, terrain, seed);
    drawCoastalDetails(ground, terrain, seed);
    drawWoodland(ground, terrain, seed);

    const resourceSprites = new Map();
    const spriteSizes = { tree: [76, 132, 21], rock: [57, 38, 18], berries: [54, 51, 22] };

    function drawResource(ctx, resource) {
      const key = `${resource.id}:${resource.variant}:${resource.remaining > 0}`;
      const [halfWidth, above, below] = spriteSizes[resource.type];
      let sprite = resourceSprites.get(key);
      if (!sprite) {
        sprite = makeLayer(halfWidth * 2, above + below);
        paintResource(sprite.getContext('2d'), resource, halfWidth, above);
        resourceSprites.set(key, sprite);
      }
      ctx.drawImage(sprite, resource.x - halfWidth, resource.y - above);
    }

    const random = randomFor(`wave:${seed}`);
    const wavelets = [];
    for (let index = 0; index < 100; index++) {
      const x = random() * WIDTH;
      const y = 24 + random() * 752;
      if (!terrain.isLand(x, y)) wavelets.push({ x, y, length: 6 + random() ** 1.8 * 32, phase: random() * TAU });
    }

    function drawTerrain(ctx, time, night) {
      ctx.drawImage(groundLayer, 0, 0);
      for (const wave of wavelets) {
        const crest = Math.sin(time * .72 + wave.phase);
        if (crest < -.25) continue;
        const x = wave.x + Math.sin(time * .27 + wave.phase) * 4;
        ctx.globalAlpha = (.17 + crest * .15) * (1 - night * .26);
        line(ctx, [[x, wave.y], [x + wave.length * .4, wave.y - 1.5], [x + wave.length, wave.y - 1.1]], '#c1d6bd', .8);
      }
      ctx.globalAlpha = 1;
    }

    function drawAtmosphere(ctx, time, night) {
      if (night > .7) return;
      ctx.save();
      ctx.globalAlpha = 1 - night * 1.35;
      const drift = Math.sin(time * .16) * 105;
      const flock = [[1135, 315, 1], [1165, 338, .75], [1100, 327, .65], [1209, 231, .72]];
      for (const [baseX, baseY, scale] of flock) {
        const x = baseX + drift;
        const y = baseY + Math.sin(time * .55 + baseX) * 8;
        const wings = (2.2 + Math.sin(time * 8.4 + baseY) * 2.7) * scale;
        line(ctx, [[x - 8 * scale, y - wings], [x - 4 * scale, y - 1 - wings * .25],
          [x, y], [x + 3 * scale, y - 1 - wings * .25], [x + 8 * scale, y - wings]], '#e4ddbd', 1.65 * scale);
      }
      ctx.restore();
    }

    return { drawTerrain, drawResource, drawStructure, drawBoat, drawAtmosphere };
  }

  Object.assign(Tidewood, { makeTerrain, createIslandArt });
})();
