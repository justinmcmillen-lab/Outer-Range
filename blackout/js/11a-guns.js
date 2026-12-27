/* ============================================================
   11a. GUNS - the irons out of Outer Range, built by the same
   code that builds them there, then dressed for this light
   ============================================================ */
{
  const PI = Math.PI, THREE = window.THREE, m_ = (c, g) => ({ c, g });
  const M = { blue: m_(0x343d4e, .55), blueF: m_(0x343d4e, .55), nickel: m_(0xa4aab0, .90), nickelF: m_(0xa4aab0, .90), brass: m_(0xd2a43c, .88), caseH: m_(0x6d6a74, .60), dark: m_(0x111318, .1), wood: m_(0x6b371a, .22), wood2: m_(0x80502c, .22), engr: m_(0x3f4a5e, .60), linen: m_(0xe2d6b4, 0), stag: m_(0xcbb898, .12), lead: m_(0x8a8d92, .3), copper: m_(0xb87333, .88) };
  const metal = c => m_(c, .9);
  function box(w, h, d, c, x, y, z, par) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c); m.position.set(x, y, z); par.add(m); return m; }
  function cyl(rt, rb, h, c, x, y, z, par, seg) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), c); m.position.set(x, y, z); par.add(m); return m; }
  const ballGeo = new THREE.SphereGeometry(1, 12, 9);
function tube(r,len,m,x,y,z,par,seg){ var t=cyl(r,r,len,m,x,y,z,par,seg||14); t.rotation.x=PI/2; return t; }
function octTube(r,len,m,x,y,z,par){ var t=cyl(r,r,len,m,x,y,z,par,8); t.rotation.order='XYZ'; t.rotation.x=PI/2; t.rotation.y=PI/8; return t; }   // flat on top
// a part drawn as a side profile: points are [forward, up] in metres, extruded to a thickness across the gun
function prof(pts,th,m,par,x,bev){ var s=new THREE.Shape(), i; s.moveTo(pts[0][0],pts[0][1]); for(i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);
  var b=bev===undefined?Math.min(0.0025,th*0.2):bev, d=Math.max(0.0005,th-2*b), geo=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:6});
  geo.rotateY(PI/2); geo.translate(-d/2+(x||0),0,0); var mesh=new THREE.Mesh(geo,m); par.add(mesh); return mesh; }
function ring(cf,cu,rf,ru,w,th,m,par,x){ var s=new THREE.Shape(); s.absellipse(cf,cu,rf,ru,0,PI*2,false); var hole=new THREE.Path(); hole.absellipse(cf,cu,rf-w,ru-w,0,PI*2,true); s.holes.push(hole);
  var geo=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:false,curveSegments:18}); geo.rotateY(PI/2); geo.translate(-th/2+(x||0),0,0); var mesh=new THREE.Mesh(geo,m); par.add(mesh); return mesh; }
function screw(x,y,z,par,r){ var s=cyl(r||0.0035,r||0.0035,0.002,M.nickel,x,y,z,par,8); s.rotation.z=PI/2; return s; }
function cartridge(par,len,r){ var g=new THREE.Group(); par.add(g); tube(r,len,M.brass,0,0,0,g,10); tube(r*1.18,0.002,M.brass,0,0,len/2,g,10); var b=new THREE.Mesh(ballGeo,M.lead); b.scale.set(r*0.95,r*0.95,r*1.5); b.position.z=-len/2; g.add(b); g.visible=false; return g; }

