/* land.js — the country itself.
   Part 1 (DGLand.geo): the lay of the land. One height function for the whole world, about 7 km east to west and 5 km
   north to south, plus what grows where. Nothing in part 1 draws anything, and nothing in it is random from one
   visit to the next, so every player on a shared server walks the same ground.
   Part 2 (DGLand.view): draws it — ground, grass, flowers, trees, rocks, water, sky, clouds and shadows.

   North is -z, east is +x, one unit is about a metre.
     town (0,0) · Scotts Bluff (-430,-40) · Chimney Rock (420,150) · Gering (0,750) · Lake Minatare (410,940)
     west:  the Rockies (-1560) with South Pass, the Big Trees (-1950 to -2900), the Pacific (-3050)
     south: the Front Range, Cripple Creek (120,2350) and Pikes Peak (-380,2980)
     east:  buffalo country (700 to 1400), then Omaha (1480 to 2300) on the Missouri
     north: the badlands, the Blackwood (-150,-1120), and the sand hills (900,-1060) where the worms live        */
(function(root){
'use strict';
var DG=root.DGLand={};
DG.geo=(function(){
var L={}, PI=Math.PI;
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function sstep(a,b,v){ var t=clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }
function mix(a,b,t){ return a+(b-a)*t; }

/* ---------- noise ---------- */
var PERM=new Uint8Array(514), GX=new Float32Array(256), GY=new Float32Array(256);
(function(){ var s=90210, p=[], i; function r(){ s=(s*16807)%2147483647; return s/2147483647; }
  for(i=0;i<256;i++){ p.push(i); var a=r()*PI*2; GX[i]=Math.cos(a); GY[i]=Math.sin(a); }
  for(i=255;i>0;i--){ var j=(r()*(i+1))|0, t=p[i]; p[i]=p[j]; p[j]=t; }
  for(i=0;i<514;i++)PERM[i]=p[i&255]; })();
function gn(x,y){   // smooth gradient noise, about -1 to 1
  var xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi; xi&=255; yi&=255;
  var u=xf*xf*xf*(xf*(xf*6-15)+10), v=yf*yf*yf*(yf*(yf*6-15)+10), a=PERM[xi]+yi, b=PERM[xi+1]+yi,
    g0=PERM[a], g1=PERM[a+1], g2=PERM[b], g3=PERM[b+1],
    n0=GX[g0]*xf+GY[g0]*yf, n1=GX[g1]*xf+GY[g1]*(yf-1), n2=GX[g2]*(xf-1)+GY[g2]*yf, n3=GX[g3]*(xf-1)+GY[g3]*(yf-1);
  var p=n0+u*(n2-n0), q=n1+u*(n3-n1); return (p+v*(q-p))*1.5; }
function fbm(x,y,o){ var a=0,b=0.5,i,t; for(i=0;i<o;i++){ a+=b*gn(x,y); b*=0.5; t=x*1.62-y*1.18; y=x*1.18+y*1.62+3.7; x=t+9.1; } return a; }
function ridge(x,y,o,g){   // sharp crests and long spurs, the way real mountains weather
  var a=0,b=0.55,w=1,i,t; g=g||0.48; for(i=0;i<o;i++){ var n=1-Math.abs(gn(x,y)); n*=n; a+=n*b*w; w=clamp(n*1.7,0,1); b*=g; t=x*1.66-y*1.2; y=x*1.2+y*1.66+5.3; x=t+2.9; } return a; }
function h3(i,j,k){ var n=(Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,1442695041))|0; n=Math.imul(n^(n>>>13),1274126177); n=Math.imul(n^(n>>>15),846871); return ((n^(n>>>16))>>>0)/4294967296; }
// the older noise that Scotts Bluff and the south hills are cut from: kept exactly, so those places have not moved an inch
function hash2(i,j){ var s=Math.sin(i*127.1+j*311.7)*43758.5453; return s-Math.floor(s); }
function vnoise(x,z){ var i=Math.floor(x), j=Math.floor(z), fx=x-i, fz=z-j; fx=fx*fx*(3-2*fx); fz=fz*fz*(3-2*fz);
  var a=hash2(i,j), b=hash2(i+1,j), c=hash2(i,j+1), d=hash2(i+1,j+1); return a+(b-a)*fx+(c-a)*fz+(a-b-c+d)*fx*fz; }

/* ---------- Scotts Bluff and Chimney Rock ---------- */
var SB={x:-430,z:-40,H:118}, CR={x:420,z:150};
var SBF=[            // footprint centre x,z · half-length · half-width · rotation · height fraction · 1 = dome
 [-40,-62,165,50,0.10,1.00,0],   // Scotts Bluff itself
 [70,-40,60,34,-0.35,0.98,0],    // its east shoulder
 [112,-12,17,15,0,0.95,0],       // Eagle Rock, north wall of Mitchell Pass
 [55,-98,16,13,0,0.82,0],        // Saddle Rock
 [-70,96,150,42,-0.06,0.90,0],   // South Bluff
 [98,56,14,12,0,0.80,0],         // Sentinel Rock, south wall of the pass
 [66,84,17,14,0,0.84,0],         // Crown Rock
 [205,128,30,26,0,0.72,1]        // Dome Rock, standing off to the south-east
];
var SBT=[[218,26,0],[132,20,22],[44,6,46],[104,-24,82],[34,-50,118]];   // the summit trail, as x, z, height
function sbH(x,z){
  var w=(vnoise(x*0.03+7,z*0.03+3)-0.5)*16+(vnoise(x*0.11,z*0.11)-0.5)*5, h=0, k;
  for(k=0;k<SBF.length;k++){ var f=SBF[k], dx=x-f[0], dz=z-f[1], c=Math.cos(f[4]), sn=Math.sin(f[4]), u=(dx*c+dz*sn)/f[2], v=(-dx*sn+dz*c)/f[3], q=Math.sqrt(u*u+v*v), H=SB.H*f[5], hh;
    if(f[6]){ hh=q<1?H*Math.pow(1-q*q,0.6):0; if(q>0.75)hh=Math.max(hh,H*0.2*Math.pow(Math.max(0,1-(q-0.75)/0.9),1.5)); }
    else { var d=(q>1?Math.hypot(dx,dz)*(1-1/q):(q-1)*Math.min(f[2],f[3]))+w*(f[2]>40?1:0.35);
      if(d<=0)hh=H+Math.min(4,-d*0.05)+(vnoise(x*0.08,z*0.08)-0.5)*2.5;      // caprock plateau
      else if(d<7)hh=H*(1-0.6*d/7);                                           // the cliff band
      else { var t=Math.max(0,1-(d-7)/80); hh=H*0.4*Math.pow(t,1.6)*(1+0.06*Math.sin(Math.atan2(dz,dx)*9+w*0.5)); } }   // gullied talus apron
    if(hh>h)h=hh; }
  var bd=1e9, bh=0, ws=0;                             // carve the road along whichever trail leg is nearest
  for(k=0;k<SBT.length-1;k++){ var A=SBT[k], B=SBT[k+1], ex=B[0]-A[0], ez=B[1]-A[1], tt=clamp(((x-A[0])*ex+(z-A[1])*ez)/(ex*ex+ez*ez),0,1), dd=Math.hypot(x-A[0]-ex*tt,z-A[1]-ez*tt);
    if(dd<bd)bd=dd; if(dd<30){ var wt=1/(Math.pow(dd,4)+0.5); ws+=wt; bh+=wt*(A[2]+(B[2]-A[2])*tt); } }   // legs are blended by closeness so hairpins join smoothly
  if(bd<12)h=h+(bh/ws-h)*(bd<6?1:1-(bd-6)/6);
  return h; }
var CRP=[[100,0],[80,5],[60,14],[42,26],[28,38],[16,49],[9,56],[6.2,59]];
function crH(r){ if(r>=100)return 0; if(r<6.2)return 97; for(var i=0;i<CRP.length-1;i++){ if(r<=CRP[i][0]&&r>=CRP[i+1][0]){ var t=(CRP[i][0]-r)/(CRP[i][0]-CRP[i+1][0]); return CRP[i][1]+(CRP[i+1][1]-CRP[i][1])*t; } } return 0; }

/* ---------- the south country: rolling hills, the North Platte, Lake Minatare and the road to Gering ---------- */
var WL=-0.35, SOUTH0=416;                                   // water level, and where the south country starts
function curve(k,n){ var out=[], i, s, c; for(i=0;i<k.length-1;i++){ var p0=k[Math.max(0,i-1)], p1=k[i], p2=k[i+1], p3=k[Math.min(k.length-1,i+2)];
    for(s=0;s<n;s++){ var t=s/n, t2=t*t, t3=t2*t, q=[]; for(c=0;c<2;c++) q.push(0.5*((2*p1[c])+(-p0[c]+p2[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t2+(-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t3));
      for(c=2;c<p1.length;c++) q.push(p1[c]==null||p2[c]==null?null:p1[c]+(p2[c]-p1[c])*t); out.push(q); } }
  out.push(k[k.length-1].slice()); return out; }
var RIV=curve([[-1000,640],[-800,615],[-620,575],[-450,615],[-290,570],[-140,592],[0,560],[115,600],[205,668],[262,742],[300,800]],8);   // the North Platte, running into the lake
var RHW=11;                                                  // half the river's width
function riverDist(x,z){ if(z<480||z>860||x>470)return 1e9; var bd=1e9;
  for(var i=0;i<RIV.length-1;i++){ var A=RIV[i], B=RIV[i+1]; if(Math.abs(x-A[0])>120&&Math.abs(x-B[0])>120)continue;
    var ex=B[0]-A[0], ez=B[1]-A[1], t=clamp(((x-A[0])*ex+(z-A[1])*ez)/(ex*ex+ez*ez),0,1), d=Math.hypot(x-A[0]-ex*t,z-A[1]-ez*t); if(d<bd)bd=d; }
  return bd; }
var LK={x:410,z:940,rx:270,rz:205};                          // Lake Minatare
function lakeWob(a){ return 1+0.10*Math.sin(3*a+1.1)+0.06*Math.sin(5*a+2.3)+0.035*Math.sin(9*a+0.4); }
function lakeQ(x,z){ var u=(x-LK.x)/LK.rx, v=(z-LK.z)/LK.rz; return Math.hypot(u,v)/lakeWob(Math.atan2(v,u)); }
function lakeEdge(a,q){ var w=lakeWob(a)*q; return [LK.x+Math.cos(a)*LK.rx*w, LK.z+Math.sin(a)*LK.rz*w]; }
var BRZ=560, BRL=19;                                         // the bridge on the Gering road, where the river crosses x = 0
var DOCK=(function(){ var e=lakeEdge(PI,1.035); return {x0:e[0]-6,x1:e[0]+26,z:e[1]}; })();
var GER={x:0,z:750};                                         // Gering
function segD(x,z,ax,az,bx,bz){ var ex=bx-ax, ez=bz-az, t=clamp(((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez),0,1); return Math.hypot(x-ax-ex*t,z-az-ez*t); }
function hillMask(x,z){ var a=sstep(430,560,z); if(a<=0)return 0;
  a*=sstep(38,115,riverDist(x,z)); if(a<=0)return 0;
  a*=sstep(1.12,1.5,lakeQ(x,z)); if(a<=0)return 0;
  if(z<720)a*=sstep(12,60,Math.abs(x));                                                   // the road south out of Dusty Gulch
  var rx=Math.max(0,Math.abs(x-GER.x)-60), rz=Math.max(0,Math.abs(z-GER.z)-75); a*=sstep(8,70,Math.hypot(rx,rz));
  a*=sstep(10,55,segD(x,z,40,770,DOCK.x0,DOCK.z));                                          // the lane from town down to the dock
  return a; }
function southHills(x,z){ var a=hillMask(x,z); if(a<=0)return 0; var n=vnoise(x*0.0068+11,z*0.0068+3)*0.62+vnoise(x*0.017+5,z*0.017+9)*0.3+vnoise(x*0.05,z*0.05)*0.08; return a*n*n*38; }

/* ---------- the big shapes ---------- */
var CITY={x0:1480,x1:2300,z0:-340,z1:400}, MOX=2385, MOW=58;                // Omaha, and the Missouri
function moX(z){ return MOX+34*Math.sin(z*0.0042+0.8)+14*Math.sin(z*0.011); }   // the middle of the Missouri at this z
var EVIL={x:-150,z:-1120,rx:450,rz:350, hx:-205,hz:-1225};                   // the Blackwood, and its heart
function evilQ(x,z){ var u=(x-EVIL.x)/EVIL.rx, v=(z-EVIL.z)/EVIL.rz; return Math.hypot(u,v)*(1+0.16*gn(x*0.006+31,z*0.006-7)); }
var DUNE={x:900,z:-1060,rx:480,rz:430};                                      // the sand hills
function duneQ(x,z){ var u=(x-DUNE.x)/DUNE.rx, v=(z-DUNE.z)/DUNE.rz; return Math.hypot(u,v)*(1+0.12*gn(x*0.005-3,z*0.005+21)); }
var BAD={x:-980,z:-820,rx:330,rz:330};                                       // the badlands
function badQ(x,z){ var u=(x-BAD.x)/BAD.rx, v=(z-BAD.z)/BAD.rz; return Math.hypot(u,v)*(1+0.2*gn(x*0.007+11,z*0.007+5)); }
var GEY={x:-985,z:300,r:85};                                                 // the hot springs
var CAMP={x:120,z:2350,y:115};                                               // Cripple Creek
var PIKE={x:-380,z:2980};
function coastX(z){ return -3050+62*gn(z*0.0031+4.4,1.7)+24*gn(z*0.012,9.1)+46*Math.exp(-((z-20)*(z-20))/(130*130)); }   // where the Pacific starts
function cliffK(z){ return clamp(sstep(90,230,Math.abs(z-20))*(0.62+0.7*gn(z*0.0046+2,3.3)),0,1); }                       // 0 = open beach, 1 = sea cliff
var TREEW={x0:-2960,x1:-1880};                                               // the Big Trees

// ground that has to stay level: town, the ranch and cattle range, the long rifle range, the rodeo, the depot, the south road
var FLATS=[[-62,112,-100,74,95],[40,206,-100,100,85],[-30,30,-512,-88,55],[96,194,-154,-76,60],[-46,46,58,430,55],[14,150,84,146,45]];
function flatK(x,z){ var m=1, i; for(i=0;i<FLATS.length;i++){ var f=FLATS[i], dx=Math.max(f[0]-x,x-f[1],0), dz=Math.max(f[2]-z,z-f[3],0); if(dx>f[4]||dz>f[4])continue; var k=sstep(0,f[4],Math.sqrt(dx*dx+dz*dz)); if(k<m)m=k; } return m; }

// buttes standing about on the plains: x, z, radius, height
var BUTTES=[[-165,-345,40,44],[185,-372,56,50],[505,-196,62,58],[690,-470,72,66],[262,318,30,33],[-262,306,38,38],[602,318,46,42],[-770,-372,84,78],[-805,262,60,52],[842,-120,40,40],[-560,-620,60,54],[330,-640,58,52]];
function butteH(x,z){ var h=0, i; for(i=0;i<BUTTES.length;i++){ var b=BUTTES[i], dx=x-b[0], dz=z-b[1], R=b[2]*3; if(dx>R||dx<-R||dz>R||dz<-R)continue;
    var r0=Math.sqrt(dx*dx+dz*dz)+1e-3, d=r0*(1+0.30*gn(x*0.016+i*7.3,z*0.016-i*3.1)+0.1*gn(x*0.045+i,z*0.045))+gn(x*0.1+i,z*0.1)*3-b[2], hh;
    if(d<=0)hh=b[3]+Math.min(2.5,-d*0.06)+gn(x*0.07,z*0.07)*1.1;
    else if(d<7)hh=b[3]*(1-0.52*d/7);
    else { var t=Math.max(0,1-(d-7)/(b[2]*1.55)); hh=b[3]*0.48*Math.pow(t,1.75)*(1+0.22*gn(dx/r0*5+i,dz/r0*5)*t); }
    if(hh>h)h=hh; }
  return h; }

function rawH(x,z){   // everything but the roads, the creeks and the water
  var h=0, k, q;
  // the prairie. Level at town, rolling away from it, higher toward the mountains
  k=1-sstep(405,560,z);
  if(k>0){ var f=flatK(x,z)*k; if(f>0){ var n=gn(x*0.0041+3.1,z*0.0041+8.7)*0.5+0.5, m=gn(x*0.0115+40,z*0.0115+17)*0.5+0.5, far=sstep(180,900,Math.hypot(x-60,z)), up=sstep(-600,-1300,x);
      h=f*((5+11*far+16*up)*n*n+(2.2+3.2*far)*m*m+0.35*gn(x*0.045,z*0.045)*far+up*9); if(h<0)h=0; } }
  if(z>430)h+=southHills(x,z)*(1-sstep(1500,1750,z))*(1-0.55*sstep(1000,1500,x));
  // the Rockies, north to south, with South Pass through them
  if(x<-980&&x>-2220){ var c=-1560+90*gn(z*0.0017,5.5), d=(x-c)/(x<c?520:540), e=1-d*d;
    if(e>0){ e=e*e*e; var ps=z-(46+34*Math.sin(x*0.005)), pass=1-0.93*Math.exp(-(ps*ps)/(165*165)); q=ridge(x*0.0015+4.6,z*0.0015+9.2,7,0.38);
      h+=e*pass*(58+395*q*(0.5+0.5*e)); } }
  // downhill from there through the Big Trees to the sea
  if(x<-1700){ var g=sstep(-1700,-2050,x); h=mix(h,Math.max(0,(x+3050)*0.026)+20+15*(gn(x*0.0052+7,z*0.0052)+0.35*gn(x*0.017,z*0.017+4)),g*(1-Math.exp(-Math.pow((x+1560)/300,2)))); }
  // the Front Range and Pikes Peak
  if(z>1380){ var sz=z+130*gn(x*0.0026+8,2.2), sm=sstep(1540,2300,sz); if(sm>0){ var ew=1-0.93*sstep(950,1900,x); q=ridge(x*0.0014+17,z*0.0014+3,7,0.37); h=h*(1-0.4*sm)+ew*sm*(38+sm*365*q);
      var pd=Math.hypot(x-PIKE.x,z-PIKE.z); if(pd<900)h+=300*Math.exp(-Math.pow(pd/360,1.7))*(0.8+0.45*q); } }
  // the badlands: banded clay cut into steps and gullies
  if((q=badQ(x,z))<1.15){ k=1-sstep(0.72,1.12,q); var bn=ridge(x*0.0075+2,z*0.0075+6,4), st=bn*66, fl=Math.floor(st/7), fr=st/7-fl; st=(fl+sstep(0.35,0.95,fr))*7; h=mix(h,Math.max(0,st-14)+2,k); }
  // the sand hills: long dunes, steep on the lee side
  if((q=duneQ(x,z))<1.2){ k=1-sstep(0.7,1.18,q); var ds=x*0.92+z*0.38, dt=-x*0.38+z*0.92, dn=ds*0.0155+0.9*gn(ds*0.004,dt*0.0045+3), pf=dn-Math.floor(dn), prof=pf<0.68?Math.pow(pf/0.68,1.5):Math.pow((1-pf)/0.32,0.85); h=mix(h,5+17*prof*(0.55+0.45*gn(ds*0.006+9,dt*0.007))+3*gn(x*0.012,z*0.012),k); }
  // the Blackwood lies in a hollow
  if((q=evilQ(x,z))<1.25){ k=1-sstep(0.68,1.22,q); h=mix(h,1.4+2.6*gn(x*0.018+3,z*0.018)+1.1*gn(x*0.06,z*0.06+8),k); var hd=Math.hypot(x-EVIL.hx,z-EVIL.hz); if(hd<70)h=mix(2.4,h,sstep(20,70,hd)); }
  // hot springs terrace
  q=Math.hypot(x-GEY.x,z-GEY.z); if(q<GEY.r*2)h=mix(9+0.4*gn(x*0.05,z*0.05),h,sstep(GEY.r*0.85,GEY.r*2,q));
  // Omaha, graded level, and the bluffs across the river
  if(x>1250){ var cx=Math.max(CITY.x0-x,x-CITY.x1,0), cz=Math.max(CITY.z0-z,z-CITY.z1,0); h*=sstep(20,230,Math.hypot(cx,cz)); var mo=x-moX(z); if(x>2100)h*=sstep(MOW+8,MOW+190,Math.abs(mo)); if(mo>MOW+20)h+=34*sstep(MOW+40,MOW+260,mo)*(0.6+0.4*gn(x*0.006,z*0.006)); }
  // buttes, Scotts Bluff, Chimney Rock
  if(x>-1050&&x<960&&z<450&&z>-820){ q=butteH(x,z); if(q>h)h=q; else if(q>0)h+=Math.max(0,q-h*0.5)*0.3; }
  var lx=x-SB.x, lz=z-SB.z; if(lx>-345&&lx<345&&lz>-215&&lz<245){ q=sbH(lx,lz); var ed=Math.min(sstep(0,70,345-Math.abs(lx)),sstep(0,60,lz+215),sstep(0,60,245-lz)); h*=1-ed; if(q>0.05)h=Math.max(h,q); }
  var cr=Math.hypot(x-CR.x,z-CR.z); if(cr<190){ h*=sstep(100,190,cr); if(cr<100)h=crH(cr); }
  // the coast: bluffs or a long open beach, then the sea floor
  if(x<-2600){ var sx=x-coastX(z), ck=cliffK(z)*sstep(-2600,-2800,x), land=Math.max(h,3), beach=sx>0?Math.min(9,0.6+sx*0.075):0.6+sx*0.055;     // sx: how far inland
    var top=mix(sstep(20,210,sx),sstep(34,46+10*gn(x*0.05,z*0.05),sx),ck); h=mix(beach,Math.max(beach,land*mix(1,1.12,ck)),top); if(sx<0)h=Math.max(-14,h); }
  return h; }

/* ---------- roads, creeks and valleys: lines the land is shaped along ---------- */
var CW=1024, CELL=48, GX0=-4400, GZ0=-1900, GNX=150, GNZ=120, PGRID=new Array(GNX*GNZ), PATHS=[];
function gridCell(x,z){ var i=((x-GX0)/CELL)|0, j=((z-GZ0)/CELL)|0; return i<0||j<0||i>=GNX||j>=GNZ?-1:j*GNX+i; }
function addPath(o){ var P=curve(o.pts,8), i; o.P=P; o.S=[0]; for(i=1;i<P.length;i++)o.S.push(o.S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); o.len=o.S[P.length-1]; PATHS.push(o); return o; }
function indexPath(o){ var r=o.w1+2, i; for(i=0;i<o.P.length-1;i++){ var A=o.P[i], B=o.P[i+1], s={o:o,i:i,ax:A[0],az:A[1],ex:B[0]-A[0],ez:B[1]-A[1],ay:A[2],dy:B[2]-A[2],aw:A[3]==null?o.w0:A[3],dw:(B[3]==null?o.w0:B[3])-(A[3]==null?o.w0:A[3])}; s.l2=s.ex*s.ex+s.ez*s.ez||1e-6;
    var i0=Math.floor((Math.min(A[0],B[0])-r-GX0)/CELL), i1=Math.floor((Math.max(A[0],B[0])+r-GX0)/CELL), j0=Math.floor((Math.min(A[1],B[1])-r-GZ0)/CELL), j1=Math.floor((Math.max(A[1],B[1])+r-GZ0)/CELL);
    for(var j=Math.max(0,j0);j<=Math.min(GNZ-1,j1);j++)for(var k=Math.max(0,i0);k<=Math.min(GNX-1,i1);k++){ var c=j*GNX+k; (PGRID[c]||(PGRID[c]=[])).push(s); } } }
var hitD=0, hitY=0, hitW=0;
function nearest(list,o,x,z){ var bd=1e9, i; for(i=0;i<list.length;i++){ var s=list[i]; if(s.o!==o)continue; var t=((x-s.ax)*s.ex+(z-s.az)*s.ez)/s.l2; t=t<0?0:t>1?1:t; var dx=x-s.ax-s.ex*t, dz=z-s.az-s.ez*t, d=dx*dx+dz*dz; if(d<bd){ bd=d; hitY=s.ay+s.dy*t; hitW=s.aw+s.dw*t; } } hitD=Math.sqrt(bd); return bd<1e9; }
function shaped(x,z,upto){ var h=rawH(x,z), c=gridCell(x,z), L0=c<0?null:PGRID[c], i; if(!L0)return h;
  for(i=0;i<PATHS.length;i++){ var o=PATHS[i]; if(o===upto)break; if(!o.on||!nearest(L0,o,x,z)||hitD>o.w1+hitW-o.w0)continue; var w=hitW, out=w+(o.w1-o.w0);
    if(o.k==='creek'){ var y=hitY, bed=hitD<w?y-0.75*(1-(hitD/w)*(hitD/w))-0.12:y-0.12+(hitD-w)*0.22; h=hitD<w+2.5?bed:mix(y+0.45,h,sstep(w+2.5,out,hitD)); if(hitD>=w+2.5&&h<y+0.45)h=y+0.45; }
    else h=mix(hitY,h,sstep(w,out,hitD)); }
  return h; }
// a wide valley floor from the plains up to the gold camp, the creek down it, the falls, and the wagon roads
var VAL=addPath({k:'valley',w0:46,w1:470,pts:[[205,1430,3,40],[215,1560,9,40],[175,1720,24,42],[95,1880,46,44],[70,2040,72,46],[98,2180,98,62],[112,2256,110,96],[120,2350,114.6,114],[112,2440,119,96],[96,2510,130,62],[50,2660,152,44],[20,2830,184,36],[10,2960,214,28]]}),
  CREEK=addPath({k:'creek',w0:3.4,w1:24,pts:[[360,1138,-0.35,6.5],[330,1200,0.3,5.5],[285,1300,1.6,5],[232,1430,4,4.6],[238,1560,8.6,4.4],[196,1720,23,4.2],[112,1880,45,4],[92,2040,71,3.8],[136,2180,96.8,3.8],[154,2256,108.7,4],[162,2310,111.4,4.4],[165,2370,113.9,4.6],[156,2436,117.4,4.2],[134,2490,125.4,4],[74,2650,150,3.6],[42,2830,183,3.2],[26,2960,213,2.6]]}),
  UVAL=addPath({k:'valley',w0:20,w1:270,pts:[[-1070,652,1.4,18],[-1160,632,5,20],[-1235,592,13,24],[-1300,556,25,28],[-1362,532,42,32],[-1402,521,56,34],[-1416,517,60,30],[-1426,514,103,20],[-1470,500,110,28],[-1530,478,124,40],[-1575,460,134,52],[-1640,438,140,56]]}),
  UPPER=addPath({k:'creek',w0:5,w1:24,pts:[[-985,641,-0.35,11],[-1080,652,0.2,9],[-1160,632,3.4,7.5],[-1235,592,11,6.5],[-1300,556,23,6],[-1362,532,40,6],[-1404,520,54,10],[-1417,517,55,9],[-1423,515,101,4.4],[-1470,500,107,4.6],[-1530,478,121,5.5],[-1556,467,129.6,7]]});
var TARN={x:-1610,z:446,r:62,y:130};                                          // the high lake above the falls
var ROADS=[
  addPath({k:'road',n:'Oregon Trail',w0:3.6,w1:17,pts:[[-9,57],[-70,60],[-150,38],[-216,-8],[-258,-19],[-298,-21],[-340,-13],[-386,-6],[-440,-13],[-500,-19],[-560,-18],[-640,-6],[-720,10],[-800,20],[-960,58],[-1120,66],[-1290,48],[-1430,40],[-1560,62],[-1690,74],[-1830,52],[-1980,30],[-2150,46],[-2330,30],[-2500,8],[-2680,24],[-2850,22],[-2960,20]]}),
  addPath({k:'road',n:'Colorado road',w0:3.4,w1:15,pts:[[22,806],[34,860],[46,950],[62,1050],[84,1150],[118,1270],[158,1390],[176,1500],[172,1620],[140,1740],[66,1880],[40,2040],[66,2180],[95,2262],[95,2330],[95,2430],[70,2506]]}),
  addPath({k:'road',n:'Omaha road',w0:3.6,w1:17,pts:[[4,68],[12,120],[24,160],[80,184],[160,204],[236,246],[330,296],[470,304],[600,272],[760,216],[890,192],[1000,136],[1120,70],[1280,24],[1420,3],[1500,0]]}),
  addPath({k:'road',n:'Blackwood track',w0:2.2,w1:12,pts:[[-46,-92],[-96,-190],[-118,-330],[-92,-470],[-128,-620],[-150,-760],[-130,-880],[-176,-1000],[-150,-1090],[-196,-1170],[-205,-1210]]}),
  addPath({k:'road',n:'Hot springs trail',w0:2.2,w1:12,pts:[[-960,58],[-1000,130],[-985,215]]}),
  addPath({k:'road',n:'Rail line',sm:160,w0:3.4,w1:34,pts:[[26,118],[90,118],[150,119],[220,138],[284,196],[350,250],[430,270],[520,244],[640,196],[780,162],[940,150],[1200,150],[1500,150],[1760,150],[2060,150],[2290,150]]})
];
function finishRoads(){ // a road rides on the ground as it finds it, smoothed so a wagon could climb it
  [VAL,CREEK,UVAL,UPPER].forEach(function(o){ o.on=true; indexPath(o); });
  ROADS.forEach(function(o){ var P=o.P, y=P.map(function(p){ return shaped(p[0],p[1],o); }), i, k; o.raw=y.slice();
    for(k=0;k<(o.sm||14);k++){ var q=y.slice(); for(i=1;i<y.length-1;i++)q[i]=(y[i-1]+2*y[i]+y[i+1])/4; y=q; }
    for(i=0;i<P.length;i++){ P[i][2]=y[i]; P[i][3]=o.w0; } o.on=true; indexPath(o); }); }

/* ---------- pads: ground held at its old level under anything players built before the hills came ---------- */
var PADS=[], PADG={};
function addPad(x,z,y){ var k=Math.floor(x/8)+','+Math.floor(z/8); if(PADG['_'+k])return false; PADG['_'+k]=1; var r=20+Math.min(60,Math.abs(shaped(x,z)-y)*1.5), p=[x,z,y,r], i, j, m=Math.ceil(r/8); PADS.push(p); for(i=-m;i<=m;i++)for(j=-m;j<=m;j++){ var c=(Math.floor(x/8)+i)+','+(Math.floor(z/8)+j); (PADG[c]||(PADG[c]=[])).push(p); } return true; }
// ground somebody has built on: no trees, rocks or grass come up through the floor. Kept in four-metre squares
var CLR={}, CLRN=0; function clearAt(x,z){ var k=Math.floor(x/4)+','+Math.floor(z/4); if(CLR[k])return false; CLR[k]=1; CLRN++; return true; } function isClear(x,z){ return CLRN>0&&CLR[Math.floor(x/4)+','+Math.floor(z/4)]===1; }
function forget(b){ var i, j; for(j=Math.floor(b[2]/TCELL);j<=Math.floor(b[3]/TCELL);j++)for(i=Math.floor(b[0]/TCELL);i<=Math.floor(b[1]/TCELL);i++)delete treeCells[i+','+j]; }
function padH(x,z,h){ var L0=PADG[Math.floor(x/8)+','+Math.floor(z/8)]; if(!L0)return h; var bd=1e9, y=0, r=20; for(var i=0;i<L0.length;i++){ var d=Math.hypot(x-L0[i][0],z-L0[i][1]); if(d<bd){ bd=d; y=L0[i][2]; r=L0[i][3]; } } return mix(y,h,sstep(9,r,bd)); }

/* ---------- the one everything stands on ---------- */
/* Omaha's streets: avenues every 112 m, streets every 96 m, Main Street wider. True when you are up on a kerb. */
var CST=[-288,-192,-96,0,96,192,288];
// lawns inside the city: the park, the courthouse, the ball ground, the churchyard. Grass grows there and there is no paving
var LAWNS=[[1848,1936,15,84],[1848,1936,-84,-15],[1622,1714,203,277],[1958,1990,-181,-107]], BALL={x:1637,z:263,d:27.4};
function lawn(x,z){ for(var i=0;i<4;i++){ var l=LAWNS[i]; if(x>l[0]&&x<l[1]&&z>l[2]&&z<l[3])return i+1; } return 0; }
function kerb(x,z){ if(x<1508||x>2276||z<-280||z>280||lawn(x,z))return false; var a=((x-1500)%112+112)%112; if(a<8||a>104)return false; if(z>88&&z<200)return false; var i=Math.floor((z+288)/96), l=CST[i], r=CST[i+1]; return z>l+(l===0?11:8)&&z<r-(r===0?11:8); }
// platforms, steps and floors you can stand on: a box in plan, with a height at its low-z edge and another at its high-z edge
var DECKS=[]; function addDeck(x0,x1,z0,z1,y0,y1){ DECKS.push([x0,x1,z0,z1,y0,y1==null?y0:y1]); }
function deckH(x,z,h){ for(var i=0;i<DECKS.length;i++){ var d=DECKS[i]; if(x>=d[0]&&x<=d[1]&&z>=d[2]&&z<=d[3]){ var y=d[4]+(d[5]-d[4])*(z-d[2])/(d[3]-d[2]); if(y>h)h=y; } } return h; }
var ROOMS=[];   // places that are not under the sky (the mine): boxes with their own floor, far off the map
function shapeH(x,z){ return groundH(x,z,true); }   // the bare ground: no bridge decks, no dock, no Chimney Rock spire
// the hole in the west pasture: perfectly round, and nobody has found the bottom
var HOLE={x:-330,z:196,r:7.5,y:0,deep:60}; function inHole(x,z,m){ var a=x-HOLE.x, b=z-HOLE.z, r=HOLE.r+(m||0); return a*a+b*b<r*r; }
var OLD=false; L.old=function(v){ OLD=!!v; };      // before anybody built anything: no bridges, no dock, no platforms
function groundH(x,z,bare){
  if(x>3600)return 0; if(!bare&&x>-338&&x<-322&&inHole(x,z))return HOLE.y-HOLE.deep; if(OLD)bare=true;
  if(!bare&&x>1500&&x<2290&&z>-288&&z<288&&kerb(x,z))return DECKS.length?deckH(x,z,0.16):0.16;
  var h=shaped(x,z);
  if(bare&&h>55&&x>CR.x-9&&x<CR.x+9&&z>CR.z-9&&z<CR.z+9)h=Math.min(h,57.5);
  if(x>2240){ var m=Math.abs(x-moX(z)); if(m<MOW+9){ var mb=m<MOW?-0.8-6*(1-(m/MOW)*(m/MOW)):-0.8*(1-(m-MOW)/9); if(mb<h)h=mb; }
    if(!bare&&Math.abs(z-MBR.z)<MBR.w&&x>MBR.x0&&x<MBR.x1){ var bd2=MBR.y*clamp(Math.min(x-MBR.x0,MBR.x1-x)/34,0,1); if(bd2>h)h=bd2; } }
  else if(z>470&&z<1160){
    var d=x<-985?1e9:riverDist(x,z); if(d<RHW+5){ var b=d<RHW?-0.6-1.6*(1-(d/RHW)*(d/RHW)):-0.6*(1-(d-RHW)/5); if(b<h)h=b; }
    var q=lakeQ(x,z); if(q<1.06){ var s=1.06-q, lb=s<0.1?-s*14:Math.max(-9,-1.4-(s-0.1)*26); if(lb<h)h=lb; }
    if(!bare&&Math.abs(x)<3&&Math.abs(z-BRZ)<BRL){ var dk=0.75*clamp((BRL-Math.abs(z-BRZ))/4,0,1); if(dk>h)h=dk; }       // bridge deck
    if(!bare&&Math.abs(z-DOCK.z)<1.5&&x>DOCK.x0&&x<DOCK.x1){ var dd=0.3*clamp((x-DOCK.x0)/3,0,1); if(dd>h)h=dd; } }       // dock
  else if(x<-1530&&x>-1690&&z>360&&z<530){ var td=Math.hypot(x-TARN.x,z-TARN.z)*(1+0.12*Math.sin(3*Math.atan2(z-TARN.z,x-TARN.x)+1)); if(td<TARN.r+44){ if(td<TARN.r)h=TARN.y-0.4-7*(1-(td/TARN.r)*(td/TARN.r)); else h=mix(TARN.y+0.4,h,sstep(TARN.r+3,TARN.r+44,td)); if(td>=TARN.r&&h<TARN.y+0.3)h=TARN.y+0.3; } }
  else if(!bare&&x<-2990&&Math.abs(z-PIER.z)<PIER.w&&x>PIER.x1&&x<PIER.x0){ var pd=1.5*clamp((PIER.x0-x)/9,0,1); if(pd>h)h=pd; }
  if(!bare&&DECKS.length)h=deckH(x,z,h);
  if(PADS.length)h=padH(x,z,h);
  return h; }
var MBR={z:150,w:4.2,x0:2296,x1:2528,y:7};                                    // the Missouri River bridge deck
var PIER={z:-34,w:2.2,x0:-3010,x1:-3110};                                     // the pier on the beach
// where the water stands, and how deep it is
function waterY(x,z){
  if(x<-2900)return x<coastX(z)+14?WL:-1e9;
  if(x>2240)return Math.abs(x-moX(z))<MOW+9?WL:-1e9;
  if(z>470&&z<1170&&x>-1000&&(riverDist(x,z)<RHW+5||lakeQ(x,z)<1.08))return WL;
  if(x<-1530&&x>-1690&&z>360&&z<530&&Math.hypot(x-TARN.x,z-TARN.z)<TARN.r+8)return TARN.y;
  var c=gridCell(x,z), L0=c<0?null:PGRID[c]; if(L0){ if(z>1100&&nearest(L0,CREEK,x,z)&&hitD<hitW+1.2)return hitY-0.1; if(x<-960&&nearest(L0,UPPER,x,z)&&hitD<hitW+1.2)return hitY-0.1; }
  return -1e9; }
function waterAt(x,z){ return waterY(x,z)>-1e8; }
function waterDepth(x,z){ var w=waterY(x,z); return w>-1e8?Math.max(0,w-groundH(x,z)):0; }
function onDeck(x,z){ return (Math.abs(x)<3&&Math.abs(z-BRZ)<BRL-3)||(Math.abs(z-DOCK.z)<1.5&&x>DOCK.x0+3&&x<DOCK.x1); }
function roadDist(x,z){ var c=gridCell(x,z), L0=c<0?null:PGRID[c], bd=1e9; if(!L0)return bd; for(var i=0;i<ROADS.length;i++){ if(nearest(L0,ROADS[i],x,z)&&hitD<bd)bd=hitD; } return bd; }
function creekDist(x,z){ var c=gridCell(x,z), L0=c<0?null:PGRID[c], bd=1e9; if(!L0)return bd; if(nearest(L0,CREEK,x,z))bd=hitD-hitW; if(nearest(L0,UPPER,x,z)&&hitD-hitW<bd)bd=hitD-hitW; return bd; }
function inCity(x,z,m){ m=m||0; return x>CITY.x0-m&&x<CITY.x1+m&&z>CITY.z0-m&&z<CITY.z1+m; }

/* ---------- what covers it: which country this is, the grass, the soil, the rock, the flowers ---------- */
var B={e:0,d:0,b:0,w:0,c:0,mw:0,ms:0,city:0,camp:0,east:0,gey:0,wild:0,home:0,wet:0};
function bio(x,z){
  B.e=z<-600&&z>-1640&&x>-780&&x<480?1-sstep(0.82,1.1,evilQ(x,z)):0;
  B.d=x>280&&x<1520&&z<-480&&z>-1640?1-sstep(0.8,1.12,duneQ(x,z)):0;
  B.b=x<-540&&x>-1420&&z<-380&&z>-1280?1-sstep(0.78,1.08,badQ(x,z)):0;
  if(x<-1720){ var wx=x+80*gn(z*0.006,3.3)+34*gn(x*0.02,z*0.02); B.w=sstep(-1800,-1950,wx)*(1-sstep(-2885,-2975,x+30*gn(z*0.013,7)))*(1-sstep(1230,1640,z+150*gn(x*0.004,6))); } else B.w=0;
  B.c=x<-2880?sstep(-2880,-2985,x):0;
  var t=(x+1560)/470; B.mw=t>-1&&t<1?(1-t*t):0;
  B.ms=z>1500?sstep(1500,1850,z)*(1-0.8*sstep(1150,1900,x)):0;
  B.city=x>1380?(1-sstep(0,90,Math.hypot(Math.max(CITY.x0-x,x-CITY.x1,0),Math.max(CITY.z0-z,z-CITY.z1,0)))):0;
  B.camp=z>2150&&z<2560?1-sstep(70,150,Math.hypot((x-CAMP.x)*0.8,z-CAMP.z)):0;
  B.east=x>480?sstep(480,820,x):0;
  t=Math.hypot(x-GEY.x,z-GEY.z); B.gey=1-sstep(GEY.r*0.55,GEY.r*1.1,t);
  t=((x+360)/210)*((x+360)/210)+((z-1090)/240)*((z-1090)/240); B.wild=1-sstep(0.7,1.15,t);
  B.home=1-sstep(90,430,Math.hypot(Math.max(-40-x,x-120,0),Math.max(-90-z,z-60,0)));
  var w=0; if(z>470&&z<1170){ if(x>-1000)w=Math.max(1-sstep(RHW+4,RHW+80,riverDist(x,z)),1-sstep(1.06,1.34,lakeQ(x,z))); }
  if(x<-960||z>1100)w=Math.max(w,1-sstep(1,46,creekDist(x,z))); if(x>2150)w=Math.max(w,1-sstep(MOW+5,MOW+110,Math.abs(x-moX(z)))); B.wet=w;
  return B; }
var C={g:new Float32Array(3),ga:0,gh:0,s:new Float32Array(3),r:new Float32Array(3),rk:0,fl:0,fp:0};   // grass colour, amount, height · soil · rock, extra rock · flowers, which kinds
function set3(o,r,g,b){ o[0]=r; o[1]=g; o[2]=b; } function lerp3(o,r,g,b,t){ o[0]+=(r-o[0])*t; o[1]+=(g-o[1])*t; o[2]+=(b-o[2])*t; }
function inTownYard(x,z){ return (x>82&&x<108&&z>2252&&z<2446)||(x>-31&&x<31&&z>-88&&z<54)||(x>50&&x<100&&z>-33&&z<18)||(Math.abs(x)<36&&Math.abs(z-GER.z)<78)||(x>116&&x<184&&z>-140&&z<-82); }
function cover(x,z,h,ny){
  var b=bio(x,z), m=0.36+0.34*gn(x*0.0036+2,z*0.0036+5)+0.12*gn(x*0.021,z*0.021)+0.55*b.wet+0.24*b.east+0.26*sstep(-820,-1250,x)+0.22*b.ms+0.1*sstep(430,560,z); m=clamp(m,0,1);
  // grass, from straw through olive to green
  if(m<0.5)set3(C.g,mix(0.64,0.47,m*2),mix(0.54,0.46,m*2),mix(0.34,0.27,m*2)); else set3(C.g,mix(0.47,0.27,m*2-1),mix(0.46,0.37,m*2-1),mix(0.27,0.17,m*2-1));
  var a=0.95, gh=0.24+0.26*m+0.42*b.east*(0.6+0.5*gn(x*0.008,z*0.008+3)), nb=gn(x*0.03+5,z*0.03)*0.5+0.5, rk=0;
  set3(C.s,0.60,0.49,0.34); set3(C.r,0.74,0.65,0.51);
  a*=1-b.home*(0.30+0.5*sstep(0.45,0.8,nb)); gh*=1-0.35*b.home;                                                       // dry and thin on the flats round town
  if(b.wild>0){ lerp3(C.s,0.44,0.33,0.22,b.wild); a*=1-0.45*b.wild; }
  var hi=b.mw>0||b.ms>0?sstep(170,260,h+30*nb):0;
  if(b.mw>0){ lerp3(C.r,0.60,0.58,0.55,Math.min(1,b.mw*2.2)); lerp3(C.s,0.46,0.38,0.28,b.mw); }
  if(b.ms>0){ lerp3(C.r,0.68,0.58,0.53,b.ms); lerp3(C.s,0.50,0.39,0.28,b.ms); if(z<1900)lerp3(C.r,0.74,0.40,0.27,(1-sstep(1700,1900,z))*b.ms*(1-sstep(500,900,Math.abs(x-250)))); }   // red sandstone in the foothills
  if(hi>0){ a*=1-0.6*hi; gh=mix(gh,0.14,hi); lerp3(C.g,0.46,0.46,0.27,hi*0.7); }
  if(b.w>0){ lerp3(C.s,0.33,0.245,0.165,b.w); lerp3(C.g,0.22,0.36,0.13,b.w); a=mix(a,0.12+0.34*sstep(0.5,0.75,nb),b.w); gh=mix(gh,0.26,b.w); lerp3(C.r,0.44,0.46,0.38,b.w); }
  if(b.c>0){ lerp3(C.g,0.34,0.47,0.19,b.c); gh=mix(gh,0.40,b.c); lerp3(C.r,0.52,0.47,0.41,b.c); var sx=x-coastX(z), sand=1-sstep(5.2,8.6,h+1.2*nb); lerp3(C.s,0.80,0.71,0.54,Math.max(sand,b.c*0.4)); a*=1-sand; if(sx<0)a=0; }
  if(b.e>0){ lerp3(C.g,0.37,0.37,0.28,b.e); lerp3(C.s,0.27,0.215,0.18,b.e); lerp3(C.r,0.34,0.33,0.33,b.e); a*=1-0.45*b.e-0.35*b.e*nb; gh=mix(gh,0.30,b.e); }
  if(b.d>0){ lerp3(C.s,0.88,0.74,0.49,b.d); a*=1-b.d*(0.93-0.1*nb); lerp3(C.r,0.86,0.73,0.5,b.d); lerp3(C.g,0.68,0.62,0.36,b.d); }
  if(b.b>0){ lerp3(C.s,0.80,0.68,0.55,b.b); a*=1-0.94*b.b; rk=b.b*0.9; lerp3(C.r,0.84,0.68,0.56,b.b); }
  if(b.gey>0){ lerp3(C.s,0.86,0.84,0.78,b.gey); a*=1-b.gey; lerp3(C.r,0.86,0.82,0.74,b.gey); }
  if(b.city>0){ var st=x>1490&&(x<2292||x<2336&&z>-236&&z<100)&&z>-296&&z<296; lerp3(C.s,st?0.50:0.53,st?0.46:0.46,st?0.41:0.37,b.city); a*=st?0:1-0.6*b.city; gh=mix(gh,0.16,b.city); lerp3(C.g,0.40,0.47,0.21,b.city);
    if(st&&z>104&&z<197){ lerp3(C.s,0.47,0.41,0.33,0.75); if(Math.abs(z-150)>9&&Math.abs(z-165)>5){ a=0.55*sstep(0.52,0.8,nb); gh=0.20; set3(C.g,0.44,0.46,0.23); } }
    var lw=st?lawn(x,z):0; if(lw){ var q=LAWNS[lw-1], px=(q[0]+q[1])/2, pz=(q[2]+q[3])/2, on2=1; if(lw===1)on2=Math.min(sstep(1.9,2.6,Math.abs(x-px)),sstep(1.9,2.6,Math.abs(z-pz)),sstep(7.2,8,Math.hypot(x-px,z-pz+22)),sstep(5,5.8,Math.hypot(x-px,z-pz-18))); else if(lw===2)on2=z>-31?sstep(4.6,5.4,Math.abs(x-px)):1;
      else if(lw===3){ var bx=x-BALL.x, bz=BALL.z-z, d=BALL.d, inn=bx>-2&&bz>-2&&bx<d+2&&bz<d+2, e=Math.min(Math.abs(bx),Math.abs(bz),Math.abs(bx-d),Math.abs(bz-d)); on2=inn?sstep(1.3,1.9,e):1; on2*=sstep(2.6,3.3,Math.hypot(bx-d/2,bz-d/2))*sstep(3.6,4.4,Math.hypot(bx,bz)); }
      a=0.96*on2; gh=lw===4?0.20:0.105; set3(C.g,0.27,0.43,0.15); if(on2>0.5)set3(C.s,0.34,0.33,0.19); else if(lw===3)set3(C.s,0.62,0.44,0.29); else set3(C.s,0.62,0.55,0.44); } }
  if(b.camp>0){ lerp3(C.s,0.47,0.36,0.25,b.camp); a*=1-0.86*b.camp; gh*=1-0.4*b.camp; }
  if(inTownYard(x,z)){ a*=0.06; gh*=0.6; }
  else if(Math.abs(x)<9&&z>54&&z<690)a*=sstep(3.2,7.5,Math.abs(x));
  var rd=roadDist(x,z); if(rd<9){ var on=1-sstep(2.4,5.2,rd); a*=1-on; lerp3(C.s,C.s[0]*0.92,C.s[1]*0.88,C.s[2]*0.82,on); }
  if(b.wet>0.2){ var wy=waterY(x,z); if(wy>-1e8&&h<wy+0.12)a=0; else if(b.wet>0.75){ lerp3(C.s,0.76,0.67,0.50,(b.wet-0.75)*2.4); a*=1-sstep(0.9,0.99,b.wet)*0.8; } }
  if(ny<0.86)a*=sstep(0.70,0.86,ny); if(CLRN&&isClear(x,z)){ a=0; lerp3(C.s,0.50,0.40,0.28,0.5); }
  C.ga=clamp(a,0,1); C.gh=gh; C.rk=rk;
  // wildflowers come in drifts, and every country has its own
  var f=sstep(0.12,0.55,gn(x*0.017+55,z*0.017+3)+0.25*gn(x*0.06,z*0.06+40)), k=0;
  if(b.e>0.4){ k=5; f*=0.10; } else if(b.c>0.35){ k=3; f=Math.min(1,f*1.3+0.12); } else if(b.w>0.4){ k=4; f*=0.4; } else if(b.ms>0.3||b.mw>0.25||x<-1000){ k=2; f=Math.min(1,f*1.35+0.05); } else if(b.wet>0.35){ k=6; } else if(b.east>0.4){ k=1; f=Math.min(1,f*1.15); } else f*=1-0.55*b.home;
  C.fl=f*C.ga*(1-hi*0.5); C.fp=k;
  return C; }

/* ---------- trees: a jittered grid over the whole world, decided by where you are ----------
   kinds: 0 cottonwood · 1 ponderosa pine · 2 spruce · 3 aspen · 4 giant redwood · 5 dead and twisted · 6 juniper · 7 wind-bent cypress */
var TS=8, TCELL=64, treeCells={}, FELLED={};
var KEEP=[[-32,36,-90,60],[44,205,-140,100],[-32,32,-512,-88],[-70,70,664,840],[96,150,740,812],[-8,30,520,600],[20,150,80,150],[62,128,2246,2450],[2482,2562,92,230]];   // no trees in the streets, the ranch, the rifle range
function noTrees(x,z){ if(inHole(x,z,11))return true; for(var i=0;i<KEEP.length;i++){ var k=KEEP[i]; if(x>k[0]&&x<k[1]&&z>k[2]&&z<k[3])return true; } return false; }
function treeAt(i,j){
  var a=h3(i,j,1), b=h3(i,j,2), x=(i+0.12+0.76*a)*TS, z=(j+0.12+0.76*b)*TS, r=h3(i,j,3); if(x<-3080||x>2620||z<-1880||z>3560)return null;
  if(noTrees(x,z))return null; if(CLRN&&(isClear(x,z)||isClear(x+3.5,z)||isClear(x-3.5,z)||isClear(x,z+3.5)||isClear(x,z-3.5)))return null;
  var q=bio(x,z), d=0, k=1, s=1, t=h3(i,j,4), u=h3(i,j,5), big=false;
  if(q.w>0.25){ // the Big Trees: giants a stone's throw apart, hemlock and cedar growing up between them
    var gi=Math.floor(i/3), gj=Math.floor(j/3); if(i===gi*3+((h3(gi,gj,7)*3)|0)&&j===gj*3+((h3(gi,gj,8)*3)|0)){ d=0.80*q.w; k=4; s=0.72+0.62*t*t+(h3(gi,gj,9)>0.93?0.32:0); big=true; } else { d=0.13*q.w; k=2; s=0.55+0.8*t; } }
  else if(q.e>0.12){ d=0.74*Math.min(1,q.e*1.6); k=5; s=0.75+0.85*t; if(Math.hypot(x-EVIL.hx,z-EVIL.hz)<30)d=0; }
  else if(q.d>0.4||q.b>0.4||q.gey>0.15)d=0;
  else if(q.city>0.2)d=0;
  else if(q.c>0.3){ d=0.05*sstep(20,60,x-coastX(z)); k=t<0.75?7:2; s=0.7+0.6*u; if(x-coastX(z)<30)d=0; }
  else if(q.ms>0.16||q.mw>0.12){ var g=gn(x*0.006+3,z*0.006+8), h0=0; d=(0.20+0.62*sstep(-0.25,0.35,g))*Math.max(q.ms,Math.min(1,q.mw*2.4)); var asp=q.ms>0.2?sstep(0.10,0.42,gn(x*0.0085+40,z*0.0085+12)):0.6*sstep(0.25,0.5,gn(x*0.0085+40,z*0.0085+12)); if(u<asp){ k=3; s=0.75+0.6*t; d*=1.15; } else { k=t<0.36?1:2; s=0.62+0.72*h3(i,j,6); } if(q.camp>0.05)d*=1-Math.min(1,q.camp*1.5); }
  else if(q.wild>0.1){ d=0.62*q.wild; k=u<0.72?1:6; s=k===1?0.72+0.5*t:0.8+0.5*t; }
  else if(q.wet>0.35&&q.home<0.4){ d=0.20*sstep(0.35,0.8,q.wet); k=0; s=0.75+0.65*t; }
  else { var gv=gn(x*0.0045+70,z*0.0045+11); d=0.006+0.10*sstep(0.36,0.6,gv)*(1-q.home); k=x<-700?(u<0.5?1:6):(q.east>0.5?0:(u<0.7?6:0)); s=0.7+0.6*t; if(k===0&&groundH(x,z)>16){ k=6; s*=0.8; } }                      // a lone tree, or a grove in a draw
  if(r>d)return null;
  var y=groundH(x,z); if(y>286&&k!==4)return null; if(y>215&&r>d*0.45)return null; if(y>200&&k!==5)s*=0.72;
  if(waterY(x,z)>y-0.25)return null;
  if(roadDist(x,z)<(big?9:5.5))return null;
  var lim=big?1.9:1.35; if(Math.abs(groundH(x+1.5,z)-y)>lim||Math.abs(groundH(x,z+1.5)-y)>lim)return null;
  if(k===1&&q.ms<0.2&&q.wild<0.1&&y>3&&x>-700&&z<416&&butteH(x,z)>3)s*=0.6;
  return {x:x,y:y,z:z,s:s,r:h3(i,j,10)*6.283,k:k,t:h3(i,j,11),id:i+'_'+j}; }
function treeCell(ci,cj){ var key=ci+','+cj, c=treeCells[key]; if(c)return c; c=treeCells[key]=[]; var n=TCELL/TS, i, j; for(j=0;j<n;j++)for(i=0;i<n;i++){ var t=treeAt(ci*n+i,cj*n+j); if(t&&!FELLED[t.id])c.push(t); }
  if(EXTRA[key])EXTRA[key].forEach(function(t){ if(!FELLED[t.id])c.push(t); }); return c; }
var EXTRA={};   // trees put somewhere on purpose
function plantTree(x,z,k,s,id){ var key=Math.floor(x/TCELL)+','+Math.floor(z/TCELL), t={x:x,y:groundH(x,z),z:z,s:s,r:h3(x|0,z|0,3)*6.283,k:k,t:h3(x|0,z|0,4),id:id||('x'+(x|0)+'_'+(z|0))}; (EXTRA[key]||(EXTRA[key]=[])).push(t); if(treeCells[key])treeCells[key].push(t); return t; }
function fellTree(id,x,z){ FELLED[id]=1; var c=treeCells[Math.floor(x/TCELL)+','+Math.floor(z/TCELL)]; if(c)for(var i=c.length-1;i>=0;i--)if(c[i].id===id)c.splice(i,1); }
var TRUNK=[0.55,0.42,0.34,0.2,3.6,0.5,0.26,0.4], TALL=[14,20,21,12,74,11.5,5.4,9];   // trunk radius at the foot, and height, for a tree of scale 1
function trunkR(t){ return TRUNK[t.k]*t.s; }

/* ---------- small things on the ground ----------
   0 sagebrush · 1 yucca · 2 rock · 3 boulder · 4 fern · 5 fallen log · 6 bramble · 7 mushrooms · 8 cattail · 9 prickly pear · 10 green bush · 11 driftwood */
var ICELL=32, IS=4;
function itemCell(ci,cj){ var out=[], n=ICELL/IS, i, j; for(j=0;j<n;j++)for(i=0;i<n;i++){ var a=ci*n+i, b=cj*n+j, x=(a+h3(a,b,21))*IS, z=(b+h3(a,b,22))*IS, r=h3(a,b,23), t=h3(a,b,24), k=-1, s=0.7+0.7*h3(a,b,25);
    if(inTownYard(x,z)||(Math.abs(x)<9&&z>50&&z<692)||(Math.abs(x)<26&&z<-88&&z>-505)||x<-3070||x>2600)continue; if(r>0.5||CLRN&&isClear(x,z)||inHole(x,z,2.5))continue;
    var q=bio(x,z);
    if(q.w>0.4){ k=r<0.46?4:r<0.472?5:r<0.484&&t<0.5?7:r<0.494?3:-1; if(k===4)s*=1.2; if(k===5)s=1+t*1.5; }
    else if(q.e>0.3){ k=r<0.13?6:r<0.17?7:r<0.19?2:r<0.205?5:-1; if(k===6)s*=0.62+0.6*t; if(k===7)s*=1.5; }
    else if(q.d>0.4)k=r<0.006?1:-1;
    else if(q.b>0.4)k=r<0.05?2:r<0.056?3:-1;
    else if(q.gey>0.2)k=r<0.02?2:-1;
    else if(q.city>0.1)k=-1;
    else if(q.c>0.35){ var sx=x-coastX(z); k=sx<34?(r<0.012?11:r<0.022?2:-1):(r<0.06?10:r<0.075?2:-1); }
    else if(q.wet>0.8&&z>470){ k=r<0.20?8:-1; }
    else if(q.ms>0.3||q.mw>0.25){ k=r<0.035?2:r<0.048?3:r<0.10?10:r<0.105?5:-1; if(q.camp>0.3&&k!==2)k=-1; }
    else if(q.wild>0.3)k=r<0.03?2:r<0.045?3:r<0.055?5:r<0.10?10:-1;
    else { var sg=sstep(-0.1,0.4,gn(x*0.011+20,z*0.011)); k=r<0.03+0.13*sg*(1-0.6*q.east)?0:r<0.19*(0.4+0.6*q.home)&&r>0.17*(0.4+0.6*q.home)?1:r<0.205&&r>0.19?2:r<0.2078&&r>0.205?3:r<0.225&&r>0.2125&&q.home>0.05?9:r<0.23&&r>0.225&&q.east<0.4?2:-1; }
    if(k<0)continue; var y=groundH(x,z), wy=waterY(x,z);
    if(k===8){ if(wy<-1e8||y>9||y<wy-0.4||y>wy+0.7||onDeck(x,z))continue; } else if(wy>y-0.05)continue;
    if(roadDist(x,z)<5)continue;
    out.push({k:k,x:x,y:y,z:z,s:s,r:t*6.283,t:h3(a,b,26)}); }
  return out; }
finishRoads();

/* what the other files may use */
L.clamp=clamp; L.sstep=sstep; L.mix=mix; L.gn=gn; L.fbm=fbm; L.ridge=ridge; L.h3=h3; L.hash2=hash2; L.vnoise=vnoise; L.SB=SB; L.CR=CR; L.SBT=SBT;
L.SBF=SBF; L.sbH=sbH; L.crH=crH; L.WL=WL; L.SOUTH0=SOUTH0; L.RIV=RIV; L.RHW=RHW; L.riverDist=riverDist; L.LK=LK; L.lakeWob=lakeWob; L.lakeQ=lakeQ; L.lakeEdge=lakeEdge;
L.BRZ=BRZ; L.BRL=BRL; L.DOCK=DOCK; L.GER=GER; L.segD=segD; L.hillMask=hillMask; L.CITY=CITY; L.moX=moX; L.MOW=MOW; L.EVIL=EVIL; L.evilQ=evilQ; L.DUNE=DUNE;
L.duneQ=duneQ; L.BAD=BAD; L.badQ=badQ; L.GEY=GEY; L.CAMP=CAMP; L.PIKE=PIKE; L.TARN=TARN; L.coastX=coastX; L.cliffK=cliffK; L.TREEW=TREEW; L.FLATS=FLATS; L.flatK=flatK;
L.BUTTES=BUTTES; L.rawH=rawH; L.PATHS=PATHS; L.VAL=VAL; L.CREEK=CREEK; L.UPPER=UPPER; L.ROADS=ROADS; L.kerb=kerb; L.CST=CST; L.addPad=addPad; HOLE.y=groundH(HOLE.x,HOLE.z,true); addPad(HOLE.x,HOLE.z,HOLE.y); L.HOLE=HOLE; L.inHole=inHole; L.PADS=PADS; L.groundH=groundH;
L.MBR=MBR; L.PIER=PIER; L.waterY=waterY; L.waterAt=waterAt; L.waterDepth=waterDepth; L.onDeck=onDeck; L.roadDist=roadDist; L.creekDist=creekDist; L.inCity=inCity; L.curve=curve; L.shapeH=shapeH; L.bio=bio;
L.cover=cover; L.treeCell=treeCell; L.plantTree=plantTree; L.fellTree=fellTree; L.FELLED=FELLED; L.trunkR=trunkR; L.TRUNK=TRUNK; L.TALL=TALL; L.TCELL=TCELL; L.itemCell=itemCell; L.ICELL=ICELL; L.inTownYard=inTownYard;
L.LAWNS=LAWNS; L.BALL=BALL; L.lawn=lawn; L.addDeck=addDeck; L.DECKS=DECKS; L.clearAt=clearAt; L.isClear=isClear; L.forget=forget;
return L; })();
})(typeof window!=='undefined'?window:globalThis);
