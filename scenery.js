/* scenery.js — draws the country that land.js lays out: ground, grass, flowers, trees, rocks, water, sky, clouds, shadows.
   Everything here is made by the game itself when it starts: no picture files, no models.
   DGScenery(o) returns S. The game calls S.update(dt, state) each frame, then S.render().                               */
(function(root){
'use strict';
root.DGScenery=function(o){
var THREE=o.THREE, renderer=o.renderer, scene=o.scene, camera=o.camera, sun=o.sun, skyG=o.skyG, G=root.DGLand.geo, S={};
var clamp=G.clamp, sstep=G.sstep, mix=G.mix, gn=G.gn, h3=G.h3, PI=Math.PI, GL2=renderer.capabilities.isWebGL2;
var V3=THREE.Vector3, V4=THREE.Vector4, V2=THREE.Vector2;

/* ---------- how much to draw. Auto starts from a guess and then watches the clock ---------- */
var TIERS={
 low:   {dpr:1.0, leaf:128,R:0.95,grass:0,    grassR:6, grass2:3200, grass2R:27, flowers:300, itemR:64, treeR:46, giantR:85, farR:680, shadow:0,   shadowR:40,cloud:384, post:0,simple:1,fine:0,haze:0.62},
 medium:{dpr:1.25,leaf:128,R:1.15,grass:5500, grassR:11,grass2:15000,grass2R:46, flowers:1500,itemR:100,treeR:75, giantR:140,farR:1200,shadow:1024,shadowR:46,cloud:768, post:0,simple:0,fine:0,haze:0.86},
 high:  {dpr:1.5, leaf:64, R:1.2, grass:15000,grassR:15.5,grass2:46000,grass2R:74,flowers:4000,itemR:140,treeR:110,giantR:210,farR:1650,shadow:2048,shadowR:62,cloud:2048,post:1,simple:0,fine:1,haze:1},
 ultra: {dpr:2.0, leaf:64, R:1.5, grass:30000,grassR:21,grass2:95000,grass2R:108,flowers:7500,itemR:170,treeR:150,giantR:300,farR:2200,shadow:4096,shadowR:84,cloud:2048,post:1,simple:0,fine:1,haze:1.15}
};
var Q={}, tierName='high'; S.TIERS=TIERS; S.Q=Q;
function useTier(n){ tierName=n; for(var k in TIERS[n])Q[k]=TIERS[n][k]; if(!GL2){ Q.cloud=0; Q.post=0; } S.tier=n; }
useTier(TIERS[o.tier]?o.tier:'high');

/* ---------- textures, all painted here ---------- */
var P8=new Uint8Array(1024), GA=new Float32Array(256), GB=new Float32Array(256);
(function(){ var i; for(i=0;i<256;i++){ P8[i]=i; var a=h3(i,3,77)*PI*2; GA[i]=Math.cos(a); GB[i]=Math.sin(a); } for(i=255;i>0;i--){ var j=(h3(i,9,78)*(i+1))|0, t=P8[i]; P8[i]=P8[j]; P8[j]=t; } for(i=256;i<1024;i++)P8[i]=P8[i&255]; })();
function pn(x,y,p,sd){ var xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi, x1=((xi+1)%p+p)%p, y1=((yi+1)%p+p)%p; xi=(xi%p+p)%p; yi=(yi%p+p)%p; sd=sd||0;   // noise that tiles every p
  var u=xf*xf*xf*(xf*(xf*6-15)+10), v=yf*yf*yf*(yf*(yf*6-15)+10), a=P8[xi+sd]+0, b=P8[x1+sd], g=P8[a+yi], h=P8[a+y1], k=P8[b+yi], l=P8[b+y1];
  var n0=GA[g]*xf+GB[g]*yf, n1=GA[h]*xf+GB[h]*(yf-1), n2=GA[k]*(xf-1)+GB[k]*yf, n3=GA[l]*(xf-1)+GB[l]*(yf-1); var q=n0+u*(n2-n0), r=n1+u*(n3-n1); return (q+v*(r-q))*1.5; }
function pfbm(x,y,p,oct,sd,g){ var a=0,b=0.5,i; g=g||0.5; for(i=0;i<oct;i++){ a+=b*pn(x,y,p,(sd+i*37)&255); b*=g; x*=2; y*=2; p*=2; } return a; }
function worley(x,y,p,sd){ var xi=Math.floor(x), yi=Math.floor(y), d1=9, d2=9, i, j; for(j=-1;j<=1;j++)for(i=-1;i<=1;i++){ var cx=((xi+i)%p+p)%p, cy=((yi+j)%p+p)%p, dx=xi+i+h3(cx,cy,sd)-x, dy=yi+j+h3(cx,cy,sd+1)-y, d=dx*dx+dy*dy; if(d<d1){ d2=d1; d1=d; } else if(d<d2)d2=d; } worley.f2=Math.sqrt(d2); return Math.sqrt(d1); }
function stretch(a){ var lo=1e9, hi=-1e9, i; for(i=0;i<a.length;i++){ if(a[i]<lo)lo=a[i]; if(a[i]>hi)hi=a[i]; } for(i=0;i<a.length;i++)a[i]=(a[i]-lo)/(hi-lo); return a; }
function dataTex(d,w,h,near){ var t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.UnsignedByteType); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=near?THREE.NearestFilter:THREE.LinearFilter; t.minFilter=near?THREE.NearestFilter:THREE.LinearMipmapLinearFilter; t.generateMipmaps=!near; t.anisotropy=near?1:Math.min(8,renderer.capabilities.getMaxAnisotropy()); t.needsUpdate=true; return t; }
var noiT=(function(){ var n=256, A=new Float32Array(n*n), B=new Float32Array(n*n), C=new Float32Array(n*n), d=new Uint8Array(n*n*4), i, j, k;
  for(j=0;j<n;j++)for(i=0;i<n;i++){ k=j*n+i; A[k]=pfbm(i/n*4,j/n*4,4,6,1); B[k]=pfbm(i/n*8,j/n*8,8,5,90); C[k]=-(worley(i/n*9,j/n*9,9,5)*0.7+worley(i/n*22,j/n*22,22,6)*0.3); }
  stretch(A); stretch(B); stretch(C); for(k=0;k<n*n;k++){ d[k*4]=A[k]*255; d[k*4+1]=B[k]*255; d[k*4+2]=C[k]*255; d[k*4+3]=h3(k,1,2)*255; } return dataTex(d,n,n); })();
var detT=(function(){ var n=Q.simple?256:512, d=new Uint8Array(n*n*4), cv=document.createElement('canvas'), i, j, k; cv.width=cv.height=n; var x=cv.getContext('2d'); x.fillStyle='#6a6a6a'; x.fillRect(0,0,n,n);   // r grass from above · g soil and pebbles · b rock · a sand ripples
  for(i=0;i<n*22;i++){ var px=h3(i,1,31)*n, py=h3(i,2,31)*n, a=h3(i,3,31)*PI*2, l=(4+h3(i,4,31)*11)*n/512, v=(40+Math.pow(h3(i,5,31),1.4)*190)|0; x.strokeStyle='rgba('+v+','+v+','+v+',0.75)'; x.lineWidth=(0.7+h3(i,6,31)*1.1)*n/512;
    for(var ox=-1;ox<=1;ox++)for(var oy=-1;oy<=1;oy++){ var sx=px+ox*n, sy=py+oy*n; if(sx<-20||sx>n+20||sy<-20||sy>n+20)continue; x.beginPath(); x.moveTo(sx,sy); x.quadraticCurveTo(sx+Math.cos(a)*l*0.5,sy+Math.sin(a)*l*0.5,sx+Math.cos(a+0.5)*l,sy+Math.sin(a+0.5)*l); x.stroke(); } }
  var gr=x.getImageData(0,0,n,n).data, So=new Float32Array(n*n), Ro=new Float32Array(n*n);
  for(j=0;j<n;j++)for(i=0;i<n;i++){ k=j*n+i; var u=i/n, w=j/n, w1=worley(u*26,w*26,26,41), peb=Math.max(0,1-w1*2.3), r1=pfbm(u*6,w*6,6,5,60,0.55);
    So[k]=pfbm(u*16,w*16,16,4,20,0.6)*0.9+(peb>0?peb*(0.3+0.9*(h3(Math.floor(u*26),Math.floor(w*26),44)-0.4)):0);
    var cr=worley(u*5+r1*0.35,w*5+pn(u*6,w*6,6,9)*0.35,5,51), e=worley.f2-cr; Ro[k]=(1-Math.abs(r1)*1.7)*0.55+Math.min(0.32,e*1.1)+pfbm(u*32,w*32,32,3,77)*0.4; }
  stretch(So); stretch(Ro);
  for(j=0;j<n;j++)for(i=0;i<n;i++){ k=j*n+i; d[k*4]=gr[k*4]; d[k*4+1]=So[k]*255; d[k*4+2]=Ro[k]*255; d[k*4+3]=255*(0.5+0.5*Math.sin(PI*2*(j/n*14+1.5*pfbm(i/n*3,j/n*3,3,3,12)))); }
  return dataTex(d,n,n); })();
var wavT=(function(){ var n=256, H=new Float32Array(n*n), d=new Uint8Array(n*n*4), i, j, k; for(j=0;j<n;j++)for(i=0;i<n;i++)H[j*n+i]=pfbm(i/n*7,j/n*7,7,5,130,0.52); stretch(H);
  for(j=0;j<n;j++)for(i=0;i<n;i++){ k=j*n+i; var a=(H[j*n+((i+1)&255)]-H[j*n+((i+255)&255)])*9, b=(H[((j+1)&255)*n+i]-H[((j+255)&255)*n+i])*9; d[k*4]=clamp(128-a*127,0,255); d[k*4+1]=clamp(128-b*127,0,255); d[k*4+2]=H[k]*255; d[k*4+3]=255; } return dataTex(d,n,n); })();
var whiteT=dataTex(new Uint8Array([255,255,255,255]),1,1,true);
S.noise=noiT; S.detail=detT;

/* ---------- light, air and weather shared by everything ---------- */
function F(){ return new Float32Array(arguments); }
var U={ uT:{value:0}, uCam:{value:new V3()}, uSunD:{value:F(0,1,0)}, uSunC:{value:F(1,1,1)}, uSky:{value:F(0.6,0.6,0.6)}, uGnd:{value:F(0.4,0.3,0.2)}, uWind:{value:new V4(1,0,0.5,0)}, uNoi:{value:noiT}, uDet:{value:detT},
  uShM:{value:whiteT}, uShX:{value:new THREE.Matrix4()}, uShK:{value:new V4(0,1/2048,0.0006,60)}, uClo:{value:new V4(0,0,0.4,0.5)}, uPt:{value:[new V4(0,-99,0,1),new V4(0,-99,0,1),new V4(0,-99,0,1),new V4(0,-99,0,1)]}, uPtC:{value:[new V3(),new V3(),new V3(),new V3()]},
  uPl:{value:new V4(0,0,0,1)}, uCmp:{value:new V4(0,0,1,0)}, uHol:{value:new V4(G.HOLE.x,G.HOLE.z,G.HOLE.r,0)}, uNight:{value:0}, uGO:{value:new V2()},
  fTop:{value:F(0,0,0)}, fHor:{value:F(0,0,0)}, fWarm:{value:F(0,0,0)}, fGlow:{value:F(0,0,0)}, fSunD:{value:F(0,1,0)}, fP:{value:F(1/2600,0,0.1,0)}, fQ:{value:F(0,0,0,0)} };   // fP: haze, low mist, how fast the mist thins with height, its floor · fQ: warmth, twilight band, glow, inside
S.U=U;
var FOG_LIB=[
'uniform vec3 fTop,fHor,fWarm,fGlow,fSunD; uniform vec4 fP,fQ;',
'vec3 dgSky(vec3 d){ float hh=clamp(d.y,0.,1.); vec3 c=mix(fHor,fTop,pow(hh,.45)); vec2 hz=normalize(d.xz+vec2(1e-5)),sz=normalize(fSunD.xz+vec2(1e-5)); float az=max(dot(hz,sz),0.); return mix(c,fWarm,fQ.x*az*az*exp(-hh*4.)); }',
'vec3 dgFog(vec3 col,vec3 off){ float d=length(off); vec3 v=off/max(d,.001);',
'  float f=1.-exp(-pow(d*fP.x,1.45));',
'  float dy=off.y; float y0=max((cameraPosition.y-fP.w)*fP.z,-3.),y1=max((cameraPosition.y+dy-fP.w)*fP.z,-3.); float od=fP.y*d*(abs(y1-y0)<.001?exp(-y0):(exp(-y0)-exp(-y1))/(y1-y0)); f=1.-(1.-f)*exp(-od);',
'  vec3 fc=dgSky(vec3(v.x,max(v.y,0.)*.4+.015,v.z)); float sd=max(dot(v,fSunD),0.); fc+=fGlow*fQ.z*(pow(sd,5.)*.26+pow(sd,24.)*.2);',
'  return mix(col,fc,clamp(f,0.,1.)); }'].join('\n');
// the same air for all the ordinary materials in the game: swap three.js's fog for ours
(function(){ var C=THREE.ShaderChunk, L=THREE.ShaderLib, k;
  C.fog_pars_vertex='#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
  C.fog_vertex='#ifdef USE_FOG\n vFogW=(vec4(mvPosition.xyz,0.0)*viewMatrix).xyz;\n#endif';
  C.fog_pars_fragment='#ifdef USE_FOG\n varying vec3 vFogW; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;\n'+FOG_LIB+'\n#endif';
  C.fog_fragment='#ifdef USE_FOG\n gl_FragColor.rgb=dgFog(gl_FragColor.rgb,vFogW);\n#endif';
  for(k in L){ var u=L[k].uniforms; if(u&&u.fogColor)['fTop','fHor','fWarm','fGlow','fSunD','fP','fQ'].forEach(function(n){ u[n]={value:U[n].value}; }); } })();   // plain typed arrays are shared by reference, so one write reaches every material
var LIB=[
'uniform float uT,uNight; uniform vec2 uGO; uniform vec3 uSunD,uSunC,uSky,uGnd; uniform vec4 uWind,uClo,uShK,uPl,uCmp,uHol; uniform sampler2D uNoi; uniform vec4 uPt[4]; uniform vec3 uPtC[4];',
FOG_LIB,
'float cloudAmt(vec2 p){ p+=uClo.xy; float a=texture2D(uNoi,p/11500.).r*.66+texture2D(uNoi,p/4100.+.37).g*.34; return smoothstep(1.-uClo.z,1.-uClo.z+.30,a); }',
'float cloudHeap(vec2 p){ float c=cloudAmt(p); if(c<.02)return 0.; float w=clamp((texture2D(uNoi,(p+uClo.xy)/8600.+.13).b-.35)*2.,0.,1.); return clamp(c+w*(2.-w)*.62-.62,0.,1.); }',
'float cloudShade(vec3 w){ vec2 p=w.xz+uSunD.xz/max(uSunD.y,.2)*(1050.-w.y); return 1.-uClo.w*smoothstep(.10,.45,cloudHeap(p)); }',
'vec3 ptLight(vec3 w,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 d=uPt[i].xyz-w; float l=length(d); if(l<uPt[i].w){ float f=1.-l/uPt[i].w; s+=uPtC[i]*f*f*(.35+.65*max(dot(n,d/max(l,.01)),0.)); } } return s; }'].join('\n');
var SHLIB=[
'uniform sampler2D uShM; uniform mat4 uShX;',
'float shD(vec2 u){ return dot(texture2D(uShM,u),vec4(1./16777216.,1./65536.,1./256.,1.)*(255./256.)); }',
'float sunShadow(vec3 w,vec3 n){ if(uShK.x<.01)return 1.; float gz=1.-max(dot(n,uSunD),0.); vec4 c=uShX*vec4(w+n*(2.*uShK.w*uShK.y)*(1.1+2.4*gz*gz),1.); vec3 p=c.xyz/c.w; if(p.x<.003||p.x>.997||p.y<.003||p.y>.997||p.z>1.)return 1.; float z=p.z-uShK.z,e=uShK.y;',
'  vec2 q=p.xy/e-.5,f=fract(q); vec2 b=(floor(q)+.5)*e; float s=0.;',
'#ifdef FINE',
'  float a00=step(z,shD(b+vec2(-e,-e))),a10=step(z,shD(b+vec2(0.,-e))),a20=step(z,shD(b+vec2(e,-e))),a30=step(z,shD(b+vec2(2.*e,-e)));',
'  float a01=step(z,shD(b+vec2(-e,0.))),a11=step(z,shD(b)),a21=step(z,shD(b+vec2(e,0.))),a31=step(z,shD(b+vec2(2.*e,0.)));',
'  float a02=step(z,shD(b+vec2(-e,e))),a12=step(z,shD(b+vec2(0.,e))),a22=step(z,shD(b+vec2(e,e))),a32=step(z,shD(b+vec2(2.*e,e)));',
'  float a03=step(z,shD(b+vec2(-e,2.*e))),a13=step(z,shD(b+vec2(0.,2.*e))),a23=step(z,shD(b+vec2(e,2.*e))),a33=step(z,shD(b+vec2(2.*e,2.*e)));',
'  vec4 r0=vec4(mix(a00,a30,f.x)+a10+a20,mix(a01,a31,f.x)+a11+a21,mix(a02,a32,f.x)+a12+a22,mix(a03,a33,f.x)+a13+a23); s=(mix(r0.x,r0.w,f.y)+r0.y+r0.z)/9.;',
'#else',
'  s=mix(mix(step(z,shD(b)),step(z,shD(b+vec2(e,0.))),f.x),mix(step(z,shD(b+vec2(0.,e))),step(z,shD(b+vec2(e,e))),f.x),f.y);',
'#endif',
'  float ed=length(w.xz-cameraPosition.xz); return mix(1.,s,uShK.x*(1.-smoothstep(uShK.w*.72,uShK.w*.98,ed))); }'].join('\n');
function shader(uni,vs,fs,opt){ opt=opt||{}; var u={}, k; for(k in U)u[k]=U[k]; for(k in uni||{})u[k]=uni[k]; opt.uniforms=u; opt.vertexShader=vs; opt.fragmentShader=fs; opt.extensions={derivatives:true}; opt.defines=opt.defines||{}; if(Q.simple)opt.defines.SIMPLE=1; if(Q.fine)opt.defines.FINE=1; var m=new THREE.ShaderMaterial(opt); mats.push(m); return m; }
var mats=[];

/* ---------- the ground: a quadtree of tiles, fine underfoot and coarse on the horizon, melting from one to the next ---------- */
var ROOT={x:-4946,z:-3196,s:8192}, GRID=32, NV=(GRID+1)*(GRID+1)+4*(GRID+1), nodes={}, pool=[], queue=[], ground=new THREE.Group(); scene.add(ground);
var tileIdx=(function(){ var n=GRID+1, a=[], i, j, k, b=n*n; for(j=0;j<GRID;j++)for(i=0;i<GRID;i++){ k=j*n+i; a.push(k,k+n,k+1, k+1,k+n,k+n+1); }
  for(i=0;i<GRID;i++){ k=i; a.push(k,k+1,b+i, k+1,b+i+1,b+i); k=GRID*n+i; a.push(k,b+n+i,k+1, k+1,b+n+i,b+n+i+1); k=i*n; a.push(k,b+2*n+i,k+n, k+n,b+2*n+i,b+2*n+i+1); k=i*n+GRID; a.push(k,k+n,b+3*n+i, k+n,b+3*n+i+1,b+3*n+i); }   // skirts
  return new THREE.BufferAttribute(new Uint16Array(a),1); })();
var landM=shader({uMR:{value:Q.R},uSnow:{value:268},uGK:{value:new V2(20,80)}},[
 'attribute float aY; attribute vec4 aN,aG,aS,aR; uniform vec3 uCam; uniform float uMR; varying vec3 vW,vN; varying vec4 vG,vS,vR;',
 'void main(){ vec4 w=modelMatrix*vec4(position,1.); float sz=aS.w*255.*64.; float d=length(w.xz-uCam.xz),e=2.*sz*uMR; float k=smoothstep(e*.70,e*.97,d); w.y=mix(w.y,aY,k);',
 ' vW=w.xyz; vW.y+=aN.w*(sz*.021875+1.5); vN=aN.xyz; vG=aG; vS=aS; vR=aR; gl_Position=projectionMatrix*viewMatrix*w; }'].join('\n'),[
 LIB,SHLIB,'uniform sampler2D uDet; uniform float uSnow; uniform vec2 uGK; varying vec3 vW,vN; varying vec4 vG,vS,vR;',
 'vec3 bump(vec3 N,float h,float k){ vec3 sx=dFdx(vW),sy=dFdy(vW),r1=cross(sy,N),r2=cross(N,sx); float det=dot(sx,r1); if(abs(det)<.015*length(sx)*length(sy)+1e-12)return N; vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*k; return normalize((abs(det)+1e-7)*N-g); }',
 'void main(){ float hd=length(vW.xz-uHol.xy); if(hd<uHol.z)discard; vec3 off=vW-cameraPosition; float dist=length(off); vec3 N=normalize(vN); vec2 p=vW.xz; float steep=1.-N.y;',
 ' vec4 d1=texture2D(uDet,p*.21),d2=texture2D(uDet,p*.037+.31); float mac=texture2D(uNoi,p*.0029).r,mc2=texture2D(uNoi,p*.019+.5).g; float fadeD=1.-smoothstep(30.,190.,dist); d1=mix(vec4(.45,.5,.5,.5),d1,fadeD);',
 ' float strat=smoothstep(.12,.26,vR.r-vR.b); float rk=smoothstep(.17,.36,steep+(d2.b-.5)*.16+vR.a*.42);',
 ' float ga=smoothstep(.22,.74,vG.a+(d1.r-.45)*.42+(mc2-.5)*.38)*(1.-rk); ga*=step(.02,vG.a);',
 ' vec3 gc=vG.rgb*(.72+.60*d1.r)*(.80+.40*mac); gc=mix(gc,gc*vec3(1.14,1.02,.80),smoothstep(.45,.8,mc2)*.5); gc*=mix(.60+.25*d1.r,1.,smoothstep(uGK.x,uGK.y,dist));',
 ' float gust=texture2D(uNoi,(p-uGO)*.0062).r; gc*=1.+(gust-.5)*.55*clamp(uWind.z,.25,1.3)*smoothstep(10.,60.,dist)*(1.-smoothstep(500.,1100.,dist));',   // the wind running over the grass, far past where blades are drawn
 ' float sandy=smoothstep(.66,.80,vS.r)*(1.-strat*.0); vec3 sc=vS.rgb*mix(.62+.74*d1.g,.84+.30*d1.a,sandy*.8)*(.86+.28*mac);',
 '#ifndef SIMPLE',
 ' float nd=1.-smoothstep(5.,17.,dist); float gr=texture2D(uDet,p*.93+.17).g; sc*=1.+(gr-.46)*.85*nd*(1.-.6*sandy);',
 '#endif',
 '#ifndef SIMPLE',
 ' if(p.x>1492.&&p.x<2292.+44.*step(-236.,p.y)*step(p.y,100.)&&abs(p.y)<296.&&!(p.y>104.&&p.y<197.)&&ga<.5&&vS.r-vS.b<.145){ vec2 q=p*vec2(3.1,6.2); q.x+=.5*mod(floor(q.y),2.); vec2 f2=abs(fract(q)-.5); float l=1.-smoothstep(.25,.95,fwidth(q.y)); float m=max(smoothstep(.40,.5,f2.x),smoothstep(.34,.5,f2.y)); float b=fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5); sc*=mix(1.,(.84+.40*b)*(1.-.52*m)*1.08,l); }',
 '#endif',
 ' vec3 alb=mix(sc,gc,ga); if(hd<uHol.z+2.){ float hq=1.-smoothstep(uHol.z+.05,uHol.z+.9,hd+(d1.r-.5)*.9); alb=mix(alb,vec3(.115,.075,.045)*(.6+.8*d1.g),hq); }',
 ' float rh=d1.b; if(rk>.01){',
 '#ifndef SIMPLE',
 '  vec3 b=pow(abs(N),vec3(4.)); b/=b.x+b.y+b.z; float ra=texture2D(uDet,vW.zy*vec2(.055,.075)).b*b.x+texture2D(uDet,vW.xy*vec2(.055,.075)).b*b.z+texture2D(uDet,p*.055).b*b.y; float rb=texture2D(uDet,vW.zy*.21).b*b.x+texture2D(uDet,vW.xy*.21).b*b.z+d1.b*b.y; rh=ra*.62+rb*.38;',
 '#else',
 '  rh=d2.b;',
 '#endif',
 '  float ly=(vW.y+(mac-.5)*16.+(d2.b-.5)*3.); float band=texture2D(uNoi,vec2(.37,ly*.0135)).g*.6+texture2D(uNoi,vec2(.71,ly*.047)).r*.4; vec3 rc=vR.rgb*(.56+.80*rh); rc=mix(rc,rc*mix(vec3(.80,.73,.67),vec3(1.05,1.04,1.02),smoothstep(.34,.64,band)),strat); rc=mix(rc,rc*vec3(.80,.86,.92),(1.-strat)*smoothstep(.5,.8,mac)*.6);  if(vR.a>.3){ float bb=texture2D(uNoi,vec2(.13,ly*.026)).r*.65+texture2D(uNoi,vec2(.61,ly*.09)).g*.35; rc=mix(rc,vec3(.70,.37,.29)*(.55+.80*rh),smoothstep(.50,.57,bb)*vR.a*.92); rc=mix(rc,vec3(.95,.90,.80)*(.60+.62*rh),smoothstep(.40,.33,bb)*vR.a*.85); } alb=mix(alb,rc,rk); }',
 ' if(uCmp.w>0.){ float cd=length(p-uCmp.xy)+(mc2-.5)*2.2+(d1.r-.5)*1.4; float tr=(1.-smoothstep(uCmp.z*.55,uCmp.z*1.12,cd))*uCmp.w*(1.-rk); alb=mix(alb,mix(vec3(.30,.225,.15),vec3(.40,.31,.21),d1.g)*(.62+.62*d1.r),tr*.92); alb*=1.-.45*uCmp.w*(1.-smoothstep(.5,1.5,cd-(mc2-.5)*2.)); }',
 ' float sn=smoothstep(uSnow-14.,uSnow+30.,vW.y+(d2.b-.5)*46.+(mac-.5)*110.)*smoothstep(.40,.64,N.y+(d1.b-.5)*.1); alb=mix(alb,vec3(.93,.95,1.)*(.90+.12*d1.a)*mix(.66,1.,step(0.,uSnow)),sn);',
 ' float shore=vW.x<-2900.?.95:-.02; float wetk=smoothstep(shore,shore-.75,vW.y); alb*=1.-.42*wetk;',
 ' float hh=mix(mix(d1.g*.034,d1.r*.018,ga),rh*.42*(1.-.62*vR.a),rk)*(1.-sn*.75);',
 '#ifndef SIMPLE',
 ' if(dist<260.)N=bump(N,hh,1.-smoothstep(60.,260.,dist)); if(rk>.3)N=normalize(N+vec3(texture2D(uNoi,vW.yz*.011).r-.5,0.,texture2D(uNoi,vW.xy*.011+.4).r-.5)*.5*rk);',
 '#endif',
 ' float sh=sunShadow(vW,normalize(vN))*cloudShade(vW); float nl=max(dot(N,uSunD),0.); vec3 l=mix(uGnd,uSky,N.y*.5+.5)*(.80+.2*max(ga,sn*step(uSnow,0.)))+uSunC*nl*sh+ptLight(vW,N);',
 ' vec3 c=alb*l; if(sn>.01||wetk>.2){ vec3 h=normalize(uSunD-off/dist); c+=uSunC*sh*pow(max(dot(N,h),0.),48.)*(.10*sn+.16*wetk); }',
 ' gl_FragColor=vec4(dgFog(c,off),1.); }'].join('\n'),{side:THREE.FrontSide});
S.landMat=landM; S.shader=shader; S.LIB=LIB; S.SHLIB=SHLIB; S.FOG_LIB=FOG_LIB; S.GL2=GL2;
var tmpH=new Float32Array((GRID+3)*(GRID+3));
function newTile(){ var g=new THREE.BufferGeometry(); function A(n,arr,s,nm){ var a=new THREE.BufferAttribute(arr,s,nm); g.setAttribute(n,a); return a; }
  A('position',new Float32Array(NV*3),3); A('aY',new Float32Array(NV),1); A('aN',new Int8Array(NV*4),4,true); A('aG',new Uint8Array(NV*4),4,true); A('aS',new Uint8Array(NV*4),4,true); A('aR',new Uint8Array(NV*4),4,true);
  g.setIndex(tileIdx); g.boundingSphere=new THREE.Sphere(); var m=new THREE.Mesh(g,landM); m.matrixAutoUpdate=false; m.receiveShadow=true; m.visible=false; m.renderOrder=-1; ground.add(m); return m; }
function nodeAt(l,i,j){ var k=l+':'+i+':'+j, n=nodes[k]; if(!n){ var s=ROOT.s/Math.pow(2,l); n=nodes[k]={k:k,l:l,i:i,j:j,s:s,x:ROOT.x+i*s,z:ROOT.z+j*s,ready:false,queued:false,used:0,row:-1,mesh:null,H:null}; } return n; }
function ask(n,pr){ n.pr=pr; if(!n.queued&&!n.ready){ n.queued=true; queue.push(n); } }
function u8(v){ return v<=0?0:v>=1?255:(v*255+0.5)|0; }
function buildRows(n,until){   // builds a tile a row at a time so a gallop never hitches; true when it is done
  var N=GRID+1, W=N+2, st=n.s/GRID, i, j; if(n.row<0){ n.row=0; n.H=new Float32Array(W*W); n.mesh=pool.pop()||newTile(); n.lo=1e9; n.hi=-1e9; }
  while(n.row<W){ j=n.row++; for(i=0;i<W;i++)n.H[j*W+i]=G.shapeH(n.x+(i-1)*st,n.z+(j-1)*st); if(until&&performance.now()>until&&!S.test)return false; }
  var g=n.mesh.geometry.attributes, P=g.position.array, Y=g.aY.array, Nn=g.aN.array, A=g.aG.array, B=g.aS.array, C=g.aR.array, H=n.H, sl=n.s/64;
  while(n.row<W+N){ j=n.row-W; n.row++; for(i=0;i<N;i++){ var k=j*N+i, q=(j+1)*W+i+1, h=H[q], dx=(H[q-1]-H[q+1])/(2*st), dz=(H[q-W]-H[q+W])/(2*st), il=1/Math.sqrt(dx*dx+1+dz*dz); if(h<n.lo)n.lo=h; if(h>n.hi)n.hi=h;
      P[k*3]=i*st; P[k*3+1]=h; P[k*3+2]=j*st; Y[k]=(i&1)?((j&1)?(H[q+1-W]+H[q-1+W])/2:(H[q-1]+H[q+1])/2):((j&1)?(H[q-W]+H[q+W])/2:h);
      Nn[k*4]=dx*il*127; Nn[k*4+1]=il*127; Nn[k*4+2]=dz*il*127;
      var c=G.cover(n.x+i*st,n.z+j*st,h,il); A[k*4]=u8(c.g[0]); A[k*4+1]=u8(c.g[1]); A[k*4+2]=u8(c.g[2]); A[k*4+3]=u8(c.ga); B[k*4]=u8(c.s[0]); B[k*4+1]=u8(c.s[1]); B[k*4+2]=u8(c.s[2]); B[k*4+3]=sl; C[k*4]=u8(c.r[0]); C[k*4+1]=u8(c.r[1]); C[k*4+2]=u8(c.r[2]); C[k*4+3]=u8(c.rk); }
    if(until&&performance.now()>until&&!S.test)return false; }
  var b=N*N, dr=st*0.7+1.5; function skirt(a,base,step){ for(i=0;i<N;i++){ var s=base+i*step, d=b+a*N+i, m; P[d*3]=P[s*3]; P[d*3+1]=P[s*3+1]-dr; P[d*3+2]=P[s*3+2]; Y[d]=Y[s]-dr; for(m=0;m<4;m++){ Nn[d*4+m]=Nn[s*4+m]; A[d*4+m]=A[s*4+m]; B[d*4+m]=B[s*4+m]; C[d*4+m]=C[s*4+m]; } Nn[d*4+3]=127; } }
  skirt(0,0,1); skirt(1,GRID*N,1); skirt(2,0,N); skirt(3,GRID,N);
  for(var nm in g)g[nm].needsUpdate=true; var bs=n.mesh.geometry.boundingSphere; bs.center.set(n.s/2,(n.lo+n.hi)/2,n.s/2); bs.radius=Math.hypot(n.s*0.7072,(n.hi-n.lo)/2+dr)+1;
  n.mesh.position.set(n.x,0,n.z); n.mesh.updateMatrix(); n.mesh.updateMatrixWorld(true); n.ready=true; n.queued=false; n.H=null; n.row=-1; return true; }
var frameN=0, shown=[];
function pick(n,cx,cz){ var dx=Math.max(n.x-cx,cx-n.x-n.s,0), dz=Math.max(n.z-cz,cz-n.z-n.s,0), d=Math.sqrt(dx*dx+dz*dz); n.used=frameN;
  if(n.s>Q.leaf&&d<n.s*Q.R){ var c=[nodeAt(n.l+1,n.i*2,n.j*2),nodeAt(n.l+1,n.i*2+1,n.j*2),nodeAt(n.l+1,n.i*2,n.j*2+1),nodeAt(n.l+1,n.i*2+1,n.j*2+1)], ok=true, k; for(k=0;k<4;k++){ c[k].used=frameN; if(!c[k].ready){ ok=false; ask(c[k],d/n.s+n.s*0.0001); } }
    if(ok){ for(k=0;k<4;k++)pick(c[k],cx,cz); return; } }
  if(n.ready){ n.mesh.visible=true; shown.push(n); } else ask(n,0); }
function updateGround(sync,ms){ var cx=camera.position.x, cz=camera.position.z, i, t0=performance.now(), pass=0; if(S.eye){ cx=S.eye.x; cz=S.eye.z; }
  do{ for(i=0;i<shown.length;i++)shown[i].mesh.visible=false; shown.length=0; frameN++; pick(nodeAt(0,0,0),cx,cz); if(!queue.length)break;
    queue=queue.filter(function(n){ if(n.used>=frameN-2)return true; n.queued=false; return false; }); queue.sort(function(a,b){ return b.pr-a.pr; });
    if(sync){ while(queue.length)buildRows(queue.pop()); }
    else { var until=t0+(ms||3); while(queue.length&&performance.now()<until){ if(buildRows(queue[queue.length-1],until))queue.pop(); else break; } break; }
  }while(++pass<12);
  if((frameN&63)===0){ for(var k in nodes){ var n=nodes[k]; if(n.ready&&frameN-n.used>500){ n.mesh.visible=false; pool.push(n.mesh); delete nodes[k]; } else if(!n.ready&&!n.queued&&frameN-n.used>500)delete nodes[k]; } }
  return queue.length; }
S.redraw=function(x0,z0,x1,z1){ for(var k in nodes){ var n=nodes[k]; if(n.ready&&n.x<x1&&n.x+n.s>x0&&n.z<z1&&n.z+n.s>z0){ n.mesh.visible=false; pool.push(n.mesh); delete nodes[k]; } } shown.length=0; grassAt.x=1e9; };
/* bullets and the chase camera meet the ground by walking the height function, not by testing triangles */
var proxy=new THREE.Object3D(); proxy.name='ground'; S.proxy=proxy;
proxy.raycast=function(rc,out){ var o=rc.ray.origin, d=rc.ray.direction, far=Math.min(rc.far,2600), t=0, h=o.y-G.groundH(o.x,o.z), st, pt=0, k; if(h<0)return;
  for(k=0;k<400&&t<far;k++){ st=clamp(h*0.55,0.35,30); pt=t; t=Math.min(far,t+st); h=o.y+d.y*t-G.groundH(o.x+d.x*t,o.z+d.z*t); if(h<=0){ var a=pt, b=t; for(var i=0;i<9;i++){ var m=(a+b)/2; if(o.y+d.y*m-G.groundH(o.x+d.x*m,o.z+d.z*m)>0)a=m; else b=m; }
      var x=o.x+d.x*b, z=o.z+d.z*b, y=G.groundH(x,z), n=new V3(y-G.groundH(x+0.4,z),0.4,y-G.groundH(x,z+0.4)).normalize(); if(b>=rc.near)out.push({distance:b,point:new V3(x,y,z),object:proxy,face:{normal:n,a:0,b:0,c:0,materialIndex:0}}); return; }
    if(d.y>=0&&o.y+d.y*t>720)return; } };

/* ---------- grass: blades that follow you about, rooted to the ground, bending to gusts you can see coming ---------- */
var GN=Q.simple?128:256, GC=1.2, HT=new Float32Array(GN*GN*4), CT=new Uint8Array(GN*GN*4), grassAt={x:1e9,z:1e9};
var htT=new THREE.DataTexture(HT,GN,GN,THREE.RGBAFormat,THREE.FloatType), ctT=new THREE.DataTexture(CT,GN,GN,THREE.RGBAFormat,THREE.UnsignedByteType);
[htT,ctT].forEach(function(t){ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; }); ctT.magFilter=ctT.minFilter=THREE.LinearFilter;
function grassCell(i,j){ var x=(i+0.5)*GC, z=(j+0.5)*GC, k=((((j%GN)+GN)%GN)*GN+(((i%GN)+GN)%GN))*4, h=G.shapeH(x,z), a=h-G.shapeH(x+1,z), b=h-G.shapeH(x,z+1), ny=1/Math.sqrt(1+a*a+b*b), c=G.cover(x,z,h,ny);
  HT[k]=h; HT[k+1]=c.ga; HT[k+2]=c.gh; HT[k+3]=c.fl+c.fp*2; CT[k]=u8(c.g[0]); CT[k+1]=u8(c.g[1]); CT[k+2]=u8(c.g[2]); CT[k+3]=u8(ny); }
function updateGrassMap(x,z){ var ci=Math.round(x/GC), cj=Math.round(z/GC), h=GN/2, i, j; if(Math.abs(ci-grassAt.x)<2&&Math.abs(cj-grassAt.z)<2)return;
  var ox=grassAt.x, oz=grassAt.z, all=Math.abs(ci-ox)>=GN||Math.abs(cj-oz)>=GN||ox>1e8;
  for(j=cj-h;j<cj+h;j++){ var rowNew=all||j<oz-h||j>=oz+h; if(rowNew){ for(i=ci-h;i<ci+h;i++)grassCell(i,j); } else if(ci>ox){ for(i=ox+h;i<ci+h;i++)grassCell(i,j); } else if(ci<ox){ for(i=ci-h;i<ox-h;i++)grassCell(i,j); } }
  grassAt.x=ci; grassAt.z=cj; htT.needsUpdate=ctT.needsUpdate=true; }
var GLIB=['uniform sampler2D uHT,uCT; uniform vec2 uGR; uniform vec3 uCam;',   // uGR: how wide the patch is, cells
 'vec4 hAt(vec2 p){ vec2 q=p/'+GC.toFixed(2)+'-.5,f=fract(q),b=(floor(q)+.5)/'+GN.toFixed(1)+'; float e=1./'+GN.toFixed(1)+'; vec4 a=texture2D(uHT,b),c=texture2D(uHT,b+vec2(e,0.)),d=texture2D(uHT,b+vec2(0.,e)),g=texture2D(uHT,b+vec2(e,e)); vec4 r=mix(mix(a,c,f.x),mix(d,g,f.x),f.y); r.w=(f.x<.5?(f.y<.5?a:d):(f.y<.5?c:g)).w; if(uCmp.w>0.){ float m=smoothstep(uCmp.z*.72,uCmp.z*1.18,length(p-uCmp.xy)+(texture2D(uNoi,p*.09).r-.5)*uCmp.z*.9); r.y*=mix(1.,m,uCmp.w); r.z*=mix(1.,.35+.65*m,uCmp.w); if(m<.7)r.w=floor(r.w*.5+.001)*2.; } if(length(p-uHol.xy)<uHol.z+.04){ r.x-=60.; r.yz=vec2(0.); } return r; }',
 'vec4 cAt(vec2 p){ return texture2D(uCT,p/'+(GC*GN).toFixed(2)+'); }',
 'float gustAt(vec2 p){ float a=texture2D(uNoi,(p-uGO)*.0062).r; return a; }'].join('\n');
var grassU={uHT:{value:htT},uCT:{value:ctT}}; S.grassU=grassU; S.GLIB=GLIB;
function bladeGeo(n,blades,segs,seed){   // one tuft, copied n times over a square that wraps round with you
  var g=new THREE.InstancedBufferGeometry(), V=[], W=[], I=[], b, s; for(b=0;b<blades;b++){ var a=h3(b,seed,1)*6.283, r=0.05+0.24*h3(b,seed,2), base=V.length/4, yaw=h3(b,seed,3)*6.283, q=h3(b,seed,4);
    for(s=0;s<=segs;s++){ var t=s/segs; if(s<segs){ V.push(Math.cos(a)*r,Math.sin(a)*r,t,-1, Math.cos(a)*r,Math.sin(a)*r,t,1); W.push(yaw,q,0, yaw,q,0); } else { V.push(Math.cos(a)*r,Math.sin(a)*r,1,0); W.push(yaw,q,0); } }
    for(s=0;s<segs;s++){ var k=base+s*2; if(s<segs-1)I.push(k,k+1,k+2, k+1,k+3,k+2); else I.push(k,k+1,k+2); } }
  g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(V.length/4*3),3)); g.setAttribute('aV',new THREE.Float32BufferAttribute(V,4)); g.setAttribute('aW',new THREE.Float32BufferAttribute(W,3)); g.setIndex(I);
  var O=new Float32Array(n*3), m=Math.ceil(Math.sqrt(n)); for(b=0;b<n;b++){ O[b*3]=((b%m)+h3(b,seed,5))/m; O[b*3+1]=(((b/m)|0)+h3(b,seed,6))/m; O[b*3+2]=h3(b,seed,7); }
  for(b=n-1;b>0;b--){ var j=(h3(b,seed,8)*(b+1))|0; for(s=0;s<3;s++){ var tt=O[b*3+s]; O[b*3+s]=O[j*3+s]; O[j*3+s]=tt; } }   // shuffled, so drawing fewer thins it evenly
  g.setAttribute('aO',new THREE.InstancedBufferAttribute(O,3)); g.instanceCount=n; return g; }
