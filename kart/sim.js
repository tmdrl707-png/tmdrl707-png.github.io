// 경기 규칙과 움직임. 화면(three.js)과 완전히 분리해 두어, 나중에 여러 명 대결을 붙일 때 그대로 쓴다.
// 속도·드리프트 값은 카트라이더 주행 영상을 0.1초 단위로 재서 맞춘 것 (속도계 숫자 = v × 6.6)
const RULE = {quizSec:12, freeze:3, boosts:2, slots:3, shield:4, kmh:6.6,
              top:28, boostTop:41, boostSec:2.2, charge:.85,          // 최고 속도 185 / 부스터 270
              turn:1.12,                                    // 핸들만으로 도는 빠르기(라디안/초): 급커브는 드리프트가 있어야 돈다
              driftMin:.2,                                  // 드리프트를 시작하고 이만큼 지나야 반대키가 먹는다(너무 빠르면 씹힘)
              inst1:33, inst2:36, instSec:.55, instWin:.6, instGap:.6};
// 문제 빈도: gap 문제가 나오는 간격(초), box 한 문제를 맞히면 열 수 있는 상자 수(문제가 드물어도 아이템은 비슷하게 나오도록)
const FREQ=[{n:'매우느림',gap:45,box:4},{n:'느림',gap:30,box:3},{n:'보통',gap:20,box:2},{n:'빠름',gap:14,box:1},{n:'매우빠름',gap:9,box:1}];
const FEEL={loss:.62,lossP:1,a1:9,a2:13,opp:1.05,oppG:2.4,neu:1.3,neuG:1.5,neuK:.4,off:.6,kick:3.6};   // 영상 3개의 속도 곡선에 맞춘 값
// 순간부스터 (공식 가이드·키뷰어 영상을 잰 값)
//  1) 드리프트 중 반대로 꺾으면 0.2초쯤 뒤 차체가 펴지면서 자동으로 나온다 (러쉬플러스 '순간부스터 자동')
//  2) 그 무렵 ↑를 뗐다 다시 누르면(휴대폰은 파란 버튼) 하나 더: inst2까지 빨라진다 (PC판 ↑ 다시 누르기)
//  커팅: 반대로 꺾은 직후 드리프트를 한 번 더 → 더 빨리 펴지고 감속이 거의 없다
//  출발 부스터: '출발!'에 맞춰 ↑ / 맞은 뒤 회전이 끝날 때도 ↑
const CH = [
 {n:'호야',s:'호랑이',c:0xd8382f},{n:'토리',s:'토끼',c:0xf07ba5},{n:'달이',s:'수달',c:0x2f6fc4},{n:'누룽',s:'강아지',c:0x1f9d6b},
 {n:'나비',s:'고양이',c:0xffb02e},{n:'라라',s:'레서판다',c:0x35b8c9},{n:'치치',s:'까치',c:0x8a57c2},{n:'밤이',s:'고슴도치',c:0xf0702a}];
const ITEMS = {
 rocket:{n:'로켓',d:'앞 카트를 끝까지 쫓아가요. 맞으면 빙글 돌아요.'},
 balloon:{n:'물풍선',d:'앞쪽 멀리 던져요. 터진 자리 근처 카트가 모두 맞아요.'},
 banana:{n:'바나나 껍질',d:'내 뒤에 놓아요. 밟으면 비틀거려요.'},
 shield:{n:'방패',d:'4초 동안 공격을 한 번 막아요.'},
 turbo:{n:'터보',d:'쓰는 순간 바로 빨라져요.'},
 magnet:{n:'자석',d:'앞 카트에게 끌려가듯 빨라져요.'},
 cloud:{n:'먹구름',d:'1등을 쫓아가 4초 동안 느리게 해요.'}};
// 순위 구간별로 나오는 아이템(%) — 앞설수록 지키는 것, 뒤처질수록 따라잡는 것
const DROP=[
 {n:'1등',w:{shield:48,banana:47,turbo:5}},
 {n:'2~3등',w:{banana:26,shield:22,rocket:26,balloon:16,turbo:10}},
 {n:'4~5등',w:{rocket:27,balloon:20,magnet:20,turbo:16,shield:10,banana:7}},
 {n:'6~8등',w:{turbo:27,magnet:26,rocket:20,cloud:15,balloon:10,shield:2}}];
const tier=(rank,n)=>rank===1?0:rank<=Math.max(2,Math.round(n*.375))?1:rank<=Math.max(3,Math.round(n*.625))?2:3;
const wrap = a => { a = (a + Math.PI) % (2*Math.PI); return (a < 0 ? a + 2*Math.PI : a) - Math.PI; };
const clamp = (v,a,b) => v < a ? a : v > b ? b : v;
const rnd = (a=1,b) => b === undefined ? Math.random()*a : a + Math.random()*(b-a);

