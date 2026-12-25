// 第二間：203 号室。聽電話留言、讀日記，找出誰在說謊
{
const fresh=()=>({who:rnd(4),day:rnd(2),dates:mix([0,1,2,3,4,5]).slice(0,4),box:mix([1,2,3,4,5,6,7,8,9]).slice(0,3),liar:rnd(3),hide:rnd(3),can:rnd(2),feed:rnd(4),rid:rnd(5),
 got:[0,0,0],bag:['マフラー'],done:{},notes:{},seen:{},words:{},hints:0,t:0});
ROOMS.push({id:'203',title:'203 号室',key:'escape_203',voice:'voice/escape-203.json',fresh,build(){
const W='#a3c4ba',H=2.7,WD='#7a4f36',wall=(w,h,x,y,p)=>box(w,h,.16,W,x,y,-.08,p,.006);
const B=new T.Group();B.position.z=-2;S.add(B);
const L=new T.Group();L.position.x=-2;L.rotation.y=Math.PI/2;S.add(L);
const RW=new T.Group();RW.position.x=2;RW.rotation.y=-Math.PI/2;S.add(RW);
const FW=new T.Group();FW.position.z=2;FW.rotation.y=Math.PI;S.add(FW);
// 地板、天花板、牆
const wood=tex(1024,1024,g=>{for(let i=0;i<9;i++)for(let j=-1;j<4;j++){g.fillStyle=['#9a6a49','#8f6042','#a57450','#87593c'][(i*3+j*2+8)%4];g.fillRect(i*114,j*300+(i%3)*100,112,298);g.strokeStyle='#5f3c2633';for(let k=0;k<5;k++){g.beginPath();g.moveTo(i*114+12+k*20,j*300+(i%3)*100);g.lineTo(i*114+15+k*20,j*300+(i%3)*100+294);g.stroke()}}});
const fl=pic(4.1,4.1,wood,0,0,0);fl.rotation.x=-Math.PI/2;box(4.3,.1,4.3,'#eee6da',0,H+.05,0,S,.01).castShadow=false;
wall(1.51,H,-1.405,H/2,B);wall(1.45,H,1.375,H/2,B);wall(1.3,.62,0,.31,B);wall(1.3,.38,0,H-.19,B);wall(4.2,H,0,H/2,L);wall(4.2,H,0,H/2,RW);
wall(.45,H,-1.915,H/2,FW);wall(2.91,H,.645,H/2,FW);wall(.88,.62,-1.25,H-.31,FW);
[[B,4,0],[L,4,0],[RW,4,0],[FW,2.8,.6]].forEach(([p,w,x])=>{box(w,.1,.03,'#f4efe6',x,.05,.012,p,.01);box(w,.05,.035,'#f4efe6',x,H-.04,.012,p,.01)});
{const c=document.createElement('canvas');const rug=tex(700,700,g=>{[['#c4614a',345],['#f1e3cc',300],['#c4614a',285],['#e0a24a',215],['#f1e3cc',200],['#c4614a',185],['#f1e3cc',70]].forEach(([k,r])=>{g.fillStyle=k;g.beginPath();g.arc(350,350,r,0,7);g.fill()});g.fillStyle='#8f3f34';for(let i=0;i<24;i++){const a=i*Math.PI/12;g.beginPath();g.arc(350+Math.cos(a)*250,350+Math.sin(a)*250,9,0,7);g.fill()}});
 const m=new T.Mesh(new T.CircleGeometry(.95,64),new T.MeshStandardMaterial({map:rug,roughness:1}));m.rotation.x=-Math.PI/2;m.position.set(.1,.012,.45);m.receiveShadow=true;S.add(m)}
// 窗外在下雪
const snow=tex(800,1050,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#1d2a5c');s.addColorStop(1,'#7f86bb');g.fillStyle=s;g.fillRect(0,0,w,h);
 [[0,470,230,'#2d3568'],[210,380,200,'#262d5c'],[430,520,180,'#2d3568'],[590,430,230,'#232a57']].forEach(([x,y,a,c],k)=>{g.fillStyle=c;g.fillRect(x,y,a,h);g.fillStyle='#e9eefb';g.beginPath();g.roundRect(x-6,y-16,a+12,30,14);g.fill();for(let i=0;i<4;i++)for(let j=0;j<8;j++)if((i*5+j*3+k)%4<2){g.fillStyle='#ffd68a';g.fillRect(x+20+i*a/4.6,y+48+j*62,22,30)}});
 g.fillStyle='#e8304f';g.fillRect(452,640,58,220);g.fillStyle='#fff';g.font='700 44px '+F;g.textAlign='center';[...'ラーメン'].forEach((c,i)=>c==='ー'?g.fillRect(478,704,7,36):g.fillText(c,481,688+i*50));
 g.fillStyle='#fff';for(let i=0;i<150;i++){g.globalAlpha=.55+i%4*.15;g.beginPath();g.arc(i*137.5%w,i*211.3%h,3+i%4*2,0,7);g.fill()}g.globalAlpha=1});
pic(1.5,1.86,snow,0,1.47,-.14,B,1);tag('win',box(1.36,.06,.08,'#fff',0,.62,-.03,B,.01));[[1.36,.06,0,2.32],[.06,1.7,-.65,1.47],[.06,1.7,.65,1.47],[.045,1.7,0,1.47],[1.3,.045,0,1.6]].forEach(a=>box(a[0],a[1],.08,'#fff',a[2],a[3],-.03,B,.01));box(1.5,.05,.18,'#fff',0,.6,.05,B,.015);
{cyl(.016,.016,1.9,'#5b3d2a',0,2.45,.1,B).rotation.z=Math.PI/2;const g=new T.PlaneGeometry(.34,1.95,40,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*60)*.028);g.computeVertexNormals();[-.8,.8].forEach(x=>tag('win',put(g,mat('#e3b04b',{side:T.DoubleSide}),x,1.45,.1,B)))}
// 床、枕頭、小熊
ao(-1.45,-.9,1.12,2.1);
{const b=new T.Group();b.position.set(-1.45,0,-.92);S.add(b);box(1.06,.24,2.06,WD,0,.17,0,b,.02);box(1.08,.8,.06,WD,0,.45,-1.03,b,.025);box(1.0,.2,1.96,'#f7f1e6',0,.38,0,b,.06);
 const q=box(1.09,.17,1.36,new T.MeshStandardMaterial({color:col('#34507f'),roughness:.95}),0,.45,.32,b,.07);box(1.1,.175,.2,'#f1e3cc',0,.452,-.3,b,.07);
 for(let i=0;i<4;i++)for(let j=0;j<5;j++){const s=put(new T.CircleGeometry(.028,16),glow('#a9bfe0'),-.39+i*.26+(j%2)*.06,.5365,-.1+j*.21,b);s.rotation.x=-Math.PI/2;s.castShadow=false}
 const p=tag('diary',box(.66,.15,.38,'#fff',0,.545,-.72,b,.07));p.rotation.x=-.1}
const diary=tag('diary',box(.24,.045,.3,'#a83f4b',-1.18,.5,-1.42));diary.rotation.y=.35;
const bear=tag('bear',new T.Group());bear.position.set(-1.5,.54,-.12);bear.rotation.y=Math.PI/2-.35;S.add(bear);
{const f='#b9824f',m='#ead0a6',k='#3a2a2c';ball(.14,f,0,.12,0,bear,1,1.05,.9);ball(.085,m,0,.11,.07,bear,1,1.05,.8);ball(.125,f,0,.335,.01,bear,1.05,.95,.95);[-1,1].forEach(s=>{ball(.045,f,s*.095,.435,0,bear);ball(.028,m,s*.095,.435,.03,bear);ball(.055,f,s*.09,.035,.13,bear,1,.95,1.1);ball(.032,m,s*.09,.035,.182,bear,1,1,.4);ball(.042,f,s*.145,.17,.05,bear,.85,1.4,.85);ball(.013,k,s*.045,.355,.12,bear)});ball(.052,m,0,.305,.105,bear,1.1,.8,.8);ball(.017,k,0,.325,.148,bear,1.3,.9,.8)}
const bscarf=new T.Group();bear.add(bscarf);{const t=put(new T.TorusGeometry(.095,.034,12,26),'#d8503d',0,.23,.01,bscarf);t.rotation.x=Math.PI/2;box(.055,.16,.025,'#d8503d',.06,.15,.115,bscarf,.01)}
// 軟木板和三個人的照片
const HAIR=['#3a2a2c','#7a4a2a','#2c2f45'],SHIRT=['#4b86c9','#e0a24a','#5a9a72'],face=(g,x,y,r,i)=>{g.save();g.translate(x,y);g.scale(r/100,r/100);g.fillStyle=['#dbe8f3','#f6e6c4','#dcecdf'][i];g.fillRect(-100,-100,200,200);g.beginPath();g.rect(-100,-100,200,200);g.clip();
 g.fillStyle=SHIRT[i];g.beginPath();g.ellipse(0,120,78,66,0,0,7);g.fill();g.fillStyle='#f3cba6';g.fillRect(-14,38,28,34);if(i===1){g.fillStyle=HAIR[i];g.beginPath();g.ellipse(0,14,66,78,0,0,7);g.fill()}g.fillStyle='#f7d3b0';g.beginPath();g.ellipse(0,0,48,54,0,0,7);g.fill();
 g.fillStyle=HAIR[i];g.beginPath();g.arc(0,-14,54,Math.PI,0);g.quadraticCurveTo(i===2?10:40,-34,i===0?-20:0,-24);g.quadraticCurveTo(-46,-20,-54,-14);g.fill();g.fillStyle='#3a2a2c';[-18,18].forEach(a=>{g.beginPath();g.arc(a,4,5,0,7);g.fill()});g.strokeStyle='#3a2a2c';g.lineWidth=4;if(i===0)[-18,18].forEach(a=>{g.beginPath();g.arc(a,4,14,0,7);g.stroke()});g.strokeStyle='#b4553f';g.beginPath();g.arc(0,18,13,.3,2.8);g.stroke();g.restore()};
const PIC=[0,1,2].map(i=>tex(200,200,g=>face(g,100,100,100,i)));
{const c=tag('board',new T.Group());c.position.set(.55,1.62,0);L.add(c);box(1.24,.8,.04,WD,0,0,.02,c,.012);box(1.16,.72,.02,'#cfa06b',0,0,.036,c,.004);
 [0,1,2].forEach(i=>{const x=(i-1)*.37,q=new T.Group();q.position.set(x,.0,.05);q.rotation.z=[.05,-.03,.04][i];c.add(q);box(.3,.52,.008,'#fffaf0',0,0,0,q,.003);pic(.25,.25,PIC[i],0,.1,.006,q);pic(.26,.14,tex(260,140,g=>{g.fillStyle='#443';g.font='700 40px '+F;g.textAlign='center';g.fillText(['田中','鈴木','佐藤'][i],130,48);g.fillStyle='#4434';g.fillRect(20,72,220,8);g.fillRect(20,98,170,8)}),0,-.14,.006,q).material.transparent=true;ball(.018,['#d8503d','#4b86c9','#e0a24a'][i],0,.245,.012,q)})}
// 沙發
ao(-1.55,.88,.95,1.25);
{const c=tag('sofa',new T.Group());c.position.set(-1.55,0,.88);S.add(c);const m='#d9963c',d='#c98530';box(.86,.28,1.2,d,0,.24,0,c,.07);box(.26,.78,1.2,m,-.31,.46,0,c,.1);[-1,1].forEach(s=>box(.84,.5,.2,m,0,.33,s*.56,c,.08));[-.24,.24].forEach(z=>box(.6,.16,.47,'#e6a94f',.1,.42,z,c,.06));const p=box(.14,.34,.36,'#4f7f86',-.05,.63,.27,c,.06);p.rotation.z=.28;[[-.35,-.5],[-.35,.5],[.35,-.5],[.35,.5]].forEach(([x,z])=>cyl(.022,.016,.1,WD,x,.05,z,c))}
// 書架
ao(-1.3,1.84,1.05,.4);
{const c=tag('shelf',new T.Group());c.position.set(1.3,0,.17);FW.add(c);box(.98,1.7,.02,WD,0,.87,-.15,c,.004);[-.48,.48].forEach(x=>box(.035,1.74,.32,WD,x,.87,0,c,.01));[.06,.48,.9,1.32,1.73].forEach(y=>box(.96,.035,.32,WD,0,y,0,c,.01));
 [0,1,2].forEach(r=>{let x=-.43;for(let i=0;i<13-r*2;i++){const w=.035+(i*7+r*3)%5*.009,h=.24+(i*5+r)%4*.03;if(x+w>.42)break;box(w,h,.21,['#c4614a','#e0b45a','#4f7f86','#f1e3cc','#6a578f','#5a9a72','#34507f'][(i*3+r*2)%7],x+w/2,.08+r*.42+h/2,.02,c,.005);x+=w+.004}});
 ball(.09,'#4f7f86',-.25,1.42,.02,c,1,.95,1);cyl(.035,.05,.1,'#4f7f86',-.25,1.52,.02,c);box(.3,.2,.2,'#e0b45a',.2,1.44,.02,c,.02);box(.44,.24,.26,'#d8b88a',.1,1.87,0,c,.03);box(.46,.03,.28,'#c29f6c',.1,2.0,0,c,.01)}
// 書桌：電話、照片、檯燈
ao(.98,-1.7,1.5,.6);
{const m='#c08a5c';box(1.42,.05,.58,m,.98,.74,.32,B,.015);[[.33,.08],[1.63,.08],[.33,.56],[1.63,.56]].forEach(([x,z])=>box(.05,.72,.05,m,x,.36,z,B,.01));box(.42,.3,.5,'#b67f52',1.4,.57,.32,B,.012);box(.36,.11,.02,'#c9966a',1.4,.64,.575,B,.006);box(.36,.11,.02,'#c9966a',1.4,.5,.575,B,.006);[.64,.5].forEach(y=>ball(.014,'#5b3d2a',1.4,y,.595,B))}
const tel=tag('tel',new T.Group());tel.position.set(.52,.765,.33);tel.rotation.y=.15;B.add(tel);
box(.3,.06,.24,'#f4efe6',0,.03,0,tel,.02);{const h=box(.075,.05,.25,'#e6ddcf',-.095,.085,0,tel,.024);h.rotation.x=.02}box(.12,.008,.06,'#2c3c3a',.06,.062,-.06,tel,.003);const led=ball(.012,glow('#ff5a40'),.125,.066,-.06,tel);for(let i=0;i<9;i++)box(.026,.012,.02,'#b9b0a4',.025+i%3*.036,.064,.005+(i/3|0)*.03,tel,.003);
const photo=tag('photo',new T.Group());photo.position.set(.96,.765,.24);photo.rotation.x=-.16;B.add(photo);
const drawPhoto=(g,full)=>{g.fillStyle='#24305e';g.fillRect(0,0,480,360);g.fillStyle='#8b3a34';g.fillRect(60,70,360,230);g.fillStyle='#e8304f';g.fillRect(60,70,360,52);g.fillStyle='#fff';g.font='700 38px '+F;g.textAlign='center';g.fillText('ラーメン',240,110);g.fillStyle='#ffd68a';g.fillRect(90,140,300,90);g.fillStyle='#e9eefb';g.fillRect(0,292,480,68);
 // 你（背影般的簡單人形）和圍紅圍巾的朋友
 [[185,'#3a5f9c','#3a2a2c'],[298,'#f1e3cc','#7a4a2a']].forEach(([x,c,h],i)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,318,46,74,0,0,7);g.fill();g.fillStyle='#f7d3b0';g.beginPath();g.arc(x,212,31,0,7);g.fill();g.fillStyle=h;g.beginPath();g.arc(x,204,34,Math.PI,0);g.quadraticCurveTo(x,196,x-34,204);g.fill();g.fillStyle='#3a2a2c';[-10,10].forEach(a=>{g.beginPath();g.arc(x+a,216,3.2,0,7);g.fill()});g.strokeStyle='#b4553f';g.lineWidth=3;g.beginPath();g.arc(x,222,8,.3,2.8);g.stroke();if(i){g.fillStyle='#d8303d';g.beginPath();g.roundRect(x-34,240,68,20,9);g.fill();g.fillRect(x+8,250,16,48)}});
 g.fillStyle='#fff';for(let i=0;i<50;i++){g.beginPath();g.arc(i*97.3%480,i*61.7%300,2.5+i%3,0,7);g.fill()}
 if(!full){g.fillStyle='#f4efe6';g.beginPath();g.moveTo(240,0);g.lineTo(262,60);g.lineTo(236,118);g.lineTo(268,180);g.lineTo(244,236);g.lineTo(262,300);g.lineTo(248,360);g.lineTo(480,360);g.lineTo(480,0);g.fill()}};
