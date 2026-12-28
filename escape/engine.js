// 日文密室逃脫：所有房間共用的部分（畫面、鏡頭、紙條、聲音、書籤）
const $=i=>document.getElementById(i),T=THREE,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new T.WebGLRenderer({antialias:true,alpha:true});
document.body.prepend(R.domElement);
R.setPixelRatio(Math.min(devicePixelRatio,2));
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.25;
R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFShadowMap;
const rnd=n=>Math.random()*n|0,mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const HOMEPAGE=/\/(escape|sim)\.html$/.test(location.pathname);
const ROOMS=[];let G,Rm={},S,on={},v={},act={},spots=[],NEAR={},HOME=[0,1.5,0],TIPS=[],dirty=1;
const C=new T.PerspectiveCamera(20,1,.1,80);
const save=()=>{try{localStorage.setItem(Rm.key,JSON.stringify(G))}catch{}};
const col=h=>new T.Color(h).convertSRGBToLinear();

const mat=(h,o={})=>new T.MeshStandardMaterial({color:col(h),roughness:.82,...o});
const glow=h=>new T.MeshBasicMaterial({color:col(h)});
// 圓角方塊
function rb(w,h,d,r=.02){r=Math.min(r,w/2.01,h/2.01,d/2.01);const x=w/2-r,y=h/2-r,s=new T.Shape();
 s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);
 const g=new T.ExtrudeGeometry(s,{depth:Math.max(d-2*r,.001),bevelSize:r,bevelThickness:r,bevelSegments:3});g.center();return g}
