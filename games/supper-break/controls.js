window.RunControls=(()=>{
  function attach(canvas, commands) {
    const held=new Set(), pressed=new Set();
    let byPointer=false, pointerX=420, crouch=false;
    const actionKeys=new Set(['Enter','Space','ArrowUp','KeyW','ArrowDown','KeyS','ArrowLeft','KeyA','ArrowRight','KeyD','KeyP','Escape','KeyM','KeyH']);
    function clear() {held.clear();pressed.clear();crouch=false;byPointer=false;}
    window.addEventListener('keydown',e=>{
      if(!actionKeys.has(e.code)) return;
      e.preventDefault();
      if(e.repeat) return;
      commands.wake();
      if(e.code==='KeyM') return commands.mute();
      if(e.code==='KeyH'||e.code==='Escape'&&commands.screen()==='guide') return commands.guide();
      if(e.code==='KeyP'||e.code==='Escape') return commands.pause();
      const screen=commands.screen();
      if(screen!=='play') {
        if(e.code==='Enter'||e.code==='Space') commands.confirm();
        return;
      }
      held.add(e.code);
      if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)) byPointer=false;
      if(e.code==='ArrowUp'||e.code==='KeyW') pressed.add('jump');
      if(e.code==='Space') pressed.add('dash');
    });
    window.addEventListener('keyup',e=>held.delete(e.code));
    const point=e=>{
      const r=canvas.getBoundingClientRect();
      return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*800/r.height};
    };
    function menuButton(s,p) {
      if(s==='title') return p.x>=62&&p.x<=382&&p.y>=575&&p.y<=652;
      if(s==='guide') return p.x>=57&&p.x<=282&&p.y>=675&&p.y<=754;
      if(s==='escaped'||s==='caught') return p.x>=58&&p.x<=341&&p.y>=670&&p.y<=750;
      return s==='paused';
    }
    canvas.addEventListener('pointermove',e=>{
      const p=point(e),s=commands.screen();
      if(s==='play'&&p.y>115&&p.y<697) {pointerX=Math.max(280,Math.min(580,p.x));byPointer=true;}
      canvas.style.cursor=menuButton(s,p)||s==='title'&&p.y<76&&p.x>955||p.y<95&&p.x>1135||s==='play'&&p.y>707?'pointer':'default';
    });
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>{
      e.preventDefault();canvas.focus({preventScroll:true});commands.wake();
      const p=point(e),s=commands.screen();
      if(s!=='play') {
        if(s!=='paused'&&p.x>1160&&p.y<76) return commands.mute();
        if(s==='title'&&p.x>=956&&p.x<1120&&p.y<76) return commands.guide();
        if(menuButton(s,p)) commands.confirm();
        return;
      }
      if(p.y<102&&p.x>1134) return p.x>=1196?commands.pause():commands.mute();
      if(p.y>704) {
        if(p.x>=715) pressed.add('dash');
        else if(p.x>=432) crouch=true;
        else if(p.x>=225) pressed.add('jump');
        else {pointerX=p.x<112?280:580;byPointer=true;}
      } else if(e.button===2) crouch=true;
      else if(e.button===1) pressed.add('dash');
      else pressed.add('jump');
      if(canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointerup',()=>{crouch=false;});
    window.addEventListener('pointercancel',clear);
    window.addEventListener('blur',()=>{clear();if(commands.screen()==='play') commands.pause();});
    function take(x) {
      const right=held.has('ArrowRight')||held.has('KeyD'),left=held.has('ArrowLeft')||held.has('KeyA');
      const axis=byPointer?Math.max(-1,Math.min(1,(pointerX-x)/19)):Number(right)-Number(left);
      const value={axis,jump:pressed.has('jump'),duck:crouch||held.has('ArrowDown')||held.has('KeyS'),dash:pressed.has('dash')};
      pressed.clear();return value;
    }
    return {clear,take};
  }
  return {attach};
})();