box(.36,.28,.025,WD,0,.145,0,photo,.008);const ph=tag('photo',pic(.31,.232,tex(480,360,()=>{}),0,.145,.015,photo));
const stand=tag('lamp',new T.Group());stand.position.set(1.5,.765,.2);B.add(stand);cyl(.075,.085,.025,'#2f6f78',0,.012,0,stand);{const a=cyl(.01,.01,.3,'#e0b45a',-.03,.16,0,stand);a.rotation.z=.2;const b=cyl(.01,.01,.24,'#e0b45a',-.12,.36,.04,stand);b.rotation.z=1.0}
const lhead=cyl(.035,.1,.13,mat('#2f6f78',{side:T.DoubleSide,emissive:col('#5a7bff'),emissiveIntensity:0}),-.23,.4,.06,stand,1);lhead.rotation.z=-.35;const lb=ball(.038,glow('#554f66'),-.215,.365,.06,stand);
{box(.4,.07,.4,'#4f7f86',.62,.44,.95,B,.03);[[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]].forEach(([x,z])=>cyl(.014,.012,.41,WD,.62+x,.205,.95+z,B));ao(.62,-1.05,.42,.42)}
// 白色的畫
box(.78,.66,.04,'#e0b45a',1.25,1.68,.02,B,.012);tag('art',pic(.68,.56,tex(340,280,g=>{g.fillStyle='#fbf8f1';g.fillRect(0,0,340,280);g.strokeStyle='#ece5d8';for(let i=0;i<40;i++){g.beginPath();g.moveTo(i*37%340,i*53%280);g.lineTo(i*37%340+40,i*53%280+3);g.stroke()}}),1.25,1.68,.045,B));
const uv=pic(.68,.56,tex(680,560,()=>{}),1.25,1.68,.05,B,1);Object.assign(uv.material,{transparent:true,opacity:0,depthWrite:false});uv.receiveShadow=false;
// 盆栽
ao(-.62,-1.68,.32,.32);{const p=tag('plant',new T.Group());p.position.set(-.62,0,-1.68);S.add(p);cyl(.15,.11,.26,'#c4614a',0,.13,0,p);cyl(.135,.135,.02,'#4a3226',0,.255,0,p);for(let i=0;i<13;i++){const a=i*2.4,l=.3+i%4*.09,o=put(new T.SphereGeometry(1,14,10),i%2?'#5a9a72':'#3f7f5c',Math.cos(a)*.1,.28+l*.6,Math.sin(a)*.1,p);o.scale.set(.085,l*.5,.02);o.rotation.set(Math.sin(a)*.6,-a,-Math.cos(a)*.6)}}
// 右牆：矮櫃、金魚缸、罐子、保險箱、生日表
ao(1.76,-.35,.55,1.5);
{const c=new T.Group();c.position.set(-.35,0,.24);RW.add(c);box(1.4,.7,.44,'#f1e3cc',0,.36,0,c,.015);[-.46,0,.46].forEach(x=>{box(.43,.6,.02,'#e2cda8',x,.36,.225,c,.008);ball(.016,WD,x+.15,.38,.245,c)});box(1.44,.04,.48,WD,0,.725,0,c,.012);
 const f=tag('fish',new T.Group());f.position.set(-.28,.745,0);c.add(f);const gl=(o,x)=>new T.MeshStandardMaterial({color:col(x),transparent:true,opacity:o,roughness:.1,depthWrite:false});
 const w=box(.64,.32,.3,gl(.35,'#5fb6d6'),0,.18,0,f,.01),g1=box(.68,.42,.34,gl(.14,'#e8fbff'),0,.21,0,f,.01);[w,g1].forEach(o=>o.castShadow=false);box(.68,.02,.34,'#33404a',0,.01,0,f,.004);box(.68,.02,.34,'#33404a',0,.425,0,f,.004);box(.62,.05,.28,'#e7c98f',0,.045,0,f,.02);
 [-.22,-.17,.2,.25].forEach((x,i)=>{const o=ball(1,'#4f9a63',x,.16,-.06+i%2*.05,f);o.scale.set(.012,.11+i%2*.03,.02)});box(.1,.09,.08,'#8d8a9c',.05,.1,-.05,f,.03);
 [0,1].forEach(i=>box(.12,.15,.12,i?'#d8503d':'#3a76c4',.24+i*.2,.82,.02,c,.02));tag('fish',c.children[c.children.length-1]);tag('fish',c.children[c.children.length-2]);[0,1].forEach(i=>cyl(.05,.05,.02,'#e9e4da',.24+i*.2,.905,.02,c))
 Rm.tank=f}
