// 화면: 3D 장면, 조작, 소리, 안내판
{
const $=i=>document.getElementById(i), T3=THREE, V=(x,y,z)=>new T3.Vector3(x,y,z), COL=c=>new T3.Color(c);
const gl=new T3.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
const scene=new T3.Scene(), cam=new T3.PerspectiveCamera(62,1,.3,1600);
const L={hemi:new T3.HemisphereLight(0xffffff,0x888888,1.9),sun:new T3.DirectionalLight(0xffffff,2.5),fill:new T3.DirectionalLight(0xffffff,1.15)};L.sun.position.set(-160,130,110);L.fill.position.set(150,50,-70);scene.add(L.hemi,L.sun,L.fill);

// ── 도형을 색과 함께 한 덩어리로 모으는 도구 (그리기 횟수를 줄여 휴대폰에서도 가볍게)
class Kit{constructor(){this.p=[];this.n=[];this.c=[];}
 add(g,c,x=0,y=0,z=0,o={}){g=g.index?g.toNonIndexed():g.clone();const m=new T3.Matrix4().compose(V(x,y,z),new T3.Quaternion().setFromEuler(new T3.Euler(o.rx||0,o.ry||0,o.rz||0)),V(o.sx||1,o.sy||1,o.sz||1));g.applyMatrix4(m);if(o.flat)g.computeVertexNormals();
  const P=g.attributes.position.array,N=g.attributes.normal.array,k=COL(c);for(let i=0;i<P.length;i++){this.p.push(P[i]);this.n.push(N[i]);}for(let i=0;i<P.length/3;i++)this.c.push(k.r,k.g,k.b);return this;}
 quad(a,b,c,d,col,up=true){const k=COL(col);for(const v of[a,b,c,b,d,c]){this.p.push(...v);this.n.push(0,1,0);this.c.push(k.r,k.g,k.b);}}
 geo(){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T3.Float32BufferAttribute(this.c,3));return g;}
 mesh(m=MAT){return new T3.Mesh(this.geo(),m);}}
const MAT=new T3.MeshLambertMaterial({vertexColors:true}),GHOST=new T3.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.22}), box=(w,h,d)=>new T3.BoxGeometry(w,h,d), cyl=(a,b,h,n=12)=>new T3.CylinderGeometry(a,b,h,n), ball=(r,n=16)=>new T3.SphereGeometry(r,n,Math.ceil(n*.7));
const rbox=(w,h,d,r=.12)=>{const s=new T3.Shape(),a=w/2-r,b=d/2-r,q=Math.min(r*2.2,a,b);s.moveTo(-a+q,-b);s.lineTo(a-q,-b);s.quadraticCurveTo(a,-b,a,-b+q);s.lineTo(a,b-q);s.quadraticCurveTo(a,b,a-q,b);s.lineTo(-a+q,b);s.quadraticCurveTo(-a,b,-a,b-q);s.lineTo(-a,-b+q);s.quadraticCurveTo(-a,-b,-a+q,-b);const g=new T3.ExtrudeGeometry(s,{depth:h-2*r,bevelThickness:r,bevelSize:r,bevelSegments:1,curveSegments:3});g.rotateX(-Math.PI/2);g.translate(0,-(h-2*r)/2,0);return g;};
const RM=new T3.MeshLambertMaterial({vertexColors:true,side:T3.DoubleSide}),GLOW=new T3.MeshBasicMaterial({vertexColors:true});
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;return t;};
const DISP='"Black Han Sans","Noto Sans KR",sans-serif';
let world=null;const build=()=>{world?.dispose();world=makeWorld({T3,V,COL,Kit,MAT,RM,GLOW,box,cyl,ball,rbox,tex,DISP},scene,L);};

// ── 카트와 동물 친구들
const TAU=Math.PI*2;
const cone=(a,h,n=14)=>new T3.ConeGeometry(a,h,n), caps=(a,l)=>new T3.CapsuleGeometry(a,l,4,10), HY=.86;   // HY: 머리 중심 높이
// b 털색, m 주둥이·배, i 귀 안쪽, s 목도리
const PET=[{b:0xf79a35,m:0xfff3e0,i:0xffc9a0,s:0x23509e},{b:0xfff6ee,m:0xffffff,i:0xffa9bd,s:0xd8382f},{b:0x94654a,m:0xf3dcc0,i:0x6d4634,s:0xffc53a},{b:0xe9ab5b,m:0xfff3df,i:0xf6cfa0,s:0xd8382f},
 {b:0x98a3ba,m:0xffffff,i:0xffb3c0,s:0xd8382f},{b:0xc4572c,m:0xfff1e0,i:0xfff1e0,s:0x1f9d6b},{b:0x2b2833,m:0xffffff,i:0x2b2833,s:0xf07ba5},{b:0x86583c,m:0xffe3c2,i:0xffc4a6,s:0x35b8c9}];
