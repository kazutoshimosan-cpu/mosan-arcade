(() => {
  'use strict';

  const ink = '#171022';
  const palettes = {
    pyra: {
      shadow: '#421c38', dark: '#782747', cloth: '#a63744', mid: '#d55447',
      metal: '#ef804f', rim: '#ffb96c', light: '#ffe6a2', skin: '#d9875c',
      skinShadow: '#9b4e54', hair: '#30152a', face: '#ffe0a2',
    },
    marin: {
      shadow: '#122944', dark: '#1e4260', cloth: '#236381', mid: '#2e91aa',
      metal: '#48c5d2', rim: '#94f0e3', light: '#e8fff1', skin: '#d7ae93',
      skinShadow: '#a27787', hair: '#b6d9d7', face: '#ffe5c2',
    },
  };

  function shape(g, fill, points, edge = ink, weight = 3.25) {
    g.beginPath();
    g.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) g.lineTo(points[i][0], points[i][1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (edge) { g.strokeStyle = edge; g.lineWidth = weight; g.stroke(); }
  }

  function line(g, color, width, ...points) {
    g.beginPath();
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }

  function ellipse(g, color, x, y, rx, ry, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    g.fillStyle = color;
    g.fill();
  }

  function along(g, start, end, painter) {
    g.save();
    g.translate(...start);
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    g.rotate(Math.atan2(end[1] - start[1], end[0] - start[0]) - Math.PI / 2);
    painter(length);
    g.restore();
  }

  function combatPose(f, time) {
    const pyra = f.id === 'pyra';
    const breath = Math.sin(time * 0.105) * 3;
    const height = pyra ? 0 : -5;
    const p = {
      hip: [-9, -112 + breath], chest: [2, -166 + breath + height],
      head: [10, -204 + breath + height],
      farArm: [[18, -162 + breath], [35, -143 + breath], [53, -157 + breath]],
      arm: [[-15, -165 + breath + height], [-13, -129 + breath], [31, -137 + breath]],
      farLeg: [[8, -108 + breath], [36, -55], [54, -11]],
      leg: [[-20, -107 + breath], [-38, -55], [-54, -11]],
      tilt: 0,
    };
    if (!pyra) {
      p.arm = [[-14, -169 + breath], [2, -136 + breath], [44, -126 + breath]];
      p.farArm = [[17, -170 + breath], [37, -159 + breath], [48, -181 + breath]];
      p.farLeg = [[8, -108 + breath], [42, -57], [66, -11]];
      p.leg = [[-18, -109 + breath], [-31, -58], [-42, -11]];
    }
    const phase = Math.max(0, Math.min(1, f.phase ?? 0));
    const strike = phase < 0.45 ? Math.pow(phase / 0.45, 1.65)
      : phase <= 0.59 ? 1 : Math.pow((1 - phase) / 0.41, 1.65);
    const windup = phase < 0.45 ? Math.sin(Math.PI * phase / 0.45) : 0;
    const recoil = Math.sin(2 * Math.PI * phase) * 4;
    switch (f.pose) {
      case 'walk': {
        const stride = Math.sin(time * 0.24);
        p.farLeg = [[8, -107], [8 + 34 * stride, -57], [9 + 51 * stride, -11 - Math.max(0, stride) * 15]];
        p.leg = [[-12, -107], [-13 - 34 * stride, -56], [-12 - 51 * stride, -11 + Math.min(0, stride) * 15]];
        p.arm[2][0] += 9 * stride;
        p.farArm[1][0] -= 12 * stride;
        p.tilt = 0.055;
        break;
      }
      case 'jump':
        p.hip = [1, -108]; p.chest = [-4 + phase * 8, -159]; p.head = [1 + phase * 6, -199];
        p.farLeg = [[9, -107], [-11, -66], [-46, -52 + phase * 45]];
        p.leg = [[-5, -106], [44, -84 + phase * 24], [28 + phase * 13, -46 + phase * 35]];
        p.arm = [[-19, -161], [-30, -116], [7, -116]];
        p.farArm = [[15, -158], [37, -139], [45, -162]];
        break;
      case 'guard':
        p.hip = [-14, -86]; p.chest = [-1, -134]; p.head = [8, -175];
        p.farLeg = [[-1, -86], [33, -43], [48, -11]];
        p.leg = [[-24, -85], [-41, -43], [-58, -10]];
        p.arm = [[-17, -132], [16, -111], [30, -159]];
        p.farArm = [[17, -136], [44, -120], [42, -153]];
        p.tilt = -0.08;
        break;
      case 'weak':
        p.chest[0] += 14 * strike - 9 * windup; p.head[0] += 16 * strike - 7 * windup;
        p.arm = [[-11 + 22 * strike, -164], [8 + 55 * strike - 23 * windup, -145 - 9 * strike], [27 + (pyra ? 70 : 84) * strike - 28 * windup, -144 + 38 * (f.grounded === false) * strike]];
        p.farArm = [[17, -165], [29, -134], [39, -152]];
        p.tilt = 0.12 * strike;
        break;
      case 'strong':
        p.hip = [-2, -109]; p.chest = [-2 - 23 * strike - 7 * windup, -161]; p.head = [6 - 38 * strike - 12 * windup, -199];
        p.arm = [[-17, -163], [-43 - 24 * strike, -136], [-13 - 43 * strike, -119]];
        p.farArm = [[16, -164], [38, -128], [29, -109]];
        p.farLeg = [[-6, -109], [-34, -62], [-54, -11]];
        p.leg = [[8, -108], [33 + 40 * strike - 13 * windup, -64 - 61 * strike - 23 * windup], [49 + (pyra ? 79 : 115) * strike - 24 * windup, -11 - (f.grounded === false ? 75 : 111) * strike - 18 * windup]];
        p.tilt = -0.16 * strike;
        break;
      case 'special':
        p.chest = [9 + 15 * strike, -170]; p.head = [23 + 16 * strike, -207];
        p.arm = pyra ? [[-6, -163], [15 + 22 * strike - 22 * windup, -148], [25 + 51 * strike - 19 * windup, -145 + 17 * strike]]
          : [[4, -169], [26 + 37 * strike - 22 * windup, -148 - recoil], [32 + 78 * strike - 43 * windup, -151 + 15 * strike - recoil]];
        p.farArm = [[22, -169], [45, -139], [23, -142]];
        p.farLeg = [[7, -109], [38, -55], [61, -11]];
        p.leg = [[-18, -109], [-48, -53], [-72, -11]];
        p.tilt = 0.13 * strike;
        break;
      case 'hit': {
        const flinch = Math.min(1, phase * 1.6);
        p.hip = [-8 - 5 * flinch, -109]; p.chest = [-11 - 28 * flinch, -164]; p.head = [-9 - 40 * flinch, -202 - 5 * flinch];
        p.arm = [[-25 - 20 * flinch, -166], [-34 - 29 * flinch, -134], [-45 - 31 * flinch, -145]];
        p.farArm = [[5 - 24 * flinch, -162], [20 - 22 * flinch, -122], [37 - 13 * flinch, -113]];
        p.tilt = -0.17 * flinch;
        break;
      }
      case 'down':
        p.hip = [-5, -105]; p.chest = [-3, -155]; p.head = [2, -195];
        p.leg = [[-12, -108], [1, -59], [-9, -15]];
        p.farLeg = [[9, -104], [37, -57], [12, -18]];
        p.arm = [[-17, -158], [-22, -130], [-30, -111]];
        p.farArm = [[14, -156], [30, -139], [22, -115]];
        break;
      default:
        if (f.winner) {
          p.arm = [[-15, -168], [-32, -194], [-18, -227 + breath]];
          p.farArm = [[17, -166], [41, -141], [38, -111]];
        }
    }
    if (f.grounded === false && (f.pose === 'weak' || f.pose === 'special' || f.pose === 'hit')) {
      p.leg = [[-20, -107], [-5, -75], [-32, -46]];
      p.farLeg = [[8, -108], [38, -83], [29, -50]];
    } else if (f.grounded === false && f.pose === 'strong') {
      p.farLeg = [[-6, -109], [-31, -79], [-48, -51]];
    }
    return p;
  }

  function foot(g, at, lean, c, pyra, far) {
    const [x, y] = at;
    g.save();
    g.translate(x, y);
    g.rotate(lean);
    if (pyra) {
      shape(g, far ? c.shadow : c.dark, [[-13,-16],[9,-17],[13,-6],[25,-2],[30,4],[27,11],[-16,11],[-16,2]]);
      shape(g, far ? c.dark : c.metal, [[-11,-12],[8,-12],[13,-5],[23,0],[14,3],[-12,0]], null);
      line(g, c.shadow, 3, [-13,6], [24,6]);
      line(g, far ? c.cloth : c.rim, 1.5, [-9,-7], [7,-7], [12,-2]);
    } else {
      shape(g, far ? c.shadow : c.dark, [[-11,-18],[8,-17],[12,-6],[21,0],[31,1],[32,6],[26,10],[-13,10],[-14,0]]);
      shape(g, far ? c.cloth : c.metal, [[-8,-12],[7,-11],[12,-3],[24,3],[13,5],[-10,3]], null);
      line(g, c.shadow, 2.2, [-11,6], [25,7], [28,5]);
      line(g, far ? c.metal : c.light, 1.7, [-6,-9], [6,-8], [10,-4]);
    }
    g.restore();
  }

  function drawLeg(g, joints, c, pyra, far, kick) {
    const [hip, knee, ankle] = joints;
    const width = pyra ? 22 : 17;
    along(g, hip, knee, length => {
      shape(g, far ? c.dark : c.cloth, [[-width,-11],[width,-10],[width+5,13],[width-1,length-13],[width-5,length+12],[-width+1,length+15],[-width-5,length-2],[-width-6,14]]);
      shape(g, far ? c.shadow : c.dark, [[-width-2,0],[-width+7,12],[-width+8,length-3],[width-5,length+9],[-width+1,length+12],[-width-4,length-4]], null);
      shape(g, far ? c.cloth : c.mid, [[-width+9,5],[width-3,0],[width+1,13],[width-5,length-4],[5,length-11],[9,18]], null);
      line(g, far ? c.cloth : c.metal, 1.7, [width-3,9], [width-2,17], [width-6,length-11]);
      line(g, far ? c.shadow : c.dark, 2, [-width+5,18], [-width+10,31], [-width+6,42]);
    });
    along(g, knee, ankle, length => {
      const w = width - 6;
      shape(g, far ? c.shadow : c.dark, [[-w,-10],[w,-10],[w+2,7],[w-4,length+6],[-w+1,length+8],[-w-4,11]]);
      shape(g, far ? c.dark : c.mid, [[-w+3,-7],[w-2,-7],[w+1,5],[w-4,15],[-w+1,13],[-w-2,5]], null);
      shape(g, far ? c.dark : c.metal, [[-w+6,17],[w-5,14],[w-6,length-7],[-w+6,length-9]], null);
      line(g, far ? c.cloth : c.rim, 1.5, [-w+7,19], [w-6,17], [w-7,length-9]);
      for (let y = 19; y < length - 4; y += 9) line(g, c.shadow, 1.6, [-w+4,y+3], [w-3,y]);
    });
    foot(g, ankle, kick ? -0.83 : 0, c, pyra, far);
  }

  function drawPyraGauntlet(g, c, len, far) {
    shape(g, far ? c.dark : c.metal, [[-12,len-19],[13,len-18],[19,len-5],[19,len+12],[8,len+21],[-12,len+16],[-19,len+7],[-18,len-9]]);
    shape(g, far ? c.mid : c.rim, [[-12,len-15],[10,len-14],[15,len-5],[8,len+3],[-14,len+2],[-15,len-7]], null);
    shape(g, far ? c.shadow : c.mid, [[-14,len+1],[8,len+2],[16,len-1],[15,len+11],[6,len+17],[-10,len+13]], null);
    shape(g, c.dark, [[-10,len+4],[8,len+5],[11,len+10],[6,len+14],[-7,len+11]], null);
    for (let x = -9; x <= 9; x += 6) line(g, far ? c.metal : c.light, 1.5, [x,len-13], [x+2,len-6]);
    ellipse(g, far ? c.rim : c.light, -10, len + 8, 2.8, 2.8);
  }

  function drawArm(g, joints, c, pyra, far) {
    const [shoulder, elbow, hand] = joints;
    along(g, shoulder, elbow, length => {
      const w = pyra ? 15 : 12;
      shape(g, pyra ? (far ? c.skinShadow : c.skin) : (far ? c.dark : c.cloth), [[-w,-9],[w-3,-8],[w+2,7],[w-1,length-4],[8,length+9],[-w+4,length+8],[-w-4,16]]);
      shape(g, pyra ? c.skinShadow : c.dark, [[-w-1,5],[-w+7,15],[-w+8,length-4],[6,length+6],[-w+4,length+6],[-w-2,length-4]], null);
      line(g, pyra ? (far ? c.skin : c.face) : c.metal, 1.7, [w-4,0], [w-1,10], [w-4,length-5]);
      if (pyra) {
        shape(g, far ? c.dark : c.mid, [[-w-5,-9],[5,-13],[w+3,-6],[w+4,3],[7,12],[-w,9]]);
        line(g, c.rim, 2, [-w+1,-7], [4,-10], [w-1,-3]);
      } else if (!far) {
        shape(g, c.mid, [[-20,-8],[-24,-16],[-9,-14],[6,-16],[15,-12],[20,-2],[14,10],[6,17],[-9,14],[-17,6]]);
        shape(g, c.metal, [[-20,-12],[-8,-10],[5,-13],[14,-9],[17,-3],[11,3],[0,5],[-12,2]], null);
        line(g, c.light, 1.7, [-12,-8], [4,-11], [14,-7]);
        line(g, c.dark, 2, [-14,5], [-4,11], [8,10], [12,6]);
      }
    });
    along(g, elbow, hand, length => {
      const w = pyra ? 12 : 10;
      shape(g, far ? c.shadow : c.dark, [[-w,-8],[w-2,-8],[w+2,5],[w+2,length-1],[w-4,length+7],[-w+1,length+6],[-w-3,9]]);
      shape(g, far ? c.dark : c.mid, [[-w+4,-5],[w-3,-6],[w-2,length-3],[-w+2,length-3]], null);
      for (let y = 4; y < length - 9; y += 7) line(g, far ? c.cloth : c.metal, 1.4, [-w+2,y+2], [w-2,y]);
      if (pyra) drawPyraGauntlet(g, c, length, far);
      else {
        shape(g, far ? c.cloth : c.metal, [[-13,length-14],[10,length-17],[14,length-9],[10,length+4],[-7,length+6],[-12,length+1]]);
        line(g, far ? c.metal : c.light, 1.7, [-9,length-10], [7,length-12], [10,length-8]);
        shape(g, c.skin, [[-7,length+1],[8,length+1],[10,length+8],[4,length+14],[-6,length+12],[-10,length+7]]);
        line(g, c.skinShadow, 1.3, [-4,length+6], [6,length+7]);
      }
    });
  }

  function drawTrails(g, pose, c, pyra, time) {
    const [x,y] = pose.chest;
    const wind = Math.sin(time * 0.11) * 9;
    g.save();
    g.translate(x, y);
    if (pyra) {
      shape(g, c.dark, [[-13,-24],[-38,-18],[-66,-10],[-95,-28+wind],[-83,-8+wind],[-107,-7+wind],[-72,3],[-41,-7],[-17,-13]]);
      shape(g, c.mid, [[-19,-23],[-69,-13],[-93,-24+wind],[-84,-10+wind],[-69,-6],[-40,-12]], null);
      line(g, c.rim, 1.7, [-32,-19], [-67,-10], [-86,-17+wind]);
    } else {
      shape(g, c.dark, [[-8,-20],[-28,-20],[-47,-4],[-52,19],[-64,37+wind],[-81,46+wind],[-66,60+wind],[-70,71+wind],[-48,68+wind],[-32,53],[-20,29],[-11,18]]);
      shape(g, c.mid, [[-14,-17],[-28,-15],[-41,-2],[-49,24],[-62,40+wind],[-74,47+wind],[-64,55+wind],[-50,61+wind],[-32,41],[-26,19]], null);
      line(g, c.metal, 1.6, [-22,-13], [-42,8], [-48,29], [-62,44+wind], [-73,47+wind]);
      line(g, c.cloth, 2, [-35,8], [-37,32], [-51,53+wind]);
      line(g, c.rim, 1.3, [-70,51+wind], [-61,55+wind], [-54,54+wind], [-46,46+wind]);
      line(g, c.metal, 1.1, [-62,61+wind], [-53,64+wind], [-44,59+wind]);
    }
    g.restore();
  }

  function drawSword(g, x, y, angle, c, drawn) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    const l = drawn ? 132 : 104;
    shape(g, drawn ? c.rim : c.shadow, [[0,-10],[l-13,-11],[l,-4],[l-10,3],[0,8]], ink, 3);
    shape(g, drawn ? c.light : c.mid, [[3,-8],[l-13,-8],[l-3,-4],[3,-1]], null);
    if (drawn) line(g, c.metal, 2.6, [4,4], [l-17,1], [l-6,-3]);
    else line(g, c.dark, 3, [8,3], [l-13,1]);
    shape(g, c.metal, [[-7,-17],[2,-17],[7,-6],[6,9],[-2,14],[-8,8],[-5,0]], ink, 2.6);
    shape(g, c.dark, [[-38,-5],[-6,-6],[-6,6],[-38,5],[-42,0]], ink, 2.6);
    for (let x = -33; x < -7; x += 7) line(g, c.rim, 1.65, [x,-4], [x-4,4]);
    line(g, c.light, 1.5, [-4,-14], [0,-14], [3,-8]);
    g.restore();
  }

  function drawTorso(g, p, c, pyra) {
    const [x,y] = p.chest;
    const dx = p.hip[0] - x;
    const dy = p.hip[1] - y;
    const w = pyra ? 34 : 28;
    g.save();
    g.translate(x,y);
    shape(g, c.cloth, [[-w,-7],[-18,-20],[10,-19],[w+1,-6],[w+2,10],[24,28],[dx+20,dy-3],[dx+22,dy+9],[dx-23,dy+10],[dx-24,dy-9],[-w+5,22],[-w-4,7]]);
    shape(g, c.dark, [[-w-1,-5],[-16,-14],[-17,7],[-6,41],[dx+11,dy+4],[dx-22,dy+6],[dx-22,dy-8],[-w+6,22]], null);
    if (pyra) {
      shape(g, c.skin, [[-17,-17],[-4,-24],[13,-22],[23,-12],[14,5],[3,14],[-10,2]], ink, 2.7);
      shape(g, c.skinShadow, [[-11,-12],[-2,-12],[7,-1],[13,4],[4,11],[-4,5]], null);
      shape(g, c.metal, [[-31,-7],[-24,-13],[-10,4],[6,26],[18,28],[14,38],[-2,35],[-18,17]], ink, 2.5);
      line(g, c.rim, 2, [-25,-8], [-12,8], [6,30], [14,31]);
      shape(g, c.mid, [[21,-12],[30,-6],[29,9],[20,23],[14,21],[19,5]], null);
      shape(g, c.shadow, [[-11,39],[5,37],[16,31],[19,38],[10,47],[-7,49]], null);
      line(g, c.rim, 1.6, [18,1], [20,-10], [26,-6]);
      for (let i = 0; i < 3; i++) line(g, c.metal, 1.3, [22+i*2,11+i*3], [18+i,17+i*3]);
    } else {
      shape(g, c.metal, [[-12,-19],[8,-23],[26,-12],[27,1],[15,16],[6,9],[-7,19],[-25,4]]);
      shape(g, c.light, [[-14,-17],[7,-20],[21,-12],[8,-10],[3,-1],[-8,-7],[-20,1]], null);
      shape(g, c.mid, [[-9,11],[6,3],[19,-2],[13,15],[6,17],[-1,25],[-15,29]], null);
      line(g, c.rim, 2, [-17,7], [-2,21], [13,12]);
      ellipse(g, c.dark, 8, -5, 7, 7);
      shape(g, c.light, [[7,-9],[9,-7],[13,-6],[12,-3],[9,-1],[6,-1],[4,-3],[4,-5],[7,-3],[10,-4],[10,-6],[8,-7]], null);
      for (let i = 0; i < 3; i++) {
        const y0 = 26 + i * 7;
        shape(g, i % 2 ? c.mid : c.cloth, [[-11+i*2,y0],[14,y0-4],[18,y0+1],[10,y0+5],[-14+i,y0+8]], c.shadow, 1.1);
        line(g, c.metal, 1.2, [-8+i*2,y0+1], [11,y0-2]);
      }
    }
    shape(g, c.shadow, [[dx-23,dy-4],[dx+20,dy-7],[dx+24,dy+3],[dx+20,dy+12],[dx-23,dy+14],[dx-27,dy+5]], ink, 2.5);
    line(g, c.metal, 2, [dx-22,dy-1], [dx+19,dy-4]);
    shape(g, c.rim, [[dx+1,dy-7],[dx+10,dy-7],[dx+15,dy],[dx+9,dy+8],[dx+1,dy+8],[dx-4,dy]], ink, 2);
    shape(g, c.dark, [[dx+2,dy-3],[dx+9,dy-3],[dx+11,dy+1],[dx+7,dy+5],[dx+3,dy+5],[dx+1,dy+1]], null);
    if (pyra) {
      shape(g, c.mid, [[dx-15,dy+9],[dx-2,dy+10],[dx-4,dy+22],[dx-11,dy+32],[dx-26,dy+37],[dx-21,dy+24]]);
      line(g, c.rim, 1.3, [dx-15,dy+14], [dx-15,dy+24], [dx-21,dy+30]);
    } else {
      shape(g, c.cloth, [[dx-20,dy+7],[dx-2,dy+8],[dx+1,dy+31],[dx-7,dy+44],[dx-23,dy+50],[dx-29,dy+42],[dx-22,dy+26]]);
      line(g, c.metal, 2, [dx-19,dy+13], [dx-21,dy+27], [dx-26,dy+42], [dx-22,dy+45], [dx-8,dy+39]);
    }
    g.restore();
  }

  function drawPyraFace(g, c) {
    shape(g, c.hair, [[-21,2],[-25,-10],[-27,-21],[-19,-16],[-15,-30],[-9,-23],[5,-34],[7,-24],[19,-29],[18,-17],[27,-14],[23,-4],[19,7],[-10,13]]);
    shape(g, c.mid, [[-23,-17],[-16,-11],[-11,-24],[-7,-17],[4,-28],[3,-17],[15,-24],[11,-12],[-1,-8],[-12,-9]], null);
    line(g, c.rim, 1.65, [-13,-16], [-8,-14], [1,-22]);
    shape(g, c.skin, [[-15,-8],[1,-13],[17,-11],[22,-5],[22,2],[27,6],[23,9],[23,17],[14,24],[1,23],[-10,15],[-16,3]]);
    shape(g, c.face, [[3,-9],[15,-9],[21,-5],[19,3],[24,6],[17,9],[11,8],[13,2]], null);
    shape(g, c.dark, [[-16,1],[-8,-3],[-5,7],[13,10],[22,8],[23,16],[15,24],[2,23],[-11,15]]);
    shape(g, c.metal, [[-6,6],[8,11],[19,11],[21,15],[12,20],[1,18]], null);
    line(g, c.rim, 1.7, [-5,8], [8,13], [19,13]);
    line(g, ink, 2.8, [5,-3], [17,-1]);
    line(g, c.light, 1.7, [9,1], [16,2]);
    shape(g, c.mid, [[-22,-12],[-11,-12],[-2,-9],[-3,-4],[-20,-5],[-25,-8]], ink, 2);
    ellipse(g, c.rim, -15, -7, 2.5, 2.1);
  }

  function drawMarinFace(g, c, time) {
    const wind = Math.sin(time * 0.11) * 4;
    shape(g, c.hair, [[-15,-13],[-30,-9],[-36,3],[-49,7+wind],[-65,4+wind],[-55,13+wind],[-65,20+wind],[-45,20+wind],[-33,15],[-23,5],[-12,1]], ink, 3);
    line(g, c.light, 2, [-22,-7], [-31,1], [-40,11], [-57,13+wind]);
    shape(g, c.skin, [[-18,-4],[-14,-16],[0,-21],[14,-17],[21,-8],[20,0],[25,6],[19,9],[19,15],[12,22],[0,23],[-11,15],[-18,7]], ink, 3);
    shape(g, c.face, [[0,-17],[13,-15],[19,-9],[17,0],[23,6],[16,8],[17,14],[9,19],[5,17],[8,9],[4,0]], null);
    shape(g, c.hair, [[-22,4],[-24,-8],[-19,-21],[-7,-28],[10,-26],[21,-17],[24,-3],[17,-10],[7,-16],[1,-6],[-7,-1],[-8,10],[-14,15],[-15,4]], ink, 3);
    shape(g, c.light, [[-19,-12],[-14,-20],[-6,-25],[8,-23],[17,-17],[8,-19],[0,-16],[-5,-9],[-12,-6]], null);
    line(g, c.dark, 1.5, [-13,-7], [-5,-14], [1,-16]);
    line(g, ink, 2.6, [8,-3], [17,-2]);
    line(g, c.metal, 1.7, [10,0], [15,0]);
    line(g, c.skinShadow, 1.6, [11,13], [17,12]);
    ellipse(g, c.rim, -9, 12, 3.2, 3.2);
    line(g, c.metal, 1.8, [-9,14], [-11,22]);
  }

  function paintFighter(g, f, frame) {
    const c = palettes[f.id] ?? palettes.pyra;
    const pyra = f.id !== 'marin';
    const p = combatPose(f, frame);
    const kick = f.pose === 'strong' && f.phase > 0.18 && f.phase < 0.82;
    const drawBlade = !pyra && f.pose === 'special';
    drawTrails(g, p, c, pyra, frame);
    if (!pyra && !drawBlade) drawSword(g, p.chest[0] - 39, p.chest[1] - 19, 1.065, c, false);
    drawLeg(g, p.farLeg, c, pyra, true, false);
    drawLeg(g, p.leg, c, pyra, false, kick);
    drawArm(g, p.farArm, c, pyra, true);
    drawTorso(g, p, c, pyra);
    g.save();
    g.translate(...p.head);
    g.rotate(p.tilt);
    if (pyra) drawPyraFace(g, c);
    else drawMarinFace(g, c, frame);
    g.restore();
    if (drawBlade) {
      const phase = f.phase ?? 0;
      const sweep = Math.max(0, Math.min(1, (phase - 0.28) * 4.5));
      drawSword(g, p.arm[2][0] + 13, p.arm[2][1] + 9, -1.48 + sweep * 1.65, c, true);
    }
    drawArm(g, p.arm, c, pyra, false);
  }

  function drawFighter(g, f, visualFrame = 0) {
    const scale = f.scale ?? 1;
    const pose = f.pose ?? 'idle';
    const frame = Number.isFinite(visualFrame) ? visualFrame : (f.frame ?? 0);
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.translate(f.x, f.y);
    g.scale((f.face ?? 1) * scale, scale);
    if (pose === 'down') {
      const fall = Math.min(1, (f.phase ?? 1) * 1.5);
      const rotation = -(0.23 + fall * 1.32);
      g.translate(fall * 48, -Math.sin(fall * 1.3) * 41);
      g.rotate(rotation);
    }
    if (pose === 'walk') g.translate(0, -Math.abs(Math.sin(frame * 0.24)) * 5);
    paintFighter(g, f, frame);
    g.restore();
  }

  Object.assign(globalThis.Ember ??= {}, { drawFighter });
})();
