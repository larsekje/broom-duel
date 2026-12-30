// Broom flying for a copy of the castle walk. Everything new lives here; walk.js only calls Broom.shaders, init, fly, tick, view, draw and look.
// Units are feet and seconds. Today's flying (walk.js) is the yardstick: 46 ft/s, 150 with Shift, and it closes in on a new speed at the rate SNAPPY.
{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,G=32.2,KMH=1.09728;
const TUNE={
 snappy:3.2,        // how fast speed follows the keys, the same as today's flying. Higher is quicker
 grip:5,            // how fast sideways sliding dies. Today's flying has 3.2. Lower feels like ice
 bite:240,          // hardest sideways pull in ft/s2. The turn radius is speed squared over this, so it opens up with speed
 biteFrom:140,      // above this speed the broom bites less and less, so the fastest turns open up even more
 turnKeep:.9,       // share of the sideways speed that a turn carries over into the new direction
 // slowing down, in ft/s2. Slow flying stops as quickly as ever; a fast broom has weight and needs room
 level:9,          // how fast leftover speed up or down dies when you are no longer looking that way. Sideways has its own grip, so corners still slide
 brakes:{hard:128,bite:.25,glide:100,ease:62,easy:[45,95],follow:9,turn:2},   // S; seconds before S grips fully; no key; Shift let go; below and above these speeds: no limit, full limit; how fast the flight follows your eyes meanwhile, and how much tighter than at full speed it may turn
 climb:.28,         // how much slower straight up is
 pull:30,           // how hard a vertical dive adds speed
 dive:45,diveFast:55, // most extra speed from a dive, without and with Shift
 last:2.6,          // seconds the dive speed takes to fade to a third
 bank:.30,          // most the view leans, in radians
 shakeFrom:168,top:205, // speed where the shaking starts, and full speed
 // risk and reward (key R): speed you earn on top of the ordinary speed
 risk:{pull:36,most:82,mostFast:112,     // a long steep dive keeps adding speed, up to this
  drag:.10,drag2:.0022,          // the fastest part fades first, the rest hangs on
  climbCost:16,climbSoft:.9,     // height costs speed, but a run-up carries you
  near:15,close:3.5,gain:30,nearMost:62, // feet from stone, ground or lake: where the reward starts, where it is full, and what it gives
  calmG:4.5,turnCost:15,          // turns below this many G are free; above it they eat what you earned
  body:1.75,  // how far your eyes stay from the stone when you hit it
  clear:1.35, // and the least distance when the hit throws your head forward. Closer than this the picture cuts into the wall
  throwAt:.55,          // how hard a crash (0 to 1) throws you off
  slideFrom:120,slideTo:195,slideFor:.30, // with wider turns: sliding sideways this fast for this long tears you off. It shakes first, so you can ease off
  slipAt:200,                    // sideways speed in one jerk that tears you off; only reachable well above ordinary speed
  gravity:42,
 top:262,shakeFrom:165},
 // crashes: force is the speed straight into the stone, 115 ft/s = 1
 hit:{full:115,stop:.03,stopMore:.06,  // the split second where everything holds still, and more of it for a hard hit
  punch:15,twist:5.5,jolt:1,         // how far the head is thrown, how far the view twists, how much it rattles
  bounce:.45,slow:.35,slowFor:.35}, // speed you come back off the wall with; how slow time runs just after, and for how long
 loop:{from:60,bite:1.7,ease:.5,rest:.35,fallAt:40}, // loops: speed you need, extra grip while looping, how much gentler the G-force is, pause before you roll upright, speed below which you drop out upside down
 die:{hit:120,fall:85,water:135}, // speed straight into it that kills: on the broom, falling on stone, falling in the lake (ft/s)
 jump:{up:17,steer:38,feet:56}, // jumping off: the kick upwards, how much you steer in the air, hardest landing on your feet
 drift:{from:50,full:165,fast:105,faster:195, // sideways speed where a drift starts and is full, and the speed it needs
  loose:.42,      // how much of the grip a full drift takes away
  pull:.85,       // how hard the broom drags your view back out of the turn, radians a second
  heavy:.40,      // how much heavier the mouse gets when you turn further in
  boost:26,most:24}, // speed won per second of drift, and the most from one drift, paid out when it bites again
 roll:{speed:4.2,quick:9,level:3.2,grip:.45}, // Q and E: turns a second in radians, how quickly it starts, how fast you level out when you let go, extra grip when you roll into a turn
 body:{head:.075,headMost:.55,   // feet your head swings for each G, and the most
  arms:.115,armsMost:.52,         // the same for the broom in your hands
  lag:.95,lagMost:.34,           // how far the broom trails behind when you look round, in radians at most
  camera:.30, cameraMost:.52,     // hard corners: how far the picture tilts with you on top of the ordinary lean, and the most in all (.52 is 30 degrees)
  bank:.62,                       // and how far the broom tips, always further than the picture
  rein:{lean:.62,nose:.30,lens:.05,shake:.55}, // hard braking, for as long as it lasts: you hang forward over the handle, its nose comes up, the lens closes in, it shudders
  lurch:[.55,1.15,.6],            // feet you are thrown sideways, forwards and up by a SUDDEN change: braking, launching. A steady push fades out of it
  dip:.10, heel:.09,              // how far the view dips and tips with it, in radians
  lens:.15,                       // and the lens: closes in as you brake, opens as you shoot off
  settle:{lurch:.92,head:.85,arms:.62,trail:.68},   // how the swing dies: 1 comes back once and stops, .3 bobs back and forth
  tuck:{from:90,full:200,forward:.50,down:.46,into:.38,lean:.24}, // at speed you ride like a cyclist: between these speeds you go forwards and down over the handle, your head goes into the corner with the broom, and the picture tilts this much further. Braking sits you up
  gusts:1},                       // how much the wind knocks you about
 gust:{wall:34,push:72,most:105,calm:1.5,buffet:85,shake:.85,nose:2.6,roll:75,settle:1.25,slow:.35},   // a blast beside you: the wave takes you off the broom if it throws you at stone faster than this; shove in ft/s and at most, how soon the air is calm, the buffeting, how much the nose wanders and is thrown aside, the rolling, how soon it settles, share of the extra speed lost
 meteor:{from:224,at:228,full:250}, // 250 km/h: you burn like a meteor from here, fully a little above
 boom:182, // 200 km/h: the bang when you go through it
 dark:5,            // G-force you can hold for ever; above it your sight goes
};
const PARTS=[['dive','Faster down than up'],['last','Speed lasts after a dive'],['bank','Lean in turns'],['wide','Wider turns at speed'],['loop','Loops'],['fx','Wind, shaking and G-force'],['risk','Risk: close passes, crashes, falling off']];const KEYS=['6','7','8','T','L','0','R'];
let store={};try{store=JSON.parse(localStorage.getItem('broomflight-parts')||'{}')}catch{}
const keep=()=>{try{localStorage.setItem('broomflight-parts',JSON.stringify(store))}catch{}};
const part=k=>store[k]!==false,power=()=>calm?0:part('fx')?(store.power??1):0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-dt*r)),soft=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]);
let O,W,cam,mesh=null,extra=0,climbing=0,close=0,wasClose=0,sideOf=0,bump=0,slip=0,seen=9,gapSeen=99,fall=null,safe=null,safeT=0,held=false,seat=0,was=[0,0,0],yawWas=0,clock=0,beat=0,chain=null,told=0,freeze=0,bits=[],bitMesh=null,out=null;
const S={hot:0,lit:false,tip:null,kick:[0,0,0],kv:[0,0,0],tw:[0,0,0],tv:[0,0,0],jolt:0,daze:0,scrape:0,wait:0,dead:0,tell:'',flip:0,still:9,rush:0,hv:[0,0,0],bp:[0,0,0],bv:[0,0,0],lv:0,lw:0,lagR:0,lr:0,wasFlip:0,tilt:0,tight:0,rein:0,on:0,tuck:0,corner:0,lu:[0,0,0],lz:[0,0,0],af:[0,0,0],as:[0,0,0],wide:1,keys:0,turning:0,fast:false,drift:0,out:0,held:0,paid:0,stay:false,lie:0,a:[0,0,0],head:[0,0,0],nod:0,roll:0,spin:0,lagY:0,lagP:0,zoom:1,speed:0,shake:0,strain:0,black:0,wake:0,streak:0,cloth:0};
const risky=()=>part('risk')&&!!O?.near,nearness=()=>clamp(1-(gapNow-TUNE.risk.close)/(TUNE.risk.near-TUNE.risk.close),0,1),top=()=>risky()?TUNE.risk.top:TUNE.top,shakes=()=>risky()?TUNE.risk.shakeFrom:TUNE.shakeFrom;let gapNow=99;
const forward=()=>{const c=Math.cos(cam.pitch);return[Math.cos(cam.yaw)*c,Math.sin(cam.yaw)*c,Math.sin(cam.pitch)]};
// loops: the mouse may carry you past straight up. Upside down, sideways is mirrored so left stays left on the screen
const over=()=>Math.cos(cam.pitch)<0,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
function steer(x,y){if(!B.active()||S.dead||S.down)return false;const c=Math.cos(S.flip),n=Math.sin(S.flip);[x,y]=[x*c+y*n,y*c-x*n];   // up on the mouse is always up on the tilted screen
 const p=cam.pitch;let q=p-y;const free=part('loop')&&!fall&&len([W.vx,W.vy,W.vz])>TUNE.loop.from;cam.yaw-=x*(over()?-1:1)*(S.out*x<0?1-TUNE.drift.heavy*S.drift:1);
 if(p<=1.5&&q>1.5&&!free)q=1.5;if(p>=-1.5&&q<-1.5&&!(free&&c<-.2))q=-1.5;   // downwards only if you have rolled onto your back first
 if(q>2*Math.PI-1.5){q-=2*Math.PI;S.pw-=2*Math.PI}else if(q<1.5-2*Math.PI){q+=2*Math.PI;S.pw+=2*Math.PI}if(Math.abs(x)+Math.abs(y)>.0008)S.still=0;cam.pitch=q;return true}
// the same direction described the right way up, with the half roll kept in the picture and let go of slowly
function upright(){if(over()){cam.yaw+=Math.PI;yawWas+=Math.PI;cam.pitch=clamp(wrap(Math.PI-cam.pitch),-1.5,1.5);S.flip=wrap(S.flip+Math.PI);for(const v of [S.a,S.head,S.lu,S.lz,S.af,S.as]){v[0]*=-1;v[2]*=-1}}else cam.pitch=clamp(wrap(cam.pitch),-1.5,1.5);S.pw=cam.pitch}
function mount(){const v=[W.vx,W.vy];O.setFly(true);rest();seat=.6;W.vx=v[0];W.vy=v[1];W.vz=14;W.air=false;was=[W.vx,W.vy,W.vz];play('call',.6)||whoosh(.8,0)}   // from your feet up onto the broom
function rest(){gale=[0,0,0];spin=[0,0];rough=0;extra=climbing=bump=slip=0;close=99;seen=9;gapSeen=99;fall=null;was=[W.vx,W.vy,W.vz];yawWas=cam.yaw;S.a=[0,0,0];S.corner=S.rein=S.on=S.tuck=0;S.lu=[0,0,0];S.lz=[0,0,0];S.af=[0,0,0];S.as=[0,0,0];S.strain=S.black=S.wake=0;freeze=S.daze=S.jolt=S.scrape=S.wait=S.dead=S.keys=S.turning=S.flip=S.rush=S.drift=S.held=S.paid=0;S.down=false;$('died').hidden=true;S.kick=[0,0,0];S.kv=[0,0,0];S.tw=[0,0,0];S.tv=[0,0,0];S.head=[0,0,0];S.hv=[0,0,0];S.bp=[0,0,0];S.bv=[0,0,0];S.lagY=S.lagP=S.lagR=S.lv=S.lw=S.lr=0}