function driver(c){const k=new Kit(),p=PET[c],K=0x2a1a35,H=(g,col,x,y,z,o)=>k.add(g,col,x,HY+y,z,o);
 // 몸, 배, 팔, 목도리
 k.add(ball(.46,16),p.b,0,.02,-.05,{sy:1.02}).add(ball(.36,14),p.m,0,-.02,.13,{sy:.98});
 for(const s of[-1,1])k.add(caps(.115,.5),p.b,s*.38,-.1,.4,{rx:-1.05,rz:s*-.12}).add(ball(.145,10),[2,5].includes(c)?p.i===0xfff1e0?0x4a2a22:p.i:c===6?p.b:p.m,s*.33,-.28,.72);
 k.add(new T3.TorusGeometry(.33,.11,8,20),p.s,0,.32,0,{rx:Math.PI/2}).add(ball(.12,10),p.s,.16,.3,-.42).add(box(.19,.4,.06),p.s,.27,.1,-.56,{rz:.3,rx:.12}).add(box(.19,.32,.06),p.s,.08,.12,-.57,{rz:-.16,rx:.12});
 // 머리: 크고 동그랗게
 H(ball(.74,24),p.b,0,0,0,{sx:1.1,sy:.97});
 const ear=(x,y,rz,g,g2,z=-.02)=>{for(const s of[-1,1]){H(g,p.b,s*x,y,z,{rz:s*-rz});if(g2)H(g2,p.i,s*x*.98,y-.02,z+.1,{rz:s*-rz});}};
 let ey=.04,ex=.29,ez=.655,my=-.2,mz=.62;
 if(c===0){ear(.52,.58,0,ball(.23,12),ball(.15,10),0);
  for(const[x,y,w]of[[0,.5,.34],[0,.38,.24]])H(caps(.035,w),K,x,y,y>.45?.56:.65,{rz:Math.PI/2,rx:0});H(caps(.035,.2),K,0,.46,.6,{rx:-.6});
  for(const s of[-1,1])for(const[y,z]of[[-.02,.12],[-.2,.1]])H(caps(.035,.22),K,s*.79,y,z,{rx:Math.PI/2,sx:.7});
  for(const[y,z,w]of[[.35,-.61,.5],[.12,-.73,.62],[-.12,-.73,.5]])H(caps(.045,w),K,0,y,z,{rz:Math.PI/2});
  H(cyl(.6,.6,.035,26),K,0,.7,-.05,{rx:-.1}).add(cyl(.25,.3,.42,20),K,0,HY+.9,-.07,{rx:-.1}).add(cyl(.305,.305,.07,20),0xd8382f,0,HY+.75,-.06,{rx:-.1});}   // 갓
 if(c===1){for(const s of[-1,1]){H(caps(.16,.62),p.b,s*.27,1.02,-.05,{rz:s*-.16});H(caps(.085,.5),p.i,s*.275,1.02,.07,{rz:s*-.16});}
  for(let i=0;i<5;i++)H(ball(.09,8),0xf07ba5,.5+Math.cos(i*TAU/5)*.12,.5+Math.sin(i*TAU/5)*.12,.36);H(ball(.075,8),0xffd84a,.51,.5,.43);k.add(ball(.2,10),0xffffff,0,-.05,-.55);}
 if(c===2){ear(.62,.44,0,ball(.15,10),ball(.09,8));H(ball(.5,18),p.m,0,-.24,.32,{sx:1.12,sy:.72});my=-.17;mz=.77;}
 if(c===3){ear(.5,.6,.32,cone(.27,.5),cone(.17,.34));for(const s of[-1,1]){H(ball(.3,14),p.m,s*.36,-.24,.42);H(ball(.065,8),p.m,s*.27,.31,.64,{sz:.6});}k.add(ball(.24,12),p.b,.12,.5,-.62).add(ball(.13,10),p.m,.12,.62,-.7);}
 if(c===4){ear(.46,.62,.3,cone(.3,.56),cone(.19,.38));for(const s of[-1,1])for(const y of[-.12,-.24])H(caps(.014,.34),0xffffff,s*.74,y,.46,{rz:Math.PI/2+s*(y>-.2?-.12:.12),ry:s*.5});
  for(const x of[-.16,0,.16])H(caps(.035,.16),0x6f7b95,x,.53,.5,{rx:-.75});for(const[y,z]of[[.3,-.63],[.08,-.735]])H(caps(.04,.4),0x6f7b95,0,y,z,{rz:Math.PI/2});k.add(ball(.09,10),0xffc53a,0,.2,.42);}
 if(c===5){ear(.55,.5,.4,cone(.27,.42),cone(.2,.32));for(const s of[-1,1]){H(ball(.24,12),p.m,s*.45,-.2,.44);H(ball(.13,10),p.m,s*.31,.32,.6,{sx:1.3,sy:.7,sz:.6});}
  for(let i=0;i<5;i++)k.add(ball(.2-.012*i,10),i%2?0xf0b27a:p.b,.42+i*.05,.02+i*.21,-.66-Math.sin(i*.7)*.12);}
 if(c===6){for(const s of[-1,1])H(ball(.2,14),0xffffff,s*.29,.05,.59,{sy:1.2,sz:.5});H(ball(.52,18),0xffffff,0,-.27,.27,{sx:1.16,sy:.66});H(cone(.12,.34,12),0x5b5568,0,-.17,.88,{rx:Math.PI/2+.12,sx:1.2});for(const[x,z]of[[-.09,.18],[0,.26],[.09,.18]])H(caps(.05,z),p.b,x,.8,-.05,{rz:-x*3});
  for(const s of[-1,1])k.add(ball(.24,12),0x2aa39a,s*.44,.02,-.2,{sx:.5,sy:1.25,rz:s*.25});k.add(caps(.1,.6),p.b,0,.12,-.72,{rx:.5});ez=.7;}
 if(c===7){const n=78;for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,q=Math.sqrt(1-y*y),a=i*2.39996,x=Math.cos(a)*q,z=Math.sin(a)*q;if(z>.34&&y<.72||y<-.62)continue;const d=V(x*1.1,y*.97,z).multiplyScalar(.8),e=new T3.Euler().setFromQuaternion(new T3.Quaternion().setFromUnitVectors(V(0,1,0),V(x,y+.12,z-.25).normalize()));H(cone(.13,.36,6),i%3?0x6b4330:0xb98560,d.x,d.y,d.z,{rx:e.x,ry:e.y,rz:e.z});}
  H(ball(.62,18),p.m,0,-.06,.2,{sx:1.08,sy:.9});ear(.52,.36,0,ball(.16,10),ball(.1,8),.4);ez=.71;mz=.76;}
 // 얼굴: 반짝이는 큰 눈, 볼, 코, 입
 if([0,3,4,5].includes(c))for(const s of[-1,1])H(ball(.17,12),p.m,s*.12,my-.03,mz,{sy:.8,sz:.75});
 for(const s of[-1,1]){H(ball(.15,14),K,s*ex,ey,ez,{sy:1.25,sz:.55});H(ball(.056,8),0xffffff,s*ex+.05,ey+.085,ez+.07);H(ball(.028,6),0xffffff,s*ex-.045,ey-.07,ez+.08);H(ball(.12,10),0xff9aa2,s*(ex+.2),ey-.21,ez-.09,{sy:.62,sz:.45});}
 if(c!==6){H(ball(.075,10),c===1||c===4?0xff8fa3:K,0,my+.075,mz+.13,{sy:.75});for(const s of[-1,1])H(new T3.TorusGeometry(.055,.018,6,10,Math.PI),K,s*.055,my-.03,mz+.125,{rz:Math.PI});}
 return k.mesh();}
// 카트 뒤에 붙는 도형 표시
const mark=c=>{if(c===7){const s=new T3.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,q=i%2?.1:.24;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}return new T3.ShapeGeometry(s);}const g=new T3.CircleGeometry(.2,[3,4,5,6,32,8,4,12][c]);if(c===0)g.rotateZ(Math.PI/2);if(c===1)g.rotateZ(Math.PI/4);if(c===2)g.rotateZ(Math.PI/10);return g;};
function kart(c){const g=new T3.Group(),b=new T3.Group(),k=new Kit(),m=CH[c].c,d=COL(m).multiplyScalar(.55).getHex(),lt=0xfff4e0;
 k.add(rbox(1.35,.34,2.7,.1),m,0,.45,0).add(rbox(.95,.36,1,.12),m,0,.68,1.02).add(rbox(.36,.4,1.35,.1),lt,-.82,.52,-.05).add(rbox(.36,.4,1.35,.1),lt,.82,.52,-.05)
  .add(rbox(1.95,.16,.46,.05),d,0,.38,1.52).add(rbox(1.05,.62,.28,.1),0x2a1a35,0,.9,-.72).add(rbox(1.1,.4,.7,.1),d,0,.72,-1.12)
  .add(box(.1,.6,.1),0x2a1a35,-.55,1.15,-1.3).add(box(.1,.6,.1),0x2a1a35,.55,1.15,-1.3).add(rbox(1.85,.12,.55,.04),m,0,1.48,-1.34).add(box(.09,.42,.62),lt,-.92,1.46,-1.34).add(box(.09,.42,.62),lt,.92,1.46,-1.34)
  .add(cyl(.11,.13,.5,10),0xb9b0bd,-.32,.7,-1.6,{rx:Math.PI/2}).add(cyl(.11,.13,.5,10),0xb9b0bd,.32,.7,-1.6,{rx:Math.PI/2})
  .add(new T3.TorusGeometry(.27,.05,8,16),0x2a1a35,0,1.02,.62,{rx:-.9}).add(cyl(.04,.04,.4,6),0x2a1a35,0,.88,.75,{rx:.9})
  .add(cyl(.3,.3,.06,22),lt,0,1.02,-1.48,{rx:Math.PI/2}).add(mark(c),d,0,1.02,-1.52,{ry:Math.PI})
  .add(ball(.13,10),0xffe9a8,-.36,.72,1.52).add(ball(.13,10),0xffe9a8,.36,.72,1.52);
 b.add(k.mesh());const dr=driver(c);dr.position.set(0,1.42,-.12);b.add(dr);
 const wg=new Kit().add(cyl(.4,.4,.36,16),0x2f2838,0,0,0,{rz:Math.PI/2}).add(cyl(.2,.2,.39,10),0xffc53a,0,0,0,{rz:Math.PI/2}).add(box(.4,.1,.3),0xfff4e0,0,0,0).geo(),ws=[];
 for(const[x,z,f]of[[-.98,1.02,1],[.98,1.02,1],[-1,-1,0],[1,-1,0]]){const h=new T3.Group(),w=new T3.Mesh(wg,MAT);h.position.set(x,.4,z);h.add(w);g.add(h);ws.push({h,w,f});}
 const sh=new T3.Mesh(SHG,SHM);sh.position.y=.06;sh.rotation.x=-Math.PI/2;g.add(sh);
 const fl=new T3.Group();for(const x of[-.32,.32]){const a=new T3.Mesh(FG,FM1);a.position.set(x,.7,-2.2);a.rotation.x=-Math.PI/2;const e=new T3.Mesh(FG,FM2);e.scale.set(.5,.6,.5);e.position.set(x,.7,-2.05);e.rotation.x=-Math.PI/2;fl.add(a,e);}fl.visible=false;b.add(fl);
 const fi=new T3.Group();for(const x of[-.32,.32]){const a=new T3.Mesh(FG,FM3);a.scale.set(1.25,.95,1.25);a.position.set(x,.7,-2.05);a.rotation.x=-Math.PI/2;const e=new T3.Mesh(FG,FM4);e.scale.set(.6,.6,.6);e.position.set(x,.7,-1.95);e.rotation.x=-Math.PI/2;fi.add(a,e);}fi.visible=false;b.add(fi);
 const sd=new T3.Mesh(SDG,SDM);sd.position.y=1;sd.visible=false;g.add(sd);g.add(b);g.userData={b,dr,ws,fl,fi,sd,sh,vw:0,roll:0,yaw:0};return g;}