// ── 맵: hw 길 반폭, sh 길 가장자리에서 벽까지, pads 가속 발판[위치, 좌우], ice 빙판 구간, jump 점프대[위치, 날아가는 거리]
//    curve: 점을 부드럽게 잇기 [x, z, 높이] / corner: 꼭짓점을 둥글게 깎기 [x, z, 반지름, 높이] / float: 땅 없이 떠 있는 길
const TAU4=Math.PI/2,arc=(x,z,r,a,b,y0,y1)=>{const n=Math.round(Math.abs(b-a)*r/14);return Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[x+Math.cos(t)*r,z+Math.sin(t)*r,y0+(y1-y0)*i/n];});};   // 둥근 구간(여러 바퀴 감으면 나선 길)
const MAPS = [
 {id:'hanok',n:'노을 한옥길',star:1,d:'넓고 완만해요',laps:3,hw:11,sh:4.2,pads:[[.03,0],[.52,2],[.79,-2]],
  curve:[[-130,-140,0],[-20,-150,0],[90,-145,1],[175,-115,4],[205,-45,7],[170,20,8],[95,25,6],[40,-25,3],[-25,-40,3],[-60,15,6],[-10,70,10],[70,90,12],[130,130,10],[100,185,6],[10,195,3],[-90,180,3],[-165,130,5],[-150,60,6],[-205,10,3],[-215,-75,1]]},
 {id:'jeju',n:'유채꽃 바닷길',star:1,d:'크게 휘는 길을 시원하게 달려요',laps:3,hw:12,sh:4.4,pads:[[.03,0],[.38,2.5],[.69,-2.5]],
  curve:[[-106,-148,1],[-18,-162,1],[79,-157,1],[160,-126,2],[199,-59,4],[176,7,6],[114,23,8],[63,-20,9],[7,-56,9],[-49,-23,8],[-48,45,6],[7,79,5],[84,77,4],[155,77,4],[199,117,3],[181,173,2],[111,185,1],[30,158,1],[-49,135,2],[-118,158,3],[-183,153,4],[-204,94,5],[-162,43,6],[-116,2,6],[-134,-50,4],[-176,-72,3],[-202,-100,3],[-196,-132,2],[-160,-148,2]]},
 {id:'snow',n:'눈꽃 산길',star:2,d:'빙판에서 미끄러져요',laps:3,hw:10,sh:2.8,pads:[[.045,0],[.4,2],[.86,-2]],ice:[[.27,.335],[.655,.70],[.80,.845]],start:[-40,-150],
  corner:[[170,-150,34,2],[195,-60,26,5],[95,-78,20,7],[58,-22,20,9],[100,22,20,11],[200,8,22,12],[208,66,22,11],[92,78,22,9],[78,155,26,7],[-20,162,24,6],[-34,72,20,8],[-88,72,20,9],[-100,165,24,8],[-205,152,30,6],[-218,62,24,7],[-130,14,20,10],[-218,-48,20,6],[-200,-150,32,2]]},
 {id:'desk',n:'커다란 책상',star:2,d:'네모, 세모, 반원 길에서 점프해요',laps:3,hw:10,sh:2.4,pads:[[.03,0],[.6,0],[.93,-2]],jump:[[.385,22],[.535,22]],start:[-60,-150],
  corner:[[190,-150,24,0],[190,-98,22,1],[56,-98,22,2],[122,16.300,22,3],[-10,16.300,22,4],[-10,74,24,5],[186,74,24,3],[186,150,26,2],[-72,150,24,1],[-72,92,24,2],[-190,92,50,3],[-190,-12,50,4],[-80,-12,22,4],[-80,-78,22,2],[-190,-78,22,1],[-190,-150,24,0]]},
 {id:'bamboo',n:'달빛 대숲',star:3,d:'급커브가 쉴 틈 없이 이어져요',laps:3,hw:9,sh:1.6,pads:[[.03,0],[.52,0],[.885,1.5]],start:[-60,-132],
  corner:[[130,-132,21,1],[130,-88,21,3],[50,-88,19,5],[50,-46,20,6],[164,-46,20,7],[164,10,20,6],[92,10,18,5],[84,52,18,4],[164,62,18,3],[164,130,23,2],[80,130,20,2],[52,86,19,3],[22,130,19,4],[-66,130,21,5],[-66,70,20,6],[16,50,18,7],[16,4,19,8],[-54,-2,19,7],[-66,-60,19,5],[-120,-56,19,4],[-126,58,20,5],[-186,64,20,4],[-190,-132,26,1]]},
 {id:'neon',n:'네온 도시',star:3,d:'가속 발판을 이어 밟는 가장 빠른 길',laps:3,hw:9.6,sh:1.6,bridge:true,ys:36,pads:[[.03,0],[.195,3.8],[.215,-3.8],[.235,3.8],[.27,-3.8],[.29,3.8],[.31,-3.8],[.33,3.8],[.6,0],[.785,-3.6],[.805,3.6],[.825,-3.6]],start:[-70,-145],
  corner:[[188,-145,38,4],[188,-42,32,11.5],[-188,92,36,4],[-188,162,32,2],[-52,162,21,1],[-52,108,21,1],[34,108,21,0],[34,162,21,0],[182,162,28,0],[182,62,24,0],[84,62,21,0],[84,-84,22,0],[-60,-84,60,0],[-120,-60,60,0],[-196,-84,26,0],[-190,-145,26,0]]},
 {id:'space',n:'별빛 정거장',star:3,d:'빙글빙글 올라가 끊어진 길을 뛰어넘어요',laps:3,hw:9,sh:1.5,float:true,pads:[[.03,0]],jump:[[.064,26],[.495,26],[.825,26]],
  curve:[[-90,-162,0],[-10,-162,0],[70,-162,0],[136,-156,1],[186,-124,2],[200,-66,3],...arc(140,28,50,-.35,TAU4*5,4.500,21),[84,79,21],[30,80,20.500],...arc(-42,99,20,-TAU4,-TAU4*2,20,19),[-62,118,18],...arc(-82,134,20,0,TAU4*2,17,15.500),[-102,96,14.500],[-102,56,13.500],...arc(-122,30,20,0,-TAU4*2,13,12),[-142,56,11.500],[-142,96,11],...arc(-162,134,20,0,TAU4*2,10,9),[-182,96,8],[-182,50,7],[-182,4,5.500],[-184,-40,4],[-196,-78,3],[-206,-112,2],[-196,-146,1],[-164,-162,0]]},
 {id:'volcano',n:'화산 구름다리',star:4,d:'좁은 급커브와 높은 다리',laps:3,hw:8.6,sh:1.4,bridge:true,pads:[[.03,0],[.375,0],[.625,0],[.955,1]],start:[-70,-148],
  corner:[[146,-148,24,2],[156,-66,22,1],[60,-58,21,0],[60,74,22,0],[174,80,20,3],[174,154,24,5],[26,154,21,8],[-12,106,19,9],[-58,154,20,8],[-178,154,24,7],[-178,78,21,8],[-104,68,18,10],[-98,26,20,12],[144,26,20.5,12],[144,-16,20.5,12],[-56,-16,20,10],[-70,-80,20,7],[-190,-80,21,4],[-190,-148,25,2]]}];

