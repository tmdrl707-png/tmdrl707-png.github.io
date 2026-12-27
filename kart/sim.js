// 경기 규칙과 움직임. 화면(three.js)과 완전히 분리해 두어, 나중에 여러 명 대결을 붙일 때 그대로 쓴다.
const RULE = {laps:3, quizSec:12, freeze:3, boosts:2, slots:3, shield:4, top:28, boostTop:39,
              driftMin:.35, instTop:36, instSec:.6, instWin:.6, instGap:1.5};   // 순간부스터: 이만큼 드리프트한 뒤(초) 반대로 꺾으면 발동
const HW = 8.5, WALL = HW + 4.6;                       // 길 반폭, 벽까지 거리(m)
const CH = [
 {n:'호야',s:'호랑이',c:0xd8382f},{n:'토리',s:'토끼',c:0xf07ba5},{n:'달이',s:'수달',c:0x2f6fc4},{n:'누룽',s:'강아지',c:0x1f9d6b},
 {n:'나비',s:'고양이',c:0xffb02e},{n:'라라',s:'레서판다',c:0x35b8c9},{n:'치치',s:'까치',c:0x8a57c2},{n:'밤이',s:'고슴도치',c:0xf0702a}];
const ITEMS = {
 rocket:{n:'로켓',d:'앞 카트를 끝까지 쫓아가요. 맞으면 빙글 돌아요.'},
 balloon:{n:'물풍선',d:'앞쪽 멀리 던져요. 터진 자리 근처 카트가 모두 맞아요.'},
 banana:{n:'바나나 껍질',d:'내 뒤에 놓아요. 밟으면 비틀거려요.'},
 shield:{n:'방패',d:'4초 동안 공격을 한 번 막아요.'},
 turbo:{n:'터보',d:'쓰는 순간 바로 빨라져요.'}};
const wrap = a => { a = (a + Math.PI) % (2*Math.PI); return (a < 0 ? a + 2*Math.PI : a) - Math.PI; };
const clamp = (v,a,b) => v < a ? a : v > b ? b : v;
const rnd = (a=1,b) => b === undefined ? Math.random()*a : a + Math.random()*(b-a);

// ── 서킷: 점(x, z, 높이)을 부드럽게 이은 고리
const TRACK = (() => {
 const P = [[-130,-140,0],[-20,-150,0],[90,-145,1],[175,-115,4],[205,-45,7],[170,20,8],[95,25,6],[40,-25,3],[-25,-40,3],[-60,15,6],[-10,70,10],[70,90,12],[130,130,10],[100,185,6],[10,195,3],[-90,180,3],[-165,130,5],[-150,60,6],[-205,10,3],[-215,-75,1]];
 const n = P.length, raw = [], S = 60;
 for (let i=0;i<n;i++) for (let j=0;j<S;j++) {
  const t=j/S,a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];
  raw.push([0,1,2].map(k => .5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)));
 }
 let L=0; const cum=[0];
 for (let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length];L+=Math.hypot(b[0]-a[0],b[1]-a[1]);cum.push(L);}
 const N=Math.round(L/2.5), step=L/N, pt=[];
 for (let i=0,j=0;i<N;i++){const s=i*step;while(cum[j+1]<s)j++;const f=(s-cum[j])/(cum[j+1]-cum[j]),a=raw[j],b=raw[(j+1)%raw.length];pt.push({x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,y:a[2]+(b[2]-a[2])*f});}
 pt.forEach((p,i)=>{const a=pt[(i+N-1)%N],b=pt[(i+1)%N],l=Math.hypot(b.x-a.x,b.z-a.z);p.tx=(b.x-a.x)/l;p.tz=(b.z-a.z)/l;p.a=Math.atan2(p.tx,p.tz);p.sl=(b.y-a.y)/l;});
 pt.forEach((p,i)=>{p.k=wrap(pt[(i+3)%N].a-pt[(i+N-3)%N].a)/(6*step);});       // 굽은 정도(+ 왼쪽)
 const T={pt,N,L,step};
 T.at=(s,d=0)=>{s=((s%L)+L)%L;const i=Math.floor(s/step)%N,f=s/step-Math.floor(s/step),a=pt[i],b=pt[(i+1)%N],m=(k)=>a[k]+(b[k]-a[k])*f;return{x:m('x')-m('tz')*d,z:m('z')+m('tx')*d,y:m('y'),a:a.a+wrap(b.a-a.a)*f,sl:m('sl'),k:m('k')};};
 // 가까운 곳에서만 찾아 지름길·건너뛰기를 막는다
 T.near=(x,z,g)=>{let bi=g,bd=1e9;for(let o=-14;o<=14;o++){const i=(g+o+N)%N,p=pt[i],q=(p.x-x)**2+(p.z-z)**2;if(q<bd){bd=q;bi=i;}}const p=pt[bi],dx=x-p.x,dz=z-p.z;return{i:bi,s:bi*step+dx*p.tx+dz*p.tz,d:-dx*p.tz+dz*p.tx};};
 return T;
})();
const BOX_S=[.09,.25,.41,.57,.73,.9].map(f=>f*TRACK.L);