const SHG=new T3.PlaneGeometry(3,4.2),SHM=new T3.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(64,64,(c)=>{const g=c.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(42,20,50,.62)');g.addColorStop(.55,'rgba(42,20,50,.4)');g.addColorStop(1,'rgba(42,20,50,0)');c.fillStyle=g;c.fillRect(0,0,64,64);})});
const FG=new T3.ConeGeometry(.24,1.3,8),FM1=new T3.MeshBasicMaterial({color:0xff7a2a}),FM2=new T3.MeshBasicMaterial({color:0xfff0a0}),FM3=new T3.MeshBasicMaterial({color:0x2f9bff}),FM4=new T3.MeshBasicMaterial({color:0xdff6ff}),SDG=new T3.IcosahedronGeometry(2.05,2),SDM=new T3.MeshBasicMaterial({color:0x7fe0ff,transparent:true,opacity:.3,depthWrite:false});
const label=n=>{const s=new T3.Sprite(new T3.SpriteMaterial({depthTest:true,transparent:true,map:tex(256,80,(c)=>{c.fillStyle='rgba(42,26,53,.82)';c.beginPath();c.roundRect(28,8,200,62,20);c.fill();c.fillStyle='#fff';c.font='900 40px "Noto Sans KR",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,128,41);})}));s.scale.set(2.9,.9,1);s.position.y=3.3;return s;};

// ── 아이템 모형
const itemGeo={
 rocket:new Kit().add(cyl(.28,.28,1.2,12),0xfff4e0,0,0,0,{rx:Math.PI/2}).add(new T3.ConeGeometry(.28,.6,12),0xd8382f,0,0,.9,{rx:Math.PI/2}).add(box(1,.08,.4),0xd8382f,0,0,-.5).add(box(.08,1,.4),0xd8382f,0,0,-.5).geo(),
 magnet:new Kit().add(new T3.TorusGeometry(.5,.19,10,18,Math.PI),0xd8382f,0,0,.5,{rx:-Math.PI/2}).add(box(.38,.38,.5),0xd8382f,-.5,0,.72).add(box(.38,.38,.5),0xd8382f,.5,0,.72).add(box(.39,.39,.3),0xffffff,-.5,0,1.1).add(box(.39,.39,.3),0xffffff,.5,0,1.1).geo(),
 cloud:(()=>{const k=new Kit();for(const[x,y,z,q]of[[0,0,0,.95],[.85,-.1,.1,.7],[-.85,-.08,0,.72],[.3,.35,-.25,.7],[-.35,.3,.25,.66]])k.add(ball(q,14),0x5f5a80,x,y,z,{sy:.8});for(const x of[-.3,.3])k.add(ball(.14,10),0xffffff,x,.02,.86).add(ball(.08,8),0x2a1a35,x,0,.97);return k.geo();})(),
 balloon:new Kit().add(ball(.75,16),0x39a9e8).add(new T3.ConeGeometry(.2,.3,8),0x1f7fbd,0,.8,0,{rz:Math.PI}).add(ball(.16,8),0xd9f4ff,-.3,.3,.52).geo(),
 banana:(()=>{const k=new Kit();for(let i=0;i<4;i++)k.add(cyl(.05,.22,1.1,7),i%2?0xffd84a:0xf5c52e,Math.cos(i*TAU/4)*.42,.28,Math.sin(i*TAU/4)*.42,{rz:Math.cos(i*TAU/4)*1.15,rx:-Math.sin(i*TAU/4)*1.15});return k.add(cyl(.09,.16,.5,7),0x8a5a2a,0,.72,0).geo();})()};
const QT=tex(128,128,(c)=>{c.fillStyle='#ffc53a';c.fillRect(0,0,128,128);c.strokeStyle='#d8382f';c.lineWidth=13;c.strokeRect(6,6,116,116);c.fillStyle='#2a1a35';c.font='900 88px "Noto Sans KR",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?',64,68);});
const boxM=new T3.InstancedMesh(box(1.5,1.5,1.5),new T3.MeshLambertMaterial({map:QT,emissive:0x40280a}),BOX_N);boxM.frustumCulled=false;scene.add(boxM);
const boxDim=COL(0x8f8a95),boxLit=COL(0xffffff),O=new T3.Object3D();
const ring=new T3.Mesh(new T3.RingGeometry(5.8,6.9,32),new T3.MeshBasicMaterial({color:0xd8382f,transparent:true,opacity:.75,depthWrite:false}));ring.rotation.x=-Math.PI/2;
// 타이어 자국
const SN=260,skG=new T3.PlaneGeometry(.34,1);skG.rotateX(-Math.PI/2);const skid=new T3.InstancedMesh(skG,new T3.MeshBasicMaterial({color:0x1d1424,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),SN);skid.frustumCulled=false;scene.add(skid);let si=0;
const skidOff=()=>{O.scale.setScalar(0);O.updateMatrix();for(let i=0;i<SN;i++)skid.setMatrixAt(i,O.matrix);skid.instanceMatrix.needsUpdate=true;};skidOff();
const skidAt=(k,len)=>{for(const s of[-1,1]){O.position.set(k.x-Math.sin(k.h)*1+Math.cos(k.h)*s,k.y+.07,k.z-Math.cos(k.h)*1-Math.sin(k.h)*s);O.rotation.set(-Math.atan(k.sl*Math.cos(k.m-TRACK.pt[k.idx].a)),k.m,0,'YXZ');O.scale.set(1,1,len);O.updateMatrix();skid.setMatrixAt(si=(si+1)%SN,O.matrix);}O.rotation.order='XYZ';skid.instanceMatrix.needsUpdate=true;};
// 불꽃·먼지·물방울
const PN=170,parts=new T3.InstancedMesh(new T3.OctahedronGeometry(.2),new T3.MeshBasicMaterial(),PN),ps=[];parts.frustumCulled=false;scene.add(parts);for(let i=0;i<PN;i++){ps.push({l:0});parts.setColorAt(i,boxLit);}let pi=0;
const puff=(x,y,z,c,n=1,sp=2,l=.5,s=1)=>{for(;n--;){const i=pi=(pi+1)%PN,a=Math.random()*TAU;ps[i]={x,y,z,vx:Math.cos(a)*sp*Math.random(),vy:Math.random()*sp,vz:Math.sin(a)*sp*Math.random(),l,L:l,s};parts.setColorAt(i,COL(c));}parts.instanceColor.needsUpdate=true;};

// ── 상태
let race=null,mode='menu',karts=[],ents=new Map(),me=+(load('me')||0),mapI=Math.max(0,MAPS.findIndex(m=>m.id===load('mapId'))),grade=load('grade')||'2',level=+(load('level')||1),freq=clamp(+(load('freq')??2),0,4),mute=false,touch=matchMedia('(pointer:coarse)').matches,shake=0,camA=0,camY=0,msgT=0,endT=0,lastN=0;
function load(k){try{return localStorage.getItem('dohyeong_'+k);}catch{return null;}}
function save(k,v){try{localStorage.setItem('dohyeong_'+k,v);}catch{}}
const key={};

// ── 소리
let AC,eng,engG,eF;const sound=()=>{if(AC)return AC.resume();try{AC=new(window.AudioContext||window.webkitAudioContext)();eng=AC.createOscillator();eng.type='sawtooth';eF=AC.createBiquadFilter();eF.type='lowpass';eF.frequency.value=420;engG=AC.createGain();engG.gain.value=0;eng.connect(eF).connect(engG).connect(AC.destination);eng.start();}catch{AC=null;}};
const beep=(fs,d=.1,type='square',v=.05)=>{if(!AC||mute)return;fs.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+i*d;o.type=type;o.frequency.setValueAtTime(Math.abs(f),t);if(f<0)o.frequency.exponentialRampToValueAtTime(60,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d*1.3);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d*1.4);});};

// ── 아이콘(직접 그린 그림)
const IC={rocket:'<path d="M31 5c9 3 13 12 11 21l-8 9H20l-5-6c1-12 7-21 16-24z" fill="#fff" stroke="#2a1a35" stroke-width="3" transform="rotate(20 24 24)"/><circle cx="27" cy="20" r="5" fill="#39a9e8" stroke="#2a1a35" stroke-width="2.5"/><path d="M12 30l-6 11 12-4M27 38l1 7 7-9" fill="#d8382f" stroke="#2a1a35" stroke-width="2.5"/>',
 balloon:'<path d="M24 5c11 0 17 9 17 17 0 11-8 18-17 18S7 33 7 22C7 14 13 5 24 5z" fill="#39a9e8" stroke="#2a1a35" stroke-width="3"/><path d="M20 40h8l3 5H17z" fill="#1f7fbd" stroke="#2a1a35" stroke-width="2.5"/><path d="M14 19c1-5 4-8 8-8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>',
 banana:'<path d="M22 6l6 0 1 9c9 6 13 15 14 24-7 0-11-4-13-9l-2 14c-5 0-8-5-8-12l-5 8c-5 0-9-1-11-3 6-5 9-14 17-22z" fill="#ffd84a" stroke="#2a1a35" stroke-width="3" stroke-linejoin="round"/>',
 shield:'<path d="M24 4l17 6v13c0 11-7 18-17 22C14 41 7 34 7 23V10z" fill="#58d3ff" stroke="#2a1a35" stroke-width="3"/><path d="M24 10v29C17 35 13 30 13 23v-9z" fill="#fff" opacity=".6"/>',
 magnet:'<path d="M10 42V22a14 14 0 0 1 28 0v20h-9V22a5 5 0 0 0-10 0v20z" fill="#d8382f" stroke="#2a1a35" stroke-width="3" stroke-linejoin="round"/><path d="M10 33h9v9h-9zM29 33h9v9h-9z" fill="#fff" stroke="#2a1a35" stroke-width="3"/><path d="M4 14l4 3M44 14l-4 3M24 1v5" stroke="#ffb02e" stroke-width="3.5" stroke-linecap="round"/>',
 cloud:'<path d="M13 32a9 9 0 0 1-1-18 12 12 0 0 1 23-1 9.500 9.500 0 0 1 1 19z" fill="#6a6488" stroke="#2a1a35" stroke-width="3" stroke-linejoin="round"/><circle cx="19" cy="22" r="2.300" fill="#2a1a35"/><circle cx="29" cy="22" r="2.300" fill="#2a1a35"/><path d="M15 37l-2 7M24 37l-2 7M33 37l-2 7" stroke="#39a9e8" stroke-width="3.500" stroke-linecap="round"/>',
 turbo:'<path d="M28 3L9 27h12l-3 18 21-26H26z" fill="#ff8a2a" stroke="#2a1a35" stroke-width="3" stroke-linejoin="round"/>'};
const icon=n=>n?`<svg viewBox="0 0 48 48" role="img" aria-label="${ITEMS[n].n}">${IC[n]}</svg>`:'';
$('its').innerHTML=Object.keys(ITEMS).filter(n=>IC[n]).map(n=>icon(n)+`<div><strong>${ITEMS[n].n}</strong> ${ITEMS[n].d}</div>`).join('');

$('drops').innerHTML=DROP.map(d=>`<div><strong>${d.n}</strong>${Object.entries(d.w).filter(e=>e[1]>=10).sort((a,b)=>b[1]-a[1]).map(e=>icon(e[0])).join('')}</div>`).join('');
// ── 처음 화면
let show,spot;
function pick(c){me=c;save('me',c);[...$('chars').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===c));$('cname').textContent=`${CH[c].n} (${CH[c].s})`;if(mode==='menu'){if(show)drop(show);show=kart(c);show.position.set(spot.x,spot.y,spot.z);show.rotation.y=spot.a;scene.add(show);}}
const seg=(id,o,get,set)=>{$(id).innerHTML=o.map(([v,t])=>`<button data-v="${v}">${t}</button>`).join('');const up=()=>[...$(id).children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(get())));$(id).onclick=e=>{if(e.target.dataset.v){set(e.target.dataset.v);up();}};up();};
const star=n=>'★'.repeat(n)+'☆'.repeat(4-n),shape=i=>{const P=TRACKS[i].pt;let a=1e9,b=-1e9,c=1e9,d=-1e9;P.forEach(p=>{a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z);});const D='M'+P.filter((_,j)=>j%3===0).map(p=>`${p.x|0} ${p.z|0}`).join('L')+'Z';return`<svg viewBox="${a-24} ${c-24} ${b-a+48} ${d-c+48}" aria-hidden="true"><path d="${D}" fill="none" stroke="#2a1a35" stroke-width="30" stroke-linejoin="round"/><path d="${D}" fill="none" stroke="#fff4e0" stroke-width="16" stroke-linejoin="round"/><circle cx="${P[0].x}" cy="${P[0].z}" r="17" fill="#d8382f"/></svg>`;};
function useMap(i){mapI=i;save('mapId',MAPS[i].id);setMap(i);build();spot=TRACK.at(TRACK.L-14);drawMap();$('mapBtn').innerHTML=`${shape(i)}<span><strong>${MAPS[i].n}</strong><small>${star(MAPS[i].star)}</small></span><em>바꾸기</em>`;$('mapBtn').className='m-'+MAPS[i].id;[...$('mapL').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));}
$('mapL').innerHTML=MAPS.map((m,i)=>`<button class="m-${m.id}" data-i="${i}">${shape(i)}<strong>${m.n}</strong><small>${star(m.star)}</small><span>${m.d}</span></button>`).join('');
$('mapL').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;if(i===mapI){$('maps').hidden=true;return;}$('mapT').textContent='맵을 준비하고 있어요';setTimeout(()=>{useMap(i);pick(me);$('mapT').textContent='맵 고르기';$('maps').hidden=true;},40);};
$('mapBtn').onclick=()=>$('maps').hidden=false;$('mapX').onclick=()=>$('maps').hidden=true;
seg('sGrade',[['1','중1'],['2','중2'],['3','중3'],['all','섞기'],['0','없이']],()=>grade,v=>{grade=v;save('grade',v);$('fFreq').classList.toggle('off',v==='0');});$('fFreq').classList.toggle('off',grade==='0');
seg('sFreq',FREQ.map((f,i)=>[i,f.n]),()=>freq,v=>{freq=+v;save('freq',v);});
seg('sLevel',[[0,'쉬움'],[1,'보통'],[2,'어려움']],()=>level,v=>{level=+v;save('level',v);});
{// 캐릭터 그림을 3D로 찍어 단추에 넣기
 const s=new T3.Scene(),c=new T3.PerspectiveCamera(30,1.25,.1,20);c.position.set(.9,1.35,5.6);s.add(new T3.HemisphereLight(0xffffff,0xb09aa8,2.6));const l=new T3.DirectionalLight(0xffffff,1.8);l.position.set(-2,3,4);s.add(l);gl.setPixelRatio(1);gl.setSize(200,160,false);gl.setClearColor(0,0);
 CH.forEach((q,i)=>{c.fov=i===1?25:21.5;c.updateProjectionMatrix();c.lookAt(0,i===1?1.12:.95,0);const d=driver(i);d.rotation.y=-.1;s.add(d);gl.setClearColor(0xf1e4d0,1);gl.render(s,c);const b=document.createElement('button');b.innerHTML=`<img alt="" src="${gl.domElement.toDataURL('image/jpeg',.9)}">${q.n}`;b.setAttribute('aria-label',`${q.n}, ${q.s}`);b.onclick=()=>pick(i);$('chars').append(b);s.remove(d);d.geometry.dispose();});}