function put(g,m,x,y,z,p=S){const o=new T.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const box=(w,h,d,m,x,y,z,p,r)=>put(rb(w,h,d,r),m,x,y,z,p);
const cyl=(a,b,h,m,x,y,z,p,o)=>put(new T.CylinderGeometry(a,b,h,32,1,!!o),m,x,y,z,p);
const ball=(r,m,x,y,z,p,sx=1,sy=1,sz=1)=>{const o=put(new T.SphereGeometry(r,28,20),m,x,y,z,p);o.scale.set(sx,sy,sz);return o};
function tex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
const pic=(w,h,t,x,y,z,p,basic)=>{const o=put(new T.PlaneGeometry(w,h),basic?new T.MeshBasicMaterial({map:t}):new T.MeshStandardMaterial({map:t,roughness:.9}),x,y,z,p);o.castShadow=false;return o};
const tag=(k,o)=>{o.userData.k=k;return o};
const F='"Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif';
// 家具底下的柔影
const soft=tex(128,128,g=>{g.shadowColor='#120a22';g.shadowBlur=26;g.shadowOffsetX=300;g.fillStyle='#000';g.fillRect(-300+30,30,68,68)});
const ao=(x,z,w,d,y=.012)=>{const o=new T.Mesh(new T.PlaneGeometry(w*1.75,d*1.75),new T.MeshBasicMaterial({map:soft,transparent:true,opacity:.62,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.set(x,y,z);S.add(o)};

const KN='〇一二三四五六七八九',redraw=(m,f)=>{const c=m.material.map.image,g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);f(g);m.material.map.needsUpdate=true};
const shot=m=>m.material.map.image.toDataURL();
const go=k=>{FX.touch(k);const run=()=>{FX.intro(k,!G.seen[k]);G.seen[k]=1;act[k]();FX.flush();hud();if(NEAR[k]&&veil.hidden&&!on.door)setTimeout(()=>{if(veil.hidden&&!tw)back()},still?0:1100)};
 if(!NEAR[k])return run();if(Rm.stay?.(k))return run();walk(aim(...NEAR[k]),750,run)};
const eye={x:0,y:1.5,z:0,yaw:0,pit:-.12};let tw=null,spin=0;
const aim=(p,t)=>{const a=t[0]-p[0],b=t[1]-p[1],c=t[2]-p[2];return{x:p[0],y:p[1],z:p[2],yaw:Math.atan2(-a,-c),pit:Math.atan2(b,Math.hypot(a,c))}};
function walk(to,ms,cb){to={...eye,...to};to.yaw=eye.yaw+Math.atan2(Math.sin(to.yaw-eye.yaw),Math.cos(to.yaw-eye.yaw));spin=0;
 if(still){Object.assign(eye,to);tw=null;dirty=1;return cb&&cb()}tw={a:{...eye},b:to,t:performance.now(),ms,cb,look:1}}
const back=()=>walk({x:HOME[0],y:HOME[1],z:HOME[2],pit:Math.max(-.45,Math.min(.2,eye.pit))},650);
function view(){const w=innerWidth,h=innerHeight;if(!S)return;C.aspect=w/h;C.fov=w<h?74:58;C.position.set(eye.x,eye.y,eye.z);
 C.lookAt(eye.x-Math.sin(eye.yaw)*Math.cos(eye.pit),eye.y+Math.sin(eye.pit),eye.z-Math.cos(eye.yaw)*Math.cos(eye.pit));C.updateProjectionMatrix();C.updateMatrixWorld()}
function size(){R.setSize(innerWidth,innerHeight,false);dirty=1}
addEventListener('resize',size);
let g=null,mvd=0;
function tick(){let mv=0,sh=dirty;
 if(tw){const u=tw,f=Math.min(1,(performance.now()-u.t)/u.ms),e=f*f*(3-2*f);for(const k in u.b)if(u.look||k!=='pit'&&k!=='yaw')eye[k]=u.a[k]+(u.b[k]-u.a[k])*e;mv=1;if(f===1){tw=null;u.cb&&u.cb()}}
 if(Math.abs(spin)>.0004&&!g){eye.yaw+=spin;spin*=.92;mv=1}for(const k in on){const d=on[k]-v[k];if(Math.abs(d)>.002){v[k]+=still?d:d*.09;mv=sh=1}else v[k]=on[k]}
 const q=FX.frame(performance.now());sh=sh||q[1];if(S&&(mv||dirty||q[0])){dirty=0;if(sh)R.shadowMap.needsUpdate=true;Rm.show();if(!still)Rm.idle?.(performance.now()/1000);view();R.render(S,C);spots.forEach(([b,p])=>{Rm.track?.(b.dataset.k,p);const q=p.clone().project(C);b.hidden=q.z>1;b.style.transform=`translate(${(q.x+1)/2*innerWidth}px,${(1-q.y)/2*innerHeight}px)`})}
 requestAnimationFrame(tick)}
const cv=R.domElement,ray=new T.Raycaster();
cv.onpointerdown=e=>{mvd=0;spin=0;if(tw&&!tw.cb)tw.look=0;g=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!g)return;mvd+=Math.abs(e.clientX-g[0])+Math.abs(e.clientY-g[1]);if(tw&&tw.look)return;const q=1.35*C.fov*Math.PI/180/innerHeight,dx=e.clientX-g[0],dy=e.clientY-g[1];spin=still?0:dx*q*.7;eye.yaw+=dx*q;eye.pit=Math.min(1,Math.max(-1.2,eye.pit+dy*q));g=[e.clientX,e.clientY];dirty=1};
cv.onpointercancel=()=>g=null;
cv.onpointerup=e=>{g=null;if(mvd>9)return;if(on.door){if(exit&&veil.hidden)exit();return}if(tw&&tw.cb)return;const X=e.clientX,Y=e.clientY;
 let near=null,best=99;spots.forEach(([b,p,k])=>{const q=p.clone().project(C),d=q.z>1?99:Math.hypot((q.x+1)/2*innerWidth-X,(1-q.y)/2*innerHeight-Y);if(d<best){best=d;near=k}});
 if(best>17){ray.setFromCamera({x:X/innerWidth*2-1,y:1-Y/innerHeight*2},C);let o=ray.intersectObjects(S.children,true).find(h=>!h.object.material.transparent)?.object;while(o&&!o.userData.k)o=o.parent;if(o)near=o.userData.k;else if(best>34)near=null}
 if(near){FX.ring(X,Y);go(near)}};
// 文字：漢字《かな》、[日文|中文]
const ruby=s=>s.replace(/\^/g,'').replace(/([一-龯々〇]+)《(.+?)》/g,'<ruby>$1<rt>$2</rt></ruby>').replace(/\[(.+?)\|(.+?)\]/g,'<u data-m="$2">$1</u>');
const plain=s=>s.replace(/《.+?》|\|[^\]]*\]|\[|<[^>]+>/g,'');
// 手機語音只用在沒有錄音的卡片。iPhone 指定語音會完全沒聲音，只給語言；電腦用設定頁選的
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,synth=window.speechSynthesis;let voice=null;
const findVoice=()=>{if(IOS||!synth)return;const a=synth.getVoices().filter(x=>/^ja/i.test(x.lang)),base=n=>n.split(' (')[0];let mine='';try{mine=JSON.parse(localStorage.getItem('crystal_tts_voices')||'{}')?.['ja-JP']||''}catch{}
 voice=(mine&&(a.find(x=>x.name===mine)||a.find(x=>base(x.name)===base(mine))))||a.find(x=>/kyoko|o-ren|google|nanami/i.test(x.name))||a[0]||null};
if(synth){findVoice();synth.addEventListener?.('voiceschanged',findVoice)}
let last='',lastZ='',pack={},queue=[];const au=Follow.player(),miss=[];
const segs=t=>plain(t).split('^').map(x=>x.trim()).filter(Boolean);
// 剛進網頁、還沒碰過畫面時瀏覽器不給播：句子放回去（blocked），第一次碰畫面再說。opening 是進房間的第一句，沒說完就點東西的話接在後面念
let blocked=0,opening=null;const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const next=()=>{const q=queue,t=q.shift();if(!t)return;if(pack[t]){au.src='data:audio/mpeg;base64,'+pack[t];au.play().catch(e=>{if(e.name==='NotAllowedError'&&queue===q){q.unshift(t);blocked=1}})}else{try{const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';if(voice)u.voice=voice;u.onend=next;speechSynthesis.speak(u)}catch{}}};
au.onended=()=>{if(!loaded)next()};const hush=()=>{queue=[];blocked=0;au.pause();try{speechSynthesis.cancel()}catch{}};
let loaded=null;const voices={};const loadVoice=f=>{if(voices[f])return;voices[f]=1;const p=loaded=fetch(f).then(r=>r.json()).then(d=>{Object.assign(pack,d)}).catch(()=>{voices[f]=0}).then(()=>{if(loaded===p)loaded=null})};
// 跟讀練習開著的時候先不說話，關掉再說
let held='';const follow=(t,z)=>{hush();Follow.open({text:t,zh:z,voice,clip:async s=>{if(!pack[s]&&loaded)await loaded;return pack[s]},done:()=>{const h=held;held='';if(h)speak(h)}})};
const speak=t=>{if(Follow.on){held=t;return}if(opening&&queue===opening&&(loaded||blocked||!au.paused&&!au.ended)){opening=null;queue.push(...segs(t));return}hush();const q=queue=segs(t),run=()=>{if(queue!==q)return;miss.push(...q.filter(x=>!pack[x]));next()};loaded?loaded.then(run):run()};
// iPhone 要在手指點下去的當下放過一次聲音，之後才能自動播
['pointerup','keydown'].forEach(e=>addEventListener(e,()=>{if(blocked){blocked=0;next()}},{capture:true}));
addEventListener('pointerup',()=>{if((!queue.length||loaded)&&au.paused&&!Follow.hearing){au.src=SILENT;au.play().catch(()=>{})}
 if(synth){const u=new SpeechSynthesisUtterance(' ');u.lang='ja-JP';u.volume=0;synth.speak(u)}},{once:true,capture:true});
const say=(j,z,w='あなた')=>{last=j;lastZ=z;$('follow').hidden=false;paintMark($('mark'),plain(j).replace(/\^/g,''));$('who').textContent=w;$('jp').innerHTML=ruby(j);$('zh').textContent=z;if(/違《ちが》(います|うよう)|金庫《きんこ》は開《あ》きません|食《た》べません。|少《すこ》し変《へん》/.test(j))FX.wrong();cap(0);const c=$('cap');c.classList.remove('new');void c.offsetWidth;c.classList.add('new');if(ready)speak(j)};
const quiet=(j,z,w)=>{const r=ready;ready=0;say(j,z,w);ready=r};
// 字幕平常收著：先用聽的，按圓鈕才看
let ready=0;const cap=o=>{$('say').hidden=!o;const c=$('cap');c.ariaExpanded=!!o;c.ariaLabel=o?'收起字幕':'顯示字幕';if(o)c.classList.remove('new')};
$('cap').onclick=()=>cap($('say').hidden);
$('hear').onclick=()=>speak(last);$('follow').onclick=()=>follow(last,lastZ);
/* ── 書籤：字和句子 ──
   格式跟「走進畫裡」一樣放在 crystal_game_picks，主 App 同步完由 applyGamePicks 變成標籤「遊戲」的卡片 */
const PICKS='crystal_game_picks',MARK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>';
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const readPicks=()=>{try{const a=JSON.parse(localStorage.getItem(PICKS)||'[]');return Array.isArray(a)?a:[]}catch{return[]}},writePicks=a=>{try{localStorage.setItem(PICKS,JSON.stringify(a))}catch{}};
const tidy=t=>String(t||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
const readCards=()=>{try{const a=JSON.parse(localStorage.getItem('crystal_learning_cards')||'[]');return Array.isArray(a)?a.filter(c=>c&&c.id&&/^(ja(-JP)?|日本語|日文)$/i.test(c.lang||'')&&!String(c.word).startsWith('__')):[]}catch{return[]}};
const marked=w=>readPicks().some(x=>x.w===w);
const kana=s=>s.replace(/<[^>]+>|\^/g,'').replace(/\[([^|\]]+)\|[^\]]*\]/g,'$1').replace(/[一-鿿々〇]+《([^》]+)》/g,'$1'),bare=s=>plain(s).replace(/\^/g,'').trim();
let cur={src:'',lines:[]};
// 一段話切成一句一句，中文句數一樣才逐句對上
const cutS=t=>t.replace(/<br>|\^/g,'').split(/(?<=[。？！])(?!」)/).map(x=>x.trim()).filter(Boolean);
const lines=(j,z)=>{const a=cutS(j),b=cutS(z||'');return a.map((t,i)=>({kind:'line',t,w:bare(t),r:kana(t),m:a.length===b.length?b[i]:z||''}))};
const glosses=s=>{const seen={};return[...s.matchAll(/\[([^|\]]+)\|([^\]]+)\]/g)].map(([,t,m])=>({kind:'word',t,w:bare(t),r:kana(t),m})).filter(x=>!seen[x.w]&&(seen[x.w]=1))};
function toggleMark(x){const a=readPicks(),b=a.filter(y=>y.w!==x.w);if(a.length===b.length){let ex;if(x.kind==='word'){const l=cur.lines.find(l=>l.w.includes(x.w));if(l)ex=[l.w,l.r,l.m].filter(Boolean).join('\n')}
  b.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,11),at:Date.now(),from:Rm.title,kind:x.kind,w:x.w,r:x.r===x.w?'':x.r,m:x.m||'',...(ex?{ex}:{})})}writePicks(b)}
