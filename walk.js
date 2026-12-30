{
const $=i=>document.getElementById(i),cv=$('cv'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let store={};try{store=JSON.parse(localStorage.getItem('broomduel')||'{}')}catch{}
const keep=()=>{try{localStorage.setItem('broomduel',JSON.stringify(store))}catch{}};
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
const fail=t=>{$('title').classList.remove('off');$('wait').hidden=false;$('go').hidden=true;$('loadT').textContent=t;$('loadP').hidden=true};
// ---- times of day. Angles in degrees, sun: where it stands (0 east, 90 north); fog: haze, mist on the lake, height of the mist, how strongly it covers
const MOODS=[
 {name:'Golden evening',az:-128,el:15,sunC:[5.6,3.45,1.85],skyT:[.20,.33,.58],skyH:[.92,.68,.50],skyG:[1.5,.62,.20],fogC:[.66,.52,.44],fog:[.00011,.0008,46,1],cloud:.45,stars:0,win:.34,lamp:.75,expo:.60,rays:1.,sat:1.06,grade:[1.02,1.,.97]},
 {name:'Misty morning',az:-22,el:13,sunC:[4.0,2.85,1.9],skyT:[.34,.46,.62],skyH:[.86,.80,.74],skyG:[.95,.62,.36],fogC:[.70,.70,.70],fog:[.00034,.0036,66,1],cloud:.35,stars:0,win:.16,lamp:.45,expo:.62,rays:1.7,sat:.92,grade:[1.,1.,1.01]},
 {name:'Storm coming',az:-75,el:32,sunC:[1.25,1.2,1.15],skyT:[.17,.20,.24],skyH:[.42,.45,.47],skyG:[.12,.12,.10],fogC:[.33,.36,.38],fog:[.00055,.0014,90,1],cloud:1.,stars:0,win:.42,lamp:.8,expo:.86,rays:.4,sat:.78,grade:[.98,1.,1.03]},
 {name:'Moonlit night',az:-65,el:36,sunC:[.34,.46,.80],skyT:[.017,.031,.080],skyH:[.052,.084,.165],skyG:[.03,.05,.10],fogC:[.030,.048,.095],fog:[.00030,.0016,60,1],cloud:.3,stars:1,win:.55,lamp:1.05,expo:1.55,rays:.7,sat:1.,grade:[.96,.99,1.08],moon:1},
 {name:'Snow',az:-140,el:20,sunC:[1.9,1.6,1.4],skyT:[.30,.36,.45],skyH:[.62,.64,.70],skyG:[.35,.24,.16],fogC:[.56,.59,.65],fog:[.00080,.0016,80,1],cloud:.85,stars:0,win:.5,lamp:.9,expo:.70,rays:.6,sat:.88,grade:[1.,1.,1.03],snow:1}];
// scale, samples per pixel, corner shading, light through the air, mirror in the lake, grass (blades on a side), shadow taps, distance of the detailed models, finest pixel ratio
const TIERS=[{s:.5,ms:0,ao:0,ray:0,mir:0,gr:0,taps:3,lod:.4,px:1},{s:.75,ms:0,ao:1,ray:0,mir:0,gr:0,taps:4,lod:.6,px:1},{s:.9,ms:2,ao:1,ray:1,mir:0,gr:110,taps:6,lod:.8,px:1},{s:1,ms:4,ao:1,ray:1,mir:1,gr:190,taps:9,lod:1,px:1.5}];
const PLACES=[['Viaduct',[-37,-290,9],1.32],['Transfiguration courtyard',[-140,120,8],.9],['Clocktower courtyard',[-505,-270,53],.35],['Quad courtyard',[-236,-215,9],-.6],['Rickety bridge',[-765,-251,50],0],['Suspension bridge',[-193,-120,12],1.57],['Great Hall courtyard',[-60,-380,6],3.75],['Greenhouses',[0,272,8],-1.57],['Gate Block passage',[-296.5,-12,4],-1.57],['Boathouse',[304,-450,-174],2.75],['Hill above the castle',[-470,60,140],-.75]];
const VIEWS=[['Over the lake',[520,-640,-60],2.35,.02]];
const START=[430+80*(Math.random()-.5),-560+80*(Math.random()-.5),60+30*Math.random(),2.45,-.06,true];
store.mood=3;store.bare=true;store.q='auto';let C,models=[],lamps,mood=MOODS[store.mood]??MOODS[0],tier=2,auto=true,started=false,ready=false,fade=0,fadeTo=1,time=20,FMT;
// ---- small matrix kit, column by column
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const basis=(yaw,pitch)=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);return{f:[cy*cp,sy*cp,sp],r:[sy,-cy,0],u:[-cy*sp,-sy*sp,cp]}};
const viewM=(e,{f,r,u})=>new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*e[0]+r[1]*e[1]+r[2]*e[2]),-(u[0]*e[0]+u[1]*e[1]+u[2]*e[2]),f[0]*e[0]+f[1]*e[1]+f[2]*e[2],1]);
const persp=(t,a,n,f)=>new Float32Array([1/(t*a),0,0,0,0,1/t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);
function inv(m){const a=[];for(let r=0;r<4;r++)a.push([m[r],m[4+r],m[8+r],m[12+r],+(r===0),+(r===1),+(r===2),+(r===3)]);for(let c=0;c<4;c++){let p=c;for(let r=c;r<4;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;[a[c],a[p]]=[a[p],a[c]];const d=a[c][c];a[c]=a[c].map(v=>v/d);for(let r=0;r<4;r++)if(r!==c){const k=a[r][c];a[r]=a[r].map((v,i)=>v-k*a[c][i])}}const o=new Float32Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r][4+c];return o}
// ---- programs and targets
const UNIT={texT:0,noiseT:1,volT:2,shN:3,shF:4,srcT:5,depT:6,airT:7,bloomT:8,mirT:9,gndT:10};
function prog(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);p[t]=h}gl.linkProgram(p);return{p,v,f}}
function finish(o){const p=o.p;if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error((gl.getShaderInfoLog(p[gl.VERTEX_SHADER])||'')+(gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER])||'')+gl.getProgramInfoLog(p));o.u={};gl.useProgram(p);for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const a=gl.getActiveUniform(p,i),l=gl.getUniformLocation(p,a.name);o.u[a.name]=[l,a.type];if(a.name in UNIT)gl.uniform1i(l,UNIT[a.name])}return o}
function use(o,...sets){gl.useProgram(o.p);for(const s of sets)for(const k in s)put(o,k,s[k])}
function put(o,k,v){const q=o.u[k];if(!q)return;const [l,t]=q;if(t===gl.FLOAT)gl.uniform1f(l,v);else if(t===gl.INT)gl.uniform1i(l,v);else if(t===gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(l,v);else if(t===gl.FLOAT_VEC4)gl.uniform4fv(l,v);else if(t===gl.FLOAT_MAT3)gl.uniformMatrix3fv(l,false,v);else if(t===gl.FLOAT_MAT4)gl.uniformMatrix4fv(l,false,v)}
const par=(t,min,mag,wrap)=>{gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(t,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(t,gl.TEXTURE_WRAP_T,wrap)};
const unit=(n,t,type=gl.TEXTURE_2D)=>{gl.activeTexture(gl.TEXTURE0+UNIT[n]);gl.bindTexture(type,t)};
function tex2(w,h,int,fmt,type,filter=gl.LINEAR){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,int,w,h);par(gl.TEXTURE_2D,filter,filter,gl.CLAMP_TO_EDGE);return t}
function fbo(col,dep){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(col)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,col,0);if(dep)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dep,0);return f}
let R=null,sh={},T={};
function targets(w,h,q){
 const key=[w,h,q.ms,q.mir].join();if(R?.key===key)return;if(R){for(const t of R.tx)gl.deleteTexture(t);for(const f of R.fb)gl.deleteFramebuffer(f);for(const b of R.rb)gl.deleteRenderbuffer(b)}
 R={key,w,h,tx:[],fb:[],rb:[]};const tx=t=>(R.tx.push(t),t),fb=f=>(R.fb.push(f),f);const col=(w,h)=>tx(tex2(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT));
 R.col=col(w,h);R.dep=tx(tex2(w,h,gl.DEPTH_COMPONENT24,0,0,gl.NEAREST));R.flat=fb(fbo(R.col,R.dep));R.ms=null;
 if(q.ms){R.ms=fb(gl.createFramebuffer());gl.bindFramebuffer(gl.FRAMEBUFFER,R.ms);const n=Math.min(q.ms,gl.getParameter(gl.MAX_SAMPLES));for(const [f,a] of [[gl.RGBA16F,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){const b=gl.createRenderbuffer();R.rb.push(b);gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,f,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,b)}}
 const hw=Math.max(1,w>>1),hh=Math.max(1,h>>1);R.hw=hw;R.hh=hh;R.air=col(hw,hh);R.airF=fb(fbo(R.air));R.air2=col(hw,hh);R.air2F=fb(fbo(R.air2));R.bl=[];for(let i=0,a=hw,b=hh;i<5;i++){a=Math.max(1,a>>1);b=Math.max(1,b>>1);const t=col(a,b);R.bl.push({t,f:fb(fbo(t)),w:a,h:b})}
 if(q.mir){R.mir=col(hw,hh);const d=tx(tex2(hw,hh,gl.DEPTH_COMPONENT24,0,0,gl.NEAREST));R.mirF=fb(fbo(R.mir,d))}
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('target')}
function paint(o,f,w,h,...s){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h);use(o,...s);gl.drawArrays(gl.TRIANGLES,0,3)}
// ---- light and shadow
const SIZE_F=4096,SIZE_N=2048;let sun=[0,0,1],nearAt=null,SN,SNm,SF,air={};
function shadowBox(c,rad,size){let e=basis(Math.atan2(sun[1],sun[0])+Math.PI,-Math.asin(sun[2]));const cx=c[0]*e.r[0]+c[1]*e.r[1]+c[2]*e.r[2],cy=c[0]*e.u[0]+c[1]*e.u[1]+c[2]*e.u[2],cz=c[0]*e.f[0]+c[1]*e.f[1]+c[2]*e.f[2],s=2*rad/size,sx=Math.round(cx/s)*s,sy=Math.round(cy/s)*s,far=1500;
 const m=new Float32Array([e.r[0]/rad,e.u[0]/rad,e.f[0]/far,0,e.r[1]/rad,e.u[1]/rad,e.f[1]/far,0,e.r[2]/rad,e.u[2]/rad,e.f[2]/far,0,-sx/rad,-sy/rad,-cz/far,1]);return m}
