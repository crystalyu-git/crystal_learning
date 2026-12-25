// 第三間：地下室的洗衣間。讀機器說明、換零錢、烘乾寫著你名字的外套，搭電梯離開
{
const base=g=>g.fb-2+(g.fu?1:-1);
const fresh=()=>{const g={mat:rnd(3),tb:rnd(2),wal:[rnd(3),rnd(2),rnd(2)],chg:mix([0,1,2]),wash:rnd(3),step:rnd(2),stain:rnd(3),fb:4+rnd(2),fu:rnd(2),td:rnd(2),
 got:[0,0,0],bag:[],done:{},notes:{},seen:{},words:{},hints:0,t:0};if(base(g)===1)g.td=1;return g};
ROOMS.push({id:'3',title:'地下の洗濯室',key:'escape_3',voice:'voice/escape-3.json',fresh,build(){
const W='#efd9ae',H=2.6,WH='#f4f1ea',ST='#c3c9d2',DK='#33404a',wall=(w,h,x,y,p)=>box(w,h,.16,W,x,y,-.08,p,.006);
const B=new T.Group();B.position.z=-2;S.add(B);
const L=new T.Group();L.position.x=-2;L.rotation.y=Math.PI/2;S.add(L);
const RW=new T.Group();RW.position.x=2;RW.rotation.y=-Math.PI/2;S.add(RW);
const FW=new T.Group();FW.position.z=2;FW.rotation.y=Math.PI;S.add(FW);
// 地板的磁磚、牆下半部的磁磚
const floor=tex(1024,1024,g=>{for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.fillStyle=(i+j)%2?'#7fb0ac':'#f3ead6';g.fillRect(i*128,j*128,128,128);g.strokeStyle='#5d8a8733';g.lineWidth=4;g.strokeRect(i*128+2,j*128+2,124,124)}});
const fl=pic(4.1,4.1,floor,0,0,0);fl.rotation.x=-Math.PI/2;box(4.3,.1,4.3,'#e9e2d3',0,H+.05,0,S,.01).castShadow=false;
wall(4.2,H,0,H/2,B);wall(4.2,H,0,H/2,L);wall(4.2,H,0,H/2,RW);wall(.85,H,-1.675,H/2,FW);wall(2.25,H,.975,H/2,FW);wall(1.1,.5,-.7,H-.25,FW);
const tile=(w)=>tex(Math.round(w*400),440,(g,a,b)=>{g.fillStyle='#d5e8e4';g.fillRect(0,0,a,b);for(let i=0;i*55<a;i++)for(let j=0;j<8;j++){g.fillStyle=['#8fc7c4','#86bfbc','#98cecb'][(i*5+j*3)%3];g.fillRect(i*55+2,j*55+2,51,51)}});
[[B,4,0],[L,4,0],[RW,4,0],[FW,.75,-1.63],[FW,2.15,.925]].forEach(([p,w,x])=>{pic(w,1.1,tile(w),x,.55,.004,p);box(w,.045,.03,WH,x,1.12,.012,p,.008)});
// 天花板的水管、日光燈
[[-.55,'#d8664a'],[-.4,'#8d98a6']].forEach(([z,c])=>{const p=cyl(.04,.04,4,c,0,2.48,z*2-.75);p.rotation.z=Math.PI/2;[-1.2,.2,1.4].forEach(x=>{const r=cyl(.055,.055,.06,ST,x,2.48,z*2-.75);r.rotation.z=Math.PI/2})});
[-.5,.75].forEach(z=>{box(1.5,.05,.2,'#d9d4de',0,2.56,z,S,.01).castShadow=false;box(1.4,.035,.06,glow('#fff6df'),0,2.52,z,S,.012).castShadow=false});
// 高處的小窗：看得到路上的雪
box(1.36,.56,.05,WH,-.3,2.06,.02,B,.01);tag('win',pic(1.24,.44,tex(992,352,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#1d2a5c');s.addColorStop(1,'#6d76b4');g.fillStyle=s;g.fillRect(0,0,w,h);
 g.fillStyle='#262d5c';g.fillRect(60,0,180,300);g.fillRect(700,0,240,300);g.fillStyle='#ffd68a';[[90,60],[160,60],[90,150],[740,40],[820,40],[820,140]].forEach(([x,y])=>g.fillRect(x,y,44,56));g.fillStyle='#ffe9b8';g.beginPath();g.arc(470,70,34,0,7);g.fill();g.fillStyle='#33406e';g.fillRect(463,100,14,200);
 g.fillStyle='#e9eefb';g.beginPath();g.moveTo(0,h);g.lineTo(0,262);g.bezierCurveTo(250,200,420,300,620,250);g.bezierCurveTo(800,215,900,270,w,240);g.lineTo(w,h);g.fill()}),-.3,2.06,.048,B,1));box(.035,.46,.03,WH,-.3,2.06,.055,B,.008);
// 三台洗衣機
const drums=[];ao(-.53,-1.66,2.2,.72);
[0,1,2].forEach(i=>{const c=tag('w'+i,new T.Group());c.position.set(-1.2+i*.67,0,.36);B.add(c);box(.64,.92,.64,WH,0,.47,0,c,.03);box(.6,.13,.02,'#dfe6ea',0,.83,.325,c,.006);
 pic(.12,.12,tex(120,120,g=>{g.fillStyle=['#d8503d','#e0a21b','#3a76c4'][i];g.beginPath();g.arc(60,60,58,0,7);g.fill();g.fillStyle='#fff';g.font='700 84px '+F;g.textAlign='center';g.fillText(i+1,60,91)}),-.22,.83,.338,c).material.transparent=true;
 box(.15,.06,.01,glow('#1f3a38'),.02,.83,.337,c,.003);box(.1,.02,.012,glow('#8effc4'),.0,.83,.342,c,.002);const k=cyl(.032,.032,.025,ST,.2,.83,.345,c);k.rotation.x=Math.PI/2;
 const r=put(new T.TorusGeometry(.215,.032,14,40),ST,0,.44,.325,c);const h=put(new T.CircleGeometry(.2,40),'#4b6b86',0,.44,.327,c);h.castShadow=false;
 const d=new T.Group();d.position.set(0,.44,.33);c.add(d);[['#d8503d','#f4efe6','#e0a24a'],['#4b86c9','#f1e3cc','#d87a9a'],['#5a9a72','#fff','#6a578f']][i].forEach((q,j)=>{const a=j*2.1,o=ball(.085,q,Math.cos(a)*.085,Math.sin(a)*.085,0,d,1.15,.8,.12);o.castShadow=false});drums.push(d);
 const gl=put(new T.SphereGeometry(.2,28,18,0,7,0,1.3),new T.MeshStandardMaterial({color:col('#9fd4ea'),transparent:true,opacity:.28,roughness:.08,depthWrite:false}),0,.44,.335,c);gl.rotation.x=Math.PI/2;gl.scale.y=.35;gl.castShadow=false;r.castShadow=false});
// 洗衣機上的貓
const cat=tag('cat',new T.Group());cat.position.set(-1.14,.935,.34);cat.rotation.y=.25;B.add(cat);
{const f='#e8a04c',w='#fff4e2',k='#4a3226';ball(.15,f,0,.075,0,cat,1.35,.58,.9);ball(.09,f,.17,.085,.06,cat,1.05,.9,1);ball(.05,w,.2,.06,.125,cat,1,.7,.7);[-1,1].forEach(s=>{const e=put(new T.ConeGeometry(.03,.055,4),f,.17+s*.045,.17,.05,cat);e.rotation.y=.8;box(.026,.005,.005,k,.185+s*.034,.092,.147,cat,.002)});ball(.009,'#d87a7a',.19,.074,.158,cat);const t=put(new T.TorusGeometry(.13,.026,10,24,2.5),f,-.05,.03,.05,cat);t.rotation.x=Math.PI/2;[-.09,-.02,.05].forEach(x=>ball(.05,'#c97a2c',x,.125,0,cat,.35,.7,1.5));ball(.045,w,-.02,.05,.11,cat,1.2,.6,.8)}
// 使用說明的牌子
const plate=(w,h,k,p,x,y,c,title,draw)=>{box(w+.05,h+.05,.02,c,x,y,.012,p,.008);return tag(k,pic(w,h,tex(w*900|0,h*900|0,(g,a,b)=>{g.fillStyle='#fffaf0';g.fillRect(0,0,a,b);g.fillStyle=c;g.fillRect(0,0,a,b*.2);g.fillStyle='#fff';g.font=`700 ${b*.13}px `+F;g.textAlign='center';g.fillText(title,a/2,b*.147);draw(g,a,b)}),x,y,.026,p))};
plate(.72,.46,'rule',B,-.32,1.46,'#2f6f78','洗濯機の使い方',(g,a,b)=>{['#d8503d','#3a76c4','#e0a21b','#3f9160'].forEach((c,i)=>{const x=a*(.14+i*.24);g.fillStyle=c;g.beginPath();g.arc(x,b*.43,b*.12,0,7);g.fill();g.fillStyle='#fff';g.font=`700 ${b*.15}px `+F;g.fillText(i+1,x,b*.485);g.fillStyle='#4435';[.65,.75,.85].forEach(y=>g.fillRect(x-a*.09,b*y,a*.18,b*.035))})});
// 烘乾機
ao(1.33,-1.62,1.05,.8);
const dry=tag('dry',new T.Group());dry.position.set(1.33,0,.39);B.add(dry);box(1.0,1.86,.74,'#e07a4a',0,.94,0,dry,.03);box(.92,.32,.02,'#fff4e2',0,1.62,.375,dry,.008);box(.92,1.26,.02,'#ea8d5e',0,.78,.375,dry,.01);
pic(.5,.2,tex(500,200,g=>{g.fillStyle='#b4412f';g.font='700 92px '+F;g.textAlign='center';g.fillText('乾燥機',250,92);g.fillStyle='#443';g.font='700 56px '+F;g.fillText('10分 100円',250,172)}),-.16,1.62,.388,dry).material.transparent=true;
{const k=cyl(.05,.05,.03,DK,.22,1.65,.395,dry);k.rotation.x=Math.PI/2;box(.012,.035,.01,'#fff',.22,1.67,.412,dry,.002);box(.09,.12,.02,ST,.37,1.62,.39,dry,.006);box(.012,.05,.01,DK,.37,1.64,.402,dry,.002)}
const hot=put(new T.CircleGeometry(.31,48),mat('#54343a',{emissive:col('#ff8a3c'),emissiveIntensity:0}),0,.86,.392,dry);hot.castShadow=false;{const r=put(new T.TorusGeometry(.33,.045,16,48),ST,0,.86,.39,dry);r.castShadow=false}
const coat=new T.Group();coat.position.set(0,.86,.4);dry.add(coat);{const c='#3a5f9c';[[0,0,.17,1,1.15],[.13,.07,.09,.8,1.5],[-.13,.06,.09,.8,1.5],[.02,-.13,.13,1.3,.7]].forEach(([x,y,r,a,b])=>{ball(r,c,x,y,0,coat,a,b,.14).castShadow=false});[-.05,.03,.1].forEach(y=>ball(.014,'#f0c35a',.02,y,.026,coat,1,1,.5));ball(.05,'#2f4f86',0,.17,.012,coat,1.6,.6,.3)}
{const g=put(new T.SphereGeometry(.31,32,18,0,7,0,1.3),new T.MeshStandardMaterial({color:col('#bfe6f7'),transparent:true,opacity:.2,roughness:.06,depthWrite:false}),0,.86,.4,dry);g.rotation.x=Math.PI/2;g.scale.y=.3;g.castShadow=false}
// 左牆：洗劑販賣機、兌幣機
ao(-1.68,-1.0,.7,.95);
{const c=tag('vend',new T.Group());c.position.set(1.0,0,.32);L.add(c);box(.86,1.78,.62,'#3a76c4',0,.9,0,c,.03);box(.7,.86,.02,'#eaf4fb',0,1.22,.31,c,.01);
 [['#3a76c4','A'],['#3f9160','B'],['#e0a21b','C']].forEach(([k,n],i)=>{const x=(i-1)*.22;box(.17,.28,.06,k,x,1.3,.33,c,.012);pic(.13,.16,tex(130,160,g=>{g.fillStyle='#fff';g.beginPath();g.roundRect(0,0,130,160,20);g.fill();g.fillStyle=k;g.font='700 110px '+F;g.textAlign='center';g.fillText(n,65,118)}),x,1.31,.362,c).material.transparent=true;box(.11,.035,.012,glow('#ffe9b8'),x,1.02,.325,c,.004)});
 pic(.62,.13,tex(620,130,g=>{g.fillStyle='#fff';g.font='700 92px '+F;g.textAlign='center';g.fillText('洗剤 500円',310,98)}),0,1.7,.312,c).material.transparent=true;box(.6,.2,.03,'#22395e',0,.34,.31,c,.01);box(.07,.12,.02,ST,.3,.68,.315,c,.005)}
ao(-1.72,-.12,.5,.55);
{const c=tag('chg',new T.Group());c.position.set(.12,0,.22);L.add(c);box(.5,1.42,.42,'#d9b24a',0,.72,0,c,.025);box(.42,.5,.02,'#fff6df',0,1.08,.212,c,.008);pic(.38,.15,tex(380,150,g=>{g.fillStyle='#7a4f16';g.font='700 88px '+F;g.textAlign='center';g.fillText('両替機',190,104)}),0,1.24,.224,c).material.transparent=true;
 ['#d8503d','#3a76c4','#3f9160'].forEach((k,i)=>{const o=cyl(.036,.04,.03,k,(i-1)*.12,1.05,.23,c);o.rotation.x=Math.PI/2});box(.24,.03,.02,DK,0,.93,.224,c,.004);box(.3,.12,.05,DK,0,.56,.215,c,.01);[[-.05,'#e2e6ec'],[.04,'#f0d27a']].forEach(([x,k])=>{const o=cyl(.026,.026,.01,k,x,.53,.245,c);o.rotation.x=1.2})}
// 左牆：洗手台、樓層表
ao(-1.72,.98,.52,.72);
{const c=tag('sink',new T.Group());c.position.set(-.98,0,.25);L.add(c);box(.62,.7,.42,'#a86f45',0,.36,0,c,.012);[-.15,.15].forEach(x=>{box(.27,.56,.02,'#c08a5c',x,.36,.212,c,.008);ball(.014,DK,x*.3,.42,.23,c)});box(.68,.1,.5,WH,0,.76,0,c,.03);const b=ball(.2,'#bcd8dc',0,.805,.03,c,1.1,.08,.8);b.castShadow=false;cyl(.016,.016,.2,ST,0,.9,-.17,c);const t=cyl(.014,.014,.15,ST,0,.99,-.1,c);t.rotation.x=Math.PI/2;[-.1,.1].forEach(x=>cyl(.022,.022,.035,x<0?'#d8503d':'#3a76c4',x,.83,-.17,c));box(.1,.045,.06,'#f3b7c6',.24,.835,.08,c,.018)}
plate(.62,.62,'guide',L,-.98,1.62,'#6a578f','案内板',(g,a,b)=>{for(let i=0;i<5;i++){const y=b*(.31+i*.15);g.fillStyle=['#d8503d','#e0a21b','#3f9160','#3a76c4','#d87a9a'][i];g.fillRect(a*.08,y-b*.055,a*.2,b*.11);g.fillStyle='#fff';g.font=`700 ${b*.085}px `+F;g.fillText(`${5-i}階`,a*.18,y+b*.03);g.fillStyle='#4433';g.fillRect(a*.34,y-b*.02,a*(.4+i%3*.08),b*.04)}});
// 右牆：櫃子上的失物箱、長椅、燙衣板和收音機
ao(1.72,-.72,.6,.9);
{const c=new T.Group();c.position.set(-.62,0,.26);RW.add(c);box(.84,.78,.46,'#c08a5c',0,.4,0,c,.015);[.22,.58].forEach(y=>{box(.76,.32,.02,'#d8a878',0,y,.235,c,.008);box(.16,.02,.03,DK,0,y+.06,.25,c,.006)});box(.88,.04,.5,'#a86f45',0,.8,0,c,.012);
 const q=tag('lost',new T.Group());q.position.set(0,.82,0);c.add(q);const n='#d8b88a';box(.6,.02,.38,n,0,.01,0,q,.004);[-1,1].forEach(s=>{box(.6,.28,.02,n,0,.15,s*.18,q,.004);box(.02,.28,.36,n,s*.29,.15,0,q,.004)});ball(.11,'#d87a9a',-.13,.24,0,q,1,.8,1);ball(.09,'#4f7f86',.08,.25,.03,q,1.3,.8,1);const u=cyl(.012,.02,.5,'#34507f',.2,.36,-.05,q);u.rotation.z=-.35;box(.13,.13,.03,'#e0a24a',.02,.31,-.1,q,.01);
 pic(.4,.15,tex(400,150,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,400,150);g.fillStyle='#b4412f';g.font='700 88px '+F;g.textAlign='center';g.fillText('忘れ物',200,106)}),0,.15,.193,q)}