// ---- the hit: everything holds still, your head carries on towards the stone, the view twists and rattles, dust and chips fly
const rnd=(a=1,b=0)=>b+(a-b)*Math.random(),snowy=()=>!!O.snow?.();
function spray(at,N,V,kind,n,go,size,life){for(let i=0;i<n;i++){let d=[rnd(1,-1),rnd(1,-1),rnd(1,-1)];const l=len(d)||1,k=dot(d,N)/l;d=d.map((v,j)=>v/l+N[j]*(k<0?-1.6*k:.35));const q=go*(.25+Math.random()*Math.random()*1.3);
  if(bits.length>=900)bits.shift();bits.push({p:at.map((v,j)=>v+N[j]*.15+d[j]*(kind===0?2.4:kind<4?.8:.3)),v:d.map((v,j)=>v*q+V[j]),s:size*rnd(1.5,.5),k:kind,t:0,l:life*rnd(1.3,.6),w:rnd(14,-14),q:Math.random()})}}
// lines of wind in the air itself: they stand still and you tear past them
function streaks(dt,V,p){const w=fall?.3*soft(S.speed,60,150):.25*soft(S.speed,70,150)+.75*soft(S.speed,140,240);let n=(260*w+S.rush*320*(S.speed>60))*dt*Math.min(1.2,p);n=Math.floor(n)+(Math.random()<n%1);if(!n)return;const l=S.speed||1,f=V.map(v=>v/l),r=[f[1],-f[0],0],m=Math.hypot(r[0],r[1])||1,R=r.map(v=>v/m),U=[R[1]*f[2]-R[2]*f[1],R[2]*f[0]-R[0]*f[2],R[0]*f[1]-R[1]*f[0]];
 for(let i=0;i<n&&bits.length<860;i++){const g=Math.random()*6.283,d=3+18*Math.random(),z=rnd(150,50);bits.push({p:[0,1,2].map(j=>cam[['x','y','z'][j]]+f[j]*z+R[j]*Math.cos(g)*d+U[j]*Math.sin(g)*d),v:[rnd(2,-2),rnd(2,-2),rnd(2,-2)],s:rnd(.06,.022),k:6,t:0,l:1.3*z/l+.05,w:0,q:Math.random()})}}
function bitsMove(dt){let n=0;for(const b of bits){b.t+=dt;if(b.t>=b.l)continue;const air=b.k===0?2.4:b.k===4?.5:.22,g=b.k===6?0:b.k===0?2:TUNE.risk.gravity,e=Math.exp(-dt*air);b.v[0]*=e;b.v[1]*=e;b.v[2]=b.v[2]*e-g*dt;for(let i=0;i<3;i++)b.p[i]+=b.v[i]*dt;bits[n++]=b}bits.length=n}
function impact(at,N,into,V,broken){const K=TUNE.hit,f=Math.min(1.3,into/K.full),p=Math.min(1.3,power()),c=Math.cos(cam.pitch),F=forward(),R=[Math.sin(cam.yaw),-Math.cos(cam.yaw),0],U=[-Math.cos(cam.yaw)*Math.sin(cam.pitch),-Math.sin(cam.yaw)*Math.sin(cam.pitch),c],side=-dot(N,R),front=-dot(N,F),low=-dot(N,U),h=Math.sqrt(f)*p;
 S.kv=S.kv.map((v,i)=>v-N[i]*K.punch*h);S.tv[0]+=K.twist*h*(-front*.9+low*-.8);S.tv[1]+=K.twist*h*side;S.tv[2]+=K.twist*h*(side*1.5+(Math.random()<.5?-.4:.4));
 S.jolt=Math.max(S.jolt,Math.min(1.2,.25+f)*p*K.jolt);S.daze=Math.max(S.daze,f>.35?Math.min(1,f):0);if(p>0)freeze=Math.max(freeze,K.stop+K.stopMore*Math.min(1,f));
 const along=V.map((v,i)=>v+N[i]*Math.max(0,-dot(V,N))),drag=along.map(v=>v*.7);spray(at,N,drag.map(v=>v*.6),0,Math.round(8+30*f),14+30*f,.9+1.0*f,1.7);spray(at,N,drag,1,Math.round(14+60*f),22+50*f,.045+.035*f,1.8);
 if(broken){spray(at,N,along.map(v=>v*.5),2,30,44,.05,2.2);spray(at,N,along.map(v=>v*.5),3,46,38,.085,2.4)}
 crunch(f,side,broken)}
function splash(at,f){const N=[0,0,1];for(let i=0;i<14;i++){const g=i/14*6.283,o=[Math.cos(g),Math.sin(g),0],q=at.map((v,j)=>v+o[j]*(4+4*f)+(j<2?[Math.cos(cam.yaw),Math.sin(cam.yaw)][j]*5:.3)),u=[o[0]*.45,o[1]*.45,.9];spray(q,u,[0,0,8+16*f],4,Math.round(3+17*f),10+18*f,.06,1.8);spray(q,u,[0,0,5+9*f],5,1+Math.round(2*f),6+7*f,1.4,1.3)}const p=Math.min(1.3,power());S.kv[2]-=14*p*f;S.tv[0]-=4*p*f;S.jolt=Math.max(S.jolt,.8*f*p);sploosh(f)}
// you are not nailed to the broom: head, arms and broom each hang on their own spring, swing past and settle, and the wind knocks at all of them
function sway(real,g,yaw,on,p){const K=TUNE.body,n=Math.max(1,Math.ceil(real/.005)),dt=real/n,q=Math.min(1.3,p),w=soft(S.speed,40,240),gust=on&&!fall?K.gusts*q*(.25+2.6*w*w):0,L=K.lagMost;
 const df=wrap(S.flip-S.wasFlip);S.wasFlip=S.flip;S.lagY=clamp(S.lagY+(on&&Math.abs(yaw)<5.9?yaw*real*K.lag:0),-L,L);S.lagR=clamp(S.lagR-(Math.abs(df)<1?df*.5:0),-.5,.5);
 const spring=(x,v,to,f,d)=>[x+(v+=(-(x-to)*f*f-2*d*f*v)*dt)*dt,v];
 for(let j=0;j<n;j++){const t=clock+j*dt;for(let i=0;i<3;i++){[S.lu[i],S.lz[i]]=spring(S.lu[i],S.lz[i],on&&!fall?-clamp((S.af[i]-S.as[i])/3.7,-1.2,1.2)+(i===1?K.rein.lean*S.rein:0):0,9.5,K.settle.lurch);const k=i===1?.7:1,wind=(Math.sin(t*(11+i*3.1)+i*2)*Math.sin(t*(3.7+i)+i)+.6*Math.sin(t*(23+i*5)+i*4))*gust;
   [S.head[i],S.hv[i]]=spring(S.head[i],S.hv[i]+wind*2.2*dt,clamp(-g[i]*K.head*k,-K.headMost,K.headMost)*q,8.5,K.settle.head);[S.bp[i],S.bv[i]]=spring(S.bp[i],S.bv[i]+wind*9*dt,clamp(-g[i]*K.arms*k,-K.armsMost,K.armsMost)*Math.min(1,q+.3),11.5,K.settle.arms)}
  [S.lagY,S.lv]=spring(S.lagY,S.lv+gust*.9*Math.sin(t*13.7)*Math.sin(t*4.1)*dt,0,10.5,K.settle.trail);[S.lagP,S.lw]=spring(S.lagP,S.lw+gust*.9*Math.sin(t*17.3+1)*Math.sin(t*5.3)*dt,0,11.5,K.settle.trail);[S.lagR,S.lr]=spring(S.lagR,S.lr+gust*1.3*Math.sin(t*9.1+2)*Math.sin(t*3.3)*dt,clamp(-g[0]*.05-yaw*.05,-.4,.4),9,K.settle.trail)}
 S.rein=ease(S.rein,on&&!fall?S.on*soft(S.speed,30,130):0,S.on?7:4,real);S.tuck=ease(S.tuck,on&&!fall?soft(S.speed,K.tuck.from,K.tuck.full)*(1-.85*S.rein):0,S.rein>.2?5:2.6,real);S.tight=ease(S.tight,on&&!fall?Math.max(S.drift,soft(Math.abs(S.spin),.5,1.9)*soft(S.speed,50,140)):0,6,real);
 S.tilt=ease(S.tilt,clamp(g[0]*.022,-.12,.12)*q,6,real)}
// springs that carry the head past the stop and back again
function springs(dt){const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;for(let j=0;j<n;j++)for(let i=0;i<3;i++){S.kv[i]+=(-620*S.kick[i]-15*S.kv[i])*h;S.kick[i]=clamp(S.kick[i]+S.kv[i]*h,-.75,.75);S.tv[i]+=(-330*S.tw[i]-9.5*S.tv[i])*h;S.tw[i]=clamp(S.tw[i]+S.tv[i]*h,-.5,.5)}
 S.jolt=Math.max(0,S.jolt-dt*(.5+1.5*S.jolt));S.daze=Math.max(0,S.daze-dt*.45);S.scrape*=Math.exp(-dt*9)}

// ---- how near the stone is. Closest point on every triangle around; the lake counts too
function closest(p,R){let best=R,at=null;O.near(p[0],p[1],R,p[2]-R,p[2]+R,q=>{
  const ab=[q[3]-q[0],q[4]-q[1],q[5]-q[2]],ac=[q[6]-q[0],q[7]-q[1],q[8]-q[2]],ap=[p[0]-q[0],p[1]-q[1],p[2]-q[2]],d1=dot(ab,ap),d2=dot(ac,ap),aa=dot(ab,ab),bb=dot(ab,ac),cc=dot(ac,ac),d3=d1-aa,d4=d2-bb,d5=d1-bb,d6=d2-cc;let v,w;
  const vc=d1*d4-d3*d2,vb=d5*d2-d1*d6,va=d3*d6-d5*d4;
  if(d1<=0&&d2<=0)v=w=0;else if(d3>=0&&d4<=d3){v=1;w=0}else if(d6>=0&&d5<=d6){v=0;w=1}else if(vc<=0&&d1>=0&&d3<=0){v=d1/(d1-d3||1);w=0}else if(vb<=0&&d2>=0&&d6<=0){v=0;w=d2/(d2-d6||1)}else if(va<=0&&d4-d3>=0&&d5-d6>=0){w=(d4-d3)/(d4-d3+d5-d6||1);v=1-w}else{const k=1/(va+vb+vc||1);v=vb*k;w=vc*k}
  const c=[0,1,2].map(i=>q[i]+ab[i]*v+ac[i]*w),d=Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2]);if(d<best){best=d;at=c}});
 const over=p[2]-O.lake();if(over<best){best=Math.max(0,over);at=null}return{d:best,at}}
// what your wind tears loose: dust off the stone and ground, water off the lake
function kickUp(c,V,p,dt){const s=len(V),w=soft(s,85,220)*Math.min(1.3,power());if(w<=0)return;
 if(c.at&&c.d<13){const n=Math.random()<dt*70*w*(1-c.d/13)?2:0;if(n)spray(c.at.map((v,i)=>v+V[i]*.10),p.map((v,i)=>(v-c.at[i])/(c.d||1)),V.map(v=>v*.45),0,n,12,1.5,1.1)}
 const h=p[2]-O.lake();if(h<20&&(!c.at||c.d>h-.5)){const k=(1-h/20)*w,l=Math.hypot(V[0],V[1])||1,f=[V[0]/l,V[1]/l];for(const m of [-1,1]){const at=[p[0]+f[0]*(9+h*.6)+f[1]*m*(2.5+h*.35),p[1]+f[1]*(9+h*.6)-f[0]*m*(2.5+h*.35),O.lake()+.2],u=[f[1]*m*.6,-f[0]*m*.6,.8];spray(at,u,V.map(v=>v*.55),4,Math.random()<dt*60*k?Math.ceil(5*k):0,26*k+8,.07,1);if(Math.random()<dt*26*k)spray(at,u,V.map(v=>v*.5),5,1,9,1.3,.9)}}}
