// 日文密室逃脫：互動特效、音效、旁白。房間用 sfx（音效）、move（點到的動作）、intro、views（旁白）、snow、idle 設定
const FX=(()=>{
/* ── 音效：全部用程式合成，不用音檔 ── */
let ac=null;const wake=()=>{try{ac=ac||Follow.audio()||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume()}catch{}};
['pointerdown','pointerup','click'].forEach(e=>addEventListener(e,wake,{capture:true}));
const env=(n,t,d,g)=>{const a=ac.createGain();a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(a);a.connect(ac.destination)};
const tone=(f,t,d,g=.1,type='sine',to)=>{const o=ac.createOscillator(),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);env(o,s,d,g);o.start(s);o.stop(s+d+.02)};
let nb=null;const noise=(f,t,d,g=.1,q=.8)=>{if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const o=ac.createBufferSource(),b=ac.createBiquadFilter(),s=ac.currentTime+t;o.buffer=nb;o.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;o.connect(b);env(b,s,d,g);o.start(s,Math.random()*.5);o.stop(s+d+.02)};
const SND={chime(){tone(880,0,.5,.045);tone(698,.32,.8,.045)},tap(){tone(620,0,.07,.05)},paper(){noise(3600,0,.13,.09);noise(2600,.06,.12,.06)},key(){tone(990,0,.06,.06)},switch(){noise(1800,0,.03,.22);tone(240,0,.04,.08)},
 no(){tone(196,0,.13,.07,'triangle');tone(156,.14,.2,.07,'triangle')},get(){[784,1047,1319].forEach((f,i)=>tone(f,i*.08,.24,.08))},ok(){[523,659,784,1047].forEach((f,i)=>tone(f,i*.09,.34,.08))},
 unlock(){noise(2400,0,.03,.25);noise(1500,.11,.04,.25);tone(523,.2,.2,.07);tone(784,.29,.32,.07)},door(){noise(500,0,.7,.1,3);tone(120,.02,.6,.035,'sawtooth',78)},
 purr(){for(let i=0;i<14;i++)noise(150,i*.06,.05,.3,1.5)},bubble(){[0,.1,.23].forEach((t,i)=>tone(340+i*90,t,.1,.06,'sine',760+i*120))},cloth(){noise(1300,0,.32,.1);noise(900,.12,.3,.07)},
 ring(){for(let k=0;k<2;k++)for(let i=0;i<8;i++)tone(i%2?1180:1420,k*.5+i*.04,.045,.045)},wood(){noise(420,0,.06,.35,2);tone(170,0,.08,.09)},soft(){noise(500,0,.12,.14);tone(260,0,.12,.05,'sine',180)},metal(){tone(1240,0,.22,.035);tone(1870,0,.16,.025);noise(3000,0,.03,.12)},leaf(){[0,.07,.15].forEach(t=>noise(5200,t,.08,.06))}};
const sfx=n=>{if(!ac||document.hidden)return;try{(SND[n]||SND.tap)()}catch{}};
/* ── 動畫 ── */
let runs=[];const anim=(ms,f)=>{if(still){f(1);dirty=1;return}runs.push({t:performance.now(),ms,f})};
const ring=(x,y)=>{if(still)return;const d=document.createElement('i');d.className='ring';d.style.left=x+'px';d.style.top=y+'px';d.onanimationend=()=>d.remove();document.body.append(d)};
const dot=tex(64,64,g=>{const r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#fff');r.addColorStop(.45,'#fff');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64)});
const busy=new Set();
// 點到的東西動一下：pop 彈一下、shake 發抖、hop 跳兩下、sway 搖
function touch(k){sfx(Rm.sfx?.[k]||'tap');const m=Rm.move?.[k]||'pop';if(still||m==='none'||busy.has(k))return;
 const l=[];S.traverse(o=>{if(o.userData.k===k&&o.parent?.userData.k!==k)l.push([o,o.position.clone(),o.rotation.clone(),o.scale.clone()])});if(!l.length)return;busy.add(k);const own=Rm;
 anim(m==='pop'?420:650,t=>{const e=1-t,w=Math.sin(t*Math.PI*(m==='pop'?2:m==='hop'?2:6))*e;l.forEach(([o,p,r,s])=>{if(t===1){o.position.copy(p);o.rotation.copy(r);o.scale.copy(s);return}
  if(m==='pop')o.scale.copy(s).multiplyScalar(1+w*.07);if(m==='shake')o.rotation.z=r.z+w*.09;if(m==='sway')o.rotation.z=r.z+Math.sin(t*Math.PI*4)*e*.12;if(m==='hop'){o.position.y=p.y+Math.abs(w)*.09;o.rotation.z=r.z+w*.12}});if(t===1&&own===Rm)busy.delete(k)})}
// 拿到東西：金色的小光點
let at='';function spark(k=at){if(still)return;const s=spots.find(a=>a[2]===k);if(!s)return;const n=26,g=new T.BufferGeometry(),a=new Float32Array(n*3),d=[...Array(n)].map(()=>[Math.random()-.5,Math.random()*.9+.1,Math.random()-.5]);
 g.setAttribute('position',new T.BufferAttribute(a,3));const m=new T.PointsMaterial({map:dot.clone(),color:col('#ffc23d'),size:.06,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),o=new T.Points(g,m),c=s[1],scene=S;scene.add(o);
 anim(1100,t=>{const e=1-(1-t)*(1-t);d.forEach((q,i)=>{a[i*3]=c.x+q[0]*e*.7;a[i*3+1]=c.y+q[1]*e*.55-t*t*.3;a[i*3+2]=c.z+q[2]*e*.7});g.attributes.position.needsUpdate=true;m.opacity=1-t;if(t===1){scene.remove(o);g.dispose();m.map.dispose();m.dispose()}});m.map.needsUpdate=true}
function got(html){spark();sfx('get');if(still)return;const d=document.createElement('div');d.className='gain';d.innerHTML=html;d.onanimationend=()=>d.remove();document.body.append(d)}
const wrong=()=>{sfx('no');if(still)return;const d=document.createElement('i');d.className='oops';d.onanimationend=()=>d.remove();document.body.append(d)};
addEventListener('click',e=>{const b=e.target.closest?.('button,a,u');if(b)sfx(b.closest('.keys')?'key':'tap')});
/* ── 窗外的雪、會動的小東西：沒碰畫面 90 秒就停，省電 ── */
let flakes=null,lastAmb=0,touched=performance.now();['pointerdown','keydown'].forEach(e=>addEventListener(e,()=>{touched=performance.now();nudge=0},{capture:true}));
function snow(){flakes=null;const w=Rm.snow;if(!w||still)return;const n=70,g=new T.BufferGeometry(),a=new Float32Array(n*3),d=[...Array(n)].map(()=>[Math.random(),Math.random(),.05+Math.random()*.07,Math.random()*6]);
 g.setAttribute('position',new T.BufferAttribute(a,3));const o=new T.Points(g,new T.PointsMaterial({map:dot.clone(),color:0xffffff,size:.034,transparent:true,opacity:.95,depthWrite:false}));o.material.map.needsUpdate=true;o.frustumCulled=false;S.add(o);
 flakes=t=>{d.forEach((q,i)=>{a[i*3]=w[0]+(q[0]-.5)*w[2]+Math.sin(t*.8+q[3])*.02;a[i*3+1]=w[1]+w[3]/2-((q[1]+t*q[2])%1)*w[3];a[i*3+2]=w[4]});g.attributes.position.needsUpdate=true};flakes(0)}
// 每一格呼叫：回傳 [要不要重畫, 影子要不要重算]
function frame(now){let mv=0;const l=runs;runs=[];l.forEach(r=>{const t=Math.min(1,(now-r.t)/r.ms);r.f(t);mv=1;if(t<1)runs.push(r)});
 let amb=0;if(!still&&S&&veil.hidden&&now-lastAmb>40&&(now-touched<9e4||now<(window.LIVE||0))){lastAmb=now;amb=1;flakes?.(now/1000)}return[mv||amb,mv]}
// 白點閃兩下：還沒看過的地方；都看過了就全部
let pk=0;function peek(){const id=++pk,l=spots.filter(([,,k])=>!G.seen[k]),b=(l.length?l:spots).map(x=>x[0]);[0,1100,1600,2700].forEach((t,i)=>setTimeout(()=>{if(id===pk)b.forEach(e=>e.classList.toggle('peek',!(i%2)))},t))}
/* ── 旁白 ──
   轉頭看到新的一面、進度有變、很久沒動時說話。別人在說話或開著紙條時先等 */
let wait=[],calm=0,nudge=0,nudges=0,pre=null;
const later=(j,z,f)=>{if(!window.QUIET)wait.push([j,z,f])};
const talking=()=>queue.length||!au.paused&&!au.ended||!!loaded||synth?.speaking;
const near=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
setInterval(()=>{if(window.QUIET||!S||!ready||document.hidden||Follow.on)return;if(tw||g||Math.abs(spin)>.002||on.door&&!wait[0]?.[2]||talking()||!veil.hidden){calm=0;return}
 if(++calm<3)return;if(wait.length){const[j,z,f]=wait.shift();calm=0;return f?f():say(j,z,'旁白')}
 if(on.door)return;G.said=G.said||{};const i=(Rm.views||[]).findIndex(([k,,,c],i)=>{if(G.said[i]||G.seen[k]||c&&!c())return 0;const s=spots.find(a=>a[2]===k);if(!s)return 0;const b=aim([eye.x,eye.y,eye.z],s[1].toArray());return near(b.yaw,eye.yaw)<.34});
 if(i>=0&&calm>=4){G.said[i]=1;calm=0;const[,j,z]=Rm.views[i];return say(j,z,'旁白')}
 if(performance.now()-touched>40000*(nudge+1)){nudge++;calm=0;peek();if(nudge===1&&nudges<3){const[j,z]=IDLE[nudges++];say(j,z,'旁白')}}},250);
const IDLE=[['急《いそ》がなくてもいいですよ。ゆっくり探《さが》してください。','不用急，慢慢找。'],['もう一度《いちど》、部屋《へや》をよく見《み》てみましょう。後《うし》ろも見《み》ましたか。','再仔細看一次房間吧。後面也看過了嗎？'],['困《こま》ったら、右上《みぎうえ》のボタンを押《お》してください。ヒントが聞《き》けます。','卡住的話，按右上角的按鈕，可以聽提示。']];
const LEFT=[['全部《ぜんぶ》そろいました！さあ、ドアへ行《い》きましょう。','全部找齊了！來，去門那邊吧。'],['すごいです。あと一《ひと》つですよ！','好厲害，只剩一個了！'],['いい調子《ちょうし》です。あと二《ふた》つです。','很順利，還有兩個。'],['一《ひと》つ目《め》を見《み》つけましたね。あと三《みっ》つです。','找到第一個了，還有三個。']];
let had=-1;function progress(){const s=Rm.slots(),n=s.filter(x=>x[2]).length;if(had>=0&&n>had){sfx('ok');spark();const e=$('got').children;s.forEach((x,i)=>{if(x[2]&&!was[i])e[i]?.classList.add('new')});const l=LEFT[s.length-n];if(l&&!on.door)later(...l)}had=n;was=s.map(x=>x[2])}let was=[];
const PRAISE=['そうです！','いいですね！','よくできました！'],LOCK='最後《さいご》の鍵《かぎ》です。言葉《ことば》の意味《いみ》を選《えら》んでください。',NOPE='違《ちが》いますよ。もう一度《いちど》、考《かんが》えてみましょう。',DONE='脱出《だっしゅつ》、成功《せいこう》です！お疲《つか》れさまでした。';
// 第一次走近：先說一句，再念紙條
const intro=(k,first)=>{at=k;const x=first&&!window.QUIET&&Rm.intro?.[k];pre=x&&(!x[2]||x[2]())?x:null};
const lead=()=>{const x=pre;pre=null;if(!x)return'';quiet(x[0],x[1],'旁白');return x[0]+'^'};
const flush=()=>{const x=pre;pre=null;if(x&&!veil.hidden){quiet(x[0],x[1],'旁白');speak(x[0])}};
const room=()=>{runs=[];busy.clear();wait=[];had=-1;was=[];calm=0;nudges=0;pre=null;snow()};
return{ctx:()=>ac,peek,sfx,ring,touch,spark,got,wrong,frame,room,progress,later,intro,lead,flush,praise:()=>PRAISE[rnd(3)],LOCK,NOPE,DONE,lines:()=>[...IDLE.map(x=>x[0]),...LEFT.map(x=>x[0]),...PRAISE,LOCK,NOPE,DONE]}})();