var grassVS=[LIB,SHLIB,GLIB,'attribute vec4 aV; attribute vec3 aW,aO; uniform vec4 uGS; varying vec3 vC,vW3; varying float vS;',   // uGS: blade width, height scale, inner radius, outer radius
 'void main(){ vec2 c=uCam.xz; float L=uGR.x; vec2 o=aO.xy*L; vec2 p=o+L*floor((c-o)/L+.5); vec4 H=hAt(p); float d=length(p-c); float rn=aO.z; vS=1.; vC=vec3(0.); vW3=vec3(0.);',
 ' float keep=step(rn*.96,H.y)*(1.-smoothstep(uGS.w*.74,uGS.w*.98,d+rn*uGS.w*.12))*smoothstep(uGS.z*.62,uGS.z*.95,d+rn*4.); float hg=H.z*uGS.y*(.55+.75*fract(rn*7.7))*(.7+.5*aW.y)*keep; if(hg<.03){ gl_Position=vec4(2.,2.,2.,1.); return; }',
 ' float g=gustAt(p); float t=aV.z,k=t*t; float bend=.10+uWind.z*(.10+1.15*g*g); vec2 yawd=vec2(cos(aW.x+rn*6.),sin(aW.x+rn*6.)); vec2 bd=yawd*(.22+.35*aW.y)+uWind.xy*bend; bd+=yawd.yx*sin(uT*(2.6+2.*aW.y)+p.x*1.7+p.y*1.3+aW.x)*.055*(.4+uWind.z);',
 ' vec2 root=p+mat2(cos(rn*6.283),-sin(rn*6.283),sin(rn*6.283),cos(rn*6.283))*aV.xy*uGS.x*46.*(.5+H.z);',
 ' vec2 pd=root-uPl.xy; float pl=length(pd); float ps=smoothstep(uPl.w,uPl.w*.2,pl)*step(abs(uPl.z-H.x),1.6); bd+=pd/max(pl,.05)*ps*1.1;',
 ' float bl=length(bd); vec3 w=vec3(root.x+bd.x*hg*k,H.x+hg*t/(1.+bl*bl*.55*t),root.y+bd.y*hg*k);',
 ' vec2 vd=normalize(c-root+vec2(1e-3)); vec2 sd=normalize(vec2(-vd.y,vd.x)+yawd*.45); w.xz+=sd*aV.w*uGS.x*(1.-.72*t)*(.7+.6*aW.y);',
 ' vec4 col=cAt(p); vec3 cc=col.rgb*(.78+.42*texture2D(uNoi,p*.019+.5).g); float dry=fract(rn*13.3+aW.y*3.1); cc=mix(cc,mix(cc,vec3(.72,.60,.34),.62),step(.62,dry)*(1.-smoothstep(.0,.55,col.g-col.r+.2)*.55)); cc*=mix(.46,1.20,t)*(.86+.3*aW.y);',
 ' cc*=1.+(g-.45)*.62*t*clamp(uWind.z,.3,1.2);',   // blades laid over by a gust show their pale sides
 ' float sh=cloudShade(w);',
 '#ifndef SIMPLE',
 ' sh*=sunShadow(w,vec3(0.,1.,0.));',
 '#endif',
 ' vec3 n=normalize(vec3(bd.x*-.35,1.,bd.y*-.35)); float nl=max(dot(n,uSunD),0.); vec3 V=normalize(cameraPosition-w); float tr=pow(max(dot(-V,uSunD),0.),3.)*t; vec3 l=mix(uGnd,uSky,.5+.5*t)+uSunC*sh*(nl*.92+tr*.85)+ptLight(w,vec3(0.,1.,0.));',
 ' vC=cc*l; vW3=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }'].join('\n');
var grassFS=[FOG_LIB,'varying vec3 vC,vW3; varying float vS; void main(){ gl_FragColor=vec4(dgFog(vC,vW3-cameraPosition),1.); }'].join('\n');
function grassMesh(n,blades,segs,w,hs,r0,r1,seed){ var m=new THREE.Mesh(bladeGeo(n,blades,segs,seed),shader({uHT:grassU.uHT,uCT:grassU.uCT,uGR:{value:new V2(r1*2,0)},uGS:{value:new V4(w,hs,r0,r1)}},grassVS,grassFS,{side:THREE.DoubleSide})); m.frustumCulled=false; scene.add(m); m.userData={max:n}; return m; }
var grass1=null, grass2=null, tuftT=(function(){ var W=Q.simple?256:512, H=W/2, cv=document.createElement('canvas'), n=0, q, k; cv.width=W; cv.height=H; var x=cv.getContext('2d'); x.scale(W/512,W/512); x.lineCap='round'; function R(){ return h3(n++,5,777); }
  for(q=0;q<2;q++){ x.save(); x.beginPath(); x.rect(q*256+2,0,252,256); x.clip(); x.translate(q*256,0); for(k=0;k<(q?88:112);k++){ var px=18+R()*220, L=70+Math.pow(R(),0.8)*172*(1-Math.pow(Math.abs(px-128)/150,2)*0.4), ln=(R()-0.5)*92+(px-128)*0.24, w=3+R()*3.2, v=(92+(k/112)*92+R()*62)|0; x.fillStyle='rgb('+v+','+v+','+v+')'; x.beginPath(); x.moveTo(px-w/2,257); x.quadraticCurveTo(px+ln*0.22-w*0.4,256-L*0.6,px+ln,256-L); x.quadraticCurveTo(px+ln*0.22+w*0.5,256-L*0.6,px+w/2,257); x.fill();
      if(q&&k%4===0)for(var i=0;i<13;i++){ x.fillStyle='rgb('+(v+36)+','+(v+36)+','+(v+36)+')'; x.beginPath(); x.ellipse(px+ln+(R()-0.5)*10-i*ln*0.012,256-L+i*3.4-6,2.6,4.2,R()-0.5,0,7); x.fill(); } } x.restore(); }
  return solidEdges(x,W,H,W/2,H); })();
