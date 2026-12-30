// Two Bludgers: iron balls that hunt whoever is on a broom. One rider's page flies them (the one whose name in the link sorts first) and tells the others where they are; everybody decides for themselves whether they were hit.
window.Bludgers=(()=>{
const TUNE={many:2,size:.62,speed:178,   // feet; ft/s: a little faster than level flight, slower than a good dive, so that you can outrun one but not idle
 turn:105,lunge:[115,62],                // how hard it can turn, ft/s2; nearer than the first number it throws itself at you and hardly turns, so a sharp turn at the last moment shakes it off
 reach:3,calm:12,hunt:[9,15],rest:[8,14],pause:[4,10], // how near is a hit; seconds of peace at the start; how long it keeps after one rider; how long it sulks after a hit; and rests after a hunt
 blast:75,push:210};                     // a Bombarda this near throws it away, at most this fast
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),rnd=(a=1,b=0)=>b+(a-b)*Math.random(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=a=>Array.isArray(a)&&a.length>=6&&a.slice(0,6).every(v=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<1e6);
let balls=[],clock=0,flown=0,beat=0,heard=0;
const fresh=i=>({p:[-250+i*260,-40-i*180,330+i*40],v:[0,0,0],aim:null,hold:0,rest:TUNE.calm+i*5,spin:rnd(6),near:999,name:'Bludger',col:[1,.16,.08],f:0,lost:true,label:null,trail:[],q:null});
const host=E=>!E.mine||![...E.riders.values()].some(r=>!r.lost&&r.id<E.mine);
// where the riders are who may be hunted
const prey=E=>{const l=[];if(E.riding&&E.shield<=0&&flown>TUNE.calm)l.push({id:E.mine,p:E.eye,v:E.v});for(const r of E.riders.values())if(r.p&&!r.lost&&r.f===0&&performance.now()-r.born>TUNE.calm*1000)l.push({id:r.id,p:r.p,v:r.v});return l};
const mid=p=>[p[0],p[1],p[2]-.9];
function bounce(b,N,k){const n=dot(b.v,N);b.v=b.v.map((v,i)=>(v-2*n*N[i])*k)}
function clang(b,E,hard){const d=E.eye?Math.hypot(...b.p.map((v,i)=>v-E.eye[i])):999,g=hard/(1+d/60);if(g<.05)return;const m=Broom.mix();if(!m)return;for(const [f,a,t] of [[212,.5,.9],[347,.34,.7],[561,.22,.45],[933,.12,.25]])Broom.tone(m,f*1.02,f,a*g,0,t);Broom.burstOf(m,'bandpass',900,300,1,2.2*g,0,.14,2)}
function lead(b,dt,E,i){const all=prey(E);b.rest=Math.max(0,b.rest-dt);b.hold-=dt;let t=all.find(q=>q.id===b.aim);
 if(t&&b.hold<=0){b.aim=null;t=null;b.rest=rnd(TUNE.pause[1],TUNE.pause[0])}
 if(!t){b.aim=null;if(b.rest<=0&&all.length){const other=balls[1-i]?.aim,free=all.length>1?all.filter(q=>q.id!==other):all;free.sort((x,y)=>Math.hypot(...x.p.map((v,k)=>v-b.p[k]))-Math.hypot(...y.p.map((v,k)=>v-b.p[k])));t=free[Math.random()<.6?0:Math.floor(Math.random()*free.length)];b.aim=t.id;b.hold=rnd(TUNE.hunt[1],TUNE.hunt[0])}}
 let to,go=TUNE.speed,near=false;if(t){const d=Math.hypot(...t.p.map((v,k)=>v-b.p[k])),s=Math.min(.7,d/go);near=d<TUNE.lunge[0]&&dot(b.v,t.p.map((v,k)=>v-b.p[k]))>0;to=mid(t.p).map((v,k)=>v+t.v[k]*s-b.p[k]);if(d>700)go*=1.35}
 else{const g=clock*.32+i*3.1;to=[Math.cos(g)*430-120-b.p[0],Math.sin(g)*430-150-b.p[1],260+70*Math.sin(g*1.7+i)-b.p[2]];go=105}
 const l=len(to)||1;let want=to.map(v=>v/l*go);const ahead=E.stone(b.p,b.p.map((v,k)=>v+b.v[k]*.55));if(ahead.t!==null&&ahead.face&&(!t||l>60))want=want.map((v,k)=>v+ahead.face[k]*go*1.6*(1-ahead.t));
 const dv=want.map((v,k)=>v-b.v[k]),a=len(dv),most=(near?TUNE.lunge[1]:TUNE.turn*(t?1:.6))*dt;b.v=b.v.map((v,k)=>v+dv[k]*Math.min(1,most/(a||1)));
 let q=b.p.map((v,k)=>v+b.v[k]*dt);const hit=E.stone(b.p,q);if(hit.t!==null&&hit.face){q=b.p.map((v,k)=>v+(q[k]-v)*hit.t+hit.face[k]*(TUNE.size+.2));const hard=Math.abs(dot(b.v,hit.face));bounce(b,hit.face,.72);if(hard>25){clang(b,E,.7);E.chips(q,hit.face)}}b.p=q;
 for(const r of E.riders.values())if(r.p&&r.f===0&&!r.lost&&Math.hypot(...mid(r.p).map((v,k)=>v-b.p[k]))<TUNE.reach+1&&b.rest<=0)sulk(b)}
function sulk(b){b.v=b.v.map((v,i)=>-v*.35+rnd(30,-30)+(i===2?45:0));b.aim=null;b.rest=rnd(TUNE.rest[1],TUNE.rest[0])}
function follow(b,dt){const q=b.q;if(!q)return;const s=Math.min(.4,(performance.now()-q.at)/1000),to=q.p.map((v,k)=>v+q.v[k]*s),d=Math.hypot(...to.map((v,k)=>v-b.p[k]));if(d>90){b.p=to;b.v=q.v.slice();return}const k=1-Math.exp(-dt*9);b.v=b.v.map((v,i)=>v+(q.v[i]-v)*k);b.p=b.p.map((v,i)=>v+b.v[i]*dt+(to[i]-v)*k)}
function tick(dt,E){clock+=dt;if(E.riding)flown+=dt;while(balls.length<TUNE.many)balls.push(fresh(balls.length));const boss=host(E),me=E.eye;
 balls.forEach((b,i)=>{const was=b.p.slice();b.spin+=dt*(2+len(b.v)*.05);if(boss||performance.now()-heard>3000)lead(b,dt,E,i);else follow(b,dt);
  b.trail.push(b.p.slice());if(b.trail.length>14)b.trail.shift();b.lost=true;if(!me)return;
  const c=mid(me),d=b.p.map((v,k)=>v-c[k]),far=len(d);b.lost=!(b.aim===E.mine&&E.riding&&far<460);
  // was I hit? the way it came, seen from me
  if(E.riding&&E.shield<=0&&E.last){const a=was.map((v,k)=>v-mid(E.last)[k]),w=d.map((v,k)=>v-a[k]),t=clamp(-dot(a,w)/(dot(w,w)||1),0,1);if(len(a.map((v,k)=>v+w[k]*t))<TUNE.reach&&len(b.v)>30){const l=len(b.v),n=b.v.map(v=>v/l);clang(b,E,1.3);Broom.play('crash0',.9);if(Broom.knock(n)){E.tell('A Bludger knocked you off the broom');sulk(b);E.hurt()}}}
  if(far<34&&b.near<far&&!b.past){b.past=true;const r=[Math.sin(E.yaw),-Math.cos(E.yaw),0];Broom.world.whoosh(1.5,clamp(dot(d,r)/12,-1,1));Broom.S.jolt=Math.max(Broom.S.jolt,.35*Math.min(1,Broom.power()))}if(far>60)b.past=false;b.near=far});
 if(me&&(beat-=dt)<=0){beat=.30;const m=Broom.mix();if(m)for(const b of balls){const d=b.p.map((v,k)=>v-me[k]),l=len(d),g=(b.aim===E.mine?1.5:.8)*Math.max(0,1-l/300)**2;if(g<.02)continue;const pan=clamp((d[0]*Math.sin(E.yaw)-d[1]*Math.cos(E.yaw))/(l+8),-1,1);Broom.burstOf(m,'bandpass',150+900*g,110+300*g,2.2,2.6*g,0,.36,.8,pan);Broom.tone(m,74+30*g,60,.22*g,0,.34)}}
 E.last=me?me.slice():null;state=boss?balls.map(b=>[...b.p,...b.v].map(v=>+v.toFixed(1)).concat(b.aim??'')):null}
let state=null;
// what the one who flies them says
function hear(id,a,E){if(!Array.isArray(a)||host(E)||[...E.riders.values()].some(r=>!r.lost&&r.id<id))return;const now=performance.now();heard=now;a.slice(0,TUNE.many).forEach((s,i)=>{if(!num(s))return;const b=balls[i]=balls[i]||fresh(i),v=s.slice(3,6);if(b.q&&len(v.map((x,k)=>x-b.q.v[k]))>140)clang(b,E,.7);b.q={p:s.slice(0,3),v,at:now};b.aim=typeof s[6]==='string'?s[6]:null;b.rest=0})}
// a Bombarda throws them away
function blast(p){for(const b of balls){const d=b.p.map((v,k)=>v-p[k]),l=len(d);if(l>TUNE.blast)continue;const k=(1-l/TUNE.blast)**.7;b.v=b.v.map((v,i)=>v*(1-k)+d[i]/(l||1)*TUNE.push*k+(i===2?35*k:0));if(b.q)b.q.v=b.v.slice();b.aim=null;b.rest=2+4*k}}
// how far along the way from a to b a spell meets one
function meets(a,b){let best=null;for(const q of balls){const s=a.map((v,k)=>v-q.p[k]),w=b.map((v,k)=>v-a[k]),t=clamp(-dot(s,w)/(dot(w,w)||1),0,1);if(len(s.map((v,k)=>v+w[k]*t))<3.2&&(best===null||t<best))best=t}return best}
const V=`#version 300 es
uniform mat4 VP;uniform vec3 eye,org;uniform float size;out vec2 q;out vec3 Q;flat out mat3 M;void main(){vec2 c=vec2[6](vec2(-1),vec2(1,-1),vec2(1),vec2(-1),vec2(1),vec2(-1,1))[gl_VertexID];q=c;vec3 z=normalize(eye-org),x=normalize(cross(vec3(0,0,1),z)+1e-5),y=cross(z,x);M=mat3(x,y,z);Q=org+(x*c.x+y*c.y)*size;gl_Position=VP*vec4(Q,1);}`;
const F=`#version 300 es
precision highp float;in vec2 q;in vec3 Q;flat in mat3 M;uniform vec3 sunD,sunC,skyT,skyH,eye,org;uniform float size,turn,angry;uniform highp sampler2DShadow shF;uniform mat4 SF;out vec4 o;
float h(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}float v(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float height(vec3 p){float d=v(p*3.1)*.55+v(p*8.)*.22+v(p*31.)*.05;for(int i=0;i<3;i++){float e=abs(p[i]);d+=.30*smoothstep(.135,.105,e);}return d;}
void main(){float r=dot(q,q);if(r>1.)discard;vec3 n=M*vec3(q,sqrt(1.-r)),V=normalize(eye-Q);float a=turn,b=turn*.61;mat3 R=mat3(cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1)*mat3(1,0,0,0,cos(b),sin(b),0,-sin(b),cos(b));vec3 p=n*R;
 float t=height(p),e=.012;vec3 g=vec3(height(p+vec3(e,0,0)),height(p+vec3(0,e,0)),height(p+vec3(0,0,e)))-t;g=R*(g-p*dot(g,p));vec3 m=normalize(n-g*7.);
 float band=0.;for(int i=0;i<3;i++)band=max(band,smoothstep(.135,.105,abs(p[i])));float seam=0.;for(int i=0;i<3;i++){float s=abs(p[i]);seam=max(seam,smoothstep(.022,.0,abs(s-.15)));}
 float rust=smoothstep(.5,.75,v(p*5.+9.));vec3 c=mix(vec3(.035,.034,.037),vec3(.085,.040,.020),rust*(1.-band*.7));c=mix(c,vec3(.075,.072,.075),band*.6);
 vec3 s=(SF*vec4(org,1)).xyz;float lit=any(greaterThan(abs(s-.5),vec3(.495)))?1.:texture(shF,s),d=max(dot(m,sunD),0.)*lit,nv=max(dot(m,V),0.);vec3 f=reflect(-V,m),env=mix(skyH*.45,skyT*1.1,smoothstep(-.3,.6,f.z));
 float sp=pow(max(dot(m,normalize(sunD+V)),0.),46.)*2.2;o=vec4(c*(sunC*d+skyT*.7+skyH*.3)*1.3+env*(.20+.5*pow(1.-nv,4.))*(1.-.6*rust)+sunC*sp*lit*.35*(1.-.7*rust)+vec3(3.4,.42,.05)*seam*angry*(.6+.4*v(p*6.+turn)),1);}`;
function draw(gl,T,use,sets,E,mark){if(!balls.length)return;gl.bindVertexArray(null);gl.disable(gl.CULL_FACE);for(const b of balls){const far=Math.hypot(...b.p.map((v,k)=>v-E.eye[k])),hot=b.aim!=null&&b.aim!==''||b.aim===E.mine?1:.25;use(T.ball,...sets,{org:b.p,size:TUNE.size*(1+far*.0022),turn:b.spin,angry:hot});gl.drawArrays(gl.TRIANGLES,0,6);
  const sp=len(b.v);for(let i=2;i<b.trail.length;i++){const k=i/b.trail.length,a=b.trail[i-1],c=b.trail[i];Broom.glow(a,(.16+far*.0008)*k,[1.5,.20,.04],.55*k*k*hot*Math.min(1,sp/90),c.map((v,j)=>v-a[j]))}mark(b,far)}}
return{TUNE,tick,hear,blast,meets,draw,shaders:prog=>({ball:prog(V,F)}),get state(){return state},get balls(){return balls},set flown(v){flown=v},host}})();
