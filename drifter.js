/* drifter.js — the Drifter. A tall quiet man on a bay horse who goes round and round the open country between Scotts Bluff and
   Chimney Rock with a dog beside him. He has news, riddles, a dog with a nose, and a weakness for a horse race. At dark he makes
   a fire wherever he has got to, and the dead leave it alone. */
(function(root){
'use strict';
root.DGDrifter=function(W,o){
var K=W.KIT, S=W.SCN, G=root.DGLand.geo, P=W.P, THREE=W.THREE, clamp=G.clamp, mix=G.mix, groundH=G.groundH, PI=Math.PI, R=Math.random, RIDER=o.RIDER, tone=W.tone, noise=W.noise, toast=W.toast, V={};
function rnd(a,b){ return a+R()*(b-a); } function wrap(a){ return ((a+PI)%(PI*2)+PI*2)%(PI*2)-PI; } function ease(k,dt){ return 1-Math.exp(-k*dt); }

/* ---------- the way he goes: a ring of open ground, clear of the river, the cliffs, the timber and the town ---------- */
var TR=[[-150,-192],[-102,-186],[-54,-216],[18,-216],[90,-216],[162,-216],[210,-192],[258,-150],[300,-102],[324,-66],[312,-6],[312,66],[312,138],[312,196],[294,226],[246,224],[212,244],[186,276],[180,322],[156,346],[108,336],[36,330],[-36,330],[-84,318],[-132,270],[-180,222],[-228,214],[-262,196],[-282,160],[-262,134],[-210,138],[-168,96],[-168,24],[-174,0],[-206,-34],[-204,-66],[-186,-114],[-168,-162]], PT=[], LEN=0;
(function(){ var n=TR.length, i, j, u, a, b, c, d, f=function(k){ return 0.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u); };
  for(i=0;i<n;i++){ a=TR[(i+n-1)%n]; b=TR[i]; c=TR[(i+1)%n]; d=TR[(i+2)%n]; for(j=0;j<12;j++){ u=j/12; PT.push([f(0),f(1),0]); } }
  for(i=0;i<PT.length;i++){ a=PT[i]; b=PT[(i+1)%PT.length]; a[2]=LEN; LEN+=Math.hypot(b[0]-a[0],b[1]-a[1]); } })();
function at(s){ s=((s%LEN)+LEN)%LEN; var lo=0, hi=PT.length-1, m; while(lo<hi){ m=(lo+hi+1)>>1; if(PT[m][2]<=s)lo=m; else hi=m-1; } var a=PT[lo], b=PT[(lo+1)%PT.length], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1, u=(s-a[2])/l; return [mix(a[0],b[0],u),mix(a[1],b[1],u),Math.atan2(b[0]-a[0],b[1]-a[1])]; }
function flat(x,z,r){ var h=groundH(x,z), m=0, k; for(k=0;k<8;k++)m=Math.max(m,Math.abs(groundH(x+Math.cos(k*0.785)*r,z+Math.sin(k*0.785)*r)-h)); return G.waterDepth(x,z)>0.02?9:m; }
function built(x,z,r){ return W.cols.some(function(c){ return x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r; })||x>-40&&x<110&&z>-95&&z<135; }
function trees(x,z,r){ var c=G.TCELL, n=0, i, j; for(i=Math.floor((x-r)/c);i<=Math.floor((x+r)/c);i++)for(j=Math.floor((z-r)/c);j<=Math.floor((z+r)/c);j++)G.treeCell(i,j).forEach(function(t){ if(Math.hypot(t.x-x,t.z-z)<r)n++; }); return n; }

/* ---------- him ---------- */
var g=o.hero({skin:0xc89a7c,shirt:0xe6dfd0,pants:0x4c6286,vest:0x2a2624,hair:0x1c1410,scarf:0x2a2624,iris:0x4a3a28,stub:0x9a7862,boot:0x4a3020,unarmed:true}), p=g.userData.p;
g.userData.dress({shirt:0xe6dfd0,pants:0x4c6286,coatc:0x2b292c,trim:0x232126,boot:0x4a3020,belt:0x3a2416,vest:0,scarf:0,coat:{lo:0.84,flare:0.12,lapel:0.26,g:0.027,sleeve:1.24},kinds:{coatc:2}});
g.userData.groom.head=0.075; g.userData.groom.lip=0; g.userData.groom.beard=0; g.userData.groom.stub=0.22; g.scale.set(0.96,1.045,0.96); p.holR.visible=p.holL.visible=false; g.rotation.order='YXZ';
function hat(on){ p.hats.forEach(function(h,k){ h.visible=k===(on?10:15); }); lap.visible=!on; }
var lap=(function(){ var b=K.Bld(), c=0xb99a66; b.cyl(0.215,0.225,0.012,c,0,0,0,18,2); b.cyl(0.20,0.215,0.012,c,0,0.010,0,18,2); b.cyl(0.070,0.092,0.105,c,0,0.062,0,14,2); b.cyl(0.0935,0.0945,0.022,0x2a3a5a,0,0.022,0,14,2); var m=b.mesh(g,0.13,1.045,0.44); m.rotation.x=0.10; return m; })();
hat(true);
var h=W.horse(0x6e2a16,0,0,0,'team'); h.k=1.05; h.dark=0x140d0a; h.marks=1; h.opt=1;
/* ---------- the guitar: on his back by day, across his knee at night. In its own space the neck runs along +x and the strings face +z ---------- */
var gt=new THREE.Group(), strap; p.body.add(gt); (function(){ var b=K.Bld(), top=0xb8813f, side=0x6e3f20, dk=0x24160d, i, m;      // built lying on its back, strings up, then stood on edge
  [[-0.13,0.178],[0.085,0.132]].forEach(function(q){ b.cyl(q[1],q[1],0.088,side,q[0],0,0,26,0); b.cyl(q[1]*0.97,q[1]*0.97,0.006,top,q[0],0.046,0,26,0); }); b.box(0.17,0.088,0.232,side,-0.01,0,0,0); b.box(0.17,0.006,0.226,top,-0.01,0.046,0,0);
  b.cyl(0.046,0.046,0.003,0x120b06,0.03,0.0505,0,18,0); b.box(0.022,0.012,0.12,dk,-0.17,0.054,0,0); b.box(0.40,0.026,0.046,0x4a2a16,0.40,0.040,0,0); b.box(0.44,0.006,0.044,dk,0.37,0.056,0,0); b.box(0.13,0.020,0.066,0x4a2a16,0.655,0.030,0,0);
  for(i=0;i<6;i++){ b.rod(-0.17,0.063,-0.017+i*0.0068,0.60,0.061,-0.014+i*0.0056,0.0011,0xd8d2c0,3); b.rod(0.62+0.028*(i%3),0.030,i<3?0.033:-0.033,0.62+0.028*(i%3),0.030,i<3?0.052:-0.052,0.006,0xcfc8b4,5); } for(i=0;i<9;i++)b.box(0.003,0.003,0.044,0xb8b0a0,0.23+i*0.039-i*i*0.0009,0.060,0,0); m=b.mesh(gt); m.rotation.x=PI/2; b=K.Bld(); [[-0.13,0.178],[0.085,0.132]].forEach(function(q){ b.cyl(q[1],q[1],0.006,side,q[0],0.0425,0,26,0); }); m=b.mesh(gt); m.rotation.x=-PI/2;
  b=K.Bld(); [[-0.150,0.405,0.075,-0.070,0.330,0.148],[-0.070,0.330,0.148,0.060,0.150,0.158],[0.060,0.150,0.158,0.172,-0.005,0.080]].forEach(function(q){ b.rod(q[0],q[1],q[2],q[3],q[4],q[5],0.013,0x7a4a26,6); }); strap=b.mesh(p.body); })();
function sling(on){ strap.visible=on; if(on){ gt.position.set(0.05,0.13,-0.205); gt.rotation.set(0,PI,-0.95,'ZYX'); } else { gt.position.set(-0.055,0.135,0.215); gt.rotation.set(-0.10,-0.10,0.30,'XYZ'); } }
sling(true);
/* ---------- the rifle: a Winchester in a scabbard under his right knee, or leaning on the log when he has stopped ---------- */
var gunS=new THREE.Group(), gunC=new THREE.Group(); o.rifle(gunS); o.rifle(gunC); (function(){ var b=K.Bld(); b.rod(0,-0.01,-0.90,0,0.0,-0.10,0.040,0x5a3218,9,3,0.066); b.rod(0,0,-0.13,0,0,-0.09,0.070,0x3a2010,9,3); b.rod(0,0.05,-0.20,0.06,0.42,-0.10,0.012,0x3a2010,5); b.rod(0,0.04,-0.70,0.08,0.50,-0.66,0.012,0x3a2010,5); b.mesh(gunS); })(); h.g.add(gunS); gunS.position.set(-0.40,1.63,0.50); gunS.rotation.set(-0.30,0.05,0,'YXZ');
var gunH=new THREE.Group(); p.gripR.add(gunH); o.rifle(gunH); gunH.visible=false;
/* ---------- the dog ---------- */
var dg=new THREE.Group(), dl=[0,1,2,3].map(function(){ var q=new THREE.Object3D(); dg.add(q); return q; }), dog={g:dg,legs:dl,sp:'wolf',k:0.80,coat:0x5e4a3a,dark:0x1c1512,pale:0xead2a8,opt:0,nk:0,t0:0}; W.scene.add(dg); dg.rotation.order='YXZ'; K.pose(dog);
(function(){ var c=new THREE.Mesh(new THREE.TorusGeometry(0.088,0.012,6,16),new THREE.MeshLambertMaterial({color:0x8a2a1c})), t=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.006,10),new THREE.MeshLambertMaterial({color:0xd8b04a})); c.position.set(0,0.622,0.352); c.rotation.x=-0.85; dg.add(c); t.rotation.x=PI/2; t.position.set(0,0.528,0.418); dg.add(t); })();
/* ---------- the other one ---------- */
var h2=W.horse(0x1c1512,0,0,0,'team'), m2=W.person(0x4a1e1a,0x2e2a2c,0x2a1e16,0,{hat:'cowboy',face:'none',wear:'jacket',coat:0x3a1a18}); h2.k=1.04; h2.g.add(m2); m2.position.set(0,1.2,-0.05); (function(q){ q.legL.rotation.set(-0.45,0,-0.42); q.legR.rotation.set(-0.45,0,0.42); q.armL.rotation.x=q.armR.rotation.x=-0.9; })(m2.userData.p); h2.g.visible=false;
/* ---------- his fire ---------- */
var camp=(function(){ var b=K.Bld(), i, a; for(i=0;i<10;i++){ a=i/10*PI*2; b.cyl(0.10,0.15,0.18,i%2?0x7a6e62:0x8a7c6c,Math.cos(a)*0.55,0.05,Math.sin(a)*0.55,6,0); } for(i=0;i<4;i++){ a=i*0.785; b.rod(-Math.cos(a)*0.42,0.08,-Math.sin(a)*0.42,Math.cos(a)*0.42,0.17,Math.sin(a)*0.42,0.055,0x3a2618,6); }
  b.rod(-1.05,0.20,-1.75,1.05,0.20,-1.75,0.21,0x5e452e,9); b.box(0.012,0.33,0.33,0xa8865c,-1.045,0.20,-1.75,0); b.box(0.012,0.33,0.33,0xa8865c,1.045,0.20,-1.75,0); b.box(0.85,0.10,1.9,0x7a3426,2.35,0.04,-0.4,0); b.cyl(0.15,0.15,0.85,0x5a5244,2.35,0.14,-1.35,8,0); b.cyl(0.075,0.095,0.17,0x2c3036,0.62,0.10,0.55,9,0); b.rod(0.62,0.17,0.55,0.74,0.24,0.62,0.012,0x2c3036,4); var m=b.mesh(W.scene); m.visible=false; return m; })();