var tuftVS=[LIB,SHLIB,GLIB,'attribute vec4 aV; attribute vec3 aO; uniform vec4 uGS; varying vec2 vU; varying vec3 vC,vW3;',
 'void main(){ vec2 c=uCam.xz; float L=uGR.x; vec2 o=aO.xy*L; vec2 p=o+L*floor((c-o)/L+.5); vec4 H=hAt(p); float d=length(p-c); float rn=aO.z; vU=vec2(0.); vC=vec3(0.); vW3=vec3(0.);',
 ' float keep=step(rn*.97,H.y*H.y*1.04)*(1.-smoothstep(uGS.w*.78,uGS.w*.99,d+rn*uGS.w*.1))*smoothstep(uGS.z*.30,uGS.z*.75,d+rn*3.); float hg=(H.z*1.18+.05)*uGS.y*(.72+.62*fract(rn*7.7))*keep; if(hg<.04){ gl_Position=vec4(2.,2.,2.,1.); return; }',
 ' float g=gustAt(p),t=aV.z; float r=rn*40.; float w=uGS.x*(.75+.6*fract(rn*3.3))*(.62+.9*H.z); vec2 q=vec2(aV.x*cos(r)-aV.y*sin(r),aV.x*sin(r)+aV.y*cos(r))*w; vec2 bd=uWind.xy*(.05+uWind.z*(.08+.95*g*g))+vec2(sin(uT*2.1+rn*50.),cos(uT*1.7+rn*40.))*.035*(.5+uWind.z);',
 ' vec2 pd=p-uPl.xy; float pl=length(pd); bd+=pd/max(pl,.05)*smoothstep(uPl.w*1.3,uPl.w*.2,pl)*step(abs(uPl.z-H.x),1.6);',
 ' float yb=hAt(p+q).x; vec3 wp=vec3(p.x+q.x+bd.x*hg*t,yb-.03+hg*t*(1.-.35*dot(bd,bd)),p.y+q.y+bd.y*hg*t); float tall=step(.5,H.z+.18*fract(rn*5.))*step(.45,fract(rn*19.)); vU=vec2((aV.w*.96+.02+tall)*.5,.985-.97*t);',
 ' vec4 col=cAt(p); vec3 cc=col.rgb*(.80+.40*texture2D(uNoi,p*.019+.5).g); float dry=fract(rn*13.3); cc=mix(cc,mix(cc,vec3(.70,.59,.35),.5),step(.66,dry)); cc*=mix(.62,1.22,t)*(1.+(g-.45)*.5*t*clamp(uWind.z,.3,1.2));',
 ' float sh=cloudShade(wp);',
 '#ifndef SIMPLE',
 ' sh*=sunShadow(wp,vec3(0.,1.,0.));',
 '#endif',
 ' vec3 V=normalize(cameraPosition-wp); float tr=pow(max(dot(-V,uSunD),0.),3.)*t; vec3 l=mix(uGnd,uSky,.55+.45*t)+uSunC*sh*(max(uSunD.y,0.)*.92+tr*.75)+ptLight(wp,vec3(0.,1.,0.)); vC=cc*l; vW3=wp; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }'].join('\n');
var tuftFS=[FOG_LIB,'uniform sampler2D uTu; varying vec2 vU; varying vec3 vC,vW3; void main(){ vec4 t=texture2D(uTu,vU); if(t.a<.40)discard; gl_FragColor=vec4(dgFog(vC*(.42+1.02*t.r),vW3-cameraPosition),1.); }'].join('\n');
function tuftMesh(n,w,hs,r0,r1){ var g=new THREE.InstancedBufferGeometry(), V=[], I=[], q, m=Math.ceil(Math.sqrt(n)), O=new Float32Array(n*3), s, tt; for(q=0;q<3;q++){ var a=q*PI/3+0.2, c=Math.cos(a), d=Math.sin(a), b=q*4; V.push(-c,-d,0,0, c,d,0,1, -c,-d,1,0, c,d,1,1); I.push(b,b+1,b+2,b+1,b+3,b+2); }
  g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(36),3)); g.setAttribute('aV',new THREE.Float32BufferAttribute(V,4)); g.setIndex(I);
  for(q=0;q<n;q++){ O[q*3]=((q%m)+h3(q,1,55))/m; O[q*3+1]=(((q/m)|0)+h3(q,2,55))/m; O[q*3+2]=h3(q,3,55); } g.setAttribute('aO',new THREE.InstancedBufferAttribute(O,3)); g.instanceCount=n;
  var x=new THREE.Mesh(g,shader({uHT:grassU.uHT,uCT:grassU.uCT,uTu:{value:tuftT},uGR:{value:new V2(r1*2,0)},uGS:{value:new V4(w,hs,r0,r1)}},tuftVS,tuftFS,{side:THREE.DoubleSide})); x.frustumCulled=false; scene.add(x); return x; }
function buildGrass(){ [grass1,grass2].forEach(function(g){ if(g){ scene.remove(g); g.geometry.dispose(); mats.splice(mats.indexOf(g.material),1); g.material.dispose(); } }); grass1=grass2=null;
  if(Q.grass)grass1=grassMesh(Q.grass,5,3,0.0125,1,0,Q.grassR,3); if(Q.grass2)grass2=tuftMesh(Q.grass2,Q.simple?0.62:0.42,1,Q.grass?Q.grassR:0,Q.grass2R); landM.uniforms.uGK.value.set(Q.grass2R*0.55,Q.grass2R*1.15); }

/* ---------- wildflowers, painted one by one ---------- */
// palettes: 0 dry plains · 1 tallgrass · 2 mountain meadow · 3 coast · 4 redwood floor · 5 the Blackwood · 6 riverbank
var FL=[ // painter: petals, colour, centre, size, habit
 ['daisy',13,'#f2c21c','#4a2a12',1.0],['cone',12,'#c77bb4','#8a3d1c',1.0],['spike',26,'#7f63c8','#5a46a0',1.0],['bell',9,'#d2556a','#8a2a3a',0.9],      // sunflower, coneflower, penstemon, prairie rose mallow
 ['daisy',12,'#f0b41a','#2a1408',0.9],['spike',34,'#a35bb8','#7a3a90',1.2],['plume',40,'#e9b92a','#b88a12',1.15],['daisy',16,'#f4f1e6','#e0b030',0.7],    // black-eyed susan, blazing star, goldenrod, fleabane
 ['columb',5,'#8fa8ee','#fbf8ee',0.85],['brush',20,'#e0452a','#b02a18',0.9],['spike',30,'#5a62c8','#e8e4f6',1.0],['daisy',18,'#f7f3ea','#e8b820',0.7],      // columbine, paintbrush, lupine, aspen daisy
 ['poppy',4,'#f58a14','#d86a08',0.75],['spike',28,'#6a78d8','#efe8f8',1.0],['daisy',20,'#e8a8d0','#e8c030',0.6],['puff',30,'#eeb0c8','#c87898',0.55],        // poppy, coast lupine, seaside daisy, thrift
 ['trill',3,'#f8f6ee','#e8d060',0.7],['bell',11,'#c05a9c','#8a3a70',1.2],['daisy',5,'#f0c8d8','#c890a8',0.45],['spike',22,'#f0ece0','#c8c8a0',0.8],          // trillium, foxglove, redwood sorrel, vanilla leaf
 ['trill',3,'#4a0c16','#1a0408',0.8],['daisy',7,'#6a1026','#100408',0.7],['puff',14,'#8a8a94','#5a5a64',0.6],['trill',3,'#4a0c16','#1a0408',0.8],            // blood-dark things
 ['rose',5,'#ea86a8','#f0d060',0.8],['iris',3,'#5a6ad0','#f0d048',1.0],['daisy',14,'#f4f0e4','#e8c040',0.7],['plume',30,'#e8a8c0','#b86a88',1.1]];            // wild rose, blue flag, aster, joe-pye weed
var flT=(function(){ var c=Q.simple?64:128, W=8*c, H=4*c, cv=document.createElement('canvas'); cv.width=W; cv.height=H; var x=cv.getContext('2d');
  FL.forEach(function(f,i){ var ox=(i%8)*c, oy=((i/8)|0)*c, sz=c/128, k; x.save(); x.beginPath(); x.rect(ox,oy,c,c); x.clip(); x.translate(ox+c/2,oy+c); x.scale(sz,sz); var dark=i>=20&&i<24, R=function(a){ return h3(i,a,64); };
    function shade(hex,m){ var n=parseInt(hex.slice(1),16), r=clamp(((n>>16)&255)*m,0,255)|0, g=clamp(((n>>8)&255)*m,0,255)|0, b=clamp((n&255)*m,0,255)|0; return 'rgb('+r+','+g+','+b+')'; }
    var heads=f[0]==='spike'||f[0]==='plume'||f[0]==='bell'||f[0]==='brush'?2:3;
    for(var s=0;s<heads;s++){ var hx=(s-(heads-1)/2)*30+(R(s)-0.5)*12, hy=-(66+R(s+5)*40)*(s===((heads/2)|0)?1.05:0.85), gr=dark?'#2c2a22':['#4a7a34','#5a8a3c','#3f6d2e'][s%3];
      x.strokeStyle=gr; x.lineWidth=2.6; x.beginPath(); x.moveTo(hx*0.2,0); x.quadraticCurveTo(hx*0.5,hy*0.5,hx,hy); x.stroke();
      for(k=0;k<4;k++){ var lt=0.12+k*0.16, lx=hx*(0.2+0.5*lt), ly=hy*lt, sd=k%2?1:-1; x.fillStyle=gr; x.beginPath(); x.moveTo(lx,ly); x.quadraticCurveTo(lx+sd*10,ly-12,lx+sd*21,ly-9); x.quadraticCurveTo(lx+sd*10,ly-3,lx,ly); x.fill(); }
      var n=f[1], r=15*f[4]*(0.85+R(s+9)*0.3), a, j;
      if(f[0]==='daisy'||f[0]==='cone'||f[0]==='poppy'||f[0]==='trill'||f[0]==='rose'||f[0]==='columb'||f[0]==='iris'){ var wide=f[0]==='poppy'||f[0]==='rose'?0.95:f[0]==='trill'?0.62:f[0]==='columb'||f[0]==='iris'?0.55:Math.min(0.5,3.6/n+0.10), rr=f[0]==='trill'||f[0]==='poppy'||f[0]==='iris'?r*1.25:r*1.15, sq=f[0]==='cone'?0.62:0.86;
        for(k=0;k<n;k++){ a=k/n*6.283+R(k)*0.2+s; x.save(); x.translate(hx,hy); x.scale(1,sq); x.rotate(a); x.fillStyle=shade(f[2],0.74+0.34*((k*7)%5)/4); x.beginPath(); x.ellipse(rr*0.56,0,rr*0.56,rr*wide*0.5,0,0,7); x.fill(); x.strokeStyle='rgba(0,0,0,0.13)'; x.lineWidth=0.8; x.beginPath(); x.moveTo(2,0); x.lineTo(rr*0.95,0); x.stroke(); x.restore(); }
        if(f[0]==='columb')for(k=0;k<5;k++){ a=k/5*6.283+0.6; x.fillStyle=f[3]; x.beginPath(); x.ellipse(hx+Math.cos(a)*5,hy+Math.sin(a)*4,5,3.4,a,0,7); x.fill(); }
        x.fillStyle=f[0]==='columb'?'#f0d048':f[3]; x.beginPath(); x.ellipse(hx,hy-(f[0]==='cone'?3:0),r*0.36,r*(f[0]==='cone'?0.42:0.30),0,0,7); x.fill(); x.fillStyle='rgba(255,220,140,0.35)'; for(k=0;k<8;k++){ x.fillRect(hx-3+R(k+20)*6,hy-3+R(k+30)*5,1.4,1.4); } }
      else for(k=0;k<n;k++){ var t=k/n, w=f[0]==='plume'?(1-t)*15+2:f[0]==='puff'?0:(1-t*0.7)*7+1.5, y=hy+26-t*(f[0]==='brush'?34:f[0]==='bell'?48:46); x.fillStyle=shade(t>0.72&&f[0]==='spike'?f[3]:f[2],0.72+0.42*R(k+40));
          if(f[0]==='puff'){ a=k/n*6.283; x.beginPath(); x.ellipse(hx+Math.cos(a)*R(k)*11,hy+Math.sin(a)*R(k+3)*10,3.6,3,a,0,7); x.fill(); }
          else if(f[0]==='bell'){ var sb=k%2?1:-1; x.beginPath(); x.ellipse(hx+sb*w*0.9,y,5.2,7.2,sb*0.5,0,7); x.fill(); x.fillStyle='rgba(255,240,245,0.5)'; x.beginPath(); x.ellipse(hx+sb*(w*0.9+2),y+4,2.4,2,0,0,7); x.fill(); }
          else if(f[0]==='brush'){ x.save(); x.translate(hx+(R(k)-0.5)*13,y); x.rotate((R(k)-0.5)*1.1); x.beginPath(); x.ellipse(0,0,2.6,8.5,0,0,7); x.fill(); x.restore(); }
          else { x.beginPath(); x.ellipse(hx+(R(k)-0.5)*2*w,y,3.4,2.9,R(k+7)*3,0,7); x.fill(); } } }
    x.restore(); });
  return solidEdges(x,W,H,c,c); })();
function solidEdges(x,W,H,cw,ch){   // fills the clear parts of each picture with its own average colour, so edges never fringe black
  var im=x.getImageData(0,0,W,H).data, d=new Uint8Array(im.length), cx, cy, i, j, k; d.set(im);
  for(cy=0;cy<H;cy+=ch)for(cx=0;cx<W;cx+=cw){ var r=0,g=0,b=0,n=0; for(j=cy;j<cy+ch;j+=2)for(i=cx;i<cx+cw;i+=2){ k=(j*W+i)*4; if(im[k+3]>140){ r+=im[k]; g+=im[k+1]; b+=im[k+2]; n++; } } if(!n)continue; r/=n; g/=n; b/=n;
    for(j=cy;j<cy+ch;j++)for(i=cx;i<cx+cw;i++){ k=(j*W+i)*4; if(im[k+3]<40){ d[k]=r; d[k+1]=g; d[k+2]=b; } } }
  var t=dataTex(d,W,H); t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; return t; }
var flowers=null;
function buildFlowers(){ if(flowers){ scene.remove(flowers); flowers.geometry.dispose(); mats.splice(mats.indexOf(flowers.material),1); flowers.material.dispose(); flowers=null; } if(!Q.flowers)return;
  var g=new THREE.InstancedBufferGeometry(), V=[], I=[], q, n=Q.flowers; for(q=0;q<2;q++){ var a=q*PI/2+0.4, c=Math.cos(a), s=Math.sin(a), b=q*4; V.push(-c,-s,0,0, c,s,0,1, -c,-s,1,0, c,s,1,1); I.push(b,b+1,b+2,b+1,b+3,b+2); }
  g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(24),3)); g.setAttribute('aV',new THREE.Float32BufferAttribute(V,4)); g.setIndex(I);
  var O=new Float32Array(n*3); for(q=0;q<n;q++){ O[q*3]=h3(q,1,91); O[q*3+1]=h3(q,2,91); O[q*3+2]=h3(q,3,91); } g.setAttribute('aO',new THREE.InstancedBufferAttribute(O,3)); g.instanceCount=n;
  var R=Q.simple?34:Q.fine?66:50;
  flowers=new THREE.Mesh(g,shader({uHT:grassU.uHT,uCT:grassU.uCT,uFl:{value:flT},uGR:{value:new V2(R*2,0)}},[LIB,SHLIB,GLIB,'attribute vec4 aV; attribute vec3 aO; varying vec2 vU; varying vec3 vL,vW3;',
   'void main(){ vec2 c=uCam.xz; float L=uGR.x; vec2 o=aO.xy*L; vec2 cell=floor((c-o)/L+.5); vec2 p=o+L*cell; vec4 H=hAt(p); float d=length(p-c); float pal=floor(H.w*.5+.001),fl=H.w-pal*2.; float rn=fract(aO.z+dot(cell,vec2(.37,.61))); vU=vec2(0.); vL=vec3(0.); vW3=vec3(0.);',
   ' if(rn>fl*.95||d>L*.49){ gl_Position=vec4(2.,2.,2.,1.); return; }',
   ' float pt=texture2D(uNoi,p*.012+pal*.13).g*1.6+fract(rn*17.)*.5-.35; float kind=clamp(floor(pt*4.),0.,3.); if(fract(rn*31.)>.82)kind=floor(fract(rn*57.)*4.); float id=pal*4.+kind; vec2 cc=vec2(mod(id,8.),floor(id/8.)); vU=(cc+vec2(.03+.94*aV.w,.985-.965*aV.z))/vec2(8.,4.);',
   ' float s=(.34+.26*fract(rn*7.))*(.75+H.z*.9)*(1.-smoothstep(L*.40,L*.49,d)); float r=rn*40.; vec2 q=vec2(aV.x*cos(r)-aV.y*sin(r),aV.x*sin(r)+aV.y*cos(r))*s*.5; float g=gustAt(p); vec2 bd=uWind.xy*(uWind.z*(.10+.85*g*g))+vec2(sin(uT*2.3+rn*50.),cos(uT*1.9+rn*40.))*.05; vec2 pd=p-uPl.xy; float pl=length(pd); bd+=pd/max(pl,.05)*smoothstep(uPl.w,uPl.w*.2,pl)*.9;',
   ' vec3 w=vec3(p.x+q.x+bd.x*s*aV.z*aV.z,H.x-.02+s*aV.z*(1.-.3*dot(bd,bd)),p.y+q.y+bd.y*s*aV.z*aV.z); float sh=cloudShade(w);',
   '#ifndef SIMPLE',
   ' sh*=sunShadow(w,vec3(0.,1.,0.));',
   '#endif',
   ' vec3 Vd=normalize(cameraPosition-w); float tr=pow(max(dot(-Vd,uSunD),0.),3.); vL=mix(uGnd,uSky,.55+.45*aV.z)*1.08+uSunC*sh*(.18+.72*max(uSunD.y,0.)+tr*.6)+ptLight(w,vec3(0.,1.,0.)); vL*=.7+.4*aV.z; vW3=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }'].join('\n'),
   [FOG_LIB,'uniform sampler2D uFl; varying vec2 vU; varying vec3 vL,vW3; void main(){ vec4 t=texture2D(uFl,vU); if(t.a<.42)discard; gl_FragColor=vec4(dgFog(t.rgb*vL,vW3-cameraPosition),1.); }'].join('\n'),{side:THREE.DoubleSide})); flowers.frustumCulled=false; scene.add(flowers); }

