/* 日文模擬對話：先看對話表，再進店用說的。畫面、聲音、書籤沿用 escape/engine.js，聽你說話用 follow.js。
   一個主題一個檔（sim/konbini-guest.js、sim/izakaya-guest.js），用 SIMS.push 登記。對方照劇本判斷：
   step.read(字, 前一次留下的部分, 紀錄, 清單) 回 {v 聽懂的意思}、{ask 要追問的話, part}、{amb 兩種意思都可能} 或 null（聽不懂）。
   以後要接 AI，換掉 hearAs 就好，回傳的格式一樣 */
const SIMS=[],pickOf=a=>a[rnd(a.length)];
const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const norm=s=>hira(s.normalize('NFKC').toLowerCase()).replace(/[\s、。！？!?,.・「」…~〜]/g,'');
// 數量：手機會寫成 1つ、一つ、ひとつ；一膳、二膳常常聽成以前、二前
const count=n=>{const d=n.match(/\d+/);if(d)return +d[0]||0;return[/一|ひと(つ|り)|いっこ|いち(ぜん|まい|こ)|以前/,/二|ふた(つ|り)|に(ぜん|まい|こ)/,/三|みっつ|さん(ぜん|まい|こ)/,/四|よっつ|よん/,/五|いつつ/].findIndex(r=>r.test(n))+1};
const yesNo=(n,y,x)=>{if(/いいえ|いえ|^いや|^家|いらない|いりません|要りません|要らない|入りません|不要/.test(n)||x.test(n))return{v:false};
 if(/大丈夫|だいじょうぶ|結構|けっこう|いいです/.test(n))return/はい|^ええ/.test(n)?{amb:1}:{v:false};
 return/はい|^ええ|うん|お願い|おねがい|ください|下さい|ちょうだい|頂戴|いります|要ります|入ります|ほしい|欲しい/.test(n)||y.test(n)?{v:true}:null};