const gold=[0,1].map(i=>{const g=new T.Group();Rm.tank.add(g);const c=i?'#ff9a3c':'#f2602c';ball(.045,c,0,0,0,g,1.35,.9,.6);const t=put(new T.ConeGeometry(.036,.06,4),c,-.075,0,0,g);t.rotation.z=-Math.PI/2;t.scale.z=.35;ball(.007,'#222',.04,.01,.024,g);return g});
const key2=new T.Group();Rm.tank.add(key2);key2.position.set(-.05,.085,.08);{const t=put(new T.TorusGeometry(.018,.006,8,18),'#f0c35a',0,0,0,key2);t.rotation.x=Math.PI/2;box(.06,.008,.01,'#f0c35a',.045,0,0,key2,.002)}
ao(1.72,.98,.58,.58);
const safe=tag('safe',new T.Group());safe.position.set(.98,0,.29);RW.add(safe);box(.54,.54,.5,'#59606e',0,.29,0,safe,.03);box(.5,.5,.05,'#3f4450',0,.29,.24,safe,.012);const sd=new T.Group();sd.position.set(-.22,.29,.27);safe.add(sd);box(.44,.44,.04,'#6d7585',.22,0,0,sd,.015);{const k=cyl(.07,.07,.03,'#d8d2de',.2,.03,.03,sd);k.rotation.x=Math.PI/2;box(.012,.05,.012,'#d8503d',.2,.065,.05,sd,.003);box(.12,.025,.03,'#d8d2de',.33,-.12,.035,sd,.01)}
const bd=tag('bd',pic(.62,.76,tex(620,760,()=>{}),.98,1.6,.03,RW));box(.68,.82,.02,'#fff',.98,1.6,.012,RW,.006);
const PN=['おばあちゃん','おじいちゃん','お父《とう》さん','妹《いもうと》'],PZ=['奶奶','爺爺','爸爸','妹妹'],DATES=[[4,8,'四月八日《しがつようか》'],[7,20,'七月二十日《しちがつはつか》'],[9,14,'九月十四日《くがつじゅうよっか》'],[11,5,'十一月五日《じゅういちがついつか》'],[2,10,'二月十日《にがつとおか》'],[6,24,'六月二十四日《ろくがつにじゅうよっか》']];
const bareT=t=>t.replace(/《.+?》/g,'');
const drawBd=()=>redraw(bd,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,620,760);g.fillStyle='#c4614a';g.fillRect(0,0,620,120);g.fillStyle='#fff';g.font='700 62px '+F;g.textAlign='center';g.fillText('家族の誕生日',310,84);['#e0a24a','#4f7f86','#34507f','#c96f8a'].forEach((c,i)=>{const y=205+i*138;g.fillStyle=c;g.beginPath();g.arc(70,y,34,0,7);g.fill();g.fillStyle='#443';g.textAlign='left';g.font='700 42px '+F;g.fillText(bareT(PN[i]),126,y-10);g.fillStyle='#b4412f';g.font='700 40px '+F;g.fillText(bareT(DATES[G.dates[i]][2]),126,y+42)})});
// 門、門外的走廊、包裹箱
const D=tag('door',new T.Group());D.position.set(-1.67,0,-.06);FW.add(D);box(.84,2.08,.06,'#c2513f',.42,1.045,0,D,.015);box(.62,.72,.02,'#cf6350',.42,1.52,.035,D,.01);box(.62,.62,.02,'#cf6350',.42,.5,.035,D,.01);box(.13,.32,.03,'#f0c35a',.71,1.02,.045,D,.012);[.09,-.02].forEach((y,i)=>{const k=cyl(.02,.02,.012,'#33283f',.71,1.02+y,.063,D);k.rotation.x=Math.PI/2});ball(.03,'#f0c35a',.71,.9,.075,D);
[-1.7,-.8].forEach(x=>box(.05,2.1,.2,WD,x,1.05,-.06,FW,.01));box(.95,.05,.2,WD,-1.25,2.1,-.06,FW,.01);
{const c=new T.Group();c.position.set(-1.25,0,-.2);FW.add(c);box(5,.06,2.2,'#8a7f98',0,-.03,-1.1,c,.01);box(5,2.8,.1,'#e6d7c0',0,1.4,-2.2,c,.01);box(5,.08,2.2,'#d8c8b2',0,2.6,-1.1,c,.01);box(1.0,2.1,.06,'#33404a',0,1.05,-2.13,c,.01);for(let i=0;i<7;i++)box(.9,.05,.24,'#a79bb5',0,.95-i*.15,-2.05+i*.03,c,.008);
 pic(.9,.34,tex(720,272,g=>{g.fillStyle='#2f6f78';g.fillRect(0,0,720,272);g.fillStyle='#fff';g.font='700 96px '+F;g.textAlign='center';g.fillText('洗濯室',330,122);g.font='700 62px '+F;g.fillText('地下一階',330,218);g.lineWidth=16;g.strokeStyle='#fff';g.lineCap='round';g.beginPath();g.moveTo(630,70);g.lineTo(630,200);g.moveTo(590,160);g.lineTo(630,204);g.lineTo(670,160);g.stroke()}),0,1.75,-2.05,c);box(.5,.05,.16,glow('#ffe9b8'),0,2.5,-1.3,c,.01)}
