/* Ink, type, and the grained stock shared by the county's printed posters. */
window.Ink = (() => {
  const navy = '#20383a', ivory = '#faebc5', red = '#b33e27', teal = '#367f79', gold = '#e5af44';
  const slab = '"Superclarendon", "Rockwell", Georgia, serif';
  const condensed = '"DIN Condensed", Impact, "Arial Narrow", sans-serif';
  const mono = '"Courier New", monospace';
  function type(c, s, x, y, size, family, color, opt = {}) {
    c.save();
    c.translate(x, y);
    c.font = (opt.italic ? 'italic ' : '') + (opt.weight || 'bold') + ' ' + size + 'px ' + family;
    c.textAlign = opt.align || 'left';
    c.textBaseline = 'alphabetic';
    if (opt.space) c.letterSpacing = opt.space + 'px';
    if (opt.width) c.scale(opt.width / Math.max(1,c.measureText(s).width),1);
    c.fillStyle = color;
    c.fillText(s,0,0);
    c.restore();
  }
  function path(c, pts, fill, stroke, width = 2) {
    c.beginPath(); c.moveTo(...pts[0]);
    for (const p of pts.slice(1)) c.lineTo(...p);
    if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function rule(c, x1, y1, x2, y2, color = navy, width = 2) {
    path(c,[[x1,y1],[x2,y2]],null,color,width);
  }
  function ellipse(c, x, y, rx, ry, fill, angle=0) {
    c.fillStyle = fill; c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,Math.PI*2); c.fill();
  }
  function feather(c,x,y,size,color,rotation = 0, vein = ivory) {
    c.save(); c.translate(x,y); c.rotate(rotation); c.scale(size/32,size/32);
    path(c,[[-12,14],[-10,6],[-12,3],[-7,-5],[0,-11],[12,-15],[11,-6],[8,0],[4,2],[5,4],[-3,10],[-8,11]],color);
    rule(c,-14,16,6,-6,vein,1.6); c.restore();
  }
  function arrow(c,x,y,length,color) {
    rule(c,x,y,x+length,y,color,3);
    path(c,[[x+length-9,y-7],[x+length,y],[x+length-9,y+7]],null,color,3);
  }
  function burst(c,x,y,outer,inner,points,color,rotation=0) {
    const pts=[];
    for (let i=0;i<points*2;i++) {
      const a=rotation+i*Math.PI/points, r=i%2?inner:outer;
      pts.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);
    }
    path(c,pts,color);
  }
  function grainTile() {
    const sheet=document.createElement('canvas'); sheet.width=213; sheet.height=189;
    const ctx=sheet.getContext('2d'), data=ctx.createImageData(sheet.width,sheet.height);
    let seed=43718;
    function roll() { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
    for (let i=0;i<data.data.length;i+=4) {
      const light=roll()>.53, v=light?250:40;
      data.data[i]=v; data.data[i+1]=light?230:35; data.data[i+2]=light?177:28;
      data.data[i+3]=Math.floor(roll()**3*31);
    }
    ctx.putImageData(data,0,0);
    for (let i=0;i<140;i++) {
      const x=roll()*213,y=roll()*189;
      rule(ctx,x,y,x+roll()*3,y-.3,roll()>.5?'#ffedc64d':'#714c3c32',roll()*.7+.3);
    }
    return sheet;
  }
  let grain;
  function texture(c) {
    grain ||= c.createPattern(grainTile(),'repeat');
    c.fillStyle=grain; c.fillRect(0,0,1280,800);
  }
  function speaker(c,x,y,muted,foreground=navy) {
    path(c,[[x-12,y-4],[x-6,y-4],[x+1,y-11],[x+1,y+11],[x-6,y+4],[x-12,y+4]],foreground);
    c.strokeStyle=foreground; c.lineWidth=2.5;
    if (muted) {
      rule(c,x+6,y-4,x+14,y+4,foreground,2); rule(c,x+6,y+4,x+14,y-4,foreground,2);
    } else for (const r of [7,12]) { c.beginPath(); c.arc(x+1,y,r,-.77,.77); c.stroke(); }
  }
  function label(c,s,x,y,color=navy,align='left',size=16) {
    type(c,s,x,y,size,mono,color,{align,space:1.4});
  }
  return {navy,ivory,red,teal,gold,slab,condensed,mono,type,path,rule,ellipse,feather,arrow,burst,texture,speaker,label};
})();
