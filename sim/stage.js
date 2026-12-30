/* 模擬對話共用的舞台：自己的手、窗外的天氣、牆上的鐘、別桌客人、照順序演的動作。每個場景自己決定擺在哪裡，範例在 restaurant-guest.js。
   S（場景）、C（鏡頭）、still（關閉動畫）、grp 以外的 box／cyl／ball／pic／tex 都來自 escape/engine.js */
const Stage=(()=>{
const grp=(x,y,z,p=S)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g},WD='#8a5a38',DK='#3b2c26';
const SKIES=['noon','dusk','night','rain'];
/* 窗外：DAY[sky] 是顏色，town(sky) 回傳畫街道的函式 (g,w,h)，貼在窗外的大圖上 */
const DAY={noon:{s:['#6db3e8','#bfe3f5','#eaf6fb'],b:['#c9b8a8','#b7a79c','#d6c7b4','#aeb6bf','#c4b2a6'],w:'#7f9db5',g:'#8d8a88',t:'#5d9a58'},dusk:{s:['#5d7fb8','#f3bd8b','#e99d74'],b:['#6e6a92','#5f5c86','#77719a','#625f8a','#716c96'],w:'#ffe2a0',g:'#4d4a5e',t:'#4c7a55'},night:{s:['#141b3c','#27305e','#3b3f6e'],b:['#2a2c50','#232545','#303259','#26284a','#2d2f54'],w:'#ffd98a',g:'#1f2038',t:'#23402f'},rain:{s:['#75808f','#98a2ad','#aeb5bb'],b:['#737985','#686e7b','#7d838e','#6c727e','#767c87'],w:'#f6dfaa',g:'#5a606b',t:'#4b6a58'}};
const town=sky=>(g,w,h)=>{const Y=DAY[sky];const s=g.createLinearGradient(0,0,0,h);Y.s.forEach((c,i)=>s.addColorStop([0,.62,1][i],c));g.fillStyle=s;g.fillRect(0,0,w,h);
  if(sky==='noon'){g.fillStyle='#ffffffd9';[[120,90],[430,60],[660,130]].forEach(([x,y])=>[[0,0,34],[36,-12,42],[78,2,32]].forEach(([a,b,r])=>{g.beginPath();g.ellipse(x+a,y+b,r*1.3,r*.7,0,0,7);g.fill()}))}
  if(sky==='night'){g.fillStyle='#fff8dc';for(let i=0;i<40;i++){g.beginPath();g.arc(i*137%800,i*53%200,1.2+i%3*.7,0,7);g.fill()}g.beginPath();g.arc(395,86,34,0,7);g.fill();g.fillStyle=Y.s[0];g.beginPath();g.arc(410,76,30,0,7);g.fill()}
  [[0,210,150],[150,120,120],[270,240,190],[460,160,130],[590,230,210]].forEach(([x,y,a],k)=>{g.fillStyle=Y.b[k];g.fillRect(x,y,a,h);for(let i=0;i<3;i++)for(let j=0;j<5;j++)if((i*3+j*5+k)%(sky==='night'?4:3)){g.fillStyle=Y.w;g.fillRect(x+18+i*a/3.4,y+28+j*46,20,24)}});
  g.fillStyle=Y.g;g.fillRect(0,h-90,w,90);if(sky==='rain'){g.fillStyle='#ffe2a033';[80,300,520,700].forEach(x=>{g.beginPath();g.ellipse(x,h-44,46,9,0,0,7);g.fill()})}g.fillStyle=Y.t;[60,330,640].forEach(x=>{g.beginPath();g.arc(x,h-120,54,0,7);g.arc(x+44,h-104,42,0,7);g.fill()});
  if(sky==='night')[210,520,760].forEach(x=>{g.fillStyle='#3a3c5e';g.fillRect(x-3,h-250,6,170);const q=g.createRadialGradient(x,h-250,4,x,h-250,60);q.addColorStop(0,'#ffe9b0');q.addColorStop(.25,'#ffdf9a88');q.addColorStop(1,'#ffdf9a00');g.fillStyle=q;g.fillRect(x-60,h-310,120,120)})};
// 雨絲：回傳每一格要呼叫的函式（給秒數）
const rain=(g,x,y,z,w,h)=>{if(still)return()=>{};const n=60,a=new Float32Array(n*6),q=new T.BufferGeometry(),d=[...Array(n)].map(()=>[Math.random()*w-w/2,Math.random(),2.2+Math.random()]);q.setAttribute('position',new T.BufferAttribute(a,3));const o=new T.LineSegments(q,new T.LineBasicMaterial({color:col('#e6eef5'),transparent:true,opacity:.6}));o.position.set(x,y,z);o.frustumCulled=false;g.add(o);return t=>{d.forEach((e,i)=>{const v=h/2-(e[1]*h+t*e[2])%h;a.set([e[0],v,0,e[0]-.012,v-.11,0],i*6)});q.attributes.position.needsUpdate=true}};
// 牆上的鐘，時間跟窗外一樣
const clock=(sky,x,y,z,p,r=.34)=>{const o=pic(r,r,tex(300,300,g=>{const[hh,mm]={noon:[12,20],dusk:[5,10],night:[7,45],rain:[2,35]}[sky];g.fillStyle=WD;g.beginPath();g.arc(150,150,148,0,7);g.fill();g.fillStyle='#fffaf0';g.beginPath();g.arc(150,150,130,0,7);g.fill();g.translate(150,150);g.strokeStyle='#3b2c26';g.lineCap='round';for(let i=0;i<12;i++){g.lineWidth=i%3?5:10;g.beginPath();g.moveTo(0,-118);g.lineTo(0,-104);g.stroke();g.rotate(Math.PI/6)}[[(hh+mm/60)*30,62,14],[mm*6,96,9]].forEach(([a,l,w])=>{g.save();g.rotate(a*Math.PI/180);g.lineWidth=w;g.beginPath();g.moveTo(0,12);g.lineTo(0,-l);g.stroke();g.restore()})}),x,y,z,p);o.material.transparent=true;return o};
/* 自己的手：手和手臂分開轉。手臂一定從畫面邊緣伸進來，不會看到斷掉的袖子；鏡頭在移動時不出手。
   hand({ d 秒數, arm 手臂往哪個方向伸, k:[[位置或 0（畫面外）, 手指的方向],…], cam:1 用鏡頭的座標, start, on:[{ at 0～1, f }] })
   raise(1) 揮手、raise(0) 舉手；mine.grip(0～1) 手指彎多少；mine.fk 叉子、mine.bit 叉子上的食物；要拿別的東西就 add 到 mine.h（手指朝 -z）；每一格呼叫 tick(t)；noHand() 全部取消；fed() 都做完了 */
const handOf=(ST='#c3cad2',sl='#4a5f86')=>{
 const mine=(()=>{const g=grp(0,0,0),h=grp(0,0,0,g),a=grp(0,0,0,g),sk='#f1c5a1',f=[];h.scale.setScalar(1.2);
  box(.068,.03,.076,sk,0,0,-.036,h,.0145);ball(.026,sk,0,0,0,h,1,.72,1);
  const fin=(x,y,z,l,ry,r=.0098)=>{const k=grp(x,y,z,h),e=grp(0,0,-l*.55,k);cyl(r,r,l*.55,sk,0,0,-l*.275,k).rotation.x=Math.PI/2;ball(r,sk,0,0,0,k);ball(r,sk,0,0,0,e);cyl(r*.9,r,l*.45,sk,0,0,-l*.225,e).rotation.x=Math.PI/2;ball(r*.9,sk,0,0,-l*.45,e);k.rotation.y=ry;f.push([k,e])};
  [[-.0255,.052],[-.0085,.06],[.0085,.056],[.025,.043]].forEach(([x,l])=>fin(x,.001,-.068,l,-x*5));fin(-.027,-.003,-.018,.05,.8,.0112);
  // 手腕、袖口、袖子（長度每一格算）
  cyl(.0265,.0285,.07,sk,0,0,.03,a).rotation.x=Math.PI/2;cyl(.0385,.0385,.016,'#fdfbf4',0,0,.058,a).rotation.x=Math.PI/2;const sv=cyl(.0375,.05,1,sl,0,0,.5,a);sv.rotation.x=Math.PI/2;
  const fk=new T.Group();h.add(fk);box(.009,.005,.12,ST,0,0,-.03,fk,.002);box(.022,.004,.018,ST,0,0,-.098,fk,.002);[-.0085,-.0028,.0028,.0085].forEach(x=>box(.003,.004,.034,ST,x,0,-.122,fk,.001));fk.position.set(-.02,-.02,-.062);const bit=ball(.014,'#b5703a',0,.008,-.126,fk,1.2,.8,1);
  g.traverse(o=>{o.castShadow=false});g.visible=false;
  // 拿東西時手指彎起來，揮手、舉手時打開
  const grip=k=>f.forEach(([u,e],i)=>{u.rotation.x=i<4?-.95*k:-.35*k;e.rotation.x=i<4?-1.1*k:-.3*k});return{g,h,a,sv,fk,bit,grip}})();
 // 一個動作：k 每格 [位置, 手指的方向]，位置寫 0 是畫面外；arm 手臂往哪個方向伸；cam 用鏡頭的座標
 let hq=[],hp=null;const hv=new T.Vector3(),hd=new T.Vector3(),ha=new T.Vector3(),hw=new T.Vector3(),iq=new T.Quaternion(),
  // 從 p 往 d 走多遠會離開畫面（鏡頭座標）
  leave=(p,d,m)=>{const ty=Math.tan(C.fov*Math.PI/360),tx=ty*C.aspect;for(let t=0;t<1.2;t+=.02){const z=-(p.z+d.z*t);if(z<.12||p.x+d.x*t>tx*z+m||p.y+d.y*t<-ty*z-m)return t}return 1.2};
 const hands=t=>{if(!hp){if(!hq.length||tw)return;hp=hq.shift();hp.t0=t;hp.start?.();mine.g.visible=true}
  const u=Math.min(1,Math.max(0,(t-hp.t0)/hp.d)),n=hp.k.length-1,i=Math.min(n-1,u*n|0),q=u*n-i,k=q*q*(3-2*q),cam=hp.cam,tz=Math.tan(C.fov*Math.PI/360);iq.copy(C.quaternion).invert();
  ha.set(...hp.arm).normalize();if(!cam)ha.applyQuaternion(iq);
  const at=(j,o)=>{const K=hp.k[j],P=K[0]||hp.k[j?j-1:1][0];cam?o.set(P[0]*Math.min(tz*C.aspect,.55),P[1]*tz,P[2]).multiply(new T.Vector3(-P[2],-P[2],1)):C.worldToLocal(o.set(...P));if(!K[0])o.addScaledVector(ha,leave(o,ha,.02)+.24);return o};
  C.updateMatrixWorld();at(i,hv).lerp(at(i+1,hw),k);const A=hp.k[i][1],B=hp.k[i+1][1];hd.set(...A.map((v,j)=>v+(B[j]-v)*k));if(!cam)hd.applyQuaternion(iq);if(hp.wave)hd.applyAxisAngle(hw.set(0,0,1),Math.sin(t*10)*.3);
  // 先在鏡頭座標擺好，再整組貼到鏡頭前
  const len=leave(hv,ha,.12)+.1;mine.g.position.copy(C.position);mine.g.quaternion.copy(C.quaternion);const up=cam?hw.set(0,0,1):hw.set(0,1,0).applyQuaternion(iq);
  const face=(o,d,s)=>{const Z=d.clone().multiplyScalar(s).normalize(),X=up.clone().cross(Z).normalize();o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Z.clone().cross(X),Z))};
  mine.h.position.copy(hv);mine.a.position.copy(hv);face(mine.h,hd,-1);face(mine.a,ha,1);mine.sv.scale.y=len;mine.sv.position.z=.062+len/2;
  hp.on?.forEach(o=>{if(!o.ok&&u>=o.at){o.ok=1;o.f()}});dirty=1;if(u>=1){hp=null;if(!hq.length)mine.g.visible=false}};
 const hand=o=>{if(!still)hq.push(o)},noHand=()=>{hq=[];hp=null;mine.g.visible=false};