camp.add(gunC); gunC.position.set(0.86,0.46,-1.40); gunC.rotation.set(1.22,0,0);
var lamp=K.lamp(0,-50,0,15,[1.15,0.60,0.24],{night:false,fl:0.55}); lamp.on=false;
var flag=(function(){ var b=K.Bld(); b.rod(-4.5,-2,0,-4.5,4.4,0,0.10,0x6a4a2c,7); b.rod(4.5,-2,0,4.5,4.4,0,0.10,0x6a4a2c,7); b.sign('FINISH',8.8,1.0,0,3.8,0,0,'#8a2018','#ffe0a0',{two:true}); var m=b.mesh(W.scene); m.visible=false; return m; })();
var chest=(function(){ var b=K.Bld(); b.cyl(0.35,0.85,0.26,0x8a6a44,0,0.10,0,10,0); b.box(0.52,0.30,0.34,0x5a3a20,0,0.32,0,0); b.box(0.54,0.05,0.36,0xb08a3a,0,0.40,0,0); var m=b.mesh(W.scene); m.visible=false; return m; })();
[camp,flag,chest].forEach(function(m){ m.userData.solid=0; });
var say=document.createElement('p'); say.style.cssText='display:none;margin:0 4px 12px;font-size:18px;line-height:1.4;opacity:1;text-align:center'; $('shop').insertBefore(say,$('shopList')); function $(i){ return document.getElementById(i); }

