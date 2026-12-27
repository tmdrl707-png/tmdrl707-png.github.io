// 맵 풍경: 하늘, 땅, 길, 나무, 소품. 맵을 바꾸면 이전 풍경을 지우고 새로 만든다.
const THEMES = {
 hanok:{sky:[[1,.74,.52],[.97,.56,.50],[.42,.38,.66]],sunC:[1,.95,.78],glowC:[.35,.2,.05],sunAt:[-160,62,110],fog:[0xf6b58a,170,760],hemi:[0xffe6d0,0x8a6a86,1.9],sun:[0xffdcae,2.5],fill:[0xffd2c4,1.15],
  sea:0x4f86a8,mtn:[0x8d6791,0x9c7298,0x7a5c8c],cloud:[0xffdcc6,0x6b3b45],beach:0xe9c58e,g:[0x9aa64a,0xa5ad50,0x8f9c46],high:0xc98f45,road:[0x5b5266,0x5f566a],dash:0xffe7b8,curb:[0xd8382f,0xffc53a,0xfff4e0,0x23509e,0x2f9a68,0xfff4e0],verge:[0xa9b154,0xa1aa4e],skirt:0x9aa64a,wall:[0xb9a48f,0x3b3648,0x4a4459],roof:0x3f3a50},
 snow:{sky:[[.93,.97,1],[.66,.85,.96],[.30,.56,.84]],sunC:[1,1,.94],glowC:[.12,.12,.1],sunAt:[-160,80,110],fog:[0xdff0fa,140,680],hemi:[0xffffff,0x9fb6d2,2.1],sun:[0xfff3dc,2.1],fill:[0xdce8ff,.9],
  sea:0x7fb9d6,mtn:[0xb9cfe4,0xd3e2f0,0x9fb9d6],cloud:[0xffffff,0x7c93ac],beach:0xcfe3ee,g:[0xf3f8fc,0xe8f1f8,0xdfeaf4],high:0xffffff,road:[0x66748a,0x6b798f],dash:0xffffff,curb:[0x2f6fc4,0xffffff,0xd8382f,0xffffff],verge:[0xeef5fa,0xe3edf6],skirt:0xdce8f2,wall:[0x9c8f8a,0xf4f9fd,0xffffff],roof:0xeaf3fa,weather:'snow'},
 bamboo:{sky:[[.26,.33,.62],[.13,.17,.40],[.04,.05,.18]],sunC:[1,.98,.86],glowC:[.10,.12,.2],sunAt:[-120,95,140],fog:[0x2a3468,70,430],hemi:[0xb9c8ff,0x4a5490,2.5],sun:[0xcfdcff,1.5],fill:[0xffc890,.9],
  sea:0x1c2c5c,mtn:[0x25305f,0x2c396e,0x1f2952],cloud:[0x46548f,0x141a38],beach:0x4a5a7a,g:[0x2f6152,0x356a58,0x2a584b],high:0x3f7a5e,road:[0x4b5074,0x50557a],dash:0xffe08a,curb:[0xff7a59,0xfff1cf,0x5fd3c4,0xfff1cf],verge:[0x3a7360,0x356b59],skirt:0x2c5b4d,wall:[0x6a6f94,0x2a2f55,0x383e68],roof:0x2b2f55,night:1,weather:'fire'},
 volcano:{sky:[[1,.46,.22],[.56,.18,.22],[.15,.07,.17]],sunC:[1,.75,.45],glowC:[.45,.16,.02],sunAt:[-160,34,110],fog:[0xa8452f,90,560],hemi:[0xffd8c4,0x7a4658,2.1],sun:[0xffa36a,2.2],fill:[0xffb090,1.1],
  sea:0xff5a1c,mtn:[0x4a2a38,0x5a3040,0x3c2230],cloud:[0x6a3340,0x2a0f18],beach:0x8a3a24,g:[0x5a3a3c,0x643f40,0x503336],high:0x8a5548,road:[0x4c5468,0x525a70],dash:0xffd04a,curb:[0xffc21f,0x2a1f2a,0xffc21f,0x2a1f2a],verge:[0x7d4c46,0x744540],skirt:0x5a3a3c,wall:[0x7a6670,0x3a2c36,0x4c3b46],roof:0x3a2c3a,night:1,weather:'ember'}};

