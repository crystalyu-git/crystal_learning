// 第一間：深夜の部屋
{
const fresh=()=>({n:(()=>{for(;;){const a=mix([1,2,3,4,5,6,7,8,9]).slice(0,4);if(a[0]>1&&a[3]>3&&a[3]<9)return a}})(),time:(9+rnd(3))*60+rnd(2)*30,clk:rnd(4),stove:rnd(2),order:mix([0,1,2,3]),day:[21,23,24,25,26][rnd(5)],seq:rnd(2),books:mix([0,1,2,3,4,5,6]),bk:rnd(3),bi:1+rnd(5),tea:rnd(4),ac:rnd(6),cat:rnd(3),talk:rnd(2),
 got:[0,0,0,0],bag:[],done:{},notes:{},seen:{},words:{},hints:0,t:0});
ROOMS.push({id:'1',title:'深夜の部屋',key:'escape_room2',voice:'voice/escape-1.json',fresh,build(){
// 地板與底座
box(4.36,.2,4.36,'#8a6a9c',-.09,-.13,-.09,S,.04);
const wood=tex(512,1024,(g,w,h)=>{for(let i=0;i<5;i++)for(let j=0;j<4;j++){g.fillStyle=['#c08a5c','#b67f52','#c99466','#ad774c'][(i*3+j*2)%4];g.fillRect(i*103,j*256-(i%2)*128,101,254);g.fillRect(i*103,3*256+128,101,130);g.strokeStyle='#8a5a3444';for(let k=0;k<5;k++){g.beginPath();g.moveTo(i*103+12+k*18,j*256);g.lineTo(i*103+15+k*18,j*256+250);g.stroke()}}});
const tatami=tex(1024,1400,(g,w,h)=>{g.fillStyle='#b9b878';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=5){g.fillStyle=y%10?'#a5a765':'#c6c488';g.fillRect(0,y,w,2)}
 const m=(x,y,a,b,v)=>{g.fillStyle='#3f5a4a';v?(g.fillRect(x,y,22,b),g.fillRect(x+a-22,y,22,b)):(g.fillRect(x,y,a,22),g.fillRect(x,y+b-22,a,22));g.strokeStyle='#5d5f38';g.lineWidth=4;g.strokeRect(x,y,a,b)};
 m(0,0,512,933,1);m(512,0,512,933,1);m(0,933,1024,467,0)});
const fl=(w,d,t,x,z,y)=>{const o=pic(w,d,t,x,y,z);o.rotation.x=-Math.PI/2};
fl(1.1,4,wood,-1.45,0,-.02);box(2.9,.05,4,'#8c8a50',.55,-.02,0,S,.005);fl(2.9,4,tatami,.55,0,.007);
box(.88,.02,1.05,'#8d8a9c',-1.56,-.018,1.47,S,.005);
// 牆：後牆有窗、左牆有門
const W='#e9dcc6',H=2.7;
const wall=(w,h,x,y,p)=>box(w,h,.16,W,x,y,-.08,p,.006);
const B=new T.Group();B.position.z=-2;S.add(B);
wall(1.62,H,-1.35,H/2,B);wall(.8,H,1.6,H/2,B);wall(1.76,.62,.33,.31,B);wall(1.76,.38,.33,H-.19,B);
const L=new T.Group();L.position.x=-2;L.rotation.y=Math.PI/2;S.add(L);           // 區域座標 x = -世界 z
wall(.12,H,-1.94,H/2,L);wall(3.0,H,.5,H/2,L);wall(.88,.62,-1.44,H-.31,L);
box(4,.09,.03,'#8b5e3f',0,.05,.012,B,.01);box(3,.09,.03,'#8b5e3f',.5,.05,.012,L,.01);
box(4,.05,.04,'#8b5e3f',0,2.2,.012,B,.01).visible=false;

// 窗外
const town=tex(900,900,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#1c2560');s.addColorStop(.6,'#56479a');s.addColorStop(1,'#c26a92');g.fillStyle=s;g.fillRect(0,0,w,h);
 g.fillStyle='#fff3cf';g.beginPath();g.arc(660,170,62,0,7);g.fill();
 for(let i=0;i<40;i++)g.fillRect(i*271%w,i*97%380,3,3);
 [[0,430,210,'#2b2a63'],[190,330,190,'#232257'],[520,480,170,'#2b2a63'],[660,380,240,'#201e4e']].forEach(([x,y,a,c],k)=>{g.fillStyle=c;g.fillRect(x,y,a,h);for(let i=0;i<4;i++)for(let j=0;j<9;j++)if((i*5+j*3+k)%4<2){g.fillStyle=(i+j)%3?'#ffcf7a':'#ffe9b8';g.fillRect(x+22+i*a/4.6,y+34+j*56,20,28)}});
 g.shadowColor='#ff4d6d';g.shadowBlur=40;g.fillStyle='#e8304f';g.fillRect(392,390,104,430);g.shadowBlur=0;g.fillStyle='#fff';g.font='700 84px '+F;g.textAlign='center';[...'ラーメン'].forEach((c,i)=>{if(c==='ー'){g.fillRect(439,512+i*0+20,11,66)}else g.fillText(c,444,482+i*100)})});
pic(1.8,1.74,town,.33,1.47,-.14,B,1);
const fr='#f7f1e6';[[1.8,.06,.33,.62],[1.8,.06,.33,2.32],[.06,1.7,-.54,1.47],[.06,1.7,1.2,1.47],[.05,1.7,.33,1.47]].forEach(a=>box(a[0],a[1],.08,fr,a[2],a[3],-.03,B,.01));
box(1.94,.05,.16,fr,.33,.6,.05,B,.015);
// 窗簾
cyl(.018,.018,2.2,'#7b5237',.33,2.42,.1,B).rotation.z=Math.PI/2;
const cloth=new T.PlaneGeometry(1,1.95,90,1);{const p=cloth.attributes.position;for(let i=0;i<p.count;i++){p.setZ(i,Math.sin((p.getX(i)+.5)*44)*.04);p.setX(i,p.getX(i)+.5)}cloth.computeVertexNormals()}
const cm=mat('#e07a62',{side:T.DoubleSide}),cu=[-1,1].map(s=>{const o=put(cloth,cm,.33+s*1.02,1.43,.1,B);return[o,-s]});
const drape=k=>cu.forEach(([o,s])=>o.scale.x=s*(.25+.78*k));
const KN='〇一二三四五六七八九',num=pic(1,1,tex(400,400,()=>{}),.33,1.5,.19,B,1),redraw=(m,f)=>{const c=m.material.map.image,g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);f(g);m.material.map.needsUpdate=true};
const drawNum=()=>redraw(num,g=>{g.fillStyle='#ffc2b5';g.shadowColor='#ff4a2e';g.shadowBlur=46;g.font='700 290px '+F;g.textAlign='center';for(let i=0;i<3;i++)g.fillText(KN[G.n[0]],200,300);g.shadowBlur=0});
Object.assign(num.material,{transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});num.receiveShadow=false;
// 冷氣、月曆、垃圾分類表、時鐘
tag('ac',box(.82,.26,.22,'#fbf7ef',-1.2,2.36,.12,B,.05));box(.7,.02,.02,'#8d86a0',-1.2,2.27,.235,B,.004);const acl=box(.05,.02,.01,glow('#ff8a5c'),-.88,2.4,.235,B,.003);const slip=box(.2,.012,.15,'#8db8f0',-1.1,2.5,.14,B,.004);
const cal=pic(.46,.6,tex(460,600,g=>{g.fillStyle='#fffdf6';g.fillRect(0,0,460,600);g.fillStyle='#d8503d';g.fillRect(0,0,460,130);g.fillStyle='#fff';g.font='700 84px '+F;g.textAlign='center';g.fillText('十二月',230,96);g.font='700 32px '+F;[...'日月火水木金土'].forEach((c,i)=>{g.fillStyle=i?(i>5?'#3a6fb8':'#443'):'#d8503d';g.fillText(c,46+i*61,185)});for(let i=0;i<31;i++){const k=i+2;g.fillStyle=k%7?'#443':'#d8503d';g.fillText(i+1,46+k%7*61,250+(k/7|0)*68)}}),1.61,1.6,.015,B);tag('cal',cal);const calBase=document.createElement('canvas');calBase.width=460;calBase.height=600;calBase.getContext('2d').drawImage(cal.material.map.image,0,0);
const drawCal=()=>redraw(cal,g=>{g.drawImage(calBase,0,0);const k=G.day+1;g.strokeStyle='#d8503d';g.lineWidth=7;g.beginPath();g.arc(46+k%7*61,239+(k/7|0)*68,31,0,7);g.stroke()});
const post=pic(.52,.655,tex(620,780,g=>{g.fillStyle='#f4fbff';g.fillRect(0,0,620,780);g.fillStyle='#2f7f86';g.fillRect(0,0,620,130);g.textAlign='center';g.fillStyle='#fff';g.font='700 74px '+F;g.fillText('ゴミの日',310,90);[['月・木','燃えるゴミ','#e58a3c'],['水','プラスチック','#4b86c9'],['金','ビン・カン','#5ba36b'],['土','古紙','#9a78b8']].forEach(([a,b,c],i)=>{g.fillStyle=c;g.fillRect(28,160+i*150,170,125);g.fillStyle='#fff';g.font='700 48px '+F;g.fillText(a,113,238+i*150);g.fillStyle='#333';g.fillText(b,400,238+i*150)})}),-1.09,1.6,.015,B);tag('post',post);

// 門
const D=tag('door',new T.Group());D.position.set(-1.86,0,-.06);L.add(D);
box(.84,2.08,.06,'#3f7f86',.42,1.045,0,D,.015);box(.6,.75,.02,'#4b939a',.42,1.52,.035,D,.01);box(.6,.6,.02,'#4b939a',.42,.5,.035,D,.01);
box(.13,.24,.05,'#e6e1ea',.7,1.02,.05,D,.02);box(.09,.05,.02,glow('#8effc4'),.7,1.09,.075,D,.005);cyl(.02,.02,.16,'#d8d2de',.68,.84,.08,D).rotation.z=Math.PI/2;
{const c=new T.Group();c.position.set(-1.44,0,-.2);L.add(c);box(5,.06,2.2,'#8a7f98',0,-.03,-1.1,c,.01);box(5,2.8,.1,'#e6d7c0',0,1.4,-2.2,c,.01);box(5,.08,2.2,'#d8c8b2',0,2.6,-1.1,c,.01);
 box(1.02,2.12,.06,'#7b5237',0,1.06,-2.13,c,.01);box(.88,2.02,.06,'#c2513f',0,1.02,-2.1,c,.012);cyl(.03,.03,.05,'#f0c35a',.32,1,-2.05,c).rotation.x=Math.PI/2;
 pic(.34,.2,tex(340,200,g=>{g.fillStyle='#fff8e8';g.fillRect(0,0,340,200);g.fillStyle='#2c2548';g.font='700 120px '+F;g.textAlign='center';g.fillText('203',170,143)}),0,1.6,-2.06,c);box(.5,.05,.16,glow('#ffe9b8'),0,2.5,-1.3,c,.01);c.traverse(o=>o.castShadow=false)}
[-1.89,-.99].forEach(x=>box(.05,2.1,.2,'#7b5237',x,1.05,-.06,L,.01));box(.95,.05,.2,'#7b5237',-1.44,2.1,-.06,L,.01);
[-.08,.08].forEach(d=>{const s=box(.24,.07,.1,'#f0573f',-1.5,.03,1.5+d,S,.035);box(.12,.05,.1,'#fff',-1.46,.07,1.5+d,S,.025)});
// 對講機
tag('phone',box(.17,.24,.04,'#fbf7ef',-.75,1.45,.025,L,.02));box(.11,.08,.01,glow('#8fd6ff'),-.75,1.5,.048,L,.003);

// 廚房
ao(-1.7,.05,.62,1.35);
box(1.3,.78,.55,'#f1e4d0',-.05,.41,.29,L,.015);[-.38,.05,.45].forEach((x,i)=>{box(.4,.6,.02,'#d99b6c',x-.03,.4,.575,L,.012);box(.14,.02,.03,'#5b3d2a',x-.03,.64,.595,L,.008)});
box(1.36,.05,.6,'#c9c5d2',-.05,.83,.3,L,.015);box(.42,.02,.36,'#6f6a80',.32,.852,.31,L,.008);cyl(.015,.015,.24,'#eee',.32,.97,.08,L);cyl(.015,.015,.15,'#eee',.32,1.09,.15,L).rotation.x=Math.PI/2;
box(.42,.03,.38,'#2e2a3c',-.42,.865,.31,L,.01);
{const k=new T.Group();k.position.set(-.42,.88,.31);L.add(k);ball(.13,'#e3b23c',0,.1,0,k,1,.85,1);tag('kettle',k);cyl(.03,.03,.03,'#5b3d2a',0,.22,0,k);const h=put(new T.TorusGeometry(.1,.013,10,24,Math.PI),'#5b3d2a',0,.15,0,k);const s=cyl(.018,.03,.13,'#e3b23c',.14,.13,0,k);s.rotation.z=-.8}
box(1.3,.45,.32,'#d99b6c',-.05,1.95,.17,L,.015);[-.32,.02,.36].forEach(x=>box(.31,.38,.02,'#e6ad7e',x-.07,1.95,.335,L,.01));
box(1.0,.02,.05,glow('#ffe2a8'),-.05,1.715,.2,L,.005);
// 冰箱
ao(-1.66,-1.2,.68,.68);
const fg=tag('fridge',new T.Group());fg.position.set(1.17,0,.34);L.add(fg);
box(.66,1.05,.62,'#a9d8cf',0,.56,0,fg,.06);box(.66,.5,.62,'#a9d8cf',0,1.35,0,fg,.06);
box(.035,.36,.04,'#fff',-.25,.82,.325,fg,.015);box(.035,.2,.04,'#fff',-.25,1.3,.325,fg,.015);
tag('oven',box(.52,.3,.4,'#f8f3ea',0,1.76,-.02,fg,.03));tag('oven',box(.3,.2,.01,'#3b3550',-.07,1.76,.183,fg,.004));box(.09,.05,.01,glow('#ff9d5c'),.17,1.82,.183,fg,.003);
const memo=pic(.27,.27,tex(256,256,g=>{g.fillStyle='#ffe066';g.fillRect(0,0,256,256);g.fillStyle='#4a3522';g.font='700 34px '+F;['おかえり！','赤い数字が','見たかったら','…'].forEach((s,i)=>g.fillText(s,22,62+i*52))}),.08,.92,.318,fg);memo.rotation.z=-.06;ball(.022,'#e0503c',.08,1.04,.325,fg);
ball(.022,'#4b86c9',.17,1.44,.315,fg);ball(.022,'#e58a3c',.05,1.36,.315,fg);

// 矮櫃、書、收音機、盆栽
ao(.33,-1.78,1.5,.42);
box(1.5,.04,.36,'#a86f45',.33,.5,.22,B,.01);box(1.5,.04,.36,'#a86f45',.33,.05,.22,B,.01);[-.4,.33,1.06].forEach(x=>box(.04,.48,.36,'#a86f45',x,.27,.22,B,.01));
const BC=['#d8503d','#f0c35a','#4b86c9','#f8f2e6','#7a5aa0','#4f9468','#332d42'],bms=[0,1,2,3,4,5,6].map(i=>tag('shelf',box(.075,.3+i%3*.04,.24,mat('#fff'),-.32+i*.085,.23+i%3*.02,.25,B,.008)));
const drawBooks=()=>bms.forEach((b,i)=>b.material.color.copy(col(BC[G.books[i]])));
box(.28,.26,.26,'#e6c79a',.55,.21,.24,B,.02);tag('chest',box(.32,.27,.28,'#d8503d',.86,.21,.25,B,.03));tag('chest',box(.09,.09,.03,'#f0c35a',.86,.22,.4,B,.012));
ao(1.68,-1.66,.34,.34);cyl(.17,.13,.28,'#f4ead8',1.68,.15,-1.66);cyl(.155,.155,.02,'#4a3226',1.68,.285,-1.66);
for(let i=0;i<11;i++){const a=i*2.4,l=.45+i%4*.13,g=new T.SphereGeometry(1,14,10);const o=put(g,i%2?'#4f9468':'#3c7d58',1.68+Math.cos(a)*.13,.3+l*.75,-1.66+Math.sin(a)*.13);o.scale.set(.075,l*.55,.02);o.rotation.set(Math.sin(a)*.4,-a,-Math.cos(a)*.4)}

// 暖桌
const K=tag('table',new T.Group());K.position.set(.85,0,.38);S.add(K);ao(.85,.38,1.55,1.55);
{const g=new T.PlaneGeometry(1.7,1.7,70,70),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),m=Math.max(Math.abs(x),Math.abs(y)),t=Math.max(0,(m-.47)/.38);p.setZ(i,t<=0?.4:.4-.375*Math.pow(t,.62)+Math.sin((x+y)*15)*.012*t+Math.sin((x-y)*19)*.01*t)}g.computeVertexNormals();
 const q=put(g,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.95,map:tex(680,680,g=>{for(let i=0;i<10;i++)for(let j=0;j<10;j++){g.fillStyle=['#c94f4a','#e58a5c','#f3d9b0','#b43e4c'][(i+j*3)%4];g.fillRect(i*68,j*68,68,68);g.fillStyle='#fff4';g.beginPath();g.arc(i*68+34,j*68+34,9,0,7);g.fill()}})}),0,0,0,K);q.rotation.x=-Math.PI/2}