// ── 화면 크기·화질
let pr=Math.min(devicePixelRatio||1,touch?1.5:2),slow=0;
const size=()=>{gl.setPixelRatio(pr);gl.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};addEventListener('resize',size);size();

// ── 경기 시작·끝
const mapBg=document.createElement('canvas');{mapBg.width=300;mapBg.height=280;}
let mp;function drawMap(){const P=TRACK.pt;let a=1e9,b=-1e9,e=1e9,d=-1e9;P.forEach(p=>{a=Math.min(a,p.x);b=Math.max(b,p.x);e=Math.min(e,p.z);d=Math.max(d,p.z);});const s=Math.min(264/(b-a),244/(d-e)),ox=150-(a+b)/2*s,oy=140-(e+d)/2*s;mp=p=>[p.x*s+ox,p.z*s+oy];
 const c=mapBg.getContext('2d');c.clearRect(0,0,300,280);c.lineJoin='round';for(const[w,t]of[[20,'#2a1a35'],[12,'#fff4e0']]){c.lineWidth=w;c.strokeStyle=t;c.beginPath();P.forEach((p,i)=>c[i?'lineTo':'moveTo'](...mp(p)));c.closePath();c.stroke();}const q=mp(P[0]);c.fillStyle='#d8382f';c.fillRect(q[0]-3,q[1]-9,6,18);}
