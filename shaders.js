// Shaders for the castle walk. Units are feet, z is up. Every texture is drawn by the graphics card when the page opens (BAKE below).
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.7));}
float vn(vec2 p,float m){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 float a=h21(mod(i,m)),b=h21(mod(i+vec2(1,0),m)),c=h21(mod(i+vec2(0,1),m)),d=h21(mod(i+1.,m));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p,float m,int n){float s=0.,a=.5,t=0.;for(int i=0;i<n;i++){s+=a*vn(p,m);t+=a;p*=2.;m*=2.;p+=3.;a*=.5;}return s/t;}
float ridge(vec2 p,float m,int n){float s=0.,a=.5,t=0.;for(int i=0;i<n;i++){float v=1.-abs(2.*vn(p,m)-1.);s+=a*v*v;t+=a;p*=2.;m*=2.;p+=5.;a*=.5;}return s/t;}`;

const QUAD=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;

// height and tone of one square of texture; BAKE turns the height into a slope. Layers: 0 rough ashlar, 1 slate, 2 boards, 3 rock, 4 heath, 5 flagstones, 6 dressed stone, 7 plain noise
const BAKE=`#version 300 es
precision highp float;in vec2 uv;uniform int layer;out vec4 o;${NOISE}
vec2 blocks(vec2 p,float rows,float cols,float joint,out float id){       // courses of uneven height, stones of uneven length
 float y=p.y*rows,r=floor(y+.22*sin(y*2.4)*0.);float row=mod(r,rows);float f=fract(y);
 float n=cols+floor(h21(vec2(row,3.))*3.)-1.;float x=p.x*n+h21(vec2(row,9.));float c=floor(x),g=fract(x);
 float a=(h21(vec2(mod(c,n),row))-.5)*.5,b=(h21(vec2(mod(c+1.,n),row))-.5)*.5;         // move the upright joints
 if(g<max(0.,a)){c-=1.;}else if(g>1.+min(0.,b)){c+=1.;}
 float l=(c==floor(x)?a:c<floor(x)?(h21(vec2(mod(c,n),row))-.5)*.5-1.:b+1.),e=(c==floor(x)?b+1.:c<floor(x)?a:(h21(vec2(mod(c+2.,n),row))-.5)*.5+2.);
 id=h21(vec2(mod(c,n)+31.,row+17.));float dx=min(g-l,e-g)/n,dy=min(f,1.-f)/rows;float q=min(dx,dy);return vec2(smoothstep(joint*.35,joint,q),q);}
vec2 tex(vec2 p){
 if(layer==0){vec2 w=(vec2(fbm(p*14.,14.,3),fbm(p*14.+5.,14.,3))-.5)*.006;float id;vec2 b=blocks(fract(p+w),14.,7.,.0052,id);float g=fbm(p*48.,48.,4),big=fbm(p*8.,8.,4);
  float pit=smoothstep(.62,.8,fbm(p*64.+9.,64.,3));return vec2(b.x*(.62+.3*id*.6+.2*(g-.5))-pit*.12*b.x,mix(.36+.12*g,.62+(id-.5)*.42+(g-.5)*.28+(big-.5)*.2-pit*.16,b.x));}
 if(layer==1){float R=16.,y=p.y*R,r=floor(y),f=fract(y),n=14.;float x=p.x*n+.5*mod(r,2.)+.16*(h21(vec2(mod(r,R),1.))-.5),c=floor(x),g=fract(x);float id=h21(vec2(mod(c,n),mod(r,R)));float low=.05+.09*id;
  float gap=smoothstep(.02,.07,min(g,1.-g));float t=fbm(p*vec2(60.,24.),12.*5.,3);float drop=smoothstep(low-.02,low+.02,f);
  return vec2((1.-f)*.62*drop+gap*.2+id*.14+t*.08,(.52+(id-.5)*.5+(t-.5)*.3)*mix(.62,1.,gap)*mix(.5,1.,drop));}
 if(layer==2){float n=12.,x=p.x*n,c=floor(x),g=fract(x);float id=h21(vec2(mod(c,n),2.));float y=p.y*2.+id*2.;float cut=smoothstep(.0,.012,min(fract(y),1.-fract(y)));float gr=fbm(vec2(p.x*96.,p.y*6.+floor(id*6.)),96.,3),kn=fbm(p*vec2(24.,4.)+id*4.,24.,3);
  float gap=smoothstep(.02,.09,min(g,1.-g))*cut;return vec2(gap*.6+gr*.3,(.5+(id-.5)*.42+(gr-.5)*.55+(kn-.5)*.25)*mix(.35,1.,gap));}
 if(layer==3){vec2 w=vec2(fbm(p*4.,4.,4),fbm(p*4.+3.,4.,4))-.5;vec2 q=p+w*.16;float a=ridge(q*4.,4.,6),b=ridge(q*vec2(9.,5.)+2.,45.,5),c=fbm(p*40.,40.,4);return vec2(a*.62+b*.3+c*.16,.3+a*.34+b*.2+(c-.5)*.45);}
 if(layer==4){float a=fbm(p*6.,6.,5),b=fbm(p*vec2(64.,64.),64.,3),c=fbm(p*vec2(128.,40.),128.,2);return vec2(a*.35+b*.5+c*.25,.28+a*.42+(b-.5)*.6+(c-.5)*.4);}
 if(layer==5){vec2 w=(vec2(fbm(p*10.,10.,3),fbm(p*10.+5.,10.,3))-.5)*.008;float id;vec2 b=blocks(fract(p+w),7.,5.,.006,id);float g=fbm(p*40.,40.,4),big=fbm(p*5.,5.,3);return vec2(b.x*(.72+.1*id)+g*.12,mix(.26+.2*g,.56+(id-.5)*.34+(g-.5)*.3+(big-.5)*.24,b.x));}
 if(layer==6){float g=fbm(p*56.,56.,4),big=fbm(p*6.,6.,4),id;float j=blocks(p,8.,4.,.0035,id).x;big+=(id-.5)*.6;return vec2(j*.5+g*.25,(.56+(g-.5)*.34+(big-.5)*.3)*mix(.72,1.,j));}
 float a=fbm(p*8.,8.,6),b=fbm(p*32.+4.,32.,4);return vec2(a,b);}
