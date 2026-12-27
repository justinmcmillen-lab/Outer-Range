/* life.js — what time does to a man out here.
   His hair, beard and moustache grow by the day, whether he is riding or asleep, until a barber or his own razor has something to say about it.
   And every day he lives through makes him harder to kill: the top of his life meter creeps up, and it stays up.                               */
(function(root){ 'use strict';
root.DGLife=function(W,o){ var V={}, clamp=function(v,a,b){ return v<a?a:v>b?b:v; }, toast=W.toast, $=W.$, tone=W.tone, noise=W.noise, gm=o.avatar.userData.groom, eyes=o.avatar.userData.eyes, wet=o.avatar.userData.wet, R=Math.random;
// lengths in metres. days is how many he has lived through, all told
var D={days:0,head:0.045,beard:0,lip:0.014,stub:0.30,tonic:0,told:0}; try{ var sv=JSON.parse(localStorage.getItem('dg_life')||'{}'); for(var k0 in D)if(typeof sv[k0]==='number'&&isFinite(sv[k0]))D[k0]=sv[k0]; }catch(e){} V.D=D;
var BASE=100, TOP=250, PER=6;      // six points for every day, and it slows down past two hundred
V.maxFor=function(d){ var m=BASE+PER*d; return Math.min(TOP,m<=200?m:200+(m-200)*0.4); }; V.max=V.maxFor(D.days);
var last=null, saveT=5, flash=0, blink=2, bk=0, gzT=1, gx=0, gy=0, HB=$('hpBar'), W0=150;
function save(){ try{ localStorage.setItem('dg_life',JSON.stringify(D)); }catch(e){} } V.save=save;
function put(){ gm.head=D.head; gm.beard=D.beard<0.0012?0:D.beard; gm.lip=D.lip<0.0012?0:D.lip; gm.stub=D.stub; }
function meter(){ HB.style.width=Math.round(W0*Math.min(2,V.max/BASE))+'px'; HB.title='Life '+Math.round(V.max); } meter(); put();
var SAY=[[0.010,'beard','You rub your jaw. That is more beard than you rode in with.'],[0.045,'beard','The beard is getting ideas of its own. There is a barber in Dusty Gulch, if you care what people think.'],[0.120,'beard','Something small could live in that beard, and may.'],[0.130,'head','Your hair is down over your collar.'],[0.240,'head','From behind, two men have now called you ma\'am.']];
V.update=function(dt){ var t=W.dayT, d=last==null?0:t-last; last=t; if(d<0||d>1.4)d=0; if(!W.started)return;
  if(d>0&&!W.zmode){ var was=V.max, r=d*(D.tonic>0?2.4:1); D.tonic=Math.max(0,D.tonic-d); D.days+=d; D.beard+=0.0115*r*Math.max(0,1-D.beard/0.23); D.lip+=0.0052*r*Math.max(0,1-D.lip/0.075); D.head+=0.0090*r*Math.max(0,1-D.head/0.36); D.stub=Math.min(0.95,D.stub+1.5*r);
    V.max=V.maxFor(D.days); if(Math.floor(V.max/10)>Math.floor(was/10)){ flash=3.2; meter(); tone(523,0.16,'triangle',0.06); tone(784,0.30,'triangle',0.06,0.12); toast(D.days<1.9?'You have lasted this long. Your life meter has grown to '+Math.round(V.max)+', and it will go on growing for every day you live through.':Math.floor(D.days)+' days out here. You are harder to kill than you were: life '+Math.round(V.max)+'.',4.5); save(); }
    SAY.forEach(function(q,i){ if(D[q[1]]>q[0]&&!(D.told&1<<i)&&!W.said){ D.told|=1<<i; toast(q[2],5); } else if(D[q[1]]<q[0]*0.5&&D.told&1<<i)D.told&=~(1<<i); }); put(); }
  if((saveT-=dt)<=0){ saveT=5; save(); meter(); }
  if(flash>0){ flash-=dt; HB.style.boxShadow=flash>0?'0 0 '+Math.round(8+8*Math.sin(flash*9))+'px #ffd76a':'none'; }
  // he looks about him, and he blinks
  if((gzT-=dt)<=0){ gzT=0.5+R()*2.4; if(R()<0.35){ gx=gy=0; } else { gx=(R()-0.5)*0.5; gy=(R()-0.6)*0.18; } } var e=1-Math.exp(-22*dt); eyes.x+=(clamp(gx+(o.look()||0),-0.5,0.5)-eyes.x)*e; eyes.y+=(gy-eyes.y)*e;
  if((blink-=dt)<=0){ blink=1.6+R()*4.4; bk=1; } bk=Math.max(0,bk-dt/0.17); eyes.z=0.13+0.95*Math.sin(Math.min(1,bk)*Math.PI); 
  var rw=W.INSIDE?0:clamp((W.rain-0.15)*2,0,1); if(o.swim())rw=1; wet.value+=((rw-wet.value))*(1-Math.exp(-(rw>wet.value?0.8:0.06)*dt)); };
V.sync=function(){ last=null; };      // the clock has been moved, and he did not live through it
V.shave=function(){ D.beard=0; D.lip=0; D.stub=0; put(); save(); };
V.cut=function(what,len){ if(D[what]>len)D[what]=len; put(); save(); };
// the chair. cost 0 means he is doing it himself, with a razor and a tin mirror
V.chair=function(cost){ var own=cost===0, cm=function(v){ return v<0.012?'a shadow':v<0.03?'an inch':Math.round(v/0.0254)+' inches'; };
  var L=[{n:'Clean shave',s:'All of it off, moustache and all.',ok:function(){ return D.beard>0.0012||D.lip>0.0012||D.stub>0.2; },go:function(){ V.shave(); return own?'You take it slow round the throat. Somebody you had half forgotten looks out of the tin mirror.':'Hot towel, cold steel, bay rum. You come up ten years younger.'; }},
    {n:'Shave, but leave the moustache',s:'Trimmed neat over the lip.',ok:function(){ return D.beard>0.0012||D.lip>0.016||D.stub>0.2; },go:function(){ D.beard=0; D.stub=0.02; V.cut('lip',0.015); return 'Jaw like a saddle seat, and the moustache squared off over the lip.'; }},
    {n:'Leave the moustache long',s:'Only the beard goes.',ok:function(){ return D.beard>0.0012||D.stub>0.2; },go:function(){ D.beard=0; D.stub=0.02; put(); save(); return 'The beard goes in the bucket. The moustache stays where it is.'; }},
    {n:'Trim the beard close',s:'Half an inch all over.',ok:function(){ return D.beard>0.014; },go:function(){ V.cut('beard',0.013); V.cut('lip',0.016); return 'Close and even. You can feel the wind on your chin again.'; }},
    {n:'Trim the beard to a hand\'s breadth',s:'Long enough to stroke while you think.',ok:function(){ return D.beard>0.075; },go:function(){ V.cut('beard',0.070); return 'Squared off at the collar. Very nearly respectable.'; }},
    {n:'Crop the hair',s:'Short enough that a hat will sit right.',ok:function(){ return D.head>0.016; },go:function(){ V.cut('head',0.014); return own?'It is short. It is not even, but it is short.':'Snip, snip, brush, and a draught on the back of your neck.'; }},
    {n:'Trim the hair to the collar',s:'The way you rode in.',ok:function(){ return D.head>0.052; },go:function(){ V.cut('head',0.048); return 'Off the collar and out of your eyes.'; }}];
  if(!own)L.push({n:'Hair tonic',s:D.tonic>0?'You are still wearing the last bottle.':'Doctor Pell\'s. Grows hair on a doorknob. Works for two days.',ok:function(){ return D.tonic<=0; },price:2,go:function(){ D.tonic=2; save(); return 'It smells of turpentine and roses. Your scalp has begun to tingle.'; }});
  W.menu({face:1,title:own?'Razor and tin mirror':'Barber',get help(){ return 'beard: '+(D.beard>0.0012?cm(D.beard):'none')+', hair: '+cm(D.head); },rows:function(){ return L.map(function(q){ var p=own?0:q.price||cost; return {n:q.n,s:q.s,r:q.ok()?(p?'$'+p:'do it'):'—',off:!q.ok()||W.money<p}; }); },act:function(i){ var q=L[i], p=own?0:q.price||cost; if(!q.ok()){ toast(own?'Nothing there to cut.':'"Nothing there for me to cut, friend."',2.5); return; } if(W.money<p){ W.sfx.bad(); toast('"'+(p>1?p+' dollars':'A dollar')+'. I do not shave on credit. Men move about."',3); return; } if(p)W.setMoney(-p); for(var k=0;k<6;k++)noise(0.05,0.10,4200,'highpass',k*0.13); toast(q.go(),4.5); }}); };
return V; };
})(window);