ao(.42,1.8,.5,.4);
{const c=tag('parcel',new T.Group());c.position.set(-.42,0,.19);FW.add(c);box(.46,.56,.34,'#4f8f78',0,.29,0,c,.02);box(.4,.44,.02,'#5fa38a',0,.31,.175,c,.01);box(.12,.12,.02,'#22302c',.1,.38,.19,c,.006);box(.09,.03,.01,glow('#8effc4'),.1,.41,.202,c,.003);pic(.2,.15,tex(200,150,g=>{g.fillStyle='#fff8e8';g.fillRect(0,0,200,150);g.fillStyle='#c4614a';g.fillRect(0,0,200,42);g.fillStyle='#fff';g.font='700 30px '+F;g.textAlign='center';g.fillText('宅配便',100,32);g.fillStyle='#4436';[62,84,106].forEach(y=>g.fillRect(18,y,150,9))}),-.09,.4,.19,c)}
// 前牆的畫
box(.5,.66,.03,WD,.35,1.62,.015,FW,.01);pic(.42,.58,tex(420,580,g=>{g.fillStyle='#f1e3cc';g.fillRect(0,0,420,580);g.fillStyle='#e07a4a';g.beginPath();g.arc(210,210,96,0,7);g.fill();[['#7fa8a0',330],['#4f7f86',400],['#2f5f68',470]].forEach(([c,y],i)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(120,y-90+i*50,260,y+60-i*30,420,y-40);g.lineTo(420,580);g.lineTo(0,580);g.fill()})}),.35,1.62,.032,FW);
// 門邊的鞋墊和傘
box(.86,.015,.5,'#6a578f',1.25,.01,1.68,S,.005);{const u=cyl(.012,.035,.72,'#34507f',1.88,.38,1.35);u.rotation.x=.12;const h=put(new T.TorusGeometry(.035,.009,8,16,Math.PI),'#e0b45a',1.88,.76,1.43,S);h.rotation.y=Math.PI/2}
[L,RW,FW].forEach(w=>w.children.forEach(o=>{if(o.isMesh)o.castShadow=false}));

// 燈光
cyl(.2,.24,.09,glow('#fff0cf'),.1,2.65,.2).castShadow=false;
const hemi=new T.HemisphereLight(col('#b9c4f2'),col('#6b4a52'),.5);S.add(hemi);
const top=new T.PointLight(col('#ffd09a'),2.1,8,1.4);top.position.set(.1,2.4,.2);top.castShadow=true;top.shadow.mapSize.set(1024,1024);top.shadow.radius=6;top.shadow.bias=-.004;top.shadow.camera.near=.1;S.add(top);
const fill=new T.DirectionalLight(col('#9fb0ff'),.4);fill.position.set(3,5,4);S.add(fill);
const cold=new T.PointLight(col('#8fa8ff'),.8,2.4,1.4);cold.position.set(0,1.4,-1.6);S.add(cold);
const blue=new T.PointLight(col('#5a6bff'),0,2.2,1.2);blue.position.set(1.27,1.2,-1.55);S.add(blue);
const tankL=new T.PointLight(col('#7fe3ff'),.55,1.3,1.4);tankL.position.set(1.62,1.35,-.63);S.add(tankL);
const hall=new T.PointLight(col('#ffc37a'),0,4.5,1.2);hall.position.set(1.25,2.1,3.2);S.add(hall);

// ───────── 狀態 ─────────
const on={uv:0,door:0,safe:0,fish:0},v={...on};
const show=()=>{blue.intensity=2.2*v.uv;lhead.material.emissiveIntensity=1.3*v.uv;lb.material.color.copy(col(v.uv>.5?'#9fb0ff':'#554f66'));uv.material.opacity=v.uv;top.intensity=2.1-.7*v.uv;hemi.intensity=.5-.12*v.uv;D.rotation.y=1.25*v.door;hall.intensity=1.6*v.door;sd.rotation.y=-1.7*v.safe;
 gold[0].position.set(-.05+.17*v.fish,.14+.14*v.fish,.09-.05*v.fish);gold[0].rotation.set(0,.3,.5*v.fish);gold[1].position.set(-.16+.1*v.fish,.2+.08*v.fish,.02);gold[1].rotation.set(0,Math.PI-.4+2.6*v.fish,0)};
const places=[['tel','電話',[.52,.9,-1.67]],['photo','照片',[.96,.93,-1.72]],['lamp','檯燈',[1.3,1.16,-1.72]],['art','白色的畫',[1.25,1.72,-1.94]],['win','窗戶',[0,1.62,-1.96]],['plant','盆栽',[-.62,.5,-1.58]],['diary','枕頭',[-1.42,.66,-1.62]],['bear','小熊',[-1.42,.72,-.1]],['board','軟木板',[-1.94,1.75,-.55]],['sofa','沙發',[-1.45,.55,.88]],['shelf','書架',[-1.3,1.35,1.75]],['door','門',[1.0,1.1,1.88]],['parcel','包裹箱',[.42,.42,1.6]],['safe','保險箱',[1.42,.32,.98]],['bd','生日表',[1.94,1.6,.98]],['fish','金魚缸',[1.58,1.0,-.6]]];
const HOME=[.12,1.5,.5];
const NEAR={tel:[[.5,1.35,-.9],[.55,.8,-1.7]],photo:[[.96,1.2,-1.0],[.96,.9,-1.75]],lamp:[[1.1,1.3,-.8],[1.32,1.0,-1.75]],art:[[1.15,1.6,-.75],[1.25,1.68,-2]],win:[[0,1.5,-.75],[0,1.5,-2]],plant:[[-.35,1.15,-.75],[-.62,.35,-1.7]],diary:[[-.65,1.3,-1.1],[-1.42,.5,-1.6]],bear:[[-.7,1.0,.1],[-1.5,.78,-.12]],board:[[-.75,1.6,-.55],[-2,1.62,-.55]],sofa:[[-.45,1.2,.85],[-1.6,.35,.88]],shelf:[[-1.05,1.5,.55],[-1.3,1.2,2]],door:[[1.1,1.45,.7],[1.2,1.15,2]],parcel:[[.45,1.0,.95],[.42,.33,1.85]],safe:[[.85,1.05,.8],[1.72,.28,.98]],bd:[[1.0,1.55,.9],[2,1.6,.98]],fish:[[1.0,1.2,-.5],[1.78,.92,-.58]]};