/* ---------- what he knows ---------- */
var D={s:LEN*0.60,v:2,st:'ride',x:0,z:0,ry:0,day:-1,asked:-1,sniffed:-1,t:0}, B={x:0,z:0,ry:0,ph:0,v:0,bark:5}, race={on:false,cd:0,n:0,x:0,z:0,to:0}, scent={on:false,x:0,z:0,dig:0,t:0}, MEM={met:0,rid:0,wins:0,news:0}, page='talk', open=false;
try{ var sv=JSON.parse(localStorage.getItem('dg_drifter')||'null'); if(sv)['met','rid','wins','news'].forEach(function(k){ MEM[k]=Math.max(0,+sv[k]||0); }); }catch(e){}
function keep(){ try{ localStorage.setItem('dg_drifter',JSON.stringify(MEM)); }catch(e){} }
var NEWS=['“Bart draws a hair quicker every time you beat him. Quit while you are ahead.”','“There is a big hole in the ground out by the Bluff. I ride around it. The dog will not look at it.”','“Some nights there are riders with nobody in the coats. If the crickets stop, stand still. Or come and sit at my fire.”','“Old catfish in Lake Minatare, bigger than a hog. I had him once. He let me go.”','“You go far enough west and the trees are wider than a house. I tried to walk around one. Made a day of it.”','“If a wild horse lets you up, leave the reins be. He is telling you something. Let him finish.”','“Fellow by the depot has a telescope. Told me the sun goes out now and then. I said mine does too.”','“I had a house once. It stayed put. That was the trouble with it.”'];
var RID=[{q:'“I cross the whole prairie and never leave a track. No mouth, but you have heard me moan. What am I?”',o:['A coyote','The wind','A train'],r:1},{q:'“The more of me you take, the more you leave behind you. What am I?”',o:['Footsteps','Whiskey','Silver'],r:0},{q:'“I am long at sunup, gone at noon, and long again before I die. What am I?”',o:['The dew','A candle','Your shadow'],r:2},{q:'“Feed me and I live. Give me a drink and I am done for. What am I?”',o:['A drunk','A campfire','A cactus'],r:1},{q:'“I have a bed and never sleep in it, and a mouth and never say a word. What am I?”',o:['A river','A mule','A widower'],r:0}];
function today(){ return W.dayCount; } function dusk(){ return !W.isNight&&W.dayTime>0.68; }
function speak(t){ say.textContent=t; }
function talk(t){ page='talk'; speak(t); }
var MENU={title:'The Drifter',rows:function(){ if(page==='riddle')return RID[MEM.rid].o.map(function(t){ return {n:t}; });
    return [{n:'Any news?'},{n:'Tell me a riddle',r:MEM.rid<RID.length&&D.asked!==today()?'win $2':'',off:MEM.rid>=RID.length||D.asked===today()},{n:'Put the dog on a scent',r:D.sniffed===today()?'tomorrow':'',off:D.sniffed===today()},{n:'Race you',r:'$3 a side',off:D.st==='camp'}]; },
  act:function(i){ if(page==='riddle'){ var q=RID[MEM.rid]; D.asked=today(); if(i===q.r){ MEM.rid++; keep(); W.setMoney(2); talk('He grins ear to ear. “That is the one.” Two dollars, flipped your way.'); } else { W.sfx.bad(); talk('“No. Chew on it. I will ask you again tomorrow.”'); } return; }
    if(i===0){ speak(NEWS[MEM.news++%NEWS.length]); keep(); } else if(i===1){ if(MEM.rid>=RID.length)speak('“You have had all of mine. Go and make up some of your own.”'); else if(D.asked===today())speak('“One a day. They have to last me.”'); else { page='riddle'; speak(RID[MEM.rid].q); } }
    else if(i===2)sniff(); else if(i===3)run(); }};