void main(){
 if(layer==7){o=vec4(fbm(uv*4.,4.,7),fbm(uv*8.+3.,8.,6),fbm(uv*16.+7.,16.,5),ridge(uv*6.+1.,6.,5));return;}
 float e=1./1024.;vec2 c=tex(uv);float x=tex(uv+vec2(e,0)).x-tex(uv-vec2(e,0)).x,y=tex(uv+vec2(0,e)).x-tex(uv-vec2(0,e)).x;float k=layer==3?9.:layer==4?5.:6.;o=vec4(clamp(c.y,0.,1.),clamp(.5-x*k*.5,0.,1.),clamp(.5-y*k*.5,0.,1.),clamp(c.x,0.,1.));}`;

// everything that depends on the time of day, shared by the passes
const AIR=`
uniform vec3 sunD,sunC,skyT,skyH,skyG,fogC;uniform vec4 fogP;uniform float cloud,stars,time,windowK,lampK,snow,moon;uniform highp sampler2D noiseT;
float phase(float c){return .08+.6*pow(max(c,0.),6.)+1.3*pow(max(c,0.),60.);}
vec3 skyBase(vec3 d){float h=max(d.z,0.);float s=max(dot(normalize(vec3(d.xy,max(d.z,0.)*.6+.02)),normalize(vec3(sunD.xy,sunD.z*.6+.02))),0.);
 vec3 c=mix(skyH,skyT,1.-pow(1.-h,3.2));return c+skyG*(.75*pow(s,5.)*exp(-h*3.2)+.28*pow(s,28.));}
vec3 fogColor(vec3 d){float s=max(dot(d,sunD),0.);return mix(fogC,skyBase(vec3(d.xy,abs(d.z)*.25+.02)),.45)+skyG*.10*pow(s,8.);}
// haze thins out with height; fogP: density, density of the mist on the lake, height it reaches, strength at the horizon
float fogAmount(vec3 a,vec3 b){vec3 v=b-a;float l=length(v),dz=v.z;float k=1./520.,k2=1./fogP.z;float za=a.z+182.,zb=b.z+182.;
 float i1=abs(dz)>1.?(exp(-za*k)-exp(-zb*k))/(dz*k):exp(-za*k),i2=abs(dz)>1.?(exp(-max(za,-20.)*k2)-exp(-max(zb,-20.)*k2))/(dz*k2):exp(-max(za,-20.)*k2);
 return 1.-exp(-l*(fogP.x*i1+fogP.y*max(i2,0.)));}
`;
const SKY=`#version 300 es
precision highp float;in vec2 uv;uniform mat3 view;uniform vec2 ray;uniform vec3 eye;out vec4 o;${AIR}
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){vec3 d=normalize(view*vec3((uv*2.-1.)*ray,1.));vec3 c=skyBase(d);float sd=dot(d,sunD);
 if(stars>0.&&d.z>0.){vec3 g=d*190.,i=floor(g);float r=hs(i);vec3 q=fract(g)-.5;float tw=.7+.3*sin(time*(1.+3.*fract(r*77.))+r*90.);c+=stars*smoothstep(.985,1.,r)*smoothstep(.34,.0,length(q))*tw*vec3(.8,.9,1.2)*1.2*smoothstep(0.,.25,d.z);}
 float disc=moon>.5?smoothstep(.99955,.9997,sd):smoothstep(.99985,.99995,sd);vec3 dc=sunC*(moon>.5?3.2:16.);
 if(moon>.5&&disc>0.){vec3 a=normalize(cross(sunD,vec3(0,0,1))),b=cross(a,sunD);vec2 m=vec2(dot(d,a),dot(d,b))*9.;dc*=.62+.5*texture(noiseT,m+.3).r;}
 float cover=0.;vec3 cl=vec3(0);
 if(d.z>.004){for(int k=0;k<2;k++){float H=k==0?5200.:11000.;vec2 p=d.xy*(H/(d.z+.06))/(k==0?21000.:52000.)+eye.xy/60000.+time*(k==0?vec2(.0011,.0005):vec2(.0004,.0003));
   vec4 n=texture(noiseT,p),n2=texture(noiseT,p*3.7+.4);float v=n.r*.62+n2.r*.26+n2.b*.12;vec2 L=normalize(sunD.xy+1e-4)*.012;float v2=texture(noiseT,p+L).r*.62+texture(noiseT,(p+L)*3.7+.4).r*.26+.06;
   float t=mix(.68,.34,cloud)+(k==1?.05:0.);float a=smoothstep(t,t+.2,v)*(k==1?.45:.92);float lit=clamp(.5+(v-v2)*5.,0.,1.);float sil=pow(max(sd,0.),10.)*(1.-a*.75);
   vec3 dark=mix(skyT,skyH,.55)*(moon>.5?.55:.62)+fogC*.12,bright=sunC*(.18+.10*float(k))+skyH*.85+skyG*.4;vec3 cc=mix(dark,bright,lit*(1.-.45*a))+skyG*sil*1.7;
   float f=smoothstep(.004,.13,d.z);a*=f;cl=mix(cc,cl,cover);cover=cover+a*(1.-cover);}
  c=mix(c,cl,cover);}
 c+=dc*disc*(1.-cover*.96);c+=(moon>.5?sunC*.35:skyG*.5)*pow(max(sd,0.),moon>.5?900.:500.)*(1.-cover*.7);
 c=mix(c,fogColor(d),exp(-max(d.z,0.)*26.)*fogP.w);o=vec4(min(c,vec3(60.)),1);}`;

const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in float u;layout(location=2)in vec2 oct;layout(location=3)in vec2 mr;
uniform mat4 VP;uniform vec3 lo,ex;out vec3 P,N;out float U;flat out ivec2 M;
void main(){P=lo+p*ex;U=u/64.;vec3 n=vec3(oct,1.-abs(oct.x)-abs(oct.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);N=normalize(n);M=ivec2(mr);gl_Position=VP*vec4(P,1);}`;
const SHADOWV=`#version 300 es
layout(location=0)in vec3 p;uniform mat4 VP;uniform vec3 lo,ex;void main(){gl_Position=VP*vec4(lo+p*ex,1);}`;
const SHADOWF=`#version 300 es
precision mediump float;void main(){}`;