box(1.05,.05,1.05,'#b5794a',0,.435,0,K,.022);
cyl(.17,.1,.09,'#3f7f86',.2,.505,-.2,K);[[0,0,0],[.09,0,.03],[-.08,0,.05],[.01,0,-.09],[.02,.07,.01]].forEach(a=>ball(.058,'#f59a2e',.2+a[0],.56+a[1],-.2+a[2],K,1,.85,1));
const cup=[cyl(.05,.042,.11,'#f4ead8',-.25,.515,.12,K),cyl(.043,.043,.004,'#7b9a4a',-.25,.568,.12,K)];
const rc=tag('cat',new T.Group());rc.position.set(.52,.125,1.45);rc.rotation.y=.5;S.add(rc);box(.09,.03,.28,'#413a55',0,0,0,rc,.012);box(.03,.01,.03,'#e0503c',0,.018,-.09,rc,.004);
{const b=box(.3,.03,.22,'#fff8e8',-.2,.475,-.24,K,.008);b.rotation.y=.35}
// 坐墊和貓
[[-.3,.5,.2],[.7,1.62,-.12]].forEach(([x,z,r],i)=>{const o=box(.56,.1,.56,i?'#2f7f86':'#e3b23c',x,.06,z,S,.045);o.rotation.y=r;ao(x,z,.56,.56)});
const cat=tag('cat',new T.Group());{const c=cat;c.position.set(.7,.11,1.62);c.rotation.y=.5;S.add(c);const w='#fbf3e6',o='#e8954a',k='#4a3f4c';
 ball(.2,w,0,.09,0,c,1.1,.62,.88);ball(.12,o,-.09,.14,-.03,c,1,.65,1);ball(.08,k,.08,.16,-.07,c,1,.6,1);
 ball(.115,w,.13,.12,.13,c,1,.86,.94);ball(.05,o,.17,.19,.11,c,1,.5,1);
 [[.075,o],[.19,k]].forEach(([x,m])=>{const e=put(new T.ConeGeometry(.038,.075,4),m,x,.215,.11,c)});
 const t=put(new T.TorusGeometry(.19,.032,12,30,2.6),o,-.02,.05,.02,c);t.rotation.x=-Math.PI/2;t.rotation.z=1.2+1.5;
 [[.09,.225],[.17,.222]].forEach(([x,z])=>{const e=put(new T.TorusGeometry(.017,.004,6,12,Math.PI),k,x,.115,z,c);e.rotation.z=Math.PI});ball(.01,'#e8837a',.13,.1,.238,c)}
