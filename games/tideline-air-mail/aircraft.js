/* The PT-07 is built in metres, nose toward +z. Paint and glazing sit on the skin. */
window.Aircraft = (() => {
  const tau = Math.PI * 2;
  const cream = '#ffedbd';
  const vermilion = '#eb5136';
  const navy = '#223d43';
  const mesh = [];
  const topcoat = [];

  function face(points, color, bias = 0) {
    mesh.push({points, color, bias});
  }

  function seam(points, color, width = 0.025, bias = 0.06) {
    mesh.push({points, color, width, bias});
  }

  function tint(hex, light) {
    const n = parseInt(hex.substring(1), 16);
    const channel = (shift) => Math.min(255, Math.round(((n >> shift) & 255) * light));
    return 'rgb(' + channel(16) + ',' + channel(8) + ',' + channel(0) + ')';
  }

  // Oval cross-sections let the camera see the mail hold taper into the rudder.
  function loft(centerX, rings, paint, sections = 14) {
    const vertex = (r, a) => [
      centerX + r[1] * Math.sin(a),
      r[3] + r[2] * Math.cos(a),
      r[0]
    ];
    for (let j = 1; j < rings.length; j++) {
      const a = rings[j - 1], b = rings[j];
      for (let i = 0; i < sections; i++) {
        const p = i * tau / sections, q = (i + 1) * tau / sections;
        const mid = (p + q) / 2;
        const light = 0.74 + 0.17 * Math.cos(mid) - 0.16 * Math.sin(mid);
        face([vertex(a,p),vertex(a,q),vertex(b,q),vertex(b,p)],
          tint(paint(j, mid),light));
      }
    }
  }

  const wingStations = [
    [0.55, 1.65, -1.02, 0.03], [2.6, 1.70, -1.08, 0.08],
    [3.5, 1.56, -1.10, 0.17], [5.7, 1.18, -1.00, 0.34],
    [7.6, 0.84, -0.78, 0.51], [8.4, 0.56, -0.59, 0.58],
    [8.65, 0.19, -0.39, 0.59]
  ];

  function wingSkin(span, chord, side) {
    let k = 1;
    while (k < wingStations.length - 1 && span > wingStations[k][0]) k++;
    const a = wingStations[k-1], b = wingStations[k];
    const f = (span - a[0]) / (b[0] - a[0]);
    const lerp = (i) => a[i] + (b[i] - a[i]) * f;
    const camber = Math.sin(Math.PI * chord) * (0.14 - span * 0.006);
    return [side * span, lerp(3) + camber, lerp(1) * (1-chord) + lerp(2) * chord];
  }

  function paintWing(side) {
    const strips = [
      [0.55,2.6,'#ed583b'],[2.6,3.5,'#ee6242'],[3.5,4.0,'#ffdf99'],
      [4.0,4.21,'#b63d2d'],[4.21,5.7,'#ffecc2'],[5.7,7.6,'#ffeac0'],
      [7.6,7.83,'#334d51'],[7.83,8.4,'#f35b3c'],[8.4,8.65,'#cf432e']
    ];
    for (const [l,r,paint] of strips) {
      for (const [a,b,light] of [[0,.16,1.035],[.16,.73,1],[.73,1,.91]]) {
        face([wingSkin(l,a,side),wingSkin(r,a,side),wingSkin(r,b,side),wingSkin(l,b,side)],
          tint(paint,light * (side < 0 ? 1 : .97)));
      }
      const edge = [wingSkin(l,1,side),wingSkin(r,1,side)];
      const under = edge.map(p => [p[0],p[1]-.085,p[2]+.02]);
      face([...edge,...under.reverse()],'#743e35');
    }
    const ink = (points,color,width) => topcoat.push({points,color,width});
    ink([4.35,5.7,7.6,8.32].map(x=>wingSkin(x,.76,side)), '#98856a', .024);
    for (const x of [4.35,5.74,7.2]) {
      ink([.11,.28,.48,.76,.98].map(c=>wingSkin(x,c,side)), '#c3ad89', .019);
      for (const c of [.20,.36,.52,.66,.90]) {
        ink([wingSkin(x-.055,c,side),wingSkin(x-.04,c,side)],'#a88f72',.025);
      }
    }
    if(side>0) {
      // Registration is painted on the wing in airframe coordinates.
      const glyphs = [
        [[0,1],[0,0],[.82,0],[1,.18],[1,.45],[.76,.53],[0,.53]],
        [[0,0],[1,0],[.5,0],[.5,1]], [[0,.47],[.8,.47]],
        [[.22,0],[.78,0],[1,.18],[1,.82],[.78,1],[.22,1],[0,.82],[0,.18],[.22,0]],
        [[0,0],[1,0],[.20,1]]
      ];
      glyphs.forEach((glyph,i)=>ink(glyph.map(([x,y])=>
        wingSkin(4.65+i*.49+x*.32,.27+.40*y,side)), '#3c5353', .067));
      return;
    }
    // Roundel is an original flying-envelope insignia with the paper fold in red.
    const outer = [], inner = [];
    for(let j=0;j<30;j++){
      const a = tau*j/30;
      outer.push(wingSkin(6.52+Math.cos(a)*.53,.46+Math.sin(a)*.255,side));
      inner.push(wingSkin(6.52+Math.cos(a)*.43,.46+Math.sin(a)*.21,side));
    }
    face(outer,'#b84232',.08);
    face(inner,cream,.10);
    const stamp = (u,v) => wingSkin(6.52+u,.46+v,side);
    face([stamp(-.33,.04),stamp(-.04,.02),stamp(.24,-.14),stamp(.14,.10),stamp(-.04,.13)],navy,.14);
    seam([stamp(-.23,.05),stamp(-.03,.06),stamp(.17,-.08)],'#ffdb9b',.02,.18);
  }

  function buildAirframe() {
    paintWing(-1);
    paintWing(1);
    const hull = [
      [-5.1,.10,.20,.20],[-4.45,.25,.33,.22],[-3.45,.35,.45,.16],
      [-2.0,.52,.64,.17],[-.7,.72,.78,.16],[1.00,.77,.83,.16],
      [2.4,.67,.76,.14],[3.40,.53,.52,.09],[4.0,.25,.37,.06],[4.19,.04,.13,.06]
    ];
    loft(0,hull,(j,a)=>{
      if (Math.cos(a)<-.36) return '#5b6260';
      if (j<4 && Math.cos(a)>.89) return '#f7d299';
      if (Math.cos(a)>.96 && j>=4) return '#fa9c66';
      if (Math.cos(a)>.1 && Math.cos(a)<.47) return '#ffdf9f';
      return vermilion;
    },16);
    // Greenhouse flight deck with separate panes and structural bows.
    const glass = [[-.85,.30,.13,.81],[-.35,.52,.38,.86],
      [.06,.58,.46,.86],[.18,.59,.47,.86],[1.22,.57,.42,.85],
      [1.34,.56,.42,.82],[1.94,.43,.22,.77],[2.18,.27,.10,.74]];
    loft(0,glass,(j,a)=>{
      if(j===3 || j===5 || Math.cos(a)<.12) return '#ffd6a2';
      if(Math.cos(a)>.80) return '#8ab6ab';
      return Math.sin(a)<0 ? '#476d70' : '#27474e';
    });
    for (const side of [-1,1]) {
      // Broad stabilizers and their dark inset elevators.
      const tail = [[.10,.35,-3.64],[1.15,.43,-3.67],[2.39,.5,-4.13],
        [2.6,.50,-4.43],[2.42,.51,-4.67],[.22,.47,-4.91]]
        .map(p=>[p[0]*side,p[1],p[2]]);
      face(tail,side<0?'#ffe5b4':'#ead3a7');
      face([[1.9*side,.5,-3.95],[2.39*side,.51,-4.13],[2.60*side,.52,-4.43],
        [2.42*side,.52,-4.67],[1.90*side,.52,-4.73]],vermilion,.03);
      seam([[.36*side,.52,-4.54],[1.8*side,.54,-4.44],[2.4*side,.54,-4.40]],'#ad8b72');
      // Nacelles use a dark cowl band, pale mounting ring and tapered fairing.
      loft(2.75*side,[[-1.70,.08,.12,.20],[-1.25,.30,.34,.29],
        [-.48,.44,.48,.39],[.75,.51,.56,.42],[1.68,.55,.55,.45],
        [1.79,.56,.56,.45],[2.42,.52,.50,.45],[2.52,.41,.42,.45],
        [2.60,.14,.18,.45]],(j,a)=>{
          if(j===5) return '#ffe6bb';
          if(j===7 || j===8) return navy;
          return Math.cos(a)>.88 ? '#fc9a63' : '#e45137';
        });
    }
    // Registration bands wrap continuously over both faces and the rudder edge.
    const fin = [
      [.42,-3.14,-5.03,.18], [1.02,-3.63,-5.00,.145],
      [1.58,-3.97,-4.96,.13], [1.78,-4.08,-4.95,.115],
      [1.94,-4.16,-4.94,.105], [2.13,-4.28,-4.93,.095],
      [2.30,-4.56,-4.84,.06]
    ];
    const colors=[vermilion,vermilion,cream,navy,cream,vermilion];
    const section=([h,le,te,w])=>[[0,h,le],[-w,h,le-.19],[-w*.55,h,te],
      [w*.55,h,te],[w,h,le-.19]];
    for(let i=1;i<fin.length;i++) {
      const from=section(fin[i-1]),to=section(fin[i]);
      for(let j=0;j<from.length;j++) {
        const next=(j+1)%from.length;
        face([from[j],from[next],to[next],to[j]],tint(colors[i-1],[1.05,.98,.81,.87,.96][j]));
      }
    }
    face(section(fin.at(-1)),'#f5895d');
    seam([[0,.97,-1.2],[0,.70,-2.75],[0,.51,-3.30]],'#ffe5b7',.042);
  }

  function makePlaneView(view,s) {
    const w = view.width, h = view.height;
    const size = Math.min(w*.0231,h*.044);
    const bank = -(s.bank||0) + (view.roll||0);
    const cameraOffset = Math.atan2(Math.sin((view.yaw||0)-(s.heading||0)),Math.cos((view.yaw||0)-(s.heading||0)));
    const side = .22 + Math.max(-.80,Math.min(.80,cameraOffset));
    const pitch = .61 + Math.max(-.28,Math.min(.28,(s.pitch||0)*.55)) + (s.lookY||0)*.10;
    const cs=Math.cos(side),ss=Math.sin(side),cb=Math.cos(bank),sb=Math.sin(bank);
    const cp=Math.cos(pitch),sp=Math.sin(pitch);
    const cx=w*.5 - Math.sin(side-.22)*w*.095, cy=h*.647;
    return ([x,y,z]) => {
      const bx=x*cb-y*sb, by=x*sb+y*cb;
      const xx=bx*cs-z*ss, zz=bx*ss+z*cs;
      const depth=zz*cp-by*sp;
      const k=size*30/(30+depth);
      return {x:cx+xx*k,y:cy-(by*cp+zz*sp)*k,depth,k};
    };
  }

  function path(ctx,points,close=true) {
    ctx.beginPath();
    ctx.moveTo(points[0].x,points[0].y);
    for(let i=1; i<points.length;i++) ctx.lineTo(points[i].x,points[i].y);
    if(close) ctx.closePath();
  }

  function renderGeometry(ctx,project,s) {
    const commands = mesh.map(op=>{
      const pts=op.points.map(project);
      return {op,pts,d:pts.reduce((a,p)=>a+p.depth,0)/pts.length-op.bias};
    });
    for(const side of [-1,1]) {
      const pts=[];
      for(let i=0;i<40;i++) {
        const a=i*tau/40;
        pts.push(project([2.75*side+Math.cos(a)*1.12,.45+Math.sin(a)*1.12,2.65]));
      }
      commands.push({op:{color:'rgba(223,224,194,.09)'},pts,d:pts[0].depth+.15});
      const spin=s.t*(22+18*(s.throttle||0))*(side<0?1:-1);
      for(let i=0;i<3;i++) {
        const a=spin+i*tau/3;
        const blade = [[.12,-.08],[1.07,-.05],[1.11,.04],[.30,.11]].map(([r,t])=>
          project([2.75*side+Math.cos(a)*r-Math.sin(a)*t,.45+Math.sin(a)*r+Math.cos(a)*t,2.68]));
        commands.push({op:{color:s.speed<1?'#4d5350':'rgba(74,81,74,.22)'},pts:blade,d:blade[0].depth+.12});
      }
      if (s.phase==='rollout' || s.phase==='approach' && s.y<75) {
        const x=side*2.75;
        const hub=project([x,-1.20,.38]);
        const wheel = [];
        for(let i=0;i<22;i++) {
          const a=i*tau/22;
          wheel.push(project([x+.12*side,-1.20+.32*Math.sin(a),.38+.37*Math.cos(a)]));
        }
        commands.push({op:{color:'#293733'},pts:wheel,d:hub.depth});
        commands.push({op:{color:'#e0cfad',width:.12},pts:[[x,-.09,.7],[x,-1.2,.38]].map(project),d:hub.depth+.02});
      }
    }
    commands.sort((a,b)=>b.d-a.d);
    ctx.lineJoin='round';
    ctx.lineCap='round';
    for(const {op,pts} of commands) {
      path(ctx,pts,!op.width);
      if(op.width) {
        ctx.strokeStyle=op.color;
        ctx.lineWidth=Math.max(.55,op.width*pts[0].k);
        ctx.stroke();
      } else {
        ctx.fillStyle=op.color;
        ctx.fill();
        // Half-pixel bleed seals antialias seams between adjacent skin panels.
        if(!op.color.startsWith('rgba')) {
          ctx.lineWidth=.58;
          ctx.strokeStyle=op.color;
          ctx.stroke();
        }
      }
    }
  }

  function airframeDetails(ctx,project) {
    const line=(points,paint,width) => {
      const pts=points.map(project);
      path(ctx,pts,false);
      ctx.strokeStyle=paint;
      ctx.lineWidth=Math.max(.51,pts[0].k*width);
      ctx.stroke();
    };
    for(const {points,color,width} of topcoat) line(points,color,width);
    for(const sign of [-1,1]) {
      const x=2.75*sign;
      // Cowl latch and four separate exhaust louvers on each radial engine.
      for (let i=0; i<4; i++) {
        const z=.40-i*.16, y=.87-i*.017;
        line([[x-.18,y,z+.02],[x-.09,y+.065,z],[x+.17,y+.02,z]],'#a14932',.060);
        line([[x-.16,y+.028,z-.05],[x+.14,y+.042,z-.05]],'#f8a16f',.024);
      }
      line([[x-.23,.91,1.75],[x,.999,1.75],[x+.21,.92,1.75]],'#fff0c0',.047);
      line([[x+.32,.72,.91],[x+.29,.76,.68]],'#3a4847',.080);
    }
    // Two bright narrow reflections give the glazed cabin a raised section.
    line([[-.43,1.10,-.12],[-.44,1.16,.07]],'#e1d9ac',.052);
    line([[-.47,1.10,.27],[-.45,1.10,1.02]],'#aecab5',.055);
    line([[-.18,.94,-1.12],[-.13,.88,-1.55],[.11,.89,-1.55],[.16,.94,-1.12]],'#8f503d',.031);
    line([[0,.93,-1.51],[0,1.55,-1.74]],'#394d4d',.045);
    line([[0,1.55,-1.74],[0,2.15,-4.49]],'#716c59',.015);
  }

  function wingtipVapour(ctx,project,s) {
    const strength = Math.min(.45, Math.max(0,(Math.abs(s.bank||0)-.08)*.78 + (s.brake ? .10 : 0)));
    if (strength<.035 || s.speed<32) return;
    for (const side of [-1,1]) {
      const pts=[];
      for(let i=0;i<10;i++) {
        const drift=Math.sin(s.t*2-i*.37)*.015*i;
        pts.push(project([side*(8.55-i*.028)+drift, .61-i*.025, -.17-i*.47]));
      }
      path(ctx,pts,false);
      const fade=ctx.createLinearGradient(pts[0].x,pts[0].y,pts[9].x,pts[9].y);
      fade.addColorStop(0,'rgba(255,244,207,' + strength + ')');
      fade.addColorStop(1,'rgba(255,244,207,0)');
      ctx.strokeStyle=fade;ctx.lineWidth=1.4;ctx.stroke();
    }
  }

  function drawApproachShadow(ctx,project,view,s) {
    if(!s.runway || s.z < s.runway.z-420 || s.z > s.runway.z+s.runway.length+150) return;
    const clearance=Math.max(0,s.y - s.runway.y);
    if(clearance>43) return;
    const opacity=.26*(1-clearance/44);
    const lift=Math.min(view.height*.29,clearance*view.height*.0045);
    const dx=-clearance*view.width*.0015;
    const sil=[[-8.4,.3],[-3,1.8],[-2.7,2.7],[-2.4,1.8],[-.7,1.65],
      [-.56,3.45],[0,4.19],[.56,3.45],[.7,1.65],[2.4,1.8],[2.7,2.7],
      [3,1.8],[8.4,.3],[8.6,-.4],[.55,-1],[.20,-3.5],[2.5,-4.24],
      [2.4,-4.67],[.16,-4.76],[0,-5.12],[-.16,-4.76],[-2.4,-4.67],
      [-2.5,-4.24],[-.20,-3.5],[-.55,-1],[-8.6,-.4]];
    const pts=sil.map(([x,z])=>{
      const p=project([x,0,z]);
      return {x:p.x+dx,y:p.y+lift};
    });
    path(ctx,pts);
    ctx.fillStyle='rgba(29,49,46,'+opacity+')';ctx.fill();
  }

  function glow(ctx,x,y,r,color) {
    ctx.save();
    ctx.shadowColor=color;
    ctx.shadowBlur=r*3.0;
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fill();
    ctx.restore();
  }

  function draw(ctx,view,s) {
    const project=makePlaneView(view,s);
    ctx.save();
    drawApproachShadow(ctx,project,view,s);
    wingtipVapour(ctx,project,s);
    renderGeometry(ctx,project,s);
    airframeDetails(ctx,project);
    for(const side of [-1,1]) {
      const tip=project([8.58*side,.64,-.16]);
      glow(ctx,tip.x,tip.y,Math.max(1.3,tip.k*.072),side<0?'#ff7152':'#a2ffce');
    }
    ctx.restore();
  }

  function gatePoint(g,a,r,z) {
    return [g.x+Math.cos(a)*r,g.y+Math.sin(a)*r,g.z+z];
  }

  function drawRelay(ctx,view,g,n,active,t) {
    const point=(a,r,z=0)=>view.project(...gatePoint(g,a,r,z));
    const center=view.project(g.x,g.y,g.z);
    if(!center.visible || center.depth-g.r*.5<6) return;
    const radius=g.r*center.scale;
    if(radius<2 || center.x < -radius*1.5 || center.x > view.width+radius*1.5) return;
    const front=g.r*.028, outer=g.r, inner=g.r*.940;
    const sectors=radius>44?72:36;
    const paths = [];
    const sideLength=sectors/4;
    for(let j=0;j<sectors;j++) {
      const a=j*tau/sectors,b=(j+1)*tau/sectors;
      const A=point(a,outer,-front),B=point(b,outer,-front);
      const C=point(b,inner,-front),D=point(a,inner,-front);
      const E=point(a,inner,front),F=point(b,inner,front);
      const band=(j+1)%sideLength;
      const trim=band<sideLength*.25;
      const gasket=band===Math.round(sideLength*.25);
      const paint=gasket?'#465756':trim?'#ffe7b6':active?'#ff7549':'#c08263';
      const daylight=.91+.09*Math.sin(a-.10);
      paths.push({p:[D,C,F,E],color:active?'#a64f37':'#876556'});
      paths.push({p:[A,B,C,D],color:tint(paint,daylight)});
    }
    // Two separate moorings leave the flight path and its approach sightline open.
    for(const sign of [-1,1]) {
      const anchor=view.project(g.x+sign*g.r*1.65,1,g.z);
      if(!anchor.visible) continue;
      const pin=point(-Math.PI/2+sign*.92,outer);
      const br=Math.max(.8,radius*.059);
      ctx.strokeStyle='rgba(47,77,76,.48)';
      ctx.lineWidth=Math.max(.65,radius*.0075);
      path(ctx,[pin,anchor],false);ctx.stroke();
      if(br>2.5) {
        ctx.beginPath();
        ctx.ellipse(anchor.x,anchor.y+br*.18,1.47*br,.23*br,0,0,tau);
        ctx.strokeStyle='rgba(215,224,190,.72)';ctx.lineWidth=.95;ctx.stroke();
      }
      const buoy=[
        {x:anchor.x-br,y:anchor.y},{x:anchor.x-br*.68,y:anchor.y-br*.45},
        {x:anchor.x+br*.65,y:anchor.y-br*.48},{x:anchor.x+br,y:anchor.y},
        {x:anchor.x+br*.58,y:anchor.y+br*.25},{x:anchor.x-br*.58,y:anchor.y+br*.25}
      ];
      path(ctx,buoy);ctx.fillStyle='#d1774e';ctx.fill();
      ctx.strokeStyle='#ffdf99';ctx.lineWidth=Math.max(.6,br*.16);
      path(ctx,[buoy[1],buoy[2]],false);ctx.stroke();
      if(br>3) {
        ctx.fillStyle='#5f6655';ctx.fillRect(anchor.x-br*.14,anchor.y-br*.90,br*.28,br*.44);
        ctx.fillStyle='#ffdb9a';ctx.fillRect(anchor.x-br*.16,anchor.y-br,br*.32,br*.17);
      }
    }
    for(const p of paths) {
      path(ctx,p.p);
      ctx.fillStyle=p.color;
      ctx.fill();
      ctx.strokeStyle=p.color;ctx.lineWidth=.55;ctx.stroke();
    }
    if(active && radius>14) {
      for(let i=0;i<4;i++) {
        const p=point(i*Math.PI/2,outer*1.01,-front);
        glow(ctx,p.x,p.y,Math.max(1.4,radius*.018),'#fff9b9');
      }
      // A painted relay number on a steel sign fixed to the frame.
      if(radius>45 && radius<view.height*.72) {
        const top=point(Math.PI/2,outer);
        const bw=Math.min(51,radius*.34), bh=bw*.54;
        ctx.fillStyle='#384c49';
        ctx.strokeStyle='#f7cc91';ctx.lineWidth=Math.max(1,bw*.043);
        ctx.fillRect(top.x-bw*.5,top.y-bh,bw,bh);
        ctx.strokeRect(top.x-bw*.5,top.y-bh,bw,bh);
        ctx.fillStyle=cream;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='bold '+(bh*.86)+'px monospace';
        ctx.fillText(String(n+1).padStart(2,'0'),top.x,top.y-bh*.47);
        if(radius>75) for(const sign of [-1,1]) {
          const bolt=point(Math.PI/2+sign*.21,outer*.97,-front);
          glow(ctx,bolt.x,bolt.y,Math.min(2,radius*.011),'#fcdd93');
        }
      }
    }
  }

  function drawGates(ctx,view,s) {
    ctx.save();
    for(let n=Math.min(s.gates.length-1,s.gateIndex+2);n>=s.gateIndex;n--) {
      drawRelay(ctx,view,s.gates[n],n,n===s.gateIndex,s.t);
    }
    ctx.restore();
  }
  buildAirframe();
  return {draw,drawGates};
})();