useMap(mapI);pick(clamp(me,0,7));$('start').disabled=false;
const SHARED=new Set([FG,SDG,SHG,itemGeo.magnet,itemGeo.cloud]),drop=g=>{scene.remove(g);g.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose();}else if(o.geometry&&!SHARED.has(o.geometry))o.geometry.dispose();});};
function clear(){karts.forEach(drop);karts=[];ents.forEach(m=>scene.remove(m));ents.clear();scene.remove(ring);if(show){drop(show);show=null;}for(const p of ps)p.l=0;skidOff();}
function begin(){clear();race=new Race({me,grade,level,freq,bank:BANK});race.me.boN=0;race.k.forEach(k=>{const g=kart(k.c);if(k.bot)g.add(g.userData.tag=label(k.name));karts.push(g);scene.add(g);});
 mode='race';endT=0;lastN=0;for(const k in key)key[k]=0;cur={};camA=race.me.h;camY=race.me.y;$('menu').hidden=$('res').hidden=$('pz').hidden=true;$('hud').hidden=false;$('feed').textContent='';$('msg').textContent='';document.body.classList.toggle('touch',touch);$('touch').hidden=!touch;hudT=0;}
function menu(){clear();race=null;mode='menu';$('hud').hidden=$('res').hidden=$('pz').hidden=true;$('menu').hidden=false;if(engG)engG.gain.value=0;pick(me);}
const fmt=t=>`${Math.floor(t/60)}:${(t%60).toFixed(1).padStart(4,'0')}`;
function results(){mode='result';const m=race.me;$('hud').hidden=true;$('rh').textContent=m.rank===1?'1등으로 들어왔어요!':`${m.rank}등으로 들어왔어요`;
 const q=race.quizOn,w=[...new Map(race.miss.map(r=>[r[0],r])).values()];
 $('rb').innerHTML=`<table><tr><th>등수</th><th>이름</th><th>기록</th>${q?'<th>맞힌 문제</th>':''}<th>명중</th></tr>${race.board.map(k=>`<tr class="${k===m?'me':''}"><td>${k.rank}</td><td>${k.name}</td><td>${k.done?fmt(k.done):'달리는 중'}</td>${q?`<td>${k.ok} / ${k.tried}</td>`:''}<td>${k.hits}</td></tr>`).join('')}</table>`+(w.length?`<p style="margin:0 0 6px">다시 볼 문제</p><ul>${w.map(r=>`<li><strong>${r[0]}</strong> ${r[1]}. ${r[5]}</li>`).join('')}</ul>`:q&&m.tried?'<p style="margin:0 0 16px">틀린 문제가 없어요!</p>':'');$('res').hidden=false;}
function pause(p){if(p&&mode==='race'){mode='pause';$('pz').hidden=false;if(engG)engG.gain.value=0;}else if(!p&&mode==='pause'){mode='race';$('pz').hidden=true;for(const k in key)key[k]=0;}}
$('start').onclick=()=>{sound();if(touch)try{document.documentElement.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}catch{}begin();};$('again').onclick=begin;$('home').onclick=$('quit').onclick=menu;$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);
$('how').onclick=()=>$('help').hidden=false;$('helpX').onclick=()=>$('help').hidden=true;$('snd').onclick=()=>{mute=!mute;$('snd').textContent=mute?'소리 켜기':'소리 끄기';};
document.addEventListener('visibilitychange',()=>document.hidden&&pause(true));addEventListener('blur',()=>{for(const k in key)key[k]=0;});

// ── 조작
const KEYS={ArrowUp:'up',KeyW:'up',ArrowDown:'dn',KeyS:'dn',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ShiftLeft:'dr',ShiftRight:'dr'};
const act={boost:()=>race.boost(race.me),item:()=>race.use(race.me),swap:()=>race.swap(race.me)};
addEventListener('keydown',e=>{if(mode==='pause'&&(e.code==='Escape'||e.code==='KeyP'))return pause(false);if(mode!=='race')return;const m=KEYS[e.code];if(m||['Space','Tab','KeyE','KeyQ'].includes(e.code))e.preventDefault();if(m)key[m]=1;if(e.repeat||race.me.done)return;
 if(e.code==='Space'||e.code==='ControlLeft'||e.code==='ControlRight')act.boost();if(e.code==='KeyE')act.item();if(e.code==='KeyQ'||e.code==='Tab')act.swap();if(e.code==='KeyR'&&race.t>0)race.reset(race.me);if(e.code==='Escape'||e.code==='KeyP')pause(true);const d=/^(Digit|Numpad)([1-4])$/.exec(e.code);if(d)race.answer(d[2]-1);});
