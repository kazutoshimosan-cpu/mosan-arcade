// Twin propeller hum and short original postal-radio signals, synthesized locally.
window.Radio = (() => {
  let context, master, motor, second, filter;
  let enabled = false;
  function toggle() {
    if (!context) {
      context = new AudioContext();
      master = context.createGain(); master.gain.value=0; master.connect(context.destination);
      filter=context.createBiquadFilter(); filter.type="lowpass"; filter.frequency.value=205;filter.connect(master);
      motor=context.createOscillator();motor.type="sawtooth";motor.connect(filter);motor.start();
      second=context.createOscillator();second.type="triangle";second.connect(filter);second.start();
    }
    enabled=!enabled;
    if (enabled) context.resume().catch(()=>{});
    master.gain.setTargetAtTime(enabled?.057:0,context.currentTime,.09);
    return enabled;
  }
  function update(s,paused) {
    if(!enabled)return;
    const time=context.currentTime, rpm=paused?26:33+s.throttle*43;
    motor.frequency.setTargetAtTime(rpm,time,.12);
    second.frequency.setTargetAtTime(rpm*1.016,time,.13);
    filter.frequency.setTargetAtTime(paused?75:140+s.speed*2.4,time,.1);
  }
  function signal(type) {
    if(!enabled)return;
    const good=["center","stamp","touchdown","delivered"].includes(type);
    const notes=good?[587,784,988]:[392,294];
    notes.forEach((hz,i)=>{
      const now=context.currentTime+i*.105;
      const osc=context.createOscillator(), env=context.createGain();
      osc.type="sine";osc.frequency.value=hz;osc.connect(env);env.connect(master);
      env.gain.setValueAtTime(.001,now);env.gain.exponentialRampToValueAtTime(.45,now+.015);
      env.gain.exponentialRampToValueAtTime(.001,now+.18);
      osc.start(now);osc.stop(now+.19);osc.onended=()=>{osc.disconnect();env.disconnect();};
    });
  }
  return {toggle,update,signal};
})();