// 垃圾桶
const TC=['#e58a3c','#4b86c9','#5ba36b','#9a78b8'];ao(1.62,1.62,.62,.62);
TC.forEach((c,i)=>{const x=1.47+i%2*.31,z=1.47+(i>>1)*.31;tag('bins',box(.27,.32,.27,c,x,.17,z,S,.03));tag('bins',box(.29,.04,.29,'#f8f2e6',x,.35,z,S,.015))});
// 吊燈
const P=[.85,1.92,.38];
cyl(.07,.07,.03,'#f7f1e6',.85,2.68,.38).castShadow=false;cyl(.008,.008,.62,'#33283f',.85,2.35,.38).castShadow=false;
const shade=tag('lamp',cyl(.07,.34,.2,mat('#f6e3bd',{side:T.DoubleSide,emissive:col('#ffa63d'),emissiveIntensity:1.1}),P[0],2.03,P[2],S,1));shade.castShadow=false;
const bulb=ball(.085,glow('#fff1c9'),P[0],1.96,P[2]);bulb.castShadow=false;
cyl(.004,.004,.3,'#fff',P[0],1.76,P[2]).castShadow=false;ball(.02,'#e0503c',P[0],1.6,P[2]).castShadow=false;

// 右牆：壁櫥；前牆：外套、畫、時鐘。只給站在裡面的人看，不擋光
const RW=new T.Group();RW.position.x=2;RW.rotation.y=-Math.PI/2;S.add(RW);wall(4.2,H,0,H/2,RW);box(4,.09,.03,'#8b5e3f',0,.05,.012,RW,.01);
const FW=new T.Group();FW.position.z=2;FW.rotation.y=Math.PI;S.add(FW);wall(4.2,H,0,H/2,FW);box(4,.09,.03,'#8b5e3f',0,.05,.012,FW,.01);
box(4.3,.1,4.3,'#efe4d2',0,H+.05,0,S,.01);[-1.2,0,1.2].forEach(x=>box(.07,.05,4,'#a87850',x,H-.02,0,S,.008));
const futon=pic(1.8,1.86,tex(900,930,g=>{g.fillStyle='#4a3340';g.fillRect(0,0,900,930);g.fillStyle='#8b5e3f';g.fillRect(0,440,900,34);[['#f4ead8',800],['#8db0d8',690],['#f4ead8',580],['#e59a8c',330],['#f4ead8',220]].forEach(([c,y])=>{g.fillStyle=c;g.beginPath();g.ellipse(450,y+45,390,58,0,0,7);g.fill();g.fillStyle='#0002';g.fillRect(80,y+78,740,7)})}),0,1.02,.008,RW);
const slides=[];const fus=k=>tex(500,1000,g=>{g.fillStyle='#f3ead6';g.fillRect(0,0,500,1000);g.fillStyle='#b9cdd0';[[0,760,300],[260,700,380],[420,800,300]].forEach(([x,y,w])=>{x-=k*500*.4;g.beginPath();g.moveTo(x-w/2,1000);g.quadraticCurveTo(x+w*.3,y-160,x+w*.55,y);g.quadraticCurveTo(x+w*.9,y+60,x+w*1.5,1000);g.fill()});g.fillStyle='#e9a59a';g.beginPath();g.arc(k?130:380,300,62,0,7);g.fill()});
[-1,1].forEach((d,k)=>{const z=k?.06:.025,q=tag('closet',new T.Group());q.position.set(d*.46,1.02,z);RW.add(q);slides.push(q);box(.94,1.96,.03,'#5b3d2a',0,0,0,q,.008);pic(.86,1.88,fus(k),0,0,.017,q);const h=cyl(.045,.045,.012,'#33283f',d*.33,-.02,.022,q);h.rotation.x=Math.PI/2});
box(1.98,.07,.1,'#7b5237',0,2.04,.05,RW,.01);box(1.98,.04,.1,'#7b5237',0,.02,.05,RW,.01);
box(.76,.6,.04,'#7b5237',.15,1.6,.02,FW,.012);
const paint=pic(.66,.5,tex(660,500,()=>{}),.15,1.6,.045,FW);tag('paint',paint);
const drawPaint=()=>redraw(paint,g=>{g.fillStyle='#1f3f86';g.fillRect(0,0,660,500);g.lineWidth=9;g.lineCap='round';for(let i=0;i<420;i++){const x=i*137%660,y=i*89%340,a=Math.sin(x*.011)*1.2+Math.cos(y*.016);g.strokeStyle=['#3565b4','#4f7fc6','#28509c','#6a94cf'][i%4];g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*26,y+Math.sin(a)*26);g.stroke()}
 [[585,75],[230,70],[400,190],[500,280],[330,60],[250,230],[470,70],[590,190]].slice(0,G.n[3]).forEach(([x,y])=>{[['#e8b04a',30],['#ffd35c',21],['#fff6cf',12]].forEach(([c,d])=>{g.fillStyle=c;g.beginPath();g.arc(x,y,d,0,7);g.fill()})});
 g.fillStyle='#16264f';g.fillRect(0,370,660,130);g.fillStyle='#122a2c';g.beginPath();g.moveTo(40,500);g.quadraticCurveTo(60,220,100,90);g.quadraticCurveTo(160,300,180,500);g.fill();g.fillStyle='#24417a';[[250,400,90],[380,415,110],[520,395,100]].forEach(([x,y,w])=>{g.fillRect(x,y,w,90);g.beginPath();g.moveTo(x-8,y);g.lineTo(x+w/2,y-38);g.lineTo(x+w+8,y);g.fill()})});
