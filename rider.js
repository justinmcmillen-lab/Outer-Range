/* Dusty Gulch: the player's own figure. A body built from code, in one skin over twenty-three bones, so elbows, knees and shoulders bend instead of hinging. */
(function(root){ 'use strict';
root.DGRIDER=function(o){
var THREE=o.THREE, S=o.S, Loft=o.KIT.Loft, LIB=S.LIB, SHLIB=S.SHLIB, PI=Math.PI, K=1.03, V={}, V3=THREE.Vector3;
function clamp(v,a,b){ return v<a?a:v>b?b:v; } function mix(a,b,t){ return a+(b-a)*t; } function sst(a,b,x){ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); } function gs(d,s){ return Math.exp(-d*d/(s*s)); }
// bones: x, y, z and the bone each hangs from. He faces +z, so his left hand is on the +x side
var BN=['hips','body','head','armL','elbL','hanL','armR','elbR','hanR','legL','kneL','ankL','legR','kneR','ankR','idxL','idtL','finL','fitL','idxR','idtR','finR','fitR'],
 BP=[[0,0.95,0,-1],[0,1.02,0,0],[0,1.560,0,1],[0.185,1.43,0,1],[0.212,1.17,0,3],[0.212,0.905,0,4],[-0.185,1.43,0,1],[-0.212,1.17,0,6],[-0.212,0.905,0,7],[0.088,0.92,0,0],[0.088,0.49,0,9],[0.088,0.095,0,10],[-0.088,0.92,0,0],[-0.088,0.49,0,12],[-0.088,0.095,0,13],[0.215,0.812,0.0305,5],[0.206,0.768,0.0305,15],[0.215,0.812,-0.010,5],[0.206,0.768,-0.010,17],[-0.215,0.812,0.0305,8],[-0.206,0.768,0.0305,19],[-0.215,0.812,-0.010,8],[-0.206,0.768,-0.010,21]], L1=0.2614, L2=0.265;
// what a vertex hangs on, by the part it belongs to: 0 trunk, 1 head, 2 / 3 left and right arm, 4 / 5 left and right leg, 6 hips, 7 / 8 left and right hand, 9 chest, 10 / 11 boots, 12 poncho
function bind(pt,x,y,z){ var a; switch(pt){
  case 0: return [0,1,sst(0.94,1.12,y)]; case 1: return [1,2,sst(1.545,1.605,y)]; case 6: return [0,0,0]; case 9: return [1,1,0]; case 7: return [5,5,0]; case 8: return [8,8,0];
  case 2: case 3: a=pt===2?3:6; return y>1.04?[a+1,a,sst(1.105,1.235,y)]:[a+2,a+1,sst(0.885,0.925,y)];
  case 4: case 5: a=pt===4?9:12; return y>0.70?[a,0,sst(0.86,0.985,y)*0.85]:[a+1,a,sst(0.42,0.56,y)];
  case 10: case 11: a=pt===10?9:12; return [a+2,a+1,sst(0.075,0.16,y)];
  case 13: case 14: case 15: case 16: a=[17,21,15,19][pt-13]; var fd=0.212-Math.abs(x); return fd>0?[a+1,a,1-sst(0,0.014,fd)]:[a,pt%2?5:8,sst(0.795,0.815,y)];      // fingers: 13 / 14 the last three, 15 / 16 the trigger finger
  case 12: a=x>0?3:6; return [1,a,sst(0.17,0.30,Math.abs(x))*0.34]; } return [0,0,0]; }
function rgb(c){ return [c>>16&255,c>>8&255,c&255].map(function(v){ v/=255; return v*(v+(1-v)*0.42); }); }
// a sheet of cloth or felt: f(u,v) gives a point; it is turned so its good side faces away from the middle of the body
function sheet(L,nu,nv,part,slot,f,q){ q=q||{}; var b=L.k, i, j, loop=q.loop, n=loop?nu:nu+1, P=L.P, N=L.N, sum=0, T=[]; for(j=0;j<=nv;j++)for(i=0;i<n;i++){ var u=i/nu, v=j/nv, p=f(u,v); P.push(p[0],p[1],p[2]); N.push(0,0,0); L.A.push(part,p[4]==null?slot:p[4],p[3]==null?1:p[3],0); L.k++; }
  for(j=0;j<nv;j++)for(i=0;i<nu;i++){ var A=b+j*n+i, B=b+j*n+(i+1)%n, C=A+n, D=B+n; T.push([A,B,C],[B,D,C]); }
  var cz=q.cz||0, F=T.map(function(t){ var a=t[0]*3,c=t[1]*3,d=t[2]*3, ux=P[c]-P[a],uy=P[c+1]-P[a+1],uz=P[c+2]-P[a+2],vx=P[d]-P[a],vy=P[d+1]-P[a+1],vz=P[d+2]-P[a+2], r=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]; sum+=q.up?r[1]:r[0]*P[a]+r[2]*(P[a+2]-cz); return r; }), s=sum<0?-1:1;
  T.forEach(function(t,k){ if(s<0){ var x=t[1]; t[1]=t[2]; t[2]=x; } t.forEach(function(w){ N[w*3]+=F[k][0]*s; N[w*3+1]+=F[k][1]*s; N[w*3+2]+=F[k][2]*s; }); L.I.push(t[0],t[1],t[2]); }); }
function look(R,y,c){ var i=0; while(i<R.length-2&&y>R[i+1][0])i++; var a=R[i], b=R[i+1], t=clamp((y-a[0])/(b[0]-a[0]),0,1); t=t*t*(3-2*t)*0.5+t*0.5; return mix(a[c],b[c],t); }
function sup(cs,sn,e){ return Math.pow(Math.pow(Math.abs(cs),2+e)+Math.pow(Math.abs(sn),2+e),-1/(2+e)); }

/* ---------- the parts. Slots: 0 skin 1 shirt 2 trousers 3 vest 4 boot leather 5 belt leather 6 hair 7 neckerchief 8 brass 9 steel 10 white 11 dark 12 lips 13 stubble 14 wood 15 poncho 16 hat 17 hat band 18 badge ---------- */
var TOR=[[0.90,0.156,0.104,0.112],[0.97,0.155,0.106,0.108],[1.05,0.146,0.102,0.098],[1.13,0.149,0.107,0.103],[1.22,0.162,0.118,0.114],[1.31,0.175,0.126,0.120],[1.38,0.177,0.120,0.118],[1.43,0.165,0.104,0.106],[1.47,0.136,0.084,0.092],[1.505,0.090,0.066,0.072],[1.54,0.056,0.055,0.056]];   // y, half width, front, back
function trunk(t,y,g){ var sn=Math.sin(t), cs=Math.cos(t), e=sup(cs,sn,0.45), w=look(TOR,y,1)+g, d=(cs>0?look(TOR,y,2):look(TOR,y,3))+g; var z=cs*d*e; if(cs<0)z+=0.010*gs(sn,0.22)*sst(1.0,1.2,y)*(1-sst(1.38,1.46,y)); else z+=0.007*(gs(sn-0.5,0.3)+gs(sn+0.5,0.3))*gs(y-1.345,0.06); return [sn*w*e,y,z-0.004]; }
var HEAD=[[1.601,0.022,0.066,0.004],[1.606,0.036,0.082,0.012],[1.622,0.049,0.091,0.034],[1.645,0.059,0.090,0.058],[1.670,0.066,0.089,0.078],[1.700,0.0705,0.090,0.090],[1.730,0.0735,0.0905,0.097],[1.760,0.0755,0.092,0.099],[1.790,0.074,0.088,0.096],[1.815,0.066,0.076,0.084],[1.838,0.047,0.052,0.060],[1.850,0.004,0.004,0.006]];
function skull(t,y,g){ var sn=Math.sin(t), cs=Math.cos(t), e=sup(cs,sn,0.25), w=look(HEAD,y,1)+g, d=(cs>0?look(HEAD,y,2):look(HEAD,y,3))+g; return [sn*w*e,y,cs*d*e+0.012]; }
function face(t,y){ var p=skull(t,y,0), x=p[0], ax=Math.abs(x), f=Math.max(0,Math.cos(t)), d=0, s; if(f>0){
   s=clamp((1.758-y)/0.056,0,1); d+=(0.004+0.019*Math.pow(s,1.25))*gs(ax,0.0085+0.004*s)*sst(1.687,1.698,y)*(1-sst(1.752,1.772,y));       // the nose
   d+=0.009*gs(ax-0.012,0.0075)*gs(y-1.7005,0.008); d-=0.013*gs(ax-0.031,0.0165)*gs(y-1.7415,0.0115); d+=0.0055*gs(ax-0.030,0.024)*gs(y-1.7615,0.0075)+0.003*gs(ax,0.02)*gs(y-1.763,0.01);   // wings, sockets, brow
   d+=0.0055*gs(ax-0.047,0.016)*gs(y-1.713,0.013); d-=0.0045*gs(ax-0.046,0.014)*gs(y-1.672,0.018); d+=0.0065*gs(ax,0.024)*gs(y-1.6705,0.0062)+0.0060*gs(ax,0.020)*gs(y-1.6575,0.0062)-0.0040*gs(ax,0.027)*gs(y-1.6640,0.0024); d-=0.0035*gs(ax,0.02)*gs(y-1.6465,0.005); d+=0.0075*gs(ax,0.019)*gs(y-1.628,0.013);   // cheek, lips, chin
   d*=Math.pow(f,0.35); } p[2]+=d; p[0]+=(x<0?-1:1)*0.004*gs(y-1.648,0.018)*gs(Math.abs(Math.cos(t))-0.35,0.35);
   var lip=gs(ax,0.0215)*gs(y-1.664,0.0095)*(f>0.6?1:0), line=gs(ax,0.022)*gs(y-1.664,0.0018)*(f>0.6?1:0), beard=(1-sst(1.682,1.712,y+0.35*Math.max(0,0.055-ax)*0.4))*sst(-0.45,0.1,Math.cos(t));
   p[3]=(1-0.45*line)*(1-0.16*gs(ax-0.031,0.018)*gs(y-1.742,0.012))*(1-0.15*(1-sst(1.603,1.622,y))); p[4]=lip>0.62?12:beard>0.5?13:0; return p; }
function bodyShape(hi){ var L=new Loft(), s, i, n1=hi?14:8, n2=hi?10:6;
  sheet(L,hi?36:18,hi?26:14,0,1,function(u,v){ var t=u*2*PI, y=mix(0.955,1.54,v), p=trunk(t,y,0); p[3]=0.93+0.07*sst(0.96,1.1,y); return p; },{loop:1});
  sheet(L,hi?30:16,8,6,2,function(u,v){ var t=u*2*PI, y=mix(0.845,1.0,v), p=trunk(t,Math.max(0.9,y),0.004), k=sst(0.835,0.93,y); p[1]=y; p[0]*=mix(0.62,1,k); p[2]*=mix(0.60,1,k); return p; },{loop:1});
  L.col([[1.47,0,-0.012,0.060,0.060,0.85],[1.52,0,-0.006,0.054,0.056,0.85],[1.57,0,0.004,0.051,0.055,0.92],[1.62,0,0.010,0.050,0.056,0.8],[1.66,0,0.008,0.045,0.05,0.8]],n1,1,0);
  // the head
  sheet(L,hi?56:24,hi?64:20,1,0,function(u,v){ var a=u*2-1, t=PI*(0.45*a+0.55*a*a*a), y=mix(1.601,1.850,v); return face(t,y); },{loop:0,cz:0.012});
  sheet(L,hi?30:14,hi?12:6,1,6,function(u,v){ var t=mix(1.36,2*PI-1.36,u), e=Math.min(u,1-u), low=mix(1.690,1.615,sst(0.06,0.32,e)), y=mix(low,1.815,v), p=skull(t,y,0.0015+0.0085*sst(0,0.05,e)*(0.35+0.65*sst(0,0.2,v))+0.0015*Math.sin(t*23+y*60)); p[3]=0.9+0.16*Math.sin(t*31); return p; },{cz:0.012});
  for(s=-1;s<=1;s+=2){ var lf=s>0, arm=lf?2:3, leg=lf?4:5, han=lf?7:8, boo=lf?10:11, ax=s*0.212, lx=s*0.088;
    if(hi){ L.pipe([[s*0.0305,1.7415,0.0700,0.004,0.004],[s*0.0305,1.7415,0.0735,0.0105,0.0095],[s*0.0305,1.7415,0.0800,0.0128,0.0112],[s*0.0305,1.7415,0.0855,0.0105,0.0092],[s*0.0305,1.7415,0.0880,0.0060,0.0055]],10,1,10,{t:[0,0,1]}); L.pipe([[s*0.0298,1.7412,0.0868,0.0052,0.0052],[s*0.0298,1.7412,0.0888,0.0046,0.0046]],8,1,11,{t:[0,0,1]});
      sheet(L,10,3,1,0,function(u,v){ var a=mix(-1,1,u), y=mix(1.7455,1.7565,v)-0.0055*a*a*(1-v), x=s*0.0305+a*0.0165; return [x,y,0.0905-0.007*a*a+0.003*v,0.86]; },{cz:0}); sheet(L,10,2,1,0,function(u,v){ var a=mix(-1,1,u); return [s*0.0305+a*0.0155,mix(1.7285,1.7362,v)+0.004*a*a*v,0.0885-0.007*a*a,0.90]; },{cz:0});   // eyelids
      L.pipe([[s*0.012,1.7615,0.1015,0.002,0.003],[s*0.022,1.7655,0.1010,0.004,0.0045],[s*0.036,1.7665,0.0955,0.004,0.0045],[s*0.050,1.7605,0.0835,0.002,0.0025]],6,1,6); }
    L.pipe(hi?[[s*0.0700,1.705,0.004,0.006,0.008],[s*0.0800,1.700,-0.001,0.006,0.010],[s*0.0860,1.720,-0.006,0.0055,0.016],[s*0.0890,1.742,-0.010,0.0045,0.017],[s*0.0830,1.757,-0.008,0.004,0.010]]:[[s*0.075,1.70,0,0.006,0.01],[s*0.086,1.75,-0.006,0.005,0.014]],6,1,0,{t:[0,1,0]});
    // sleeve: shoulder, upper arm, the loose cloth above the elbow, forearm, cuff
    L.col([[1.476,s*0.140,-0.004,0.020,0.030],[1.464,s*0.162,-0.004,0.040,0.047],[1.438,s*0.182,-0.002,0.0505,0.0575],[1.40,s*0.194,0,0.0530,0.0600],[1.34,s*0.202,0,0.0520,0.0580],[1.27,s*0.208,-0.002,0.0495,0.0545],[1.205,ax,-0.003,0.0490,0.0530],[1.17,ax,-0.002,0.0485,0.0515],[1.13,ax,0,0.0490,0.0510],[1.07,ax,0.002,0.0475,0.0500],[1.00,ax,0.002,0.0430,0.0460],[0.955,ax,0.002,0.0410,0.0440],[0.948,ax,0.002,0.0370,0.0400]],n1,arm,1);
    L.col([[0.952,ax,0.002,0.0375,0.0405,0.9],[0.948,ax,0.002,0.0405,0.0430,1.08],[0.918,ax,0.002,0.0385,0.0410,1.08],[0.913,ax,0.002,0.0330,0.0360,0.75]],n1,arm,1);
    L.col([[0.955,ax,0.002,0.024,0.029,0.8],[0.90,ax,0.002,0.0225,0.0290],[0.880,ax,0.002,0.0150,0.0220]],n2,arm,0);
    // hand, palm inward and thumb forward, the fingers curled as if round a grip
    L.col([[0.915,ax,0.002,0.0190,0.0250],[0.900,ax,0.002,0.0228,0.0298],[0.875,ax+s*0.001,0.002,0.0190,0.0370],[0.845,ax+s*0.002,0.001,0.0175,0.0415],[0.815,ax+s*0.002,0,0.0160,0.0415],[0.802,ax+s*0.001,0,0.0100,0.036]],n1,han,0,{sq:0.8});
    for(i=0;i<4;i++){ var fz=0.0305-i*0.0205, fl=[0.95,1.04,1,0.84][i], r=[0.0098,0.0102,0.0098,0.0086][i]; L.pipe([[ax+s*0.003,0.818,fz,r*0.95,r],[ax+s*0.004,0.796,fz,r*1.08,r],[ax-s*0.004,0.774,fz,r,r],[ax-s*0.020*fl,0.763,fz,r*0.98,r*0.98],[ax-s*0.036*fl,0.769,fz,r*0.95,r*0.95],[ax-s*0.043*fl,0.785,fz,r*0.88,r*0.88],[ax-s*0.041*fl,0.797,fz,r*0.45,r*0.45]],hi?7:4,(i?13:15)+(s>0?0:1),0,{side:'z'}); }
    L.pipe([[ax-s*0.002,0.882,0.026,0.012,0.013],[ax-s*0.010,0.858,0.044,0.0125,0.0125],[ax-s*0.020,0.836,0.053,0.0110,0.0110],[ax-s*0.032,0.815,0.052,0.0100,0.0100],[ax-s*0.040,0.803,0.047,0.0050,0.0050]],hi?8:5,han,0);
    // leg
    L.col([[0.985,s*0.070,-0.002,0.070,0.088],[0.93,s*0.082,-0.004,0.084,0.104],[0.87,lx,-0.004,0.0855,0.1040],[0.80,lx,0,0.0835,0.0980],[0.72,lx,0.004,0.0770,0.0900],[0.64,lx,0.005,0.0690,0.0800],[0.565,lx,0.006,0.0625,0.0710],[0.515,lx,0.008,0.0600,0.0680],[0.475,lx,0.006,0.0590,0.0660],[0.43,lx,0.000,0.0600,0.0660],[0.395,lx,-0.004,0.0630,0.0700],[0.37,lx,-0.006,0.0560,0.0640]],n1,leg,2);
    // boot: a tall shaft dipped at the sides, a high instep, a pointed toe and a stacked heel
    sheet(L,hi?20:10,hi?10:5,leg,4,function(u,v){ var t=u*2*PI, sn=Math.sin(t), cs=Math.cos(t), top=0.400+0.020*Math.abs(cs)-(1-Math.abs(cs))*0.018, y=mix(0.125,top,v), R=[[0.12,0.0400,0.0480,0.0],[0.17,0.0420,0.0480,-0.002],[0.24,0.0540,0.0620,-0.010],[0.31,0.0630,0.0710,-0.012],[0.37,0.0670,0.0740,-0.008],[0.43,0.0710,0.0790,-0.006]]; return [lx+sn*look(R,y,1),y,cs*look(R,y,2)+look(R,y,3),v>0.95?0.75:1]; },{loop:1,cz:0});
    L.pipe([[lx,0.070,-0.066,0.015,0.030],[lx,0.074,-0.056,0.032,0.050],[lx,0.082,-0.030,0.0400,0.0640],[lx,0.082,0.005,0.0405,0.0640],[lx+s*0.002,0.067,0.045,0.0410,0.0500],[lx+s*0.004,0.050,0.085,0.0430,0.0355],[lx+s*0.004,0.041,0.125,0.0410,0.0275],[lx+s*0.001,0.037,0.160,0.0300,0.0215],[lx-s*0.002,0.035,0.186,0.0160,0.0150],[lx-s*0.003,0.034,0.197,0.0050,0.0060]],n1,boo,4,{t:[0,0,1],sq:0.3});
    L.pipe([[lx,0.0125,-0.010,0.026,0.003],[lx,0.0125,0.030,0.034,0.005],[lx+s*0.004,0.0125,0.090,0.045,0.006],[lx+s*0.004,0.0125,0.130,0.0425,0.006],[lx,0.013,0.170,0.0270,0.006],[lx-s*0.003,0.014,0.203,0.0060,0.004]],8,boo,11,{t:[0,0,1]}); L.col([[0.034,lx,-0.036,0.034,0.033],[0.004,lx,-0.030,0.028,0.026]],n2,boo,11,{sq:0.6});
    if(hi){ L.pipe([[lx+0.041,0.078,0.01,0.0035,0.006],[lx+0.040,0.078,-0.045,0.0035,0.006],[lx,0.080,-0.078,0.004,0.006],[lx-0.040,0.078,-0.045,0.0035,0.006],[lx-0.041,0.078,0.01,0.0035,0.006]],5,boo,9,{t:null}); L.pipe([[lx,0.080,-0.078,0.004,0.004],[lx,0.076,-0.105,0.003,0.003]],5,boo,9); for(i=0;i<8;i++){ var a=i/8*2*PI; L.pipe([[lx,0.076,-0.112,0.002,0.004],[lx,0.076+Math.sin(a)*0.019,-0.112+Math.cos(a)*0.019,0.0012,0.0012]],3,boo,9); }
      L.pipe([[lx+0.0415,0.086,0.012,0.002,0.008],[lx+0.034,0.112,0.035,0.002,0.008],[lx,0.122,0.045,0.008,0.003],[lx-0.034,0.112,0.035,0.002,0.008],[lx-0.0415,0.086,0.012,0.002,0.008]],5,boo,5); }
  }
  // moustache
  L.pipe([[-0.036,1.6630,0.0830,0.002,0.003],[-0.026,1.6720,0.0960,0.005,0.0055],[-0.011,1.6795,0.1050,0.006,0.0065],[0,1.6795,0.1070,0.005,0.0055],[0.011,1.6795,0.1050,0.006,0.0065],[0.026,1.6720,0.0960,0.005,0.0055],[0.036,1.6630,0.0830,0.002,0.003]],hi?8:5,1,6,{side:'z'});
  // vest: open down the front, cut to points, with a rolled edge
  sheet(L,hi?44:22,hi?20:10,0,3,function(u,v){ var a0=mix(0.40,0.56,Math.pow(v,1.5)), t=mix(a0,2*PI-a0,u), e=Math.min(u,1-u), pt=gs(e-0.045,0.05), y=mix(0.975-0.050*pt,1.478,v), g=0.0125+0.004*gs(e,0.012), p=trunk(t,y,g); p[3]=(e<0.012?0.72:1)*(v<0.04?0.78:1); return p; });
  if(hi){ for(i=0;i<4;i++){ var by=1.03+i*0.085, q=trunk(0.42,by,0.016); L.pipe([[q[0],q[1],q[2]-0.003,0.006,0.006],[q[0],q[1],q[2]+0.003,0.005,0.005]],7,0,8,{t:[0,0,1]}); q=trunk(0.0,by+0.02,0.001); L.pipe([[q[0],q[1],q[2]-0.002,0.005,0.005],[q[0],q[1],q[2]+0.002,0.004,0.004]],6,0,10,{t:[0,0,1]}); }
    var ch=[]; for(i=0;i<=8;i++){ var u1=i/8, qq=trunk(mix(0.44,0.98,u1),1.115-0.030*Math.sin(u1*PI),0.019); ch.push([qq[0],qq[1],qq[2],0.0022,0.0022]); } L.pipe(ch,4,0,8); }
  // neckerchief: a roll round the neck, a fold hanging on the chest, and the knot behind
  sheet(L,hi?28:14,7,9,7,function(u,v){ var t=u*2*PI, a=v*2*PI*0.92, r=0.0165+0.003*Math.sin(t*5)+0.002*Math.sin(t*11), cs=Math.cos(t), sn=Math.sin(t); return [sn*(0.060+Math.cos(a)*r),1.532-0.022*cs+Math.sin(a)*r*1.35,cs*(0.062+Math.cos(a)*r)-0.002,0.86+0.14*Math.sin(t*9)]; },{loop:1});
  sheet(L,12,8,9,7,function(u,v){ var a=mix(-1,1,u), w=0.082*(1-v)+0.004, y=1.528-0.150*v-0.018*a*a*(1-v), q=trunk(Math.asin(clamp(a*w/0.17,-0.9,0.9)),Math.min(1.50,y),0.012); return [a*w,y,Math.max(q[2],0.075*(1-v))+0.006*Math.cos(a*7)*(1-v*0.6),0.9+0.12*Math.cos(a*7)]; });
  L.pipe([[0,1.548,-0.082,0.014,0.012],[0,1.535,-0.092,0.015,0.012],[0,1.522,-0.082,0.012,0.010]],7,9,7); for(s=-1;s<=1;s+=2)L.pipe([[s*0.004,1.536,-0.090,0.006,0.004],[s*0.022,1.505,-0.108,0.015,0.004],[s*0.034,1.470,-0.120,0.006,0.003]],5,9,7);
  // trouser belt line, then the gunbelt slung low on the right, cartridges round the back
  function belt(t){ return 0.940+0.022*Math.sin(t)+0.004*Math.cos(t); }
  sheet(L,hi?40:20,5,6,5,function(u,v){ var t=u*2*PI, k=v*2-1, p=trunk(t,0.95,0.016+0.004*(1-k*k)); p[1]=belt(t)+k*0.0235; p[3]=Math.abs(k)>0.8?0.7:1; return p; },{loop:1});
  if(hi){ for(i=0;i<22;i++){ var t2=PI*0.62+i/21*PI*0.86, pb=trunk(t2,0.95,0.026); L.pipe([[pb[0],belt(t2)-0.018,pb[2],0.0050,0.0050],[pb[0],belt(t2)+0.012,pb[2],0.0050,0.0050],[pb[0],belt(t2)+0.017,pb[2],0.0036,0.0036]],5,6,8); } }
  var bz=trunk(0,0.95,0.021)[2]; L.pipe([[0,belt(0),bz-0.002,0.029,0.024],[0,belt(0),bz+0.005,0.028,0.023]],hi?14:8,6,8,{t:[0,0,1],sq:2}); L.pipe([[0,belt(0),bz+0.004,0.017,0.012],[0,belt(0),bz+0.007,0.016,0.011]],hi?14:8,6,5,{t:[0,0,1],sq:2});
  return L; }
// a holster on its belt loop, deep enough for a real gun: s is -1 for his right hip, 1 for his left
function holster(s){ var L=new Loft(), n=hi?14:8; L.col([[0.985,s*0.186,-0.004,0.008,0.030,0.85],[0.955,s*0.190,-0.004,0.012,0.036,0.9],[0.945,s*0.200,-0.002,0.0275,0.041],[0.915,s*0.203,-0.001,0.0290,0.043],[0.86,s*0.203,0.002,0.0275,0.038],[0.79,s*0.200,0.007,0.0230,0.030],[0.715,s*0.197,0.013,0.0185,0.023],[0.672,s*0.195,0.016,0.0155,0.018],[0.664,s*0.195,0.016,0.006,0.008]],n,6,5);
  L.col([[0.952,s*0.200,-0.002,0.0290,0.0425,0.72],[0.938,s*0.202,-0.002,0.0305,0.0440,0.72]],n,6,5); L.col([[0.842,s*0.203,0.003,0.0300,0.0395,0.78],[0.822,s*0.202,0.004,0.0290,0.0385,0.78]],n,6,5); return L; }
function hipGun(){ var L=new Loft(); L.pipe([[-0.199,0.895,0.000,0.012,0.020],[-0.199,0.935,-0.004,0.013,0.020],[-0.200,0.955,-0.012,0.011,0.014]],8,6,9); L.pipe([[-0.200,0.945,-0.012,0.010,0.014],[-0.201,0.968,-0.034,0.012,0.015],[-0.202,0.976,-0.066,0.013,0.017],[-0.202,0.968,-0.092,0.013,0.018],[-0.202,0.964,-0.098,0.006,0.010]],8,6,14); return L; }
function ponchoShape(hi){ var L=new Loft(); sheet(L,hi?64:28,hi?24:12,12,15,function(u,v){ var t=u*2*PI, sn=Math.sin(t), cs=Math.cos(t), side=Math.pow(Math.abs(sn),1.6), R=[[0,0.066,0.066],[0.10,0.105,0.082],[0.22,0.190,0.112],[0.32,0.250,0.142],[0.45,0.276,0.158],[0.7,0.292,0.170],[1,0.300,0.180]], y=1.542-0.02*Math.min(1,v*8)-(0.60-0.17*side)*Math.pow(v,1.12)-(1-side)*0*v, e=sup(cs,sn,0.35), f=0.010*sst(0.3,1,v)*Math.sin(t*9+Math.sin(t*2)*1.5); return [sn*(look(R,v,1)+f)*e,y,cs*(look(R,v,2)+f)*e-0.004,0.90+0.13*Math.sin(t*9+Math.sin(t*2)*1.5)*sst(0.3,1,v)]; },{loop:1}); return L; }

/* ---------- hats, one for each on the rack ---------- */
var HB=1.774, HZ=0.012;
function brim(L,rx,rz,curl,dip,q){ q=q||{}; sheet(L,48,7,1,16,function(u,v){ var t=u*2*PI, sn=Math.sin(t), cs=Math.cos(t), top=v>0.5?1:0, k=top?1-(v-0.571)/0.429:v/0.428, r=mix(0,1,clamp(k,0,1)), x=sn*mix(0.074,rx,r), z=cs*mix(0.094,rz,r), h=curl*Math.pow(Math.abs(sn),2.6)*r*r-dip*cs*cs*r*r+(q.roll||0)*Math.pow(r,4); return [x,HB+h+(top?0.0075:0),z+HZ,top?1:0.72]; },{loop:1,up:1}); }
function crown(L,R,q){ q=q||{}; sheet(L,40,18,1,16,function(u,v){ var t=u*2*PI, sn=Math.sin(t), cs=Math.cos(t), n=R.length-1, i=Math.min(n-1,Math.floor(v*n)), f=v*n-i, a=R[i], b=R[i+1], y=mix(a[0],b[0],f), w=mix(a[1],b[1],f), x=sn*w*0.0815, z=cs*w*0.1045, hi=sst(0.3,1,(y)/R[n-1][0]); if(q.crease){ y-=q.crease*gs(x,0.020)*sst(0.45,0.95,y/q.h); y+=q.crease*0.10*cs*hi; } if(q.pinch){ var k=gs(Math.abs(x)-0.052,0.020)*gs(z-0.066,0.034)*hi; x*=1-0.34*k*q.pinch; z-=0.012*k*q.pinch; } return [x,HB+0.004+y,z+HZ]; },{loop:1,cz:HZ}); }
function band(L,h){ sheet(L,40,3,1,17,function(u,v){ var t=u*2*PI, g=v>0.1&&v<0.9?0.0035:0; return [Math.sin(t)*(0.0815+g),HB+0.006+v*h,Math.cos(t)*(0.1045+g)+HZ]; },{loop:1,cz:HZ}); }
var FELT=[[0,1],[0.02,1],[0.045,0.985],[0.07,0.95],[0.092,0.89],[0.106,0.80],[0.113,0.64],[0.115,0.42],[0.115,0.02]];
function tall(k){ return FELT.map(function(r){ return [r[0]*k,r[1]]; }); }
function hatShape(i,d){ var L=new Loft(), k;
  if(i===3){ brim(L,0.315,0.325,0.030,-0.004,{roll:0.052}); crown(L,[[0,1],[0.03,0.97],[0.07,0.86],[0.11,0.70],[0.145,0.52],[0.165,0.36],[0.174,0.2],[0.177,0.02]]); band(L,0.026); }
  else if(i===4){ brim(L,0.128,0.156,0.024,0.004,{roll:0.010}); crown(L,[[0,1],[0.03,1.01],[0.06,0.98],[0.085,0.89],[0.104,0.73],[0.116,0.50],[0.121,0.25],[0.123,0.02]]); band(L,0.024); }
  else if(i===5){ brim(L,0.138,0.162,0.026,0.006); crown(L,[[0,1],[0.05,0.985],[0.10,0.985],[0.15,1.02],[0.178,1.06],[0.181,1.03],[0.181,0.6],[0.181,0.02]]); band(L,0.036); }
  else if(i===6){ sheet(L,20,3,1,11,function(u,v){ var t=mix(-1.05,1.05,u); return [Math.sin(t)*mix(0.080,0.098,v),HB+0.004-0.022*v*Math.cos(t),Math.cos(t)*mix(0.100,0.160,v)+HZ]; },{up:1}); sheet(L,36,12,1,16,function(u,v){ var t=u*2*PI, c=Math.cos(t), w=v<0.6?mix(1,0.94,v/0.6):mix(0.94,0.02,(v-0.6)/0.4), y=Math.min(v/0.6,1)*0.088; return [Math.sin(t)*w*0.0815,HB+y*(1-0.24*c),c*w*0.1045+HZ+0.020*(y/0.088)]; },{loop:1,cz:HZ}); band(L,0.020); L.pipe([[0,HB+0.048,0.122,0.022,0.014],[0,HB+0.048,0.127,0.020,0.012]],10,1,18,{t:[0,0,1]}); }
  else if(i===9){ brim(L,0.222,0.232,0.004,0.002); crown(L,[[0,1],[0.03,0.985],[0.06,0.97],[0.088,0.955],[0.099,0.91],[0.102,0.80],[0.102,0.5],[0.102,0.02]]); band(L,0.022); }
  else { var B={0:[0.188,0.200,0.050,0.014,1],1:[0.196,0.208,0.058,0.012,1.14],2:[0.182,0.198,0.062,0.012,1],7:[0.204,0.215,0.066,0.014,1.40],8:[0.186,0.198,-0.020,0.030,0.92]}[i]||[0.19,0.2,0.05,0.012,1]; brim(L,B[0],B[1],B[2],B[3]); crown(L,tall(B[4]),{crease:0.026,h:0.115*B[4],pinch:1}); band(L,0.022);
    if(d.hole){ L.pipe([[0.030,HB+0.062,0.105,0.0065,0.0065],[0.030,HB+0.062,0.1135,0.006,0.006]],7,1,11,{t:[0,0,1]}); L.pipe([[-0.024,HB+0.070,-0.080,0.0065,0.0065],[-0.024,HB+0.070,-0.0905,0.006,0.006]],7,1,11,{t:[0,0,1]}); } }
  return L; }

/* ---------- the skin ---------- */
var KIND=[0,1,7,2,3,3,5,1,4,4,6,6,0,0,3,8,2,2,4];   // 0 skin 1 cotton 2 felt and wool 3 leather 4 metal 5 hair 6 plain 7 heavy trousers 8 poncho weave
function geoOf(L,pal){ var n=L.k, P=new Float32Array(n*3), N=new Float32Array(n*3), C=new Float32Array(n*3), B=new Float32Array(n*4), i, g=new THREE.BufferGeometry(); for(i=0;i<n;i++){ var x=L.P[i*3], y=L.P[i*3+1], z=L.P[i*3+2], sl=L.A[i*4+1], sh=L.A[i*4+2], nk=L.A[i*4]===1?sst(1.49,1.60,y):0, c=pal[sl]||pal[0], b=bind(L.A[i*4],x,y,z), l=Math.hypot(L.N[i*3],L.N[i*3+1],L.N[i*3+2])||1; if(nk){ x*=1+0.06*nk; z+=(z-0.012)*0.06*nk; y+=((y-1.62)*0.06-0.026)*nk; } P[i*3]=x*K; P[i*3+1]=y*K; P[i*3+2]=z*K; N[i*3]=L.N[i*3]/l; N[i*3+1]=L.N[i*3+1]/l; N[i*3+2]=L.N[i*3+2]/l; C[i*3]=c[0]*sh; C[i*3+1]=c[1]*sh; C[i*3+2]=c[2]*sh; B[i*4]=b[0]; B[i*4+1]=b[1]; B[i*4+2]=b[2]; B[i*4+3]=KIND[sl]; }
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(N,3)); g.setAttribute('aC',new THREE.BufferAttribute(C,3)); g.setAttribute('aB',new THREE.BufferAttribute(B,4)); g.setIndex(L.I); return g; }
var BVS='attribute vec3 aC; attribute vec4 aB; uniform mat4 uB[23]; mat4 bn(){ return uB[int(aB.x+.5)]*(1.-aB.z)+uB[int(aB.y+.5)]*aB.z; }',
 HVS=LIB+'\n'+BVS+'\nvarying vec3 vW,vN,vC,vL; varying float vK; void main(){ mat4 b=bn(); vec4 w=modelMatrix*(b*vec4(position,1.)); vW=w.xyz; vN=mat3(modelMatrix)*(mat3(b)*normal); vC=aC; vL=position; vK=aB.w; gl_Position=projectionMatrix*viewMatrix*w; }',
 HFS=[LIB,SHLIB,'varying vec3 vW,vN,vC,vL; varying float vK;',
 'float hgt(float k){ vec2 a=vec2(vL.x+vL.z*.7,vL.y),b=vec2(vL.z-vL.x*.6,vL.y); if(k<.5)return texture2D(uNoi,a*3.1).g*.0012; if(k<1.5)return texture2D(uNoi,vec2(a.x*.9,a.y*1.5)+.2).r*.017+texture2D(uNoi,b*vec2(1.5,2.6)).r*.009; if(k<2.5)return texture2D(uNoi,a*1.1).r*.006; if(k<3.5)return texture2D(uNoi,a*2.2).g*.0045+texture2D(uNoi,b*.9).r*.006; if(k<4.5)return 0.; if(k<5.5)return texture2D(uNoi,vec2(a.x*9.,a.y*.9)).g*.004; if(k<6.5)return 0.; if(k<7.5)return texture2D(uNoi,vec2(a.x*.8,a.y*1.7)+.6).r*.020+texture2D(uNoi,b*vec2(1.2,3.1)).r*.010; return texture2D(uNoi,vec2(atan(vL.x,vL.z)*.3,vL.y*.35)).r*.022; }',
 'void main(){ vec3 off=vW-cameraPosition; float dist=length(off); vec3 V=-off/dist,N=normalize(vN); if(!gl_FrontFacing)N=-N; vec3 G=N,c=vC; float k=floor(vK+.5),nr=1.-smoothstep(6.,26.,dist);',
 ' if(nr>.0){ float h=hgt(k)*nr; vec3 sx=dFdx(vW),sy=dFdy(vW),r1=cross(sy,N),r2=cross(N,sx); float dt=dot(sx,r1); vec3 gd=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2); vec3 M=abs(dt)*N-gd; if(abs(dt)>1e-12)N=normalize(mix(N,normalize(M),.85)); }',
 ' vec2 q=vec2(vL.x+vL.z*.7,vL.y); float n1=texture2D(uNoi,q*1.7).r,n2=texture2D(uNoi,q*7.).g,sp=0.,pw=30.;',
 ' if(k<.5){ c*=.93+.14*n1; c.r*=1.02+.05*n2; sp=.10; pw=18.; } else if(k<1.5)c*=.80+.26*n1+.14*n2; else if(k<2.5)c*=.82+.36*n1*n2+.12*n2; else if(k<3.5){ c*=.62+.52*n1+.24*n2; sp=.34; pw=26.; } else if(k<4.5){ sp=1.1; pw=60.; } else if(k<5.5){ c*=.66+.7*texture2D(uNoi,vec2(q.x*14.,q.y*1.1)).g; sp=.12; } else if(k<6.5){ sp=.35; pw=90.; } else if(k<7.5)c*=.74+.34*n1+.16*n2;',
 ' else if(k>7.5){ float a=atan(vL.x,vL.z)*10.,y=vL.y*30.; float s=fract(y*.28); vec3 cr=vec3(.68,.62,.45); float b=smoothstep(.0,.04,s)*smoothstep(.16,.12,s); float dm=step(abs(fract(a*.5)-.5)*1.3+abs(s-.52)*2.6,.40); c=mix(c,cr*min(1.2,length(vC)/.36),max(b,dm)*.86); c*=.80+.30*n2; }',
 ' float sh=sunShadow(vW,G)*cloudShade(vW),nl=dot(N,uSunD); vec3 l=mix(uGnd,uSky,N.y*.5+.5)*(.86+.14*N.y)+uSunC*sh*clamp(nl*.88+.09,0.,1.)+ptLight(vW,N); vec3 col=c*l; if(sp>0.){ vec3 H=normalize(uSunD+V); col+=uSunC*sh*sp*pow(max(dot(N,H),0.),pw)*(k>3.5&&k<4.5?c*1.6:vec3(.5)); if(k>3.5&&k<4.5)col+=c*dgSky(reflect(-V,N))*.30; }',
 ' float rim=pow(1.-max(dot(N,V),0.),3.); col+=uSunC*sh*rim*max(dot(-V,uSunD),0.)*.32*(c+.10); gl_FragColor=vec4(dgFog(col,off),1.); }'].join('\n'),
 DVS=BVS+'\nvoid main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*(bn()*vec4(position,1.)); }', DFS='#include <packing>\nvoid main(){ gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }';

