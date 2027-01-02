// The wall: a parable about pluralistic ignorance. One place that slowly changes, one modern scene, and back.
import{PI,C,clamp,lerp,ramp,ss,outC,wob,hash,pick,at,S,L,P,ell,box,dot,glow,grad,rgba,mix,person,stone,stoneWall,moon,stars,sky,cloud,hills,tree,grass,buried,house,lantern,lamp,dust,smoke,bubble,skyline,windowLit}from'./kit.js';
const gy=x=>lerp(760,-60,ss(x,-1900,300));                    // the hill: height of the ground at x
const WX=560,WW=700,WH=1020,ROW=34,CELL=54;                   // the wall
const GIRL={x:330,kid:true,style:'long',hair:'#4a2f1f',coat:C.accent,seed:3,skin:'#e0ab86'};
const FOLK={0:{old:true,hat:'chef',apron:true,beard:true,coat:'#6b6350',seed:40},2:{style:'bun',dress:true,coat:'#4d3f58',scarf:'#8d5a4a',seed:41},'-2':{style:'bald',beard:true,hair:'#2a211c',coat:'#4a3a30',s:1.1,seed:42}};

function hill(g,t,f){
 const T4=f.on('L4'),stop=f.on('L10-.2'),drop=f.on('L12:one'),light=f.v('light'),wall=f.v('wall'),gh=f.v('ghosts'),x0=f.left-80,x1=f.right+80;
 sky(g,f.left,-2400,f.right,900,mix('#04060d','#0a1024',light),mix('#0a0f1c','#15233f',light),mix('#101523','#2a3c5c',light));
 at(g,f.cam.x*.35,f.cam.y*.2,0,1,g=>stars(g,t,-1700,-2200,1700,-100,150,.45+.4*light));
 moon(g,905,-770,74,1-ss(wall,.80,.97)*(1-ss(f.since('L18'),.5,2)));cloud(g,500+t*6,-980,1.5,.10);cloud(g,1350-t*4,-560,1.8,.08);cloud(g,-500+t*5,-640,1.4,.09);
 at(g,f.cam.x*.25,0,0,1,g=>{hills(g,x0-900,x1+900,420,210,'#0d1420',1);hills(g,x0-900,x1+900,560,160,'#0b111a',2.4)});
 for(const[x,s,k,n]of[[-1500,1.5,'round',1],[-1180,1.2,'bare',2],[1420,1.6,'bare',3],[1640,1.3,'round',4],[-2250,1.7,'round',5],[1980,1.7,'pine',6]])if(f.sees(x,260))tree(g,x,gy(x)+16,s,k,n,t);
 // the wall
 const fall=f.since('L18'),rows=Math.ceil(WH/ROW);if(wall>.8&&fall<1)glow(g,905,-1000,520,'#9fb4d8',.22);
 stoneWall(g,WX,gy(WX)+4,WW,WH,wall,{row:ROW,cell:CELL,move:(i,X,Y)=>{if(fall<=0)return[0,0,0];const r=(gy(WX)-Y)/WH,d=fall-.1-(1-r)*1.7-hash(i)*.5;if(d<=0)return[wob(t,40,i)*1.5,0,0];const e=Math.min(d,1.1),end=gy(WX)-10-hash(i+3)*70-Y;return[(hash(i+8)-.5)*760*outC(e/1.1),Math.min(end,-90*e+1150*e*e),(hash(i+5)-.5)*6*e]}});
 // the ground
 let d=`M${x0} 2400`;for(let x=x0;x<=x1;x+=30)d+=`L${x} ${gy(x)}`;d+=`L${x1} 2400Z`;S(g,new Path2D(d),grad(g,0,-60,0,1500,mix('#15171a','#222b2b',light),mix('#0e0f12','#151b1d',light),'#08090c'),{a:.65});
 for(let i=0;i<46;i++){const x=-2600+i*105+60*hash(i);if(f.sees(x,60)){grass(g,x,gy(x)+3+24*hash(i+3));if(i%3===0)L(g,`M${x+40} ${gy(x)+70+60*hash(i+7)}q16 -10 34 0`,.14)}}
 buried(g,-2700,1900,gy,150,2,1000);
 // the fields and the village below
 for(let i=0;i<9;i++){const x=-2900+i*150;if(f.sees(x,200))for(let r=0;r<4;r++)L(g,`M${x} ${gy(x)+60+r*52}q70 -16 140 0`,.12+.22*light,1.6,mix('#8a7a4a',C.accent,light))}
 for(const[x,s,n]of[[-2060,1.15,1],[-1800,1,2],[-2330,1.25,3],[-2600,1.05,4],[-1610,.85,5]])if(f.sees(x,260)){house(g,x,gy(x)+8,s,n,f.v('homes'));smoke(g,t,x+50*s,gy(x)-190*s,.7,.16*f.v('homes'))}
 // everybody
 const base=-420+38*(Math.min(t,stop)-T4)+f.v('rush');const j0=Math.floor((-2050-base)/125),j1=Math.ceil((500-base)/125);
 for(let j=j0;j<=j1;j++){const x=base+j*125;if(x<-2050||x>500||!f.sees(x,170))continue;if(t>stop&&Math.abs(x-GIRL.x)<115)continue;const y=gy(x),who=FOLK[j]||{seed:j+60,hat:[,'cap',,'wide','hood',,][((j%6)+6)%6],dress:hash(j+60)>.6,style:hash(j+31)>.6?'long':hash(j+31)>.45?'bun':'short',beard:hash(j+12)>.8,old:hash(j+17)>.86},walking=t<stop,td=drop+Math.abs(x-GIRL.x)/820+hash(j+5)*.3,k=t-td,up=ss(k,0,.35);
  g.save();g.globalAlpha=1-ramp(x,440,500)*(walking?1:0);
  if(gh>0)person(g,t,{...who,x:x-34,y:y-16,pose:'sad',to:{hip:0,lean:.02,head:.12+.16*Math.sin(t*5+j),fL:[-9,0],fR:[9,0],hL:[-12,62],hR:[14,62]},k:1,ghost:gh,s:(who.s||1)*1.04});
  let pose='back',dir=1,head;if(j===0&&t>T4){const q=f.since('L5');if(q>0&&q<3.4){head=-.55+.2*Math.sin(q*2.2);if(q>.5&&q<1.7)dir=-1}}
  person(g,t,{...who,x,y,dir,walk:walking?.92:0,stride:17,pose:head===undefined?pose:{hip:-9,lean:.42,head,fL:[-12,0],fR:[14,0],hL:[14,-6],hR:[20,-2]},to:'stand',k:walking?0:up,lantern:j%3===0?'back':0,lit:1,hold:(g,p)=>{if(k<0)stone(g,p.shoulder[0]-22,p.shoulder[1]-18,56,40,j,.35)}});
  if(k>=0){const e=Math.min(k,.42),yy=y-150+150*(e/.42)**2;stone(g,x-34*(1+e),yy-16-(k>.42&&k<.7?22*Math.sin((k-.42)/.28*PI):0),56,40,j,.35-e*3);dust(g,x-46,y-4,k-.42)}
  g.restore()}
 // the girl
 const on=f.since('L10-.6');if(on>0){const y=gy(GIRL.x),q=f.since('L10:put'),k=ss(q,0,.7),ask=f.since('L11'),a=ss(on,0,.6),home=f.since('L19');g.save();g.globalAlpha=a;glow(g,GIRL.x,y-70,230,C.accent,.20*a);person(g,t,{...GIRL,y,dir:ask>-.1&&t<f.on('L17')?-1:1,pose:'carry',to:q>.9||q<0?(ask>0&&ask<2.6?'talk':home>0?'up':'stand'):'kneel',k:q<0?0:q<.9?k:1,hold:(g,p)=>{if(q<.55)stone(g,46,p.shoulder[1]+44,44,32,2)}});if(q>=.55)stone(g,GIRL.x+44,y-12,30,22,2);g.restore()}
 if(light>0){g.save();g.globalCompositeOperation='lighter';g.fillStyle=`rgba(90,115,170,${.07*light})`;g.fillRect(f.left,f.top,f.right-f.left,f.bottom-f.top);g.restore()}
}
function meeting(g,t,f){
 g.fillStyle=grad(g,0,-900,0,700,'#12131b','#1a1a24','#0c0c12');g.fillRect(f.left,f.top,f.right-f.left,f.bottom-f.top);for(let x=-900;x<=900;x+=180)L(g,`M${x} -900V420`,.06);S(g,box(-1200,420,2400,900),'#0b0b10',{a:.2});
 S(g,box(-700,-760,250,430),'#080c18',{a:.5});g.save();g.clip(P(box(-700,-760,250,430)));skyline(g,-760,-430,-320,3,.4);g.restore();L(g,'M-575 -760V-330M-700 -545H-450',.4);
 // the plan nobody understands
 S(g,box(-300,-690,640,380,10),'#161b24',{a:.8});const dr=ss(t,f.on('L15'),f.on('L15')+2.4);g.save();g.beginPath();g.rect(-300,-690,640*dr,380);g.clip();for(const[x,y,w,h]of[[-260,-650,110,60],[-90,-570,120,60],[90,-660,130,60],[180,-470,120,60],[-240,-430,120,60]])S(g,box(x,y,w,h,8),'#202835',{a:.7});L(g,'M-150 -620C-60 -700 20 -480 90 -630M-30 -510C40 -330 130 -600 180 -440M-180 -430C-220 -560 60 -380 180 -450M220 -600C330 -560 320 -500 260 -470M-120 -400C-20 -340 20 -520 -60 -510',.7,1.200,C.accent);L(g,'M170 -350q24 -40 48 0t48 0M-90 -350h90l-14 -12m14 12l-14 12',.6);g.restore();
 for(const x of[-260,0,260]){L(g,`M${x} -1100V-820`,.35);S(g,`M${x-46} -790Q${x-40} -826 ${x} -828Q${x+40} -826 ${x+46} -790Z`,'#25262f',{a:.6});glow(g,x,-770,420,'#ffd9a0',.16);dot(g,x,-790,12,6,'#fff0cf')}
 const lo=f.since('L16:laughs'),laugh=ss(lo,-1.3,-.9),joke=f.since('L16'),hand=f.since('L15:raises');
 person(g,t,{x:470,y:430,s:1.75,dir:-1,coat:'#3d4454',style:'short',hair:'#77706a',pose:laugh>.5?'laugh':'talk',seed:9,scarf:'#7a3f3a',jacket:true});
 [-420,-275,-130,15,160].forEach((x,i)=>{const mid=i===2,w={x,y:470,s:1.6,seed:i*3+20,style:['bun','short','long','bald','short'][i],beard:i===3,coat:pick(C.coat,i*2+1),jacket:true};const n=ss(joke,.1+i*.05,.5+i*.05)*laugh;
  if(laugh>0)person(g,t,{...w,x:x-30,y:446,pose:'sad',to:'sad',ghost:laugh*.95,s:1.66});
  const r=mid?ss(hand,-.5,0)*(1-ss(hand,.35,.8)):0;person(g,t,{...w,pose:mid&&hand<1?{hip:0,lean:0,head:0,fL:[-10,0],fR:[10,0],hL:[-14,60],hR:[lerp(20,22,r),lerp(56,-16,r)]}:'stand',to:'laugh',k:n});
  const b=ss(t,f.on('L15:nobody')+i*.13,f.on('L15:nobody')+i*.13+.25)*(1-ss(joke,-.1,.2));if(b>0)at(g,x+8,60-(i%2)*34,0,b,g=>bubble(g,0,0,84,72,g=>{g.fillStyle=C.accent;g.font='52px Fr';g.textAlign='center';g.textBaseline='middle';g.fillText('?',0,3)}))});
 S(g,'M-560 300Q0 268 460 300L500 344Q0 312 -600 344Z','#3a2b20',{a:.8});S(g,'M-600 344Q0 312 500 344V600H-600Z','#241a14',{a:.5});for(const x of[-430,-150,120])S(g,box(x,288,60,14,3),'#cfc6b0',{a:.5});
}
// lifts the camera a little so the ground sits low in the picture
const up=q=>q.map(([m,x,y,z])=>[m,x,y-190/z,z]);
export default{
 tail:2.4,captionY:.70,strong:['me','moon','girl','down','ignorance','alone','first'],
 scenes:{hill,meeting},
 cuts:[[0,'hill'],['L15','meeting',.7],['L17+.35','hill',.7]],
 title:{at:'L13:pluralistic',until:'L14end+.1',lines:['Pluralistic','Ignorance'],y:.22},
 // [moment, x, y, zoom]. Always moving, never jumping
 camera:{
  hill:up([[0,-560,120,1.55],['L1end',-150,-60,1.25],['L2end',470,-190,1.35],['L3end',-120,-90,.62],['L4',-440,130,2.3],['L4end',-340,110,2.5],['L5:hundred',-420,120,.85],['L5end',-520,170,.9],['L6',-120,0,1.9],['L6:smith',-520,130,2.0],['L7',-420,110,1.25],['L7end',-260,60,1.15],['L8+.8',640,-470,.66],['L8end',720,-560,.60],['L9',-300,150,.6],['L9end',-2180,560,.88],['L10',200,-60,1.7],['L10end',350,-110,2.3],['L11end',260,-100,1.7],['L12:one',120,-60,1.2],['L12end',-330,110,.72],['L13',560,-700,.72],['L14end',840,-1010,.70],['L17',880,-420,.95],['L18',900,-430,.80],['L18end',780,-420,.68],['L19',420,-190,1.05],['end',240,-430,.55]]),
  meeting:[['L15-.5',20,-40,.80],['L15end',10,70,.88],['L16',15,95,.90],['L17+.5',25,125,.95]]},
 // slow changes. between two moments they move smoothly
 values:{wall:[[0,.10],['L3',.16],['L8+.4',.26],['L8end',1]],light:[[0,.9],['L8+1.2',.85],['L8end+.4',.06],['L18+.8',.06],['L18end+.6',1]],homes:[[0,1],['L9+.5',1],['L9end-.1',.05],['L18end',.05],['L19end',1]],ghosts:[['L7-.3',0],['L7+.6',.95],['L7end',.95],['L8+.5',0]],rush:[['L8',0],['L8end',1500]]},
 sounds:[[0,'night',.9],['L1','steps',.5],['L2-.2','stone',.8],['L3','wind',.6],['L4:breaking','low',.7],['L5+.4','murmur',.35],['L7','low',.8],['L8','rise',.5],['L8end-.2','boom',.7],['L9','wind',.8],['L10:put+.5','stone',1],['L11','night',.6],['L15-.3','murmur',.5],['L16:laughs-.8','laugh',.9],['L17-.2','wind',.5],['L19','night',.7],
  on=>[...Array(13)].map((_,i)=>[on('L12:one')+.42+i*.16+.05*hash(i),'stone',.75-.03*i]),on=>[...Array(9)].map((_,i)=>[on('L18')+.5+i*.22,'stone',.6]),['L18+.6','thunder',.5]],
};
