/* ============================================================
   7b. FLESH - the detailed bodies: you, the survivors, and the
   ones who stayed out. Each is a sculpt with its own skin and
   cloth painted on, bent by twenty bones; nothing is recorded,
   every step is worked out as it is taken
   ============================================================ */
{
  const { PI, TAU, clamp, lerp, damp, sstep } = VC, U = VC.U;
  const MAXB = 128, NB = 20, W = NB * 3;
  const Fl = VC.Flesh = { kinds: {}, n: 0, near: 9, mid: 30 };
  const bones = new Float32Array(W * MAXB * 4);

  /* ---- where the joints are when it stands with its arms out ---- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const R = { hips: [0, .95, 0], spine: [0, 1.06, 0], chest: [0, 1.22, 0], neck: [0, 1.47, -.02], head: [0, 1.575, -.005], jaw: [0, 1.643, .014], S: [.17, 1.418, -.012], E: [.372, 1.213, -.02], W: [.548, 1.03, .004], H: [.092, .93, 0], K: [.102, .5, .01], A: [.108, .088, -.022] };
  { const d = nrm(sub(R.W, R.E)); R.F = [R.W[0] + d[0] * .092, R.W[1] + d[1] * .092, R.W[2]]; }
  const mir = (a, s) => [a[0] * s, a[1], a[2]];
  // a basis from a direction and the side it bends to
  const basis = (d, pole) => { let h = cross(d, pole); const l = len(h); h = l < 1e-5 ? [1, 0, 0] : [h[0] / l, h[1] / l, h[2] / l]; const k = cross(d, h); return [d[0], h[0], k[0], d[1], h[1], k[1], d[2], h[2], k[2]]; };
  const limb = (a, b, c, pole, s) => { const p = mir(a, s), q = mir(b, s), r = mir(c, s), d1 = nrm(sub(q, p)), d2 = nrm(sub(r, q)); return { a: p, b: q, c: r, l1: len(sub(q, p)), l2: len(sub(r, q)), B1: basis(d1, pole), B2: basis(d2, pole), d2 }; };
  const ARM = [limb(R.S, R.E, R.W, [0, 0, -1], 1), limb(R.S, R.E, R.W, [0, 0, -1], -1)], LEG = [limb(R.H, R.K, R.A, [0, 0, 1], 1), limb(R.H, R.K, R.A, [0, 0, 1], -1)];
  // ---- 3x3 matrices, rows first
  const mm = (a, b) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; };
  const mmT = (a, b) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c * 3] + a[r * 3 + 1] * b[c * 3 + 1] + a[r * 3 + 2] * b[c * 3 + 2]; return o; };
  const mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const eul = (x, y, z) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return [c * e + d * b * f, d * b * e - c * f, a * d, a * f, a * e, -b, c * b * f - d * e, d * f + c * b * e, a * c]; }; // turn, then nod, then tilt
  const axis = (u, a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = u; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  Fl.m = { mm, mv, eul, axis, add, sub, nrm, cross, len };
  function ik(L, p, t, pole, o) { // p shoulder or hip, t where the hand or ankle should be, both in the world
    const d = sub(t, p), D = len(d) || 1e-4, dir = [d[0] / D, d[1] / D, d[2] / D], S = clamp(D, .12, (L.l1 + L.l2) * .9985), ca = clamp((L.l1 * L.l1 + S * S - L.l2 * L.l2) / (2 * L.l1 * S), -1, 1), sa = Math.sqrt(1 - ca * ca), k = pole[0] * dir[0] + pole[1] * dir[1] + pole[2] * dir[2]; let q = [pole[0] - dir[0] * k, pole[1] - dir[1] * k, pole[2] - dir[2] * k]; q = nrm(q);
    const m = [p[0] + (dir[0] * ca + q[0] * sa) * L.l1, p[1] + (dir[1] * ca + q[1] * sa) * L.l1, p[2] + (dir[2] * ca + q[2] * sa) * L.l1], e = [p[0] + dir[0] * S, p[1] + dir[1] * S, p[2] + dir[2] * S], h = cross(dir, q), b1 = nrm(sub(m, p)), b2 = nrm(sub(e, m)), bs = b => { const c = cross(b, h); return [b[0], h[0], c[0], b[1], h[1], c[1], b[2], h[2], c[2]]; };
    o.r1 = mmT(bs(b1), L.B1); o.r2 = mmT(bs(b2), L.B2); o.m = m; o.e = e; return o;
  }
  const put = (row, b, r, p, rest) => { let i = (row * W + b * 3) * 4; const t = mv(r, rest); bones[i++] = r[0]; bones[i++] = r[1]; bones[i++] = r[2]; bones[i++] = p[0] - t[0]; bones[i++] = r[3]; bones[i++] = r[4]; bones[i++] = r[5]; bones[i++] = p[1] - t[1]; bones[i++] = r[6]; bones[i++] = r[7]; bones[i++] = r[8]; bones[i] = p[2] - t[2]; };

  /* a stance: everything the solver needs to know about how a body is held */
  Fl.stance = () => ({ x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0, s: 1, hip: [0, .93, 0], hr: [0, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], hd: [0, 0, 0], jaw: 0, aw: false,
    a: [{ t: [.24, -.32, .05], p: [.2, -.2, -1], roll: 0, curl: 0, bend: 0 }, { t: [-.24, -.32, .05], p: [-.2, -.2, -1], roll: 0, curl: 0, bend: 0 }], f: [{ p: [.1, .088, -.02], pitch: 0, yaw: .12 }, { p: [-.1, .088, -.02], pitch: 0, yaw: -.12 }], floor: null });
  const O = [{}, {}, {}, {}];
  function solve(row, B) {
    const s = B.s, sc = v => [v[0] * s, v[1] * s, v[2] * s], yaw = eul(0, B.h, 0), R0 = B.pitch || B.roll ? mm(yaw, eul(B.pitch, 0, B.roll)) : yaw, P = [B.x, B.y, B.z], at = v => add(P, mv(R0, sc(v)));
    const Rh = mm(R0, eul(B.hr[0], B.hr[1], B.hr[2])), ph = at(B.hip), Rs = mm(Rh, eul(B.sp[0], B.sp[1], B.sp[2])), ps = add(ph, mv(Rh, sc(sub(R.spine, R.hips)))), Rc = mm(Rs, eul(B.ch[0], B.ch[1], B.ch[2])), pc = add(ps, mv(Rs, sc(sub(R.chest, R.spine)))), Rn = mm(Rc, eul(B.nk[0], B.nk[1], B.nk[2])), pn = add(pc, mv(Rc, sc(sub(R.neck, R.chest)))), Rd = mm(Rn, eul(B.hd[0], B.hd[1], B.hd[2])), pd = add(pn, mv(Rn, sc(sub(R.head, R.neck)))), Rj = mm(Rd, eul(B.jaw, 0, 0)), pj = add(pd, mv(Rd, sc(sub(R.jaw, R.head))));
    const sr = m => s === 1 ? m : m.map(v => v * s), pt = (b, r, p, rest) => put(row, b, sr(r), p, rest);
    pt(0, Rh, ph, R.hips); pt(1, Rs, ps, R.spine); pt(2, Rc, pc, R.chest); pt(3, Rn, pn, R.neck); pt(4, Rd, pd, R.head); pt(5, Rj, pj, R.jaw); B.headP = pd; B.headR = Rd; B.chestP = pc; B.chestR = Rc; B.hipP = ph;
    for (let k = 0; k < 2; k++) {
      const L = ARM[k], A = B.a[k], sh = add(pc, mv(Rc, sc(sub(L.a, R.chest)))); let t = B.aw && !A.loose ? A.t : add(pc, mv(Rc, sc(A.t))), pole = B.aw && !A.loose ? A.p : mv(Rc, A.p); if (B.floor !== null && t[1] < B.floor + .05) t = [t[0], B.floor + .05, t[2]];
      const Ls = s === 1 ? L : { ...L, l1: L.l1 * s, l2: L.l2 * s }, o = ik(Ls, sh, t, pole, O[k]), b = 6 + k * 4; pt(b, o.r1, sh, L.a); pt(b + 1, o.r2, o.m, L.b); let Rw = A.roll ? mm(o.r2, axis(L.d2, A.roll)) : o.r2; const hx = [0, 0, 1]; if (A.bend) Rw = mm(Rw, axis(hx, A.bend * (k ? 1 : -1))); pt(b + 2, Rw, o.e, L.c); const F = mir(R.F, k ? -1 : 1), Rf = A.curl ? mm(Rw, axis(hx, A.curl * (k ? 1 : -1))) : Rw; pt(b + 3, Rf, add(o.e, mv(Rw, sc(sub(F, L.c)))), F); A.R = Rw; A.P = o.e; A.E = o.m;
    }
    for (let k = 0; k < 2; k++) {
      const L = LEG[k], F = B.f[k], hp = add(ph, mv(Rh, sc(sub(L.a, R.hips)))), Rf = mm(R0, eul(F.pitch, F.yaw, 0)), t = F.w ? F.w : at(F.p), fy = F.yaw + (F.knee || 0), pole = mv(R0, [Math.sin(fy), .0, Math.cos(fy)]), Ls = s === 1 ? L : { ...L, l1: L.l1 * s, l2: L.l2 * s }, o = ik(Ls, hp, t, pole, O[2 + k]), b = 14 + k * 3; pt(b, o.r1, hp, L.a); pt(b + 1, o.r2, o.m, L.b); pt(b + 2, Rf, o.e, L.c);
    }
  }

  /* ---- how flesh, cloth and an eye take the light ---- */
  const SKIN = `uniform highp sampler2D uB; attribute vec4 bi,bw; attribute vec4 iA; attribute float iR; attribute vec3 iT; attribute vec4 iM;
    mat4 bone(float b){int x=int(b+.5)*3,y=int(iR+.5);vec4 a=texelFetch(uB,ivec2(x,y),0),c=texelFetch(uB,ivec2(x+1,y),0),d=texelFetch(uB,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
    mat4 skin(){return bone(bi.x)*bw.x+bone(bi.y)*bw.y+bone(bi.z)*bw.z+bone(bi.w)*bw.w;}`;
  const VERT = far => `${SKIN} uniform vec3 uLo,uHi; ${far ? 'attribute vec4 col;varying vec4 vC;' : 'varying vec2 vU;'} varying vec3 vP,vO; varying vec4 vA; varying vec3 vT,vN,vM0,vM1,vM2; varying float vG; varying vec4 vM;
    float bt(float v,float b){return mod(floor(v/b+.001),2.);}
    // what has come off. With 16 set it is the other way round: this is the piece that came off
    void cut(inout vec3 p,inout vec3 n,inout mat4 M,float only,float f,vec3 C,vec3 ax,float r,float bn,float tail){f=mix(f,1.-f,only);if(f<.02)return;vec3 e=normalize(p-C+1e-4);e-=ax*dot(e,ax);float a=atan(e.z+e.y,e.x),j=.5+.5*sin(a*7.+iR*3.1)*sin(a*3.+iR);float o=mix(1.,-1.,only);vec3 q=C+e*r*(.55+.45*j)+ax*o*(r*.55*(1.-j)+tail*j*j);p=mix(p,q,f);n=normalize(mix(n,ax*o+e*.5,f));vG=max(vG,f);if(f>.4)M=bone(bn);}
    void main(){vec3 p=mix(uLo,uHi,position),nn=normal;mat4 M=skin();vO=p;vG=0.;vM=iM;
      if(iM.x>.5){float k=iM.x,on=bt(k,16.);vec4 aL=step(vec4(5.5),bi)*step(bi,vec4(9.5)),aR=step(vec4(9.5),bi)*step(bi,vec4(13.5)),lL=step(vec4(13.5),bi)*step(bi,vec4(16.5)),lR=step(vec4(16.5),bi);float wa=dot(aL,bw),wb=dot(aR,bw),wc=dot(lL,bw),wd=dot(lR,bw),x=abs(p.x);
        if(bt(k,1.)>.5)cut(p,nn,M,on,step(.3,wa)*smoothstep(.255,.275,x),vec3(.262,1.326,-.016),vec3(.70,-.71,-.03),.036,6.,.03);
        if(bt(k,2.)>.5)cut(p,nn,M,on,step(.3,wb)*smoothstep(.255,.275,x),vec3(-.262,1.326,-.016),vec3(-.70,-.71,-.03),.036,10.,.03);
        if(bt(k,4.)>.5)cut(p,nn,M,on,step(.3,wc)*smoothstep(.665,.635,vO.y),vec3(.099,.65,.004),vec3(0.,-1.,0.),.062,14.,.05);
        if(bt(k,8.)>.5)cut(p,nn,M,on,step(.3,wd)*smoothstep(.665,.635,vO.y),vec3(-.099,.65,.004),vec3(0.,-1.,0.),.062,17.,.05);
        if(bt(k,32.)>.5)cut(p,nn,M,on,step(wa+wb,.3)*smoothstep(1.105,1.075,vO.y),vec3(0.,1.09,.01),vec3(0.,-1.,0.),.125,on>.5?0.:1.,on>.5?.03:.34);}
      // no head any more: all of it is drawn down into the torn end of the neck
      if(iA.z<-.5){vec4 hb=step(vec4(3.5),bi)*step(bi,vec4(5.5));float hw=dot(hb,bw),k=smoothstep(.10,.55,hw);vec3 C=vec3(0.,1.545,-.018),e=normalize(p-vec3(0.,1.66,.02)+1e-4);float a=atan(e.z,e.x),j=.5+.5*sin(a*5.+iR*2.3)*sin(a*3.-iR);vec3 q=C+vec3(e.x*(.034+.020*j),e.y*.018+.030*j*step(-.2,e.y),e.z*(.036+.020*j));p=mix(p,q,k);nn=normalize(mix(nn,e+vec3(0.,.6,0.),k));vG=k;if(k>.01)M=M*(1.-k)+bone(3.)*k;}
      vec4 w=M*vec4(p,1.);vP=w.xyz;vA=iA;vT=iT;mat3 m=mat3(M);vN=m*nn;${far ? 'vC=col;' : 'vU=uv;vM0=m[0];vM1=m[1];vM2=m[2];'}gl_Position=projectionMatrix*viewMatrix*w;}`;
  const FRAG = far => `${VC.GLSL} ${far ? 'varying vec4 vC;' : 'varying vec2 vU;uniform sampler2D tA,tN,tM;'} varying vec3 vP,vO; varying vec4 vA; varying vec3 vT,vN,vM0,vM1,vM2; varying float vG; varying vec4 vM; uniform float uFine;
    float ggx(float nh,float a){a*=a;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.1416*d*d);}
    void main(){
      ${far ? 'vec3 al=vC.rgb;float ro=.7,ao=1.,mk=vC.a>.5?1.:0.;vec3 N=normalize(vN);' : 'vec3 al=texture2D(tA,vU).rgb;vec4 mt=texture2D(tM,vU);float ro=mt.r,ao=mt.g,mk=mt.b;vec3 n=texture2D(tN,vU).rgb*2.-1.;vec3 N=normalize(vM0*n.x+vM1*n.y+vM2*n.z);'}
      vec3 V=cameraPosition-vP;float D=length(V);V/=D; if(!gl_FrontFacing)N=-N;
      float skin=smoothstep(.38,.46,mk)*smoothstep(.62,.54,mk),wet=smoothstep(.62,.7,mk)*smoothstep(.86,.78,mk),eye=smoothstep(.9,.97,mk),cloth=smoothstep(.14,.06,mk),metal=smoothstep(.17,.22,mk)*smoothstep(.34,.28,mk);
      al=mix(al,al*vT,cloth*.85); al*=al;
      if(vA.z<-.5){float g=ns(vO.xy*60.+vO.z*90.)*.6+ns(vO.zy*140.)*.4,d=distance(vO,vec3(0.,1.53,0.)),s=max(vG,smoothstep(.34,.06,d+g*.20-.06));al=mix(al,mix(vec3(.085,.004,.004),vec3(.30,.030,.022),g*g),s*.94);ro=mix(ro,.20,s);skin*=1.-s;eye*=1.-s;metal*=1.-s;wet=max(wet*(1.-s),s*.8);N=normalize(mix(N,normalize(vN),vG)+vec3(g-.5)*.5*vG);if(vG>.5&&g>.70)al=vec3(.46,.40,.30);}
      if(vG>.01&&vA.z>-.5||vM.y>.01||vM.x>.5){float g=ns(vO.xy*60.+vO.z*90.)*.6+ns(vO.zy*140.)*.4,b=ns(vO.xy*9.+vO.z*13.)*.6+ns(vO.xy*31.-vO.z*22.)*.4,s=0.;
        // soaking out from where it went in, and down from there
        if(vM.y>.01){vec2 q=vO.xy-vM.zw;q.y*=q.y<0.?.62:1.25;s=smoothstep(vM.y*1.25,vM.y*.55,length(q)+(b-.5)*.24);}
        float k=vM.x,c=9.;if(mod(k,2.)>.5)c=min(c,distance(vO,vec3(.262,1.326,-.016)));if(mod(floor(k/2.),2.)>.5)c=min(c,distance(vO,vec3(-.262,1.326,-.016)));if(mod(floor(k/4.),2.)>.5)c=min(c,distance(vO,vec3(.099,.65,.004)));if(mod(floor(k/8.),2.)>.5)c=min(c,distance(vO,vec3(-.099,.65,.004)));if(mod(floor(k/32.),2.)>.5)c=min(c,abs(vO.y-1.09)+.02);s=max(s,smoothstep(.30,.04,c+(b-.5)*.22));s=max(s,vG);
        al=mix(al,mix(vec3(.040,.0025,.0022),vec3(.150,.012,.009),g*g),s*.95);ro=mix(ro,.27,s);skin*=1.-s;eye*=1.-s*vG;metal*=1.-s;wet=max(wet*(1.-s),s*.85);N=normalize(mix(N,normalize(vN),vG)+vec3(g-.5)*.45*vG);if(vG>.5&&g>.66)al=vec3(.30,.24,.17);if(vG>.5&&g<.30)al=vec3(.16,.045,.05);}
      // ash and embers: x burn, y how much has gone
      float bn=vA.x,gone=vA.y; vec3 em=vec3(0.); float nz=ns(vO.xy*31.+vO.z*47.)*.55+ns(vO.zy*77.+vO.x*19.)*.3+ns(vO.xz*170.)*.15;
      if(gone>.001){float g=nz-gone*1.12+.06+.25*(vO.y*.5-gone)*0.;if(g<0.)discard;em+=vec3(5.,1.15,.18)*smoothstep(.05,0.,g)*1.6;}
      if(bn>.001){float c=smoothstep(bn*1.35,bn*1.35-.35,nz);al=mix(al,vec3(.012,.010,.010),c);ro=mix(ro,.95,c);float e=smoothstep(.06,0.,abs(nz-bn*1.35+.1))*(1.-.6*bn);em+=vec3(3.2,.75,.12)*e*(.55+.45*sin(uTime*9.+nz*40.));skin*=1.-c;}
      vec3 amb=mix(uAmbB,uAmbT,N.y*.5+.5)*ao*1.25*uFine;
      vec3 L;float tk=torchK(vP+N*.02,L);vec3 tc=uFC*tk; float nl=dot(N,L);
      vec3 dif=mix(vec3(max(nl,0.)),vec3(smoothstep(-.42,1.,nl)*.92,max((nl+.16)/1.16,0.),max((nl+.10)/1.10,0.)),skin);
      vec3 c=al*(amb+dif*tc*mix(1.,ao,.55));
      // everything that is not your torch: lamps, signs, flares, the moon
      float h=max(vP.y,0.); vec3 LL=texture2D(uLM,(vP.xz+N.xz*1.5)/LMSIZE+.5).rgb; LL*=1./(1.+.62*max(LL.r,max(LL.g,LL.b))); LL*=(exp(-h/6.5)*.8+exp(-h/24.)*.2)*(.72+.28*N.y)*pw(vP.xz); vec3 spec=vec3(0.); float a=max(ro,.05);
      for(int i=0;i<8;i++){vec3 q=uPL[i].xyz-vP;float r=uPL[i].w,d2=dot(q,q);if(d2<r*r){float d=sqrt(d2)+2e-3;vec3 l=q/d;float at=1.-d/r;at*=at;float k=dot(N,l);LL+=uPC[i]*at*(mix(max(k,0.),max((k+.3)/1.3,0.),skin)*.85+.12);vec3 H=normalize(l+V);spec+=uPC[i]*at*ggx(max(dot(N,H),0.),a)*max(k,0.)*.05;}}
      float kd=max(dot(N,uKeyDir),0.); LL+=uKeyCol*kd+bigLight(vP,N); c+=al*LL*ao;
      vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),fr=.04+.96*pow(1.-clamp(dot(V,H),0.,1.),5.); spec+=tc*max(nl,0.)*ggx(nh,a)*fr*mix(.9,1.5,max(wet,eye)); vec3 Hk=normalize(uKeyDir+V); spec+=uKeyCol*ggx(max(dot(N,Hk),0.),a)*kd*.06;
      float rim=pow(1.-clamp(dot(N,V),0.,1.),4.); c+=spec*mix(vec3(1.),al*2.4,metal)*ao+rim*(uAmbT*.30*uFine+LL*.10)*ao*(1.-.6*cloth);
      if(max(wet,eye)>.1){vec3 e=envCol(reflect(-V,N),vP);c+=e*(.05+.5*rim)*max(wet*.6,eye);}
      // a dead eye throws your light straight back at you
      if(eye>.1&&vA.z>.01){float bk=max(dot(V,L),0.);em+=vA.z*eye*(vec3(1.35,1.2,.72)*tk*max(uFC.r,.0)*pow(bk,3.)*max(dot(N,V),0.)*1.4+vec3(.045,.05,.03)*vA.z);}
      c+=em+vec3(.8,.9,1.)*vA.w*(.08+.5*rim); gl_FragColor=vec4(fog(c,vP),1.);
    }`;
  const DEPTH = `varying vec3 vP;uniform vec4 uFP;void main(){gl_FragColor=vec4(distance(vP,uFP.xyz)*.01,0.,0.,1.);}`;

  /* ---- unpacking what the sculptor sent ---- */
  const raw = (s, T) => { const b = atob(s), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
  const ATT = (cap, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; };
  function mesh(L, mat, cap) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(raw(L.p, Uint16Array), 3, true)); g.setAttribute('normal', new THREE.BufferAttribute(raw(L.nr, Int8Array), 3, true)); g.setAttribute('bi', new THREE.BufferAttribute(raw(L.bi, Uint8Array), 4)); g.setAttribute('bw', new THREE.BufferAttribute(raw(L.bw, Uint8Array), 4, true));
    if (L.uv) g.setAttribute('uv', new THREE.BufferAttribute(raw(L.uv, Uint16Array), 2, true)); if (L.c) g.setAttribute('col', new THREE.BufferAttribute(raw(L.c, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(raw(L.i, Uint16Array), 1));
    g.setAttribute('iR', ATT(cap, 1)); g.setAttribute('iA', ATT(cap, 4)); g.setAttribute('iT', ATT(cap, 3)); g.setAttribute('iM', ATT(cap, 4)); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.n = 0; m.cap = cap; return m;
  }
  const LO = L => ({ uLo: { value: new THREE.Vector3(...L.lo) }, uHi: { value: new THREE.Vector3(...L.hi) } });
  Fl.KINDS = ['clerk', 'diner', 'docker', 'runner', 'warder', 'keeper', 'elder'];
  Fl.load = async function (scene, tick, small) {
    this.tex = new THREE.DataTexture(bones, W, MAXB, THREE.RGBAFormat, THREE.FloatType); this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; this.tex.needsUpdate = true; let done = 0; const total = this.KINDS.length;
    const img = (src, sz) => VC.want(src).then(b => createImageBitmap(new Blob([b], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then(i => { let s = i; const want = small ? Math.min(sz || 768, i.width) : i.width; if (want < i.width) { const c = document.createElement('canvas'); c.width = c.height = want; c.getContext('2d').drawImage(i, 0, 0, want, want); s = c; } const t = new THREE.Texture(s); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; });
    const js = k => VC.want(`bodies/${k}.json`).then(b => { (VC.FLESH = VC.FLESH || {})[k] = JSON.parse(new TextDecoder().decode(b)); });
    const one = async k => {
      await js(k); const D = VC.FLESH[k], K = this.kinds[k] = { jaw: D.jaw, L: [] }, crowd = !(k === 'hero'), uB = { value: this.tex };
      const T = await Promise.all([0, 1].flatMap(l => ['a', 'n', 'm'].map(c => img(`bodies/${k}${l}-${c}.webp`, c === 'm' ? 512 : 768))));
      for (let l = 0; l < 3; l++) {
        const L = D['l' + l], far = l === 2, un = Object.assign({}, U, LO(L), { uB, uFine: { value: k === 'hero' ? 4.5 : 1.25 } }, far ? {} : { tA: { value: T[l * 3] }, tN: { value: T[l * 3 + 1] }, tM: { value: T[l * 3 + 2] } }), m = new THREE.ShaderMaterial({ uniforms: un, vertexShader: VERT(far), fragmentShader: FRAG(far), side: k === 'diner' && !far ? THREE.DoubleSide : THREE.FrontSide }), q = mesh(L, m, crowd ? [16, 40, 90][l] : 2);
        q.userData.depth = new THREE.ShaderMaterial({ uniforms: un, vertexShader: VERT(far), fragmentShader: DEPTH, side: THREE.DoubleSide }); if (k !== 'hero') { q.layers.enable(3); VC.eng.casters.push(q); } if (l > 0 || k === 'hero') q.layers.enable(1); scene.add(q); K.L.push(q); q.visible = false;
      }
      delete VC.FLESH[k]; done++; tick && await tick(done / total);
    };
    for (let i = 0; i < total; i += 2) await Promise.all(this.KINDS.slice(i, i + 2).map(one));
  };
  Fl.begin = function () { this.n = 0; for (const k in this.kinds) for (const m of this.kinds[k].L) m.n = 0; };
  // draw one body this frame. o: burn, gone, shine, flash, tint
  Fl.draw = function (kind, B, o = {}) {
    const K = this.kinds[kind]; if (!K || this.n >= MAXB) return false; const c = VC.eng.cam.position, d = Math.hypot(B.x - c.x, (B.y - c.y) * .7, B.z - c.z); let l = d < this.near * (o.fine || 1) ? 0 : d < this.mid * (o.fine || 1) ? 1 : 2; if (l === 0 && K.L[0].n >= K.L[0].cap) l = 1; const m = K.L[l]; if (m.n >= m.cap) return false;
    const row = this.n++; solve(row, B); const g = m.geometry.attributes, i = m.n++; g.iR.array[i] = row; const A = g.iA.array; A[i * 4] = o.burn || 0; A[i * 4 + 1] = o.gone || 0; A[i * 4 + 2] = o.shine || 0; A[i * 4 + 3] = o.flash || 0; const T = g.iT.array, t = o.tint || WHITE; T[i * 3] = t[0]; T[i * 3 + 1] = t[1]; T[i * 3 + 2] = t[2]; const Q = g.iM.array, s = o.off; Q[i * 4] = s ? s[0] : 0; Q[i * 4 + 1] = s ? s[1] : 0; Q[i * 4 + 2] = s ? s[2] : 0; Q[i * 4 + 3] = s ? s[3] : 0; return true;
  };
  const WHITE = [1, 1, 1];
  Fl.end = function () { for (const k in this.kinds) for (const m of this.kinds[k].L) { m.visible = m.n > 0; m.geometry.instanceCount = m.n; if (m.n) { const g = m.geometry.attributes; g.iR.needsUpdate = g.iA.needsUpdate = g.iT.needsUpdate = g.iM.needsUpdate = true; } } if (this.n) this.tex.needsUpdate = true; };
  Fl.solve = solve;

  /* ============================================================
     how they move
     ============================================================ */
  const n1 = (t, s) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), h = k => VC.hash(k, s) * 2 - 1; return h(i) + (h(i + 1) - h(i)) * u; }; // slow wandering between -1 and 1
  Fl.n1 = n1;
  // a foot through one stride: u 0..1, on the ground for the first part. Gives how far ahead, how high, and the pitch of the sole
  const step = (u, duty, S, lift, heel) => { if (u < duty) { const k = u / duty; return [lerp(.5, -.5, k) * S, 0, k < .16 ? lerp(-heel, 0, k / .16) : k > .72 ? (k - .72) / .28 * heel * 2.2 : 0, k > .72 ? (k - .72) / .28 : 0]; } const k = (u - duty) / (1 - duty), e = k * k * (3 - 2 * k); return [lerp(-.5, .5, e) * S, Math.sin(k * PI) ** .9 * lift, lerp(heel * 2.2, -heel, e), 1 - k]; };
  Fl.newGait = seed => ({ ph: VC.hash(seed * 1e5 | 0, 3), seed, lag: [0, 0, 0, 0], hx: 0, hz: 0, tw: 0, twT: 0, v: 0, al: 0, lean: 0 });

  // the dead. z carries: v (m/s), alert 0..1, atk 0..1 or -1, hit [pitch, yaw], fall 0..1, fdir, crawl, limp 0..1, kind, stun
  Fl.dead = function (B, G, z, dt, t) {
    const s = G.seed, r = k => VC.hash(s * 1e5 | 0, k), v = z.v, run = clamp((v - 2.2) / 2.6), T = lerp(1.38, .58, clamp(v / 5.4) ** .7), duty = lerp(.66, .40, run), S = v * T * duty; G.ph = (G.ph + dt / T * (v > .05 ? 1 : 0)) % 1; const ph = G.ph * TAU, mv_ = clamp(v / .5), limp = z.limp * (1 - run * .6), bad = r(4) < .5 ? 0 : 1, wide = lerp(.11, .085, run) + (z.kind === 'docker' ? .05 : 0);
    G.al = damp(G.al, z.alert, 2.2, dt); const al = G.al; if (t > G.twT) { G.twT = t + .6 + r(Math.floor(t)) * 4; G.tw = (Math.random() - .5) * 1.1; } G.tw = damp(G.tw, 0, 9, dt); const tw = G.tw * (1 - z.stun);
    B.h = z.h; B.s = z.scale; B.x = z.x; B.y = z.y; B.z = z.z; B.floor = z.y;
    const lk = z.look || [0, 0], hit = z.hit;
    for (let k = 0; k < 2; k++) {
      const b = k === bad ? limp : 0, sd = k ? -1 : 1, u = (G.ph + (k ? .5 : 0) + b * .06) % 1, q = step(u, duty + b * .12, S * (1 - b * .18), lerp(.055, .19, run) * (1 - b * .82) * mv_, lerp(.16, .3, run) * mv_ * (1 - b)), F = B.f[k], sway = n1(t * .35 + k * 9, s * 99 | 0) * .02 * (1 - mv_);
      F.p[0] = sd * (wide + b * .05) + sway; F.p[1] = .088 + q[1] + q[3] * .055 * mv_ * (q[1] ? 0 : 1) * (1 - b); F.p[2] = q[0] * mv_ + (1 - mv_) * (k === bad ? -.11 : .07) - .02; F.pitch = q[2]; F.yaw = sd * (.16 + b * .75); F.knee = 0; F.w = null;
    }
    const bob = Math.cos(ph * 2) * lerp(.014, .038, run) * mv_, sw = Math.sin(ph) * lerp(.05, .02, run) * mv_, lurch = Math.max(0, Math.sin(ph + (bad ? PI : 0))) * limp * mv_, idle = 1 - mv_, br = Math.sin(t * (1.1 + r(6)) + s * 40), sag = .02 + .03 * r(8);
    B.hip[0] = sw + idle * n1(t * .3, 7 + s * 99 | 0) * .035; B.hip[1] = .93 - sag - lerp(.03, .085, run) + bob - lurch * .045 - z.stun * .06; B.hip[2] = -.02 + run * .04;
    B.hr[0] = .10 + .14 * run + z.stun * .06; B.hr[1] = Math.sin(ph) * lerp(.12, .24, run) * mv_; B.hr[2] = -Math.sin(ph) * .075 * mv_ - lurch * .10 * (bad ? -1 : 1);
    const lean = lerp(.16 + .16 * r(9), .34, run) * (.55 + .45 * Math.max(al, mv_)); B.sp[0] = lean * .5 + br * .012 + hit[0] * .5; B.sp[1] = -B.hr[1] * .6 + hit[1] * .5; B.sp[2] = -B.hr[2] * .9 + (r(10) - .5) * .20 + n1(t * .5, s * 77 | 0) * .05;
    B.ch[0] = lean * .55 + br * .018 + hit[0] * .5 - al * .06; B.ch[1] = -Math.sin(ph) * lerp(.10, .28, run) * mv_ + hit[1] * .5 + tw * .18; B.ch[2] = (r(11) - .5) * .16 + lurch * .08;
    const loll = (r(12) - .5) * lerp(1.0, .45, al); B.nk[0] = -lean * .55 * (.35 + .65 * al) + (1 - al) * .28 + lk[1] * .4 - hit[0] * .4; B.nk[1] = lk[0] * .5 * al + tw * .3; B.nk[2] = loll * .5; B.hd[0] = -lean * .35 * al + (1 - al) * .15 + lk[1] * .5 + Math.cos(ph * 2 - .8) * .035 * mv_; B.hd[1] = lk[0] * .5 * al + tw * .6 + n1(t * .7, s * 55 | 0) * .1; B.hd[2] = loll * .5 + Math.sin(ph - .9) * .05 * mv_;
    const J = z.jw || .6; B.jaw = lerp(-.12 * J, .16, clamp(.5 + .5 * n1(t * 1.3, s * 33 | 0) + al * .25)) + (z.snarl || 0) * .14;
    // arms: hanging and swinging late, or reaching for you. One of them may be past it
    const dud = r(13) < .34 ? (r(14) < .5 ? 0 : 1) : -1;
    for (let k = 0; k < 2; k++) {
      const sd = k ? -1 : 1, A = B.a[k], swng = Math.sin(ph + (k ? 0 : PI) - .55) * lerp(.10, .30, run) * mv_, w1 = n1(t * .9 + k * 5, s * 91 | 0), w2 = n1(t * 1.2 + k * 3, s * 47 | 0), rc = (k === dud ? .12 : 1) * al * (run > .5 ? .55 + .45 * Math.sin(ph * 1 + k * PI) : 1), lim = G.lag[k] = damp(G.lag[k], swng, 7, dt);
      const dn = [sd * (.215 + .02 * w1 + (z.kind === 'docker' ? .08 : 0)), -.30 + Math.abs(lim) * .12, .03 + lim * 1.1 + lean * .12], up = [sd * (.155 + .05 * w1), .12 + .07 * w2 + r(15 + k) * .10, .50 + .035 * w1]; for (let q = 0; q < 3; q++) A.t[q] = lerp(dn[q], up[q], rc);
      A.p[0] = sd * lerp(.35, .75, rc); A.p[1] = lerp(-.2, -.75, rc); A.p[2] = lerp(-1, -.25, rc); A.roll = lerp(.1, .95, rc) * sd * -1 * -1 * (k ? 1 : 1); A.roll = lerp(0, 1.0, rc) * sd; A.bend = lerp(.1, -.45 + .25 * w2, rc); A.curl = lerp(.2, -.12 + .3 * w1, rc); A.loose = 0;
    }
    if (z.atk >= 0) { // both hands, then the teeth
      const a = z.atk, up = sstep(0, .34, a) * sstep(.62, .40, a), dn = sstep(.36, .52, a) * sstep(1, .72, a), lead = z.arm || 0;
      for (let k = 0; k < 2; k++) { const sd = k ? -1 : 1, A = B.a[k], q = k === lead ? 1 : .72; A.t[0] = lerp(A.t[0], sd * lerp(.30, .04, dn), Math.max(up, dn) * q); A.t[1] = lerp(A.t[1], lerp(.42, -.02, dn), Math.max(up, dn) * q); A.t[2] = lerp(A.t[2], lerp(.16, .50, dn), Math.max(up, dn) * q); A.bend -= dn * .4; A.curl += dn * .7 - up * .4; A.p[1] = lerp(A.p[1], .2, up); }
      B.sp[0] += dn * .26 - up * .2; B.ch[0] += dn * .24 - up * .16; B.ch[1] += (dn - up) * .4 * (lead ? 1 : -1); B.hip[2] += dn * .12; B.nk[0] -= dn * .32; B.jaw = lerp(B.jaw, .3, Math.max(up, dn));
    }
    B.pitch = B.roll = 0;
    if (z.crawl > .01) { const c = z.crawl, q = G.ph * TAU; B.pitch = 1.42 * c; B.y = z.y + .15 * c; B.x -= Math.sin(z.h) * 1.12 * c; B.z -= Math.cos(z.h) * 1.12 * c; B.hip[1] = lerp(B.hip[1], .93, c); B.hip[2] = 0; B.hr[0] *= 1 - c; B.sp[0] = lerp(B.sp[0], -.34, c); B.ch[0] = lerp(B.ch[0], -.42, c); B.ch[1] += Math.sin(q) * .22 * c; B.nk[0] = lerp(B.nk[0], -.42, c); B.hd[0] = lerp(B.hd[0], -.34, c); for (let k = 0; k < 2; k++) { const sd = k ? -1 : 1, e = Math.sin(q + k * PI), A = B.a[k]; A.t[0] = lerp(A.t[0], sd * .24, c); A.t[1] = lerp(A.t[1], .34 + e * .16, c); A.t[2] = lerp(A.t[2], .10 + Math.max(0, Math.cos(q + k * PI)) * .12, c); A.p[0] = lerp(A.p[0], sd, c); A.p[1] = lerp(A.p[1], -.2, c); A.p[2] = lerp(A.p[2], -.2, c); const F = B.f[k]; F.p[0] = lerp(F.p[0], sd * (.13 + .03 * e), c); F.p[1] = lerp(F.p[1], .10, c); F.p[2] = lerp(F.p[2], -.03, c); F.pitch = lerp(F.pitch, .95, c); } }
    if (z.weep > 0) VC.Dread.weepPose(B, z, t); if (z.fall > 0) fall(B, z, r, t);
  };
  // going down, staying down, and (played backwards) getting up again
  function fall(B, z, r, t) {
    const f = z.fall, d = z.fdir, e = f < 1 ? f * f * (1.6 - .6 * f) : 1, kn = Math.sin(clamp(f * 1.15) * PI) * .34, bl = sstep(.15, .85, f), low = z.kind === 'docker' ? .26 : .125; B.pitch = d * (PI / 2 - (d > 0 ? .06 : .02)) * e; B.roll = (r(21) - .5) * .5 * bl; B.y = z.y + low * e; const back = d > 0 ? -.55 : .5; B.x += Math.sin(z.h) * back * e; B.z += Math.cos(z.h) * back * e; B.hip[1] = lerp(B.hip[1] - kn, .93, bl); B.hip[2] = lerp(B.hip[2], 0, bl) - kn * .3 * d;
    B.sp[0] = lerp(B.sp[0], (r(22) - .5) * .2, bl); B.ch[0] = lerp(B.ch[0], d > 0 ? -.05 : .06, bl); B.ch[1] = lerp(B.ch[1], (r(23) - .5) * .5, bl); B.nk[0] = lerp(B.nk[0], 0, bl); B.nk[1] = lerp(B.nk[1], (r(24) - .5) * .9, bl); B.hd[0] = lerp(B.hd[0], .08, bl); B.hd[1] = lerp(B.hd[1], (r(24) - .5) * .9, bl); B.hd[2] = lerp(B.hd[2], (r(25) - .5) * .5, bl);
    for (let k = 0; k < 2; k++) { const sd = k ? -1 : 1, A = B.a[k], a = r(26 + k), F = B.f[k]; const T = a < .35 ? [sd * .55, .18, -.02 * d] : a < .7 ? [sd * .38, .60, 0] : [sd * .30, -.24, .02]; for (let q = 0; q < 3; q++) A.t[q] = lerp(A.t[q], T[q], bl); A.p[0] = lerp(A.p[0], sd, bl); A.p[1] = lerp(A.p[1], -.4, bl); A.p[2] = lerp(A.p[2], -.3 * d, bl); A.curl = lerp(A.curl, .5, bl); A.bend = lerp(A.bend, .1, bl); F.p[0] = lerp(F.p[0], sd * (.12 + r(28 + k) * .16), bl); F.p[1] = lerp(F.p[1], .10 + r(30 + k) * .16, bl); F.p[2] = lerp(F.p[2], -.02, bl); F.yaw = lerp(F.yaw, sd * .6, bl); F.pitch = lerp(F.pitch, .7, bl); F.knee = r(30 + k) * .8 * sd * bl; }
    if (f < 1) B.jaw = .2;
  }

  // the living. m carries: v, dir (travel relative to facing), run, aim 0..1, air, land, pitch of the look, turn, plus a pose for seats and rolls
  Fl.living = function (B, G, m, dt, t) {
    const v = m.v, run = clamp((v - 3.4) / 3.2), T = lerp(1.06, .60, clamp(v / 7.5) ** .75), duty = lerp(.60, .34, run), S = v * T * duty; G.ph = (G.ph + dt / T * (v > .05 ? 1 : 0)) % 1; const ph = G.ph * TAU, mv_ = clamp(v / .7), ds = Math.sin(m.dir), dc = Math.cos(m.dir), air = m.air || 0, al = G.al = damp(G.al, m.aim, 11, dt), bw = dc < -.2 ? -1 : 1, turn = clamp(ds * bw, -1, 1) * mv_ * .62; G.lean = damp(G.lean, turn, 9, dt);
    B.x = m.x; B.y = m.y; B.z = m.z; B.h = m.h; B.s = m.s || 1; B.pitch = B.roll = 0; B.floor = null; B.aw = false; const idle = 1 - mv_, br = Math.sin(t * 1.5 + G.seed * 9), sh = n1(t * .22, G.seed * 99 | 0) * idle;
    for (let k = 0; k < 2; k++) { const sd = k ? -1 : 1, u = (G.ph + (k ? .5 : 0)) % 1, q = step(u, duty, S, lerp(.075, .24, run) * mv_, lerp(.26, .34, run) * mv_ * Math.max(0, dc) + .06 * mv_), F = B.f[k], st = idle * (al > .3 ? (k ? -.14 : .16) : (k ? -.03 : .05)); F.p[0] = sd * lerp(.115, .07, run) + q[0] * ds * mv_ + sh * .01; F.p[1] = .088 + q[1] + q[3] * .07 * mv_ * (q[1] ? 0 : 1); F.p[2] = q[0] * dc * mv_ - .02 + st; F.pitch = q[2] * (dc >= 0 ? 1 : -.6); F.yaw = sd * .14 + G.lean * .8; F.knee = 0; F.w = null; }
    B.hip[0] = Math.sin(ph) * .018 * mv_ + sh * .03; B.hip[1] = .935 - lerp(.018, .075, run) * mv_ - al * .03 + Math.cos(ph * 2 + (run > .5 ? PI * .75 : 0)) * lerp(.012, .036, run) * mv_ - (m.land || 0) * .5 - (m.crouch || 0) * .28 - .008; B.hip[2] = -.01;
    B.hr[0] = .05 + .10 * run * dc; B.hr[1] = Math.sin(ph) * lerp(.10, .20, run) * mv_ * dc + G.lean; B.hr[2] = -Math.sin(ph) * .05 * mv_ - (m.bank || 0) * .5; const ln = lerp(.02, .20, run * Math.max(0, dc)) + al * .04 + (m.crouch || 0) * .5;
    B.sp[0] = ln * .5 + br * .006; B.sp[1] = -B.hr[1] * .55; B.sp[2] = -B.hr[2] * .8; B.ch[0] = ln * .5 + br * .010; B.ch[1] = -B.hr[1] * .45 - Math.sin(ph) * lerp(.06, .22, run) * mv_ * dc * (1 - al); B.ch[2] = 0; const lk = m.look || [0, 0]; B.nk[0] = -ln * .4 + lk[1] * .35; B.nk[1] = lk[0] * .4; B.nk[2] = 0; B.hd[0] = -ln * .3 + lk[1] * .45 - B.hr[0] * .6; B.hd[1] = lk[0] * .5; B.hd[2] = sh * .05; B.jaw = m.talk ? .10 * Math.abs(Math.sin(t * 9 + G.seed * 9)) * (.5 + .5 * n1(t * 3, 5)) : 0;
    for (let k = 0; k < 2; k++) { const sd = k ? -1 : 1, A = B.a[k], sw = Math.sin(ph + (k ? 0 : PI)) * dc * mv_, el = lerp(.06, .24, run); A.loose = 0; A.t[0] = sd * (.225 - run * .02) - sw * sd * run * .05; A.t[1] = -.315 + el * .9 + Math.abs(sw) * .05 * run + Math.max(0, sw) * .12 * run; A.t[2] = .05 + sw * lerp(.17, .30, run) + run * .10; A.p[0] = sd * .3; A.p[1] = -.3; A.p[2] = -1; A.roll = 0; A.bend = .05; A.curl = lerp(.35, .9, run); }
    if (air > .01) { const up = clamp(m.vy / 6, -1, 1), fl = m.fly || 0; for (let k = 0; k < 2; k++) { const F = B.f[k], sd = k ? -1 : 1; F.p[0] = lerp(F.p[0], sd * .11, air); F.p[1] = lerp(F.p[1], (k ? .30 : .16) + .10 * up - fl * (k ? .16 : .04), air); F.p[2] = lerp(F.p[2], (k ? .10 : -.18) - fl * (.16 + .05 * Math.sin(t * 3 + k)), air); F.pitch = lerp(F.pitch, .5 + fl * .3, air); const A = B.a[k]; A.t[0] = lerp(A.t[0], sd * (.36 - fl * .04), air); A.t[1] = lerp(A.t[1], -.10 - fl * .12, air); A.t[2] = lerp(A.t[2], .08, air); } B.sp[0] += .10 * air * (1 + fl); }
    if (m.pose) m.pose(B, G, dt, t);
  };
}
