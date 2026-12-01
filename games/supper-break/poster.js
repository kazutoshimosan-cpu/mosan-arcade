/* The opening broadside and the two printed outcomes, drawn at the press size. */
window.Poster = (() => {
  const I=window.Ink, {navy,ivory,red,teal,gold,type,path,rule,ellipse,label}=I;
  function frame(c, caption, muted) {
    c.fillStyle=ivory; c.fillRect(0,0,1280,800);
    c.strokeStyle=navy; c.lineWidth=2; c.strokeRect(20,19,1240,762);
    rule(c,36,79,1244,79,navy,2);
    I.feather(c,60,48,32,red,-.12);
    type(c,'BRAMBLE COUNTY',88,55,22,I.condensed,navy,{space:2});
    rule(c,268,35,268,60,navy,1);
    label(c,caption,287,53,navy,'left',14);
    if(caption==='A THANKSGIVING ESCAPE') {
      type(c,'FIELD GUIDE',968,54,20,I.condensed,navy,{space:.9});
      c.strokeStyle=navy;c.lineWidth=1;c.strokeRect(1072,34,27,25);
      type(c,'H',1085,52,15,I.mono,navy,{align:'center'});
      rule(c,1130,36,1130,58,navy,1);
    }
    I.speaker(c,1197,47,muted);
    type(c,'M',1223,53,16,I.mono,navy);
  }
  function farmPrint(c) {
    // A circular woodcut. The figures run through its lower edge into the margin.
    const cx=922,cy=385,r=277;
    c.save(); c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.clip();
    c.fillStyle='#e4be74'; c.fillRect(cx-r,cy-r,r*2,r*2);
    for (let i=0;i<47;i++) {
      const a=i*.134;
      path(c,[[884,365],[884+Math.cos(a)*391,365+Math.sin(a)*391],
        [884+Math.cos(a+.043)*391,365+Math.sin(a+.043)*391]],'#efd193');
    }
    ellipse(c,903,289,98,98,'#d86636');
    for (let i=0;i<8;i++) rule(c,812,314+i*7,994,314+i*7,'#e4be74',1+i*.49);
    const mountains=[[599,399],[664,354],[710,372],[775,321],[835,363],[906,322],[959,350],[1010,301],[1080,351],[1118,333],[1162,361],[1229,319],[1276,431],[1276,490],[599,490]];
    path(c,mountains,'#8caaa0');
    path(c,[[600,437],[688,410],[748,429],[842,372],[898,396],[1007,350],[1095,396],[1154,380],[1252,425],[1252,500],[600,500]],'#5d8a80');
    path(c,[[600,463],[706,428],[812,441],[952,389],[1031,421],[1192,405],[1264,419],[1264,575],[600,575]],'#bd8b4e');
    for (let i=0;i<22;i++) {
      const y=432+i*5;
      rule(c,600,y+39,1265,y-37,'#d5a45a',2.5);
    }
    // Hillside barn with a gambrel roof, pentagonal loft and plank cuts.
    path(c,[[1007,389],[1008,343],[1020,317],[1047,303],[1115,315],[1135,344],[1134,389]],'#b05135');
    path(c,[[1038,346],[1046,325],[1059,316],[1117,320],[1137,345]],'#394c47');
    path(c,[[1000,347],[1016,316],[1044,299],[1115,310],[1122,318],[1058,312],[1047,322],[1036,348]],'#243f3e');
    path(c,[[1014,389],[1014,357],[1027,352],[1035,358],[1035,387]],navy);
    for(let i=0;i<14;i++) rule(c,1040+i*6.4,348,1040+i*6.4,385,'#dc9a60',1.3);
    ellipse(c,1027,334,4,6,'#edc886');
    for (let i=0;i<12;i++) {
      const xx=629+i*52, yy=424+Math.sin(i*1.8)*8, h=15+i%3*7;
      path(c,[[xx-7,yy],[xx,yy-h],[xx+7,yy],[xx+2,yy-3],[xx+2,yy+4],[xx-2,yy+4]],'#3a665d');
    }
    for (let i=0;i<5;i++) {
      const xx=724+Math.sin(i*2.7)*39+i*68, yy=203+(i%3)*18;
      path(c,[[xx-7,yy-2],[xx,yy+1],[xx+9,yy-3],[xx+1,yy+5]],'#716541');
    }
    path(c,[[568,555],[799,495],[1017,481],[1238,443],[1280,552],[1280,650],[535,680]],'#45776b');
    path(c,[[580,577],[773,527],[957,521],[1238,465],[1262,489],[999,552],[783,552],[580,617]],'#e5b657');
    for (let i=0;i<16;i++) {
      const x=630+i*44,y=550-i*3;
      path(c,[[x,y],[x-4,y-14],[x+2,y-5],[x+6,y-20],[x+5,y-5],[x+14,y-11]],'#233f3b');
    }
    c.restore();
    // Broken, tapered shadow strands keep the bottom of the print open.
    path(c,[[579,625],[662,606],[763,598],[930,604],[1070,565],[1245,552],
      [1165,583],[1045,606],[963,628],[826,640],[723,635],[644,644],[671,631]],'#406a61');
    path(c,[[717,648],[861,636],[958,637],[1092,605],[1143,600],[1036,631],[972,649],[820,654]],'#c18a50');
  }
  function titleWord(c,s,x,y,width,size) {
    type(c,s,x+5,y+7,size,I.slab,red,{width});
    type(c,s,x+2,y+2,size,I.slab,ivory,{width});
    type(c,s,x,y,size,I.slab,navy,{width});
  }
  function callToAction(c,s,x,y,width) {
    path(c,[[x+4,y+6],[x+width+6,y+6],[x+width+2,y+67],[x+2,y+67]],navy);
    path(c,[[x,y],[x+width,y],[x+width-4,y+60],[x-4,y+60]],red,navy,2);
    type(c,s,x+24,y+40,31,I.condensed,'#fff2d2',{space:1.8});
    I.arrow(c,x+width-58,y+30,32,ivory);
  }
  function controlStrip(c) {
    rule(c,36,685,1244,685,navy,3);
    rule(c,36,691,1244,691,navy,1);
    label(c,'THE',54,721,red,'left',14); type(c,'GETAWAY',53,750,28,I.condensed,navy,{space:1.2});
    const stops=[['bale','FARMYARD','↑  JUMP THE BALES',.64,214],['knife','PANTRY','↓  DUCK THE KNIVES',.62,570],['oven','HOT KITCHEN','SPACE  DASH THE OVENS',.36,914]];
    for(const [kind,place,action,scale,x] of stops) {
      rule(c,x-51,704,x-51,762,navy,1);
      c.save();c.beginPath();c.rect(x-50,697,101,68);c.clip();
      c.translate(x,kind==='knife'?795:757);c.scale(scale,scale);Props.draw(c,kind,0,0,1.4);c.restore();
      label(c,place,x+57,721,red,'left',13);
      type(c,action,x+56,750,22,I.condensed,navy,{space:.5});
    }
  }
  function title(c,muted,t=0) {
    frame(c,'A THANKSGIVING ESCAPE',muted);
    farmPrint(c);
    // The pursuer and the bird use their in-game articulated prints.
    Cast.farmer(c,695,607,.99,'run',1.0+Math.sin(t*1.7)*.12);
    Cast.turkey(c,983,617,2.53,'hero',.6+Math.sin(t*1.4)*.13);
    c.save();c.translate(62,158);c.rotate(-.042);
    rule(c,0,0,51,0,red,3); label(c,'WANTED FOR THANKSGIVING DINNER',63,5,red,'left',15);
    titleWord(c,'SUPPER',-4,129,576,142);
    titleWord(c,'BREAK',-4,261,587,164);
    c.restore();
    type(c,'Dinner has other plans.',67,478,40,'Georgia',navy,{italic:true});
    type(c,'Outrun the farmer, clear the kitchen,',69,520,19,I.mono,navy);
    type(c,'and live to gobble another day.',69,547,19,I.mono,navy);
    callToAction(c,'MAKE A BREAK',69,580,302);
    label(c,'↵ ENTER',397,614,navy,'left',15);
    controlStrip(c);
  }
  function guide(c,muted) {
    frame(c,'FIELD GUIDE',muted);
    type(c,'THE GETAWAY',58,177,76,I.slab,navy);
    type(c,'How to live through Thanksgiving.',61,218,27,'Georgia',teal,{italic:true});
    const rows=[
      ['bale','JUMP','↑  /  W','Left click','Leap over the hay bales.'],
      ['knife','DUCK','↓  /  S','Hold right click','Get under the blade. Duck in a crate to lose the farmer.'],
      ['oven','DASH','SPACE','Middle click','Burst through the oven before the heat catches you.'],
    ];
    rows.forEach(([prop,action,key,mouse,desc],i)=>{
      const y=266+i*105;
      rule(c,60,y-12,1220,y-12,navy,1);
      c.save();c.beginPath();c.rect(62,y-7,100,89);c.clip();
      c.translate(109,y+(prop==='knife'?89:68));c.scale(.5,.5);Props.draw(c,prop,0,0,1.2);c.restore();
      type(c,action,182,y+33,31,I.condensed,red);
      type(c,key,379,y+33,23,I.mono,navy);type(c,mouse,592,y+33,23,I.mono,navy);
      type(c,desc,182,y+69,21,'Georgia',navy);
    });
    rule(c,60,568,1220,568,navy,2);
    type(c,'Steer with A / D, ← / →, or point. You can also click the action strip.',64,605,20,I.mono,navy);
    type(c,'Every 12th ear of corn mends a missing feather. Three lost feathers end the run.',64,641,20,'Georgia',navy);
    callToAction(c,'BACK',65,680,209);
    label(c,'H  /  ESC',300,716,navy);
  }
  function result(c,w,best,muted) {
    const win=w.status==='escaped';
    frame(c,'THE HARVEST GAZETTE',muted);
    label(c,'THANKSGIVING EVENING EDITION',60,116,red,'left',15);
    label(c,'BRAMBLE COUNTY  •  FINAL REPORT',1218,116,navy,'right',15);
    rule(c,56,135,1224,135,navy,3);rule(c,56,141,1224,141,navy,1);
    c.save(); c.translate(62,175); c.rotate(-.025);
    label(c,win?'NEWS FROM THE BACK GATE':'NEWS FROM THE FARM',0,21,red,'left',17);
    titleWord(c,'BIRD',0,151,440,164);
    titleWord(c,win?'ESCAPES!':'CAUGHT!',0,278,616,130);c.restore();
    type(c,win?'The table will have to wait.':'One feather short of freedom.',65,498,32,'Georgia',navy,{italic:true});
    if (win) {
      I.ellipse(c,978,493,226,17,'#c6aa74',-.022);
      path(c,[[714,510],[820,493],[947,491],[1050,472],[1189,478],[1085,491],[983,508],[840,517]],'#719086');
      c.save();c.translate(939,495);c.scale(1.12,1.12);Props.draw(c,'exit',0,0,2);c.restore();
      Cast.farmer(c,796,488,.64,'search',0);
      Cast.turkey(c,1062,514,1.65,'win',1.6);
      for(const [x,y,size,r] of [[1162,266,28,.4],[1142,231,17,-.4],[811,253,20,-.7],[1184,311,14,.9]]) {
        I.feather(c,x,y,size,r<0?teal:gold,r);
      }
    } else {
      c.save();c.translate(498,100);c.scale(.60,.60);farmPrint(c);c.restore();
      Cast.farmer(c,938,502,1.32,'lunge',1.3);
      Cast.turkey(c,1063,524,1.39,'caught',1.7);
    }
    rule(c,60,536,1220,536,navy,2);
    const stats=[['DISTANCE',Math.floor(w.meters)+' / '+w.goal+' m'],['SCORE',String(w.score).padStart(4,'0')],['CORN',String(w.corn)],['BEST SCORE',String(best).padStart(4,'0')]];
    stats.forEach(([name,value],i)=>{
      const x=65+i*307;label(c,name,x,568,teal,'left',15);type(c,value,x,618,44,I.condensed,navy);
    });
    rule(c,60,641,1220,641,navy,1);
    callToAction(c,'RUN AGAIN',65,677,264);label(c,'↵ ENTER',355,713,navy);
    const streak=w.streakBest+' clean move'+(w.streakBest===1?'':'s')+' in a row';
    type(c,w.streakBest?streak:'Another run, another route.',1215,719,25,'Georgia',teal,{italic:true,align:'right'});
  }
  return {title,result,guide,callToAction};
})();