const JUMP={len:8,rise:1.7,up:2.6,vmin:17};   // 점프대 길이·높이, 날아오르는 높이, 공중 최소 속도
function makeTrack(M){
 let raw=[];
 if(M.curve){const P=M.curve,n=P.length,S=60;
  for(let i=0;i<n;i++)for(let j=0;j<S;j++){const t=j/S,a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];
   raw.push([0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)));}}
 else{const V=M.corner,n=V.length;raw.push([...M.start,(V[0][3]+V[n-1][3])/2]);
  V.forEach((b,i)=>{const a=V[(i+n-1)%n],c=V[(i+1)%n],u=[a[0]-b[0],a[1]-b[1]],w=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u),lw=Math.hypot(...w);u[0]/=lu;u[1]/=lu;w[0]/=lw;w[1]/=lw;
   const R=b[2],th=Math.acos(u[0]*w[0]+u[1]*w[1]),t=R/Math.tan(th/2),q=Math.hypot(u[0]+w[0],u[1]+w[1]),C=[0,1].map(k=>b[k]+(u[k]+w[k])/q*R/Math.sin(th/2)),a0=Math.atan2(b[1]+u[1]*t-C[1],b[0]+u[0]*t-C[0]),da=(Math.PI-th)*(u[0]*w[1]-u[1]*w[0]>0?-1:1),k=Math.max(4,Math.round(Math.abs(da)*R));
   for(let j=0;j<=k;j++)raw.push([C[0]+Math.cos(a0+da*j/k)*R,C[1]+Math.sin(a0+da*j/k)*R,b[3]]);});}
 // 같은 간격으로 다시 나누기
 const even=(raw,gap)=>{let L=0;const cum=[0];raw.forEach((a,i)=>{const b=raw[(i+1)%raw.length];L+=Math.hypot(b[0]-a[0],b[1]-a[1]);cum.push(L);});const N=Math.round(L/gap),step=L/N,out=[];
  for(let i=0,j=0;i<N;i++){const s=i*step;while(cum[j+1]<s)j++;const f=(s-cum[j])/(cum[j+1]-cum[j]||1),a=raw[j],b=raw[(j+1)%raw.length];out.push([0,1,2].map(k=>a[k]+(b[k]-a[k])*f));}return out;};
 if(M.corner){const Q=even(raw,1),n=Q.length,sm=(k,w)=>Q.map((_,i)=>{let v=0,c=0;for(let o=-w;o<=w;o++){const q=w+1-Math.abs(o);v+=Q[(i+o+n)%n][k]*q;c+=q;}return v/c;}),X=sm(0,5),Z=sm(1,5),Y=sm(2,M.ys||22);raw=Q.map((_,i)=>[X[i],Z[i],Y[i]]);}
 const E=even(raw,2.5),N=E.length;let L=0;E.forEach((a,i)=>{const b=E[(i+1)%N];L+=Math.hypot(b[0]-a[0],b[1]-a[1]);});
 const step=L/N,pt=E.map(p=>({x:p[0],z:p[1],y:p[2]}));
 pt.forEach((p,i)=>{const a=pt[(i+N-1)%N],b=pt[(i+1)%N],l=Math.hypot(b.x-a.x,b.z-a.z);p.tx=(b.x-a.x)/l;p.tz=(b.z-a.z)/l;p.a=Math.atan2(p.tx,p.tz);p.sl=(b.y-a.y)/l;});
 pt.forEach((p,i)=>{p.k=wrap(pt[(i+3)%N].a-pt[(i+N-3)%N].a)/(6*step);p.ice=(M.ice||[]).some(q=>i/N>=q[0]&&i/N<=q[1]);});   // k: 굽은 정도(+ 왼쪽)
 const T={pt,N,L,step};
 T.J=(M.jump||[]).map(([f,g])=>({s:f*L,g,f}));
 T.lift=s=>{for(const j of T.J){let o=s-j.s;if(o>L/2)o-=L;if(o<-L/2)o+=L;if(o>-JUMP.len&&o<=0)return{h:JUMP.rise*(1+o/JUMP.len),sl:JUMP.rise/JUMP.len,j};if(o>0&&o<j.g){const u=o/j.g;return{h:JUMP.rise*(1-u)+4*JUMP.up*u*(1-u),sl:(4*JUMP.up*(1-2*u)-JUMP.rise)/j.g,air:true,j};}}return null;};
 T.at=(s,d=0)=>{s=((s%L)+L)%L;const i=Math.floor(s/step)%N,f=s/step-Math.floor(s/step),a=pt[i],b=pt[(i+1)%N],m=(k)=>a[k]+(b[k]-a[k])*f;return{x:m('x')-m('tz')*d,z:m('z')+m('tx')*d,y:m('y'),a:a.a+wrap(b.a-a.a)*f,sl:m('sl'),k:m('k')};};
 // 가까운 곳에서만 찾아 지름길·건너뛰기를 막는다(다리 위아래도 구분된다)
 T.near=(x,z,g)=>{let bi=g,bd=1e9;for(let o=-14;o<=14;o++){const i=(g+o+N)%N,p=pt[i],q=(p.x-x)**2+(p.z-z)**2;if(q<bd){bd=q;bi=i;}}const p=pt[bi],dx=x-p.x,dz=z-p.z;return{i:bi,s:bi*step+dx*p.tx+dz*p.tz,d:-dx*p.tz+dz*p.tx};};
 return T;
}
const TRACKS=MAPS.map(makeTrack), BOX_N=6*6;
let MAP, TRACK, HW, WALL, BOX_S;
function setMap(i){MAP=MAPS[i];TRACK=TRACKS[i];HW=MAP.hw;WALL=HW+MAP.sh;BOX_S=[.09,.25,.41,.57,.73,.9].map(f=>f*TRACK.L);}
setMap(0);