const dial=(()=>{const c=tag('clock',cyl(.17,.17,.04,'#7b5237',-.75,2.0,.03,FW));c.rotation.x=Math.PI/2;return pic(.3,.3,tex(300,300,()=>{}),-.75,2.0,.052,FW)})();dial.material.transparent=true;
const drawClock=()=>redraw(dial,g=>{const m=G.time%60,h=G.time/60,hand=(a,l,w)=>{g.lineWidth=w;g.beginPath();g.moveTo(150,150);g.lineTo(150+Math.sin(a)*l,150-Math.cos(a)*l);g.stroke()};g.fillStyle='#fffaf0';g.beginPath();g.arc(150,150,150,0,7);g.fill();g.fillStyle='#443';g.font='700 40px '+F;g.textAlign='center';[[12,150,50],[3,262,164],[6,150,280],[9,38,164]].forEach(a=>g.fillText(...a));g.strokeStyle='#332d42';g.lineCap='round';hand(h*Math.PI/6,68,14);hand(m*Math.PI/30,104,8)});
let coat;box(.9,.06,.03,'#a86f45',1.25,1.75,.02,FW,.01);[.95,1.25,1.55].forEach(x=>{cyl(.012,.012,.08,'#33283f',x,1.73,.06,FW).rotation.x=Math.PI/2});
{const g=new T.CylinderGeometry(.1,.25,.95,24,10,1),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),k=1+Math.sin(Math.atan2(z,x)*7)*.07;q.setX(i,x*k);q.setZ(i,z*k*.45)}g.computeVertexNormals();const c=tag('coat',new T.Group());FW.add(c);put(g,mat('#3a5f9c',{side:T.DoubleSide}),1.25,1.2,.13,c);put(new T.TorusGeometry(.1,.045,12,24),'#2f4f86',1.25,1.66,.12,c).rotation.x=1.3;coat=c}
[RW,FW].forEach(w=>w.traverse(o=>o.castShadow=false));S.children.forEach(o=>{if(o.isMesh&&o.position.y>H-.05)o.castShadow=false});

// 光
const hemi=new T.HemisphereLight(col('#a89cf0'),col('#5a3b62'),.62);S.add(hemi);
const lamp=new T.PointLight(col('#ffbe78'),2.5,7.5,1.5);lamp.position.set(...P);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.radius=5;lamp.shadow.bias=-.004;lamp.shadow.camera.near=.12;S.add(lamp);
const moon=new T.DirectionalLight(col('#93a6ff'),.55);moon.position.set(5,6.5,3.2);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:16});moon.shadow.bias=-.0006;moon.shadow.normalBias=.02;moon.shadow.radius=3;S.add(moon);
const kit=new T.PointLight(col('#ffd08a'),1.1,2,1.5);kit.position.set(-1.72,1.6,.05);S.add(kit);
const neon=new T.PointLight(col('#ff5d86'),.9,2.6,1.4);neon.position.set(.33,1.2,-1.6);S.add(neon);
const hall=new T.PointLight(col('#ffc37a'),0,4.5,1.2);hall.position.set(-3.1,2.1,1.44);S.add(hall);

// 狀態與動畫
const on={lamp:1,cur:0,num:0,door:0,cat:0,slip:0,oshi:0},v={...on};
function show(){const a=v.lamp;lamp.intensity=2.5*a;hemi.intensity=.32+.2*a;moon.intensity=.4+.15*a;kit.intensity=1.1*a;bulb.material.color.copy(col('#fff1c9')).multiplyScalar(.12+.88*a);shade.material.emissiveIntensity=1.1*a;
 neon.intensity=.9*(1-.85*v.cur);drape(v.cur);num.material.opacity=v.num;D.rotation.y=1.25*v.door;slides[1].position.x=.46-.86*v.oshi;cat.position.set(.7-v.cat*1.05,.11+Math.sin(v.cat*3.14)*.45,1.62-v.cat*1.02);cat.rotation.y=-1.9+v.cat*1.2;slip.position.set(-1.1+v.slip*.25,2.5-v.slip*2.48,.14+v.slip*.75);slip.rotation.set(Math.sin(v.slip*9)*.5,v.slip*2,0);hall.intensity=1.6*v.door}
const places=[['phone','對講機',[-1.95,1.48,.75]],['door','門',[-1.9,1.02,1.18]],['fridge','冰箱',[-1.33,1.0,-1.2]],['oven','微波爐',[-1.42,1.76,-1.12]],['ac','冷氣',[-1.2,2.36,-1.76]],['post','牆上的表',[-1.09,1.55,-1.97]],['cur','窗簾',[1.2,1.55,-1.85]],['cal','月曆',[1.62,1.55,-1.97]],['shelf','書',[-.05,.3,-1.6]],['chest','紅色箱子',[.86,.22,-1.58]],['lamp','吊燈',[.85,1.6,.38]],['table','暖桌',[.7,.5,.3]],['cat','貓',[.72,.28,1.62]],['bins','垃圾桶',[1.62,.38,1.62]],['clock','時鐘',[.75,2,1.93]],['closet','壁櫥',[1.92,1.05,0]],['paint','畫',[-.15,1.6,1.94]],['coat','外套',[-1.25,1.3,1.78]],['kettle','水壺',[-1.69,1,.42]]];
const HOME=[-.4,1.5,.75];
const NEAR={phone:[[-.95,1.5,.85],[-2,1.45,.75]],door:[[-.65,1.4,1.3],[-2,1.1,1.3]],fridge:[[-.3,1.3,-.85],[-1.4,1.05,-1.2]],oven:[[-.4,1.7,-.95],[-1.5,1.72,-1.15]],ac:[[-.85,1.65,-.2],[-1.15,2.25,-1.9]],post:[[-.85,1.55,-.75],[-1.09,1.6,-2]],cal:[[1.5,1.55,-.75],[1.61,1.58,-2]],shelf:[[0,1.05,-.6],[-.03,.3,-1.75]],chest:[[.75,1,-.6],[.86,.25,-1.6]],table:[[-.05,1.25,.75],[.7,.48,.3]],cat:[[-.05,1.05,1.75],[.68,.2,1.58]],bins:[[.85,1.2,1.2],[1.62,.3,1.62]],clock:[[.55,1.65,.85],[.75,1.97,2]],closet:[[.5,1.5,-.1],[2,1.1,0]],paint:[[-.15,1.55,1.0],[-.15,1.6,2]],coat:[[-1,1.4,.8],[-1.25,1.25,1.9]],kettle:[[-.8,1.45,.5],[-1.7,.95,.4]]};
cu.forEach(([o])=>tag('cur',o));

const CN=['赤《あか》','青《あお》','黄色《きいろ》','緑《みどり》'],CZ=['紅','藍','黃','綠'];
function digit(i,j,z){G.got[i]=1;hud();say(j+'^'+V.num(i,G.n[i]),z+`${CZ[i]}色數字是 ${G.n[i]}。`);sheet('p',`<div class="big" style="--c:var(--c${i})">${KN[G.n[i]]}</div><p style="text-align:center;font-size:19px">${V.num(i,G.n[i])}</p>`,[],undefined);cur.lines=[]}

// 每次玩會換的線索
const KEYB='小《ちい》さい鍵《かぎ》',BAT='電池《でんち》',TEA='冷《つめ》たいお茶《ちゃ》',REM='リモコン';
const ADJ=['赤《あか》い','黄色《きいろ》い','青《あお》い','白《しろ》い','紫《むらさき》の','緑《みどり》の','黒《くろ》い'],AZ=['紅','黃','藍','白','紫','綠','黑'];
const bookClue=()=>{const b=G.books,i=G.bi,a=ADJ[b[i-1]],c=ADJ[b[i+1]];return[
 [`${a}本《ほん》と^${c}本《ほん》の[間《あいだ》|中間]にある本《ほん》を開《あ》けてください。`,`${AZ[b[i-1]]}書和${AZ[b[i+1]]}書中間的那本`],
 [`${a}本《ほん》のすぐ[右《みぎ》|右邊]にある本《ほん》を開《あ》けてください。`,`${AZ[b[i-1]]}書右邊那本`],
 [`${c}本《ほん》のすぐ[左《ひだり》|左邊]にある本《ほん》を開《あ》けてください。`,`${AZ[b[i+1]]}書左邊那本`]][G.bk]};
// 會組合變化的台詞；錄音時也從這裡列出全部
const YN=['','一《いち》','二《に》','三《さん》','四《よん》','五《ご》','六《ろく》','七《なな》','八《はち》','九《きゅう》'],TU={4:'四《よっ》つ',5:'五《いつ》つ',6:'六《むっ》つ',7:'七《なな》つ',8:'八《やっ》つ'};
const V={num:(c,n)=>`${CN[c]}の数字《すうじ》は、${YN[n]}です。`,took:i=>`${FOOD[i]}を取《と》りました。`,catno:i=>`ミケは${FOOD[i]}を見《み》て、また寝《ね》てしまいました。`,binno:i=>`${BIN[i]}の箱《はこ》です。鍵《かぎ》はありません。`,
 bookno:i=>`${ADJ[i]}本《ほん》には、何《なに》も書《か》いてありません。`,bookyes:i=>`${ADJ[i]}本《ほん》に、紙《かみ》が挟《はさ》んでありました！`,booktip:i=>`緑《みどり》の数字《すうじ》のヒントは、本《ほん》の中《なか》です。左《ひだり》から${KN[i+1]}番目《${['','に','さん','よん','ご','ろく'][i]}ばんめ》の本《ほん》です。`,
 tea:i=>`黄色《きいろ》の数字《すうじ》が知《し》りたかったら、^お茶《ちゃ》を${TEAS[i][1]}[温《あたた》めて|加熱（温める）]ください。`,
 clk:i=>`この時計《とけい》は、${i%2?'一時間《いちじかん》':'三十分《さんじゅっぷん》'}${i<2?'[進《すす》んで|（時鐘）快了（進む）]':'[遅《おく》れて|（時鐘）慢了（遅れる）]'}います。^[正《ただ》しい|正確的]時間《じかん》のボタンを押《お》してください。`};