const Sim=(()=>{
const SOS=[['もう一度《いちど》お願《ねが》いします。','麻煩再說一次。','沒聽清楚'],['ゆっくりお願《ねが》いします。','麻煩說慢一點。','太快了'],['すみません、わかりません。','不好意思，我聽不懂。','對方會換簡單的說法']];
const LOST=[['すみません、^ちょっと、わかりませんでした。^もう一度《いちど》、お願《ねが》いします。','不好意思，我沒聽懂。麻煩再說一次。'],['ごめんなさい、^わかりませんでした。','抱歉，我聽不懂。']],OFF=['ええと、^今《いま》は、そのことじゃなくて。','呃，現在不是在說那個。'],MUTE=['すみません、^よく聞《き》こえませんでした。','不好意思，我沒聽清楚。'],AGAIN=['はい、^もう一度《いちど》、言《い》いますね。','好的，我再說一次。'],SLOW=['はい、^ゆっくり、言《い》いますね。','好的，我說慢一點。'],EASY=['そうですね。^簡単《かんたん》に言《い》いますね。','這樣啊，我說簡單一點。'],EH=['ええと。','呃。'];
const FILL=/はい|いいえ|いえ|ええと|えっと|ええ|あのう?|えー|あと|それと|すみません|すいません|じゃあ|じゃ|では|お願いします|お願い|おねがいします|ください|下さい|大丈夫|だいじょうぶ|結構|けっこう|いらない|いりません|いります|要りません|です|ます|ません|ない|なし|よろしく|[でをはがのにともかねよ]/g;
let D,m,route='',armed=0,quietN=0,earN=0,at=0,part=null,log={},view=null,run=0,hintN=0,state='',goal='',order=[];
const key=()=>'sim_'+D.id,stats=()=>{try{return JSON.parse(localStorage.getItem(key()))||{}}catch{return{}}};
const join=(...a)=>a.filter(x=>x&&x[0]).reduce((p,x)=>p?[p[0]+'^'+x[0],p[1]+x[1]]:x,null)||['',''];
// 這一步是誰在說話：step.who 是別人（同事），不然就是 D.who；別人聽不懂時說的話在主題的 pal
const whoOf=(s=step())=>s?.who?s.who(m):D.who,talkOf=s=>s?.who&&D.pal||{LOST,OFF,MUTE,AGAIN,SLOW,EASY,EH},freeOf=c=>(D.free||[]).filter(x=>!x[3]||x[3].includes(c.route));
const tell=(x,who=whoOf(),rate=1)=>{const open=!$('say').hidden;au.defaultPlaybackRate=au.playbackRate=rate;say(x[0],x[1],who);if(open)cap(1)};
const quiet=(f,r=run)=>{let n=0;const w=setInterval(()=>{if(r!==run)return clearInterval(w);if(talkOn()&&++n<100)return;clearInterval(w);f()},120)};
const step=()=>order[at],rec=s=>log[s.id]=log[s.id]||{bad:0,hint:0,said:'',v:undefined};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* ── 這次會走哪些步驟：on 哪幾種來意才有、when 看前面的回答、twist 突發狀況、skip 這次店員沒問、mix 問的順序、chat 閒聊（清單的 chat 是它才有）；主題的 over(清單, 紀錄) 成立，後面就只剩道別 ── */
const fits=(s,c)=>(!s.on||s.on.includes(c.route))&&(!s.twist||c.twist===(s.twist===1?s.id:s.twist))&&(!s.chat||c.chat===s.id)&&c.skip!==s.id;
const lineUp=c=>{const a=D.steps.filter(s=>fits(s,c)),i=a.map((s,i)=>c.mix?.includes(s.id)?i:-1).filter(i=>i>=0),b=i.map(i=>a[i]).sort((x,y)=>c.mix.indexOf(x.id)-c.mix.indexOf(y.id));i.forEach((k,j)=>a[k]=b[j]);return a};
const gone=(s,c,l)=>s.when&&!s.when(c,l)||s.id!=='bye'&&D.over?.(c,l),base=()=>({...m,twist:'',chat:''}); // base：沒有突發狀況也沒有閒聊的那一趟
const through=c=>{const l={},o=[];lineUp(c).forEach(s=>{if(gone(s,c,l))return;const w=s.want(c,l);l[s.id]={v:w===undefined?s.read(norm(plain(s.best(c,l)[0])),null,l,c)?.v:w};o.push(s)});return{steps:o,log:l}};
// 照清單走不會遇到的問題，怎麼回答都可以
const planned=s=>s.twist||s.chat||through(base()).steps.includes(s),wantOf=s=>planned(s)?s.want(m,log):undefined,zhOf=s=>planned(s)?s.wantZh(m,log):'清單沒寫，自己決定';
const nod=b=>{view.huh(!b);const o=view.who,r=run;if(still)return;const t0=performance.now();(function f(){if(r!==run)return;const t=Math.min(1,(performance.now()-t0)/700);o.rotation.x=b?Math.sin(t*Math.PI)*.16:0;o.rotation.z=b?0:Math.sin(t*Math.PI)*.2;dirty=1;if(t<1)requestAnimationFrame(f)})()};

/* ── 回答區 ── */
const T=$('meT'),B=$('meB');
const btn=(t,f,c='')=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.className=c;b.onclick=f;return b};
const panel=(html,btns)=>{$('me').hidden=false;T.innerHTML=html;B.replaceChildren(...btns)};
const typing=o=>{$('typ').hidden=!o};
// 正在收音時要做別的事：先關麥克風。iPhone 要等一下才放得出聲音
const rest=()=>{if(state!=='hear')return 0;earN++;Follow.rest();state='turn';armed=1;ready();return 1},after=f=>()=>{const r=run;rest()&&Follow.ios?setTimeout(()=>{if(r===run)f()},Follow.gap):f()};
const ready=()=>{const b=B.querySelector('.main');if(b){b.textContent='開口說';b.classList.remove('live');b.onclick=()=>talk()}};
const ears=()=>[...(Follow.canHear?[btn('開口說',()=>talk(),'main')]:[]),btn('打字',()=>{rest();typing($('typ').hidden);if(!$('typ').hidden)$('typT').focus()}),...(D.menu&&step()?.menu?[btn('菜單',carte)]:[])];
// 店裡的菜單：點餐的步驟才有，點菜名聽發音
function carte(){rest();hush();sheet('p',`<h2>菜單</h2><div class="carte">${D.menu.list.map(([t,l])=>`<h3>${t}</h3>${l.map(x=>`<button type="button" lang="ja" data-j="${esc(x[0])}"><b>${ruby(x[0])}</b><span>${x[2]}</span><small lang="zh-Hant">${esc(x[1])}</small></button>`).join('')}`).join('')}<p>${D.menu.note}</p></div>`);
 $('veil').querySelectorAll('.carte button').forEach(b=>b.onclick=()=>{au.defaultPlaybackRate=au.playbackRate=1;speak(b.dataset.j)})}
function turn(html,wait){rest();state='turn';armed=!wait&&Follow.canHear;panel(html||(step().open?.(m)??''),ears());if(!Follow.canHear)typing(1)}
// 店員講完就自動收音（a=1），不用按。連續兩次沒聲音就停下來等你按
function talk(a){if(state!=='turn')return;Amb.cut();if(!a){hush();quietN=0}armed=0;state='hear';const r=run,k=++earN,live=()=>r===run&&k===earN;typing(0);let got=0;
 const b=B.querySelector('.main');if(b){b.textContent=Follow.cue==='full'?'聽到「どうぞ」再說':'準備中…';b.onclick=()=>{rest();armed=0}}
 Follow.hear({quick:1,auto:a,wait:t=>{const x=hearAs(step(),t);return x&&('v'in x||x.sos)?1.2:0},
  ready:()=>{if(live()&&b){b.textContent='正在聽，請說…';b.classList.add('live')}},text:t=>{if(!live())return;T.textContent=t;if(Follow.fast&&!got&&b){const x=hearAs(step(),t);if(x&&('v'in x||x.sos)){got=1;b.textContent='聽到了';b.classList.remove('live');nod(1)}}},
  end:(t,err)=>{if(!live())return;state='turn';ready();if(t){quietN=0;return judge(t)}
   if(err){turn(`<p>${esc(err)}</p><p>按「開口說」再試一次，或用打字的。</p>`,1);if(!a)typing(1);return}
   if(++quietN<2){armed=1;return}
   turn('<p>沒有聽到聲音，先停止收音。想好了再按「開口說」。</p>',1)}})}
const listenNow=()=>{if(armed&&state==='turn'&&!talkOn()&&$('veil').hidden&&$('typ').hidden&&page.hidden&&!document.hidden)talk(1)};
$('typ').onsubmit=e=>{e.preventDefault();const t=$('typT').value.trim();if(!t||state!=='turn')return;$('typT').value='';$('typT').blur();typing(0);judge(t)};

/* ── 店裡的環境聲 ──
   主題有 amb 才有。店員講到最後一句就先收掉，輪到你說話時完全沒有聲音（麥克風才不會收到）；店員去拿東西、走路時才放。
   iPhone 收完音要等播放模式切回來，所以等店員開口（或店員去拿東西）之後才放 */
const AMB_LOOP=24,Amb=(()=>{let buf={},src=null,gain=null,off=0,ok=1,vol=0;const KEY='sim_amb',on=()=>{try{return localStorage.getItem(KEY)!=='0'}catch{return true}};
 const load=f=>{const c=FX.ctx();if(!c||buf[f])return;buf[f]=1;fetch(f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(a=>new Promise((y,n)=>c.decodeAudioData(a,y,n)?.catch?.(n))).then(b=>{buf[f]=b}).catch(()=>{buf[f]=2})};
 const stop=s=>{if(!src)return;const c=FX.ctx(),n=src,g=gain,t=c.currentTime;src=null;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+s);n.stop(t+s+.02);n.onended=()=>g.disconnect()};
 const play=b=>{const c=FX.ctx();if(c.state!=='running')return;src=c.createBufferSource();gain=c.createGain();src.buffer=b;src.loop=true;src.loopStart=.5;src.loopEnd=.5+AMB_LOOP; // 檔案多錄一秒，頭尾接得起來
  src.connect(gain);gain.connect(c.destination);const t=c.currentTime;vol=0;gain.gain.setValueAtTime(0,t);src.start(t,.5+off%AMB_LOOP);off+=5.3};
 return{on,flip:()=>{try{localStorage.setItem(KEY,on()?'0':'1')}catch{}},cut:()=>{stop(.05);ok=0},playing:()=>!!src,
  tick(){const f=D.amb;if(!f)return;if(page.hidden&&on())load(f);if(!au.paused&&!au.ended||!Follow.web)ok=1;
   const talking=!au.paused&&!au.ended,busy=state==='serve'||state==='find'||state==='walk'||state==='end'||state==='',want=page.hidden&&!document.hidden&&veil.hidden&&!Follow.on&&!Follow.hearing&&on()&&ok&&(busy||state==='turn'&&talking&&(src?queue.length>0:queue.length>1));
   if(!want)return stop(document.hidden?.02:.35);if(!src&&buf[f]?.duration)play(buf[f]);const lv=talking?.2:.5;if(src&&lv!==vol){vol=lv;gain.gain.setTargetAtTime(lv,FX.ctx().currentTime,.35)}}}})();

/* ── 對方聽不聽得懂 ── */
function hearAs(s,t){const n=norm(t),f=!s.asks&&!s.who&&freeOf(m).find(x=>x[0].test(n));if(f)return{sos:'free',say:f[2]}; // 隨時可以問的：回答完再問一次原本的問題。這一步本來就是要問這件事的（asks）不算
 if(s.first){const r=s.read(n,part,log,m);if(r&&'v'in r)return r}
 if(/もう(一度|いちど|1度|一回|1回|いっかい)|もっかい|聞き?取れ|聞こえ|^(え|えっ)?(何|なん)(ですか|て言|と言)/.test(n))return{sos:'again'};
 if(/ゆっくり(?!し(て|ま|た))/.test(n))return{sos:'slow'};if(/わかりません|分かりません|わからない|分からない|意味/.test(n))return{sos:'easy'};
 // 拿掉這一步會用到的字，還剩一大串，就是說了別的事
 const rest=n.replace(s.words,'').replace(FILL,''),r=rest.length>6&&rest.length>n.length*.45?null:s.read(n,part,log,m);
 if(r&&!r.weak)return r;return order.some(x=>x!==s&&x.own.test(n))?{off:1}:r}
function judge(t){rest();quietN=0;window.LIVE=performance.now()+9e4; // 一直用說的、沒碰螢幕，人物也要繼續動
 const s=step(),L=rec(s),r=hearAs(s,t),heard=`<p>聽到的是「<span lang="ja">${esc(t)}</span>」</p>`,q=s.q(m,log),{LOST,OFF,AGAIN,SLOW,EASY,EH}=talkOf(s);
 if(!r||r.off||r.amb){L.bad++;nod(0);const more=r?.amb?`<p>「はい、大丈夫です」可以是要，也可以是不要，所以${whoOf(s)}再問一次。</p>`:L.bad>1?'<p>卡住的話按右上角的「提示」。</p>':'';
  tell(r?.amb?join(EH,s.easy(m,log)):r?.off?join(OFF,s.easy(m,log)):L.bad>1?join(LOST[1],s.easy(m,log)):LOST[0]);return turn(heard+more)}
 if(r.sos){nod(1);tell(r.sos==='free'?join(r.say,q):r.sos==='again'?join(AGAIN,q):r.sos==='slow'?join(SLOW,q):join(EASY,s.easy(m,log)),whoOf(s),r.sos==='slow'?.75:1);return turn(heard)}
 if(r.ask){part=r.part||part;nod(1);tell(r.ask);L.said=t;return turn(heard)}
 part=null;L.said=t;L.v=r.v;const w=wantOf(s),ok=w===undefined||same(w,r.v);nod(1);if(!Follow.web)FX.sfx(ok?'ok':'soft'); // iPhone 上會跟店員的聲音搶音量，看點頭和「聽到了」就好
 
 if(!ok){state='choose';L.bad++;tell(s.ok(r.v,m,log));return panel(`${heard}<p>${whoOf(s)}聽成：${s.heard(r.v)}。你的清單是：${zhOf(s)}。</p>`,[btn('重說一次',()=>{L.v=undefined;tell(q);turn()},'main'),btn('就這樣吧',()=>{L.off=1;view.act?.(s.id,L.v,m,log);next(['',''])})])}
 L.off=0;view.act?.(s.id,r.v,m,log);next(s.ok(r.v,m,log))}
const skip=()=>{while(order[at]&&gone(order[at],m,log))order.splice(at,1);pins()};
function next(reply){const s=step(),by=whoOf(s);if(s.find){if(reply[0])tell(reply);return find(s.find(rec(s).v))}
 at++;skip();
 if(at>=order.length){state='end';panel('',[]);$('me').hidden=true;return quiet(leave)}
 begin(reply,by)}
// view.serve：店員要先去拿東西的話回傳 { say 畫面上的字, play(完成後呼叫), skip() }；view.cue：店員問這一句時的動作；view.act：聽懂後的反應
function begin(reply,by=D.who){hintN=0;part=null;typing(0);const id=step().id;rec(step());const r=run,now=whoOf(),go=view.serve?.(m,log,id)||(reply?.[0]&&by!==now?{say:`${now}要跟你說話。`,play:f=>f(),skip(){}}:null),ask=x=>{view.deal?.(m,log);view.cue?.(id,m,log);tell(join(x||['',''],step().q(m,log)));turn()};if(!go)return ask(reply);
 state='serve';const end=()=>{if(r===run&&state==='serve'){state='';ask()}};panel(`<p>${go.say}</p>`,[btn('不等了，直接繼續',()=>{if(state!=='serve')return;hush();go.skip();end()})]);if(reply?.[0])tell(reply,by);quiet(()=>{if(state==='serve')go.play(end)},r)}
const pins=()=>{const l=through(m).log;$('pins').innerHTML=order.filter((s,i)=>i<=at||!gone(s,m,{...l,...log})).map((_,i)=>`<i class="${i<at?'on':''}"></i>`).join('')};

/* ── 照店員說的去找 ── */
function find(k){state='find';goal=k;view.huh(false);const r=run,x=step().ok(k,m,log);panel('<p>聽店員說在哪裡。轉頭找到它，點下去。</p>',[btn('再問一次',()=>{hush();tell(x)},'main')]);
 HOME=view.middle[0];quiet(()=>{if(state==='find')walk(aim(...view.middle),900)},r)}
function reach(k){if(state!=='find')return;const r=run;state='walk';walk(aim(...view.near[k]),750,()=>{if(r!==run)return;
 if(k!==D.spot(goal)){state='find';FX.sfx('soft');tell(D.mumble,'旁白');return quiet(()=>{if(state==='find')walk(aim(...view.middle),700)},r)}
 const th=D.thing(goal)[0];FX.intro(goal,0);FX.got(ICON(th)+`<b>${ruby(th)}</b>`);$('me').hidden=true;
 setTimeout(()=>{if(r!==run)return;HOME=view.counter[0];walk(aim(...view.counter),1100,()=>{if(r!==run)return;log[step().id].found=1;at++;skip();begin()})},still?600:1300)})}

/* ── 提示：先中文，再整句 ── */
const bestOf=s=>s.best(m,log);
function hint(){rest();quietN=0;if(state==='find'){spots.forEach(([b,,k])=>b.classList.toggle('peek',k===D.spot(goal)));setTimeout(()=>spots.forEach(([b])=>b.classList.remove('peek')),2500);const x=step().ok(goal,m,log);T.innerHTML=`<p>${esc(x[1])}</p>`;return}
 if(state!=='turn')return;const s=step(),L=rec(s),b=bestOf(s);hintN++;if(hintN===1){L.hint=Math.max(L.hint,1);return turn(`<p>${whoOf(s)}說：${esc(s.q(m,log)[1])}</p><p>你要說的是：${esc(zhOf(s))}</p>`)}
 L.hint=2;turn(`<p class="j" lang="ja">${ruby(b[0])}</p><p>${esc(b[1])}</p>`);B.append(btn('聽這句',after(()=>{hush();au.defaultPlaybackRate=au.playbackRate=1;speak(b[0])})),btn('就說這句',after(()=>{if(state==='turn')judge(plain(b[0]).replace(/\^/g,''))})));speak(b[0])}
// 這次的清單：[步驟, 中文, 要說的日文]
const wants=()=>{const{steps,log:l}=through(base());return steps.filter(s=>!s.quiet&&s.id!=='bye').map(s=>[s,s.wantZh(m,l),s.best(m,l)])};
const SPK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path class="w1" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>';
const wantRow=([,z,b])=>`<li><button type="button" class="go" data-j="${esc(b[0])}">${SPK}<span><b>${z}</b><span class="j" lang="ja">${ruby(b[0])}</span></span></button><button type="button" class="mk" data-f="${esc(b[0])}" data-z="${esc(b[1])}" aria-label="跟讀這句">${MIC}</button></li>`;
// 店裡看的清單：先只有中文，點了才出現日文並發音。正在說的那一句看了日文，算看過提示
function wantSheet(){sheet('p',`<h2>這次的清單</h2><p class="wtip">想不起來就點一下，會出現日文和發音。</p><ul class="wl shop">${wants().map(([s,z,b])=>{const i=order.indexOf(s),c=i>=0&&i<at?'done':i===at?'cur':'';return`<li class="${c}"><button type="button" class="go" data-s="${s.id}" data-j="${esc(b[0])}">${SPK}<span><b>${z}${c?`<em>${c==='done'?'說過了':'現在'}</em>`:''}</b><span class="j" lang="ja" hidden>${ruby(b[0])}</span></span></button></li>`}).join('')}</ul>`);
 const l=$('veil').querySelectorAll('.wl .go');l.forEach(b=>b.onclick=()=>{l.forEach(x=>x.classList.toggle('now',x===b));b.querySelector('.j').hidden=false;if(state==='turn'&&b.dataset.s===step()?.id)rec(step()).hint=2;au.defaultPlaybackRate=au.playbackRate=1;speak(b.dataset.j)});$('veil').querySelector('.cur')?.scrollIntoView({block:'nearest'})}

/* ── 對話表 ── */
const MIC=$('follow').innerHTML,page=$('page');
const line=(x,st,w)=>`<div class="ln ${st?'st':''}"><button type="button" class="go" lang="ja"${st?` data-w="${esc(w||D.who)}"`:''} data-j="${esc(x[0])}">${ruby(x[0])}<small lang="zh-Hant">${esc(x[1])}${x[2]?`（${esc(x[2])}）`:''}</small></button><button type="button" class="mk" data-f="${esc(x[0])}" data-z="${esc(x[1])}" aria-label="跟讀這句">${MIC}</button></div>`;
const DEMO=()=>({...m,...D.demo}),item=s=>`<li><h3>${s.name}</h3>${line(s.q(DEMO(),D.demoLog),1,s.who?.(DEMO()))}${s.sop.map(x=>line(x)).join('')}${s.vary?`<p class="vary">${ruby(s.vary)}</p>`:''}</li>`;
const wire=()=>{page.scrollTop=0;page.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{page.querySelectorAll('.now').forEach(x=>x.classList.remove('now'));b.classList.add('now');au.defaultPlaybackRate=au.playbackRate=1;speak(b.dataset.j)});
 page.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{au.defaultPlaybackRate=au.playbackRate=1;follow(b.dataset.f,b.dataset.z)})};