// 已經是卡片的，書籤直接是實心，不能再加
let mine=null;const owned=w=>{if(!mine){mine=new Set();readCards().forEach(c=>mine.add(tidy(c.word)))}return mine.has(w)};
const paintMark=(b,w)=>{const k=owned(w),o=k||marked(w);b.classList.toggle('on',o);b.disabled=k;b.ariaPressed=o;b.ariaLabel=k?'知識庫裡已經有了':o?'移除書籤':'加書籤'};
const bindMark=(b,x)=>{b.className='mk';b.innerHTML=MARK;paintMark(b,x.w);b.onclick=()=>{toggleMark(x);paintMark(b,x.w)}};
$('mark').innerHTML=MARK;$('mark').onclick=()=>{const t=last.replace(/\^/g,'');cur={src:'',lines:[]};toggleMark({kind:'line',w:bare(t),r:kana(t),m:lastZ});paintMark($('mark'),bare(t))};
function showWord(w,m){const t=veil.querySelector('.tip'),x=glosses(cur.src).find(y=>y.w===w)||{kind:'word',w,r:w,m};G.words[w]=m;save();t.hidden=false;t.innerHTML=`<span>${esc(m)}</span><button></button>`;bindMark(t.lastChild,x)}
let hinted=0;const veil=$('veil'),close=()=>{if(veil.hidden)return;hush();if(hinted){hinted=0;FX.peek()}veil.hidden=true;veil.innerHTML='';if(!on.door)back()};
veil.onclick=e=>{if(e.target===veil&&!exit)close();const u=e.target.closest('u');if(u)showWord(plain(u.innerHTML.replace(/<rt>.*?<\/rt>/g,'')),u.dataset.m)};
addEventListener('keydown',e=>e.key==='Escape'&&close());
// 一張放大的紙或面板；btns 是 [字, 做什麼, 次要]
function sheet(cls,html,btns=[],voice,zh=''){FX.sfx('paper');if(voice){speak(FX.lead()+voice);btns=[...btns,['再聽一次',()=>speak(voice),1],['跟讀',()=>follow(voice,zh),1]]}else if(voice===0)hush();veil.hidden=false;
 cur={src:html+(voice||''),lines:voice?lines(voice,zh):[]};
 veil.innerHTML=`<div class="memo ${cls}${voice?' hm':''}">${voice?`<button class="mk" id="mkAll" aria-label="加書籤" aria-expanded="false">${MARK}</button>`:''}${ruby(html)}<p class="tip" hidden></p><div id="marks" hidden></div><div class="row"></div></div>`;const r=veil.querySelector('.row');
 [...btns,['關上',close,btns.length]].forEach(([t,f,q])=>{const b=document.createElement('button');b.innerHTML=ruby(t);if(q)b.className='q';b.onclick=f;r.append(b)});
 if(voice)$('mkAll').onclick=()=>{const m=$('marks');m.hidden=!m.hidden;$('mkAll').ariaExpanded=!m.hidden;if(m.hidden)return;const w=glosses(cur.src);
  m.innerHTML='<b>句子</b>'+cur.lines.map((_,i)=>`<div><span></span><button data-l="${i}"></button></div>`).join('')+(w.length?'<b>生詞</b>'+w.map((_,i)=>`<div><span></span><button data-w="${i}"></button></div>`).join(''):'');
  m.querySelectorAll('div').forEach((d,i)=>{const b=d.lastChild,it=b.dataset.l?cur.lines[b.dataset.l]:w[b.dataset.w];d.firstChild.innerHTML=ruby(it.t)+(it.m?`<small>${esc(it.m)}</small>`:'');bindMark(b,it)})}}
