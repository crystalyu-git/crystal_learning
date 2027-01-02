/* 模擬對話的人物。person({ skin, hair, eye, top, trim, badge, short 短髮, old 年長 }) 回傳 { g 整個人, up 上半身, head 頭（點頭、歪頭用）, mood 換心情（smile、puzzled、happy、sorry）, pose 換手勢, look 轉頭, bow 鞠躬, hold 手上的東西, tick 每一格呼叫 }
   臉畫在貼住頭的一片曲面上，眨眼、說話、聽不懂都是重畫那張圖 */
function person(o){
 const all=new T.Group(),up=new T.Group(),g=new T.Group(),head=new T.Group(),sk=mat(o.skin,{roughness:.7}),hr=mat(o.hair,{roughness:.62}),tp=mat(o.top),wh=mat('#fdfbf4');
 const turned=(pts,m,p,z=1)=>{const x=put(new T.LatheGeometry(new T.SplineCurve(pts.map(a=>new T.Vector2(...a))).getPoints(40),40),m,0,0,0,p);x.scale.z=z;return x};
 up.position.y=.75;g.position.y=-.75;up.add(g);all.add(up);
 // 手臂的一節：兩端可以隨時改位置
 const Y1=new T.Vector3(0,1,0),A=new T.Vector3(),V=new T.Vector3();
 const limb=(r,s,m,p)=>{const c=put(new T.CylinderGeometry(s,r,1,20),m,0,0,0,p),e=[ball(r,m,0,0,0,p),ball(s,m,0,0,0,p)];return(a,b)=>{A.set(...a);V.set(...b);e[0].position.copy(A);e[1].position.copy(V);V.sub(A);const l=V.length();c.position.copy(A).addScaledVector(V,.5);c.scale.y=l;c.quaternion.setFromUnitVectors(Y1,V.divideScalar(l))}};
 // 手勢：手肘、袖口、手腕、手，x 是往外。只給手肘和手的，中間自己算
 const mid=(e,h)=>[e,e.map((v,i)=>v+(h[i]-v)*.55),e.map((v,i)=>v+(h[i]-v)*.88),h],REST=[[.215,1.03,.03],[.18,.995,.15],[.14,.985,.22],[.125,.982,.243]];
 const POSE={rest:[REST,REST],phone:[mid([.245,1.16,.1],[.158,1.42,.06]),REST],carry:[mid([.225,1.0,.04],[.15,1.02,.31]),mid([.225,1.0,.04],[.15,1.02,.31])],reach:[mid([.2,1.04,.13],[.14,.93,.4]),mid([.2,1.04,.13],[.14,.93,.4])],write:[mid([.2,1.02,.08],[.055,1.06,.25]),mid([.21,1.03,.06],[.015,1.1,.27])],
  right:[mid([.27,1.09,.05],[.4,1.17,.2]),REST],left:[REST,mid([.27,1.09,.05],[.4,1.17,.2])],give:[mid([.2,1.05,.13],[.05,1.03,.41]),mid([.2,1.05,.13],[.05,1.03,.41])]};
 const arms=[];
 // 身體：制服、領子、直條、名牌
 // 直條和拉鍊畫在衣服的圖上，才會貼著身體
 const cloth=tex(1024,64,(c,w,h)=>{c.fillStyle=o.top;c.fillRect(0,0,w,h);c.fillStyle=o.trim;[-1,1].forEach(k=>c.fillRect(512+k*92-15,0,30,h));c.fillStyle='#0003';c.fillRect(509,0,6,h)});cloth.wrapS=T.RepeatWrapping;cloth.offset.x=.5;
 turned([[.001,.7],[.14,.7],[.138,.85],[.128,1.0],[.146,1.13],[.158,1.215],[.138,1.275],[.085,1.31],[.044,1.325]],new T.MeshStandardMaterial({map:cloth,roughness:.85}),g,.7);
 cyl(.042,.05,.12,sk,0,1.355,0,g);
 [-1,1].forEach(s=>{const c=box(.075,.03,.014,wh,s*.036,1.305,.078,g,.005);c.rotation.set(-.55,0,s*-.75);
  const L=[limb(.05,.041,tp,g),limb(.041,.036,tp,g),limb(.028,.025,sk,g)],hand=ball(.032,sk,0,0,0,g,1,.62,1.15),now=REST.map(a=>[...a]);
  arms.push({s,now,hand,set(){const q=now.map(([x,y,z])=>[s*x,y,z]);L[0]([s*.143,1.232,0],q[0]);L[1](q[0],q[1]);L[2](q[1],q[2]);hand.position.set(...q[3])}});arms[arms.length-1].set()});
 const hold=new T.Group();g.add(hold);let pose='rest',look=0,bowT=-9,clock=0,lastS=0;
 if(o.badge){const b=box(.075,.04,.008,wh,-.09,1.17,.118,g,.004);b.rotation.x=-.05;const l=pic(.066,.032,tex(264,128,(c)=>{c.fillStyle='#fdfbf4';c.fillRect(0,0,264,128);c.fillStyle='#33404a';c.font=`700 ${o.badge.length>3?56:74}px `+F;c.textAlign='center';c.textBaseline='middle';c.fillText(o.badge,132,68)}),-.09,1.17,.1235,g);l.rotation.x=-.05}
 // 頭
 head.position.set(0,1.372,.008);g.add(head);const Y=.125,R=.128;
 // 往下巴慢慢收窄；臉的那片曲面用同一個形狀
 const slim=q=>{const a=q.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i)/R,d=Math.max(0,-y);a.setX(i,a.getX(i)*(1-.2*d*d));a.setZ(i,a.getZ(i)*(1-.1*d*d))}q.computeVertexNormals();return q};
 put(slim(new T.SphereGeometry(R,56,40)),sk,0,Y,0,head).scale.set(.97,1.06,.96);
 [-1,1].forEach(s=>ball(.024,sk,s*.12,Y-.012,-.002,head,.5,1,.8));
 // 頭髮：一整片罩住頭，正面剪成瀏海，兩側到下巴。a 是繞頭一圈的角度，0 是正面
 const hem=a=>{const k=Math.abs(a);if(o.short){const q=(u,v)=>{const e=Math.min(1,Math.max(0,(k-u)/(v-u)));return e*e*(3-2*e)},f=(o.old?1.0:1.04)+.06*Math.sin(a*(o.old?2:4)+.9);return f+(1.6-f)*q(.72,1.3)-.1*q(1.35,1.7)+.5*q(1.8,2.4)}const f=1.13+.1*Math.abs(Math.sin(a*3.1+.5))-.06*Math.cos(a*2),t=Math.min(1,Math.max(0,(k-.93)/.16));return f+(2.2-f)*t*t*(3-2*t)};
 const hair=new T.PlaneGeometry(1,1,160,36),hp=hair.attributes.position;
 for(let i=0;i<hp.count;i++){const a=(hp.getX(i))*Math.PI*2,v=.5-hp.getY(i),th=v*hem(a),r=(o.short?.138:.143)+(o.short?-.004:.016)*Math.max(0,th-1.2)+.0016*Math.sin(a*26)*Math.min(1,th*1.4)+(Math.abs(a)<1?.004:0);hp.setXYZ(i,Math.sin(a)*Math.sin(th)*r*(th>1.57?1/Math.sqrt(Math.sin(th)):1),Math.cos(th)*r*1.07,Math.cos(a)*Math.sin(th)*r*(th>1.57?1/Math.sqrt(Math.sin(th)):1))}
 hair.computeVertexNormals();hr.side=T.DoubleSide;put(hair,hr,0,Y+.006,-.004,head);
 // 臉
 const W=512,H=512,t=tex(W,H,()=>{}),face=new T.Mesh(slim(new T.SphereGeometry(R*1.01,40,40,Math.PI/2-.85,1.7,Math.PI/2-.72,1.6)),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
 face.position.set(0,Y,.002);face.scale.set(.97,1.06,.96);head.add(face);
 let mood='smile',now='';
 const draw=(blink,open)=>{const k=mood+blink+open;if(k===now)return;now=k;dirty=1;const c=t.image.getContext('2d'),q=mood==='puzzled',hp=mood==='happy',sr=mood==='sorry';c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.translate(256,262);c.scale(1.24,1.24);c.translate(-256,-286);c.lineCap=c.lineJoin='round';
  [-1,1].forEach(s=>{const x=256+s*78,y=246;
   c.fillStyle='#f0857466';c.beginPath();c.ellipse(256+s*112,316,30,17,0,0,7);c.fill();
   c.strokeStyle=o.brow||o.hair;c.lineWidth=o.short?13:9;c.beginPath();const u=q?(s>0?-20:6):hp?-8:0,sl=sr?16:0;c.moveTo(x-s*30,y-54+u+(q?8:0)-sl);c.quadraticCurveTo(x+s*4,y-66+u,x+s*36,y-54+u+sl);c.stroke();
   c.strokeStyle='#2e2226';
   if(hp){c.lineWidth=10;c.beginPath();c.moveTo(x-28,y+12);c.quadraticCurveTo(x,y-24,x+28,y+12);c.stroke()}
   else if(blink){c.lineWidth=9;c.beginPath();c.moveTo(x-28,y+4);c.quadraticCurveTo(x,y+18,x+28,y+4);c.stroke()}
   else{c.fillStyle='#fff';c.beginPath();c.ellipse(x,y,28,35,0,0,7);c.fill();c.fillStyle=o.eye;c.beginPath();c.ellipse(x,y+2,21,30,0,0,7);c.fill();c.fillStyle='#2e2226';c.beginPath();c.ellipse(x,y+4,12,18,0,0,7);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(x+8,y-12,8,0,7);c.arc(x-8,y+16,4,0,7);c.fill();
    c.lineWidth=o.short?8:11;c.beginPath();c.moveTo(x-s*26,y-22);c.quadraticCurveTo(x+s*4,y-46,x+s*32,y-18);if(!o.short)c.lineTo(x+s*40,y-24);c.stroke()}
   if(o.old){c.strokeStyle='#b9805f88';c.lineWidth=5;c.beginPath();c.moveTo(256+s*52,312);c.quadraticCurveTo(256+s*70,332,256+s*62,356);c.moveTo(x+s*40,y+4);c.lineTo(x+s*54,y-4);c.moveTo(x+s*40,y+14);c.lineTo(x+s*54,y+18);c.stroke();c.strokeStyle='#4a4048';c.lineWidth=6;c.beginPath();c.roundRect(x-46,y-34,92,80,30);c.stroke();if(s>0){c.beginPath();c.moveTo(224,y-4);c.quadraticCurveTo(256,y-16,288,y-4);c.stroke()}}});
  c.strokeStyle='#d99a7c';c.lineWidth=7;c.beginPath();c.moveTo(250,304);c.quadraticCurveTo(256,310,263,304);c.stroke();
  if(open){c.fillStyle='#a8433f';c.beginPath();c.ellipse(256,358,open>1?24:20,open>1?20:11,0,0,7);c.fill();c.fillStyle='#ef8f86';c.beginPath();c.ellipse(256,open>1?368:362,open>1?14:12,open>1?8:5,0,0,7);c.fill()}
  else{c.strokeStyle='#a8433f';c.lineWidth=8;c.beginPath();if(q||sr){c.moveTo(238,362);c.quadraticCurveTo(256,350,274,362)}else{c.moveTo(226,346);c.quadraticCurveTo(256,374,286,346)}c.stroke()}
  t.needsUpdate=true};
 draw(0,0);
 return{g:all,up,head,hold,hand:i=>arms[i].hand.position,mood:m=>{mood=m;draw(0,0)},pose:p=>{pose=p;dirty=1},look:a=>{look=a;dirty=1},bow:()=>{bowT=clock;dirty=1},tick(s,talking){const dt=Math.min(.05,Math.max(0,s-lastS));lastS=clock=s;
  const k=Math.min(1,dt*9),to=POSE[pose];arms.forEach((a,i)=>{let mv=0;a.now.forEach((q,j)=>q.forEach((v,n)=>{let w=to[i][j][n];if(pose==='write'&&i===1&&j>1)w+=(n===0?Math.sin(s*13)*.012:n===1?Math.sin(s*9)*.006:0);const d=w-v;if(Math.abs(d)>.0004){q[n]=v+d*k;mv=1}}));if(mv){a.set();dirty=1}});
  const e=s-bowT,bw=e<0||e>1.7?0:e<.4?e/.4:e<1?1:(1.7-e)/.7,r=bw*bw*(3-2*bw)*.42;if(up.rotation.x!==r){up.rotation.x=r;dirty=1}const hd=look-head.rotation.y;if(Math.abs(hd)>.002){head.rotation.y+=hd*Math.min(1,dt*6);dirty=1}
  const b=s%4.3<.13||s%11.7<.12;draw(b?1:0,talking?[1,2,0,2,1,0][(s*9|0)%6]:0);all.position.y=Math.sin(s*1.6)*.003;all.rotation.z=Math.sin(s*.8)*.006}};
}
