// Several riders at once. The page's own live link (claude.use('room')) carries where everyone is about 30 times a second; there is no server and nothing is stored.
// Every message says what is true now, never "one step further", so a lost one does no harm. Whoever casts decides who was hit, from what they saw, so an honest aim counts in spite of the delay.
{
const $=i=>document.getElementById(i),B=window.Broom,S=B.S,KMH=1.09728,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),rnd=(a=1,b=0)=>b+(a-b)*Math.random();
const TUNE={speed:1500,  // how fast a Bombarda flies away from you, ft/s, on top of your own speed
 life:.9,wait:3,burst:3,gap:.11, // how long it lives; three quick ones, and all are back this many seconds after the first; least time between two
 hit:4.5,                 // how near the bolt must pass a rider to go off, feet
 blast:13,shove:42,feel:190,     // the explosion: inside the first you are thrown off, inside the second you are only shaken, and the picture still trembles out to the third
 shield:3,              // seconds nobody can hit you after you are back on the broom
 most:12,send:33};      // riders drawn at most, milliseconds between messages
const COLOURS=[[1,.42,.16],[.25,.75,1],[.45,1,.35],[1,.35,.85],[1,.85,.25],[.62,.5,1],[.3,1,.85],[1,.3,.3]];
const riders=new Map(),bolts=[],sparks=[];let link=null,mine='',colour=0,name='',wait=0,shield=2,shots=[],struck=[],left=3,gap=0,turn=0,score=0,sentAt=0,last=null,wasDown=false,clock=0,shake=0,shown='',status='Looking for other riders';
try{name=(localStorage.getItem('broomduel-name')||'').slice(0,16)}catch{}
const riding=()=>B.active()&&!B.fall&&!S.dead&&!S.down;

// ---- the link. On the web page it is the room; when testing on one computer it is a channel between tabs
// outside Claude (GitHub Pages) the riders are connected straight to each other. A public meeting point only introduces them: each takes the first free seat with a known name and calls all the other seats.
// The part after # in the address is the name of the sky, so that several groups can fly apart
function direct(){const sky=/^#[a-z0-9-]{1,24}$/i.test(location.hash)?location.hash.slice(1).toLowerCase():'castle',base=`broomduel1-${sky}-`,N=TUNE.most+1,lines=new Map(),heard=new Map();let peer=null,seat=-1;
 const tellAll=()=>hear([...heard.values()]),open=id=>[...(lines.get(id)||[])].find(c=>c.open),drop=id=>{if(heard.delete(id))tellAll()};
 const wire=c=>{const id=c.peer;if(!id.startsWith(base)||id===mine||(!lines.has(id)&&lines.size>=N*2)){c.close();return}if(!lines.has(id))lines.set(id,new Set());lines.get(id).add(c);const gone=()=>{const l=lines.get(id);l?.delete(c);if(!l?.size)lines.delete(id);if(!open(id))drop(id)};
  c.on('data',d=>{if(!d||typeof d!=='object')return;if(d.gone===true){drop(id);return}heard.set(id,{peer:id,presence:d,at:performance.now()});tellAll()});c.on('close',gone);c.on('error',gone)};
 const call=n=>{const id=base+n;if(n===seat||open(id)||!peer||peer.destroyed||peer.disconnected)return;const c=peer.connect(id,{reliable:false,serialization:'json'});if(c)wire(c)},callAll=()=>{for(let i=0;i<N;i++)call(i)};
 const sit=n=>{if(n>=N){status='This sky is full. Try again in a minute';setTimeout(()=>sit(0),20000);return}const p=peer=new Peer(base+n,{debug:0,...(window.DUELNET||{})});
  p.on('open',()=>{if(seat<0){seat=n;mine=base+n;callAll();setTimeout(callAll,7000)}status='';board()});p.on('connection',wire);
  p.on('error',e=>{if(e.type==='unavailable-id'){if(seat<0){p.destroy();sit(n+1)}}else if(e.type==='peer-unavailable');else if(seat<0){status='Cannot reach the meeting point. Trying again';board();p.destroy();setTimeout(()=>sit(0),5000)}});
  p.on('disconnected',()=>{if(seat>=0&&!p.destroyed)setTimeout(()=>{if(!p.destroyed&&p.disconnected)p.reconnect()},4000)})};
 addEventListener('pagehide',()=>{for(const id of lines.keys())try{open(id)?.send({gone:true})}catch{}peer?.destroy()});setInterval(()=>{const t=performance.now();for(const [id,q] of heard)if(t-q.at>5000)drop(id)},1000);
 link={send:p=>{for(const id of lines.keys()){const c=open(id);if(c&&(c.dataChannel?.bufferedAmount||0)<20000)try{c.send(p)}catch{}}}};sit(0)}
async function connect(){if(window.Peer){direct();return}
 if(/^(localhost|127\.)/.test(location.hostname)&&!window.claude){const id=mine=Math.random().toString(36).slice(2,10),c=new BroadcastChannel('duel'),all=new Map();c.onmessage=e=>{const m=e.data;if(m.gone)all.delete(m.id);else all.set(m.id,{peer:m.id,presence:m.p});hear([...all.values()])};addEventListener('pagehide',()=>c.postMessage({id,gone:true}));link={send:p=>c.postMessage({id,p})};status='';return}
 let room=null;try{room=await window.claude?.use?.('room')}catch{}
 const none='Nobody can join you here. Sign in to Claude and open the page from your invitation.';if(!room){status=none;return}
 room.onPeers(({peers})=>{const me=peers.find(p=>p.sameTab);if(me)mine=me.peer;hear(peers.filter(p=>!p.sameTab&&p.kind!=='agent'))},()=>{link=null;status=none;hear([])});
 room.onConnection(on=>{status=on?'':'Connecting again'},()=>{});link={send:p=>{room.presence(p).catch(()=>{})}}}