// ───────── 台詞 ─────────
const BULB='電球《でんきゅう》',PIECE='写真《しゃしん》のかけら',DKEY='日記《にっき》の鍵《かぎ》',GOLD='金《きん》の鍵《かぎ》',SILVER='銀《ぎん》の鍵《かぎ》',SC='マフラー';
const YN=['','一《いち》','二《に》','三《さん》','四《よん》','五《ご》','六《ろく》','七《なな》','八《はち》','九《きゅう》'],TU=['','一《ひと》つ','二《ふた》つ','三《みっ》つ','四《よっ》つ'];
const DAYS=['前《まえ》の日《ひ》','次《つぎ》の日《ひ》'],DAYZ=['前一天','隔天'];
const M1=()=>`もしもし、お母《かあ》さんです。[金庫《きんこ》|保險箱]の番号《ばんごう》を、また[忘《わす》れた|忘記了]んですか。^${PN[G.who]}の[誕生日《たんじょうび》|生日]の、^[${DAYS[G.day]}|${DAYZ[G.day]}]ですよ。`,M1Z=()=>`喂，我是媽媽。你又忘記保險箱的號碼了嗎？是${PZ[G.who]}生日的${DAYZ[G.day]}喔。`;
const M2=()=>`[宅配便《たくはいびん》|宅配、快遞]です。[荷物《にもつ》|包裹]を、ドアの横《よこ》の箱《はこ》に入《い》れました。箱《はこ》の番号《ばんごう》は、^${YN[G.box[0]]}、^${YN[G.box[1]]}、^${YN[G.box[2]]}です。`,M2Z=()=>`這裡是宅配。包裹放在門旁邊的箱子裡了。箱子的號碼是${G.box.join('、')}。`;
const M3='鈴木《すずき》です。昨日《きのう》の夜《よる》のことは、[壁《かべ》|牆壁]のボードに書《か》いておきました。私《わたし》は、[嘘《うそ》をついて|說謊（嘘をつく）]いませんよ。',M3Z='我是鈴木。昨天晚上的事，我寫在牆上的板子了。我可沒有說謊喔。';
const SLIP='お[荷物《にもつ》|包裹]を、この箱《はこ》に入《い》れました。番号《ばんごう》は、電話《でんわ》で[お知《し》らせします|通知您（知らせる）]。',SLIPZ='您的包裹放進這個箱子了。號碼會用電話通知您。';
const ALIBI=[['田中《たなか》さん','昨日《きのう》の夜《よる》は、[ずっと|一直]家《いえ》でテレビを見《み》ていました。','田中先生','昨天晚上，我一直在家看電視。'],['鈴木《すずき》さん','昨日《きのう》の夜《よる》十時《じゅうじ》ごろ、駅《えき》で友《とも》だちを[待《ま》って|等（待つ）]いました。','鈴木小姐','昨天晚上十點左右，我在車站等朋友。'],['佐藤《さとう》さん','昨日《きのう》は雨《あめ》が降《ふ》っていたので、どこへも[出《で》かけませんでした|沒有出門（出かける）]。','佐藤先生','昨天下雨，所以我哪裡都沒去。']];
const DIARY=[['昨日《きのう》は、朝《あさ》から雨《あめ》だった。夜《よる》、駅《えき》の前《まえ》には、人《ひと》がたくさんいた。九時《くじ》から[停電《ていでん》|停電]で、[どの家《いえ》も|每一家都]、電気《でんき》やテレビがつかなかった。','昨天從早上就下雨。晚上車站前有很多人。從九點開始停電，每一家的電燈和電視都不亮。'],
 ['昨日《きのう》は、朝《あさ》から雨《あめ》だった。駅《えき》は[工事《こうじ》|施工]で、[一日中《いちにちじゅう》|一整天]閉《し》まっていた。夜《よる》は、テレビでおもしろい[ドラマ|連續劇]をやっていた。','昨天從早上就下雨。車站因為施工，關了一整天。晚上電視播了很好看的連續劇。'],
 ['昨日《きのう》は、朝《あさ》からとてもいい[天気《てんき》|天氣]だった。夜《よる》、駅《えき》の前《まえ》には、人《ひと》がたくさんいた。テレビでは、おもしろい[ドラマ|連續劇]をやっていた。','昨天從早上天氣就非常好。晚上車站前有很多人。電視播了很好看的連續劇。']];
const DEND='だれかが、銀《ぎん》の鍵《かぎ》を[持《も》っていって|拿走了（持っていく）]しまった。三人《さんにん》の中《なか》に、嘘《うそ》をついている人《ひと》がいる。',DENDZ='有人把銀鑰匙拿走了。三個人裡面，有人在說謊。';
const HIDE=['ソファの下《した》','本棚《ほんだな》の上《うえ》','植木鉢《うえきばち》の後《うし》ろ'],HIDEZ=['沙發下面','書架上面','盆栽後面'],HK=['sofa','shelf','plant'];
const HTXT=i=>`ごめんなさい。銀《ぎん》の鍵《かぎ》は、^${HIDE[i]}に[隠《かく》しました|藏起來了（隠す）]。`;
const CAN=['青《あお》い','赤《あか》い'],CANZ=['藍色','紅色'],FEED=[[3,2],[4,1],[2,3],[1,4]];
const FT=()=>`[金魚《きんぎょ》|金魚]の[餌《えさ》|飼料]は、${CAN[G.can]}[缶《かん》|罐子]です。${CAN[1-G.can]}缶《かん》は、猫《ねこ》の餌《えさ》です。^朝《あさ》は${TU[FEED[G.feed][0]]}、夜《よる》は${TU[FEED[G.feed][1]]}[あげて|餵、給（あげる）]ください。`,FTZ=()=>`金魚的飼料是${CANZ[G.can]}的罐子。${CANZ[1-G.can]}的罐子是貓的飼料。請早上餵 ${FEED[G.feed][0]} 顆，晚上餵 ${FEED[G.feed][1]} 顆。`;
const RID=[['はる','一年《いちねん》で一番《いちばん》寒《さむ》い[季節《きせつ》|季節]の、次《つぎ》の季節《きせつ》です。','一年裡最冷的季節的下一個季節。'],['あき','一年《いちねん》で一番《いちばん》暑《あつ》い[季節《きせつ》|季節]の、次《つぎ》の季節《きせつ》です。','一年裡最熱的季節的下一個季節。'],['ゆき','冬《ふゆ》に、空《そら》から[降《ふ》って|落下（降る）]くる、白《しろ》くて冷《つめ》たいものです。','冬天從天上降下來，又白又冰的東西。'],['つき','夜《よる》、空《そら》に見《み》える、[丸《まる》くて|又圓又（丸い）]明《あか》るいものです。','晚上在天空看得到，又圓又亮的東西。'],['ねこ','魚《さかな》が好《す》きで、[一日中《いちにちじゅう》|一整天]よく寝《ね》る動物《どうぶつ》です。','喜歡魚，一整天都在睡覺的動物。']];
const RH='[合言葉《あいことば》|通關密語]は、ひらがな二文字《ふたもじ》です。',RHZ='通關密語是兩個平假名。';
const drawUv=()=>redraw(uv,g=>{g.fillStyle='#1a1f5e';g.fillRect(0,0,680,560);g.fillStyle='#b9c6ff';g.shadowColor='#6f86ff';g.shadowBlur=26;g.font='700 74px '+F;g.textAlign='center';g.fillText('合言葉',340,130);g.font='700 44px '+F;const t=bareT(RID[G.rid][1]).replace(/\[|\|[^\]]*\]/g,'');for(let i=0;i*13<t.length;i++)g.fillText(t.slice(i*13,i*13+13),340,250+i*74);g.shadowBlur=0});
const code=()=>{const[m,d]=DATES[G.dates[G.who]];return String(m).padStart(2,'0')+String(d+(G.day?1:-1)).padStart(2,'0')};
const slots=()=>[['#d9a21b','金',G.got[0]],['#8792a8','銀',G.got[1]],['#5a6bd8','合',G.got[2]]];
const start=()=>{Object.assign(on,{uv:G.done.uv||0,door:0,safe:G.got[0],fish:G.done.fish||0});bscarf.visible=!!G.done.bear;diary.visible=!!G.done.photo;key2.visible=!G.done.fish;led.material.color.copy(col(G.seen.tel?'#7a6a5a':'#ff5a40'));redraw(ph,g=>drawPhoto(g,G.done.bear&&!has(PIECE)));drawBd();drawUv();hud();
 say('二〇三号室《にひゃくさんごうしつ》に入《はい》ると、後《うし》ろでドアが閉《し》まりました！電話《でんわ》に、メッセージがあります。','一走進 203 號室，後面的門就關上了！電話裡有留言。')};