// the eyes, pushed back out if a knock carried them too near the stone. from: where the body is, always on the right side of the wall
function outside(p,from){const K=TUNE.risk.clear;for(let i=0;i<3;i++){const c=closest(p,K);if(!c.at||c.d>=K)break;let N=p.map((v,k)=>v-c.at[k]);if(dot(N,from.map((v,k)=>v-c.at[k]))<0||c.d<1e-3)N=from.map((v,k)=>v-c.at[k]);const l=len(N)||1;if(l<1e-3)return from;p=c.at.map((v,k)=>v+N[k]/l*(K+.01))}return p}
// how much of the broom there is room for in front of you: it is shoved back into your arms by a wall
function shoved(eye,f,u){if(!O.near||gapNow>9)return 0;for(let l=.9;l<4.3;l+=.45){const p=eye.map((v,i)=>v+f[i]*l-u[i]*1.05),c=closest(p,.5);if(c.at)return Math.min(3.2,4.3-l+.35)}return 0}
// moves in small steps where there is stone nearby; a graze costs a little, a crash costs what you earned, and you never stop dead
function glide(V,dt){const K=TUNE.risk,go=len(V)*dt,eye=O.eye;let p=[W.x,W.y,W.z+eye];// the wide search for something to pass close to runs every third picture, the search for a crash every time
 const wide=++seen>=3,c=closest(p,wide?K.near+go:K.body+go+.5);let hit=0,worst=null;if(wide){seen=0;gapSeen=c.d;kickUp(c,V,p,dt*3)}
 close=Math.min(gapSeen,c.at||c.d<K.body?c.d:99);if(!wide);else if(c.at){const r=[Math.sin(cam.yaw),-Math.cos(cam.yaw),0];sideOf=clamp(dot(c.at.map((v,i)=>v-p[i]),r)/4,-1,1)}else sideOf=0;
 const n=c.d>go+K.body||!c.at?1:Math.max(1,Math.ceil(go/(K.body*.6)));
 for(let i=0;i<n;i++){p=p.map((v,k)=>v+V[k]*dt/n);if(n===1&&c.d>go+K.body)break;const q=closest(p,K.body);if(!q.at||q.d>=K.body)continue;
  const N=q.d>1e-4?p.map((v,k)=>(v-q.at[k])/q.d):V.map(v=>-v/(len(V)||1)),into=-dot(V,N);p=p.map((v,k)=>v+N[k]*(K.body-q.d+.01));
  if(into>0){const s=len(V)||1,share=into/s,now=share*Math.min(1,s/130);if(now>hit||!worst){hit=Math.max(hit,now);worst={at:q.at,N,into,V:V.slice()}}V=V.map((v,k)=>(v+N[k]*into*(1+.35*share))*(1-.55*share))}}
 if(hit>TUNE.risk.throwAt){W.x=p[0];W.y=p[1];W.z=p[2]-eye;hush=worst.into>TUNE.die.hit&&!!rec?.death;impact(worst.at,worst.N,Math.max(45,worst.into),worst.V,true);if(worst.into>TUNE.die.hit)die(worst.at,worst.N,worst.into,worst.V,'You hit the stone');else drop(V,'crash',worst);return[W.vx,W.vy,W.vz]}
 if(hit>.02){extra*=Math.max(0,1-1.6*hit);if(hit>.12&&bump<=0){bump=.3;impact(worst.at,worst.N,worst.into,worst.V,false)}}
 if(worst){const s=len(V);S.scrape=Math.max(S.scrape,clamp((s-15)/110,0,1));if(s>30&&hit<=.12){const d=V.map(v=>v*.55);spray(worst.at,worst.N,d,0,Math.random()<dt*50?1:0,6,.9,.9);spray(worst.at,worst.N,d,1,Math.random()<dt*70?2:0,16,.035,.9)}}
 W.x=p[0];W.y=p[1];W.z=p[2]-eye;return V}

// ---- too hard: the body is thrown on, the light goes, and you begin again
function die(at,N,into,V,what){const v=Math.round(len(V)*KMH);S.tell=`${what} at ${v} km/h`;if(!fall)drop(V,'crash',{at,N,into,V});fall.dead=true;S.dead=.001;S.strain=S.black=0;O.tip('',1);freeze=Math.max(freeze,power()>0?.13:0);S.daze=1;const m=mix();if(!play('death',1.1)&&m)[.7,1.5,2.6].forEach((t,i)=>{tone(m,62,36,.8-.2*i,t,.16);tone(m,58,34,.5-.13*i,t+.2,.14)})}

// ---- off the broom: you fall, the broom falls beside you, and Space calls it back. Too late, and you start again from the last safe place
function drop(V,why,c){upright();const e=[W.x,W.y,W.z+O.eye],f=forward(),r=[Math.sin(cam.yaw),-Math.cos(cam.yaw),0],s=Math.random()<.5?-1:1;fall={t:0,why,roll:0,full:0,jumps:0,force:0,call:0,pos:e.map((v,i)=>v+f[i]*4-(i===2?1:0)),v:V.map((v,i)=>v*.85+f[i]*9+r[i]*s*7+(i===2?9:0)),a:cam.yaw,spin:why==='jump'?s*.2:s*(2+Math.random()*2),
  turned(){return this.a+this.spin*(1-Math.exp(-.35*this.t))/.35},
  rig(){const y=this.turned(),p=.5*Math.sin(this.t*2.3)*(1-this.call),c=Math.cos(p),F=[Math.cos(y)*c,Math.sin(y)*c,Math.sin(p)],R=[Math.sin(y),-Math.cos(y),0];return[R,F,[R[1]*F[2]-R[2]*F[1],R[2]*F[0]-R[0]*F[2],R[0]*F[1]-R[1]*F[0]]]}};
 W.vx=V[0]*.7;W.vy=V[1]*.7;W.vz=V[2]*.7+3;fall.full=s*.7;if(why==='jump'){fall.full=0;[W.vx,W.vy]=V;W.vz=V[2]+TUNE.jump.up;fall.v=V.slice();whoosh(.6,0)}
 if(c){const f=Math.min(1.3,c.into/TUNE.hit.full),slide=c.V.map((v,i)=>v+c.N[i]*c.into),away=c.into*TUNE.hit.bounce;fall.force=f;fall.pos=c.at.map((v,i)=>v+c.N[i]*4.2+r[i]*s*1.5);fall.v=slide.map((v,i)=>v*.9+c.N[i]*c.into*.62+r[i]*s*10+(i===2?14+10*f:0));fall.spin=s*(7+9*f);fall.full=f>.45?s*Math.PI*2:s*1.1;[W.vx,W.vy,W.vz]=slide.map((v,i)=>v*.75+c.N[i]*away+(i===2?9+9*f:0))}
 extra=slip=0;S.strain=0;O.tip('Space calls the broom',4000)}
// back on your own two feet, walking. Space brings the broom
function feet(){const v=[W.vx,W.vy],eye=W.z,g=O.floor?.(W.x,W.y,W.z+8);if(g)W.z=g.z;else if(O.floor)return false;O.setFly(false);if(W.fly){W.z=eye;return false}W.h=Math.min(W.z,eye);W.vx=v[0];W.vy=v[1];W.vz=0;W.air=false;fall=null;S.flip=0;O.tip('Space gets you back on the broom',3000);return true}
function land(at,f,wet){S.stay=!wet;S.lie=wet?0:fall.roll;S.up=wet?cam.pitch:0;if(wet)splash(at,f);fall=null;if(wet)W.z=W.h=O.lake()+3-O.eye;S.down=true;S.wait=wet?.9:.55;S.waited=0;O.tip(wet?'You fell in the lake':'You hit the ground',2600);W.vx=W.vy=W.vz=0}
function falling(real,press,a=0,s=0){const f=fall;if(f.still){W.vx=W.vy=W.vz=0;return}const K=TUNE.risk,H=TUNE.hit,dt=real*(f.why==='crash'&&power()>0?Math.min(1,H.slow+(1-H.slow)*f.t/H.slowFor):1);f.t+=dt;const k=Math.exp(-dt*.45);let V=[W.vx*k,W.vy*k,Math.max(-190,W.vz-K.gravity*dt)],e=[W.x,W.y,W.z+O.eye];if(!f.dead&&!f.call){const c=Math.cos(cam.yaw),n=Math.sin(cam.yaw),k=TUNE.jump.steer*dt/Math.max(1,Math.hypot(a,s));V[0]+=(c*a+n*s)*k;V[1]+=(n*a-c*s)*k}
 if(!f.dead&&!f.call&&!f.jumps&&f.t>.15&&V[2]<0&&-V[2]<TUNE.jump.feet){const g=O.floor?.(W.x,W.y,W.z+1.5);if(g&&g.nz>.5&&g.z>O.lake()-1&&W.z+V[2]*dt<=g.z){const hard=-V[2];W.z=W.h=g.z;W.vx=V[0];W.vy=V[1];if(feet()){W.h=g.z-Math.min(2.4,hard*.05);play(any('feet',2),.35+hard/70)||O.thud(.7+hard/60);return}}}
 const go=len(V)*dt,c=closest(e,K.body+go+.5),n=c.d<K.body+go?Math.max(1,Math.ceil(go/(K.body*.7))):1;close=99;let end=null;
 for(let i=0;i<n&&!end;i++){e=e.map((v,j)=>v+V[j]*dt/n);if(n===1&&c.d>=K.body+go)break;const q=closest(e,K.body);if(q.d>=K.body)continue;
  if(!q.at){if(risky()&&!f.dead&&-V[2]>TUNE.die.water){die([e[0],e[1],O.lake()],[0,0,1],-V[2],V,'You hit the lake')}end=[[e[0],e[1],O.lake()],clamp(-V[2]/130,.25,1),true];break}
  const N=q.d>1e-4?e.map((v,j)=>(v-q.at[j])/q.d):[0,0,1],into=-dot(V,N);e=e.map((v,j)=>v+N[j]*(K.body-q.d+.01));if(into<=0)continue;
  const slide=V.map((v,j)=>v+N[j]*into),flat=N[2]>.5;   // off the rock again: a bounce for a hard hit, a slide for a soft one
  if(!f.dead&&flat&&into<TUNE.jump.feet&&!f.jumps&&f.t>.15){[W.x,W.y]=e;W.z=e[2]-O.eye;[W.vx,W.vy,W.vz]=slide;if(feet()){play(any('feet',2),.35+into/70)||O.thud(.7+into/60);return}}
  if(risky()&&!f.dead&&into>TUNE.die.fall){hush=!!rec?.death;impact(q.at,N,into,V,false);die(q.at,N,into,V,flat?'You hit the ground':'You hit the stone');f.jumps++;V=slide.map((v,j)=>v*.6+N[j]*into*.3)}
  else if(into>12){impact(q.at,N,into,V,false);f.jumps++;f.full+=(f.spin<0?-1:1)*Math.min(1,into/90)*1.4;V=slide.map((v,j)=>v*.72+N[j]*into*.38)}else{V=slide.map(v=>v*Math.exp(-dt*1.6));S.scrape=Math.max(S.scrape,clamp((len(V)-10)/110,0,1));spray(q.at,N,V.map(v=>v*.5),0,Math.random()<dt*40?1:0,6,1.1,1)}
  if(flat&&(into>85||len(V)<16||f.jumps>=5)||f.jumps>=9)end=[q.at,.5,false]}
 [W.x,W.y]=e;W.z=e[2]-O.eye;W.h=W.z;[W.vx,W.vy,W.vz]=V;f.roll=f.call?f.lean*(1-f.call*f.call*(3-2*f.call)):f.roll+(f.full-f.roll)*(1-Math.exp(-dt*2.3));
 if(end){if(f.dead){if(end[2])splash(end[0],end[1]);f.still=true;W.vx=W.vy=W.vz=0}else land(...end);return}
 if(f.dead)press=false;
 if(press&&S.black<=0&&!f.call){f.call=.001;f.from=f.pos.slice();const w=x=>Math.atan2(Math.sin(x),Math.cos(x));f.a=cam.yaw+w(f.turned()-cam.yaw);f.spin=0;f.lean=w(f.roll);play('call',.9)||O.whoosh(1.2,0)}
 if(f.call){f.call=Math.min(1,f.call+real/.75);const g=f.call*f.call*(3-2*f.call),to=e.map((v,i)=>v+forward()[i]*2.4-(i===2?1.2:0));f.pos=f.from.map((v,i)=>v+(to[i]-v)*g);f.from=f.from.map((v,i)=>v+V[i]*dt);f.a=ease(f.a,cam.yaw,6,dt);
  if(f.call>=1){const s=Math.min(150,len(V)*.8);V=forward().map(v=>v*Math.max(40,s));[W.vx,W.vy,W.vz]=V;fall=null;O.tip('',1);rec?.call||O.whoosh(1,0);S.kv=S.kv.map((v,i)=>v-V[i]*.03*Math.min(1,power()))}}
 else{f.v[2]=Math.max(-185,f.v[2]-(f.why==='jump'?0:K.gravity)*dt);const near=closest(f.pos,2.6+len(f.v)*dt);if(near.at&&near.d<2.6+len(f.v)*dt){const N=f.pos.map((v,i)=>(v-near.at[i])/(near.d||1)),d=-dot(f.v,N);if(d>0){f.v=f.v.map((v,i)=>v+N[i]*d*1.5);f.spin*=-.7;if(d>25)spray(near.at,N,[0,0,0],3,10,24,.085,1.6)}}
  for(let i=0;i<3;i++){if(f.t>.6)f.v[i]+=(V[i]-f.v[i])*Math.min(1,dt*1.6);f.pos[i]+=f.v[i]*dt}}}
