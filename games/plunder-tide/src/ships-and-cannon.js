(function () {
  'use strict';

  const TAU = 2 * Math.PI;
  const linen = { light: '#ffefbd', shade: '#aa9267', seam: '#735d42', stripe: '#b26543' };
  const navy = { light: '#d1e4e2', shade: '#74979f', seam: '#405969', stripe: '#627b84' };

  function line(c, ax, ay, bx, by, color, width) {
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by);
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }

  function ellipse(c, x, y, rx, ry, angle, fill) {
    c.beginPath(); c.ellipse(x, y, rx, ry, angle, 0, TAU);
    c.fillStyle = fill; c.fill();
  }

  function shape(c, draw, fill, stroke, width = 1) {
    c.beginPath(); draw(c); c.closePath(); c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }

  function hullPath(c, narrow) {
    c.moveTo(48,0); c.quadraticCurveTo(31,-15,9,-19);
    c.bezierCurveTo(-11,-23,-35,-19,-44,-13);
    c.quadraticCurveTo(-49,-9,-48,-2); c.quadraticCurveTo(-51,10,-44,14);
    c.bezierCurveTo(-28,22,-14,23,7,20); c.quadraticCurveTo(28,16,48,0);
    if (narrow) c.quadraticCurveTo(45,-1,48,0);
  }

  function wakeRibbons(c, ship, time) {
    if (ship.sink > 0 || Math.abs(ship.speed) < 3) return;
    const thrust = Math.min(1.75, Math.max(.34, Math.abs(ship.speed) / 95));
    const width = 20 * (ship.visualScale || (ship.enemy ? .83 : 1));
    const length = 110 + thrust * 51;
    c.save(); c.translate(ship.x, ship.y); c.rotate(ship.heading);
    const wake = c.createLinearGradient(15, 0, -length, 0);
    wake.addColorStop(0, '#0e424f00'); wake.addColorStop(.23, '#c5eed42d');
    wake.addColorStop(.55, '#7dcfc421'); wake.addColorStop(1, '#48b2b100');
    shape(c, p => {
      p.moveTo(31, 0); p.bezierCurveTo(-13, -width*1.61, -96, -width*1.17, -length, -width*.48);
      p.bezierCurveTo(-179, width*.33, -90, width*1.62, 24, width*.66);
    }, wake);
    for (const side of [-1, 1]) {
      for (let n = 0; n < 5; n++) {
        c.beginPath(); c.moveTo(36 - n*12, side*(4+n*4.3));
        c.bezierCurveTo(0, side*(width*1.06+n*2), -51, side*(width*1.52+n*1.1), -92-n*4, side*(width*(.76+n*.18)));
        c.strokeStyle = ['#d6f7db75','#b5ead56e','#c1f6df46','#7de0d049','#83dac947'][n];
        c.lineWidth = n < 2 ? 1.1 : .66; c.stroke();
      }
    }
    let index = 0;
    for (let n = 0; n < 95; n++) {
      const sin = Math.sin(n * 31.132 + (ship.id?.length || 0) * 13.74);
      const boom = (time * (.36 + Math.abs(sin) * .27) + n * .013117) % 1;
      const x = 24 - length * boom;
      const y = sin * width * (.39 + 1.4 * Math.sin(boom*2.2)) + Math.cos(n * 13) * 4;
      c.globalAlpha = (1-boom) ** 1.5 * ((n % 3 === 0) ? .82 : .35);
      ellipse(c, x, y, .6 + (index++ % 6) * .46, .41 + (n % 5) * .12, sin * .15, '#c0eada');
    }
    c.restore();
  }

  function carveHull(c, ship) {
    const wood = c.createLinearGradient(0,-22,0,23);
    wood.addColorStop(0, ship.enemy ? '#91856b' : '#cf9d56');
    wood.addColorStop(.38, ship.enemy ? '#67706a' : '#ab7844');
    wood.addColorStop(.9, ship.enemy ? '#404c4f' : '#78553d');
    c.save(); c.translate(1,4); c.scale(1.038,1.09);
    shape(c, p => hullPath(p, ship.enemy), '#1b2929', '#11333b', 3.5);
    c.restore();
    shape(c, p => hullPath(p, ship.enemy), wood, ship.enemy ? '#293942' : '#392d27', 4.2);
    c.save(); c.beginPath(); hullPath(c,ship.enemy); c.closePath(); c.clip();
    for (let y = -18, i = 0; y <= 21; y += 3.4, i++) {
      line(c, -48, y, 46, y, i % 3 === 0 ? '#543a2e92' : '#55362955', .84);
      line(c, -46, y+1.15, 48, y+1.15, '#ffd39444', .6);
      for (let a = -38 + (i % 3) * 7; a < 43; a += 23) line(c, a, y, a+.3, y+3.8, '#583f345a', .7);
    }
    c.strokeStyle = ship.enemy ? '#99ab9e' : '#e7b56e'; c.lineWidth = 3.7;
    c.beginPath(); hullPath(c,ship.enemy); c.closePath(); c.stroke();
    c.restore();
    line(c, 26, 0, 63, 0, '#2f2b28', 3.3); line(c, 28, -1.2, 65, -1.2, '#e3b070', 1.5);
    line(c, 39, -6, 58, 0, '#e9c28fba', .73); line(c, 40, 6, 58, 0, '#ad815b', .72);
    if (!ship.enemy) ellipse(c, 48, 0, 3.3, 2.4, 0, '#eec982');
  }

  function deckworks(c, ship) {
    shape(c, p => {
      p.moveTo(-45,-12); p.lineTo(-29,-11); p.lineTo(-23,-7); p.lineTo(-23,9);
      p.lineTo(-29,14); p.lineTo(-45,13); p.quadraticCurveTo(-51,0,-45,-12);
    }, ship.enemy ? '#46585b' : '#79513a', '#4e372b', 1.5);
    line(c, -44,-11,-28,-10, '#f8bc76', .9);
    line(c, -44,13,-27,11,'#c99054', .85);
    for (let x = -44; x < -22; x += 3) line(c,x,-10,x,12,'#f7d6975c',.5);
    ellipse(c, -37.5, .8, 4.3, 4.3, 0, '#3d2d28');
    c.beginPath(); c.arc(-37.5, .8, 3.1, 0, TAU); c.strokeStyle='#dcb071'; c.lineWidth=.8; c.stroke();
    for (let a = 0; a < TAU; a += TAU / 6) line(c, -37.5,.8,-37.5+Math.cos(a)*4.4,.8+Math.sin(a)*4.4,'#dab37f',.64);
    if (!ship.enemy) {
      c.fillStyle = '#382a22'; c.fillRect(-19,-6,12,12);
      c.strokeStyle = '#ce9c57'; c.lineWidth = 1; c.strokeRect(-18,-5,10,10);
      for (let x = -16.5; x < -7.5; x += 2.6) line(c,x,-5,x,5,'#dbad71ad',.65);
      for (let y = -3.5; y < 6; y += 2.6) line(c,-18,y,-8,y,'#dbad71ad',.65);
    }
    ellipse(c, 24,0,3.4,3.4,0,'#372d23');
    ellipse(c, 23.5,-1,2.6,2.2,0,'#bd8a54');
    for (const side of [-1,1]) {
      for (const p of (ship.enemy ? [-12,2] : [-21,-8,6,16])) {
        c.fillStyle = '#462e27'; c.fillRect(p-2,side*15-3,4.3,6);
        line(c,p,side*13,p+.8,side*21,'#213135',3.5);
        line(c,p+.3,side*13,p+1.1,side*21,ship.enemy ? '#879f99' : '#a29173',1.15);
        ellipse(c,p+1,side*21,1.8,.95,0,'#282d29');
      }
    }
  }

  function sail(c, x, span, depth, cloth, time, emblem) {
    const curve = 1.25 * Math.sin(time * 1.8 + x);
    const fabric = c.createLinearGradient(x-4,-span,x+depth*.78,span*.68);
    fabric.addColorStop(0, cloth.light); fabric.addColorStop(.46, cloth.light);
    fabric.addColorStop(.83, cloth.shade); fabric.addColorStop(1, cloth.shade);
    c.save(); c.translate(4,4);
    shape(c, p => {
      p.moveTo(x,-span); p.quadraticCurveTo(x+6,0,x,span);
      p.bezierCurveTo(x+depth-3,span+2, x+depth+8,-span*.36, x+depth*.83,-span);
    }, '#212c2c55');
    c.restore();
    shape(c, p => {
      p.moveTo(x,-span); p.quadraticCurveTo(x+6,0,x,span);
      p.bezierCurveTo(x+depth-3,span+curve, x+depth+8,-span*.36, x+depth*.83,-span);
    }, fabric, cloth.seam, .9);
    for (let d = -.72; d <= .81; d += .36) {
      c.beginPath(); c.moveTo(x+3.1*(1-d*d), span*d);
      c.quadraticCurveTo(x+depth*.54, span*d+3.2, x+depth*(1.02+.19*(1-d*d)), span*d+curve*.46);
      c.strokeStyle = cloth.seam + '43'; c.lineWidth=.63; c.stroke();
    }
    line(c,x-.6,-span-1.7,x-.6,span+1.4,cloth.seam,1.65);
    line(c,x-1.3,-span-1.8,x-1.3,span+1.3,'#f4d69a',.56);
    if (emblem) {
      c.save(); c.translate(x+depth*.63, 0); c.rotate(.02);
      shape(c, p => { p.moveTo(-4,0); p.lineTo(0,-9); p.lineTo(4,0); p.lineTo(0,9); }, cloth.stripe);
      line(c,-5,-1,5,-1,cloth.stripe,1.2);
      ellipse(c,0,0,1,1,0,cloth.light);
      c.restore();
    }
    line(c,x-2,0,x+1.4,0,'#9a6b47',1.2);
    ellipse(c,x,0,1.9,1.7,0,'#eee1a6');
  }

  function ensign(c, x, y, enemy, time) {
    c.save(); c.translate(x,y);
    const flag = Math.sin(time * 4.71 + x) * 1.65;
    line(c,0,11,0,-3,'#553d2e',1.95); line(c,-.5,9,-.5,-3,'#dec48b',.75);
    shape(c, p => {
      p.moveTo(0,-3); p.quadraticCurveTo(-11,-7+flag,-25,-2+flag);
      p.lineTo(-22,7+flag); p.quadraticCurveTo(-9,3.5,0,6);
    }, enemy ? '#a33e39' : '#252b2a', enemy ? '#e0a888' : '#d5ad78', .62);
    if (enemy) {
      line(c,-18,1+flag,-5,1,'#e7d7af',1.5); line(c,-10,-4,-10,5,'#f1e4b4',1.45);
    } else {
      ellipse(c,-10,0,3.55,2.9,0,'#fcdb9c');
      c.fillStyle = '#fcdb9c'; c.fillRect(-11.65,.5,3.3,2.7);
      ellipse(c,-11.5,0,.62,.75,0,'#413a31'); ellipse(c,-8.7,0,.62,.75,0,'#413a31');
      line(c,-14.3,-2.8,-5.7,3,'#e8ca93',.58); line(c,-14.3,3,-5.7,-2.8,'#e8ca93',.58);
    }
    c.restore();
  }

  function drawShip(c, ship, time) {
    const sinking = Math.min(1, (ship.sink || 0) / 2.2);
    const growth = ship.visualScale || (ship.enemy ? .83 : 1);
    c.save(); c.translate(ship.x, ship.y);
    const bob = .55 * Math.sin(time * 2.7 + ship.x * .1);
    c.rotate(ship.heading + sinking*.66);
    c.scale(growth, growth * (ship.enemy ? .77 : 1));
    c.globalAlpha *= 1 - sinking*.9;
    ellipse(c, 5, 11, 60, 21, 0, '#01253152');
    ellipse(c, 4, 6, 50, 24, -.02, '#092f387c');
    c.translate(0,bob);
    carveHull(c, ship); deckworks(c, ship);
    const cloth = ship.enemy ? navy : linen;
    const sails = 0.58 + .21 * (ship.sail ?? 2);
    for (const side of [-1,1]) {
      line(c,-38,side*10,-12,side*19,'#4f3c2c',.87);
      line(c,-12,side*19,19,side*12,'#4a4236a8',.95);
      line(c,19,side*12,49,0,'#f3d28a91',.63);
    }
    if (ship.sail === 0) {
      line(c,-12,-17,-12,17,cloth.light,3.6); line(c,13,-12,13,12,cloth.light,3.2);
    } else if (ship.enemy) {
      sail(c,-10,23*sails,16,cloth,time,true); sail(c,14,16*sails,13,cloth,time,false);
    } else {
      sail(c,-29,15*sails,9,cloth,time,false);
      sail(c,-9,27*sails,15,cloth,time,true);
      sail(c,17,21*sails,14,cloth,time,false);
    }
    line(c,29,-3,46,0,'#6d50358f',.85);
    if (ship.sail !== 0) shape(c,p=>{
      p.moveTo(31,-5); p.quadraticCurveTo(37,0,50,0); p.quadraticCurveTo(36,6,31,7);
    },cloth.light,cloth.seam,.62);
    ensign(c, -32, -17, ship.enemy, time);
    c.restore();
  }

  function shotHeight(shot, t) {
    if (shot.arc) return Math.sin(Math.PI * t) * shot.arc;
    const progress = Math.min(.999, Math.max(.001, shot.age / shot.life));
    const peak = shot.z / Math.max(.05, Math.sin(Math.PI * progress));
    return Math.sin(Math.PI * t) * peak;
  }

  function drawCannonArc(c, shot) {
    if (shot.age >= shot.life) return;
    const ago = Math.max(0, Math.min(1, shot.age / shot.life));
    const dx = shot.x1 - shot.x0, dy = shot.y1 - shot.y0;
    c.save();
    c.beginPath(); c.moveTo(shot.x0, shot.y0); c.lineTo(shot.x1, shot.y1);
    c.strokeStyle = shot.enemy ? '#f5ab8d45' : '#d5efba45'; c.lineWidth = 1;
    c.setLineDash([3, 7]); c.stroke(); c.setLineDash([]);
    const trail = c.createLinearGradient(shot.x0,shot.y0,shot.x,shot.y-shot.z);
    trail.addColorStop(0, shot.enemy ? '#fbb17823' : '#ffd58b2d');
    trail.addColorStop(.27, shot.enemy ? '#e796674d' : '#f4c57567');
    trail.addColorStop(1, shot.enemy ? '#f4a877bd' : '#f9da8cbf');
    c.beginPath();
    for (let i = 0; i <= 12; i++) {
      const t = ago + (1 - ago) * i / 12;
      const x = shot.x0 + dx*t, y = shot.y0 + dy*t - shotHeight(shot,t);
      if (i === 0) c.moveTo(x,y); else c.lineTo(x,y);
    }
    c.strokeStyle = shot.enemy ? '#f8a98249' : '#ffda8c51';
    c.lineWidth = .83; c.setLineDash([2,5]); c.stroke(); c.setLineDash([]);
    c.beginPath();
    for (let i = 0; i <= 16; i++) {
      const t = (.14 + .86 * i / 16) * ago;
      const x = shot.x0 + dx*t, y = shot.y0 + dy*t - shotHeight(shot,t);
      if (i === 0) c.moveTo(x,y); else c.lineTo(x,y);
    }
    c.strokeStyle = trail; c.lineWidth = 2.65; c.stroke();
    c.strokeStyle = shot.enemy ? '#ffce91b8' : '#ffe4aebd'; c.lineWidth = .77; c.stroke();
    const spark = c.createRadialGradient(shot.x,shot.y-shot.z,1,shot.x,shot.y-shot.z,11);
    spark.addColorStop(0,'#ffd17dda'); spark.addColorStop(.5,'#ffb46265'); spark.addColorStop(1,'#ffa04300');
    ellipse(c,shot.x,shot.y-shot.z,11,11,0,spark);
    ellipse(c,shot.x,shot.y,4.7,2.6,0,'#18383a58');
    ellipse(c,shot.x,shot.y-shot.z,3.4,3.4,0,'#333831');
    ellipse(c,shot.x-.65,shot.y-shot.z-.86,.98,.82,0,'#fff3b9');
    c.restore();
  }

  function wake(c, effect, progress) {
    c.translate(effect.x,effect.y); c.rotate(effect.heading || 0);
    const s = 6 + progress*19;
    c.beginPath(); c.moveTo(2,-s); c.quadraticCurveTo(-s*.8,0,2,s);
    c.strokeStyle='#b6ddbf'; c.lineWidth=.8; c.stroke();
  }

  function plume(c, effect, progress, kind) {
    const random = globalThis.TideTerrain.randomStream(effect.seed || effect.x);
    const smoke = kind === 'muzzle' || kind === 'hit';
    const spread = smoke ? 24 : 20;
    for (let i = 0; i < (smoke ? 16 : 11); i++) {
      const angle = random()*TAU;
      const movement = (random()*.65+.35)*spread*(.2+.91*progress);
      const x = effect.x + Math.cos(angle)*movement + Math.cos(effect.heading || 0)*progress*20;
      const y = effect.y + Math.sin(angle)*movement*.8 - progress*(smoke ? 13 : 21);
      const radius = (smoke ? 6.8 : 2.75) * (.38 + random()) * (.66 + progress);
      const shade = smoke ? (i % 3 === 0 ? '#f3ce9d' : '#dbe3cf') : (i % 3 === 0 ? '#9ee0dc' : '#e5f2d1');
      ellipse(c,x,y,radius,radius*.82,angle,shade);
    }
    if (smoke && progress < .62) {
      c.globalAlpha *= (1-progress)**1.3;
      const size = Math.max(1, (1-progress) * 22);
      const flash = c.createRadialGradient(effect.x,effect.y,1,effect.x,effect.y,size);
      flash.addColorStop(0,'#fff9bb'); flash.addColorStop(.32,'#fcd172d7'); flash.addColorStop(1,'#f2b15500');
      ellipse(c,effect.x,effect.y,size,size,0,flash);
      for (let i = 0; i < 9; i++) {
        const a = random()*TAU, len = 6 + random()*22;
        line(c,effect.x+Math.cos(a)*len*.48,effect.y+Math.sin(a)*len*.48,effect.x+Math.cos(a)*len,effect.y+Math.sin(a)*len,'#ffdf86',.75);
      }
    }
  }

  function drawEffect(c, effect) {
    const progress = Math.max(0, Math.min(1, effect.age / effect.life));
    c.save();
    c.globalAlpha *= (1-progress) ** (effect.kind === 'muzzle' || effect.kind === 'hit' ? 1.35 : .88);
    switch (effect.kind) {
      case 'wake': c.globalAlpha *= .32; wake(c,effect,progress); break;
      case 'muzzle': case 'hit': plume(c,effect,progress,effect.kind); break;
      case 'bubble': case 'splash': {
        c.beginPath(); c.ellipse(effect.x,effect.y,5+progress*34,4+progress*20,0,0,TAU);
        c.strokeStyle='#c9eee1'; c.lineWidth=1.2; c.stroke();
        c.beginPath(); c.ellipse(effect.x,effect.y,2+progress*21,1.6+progress*13,.1,0,TAU);
        c.strokeStyle='#dbf0ce'; c.lineWidth=.85; c.stroke();
        plume(c,effect,progress,'splash'); break;
      }
      case 'collect': {
        const random = globalThis.TideTerrain.randomStream(effect.seed || effect.x);
        for (let i = 0; i < 11; i++) {
          const angle = random()*TAU, radius = 10 + random()*42*progress;
          const x = effect.x+Math.cos(angle)*radius, y = effect.y - 5 + Math.sin(angle)*radius - progress*22;
          line(c,x-4,y,x+4,y,'#ffdf9d',1.25); line(c,x,y-4,x,y+4,'#fff4c0',.95);
        }
        break;
      }
    }
    c.restore();
  }

  function drawLoot(c, item, time) {
    const chest = item.kind === 'chest';
    const size = (chest ? 1.45 : 1) * (item.visualScale || 1);
    const phase = item.phase || 0;
    c.save(); c.translate(item.x, item.y + Math.sin(time*1.7 + phase)*2.5);
    const shine = c.createRadialGradient(0,0,4,0,0,31*size);
    shine.addColorStop(0,'#f3be4e61'); shine.addColorStop(.53,'#f1ca6a26'); shine.addColorStop(1,'#fae49200');
    ellipse(c,0,0,32*size,30*size,0,shine);
    if (chest) {
      const blink = (Math.sin(time*2.38 + phase)+1)/2;
      for (let n = 0; n < 6; n++) {
        const a = n*TAU/6 + phase;
        const x = Math.cos(a)*(18+n*1.65)*size, y = Math.sin(a)*(12+n*.74)*size;
        const len = (1 + (n % 3)) * blink;
        line(c,x-len,y,x+len,y,'#eed9a78a',.82); line(c,x,y-len,x,y+len,'#f9e1a193',.76);
      }
    }
    c.beginPath(); c.ellipse(0,4,14.5*size,9.3*size,.14,0,TAU); c.strokeStyle='#c6ecd143'; c.lineWidth=.88; c.stroke();
    c.scale(size,size); c.rotate(-.19 + .22 * Math.sin(phase+.5*time));
    if (chest) {
      shape(c, p=>{ p.moveTo(-11,-3); p.lineTo(11,-3); p.lineTo(11,7); p.lineTo(-11,7); }, '#71402e', '#211f20',1.45);
      shape(c, p=>{ p.moveTo(-11,-3); p.quadraticCurveTo(-12,-9,-5,-9); p.lineTo(6,-9); p.quadraticCurveTo(11,-9,11,-3); }, '#b47840', '#56382a',1.01);
      line(c,-10,-3,10,-3,'#efc377',1.55); line(c,-9,-7,9,-7,'#f9c674',.66);
      for (const x of [-7,6]) { line(c,x,-8,x,7,'#f1be64',1.75); line(c,x+1,-7,x+1,7,'#a56b39',.8); }
      c.fillStyle='#dfb65f'; c.fillRect(-2,-4,4.8,6);
      ellipse(c,.35,-.5,1,1.1,0,'#5a3c28');
      const sparkle = 1 + Math.sin(time * 2.8 + phase)*.45;
      line(c,8-5*sparkle,-8,8+5*sparkle,-8,'#fff1ab',.95); line(c,8,-8-6*sparkle,8,-8+6*sparkle,'#fff4b5',1.1);
    } else if (item.kind === 'barrel') {
      ellipse(c,0,2,8,9,0,'#4a3428'); ellipse(c,-.3,.5,7.5,8,0,'#976639');
      ellipse(c,-1,-5,6,2,0,'#c29055');
      for (const y of [-4,4]) line(c,-6,y,7,y,'#dfae62',1.28);
      line(c,-2,-6,-2,7,'#f0b87a7c',.68);
    } else {
      line(c,-10,3,8,-3,'#684b36',5); line(c,-10,2,7,-4,'#b98b56',2);
      line(c,-1,-.5,3,-5,'#978057',1.6);
    }
    c.restore();
  }

  globalThis.TideVessels = { drawShip, wakeRibbons, drawCannonArc, drawEffect, drawLoot };
})();