ao(1.68,.36,.6,1.0);
{const c=tag('bench',new T.Group());c.position.set(.38,0,.28);RW.add(c);[-.13,0,.13].forEach(z=>box(.92,.035,.11,'#c4614a',0,.42,z,c,.012));[-.38,.38].forEach(x=>{box(.04,.41,.34,DK,x,.2,0,c,.01)});const m=box(.24,.018,.32,'#4f7f86',.18,.448,0,c,.004);m.rotation.y=.25;const p=pic(.19,.19,tex(190,190,g=>{g.fillStyle='#ffe58a';g.fillRect(0,0,190,190);g.fillStyle='#4436';[40,75,110,145].forEach(y=>g.fillRect(24,y,140,12))}),-.16,.442,.02,c);p.rotation.x=-Math.PI/2;p.rotation.z=.15}
ao(1.62,1.42,.6,1.0);
{const c=tag('iron',new T.Group());c.position.set(1.42,0,.4);RW.add(c);box(.96,.045,.32,'#a9bfe0',0,.82,0,c,.02);[-1,1].forEach(s=>{const l=box(.03,.98,.03,ST,0,.41,s*.06,c,.008);l.rotation.z=s*.6});const i=new T.Group();i.position.set(-.18,.845,.02);c.add(i);box(.22,.035,.12,'#e2e6ec',0,.02,0,i,.012);box(.2,.05,.1,'#d8503d',-.005,.06,0,i,.02);const h=put(new T.TorusGeometry(.055,.014,8,20,Math.PI),'#fff',-.01,.085,0,i);h.scale.x=1.3;box(.32,.02,.24,'#fff4e2',.22,.852,0,c,.008)}
const ironLed=ball(.013,glow('#ff5a40'),1.33,.93,.475,RW);
{box(.6,.03,.24,'#a86f45',1.42,1.36,.12,RW,.008);[-.22,.22].forEach(x=>box(.02,.12,.18,'#a86f45',1.42+x,1.29,.1,RW,.005));const c=tag('radio',new T.Group());c.position.set(1.42,1.375,.13);RW.add(c);box(.38,.22,.13,'#4f7f86',0,.12,0,c,.03);const k=put(new T.CircleGeometry(.07,32),'#22395e',-.09,.12,.067,c);k.castShadow=false;for(let i=0;i<3;i++)put(new T.TorusGeometry(.02+i*.02,.003,6,24),'#8fc7c4',-.09,.12,.069,c).castShadow=false;box(.13,.05,.01,'#f6e6c4',.09,.16,.067,c,.003);[.05,.13].forEach(x=>{const o=cyl(.016,.016,.02,'#f0c35a',x,.075,.072,c);o.rotation.x=Math.PI/2});const a=cyl(.004,.004,.32,ST,.2,.35,-.03,c);a.rotation.z=-.35}
const radLed=ball(.009,glow('#3b4a4a'),1.6,1.55,.2,RW);
// 洗衣籃
ao(-1.18,1.4,.72,.62);
{const c=tag('bask',new T.Group());c.position.set(-1.18,0,1.4);c.rotation.y=-.5;S.add(c);const g=new T.CylinderGeometry(.3,.23,.44,28,1,1);put(g,mat('#e6c48c',{side:T.DoubleSide}),0,.25,0,c);cyl(.23,.23,.02,'#c99a63',0,.04,0,c);[.12,.24,.36].forEach(y=>{const r=put(new T.TorusGeometry(.245+y*.13,.012,8,36),'#c99a63',0,y+.03,0,c);r.rotation.x=Math.PI/2});const r=put(new T.TorusGeometry(.3,.022,10,40),'#a86f45',0,.47,0,c);r.rotation.x=Math.PI/2;ball(.17,'#fff',-.07,.42,.02,c,1.1,.55,1);ball(.13,'#8cb8ea',.11,.44,-.05,c,1,.6,1);ball(.1,'#f3b7c6',.05,.46,.13,c,1.1,.55,.9);const n=pic(.2,.2,tex(200,200,g=>{g.fillStyle='#ffe58a';g.fillRect(0,0,200,200);g.fillStyle='#4436';[45,82,119].forEach(y=>g.fillRect(26,y,148,13))}),-.02,.62,-.03,c);n.rotation.set(-.35,2.35,0,'YXZ')}
// 曬衣繩：前牆左邊
{const c=new T.Group();c.position.set(1.05,1.75,.16);FW.add(c);const r=cyl(.008,.008,1.5,WH,0,.2,0,c);r.rotation.z=Math.PI/2;[['#d8503d',.3,.42,-.5],['#fff4e2',.24,.34,-.12],['#5a9a72',.3,.46,.26],['#e0a24a',.14,.3,.56]].forEach(([k,w,h,x])=>{box(w,h,.015,k,x,.2-h/2,0,c,.006);[-1,1].forEach(s=>box(.018,.05,.03,'#a86f45',x+s*w*.35,.2,0,c,.004))})}
{const c=new T.Group();c.position.set(1.05,2.27,.02);FW.add(c);const q=cyl(.15,.15,.035,DK,0,0,0,c);q.rotation.x=Math.PI/2;pic(.27,.27,tex(270,270,g=>{g.fillStyle='#fffaf0';g.beginPath();g.arc(135,135,133,0,7);g.fill();g.strokeStyle='#2c2548';g.lineCap='round';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.lineWidth=i%3?5:10;g.beginPath();g.moveTo(135+Math.cos(a)*108,135+Math.sin(a)*108);g.lineTo(135+Math.cos(a)*122,135+Math.sin(a)*122);g.stroke()}g.lineWidth=12;g.beginPath();g.moveTo(135,135);g.lineTo(100,80);g.stroke();g.lineWidth=8;g.beginPath();g.moveTo(135,135);g.lineTo(135,36);g.stroke()}),0,0,.02,c).material.transparent=true}
// 電梯
box(1.24,.07,.24,ST,-.7,2.13,-.05,FW,.01);[-1.28,-.12].forEach(x=>box(.07,2.16,.24,ST,x,1.08,-.05,FW,.01));
const dl=tag('door',box(.55,2.08,.05,'#aab4c2',-.975,1.05,-.09,FW,.008)),dr=tag('door',box(.55,2.08,.05,'#aab4c2',-.425,1.05,-.09,FW,.008));[dl,dr].forEach(d=>box(.4,1.7,.012,'#bcc5d1',0,.05,.028,d,.006));
{const c=new T.Group();c.position.set(-.7,0,-.12);FW.add(c);box(1.3,.05,1.4,'#8f6042',0,-.02,-.75,c,.01);box(1.3,2.3,.05,'#e7c98f',0,1.1,-1.42,c,.01);[-1,1].forEach(s=>box(.05,2.3,1.4,'#d8b06f',s*.64,1.1,-.75,c,.01));box(1.3,.05,1.4,'#fff4e2',0,2.2,-.75,c,.01);box(.7,.03,.5,glow('#fff0cf'),0,2.16,-.75,c,.01);box(1.1,.05,.05,ST,0,.95,-1.37,c,.012);pic(.5,.36,tex(500,360,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,500,360);g.fillStyle='#3f9160';g.fillRect(0,0,500,90);g.fillStyle='#fff';g.font='700 60px '+F;g.textAlign='center';g.fillText('24時間',250,66);g.fillStyle='#b4412f';g.font='700 74px '+F;g.fillText('コンビニ',250,200);g.fillStyle='#443';g.font='700 48px '+F;g.fillText('お弁当・おでん',250,300)}),0,1.5,-1.39,c)}
const flr=tag('door',pic(.3,.13,tex(300,130,()=>{}),-.7,2.3,.012,FW));box(.34,.17,.02,DK,-.7,2.3,0,FW,.006);
{const c=tag('door',new T.Group());c.position.set(.06,1.15,.02);FW.add(c);box(.15,.34,.03,ST,0,0,0,c,.01);box(.1,.1,.012,'#22302c',0,.08,.02,c,.006);const t=put(new T.ConeGeometry(.028,.045,3),'#ffb04a',0,-.07,.025,c);t.scale.z=.3}
const readLed=ball(.012,glow('#ff5a40'),.06,1.2,.05,FW);
const drawFl=()=>redraw(flr,g=>{g.fillStyle='#1d2b2a';g.fillRect(0,0,300,130);g.fillStyle='#ffb04a';g.font='700 88px '+F;g.textAlign='center';g.fillText(G.done.door?today()+'階':'B1',150,98)});
[L,RW,FW,B].forEach(w=>w.children.forEach(o=>{if(o.isMesh)o.castShadow=false}));
// 燈光
const hemi=new T.HemisphereLight(col('#e6efff'),col('#8a7a6a'),.42);S.add(hemi);
const top=new T.PointLight(col('#ffe2b8'),1.6,8,1.35);top.position.set(.05,2.35,.25);top.castShadow=true;top.shadow.mapSize.set(1024,1024);top.shadow.radius=6;top.shadow.bias=-.004;top.shadow.camera.near=.1;S.add(top);
const fill=new T.DirectionalLight(col('#9fb8ff'),.35);fill.position.set(-3,5,4);S.add(fill);
const warm=new T.PointLight(col('#ff9a4a'),0,2.2,1.3);warm.position.set(1.33,.9,-.8);S.add(warm);
const vl=new T.PointLight(col('#8fd0ff'),.6,1.6,1.4);vl.position.set(-1.1,1.3,-1);S.add(vl);
const lift=new T.PointLight(col('#ffe2b0'),0,4,1.2);lift.position.set(.7,2.0,2.8);S.add(lift);

