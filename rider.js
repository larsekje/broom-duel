// The riders the others see: made by build/rider.py from MakeHuman data (CC0). Bodies, clothes and hair stand still in one of two poses; the cloak, the scarf and long hair move in the wind here.
window.Riders=(()=>{const V=`#version 300 es
layout(location=0)in vec3 a;layout(location=1)in vec4 b;layout(location=2)in uvec2 k;layout(location=3)in vec4 n0;layout(location=4)in vec4 n1;layout(location=5)in vec2 uv;
uniform mat4 VP;uniform vec3 org;uniform mat3 rig;uniform vec4 blow;uniform vec3 bend;out vec3 N,Q,L;out vec2 T;out float A,G;flat out uvec2 K;
void main(){vec3 p=mix(a,b.xyz,blow.z)*12.-6.,n=normalize(mix(n0.xyz,n1.xyz,blow.z));L=p;A=mix(n0.w,n1.w,blow.z);float f=b.w,t=blow.x,v=blow.y,h=clamp((p.z+1.0)*.75,0.,1.);
 if(f>0.){vec3 w=blow.z>.5?normalize(vec3(.1,.5,-.8)):vec3(0,1,0);float s=dot(p,w),q=p.x,a1=f*(.35+.65*v),s1=s*2.6+t+q*1.3,s2=s*5.7+t*1.7-q*3.1,s3=s*11.+t*2.6+q*6.;vec3 up=blow.z>.5?normalize(vec3(0,.8,.5)):vec3(0,.12,1.);
  p+=up*(sin(s1)*.17+sin(s2)*.065+sin(s3)*.022*v)*a1;p.x+=(sin(s*2.1+t*.8)*.10+sin(s*4.9+t*1.5)*.04)*a1;n=normalize(n-w*(cos(s1)*.44+cos(s2)*.37+cos(s3)*.24*v)*a1*dot(n,up)-vec3(1,0,0)*(cos(s1)*.22-cos(s2)*.20)*a1*dot(n,up));}
 p.x+=bend.x*h*h*(1.-smoothstep(.2,.7,p.y)*smoothstep(0.,-.5,p.z));p.z-=bend.y*h*.35;
 G=f;K=k;T=uv;N=rig*n;Q=org+rig*p;gl_Position=VP*vec4(Q,1);}`;
const F=`#version 300 es
precision highp float;precision highp sampler2DArray;in vec3 N,Q,L;in vec2 T;in float A,G;flat in uvec2 K;uniform vec3 sunD,sunC,skyT,skyH,eye,org,col;uniform float heat;uniform sampler2DArray ridT;uniform highp sampler2DShadow shF;uniform mat4 SF;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 c,n=normalize(N),V=normalize(eye-Q);if(!gl_FrontFacing)n=-n;float gloss=14.,spec=.05,wrap=.18,rim=.12;uint l=K.x,k=K.y;
 vec4 t=texture(ridT,vec3(T,float(min(l,31u))));
 if(l<200u){if(k==2u&&t.a<.22+.5*h(gl_FragCoord.xy))discard;c=t.rgb*t.rgb;if(k==1u){wrap=.42;spec=.16;gloss=20.;rim=.10;c*=.92;}else if(k==2u){spec=.22;gloss=26.;wrap=.3;}else if(k==3u){spec=1.6;gloss=160.;wrap=.3;}else if(l==1u){spec=.14;gloss=30.;c*=.45;}else c=c*.9+.004;}
 else if(l==250u){float g=v(L.xy*90.)*.6+v(L.yz*150.)*.4;c=mix(vec3(.030,.018,.012),vec3(.085,.052,.036),g);gloss=24.;spec=.30;}
 else if(l==253u){float r=T.y*16.,y=fract(r*.5),s=smoothstep(.46,.50,y)*smoothstep(1.,.96,y),w=.72+.28*sin(T.x*88.)*sin(T.y*620.);vec3 m=col*col*.55+col*.06;c=mix(m,vec3(.46,.42,.33),s*.0+smoothstep(.40,.43,y)*smoothstep(.58,.55,y))*w;if(T.x<.001)c=m;gloss=6.;spec=.02;rim=.25;wrap=.3;}
 else{float w=v(T*vec2(620.,900.))*.5+v(T*vec2(90.,140.))*.5;c=l==251u?mix(vec3(.010,.010,.014),vec3(.026,.026,.034),w):(col*col*.20+.004)*(.7+.6*w);gloss=9.;spec=.03;rim=.28;wrap=.22;if(l==251u&&(T.y>.975||T.x<.016||T.x>.984))c=col*col*.30+.01;}
 vec3 s=(SF*vec4(org,1)).xyz;float lit=any(greaterThan(abs(s-.5),vec3(.495)))?1.:texture(shF,s);if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);
 float ao=A*A*(3.-2.*A),w=dot(n,sunD),d=max((w+wrap)/(1.+wrap),0.)*lit*smoothstep(.02,.55,A);vec3 amb=mix((skyH*.5+skyT*.2)*.5,skyT*.8+skyH*.4,n.z*.5+.5)*mix(.16,1.,ao);
 float nv=max(dot(n,V),0.),f=pow(1.-nv,4.),sp=pow(max(dot(n,normalize(sunD+V)),0.),gloss)*(gloss+8.)/40.;vec3 r=reflect(-V,n);
 o=vec4(c*(sunC*d+amb)*1.25+sunC*d*sp*spec*.25+mix(skyH*.5,skyT,clamp(r.z*.8+.3,0.,1.))*(f*rim+spec*.04)*ao+heat*vec3(.45,.12,.02)*(f+.12)*smoothstep(-1.,2.,L.y),1);}`;
let R=null,busy=false;
async function load(gl){if(busy)return;busy=true;try{const [b,m]=await Promise.all([fetch('data/riders.json').then(r=>r.ok?r.json():Promise.reject(r.status)),new Promise((y,n)=>{const i=new Image();i.onload=()=>y(i);i.onerror=n;i.src='data/riders.webp'}).then(i=>i.decode().then(()=>i))]);
 const raw=Uint8Array.from(atob(b.d),c=>c.charCodeAt(0)),s=new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))),B=await s.arrayBuffer(),v=gl.createVertexArray();gl.bindVertexArray(v);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(B,0,b.v*28),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(B,b.v*28,b.i*4),gl.STATIC_DRAW);
 const at=(k,n,t,z,o)=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,t,z,28,o)};at(0,3,gl.UNSIGNED_SHORT,true,0);gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,2,gl.UNSIGNED_BYTE,28,6);at(1,4,gl.UNSIGNED_SHORT,true,8);at(3,4,gl.BYTE,true,16);at(4,4,gl.BYTE,true,20);at(5,2,gl.UNSIGNED_SHORT,true,24);gl.bindVertexArray(null);
 const S=b.size,x=gl.createTexture(),c=document.createElement('canvas');gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(S)+1,gl.RGBA8,S,S,b.layers);c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
 for(let i=0;i<b.layers;i++){g.clearRect(0,0,S,S);g.drawImage(m,-(i%4)*S,-(i>>2)*S);const d=g.getImageData(0,0,S,S);gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,S,S,1,gl.RGBA,gl.UNSIGNED_BYTE,d.data);await new Promise(r=>setTimeout(r,0))}
 gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
 R={v,x,parts:b.riders,wood:b.wood}}catch(e){console.warn('riders',e);setTimeout(()=>busy=false,8000)}}
// a rider: who 0 to 3, place, frame, colour, how far the wind waves have come, how strong, tumbling or not, the lean of the body
function draw(gl,T,use,sets,q){if(!R){load(gl);return false}const p=R.parts[q.who%R.parts.length];gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D_ARRAY,R.x);use(T.rider,...sets,{org:q.org,rig:q.rig,col:q.col,blow:[q.t,q.wind,q.fall?1:0,0],bend:q.bend||[0,0,0],heat:q.heat||0});gl.uniform1i(T.rider.u.ridT[0],15);gl.bindVertexArray(R.v);gl.disable(gl.CULL_FACE);gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_INT,p.first*4);gl.bindVertexArray(null);return true}
return{shaders:prog=>({rider:prog(V,F)}),load,draw,get ready(){return!!R},get wood(){return R?.wood}}})();