const TOP=()=>HOMEPAGE?'<a class="top" href="index.html"><svg viewBox="0 0 12 20" width="10" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>Crystal Learning</a>':'';
// 這次遇到哪位店員就用誰的錄音：先放主要那包，再蓋上那位店員的
const packs={};let castN=0;const getPack=f=>packs[f]||=fetch(f).then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>{delete packs[f];return null});
function castVoice(){const n=++castN,f=D.staff?.[m.staff]?.voice;voices[D.voice]=1;const p=loaded=Promise.all([getPack(D.voice),f&&getPack(f)]).then(([a,b])=>{if(n===castN)Object.assign(pack,a,b)}).then(()=>{if(loaded===p)loaded=null})}
const times=k=>{const s=stats();return s.r?.[k]??(k===D.routes[0].id?s.plays||0:0)};
function lobby(keep){run++;earN++;Follow.rest();armed=0;state='';hush();cap(0);close();typing(0);$('me').hidden=true;log={};
 if(!keep||!m){route=[...D.routes].sort((a,b)=>times(a.id)-times(b.id))[0].id;m=D.mission(times(route),route)}
 castVoice();const R0=D.routes.find(x=>x.id===route),plan=through(base()).steps,all=D.steps.filter(s=>!s.on||s.on.includes(route)),may=all.filter(s=>s.when&&!s.twist&&!s.chat&&!plan.includes(s)),odd=all.filter(s=>s.twist),talks=all.filter(s=>s.chat);
 page.hidden=false;page.innerHTML=`<div>${TOP()}<h1>${D.name}</h1>${D.menu?`<button type="button" id="card"><b>先看菜單，學菜名</b><span>${dishes().length} 樣，可以聽、跟讀，還有聽力練習</span></button>`:''}<div class="routes" role="group" aria-label="這次要做什麼">${D.routes.map(x=>`<button type="button" data-r="${x.id}" aria-pressed="${x.id===route}">${x.name}</button>`).join('')}</div><p class="sub">${R0.intro}</p><section class="want"><h2>這次的清單</h2><p>點一下聽發音，點麥克風跟讀。</p><ul class="wl">${wants().map(wantRow).join('')}</ul></section><p class="sub">進店後按「清單」還能再看，日文要點了才會出現。下面是每一步的其他說法。${Follow.canHear?'店員講完會自動收音，直接開口就好。':''}</p>
<h2>對話順序</h2><ol class="sop">${plan.map(item).join('')}</ol><h2>聽不懂的時候</h2><p class="sub">隨時可以說，不扣分。</p><div class="sop no">${SOS.map(x=>line(x)).join('')}</div>${freeOf(m).length?`<h2>隨時可以問店員的</h2><p class="sub">不管講到哪一步都能問，店員回答完會接著剛才的話。</p><ul class="sop no">${freeOf(m).map(x=>`<li>${line(x[1])}${line(x[2],1)}</li>`).join('')}</ul>`:''}
${may.length?`<h2>看你怎麼回答，可能多問的</h2><ul class="sop no">${may.map(item).join('')}</ul>`:''}<h2>突發狀況</h2><p class="sub">同一件事做第二次開始會遇到，一次最多一種。</p><ul class="sop no">${odd.map(item).join('')}</ul>${talks.length?`<h2>店員可能跟你聊天，或你想問店員</h2><p class="sub">同一件事做第二次開始偶爾會遇到，怎麼回答都可以。</p><ul class="sop no">${talks.map(item).join('')}</ul>`:''}<p class="sub">語音：VOICEVOX:${D.credit}</p>
${D.amb?`<button type="button" class="amb" aria-pressed="${Amb.on()}">店裡的環境聲：${Amb.on()?'開':'關'}</button>`:''}<div class="enter"><button type="button" class="main">${D.go?.(m)||'進去'}</button></div></div>`;wire();page.querySelector('.amb')?.addEventListener('click',e=>{Amb.flip();const b=e.currentTarget,o=Amb.on();b.ariaPressed=o;b.textContent=`店裡的環境聲：${o?'開':'關'}`});page.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{route=b.dataset.r;m=D.mission(times(route),route);lobby(1);page.querySelector(`[data-r="${route}"]`).focus()});page.querySelector('.enter .main').onclick=open;if(D.menu)$('card').onclick=()=>card()}
/* ── 菜單頁：進店前先學菜名。點菜名聽、跟讀、存書籤；聽力練習一輪最多 10 題，答錯的最後再問一次 ── */
const dishes=c=>D.menu.list.filter(([t])=>!c||t===c).flatMap(([,l])=>l),dishMk=x=>({kind:'word',w:bare(x[0]),r:kana(x[0]),m:x[1]}),hearDish=x=>{au.defaultPlaybackRate=au.playbackRate=1;speak(x[0])};
const dishLines=l=>l.map(x=>line([x[0],x[1],x[2]])).join(''),dishWire=l=>{wire();cur={src:'',lines:[]};Rm.title=bare(D.title);page.querySelectorAll('.ln').forEach((d,i)=>{const b=document.createElement('button');b.type='button';d.append(b);bindMark(b,dishMk(l[i]))})};
const backTo=(t,f)=>{const b=page.querySelector('.back');b.lastChild.textContent=t;b.onclick=()=>{hush();f()}},BACK='<button type="button" class="top back"><svg viewBox="0 0 12 20" width="10" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg><span></span></button>';
function card(c=''){hush();const l=dishes(c);page.innerHTML=`<div>${BACK}<h1>菜單</h1><p class="sub">點菜名聽發音，點麥克風跟讀，書籤會變成卡片。</p><div class="routes" role="group" aria-label="看哪一類">${[['','全部'],...D.menu.list.map(([t])=>[t,t])].map(([k,t])=>`<button type="button" data-c="${esc(k)}" aria-pressed="${k===c}">${t}</button>`).join('')}</div>${D.menu.list.filter(([t])=>!c||t===c).map(([t,x])=>`<h2>${t}</h2>${dishLines(x)}`).join('')}<p class="sub note">${D.menu.note}</p><div class="enter"><button type="button" class="main">聽菜名，選中文</button></div></div>`;
 dishWire(l);backTo('回準備頁',()=>lobby(1));page.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{card(b.dataset.c);[...page.querySelectorAll('[data-c]')].find(x=>x.dataset.c===b.dataset.c).focus()});page.querySelector('.enter .main').onclick=()=>quiz(c)}