const num=(a,n)=>Array.isArray(a)&&a.length>=n&&a.slice(0,n).every(v=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<1e12);
function hear(list){const now=performance.now(),seen=new Set();
 for(const q of list.slice(0,40)){const p=q.presence||{},id=String(q.peer);if(id===mine||!num(p.s,11))continue;seen.add(id);let r=riders.get(id);const s=p.s;
  if(!r){if(riders.size>=TUNE.most)continue;r={id,buf:[],off:Infinity,jit:20,trail:[],cast:newest(p.c),hits:newest(p.h),label:null,score:0,p:null,v:[0,0,0],a:[0,0,0],born:now};riders.set(id,r);tell(`${clean(p.n)||'A rider'} has joined`)}
  r.name=clean(p.n)||'Rider';r.col=COLOURS[(p.k|0)%COLOURS.length]||COLOURS[0];r.score=clamp(p.w|0,0,999);
  if(!r.buf.length||s[0]>r.buf[r.buf.length-1].t||s[0]<r.buf[r.buf.length-1].t-2000){const d=now-s[0];   // late ones are thrown away
   if(r.buf.length&&s[0]<r.buf[r.buf.length-1].t-2000)r.buf.length=0,r.off=Infinity;r.off=Math.min(d,r.off+.4);r.jit=Math.max(r.jit*.985,Math.min(160,d-r.off));r.buf.push({t:s[0],p:s.slice(1,4),v:s.slice(4,7),a:s.slice(7,10),f:s[10]|0});if(r.buf.length>40)r.buf.shift();r.heard=now}
  for(const c of rows(p.c))if(num(c,7)&&c[0]>r.cast){r.cast=c[0];const d=c.slice(4,7),l=len(d);if(l>0&&l<2600)cast(c.slice(1,4),d,r.col,r.id,c[0])}
  for(const h of rows(p.h))if(num(h,1)&&h[0]>r.hits){r.hits=h[0];const w=h[1];if(w&&typeof w==='object')for(const [k,d] of Object.entries(w).slice(0,20)){if(k!==mine||!num(d,3))continue;if(riding()&&shield<=0){const l=len(d)||1;for(let i=bolts.length;i--;)if(bolts[i].by===id&&bolts[i].n===h[0])burst(bolts.splice(i,1)[0],false);if(B.knock(d.map(v=>v/l))){explode([B.world&&last?last.eye[0]:0,last?.eye[1]||0,last?.eye[2]||0].map((v,i)=>v-d[i]/l*5),r.col,true);tell(`${r.name} blew you off the broom`)}}}}}
 for(const [id,r] of riders)if(!seen.has(id)){tell(`${r.name} has left`);r.label?.remove();riders.delete(id)}
 board()}