const PAINT='緑《みどり》の数字《すうじ》は、^絵《え》の中《なか》の[星《ほし》の数《かず》|星星的數量]と[同《おな》じ|一樣]です。';
const STOVE=['まず、[ふた|蓋子]を開《あ》けて、氷《こおり》を入《い》れてください。[スイッチ|開關]を入《い》れる前《まえ》に、[必《かなら》ず|一定]ふたを閉《し》めてください。','[スイッチ|開關]を入《い》れるのは、[一番《いちばん》最後《さいご》|最後]です。氷《こおり》を入《い》れたら、[ふた|蓋子]を閉《し》めてください。最初《さいしょ》に、ふたを開《あ》けてください。'];
const ICE='鍵《かぎ》の入《はい》った氷《こおり》',COAT='コート',SCARF='マフラー';
const right=()=>G.time+[-30,-60,30,60][G.clk],hm=t=>`${t/60|0}:${String(t%60).padStart(2,'0')}`;
const TEAS=[[90,'一分半《いっぷんはん》','一分半'],[130,'二分十秒《にふんじゅうびょう》','兩分十秒'],[50,'五十秒《ごじゅうびょう》','五十秒'],[80,'一分二十秒《いっぷんにじゅうびょう》','一分二十秒']];
const ACS=[[1,23,'二十三度《にじゅうさんど》'],[1,25,'二十五度《にじゅうごど》'],[1,26,'二十六度《にじゅうろくど》'],[0,16,'十六度《じゅうろくど》'],[0,17,'十七度《じゅうななど》'],[0,18,'十八度《じゅうはちど》']];
const acClue=()=>{const[h,,t]=ACS[G.ac];return`青《あお》い数字《すうじ》の紙《かみ》は、エアコンの上《うえ》です。<br>${h?'[暖房《だんぼう》|暖氣]':'[冷房《れいぼう》|冷氣]'}にして、${t}まで${h?'[上《あ》げる|調高]':'[下《さ》げる|調低]'}と、[風《かぜ》|風]で[落《お》ちて|掉下來（落ちる）]きます。`};
const FOOD=['魚《さかな》','チーズ','卵《たまご》','牛乳《ぎゅうにゅう》'],FZ=['魚','起司','蛋','牛奶'];
const CATS=['牛乳《ぎゅうにゅう》を飲《の》むと、[お腹《なか》が痛《いた》く|肚子痛]なります。<br>一番《いちばん》好《す》きな食《た》べ物《もの》は、チーズや卵《たまご》[ではなくて|不是…而是]、魚《さかな》です。',
 '魚《さかな》は昨日《きのう》食《た》べたので、今日《きょう》は[違《ちが》う|不一樣的]ものが食《た》べたいです。<br>卵《たまご》は[嫌《きら》い|討厭]です。牛乳《ぎゅうにゅう》を飲《の》むと、お腹《なか》が痛《いた》くなります。',
 'チーズは[嫌《きら》い|討厭]です。<br>魚《さかな》は[骨《ほね》|骨頭、魚刺]があるので、[食《た》べられません|不能吃]。<br>牛乳《ぎゅうにゅう》を飲《の》むと、お腹《なか》が痛《いた》くなります。'];
const BIN=['燃《も》えるゴミ','プラスチック','ビン・カン','古紙《こし》'],BZ=['可燃垃圾','塑膠','瓶罐','廢紙'],bin=()=>({21:0,24:0,23:1,25:2,26:3})[G.day];
const TALK=[[c=>`最初《さいしょ》に${c}、`,c=>`次《つぎ》に${c}、`,c=>`その後《あと》で${c}、`,c=>`最後《さいご》に${c}を押《お》してください。`],[c=>`最初《さいしょ》は${c}です。`,c=>`${c}は一番《いちばん》最後《さいご》です。`,c=>`${c}を押《お》す前《まえ》に、`,c=>`${c}を押《お》してください。`]];
const talk=()=>{const o=G.order,q=G.talk?[o[0],o[3],o[2],o[1]]:o;return TALK[G.talk].map((f,i)=>f(CN[q[i]])).join('^')};
const seqZ=()=>G.seq?'先拉上窗簾，再關燈。':'先關燈，再拉上窗簾。';

// 提示：先簡單的日文，再中文
const TIPS=[
 ['red',()=>!G.got[0],()=>G.seq?'冷蔵庫《れいぞうこ》の紙《かみ》を読《よ》みます。まず、カーテンを閉《し》めます。次《つぎ》に、電気《でんき》を消《け》します。':'冷蔵庫《れいぞうこ》の紙《かみ》を読《よ》みます。まず、電気《でんき》を消《け》します。次《つぎ》に、カーテンを閉《し》めます。',()=>'紅色數字：看冰箱上的紙條。'+seqZ()],
 ['book',()=>!G.done.book,()=>V.booktip(G.bi),()=>`綠色數字：暖桌上的信說，打開${bookClue()[1]}。`],
 ['paint',()=>!G.got[3]&&G.done.book,()=>'壁《かべ》の絵《え》を見《み》てください。星《ほし》を数《かぞ》えます。',()=>'綠色數字：數一數牆上那幅畫有幾顆星星。'],
 ['tea',()=>!G.got[2]&&!has(TEA),()=>'机《つくえ》の上《うえ》にお茶《ちゃ》があります。',()=>'黃色數字：先拿走暖桌上的冷茶。'],
 ['oven',()=>!G.got[2]&&has(TEA),()=>'お茶《ちゃ》を電子《でんし》レンジに入《い》れます。時間《じかん》は、机《つくえ》の手紙《てがみ》にあります。',()=>`黃色數字：把茶放進微波爐，加熱${TEAS[G.tea][2]}。`],
 ['cat',()=>!G.done.cat,()=>'猫《ねこ》の下《した》に、何《なに》かあります。猫《ねこ》に食《た》べ物《もの》をあげます。冷蔵庫《れいぞうこ》を開《あ》けてください。',()=>`貓壓著遙控器。看貓的名牌，從冰箱拿${FZ[G.cat]}給牠。`],
 ['bin',()=>!G.done.chest&&!has(KEYB)&&!has(ICE),()=>'カレンダーを見《み》ます。今日《きょう》は何曜日《なんようび》ですか。それから、ゴミの日《ひ》の表《ひょう》を見《み》ます。',()=>`紅色箱子的鑰匙：今天要丟的是${BZ[bin()]}，鑰匙在那個垃圾桶裡。`],
 ['kettle',()=>has(ICE),()=>'氷《こおり》を溶《と》かしましょう。まず、やかんのふたを開《あ》けます。スイッチは最後《さいご》です。',()=>'鑰匙凍在冰裡：用水壺，照「開蓋、放冰、蓋上、按開關」的順序做。'],
 ['chest',()=>!G.done.chest&&has(KEYB),()=>'鍵《かぎ》で、赤《あか》い箱《はこ》を開《あ》けます。',()=>'用小鑰匙打開矮櫃上的紅色箱子。'],
 ['ac',()=>!G.got[1]&&G.done.cat&&G.done.chest,()=>`リモコンに電池《でんち》を入《い》れます。${ACS[G.ac][0]?'暖房《だんぼう》':'冷房《れいぼう》'}のボタンを押《お》します。`,()=>`藍色數字：對著冷氣用遙控器，選${ACS[G.ac][0]?'暖房':'冷房'}、${ACS[G.ac][1]} 度。`],
 ['closet',()=>!has(SCARF),()=>'壁《かべ》の時計《とけい》を見《み》ます。でも、その時計《とけい》の時間《じかん》は正《ただ》しくないです。',()=>`壁櫥要按正確的時間：時鐘顯示 ${hm(G.time)}，${G.clk<2?'快':'慢'}了${G.clk%2?'一小時':'三十分鐘'}，所以是 ${hm(right())}。`],
 ['coat',()=>!has(COAT),()=>'外《そと》は寒《さむ》いです。コートを忘《わす》れないでください。',()=>'出門要穿外套，掛在門旁邊的牆上。'],
 ['door',()=>G.got.every(Boolean)&&!G.done.code,()=>'インターホンをもう一度《いちど》聞《き》いてください。色《いろ》の順番《じゅんばん》がわかります。',()=>`開門順序：${G.order.map(i=>CZ[i]).join('、')}。`]];