function again(){S.down=false;if(S.stay&&!S.dead){S.stay=false;if(feet())return}S.stay=false;const p=safe||[430,-560,60,2.45];O.goTo(p[0],p[1],p[2],p[3],0,true)}

// ---- the flying itself. a: forward and back, s: right and left, u: up and down
// weight: how much speed can go in one picture, and the flight still bends to where you look, so it never feels like ice
function slower(V,V0,f,a,fast,dt){const K=TUNE.brakes,v=len(V0),w=soft(v,K.easy[0],K.easy[1]),back=dot(V0,f)<0;S.on=a<0&&!back&&v>25?Math.min(1,S.on+dt/K.bite):0;if(w<=0||a>0&&(fast||back))return V;
 const most=(a<0?K.glide+(K.hard-K.glide)*S.on:a>0?K.ease:K.glide)/Math.max(.02,w),d=V0.map(q=>q/v),least=v-most*dt,p=dot(V,d);if(p<least)V=V.map((q,i)=>q+d[i]*(least-p));
 if(a<=0){const z=v*f[2]*(back?0:1),k=Math.exp(-dt*TUNE.level);V=[V[0],V[1],a===0?V[2]*k:z+(V[2]-z)*k]}
 if(a<=0&&!back&&len(V)>1){const l=len(V),e=V.map(q=>q/l),c=clamp(dot(e,f),-1,1),g=Math.acos(c);if(g>.002){const t=Math.min(g*(1-Math.exp(-dt*K.follow)),K.turn*TUNE.bite*Math.pow(Math.min(1,TUNE.biteFrom/l),.8)/l*dt),n=f.map((q,i)=>q-e[i]*c),nl=len(n)||1;V=e.map((q,i)=>(q*Math.cos(t)+n[i]/nl*Math.sin(t))*l)}}return V}
// a blast wave: the air carries you off, on top of your own flying, the nose is thrown aside, and what follows is rough. d points away from the blast, k is 0 to 1
let gale=[0,0,0],spin=[0,0],rough=0,roughT=0;
function gust(d,k){if(S.dead||S.down||k<=0||!O.started())return;if(!W.fly){W.vx+=d[0]*60*k;W.vy+=d[1]*60*k;W.vz=6+13*k;W.air=true;whoosh(.4+.8*k,0);return}if(!B.active())return;const K=TUNE.gust,p=Math.min(1.3,power());if(fall){W.vx+=d[0]*40*k;W.vy+=d[1]*40*k;W.vz+=d[2]*25*k;return}
 gale=gale.map((v,i)=>v+d[i]*K.push*k);const l=len(gale);if(l>K.most)gale=gale.map(v=>v*K.most/l);const r=[Math.sin(cam.yaw),-Math.cos(cam.yaw),0],side=dot(d,r),up=d[2],q=Math.abs(side)>.15?Math.sign(side):Math.random()<.5?-1:1;
 spin[0]-=q*(.45+.55*Math.abs(side))*K.nose*k;spin[1]+=(up*.7+rnd(.35,-.35))*K.nose*k;rough=Math.min(1.2,Math.max(rough,k)+.25*k);extra*=1-K.slow*k;S.tv[2]+=q*7*k*p;S.tv[0]+=rnd(3,-3)*k*p;S.rush=Math.max(S.rush,.7*k*p);whoosh(.4+.8*k,side)}
function storm(dt){if(rough<.004&&len(gale)<.3){gale=[0,0,0];rough=0;return}const K=TUNE.gust,t=roughT+=dt,p=Math.min(1.3,power()),n=(a,b,c)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.3+c)*.4;gale=gale.map((v,i)=>v*Math.exp(-dt*K.calm)+n([13,11,9][i],i*2.1,i+4)*K.buffet*rough*dt);
 cam.yaw+=(spin[0]+n(9.5,1,3)*K.shake*rough)*dt;cam.pitch=over()?cam.pitch:clamp(cam.pitch+(spin[1]+n(11.7,5,2)*K.shake*.7*rough)*dt,-1.45,1.45);spin=spin.map(v=>v*Math.exp(-dt*5));S.tv[2]+=n(15,2,6)*K.roll*rough*dt*p;S.tv[1]+=n(19,4,1)*K.roll*.4*rough*dt*p;S.jolt=Math.max(S.jolt,.30*rough*p);rough*=Math.exp(-dt*K.settle)}
function fly(dt,{a,s,u,fast,snap}){
 if(freeze>0){freeze-=dt;return}   // the hit holds for a few pictures
 gapNow=close;close=99;bump=Math.max(0,bump-dt);const press=snap&&!held;held=snap;seat=fall||S.dead||S.down?.6:Math.max(0,seat-dt);   // just back on the broom: a Space too many does not throw you off again
 if(S.dead>1.7){W.vx=W.vy=W.vz=0;if(press||S.dead>8)again();return}let V=[W.vx,W.vy,W.vz];
 if(S.down){W.vx=W.vy=W.vz=0;return}if(fall){falling(dt,press,a,s);return}
 if(press&&seat<=0&&S.black<=0){drop(V,'jump');return}   // Space off the broom, Space again calls it back
 {
  const f=forward(),cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),l=Math.max(1,Math.hypot(a,s));if(u&&!S.keys&&S.speed>40)whoosh(.55,u*.6);S.keys=u;u=0;
  const V0=V;let D=[(f[0]*a+sy*s)/l,(f[1]*a-cy*s)/l,f[2]*a/l+u];const m=len(D),near=1-Math.exp(-dt*TUNE.snappy);
  if(m<1e-3){V=V.map(v=>v*(1-near));extra=risky()?clamp(len(V0)-150,0,extra):extra*(1-near)}
  else{
   D=D.map(v=>v/m);let want=(fast?150:46)*Math.min(m,1.4);const up=D[2],along=dot(V,D);
   if(risky()){const K=TUNE.risk,most=fast?K.mostFast:K.most,c=nearness();climbing=ease(climbing,Math.max(0,up),up>climbing?K.climbSoft:4,dt);want*=1-TUNE.climb*climbing;
    if(a<=0||along<=0)extra=clamp(len(V)-150,0,extra);   // earned speed goes as you slow down, not before
    else{let gain=0;if(up<-.05&&extra<most)gain+=K.pull*-up*(1.25-extra/most);if(len(V)>95&&extra<K.nearMost*c)gain+=K.gain*c;
     const drop=extra*(K.drag+K.drag2*extra)*(1-.85*c)*(up<-.05?1+up*.9:1)+K.climbCost*Math.max(0,up)+K.turnCost*Math.max(0,Math.min(9,S.turnG||0)-K.calmG);{const pay=Math.min(S.paid,60*dt);S.paid-=pay;extra=clamp(extra+(gain-drop)*dt+pay,0,most)}}}
   else if(part('dive')){const most=fast?TUNE.diveFast:TUNE.dive;if(up>0)want*=1-TUNE.climb*up;
    if(up<-.05&&a>0&&extra<most*-up)extra=Math.min(most*-up,extra+TUNE.pull*-up*dt*(1.4-extra/most));
    else extra*=Math.exp(-dt*(part('last')&&a>0&&along>0?1/TUNE.last+.5*Math.max(0,up):TUNE.snappy))}
   else extra=0;
   want+=extra;const side=V.map((v,i)=>v-along*D[i]),sl=len(side);let left=Math.exp(-dt*(part('last')?TUNE.grip:TUNE.snappy));
   {const K=TUNE.drift,on=part('wide')&&!over()&&Math.abs(cam.pitch)<1.15&&(S.pull||0)<.9&&a>0&&along>-40?soft(sl,K.from,K.full)*soft(len(V),K.fast,K.faster):0;S.drift=ease(S.drift,on,on>S.drift?9:6,dt);
    if(S.drift>.02){const h=wrap(Math.atan2(V[1],V[0])-cam.yaw);S.out=Math.sign(h)||1;if(Math.abs(h)<2.4)cam.yaw+=Math.sign(h)*Math.min(Math.abs(h),K.pull*S.drift*dt)}else S.out=0;
    if(S.drift>.25){S.held+=dt*S.drift}else if(S.held>0&&S.drift<.12){const win=S.held>.22?Math.min(K.most,K.boost*S.held):0;S.held=0;if(win>4&&risky()){S.paid+=win;S.rush=Math.max(S.rush,win/60);S.kv=S.kv.map((v,i)=>v-D[i]*win*.12*Math.min(1,power()));whoosh(.5+win/40,0)}}}
   if(part('wide')&&sl>1)left=Math.max(left,1-TUNE.bite*(cam.pitch>1.2||cam.pitch<-1.55?TUNE.loop.bite:1+TUNE.roll.grip*clamp(-(Math.sign(wrap(Math.atan2(V[1],V[0])-cam.yaw)))*Math.sin(S.flip),0,1))*Math.pow(Math.min(1,TUNE.biteFrom/(len(V)||1)),.8)**(1-TUNE.drift.loose*S.drift)*dt/sl);
   const skid=along>0||a<0&&dot(V,f)>0?sl:len(V);const firm=!over()&&Math.abs(cam.pitch)<1.2&&sl>1?Math.exp(-dt*TUNE.level):1,rest2=Math.hypot(side[0],side[1],side[2]*firm)*left;let go=along;if(part('last')&&along>0)go=Math.sqrt(along*along+Math.max(0,sl*sl-rest2*rest2)*TUNE.turnKeep);
   const goal=part('last')&&along>0?Math.sqrt(Math.max(0,want*want-rest2*rest2)):want;go+=(goal-go)*near;slip=part('wide')?clamp(slip+dt*(Math.abs(S.pull||0)>.9?-.5:skid>TUNE.risk.slideFrom?soft(skid,TUNE.risk.slideFrom,TUNE.risk.slideTo)/TUNE.risk.slideFor:-1.5),0,1):Math.max(slip*Math.exp(-dt*3),sl/TUNE.risk.slipAt);if(risky()&&slip>=1){drop(V,'slip');return}S.turnG=ease(S.turnG||0,Math.min(12,sl*(1-left)/dt/G),10,dt);V=side.map((v,i)=>v*left*(i===2?firm:1)+D[i]*go)}
  V=slower(V,V0,f,a,fast,dt)
 }
 if(S.black>0)V=V.map(v=>v*Math.exp(-dt*1.1));if(risky()&&over()&&len(V)<TUNE.loop.fallAt){drop(V,'slip');return}
 storm(dt);const G0=gale.slice();if(risky()){const T=V.map((v,i)=>v+G0[i]),X=glide(T.slice(),dt);const gone=X.map((v,i)=>v-T[i]),N=gone.map(v=>v/(len(gone)||1)),into=-dot(G0,N);if(len(gone)>1){gale=gale.map(v=>v*.2);V=X;if(into>TUNE.gust.wall&&!fall&&!S.dead){const e=[W.x,W.y,W.z+O.eye],at=e.map((v,i)=>v-N[i]*TUNE.risk.body);impact(at,N,into+20,T,true);drop(X,'crash',{at,N,into:into+20,V:T})}}else V=X.map((v,i)=>v-G0[i]);if(fall||S.dead||S.down){W.h=W.z;return}}else{V=V.slice();W.x+=G0[0]*dt;W.y+=G0[1]*dt;W.z+=G0[2]*dt;W.x+=V[0]*dt;W.y+=V[1]*dt;W.z+=V[2]*dt}const low=O.lake()-3;if(W.z<low){W.z=low;if(risky()&&V[2]<-25){const f=clamp(-V[2]/130,.2,1),at=[W.x+V[0]*.03,W.y+V[1]*.03,O.lake()];if(V[2]<-75&&-V[2]>len(V)*.5){W.z=low+4;[W.vx,W.vy,W.vz]=V;W.h=W.z;drop(V,'lake');return}if(bump<=0){bump=.3;splash(at,f)}extra*=1-.6*f}if(V[2]<0){const h=Math.hypot(V[0],V[1]),k=h>1?Math.min(1.6,Math.hypot(h,V[2]*.6)/h):1;V=[V[0]*k,V[1]*k,0]}}
 [W.vx,W.vy,W.vz]=V;W.h=W.z;if(fall)return;
 safeT+=dt;if(risky()&&close>40&&W.z>O.lake()+70&&safeT>1){safeT=0;safe=[W.x,W.y,W.z,cam.yaw]}}

