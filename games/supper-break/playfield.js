window.Playfield=(()=>{
  const I=window.Ink, {navy,ivory,red,teal,gold,type,path,rule,label}=I;
  const chapters=['THE FARMYARD','THE PANTRY','THE HOT KITCHEN'];
  const numerals=['I','II','III'];
  const signals={bale:['HAY BALE','↑ JUMP'],cover:['CABBAGE CRATE','↓ HIDE'],knife:['CARVING KNIFE','↓ DUCK'],oven:['HOT OVEN','DASH']};
  function header(c,w,muted) {
    c.fillStyle=ivory;c.fillRect(0,0,1280,107);
    c.fillStyle=navy;c.fillRect(0,101,1280,6);
    I.feather(c,46,53,39,red,-.15);
    label(c,'SUPPER BREAK',80,35,red,'left',15);
    type(c,chapters[w.stage],78,77,39,I.condensed,navy,{space:1});
    rule(c,366,21,366,80,navy,1.5);
    label(c,'DISTANCE',396,36,teal,'left',13);
    type(c,Math.floor(w.meters)+' / '+w.goal+' m',395,76,40,I.condensed,navy);
    label(c,'SCORE',668,36,teal,'left',13);
    type(c,String(w.score).padStart(4,'0'),666,76,42,I.condensed,navy);
    rule(c,844,21,844,80,navy,1.5);
    label(c,'FEATHERS',871,36,teal,'left',13);
    for(let i=0;i<3;i++) I.feather(c,892+i*36,65,29,i<w.feathers?red:'#d1bda1',0);
    rule(c,1015,21,1015,80,navy,1.5);
    label(c,'CORN',1035,36,teal,'left',13);
    type(c,'×'+w.corn,1035,77,39,I.condensed,navy);
    I.speaker(c,1169,52,muted);
    c.fillStyle=navy; c.fillRect(1214,41,5,22); c.fillRect(1225,41,5,22);
    const x=0, active=w.meters/w.goal*1280;
    c.fillStyle='#3e635a'; c.fillRect(x,101,1280,5);
    c.fillStyle=red;c.fillRect(x,101,active,5);
    for(const p of [1280/3,2560/3]) {c.fillStyle=ivory;c.fillRect(p,101,3,5);}
  }
  function placard(c,x,y,sub,caption) {
    c.save();c.translate(x,y);
    c.font='bold 23px '+I.condensed;
    const wid=Math.max(111,sub.length*9+17);
    path(c,[[-wid/2,-54],[wid/2,-54],[wid/2,-7],[9,-7],[0,3],[-8,-7],[-wid/2,-7]],navy,ivory,2);
    type(c,sub,0,-36,13,I.mono,gold,{align:'center',space:.6});
    type(c,caption,0,-14,22,I.condensed,ivory,{align:'center',space:.8});
    c.restore();
  }
  function marks(c,w) {
    for(const obj of w.objects.filter(o=>!o.passed && o.type!=='corn' && o.x>=w.x-6 && o.x<1242).slice(0,2)) {
      const h={bale:86,cover:109,knife:175,oven:181}[obj.type];
      placard(c,Math.max(83,Math.min(1200,obj.x)),610-h,...signals[obj.type]);
    }
    // A colored caption above the farmer explains his current pursuit intent.
    const x=Math.min(1000,Math.max(84,w.farmerX)),y=355;
    c.save(); c.translate(x,y);
    const caption=w.farmerState;
    c.font='bold 16px '+I.mono;
    const width=c.measureText(caption).width+28;
    path(c,[[-width/2,-19],[width/2,-19],[width/2,7],[6,7],[0,14],[-3,7],[-width/2,7]],w.farmerPose==='search'?teal:red,ivory,2);
    type(c,caption,0,0,16,I.mono,ivory,{align:'center'});c.restore();
  }
  function footer(c,w) {
    c.fillStyle=navy;c.fillRect(0,704,1280,96);
    rule(c,0,711,1280,711,'#bca270',1);
    const actions=[['← →','STEER',24,205],['↑','JUMP',230,201],['↓','DUCK / HIDE',433,280],['SPACE','DASH',715,230]];
    for(const [key,name,x,width] of actions) {
      const held=(key==='↑' && w.pose==='jump') || (key==='↓' && w.pose==='duck') || (key==='SPACE' && w.pose==='dash');
      const color=held?gold:ivory;
      const cap=key==='SPACE'?76:48;
      c.strokeStyle=color;c.lineWidth=1.5;c.strokeRect(x+8,735,cap,33);
      type(c,key,x+8+cap/2,759,key==='SPACE'?17:23,key==='SPACE'?I.mono:'Arial',color,{align:'center'});
      type(c,name,x+cap+24,761,24,I.condensed,color,{space:.8});
      rule(c,x+width-8,731,x+width-8,771,'#667569',1);
    }
    label(c,w.dashReady>.998?'DASH READY':'RECHARGING',977,748,ivory,'left',14);
    for(let i=0;i<7;i++){
      const x=978+i*36;
      path(c,[[x,758],[x+32,758],[x+29,767],[x-3,767]],w.dashReady>=(i+.3)/7?gold:'#556b60');
    }
  }
  function groundShadow(c,x,y,width,lift) {
    const factor=1-Math.min(lift/300,.42);
    I.ellipse(c,x,y,width*factor,7*factor,'#273d3380');
  }
  function field(c,w,muted,particles) {
    Scenery.draw(c,w.stage,w.scroll,w.time);
    const gateX=Course.startingX+(w.goal-w.meters)*Course.pixelsPerMeter;
    if(gateX<1430) Props.draw(c,'exit',gateX,Course.ground,w.time);
    for(const o of w.objects) if(o.type!=='corn' && o.x>-140 && o.x<1440) Props.draw(c,o.type,o.x,Course.ground,w.time);
    for(const o of w.objects) if(o.type==='corn' && !o.collected && o.x>-35 && o.x<1320) Props.draw(c,'corn',o.x,o.y,w.time);
    groundShadow(c,w.farmerX,609,63,0);groundShadow(c,w.x,610,69,w.lift);
    Cast.farmer(c,w.farmerX,610,1.10,w.farmerPose,w.time*8);
    if(w.pose==='dash') {
      for(let i=0;i<7;i++) {
        const y=512+i*11,span=50+((i*27)%55);
        path(c,[[w.x-47,y],[w.x-96-span,y+6],[w.x-64,y+8]],i%2?ivory:'#e5af44');
      }
    }
    c.save();
    if(w.hitTime>0 && Math.floor(w.hitTime*10)%2) c.globalAlpha=.70;
    Cast.turkey(c,w.x,610-w.lift,1.04,w.pose,w.time*9.3);
    c.restore();
    for(const p of particles||[]) I.feather(c,p.x,p.y,p.size*p.life,p.color,p.angle);
    marks(c,w);
    const sinceBoundary=w.time-w.stageEntered;
    if(w.stage>0 && sinceBoundary<2.1) {
      const lift=Math.max(0,(.24-sinceBoundary)*140,(sinceBoundary-1.87)*140);
      c.save(); c.translate(640,153-lift);
      path(c,[[-171,-29],[171,-29],[159,-3],[171,23],[-171,23],[-159,-3]],red,ivory,2);
      type(c,'ACT '+numerals[w.stage]+'   •   '+chapters[w.stage],0,6,27,I.condensed,ivory,{align:'center',space:1.2});
      c.restore();
    } else if(w.feedbackTime>0 && w.feedback) {
      c.font='bold 24px '+I.condensed;
      const width=c.measureText(w.feedback).width+48;
      path(c,[[640-width/2,141],[640+width/2,137],[635+width/2,177],[635-width/2,180]],ivory,navy,2);
      type(c,w.feedback,640,166,24,I.condensed,w.hitTime?red:navy,{align:'center',space:.5});
    }
    header(c,w,muted);footer(c,w);
  }
  function pause(c) {
    c.fillStyle='rgba(21,43,42,.72)';c.fillRect(0,0,1280,800);
    c.fillStyle=ivory; c.fillRect(355,228,570,324);
    c.lineWidth=2;c.strokeStyle=navy;c.strokeRect(365,238,550,304);
    label(c,'SUPPER BREAK',640,282,teal,'center',16);
    type(c,'PAUSED',640,391,94,I.slab,navy,{align:'center'});
    rule(c,411,421,869,421,navy,2);
    type(c,'Click to resume  /  press P',640,482,25,I.condensed,red,{align:'center',space:1});
  }
  return {field,pause,chapters,numerals};
})();