// ───────── 狀態 ─────────
const on={door:0,hot:0},v={...on};
const show=()=>{dl.position.x=-.975-.5*v.door;dr.position.x=-.425+.5*v.door;lift.intensity=1.7*v.door;hot.material.emissiveIntensity=.9*v.hot;warm.intensity=1.6*v.hot};
const places=[['w0','左邊的洗衣機',[-1.2,.44,-1.28]],['w1','中間的洗衣機',[-.53,.44,-1.28]],['w2','右邊的洗衣機',[.14,.44,-1.28]],['cat','貓',[-1.08,1.06,-1.58]],['rule','洗衣機的說明',[-.32,1.42,-1.95]],['win','小窗戶',[-.3,2.06,-1.93]],['dry','烘乾機',[1.33,.86,-1.15]],['vend','洗劑販賣機',[-1.34,1.25,-1.0]],['chg','兌幣機',[-1.54,1.1,-.12]],['sink','洗手台',[-1.7,.86,.98]],['guide','樓層表',[-1.96,1.6,.98]],['lost','失物箱',[1.6,1.0,-.62]],['bench','長椅',[1.7,.5,.24]],['iron','熨斗',[1.58,.95,1.24]],['radio','收音機',[1.8,1.5,1.42]],['bask','洗衣籃',[-1.16,.5,1.36]],['door','電梯',[.7,1.15,1.95]]];
const HOME=[0,1.5,.5];
const NEAR={w0:[[-.72,1.05,-.3],[-1.2,.5,-1.6]],w1:[[-.45,1.05,-.35],[-.53,.5,-1.6]],w2:[[.12,1.05,-.35],[.14,.5,-1.6]],cat:[[-.6,1.35,-.75],[-1.1,.98,-1.66]],rule:[[-.3,1.5,-.85],[-.32,1.44,-2]],win:[[-.25,1.65,-.7],[-.3,2.0,-2]],dry:[[1.0,1.3,-.05],[1.33,1.05,-1.6]],vend:[[-.3,1.35,-.85],[-1.7,1.15,-1.0]],chg:[[-.7,1.3,-.05],[-1.75,1.0,-.12]],sink:[[-.9,1.35,.85],[-1.75,.8,.98]],guide:[[-.95,1.6,.9],[-2,1.6,.98]],lost:[[.85,1.35,-.4],[1.74,.95,-.62]],bench:[[.8,1.2,.25],[1.72,.45,.34]],iron:[[.75,1.35,.95],[1.6,.9,1.35]],radio:[[1.05,1.5,1.0],[1.87,1.47,1.42]],bask:[[-.55,1.2,.75],[-1.18,.42,1.4]],door:[[.4,1.45,-.1],[.55,1.2,2]]};