// ---- light in the air: sparks, flames, spells. One list, drawn once a picture. at, size, colour (above 1 glows), stretch in feet, 0 disc or 1 ring
const glows=[];function glow(p,s,c,a=1,v=[0,0,0],ring=0){if(glows.length<700)glows.push([p[0],p[1],p[2],s,c[0]*a,c[1]*a,c[2]*a,ring,v[0],v[1],v[2],0])}
let flames=[];
function burn(dt,p){const K=TUNE.meteor,on=p>0&&!fall&&!S.dead&&!S.down;S.hot=ease(S.hot,on?soft(S.speed,K.from,K.full)*Math.min(1.2,p):0,on?4:7,dt);if(S.hot<.004)S.hot=0;
 if(on&&S.speed>K.at&&!S.lit){S.lit=true;S.rush=Math.max(S.rush,.8);S.jolt=Math.max(S.jolt,.35*Math.min(1,p));play('boom',.8,.72);const m=mix();if(m){tone(m,58,24,1,0,.9);burstOf(m,'bandpass',300,1500,.6,3,0,.5,1.6);burstOf(m,'lowpass',900,120,.6,2.6,.12,1.1,1)}}else if(S.speed<K.from-10)S.lit=false;
 let n=S.hot*230*dt;n=Math.floor(n)+(Math.random()<n%1);while(n-->0&&flames.length<150)flames.push({f:rnd(7.6,6.6),g:Math.random()*6.283,w:rnd(1.25,.75),v:rnd(34,17),q:Math.random()});
 flames=flames.filter(b=>(b.f-=b.v*dt)>-1.5);if(!S.hot)flames.length=0}
// a bow wave of fire: it is born at the tip of the broom and opens round you like a bell
function flare(b){if(!S.hot||!S.tip)return;const h=S.hot,t=S.tip,at=(q,g,w,f)=>{const o=w*1.12*Math.sqrt(Math.max(0,7.7-f)),k=clamp((7.7-f)/7,0,1);return[0,1,2].map(i=>t[i]*(1-k)+q[i]*k+b.f[i]*(f-7.2)*(1-k)+b.f[i]*f*k+b.r[i]*Math.cos(g)*o+b.u[i]*Math.sin(g)*o)},e=S.eye;
 for(const m of flames){const k=clamp((7.7-m.f)/8,0,1),p=at(e,m.g,m.w,m.f),q=at(e,m.g,m.w,m.f-.7-1.5*k),a=h*(1-k*.75)*(.55+.45*hum(31+m.q*20,m.q*6));glow(p,.03+.07*k,[3.4,1.75-1.25*k,.75-.68*k],.5*a,q.map((v,i)=>v-p[i]))}
 const fl=1+.18*hum(47,1);glow(t,.55*fl,[5,2.6,1.1],.8*h);glow(t.map((v,i)=>v-b.f[i]*.7),1.5*fl,[2.2,.62,.12],.38*h)}

// ---- what the forces do to the picture. Nothing here changes where you look or fly
function tick(dt){
 const on=B.active();clock+=dt;if(dt<=0)return;const V=[W.vx,W.vy,W.vz],p=on?power():0;S.speed=len(V);if(!on&&(fall||S.dead||S.down||over()||Math.abs(cam.pitch)>1.5)){if(over()||Math.abs(cam.pitch)>1.5)upright();rest()}
 if(S.dead>0){S.dead+=dt;if(S.dead>1.5&&$('died').hidden){$('died').hidden=false;$('how').textContent=S.tell}}
 S.still+=dt;if(over()&&S.still>TUNE.loop.rest)upright();{const k=on&&!fall?S.keys:0;S.turning=ease(S.turning,-k*TUNE.roll.speed,TUNE.roll.quick,dt);S.flip=wrap(S.flip+S.turning*dt);if(!k&&!over()&&(!on||fall||Math.cos(S.flip)>0)){S.flip*=Math.exp(-dt*TUNE.roll.level);if(Math.abs(S.flip)<.002)S.flip=0}}
 S.rush=Math.max(0,S.rush-dt*1.1);if(p>0&&!fall&&S.speed>TUNE.boom&&!S.fast){S.fast=true;S.rush=1;boom()}else if(S.speed<TUNE.boom-22)S.fast=false;
 if(p>0&&!S.dead)streaks(dt,V,p);burn(dt,p);
 springs(dt);bitsMove(freeze>0?dt*.15:dt);
 const yaw=on?clamp((cam.yaw-yawWas)/dt,-6,6):0;yawWas=cam.yaw;
 let A=V.map((v,i)=>(v-was[i])/dt/G);was=V;const al=len(A);if(al>9)A=A.map(v=>v*9/al);if(!on)A=[0,0,0];
 const f=forward(),r=[Math.sin(cam.yaw),-Math.cos(cam.yaw),0],up=[-Math.cos(cam.yaw)*Math.sin(cam.pitch),-Math.sin(cam.yaw)*Math.sin(cam.pitch),Math.cos(cam.pitch)];
 S.a=[r,f,up].map((d,i)=>ease(S.a[i],dot(A,d),8,dt));const [gr,gf,gu]=S.a;   // felt from the rider's side: right, forward, up
 [r,f,up].forEach((d,i)=>{const a=dot(A,d);S.af[i]=ease(S.af[i],a,16,dt);S.as[i]=ease(S.as[i],a,a*S.as[i]<0||Math.abs(a)<Math.abs(S.as[i])?14:2.4,dt)});   // quick minus slow: only what is sudden is left, and when it stops you are not thrown the other way
 sway(dt,[gr,gf,gu],yaw,on,p);S.nod=ease(S.nod,clamp(gf*.0045-gu*.003,-.03,.03)*p,9,dt);const lp=Math.min(1.3,p),LK=TUNE.body;
 S.spin=ease(S.spin,yaw,8,dt);const lean=on&&part('bank')&&!calm?clamp(S.spin*Math.min(1,S.speed/150)*.24-gr*.012,-TUNE.bank,TUNE.bank)-S.out*S.drift*.20:0;S.roll=ease(S.roll,lean,7,dt);S.corner=ease(S.corner,part('bank')&&!calm?S.tight*clamp(S.spin/1.6,-1,1):0,5.5,dt);
 const pit=cam.pitch-(S.pw??cam.pitch);S.pw=cam.pitch;S.pull=ease(S.pull||0,dt>0?pit/dt:0,9,dt);S.lagP=clamp(S.lagP+(on&&Math.abs(pit)<1?pit*TUNE.body.lag:0),-TUNE.body.lagMost*.8,TUNE.body.lagMost*.8);
 const wide=innerWidth/innerHeight*.65,room=Math.max(1.08,2.35/wide);S.wide=ease(S.wide,1+Math.min(.5,room-1)*(.35*soft(S.speed,30,150)+.65*soft(S.speed,130,250))*Math.min(1.2,p)+(clamp(S.a[1]*.03,-.05,.07)+.07*S.rush)*p,4,dt);S.zoom=(S.wide-LK.rein.lens*S.rein*lp)*(1-LK.lens*clamp(S.lu[1],-1.1,1.1)*lp);
 S.shake=ease(S.shake,fall?0:TUNE.body.rein.shake*p*S.rein*soft(S.speed,90,220)+.55*p*S.drift+.45*p*soft(slip,part('wide')?.15:.72,1)+soft(S.speed,shakes(),top())*p,6,dt);S.streak=ease(S.streak,(.45*soft(S.speed,60,150)+.9*soft(S.speed,140,245))*Math.min(1.2,p),5,dt);S.cloth+=dt*(4+S.speed*.24);const by=on&&risky()&&close<99?clamp(1-(close-TUNE.risk.close)/(TUNE.risk.near-TUNE.risk.close),0,1):0;if(by>.35&&wasClose<=.35&&S.speed>70)whoosh(Math.min(1.5,S.speed/170),sideOf);wasClose=by;S.near=ease(S.near||0,by,10,dt);
 const pressG=Math.hypot(gr,gu);if(S.wait>0){S.wait-=dt;S.waited+=dt;if(S.wait<=0)S.black=.9}if(S.dead);else if(p>0){if(S.wait>0);else if(S.black>0){S.black-=dt;if(S.black<=0){if(S.down)again();S.strain=fall?.5:.75}}else{S.strain=clamp(S.strain+(pressG>TUNE.dark?(pressG-TUNE.dark)*.13*(cam.pitch>1.2||cam.pitch<-1.55?TUNE.loop.ease:1):-.45)*dt,0,1);if(fall)S.strain=Math.min(S.strain,.6);else if(S.strain>=1){S.black=1.1;if(risky()&&B.active())drop([W.vx,W.vy,W.vz],'faint')}}}else{if(S.down&&S.wait<=0)again();S.strain=S.black=0}if(S.dead)S.strain=S.black=0;
 hear(dt,p,gr);$('gain').hidden=!on||!risky();$('gain').firstElementChild.style.transform=`scaleX(${(extra/TUNE.risk.mostFast).toFixed(3)})`;$('gain').classList.toggle('near',(S.near||0)>.2&&S.speed>95);if(clock-told>.15){told=clock;$('speed').textContent=W.fly?`${Math.round(S.speed*KMH)} km/h`:''}const hot=on?soft(S.speed,130,245)*Math.min(1,p):0;$('speed').style.transform=hot>.01?`translate(${(hum(67,5)*hot*2.2).toFixed(1)}px,${(hum(79,6)*hot*2.2).toFixed(1)}px) scale(${(1+hot*.75).toFixed(3)})`:'';$('speed').style.color=hot>.01?`rgb(${243+hot*12|0} ${234-hot*62|0} ${216-hot*152|0})`:''}
