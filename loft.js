/* loft.js — soft shapes: tubes and lofts for bodies, heads, hats and horns.
   Used by kit.js and rider.js here, and by the same cowboy when he is walking about in Vesper City (vesper/cowboy.js). */
(function(root){ 'use strict';
var THREE=root.THREE, PI=Math.PI;
function Loft(){ this.P=[]; this.N=[]; this.A=[]; this.I=[]; this.k=0; }   // A: part, slot, shade, group*8+value
Loft.prototype={
 // path rows: x, y, z, half-width across, half-width the other way, shade
 pipe:function(path,seg,part,slot,q){ q=q||{}; var n=path.length, i, j, b=this.k, S0=this, gv2=(q.g||0)*8+(q.v||0), fl=q.sq||0; for(i=0;i<n;i++){ var p=path[i], a=path[Math.max(0,i-1)], c=path[Math.min(n-1,i+1)], tx=c[0]-a[0], ty=c[1]-a[1], tz=c[2]-a[2], l=Math.hypot(tx,ty,tz)||1; tx/=l; ty/=l; tz/=l; if(q.t){ tx=q.t[0]; ty=q.t[1]; tz=q.t[2]; } var sx=1, sy=0, sz=0; if(Math.abs(tx)>0.75||q.side==='z'){ sx=0; sz=1; } var d=sx*tx+sz*tz; sx-=tx*d; sy-=ty*d; sz-=tz*d; l=Math.hypot(sx,sy,sz)||1; sx/=l; sy/=l; sz/=l; var bx=ty*sz-tz*sy, by=tz*sx-tx*sz, bz=tx*sy-ty*sx;
     for(j=0;j<seg;j++){ var t=j/seg*PI*2+(q.tw||0), cs=Math.cos(t), sn=Math.sin(t), k=1; if(fl){ var e=Math.pow(Math.pow(Math.abs(cs),2+fl)+Math.pow(Math.abs(sn),2+fl),-1/(2+fl)); k=e; } var u=cs*p[3]*k, w=sn*p[4]*k; if(q.r){ e=q.r(cs,sn,i/(n-1)); u*=e[0]; w*=e[1]; } else if(q.rz){ e=q.rz(cs,sn,p[2]); u*=e[0]; w*=e[1]; } S0.P.push(p[0]+sx*u+bx*w,p[1]+sy*u+by*w,p[2]+sz*u+bz*w); S0.N.push(0,0,0); var sh=(p[5]==null?1:p[5])*(q.sh?q.sh(cs,sn,i/(n-1)):1), sl=q.sf?q.sf(cs,sn,i/(n-1)):slot; S0.A.push(part,sl,sh,gv2); S0.k++; } }
   var c0=this.k; [0,n-1].forEach(function(r){ var p=path[r]; S0.P.push(p[0],p[1],p[2]); S0.N.push(0,0,0); S0.A.push(part,q.sf?q.sf(0,0,r?1:0):slot,p[5]==null?1:p[5],gv2); S0.k++; });
   var T=[]; for(i=0;i<n-1;i++)for(j=0;j<seg;j++){ var A=b+i*seg+j, B=b+i*seg+(j+1)%seg, C=A+seg, D=B+seg; T.push([A,B,C],[B,D,C]); } for(j=0;j<seg;j++){ T.push([c0,b+(j+1)%seg,b+j],[c0+1,b+(n-1)*seg+j,b+(n-1)*seg+(j+1)%seg]); }
   var P=this.P, N=this.N, vol=0; T.forEach(function(t){ var a=t[0]*3,b2=t[1]*3,c2=t[2]*3; vol+=P[a]*(P[b2+1]*P[c2+2]-P[b2+2]*P[c2+1])-P[a+1]*(P[b2]*P[c2+2]-P[b2+2]*P[c2])+P[a+2]*(P[b2]*P[c2+1]-P[b2+1]*P[c2]); });
   T.forEach(function(t){ if(vol<0){ var x=t[1]; t[1]=t[2]; t[2]=x; } var a=t[0]*3,b2=t[1]*3,c2=t[2]*3, ux=P[b2]-P[a],uy=P[b2+1]-P[a+1],uz=P[b2+2]-P[a+2],vx=P[c2]-P[a],vy=P[c2+1]-P[a+1],vz=P[c2+2]-P[a+2], nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx; [a,b2,c2].forEach(function(o2){ N[o2]+=nx; N[o2+1]+=ny; N[o2+2]+=nz; }); S0.I.push(t[0],t[1],t[2]); }); return this; },
 // a cloth or strap laid over something: f(u,v) gives the points
 sheet:function(f,nu,nv,part,slot,q){ q=q||{}; var b=this.k, i, j, P=this.P, N=this.N, gv2=(q.g||0)*8+(q.v||0); for(i=0;i<=nu;i++)for(j=0;j<=nv;j++){ var u=i/nu, v=j/nv, p=f(u,v), a=f(Math.max(0,u-0.01),v), c=f(Math.min(1,u+0.01),v), d=f(u,Math.max(0,v-0.01)), e=f(u,Math.min(1,v+0.01)), k=q.flip?-1:1, x1=c[0]-a[0],y1=c[1]-a[1],z1=c[2]-a[2],x2=(e[0]-d[0])*k,y2=(e[1]-d[1])*k,z2=(e[2]-d[2])*k; P.push(p[0],p[1],p[2]); N.push(y1*z2-z1*y2,z1*x2-x1*z2,x1*y2-y1*x2); this.A.push(part,slot,q.sh?q.sh(u,v):1,gv2); this.k++; }
   for(i=0;i<nu;i++)for(j=0;j<nv;j++){ var A=b+i*(nv+1)+j, B=A+1, C=A+nv+1, D=C+1; if(q.flip)this.I.push(A,B,C,B,D,C); else this.I.push(A,C,B,B,C,D); } return this; },
 col:function(rows,seg,part,slot,q){ q=q||{}; q.t=[0,1,0]; return this.pipe(rows.map(function(r){ return [r[1],r[0],r[2],r[3],r[4],r[5]]; }),seg,part,slot,q); },   // an upright shape: y, x, z, wide, deep, shade
 geo:function(cap,extra){ var g=new THREE.InstancedBufferGeometry(), n=new Int8Array(this.k*3), i, l; for(i=0;i<this.k;i++){ l=Math.hypot(this.N[i*3],this.N[i*3+1],this.N[i*3+2])||1; n[i*3]=this.N[i*3]/l*127; n[i*3+1]=this.N[i*3+1]/l*127; n[i*3+2]=this.N[i*3+2]/l*127; }
   g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3)); g.setAttribute('normal',new THREE.BufferAttribute(n,3,true)); g.setAttribute('aP',new THREE.Float32BufferAttribute(this.A,4)); if(this.X){ var x2=new Float32Array(this.k*2); for(i=0;i<this.k;i++){ var q=this.X[i]; x2[i*2]=q?q[0]:1; x2[i*2+1]=q?q[1]:0; } g.setAttribute('aX',new THREE.BufferAttribute(x2,2)); } g.setIndex(this.I); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e6);
   extra.forEach(function(nm){ g.setAttribute(nm,new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage)); }); g.instanceCount=0; return g; }
};
root.DGLOFT=Loft;
})(typeof window!=='undefined'?window:this);