// 數字鎖：len 位數
function keypad(len,tip,ok,no){let s='';veil.hidden=false;veil.innerHTML=`<div class="lock"><output id="out">${'_'.repeat(len)}</output><div class="keys">${[1,2,3,4,5,6,7,8,9,'',0].map(k=>k===''?'<span></span>':`<button>${k}</button>`).join('')}</div><p style="margin:12px 0 0;font-size:14px">${tip}</p></div>`;
 each('.keys button',(i,b)=>{if(s.length>=len)return;s+=b.textContent;$('out').textContent=s.padEnd(len,'_');if(s.length===len)setTimeout(()=>{close();ok(s)},400)})}
const spot=i=>{if(G.done.liar&&!G.got[1]&&G.hide===i){G.got[1]=1;take(SILVER);return say('ありました！銀《ぎん》の鍵《かぎ》を見《み》つけました！','有了！找到銀鑰匙了！')}
 if(G.done.liar&&!G.got[1])return say('ここには、ありません。ほかの場所《ばしょ》を探《さが》しましょう。','不在這裡，找找別的地方吧。');
 i===0?say('柔《やわ》らかいソファです。ちょっと座《すわ》りたいです。','很軟的沙發，好想坐一下。'):i===1?say('本棚《ほんだな》には、日本語《にほんご》の本《ほん》がたくさん並《なら》んでいます。','書架上排著好多日文書。'):say('元気《げんき》な植木《うえき》です。毎日《まいにち》水《みず》をあげているようです。','長得很好的盆栽，好像每天都有澆水。')};