const each=(sel,f)=>veil.querySelectorAll(sel).forEach((b,i)=>b.onclick=()=>f(i,b));
const has=x=>G.bag.includes(x),take=x=>{if(!has(x)){G.bag.push(x);FX.got(ICON(x)+`<b>${ruby(x)}</b>`)}hud()},drop=x=>{G.bag=G.bag.filter(y=>y!==x);hud()};
const note=(k,t,h,z='')=>{G.notes[k]=[t,h,z];save();return h};
function hud(){$('got').innerHTML=Rm.slots().map(([c,t,o])=>`<span class="${o?'on':''}" style="--c:${c}">${t}</span>`).join('');
 $('seen').textContent=`看過 ${Object.keys(G.seen).length}／${spots.length} 個地方`;$('bag').innerHTML=G.bag.map(x=>`<span>${ICON(x)}<b>${ruby(x)}</b></span>`).join('');spots.forEach(([b,,k])=>b.classList.toggle('old',!!G.seen[k]));FX.progress();dirty=1;save()}

let tipAt=0;
$('help').onclick=()=>{hinted=1;if(G.done.lock&&!G.done.door)return sheet('p','<h2>提示</h2><p style="font-size:17px;line-height:1.8">線索都找齊了。回到門前，把最後的鎖打開就能出去。</p>');const l=TIPS.filter(t=>t[1]());if(!l.length)return;const t=l[tipAt%l.length];G.hints++;save();
 sheet('p',`<h2>提示</h2><p>${t[2]()}</p>`,[['看中文',e=>{const p=veil.querySelector('.tip');p.hidden=false;p.textContent=t[3]();e.target.hidden=true}],['換一個提示',()=>{tipAt++;$('help').onclick()},1]],t[2]())};