// the last three casts and hits travel together, so that a quick burst cannot get lost between two messages
const rows=a=>Array.isArray(a)?a.slice(-3).filter(Array.isArray):[],newest=a=>rows(a).reduce((m,q)=>typeof q[0]==='number'?Math.max(m,q[0]):m,0);
const clean=n=>typeof n==='string'?n.replace(/[^\p{L}\p{N} .'_-]/gu,'').trim().slice(0,16):'';
function tell(t){B.world?.tip(t,2600)}
function board(){const rows=[[name||'You',COLOURS[colour],score,true],...[...riders.values()].map(r=>[r.name,r.col,r.score,false])].sort((a,b)=>b[2]-a[2]),note=status||(riders.size?'':'Waiting for other riders'),key=JSON.stringify([rows,note]);if(key===shown)return;shown=key;
 $('riders').replaceChildren(...rows.map(([n,c,w,me])=>{const e=document.createElement('li'),b=document.createElement('b'),i=document.createElement('i');i.style.background=css(c);b.textContent=w;e.append(i,document.createTextNode(me&&n!=='You'?n+' (you)':n),b);return e}));$('link').textContent=note}
const css=c=>`rgb(${c.map(v=>Math.round(95+160*v)).join()})`;

// ---- where the others are: a moment behind, so that there is always a next place to glide towards
function place(r,now,dt){const b=r.buf;if(!b.length)return;const t=now-r.off-clamp(45+r.jit*1.3,60,220);let i=b.length-1;while(i>0&&b[i].t>t)i--;const A=b[i],C=b[i+1];let p,v,a;
 if(!C||t<=A.t){const h=clamp((t-A.t)/1000,0,.35);p=A.p.map((q,k)=>q+A.v[k]*h);v=A.v;a=A.a}
 else{const T=(C.t-A.t)/1000,k=clamp((t-A.t)/(C.t-A.t),0,1),jump=Math.hypot(...C.p.map((q,j)=>q-A.p[j]))>400*T+60,k2=k*k,k3=k2*k;v=A.v.map((q,j)=>q+(C.v[j]-q)*k);a=A.a.map((q,j)=>q+wrap(C.a[j]-q)*k);
  p=jump?(k<.5?A.p:C.p).slice():A.p.map((q,j)=>(2*k3-3*k2+1)*q+(k3-2*k2+k)*T*A.v[j]+(3*k2-2*k3)*C.p[j]+(k3-k2)*T*C.v[j])}
 r.was=r.p||p;r.p=p;r.v=v;r.a=a;r.f=(k=>k?k.f:A.f)(C&&t>C.t-8?C:A);r.lost=now-r.heard>2500;
 const w=r.trail,l=w[w.length-1];if(l&&Math.hypot(...p.map((q,j)=>q-l.p[j]))>90)w.length=0;if(!l||clock-l.t>.045)w.push({p:p.slice(),t:clock,hot:clamp((len(v)-224)/26,0,1)});while(w.length&&clock-w[0].t>1.5)w.shift()}

// ---- Bombarda
function cast(p,d,col,by,n,sound=true){bolts.push({p:p.slice(),v:d.slice(),t:0,col,by,n,near:999});const far=last?Math.hypot(...p.map((v,i)=>v-last.eye[i])):0;sparks.push({p:p.slice(),v:[0,0,0],t:0,l:.13,s:by?3:1.1,c:col.map((v,i)=>v*1.6+[2,.9,.3][i]),flash:1});if(sound)bang('cast',by?1/(1+far/110):1)}
function fire(){if(left<=0||gap>0||!riding()||!last)return;if(left===TUNE.burst)wait=TUNE.wait;left--;gap=TUNE.gap;shield=Math.min(shield,0);const d=last.b.f,W=B.world.W,v=d.map((q,i)=>q*TUNE.speed+[W.vx,W.vy,W.vz][i]),p=last.eye.map((q,i)=>q+d[i]*5-last.b.u[i]*.9+last.b.r[i]*.5);turn++;shots=[...shots,[turn,...p,...v].map(q=>+q.toFixed(2))].slice(-3);cast(p,v,COLOURS[colour],'',turn);
 S.kv=S.kv.map((q,i)=>q-d[i]*3.5*Math.min(1,B.power()));sentAt=0}
let face=null,wet=false; // the face of the stone that was hit last, and whether it was the lake
// does the way from a to b go through stone? Gives how far along, 0 to 1
function stone(a,b){let best=2;face=null;wet=false;const d=b.map((v,i)=>v-a[i]),m=a.map((v,i)=>(v+b[i])/2),R=Math.hypot(d[0],d[1])/2+.5;B.world.near(m[0],m[1],R,Math.min(a[2],b[2])-.5,Math.max(a[2],b[2])+.5,q=>{const e=[q[3]-q[0],q[4]-q[1],q[5]-q[2]],g=[q[6]-q[0],q[7]-q[1],q[8]-q[2]],h=[d[1]*g[2]-d[2]*g[1],d[2]*g[0]-d[0]*g[2],d[0]*g[1]-d[1]*g[0]],x=dot(e,h);if(Math.abs(x)<1e-7)return;const s=[a[0]-q[0],a[1]-q[1],a[2]-q[2]],u=dot(s,h)/x;if(u<0||u>1)return;const c=[s[1]*e[2]-s[2]*e[1],s[2]*e[0]-s[0]*e[2],s[0]*e[1]-s[1]*e[0]],v=dot(d,c)/x;if(v<0||u+v>1)return;const t=dot(g,c)/x;if(t>=0&&t<=1&&t<best){best=t;const n=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]],l=(len(n)||1)*(dot(n,d)>0?-1:1);face=n.map(v=>v/l)}});
 const L=B.world.lake();if(b[2]<L&&a[2]>L){const t=(a[2]-L)/(a[2]-b[2]);if(t<best){best=t;face=[0,0,1];wet=true}}return best<=1?best:null}
function fly(dt){for(let i=bolts.length;i--;){const q=bolts[i];q.t+=dt;const from=q.p,to=q.p.map((v,k)=>v+q.v[k]*dt);let at=stone(from,to),who=null,N=face,W=wet;sparks.push({p:from,v:[0,0,0],t:0,l:.34,s:.42,c:q.col.map((v,k)=>v*1.5+[1.6,.6,.12][k]),beam:q.v.map(v=>v*dt)});
  if(!q.by)for(const r of riders.values()){if(!r.p||!target(r))continue;const a=from.map((v,k)=>v-r.was[k]),b=to.map((v,k)=>v-r.p[k]),d=b.map((v,k)=>v-a[k]),t=clamp(-dot(a,d)/(dot(d,d)||1),0,1);if(len(a.map((v,k)=>v+d[k]*t))<TUNE.hit&&(at===null||t<at)){at=t;who=r;N=null;W=false}}
  else if(last){const d=Math.hypot(...to.map((v,k)=>v-last.eye[k]));if(d<18&&q.near>=18&&riding()){B.play('pass0',.9)||B.world.whoosh(1,0);S.jolt=Math.max(S.jolt,.25*Math.min(1,B.power()))}q.near=Math.min(q.near,d)}
  if(at!==null){q.p=from.map((v,k)=>v+(to[k]-v)*at);q.N=N;q.wet=W;if(sparks.length)sparks[sparks.length-1].beam=q.v.map(v=>v*dt*at);bolts.splice(i,1);burst(q,true);continue}q.p=to;if(q.t>TUNE.life){bolts.splice(i,1);burst(q,true)}}}
