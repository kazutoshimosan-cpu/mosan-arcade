/* A plucked string, heel taps, and a two-note turkey call, synthesized locally. */
window.HarvestBand=(()=>{
  let ctx, bus, muted=false, beat=-1;
  function wake() {
    if(!ctx) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if(!Audio) return;
      ctx=new Audio();bus=ctx.createGain();bus.gain.value=muted?0:.24;bus.connect(ctx.destination);
    }
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
  }
  function note(freq,length,wave='triangle',level=.45,delay=0,endPitch=freq) {
    if(!ctx || muted || ctx.state!=='running') return;
    const t=ctx.currentTime+delay, osc=ctx.createOscillator(), vol=ctx.createGain();
    osc.type=wave;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(endPitch,t+length);
    vol.gain.setValueAtTime(.0001,t);vol.gain.exponentialRampToValueAtTime(level,t+.008);
    vol.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(vol);vol.connect(bus);osc.start(t);osc.stop(t+length+.02);
    osc.onended=()=>{osc.disconnect();vol.disconnect();};
  }
  function event(s) {
    if(s==='jump') note(185,.16,'triangle',.63,0,480);
    if(s==='duck') note(170,.09,'sine',.6,0,98);
    if(s==='dash') {note(160,.23,'sawtooth',.13,0,650);note(260,.2,'triangle',.35,.04,720);}
    if(s==='corn') {note(698,.12,'sine',.60);note(932,.16,'triangle',.35,.07);}
    if(s==='clear' || s==='hide') {note(392,.13);note(523,.15,'triangle',.4,.1);}
    if(s==='mend') [392,494,587,784].forEach((n,i)=>note(n,.21,'sine',.48,i*.06));
    if(s==='hit' || s==='lunge') {note(247,.26,'sawtooth',.16,0,71);note(185,.17,'triangle',.55,.12,116);}
    if(s==='caught') [294,277,247,196].forEach((n,i)=>note(n,.31,'triangle',.60,i*.17));
    if(s==='escaped' || s==='stage' || s==='start') {
      const tune=s==='escaped'?[349,440,523,698,880,1046]:[349,440,523];
      tune.forEach((n,i)=>note(n,.26,'triangle',.44,i*.085));
    }
    if(s==='hide'||s==='escaped') {
      // Quick downward throat pulses make the bird answer the plucked strings.
      const delay=s==='escaped'?.54:.20;
      [310,270,298,233,218].forEach((pitch,i)=>{
        note(pitch,.071,'triangle',.38,delay+i*.052,pitch*.63);
        note(pitch*2.2,.052,'sine',.16,delay+i*.052,pitch*1.6);
      });
    }
  }
  function music(w) {
    const tick=Math.floor(w.time/(.29-w.stage*.016));
    if(tick===beat) return;beat=tick;
    const root=[146.83,174.61,196][w.stage];
    const tune=[0,7,12,0,5,9,7,0,0,7,10,0,5,7,3,0];
    if(tick%4===0) note(root*(tick%8===4?.75:1),.31,'sine',.31);
    if(tune[tick%16]) {
      const pitch=root*2**(tune[tick%16]/12);
      note(pitch,.18,'triangle',.16);note(pitch*2,.07,'sine',.07);
    }
  }
  function mute(value) {
    muted=value;
    if(bus) bus.gain.setTargetAtTime(value?0:.24,ctx.currentTime,.012);
  }
  return {wake,event,music,mute};
})();
