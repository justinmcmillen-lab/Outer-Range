/* shades.js — the Hollow Riders. Four dusters with nobody in them, on black horses, some nights out on the open range.
   They hunt by sound: a shot, a gallop, boots running. Stand still on foot and they may go by. They will not come in to a fire or into a town, and daylight unpicks them. */
(function(root){
'use strict';
root.DGShades=function(W,o){
var THREE=W.THREE, scene=W.scene, K=W.KIT, S=W.SCN, G=root.DGLand.geo, P=W.P, clamp=G.clamp, mix=G.mix, groundH=G.groundH, PI=Math.PI, R=Math.random, RIDER=o.RIDER, tone=W.tone, noise=W.noise, toast=W.toast, V={};
function rnd(a,b){ return a+R()*(b-a); } function wrap(a){ return ((a+PI)%(PI*2)+PI*2)%(PI*2)-PI; } function ease(u){ return u*u*(3-2*u); }
var N=S.Q.simple?3:4, L=[], A={on:false,t:0,wait:0,night:-1,st:'',x:0,z:0,lost:0,turn:2,cold:0,chill:0,seen:0,dread:0,told:false,left:0,hum:0,beat:0};
var EYE=new THREE.MeshBasicMaterial({color:0x9fe8ff,fog:false}), STEEL=new THREE.MeshBasicMaterial({color:0x8fb8cc}), HOT=new THREE.MeshBasicMaterial({color:0xff5a22,fog:false});
var glowT=(function(){ var c=document.createElement('canvas'), x, g; c.width=c.height=32; x=c.getContext('2d'); g=x.createRadialGradient(16,16,0,16,16,16); g.addColorStop(0,'rgba(255,255,255,.9)'); g.addColorStop(0.3,'rgba(255,255,255,.35)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,32,32); return new THREE.CanvasTexture(c); })();
function glow(par,x,y,z,s,c){ var m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); m.position.set(x,y,z); m.scale.set(s,s,1); par.add(m); return m; }
var GARB={shirt:0x08080a,pants:0x0c0c10,vestc:0x0a0a0c,boot:0x0a0909,belt:0x0e0c0c,scarfc:0x15161c,brass:0x4a5058,coatc:0x24262f,trim:0x14151b,vest:2,coat:{lo:0.26,flare:0.62,lapel:0.34,rag:1}};
var cold=document.createElement('div'); cold.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;background:radial-gradient(ellipse at center,rgba(4,8,18,0) 34%,rgba(6,12,26,.62) 74%,rgba(2,5,14,.94) 100%)'; document.body.appendChild(cold);

/* ---------- one of them ---------- */
function build(i){ var g=o.hero({skin:0x020203,shirt:0x08080a,pants:0x0c0c10,vest:0x0a0a0c,hair:0x020203,scarf:0x15161c,lip:0x020203,stub:0x020203,unarmed:true}), p=g.userData.p; g.userData.dress(GARB); p.hats.forEach(function(h,k){ h.visible=k===[9,13,1,9][i]; }); p.holL.visible=p.holR.visible=false;
  [-1,1].forEach(function(s){ var e=new THREE.Mesh(new THREE.SphereGeometry(0.0085,8,6),EYE); e.position.set(s*0.031,0.187,0.112); p.head.add(e); glow(p.head,s*0.031,0.187,0.125,0.11,0x5fc8ff); });
  // a sabre with frost on it
  var sw=new THREE.Group(), bl=new THREE.Mesh(new THREE.BoxGeometry(0.010,0.030,0.86),STEEL), tip=new THREE.Mesh(new THREE.ConeGeometry(0.016,0.10,4),STEEL), gd=new THREE.Mesh(new THREE.TorusGeometry(0.055,0.008,5,10,PI),new THREE.MeshLambertMaterial({color:0x2a2c30})); bl.position.z=-0.52; bl.rotation.x=0.05; tip.rotation.x=-PI/2; tip.position.set(0,-0.024,-0.99); gd.rotation.y=PI/2; gd.position.z=-0.06; sw.add(bl); sw.add(tip); sw.add(gd); glow(sw,0,-0.01,-0.55,0.5,0x20506a); p.gripR.add(sw);
  var h=W.horse(0x17181f,0,0,0,'team'); h.k=1.10; h.dark=0x08080b; h.pale=0x17181f; h.marks=0; [-1,1].forEach(function(s){ glow(h.g,s*0.135,2.47,1.62,0.13,0xff5a22); });
  var hb=new THREE.Mesh(new THREE.BoxGeometry(1.0,3.1,2.0),W.HITM), q={i:i,g:g,p:p,h:h,sw:sw,hb:hb,x:0,z:0,ry:0,v:0,hp:0,st:'off',t:0,ang:0,sg:0,cut:0,hit:false,fade:0,pf:R()}; hb.position.y=1.6; h.g.add(hb); W.shootables.push(hb); W.dirtyRays();
  q.rag=rags(p.body);
  hb.userData.skip=function(){ return q.st==='off'||q.st==='dead'; }; hb.userData.hit=function(pt){ struck(q,pt); }; g.visible=h.g.visible=false; return q; }
// torn cloth off the shoulders: strips that hang when he sits still and stream when he rides
var NS=7, SG=8; function rags(par){ var g=new THREE.BufferGeometry(), n=NS*(SG+1)*2, I=[], i, j; for(i=0;i<NS;i++)for(j=0;j<SG;j++){ var b=(i*(SG+1)+j)*2; I.push(b,b+1,b+2,b+1,b+3,b+2); } g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3).map(function(v,k){ return k%3===2?-1:0; }),3)); g.setIndex(I); var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:0x1c1e27,side:THREE.DoubleSide})); m.frustumCulled=false; m.castShadow=true; m.raycast=function(){}; par.add(m); return {m:m,w:0,s:R()*9}; }
function ragMove(q,sp,dt){ var g=q.rag, a=g.m.geometry.attributes.position, A2=a.array, i, j, k=0, T=W.T; g.w+=(clamp(sp/13,0,1)-g.w)*(1-Math.exp(-3*dt)); for(i=0;i<NS;i++){ var u=(i/(NS-1)-0.5)*2, x=u*0.17, y=0.42-0.05*u*u, z=-0.135+0.02*u*u, L0=0.115+0.045*Math.abs(Math.sin(i*2.7+q.i)), wd=0.055+0.016*Math.sin(i*1.9); for(j=0;j<=SG;j++){ var f=j/SG, ww=wd*(1-0.75*f*f), wx=0.05*f*Math.sin(T*(5+4*g.w)+i*1.7+j*0.8+g.s); var tw=g.w*(i%2?0.9:-0.9)+0.3*Math.sin(T*3+i+j*0.6)*g.w, cx=Math.cos(tw)*ww, cy=Math.sin(tw)*ww*1.5; A2[k++]=x+wx-cx; A2[k++]=y-cy; A2[k++]=z; A2[k++]=x+wx+cx; A2[k++]=y+cy+0.01; A2[k++]=z; var th=0.10+g.w*(0.85+0.25*f)+(0.10+0.32*g.w)*Math.sin(T*(3+7*g.w)-j*0.95+i*0.9+g.s); y-=Math.cos(th)*L0; z-=Math.sin(th)*L0; } } a.needsUpdate=true; }
function smoke(q,n,y,s,life){ for(var k=0;k<n;k++)K.puff(q.x+rnd(-0.5,0.5)*s,groundH(q.x,q.z)+y+rnd(-0.3,0.3),q.z+rnd(-0.5,0.5)*s,rnd(-0.6,0.6)*s,rnd(0.1,0.9),rnd(-0.6,0.6)*s,0.22*s,0.85*s,life*rnd(0.7,1.3),0x0b0b12,0.62,0,0.10); }
function struck(q,pt){ var hi=pt.y>groundH(q.x,q.z)+2.75; q.hp-=W.dmg()*(hi?2:1); q.sg=0.4; K.puff(pt.x,pt.y,pt.z,0,0.5,0,0.16,0.9,0.9,0x14141c,0.7,0,0); noise(0.18,0.16,420,'lowpass'); noise(0.22,0.07,2600,'bandpass',0.04); A.x=P.x; A.z=P.z; A.lost=0; if(q.hp<=0)fall(q); }
// what is left when the coat finds out there is nobody in it
function fall(q){ q.st='dead'; q.t=0; A.left--; smoke(q,14,2.0,1.3,1.8); tone(220,1.6,'sine',0.10,0,46); noise(0.7,0.22,360,'lowpass'); noise(1.2,0.06,3000,'bandpass',0.1); W.setMoney(15);
  if(A.left>0)toast(['The duster folds up on itself and there is nobody in it.','It comes apart like smoke off a wick.','Empty. The hat rolls a little way and is gone.'][q.i%3],3);
  else { A.st='gone'; A.t=0; W.phrase('victory'); var had=o.coat(); toast('The last of them blows away across the grass. The crickets start up again.'+(had?'':' One coat is still lying there, and it is only a coat: it is among your clothes now.'),7); W.egg('hollow','You put down the Hollow Riders, all of them, in one night.'); } }