const target=r=>r.f===0&&!r.lost&&!(clock-r.struck<1);   // someone you have just hit does not count twice
// the explosion. Mine decides who is thrown off; everybody sees and hears it, and feels it when it is near
function burst(q,real){explode(q.p,q.col,false,q.N,q.wet);if(q.by||!real)return;const out={};let n=0;for(const r of riders.values()){if(!r.p||!target(r))continue;const d=r.p.map((v,k)=>v-q.p[k]),l=len(d);if(l<TUNE.blast&&(l<TUNE.hit+1||stone(q.p.map((v,k)=>v+(r.p[k]-v)*Math.min(.3,1.5/l)),r.p)===null)){out[r.id]=(l>.5?d.map((v,k)=>v/l+q.v[k]/2200):q.v.map(v=>v/len(q.v))).map(v=>+v.toFixed(2));r.struck=clock;n++;tell(`You blew ${r.name} off the broom`)}}
 if(n){score+=n;struck=[...struck,[q.n,out]].slice(-3);sentAt=0;bang('hit',.7);board()}
 if(last&&riding()&&shield<=0&&q.t>.05){const d=last.eye.map((v,k)=>v-q.p[k]),l=len(d);if(l<TUNE.blast*.8&&B.knock(d.map(v=>v/(l||1))))tell('Your own Bombarda blew you off')}}
const puffs=[],chunks=[],marks=[];let ripple=null;const any=()=>{const g=Math.random()*6.283,z=rnd(1,-1),h=Math.sqrt(1-z*z);return[Math.cos(g)*h,Math.sin(g)*h,z]};
const puff=(k,p,v,t,l,a,b)=>{if(puffs.length<340)puffs.push({k,p,v,t:-t,l,a,b,q:Math.random(),w:rnd(.7,-.7),g:Math.random()*6.283})}; // kind 0 fire, 1 smoke, 2 the shock wave; a and b: size at the start and the end
function explode(p,col,me,N,wet){const far=last?Math.hypot(...p.map((v,i)=>v-last.eye[i])):0,n=N||[0,0,.35],at=p.map((v,i)=>v+n[i]*3),pow=B.power();
 for(let i=0;i<60;i++){const d=any(),k=N?Math.min(0,dot(d,N)):0,v=rnd(150,25);sparks.push({p:p.slice(),v:d.map((q,j)=>(q-2*k*n[j]+n[j]*.5)*v),t:0,l:rnd(1.5,.4),s:rnd(.30,.10),c:i%4?[3.8,1.35,.25]:col.map(q=>q*3.4)})}
 sparks.push({p:at,v:[0,0,0],t:0,l:.16,s:34,c:[5,3.2,1.7],flash:1},{p:at,v:[0,0,0],t:0,l:.75,s:30,c:[.95,.30,.06],flash:1},{p:at,v:[0,0,0],t:0,l:.4,s:40,c:col.map(q=>q*.45),ring:1});
 puff(2,at.slice(),[0,0,0],0,.36,5,72);
 for(let i=0;i<(wet?7:16);i++){const d=any(),k=Math.min(0,dot(d,n)),u=d.map((q,j)=>q-1.7*k*n[j]);puff(0,at.map((v,j)=>v+u[j]*rnd(3)),u.map((q,j)=>(q+n[j]*.55)*rnd(62,14)),rnd(.05),rnd(1.15,.5),rnd(4.4,2.4),rnd(10,6))}
 if(wet){B.spray(p,[0,0,1],[0,0,34],4,110,38,.12,2.4);B.spray(p,[0,0,1],[0,0,16],5,16,16,3.4,1.8)}
 else{for(let i=0;i<11;i++){const u=any(),k=Math.min(0,dot(u,n));puff(1,at.map((v,j)=>v+(u[j]-2*k*n[j])*rnd(5,1)),u.map((q,j)=>(q-2*k*n[j]+n[j]*.5)*rnd(20,6)),rnd(.32,.08),rnd(4.2,2.2),rnd(5,3),rnd(17,11))}
  B.spray(p,n,[0,0,4],1,26,62,.13,2.4);B.spray(p,n,[0,0,8],1,9,44,.34,2.6);B.spray(p,n,[0,0,0],0,12,24,3.2,2)}
 for(let i=0;i<(wet?3:8)&&chunks.length<30;i++){const u=any(),k=Math.min(0,dot(u,n));chunks.push({p:at.slice(),v:u.map((q,j)=>(q-2*k*n[j]+n[j]*.7)*rnd(78,34)+(j===2?16:0)),t:0,l:rnd(1.3,.7),e:0})}
 marks.push({p:N?p.map((v,i)=>v+N[i]*2.2):at,t:0,s:N&&!wet?rnd(12.5,9.5):0});if(marks.length>8)marks.shift();
 if(!ripple||ripple.t>.12||far<ripple.far)ripple={p:at,t:0,far};
 // the light is there at once, the sound comes at the speed of sound
 const g=1/(1+far/190),echo=clamp(.1+far/700,.1,.5);setTimeout(()=>bang('blast',g,echo),Math.min(700,far/1.125));
 const pw=Math.min(1.2,pow),near=clamp(1-(far-6)/(TUNE.shove-6),0,1)*pw,feel=clamp(1-far/TUNE.feel,0,1)**2*.5*pw;if(last&&!me){S.jolt=Math.max(S.jolt,.95*near,feel);S.kv=S.kv.map((v,i)=>v+(last.eye[i]-p[i])/(far||1)*(11*near+2.5*feel))}}