function buildRevolver(o){
  var g=new THREE.Group(), s=o.steel, cy=0.02, R=o.cylR, cl=o.cylLen, bl=o.barLen, bR=o.barR, by=cy+R*0.55, zf=-cl/2, sc=o.scale||1, rc=R*0.6, ch=[], i;
  var fr=o.frame, ft=R*0.78, gs=o.gripLen/0.2, open=!o.strap, B=cy-R;            // B: the line of the frame under the cylinder
  var top=new THREE.Group(); g.add(top);                                      // everything that tips with the barrel on a top-break
  var hingeY=B-0.012, hinge=null;
  if(o.type==='scho'){ hinge=new THREE.Group(); hinge.position.set(0,hingeY,zf); g.add(hinge); top.position.set(0,-hingeY,-zf); hinge.add(top); }
  // cylinder
  var cg=new THREE.Group(); cg.position.set(0,cy,0); top.add(cg);
  tube(R,cl,o.engr?M.engr:s,0,0,0,cg,28); tube(R*0.92,0.012,s,0,0,cl/2-0.004,cg,28);
  var capZ=cl/2+0.006;
  for(i=0;i<6;i++){ var a=i*PI/3, a2=a+PI/2, cx=Math.cos(a2), sy=Math.sin(a2);
    if(o.flute){ var fl=box(0.016,0.012,cl*0.62,M.dark,Math.cos(a)*R*0.97,Math.sin(a)*R*0.97,-cl*0.06,cg); fl.rotation.z=a; }
    else { var sn=box(0.008,0.008,0.012,M.dark,Math.cos(a)*R*0.99,Math.sin(a)*R*0.99,cl/2-0.02,cg); sn.rotation.z=a; }     // cylinder stop notches
    tube(R*0.27,0.004,M.dark,cx*rc,sy*rc,zf-0.0005,cg,12);                        // chamber mouth
    var ball=new THREE.Mesh(ballGeo,M.lead); ball.scale.setScalar(R*0.24); if(o.cart)ball.scale.set(R*0.24,R*0.24,R*0.34); ball.position.set(cx*rc,sy*rc,zf+0.006); cg.add(ball);
    if(!o.cart){ tube(0.0045,0.012,M.dark,cx*rc,sy*rc,capZ-0.004,cg,6); box(0.006,0.01,0.008,s,Math.cos(a2+PI/6)*rc,Math.sin(a2+PI/6)*rc,cl/2+0.002,cg); }   // nipple, and the safety pin between
    var cap=tube(o.cart?R*0.29:0.0085,o.cart?0.005:0.012,o.cart?M.brass:M.copper,cx*rc,sy*rc,capZ,cg,10);
    ch.push({ball:ball,cap:cap,cx:cx,sy:sy,loaded:true}); }
  // frame, drawn in profile
  var rear=-cl/2;
  prof([[cl/2+0.008,B-0.03],[cl/2+0.008,B+0.004],[rear+0.004,B+0.004],[rear+0.002,cy+R*0.72],[rear-0.016,cy+R+0.006],[rear-0.036,cy+R+0.004],[rear-0.052,cy+R*0.45],[rear-0.064,B+0.012],[rear-0.062,B-0.026],[rear-0.02,B-0.034]],ft,fr,g);
  var shield=tube(R*1.02,0.014,fr,0,cy,cl/2+0.012,g,28);                     // recoil shield behind the cylinder
  if(o.strap){ var stp=[[cl/2+0.012,cy+R+0.002],[cl/2+0.012,cy+R+0.016],[rear-0.03,cy+R+0.016],[rear-0.04,cy+R+0.004]]; prof(stp,ft*0.82,fr,o.type==='scho'?top:g); box(0.004,0.004,0.02,M.dark,0,cy+R+0.017,cl/2+0.01,g); }  // top strap with its sighting groove
  // barrel
  var bar=new THREE.Group(); top.add(bar);
  if(o.oct)octTube(bR,bl,o.steelF,0,by,zf-bl/2,bar); else tube(bR,bl,s,0,by,zf-bl/2,bar,20);
  tube(bR*0.42,0.002,M.dark,0,by,zf-bl-0.0005,bar,12);                       // the bore
  if(open){ prof([[cl/2,by-bR*0.4],[cl/2+0.075,by-bR*0.4],[cl/2+0.068,by-bR-0.028],[cl/2+0.02,B+0.004],[cl/2,B+0.004]],ft*0.92,s,bar);   // barrel lug
    var wg=box(ft*1.35,0.007,0.013,s,0,by-bR-0.008,zf-0.024,bar); screw(ft*0.68,by-bR-0.008,zf-0.024,bar,0.0028); }   // the barrel wedge, through both sides
  else prof([[cl/2,by+bR*0.6],[cl/2+0.03,by+bR*0.6],[cl/2+0.03,by-bR-0.006],[cl/2+0.012,B+0.004],[cl/2,B+0.004]],ft*0.92,fr,bar);
  if(o.sightBlade) box(0.004,0.012,0.022,o.sight||s,0,by+bR+0.006,zf-bl+0.014,bar);
  else { var fsg=cyl(0.0012,0.0035,0.011,o.sight||M.brass,0,by+bR+0.005,zf-bl+0.012,bar,8); }
  if(o.type==='scho'){ box(0.012,0.008,bl,s,0,by+bR+0.003,zf-bl/2,bar); box(ft*0.7,0.012,0.02,s,0,cy+R+0.018,cl/2+0.016,bar); }   // rib, and the latch on the top strap
  // loading lever and rammer
  var uy=by-bR-0.012, lev=null, plunger=null, plZ=zf-0.034;
  if(o.lever==='hinged'||o.lever==='creeping'||o.lever==='web'){
    lev=new THREE.Group(); lev.position.set(0,uy,zf-0.07); bar.add(lev);
    if(o.lever==='hinged'){ var Ll=bl*0.6; prof([[0,0.006],[Ll,0.004],[Ll+0.008,-0.002],[Ll,-0.008],[0.012,-0.008],[0,-0.004]],0.011,s,lev); box(0.012,0.014,0.016,s,0,-0.002,-Ll+0.004,lev); }
    else if(o.lever==='creeping'){ prof([[0,0.008],[bl*0.32,0.006],[bl*0.34,-0.004],[bl*0.3,-0.012],[0.01,-0.012]],0.014,s,lev); tube(0.0075,bl*0.34,s,0,-0.002,-bl*0.48,lev,8); }
    else { prof([[0.02,by-uy+0.0],[bl*0.5,0.002],[bl*0.5,-0.008],[0.02,-0.012]],0.011,fr,lev,0,0.001); tube(0.0075,bl*0.62,s,0,-0.012,-bl*0.33,lev,8); }
    box(0.012,0.03,0.014,s,0,-0.012,0.012,lev);
    plunger=tube(R*0.21,0.05,s,0,cy-rc,plZ,bar,10); }
  var ejector=null, gate=null;
  if(o.lever==='ejector'){ tube(0.0105,bl*0.66,s,0.021,by-0.018,zf-bl*0.35,bar,10); ejector=new THREE.Group(); ejector.position.set(0.021,by-0.018,zf-bl*0.68); bar.add(ejector); tube(0.004,0.06,s,0,0,0.03,ejector,6); box(0.008,0.012,0.012,s,0.004,0,0,ejector); }
  if(o.cart&&o.type==='saa'){ gate=new THREE.Group(); gate.position.set(R*0.66,cy+Math.sin(-PI/6)*rc-0.012,cl/2+0.02); g.add(gate); box(0.014,0.024,0.006,fr,0,0.012,0,gate); }
  var star=null; if(o.type==='scho'){ star=new THREE.Group(); star.position.set(0,0,cl/2+0.001); cg.add(star); tube(R*0.82,0.004,s,0,0,0,star,6); }
  // hammer: pivots behind the cylinder; 0.5 is down, more is cocked
  var hm=new THREE.Group(); hm.position.set(0,B+0.012,cl/2+0.034); g.add(hm); var hi=new THREE.Group(); hi.rotation.x=-0.5; hm.add(hi);
  prof([[0.006,-0.006],[0.012,0.054],[0.005,0.072],[-0.012,0.079],[-0.036,0.093],[-0.043,0.085],[-0.02,0.064],[-0.013,0.0]],0.012,o.hammerM||fr,hi);
  for(i=0;i<4;i++){ var ck=box(0.013,0.0025,0.003,M.dark,0,0.078+i*0.0032,-0.022-i*0.005,hi); ck.rotation.x=-0.55; }   // checkered spur
  hm.rotation.x=0.5;
  // trigger, trigger guard, grip and straps
  if(o.squareGuard) prof([[rear+0.03,B-0.002],[rear+0.03,B-0.05],[rear+0.012,B-0.07],[rear-0.045,B-0.072],[rear-0.05,B-0.066],[rear-0.044,B-0.06],[rear+0.005,B-0.06],[rear+0.019,B-0.046],[rear+0.019,B-0.002]],0.011,o.guard,g);
  else ring(rear-0.008,B-0.032,0.04,0.034,0.0075,0.011,o.guard,g);
  prof([[rear+0.006,B-0.016],[rear+0.01,B-0.042],[rear+0.002,B-0.062],[rear-0.004,B-0.06],[rear+0.001,B-0.042],[rear-0.004,B-0.016]],0.006,s,g,0,0.0008);
  var F0=rear-0.06, U0=B-0.022, k=gs, gp=[[0.03,0],[0.026,-0.05],[0.014,-0.1],[0.002,-0.148],[-0.002,-0.172],[-0.028,-0.186],[-0.058,-0.181],[-0.062,-0.15],[-0.05,-0.1],[-0.036,-0.05],[-0.022,-0.016],[0.0,0.012]].map(function(p){ return [F0+p[0]*(p[1]<-0.02?k:1),U0+p[1]*k]; });
  prof(gp,ft*1.12,o.gripM||M.wood,g);
  var back=gp.slice(5,12), bs=back.concat(back.slice().reverse().map(function(p){ return [p[0]-0.006,p[1]-0.002]; }));
  prof(bs,ft*0.92,o.back||o.guard,g,0,0.001);
  var fs=gp.slice(0,5), fsp=fs.concat(fs.slice().reverse().map(function(p){ return [p[0]+0.005,p[1]]; }));
  prof(fsp,ft*0.92,o.guard,g,0,0.001);
  screw(ft/2+0.0012,B-0.01,cl/2+0.014,g); screw(ft/2+0.0012,B-0.012,-cl/2+0.02,g); screw(-ft/2-0.0012,B-0.01,cl/2+0.014,g); screw(ft*0.56,U0-0.06*k,-(F0-0.03),g,0.003); screw(-ft*0.56,U0-0.06*k,-(F0-0.03),g,0.003);
  g.scale.setScalar(sc);
  return {g:g,cyl:cg,cy:cy,ch:ch,rc:rc,zf:zf,capZ:capZ,lev:lev,levL:bl*(o.lever==='web'?0.5:0.58),plunger:plunger,plZ:plZ,hammer:hm,cmx:Math.cos(-PI/6)*rc,cmy:cy+Math.sin(-PI/6)*rc,cart:!!o.cart,
    gate:gate,ejector:ejector,ej0:ejector?ejector.position.z:0,hinge:hinge,star:star,top:top,R:R,cl:cl,sy:(by+bR+(o.sightBlade?0.012:0.0105))*sc,guard:[0,(B-0.031)*sc,(cl/2+0.010)*sc],mass:[0,0.012*sc,(zf-bl*0.12)*sc],muzzle:[0,by*sc,(zf-bl-0.02)*sc]};
}
function buildWinchester(){
  var g=new THREE.Group(), y0=0.02, i;
  prof([[0.07,0.042],[0.07,-0.034],[0.03,-0.05],[-0.065,-0.05],[-0.1,-0.032],[-0.112,0.016],[-0.096,0.042]],0.04,M.blue,g);                    // receiver
  prof([[0.05,0.032],[0.05,-0.03],[-0.05,-0.03],[-0.05,0.032]],0.043,M.blue,g,0,0.0012);                                                          // side plates
  [[0.02,0.0],[-0.03,0.01],[-0.02,-0.025]].forEach(function(p){ screw(0.0228,p[1],-p[0],g); screw(-0.0228,p[1],-p[0],g); });
  var cover=box(0.03,0.006,0.06,M.blue,0,0.046,0.04,g);                                                                                          // dust cover
  var gate=new THREE.Group(); gate.position.set(0.0225,-0.016,-0.03); g.add(gate); box(0.003,0.02,0.032,M.blue,0,0,0,gate);                      // the loading gate, right side
  octTube(0.0145,0.6,M.blueF,0,y0,-0.37,g); tube(0.006,0.002,M.dark,0,y0,-0.671,g,10);
  tube(0.0108,0.54,M.blue,0,-0.012,-0.34,g,12); tube(0.0118,0.012,M.blue,0,-0.012,-0.61,g,12);                                                 // magazine tube and its end cap
  box(0.036,0.012,0.022,M.blue,0,-0.002,-0.6,g);
  prof([[0.07,0.006],[0.3,0.006],[0.3,-0.026],[0.07,-0.03]],0.038,M.wood2,g); tube(0.019,0.014,M.blue,0,-0.006,-0.305,g,14);                    // forend and forend cap
  box(0.003,0.012,0.012,M.brass,0,y0+0.019,-0.65,g);
  var rs=box(0.024,0.012,0.006,M.blue,0,y0+0.019,-0.24,g); box(0.008,0.006,0.006,M.dark,0,y0+0.026,-0.24,g);                                 // buckhorn rear sight
  prof([[-0.1,0.034],[-0.1,-0.044],[-0.17,-0.06],[-0.43,-0.135],[-0.452,-0.128],[-0.458,-0.06],[-0.452,0.028],[-0.32,0.046],[-0.17,0.034]],0.04,M.wood2,g);   // stock
  prof([[-0.448,0.03],[-0.462,0.015],[-0.47,-0.05],[-0.462,-0.128],[-0.45,-0.136],[-0.456,-0.06],[-0.452,0.0]],0.042,M.blue,g,0,0.001);           // crescent butt plate
  box(0.012,0.004,0.18,M.blue,0,-0.046,0.12,g);
  var lever=new THREE.Group(); lever.position.set(0,-0.048,-0.045); g.add(lever);
  prof([[0,0.004],[-0.12,0.0],[-0.124,-0.012],[0.004,-0.01]],0.011,M.blue,lever,0,0.001);
  ring(-0.145,-0.024,0.032,0.024,0.0065,0.011,M.blue,lever); box(0.011,0.008,0.02,M.blue,0,-0.005,0.12,lever);
  prof([[-0.06,-0.044],[-0.058,-0.066],[-0.066,-0.08],[-0.072,-0.078],[-0.066,-0.062],[-0.068,-0.044]],0.006,M.blue,g,0,0.0008);               // trigger
  var hm=new THREE.Group(); hm.position.set(0,0.005,0.095); g.add(hm); var hi=new THREE.Group(); hi.rotation.x=-0.5; hm.add(hi);
  prof([[0.006,-0.004],[0.01,0.04],[-0.004,0.054],[-0.03,0.062],[-0.034,0.055],[-0.014,0.042],[-0.01,0.0]],0.011,M.caseH,hi); hm.rotation.x=0.5;
  var round=cartridge(g,0.034,0.0058);
  return {g:g,cyl:null,lever:lever,gate:gate,cover:cover,hammer:hm,round:round,muzzle:[0,y0,-0.69]};
}
function buildSharps(){
  var g=new THREE.Group(), y0=0.02;
  prof([[0.06,0.036],[0.06,-0.05],[-0.06,-0.052],[-0.085,-0.022],[-0.085,0.032],[-0.04,0.046],[0.03,0.046]],0.045,M.caseH,g);                 // receiver
  var block=new THREE.Group(); g.add(block); box(0.036,0.07,0.034,M.caseH,0,-0.004,-0.002,block); box(0.03,0.01,0.03,M.dark,0,0.032,-0.002,block);   // falling breech block
  prof([[0.02,0.018],[0.02,-0.03],[-0.1,-0.04],[-0.135,-0.024],[-0.11,0.012]],0.006,M.caseH,g,0.025);                                         // lock plate, right side
  var hm=new THREE.Group(); hm.position.set(0.029,0.0,0.05); g.add(hm); var hi=new THREE.Group(); hi.rotation.x=-0.5; hm.add(hi);
  prof([[0.008,-0.006],[0.012,0.045],[0.0,0.06],[-0.028,0.07],[-0.032,0.062],[-0.012,0.046],[-0.01,0.0]],0.011,M.caseH,hi); hm.rotation.x=0.5;
  tube(0.004,0.012,M.dark,0.029,0.03,-0.012,g,6);                                                                                              // nipple
  tube(0.0172,0.56,M.blue,0,y0,-0.34,g,20); tube(0.0068,0.002,M.dark,0,y0,-0.621,g,10);
  prof([[0.06,0.008],[0.36,0.006],[0.36,-0.026],[0.06,-0.04]],0.042,M.wood2,g); tube(0.0215,0.014,M.blue,0,0.0,-0.3,g,16);                     // forend and barrel band
  box(0.003,0.014,0.012,M.blue,0,y0+0.022,-0.6,g);
  var lad=new THREE.Group(); lad.position.set(0,y0+0.017,-0.12); g.add(lad); box(0.02,0.006,0.05,M.blue,0,0,0,lad); box(0.004,0.04,0.004,M.blue,-0.007,0.02,0.02,lad); box(0.004,0.04,0.004,M.blue,0.007,0.02,0.02,lad); box(0.018,0.006,0.004,M.blue,0,0.04,0.02,lad);   // ladder rear sight
  prof([[-0.085,0.03],[-0.085,-0.034],[-0.15,-0.05],[-0.4,-0.12],[-0.42,-0.118],[-0.42,0.026],[-0.15,0.034]],0.042,M.wood2,g);                  // straight-wrist stock
  box(0.044,0.15,0.008,M.blue,0,-0.046,0.422,g);
  box(0.012,0.012,0.2,M.blue,-0.026,-0.005,0.02,g);                                                                                            // saddle-ring bar, left side
  var rg=new THREE.Mesh(new THREE.TorusGeometry(0.022,0.004,6,14),M.blue); rg.position.set(-0.034,-0.028,-0.04); rg.rotation.y=PI/2; g.add(rg);
  var lever=new THREE.Group(); lever.position.set(0,-0.05,-0.04); g.add(lever);                                                                  // the trigger guard is the breech lever
  ring(-0.06,-0.02,0.05,0.022,0.0065,0.011,M.caseH,lever); prof([[-0.1,-0.01],[-0.16,-0.006],[-0.165,-0.016],[-0.1,-0.024]],0.011,M.caseH,lever,0,0.001);
  prof([[-0.05,-0.05],[-0.048,-0.07],[-0.056,-0.082],[-0.062,-0.08],[-0.056,-0.066],[-0.058,-0.05]],0.006,M.blue,g,0,0.0008);
  var round=new THREE.Group(); g.add(round); tube(0.0095,0.05,M.linen,0,0,0,round,10); var rb=new THREE.Mesh(ballGeo,M.lead); rb.scale.set(0.009,0.009,0.013); rb.position.z=-0.028; round.add(rb); round.visible=false;
  return {g:g,cyl:null,block:block,lever:lever,hammer:hm,round:round,ladder:lad,muzzle:[0,y0,-0.64]};
}
function buildCoachGun(){
  var g=new THREE.Group(), y0=0.012;
  prof([[0.05,0.032],[0.05,-0.036],[-0.05,-0.042],[-0.085,-0.014],[-0.085,0.036],[-0.02,0.04]],0.068,M.caseH,g);                               // action
  [-1,1].forEach(function(sd){ prof([[0.03,0.022],[0.03,-0.024],[-0.11,-0.03],[-0.145,-0.012],[-0.11,0.02]],0.006,M.caseH,g,sd*0.036); });      // side locks
  var hammers=[-1,1].map(function(sd){ var hm=new THREE.Group(); hm.position.set(sd*0.036,0.004,0.06); g.add(hm); var hi=new THREE.Group(); hi.rotation.x=-0.5; hm.add(hi);
    prof([[0.006,-0.006],[0.01,0.042],[0.0,0.058],[-0.026,0.066],[-0.03,0.058],[-0.012,0.044],[-0.01,0.0]],0.009,M.caseH,hi); hm.rotation.x=0.5; return hm; });
  var hinge=new THREE.Group(); hinge.position.set(0,-0.03,-0.05); g.add(hinge); var brl=new THREE.Group(); brl.position.set(0,0.03,0.05); hinge.add(brl);
  tube(0.0178,0.5,M.blue,-0.018,y0,-0.3,brl,20); tube(0.0178,0.5,M.blue,0.018,y0,-0.3,brl,20); box(0.01,0.008,0.5,M.blue,0,y0+0.016,-0.3,brl);
  tube(0.0145,0.002,M.dark,-0.018,y0,-0.551,brl,12); tube(0.0145,0.002,M.dark,0.018,y0,-0.551,brl,12);
  prof([[0.05,-0.012],[0.3,-0.012],[0.3,-0.03],[0.05,-0.036]],0.05,M.wood,brl);                                                                // splinter forend
  var bead=new THREE.Mesh(ballGeo,M.brass); bead.scale.setScalar(0.0032); bead.position.set(0,y0+0.022,-0.54); brl.add(bead);
  var shells=[-1,1].map(function(sd){ var sh=new THREE.Group(); sh.position.set(sd*0.018,y0,-0.048); brl.add(sh); tube(0.0172,0.003,M.brass,0,0,0.0015,sh,14); tube(0.0158,0.06,new THREE.MeshLambertMaterial({color:0x9a2a22}),0,0,-0.03,sh,14); return sh; });
  prof([[-0.085,0.03],[-0.085,-0.03],[-0.16,-0.048],[-0.38,-0.11],[-0.4,-0.106],[-0.4,0.024],[-0.16,0.032]],0.046,M.wood,g);                 // straight English stock
  box(0.048,0.135,0.008,M.blue,0,-0.04,0.402,g);
  ring(-0.035,-0.06,0.05,0.026,0.0065,0.011,M.blue,g); prof([[-0.02,-0.04],[-0.018,-0.064],[-0.026,-0.076],[-0.031,-0.074],[-0.026,-0.06],[-0.028,-0.04]],0.006,M.blue,g,0,0.0008); prof([[-0.05,-0.04],[-0.048,-0.064],[-0.056,-0.076],[-0.061,-0.074],[-0.056,-0.06],[-0.058,-0.04]],0.006,M.blue,g,0,0.0008);
  return {g:g,cyl:null,hinge:hinge,hammers:hammers,hammer:hammers[1],shells:shells,muzzle:[0,y0,-0.57]};
}
function buildKnife(){
  var g=new THREE.Group(), k=new THREE.Group(); g.add(k); k.rotation.set(0.55,0,0.25);
  var blade=prof([[0.0,0.022],[0.17,0.024],[0.215,0.012],[0.255,-0.002],[0.232,-0.016],[0.18,-0.022],[0.0,-0.022]],0.006,M.nickel,k,0,0.0006); blade.position.z=0;   // clip-point blade
  box(0.0062,0.004,0.16,metal(0x9aa2aa),0,0.018,-0.09,k);                                                                                     // false edge
  prof([[0.004,0.038],[0.012,0.038],[0.012,-0.04],[0.004,-0.04]],0.016,M.brass,k);                                                           // crossguard
  prof([[0.0,0.019],[-0.11,0.021],[-0.12,0.014],[-0.12,-0.016],[-0.11,-0.02],[0.0,-0.018]],0.024,M.stag,k);                                 // stag handle
  prof([[-0.112,0.024],[-0.128,0.022],[-0.13,-0.02],[-0.112,-0.022]],0.026,M.brass,k);
  [-0.03,-0.08].forEach(function(f){ screw(0.0125,0,-f,k,0.0028); screw(-0.0125,0,-f,k,0.0028); });
  return {g:g,cyl:null,muzzle:[0,0.1,-0.25]};
}

  // everything that does not move on its own is melted into one piece
  function bake(m) {
    const live = [m.g, m.cyl, m.hammer, ...(m.hammers || []), m.lever, m.hinge, m.lev, ...(m.live || [])].filter((v, i, a) => v && a.indexOf(v) === i); m.g.updateMatrixWorld(true); const by = new Map(live.map(n => [n, []]));
    m.g.traverse(o => { if (!o.isMesh || !o.visible) return; let n = o, vis = true; while (!by.has(n)) { n = n.parent; if (!n.visible) vis = false; } if (vis) by.get(n).push(o); });
    for (const [n, L] of by) { const P = [], N = [], C = [], F = [], inv = n.matrixWorld.clone().invert(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), X = new THREE.Matrix4(); for (const o of L) { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); if (o.material === M.blueF || o.material === M.nickelF) g.computeVertexNormals(); X.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(X); const c = o.material.c ?? o.material.color.getHex(), gl = o.material.g ?? .1, p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(X); P.push(v.x, v.y, v.z); const s = o.material === M.caseH ? .86 + .3 * Math.abs(Math.sin(v.x * 90 + v.y * 130 + v.z * 70)) : o.material === M.wood || o.material === M.wood2 ? .84 + .22 * Math.abs(Math.sin(v.y * 160 + v.z * 9)) : 1; v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(Math.min(255, (c >> 16 & 255) * s), Math.min(255, (c >> 8 & 255) * s), Math.min(255, (c & 255) * s), (o.material.e || 0) * 255); F.push(gl * 255, 0, 0, 0); } o.removeFromParent(); }
      if (!P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setAttribute('aFx', new THREE.BufferAttribute(new Uint8Array(F), 4, true)); const e = new THREE.Mesh(g, VC.mat.live); e.frustumCulled = false; e.layers.enable(1); n.add(e); } return m;
  }
  const R = (o) => () => buildRevolver(o), b = M.blue, f = M.blueF, k = M.caseH, br = M.brass, n = M.nickel;
  const G = [
    { n: 'Colt 1851 Navy', dmg: 51, cap: 6, reload: 1.45, cool: .27, spread: .006, smoke: 3, vol: .85, pitch: 1.25, b: R({ type: 'colt', steel: b, steelF: f, frame: k, guard: br, back: br, oct: true, engr: true, barLen: .53, barR: .0275, cylR: .053, cylLen: .11, lever: 'hinged', gripLen: .23, scale: .72 }) },
    { n: 'Colt 1860 Army', dmg: 69, cap: 6, reload: 1.5, cool: .29, spread: .005, smoke: 3, vol: 1, pitch: 1, b: R({ type: 'colt', steel: b, steelF: f, frame: k, guard: br, back: b, engr: true, barLen: .46, barR: .022, cylR: .058, cylLen: .11, lever: 'creeping', gripLen: .25, scale: .72 }) },
    { n: 'Remington New Army', dmg: 70, cap: 6, reload: 1.0, cool: .29, spread: .0045, smoke: 3, vol: 1, pitch: .97, b: R({ type: 'rem', steel: b, steelF: f, frame: b, guard: br, back: b, oct: true, strap: true, barLen: .46, barR: .024, cylR: .05, cylLen: .11, lever: 'web', gripLen: .24, scale: .72 }) },
    { n: 'Colt Walker', dmg: 150, cap: 6, reload: 1.9, cool: .46, spread: .0035, smoke: 6, vol: 1.35, pitch: .72, pierce: 2, b: R({ type: 'colt', steel: b, steelF: f, frame: k, guard: br, back: br, engr: true, squareGuard: true, barLen: .4, barR: .022, cylR: .042, cylLen: .11, lever: 'hinged', gripLen: .24, scale: 1 }) },
    { n: 'Peacemaker', dmg: 76, cap: 6, reload: 1.35, cool: .24, spread: .0045, smoke: 3, vol: 1.1, pitch: .92, b: R({ type: 'saa', steel: b, steelF: f, frame: k, guard: b, back: b, strap: true, flute: true, sightBlade: true, barLen: .52, barR: .0235, cylR: .057, cylLen: .11, lever: 'ejector', cart: true, gripLen: .24, sight: b, scale: .7 }) },
    { n: 'S&W Schofield', dmg: 72, cap: 6, reload: .75, cool: .24, spread: .005, smoke: 3, vol: 1.05, pitch: .98, b: R({ type: 'scho', steel: n, steelF: M.nickelF, frame: n, guard: n, back: n, strap: true, flute: true, sightBlade: true, barLen: .53, barR: .022, cylR: .06, cylLen: .11, lever: 'none', cart: true, gripLen: .23, sight: n, scale: .68 }) },
    { n: 'Coach gun', dmg: 30, pellets: 9, cone: .062, cap: 2, reload: 1.05, cool: .22, spread: .045, smoke: 6, vol: 1.4, pitch: .6, long: 1, b: buildCoachGun },
    { n: 'Winchester 1873', dmg: 86, cap: 15, reload: 2.0, cool: .34, spread: .0012, smoke: 3, vol: 1.1, pitch: 1.12, long: 1, lv: 1, b: buildWinchester },
    { n: 'Sharps carbine', dmg: 352, cap: 1, reload: 1.25, cool: .3, spread: .0003, smoke: 6, vol: 1.35, pitch: .7, long: 1, pierce: 9, zoom: 1, b: buildSharps },
    { n: 'Bowie knife', melee: 1, b: buildKnife }
  ];
  VC.gunKit = { M, m_, box, cyl, tube, octTube, prof, ring, screw, buildRevolver };
  VC.GUNS = G; VC.buildGuns = () => { for (const d of G) { d.m = d.b(); for (const h of [d.m.round, ...(d.m.shells || [])]) if (h && h.visible !== false && d.m.round === h) h.visible = false; bake(d.m); const s = d.long ? .94 : d.melee ? .85 : .62; d.g = new THREE.Group(); d.m.g.scale.multiplyScalar(s); d.m.g.position.set(0, (d.off ? d.off[0] : d.long ? .03 : d.melee ? .05 : .115) * s, (d.off ? d.off[1] : d.long ? -.14 : d.melee ? -.07 : -.10) * s); d.pv = new THREE.Vector3(...(d.m.guard || [0, -.075, .04])).multiplyScalar(s).add(d.m.g.position); d.ms = new THREE.Vector3(...(d.m.mass || [0, .02, -.05])).multiplyScalar(s).add(d.m.g.position); d.g.add(d.m.g); d.tip = new THREE.Vector3(...d.m.muzzle).multiplyScalar(s).add(d.m.g.position); } };
  VC.HATS=[
 {n:'Drover',price:0,c:0x3a2a1a,band:0x2a1a12,brim:[0.90,0.82],crown:[[0.44,0.10],[0.40,0.10],[0.35,0.09]],crease:1,desc:'The hat you rode in with.'},
 {n:'Black Stetson',price:8,c:0x15151a,band:0x4a4a55,brim:[0.96,0.86],crown:[[0.46,0.12],[0.42,0.12],[0.38,0.11]],crease:1,desc:'Tall, black, and means business.'},
 {n:'Cattleman',price:6,c:0xb8975c,band:0x5a3a1c,brim:[0.88,0.80],crown:[[0.44,0.10],[0.40,0.10],[0.36,0.08]],crease:1,desc:'Tan felt with a tidy crease.'},
 {n:'Sombrero',price:10,c:0xd8c48a,band:0x8a2a22,brim:[1.50,1.42],crown:[[0.40,0.12],[0.35,0.14],[0.28,0.12]],desc:'Shade for you and most of your horse.'},
 {n:'Derby',price:5,c:0x33302e,band:0x15151a,brim:[0.62,0.58],crown:[[0.42,0.09],[0.40,0.09],[0.35,0.06]],desc:'What the gamblers wear.'},
 {n:'Top hat',price:14,c:0x101014,band:0x4a2a2a,brim:[0.70,0.66],crown:[[0.44,0.14],[0.44,0.14],[0.44,0.12]],desc:'The undertaker has one just like it.'},
 {n:'Cavalry kepi',price:7,c:0x3a4a7a,band:0x1a2a4a,brim:[0.46,0.30],crown:[[0.42,0.10],[0.44,0.07]],visor:1,badge:0xc9a23f,desc:'Army blue with a brass badge.'},
 {n:'Ten-gallon',price:12,c:0xe8e2d2,band:0x7a1d12,brim:[0.98,0.88],crown:[[0.46,0.14],[0.44,0.14],[0.42,0.14]],crease:1,desc:'White, and taller than is sensible.'},
 {n:'Bullet-holed slouch',price:-1,c:0x5a5248,band:0x33302e,brim:[0.86,0.78],crown:[[0.42,0.11],[0.38,0.11],[0.33,0.08]],hole:1,desc:'Not for sale. Taken off a man who died twice.'},
 {n:'Preacher\'s flat-brim',price:-1,c:0x18181a,band:0x2a2a2e,brim:[1.02,0.96],crown:[[0.40,0.12],[0.40,0.11]],desc:'Not for sale. Flat, black and sombre.'},
 {n:'Planter\'s straw',price:3,c:0xb99a66,band:0x2a3a5a,kind:2,brim:[1.1,1.04],crown:[[0.42,0.11],[0.38,0.09]],desc:'Woven straw with a blue ribbon. Cool in August.'},
 {n:'Coonskin cap',price:9,c:0x6a5644,band:0x2a2018,kind:11,brim:[0.44,0.44],crown:[[0.46,0.12],[0.42,0.08]],desc:'Fur, with the tail still on it. Your grandfather had one.'},
 {n:'Boss of the Plains',price:9,c:0xb0a690,band:0x3a3028,brim:[0.92,0.86],crown:[[0.44,0.12],[0.44,0.10]],desc:'Stetson\'s first, from 1865: a round, uncreased crown and a flat brim.'},
 {n:'Vaquero\'s bolero',price:11,c:0x141416,band:0x2a2a2e,badge:0xc8ccd0,brim:[1.0,0.94],crown:[[0.42,0.10],[0.41,0.08]],desc:'Black and flat, with a row of silver conchos round the band.'},
 {n:'Feathered slouch',price:12,c:0x5a4632,band:0x8a6a3a,feather:0x3a2a20,brim:[0.92,0.84],crown:[[0.44,0.12],[0.38,0.11]],desc:'Creased brown felt with two turkey feathers in the band.'},
 {n:'Bareheaded',price:0,c:0x3a2616,band:0x3a2616,none:1,brim:[0.01,0.01],crown:[[0.01,0.01]],desc:'Hang it on the peg and let the sun at you.'}];
  VC.FITS=[
 {n:'Trail clothes',price:0,desc:'What you rode in wearing: red shirt, brown vest, dust.',F:{}},
 {n:'Prospector\'s wool',price:9,desc:'Red flannel, sleeves and all, braces and heavy canvas trousers.',F:{shirt:0x9a2c22,pants:0x5c5a50,sash:0x3a2a1c,braces:1,vest:0,scarf:0}},
 {n:'Working cowhand',price:16,desc:'Blue checked shirt, a yellow kerchief and leather chaps down to the boots.',F:{shirt:0x48648c,pants:0x4a4e5a,chapc:0x7a5232,scarfc:0xc89a30,vest:0,chaps:{wing:0.045},kinds:{shirt:9}}},
 {n:'Cavalry blues',price:20,desc:'Dark blue wool with brass down the front, sky-blue trousers and a yellow stripe.',F:{shirt:0xb8b0a0,pants:0x6a86a8,coatc:0x2a3866,trim:0x26345c,sash:0xd8a828,scarfc:0xd8a828,boot:0x1c1816,belt:0x1e1a18,vest:0,stripe:1,coat:{lo:0.985,shut:1,buttons:7,straps:1,lapel:0,cuff:22,collar:22}}},
 {n:'Long duster',price:22,desc:'Tan canvas to the shins, split behind for the saddle and thrown back off the guns.',F:{shirt:0x3a3e46,pants:0x54493c,vestc:0x3c3028,scarfc:0x7a2420,coatc:0x9c8460,trim:0x84704f,coat:{lo:0.34,flare:0.40,lapel:0.24}}},
 {n:'Buckskins',price:24,desc:'Smoked deer hide, fringed at the sleeves, the yoke and the hem.',F:{shirt:0xb0a084,pants:0x8a6238,coatc:0xa87844,trim:0x966a3a,scarfc:0x2c4a5a,vest:0,boot:0x7a5630,coat:{lo:0.90,fringe:1,lapel:0,g:0.022},kinds:{coatc:2,trim:2,pants:2}}},
 {n:'Sheepskin coat',price:25,desc:'Hide out, fleece in. For high passes and January.',F:{shirt:0x5a2a24,pants:0x4c4438,coatc:0x8a5c36,trim:0xe0d4b8,scarfc:0x3a4a3a,vest:0,coat:{lo:0.90,lapel:0.36,g:0.032,sleeve:1.26,cuff:20},kinds:{trim:11,coatc:3}}},
 {n:'Vaquero',price:26,desc:'A short black jacket edged in brass, a white shirt and a red silk sash.',F:{shirt:0xe4dccb,pants:0x3a3740,coatc:0x33303a,trim:0x3a1c1c,sash:0xa8201c,scarfc:0xa8201c,vest:0,sashon:1,boot:0x2a1c14,coat:{lo:1.03,trim:1,lapel:0.14,g:0.022}}},
 {n:'Cardsharp',price:28,desc:'Black frock coat, burgundy brocade vest, and a ribbon tie to look honest in.',F:{shirt:0xe8e2d6,pants:0x34323a,vestc:0x6a1a2a,coatc:0x38353c,trim:0x2c2830,scarfc:0x16141a,scarf:0,tie:1,vest:2,boot:0x18120f,belt:0x241812,coat:{lo:0.56,flare:0.34,buttons:3},kinds:{vestc:12,pants:10}}},
 {n:'Sunday suit',price:30,desc:'Gray pinstripe, three pieces, all of them clean. Nobody will know you.',F:{shirt:0xeae6dc,pants:0x55565c,vestc:0x55565c,coatc:0x50525a,trim:0x484a52,scarfc:0x5a2030,scarf:0,tie:1,vest:2,boot:0x1a1512,belt:0x2a1c14,coat:{lo:0.80,flare:0.30,buttons:3},kinds:{vestc:10,coatc:10,pants:10}}},
 {n:'Regulator',price:32,desc:'Black shirt, black vest, black batwing chaps. The conchos are the only thing that shines.',F:{shirt:0x3c3c42,pants:0x36363c,vestc:0x232328,chapc:0x3a322d,brass:0xc4c8cc,scarfc:0x6a1a18,boot:0x16110f,belt:0x1c1411,chaps:{wing:0.075}}},
 {n:'Lawman',price:34,desc:'A long black coat, a dark vest and a tin star. The star is for show. Mostly.',F:{shirt:0xd4ccbc,pants:0x3a3632,vestc:0x2c2a30,coatc:0x3a3738,trim:0x46403f,scarfc:0x141214,scarf:0,tie:1,vest:2,star:1,badge:0xd0d2d6,boot:0x1c1512,coat:{lo:0.46,flare:0.36,lapel:0.22}}},
 {n:'Undertaker\'s blacks',price:-1,desc:'Not for sale. The dead leave them behind now and then.',F:{shirt:0x9a988e,pants:0x34313a,vestc:0x2c2830,coatc:0x2a272a,trim:0x34203a,scarfc:0x2a1630,scarf:0,tie:1,vest:2,boot:0x120f0d,belt:0x14100e,brass:0x8a8c90,coat:{lo:0.42,flare:0.34,lapel:0.30}}},
 {n:'Red sash outlaw',price:-1,desc:'Not for sale. Out of somebody\'s buried chest, or off somebody\'s back.',F:{shirt:0xd6cbb4,pants:0x4a4440,vestc:0x2a2422,sash:0xb0221a,scarfc:0xb0221a,sashon:1,chapc:0x3a2a20,kinds:{pants:10,vestc:3}}},
 {n:'Wolfskin coat',price:-2,desc:'Not for sale. Kill the werewolf and it is yours to wear.',F:{shirt:0x4a2a24,pants:0x3c342c,coatc:0x6a5e50,trim:0x9a8c78,scarfc:0x3a2a20,scarf:0,vest:0,boot:0x3a2618,coat:{lo:0.62,fur:1,lapel:0.34,g:0.034,sleeve:1.22,cuff:20},kinds:{coatc:11,trim:11}}},
 {n:'Hollow rider\'s duster',price:-2,desc:'Not for sale. Put down all of the Hollow Riders in one night. It is cold on the inside.',F:{shirt:0x26262c,pants:0x2a2a32,vestc:0x202026,scarfc:0x3a4450,coatc:0x2a2a34,trim:0x1c1c24,brass:0x8a949c,boot:0x141214,belt:0x1a1618,vest:2,coat:{lo:0.28,flare:0.56,lapel:0.34,rag:1}}}];
}