class Race {
 constructor({me=0,grade='2',level=1,laps=RULE.laps,bots=7,bank}){
  Object.assign(this,{grade,level,laps,t:-3.6,over:false,ents:[],ev:[],doneN:0});
  this.quizOn = grade!=='0';
  this.bank = !this.quizOn?[]:grade==='all'?[...bank[1],...bank[2],...bank[3]]:bank[grade]; this.deck=[];
  this.boxes=[]; BOX_S.forEach(s=>[-6,-3,0,3,6].forEach(d=>this.boxes.push({s,d,off:0,...TRACK.at(s,d)})));
  const others=CH.map((_,i)=>i).filter(i=>i!==me).sort(()=>rnd()-.5).slice(0,bots), order=[...others]; order.splice(Math.min(4,bots),0,me);
  this.k=order.map((c,i)=>{const s=TRACK.L-9-Math.floor(i/2)*7-(i%2)*3.5,d=i%2?3.4:-3.4,p=TRACK.at(s,d);
   return{id:i,c,name:c===me?'나':CH[c].n,bot:c!==me,x:p.x,z:p.z,y:p.y,sl:p.sl,h:p.a,m:p.a,v:0,st:0,dr:0,dt:0,wd:0,win:0,lock:false,ib:0,icd:0,inst:0,ch:0,bo:0,bt:0,spin:0,frz:0,wob:0,shd:0,inv:0,idx:Math.floor(s/TRACK.step)%TRACK.N,s,d,prog:s-TRACK.L,rank:i+1,items:[],lic:!this.quizOn,done:0,ok:0,tried:0,hits:0,rev:0,stuck:0,
    lane:rnd(-4,4),laneT:0,useT:0,qz:rnd(3,8),sk:[[.86,.94],[.92,.995],[.97,1.03]][level],skv:rnd(),in:{steer:0,gas:0,brake:0,drift:false}};});
  this.me=this.k.find(k=>!k.bot); this.q={ph:'wait',t:2.5}; this.miss=[];
 }
 emit(type,o={}){this.ev.push({type,...o});}
 // ── 문제
 nextQ(){if(!this.deck.length)this.deck=[...this.bank].sort(()=>rnd()-.5);const r=this.deck.pop();const o=[1,2,3,4].map(i=>({t:r[i],ok:i===1})).sort(()=>rnd()-.5);this.q={ph:'ask',t:RULE.quizSec,r,o};this.emit('q');}
 answer(i){const q=this.q,m=this.me;if(q.ph!=='ask'||m.done)return;m.tried++;
  if(i>=0&&q.o[i].ok){m.ok++;m.lic=true;q.ph='ok';q.t=.7;q.pick=i;this.emit('good');}
  else{q.ph='pen';q.t=RULE.freeze;q.pick=i;m.frz=RULE.freeze;m.dr=0;this.miss.push(q.r);this.emit('bad');}}
 quiz(dt){const q=this.q,m=this.me;if(!this.quizOn||m.done)return;
  if(q.ph==='idle'){if(!m.lic){q.ph='wait';q.t=2;}return;}
  q.t-=dt;if(q.t>0)return;
  if(q.ph==='wait')this.nextQ();else if(q.ph==='ask')this.answer(-1);else if(q.ph==='ok'){q.ph='idle';}else{q.ph='wait';q.t=2.5;}}
 // ── 움직임(사람·봇 공통)
 drive(k,dt){
  const I=k.in;for(const p of['bt','ib','win','icd','spin','frz','wob','shd','inv'])k[p]=Math.max(0,k[p]-dt);
  const grass=Math.abs(k.d)>HW, go=this.t>=0, held=!go||k.spin>0||k.frz>0;
  let top=RULE.top*(k.bot||k.done?k.spd||.95:1); if(k.bt>0)top=RULE.boostTop; else{if(k.ib>0)top=RULE.instTop;else if(k.dr)top*=.93;if(grass)top*=.55;} if(k.wob>0)top*=.6;
  if(held){k.v-=k.v*Math.min(1,(k.frz>0?4:1.6)*dt);k.dr=k.win=k.ib=0;}
  else if(I.brake){k.v=Math.max(-7,k.v-(k.v>0?32:14)*dt);}
  else if(I.gas){if(k.v<top)k.v=Math.min(top,k.v+(4+(k.bt>0||k.ib>0?30:15)*(1-Math.max(0,k.v)/top))*dt);else k.v-=(k.v-top)*1.9*dt;}
  else k.v-=k.v*.5*dt+Math.sign(k.v)*Math.min(Math.abs(k.v),2*dt);
  k.st+=((held?0:I.steer)-k.st)*Math.min(1,10*dt);
  // 드리프트 → 반대로 꺾기 → 순간부스터 (드리프트 키를 떼고 잠깐 뒤에 꺾어도 된다)
  const on=Math.abs(I.steer)>.3,sg=Math.sign(I.steer);if(!I.drift)k.lock=false;
  if(!k.dr&&I.drift&&!k.lock&&on&&k.v>13&&!held){k.dr=sg;k.dt=0;k.win=0;}
  if(k.dr){k.dt+=dt;const ok=k.dt>=RULE.driftMin;
   if(on&&sg===-k.dr){k.dr=0;k.lock=true;if(ok)this.instant(k);}
   else if(!I.drift||k.v<9){k.wd=k.dr;k.dr=0;k.win=ok&&!k.bot?RULE.instWin:0;}}
  else if(k.win>0&&on&&sg===-k.wd)this.instant(k);
  let rate=k.dr?k.dr*(1.3+.8*k.st*k.dr):1.4*k.st; if(k.wob>0)rate+=Math.sin(this.t*17)*1.1;
  k.h-=rate*clamp(k.v/9,-1,1)*dt;
  if(k.ib>RULE.instSec-.25)k.h+=wrap(k.m-k.h)*Math.min(1,3*dt);
  k.m+=wrap(k.h-k.m)*Math.min(1,(k.dr?3.4:9)*dt);
  if(k.dr){k.ch+=dt*(grass?.15:.52);if(k.ch>=1){if(k.bo<RULE.boosts){k.bo++;k.ch=0;this.emit('charged',{k});}else k.ch=1;}}
  k.x+=Math.sin(k.m)*k.v*dt;k.z+=Math.cos(k.m)*k.v*dt;this.place(k);
 }
 place(k){
  let n=TRACK.near(k.x,k.z,k.idx);
  if(Math.abs(n.d)>WALL){const s=Math.sign(n.d),p=TRACK.pt[n.i],ov=Math.abs(n.d)-WALL;k.x+=p.tz*s*ov;k.z-=p.tx*s*ov;
   const ta=Math.cos(k.m-p.a)>=0?p.a:p.a+Math.PI,sn=Math.abs(Math.sin(k.m-ta));if(sn>.25&&k.v>12)this.emit('bump',{k});k.v*=1-.45*sn;k.m+=wrap(ta-k.m)*.5;k.h+=wrap(ta-k.h)*.12;n=TRACK.near(k.x,k.z,n.i);}
  let ds=n.s-k.s;const L=TRACK.L;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L;k.prog+=ds;k.s=n.s;k.d=n.d;k.idx=n.i;
  const f=clamp(n.s/TRACK.step-n.i,-1,1),p=TRACK.pt[n.i],q=TRACK.pt[(n.i+(f<0?TRACK.N-1:1))%TRACK.N];k.y=p.y+(q.y-p.y)*Math.abs(f);k.sl=p.sl;
 }
 reset(k){const p=TRACK.at(k.s,0);k.x=p.x;k.z=p.z;k.h=k.m=p.a;k.v=0;k.dr=k.win=k.ib=0;k.inv=1.5;this.place(k);}
 boost(k){if(this.t<0||k.bo<1||k.spin>0||k.frz>0)return;k.bo--;k.bt=Math.max(k.bt,1.5);this.emit('boost',{k});}
 instant(k){k.win=0;if(k.icd>0)return;k.icd=RULE.instGap;k.ib=RULE.instSec;k.v=Math.max(k.v,Math.min(RULE.instTop,k.v+2.5));k.inst++;this.emit('instant',{k});}
 // ── 아이템
 ahead(k){return this.k.filter(o=>o!==k&&!o.done&&o.prog>k.prog).sort((a,b)=>a.prog-b.prog)[0];}
 roll(k){const f=(k.rank-1)/Math.max(1,this.k.length-1),w={rocket:.05+f*1.1,balloon:.1+f*.8,turbo:.25+f*1.1,banana:1.1-f*.95,shield:1-f*.7};let r=rnd(Object.values(w).reduce((a,b)=>a+b));for(const n in w)if((r-=w[n])<=0)return n;return'turbo';}
 swap(k){if(k.items.length>1)k.items.push(k.items.shift());}
 use(k,i=0){if(i>=k.items.length||this.t<0||k.spin>0||k.frz>0||k.done)return;const it=k.items.splice(i,1)[0];this.emit('use',{k,it});
  if(it==='turbo')k.bt=Math.max(k.bt,2.2);
  if(it==='shield')k.shd=RULE.shield;
  if(it==='banana')this.ents.push({type:it,own:k,arm:.8,life:70,s:k.s-3.5,d:clamp(k.d,-HW,HW),...this.xy(k.s-3.5,k.d)});
  if(it==='rocket')this.ents.push({type:it,own:k,tg:this.ahead(k),s:k.s+3,d:k.d,life:7,v:Math.max(54,k.v+18)});
  if(it==='balloon'){const a=this.ahead(k),gap=a?a.prog-k.prog:99,fl=1.05,s=k.s+(gap<85?Math.max(22,gap+a.v*fl):55),d=clamp(gap<85?a.d:0,-HW,HW);this.ents.push({type:it,own:k,s0:{x:k.x,y:k.y+1.5,z:k.z},s,d,to:this.xy(s,d),life:fl,fl});}
 }
 xy(s,d){const p=TRACK.at(s,d);return{x:p.x,y:p.y,z:p.z};}
 hit(o,by,it){if(o.done||o.inv>0)return false;if(o.shd>0){o.shd=0;o.inv=.6;this.emit('block',{k:o,by,it});return true;}
  if(it==='banana'){o.wob=1.5;o.v*=.7;}else{o.spin=1.35;o.v*=.35;}o.dr=o.win=o.ib=0;o.bt=0;o.inv=it==='banana'?2.2:3;by.hits++;this.emit('hit',{k:o,by,it});return true;}
 items(dt){
  const L=TRACK.L;
  for(const b of this.boxes){b.off=Math.max(0,b.off-dt);if(b.off)continue;for(const k of this.k)if(k.lic&&!k.done&&k.items.length<RULE.slots&&(k.x-b.x)**2+(k.z-b.z)**2<5.3){b.off=3;const it=this.roll(k);k.items.push(it);if(this.quizOn)k.lic=false;k.useT=rnd(1.2,5);k.qz=rnd(5,11);this.emit('box',{k,it,b});break;}}
  this.warn=null;
  this.ents=this.ents.filter(e=>{e.life-=dt;
   if(e.type==='banana'){e.arm-=dt;for(const k of this.k)if((k!==e.own||e.arm<0)&&(k.x-e.x)**2+(k.z-e.z)**2<3.2&&this.hit(k,e.own,e.type))return false;return e.life>0;}
   if(e.type==='rocket'){e.s+=e.v*dt;const g=e.tg;if(g&&!g.done)e.d+=clamp(g.d-e.d,-16*dt,16*dt);else e.d*=1-dt;Object.assign(e,TRACK.at(e.s,e.d));
    if(g===this.me&&!g.done)this.warn='로켓이 날아와요!';
    for(const k of this.k)if(k!==e.own&&!k.done&&(k.x-e.x)**2+(k.z-e.z)**2<6){this.hit(k,e.own,e.type);this.emit('boom',{x:e.x,y:e.y,z:e.z});return false;}return e.life>0;}
   const f=1-e.life/e.fl,a=e.s0,b=e.to;e.x=a.x+(b.x-a.x)*f;e.z=a.z+(b.z-a.z)*f;e.y=a.y+(b.y-a.y)*f+Math.sin(f*Math.PI)*11;
   if(e.own!==this.me&&!this.me.done&&(this.me.x-b.x)**2+(this.me.z-b.z)**2<900)this.warn='물풍선이 떨어져요!';
   if(e.life>0)return true;for(const k of this.k)if(k!==e.own&&(k.x-b.x)**2+(k.z-b.z)**2<49)this.hit(k,e.own,e.type);this.emit('splash',b);return false;});
 }
 // ── 봇
 think(k,dt){
  const I=k.in,T=TRACK;if(this.t<0){I.gas=0;return;}
  const gap=(this.me.prog-k.prog)/T.L;k.spd=k.done?.8:(k.sk[0]+(k.sk[1]-k.sk[0])*k.skv)*(1+clamp(gap*.35,-.07,.07));
  if((k.laneT-=dt)<0){k.laneT=rnd(1.2,3);k.lane=rnd(-5.5,5.5);
   if(k.lic&&k.items.length<3){const b=this.boxes.filter(b=>!b.off&&((b.s-k.s+T.L)%T.L)<60).sort((a,c)=>Math.abs(a.d-k.d)-Math.abs(c.d-k.d))[0];if(b)k.lane=b.d;}}
  for(const e of this.ents)if(e.type==='banana'){const g=((e.s-k.s)%T.L+T.L)%T.L;if(g<26&&Math.abs(e.d-k.lane)<2.6&&k.skv>.35)k.lane=e.d>0?e.d-4:e.d+4;}
  const look=9+k.v*.55,p=T.at(k.s+look,k.lane),er=wrap(Math.atan2(p.x-k.x,p.z-k.z)-k.h);
  I.steer=clamp(-er*2.6,-1,1);const curve=Math.abs(T.at(k.s+look*1.2).k);I.gas=Math.abs(er)<.75;I.brake=Math.abs(er)>1.1&&k.v>14;
  if(!k.dr)I.drift=curve>.017&&Math.abs(er)>.2&&Math.sign(-er)===-Math.sign(T.at(k.s+look).k);else{I.drift=curve>.009&&-er*k.dr>-.12;if(!I.drift&&k.dt>=RULE.driftMin&&rnd()<[.2,.5,.85][this.level])I.steer=-k.dr;}
  if(k.bo&&curve<.008&&Math.abs(er)<.12&&rnd()<dt*.8)this.boost(k);
  if(this.quizOn&&!k.lic&&!k.done&&(k.qz-=dt)<0){k.tried++;if(rnd()<[.65,.78,.88][this.level]){k.ok++;k.lic=true;}else{k.frz=RULE.freeze;k.qz=rnd(8,14);}}
  if(k.items.length&&(k.useT-=dt)<0){const it=k.items[0],a=this.ahead(k),behind=this.k.some(o=>o!==k&&k.prog-o.prog>2&&k.prog-o.prog<30);
   const danger=this.ents.some(e=>(e.type==='rocket'&&e.tg===k)||(e.type==='balloon'&&e.own!==k&&(e.to.x-k.x)**2+(e.to.z-k.z)**2<700));
   if({rocket:a,balloon:a&&a.prog-k.prog<85,banana:behind,shield:danger||rnd()<.05*dt,turbo:curve<.01}[it]){this.use(k);k.useT=rnd(1.5,5);}else if(rnd()<dt*.5)this.swap(k);}
  k.stuck=k.v<3&&!k.frz&&!k.spin?k.stuck+dt:0;if(k.stuck>2.5){this.reset(k);k.stuck=0;}
 }
 step(dt){
  const was=this.t;this.t+=dt;if(was<0&&this.t>=0)this.emit('go');
  for(const k of this.k){if(k.bot||k.done)this.think(k,dt);this.drive(k,dt);}
  for(let i=0;i<this.k.length;i++)for(let j=i+1;j<this.k.length;j++){const a=this.k[i],b=this.k[j],dx=b.x-a.x,dz=b.z-a.z,q=dx*dx+dz*dz;if(q<6.2&&q>.001){const l=Math.sqrt(q),o=(2.49-l)/2,nx=dx/l,nz=dz/l;a.x-=nx*o;a.z-=nz*o;b.x+=nx*o;b.z+=nz*o;this.place(a);this.place(b);const f=nx*Math.sin(a.m)+nz*Math.cos(a.m);if(f>.7&&a.v>b.v){const m=(a.v-b.v)*.3;a.v-=m;b.v+=m;}}}
  if(this.t<0)return;
  this.items(dt);this.quiz(dt);
  const me=this.me;me.rev=Math.cos(me.h-TRACK.pt[me.idx].a)<-.4&&!me.spin&&me.v>1?me.rev+dt:0;
  for(const k of this.k)if(!k.done&&k.prog>=this.laps*TRACK.L){k.done=this.t;this.doneN++;k.lane=0;this.emit('finish',{k});}
  [...this.k].sort((a,b)=>(a.done||1e9)-(b.done||1e9)||b.prog-a.prog).forEach((k,i)=>k.rank=i+1);
 }
 get board(){return[...this.k].sort((a,b)=>a.rank-b.rank);}
 lapOf(k){return clamp(Math.floor(k.prog/TRACK.L)+1,1,this.laps);}
}
if(typeof module!=='undefined')module.exports={Race,TRACK,RULE,CH,HW,WALL,BOX_S,wrap};