function burning(dt){let n=0;for(const c of chunks){c.t+=dt;if(c.t>=c.l)continue;c.v=c.v.map((v,i)=>v*Math.exp(-dt*.35)-(i===2?36*dt:0));c.p=c.p.map((v,i)=>v+c.v[i]*dt);for(c.e+=dt;c.e>.038;c.e-=.038){const k=c.t/c.l;puff(k<.45?0:1,c.p.map(v=>v+rnd(.3,-.3)),c.v.map(v=>v*.12),0,k<.45?rnd(.5,.3):rnd(1.3,.7),.75*(1.2-k),k<.45?1.5:2.6)}chunks[n++]=c}chunks.length=n;
 n=0;for(const q of puffs){q.t+=dt;if(q.t>=q.l)continue;if(q.t>0){const e=Math.exp(-dt*(q.k?1.9:3.4));q.v=q.v.map((v,i)=>v*e+(i===2?(q.k?5:15)*dt:0));q.p=q.p.map((v,i)=>v+q.v[i]*dt);q.g+=q.w*dt}puffs[n++]=q}puffs.length=n;
 for(const m of marks)m.t+=dt;if(ripple&&(ripple.t+=dt)>.5)ripple=null;
 const P=new Float32Array(32),L=new Float32Array(32);marks.forEach((m,i)=>{const t=m.t;P.set([...m.p,m.s||1],i*4);L.set([t<4?30*Math.exp(-t*6.5)*(1-Math.exp(-t*90))+2.2*Math.exp(-t*2.2)*(.8+.2*Math.sin(t*47)*Math.sin(t*31)):0,m.s?Math.min(1,t*8)*clamp((60-t)/15,0,1):0,m.s?2.4*Math.exp(-t*.75)*(.85+.15*Math.sin(t*9+i)):0,0],i*4)});burns.blastN=marks.length;burns['blastP[0]']=P;burns['blastB[0]']=L;while(marks.length&&marks[0].t>60)marks.shift()}
const burns={blastN:0,'blastP[0]':new Float32Array(32),'blastB[0]':new Float32Array(32)};
// the shock wave bends the picture for a moment: where it is on the screen, how wide, how much
function wave(VP){if(!ripple||!last)return null;const p=ripple.p,q=[0,1,3].map(i=>VP[i]*p[0]+VP[i+4]*p[1]+VP[i+8]*p[2]+VP[i+12]);if(q[2]<1)return null;const t=ripple.t/.5,r=(1-(1-t)**2.4)*78,up=Math.hypot(VP[1],VP[5],VP[9]);return[q[0]/q[2]*.5+.5,q[1]/q[2]*.5+.5,Math.min(1.6,r*up/q[2]*.5),.034*(1-t)**1.5*Math.min(1,B.power())*Math.min(1,90/(ripple.far+20))]}
const KV=`#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 k;uniform mat4 VP;uniform vec3 right,up,eye;out vec2 q,s;flat out vec4 K;out float F;
void main(){vec2 c=vec2[6](vec2(-1),vec2(1,-1),vec2(1),vec2(-1),vec2(1),vec2(-1,1))[gl_VertexID];K=k;q=c;float n=sin(k.w),m=cos(k.w);s=vec2(c.x*m-c.y*n,c.x*n+c.y*m);vec3 e=eye-a.xyz;float l=length(e);F=k.x>1.5?smoothstep(4.,20.,l):smoothstep(a.w*.35+1.,a.w*1.15+3.,l);
 vec3 p=a.xyz+(right*c.x+up*c.y)*a.w+(k.x>1.5?vec3(0):e/l*min(a.w*.7,l*.4));gl_Position=VP*vec4(p,1);}`;
const KF=`#version 300 es
precision highp float;in vec2 q,s;flat in vec4 K;in float F;uniform vec3 sunD,sunC,skyT,skyH,right,up;uniform highp sampler2D noiseT;out vec4 o;
void main(){float l=length(q);if(l>1.||F<.004)discard;float t=K.y;
 if(K.x>1.5){float r=smoothstep(.74,.985,l)*smoothstep(1.,.985,l);o=vec4(vec3(1.,.72,.45)*r*pow(1.-t,2.)*.30*F,0.);return;}
 float bulge=sqrt(1.-l*l);vec2 z=s*(.17+.06*bulge)/(.6+.4*bulge)+K.z*vec2(7.3,3.1);float a=texture(noiseT,z+vec2(0,t*.07)).g,b=texture(noiseT,z*2.3-vec2(t*.11,0)).r,c=texture(noiseT,z*5.1+.3).g,n=a*.5+b*.32+c*.18;
 float d=smoothstep(1.,.42,l+(n-.5)*1.5+(K.x<.5?t*t*.55:t*.18));
 vec3 N=normalize(right*q.x+up*q.y+cross(right,up)*bulge*.8+(n-.5)*1.2);vec3 lit=sunC*(.10+.40*max(dot(N,sunD),0.))+mix(skyH,skyT,.5+.5*N.z)*.55;
 vec3 dark=vec3(.105,.095,.09)*(.55+.9*n);
 if(K.x>.5){float w=d*pow(1.-t,1.5)*smoothstep(0.,.10,t)*.62*F;vec3 e=vec3(1.,.24,.03)*smoothstep(.5,.72,n)*pow(max(0.,1.-t*5.),2.)*2.;o=vec4((dark*2.1*lit+e)*w,w);return;}
 float h=clamp((1.-t*1.35)*1.25-l*.38+(n-.5)*2.3,0.,1.6);
 vec3 f=vec3(1.,.16,.015)*smoothstep(.10,.55,h)*1.5+vec3(1.,.52,.10)*smoothstep(.45,.95,h)*2.6+vec3(1.,.86,.55)*smoothstep(.9,1.45,h)*4.5;
 float w=d*smoothstep(1.,.62,t)*.93*F;o=vec4((f+dark*lit)*w,w*mix(1.,.55,min(1.,h)));}`;