// ───────── 台詞 ─────────
const BILL='千円札《せんえんさつ》',C100='百円玉《ひゃくえんだま》',C500='五百円玉《ごひゃくえんだま》',DIRTY='汚《よご》れたカード',SOAP='洗剤《せんざい》',CARD='カード',COAT='コート';
const YN=['','一《いち》','二《に》','三《さん》','四《よん》','五《ご》'],FL=['','一階《いっかい》','二階《にかい》','三階《さんがい》','四階《よんかい》','五階《ごかい》'],MIN=['','十分《じゅっぷん》','二十分《にじゅっぷん》','三十分《さんじゅっぷん》','四十分《よんじゅっぷん》','五十分《ごじゅっぷん》'];
const MAT=['[ウール|羊毛]','[綿《めん》|棉]','[ナイロン|尼龍]'],MATZ=['羊毛','棉','尼龍'],TAB=[[[0,3],[1,5],[0,2]],[[0,4],[1,3],[0,5]]],TP=['低《ひく》い','高《たか》い'],TPZ=['低溫','高溫'];
const today=()=>base(G)+(G.td?1:-1),need=()=>TAB[G.tb][G.mat];
const NOTE=()=>`コートが[汚《よご》れて|髒了（汚れる）]いたので、洗《あら》っておきました。^コートは、${MAT[G.mat]}です。^[乾燥機《かんそうき》|烘乾機]に入《い》れてありますから、あとは[乾《かわ》かす|烘乾、弄乾]だけです。`,NOTEZ=()=>`外套髒了，所以我先幫你洗好了。外套是${MATZ[G.mat]}的。已經放進烘乾機了，接下來只要烘乾就好。`;
const DRY=()=>`この[乾燥機《かんそうき》|烘乾機]は、十分《じゅっぷん》で百円《ひゃくえん》です。百円玉《ひゃくえんだま》しか使《つか》えません。`+TAB[G.tb].map(([t,n],i)=>`^${MAT[i]}は、${TP[t]}[温度《おんど》|溫度]で、${MIN[n]}乾《かわ》かしてください。`).join(''),DRYZ=()=>`這台烘乾機十分鐘一百圓，只能用一百圓硬幣。${TAB[G.tb].map(([t,n],i)=>`${MATZ[i]}請用${TPZ[t]}烘 ${n*10} 分鐘。`).join('')}`;
const WC=[['赤《あか》い','紅色','#d8503d'],['青《あお》い','藍色','#3a76c4'],['黒《くろ》い','黑色','#4a4658']],WS=['小《ちい》さくて','大《おお》きくて'],WF=['丸《まる》い','四角《しかく》い'];
const WAL=()=>`あなたの[財布《さいふ》|錢包]は、[忘《わす》れ物《もの》|失物]の箱《はこ》に入《い》れておきました。^${WS[G.wal[1]]}${WF[G.wal[2]]}、${WC[G.wal[0]][0]}財布《さいふ》です。`,WALZ=()=>`你的錢包，我先放進失物箱了。是${['小小的','大大的'][G.wal[1]]}、${['圓的','方的'][G.wal[2]]}、${WC[G.wal[0]][1]}錢包。`;
const BT=[['赤《あか》い','紅色','#d8503d'],['青《あお》い','藍色','#3a76c4'],['緑《みどり》の','綠色','#3f9160']],OUT=['五百円玉《ごひゃくえんだま》が二枚《にまい》出《で》ます。','五百円玉《ごひゃくえんだま》が一枚《いちまい》と、百円玉《ひゃくえんだま》が五枚《ごまい》出《で》ます。','百円玉《ひゃくえんだま》が十枚《じゅうまい》出《で》ます。'],OUTZ=['跑出兩個五百圓','跑出一個五百圓和五個一百圓','跑出十個一百圓'];
const CHG=()=>'千円札《せんえんさつ》を、[小銭《こぜに》|零錢]に[換《か》える|換（換える）]ことができます。'+G.chg.map((o,i)=>`^${BT[i][0]}ボタンを押《お》すと、^${OUT[o]}`).join(''),CHGZ=()=>`可以把千圓鈔票換成零錢。${G.chg.map((o,i)=>`按${BT[i][1]}按鈕，會${OUTZ[o]}。`).join('')}`;
const WHERE=['真《ま》ん中《なか》でも、右《みぎ》でもない洗濯機《せんたくき》です。','右《みぎ》の洗濯機《せんたくき》と、左《ひだり》の洗濯機《せんたくき》の[間《あいだ》|中間、之間]にあります。','左《ひだり》でも、真《ま》ん中《なか》でもない洗濯機《せんたくき》です。'],WHEREZ=['不是中間也不是右邊的那一台。','在右邊和左邊的洗衣機中間。','不是左邊也不是中間的那一台。'],SIDE=['左邊','中間','右邊'];
const MEMO=()=>`エレベーターのカードを、洗濯機《せんたくき》の中《なか》に[落《お》として|弄掉（落とす）]しまいました。^${WHERE[G.wash]}`,MEMOZ=()=>`我不小心把電梯的卡片掉進洗衣機裡了。${WHEREZ[G.wash]}`;
const RULE=['洗濯機《せんたくき》を[途中《とちゅう》|中途]で止《と》めるときは、まず、[停止《ていし》|停止]ボタンを押《お》します。[ロックを外《はず》す|解鎖]前《まえ》に、必《かなら》ず水《みず》を出《だ》してください。ドアは、最後《さいご》に開《あ》けます。','洗濯機《せんたくき》を[途中《とちゅう》|中途]で止《と》めるときは、最初《さいしょ》に水《みず》を出《だ》します。水《みず》を出《だ》したら、[停止《ていし》|停止]ボタンを押《お》してください。ドアを開《あ》けるのは、[ロックを外《はず》して|解鎖]からです。'],RULEZ=['洗衣機要中途停下來時，先按停止鍵。解鎖之前，一定要先把水排掉。門最後才開。','洗衣機要中途停下來時，一開始先把水排掉。排完水之後，請按停止鍵。解鎖之後才能開門。'],STEP=['停止《ていし》ボタンを押《お》す','水《みず》を出《だ》す','ロックを外《はず》す','ドアを開《あ》ける'],SEQ=[[0,1,2,3],[1,0,2,3]];
const STAIN=['油《あぶら》','[インク|墨水]','[泥《どろ》|泥巴]'],STAINZ=['油','墨水','泥巴'],FOUND=()=>`カードがありました！でも、^${STAIN[G.stain]}で汚《よご》れています。^洗剤《せんざい》で洗《あら》いましょう。`,FOUNDZ=()=>`找到卡片了！可是沾到${STAINZ[G.stain]}，髒髒的。用洗劑洗一洗吧。`;
const VEND=['エーは、料理《りょうり》をしていて、服《ふく》が汚《よご》れたときに使《つか》ってください。','ビーは、[ペン|筆]で、服《ふく》を汚《よご》してしまったときに使《つか》ってください。','シーは、雨《あめ》の日《ひ》に外《そと》で遊《あそ》んで、服《ふく》が汚《よご》れたときに使《つか》ってください。'],VENDZ='洗劑每一種都是五百圓，只能用五百圓硬幣。A 是煮飯時弄髒衣服用的。B 是不小心被筆弄髒衣服用的。C 是下雨天在外面玩、弄髒衣服用的。',VT='[洗剤《せんざい》|洗劑]は、どれも五百円《ごひゃくえん》です。五百円玉《ごひゃくえんだま》しか使《つか》えません。';
const IRON='[アイロン|熨斗]を使《つか》った後《あと》は、スイッチを消《け》してから、[コンセントを抜《ぬ》いて|拔掉插頭]ください。熱《あつ》いので、触《さわ》らないでください。',IRONZ='用完熨斗之後，請先關掉開關，再拔掉插頭。很燙，請不要摸。';
const UD=['下《した》','上《うえ》'];
const RADIO=()=>`お知《し》らせします。今日《きょう》、コンビニは、[工事《こうじ》|施工]をしています。^今日《きょう》だけ、いつもの階《かい》の、^一《ひと》つ${UD[G.td]}の階《かい》で、お店《みせ》を開《あ》けています。`,RADIOZ=()=>`通知大家。今天便利商店在施工。只有今天，在平常那一樓的${G.td?'上':'下'}一層樓營業。`;
const GUIDE=()=>`本屋《ほんや》は、${FL[G.fb]}にあります。^花屋《はなや》は、本屋《ほんや》の二《ふた》つ下《した》の階《かい》です。^コンビニは、花屋《はなや》の^一《ひと》つ${UD[G.fu]}の階《かい》です。`,GUIDEZ=()=>`書店在 ${G.fb} 樓。花店在書店往下兩層。便利商店在花店的${G.fu?'上':'下'}一層。`;
const HELLO='コートの中《なか》に、あなたの名前《なまえ》が書《か》いてあります。これは、あなたのコートです！',HELLOZ='外套裡面寫著你的名字。這是你的外套！';
const slots=()=>[['#3a5f9c','服',G.got[0]],['#d9a21b','札',G.got[1]],['#3f9160','階',G.got[2]]];
const start=()=>{Object.assign(on,{door:0,hot:G.got[0]});coat.visible=!G.got[0];ironLed.material.color.copy(col(G.done.iron?'#4a3b40':'#ff5a40'));radLed.material.color.copy(col(G.done.iron?'#7dffb0':'#3b4a4a'));readLed.material.color.copy(col(has(CARD)?'#7dffb0':'#ff5a40'));drawFl();hud();
 say('地下《ちか》の洗濯室《せんたくしつ》です。どこかで、機械《きかい》が回《まわ》っています。','這裡是地下室的洗衣間。不知道哪裡有機器在轉。')};
