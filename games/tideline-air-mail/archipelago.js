// Shorelines, alpine ranges and the little settlements along the postal route.
window.Archipelago = (() => {
  const TAU = Math.PI * 2;
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const mix = (a, b, k) => a + (b - a) * k;
  const rgb = (color) => color.startsWith('rgb') ? color.match(/\d+/g).map(Number)
    : [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
  const tint = (base, light, amount) => {
    const a = rgb(base), b = rgb(light);
    return 'rgb(' + a.map((v, i) => Math.round(mix(v, b[i], amount))).join(',') + ')';
  };
  function randomSource(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function fillShape(ctx, pts, color) {
    if (pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; ++i) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  const vertex = (x, y, z) => ({x, y, z});
  function polygon(pts, color, faces, priority = 0) {
    const n = pts.length;
    faces.push({pts, color, mid:tint(color,'#b3b5a1',.16), far:tint(color,'#b3b5a1',.39),
      x:pts.reduce((s,p)=>s+p.x,0)/n, z:pts.reduce((s,p)=>s+p.z,0)/n, priority});
  }
  const islands = [];
  function makeIsland(x, z, rx, rz, high, seed, town = false) {
    const random = randomSource(seed);
    const island = {x, z, rx, rz, ground:[], faces:[], trees:[]};
    const edgeCount = high > 75 ? 26 : 18;
    const rings = [];
    const phase = random() * TAU;
    const edgeNoise = Array.from({length:edgeCount}, () => random());
    for (let j = 0; j < 5; ++j) {
      const row = [];
      for (let k = 0; k < edgeCount; ++k) {
        const a = TAU * k / edgeCount;
        const rim = 0.91 + 0.09*Math.sin(3*a+phase) + 0.06*Math.cos(5*a-phase) + 0.07*edgeNoise[k];
        const distance = [1.045, 1, 0.89, 0.64, 0.31][j] * rim;
        const along = Math.cos(a), across = Math.sin(a);
        const cliff = 0.21 + 0.08 * Math.sin(a*2 + phase) + 0.042 * edgeNoise[k];
        const relief = 0.32 + 0.31*Math.pow(Math.max(0, Math.cos(a-phase)), 2) + 0.1*Math.sin(3*a);
        const elevation = [0.32, 2.2, high*cliff, high*(0.15+relief*0.54), high*(0.24+relief)][j];
        row.push(vertex(x+rx*distance*along, elevation, z+rz*distance*across));
      }
      rings.push(row);
    }
    island.coastline = Object.freeze(rings[0].map(({x,z}) => Object.freeze({x,z})));
    for (let j = 0; j < rings.length-1; ++j) {
      for (let k = 0; k < edgeCount; ++k) {
        const next = (k+1) % edgeCount;
        const a = rings[j][k], b = rings[j][next], c = rings[j+1][next], d = rings[j+1][k];
        const az = k*TAU/edgeCount;
        const sun = (Math.cos(az-0.4)+1)/2;
        const color = (j === 0) ? tint('#83b8ab','#f8d1a1',sun*0.7)
          : (j === 1) ? tint('#375764','#e1a17c',sun*0.81 + random()*0.14)
          : tint('#305e55','#cbb26a',sun*0.56 + random()*0.13);
        polygon([a,b,c], color, island.faces);
        polygon([a,c,d], (j === 0 ? color : tint(j===1?'#405661':'#406c5c',j===1?'#d1977b':'#aeb473',sun*0.69+random()*0.12)), island.faces);
        island.ground.push([a,b,c], [a,c,d]);
        if(j===1 && k%3!==1) {
          // Sunlit ledges and narrow strata cut across the broad cliff faces.
          const plane=(u,t)=>vertex(mix(mix(a.x,b.x,u),mix(d.x,c.x,u),t),
            mix(mix(a.y,b.y,u),mix(d.y,c.y,u),t),
            mix(mix(a.z,b.z,u),mix(d.z,c.z,u),t));
          const lo=0.23+edgeNoise[k]*0.19;
          polygon([plane(0,lo),plane(.63,lo+.04),plane(1,lo+.12),plane(.82,lo+.03),plane(.46,lo-.008)],
            tint('#727f7e','#e2b08b',sun*.81),island.faces,3.0);
          if(k%2===0) polygon([plane(.26,.87),plane(.36,.65),plane(.34,.33),plane(.39,.18),plane(.33,.29),plane(.30,.65)],
            tint('#495760','#a18074',sun),island.faces,3.0);
        }
        if(j===0) {
          const offshore=(u,extra)=>vertex(x+(mix(a.x,b.x,u)-x)*(1+extra),.17,z+(mix(a.z,b.z,u)-z)*(1+extra));
          polygon([a,b,offshore(1,.030),offshore(.60,.047),offshore(0,.030)],'#84b3a3',island.faces,-1);
          if(k%4!==2) polygon([offshore(.13,.012),offshore(.49,.018),offshore(.87,.008),
            offshore(.58,.023),offshore(.32,.021)],'#c8d8bb',island.faces,1);
        }
      }
    }
    const top = vertex(x-rx*0.04, high*0.83, z+rz*0.05);
    const inner = rings[4];
    for (let k=0;k<edgeCount;++k) {
      const tri = [inner[k],inner[(k+1)%edgeCount],top];
      polygon(tri, tint('#4f7565','#a8ae75',random()*0.55), island.faces);
      island.ground.push(tri);
    }
    const treeCount = Math.min(157, Math.floor(rx*rz/310));
    for (let i=0;i<treeCount;++i) {
      const angle = random()*TAU;
      const r = Math.sqrt(random())*0.81;
      const tx = x + rx*Math.cos(angle)*r, tz=z+rz*Math.sin(angle)*r;
      const h = surfaceOf(island,tx,tz);
      if (town && Math.abs(tx-(x+rx*0.26)) < rx*0.39 && Math.abs(tz-z)<rz*0.33) continue;
      island.trees.push({x:tx,z:tz,y:h-0.3,h:7+random()*12, color:random()>0.4?'#315b53':'#3d6e60'});
    }
    if (town) {
      for (let i=0;i<8;++i) {
        const hx=x+rx*(0.04+random()*0.51), hz=z+rz*(random()-0.5)*0.56;
        house(island.faces,hx,surfaceOf(island,hx,hz)-0.6,hz,5+random()*3,8+random()*4,i%3);
      }
    }
    islands.push(island);
    return island;
  }
  function surfaceOf(island,x,z) {
    if (Math.abs(x-island.x)>island.rx*1.2 || Math.abs(z-island.z)>island.rz*1.2) return 0;
    for (const [a,b,c] of island.ground) {
      const det=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
      const f=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/det;
      const g=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/det;
      if (f>=-0.0001 && g>=-0.0001 && f+g<=1.0001) return f*a.y+g*b.y+(1-f-g)*c.y;
    }
    return 0;
  }
  function house(f,x,y,z,w,d,variant) {
    const h=w*0.65;
    const wall = ['#e0cbaa','#deccb5','#c6cec0'][variant];
    const roof = ['#ae5f48','#496c70','#b77653'][variant];
    const p = (a,b,c) => vertex(x+a*w/2,y+b,z+c*d/2);
    polygon([p(-1,0,-1),p(1,0,-1),p(1,h,-1),p(0,h+w*0.32,-1),p(-1,h,-1)],wall,f);
    polygon([p(-1,0,-1),p(-1,0,1),p(-1,h,1),p(-1,h,-1)],'#a6aa97',f);
    polygon([p(1,0,1),p(1,0,-1),p(1,h,-1),p(1,h,1)],'#d4b38d',f);
    polygon([p(-1.1,h,-1.12),p(0,h+w*0.34,-1.12),p(0,h+w*0.34,1.12),p(-1.1,h,1.12)],roof,f,0.1);
    polygon([p(1.1,h,-1.12),p(1.1,h,1.12),p(0,h+w*0.34,1.12),p(0,h+w*0.34,-1.12)],'#b28569',f,0.12);
    polygon([p(-0.37,h*0.3,-1.01),p(0.04,h*0.3,-1.01),p(0.04,h*0.73,-1.01),p(-0.37,h*0.73,-1.01)],'#566d68',f,0.3);
  }
  function lighthouse(island, x, z, h) {
    const y=surfaceOf(island,x,z);
    const tower = [[0,0.15],[0.43,0.11],[0.60,0.10],[0.80,0.087],[0.81,0.15],[0.86,0.15],[0.86,0.10],[0.98,0.10],[0.99,0.15],[1.08,0.02]];
    const colors=['#eee5c5','#b94d3d','#efe5c5','#bcc5ae','#3c5654','#d6be99','#e3ba72','#334e4e','#b1533f'];
    for(let j=0;j<tower.length-1;++j) for(let k=0;k<10;++k) {
      const v=(i,n)=>vertex(x+Math.cos(n*TAU/10)*h*tower[i][1], y+h*tower[i][0],z+Math.sin(n*TAU/10)*h*tower[i][1]);
      polygon([v(j,k),v(j,k+1),v(j+1,k+1),v(j+1,k)],tint(colors[j],'#3f6868',0.22*(1-Math.cos(k*TAU/10))),island.faces,0.1);
    }
    house(island.faces,x-10,y-1,z,10,14,0);
  }
  makeIsland(-559,-90,330,397,128,81);
  const headland=makeIsland(-382,535,193,307,88,17,true);
  lighthouse(headland,-246,484,58);
  makeIsland(450,383,190,254,75,71,true);
  makeIsland(720,1000,430,430,232,165);
  makeIsland(-735,1390,484,510,253,14);
  makeIsland(408,1630,162,255,48,111,true);
  makeIsland(-440,2210,200,342,130,642,true);
  makeIsland(810,2520,485,505,270,215);
  makeIsland(-762,3010,488,406,202,9);
  const innerLight=makeIsland(397,3240,144,214,61,744);
  lighthouse(innerLight,327,3184,46);
  makeIsland(-434,3750,196,292,72,391,true);
  makeIsland(712,4200,445,505,213,147);
  makeIsland(-810,4690,467,477,230,578);
  makeIsland(450,5140,171,242,81,713,true);
  makeIsland(-341,5760,174,229,99,214);

  function paintSnowPeak(ctx, direction, bearing, spread, high, flip, colors) {
    const at=(u,v)=>direction(bearing+u*spread*flip,high*v);
    const shape=(pairs,color)=>fillShape(ctx,pairs.map(([u,v])=>at(u,v)),color);
    const contour=[[-1.06,-.15],[-.97,.12],[-.79,.22],[-.69,.36],[-.57,.39],[-.4,.65],[-.32,.62],[-.20,.80],[-.135,.79],[0,1],[.09,.86],[.16,.78],[.24,.79],[.34,.63],[.47,.48],[.54,.5],[.67,.33],[.78,.29],[1.04,.08],[1.06,-.15]];
    shape(contour,colors[0]);
    shape([[0,1],[.09,.86],[.16,.78],[.24,.79],[.34,.63],[.47,.48],[.54,.5],[.67,.33],[.78,.29],[1.04,.08],[1.06,-.15],[.47,-.15],[.2,.24],[.16,.42],[.065,.54],[.09,.63],[.028,.81]],colors[1]);
    shape([[-.4,.65],[-.32,.62],[-.2,.8],[-.135,.79],[0,1],[.028,.81],[.09,.63],[.065,.54],[-.026,.69],[-.038,.63],[-.089,.735],[-.18,.59],[-.15,.71],[-.238,.653],[-.29,.52],[-.28,.58],[-.39,.47],[-.35,.61],[-.45,.56]],colors[2]);
    shape([[0,1],[.09,.86],[.16,.78],[.24,.79],[.34,.63],[.43,.53],[.31,.55],[.255,.65],[.272,.54],[.18,.66],[.143,.65],[.113,.73],[.106,.70],[.032,.84]],colors[3]);
    shape([[-.57,.39],[-.4,.65],[-.35,.61],[-.45,.44],[-.47,.32],[-.64,.12]],colors[1]);
    shape([[.24,.79],[.26,.60],[.31,.49],[.37,.35],[.57,.16],[.45,.37],[.42,.45]],colors[0]);
    shape([[-.20,.80],[-.178,.69],[-.25,.53],[-.28,.38],[-.43,.17],[-.35,.39],[-.32,.47]],colors[1]);
  }
  function paintSky(ctx,v) {
    const {width:w,height:h,camera:c,yaw}=v;
    const direction=(a,e,dist=30000)=>v.project(c.x+Math.sin(a)*dist,c.y+e*dist,c.z+Math.cos(a)*dist);
    const left=direction(yaw-0.35,0),right=direction(yaw+0.35,0);
    const slope=(right.y-left.y)/(right.x-left.x);
    const horizonAt=x=>left.y+(x-left.x)*slope;
    const sky=ctx.createLinearGradient(0,-h*0.09,0,horizonAt(w*0.5)+h*0.14);
    sky.addColorStop(0,'#70a0ae');sky.addColorStop(0.43,'#c5c4b6');
    sky.addColorStop(0.73,'#f0b698');sky.addColorStop(1,'#ffcf9e');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const sun=direction(0.32,0.205);
    if(sun.visible) {
      const rad=v.focal*0.052;
      const g=ctx.createRadialGradient(sun.x,sun.y,rad*0.65,sun.x,sun.y,rad*3.0);
      g.addColorStop(0,'rgba(255,233,164,.48)');g.addColorStop(1,'rgba(255,211,139,0)');
      ctx.fillStyle=g;ctx.fillRect(sun.x-rad*3,sun.y-rad*3,rad*6,rad*6);
      ctx.fillStyle='#fff1bd';ctx.beginPath();ctx.arc(sun.x,sun.y,rad,0,TAU);ctx.fill();
    }
    for(let i=0;i<22;++i) {
      const a=i*TAU/22-0.2+0.04*Math.sin(i*75);
      if(Math.cos(a-yaw)<0.55) continue;
      const level=0.165+0.18*(0.5+0.5*Math.cos(i*5.21));
      const ww=0.082+0.096*(0.5+0.5*Math.sin(i*8.31));
      const pos=direction(a,level);
      const span=Math.abs(direction(a+ww,level).x-pos.x);
      const tall=span*(.07+.06*(i%3));
      ctx.save();
      ctx.translate(pos.x,pos.y);
      ctx.rotate(Math.atan(slope));
      ctx.fillStyle=i%2?'rgba(255,230,195,.94)':'rgba(255,217,187,.9)';
      ctx.beginPath();ctx.moveTo(-span,0);
      ctx.bezierCurveTo(-span*.81,-tall*.12,-span*.55,-tall*.26,-span*.44,-tall*.24);
      ctx.bezierCurveTo(-span*.41,-tall*.55,-span*.23,-tall*.60,-span*.17,-tall*.47);
      ctx.bezierCurveTo(-span*.1,-tall*1.1,span*.09,-tall*1.14,span*.18,-tall*.64);
      ctx.bezierCurveTo(span*.30,-tall*.72,span*.45,-tall*.35,span*.49,-tall*.23);
      ctx.quadraticCurveTo(span*.82,-tall*.12,span,0);
      ctx.quadraticCurveTo(span*.15,tall*.09,-span,0);ctx.fill();
      ctx.fillStyle='rgba(255,226,198,.52)';
      ctx.fillRect(-span*.64,tall*.18,span*.88,Math.max(1,tall*.075));
      ctx.restore();
    }
    const alpine=['#baa2aa','#9f94a1','#f5d4ba','#dbc1bc'];
    for(let i=-1;i<12;i++) {
      const bearing=i*TAU/12-.445;
      const a=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw));
      if(Math.abs(a)>1.32) continue;
      const isSaddle=i===1;
      paintSnowPeak(ctx,direction,yaw+a,.39+Math.cos(i*4.1)*.055,
        isSaddle?.126:.215+Math.cos(i*2.7)*.023,i%2===0 ? 1 : -1,alpine);
    }
    const ranges = [
      {step:0.071, color:'#99989b',lit:'#b0a7a1', high:0.106,base:-0.010,seed:43},
      {step:0.090, color:'#809599',lit:'#929e9c', high:0.078,base:-0.016,seed:81},
      {step:0.095, color:'#718c8b',lit:'#80948e', high:0.059,base:-0.020,seed:54}
    ];
    for(const r of ranges) {
      const relief=i=>{
        const a=i*r.step;
        const n=Math.abs((Math.sin(i*187.4+r.seed)*1951.132)%1);
        const ridge=(angle,width,h)=>h*Math.max(0,1-Math.abs(Math.atan2(Math.sin(a-angle),Math.cos(a-angle)))/width);
        const bulk=0.19+0.16*Math.pow(Math.cos(a*2.8+r.seed),2);
        return r.base+r.high*(bulk+0.22*n+ridge(-.39,.30,.66)+ridge(.18,.24,.41)+ridge(.53,.32,.63));
      };
      const crest=[];
      for(let i=Math.floor((yaw-1.35)/r.step);i<=Math.ceil((yaw+1.35)/r.step);i++) {
        const angle=i*r.step,alt=relief(i);
        crest.push({pos:direction(angle,alt),angle,alt});
      }
      fillShape(ctx,[...crest.map(p=>p.pos),direction(crest[crest.length-1].angle,-.085),direction(crest[0].angle,-.085)],r.color);
      for(let i=1;i<crest.length-1;++i) {
        const p=crest[i],next=crest[i+1];
        if(p.alt<=next.alt || p.alt<crest[i-1].alt) continue;
        fillShape(ctx,[p.pos,next.pos,direction(next.angle+r.step*.24,next.alt*.43),
          direction(next.angle+r.step*.62,-.024),direction(p.angle+r.step*.35,p.alt*.26),
          direction(p.angle+r.step*.16,p.alt*.56)],r.lit);
      }
    }
    const water=ctx.createLinearGradient(0,horizonAt(w/2),0,h);
    water.addColorStop(0,'#aec0ab');water.addColorStop(0.17,'#7bb5aa');
    water.addColorStop(0.47,'#509e9e');water.addColorStop(1,'#257f86');
    fillShape(ctx,[{x:0,y:horizonAt(0)},{x:w,y:horizonAt(w)},{x:w,y:h+1},{x:0,y:h+1}],water);
    if(sun.visible && sun.x>-w*.3 && sun.x<w*1.3) {
      const waterLine=horizonAt(sun.x);
      for(let i=1;i<66;i++) {
        const n=i/66,noise=Math.sin(i*382.83);
        const py=waterLine+6+n*n*h*.56,px=sun.x+noise*v.focal*(.012+n*.078);
        const wide=v.focal*(.0015+.030*n)*(.65+Math.cos(i*194.22)*.32);
        ctx.fillStyle='rgba(255,221,166,'+(.27*(1-n*.6))+')';
        ctx.fillRect(px-wide,py,wide*2,.45+n*1.65);
      }
    }
    return sun;
  }

  const ripples=[];
  const waveRng=randomSource(319);
  for(let i=0;i<760;i++) ripples.push({x:waveRng()*2200,z:waveRng()*1700,w:waveRng()*29+3,phase:waveRng()*TAU});
  function paintSea(ctx,v,t,sun) {
    const c=v.camera;
    const midX=c.x+Math.sin(v.yaw)*620,midZ=c.z+Math.cos(v.yaw)*620;
    const wrap=(n,period)=>((n%period)+period)%period;
    for(const w of ripples) {
      const x=midX+wrap(w.x-midX+1100,2200)-1100,z=midZ+wrap(w.z-midZ+850,1700)-850;
      const p=v.project(x,0.3,z);
      if (!p.visible || p.depth<20 || p.x<0 || p.x>v.width || p.y<0 || p.y>v.height) continue;
      const shine=Math.max(0,1-Math.abs(sun.x-p.x)/(v.width*.13+Math.max(0,p.y-v.horizon)*.3));
      const shimmer=.56+.44*Math.sin(w.phase+t*.7);
      ctx.fillStyle=shine>.36?'rgba(255,221,159,'+((.29+.42*shine)*shimmer)+')':'rgba(212,234,212,'+(.35*shimmer)+')';
      const ww=Math.min(70,w.w*p.scale)*(shine>.36?1.8:1);
      const hh=Math.max(.6,Math.min(2.3,p.scale*.47));
      ctx.beginPath();ctx.moveTo(p.x-ww*.5,p.y);ctx.lineTo(p.x+ww*.24,p.y-hh*.55);ctx.lineTo(p.x+ww*.5,p.y);ctx.lineTo(p.x-ww*.28,p.y+hh*.59);ctx.fill();
    }
  }

  let currentRunway, runwayFeatures=[];
  function mailLaunch(x,z,size,angle) {
    const f=[];
    const c=Math.cos(angle),s=Math.sin(angle);
    const p=(a,y,b)=>vertex(x+(a*c+b*s)*size,y*size,z+(-a*s+b*c)*size);
    polygon([p(-.23,.09,-.45),p(.23,.09,-.45),p(.22,.09,.3),p(0,.1,.58),p(-.22,.09,.3)],'#e3c8a3',f);
    polygon([p(-.23,.09,-.45),p(-.22,.09,.3),p(0,.1,.58),p(0,.015,.50),p(-.21,.01,.26),p(-.205,.015,-.43)],'#a15f4b',f);
    polygon([p(.23,.09,-.45),p(.22,.09,.3),p(0,.1,.58),p(0,.015,.5),p(.20,.01,.24),p(.20,.01,-.43)],'#375c61',f);
    polygon([p(-.14,.09,-.24),p(.14,.09,-.24),p(.14,.34,-.24),p(-.14,.34,-.24)],'#eed9b4',f,.2);
    polygon([p(.14,.09,-.24),p(.14,.09,.09),p(.14,.34,.09),p(.14,.34,-.24)],'#d8b18d',f,.2);
    polygon([p(-.17,.34,-.28),p(.17,.34,-.28),p(.17,.34,.11),p(-.17,.34,.11)],'#a95442',f,.3);
    polygon([p(-.10,.20,-.242),p(.1,.20,-.242),p(.1,.29,-.242),p(-.1,.29,-.242)],'#557476',f,.3);
    for(const side of [-1,1]) {
      polygon([p(side*.19,.001,-.35),p(side*.40,.001,-.68),p(side*.84,.001,-1.26),p(side*.64,.001,-1.15)],'#add0be',f);
    }
    return f;
  }
  const craft=[...mailLaunch(194,560,25,-.62),...mailLaunch(-177,1230,30,.9),...mailLaunch(-214,2860,22,.14),...mailLaunch(210,4030,28,.9)];
  function stripTower(f,x,y,z) {
    const p=(a,b,c)=>vertex(x+a,y+b,z+c);
    const level=(a,b,width,bottom,top,front,side)=>{
      polygon([p(-a,bottom,-a),p(a,bottom,-a),p(b,top,-b),p(-b,top,-b)],front,f);
      for(const sign of [-1,1]) polygon([p(sign*a,bottom,-a),p(sign*a,bottom,a),p(sign*b,top,b),p(sign*b,top,-b)],side,f);
      polygon([p(-b,top,-b),p(b,top,-b),p(b,top,b),p(-b,top,b)],width,f,.25);
    };
    level(4.7,4,'#9c9c85',0,14,'#d7c5a5','#a7ad96');
    level(7.1,7.1,'#c4b59a',14,15.3,'#6c7873','#677a76');
    level(4.8,5.9,'#718888',15.3,21,'#4e7277','#71938f');
    polygon([p(-2.9,15.7,-4.95),p(-1.9,15.7,-4.95),p(-2.1,20.9,-5.95),p(-3.2,20.9,-5.95)],'#9ba99b',f,.25);
    level(7.1,6.1,'#c77c60',21,22.3,'#ab664e','#835e54');
    polygon([p(.25,22.3,0),p(1.1,22.3,0),p(.85,28,0),p(.56,28,0)],'#596565',f);
  }
  function windsock(f,x,y,z) {
    const p=(a,b,c=0)=>vertex(x+a,y+b,z+c);
    polygon([p(-.38,0),p(.38,0),p(.26,11),p(-.26,11)],'#665f55',f);
    const socks=['#c86443','#f5dcc0','#c86443','#f5dcc0','#c86443'];
    for(let i=0;i<5;++i) {
      const end=i+1;
      polygon([p(i*1.55,11.7-i*.3,i*.22),p(end*1.55,11.7-end*.3,end*.22),
        p(end*1.55,9.5-end*.01,end*.22),p(i*1.55,9.5-i*.01,i*.22)],socks[i],f,.2);
    }
  }
  function buildRunway(r) {
    const foundation=[],surface=[],markings=[],facilities=[];
    const {x,z,length:l,width:w,y}=r;
    const ground=(a,b,h=0)=>vertex(x+a,y+h,z+b);
    // Break the long deck into bays so strips and objects share realistic depth order.
    const segment=28;
    for(let d=-45;d<l+45;d+=segment) {
      const e=Math.min(l+45,d+segment);
      const tip=at=>Math.min(1,Math.max(.12,(at+47)/36),Math.max(.12,(l+47-at)/40));
      const wa=w*(1.37+.08*Math.sin(d*.03)),wb=w*(1.37+.08*Math.sin(e*.03));
      polygon([ground(-wa*tip(d),d,-.7),ground(wa*tip(d),d,-.7),ground(wb*tip(e),e,-.7),ground(-wb*tip(e),e,-.7)],'#97a27c',foundation);
      for(const side of [-1,1]) polygon([ground(side*wa*tip(d),d,-.7),ground(side*wb*tip(e),e,-.7),vertex(x+side*(wb*tip(e)+6),.15,z+e),vertex(x+side*(wa*tip(d)+6),.15,z+d)],'#938c78',foundation);
    }
    const stripe=(a,b,d,e,color,h=0.22,priority=1)=>polygon([ground(a,d,h),ground(b,d,h),ground(b,e,h),ground(a,e,h)],color,h===0?surface:markings,priority);
    for(let d=0;d<l;d+=16) {
      const e=Math.min(l,d+16);
      stripe(-w*.5,w*.5,d,e,'#4f6267',0,0.25);
      for(const sign of [-1,1]) stripe(sign*w*.46-w*.006,sign*w*.46+w*.006,d,e,'#e4d8b4',.15);
      if(Math.round(d/16)%2===0 && d>54 && d<l-30) stripe(-.65,.65,d+1,Math.min(e,d+13),'#f2dfb6',.24,2);
      if(Math.round(d/16)%2===0) for(const sign of [-1,1]) stripe(sign*w*.53-.65,sign*w*.53+.65,d,d+1.5,'#ffdaa0',.34,2);
    }
    for(const d of [4,l-20]) for(let i=-3;i<=3;i++) if(i) stripe(i*w*.11-w*.023,i*w*.11+w*.023,d,d+12,'#eee4c4',.3,2);
    // 36 marks the north-facing approach, in the ground plane.
    for(const [offset,raw] of [[-8,'111001111001111'],[2,'111100111101111']]) {
      for(let i=0;i<15;i++) if(raw[i]==='1') {
        const a=offset+(i%3)*2.2,d=43-Math.floor(i/3)*3.2;
        stripe(a,a+2.21,d,d+3.21,'#f2e1c3',.3,2);
      }
    }
    for(let n=0;n<2;n++) house(facilities,x+w*.96,y-.4,z+142+n*49,22,35,n%3);
    stripTower(facilities,x+w*.87,y-.4,z+85);
    windsock(facilities,x-w*.68,y-.4,z+32);
    return [foundation,surface,markings,facilities];
  }
  let frameId=0;
  function clipAndPaint(ctx,v,pts,color) {
    const pp=pts.map(p=>{
      if(p.frame!==frameId) {p.frame=frameId;p.screen=v.project(p.x,p.y,p.z);}
      return p.screen;
    });
    if(pp.every(p=>p.visible)) {
      if(pp.every(p=>p.x<0) || pp.every(p=>p.x>v.width) || pp.every(p=>p.y<0) || pp.every(p=>p.y>v.height)) return;
      fillShape(ctx,pp,color);
      return;
    }
    if(!pp.some(p=>p.visible)) return;
    const clipped=[];
    for(let i=0;i<pts.length;i++) {
      const j=(i+1)%pts.length;
      if(pp[i].visible) clipped.push(pp[i]);
      if(pp[i].visible!==pp[j].visible) {
        const f=clamp((4.02-pp[i].depth)/(pp[j].depth-pp[i].depth),0,1);
        clipped.push(v.project(mix(pts[i].x,pts[j].x,f),mix(pts[i].y,pts[j].y,f),mix(pts[i].z,pts[j].z,f)));
      }
    }
    fillShape(ctx,clipped,color);
  }
  function paintTree(ctx,v,t) {
    const root=v.project(t.x,t.y,t.z),tip=v.project(t.x,t.y+t.h,t.z);
    if(!root.visible || !tip.visible || root.x < -30 || root.x > v.width+30) return;
    const hh=Math.hypot(tip.x-root.x,tip.y-root.y);
    if(hh<1.5) return;
    const dx=(root.x-tip.x)/hh,dy=(root.y-tip.y)/hh;
    const at=(k,r)=>({x:tip.x+(dx*k+dy*r)*hh,y:tip.y+(dy*k-dx*r)*hh});
    fillShape(ctx,[tip,at(.49,.13),at(.45,.072),at(.68,.19),at(.65,.115),at(.88,.24),at(.92,.07),at(1,0),at(.91,-.06),at(.86,-.21),at(.62,-.11),at(.65,-.16),at(.45,-.08),at(.47,-.12)],t.color);
  }
  function draw(ctx,v,s) {
    frameId++;
    const sun=paintSky(ctx,v);
    paintSea(ctx,v,s.t||0,sun);
    if(s.runway && (currentRunway!==s.runway && (!currentRunway || ['x','z','length','width','y'].some(k=>currentRunway[k]!==s.runway[k])))) {
      currentRunway=s.runway;
      runwayFeatures=buildRunway(s.runway);
    }
    const list=[],sx=Math.sin(v.yaw),sz=Math.cos(v.yaw);
    const c=v.camera,frustum=v.width/(2*v.focal)+.22+Math.abs(v.pitch)*.18;
    const add=(f,tree=false)=>{
      const dx=f.x-c.x,dz=f.z-c.z;
      const depth=dx*sx+dz*sz;
      if(depth < -170 || depth>4900 || Math.abs(dx*sz-dz*sx)>Math.max(0,depth)*frustum+185) return;
      list.push({f,depth:depth-(f.priority||0),tree});
    };
    for(const island of islands) {
      const depth=(island.x-c.x)*sx+(island.z-c.z)*sz;
      const rad=Math.max(island.rx,island.rz)*1.25;
      if(depth+rad<0 || depth-rad>4700 || Math.abs((island.x-c.x)*sz-(island.z-c.z)*sx) > (depth+rad)*1.45+rad) continue;
      for(const f of island.faces) add(f);
      if(depth<1950) for(const tr of island.trees) add(tr,true);
    }
    for(const f of craft) add(f);
    if(s.runway) {
      const f={x:s.runway.x,z:s.runway.z+s.runway.length/2,runway:true};
      list.push({f,depth:(f.x-c.x)*sx+(f.z-c.z)*sz});
    }
    list.sort((a,b)=>b.depth-a.depth);
    for(const el of list) {
      if(el.f.runway) {
        for(const layer of runwayFeatures) for(const f of layer) clipAndPaint(ctx,v,f.pts,f.color);
      } else if(el.tree) paintTree(ctx,v,el.f);
      else clipAndPaint(ctx,v,el.f.pts,el.depth>1850?el.f.far:el.depth>880?el.f.mid:el.f.color);
    }
  }
  function heightAt(x,z) {
    let surface=0;
    for(const island of islands) surface=Math.max(surface,surfaceOf(island,x,z));
    if(currentRunway && z>=currentRunway.z-30 && z<=currentRunway.z+currentRunway.length+30 && Math.abs(x-currentRunway.x)<currentRunway.width*1.25) surface=Math.max(surface,currentRunway.y);
    return surface;
  }
  const coastlines = Object.freeze(islands.map(island => island.coastline));
  return {draw,heightAt,coastlines};
})();
