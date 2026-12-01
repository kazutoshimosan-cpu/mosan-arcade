/* Interactive obstacles use the darkest ink on the field. Their feet line up with
   the running track, except for corn, which is placed by its collectible centre. */
window.Props = (() => {
  const outline = '#263c3b';
  const paths = new Map();
  function p(c,d,fill,edge,width=3) {
    let s=paths.get(d);
    if(!s){ s=new Path2D(d); paths.set(d,s); }
    if(fill){ c.fillStyle=fill; c.fill(s); }
    if(edge){ c.strokeStyle=edge; c.lineWidth=width; c.stroke(s); }
  }
  function dot(c,x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function stripe(c,x,y,x2,y2,color,width=2) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(x2,y2); c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  function shadow(c,w) {
    c.beginPath(); c.ellipse(0,-1,w,5,0,0,Math.PI*2); c.fillStyle='rgba(34,46,39,.24)'; c.fill();
  }

  function bale(c) {
    shadow(c,58);
    p(c,'M-48 -44 Q-46 -57 -34 -60 Q-24 -64 -14 -61 Q-5 -64 4 -61 Q17 -63 27 -60 Q40 -65 48 -54 Q59 -36 52 -12 Q50 -1 39 -1 L-34 -2 Q-49 -3 -48 -14 Z','#dda04e',outline,3.6);
    p(c,'M-47 -44 Q-46 -57 -33 -60 Q-20 -62 -14 -59 Q-4 -63 6 -60 Q24 -62 36 -59 Q28 -55 25 -47 Q-7 -50 -47 -44 Z','#f5ca7b');
    for(let i=0;i<7;i++){
      const y=-42+i*5.6;
      stripe(c,-43,y,-30+i%3*6,y-1,'#9e663a',1.5);
      stripe(c,-14+i%2*7,y+1,18+i%4*2,y-1,'#f4c46a',2.6);
    }
    p(c,'M28 -48 Q35 -61 43 -58 Q56 -50 54 -29 Q55 -10 47 -5 Q32 2 27 -14 Q21 -31 28 -48 Z','#d39950',outline,2.8);
    p(c,'M32 -47 Q40 -61 47 -44 Q54 -24 46 -11 Q37 -2 32 -19 Q25 -37 34 -46 Q43 -54 46 -36 Q50 -19 42 -15 Q34 -15 33 -30 Q32 -42 38 -42 Q43 -40 43 -31 Q44 -23 39 -24 Q37 -26 38 -31',null,'#a86b37',2.2);
    p(c,'M33 -48 Q39 -56 43 -50 M33 -13 Q37 -6 42 -9 M39 -36 L40 -30',null,'#f4cb78',2);
    p(c,'M-28 -45 Q-27 -55 -18 -61 L-13 -61 Q-23 -55 -23 -45 L-20 -4 L-25 -4 Z M7 -47 Q8 -57 16 -61 L21 -61 Q13 -55 12 -46 L15 -4 L10 -3 Z','#59614f');
    p(c,'M-26 -44 L-23 -8 M10 -44 L12 -7',null,'#d1bf86',1.1);
    p(c,'M-43 -48 L-54 -54 M-40 -50 L-46 -58 M-36 -5 L-45 1 M44 -54 L53 -60 M-31 -59 L-34 -66 M24 -60 L28 -65 M-44 -19 L-53 -17 M48 -11 L55 -7',null,'#b47a40',2);
  }

  function cover(c) {
    shadow(c,59);
    p(c,'M-51 -44 Q-61 -78 -49 -86 Q-34 -81 -27 -51 Q-37 -92 -21 -98 Q-8 -84 -11 -59 Q1 -106 14 -99 Q16 -85 7 -61 Q28 -98 38 -84 Q31 -59 19 -49 Q49 -77 55 -60 Q51 -44 37 -38 Z','#517b63',outline,3.5);
    p(c,'M-38 -48 L-47 -77 M-16 -49 L-21 -87 M-1 -44 L11 -90 M16 -43 L33 -76 M27 -43 L47 -58',null,'#a6ae74',2);
    p(c,'M-53 -49 L39 -48 L52 -40 L49 -3 L-42 0 L-51 -7 Z','#b28050',outline,3.5);
    p(c,'M-51 -43 L-42 -38 L47 -38 M-43 -34 L-42 -6 M-41 -21 L47 -23',null,'#725c43',3);
    p(c,'M-41 -38 L-33 -39 L16 -4 L7 -4 Z M-39 -2 L34 -38 L44 -38 L-26 -2 Z','#d4a269','#75654a',1.5);
    for(const x of [-43,42]) { dot(c,x,-34,1.8,outline); dot(c,x,-8,1.8,outline); }
  }

  function carvingKnife(c,t) {
    shadow(c,67);
    const swing=Math.sin(t*3.2);
    // The turkey meets the point first. Engraved speed lines stay off the ducking path.
    c.save(); c.scale(-1,1); c.translate(0,-102+swing*3); c.rotate(swing*.07);
    p(c,'M-70 -8 Q-59 -13 -46 -11 L-22 -9 L-18 5 L-45 8 Q-58 13 -69 9 Z','#774e3c',outline,4);
    p(c,'M-60 -7 L-27 -6 M-62 5 L-44 2',null,'#b67a50',2.3);
    dot(c,-58,-1,3,'#e9bc76'); dot(c,-34,-2,2.6,'#e9bc76');
    p(c,'M-22 -12 L-15 -13 L-11 9 L-20 11 Z','#d4b776',outline,3);
    p(c,'M-15 -11 Q15 -8 63 -14 L80 -18 Q71 -6 59 0 Q31 18 -6 20 L-11 9 Z','#b5d6cc',outline,4);
    p(c,'M-10 9 Q25 9 72 -12 Q43 13 -6 18 Z','#f9e7b6');
    p(c,'M0 -5 Q24 -4 53 -9 M2 1 L18 0',null,'#6a9993',2);
    p(c,'M25 -6 L33 -7 L21 6 L15 7 Z M37 -7 L42 -8 L30 4 L26 5 Z','#e2e9cf');
    if(swing>.55) {
      p(c,'M72 -33 L74 -22 L84 -20 L75 -18 L72 -10 L70 -18 L63 -20 L70 -22 Z','#fff2bb',outline,1);
    }
    c.restore();
    p(c,'M73 -120 Q53 -126 25 -125 M81 -116 L65 -118 M-32 -77 Q-50 -77 -68 -86',null,'#ab5d41',2);
    p(c,'M70 -102 L88 -103 M71 -98 L82 -97',null,'#bd865e',1.5);
  }

  function oven(c,t) {
    shadow(c,84);
    c.save(); c.globalAlpha=.55+.1*Math.sin(t*7);
    p(c,'M-79 -2 Q-85 -10 -75 -18 Q-77 -10 -69 -11 Q-70 -22 -57 -28 Q-61 -15 -51 -14 L51 -14 Q58 -17 58 -23 Q66 -17 68 -10 Q77 -15 78 -21 Q85 -8 76 -2 Z','#d65f35');
    p(c,'M-72 -2 Q-75 -9 -70 -12 Q-69 -6 -62 -8 L60 -8 Q68 -8 72 -13 Q78 -7 71 -2 Z','#f4ad42');
    c.restore();
    p(c,'M-66 -144 L-59 -152 L45 -152 L65 -143 L59 -138 L-62 -138 Z','#8b5f48',outline,3);
    p(c,'M-50 -149 L-21 -149 M0 -149 L29 -149',null,'#d0a370',2);
    p(c,'M-71 -8 L-69 -126 Q-69 -143 -53 -145 L47 -145 L66 -132 L69 -5 L54 -2 L51 -9 L-47 -9 L-50 -1 L-69 -1 Z','#ad5c43',outline,4);
    p(c,'M-62 -129 Q-61 -138 -49 -138 H43 Q52 -137 57 -129 V-113 H-62 Z','#e2ba79',outline,2.5);
    for(const x of [-43,-23,35]) { dot(c,x,-125,5,outline); stripe(c,x-1,-126,x+1,-129,'#dfc994',1.4); }
    dot(c,4,-125,8,outline); dot(c,4,-125,6.1,'#efce8e');
    stripe(c,4,-125,7+Math.sin(t*5.4),-128,'#a14535',1.8);
    p(c,'M-4 -111 H13',null,'#d5a16d',1.4);
    p(c,'M-53 -22 V-62 Q-54 -100 -2 -104 Q49 -102 52 -64 V-20 Z','#d48d58',outline,4);
    p(c,'M-42 -25 V-64 Q-42 -90 -2 -93 Q37 -92 42 -63 V-23 Z','#413e32',outline,3);
    p(c,'M-40 -24 Q-49 -44 -27 -61 Q-26 -48 -19 -44 Q-20 -66 -4 -77 Q-8 -55 5 -54 Q23 -65 22 -76 Q46 -51 39 -23 Z','#c94c29');
    c.save(); c.translate(0,-23); c.scale(1,.93+.1*Math.sin(t*8));
    p(c,'M-35 0 Q-33 -18 -24 -24 Q-25 -12 -16 -12 Q-15 -32 -3 -43 Q-5 -25 4 -23 Q16 -25 21 -40 Q28 -23 28 -16 Q34 -20 36 -26 Q40 -11 32 0 Z','#f6a237');
    p(c,'M-14 0 Q-15 -14 -7 -24 Q-6 -15 -1 -13 Q11 -19 13 -25 Q21 -7 16 0 Z','#ffe48f');
    c.restore();
    p(c,'M-60 -22 L55 -22 L71 -9 L67 -5 L-72 -5 L-73 -9 Z','#977c60',outline,3);
    p(c,'M-53 -19 L50 -19 L61 -10 L-62 -10 Z','#5c655b',outline,1.8);
    for(let n=0;n<8;n++) stripe(c,-46+n*13,-17,-48+n*14,-12,'#baa88a',1.35);
    p(c,'M-46 -4 V0 H43 V-4',null,outline,3.8);
    for(const x of [-57,56]) dot(c,x,-106,2,'#ddab74');
    for(let i=0;i<3;i++) {
      const phase=(t*.72+i/3)%1, xx=-31+i*30+Math.sin(phase*8+i)*4;
      c.save(); c.globalAlpha=.33*(1-phase); c.translate(xx,-149-phase*19);
      p(c,'M0 0 Q-5 -6 0 -14 Q4 -19 1 -24',null,'#ab6d4c',2.2); c.restore();
    }
  }

  function corn(c,t) {
    const glint=(t*1.4)%1;
    if(glint<.62) {
      c.save(); c.translate(16,-22-glint*4); c.scale(Math.sin(Math.PI*glint/.62),Math.sin(Math.PI*glint/.62));
      p(c,'M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1 1.5 L-5 0 L-1 -1 Z','#fff1b2');
      c.restore();
    }
    c.rotate(-.22+Math.sin(t*3.8)*.055);
    p(c,'M-9 14 Q-13 1 -8 -17 Q-6 -26 0 -27 Q9 -26 12 -13 Q17 5 7 18 Z','#f2ba48',outline,3);
    for(let j=0;j<5;j++) {
      const py=-16+j*6;
      for(let i=-1;i<=1;i++) { const px=i*5+(j%2)*1.3; stripe(c,px,py,px+1,py+1,'#fff0a5',2.5); }
    }
    p(c,'M-1 24 Q-18 19 -23 -4 Q-9 -1 -2 11 Q4 -3 21 -10 Q18 11 6 21 L4 26 Z','#659d72',outline,2.8);
    p(c,'M-2 17 L-14 6 M4 16 L15 2',null,'#b3bd7b',1.7);
  }

  function meadowThroughGate(c,t) {
    const arch='M-77 0 V-164 Q-77 -209 -35 -226 Q-18 -233 0 -233 Q18 -233 35 -226 Q77 -209 77 -164 V0 Z';
    p(c,arch,'#f6d68d'); c.save(); c.clip(paths.get(arch));
    dot(c,19,-155,41,'#ffe9a9');
    for(let i=0;i<15;i++) {
      const a=i*Math.PI/7.5;
      stripe(c,19+Math.cos(a)*47,-155+Math.sin(a)*47,19+Math.cos(a)*99,-155+Math.sin(a)*99,'#ecc27a',1.8);
    }
    p(c,'M-87 -117 L-61 -137 L-44 -132 L-17 -153 L6 -132 L31 -141 L47 -135 L73 -158 L89 -140 V0 H-87 Z','#96ac97');
    p(c,'M-80 -95 Q-44 -125 -8 -113 Q31 -131 84 -126 V0 H-80 Z','#6e9382');
    p(c,'M-88 -90 Q-54 -96 -29 -96 Q29 -104 81 -114 V-76 L-86 -47 Z','#c59c5f');
    p(c,'M-90 -73 Q-38 -97 3 -90 Q34 -86 82 -104 V-56 L-89 -31 Z','#e8bf70');
    p(c,'M-85 -48 Q-50 -80 -15 -78 Q12 -76 36 -86 Q58 -97 84 -99 V0 H-85 Z','#91a56f');
    p(c,'M-78 -36 Q-29 -65 12 -65 Q44 -65 58 -77 Q68 -85 85 -86 V0 H-78 Z','#60866a');
    p(c,'M-65 0 Q-48 -24 -14 -47 Q8 -63 29 -67 Q36 -69 19 -71 Q7 -74 9 -76 Q13 -81 36 -84 Q16 -78 24 -76 Q33 -75 43 -73 Q56 -71 46 -67 Q20 -57 16 -43 Q10 -25 36 0 Z','#e7b766');
    p(c,'M-39 -1 Q-24 -36 11 -56 Q-17 -32 -20 -1 Z','#f9d38b');
    for (let i=0;i<10;i++) {
      const x=-84+i*16,y=-95-Math.sin(i*.81)*5;
      c.save(); c.translate(x,y); c.scale(.71+(i%3)*.09,.71+(i%3)*.09);
      p(c,'M0 -24 L-4 -15 L-2 -16 L-7 -8 L-4 -9 L-9 -3 H-2 V3 H2 V-3 H8 L4 -10 L6 -9 L2 -16 L4 -15 Z','#567b69');
      c.restore();
    }
    for (let i=0;i<15;i++) {
      const x=-75+(i*47)%151,y=-4-(i*23)%48;
      if(x>-33 && x<43) continue;
      stripe(c,x,y,x+1,y-3,'#b6ad70',1.4);
    }
    for(let i=0;i<3;i++){
      const x=-41+16*i+(t%13)*.6, y=-173-6*Math.sin(i*.8);
      c.save(); c.translate(x,y); c.scale(.63,.63);
      p(c,'M-7 -2 Q-2 -3 0 1 Q3 -4 8 -4 Q3 -1 0 4 Q-3 0 -7 -2 Z','#9c8f60');
      c.restore();
    }
    c.restore();
  }

  function openGateLeaf(c,side) {
    c.save(); c.scale(side,1);
    // The leaf is already swung toward the viewer. Its open edge leaves the path clear.
    p(c,'M75 -119 L104 -147 L109 -143 L109 0 L78 -4 Z','#3d6962',outline,3.5);
    p(c,'M79 -116 L103 -138 L103 -6 L81 -9 Z','#4d8278');
    p(c,'M81 -115 L83 -116 L85 -12 L82 -11 Z M88 -123 L90 -125 L92 -9 L89 -10 Z M96 -132 L98 -134 L100 -8 L97 -8 Z','#77a08a');
    p(c,'M78 -107 L105 -133 L105 -125 L79 -99 Z M79 -23 L105 -34 L105 -26 L79 -16 Z','#c7a26a',outline,1.4);
    p(c,'M83 -102 L88 -107 L102 -37 L98 -35 Z','#729786',outline,1.6);
    dot(c,82,-104,1.4,'#efcd8c'); dot(c,100,-125,1.4,'#efcd8c');
    p(c,'M103 -83 Q111 -91 111 -82 Q111 -76 104 -74',null,outline,2.7);
    c.restore();
  }

  function backGate(c,t) {
    shadow(c,113);
    // A little road is visible through the real finish arch from the kitchen.
    meadowThroughGate(c,t);
    const frame='M-101 0 V-163 Q-101 -226 -45 -249 Q-23 -259 0 -259 Q25 -259 46 -249 Q101 -226 101 -163 V0 H76 V-164 Q76 -208 35 -225 Q18 -232 0 -232 Q-18 -232 -35 -225 Q-76 -208 -76 -164 V0 Z';
    p(c,frame,'#ad7952',outline,4.6);
    p(c,'M-96 -3 V-165 Q-94 -224 -43 -245 Q-20 -255 0 -255 Q23 -254 46 -244 Q92 -222 96 -170',null,'#e4b478',3);
    p(c,'M-89 -132 V-163 Q-87 -214 -38 -237 M45 -233 Q85 -214 88 -169 M90 -125 V-18',null,'#805f47',2.2);
    for(let i=-4;i<=4;i++) {
      const a=-Math.PI/2+i*.245;
      stripe(c,Math.cos(a)*77,-163+Math.sin(a)*69,Math.cos(a)*98,-163+Math.sin(a)*92,'#735746',2);
      stripe(c,Math.cos(a)*87+2,-163+Math.sin(a)*78,Math.cos(a)*94+2,-163+Math.sin(a)*87,'#d3a472',1);
    }
    for(const side of [-1,1]){
      c.save(); c.scale(side,1);
      p(c,'M75 -161 L101 -162 L104 -157 L102 -149 L76 -149 Z','#c69666',outline,2.7);
      p(c,'M75 -31 L102 -33 L104 -3 L98 1 L73 -1 Z','#96795a',outline,3);
      stripe(c,83,-142,84,-91,'#d8ad78',2);
      p(c,'M88 -134 Q94 -111 89 -90 Q86 -81 87 -64 M93 -87 V-51',null,'#815e46',1.4);
      c.restore();
    }
    openGateLeaf(c,-1); openGateLeaf(c,1);
    p(c,'M-81 -249 L-73 -273 Q-34 -282 0 -284 Q38 -281 74 -273 L82 -249 L70 -235 Q34 -242 0 -244 Q-35 -242 -70 -235 Z','#835f46',outline,3.9);
    p(c,'M-74 -251 L-68 -269 Q0 -287 68 -269 L74 -251 L68 -242 Q0 -257 -68 -242 Z','#2c5752','#e2b777',2);
    c.save(); c.textAlign='center'; c.textBaseline='middle'; c.font='bold 19px Georgia, serif';
    c.fillStyle='#f9df9e'; c.fillText('BACK GATE',0,-262);
    c.restore();
    for(const x of [-64,64]) dot(c,x,-255,2.1,'#e5b174');
    p(c,'M-77 -2 Q-51 -6 -35 -3 M36 -3 Q67 -7 77 -4',null,'#c5a168',1.8);
  }

  const painters={bale,knife:carvingKnife,oven,corn,cover,exit:backGate};
  function draw(ctx,type,x,groundY,time=0) {
    const paint=painters[type]; if(!paint) return;
    ctx.save(); ctx.translate(x,groundY); ctx.lineCap='round'; ctx.lineJoin='round';
    paint(ctx,time); ctx.restore();
  }
  return { draw };
})();