function quiz(c){const q=mix(dishes(c)).slice(0,10),n=q.length,miss=[];let i=0;
 const ask=()=>{const x=q[i],near=mix(dishes(c)),far=mix(dishes()),opt=mix([x,...[...new Map([...near,...far].filter(y=>y[1]!==x[1]).map(y=>[y[1],y])).values()].slice(0,3)]);
  page.innerHTML=`<div>${BACK}<p class="sub count">${i<n?`第 ${i+1} 題，共 ${n} 題`:'剛才沒聽出來的，再聽一次'}</p><button type="button" class="again">再聽一次</button><div class="opts">${opt.map((o,k)=>`<button type="button" data-k="${k}">${esc(o[1])}</button>`).join('')}</div><div class="ans" aria-live="polite"></div><div class="enter" hidden><button type="button" class="main">${i+1<q.length?'下一題':'看結果'}</button></div></div>`;
  page.scrollTop=0;backTo('回菜單',()=>card(c));page.querySelector('.again').onclick=()=>hearDish(x);hearDish(x);
  page.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const ok=opt[b.dataset.k]===x;page.querySelectorAll('[data-k]').forEach(y=>{y.disabled=true;if(opt[y.dataset.k]===x)y.classList.add('yes')});if(!ok){b.classList.add('no');if(i<n){miss.push(x);q.push(x)}}
   page.querySelector('.ans').innerHTML=`<p>${ok?'答對了':'是這個'}</p><p class="j" lang="ja">${ruby(x[0])}</p><p>${esc(x[1])}　${x[2]}</p>`;if(!ok)hearDish(x);
   const e=page.querySelector('.enter');e.hidden=false;const nx=e.querySelector('.main');nx.onclick=()=>{hush();++i<q.length?ask():done()};nx.focus({preventScroll:true})})};
 const done=()=>{page.innerHTML=`<div>${BACK}<h1>${miss.length?`${n} 題對了 ${n-miss.length} 題`:`${n} 題全對`}</h1><p class="sub">${miss.length?'下面是第一次沒聽出來的，可以再聽、跟讀，或存成書籤。':'可以換一類再練，或直接進店點餐。'}</p>${dishLines(miss)}<div class="enter"><button type="button" class="more">再練一輪</button><button type="button" class="main">回準備頁</button></div></div>`;
  dishWire(miss);backTo('回菜單',()=>card(c));page.querySelector('.more').onclick=()=>quiz(c);page.querySelector('.enter .main').onclick=()=>lobby(1)};ask()}
