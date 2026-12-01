'use strict';

// The shrine occupies four depth planes. Static artwork is painted to small
// backing canvases once, leaving the live loop to move and composite the planes.
function createStage(seed = 113) {
  const width = 1280;
  const height = 800;
  const ground = 645;

  function randomStream(value) {
    let state = value >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function layer(paint, overscan = 0) {
    const image = document.createElement('canvas');
    image.width = width + 2 * overscan;
    image.height = height;
    const brush = image.getContext('2d');
    brush.translate(overscan, 0);
    paint(brush);
    return { image, overscan };
  }

  function path(brush, points, fill, stroke, weight = 1) {
    brush.beginPath();
    brush.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) brush.lineTo(x, y);
    if (fill) {
      brush.closePath();
      brush.fillStyle = fill;
      brush.fill();
    }
    if (stroke) {
      brush.lineJoin = 'round';
      brush.lineWidth = weight;
      brush.strokeStyle = stroke;
      brush.stroke();
    }
  }

  function sunset(brush) {
    const sky = brush.createLinearGradient(0, 0, 0, 665);
    sky.addColorStop(0, '#1b182d');
    sky.addColorStop(0.34, '#4c3549');
    sky.addColorStop(0.63, '#92605f');
    sky.addColorStop(0.84, '#c67768');
    sky.addColorStop(1, '#efad87');
    brush.fillStyle = sky;
    brush.fillRect(0, 0, width, height);

    const aura = brush.createRadialGradient(648, 362, 76, 648, 362, 435);
    aura.addColorStop(0, 'rgba(252,167,111,.3)');
    aura.addColorStop(0.57, 'rgba(242,138,105,.15)');
    aura.addColorStop(1, 'rgba(229,122,112,0)');
    brush.fillStyle = aura;
    brush.fillRect(0, 0, width, ground);

    brush.save();
    brush.beginPath();
    brush.arc(648, 349, 183, 0, Math.PI * 2);
    brush.clip();
    const sun = brush.createLinearGradient(0, 166, 0, 532);
    sun.addColorStop(0, '#f79772');
    sun.addColorStop(0.51, '#eca076');
    sun.addColorStop(1, '#c47168');
    brush.fillStyle = sun;
    brush.fillRect(459, 166, 380, 370);
    for (const [y, h, color] of [[329, 2, '#f3a27b'], [368, 4, '#e59575'], [395, 6, '#db8d72'], [442, 13, '#d18470'], [472, 13, '#ca7f70'], [498, 12, '#bd756c']]) {
      brush.fillStyle = color;
      brush.fillRect(458, y, 380, h);
    }
    const grit = randomStream(seed + 19);
    for (let i = 0; i < 3600; i += 1) {
      const x = 462 + grit() * 371;
      const y = 164 + grit() * 375;
      brush.fillStyle = grit() < 0.49 ? '#ffca9e26' : '#7c475922';
      brush.fillRect(x, y, 0.7 + grit() * 2, 0.5 + grit());
    }
    brush.restore();

    // A thin halo remains visible above the small horizon clouds.
    brush.strokeStyle = '#fba49970';
    brush.lineWidth = 1;
    brush.beginPath();
    brush.arc(648, 349, 189, Math.PI * 1.05, Math.PI * 1.93);
    brush.stroke();
  }

  function cloudRibbon(brush, x, y, size, shade, trim) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.beginPath();
    brush.moveTo(0, 44);
    brush.bezierCurveTo(59, 39, 107, 33, 157, 34);
    brush.bezierCurveTo(192, 34, 216, 26, 241, 24);
    brush.bezierCurveTo(268, 21, 253, 16, 238, 16);
    brush.bezierCurveTo(216, 17, 197, 15, 171, 18);
    brush.bezierCurveTo(183, 8, 212, 8, 241, 8);
    brush.bezierCurveTo(275, 8, 302, 13, 318, 17);
    brush.bezierCurveTo(341, 20, 357, 20, 388, 19);
    brush.bezierCurveTo(408, 21, 433, 25, 490, 26);
    brush.bezierCurveTo(445, 31, 408, 33, 382, 34);
    brush.bezierCurveTo(348, 34, 337, 41, 301, 40);
    brush.bezierCurveTo(248, 38, 230, 43, 199, 45);
    brush.bezierCurveTo(121, 48, 61, 45, 0, 44);
    brush.closePath();
    brush.fillStyle = shade;
    brush.fill();
    brush.strokeStyle = trim;
    brush.lineWidth = 0.9;
    brush.beginPath();
    brush.moveTo(83, 43);
    brush.bezierCurveTo(170, 43, 188, 41, 241, 37);
    brush.bezierCurveTo(277, 34, 299, 37, 339, 34);
    brush.moveTo(317, 45);
    brush.quadraticCurveTo(379, 42, 414, 44);
    brush.stroke();
    brush.restore();
  }

  function highClouds(brush) {
    cloudRibbon(brush, -126, 198, 1.28, '#b9817a39', '#ef9c8460');
    cloudRibbon(brush, -145, 283, 0.83, '#d38f7d36', '#ecaa8e6b');
    cloudRibbon(brush, 827, 248, 1.28, '#ab777445', '#e99a805b');
    cloudRibbon(brush, 953, 320, 0.76, '#e49a7f3e', '#edaa8f51');
    cloudRibbon(brush, 265, 436, 0.86, '#e5a38748', '#ffb29d55');
    cloudRibbon(brush, 700, 470, 0.65, '#f0b59546', '#ffc5a27c');
    cloudRibbon(brush, 165, 507, 0.68, '#f6ac8770', '#ffd6a68c');
    cloudRibbon(brush, 786, 517, 1.18, '#eda48964', '#feca9e81');
    for (const [x, y, scale] of [[173,319,1.3],[191,310,0.9],[220,319,0.58],[1081,210,1.1],[1102,207,0.68]]) {
      brush.save();
      brush.translate(x, y);
      brush.scale(scale, scale);
      brush.beginPath();
      brush.moveTo(-12, 3);
      brush.quadraticCurveTo(-5, -3, 0, 2);
      brush.quadraticCurveTo(4, -2, 11, 1);
      brush.strokeStyle = '#2e2336aa';
      brush.lineWidth = 1.4;
      brush.stroke();
      brush.restore();
    }
  }

  function ridges(brush) {
    const distant = [[-65,480],[3,464],[44,469],[87,451],[143,467],[183,465],[238,478],[272,472],[310,466],[353,482],[383,487],[410,481],[434,484],[461,477],[485,458],[513,448],[546,417],[568,408],[590,382],[613,373],[624,378],[637,374],[657,379],[676,397],[702,409],[727,438],[749,451],[802,472],[835,478],[876,467],[904,470],[933,456],[960,457],[996,433],[1030,427],[1061,403],[1092,414],[1138,423],[1164,444],[1188,436],[1229,453],[1265,446],[1340,454]];
    const middle = [[-65,507],[-12,494],[25,492],[47,473],[62,481],[88,467],[121,482],[140,505],[171,496],[204,522],[230,508],[247,516],[274,504],[307,516],[332,512],[373,501],[397,506],[438,532],[466,540],[507,541],[548,552],[590,541],[618,546],[671,529],[707,532],[752,517],[778,498],[810,484],[843,493],[872,477],[892,492],[917,497],[946,520],[978,507],[999,514],[1026,493],[1052,487],[1073,468],[1094,467],[1111,457],[1133,462],[1159,477],[1184,473],[1206,479],[1248,477],[1275,476],[1340,485]];
    const near = [[-70,566],[-3,552],[32,543],[58,528],[83,536],[107,520],[136,532],[177,537],[201,555],[226,551],[248,565],[284,573],[315,571],[358,580],[406,574],[451,592],[492,592],[539,603],[594,596],[624,602],[690,597],[745,577],[779,578],[817,565],[859,565],[884,551],[911,551],[952,531],[979,533],[1007,544],[1021,535],[1052,550],[1084,530],[1118,537],[1134,527],[1169,543],[1192,526],[1221,516],[1262,527],[1340,519]];

    function mountain(crest, high, low) {
      const paint = brush.createLinearGradient(0, 385, 0, 645);
      paint.addColorStop(0, high);
      paint.addColorStop(1, low);
      path(brush, [...crest, [1340,650],[-70,650]], paint);
    }

    mountain(distant, '#8c6067', '#bc817589');
    path(brush, [[511,448],[546,417],[568,408],[590,382],[613,373],[624,378],[637,374],[657,379],[676,397],[702,409],[728,439],[697,423],[688,425],[672,410],[655,402],[638,405],[626,391],[621,401],[610,397],[594,405],[573,416],[552,433],[546,428]], '#e3a79766');
    path(brush, [[588,391],[584,409],[556,436],[548,450],[529,464],[572,441],[593,414],[615,401],[631,422],[640,426],[649,453],[669,461],[700,487],[650,477],[624,448],[608,425],[598,433],[574,457],[565,476],[521,499]], '#624e6050');
    mountain(middle, '#73505c', '#88636b');
    path(brush, [[781,501],[810,484],[813,500],[828,513],[840,534],[859,551],[825,540],[806,520],[788,534],[766,550],[735,556]], '#523e5650');
    path(brush, [[1040,498],[1073,468],[1094,467],[1111,457],[1113,480],[1141,495],[1157,523],[1174,531],[1130,520],[1101,494],[1087,499],[1064,522],[1023,538]], '#4d3e555a');
    mountain(near, '#514050', '#47374a');
    const mist = brush.createLinearGradient(0, 540, 0, 643);
    mist.addColorStop(0, '#ed9e8a00');
    mist.addColorStop(0.43, '#ed9e8a32');
    mist.addColorStop(1, '#d8807d00');
    brush.fillStyle = mist;
    brush.fillRect(-70, 540, 1410, 102);

    const random = randomStream(seed + 61);
    const bands = [[-60, 518, 330, 18], [870, 527, 470, 20], [-20, 554, 245, 20], [692, 583, 570, 30], [28, 596, 635, 28]];
    for (const [start, y, span, rise] of bands) {
      for (let i = 0; i < 145; i += 1) {
        const x = start + random() * span;
        const dy = random() * rise;
        const length = 1.4 + random() * 9;
        brush.fillStyle = i % 3 ? '#ffbea318' : '#281e3836';
        brush.fillRect(x, y + dy, length, 0.6);
      }
    }
  }

  function torii(brush, x, y, amount) {
    brush.save();
    brush.translate(x, y);
    brush.scale(amount, amount);
    brush.fillStyle = '#362631';
    brush.fillRect(-107, 94, 35, 132);
    brush.fillRect(72, 94, 35, 132);
    path(brush, [[-109,220],[-72,220],[-60,22],[-88,18]], '#50323a');
    path(brush, [[72,220],[109,220],[89,18],[60,22]], '#50323a');
    path(brush, [[-98,215],[-91,216],[-69,27],[-78,29]], '#92605a');
    path(brush, [[77,223],[83,222],[78,28],[72,27]], '#81514e');
    path(brush, [[-136,75],[-87,77],[92,77],[137,73],[138,87],[86,89],[-91,89],[-138,87]], '#492d39', '#322332', 2);
    path(brush, [[-135,75],[0,80],[135,75]], null, '#a46559', 1.7);
    path(brush, [[-11,27],[12,27],[12,73],[-11,73]], '#52303b', '#352736', 2);
    path(brush, [[-15,31],[16,31],[11,66],[-10,66]], '#69434a', '#3d2b39', 2);
    path(brush, [[-172,5],[-126,10],[-62,16],[61,16],[128,10],[171,3],[163,20],[111,30],[57,34],[-57,34],[-112,30],[-164,20]], '#644049', '#412c3b', 2.5);
    brush.beginPath();
    brush.moveTo(-177, -4);
    brush.quadraticCurveTo(-104, 17, 0, 11);
    brush.quadraticCurveTo(103, 17, 176, -4);
    brush.lineTo(173, 8);
    brush.quadraticCurveTo(103, 30, 0, 23);
    brush.quadraticCurveTo(-103, 30, -174, 8);
    brush.closePath();
    brush.fillStyle = '#382837';
    brush.fill();
    brush.strokeStyle = '#a66c62';
    brush.lineWidth = 2;
    brush.beginPath();
    brush.moveTo(-170, -1);
    brush.quadraticCurveTo(-103, 17, 0, 12);
    brush.quadraticCurveTo(103, 17, 170, -1);
    brush.stroke();
    brush.beginPath();
    brush.moveTo(-77, 102);
    brush.quadraticCurveTo(0, 135, 80, 102);
    brush.strokeStyle = '#816052';
    brush.lineWidth = 2.6;
    brush.stroke();
    for (const [flag, dy] of [[-45,115],[-16,120],[16,120],[45,115]]) {
      path(brush, [[flag,dy],[flag+8,dy+5],[flag+2,dy+12],[flag+7,dy+15],[flag-2,dy+22],[flag,dy+12],[flag-4,dy+9]], '#a7766b');
    }
    brush.restore();
  }

  function templeRoof(brush, x, y, amount, shade) {
    brush.save();
    brush.translate(x, y);
    brush.scale(amount, amount);
    brush.beginPath();
    brush.moveTo(-115, 8);
    brush.bezierCurveTo(-74, 18, -45, 1, 0, -39);
    brush.bezierCurveTo(44, 0, 75, 18, 116, 8);
    brush.quadraticCurveTo(96, 29, 0, 24);
    brush.quadraticCurveTo(-96, 29, -115, 8);
    brush.closePath();
    brush.fillStyle = shade;
    brush.fill();
    brush.strokeStyle = '#ae746e';
    brush.lineWidth = 2.6;
    brush.stroke();
    path(brush, [[-76,25],[-74,56],[75,56],[76,25]], '#493748');
    path(brush, [[-79,26],[79,26]], null, '#302338', 5);
    for (let i = -5; i <= 5; i += 1) {
      path(brush, [[i*5,-32 + Math.abs(i)*3],[i*13,7],[i*17,21]], null, '#9d67624f', 1.25);
    }
    path(brush, [[-10,-34],[0,-46],[9,-33]], null, '#a46b66', 3);
    brush.restore();
  }

  function windBentPine(brush, x, y, amount, direction, shade) {
    brush.save();
    brush.translate(x, y);
    brush.scale(amount * direction, amount);
    brush.beginPath();
    brush.moveTo(-10, 3);
    brush.quadraticCurveTo(7, -32, -5, -59);
    brush.quadraticCurveTo(-10, -79, 8, -110);
    brush.quadraticCurveTo(-2, -78, 3, -60);
    brush.quadraticCurveTo(18, -40, 1, 3);
    brush.closePath();
    brush.fillStyle = shade;
    brush.fill();
    for (const [stem, lift, tip, spread] of [[-79,-102,30,23],[-57,-79,56,28],[-46,-58,-42,26],[-37,-55,75,41],[-24,-43,-62,26]]) {
      brush.beginPath();
      brush.moveTo(1, stem);
      brush.quadraticCurveTo(tip * 0.59, stem - 8, tip, lift);
      brush.strokeStyle = shade;
      brush.lineWidth = 4;
      brush.stroke();
      for (let part = -2; part <= 2; part += 1) {
        const dx = tip + part * spread * 0.27;
        const dy = lift + Math.abs(part) * 2.7;
        brush.beginPath();
        brush.ellipse(dx, dy, spread * (0.3 + Math.abs(part) * 0.024), 4.8, -0.12, 0, Math.PI * 2);
        brush.fillStyle = shade;
        brush.fill();
      }
      brush.beginPath();
      brush.moveTo(tip - spread * 0.78, lift + 3);
      brush.quadraticCurveTo(tip - spread * 0.2, lift - 5, tip + spread * 0.83, lift + 1);
      brush.strokeStyle = '#b678673b';
      brush.lineWidth = 0.6;
      brush.stroke();
    }
    brush.restore();
  }

  function distantLantern(brush, x, y) {
    const glow = brush.createRadialGradient(x, y, 0, x, y, 12);
    glow.addColorStop(0, '#ffb9799c');
    glow.addColorStop(1, '#ff895e00');
    brush.fillStyle = glow;
    brush.fillRect(x - 12, y - 12, 24, 24);
    path(brush, [[x-3,y-4],[x+3,y-4],[x+3,y+4],[x-3,y+4]], '#d69169', '#342437', 1);
    path(brush, [[x-2,y-2],[x+2,y-2]], null, '#ffd19a', 0.85);
    path(brush, [[x,y-5],[x,y-10]], null, '#332436', 1);
  }

  function architecture(brush) {
    torii(brush, 226, 437, 0.94);
    const templeX = 1051;
    path(brush, [[templeX-108,644],[templeX-99,603],[templeX-88,551],[templeX-52,488],[templeX+50,488],[templeX+89,551],[templeX+98,603],[templeX+110,644]], '#45354a');
    for (const [y, scale] of [[613,1.2],[574,1.0],[533,0.8],[493,0.63],[462,0.46]]) {
      templeRoof(brush, templeX, y, scale, '#483248');
    }
    path(brush, [[1051,443],[1051,400]], null, '#583a4d', 2.2);
    for (let j = 0; j < 5; j += 1) {
      path(brush, [[1045+j/3,438-j*6],[1057-j/3,438-j*6]], null, '#99635e', 1.75);
    }
    for (const [x, y] of [[982,565],[1121,565],[972,608],[1132,608],[173,551],[280,551]]) distantLantern(brush, x, y);
    windBentPine(brush, -9, 648, 1.29, 1, '#47354a');
    windBentPine(brush, 63, 643, 0.67, 1, '#44354a');
    windBentPine(brush, 1229, 642, 0.91, -1, '#47364a');
    windBentPine(brush, 1288, 652, 1.41, -1, '#433349');
    path(brush, [[-55,617],[-20,596],[35,610],[80,609],[99,621],[159,622],[200,633],[262,627],[302,640],[346,629],[381,644],[472,656],[451,669],[-58,663]], '#392d42');
    path(brush, [[798,652],[843,634],[876,640],[907,625],[932,628],[974,613],[1004,618],[1041,604],[1076,614],[1135,602],[1174,610],[1207,590],[1233,599],[1260,587],[1340,610],[1340,667],[788,667]], '#392e43');
  }

  function ceramicRoof(brush) {
    // The ridge is a long flat collision plane with the roof pitched toward camera.
    const tiles = brush.createLinearGradient(0, 639, 0, height);
    tiles.addColorStop(0, '#4d3843');
    tiles.addColorStop(0.4, '#332c3e');
    tiles.addColorStop(1, '#191729');
    path(brush, [[-4,650],[width+4,650],[width+4,height],[-4,height]], tiles);
    const random = randomStream(seed + 73);
    const courses = [646,660,678,702,733,773,824];
    for (let row = 0; row < courses.length - 1; row += 1) {
      const top = courses[row];
      const bottom = courses[row + 1];
      const pitch = 35 + 3 * row;
      for (let column = -10; column < 49; column += 1) {
        const x = column * pitch + (row % 2 ? pitch * 0.48 : 0);
        const pull = (x - width / 2) * 0.026;
        const colored = ['#4c3946','#483744','#413546','#493a47','#543d48','#3c3344'];
        brush.beginPath();
        brush.moveTo(x, top);
        brush.lineTo(x + pitch, top);
        brush.lineTo(x + pitch + pull, bottom - 3);
        brush.quadraticCurveTo(x + pitch / 2 + pull, bottom + 7, x + pull, bottom - 3);
        brush.closePath();
        brush.fillStyle = colored[Math.floor(random() * colored.length)];
        brush.fill();
        brush.strokeStyle = '#211e2f';
        brush.lineWidth = 2.1 + row * 0.32;
        brush.stroke();
        brush.beginPath();
        brush.moveTo(x + 2.5, top + 2);
        brush.lineTo(x + pull + 3, bottom - 5);
        brush.quadraticCurveTo(x + pull + pitch * 0.6, bottom + 1, x + pull + pitch - 5, bottom - 6);
        brush.strokeStyle = row < 3 ? '#b57c714f' : '#a68a9230';
        brush.lineWidth = 0.85 + row * 0.15;
        brush.stroke();
      }
    }

    const crest = brush.createLinearGradient(0, 638, 0, 664);
    crest.addColorStop(0, '#99716a');
    crest.addColorStop(0.2, '#6c5056');
    crest.addColorStop(0.62, '#433440');
    crest.addColorStop(1, '#211d2e');
    brush.fillStyle = crest;
    brush.fillRect(0, 641, width, 16);
    path(brush, [[0,643],[width,643]], null, '#d6997d', 1.4);
    path(brush, [[0,658],[width,658]], null, '#241d30', 3);
    for (let x = 17; x < width; x += 49) {
      path(brush, [[x,644],[x+3,649],[x+1,657]], null, '#2f2435', 1.6);
      path(brush, [[x+3,644],[x+6,649],[x+4,655]], null, '#966a657a', 0.8);
    }
    const shade = brush.createLinearGradient(0, 684, 0, height);
    shade.addColorStop(0, '#15102200');
    shade.addColorStop(1, '#110e20c9');
    brush.fillStyle = shade;
    brush.fillRect(0, 684, width, height - 684);
  }

  function filmGrain(brush) {
    const random = randomStream(seed + 567);
    for (let i = 0; i < 21000; i += 1) {
      const x = random() * width;
      const y = random() * height;
      brush.fillStyle = i % 2 ? '#fff0ce14' : '#1e142b19';
      brush.fillRect(x, y, 0.4 + random() * 1.8, 0.3 + random() * 1.4);
    }
    const falloff = brush.createRadialGradient(646, 382, 225, 646, 382, 758);
    falloff.addColorStop(0, '#160f2400');
    falloff.addColorStop(0.6, '#19122a15');
    falloff.addColorStop(1, '#160e25a3');
    brush.fillStyle = falloff;
    brush.fillRect(0, 0, width, height);
  }

  const sky = layer(sunset);
  const clouds = layer(highClouds, 48);
  const mountains = layer(ridges, 54);
  const shrine = layer(architecture, 48);
  const roof = layer(ceramicRoof);
  const finish = layer(filmGrain);
  const particleRandom = randomStream(seed + 351);
  const embers = Array.from({ length: 54 }, () => ({
    x: particleRandom() * width, y: 340 + particleRandom() * 330,
    drift: 0.08 + particleRandom() * 0.24,
    size: 0.55 + particleRandom() * 2.1,
    pulse: particleRandom() * Math.PI * 2,
  }));
  const driftingLeaves = Array.from({ length: 9 }, () => ({
    x: particleRandom() * width,
    y: 377 + particleRandom() * 258,
    angle: particleRandom() * Math.PI * 2,
    speed: 0.17 + particleRandom() * 0.31,
    size: 2 + particleRandom() * 2.2,
  }));

  function place(ctx, plane, offset = 0) {
    ctx.drawImage(plane.image, Math.round(offset) - plane.overscan, 0);
  }

  return function drawStage(ctx, { frame = 0, focus = 640, scene = 'fight' } = {}) {
    const travel = 640 - (Number.isFinite(focus) ? focus : 640);
    place(ctx, sky);
    place(ctx, clouds, travel * 0.025 + Math.sin(frame / 460) * 7);
    place(ctx, mountains, travel * 0.05);
    place(ctx, shrine, travel * 0.072);
    place(ctx, roof);
    place(ctx, finish);
    ctx.save();
    for (const ember of embers) {
      const x = (ember.x + frame * ember.drift + Math.sin(frame * 0.025 + ember.pulse) * 15 + 25) % (width + 50) - 25;
      const y = 350 + (ember.y - 350 - frame * ember.drift * 0.7 % 320 + 640) % 320;
      ctx.globalAlpha = (0.48 + Math.sin(frame * 0.024 + ember.pulse) * 0.27) * (scene === 'title' ? 0.85 : 0.66);
      ctx.fillStyle = ember.size > 1.75 ? '#ffd4a4' : '#efa485';
      ctx.fillRect(x, y, ember.size, ember.size * 0.7);
    }
    ctx.globalAlpha = 0.62;
    for (const leaf of driftingLeaves) {
      const angle = leaf.angle + frame * 0.019;
      const x = (leaf.x + frame * leaf.speed + 18) % (width + 36) - 18;
      const y = leaf.y + Math.sin(angle) * 18;
      const dx = Math.cos(angle) * leaf.size;
      const dy = Math.sin(angle) * leaf.size;
      path(ctx, [[x-dx,y-dy],[x+dy*0.38,y-dx*0.38],[x+dx,y+dy],[x-dy*0.59,y+dx*0.59]], '#f6ad7eab');
    }
    ctx.restore();
  };
}

Object.assign(globalThis.Ember ??= {}, { createStage });
