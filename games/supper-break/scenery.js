/* The escape passes through three hand-printed landscapes. Each printing plate tiles
   independently so the horizon, buildings and floor keep their own sense of depth. */
window.Scenery = (() => {
  const W = 1280, H = 800, ground = 610;
  const ink = '#253e40', deep = '#233a39', cream = '#f5dfae', straw = '#e1b16e';
  const rust = '#b4573e';
  const shapes = new Map();
  const plates = new Map();

  function path(ctx, recipe, fill, stroke, width = 2) {
    let shape = shapes.get(recipe);
    if (!shape) { shape = new Path2D(recipe); shapes.set(recipe, shape); }
    if (fill) { ctx.fillStyle = fill; ctx.fill(shape); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(shape); }
  }

  function line(c, x, y, xx, yy, color, width = 1) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(xx,yy);
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }

  function rect(c, x, y, w, h, color) {
    c.fillStyle = color; c.fillRect(x,y,w,h);
  }

  function oval(c, x, y, rx, ry, color) {
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    c.fillStyle = color; c.fill();
  }

  function placed(c, x, y, scale, draw) {
    c.save(); c.translate(x,y); c.scale(scale,scale); draw(c); c.restore();
  }

  function pseudo(i) {
    let k = Math.imul(i ^ 0x36b, 0x45d9f3b);
    k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
    return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
  }

  function letter(c, text, x, y, color, size) {
    c.fillStyle = color; c.font = 'bold ' + size + 'px Georgia, serif';
    c.textAlign = 'center'; c.fillText(text,x,y);
  }

  function cloud(c) {
    path(c,'M0 23 Q20 16 37 19 Q35 9 53 10 Q56 -3 80 2 Q98 2 103 13 Q121 5 135 16 Q149 16 154 22 Q129 24 103 23 L20 25 Z','#f6dfab');
    line(c,23,30,112,29,'#d7b37e',1.2);
    line(c,72,34,131,33,'#d7b37e',1);
  }

  function horizon(c) {
    rect(c,0,0,W,H,'#ecd09a');
    oval(c,1000,239,88,88,'#e5a567');
    oval(c,1003,235,79,79,'#f4bd75');
    for (let n=0;n<14;n++) {
      const y=245+n*5, half=Math.sqrt(Math.max(0,79**2-(y-235)**2));
      rect(c,1003-half,y,half*2,1+n/9,'#e4a469');
    }
    placed(c,83,198,1.4,cloud); placed(c,566,241,.85,cloud);
    placed(c,1063,177,.86,cloud);
    for (let i=0;i<6;i++) {
      const x=396+i*13, y=231-Math.sin(i*.65)*15;
      c.save(); c.translate(x,y); c.scale(.65+i*.045,.65+i*.045);
      path(c,'M-9 -2 Q-4 -4 0 1 Q3 -5 7 -5 Q3 -1 0 4 Q-4 0 -9 -2 Z','#9b9473');
      c.restore();
    }
    path(c,'M0 365 Q86 337 166 345 T317 347 Q415 313 514 338 Q581 343 650 329 Q755 304 818 327 Q911 359 978 339 T1149 329 Q1222 336 1280 365 L1280 600 H0 Z','#b7b292');
    path(c,'M0 403 Q139 359 268 374 Q398 395 491 374 Q654 340 760 359 Q876 369 979 371 Q1087 340 1193 376 Q1245 393 1280 403 V602 H0 Z','#98a389');
    path(c,'M0 416 C139 423 209 457 352 439 S592 380 769 382 Q932 374 1057 407 T1280 416 V610 H0 Z','#78a096');
    for (let n=0;n<200;n++) {
      const x=pseudo(n+500)*W, y=370+pseudo(n+2600)*65;
      line(c,x,y,x+4+pseudo(n)*13,y-1,'rgba(249,218,166,.34)',1);
    }
    path(c,'M0 459 Q158 424 325 448 T646 452 Q825 408 1009 430 Q1154 443 1280 459 V610 H0 Z','#deb87a');
    path(c,'M0 490 Q173 439 313 459 Q372 464 443 472 Q252 474 0 514 Z','#c18e58');
    path(c,'M1280 490 Q1102 446 980 445 Q845 444 719 471 Q1000 442 1280 518 Z','#bc955d');
    for (let i=0;i<10;i++) {
      c.beginPath(); c.moveTo(940+i*7,448); c.quadraticCurveTo(1120,453+i*3,1280,473+i*6);
      c.strokeStyle=i%3===0?'#a88151':'#ead099'; c.lineWidth=1.4+i/5; c.stroke();
      c.beginPath(); c.moveTo(287+i*8,452); c.quadraticCurveTo(168-i*6,451+i*2,0,484+i*5); c.stroke();
    }
  }

  function barn(c) {
    path(c,'M9 -98 L112 -125 L206 -96 L201 -3 L95 7 L7 -5 Z','#a04b38',ink,3);
    path(c,'M92 -118 L201 -98 L201 -3 L93 7 Z','#bc6545');
    for(let i=0;i<13;i++) line(c,102+i*7.6,-88,102+i*7.6,0,'#a64e3b',1.6);
    path(c,'M-9 -96 L19 -141 L51 -159 L145 -169 L174 -144 L218 -94 L195 -90 L105 -110 L88 -96 Z','#3e5753',ink,3);
    path(c,'M-9 -96 L19 -141 L51 -159 L78 -142 L106 -110 L90 -99 L52 -143 L29 -131 L9 -96 Z',cream,ink,2.5);
    path(c,'M10 -99 L29 -129 L50 -143 L89 -99 Z',rust);
    for(let i=0;i<8;i++) line(c,63+i*11,-155-i,103+i*12,-115+i*2,'#698479',1.7);
    path(c,'M19 -5 V-74 L73 -77 L75 0 Z','#754334',cream,3);
    path(c,'M19 -74 L75 0 M73 -76 L19 -6 M48 -75 V-3',null,'#dcc69a',3);
    path(c,'M37 -108 V-121 L53 -124 L60 -111 V-104 Z',deep,cream,2);
    for (let i=0;i<3;i++) { rect(c,111+i*29,-68,18,22,'#e4c892'); rect(c,114+i*29,-66,12,17,'#4d6056'); }
    path(c,'M-7 0 Q91 -5 132 3 L205 -2 L217 4 Q75 17 -7 8 Z','#887c58');
    line(c,103,-32,197,-24,'#d58455',2.5);
  }

  function windmill(c) {
    path(c,'M-24 0 L-3 -113 L3 -113 L26 0 L20 0 L0 -88 L-17 0 Z','#637a6e');
    path(c,'M-14 -21 L12 -47 L-8 -65 L6 -82 M12 -46 L-13 -45 M-20 -14 L20 -14',null,'#637a6e',2);
    c.translate(0,-111);
    path(c,'M0 -3 L46 -12 L64 -24 L60 -6 L9 1 Z','#7b8b76');
    for(let i=0;i<10;i++){
      c.rotate(Math.PI/5);
      path(c,'M1 -3 L7 -31 L21 -26 L8 -9 Z','#899584','#687d70',1.1);
    }
    oval(c,0,0,5,5,'#5a7369');
  }

  function tree(c) {
    path(c,'M-58 -58 Q-74 -72 -62 -88 Q-70 -98 -58 -109 Q-59 -125 -36 -125 Q-30 -148 -12 -144 Q-3 -159 14 -145 Q34 -146 39 -126 Q58 -126 56 -110 Q74 -100 61 -86 Q67 -70 50 -67 Q38 -49 17 -57 Q-8 -44 -22 -57 Q-43 -48 -58 -58 Z','#bf7750');
    path(c,'M-58 -105 Q-63 -122 -39 -124 Q-37 -146 -16 -140 Q0 -159 16 -142 Q-2 -126 -14 -130 Q-18 -114 -32 -117 Q-43 -102 -58 -105 Z','#d89960');
    path(c,'M7 -61 Q3 -82 -10 -96 Q3 -91 12 -78 L17 -115 Q22 -100 20 -86 L39 -105 Q35 -91 17 -75 L14 -17 Q20 -6 28 0 L-8 0 Q1 -7 5 -17 L7 -56 L-21 -86 Q-7 -79 7 -61 Z','#536d60');
    for(let i=0;i<56;i++){
      const x=(pseudo(i+813)-.5)*105, y=-89+(pseudo(i+120)-.5)*76;
      if((x/54)**2+((y+98)/43)**2>1) continue;
      pathLeaf(c,x,y,i%3===0?'#eed19a':'#9f674c',4+pseudo(i+15)*4);
    }
  }

  function pathLeaf(c,x,y,color,size) {
    c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+size*.1,y-size*.67,x+size,y-size);
    c.quadraticCurveTo(x+size*.85,y-size*.25,x,y); c.fillStyle=color; c.fill();
  }

  function pumpkin(c,x,y,s) {
    c.save(); c.translate(x,y); c.scale(s,s);
    oval(c,0,-10,17,11,'#a75e42'); oval(c,-5,-11,10,11,'#c57943');
    oval(c,3,-11,7,11,'#d8924d');
    path(c,'M0 -20 Q-1 -25 4 -26 L7 -24 L3 -20 Z','#57705b');
    c.restore();
  }

  function maize(c) {
    path(c,'M-2 0 Q2 -18 -2 -51 Q1 -53 3 -41 Q5 -21 2 0 Z','#667656');
    path(c,'M1 -10 Q-9 -28 -19 -29 Q-6 -31 2 -19 M3 -19 Q10 -38 24 -40 Q13 -32 5 -15 M1 -30 Q-9 -48 -18 -50 Q-5 -50 1 -42 Z','#939058');
    path(c,'M-1 -48 L-8 -58 M-1 -48 L-3 -63 M0 -48 L5 -60 M0 -46 L10 -54',null,'#ac965c',1.3);
  }

  function orchard(c) {
    placed(c,114,500,.66,windmill); placed(c,445,515,1.12,barn);
    placed(c,748,514,.66,tree); placed(c,836,523,.87,tree);
    placed(c,1112,528,1.23,tree); placed(c,1240,506,.62,tree);
    placed(c,47,519,.91,tree); placed(c,286,521,.65,tree);
    path(c,'M0 538 Q169 519 314 522 Q443 521 568 540 Q687 549 829 526 Q1016 512 1128 527 Q1209 538 1280 538 V610 H0 Z','#839576');
    for(let i=0;i<23;i++){
      const n=i<11?i:i+48;
      placed(c,132+n*15,540+5*Math.sin(n),.48+.15*pseudo(i+18),maize);
    }
    for(let n=0;n<85;n++) {
      const x=pseudo(n+419)*W,y=547+pseudo(n+906)*46;
      line(c,x,y,x+8,y-2,'#aab08a',1.4);
    }
    for (let n=-1;n<15;n++){
      const x=n*96;
      line(c,x,556,x+96,553,'#7c8066',5);
      line(c,x,570,x+96,567,'#838970',4);
      rect(c,x,547,6,41,'#657a65'); line(c,x+1,547,x+6,544,'#657a65',3);
    }
    [[65,587,.85],[83,586,.62],[367,579,.7],[687,589,1.1],[709,587,.7],[1020,582,.8]].forEach(p=>pumpkin(c,...p));
  }

  function windowArch(c) {
    path(c,'M-68 0 V-104 Q-64 -156 0 -163 Q65 -156 69 -104 V0 Z','#655f49','#5a624e',5);
    path(c,'M-59 -9 V-101 Q-53 -148 0 -151 Q54 -147 59 -100 V-9 Z','#e3c593');
    c.save(); c.clip(shapes.get('M-59 -9 V-101 Q-53 -148 0 -151 Q54 -147 59 -100 V-9 Z'));
    oval(c,25,-90,27,27,'#e5a965');
    path(c,'M-63 -40 Q-38 -72 -12 -61 Q15 -82 65 -66 V0 H-63 Z','#a4ac87');
    path(c,'M-63 -17 Q-21 -44 62 -44 L65 0 H-63 Z','#789483');
    c.restore();
    rect(c,-3,-152,6,143,'#6f7160'); rect(c,-60,-83,120,5,'#6f7160');
    rect(c,-74,-2,147,8,'#68705a');
  }

  function flourSack(c) {
    path(c,'M-29 0 Q-43 -6 -39 -34 Q-39 -66 -21 -81 L-24 -96 Q-9 -90 0 -95 Q15 -90 25 -96 L20 -79 Q39 -56 40 -24 Q41 -2 31 0 Q0 6 -29 0 Z','#c2a574','#7c795c',2);
    path(c,'M-22 -82 L19 -81 M-24 -77 L18 -78 M-31 -7 Q-19 -14 -18 -27 M22 -62 L29 -44',null,'#98855f',2);
    path(c,'M-29 -48 Q0 -55 29 -48 L29 -21 Q0 -17 -30 -22 Z','#b29868');
    letter(c,'MILL',0,-30,'#7d795c',11);
  }

  function hangingHerbs(c) {
    path(c,'M-26 0 L25 0 M-19 0 L-15 32 M0 0 V26 M16 0 L11 37',null,'#737458',2);
    for(let i=0;i<3;i++) {
      const x=-15+i*13,y=26+(i%2?0:8);
      c.save(); c.translate(x,y); c.rotate((i-1)*.27);
      path(c,'M-2 -11 Q-8 1 -11 14 Q-6 17 -2 10 Q-6 25 -2 31 Q3 28 4 17 Q7 23 11 19 Q9 6 2 -10 Z','#758363','#65745a',1.4);
      path(c,'M0 -8 L-1 25 M0 3 L-6 12 M1 6 L6 13',null,'#aaad7d',1.4);
      c.restore();
    }
  }

  function harvestBarrel(c) {
    path(c,'M-29 -87 Q1 -94 29 -87 Q41 -43 30 -3 Q0 8 -30 -3 Q-39 -45 -29 -87 Z','#a48558','#6b7057',2.7);
    path(c,'M-17 -87 Q-24 -39 -16 -2 M1 -89 Q3 -36 2 0 M17 -88 Q24 -39 18 -1',null,'#8a7956',2);
    path(c,'M-33 -72 Q1 -63 33 -72 L35 -65 Q0 -54 -35 -65 Z M-35 -24 Q0 -15 35 -24 L33 -17 Q0 -7 -33 -17 Z','#74795e');
    oval(c,0,-86,29,6,'#887b56'); oval(c,0,-87,23,3,'#ae9366');
  }

  function preserveJar(c,tint) {
    path(c,'M-10 -35 H10 V-30 Q15 -27 15 -21 V-3 Q14 1 0 1 Q-14 1 -15 -3 V-21 Q-15 -27 -10 -30 Z',tint,'#77795e',1.4);
    rect(c,-12,-36,24,6,'#77795e'); rect(c,-13,-20,26,10,'#c9b784');
    line(c,-8,-27,-10,-22,'#dccba0',1.6); line(c,10,-8,10,-4,'#a5aa80',1.3);
  }

  function wheat(c) {
    for(let i=0;i<5;i++) {
      c.save(); c.rotate((i-2)*.12);
      path(c,'M0 0 Q-2 -30 0 -58',null,'#c3a667',2);
      for(let j=0;j<4;j++){
        const y=-34-j*5;
        pathLeaf(c,0,y,'#c6a767',8);
        c.save(); c.scale(-1,1); pathLeaf(c,0,y+3,'#ab945f',7); c.restore();
      }
      c.restore();
    }
    line(c,-6,-12,5,-14,'#797656',2);
  }

  function pantryWall(c) {
    rect(c,0,0,W,H,'#b09c75');
    for(let n=0;n<32;n++) {
      const x=40*n;
      rect(c,x,0,2,H,'#948c6a'); rect(c,x+2,0,1,H,'#c1ad85');
      for(let a=0;a<3;a++){
        const y=160+pseudo(n*3+a+228)*350;
        line(c,x+11,y,x+14,y+16+pseudo(a+n)*41,'#a1926e',1.4);
      }
    }
    for(let i=0;i<3;i++) {
      const x=110+i*466;
      if(i!==1) {
        placed(c,x+66,440,1.06,windowArch);
        c.save(); c.translate(x+6,436);
        path(c,'M0 0 H127 L244 142 H46 Z','rgba(247,218,151,.14)'); c.restore();
      } else {
        rect(c,x-10,294,223,135,'#877e5b'); rect(c,x-5,298,213,126,'#b39667');
        rect(c,x,303,203,116,'#8f805a');
        rect(c,x+3,306,197,110,'#ac9367');
        placed(c,x+30,402,.92,wheat); placed(c,x+175,403,.92,wheat);
        letter(c,'HARVEST',x+103,350,'#716f53',22);
        letter(c,'MILL',x+104,382,'#716f53',27);
        line(c,x+77,399,x+131,399,'#c3ab79',1.5);
      }
      rect(c,x-153,178,25,432,'#696d58');
      line(c,x-141,190,x+109,284,'#77755a',16);
      line(c,x+109,284,x+251,186,'#77755a',16);
      placed(c,x-51,252,.94,hangingHerbs);
      for(let j=0;j<4;j++) oval(c,x+104+j*3,282-j*4,1.6,1.6,'#b6a67c');
    }
    rect(c,0,190,W,16,'#686d59'); rect(c,0,205,W,4,'#c6ad80');
    rect(c,0,456,W,11,'#827e60');
    rect(c,0,469,W,112,'#9c936e');
    for(let i=0;i<4;i++) {
      const x=274+i*340;
      if(i%2===0) {
        placed(c,x+13,572,.99,harvestBarrel); placed(c,x-33,582,.76,flourSack);
      } else {
        placed(c,x+9,560,.82,flourSack); placed(c,x-33,582,.76,flourSack);
      }
    }
    for (const x of [328,830]){
      rect(c,x,411,137,7,'#776f53');
      for(let j=0;j<4;j++) placed(c,x+j*30+15,410,.72,k=>preserveJar(k,['#a77453','#9a865b','#829079','#a47759'][j]));
      placed(c,x+91,405,.49,wheat);
    }
    rect(c,0,579,W,31,'#727b60');
  }

  function copperPot(c) {
    path(c,'M-24 -34 Q-40 -38 -42 -24 Q-41 -17 -32 -15 M27 -34 Q40 -39 42 -30 Q45 -21 32 -16',null,'#66746b',4);
    path(c,'M-33 -38 L31 -38 L28 -5 Q25 7 0 9 Q-25 6 -29 -6 Z','#b3815d','#737769',3);
    path(c,'M-27 -34 L-21 -32 L-18 -8 L-25 -13 Z','#d0a173');
    path(c,'M-36 -38 Q-1 -47 35 -38 L32 -34 L-32 -34 Z','#909183','#72796b',2);
    line(c,-1,-45,-1,-50,'#67776d',4);
  }

  function rangeBack(c) {
    path(c,'M-100 0 V-101 Q-101 -135 -66 -148 Q1 -167 64 -146 Q99 -135 100 -101 V0 Z','#778d80','#5e7b70',5);
    path(c,'M-82 -5 V-91 Q-80 -122 -56 -129 Q0 -144 57 -128 Q81 -119 82 -91 V-5 Z','#637e72','#b3b298',4);
    path(c,'M-70 -10 V-80 Q-69 -111 -45 -117 Q0 -127 45 -117 Q70 -106 70 -81 V-10 Z','#506e64');
    for(let n=0;n<6;n++) line(c,-60,-23-n*13,60,-23-n*13,'#758a76',3);
    rect(c,-109,-4,219,12,'#536e64');
  }

  function stockpot(c) {
    path(c,'M-48 -43 Q-69 -54 -70 -37 Q-69 -26 -51 -25 M45 -43 Q68 -54 70 -37 Q68 -25 48 -25',null,'#637969',5);
    path(c,'M-51 -45 Q-50 -6 -37 -1 Q1 10 37 -1 Q49 -13 51 -45 Z','#ae8360','#6a7d6f',3);
    path(c,'M-46 -41 L-38 -8 L-30 -5 L-35 -41 Z','#cba17a');
    path(c,'M-56 -46 Q-34 -60 0 -59 Q34 -60 55 -46 L54 -42 Q0 -36 -55 -42 Z','#8d9b83','#688171',2);
    path(c,'M-8 -60 Q-8 -68 0 -68 Q8 -68 8 -60 Z','#637d70');
    path(c,'M-41 -32 Q-31 -24 -39 -14 M-34 -51 Q-20 -56 -8 -56',null,'#e1c8a0',1.5);
  }

  function kitchenClock(c) {
    oval(c,0,0,42,42,'#6b8174'); oval(c,0,0,37,37,'#d6c9a5');
    oval(c,0,0,33,33,'#cfc4a1');
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6; line(c,Math.sin(a)*28,-Math.cos(a)*28,Math.sin(a)*32,-Math.cos(a)*32,'#829180',i%3===0?3:1.5);
    }
    line(c,0,0,18,-14,'#62796e',3); line(c,0,0,-12,-13,'#62796e',4); oval(c,0,0,3,3,'#ab8265');
  }

  function kitchenWall(c) {
    rect(c,0,0,W,H,'#bcc0a9');
    for(let y=120,i=0;y<568;y+=51,i++) {
      line(c,0,y,W,y,'#a3ad97',3);
      for(let x=(i%2)*40-80;x<W;x+=80) line(c,x,y,x,y+51,'#a3ad97',2);
    }
    rect(c,0,341,W,14,'#799789');
    for(let i=0;i<80;i++){
      const x=i*16;
      c.fillStyle=i%2?'#9ca995':'#c9c7ab';
      c.beginPath(); c.moveTo(x,348); c.lineTo(x+5,344); c.lineTo(x+10,348); c.lineTo(x+5,352); c.fill();
    }
    for(let i=0;i<3;i++){
      const x=142+i*423;
      if (i===1) {
        placed(c,x,231,.93,kitchenClock);
        line(c,x-103,273,x+102,273,'#708776',6);
        for(let j=0;j<4;j++){
          const px=x-66+j*42;
          line(c,px,273,px-2,310-j%2*6,'#718679',2.4);
          if(j%2===0) oval(c,px-3,316,6,10,'#87988a');
          else {
            rect(c,px-7,304,12,14,'#89998a');
            for(let k=0;k<2;k++) line(c,px-4+k*5,305,px-4+k*5,312,'#b4bba3',1.2);
          }
        }
        rect(c,x-148,492,292,12,'#6f897a');
        rect(c,x-143,505,280,55,'#91a28c');
        placed(c,x+22,488,1.08,stockpot);
        for(let j=0;j<2;j++) {
          placed(c,x-111+j*39,490,.76,k=>preserveJar(k,j?'#ac916e':'#8e9d83'));
          rect(c,x-132+j*137,514,121,35,'#7c9382');
          line(c,x-90+j*137,522,x-62+j*137,522,'#a9b399',3);
        }
        continue;
      }
      rect(c,x-73,125,135,74,'#849b8d');
      for(let j=0;j<7;j++) rect(c,x-64+j*18,126,3,74,'#718b80');
      c.save(); c.translate(x,187);
      path(c,'M-79 0 H69 L128 69 H-138 Z','#8da294','#668578',3);
      path(c,'M-123 61 H115 V69 H-132 Z','#597f73'); c.restore();
      for(let j=0;j<12;j++) {
        const px=x-91+j*16;
        line(c,px,242,px+4,231,'#799487',1.4);
      }
      placed(c,x,557,1,rangeBack);
      if(i<2) {
        line(c,x+130,242,x+269,242,'#607f73',5);
        for(let j=0;j<2;j++){
          const px=x+156+j*68;
          line(c,px,243,px,269+j*11,'#738a7b',2);
          placed(c,px,303+j*14,j?.72:.61,copperPot);
        }
      }
    }
    rect(c,0,561,W,11,'#5f7d71'); rect(c,0,572,W,38,'#839686');
    for(let i=0;i<38;i++) line(c,i*36,577,i*36,600,'#6f887b',2);
  }

  function terrain(c,stage) {
    if(stage===2) {
      rect(c,0,ground,W,H-ground,'#789087'); rect(c,0,ground,W,9,'#d6cdb0');
      rect(c,0,ground+9,W,5,'#516c65');
      for(let row=0;row<5;row++){
        const y=628+row*34; line(c,0,y,W,y,'#526f67',2);
        for(let x=-120+(row%2)*60;x<W;x+=120) line(c,x,y,x-14,y+34,'#5c7970',2);
      }
      // The bakery's floor has inset iron vents, with thin reflections in the glaze.
      for(const x of [152,846]){
        c.save(); c.translate(x,663);
        path(c,'M0 0 H114 L107 14 H-7 Z','#526d65','#98a697',1.8);
        for(let j=0;j<10;j++) line(c,5+j*10,4,1+j*10,10,'#3f5e58',2.5);
        c.restore();
      }
      for(let i=0;i<23;i++){
        const x=pseudo(i+58)*W, y=632+pseudo(i+100)*60;
        line(c,x,y,x+8+pseudo(i+30)*28,y,'#8b9e8f',1.3);
      }
      return;
    }
    rect(c,0,ground,W,H-ground,stage===0?'#455e4e':'#685e48');
    rect(c,0,ground,W,7,stage===0?'#cfb680':'#cfad77');
    rect(c,0,ground+7,W,5,stage===0?'#687254':'#87734e');
    if(stage===1){
      for(let row=0;row<6;row++){
        const y=623+row*32;
        line(c,0,y,W,y,'#544e40',3);
        for(let x=(row%2)*90;x<W;x+=245) { line(c,x,y,x-6,y+32,'#514f42',3); oval(c,x+9,y+8,2,1.4,'#9c865f'); }
      }
    }
    for(let n=0;n<285;n++) {
      const x=pseudo(n+7239)*W, y=625+pseudo(n+356)*160;
      line(c,x,y,x+3+pseudo(n+876)*25,y-1-pseudo(n+65)*3,stage===0?'#63775a':'#887653',1+pseudo(n)*1.6);
    }
    if(stage===0) {
      for(let i=0;i<22;i++){
        const x=i*61+12*pseudo(i+8), y=652+pseudo(i+262)*48;
        c.save(); c.translate(x,y); c.scale(.7+pseudo(i)*.54,.7+pseudo(i)*.3);
        path(c,'M-17 0 Q-8 -3 -13 -13 Q-3 -8 -2 -2 Q-3 -16 2 -23 Q5 -9 2 -2 Q9 -12 17 -13 Q12 -7 9 -2 Q17 -5 23 -4 L13 0 Z','#364e41');
        c.restore();
      }
      placed(c,304,694,.7,maize); placed(c,340,696,.45,maize);
    }
  }

  function plate(key, painter) {
    if(plates.has(key)) return plates.get(key);
    const surface=document.createElement('canvas'); surface.width=W; surface.height=H;
    const c=surface.getContext('2d'); c.lineJoin='round'; c.lineCap='round'; painter(c);
    plates.set(key,surface); return surface;
  }

  function roll(c, surface, shift) {
    // Snap a pair to the same device pixel to keep their joining edge free of a pale seam.
    const dx=-((Math.round(shift)%W+W)%W);
    c.drawImage(surface,dx,0); if(dx<0) c.drawImage(surface,dx+W,0);
  }

  function atmosphere(c,stage,scroll,time) {
    for(let n=0;n<(stage===0?8:13);n++) {
      const startX=pseudo(n+8113)*W;
      const speed=stage===0?22:9;
      const x=((startX-scroll*.36-time*speed)%W+W)%W;
      const y=stage===0 ? 322+pseudo(n+47)*210+Math.sin(time+n)*12 :
        242+pseudo(n+101)*285+Math.sin(time*.83+n)*5;
      if(stage===0) {
        c.save(); c.translate(x,y); c.rotate(Math.sin(time*.8+n)*.7);
        path(c,'M-5 2 L-3 -2 L-5 -3 L0 -3 L3 -7 L4 -3 L8 -4 Q6 1 -3 3 Z',n%3===0?'#b67b4b':'#c89257');
        c.restore();
      } else {
        oval(c,x,y,1.6,.85,stage===1?'#d7c298':'#d9d3b5');
      }
    }
  }

  function draw(ctx,stage,scroll=0,time=0) {
    ctx.save();
    if(stage===0) {
      roll(ctx,plate('hills',horizon),scroll*.075);
      roll(ctx,plate('orchard',orchard),scroll*.3);
    } else {
      roll(ctx,plate(stage===1?'pantry':'kitchen',stage===1?pantryWall:kitchenWall),scroll*.3);
    }
    atmosphere(ctx,stage,scroll,time);
    roll(ctx,plate('ground'+stage,c=>terrain(c,stage)),scroll);
    ctx.restore();
  }
  return { draw };
})();