let cloud=null;
function smoke(gl,T,use,VP,eye,b,air){const l=puffs.filter(q=>q.t>0);if(!l.length)return;if(!cloud){const v=gl.createVertexArray(),u=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,u);gl.bufferData(gl.ARRAY_BUFFER,340*32,gl.DYNAMIC_DRAW);[0,1].forEach(k=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,32,k*16);gl.vertexAttribDivisor(k,1)});cloud={v,u,d:new Float32Array(340*8)}}
 for(const q of l)q.z=(q.p[0]-eye[0])*b.f[0]+(q.p[1]-eye[1])*b.f[1]+(q.p[2]-eye[2])*b.f[2];l.sort((x,y)=>y.z-x.z);l.forEach((q,i)=>{const t=q.t/q.l;cloud.d.set([...q.p,q.a+(q.b-q.a)*(1-(1-t)**(q.k===1?1.8:3.2)),q.k,t,q.q,q.g],i*8)});
 gl.bindVertexArray(cloud.v);gl.bindBuffer(gl.ARRAY_BUFFER,cloud.u);gl.bufferSubData(gl.ARRAY_BUFFER,0,cloud.d,0,l.length*8);use(T.blast,air,{VP,eye,right:b.r,up:b.u});gl.drawArraysInstanced(gl.TRIANGLES,0,6,l.length);gl.bindVertexArray(null)}
function bang(what,g,echo=.2){if(g<.04)return;const m=B.mix();if(!m)return;const {tone,burstOf}=B;
 if(what==='cast'){tone(m,520,95,.55*g,0,.28);tone(m,1500,240,.16*g,0,.22);burstOf(m,'bandpass',2600,420,.9,2.2*g,0,.3,2)}
 else if(what==='hit'){tone(m,660,660,.18*g,.02,.14);tone(m,990,990,.18*g,.13,.3)}
 else{B.play('boom',1.15*g,.78);tone(m,120,21,1.7*g,0,1.1);tone(m,58,30,1.1*g,.03,1.5);burstOf(m,'highpass',3000,1200,.6,5*g*g,0,.07,3);burstOf(m,'lowpass',1700,60,.6,5*g,0,1.3,1);burstOf(m,'bandpass',2400,240,.7,3.4*g,.004,.5,2);burstOf(m,'lowpass',620,70,.5,1.6*g,echo,1.6,.8,rnd(.7,-.7));burstOf(m,'lowpass',380,60,.5,.9*g,echo*2.3,1.9,.7,rnd(.7,-.7));
  for(let i=0;i<16;i++)burstOf(m,'bandpass',rnd(3600,1100),900,5,rnd(1.9,.3)*g,.25+Math.random()*1.5,.045,4,rnd(.9,-.9))}}

// ---- each picture
function tick(dt){if(dt<=0)return;const now=performance.now(),O=B.world;clock+=dt;if(!O)return;for(const r of riders.values())place(r,now,dt);if(!O.started())return;
 gap=Math.max(0,gap-dt);if(wait>0&&(wait-=dt)<=0){wait=0;left=TUNE.burst}const down=!riding();if(wasDown&&!down)shield=TUNE.shield;wasDown=down;if(!down)shield=Math.max(0,shield-dt);fly(dt);let n=0;for(const s of sparks){s.t+=dt;if(s.t>=s.l)continue;const k=Math.exp(-dt*2.2);s.v=s.v.map(v=>v*k);if(!s.ring&&!s.flash)s.v[2]-=34*dt;s.p=s.p.map((v,i)=>v+s.v[i]*dt);sparks[n++]=s}sparks.length=n;burning(dt);
 if(now-sentAt>=TUNE.send&&link){sentAt=now;const W=O.W,c=O.cam,r=v=>+v.toFixed(2),f=!B.active()?2:S.dead||S.down?3:B.fall?1:shield>0?4:0,e=[W.x,W.y,W.h+O.eye];link.send({n:name,k:colour,w:score,s:[Math.round(now),...e.map(r),r(W.vx),r(W.vy),r(W.vz),r(c.yaw),r(c.pitch),r(S.flip+S.roll+S.corner*.8+(B.fall?B.fall.roll:0)),f],c:shots,h:struck})}
 $('dot').classList.toggle('wait',left<=0);$('dot').classList.toggle('back',wait>0);for(let i=0;i<3;i++)$('pips').children[i].classList.toggle('used',i>=left);$('charge').style.transform=`scaleX(${(1-wait/TUNE.wait).toFixed(3)})`;if(clock%1<dt)board()}