function shut(){ W.closeMenu(); open=false; say.style.display='none'; W.grab(); }
function hail(){ var first=!MEM.met; MEM.met=1; keep(); talk(first?'“Afternoon. Or whatever it is. Do not mind the dog, he likes most everybody.”':D.st==='camp'?'“Sit. The dead do not care for my fire. I never asked them why. The bold ones get the Winchester.”':h2.g.visible||dusk()&&D.seen?'“What other rider? …I ride alone, friend.”':['“You again. Good.”','“This trail goes in a circle. Took me years to notice.”','“The dog said you would be along.”'][(R()*3)|0]); say.style.display='block'; open=true; W.menu(MENU); }
var thing={x:0,z:0,r:6.5,label:function(){ return race.on||scent.on||W.zmode||W.FORM==='bird'?null:MEM.met?'Talk to the Drifter':'Hail the rider'; },go:function(){ if(W.FORM==='bigfoot'){ toast('He looks you up and down, tips his hat, and says nothing about it. The dog wags.',4); return; } hail(); }}; W.things.push(thing);

/* ---------- the dog goes looking ---------- */
function sniff(){ if(D.sniffed===today()){ speak('“He is done nosing around for today. Try him tomorrow.”'); return; } var i, k, a, r, x, z, ok; for(i=0;i<60;i++){ a=rnd(0,PI*2); r=rnd(45,80); x=D.x+Math.cos(a)*r; z=D.z+Math.sin(a)*r; ok=flat(x,z,2.5)<0.9&&!trees(x,z,3)&&Math.hypot(x+330,z-196)>40; for(k=1;k<=20&&ok;k++){ var mx=mix(D.x,x,k/20), mz=mix(D.z,z,k/20); if(G.waterDepth(mx,mz)>0.15||built(mx,mz,k===20?5:1.5))ok=false; } if(ok)break; }
  if(!ok){ speak('“Nothing on the wind here. Ask me again further along.”'); return; } D.sniffed=today(); scent.on=true; scent.x=x; scent.z=z; scent.dig=0; scent.t=0; chest.visible=false; shut(); woof(1); toast('“Go on, find it.” The dog is off. Keep up with him.',5); }
function woof(v){ v*=0.9; tone(330,0.09,'sawtooth',0.06*v,0,170); noise(0.07,0.10*v,700); tone(300,0.08,'sawtooth',0.05*v,0.18,160); noise(0.06,0.08*v,650,'bandpass',0.18); }
/* ---------- the race ---------- */
function run(){ var m=W.mount; if(D.st==='camp'){ speak('“Not in the dark. She would break a leg. Ask me in daylight.”'); return; } if(!m){ speak('“On foot? The dog would beat you. Come back with a horse.”'); return; } if(m.mam||m.bison){ speak('He looks at what you are riding for some time. “No,” he says.'); return; } if(W.money<3){ speak('“Three dollars a side. Keep your boots, I do not want them.”'); return; }
  shut(); race.on=true; race.cd=3.2; race.n=0; race.to=D.s+340; var e=at(race.to), top=W.bond&&W.bond.top?W.bond.top(m):26; race.v=Math.max(15,top*Math.min(1,Math.hypot(e[0]-P.x,e[1]-P.z)/340)*(0.88+0.025*Math.min(5,MEM.wins))); race.x=e[0]; race.z=e[1]; flag.position.set(e[0],groundH(e[0],e[1]),e[1]); flag.rotation.y=e[2]; flag.visible=true; P.yaw=P.head=Math.atan2(-(e[0]-P.x),-(e[1]-P.z)); W.mode='count'; toast('“First one under the red banner. Follow me, if you can.” Hold Shift to gallop.',4.5); }
function over(won,why){ race.on=false; W.banner(''); if(W.mode==='count')W.mode='play'; D.away=6; if(won){ MEM.wins++; keep(); W.setMoney(5); W.sfx.bell(); toast('You beat him! He is laughing too hard to be sore about it. +$5'+(MEM.wins===1?'. He will not make it that easy again.':''),5.5); W.egg('drifter','You outran the Drifter and his bay.'); } else { W.setMoney(-3); W.sfx.bad(); toast(why||'“She is only showing off.” You are out $3.',5); } }

/* ---------- stopping for the night ---------- */
function bed(){ var e=at(D.s), best=null, bs=99, i, a, r, x, z, s; for(i=0;i<40;i++){ a=i*2.4; r=5+i*0.5; x=e[0]+Math.cos(a)*r; z=e[1]+Math.sin(a)*r; s=flat(x,z,3)+trees(x,z,5)*3+(built(x,z,6)?9:0)+r*0.012; if(s<bs){ bs=s; best=[x,z]; } } D.st='camp'; D.v=0; D.cx=best[0]; D.cz=best[1]; D.cy=groundH(D.cx,D.cz); camp.position.set(D.cx,D.cy,D.cz); camp.visible=true; lamp.x=D.cx; lamp.y=D.cy+0.9; lamp.z=D.cz; lamp.on=true; hat(false); sling(false); gunS.visible=false; song.at=0; song.i=0; }
function rise(){ stand0(); D.st='ride'; camp.visible=lamp.on=false; hat(true); sling(true); gunS.visible=true; }