/* ---------- when they ride ---------- */
function dark(){ return W.isNight||W.ecl&&W.ecl.k==='sun'&&W.ecl.tot>0.4; }
function wild(){ var c=root.DGLand.inCity; return o.wild(P.x,P.z)&&!(c&&c(P.x,P.z,90))&&!W.INSIDE&&!W.boatOn&&!(W.CITY&&W.CITY.riding()); }
function byFire(x,z,r){ var f=o.fire(); return f&&Math.hypot(x-f.x,z-f.z)<r; }
V.ride=function(){ if(!L.length)for(var i=0;i<N;i++)L.push(build(i)); var a=W.yaw+PI+rnd(-0.7,0.7), fx=-Math.sin(a), fz=-Math.cos(a), j; A.on=true; A.st='come'; A.t=0; A.x=P.x; A.z=P.z; A.lost=0; A.left=N; A.turn=3; A.seen=0;
  L.forEach(function(q,k){ var s=(k-(N-1)/2)*7; q.x=P.x+fx*105-fz*s; q.z=P.z+fz*105+fx*s; q.ry=Math.atan2(P.x-q.x,P.z-q.z); q.v=3; q.hp=130; q.st='line'; q.t=0; q.ang=k/N*PI*2; q.g.visible=q.h.g.visible=true; q.fade=0; q.g.scale.setScalar(1); q.h.g.scale.setScalar(1); q.h.v=null; });
  toast('The crickets stop, all at once. Something is standing on the rise that was not there before.',6); whistle(0.8); };