const act={
 tel(){led.material.color.copy(col('#7a6a5a'));const ms=[[M1,M1Z,'m1'],[M2,M2Z,'m2'],[()=>M3,()=>M3Z,'m3']];
  sheet('p',`<h2>[留守番《るすばん》電話《でんわ》|答錄機]</h2><p style="font-size:16px">有三則留言。先用聽的，聽不清楚再看字幕。</p><div class="pick" style="grid-template-columns:repeat(3,1fr)"><button>一件目《いっけんめ》</button><button>二件目《にけんめ》</button><button>三件目《さんけんめ》</button></div>`);
  each('.pick button',i=>{const[f,z,k]=ms[i],t=f();sheet('p',`<h2>${['一件目《いっけんめ》','二件目《にけんめ》','三件目《さんけんめ》'][i]}</h2><p id="sub" hidden style="font-size:19px">${t}</p>`,[['顯示字幕',e=>{$('sub').hidden=false;e.target.hidden=true;note(k,`電話留言 ${i+1}`,t,z())}],['回留言清單',()=>act.tel(),1]],t,z())})},
 bd(){const t=PN.map((p,i)=>`${p}は、^${DATES[G.dates[i]][2]}です。`);note('bd','家人的生日',t.join('<br>').replace(/\^/g,''));sheet('no',`<img src="${shot(bd)}" alt="家人的生日">`,[],t.join('^'),PZ.map((p,i)=>`${p}是 ${DATES[G.dates[i]][0]} 月 ${DATES[G.dates[i]][1]} 日。`).join(''))},
 safe(){if(G.got[0])return say('金庫《きんこ》は、もう空《から》です。','保險箱已經空了。');keypad(4,'保險箱：四位數。三月五日就按 0305',s=>{if(s!==code())return say('金庫《きんこ》は開《あ》きません。日《ひ》にちを、もう一度《いちど》確《たし》かめましょう。','保險箱打不開，再確認一次日期吧。');G.got[0]=1;on.safe=1;take(GOLD);say('金庫《きんこ》が開《あ》きました！金《きん》の鍵《かぎ》が入《はい》っていました。','保險箱打開了！裡面有一把金鑰匙。')})},
 parcel(){if(G.done.parcel)return say('箱《はこ》の中《なか》は、もう空《から》です。','箱子裡已經空了。');note('slip','包裹箱的紙條',SLIP,SLIPZ);
  sheet('',`<p style="font-size:19px">${SLIP}</p>`,[['輸入號碼',()=>{hush();keypad(3,'包裹箱：三位數',s=>{if(s!==G.box.join(''))return say('番号《ばんごう》が違《ちが》います。電話《でんわ》をもう一度《いちど》聞《き》いてみましょう。','號碼不對，再聽一次電話吧。');G.done.parcel=1;take(BULB);say('箱《はこ》が開《あ》きました。新《あたら》しい電球《でんきゅう》が入《はい》っていました。','箱子打開了，裡面有一顆新燈泡。')})}]],SLIP,SLIPZ)},
 lamp(){if(!G.done.bulb){if(!has(BULB))return say('電気《でんき》がつきません。電球《でんきゅう》が切《き》れているようです。','燈不亮，燈泡好像壞了。');drop(BULB);G.done.bulb=1;G.done.uv=on.uv=1;return say('電球《でんきゅう》を替《か》えると、青《あお》い光《ひかり》がつきました。白《しろ》い絵《え》に、字《じ》が見《み》えます！','換了燈泡，亮起藍色的光。白色的畫上看得到字！')}
  G.done.uv=on.uv=on.uv?0:1;on.uv?say('青《あお》い光《ひかり》がつきました。','藍色的光亮了。'):say('電気《でんき》を消《け》しました。','把燈關掉了。')},
 art(){if(!on.uv)return say('何《なに》もかいていない、真《ま》っ白《しろ》な絵《え》です。','什麼都沒畫，全白的一幅畫。');G.got[2]=1;const t=RH+'^'+RID[G.rid][1],z=RHZ+RID[G.rid][2];note('art','藍光下的字',t,z);sheet('p',`<h2>白《しろ》い絵《え》</h2><p style="font-size:19px">${t}</p>`,[],t,z)},
 win(){say('外《そと》は、雪《ゆき》がたくさん降《ふ》っています。遠《とお》くに、ラーメン屋《や》が見《み》えます。','外面下著大雪，遠遠看得到那家拉麵店。')},
 bear(){if(G.done.bear)return say('くまは、暖《あたた》かそうです。','小熊看起來很暖和。');const t='[首《くび》|脖子]が寒《さむ》いです。何《なに》か、[貸《か》して|借給我（貸す）]くれませんか。',z='脖子好冷。可以借我什麼東西嗎？';note('bear','小熊的牌子',t,z);
  sheet('',`<p>${t}</p>`,[['マフラーを貸《か》す',()=>{G.done.bear=1;drop(SC);take(PIECE);bscarf.visible=true;close();say('くまの後《うし》ろに、写真《しゃしん》のかけらがありました！','小熊後面有一片照片的碎片！')}]],t,z)},
 photo(){if(!G.done.bear)return say('あなたの写真《しゃしん》です！でも、半分《はんぶん》破《やぶ》れています。','是你的照片！可是有一半被撕掉了。');
  if(has(PIECE)){drop(PIECE);redraw(ph,g=>drawPhoto(g,1))}
  const Q='写真《しゃしん》の[裏《うら》|背面]に、文《ぶん》があります。正《ただ》しい[順番《じゅんばん》|順序]に並《なら》べてください。',QZ='照片背面有一句話。請排成正確的順序。',ANS='日記《にっき》は、枕《まくら》の下《した》に隠《かく》してあります。';
  if(G.done.photo){const t='[日記《にっき》|日記]は、[枕《まくら》|枕頭]の下《した》に[隠《かく》して|藏（隠す）]あります。';return sheet('no',`<img src="${shot(ph)}" alt="你和圍紅圍巾的朋友在拉麵店前"><p style="font-size:19px">${t}</p>`,[],t,'日記藏在枕頭下面。')}
  const P=['日記《にっき》は、','枕《まくら》の','下《した》に','隠《かく》して','あります。'],m=mix([0,1,2,3,4]);let a=[];
  sheet('no',`<img src="${shot(ph)}" alt="你和圍紅圍巾的朋友在拉麵店前" style="max-height:200px"><p style="font-size:16px;line-height:1.9">${Q}</p><div class="slot"></div><div class="tiles">${m.map(i=>`<button>${P[i]}</button>`).join('')}</div>`,[],Q,QZ);
  const s=veil.querySelector('.slot'),bs=[...veil.querySelectorAll('.tiles button')];s.onclick=()=>{a=[];s.innerHTML='';bs.forEach(b=>b.disabled=b.style.opacity='')};
  each('.tiles button',(i,b)=>{a.push(m[i]);b.disabled=true;b.style.opacity=.25;s.innerHTML=ruby(a.map(k=>P[k]).join(''));if(a.length<5)return;const k=a.join('');close();
   if(k==='01234'||k==='12034'){G.done.photo=1;diary.visible=true;note('photo','照片背面',ANS,'日記藏在枕頭下面。');say(ANS,'日記藏在枕頭下面。')}else say('文《ぶん》の順番《じゅんばん》が、少《すこ》し変《へん》です。','句子的順序有點怪，再排一次。')})},
 fish(){if(G.done.fish)return say('金魚《きんぎょ》は、お腹《なか》がいっぱいです。','金魚吃飽了。');const t=FT(),z=FTZ();note('fish','魚缸旁邊的紙條',t,z);let c=-1,n=0;
  sheet('p',`<p style="font-size:18px;padding-right:44px">${t}</p><p style="font-size:14px;line-height:1.7;color:#665a80">水底有一把鑰匙，可是金魚擋著。現在是晚上。</p><div class="pick" id="cans"><button style="--b:#3a76c4">青《あお》い缶《かん》</button><button style="--b:#d8503d">赤《あか》い缶《かん》</button></div><div class="pick" id="num" style="grid-template-columns:repeat(4,1fr)">${[1,2,3,4].map(i=>`<button>${TU[i]}</button>`).join('')}</div>`,[['餌《えさ》をあげる',()=>{if(c<0||!n)return;close();if(c!==G.can)return say('猫《ねこ》の餌《えさ》でした。金魚《きんぎょ》は食《た》べません。','那是貓的飼料，金魚不吃。');
   if(n!==FEED[G.feed][1])return say('数《かず》が違《ちが》うようです。今《いま》は夜《よる》ですよ。','數量好像不對。現在是晚上喔。');G.done.fish=1;on.fish=1;key2.visible=false;take(DKEY);say('金魚《きんぎょ》が、上《うえ》に来《き》ました。水《みず》の中《なか》から、日記《にっき》の鍵《かぎ》を取《と》りました！','金魚游上來了。從水裡拿到日記的鑰匙！')}]],t,z);
  const sel=(id,k)=>veil.querySelectorAll(id+' button').forEach((b,i)=>b.style.outline=i===k?'4px solid #2c2548':'');each('#cans button',i=>{c=i;sel('#cans',i)});each('#num button',i=>{n=i+1;sel('#num',i)})},
 diary(){if(!G.done.photo)return say('ふかふかのベッドです。とても眠《ねむ》くなります。','軟綿綿的床，好想睡。');if(!has(DKEY)&&!G.done.diary)return say('枕《まくら》の下《した》に、日記《にっき》がありました！でも、鍵《かぎ》がかかっています。','枕頭下面有日記！可是鎖著。');
  drop(DKEY);G.done.diary=1;const t=DIARY[G.liar][0]+'^'+DEND,z=DIARY[G.liar][1]+DENDZ;note('diary','日記',t,z);sheet('no',`<p style="font-size:19px;padding-right:20px">${DIARY[G.liar][0]}<br>${DEND}</p>`,[],t,z)},
 board(){const t=ALIBI.map(a=>`${a[0]}：^${a[1]}`).join('^'),q='嘘《うそ》をついている人《ひと》は、だれですか。',ask=G.done.diary&&!G.done.liar;note('board','三個人說的話',ALIBI.map(a=>a[0]+'：'+a[1]).join('<br>'));
  if(G.done.liar){const h=HTXT(G.hide);return sheet('',`<p style="font-size:19px">${h}</p>`,[],h,`對不起。銀鑰匙藏在${HIDEZ[G.hide]}。`)}
  sheet('p',`<h2>${ask?q:'三人《さんにん》の話《はなし》'}</h2><div class="people">${ALIBI.map((a,i)=>`<div><img src="${PIC[i].image.toDataURL()}" alt=""><p><b>${a[0]}</b><br>${a[1]}</p></div>`).join('')}</div>${ask?`<div class="pick" style="grid-template-columns:repeat(3,1fr)">${ALIBI.map(a=>`<button>${a[0]}</button>`).join('')}</div>`:'<p style="font-size:14px;line-height:1.7;color:#665a80;margin-top:8px">有人在說謊，可是還沒有線索。</p>'}`,[],ALIBI.map(a=>a[1]).join('^')+(ask?'^'+q:''),ALIBI.map(a=>a[3]).join('')+(ask?'在說謊的人是誰？':''));
  if(ask)each('.pick button',i=>{close();if(i!==G.liar)return say('その人《ひと》の話《はなし》は、日記《にっき》と同《おな》じです。もう一度《いちど》、読《よ》んでみましょう。','那個人說的和日記一樣，再讀一次吧。');G.done.liar=1;const h=HTXT(G.hide),z=`對不起。銀鑰匙藏在${HIDEZ[G.hide]}。`;note('hide',`${ALIBI[i][2]}的字條`,h,z);say('写真《しゃしん》の後《うし》ろに、手紙《てがみ》がありました。','照片後面有一封信。');sheet('',`<p style="font-size:19px">${h}</p>`,[],h,z)})},
 sofa(){spot(0)},shelf(){spot(1)},plant(){spot(2)},
 door(){if(G.done.lock)return cardLock(leave);if(!has(GOLD)||!has(SILVER))return say('ドアには、鍵穴《かぎあな》が二《ふた》つあります。金《きん》の鍵《かぎ》と、銀《ぎん》の鍵《かぎ》が必要《ひつよう》です。','門上有兩個鑰匙孔，需要金鑰匙和銀鑰匙。');
  const q='二《ふた》つの鍵《かぎ》を入《い》れました。最後《さいご》に、[合言葉《あいことば》|通關密語]をどうぞ。';let s='';sheet('p',`<p style="font-size:18px;padding-right:44px">${q}</p><div class="lcd">＿＿</div><div class="pick" style="grid-template-columns:repeat(4,1fr)">${[...'はきつねゆるこあ'].map(k=>`<button style="font-size:22px">${k}</button>`).join('')}</div>`,[],q,'兩把鑰匙都插進去了。最後，請說通關密語。');
  each('.pick button',(i,b)=>{if(s.length>1)return;s+=b.textContent;veil.querySelector('.lcd').textContent=s.padEnd(2,'＿');if(s.length>1)setTimeout(()=>{if(s!==RID[G.rid][0]){close();return say('合言葉《あいことば》が違《ちが》います。白《しろ》い絵《え》を、もう一度《いちど》見《み》てください。','通關密語不對，再看一次白色的畫。')}
   close();cardLock(leave)},450)})}
};
function leave(){G.done.door=1;on.door=1;hud();const e='よくできました。次《つぎ》は、地下《ちか》の洗濯室《せんたくしつ》に来《き》てください。大事《だいじ》なものが、あなたを待《ま》っています。';say(e,'做得很好。接下來，請到地下室的洗衣間。有重要的東西在等你。','電話《でんわ》'.replace(/《.+?》/,''));
   walk(aim([1.2,1.45,.9],[1.25,1.4,2]),500,()=>setTimeout(()=>walk(aim([1.25,1.45,1.55],[1.25,1.35,4]),1500),still?0:500));setTimeout(()=>finish(null,'下一間是地下室的洗衣間，還在準備。'),still?100:4200)}