function open(){hush();Follow.warm();const r=++run;at=0;log={};part=null;quietN=0;order=lineUp(m);pins();enter(D.id,1);setTimeout(()=>{if(r===run)page.hidden=true},still?0:430)}
function start(){const r=run;hud();if(view.call){FX.sfx('chime');HOME=view.counter[0];return setTimeout(()=>{if(r===run)begin()},still?300:1700)}view.on.gate=on.gate=1;FX.sfx('door');v.gate=still?1:0;setTimeout(()=>{if(r!==run)return;HOME=view.counter[0];walk(aim(...view.counter),1900,()=>{if(r!==run)return;on.gate=0;begin()})},still?0:700)}

/* ── 結果 ── */
const good=(s,L)=>!L.bad&&!L.hint;
// view.last(清單, 紀錄, 做完呼叫)：道別後、走出門前還想演的動作，選用
function leave(){if(state!=='end')return;const r=run;let out=0;if(view.call)return setTimeout(()=>{if(r===run)result()},700);const go=()=>{if(r!==run||out)return;out=1;$('me').hidden=true;on.gate=1;FX.sfx('door');walk({...aim(...(view.exit||[[.42,1.5,1.2],[.42,1.4,3]]))},still?0:1500,()=>{if(r===run)result()})};
 if(!view.last||still)return go();panel('',[btn('不等了，直接離開',go)]);view.last(m,log,go)}