//@@FLORA@@
/* ---------- leaves, needles and bark: one big sheet of small paintings ---------- */
var AC=8, AR=4, atlT=(function(){ var c=Q.simple?128:256, W=AC*c, H=AR*c, cv=document.createElement('canvas'); cv.width=W; cv.height=H; var x=cv.getContext('2d'), sd=0; function R(){ return h3(sd++,7,123); }
  function cell(i,fn){ x.save(); x.beginPath(); x.rect((i%AC)*c,((i/AC)|0)*c,c,c); x.clip(); x.translate((i%AC)*c,((i/AC)|0)*c); x.scale(c/256,c/256); x.lineCap='round'; fn(); x.restore(); }
  function hsl(h,s,l,a){ return 'hsla('+h.toFixed(0)+','+s.toFixed(0)+'%,'+l.toFixed(0)+'%,'+(a==null?1:a)+')'; }
  function ln(a,b,d,e,w,col){ x.strokeStyle=col; x.lineWidth=w; x.beginPath(); x.moveTo(a,b); x.lineTo(d,e); x.stroke(); }
  function tuft(px,py,a,n,len,h,s,l){ for(var i=0;i<n;i++){ var b=a+(R()-0.5)*2.5, L=len*(0.65+R()*0.45), k=l*(0.62+R()*0.75); ln(px,py,px+Math.cos(b)*L,py+Math.sin(b)*L,1.7+R()*0.9,hsl(h+R()*18-9,s,k)); } }
  cell(0,function(){ ln(0,128,216,120,6,'#5e4129'); for(var k=0;k<13;k++){ var px=34+k*14.5, s=k%2?1:-1, a=s*(0.55+R()*0.45), L=30+R()*36*(1-k/20), qx=px+Math.cos(a)*L, qy=126-k*0.4+Math.sin(a)*L; ln(px,126-k*0.4,qx,qy,2.4,'#5e4129'); tuft(qx,qy,a*0.75,38,36,98,34,29); if(k%3===0)tuft(px+8,126,a*0.4,20,30,96,32,24); } tuft(216,120,0,60,40,96,36,32); });
  cell(1,function(){ ln(0,128,236,128,5,'#4a3826'); for(var k=0;k<48;k++){ var px=6+k*4.8, s=k%2?1:-1, L=(98*Math.pow(1-k/50,0.8)+8)*(0.8+R()*0.3), a=s*(0.98-k*0.006); var ex=px+Math.cos(a)*L, ey=128+Math.sin(a)*L; ln(px,128,ex,ey,1.6,'#4a3826'); for(var i=0;i<L/2.6;i++){ var t=i/(L/2.6), nx=px+(ex-px)*t, ny=128+(ey-128)*t, b=a+(i%2?0.8:-0.8), l=20+R()*17+t*7; ln(nx,ny,nx+Math.cos(b)*9,ny+Math.sin(b)*9,2.1,hsl(128+R()*22,24,l)); } } });
  function leaves(n,rad,sz,h0,h1,s,l0,l1,shape,cx,cy,sq){ for(var i=0;i<n;i++){ var t=i/n, a=R()*6.283, r=Math.sqrt(R())*rad, px=cx+Math.cos(a)*r, py=cy+Math.sin(a)*r*(sq||1), z=sz*(0.7+R()*0.6), l=l0+(l1-l0)*(t*0.75+R()*0.35); x.save(); x.translate(px,py); x.rotate(R()*6.283); x.fillStyle=hsl(h0+(h1-h0)*R(),s,l); x.beginPath(); if(shape===1){ x.moveTo(-z,0); x.quadraticCurveTo(-z*0.5,-z*0.95,z,0); x.quadraticCurveTo(-z*0.5,z*0.95,-z,0); } else x.ellipse(0,0,z,z*(shape===2?0.42:0.86),0,0,7); x.fill(); x.strokeStyle='rgba(0,0,0,0.16)'; x.lineWidth=0.7; x.beginPath(); x.moveTo(-z,0); x.lineTo(z*0.8,0); x.stroke(); x.restore(); } }
  function twigs(n,cx,cy,L,col){ for(var i=0;i<n;i++){ var a=R()*6.283, l=L*(0.5+R()*0.5); ln(cx,cy,cx+Math.cos(a)*l,cy+Math.sin(a)*l,2.2,col); } }
  cell(2,function(){ twigs(9,128,128,104,'#5b4a36'); leaves(300,112,10.5,72,98,31,14,37,1,128,128); });
  cell(3,function(){ twigs(9,128,128,104,'#8a8474'); leaves(300,112,9.5,38,54,88,38,60,0,128,128); leaves(26,100,8,66,80,50,40,50,0,128,128); });
  cell(4,function(){ ln(0,96,236,128,5,'#5a3a26'); for(var k=0;k<26;k++){ var px=8+k*8.8, py=96+px*0.135, s=k%2?1:-1, L=(82*(1-k/34)+14)*(0.8+R()*0.35), a=s>0?1.15:-0.75, ex=px+Math.cos(a)*L*0.75, ey=py+Math.sin(a)*L; ln(px,py,ex,ey,1.8,'#5a3a26'); for(var i=1;i<L/3.4;i++){ var t=i/(L/3.4), nx=px+(ex-px)*t, ny=py+(ey-py)*t, z=13*(1-t*0.55), l=17+R()*17+t*8; ln(nx,ny,nx+Math.cos(a+1.15)*z,ny+Math.sin(a+1.15)*z,3.1,hsl(104+R()*20,34,l)); ln(nx,ny,nx+Math.cos(a-1.15)*z,ny+Math.sin(a-1.15)*z,3.1,hsl(104+R()*20,34,l*0.9)); } } });
  cell(5,function(){ twigs(6,30,150,120,'#5e5142'); for(var i=0;i<330;i++){ var a=R()*6.283, r=Math.sqrt(R()), px=128+Math.cos(a)*r*116, py=132+Math.sin(a)*r*62, l=14+R()*16+(1-(py-70)/124)*13; tuft(px,py,-0.7+R()*0.6,4,14,102,30,l); } });
  cell(6,function(){ ln(0,128,248,128,3.4,'#4c6b2a'); for(var k=0;k<40;k++){ var t=k/40, px=16+t*232, L=Math.sin(Math.PI*Math.pow(t*0.94+0.05,0.72))*92, s; for(s=-1;s<=1;s+=2){ var a=s*(1.28-t*0.3); for(var i=0;i<L/3;i++){ var u=i/(L/3), nx=px+Math.cos(a)*L*u, ny=128+Math.sin(a)*L*u, z=8.4*(1-u*0.72); ln(nx,ny,nx+Math.cos(a-0.9*s)*z,ny+Math.sin(a-0.9*s)*z,2.9,hsl(92+R()*14,46,23+R()*15+u*6)); ln(nx,ny,nx+Math.cos(a+0.9*s)*z*0.8,ny+Math.sin(a+0.9*s)*z*0.8,2.7,hsl(92+R()*14,44,20+R()*13)); } } } });
  cell(7,function(){ for(var k=0;k<15;k++){ var a=-1.571+(R()-0.5)*2.1, L=88+R()*82; x.strokeStyle='#6d5c48'; x.lineWidth=3.4; x.beginPath(); x.moveTo(128,254); x.quadraticCurveTo(128+Math.cos(a)*L*0.4,254+Math.sin(a)*L*0.6,128+Math.cos(a)*L,254+Math.sin(a)*L); x.stroke(); } leaves(560,98,7.2,72,96,15,31,63,2,128,140,0.94); for(k=0;k<60;k++){ var px=40+R()*176; ln(px,70+R()*70,px+R()*6-3,46+R()*60,1.5,hsl(58,30,60)); } });
  cell(8,function(){ for(var i=0;i<420;i++){ var a=R()*6.283, r=Math.sqrt(R())*112, px=128+Math.cos(a)*r, py=128+Math.sin(a)*r; tuft(px,py,-1.57+(R()-0.5)*1.4,4,15,122,20,16+R()*17+(1-py/256)*9); } for(i=0;i<50;i++){ x.fillStyle='#7d8fb4'; x.beginPath(); x.arc(40+R()*176,40+R()*176,2.4,0,7); x.fill(); } });
  cell(9,function(){ for(var k=0;k<10;k++){ var a=-1.571+(R()-0.5)*1.9; ln(128,254,128+Math.cos(a)*120,254+Math.sin(a)*150,3,'#5b4a36'); } leaves(430,108,9.5,84,108,40,16,42,1,128,134,0.98); });
  cell(10,function(){ for(var k=0;k<46;k++){ var a=-1.571+(k/45-0.5)*2.75+(R()-0.5)*0.1, L=112+R()*78, l=30+R()*24; x.fillStyle=hsl(78+R()*18,20,l); x.beginPath(); x.moveTo(128-5,252); x.lineTo(128+Math.cos(a)*L,252+Math.sin(a)*L); x.lineTo(128+5,252); x.fill(); } for(k=0;k<70;k++){ var t=k/70, py=150-t*142; x.fillStyle=hsl(52,42,70+R()*20); x.beginPath(); x.ellipse(128+(R()-0.5)*26*(1-t*0.5),py,5.5,7,0,0,7); x.fill(); } ln(128,250,128,12,3,'#7d8a4c'); });
  cell(11,function(){ for(var k=0;k<34;k++){ var a0=R()*256, a1=R()*256, h=60+R()*170; x.strokeStyle=hsl(8+R()*14,14,9+R()*11); x.lineWidth=2.2+R()*2.6; x.beginPath(); x.moveTo(a0,256); x.bezierCurveTo(a0+(R()-0.5)*90,256-h*1.3,a1+(R()-0.5)*90,256-h*1.3,a1,252-R()*60); x.stroke(); for(var i=0;i<14;i++){ var t=i/14, u=1-t, px=u*u*u*a0+3*u*u*t*a0+3*u*t*t*a1+t*t*t*a1, py=u*u*u*256+3*u*u*t*(256-h*1.3)+3*u*t*t*(256-h*1.3)+t*t*t*240, b=R()*6.283; ln(px,py,px+Math.cos(b)*8,py+Math.sin(b)*8,1.5,'#241a18'); } } });
  cell(12,function(){ for(var k=0;k<96;k++){ var u=R()*2-1, p0=128+u*(26+R()*34), p1=128+u*(58+R()*46), y0=2+R()*R()*52, L=(70+R()*178)*(1-0.62*u*u); x.strokeStyle=hsl(74+R()*20,12,24+R()*22,0.95); x.lineWidth=1.4+R()*1.6; x.beginPath(); x.moveTo(p0,y0); x.bezierCurveTo((p0*2+p1)/3+R()*12-6,y0+L*0.34,(p0+p1*2)/3+R()*16-8,y0+L*0.68,p1+R()*14-7,Math.min(254,y0+L)); x.stroke(); } });
  cell(13,function(){ for(var k=0;k<26;k++){ var px=70+R()*116, a=(R()-0.5)*0.7; x.strokeStyle=hsl(70+R()*24,34,28+R()*20); x.lineWidth=4.2; x.beginPath(); x.moveTo(px,256); x.quadraticCurveTo(px+a*30,130,px+a*130,24+R()*90); x.stroke(); } for(k=0;k<6;k++){ var qx=78+k*20+R()*8, qy=26+R()*44; ln(qx,256,qx+4,qy-20,2.6,'#8a8a4c'); ln(qx+3,qy+44,qx+4,qy,11,'#5a3418'); ln(qx+2,qy+42,qx+3,qy+3,3,'#7a4a26'); } });
  cell(14,function(){ [[90,1,'#8c3b26'],[152,0.8,'#a8522f'],[190,0.55,'#7c3524'],[56,0.5,'#93452b']].forEach(function(m){ var s=m[1]; x.fillStyle='#d9cdb4'; x.beginPath(); x.moveTo(m[0]-9*s,256); x.quadraticCurveTo(m[0]-4*s,210,m[0]-7*s,256-104*s); x.lineTo(m[0]+7*s,256-104*s); x.quadraticCurveTo(m[0]+5*s,210,m[0]+11*s,256); x.fill(); x.fillStyle=m[2]; x.beginPath(); x.ellipse(m[0],256-104*s,46*s,34*s,0,Math.PI,0); x.fill(); x.fillStyle='#c8b594'; x.beginPath(); x.ellipse(m[0],256-104*s,46*s,8*s,0,0,7); x.fill(); x.fillStyle='#efe6d0'; for(var i=0;i<7;i++){ x.beginPath(); x.ellipse(m[0]+(R()-0.5)*66*s,256-(112+R()*20)*s,4*s,2.8*s,0,0,7); x.fill(); } }); });
  cell(15,function(){ [[128,206,44,52,0],[88,140,36,46,-0.4],[168,134,38,48,0.35],[70,74,28,36,-0.5],[140,66,30,40,0.1],[196,72,26,34,0.5]].forEach(function(p,i){ x.save(); x.translate(p[0],p[1]); x.rotate(p[4]); var g=x.createRadialGradient(-8,-14,4,0,0,p[3]); g.addColorStop(0,'#93ad6c'); g.addColorStop(1,'#4d6b3a'); x.fillStyle=g; x.beginPath(); x.ellipse(0,0,p[2],p[3],0,0,7); x.fill(); x.strokeStyle='#e9e2c2'; x.lineWidth=1.2; for(var a=-3;a<=3;a++)for(var b=-3;b<=3;b++){ var px=a*p[2]/3.6, py=b*p[3]/3.6; if((px*px)/(p[2]*p[2])+(py*py)/(p[3]*p[3])>0.8)continue; x.beginPath(); x.moveTo(px-3,py-4); x.lineTo(px,py); x.lineTo(px+4,py-3); x.stroke(); } if(i>2){ x.fillStyle='#b23a5c'; for(a=-1;a<=1;a++){ x.beginPath(); x.ellipse(a*p[2]*0.5,-p[3]*0.92,6,9,a*0.4,0,7); x.fill(); } } x.restore(); }); });
  function bark(i,h,s,l,fn){ cell(i,function(){ x.fillStyle=hsl(h,s,l); x.fillRect(0,0,256,256); fn(); }); }
  function wr(fn){ x.save(); fn(); x.translate(-256,0); fn(); x.translate(512,0); fn(); x.restore(); }   // tiles round a trunk
  function furrows(n,h,s,l,dl,w0,w1,wob){ for(var k=0;k<n;k++){ var px=R()*256, w=w0+R()*(w1-w0), y0=R()*256-80, L=60+R()*220, a=R()*wob-wob/2, b=R()*wob-wob/2, col=hsl(h+R()*10-5,s,l+(R()-0.5)*dl); wr(function(){ x.strokeStyle=col; x.lineWidth=w; x.beginPath(); x.moveTo(px,y0); x.bezierCurveTo(px+a,y0+L*0.33,px+b,y0+L*0.66,px+a*0.4,y0+L); x.stroke(); }); } }
  bark(16,30,12,34,function(){ furrows(150,30,12,40,26,3,9,22); furrows(70,26,14,15,8,2.5,6,26); });
  bark(17,20,34,17,function(){ for(var k=0;k<120;k++){ var px=R()*256, py=R()*256, w=18+R()*24, h=26+R()*46, col=hsl(19+R()*12,42+R()*14,36+R()*18), r=(R()-0.5)*0.3; [-256,0,256].forEach(function(dy){ wr(function(){ x.save(); x.translate(px,py+dy); x.rotate(r); x.fillStyle=col; x.beginPath(); x.ellipse(0,0,w/2,h/2,0,0,7); x.fill(); x.fillStyle='rgba(255,220,170,0.10)'; x.beginPath(); x.ellipse(-w*0.12,-h*0.1,w*0.3,h*0.3,0,0,7); x.fill(); x.restore(); }); }); } furrows(44,18,30,10,6,2,4.5,30); });
  bark(18,22,12,27,function(){ for(var k=0;k<420;k++){ var px=R()*256, py=R()*256, col=hsl(20+R()*14,10+R()*10,22+R()*24); wr(function(){ x.fillStyle=col; x.beginPath(); x.ellipse(px,py,7+R()*6,5+R()*5,0,0,7); x.fill(); }); } furrows(40,20,12,12,6,1.5,3.5,14); });
  bark(19,48,12,82,function(){ furrows(90,50,14,84,12,3,12,10); for(var k=0;k<26;k++){ var px=R()*256, py=R()*256, w=8+R()*26; wr(function(){ x.fillStyle='rgba(34,30,26,0.82)'; x.beginPath(); x.ellipse(px,py,w,1.6+R()*2.6,0,0,7); x.fill(); }); } for(k=0;k<5;k++){ px=R()*256; py=R()*256; wr(function(){ x.fillStyle='#1f1b18'; x.beginPath(); x.ellipse(px,py,15,9,0,0,7); x.fill(); x.strokeStyle='#4a443c'; x.lineWidth=2.5; x.beginPath(); x.ellipse(px,py-7,21,11,0,3.3,6.1); x.stroke(); }); } });
  bark(20,14,38,25,function(){ furrows(230,14,42,33,24,4,13,16); furrows(120,10,42,10,7,3,8,20); furrows(60,20,40,48,10,1.2,3,14); });
  bark(21,24,8,17,function(){ furrows(200,24,8,21,18,2,7,34); furrows(80,10,10,6,4,2,6,40); });
  bark(22,18,20,33,function(){ furrows(240,18,22,40,30,2,6,12); furrows(60,14,20,16,8,1.6,4,14); });
  cell(23,function(){ x.fillStyle='#4a3424'; x.fillRect(0,0,256,256); for(var r=122;r>3;r-=5.5){ x.fillStyle=hsl(28+R()*6,42,50+R()*16); x.beginPath(); x.arc(128,128,r,0,7); x.fill(); x.strokeStyle='rgba(90,56,30,0.6)'; x.lineWidth=1.5; x.stroke(); } for(var k=0;k<7;k++){ var a=R()*6.283; ln(128,128,128+Math.cos(a)*118,128+Math.sin(a)*118,1.6,'rgba(70,42,22,0.7)'); } });
  cell(24,function(){ x.fillStyle='#fff'; x.fillRect(0,0,256,256); });
  cell(25,function(){ x.fillStyle='#4c5c2c'; x.fillRect(0,0,256,256); for(var i=0;i<1500;i++)ln(R()*256,R()*256,R()*256,R()*256,0,'#000'); leaves(900,180,5,70,96,40,16,40,0,128,128); });
  return solidEdges(x,W,H,c,c); })();
atlT.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy()); S.atlas=atlT;