/* ---------- a tune of his own, picked slowly: a bass note walking under a few high ones, eight bars and round again ---------- */
var CHD=[[48,55,60,64,67],[45,52,57,60,64],[41,53,57,60,65],[43,50,55,59,67],[48,55,60,64,67],[40,52,55,59,64],[41,53,57,60,69],[43,50,55,62,65]], TOP=[[4,0],[3,2],[4,-1],[4,2],[4,5],[4,0],[4,-2],[3,0]], song={at:0,i:0,beat:0,fret:0,hand:0,live:false,out:null,chain:null}, hv=new THREE.Vector3(), hm=new THREE.Matrix4();
function hand(s,x,y,z){ gt.updateMatrix(); hv.set(x,y,z).applyMatrix4(gt.matrix); hv.applyMatrix4(RIDER.mat(p,p.body,hm)); RIDER.reach(p,s,hv.x,hv.y,hv.z,null); }
function play(d){ var ac=W.AC, near=d<60; song.live=near&&!!ac&&D.st==='camp'&&RF.w===0; if(!ac)return; if(!song.out){ if(!song.live)return; song.out=ac.createGain(); song.out.gain.value=0; song.out.connect(ac.destination); song.chain=o.wood(ac,song.out); }
  var v=song.live&&o.music()?clamp(1.15-d/52,0,1)*0.55:0; song.out.gain.setTargetAtTime(v,ac.currentTime,0.25); if(!song.live){ song.at=0; return; } if(song.at<ac.currentTime-0.5)song.at=ac.currentTime+0.4;
  while(song.at<ac.currentTime+0.25){ var bar=(song.i>>3)%8, k=song.i%8, c=CHD[bar], t=song.at+rnd(0,0.012), e=0.29; if(v>0){ if(k%4===0)o.pluck(ac,song.chain,t,k?Math.max(40,c[1]-(bar%2?0:0)):c[0],1.1,0.72); else if(k%2===0)o.pluck(ac,song.chain,t,c[2],0.8,0.42); else o.pluck(ac,song.chain,t,c[k===3||k===7?3:2]+(k===7?0:0),0.7,0.36);
      if(k===0)o.pluck(ac,song.chain,t+0.008,c[4],1.4,0.66); if(k===3)o.pluck(ac,song.chain,t,c[TOP[bar][0]]+TOP[bar][1],0.9,0.60); if(k===6&&(bar+(song.i>>6))%3!==1)o.pluck(ac,song.chain,t,c[3]+12,0.8,0.46); }
    song.beat=k%2?-1:1; song.fret=bar*1.7; song.at+=e*(bar===7&&k>4?1.16:1); song.i++; } }

function rideHim(dt,sp,d){ var y=groundH(D.x,D.z), k=h.k, eY=h.pt||0, up=(groundH(D.x+Math.sin(D.ry)*1.2,D.z+Math.cos(D.ry)*1.2)-groundH(D.x-Math.sin(D.ry)*1.2,D.z-Math.cos(D.ry)*1.2))/2.4; h.g.position.set(D.x,y,D.z); h.g.rotation.y=D.ry; W.animHorse(h,sp,dt,false); g.position.set(D.x-Math.sin(D.ry)*0.28,y+1.13*k+0.10+h.bob,D.z-Math.cos(D.ry)*0.28); g.rotation.y=D.ry;
  RIDER.stand(p); p.legL.rotation.set(-0.80,0,0.48); p.legR.rotation.set(-0.80,0,-0.48); p.kneL.rotation.x=p.kneR.rotation.x=0.80; p.ankL.rotation.set(-0.10,0,-0.2); p.ankR.rotation.set(-0.10,0,0.2); var lean=clamp((sp-5)*0.030,0,0.42); p.body.rotation.x=0.05+lean+h.bob*0.5+0.02*Math.sin(W.T*1.4); p.head.rotation.x=-lean*0.7+0.03*Math.sin(W.T*0.7);
  p.head.rotation.y=d<24?clamp(wrap(Math.atan2(P.x-D.x,P.z-D.z)-D.ry),-1.1,1.1)*(D.look=Math.min(1,(D.look||0)+dt*2)):0.25*Math.sin(W.T*0.35)*(D.look=Math.max(0.3,(D.look||0)-dt)); RIDER.reach(p,'L',0.09,1.10,0.38,null); D.tip=Math.max(0,(D.tip||0)-dt); if(D.tip>0.4){ RIDER.reach(p,'R',-0.12,1.80,0.20,null); } else RIDER.reach(p,'R',-0.225,0.985,0.24,null); g.userData.pose(); }