$('book').onclick=()=>{const n=Object.values(G.notes);sheet('p',`<h2>手帳</h2>${n.length?n.map(([t,h])=>`<p style="font-size:14px;line-height:1.6;color:#b4412f">${t}</p><p style="font-size:18px">${h}</p>`).join('<hr>'):'<p style="font-size:16px">讀過的紙條會記在這裡，隨時可以回來看。</p>'}<p style="font-size:13px;color:#665a80">語音：VOICEVOX:四国めたん</p>`,[[`書籤 ${readPicks().length}`,showMarks]]);cur.src=n.map(x=>x[1]).join('')};
function showMarks(){const a=readPicks().slice().reverse();sheet('p',`<h2>書籤 ${a.length}</h2><div id="list"></div>`,a.length?[['複製全部',async e=>{const t=a.map(x=>[x.w,x.r,x.m].filter(Boolean).join('\t')).join('\n');try{await navigator.clipboard.writeText(t);e.target.textContent='已複製'}catch{e.target.textContent='複製不了'}}]]:[]);
 const l=$('list');if(!a.length)l.innerHTML='<p style="font-size:16px;line-height:1.8">還沒有書籤。看紙條時點右上角的書籤，可以存句子和生詞；字幕旁邊也有。</p>';
 a.forEach(x=>{const d=document.createElement('div');d.innerHTML=`<span>${esc(x.w)}${x.r?`<small>${esc(x.r)}</small>`:''}${x.m?`<small>${esc(x.m)}</small>`:''}</span><button></button>`;l.append(d);bindMark(d.lastChild,x)})}
$('rooms').onclick=()=>{sheet('p',`<h2>房間</h2><p style="font-size:15px;line-height:1.7">每一間離開都會記住進度。</p>`);const r=veil.querySelector('.row');ROOMS.slice().reverse().forEach(d=>{const b=document.createElement('button');b.textContent=d.title;b.style.flexBasis='100%';if(d===Rm.def)b.className='q';b.onclick=()=>{close();if(d!==Rm.def)enter(d.id)};r.prepend(b)})};
/* ── 最後的鎖：到期的卡片 ──
   只讀主 App 的卡片，不直接改；結果放進 crystal_game_results，由 applyGameResults 同步完再記進複習。
   一次答對算「記得」，答錯過算「困難」。沒有到期卡就拿卡片練習，沒有卡片用示範字 */