const K=k=>()=>!!k();
const TIPS=[
 ['tel',()=>!G.got[0]||!G.done.parcel,()=>'まず、電話《でんわ》のメッセージを三《みっ》つ聞《き》いてください。',()=>'先聽電話的三則留言。第一則是保險箱，第二則是包裹箱。'],
 ['safe',()=>!G.got[0],()=>'金庫《きんこ》の番号《ばんごう》は、誕生日《たんじょうび》と関係《かんけい》があります。壁《かべ》の表《ひょう》を見《み》てください。',()=>`金鑰匙：${PZ[G.who]}生日的${DAYZ[G.day]}，保險箱按 ${code()}。`],
 ['parcel',()=>!G.done.parcel,()=>'箱《はこ》の番号《ばんごう》は、二件目《にけんめ》のメッセージにあります。',()=>`包裹箱在門旁邊，號碼是 ${G.box.join('')}。`],
 ['lamp',()=>G.done.parcel&&!G.done.bulb,()=>'机《つくえ》の電気《でんき》に、新《あたら》しい電球《でんきゅう》を入《い》れます。',()=>'把燈泡裝到書桌的檯燈上。'],
 ['art',()=>G.done.bulb&&!G.got[2],()=>'青《あお》い光《ひかり》をつけて、白《しろ》い絵《え》を見《み》てください。',()=>'開著藍光，看書桌上面那幅白色的畫。'],
 ['bear',()=>!G.done.bear,()=>'ベッドのくまは、寒《さむ》そうです。マフラーを貸《か》してあげましょう。',()=>'把圍巾借給床上的小熊。'],
 ['photo',()=>G.done.bear&&!G.done.photo,()=>'机《つくえ》の写真《しゃしん》を見《み》てください。文《ぶん》は「日記《にっき》は」から始《はじ》まります。',()=>'看書桌上的照片，把背面的句子排成「日記は、枕の下に隠してあります。」'],
 ['fish',()=>!G.done.fish,()=>'金魚《きんぎょ》に餌《えさ》をあげます。今《いま》は、朝《あさ》ですか、夜《よる》ですか。',()=>`日記的鑰匙在魚缸裡：用${CANZ[G.can]}罐子，餵 ${FEED[G.feed][1]} 顆。`],
 ['diary',()=>G.done.photo&&G.done.fish&&!G.done.diary,()=>'鍵《かぎ》で、枕《まくら》の下《した》の日記《にっき》を開《あ》けます。',()=>'用鑰匙打開枕頭下面的日記。'],
 ['liar',()=>G.done.diary&&!G.done.liar,()=>'日記《にっき》と、三人《さんにん》の話《はなし》を比《くら》べてください。一人《ひとり》だけ、話《はなし》が違《ちが》います。',()=>`比較日記和三個人說的話，說謊的是${ALIBI[G.liar][2]}。`],
 ['hide',()=>G.done.liar&&!G.got[1],()=>'銀《ぎん》の鍵《かぎ》の場所《ばしょ》は、手紙《てがみ》に書《か》いてあります。手帳《てちょう》を見《み》てください。',()=>`銀鑰匙在${HIDEZ[G.hide]}。`],
 ['door',()=>G.got.every(Boolean),()=>'鍵《かぎ》が二《ふた》つと、合言葉《あいことば》がわかりました。ドアへ行《い》きましょう。',()=>`去開門，通關密語是「${RID[G.rid][0]}」。`]];
const allVoice=()=>{const o=[],R=n=>[...Array(n).keys()],keep=G;G=fresh();R(4).forEach(i=>{G.who=i;G.day=i%2;o.push(M1())});R(6).forEach(i=>{G.dates=[i,i,i,i];o.push(...PN.map(p=>`${p}は、^${DATES[i][2]}です。`))});
 R(9).forEach(i=>{G.box=[i+1,i+1,i+1];o.push(M2())});R(2).forEach(c=>R(4).forEach(f=>{G.can=c;G.feed=f;o.push(FT())}));R(3).forEach(i=>o.push(HTXT(i),DIARY[i][0],ALIBI[i][1]));o.push(DEND,M3,SLIP,RH,...RID.map(x=>x[1]));o.push('[首《くび》|脖子]が寒《さむ》いです。何《なに》か、[貸《か》して|借給我（貸す）]くれませんか。');G=keep;return o};
// 音效、動作、旁白（fx.js）
const sfx={tel:'ring',photo:'wood',lamp:'switch',art:'wood',win:'metal',plant:'leaf',diary:'soft',bear:'soft',board:'paper',sofa:'soft',shelf:'wood',door:'wood',parcel:'metal',safe:'metal',bd:'paper',fish:'bubble'},
 move={tel:'shake',plant:'sway',bear:'hop',door:'none',win:'none',fish:'none',lamp:'shake'};
const intro={tel:['電話《でんわ》の赤《あか》いランプが光《ひか》っています。メッセージが三《みっ》つあります。','電話的紅燈亮著，有三則留言。'],bd:['家族《かぞく》の誕生日《たんじょうび》が書《か》いてあります。','上面寫著家人的生日。'],safe:['重《おも》そうな金庫《きんこ》です。番号《ばんごう》を四《よっ》つ押《お》してください。','看起來很重的保險箱。請按四個數字。',()=>!G.got[0]],
 parcel:['荷物《にもつ》の箱《はこ》です。紙《かみ》が貼《は》ってあります。','放包裹的箱子，上面貼著一張紙。',()=>!G.done.parcel],bear:['くまのぬいぐるみが、紙《かみ》を持《も》っています。','小熊玩偶拿著一張紙。',()=>!G.done.bear],board:['三人《さんにん》の写真《しゃしん》が貼《は》ってあります。昨日《きのう》の夜《よる》の話《はなし》です。','貼著三個人的照片，說的是昨天晚上的事。',()=>!G.done.liar],
 fish:['金魚《きんぎょ》が二匹《にひき》泳《およ》いでいます。水《みず》の底《そこ》に、何《なに》か光《ひか》っていますよ。','兩隻金魚在游。水底有東西在發光喔。',()=>!G.done.fish],diary:['だれかの日記《にっき》です。昨日《きのう》のことが書《か》いてあります。','是某個人的日記，寫著昨天的事。',()=>G.done.diary]};
const views=[['bear','ベッドの上《うえ》に、くまのぬいぐるみがいます。寒《さむ》そうですね。','床上有一隻小熊玩偶，看起來好冷。',()=>!G.done.bear],['board','壁《かべ》に、知《し》らない人《ひと》の写真《しゃしん》があります。だれでしょうか。','牆上有不認識的人的照片，是誰呢？'],['fish','金魚《きんぎょ》が、お腹《なか》を空《す》かせているようです。','金魚好像肚子餓了。',()=>!G.done.fish],['door','ドアが閉《し》まっています。鍵穴《かぎあな》が二《ふた》つ見《み》えます。','門關著，看得到兩個鑰匙孔。'],['shelf','本棚《ほんだな》に、本《ほん》がぎっしり入《はい》っています。','書架上塞滿了書。'],['sofa','座《すわ》り心地《ごこち》がよさそうなソファです。','看起來很好坐的沙發。'],['win','窓《まど》の外《そと》は大雪《おおゆき》です。今日《きょう》は、帰《かえ》れないかもしれません。','窗外下著大雪，今天說不定回不去了。'],['safe','部屋《へや》の隅《すみ》に、金庫《きんこ》があります。大切《たいせつ》なものが入《はい》っていそうです。','房間角落有一個保險箱，好像放著重要的東西。',()=>!G.got[0]]];
const idle=t=>{gold.forEach((o,i)=>{o.position.x+=Math.sin(t*.7+i*2)*.05;o.position.y+=Math.sin(t*1.3+i)*.012;o.rotation.y+=Math.sin(t*3+i)*.18})};
return{sfx,move,intro,views,idle,snow:[0,1.47,1.26,1.68,-2.1],places,HOME,NEAR,TIPS,act,on,v,show,start,slots,allVoice,look:[-.9,-.35]}}});
}
