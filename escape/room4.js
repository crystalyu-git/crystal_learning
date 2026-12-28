// 第四間：便利商店。照朋友的紙條買東西、結帳、看收據、印地圖，撐傘去拉麵店
{
const SETS=[[[500,'半'],[400,'百'],[450,'二']],[[600,'半'],[380,'百'],[450,'二']],[[700,'半'],[500,'百'],[400,'二']]],TICKET=[[446,255,818],[257,607,397],[235,163,451]];
const fresh=()=>{const no=mix([1,2,3,4,5,6,7,8,9]).slice(0,3);return{oni:rnd(4),dr:rnd(4),bs:rnd(3),bo:mix([0,1,2]),hot:rnd(2),hs:1+rnd(3),bag2:rnd(2),ex:rnd(3),rc:mix([0,1,2,3]),kk:rnd(3),kn:rnd(3),ko:mix([0,1,2]),no,cl:rnd(2),cp:1+rnd(3),day:2+rnd(4),nw:rnd(3),tm:rnd(3),sh:mix([0,1,2]),
 got:[0,0,0],bag:[],done:{},notes:{},seen:{},words:{},hints:0,t:0}};
ROOMS.push({id:'4',title:'コンビニ',key:'escape_4',voice:'voice/escape-4.json',fresh,build(){
const{gd,out,cat,ten,TIME,drawCk}=konbiniScene();

// ───────── 狀態 ─────────
const on={door:0},v={...on};
const show=()=>{gd[0].position.x=-.7-.52*v.door;gd[1].position.x=-.13+.52*v.door;out.intensity=.7+.8*v.door};
const places=[['reji','店員',[1.95,1.4,.42]],['oni','御飯糰',[.42,1.3,-1.8]],['bento','便當',[1.7,1.3,-1.8]],['drink','飲料櫃',[-1.35,1.25,-1.55]],['kuji','抽獎箱',[1.45,1.15,1.08]],['oden','關東煮',[1.48,1.12,-.2]],['clock','時鐘',[2.33,2.0,.5]],['copy','影印機',[-1.95,1.2,-1.1]],['spk','店裡的廣播',[-2.2,2.02,-1.1]],['news','報紙',[-2.1,.85,.02]],['poster','海報',[-2.36,1.75,.1]],['mag','雜誌',[-1.26,.62,1.85]],['win','窗戶',[-1.26,1.6,2.25]],['cat','貓',[.72,.38,2.62]],['door','自動門',[.42,1.4,2.25]],['ice','冰淇淋',[1.66,.8,1.85]]];
const HOME=[-.05,1.5,.3];
const NEAR={reji:[[.75,1.45,.42],[2.0,1.32,.42]],oni:[[.35,1.4,-.65],[.42,1.1,-2.1]],bento:[[1.3,1.4,-.75],[1.7,1.1,-2.1]],drink:[[-1.1,1.4,-.35],[-1.38,1.2,-2]],kuji:[[.8,1.5,1.0],[1.55,1.18,1.08]],oden:[[.85,1.5,-.35],[1.55,1.05,-.2]],clock:[[1.05,1.65,.5],[2.4,1.95,.5]],copy:[[-.8,1.45,-.85],[-2.1,.98,-1.1]],spk:[[-1.2,1.6,-.9],[-2.35,2.0,-1.1]],news:[[-1.2,1.3,.05],[-2.25,.8,.02]],poster:[[-1.15,1.6,.1],[-2.4,1.66,.1]],mag:[[-1.15,1.25,.9],[-1.26,.6,2.0]],win:[[-1.1,1.55,.95],[-1.2,1.55,2.4]],cat:[[.5,1.15,1.15],[.72,.35,2.75]],door:[[.4,1.5,.7],[.42,1.25,2.4]],ice:[[1.0,1.55,1.3],[1.64,.72,1.95]]};

// ───────── 台詞 ─────────
const ONI='おにぎり',DRK='飲《の》み物《もの》',BEN='お弁当《べんとう》',BUY='買《か》ったもの',KUJI='くじ',KASA='傘《かさ》',MAP='地図《ちず》';
const YN=['','一《いち》','二《に》','三《さん》','四《よん》','五《ご》','六《ろく》','七《なな》','八《はち》','九《きゅう》'],MAI=['','一枚《いちまい》','二枚《にまい》','三枚《さんまい》'],ZEN=['','一膳《いちぜん》','二膳《にぜん》','三膳《さんぜん》'];
const yen=n=>{const a=[n/100|0,(n%100)/10|0],K='〇一二三四五六七八九',Y=['','ひゃく','にひゃく','さんびゃく','よんひゃく','ごひゃく','ろっぴゃく','ななひゃく','はっぴゃく','きゅうひゃく'],U=['','','に','さん','よん','ご','ろく','なな','はち','きゅう'];return`${a[0]>1?K[a[0]]:''}百${a[1]?(a[1]>1?K[a[1]]:'')+'十':''}円《${Y[a[0]]}${a[1]?U[a[1]]+'じゅう':''}えん》`};
const ON=['鮭《さけ》','梅《うめ》','昆布《こんぶ》','牛肉《ぎゅうにく》'],ONZ=['鮭魚','梅子','昆布','牛肉'],OC=['おにぎりは、魚《さかな》が入《はい》っているのがいいです。','おにぎりは、[すっぱい|酸的]のがいいです。','おにぎりは、肉《にく》も魚《さかな》も入《はい》っていなくて、[すっぱくない|不酸]のがいいです。','おにぎりは、肉《にく》が入《はい》っているのがいいです。'],OCZ=['御飯糰要有魚的。','御飯糰要酸的。','御飯糰要沒有肉、沒有魚，也不酸的。','御飯糰要有肉的。'];
const DR=['温《あたた》かいお茶《ちゃ》','温《あたた》かいココア','冷《つめ》たいお茶《ちゃ》','冷《つめ》たい牛乳《ぎゅうにゅう》'],DRZ=['熱茶','熱可可','冰茶','冰牛奶'],DC=['飲《の》み物《もの》は、[温《あたた》かくて|溫熱]、甘《あま》くないのを買《か》ってください。','飲《の》み物《もの》は、[温《あたた》かくて|溫熱]、甘《あま》いのを買《か》ってください。','飲《の》み物《もの》は、[冷《つめ》たくて|冰涼]、牛乳《ぎゅうにゅう》じゃないのを買《か》ってください。','飲《の》み物《もの》は、[冷《つめ》たくて|冰涼]、白《しろ》いのを買《か》ってください。'],DCZ=['飲料要熱的、不甜的。','飲料要熱的、甜的。','飲料要冰的、不是牛奶的。','飲料要冰的、白色的。'];
const BN=['のり弁当《べんとう》','[からあげ|炸雞]弁当《べんとう》','[ハンバーグ|漢堡排]弁当《べんとう》'],TG={半:'[半額《はんがく》|半價]',百:'[百円引《ひゃくえんび》き|便宜一百圓]',二:'[二割引《にわりび》き|打八折]'},real=([p,t])=>t==='半'?p/2:t==='百'?p-100:p*.8;
const BC='お弁当《べんとう》は、一番《いちばん》[安《やす》い|便宜]のをお願《ねが》いします。';
const HOT=['お弁当《べんとう》は、[温《あたた》めて|加熱（温める）]もらわなくてもいいです。','お弁当《べんとう》は、店《みせ》で[温《あたた》めて|加熱（温める）]もらってください。'],HS=()=>`[お箸《はし》|筷子]は、${ZEN[G.hs]}、もらってください。`,BG=['[袋《ふくろ》|袋子]は、持《も》っていますから、いりません。','[袋《ふくろ》|袋子]も、一枚《いちまい》買《か》ってください。'];
const MEMO=()=>`買《か》ってきてほしいものが、三《みっ》つあります。^${OC[G.oni]}^${DC[G.dr]}^${BC}`,MEMOZ=()=>`有三樣東西想請你買。${OCZ[G.oni]}${DCZ[G.dr]}便當請買最便宜的。`;
const MEMO2=()=>`${HOT[G.hot]}^${HS()}^${BG[G.bag2]}`,MEMO2Z=()=>`${G.hot?'便當請店裡幫忙加熱。':'便當不用請人加熱。'}筷子請拿 ${G.hs} 雙。${G.bag2?'袋子也買一個。':'我有帶袋子，不需要。'}`;
const best=()=>{const s=SETS[G.bs];return s.reduce((a,x,i)=>real(x)<real(s[a])?i:a,0)};
const EX=[['アイスクリーム',200,'冰淇淋'],['食《しょく》パン',160,'吐司'],['雑誌《ざっし》',390,'雜誌']],total=()=>270+real(SETS[G.bs][best()])+EX[G.ex][1];
const TOT=()=>`全部《ぜんぶ》で、^${yen(total())}です。`;
const KR=['同《おな》じ数字《すうじ》が二《ふた》つある人《ひと》です。','最後《さいご》の数字《すうじ》が、七《なな》の人《ひと》です。','数字《すうじ》を全部《ぜんぶ》[足《た》す|加起來]と、十《じゅう》になる人《ひと》です。'],KRZ=['有兩個一樣的數字','最後一個數字是七','數字全部加起來是十'],KL=['エー賞《しょう》は、','ビー賞《しょう》は、','シー賞《しょう》は、'],num=()=>TICKET[G.kk][G.kn];
const KT=()=>KL.map((l,i)=>`${l}^${KR[G.ko[i]]}`).join('^'),KTZ=()=>KL.map((_,i)=>`${'ABC'[i]} 獎是${KRZ[G.ko[i]]}的人。`).join('');
const CLR=['[白黒《しろくろ》|黑白]','[カラー|彩色]'],ANN=()=>`お客《きゃく》様《さま》にお知《し》らせします。お友《とも》だちから、[地図《ちず》|地圖]が[届《とど》いて|送到（届く）]います。^コピー機《き》で、この番号《ばんごう》を押《お》してください。^${YN[G.no[0]]}、^${YN[G.no[1]]}、^${YN[G.no[2]]}。^地図《ちず》は、^${CLR[G.cl]}で、^${MAI[G.cp]}、[印刷《いんさつ》|列印]してください。`,ANNZ=()=>`通知各位客人。您的朋友傳了一張地圖過來。請在影印機按這個號碼：${G.no.join('、')}。地圖請用${['黑白','彩色'][G.cl]}印 ${G.cp} 張。`;
const DY=['日曜日《にちようび》','月曜日《げつようび》','火曜日《かようび》','水曜日《すいようび》','木曜日《もくようび》','金曜日《きんようび》','土曜日《どようび》'],DZ='日一二三四五六';
const NEWS=()=>`今夜《こんや》は、朝《あさ》まで[大雪《おおゆき》|大雪]になるでしょう。^`+[`昨日《きのう》は、^${DY[(G.day+6)%7]}でした。`,`明日《あした》は、^${DY[(G.day+1)%7]}です。`,`[あさって|後天]は、^${DY[(G.day+2)%7]}です。`][G.nw],NEWSZ=()=>`今晚到早上應該會下大雪。${[`昨天是星期${DZ[(G.day+6)%7]}。`,`明天是星期${DZ[(G.day+1)%7]}。`,`後天是星期${DZ[(G.day+2)%7]}。`][G.nw]}`;
const SN=['雪《ゆき》ラーメン','月《つき》ラーメン','花《はな》ラーメン'],SZ=['雪拉麵','月拉麵','花拉麵'],CLOSE=['八時《はちじ》','九時《くじ》','十時《じゅうじ》','十一時《じゅういちじ》'],CZ=[8,9,10,11];
// sh[0] 有開、sh[1] 今天公休、sh[2] 已經打烊
const shop=i=>{const k=G.sh.indexOf(i);return[[(G.day+3)%7,3],[G.day,3],[(G.day+5)%7,G.tm]][k]};
const MAG=()=>[0,1,2].map(i=>{const[d,c]=shop(i);return`${SN[i]}は、^${DY[d]}が[休《やす》み|公休]で、^夜《よる》${CLOSE[c]}まで[開《あ》いて|營業（開く）]います。`}).join('^'),MAGZ=()=>[0,1,2].map(i=>{const[d,c]=shop(i);return`${SZ[i]}星期${DZ[d]}公休，開到晚上 ${CZ[c]} 點。`}).join('');
const WEL='いらっしゃいませ。お待《ま》ちしていました。お友《とも》だちから、メモを[預《あず》かって|代為保管（預かる）]います。',WELZ='歡迎光臨，我一直在等你。你的朋友留了一張紙條在我這裡。';
const slots=()=>[['#d8503d','傘',G.got[0]],['#3a76c4','図',G.got[1]],['#3f9160','店',G.got[2]]];
const start=()=>{on.door=0;drawCk();hud();say('コンビニに着《つ》きました。レジに、店員《てんいん》さんが一人《ひとり》います。','到便利商店了。收銀台有一位店員。')};
const need=()=>G.done.memo&&!G.done.pay;
const shelf=(k,item,q,z,opts,ok,no,noz,cls='')=>{sheet('p',`<p style="font-size:18px;padding-right:44px">${q}</p><div class="pick" ${cls}>${opts.join('')}</div>`,[],q,z);each('.pick button',i=>{close();if(!need())return say('まず、店員《てんいん》さんと話《はな》してみましょう。','先跟店員說說話吧。');if(i!==ok())return say(no,noz);G.done[k]=1;take(item);say('これです！かごに入《い》れました。','就是這個！放進籃子了。')})};
const memoAgain=()=>{const t=MEMO(),z=MEMOZ();return sheet('',`<p style="font-size:14px;line-height:1.6">友《とも》だちのメモ</p><p style="font-size:18px">${t}</p>`,[],t,z)};
const act={
 reji(){if(!G.done.memo){G.done.memo=1;note('memo','朋友的紙條（要買的東西）',MEMO(),MEMOZ());hud();const t=WEL+'^'+MEMO();return sheet('',`<p style="font-size:16px">${WEL}</p><hr><p style="font-size:18px">${MEMO()}</p>`,[],t,WELZ+MEMOZ())}
  if(G.done.wrong)return say('ありがとうございました。外《そと》は寒《さむ》いですから、気《き》をつけてください。','謝謝光臨。外面很冷，請小心。','店員');if(G.done.pay)return receipt();
  if(!has(ONI)||!has(DRK)||!has(BEN))return memoAgain();
  const t='レジに来《き》たら、こう言《い》ってください。^'+MEMO2(),z='到收銀台之後，請這樣說。'+MEMO2Z();note('memo2','朋友的紙條（結帳時）',MEMO2(),MEMO2Z());sheet('',`<p style="font-size:14px;line-height:1.6">メモの[裏《うら》|背面]</p><p style="font-size:18px">${t}</p>`,[['レジへ',()=>talk(0)]],t,z)},
 oni(){if(G.done.oni)return say('おにぎりは、もうかごに入《い》れました。','御飯糰已經放進籃子了。');shelf('oni',ONI,'おにぎりが、四《よっ》つあります。どれを買《か》いますか。','有四種御飯糰，要買哪一個？',ON.map((x,i)=>`<button style="--b:${['#d9703f','#c23a45','#2f6f4a','#7a4a2a'][i]}">${x}</button>`),()=>G.oni,'それは、違《ちが》うようです。メモを、もう一度《いちど》読《よ》みましょう。','好像不是那個，再讀一次紙條吧。')},
 drink(){if(G.done.drink)return say('飲《の》み物《もの》は、もうかごに入《い》れました。','飲料已經放進籃子了。');shelf('drink',DRK,'左《ひだり》は温《あたた》かい飲《の》み物《もの》、右《みぎ》は冷《つめ》たい飲《の》み物《もの》です。どれを買《か》いますか。','左邊是熱飲，右邊是冷飲。要買哪一個？',DR.map((x,i)=>`<button style="--b:${i<2?'#c8452f':'#3a76c4'}">${x}</button>`),()=>G.dr,'それは、違《ちが》うようです。メモを、もう一度《いちど》読《よ》みましょう。','好像不是那個，再讀一次紙條吧。')},
 bento(){if(G.done.bento)return say('お弁当《べんとう》は、もうかごに入《い》れました。','便當已經放進籃子了。');const s=SETS[G.bs],o=G.bo;
  shelf('bento',BEN,'[半額《はんがく》|半價]は、値段《ねだん》が半分《はんぶん》になります。[二割引《にわりび》き|打八折]は、二十《にじゅっ》パーセント安《やす》くなります。どれが一番《いちばん》安《やす》いですか。','半價是價錢變成一半。二割引是便宜百分之二十。哪一個最便宜？',o.map((j,i)=>`<button style="--b:#5b4a86;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;padding:6px 14px"><span>${BN[i]}<br>${s[j][0]}円</span><span style="background:#ffe58a;color:#a3261a;border-radius:10px;padding:0 10px">${TG[s[j][1]].replace(/\[(.+?)\|.+?\]/,'$1')}</span></button>`),()=>o.indexOf(best()),'それは、一番《いちばん》安《やす》くないようです。もう一度《いちど》、計算《けいさん》してみましょう。','那個好像不是最便宜的，再算一次吧。','style="grid-template-columns:1fr"')},
 kuji(){if(G.got[0])return say('くじは、もう引《ひ》きました。','已經抽過獎了。');if(!has(KUJI))return say('冬《ふゆ》のくじです。買《か》い物《もの》をした人《ひと》だけ、引《ひ》くことができます。','冬天的抽獎。只有買東西的人才能抽。');
  const t=KT(),z=KTZ(),q='あなたのくじは、何賞《なにしょう》ですか。';note('kuji','抽獎的說明',t.replace(/エー/,'A').replace(/ビー/,'B').replace(/シー/,'C').replace(/\^(?=[ABC])/g,'<br>'),z);
  sheet('p',`<div class="lcd" style="margin-right:46px">${num()}</div><p style="font-size:17px;margin-top:10px;padding-right:0">${KL.map((l,i)=>`${'ABC'[i]}賞《しょう》は、${KR[G.ko[i]]}`).join('<br>')}</p><hr><p style="font-size:17px">${q}</p><div class="pick" style="grid-template-columns:repeat(3,1fr)">${['A','B','C'].map(x=>`<button style="padding:0">${x}賞《しょう》</button>`).join('')}</div>`,[],t+'^'+q,z+'你的籤是幾獎？');
  each('.pick button',i=>{close();if(G.ko[i]!==G.kk)return say('その賞《しょう》では、違《ちが》うようです。くじの数字《すうじ》を、よく見《み》てください。','好像不是那個獎，仔細看看籤上的數字。');G.got[0]=1;drop(KUJI);take(KASA);say('おめでとうございます！大《おお》きい傘《かさ》をもらいました。','恭喜！得到一把大傘。')})},
 spk(){const t=ANN(),z=ANNZ();G.done.ann=1;sheet('p',`<h2>[店内放送《てんないほうそう》|店內廣播]</h2><p id="sub0" style="font-size:15px;line-height:1.7;color:#665a80">先用聽的，聽不清楚再看字幕。</p><p id="sub" hidden style="font-size:18px">${t}</p>`,[['顯示字幕',e=>{$('sub').hidden=false;$('sub0').hidden=true;e.target.hidden=true;note('ann','店裡的廣播',t,z)}]],t,z)},
 copy(){if(G.got[1])return say('地図《ちず》は、もう印刷《いんさつ》しました。','地圖已經印好了。');if(!G.done.ann)return say('コピー機《き》です。番号《ばんごう》を入《い》れると、地図《ちず》や写真《しゃしん》を印刷《いんさつ》できます。','這是影印機。輸入號碼就能印地圖和照片。');keypad(3,'影印機：三位數的號碼',s=>{if(s!==G.no.join(''))return say('番号《ばんごう》が違《ちが》います。店《みせ》の放送《ほうそう》を、もう一度《いちど》聞《き》いてください。','號碼不對，再聽一次店裡的廣播。');setup()})},
 news(){const t=NEWS(),z=NEWSZ();G.done.news=1;note('news','報紙',t,z);sheet('no',`<h2>新聞《しんぶん》</h2><p style="font-size:19px">${t}</p>`,[],t,z)},
 clock(){G.done.clock=1;say('時計《とけい》です。今《いま》は、夜《よる》ですね。何時《なんじ》何分《なんぷん》でしょうか。','是時鐘。現在是晚上，幾點幾分呢？')},
 mag(){const t=MAG(),z=MAGZ(),q='今《いま》、開《あ》いているお店《みせ》は、どれですか。';note('mag','拉麵雜誌',t.replace(/\^(?=[月花])(?!月曜)/g,'<br>'),z);const ask=!G.got[2];
  sheet('p',`<h2>[ラーメンの雑誌《ざっし》|拉麵雜誌]</h2><p style="font-size:17px">${[0,1,2].map(i=>MAG().split('^').slice(i*3,i*3+3).join('')).join('<br>')}</p>${ask?`<hr><p style="font-size:17px">${q}</p><div class="pick" style="grid-template-columns:repeat(3,1fr)">${SN.map(x=>`<button style="padding:0;font-size:15px">${x.replace('ラーメン','')}</button>`).join('')}</div>${G.done.news&&G.done.clock?'':'<p style="font-size:13px;line-height:1.6;color:#665a80;margin-top:8px">要先知道今天星期幾、現在幾點：看看報紙和時鐘。</p>'}`:''}`,[],t+(ask?'^'+q:''),z+(ask?'現在有開的店是哪一家？':''));
  if(ask)each('.pick button',i=>{const k=G.sh.indexOf(i);close();if(k===1)return FX.wrong(),say('そのお店《みせ》は、今日《きょう》は休《やす》みです。','那家店今天公休。');if(k===2)return FX.wrong(),say('そのお店《みせ》は、もう閉《し》まっています。','那家店已經打烊了。');G.got[2]=1;note('shop','有開的拉麵店',SN[i]);say('はい！そのお店《みせ》は、まだ開《あ》いています。友《とも》だちは、そこで待《ま》っています。','對！那家店還開著，朋友就在那裡等你。')})},
 oden(){say('おでんのいいにおいがします。大根《だいこん》と卵《たまご》が、おいしそうです。','關東煮好香，蘿蔔和蛋看起來好好吃。')},
 poster(){say('お正月《しょうがつ》の料理《りょうり》のポスターです。もうすぐ、新《あたら》しい年《とし》ですね。','是新年料理的海報，新的一年快到了呢。')},
 win(){say('窓《まど》の外《そと》は、真《ま》っ白《しろ》です。向《む》こうに、ラーメン屋《や》の赤《あか》い看板《かんばん》が見《み》えます。','窗外一片白，對面看得到拉麵店的紅色招牌。')},
 cat(){say('ドアの外《そと》に、ミケがいます。赤《あか》いマフラーをして、あなたを待《ま》っています。','ミケ在門外，圍著紅圍巾在等你。')},
 ice(){say('アイスクリームです。寒《さむ》い日《ひ》でも、食《た》べたくなりますね。','是冰淇淋。就算天氣冷也會想吃呢。')},
 door(){if(G.done.lock)return cardLock(leave);if(!has(KASA))return say('外《そと》は大雪《おおゆき》です。傘《かさ》がないと、出《で》かけられません。','外面下大雪，沒有傘沒辦法出門。');if(!has(MAP))return say('道《みち》がわかりません。地図《ちず》を印刷《いんさつ》しましょう。','不知道路怎麼走，去印地圖吧。');if(!G.got[2])return say('どのラーメン屋《や》へ行《い》きますか。雑誌《ざっし》で調《しら》べてみましょう。','要去哪一家拉麵店呢？用雜誌查查看。');cardLock(leave)}
};
// 結帳：店員問三句，照紙條回答
function talk(i){const Q=[['お弁当《べんとう》は、温《あたた》めますか。','便當要加熱嗎？',['はい、お願《ねが》いします。','いいえ、そのままでいいです。'],G.hot?0:1],['お箸《はし》は、いくつ必要《ひつよう》ですか。','筷子需要幾雙？',ZEN.slice(1).map(x=>x+'ください。'),G.hs-1],['袋《ふくろ》は、必要《ひつよう》ですか。','需要袋子嗎？',['はい、一枚《いちまい》お願《ねが》いします。','いいえ、大丈夫《だいじょうぶ》です。'],G.bag2?0:1]];
 if(i===3)return pay();const[q,z,o,ok]=Q[i];sheet('p',`<h2>店員《てんいん》さん</h2><p style="font-size:20px">${q}</p><div class="pick" style="grid-template-columns:1fr">${o.map(x=>`<button>${x}</button>`).join('')}</div>`,[['看紙條',()=>{const p=veil.querySelector('.tip');p.hidden=false;p.innerHTML=ruby(MEMO2())},1]],q,z);
 each('.pick button',j=>{if(j!==ok){close();return say('メモと違《ちが》います。もう一度《いちど》、レジで話《はな》してください。','跟紙條上寫的不一樣，再到收銀台說一次。')}FX.sfx('ok');talk(i+1)})}
function pay(){const t=TOT();let n=0;sheet('p',`<h2>店員《てんいん》さん</h2><p id="sub0" style="font-size:15px;line-height:1.7;color:#665a80">聽店員說多少錢，付剛好的金額。</p><p id="sub" hidden style="font-size:20px">${t}</p><div class="lcd" id="sum">0 円</div><div class="pick" style="grid-template-columns:repeat(4,1fr)">${[500,100,50,10].map(x=>`<button style="padding:0;--b:${x===500?'#a87a1c':x===10?'#9a5a34':'#66707e'}">${x}円</button>`).join('')}</div>`,[['払《はら》う',()=>{if(n!==total())return FX.wrong(),veil.querySelector('.tip').hidden=false,veil.querySelector('.tip').textContent=n<total()?'錢不夠。再聽一次金額。':'付太多了。按「拿回來」重付。';close();G.done.pay=1;[ONI,DRK,BEN].forEach(drop);take(BUY);receipt()}],['拿回來',()=>{n=0;$('sum').textContent='0 円'},1],['顯示字幕',e=>{$('sub').hidden=false;$('sub0').hidden=true;e.target.hidden=true},1]],t,`全部是 ${total()} 圓。`);each('.pick button',i=>{n=Math.min(9990,n+[500,100,50,10][i]);$('sum').textContent=n+' 円'})}
function receipt(){const q='[レシート|收據]に、買《か》っていないものが、一《ひと》つあります。どれですか。',l=[[`おにぎり（${ON[G.oni]}）`,150],[DR[G.dr],120],[BN[G.bo.indexOf(best())],real(SETS[G.bs][best()])],[EX[G.ex][0],EX[G.ex][1]]];
 sheet('no',`<p style="font-size:17px;padding-right:20px">${q}</p><div class="pick" style="grid-template-columns:1fr;gap:6px">${G.rc.map(i=>`<button style="--b:#fff;color:#2c2548;display:flex;justify-content:space-between;align-items:center;padding:0 14px;min-height:50px;box-shadow:inset 0 0 0 1px #0002"><span>${l[i][0]}</span><span>${l[i][1]}円</span></button>`).join('')}</div>`,[],q,'收據上有一樣你沒買的東西，是哪一個？');
 each('.pick button',i=>{close();if(G.rc[i]!==3)return say('それは、買《か》ったものです。違《ちが》うものを探《さが》しましょう。もう一度《いちど》、レジへ行《い》ってください。','那是你買的東西。找找別的，再去一次收銀台。');G.done.wrong=1;take(KUJI);say('失礼《しつれい》しました！お金《かね》をお返《かえ》しします。それから、くじを一枚《いちまい》どうぞ。','真抱歉！錢退還給您。另外，送您一張抽獎券。','店員')})}
function setup(){const q='何色《なにいろ》で、何枚《なんまい》印刷《いんさつ》しますか。';let c=-1,n=0;sheet('p',`<h2>コピー機《き》</h2><p style="font-size:18px">${q}</p><div class="pick" id="clr"><button style="--b:#4a4658">白黒《しろくろ》</button><button style="--b:linear-gradient(100deg,#c8452f,#a87a1c,#2f7a52,#3a62b4)">カラー</button></div><div class="pick" id="num" style="grid-template-columns:repeat(3,1fr)">${MAI.slice(1).map(x=>`<button style="padding:0">${x}</button>`).join('')}</div>`,[['印刷《いんさつ》する',()=>{if(c<0||!n)return;close();if(c!==G.cl||n!==G.cp)return say('放送《ほうそう》と違《ちが》うようです。色《いろ》と数《かず》を、もう一度《いちど》聞《き》いてください。','好像跟廣播說的不一樣。再聽一次顏色和張數。');G.got[1]=1;take(MAP);say('地図《ちず》が出《で》てきました！ラーメン屋《や》までの道《みち》がわかります。','地圖印出來了！可以知道去拉麵店的路。')}]],q,'要用什麼顏色、印幾張？');
 const sel=(id,k)=>veil.querySelectorAll(id+' button').forEach((b,i)=>b.style.outline=i===k?'4px solid #2c2548':'');each('#clr button',i=>{c=i;sel('#clr',i)});each('#num button',i=>{n=i+1;sel('#num',i)})}
function leave(){G.done.door=1;on.door=1;hud();say('自動《じどう》ドアが開《あ》きました。ミケと一緒《いっしょ》に、雪《ゆき》の道《みち》を歩《ある》きます。ラーメン屋《や》で、友《とも》だちが待《ま》っています。','自動門開了。你和ミケ一起走在雪地裡，朋友在拉麵店等你。','旁白');
 walk(aim([.42,1.5,1.0],[.42,1.35,2.4]),500,()=>setTimeout(()=>walk(aim([.42,1.5,2.4],[.15,1.45,5]),1700),still?0:600));setTimeout(()=>finish('5'),still?100:4400)}
const TIPS=[
 ['reji',()=>!G.done.memo,()=>'まず、レジの店員《てんいん》さんと話《はな》してください。',()=>'先跟收銀台的店員說話。'],
 ['oni',()=>G.done.memo&&!G.done.oni,()=>'おにぎりの中《なか》には、何《なに》が入《はい》っていますか。メモと比《くら》べてください。',()=>`御飯糰買${ONZ[G.oni]}的。`],
 ['drink',()=>G.done.memo&&!G.done.drink,()=>'飲《の》み物《もの》は、温《あたた》かいのと冷《つめ》たいのがあります。',()=>`飲料買${DRZ[G.dr]}。`],
 ['bento',()=>G.done.memo&&!G.done.bento,()=>'安《やす》くなった後《あと》の値段《ねだん》を比《くら》べてください。',()=>`最便宜的是${['海苔','炸雞','漢堡排'][G.bo.indexOf(best())]}便當，打折後 ${real(SETS[G.bs][best()])} 圓。`],
 ['pay',()=>G.done.oni&&G.done.drink&&G.done.bento&&!G.done.pay,()=>'三《みっ》つ買《か》ったら、レジへ行《い》きましょう。メモの裏《うら》も読《よ》んでください。',()=>`去收銀台：便當${G.hot?'要':'不用'}加熱，筷子 ${G.hs} 雙，袋子${G.bag2?'要':'不用'}。總共 ${total()} 圓。`],
 ['rec',()=>G.done.pay&&!G.done.wrong,()=>'レシートをよく見《み》てください。買《か》ったものは、三《みっ》つだけです。',()=>`沒買的是${EX[G.ex][2]}。再點一次店員就能看收據。`],
 ['kuji',()=>has(KUJI),()=>'レジの横《よこ》の箱《はこ》で、くじを引《ひ》きましょう。',()=>`籤的號碼是 ${num()}，${KRZ[G.kk]}，所以是 ${'ABC'[G.ko.indexOf(G.kk)]} 獎。`],
 ['copy',()=>!G.got[1],()=>'店《みせ》の放送《ほうそう》を聞《き》いてから、コピー機《き》を使《つか》います。',()=>`影印機號碼 ${G.no.join('')}，${['黑白','彩色'][G.cl]}，${G.cp} 張。`],
 ['mag',()=>!G.got[2],()=>'新聞《しんぶん》で曜日《ようび》を、時計《とけい》で時間《じかん》を調《しら》べて、雑誌《ざっし》を読《よ》みます。',()=>`今天星期${DZ[G.day]}，晚上 ${TIME[G.tm][0]} 點 ${TIME[G.tm][1]} 分，有開的是${SZ[G.sh[0]]}。`],
 ['door',()=>G.got.every(Boolean),()=>'準備《じゅんび》ができました。自動《じどう》ドアへ行《い》きましょう。',()=>'都準備好了，去自動門。']];
// 數字鎖
function keypad(len,tip,ok){let s='';veil.hidden=false;veil.innerHTML=`<div class="lock"><output id="out">${'_'.repeat(len)}</output><div class="keys">${[1,2,3,4,5,6,7,8,9,'',0].map(k=>k===''?'<span></span>':`<button>${k}</button>`).join('')}</div><p style="margin:12px 0 0;font-size:14px">${tip}</p></div>`;
 each('.keys button',(i,b)=>{if(s.length>=len)return;s+=b.textContent;$('out').textContent=s.padEnd(len,'_');if(s.length===len)setTimeout(()=>{close();ok(s)},400)})}
const allVoice=()=>{const o=[],R=n=>[...Array(n).keys()],keep=G;G=fresh();o.push(...OC,...DC,BC,...HOT,...BG,...KR,...KL,WEL,'買《か》ってきてほしいものが、三《みっ》つあります。','レジに来《き》たら、こう言《い》ってください。');R(3).forEach(i=>{G.hs=i+1;o.push(HS(),ZEN[i+1]+'ください。');G.bs=i;R(3).forEach(e=>{G.ex=e;o.push(TOT())})});
 R(9).forEach(i=>{G.no=[i+1,i+1,i+1];G.cl=i%2;G.cp=1+i%3;o.push(ANN())});R(7).forEach(d=>R(3).forEach(k=>{G.day=d;G.nw=G.tm=k;o.push(NEWS(),MAG())}));G=keep;return o};
// 音效、動作、旁白（fx.js）
const sfx={reji:'metal',oni:'paper',bento:'paper',drink:'metal',kuji:'wood',oden:'bubble',clock:'wood',copy:'switch',spk:'ring',news:'paper',poster:'paper',mag:'paper',win:'soft',cat:'purr',door:'metal',ice:'metal'},
 move={reji:'none',oni:'none',bento:'none',drink:'none',clock:'none',poster:'none',win:'none',mag:'none',cat:'hop',door:'none',spk:'shake',copy:'shake',kuji:'hop'};
const intro={drink:['飲《の》み物《もの》の棚《たな》です。いろいろありますね。','飲料的架子，種類好多。',()=>!G.done.drink],bento:['お弁当《べんとう》に、安《やす》くなるシールが貼《は》ってあります。','便當上貼著打折的貼紙。',()=>!G.done.bento],spk:['店《みせ》の中《なか》で、放送《ほうそう》が流《なが》れています。','店裡正在播放廣播。'],mag:['ラーメンの雑誌《ざっし》があります。この近《ちか》くのお店《みせ》が三《みっ》つ出《で》ています。','有一本拉麵雜誌，介紹了附近的三家店。'],news:['今日《きょう》の新聞《しんぶん》です。天気《てんき》のことが書《か》いてあります。','今天的報紙，寫著天氣。'],kuji:['くじの箱《はこ》です。いい物《もの》が当《あ》たるかもしれません。','抽獎箱，說不定會抽中好東西。',()=>has(KUJI)]};
const views=[['reji','店員《てんいん》さんが、こちらを見《み》て、笑《わら》っています。','店員看著這邊微笑。',()=>!G.done.memo],['cat','あれ、ドアの外《そと》に猫《ねこ》がいます。ミケでしょうか。','咦，門外有一隻貓。是ミケ嗎？'],['copy','大《おお》きいコピー機《き》があります。何《なに》か印刷《いんさつ》できそうです。','有一台大影印機，好像可以印東西。',()=>!G.got[1]],['oni','おにぎりとお弁当《べんとう》が並《なら》んでいます。お腹《なか》が空《す》きますね。','排著御飯糰和便當，肚子餓了呢。',()=>!G.done.oni],['drink','冷蔵庫《れいぞうこ》の中《なか》に、温《あたた》かい飲《の》み物《もの》もあります。','冰櫃裡也有熱飲。',()=>!G.done.drink],['win','外《そと》は、もう真《ま》っ暗《くら》です。雪《ゆき》がきれいですね。','外面已經全黑了，雪好美。'],['ice','こんな日《ひ》に、アイスクリームを買《か》う人《ひと》がいるのでしょうか。','這種日子會有人買冰淇淋嗎？']];
const idle=t=>{ten.position.y=Math.sin(t*1.6)*.008;ten.rotation.z=Math.sin(t*.8)*.012;cat.rotation.z=Math.sin(t*1.1)*.03};
return{sfx,move,intro,views,idle,snow:[-.4,1.4,5,2.6,2.62],places,HOME,NEAR,TIPS,act,on,v,show,start,slots,allVoice,look:[-1.2,-.55]}}});
}