/* ---------- tree and plant shapes ---------- */
function Shape(){ this.p=[]; this.n=[]; this.u=[]; this.c=[]; this.d=[]; this.i=[]; this.k=0; }
Shape.prototype={
 v:function(x,y,z,nx,ny,nz,u,v,ao,sw,bk,du,dv){ this.p.push(x,y,z); this.n.push(nx,ny,nz); this.u.push(u,v); this.c.push(ao,sw,bk); this.d.push(du||0,dv||0); return this.k++; },
 uv:function(cell,u,v){ return [((cell%AC)+0.012+0.976*u)/AC,(((cell/AC)|0)+0.012+0.976*v)/AR]; },
 tube:function(P,seg,cell,reps,fl){ // P: [x,y,z,r,ao,sway]
  var i, k, r, rows=[], sr=Math.max(1,Math.round(seg/reps)), dist=0; seg=sr*reps;
  for(i=0;i<P.length;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(P.length-1,i+1)], tx=b[0]-a[0], ty=b[1]-a[1], tz=b[2]-a[2], l=Math.hypot(tx,ty,tz)||1; tx/=l; ty/=l; tz/=l; if(i)dist+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]);
   var ux=Math.abs(ty)>0.9?1:0, uy=Math.abs(ty)>0.9?0:1, sx=uy*tz, sy=-ux*tz, sz=ux*ty-uy*tx, sl=Math.hypot(sx,sy,sz)||1; sx/=sl; sy/=sl; sz/=sl; var qx=ty*sz-tz*sy, qy=tz*sx-tx*sz, qz=tx*sy-ty*sx, row=[];
   for(r=0;r<reps;r++)for(k=0;k<=sr;k++){ var th=(r*sr+k)/seg*PI*2, c=Math.cos(th), s=Math.sin(th), nx=sx*c+qx*s, ny=sy*c+qy*s, nz=sz*c+qz*s, rr=P[i][3]*(fl?fl(th,P[i][1]):1), uv=this.uv(cell,k/sr,i&1); row.push(this.v(P[i][0]+nx*rr,P[i][1]+ny*rr,P[i][2]+nz*rr,nx,ny,nz,uv[0],uv[1],P[i][4],P[i][5],1,(r*sr+k)/seg*PI*2*P[0][3],dist)); }
   rows.push(row); }
  for(i=0;i<rows.length-1;i++)for(r=0;r<reps;r++)for(k=0;k<sr;k++){ var o=r*(sr+1)+k, A=rows[i][o], B2=rows[i][o+1], C2=rows[i+1][o], D=rows[i+1][o+1]; this.i.push(A,C2,B2, B2,C2,D); }
  return this; },
 card:function(b,dir,side,len,wid,cell,o){ o=o||{}; var n=o.seg||2, i, r=[], bend=o.bend||0, nn=o.n; for(i=0;i<=n;i++){ var s=i/n, x=b[0]+dir[0]*len*s, y=b[1]+dir[1]*len*s+bend*len*s*s, z=b[2]+dir[2]*len*s, ao=mix(o.a0==null?0.6:o.a0,o.a1==null?1:o.a1,s), sw=mix(o.s0||0,o.s1==null?0.4:o.s1,s), w=wid/2, u0=this.uv(cell,s,0), u1=this.uv(cell,s,1); if(o.up){ u0=this.uv(cell,0,1-s); u1=this.uv(cell,1,1-s); } if(o.hang){ u0=this.uv(cell,0,s); u1=this.uv(cell,1,s); }
   r.push(this.v(x-side[0]*w,y-side[1]*w,z-side[2]*w,nn[0],nn[1],nn[2],u0[0],u0[1],ao,sw,0),this.v(x+side[0]*w,y+side[1]*w,z+side[2]*w,nn[0],nn[1],nn[2],u1[0],u1[1],ao,sw,0)); }
  for(i=0;i<n;i++){ var q=i*2; this.i.push(r[q],r[q+1],r[q+2], r[q+1],r[q+3],r[q+2]); } return this; },
 up:function(x,z,w,h,cell,a,o){ o=o||{}; var c=Math.cos(a), s=Math.sin(a); o.up=1; o.seg=1; o.n=o.n||[0.0,1,0.0]; if(o.a0==null)o.a0=0.55; return this.card([x,o.y||0,z],[0,1,0],[c,0,s],h,w,cell,o); },
 blob:function(det,sq,rough,seed,col){ var g=new THREE.IcosahedronGeometry(1,det), a=g.attributes.position, i, m={}, base=this.k; for(i=0;i<a.count;i++){ var x=a.getX(i), y=a.getY(i), z=a.getZ(i), q=1+rough*(gn(x*1.3+seed,y*1.3+z*0.9)+0.5*gn(z*2.7+seed,x*2.7-y*2.1)); m[i]=[x*q,y*q*sq,z*q]; }
  for(i=0;i<a.count;i+=3){ var A=m[i], B2=m[i+1], C2=m[i+2], ux=B2[0]-A[0], uy=B2[1]-A[1], uz=B2[2]-A[2], vx=C2[0]-A[0], vy=C2[1]-A[1], vz=C2[2]-A[2], nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, l=Math.hypot(nx,ny,nz)||1, uv=this.uv(col||24,0.5,0.5), self=this; [A,B2,C2].forEach(function(p){ var pl=Math.hypot(p[0],p[1]/sq,p[2])||1; self.i.push(self.v(p[0],p[1],p[2],(nx/l*0.6+p[0]/pl*0.4),(ny/l*0.6+p[1]/pl*0.4),(nz/l*0.6+p[2]/pl*0.4),uv[0],uv[1],0.72+0.28*clamp(p[1]+0.6,0,1),0,1,(p[0]+p[2]*0.7)*1.2,(p[1]+p[2]*0.4)*1.2)); }); } return this; },
 geo:function(){ var g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2)); g.setAttribute('aC',new THREE.Float32BufferAttribute(this.c,3)); g.setAttribute('aD',new THREE.Float32BufferAttribute(this.d,2)); g.setIndex(this.k>65000?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1)); return g; }
};
function nrm(a){ var l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }
function crs(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
var TREES=[
 function(sd){ var g=new Shape(), n0=0, r=function(){ return h3(n0++,sd,200); }, i, k, tall=sd===2?1.18:sd===3?0.88:1, wide=sd===3?1.22:sd===2?0.86:1, lobes=[];   // cottonwood: a short thick bole, big limbs, and a lopsided crown made of several heads of leaves
   g.tube([[0,-0.4,0,0.78,0.6,0],[0,0.4,0,0.54,0.72,0],[0.12,1.8,0.05,0.46,0.8,0],[0.22,3.6*tall,0.1,0.40,0.8,0.02],[0.1,6.6*tall,-0.1,0.24,0.7,0.05],[0.3,9.6*tall,0.1,0.08,0.6,0.12]],8,16,2);
   var nl=Q.simple?5:8; for(i=0;i<nl;i++){ var a=i*2.39996+r()*0.9, h=(3.2+4.2*i/nl+r()*0.8)*tall, L=(4.4-1.7*i/nl+r()*1.4)*wide, e=0.25+0.55*(i/nl)+r()*0.35, d=[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)], t=[0.2+d[0]*L,h+d[1]*L,d[2]*L]; g.tube([[0.18,h,0.05,0.24*(1-0.4*i/nl),0.68,0.02],[0.2+d[0]*L*0.55,h+d[1]*L*0.45,d[2]*L*0.55,0.15,0.6,0.06],[t[0],t[1],t[2],0.05,0.6,0.14]],5,16,1); lobes.push([t[0],t[1]+0.4,t[2],1.55+r()*0.85]); }
   lobes.push([0.3,10.0*tall,0.1,2.0],[0.1,7.6*tall,0,2.3]);
   lobes.forEach(function(b){ var m=Q.simple?4:9; for(k=0;k<m;k++){ var u=r()*1.75-0.75, th=k*2.39996+r()*0.8, rr=Math.sqrt(Math.max(0,1-u*u)), n=[Math.cos(th)*rr,u,Math.sin(th)*rr], q=b[3]*(0.42+0.55*r()), c=[b[0]+n[0]*q*1.15,b[1]+n[1]*q*0.85,b[2]+n[2]*q*1.15], f=nrm([n[0]+(r()-0.5)*1.5,n[1]*0.5+(r()-0.5),n[2]+(r()-0.5)*1.5]), s2=nrm(crs(f,[0.02,1,0.03])), up=crs(s2,f), z=(Q.simple?3.7:2.35)*(0.75+0.5*r()), out=nrm([c[0]*0.9,(c[1]-7*tall)*0.8+1.2,c[2]*0.9]), lit=clamp(0.62+0.065*(c[1]-7*tall)+0.10*u,0.40,1.0); g.card([c[0]-up[0]*z/2,c[1]-up[1]*z/2,c[2]-up[2]*z/2],up,s2,z,z,2,{seg:1,n:nrm([n[0]*0.5+out[0],n[1]*0.4+out[1],n[2]*0.5+out[2]]),a0:lit*0.9,a1:lit*1.08,s0:0.2,s1:0.42}); } });
   g.H=12.6*tall+0.6; g.W=13.4*wide; return g; },
 function(sd){ var g=new Shape(), r=function(a){ return h3(a,sd,210); }, i, H=20, P=[], bx=(r(1)-0.5)*0.7, bz=(r(2)-0.5)*0.7; for(i=0;i<=7;i++){ var t=i/7; P.push([bx*Math.sin(t*2.6),t*19.4-(i?0:0.4),bz*Math.sin(t*3),mix(0.40,0.05,Math.pow(t,0.85))+(i?0:0.12),0.72+0.2*t,t*t*0.12]); } g.tube(P,8,17,2);   // ponderosa: orange bark, long bare trunk, open crown
   var n=Q.simple?15:30; for(i=0;i<n;i++){ t=i/(n-1); var y=H*(0.34+0.61*t), a=i*2.39996+r(i)*0.7, L=(3.7*Math.pow(1-t,0.62)+1.0)*(0.74+0.5*r(i+40))*(Q.simple?1.15:1), e=-0.22+0.75*t+0.2*(r(i+70)-0.5), d=[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)], s=[-Math.sin(a),0,Math.cos(a)], s2=crs(d,s), N=nrm([d[0]*0.75,0.75,d[2]*0.75]), b=[bx*Math.sin(y/19.4*2.6),y,bz*Math.sin(y/19.4*3)], w=L*(0.74+0.2*r(i+90));
     g.card(b,d,s,L,w,0,{n:N,bend:-0.07,a0:0.44+0.2*t,a1:0.92+0.12*t,s1:0.34+0.2*t}); g.card(b,d,s2,L*0.94,w*0.82,0,{n:N,bend:-0.04,a0:0.42+0.2*t,a1:0.90,s1:0.34+0.2*t}); }
   for(i=0;i<3;i++)g.card([0,H*0.93,0],nrm([Math.cos(i*2.1)*0.25,1,Math.sin(i*2.1)*0.25]),[Math.cos(i*1.05),0,Math.sin(i*1.05)],2.1,1.9,0,{n:[0,1,0],a0:0.8,s1:0.6}); g.H=H+1.4; g.W=9.4; return g; },
 function(sd){ var g=new Shape(), r=function(a){ return h3(a,sd,220); }, i, H=21; g.tube([[0,-0.4,0,0.42,0.55,0],[0,2,0,0.30,0.6,0],[0,9,0,0.2,0.6,0.03],[0,20.4,0,0.03,0.8,0.16]],6,18,1);   // spruce: a spire, dark, boughs to the ground
   var n=Q.simple?20:46; for(i=0;i<n;i++){ var t=i/(n-1), y=H*(0.055+0.90*t), a=i*2.39996+r(i)*0.5, L=(3.55*Math.pow(1-t,0.86)+0.42)*(0.82+0.34*r(i+40))*(Q.simple?1.2:1), e=-0.30+0.46*t, d=[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)], s=[-Math.sin(a),0,Math.cos(a)], N=nrm([d[0],0.62,d[2]]), w=L*(0.86+0.2*r(i+80));
     g.card([0,y,0],d,s,L,w,1,{n:N,bend:0.09-0.16*(1-t),a0:0.34+0.22*t,a1:0.90+0.15*t,s1:0.22+0.24*t}); if(!Q.simple&&i%2)g.card([0,y+0.1,0],d,crs(d,s),L*0.9,w*0.6,1,{n:N,bend:-0.06,a0:0.34,a1:0.85,s1:0.22+0.2*t}); }
   for(i=0;i<2;i++)g.card([0,H*0.9,0],[0,1,0],[Math.cos(i*1.57),0,Math.sin(i*1.57)],2.5,1.1,1,{n:[0,1,0],a0:0.8,s1:0.5}); g.H=H+0.5; g.W=8; return g; },
 function(sd){ var g=new Shape(), r=function(a){ return h3(a,sd,230); }, i, H=12, b1=(r(1)-0.5)*1.3, b2=(r(2)-0.5)*1.0; function ax(y){ var t=y/H; return [b1*t*t,b2*t*t]; } var P=[]; for(i=0;i<=6;i++){ var y=i/6*11, c=ax(y); P.push([c[0],y-(i?0:0.4),c[1],mix(0.19,0.035,i/6)+(i?0:0.05),0.92,Math.pow(i/6,2)*0.16]); } g.tube(P,6,19,1);   // aspen: white bark, gold leaves
   var n=Q.simple?16:38; for(i=0;i<n;i++){ var t=i/(n-1), yy=H*(0.36+0.62*t), th=i*2.39996+r(i), q=ax(yy), R1=(2.0*Math.sin(PI*Math.pow(clamp(t*0.86+0.12,0,1),0.8))+0.25)*(0.35+0.75*r(i+50)), nn=[Math.cos(th),0.25,Math.sin(th)], c2=[q[0]+nn[0]*R1,yy,q[1]+nn[2]*R1], f=nrm([nn[0]+(r(i+80)-0.5)*1.4,(r(i+90)-0.5)*0.9,nn[2]+(r(i+100)-0.5)*1.4]), s=nrm(crs(f,[0.02,1,0.03])), up=crs(s,f), z=(Q.simple?2.9:2.05)*(0.8+0.5*r(i+120)); g.card([c2[0]-up[0]*z/2,c2[1]-up[1]*z/2,c2[2]-up[2]*z/2],up,s,z,z,3,{seg:1,n:nrm([nn[0],0.65,nn[2]]),a0:0.74,a1:1.0,s0:0.4,s1:0.75}); }
   g.H=H+0.7; g.W=5.4; return g; },
 function(sd){ var g=new Shape(), r=function(a){ return h3(a,sd,240); }, i, H=74, ys=[-1,0.3,1.2,2.6,5,9,15,23,33,45,58,71.5], P=ys.map(function(y,k){ var h=Math.max(0,y); return [0.5*Math.sin(h*0.05+sd),y,0.5*Math.sin(h*0.04+sd*2),2.75*Math.pow(Math.max(0.0001,1-h/82),0.85)+2.0*Math.exp(-h/2.4)-(k===11?0.35:0),0.58+0.4*clamp(h/18,0,1),h>40?(h-40)*0.002:0]; });   // the giants: a fluted trunk as wide as a cabin, no limbs till you crane your neck
   var ph=r(3)*6; g.tube(P,Q.simple?12:24,20,Q.simple?3:6,function(th,y){ var e=Math.exp(-Math.max(0,y)/7); return 1+0.13*e*Math.cos(5*th+ph)+0.07*e*Math.cos(9*th+ph*2)+0.035*Math.cos(13*th+ph); });
   var n=Q.simple?16:38; for(i=0;i<n;i++){ var t=i/(n-1), y=24+46*t+r(i)*1.5, a=i*2.39996+r(i+9), L=(9.2*Math.pow(1-t,0.55)+2.2)*(0.62+0.6*r(i+30)), R0=2.6*Math.pow(1-y/82,0.85), e=0.05+0.42*t, d=[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)], s=[-Math.sin(a),0,Math.cos(a)], b=[d[0]*R0*0.8,y,d[2]*R0*0.8], tip=[b[0]+d[0]*L,b[1]+d[1]*L-0.6,b[2]+d[2]*L]; if(!Q.simple||i%2)g.tube([[b[0],b[1],b[2],0.34*(1-t*0.6),0.6,0.02],[b[0]+d[0]*L*0.5,b[1]+d[1]*L*0.5-0.5,b[2]+d[2]*L*0.5,0.18*(1-t*0.6),0.55,0.07],[tip[0],tip[1],tip[2],0.05,0.6,0.16]],4,20,1);
     for(var k=0;k<(Q.simple?2:5);k++){ var f=0.32+0.17*k+0.1*r(i*7+k), aa=a+(k%2?0.75:-0.75)*(0.5+0.7*r(i*5+k)), ee=-0.32+0.3*r(i*3+k), dd=[Math.cos(aa)*Math.cos(ee),Math.sin(ee),Math.sin(aa)*Math.cos(ee)], z=(3.4+2.6*r(i*11+k))*(Q.simple?1.5:1)*(1-0.35*t), q=[b[0]+d[0]*L*f,b[1]+d[1]*L*f-0.4,b[2]+d[2]*L*f]; g.card(q,dd,nrm([-Math.sin(aa),0.35*(r(i+k)-0.5),Math.cos(aa)]),z,z*0.95,4,{n:nrm([dd[0]*0.7,0.8,dd[2]*0.7]),bend:-0.26,a0:0.55,a1:1,s0:0.1,s1:0.3}); } }
   for(i=0;i<5;i++)g.card([0.3,67+i,0.3],nrm([Math.cos(i*1.3)*0.7,1,Math.sin(i*1.3)*0.7]),[Math.cos(i*1.3+1.57),0,Math.sin(i*1.3+1.57)],4.6,4,4,{n:[0,1,0],a0:0.8,s1:0.4}); g.H=H+1; g.W=23; return g; },
 function(sd){ var g=new Shape(), n=0, r=function(){ return h3(n++,sd,250); }, moss=[];   // the trees of the Blackwood: dead, and still reaching
   function limb(p,d,L,R0,dep){ var k, P=[], q=p.slice(), dd=d.slice(), S0=dep===0?5:dep===1?3:2, sw=dep*0.05; for(k=0;k<=S0;k++){ var t=k/S0; P.push([q[0],q[1],q[2],R0*(1-t*(dep===0?0.55:0.8))+(dep===0&&k===0?R0*0.75:0),0.7+0.2*t,sw*t]); var b=dep===0?0.30:0.55; dd=nrm([dd[0]+(r()-0.5)*b*1.6,dd[1]+(r()-0.5)*b+(dep?0.05:0.18),dd[2]+(r()-0.5)*b*1.6]); q=[q[0]+dd[0]*L/S0,q[1]+dd[1]*L/S0,q[2]+dd[2]*L/S0]; }
     g.tube(P,dep===0?7:dep===1?5:3,21,1); if(dep>=1&&r()<0.4)moss.push(P[P.length-1]);
     if(dep<(Q.simple?2:3)){ var m=dep===0?5:dep===1?3:2; for(k=0;k<m;k++){ var i=Math.max(1,Math.min(S0,Math.round(S0*(dep===0?0.45+0.6*k/m:0.4+0.6*(k+1)/m)))), a=k/m*6.283+r()*1.6, e=0.15+r()*0.85, c=P[i], ce=Math.cos(e); limb([c[0],c[1],c[2]],nrm([Math.cos(a)*ce+dd[0]*0.4,Math.sin(e)*(r()<0.24?-0.5:1),Math.sin(a)*ce+dd[2]*0.4]),L*(0.50+0.22*r()),Math.max(0.028,c[3]*0.58),dep+1); } } }
   limb([0,-0.4,0],nrm([(r()-0.5)*0.5,1,(r()-0.5)*0.5]),6.6+r()*1.6,0.42,0); for(var j=0;j<4;j++){ var a=j*1.57+r(); g.tube([[Math.cos(a)*0.3,0.55,Math.sin(a)*0.3,0.17,0.6,0],[Math.cos(a)*1.0,0.10,Math.sin(a)*1.0,0.12,0.6,0],[Math.cos(a+0.3)*1.9,-0.25,Math.sin(a+0.3)*1.9,0.05,0.6,0]],4,21,1); }
   moss.slice(0,5).forEach(function(m,k){ g.card([m[0],m[1]+0.1,m[2]],[0,-1,0],[Math.cos(k),0,Math.sin(k)],2.3,0.95,12,{hang:1,seg:2,n:[0,0.6,0.4],a0:1.0,a1:0.8,s1:0.7}); }); g.H=12.6; g.W=12.5; return g; },
 function(sd){ var g=new Shape(), r=function(a){ return h3(a,sd,260); }, i; g.tube([[0,-0.3,0,0.3,0.6,0],[0.1,0.7,0,0.2,0.7,0],[0,2.6,0.1,0.1,0.6,0.02],[0,4.6,0,0.03,0.6,0.05]],5,22,1);   // juniper
   var n=Q.simple?12:27; for(i=0;i<n;i++){ var t=i/(n-1), y=0.75+3.9*t, a=i*2.39996, R1=1.35*Math.pow(1-t,0.75)*(0.7+0.4*r(i)), nn=[Math.cos(a),0.3,Math.sin(a)], f=nrm([nn[0]+(r(i+9)-0.5),(r(i+19)-0.5)*0.6,nn[2]+(r(i+29)-0.5)]), s=nrm(crs(f,[0.02,1,0.03])), up=crs(s,f), z=(1.75*(1-t*0.42))*(Q.simple?1.4:1); g.card([nn[0]*R1-up[0]*z/2,y-up[1]*z/2,nn[2]*R1-up[2]*z/2],up,s,z,z,8,{seg:1,n:nrm([nn[0],0.5,nn[2]]),a0:0.55,a1:0.98,s0:0.05,s1:0.16}); } g.H=5.4; g.W=4; return g; },
 function(sd){ var g=new Shape(), r=function(a){ return h3(a,sd,270); }, i; g.tube([[0,-0.3,0,0.42,0.6,0],[0.3,1.5,0,0.3,0.7,0],[1.0,3.2,0.1,0.23,0.7,0.02],[2.2,4.8,0,0.15,0.7,0.04],[3.6,5.8,0,0.07,0.7,0.08]],6,16,1);   // coast cypress, combed inland by the sea wind
   g.tube([[0.6,2.3,0,0.16,0.7,0.02],[1.0,3.8,0.9,0.1,0.7,0.05],[2.4,5.0,1.5,0.04,0.7,0.09]],4,16,1); g.tube([[0.6,2.5,0,0.15,0.7,0.02],[1.2,4.0,-0.9,0.1,0.7,0.05],[2.6,5.2,-1.4,0.04,0.7,0.09]],4,16,1);
   var n=Q.simple?10:24; for(i=0;i<n;i++){ var t=r(i), x=0.6+t*4.8, y=4.3+t*2.1+(r(i+9)-0.5)*0.9, z=(r(i+19)-0.5)*3.6*(1-Math.abs(t-0.45)), f=nrm([0.25,1,(r(i+29)-0.5)*1.1]), L=2.9*(0.8+0.4*r(i+39)); g.card([x-L*0.45,y,z],nrm([1,0.26,(r(i+49)-0.5)*0.4]),nrm(crs(f,[1,0.2,0])),L,2.0,5,{n:[0.1,1,0],a0:0.66,a1:1,s0:0.06,s1:0.2}); if(i%2)g.card([x-L*0.45,y-0.2,z],nrm([1,0.24,0]),[0,1,0.15],L,1.5,5,{n:[0.1,0.8,0.4],a0:0.5,a1:0.9,s0:0.06,s1:0.2}); } g.H=7.9; g.W=11; g.off=2.2; return g; }
];
var ITEMS=[
 {f:function(){ var g=new Shape(); for(var i=0;i<4;i++)g.up(0.1*Math.cos(i*2),0.1*Math.sin(i*2),1.35,0.98,7,i*0.785+0.2,{s1:0.34}); return g; },sh:1},                                         // sagebrush
 {f:function(){ var g=new Shape(); for(var i=0;i<3;i++)g.up(0,0,1.05,1.15,10,i*1.047,{s1:0.12}); return g; },sh:0},                                                                         // yucca
 {f:function(){ return new Shape().blob(1,0.62,0.55,3); },rock:1,y:0.05,k:0.34,sh:0},                                                                                                          // rock
 {f:function(){ return new Shape().blob(2,0.74,0.5,9); },rock:1,y:0.12,k:1.5,sh:1},                                                                                                           // boulder
 {f:function(){ var g=new Shape(); for(var i=0;i<8;i++){ var a=i/8*6.283+0.3*(i%2), e=0.95-0.2*(i%3); g.card([Math.cos(a)*0.05,0.02,Math.sin(a)*0.05],[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)],[-Math.sin(a),0,Math.cos(a)],1.15,0.52,6,{n:nrm([Math.cos(a)*0.4,1,Math.sin(a)*0.4]),bend:-0.62,seg:3,a0:0.5,a1:1.05,s1:0.34}); } return g; },sh:0},   // fern
 {f:function(){ var g=new Shape(); g.tube([[-3.4,0.34,0,0.42,0.7,0],[-1.2,0.36,0.08,0.39,0.75,0],[1.2,0.32,-0.05,0.34,0.75,0],[3.6,0.26,0.05,0.27,0.7,0]],8,18,1); [[-3.4,0.34,0.42,-1],[3.6,0.26,0.27,1]].forEach(function(e){ var uv, c=[], i, m=g.uv(23,0.5,0.5), z=g.v(e[0],e[1],e[3]*0,e[3],0,0,m[0],m[1],0.9,0,0); for(i=0;i<=8;i++){ var a=i/8*6.283; uv=g.uv(23,0.5+0.46*Math.cos(a),0.5+0.46*Math.sin(a)); c.push(g.v(e[0],e[1]+Math.sin(a)*e[2],Math.cos(a)*e[2],e[3],0,0,uv[0],uv[1],0.9,0,0)); } for(i=0;i<8;i++)g.i.push(z,c[i],c[i+1]); }); return g; },sh:1},   // fallen log
 {f:function(){ var g=new Shape(); for(var i=0;i<4;i++)g.up(0,0,2.6,1.5,11,i*0.785,{s1:0.05}); return g; },sh:0},                                                                          // bramble
 {f:function(){ var g=new Shape(); g.up(0,0,0.42,0.42,14,0.3,{s1:0}); g.up(0.02,0,0.42,0.42,14,1.9,{s1:0}); return g; },sh:0},                                                               // toadstools
 {f:function(){ var g=new Shape(); g.up(0,0,0.95,1.9,13,0.3,{s1:0.5}); g.up(0.05,0.05,0.95,1.9,13,1.9,{s1:0.5}); return g; },sh:0},                                                          // cattails
 {f:function(){ var g=new Shape(); g.up(0,0,0.85,0.8,15,0.3,{s1:0}); g.up(0.05,0.05,0.85,0.75,15,1.6,{s1:0}); return g; },sh:0},                                                              // prickly pear
 {f:function(){ var g=new Shape(); for(var i=0;i<4;i++)g.up(0.1*Math.cos(i*2),0.1*Math.sin(i*2),1.7,1.35,9,i*0.785,{s1:0.4}); return g; },sh:1},                                               // bush
 {f:function(){ var g=new Shape(); g.tube([[-2.6,0.12,0.2,0.22,0.8,0],[-0.8,0.22,-0.1,0.26,0.9,0],[1.1,0.18,0.15,0.2,0.9,0],[2.7,0.5,-0.2,0.07,0.9,0]],6,24,1); g.tube([[0.6,0.2,0,0.12,0.8,0],[1.2,0.75,0.6,0.08,0.9,0],[1.5,1.2,1.0,0.02,0.9,0]],4,24,1); g.tube([[-1.4,0.2,0,0.1,0.8,0],[-1.7,0.7,-0.6,0.05,0.9,0]],4,24,1); return g; },sh:1,tint:[0.66,0.62,0.56]}   // driftwood
];

/* ---------- plants near you: the real thing ---------- */
var FVS=['attribute vec3 aC; attribute vec2 aD; attribute vec4 aI,aJ; uniform vec3 uCam; uniform vec4 uFR; varying vec2 vU,vD; varying vec3 vN,vW3,vT; varying vec4 vK;',   // uFR: near-far swap distance, tint amount
 'vec3 place(out vec3 nn){ float c=cos(aJ.x),s=sin(aJ.x); vec3 p=position*aI.w; p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s); nn=vec3(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s);',
 ' vec2 q=aI.xz; float g=texture2D(uNoi,(q-uGO)*.0062).r; float sw=aC.y*(uFR.w>0.?1.:min(1.,aI.w)); p.xz+=uWind.xy*sw*uWind.z*(.25+1.5*g*g)*(1.+.35*sin(uT*1.7+q.x*.4+q.y*.3)); p+=vec3(sin(uT*3.1+position.x*2.3+position.y*1.7+aJ.x),cos(uT*2.7+position.z*2.1+aJ.x)*.6,sin(uT*2.9+position.z*2.6+position.y))*.045*aC.y*(.4+uWind.z); return p; }'].join('\n');
// a tree with an axe in it. uCt: which way it will fall, how deep the undercut has gone, and the height of the cut. uCu: slope of the notch's roof; which piece this is (1 the stump, -1 the trunk); how far the saw has come from behind
var CUTFS='varying vec3 vL; uniform vec4 uCt,uCu; float cutAway(){ float d=dot(vL.xz,uCt.xy); if(d>uCt.z&&vL.y>uCt.w&&vL.y<uCt.w+(d-uCt.z)*uCu.x)discard; if(uCu.y>.5&&vL.y>uCt.w)discard; if(uCu.y<-.5&&vL.y<uCt.w)discard; return d<uCu.z&&abs(vL.y-uCt.w-.02)<.016?.10:1.; }';
function floraMat(cap,cut){ var CU=cut?{uCt:{value:new V4(1,0,99,0)},uCu:{value:new V4(0.75,0,-99,0)}}:{}; return shader(Object.assign({uAtl:{value:atlT},uFR:{value:new V4(1e9,0,0,0)}},CU),[LIB,FVS,cut?'varying vec3 vL;':'',
 'void main(){ vec3 nn; vec3 p=place(nn); vec4 w=modelMatrix*vec4(aI.xyz+p,1.); vW3=w.xyz; vN=mat3(modelMatrix)*nn; vU=uv; vD=aD*aI.w; vK=vec4(aC.x,aC.z,1.-smoothstep(uFR.x-4.,uFR.x,length(aI.xz-uCam.xz)),0.); vT=aJ.yzw;'+(cut?' vL=position;':'')+' gl_Position=projectionMatrix*viewMatrix*w; }'].join('\n'),
 [LIB,SHLIB,cut?CUTFS:'','uniform sampler2D uAtl,uDet; varying vec2 vU,vD; varying vec3 vN,vW3,vT; varying vec4 vK;',
 'float dith(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }',
 'void main(){ vec4 t=texture2D(uAtl,vU); if(vK.y<.5&&t.a<.38)discard; if(vK.z<.999&&dith(gl_FragCoord.xy)>vK.z)discard;'+(cut?' float kf=cutAway();':''),
 '#ifndef CAPTURE',
 ' if(vK.y<.5){ float nd=length(vW3-cameraPosition); if(nd<2.4&&dith(gl_FragCoord.xy+17.)>smoothstep(.7,2.4,nd))discard; }',
 '#ifndef SIMPLE',
 ' if(vK.y<.5){ float ef=abs(dot(normalize(cross(dFdx(vW3),dFdy(vW3))),normalize(vW3-cameraPosition))); if(ef<.30&&dith(gl_FragCoord.xy+5.)>smoothstep(.05,.30,ef))discard; }',
 '#endif',
 '#endif',
 ' vec3 alb=t.rgb*vT*vK.x'+(cut?'*kf':'')+'; vec3 N=normalize(vN);',
 '#ifdef CAPTURE',
 ' gl_FragColor=vec4(alb*(.80+.2*N.y),1.); return;',
 '#endif',
 ' if(vK.y>.5){ N=gl_FrontFacing?N:-N; vec4 q=texture2D(uDet,vD*vec2(.42,.16)); vec4 q2=texture2D(uDet,vD*1.7); float h=q.b*.6+q2.b*.4; alb*=.50+.95*h;',
 '#ifndef SIMPLE',
 '  vec3 sx=dFdx(vW3),sy=dFdy(vW3),r1=cross(sy,N),r2=cross(N,sx); float det=dot(sx,r1); float dl=length(vW3-cameraPosition); N=normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*.22*(1.-smoothstep(10.,60.,dl)));',
 '#endif',
 ' }',
 ' vec3 off=vW3-cameraPosition,V=-normalize(off); float sh=cloudShade(vW3)*sunShadow(vW3,N); float nl=dot(N,uSunD); float leaf=1.-vK.y; float lowS=mix(.42,1.,smoothstep(.04,.42,uSunD.y)); float dif=mix(max(nl,0.),clamp(nl*.66+.30,0.,1.)*lowS,leaf); float tr=leaf*pow(max(dot(-V,uSunD),0.),4.)*.55;',
 ' vec3 l=mix(uGnd,uSky,N.y*.5+.5)*(leaf>.5?.92:.9)+uSunC*sh*(dif+tr)+ptLight(vW3,N); gl_FragColor=vec4(dgFog(alb*l,off),1.); }'].join('\n'),{side:THREE.DoubleSide,defines:cap?{CAPTURE:1}:{}}); }
function depthMat(m,cut){ return shader(Object.assign({uAtl:{value:atlT},uFR:m.uniforms.uFR},cut?{uCt:m.uniforms.uCt,uCu:m.uniforms.uCu}:{}),[LIB,FVS,(cut?'varying vec3 vL; ':'')+'void main(){'+(cut?' vL=position;':'')+' vec3 nn; vec3 p=place(nn); vU=uv; vK=vec4(0.,aC.z,0.,0.); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(aI.xyz+p,1.); }'].join('\n'),
 ['#include <packing>',cut?CUTFS:'','uniform sampler2D uAtl; varying vec2 vU; varying vec4 vK; void main(){ '+(cut?'cutAway(); ':'')+'if(vK.y<.5&&texture2D(uAtl,vU).a<.38)discard; gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }'].join('\n'),{side:THREE.DoubleSide}); }
