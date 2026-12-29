/* 模擬對話的人物。person({ skin, hair, eye, top, trim, badge }) 回傳 { g 整個人, head 頭（點頭、歪頭用）, mood 換心情, tick 每一格呼叫 }
   臉畫在貼住頭的一片曲面上，眨眼、說話、聽不懂都是重畫那張圖 */
function person(o){
 const g=new T.Group(),head=new T.Group(),sk=mat(o.skin,{roughness:.7}),hr=mat(o.hair,{roughness:.62}),tp=mat(o.top),wh=mat('#fdfbf4');
 const turned=(pts,m,p,z=1)=>{const x=put(new T.LatheGeometry(new T.SplineCurve(pts.map(a=>new T.Vector2(...a))).getPoints(40),40),m,0,0,0,p);x.scale.z=z;return x};
 const limb=(a,b,r,s,m,p)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),c=put(new T.CylinderGeometry(s,r,A.distanceTo(B),20),m,0,0,0,p);c.position.copy(A).lerp(B,.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());ball(r,m,...a,p);ball(s,m,...b,p)};
 // 身體：制服、領子、直條、名牌
 // 直條和拉鍊畫在衣服的圖上，才會貼著身體
 const cloth=tex(1024,64,(c,w,h)=>{c.fillStyle=o.top;c.fillRect(0,0,w,h);c.fillStyle=o.trim;[-1,1].forEach(k=>c.fillRect(512+k*92-15,0,30,h));c.fillStyle='#0003';c.fillRect(509,0,6,h)});cloth.wrapS=T.RepeatWrapping;cloth.offset.x=.5;
 turned([[.001,.7],[.14,.7],[.138,.85],[.128,1.0],[.146,1.13],[.158,1.215],[.138,1.275],[.085,1.31],[.044,1.325]],new T.MeshStandardMaterial({map:cloth,roughness:.85}),g,.7);
 cyl(.042,.05,.12,sk,0,1.355,0,g);
 [-1,1].forEach(s=>{const c=box(.075,.03,.014,wh,s*.036,1.305,.078,g,.005);c.rotation.set(-.55,0,s*-.75);
  limb([s*.143,1.232,0],[s*.215,1.03,.03],.05,.041,tp,g);limb([s*.215,1.03,.03],[s*.18,.995,.15],.041,.036,tp,g);limb([s*.18,.995,.15],[s*.14,.985,.22],.028,.025,sk,g);ball(.032,sk,s*.125,.982,.243,g,1,.62,1.15)});
 if(o.badge){const b=box(.075,.04,.008,wh,-.09,1.17,.118,g,.004);b.rotation.x=-.05;const l=pic(.066,.032,tex(264,128,(c)=>{c.fillStyle='#fdfbf4';c.fillRect(0,0,264,128);c.fillStyle='#33404a';c.font='700 74px '+F;c.textAlign='center';c.textBaseline='middle';c.fillText(o.badge,132,68)}),-.09,1.17,.1235,g);l.rotation.x=-.05}
 // 頭
 head.position.set(0,1.372,.008);g.add(head);const Y=.125,R=.128;
 // 往下巴慢慢收窄；臉的那片曲面用同一個形狀
 const slim=q=>{const a=q.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i)/R,d=Math.max(0,-y);a.setX(i,a.getX(i)*(1-.2*d*d));a.setZ(i,a.getZ(i)*(1-.1*d*d))}q.computeVertexNormals();return q};
 put(slim(new T.SphereGeometry(R,56,40)),sk,0,Y,0,head).scale.set(.97,1.06,.96);
 [-1,1].forEach(s=>ball(.024,sk,s*.12,Y-.012,-.002,head,.5,1,.8));
 // 頭髮：一整片罩住頭，正面剪成瀏海，兩側到下巴。a 是繞頭一圈的角度，0 是正面
 const hem=a=>{const k=Math.abs(a),f=1.13+.1*Math.abs(Math.sin(a*3.1+.5))-.06*Math.cos(a*2),t=Math.min(1,Math.max(0,(k-.93)/.16));return f+(2.2-f)*t*t*(3-2*t)};
 const hair=new T.PlaneGeometry(1,1,160,36),hp=hair.attributes.position;
 for(let i=0;i<hp.count;i++){const a=(hp.getX(i))*Math.PI*2,v=.5-hp.getY(i),th=v*hem(a),r=.143+.016*Math.max(0,th-1.2)+.0016*Math.sin(a*26)*Math.min(1,th*1.4)+(Math.abs(a)<1?.004:0);hp.setXYZ(i,Math.sin(a)*Math.sin(th)*r*(th>1.57?1/Math.sqrt(Math.sin(th)):1),Math.cos(th)*r*1.07,Math.cos(a)*Math.sin(th)*r*(th>1.57?1/Math.sqrt(Math.sin(th)):1))}
 hair.computeVertexNormals();hr.side=T.DoubleSide;put(hair,hr,0,Y+.006,-.004,head);
 // 臉
 const W=512,H=512,t=tex(W,H,()=>{}),face=new T.Mesh(slim(new T.SphereGeometry(R*1.01,40,40,Math.PI/2-.85,1.7,Math.PI/2-.72,1.6)),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
 face.position.set(0,Y,.002);face.scale.set(.97,1.06,.96);head.add(face);
 let mood='smile',now='';
 const draw=(blink,open)=>{const k=mood+blink+open;if(k===now)return;now=k;dirty=1;const c=t.image.getContext('2d'),q=mood==='puzzled';c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.translate(256,262);c.scale(1.24,1.24);c.translate(-256,-286);c.lineCap=c.lineJoin='round';
  [-1,1].forEach(s=>{const x=256+s*78,y=246;
   c.fillStyle='#f0857466';c.beginPath();c.ellipse(256+s*112,316,30,17,0,0,7);c.fill();
   c.strokeStyle=o.brow||o.hair;c.lineWidth=9;c.beginPath();const up=q?(s>0?-20:6):0;c.moveTo(x-s*30,y-54+up+(q?8:0));c.quadraticCurveTo(x+s*4,y-66+up,x+s*36,y-54+up);c.stroke();
   c.strokeStyle='#2e2226';
   if(blink){c.lineWidth=9;c.beginPath();c.moveTo(x-28,y+4);c.quadraticCurveTo(x,y+18,x+28,y+4);c.stroke()}
   else{c.fillStyle='#fff';c.beginPath();c.ellipse(x,y,28,35,0,0,7);c.fill();c.fillStyle=o.eye;c.beginPath();c.ellipse(x,y+2,21,30,0,0,7);c.fill();c.fillStyle='#2e2226';c.beginPath();c.ellipse(x,y+4,12,18,0,0,7);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(x+8,y-12,8,0,7);c.arc(x-8,y+16,4,0,7);c.fill();
    c.lineWidth=11;c.beginPath();c.moveTo(x-s*26,y-22);c.quadraticCurveTo(x+s*4,y-46,x+s*32,y-18);c.lineTo(x+s*40,y-24);c.stroke()}});
  c.strokeStyle='#d99a7c';c.lineWidth=7;c.beginPath();c.moveTo(250,304);c.quadraticCurveTo(256,310,263,304);c.stroke();
  if(open){c.fillStyle='#a8433f';c.beginPath();c.ellipse(256,358,open>1?24:20,open>1?20:11,0,0,7);c.fill();c.fillStyle='#ef8f86';c.beginPath();c.ellipse(256,open>1?368:362,open>1?14:12,open>1?8:5,0,0,7);c.fill()}
  else{c.strokeStyle='#a8433f';c.lineWidth=8;c.beginPath();if(q){c.moveTo(238,362);c.quadraticCurveTo(256,350,274,362)}else{c.moveTo(226,346);c.quadraticCurveTo(256,374,286,346)}c.stroke()}
  t.needsUpdate=true};
 draw(0,0);
 return{g,head,mood:m=>{mood=m;draw(0,0)},tick(s,talking){const b=s%4.3<.13||s%11.7<.12;draw(b?1:0,talking?[1,2,0,2,1,0][(s*9|0)%6]:0);g.position.y=Math.sin(s*1.6)*.003;g.rotation.z=Math.sin(s*.8)*.006}};
}