let order=[];
function dark(what){order.push(what);if(on.lamp&&!on.cur){order=[];return}
 if(!on.lamp&&on.cur){const ok=order[0]===(G.seq?'cur':'lamp');
  if(ok){on.num=1;walk(aim(HOME,[.33,1.5,-2]),900);if(!G.got[0]){G.got[0]=1;hud()}say('カーテンに、赤《あか》い数字《すうじ》が見《み》えます！'+'^'+V.num(0,G.n[0]),`窗簾上看得到紅色的數字！是 ${G.n[0]}。`);return 1}
  say('何《なに》も見《み》えません。順番《じゅんばん》が違《ちが》うようです。','什麼都看不到，順序好像不對。兩個都恢復原狀再試一次。');return 1}
 on.num=0}
const act={
 phone(){sheet('p',`<h2>インターホン</h2><p style="font-size:16px">住隔壁的人知道按密碼的順序。先用聽的，聽不清楚再看字幕。</p><p id="sub" hidden>${talk()}</p>`,[['顯示字幕',e=>{$('sub').hidden=false;e.target.hidden=true;note('phone','對講機',talk())}]],talk(),G.talk?`最先是${CZ[G.order[0]]}色。${CZ[G.order[3]]}色是最後一個。按${CZ[G.order[2]]}色之前，請先按${CZ[G.order[1]]}色。`:`請先按${CZ[G.order[0]]}色，再按${CZ[G.order[1]]}色，之後按${CZ[G.order[2]]}色，最後按${CZ[G.order[3]]}色。`)},
 fridge(){const h=note('red','冰箱上的紙條',`[赤《あか》い数字《すうじ》|紅色的數字]が見《み》たかったら、<br>${G.seq?'電気《でんき》を[消《け》す前《まえ》に|關掉之前]、<br>カーテンを[閉《し》めて|拉上（閉める）]ください。':'電気《でんき》を[消《け》してから|關掉之後]、<br>カーテンを[閉《し》めて|拉上（閉める）]ください。'}`);
  sheet('',`<p>${h}</p>`,[['打開冰箱',()=>{sheet('p','<h2>冷蔵庫《れいぞうこ》の中《なか》</h2><p style="font-size:16px">一次只能拿一樣。</p><div class="pick">'+FOOD.map((f,i)=>`<button style="--b:${['#4b86c9','#c98a1b','#c96f4a','#6a578f'][i]}">${f}</button>`).join('')+'</div>',[],0);
   each('.pick button',i=>{if(G.done.cat){close();return say('もう、猫《ねこ》はお腹《なか》がいっぱいです。','貓已經吃飽了。')}FOOD.forEach(drop);take(FOOD[i]);close();say(V.took(i),`拿了${FZ[i]}。`)})}]],h,`想看紅色的數字，請在關燈之${G.seq?'前':'後'}拉上窗簾。`)},
 oven(){if(G.got[2])return say('お茶《ちゃ》は、もう温《あたた》めました。','茶已經熱過了。');if(!has(TEA))return say('電子《でんし》レンジです。温《あたた》めるものがありません。','這是微波爐，沒有東西可以加熱。');
  let t=0;const f=()=>veil.querySelector('.lcd').textContent=`${t/60|0}分${String(t%60).padStart(2,'0')}秒`;
  sheet('p','<h2>電子《でんし》レンジ</h2><div class="lcd"></div><div class="pick"><button>一分《いっぷん》</button><button>十秒《じゅうびょう》</button><button style="--b:#8d86a0">[取《と》り消《け》し|取消]</button><button style="--b:#c23f2e">[温《あたた》め|加熱]スタート</button></div>');f();
  each('.pick button',i=>{if(i<3){t=i<2?Math.min(t+[60,10][i],590):0;return f()}const w=TEAS[G.tea][0];if(!t)return;close();
   if(t===w){drop(TEA);digit(2,'温《あたた》かくなったら、湯飲《ゆの》みに数字《すうじ》が出《で》ました！','茶變熱之後，杯子上出現了數字！')}
   else t<w?say('まだ冷《つめ》たいです。時間《じかん》が短《みじか》すぎました。','還是冷的，時間太短了。'):say('熱《あつ》すぎます！冷《さ》めるまで待《ま》ちましょう。','太燙了！等它涼了再試一次。')})},
 ac(){if(G.got[1])return say('部屋《へや》がちょうどいい温度《おんど》になりました。','房間的溫度剛剛好。');if(!has(REM))return say('エアコンの上《うえ》に、青《あお》い紙《かみ》があります。でも、高《たか》くて取《と》れません。','冷氣上面有一張藍色的紙，可是太高了拿不到。');
  if(!has(BAT)&&!G.done.bat){note('ac','遙控器背面',acClue());return sheet('',`<p style="font-size:18px">${acClue()}</p><hr><p style="font-size:18px">リモコンが動《うご》きません。[電池《でんち》|電池]がないようです。</p>`,[],acClue()+'^リモコンが動《うご》きません。電池《でんち》がないようです。',`藍色數字的紙在冷氣上面。設成${ACS[G.ac][0]?'暖氣，調高':'冷氣，調低'}到 ${ACS[G.ac][1]} 度，就會被風吹下來。`+'遙控器不會動。好像沒有電池。')}
  if(has(BAT)){drop(BAT);G.done.bat=1}
  let m='',d=20;const f=()=>veil.querySelector('.lcd').textContent=`${m||'停止'}　${d}度`;note('ac','遙控器背面',acClue());
  sheet('p',`<p style="font-size:17px">${acClue()}</p><div class="lcd"></div><div class="pick"><button style="--b:#4b86c9">冷房《れいぼう》</button><button style="--b:#d8703d">暖房《だんぼう》</button><button>[温度《おんど》|溫度]を下《さ》げる</button><button>温度《おんど》を上《あ》げる</button></div>`,[['[運転《うんてん》|運轉] 開始《かいし》',()=>{const[h,w]=ACS[G.ac];if(!m)return;close();
   if(m===(h?'暖房':'冷房')&&d===w){acl.material.color.copy(col('#7dffb0'));on.slip=1;drop(REM);setTimeout(()=>digit(1,'風《かぜ》で、青《あお》い紙《かみ》が落《お》ちてきました！','藍色的紙被風吹下來了！'),still?50:1300)}
   else say(m!==(h?'暖房':'冷房')?'風《かぜ》は出《で》ますが、紙《かみ》は動《うご》きません。ボタンが違《ちが》うようです。':'風《かぜ》が弱《よわ》いです。温度《おんど》をもう一度《いちど》確《たし》かめましょう。',m!==(h?'暖房':'冷房')?'有風，可是紙沒動，好像按錯按鈕了。':'風太弱了，再確認一次溫度。')}]],acClue(),`藍色數字的紙在冷氣上面。設成${ACS[G.ac][0]?'暖氣，調高':'冷氣，調低'}到 ${ACS[G.ac][1]} 度，就會被風吹下來。`);f();
  each('.pick button',i=>{i===0?m='冷房':i===1?m='暖房':d=Math.max(16,Math.min(30,d+(i===2?-1:1)));f()})},
 post(){note('post','垃圾分類表','[燃《も》えるゴミ|可燃垃圾]：月《げつ》・木《もく》<br>[プラスチック|塑膠]：水《すい》<br>[ビン・カン|瓶罐]：金《きん》<br>[古紙《こし》|廢紙]：土《ど》');
  sheet('no',`<img src="${post.material.map.image.toDataURL()}" alt="垃圾分類表"><p style="font-size:17px">[燃《も》えるゴミ|可燃垃圾]は、月曜日《げつようび》と木曜日《もくようび》に出《だ》してください。</p>`,[],'燃《も》えるゴミは、月曜日《げつようび》と木曜日《もくようび》に出《だ》してください。','可燃垃圾請在星期一和星期四拿出來。')},
 cal(){note('cal','月曆',`[丸《まる》|圓圈]がある日《ひ》が、今日《きょう》です。（${G.day}日）`);sheet('no',`<img src="${cal.material.map.image.toDataURL()}" alt="十二月，${G.day} 日畫了紅圈"><p style="font-size:19px">[丸《まる》|圓圈]がある日《ひ》が、今日《きょう》です。</p>`,[],'丸《まる》がある日《ひ》が、今日《きょう》です。','有畫圓圈的日子就是今天。')},
 bins(){sheet('p',`<h2>ゴミ箱《ばこ》</h2><p style="font-size:16px">要打開哪一個？</p><div class="pick">${BIN.map((b,i)=>`<button style="--b:${['#b8621c','#3a6fb0','#3f8152','#7d5a9c'][i]}">${b}</button>`).join('')}</div>`);
  each('.pick button',i=>{close();if(i===bin()&&!G.done.key){G.done.key=1;take(ICE);say('氷《こおり》がありました。氷《こおり》の中《なか》に、鍵《かぎ》が見《み》えます！','有一塊冰，裡面看得到鑰匙！')}else say(i===bin()?'もう、何《なに》も入《はい》っていません。':V.binno(i),i===bin()?'裡面已經沒有東西了。':`這是${BZ[i]}的桶子，沒有鑰匙。`)})},
 chest(){if(G.done.chest)return say('箱《はこ》は、もう空《から》です。','箱子已經空了。');if(has(KEYB)){drop(KEYB);G.done.chest=1;take(BAT);return say('鍵《かぎ》で箱《はこ》が開《あ》きました。電池《でんち》が二本《にほん》あります。','用鑰匙打開箱子了，裡面有兩顆電池。')}
  const c=note('chest','紅色箱子的紙條','この箱《はこ》の[鍵《かぎ》|鑰匙]は、<br>[今日《きょう》出《だ》す|今天要丟的]ゴミの箱《はこ》に<br>[入《い》れて|放進去（入れる）]あります。');sheet('',`<p>${c}</p>`,[],c,'這個箱子的鑰匙，放在今天要丟的垃圾桶裡。')},
 shelf(){sheet('p',`<h2>本棚《ほんだな》</h2><p style="font-size:16px">要打開哪一本？</p><div class="books">${G.books.map((c,i)=>`<button aria-label="${AZ[c]}書" style="--b:${BC[c]};height:${76+i%3*11}%"></button>`).join('')}</div>`);
  each('.books button',i=>{close();const c=G.books[i];if(i!==G.bi)return say(V.bookno(c),`${AZ[c]}書裡什麼都沒寫。`);G.done.book=1;const h=note('paint','夾在書裡的紙',PAINT);say(V.bookyes(c),`${AZ[c]}書裡夾著一張紙！`);sheet('',`<p>${h}</p>`,[],V.bookyes(c)+'^'+h,`${AZ[c]}書裡夾著一張紙！綠色的數字，和畫裡星星的數量一樣。`)})},
 paint(){if(!G.done.book||G.got[3])return say('きれいな夜《よる》の絵《え》です。星《ほし》がたくさんあります。','很漂亮的夜景畫，有好多星星。');const q='星《ほし》は、[いくつ|幾個]ありますか。';
  sheet('p',`<img src="${paint.material.map.image.toDataURL()}" alt="夜空的畫"><p>${q}</p><div class="pick">${[4,5,6,7,8].map(n=>`<button>${TU[n]}</button>`).join('')}</div>`,[],q,'星星有幾顆？');
  each('.pick button',i=>{close();i+4===G.n[3]?digit(3,'星《ほし》の数《かず》がわかりました！','知道星星有幾顆了！'):say('数《かず》が違《ちが》うようです。もう一度《いちど》、数《かぞ》えてみましょう。','數量好像不對，再數一次看看。')})},
 clock(){const h=note('clock','牆上的時鐘',V.clk(G.clk));sheet('no',`<img src="${dial.material.map.image.toDataURL()}" alt="時鐘指著 ${hm(G.time)}" style="max-height:200px"><p style="font-size:19px">${h}</p>`,[],h,`這個時鐘${G.clk<2?'快':'慢'}了${G.clk%2?'一小時':'三十分鐘'}。請按正確時間的按鈕。`)},
 closet(){if(has(SCARF))return say('押入《おしい》れの中《なか》は、もう布団《ふとん》だけです。','壁櫥裡只剩下棉被了。');const q='今《いま》、何時《なんじ》ですか。正《ただ》しい時間《じかん》を押《お》すと、押入《おしい》れが開《あ》きます。',o=[-60,-30,30,60].map(d=>G.time+d);
  sheet('p',`<h2>押入《おしい》れ</h2><p style="font-size:18px">${q}</p><div class="pick">${o.map(t=>`<button style="font-size:23px">${hm(t)}</button>`).join('')}</div>`,[],q,'現在幾點？按下正確的時間，壁櫥就會打開。');
  each('.pick button',i=>{close();if(o[i]===right()){on.oshi=1;take(SCARF);say('押入《おしい》れが開《あ》きました！中《なか》に、赤《あか》いマフラーがありました。','壁櫥打開了！裡面有一條紅色圍巾。')}else say('開《あ》きません。時間《じかん》が違《ちが》うようです。','打不開，時間好像不對。')})},
 coat(){if(has(COAT))return say('ここには、もう何《なに》もありません。','這裡已經沒有東西了。');take(COAT);coat.visible=false;say('暖《あたた》かそうなコートです。借《か》りていきましょう。','看起來很暖和的外套，借走吧。')},
 kettle(){const h=note('kettle','水壺旁邊的說明',STOVE[G.stove]);if(!has(ICE))return sheet('',`<p style="font-size:14px;line-height:1.6">やかんの使《つか》い方《かた》</p><p style="font-size:19px">${h}</p>`,[],h,G.stove?'開關要最後才開。放了冰之後，請蓋上蓋子。一開始請先打開蓋子。':'首先打開蓋子，放進冰塊。開開關之前，一定要先蓋上蓋子。');
  const st=['ふたを開《あ》ける','氷《こおり》を入《い》れる','ふたを閉《し》める','スイッチを入《い》れる'],m=mix([0,1,2,3]);let k=0;
  sheet('p',`<h2>やかんの使《つか》い方《かた》</h2><p style="font-size:17px">${h}</p><div class="pick">${m.map(i=>`<button>${st[i]}</button>`).join('')}</div>`,[],h,G.stove?'開關要最後才開。放了冰之後，請蓋上蓋子。一開始請先打開蓋子。':'首先打開蓋子，放進冰塊。開開關之前，一定要先蓋上蓋子。');
  each('.pick button',(i,b)=>{if(m[i]!==k){close();return say('順番《じゅんばん》が違《ちが》います。最初《さいしょ》からやり直《なお》しましょう。','順序不對，從頭再來一次。')}b.disabled=true;b.style.opacity=.35;if(++k===4){close();drop(ICE);take(KEYB);say('お湯《ゆ》が沸《わ》きました。氷《こおり》が溶《と》けて、小《ちい》さい鍵《かぎ》が出《で》てきました！','水燒開了。冰融化了，跑出一把小鑰匙！')}})},
 table(){const h=note('table','暖桌上的信',`[緑《みどり》の数字《すうじ》|綠色的數字]のヒントは、本《ほん》の中《なか》です。<br>^${bookClue()[0]}<br><br>^${V.tea(G.tea)}`);
  sheet('no',`<p style="font-size:19px">${h}</p>`,has(TEA)||G.got[2]?[]:[['拿走冷掉的茶',()=>{take(TEA);cup.forEach(c=>c.visible=false);close();say('冷《つめ》たいお茶《ちゃ》を取《と》りました。','拿了冷掉的茶。')}]],h,`綠色數字的提示在書裡。請打開${bookClue()[1]}。想知道黃色的數字，請把茶加熱${TEAS[G.tea][2]}。`)},
 lamp(){on.lamp=+!on.lamp;if(dark('lamp'))return;on.lamp?say('明《あか》るくなりました。','變亮了。'):say('暗《くら》くなりました。','變暗了。')},
 cur(){on.cur=+!on.cur;if(dark('cur'))return;on.cur?say('カーテンを閉《し》めました。','把窗簾拉上了。'):say('外《そと》にラーメン屋《や》が見《み》えます。','看得到外面的拉麵店。')},
 cat(){const nm='名前《なまえ》はミケです。<br>^'+CATS[G.cat];if(G.done.cat)return say('ミケは、また寝《ね》てしまいました。','ミケ又睡著了。');const f=FOOD.findIndex(has);
  sheet('p',`<h2>猫《ねこ》の名札《なふだ》</h2><p style="font-size:18px">${note('cat','貓的名牌',nm)}</p><hr><p style="font-size:16px">貓睡著了，身體下面露出一個遙控器。</p>`,[['輕輕摸摸',()=>{close();say('ゴロゴロ…。気持《きも》ちよさそうですが、起《お》きません。','呼嚕呼嚕…看起來很舒服，可是沒有醒。')}],...(f<0?[]:[[`${FOOD[f]}をあげる`,()=>{close();drop(FOOD[f]);if(f===G.cat){G.done.cat=1;on.cat=1;rc.visible=false;take(REM);say('ミケが起《お》きて、食《た》べに行《い》きました。リモコンを取《と》りました！','ミケ醒來跑去吃了。拿到遙控器！')}else say(V.catno(f),`ミケ看了一眼${FZ[f]}，又睡著了。`)}]])],nm,['名字叫ミケ。喝牛奶會肚子痛。最喜歡的食物不是起司或蛋，而是魚。','名字叫ミケ。昨天吃過魚了，所以今天想吃不一樣的。討厭蛋。喝牛奶會肚子痛。','名字叫ミケ。討厭起司。魚有刺，所以不能吃。喝牛奶會肚子痛。'][G.cat])},
 door(){if(G.done.lock)return cardLock(end);if(G.done.code)return dress();let s='';veil.hidden=false;veil.innerHTML=`<div class="lock"><output id="out">____</output><div class="keys">${[1,2,3,4,5,6,7,8,9].map(k=>`<button>${k}</button>`).join('')}</div><p style="margin:12px 0 0;font-size:14px">四個數字，順序問對講機。點外面關上</p></div>`;
  each('.keys button',(i,b)=>{if(s.length>3)return;s+=b.textContent;$('out').textContent=s.padEnd(4,'_');if(s.length>3)setTimeout(()=>{if(s===G.order.map(i=>G.n[i]).join('')){G.done.code=1;save();close();dress()}else{close();say('番号《ばんごう》が違《ちが》います。もう一度《いちど》、お願《ねが》いします。','號碼不對，請再試一次。','ドア')}},450)})}
};
// 開門前：穿戴的動詞
function dress(){if(!has(COAT)||!has(SCARF))return say('鍵《かぎ》は開《あ》きました。でも、外《そと》は雪《ゆき》です。コートとマフラーがないと、寒《さむ》くて出《で》られません。','鎖開了。可是外面在下雪，沒有外套和圍巾會冷得出不去。');
 const q='外《そと》は雪《ゆき》です。暖《あたた》かくして、出《で》かけましょう。',W=[['コートを',0,'套在身上的衣服用「着る」'],['マフラーを',1,'圍巾這種配件用「する」'],['靴《くつ》を',2,'穿在腳上的用「はく」']],vb=['着《き》る','する','はく'];let left=3;
 sheet('p',`<h2>出《で》かける準備《じゅんび》</h2><p style="font-size:18px">${q}</p>${W.map(w=>`<p style="font-size:19px;margin-top:8px">${w[0]}</p><div class="pick" style="grid-template-columns:repeat(3,1fr);margin-top:0">${vb.map(x=>`<button>${x}</button>`).join('')}</div>`).join('')}`,[],q,'外面在下雪。穿暖一點再出門吧。');
 each('.pick button',(i,b)=>{const w=W[i/3|0];if(i%3!==w[1]){const t=veil.querySelector('.tip');t.hidden=false;t.textContent=w[2];return}if(b.dataset.ok)return;b.dataset.ok=1;[...b.parentNode.children].forEach(x=>{x.disabled=true;if(x!==b)x.style.opacity=.25});b.style.background='#3f8152';if(!--left)setTimeout(()=>{close();cardLock(end)},still?0:500)})}