var flM=[], VAR=3, near=[], small=[], TINT0=[1,1,1];
function instGeo(g,cap){ g.setAttribute('aI',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aJ',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount=0; g.boundingSphere=new THREE.Sphere(new V3(),1e6); return g; }
var treeM=floraMat(), giantM=floraMat(), itemM=floraMat(), treeD=depthMat(treeM), giantD=depthMat(giantM), itemD=depthMat(itemM), shapes=[];
TREES.forEach(function(f,k){ near[k]=[]; shapes[k]=[]; for(var v=0;v<VAR;v++){ var s=f(v+1), cap=k===4?420:k===5||k===2?1100:700, g=instGeo(s.geo(),cap), m=new THREE.Mesh(g,k===4?giantM:treeM); m.customDepthMaterial=k===4?giantD:treeD; m.castShadow=true; m.frustumCulled=false; scene.add(m); near[k].push({m:m,cap:cap,n:0}); shapes[k].push({H:s.H,W:s.W,off:s.off||0,g:g}); } });
ITEMS.forEach(function(d,k){ var s=d.f(), cap=k===4||k===0?2600:900, g=instGeo(s.geo(),cap), m=new THREE.Mesh(g,itemM); m.customDepthMaterial=itemD; m.castShadow=!!d.sh; m.frustumCulled=false; scene.add(m); small[k]={m:m,cap:cap,n:0,d:d}; });
S.near=near;
function put(b,x,y,z,s,r,cr,cg,cb){ var i=b.n; if(i>=b.cap)return; var a=b.m.geometry.attributes.aI.array, j=b.m.geometry.attributes.aJ.array, q=i*4; a[q]=x; a[q+1]=y; a[q+2]=z; a[q+3]=s; j[q]=r; j[q+1]=cr; j[q+2]=cg; j[q+3]=cb; b.n++; }
function flush(b){ var g=b.m.geometry; g.instanceCount=b.n; b.m.visible=b.n>0; if(b.n){ var a=g.attributes.aI, j=g.attributes.aJ; a.updateRange.offset=j.updateRange.offset=0; a.updateRange.count=j.updateRange.count=b.n*4; a.needsUpdate=j.needsUpdate=true; } }
var floraAt={x:1e9,z:1e9,dirty:true}, itemCells={}, itemQ=[], itemAt={x:1e9,z:1e9,dirty:true};
function treeTint(t){ var a=0.86+0.26*t.t, w=(t.t*7.3)%1; if(t.k===3)return [a*1.04,a*(0.86+0.22*w),a*0.9]; if(t.k===5)return [a*0.72,a*0.70,a*0.74]; if(t.k===4)return [a,a*(0.96+0.06*w),a*0.96]; return [a*(0.92+0.16*w),a,a*(0.90+0.14*w)]; }
function updateTrees(x,z){ if(!floraAt.dirty&&Math.hypot(x-floraAt.x,z-floraAt.z)<9)return; floraAt.x=x; floraAt.z=z; floraAt.dirty=false; var k, v, R=Math.max(Q.treeR,Q.giantR)+14, c=G.TCELL, i, j; near.forEach(function(a){ a.forEach(function(b){ b.n=0; }); });
  for(j=Math.floor((z-R)/c);j<=Math.floor((z+R)/c);j++)for(i=Math.floor((x-R)/c);i<=Math.floor((x+R)/c);i++){ var L=G.treeCell(i,j); for(k=0;k<L.length;k++){ var t=L[k], r=(t.k===4?Q.giantR:Q.treeR)+12, dx=t.x-x, dz=t.z-z; if(dx*dx+dz*dz>r*r)continue; v=((t.t*97)|0)%VAR; var ti=t.ti||(t.ti=treeTint(t)); put(near[t.k][v],t.x,t.y,t.z,t.s,t.k===7?0.2*(t.t-0.5):t.r,ti[0],ti[1],ti[2]); } }
  near.forEach(function(a){ a.forEach(flush); }); }
function itemTint(o,d){ if(d.rock){ var h=o.y, c=G.cover(o.x,o.z,h,0.99), a=0.72+0.5*o.t; return [c.r[0]*a,c.r[1]*a,c.r[2]*a]; } if(d.tint)return d.tint; var a=0.84+0.3*o.t; return [a,a,a*0.96]; }
function updateItems(x,z,sync){ var c=G.ICELL, R=Q.itemR, i, j, k, ci=Math.floor(x/c), cj=Math.floor(z/c), miss=[]; if(!itemAt.dirty&&Math.hypot(x-itemAt.x,z-itemAt.z)<7&&!itemQ.length)return;
  if(itemQ.length&&!sync){ var t0=performance.now(); while(itemQ.length&&performance.now()-t0<1.5){ var q=itemQ.pop(); if(!itemCells[q])itemCells[q]=G.itemCell(+q.split(',')[0],+q.split(',')[1]); } if(itemQ.length)return; itemAt.dirty=true; }
  itemAt.x=x; itemAt.z=z; itemAt.dirty=false; small.forEach(function(b){ b.n=0; }); var n=Math.ceil(R/c);
  for(j=cj-n;j<=cj+n;j++)for(i=ci-n;i<=ci+n;i++){ var key=i+','+j, L=itemCells[key]; if(!L){ if(sync)L=itemCells[key]=G.itemCell(i,j); else { miss.push(key); continue; } }
    for(k=0;k<L.length;k++){ var o=L[k], d=small[o.k].d, dx=o.x-x, dz=o.z-z, r=o.k===3||o.k===5?R:R*0.86; if(dx*dx+dz*dz>r*r||o.gone)continue; var ti=o.ti||(o.ti=itemTint(o,d)); put(small[o.k],o.x,o.y-(d.y||0),o.z,o.s*(d.k||1),o.r,ti[0],ti[1],ti[2]); } }
  small.forEach(flush); if(miss.length){ miss.sort(function(a,b){ return Math.hypot(b.split(',')[0]-ci,b.split(',')[1]-cj)-Math.hypot(a.split(',')[0]-ci,a.split(',')[1]-cj); }); itemQ=miss; }
  if(Object.keys(itemCells).length>900)itemCells={}; }

/* ---------- trees far off: small pictures of themselves, taken when the game starts ---------- */
var impC=Q.simple?128:256, impRT=new THREE.WebGLRenderTarget(impC*8,impC*4,{minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,format:THREE.RGBAFormat,depthBuffer:true});
function takePictures(){ var sc=new THREE.Scene(), cam=new THREE.OrthographicCamera(-1,1,1,0,-60,60), M=floraMat(true), k, v, old=renderer.getRenderTarget(), ac=renderer.autoClear, cc=new THREE.Color(); renderer.getClearColor(cc); var ca=renderer.getClearAlpha(), sm=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false; mats.pop(); var wz=U.uWind.value.z; U.uWind.value.z=0;
  renderer.setRenderTarget(impRT); renderer.setClearColor(0x3a4426,0); renderer.clear(true,true,true); renderer.autoClear=false; impRT.scissorTest=true;
  for(k=0;k<TREES.length;k++)for(v=0;v<VAR;v++){ var s=shapes[k][v], g=s.g, a=g.attributes.aI.array, j=g.attributes.aJ.array, sv=[a[0],a[1],a[2],a[3],j[0],j[1],j[2],j[3],g.instanceCount]; a[0]=a[1]=a[2]=0; a[3]=1; j[0]=0; j[1]=j[2]=j[3]=k===5?0.72:1; g.instanceCount=1; g.attributes.aI.needsUpdate=g.attributes.aJ.needsUpdate=true; g.attributes.aI.updateRange.count=-1; g.attributes.aJ.updateRange.count=-1;
    var m=new THREE.Mesh(g,M); m.frustumCulled=false; sc.add(m); cam.left=s.off-s.W/2; cam.right=s.off+s.W/2; cam.bottom=0; cam.top=s.H; cam.updateProjectionMatrix(); impRT.viewport.set(k*impC,v*impC,impC,impC); impRT.scissor.set(k*impC+1,v*impC+1,impC-2,impC-2); renderer.setRenderTarget(impRT); renderer.render(sc,cam); sc.remove(m); g.instanceCount=0; }
  impRT.scissorTest=false; impRT.viewport.set(0,0,impC*8,impC*4); renderer.setRenderTarget(old); renderer.autoClear=ac; renderer.setClearColor(cc,ca); renderer.shadowMap.autoUpdate=sm; U.uWind.value.z=wz; floraAt.dirty=true; }
var impM=shader({uImp:{value:impRT.texture},uTR:{value:new V4(110,210,1600,0)}},[LIB,'attribute vec2 aV; attribute vec4 aI,aJ; uniform vec3 uCam; uniform vec4 uTR; varying vec2 vU; varying vec3 vN,vW3,vT; varying float vF;',   // aI: x,y,z,height · aJ: width, cell, tint, offset
 'void main(){ vec2 td=uCam.xz-aI.xz; float d=length(td); float g=step(3.5,mod(aJ.y,8.))*step(mod(aJ.y,8.),4.5); float R=mix(uTR.x,uTR.y,g); vF=smoothstep(R-4.,R,d)*(1.-smoothstep(uTR.z*.86,uTR.z,d)); if(vF<.01){ gl_Position=vec4(2.,2.,2.,1.); vU=vec2(0.); vN=vec3(0.); vW3=vec3(0.); vT=vec3(0.); return; }',
 ' td/=max(d,.01); vec3 r=vec3(td.y,0.,-td.x); vec3 w=vec3(aI.x,aI.y,aI.z)+r*(aV.x-.5)*aJ.x+vec3(0.,aV.y*aI.w,0.); float sw=aV.y*aV.y*.004*aI.w; w.xz+=uWind.xy*sw*uWind.z*(1.+sin(uT*1.4+aI.x*.3)); vW3=w; vec2 c=vec2(mod(aJ.y,8.),floor(aJ.y/8.)); vU=(c+vec2(.01+.98*aV.x,.01+.98*aV.y))/vec2(8.,4.);',
 ' vN=normalize(r*(aV.x-.5)*1.7+vec3(td.x,0.,td.y)*.62+vec3(0.,.42+.4*aV.y,0.)); vT=vec3(aJ.z,aJ.z*(1.-.06*aJ.w),aJ.z)*(.62+.42*aV.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }'].join('\n'),
 [LIB,'uniform sampler2D uImp; varying vec2 vU; varying vec3 vN,vW3,vT; varying float vF; float dith(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }',
 'void main(){ vec4 t=texture2D(uImp,vU); if(t.a<.34)discard; if(vF<.999&&dith(gl_FragCoord.xy)>vF)discard; vec3 N=normalize(vN),off=vW3-cameraPosition; float sh=cloudShade(vW3); vec3 l=mix(uGnd,uSky,N.y*.5+.5)*.9+uSunC*sh*clamp(dot(N,uSunD)*.72+.22,0.,1.)*mix(.5,1.,smoothstep(.04,.42,uSunD.y)); gl_FragColor=vec4(dgFog(t.rgb*vT*l,off),1.); }'].join('\n'),{side:THREE.DoubleSide});
var CH=256, chunks={}, chunkQ=[], chunkGeo=(function(){ return {p:new THREE.Float32BufferAttribute(new Float32Array(12),3),v:new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1],2),i:new THREE.BufferAttribute(new Uint16Array([0,1,2,1,3,2]),1)}; })();
function chunkStep(c,until){ var n=CH/G.TCELL; while(c.q<n*n){ G.treeCell(c.i*n+(c.q%n),c.j*n+((c.q/n)|0)); c.q++; if(until&&performance.now()>until&&!S.test)return false; }
  var L=[], i, lo=1e9, hi=-1e9; for(i=0;i<n*n;i++)L=L.concat(G.treeCell(c.i*n+(i%n),c.j*n+((i/n)|0))); c.ready=true; if(c.m){ scene.remove(c.m); c.m.geometry.dispose(); c.m=null; } if(!L.length)return true;
  var A=new Float32Array(L.length*4), J=new Float32Array(L.length*4); for(i=0;i<L.length;i++){ var t=L[i], v=((t.t*97)|0)%VAR, s=shapes[t.k][v]; A[i*4]=t.x; A[i*4+1]=t.y; A[i*4+2]=t.z; A[i*4+3]=s.H*t.s; J[i*4]=s.W*t.s; J[i*4+1]=t.k+v*8; J[i*4+2]=0.86+0.26*t.t; J[i*4+3]=(t.t*7.3)%1; if(t.y<lo)lo=t.y; if(t.y+s.H*t.s>hi)hi=t.y+s.H*t.s; }
  var g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',chunkGeo.p); g.setAttribute('aV',chunkGeo.v); g.setIndex(chunkGeo.i); g.setAttribute('aI',new THREE.InstancedBufferAttribute(A,4)); g.setAttribute('aJ',new THREE.InstancedBufferAttribute(J,4)); g.instanceCount=L.length; g.boundingSphere=new THREE.Sphere(new V3((c.i+0.5)*CH,(lo+hi)/2,(c.j+0.5)*CH),Math.hypot(CH*0.72,(hi-lo)/2)+8);
  c.m=new THREE.Mesh(g,impM); c.m.userData.nat=1; c.m.matrixAutoUpdate=false; scene.add(c.m); return true; }
var chunkT=0;
function updateChunks(x,z,sync,ms){ var R=Q.farR, i, j, k, ci=Math.floor(x/CH), cj=Math.floor(z/CH), n=Math.ceil(R/CH); if(sync||(chunkT++%20)===0){ chunkQ.length=0; for(j=cj-n;j<=cj+n;j++)for(i=ci-n;i<=ci+n;i++){ var d=Math.hypot(Math.max(i*CH-x,x-(i+1)*CH,0),Math.max(j*CH-z,z-(j+1)*CH,0)); if(d>R)continue; k=i+','+j; var c=chunks[k]||(chunks[k]={i:i,j:j,q:0,ready:false,m:null}); c.d=d; if(!c.ready)chunkQ.push(c); } chunkQ.sort(function(a,b){ return b.d-a.d; });
    for(k in chunks){ c=chunks[k]; if(Math.hypot((c.i+0.5)*CH-x,(c.j+0.5)*CH-z)>R*1.35+CH){ if(c.m){ scene.remove(c.m); c.m.geometry.dispose(); } delete chunks[k]; } } }
  var until=performance.now()+(ms||2); while(chunkQ.length){ c=chunkQ[chunkQ.length-1]; if(chunkStep(c,sync?0:until))chunkQ.pop(); else break; if(!sync&&performance.now()>until&&!S.test)break; if(sync&&sync!==2&&chunkQ.length&&chunkQ[chunkQ.length-1].d>560)break; } return chunkQ.length; }
S.fell=function(t){ G.fellTree(t.id,t.x,t.z); floraAt.dirty=true; var c=chunks[Math.floor(t.x/CH)+','+Math.floor(t.z/CH)]; if(c){ c.ready=false; chunkQ.push(c); } };
S.treesDirty=function(){ floraAt.dirty=true; itemAt.dirty=true; for(var k in chunks)chunks[k].ready=false; chunkT=0; };
/* the outline of a trunk at height y, taken off the shape that is really drawn, in order round it (world directions, metres, measured from the foot of the tree) */
S.trunkAt=function(t,y){ var v=((t.t*97)|0)%VAR, g=shapes[t.k][v].g, p=g.attributes.position, c=g.attributes.aC, ix=g.index, n=ix?ix.count:p.count, h=y/t.s, L=[], i, j, a, b, q, cs=Math.cos(t.r), sn=Math.sin(t.r); for(i=0;i<n;i+=3){ q=[0,1,2].map(function(k){ return ix?ix.getX(i+k):i+k; }); if(c.getZ(q[0])<0.5)continue; for(j=0;j<3;j++){ a=q[j]; b=q[(j+1)%3]; var ya=p.getY(a), yb=p.getY(b); if((ya-h)*(yb-h)<0){ var u=(h-ya)/(yb-ya), x=(p.getX(a)+(p.getX(b)-p.getX(a))*u)*t.s, z=(p.getZ(a)+(p.getZ(b)-p.getZ(a))*u)*t.s; L.push([x*cs+z*sn,z*cs-x*sn]); } } }
 var mx=0, mz=0; L.forEach(function(q){ mx+=q[0]; mz+=q[1]; }); mx/=L.length||1; mz/=L.length||1; L.forEach(function(q){ q[2]=Math.atan2(q[1]-mz,q[0]-mx); }); L.sort(function(a,b){ return a[2]-b[2]; }); var O=[]; L.forEach(function(q){ var e=O[O.length-1]; if(!e||Math.hypot(q[0]-e[0],q[1]-e[1])>0.004)O.push(q); }); O.cx=mx; O.cz=mz; return O; };
/* one tree on its own, free to move: for felling */
S.treeMesh=function(t,cut,low){ var v=((t.t*97)|0)%VAR, src=shapes[t.k][v].g, g=new THREE.InstancedBufferGeometry(), n; for(n in src.attributes)if(n!=='aI'&&n!=='aJ')g.setAttribute(n,src.attributes[n]); g.setIndex(src.index);
 if(low&&src.index){ var I2=[], ix=src.index, py=src.attributes.position, i2; for(i2=0;i2<ix.count;i2+=3)if(Math.min(py.getY(ix.getX(i2)),py.getY(ix.getX(i2+1)),py.getY(ix.getX(i2+2)))<low/t.s)I2.push(ix.getX(i2),ix.getX(i2+1),ix.getX(i2+2)); g.setIndex(I2); }   // only the foot of it, for a stump
 var c=treeTint(t); g.setAttribute('aI',new THREE.InstancedBufferAttribute(new Float32Array([0,0,0,t.s]),4)); g.setAttribute('aJ',new THREE.InstancedBufferAttribute(new Float32Array([t.r,c[0],c[1],c[2]]),4)); g.instanceCount=1; if(cut){ var cM=floraMat(0,1), mc=new THREE.Mesh(g,cM); mc.customDepthMaterial=depthMat(cM,1); mc.castShadow=true; mc.frustumCulled=false; return mc; } if(!S.loneM){ S.loneM=floraMat(); S.loneD=depthMat(S.loneM); } var m=new THREE.Mesh(g,S.loneM); m.customDepthMaterial=S.loneD; m.castShadow=true; m.frustumCulled=false; return m; };
S.Shape=Shape; S.floraMat=floraMat; S.depthMat=depthMat;
//@@END FLORA@@
//@@WATER@@
/* ---------- water: rivers, creeks, lakes and the Pacific ---------- */
var CMU={uCA:{value:null},uCB:{value:null},uCK:{value:0},uCO:{value:new V4()}}, CLIB='uniform sampler2D uCA,uCB; uniform float uCK; uniform vec4 uCO; vec4 clAt(sampler2D t,vec3 d,vec2 o){ float y=max(d.y,0.); vec3 e=normalize(vec3(d.x+o.x*y,y,d.z+o.y*y)); return texture2D(t,e.xz/(1.+e.y)*.5+.5); } vec4 cloudMap(vec3 d){ vec4 c=mix(clAt(uCA,d,uCO.xy),clAt(uCB,d,uCO.zw),uCK); return vec4(c.rgb*c.rgb*2.,c.a*c.a); }';
var clearT=dataTex(new Uint8Array([0,0,0,0]),1,1,true); CMU.uCA.value=CMU.uCB.value=clearT;
var WFS=[LIB,SHLIB,CLIB,'uniform sampler2D uWav; varying vec3 vW,vNv; varying vec4 vF,vE;',   // vF: flow x,z, roughness, ocean · vE: depth, foam, edge, white water
 'void main(){ vec3 off=vW-cameraPosition; float dist=length(off); vec3 V=-off/dist; vec2 p=vW.xz,fl=vF.xy*uT; float far=1.-smoothstep(40.,620.,dist);',
 ' vec3 a=texture2D(uWav,(p-fl)*.071).rgb,b=texture2D(uWav,(p-fl*1.35)*.19+vec2(uT*.021,-uT*.017)).rgb,c=texture2D(uWav,p*.017+vec2(uT*.006,uT*.004)).rgb;',
 ' vec2 n=((a.rg-.5)*.6+(b.rg-.5)*.55*far+(c.rg-.5)*.5)*vF.z*(.10+.90*far*far); vec3 N=normalize(vNv+vec3(n.x,0.,n.y)); float nv=max(dot(N,V),0.); float fr=.025+.975*pow(1.-nv,5.);',
 ' vec3 R=reflect(-V,N); R.y=abs(R.y)+.01; R=normalize(R); vec3 sky=dgSky(R); vec4 cl=cloudMap(R); sky=sky*(1.-cl.a)+cl.rgb; float sh=cloudShade(vW)*sunShadow(vW,vec3(0.,1.,0.));',
 ' float dp=max(vE.x+(a.b-.5)*.25,0.); float k=1.-exp(-dp*mix(.85,.34,vF.w)); vec3 shal=mix(vec3(.36,.37,.24),vec3(.16,.44,.42),vF.w),deep=mix(vec3(.055,.145,.150),vec3(.018,.125,.185),vF.w); vec3 body=mix(shal,deep,k)*(uSky*.85+uSunC*(.30+.45*max(uSunD.y,0.))*sh);',
 ' body+=vF.w*vec3(.03,.16,.13)*pow(max(1.-abs(N.y),0.),1.)*uSunC*2.2*max(dot(-V,uSunD),0.);',   // light through the backs of the waves
 ' vec3 col=mix(body,sky,fr*.92); vec3 h=normalize(uSunD+V); float sp=pow(max(dot(N,h),0.),mix(420.,140.,smoothstep(50.,900.,dist)))*(uSunD.y>-.02?1.:0.); col+=uSunC*sp*sh*1.6;',
 ' float fn=a.b*.55+b.b*.45; float foam=clamp(vE.y*(smoothstep(.34,.62,fn)+vE.y*.55),0.,1.); float ed=(1.-smoothstep(.0,.30,vE.x))*.55*smoothstep(.42,.6,fn); foam=max(foam,max(ed*vF.w+ed*.35,vE.w*smoothstep(.36,.6,fn+vE.w*.2)));',
 ' col=mix(col,vec3(.93,.96,.97)*(uSky*.95+uSunC*sh*.72),foam); float al=clamp(mix(.30,.97,k)+fr*.55+foam,0.,1.)*smoothstep(-.02,.05,vE.x+foam*.05); gl_FragColor=vec4(dgFog(col,off),al); }'].join('\n');
var CALM='attribute vec4 aF,aE; varying vec3 vW,vNv; varying vec4 vF,vE; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vNv=vec3(0.,1.,0.); vF=aF; vE=aE; gl_Position=projectionMatrix*viewMatrix*w; }';
var wU={uWav:{value:wavT},uCA:CMU.uCA,uCB:CMU.uCB,uCK:CMU.uCK}, waterM=shader(wU,CALM,WFS,{transparent:true,side:THREE.DoubleSide});
function waterMesh(P,Fl,E,I,m){ var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('aF',new THREE.Float32BufferAttribute(Fl,4)); g.setAttribute('aE',new THREE.Float32BufferAttribute(E,4)); g.setIndex(P.length/3>65000?new THREE.Uint32BufferAttribute(I,1):new THREE.Uint16BufferAttribute(I,1)); g.computeBoundingSphere(); var q=new THREE.Mesh(g,m||waterM); q.matrixAutoUpdate=false; scene.add(q); return q; }
function river(P,yf,wf,dep,spd,rough,skip){ var A=[],Fl=[],E=[],I=[],n=P.length,i,k,C=[-1,-0.72,0,0.72,1]; for(i=0;i<n;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], ex=b[0]-a[0], ez=b[1]-a[1], l=Math.hypot(ex,ez)||1, w=wf(P[i]), y=yf(P[i]), st=clamp(Math.abs(yf(b)-yf(a))/l*2.2,0,1); ex/=l; ez/=l;
    for(k=0;k<5;k++){ A.push(P[i][0]-ez*w*C[k],y,P[i][1]+ex*w*C[k]); Fl.push(ex*spd(st),ez*spd(st),rough+st*0.45,0); E.push(Math.max(0.0,(1-C[k]*C[k])*dep),st*0.22*(1-Math.abs(C[k])),C[k],clamp(st*1.1-0.30,0,0.75)); if(i<n-1&&k<4&&!(skip&&skip(P[i],P[i+1]))){ var v=i*5+k; I.push(v,v+1,v+5, v+1,v+6,v+5); } } }
  return waterMesh(A,Fl,E,I); }
river(G.RIV,function(){ return G.WL; },function(){ return G.RHW+3.6; },2.0,function(){ return 1.5; },0.55);
function creekY(p){ return p[2]-0.1; }
river(G.UPPER.P,creekY,function(p){ return (p[3]||5)+1.5; },0.8,function(s){ return 1.6+s*4; },0.5,function(a,b){ return Math.abs(a[2]-b[2])>4; });
river(G.CREEK.P,creekY,function(p){ return (p[3]||4)+1.5; },0.75,function(s){ return 1.5+s*4; },0.5);
river((function(){ var a=[], z; for(z=-2100;z<=3900;z+=25)a.push([G.moX(z),z]); return a; })(),function(){ return G.WL; },function(){ return G.MOW+7; },6,function(){ return -1.9; },0.7);
function disc(cx,cz,y,edge,dep,m){ var A=[cx,y,cz],Fl=[0.15,0.1,0.42,0],E=[dep,0,0,0],I=[],N=96,R1=[0.45,0.75,0.92,1],i,k; for(k=0;k<4;k++)for(i=0;i<N;i++){ var a=i/N*PI*2, e=edge(a,R1[k]); A.push(e[0],y,e[1]); Fl.push(0.15,0.1,0.42,0); E.push(k===3?0:k===2?dep*0.12:k===1?dep*0.5:dep*0.85,0,0,0); }
  for(i=0;i<N;i++){ var j=(i+1)%N; I.push(0,1+j,1+i); for(k=0;k<3;k++){ var p=1+k*N+i, q=1+k*N+j, r=p+N, s=q+N; I.push(p,q,r, q,s,r); } } return waterMesh(A,Fl,E,I); }