addEventListener('keyup',e=>{const m=KEYS[e.code];if(m)key[m]=0;});addEventListener('contextmenu',e=>e.preventDefault());
// 왼쪽 방향 판: 손가락을 떼지 않고 밀어도 좌우가 바뀐다(반대로 꺾기 쉽게)
{const p=$('pad'),set=(l,r)=>{key.l=l;key.r=r;$('tL').classList.toggle('on',!!l);$('tR').classList.toggle('on',!!r);};let id=null;
 const mv=e=>{const b=p.getBoundingClientRect(),l=e.clientX<b.left+b.width/2;set(l?1:0,l?0:1);};
 p.onpointerdown=e=>{e.preventDefault();id=e.pointerId;try{p.setPointerCapture(id);}catch{}mv(e);};p.onpointermove=e=>{if(e.pointerId===id)mv(e);};p.onpointerup=p.onpointercancel=p.onlostpointercapture=e=>{if(e.pointerId===id){id=null;set(0,0);}};}
{const b=$('tDrift'),f=v=>e=>{e.preventDefault();key.dr=v;b.classList.toggle('on',!!v);if(v)try{b.setPointerCapture(e.pointerId);}catch{}};b.onpointerdown=f(1);b.onpointerup=b.onpointercancel=b.onlostpointercapture=f(0);}
$('tInst').onpointerdown=e=>{e.preventDefault();if(mode==='race'&&!race.me.done)race.me.in.tap=1;};$('tReset').onpointerdown=e=>{e.preventDefault();if(mode==='race'){race.reset(race.me);stuck=0;race.me.rev=0;}};
$('tBoost').onpointerdown=e=>{e.preventDefault();if(mode==='race'&&!race.me.done)act.boost();};
[...$('tItems').children].forEach((b,i)=>b.onpointerdown=e=>{e.preventDefault();if(mode==='race'&&!race.me.done)race.use(race.me,i);});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;if(race){document.body.classList.add('touch');$('touch').hidden=false;}}},true);
$('opts').onpointerdown=e=>{const b=e.target.closest('button');if(b&&mode==='race'){e.preventDefault();race.answer(+b.dataset.n-1);}};

// ── 안내판
let cur={},hudT=0,hintT=0,stuck=0,full=0;const put=(id,v,f)=>{if(cur[id]!==v){cur[id]=v;f?f(v):$(id).textContent=v;}};
const say=(t,s=1.4,c='')=>{$('msg').textContent=t;$('msg').className='big '+c;msgT=s;};
const feed=t=>{const d=document.createElement('div');d.textContent=t;$('feed').prepend(d);while($('feed').children.length>3)$('feed').lastChild.remove();};
function hud(dt){const r=race,m=r.me,q=r.q;
 if(r.t<0){const n=Math.ceil(-r.t);if(n<=3&&n!==lastN){lastN=n;say(String(n),2,'count');beep([440],.15);}}
 if((msgT-=dt)<0&&$('msg').textContent)$('msg').textContent='';if(m.rev>1.2&&msgT<0)say('반대로 가고 있어요',.3);
 put('warn',r.warn&&!m.done?r.warn+(m.items.includes('shield')?' 방패!':''):'',v=>{$('warn').hidden=!v;$('warn').textContent=v;if(v)beep([880,660],.08);});
 $('drift').querySelector('u').style.transform=`scaleX(${m.ch})`;put('bo',m.bo,v=>$('drift').querySelectorAll('p i').forEach((e,i)=>e.classList.toggle('on',i<v)));
 // 처음 몇 번은 반대로 꺾는 때를 알려 준다
 if((hintT-=dt)<0){const w=m.dr&&m.dt>=.34?m.dr:0,on=w&&m.inst<4&&!m.done,re=!touch&&!m.done&&m.inst2<3&&m.icd2<=0&&!m.dr&&(m.rec||m.win>0);put('hint',on?(w>0?'◀ 왼쪽으로 꺾기':'오른쪽으로 꺾기 ▶'):re?'↑ 다시 누르기':r.t<-.3&&r.t>-2.7?(touch?'‘출발!’에 파란 버튼':'‘출발!’에 맞춰 ↑'):'',t=>{$('hint').textContent=t;$('hint').className='';$('hint').hidden=!t;});$('tL').classList.toggle('hot',!!on&&w>0);$('tR').classList.toggle('hot',!!on&&w<0);}else{cur.hint=null;$('tL').classList.remove('hot');$('tR').classList.remove('hot');}
 const again=!m.done&&m.icd2<=0&&!m.frz&&((m.rec&&m.rt>.05)||m.win>0||(r.t>-.9&&r.t<.32&&!m.sbd));put('ins',again,x=>$('tInst').hidden=!x);
 stuck=m.v<4&&r.t>2&&!m.frz&&!m.spin&&!m.done?stuck+dt:0;put('rst',touch&&(stuck>1.2||m.rev>1),x=>$('tReset').hidden=!x);
 put('tb',m.bo,n=>{$('tBoost').hidden=!n;$('tBoost').dataset.n=n;});
 put('ti',m.items.join(),()=>[...$('tItems').children].forEach((b,i)=>{b.hidden=!m.items[i];b.innerHTML=icon(m.items[i]);}));
 const ph=m.done?'':q.ph+(q.r?q.r[0]:'')+(q.o?q.o[0].t:'');
 put('quizS',ph,()=>{const on=!m.done&&['ask','ok','pen'].includes(q.ph);$('quiz').hidden=!on;if(!on)return;$('qt').textContent=q.r[0];$('opts').innerHTML=q.o.map((o,i)=>`<button data-n="${i+1}"></button>`).join('');[...$('opts').children].forEach((b,i)=>{b.textContent=q.o[i].t;if(q.ph!=='ask')b.className=q.o[i].ok?'good':i===q.pick?'bad':'dim';});$('bar').style.visibility=q.ph==='ask'?'':'hidden';$('why').hidden=q.ph!=='pen';$('why').textContent=(q.pick<0?'시간이 지났어요. ':'')+q.r[5];});
 if(q.ph==='ask')$('bar').firstChild.style.transform=`scaleX(${q.t/RULE.quizSec})`;
 put('items',m.items.join(),()=>[...$('slots').children].forEach((e,i)=>e.innerHTML=icon(m.items[i])));
 put('lic',!r.quizOn?'':m.items.length>2?'칸이 가득 찼어요':m.lic>1?`상자 ${m.lic}개 열림`:m.lic?'상자를 잡으세요':'문제 맞히면 열림',v=>{$('lic').hidden=!v;$('lic').textContent=v;$('lic').className=m.lic?'ok':'';});
 put('kmh',Math.max(0,Math.round(m.v*RULE.kmh)));$('drift').classList.toggle('fast',m.bt>0||m.ib>0||m.mg>0);full=Math.max(0,full-dt);$('drift').classList.toggle('full',full>0||m.ch>=1);put('rain',m.cld>0,x=>$('rain').hidden=!x);
 if((hudT-=dt)>0)return;hudT=.12;
 put('rank',m.rank,v=>$('rank').innerHTML=`${v}<small> / ${r.k.length}</small>`);put('lap',`${r.lapOf(m)} / ${r.laps}바퀴`);put('time',fmt(Math.max(0,m.done||r.t)));
 put('board',r.board.map(k=>k.id).join(),()=>$('board').innerHTML=r.board.map(k=>`<li class="${k===m?'me':''}"><span>${k.rank}</span>${k.name}</li>`).join(''));
 const c=$('map').getContext('2d');c.clearRect(0,0,300,280);c.drawImage(mapBg,0,0);for(const k of[...r.k.filter(k=>k.bot),m]){const[x,y]=mp(k);c.beginPath();c.arc(x,y,k===m?12:8,0,TAU);c.fillStyle='#'+CH[k.c].c.toString(16).padStart(6,'0');c.fill();c.lineWidth=k===m?5:3;c.strokeStyle=k===m?'#ffc53a':'#fff';c.stroke();}}