const hum=(k,q)=>Math.sin(clock*k+q)*.6+Math.sin(clock*k*1.73+q*2.1)*.4;
// where your head is, from where it belongs: the slow lean and the sudden lurch
function thrown(){const L=TUNE.body.lurch,T=TUNE.body.tuck,q=calm?0:S.tuck,k=calm?0:Math.min(1,power());return[S.head[0]+S.lu[0]*L[0]*k-T.into*q*S.corner,S.head[1]+S.lu[1]*L[1]*k+T.forward*q*(1-.7*Math.abs(S.corner)),S.head[2]+(S.lu[2]*L[2]-.25*Math.abs(S.lu[1]))*k-T.down*q-.15*q*Math.abs(S.corner)]}
function view(e,b){if(!B.active())return{eye:e,b};
 const tb=fall&&!calm?Math.min(1,fall.t*1.5)*(1-fall.call):0,pw=calm?0:Math.min(1,power()),k=S.shake*.0068+S.rush*S.rush*.006+tb*.004+S.jolt*S.jolt*.034+S.scrape*.006*pw,spun=(fall?fall.roll:S.down?S.lie:0)*pw,cm=TUNE.body.cameraMost+TUNE.body.tuck.lean*S.tuck,ro=clamp(S.roll+S.tilt+(TUNE.body.camera+TUNE.body.tuck.lean*S.tuck)*S.corner,-cm,cm)+Math.sin(clock*2.1)*(fall&&fall.why!=='jump'?.4:0)*tb+hum(97,1)*k*1.5+S.tw[2]+spun+S.flip+TUNE.body.heel*S.lu[0]*pw,pi=S.nod-TUNE.body.dip*(S.lu[1]-.4*S.lu[2])*pw+hum(83,2)*k+S.tw[0]-(S.down?S.up*soft(S.waited,0,.22)*pw:0)+(fall?Math.sin(fall.t*5)*Math.exp(-fall.t*1.3)*.45*fall.force*pw:0),ya=hum(71,3)*k*.7+S.tw[1],mix=(p,q,t)=>p.map((v,i)=>v*Math.cos(t)+q[i]*Math.sin(t));
 let {r,u,f}=b;const f1=mix(f,u,pi),u1=mix(u,f.map(v=>-v),pi),f2=mix(f1,r,ya),r1=mix(r,f1.map(v=>-v),ya),r2=mix(r1,u1,ro),u2=mix(u1,r1.map(v=>-v),ro);
 const hd=thrown();let at=e.map((v,i)=>v+b.r[i]*hd[0]+b.f[i]*hd[1]+b.u[i]*hd[2]+S.kick[i]);if(O.near&&(gapNow<6||fall||S.down||S.jolt>0))at=outside(at,e);
 return{eye:at,b:{r:r2,u:u2,f:f2}}}
// for the last shader: streaks, tunnel, grey, blur at the edges; and how much light is left
function look(){if(!B.active())return{fx:[0,0,0,0],lit:1};const s=S.strain,p=.5+.5*Math.sin(clock*8);const d=S.daze*Math.min(1,power());if(S.dead){const t=S.dead;return{fx:[0,soft(t,.05,1.5),soft(t,0,.7),S.jolt*.9+1.2*soft(t,.3,1.2)],lit:1-soft(t,1.05,1.55)}}return{fx:[S.streak,Math.max(soft(s,.35,1)*(1+.06*p),d*.5),Math.max(soft(s,.2,.8),d*.4),S.streak*S.streak*2.4*(1-Math.min(1,S.jolt))+S.rush*2.2+S.jolt*.9+d*.8],lit:S.black>0?0:1,heat:S.hot*(.85+.15*hum(37,2))}}

// ---- wind in the ears and your heart
function hear(dt,p,gr){const s=O.snd();if(!s||s.ctx.state!=='running')return;
 if(!chain||chain.x!==s.ctx){const x=s.ctx,n=x.createBufferSource(),f=x.createBiquadFilter(),g=x.createGain(),pan=x.createStereoPanner();n.buffer=s.n;n.loop=true;n.playbackRate.value=1.7;f.type='bandpass';f.Q.value=.5;g.gain.value=0;n.connect(f).connect(g).connect(pan).connect(x.destination);n.start();const f2=x.createBiquadFilter(),g2=x.createGain();f2.type='bandpass';f2.frequency.value=1100;f2.Q.value=1.1;g2.gain.value=0;n.connect(f2).connect(g2).connect(x.destination);const f3=x.createBiquadFilter(),g3=x.createGain(),f4=x.createBiquadFilter(),g4=x.createGain(),g5=x.createGain(),lfo=x.createOscillator(),o=mix();f3.type='lowpass';f3.frequency.value=130;g3.gain.value=0;f4.type='bandpass';f4.frequency.value=620;f4.Q.value=.8;g4.gain.value=0;g5.gain.value=0;lfo.type='sawtooth';lfo.frequency.value=16;lfo.connect(g5).connect(g4.gain);lfo.start();n.connect(f3).connect(g3);n.connect(f4).connect(g4);pan.disconnect();for(const q of [pan,g3,g4])q.connect(o?o.g:x.destination);chain={x,f,g,pan,f2,g2,g3,g4,g5,lfo}}
 const q3=!rec?.['~wind']&&B.active()&&p>0&&S.black<=0&&!S.dead?(1-.8*soft(S.daze,.1,.8))*Math.min(1.2,p):0,rush=soft(S.speed,90,250);chain.g3.gain.setTargetAtTime((3.2*rush*rush*q3+(S.black<=0?5*S.hot:0))*(1+.4*hum(23,4)),s.ctx.currentTime,.05);chain.g4.gain.setTargetAtTime(fall?0:.55*rush*q3+.8*S.hot,s.ctx.currentTime,.06);chain.g5.gain.setTargetAtTime(fall?0:.5*rush*q3,s.ctx.currentTime,.06);chain.lfo.frequency.setTargetAtTime(9+S.speed*.085+4*hum(5,1),s.ctx.currentTime,.05);
 const v=clamp(S.speed/top(),0,1.1),flut=1+S.shake*.35*hum(38,0),dull=(1-.75*soft(S.strain,.3,.9))*(1-.8*soft(S.daze,.1,.8)),t=s.ctx.currentTime,real=!!rec?.['~wind'],q=B.active()&&p>0&&!real?1:0;if(!rec||rec.x!==s.ctx)unpack(s.ctx);wash(p);chain.g.gain.setTargetAtTime(q*2*v*v*flut*dull*(S.black>0?.15:1),t,.05);chain.f.frequency.setTargetAtTime((350+1500*v)*dull,t,.06);chain.pan.pan.setTargetAtTime(clamp(-gr*.08,-.6,.6),t,.1);
 chain.g2.gain.setTargetAtTime(B.active()&&!real?2.2*S.scrape*(1+.7*hum(53,1)):0,t,.015);chain.f2.frequency.setTargetAtTime(600+900*S.scrape+250*hum(31,2),t,.02);
 beat-=dt;if(B.active()&&p>0&&S.strain>.3&&beat<=0){beat=.62;for(const [d,k] of [[0,1],[.17,.6]]){const o=s.ctx.createOscillator(),g=s.ctx.createGain();o.frequency.setValueAtTime(70,t+d);o.frequency.exponentialRampToValueAtTime(38,t+d+.12);g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.7*k*S.strain,t+d+.012);g.gain.exponentialRampToValueAtTime(.001,t+d+.16);o.connect(g).connect(s.ctx.destination);o.start(t+d);o.stop(t+d+.2)}}}

// a crash in layers: a deep thump, the stone, a sharp crack, breaking wood, bits raining down, then ringing ears
function mix(){const s=O.snd();if(!s||s.ctx.state!=='running')return null;if(out?.x!==s.ctx){const x=s.ctx,c=x.createDynamicsCompressor(),g=x.createGain();c.threshold.value=-14;c.ratio.value=8;c.attack.value=.002;c.release.value=.18;g.gain.value=1.15;g.connect(c).connect(x.destination);out={x,g,n:s.n}}return out}
function burstOf(m,type,from,to,q,gain,at,dur,rate,pan=0){const x=m.x,s=x.createBufferSource(),f=x.createBiquadFilter(),g=x.createGain(),p=x.createStereoPanner(),t=x.currentTime+at;s.buffer=m.n;s.playbackRate.value=rate;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.003);g.gain.exponentialRampToValueAtTime(.001,t+dur);p.pan.value=clamp(pan,-1,1);s.connect(f).connect(g).connect(p).connect(m.g);s.start(t,Math.random()*2,dur+.05)}
function tone(m,from,to,gain,at,dur){const x=m.x,o=x.createOscillator(),g=x.createGain(),t=x.currentTime+at;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(m.g);o.start(t);o.stop(t+dur+.02)}
// recorded sounds (sounds.js). Until they are unpacked, or if they cannot be, the made-up ones below play instead
let rec=null,hush=false;
function unpack(x){rec={x};for(const [k,v] of Object.entries(window.BROOMSOUND||{}))x.decodeAudioData(Uint8Array.from(atob(v),c=>c.charCodeAt(0)).buffer).then(b=>{rec[k]=b;if(k==='wind'||k==='cloth'||k==='scrape')loop(k,b)}).catch(()=>{})}
function loop(k,b){const m=mix();if(!m)return;const x=m.x,s=x.createBufferSource(),f=x.createBiquadFilter(),g=x.createGain(),p=x.createStereoPanner();s.buffer=b;s.loop=true;s.loopStart=.25;s.loopEnd=b.duration-.25;f.type='lowpass';f.frequency.value=800;g.gain.value=0;s.connect(f).connect(g).connect(p).connect(m.g);s.start(0,.25);rec['~'+k]={s,f,g,p}}
function play(k,gain=1,rate=1,pan=0){const m=mix(),b=rec?.[k];if(!m||!b)return false;const x=m.x,s=x.createBufferSource(),g=x.createGain(),p=x.createStereoPanner();s.buffer=b;s.playbackRate.value=rate;g.gain.value=gain;p.pan.value=clamp(pan,-1,1);s.connect(g).connect(p).connect(m.g);s.start();return true}
const any=(k,n)=>k+Math.floor(Math.random()*n),whoosh=(v,side)=>play(any('pass',3),.75*v,rnd(1.12,.88),side*.8)||O.whoosh(v,side);
function wash(p){const t=mix()?.x.currentTime,q=B.active()&&p>0&&S.black<=0?Math.min(1.25,p):0,v=clamp(S.speed/230,0,1.15),ears=(1-.93*soft(S.daze,.1,.8))*(1-.7*soft(S.strain,.35,.9)),gone=S.dead?1-soft(S.dead,.1,1.3):1;if(t===undefined)return;const set=(k,g,f,r,n)=>{const l=rec['~'+k];if(!l)return;l.g.gain.setTargetAtTime(g,t,.05);l.f.frequency.setTargetAtTime(f,t,.05);l.s.playbackRate.setTargetAtTime(r,t,.08);l.p.pan.setTargetAtTime(n,t,.1)};
 const push=Math.min(1,Math.abs(S.a[0])*.06+S.drift+.8*S.rein);set('wind',q*gone*(.05*Math.min(1,v*5)+1.25*Math.pow(v,1.9)+.25*S.rush)*(1+.6*push),(260+12500*Math.pow(v,2.2))*ears+140,.72+.42*v-.16*S.drift+.06*push,clamp(-S.a[0]*.09,-.6,.6));
 set('cloth',q*gone*(fall?1.2:1)*.62*soft(S.speed,55,235),(900+9000*v)*ears+100,.62+.62*v+.08*hum(3,1),0);set('scrape',S.dead?0:q*1.1*S.scrape,1200+6000*S.scrape,.7+.6*S.scrape,sideOf*.6)}
