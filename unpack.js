// Unpacks one building away from the page's own thread. The file is a JSON string: base64 of gzip, holding differences between neighbouring vertices byte by byte.
const T=new Uint8Array(256);[...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c,i)=>T[c.charCodeAt(0)]=i);
async function plain(o){let e=o.length-1;while(o[e]===34||o[e]===61||o[e]<33)e--;const r=new Uint8Array(Math.floor(e*3/4));for(let i=1,k=0;i<=e;i+=4){const v=T[o[i]]<<18|T[o[i+1]]<<12|(i+2<=e?T[o[i+2]]:0)<<6|(i+3<=e?T[o[i+3]]:0);r[k++]=v>>16;if(k<r.length)r[k++]=v>>8;if(k<r.length)r[k++]=v}
 return new Uint8Array(await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
onmessage=async({data:{id,buf,m,raw}})=>{try{const b=await plain(new Uint8Array(buf));if(raw){postMessage({id,b:b.buffer},[b.buffer]);return}
 const nv=m.nv,ni=m.ni,V=new Uint16Array(nv*8),I=new Uint32Array(ni);for(let k=0;k<7;k++){let a=0;const lo=k*nv,hi=(k+7)*nv;for(let i=0;i<nv;i++){a=a+b[lo+i]+(b[hi+i]<<8)&65535;V[i*8+k]=a}}
 const x0=14*nv,x1=x0+ni,x2=x1+ni,done=new Set(),feel=[];
 for(const bl of m.blocks)for(const [v0,,i0,n] of bl[2]){if(done.has(i0))continue;done.add(i0);let hw=0;for(let i=i0;i<i0+n;i++){const v=hw-(b[x0+i]|b[x1+i]<<8|b[x2+i]<<16);if(v===hw)hw++;I[i]=v+v0}}
 for(const bl of m.blocks){const [v0,n,i0,k]=bl[2][1],p=new Uint16Array(n*3);for(let i=0;i<n;i++)for(let a=0;a<3;a++)p[i*3+a]=V[(v0+i)*8+a];const t=n<65536?new Uint16Array(k):new Uint32Array(k);for(let i=0;i<k;i++)t[i]=I[i0+i]-v0;feel.push([p,t])}      // the middle level is also what you walk on
 postMessage({id,V,I,feel},[V.buffer,I.buffer,...feel.flatMap(f=>[f[0].buffer,f[1].buffer])])}catch(e){postMessage({id,err:String(e)})}};