const HALF=new Float32Array([.5,0,0,0,0,.5,0,0,0,0,.5,0,.5,.5,.5,1]);
function castShadow(which,m,size,lvl){gl.bindFramebuffer(gl.FRAMEBUFFER,sh[which+'f']);gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);use(T.shadow,{VP:m});const pl=planes(m);
 for(const q of models){if(q.key==='terrain'&&which==='N')continue;let on=false;for(const b of q.blocks){if(!seen(pl,b[0],b[1]))continue;if(!on){gl.bindVertexArray(q.vao);put(T.shadow,'lo',q.lo);put(T.shadow,'ex',q.ex);on=true}const L=b[2][lvl];gl.drawElements(gl.TRIANGLES,L[3],gl.UNSIGNED_INT,L[2]*4)}}gl.disable(gl.POLYGON_OFFSET_FILL)}
function setMood(m,now){const go=()=>{mood=m;const a=m.az*Math.PI/180,e=m.el*Math.PI/180;sun=[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)];air={sunD:sun,sunC:m.sunC,skyT:m.skyT,skyH:m.skyH,skyG:m.skyG,fogC:m.fogC,fogP:m.fog,cloud:m.cloud,stars:m.stars,windowK:m.win,lampK:m.lamp,snow:m.snow||0,moon:m.moon||0};const f=shadowBox([-280,0,40],760,SIZE_F);castShadow('F',f,SIZE_F,1);SF=mul(HALF,f);nearAt=null;fadeTo=1;
  document.querySelectorAll('#moods button').forEach((b,i)=>b.setAttribute('aria-pressed',MOODS[i]===m));store.mood=MOODS.indexOf(m);keep()};if(now||calm)go();else{fadeTo=0;setTimeout(go,280)}}