function result(){run++;state='';armed=0;hush();cap(0);const done=order.map(s=>[s,rec(s)]),n=done.filter(([s,L])=>good(s,L)).length,bad=done.filter(([s,L])=>!good(s,L));
 try{localStorage.setItem(key(),JSON.stringify({plays:(stats().plays||0)+1,r:{...Object.fromEntries(D.routes.map(x=>[x.id,times(x.id)])),[route]:times(route)+1},ok:n,all:done.length,best:Math.max(stats().best||0,Math.round(n/done.length*100)),at:Date.now()}))}catch{}
 const why=(s,L)=>good(s,L)?'一次就說對':L.off?'跟清單不一樣':L.hint>1?'看了整句':L.bad?`第 ${L.bad+1} 次說對`:'看了中文提示';
 page.hidden=false;page.innerHTML=`<div>${TOP()}<h1>${n===done.length?'全部一次說對':`${done.length} 句裡有 ${n} 句一次說對`}</h1><p class="sub">${bad.length?'把卡住的句子存成書籤，回到 Crystal Learning 會變成卡片。':'下次進店，要做的事、清單和狀況都會不一樣。'}</p>
<ol class="res">${done.map(([s,L])=>{const b=bestOf(s);return`<li class="${good(s,L)?'':'bad'}"><h3>${s.name}<span>${why(s,L)}</span></h3><p class="said">你說：<span lang="ja">${esc(L.said)}</span>${L.off?`（店員聽成${s.heard(L.v)}，清單是${zhOf(s)}）`:''}</p>${line(b)}</li>`}).join('')}</ol>
<div class="enter">${bad.length?'<button type="button" id="keep"></button>':''}<button type="button" class="main">再進一次店</button></div></div>`;wire();
 page.querySelectorAll('.res li').forEach((li,i)=>{const x=mk(bestOf(done[i][0])),b=document.createElement('button');b.type='button';li.querySelector('.ln').append(b);cur={src:'',lines:[]};bindMark(b,x)});
 const k=$('keep');if(k){const l=[...new Map(bad.map(([s])=>{const x=mk(bestOf(s));return[x.w,x]})).values()],left=()=>l.filter(x=>!marked(x.w)&&!owned(x.w)),p=()=>{const c=left().length;k.textContent=c?`存 ${c} 句卡住的`:'卡住的都存好了';k.disabled=!c};p();k.onclick=()=>{Rm.title=bare(D.title);left().forEach(toggleMark);p();page.querySelectorAll('.res li').forEach((li,i)=>paintMark(li.querySelector('.ln').lastChild,mk(bestOf(done[i][0])).w))}}
 page.querySelector('.enter .main').onclick=()=>lobby()}