const RESULTS='crystal_game_results',LOCKS=5,DEMO=[['病院','びょういん','醫院'],['駅','えき','車站'],['食べる','たべる','吃'],['新しい','あたらしい','新的'],['友達','ともだち','朋友'],['明日','あした','明天'],['買う','かう','買'],['静か','しずか','安靜的']].map(([w,r,m])=>({w,r,m}));
const readResults=()=>{try{const a=JSON.parse(localStorage.getItem(RESULTS)||'[]');return Array.isArray(a)?a:[]}catch{return[]}};
function deal(n){const wait=new Set(readResults().map(x=>x.id)),d=new Date(),today=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),seen={};
 let pool=readCards().map(c=>({id:c.id,w:tidy(c.word),r:tidy(c.pronunciation),m:tidy(c.meaning),due:Number(c.nextReview)||0})).filter(c=>c.w&&c.m&&!seen[c.m]&&(seen[c.m]=1));
 const due=pool.filter(c=>c.due<=today&&!wait.has(c.id)).sort((a,b)=>a.due-b.due).slice(0,n*3),src=pool.length<4?'demo':due.length?'due':'practice';if(src==='demo')pool=DEMO;
 return{src,pool,deck:mix(src==='due'?due:pool).slice(0,n)}}
function cardLock(open){G.done.lock=1;G.cards=G.cards||0;save();const{src,pool,deck}=deal(LOCKS-G.cards),all=G.cards+deck.length;
 const out=()=>{on.door=1;close();FX.sfx('unlock');setTimeout(()=>FX.sfx('door'),still?0:450);open()};if(G.cards&&src!=='due'&&G.due)return out();
 let head=G.cards?'':plain(FX.LOCK);const show=()=>{const back=G.cards%2;
  // 中日寫法一樣的字，看中文選日文等於送分，先挑別張
  const c=deck.splice(back?Math.max(0,deck.findIndex(x=>x.w!==x.m)):0,1)[0];if(!c)return out();
  const near=mix(pool.filter(x=>x.m!==c.m&&x.w!==c.w).sort((a,b)=>Math.abs(a.w.length-c.w.length)-Math.abs(b.w.length-c.w.length)).slice(0,12)),long=[c,...near].some(x=>Math.max(x.w.length,x.m.length)>24);near.length=Math.min(near.length,long?2:3);let miss=0;
  const read=p=>{hush();queue=[p,back&&!p?.ok?'':c.w].map(x=>x?.ok||x).filter(x=>typeof x==='string'&&x);next()};
  sheet('p card',`<h2>最後的鎖</h2><p class="pins">${'<i></i>'.repeat(all)}</p><p id="word"></p><p id="read" hidden></p><p class="ask"></p><div class="pick"></div>`,back?[]:[['再聽一次',()=>read(),1]]);
  veil.querySelectorAll('.pins i').forEach((e,i)=>e.classList.toggle('on',i<G.cards));$('word').textContent=back?c.m:c.w;$('word').lang=back?'zh-TW':'ja';veil.querySelector('.memo').classList.toggle('long',long);
  veil.querySelector('.ask').textContent=(back?'日文怎麼說？':'這是什麼意思？')+(src==='due'?'（你今天到期的卡）':src==='demo'?'（示範字）':'（從你的卡片練習）');
  veil.querySelector('.pick').append(...mix([c,...near]).map(x=>{const b=document.createElement('button');b.textContent=back?x.w:x.m;b.lang=back?'ja':'zh-TW';b.onclick=()=>{
   if(x!==c){miss++;FX.wrong();speak(FX.NOPE);b.disabled=true;const t=veil.querySelector('.tip');t.hidden=false;t.textContent=`那個是「${back?x.m:x.w}」。再想想看`;return}
   if(src==='due'){G.due=(G.due||0)+1;try{localStorage.setItem(RESULTS,JSON.stringify([...readResults().filter(y=>y.id!==c.id),{id:c.id,ok:!miss,at:Date.now()}]))}catch{}}
   G.cards++;save();veil.querySelectorAll('.pins i')[G.cards-1]?.classList.add('on');veil.querySelector('.pick').remove();veil.querySelector('.tip').hidden=true;veil.querySelector('.ask').textContent=c.m;
   $('word').textContent=c.w;$('word').lang='ja';if(c.r&&c.r!==c.w){$('read').hidden=false;$('read').textContent=c.r}FX.sfx('get');read({ok:FX.praise()});
   const n=document.createElement('button');n.textContent=G.cards<all?'下一個':'開門';n.onclick=show;veil.querySelector('.row').replaceChildren(n);n.focus({preventScroll:true})};return b}));read(head);head=''};show()}
const talkOn=()=>Follow.on||queue.length||!au.paused&&!au.ended;
/* ── 開口回答 ──
   o：who、jp、zh、task 要說什麼、peek 可看的線索、hint、want 意思通就過的比對、best／bestZ 自然的說法、opts [[句子, 對不對]]、set 答對馬上存、ok 按繼續
   聽不到或不方便說：打字（可用鍵盤的聽寫）或用選的 */