disc(G.LK.x,G.LK.z,G.WL-0.02,function(a,q){ return G.lakeEdge(a,q*1.1); },7);
disc(G.TARN.x,G.TARN.z,G.TARN.y,function(a,q){ var r=(G.TARN.r+4)*q; return [G.TARN.x+Math.cos(a)*r,G.TARN.z+Math.sin(a)*r]; },6);
/* the Pacific: rows of water laid along the shore, so the breakers come in square to the beach whatever way it bends */
var OW=['uniform float uSea;','float swell(float s,float z,out float w,out float brk){ float o=-s; float A=smoothstep(-6.,34.,o)*mix(1.,.55,smoothstep(70.,420.,o))*(1.-smoothstep(1100.,1480.,o)); float n=texture2D(uNoi,vec2(z*.0019,uT*.0016)).r; float n2=texture2D(uNoi,vec2(z*.0007+.3,floor((uT*.52)/6.2831)*.17)).g; float ph=s*.080+n*7.-uT*.52; w=pow(.5+.5*sin(ph),3.); brk=(1.-smoothstep(26.,54.,o))*smoothstep(-8.,6.,o);',
 ' float h=w*(.75+.7*n2)*A*(1.+brk*.35); h+=.38*sin(s*.029+z*.011-uT*.31)*smoothstep(20.,170.,o)*(1.-smoothstep(1100.,1480.,o)); h+=.13*sin(s*.13-z*.085+uT*.83)*smoothstep(8.,60.,o)*(1.-smoothstep(300.,800.,o)); h+=(.34*sin(ph-.9)-.10)*(1.-smoothstep(-2.,24.,o)); return h; }'].join('\n');
var oceanM=shader({uWav:wU.uWav,uCA:CMU.uCA,uCB:CMU.uCB,uCK:CMU.uCK,uSea:{value:1}},[LIB,OW,'attribute vec4 aE; varying vec3 vW,vNv; varying vec4 vF,vE;',
 'void main(){ float w,b,w2,b2; float s=aE.x,z=position.z; float h=swell(s,z,w,b),hx=swell(s+1.5,z,w2,b2),hz=swell(s,z+3.,w2,b2); vec3 p=position; p.y+=h; vNv=normalize(vec3(-(hx-h)/1.5,1.,-(hz-h)/3.)); vW=p; float dep=aE.y+h; float o=-s;',
 ' float cr=smoothstep(.62,.96,w)*b; float tr=smoothstep(.05,.7,w)*b*.45; float cap=smoothstep(.93,1.,w)*.35*smoothstep(60.,140.,o)*(1.-smoothstep(400.,900.,o))*clamp(uWind.z-.5,0.,1.); vE=vec4(dep,max(cr,max(tr,cap)),0.,0.); vF=vec4(-.5,.12,.62,1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }'].join('\n'),WFS,{transparent:true,side:THREE.DoubleSide});
var ocean=(function(){ var X=[26,18,12,7,3,0,-3,-6,-9,-12,-15,-19,-23,-27,-32,-37,-43,-50,-58,-67,-77,-88,-100,-114,-130,-150,-175,-205,-245,-300,-380,-500,-680,-940,-1300,-1500], z, i, A=[], E=[], Fl=[], I=[], r=0, n=X.length, st=Q.simple?20:10; if(Q.simple)X=X.filter(function(v,k){ return k%2===0||k<6; }); n=X.length;
  for(z=-2200;z<=3900;z+=st,r++){ var cx=G.coastX(z); for(i=0;i<n;i++){ var x=cx+X[i]; A.push(x,G.WL,z); E.push(X[i],G.WL-Math.max(-14,G.groundH(x,z,true)),0,0); Fl.push(0,0,0,1); if(r&&i<n-1){ var v=r*n+i; I.push(v,v+1,v-n, v+1,v-n+1,v-n); } } }
  var m=waterMesh(A,Fl,E,I,oceanM); m.frustumCulled=false; return m; })();
var farSea=(function(){ var A=[],Fl=[],E=[],I=[],i,z=[-9000,-2200,3900,12000]; for(i=0;i<4;i++){ var c=G.coastX(clamp(z[i],-2200,3900))-1500; A.push(c,G.WL,z[i],-13000,G.WL,z[i]); Fl.push(-0.5,0.12,0.62,1,-0.5,0.12,0.62,1); E.push(12,0,0,0,12,0,0,0); if(i){ var v=i*2; I.push(v-2,v-1,v, v-1,v+1,v); } } for(i=-2200;i<3900;i+=60){ } return waterMesh(A,Fl,E,I); })();
(function(){ var A=[],Fl=[],E=[],I=[],z,r=0; for(z=-2200;z<=3900;z+=60,r++){ A.push(G.coastX(z)-1495,G.WL-0.01,z,-5600,G.WL-0.01,z); Fl.push(-0.5,0.12,0.62,1,-0.5,0.12,0.62,1); E.push(12,0,0,0,12,0,0,0); if(r){ var v=r*2; I.push(v-2,v-1,v, v-1,v+1,v); } } S.sea2=waterMesh(A,Fl,E,I); })();
function seaVisible(){ var on=camera.position.x<-900||camera.position.y>150; ocean.visible=farSea.visible=S.sea2.visible=on; }
/* the falls */
var falls=(function(){ var P=G.UPPER.P, i, k=0; for(i=1;i<P.length;i++)if(Math.abs(P[i][2]-P[i-1][2])>Math.abs(P[k+1][2]-P[k][2]))k=i-1; var lo=null, hi=null; for(i=0;i<P.length-1;i++){ if(P[i+1][2]-P[i][2]>4){ if(!lo)lo=P[i]; hi=P[i+1]; } } if(!lo)return null;
  var ex=hi[0]-lo[0], ez=hi[1]-lo[1], l=Math.hypot(ex,ez)||1, nx=-ez/l, nz=ex/l, H=hi[2]-lo[2], N=16, A=[], U2=[], I=[], j; ex/=l; ez/=l;
  for(i=0;i<=N;i++){ var t=i/N, y=hi[2]+0.1-H*t*t*0.98-0.02*t, out=l*0.5+1.2-(l*0.5+4.6)*Math.pow(t,0.75)-1.2, w=4.6+2.2*t; for(j=0;j<=6;j++){ var c=j/3-1; A.push((lo[0]+hi[0])/2+ex*(out+l*0.45)+nx*w*c-ex*Math.abs(c)*-0.6,y,(lo[1]+hi[1])/2+ez*(out+l*0.45)+nz*w*c); U2.push(j/6,t); if(i&&j){ var v=i*7+j; I.push(v-8,v-7,v-1, v-7,v,v-1); } } }
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(A,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U2,2)); g.setIndex(I); g.computeBoundingSphere();
  var m=new THREE.Mesh(g,shader({uH:{value:H}},'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',[LIB,'uniform float uH; varying vec2 vU; varying vec3 vW; void main(){ float t=vU.y; float y=sqrt(t)*uH; float a=texture2D(uNoi,vec2(vU.x*.55,y*.011-uT*.34)).r,b=texture2D(uNoi,vec2(vU.x*1.7+.3,y*.026-uT*.62)).g; float s=a*.55+b*.45; float ed=smoothstep(0.,.16,vU.x)*smoothstep(1.,.84,vU.x); float k=smoothstep(.30,.62,s+.12*t); vec3 c=mix(vec3(.42,.60,.64),vec3(.97,.99,1.),k)*(uSky*.95+uSunC*.55); float al=ed*mix(.72,.96,k)*(1.-.25*t); gl_FragColor=vec4(dgFog(c,vW-cameraPosition),al); }'].join('\n'),{transparent:true,side:THREE.DoubleSide,depthWrite:false})); m.matrixAutoUpdate=false; scene.add(m);
  return {m:m,x:lo[0],y:lo[2],z:lo[1],top:hi[2],dx:-ex,dz:-ez}; })(); S.falls=falls;
//@@END WATER@@
/* rock that is not part of the ground: spires, fins, sea stacks, the inside of the mine */
S.rockMat=function(rgb,o){ o=o||{}; return shader({uTint:{value:new V3(rgb[0],rgb[1],rgb[2])},uK:{value:new V4(o.scale||1,o.strata==null?1:o.strata,o.moss||0,o.wet||0)}},['varying vec3 vW,vN;','#ifdef USE_INSTANCING','void main(){ mat4 m=modelMatrix*instanceMatrix;','#else','void main(){ mat4 m=modelMatrix;','#endif',' vec4 w=m*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(m)*normal); gl_Position=projectionMatrix*viewMatrix*w; }'].join('\n'),
 [LIB,SHLIB,'uniform sampler2D uDet; uniform vec3 uTint; uniform vec4 uK; varying vec3 vW,vN;',
 'void main(){ vec3 N=normalize(vN); vec3 b=pow(abs(N),vec3(4.)); b/=b.x+b.y+b.z; vec3 p=vW*uK.x; float ra=texture2D(uDet,p.zy*vec2(.055,.075)).b*b.x+texture2D(uDet,p.xy*vec2(.055,.075)).b*b.z+texture2D(uDet,p.xz*.055).b*b.y; float rb=texture2D(uDet,p.zy*.23).b*b.x+texture2D(uDet,p.xy*.23).b*b.z+texture2D(uDet,p.xz*.23).b*b.y; float h=ra*.6+rb*.4;',
 ' float mac=texture2D(uNoi,vW.xz*.013+vW.y*.004).r; float ly=vW.y+(mac-.5)*12.; float band=texture2D(uNoi,vec2(.37,ly*.0135)).g*.6+texture2D(uNoi,vec2(.71,ly*.047)).r*.4; vec3 c=uTint*(.52+.86*h); c*=mix(vec3(1.),mix(vec3(.78,.70,.64),vec3(1.16,1.14,1.10),smoothstep(.36,.62,band)),uK.y);',
 ' c=mix(c,vec3(.22,.30,.12)*(.6+.8*rb),uK.z*smoothstep(.30,.62,N.y*.7+mac*.5+(rb-.5)*.4)); float wt=uK.w*smoothstep(3.2,.2,vW.y); c*=1.-.45*wt;',
 '#ifndef SIMPLE',
 ' vec3 sx=dFdx(vW),sy=dFdy(vW),r1=cross(sy,N),r2=cross(N,sx); float det=dot(sx,r1); float dl=length(vW-cameraPosition); N=normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*.4/uK.x*(1.-smoothstep(50.,240.,dl)));',
 '#endif',
 ' vec3 off=vW-cameraPosition; float sh=sunShadow(vW,normalize(vN))*cloudShade(vW); vec3 l=mix(uGnd,uSky,N.y*.5+.5)*.95+uSunC*max(dot(N,uSunD),0.)*sh+ptLight(vW,N); vec3 col=c*l+uSunC*sh*wt*.25*pow(max(dot(N,normalize(uSunD-off/max(length(off),.01))),0.),40.); gl_FragColor=vec4(dgFog(col,off),1.); }'].join('\n'),{side:o.side==null?THREE.FrontSide:o.side}); };
//@@SKY@@
/* ---------- sky: the dome, a real cloud layer, and high ice cloud ---------- */
var dome=(function(){ var u={uBand:{value:new THREE.Color(0xe890a8)},uDisc:{value:1},uCir:{value:0.3},uDiscC:{value:new THREE.Color(0xfff2d0)},uEc:{value:new V4(9,0,0,1)}};
  var m=shader(u,'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
   [LIB,'uniform vec3 uBand,uDiscC; uniform float uDisc,uCir; uniform vec4 uEc; varying vec3 vD;',
   'void main(){ vec3 d=normalize(vD); float h=d.y; vec3 c=dgSky(vec3(d.x,max(h,0.),d.z)); c=mix(c,uBand,fQ.y*exp(-pow((h-.13)/.1,2.))); float sd=max(dot(d,fSunD),0.);',
   ' c+=fGlow*fQ.z*(pow(sd,5.)*.26+pow(sd,36.)*.34+pow(sd,300.)*.4);',
   ' if(h>.01&&uCir>.01){ vec2 p=d.xz/(h+.10); p+=uClo.xy*.00004; float w=texture2D(uNoi,p*.045+.2).r; vec2 q=p*mat2(.8,.6,-.6,.8); float a=texture2D(uNoi,q*vec2(.035,.21)+w*.22).g*.6+texture2D(uNoi,q*vec2(.09,.62)+w*.3).r*.4; a=smoothstep(.62-uCir*.34,.98,a+w*.22-.05)*smoothstep(.02,.22,h)*uCir; vec3 cc=mix(uSky*.9+uSunC*.45,uSunC*1.05+uSky*.3,pow(sd,3.)); c=mix(c,cc,clamp(a*.75,0.,.85)); }',   // mares' tails
   ' if(uEc.x>5.){ float ds=smoothstep(.99972,.99984,sd); c=mix(c,uDiscC,ds*uDisc*step(-.02,h)); }',
   // an eclipse: the plane of the sky round the sun, measured in the sun's own radius. The moon crosses it, and at the full the corona stands out round the black
   ' else if(sd>.96){ vec3 ex=normalize(cross(vec3(0.,1.,0.),fSunD)),ey=cross(fSunD,ex); vec2 p=vec2(dot(d,ex),dot(d,ey))/.0212; float r=length(p); vec2 mc=uEc.x*vec2(-.93,.37); float m=length(p-mc),in1=smoothstep(1.075,1.03,m),ds=smoothstep(1.03,.97,r)*step(-.02,h); c=mix(c,uDiscC*1.04,ds*uDisc*(1.-in1));',
   '  if(uEc.y>.001||uEc.z>.001){ float an=atan(p.y,p.x),n1=texture2D(uNoi,vec2(an*.159+.5,.31)).r,ry=.55+.45*cos(an*2.+.5)+.30*sin(an*5.+1.)+(n1-.5)*1.3; float q=max(r-1.,0.); float co=exp(-q*3.4)*1.15+exp(-q*(1.55-.55*clamp(ry,0.,1.4)))*.42*clamp(ry+.25,.1,1.5)+exp(-q*.42)*.10; co*=.82+.36*texture2D(uNoi,vec2(an*.9,r*.045)).g; co*=smoothstep(12.,5.,r); c=mix(c,vec3(.012,.016,.035),in1*smoothstep(0.,.5,uEc.y+uEc.z)); c+=vec3(.93,.96,1.)*co*uEc.y*(1.-in1);',
   '   float pr=smoothstep(.10,.0,abs(r-1.045))*smoothstep(.62,.80,texture2D(uNoi,vec2(an*.7+.2,.77)).b); c+=vec3(1.,.28,.36)*pr*uEc.y*.8*(1.-in1*.4); vec2 dp=p+normalize(mc+vec2(1e-4))*1.02; float dd=length(dp); c+=vec3(1.,.97,.90)*uEc.z*uDisc*(exp(-dd*dd*22.)*2.2+exp(-dd*1.9)*.55); } }',
   ' if(h<0.)c=mix(c,dgSky(vec3(d.x,.015,d.z))+fGlow*fQ.z*pow(sd,5.)*.26,clamp(-h*9.,0.,1.));',
   ' c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/180.; gl_FragColor=vec4(c,1.); }'].join('\n'),{side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false});
  var dm=new THREE.Mesh(new THREE.SphereGeometry(950,40,24),m); dm.frustumCulled=false; dm.renderOrder=-20; skyG.add(dm); u.mesh=dm; return u; })(); S.dome=dome;
/* a block of cauliflower-shaped noise for the clouds to be carved from */
var N3=null; function makeN3(){ var n=Q.fine?64:40, d=new Uint8Array(n*n*n), A=new Float32Array(n*n*n), i,j,k,q; var F1=[4,8,16], pts=F1.map(function(f,o){ var a=new Float32Array(f*f*f*3); for(i=0;i<f*f*f*3;i++)a[i]=h3(i,o,300); return a; }), GR=new Float32Array(256*3); for(i=0;i<256;i++){ var z=h3(i,1,301)*2-1, a=h3(i,2,301)*6.283, r=Math.sqrt(1-z*z); GR[i*3]=r*Math.cos(a); GR[i*3+1]=r*Math.sin(a); GR[i*3+2]=z; }
  function perlin(x,y,z,p){ var xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf),s=0,a,b,c; for(a=0;a<2;a++)for(b=0;b<2;b++)for(c=0;c<2;c++){ var h=P8[P8[P8[(xi+a)%p]+(yi+b)%p]+(zi+c)%p]*3; s+=(a?u:1-u)*(b?v:1-v)*(c?w:1-w)*(GR[h]*(xf-a)+GR[h+1]*(yf-b)+GR[h+2]*(zf-c)); } return s; }
  function wor(x,y,z,o){ var f=F1[o], P=pts[o]; x*=f; y*=f; z*=f; var xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),m=9,a,b,c; for(a=-1;a<2;a++)for(b=-1;b<2;b++)for(c=-1;c<2;c++){ var cx=xi+a,cy=yi+b,cz=zi+c,h=(((cz+f)%f)*f*f+((cy+f)%f)*f+(cx+f)%f)*3,dx=cx+P[h]-x,dy=cy+P[h+1]-y,dz=cz+P[h+2]-z,e=dx*dx+dy*dy+dz*dz; if(e<m)m=e; } return 1-Math.min(1,Math.sqrt(m)); }
  for(k=0,q=0;k<n;k++)for(j=0;j<n;j++)for(i=0;i<n;i++,q++){ var x=i/n,y=j/n,z=k/n; var p=perlin(x*4,y*4,z*4,4)*0.62+perlin(x*8,y*8,z*8,8)*0.3+perlin(x*16,y*16,z*16,16)*0.15, w=wor(x,y,z,0)*0.6+wor(x,y,z,1)*0.27+wor(x,y,z,2)*0.13; A[q]=w*0.72+(p+0.5)*0.42; }
  stretch(A); for(i=0;i<A.length;i++)d[i]=A[i]*255; N3=new THREE.DataTexture3D(d,n,n,n); N3.format=THREE.RedFormat; N3.type=THREE.UnsignedByteType; N3.minFilter=N3.magFilter=THREE.LinearFilter; N3.wrapS=N3.wrapT=N3.wrapR=THREE.RepeatWrapping; N3.unpackAlignment=1; N3.needsUpdate=true; }
var fsG=new THREE.BufferGeometry(); fsG.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)); fsG.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));
var fsC=new THREE.OrthographicCamera(-1,1,1,-1,0,1), fsS=new THREE.Scene(), fsM=new THREE.Mesh(fsG,null); fsM.frustumCulled=false; fsS.add(fsM);
function pass(m,rt){ var am=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false; fsM.material=m; renderer.setRenderTarget(rt||null); renderer.render(fsS,fsC); renderer.shadowMap.autoUpdate=am; }
var CM={rt:[],o:[[0,0],[0,0],[0,0]],i:0,a:1,b:0,w:2,ready:0}, cloudU={uN3:{value:null},uClo:{value:new V4(0,0,0.4,0.5)},uClP:{value:new V4(900,900,1,0)},uClL:{value:new V3(1,1,1)},uClA:{value:new V3(0.7,0.8,0.95)},uClB:{value:new V3(0.5,0.55,0.62)},uClD:{value:new V3(0,1,0)},uJit:{value:0}}; S.cloudU=cloudU;
var cloudM=null;
function buildClouds(){ CM.rt.forEach(function(r){ r.dispose(); }); CM.rt=[]; CMU.uCA.value=CMU.uCB.value=clearT; CM.ready=0; if(!Q.cloud)return; if(!N3)makeN3(); cloudU.uN3.value=N3; for(var i=0;i<3;i++)CM.rt.push(new THREE.WebGLRenderTarget(Q.cloud,Q.cloud,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false}));
  if(!cloudM)cloudM=shader(cloudU,'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }',
  ['precision highp sampler3D; uniform sampler3D uN3;',LIB,'uniform vec4 uClP; uniform vec3 uClL,uClA,uClB,uClD; uniform float uJit; varying vec2 vU; const float RE=95000.;',
   'float shell(float mu,float h){ float b=mu*RE; return -b+sqrt(b*b+2.*RE*h+h*h); }',
   // a smooth heap with a flat floor and a domed top, wide ones tall and small ones low: 0 outside it, 1 deep within
   'float heap(vec3 p,out float hf){ hf=(p.y-uClP.x)/uClP.y; if(hf<=0.||hf>=1.)return 0.; vec2 q=p.xz+uClo.xy; float a=textureLod(uNoi,q/11500.,1.).r*.66+textureLod(uNoi,q/4100.+.37,2.).g*.34; float c=smoothstep(1.-uClo.z,1.-uClo.z+.30,a); if(c<.02)return 0.;',
   '  float w=clamp((textureLod(uNoi,q/8600.+.13,1.).b-.35)*2.,0.,1.); float f=clamp(c+w*(2.-w)*.62-.62,0.,1.); if(f<=0.)return 0.; float y=hf/(.30+.70*c); return clamp(f*1.12-y*y,0.,1.); }',
   // billows bitten out of it at three sizes
   'float dens(vec3 p,float h0,float hf,int fine){ vec3 s=vec3(p.x+uClo.x,p.y*1.2+uT*1.4,p.z+uClo.y)/2100.; float lo=smoothstep(0.,.26,hf); float d=h0-(1.-smoothstep(.27,.73,texture(uN3,s).r))*mix(.36,.60,lo); if(d<=0.)return 0.; if(fine>0)d-=(1.-smoothstep(.25,.75,texture(uN3,s*3.9+vec3(.3,uT*.0007,.7)).r))*mix(.12,.27,lo)*(1.-d); if(fine>1)d-=(1.-smoothstep(.2,.8,texture(uN3,s*11.3+vec3(.1,uT*.0015,.4)).r))*.13*(1.-d); return clamp(d*5.,0.,1.)*smoothstep(0.,.045,hf)*uClP.z; }',
   'float hg(float m,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*m,1.5); }',
   'void main(){ vec2 q=vU*2.-1.; float r2=dot(q,q); if(r2>1.04){ gl_FragColor=vec4(0.); return; } float dy=(1.-r2)/(1.+r2); vec3 d=normalize(vec3(q.x*(1.+dy),max(dy,.004),q.y*(1.+dy)));',
   ' float t0=shell(d.y,uClP.x),t1=min(shell(d.y,uClP.x+uClP.y),t0+15000.); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uJit); float t=t0+max(15.,t0*.0052)*4.*j,T=1.,tw=0.,ta=0.,hf; vec3 L=vec3(0.); float mu=dot(d,uClD); int miss=9;',
   ' float p1=min(hg(mu,.62)*.60+hg(mu,-.25)*.40,2.4),p2=hg(mu,.3)*.5+.5;',
   ' for(int i=0;i<120;i++){ if(t>t1||T<.015)break; float al=sqrt(RE*RE+2.*RE*t*d.y+t*t)-RE; vec3 p=vec3(d.x*t,al,d.z*t); float st=max(15.,t*.0052); float h0=heap(p,hf);',
   '  if(miss>5){ if(h0>0.){ miss=0; t=max(t-st*4.2,t0+st*j); } else t+=st*5.; continue; }',   // long strides through clear air, then back up a little and walk
   '  float de=h0>0.?dens(p,h0,hf,2):0.; if(de>.004){ miss=0; float od=0.,ls=30.,h2; vec3 lp=p; for(int k=0;k<5;k++){ lp+=uClD*ls; float hh=heap(lp,h2); if(hh>0.)od+=dens(lp,hh,h2,k<2?1:0)*ls; ls*=1.9; }',
   '   float ta1=od*.052; float s=p1*exp(-ta1)+.55*p2*exp(-ta1*.34)+.32*exp(-ta1*.10); s*=1.-.32*exp(-de*2.6-ta1*.5); vec3 e=uClL*s*.55+mix(uClB*1.2,uClA*.80,smoothstep(.0,.7,hf))*(.90-.12*h0);',
   '   float dT=exp(-de*.058*st); L+=T*e*(1.-dT); ta+=T*(1.-dT)*t; tw+=T*(1.-dT); T*=dT; } else if(h0<=0.)miss++; t+=st; }',
   ' float a=1.-T; if(tw>0.){ float f=1.-exp(-pow((ta/tw)/26000.,1.35)); L=mix(L,dgSky(d)*a,f); } a*=smoothstep(.004,.05,d.y); L*=smoothstep(.004,.05,d.y); gl_FragColor=vec4(sqrt(clamp(L*.5,0.,1.)),sqrt(clamp(a,0.,1.))); }'].join('\n'),{depthTest:false,depthWrite:false}); }
