/* A single fixed-step chase powers both live play and the replayable press photos. */
(()=>{
  const canvas=document.getElementById('print'),c=canvas.getContext('2d',{alpha:false});
  const announcer=document.getElementById('announcer');
  const interval=1/60, params=new URLSearchParams(location.search);
  let screen='title',w,attempt=0,muted=false,best=0,preview=false,clock=0;
  let input,acc=0,last=0,particles=[],guideReturn='title';
  try {
    best=Math.max(0,Number(localStorage.getItem('bramble.supper.best'))||0);
    muted=localStorage.getItem('bramble.supper.quiet')==='yes';
  } catch {}
  HarvestBand.mute(muted);
  const say=message=>{announcer.textContent=message;};
  const seed=Number(params.get('seed')||1)>>>0;
  function startRun() {
    preview=false;w=Chase.create(seed+attempt++);screen='play';particles=[];acc=0;
    input.clear();HarvestBand.event('start');say('The farmer is after you. Jump the hay bales.');
  }
  function pause() {
    if(screen==='play') {screen='paused';input.clear();say('Paused.');}
    else if(screen==='paused') {screen='play';acc=0;last=performance.now();say('Back on the run.');}
  }
  function guide() {
    if(screen==='guide') {
      screen=guideReturn;last=performance.now();acc=0;
      say(screen==='title'?'Press Enter to start.':screen==='paused'?'Paused.':'Back on the run.');
    } else if(['title','play','paused'].includes(screen)) {
      guideReturn=screen;screen='guide';input.clear();say('Field guide. Press H or Escape to go back.');
    }
    render();
  }
  function confirm() {if(screen==='paused') pause();else if(screen==='guide') guide();else if(screen!=='play') startRun();}
  function mute() {
    muted=!muted;HarvestBand.mute(muted);
    try {localStorage.setItem('bramble.supper.quiet',muted?'yes':'no');} catch {}
    say(muted?'Sound muted.':'Sound on.');
  }
  function wake() {
    if(preview) {preview=false;last=performance.now();acc=0;}
    HarvestBand.wake();
  }
  input=RunControls.attach(canvas,{confirm,mute,pause,guide,wake,screen:()=>screen});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='play'&&!preview) pause();});
  function burst(colors,count) {
    for(let j=0;j<count;j++) {
      const n=(j+.65)/count;
      particles.push({x:w.x-12,y:534-w.lift,vx:-62-j*22,vy:-103-Math.sin(n*6)*75,angle:n*5,
        size:17+j%3*4,life:.9,color:colors[j%colors.length]});
    }
  }
  function simulate(actions,silent=false) {
    const events=Chase.step(w,interval,actions);
    for(const event of events) {
      if(!silent) HarvestBand.event(event);
      if(event==='hit') {burst([Ink.red,Ink.gold,Ink.teal],9);if(!silent)say(w.feedback+'. '+w.feathers+' feathers left.');}
      if(event==='dash') burst([Ink.ivory,Ink.gold],6);
      if(event==='mend') {burst([Ink.teal,Ink.ivory],7);if(!silent) say('Corn mended one feather.');}
      if(event==='clear'||event==='hide') burst([Ink.gold,Ink.teal],3);
      if(event==='stage'&&!silent) say('Entering '+Playfield.chapters[w.stage]);
    }
    for(const p of particles) {
      p.x+=p.vx*interval;p.y+=p.vy*interval;p.vy+=245*interval;p.angle+=interval*3;p.life-=interval*1.3;
    }
    particles=particles.filter(p=>p.life>0);
    if(!silent) HarvestBand.music(w);
    if(w.status!=='play') {
      screen=w.status;
      if(!silent) {
        best=Math.max(w.score,best);
        try {localStorage.setItem('bramble.supper.best',String(best));} catch {}
        say((screen==='escaped'?'You escaped!':'Caught!')+' Score '+w.score+'. Press Enter to run again.');
      }
    }
  }
  function replayInput() {
    const o=w.objects.find(o=>o.type!=='corn'&&!o.passed);
    if(!o) return {};
    const ahead=(o.x-w.x)/w.speed;
    return {jump:o.type==='bale'&&ahead<.41,duck:['knife','cover'].includes(o.type)&&ahead<.47,dash:o.type==='oven'&&ahead<.34};
  }
  function pressPhoto(scene) {
    preview=true;
    if(scene==='title') return;
    w=Chase.create(seed);screen='play';
    const ticks=scene==='play'?162:scene==='kitchen'?3132:4200;
    for(let i=0;i<ticks&&screen==='play';i++) simulate(scene==='caught'?{}:replayInput(),true);
  }
  function render() {
    if(screen==='title') Poster.title(c,muted,clock);
    else if(screen==='guide') Poster.guide(c,muted);
    else if(screen==='caught'||screen==='escaped') Poster.result(c,w,Math.max(best,w.score),muted);
    else {
      Playfield.field(c,w,muted,particles);
      if(screen==='paused') Playfield.pause(c);
    }
    Ink.texture(c);
  }
  function fit() {
    const r=canvas.getBoundingClientRect(), scale=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(r.width*scale));canvas.height=Math.max(1,Math.round(r.height*scale));
    c.setTransform(canvas.width/1280,0,0,canvas.height/800,0,0);
    render();
  }
  const sample=params.get('scene');
  if(['title','play','kitchen','caught','escaped'].includes(sample)) pressPhoto(sample);
  // Read-only observations give the local accessibility and browser checks a stable view.
  window.SupperBreak=Object.freeze({observe() {
    const world=w?{...w,objects:w.objects.map(o=>({...o})),events:[...w.events]}:null;
    if(world) delete world.plan;
    return {screen,world,best,muted};
  }});
  fit();window.addEventListener('resize',fit);document.documentElement.dataset.ready='yes';
  say(screen==='title'?'Supper Break. Press Enter to make a break.':screen);
  function frame(now) {
    const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
    if(!preview) {
      clock+=dt;
      if(screen==='play') {
        acc+=dt;
        while(acc>=interval&&screen==='play') {simulate(input.take(w.x));acc-=interval;}
      }
      render();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