// ---- what the camera sees
const planes=m=>{const r=i=>[m[i],m[4+i],m[8+i],m[12+i]],w=r(3),o=[];for(let i=0;i<3;i++){const a=r(i);o.push(w.map((v,k)=>v+a[k]),w.map((v,k)=>v-a[k]))}return o};
const seen=(pl,a,b)=>{for(const p of pl)if(p[0]*(p[0]>0?b[0]:a[0])+p[1]*(p[1]>0?b[1]:a[1])+p[2]*(p[2]>0?b[2]:a[2])+p[3]<0)return false;return true};
const gap=(e,a,b)=>{let s=0;for(let i=0;i<3;i++){const d=Math.max(a[i]-e[i],0,e[i]-b[i]);s+=d*d}return Math.sqrt(s)};
let drawn=0;
function castle(o,VP,eye,k,clip){const pl=planes(VP),list=[];for(const q of models)for(const b of q.blocks){if(b[1][2]<clip||!seen(pl,b[0],b[1]))continue;const d=gap(eye,b[0],b[1]);list.push([d,q,b[2][k<0?2:d<130*k?0:d<520*k?1:2]])}
 list.sort((a,b)=>a[0]-b[0]);let was=null;for(const [,q,L] of list){if(q!==was){was=q;gl.bindVertexArray(q.vao);put(o,'lo',q.lo);put(o,'ex',q.ex)}gl.drawElements(gl.TRIANGLES,L[3],gl.UNSIGNED_INT,L[2]*4);drawn+=L[3]/3}}