function askUp(o){let busy=0,bad=0;sheet('p',`<h2>${o.who}</h2><p style="font-size:${o.jp.length>120?16:19}px${o.jp.length>120?';line-height:1.95':''}">${o.jp}</p><p style="font-size:15px;line-height:1.7;margin-top:8px;padding:8px 12px;border-radius:12px;background:#efe3cf">${o.task}</p><p id="ear" aria-live="polite" style="font-size:15px;line-height:1.7;margin-top:8px" hidden></p><form id="typ" hidden style="margin-top:8px;font-size:14px;line-height:1.7"><label for="typT">用日文鍵盤打字，或按鍵盤上的麥克風說</label><div style="display:flex;gap:8px"><input id="typT" lang="ja" autocomplete="off" autocapitalize="off" style="flex:1;min-width:0;min-height:44px;font:inherit;font-size:16px;line-height:1.4;padding:0 12px;border:1px solid #8d829f;border-radius:12px;background:#fff;color:inherit"><button style="border:0;border-radius:12px;padding:0 16px;background:#2c2548;color:#fff;font:inherit;font-weight:700">送出</button></div></form><div class="pick" id="opt" hidden style="grid-template-columns:1fr"></div>`,[...(Follow.canHear?[['開口說',talk]]:[]),['用選的',()=>choose(),1],...(o.peek?[['看線索',()=>tip(o.peek()),1]]:[])],o.jp,o.zh);
 const me=veil.firstElementChild,q=s=>me.querySelector(s),row=[...me.querySelectorAll('.row button')],pick=row.find(b=>b.textContent==='用選的'),ear=h=>{q('#ear').hidden=false;q('#ear').innerHTML=h},tip=h=>{const t=q('.tip');t.hidden=false;t.innerHTML=h},lock=b=>{busy=b;row.forEach(x=>{if(x.textContent!=='關上')x.disabled=!!b;x.style.opacity=x.disabled?.4:''})};
 const win=said=>{o.set();FX.sfx('ok');sheet('p',`<h2>聽懂了！</h2>${said?`<p style="font-size:15px;line-height:1.7">你說的是「<span lang="ja">${esc(said)}</span>」</p>`:''}<p style="font-size:14px;line-height:1.7;margin-top:6px;color:#665a80">自然的說法</p><p style="font-size:21px">${o.best}</p><p style="font-size:15px;line-height:1.7;color:#665a80">${o.bestZ}</p>`,[['繼續',()=>{close();o.ok()}]],o.best,o.bestZ)};
 function choose(){pick.hidden=true;const p=q('#opt');if(!p.hidden)return;p.hidden=false;p.innerHTML=o.opts.map(x=>`<button>${ruby(x[0])}</button>`).join('');p.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(busy)return;if(o.opts[i][1])return win('');FX.wrong();b.disabled=true;b.style.opacity=.35;tip(ruby(o.hint))});p.scrollIntoView?.({block:'nearest'})}
 const clear=t=>t.normalize('NFKC').replace(/[\s、。！？!?,.・「」]/g,''),judge=(t,err)=>{const n=clear(t);if(n&&o.want.test(n))return win(t);bad++;if(!t){ear(err||'沒有收到你的聲音。再按一次「開口說」，或用下面的輸入框。');q('#typ').hidden=false;return}FX.wrong();ear(`聽到的是「<span lang="ja">${esc(t)}</span>」。${ruby(o.hint)}`);if(bad>1){q('#typ').hidden=false;choose()}};
 function talk(){if(busy)return;hush();lock(1);ear(Follow.web?'等一下…':'聽到「どうぞ」之後再說。');Follow.hear({wait:t=>Follow.web&&o.want.test(clear(t))?1:0,ready:()=>me.isConnected&&ear('請說…'),text:t=>me.isConnected&&ear(esc(t)),end:(t,err)=>{if(!me.isConnected)return;lock(0);judge(t,err)}})}
 q('#typ').onsubmit=e=>{e.preventDefault();const t=q('#typT').value.trim();if(!t||busy)return;q('#typT').value='';q('#typT').blur();judge(t)};if(!Follow.canHear){q('#typ').hidden=false;choose()}}