const LIT=`
uniform highp sampler3D volT;uniform vec3 volLo,volN;uniform highp sampler2DShadow shN,shF;uniform mat4 SN,SF;uniform float shOn;
vec2 vol(vec3 p){vec3 q=(p-volLo)/(volN*4.);vec2 v=texture(volT,q).rg;vec3 e=smoothstep(vec3(0),vec3(.02),q)*smoothstep(vec3(0),vec3(.02),1.-q);float k=e.x*e.y*e.z;return vec2(mix(1.,v.r*v.r,k),v.g*1.6*k);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float shadow(vec3 P,vec3 N,float taps){
 if(shOn<.5)return 1.;float nl=max(dot(N,sunD),0.);float an=ign(gl_FragCoord.xy)*6.2832;mat2 r=mat2(cos(an),sin(an),-sin(an),cos(an));
 vec3 a=(SN*vec4(P+N*(.10+.25*(1.-nl))+sunD*.08,1)).xyz;float s=0.;
 if(all(lessThan(abs(a-.5),vec3(.485)))){for(float i=0.;i<taps;i++){float t=i*2.4,q=sqrt((i+.5)/taps);s+=texture(shN,vec3(a.xy+r*vec2(cos(t),sin(t))*q*.0011,a.z));}return s/taps;}
 vec3 b=(SF*vec4(P+N*(.35+.8*(1.-nl))+sunD*.3,1)).xyz;if(any(greaterThan(abs(b-.5),vec3(.498))))return 1.;
 for(float i=0.;i<taps;i++){float t=i*2.4,q=sqrt((i+.5)/taps);s+=texture(shF,vec3(b.xy+r*vec2(cos(t),sin(t))*q*.0005,b.z));}return s/taps;}
float cloudShade(vec3 P){vec2 q=(P.xy-sunD.xy/max(sunD.z,.12)*P.z)/5200.+time*vec2(.0022,.001);return mix(1.,smoothstep(.36,.6,1.-texture(noiseT,q).r*.62-texture(noiseT,q*3.7).r*.3+.08),cloud*.8);}
`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DArray;precision highp sampler3D;in vec3 P,N;in float U;flat in ivec2 M;uniform sampler2DArray texT;uniform vec3 eye;uniform float plain,clipZ,taps,dith,bare;uniform int blastN;uniform vec4 blastP[8],blastB[8];out vec4 o;${AIR}${LIT}
const vec3 lamp=vec3(1.,.52,.18);
vec4 tile(float l,vec2 p){return texture(texT,vec3(p,l));}
void main(){
 if(P.z<clipZ)discard;vec3 V=eye-P;float D=length(V);V/=D;vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 g=n;int m=M.x;float rnd=float(M.y)/255.;float al=1.;
 float nh=length(n.xy);bool flatUp=abs(n.z)>.93;vec2 w=flatUp?P.xy:vec2(U,P.z/max(nh,.2));vec3 T=nh>.05&&!flatUp?vec3(-n.y,n.x,0)/nh:vec3(1,0,0),B=normalize(cross(n,T));if(flatUp){T=vec3(1,0,0);B=vec3(0,1,0);}
 vec4 big=texture(noiseT,flatUp?P.xy/90.:vec2(U+P.x*.3,P.z*.55)/70.),mid=texture(noiseT,w/19.);float streak=texture(noiseT,vec2(U/13.+rnd,P.z/150.)).g;
 vec3 c;vec4 t=vec4(.6,.5,.5,.5);float gloss=0.,bump=1.,emit=0.;vec3 em=vec3(0);bool ground=m==5||m==13;
 if(ground){ // rock where it is steep, heath where it is not
  vec3 a=pow(abs(n),vec3(4.));a/=a.x+a.y+a.z;float s=1./46.,far=m==13?.22:1.;
  vec4 r=tile(3.,P.yz*s*far)*a.x+tile(3.,P.xz*s*far+.3)*a.y+tile(3.,P.xy*s*far+.6)*a.z;vec4 r2=tile(3.,P.yz*s*4.3)*a.x+tile(3.,P.xz*s*4.3+.3)*a.y+tile(3.,P.xy*s*4.3+.6)*a.z;r=mix(r,r2,.42);
  vec4 h=tile(4.,P.xy/11.),h2=tile(4.,P.yx/47.);float v=texture(noiseT,P.xy/420.).r,v2=texture(noiseT,P.xy/130.+.4).g;
  float k=smoothstep(.70,.86,n.z+(v2-.5)*.24-(r.a-.5)*.14);if(m==13)k=smoothstep(.62,.84,n.z+(v2-.5)*.3)*smoothstep(1500.,500.,P.z+v2*500.);
  vec3 rock=mix(vec3(.24,.21,.185),vec3(.50,.44,.37),r.r)*(.75+.5*v2);rock=mix(rock,vec3(.29,.27,.16),smoothstep(.5,.75,v)*.45*smoothstep(.2,.7,n.z));
  vec3 grass=mix(vec3(.20,.215,.095),vec3(.42,.36,.19),smoothstep(.38,.66,v*.55+v2*.45));grass=mix(grass,vec3(.33,.26,.17),smoothstep(.6,.72,v2)*.5)*(.5+.55*h.r+.35*h2.r);
  if(m==13)grass=mix(grass*.8,vec3(.10,.125,.075),smoothstep(.44,.56,v+(h2.r-.5)*.2)*.8);
  c=mix(rock,grass,k);t=mix(r,h,k);float shore=smoothstep(-164.,-180.,P.z);c*=1.-.62*shore;gloss=.05*shore;T=normalize(vec3(n.z,0,-n.x));B=cross(n,T);bump=mix(1.5,.7,k)*(m==13?smoothstep(2500.,300.,D):1.);
  if(k<.5&&a.z<.5){T=normalize(vec3(-n.y,n.x,0)+1e-4);B=cross(n,T);}
 }else if(m==0||m==8||m==7){
  float l=m==0?0.:m==7?5.:6.;t=tile(l,w/(m==0?16.:m==7?16.:12.));vec3 a=vec3(.59,.50,.39),b=vec3(.445,.40,.345),e=vec3(.655,.57,.455);
  c=mix(a,b,smoothstep(.35,.68,big.r));c=mix(c,e,smoothstep(.5,.75,big.g)*.5);if(m==8)c=mix(c,vec3(.615,.54,.435),.5);if(m==7)c=mix(c,vec3(.45,.41,.36),.6);
  c*=.42+.95*t.r;c*=.93+.14*rnd;if(m!=7){c*=1.-.42*smoothstep(.5,.78,streak)*(1.-.4*big.b);c=mix(c,vec3(.27,.235,.20),.32*smoothstep(.55,.8,mid.r));}
  c=mix(c,vec3(.25,.26,.14),(m==7?.4:.24)*smoothstep(.58,.76,mid.g+big.b*.3-.12)*(flatUp?1.:.6));bump=m==8?.6:1.;gloss=m==7?.12:.03;
 }else if(m==1){t=tile(1.,w/11.);vec3 a=vec3(.25,.245,.255),b=vec3(.335,.30,.275);c=mix(a,b,smoothstep(.36,.66,big.r))*(.45+.98*t.r);c=mix(c,vec3(.40,.40,.30),.35*smoothstep(.56,.72,mid.g));c*=1.-.3*smoothstep(.5,.75,streak);gloss=.16;bump=1.1;
 }else if(m==2||m==9){vec2 q=nh<.3?P.yx:abs(n.x)>abs(n.y)?P.yz:P.xz;if(nh>=.3){T=normalize(vec3(-n.y,n.x,0));B=vec3(0,0,1);}t=tile(2.,q/8.);c=(m==9?vec3(.30,.12,.075):mix(vec3(.31,.235,.17),vec3(.40,.35,.29),big.r))*(.45+1.05*t.r);gloss=.05;bump=.8;
 }else if(m==3){ // leaded glass: dark by day, some of it lit from inside at night
  vec2 q=vec2(U,P.z);vec2 d=vec2(q.x*1.35+q.y,q.x*1.35-q.y)/.95;vec2 f=abs(fract(d)-.5);vec2 fw=fwidth(d);float line=1.-min(smoothstep(.0,.07+fw.x,.5-f.x),smoothstep(.0,.07+fw.y,.5-f.y));line*=smoothstep(1.1,.25,max(fw.x,fw.y));
  float pane=fract(sin(dot(floor(d),vec2(12.9,78.2)))*43758.5);n=normalize(n+(pane-.5)*.05*T+(fract(pane*7.)-.5)*.05*B);
  vec3 R=reflect(-V,n);float fr=.05+.6*pow(1.-max(dot(n,V),0.),4.);c=mix(vec3(.035,.04,.045),vec3(.07),line);em=skyBase(vec3(R.xy,abs(R.z)))*fr*(1.-line*.8)*.8;
  float on=smoothstep(windowK+.02,windowK-.02,rnd);float glow=(.55+.6*texture(noiseT,vec2(U/9.+rnd*3.,P.z/12.)).r)*(.9+.1*sin(time*1.7+rnd*60.)*sin(time*3.1+rnd*20.));em+=on*lampK*vec3(1.,.50,.17)*glow*1.5*(1.-line*.85)*(.75+.35*pane);bump=0.;emit=1.;
 }else if(m==12){float g2=max(dot(n,V),0.);vec3 R=reflect(-V,n);c=vec3(.42,.47,.45);em=skyBase(vec3(R.xy,abs(R.z)))*(.08+.7*pow(1.-g2,4.))+lampK*vec3(1.,.55,.22)*.05;al=.42+.4*pow(1.-g2,3.);al*=.85+.3*big.r;bump=0.;
 }else if(m==4){c=mix(vec3(.15,.15,.155),vec3(.27,.25,.22),mid.r);gloss=.4;bump=0.;
 }else if(m==6){c=vec3(.66,.655,.60)*(.8+.3*mid.r)*(1.-.35*smoothstep(.5,.75,streak));bump=0.;
 }else if(m==14){ // bark: long ridges up the trunk
  vec3 a=pow(abs(n),vec3(3.));a/=a.x+a.y+a.z;t=tile(3.,P.yz/vec2(13.,40.))*a.x+tile(3.,P.xz/vec2(13.,40.)+.3)*a.y+tile(3.,P.xy/18.+.6)*a.z;T=normalize(vec3(-n.y,n.x,0)+1e-4);B=normalize(cross(n,T));
  c=mix(vec3(.20,.165,.125),vec3(.43,.37,.29),smoothstep(.2,.8,t.r))*(.7+.5*mid.r);c=mix(c,vec3(.27,.29,.15),.35*smoothstep(.55,.75,big.g)*smoothstep(28.,2.,P.z));bump=1.4;
 }else if(m==10){t=tile(4.,P.xy/5.+P.z*.1);c=mix(vec3(.13,.19,.07),vec3(.24,.27,.11),big.g)*(.5+t.r);bump=.6;
 }else{c=mix(vec3(.25,.21,.14),vec3(.26,.34,.28),smoothstep(.45,.65,mid.r));gloss=.3;bump=0.;}
 if(bare>.5&&m!=12){n=g;t=vec4(.5,.5,.5,.8);bump=0.;gloss=0.;c=ground?mix(vec3(.50,.49,.47),vec3(.47,.50,.42),smoothstep(.72,.82,g.z)):m==1?vec3(.47,.49,.53):m==2||m==9||m==14?vec3(.55,.49,.43):m==10?vec3(.42,.47,.38):vec3(.70,.685,.66);em=vec3(0);} // no textures: one colour for each material, only shape and light
 c*=c;c*=1.25;                                                              // the colours above are as seen on screen
 vec2 v=vol(P+g*3.2);float fade=1.-smoothstep(120.,420.,D);
 if(plain<.5&&bump>0.){vec2 s=(t.gb-.5)*2.*bump*mix(.35,1.,fade);n=normalize(n+T*s.x*.9+B*s.y*.9);}
 float dirt=m==3||m==12?1.:mix(1.,.55+.6*t.a,.8*fade);
 if(dith>.5&&al<1.&&ign(gl_FragCoord.xy)>al)discard;
 float white=0.;if(snow>0.&&m!=3&&bare<.5){float hold=g.z+(ground?(texture(noiseT,P.xy/310.).r-.5)*.7+(mid.r-.5)*.08:(mid.r-.5)*.35)+(t.a-.5)*.25*fade*(ground?.5:1.);white=snow*smoothstep(ground?.52:.24,ground?.72:.42,hold)*smoothstep(.12,.42,v.r+(ground?.25:0.));if(!ground&&!flatUp)white=max(white,snow*.55*smoothstep(.6,.72,mid.g+t.a*.12)*smoothstep(.3,.6,v.r)*step(-.2,g.z));vec3 sc=vec3(.80,.85,.93)*(.92+.12*mid.b);if(m==12)al=mix(al,1.,white);c=mix(c,sc,white);n=normalize(mix(n,g,white*.7));em*=1.-white;gloss*=1.-white;}
 float nl=max(dot(n,sunD),0.),gl0=dot(g,sunD);float s=gl0>0.||m==12?shadow(P,g,plain>.5?1.:taps)*cloudShade(P):0.;if(m==12)nl=max(nl,.35*abs(dot(n,sunD)));
 vec3 sky=mix(skyH,skyT,.45+.4*n.z)*1.15+fogC*.25;vec3 amb=mix(mix(skyH,fogC,.5)*.42+sunC*.045,sky,.5+.5*n.z);float vis=mix(.10,1.,pow(v.r,.62))*1.35;
 vec3 L=sunC*nl*s+amb*vis*dirt+sunC*.05*v.r*max(0.,.6-.4*dot(n,sunD))*dirt+lamp*lampK*v.g*(.55+.45*dirt)*1.5;
 vec3 H=normalize(V+sunD);float sp=pow(max(dot(n,H),0.),32.)*gloss*2.;vec3 col=c*L+sunC*sp*s*nl+gloss*.35*skyBase(reflect(-V,n))*pow(1.-max(dot(n,V),0.),4.)*v.r+em*(emit>0.?1.:v.r);
 if(blastN>0){ // spells: a flash on the stone, then soot and embers in the joints. blastP: place, size. blastB: light, soot, embers
  vec2 z1=texture(noiseT,w/11.+.2).rg;float z2=texture(noiseT,w/3.7).g;
  for(int i=0;i<blastN;i++){vec3 q=blastP[i].xyz-P;float l=length(q);if(l>190.)continue;vec4 b=blastB[i];float s=blastP[i].w,k=smoothstep(s,s*.42,l+(z1.x-.5)*s*.95+(z2-.5)*s*.3);col*=1.-.86*k*b.y;
   col+=vec3(1.,.27,.045)*b.z*k*(smoothstep(.055,.0,abs(z2-.5))*3.2+smoothstep(.45,.15,t.a+z1.y*.3)*1.6+.25*z2);
   col+=c*vec3(1.,.50,.19)*b.x*(.22+.78*max(dot(n,q/max(l,.4)),0.))/(1.+l*l/260.);}}
 float f=fogAmount(eye,P);col=mix(col,fogColor(-V),f*fogP.w);o=vec4(col,al);}`;

const WATERV=`#version 300 es
uniform mat4 VP;uniform vec3 eye;uniform float level;out vec3 P;void main(){vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;P=vec3(eye.xy+a*14000.,level);gl_Position=VP*vec4(P,1);}`;
const WATERF=`#version 300 es
precision highp float;precision highp sampler3D;in vec3 P;uniform vec3 eye;uniform sampler2D mirT;uniform float mirOn;uniform vec2 size;out vec4 o;${AIR}${LIT}
void main(){vec3 V=eye-P;float D=length(V);V/=D;vec2 a=vec2(0);float k=1./(1.+D/900.);vec2 e=vec2(.004,0);
 for(int i=0;i<3;i++){float s=i==0?1./210.:i==1?1./61.:1./17.;vec2 q=P.xy*s*(i==1?vec2(1,1.3):vec2(1.2,1))+time*(i==0?vec2(.008,.005):i==1?vec2(-.013,.017):vec2(.03,-.022));float h=texture(noiseT,q).g;a+=vec2(texture(noiseT,q+e).g-h,texture(noiseT,q+e.yx).g-h)/e.x*(i==0?.022:i==1?.020*(.3+.7*k):.022*k);}
 vec3 n=normalize(vec3(-a*.5*mix(.45,1.,k),1.));float fr=.02+.98*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);R.z=abs(R.z);vec3 r=skyBase(R);float ry=smoothstep(.0,.25,R.z);vec2 cq=R.xy*(5200./(R.z+.06))/21000.+time*vec2(.0011,.0005);float cn=texture(noiseT,cq).r*.7+texture(noiseT,cq*3.7+.4).r*.3;r=mix(r,mix(skyH,skyT,.3)*.6+sunC*.05,smoothstep(mix(.68,.34,cloud),mix(.9,.6,cloud),cn)*.6*ry);
 if(mirOn>.5){vec2 q=gl_FragCoord.xy/size+n.xy*vec2(.9,1.5)*mix(.25,1.,k)*vec2(1.,1.);vec4 m=texture(mirT,clamp(q,.002,.998));r=mix(r,m.rgb,m.a);}
 float s=shadow(P,vec3(0,0,1),4.)*cloudShade(P);vec3 H=normalize(V+sunD);float g=pow(max(dot(n,H),0.),mix(900.,260.,k))*fr;vec3 deep=(vec3(.012,.026,.028)*(sunC*.35*max(sunD.z,.1)*s+skyT+skyH*.6));
 vec3 c=mix(deep,r,fr)+sunC*g*s*26.;c=mix(c,fogColor(-V),fogAmount(eye,P)*fogP.w);o=vec4(c,1);}`;

const TREEV=`#version 300 es
layout(location=0)in vec4 t;uniform mat4 VP;uniform vec3 eye;out vec3 P,N;out float K;
void main(){int i=gl_VertexID;int layer=i/18,s=(i%18)/3,c=i%3;float f=fract(sin(dot(t.xy,vec2(12.9,78.2)))*43758.5);float a=6.2832*(float(s+(c==2?1:0))+f*3.+float(layer)*.5)/6.;float b=.14+.24*float(layer);float r=t.w*(.215-.052*float(layer))*(.8+.5*f);
 vec3 q=c==0?vec3(0,0,min(1.,b+.44)*t.w):vec3(cos(a)*r,sin(a)*r,(b-.06*float((s+c)%2))*t.w);P=t.xyz+q;N=c==0?vec3(0,0,1):normalize(vec3(cos(a),sin(a),.45));K=c==0?1.:.35;gl_Position=VP*vec4(P,1);}`;
const TREEF=`#version 300 es
precision highp float;precision highp sampler3D;in vec3 P,N;in float K;uniform vec3 eye;uniform float clipZ,bare;out vec4 o;${AIR}${LIT}
void main(){if(P.z<clipZ)discard;vec3 n=normalize(N);vec3 V=eye-P;float D=length(V);V/=D;vec4 z=texture(noiseT,P.xy/9.+P.z/7.);vec3 c=mix(vec3(.012,.022,.010),vec3(.035,.05,.018),z.g)*(.4+K);c=mix(c,vec3(.6,.65,.75),snow*smoothstep(.4,.6,z.r+K*.2)*.8);if(bare>.5)c=vec3(.085,.105,.075)*(.5+.7*K);
 vec3 col=c*(sunC*max(dot(n,sunD)*.7+.3,0.)*cloudShade(P)+mix(skyH,skyT,.5+.5*n.z)*(.35+.65*K));o=vec4(mix(col,fogColor(-V),fogAmount(eye,P)*fogP.w),1);}`;

const GRASSV=`#version 300 es
uniform mat4 VP;uniform vec3 eye;uniform highp usampler2D gndT;uniform vec4 gnd;uniform float time,span;uniform int side;uniform highp sampler2D noiseT;out vec3 P,N;out vec2 K;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){int id=gl_InstanceID,v=gl_VertexID;float st=span/float(side);vec2 c=floor(eye.xy/st)+vec2(id%side,id/side)-float(side/2);vec2 r=vec2(h(c*.13),h(c*.17+4.));vec2 q=(c+r)*st;gl_Position=vec4(2,2,2,1);P=vec3(0);N=vec3(0,0,1);K=vec2(0);
 vec2 g=(q-gnd.xy)/gnd.z-.5;ivec2 i=ivec2(floor(g));if(i.x<1||i.y<1||i.x>textureSize(gndT,0).x-3||i.y>textureSize(gndT,0).y-3)return;
 uint a=texelFetch(gndT,i,0).r,b=texelFetch(gndT,i+ivec2(1,0),0).r,d=texelFetch(gndT,i+ivec2(0,1),0).r,e=texelFetch(gndT,i+1,0).r;if(a==0u||b==0u||d==0u||e==0u)return;vec4 z=vec4(a,b,d,e)/100.-200.;vec2 f=fract(g);
 float slope=max(abs(z.y-z.x),abs(z.z-z.x))/gnd.z;float dens=texture(noiseT,q/130.+.4).g;if(slope>.55||h(c*.31)>smoothstep(.30,.62,dens)*.9+.12)return;
 float Z=mix(mix(z.x,z.y,f.x),mix(z.z,z.w,f.x),f.y);float D=distance(q,eye.xy);float grow=smoothstep(span*.5,span*.32,D);if(grow<=0.)return;
 float ang=h(c*.7)*6.2832+float(v/3)*2.1,H=(.45+.95*h(c*.9))*(.5+dens)*grow,W=.045+.03*r.x;vec2 s=vec2(cos(ang),sin(ang));int k=v%3;float wind=sin(time*1.6+q.x*.21+q.y*.13)*.5+sin(time*2.9+q.x*.6)*.2;
 vec2 lean=vec2(h(c*1.3)-.5,h(c*1.7)-.5)*.7+vec2(.25,.12)*wind;vec2 o2=(vec2(h(c*2.+float(v/3)),h(c*2.3+float(v/3)))-.5)*.5;P=vec3(q+o2,Z-.05)+(k==2?vec3(lean*H,H):vec3(s*(k==0?-W:W),0));N=normalize(vec3(s.yx*vec2(-1,1)*.35,1));K=vec2(k==2?1.:0.,r.y);gl_Position=VP*vec4(P,1);}`;
const GRASSF=`#version 300 es
precision highp float;precision highp sampler3D;in vec3 P,N;in vec2 K;uniform vec3 eye;out vec4 o;${AIR}${LIT}
void main(){vec3 c=mix(vec3(.19,.20,.085),vec3(.50,.43,.22),K.y*.7+K.x*.25)*(.35+.75*K.x);c*=c;c=mix(c,vec3(.7,.75,.82),snow*.65*K.x);vec3 V=normalize(eye-P);vec2 v=vol(P+vec3(0,0,3));float s=shadow(P,N,3.)*cloudShade(P);float back=pow(max(dot(-V,sunD),0.),4.);
 vec3 col=c*1.4*(sunC*s*(max(sunD.z,0.)*.6+.25+back*1.4)+mix(skyH,skyT,.7)*mix(.04,1.,v.r)*1.1+vec3(1.,.52,.18)*lampK*v.g);o=vec4(mix(col,fogColor(-V),fogAmount(eye,P)*fogP.w),1);}`;

// lamps and torches: soft discs that face you. Birds, snowflakes and dust are worked out from their number alone
const GLOWV=`#version 300 es
layout(location=0)in vec3 t;uniform mat4 VP;uniform vec3 eye,right,up;uniform float time;out vec2 q;out float F;void main(){int c=gl_VertexID%6;vec2 a=c==0?vec2(-1,-1):c==1||c==3?vec2(1,-1):c==2||c==5?vec2(-1,1):vec2(1,1);if(c==4)a=vec2(1,1);q=a;float r=fract(sin(dot(t.xy,vec2(12.9,78.2)))*43758.5);F=.8+.13*sin(time*9.+r*60.)+.1*sin(time*17.3+r*90.);vec3 d=normalize(eye-t);vec3 p=t+d*.9+(right*a.x+up*a.y)*(2.6+distance(eye,t)*.006);gl_Position=VP*vec4(p,1);}`;
const GLOWF=`#version 300 es
precision highp float;in vec2 q;in float F;uniform float lampK;out vec4 o;void main(){float r=dot(q,q);if(r>1.)discard;float g=pow(1.-r,3.)*.30+exp(-r*110.)*5.;o=vec4(vec3(1.,.55,.2)*g*F*lampK,0);}`;
const DUSTV=`#version 300 es
uniform mat4 VP;uniform vec3 eye;uniform float time,snow,px;out float A;float h(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float i=float(gl_VertexID);float B=snow>.5?70.:46.;vec3 r=vec3(h(i),h(i+.37),h(i+.71));vec3 v=snow>.5?vec3(2.2+r.x*2.,1.2,-4.2-r.y*2.6):vec3(.5+r.x*.5,.3,.12*sin(i));vec3 p=r*B*7.+v*time+vec3(sin(time*.7+i),cos(time*.6+i*1.3),sin(time*.4+i))*.5;p=mod(p-eye,B)-B*.5+eye;float d=distance(p,eye);A=smoothstep(B*.5,B*.2,d)*smoothstep(1.,3.,d)*(snow>.5?.8:.10+.25*r.z*r.z);gl_Position=VP*vec4(p,1);gl_PointSize=clamp((snow>.5?.075+.05*r.x:.028)*px/d,1.2,snow>.5?9.:3.5);}`;
const DUSTF=`#version 300 es
precision highp float;in float A;uniform vec3 sunC,skyH,skyT;uniform float snow;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=A*smoothstep(1.,.2,r);o=snow>.5?vec4((sunC*.25+skyH+skyT)*.62*a,a):vec4(sunC*.35*a,0);}`;
const BIRDV=`#version 300 es
uniform mat4 VP;uniform float time;out float s;float h(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float i=float(gl_InstanceID);bool owl=i<14.;vec3 c=owl?vec3(-755,118,300.+h(i)*70.):vec3(-130,60,330.+h(i)*120.);float R=(owl?45.:150.)+h(i+.3)*(owl?120.:260.),w=(owl?.16:.09)*(h(i+.6)>.5?1.:-1.)*(.8+h(i+.9)*.5),a=time*w+i*2.4;vec3 p=c+vec3(cos(a)*R,sin(a)*R*.8,sin(a*2.+i)*14.);vec3 f=vec3(-sin(a),cos(a)*.8,0)*sign(w);f=normalize(f);vec3 r=vec3(f.y,-f.x,0);
 float gl=smoothstep(-.2,.5,sin(time*.5+i*3.));float fl=sin(time*(owl?8.:11.)+i*5.)*.75*gl+.18;int v=gl_VertexID;float z=owl?2.2:1.5;float sd=v<3?1.:-1.;int k=v%3;vec3 q=k==0?f*.5:k==1?-f*.55:r*sd*cos(fl)*1.35+vec3(0,0,sin(fl)*1.35)-f*.25;s=k==2?1.:.5;gl_Position=VP*vec4(p+q*z,1);}`;
const BIRDF=`#version 300 es
precision highp float;in float s;uniform vec3 skyH;out vec4 o;void main(){o=vec4(skyH*.09*s+.006,1);}`;

// half-size pass: darkening in corners (r) and how much of the air in front of a pixel is in sunlight (g)
const AIRF=`#version 300 es
precision highp float;in vec2 uv;uniform highp sampler2D depT;uniform mat4 INV;uniform vec3 eye;uniform vec2 pxl;uniform float foc,aoOn,rayOn,near;uniform highp sampler2DShadow shF;uniform mat4 SF;out vec4 o;
vec3 at(vec2 q){vec4 h=INV*vec4(q*2.-1.,texture(depT,q).r*2.-1.,1);return h.xyz/h.w;}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float z=texture(depT,uv).r;vec3 P=at(uv);float j=ign(gl_FragCoord.xy);vec3 v=P-eye;float D=length(v);float ao=1.;
 if(aoOn>.5&&z<1.&&D<600.){vec3 a=at(uv+vec2(pxl.x,0))-P,a2=P-at(uv-vec2(pxl.x,0)),b=at(uv+vec2(0,pxl.y))-P,b2=P-at(uv-vec2(0,pxl.y));a=dot(a,a)<dot(a2,a2)?a:a2;b=dot(b,b)<dot(b2,b2)?b:b2;vec3 n=normalize(cross(a,b));if(dot(n,v)>0.)n=-n;
  float s=0.,R=3.2+D*.012,r=clamp(foc*R/D,4.*pxl.y,.16);for(int k=0;k<10;k++){float t=(float(k)+j)*2.4,q=r*sqrt((float(k)+.6)/10.);vec3 w=at(uv+vec2(cos(t)*pxl.x/pxl.y,sin(t))*q)-P;float l=length(w)+1e-4;s+=max(0.,dot(w,n)/l-.1)*smoothstep(R*1.6,R*.3,l);}ao=1.-min(.85,s/10.*2.3);ao=mix(ao,1.,smoothstep(250.,600.,D));}
 float g=0.;if(rayOn>.5){float L=min(D,1500.);const int K=22;for(int k=0;k<K;k++){float f=(float(k)+j)/float(K);f*=f;vec3 q=(SF*vec4(eye+v/D*L*f,1)).xyz;float s=any(greaterThan(abs(q-.5),vec3(.495)))?1.:texture(shF,q);g+=s*2.*sqrt(f)/float(K);}}
 o=vec4(ao,g,min(D,60000.),1);}`;
const BLURF=`#version 300 es
precision highp float;in vec2 uv;uniform highp sampler2D srcT;uniform vec2 pxl;out vec4 o;void main(){vec4 c=texture(srcT,uv);vec2 s=vec2(0);float w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec4 q=texture(srcT,uv+(vec2(x,y)+.5)*pxl);float k=exp(-abs(q.b-c.b)/(c.b*.03+.4));s+=q.rg*k;w+=k;}o=vec4(w>0.?s/w:c.rg,c.b,1);}`;
const DOWNF=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D srcT;uniform vec2 pxl;uniform float first;out vec4 o;vec3 g(vec2 d){vec3 c=min(texture(srcT,uv+d*pxl).rgb,vec3(30.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,2.2,l);}return c;}
void main(){o=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.2+g(vec2(0))*.2,1);}`;
const FINALF=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D srcT,airT,bloomT;uniform vec3 sunD,sunC,skyG,grade;uniform vec2 ray;uniform mat3 view;uniform float expo,rays,time,vig,sat,fadeIn,heat;uniform vec4 fx,wave;out vec4 o;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hs(float n){return fract(sin(n*91.345)*47453.55);}
void main(){vec2 at=uv;if(wave.w>0.){vec2 z=vec2(ray.x/ray.y,1.),q=(uv-wave.xy)*z;float l=length(q),k=(l-wave.z)/(wave.z*.16+.012);at-=q/max(l,1e-3)/z*exp(-k*k)*wave.w;}vec3 c=texture(srcT,at).rgb;vec2 m=(uv-.5)*vec2(ray.x/ray.y,1.);float R=length(m);
 if(fx.w>.01){float k=fx.w*smoothstep(.36,1.05,R)*.062;float j=ign(gl_FragCoord.xy);vec3 s=c;for(int i=1;i<8;i++){float t=(float(i)+j-.5)/7.;s+=min(texture(srcT,uv-(uv-.5)*k*t*2.).rgb,vec3(30.))*mix(vec3(1),mix(vec3(1.5,1.,.5),vec3(.5,1.,1.5),t),min(.85,fx.w*.45));}c=s/8.;}vec4 a=texture(airT,uv);c*=mix(1.,a.r,.85);vec3 d=normalize(view*vec3((uv*2.-1.)*ray,1.));float s=max(dot(d,sunD),0.);float len=1.-exp(-a.b/520.);c+=(sunC*.055+skyG*.06)*rays*len*a.g*(.25+1.5*pow(s,3.)+2.4*pow(s,24.));
 c+=texture(bloomT,uv).rgb*.16;c*=expo;float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,sat*(1.-.9*fx.z))*grade;
 if(fx.x>.01){float a=atan(m.y,m.x)*74.,i=floor(a),q=hs(i+.5);float p=fract(q*7.+time*(1.1+q*1.6)-R*.55);float w=smoothstep(.34,.0,abs(fract(a)-.5))*smoothstep(.0,.08,p)*smoothstep(.34,.08,p)*step(.80,hs(i+floor(q*7.+time*(1.1+q*1.6)-R*.55)*3.7));c+=(l*.28+.05)*w*fx.x*smoothstep(.46,1.05,R)*.6;}if(heat>.004){float g=atan(m.y,m.x),n=sin(g*9.+time*7.)*.5+sin(g*23.-time*17.)*.3+sin(g*47.+time*31.)*.2;c+=vec3(1.,.30,.05)*heat*smoothstep(.50-.07*n,1.2,R)*(.19+.09*n);}c=aces(c);vec2 q=uv-.5;c*=1.-vig*dot(q,q)*1.25;c*=1.-smoothstep(.95-.95*fx.y,1.6-1.0*fx.y,R*1.15)*min(1.,fx.y*3.);c=pow(c,vec3(1./2.2));c+=(ign(gl_FragCoord.xy+fract(time)*61.)-.5)*.018;o=vec4(c*fadeIn,1);}`;