class Race {
 constructor({me=0,grade='2',level=1,laps=MAP.laps,bots=7,freq=2,bank}){
  Object.assign(this,{grade,level,fq:FREQ[freq],laps,t:-3.6,over:false,ents:[],ev:[],doneN:0});
  this.quizOn = grade!=='0';
  this.bank = !this.quizOn?[]:grade==='all'?[...bank[1],...bank[2],...bank[3]]:bank[grade]; this.deck=[];
  this.boxes=[]; BOX_S.forEach(s=>[-.8,-.48,-.16,.16,.48,.8].map(f=>f*HW).forEach(d=>this.boxes.push({s,d,off:0,...TRACK.at(s,d)})));
  const others=CH.map((_,i)=>i).filter(i=>i!==me).sort(()=>rnd()-.5).slice(0,bots), order=[...others]; order.splice(Math.min(4,bots),0,me);
  this.k=order.map((c,i)=>{const s=TRACK.L-9-Math.floor(i/2)*7-(i%2)*3.5,d=i%2?HW*.4:-HW*.4,p=TRACK.at(s,d);
   return{id:i,c,name:c===me?'나':CH[c].n,bot:c!==me,x:p.x,z:p.z,y:p.y,sl:p.sl,h:p.a,m:p.a,v:0,st:0,dr:0,bs:0,dt:0,rel:0,rec:0,rt:0,cut:0,pend:0,wd:0,win:0,lock:false,ib:0,itop:33,pad:0,ice:false,icd:0,icd2:0,inst:0,inst2:0,pg:true,pd:false,sb:rnd(),ch:0,bo:0,bt:0,spin:0,frz:0,wob:0,shd:0,inv:0,mg:0,mt:null,cq:0,cld:0,cby:null,px:0,pz:0,cw:0,ram:0,ramT:rnd(2,6),idx:Math.floor(s/TRACK.step)%TRACK.N,s,d,prog:s-TRACK.L,rank:i+1,items:[],lic:this.quizOn?0:1,done:0,ok:0,tried:0,hits:0,rev:0,stuck:0,lift:0,air:false,land:0,lw:0,got:0,
    lane:rnd(-.45,.45)*HW,laneT:0,useT:0,qz:rnd(3,8),sk:[[.86,.94],[.92,.995],[.97,1.03]][level],skv:rnd(),in:{steer:0,gas:0,brake:0,drift:false}};});
  this.me=this.k.find(k=>!k.bot); this.q={ph:'wait',t:2.5};this.qAt=-9; this.miss=[];
  this.pads=(MAP.pads||[]).map(([f,d])=>({s:f*TRACK.L,...TRACK.at(f*TRACK.L,d),d}));
 }
 emit(type,o={}){this.ev.push({type,...o});}
 // ── 문제
 nextQ(){if(!this.deck.length)this.deck=[...this.bank].sort(()=>rnd()-.5);const r=this.deck.pop();const o=[1,2,3,4].map(i=>({t:r[i],ok:i===1})).sort(()=>rnd()-.5);this.q={ph:'ask',t:RULE.quizSec,r,o};this.qAt=this.t;this.emit('q');}
 answer(i){const q=this.q,m=this.me;if(q.ph!=='ask'||m.done)return;m.tried++;
  if(i>=0&&q.o[i].ok){m.ok++;this.open(m);q.ph='ok';q.t=.7;q.pick=i;this.emit('good');}
  else{q.ph='pen';q.t=RULE.freeze;q.pick=i;m.frz=RULE.freeze;m.dr=0;this.miss.push(q.r);this.emit('bad');}}
 open(k){k.lic=Math.min(4,k.lic+this.fq.box);}
 quiz(dt){const q=this.q,m=this.me;if(!this.quizOn||m.done)return;
  if(q.ph==='idle'){if(this.t-this.qAt>=this.fq.gap)this.nextQ();return;}
  q.t-=dt;if(q.t>0)return;
  if(q.ph==='wait')this.nextQ();else if(q.ph==='ask')this.answer(-1);else q.ph='idle';}
 // ── 움직임(사람·봇 공통)
 drive(k,dt){
  const I=k.in,air0=k.air;for(const p of['bt','ib','win','icd','icd2','pad','mg','cld','cw','lw','spin','frz','wob','shd','inv'])k[p]=Math.max(0,k[p]-dt);
  const grass=Math.abs(k.d)>HW, go=this.t>=0, held=!go||k.spin>0||k.frz>0;
  let top=RULE.top*(k.bot||k.done?k.spd||.95:1); if(k.bt>0)top=RULE.boostTop; else{if(k.ib>0)top=k.itop;if(grass)top*=.55;} if(k.mg>0){const g=k.mt.prog-k.prog;if(k.mt.done||g<6||g>190)k.mg=0;else top=Math.max(top,RULE.boostTop+3);}
  if(k.cq>0&&(k.cq-=dt)<=0){k.cq=0;if(!k.done&&this.hit(k,k.cby,'cloud'))k.cld=k.cldOk?4:0;}
  if(k.cld>0)top*=.66;if(k.wob>0)top*=.6;
  const slip=wrap(k.h-k.m), as=Math.abs(slip), up=(I.gas&&!k.pg)||!!I.tap, sh=I.drift&&!k.pd;k.pg=!!I.gas;k.pd=!!I.drift;I.tap=0;
  if(k.spin>0&&k.spin<=dt*1.01){k.win=.45;k.wd=0;}                                       // 착지 순간
  if(up&&!k.done&&this.t>-.28&&this.t<.32&&!k.sbd){k.sbd=1;k.sbv=1;}
  if(go&&k.sbv){k.sbv=0;k.v=Math.max(k.v,10);k.itop=RULE.inst2;k.ib=1.1;this.emit('instant',{k,lv:2,start:1});}
  if(held&&!k.air){k.v-=k.v*Math.min(1,(k.frz>0?4:1.6)*dt);k.dr=k.rec=k.pend=0;k.ib=0;if(!(k.spin>0))k.win=0;}
  else if(k.air){k.v=Math.max(k.v,JUMP.vmin);}
  else if(I.brake){k.v=Math.max(-7,k.v-(k.v>0?32:14)*dt);}
  else if(I.gas){if(k.v<top){if(k.ib>0&&!(k.bt>0||k.mg>0))k.v=Math.min(top,k.v+(k.itop>=RULE.inst2?FEEL.a2:FEEL.a1)*dt);else k.v=Math.min(top,k.v+(4+(k.mg>0?40:k.bt>0?34:15)*(1-Math.max(0,k.v)/top))*(k.dr&&!(k.bt>0||k.mg>0)?.35:1)*dt);}else k.v-=(k.v-top)*1.6*dt;}
  else k.v-=k.v*FEEL.off*dt+Math.sign(k.v)*Math.min(Math.abs(k.v),2*dt);
  if(k.dr||k.rec)k.v-=k.v*(k.cut?.2:1)*FEEL.loss*Math.sin(Math.min(as,1.4))**FEEL.lossP*(k.ib>0?.35:1)*dt;   // 미끄러지는 만큼 속도를 잃는다(커팅은 거의 안 잃음)
  k.st+=((held?0:I.steer)-k.st)*Math.min(1,13*dt);
  // 드리프트: 톡 눌러도 이어지고, 반대로 꺾으면 펴지면서 순간부스터
  const on=Math.abs(I.steer)>.3,sg=Math.sign(I.steer);if(!I.drift)k.lock=false;
  if(!k.dr&&!k.air&&I.drift&&!k.lock&&on&&k.v>12&&!held&&!(k.rec&&sg!==k.wd)){if(!k.rec)k.got=0;k.dr=sg;k.dt=k.rel=k.win=k.rec=k.cut=k.pend=0;}
  let rate=0,grip=k.ice?3.2:9;if(k.air){k.dr=k.rec=k.pend=k.win=0;}
  if(k.dr){k.dt+=dt;k.rel=I.drift?0:k.rel+dt;const ok=k.dt>=RULE.driftMin;
   if(up&&ok)this.instant(k,2);
   if(on&&sg===-k.dr&&ok){k.wd=k.dr;k.dr=0;k.lock=true;k.rec=1;k.rt=0;k.cut=0;k.pend=k.bs!==2?1:0;}
   else if(k.v<8||(k.rel>.12&&k.dt>.3&&as<.17)){k.wd=k.dr;k.dr=0;k.v*=.96;k.win=ok&&!k.bot?RULE.instWin:0;}      // 그냥 끊기면 속도를 더 잃는다
   else{rate=k.dr*((k.dt<.2?FEEL.kick:on&&sg===k.dr?(I.drift?2.6:2.05):(I.drift?1.4:FEEL.neu*clamp(1-(k.rel-.55)/.4,0,1)))+(I.gas?0:.9));grip=(I.drift?2.1:FEEL.neuG+Math.min(1.8,k.rel*FEEL.neuK))*(k.ice?.75:1);}}
  if(k.rec){k.rt+=dt;const opp=on&&sg===-k.wd;if(sh&&opp)k.cut=1;                // 반대키 직후 드리프트 = 커팅
   rate=-k.wd*(k.cut?3:opp?FEEL.opp:.4);grip=(k.cut?5:FEEL.oppG)*(k.ice?.8:1);
   if(up)this.instant(k,2);
   if(on&&sg===k.wd&&k.rt>.05){k.dr=k.wd;k.rec=0;k.rel=.1;}                       // 다시 같은 쪽 = 계속 끌기
   else if(as<.13||k.rt>.9||slip*k.wd>0){k.rec=0;k.win=k.bot?0:RULE.instWin;if(k.pend&&!k.manual)this.instant(k,1);k.pend=0;k.auto=1;rate=0;}}
  else if(!k.dr){rate=RULE.turn*k.st;if(k.win>0&&up)this.instant(k,2);else if(k.win>0&&on&&sg===-k.wd&&!k.auto&&!k.manual){k.auto=1;this.instant(k,1);}}
  if(k.air){rate*=.45;grip=.6;}
  if(k.dr)k.auto=0;
  if(k.wob>0)rate+=Math.sin(this.t*17)*1.1;
  k.h-=rate*clamp(k.v/9,-1,1)*dt;
  k.m+=wrap(k.h-k.m)*Math.min(1,grip*dt);
  if((k.dr||k.rec)&&!k.got){k.ch+=dt*(grass?.2:RULE.charge)*(k.dr?1:.6)*Math.min(1,as/.42)*Math.min(1.2,k.v/25);if(k.ch>=1){if(k.bo<RULE.boosts){k.bo++;k.ch=0;k.got=1;this.emit('charged',{k});}else k.ch=1;}}
  k.x+=(Math.sin(k.m)*k.v+k.px)*dt;k.z+=(Math.cos(k.m)*k.v+k.pz)*dt;{const f=Math.exp(-3.4*dt);k.px*=f;k.pz*=f;}this.place(k);
  if(k.air&&!air0&&Math.cos(k.m-TRACK.pt[k.idx].a)>0){k.v=Math.max(k.v,JUMP.vmin);this.emit('jump',{k});}
  if(!k.air&&air0){k.win=.55;k.wd=0;k.auto=0;k.icd2=0;k.land=1;k.lw=.6;this.emit('land',{k});}   // 착지하는 순간 ↑ = 착지 부스터
  if(go&&!k.pad&&!held&&!k.air)for(const p of this.pads)if((k.x-p.x)**2+(k.z-p.z)**2<9&&Math.abs(k.y-p.y)<3){k.pad=.7;k.itop=RULE.inst2;k.ib=Math.max(k.ib,.9);this.emit('pad',{k});}
 }
 place(k){
  let n=TRACK.near(k.x,k.z,k.idx);
  if(Math.abs(n.d)>WALL){const s=Math.sign(n.d),p=TRACK.pt[n.i],ov=Math.abs(n.d)-WALL;k.x+=p.tz*s*ov;k.z-=p.tx*s*ov;
   const ta=Math.cos(k.m-p.a)>=0?p.a:p.a+Math.PI,sn=Math.abs(Math.sin(k.m-ta));if(sn>.25&&k.v>12)this.emit('bump',{k});k.v*=1-.45*sn;k.m+=wrap(ta-k.m)*.5;k.h+=wrap(ta-k.h)*(k.dr?.3:.12);if(sn>.5)k.dr=0;n=TRACK.near(k.x,k.z,n.i);}
  let ds=n.s-k.s;const L=TRACK.L;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L;k.prog+=ds;k.s=n.s;k.d=n.d;k.idx=n.i;
  const f=clamp(n.s/TRACK.step-n.i,-1,1),p=TRACK.pt[n.i],q=TRACK.pt[(n.i+(f<0?TRACK.N-1:1))%TRACK.N];k.y=p.y+(q.y-p.y)*Math.abs(f);k.sl=p.sl;k.ice=p.ice;
  const J=TRACK.J.length?TRACK.lift(n.s):null;k.lift=J?J.h:0;k.air=!!(J&&J.air);if(J){k.y+=J.h;k.sl+=J.sl;}
 }
 reset(k){const p=TRACK.at(k.s,0);k.x=p.x;k.z=p.z;k.h=k.m=p.a;k.v=0;k.dr=k.win=k.ib=k.rec=k.px=k.pz=0;k.inv=1.5;this.place(k);}
 boost(k){if(this.t<0||k.bo<1||k.spin>0||k.frz>0)return;k.bo--;k.bt=Math.max(k.bt,RULE.boostSec);this.emit('boost',{k});}
 instant(k,lv){if(lv===2?k.icd2>0:k.icd>0)return;if(lv===2){k.icd2=RULE.instGap;k.inst2++;k.win=0;k.pend=0;}k.icd=RULE.instGap;k.itop=lv===2?RULE.inst2:k.ib>0?Math.max(k.itop,RULE.inst1):RULE.inst1;
  k.ib=RULE.instSec;k.v=Math.max(k.v,Math.min(k.itop,k.v+.6));k.inst++;this.emit('instant',{k,lv,land:k.lw>0});}
 // ── 아이템
 ahead(k){return this.k.filter(o=>o!==k&&!o.done&&o.prog>k.prog).sort((a,b)=>a.prog-b.prog)[0];}
 roll(k){const w=DROP[tier(k.rank,this.k.length)].w;let r=rnd(100);for(const n in w)if((r-=w[n])<=0)return n;return'turbo';}
 swap(k){if(k.items.length>1)k.items.push(k.items.shift());}
 use(k,i=0){if(i>=k.items.length||this.t<0||k.spin>0||k.frz>0||k.done)return;const it=k.items.splice(i,1)[0];this.emit('use',{k,it});
  if(it==='turbo')k.bt=Math.max(k.bt,2.6);
  if(it==='shield')k.shd=RULE.shield;
  if(it==='magnet'){const a=this.ahead(k);if(a&&a.prog-k.prog<150){k.mg=2.8;k.mt=a;}else k.bt=Math.max(k.bt,1.6);}
  if(it==='cloud'){const a=this.k.filter(o=>!o.done&&o!==k).sort((a,b)=>b.prog-a.prog)[0];if(a){a.cq=1.3;a.cby=k;this.emit('cloud',{k:a,by:k});}else k.bt=Math.max(k.bt,1.6);}
  if(it==='banana'){let s=k.s-3.5;const J=TRACK.lift(s);if(J)s=J.j.s-JUMP.len-2;const d=clamp(k.d,-HW,HW);this.ents.push({type:it,own:k,arm:.8,life:70,s,d,...this.xy(s,d)});}
  if(it==='rocket')this.ents.push({type:it,own:k,tg:this.ahead(k),s:k.s+3,d:k.d,life:7,v:Math.max(54,k.v+18)});
  if(it==='balloon'){const a=this.ahead(k),gap=a?a.prog-k.prog:99,fl=1.05,s=k.s+(gap<85?Math.max(22,gap+a.v*fl):55),d=clamp(gap<85?a.d:0,-HW,HW);this.ents.push({type:it,own:k,s0:{x:k.x,y:k.y+1.5,z:k.z},s,d,to:this.xy(s,d),life:fl,fl});}
 }
 xy(s,d){const p=TRACK.at(s,d);return{x:p.x,y:p.y,z:p.z};}
 hit(o,by,it){if(o.done||o.inv>0)return false;by=by||o;o.cldOk=0;if(o.shd>0){o.shd=0;o.inv=.6;this.emit('block',{k:o,by,it});return true;}
  if(it==='cloud'){o.cldOk=1;by.hits++;this.emit('hit',{k:o,by,it});return true;}
  if(it==='banana'){o.wob=1.4;o.v*=.7;}else{o.spin=1.35;o.v*=.35;}o.dr=o.win=o.ib=o.rec=0;o.bt=0;o.inv=it==='banana'?2.2:3;if(by!==o)by.hits++;this.emit('hit',{k:o,by,it});return true;}
 items(dt){
  const L=TRACK.L;
  for(const b of this.boxes){b.off=Math.max(0,b.off-dt);if(b.off)continue;for(const k of this.k)if(k.lic&&!k.done&&k.items.length<RULE.slots&&(k.x-b.x)**2+(k.z-b.z)**2<5.3&&Math.abs(k.y-b.y)<3){b.off=3;const it=this.roll(k);k.items.push(it);if(this.quizOn)k.lic--;k.useT=rnd(1.2,5);this.emit('box',{k,it,b});break;}}
  this.warn=this.me.cq>0?'먹구름이 몰려와요!':null;
  this.ents=this.ents.filter(e=>{e.life-=dt;const lv=k=>Math.abs(k.y-e.y)<4;
   if(e.type==='banana'){e.arm-=dt;for(const k of this.k)if(!k.air&&(k!==e.own||e.arm<0)&&(k.x-e.x)**2+(k.z-e.z)**2<3.2&&lv(k)&&this.hit(k,e.own,e.type))return false;return e.life>0;}
   if(e.type==='rocket'){e.s+=e.v*dt;const g=e.tg;if(g&&!g.done)e.d+=clamp(g.d-e.d,-16*dt,16*dt);else e.d*=1-dt;Object.assign(e,TRACK.at(e.s,e.d));
    if(g===this.me&&!g.done)this.warn='로켓이 날아와요!';
    for(const k of this.k)if(k!==e.own&&!k.done&&(k.x-e.x)**2+(k.z-e.z)**2<6&&lv(k)){this.hit(k,e.own,e.type);this.emit('boom',{x:e.x,y:e.y,z:e.z});return false;}return e.life>0;}
   const f=1-e.life/e.fl,a=e.s0,b=e.to;e.x=a.x+(b.x-a.x)*f;e.z=a.z+(b.z-a.z)*f;e.y=a.y+(b.y-a.y)*f+Math.sin(f*Math.PI)*11;
   if(e.own!==this.me&&!this.me.done&&(this.me.x-b.x)**2+(this.me.z-b.z)**2<900)this.warn='물풍선이 떨어져요!';
   if(e.life>0)return true;for(const k of this.k)if(k!==e.own&&(k.x-b.x)**2+(k.z-b.z)**2<49&&Math.abs(k.y-b.y)<5)this.hit(k,e.own,e.type);this.emit('splash',b);return false;});
 }
 // ── 몸싸움
 mass(k){return k.bt>0||k.mg>0?1.75:k.ib>0?1.25:k.shd>0?1.5:k.spin>0?.7:1;}
 contact(dt){const R=1.08,OF=.86,K=this.k;
  for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i],b=K[j];if((a.x-b.x)**2+(a.z-b.z)**2>16||Math.abs(a.y-b.y)>2)continue;
   let best=0,nx=0,nz=0,fa=0,fb=0;
   for(const p of[-1,1])for(const q of[-1,1]){const dx=b.x+Math.sin(b.h)*OF*q-a.x-Math.sin(a.h)*OF*p,dz=b.z+Math.cos(b.h)*OF*q-a.z-Math.cos(a.h)*OF*p,l=Math.hypot(dx,dz)||.01,o=2*R-l;if(o>best){best=o;nx=dx/l;nz=dz/l;fa=p;fb=q;}}
   if(best<=0)continue;
   const ma=this.mass(a),mb=this.mass(b),wa=mb/(ma+mb),wb=1-wa;a.x-=nx*best*wa;a.z-=nz*best*wa;b.x+=nx*best*wb;b.z+=nz*best*wb;
   const A=[Math.sin(a.m),Math.cos(a.m)],C=[Math.sin(b.m),Math.cos(b.m)],vn=(A[0]*a.v+a.px-C[0]*b.v-b.px)*nx+(A[1]*a.v+a.pz-C[1]*b.v-b.pz)*nz;
   // 상대 쪽으로 핸들을 꺾고 있으면 더 세게 민다
   const lean=(k,x,z)=>{const rx=-Math.cos(k.h),rz=Math.sin(k.h);return Math.max(0,(rx*x+rz*z)*k.st);},sa=lean(a,nx,nz),sb=lean(b,-nx,-nz);
   const kick=(k,x,z,J)=>{const f=[Math.sin(k.m),Math.cos(k.m)],al=x*f[0]+z*f[1];k.v=Math.max(k.v*.72,k.v+al*J*.55);k.px+=(x-al*f[0])*J;k.pz+=(z-al*f[1])*J;const c=Math.hypot(k.px,k.pz);if(c>13){k.px*=13/c;k.pz*=13/c;}};
   const J=vn>0?1.3*vn/(1/ma+1/mb):0,pa=(sb*15*mb)*dt,pb=(sa*15*ma)*dt;
   kick(a,-nx,-nz,J/ma+pa/ma);kick(b,nx,nz,J/mb+pb/mb);
   const hard=vn+(sa+sb)*3.2;
   if(hard>2.6&&!a.cw&&!b.cw){a.cw=b.cw=.45;const w=vn+sa*4>vn+sb*4?b:a,o=w===a?b:a,s=(w===b?1:-1),tq=(w===b?fb:fa)*(nx*-Math.cos(w.h)+nz*Math.sin(w.h))*s;
    const f=clamp(hard/9,.25,1)*this.mass(o)/this.mass(w);w.h-=clamp(tq*f*.3,-.28,.28);if(f>.8&&!w.shd){w.dr=w.rec=0;w.wob=Math.max(w.wob,.35);}
    this.emit('crash',{a,b,win:o,lose:w,f:Math.min(1,f),x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2});}
   this.place(a);this.place(b);}
 }
 // ── 봇
 think(k,dt){
  const I=k.in,T=TRACK;if(this.t<0){I.gas=false;k.pg=true;return;}
  if(!k.sbd&&this.t<.3&&!k.done){if(k.sb<[.15,.45,.8][this.level])I.tap=1;else k.sbd=1;}
  const gap=(this.me.prog-k.prog)/T.L;k.spd=k.done?.8:(k.sk[0]+(k.sk[1]-k.sk[0])*k.skv)*(1+clamp(gap*.35,-.07,.07));
  const W=HW*.62;
  if((k.laneT-=dt)<0){k.laneT=rnd(1.2,3);k.lane=rnd(-W,W);
   if(k.lic&&k.items.length<3){const b=this.boxes.filter(b=>!b.off&&((b.s-k.s+T.L)%T.L)<60).sort((a,c)=>Math.abs(a.d-k.d)-Math.abs(c.d-k.d))[0];if(b)k.lane=b.d;}}
  if(!k.done&&MAP.pads.length>4&&k.laneT>.1){for(const p of this.pads){const g=((p.s-k.s)%T.L+T.L)%T.L;if(g>4&&g<34&&k.skv+[.0,.25,.5][this.level]>.45)k.lane=p.d/.9;}}
  if(k.land){k.land=0;if(rnd()<[.15,.45,.8][this.level])I.tap=1;}
  for(const e of this.ents)if(e.type==='banana'){const g=((e.s-k.s)%T.L+T.L)%T.L;if(g<30&&Math.abs(e.d-k.lane)<2.8&&k.skv>.2)k.lane=e.d>0?e.d-4.4:e.d+4.4;}
  // 몸싸움: 나란히 달리는 카트를 밀고, 바로 뒤 카트의 길을 막는다
  if(k.ram>0)k.ram-=dt;else k.rt2=null;
  if((k.ramT-=dt)<0&&!k.done&&this.t>4){k.ramT=rnd(1.2,2.6);const ag=[.25,.5,.75][this.level];
   if(rnd()<ag){let q=null,qd=99;for(const o of this.k)if(o!==k&&!o.done&&Math.abs(o.y-k.y)<3){const g=o.prog-k.prog,e=Math.abs(o.d-k.d);if(Math.abs(g)<5.5&&e<8&&e>1.6&&e<qd){q=o;qd=e;}}
    if(q){k.ram=.95;k.rt2=q;k.ramT=rnd(3.5,7);}
    else{const o=this.k.filter(o=>o!==k&&!o.done&&k.prog-o.prog>5&&k.prog-o.prog<17).sort((a,b)=>b.prog-a.prog)[0];if(o){k.lane=clamp(o.d,-W,W);k.laneT=1.1;k.ramT=rnd(3,6);}}}}
  const ram=k.ram>0&&k.rt2&&Math.abs(k.rt2.prog-k.prog)<7;
  // 앞의 한 점을 향해 필요한 만큼만 돈다. 핸들로 모자라면 드리프트, 다 돌면 반대로 꺾어 순간부스터
  const BT=.62,look=6+k.v*.42,p=T.at(k.s+look,ram?clamp(k.rt2.d+(k.rt2.d>k.d?1:-1)*3,-HW,HW):k.lane*.9),er=wrap(Math.atan2(p.x-k.x,p.z-k.z)-k.m),need=-2*k.v*Math.sin(clamp(er,-1.5,1.5))/look,cap=RULE.turn;
  const curve=Math.max(...[.6,1,1.5,2].map(f=>Math.abs(T.at(k.s+look*f).k)));
  I.brake=false;I.gas=true;I.drift=false;I.steer=clamp(need/cap,-1,1);
  if(k.dr){const w=need*k.dr;if(w>1.35){I.steer=k.dr;I.drift=true;}else if(w>.8){I.steer=k.dr;}else if(w>BT)I.steer=0;
   else if(k.dt>=RULE.driftMin&&!k.bs){k.bs=rnd()<[.3,.65,.95][this.level]?1:2;}
   if(w<=BT)I.steer=k.bs?-k.dr:0;}
  else if(k.rec){I.steer=-k.wd;if(!k.cut&&k.rt>.06&&k.skv<[0,.25,.7][this.level]){I.drift=true;k.pd=false;}if(k.bs===1&&k.rt>.1&&k.rt<.1+dt*1.5&&rnd()<[.05,.3,.65][this.level])I.tap=1;}
  else{k.bs=0;if(!k.rec&&Math.abs(need)>cap*(curve>.018?[.95,.8,.66][this.level]:1.12)&&!ram&&k.v>15&&this.t>1&&!k.done){I.drift=true;I.steer=Math.sign(need);}}
  if(Math.abs(need)>2.5&&k.v>17)I.brake=true;
  if(k.bo&&curve<.012&&Math.abs(er)<.12&&!k.dr&&rnd()<dt*.8)this.boost(k);
  if(this.quizOn&&!k.done&&(k.qz-=dt)<0){k.tried++;k.qz=this.fq.gap*rnd(.85,1.15);if(rnd()<[.65,.78,.88][this.level]){k.ok++;this.open(k);}else k.frz=RULE.freeze;}
  if(k.items.length&&(k.useT-=dt)<0){const it=k.items[0],a=this.ahead(k),behind=this.k.some(o=>o!==k&&k.prog-o.prog>2&&k.prog-o.prog<30);
   const danger=k.cq>0||this.ents.some(e=>(e.type==='rocket'&&e.tg===k)||(e.type==='balloon'&&e.own!==k&&(e.to.x-k.x)**2+(e.to.z-k.z)**2<700));
   if({rocket:a,balloon:a&&a.prog-k.prog<85,magnet:a&&a.prog-k.prog<120&&curve<.02,cloud:k.rank>1,banana:behind,shield:danger||rnd()<.05*dt,turbo:curve<.012&&!k.dr}[it]){this.use(k);k.useT=rnd(1.5,5);}else if(rnd()<dt*.5)this.swap(k);}
  k.stuck=k.v<3&&!k.frz&&!k.spin?k.stuck+dt:0;if(k.stuck>2.5){this.reset(k);k.stuck=0;}
 }
 step(dt){
  const was=this.t;this.t+=dt;if(was<0&&this.t>=0)this.emit('go');
  for(const k of this.k){if(k.bot||k.done)this.think(k,dt);this.drive(k,dt);}
  this.contact(dt);
  if(this.t<0)return;
  this.items(dt);this.quiz(dt);
  const me=this.me;me.rev=Math.cos(me.h-TRACK.pt[me.idx].a)<-.4&&!me.spin&&me.v>1?me.rev+dt:0;
  for(const k of this.k)if(!k.done&&k.prog>=this.laps*TRACK.L){k.done=this.t;this.doneN++;k.lane=0;this.emit('finish',{k});}
  [...this.k].sort((a,b)=>(a.done||1e9)-(b.done||1e9)||b.prog-a.prog).forEach((k,i)=>k.rank=i+1);
 }
 get board(){return[...this.k].sort((a,b)=>a.rank-b.rank);}
 lapOf(k){return clamp(Math.floor(k.prog/TRACK.L)+1,1,this.laps);}
}
if(typeof module!=='undefined')module.exports={Race,RULE,FREQ,JUMP,FEEL,ITEMS,DROP,tier,CH,MAPS,TRACKS,setMap,wrap,get TRACK(){return TRACK},get HW(){return HW}};