const act={
 bask(){const t=NOTE(),z=NOTEZ();note('note','洗衣籃的紙條',t,z);sheet('',`<p style="font-size:19px">${t}</p>`,[],t,z)},
 bench(){const t=WAL(),z=WALZ();note('wal','長椅上的紙條',t,z);sheet('',`<p style="font-size:19px">${t}</p>`,[],t,z)},
 lost(){if(G.done.wal)return say('忘《わす》れ物《もの》の箱《はこ》です。あなたのものは、もうありません。','失物箱。已經沒有你的東西了。');
  const[c,s,f]=G.wal,q='忘《わす》れ物《もの》の箱《はこ》に、財布《さいふ》が六《むっ》つあります。あなたの財布《さいふ》は、どれですか。',key=w=>w.join(),l=[[c,s,f],[(c+1)%3,s,f],[c,1-s,f],[c,s,1-f],[(c+2)%3,1-s,f],[(c+1)%3,s,1-f]],m=mix(l);
  sheet('p',`<p style="font-size:18px;padding-right:44px">${q}</p><div class="pick" style="grid-template-columns:repeat(3,1fr)">${m.map(([c,s,f],i)=>`<button aria-label="第 ${i+1} 個錢包" style="--b:#efe3cf;min-height:96px;padding:0"><svg viewBox="0 0 100 100" width="84" height="84" aria-hidden="true"><g transform="translate(50 50) scale(${s?1:.55})" stroke="#2c2548" stroke-width="${s?3:5}" stroke-linejoin="round">${f?`<rect x="-42" y="-30" width="84" height="62" rx="8" fill="${WC[c][2]}"/><path d="M-42 -8H42" fill="none"/><circle cx="0" cy="-8" r="7" fill="#f0c35a"/>`:`<circle r="38" cy="4" fill="${WC[c][2]}"/><path d="M-36 -8Q0 8 36 -8" fill="none"/><circle cx="0" cy="-36" r="6" fill="#f0c35a"/>`}</g></svg></button>`).join('')}</div>`,[],q,'失物箱裡有六個錢包。哪一個是你的？');
  each('.pick button',i=>{close();if(key(m[i])!==key(G.wal))return say('それは、違《ちが》います。いすの上《うえ》のメモを、もう一度《いちど》読《よ》んでください。','那個不對。再讀一次長椅上的紙條。');G.done.wal=1;take(BILL);say('あなたの財布《さいふ》です！千円札《せんえんさつ》が一枚《いちまい》入《はい》っていました。','是你的錢包！裡面有一張千圓鈔票。')})},
 chg(){const t=CHG(),z=CHGZ();note('chg','兌幣機的說明',t,z);if(G.done.chg)return say('もう、お金《かね》を換《か》えました。','已經換過錢了。');
  sheet('p',`<h2>両替機《りょうがえき》</h2><p style="font-size:17px">${t.replace(/\^(?=(赤|青|緑))/g,'<br>')}</p>${has(BILL)?`<div class="pick" style="grid-template-columns:repeat(3,1fr)">${BT.map(b=>`<button style="--b:${b[2]};padding:0;font-size:15px;white-space:nowrap">${b[0]}ボタン</button>`).join('')}</div>`:'<p style="font-size:14px;line-height:1.7;color:#665a80">你還沒有千圓鈔票。</p>'}`,[],t,z);
  if(has(BILL))each('.pick button',i=>{close();const o=G.chg[i];if(o===1){G.done.chg=1;drop(BILL);take(C500);take(C100);return say('五百円玉《ごひゃくえんだま》が一枚《いちまい》と、百円玉《ひゃくえんだま》が五枚《ごまい》出《で》ました。','跑出一個五百圓和五個一百圓。')}
   FX.wrong();say(o?'百円玉《ひゃくえんだま》だけでは、洗剤《せんざい》が買《か》えません。もう一度《いちど》、換《か》えましょう。':'五百円玉《ごひゃくえんだま》だけでは、乾燥機《かんそうき》が使《つか》えません。もう一度《いちど》、換《か》えましょう。',o?'只有一百圓的話買不了洗劑。重新換一次吧。':'只有五百圓的話不能用烘乾機。重新換一次吧。')})},
 dry(){if(G.got[0]){const t=MEMO(),z=MEMOZ();return sheet('',`<p style="font-size:14px;line-height:1.6">コートのポケットのメモ</p><p style="font-size:19px">${t}</p>`,[],t,z)}
  const t=DRY(),z=DRYZ();note('dry','烘乾機的說明',t,z);let a=-1,n=0;
  sheet('p',`<h2>[乾燥機《かんそうき》|烘乾機]</h2><p style="font-size:16px;line-height:1.95">${t.replace(/\^/g,'<br>')}</p>${has(C100)?`<div class="pick" id="tmp"><button style="--b:#3a76c4">低《ひく》い温度《おんど》</button><button style="--b:#d8503d">高《たか》い温度《おんど》</button></div><div class="pick" id="num" style="grid-template-columns:repeat(5,1fr)">${[1,2,3,4,5].map(i=>`<button aria-label="${i} 個一百圓" style="padding:0">${YN[i]}</button>`).join('')}</div><p style="font-size:13px;line-height:1.6;color:#665a80">下面一排是要投幾個一百圓。</p>`:'<p style="font-size:14px;line-height:1.7;color:#665a80">裡面有一件藍色外套在轉，要一百圓硬幣才能烘乾。</p>'}`,has(C100)?[['スタート',()=>{if(a<0||!n)return;close();const[x,y]=need();
   if(a!==x)return say('温度《おんど》が違《ちが》うようです。コートは、何《なに》でできていますか。','溫度好像不對。外套是什麼材質做的？');if(n!==y)return say('時間《じかん》が違《ちが》うようです。百円《ひゃくえん》で、十分《じゅっぷん》ですよ。','時間好像不對。一百圓是十分鐘喔。');
   on.hot=1;G.got[0]=1;drop(C100);take(COAT);coat.visible=false;const m=MEMO();note('memo','外套口袋的紙條',m,MEMOZ());const h=HELLO+'^ポケットに、メモが入《はい》っています。^'+m;sheet('',`<p style="font-size:18px">${HELLO}</p><hr><p style="font-size:14px;line-height:1.6">ポケットに、メモが入《はい》っています。</p><p style="font-size:18px">${m}</p>`,[],h,HELLOZ+'口袋裡有一張紙條。'+MEMOZ())}]]:[],t,z);
  const sel=(id,k)=>veil.querySelectorAll(id+' button').forEach((b,i)=>b.style.outline=i===k?'4px solid #2c2548':'');each('#tmp button',i=>{a=i;sel('#tmp',i)});each('#num button',i=>{n=i+1;sel('#num',i)})},
 rule(){const t=RULE[G.step],z=RULEZ[G.step];note('rule','洗衣機的說明',t,z);sheet('p',`<h2>洗濯機《せんたくき》の使《つか》い方《かた》</h2><p style="font-size:18px">${t}</p>`,[],t,z)},
 vend(){const t=VT+'^'+VEND.join('^');note('vend','洗劑的說明',t,VENDZ);const ok=has(DIRTY)&&has(C500);
  sheet('p',`<h2>[洗剤《せんざい》|洗劑]</h2><p style="font-size:16px;line-height:1.95">${VT}<br>${VEND.map((x,i)=>`<b>${'ABC'[i]}</b> ${x.replace(/^(エー|ビー|シー)は、/,'')}`).join('<br>')}</p>${ok?`<div class="pick" style="grid-template-columns:repeat(3,1fr)">${['#3a76c4','#3f9160','#c98a1b'].map((c,i)=>`<button style="--b:${c};font-size:24px">${'ABC'[i]}</button>`).join('')}</div>`:`<p style="font-size:14px;line-height:1.7;color:#665a80">${G.got[1]||has(SOAP)?'已經不用再買了。':'還不知道要洗什麼，先不用買。'}</p>`}`,[],t,VENDZ);
  if(ok)each('.pick button',i=>{close();if(i!==G.stain)return say('その洗剤《せんざい》では、きれいになりません。カードの汚《よご》れは、違《ちが》うようです。','那種洗劑洗不乾淨。卡片上的髒污好像不是那一種。');drop(C500);take(SOAP);say('洗剤《せんざい》を買《か》いました。カードを洗《あら》いに行《い》きましょう。','買好洗劑了，去洗卡片吧。')})},
 sink(){if(has(SOAP)&&has(DIRTY)){drop(SOAP);drop(DIRTY);G.got[1]=1;take(CARD);readLed.material.color.copy(col('#7dffb0'));return say('カードが、きれいになりました！これで、エレベーターに乗《の》ることができます。','卡片變乾淨了！這樣就可以搭電梯了。')}
  if(has(DIRTY))return say('水《みず》だけでは、きれいになりません。洗剤《せんざい》を買《か》ってきましょう。','只用水洗不乾淨，去買洗劑吧。');say('手《て》を洗《あら》うところです。水《みず》が、とても冷《つめ》たいです。','這裡是洗手的地方，水好冰。')},
 guide(){const t=GUIDE(),z=GUIDEZ(),q='今日《きょう》、コンビニは何階《なんがい》ですか。';note('guide','樓層表',t,z);const ask=G.done.radio&&!G.got[2];
  sheet('p',`<h2>[案内板《あんないばん》|導覽牌]</h2><p style="font-size:18px">${t.replace(/\^(?!一)/g,'<br>')}</p>${ask?`<hr><p style="font-size:18px">${q}</p><div class="pick" style="grid-template-columns:repeat(5,1fr)">${[1,2,3,4,5].map(i=>`<button aria-label="${i} 樓" style="padding:0">${i}</button>`).join('')}</div>`:G.got[2]?`<p style="font-size:15px;color:#665a80">今天在 ${today()} 樓。</p>`:''}`,[],t+(ask?'^'+q:''),z+(ask?'今天便利商店在幾樓？':''));
  if(ask)each('.pick button',i=>{close();if(i+1===base(G))return say('それは、いつもの階《かい》です。今日《きょう》は違《ちが》います。ラジオをもう一度《いちど》聞《き》いてください。','那是平常的樓層，今天不一樣。再聽一次收音機。');if(i+1!==today())return say('その階《かい》では、違《ちが》うようです。本屋《ほんや》の階《かい》から、順番《じゅんばん》に数《かぞ》えてみましょう。','好像不是那一樓。從書店的樓層開始，照順序數數看。');
   G.got[2]=1;note('floor','今天的便利商店',`${FL[today()]}`,'');say('そうです！その階《かい》へ行《い》きましょう。','沒錯！去那一樓吧。')})},
 iron(){if(G.done.iron)return say('アイロンは、もう熱《あつ》くないです。','熨斗已經不燙了。');note('iron','熨斗的說明',IRON,IRONZ);const o=['コンセントを抜《ぬ》く','スイッチを消《け》す','アイロンに触《さわ》る'],m=mix([0,1,2]);let k=0;
  sheet('',`<p style="font-size:19px">${IRON}</p><div class="pick" style="grid-template-columns:1fr">${m.map(i=>`<button>${o[i]}</button>`).join('')}</div>`,[],IRON,IRONZ);
  each('.pick button',(i,b)=>{const x=m[i];if(x===2){close();FX.wrong();return say('熱《あつ》い！触《さわ》ってはいけません。','好燙！不可以摸。')}if(!k&&x===0){close();FX.wrong();return say('抜《ぬ》く前《まえ》に、することがありますよ。もう一度《いちど》読《よ》んでください。','拔掉之前還有要做的事喔，再讀一次。')}if(!k){if(x===1){k=1;b.disabled=true;b.style.opacity=.35;FX.sfx('switch')}return}
   if(x===0){close();G.done.iron=1;ironLed.material.color.copy(col('#4a3b40'));radLed.material.color.copy(col('#7dffb0'));hud();say('コンセントが空《あ》きました。これで、ラジオを聞《き》くことができます。','插座空出來了，這樣就可以聽收音機了。')}})},
 radio(){if(!G.done.iron)return say('ラジオがつきません。コンセントは、アイロンが使《つか》っています。','收音機打不開，插座被熨斗佔用了。');const t=RADIO(),z=RADIOZ();G.done.radio=1;
  sheet('p',`<h2>[ラジオ|收音機]</h2><p id="sub0" style="font-size:15px;line-height:1.7;color:#665a80">先用聽的，聽不清楚再看字幕。</p><p id="sub" hidden style="font-size:19px">${t}</p>`,[['顯示字幕',e=>{$('sub').hidden=false;$('sub0').hidden=true;e.target.hidden=true;note('radio','收音機的廣播',t,z)}]],t,z)},
 cat(){say('ミケです！洗濯機《せんたくき》の上《うえ》は、暖《あたた》かくて気持《きも》ちがいいようです。','是ミケ！洗衣機上面暖暖的，好像很舒服。')},
 win(){say('窓《まど》から、道《みち》の雪《ゆき》が見《み》えます。まだ、たくさん降《ふ》っています。','從窗戶看得到路上的雪，還下得很大。')},
 w0(){wash(0)},w1(){wash(1)},w2(){wash(2)},
 door(){if(G.done.lock)return cardLock(leave);if(!has(CARD))return say('エレベーターです。カードがないと、動《うご》きません。','是電梯。沒有卡片就不會動。');if(!G.got[2])return say('何階《なんがい》へ行《い》きますか。ラジオと案内板《あんないばん》で、調《しら》べてみましょう。','要去幾樓呢？用收音機和樓層表查查看。');
  const q='カードを入《い》れました。行《い》きたい階《かい》のボタンを押《お》してください。';sheet('p',`<p style="font-size:18px;padding-right:44px">${q}</p><div class="lcd">B1</div><div class="pick" style="grid-template-columns:repeat(5,1fr)">${[1,2,3,4,5].map(i=>`<button aria-label="${i} 樓" style="padding:0;font-size:24px">${i}</button>`).join('')}</div>`,[],q,'插入卡片了。請按要去的樓層。');
  each('.pick button',i=>{close();if(i+1!==today())return say('その階《かい》では、違《ちが》うようです。手帳《てちょう》を見《み》てください。','好像不是那一樓，看一下手帳吧。');cardLock(leave)})}
};
function wash(i){if(!G.got[0])return say('洗濯機《せんたくき》が、三台《さんだい》並《なら》んでいます。ドアは、閉《し》まっています。','三台洗衣機排在一起，門都關著。');if(G.done.wash)return say('もう、何《なに》も入《はい》っていません。','裡面已經沒有東西了。');if(i!==G.wash)return say('カードは、この洗濯機《せんたくき》の中《なか》にはありません。メモをもう一度《いちど》読《よ》みましょう。','卡片不在這台洗衣機裡，再讀一次紙條吧。');
 const q='この洗濯機《せんたくき》です！カードが見《み》えます。どの順番《じゅんばん》で、ドアを開《あ》けますか。',m=mix([0,1,2,3]);let k=0;sheet('p',`<p style="font-size:18px;padding-right:44px">${q}</p><p style="font-size:14px;line-height:1.7;color:#665a80">照牆上的說明，依順序按。</p><div class="pick">${m.map(j=>`<button>${STEP[j]}</button>`).join('')}</div>`,[],q,'就是這台！看得到卡片。要用什麼順序開門？');
 each('.pick button',(j,b)=>{if(m[j]!==SEQ[G.step][k]){close();return say('順番《じゅんばん》が違《ちが》います。壁《かべ》の説明《せつめい》を、もう一度《いちど》読《よ》みましょう。','順序不對，再讀一次牆上的說明吧。')}FX.sfx(['switch','bubble','metal','door'][m[j]]);b.disabled=true;b.style.opacity=.35;if(++k===4){close();G.done.wash=1;take(DIRTY);say(FOUND(),FOUNDZ())}})}
