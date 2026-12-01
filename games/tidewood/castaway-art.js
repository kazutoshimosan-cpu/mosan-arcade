(() => {
  'use strict';

  const Tidewood = globalThis.Tidewood ??= {};
  const TAU = Math.PI * 2;

  function ink(ctx, points, fill, stroke = '#172b29', width = 1.6) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function oval(ctx, x, y, rx, ry, fill, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function line(ctx, points, color, width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function drawCastaway(ctx, player, time, title = false) {
    const { x, y, dx, dy, swing, hit, torch } = player;
    const face = dx < -0.02 ? -1 : 1;
    const back = dy < -0.66;
    const pace = player.sprinting ? 18 : 13;
    const step = player.moving ? Math.sin(time * pace) : Math.sin(time * 2) * 0.09;
    oval(ctx, x - 1, y + 1, 23, 8, '#101d227d', -.07);

    ctx.save();
    ctx.translate(x, y);
    if (title) ctx.scale(1.48, 1.48);
    ctx.scale(face, 1);
    ctx.translate(0, -Math.abs(step) * (player.moving ? 2.8 : 1));
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const farFoot = -8 - step * 5.1;
    const nearFoot = 7 + step * 5.1;
    ink(ctx, [[-14,-24],[-2,-22],[-3,-9],[farFoot+2,-4],[farFoot-7,-4],[-16,-13]], '#495559');
    ink(ctx, [[1,-22],[14,-24],[13,-12],[nearFoot+4,-1],[nearFoot-5,-1],[0,-10]], '#67757a');
    ink(ctx, [[farFoot-6,-7],[farFoot+2,-6],[farFoot+7,-4],[farFoot+7,-1],[farFoot-7,-1]], '#683d36');
    ink(ctx, [[nearFoot-4,-5],[nearFoot+5,-4],[nearFoot+10,-1],[nearFoot+9,2],[nearFoot-6,2]], '#825141');
    line(ctx, [[nearFoot-3,-1],[nearFoot+6,0]], '#bc8059', 1.3);

    ink(ctx, [[-13,-42],[-22,-39],[-25,-23],[-15,-19],[-10,-29],[-10,-38]], '#4d392f');
    ink(ctx, [[-19,-38],[-23,-36],[-23,-27],[-15,-26],[-15,-35]], '#977251', null);
    ink(ctx, [[-13,-45],[-20,-48],[-24,-43],[-22,-39],[-12,-38],[-9,-43]], '#e2bc84');
    line(ctx, [[-17,-46],[-14,-42],[-15,-39]], '#9d6f46', 1.4);

    ink(ctx, [[-11,-44],[6,-47],[13,-43],[17,-36],[15,-23],[8,-19],[-13,-21],[-16,-30]], '#ac6b47');
    ink(ctx, [[-11,-41],[5,-43],[4,-33],[-1,-22],[-11,-23],[-13,-29]], '#ce8b54', null);
    ink(ctx, [[8,-44],[15,-42],[18,-34],[14,-24],[6,-24],[9,-34]], '#7b4738', null);
    line(ctx, [[-11,-24],[0,-22],[11,-24]], '#efac64', 1.35);
    if (back) {
      ink(ctx, [[-12,-42],[7,-43],[11,-29],[6,-25],[-9,-25],[-14,-32]], '#745438');
      line(ctx, [[-8,-35],[7,-36],[9,-31]], '#b38458', 1.7);
    } else {
      line(ctx, [[-7,-42],[-6,-35],[-1,-27]], '#513c32', 2.5);
      line(ctx, [[1,-43],[3,-35],[3,-27]], '#f0aa64', 1.2);
    }

    ink(ctx, [[-8,-49],[9,-50],[14,-44],[10,-39],[-3,-39],[-10,-43]], '#f0d29b');
    ink(ctx, [[-5,-43],[-11,-34],[-16,-37],[-12,-45]], '#e4bb78');
    line(ctx, [[-4,-43],[7,-44]], '#ac7453', 1.1);
    ink(ctx, [[-9,-59],[-4,-64],[8,-63],[13,-58],[13,-53],[16,-51],[10,-49],[8,-46],[-3,-47],[-8,-51]], back ? '#463a34' : '#d19b6b');
    if (!back) {
      ink(ctx, [[-1,-57],[9,-58],[12,-54],[9,-50],[3,-49],[1,-51]], '#f1bf82', null);
      line(ctx, [[8,-55],[10,-55]], '#252c29', 1.8);
      line(ctx, [[-1,-50],[3,-48],[8,-49]], '#785245', 1.15);
    }
    ink(ctx, [[-12,-55],[-12,-62],[-8,-68],[-2,-70],[6,-68],[11,-64],[14,-58],[10,-55]], '#a84c3e');
    ink(ctx, [[-10,-62],[-6,-67],[-1,-68],[6,-66],[10,-62],[8,-60],[-8,-58]], '#cc6a50', null);
    line(ctx, [[-12,-57],[0,-59],[12,-59]], '#f0865e', 1.6);
    line(ctx, [[-8,-64],[-7,-61],[-7,-59]], '#e67b56', 1.1);

    const armX = player.moving ? -step * 3 : 0;
    const swingLift = swing > 0 ? Math.sin(swing / .32 * Math.PI) * 12 : 0;
    ink(ctx, [[9,-40],[15,-43],[18,-36],[18+armX+swingLift,-27-swingLift],[12+armX+swingLift,-25-swingLift],[9,-32]], '#bd7950');
    oval(ctx, 15 + armX + swingLift, -26 - swingLift, 4.7, 4, '#eac18b');
    const gripX = 16 + armX + swingLift;
    const gripY = -26 - swingLift;
    if (torch > 0) {
      line(ctx, [[gripX - 1, gripY + 7],[gripX + 7, gripY - 19]], '#53372b', 4.2);
      line(ctx, [[gripX + 1, gripY + 5],[gripX + 8, gripY - 18]], '#bf824d', 1.4);
      const flicker = Math.sin(time * 22) * 2.2;
      ink(ctx, [[gripX+3,gripY-19],[gripX+2,gripY-28],[gripX+8+flicker,gripY-34],[gripX+12,gripY-25],[gripX+11,gripY-20]], '#f68b4d', null);
      ink(ctx, [[gripX+6,gripY-20],[gripX+6,gripY-27],[gripX+8,gripY-29],[gripX+10,gripY-21]], '#ffeabc', null);
    } else {
      line(ctx, [[gripX - 5, gripY + 4],[gripX + 5, gripY - 5],[gripX + 18, gripY - 8]], '#322d26', 4.5);
      line(ctx, [[gripX - 4, gripY + 3],[gripX + 5, gripY - 5],[gripX + 18, gripY - 8]], '#9f784e', 1.5);
      line(ctx, [[gripX + 11, gripY - 7],[gripX + 14, gripY - 14]], '#8c6746', 2.3);
    }
    if (hit > 0) oval(ctx, 1, -36, 17, 26, `rgba(255,102,65,${hit * .7})`);
    ctx.restore();

    if (swing > 0) drawBranchSwing(ctx, player);
  }

  function drawBranchSwing(ctx, player) {
    const angle = Math.atan2(player.dy, player.dx);
    const t = player.swing / .32;
    ctx.save();
    ctx.translate(player.x, player.y - 19);
    ctx.rotate(angle);
    ctx.scale(1, .76);
    ctx.globalAlpha = Math.sin(t * Math.PI) * .9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 43, -1.32 + (1 - t) * .8, .44 + (1 - t) * .8);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f9c675';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 53, -.83 + (1 - t) * .8, .22 + (1 - t) * .8);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#fff0b4';
    ctx.stroke();
    ctx.restore();
  }

  function wolfPose(wolf) {
    return { direction: wolf.dx < 0 ? -1 : 1, gait: Math.sin(wolf.phase || 0), crouch: wolf.state === 'windup' ? 5 : 0 };
  }

  function drawWolf(ctx, wolf) {
    const { direction, gait, crouch } = wolfPose(wolf);
    oval(ctx, wolf.x, wolf.y + 2, 27, 6, '#090e21a1');
    ctx.save();
    ctx.translate(wolf.x, wolf.y + crouch);
    ctx.scale(direction, 1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const paw = gait * 4;
    const outline = wolf.state === 'windup' ? '#ca835b' : '#131d2a';
    ink(ctx, [[-17,-22],[-31,-23],[-43,-34],[-44,-31],[-36,-18],[-23,-13],[-16,-14]], '#333546', outline);
    ink(ctx, [[-20,-18],[-11,-18],[-10,-11],[-15-paw,-2],[-12-paw,0],[-20-paw,1],[-23-paw,-2]], '#363745', outline);
    ink(ctx, [[7,-21],[17,-20],[18,-11],[22+paw,-3],[26+paw,0],[18+paw,0],[12+paw,-6]], '#363745', outline);
    ink(ctx, [[-24,-19],[-20,-26],[-10,-27],[0,-25],[10,-32],[20,-32],[21,-19],[16,-14],[5,-12],[-7,-14],[-16,-12],[-22,-15]], '#4a4957', outline);
    ink(ctx, [[-18,-24],[-8,-25],[1,-23],[13,-29],[17,-25],[8,-21],[-5,-20],[-17,-21]], '#666477', null);
    ink(ctx, [[-17,-18],[-9,-17],[-10,-10],[-9+paw,-3],[-4+paw,1],[-14+paw,2],[-17+paw,-3]], '#51515f', outline);
    ink(ctx, [[12,-20],[20,-21],[20,-12],[17-paw,-3],[22-paw,1],[13-paw,3],[12-paw,-1]], '#535360', outline);
    const muzzle = wolf.state === 'lunge' ? 5 : 0;
    ink(ctx, [[12,-28],[15,-38],[15,-46],[24,-39],[26,-41],[29,-34],[33,-31],[39+muzzle,-28],[42+muzzle,-24],[36+muzzle,-21],[26,-21],[22,-17],[17,-19]], '#545268', outline);
    ink(ctx, [[17,-42],[17,-35],[21,-37]], '#a07877', null);
    ink(ctx, [[27,-28],[38+muzzle,-26],[37+muzzle,-23],[28,-23],[24,-25]], '#746477', null);
    ink(ctx, [[38+muzzle,-28],[43+muzzle,-27],[43+muzzle,-24],[39+muzzle,-23]], '#141d25', null);
    if (wolf.state === 'lunge') ink(ctx, [[28,-24],[33,-23],[31,-20]], '#ffe1b1', null);
    ctx.restore();
  }

  function drawWolfEyes(ctx, wolf, night, litByFire) {
    const { direction, crouch } = wolfPose(wolf);
    const x = wolf.x + direction * 27;
    const y = wolf.y - 32 + crouch;
    ctx.save();
    if (litByFire && night) {
      ctx.save();
      ctx.translate(wolf.x, wolf.y + crouch);
      ctx.scale(direction, 1);
      line(ctx, [[-42,-33],[-32,-24],[-24,-22],[-20,-26],[-9,-27],[0,-25],[11,-32],[15,-34],[15,-45],[24,-39],[26,-41],[30,-34],[34,-30],[41,-26]], '#a9a4a385', 1.4);
      ctx.restore();
    }
    ctx.shadowBlur = night ? 8 : 2;
    ctx.shadowColor = '#ff9049';
    oval(ctx, x, y, 2.8, 1.65, '#ffc871', direction * .13);
    oval(ctx, x + direction * .8, y, .95, .9, '#fff1b0');
    ctx.restore();
  }

  function drawItem(ctx, type) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (type === 'wood') {
      for (const [x, y] of [[9,20],[15,11],[17,24]]) {
        ink(ctx, [[x-4,y-2],[x+10,y-9],[x+15,y-6],[x+16,y-2],[x+2,y+6],[x-3,y+3]], '#9f714e');
        line(ctx, [[x+1,y-2],[x+11,y-7]], '#d6a373', 1.35);
        oval(ctx, x, y+1, 3.8, 4.6, '#e4af70', -.4);
        oval(ctx, x, y+1, 1.6, 2.2, '#a56c49', -.4);
      }
    } else if (type === 'stone') {
      ink(ctx, [[3,26],[8,21],[17,20],[19,30],[12,33],[5,31]], '#899e95');
      ink(ctx, [[11,23],[15,11],[23,8],[33,13],[35,24],[27,31],[18,30]], '#869b98');
      ink(ctx, [[15,15],[23,11],[31,16],[24,18],[16,23]], '#c5cdc0', null);
      ink(ctx, [[25,19],[33,16],[34,24],[27,29]], '#5e7376', null);
    } else {
      ink(ctx, [[17,17],[12,9],[15,5],[24,10],[25,15],[30,9],[35,10],[31,16],[21,21]], '#7da365');
      for (const [x,y] of [[12,22],[25,19],[20,29],[29,27]]) {
        oval(ctx, x, y, 6.4, 6.4, '#513c58');
        oval(ctx, x, y-1, 5.2, 5.2, '#bd6871');
        oval(ctx, x-2, y-3, 1.7, 1.2, '#f6b89d');
      }
    }
  }

  Tidewood.drawCastaway = drawCastaway;
  Tidewood.drawWolf = drawWolf;
  Tidewood.drawWolfEyes = drawWolfEyes;
  Tidewood.drawItem = drawItem;
})();