// ---- the riders: the same broom, gloves and sleeves as yours, with a hooded, crouching body
let body=null;
function shape(gl){const P=[],N=[],K=[],I=[];const add=(p,k,w)=>{P.push(p);N.push([0,0,0]);K.push([k,w]);return P.length-1};
 const tube=(path,k,n=14,flat=1,w=60)=>{const rows=path.map(([x,y,z,rx,rz],i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=len(d)||1;d=d.map(v=>v/l);let s=[d[1],-d[0],0];const m=Math.hypot(s[0],s[1]);s=m<.05?[1,0,0]:s.map(v=>v/m);if(Math.abs(d[1])>.3||Math.abs(d[2])>.3&&Math.abs(d[0])<.5)s=[1,0,0];let u=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]];const ul=len(u)||1;u=u.map(v=>v/ul);return Array.from({length:n},(_,j)=>{const g=j/n*6.2832,f=1+.05*Math.sin(j*2.3+i*1.7);return add([x+s[0]*Math.cos(g)*rx*f+u[0]*Math.sin(g)*rz*f,y+s[1]*Math.cos(g)*rx*f+u[1]*Math.sin(g)*rz*f,z+s[2]*Math.cos(g)*rx*f+u[2]*Math.sin(g)*rz*f],k,w)})});
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){const a=rows[i][j],b=rows[i][(j+1)%n],c=rows[i+1][j],d=rows[i+1][(j+1)%n];I.push(a,b,c,b,d,c)}for(const [r,e] of [[rows[0],path[0]],[rows[rows.length-1],path[path.length-1]]]){const c=add([e[0],e[1],e[2]],k,w);for(let j=0;j<n;j++)I.push(c,r[j],r[(j+1)%n])}};
 tube([[0,-1.95,-1.02,.34,.26],[0,-1.75,-.95,.50,.38],[0,-1.35,-.84,.50,.40],[0,-.95,-.66,.47,.37],[0,-.62,-.45,.54,.33],[0,-.42,-.30,.40,.24],[0,-.26,-.20,.20,.18]],2,18);               // back and shoulders
 tube([[0,-.62,.08,.04,.04],[0,-.50,.12,.20,.20],[0,-.30,.10,.33,.35],[0,-.08,.05,.36,.39],[0,.12,.02,.34,.37],[0,.24,0,.29,.32]],2,18);                                                              // the hood
 tube([[0,.10,-.06,.22,.26],[0,.24,-.07,.21,.24],[0,.33,-.10,.14,.16],[0,.36,-.12,.03,.03]],1,14);                                                                                                       // a face in its shadow
 for(const s of [-1,1]){tube([[s*.48,-.62,-.42,.17,.18],[s*.62,-.42,-.62,.16,.17],[s*.60,-.1,-.86,.15,.15],[s*.46,.25,-1.02,.13,.13]],2,12);tube([[s*.24,-1.65,-1.10,.26,.24],[s*.40,-1.1,-1.42,.24,.23],[s*.46,-.75,-1.72,.20,.21],[s*.40,-1.25,-2.0,.17,.17],[s*.30,-1.95,-2.12,.13,.13]],2,12);tube([[s*.30,-1.85,-2.12,.12,.13],[s*.29,-2.15,-2.16,.13,.14],[s*.28,-2.42,-2.32,.12,.11],[s*.28,-2.62,-2.46,.05,.05]],1,10)}
 {const a=14,b=12,g=[];for(let i=0;i<=a;i++){g.push([]);for(let j=0;j<=b;j++){const t=i/a,u=j/b*2-1,w=.50+.55*t+.1*Math.sin(t*5);g[i].push(add([u*w,-.48-t*2.45,-.10-.42*t-.30*t*t-.22*u*u*(1-t*.4)+.10*Math.sin(u*7+t*6)*t,],2,Math.round(250-250*Math.min(1,t*1.6))))}}for(let i=0;i<a;i++)for(let j=0;j<b;j++){const p=g[i][j],q=g[i][j+1],r=g[i+1][j],s=g[i+1][j+1];I.push(p,q,r,q,s,r)}}                                 // the cape
 for(let i=0;i<I.length;i+=3){const [a,b,c]=[P[I[i]],P[I[i+1]],P[I[i+2]]],e=b.map((v,j)=>v-a[j]),f=c.map((v,j)=>v-a[j]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];for(let j=0;j<3;j++)N[I[i+j]]=N[I[i+j]].map((v,k)=>v+n[k])}
 const d=new DataView(new ArrayBuffer(P.length*16));P.forEach((p,i)=>{[2,3,3].forEach((o,j)=>d.setUint16(i*16+j*2,clamp((p[j]+o)/9,0,1)*65535,true));const l=len(N[i])||1;N[i].forEach((v,j)=>d.setInt8(i*16+8+j,Math.round(v/l*127)));d.setUint8(i*16+12,K[i][0]);d.setUint8(i*16+13,K[i][1]);d.setUint8(i*16+14,225)});
 const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d.buffer,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);[[0,3,gl.UNSIGNED_SHORT,true,0],[1,3,gl.BYTE,true,8],[2,4,gl.UNSIGNED_BYTE,false,12]].forEach(([k,n,t,norm,o])=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,t,norm,16,o)});gl.bindVertexArray(null);return{v,n:I.length}}