function whistle(v){ tone(587,1.5,'sine',0.045*v,0,554); tone(440,2.2,'sine',0.040*v,1.3,392); tone(73,3.2,'sawtooth',0.030*v,0,65); noise(2.6,0.035*v,520,'bandpass',0.2); }
function home(){ L.forEach(function(q){ q.st='off'; q.g.visible=q.h.g.visible=false; }); A.on=false; }
function loud(){ var sp=Math.hypot(P.vx,P.vz); if(W.shotT>A.heard&&W.T-W.shotT<0.6){ A.heard=W.shotT; return 260; } return sp>9?95:sp>4?55:sp>1.2?26:9; } A.heard=-99;

function pose(q,dt,sp){ var h=q.h, p=q.p, g=q.g, y=groundH(q.x,q.z), k=1.10; h.g.position.set(q.x,y,q.z); h.g.rotation.y=q.ry; W.animHorse(h,sp,dt,false); g.position.set(q.x-Math.sin(q.ry)*0.29,y+1.13*k+0.12+h.bob,q.z-Math.cos(q.ry)*0.29); g.rotation.y=q.ry;
  RIDER.stand(p); p.legL.rotation.set(-0.86,0,0.50); p.legR.rotation.set(-0.86,0,-0.50); p.kneL.rotation.x=p.kneR.rotation.x=0.84; p.ankL.rotation.set(-0.12,0,-0.2); p.ankR.rotation.set(-0.12,0,0.2); var lean=clamp(sp*0.022,0,0.30); p.body.rotation.x=0.10+lean+h.bob*0.5; p.head.rotation.x=0.10-lean*0.7;
  // the head keeps to you, whichever way the horse is going
  p.head.rotation.y=clamp(wrap(Math.atan2(P.x-q.x,P.z-q.z)-q.ry),-1.1,1.1)*(A.st==='come'||A.lost<6?1:0.25*Math.sin(W.T*0.8+q.i));
  var up=q.st==='charge'?1:0; q.arm=(q.arm||0)+(up-(q.arm||0))*(1-Math.exp(-5*dt)); var a=q.arm, c=q.cut>0?ease(clamp(1-q.cut/0.42,0,1)):0; if(q.cut>0)q.cut-=dt; RIDER.reach(p,'L',0.07,1.12,0.36,null); var s=q.side||-1;
  var x=mix(-0.27,mix(-0.34,s>0?0.34:-0.52,c),a), yy=mix(0.92,mix(1.88,0.95,c),a), z=mix(0.10,mix(0.02,0.52,c),a); o.hold(p,'R',x,yy,z,RIDER.aimed(mix(-0.25,mix(-0.2,s>0?0.9:-0.9,c),a),mix(-0.75,mix(1.35,-0.35,c),a),0)); g.userData.pose(); ragMove(q,sp,dt); }