/* ---------- one whole person ---------- */
var hi=true, shapes={};   // one figure is cheap, so he keeps his face on every graphics level
V.hero=function(q){ var g=new THREE.Group(), p={}, all=[], uB={value:BN.map(function(){ return new THREE.Matrix4(); })}, i;
  var pal=[q.skin,q.shirt,q.pants,q.vest,q.boot||0x6a4026,q.belt||0x74482a,q.hair||0x3a2616,q.scarf||0x9a2a20,0xc9a040,0x9a9ea4,0xe6e0d4,0x1c1512,q.lip||0xb87460,q.stub||0xc29674,0x6a3a1c,0x56603a,0x3a2a1a,0x2a1a12,0xc9a040].map(rgb);
  BN.forEach(function(nm,k){ var b=BP[k], w=b[3]<0?[0,0,0]:BP[b[3]], j=new THREE.Object3D(); j.position.set((b[0]-w[0])*K,(b[1]-w[1])*K,(b[2]-w[2])*K); j.rotation.order='YXZ'; (b[3]<0?g:p[BN[b[3]]]).add(j); p[nm]=j; j.userData.rest=j.position.clone(); all.push(j); });
  var mt=S.shader({uB:uB},HVS,HFS,{side:THREE.DoubleSide}), dm=S.shader({uB:uB},DVS,DFS,{side:THREE.DoubleSide});
  function mesh(L,pl){ var m=new THREE.Mesh(geoOf(L,pl||pal),mt); m.customDepthMaterial=dm; m.castShadow=true; m.frustumCulled=false; m.userData.kit=1; m.raycast=function(){}; g.add(m); return m; }
  function shape(nm,f){ return shapes[nm]||(shapes[nm]=f()); }
  p.skin=mesh(shape('body',function(){ return bodyShape(hi); })); p.hipGun=mesh(shape('hip',hipGun)); p.hipGun.visible=!q.unarmed; p.holR=mesh(shape('holR',function(){ return holster(-1); })); p.holL=mesh(shape('holL',function(){ return holster(1); })); p.holL.visible=false; p.poncho=mesh(shape('poncho',function(){ return ponchoShape(hi); })); p.poncho.visible=false;
  p.hats=o.HATS.map(function(d,k){ var pl=pal.slice(); pl[16]=rgb(d.c).map(function(v){ return Math.min(0.9,v*1.35+0.012); }); pl[17]=rgb(d.band); if(d.badge)pl[18]=rgb(d.badge); var m=mesh(shape('hat'+k,function(){ return hatShape(k,d); }),pl); m.visible=k===0; return m; });
  // where a gun sits: in the fist, barrel out along the arm, hammer on the thumb side
  p.gripR=new THREE.Group(); p.gripL=new THREE.Group(); [[p.gripR,'hanR',1],[p.gripL,'hanL',-1]].forEach(function(a){ a[0].position.set(a[2]*0.024*K,-0.112*K,0); a[0].rotation.set(PI/2,PI,0); p[a[1]].add(a[0]); });
  var T=BP.map(function(b){ return new THREE.Matrix4().makeTranslation(-b[0]*K,-b[1]*K,-b[2]*K); }), W=BP.map(function(){ return new THREE.Matrix4(); });
  g.userData.p=p; g.userData.live=1; g.userData.pose=function(){ for(var k=0;k<all.length;k++){ var j=all[k]; j.updateMatrix(); if(BP[k][3]<0)W[k].copy(j.matrix); else W[k].multiplyMatrices(W[BP[k][3]],j.matrix); uB.value[k].multiplyMatrices(W[k],T[k]); } }; g.userData.free=function(){ g.traverse(function(m){ if(m.isMesh&&m.geometry)m.geometry.dispose(); }); };
  if(q.rot)g.rotation.y=q.rot; V.stand(p); g.userData.pose(); o.scene.add(g); return g; };