/* ---------- the dead at the edge of the light: he puts the guitar by, gets up, and sees to it ---------- */
var RF={on:false,w:0,up:0,yaw:0,pit:0,cool:0,calm:0,kick:0,lev:0,tgt:null,armed:false,told:-1,shots:0,kills:0,bag:0,hush:0}, q1=new THREE.Quaternion(), q2=new THREE.Quaternion(), qy=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),1.25), v1=new THREE.Vector3(), v2=new THREE.Vector3();
function arm(on){ RF.armed=on; gunH.visible=on; gunC.visible=!on; sling(on); hat(on); W.sfx.click(); }
function stand0(){ RF.on=false; RF.w=RF.up=RF.kick=RF.lev=0; RF.tgt=null; if(RF.armed)arm(false); }
function grip(s,x,y,z,q){ v2.set(s==='L'?-0.024:0.024,-0.112,0).multiplyScalar(RIDER.K).applyQuaternion(q); RIDER.reach(p,s,x-v2.x,y-v2.y,z-v2.z,q); }
function clear(z){ var ax=z.x-D.x, az=z.z-D.z, l=Math.hypot(ax,az)||1, bx=P.x-D.x, bz=P.z-D.z, t=(bx*ax+bz*az)/l; return t<0.2||t>l+0.5||Math.abs(bx*az-bz*ax)/l>0.8; }      // never past your ear
function pickOff(dt){ RF.hush=Math.max(0,RF.hush-dt); var b=null, bd=27, near=99; if(!W.zmode)o.dead().forEach(function(z){ if(!z.alive)return; var l=Math.hypot(z.x-D.x,z.z-D.z); near=Math.min(near,l); if(o.holds(z))l-=20; if(l<bd&&clear(z)){ bd=l; b=z; } });
  if(near<27)RF.calm=3.5; else RF.calm-=dt; var was=RF.on; RF.on=RF.calm>0; if(RF.on&&!was){ RF.cool=1.5; woof(1); if(RF.told!==W.dayCount&&W.mode==='play'){ RF.told=W.dayCount; toast('“Stay by the fire.” The Drifter puts his guitar by and picks up the Winchester.',4); } }
  RF.w=clamp(RF.w+(RF.on?dt/0.8:-dt/0.9),0,1); if(RF.armed!==(RF.w>0.4))arm(RF.w>0.4); if(b!==RF.tgt){ RF.tgt=b; RF.cool=Math.max(RF.cool,0.45); }
  var go=b&&RF.w>=1; if(b){ RF.yaw+=wrap(Math.atan2(b.x-D.x,b.z-D.z)-RF.yaw)*ease(7,dt); RF.pit+=(Math.atan2(groundH(b.x,b.z)+1.68*b.k-(groundH(D.x,D.z)+1.50),Math.max(1,Math.hypot(b.x-D.x,b.z-D.z)))-RF.pit)*ease(9,dt); } else if(!RF.on)RF.yaw+=wrap(0-RF.yaw)*ease(5,dt);
  RF.up+=((go?1:0)-RF.up)*ease(6,dt); RF.kick*=Math.exp(-7*dt); if(RF.lev>0)RF.lev=Math.max(0,RF.lev-dt/0.55); RF.cool-=dt;
  if(go&&RF.up>0.93&&RF.cool<=0&&Math.abs(wrap(Math.atan2(b.x-D.x,b.z-D.z)-RF.yaw))<0.06)RF.fire=b; }
function crack(z,d){ var m=gunH.userData.m, l=Math.hypot(z.x-D.x,z.z-D.z), sx=(z.x-D.x)/l, sz=(z.z-D.z)/l, near=clamp(1.15-d/90,0.12,1), i; RF.fire=null; RF.cool=rnd(1.25,1.8); RF.kick=1; RF.lev=1; RF.shots++; g.updateWorldMatrix(true,true); v1.fromArray(m.muzzle).applyMatrix4(m.g.matrixWorld);
  K.puff(v1.x+sx*0.12,v1.y,v1.z+sz*0.12,sx*2,0,sz*2,0.10,0.9,0.07,0xffe08a,1,1,0); for(i=0;i<4;i++)K.puff(v1.x+sx*0.1*i,v1.y,v1.z+sz*0.1*i,sx*rnd(0.6,2.2),rnd(0.1,0.5),sz*rnd(0.6,2.2),0.09,0.55,rnd(0.8,1.6),0xc8c4bc,0.40,0,0.10);
  W.sfx.gun(0.95*near,1.12); noise(0.55,0.09*near,520,'lowpass',0.45); noise(0.03,0.10*near,2400,'bandpass',0.32); noise(0.03,0.09*near,1900,'bandpass',0.55);
  if(R()<0.82-Math.max(0,l-14)*0.018){ RF.kills++; if(++RF.bag>=4){ RF.bag=0; RF.hush=50; } o.drop(z,sx,sz,R()<0.6); } else W.burstAt(z.x+sx*1.5,groundH(z.x+sx*1.5,z.z+sz*1.5)+0.1,z.z+sz*1.5,0x8a6a44,5,2); }
function rifleArms(){ var u=ease2(RF.up), pit=mix(-0.62,RF.pit,u)+RF.kick*0.09*u, k=RIDER.K, m=gunH.userData.m, by=p.hips.position.y-hip0; v1.set(0,Math.sin(pit),Math.cos(pit)); RIDER.aimed(mix(0.55,0,u),pit,0,q1); v1.x=Math.sin(mix(0.55,0,u))*Math.cos(pit); v1.z*=Math.cos(mix(0.55,0,u));
  var x=mix(-0.17,-0.125*k,u), y=mix(1.12,1.425*k-0.035,u)+by, z=mix(0.17,0.10*k,u), f=mix(0.10,0.285,u)-RF.kick*0.05; x+=v1.x*f; y+=v1.y*f; z+=v1.z*f; grip('R',x,y,z,q1); q2.copy(q1).multiply(qy); grip('L',x+v1.x*0.27,y+v1.y*0.27-0.012,z+v1.z*0.27,q2); if(m&&m.lever)m.lever.rotation.x=levR+LEVS*Math.sin(clamp((1-RF.lev)*1.25-0.12,0,1)*PI)*(RF.lev>0?1:0); }
function ease2(u){ return u*u*(3-2*u); } var hip0=p.hips.position.y, levR=gunH.userData.m.lever?gunH.userData.m.lever.rotation.x:0, LEVS=1.0;