function draw(gl,T,use,VP,eye,b,air,light){last={eye:eye.slice(),b};const started=B.world?.started();body=body||shape(gl);const m=B.mesh(gl),glow=B.glow,w=innerWidth,h=innerHeight;
 for(const r of riders.values()){if(!r.p)continue;const far=Math.hypot(...r.p.map((v,i)=>v-eye[i])),[y,p,q]=r.a,c=Math.cos,s=Math.sin,F=[c(y)*c(p),s(y)*c(p),s(p)],R0=[s(y),-c(y),0],U0=[-c(y)*s(p),-s(y)*s(p),c(p)],R=R0.map((v,i)=>v*c(q)+U0[i]*s(q)),U=U0.map((v,i)=>v*c(q)-R0[i]*s(q)),rig=new Float32Array([...R,...F,...U]),sp=len(r.v),hot=clamp((sp-224)/26,0,1),up=r.f===0||r.f===4||r.f===2;
  if(!r.lost&&r.f!==3&&far>2.5){use(T.broom,air,light,{VP,eye,heat:hot,org:r.p,rig,bod:rig,lean:[0,0,0],push:[0,0,0],sway:[clock*(6+sp*.2),Math.min(1.7,.3+sp/110),0,0]});if(up){gl.bindVertexArray(m.vao);if(far<700)gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}use(T.broom,{sway:[clock*(6+sp*.12),Math.min(3.2,.5+sp/70),0,0]});gl.bindVertexArray(body.v);gl.drawElements(gl.TRIANGLES,body.n,gl.UNSIGNED_SHORT,0);
   // a small light under the broom, so that you can find each other in the dark, and a tail of it
   const at=r.p.map((v,i)=>v-F[i]*2.9-U[i]*1.5);if(up){glow(at,.6+far*.0022,r.col.map(v=>v*3.2),.9);if(hot>0){const tip=r.p.map((v,i)=>v+F[i]*4.6-U[i]*1.2);glow(tip,3.4,[2.6,.8,.16],hot);glow(tip,1.1,[5,2.8,1.2],hot);for(let i=0;i<9;i++){const g=i*.698+clock*9,o=[R,U].reduce((a,v,j)=>a.map((x,k)=>x+v[k]*(j?s(g):c(g))*2.1),[0,0,0]);glow(tip.map((v,k)=>v-F[k]*(2+Math.random()*2)+o[k]*.6),.22,[3,.9,.15],hot*.7,F.map((v,k)=>-v*rnd(9,4)+o[k]))}}}
   if(r.f===4)glow(r.p.map((v,i)=>v-U[i]*.8),4.4,r.col,.28+.12*s(clock*7),[0,0,0],1)}
  const tr=r.trail;for(let i=1;i<tr.length;i++){const k=1-(clock-tr[i].t)/1.5;if(k<=0)continue;const z=tr[i].hot,cc=r.col.map((v,j)=>(v*(1-z)+[1.8,.55,.08][j]*z)*(1+z));glow(tr[i-1].p.map((v,j)=>v-(j===2?1.4:0)),(.13+far*.0011)*(1+z*2.2)*(.4+.6*k),cc,.62*k*k,tr[i].p.map((v,j)=>v-tr[i-1].p[j]))}
  mark(r,VP,far,w,h,started)}
 for(const q of bolts){const l=len(q.v),d=q.v.map(v=>v/l),f=Math.hypot(...q.p.map((v,i)=>v-eye[i])),z=.85+f*.003;glow(q.p,z,[6,3.4,1.5],1);glow(q.p,z*3.2,q.col.map((v,i)=>v*1.1+[.7,.25,.04][i]),.6);glow(q.p,z*.6,[3.4,1.2,.25],.9,d.map(v=>-v*Math.min(60,l*q.t)));for(let i=0;i<4;i++)sparkle(q.p,d)}
 for(const q of sparks){const k=1-q.t/q.l;if(q.beam)glow(q.p,q.s*(.35+.65*k),q.c,k*k,q.beam);else if(q.ring)glow(q.p,q.s*(1-k*k),q.c,k,[0,0,0],1);else if(q.flash)glow(q.p,q.s*(.45+.55*(1-k)),q.c,k*k);else glow(q.p,q.s,q.c,k,q.v.map(v=>-v*.03))}}
function sparkle(p,d){if(Math.random()<.35&&sparks.length<420)sparks.push({p:p.slice(),v:[rnd(9,-9)-d[0]*20,rnd(9,-9)-d[1]*20,rnd(9,-9)-d[2]*20],t:0,l:rnd(.5,.2),s:rnd(.2,.08),c:[3,1.1,.25]})}
// name and distance over each rider; at the edge of the picture when they are outside it
function mark(r,VP,far,w,h,on){let e=r.label;if(!e){e=r.label=document.createElement('div');e.className='rider';e.append(document.createElement('b'),document.createElement('span'));document.body.append(e)}
 const p=[r.p[0],r.p[1],r.p[2]+2.2],q=[0,1,3].map(i=>VP[i]*p[0]+VP[i+4]*p[1]+VP[i+8]*p[2]+VP[i+12]);let x=q[0]/Math.abs(q[2]||1e-3),y=q[1]/Math.abs(q[2]||1e-3),out=q[2]<0||Math.abs(x)>.96||Math.abs(y)>.92;if(out){const m=Math.max(Math.abs(x)/.95,Math.abs(y)/.88,1e-3);x/=m;y/=m}
 e.hidden=!on||r.lost;e.classList.toggle('out',out);e.style.color=css(r.col);e.style.transform=`translate(${((x*.5+.5)*w).toFixed(1)}px,${((.5-y*.5)*h).toFixed(1)}px) translate(-50%,${out?'-50%':'-100%'})`;const a=r.name+(r.f===1?' is falling':r.f===3?' is down':'');if(e.firstChild.textContent!==a)e.firstChild.textContent=a;const t=Math.round(far*.3048)+' m';if(e.lastChild.textContent!==t)e.lastChild.textContent=t}

addEventListener('mousedown',e=>{if(e.button===0&&document.pointerLockElement)fire()});
$('name').value=name;$('name').addEventListener('input',()=>{name=clean($('name').value);try{localStorage.setItem('broomduel-name',name)}catch{}});$('name').addEventListener('keydown',e=>{if(e.key==='Enter')$('enter').click()});
colour=Math.floor(Math.random()*COLOURS.length);
// two riders with the same colour: the one whose name in the link sorts last takes a free one
setInterval(()=>{const used=[...riders.values()];if(used.some(r=>r.col===COLOURS[colour]&&r.id<mine)){const i=COLOURS.findIndex(c=>!used.some(r=>r.col===c));if(i>=0){colour=i;board()}}},700);
window.Duel={probe:(p,d)=>{const t=stone(p,p.map((v,i)=>v+d[i]*300));return t===null?0:t*300},smoke,wave,burns,explode,shaders:prog=>({blast:prog(KV,KF)}),tick,draw,fire,TUNE,riders,bolts,get me(){return{mine,score,shield,wait,left,colour,status}},set shield(v){shield=v}};board();connect();
}