function end(){G.done.door=1;on.door=1;hud();walk(aim([-.7,1.45,1.4],[-2,1.35,1.42]),500,()=>setTimeout(()=>walk(aim([-1.35,1.45,1.42],[-3,1.4,1.42]),1500),still?0:500));say('開《あ》きました！廊下《ろうか》の向《む》こうに、もう一《ひと》つ、赤《あか》いドアがあります。','門開了！走廊對面，還有一扇紅色的門。');
 setTimeout(()=>finish('203'),still?100:2300)}
function start(){Object.assign(on,{lamp:1,cur:0,num:0,door:0,cat:+!!G.done.cat,slip:G.got[1],oshi:+has(SCARF)});coat.visible=!has(COAT);drawPaint();drawClock();order=[];cup.forEach(c=>c.visible=!has(TEA)&&!G.got[2]);rc.visible=!G.done.cat;acl.material.color.copy(col(G.got[1]?'#7dffb0':'#ff8a5c'));drawNum();drawCal();drawBooks();hud();
 say('ドアが開《あ》かないんですか。部屋《へや》の中《なか》に、数字《すうじ》が四《よっ》つあります。探《さが》してみてください。','門打不開嗎？房間裡有四個數字，找找看。','インターホン')}
const allVoice=()=>{const o=[],R=n=>[...Array(n).keys()],keep=G;G=fresh();R(4).forEach(c=>R(9).forEach(n=>o.push(V.num(c,n+1))));R(4).forEach(i=>o.push(V.took(i),V.catno(i),V.binno(i),V.tea(i),V.clk(i)));R(7).forEach(i=>o.push(V.bookno(i),V.bookyes(i)));for(let i=1;i<6;i++)o.push(V.booktip(i));
 R(6).forEach(i=>{G.ac=i;o.push(acClue(),TIPS.find(t=>t[0]==='ac')[2]())});G.books=[0,1,2,3,4,5,6];R(3).forEach(b=>R(7).forEach(k=>{G.bk=b;G.books=R(7).map(i=>(i+k)%7);G.bi=1;o.push(bookClue()[0])}));R(2).forEach(t=>R(4).forEach(k=>{G.talk=t;G.order=R(4).map(i=>(i+k)%4);o.push(talk())}));R(2).forEach(q=>{G.seq=q;act.fridge();o.push(G.notes.red[1])});veil.hidden=true;veil.innerHTML='';o.push(...CATS,...STOVE,'名前《なまえ》はミケです。','緑《みどり》の数字《すうじ》のヒントは、本《ほん》の中《なか》です。','この箱《はこ》の鍵《かぎ》は、今日《きょう》出《だ》すゴミの箱《はこ》に入《い》れてあります。');G=keep;save();return o};
