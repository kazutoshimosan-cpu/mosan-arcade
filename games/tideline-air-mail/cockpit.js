// The brass instruments, gyro strip and paper route plot share the pilot's live readings.
window.Cockpit = (() => {
  const canvases = new Map();
  function surface(id) {
    let el = canvases.get(id);
    if (!el) { el = document.getElementById(id); canvases.set(id, el); }
    const w = el.clientWidth, h = el.clientHeight, ratio = Math.min(devicePixelRatio || 1, 2);
    if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
      el.width = Math.round(w * ratio); el.height = Math.round(h * ratio);
    }
    const g = el.getContext("2d");
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    return {g, w, h};
  }
  function path(g, points, fill, stroke, width = 1) {
    g.beginPath();
    points.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
    if (fill) { g.closePath(); g.fillStyle=fill; g.fill(); }
    if (stroke) { g.lineWidth=width; g.strokeStyle=stroke; g.stroke(); }
  }
  function insignia() {
    const g = document.getElementById("insignia").getContext("2d");
    g.clearRect(0,0,100,84);
    for (let n=0;n<3;n++) {
      const y=12+n*12;
      path(g,[[6+n*7,y],[62-n*5,y],[54-n*5,y+7],[19+n*7,y+7]],"#ffad80");
    }
    path(g,[[25,53],[59,32],[93,30],[72,57],[47,64]],"#ffe6bd");
    path(g,[[32,52],[61,50],[84,34]],null,"#a5523c",4);
    path(g,[[33,70],[62,63],[57,70],[37,75]],"#f48359");
  }
  const tau = 2*Math.PI;
  function gauge(id,value,max,stripe) {
    const {g,w,h}=surface(id);
    const r=Math.min(w,h)*.49;
    g.save(); g.translate(w/2,h/2);g.scale(r,r);
    const circle=(radius,color) => {g.beginPath();g.arc(0,0,radius,0,tau);g.fillStyle=color;g.fill();};
    circle(.99,"#0e2023");circle(.94,"#84978a");circle(.90,"#3a4e48");circle(.82,"#152d30");
    g.lineWidth=.055;g.strokeStyle=stripe;g.beginPath();g.arc(0,0,.69,Math.PI*1.36,Math.PI*1.83);g.stroke();
    for(let i=0;i<=24;i++){
      const a=Math.PI*(.77+1.46*i/24), c=Math.cos(a), s=Math.sin(a);
      path(g,[[c*.77,s*.77],[c*(i%4?.66:.56),s*(i%4?.66:.56)]],null,i%4?"#8ba69d":"#e2d9b7",i%4?.024:.05);
    }
    const a=Math.PI*(.77+1.46*Math.max(0,Math.min(1,value/max)));
    g.save();g.rotate(a);
    path(g,[[-.15,-.054],[.71,-.012],[.74,0],[.65,.025],[-.15,.065]],"#ffd488");g.restore();
    circle(.10,"#e1976e");circle(.055,"#746855");
    path(g,[[-.13,.59],[.13,.59]],null,"#a6c1af",.025);g.restore();
  }
  function compass(heading) {
    const {g,w,h}=surface("bearing"), center=w/2, spacing=w/66;
    const bottom=h*.86;
    g.textAlign="center";g.textBaseline="alphabetic";
    for(let deg=Math.floor((heading-32)/5)*5;deg<=heading+32;deg+=5){
      const x=center+(deg-heading)*spacing, real=(deg+720)%360, major=real%15===0;
      path(g,[[x,bottom],[x,bottom-(major?8:4)]],null,"#90a79e");
      if(major && Math.abs(x-center)>w*.11){
        g.fillStyle="#c5cfc0";g.font="9px Menlo,monospace";
        g.fillText(real%90===0?["N","E","S","W"][real/90]:String(real).padStart(3,"0"),x,bottom-12);
      }
    }
    g.fillStyle="#f2c77c";g.font="bold 9px Menlo,monospace";g.fillText("HDG",center,h*.26);
    g.fillStyle="#f7dfb2";g.font="bold 19px Menlo,monospace";g.fillText(String(Math.round((heading+360)%360)%360).padStart(3,"0")+"°",center,h*.64);
    path(g,[[center-4,bottom-6],[center+4,bottom-6],[center,bottom]],"#ff986f");
  }
  function routeChart(s) {
    const {g,w,h}=surface("tracemap");
    g.fillStyle="rgba(19,49,53,.89)";g.fillRect(0,0,w,h);g.strokeStyle="#c3d2ba88";g.strokeRect(.5,.5,w-1,h-1);
    g.fillStyle="#d7e4d2";g.font="bold 8px Menlo,monospace";g.fillText("ROUTE CHART",10,13);
    g.textAlign="right";g.fillStyle="#eeb77c";g.fillText("N →",w-9,13);g.textAlign="left";
    const plot=(x,z)=>[9+z*(w-19)/5000,h*.59+x*h/2050];
    g.save();g.beginPath();g.rect(2,19,w-4,h-21);g.clip();
    for(const coast of Archipelago.coastlines || []) {
      path(g,coast.map(p=>plot(p.x,p.z)),"#45685e","#88a78e",.65);
    }
    const points=[[0,0],...s.gates.map(gate=>[gate.x,gate.z]),[s.runway.x,s.runway.z+180]];
    const track=points.map(([x,z])=>plot(x,z));
    g.setLineDash([2,2]);path(g,track,null,"#e8dfaa",1);g.setLineDash([]);
    s.gates.forEach((gate,i)=>{
      const [x,y]=track[i+1];g.beginPath();g.arc(x,y,i===s.gateIndex?2.8:1.7,0,tau);g.fillStyle=i<s.gateIndex?"#85bcb1":i===s.gateIndex?"#ffae70":"#d8d4ac";g.fill();
    });
    const runwayStart=plot(s.runway.x,s.runway.z), runwayEnd=plot(s.runway.x,s.runway.z+s.runway.length);
    path(g,[runwayStart,runwayEnd],null,"#ffdfba",3);
    const [x,y]=plot(s.x,s.z);g.translate(x,y);g.rotate(s.heading);
    path(g,[[5,0],[-3,-3],[-2,0],[-3,3]],"#ff9165","#173639",.7);g.restore();
  }
  function draw(s) {
    gauge("speedDial",s.speed*1.943844,145,"#96c5a2");
    gauge("altDial",s.y*3.28084,800,"#e69e68");
    compass(s.heading*180/Math.PI);
    routeChart(s);
  }
  return {draw,insignia};
})();