function sitHim(dt,d){ pickOff(dt); if(RF.w>0)return riseUp(dt,d); D.x=D.cx; D.z=D.cz-1.72; var y=groundH(D.x,D.z); g.position.set(D.x,y-0.46,D.z); g.rotation.y=0; RIDER.stand(p); p.legL.rotation.set(-1.42,0.14,0.10); p.legR.rotation.set(-1.42,-0.14,-0.10); p.kneL.rotation.x=1.36; p.kneR.rotation.x=1.24; p.body.rotation.x=0.18+0.012*Math.sin(W.T*1.3); p.head.rotation.x=-0.06+0.03*Math.sin(W.T*0.5); p.head.rotation.y=d<16?clamp(Math.atan2(P.x-D.x,P.z-D.z),-1.0,1.0):0.2*Math.sin(W.T*0.23); var pl=song.live, fr=0.47+0.05*Math.sin(song.fret); song.hand+=((pl?song.beat*0.022:0)-song.hand)*ease(18,dt); hand('L',0.0+fr,-0.045,0.045); hand('R',-0.045,0.055+song.hand,0.105); RIDER.open(p,'R',0.45,0.5); RIDER.open(p,'L',0.30,0.3); g.userData.pose();
  h.g.position.set(D.cx-4.6,groundH(D.cx-4.6,D.cz-3.2),D.cz-3.2); h.g.rotation.y=0.8; W.animHorse(h,0,dt,false); }
function riseUp(dt,d){ var w=ease2(RF.w), n=1-w; D.x=D.cx; D.z=D.cz-mix(1.72,1.22,w); g.position.set(D.x,groundH(D.x,D.z)-0.46*n,D.z); g.rotation.y=RF.yaw*w; RIDER.stand(p); p.legL.rotation.set(mix(-0.16,-1.42,n),0.14,0.10); p.legR.rotation.set(mix(0.12,-1.42,n),-0.14,-0.10); p.kneL.rotation.x=mix(0.14,1.36,n); p.kneR.rotation.x=mix(0.06,1.24,n); p.body.rotation.x=0.18+0.22*Math.sin(w*PI)-0.10*w-RF.kick*0.05*w; p.head.rotation.x=0.04*RF.up; p.head.rotation.z=-0.14*RF.up;
  if(RF.armed)rifleArms(); else { hand('L',0.47,-0.045,0.045); hand('R',-0.045,0.055,0.105); } g.userData.pose(); if(RF.fire)crack(RF.fire,d); h.g.position.set(D.cx-4.6,groundH(D.cx-4.6,D.cz-3.2),D.cz-3.2); h.g.rotation.y=0.8; W.animHorse(h,0,dt,false); }
function dogStep(dt,d){ var tx, tz, top=Math.max(5,D.v*1.15), sit=false, face=null, hold=false, bd=Math.hypot(P.x-B.x,P.z-B.z);
  if(scent.on){ scent.t+=dt; tx=scent.x; tz=scent.z; top=8.5; if(!scent.dig&&bd>24){ hold=true; face=Math.atan2(P.x-B.x,P.z-B.z); B.bark-=dt*2; }
    if(Math.hypot(tx-B.x,tz-B.z)<0.8){ if(!scent.dig)woof(1); scent.dig+=dt; if(R()<dt*20)W.burstAt(B.x+Math.sin(B.ry)*0.7,groundH(B.x,B.z)+0.1,B.z+Math.cos(B.ry)*0.7,0x8a6a44,2,1.6); if(scent.dig>1.6&&!chest.visible){ var cx=B.x+Math.sin(B.ry)*0.95, cz=B.z+Math.cos(B.ry)*0.95; chest.position.set(cx,groundH(cx,cz),cz); chest.visible=true; }
      if(chest.visible&&bd<4.5&&W.mode==='play'){ scent.on=false; D.box=14; var pay=5+((R()*6)|0); W.setMoney(pay); toast('The dog has dug up a strongbox: $'+pay+'. He takes his share in ear scratches.',5); } }
    if(scent.t>160||W.mode==='passout'||W.zmode){ scent.on=false; if(W.mode==='play')toast('The dog has lost interest and gone back to the Drifter.',4); } }
  else if(D.st==='camp'){ tx=D.cx-1.45; tz=D.cz-1.0; sit=!RF.on; if(RF.on)B.bark-=dt*3; face=RF.on&&RF.tgt?Math.atan2(RF.tgt.x-B.x,RF.tgt.z-B.z):d<16?Math.atan2(P.x-B.x,P.z-B.z):0.9; }
  else { var c=Math.cos(D.ry), s=Math.sin(D.ry); tx=D.x+c*2.0+s*0.8; tz=D.z-s*2.0+c*0.8; sit=D.v<0.3; if(sit&&d<24)face=Math.atan2(P.x-B.x,P.z-B.z); }
  var ex=tx-B.x, ez=tz-B.z, l=Math.hypot(ex,ez); if(!scent.on&&l>8)top=Math.max(top,12); if(!scent.on&&l>130){ B.x=tx; B.z=tz; l=0; }
  var v=!hold&&l>0.3?Math.min(top,l*3.2):0; B.v+=(v-B.v)*ease(8,dt); if(v>0){ var st=Math.min(l,B.v*dt); B.x+=ex/l*st; B.z+=ez/l*st; if(v>0.5)B.ry+=wrap(Math.atan2(ex,ez)-B.ry)*ease(8,dt); } else if(face!=null)B.ry+=wrap(face-B.ry)*ease(4,dt);
  B.ph+=B.v*dt*(B.v>6?1.9:2.9); var am=Math.min(0.75,B.v*0.16), q=Math.sin(B.ph)*am, run=B.v>6; if(run){ dl[0].rotation.x=dl[1].rotation.x=q; dl[1].rotation.x=Math.sin(B.ph+0.5)*am; dl[2].rotation.x=-q; dl[3].rotation.x=-Math.sin(B.ph+0.5)*am; } else { dl[0].rotation.x=dl[3].rotation.x=q; dl[1].rotation.x=dl[2].rotation.x=-q; }
  B.sit=(B.sit||0)+((sit&&B.v<0.5?1:0)-(B.sit||0))*ease(6,dt); var u=B.sit, y=groundH(B.x,B.z); dg.position.set(B.x-Math.sin(B.ry)*0.10*u,y-0.045*u+(run?Math.abs(Math.sin(B.ph))*0.07:0),B.z-Math.cos(B.ry)*0.10*u); dg.rotation.set(-0.42*u,B.ry,0); if(u>0.01){ dl[0].rotation.x+=0.42*u; dl[1].rotation.x+=0.42*u; dl[2].rotation.x-=0.95*u; dl[3].rotation.x-=0.95*u; }
  if(scent.on&&scent.dig>0){ q=Math.sin(W.T*21)*0.6; dl[0].rotation.x=-0.5+q; dl[1].rotation.x=-0.5-q; dog.nk=0.5; } else dog.nk=(scent.on?0.30:0.05*Math.sin(W.T*0.9))+0.30*u; dog.t0=0.45+(bd<14?0.35*Math.sin(W.T*15):0.08*Math.sin(W.T*2));
  B.bark-=dt; if(B.bark<=0){ B.bark=rnd(10,24); if(bd<75&&!open)woof(clamp(1.1-bd/75,0.1,1)); } }

