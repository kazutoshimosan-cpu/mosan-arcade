// Connect the postal route, flight instruments, chase camera and pilot's controls.
(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const sky=byId("sky"), g=sky.getContext("2d",{alpha:false});
  const keys=new Set(), params=new URLSearchParams(location.search);
  const chapters={beacon:0,narrows:1,arrival:2,switchback:3};
  const book=byId("stampBook"), lights=byId("approachLights");
  const stampCells=Array.from({length:Flight.create().gates.length},(_,i)=>{
    const cell=document.createElement("i");cell.textContent=String(i+1);book.append(cell);return cell;
  });
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const lerpAngle=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
  let contract=0, panel="", heard=0, sound=false, best=0;
  try {best=Number(localStorage.getItem("tideline.highscore"))||0;} catch {}
  let flight=Flight.create("demo",contract,chapters[params.get("leg")]||0);
  let yaw=flight.heading, pitch=flight.pitch*.42, bank=flight.bank*.10;
  let lookX=0,lookY=0,drag=null,last=performance.now(),accumulator=0,hudTime=0;
  function chaseView(dt) {
    const s=flight;
    const w=sky.clientWidth,h=sky.clientHeight,ratio=Math.min(devicePixelRatio||1,1.5);
    if(sky.width!==Math.round(w*ratio)||sky.height!==Math.round(h*ratio)){
      sky.width=Math.round(w*ratio);sky.height=Math.round(h*ratio);
    }
    g.setTransform(ratio,0,0,ratio,0,0);
    const ease=1-Math.exp(-dt*5.5);
    if(!drag) {lookX*=Math.exp(-dt*3.4);lookY*=Math.exp(-dt*3.4);}
    s.lookX=lookX;s.lookY=lookY;
    yaw=lerpAngle(yaw,s.heading+lookX,ease);pitch+=(s.pitch*.42+lookY-pitch)*ease;bank+=(s.bank*.095-bank)*ease;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(bank),sr=Math.sin(bank);
    const camera={x:s.x-44*sy,y:s.y+13-lookY*33,z:s.z-44*cy};
    const focal=Math.min(w*.80,h*1.37), horizon=h*.395;
    function project(x,y,z) {
      const dx=x-camera.x,dy=y-camera.y,dz=z-camera.z;
      const side=dx*cy-dz*sy, forward=dx*sy+dz*cy;
      const depth=forward*cp+dy*sp,up=dy*cp-forward*sp;
      const scale=focal/Math.max(0.1,depth);
      return {x:w/2+(side*cr-up*sr)*scale,y:horizon-(up*cr+side*sr)*scale,depth,scale,visible:depth>4};
    }
    return {width:w,height:h,focal,horizon,project,camera,yaw,pitch,roll:bank};
  }
  function text(id,v) {
    const el=byId(id), value=String(v);
    if(el.textContent!==value) el.textContent=value;
  }
  function updateHUD() {
    const s=flight,gate=s.gates[s.gateIndex],target=gate||s.runway;
    const km=Math.hypot(target.x-s.x,target.z-s.z)/1000;
    const rolled=s.phase==="rollout";
    text("modeLabel",s.mode==="demo"?"AUTOPILOT  /  ROUTE PREVIEW":s.mode==="play"?"AIR MAIL  /  LIVE FLIGHT":"AIR MAIL  /  FLIGHT LOG");
    text("sector",s.phase!=="route"?"Kestrel Airstrip":s.z>1840?"Outer Passage":s.z>800?"Lantern Isles":"Kestrel Sound");
    text("legNumber",gate?String(s.gateIndex+1).padStart(2,"0"):"RW");
    text("nextRelay",gate?gate.name:rolled?"Postal airstrip":"Runway 36");
    text("distance",rolled?"ON GROUND":km.toFixed(1)+" KM");
    const secs=Math.ceil(s.remaining);
    text("clock",String(Math.floor(secs/60)).padStart(2,"0")+":"+String(secs%60).padStart(2,"0"));
    text("score",String(s.score).padStart(4,"0"));
    text("knots",String(Math.round(s.speed*1.943844)).padStart(2,"0"));
    text("feet",Math.round(s.y*3.28084));
    text("throttle",Math.round(s.throttle*100)+"%");text("fuel",Math.round(s.fuel)+"%");
    byId("throttleBar").style.width=(s.throttle*100)+"%";byId("fuelBar").style.width=s.fuel+"%";
    text("legText",gate?"MAIL STAMPS":rolled?"ROLLOUT":"FINAL APPROACH");
    text("stamps",gate?s.passed+" / "+s.gates.length:rolled?"RWY 36":s.approachCue.toUpperCase());
    book.hidden=!gate;lights.hidden=s.phase!=="approach";
    if(gate)stampCells.forEach((cell,i)=>{
      const stamp=s.stampBook[i];
      cell.className=i===s.gateIndex?"current":stamp;
      cell.title=s.gates[i].name+" · "+(i===s.gateIndex?"next":stamp);
      cell.textContent=stamp==="center"?"✦":stamp==="stamp"?"●":stamp==="miss"?"×":String(i+1);
    });
    if(!lights.hidden) {
      const white=clamp(2+Math.round(s.glideError/7),0,4);
      lights.querySelectorAll("i").forEach((lamp,i)=>{lamp.style.background=lamp.style.color=i<white?"#fff8d8":"#ff7659";});
    }
    const ev=s.lastEvent;
    if(ev && ev.id!==heard) {heard=ev.id;Radio.signal(ev.type);}
    const useful=ev && s.t-ev.at<2.4;
    byId("callout").hidden=!!panel||!(useful||s.stall||(s.mode==="play"&&s.phase==="approach"));
    if(!byId("callout").hidden) {
      text("calloutType",s.stall?"STALL WARNING":useful?(ev.points?"POSTAL RADIO   +"+ev.points+" PTS":"POSTAL RADIO"):"RUNWAY 36");
      text("calloutText",s.stall?"Lower nose · release brake · add power":useful?ev.title:s.approachCue);
    }
    Cockpit.draw(s);
  }
  function guideToTarget(view) {
    const s=flight,flag=byId("homing");
    if(s.mode!=="play"||panel||s.phase==="rollout"){flag.hidden=true;return;}
    const destination=s.gates[s.gateIndex]||s.runway;
    const p=view.project(destination.x,destination.y,destination.z);
    flag.hidden=p.visible && p.x>24 && p.x<view.width-24 && p.y>14 && p.y<view.height-14;
    if(flag.hidden)return;
    const course=Math.atan2(destination.x-s.x,destination.z-s.z);
    const error=Math.atan2(Math.sin(course-view.yaw),Math.cos(course-view.yaw));
    const heading=String(Math.round((course*180/Math.PI+360)%360)%360).padStart(3,"0")+"°";
    const label=s.phase==="route"?"RELAY":"RWY";
    if(p.visible && p.x>24 && p.x<view.width-24){
      flag.style.left="calc(50% - 52px)";flag.style.right="auto";
      flag.style.top=p.y<14?"26%":"82%";
      text("homing",(p.y<14?"▲ ABOVE  ":"▼ BELOW  ")+label);
      return;
    }
    flag.style.top="52%";
    flag.style.left=error<0?"16px":"auto";flag.style.right=error>=0?"16px":"auto";
    text("homing",error<0?"◀ "+label+" "+heading:label+" "+heading+" ▶");
  }
  function begin(mode,chapter=0) {
    flight=Flight.create(mode,contract,chapter); keys.clear();drag=null;
    yaw=flight.heading;pitch=flight.pitch*.42;bank=flight.bank*.095;lookX=lookY=0;
    heard=flight.eventId; accumulator=0;closePanel();
    byId("startButton").innerHTML=mode==="play"?'Flight menu <kbd>P</kbd>':'Take controls <kbd>↵</kbd>';
    byId("contractButton").disabled=mode==="play";
    byId("chartNext").hidden=mode!=="demo";
    byId("contractButton").innerHTML=Flight.contracts[contract].name+(mode==="play"?"":" <i>⌄</i>");
    updateHUD();
  }
  function closePanel() {
    panel="";byId("overlay").hidden=true;keys.clear();last=performance.now();
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  }
  function openPanel(kind) {
    panel=kind;keys.clear();drag=null;byId("overlay").hidden=false;byId("callout").hidden=true;
    const action=byId("sheetAction"),secondary=byId("sheetSecondary"),body=byId("sheetBody");
    secondary.hidden=true;byId("closeSheet").hidden=false;byId("closeSheet").onclick=()=>closeOrReturn();
    if(kind==="help") {
      text("sheetKicker","PT–07  /  PILOT HANDBOOK");text("sheetTitle","Flight manual");
      body.innerHTML='<p>Carry the mail through seven relay rings, then land on runway 36. Center stamps and consecutive deliveries earn extra postage.</p><dl><dt>W / S</dt><dd>Add / reduce throttle</dd><dt>↑ / ↓</dt><dd>Nose down / climb</dd><dt>A / D or ← / →</dt><dd>Bank left / right</dd><dt>Q / E</dt><dd>Rudder left / right</dd><dt>Space</dt><dd>Airbrake / wheel brakes</dd><dt>Mouse drag</dt><dd>Look around the aircraft</dd><dt>P / R / M</dt><dd>Pause / restart / sound</dd></dl><p><strong>Landing</strong> · Aim for 58–75 kt on final. Level the wings, ease the descent at the threshold and brake after touchdown.</p>';
      text("sheetAction","Return to flight");action.onclick=closeOrReturn;
    } else if(kind==="contracts") {
      text("sheetKicker","COASTAL DIVISION  /  DISPATCH");text("sheetTitle","Select a contract");
      body.innerHTML=Flight.contracts.map((c,i)=>'<p><strong>'+c.name+'</strong> · '+c.seconds+' seconds<br>'+c.description+'</p>').join("");
      secondary.hidden=false;text("sheetAction",Flight.contracts[0].name);text("sheetSecondary",Flight.contracts[1].name);
      action.onclick=()=>{contract=0;begin("demo");};secondary.onclick=()=>{contract=1;begin("demo");};
    } else if(kind==="result") {
      const s=flight, win=s.mode==="won";
      text("sheetKicker",s.result.grade+"  /  FLIGHT REPORT");text("sheetTitle",s.result.title);
      body.innerHTML="<p>"+s.result.detail+"</p><dl><dt>Mail score</dt><dd>"+s.score+" pts</dd><dt>Stamp book</dt><dd>"+s.passed+" of "+s.gates.length+" relays · "+s.perfect+" centered</dd><dt>Best chain</dt><dd>"+s.bestStreak+" consecutive</dd>"+(win?"<dt>Landing</dt><dd>"+s.landingBonus+" pts · "+Math.round(s.touchSpeed*1.943844)+" kt</dd>":"")+"<dt>Personal best</dt><dd>"+best+" pts</dd></dl>";
      byId("closeSheet").hidden=true;text("sheetAction","Fly again");action.onclick=()=>begin("play");
      secondary.hidden=false;text("sheetSecondary","Watch route");secondary.onclick=()=>begin("demo");
    } else {
      text("sheetKicker","TIDELINE AIR MAIL  /  "+Flight.contracts[contract].name.toUpperCase());text("sheetTitle","Flight paused");
      body.innerHTML="<p>"+Flight.contracts[contract].description+"</p>"+(flight.mode==="play"?"<p>Press <kbd>R</kbd> to restart this contract.</p>":"");
      text("sheetAction","Resume flight");action.onclick=closePanel;
      secondary.hidden=false;text("sheetSecondary",flight.mode==="play"?"Watch route":"Take controls");secondary.onclick=()=>begin(flight.mode==="play"?"demo":"play");
    }
    action.focus({preventScroll:true});
  }
  function closeOrReturn() {
    if(flight.result && (flight.mode==="won"||flight.mode==="lost"))openPanel("result");else closePanel();
  }
  function pause() {
    if(panel==="result")return;
    if(panel)closeOrReturn();else openPanel("pause");
  }
  function toggleSound() {
    sound=Radio.toggle();byId("soundButton").setAttribute("aria-pressed",String(sound));
    byId("soundIcon").style.color=sound?"#bde5aa":"";
    byId("soundButton").title="Sound "+(sound?"on":"off")+" (M)";
  }
  byId("soundButton").setAttribute("aria-pressed","false");byId("soundButton").onclick=toggleSound;
  byId("helpButton").onclick=()=>panel==="help"?closeOrReturn():openPanel("help");
  byId("pauseButton").onclick=pause;byId("contractButton").onclick=()=>openPanel("contracts");
  byId("startButton").onclick=()=>flight.mode==="play"?pause():begin("play");
  byId("chartNext").onclick=()=>begin("demo",flight.z<800?1:flight.z<1840?3:flight.z<3650?2:0);
  const flyKeys=new Set(["KeyW","KeyS","KeyA","KeyD","KeyQ","KeyE","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"]);
  window.addEventListener("keydown",e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==="Enter" && document.activeElement?.tagName==="BUTTON")return;
    if(flyKeys.has(e.code)) {if(!panel){e.preventDefault();keys.add(e.code);}return;}
    if(e.repeat)return;
    switch(e.code){
      case "Enter": if(panel==="result"||(!panel&&flight.mode==="demo"))begin("play");else if(panel)closeOrReturn();break;
      case "Escape": case "KeyP": pause();break;
      case "KeyH": if(panel==="help")closeOrReturn();else openPanel("help");break;
      case "KeyM": toggleSound();break;
      case "KeyR": begin("play");break;
      default:return;
    }
    e.preventDefault();
  });
  window.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",()=>{keys.clear();drag=null;if(!panel&&flight.mode==="play")openPanel("pause");});
  sky.addEventListener("pointerdown",e=>{if(panel)return;sky.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:lookX,b:lookY};});
  sky.addEventListener("pointermove",e=>{if(drag){lookX=clamp(drag.a+(e.clientX-drag.x)/sky.clientWidth*1.9,-.72,.72);lookY=clamp(drag.b+(e.clientY-drag.y)/sky.clientHeight*.55,-.21,.21);}});
  sky.addEventListener("lostpointercapture",()=>{drag=null;});
  function tick(now) {
    const delta=Math.min(.12,Math.max(0,(now-last)/1000));last=now;
    if(!panel) {
      accumulator+=delta;
      while(accumulator>=1/60){Flight.step(flight,1/60,keys);accumulator-=1/60;}
      if(flight.mode==="won"||flight.mode==="lost"){
        best=Math.max(best,flight.score);try{localStorage.setItem("tideline.highscore",String(best));}catch{}
        openPanel("result");
      }
    }
    const view=chaseView(panel?0:delta);
    Archipelago.draw(g,view,flight);Aircraft.drawGates(g,view,flight);Aircraft.draw(g,view,flight);
    if(now>=hudTime){updateHUD();guideToTarget(view);Radio.update(flight,!!panel);hudTime=now+65;}
    requestAnimationFrame(tick);
  }
  window.Tideline={read:()=>({...flight,panel,cameraYaw:yaw,sound})};
  Cockpit.insignia();begin("demo",chapters[params.get("leg")]||0);requestAnimationFrame(tick);
})();