const raise=(wave,d=1.7)=>hand({d,cam:1,wave,arm:[.5,-.85,.12],k:[[0,[-.15,1,0]],[[.6,-.36,-.8],[-.12,1,0]],[[.6,-.36,-.8],[-.12,1,0]],[[.6,-.36,-.8],[-.12,1,0]],[0,[-.15,1,0]]],start:()=>{mine.grip(wave?0:.08);mine.fk.visible=false}});
 return{mine,hand,noHand,raise,fed:()=>!hq.length&&!hp,tick:t=>{if(hp||hq.length)hands(t)}}};
/* 別桌的客人：pair() 抽一組長相，guest(長相, 大小) 回傳 person 加上 legs（坐著時藏起來）、cup（手上的杯子）、path。預設看不見，不投影子（手機才跑得動） */
const PAIRS=[[{skin:'#f3c39c',hair:'#33261f',eye:'#3f3226',top:'#4f6f8f',short:1},{skin:'#f8d2b2',hair:'#6b3f2c',eye:'#4a3226',top:'#d9a15a'}],[{skin:'#efc3a0',hair:'#a39f9c',brow:'#7d7876',eye:'#3a3230',top:'#7a6a58',short:1,old:1},{skin:'#f6d0b4',hair:'#77706e',eye:'#4a3a36',top:'#8f6f92'}],[{skin:'#f8d2b2',hair:'#2a2326',eye:'#3a2c2a',top:'#6f9a8a'},{skin:'#f0bf98',hair:'#8a5a3a',eye:'#4a3626',top:'#c9788a'}]];
const pair=()=>PAIRS[rnd(PAIRS.length)],guest=(L,size=1)=>{const o=person({...L,trim:L.top,badge:''}),legs=grp(0,0,0,o.g);cyl(.13,.14,.2,'#3a3f52',0,.68,0,legs).scale.z=.75;[-1,1].forEach(s=>{cyl(.058,.045,.6,'#3a3f52',s*.07,.36,0,legs);box(.085,.06,.19,DK,s*.07,.03,.03,legs,.02)});
  const c=new T.Group();cyl(.03,.026,.1,'#8a4f22',0,1.1,.42,c);o.hold.add(c);c.visible=legs.visible=o.g.visible=false;o.g.scale.setScalar(size);o.legs=legs;o.cup=c;o.path=[];o.g.traverse(q=>{q.castShadow=false});S.add(o.g);return o};