function events(){for(const e of race.ev){const m=race.me,mine=e.k===m,nm=k=>k.name,near=e.k&&(e.k.x-m.x)**2+(e.k.z-m.z)**2<9000;
 if(e.type==='go'){say('출발!',1,'');beep([880],.35);}
 if(e.type==='good'){beep([660,880,1320],.08,'triangle',.12);say('정답!',.8);}if(e.type==='bad')beep([-300],.4,'sawtooth');
 if(e.type==='box'){if(near)puff(e.b.x,e.b.y+1.3,e.b.z,0xffc53a,10,7,.5,1.2);if(mine)beep([520,780],.07,'triangle',.12);}
 if(e.type==='use'&&(mine||near)&&e.it!=='banana')beep(e.it==='shield'?[600,900]:[-900],.18,'triangle',.08);
 if(e.type==='jump'&&mine)beep([420,620,860],.08,'triangle',.1);if(e.type==='land'){if(near)puff(e.k.x,e.k.y+.2,e.k.z,0xe8e0d0,12,6,.45,1);if(mine){shake=Math.max(shake,.3);beep([-200],.12,'square',.07);if(touch)try{navigator.vibrate?.(25);}catch{}}}
 if(e.type==='pad'&&mine)beep([420,840],.09,'sawtooth',.06);if(e.type==='boost'&&mine)beep([-1200],.4,'sawtooth',.05);if(e.type==='instant'&&mine){beep([-760],.24,'sawtooth',.07);$('hint').textContent=e.start?'출발 부스터!':e.land?'착지 부스터!':e.lv===2?'순간부스터 ×2':!touch&&m.inst2<3?'순간부스터! ↑ 다시':'순간부스터!';$('hint').className='yes';$('hint').hidden=false;hintT=.7;}if(e.type==='charged'&&mine){beep([780,990,1320],.07,'triangle',.13);full=.9;if(m.boN++<4){$('hint').textContent=touch?'불꽃 버튼으로 부스터!':'Space로 부스터!';$('hint').className='fire';$('hint').hidden=false;hintT=1.6;}else say('부스터 충전!',.7);}
 if(e.type==='crash'){const me=e.a===m||e.b===m;if(me||(e.x-m.x)**2+(e.z-m.z)**2<2500)puff(e.x,e.y+.8,e.z,0xffe27a,Math.round(5+e.f*9),7,.35,.9);if(me){shake=Math.max(shake,e.lose===m?.25+e.f*.35:.18);beep([e.lose===m?-190:-300],.13,'square',.09);if(touch)try{navigator.vibrate?.(e.lose===m?45:20);}catch{}if(e.win===m&&e.f>.75)say('밀어냈어요!',.6);}}
 if(e.type==='cloud'&&mine)beep([220,180,150],.16,'triangle',.12);
 if(e.type==='hit'){puff(e.k.x,e.k.y+1,e.k.z,e.it==='balloon'?0x8fdcff:0xff8a2a,14,8,.6,1.4);if(mine){shake=.7;say(e.it==='cloud'?'먹구름에 갇혔어요':ITEMS[e.it].n+'에 맞았어요',1);beep([-500],.4,'sawtooth',.08);}else if(e.by===m)say(nm(e.k)+' 명중!',1);if((mine||e.by===m)&&e.by!==e.k)feed(`${nm(e.by)} → ${nm(e.k)} ${ITEMS[e.it].n}`);}
 if(e.type==='block'&&(mine||e.by===m)){say(mine?'방패로 막았어요!':nm(e.k)+'이(가) 막았어요',1);beep([700,1100],.08,'triangle',.12);}
 if(e.type==='splash')puff(e.x,e.y+.5,e.z,0x8fdcff,34,13,.75,1.8);if(e.type==='boom')puff(e.x,e.y+1,e.z,0xffb02e,12,9,.4,1.4);
 if(e.type==='bump'&&mine){shake=Math.max(shake,.25);beep([-160],.12);}
 if(e.type==='finish'&&mine){say(`${m.rank}등!`,4);endT=4;beep([660,660,880,1320],.13,'triangle',.14);for(let i=0;i<6;i++)puff(m.x,m.y+3,m.z,CH[i].c,12,12,1.8,1.2);}}race.ev=[];}