V.update=function(dt){ var d=Math.hypot(P.x-D.x,P.z-D.z), e, want=2.1, i; if(open&&W.mode!=='shop'){ open=false; say.style.display='none'; }
  if(D.box>0){ D.box-=dt; if(D.box<=0)chest.visible=false; } if(!race.on&&flag.visible&&Math.hypot(P.x-flag.position.x,P.z-flag.position.z)>60)flag.visible=false;
  if(!race.on&&!scent.on&&!open){ if(W.isNight&&D.st==='ride')bed(); else if(!W.isNight&&D.st==='camp')rise(); }
  if(D.st==='ride'){
    if(race.on){ if(W.mode==='passout'||W.zmode||W.isNight&&d>300){ race.on=false; flag.visible=false; W.banner(''); if(W.mode==='count')W.mode='play'; }
      else if(race.cd>0){ want=0; race.cd-=dt; i=Math.ceil(race.cd); if(i!==race.n){ race.n=i; if(i>0&&i<4){ W.banner(String(i)); tone(500,0.08,'square',0.05); } else if(i<=0){ W.banner('GO!'); W.sfx.bell(); W.mode='play'; race.go=0.9; } } }
      else { if(race.go>0){ race.go-=dt; if(race.go<=0)W.banner(''); } want=race.v; if(Math.hypot(P.x-race.x,P.z-race.z)<7)over(true); else if(D.s>=race.to)over(false); else if(!W.mount)over(false,'You came off mid-race. The Drifter keeps your $3.'); } }
    else if(D.away>0){ D.away-=dt; want=5; }
    else if(open||scent.on||d<17&&!W.zmode){ want=0; if(d<17&&!D.met){ D.met=1; D.tip=1.6; } } if(d>60)D.met=0;
    D.v+=(want-D.v)*ease(race.on?1.5:1.8,dt); if(want===0&&D.v<0.06)D.v=0; D.s+=D.v*dt; if(!race.on&&D.s>LEN)D.s-=LEN; e=at(D.s); D.x=e[0]; D.z=e[1]; D.ry+=wrap(e[2]-D.ry)*ease(4,dt); if(d>900&&!D.init||!D.init){ D.ry=e[2]; D.init=1; B.x=D.x+2; B.z=D.z; }
    if(d<620)rideHim(dt,D.v,d); }
  else { if(d<620)sitHim(dt,d); if(d<260){ var f=dt*(S.Q.simple?12:26); if(R()<f)K.puff(D.cx+rnd(-0.17,0.17),D.cy+0.20,D.cz+rnd(-0.17,0.17),0,rnd(0.7,1.5),0,0.13,-0.09,rnd(0.4,0.8),R()<0.5?0xff8a2a:0xffc24a,0.85,1,0.5); if(R()<f*0.09)K.puff(D.cx,D.cy+1.0,D.cz,rnd(-0.1,0.1),rnd(0.8,1.3),rnd(-0.1,0.1),0.18,0.40,rnd(2.5,4),0x8a8078,0.20,0,0.1); if(d<30&&R()<dt*2.2)noise(0.03,0.05*clamp(1.2-d/25,0.05,1),2600,'bandpass'); }
    o.dead().forEach(function(z){ if(!z.alive)return; var a=z.x-D.cx, b=z.z-D.cz, l=Math.hypot(a,b)||0.01; if(l<11){ z.x=D.cx+a/l*11; z.z=D.cz+b/l*11; } }); }
  play(d); g.visible=d<620; thing.x=D.x; thing.z=D.z; dogStep(dt,d);
  // sundown, from a long way off
  var on=D.st==='ride'&&!race.on&&dusk(); if(on!==h2.g.visible&&(!on||d>70)){ h2.g.visible=on; if(on)D.seen=0; } if(h2.g.visible){ if(d<170)D.seen=1; e=at(D.s-9); h2.g.position.set(e[0],groundH(e[0],e[1]),e[1]); h2.g.rotation.y=e[2]; W.animHorse(h2,D.v,dt,false); m2.position.y=1.2+h2.bob; if(d<40)h2.g.visible=false; } if(W.isNight)D.seen=0; };
V.fire=function(){ return D.st==='camp'?{x:D.cx,z:D.cz}:null; }; V.RF=RF; V.hush=function(){ return RF.hush>0&&V.near(30); }; V.near=function(r){ return D.st==='camp'&&Math.hypot(P.x-D.cx,P.z-D.cz)<r; }; V.pos=function(){ return D; }; V.D=D; V.B=B; V.race=race; V.scent=scent; V.at=at; V.len=function(){ return LEN; }; V.MEM=MEM; V.act=function(i){ MENU.act(i); }; V.hail=hail; V.TR=TR; return V; };
})(window);