/* 照順序演：play([[開始做的事, 經過 e 秒時回傳 true 就換下一段],…], 做完呼叫)。upto(秒)；move(物件, 從, 到, 幾秒後, 花幾秒, 拋多高, 做完)；stop() 全部取消（跳過時）；on() 正在演 */
const director=()=>{let last=0;
 let q0=[],qt=0,qs=0,fin=null,fly=[];const upto=t=>e=>e>t;
 const run1=t=>{if(!q0.length)return;if(!qs){qs=1;qt=t;q0[0][0]()}else if(q0[0][1](t-qt)){q0.shift();qs=0;if(!q0.length&&fin){const f=fin;fin=null;f()}}dirty=1};
 const move=(o,a,b,at,d=.5,arc=.06,end)=>fly.push({o,a,b,at:last+at,d,arc,end}),flying=t=>{const ends=[];fly=fly.filter(f=>{const e=(t-f.at)/f.d;if(e<0){f.o.position.set(...f.a);return 1}const u=Math.min(1,e),k=u*u*(3-2*u);f.o.position.set(...f.a.map((v,i)=>v+(f.b[i]-v)*k+(i===1?Math.sin(u*Math.PI)*f.arc:0)));if(u===1&&f.end)ends.push(f.end);dirty=1;return u<1});ends.forEach(f=>f())};
 return{upto,move,on:()=>q0.length>0,stop(){q0=[];qs=0;fin=null;fly=[]},play(a,cb){q0=a;qs=0;fin=cb;dirty=1},tick(t){last=t;run1(t);flying(t)}}};
return{SKIES,DAY,town,rain,clock,hand:handOf,pair,guest,director}})();