const cam={x:0,y:0,z:0,yaw:0,pitch:0,roll:0};const FOV=Math.tan(33*Math.PI/180);let empty;
// without textures there are no lit windows and no torches either; the sun, moon and sky stay
function render(){picture(store.bare?{...air,lampK:0,windowK:-1}:air,mood)}
function picture(air,mood){
 const q=TIERS[tier],D=Math.min(devicePixelRatio||1,q.px)*q.s,W=Math.max(2,Math.round(cv.clientWidth*D)),H=Math.max(2,Math.round(cv.clientHeight*D));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}targets(W,H,q);drawn=0;
 const asp=W/H,t=(asp<1?FOV*1.15:FOV)*Broom.S.zoom,{eye,b}=Broom.view([cam.x,cam.y,cam.z],basis(cam.yaw,cam.pitch)),V=viewM(eye,b),VP=mul(persp(t,asp,.35,16000),V),ray=[t*asp,t],view=new Float32Array([...b.r,...b.u,...b.f]),lv=C.lake;
 if(!nearAt||Math.hypot(nearAt[0]-eye[0],nearAt[1]-eye[1],nearAt[2]-eye[2])>24){nearAt=eye.slice();const c=eye.map((v,i)=>v+b.f[i]*0),m=shadowBox(c,120,SIZE_N);castShadow('N',m,SIZE_N,1);SNm=m;SN=mul(HALF,m)}
 const folk=window.People?.near(eye)||[];if(folk.length){       // people move, so their shadows go into a copy of the near shadow map
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sh.Nf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,sh.Df);gl.blitFramebuffer(0,0,SIZE_N,SIZE_N,0,0,SIZE_N,SIZE_N,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,sh.Df);gl.viewport(0,0,SIZE_N,SIZE_N);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);People.cast(folk,SNm);gl.disable(gl.POLYGON_OFFSET_FILL)}
 for(const [n,x] of [['noiseT',T.noise],['shN',folk.length?sh.D:sh.N],['shF',sh.F],['gndT',T.gnd]])unit(n,x);unit('texT',T.arr,gl.TEXTURE_2D_ARRAY);unit('volT',T.vol,gl.TEXTURE_3D);
 const light={volLo:C.light.lo,volN:C.light.n,SN,SF,shOn:1,time,bare:store.bare?1:0},all={VP,eye,level:lv};gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);
 const mir=q.mir&&eye[2]>lv&&(b.f[2]<.45);
 if(mir){const M=new Float32Array([1,0,0,0,0,1,0,0,0,0,-1,0,0,0,2*lv,1]),mv=mul(VP,M),me=[eye[0],eye[1],2*lv-eye[2]];gl.bindFramebuffer(gl.FRAMEBUFFER,R.mirF);gl.viewport(0,0,R.hw,R.hh);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.frontFace(gl.CW);use(T.castle,air,light,{VP:mv,eye:me,clipZ:lv,plain:1,taps:1,dith:1});castle(T.castle,mv,me,-1,lv);trees(mv,me,lv,light);gl.frontFace(gl.CCW)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,R.ms||R.flat);gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 if(R.ms)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);use(T.castle,air,light,all,{clipZ:-1e5,plain:0,taps:q.taps,dith:R.ms?0:1},window.Duel?.burns);castle(T.castle,VP,eye,q.lod,-1e5);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
 trees(VP,eye,-1e5,light);window.People?.draw(VP,eye,planes(VP),air,light,{VP,eye,time,taps:q.taps});Broom.draw(gl,T,use,VP,eye,b,air,light);window.Duel?.draw(gl,T,use,VP,eye,b,air,light);gl.bindVertexArray(empty);
 if(q.gr&&!store.bare){use(T.grass,air,light,all,{gnd:[C.light.grass.x0,C.light.grass.y0,C.light.grass.s,0],span:q.gr*.62});gl.uniform1i(T.grass.u.side[0],q.gr);gl.drawArraysInstanced(gl.TRIANGLES,0,9,q.gr*q.gr)}
 use(T.bird,air,all,{time});gl.drawArraysInstanced(gl.TRIANGLES,0,6,30);
 if(mir)unit('mirT',R.mir);else unit('mirT',null);use(T.water,air,light,all,{mirOn:mir?1:0,size:[W,H]});gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 use(T.sky,air,{view,ray,eye,time});gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.bindVertexArray(lamps.vao);use(T.glow,air,all,{right:b.r,up:b.u,time});gl.drawArraysInstanced(gl.TRIANGLES,0,6,lamps.n);gl.bindVertexArray(empty);
 use(T.dust,air,all,{time,px:H/2/t});gl.drawArrays(gl.POINTS,0,air.snow?5000:500);window.Duel?.smoke(gl,T,use,VP,eye,b,air);Broom.dust(gl,T,use,VP,eye,b,air);gl.bindVertexArray(empty);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
 if(R.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.flat);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
 unit('depT',R.dep);paint(T.air,R.airF,R.hw,R.hh,{INV:inv(VP),eye,pxl:[1/W,1/H],foc:.5/t,aoOn:q.ao,rayOn:q.ray,SF});
 unit('srcT',R.air);paint(T.blur,R.air2F,R.hw,R.hh,{pxl:[1/R.hw,1/R.hh]});
 let src=R.col,sw=W,shh=H;R.bl.forEach((l,i)=>{unit('srcT',src);paint(T.down,l.f,l.w,l.h,{pxl:[1/sw,1/shh],first:i?0:1});src=l.t;sw=l.w;shh=l.h});
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=R.bl.length-1;i>0;i--){const l=R.bl[i],n=R.bl[i-1];unit('srcT',l.t);paint(T.down,n.f,n.w,n.h,{pxl:[.7/l.w,.7/l.h],first:0})}gl.disable(gl.BLEND);
 const seen1=Broom.look();unit('srcT',R.col);unit('airT',R.air2);unit('bloomT',R.bl[0].t);paint(T.final,null,W,H,air,{ray,view,expo:mood.expo,rays:q.ray?mood.rays:0,time,vig:.55,sat:mood.sat,grade:mood.grade,fadeIn:fade*seen1.lit,fx:seen1.fx,heat:seen1.heat||0,wave:window.Duel?.wave(VP)||[0,0,0,0]})}
function trees(VP,eye,clip,light){gl.bindVertexArray(T.trees.vao);use(T.tree,air,light,{VP,eye,clipZ:clip});gl.drawArraysInstanced(gl.TRIANGLES,0,54,T.trees.n)}
// ---- feet and shoulders: the middle level of the models, sorted into small squares the first time you come near
const EYE=5.6,STEP=2.2,WIDE=1.05;
function squares(b){const w=Math.max(b.hi[0]-b.lo[0],b.hi[1]-b.lo[1],1),n=12,c=w/n+1e-4,g=Array.from({length:n*n},()=>[]),{p,t,m}=b;const X=i=>m.lo[0]+p[i*3]*m.ex[0]/65535,Y=i=>m.lo[1]+p[i*3+1]*m.ex[1]/65535;
 for(let i=0;i<t.length;i+=3){const x=[X(t[i]),X(t[i+1]),X(t[i+2])],y=[Y(t[i]),Y(t[i+1]),Y(t[i+2])],f=(v,o)=>Math.max(0,Math.min(n-1,Math.floor((v-o)/c)));for(let a=f(Math.min(...x),b.lo[0]),a1=f(Math.max(...x),b.lo[0]);a<=a1;a++)for(let d=f(Math.min(...y),b.lo[1]),d1=f(Math.max(...y),b.lo[1]);d<=d1;d++)g[d*n+a].push(i)}
 b.sq={n,c,g}}
let feelers=[];
function near(x,y,r,z0,z1,fn){for(const b of feelers){if(b.lo[0]>x+r||b.hi[0]<x-r||b.lo[1]>y+r||b.hi[1]<y-r||b.lo[2]>z1||b.hi[2]<z0)continue;if(!b.sq)squares(b);const {n,c,g}=b.sq,{p,t,m}=b,f=(v,o)=>Math.max(0,Math.min(n-1,Math.floor((v-o)/c)));const done=new Set();
 for(let a=f(x-r,b.lo[0]),a1=f(x+r,b.lo[0]);a<=a1;a++)for(let d=f(y-r,b.lo[1]),d1=f(y+r,b.lo[1]);d<=d1;d++)for(const i of g[d*n+a]){if(done.has(i))continue;done.add(i);const q=[];for(let k=0;k<3;k++){const j=t[i+k]*3;for(let e=0;e<3;e++)q.push(m.lo[e]+p[j+e]*m.ex[e]/65535)}if(Math.max(q[2],q[5],q[8])<z0||Math.min(q[2],q[5],q[8])>z1)continue;fn(q)}}}