// The clouds are drawn onto a map of the whole sky, a small square of it each frame. While the next map is being made the last two are slid along with the wind and with the rider, and faded one into the other.
function cloudMark(x,z){ var c=U.uClo.value, o=cloudU.uClo.value, e=camera.position; o.set(c.x+(x==null?e.x:x),c.y+(z==null?e.z:z),c.z,c.w); return [o.x,o.y]; }
function cloudShow(){ var c=U.uClo.value, e=camera.position, x=c.x+e.x, z=c.y+e.z, A=CM.o[CM.a], B=CM.o[CM.b], h=1/(cloudU.uClP.value.x+cloudU.uClP.value.y*0.25); CMU.uCO.value.set((x-A[0])*h,(z-A[1])*h,(x-B[0])*h,(z-B[1])*h); }
S.cloudsNow=function(px,pz){ if(!Q.cloud)return; CM.a=1; CM.b=0; CM.w=2; CM.i=0; CM.o[0]=CM.o[1]=cloudMark(px,pz); pass(cloudM,CM.rt[0]); renderer.setRenderTarget(null); CMU.uCA.value=CMU.uCB.value=CM.rt[0].texture; CMU.uCK.value=1; CM.ready=1; cloudShow(); };
function updateClouds(dt){ if(!Q.cloud||!cloudM)return; if(!CM.ready){ S.cloudsNow(); return; } var s=Q.fine?128:Q.simple?32:64, T=Math.round(Q.cloud/s), n=T*T, rt=CM.rt[CM.w]; CMU.uCK.value=clamp(CM.i/n,0,1); if(!CM.i)CM.o[CM.w]=cloudMark();
  rt.scissorTest=true; var ac=renderer.autoClear; renderer.autoClear=false; rt.scissor.set((CM.i%T)*s,((CM.i/T)|0)*s,s,s); pass(cloudM,rt); CM.i++; renderer.autoClear=ac; rt.scissorTest=false; renderer.setRenderTarget(null);
  if(CM.i>=n){ CM.i=0; var o=CM.a; CM.a=CM.b; CM.b=CM.w; CM.w=o; CMU.uCA.value=CM.rt[CM.a].texture; CMU.uCB.value=CM.rt[CM.b].texture; CMU.uCK.value=0; cloudU.uJit.value=(cloudU.uJit.value+0.38)%1; } cloudShow(); }
S.tickClouds=updateClouds; S.cloudFade={value:1};
var cloudDome=(function(){ function mk(simple){ return shader({uCA:CMU.uCA,uCB:CMU.uCB,uCK:CMU.uCK,uClL:cloudU.uClL,uClA:cloudU.uClA,uClB:cloudU.uClB,uClD:cloudU.uClD,uFade:S.cloudFade},'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
   [LIB,CLIB,'uniform float uFade; uniform vec3 uClL,uClA,uClB,uClD; varying vec3 vD; void main(){ vec3 d=normalize(vD); if(d.y<.003||uFade<.01)discard;',
    simple?' vec2 p=d.xz/(d.y+.05)*950.; float a=cloudAmt(p); if(a<.01)discard; float e=texture2D(uNoi,(p+uClo.xy)/620.).g; a=clamp(a*1.5-(1.-e)*.62,0.,1.); vec2 sd=normalize(uClD.xz+vec2(1e-4)); float b=cloudAmt(p+sd*170.); float l=clamp(.62+(a-b)*.55+.25*e,0.,1.15); vec3 c=mix(uClB*1.02,uClL*.72+uClA*.42,l); a*=smoothstep(.01,.13,d.y); c=mix(dgSky(d),c,smoothstep(.02,.24,d.y)); gl_FragColor=vec4(c*a,a)*uFade;'
     :' vec2 p=d.xz/(d.y+.16); vec3 n=vec3(texture2D(uNoi,p*.55).g,texture2D(uNoi,p*.55+.4).r,texture2D(uNoi,p*2.1).g)-.5; vec3 e=normalize(d+vec3(n.x,0.,n.y)*.004*(1.-d.y*.5)); vec4 c=cloudMap(e); if(c.a<.004)discard; float k=clamp(1.+n.z*.55*(1.-c.a)*step(.001,c.a),0.,1.6); float a=clamp(c.a*k,0.,1.); c.rgb*=a/max(c.a,.001)*(1.+n.z*.10); gl_FragColor=vec4(c.rgb,a)*uFade;','}'].join('\n'),
   {side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation}); }
  var m=new THREE.Mesh(new THREE.SphereGeometry(930,40,20,0,PI*2,0,PI*0.52),mk(true)); m.userData={simple:m.material,full:GL2?mk(false):null}; m.frustumCulled=false; m.renderOrder=-5; skyG.add(m); return m; })(); S.cloudDome=cloudDome;
//@@END SKY@@
//@@FRAME@@
/* ---------- the finish: glow, shafts of light through trees, a little contrast ---------- */
var PO=null, poU=null;
function buildPost(w,h){ if(PO){ [PO.A,PO.b1,PO.b2,PO.c1].forEach(function(r){ r.dispose(); }); PO=null; } if(!Q.post||!GL2)return; var q4=function(){ return new THREE.WebGLRenderTarget(Math.max(2,w>>2),Math.max(2,h>>2),{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false}); };
  var A=new THREE.WebGLMultisampleRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,stencilBuffer:false}); A.samples=S.msaa==null?4:S.msaa; PO={A:A,b1:q4(),b2:q4(),c1:q4(),w:w,h:h};
  if(!poU){ var V='varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', mk=function(u,f){ return new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:f,depthTest:false,depthWrite:false}); };
    poU={br:mk({t:{value:null},p:{value:new V2()}},'uniform sampler2D t; uniform vec2 p; varying vec2 vU; void main(){ vec3 c=(texture2D(t,vU+p*vec2(-1.,-1.)).rgb+texture2D(t,vU+p*vec2(1.,-1.)).rgb+texture2D(t,vU+p*vec2(-1.,1.)).rgb+texture2D(t,vU+p).rgb)*.25; float l=max(c.r,max(c.g,c.b)),lo=mix(.93,.80,smoothstep(.10,.34,(l-min(c.r,min(c.g,c.b)))/max(l,.001))); gl_FragColor=vec4(c*smoothstep(lo,lo+.22,l),smoothstep(.50,.95,dot(c,vec3(.3,.5,.2)))); }'),
     bl:mk({t:{value:null},d:{value:new V2()}},'uniform sampler2D t; uniform vec2 d; varying vec2 vU; void main(){ vec4 c=texture2D(t,vU)*.196; c+=(texture2D(t,vU+d*1.41)+texture2D(t,vU-d*1.41))*.175; c+=(texture2D(t,vU+d*3.29)+texture2D(t,vU-d*3.29))*.121; c+=(texture2D(t,vU+d*5.18)+texture2D(t,vU-d*5.18))*.065; c+=(texture2D(t,vU+d*7.06)+texture2D(t,vU-d*7.06))*.041; gl_FragColor=c; }'),
     sh:mk({t:{value:null},s:{value:new V2()},a:{value:1}},'uniform sampler2D t; uniform vec2 s; uniform float a; varying vec2 vU; void main(){ vec2 d=(s-vU); float l=length(d*vec2(a,1.)); d*=min(1.,.75/max(l,.001))/26.; vec2 u=vU+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); float w=1.,c=0.,n=0.; for(int i=0;i<26;i++){ u+=d; vec2 e=step(vec2(0.),u)*step(u,vec2(1.)); c+=texture2D(t,u).a*w*e.x*e.y; n+=w; w*=.955; } gl_FragColor=vec4(vec3(c/n)*exp(-l*1.3),1.); }'),
     fi:mk({t:{value:null},b:{value:null},s:{value:null},k:{value:new V4(0.5,0,1.06,0.2)},c:{value:new V3(1,0.9,0.7)},g:{value:new V4(1,1,1,0)}},'uniform sampler2D t,b,s; uniform vec4 k,g; uniform vec3 c; varying vec2 vU; void main(){ vec3 x=texture2D(t,vU).rgb; x+=texture2D(b,vU).rgb*k.x; x+=c*texture2D(s,vU).r*k.y; float l=dot(x,vec3(.3,.56,.14)); x=mix(vec3(l),x,k.z)*g.rgb; x=clamp(x,0.,1.6); x=mix(x,.82+.18*(1.-exp((.82-x)/.18)),step(.82,x)); x=mix(x,x*x*(3.-2.*clamp(x,0.,1.)),.20); vec2 q=vU-.5; x*=1.-k.w*smoothstep(.20,.75,dot(q,q)*1.6); x+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; gl_FragColor=vec4(x,1.); }')}; } }
S.grade={sat:1.06,vig:0.2,tint:[1,1,1],shaft:0}; var sv=new V3();
/* ---------- the sun in the lens: a streak, a star, a ring and a string of ghosts across the glass. After the picture is drawn, the few pixels
   where the sun should be are copied back and looked at, so a hill, a hat brim, a leaf or a passing cloud puts the flare out by just as much as it covers ---------- */
S.flare={on:true,k:1}; var LENS=null, FN=48;
function flareMake(){ var P=[],A=[],C=[],I=[],n=0; function el(kind,at,w,h,r,g,b,k){ [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){ P.push(q[0],q[1],0); A.push(kind,at,w,h); C.push(r,g,b,k); }); I.push(n,n+1,n+2,n,n+2,n+3); n+=4; }
  // kind, how far along the line through the middle of the picture (0 at the sun, 1 at the middle, 2 the far side), half width and height (1 = half the picture's height), colour, strength
  el(5,0,0,0, 1.0,0.80,0.52,0.20); el(0,0,0.95,0.95, 1.0,0.74,0.42,0.34); el(0,0,0.30,0.30, 1.0,0.93,0.78,0.60); el(0,0,0.13,0.13, 1.0,0.96,0.86,1.0); el(4,0,0.85,0.85, 1.0,0.86,0.62,0.50); el(3,0,2.60,0.020, 0.75,0.88,1.0,0.85); el(3,0,1.30,0.055, 1.0,0.80,0.55,0.34); el(1,0,0.62,0.62, 1.0,0.72,0.45,0.20);
  el(2,0.42,0.050,0.050, 1.0,0.62,0.22,0.55); el(2,0.62,0.110,0.110, 0.25,0.85,0.60,0.27); el(2,0.80,0.034,0.034, 1.0,0.85,0.50,0.70); el(2,1.24,0.075,0.075, 1.0,0.35,0.22,0.40); el(2,1.40,0.170,0.170, 0.35,0.65,1.0,0.20); el(2,1.62,0.050,0.050, 0.45,1.0,0.60,0.42); el(2,1.86,0.260,0.260, 1.0,0.58,0.24,0.22); el(1,2.10,0.44,0.44, 0.60,0.75,1.0,0.24); el(3,1.62,0.50,0.010, 0.60,0.80,1.0,0.20);
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('aA',new THREE.Float32BufferAttribute(A,4)); g.setAttribute('aC',new THREE.Float32BufferAttribute(C,4)); g.setIndex(I);
  var tx=new THREE.DataTexture(new Uint8Array(FN*FN*3),FN,FN,THREE.RGBFormat); tx.minFilter=tx.magFilter=THREE.LinearFilter; tx.generateMipmaps=false; tx.unpackAlignment=1; tx.needsUpdate=true;
  var m=new THREE.ShaderMaterial({uniforms:{t:{value:tx},s:{value:new V4()},r:{value:0.3},g:{value:0},h:{value:1},c:{value:new V3(1,1,1)}},depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneMinusDstColorFactor,blendDst:THREE.OneFactor,
   vertexShader:'uniform sampler2D t; uniform vec4 s; uniform float r,g,h; attribute vec4 aA,aC; varying vec2 vQ; varying vec4 vC; varying float vK; void main(){ float v=0.; for(int i=0;i<16;i++){ float a=float(i)*2.4,q=r*sqrt((float(i)+.5)/16.); vec3 c=texture2D(t,s.zw+vec2(cos(a),sin(a))*q).rgb; v+=smoothstep(.80,.97,c.r)*smoothstep(.30,.62,c.g); } v/=16.; v*=v*(3.-2.*v); float far=length(s.xy);'
    +' float asp=projectionMatrix[1][1]; vK=aA.x; vQ=position.xy; vec2 p=s.xy*(1.-aA.y),z=aA.zw*(.55+.45*v); if(aA.x>4.5){ p=vec2(0.); z=vec2(1.); vQ=position.xy-s.xy; } else z.x*=asp; vC=vec4(aC.rgb,aC.a*v*g*(aA.x<.5||aA.x>4.5?h:1.)*(aA.x>4.5?exp(-far*far*1.1):aA.y>.01?smoothstep(.04,.40,far):1.)); gl_Position=vC.a<.002?vec4(2.,2.,2.,1.):vec4(p+position.xy*z,0.,1.); }',
   fragmentShader:'uniform vec3 c; varying vec2 vQ; varying vec4 vC; varying float vK; void main(){ float d=length(vQ),a=0.; vec3 k=vC.rgb; if(vK<.5){ a=max(0.,1.-d); a*=a*a; } else if(vK<1.5){ a=smoothstep(.80,.92,d)*smoothstep(1.,.92,d); k*=mix(vec3(1.25,.75,.5),vec3(.6,.9,1.3),smoothstep(.84,.98,d)); }'
    +' else if(vK<2.5){ float h=0.; for(int i=0;i<3;i++){ float t=float(i)*1.0472+.30; h=max(h,abs(dot(vQ,vec2(cos(t),sin(t))))); } a=smoothstep(.93,.86,h)*(.35+.65*smoothstep(.25,.90,h)); k*=1.+.35*vec3(h-.6,0.,.6-h); }'
    +' else if(vK<3.5){ a=pow(max(0.,1.-abs(vQ.x)),2.4)*exp(-vQ.y*vQ.y*7.)*smoothstep(1.,.8,abs(vQ.y)); }'
    +' else if(vK<4.5){ float t=atan(vQ.y,vQ.x),q=pow(abs(cos(t*4.+.35)),70.)+.55*pow(abs(cos(t*4.+1.15)),130.)+.30*pow(abs(cos(t*9.+.8)),60.); a=q*pow(max(0.,1.-d),2.6)*smoothstep(.0,.05,d); } else a=.35+.65*exp(-d*d*.8);'
    +' gl_FragColor=vec4(k*c*a*vC.a,1.); }'});
  var ms=new THREE.Mesh(g,m), sc=new THREE.Scene(); ms.frustumCulled=false; sc.add(ms); LENS={m:m,sc:sc,tx:tx,at:new V2(),p:new V3(),cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1)}; }
function flare(){ var d=U.uSunD.value, gn=S.flare.on&&!S.flare.inside?dome.uDisc.value*S.flare.k:0; if(gn<0.02||d[1]<-0.03)return; if(!LENS)flareMake(); var p=LENS.p.set(d[0],d[1],d[2]).multiplyScalar(900).add(camera.position).project(camera); if(p.z>1||Math.abs(p.x)>1.12||Math.abs(p.y)>1.12)return;
  var sz=renderer.getDrawingBufferSize(sv2), W=sz.x, H=sz.y; if(W<FN||H<FN)return; var X=(p.x*0.5+0.5)*W, Y=(p.y*0.5+0.5)*H, x0=clamp(Math.round(X-FN/2),0,W-FN), y0=clamp(Math.round(Y-FN/2),0,H-FN), edge=clamp((1.12-Math.max(Math.abs(p.x),Math.abs(p.y)))/0.16,0,1); renderer.setRenderTarget(null); renderer.copyFramebufferToTexture(LENS.at.set(x0,y0),LENS.tx);
  var u=LENS.m.uniforms, rp=Math.tan(0.0205)/Math.tan(camera.fov*Math.PI/360)*H/2*0.85; u.s.value.set(p.x,p.y,clamp((X-x0)/FN,0.02,0.98),clamp((Y-y0)/FN,0.02,0.98)); u.h.value=Q.post?0.10:0.85; u.r.value=Math.min(0.46,rp/FN); u.g.value=gn*edge*(1+0.35*clamp(1-d[1]*2.2,0,1)); u.c.value.set(1,mix(0.72,1,clamp(d[1]*3.2,0,1)),mix(0.52,1,clamp(d[1]*2.6,0,1)));
  LENS.cam.projectionMatrix.elements[5]=H/W; var ac=renderer.autoClear, am=renderer.shadowMap.autoUpdate; renderer.autoClear=false; renderer.shadowMap.autoUpdate=false; renderer.render(LENS.sc,LENS.cam); renderer.autoClear=ac; renderer.shadowMap.autoUpdate=am; }
var sv2=new V2();
S.render=function(){ picture(); flare(); };
function picture(){ U.uShM.value=(Q.shadow&&sun.shadow.map)?sun.shadow.map.texture:whiteT; U.uShX.value=sun.shadow.matrix;
  if(!Q.post||!GL2){ renderer.setRenderTarget(null); renderer.render(scene,camera); return; }
  var sz=renderer.getDrawingBufferSize(new V2()); if(!PO||PO.w!==sz.x||PO.h!==sz.y)buildPost(sz.x,sz.y);
  renderer.setRenderTarget(PO.A); renderer.render(scene,camera); var p=poU, px=1/PO.w, py=1/PO.h, q=S.grade;
  p.br.uniforms.t.value=PO.A.texture; p.br.uniforms.p.value.set(px,py); pass(p.br,PO.b1);
  sv.set(U.uSunD.value[0],U.uSunD.value[1],U.uSunD.value[2]).multiplyScalar(4000).add(camera.position).project(camera); var on=sv.z<1&&q.shaft>0.01?q.shaft*clamp(1.35-Math.max(Math.abs(sv.x),Math.abs(sv.y))*0.62,0,1):0;
  if(on>0.004){ p.sh.uniforms.t.value=PO.b1.texture; p.sh.uniforms.s.value.set(sv.x*0.5+0.5,sv.y*0.5+0.5); p.sh.uniforms.a.value=PO.w/PO.h; pass(p.sh,PO.c1); }
  p.bl.uniforms.t.value=PO.b1.texture; p.bl.uniforms.d.value.set(px*4,0); pass(p.bl,PO.b2); p.bl.uniforms.t.value=PO.b2.texture; p.bl.uniforms.d.value.set(0,py*4); pass(p.bl,PO.b1);
  var f=p.fi.uniforms; f.t.value=PO.A.texture; f.b.value=PO.b1.texture; f.s.value=PO.c1.texture; f.k.value.set(0.42,on,q.sat,q.vig); f.g.value.set(q.tint[0],q.tint[1],q.tint[2],0); f.c.value.set(U.uSunC.value[0],U.uSunC.value[1],U.uSunC.value[2]); pass(p.fi,null); }

/* ---------- shadows follow you ---------- */
function setShadows(){ var on=Q.shadow>0; renderer.shadowMap.enabled=on; renderer.shadowMap.type=THREE.PCFSoftShadowMap; sun.castShadow=on; if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } if(on){ sun.shadow.mapSize.set(Q.shadow,Q.shadow); var c=sun.shadow.camera, r=Q.shadowR; c.left=-r; c.right=r; c.top=r; c.bottom=-r; c.near=1; c.far=720; c.updateProjectionMatrix(); sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.05*r/40; } U.uShK.value.set(on?1:0,1/(Q.shadow||1),0.0011*2048/(Q.shadow||2048),Q.shadowR); }
var ax=new V3(), ay=new V3(), dirV=new V3();
S.aimSun=function(dx,dy,dz,x,y,z){ dirV.set(dx,dy,dz).normalize(); var r=Q.shadowR, tx=2*r/(Q.shadow||1024); ax.set(0,1,0).cross(dirV); if(ax.lengthSq()<1e-4)ax.set(1,0,0); ax.normalize(); ay.copy(dirV).cross(ax); var fx=-Math.sin(camera.rotation.y)*r*0.45, fz=-Math.cos(camera.rotation.y)*r*0.45, px=x+fx, pz=z+fz, a=px*ax.x+y*ax.y+pz*ax.z, b=px*ay.x+y*ay.y+pz*ay.z, da=Math.round(a/tx)*tx-a, db=Math.round(b/tx)*tx-b;   // snapped to whole texels, so shadow edges don't crawl
  px+=ax.x*da+ay.x*db; y+=ax.y*da+ay.y*db; pz+=ax.z*da+ay.z*db; sun.target.position.set(px,y,pz); sun.position.set(px+dirV.x*360,y+dirV.y*360,pz+dirV.z*360); sun.target.updateMatrixWorld(); };

/* ---------- settings ---------- */
var base=1, scale=1, MAXPX={low:1.0e6,medium:1.9e6,high:3.3e6,ultra:7e6};
S.pixelRatio=function(){ var w=window.innerWidth, h=window.innerHeight, dp=Math.min(window.devicePixelRatio||1,Q.dpr), m=Math.sqrt(MAXPX[tierName]/Math.max(1,w*h)); base=Math.min(dp,m); return Math.max(0.45,base*scale); };
S.setScale=function(s){ scale=s; }; S.getScale=function(){ return scale; };
S.apply=function(n){ useTier(n); landM.uniforms.uMR.value=Q.R; treeM.uniforms.uFR.value.x=Q.treeR; giantM.uniforms.uFR.value.x=Q.giantR; itemM.uniforms.uFR.value.x=Q.itemR*0.84; impM.uniforms.uTR.value.set(Q.treeR,Q.giantR,Q.farR,0);
  mats.forEach(function(m){ var a=!!m.defines.SIMPLE, b=!!m.defines.FINE; if(Q.simple)m.defines.SIMPLE=1; else delete m.defines.SIMPLE; if(Q.fine)m.defines.FINE=1; else delete m.defines.FINE; if(a!==!!Q.simple||b!==!!Q.fine)m.needsUpdate=true; });
  buildGrass(); buildFlowers(); setShadows(); buildClouds(); cloudDome.material=Q.cloud&&cloudDome.userData.full?cloudDome.userData.full:cloudDome.userData.simple; floraAt.dirty=itemAt.dirty=true; grassAt.x=1e9; chunkT=0; if(!Q.post)buildPost(0,0); };
S.first=function(){ S.apply(tierName); takePictures(); };

/* ---------- every frame ---------- */
/* somebody has built something, or the ground has been put back under something: draw the country there again */
S.redo=function(boxes){ var k, any=false; function hits(x0,x1,z0,z1){ return boxes.some(function(b){ return x1>b[0]-22&&x0<b[1]+22&&z1>b[2]-22&&z0<b[3]+22; }); }
  for(k in nodes){ var n=nodes[k]; if(!hits(n.x,n.x+n.s,n.z,n.z+n.s))continue; if(n.ready){ var v=n.mesh.visible; pool.push(n.mesh); n.ready=false; n.row=-1; buildRows(n,0); n.mesh.visible=v; any=true; } else if(n.row>=0){ if(n.mesh)pool.push(n.mesh); n.row=-1; } }
  boxes.forEach(G.forget); itemCells={}; itemQ=[]; itemAt.dirty=floraAt.dirty=true; grassAt.x=1e9; for(k in chunks){ var c=chunks[k]; if(hits(c.i*CH,(c.i+1)*CH,c.j*CH,(c.j+1)*CH)){ c.ready=false; c.q=0; } } return any; };
S.load=function(x,z,full){ S.eye={x:x,z:z}; updateGround(true); updateGrassMap(x,z); updateTrees(x,z); updateItems(x,z,true); updateChunks(x,z,full?2:1); S.eye=null; };   // everything round a spot, right now (used at the start and when you arrive somewhere by stage or train)
S.update=function(dt,st){ S.flare.inside=st.inside; U.uT.value=st.t; var wv=U.uWind.value, ws=(6+7*wv.z)*dt; U.uGO.value.x+=wv.x*ws; U.uGO.value.y+=wv.y*ws; U.uCam.value.copy(camera.position); U.uPl.value.set(st.x,st.z,st.y,st.r||1.1); var x=camera.position.x, z=camera.position.z; ground.visible=!st.inside; if(st.inside){ if(grass1)grass1.visible=false; if(grass2)grass2.visible=false; if(flowers)flowers.visible=false; return; }
  var up=!S.bare&&camera.position.y-G.groundH(x,z)<70; if(grass1)grass1.visible=up; if(grass2)grass2.visible=up; if(flowers)flowers.visible=up;
  updateGround(false,st.budget||3); if(up)updateGrassMap(x,z); updateTrees(x,z); if(up)updateItems(x,z,false); updateChunks(x,z,false,2); seaVisible(); updateClouds(dt); };
S.gustAt=function(x,z){ return 0; };
S.stats=function(){ var n=0, k; for(k in nodes)n++; return {nodes:n,shown:shown.length,queue:queue.length,chunks:Object.keys(chunks).length,chunkQ:chunkQ.length,trees:near.map(function(a){ return a.reduce(function(s,b){ return s+b.n; },0); }),items:small.map(function(b){ return b.n; })}; };
//@@END FRAME@@
return S; };
})(window);