function goto2(q,tx,tz,sp,dt,turn){ var dx=tx-q.x, dz=tz-q.z, d=Math.hypot(dx,dz)||1, w=wrap(Math.atan2(dx,dz)-q.ry); q.ry+=clamp(w,-turn*dt,turn*dt); q.v+=clamp(sp*(q.sg>0?0.45:1)-q.v,-9*dt,7*dt); q.x+=Math.sin(q.ry)*q.v*dt; q.z+=Math.cos(q.ry)*q.v*dt; return d; }
V.update=function(dt){ var i, T=W.T;
  if(!A.on){ cold.style.opacity=A.cold=Math.max(0,A.cold-dt*0.5); if(A.chill>0)A.chill-=dt; if(W.zmode||W.mode!=='play')return; if(!dark()){ A.wait=0; return; }
    if(A.night!==W.dayCount+(W.dayTime>0.5?1:0)){ A.night=W.dayCount+(W.dayTime>0.5?1:0); A.will=(!A.told?0.75:0.38)>R(); A.wait=rnd(25,70); } if(!A.will||!wild())return; A.wait-=dt; if(A.wait<=0){ if(byFire(P.x,P.z,12)){ A.wait=12; return; } A.will=false; V.ride(); } return; }
  A.t+=dt; if(A.chill>0)A.chill-=dt; if(A.st==='gone'){ if(A.t>9){ home(); return; } }
  var nr=1e9, safe=!wild()||W.zmode, fire=byFire(P.x,P.z,9), hear=loud(), hearing=false;
  if(!dark()&&A.st!=='gone'&&A.st!=='leave'){ A.st='leave'; A.t=0; L.forEach(function(q){ if(q.st!=='dead'){ q.st='leave'; smoke(q,6,1.8,1.2,1.6); } }); toast('First light. They go thin, and then they are only the shapes of the grass.',4.5); }
  if((safe||W.mode==='passout')&&A.st!=='gone'&&A.st!=='leave'){ A.st='leave'; A.t=0; if(safe&&W.mode!=='passout')toast('They pull up short, all together, and sit their horses looking in. They will not follow you here.',5); }
  L.forEach(function(q){ if(q.st==='dead'||q.st==='off')return; var d=Math.hypot(P.x-q.x,P.z-q.z); nr=Math.min(nr,d); if(d<hear)hearing=true; });
  if(A.st==='come'&&(A.t>9||nr<70||hear>200)){ A.st='hunt'; A.t=0; if(!A.told){ A.told=true; toast('They are listening. A shot, a gallop, running boots, and they have you. Stand still, or get to a fire.',7); } }
  if(A.st==='hunt'){ if(hearing){ if(A.lost>7)whistle(0.7); A.x=P.x; A.z=P.z; A.lost=0; } else A.lost+=dt; if(A.lost>38){ A.st='leave'; A.t=0; toast('The hoofbeats go off west. They have lost you.',4); }
    if(fire){ A.fire=(A.fire||0)+dt; if(A.fire>32){ A.fire=0; A.st='leave'; A.t=0; toast('They turn their horses, one after another. They can wait. They have nothing else to do.',5); } } else A.fire=0; }
  if(A.st==='leave'&&A.t>16){ home(); return; }
  // one of them at a time comes through
  if(A.st==='hunt'&&A.lost<3&&!fire&&W.mode==='play'){ A.turn-=dt; if(A.turn<=0){ var best=null; L.forEach(function(q){ if(q.st==='ring'&&q.t>1.2){ var d=Math.hypot(P.x-q.x,P.z-q.z); if(d<34&&(!best||R()<0.5))best=q; } }); if(best){ best.st='charge'; best.t=0; best.hit=false; best.side=0; A.turn=rnd(2.0,3.4)*(A.left<2?0.7:1); tone(82,0.9,'sawtooth',0.07,0,58); noise(0.6,0.10,900,'bandpass'); } else A.turn=0.4; } }
  L.forEach(function(q){ if(q.st==='off')return; q.t+=dt; if(q.sg>0)q.sg-=dt; var dx=P.x-q.x, dz=P.z-q.z, d=Math.hypot(dx,dz)||1, y=groundH(q.x,q.z);
    if(q.st==='dead'){ var u=clamp(q.t/0.9,0,1); q.v*=Math.exp(-0.6*dt); q.x+=Math.sin(q.ry)*q.v*dt; q.z+=Math.cos(q.ry)*q.v*dt; pose(q,dt,q.v); q.g.scale.set(1+u*0.2,Math.max(0.02,1-ease(u)),1+u*0.2); if(q.t>0.9)q.g.visible=false; if(q.t<2.4&&R()<dt*26)smoke(q,1,1.2,1.1,1.0); q.h.k=1.10*clamp((2.6-q.t)/1.4,0.02,1); if(q.t>2.6){ q.h.g.visible=false; q.h.k=1.10; q.st='off'; } return; }
    if(A.st==='leave'){ goto2(q,q.x-dx,q.z-dz,A.t<2.5?2:15,dt,2.2); if(A.t>9||d>170){ smoke(q,3,1.6,1.1,1.2); q.g.visible=q.h.g.visible=false; q.st='off'; return; } }
    else if(q.st==='line'){ var s=(q.i-(N-1)/2)*7, l=Math.hypot(A.x-q.x,A.z-q.z)||1; goto2(q,A.x+(A.z-q.z)/l*s,A.z-(A.x-q.x)/l*s,2.6,dt,1.2); if(A.st==='hunt')q.st='ring'; }
    else if(q.st==='ring'){ if(A.lost<3){ q.ang+=dt*0.34; var r=fire?17:15; goto2(q,P.x+Math.sin(q.ang)*r,P.z+Math.cos(q.ang)*r,d>30?15.5:8.5,dt,2.4); }
      else { q.wn=(q.wn||0)-dt; if(q.wn<=0){ q.wn=rnd(4,8); q.wx=A.x+rnd(-26,26); q.wz=A.z+rnd(-26,26); if(R()<0.4&&d<60)noise(0.9,0.06,700,'bandpass'); } goto2(q,q.wx,q.wz,3.2,dt,1.3); } }      // noses down, casting about for you
    else if(q.st==='charge'){ var past=q.hit||q.t>4.5; if(!q.side&&d<9){ var w=wrap(Math.atan2(dx,dz)-q.ry); q.side=w>0?1:-1; } if(!past){ var off=1.25*(q.side||1), nx=dz/d, nz=-dx/d; goto2(q,P.x-nx*off,P.z-nz*off,14.5,dt,d<7?1.4:2.6); } else { goto2(q,q.x+Math.sin(q.ry)*10,q.z+Math.cos(q.ry)*10,14.5,dt,1); if(q.t2==null)q.t2=0; q.t2+=dt; if(q.t2>1.5){ q.t2=null; q.st='ring'; q.t=0; q.ang=Math.atan2(q.x-P.x,q.z-P.z); } }
      if(!q.hit&&d<4.2&&q.cut<=0){ q.cut=0.42; noise(0.22,0.20,2200,'bandpass'); } if(!q.hit&&d<2.5){ q.hit=true; q.t2=null; if(W.mode==='play'&&P.y-groundH(P.x,P.z)<3.2){ W.hurt(W.mount?11:15,0.5); A.chill=4.5; W.shake(0.35); tone(1240,0.5,'triangle',0.05,0,900); noise(0.4,0.12,3400,'highpass'); if(!A.cut){ A.cut=true; toast('The blade goes through like January. Your hands and feet are slow with it.',4); } } }
      if(!q.hit&&byFire(q.x,q.z,10)){ q.st='ring'; q.t=0; } }
    if(byFire(q.x,q.z,12.5)){ var f=o.fire(), ex=q.x-f.x, ez=q.z-f.z, e=Math.hypot(ex,ez)||1; q.x+=ex/e*(12.5-e)*Math.min(1,dt*5); q.z+=ez/e*(12.5-e)*Math.min(1,dt*5); }
    L.forEach(function(k){ if(k!==q&&k.st!=='off'&&k.st!=='dead'){ var ax=q.x-k.x, az=q.z-k.z, m=Math.hypot(ax,az); if(m<2.6&&m>0.01){ q.x+=ax/m*dt*2; q.z+=az/m*dt*2; } } });
    pose(q,dt,q.v); q.pf-=dt*(1.5+q.v*0.55); if(q.pf<=0&&d<150){ q.pf=1; var b=q.h; K.puff(q.x-Math.sin(q.ry)*rnd(0.4,1.6)+rnd(-0.3,0.3),y+rnd(0.2,2.2),q.z-Math.cos(q.ry)*rnd(0.4,1.6)+rnd(-0.3,0.3),0,rnd(0.1,0.5),0,0.26,0.75,rnd(0.8,1.5),0x0a0a11,0.5,0,0.05); }
    if(d<70&&q.v>1){ q.hf=(q.hf||0)+q.v*dt; if(q.hf>2.1){ q.hf=0; noise(0.09,clamp(0.24*(1-d/70),0,0.2),150,'lowpass'); } } });
  // what it is like to have them near
  var want=A.st==='gone'?0:clamp(1-(nr-6)/62,0,1)*0.85+(A.chill>0?0.3:0); A.cold+=(clamp(want,0,1)-A.cold)*(1-Math.exp(-1.6*dt)); cold.style.opacity=A.cold.toFixed(3);
  if(A.cold>0.12){ A.hum-=dt; if(A.hum<=0){ A.hum=2.4; tone(55,2.8,'sine',0.055*A.cold,0,52); tone(58.3,2.8,'sine',0.045*A.cold,0,55); } A.beat-=dt; if(A.beat<=0){ A.beat=1.25-0.6*A.cold; tone(58,0.14,'sine',0.20*A.cold,0,38); tone(52,0.14,'sine',0.13*A.cold,0.19,36); }
    if(R()<dt*1.3)K.puff(P.x-Math.sin(P.head)*0.25,P.y+(W.mount?2.6:1.62),P.z-Math.cos(P.head)*0.25,-Math.sin(P.head)*0.5,0.15,-Math.cos(P.head)*0.5,0.05,0.32,1.1,0xc8d8e8,0.30*A.cold,0,0); } };      // his breath shows
V.slow=function(){ return A.chill>0?1-0.38*Math.min(1,A.chill):1; };
V.foes=function(out){ if(!A.on)return; L.forEach(function(q){ if(q.st==='off'||q.st==='dead'||A.st==='leave')return; out.push({x:q.x,y:groundH(q.x,q.z)+2.35,z:q.z,r:0.5,o:q}); }); };
V.home=home; V.A=A; V.L=L; return V; };
})(window);