function crunch(f,side,broken){if(hush){hush=false;return}if(play(any(broken?'crash':'knock',3),broken?.65+.5*Math.min(1,f):.22+.85*Math.min(1,f),1.12-.2*Math.min(1,f)+rnd(.05,-.05),side*.35)){const m=mix();if(m&&f>.5)tone(m,3850,3800,.03*f,.08,2.2);return}
 const m=mix();if(!m)return;const v=.35+.75*Math.min(1,f),w=side*.6;tone(m,110,30,1.1*v,0,.22+.25*f);burstOf(m,'lowpass',420,90,.7,2.6*v,0,.2+.25*f,1,w*.5);burstOf(m,'highpass',2200,1400,.7,5*v,0,.05+.04*f,4,w);burstOf(m,'bandpass',900,380,1.2,3*v,.012,.16,2.4,w);
 if(broken)for(const t of [.02,.07,.11,.19])burstOf(m,'bandpass',rnd(1700,900),700,7,9*v,t+rnd(.02),.05,3,rnd(.6,-.6));
 for(let i=0;i<4+12*f;i++)burstOf(m,'bandpass',rnd(4200,1500),1200,5,rnd(2.2,.4)*v,.12+rnd(1)*rnd(1)*1.3,.035,4,rnd(.9,-.9));
 if(f>.35)tone(m,3850,3800,.035*f,.05,2.2)}
function boom(){if(play('boom',1))return;const m=mix();if(!m)return;tone(m,74,26,1,0,.5);burstOf(m,'lowpass',500,80,.7,2.6,0,.5,1);burstOf(m,'bandpass',2600,300,.8,2.2,.01,.7,2.4)}
function sploosh(f){if(play('splash',.35+.75*f,1.2-.3*f))return;const m=mix();if(!m)return;tone(m,80,34,f,0,.35);burstOf(m,'lowpass',2600,300,.6,3.4*f+.6,0,.9,2,0);burstOf(m,'bandpass',1500,500,.8,2*f,.12,1.3,3,0)}

// ---- the broom, gloves and sleeves: right, forward, up from the eyes
function build(gl){
 const raw=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),v=raw(BROOMRIG.v),i=raw(BROOMRIG.i),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,i,gl.STATIC_DRAW);
 [[0,3,gl.UNSIGNED_SHORT,true,0],[1,3,gl.BYTE,true,8],[2,4,gl.UNSIGNED_BYTE,false,12]].forEach(([k,n,t,norm,o])=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,t,norm,16,o)});gl.bindVertexArray(null);return{vao,n:i.length/2}}
const BV=`#version 300 es
layout(location=0)in vec3 p0;layout(location=1)in vec3 n;layout(location=2)in vec4 k;uniform mat4 VP;uniform vec3 org;uniform mat3 rig,bod;uniform vec4 sway;uniform vec3 push,lean;out vec3 N,L,Q,LN;out float K,A;
void main(){vec3 q=p0*9.-vec3(2,3,3);L=q;vec3 nn=n;float w=k.y/255.;if(k.x>1.5&&k.x<3.5){float t=sway.x,v=sway.y,gust=.75+.35*sin(t*.31+q.x*2.)+.25*sin(t*.83),m=smoothstep(1.,.80,w)*.86+.14,a=(.25+v+1.3*v*v)*gust*m;
  float s1=q.y*8.+t+q.x*5.,s2=q.y*19.+t*1.9+q.z*14.,s3=q.y*31.+t*2.7+q.x*23.,sg=k.x>2.5?-1.:1.;vec3 o=normalize(n+1e-4)*sg;
  q+=o*(sin(s1)*.013+sin(s2)*.0065+sin(s3)*.0030*v)*a;q.z+=(sin(t*.9+q.y*3.)*.010+sin(t*1.7+q.x*4.)*.006)*v*v*m*gust;q.y-=.012*v*v*m*(1.+.6*sin(s2));
  nn=normalize(n+vec3(0,1,0)*sg*-(cos(s1)*.10+cos(s2)*.13+cos(s3)*.09*v)*a*.9);}
 K=k.x;A=k.z/255.;LN=nn;float arm=k.x>1.5&&k.x<3.5?smoothstep(1.55,-.15,L.y):0.,el=arm*(1.-arm)*4.;vec3 d=push-lean;q+=vec3(sign(L.x)*(max(0.,-d.y)*.30+abs(d.x)*.05),0,-max(0.,-d.y)*.30+d.z*.25)*el;Q=org+mix(rig*(q+push),bod*(q+lean),arm);N=mix(rig*nn,bod*nn,arm);gl_Position=VP*vec4(Q,1);}`;
const BF=`#version 300 es
precision highp float;in vec3 N,L,Q,LN;in float K,A;uniform vec3 sunD,sunC,skyT,skyH,eye,org;uniform float heat;uniform mat3 rig;uniform highp sampler2DShadow shF;uniform mat4 SF;out vec4 o;
float h(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float v(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float grain(vec3 p){vec3 q=p;q.xz+=(v(vec3(p.x*9.,p.y*2.2,p.z*9.))-.5)*.05;return v(vec3(q.x*62.,q.y*2.6,q.z*62.)+7.)*.62+v(vec3(q.x*190.,q.y*7.,q.z*190.))*.38;}
float leather(vec3 p){float a=v(p*150.),b=v(p*330.+9.);return (1.-abs(2.*a-1.))*.6+(1.-abs(2.*b-1.))*.4;}
float weave(vec3 p){return v(p*vec3(260.,120.,260.))*.55+v(p*vec3(110.,300.,110.)+4.)*.45;}
float field(vec3 p){return K<.5?grain(p):K<1.5?leather(p):weave(p);}
void main(){vec3 n0=normalize(LN),n,c;float t=field(L),e=.0016,gloss,spec,rim;
 vec3 g=vec3(field(L+vec3(e,0,0)),field(L+vec3(0,e,0)),field(L+vec3(0,0,e)))-t;g-=n0*dot(g,n0);n=normalize(rig*(n0-g*(K<.5?.35:K<1.5?.42:.55)));
 float big=v(L*vec3(5.,3.,5.)+2.);
 if(K<.5){c=mix(vec3(.017,.0095,.0058),vec3(.105,.060,.032),smoothstep(.22,.82,t))*(.72+.55*big);c=mix(c,vec3(.012,.006,.004),smoothstep(.62,.9,v(vec3(L.x*30.,L.y*1.1,L.z*30.)))*.55);gloss=70.;spec=.55;rim=.30;}
 else if(K<1.5){c=mix(vec3(.013,.0088,.0074),vec3(.050,.032,.025),t*.6+big*.4);c*=.75+.5*smoothstep(.25,.9,A);gloss=22.;spec=.34;rim=.10;}
 else{c=mix(vec3(.012,.012,.015),vec3(.038,.037,.044),t*.6+big*.4);if(K>3.5)c=mix(vec3(.05,.028,.013),vec3(.20,.12,.055),v(L*vec3(40.,3.,40.)));else if(K>2.5)c=c*.5+vec3(.020,.002,.003);gloss=7.;spec=.02;rim=.10;}
 vec3 s=(SF*vec4(org,1)).xyz;float lit=any(greaterThan(abs(s-.5),vec3(.495)))?1.:texture(shF,s);vec3 V=normalize(eye-Q);if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);
 float Ac=K>1.5&&K<2.5?.62+.3*A:A,ao=Ac*Ac*(3.-2.*Ac),w=dot(n,sunD),d=max(K<.5?w:(w+.18)/1.18,0.)*lit*smoothstep(.05,.7,Ac);vec3 amb=mix((skyH*.5+skyT*.2)*.45,skyT*.75+skyH*.35,n.z*.5+.5)*mix(.12,1.,ao);
 float nv=max(dot(n,V),0.),f=pow(1.-nv,4.),sp=pow(max(dot(n,normalize(sunD+V)),0.),gloss)*(gloss+8.)/40.;vec3 rf=reflect(-V,n);
 o=vec4(c*(sunC*d+amb)+sunC*d*sp*spec*.22+(mix(skyH*.5,skyT,clamp(rf.z*.8+.3,0.,1.))*(f*rim+spec*.035))*ao,1);if(heat>0.)o.rgb+=heat*(vec3(2.6,.72,.12)*(K<.5?smoothstep(1.6,5.6,L.y)*(.35+t):0.)+vec3(.20,.055,.009)*f*smoothstep(-.5,2.5,L.y));}`;
const TIP=(()=>{const r=Uint8Array.from(atob(window.BROOMRIG?.v||''),c=>c.charCodeAt(0)),v=new DataView(r.buffer);let m=0;for(let i=0;i+16<=r.length;i+=16)if(v.getUint8(i+12)===0)m=Math.max(m,v.getUint16(i+2,true)/65535*9-3);return m||4})();   // the front end of the handle, in feet ahead of the eyes
function draw(gl,T,use,VP,eye,b,air,light){if(!B.active())return;mesh=mesh||build(gl);if(S.down)return;
 if(fall){if(S.black>0)return;const q=fall.pos,m=fall.rig(),c=[0,1.4,-1.42],org=q.map((v,i)=>v-m[0][i]*c[0]-m[1][i]*c[1]-m[2][i]*c[2]);use(T.broom,air,light,{VP,eye,heat:0,org,rig:new Float32Array(m.flat()),bod:new Float32Array(m.flat()),lean:[0,0,0],sway:[0,0,0,0],push:[0,0,0]});gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,BROOMRIG.alone,gl.UNSIGNED_SHORT,0);return}
 const k=S.shake*.010+S.jolt*.03+S.scrape*.02,ya=S.lagY-S.out*S.drift*(.30+.05*Math.sin(clock*19))-S.tw[1]*.7+hum(61,4)*k,pi=TUNE.body.rein.nose*S.rein-S.lagP-S.tw[0]*.6+hum(89,5)*k,ro=S.roll*(.5+.5*S.tight)+TUNE.body.bank*S.corner+S.lagY*.7+S.lagR-S.tw[2]*.6,c=Math.cos,s=Math.sin,m=(p,q,t)=>p.map((v,i)=>v*c(t)+q[i]*s(t)),n=v=>v.map(x=>-x);
 let {r,u,f}=b;const f1=m(f,r,ya),r1=m(r,n(f),ya),f2=m(f1,u,pi),u1=m(u,n(f1),pi),r2=m(r1,u1,ro),u2=m(u1,n(r1),ro),h=thrown().map((v,i)=>v+dot(S.kick,[b.r,b.f,b.u][i])*1.1);
 const low=u1.map(v=>v*-1.28),px=dot(low,r2),pz=dot(low,u2)+1.28;   // it tips about its own handle, not about your head
 S.eye=eye;{const x=0,y=TIP,z=-1.28;S.tip=eye.map((v,i)=>v+r2[i]*(x+px+S.bp[0]-h[0]*.8)+f2[i]*(y+S.bp[1]*.7-h[1]*.8)+u2[i]*(z+pz+clamp(S.bp[2]-h[2]*.8,-.42,.24+.3*S.tuck)))}
 const jam=S.jam=Math.max(shoved(eye,f2,u2),(S.jam||0)-.12);
 use(T.broom,air,light,{VP,eye,heat:S.hot,org:eye,rig:new Float32Array([...r2,...f2,...u2]),sway:[S.cloth,calm?.2:Math.min(1.75,S.speed/118)*(.5+.5*Math.min(1,power()))+S.rush*.3,0,0],bod:new Float32Array([...b.r,...b.f,...b.u]),lean:[-h[0]*.55,-h[1]*.55,-h[2]*.45+Math.sin(clock*1.3)*.012],push:[px+S.bp[0]-h[0]*.8,S.bp[1]*.7-h[1]*.8-jam,pz+clamp(S.bp[2]-h[2]*.8,-.42,.24+.3*S.tuck)+Math.sin(clock*1.3)*.012]});gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.n,gl.UNSIGNED_SHORT,0)}