function makeWorld(H, scene, L){
 const {T3,V,COL,Kit,MAT,RM,GLOW,box,cyl,ball,rbox,tex,DISP}=H, th=THEMES[MAP.id], W=new T3.Group(), PT=TRACK.pt, N=TRACK.N, own=[];
 scene.add(W);let seed=7;const R=(a=1,b)=>{seed=(seed*16807)%2147483647;const r=seed/2147483647;return b===undefined?r*a:a+r*(b-a);};
 const mat=m=>(own.push(m),m), inst=(g,list,m=MAT)=>{if(!list.length)return;const M=new T3.InstancedMesh(g,m,list.length),o=new T3.Object3D();list.forEach((l,i)=>{o.position.set(l.x,l.y,l.z);o.rotation.set(0,l.r||0,0);o.scale.set((l.s||1)*(l.sx||1),(l.s||1)*(l.sy||1),(l.s||1)*(l.sz||1));o.updateMatrix();M.setMatrixAt(i,o.matrix);});M.frustumCulled=false;W.add(M);return M;};
 // 빛과 안개
 scene.fog=new T3.Fog(...th.fog);L.hemi.color.set(th.hemi[0]);L.hemi.groundColor.set(th.hemi[1]);L.hemi.intensity=th.hemi[2];L.sun.color.set(th.sun[0]);L.sun.intensity=th.sun[1];L.fill.color.set(th.fill[0]);L.fill.intensity=th.fill[1];
 // 맵 크기
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of PT){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}
 const cx=(x0+x1)/2,cz=(z0+z1)/2,rx=(x1-x0)/2+110,rz=(z1-z0)/2+116,E1=HW+MAP.sh,EW=E1+(MAP.sh>4?1.6:1.3),EG=E1+2.4,ES=E1+(MAP.sh>4?4.9:4.2);
 // ── 하늘, 바다, 먼 산, 구름
 const f3=a=>`vec3(${a.map(v=>v.toFixed(3)).join()})`;
 W.add(new T3.Mesh(new T3.SphereGeometry(1200,24,16),mat(new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,fog:false,uniforms:{s:{value:V(...th.sunAt).normalize()}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 s;void main(){float h=normalize(d).y;vec3 c=mix(${f3(th.sky[0])},${f3(th.sky[1])},smoothstep(0.,.2,h));c=mix(c,${f3(th.sky[2])},smoothstep(.16,.62,h));float a=dot(normalize(d),s);c=mix(c,${f3(th.sunC)},smoothstep(.9945,.9955,a));c+=${f3(th.glowC)}*pow(max(a,0.),24.);gl_FragColor=vec4(c,1.);}`}))));
 const sea=new T3.Mesh(new T3.CircleGeometry(1150,40),mat(MAP.id==='volcano'?new T3.MeshBasicMaterial({color:th.sea}):new T3.MeshLambertMaterial({color:th.sea})));sea.rotation.x=-Math.PI/2;sea.position.set(cx,-4,cz);W.add(sea);
 {const k=new Kit();for(let i=0;i<44;i++){const a=i/44*6.283+R(.1),d=R(720,900),h=R(60,190);k.add(new T3.ConeGeometry(h*R(1,1.5),h,6),th.mtn[i%3],Math.cos(a)*d,h/2-8,Math.sin(a)*d,{ry:R(6),flat:1});if(MAP.id==='snow')k.add(new T3.ConeGeometry(h*.42,h*.36,6),0xffffff,Math.cos(a)*d,h*.83-6,Math.sin(a)*d,{ry:R(6),flat:1});}
  if(MAP.id==='volcano')k.add(cyl(70,330,330,9),0x452733,250,120,-640,{flat:1});W.add(k.mesh(mat(new T3.MeshLambertMaterial({vertexColors:true,fog:false}))));}
 if(MAP.id==='volcano'){const k=new Kit().add(cyl(66,66,8,12),0xffb02a,250,286,-640);for(const[o,t]of[[-.75,.3],[-.28,.5],[.12,.38],[.55,.24]]){const a=1.94+o,g=box(15,2,420*t);g.rotateX(.904);k.add(g,0xff6a1c,250+Math.cos(a)*(72+130*t),288-165*t,-640+Math.sin(a)*(72+130*t),{ry:Math.PI/2-a});}W.add(k.mesh(mat(new T3.MeshBasicMaterial({vertexColors:true,fog:false}))));}
 {const k=new Kit();for(let i=0;i<16;i++){const a=R(6.283),d=R(330,620),y=R(120,190);for(let j=0;j<4;j++)k.add(new T3.IcosahedronGeometry(R(11,20),1),th.cloud[0],Math.cos(a)*d+j*17-25,y+R(-3,5),Math.sin(a)*d+R(-8,8),{sy:.5});}W.add(k.mesh(mat(new T3.MeshLambertMaterial({vertexColors:true,fog:false,emissive:th.cloud[1]}))));}
 if(MAP.id==='bamboo'){const p=[];for(let i=0;i<520;i++){const a=R(6.283),y=R(.06,1),q=Math.sqrt(1-y*y);p.push(Math.cos(a)*q*1100,y*1100,Math.sin(a)*q*1100);}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(p,3));W.add(new T3.Points(g,mat(new T3.PointsMaterial({color:0xe8edff,size:2.2,sizeAttenuation:false,fog:false,depthWrite:false}))));}
 // ── 땅: 길 높이를 따라가고, 바깥으로 갈수록 언덕, 끝은 바다. 다리 아래는 낮은 길에 맞춘다
 const ground=(x,z)=>{let bd=1e9,wy=0,ws=0,lo=1e9;for(let i=0;i<N;i+=2){const p=PT[i],q=(p.x-x)**2+(p.z-z)**2;if(q<bd)bd=q;if(MAP.bridge){if(q<9000)lo=Math.min(lo,p.y+Math.max(0,Math.sqrt(q)-E1-6)*.6);}const w=1/(q*q+40);wy+=p.y*w;ws+=w;}const d=Math.sqrt(bd),y=Math.min(wy/ws,lo),t=clamp((d-HW-8)/55,0,1),f=t*t*(3-2*t);
  const hill=(Math.sin(x*.021+1)*Math.cos(z*.025)+Math.sin(x*.011-z*.017))*6+7,ed=clamp((Math.hypot((x-cx)/rx,(z-cz)/rz)-.86)/.2,0,1),far=clamp((d-22)/40,0,1);
  let h=(y-.9)+(hill-2)*f;h=h+(-11-h)*ed*far;return{h,d};};
 {const S=Math.max(rx,rz)*2.36,n=Math.round(S/7.2),g=new T3.PlaneGeometry(S,S,n,n);g.rotateX(-Math.PI/2);const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i)+cx,z=p.getZ(i)+cz,r=ground(x,z);p.setXYZ(i,x,r.h,z);const k=r.h<-2.2?COL(th.beach):COL(th.g[(i*7)%3]).lerp(COL(th.high),clamp((r.h-6)/18,0,.7));c.push(k.r,k.g,k.b);}
  g.setAttribute('color',new T3.Float32BufferAttribute(c,3));const q=g.toNonIndexed();q.computeVertexNormals();W.add(new T3.Mesh(q,MAT));}
 // ── 길: 아스팔트, 연석, 갓길, 빙판, 다리
 const gap=PT.map(p=>MAP.bridge?p.y-ground(p.x,p.z).h:0),onBr=i=>gap[(i+N)%N]>2.6;
 {const k=new Kit(),hi=th.night?new Kit():k,br=new Kit(),at=(i,d,dy=0)=>{const p=PT[(i+N)%N];return[p.x-p.tz*d,p.y+dy,p.z+p.tx*d];},st=th.curb,nc=st.length;
  for(let i=0;i<N;i++){const F=(K,a,b,c,y=0,y2=y)=>K.quad(at(i,a,y),at(i,b,y2),at(i+1,a,y),at(i+1,b,y2),c),b=onBr(i)||onBr(i+1);
   F(k,-HW,HW,PT[i].ice?(i%3?0xbfe4f4:0xd6f1fb):th.road[i%2]);if(PT[i].ice)for(const q of[-.55,.1,.6])if((i+q*10|0)%3)F(k,HW*q,HW*q+.3,0xffffff,.03);if(i%6<3)F(hi,-.17,.17,th.dash,.03);
   F(hi,-HW-1.1,-HW,st[i%nc],.05,.03);F(hi,HW,HW+1.1,st[i%nc],.03,.05);
   const vc=b?0x8a6a52:th.verge[i%4<2?0:1];F(k,-EG,-HW-1.1,vc);F(k,HW+1.1,EG,vc);
   if(b){const c=0x5a4038;br.quad(at(i,EG,-1.4),at(i,-EG,-1.4),at(i+1,EG,-1.4),at(i+1,-EG,-1.4),c);for(const s of[-1,1])br.quad(at(i,EG*s,0),at(i,EG*s,-1.4),at(i+1,EG*s,0),at(i+1,EG*s,-1.4),i%4<2?0xb23a2c:0x9a3026);}
   else{F(k,-ES,-EG,th.skirt,-2.4,0);F(k,EG,ES,th.skirt,0,-2.4);}}
  // 다리 기둥: 아래 길을 피해서
  for(let i=0;i<N;i+=7)if(gap[i]>3.5)for(const s of[-1,1]){const p=at(i,(HW-.6)*s),gh=ground(p[0],p[2]).h;if(PT.some((o,j)=>{const g=Math.min(Math.abs(i-j),N-Math.abs(i-j));return g>30&&Math.hypot(o.x-p[0],o.z-p[2])<E1+3.4;}))continue;const h=p[1]-1.2-gh+1;br.add(cyl(.6,.75,h,10),0xa8352a,p[0],gh-1+h/2,p[2]).add(box(1.9,.5,1.9),0x2f9a68,p[0],p[1]-1.6,p[2]);}
  for(let a=0;a<2;a++)for(let j=0;j<14;j++){const w=HW*2/14,x=-HW+j*w,s=TRACK.L*.9999-.6+a*1.2,A=TRACK.at(s,x),B=TRACK.at(s,x+w),C=TRACK.at(s+1.2,x),D=TRACK.at(s+1.2,x+w),y=.04;hi.quad([A.x,A.y+y,A.z],[B.x,B.y+y,B.z],[C.x,C.y+y,C.z],[D.x,D.y+y,D.z],(a+j)%2?0xffffff:0x2a1a35);}
  W.add(k.mesh());if(hi!==k)W.add(hi.mesh(GLOW));if(br.p.length)W.add(br.mesh(RM));}
 // ── 가속 발판
 {const t=tex(128,128,(c)=>{c.fillStyle='#12306e';c.fillRect(0,0,128,128);c.strokeStyle='#7fe6ff';c.lineWidth=6;c.strokeRect(4,4,120,120);for(let i=0;i<3;i++){c.fillStyle=['#2f9bff','#58d3ff','#d8f8ff'][i];const y=104-i*36;c.beginPath();c.moveTo(16,y);c.lineTo(64,y-32);c.lineTo(112,y);c.lineTo(112,y+14);c.lineTo(64,y-14);c.lineTo(16,y+14);c.fill();}}),m=mat(new T3.MeshBasicMaterial({map:t,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));own.push(t);
  for(const[f,d]of MAP.pads||[]){const p=TRACK.at(f*TRACK.L,d),g=new T3.PlaneGeometry(4.6,6);g.rotateX(-Math.PI/2);g.rotateY(Math.PI);const q=new T3.Mesh(g,m);q.position.set(p.x,p.y+.07,p.z);q.rotation.set(-Math.atan(p.sl),p.a,0,'YXZ');W.add(q);}}
 // ── 용암 웅덩이
 if(MAP.haz){const k=new Kit();for(const[f,d]of MAP.haz){const p=TRACK.at(f*TRACK.L,d);for(const[r,c,y]of[[2.15,0x2a1a20,.05],[1.85,0xff4a12,.075],[1.15,0xffa51f,.1],[.5,0xffe27a,.12]]){const g=new T3.CircleGeometry(r,11);g.rotateX(-Math.PI/2);k.add(g,c,p.x+(r<1?.2:0),p.y+y,p.z,{ry:r*3,sx:1.1});}}W.add(k.mesh(GLOW));}
 // ── 돌담
 {const s=new Kit().add(box(.7,1.1,2.62),th.wall[0],0,.45,0).add(box(1.15,.22,2.62),th.wall[1],0,1.08,0).add(box(.5,.2,2.62),th.wall[2],0,1.26,0).geo(),l=[];for(let i=0;i<N;i++)for(const q of[-1,1]){const p=PT[i];l.push({x:p.x-p.tz*q*EW,y:p.y-.1,z:p.z+p.tx*q*EW,r:p.a,sz:Math.max(.2,1+q*p.k*EW)+.06});}inst(s,l);}
 // ── 소품 모양
 const roof=(w,h,d)=>{const g=[],M=24,rg=6,pt=(i,j)=>{const t=i/rg,a=(j%M)/M*8,e=Math.floor(a/2),f=a%2-1,[x,z]=[[f,1],[1,-f],[-f,-1],[-1,f]][e],c=Math.abs(f)**3;return[x*(w/2)*(t*.55+.45),h*(1-t)**1.6+c*t*t*h*.22,z*(d/2)*t];};
  for(let i=0;i<rg;i++)for(let j=0;j<M;j++){const a=pt(i,j),b=pt(i,j+1),c=pt(i+1,j),e=pt(i+1,j+1);g.push(...a,...c,...b,...b,...c,...e);}const q=new T3.BufferGeometry();q.setAttribute('position',new T3.Float32BufferAttribute(g,3));q.computeVertexNormals();return q;};
 const ico=(r,d=1)=>new T3.IcosahedronGeometry(r,d), houses=[], side=(f,o)=>{const q=f>0?1:-1,p=TRACK.at(Math.abs(f)*TRACK.L,q*(HW+o)),g=ground(p.x,p.z);return{p,g,q};};
 const place=(fs,o1,o2,need,s0,s1)=>{const l=[];fs.forEach((f,i)=>{for(const o of[o1,o2]){const{p,g,q}=side(i%2?f:-f,o-R(3));if(g.d>HW+need&&g.h>-1&&!houses.some(h=>(h.x-p.x)**2+(h.z-p.z)**2<150)){const e={x:p.x,y:g.h+.3,z:p.z,r:p.a+(q>0?Math.PI/2:-Math.PI/2)+R(-.15,.15),s:R(s0,s1)};l.push(e);houses.push(e);}}});return l;};
 const spots=[.045,.06,.075,.2,.215,.33,.345,.36,.47,.485,.6,.615,.63,.77,.785,.86,.95];
 if(MAP.id!=='volcano'){const lit=th.night,k=new Kit().add(box(11,1,7.4),0xb9a48f,0,.2,0).add(box(9.4,3.4,5.6),lit?0x8a86a8:0xfff1dc,0,2.3,0),w=lit?new Kit():k;for(const x of[-4.7,-1.6,1.6,4.7])for(const z of[-2.8,2.8])k.add(box(.42,3.5,.42),0x7a4128,x,2.4,z);
  for(const x of[-3.15,0,3.15]){w.add(box(2,2.2,.1),0xffd98a,x,2,2.85);for(const y of[1.3,2,2.7])w.add(box(2,.1,.14),0x7a4128,x,y,2.88);for(const q of[-.5,0,.5])w.add(box(.1,2.2,.14),0x7a4128,x+q,2,2.88);}
  k.add(roof(13.6,2.9,9.4),th.roof,0,4,0,{flat:1}).add(box(6.4,.5,.6),lit?0x1f2348:0x2f2a3e,0,6.95,0);const l=place(spots,25,41,15,.95,1.2);inst(k.geo(),l,RM);if(lit)inst(w.geo(),l,GLOW);}
 if(MAP.id==='snow'){const k=new Kit().add(ball(1.1,14),0xffffff,0,.8,0).add(ball(.78,14),0xffffff,0,2.2,0).add(new T3.ConeGeometry(.1,.55,8),0xff8a2a,0,2.2,.95,{rx:Math.PI/2}).add(new T3.TorusGeometry(.62,.16,8,16),0xd8382f,0,1.62,0,{rx:Math.PI/2}).add(cyl(.5,.55,.6,14),0x2f6fc4,0,2.98,0).add(ball(.16,8),0xffffff,0,3.35,0);for(const s of[-1,1])k.add(ball(.1,8),0x2a1a35,s*.26,2.4,.7).add(cyl(.05,.06,1.1,5),0x6b4434,s*1.3,1.5,0,{rz:s*-1});inst(k.geo(),place([.02,.1,.16,.24,.29,.39,.42,.53,.57,.66,.69,.74,.81,.9,.98],12.6,17,10.4,.9,1.3).map(o=>({...o,y:o.y-.5})));}
 if(MAP.id==='bamboo'){const k=new Kit();for(let i=0;i<4;i++){const w=3-i*.6;k.add(box(w*.62,1,w*.62),0x9aa0c4,0,.9+i*1.5,0).add(box(w,.3,w),0x7f86b0,0,1.55+i*1.5,0);}k.add(box(3.4,.5,3.4),0x7f86b0,0,.2,0).add(ball(.35,8),0xffe08a,0,7.1,0);inst(k.geo(),place([.02,.13,.17,.25,.29,.4,.44,.53,.57,.66,.7,.8,.9],14,19,11,.8,1.1));}
 // ── 나무
 {const kinds={hanok:()=>{const A=new Kit().add(cyl(.35,.55,3.4,7),0x6b4434,0,1.5,0),B=new Kit().add(cyl(.3,.6,5,7),0x7a4a36,0,2.3,0,{rz:.08});
   A.add(ico(2.6),0xe07a2c,0,4.6,0,{sy:.85}).add(ico(1.8),0xefa03c,1.6,4,.8).add(ico(1.7),0xc95a28,-1.5,4.1,-.7);for(let i=0;i<9;i++){const a=i*2.4;A.add(ico(.26,0),0xd8382f,Math.cos(a)*2.45,4.2+Math.sin(i*1.7)*1.3,Math.sin(a)*2.45);}
   for(const[x,y,z,r]of[[0,5.6,0,2.3],[1.7,4.4,.3,1.6],[-1.5,4.8,-.4,1.7]])B.add(ico(r),0x3f7a56,x,y,z,{sy:.42}).add(ico(r*.75),0x569465,x,y+.45,z,{sy:.4});return[A,B,330,1.5];},
  snow:()=>{const A=new Kit().add(cyl(.3,.45,2,7),0x6b4a3c,0,.8,0),B=new Kit().add(cyl(.22,.4,3.6,6),0x7a5a4a,0,1.6,0);for(let i=0;i<4;i++){const r=2.7-i*.6,y=2.4+i*1.45;A.add(new T3.ConeGeometry(r,2.3,9),0x2f6a5c,0,y,0,{flat:1}).add(new T3.ConeGeometry(r*.8,1.5,9),0xf6fbff,0,y+.52,0,{flat:1});}B.add(ico(2),0xffffff,0,4.4,0,{sy:.8}).add(ico(1.4),0xe6f0f8,1.3,3.8,.6).add(ico(1.3),0xeef6fc,-1.2,4,-.5);return[A,B,380,1.4];},
  bamboo:()=>{const A=new Kit(),B=new Kit().add(cyl(.3,.6,5,7),0x4a3a56,0,2.3,0,{rz:.08});for(let i=0;i<6;i++){const a=i*1.05,x=Math.cos(a)*(.5+i*.16),z=Math.sin(a)*(.5+i*.16),h=8+((i*37)%5);A.add(cyl(.12,.17,h,6),i%2?0x6fae5a:0x5a9a55,x,h/2-.5,z,{rz:x*.05,rx:-z*.05});for(let j=0;j<3;j++)A.add(ico(.95-j*.12,0),j%2?0x4f9a5c:0x3f8a58,x*1.5+Math.cos(j*2+i)*.7,h-.6-j*1.5,z*1.5+Math.sin(j*2+i)*.7,{sy:.42,ry:i});}
   for(const[x,y,z,r]of[[0,5.6,0,2.3],[1.7,4.4,.3,1.6],[-1.5,4.8,-.4,1.7]])B.add(ico(r),0x2f6a5e,x,y,z,{sy:.42});return[A,B,430,1.35,.78];},
  volcano:()=>{const A=new Kit(),B=new Kit().add(cyl(.22,.5,4.6,6),0x2a1c22,0,2,0,{rz:.06});for(let i=0;i<7;i++){const a=i*TAU3/6,q=i?1.05:0,h=2+((i*53)%7)*.62;A.add(cyl(.6,.6,h,6),i%2?0x6a5662:0x5a4854,Math.cos(a)*q,h/2-.4,Math.sin(a)*q,{flat:1});}
   for(let i=0;i<5;i++){const a=i*2.3;B.add(cyl(.05,.16,2.2,5),0x2a1c22,Math.cos(a)*.75,3+i*.42,Math.sin(a)*.75,{rz:-Math.cos(a)*.95,rx:Math.sin(a)*.95});}return[A,B,300,1.7];}};
  const TAU3=Math.PI*2,[A,B,n,big,mix=.55]=kinds[MAP.id](),a=[],b=[];let t=0;while(a.length+b.length<n&&t++<6000){const x=cx+R(-rx,rx),z=cz+R(-rz,rz),g=ground(x,z);if(g.d<HW+(MAP.sh>4?12:9.5)||g.h<-1.6||houses.some(h=>(h.x-x)**2+(h.z-z)**2<110))continue;(R()<mix?a:b).push({x,y:g.h-.2,z,r:R(6.28),s:R(.8,big)});}inst(A.geo(),a);inst(B.geo(),b);}
 // ── 길가 등불
 {const l=[],l2=[];for(let i=0;i<N;i+=11)for(const q of[-1,1]){const p=PT[i];if(Math.abs(p.k)>.045&&q*p.k<0)continue;l.push({x:p.x-p.tz*q*(EW+.7),y:p.y-.2,z:p.z+p.tx*q*(EW+.7),r:p.a+(q>0?Math.PI:0)});}
  if(MAP.id==='volcano'){inst(new Kit().add(cyl(.16,.2,3,6),0x3a2a30,0,1.4,0).add(cyl(.55,.3,.5,8),0x2a1c22,0,3,0).geo(),l);inst(new Kit().add(new T3.ConeGeometry(.42,1.3,7),0xff6a1c,0,3.8,0).add(new T3.ConeGeometry(.24,.85,7),0xffe27a,0,3.65,.12).geo(),l,GLOW);}
  else{const pole=new Kit().add(cyl(.1,.13,4.4,6),0x5a3424,0,2.2,0).add(box(1.5,.12,.12),0x5a3424,-.6,4.3,0),b=th.night?new Kit():pole;b.add(cyl(.42,.42,.62,10),th.night?0xff6a4a:0xd8382f,-1.2,3.75,0).add(cyl(.42,.42,.5,10),th.night?0x5aa0ff:0x2f62b8,-1.2,3.2,0).add(cyl(.46,.46,.08,10),0xffc53a,-1.2,4.08,0).add(cyl(.46,.46,.08,10),0xffc53a,-1.2,2.92,0).add(cyl(.05,.05,.6,5),0xffc53a,-1.2,2.6,0);
   inst(pole.geo(),l,th.night?MAT:mat(new T3.MeshLambertMaterial({vertexColors:true,emissive:0x3a1a10})));if(th.night)inst(b.geo(),l,GLOW);}}
 // ── 급커브 화살표
 {const l=[],r=[],lim=MAP.star>2?.04:.024,ev=MAP.star>2?3:5;for(let i=0;i<N;i++){const k=PT[i].k;if(Math.abs(k)>lim&&i%ev===0){const q=k>0?1:-1,p=PT[i];(q>0?l:r).push({x:p.x-p.tz*q*(EW+1.4),y:p.y+2.3,z:p.z+p.tx*q*(EW+1.4),r:p.a+Math.PI+q*.5});}}
  for(const[a,f]of[[l,1],[r,-1]])if(a.length){const t=tex(256,144,(c,w,h)=>{c.fillStyle=th.night?'#ffd04a':'#fff4e0';c.fillRect(0,0,w,h);c.fillStyle=th.night?'#2a1a35':'#d8382f';c.translate(w/2,0);c.scale(-f*-1*-1,1);for(const x of[-88,-8]){c.beginPath();c.moveTo(x+70,18);c.lineTo(x+100,18);c.lineTo(x+40,72);c.lineTo(x+100,126);c.lineTo(x+70,126);c.lineTo(x+8,72);c.fill();}});own.push(t);inst(new T3.PlaneGeometry(3.4,1.9),a,mat(new T3.MeshBasicMaterial({side:T3.DoubleSide,map:t})));}}
 // ── 출발문
 let sign;{const g=new T3.Group(),k=new Kit(),p=TRACK.at(2),X=EG+.6,w=X*2+2.6;for(const x of[-X,X])k.add(cyl(.85,.95,9,14),0xc0352c,x,4.5,0).add(cyl(1.25,1.4,1,14),0xb9a48f,x,.4,0).add(box(2,.6,1.8),0x2f9a68,x,8.6,0);
  k.add(box(w,1.1,1.5),0x2f9a68,0,9.1,0).add(box(w+.4,.35,1.8),0xffc53a,0,9.8,0).add(roof(w+3,3.4,8),th.roof,0,9.9,0,{flat:1}).add(box(w*.54,.6,.8),0x2f2a3e,0,13.3,0);g.add(k.mesh(RM));
  const draw=()=>tex(1024,192,(c,w,h)=>{c.fillStyle='#2a1a35';c.fillRect(0,0,w,h);c.strokeStyle='#ffc53a';c.lineWidth=12;c.strokeRect(10,10,w-20,h-20);c.fillStyle='#fff4e0';c.font='112px '+DISP;c.textAlign='center';c.textBaseline='middle';c.fillText(MAP.n,w/2,h/2+6);}),m=mat(new T3.MeshBasicMaterial({map:draw()}));
  const s=new T3.Mesh(new T3.PlaneGeometry(12.4,2.3),m);s.position.set(0,7.4,-.8);s.rotation.y=Math.PI;const s2=s.clone();s2.rotation.y=0;s2.position.z=.8;g.add(s,s2);g.position.set(p.x,p.y,p.z);g.rotation.y=p.a;W.add(g);own.push(m.map);sign=()=>{m.map.dispose();m.map=draw();own.push(m.map);m.needsUpdate=true;};}
 // ── 눈, 반딧불, 불티
 let wx=null;if(th.weather){const kind=th.weather,n=kind==='snow'?520:kind==='fire'?150:260,p=new Float32Array(n*3),v=[];for(let i=0;i<n;i++){p[i*3]=R(-45,45);p[i*3+1]=R(-4,26);p[i*3+2]=R(-45,45);v.push([R(-1,1),R(.6,1.4),R(-1,1),R(6.28)]);}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(p,3));const t=tex(32,32,c=>{const q=c.createRadialGradient(16,16,1,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(.5,'rgba(255,255,255,.85)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,32,32);});own.push(t);
  const P=new T3.Points(g,mat(new T3.PointsMaterial({map:t,color:{snow:0xffffff,fire:0xd8ff8a,ember:0xff9a3a}[kind],size:{snow:.34,fire:.42,ember:.3}[kind],transparent:true,depthWrite:false,fog:false})));P.frustumCulled=false;W.add(P);
  wx=(dt,clk,c)=>{const m=(a,b,s)=>{let d=a-b;return d>s?a-2*s:d<-s?a+2*s:a;};for(let i=0;i<n;i++){const q=v[i],j=i*3;p[j]+=(q[0]*(kind==='snow'?1.6:1)+Math.sin(clk+q[3]))*dt;p[j+2]+=(q[2]*1.2+Math.cos(clk*.8+q[3]))*dt;p[j+1]+=(kind==='snow'?-3.4*q[1]:kind==='ember'?2.6*q[1]:Math.sin(clk*1.4+q[3])*.8)*dt;p[j]=m(p[j],c.x,45);p[j+2]=m(p[j+2],c.z,45);p[j+1]=m(p[j+1],c.y+7,14);}g.attributes.position.needsUpdate=true;};}
 return{sign,ground,tick:(dt,clk,c)=>wx&&dt&&wx(dt,clk,c),dispose(){scene.remove(W);W.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();});own.forEach(o=>o?.dispose?.());}};
}