/* ---------- posing ---------- */
V.stand=function(p){ BN.forEach(function(nm){ p[nm].rotation.set(0,0,0); }); p.armL.rotation.set(0.04,0,0.10); p.armR.rotation.set(0.04,0,-0.10); p.elbL.rotation.x=p.elbR.rotation.x=-0.28; p.legL.rotation.z=0.045; p.legR.rotation.z=-0.045; p.ankL.rotation.z=-0.045; p.ankR.rotation.z=0.045; p.hips.position.copy(p.hips.userData.rest); };
// how a leg really moves, in degrees through one stride, heel strike to heel strike: hip forward, knee bent, toe up
// (the usual figures from watching people on level ground. The walk is trued up, by a few degrees here and there, until a boot that is down stays put to within a few millimetres)
var DEG=PI/180, NS=96;
function curve(pts){ var n=pts.length, out=new Float32Array(NS+1), i, j=0; for(i=0;i<=NS;i++){ var u=i/NS*100%100; j=0; while(j<n-1&&pts[j+1][0]<=u)j++;
    var a=pts[(j+n-1)%n], b=pts[j], c=pts[(j+1)%n], d=pts[(j+2)%n], at=a[0]-(j===0?100:0), bt=b[0], ct=c[0]+(j+1>=n?100:0), dt=d[0]+(j+2>=n?100:0), h=ct-bt, t=(u-bt)/h, m0=(c[1]-a[1])/(ct-at)*h, m1=(d[1]-b[1])/(dt-bt)*h, t2=t*t, t3=t2*t;
    out[i]=((2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*m0+(3*t2-2*t3)*c[1]+(t3-t2)*m1)*DEG; } return out; }
var GAIT={hip:[curve([[0,21.7],[6,22.2],[12,19.7],[20,10.6],[30,-1.7],[40,-13.4],[50,-19],[55,-19.2],[60,-15.3],[66,-2.5],[74,13.6],[82,23.6],[90,25.5],[96,23.8]]),curve([[0,38],[10,33],[20,20],[30,5],[38,-7],[46,-9],[56,5],[66,27],[76,45],[86,50],[94,44]])],
  knee:[curve([[0,2.7],[6,11.4],[13,18.1],[20,15.6],[30,10],[40,5.7],[46,8],[54,15.1],[60,23.7],[66,46.6],[72,58.9],[80,50.3],[88,24],[95,6.2]]),curve([[0,17],[10,36],[17,41],[27,32],[36,20],[44,30],[54,66],[66,98],[78,84],[88,46],[95,22]])],
  ank:[curve([[0,1.9],[6,-6],[12,-1.4],[20,3.8],[30,6.8],[40,10.3],[47,9.3],[54,-2.7],[60,-23.3],[66,-15.9],[74,-5],[82,2],[92,0.9]]),curve([[0,5],[10,15],[18,21],[28,8],[38,-19],[47,-16],[60,-5],[78,4],[92,6]])]};
function gaitAt(c,u,run){ u=(u-Math.floor(u))*NS; var i=u|0, f=u-i, a=c[0], b=c[1], w=a[i]+(a[i+1]-a[i])*f; return run>0?w+(b[i]+(b[i+1]-b[i])*f-w)*run:w; }
function depth(h,k,a){ var f=h+k+a, s=Math.sin(f); return 0.43*Math.cos(h)+0.395*Math.cos(h+k)+0.08*Math.cos(f)+Math.max(-0.055*s,0.125*s); }      // how far the lowest bit of the boot hangs below the hip
// how fast the legs go round (radians a second) for a given speed: longer steps before quicker ones, as people do
V.cadence=function(sp,run){ var S=V.strideLen(sp); return (S>0.05?2*PI*Math.min(sp,3.4)/S:0)*(1-run)+(8.4+0.4*sp)*run; };
// how long one full stride (two steps) is, in metres; WALK is the one the curves above were trued to, at an easy 1.5 m/s
var WALK=1.44*K; V.strideLen=function(sp){ return WALK*Math.min(1.24,Math.sqrt(Math.max(0,sp)/1.5)); };
V.amp=function(sp){ return V.strideLen(sp)/WALK; };
// one stride. ph 0 is the left heel coming down, PI the right; amp 1 is a full walking step
V.stride=function(p,ph,amp,run){ run=+run||0; var low=[0,0], u=ph/(2*PI), LG=[[p.legL,p.kneL,p.ankL,0],[p.legR,p.kneR,p.ankR,0.5]], lo=0, wk=1-run, q=clamp(amp,0,1.24);
  LG.forEach(function(L,i){ var v=u+L[3], h=0, k=0, a=0; if(run>0.004){ h=-gaitAt(GAIT.hip,v,1); k=gaitAt(GAIT.knee,v,1); a=-gaitAt(GAIT.ank,v,1); low[i]=depth(h,k,a); } var m=q*wk;
    L[0].rotation.x=h*run-gaitAt(GAIT.hip,v,0)*m; L[1].rotation.x=k*run+gaitAt(GAIT.knee,v,0)*m; L[2].rotation.x=a*run-gaitAt(GAIT.ank,v,0)*m; });
  if(run>0.004){ var d=low[0]-low[1], fly=0.835+0.045*Math.cos(2*(ph-0.30*PI)+PI), e; lo=(low[0]+low[1]+Math.sqrt(d*d+0.0009))/2; e=lo-fly; lo=(lo+fly+Math.sqrt(e*e+0.0006))/2-0.918; }
  // walking, the hips ride up over the standing leg and down between steps
  p.hips.position.y=p.hips.userData.rest.y+(q*q*(-0.0163-0.0193*Math.cos(2*ph-0.406))*wk-0.004*q*wk+lo*run)*K;
  var c=Math.cos(ph)*q, mid=Math.cos(ph-0.62*PI)*q, early=Math.cos(ph-0.42*PI)*q, c2=Math.cos(2*ph-0.3)*q, list=early*(0.055-0.015*run), side=mid*(0.020-0.008*run), yaw=-c*(0.075+0.05*run), tw=c*(0.105+0.14*run), lean=mix(0.04*q,0.195,run), nod=c2*0.008, out=0.07*wk;
  p.hips.position.x=p.hips.userData.rest.x+side; p.hips.rotation.set(0,yaw,list);
  p.legL.rotation.z=0.030-list-side/0.86; p.legR.rotation.z=-0.030-list-side/0.86; p.legL.rotation.y=out-yaw*0.8; p.legR.rotation.y=-out-yaw*0.8; p.ankL.rotation.z=-0.030; p.ankR.rotation.z=0.030;
  p.body.rotation.set(lean+nod,tw,-list*1.15); p.head.rotation.set(-lean*0.85-nod,-(yaw+tw)*0.92,list*0.12);      // the shoulders turn against the hips and the head stays level
  // the arms hang and swing with the opposite leg; the elbow closes a little as the hand comes forward
  [[p.armL,p.elbL,p.hanL,1],[p.armR,p.elbR,p.hanR,-1]].forEach(function(a){ var w=a[3]*Math.cos(ph-0.22-0.2*run), v=a[3]*Math.cos(ph-0.55-0.4*run); a[0].rotation.set(0.05+q*(w*(0.29+0.31*run)+0.03),0,a[3]*(0.085+0.05*run)); a[1].rotation.x=-0.24-q*(0.04+1.18*run)-q*(0.5-0.5*v)*(0.26+0.10*run); a[2].rotation.x=-0.05+q*v*0.07*wk; }); };
// stood easy: the weight on one hip, the other knee slack, one hand never far from the gun
V.slouch=function(p,w){ if(w<=0)return; var l=0.055*w, x=0.024*w; p.hips.position.x+=x; p.hips.position.y-=0.006*w; p.hips.rotation.z+=l; p.hips.rotation.y+=0.10*w; p.legL.rotation.z+=-l-x/0.86; p.legR.rotation.z+=-l-x/0.86-0.05*w; p.legL.rotation.y-=0.02*w; p.legR.rotation.y-=0.24*w; p.legR.rotation.x-=0.20*w; p.kneR.rotation.x+=0.30*w; p.ankR.rotation.x-=0.10*w; p.ankR.rotation.z+=0.05*w; p.legL.rotation.x-=0.035*w; p.kneL.rotation.x+=0.07*w; p.ankL.rotation.x-=0.035*w;
  p.body.rotation.z-=l*1.35; p.body.rotation.y-=0.06*w; p.body.rotation.x-=0.045*w; p.head.rotation.z+=0.035*w; p.head.rotation.x+=0.055*w; p.armR.rotation.z-=0.10*w; p.elbR.rotation.x-=0.22*w; p.armR.rotation.x+=0.10*w; p.armL.rotation.z+=0.03*w; };
// older code only turns hips and shoulders: this gives such a figure its knees and elbows
V.limber=function(p,sat){ [['leg','kne','ank'],].forEach(function(a){ ['L','R'].forEach(function(s){ var h=p[a[0]+s].rotation.x, k=h<-0.95?-h:Math.max(0,h)*0.95+Math.abs(h)*0.25; p[a[1]+s].rotation.x=k; p[a[2]+s].rotation.x=sat?-0.1:clamp(-(h+k)*0.6,-0.6,0.6); p['elb'+s].rotation.x=-0.3-Math.max(0,-p['arm'+s].rotation.x)*0.6; }); }); };
var a1=new V3(), a2=new V3(), a3=new V3(), b1=new V3(), b2=new V3(), b3=new V3(), mA=new THREE.Matrix4(), mB=new THREE.Matrix4(), qa=new THREE.Quaternion(), qb=new THREE.Quaternion(), tv=new V3(), mm=new THREE.Matrix4();
function figMat(p,b,out){ var L=[], j=b; out.identity(); while(j&&j!==p.hips.parent){ j.updateMatrix(); L.push(j); j=j.parent; } while(L.length)out.multiply(L.pop().matrix); return out; }
// put a wrist at a point given in the figure's own space, elbow dropped down and out, then turn the hand to face where it should
V.reach=function(p,s,x,y,z,hand){ var arm=p['arm'+s], elb=p['elb'+s], han=p['han'+s], sg=s==='L'?1:-1, l1=0.2614*K, l2=L2*K, off=0.027*sg*K; mm.copy(figMat(p,p.body,mm)).invert(); tv.set(x,y,z).applyMatrix4(mm).sub(arm.position); var d=clamp(tv.length(),0.12,(l1+l2)*0.995), ce=clamp((d*d-l1*l1-l2*l2)/(2*l1*l2),-1,1), e=Math.max(0.04,Math.acos(ce)); b1.copy(tv).normalize();
  a1.set(off,-0.26*K-l2*Math.cos(e),l2*Math.sin(e)).normalize(); a2.set(0,0,-1).addScaledVector(a1,a1.z).normalize(); a3.crossVectors(a1,a2);
  tv.set(sg*0.45,-1,-0.25); b2.copy(tv).addScaledVector(b1,-tv.dot(b1)).normalize(); b3.crossVectors(b1,b2); mA.makeBasis(a1,a2,a3).transpose(); mB.makeBasis(b1,b2,b3).multiply(mA); arm.quaternion.setFromRotationMatrix(mB); elb.rotation.set(-e,0,0);
  if(hand){ figMat(p,elb,mm); qa.setFromRotationMatrix(mm).invert(); han.quaternion.copy(qa.multiply(hand)); } else han.rotation.set(0,0,0); };
// the way a hand must be turned for its gun to point along (yaw, pitch), rolled a little if asked
V.aimed=function(yaw,pitch,roll,out){ var e=new THREE.Euler(-PI/2-pitch,yaw,roll||0,'YXZ'); return (out||new THREE.Quaternion()).setFromEuler(e); };
// let go of what the hand holds: the last three fingers, and the trigger finger, from curled (0) to straight (1)
V.open=function(p,s,f,ix){ var sg=s==='L'?1:-1; p['fin'+s].rotation.z=sg*0.14*f; p['fit'+s].rotation.z=sg*1.30*f; p['idx'+s].rotation.z=sg*0.05*ix; p['idt'+s].rotation.z=sg*1.50*ix; };
V.mat=figMat;
V.K=K; return V; };
})(typeof window!=='undefined'?window:this);