function leave(){G.done.door=1;on.door=1;drawFl();hud();say('コートを着《き》て、エレベーターに乗《の》りました。コンビニで、だれかがあなたを待《ま》っています。','你穿上外套，搭上電梯。便利商店裡，有人在等你。','旁白');
 walk(aim([.7,1.45,.95],[.7,1.4,2]),500,()=>setTimeout(()=>walk(aim([.7,1.45,2.45],[.7,1.5,4]),1500),still?0:600));setTimeout(()=>finish(null,'下一間是便利商店，還在準備。'),still?100:4200)}
const TIPS=[
 ['bask',()=>!G.got[0]&&!G.seen.bask,()=>'まず、洗濯《せんたく》かごのメモを読《よ》みましょう。',()=>'先讀洗衣籃裡的紙條。'],
 ['bench',()=>!G.done.wal,()=>'いすの上《うえ》に、メモがあります。財布《さいふ》は、忘《わす》れ物《もの》の箱《はこ》の中《なか》です。',()=>`千圓鈔票在錢包裡。長椅上的紙條說是${['小','大'][G.wal[1]]}的、${['圓','方'][G.wal[2]]}形、${WC[G.wal[0]][1]}的錢包。`],
 ['chg',()=>G.done.wal&&!G.done.chg,()=>'五百円玉《ごひゃくえんだま》も、百円玉《ひゃくえんだま》も必要《ひつよう》です。',()=>`兌幣機按${BT[G.chg.indexOf(1)][1]}按鈕，兩種硬幣都會有。`],
 ['dry',()=>!G.got[0],()=>'コートは、何《なに》でできていますか。乾燥機《かんそうき》の説明《せつめい》も読《よ》んでください。',()=>`外套是${MATZ[G.mat]}：烘乾機選${TPZ[need()[0]]}，投 ${need()[1]} 個一百圓。`],
 ['wash',()=>G.got[0]&&!G.done.wash,()=>'カードは、洗濯機《せんたくき》の中《なか》です。壁《かべ》の説明《せつめい》の順番《じゅんばん》で、ドアを開《あ》けます。',()=>`${SIDE[G.wash]}的洗衣機。順序是：${SEQ[G.step].map(i=>['按停止鍵','排水','解鎖','開門'][i]).join('、')}。`],
 ['vend',()=>has(DIRTY)&&!has(SOAP),()=>'カードの汚《よご》れは何《なん》ですか。その汚《よご》れに使《つか》う洗剤《せんざい》を買《か》います。',()=>`卡片上是${STAINZ[G.stain]}，買 ${'ABC'[G.stain]}。`],
 ['sink',()=>has(SOAP),()=>'手《て》を洗《あら》うところで、カードを洗《あら》いましょう。',()=>'到洗手台洗卡片。'],
 ['iron',()=>!G.done.iron,()=>'アイロンがまだついています。スイッチを消《け》してから、コンセントを抜《ぬ》いてください。',()=>'熨斗先關開關，再拔插頭，收音機才有插座。'],
 ['radio',()=>G.done.iron&&!G.done.radio,()=>'ラジオを聞《き》いてください。コンビニのお知《し》らせがあります。',()=>'聽收音機，裡面有便利商店的消息。'],
 ['guide',()=>G.done.radio&&!G.got[2],()=>'案内板《あんないばん》を見《み》て、いつもの階《かい》を調《しら》べます。今日《きょう》は、その階《かい》ではありません。',()=>`平常在 ${base(G)} 樓，今天在${G.td?'上':'下'}一層，所以是 ${today()} 樓。`],
 ['door',()=>G.got.every(Boolean),()=>'準備《じゅんび》ができました。エレベーターに乗《の》りましょう。',()=>`去搭電梯，按 ${today()} 樓。`]];