function floorAt(x,y,top){let best=null,nz=1;const pts=[[x,y]];for(let i=0;i<4;i++)pts.push([x+.45*Math.cos(i*1.57+.4),y+.45*Math.sin(i*1.57+.4)]);
 near(x,y,.5,-1e4,top,q=>{const ux=q[3]-q[0],uy=q[4]-q[1],vx=q[6]-q[0],vy=q[7]-q[1],d=ux*vy-uy*vx;if(Math.abs(d)<1e-7)return;const uz=q[5]-q[2],vz=q[8]-q[2],k=Math.abs(d)/Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,d);if(k<.12)return;
  for(const [a,b] of pts){const s=((a-q[0])*vy-(b-q[1])*vx)/d,t=(ux*(b-q[1])-uy*(a-q[0]))/d;if(s<-1e-4||t<-1e-4||s+t>1.0001)continue;const z=q[2]+s*uz+t*vz;if(z<=top&&(best===null||z>best)){best=z;nz=k}}});
 const bed=C.lake-3.4;if((best===null||best<bed)&&top>bed)return{z:bed,nz:1};return best===null?null:{z:best,nz}}
function push(p,z){                                   // moves the point p out of walls between knee and head height
 for(let turn=0;turn<4;turn++){let far=0,hit=null;near(p[0],p[1],WIDE,z+STEP,z+EYE+.4,q=>{let poly=[[q[0],q[1],q[2]],[q[3],q[4],q[5]],[q[6],q[7],q[8]]];for(const [s,l] of [[1,z+STEP],[-1,z+EYE+.4]]){const o=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=s*(a[2]-l),db=s*(b[2]-l);if(da>=0)o.push(a);if(da*db<0){const k=da/(da-db);o.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,l])}}poly=o;if(!poly.length)return}
   for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,k=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0,ex=p[0]-a[0]-dx*k,ey=p[1]-a[1]-dy*k,d=Math.hypot(ex,ey),deep=WIDE-d;if(deep>far+1e-4&&d>1e-5){far=deep;hit=[ex/d,ey/d]}}});
  if(!hit)return true;p[0]+=hit[0]*(far+.002);p[1]+=hit[1]*(far+.002)}return false}
// ---- walking
const W={x:0,y:0,z:0,h:0,vx:0,vy:0,vz:0,air:false,fly:false,stride:0,told:0,dx:0,dy:0};const keys=new Set();let touch=null;
function tip(t,ms=3200){const e=$('tip');e.textContent=t;e.classList.add('on');clearTimeout(tip.t);tip.t=setTimeout(()=>e.classList.remove('on'),ms)}
function setFly(on){if(!on){const g=floorAt(W.x,W.y,W.z+STEP);if(!g){tip('There is no ground below you here.');return}W.air=W.z-g.z>1}W.fly=on;W.vz=0;$('fly').setAttribute('aria-pressed',on)}
function goTo(x,y,z,yaw,pitch=0,fly=false){W.fly=fly;const g=fly?null:floorAt(x,y,z);W.x=x;W.y=y;W.z=W.h=g?g.z:z;if(!g)W.fly=true;W.vx=W.vy=W.vz=0;W.air=false;cam.yaw=yaw;cam.pitch=Math.max(-1.5,Math.min(1.5,Math.atan2(Math.sin(pitch),Math.cos(pitch))));Broom.rest();$('fly').setAttribute('aria-pressed',W.fly);nearAt=null}
function move(dt){
 const on=(...k)=>k.some(c=>keys.has(c))?1:0;let a=on('KeyW','ArrowUp')-on('KeyS','ArrowDown'),s=on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'),u=on('KeyE')-on('KeyQ');const fast=on('ShiftLeft','ShiftRight');if(touch?.move){a=-touch.move[1];s=touch.move[0]}
 const l=Math.max(1,Math.hypot(a,s)),b=basis(cam.yaw,cam.pitch),cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw);
 if(W.fly&&Broom.on)Broom.fly(dt,{a,s,u,fast:a>=0,snap:keys.has('Space')});
 else if(W.fly){const v=a<0?46:150,e=1-Math.exp(-dt*3.2);W.vx+=((b.f[0]*a+sy*s)/l*v-W.vx)*e;W.vy+=((b.f[1]*a-cy*s)/l*v-W.vy)*e;W.vz+=((b.f[2]*a/l+u)*v-W.vz)*e;W.x+=W.vx*dt;W.y+=W.vy*dt;W.z=Math.max(C.lake-3,W.z+W.vz*dt);W.h=W.z}
 else{const v=fast?27:10.5,e=1-Math.exp(-dt*(W.air?2.5:11));W.vx+=((cy*a+sy*s)/l*v-W.vx)*e;W.vy+=((sy*a-cy*s)/l*v-W.vy)*e;let d=Math.hypot(W.vx,W.vy)*dt;const n=Math.ceil(d/.45);
  if(d>.0005)for(let i=0;i<n;i++){const p=[W.x+W.vx*dt/n,W.y+W.vy*dt/n];const free=push(p,W.z);const m=Math.hypot(p[0]-W.x,p[1]-W.y);if(!free||m<1e-5)break;const g=floorAt(p[0],p[1],W.z+STEP);if(!g){W.vx=W.vy=0;break}
   if(!W.air){if(g.nz<.48&&g.z>W.z+.02){W.vx*=.2;W.vy*=.2;break}if(g.z<W.z-10){W.vx=W.vy=0;const now=performance.now();if(now-W.told>5000){W.told=now;tip('There is a drop here. Space gets you on the broom.')}break}}
   W.x=p[0];W.y=p[1];W.stride+=m;if(!W.air){if(g.z<W.z-STEP){W.air=true;W.vz=0}else W.z=g.z}else if(g.z>W.z)W.z=g.z}
  if(keys.has('Space')&&!W.air){W.air=true;W.vz=15.5}
  if(W.air){W.vz-=38*dt;W.z+=W.vz*dt;const g=floorAt(W.x,W.y,Math.max(W.z,W.h)+STEP);if(g&&W.z<=g.z&&W.vz<=0){W.z=g.z;W.air=false;W.vz=0;step(1)}W.h=W.z}
  else W.h+=(W.z-W.h)*(1-Math.exp(-dt*13));if(!W.air&&W.stride>4.6){W.stride=0;step(fast?.9:.6)}}
 const sp=W.fly||W.air?0:Math.min(1,Math.hypot(W.vx,W.vy)/10);cam.x=W.x;cam.y=W.y;cam.z=W.h+EYE+(calm?0:Math.sin(W.stride/4.6*6.2832)*.07*sp)}