const mk=b=>({kind:'line',w:bare(b[0]),r:kana(b[0]),m:b[1]});

/* ── 接上共用的引擎 ── */
function boot(){D=SIMS.find(d=>d.id===location.hash.slice(1))||SIMS[0];document.title=`${D.name}｜日文模擬對話`;
 SIMS.forEach(d=>ROOMS.push({sim:1,id:d.id,title:d.name,key:'sim_tmp',voice:d.voice,fresh:()=>({got:[],bag:[],done:{},notes:{},seen:{},words:{},hints:0,t:0}),
  build(){view=d.scene(m);const o={...view.on};return{on:o,v:{...o},show(){view.show(v)},idle:view.idle,snow:view.snow,places:view.places,NEAR:{},HOME:view.enter[0],TIPS:[],act:Object.fromEntries(view.places.map(([k])=>[k,()=>reach(k)])),move:{},slots:()=>[],start,look:[aim(...view.enter).yaw,aim(...view.enter).yaw],allVoice:()=>[]}}}));
 $('home').hidden=!HOMEPAGE;$('rooms').onclick=()=>lobby(1);$('help').onclick=hint;$('book').onclick=wantSheet;
 size();tick();lobby();setInterval(()=>{Amb.tick();listenNow()},120);
 // 重聽、跟讀、看清單、切出去：先停止收音，回來再自動開
 ['hear','follow','book'].forEach(i=>$(i).addEventListener('click',rest,{capture:true}));document.addEventListener('visibilitychange',()=>{if(document.hidden)rest()})}