const allVoice=()=>{const o=[],R=n=>[...Array(n).keys()],keep=G;G=fresh();R(3).forEach(i=>{G.mat=G.stain=G.wash=i;o.push(NOTE(),FOUND(),MEMO());R(2).forEach(s=>R(2).forEach(f=>{G.wal=[i,s,f];o.push(WAL())}));G.chg=[i,(i+1)%3,(i+2)%3];o.push(CHG())});
 R(2).forEach(i=>{G.tb=G.td=G.fu=i;G.fb=4+i;o.push(DRY(),RADIO(),GUIDE())});o.push(...RULE,VT,...VEND,IRON,HELLO,'ポケットに、メモが入《はい》っています。',...WHERE);G=keep;return o};
// 音效、動作、旁白（fx.js）
const sfx={w0:'metal',w1:'metal',w2:'metal',cat:'purr',rule:'paper',win:'soft',dry:'metal',vend:'switch',chg:'metal',sink:'bubble',guide:'paper',lost:'wood',bench:'paper',iron:'metal',radio:'switch',bask:'cloth',door:'metal'},
 move={cat:'hop',door:'none',win:'none',rule:'none',guide:'none',iron:'none',radio:'shake',w0:'shake',w1:'shake',w2:'shake'};
const intro={bask:['洗濯《せんたく》かごに、メモが入《はい》っています。','洗衣籃裡有一張紙條。'],bench:['いすの上《うえ》に、だれかがメモを置《お》いていきました。','有人在長椅上留了一張紙條。'],dry:['中《なか》で、青《あお》いコートが回《まわ》っています。','裡面有一件藍色外套在轉。',()=>!G.got[0]],chg:['千円札《せんえんさつ》を換《か》える機械《きかい》です。','換千圓鈔票的機器。',()=>!G.done.chg],vend:['洗剤《せんざい》を売《う》っている機械《きかい》です。三《みっ》つ種類《しゅるい》があります。','賣洗劑的機器，有三種。'],iron:['アイロンがついたままです。危《あぶ》ないですよ！','熨斗還開著，很危險喔！',()=>!G.done.iron],guide:['この建物《たてもの》には、いろいろなお店《みせ》があります。','這棟大樓裡有各種店。'],radio:['ラジオから、声《こえ》が聞《き》こえてきました。','收音機傳來了聲音。',()=>G.done.iron]};
const views=[['dry','大《おお》きい機械《きかい》の中《なか》で、何《なに》か青《あお》いものが回《まわ》っています。','大機器裡面有藍色的東西在轉。',()=>!G.got[0]],['cat','洗濯機《せんたくき》の上《うえ》で、ミケが寝《ね》ています。いつ来《き》たのでしょうか。','ミケ在洗衣機上睡覺，是什麼時候來的呢？'],['iron','だれかが、アイロンを消《け》すのを忘《わす》れています。','有人忘記把熨斗關掉了。',()=>!G.done.iron],['bask','ドアの近《ちか》くに、洗濯《せんたく》かごがあります。','門附近有一個洗衣籃。',()=>!G.got[0]],['lost','忘《わす》れ物《もの》の箱《はこ》です。傘《かさ》や帽子《ぼうし》が入《はい》っています。','失物箱，裡面有雨傘和帽子。',()=>!G.done.wal],['vend','ここでは、洗剤《せんざい》も買《か》えるようです。','這裡好像也買得到洗劑。'],['door','エレベーターがあります。上《うえ》に行《い》けば、外《そと》に出《で》られそうです。','有電梯。上去的話，好像就能出去。'],['bench','いすの上《うえ》に、黄色《きいろ》いメモが見《み》えます。','長椅上看得到黃色的紙條。',()=>!G.done.wal]];
const idle=t=>{drums.forEach((d,i)=>{if(!(G.done.wash&&i===G.wash))d.rotation.z=-t*(1.1+i*.25)});coat.rotation.z=-t*.9;cat.scale.y=1+Math.sin(t*1.8)*.025};
return{sfx,move,intro,views,idle,snow:[-.3,2.06,1.2,.42,-1.945],places,HOME,NEAR,TIPS,act,on,v,show,start,slots,allVoice,look:[.6,-.35]}}});
}