// 音效、動作、旁白（fx.js）
const sfx={phone:'ring',door:'wood',fridge:'metal',oven:'metal',ac:'switch',post:'paper',cur:'cloth',cal:'paper',shelf:'wood',chest:'wood',lamp:'switch',table:'wood',cat:'purr',bins:'metal',clock:'wood',closet:'wood',paint:'wood',coat:'cloth',kettle:'metal'},
 move={phone:'shake',cur:'none',closet:'none',cat:'none',coat:'sway',lamp:'sway',door:'none',kettle:'shake'};
const intro={phone:['隣《となり》の人《ひと》の声《こえ》が聞《き》こえます。','聽得到隔壁鄰居的聲音。'],fridge:['冷蔵庫《れいぞうこ》に、紙《かみ》が貼《は》ってあります。','冰箱上貼著一張紙。'],table:['こたつの上《うえ》に、手紙《てがみ》が置《お》いてあります。','暖桌上放著一封信。'],
 cat:['猫《ねこ》が気持《きも》ちよさそうに寝《ね》ています。首《くび》に、名札《なふだ》がついています。','貓睡得很舒服。脖子上掛著名牌。'],kettle:['古《ふる》いやかんです。使《つか》い方《かた》が書《か》いてあります。','一個舊水壺，上面寫著使用方法。'],clock:['チクタク、チクタク。時計《とけい》の下《した》に、何《なに》か書《か》いてあります。','滴答滴答。時鐘下面寫著什麼。'],
 door:['ドアには、番号《ばんごう》の鍵《かぎ》がついています。四《よっ》つの数字《すうじ》が必要《ひつよう》です。','門上有密碼鎖，需要四個數字。',()=>!G.done.code],shelf:['本《ほん》が七冊《ななさつ》並《なら》んでいます。どれを開《あ》けましょうか。','排著七本書，要打開哪一本呢？'],bins:['ゴミ箱《ばこ》が四《よっ》つあります。何《なに》か捨《す》ててありますか。','有四個垃圾桶。裡面丟了什麼嗎？'],post:['これは、ゴミを出《だ》す日《ひ》の表《ひょう》です。','這是丟垃圾日的表。'],cal:['十二月《じゅうにがつ》のカレンダーです。','十二月的月曆。']};
const views=[['cur','外《そと》は、もう真《ま》っ暗《くら》です。雪《ゆき》が静《しず》かに降《ふ》っています。','外面已經全黑了，雪靜靜地下著。',()=>on.lamp&&!on.cur],['fridge','台所《だいどころ》です。冷蔵庫《れいぞうこ》と電子《でんし》レンジがありますね。','這裡是廚房，有冰箱和微波爐。'],['cat','あ、猫《ねこ》がいます！座布団《ざぶとん》の上《うえ》で寝《ね》ています。','啊，有貓！睡在坐墊上。',()=>!G.done.cat],['closet','大《おお》きい押入《おしい》れです。中《なか》に、何《なに》が入《はい》っているのでしょうか。','好大的壁櫥，裡面放了什麼呢？'],['door','出口《でぐち》は、このドアだけです。','出口只有這扇門。'],['paint','壁《かべ》に、きれいな絵《え》がかかっています。','牆上掛著一幅漂亮的畫。']];
const idle=t=>{const s=1+Math.sin(t*1.7)*.018;cat.scale.set(1,s,1)};
return{sfx,move,intro,views,idle,snow:[.33,1.47,1.7,1.68,-2.1],places,HOME,NEAR,TIPS,act,on,v,show,start,allVoice,look:[1.5,.35],stay:k=>k==='cat'&&G.done.cat,track:(k,p)=>{if(k==='cat')p.copy(cat.position).setY(cat.position.y+.2)},slots:()=>[0,1,2,3].map(i=>[`var(--c${i})`,G.got[i]?G.n[i]:'',G.got[i]])}}});
}
