/* ============================================================
   2. ENGINE - shaders, lighting, wet-street reflections, bloom
   ============================================================ */
{
  const { clamp } = VC, V3 = THREE.Vector3;
  const v3 = (x = 0, y = 0, z = 0) => ({ value: new V3(x, y, z) });
  const NL = 8, NB = 4; // nearby point lights, and big hologram glows

  // neon accents, shared by facades (index) and builders (hex)
  VC.ACC = [0xff4d5e, 0xff8a3c, 0xffc94d, 0x5dffc3, 0x3fe0ff, 0x4f8dff, 0xb58cff, 0xff5fc4, 0xfff0d2, 0xff6f61, 0x9dffe6, 0xffe66b];
  const lin = h => new V3((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255);

  // one set of uniforms, shared by reference across every material
  const U = VC.U = {
    uTime: { value: 0 }, uH: { value: 540 }, uWet: { value: .7 }, uRain: { value: 0 }, uLit: { value: 1 }, uFogA: { value: .0011 }, uFogK: { value: .009 }, uCalm: { value: 0 }, uClouds: { value: .5 }, uStars: { value: 1 },
    uTop: v3(), uMid: v3(), uHor: v3(), uGlow: v3(), uSun: v3(-1, 0, 0), uKeyDir: v3(-.7, .4, -.3), uKeyCol: v3(), uAmbT: v3(), uAmbB: v3(), uCity: v3(),
    uLM: { value: null }, uPL: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 1)) }, uPC: { value: Array.from({ length: NL }, () => new V3()) },
    uBL: { value: Array.from({ length: NB }, () => new THREE.Vector4(0, -999, 0, 1)) }, uBC: { value: Array.from({ length: NB }, () => new V3()) },
    uAcc: { value: VC.ACC.map(lin) }, uRefl: { value: null }, uRM: { value: new THREE.Matrix4() }, uReflOn: { value: 1 }, uEye: v3(),
    uA0: { value: null }, uA1: { value: null }, uA2: { value: null }, uA3: { value: null }, uA4: { value: null }, uMoonAd: { value: 0 }, uPlayer: v3(), uPw: { value: null }, uLitN: { value: 0 }, uFlash: { value: 0 }, uFP: { value: new THREE.Vector4(0, -999, 0, 40) }, uFD: { value: new THREE.Vector4(0, 0, -1, .9) }, uFC: v3(), uFS: { value: null }, uFM: { value: new THREE.Matrix4() }, uFOn: { value: 0 }, uSig: { value: 0 }, uPod: { value: new THREE.Vector4(48, 137.2, 5.08, 50.4) }
  };

  const COMMON = `
  #define LMSIZE ${VC.LM}.
  uniform float uTime,uWet,uRain,uLit,uFogA,uFogK,uCalm,uClouds;
  uniform vec3 uTop,uMid,uHor,uGlow,uSun,uKeyDir,uKeyCol,uAmbT,uAmbB,uCity;
  uniform sampler2D uLM; uniform vec4 uPL[${NL}]; uniform vec3 uPC[${NL}]; uniform vec4 uBL[${NB}]; uniform vec3 uBC[${NB}]; uniform vec4 uPod;
  uniform sampler2D uPw,uFS; uniform vec4 uFP,uFD; uniform vec3 uFC; uniform mat4 uFM; uniform float uFOn,uLitN;
  bool indoors(vec3 p,vec3 N){vec2 q=p.xz-uPod.xy;float r=length(q);return abs(p.y-uPod.w)<2.4&&r<uPod.z&&(r<4.25||dot(N.xz,q)<.3*r);}
  float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
  float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.1;a*=.5;}return s;}
  // how much of the city's power reaches a spot: 0 dark, 1 on, and it stutters on the way up
  float pw(vec2 q){return texture2D(uPw,q/LMSIZE+.5).r;}
  float pwf(vec3 p){float k=pw(p.xz);if(k<.02)return 0.;if(k>.96||uCalm>.5)return k;float g=h11(floor(p.x*.07)*3.1+floor(p.z*.07)*7.7+floor(p.y*.11)*1.7);return k*mix(1.25*step(1.-k,g),1.,smoothstep(.7,.96,k));}
  // your torch: a soft-edged cone, with shadows from anything that moves
  float torchK(vec3 wp,out vec3 L){vec3 q=uFP.xyz-wp;float d=length(q);L=q/max(d,1e-3);if(uFOn<.01||d>uFP.w)return 0.;float c=dot(-L,uFD.xyz);if(c<uFD.w)return 0.;float a=1.-d/uFP.w;float s=smoothstep(uFD.w,mix(uFD.w,1.,.80),c);s=s*.72+.28*s*s;
    float sh=1.;
    #ifndef NOSHADOW
    vec4 h=uFM*vec4(wp,1.);vec3 u=h.xyz/h.w;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float r=.0011+.0009*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);float z=d-.09-d*.004;sh=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?1.:-1.,(i==0||i==2)?1.:-1.)*r;float m=texture2D(uFS,u.xy+o).r*100.;sh+=step(z,m);}sh*=.25;}
    #endif
    return s*a*a*(10.5/(6.+d*d*.062))*sh;}
  vec3 torch(vec3 wp,vec3 N){vec3 L;float k=torchK(wp,L);float n=max(dot(N,L),0.)*.92+.05;return uFC*k*(N.y>.9?sqrt(n)*2.0:n*1.15);}
  vec3 skyCol(vec3 d){
    float y=max(d.y,0.);
    vec3 c=mix(uHor,uMid,smoothstep(0.,.2,y)); c=mix(c,uTop,smoothstep(.1,.72,y));
    float s=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),uSun),0.);
    return c+uGlow*s*s*s*exp(-y*5.5);
  }
  // sky plus a blurry band of city lights along the horizon, for chrome and glass
  vec3 envCol(vec3 r,vec3 wp){
    vec3 c=skyCol(r); float a=atan(r.x,r.z);
    float b=exp(-abs(r.y-.06)*7.);
    float k=ns(vec2(a*9.,3.)),k2=ns(vec2(a*23.,r.y*30.));
    c+=mix(vec3(.9,.28,.3),vec3(.16,.62,.66),smoothstep(.35,.65,k))*b*k2*(.95*pw(wp.xz+r.xz*160.)+.55*uLitN)*uLit;
    if(r.y<.1){vec4 l=texture2D(uLM,(wp.xz+r.xz*9.)/LMSIZE+.5);c=mix(c,l.rgb*.35*exp(-max(wp.y,0.)/14.)+uAmbB*.4,smoothstep(.1,-.25,r.y));}
    return c;
  }
  vec3 fog(vec3 c,vec3 wp){
    vec3 v=wp-cameraPosition; float t=length(v); vec3 d=v/t; float dy=abs(d.y)<1e-3?1e-3:d.y;
    float f=uFogA*exp(-max(cameraPosition.y,0.)*uFogK)*(1.-exp(-t*dy*uFogK))/(dy*uFogK);
    f=1.-exp(-max(f,0.));
    vec3 fc=skyCol(normalize(vec3(d.x,max(d.y,0.)*.6+.015,d.z)))*.92+uCity*exp(-max(wp.y,0.)/90.);
    vec3 o=mix(c,fc,clamp(f,0.,1.));float s=o.r+o.g+o.b;return s>=0.&&s<3e3?min(o,vec3(60.)):vec3(0.);
  }
  // light from signs and shops (baked, fades with height), lamps nearby, and the giant holograms
  vec3 lightAt(vec3 wp,vec3 N){
    float h=max(wp.y,0.);
    vec3 L=texture2D(uLM,(wp.xz+N.xz*1.5)/LMSIZE+.5).rgb; L*=1./(1.+.62*max(L.r,max(L.g,L.b))); L*=(exp(-h/6.5)*.8+exp(-h/24.)*.2)*(.72+.28*N.y)*pw(wp.xz+N.xz*1.5);
    bool in_=indoors(wp,N); if(in_)L=vec3(.05,.035,.022);
    for(int i=0;i<${NL};i++){vec3 q=uPL[i].xyz-wp;float r=uPL[i].w,d2=dot(q,q);if(d2<r*r&&!(in_&&r>8.)){float d=sqrt(d2)+2e-3;float a=1.-d/r;L+=uPC[i]*a*a*(max(dot(N,q/d),0.)*.8+.25);}}
    return L+torch(wp,N);
  }
  vec3 bigLight(vec3 wp,vec3 N){vec3 L=vec3(0.);if(indoors(wp,N))return L;for(int i=0;i<${NB};i++){vec3 q=uBL[i].xyz-wp;float d=length(q),r=uBL[i].w;float a=max(0.,1.-d/r);L+=uBC[i]*a*a*(max(dot(N,q/d),0.)*.85+.15);}return L;}
  float flick(float s){if(s<.004||uCalm>.5)return 1.;float t=uTime*(.6+s)+s*91.;float g=ns(vec2(t*1.7,s*31.));float burst=step(.92,h11(floor(t*.23)+s*13.));return mix(1.,.55+.45*smoothstep(.3,.6,g),burst);}
  `;
  VC.GLSL = COMMON;

  const mat = o => { const { own, ...rest } = o; return new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, own || {}) }, rest)); };
  VC.mat = {};

  /* ---- painted props, street furniture, neon tube, vehicles ---- */
  const solidV = inst => `
  attribute vec4 aCol,aFx; ${inst ? 'attribute vec4 iPos,iCol;attribute float iSc;' : ''}
  varying vec4 vCol,vFx; varying vec3 vN,vWP;
  void main(){
    vCol=aCol; vFx=aFx; vec3 p=position,n=normal;
    ${inst ? `float c=cos(iPos.w),s=sin(iPos.w); p*=iSc; p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iPos.xyz; n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z); if(aFx.w>.5)vCol.rgb*=iCol.rgb; if(aFx.z>.99)vFx.y=aFx.y*.999+iCol.a*2.; else if(aFx.y>.0)vFx.y=fract(aFx.y+iCol.a);` : 'p=(modelMatrix*vec4(p,1.)).xyz; n=mat3(modelMatrix)*n;'}
    vN=n; vWP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;
  const solidF = `
  ${COMMON}
  varying vec4 vCol,vFx; varying vec3 vN,vWP; uniform float uSig;
  void main(){
    vec3 base=vCol.rgb*vCol.rgb; vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vWP); if(dot(N,V)<0.&&!gl_FrontFacing)N=-N;
    vec3 lt=mix(uAmbB,uAmbT,N.y*.5+.5)+lightAt(vWP,N)+bigLight(vWP,N)+uKeyCol*max(dot(N,uKeyDir),0.);
    vec3 c=base*lt; float g=vFx.x;
    if(g>.02){vec3 R=reflect(-V,N);float F=mix(.1,.9,pow(1.-clamp(dot(N,V),0.,1.),3.));F=mix(F,.85,step(.85,g));vec3 e=envCol(R,vWP);c=mix(c,e*mix(vec3(1.),sqrt(base)*1.15,step(.85,g)),F*g);}
    float f; if(vFx.z>.99){float ax=step(1.,vFx.y),ln=vFx.y-ax*2.,ph=mod(uSig+12.*ax,24.);float on=ln<.25?step(11.,ph):ln<.75?step(9.,ph)*step(ph,11.):step(ph,9.);f=.03+on;}else f=flick(vFx.y); if(vFx.z>.003&&vFx.z<.99){float k=fract(vFx.z*5.-uTime*.7);f*=uCalm>.5?.8:.25+1.1*smoothstep(.55,.95,k);}
    #ifdef LIVE
    float P=1.;
    #else
    float P=pwf(vWP); { float w=fbm(vWP.xz*.55+vWP.y*.8); c*=.62+.5*w; if(N.y>.55&&vCol.a<.02){float m=smoothstep(.52,.68,ns(vWP.xz*.42)+.25*ns(vWP.xz*2.7)-.12);c=mix(c,vec3(.05,.085,.022)*(.5+ns(vWP.xz*9.))*lt,m*.62);} }
    #endif
    c+=base*vCol.a*8.*f*P+base*vCol.a*lt*.5*(1.-P);
    gl_FragColor=vec4(fog(c,vWP),1.);
  }`;
  VC.mat.solid = mat({ vertexShader: solidV(0), fragmentShader: solidF });
  VC.mat.solid2 = mat({ vertexShader: solidV(0), fragmentShader: solidF, side: THREE.DoubleSide });
  VC.mat.inst = mat({ vertexShader: solidV(1), fragmentShader: solidF });
  VC.mat.live = mat({ vertexShader: solidV(0), fragmentShader: solidF, defines: { LIVE: 1 } });
  VC.mat.instLive = mat({ vertexShader: solidV(1), fragmentShader: solidF, defines: { LIVE: 1 } });
  VC.mat.solidV = solidV; VC.mk = mat;

  /* ---- building walls: every window is drawn here, with a room behind it up close ---- */
  VC.mat.facade = mat({
    vertexShader: `attribute vec4 aCol,aFx; attribute vec2 aEx; varying vec2 vUV,vDim; varying vec3 vN,vWP,vCol; varying vec4 vFx;
    void main(){vUV=uv;vDim=aEx;vCol=aCol.rgb;vFx=aFx;vN=normal;vWP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    ${COMMON} uniform vec3 uAcc[12];
    varying vec2 vUV,vDim; varying vec3 vN,vWP,vCol; varying vec4 vFx;
    float gSeed,gLit;
    vec4 room(vec2 q,float s){
      vec2 id=floor(q/s); float h=h21(id+gSeed*7.31+s*3.1),h2=h21(id*1.71+gSeed*2.3+9.);
      float on=smoothstep(gLit+.02,gLit-.02,h); on=mix(gLit,on,1./(1.+(s-1.)*.4));
      vec3 c=h2<.44?vec3(1.,.72,.38):h2<.68?vec3(1.,.55,.22):h2<.85?vec3(.72,.86,1.):h2<.94?vec3(.3,.95,.82):vec3(1.,.32,.55);
      float br=h21(id+31.7); return vec4(c*(.16+.95*br*br*br),on);
    }
    void main(){
      vec3 N=normalize(vN),V=cameraPosition-vWP; float dist=length(V); V/=dist;
      int st=int(vFx.x+.5); gSeed=floor(vFx.y+.5); float P=pwf(vWP),PR=pw(vWP.xz); gLit=vFx.z/255.*uLit*PR*.82; float af=floor(vFx.w+.5); int fl=int(af/16.); vec3 acc=uAcc[int(mod(af,16.))]; acc*=acc;
      vec3 base=vCol*vCol; vec2 cs=vec2(3.,3.4); vec4 m=vec4(.2,.2,.24,.16); float glassy=.3,grp=1.; bool port=false,none=false;
      if(st==0){cs=vec2(2.1,3.7);m=vec4(.27,.27,.13,.1);}
      else if(st==1){cs=vec2(1.55,3.9);m=vec4(.04,.04,.1,.03);grp=3.;glassy=.95;gLit*=.62;}
      else if(st==2){cs=vec2(3.1,3.3);m=vec4(.31,.31,.27,.2);}
      else if(st==3){cs=vec2(3.6,3.7);m=vec4(0.,0.,.36,.14);glassy=.6;}
      else if(st==4){cs=vec2(3.4,3.4);port=true;glassy=.55;}
      else if(st==5){cs=vec2(5.,5.2);m=vec4(.12,.12,.58,.14);}
      else if(st==6){none=true;cs=vec2(4.,4.);}
      else {none=true;cs=vec2(2.4,60.);}
      float n=max(1.,floor(vDim.y/cs.x+.5)); cs.x=vDim.y/n;
      vec2 p=vUV/cs,w=fwidth(p),f=fract(p); float fw=max(w.x,w.y); vec2 aa=min(w*.75,vec2(.5));
      float win=0.,edge=0.;
      if(!none){
        if(port){vec2 q=(f-.5)*cs;float r=length(q),a=max(fwidth(vUV.y),fwidth(vUV.x))*.8;win=smoothstep(1.08+a,1.08-a,r);edge=smoothstep(.12+a,.02,abs(r-1.2));win=mix(win,.32,smoothstep(.4,1.2,fw));}
        else{float wx=m.x>0.?smoothstep(m.x-aa.x,m.x+aa.x,f.x)*smoothstep(m.y-aa.x,m.y+aa.x,1.-f.x):1.-.7*smoothstep(.03+aa.x,.03-aa.x,min(f.x,1.-f.x))*step(fw,.5);
          float wy=smoothstep(m.z-aa.y,m.z+aa.y,f.y)*smoothstep(m.w-aa.y,m.w+aa.y,1.-f.y);win=wx*wy;win=mix(win,(1.-m.x-m.y)*(1.-m.z-m.w),smoothstep(.4,1.2,fw));}
      }
      bool street=(fl&8)!=0; if(street&&vUV.y<4.4){win=0.;}
      // wall
      vec3 wallc=base;
      if(st==0)wallc*=.72+.5*smoothstep(.0,.2,abs(f.x-.5)-.18);
      if(st==2&&fw<.25){vec2 b=vUV*vec2(3.6,11.);b.x+=.5*mod(floor(b.y),2.);vec2 bf=fract(b);float mort=step(.06,bf.x)*step(.12,bf.y);wallc*=mix(1.,.62+.38*mort+.16*(h21(floor(b))-.5),smoothstep(.25,.08,fw));}
      if(st==5)wallc*=.8+.3*smoothstep(.2,.8,abs(fract(vUV.x*1.6)-.5)*2.);
      if(none&&st==6){vec2 q=abs(fract(vUV/4.)-.5);wallc*=1.-.45*smoothstep(.485,.5,max(q.x,q.y))*step(fw,.6);}
      if(st==7){wallc*=.6+.6*abs(f.x-.5)*2.;}
      if(street&&vUV.y<4.4){wallc*=.55+.25*step(.5,fract(vUV.y*.9));}
      wallc*=.86+.28*ns(vUV*.6+gSeed);
      { float streak=ns(vec2(vUV.x*1.9+gSeed,vUV.y*.05))*ns(vec2(vUV.x*.5,vUV.y*.11+gSeed)); wallc*=mix(1.,.42,smoothstep(.18,.5,streak)); wallc=mix(wallc,vec3(.09,.075,.055),.32*smoothstep(.45,.75,ns(vUV*.23+gSeed*1.3))); }
      vec3 lt=mix(uAmbB,uAmbT,.5+.3*min(1.,vWP.y/120.))+lightAt(vWP,N)+bigLight(vWP,N)+uKeyCol*max(dot(N,uKeyDir),0.);
      vec3 c=wallc*lt;
      if((fl&4)!=0)c+=wallc*(acc*.75+.12)*exp(-vUV.y/8.5)*2.1*uLit*P;
      // glass
      if(win>.002){
        vec3 R=reflect(-V,N); float F=.05+.75*pow(1.-clamp(dot(N,V),0.,1.),3.5);
        vec3 g=vec3(.004,.008,.012)+envCol(R,vWP)*F*glassy+torch(vWP,N)*.03; vec2 bi=floor(p),bf=f-.5; float bh=h21(bi+gSeed*3.3+11.),brk=0.,brd=0.; if(fw<.45){ if(bh<.26){float an=atan(bf.y,bf.x);float rr=.16+.2*ns(vec2(an*2.6+bh*90.,bh*40.))+.08*ns(vec2(an*9.,bh*7.));brk=smoothstep(rr+fw*.5,rr-fw*.5,length(bf));float ck=smoothstep(.03+fw,.0,abs(fract(an*1.6+bh*9.)-.5)*length(bf));g+=ck*.05*lt*(1.-brk);} else if(bh>.93-.25*step(vUV.y,14.)){float by=fract(vUV.y*2.6+bh*7.+vUV.x*(bh-.95));brd=step(.12,by)*step(h21(vec2(floor(vUV.y*2.6+bh*7.),bh)),.78);} }
        float lv=max(0.,log2(max(fw*1.7,1e-3))),l0=floor(lv); vec2 rp=p/vec2(grp,1.); vec4 rm=mix(room(rp,exp2(l0)),room(rp,exp2(l0+1.)),lv-l0);
        vec3 il=rm.rgb*rm.a;
        #ifdef INTERIOR
        if(fw<.16&&rm.a>.05){
          vec3 T=normalize(cross(vec3(0,1,0),N)); vec3 rd=vec3(dot(-V,T),-V.y,max(dot(-V,-N),.02)); vec2 rf=fract(rp); vec3 bx=vec3(cs.x*grp,cs.y,4.2),ro=vec3(rf*bx.xy,0.);
          vec3 tt=(step(vec3(0.),rd)*bx-ro)/(rd+vec3(1e-5)); float t=min(tt.x,min(tt.y,tt.z)); vec3 h=ro+rd*t; vec2 id=floor(rp); float k=h21(id+gSeed);
          float sh=t==tt.z?.8:t==tt.y?(rd.y>0.?1.25:.38):.55; sh*=.55+.6*(h.y/bx.y);
          if(t==tt.z){vec2 q=h.xy/bx.xy; float fu=step(q.y,.2+.35*k)*step(.1+.5*k,q.x)*step(q.x,.55+.45*k); sh*=1.-.6*fu; float px=.2+.6*h11(id.x+id.y*7.+gSeed)+.06*sin(uTime*.35+k*40.); vec2 a=vec2((q.x-px)*bx.x,h.y); float pe=smoothstep(.26,.22,abs(a.x))*step(a.y,1.35)+smoothstep(.17,.13,length(a-vec2(0.,1.55))); sh*=1.-.85*clamp(pe,0.,1.)*step(.62,k);}
          float cur=step(.55,h21(id+77.)); vec2 cf=rf; sh=mix(sh,.75+.25*sin(cf.x*60.*grp),cur*step(.62,cf.y+.4*step(.5,k)));
          il=rm.rgb*rm.a*mix(1.,sh*1.25,smoothstep(.16,.07,fw));
        }
        #endif
        g+=il*1.15*(1.-brk*.7); g=mix(g,vec3(.0015,.002,.0025)+il*.5,brk); g=mix(g,vec3(.075,.052,.032)*(.6+.6*ns(vec2(vUV.x*3.,vUV.y*30.)))*lt,brd); c=mix(c,g,win);
      }
      c=mix(c,(base*.9+acc*.3)*mix(lt*1.3,vec3(1.),P),edge*.4*step(fw,.7));
      // neon trim
      float e=0.; float ay=fwidth(vUV.y),ax=fwidth(vUV.x);
      if((fl&1)!=0){float d=abs(vDim.x-vUV.y-.45),hw=max(.1,ay*.8);e+=smoothstep(hw,hw*.3,d)*.1/hw;}
      if((fl&2)!=0){float d=min(vUV.x,vDim.y-vUV.x),hw=max(.12,ax*.8);e+=smoothstep(hw,hw*.2,d)*.12/hw;}
      if(st==7){float d=abs(f.x-.5)*cs.x,hw=max(.07,ax*.8);e+=smoothstep(hw,hw*.3,d)*.07/hw*(.35+.65*smoothstep(.0,.1,fract(vUV.y/60.+gSeed*.13-uTime*.03)));}
      c+=(acc+.03)*e*3.2*P;
      // creeper: thick at the pavement, thinning as it climbs, trailing from ledges
      { float cl=fbm(vec2(vUV.x*.11+gSeed,vUV.y*.045+gSeed*.3))+.22*ns(vUV*.7)-.0045*vUV.y-.30*smoothstep(0.,60.,vWP.y); float iv=smoothstep(.50,.56,cl+.10*ns(vUV*2.3)); if(iv>.01){float lf=ns(vUV*7.)*.6+ns(vUV*17.)*.4; vec3 gr=mix(vec3(.012,.024,.007),vec3(.045,.085,.020),lf); gr=mix(gr,vec3(.10,.055,.018),.55*smoothstep(.62,.8,ns(vUV*.9+4.))); c=mix(c,gr*lt*1.05,iv*smoothstep(.28,.42,lf+.35*smoothstep(.5,.62,cl)));} }
      gl_FragColor=vec4(fog(c,vWP),1.);
    }`
  });
  VC.mat.facade.defines = { INTERIOR: 1 };

  /* ---- signs, billboards, shop windows ---- */
  const ATLAS = `
  uniform sampler2D uA0,uA1,uA2,uA3,uA4;
  vec2 cellUV(float L,float c,vec2 l){
    c=floor(c+.5); vec2 g=vec2(4.,8.); if(L>.5&&L<1.5)g=vec2(8.,4.); else if(L>1.5&&L<2.5)g=vec2(4.,16.); else if(L>2.5&&L<3.5){g=vec2(16.,4.);c+=32.;} else if(L>4.5)g=vec2(1.,8.);
    if(L<4.5)l.x=clamp(l.x,.006,.994); l.y=clamp(l.y,.008,.992); float x=mod(c,g.x),y=floor(c/g.x+.001); return vec2((x+l.x)/g.x,1.-(y+1.-l.y)/g.y);
  }
  vec4 atlas(float L,vec2 u,vec2 dx,vec2 dy){
    if(L<.5)return textureGrad(uA0,u,dx,dy); if(L<1.5)return textureGrad(uA1,u,dx,dy); if(L<3.5)return textureGrad(uA2,u,dx,dy); if(L<4.5)return textureGrad(uA3,u,dx,dy); return textureGrad(uA4,u,dx,dy);
  }
  vec2 gridOf(float L){return L<.5?vec2(4.,8.):L<1.5?vec2(8.,4.):L<2.5?vec2(4.,16.):L<3.5?vec2(16.,4.):L<4.5?vec2(4.,8.):vec2(1.,8.);}
  `;
  VC.ATLAS = ATLAS;
  const signV = `attribute vec4 aCol,aFx,aEx; varying vec2 vUV; varying vec4 vEx,vCol; varying float vMode; varying vec3 vN,vWP;
    void main(){vUV=uv;vEx=aEx;vCol=aCol;vMode=aFx.x;vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*normal;vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  VC.mat.sign = mat({
    side: THREE.DoubleSide, vertexShader: signV,
    fragmentShader: `
    ${COMMON} ${ATLAS}
    varying vec2 vUV; varying vec4 vEx,vCol; varying float vMode; varying vec3 vN,vWP;
    void main(){
      float L=vEx.x,cell=vEx.y,seed=vEx.z,br=vEx.w; int mode=int(vMode+.5);
      vec3 N=normalize(vN),V=normalize(cameraPosition-vWP); vec2 l=vUV; if(!gl_FrontFacing){N=-N;l.x=1.-l.x;}
      vec2 g=gridOf(L); vec2 dx=dFdx(vUV)/g,dy=dFdy(vUV)/g; if(!gl_FrontFacing){dx.x=-dx.x;dy.x=-dy.x;}
      float px=max(length(dFdx(vUV)*vec2(512./(g.x>7.?2.:1.),256.)),1e-4);
      vec3 c; float f=1.;
      if(mode==2){ // LED wall that changes its mind every few seconds
        float per=9.+seed*7.,k=uTime/per+seed*13.,id=floor(k),fr=fract(k)*per,n=L<.5?32.:32.; float rowh=h21(vec2(floor(l.y*22.),id));
        float adv=(fr<.7&&uCalm<.5)?step(rowh*.65,fr):1.; float a=mod(cell+floor(id+adv-1.)*7.,n); vec2 q=l; if(fr<.7&&uCalm<.5)q.x=fract(q.x+(1.-adv)*0.+(rowh-.5)*.25*smoothstep(.7,.2,fr)*smoothstep(0.,.2,fr));
        c=atlas(L,cellUV(L,a,q),dx,dy).rgb; c*=c; c*=1.25/(1.+1.1*dot(c,vec3(.3,.6,.1))); c*=1.+.08*sin(l.y*6.-uTime*1.7);
        float led=smoothstep(.55,.2,px); vec2 d=fract(l*vec2(L<.5?256.:128.,L<.5?128.:256.))-.5; c*=mix(1.,1.7*smoothstep(.52,.2,length(d)),led*.8);
      }else if(mode==5){ // shop window with a little depth
        vec3 T=normalize(cross(vec3(0,1,0),N)); vec2 par=vec2(dot(V,T),V.y)/max(dot(V,N),.25)*vec2(.035,.05); vec2 q=clamp((l-.5)*.92+.5-par,.004,.996);
        c=atlas(L,cellUV(L,cell,q),dx,dy).rgb; c*=c; c*=.62; float fr=max(step(l.y,.045),step(.955,l.y)); vec2 mu=abs(l-vec2(.985,.5)); fr=max(fr,max(step(l.x,.018),step(.982,l.x))); fr=max(fr,step(abs(l.x-.735),.008));
        c=mix(c,vec3(.03)*(lightAt(vWP,N)+.3),fr); vec3 R=reflect(-V,N); float F=pow(1.-clamp(dot(N,V),0.,1.),3.); c+=envCol(R,vWP)*F*.5; br*=mix(.35,1.,uLit);
      }else if(mode==6){ // ribbon of scrolling text
        vec2 q=vec2(fract(l.x*seed-uTime*.025*(uCalm>.5?.4:1.)),l.y); dx*=vec2(seed,1.); dy*=vec2(seed,1.); c=atlas(L,cellUV(L,cell,q),dx,dy).rgb; c*=c*vCol.rgb*vCol.rgb*1.6;
      }else{
        c=atlas(L,cellUV(L,cell,l),dx,dy).rgb; c*=c; if(mode==1)f=flick(seed);
        if(mode==4){float b=min(min(l.x,1.-l.x)*3.,min(l.y,1.-l.y)); if(b<.055){float s=(l.x+l.y)*26.; float on=step(.5,fract(s*.5-(uCalm>.5?0.:uTime*1.6))); c=mix(vec3(.1,.02,.02),vec3(1.,.8,.42)*2.2*(.25+on),smoothstep(.5,.2,abs(fract(s)-.5)));}}
      }
      float gz=.55+.45*max(dot(N,V),0.); float P=pwf(vWP); if(P>.5&&uCalm<.5&&fract(seed*7.31)<.10){float g=ns(vec2(uTime*1.9,seed*90.));f*=mix(1.,.35+.65*smoothstep(.3,.6,g),step(.8,h11(floor(uTime*.3)+seed*31.)));l.y+=0.;} vec3 lt=mix(uAmbB,uAmbT,N.y*.5+.5)+lightAt(vWP,N)+uKeyCol*max(dot(N,uKeyDir),0.); float dirt=.35+.65*smoothstep(.25,.7,fbm(l*vec2(5.,3.)+seed*20.)); vec3 dead=mode==2?(vec3(.010,.012,.015)+.05*c)*lt+envCol(reflect(-V,N),vWP)*.05*(.4+.6*smoothstep(.45,.5,abs(ns(l*vec2(9.,6.)+seed*9.)-.5)+.45)):mix(vec3(dot(c,vec3(.3,.6,.1))),c,.55)*.34*dirt*lt; c=mix(dead,c*br*f*gz+dead*.25,P); c+=.006*uAmbT;
      gl_FragColor=vec4(fog(c,vWP),1.);
    }`
  });

  /* ---- light you can walk through: hologram panels and projected figures ---- */
  const holoOpts = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  VC.mat.holoPanel = mat(Object.assign({}, holoOpts, {
    vertexShader: signV,
    fragmentShader: `
    ${COMMON} ${ATLAS} varying vec2 vUV; varying vec4 vEx,vCol; varying float vMode; varying vec3 vN,vWP;
    void main(){
      float L=vEx.x,seed=vEx.z; vec2 l=vUV; if(!gl_FrontFacing)l.x=1.-l.x; vec2 g=gridOf(L); vec2 dx=dFdx(vUV)/g,dy=dFdy(vUV)/g;
      float gl=uCalm>.5?0.:step(.93,h11(floor(uTime*7.)+seed*50.))*(h21(vec2(floor(l.y*30.),floor(uTime*20.)))-.5)*.12; l.x=clamp(l.x+gl,0.,1.);
      vec2 q=l; if(vMode>5.5){q.x=fract(l.x*seed-uTime*.02);dx*=vec2(seed,1.);dy*=vec2(seed,1.);} float cell=vEx.y; if(vMode<2.5&&vMode>1.5)cell=mod(cell+floor(uTime/11.+seed*9.)*5.,32.);
      vec3 c=atlas(L,cellUV(L,cell,q),dx,dy).rgb; c*=c; float lum=dot(c,vec3(.3,.6,.1)); vec3 t=vCol.rgb*vCol.rgb; c=mix(c,t*(lum*1.4+.05),.35)*1.25;
      float sc=.72+.28*sin(vWP.y*38.-uTime*5.); sc=mix(sc,.8,smoothstep(.02,.1,fwidth(vWP.y))); float e=vMode>5.5?1.:smoothstep(0.,.04,l.x)*smoothstep(1.,.96,l.x)*smoothstep(0.,.06,l.y)*smoothstep(1.,.97,l.y);
      float d=length(cameraPosition-vWP),fa=exp(-d*uFogA*.8); c*=sc*e*fa*vEx.w*(.9+.1*sin(uTime*13.+seed*40.)); gl_FragColor=vec4(c*pwf(vWP),1.);
    }`
  }));
  // figures: aCol.rgb tint, aCol.a strength; aFx.x marks solid parts, aFx.y sway weight, aFx.z part id
  VC.holoMat = (vert = '', live) => mat(Object.assign({}, holoOpts, live ? { defines: { LIVE: 1 } } : {}, {
    own: { uTint: { value: new V3(1, 1, 1) }, uAmp: { value: .64 }, uY: { value: new THREE.Vector2(0, 10) }, uK: { value: 0 } },
    vertexShader: `uniform float uTime,uCalm,uK; attribute vec4 aCol,aFx; varying vec4 vCol; varying vec3 vN,vWP,vOP; varying float vK;
      void main(){vec3 p=position,n=normal; vCol=aCol; vK=aFx.x; {${vert}}
        vOP=p; vec4 w=modelMatrix*vec4(p,1.); float t=floor(uTime*9.); float j=uCalm>.5?0.:step(.965,fract(sin(t*12.9)*43758.5)); w.x+=j*sin(w.y*3.+t)*.6; vWP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${COMMON} uniform vec3 uTint; uniform float uAmp; uniform vec2 uY; varying vec4 vCol; varying vec3 vN,vWP,vOP; varying float vK;
      void main(){
        vec3 V=normalize(cameraPosition-vWP); vec3 N=normalize(vN); float r=1.-abs(dot(N,V)); float fr=.1+1.15*r*r;
        float fy=fwidth(vWP.y); float sc=.62+.38*sin(vWP.y*9.-uTime*3.5); sc=mix(sc,.7,smoothstep(.12,.45,fy)); float big=.85+.3*smoothstep(.9,1.,sin(vWP.y*.35-uTime*.9));
        float base=smoothstep(uY.x,uY.x+(uY.y-uY.x)*.22,vOP.y)*.75+.25; vec3 b=vCol.rgb*vCol.rgb*uTint;
        float d=length(cameraPosition-vWP); vec3 c=b*(fr+vK*.55)*sc*big*base*uAmp*(vCol.a*2.)*exp(-d*uFogA*.55);
        #ifndef LIVE
        c*=pwf(vWP);
        #endif
        gl_FragColor=vec4(c,1.);
      }`
  }));

  /* ---- ground: streets, pavements, plazas, water, all reflecting the neon ---- */
  VC.mat.ground = mat({
    own: {},
    vertexShader: `attribute vec4 aCol,aFx; varying vec3 vN,vWP,vCol; varying float vK; varying vec4 vR; uniform mat4 uRM;
      void main(){vK=aFx.x*255.;vN=normal;vCol=aCol.rgb;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vR=uRM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `
    ${COMMON} uniform sampler2D uRefl; uniform float uReflOn; varying vec3 vN,vWP,vCol; varying float vK; varying vec4 vR;
    float ln(float d,float w,float a){float h=max(w,a*.7);return smoothstep(h+a*.6,h-a*.6,abs(d))*w/h;}
    void main(){
      int k=int(vK+.5); vec3 N=normalize(vN),V=cameraPosition-vWP; float dist=length(V); V/=dist; vec2 p=vWP.xz; float a=max(fwidth(p.x),fwidth(p.y)); float near=smoothstep(.35,.05,a);
      vec3 b=vCol*vCol; float rough=.72,refl=.16; vec3 glow=vec3(0.); vec2 bump=vec2(0.); float mac=fbm(p*.045);
      // puddles shrink into the dips as the street dries, and the sheen goes first
      float pud=smoothstep(mix(.63,.44,uWet),mix(.75,.58,uWet),mac+.12*ns(p*.6))*smoothstep(.02,.3,uWet); pud=max(pud,uWet*uWet*.8);
      if(N.y<.5){pud=0.;refl=.05;}
      else if(k==0){
        vec2 q=mod(p+1050.,100.)-50.; float ax=abs(q.x),az=abs(q.y); bool ns_=ax<9.2,ew=az<9.2; b=vec3(.016,.018,.024)*(.8+.5*ns(p*2.3)*near+.3*mac);
        float u=ns_?q.x:q.y,s=ns_?q.y:q.x; float mark=0.;
        if(!(ns_&&ew)){
          float along=abs(s); float dash=smoothstep(.0,.02+a*.2,abs(fract(s/8.)-.5)-.22);
          mark+=(ln(abs(u)-.18,.07,a)*vec3(1.,.72,.2)).x*step(13.8,along); vec3 yl=vec3(.55,.33,.06)*ln(abs(u)-.2,.07,a)*step(14.5,along); b+=yl;
          b+=vec3(.32)*ln(abs(u)-4.5,.07,a)*dash*step(14.5,along); b=mix(b,vec3(.017,.018,.021),.0);
          float cw=smoothstep(9.9-a,9.9+a,along)*smoothstep(13.4+a,13.4-a,along)*step(abs(u),8.5); float st=smoothstep(.27,.23,abs(fract(u/1.3)-.5)); st=mix(st,.5,smoothstep(.15,.6,a)); b=mix(b,vec3(.34,.35,.36)*(.7+.5*ns(p*3.)),cw*st*.85);
          b+=vec3(.3)*ln(along-14.3,.18,a)*step(abs(u),8.4);
          // guide lights set in the kerb
          float gd=ln(abs(u)-8.75,.05,a); float bead=mix(smoothstep(.2,.1,abs(fract(s*.5)-.5)),.3,smoothstep(.1,.4,a)); glow+=mix(vec3(.05,.9,.75),vec3(1.,.25,.2),step(0.,u*(ns_?1.:-1.)))*gd*bead*1.6;
        }
        rough=mix(.88,.06,pud); refl=mix(.1,.95,pud);
      }else if(k==1){
        vec2 q=p/1.6; vec2 e=abs(fract(q)-.5); b*=(.8+.35*h21(floor(q))*near)*(1.-.45*smoothstep(.47,.5,max(e.x,e.y))*near)*(.8+.4*mac); rough=mix(.84,.12,pud*.8); refl=mix(.07,.8,pud);
      }else if(k==2){ // plaza terrazzo with inlaid rings
        float r=length(p),t=atan(p.y,p.x); vec2 q=p/2.4; float ch=mod(floor(q.x)+floor(q.y),2.); b*=.75+.3*ch*near+.15*near*step(.93,h21(floor(p*9.))); float ring=ln(mod(r,14.)-7.,.12,a); b+=vec3(.35,.22,.1)*ring; rough=mix(.58,.05,pud); refl=mix(.2,.95,pud);
      }else if(k==3){ float g=ns(p*3.)*.6+ns(p*13.)*.4; b*=.55+.9*g; refl=.03; rough=1.; pud*=.0;
      }else if(k==4){ vec2 q=vec2(p.x*.5,p.y*2.6); b*=(.65+.5*h21(floor(q)))*(1.-.6*smoothstep(.44,.5,abs(fract(q.y)-.5))*near); rough=mix(.8,.15,pud); refl=mix(.12,.7,pud);
      }else if(k==5){ // open water
        float t=uTime*.5; float s1=smoothstep(2.5,.1,a); vec2 q=p*.12; bump=vec2(fbm(q+vec2(t*.35,t*.2))-fbm(q+vec2(1.3+t*.35,t*.2)),fbm(q+vec2(t*.2,-t*.3))-fbm(q+vec2(t*.2,1.3-t*.3)))*.9; bump+=(vec2(ns(p*1.3+t),ns(p*1.3-t+40.))-.5)*.35*s1; b=vec3(.004,.016,.022); rough=.2+.25*smoothstep(80.,500.,dist); refl=1.;
      }else if(k==6){ vec2 q=p/6.; vec2 e=abs(fract(q)-.5); b*=(.75+.35*mac)*(1.-.4*smoothstep(.485,.5,max(e.x,e.y))); rough=mix(.86,.1,pud); refl=mix(.09,.9,pud); float hz=step(.5,fract((p.x+p.y)*.6));
      }else if(k==7){ // still pool
        float t=uTime*.6; bump=(vec2(ns(p*.5+t*.6),ns(p*.5-t*.5+9.))-.5)*.16+(vec2(ns(p*2.2+t),ns(p*2.2-t+5.))-.5)*.05; b=vec3(.004,.02,.024); rough=.04; refl=1.;
      }else{ b*=.8+.4*mac; }
      if(uRain>.02&&N.y>.5&&near>.02){vec2 q=p*1.6,i=floor(q);float r=0.;for(int j=0;j<2;j++){vec2 o=i+float(j)*7.;float tt=fract(uTime*1.3+h21(o)*7.);vec2 c0=vec2(h21(o+3.),h21(o+5.))*.5+.25;float d=length(fract(q)-c0);r+=smoothstep(.06,.0,abs(d-tt*.42))*(1.-tt);q+=.37;i=floor(q);}bump+=r*.22*uRain*near;}
      if(N.y>.5&&k!=5&&k!=7){
        float cr=abs(fbm(p*.33+3.)-.5)+.6*abs(fbm(p*1.3+9.)-.5); float ck=smoothstep(.055,.012,cr)*smoothstep(.30,.02,a); float wear=fbm(p*.21+40.); b*=mix(1.,.45,ck); b*=.72+.5*wear; b=mix(b,vec3(.045,.036,.026),.45*smoothstep(.55,.72,fbm(p*.13+70.)));
        float edge=0.; if(k==0){vec2 q=mod(p+1050.,100.)-50.;float ax=abs(q.x),az=abs(q.y);float m=ax<9.2&&az<9.2?0.:(ax<9.2?ax:az);edge=smoothstep(6.6,9.,m);}
        float gm=smoothstep(.56,.70,fbm(p*.17+20.)+.34*edge+.30*ck+.12*ns(p*2.1)-.03); float gr=ns(p*21.)*.6+ns(p*47.)*.4; vec3 gc=mix(vec3(.012,.022,.006),vec3(.05,.085,.022),gr); gc=mix(gc,vec3(.085,.062,.024),.6*smoothstep(.5,.8,ns(p*.6+8.))); b=mix(b,gc,gm*smoothstep(.2,.42,gr+.25*gm)); pud*=1.-gm*.8; refl*=1.-gm*.85;
        vec2 lc=floor(p*4.5),lf=fract(p*4.5)-.5; float lh=h21(lc),la=lh*97.; lf+=.22*vec2(cos(la*3.),sin(la*5.)); lf=mat2(cos(la),-sin(la),sin(la),cos(la))*lf; float lv=step(.74,h21(lc+9.))*smoothstep(.45,.7,ns(p*.35+60.))*near*smoothstep(.19,.15,length(lf*vec2(1.,2.1+1.2*abs(lf.x)*4.))); b=mix(b,mix(vec3(.10,.050,.016),vec3(.05,.04,.012),lh)*(.6+.8*step(0.,lf.y)*.5),lv*.9);
        float bl=smoothstep(.70,.76,fbm(p*.27+130.))*smoothstep(.35,.6,ns(p*3.)); b=mix(b,vec3(.022,.006,.005),bl*.75); }
      vec3 lm=lightAt(vWP,vec3(0.,1.,0.)); float ao=texture2D(uLM,p/LMSIZE+.5).a;
      vec3 c=b*(uAmbT*.9+lm+uKeyCol*max(uKeyDir.y,0.))*exp(-ao*1.3*step(vWP.y,2.));
      if(refl>.01&&N.y>.5){
        float cs=max(V.y,0.); float F=mix(.16,1.,pow(clamp(1.-cs,0.,1.),k==5||k==7?3.2:2.6))*refl; vec3 rc;
        vec3 R=reflect(-V,normalize(vec3(bump.x,1.,bump.y)));
        vec3 sk=skyCol(R)*.9;
        if(uReflOn>.5&&vWP.y<3.){vec2 u=vR.xy/vR.w; float am=12./(12.+dist); u+=bump*vec2(.35,.9)*mix(am,.35,.3); vec2 e=(vec2(ns(p*7.),ns(p*7.+31.))-.5)*rough*.035*near; float lod=rough*5.5; float sm=rough*.07;
          rc=textureLod(uRefl,u+e,lod).rgb*.4+textureLod(uRefl,u+e+vec2(0.,sm),lod+.6).rgb*.28+textureLod(uRefl,u+e-vec2(0.,sm*.8),lod+.6).rgb*.2+textureLod(uRefl,u+e+vec2(0.,sm*2.3),lod+1.4).rgb*.12;
        }else rc=sk+lm*.25;
        c=mix(c,rc,clamp(F,0.,1.)*(1.-.35*rough));
      }
      c+=glow*uLit*pwf(vWP);
      gl_FragColor=vec4(fog(c,vWP),1.);
    }`
  });

  /* ---- sky: dusk, stars, clouds lit from below, a sponsored moon and an orbital ring ---- */
  VC.mat.sky = mat({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*900.,1.); gl_Position=p.xyww;}`,
    fragmentShader: `${COMMON} uniform float uStars,uFlash; uniform sampler2D uA4; uniform float uMoonAd; varying vec3 vD;
      void main(){
        vec3 d=normalize(vD); vec3 c=skyCol(d); float up=smoothstep(.0,.25,d.y);
        // stars
        vec3 q=d*170.; vec3 i=floor(q); float h=fract(sin(dot(i,vec3(12.98,78.23,37.71)))*43758.5); if(h>.985){float r=length(fract(q)-.5); c+=vec3(.8,.9,1.)*smoothstep(.22,.0,r)*(h-.985)*60.*uStars*up*(.7+.3*sin(uTime*2.+h*900.));}
        // orbital ring
        vec3 n=normalize(vec3(.32,.72,.62)); float rd=dot(d,n)+.18; float w=.0045; float ring=smoothstep(w,w*.35,abs(rd)); vec3 t1=normalize(cross(n,vec3(0,0,1))),t2=cross(n,t1); float an=atan(dot(d,t1),dot(d,t2)); float seg=step(.12,fract(an*60.)); float li=step(.9,h11(floor(an*240.)));
        c+=(vec3(.5,.66,.72)*.07*seg+vec3(1.,.8,.45)*li*.5*(.6+.4*sin(uTime*1.5+an*400.)))*ring*up*(.35+.65*uStars);
        // moon, with this evening's sponsor projected on it
        vec3 md=normalize(vec3(.5,.5,-.86)); float mr=.052; vec3 mu=normalize(cross(vec3(0,1,0),md)),mv=cross(md,mu); vec2 mp=vec2(dot(d,mu),dot(d,mv))/mr; float ml=length(mp);
        if(dot(d,md)>0.){ float disc=smoothstep(1.,.975,ml); if(disc>0.){float sh=sqrt(max(0.,1.-ml*ml)); float cr=.72+.28*fbm(mp*3.+4.)-.18*smoothstep(.55,.7,fbm(mp*1.6+9.)); vec3 mc=vec3(1.,.9,.74)*cr*(.3+.5*sh)*.8; vec2 u=vec2(-mp.x/1.62,mp.y/.42)+.5;
            float ad=0.; if(u.y>0.&&u.y<1.&&u.x>0.&&u.x<1.)ad=textureLod(uA4,vec2(u.x*.15625,u.y*.125),1.).r; mc=mix(mc,vec3(.62,.05,.05),ad*.9*uMoonAd); c=mix(c,mc,disc);} c+=vec3(.9,.75,.55)*exp(-max(ml-1.,0.)*1.9)*.07; }
        // clouds
        if(d.y>.01){vec2 cp=d.xz/(d.y+.12)*1.3+vec2(uTime*.006,uTime*.002); float f=fbm(cp)+.35*fbm(cp*3.1+5.); float cl=smoothstep(.78-uClouds*.45,1.05-uClouds*.3,f)*smoothstep(.01,.16,d.y); vec3 lc=mix(uHor*.34+uMid*.4,vec3(.5,.2,.18)*.22+uGlow*.35+uCity*1.6,exp(-d.y*3.5)); c=mix(c,lc*(.45+.6*f),cl*.8);}
        c+=vec3(.42,.5,.62)*uFlash*(.35+.9*smoothstep(.35,.75,fbm(d.xz/(max(d.y,0.)+.18)*1.4)))*smoothstep(-.02,.1,d.y);
        gl_FragColor=vec4(c,1.);
      }`
  });

  /* ---- light map: every sign, lamp and shop splatted onto a plan of the city ---- */
  VC.splats = []; // x, z, radius, r, g, b, ao
  VC.splat = (x, z, r, hex, k) => { const R = (hex >> 16 & 255) / 255, G = (hex >> 8 & 255) / 255, B = (hex & 255) / 255; VC.splats.push(x, z, r, R * R * k, G * G * k, B * B * k, 0); };
  VC.shade = (x, z, w, d, k = 1) => { VC.splats.push(x, z, -1, w, d, k, 1); };

  VC.Engine = class {
    constructor(canvas) {
      THREE.ColorManagement.enabled = false;
      const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
      r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.setPixelRatio(1);
      const gl = r.getContext(); this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); this.type = this.half ? THREE.HalfFloatType : THREE.UnsignedByteType;
      this.aniso = Math.min(8, r.capabilities.getMaxAnisotropy()); this.maxTex = r.capabilities.maxTextureSize;
      this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, .12, 5200); this.cam.layers.enable(1); this.mir = new THREE.PerspectiveCamera(); this.mir.layers.set(1); this.mir.matrixAutoUpdate = true;
      this.scene.matrixWorldAutoUpdate = true; this.scale = 1; this.q = { samples: 4, refl: .5, bloom: 6 };
      this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.fs = new THREE.Mesh(g); this.fs.frustumCulled = false; this.fsScene = new THREE.Scene(); this.fsScene.add(this.fs);
      const FV = 'varying vec2 u; void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
      const pm = (f, un) => new THREE.ShaderMaterial({ vertexShader: FV, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false });
      this.mDown = pm(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float th;vec3 g(vec2 p){vec3 q=texture2D(t,p).rgb;float s=q.r+q.g+q.b;return s>=0.&&s<3e3?min(q,vec3(14.)):vec3(0.);}void main(){vec3 c=g(u)*4.+g(u+px*vec2(1,1))+g(u+px*vec2(-1,1))+g(u+px*vec2(1,-1))+g(u+px*vec2(-1,-1));c/=8.;if(th>0.){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.55,th*1.9,l);}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
      this.mUp = pm(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,u+px*vec2(-2,0)).rgb+texture2D(t,u+px*vec2(2,0)).rgb+texture2D(t,u+px*vec2(0,2)).rgb+texture2D(t,u+px*vec2(0,-2)).rgb+2.*(texture2D(t,u+px*vec2(-1,1)).rgb+texture2D(t,u+px*vec2(1,1)).rgb+texture2D(t,u+px*vec2(-1,-1)).rgb+texture2D(t,u+px*vec2(1,-1)).rgb);gl_FragColor=vec4(c/12.*k,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
      this.mUp.blending = THREE.AdditiveBlending; this.mUp.transparent = true;
      this.mFinal = pm(`varying vec2 u;uniform sampler2D t,bl;uniform float ex,vg,ti,fade,ca,lens,hurt,cold;uniform vec2 res;
        vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
        void main(){vec2 d=u-.5;vec3 c;if(ca>0.){vec2 o=d*dot(d,d)*ca;c=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b);}else c=texture2D(t,u).rgb;
          vec3 b=texture2D(bl,u).rgb;{float s=c.r+c.g+c.b;if(!(s>=0.&&s<3e3))c=b;}c=c+b*.8;c*=ex;float v=1.-vg*dot(d,d)*1.5;c*=v;
          if(lens>.5){vec2 q=d*vec2(res.x/res.y,1.);float r=length(q);c*=smoothstep(.485,.475,r);}
          float l=dot(c,vec3(.25,.6,.15));c=max(mix(vec3(l),c,1.12),0.);c=aces(c);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);{float g=dot(c,vec3(.3,.59,.11));c=mix(c,mix(vec3(g),c,.72)*vec3(.93,1.0,1.06),cold);float ed=smoothstep(.12,.62,dot(d,d)*1.7+.06*sin(ti*.4));c=mix(c,vec3(g*.55,g*.06,g*.05)+vec3(.10,.0,.0)*ed,hurt*ed);c=mix(c,vec3(g),hurt*.35);}c=mix(c,c*vec3(.97,1.01,1.03)+vec3(0.,.004,.008),.6);
          float n=fract(sin(dot(gl_FragCoord.xy+ti,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.014;gl_FragColor=vec4(c*fade,1.);}`,
        { t: { value: null }, bl: { value: null }, ex: { value: 1 }, vg: { value: .55 }, ti: { value: 0 }, fade: { value: 1 }, ca: { value: .006 }, lens: { value: 0 }, hurt: { value: 0 }, cold: { value: 1 }, res: { value: new THREE.Vector2(1, 1) } });
      this.sky = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), VC.mat.sky); this.sky.frustumCulled = false; this.sky.renderOrder = 5; this.sky.layers.enable(1); this.scene.add(this.sky);
      this.tmpM = new THREE.Matrix4(); this.clip = new THREE.Vector4(); this.plane = new THREE.Plane(); this.frame = 0;
    }
    rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), Object.assign({ type: this.type, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }, o)); }
    resize(w, h, dpr) {
      this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); this.r.setSize(W, H, false); this.cam.aspect = w / h; this.alloc();
    }
    alloc() {
      const W = Math.round(this.w * this.dpr * this.scale), H = Math.round(this.h * this.dpr * this.scale), q = this.q;
      for (const t of [this.main, this.refl, ...(this.bl || [])]) t && t.dispose();
      this.main = this.rt(W, H, { depthBuffer: true, samples: q.samples });
      this.refl = q.refl > 0 ? this.rt(W * q.refl, H * q.refl, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) : null;
      VC.U.uRefl.value = this.refl ? this.refl.texture : null; VC.U.uReflOn.value = this.refl ? 1 : 0;
      this.bl = []; let bw = W / 2, bh = H / 2; for (let i = 0; i < q.bloom && bw > 8 && bh > 8; i++) { this.bl.push(this.rt(bw, bh)); bw /= 2; bh /= 2; }
      this.mFinal.uniforms.res.value.set(W, H);
    }
    pass(m, target, clear) { this.fs.material = m; this.r.setRenderTarget(target); if (clear) this.r.clear(true, false, false); this.r.render(this.fsScene, this.fsCam); }
    // draw the city upside-down below the street, for the wet reflections
    mirror() {
      const c = this.cam, m = this.mir, e = c.matrixWorld.elements; c.updateMatrixWorld();
      const pos = new V3().setFromMatrixPosition(c.matrixWorld), fw = new V3(-e[8], -e[9], -e[10]), up = new V3(e[4], e[5], e[6]);
      m.position.set(pos.x, -pos.y, pos.z); m.up.set(up.x, -up.y, up.z); m.lookAt(pos.x + fw.x, -pos.y - fw.y, pos.z + fw.z); m.updateMatrixWorld(); m.projectionMatrix.copy(c.projectionMatrix);
      const M = VC.U.uRM.value; M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); M.multiply(m.projectionMatrix); M.multiply(m.matrixWorldInverse);
      // slide the near plane onto the street so nothing underneath shows
      this.plane.setFromNormalAndCoplanarPoint(new V3(0, 1, 0), new V3(0, -.05, 0)); this.plane.applyMatrix4(m.matrixWorldInverse); const k = this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant), P = m.projectionMatrix.elements;
      const qx = (Math.sign(k.x) + P[8]) / P[0], qy = (Math.sign(k.y) + P[9]) / P[5], qz = -1, qw = (1 + P[10]) / P[14]; k.multiplyScalar(2 / (k.x * qx + k.y * qy + k.z * qz + k.w * qw)); P[2] = k.x; P[6] = k.y; P[10] = k.z + 1; P[14] = k.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    }
    // what the torch can see of the things that move, as plain distance
    torch() {
      const r = this.r, U = VC.U; if (!this.sh) { this.sh = this.rt(1024, 1024, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }); this.scam = new THREE.PerspectiveCamera(54, 1, .3, 60); this.scam.layers.set(3); U.uFS.value = this.sh.texture; }
      const c = this.scam, p = U.uFP.value, d = U.uFD.value; c.fov = Math.acos(d.w) * 2 * 57.3 + 3; c.far = p.w; c.position.set(p.x, p.y, p.z); c.up.set(0, 1, 0); c.lookAt(p.x + d.x, p.y + d.y, p.z + d.z); c.updateProjectionMatrix(); c.updateMatrixWorld();
      U.uFM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      const L = this.casters || []; for (const m of L) { m._m = m.material; m.material = m.userData.depth; } const t = U.uFS.value; U.uFS.value = null; r.setRenderTarget(this.sh); r.setClearColor(0xffffff, 1); this.sh.texture; r.clear(true, true, false); r.setClearColor(0, 0); const bg = r.getClearAlpha(); if (this.shadowOn !== false) r.render(this.scene, c); U.uFS.value = t; for (const m of L) m.material = m._m;
    }
    render(dt) {
      const r = this.r, U = VC.U; this.frame++; r.info.reset(); U.uEye.value.copy(this.cam.position); if (U.uFOn.value > .01) this.torch();
      if (this.refl && this.reflect !== false) { this.mirror(); const t = U.uRefl.value; U.uRefl.value = null; r.setRenderTarget(this.refl); r.clear(true, true, false); r.render(this.scene, this.mir); U.uRefl.value = t; }
      r.setRenderTarget(this.main); r.clear(true, true, false); r.render(this.scene, this.cam);
      const b = this.bl, D = this.mDown.uniforms, P = this.mUp.uniforms; let src = this.main;
      for (let i = 0; i < b.length; i++) { D.t.value = src.texture; D.px.value.set(.5 / b[i].width, .5 / b[i].height); D.th.value = i ? 0 : .9; this.pass(this.mDown, b[i]); src = b[i]; }
      for (let i = b.length - 1; i > 0; i--) { P.t.value = b[i].texture; P.px.value.set(.5 / b[i].width, .5 / b[i].height); P.k.value = i === b.length - 1 ? .8 : .86; this.pass(this.mUp, b[i - 1]); }
      const F = this.mFinal.uniforms; F.t.value = this.main.texture; F.bl.value = b[0].texture; F.ti.value = (this.frame * 7.13) % 100; this.pass(this.mFinal, null);
    }
    bakeLight(size) {
      const s = VC.splats, n = s.length / 7, pos = new Float32Array(n * 4), col = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const k = i * 7, box = s[k + 2] < 0; pos.set(box ? [s[k], s[k + 1], s[k + 3], s[k + 4]] : [s[k], s[k + 1], s[k + 2], s[k + 2]], i * 4); col.set(box ? [0, 0, 0, s[k + 5]] : [s[k + 3], s[k + 4], s[k + 5], 0], i * 4); }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new THREE.InstancedBufferAttribute(pos, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(col, 4)); g.instanceCount = n;
      const m = new THREE.ShaderMaterial({ vertexShader: `attribute vec4 iP,iC;varying vec2 u;varying vec4 c;varying vec2 hs;void main(){u=position.xy;c=iC;hs=iP.zw;vec2 e=iC.a>0.?iP.zw*.5+5.:iP.zw;vec2 p=(iP.xy+position.xy*e)/${VC.LM / 2}.;gl_Position=vec4(p,0.,1.);}`,
        fragmentShader: `varying vec2 u;varying vec4 c;varying vec2 hs;void main(){if(c.a>0.){vec2 h=hs*.5+5.;vec2 d=(1.-abs(u))*h;float k=smoothstep(0.,5.5,min(d.x,d.y));gl_FragColor=vec4(0.,0.,0.,k*c.a);}else{float r=dot(u,u);if(r>1.)discard;float k=1.-r;gl_FragColor=vec4(c.rgb*k*k*.5,0.);}}`, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; const sc = new THREE.Scene(); sc.add(mesh);
      const t = this.lm = this.rt(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.r.setRenderTarget(t); this.r.setClearColor(0, 0); this.r.clear(true, false, false); this.r.render(sc, this.fsCam); this.r.setRenderTarget(null); U.uLM.value = t.texture; g.dispose(); m.dispose();
    }
  };
}