// ---- wind and footsteps, made from noise
let snd=null;function sound(on){$('sound').setAttribute('aria-pressed',on);if(!on){snd?.ctx.suspend();return}try{if(!snd){const x=new AudioContext(),n=x.createBuffer(1,x.sampleRate*4,x.sampleRate),d=n.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*6}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[d.length-4000+i]*(1-k)}const s=x.createBufferSource();s.buffer=n;s.loop=true;s.loopEnd=(d.length-4000)/x.sampleRate;const f=x.createBiquadFilter();f.type='bandpass';f.frequency.value=320;f.Q.value=.6;const g=x.createGain();g.gain.value=0;s.connect(f).connect(g).connect(x.destination);s.start();snd={ctx:x,n,f,g}}snd.ctx.resume()}catch{tip('Sound is not available here.')}}
function step(v){if(!snd||snd.ctx.state!=='running')return;const x=snd.ctx,s=x.createBufferSource(),f=x.createBiquadFilter(),g=x.createGain();s.buffer=snd.n;f.type='bandpass';f.frequency.value=(mood.snow?900:520)+Math.random()*260;f.Q.value=.9;const t=x.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.34*v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+.16);s.connect(f).connect(g).connect(x.destination);s.start(t,Math.random()*3,.2)}
function whoosh(v,side){if(!snd||snd.ctx.state!=='running')return;const x=snd.ctx,s=x.createBufferSource(),f=x.createBiquadFilter(),g=x.createGain(),p=x.createStereoPanner(),t=x.currentTime;s.buffer=snd.n;s.playbackRate.value=1.5;f.type='bandpass';f.Q.value=.7;f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(1500,t+.09);f.frequency.exponentialRampToValueAtTime(260,t+.42);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.3*v,t+.09);g.gain.exponentialRampToValueAtTime(.001,t+.45);p.pan.value=side*.8;s.connect(f).connect(g).connect(p).connect(x.destination);s.start(t,Math.random()*3,.5)}
// ---- the clock
let last=0,sum=0,cnt=0,tries=0,hold=0,shown=0;
function pace(dt){sum+=dt;cnt++;if(sum<1.6)return;const ms=sum/cnt*1000;sum=cnt=0;$('fps').textContent=`${Math.round(1000/ms)} pictures a second`;if(!auto||!started)return;if(hold>0){hold--;return}if(ms>27&&tier>0){tier--;tries++;hold=1}else if(ms<18.5&&tier<3&&tries<2){tier++;hold=1}}
function frame(now){requestAnimationFrame(frame);if(!ready||document.hidden)return;const raw=(now-last)/1000;last=now;if(raw<.5)pace(raw);const dt=Math.min(.05,raw);time+=calm?0:dt;fade+=(fadeTo-fade)*(1-Math.exp(-dt*9));
 if(started)move(dt);else if(!window.HOLD){const a=-.95+Math.sin(time*.021)*.5;cam.x=-190+Math.cos(a)*690;cam.y=-60+Math.sin(a)*690;cam.z=-52+20*Math.sin(time*.03);cam.yaw=a+Math.PI-.06;cam.pitch=.13}
 Broom.tick(dt);window.Duel?.tick(dt);if(snd){const h=Math.max(0,Math.min(1,(cam.z+120)/420));snd.g.gain.value=(.16+.35*h+(W.fly?Math.hypot(W.vx,W.vy)/400:0))*(.75+.25*Math.sin(time*.5)*Math.sin(time*.23));snd.f.frequency.value=260+200*h+90*Math.sin(time*.31)}
 window.People?.tick(dt);render()}