// ---- dust 0, stone chips 1, splinters 2, twigs 3, drops 4, spray 5
const PV=`#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 k;layout(location=2)in vec3 v;uniform mat4 VP;uniform vec3 right,up,eye;out vec2 q;flat out vec4 K;out float F,Z;
void main(){vec2 c=vec2[6](vec2(-1),vec2(1,-1),vec2(1),vec2(-1),vec2(1),vec2(-1,1))[gl_VertexID];q=c;K=k;bool soft=k.x<.5||(k.x>4.5&&k.x<5.5);
 if(k.x>5.5){vec3 d=normalize(v),t3=eye-a.xyz,h=normalize(cross(d,t3)+1e-5);float z=min(length(v)*.045,13.);vec3 p=a.xyz+d*c.x*z+h*c.y*a.w*(1.+length(t3)*.012);F=smoothstep(2.,10.,distance(a.xyz,eye))*smoothstep(150.,70.,distance(a.xyz,eye));Z=1e5;gl_Position=VP*vec4(p,1);return;}float s=a.w*(soft?.35+1.5*sqrt(k.y):1.),t=k.z;vec2 x=vec2(cos(t),sin(t)),e=vec2(1);
 vec2 m=vec2(dot(v,right),dot(v,up));float sp=length(m);if(!soft&&sp>4.){float l=min(sp*.011/max(s,.02),k.x>3.5?5.:3.);x=normalize(mix(x,m/sp,min(1.,l)));e.x+=l;}if(k.x>1.5&&k.x<3.5){e.x*=k.x>2.5?3.2:2.2;e.y*=k.x>2.5?.16:.3;}
 vec2 w=(x*c.x*e.x+vec2(-x.y,x.x)*c.y*e.y)*s;vec3 p=a.xyz+right*w.x+up*w.y;Z=p.z;F=soft?smoothstep(2.6,12.,distance(p,eye)):smoothstep(1.2,4.2,distance(p,eye));gl_Position=VP*vec4(p,1);}`;
const PF=`#version 300 es
precision highp float;in vec2 q;flat in vec4 K;in float F,Z;uniform vec3 sunC,skyT,skyH;uniform float snow,level;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float l=length(q),a,k=K.x,s=K.w;vec3 c;if(k>5.5){a=(1.-q.x*q.x)*(1.-q.y*q.y)*(.24+.40*s);c=vec3(.95,.98,1.);}else if(k<.5||k>4.5){float t=n(q*2.3+s*40.)*.6+n(q*5.+s*90.)*.4;a=smoothstep(1.,.6,l)*smoothstep(1.,.1,l+(t-.5)*.9)*clamp((Z-level)*.7,0.,1.)*pow(1.-K.y,1.6)*(k>4.5?.42:.5);c=k>4.5?vec3(.62,.70,.76):mix(vec3(.36,.31,.25),vec3(.85),snow*.75)*(.75+.4*t);}
 else{if(k<1.5){float g=atan(q.y,q.x);float w=1.2566;a=step(l*cos(mod(g+s*6.,w)-w*.5),.62+.18*sin(floor((g+s*6.)/w)*7.+s*30.));c=vec3(.30,.26,.21)*(.55+.8*s)*(q.x+q.y>0.?1.2:.7);}else if(k<2.5){a=step(abs(q.y),1.-abs(q.x)*.9);c=mix(vec3(.16,.085,.04),vec3(.46,.30,.17),s);}else if(k<3.5){a=1.;c=mix(vec3(.10,.055,.025),vec3(.26,.16,.08),s);}else{a=smoothstep(1.,.4,l)*.8;c=vec3(.8,.86,.9);}a*=smoothstep(1.,.8,K.y);}
 a*=F;if(a<.004)discard;c*=sunC*.42+skyT*.45+skyH*.35;o=vec4(c*a,a);}`;
const GV=`#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 c;layout(location=2)in vec4 v;uniform mat4 VP;uniform vec3 right,up,eye;out vec2 q;out vec3 C;flat out float R;
void main(){vec2 k=vec2[6](vec2(-1),vec2(1,-1),vec2(1),vec2(-1),vec2(1),vec2(-1,1))[gl_VertexID];float l=length(v.xyz);vec3 p;
 if(l>.01){vec3 d=v.xyz/l,h=normalize(cross(d,eye-a.xyz)+1e-5);p=a.xyz+v.xyz*.5+d*k.x*(l*.5+a.w)+h*k.y*a.w;}else p=a.xyz+(right*k.x+up*k.y)*a.w;
 q=k;R=c.w;C=c.rgb*smoothstep(.35,1.6,distance(p,eye));gl_Position=VP*vec4(p,1);}`;
const GF=`#version 300 es
precision highp float;in vec2 q;in vec3 C;flat in float R;out vec4 o;void main(){float l=length(q);if(l>1.)discard;float a=R>.5?smoothstep(.62,.86,l)*smoothstep(1.,.88,l):pow(1.-l,2.)*1.4;o=vec4(C*a,0.);}`;
let glowMesh=null;
function fires(gl,T,use,VP,eye,b,air){if(S.black<=0)flare(b);const n=glows.length;if(!n)return;if(!glowMesh){const v=gl.createVertexArray(),u=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,u);gl.bufferData(gl.ARRAY_BUFFER,700*48,gl.DYNAMIC_DRAW);[0,1,2].forEach(k=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,48,k*16);gl.vertexAttribDivisor(k,1)});glowMesh={v,u,d:new Float32Array(700*12)}}
 glows.forEach((g,i)=>glowMesh.d.set(g,i*12));glows.length=0;gl.bindVertexArray(glowMesh.v);gl.bindBuffer(gl.ARRAY_BUFFER,glowMesh.u);gl.bufferSubData(gl.ARRAY_BUFFER,0,glowMesh.d,0,n*12);use(T.fire,air,{VP,eye,right:b.r,up:b.u});gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);gl.bindVertexArray(null)}
function dust(gl,T,use,VP,eye,b,air){fires(gl,T,use,VP,eye,b,air);if(!bits.length||S.black>0||!B.active())return;const N=12;if(!bitMesh){const v=gl.createVertexArray(),u=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,u);gl.bufferData(gl.ARRAY_BUFFER,900*N*4,gl.DYNAMIC_DRAW);[[0,4,0],[1,4,16],[2,3,32]].forEach(([k,n,o])=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,N*4,o);gl.vertexAttribDivisor(k,1)});bitMesh={v,u,d:new Float32Array(900*N)}}
 const d=bitMesh.d;bits.forEach((q,i)=>d.set([...q.p,q.s,q.k,q.t/q.l,q.q*6.3+q.w*q.t,q.q,q.v[0]-W.vx,q.v[1]-W.vy,q.v[2]-W.vz,0],i*N));gl.bindVertexArray(bitMesh.v);gl.bindBuffer(gl.ARRAY_BUFFER,bitMesh.u);gl.bufferSubData(gl.ARRAY_BUFFER,0,d,0,bits.length*N);
 use(T.bits,air,{VP,eye,right:b.r,up:b.u,snow:snowy()?1:0,level:O.lake()});gl.drawArraysInstanced(gl.TRIANGLES,0,6,bits.length);gl.bindVertexArray(null)}

// ---- the switch, the five parts and the strength
function paint(){const on=B.on;$('mode').setAttribute('aria-pressed',on);$('kind').textContent=on?'Broom':"Plain flying";$('parts').hidden=!on;PARTS.forEach(([k],i)=>$('part-'+k).setAttribute('aria-pressed',part(k)));$('power').value=Math.round((store.power??1)*100)}
function flip(k){store[k]=!part(k);keep();paint();O?.tip(PARTS.find(p=>p[0]===k)[1]+(part(k)?': on':': off'),1500)}
function swap(){B.on=!B.on;store.on=B.on;keep();if(!W.fly)O.setFly(true);rest();paint();O.tip(B.on?'Broom':"Plain flying",1500)}
// a spell takes you off the broom: the push carries you, you tumble, and Space can still call the broom back
function knock(d){if(S.dead||S.down||!O.started()||!B.on)return false;const p=Math.min(1.3,power());
 if(fall){const s=Math.random()<.5?-1:1;W.vx+=d[0]*55;W.vy+=d[1]*55;W.vz=Math.max(W.vz,0)+d[2]*30+20;fall.call=0;fall.why='spell';fall.full+=s*Math.PI*2;S.kv=S.kv.map((v,i)=>v+d[i]*13*p);S.jolt=Math.max(S.jolt,.8*p);S.daze=.6;return true}   // blown up again on the way down
 if(!W.fly){const v=[W.vx,W.vy];O.setFly(true);rest();W.z+=1.2;W.h=W.z;W.vx=v[0];W.vy=v[1];W.vz=12;was=[...v,12]}                     // off your feet
 const V=[W.vx,W.vy,W.vz];drop(V,'spell');W.vx+=d[0]*52;W.vy+=d[1]*52;W.vz+=d[2]*30+13;fall.full=(Math.random()<.5?-1:1)*Math.PI*2;fall.force=.8;fall.spin*=4;S.kv=S.kv.map((v,i)=>v+d[i]*13*p);S.tv[1]+=3*p;S.tv[2]+=4*p;S.jolt=Math.max(S.jolt,.8*p);S.daze=.6;if(p>0)freeze=.05;return true}
const B=window.Broom={glow,knock,gust,get gale(){return gale},get rough(){return rough},closest,spray,play,tone,burstOf,mix,part,power,get world(){return O},mesh:gl=>mesh=mesh||build(gl),TUNE,S,mount,on:store.on!==false,active:()=>B.on&&!!W?.fly&&O.started(),fly,tick,view,look,draw,rest,swap,get extra(){return extra},get fall(){return fall},get close(){return gapNow},eye(){const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),c=Math.cos(cam.pitch),n=Math.sin(cam.pitch),e=view([W.x,W.y,W.h+O.eye],{f:[cy*c,sy*c,n],r:[sy,-cy,0],u:[-cy*n,-sy*n,c]}).eye;return closest(e,20).d},steer,upright,die,get bits(){return bits},get heard(){return rec?Object.keys(rec):[]},drop,dust,
 shaders:prog=>({broom:prog(BV,BF),bits:prog(PV,PF),fire:prog(GV,GF)}),
 key(code){if(code==='KeyB'){swap();return true}const i=['Digit6','Digit7','Digit8','KeyT','KeyL','Digit0','KeyR'].indexOf(code);if(i<0)return false;if(B.on)flip(PARTS[i][0]);return true},
 init(o){O=o;W=o.W;cam=o.cam;PARTS.forEach(([k,t],i)=>{const b=document.createElement('button'),n=document.createElement('b');b.id='part-'+k;n.textContent=KEYS[i];b.append(n,' '+t);b.onclick=()=>{flip(k);o.back()};$('list').append(b)});
  $('mode').onclick=()=>{swap();o.back()};$('power').oninput=()=>{store.power=$('power').value/100;keep()};paint()}};
}