// 過關：more 是下一個房間的 id。過關視窗關掉後，點畫面任何地方會再打開（exit），不然門開著就哪裡都點不了
let exit=null;
function finish(more,line){if(!G.done.door)return;if(talkOn()){const r=Rm;let n=0;const w=setInterval(()=>{if(r!==Rm||++n>60)return clearInterval(w);if(!talkOn()){clearInterval(w);speak(FX.DONE)}},200)}else speak(FX.DONE);try{localStorage.setItem(Rm.key+'_done','1')}catch{}const w=Object.entries(G.words);exit=()=>sheet('p',`<h2>脫出成功</h2>${line?`<p style="font-size:17px">${line}</p>`:''}<p style="font-size:16px;line-height:1.8">花了 ${Math.max(1,Math.round(G.t/60))} 分鐘，看了 ${G.hints} 次提示${G.due?`，複習了 ${G.due} 張到期的卡`:''}。</p><p style="font-size:14px;line-height:1.6;color:#665a80">語音：VOICEVOX:四国めたん</p>${w.length?`<hr><p style="font-size:14px;line-height:1.6">這次查過的字</p>${w.map(([a,b])=>`<p style="font-size:17px;line-height:1.8">${a}　<small>${b}</small></p>`).join('')}`:''}`,
 [...(more?[['走進下一個房間',()=>{close();enter(more)}]]:[]),['換一組答案再玩',()=>{close();G=null;enter(Rm.id,1)},more?1:0],...(HOMEPAGE?[['離開遊戲',()=>{location.href='index.html'},1]]:[])]);exit()}
// 換房間：畫面先變暗，拆掉舊的再蓋新的
function enter(id,again){const f=$('fade');f.className='on';hush();exit=null;setTimeout(()=>{
 if(S)S.traverse(o=>{o.geometry?.dispose();[].concat(o.material||[]).forEach(m=>{m.map?.dispose();m.dispose()});o.shadow?.map?.dispose()});
 const d=ROOMS.find(x=>x.id===id)||ROOMS[0];let g=null;try{g=JSON.parse(localStorage.getItem(d.key))}catch{}
 G=again||!g||!g.got||g.done.door?d.fresh():g;S=new T.Scene();Rm={def:d,id:d.id,key:d.key,title:d.title};Object.assign(Rm,d.build());({on,v,act,NEAR,HOME,TIPS}=Rm);tw=null;spin=0;tipAt=0;loadVoice(d.voice);
 $('rooms').querySelector('span').textContent=d.title;$('spots').replaceChildren();
 spots=Rm.places.map(([k,t,p])=>{const b=document.createElement('button');b.className='spot';b.ariaLabel=t;b.dataset.k=k;b.onclick=()=>go(k);$('spots').append(b);return[b,new T.Vector3(...p),k]});
 if(!d.sim)try{localStorage.setItem('escape_at',id)}catch{}
 Object.assign(eye,{x:HOME[0],y:HOME[1],z:HOME[2],yaw:Rm.look[0],pit:-.12});FX.room();ready=1;opening=null;Rm.start();opening=queue.length?queue:null;Object.assign(v,on);dirty=1;f.className='';if(still)eye.yaw=Rm.look[1];else walk({yaw:Rm.look[1]},2600)},still?0:450)}
setInterval(()=>{if(!document.hidden&&G&&!G.done.door){G.t+=5;save()}},5000);
window.demo={miss,au,eye,G:()=>G,Rm:()=>Rm,allVoice:()=>Rm.allVoice(),get on(){return on},go:k=>go(k),enter,left:()=>queue.length,face:k=>{Object.assign(eye,aim(HOME,spots.find(a=>a[2]===k)[1].toArray()));dirty=1},home:()=>{Object.assign(eye,{x:HOME[0],y:HOME[1],z:HOME[2]});dirty=1}};
function boot(){fetch('voice/escape-common.json').then(r=>r.json()).then(d=>Object.assign(pack,d)).catch(()=>{});$('home').hidden=!HOMEPAGE;size();let at=location.hash.slice(1);if(!ROOMS.some(d=>d.id===at))try{at=localStorage.getItem('escape_at')||'1'}catch{at='1'}history.replaceState(null,'',location.pathname+location.search);(document.fonts?.load?document.fonts.load('700 40px "Zen Maru Gothic"','一七十二月').catch(()=>{}):Promise.resolve()).then(async()=>{const d=ROOMS.find(x=>x.id===at)||ROOMS[0];loadVoice(d.voice);tick();
 // 瀏覽器不給自動播（手機幾乎都是）：先放一個按鈕，按了再進房間，旁白才能馬上說
 const ok=!Follow.web&&await Promise.race([(()=>{const a=new Audio(SILENT);return a.play().then(()=>1,()=>0)})(),new Promise(f=>setTimeout(f,600,0))]);if(ok)return enter(at);
 const b=$('gate');b.querySelector('b').textContent=d.title;b.hidden=false;const u=b.querySelector('button');u.onclick=()=>{b.hidden=true;enter(at)};u.focus({preventScroll:true})})}