// ---- hands
const locked=()=>document.pointerLockElement===cv;const look=(x,y,k=.0021)=>{if(Broom.steer(x*k,y*k))return;cam.yaw-=x*k;cam.pitch=Math.max(-1.5,Math.min(1.5,cam.pitch-y*k))};
function lock(){try{const p=cv.requestPointerLock?.();p?.catch?.(()=>{})}catch{}}
function enter(){started=true;$('title').classList.add('off');$('bar').hidden=false;$('broom').hidden=false;sound(true);const s=store.at;if(s)goTo(s[0],s[1],s[2]+1.5,s[3],s[4],!!s[5]);else goTo(...START);cv.focus();if(!matchMedia('(pointer:coarse)').matches)lock();sum=cnt=0;hold=1}
document.addEventListener('pointerlockchange',()=>{$('dot').hidden=!locked();$('bar').classList.toggle('quiet',locked());if(!locked())keys.clear()});
document.addEventListener('mousemove',e=>{if(locked()&&Math.abs(e.movementX)<500)look(e.movementX,e.movementY)});
const fingers=new Map();cv.addEventListener('pointerdown',e=>{if(!started)return;cv.focus();if(e.pointerType==='mouse'){if(!locked())lock();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,look:true});return}const left=e.clientX<innerWidth*.4&&![...fingers.values()].some(f=>!f.look);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,look:!left});cv.setPointerCapture(e.pointerId);if(left){touch={move:[0,0]};$('stick').hidden=false;$('stick').style.left=e.clientX+'px';$('stick').style.top=e.clientY+'px'}});
cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f||locked())return;if(f.look){look(f.x-e.clientX,f.y-e.clientY,.004);f.x=e.clientX;f.y=e.clientY}else{const x=(e.clientX-f.ox)/55,y=(e.clientY-f.oy)/55,l=Math.max(1,Math.hypot(x,y));touch.move=[x/l,y/l]}});
for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>{const f=fingers.get(e.pointerId);fingers.delete(e.pointerId);if(f&&!f.look){touch=null;$('stick').hidden=true}});
const MOVES=/^(Key[WASDEQ]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space)$/;
function shown2(){$('tex').setAttribute('aria-pressed',!store.bare)}function bare(){store.bare=!store.bare;keep();shown2();tip(store.bare?'No textures, lit windows or torches':'Textures and lights on',1800)}shown2();$('tex').onclick=()=>{bare();cv.focus()};
addEventListener('keydown',e=>{if(!started||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT'||(e.code==='Space'&&e.target.tagName==='BUTTON'))return;if(e.code==='Space'&&!e.repeat&&!W.fly&&Broom.on){Broom.mount();e.preventDefault()}else if(MOVES.test(e.code)){keys.add(e.code);e.preventDefault()}else if(e.repeat)return;else if(Broom.key(e.code))return;else if(e.code==='KeyH'){const h=!$('bar').hidden;$('bar').hidden=h;$('broom').hidden=h}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const save=()=>{if(started){store.at=[W.x,W.y,W.z,cam.yaw,cam.pitch,W.fly?1:0].map(v=>+v.toFixed(3));keep()}};setInterval(save,3000);addEventListener('pagehide',save);
MOODS.forEach((m,i)=>{const b=document.createElement('button');b.textContent=m.name;b.onclick=()=>{setMood(m);cv.focus()};$('moods').append(b)});
[...PLACES,...VIEWS].forEach((p,i)=>$('place').append(new Option(p[0],i)));$('place').onchange=()=>{const i=+$('place').value,p=[...PLACES,...VIEWS][i];$('place').value='';cv.focus();goTo(...p[1],p[2],p[3]||0,i>=PLACES.length)};
$('fly').onclick=()=>{setFly(!W.fly);cv.focus()};if(window.People){const show=v=>{People.on=v;$('people').setAttribute('aria-pressed',v)};show(store.people!==false);$('people').onclick=()=>{store.people=!People.on;show(store.people);keep();cv.focus()}}$('sound').onclick=()=>{sound($('sound').getAttribute('aria-pressed')!=='true');cv.focus()};
const setQ=v=>{auto=v==='auto';tier=auto?2:+v;tries=0;hold=1;sum=cnt=0;store.q=v;keep()};$('qual').value=['1','2','3'].includes(store.q)?store.q:'auto';$('qual').onchange=()=>{setQ($('qual').value);cv.focus()};$('enter').onclick=enter;
// ---- loading
async function get(url,tick){const r=await fetch(url);if(!r.ok)throw Error(url);const rd=r.body.getReader(),c=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;c.push(value);n+=value.length;tick(value.length)}const o=new Uint8Array(n);n=0;for(const x of c){o.set(x,n);n+=x.length}return o}
const pool=[],calls=new Map();let turn=0;function work(msg,buf){if(!pool.length)for(let i=0;i<Math.min(4,Math.max(2,(navigator.hardwareConcurrency||4)-1));i++){const w=new Worker('unpack.js');w.onmessage=e=>{const c=calls.get(e.data.id);calls.delete(e.data.id);e.data.err?c[1](Error(e.data.err)):c[0](e.data)};w.onerror=()=>{for(const c of calls.values())c[1](Error('worker'))};pool.push(w)}return new Promise((a,b)=>{const id=++turn;calls.set(id,[a,b]);pool[id%pool.length].postMessage({...msg,id,buf},[buf])})}
function upload(m,d){m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d.V,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d.I,gl.STATIC_DRAW);
 for(const [i,n,t,norm,o] of [[0,3,gl.UNSIGNED_SHORT,true,0],[1,1,gl.UNSIGNED_SHORT,false,6],[2,2,gl.SHORT,true,8],[3,2,gl.UNSIGNED_BYTE,false,12]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,norm,16,o)}gl.bindVertexArray(null);m.blocks.forEach((b,i)=>feelers.push({lo:b[0],hi:b[1],p:d.feel[i][0],t:d.feel[i][1],m}))}
function points(a,n,k){const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,k,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(null);return{vao,n}}
async function start(){
 if(!gl){fail('This browser has no WebGL 2, which the walk needs.');return}if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){fail('This graphics card cannot run the walk.');return}gl.getExtension('OES_texture_float_linear');setQ($('qual').value);
 gl.getExtension('KHR_parallel_shader_compile');const P={bake:prog(QUAD,BAKE),castle:prog(VS,FS),shadow:prog(SHADOWV,SHADOWF),sky:prog(QUAD.replace('0,1);}','1,1);}'),SKY),water:prog(WATERV,WATERF),tree:prog(TREEV,TREEF),grass:prog(GRASSV,GRASSF),glow:prog(GLOWV,GLOWF),dust:prog(DUSTV,DUSTF),bird:prog(BIRDV,BIRDF),air:prog(QUAD,AIRF),blur:prog(QUAD,BLURF),down:prog(QUAD,DOWNF),final:prog(QUAD,FINALF),...window.People?.shaders(prog),...Broom.shaders(prog),...window.Duel?.shaders(prog)};
 C=await(await fetch('data/castle.json')).json();const total=C.models.reduce((s,m)=>s+m.bytes,C.light.bytes);let got=0;const tick=n=>{got+=n;$('loadP').value=got/total;$('loadT').textContent=`Loading the castle, ${Math.round(got/1e6)} of ${Math.round(total/1e6)} MB`};
 const extra=Promise.all([C.light.file,C.light.grass.file].map(async(f,i)=>work({raw:1},(await get(f,i?()=>{}:tick)).buffer)));
 await Promise.all(C.models.map(async m=>{const d=await work({m},(await get(m.file,tick)).buffer);upload(m,d);models.push(m)}));const [vol,gr]=await extra;$('loadT').textContent='Laying the stones';await new Promise(r=>setTimeout(r,30));
 for(const k in P)T[k]=finish(P[k]);empty=gl.createVertexArray();gl.bindVertexArray(empty);
 { // light: sky seen and lamp light, two bytes a cell
  const [x,y,z]=C.light.n,n=x*y*z,s=new Uint8Array(vol.b),d=new Uint8Array(n*2);for(let i=0;i<n;i++){d[i*2]=s[i];d[i*2+1]=s[n+i]}T.vol=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_3D,T.vol);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RG8,x,y,z);gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,x,y,z,gl.RG,gl.UNSIGNED_BYTE,d);par(gl.TEXTURE_3D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE)}
 { const g=C.light.grass,s=new Uint8Array(gr.b),n=g.w*g.h,d=new Uint16Array(n);for(let j=0,i=0;j<g.h;j++){let a=0;for(let k=0;k<g.w;k++,i++){a=a+s[i]+(s[n+i]<<8)&65535;d[i]=a}}T.gnd=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,T.gnd);gl.texStorage2D(gl.TEXTURE_2D,1,gl.R16UI,g.w,g.h);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,g.w,g.h,gl.RED_INTEGER,gl.UNSIGNED_SHORT,d);par(gl.TEXTURE_2D,gl.NEAREST,gl.NEAREST,gl.CLAMP_TO_EDGE)}
 { // textures
  const N=1024,L=7,an=gl.getExtension('EXT_texture_filter_anisotropic'),lv=11;T.arr=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D_ARRAY,T.arr);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,lv,gl.RGBA8,N,N,L);T.noise=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,T.noise);gl.texStorage2D(gl.TEXTURE_2D,10,gl.RGBA8,512,512);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.disable(gl.DEPTH_TEST);use(T.bake);for(let i=0;i<=L;i++){if(i<L)gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T.arr,0,i);else gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,T.noise,0);const s=i<L?N:512;gl.viewport(0,0,s,s);put(T.bake,'layer',i<L?i:7);gl.drawArrays(gl.TRIANGLES,0,3)}gl.deleteFramebuffer(f);
  for(const [t,x] of [[gl.TEXTURE_2D_ARRAY,T.arr],[gl.TEXTURE_2D,T.noise]]){gl.bindTexture(t,x);gl.generateMipmap(t);par(t,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);if(an)gl.texParameterf(t,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}}
 for(const [k,s] of [['F',SIZE_F],['N',SIZE_N],['D',SIZE_N]]){const t=tex2(s,s,gl.DEPTH_COMPONENT24,0,0,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);sh[k]=t;sh[k+'f']=fbo(null,t);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
 {let t=performance.now();for(const b of feelers){if(!b.sq)squares(b);if(performance.now()-t>40){await new Promise(r=>setTimeout(r));t=performance.now()}}}   // sorted now, so nothing stutters in the air
 Broom.init({W,cam,setFly,tip,back:()=>cv.focus(),started:()=>started,snd:()=>snd,lake:()=>C.lake,near,floor:floorAt,eye:EYE,goTo,snow:()=>!!mood.snow,thud:v=>{step(v);step(v)},whoosh}); await window.People?.init({gl,T,use,seen,floorAt,push,W,cam,mood:()=>mood,tier:()=>tier,time:()=>time});lamps=points(C.lamps.flat(),C.lamps.length,3);T.trees=points(C.trees,C.trees.length/4,4);setMood(mood,true);ready=true;last=performance.now();$('wait').hidden=true;$('go').hidden=false;$('enter').focus();requestAnimationFrame(frame)}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;fail('The graphics card dropped the picture. Reload the page.')});
window.walkTest={W,cam,goTo,setMood,MOODS,PLACES,render,floorAt,push,move,keys,setQ,get drawn(){return drawn},start(){started=true},set hold(v){ready=!v},set full(v){fade=v},err:()=>gl.getError()};      // used by build/check.js
start().catch(e=>{console.error(e);fail('The castle did not load. Reload the page to try again.')});
}
