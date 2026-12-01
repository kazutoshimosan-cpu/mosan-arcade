(function () {
  'use strict';

  const TAU = 2 * Math.PI;
  const REFERENCE_WIDTH = 1280;
  const REFERENCE_HEIGHT = 800;
  const WAVES_CELL = 214;
  const wavesCache = new Map();
  const circle = (c, x, y, radius) => { c.beginPath(); c.arc(x, y, radius, 0, TAU); };

  function paintedWaterTile() {
    const canvas = document.createElement('canvas');
    const side = 400;
    canvas.width = canvas.height = side;
    const c = canvas.getContext('2d');
    const data = c.createImageData(side, side);
    const random = globalThis.TideTerrain.randomStream(44119);
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const a = TAU * x / side, b = TAU * y / side;
        const sine = Math.sin(a + b + .55 * Math.sin(2*b)) + .52 * Math.cos(3*b - a - .54*Math.cos(3*a));
        const ridge = Math.sin(12*b + 5*a + 1.14 * Math.sin(3*a + 3*b) + .7 * Math.cos(8*a - 6*b));
        const current = .55*sine + .14*ridge**5;
        const pigment = Math.max(0, Math.min(1, .5+current*.67));
        const fleck = Math.sin(21*b-14*a+2*Math.sin(4*a+b)) * Math.cos(16*b+a);
        const pixel = (y * side + x) * 4;
        data.data[pixel] = 4 + 54*pigment;
        data.data[pixel + 1] = 30 + 132*pigment;
        data.data[pixel + 2] = 49 + 77*pigment;
        data.data[pixel + 3] = 22 + Math.abs(current) * 54 + Math.max(0,fleck)**5*10 + random()*13;
      }
    }
    c.putImageData(data, 0, 0);
    return canvas;
  }

  function wavesAt(column, row) {
    const key = `${column},${row}`;
    if (wavesCache.has(key)) return wavesCache.get(key);
    const random = globalThis.TideTerrain.randomStream((Math.imul(column, 93781) ^ Math.imul(row, 10939)) + 565291);
    const detail = Array.from({ length: 36 }, () => ({
      x: (column + random()) * WAVES_CELL, y: (row + random()) * WAVES_CELL,
      length: 6 + 40*random()**2, phase: TAU*random(), light: random(), curve: 2 + 15*random()**2
    }));
    for (let n = 0; n < 9; n++) detail.push({
      x: (column + random()) * WAVES_CELL, y: (row + random()) * WAVES_CELL,
      length: 33 + 70*random(), phase: TAU*random(), light: .15+random()*.34, curve: 10+15*random()
    });
    if (wavesCache.size >= 480) wavesCache.delete(wavesCache.keys().next().value);
    wavesCache.set(key, detail);
    return detail;
  }

  function drawWindSwell(c, view, time, storm) {
    const speed = storm ? 1.4 : 1;
    const xBound = Math.floor((view.minX - 90)/WAVES_CELL);
    const yBound = Math.floor((view.minY - 90)/WAVES_CELL);
    const patches = ['220,235,181','193,242,227','205,247,229'].map((hue,i) => ({
      hue, width: i === 2 ? 1.25 : .84, strokes: Array.from({length:5}, () => new Path2D())
    }));
    const shadows = new Path2D();
    for (let column = xBound; column <= (view.maxX + 90)/WAVES_CELL; column++) {
      for (let row = yBound; row <= (view.maxY + 90)/WAVES_CELL; row++) {
        for (const wave of wavesAt(column, row)) {
          const swell = Math.sin(time * .58 * speed + wave.phase);
          const x = wave.x + 9 * swell, y = wave.y + 3 * Math.cos(wave.phase + swell);
          const group = wave.light < .64 ? 0 : wave.light < .82 ? 1 : 2;
          const index = Math.min(4, Math.floor(5*(.5+.5*swell)*(wave.light+.12)));
          const path = patches[group].strokes[index];
          path.moveTo(x,y);
          path.bezierCurveTo(x+wave.length*.25,y-wave.curve*.5,x+wave.length*.63,y-wave.curve*.64,x+wave.length,y-wave.curve*.19);
          shadows.moveTo(x+2,y+2.8);
          shadows.quadraticCurveTo(x+wave.length*.55,y-wave.curve*.58+2.8,x+wave.length,y-wave.curve*.19+2.8);
          if (wave.light > .985) {
            c.fillStyle = `rgba(255,226,163,${.075+index*.048})`;
            c.fillRect(x+wave.length*.25,y-wave.curve*.22,2.2,.85);
          }
        }
      }
    }
    c.lineWidth = 1.33; c.strokeStyle = '#08364529'; c.stroke(shadows);
    for (const {hue,width,strokes} of patches) {
      c.lineWidth = width;
      for (let i = 0; i < strokes.length; i++) {
        c.strokeStyle = `rgba(${hue},${.027+i*.025})`;
        c.stroke(strokes[i]);
      }
    }
  }

  function chartWater(c, view) {
    const spacing = 188;
    c.save();
    c.beginPath();
    const left = Math.floor(view.minX / spacing) * spacing;
    const top = Math.floor(view.minY / spacing) * spacing;
    for (let x = left; x < view.maxX; x += spacing) {
      c.moveTo(x, top); c.lineTo(x, view.maxY);
    }
    for (let y = top; y < view.maxY; y += spacing) {
      c.moveTo(left, y); c.lineTo(view.maxX, y);
    }
    c.strokeStyle = '#9ac1a31a'; c.lineWidth = .72; c.setLineDash([2,5]); c.stroke(); c.setLineDash([]);
    c.beginPath();
    for (let x = left; x < view.maxX; x += spacing) {
      for (let y = top; y < view.maxY; y += spacing) {
        c.moveTo(x-4,y); c.lineTo(x+4,y); c.moveTo(x,y-4); c.lineTo(x,y+4);
      }
    }
    c.strokeStyle = '#b9c8a637'; c.lineWidth = .7; c.stroke();
    c.restore();
  }

  function drawBroadsideSector(c, ship, side, windup) {
    const vector = ship.heading + (side === 'left' ? -Math.PI/2 : Math.PI/2);
    const aimWidth = .30;
    const reach = TideWorld.RANGE;
    const wash = c.createRadialGradient(ship.x,ship.y,16,ship.x,ship.y,reach);
    wash.addColorStop(0,'#e5d59b00');
    wash.addColorStop(.43,windup ? '#e6884450' : '#e7d58923');
    wash.addColorStop(1,'#e5d59b00');
    c.save(); c.beginPath(); c.moveTo(ship.x,ship.y);
    c.arc(ship.x, ship.y, reach, vector-aimWidth,vector+aimWidth); c.closePath();
    c.fillStyle = wash; c.fill();
    c.setLineDash([3,7]); c.lineWidth=.95;
    c.strokeStyle = windup ? '#ffd68aaf' : '#efdfa671'; c.stroke();
    c.beginPath(); c.arc(ship.x, ship.y, reach*.62, vector-aimWidth,vector+aimWidth);
    c.stroke(); c.setLineDash([]);
    const x = ship.x+Math.cos(vector)*reach*.88, y = ship.y+Math.sin(vector)*reach*.88;
    circle(c,x,y,3.8); c.stroke(); c.restore();
  }

  function drawHarborLimits(c, state, time) {
    const { player, port, dock } = state;
    const distance = Math.hypot(player.x-port.x,player.y-port.y);
    if (distance > 420) return;
    const berth = TideWorld.PORT_RADIUS;
    c.save(); c.globalAlpha = Math.min(1, (420-distance)/150);
    c.beginPath(); c.arc(port.x,port.y,berth,port.angle-1.5,port.angle+1.5);
    c.strokeStyle = dock.inside ? '#f4da916d' : '#f4da9147';
    c.setLineDash([3,7]); c.lineWidth=.9; c.stroke(); c.setLineDash([]);
    for (const turn of [-1.39, 0, 1.39]) {
      const angle = port.angle+turn;
      const x = port.x+Math.cos(angle)*berth, y = port.y+Math.sin(angle)*berth;
      const pulse = (Math.sin(time*2.6+turn)+1)/2;
      circle(c,x,y,4+pulse*3); c.strokeStyle = '#f6dc8c66'; c.lineWidth = .75; c.stroke();
      circle(c,x,y,1.65); c.fillStyle = '#e8c185a4'; c.fill();
    }
    c.restore();
  }

  function overcast(c, width, height, intensity, time, reduceMotion) {
    const cloud = c.createRadialGradient(width*.55,height*.43,height*.1,width*.47,height*.42,height*.8);
    cloud.addColorStop(0,'#56748225'); cloud.addColorStop(1,'#0a192dca');
    c.save(); c.globalAlpha = .68*intensity;
    c.fillStyle = cloud; c.fillRect(0,0,width,height);
    const flashAge = (time + 2.71) % 7.72;
    if (!reduceMotion && flashAge < .21) {
      c.fillStyle = `rgba(222,231,214,${.29*(1-flashAge/.21)})`; c.fillRect(0,0,width,height);
    }
    c.globalAlpha = intensity;
    const wet = globalThis.TideTerrain.randomStream(789177);
    c.beginPath();
    for (let i = 0; i < 380; i++) {
      const speed = 490 + 240*wet(), length = 9 + 22*wet();
      const x = ((wet()*(width+40) - time*speed*.39) % (width+40) + width+40) % (width+40);
      const y = (wet()*(height+50) + time*speed) % (height+50) - 34;
      c.moveTo(x,y); c.lineTo(x-length*.42,y+length);
    }
    c.strokeStyle='#d9ecea75'; c.lineWidth=.85; c.stroke(); c.restore();
  }

  function cinematicLight(c, width, height, scene) {
    const halo = c.createRadialGradient(width*.86,height*.08,0,width*.86,height*.08,width*.69);
    halo.addColorStop(0, scene === 'port' ? '#f5af6e45' : '#d8c58a35');
    halo.addColorStop(.37, scene === 'port' ? '#bda5661e' : '#bcb7791d');
    halo.addColorStop(1, '#99955900');
    c.fillStyle = halo; c.fillRect(0,0,width,height);
    if (scene === 'title') {
      const reflectedSun = c.createRadialGradient(width*.93,height*.25,0,width*.93,height*.25,width*.39);
      reflectedSun.addColorStop(0,'#f3cd7837'); reflectedSun.addColorStop(.33,'#eac77a20'); reflectedSun.addColorStop(1,'#f1cc7f00');
      c.fillStyle = reflectedSun; c.fillRect(0,0,width,height);
    }
    const vignette = c.createRadialGradient(width*.58,height*.44,height*.23,width*.56,height*.44,width*.72);
    vignette.addColorStop(0,'#07313a00'); vignette.addColorStop(.62,'#05252d15'); vignette.addColorStop(1,'#051e29a8');
    c.fillStyle = vignette; c.fillRect(0,0,width,height);
    if (scene === 'title') {
      const ink = c.createLinearGradient(0,0,width*.61,0);
      ink.addColorStop(0,'#031b27e8'); ink.addColorStop(.49,'#08242ed1'); ink.addColorStop(.77,'#0929317c'); ink.addColorStop(1,'#0a303900');
      c.fillStyle = ink; c.fillRect(0,0,width,height);
    }
  }

  function fits(view, object, reach) {
    return object.x + reach >= view.minX && object.x - reach <= view.maxX &&
      object.y + reach >= view.minY && object.y - reach <= view.maxY;
  }

  function createRenderer(canvas) {
    const c = canvas.getContext('2d', { alpha: false });
    const texture = c.createPattern(paintedWaterTile(), 'repeat');

    function draw(state, options = {}) {
      const { scene, time = state.time, aim, camera = state.player } = options;
      const width = canvas.clientWidth || REFERENCE_WIDTH;
      const height = canvas.clientHeight || REFERENCE_HEIGHT;
      const density = Math.min(2, window.devicePixelRatio || 1);
      const pixelsX = Math.round(width*density), pixelsY = Math.round(height*density);
      if (canvas.width !== pixelsX) canvas.width = pixelsX;
      if (canvas.height !== pixelsY) canvas.height = pixelsY;
      const scale = (camera.zoom || 1.04) * Math.min(width/REFERENCE_WIDTH,height/REFERENCE_HEIGHT);
      const centerX = width/2, centerY = height/2;
      const view = {minX: camera.x - centerX/scale, minY: camera.y - centerY/scale,
        maxX: camera.x + centerX/scale, maxY: camera.y + centerY/scale};
      const wave = state.storm?.phase === 'active';
      c.setTransform(density,0,0,density,0,0);
      const water = c.createLinearGradient(0,height*.16,width,height*.88);
      water.addColorStop(0,'#0c3849'); water.addColorStop(.42,'#1a6065'); water.addColorStop(.78,'#2b7975'); water.addColorStop(1,'#1b5d66');
      c.fillStyle = water; c.fillRect(0,0,width,height);

      c.save();
      c.translate(centerX,centerY); c.scale(scale,scale); c.translate(-camera.x,-camera.y);
      c.fillStyle = texture;
      c.save(); c.translate(Math.sin(time*.16)*10, Math.cos(time*.17)*8);
      c.fillRect(view.minX-12,view.minY-12,view.maxX-view.minX+24,view.maxY-view.minY+24);
      c.restore();
      chartWater(c,view);
      drawWindSwell(c,view,time,wave);
      const terrain = globalThis.TideTerrain;
      for (const island of state.islands) if (fits(view,island,island.r * 1.68)) terrain.drawIsland(c,island);
      for (const reef of state.reefs) if (fits(view,reef,reef.r * 2)) terrain.drawReef(c,reef);
      if (fits(view,state.port,240)) {
        terrain.drawPort(c,state.port);
        if (scene !== 'title') drawHarborLimits(c,state,time);
      }

      const vessels = [state.player, ...state.enemies].filter(ship => fits(view,ship,190));
      const vesselArt = globalThis.TideVessels;
      for (const ship of vessels) vesselArt.wakeRibbons(c,ship,time);
      for (const message of state.effects) {
        if ((message.kind === 'wake' || message.kind === 'bubble') && fits(view,message,75)) vesselArt.drawEffect(c,message);
      }
      if (state.player.sink === 0 && aim?.left) drawBroadsideSector(c,state.player,'left',false);
      if (state.player.sink === 0 && aim?.right) drawBroadsideSector(c,state.player,'right',false);
      for (const ship of vessels) if (ship.enemy && ship.aim && ship.windup > 0) drawBroadsideSector(c,ship,ship.aim,true);
      for (const item of state.loot) if (fits(view,item,65)) vesselArt.drawLoot(c,item,time);
      vessels.sort((a,b)=>a.y-b.y);
      for (const ship of vessels) vesselArt.drawShip(c,ship,time);
      for (const shot of state.shots) if (fits(view,shot,250)) vesselArt.drawCannonArc(c,shot);
      for (const message of state.effects) {
        if (message.kind !== 'wake' && message.kind !== 'bubble' && fits(view,message,75)) vesselArt.drawEffect(c,message);
      }
      c.restore();

      cinematicLight(c,width,height,scene);
      if (wave) overcast(c,width,height,options.weather ?? Math.max(.6,state.storm.intensity),time,options.reduceMotion);
      function toScreen(x,y) {
        return { x: (x - camera.x)*scale + centerX, y: (y - camera.y)*scale + centerY };
      }
      return { toScreen, scale, width, height };
    }

    return { draw };
  }

  globalThis.TideArt = { createRenderer };
})();
