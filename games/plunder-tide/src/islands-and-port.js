(function () {
  'use strict';

  const TAU = 2 * Math.PI;
  const reefs = new WeakMap();
  const islands = new WeakMap();
  const harbors = new WeakMap();

  function randomStream(seed) {
    const numericSeed = Number.isInteger(seed) ? seed : Math.floor(seed * 4294967296);
    let n = (typeof seed === 'number' ? numericSeed : String(seed).split('').reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0), 47)) | 0;
    return () => {
      n = (n + 0x6d2b79f5) | 0;
      let h = Math.imul(n ^ (n >>> 15), n | 1);
      h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
      return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
    };
  }

  function polygon(c, points, fill, stroke, width = 1) {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }

  function ellipse(c, x, y, rx, ry, rotation, color) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rotation, 0, TAU);
    c.fillStyle = color;
    c.fill();
  }

  function line(c, x, y, u, v, color, width) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(u, v);
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }

  function sprite(rx, ry, drawing) {
    const density = 1.35;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(rx * 2 * density);
    canvas.height = Math.ceil(ry * 2 * density);
    const c = canvas.getContext('2d');
    c.setTransform(density, 0, 0, density, rx * density, ry * density);
    drawing(c);
    return { canvas, rx, ry };
  }

  function drawSprite(c, image, x, y) {
    c.drawImage(image.canvas, x - image.rx, y - image.ry, 2 * image.rx, 2 * image.ry);
  }

  function shoreContour(radius, random) {
    const direction = random() * TAU;
    const extra = random() * TAU;
    return Array.from({ length: 150 }, (_, i) => {
      const a = TAU * i / 150;
      const tide = 1 + 0.087 * Math.sin(3 * a + direction) + 0.058 * Math.sin(5 * a + extra) + 0.035 * Math.sin(9 * a + direction) + 0.009 * Math.sin(36 * a + extra) + 0.012 * (random() - 0.5);
      return [Math.cos(a) * radius * tide, Math.sin(a) * radius * tide * 0.91];
    });
  }

  function contour(c, coast, scale, x = 0, y = 0) {
    c.beginPath();
    coast.forEach(([a, b], i) => i ? c.lineTo(a * scale + x, b * scale + y) : c.moveTo(a * scale + x, b * scale + y));
    c.closePath();
  }

  function gildedFoam(c, shore, scale, offset, random) {
    let index = offset;
    while (index < shore.length - 6) {
      const length = 2 + Math.floor(random() * 11);
      c.beginPath();
      for (let j = 0; j < length && index + j < shore.length; j++) {
        const [x, y] = shore[index + j];
        if (j === 0) c.moveTo(x * scale + 3, y * scale + 2);
        else c.lineTo(x * scale + 3, y * scale + 2);
      }
      c.strokeStyle = random() < 0.22 ? '#f3f0bd9e' : '#b5efcc5c';
      c.lineWidth = (random() + 0.9) / scale;
      c.stroke();
      index += length + Math.floor(random() * 8);
    }
  }

  function basalt(c, x, y, size, seed, wet = false) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(seed * 59) * 1.8);
    c.scale(size, size);
    const dark = wet ? '#183c3d' : '#504d39';
    const middle = wet ? '#465c53' : '#877450';
    const edge = wet ? '#8c8c6a' : '#bba071';
    polygon(c, [[-1, .23], [-.81, -.17], [-.3, -.65], [.36, -.8], [.94, -.18], [.75, .55], [.3, .76], [-.55, .78]], dark);
    polygon(c, [[-.83, .15], [-.3, -.65], [.35, -.8], [.86, -.16], [.35, .22], [-.42, .38]], middle);
    polygon(c, [[-.83, .15], [-.3, -.65], [.35, -.8], [.16, -.50], [-.30, -.29]], edge);
    polygon(c, [[-.3, -.65], [.15, -.26], [.35, .22], [.86, -.16], [.35, -.8]], wet ? '#687366' : '#9b8157');
    line(c, -.43, .30, .36, .16, '#d3ad7945', .05);
    c.restore();
  }

  function palm(c, x, y, size, seed) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    ellipse(c, .47, .32, .92, .34, .58, '#17291d38');
    ellipse(c, .68, .42, .65, .51, .54, '#162d2442');
    c.beginPath(); c.moveTo(0, .33); c.quadraticCurveTo(.20, -.22, -.14, -.79);
    c.lineWidth = .14; c.strokeStyle = '#503f2c'; c.stroke();
    c.beginPath(); c.moveTo(-.05, .30); c.quadraticCurveTo(.14, -.27, -.19, -.77);
    c.lineWidth = .052; c.strokeStyle = '#bc9258'; c.stroke();
    c.translate(-.13, -.82);
    for (let i = 0; i < 7; i++) {
      const direction = i * TAU / 7 + seed * TAU;
      const length = .60 + .42 * Math.abs(Math.sin(i * 292.75 + seed));
      c.save(); c.rotate(direction); c.scale(length, 1);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.55, -.53, 1.06, .12);
      c.quadraticCurveTo(.72, .01, .62, .11); c.lineTo(.49, .04);
      c.lineTo(.45, .16); c.lineTo(.32, .09); c.lineTo(.24, .16); c.closePath();
      c.fillStyle = ['#174534', '#2f6440', '#548247', '#769658', '#528454', '#2e6548', '#1f5240'][i];
      c.fill();
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.60, -.28, .95, .086);
      c.strokeStyle = '#99a95a8a'; c.lineWidth = .028; c.stroke();
      c.restore();
    }
    ellipse(c, .025, .04, .14, .1, 0, '#6b6936');
    c.restore();
  }

  function canopyCrown(c, x, y, size, phase, dark, leaf, sun) {
    ellipse(c,x+size*.32,y+size*.51,size*1.18,size*.70,.29,dark);
    for (let n = 0; n < 7; n++) {
      const a = n*TAU/7 + phase;
      const r = size*(.68 + Math.sin(19*n + phase)*.15);
      const bx = x+Math.cos(a)*size*.61, by = y+Math.sin(a)*size*.44;
      ellipse(c,bx,by,r,r*.68,.24,a > .7 && a < 3 ? leaf : sun);
    }
    for (let n = 0; n < 4; n++) {
      const bx = x + Math.cos(n*3.61+phase)*size*.64;
      const by = y + Math.sin(n*3.61+phase)*size*.45 - size*.23;
      ellipse(c,bx,by,size*.31,size*.13,-.55,'#c1b96533');
      ellipse(c,bx+size*.35,by+size*.21,size*.19,size*.09,-.55,'#d3c87532');
    }
  }

  function paintCanopy(c, radius, random) {
    const canopies = [];
    const colors = [
      ['#2b472b','#41613c','#537045'], ['#284433','#395a3c','#58734b'],
      ['#314a32','#4c6941','#697c4a'], ['#294636','#385b46','#536f4d'],
      ['#334e2d','#5a713a','#738551'], ['#314b35','#4b6e3f','#647849']
    ];
    for (let i = 0; i < 530; i++) {
      const a = random() * TAU;
      const distance = Math.sqrt(random()) * radius * .86;
      const x = Math.cos(a) * distance, y = Math.sin(a) * distance * .86;
      const patch = (Math.sin(x / 43) * Math.cos(y / 36) + 1) / 2;
      const size = Math.max(2.6, radius * (.020 + patch * .018 + random()*.025));
      const phase = random()*TAU;
      const colorsIndex = Math.floor(random()*colors.length);
      canopies.push({x,y,size,phase,colorsIndex});
    }
    canopies.sort((a,b)=>a.y-b.y);
    for (const crown of canopies) canopyCrown(c,crown.x,crown.y,crown.size,crown.phase,...colors[crown.colorsIndex]);
  }

  function limestoneShelf(c, x, y, size, tilt, seed) {
    const random = randomStream(seed);
    c.save(); c.translate(x,y); c.scale(size,size); c.rotate(tilt);
    ellipse(c,.12,.26,1.03,.57,.15,'#233b2f88');
    ellipse(c,.24,.31,1.02,.44,.24,'#233b2f4d');
    polygon(c, [[-1.04,.28],[-.88,-.20],[-.61,-.39],[-.29,-.43],[.07,-.27],[.38,-.31],[.88,-.16],[1.04,.23],[.74,.58],[.38,.65],[.13,.39],[-.14,.57],[-.57,.44]], '#695b41');
    polygon(c, [[-1.04,.28],[-.86,-.33],[-.57,-.57],[-.27,-.62],[.15,-.49],[.36,-.56],[.77,-.34],[.96,.07],[.74,.24],[.56,.11],[.22,.28],[.02,.16],[-.33,.35],[-.62,.14]], '#ad9365', '#d1b48672', .015);
    polygon(c, [[-.97,.19],[-.89,-.23],[-.56,-.54],[-.27,-.57],[.16,-.43],[.36,-.50],[.69,-.34],[.77,-.05],[.58,.04],[.37,-.06],[.13,.15],[-.16,-.03],[-.37,.18],[-.60,-.03]], '#556b3e');
    polygon(c, [[-.57,.43],[-.61,.12],[-.31,.34],[-.14,.57]], '#8b7351');
    polygon(c, [[-.14,.57],[-.31,.34],[.02,.16],[.13,.39]], '#716143');
    polygon(c, [[.12,.39],[.02,.16],[.22,.28],[.39,.65]], '#87734e');
    polygon(c, [[.38,.65],[.22,.28],[.55,.10],[.74,.24],[.74,.58]], '#796745');
    polygon(c, [[.74,.58],[.74,.24],[.96,.07],[1.04,.23]], '#614e38');
    for (let i = 0; i < 72; i++) {
      const xx = (random()-.5)*1.65, yy = (random()-.7)*.97;
      if (Math.abs(xx) + Math.abs(yy) > 1) continue;
      const length = .015+random()*.09;
      line(c,xx,yy,xx+length,yy+length*.27,random()<.5?'#bfaa6b80':'#d7bd7646',.012);
    }
    for (const [u,v,s] of [[-.62,-.11,.21],[-.41,-.19,.23],[-.29,-.36,.19],[.01,-.24,.22],[.31,-.23,.20],[.43,-.32,.21],[.67,-.15,.16]]) {
      canopyCrown(c,u,v,s,random()*TAU,'#354833','#567044','#758349');
    }
    for (const [u,v,s] of [[-.44,-.27,.21],[.14,-.29,.20],[.41,-.24,.16]]) palm(c,u,v,s,random());
    for (const [ax,ay,bx,by] of [[-.89,.32,-.70,.27],[-.54,.37,-.36,.36],[-.25,.39,-.12,.36],[.12,.38,.3,.43],[.34,.49,.52,.52],[.60,.42,.71,.43],[.81,.33,.96,.27]]) {
      line(c,ax,ay,bx,by,'#d2af786c',.018);
      line(c,ax+.03,ay+.045,bx-.03,by+.043,'#452e2c54',.023);
    }
    c.restore();
  }

  function paintIsland(c, island) {
    const random = randomStream(island.seed ?? island.x);
    const radius = island.r;
    const coast = shoreContour(radius, random);
    const glow = c.createRadialGradient(-radius * .18, -radius * .05, radius * .31, 0, 0, radius * 1.70);
    glow.addColorStop(0, '#5ec6aa'); glow.addColorStop(.49, '#57c3acaf'); glow.addColorStop(.69, '#3a9e9395'); glow.addColorStop(.87, '#207e8250'); glow.addColorStop(1, '#2cadac00');
    contour(c, coast, 1.64); c.fillStyle = glow; c.fill();

    for (const [scale, color, width] of [[1.49, '#66c2b220', 1], [1.38, '#75c9ac35', 1], [1.26, '#77d9ba60', 1.1], [1.17, '#98deb888', 1]]) {
      contour(c, coast, scale, 3, 2); c.strokeStyle = color; c.lineWidth = width; c.stroke();
    }
    contour(c, coast, 1.13, 3, 4); c.fillStyle = '#369f8a48'; c.fill();
    contour(c, coast, 1.052, 4, 3); c.fillStyle = '#c3ddab99'; c.fill();
    gildedFoam(c, coast, 1.085, 0, random);
    gildedFoam(c, coast, 1.15, 8, random);

    const sand = c.createLinearGradient(-radius, -radius, radius, radius);
    sand.addColorStop(0, '#f9d998'); sand.addColorStop(.43, '#dfbb83'); sand.addColorStop(1, '#ad7f5b');
    contour(c, coast, 1); c.fillStyle = sand; c.fill();
    c.strokeStyle = '#ffefbc9c'; c.lineWidth = 1.2; c.stroke();

    c.save(); contour(c, coast, 1); c.clip();
    for (let i = 0; i < radius * 11; i++) {
      const x = (random() - .5) * radius * 2.3, y = (random() - .5) * radius * 2.0;
      c.fillStyle = ['#e5c293', '#fceaba78', '#966e4538', '#684e3930'][Math.floor(random() * 4)];
      c.fillRect(x, y, .5 + random() * 2, .5 + random() * .9);
    }
    contour(c, coast, .86, 1, 1); c.fillStyle = '#6f6e48'; c.fill();
    contour(c, coast, .82, -2, -4); c.fillStyle = '#767b4c'; c.fill();
    contour(c, coast, .76, -7, -8); c.fillStyle = '#5b7446'; c.fill();
    contour(c, coast, .68, -11, -13); c.fillStyle = '#426141'; c.fill();
    c.save(); contour(c, coast, .83); c.clip(); paintCanopy(c, radius, random); c.restore();
    if (radius > 112) {
      limestoneShelf(c,-radius*.15,-radius*.12,radius*.39,-.32+random()*.42,island.seed);
      limestoneShelf(c,radius*.17,radius*.34,radius*.23,.28-random()*.34,island.seed*(.41+random()));
    }
    for (let i = 0; i < radius / 3.5; i++) {
      const a = random() * TAU;
      const d = .65 + random() * .27;
      const [cx, cy] = coast[Math.floor(a * coast.length / TAU)];
      const x = cx * d, y = cy * d;
      if (random() < .68) palm(c, x, y, 4 + random() * Math.min(14, radius * .11), random());
      else basalt(c, x, y, 4 + random() * 9, random());
    }
    c.restore();

    for (let i = 0; i < coast.length; i += 1 + Math.floor(random() * 5)) {
      if (random() < .55) continue;
      const [x, y] = coast[i];
      const distance = .94 + random() * .095;
      basalt(c, x * distance, y * distance, 3 + random() * Math.min(11, radius * .11), random(), random() < .35);
    }
  }

  function drawIsland(c, island) {
    let image = islands.get(island);
    if (!image) {
      image = sprite(island.r * 1.68 + 8, island.r * 1.64 + 8, buffer => paintIsland(buffer, island));
      islands.set(island, image);
    }
    if (island.visualRotation) {
      c.save(); c.translate(island.x, island.y); c.rotate(island.visualRotation); drawSprite(c, image, 0, 0); c.restore();
    } else drawSprite(c, image, island.x, island.y);
  }

  function drawReef(c, reef) {
    let image = reefs.get(reef);
    if (!image) {
      image = sprite(reef.r * 1.8 + 9, reef.r * 1.8 + 9, buffer => {
        const random = randomStream(reef.seed ?? reef.x);
        const r = reef.r;
        const coast = shoreContour(r, random);
        contour(buffer, coast, 1.5); buffer.fillStyle = '#349b8c35'; buffer.fill();
        contour(buffer, coast, 1.23); buffer.fillStyle = '#4cb3a25e'; buffer.fill();
        contour(buffer, coast, 1.06); buffer.fillStyle = '#8fc6a46c'; buffer.fill();
        gildedFoam(buffer, coast, 1.4, 0, random);
        const count = Math.floor(r / 3) + 8;
        for (let i = 0; i < count; i++) {
          const a = random() * TAU;
          const d = Math.sqrt(random()) * r;
          const x = Math.cos(a) * d, y = Math.sin(a) * d * .79;
          basalt(buffer, x, y, 3 + random() * Math.min(16, Math.max(7, r * .33)), random(), true);
        }
        gildedFoam(buffer, coast, 1.06, 3, random);
      });
      reefs.set(reef, image);
    }
    drawSprite(c, image, reef.x, reef.y);
  }

  function timberDeck(c, x, y, width, height, color = '#9c714d') {
    c.fillStyle = '#142f2c90'; c.fillRect(x+5, y+7, width+4, height+5);
    c.fillStyle = '#342a27'; c.fillRect(x-3, y-2, width+6, height+4);
    c.fillStyle = color; c.fillRect(x, y, width, height);
    for (let u = x + 3; u < x + width; u += 4) {
      line(c, u, y, u, y + height, '#61472e', .76);
      line(c, u + .8, y+1, u + .8, y + height-1, '#e9c5954d', .6);
    }
    line(c, x+1, y+1, x+width-1, y+1, '#edcf92', 1.5);
  }

  function crate(c, x, y, size) {
    c.fillStyle = '#302720'; c.fillRect(x-1, y, size+2, size+3);
    c.fillStyle = '#94643e'; c.fillRect(x, y, size, size);
    c.strokeStyle = '#c39458'; c.lineWidth = .9; c.strokeRect(x+1, y+1, size-2, size-2);
    line(c, x+1, y+1, x+size-1, y+size-1, '#75462b', 1);
  }

  function lantern(c, x, y, spread = 28) {
    const halo = c.createRadialGradient(x, y, 1, x, y, spread);
    halo.addColorStop(0, '#fff5ccee'); halo.addColorStop(.18, '#ffcc67ad'); halo.addColorStop(.52, '#f5942748'); halo.addColorStop(1, '#f5952300');
    ellipse(c, x, y, spread, spread, 0, halo);
    ellipse(c, x, y, 2.2, 3.3, 0, '#fff2b8');
  }

  function roof(c, x, y, w, h, colors) {
    polygon(c, [[x-6,y+2], [x+w+6,y-1], [x+w+16,y+h+11], [x+3,y+h+12]], '#1c26258a');
    c.fillStyle = '#7c5839'; c.fillRect(x, y+6, w, h+8);
    c.fillStyle = '#bb9161'; c.fillRect(x+1, y+h+1, w-2, 10);
    polygon(c, [[x-5,y+h+3],[x-.7,y+h*.09],[x+w*.65,y-7],[x+w+6,y+h*.19],[x+w+10,y+h+3]], colors[0], '#513f32', 1.3);
    polygon(c, [[x+w*.65,y-7],[x+w+6,y+h*.19],[x+w+10,y+h+3],[x+w*.65,y+h*.72]], colors[1]);
    polygon(c, [[x-5,y+h+3],[x+w*.65,y+h*.72],[x+w+10,y+h+3]], colors[2]);
    line(c, x+w*.65, y-7, x+w*.65, y+h*.72, colors[2], 2);
    for (let i = 1; i <= 6; i++) {
      const d = i / 7;
      line(c, x-4+d*4, y+h+3-d*h*.9, x+w*.65, y+h*.72-d*h*.79, '#241f213a', 1.2);
    }
    for (const u of [.22, .79]) {
      c.fillStyle = '#714b36'; c.fillRect(x+w*u-3, y+h+4, 6, 5);
      c.fillStyle = '#ffd083'; c.fillRect(x+w*u-1.7,y+h+4,3.4,3.7);
      lantern(c, x+w*u,y+h+6, 13);
    }
  }

  function trimPosts(c, x, y, offsets) {
    for (const dx of offsets) {
      ellipse(c, x+dx+2, y+3, 4, 2, 0, '#1b2523c0');
      c.fillStyle = '#392922'; c.fillRect(x+dx-1.8,y-7,3.6,10);
      ellipse(c, x+dx, y-7, 1.9, 1.1, 0, '#d4a670');
    }
  }

  function coveredStall(c, x, y, width) {
    c.save(); c.translate(x,y); c.rotate(.11);
    polygon(c,[[-4,0],[width,1],[width+9,13],[2,13]],'#3327219c');
    polygon(c,[[0,-8],[width,-8],[width+1,6],[-1,6]],'#dec692','#6c4f37',1);
    for (let begin = 2; begin < width; begin += 6) {
      polygon(c,[[begin,-8],[begin+3,-8],[begin+3.6,5],[begin-.45,5]],'#945747');
    }
    line(c,-1,6,width+1,6,'#fcdf9a',1);
    ellipse(c,3,10,2,2,0,'#462f25'); ellipse(c,width-1,10,2,2,0,'#462f25');
    c.restore();
  }

  function buildSmugglersHarbor(c) {
    const red = ['#a55943', '#65392f', '#c67a56'];
    const slate = ['#4a6665', '#2e4144', '#779081'];
    const ochre = ['#a97b4c', '#674e36', '#cdaa69'];
    c.save(); c.rotate(-.06);
    timberDeck(c, -164, -42, 168, 91);
    timberDeck(c, -80, 46, 104, 21, '#956442');
    timberDeck(c, -85, -67, 90, 31, '#885b41');
    timberDeck(c, -4, -39, 62, 19);
    timberDeck(c, -4, 30, 62, 19);
    trimPosts(c, -4, -38, [0, 13, 26, 42, 61]);
    trimPosts(c, -4, 47, [0, 13, 26, 42, 61]);
    trimPosts(c, -64, 63, [0, 19, 35, 55, 88]);
    trimPosts(c, -62, -65, [0, 20, 40, 66]);
    roof(c, -146, -26, 57, 41, slate);
    roof(c, -97, -70, 38, 30, red);
    roof(c, -79, -11, 60, 39, red);
    roof(c, -137, 30, 41, 26, ochre);
    roof(c, -47, 43, 32, 24, slate);
    roof(c, -46, -62, 31, 26, ochre);
    coveredStall(c, -139, 24, 35);
    coveredStall(c, -12, -26, 37);
    crate(c, -10, -14, 9); crate(c, -8, -5, 6); crate(c, -5, 18, 7);
    crate(c, -65, 37, 8); crate(c, -65, 48, 10); crate(c, -71, 45, 5);
    crate(c, -21, -15, 7); crate(c, -78, -37, 10);
    for (const [x,y] of [[4,-37],[52,-36],[6,43],[53,42],[-49,-66],[-86,40],[-15,61],[-114,19]]) lantern(c,x,y);
    line(c, -151, -2, -151, -65, '#57382b', 2.3);
    polygon(c, [[-151,-65],[-132,-68],[-112,-61],[-130,-58],[-151,-55]], '#9d513d', '#cf9060', .7);
    ellipse(c, -134, -63, 3, 2.1, 0, '#faf1c4');

    c.beginPath(); c.arc(25, 5, 18, 0, TAU); c.setLineDash([4,4]); c.strokeStyle = '#f3c78590'; c.lineWidth = 1.1; c.stroke(); c.setLineDash([]);
    polygon(c, [[25,-.5],[30,5],[25,10.5],[20,5]], '#fde4a1', '#f5cb7f90', 4);
    for (const [x,y] of [[78,-16],[75,29],[-16,-80]]) {
      ellipse(c,x,y+2,5.5,2.6,0,'#95d9b786');
      ellipse(c,x,y,3.5,2.5,0,'#974c39');
      lantern(c,x,y-2,12);
    }
    c.restore();
  }

  function drawPort(c, port) {
    let image = harbors.get(port);
    if (!image) {
      image = sprite(220, 132, buildSmugglersHarbor);
      harbors.set(port, image);
    }
    c.save(); c.translate(port.x, port.y); c.rotate(port.angle || 0); drawSprite(c, image, 0, 0); c.restore();
  }

  globalThis.TideTerrain = { drawIsland, drawReef, drawPort, randomStream };
})();