// 錄音用：[台詞, 誰說的]，每一種清單都跑過
function lines(d){const o=new Map(),keep=[D,m];D=d;const a=(x,w)=>x&&x[0]&&x[0].split('^').forEach(t=>o.set(t.trim(),w));
 [LOST[0],LOST[1],OFF,MUTE,AGAIN,SLOW,EASY,EH].forEach(x=>a(x,'staff'));SOS.forEach(x=>a(x,'me'));a(d.mumble,'me');d.menu?.list.forEach(([,l])=>l.forEach(x=>a(x,'me')));d.extra?.().forEach(x=>a([x],'staff'));Object.values(d.pal||{}).forEach(x=>Array.isArray(x[0])?x.forEach(y=>a(y,'pal')):a(x,'pal'));d.free?.forEach(x=>{a(x[1],'me');a(x[2],'staff')});
 for(let i=0;i<12000;i++){const c=d.mission(i%4,d.routes[i%d.routes.length].id),{steps,log:l}=through(c);steps.forEach(s=>{const w=s.who?'pal':'staff';a(s.q(c,l),w);a(s.easy(c,l),w);a(s.ok(l[s.id].v,c,l),w);a(s.best(c,l),'me')})}
 // 對話表的句子、追問的話、清單以外的回答
 const c={...d.mission(0,d.routes[0].id),...d.demo},l=d.demoLog;d.steps.forEach(s=>{const w=s.who?'pal':'staff';a(s.q(c,l),w);a(s.easy(c,l),w);s.sop.forEach(x=>a(x,'me'));for(const t of d.probe){const x=s.read(norm(t),null,l,c);a(x?.ask,w);if(x&&'v'in x)a(s.ok(x.v,c,l),w)}});[D,m]=keep;return[...o]}
return{boot,lines,amb:Amb,through:(c)=>through(c),peek:()=>({state,at,m,log,order:order.map(s=>s.id),goal}),say:t=>judge(t),hearAs:(id,t,mm,l={})=>{const k=[order,part,log,m];order=D.steps;part=null;log=l;m=mm||m;const r=hearAs(D.steps.find(s=>s.id===id),t);[order,part,log,m]=k;return r},set:x=>{m={...m,...x};route=m.route},reach}})();
window.Sim=Sim;