// ── 그리기
const tmp=V(0,0,0);let clock=0;
function pose(dt){const r=race,m=r.me;
 r.k.forEach((k,i)=>{const g=karts[i],u=g.userData;g.position.set(k.x,k.y,k.z);g.rotation.set(0,k.h+(k.spin>0?(1.35-k.spin)/1.35*TAU*2:0),0);u.b.rotation.x=-Math.atan(k.sl*Math.cos(k.h-TRACK.pt[k.idx].a));u.roll+=((k.dr?k.dr*.11:0)+k.st*.045+clamp((k.px*-Math.cos(k.h)+k.pz*Math.sin(k.h))*-.035,-.3,.3)-u.roll)*Math.min(1,8*dt);u.b.rotation.z=u.roll;u.yaw+=(k.dr*-.16-u.yaw)*Math.min(1,10*dt);u.b.rotation.y=u.yaw;u.b.position.y=k.spin>0?Math.sin((1.35-k.spin)/1.35*Math.PI)*1.1:Math.abs(k.d)>HW&&k.v>4?Math.abs(Math.sin(clock*22+i))*.09:0;
  u.dr.rotation.z=k.st*.24;u.vw+=k.v*dt/.4;for(const w of u.ws){w.w.rotation.x=u.vw;if(w.f)w.h.rotation.y=-k.st*.45;}
  u.fl.visible=k.bt>0&&!k.spin;if(u.fl.visible)u.fl.scale.z=.8+Math.random()*.5;u.fi.visible=k.ib>0&&!(k.bt>0)&&!k.spin;if(u.fi.visible){const z=k.itop>=RULE.inst2?1.35:.95;u.fi.scale.set(z,z,z*(.8+Math.random()*.6));}if(k.mg>0&&!u.mag){u.mag=new T3.Mesh(itemGeo.magnet,MAT);u.mag.position.set(0,1.1,1.9);u.b.add(u.mag);}if(u.mag)u.mag.visible=k.mg>0;const cl=k.cq>0||k.cld>0;if(cl&&!u.cl){u.cl=new T3.Mesh(itemGeo.cloud,MAT);g.add(u.cl);}if(u.cl){u.cl.visible=cl;u.cl.position.y=3.7+Math.max(0,k.cq)*7+Math.sin(clock*5)*.12;}
  u.sh.position.y=.06-(k.air?k.lift:0);u.sh.visible=!(k.air&&MAP.float);u.sd.visible=k.shd>0;if(u.sd.visible)u.sd.rotation.y=clock*2;
  if(u.tag){const q=(k.x-cam.position.x)**2+(k.z-cam.position.z)**2;u.tag.visible=q>150&&q<9000;}
  if(k!==m){const q=(k.x-cam.position.x)**2+(k.z-cam.position.z)**2,gh=q<54;g.visible=q>7;if(gh!==u.gh){u.gh=gh;g.traverse(o=>{if(o.material===MAT||o.material===GHOST)o.material=gh?GHOST:MAT;});}}
  const near=(k.x-m.x)**2+(k.z-m.z)**2<3600;if(near&&dt&&k.dr&&!k.air&&Math.abs(k.d)<HW+1)skidAt(k,k.v*dt*1.15);if(dt&&k.mg>0&&k.mt)for(let i=0;i<3;i++){const f=Math.random();puff(k.x+(k.mt.x-k.x)*f,k.y+1.2+(k.mt.y-k.y)*f,k.z+(k.mt.z-k.z)*f,i%2?0xff5a6a:0xffd0d6,1,.5,.25,.8);}if(dt&&k.cld>0)for(let i=0;i<2;i++)puff(k.x+(Math.random()-.5)*2.2,k.y+3.2,k.z+(Math.random()-.5)*2.2,0x7fc8f0,1,.3,.4,.6);if(near&&dt){const bx=k.x-Math.sin(k.h)*1.4,bz=k.z-Math.cos(k.h)*1.4;if(k.dr&&Math.random()<.8)for(const s of[-1,1])puff(bx+Math.cos(k.h)*s,k.y+.2,bz-Math.sin(k.h)*s,k.bo>1?0xffc53a:k.ch>.6?0xff8a2a:0x58d3ff,1,3,.3,.7);else if(Math.abs(k.d)>HW&&k.v>8&&Math.random()<.4)puff(bx,k.y+.2,bz,0xd9c48a,1,2,.5,1.1);if(k.frz>0&&Math.random()<.1)puff(k.x,k.y+3,k.z,0xffffff,1,1,.6,.7);}});
 r.boxes.forEach((b,i)=>{O.position.set(b.x,b.y+1.35+Math.sin(clock*3+i)*.14,b.z);O.rotation.set(.3,clock*1.6+i,.3);O.scale.setScalar(b.off||mode==='result'?0.001:1);O.updateMatrix();boxM.setMatrixAt(i,O.matrix);boxM.setColorAt(i,m.lic&&m.items.length<3?boxLit:boxDim);});boxM.instanceMatrix.needsUpdate=boxM.instanceColor.needsUpdate=true;
 const live=new Set(r.ents);for(const[e,g]of ents)if(!live.has(e)){scene.remove(g);ents.delete(e);}let mark=null;
 for(const e of r.ents){let g=ents.get(e);if(!g){g=new T3.Mesh(itemGeo[e.type],MAT);g.scale.setScalar(e.type==='rocket'?1.25:1.1);ents.set(e,g);scene.add(g);}g.position.set(e.x,e.y+(e.type==='rocket'?1:e.type==='banana'?.1:0),e.z);if(e.type==='rocket'){g.rotation.y=e.a;g.rotation.z=clock*9;if(dt)puff(e.x,e.y+1,e.z,0xffb02e,1,1.5,.35,.8);}if(e.type==='balloon'){g.rotation.x=clock*5;if((e.to.x-m.x)**2+(e.to.z-m.z)**2<8000)mark=e;}}
 if(mark){ring.position.set(mark.to.x,mark.to.y+.14,mark.to.z);if(!ring.parent)scene.add(ring);}else if(ring.parent)scene.remove(ring);
 // 따라가는 카메라
 camA+=wrap(m.m+wrap(m.h-m.m)*.12-camA)*Math.min(1,(dt||1)*(m.spin?1.5:8));camY+=(m.y-camY)*Math.min(1,(dt||1)*8);shake=Math.max(0,shake-dt*1.6);const tall=cam.aspect<.8,D=(tall?10.8:8.9)+(m.bt>0?1.1:m.ib>0?.5:0),a=camA+(m.done?Math.min(2.6,(r.t-m.done)*.9):0);
 cam.position.set(m.x-Math.sin(a)*D+(Math.random()-.5)*shake,camY+(tall?5.4:4.15)+(Math.random()-.5)*shake,m.z-Math.cos(a)*D);cam.lookAt(tmp.set(m.x+Math.sin(a)*7,camY+1.3,m.z+Math.cos(a)*7));if(m.done)cam.lookAt(m.x,m.y+1.3,m.z);
 const fv=(tall?78:67)+(m.bt>0?13:m.ib>0?7:0)+m.v*.17;cam.fov+=(fv-cam.fov)*Math.min(1,dt*5);cam.updateProjectionMatrix();}
function idle(){const t=clock*.35,wide=innerWidth>innerHeight,D=wide?7.6:11,a=spot.a+.55+Math.sin(t)*.35;cam.fov=wide?46:52;const ox=wide?(innerHeight<520?-3:-1.9):0,cx=Math.cos(a),sx=Math.sin(a);cam.position.set(spot.x+sx*D,spot.y+2.5,spot.z+cx*D);cam.lookAt(spot.x+cx*ox,spot.y+(wide?1.65:-1.3),spot.z-sx*ox);cam.updateProjectionMatrix();if(show){show.userData.dr.rotation.z=Math.sin(clock*2.4)*.09;show.userData.dr.position.y=1.42+Math.abs(Math.sin(clock*2.4))*.07;}
 for(let i=0;i<boxM.count;i++){O.scale.setScalar(.001);O.updateMatrix();boxM.setMatrixAt(i,O.matrix);}boxM.instanceMatrix.needsUpdate=true;}
function particles(dt){ps.forEach((p,i)=>{if(p.l>0){p.l-=dt;p.vy-=9*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;O.position.set(p.x,p.y,p.z);O.rotation.set(p.l*9,p.l*7,0);O.scale.setScalar(Math.max(.001,p.s*p.l/p.L));}else O.scale.setScalar(.001);O.updateMatrix();parts.setMatrixAt(i,O.matrix);});parts.instanceMatrix.needsUpdate=true;}
function tick(dt){clock+=dt;
 if(mode==='race'||mode==='result'){const m=race.me,I=m.in;if(!m.done){I.steer=(key.r?1:0)-(key.l?1:0);I.brake=!!key.dn;I.gas=!!key.up||(touch);I.drift=!!key.dr;}
  const n=Math.max(1,Math.ceil(dt*60));for(let i=0;i<n;i++)race.step(dt/n);events();if(mode==='race'){hud(dt);if(endT&&(endT-=dt)<=0)results();}
  if(engG){engG.gain.value=mute||mode!=='race'?0:.022;eng.frequency.value=48+Math.abs(m.v)*4.6+(m.bt>0?40:0);}pose(dt);}
 else if(mode==='menu')idle();particles(mode==='pause'?0:dt);world.tick(mode==='pause'?0:dt,clock,cam.position);}
let last=0;function frame(t){requestAnimationFrame(frame);if(K.hold)return;const raw=(t-last)/1000;last=t;tick(Math.min(.05,raw));gl.render(scene,cam);
 if(mode==='race'&&raw<.5){slow+=raw>.030?raw:-raw*.6;slow=Math.max(0,slow);if(slow>2.2&&pr>.75){pr=Math.max(.75,pr*.78);slow=0;size();}}}
const K=window.KART={hold:false,tick,draw:()=>gl.render(scene,cam),get race(){return race;},begin,info:gl.info,key,useMap,pick:()=>pick(me),cam,scene,set touch(v){touch=v;}};
requestAnimationFrame(frame);document.fonts?.load('40px "Black Han Sans"','도형그랑프리').then(()=>world.sign()).catch(()=>{});
}
