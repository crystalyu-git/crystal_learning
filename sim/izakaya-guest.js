// 模擬對話：居酒屋，你是客人。只有劇本和場景，流程在 sim/engine.js，格式說明見 sim/konbini-guest.js
const IZ={};
{
const DR={nama:['生《なま》ビール','生啤酒',/生(?!活|姜|物|もの)|なま(?!え)|びーる/],high:['ハイボール','威士忌蘇打',/はいぼーる/],lemon:['レモンサワー','檸檬沙瓦',/れもん|檸檬|さわー/],oolong:['ウーロン茶《ちゃ》','烏龍茶',/うーろん|烏龍|お茶|おちゃ/],sake:['日本酒《にほんしゅ》','日本酒',/日本酒|にほんしゅ|お酒|熱燗|冷酒/]};
const FOOD={eda:['枝豆《えだまめ》','毛豆',/枝豆|えだまめ/],kara:['からあげ','炸雞塊',/からあげ|唐揚|空揚|から揚/],dashi:['だし巻《ま》き卵《たまご》','高湯煎蛋捲',/だし巻|だしまき|出汁|出し巻|(卵|玉子|たまご)(焼|やき)/],pote:['ポテトサラダ','馬鈴薯沙拉',/ぽてと|ぽてさら/]};
const YAKI={momo:['もも','雞腿肉串',/もも|桃|腿/],negi:['ねぎま','蔥肉串',/ねぎ|葱/],tsuku:['つくね','雞肉丸串',/つくね/],kawa:['鶏皮《とりかわ》','雞皮串',/皮|かわ|川/]};
const SHIME={cha:['お茶漬《ちゃづ》け','茶泡飯',/茶漬|ちゃづけ|ちゃずけ/],oni:['焼《や》きおにぎり','烤飯糰',/おにぎり|お?握り/],ice:['アイス','冰淇淋',/あいす/]};
const REC={buri:['ぶりの刺身《さしみ》','鰤魚生魚片','nama'],kaki:['かきフライ','炸牡蠣','kai'],motsu:['もつ鍋《なべ》','牛雜鍋','karai']};
const DIS={kai:['貝《かい》','貝類',/貝|牡蠣|かい(が|は|です|も)|かき(が|は|です)/],nama:['生《なま》もの','生食',/生もの|生物|なまもの|刺身|さしみ|生魚/],karai:['辛《から》いもの','辣的東西',/辛い|からい|辛口/]};
const ALL={...SHIME,...FOOD,...YAKI,...DR};
const N=['','一《ひと》つ','二《ふた》つ','三《みっ》つ','四《よっ》つ'],HON=['','一本《いっぽん》','二本《にほん》','三本《さんぼん》','四本《よんほん》'],Z=['','一','兩','三','四'],zn=c=>Z[c]||` ${c} `;
const PP={1:['一人《ひとり》','一個人','一名様《いちめいさま》'],2:['二人《ふたり》','兩個人','二名様《にめいさま》'],3:['三人《さんにん》','三個人','三名様《さんめいさま》'],4:['四人《よにん》','四個人','四名様《よんめいさま》']};
const NAME={rin:['リン','林'],chin:['チン','陳'],ou:['オウ','王']},TM={6:['六時《ろくじ》','6 點'],7:['七時《しちじ》','7 點'],8:['八時《はちじ》','8 點']};
const PAY={card:['カード','信用卡'],cash:['現金《げんきん》','現金'],qr:['ペイペイ',' PayPay ']};
const YES=['はい、^かしこまりました。','好的，知道了。'],sorry='申《もう》し訳《わけ》ありません。',sorryZ='非常抱歉，';
const NUMW='ひとつ|ふたつ|みっつ|よっつ|つ|個|こ|本|ほん|ぼん|ぽん|杯|人分|人前|人数分|全員|みんな|とりあえず|\\d+|[一二三四五]';
const W=(t,x='')=>new RegExp([...Object.values(t).map(a=>a[2].source),NUMW,x].filter(Boolean).join('|'),'g');
// 「二本」常被寫成「日本」
const cnt=n=>{n=n.replace(/日本(?!酒)/g,'二本').replace(/日本酒/g,'');return/いっぽん/.test(n)?1:/にほん(?!しゅ)/.test(n)?2:/さんぼん/.test(n)?3:/よんほん/.test(n)?4:count(n)};
const ppl=n=>{const d=n.match(/(\d+)(人|名)/);return d?+d[1]:/一人|ひとり|一名|いちめい/.test(n)?1:/二人|ふたり|二名|にめい/.test(n)?2:/三人|さんにん|三名|さんめい/.test(n)?3:/四人|よにん|四名|よんめい/.test(n)?4:count(n)};
const buy=(t,n,p,o={})=>{const k=Object.keys(t).find(k=>t[k][2].test(n))||p?.k,c=/人数分|全員|みんな/.test(n)&&o.all||cnt(n)||p?.c||o.one;
 if(k&&k===o.out)return{ask:['すみません。^それは、売《う》り切《き》れなんです。','不好意思，那個賣完了。']};
 return k?c?{v:{k,c}}:{ask:o.hon?['何本《なんぼん》ですか。','要幾串呢？']:['おいくつですか。','要幾個呢？'],part:{k}}:null};
const said=(v,h)=>v?[`はい、^${ALL[v.k][0]}を、^${(h?HON:N)[v.c]?(h?HON:N)[v.c]+'ですね。':'かしこまりました。'}`,`好的，${ALL[v.k][1]}${zn(v.c)}${h?'串':v.k in DR?'杯':'份'}。`]:YES;
const zh=v=>`${ALL[v.k][1]} ${v.c} ${v.k in DR?'杯':v.k in YAKI?'串':'份'}`,give=v=>[`${ALL[v.k][0]}を${(v.k in YAKI?HON:N)[v.c]}ください。`,`請給我${zh(v)}。`];
const NO=/大丈夫|だいじょうぶ|結構|けっこう|いいです|いらない|いりません|いいえ|いえ|やめ|まだ|以上|異常|いじょう|それだけ|ありません/,WHAT=['はい、^何《なに》になさいますか。','好的，您要什麼呢？'];
const foodOf=log=>'v'in(log.soldout||{})&&log.soldout.v!==undefined?log.soldout.v:log.food?.v,oops=log=>['kara','pote','eda'].find(k=>k!==log.food?.v?.k&&k!==foodOf(log)?.k);
const G2=['walk','resv'];
SIMS.push({id:'izakaya-guest',title:'居酒屋《いざかや》',name:'居酒屋・客人',who:'店員',voice:'voice/sim-izakaya-guest.json',cast:{staff:8,me:2},credit:'四国めたん、春日部つむぎ',
routes:[{id:'walk',name:'臨時進去',intro:'下班和朋友經過一家居酒屋，沒有訂位。問有沒有位子，點酒、點菜，最後結帳。'},{id:'resv',name:'有訂位',intro:'你先訂了位。報名字進去，決定要不要飲料喝到飽，點酒點菜，最後結帳。'},{id:'solo',name:'一個人坐吧台',intro:'今天一個人來。說清楚不能吃的東西，請店員推薦，再點幾串串燒。'}],
demo:{n:2,name:'rin',time:7,twist:'',drink:{k:'nama',c:2},food:{k:'eda',c:1},yaki:{k:'momo',c:2},rec:'buri',dis:'kai',take:true,seat:'table',split:'one',pay:'card',more:null,last:null,nomi:true,temp:'cold',taste:'shio',ryo:false},
demoLog:{drink:{v:{k:'nama',c:2}},food:{v:{k:'eda',c:1}},yaki:{v:{k:'momo',c:2}},split:{v:'sep'},pay:{v:'card'}},
probe:['はい','いいえ','二人','五人','生ビール','生ビール五つ','ハイボール二つ','日本酒一つ','枝豆','枝豆三つ','もも','もも三本','つくね五本','お茶漬け一つ','カウンター','テーブル','リンです','山田です','予約しました','待てません','どのくらいですか','これは何ですか','まだです','あります','エビが苦手です','塩','タレ','おまかせで','お願いします','別々','一緒','カード','現金','ペイペイ','違います','同じものをください','ありがとう'],
mission(plays,route='walk'){const half=()=>Math.random()<.5,twist=plays&&rnd(5)?pickOf({walk:['full','soldout','mishear','late','wrong','nosplit','cashonly'],resv:['wrongnum','soldout','mishear','wrong','nosplit','cashonly'],solo:['late','wrong','cashonly']}[route]):'';
 const solo=route==='solo',n=solo?1:2+rnd(3),dis=pickOf(['kai','nama','karai','none']);
 return{route,twist,n,skip:plays&&half()?pickOf({walk:['otoshi','more'],resv:['ryo','nomi'],solo:['otoshi','last']}[route]):'',
  name:pickOf(Object.keys(NAME)),time:6+rnd(3),seat:n>2||half()?'table':'counter',nomi:half(),
  drink:{k:pickOf(solo?['nama','high','oolong','sake','sake']:['nama','nama','high','lemon','oolong']),c:n},temp:half()?'cold':'hot',
  dis,rec:pickOf(Object.keys(REC).filter(k=>REC[k][2]!==dis)),take:Math.random()<.65,
  food:{k:pickOf(Object.keys(FOOD)),c:1+rnd(2)},yaki:{k:pickOf(Object.keys(YAKI)),c:2+rnd(3)},taste:half()?'shio':'tare',
  more:half()?{k:pickOf(['nama','high','lemon','oolong']),c:1+rnd(2)}:null,last:half()?{k:pickOf(Object.keys(SHIME)),c:1}:null,
  split:twist==='nosplit'||half()?'sep':'one',pay:pickOf(twist==='cashonly'?['card','qr']:['card','cash','qr']),ryo:half()}},
steps:[
{id:'num',on:['walk','solo'],name:'說有幾個人',open:m=>m.n===1?'你一個人來。':`你們一共 ${m.n} 個人，沒有訂位。`,
 q:()=>['いらっしゃいませ！^何名様《なんめいさま》ですか。','歡迎光臨！請問幾位？'],easy:()=>['何人《なんにん》ですか。','幾個人呢？'],
 want:m=>m.n,wantZh:m=>`${m.n} 個人`,heard:v=>`${v} 個人`,best:m=>[`${PP[m.n][0]}です。`,`${PP[m.n][1]}。`],
 sop:[['二人《ふたり》です。','兩個人。','最常用'],['三人《さんにん》です。','三個人。',''],['一人《ひとり》なんですが、大丈夫《だいじょうぶ》ですか。','我一個人，可以嗎？','怕店裡不收一個人時']],vary:'四個人是四人《よにん》，不是よんにん。',
 read:n=>{const v=ppl(n);return v?{v}:/予約/.test(n)?{ask:['ご予約《よやく》は、なくても、^大丈夫《だいじょうぶ》ですよ。^何名様《なんめいさま》ですか。','沒有訂位也沒關係。請問幾位？']}:null},
 ok:(v,m)=>m.twist==='full'?['','']:m.route==='solo'?['はい、^カウンター席《せき》へ、どうぞ。','好的，請坐吧台。']:[PP[v]?`はい、^${PP[v][2]}ですね。`:YES[0],PP[v]?`好的，${zn(v)}位。`:YES[1]],own:/何名|人です/,words:/\d+(人|名)?|[一二三四五](人|名)?|ひとり|ふたり|さんにん|よにん|予約|して|いま|なんですが|入れますか|空いて/g},
{id:'full',on:['walk'],twist:1,name:'客滿，要等',q:()=>[`${sorry}^今《いま》、満席《まんせき》で、^三十分《さんじゅっぷん》ほど、お待《ま》ちいただけますか。`,`${sorryZ}現在客滿，可以等大約三十分鐘嗎？`],easy:()=>['今《いま》、いっぱいです。^三十分《さんじゅっぷん》、待《ま》てますか。','現在滿了。可以等三十分鐘嗎？'],
 want:()=>undefined,wantZh:()=>'說你要等，或說不能等',heard:()=>'',best:()=>['はい、待《ま》ちます。','好，我們等。'],
 sop:[['はい、待《ま》ちます。','好，我們等。','願意等'],['どのくらい待《ま》ちますか。','要等多久？','確認時間'],['じゃあ、また来《き》ます。','那我們下次再來。','不等了，店員可能會幫你想辦法']],
 read:(n,p)=>/どのくらい|どれくらい|どれぐらい|何分/.test(n)?{ask:['三十分《さんじゅっぷん》ぐらいです。','大約三十分鐘。']}:p?.c&&/はい|ええ|お願い|大丈夫|いい|かうんたー/.test(n)&&!/いいえ/.test(n)?{v:'counter'}:p?.c?/いいえ|また|待ち/.test(n)?{v:'wait'}:null:/また|待てません|待てない|いいえ|やめ/.test(n)?{ask:['カウンター席《せき》なら、^すぐ、ご案内《あんない》できます。^いかがですか。','吧台的話馬上有位子，要不要？'],part:{c:1}}:/待ち|待って|まちます|はい|大丈夫|わかりました|分かりました|お願い/.test(n)?{v:'wait'}:null,
 ok:v=>v==='wait'?['ありがとうございます。^こちらで、お待《ま》ちください。','謝謝。請在這邊稍等。']:['ありがとうございます。^カウンター席《せき》へ、どうぞ。','謝謝。請坐吧台。'],own:/$^/,words:/待ちます|まちます|待って|待て|また来ます|来ます|どのくらい|どれくらい|何分|三十分|30分|かうんたー|わかりました|分かりました|います|いい/g},
{id:'seat',on:['walk'],when:(m,log)=>log.full?.v!=='counter',name:'選座位',q:(m,log)=>[`${log?.full?'お待《ま》たせしました。^':''}カウンター席《せき》と、^テーブル席《せき》、^どちらがよろしいですか。`,`${log?.full?'讓您久等了。':''}吧台和桌位，要哪一種？`],easy:()=>['カウンターですか。^テーブルですか。','吧台嗎？桌位嗎？'],
 want:m=>m.seat,wantZh:m=>m.seat==='table'?'坐桌位':'坐吧台',heard:v=>v==='table'?'桌位':'吧台',best:m=>[`${m.seat==='table'?'テーブル':'カウンター'}席《せき》でお願《ねが》いします。`,`麻煩${m.seat==='table'?'桌位':'吧台'}。`],
 sop:[['テーブル席《せき》でお願《ねが》いします。','麻煩桌位。',''],['カウンターでお願《ねが》いします。','麻煩吧台。',''],['どちらでもいいです。','都可以。','沒有特別想坐哪裡']],
 read:(n,p,l,m)=>{const a=/てーぶる/.test(n),b=/かうんたー/.test(n);return a!==b?{v:a?'table':'counter'}:/どちらでも|どっちでも|どこでも/.test(n)?{v:m?.seat||'table'}:/はい|お願い|どちら|どっち/.test(n)?{ask:['カウンターですか。^テーブルですか。','吧台嗎？桌位嗎？']}:null},
 ok:()=>['はい、^こちらへ、どうぞ。','好的，這邊請。'],own:/てーぶる|かうんたー/,words:/てーぶる|かうんたー|席|せき|ほう|方|どちらでも|どっちでも|どこでも|いい/g},
{id:'name',on:['resv'],name:'報訂位的名字',open:m=>`你用「${NAME[m.name][1]}（${NAME[m.name][0]}）」訂了 ${TM[m.time][1]}，${m.n} 個人。`,q:()=>['いらっしゃいませ！^ご予約《よやく》の、お客様《きゃくさま》ですか。','歡迎光臨！請問有訂位嗎？'],easy:()=>['予約《よやく》の、^お名前《なまえ》は、何《なん》ですか。','訂位的名字是什麼？'],
 want:m=>m.name,wantZh:m=>`用「${NAME[m.name][1]}（${NAME[m.name][0]}）」訂了 ${TM[m.time][1]}`,heard:v=>v==='other'?'別的名字':`名字是${NAME[v][1]}`,best:m=>[`はい、${TM[m.time][0]}に予約《よやく》した${NAME[m.name][0]}です。`,`對，我是訂了 ${TM[m.time][1]}的${NAME[m.name][1]}。`],
 sop:[['はい、七時《しちじ》に予約《よやく》したリンです。','對，我是訂了 7 點的林。','時間和名字一次說完'],['予約《よやく》したチンです。','我是有訂位的陳。','簡短版'],['オウで予約《よやく》しています。','用王的名字訂了位。','']],vary:'時間換成你訂的：六時《ろくじ》、七時《しちじ》、八時《はちじ》。',
 read(n){const v=/りん|林|凛|鈴|輪/.test(n)?'rin':/ちん|陳|珍/.test(n)?'chin':/王|^(はい)?おう|おう(です|で|と)/.test(n)?'ou':'';if(v)return{v};if(/予約|はい|ええ|[六七八678]時/.test(n)&&!/(です|申します)$/.test(n.replace(/時です$/,'')))return{ask:['ありがとうございます。^お名前《なまえ》を、お願《ねが》いします。','謝謝。請問大名？']};return/^.{1,14}(です|申します|もうします)$/.test(n)&&!/天気|好き|いい/.test(n)?{v:'other'}:null},
 ok:v=>[v==='other'?'お待《ま》ちしておりました。':`${NAME[v][0]}様《さま》ですね。^お待《ま》ちしておりました。`,v==='other'?'恭候多時了。':`${NAME[v][1]}先生／小姐，恭候多時了。`],own:/予約した/,words:/予約|よやく|りん|ちん|おう|[林陳王凛鈴珍]|[六七八\d]+時|ろくじ|しちじ|はちじ|した|して|います|申します|もうします|名前/g},
{id:'chk',on:['resv'],quiet:1,when:m=>m.twist!=='wrongnum',name:'店員確認訂位',q:m=>[`${TM[m.time][0]}から、^${PP[m.n][2]}ですね。`,`${TM[m.time][1]}開始，${zn(m.n)}位，對嗎？`],easy:m=>[`${PP[m.n][0]}ですか。`,`${PP[m.n][1]}嗎？`],
 want:()=>undefined,wantZh:()=>'跟店員說沒錯',heard:()=>'',best:()=>['はい、そうです。','對，沒錯。'],
 sop:[['はい、そうです。','對，沒錯。','內容對的時候'],['はい、お願《ねが》いします。','對，麻煩你了。','']],
 read:n=>/違|ちが|いいえ|いえ/.test(n)?{ask:['失礼《しつれい》しました。^何名様《なんめいさま》ですか。','不好意思，請問幾位？']}:/はい|ええ|そう|お願い|大丈夫/.test(n)||ppl(n)?{v:1}:null,ok:()=>['はい、^お席《せき》へ、ご案内《あんない》します。','好的，帶您入座。'],own:/$^/,words:/そうです|そう|間違い|\d+(人|名)?|[一二三四五](人|名)?|ふたり|[六七八]時/g},
{id:'wrongnum',on:['resv'],twist:1,name:'訂位人數不對',q:m=>[`${TM[m.time][0]}から、^${PP[m.n===2?3:2][2]}ですね。`,`${TM[m.time][1]}開始，${zn(m.n===2?3:2)}位，對嗎？`],easy:()=>['何人《なんにん》ですか。','幾個人呢？'],
 want:m=>m.n,wantZh:m=>`${m.n} 個人，跟店員說人數不對`,heard:v=>`${v} 個人`,best:m=>[`いいえ、${PP[m.n][0]}です。`,`不是，是${PP[m.n][1]}。`],
 sop:[['いいえ、二人《ふたり》です。','不是，是兩個人。','直接說對的人數'],['すみません、三人《さんにん》で予約《よやく》したんですが。','不好意思，我訂的是三個人。','客氣一點']],
 read:(n,p,l,m)=>{const v=ppl(n);return v?{v}:/違|ちが|いいえ|いえ/.test(n)?{ask:['失礼《しつれい》しました。^何名様《なんめいさま》ですか。','不好意思，請問幾位？']}:/はい|そう|お願い/.test(n)?{v:m?.n===2?3:2}:null},
 ok:v=>[PP[v]?`失礼《しつれい》しました。^${PP[v][2]}ですね。^お席《せき》へ、ご案内《あんない》します。`:YES[0],PP[v]?`不好意思，${zn(v)}位。帶您入座。`:YES[1]],own:/$^/,words:/違います|ちがいます|違う|そうです|\d+(人|名)?|[一二三四五](人|名)?|ふたり|さんにん|よにん|予約|した|んですが/g},
{id:'nomi',on:['resv'],name:'要不要飲料喝到飽',q:()=>['飲《の》み放題《ほうだい》は、^お付《つ》けしますか。','要加飲料喝到飽嗎？'],easy:()=>['飲《の》み放題《ほうだい》、^いりますか。','要喝到飽嗎？'],
 want:m=>m.nomi,wantZh:m=>m.nomi?'要飲料喝到飽':'不要喝到飽',heard:v=>v?'要喝到飽':'不要喝到飽',best:m=>m.nomi?['はい、お願《ねが》いします。','好，麻煩你。']:['いいえ、結構《けっこう》です。','不用了。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','要加'],['いいえ、結構《けっこう》です。','不用了。','單點就好'],['いくらですか。','多少錢？','先問價錢']],
 read:n=>/いくら|値段|何円/.test(n)?{ask:['お一人様《ひとりさま》、^千五百円《せんごひゃくえん》で、^二時間《にじかん》です。','一個人 1500 圓，兩小時。']}:yesNo(n,/付けて|つけて|放題で/,/$^/),
 ok:v=>v?['はい、^二時間《にじかん》、飲《の》み放題《ほうだい》ですね。','好的，喝到飽兩小時。']:YES,own:/飲み放題/,words:/飲み放題|のみほうだい|放題|いくら|値段|付けて|つけて/g},
{id:'drink',name:'先點飲料',q:()=>['お飲《の》み物《もの》は、^何《なに》になさいますか。','飲料要什麼呢？'],easy:()=>['何《なに》を、飲《の》みますか。','要喝什麼呢？'],
 want:m=>m.drink,wantZh:m=>`點${zh(m.drink)}`,heard:zh,best:m=>m.drink.k==='nama'&&m.n>1?[`とりあえず、生《なま》ビールを${N[m.drink.c]}ください。`,`先來${zn(m.drink.c)}杯生啤酒。`]:give(m.drink),
 sop:[['とりあえず、生《なま》ビールを二《ふた》つください。','先來兩杯生啤酒。','とりあえず是「總之先來」'],['ウーロン茶《ちゃ》を一《ひと》つください。','請給我一杯烏龍茶。','不喝酒'],['ハイボールをお願《ねが》いします。','麻煩給我威士忌蘇打。','店員會問幾杯']],vary:'還有レモンサワー、日本酒《にほんしゅ》。杯數說一《ひと》つ、二《ふた》つ、三《みっ》つ、四《よっ》つ。',
 read:(n,p,l,m)=>buy(DR,n,p,{one:m?.n===1?1:0,all:m?.n})||(/まだ|待って/.test(n)?{ask:['はい、^ごゆっくり、どうぞ。^お決《き》まりですか。','好的，請慢慢看。決定好了嗎？']}:/はい|お願い|おすすめ/.test(n)?{ask:['生《なま》ビールが、人気《にんき》ですよ。^いかがですか。','生啤酒很受歡迎，要不要？'],weak:1}:null),
 ok:v=>said(v),own:/びーる|はいぼーる|さわー|うーろん|日本酒/,words:W(DR,'とりあえず|まずは|まず|冷たい|じょっき|ぐらす')},
{id:'temp',when:(m,log)=>log.drink?.v?.k==='sake',name:'日本酒要冰的還是熱的',q:()=>['冷《つめ》たいのと、^温《あたた》かいの、^どちらにしますか。','要冰的還是熱的？'],easy:()=>['冷酒《れいしゅ》ですか。^熱燗《あつかん》ですか。','冰的清酒嗎？熱清酒嗎？'],
 want:m=>m.temp,wantZh:m=>m.temp==='cold'?'日本酒要冰的':'日本酒要熱的',heard:v=>v==='cold'?'冰的':'熱的',best:m=>m.temp==='cold'?['冷《つめ》たいのをお願《ねが》いします。','麻煩給我冰的。']:['熱燗《あつかん》でお願《ねが》いします。','麻煩給我熱的。'],
 sop:[['冷《つめ》たいのをお願《ねが》いします。','麻煩給我冰的。',''],['熱燗《あつかん》でお願《ねが》いします。','麻煩給我熱的。','熱燗是熱過的日本酒']],
 read:n=>{const a=/冷|つめた|れいしゅ/.test(n),b=/熱|あつかん|温|暖|あたたか/.test(n);return a!==b?{v:a?'cold':'hot'}:/はい|お願い|どちら|どっち/.test(n)?{ask:['冷酒《れいしゅ》ですか。^熱燗《あつかん》ですか。','冰的清酒嗎？熱清酒嗎？']}:null},
 ok:()=>YES,own:/熱燗/,words:/冷たい|つめたい|冷酒|冷|れいしゅ|熱燗|あつかん|温かい|暖かい|あたたかい|熱い|ほう|方/g},
{id:'otoshi',on:['walk','solo'],quiet:1,name:'送來沒點的小菜（お通し）',q:()=>['お待《ま》たせしました。^こちら、^お通《とお》しです。','久等了。這是開胃小菜。'],easy:()=>['小《ちい》さい料理《りょうり》です。^どうぞ。','是一道小菜，請用。'],
 want:()=>undefined,wantZh:()=>'道謝，或問這是什麼',heard:()=>'',best:()=>['ありがとうございます。','謝謝。'],
 sop:[['ありがとうございます。','謝謝。','お通し是座位費附的小菜，多半要錢'],['これは何《なん》ですか。','這是什麼？','不知道就問']],
 read:n=>/何|なに|なん|頼んで|たのんで|注文して|いくら/.test(n)?{ask:['お通《とお》しは、^お席代《せきだい》の代《か》わりに、お出《だ》しする、^小《ちい》さいお料理《りょうり》です。','お通し是代替座位費，端給客人的小菜。']}:/ありがと|有難|どうも|はい|わかりました|分かりました|いただきます|おいしそう|美味しそう|なるほど|大丈夫/.test(n)?{v:1}:null,
 ok:()=>['ごゆっくり、どうぞ。','請慢用。'],own:/お通し/,words:/ありがとうございます|ありがとう|どうも|いただきます|美味しそう|おいしそう|なるほど|わかりました|分かりました|これ|お通し|何|なん|頼んで|注文して|いくら|ございます/g},
{id:'dis',on:['solo'],name:'說不能吃的東西',q:()=>['苦手《にがて》なものは、^ありますか。','有不敢吃的東西嗎？'],easy:()=>['食《た》べられないものは、^ありますか。','有不能吃的東西嗎？'],
 want:m=>m.dis,wantZh:m=>m.dis==='none'?'沒有不能吃的':`不能吃${DIS[m.dis][1]}`,heard:v=>v==='none'?'沒有不能吃的':v==='other'?'不能吃別的東西':`不能吃${DIS[v][1]}`,best:m=>m.dis==='none'?['いいえ、特《とく》にありません。','沒有，都可以。']:[`${DIS[m.dis][0]}が、ちょっと苦手《にがて》です。`,`我不太能吃${DIS[m.dis][1]}。`],
 sop:[['貝《かい》が、ちょっと苦手《にがて》です。','我不太能吃貝類。','委婉的說法'],['生《なま》ものは食《た》べられません。','我不能吃生食。','說得更清楚'],['いいえ、特《とく》にありません。','沒有，都可以。','什麼都能吃']],vary:'也可以說辛《から》いもの。過敏說「〜アレルギーです」。',
 read:n=>{const k=Object.keys(DIS).find(k=>DIS[k][2].test(n));return k?{v:k}:/苦手|にがて|だめ|駄目|食べられ|あれるぎー/.test(n)&&!/ありません|ないです/.test(n)?{v:'other'}:/ありません|ない|特に|とくに|大丈夫|いいえ|何でも|なんでも/.test(n)?{v:'none'}:/はい|あります/.test(n)?{ask:['何《なに》が、だめですか。','什麼不能吃呢？']}:null},
 ok:v=>DIS[v]?[`はい、^${DIS[v][0]}ですね。^気《き》をつけます。`,`好的，${DIS[v][1]}，我會注意。`]:v==='other'?['はい、^気《き》をつけます。','好的，我會注意。']:YES,own:/苦手|あれるぎー/,words:/貝類?|牡蠣|かい|生もの|生物|なまもの|生魚|刺身|辛いもの|辛い|からい|苦手|にがて|だめ|駄目|食べられません|食べられない|食べられます|食べ|あれるぎー|ちょっと|特に|とくに|ありません|あります|何でも|なんでも|もの|物/g},
{id:'osusume',on:['solo'],name:'請店員推薦',open:()=>'問店員今天推薦什麼。',q:()=>['お料理《りょうり》は、^お決《き》まりですか。','菜決定好了嗎？'],easy:()=>['何《なに》を、食《た》べますか。','要吃什麼呢？'],
 want:()=>undefined,wantZh:()=>'問店員推薦什麼',heard:()=>'',best:()=>['今日《きょう》のおすすめは何《なん》ですか。','今天推薦什麼？'],
 sop:[['今日《きょう》のおすすめは何《なん》ですか。','今天推薦什麼？','最常用'],['何《なに》が人気《にんき》ですか。','什麼最受歡迎？','']],
 read:n=>/おすすめ|お勧め|お薦め|推し|人気|にんき|おいしい|美味しい/.test(n)?{v:1}:/まだ|待って|いいえ/.test(n)?{ask:['はい、^何《なに》か、お手伝《てつだ》いしましょうか。','好的，需要幫您介紹嗎？']}:/^はい|お願い/.test(n)?{ask:WHAT,weak:1}:null,
 ok:(v,m)=>[`今日《きょう》は、^${REC[m.rec][0]}が、おすすめです。`,`今天推薦${REC[m.rec][1]}。`],own:/おすすめ/,words:/おすすめ|お勧め|お薦め|人気|にんき|今日|きょう|本日|何|なん|なに|料理|おいしい|美味しい|一番|いちばん|あります/g},
{id:'take',on:['solo'],name:'要不要點推薦的菜',q:()=>['いかがですか。','您覺得如何？'],easy:m=>[`${REC[m.rec][0]}、^食《た》べますか。`,`要吃${REC[m.rec][1]}嗎？`],
 want:m=>m.take,wantZh:m=>m.take?'點店員推薦的':'不點店員推薦的',heard:v=>v?'要點推薦的':'不點推薦的',best:m=>m.take?['じゃあ、それをください。','那請給我那個。']:['今日《きょう》は、やめておきます。','今天先不要。'],
 sop:[['じゃあ、それをください。','那請給我那個。','要點'],['いいですね。それにします。','不錯耶，就點那個。','〜にします 是「決定要〜」'],['今日《きょう》は、やめておきます。','今天先不要。','不點，比いりません委婉']],
 read:n=>/いいですね|それに|にします|食べます|もらいます|食べてみ/.test(n)?{v:true}:yesNo(n,/それ|一つ|ひとつ/,/やめ|また今度|今度/),ok:v=>v?['ありがとうございます。','謝謝。']:YES,own:/$^/,words:/それ|これ|いいですね|いい|します|食べます|食べてみます|もらいます|やめておきます|やめて|おきます|今日|きょう|また今度|今度|刺身|ふらい|鍋|ぶり|もつ|かき|一つ|ひとつ|1つ/g},
{id:'food',on:G2,name:'點菜',q:()=>['お料理《りょうり》は、^お決《き》まりですか。','菜決定好了嗎？'],easy:()=>['何《なに》を、食《た》べますか。','要吃什麼呢？'],
 want:m=>m.food,wantZh:m=>`點${zh(m.food)}`,heard:zh,best:m=>give(m.food),
 sop:[['枝豆《えだまめ》を一《ひと》つください。','請給我一份毛豆。','一盤也說一つ'],['からあげをお願《ねが》いします。','麻煩給我炸雞塊。','店員會問幾份'],['すみません、まだです。','不好意思，還沒。','還在看菜單']],vary:'菜單上有枝豆《えだまめ》、からあげ、だし巻《ま》き卵《たまご》、ポテトサラダ。',
 read:(n,p)=>/まだ|待って/.test(n)?{ask:['はい、^ごゆっくり、どうぞ。^お決《き》まりですか。','好的，請慢慢看。決定好了嗎？']}:buy(FOOD,n,p)||(/はい|お願い|おすすめ/.test(n)?{ask:['はい、^何《なに》になさいますか。','好的，您要什麼呢？'],weak:1}:null),
 ok:(v,m)=>/soldout|mishear/.test(m.twist)&&v?['','']:said(v),own:/枝豆|からあげ|唐揚げ|だし巻き|ぽてとさらだ/,words:W(FOOD,'さらだ|き卵|き玉子|きたまご|げ|たまご|卵|玉子|決まり|料理')},
{id:'soldout',on:G2,twist:1,when:(m,log)=>m.twist==='soldout'&&log.food?.v,name:'你點的菜賣完了',q:(m,log)=>[`${sorry}^${FOOD[log.food.v.k][0]}は、^売《う》り切《き》れなんです。`,`${sorryZ}${FOOD[log.food.v.k][1]}賣完了。`],easy:()=>['ほかのものは、^いかがですか。','要不要換別的？'],
 want:()=>undefined,wantZh:()=>'改點別的，或說不用了',heard:()=>'',best:(m,log)=>{const k=Object.keys(FOOD).find(k=>k!==(log.food?.v?.k||'eda'));return[`じゃあ、${FOOD[k][0]}を一《ひと》つください。`,`那給我一份${FOOD[k][1]}。`]},
 sop:[['じゃあ、からあげを一《ひと》つください。','那給我一份炸雞塊。','改點別的'],['じゃあ、大丈夫《だいじょうぶ》です。','那不用了。','不點了']],
 read:(n,p,log)=>buy(FOOD,n,p,{one:1,out:log?.food?.v?.k})||(NO.test(n)?{v:null}:/はい|お願い|ほか/.test(n)?{ask:WHAT}:null),ok:v=>said(v),own:/$^/,words:W(FOOD,'さらだ|き卵|き玉子|きたまご|げ|たまご|卵|玉子|それなら|やめます|やめて|おきます')},
{id:'mishear',on:G2,twist:1,when:(m,log)=>m.twist==='mishear'&&log.food?.v,name:'店員聽錯數量',q:(m,log)=>{const{k,c}=log.food.v,x=c===2?1:2;return[`${FOOD[k][0]}を、^${N[x]}ですね。`,`${FOOD[k][1]}${zn(x)}份對吧？`]},easy:()=>['いくつですか。','幾個呢？'],
 want:(m,log)=>log.food.v.c,wantZh:(m,log)=>`${log.food.v.c} 份，跟店員說數量不對`,heard:v=>`${v} 份`,best:(m,log)=>[`いいえ、${N[log.food.v.c]||N[1]}です。`,`不是，是${zn(log.food.v.c)}份。`],
 sop:[['いいえ、一《ひと》つです。','不是，是一份。','直接說對的數量'],['すみません、一《ひと》つでお願《ねが》いします。','不好意思，麻煩一份就好。','客氣一點']],
 read(n,p,log){const c=cnt(n);if(c)return{v:c};if(/いいえ|いえ|違|ちが|^いや/.test(n))return{ask:['失礼《しつれい》しました。^いくつですか。','不好意思，幾個呢？']};return/はい|ええ|そうです|お願い|大丈夫/.test(n)?{v:log?.food?.v?.c===2?1:2}:null},
 ok:v=>[N[v]?`はい、^${N[v]}ですね。`:YES[0],N[v]?`好的，${zn(v)}份。`:YES[1]],own:/$^/,words:W(FOOD,'さらだ|げ|違います|ちがいます|違う|ちがう|そうです')},
{id:'yaki',on:['walk','solo'],name:'點串燒',q:()=>['焼《や》き鳥《とり》は、^いかがですか。','要不要來點串燒？'],easy:()=>['焼《や》き鳥《とり》、^食《た》べますか。','要吃串燒嗎？'],
 want:m=>m.yaki,wantZh:m=>`點${zh(m.yaki)}`,heard:v=>v?zh(v):'不點串燒',best:m=>give(m.yaki),
 sop:[['ももを二本《にほん》ください。','請給我兩串雞腿肉。','串燒的單位是本'],['ねぎまを三本《さんぼん》お願《ねが》いします。','麻煩三串蔥肉串。',''],['つくねをください。','請給我雞肉丸串。','店員會問幾串']],vary:'一本《いっぽん》、二本《にほん》、三本《さんぼん》、四本《よんほん》，唸法都不一樣。',
 read:(n,p)=>buy(YAKI,n,p,{hon:1})||(/^はい|お願い|ください|食べます/.test(n)&&!/大丈夫|結構/.test(n)?{ask:['はい、^何《なに》にしますか。^ももが、おすすめです。','好的，要哪一種？推薦雞腿肉。'],weak:1}:NO.test(n)?{v:null}:null),
 ok:v=>said(v,1),own:/つくね|ねぎま|焼き鳥/,words:W(YAKI,'焼き鳥|やきとり|鶏|とり|ま|食べます|間')},
{id:'taste',on:['walk','solo'],when:(m,log)=>log.yaki?.v,name:'鹽味還是醬汁',q:()=>['味《あじ》は、^塩《しお》とタレ、^どちらになさいますか。','口味要鹽味還是醬汁？'],easy:()=>['塩《しお》ですか。^タレですか。','鹽味嗎？醬汁嗎？'],
 want:m=>m.taste,wantZh:m=>m.taste==='shio'?'串燒要鹽味':'串燒要醬汁',heard:v=>({shio:'鹽味',tare:'醬汁',any:'交給店家決定'})[v],best:m=>[`${m.taste==='shio'?'塩《しお》':'タレ'}でお願《ねが》いします。`,`麻煩${m.taste==='shio'?'鹽味':'醬汁'}。`],
 sop:[['塩《しお》でお願《ねが》いします。','麻煩鹽味。',''],['タレでお願《ねが》いします。','麻煩醬汁。','甜甜鹹鹹的醬'],['おまかせします。','交給你決定。','不知道選哪個時']],
 read:n=>{const a=/塩|しお|潮/.test(n),b=/たれ|垂れ|だれ|誰/.test(n);return a!==b?{v:a?'shio':'tare'}:/まかせ|任せ|どちらでも|どっちでも/.test(n)?{v:'any'}:/はい|お願い|どちら|どっち/.test(n)?{ask:['塩《しお》ですか。^タレですか。','鹽味嗎？醬汁嗎？']}:null},
 ok:v=>({shio:['はい、^塩《しお》ですね。','好的，鹽味。'],tare:['はい、^タレですね。','好的，醬汁。'],any:['はい、^おまかせください。','好的，交給我們。']})[v],own:/塩で|たれで/,words:/塩|しお|潮|たれ|垂れ|だれ|誰|味|あじ|おまかせ|まかせます|任せます|お任せ|します|どちらでも|どっちでも|いい|ほう|方/g},
{id:'late',on:['walk','solo'],twist:1,when:(m,log)=>m.twist==='late'&&log.yaki?.v,name:'點的東西一直沒來',open:()=>'等了三十分鐘，串燒還沒來。跟店員說。',q:()=>['はい、^お呼《よ》びでしょうか。','您好，請問需要什麼？'],easy:()=>['どうしましたか。','怎麼了嗎？'],
 want:()=>undefined,wantZh:()=>'說串燒還沒來',heard:()=>'',best:()=>['すみません、焼《や》き鳥《とり》がまだ来《き》ていないんですが。','不好意思，串燒還沒來。'],
 sop:[['すみません、焼《や》き鳥《とり》がまだ来《き》ていないんですが。','不好意思，串燒還沒來。','んですが 不像在罵人'],['焼《や》き鳥《とり》は、まだですか。','串燒還沒好嗎？','比較直接']],
 read:n=>/まだ|来てい|来てな|来ない|来ません|きません|きてい|こない|遅|おそい/.test(n)?{v:1}:/焼き鳥|やきとり|もも|ねぎま|つくね|皮/.test(n)?{ask:['焼《や》き鳥《とり》が、^どうしましたか。','串燒怎麼了嗎？'],weak:1}:null,
 ok:()=>[`${sorry}^すぐ、お持《も》ちします。`,`${sorryZ}馬上幫您送來。`],own:/$^/,words:/焼き鳥|やきとり|もも|ねぎま|つくね|鶏皮|皮|まだ|来ていない|来てない|来ていません|来てません|来ません|来ない|来て|遅い|です|んですが|いない|三十分|30分|待って|注文|料理|した/g},
{id:'wrong',twist:1,when:(m,log)=>m.twist==='wrong'&&(log.food?.v||log.yaki?.v),name:'送來你沒點的菜',q:(m,log)=>[`お待《ま》たせしました。^${FOOD[oops(log)][0]}です。`,`久等了，這是${FOOD[oops(log)][1]}。`],easy:(m,log)=>[`${FOOD[oops(log)][0]}を、^ご注文《ちゅうもん》ですか。`,`您有點${FOOD[oops(log)][1]}嗎？`],
 want:()=>undefined,wantZh:()=>'說你沒有點這個',heard:()=>'',best:()=>['すみません、これは頼《たの》んでいないんですが。','不好意思，我沒有點這個。'],
 sop:[['すみません、これは頼《たの》んでいないんですが。','不好意思，我沒有點這個。','頼む 是「點、拜託」'],['注文《ちゅうもん》していません。','我沒有點。','簡短版']],
 read:n=>/(頼|たの)んで(い)?(ない|ません)|注文して(い)?(ない|ません)|違|ちが|いいえ|いえ|じゃない|ではない|ではありません/.test(n)?{v:1}:/はい|ありがと|いただきます|どうも/.test(n)?{v:'took'}:null,
 ok:v=>v===1?['失礼《しつれい》しました。^すぐ、お下《さ》げします。','不好意思，馬上幫您收走。']:['ごゆっくり、どうぞ。','請慢用。'],own:/頼んでいない|注文していません/,words:/頼んでいない|頼んでない|頼んでいません|頼んでません|たのんで|注文していません|注文していない|注文してません|注文|違います|違う|これ|それ|料理|て|いない|じゃない|ありません|んですが|私|からあげ|唐揚げ?|枝豆|ぽてとさらだ/g},
{id:'more',on:['walk'],name:'飲料要不要再來',q:()=>['お飲《の》み物《もの》の、^おかわりは、^いかがですか。','飲料要再來一杯嗎？'],easy:()=>['もう一杯《いっぱい》、^飲《の》みますか。','還要再喝一杯嗎？'],
 want:m=>m.more,wantZh:m=>m.more?`加點${zh(m.more)}`:'飲料不用再加',heard:v=>v?`加點${zh(v)}`:'不用再加',best:m=>m.more?give(m.more):['まだ大丈夫《だいじょうぶ》です。','還不用。'],
 sop:[['ハイボールを一《ひと》つください。','請給我一杯威士忌蘇打。','換別的'],['同《おな》じものをください。','請給我一樣的。','跟剛才一樣'],['まだ大丈夫《だいじょうぶ》です。','還不用。','不加點']],
 read:(n,p,log)=>buy(DR,n,p)||(/同じ|おなじ|もう一杯|もういっぱい|おかわり/.test(n)&&log?.drink?.v?{v:{k:log.drink.v.k,c:/同じ|おなじ/.test(n)&&!cnt(n)?log.drink.v.c:cnt(n)||1}}:NO.test(n)?{v:null}:/はい|お願い|ください/.test(n)?{ask:WHAT}:null),
 ok:v=>said(v),own:/おかわり/,words:W(DR,'同じ|おなじ|もの|もう|おかわり|まだ|ぱい|あります')},
{id:'last',on:['resv','solo'],name:'最後點餐',q:()=>['ラストオーダーの、お時間《じかん》です。^ご注文《ちゅうもん》は、^よろしいですか。','最後點餐時間到了。還要點什麼嗎？'],easy:()=>['最後《さいご》の注文《ちゅうもん》です。^何《なに》か、いりますか。','最後一次點餐，還要什麼嗎？'],
 want:m=>m.last,wantZh:m=>m.last?`最後加點${zh(m.last)}`:'最後不用加點',heard:v=>v?`加點${zh(v)}`:'不用加點',best:m=>m.last?give(m.last):['はい、大丈夫《だいじょうぶ》です。','好，不用了。'],
 sop:[['はい、大丈夫《だいじょうぶ》です。','好，不用了。','不加點'],['お茶漬《ちゃづ》けを一《ひと》つください。','請給我一份茶泡飯。','最後吃的主食叫シメ'],['アイスをお願《ねが》いします。','麻煩給我冰淇淋。','']],vary:'也可以點焼《や》きおにぎり。',
 read:(n,p)=>buy({...SHIME,...FOOD,...YAKI,...DR},n,p,{one:1})||(/ください|下さい|ほしい|いります|^いいえ|^いえ/.test(n)&&!/大丈夫|結構/.test(n)?{ask:WHAT,weak:1}:NO.test(n)||/^はい|ええ|お願い/.test(n)?{v:null}:null),
 ok:v=>said(v,v&&v.k in YAKI),own:/お茶漬け|焼きおにぎり/,words:W(ALL,'け|焼き|やき|以上|異常|いじょう|それ|これ|だけ|全部|最後')},
{id:'bill',name:'說要結帳',open:()=>'吃飽了。跟店員說你要結帳。',q:()=>['お済《す》みの、お皿《さら》を、^お下《さ》げしますね。','吃完的盤子幫您收走喔。'],easy:()=>['ほかに、^何《なに》か、ありますか。','還需要什麼嗎？'],
 want:()=>undefined,wantZh:()=>'跟店員說要結帳',heard:()=>'',best:()=>['すみません、お会計《かいけい》をお願《ねが》いします。','不好意思，麻煩結帳。'],
 sop:[['すみません、お会計《かいけい》をお願《ねが》いします。','不好意思，麻煩結帳。','最常用'],['お勘定《かんじょう》、お願《ねが》いします。','麻煩買單。','老派一點的說法']],
 read:(n,p)=>/会計|かいけい|勘定|かんじょう|おあいそ|お愛想|払いたい|ちぇっく/.test(n)||p?.y&&/はい|ええ|そう|お願い/.test(n)?{v:1}:/ありがと|はい|お願い|すみません/.test(n)?{ask:['お会計《かいけい》で、^よろしいですか。','要結帳了嗎？'],part:{y:1},weak:1}:null,
 ok:()=>['はい、^ありがとうございます。','好的，謝謝。'],own:/会計|勘定/,words:/お?会計|かいけい|お?勘定|かんじょう|おあいそ|お愛想|払いたい|ちぇっく|そう|ありがとうございます|ありがとう/g},
{id:'split',on:G2,name:'一起付還是分開付',q:()=>['お会計《かいけい》は、^ご一緒《いっしょ》ですか。^別々《べつべつ》ですか。','一起付嗎？還是分開付？'],easy:()=>['一人《ひとり》で、払《はら》いますか。^みんなで、払《はら》いますか。','一個人付嗎？還是大家各付各的？'],
 want:m=>m.split,wantZh:m=>m.split==='one'?'一起付':'分開付',heard:v=>v==='one'?'一起付':'分開付',best:m=>[m.split==='one'?'一緒《いっしょ》でお願《ねが》いします。':'別々《べつべつ》でお願《ねが》いします。',m.split==='one'?'麻煩一起算。':'麻煩分開算。'],
 sop:[['一緒《いっしょ》でお願《ねが》いします。','麻煩一起算。',''],['別々《べつべつ》でお願《ねが》いします。','麻煩分開算。','各付各的']],
 read:n=>/別|べつ|割り勘|わりかん|みんなで/.test(n)?{v:'sep'}:/一緒|いっしょ|まとめて|一人で|ひとりで/.test(n)?{v:'one'}:/はい|お願い|いいえ/.test(n)?{ask:['ご一緒《いっしょ》ですか。^別々《べつべつ》ですか。','一起嗎？分開嗎？']}:null,
 ok:(v,m)=>m.twist==='nosplit'&&v==='sep'?['','']:v==='one'?['はい、^ご一緒《いっしょ》ですね。','好的，一起算。']:['はい、^別々《べつべつ》ですね。','好的，分開算。'],own:/別々|割り勘/,words:/別々|べつべつ|別|割り勘|わりかん|みんなで|一緒|いっしょ|まとめて|一人|ひとり|払います|会計|して/g},
{id:'nosplit',on:G2,twist:1,when:(m,log)=>m.twist==='nosplit'&&log.split?.v==='sep',name:'不能分開付',q:()=>[`${sorry}^別々《べつべつ》の、お会計《かいけい》は、^できないんです。`,`${sorryZ}沒辦法分開結帳。`],easy:()=>['一緒《いっしょ》に、払《はら》ってください。','請一起付。'],
 want:()=>undefined,wantZh:()=>'改成一起付',heard:()=>'',best:()=>['じゃあ、一緒《いっしょ》でお願《ねが》いします。','那麻煩一起算。'],
 sop:[['じゃあ、一緒《いっしょ》でお願《ねが》いします。','那麻煩一起算。','之後再跟朋友算'],['わかりました。大丈夫《だいじょうぶ》です。','知道了，沒關係。','']],
 read:n=>/一緒|いっしょ|まとめて|わかりました|分かりました|大丈夫|はい|了解|いいです/.test(n)?{v:1}:/別/.test(n)?{ask:['すみません。^ご一緒《いっしょ》だけなんです。','不好意思，只能一起付。']}:null,ok:()=>['ありがとうございます。','謝謝。'],own:/$^/,words:/一緒|いっしょ|まとめて|わかりました|分かりました|了解|払います|それなら|いい/g},
{id:'pay',name:'怎麼付錢',q:()=>['お支払《しはら》いは、^どうなさいますか。','您要怎麼付款？'],easy:()=>['カードですか。^現金《げんきん》ですか。','刷卡嗎？付現嗎？'],
 want:m=>m.pay,wantZh:m=>`用${PAY[m.pay][1]}付錢`,heard:v=>`用${PAY[v][1]}付錢`,best:m=>[`${PAY[m.pay][0]}でお願《ねが》いします。`,`麻煩用${PAY[m.pay][1]}。`],
 sop:[['カードでお願《ねが》いします。','麻煩刷卡。',''],['現金《げんきん》でお願《ねが》いします。','麻煩付現。',''],['ペイペイ、使《つか》えますか。','可以用 PayPay 嗎？','先問能不能用']],
 read:n=>{const v=/現金|げんきん|元気ん|お金|きゃっしゅ(?!れす)/.test(n)?'cash':/ぺいぺい|paypay|ぺい/.test(n)?'qr':/かーど|くれじっと|びざ|visa/.test(n)?'card':'';return v?{v}:/はい|お願い|これ/.test(n)?{ask:['ええと、^カードですか。^現金《げんきん》ですか。','呃，刷卡嗎？還是付現？'],weak:1}:null},
 ok:(v,m)=>m.twist==='cashonly'&&v!=='cash'?['','']:{card:['はい、^カードですね。^お預《あず》かりします。','好的，刷卡。跟您收卡。'],cash:['はい、^現金《げんきん》ですね。^ちょうど、お預《あず》かりします。','好的，付現。收您剛好的金額。'],qr:['はい、^ペイペイですね。','好的，PayPay。']}[v],own:/かーど|現金|ぺいぺい|くれじっと/,words:/かーど|くれじっと|現金|げんきん|ぺいぺい|paypay|払い|払います|支払い|使えますか|使え|これ/g},
{id:'cashonly',twist:1,when:(m,log)=>m.twist==='cashonly'&&log.pay&&log.pay.v!=='cash',name:'店裡只收現金',q:()=>[`${sorry}^うちは、^現金《げんきん》だけなんです。`,`${sorryZ}我們只收現金。`],easy:()=>['現金《げんきん》、^ありますか。','有現金嗎？'],
 want:()=>undefined,wantZh:()=>'改付現金',heard:()=>'',best:()=>['じゃあ、現金《げんきん》で払《はら》います。','那我付現。'],
 sop:[['じゃあ、現金《げんきん》で払《はら》います。','那我付現。','改付現金'],['近《ちか》くにATMはありますか。','附近有 ATM 嗎？','現金不夠時']],
 read:n=>/atm|えーてぃーえむ|銀行|下ろ|おろ/.test(n)?{ask:['隣《となり》の、^コンビニに、ありますよ。','隔壁的便利商店有喔。']}:/現金|げんきん|お金|きゃっしゅ|わかりました|分かりました|大丈夫|あります|はい|了解/.test(n)?{v:'cash'}:/かーど|ぺい/.test(n)?{ask:['すみません。^現金《げんきん》だけなんです。','不好意思，只收現金。']}:null,
 ok:()=>['ありがとうございます。^ちょうど、お預《あず》かりします。','謝謝。收您剛好的金額。'],own:/$^/,words:/現金|げんきん|お金|払います|払い|あります|わかりました|分かりました|それなら|近く|ちかく|atm|えーてぃーえむ|銀行|どこ/g},
{id:'ryo',on:['resv'],name:'要不要收據',q:()=>['領収書《りょうしゅうしょ》は、^ご利用《りよう》ですか。','需要收據嗎？'],easy:()=>['領収書《りょうしゅうしょ》、^いりますか。','要收據嗎？'],
 want:m=>m.ryo,wantZh:m=>m.ryo?'要收據':'不要收據',heard:v=>v?'要收據':'不要收據',best:m=>m.ryo?['はい、お願《ねが》いします。','好，麻煩你。']:['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','要報帳時用領収書'],['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。','不需要']],
 read:n=>yesNo(n,/もらいます/,/捨てて/),ok:v=>v?['はい、^こちら、領収書《りょうしゅうしょ》です。','好的，這是您的收據。']:YES,own:/れしーと|領収書/,words:/れしーと|領収書|もらいます/g},
{id:'bye',name:'離開前道謝',q:()=>['ありがとうございました！^また、お越《こ》しくださいませ。','謝謝光臨！歡迎再來。'],easy:()=>['お気《き》をつけて。','路上小心。'],
 want:()=>undefined,wantZh:()=>'跟店員道謝',heard:()=>'',best:()=>['ごちそうさまでした。','謝謝招待。'],
 sop:[['ごちそうさまでした。','謝謝招待。','離開餐廳時最常用'],['おいしかったです。また来《き》ます。','很好吃，我會再來。','店員聽了會很開心']],
 read:n=>/ごちそう|ご馳走|ありがと|有難|おいしかった|美味しかった|どうも|また来|お疲れ/.test(n)?{v:1}:null,ok:()=>['',''],own:/ごちそうさま/,words:/ごちそうさまでした|ごちそうさま|ご馳走様でした|ご馳走様?|さま|でした|ありがとうございました|ありがとうございます|ありがとう|おいしかった|美味しかった|とても|どうも|また|来ます/g}],
scene:izakayaScene,mumble:['ここには、ありません。','這裡沒有。']});
IZ.foodOf=foodOf;IZ.oops=oops;
}

/* 場景：門口招呼 → 帶到桌位或吧台。點的東西照紀錄（log）擺上桌，店員照路線走過去 */
function izakayaScene(m){
 const H=2.6,WD='#7a4c2f',LW='#b98350',DK='#33261f',RED='#c8402f',NV='#2f3f63',ST='#b9c2cd',CR='#fff3d6',F2=F;
 const wall=(w,h,x,y,p,c='#e8cfa0')=>box(w,h,.16,c,x,y,-.08,p,.006),grp=(x,y,z,p=S)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
 const B=grp(0,0,-2.5),L=grp(-2.5,0,0),RW=grp(2.5,0,0),FW=grp(0,0,2.5);L.rotation.y=Math.PI/2;RW.rotation.y=-Math.PI/2;FW.rotation.y=Math.PI;
 const lab=(w,h,t,c,bg,x,y,z,p,sz=.62)=>{const o=pic(w,h,tex(Math.round(w*900),Math.round(h*900),(g,a,b)=>{if(bg){g.fillStyle=bg;g.beginPath();g.roundRect(0,0,a,b,b*.12);g.fill()}g.fillStyle=c;let s=b*sz;g.font=`700 ${s}px `+F2;const k=g.measureText(t).width;if(k>a*.92)g.font=`700 ${s*a*.92/k}px `+F2;g.textAlign='center';g.textBaseline='middle';g.fillText(t,a/2,b*.53)}),x,y,z,p);o.material.transparent=true;return o};
 const vert=(g,t,x,y,s)=>{g.font=`700 ${s}px `+F2;g.textAlign='center';g.textBaseline='middle';[...t].forEach((c,i)=>{if(c==='ー'){g.save();g.translate(x,y+i*s*1.04);g.rotate(Math.PI/2);g.fillText(c,0,0);g.restore()}else g.fillText(c,x,y+i*s*1.04)})};
 // 地板、天花板、牆
 const fl=pic(5.2,5.2,tex(1040,1040,g=>{for(let i=0;i<13;i++)for(let j=0;j<3;j++){g.fillStyle=['#8a5c3c','#7d5134','#946544'][(i*2+j)%3];g.fillRect(i*80,j*400-(i%3)*130,80,400);g.strokeStyle='#4d301e77';g.lineWidth=3;g.strokeRect(i*80,j*400-(i%3)*130,80,400)}}),0,0,0);fl.rotation.x=-Math.PI/2;
 box(5.3,.1,5.3,'#5f3e29',0,H+.05,0,S,.01).castShadow=false;[-1.7,-.2,1.3].forEach(z=>box(5.1,.13,.13,WD,0,H-.06,z,S,.01).castShadow=false);
 wall(5.2,H,0,H/2,B);wall(5.2,H,0,H/2,L);wall(5.2,H,0,H/2,RW);wall(1.75,H,1.72,H/2,FW);wall(1.85,H,-1.67,H/2,FW);wall(1.7,.5,.05,H-.25,FW);
 [[L,5],[RW,5]].forEach(([p,w])=>{box(w,.9,.03,LW,0,.45,.01,p,.004);box(w,.05,.05,WD,0,.92,.02,p,.008)});
 // 門口：拉門、外面的夜色、暖簾
 pic(4,3,tex(800,600,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#17204a');s.addColorStop(1,'#46508c');g.fillStyle=s;g.fillRect(0,0,w,h);[[0,150,190,'#232c5a'],[210,90,170,'#2b3466'],[420,190,210,'#202850'],[650,120,150,'#2b3466']].forEach(([x,y,a,c],k)=>{g.fillStyle=c;g.fillRect(x,y,a,h);for(let i=0;i<4;i++)for(let j=0;j<6;j++)if((i*3+j*5+k)%4<2){g.fillStyle='#ffd68a';g.fillRect(x+18+i*a/4.6,y+30+j*52,20,28)}});g.fillStyle='#3a3f5e';g.fillRect(0,470,w,130)}),0,1.3,-1.2,FW,1);
 const gd=[-.36,.42].map((x,i)=>{const c=grp(x,0,-.05-i*.045,FW);[-.37,.37].forEach(a=>box(.05,2.06,.035,WD,a,1.05,0,c,.006));[.05,.75,2.05].forEach(y=>box(.76,.06,.035,WD,0,y,0,c,.006));box(.7,.66,.02,LW,0,.4,0,c,.004);[-.18,0,.18].forEach(a=>box(.018,1.28,.02,WD,a,1.4,0,c,.003));const q=box(.7,1.26,.012,new T.MeshStandardMaterial({color:col('#ffe9bd'),transparent:true,opacity:.35,depthWrite:false}),0,1.4,0,c,.003);q.castShadow=false;return c});
 box(1.75,.1,.2,WD,.03,2.13,-.02,FW,.01);[-.86,.92].forEach(x=>box(.1,2.12,.2,WD,x,1.06,-.02,FW,.01));
 // 後牆：酒瓶架、菜單短冊
 box(4.6,.9,.5,'#9aa3ab',-.1,.45,-2.2,S,.012);box(4.6,.04,.54,ST,-.1,.92,-2.2,S,.008);
 [1.36,1.74].forEach((y,r)=>{box(3.1,.035,.22,WD,-.95,y,-2.37,S,.006);for(let i=0;i<15;i++){const x=-2.38+i*.205,c=['#3f6b4a','#6a3b28','#2f3f63','#e9e2d0','#7a2f2a'][(i*2+r)%5],h=.2+(i*3+r)%3*.02;cyl(.036,.04,h,c,x,y+.02+h/2,-2.37,S);cyl(.014,.022,.07,c,x,y+.05+h,-2.37,S);box(.05,.09,.006,CR,x,y+.12,-2.328,S,.002)}});
 [['枝豆',380],['からあげ',580],['だし巻き',480],['ポテサラ',420],['ぶり刺身',780],['もつ鍋',980]].forEach(([t,p],i)=>pic(.2,.62,tex(200,620,g=>{g.fillStyle=CR;g.fillRect(0,0,200,620);g.fillStyle=RED;g.fillRect(0,0,200,14);g.fillRect(0,606,200,14);g.fillStyle='#2c2226';vert(g,t,100,90,84);g.fillStyle=RED;g.font='700 56px '+F2;g.textAlign='center';g.textBaseline='middle';g.fillText(p+'円',100,540)}),.86+i*.265,1.72,.012,B));
 // 吧台、椅子、烤台
 ao(-1.0,-.95,3.0,.6);box(2.9,.98,.42,LW,-1.0,.49,-.98,S,.015);for(let i=0;i<10;i++)box(.02,.86,.01,WD,-2.3+i*.29,.46,-.765,S,.003);box(3.0,.06,.6,WD,-1.0,1.01,-.95,S,.015);
 [-2.1,-1.5,-.3].forEach(x=>{cyl(.16,.15,.06,RED,x,.6,-.32,S);cyl(.025,.03,.57,DK,x,.3,-.32,S);cyl(.12,.13,.03,DK,x,.015,-.32,S)});
 {const c=grp(-1.95,1.04,-1.05);box(.62,.13,.24,'#4a4f57',0,.065,0,c,.012);box(.56,.012,.18,glow('#ff8a3c'),0,.128,0,c,.004).castShadow=false;for(let i=0;i<6;i++)skewer(c,-.22+i*.09,.15,0,'#b8692c',0,.75)}
 // 吧台遠處的客人
 {const c=grp(-2.1,0,-.3);c.rotation.y=Math.PI;cyl(.14,.19,.55,'#5b7a9c',0,.98,0,c);ball(.2,'#5b7a9c',0,.76,0,c,1.05,.62,1);cyl(.06,.07,.1,'#f0c8a0',0,1.29,0,c);ball(.15,'#3a2c28',0,1.44,0,c,1,1.05,1)}
 // 桌位
 const TX=1.42,TZ=-.62;ao(TX,TZ,1.15,.75);box(.92,.05,.72,WD,TX,.72,TZ,S,.015);[[-.4,-.3],[.4,-.3],[-.4,.3],[.4,.3]].forEach(([x,z])=>box(.06,.7,.06,WD,TX+x,.36,TZ+z,S,.008));
 // 燈籠
 [[-1.9,'酒'],[-.55,'焼'],[2.0,'鳥']].forEach(([x,t])=>{const c=grp(x,2.12,-.75);const b=ball(.17,new T.MeshStandardMaterial({color:col('#e2543c'),emissive:col('#c8341c'),emissiveIntensity:.75,roughness:.7}),0,0,0,c,1,1.22,1);b.castShadow=false;[-1,1].forEach(s=>cyl(.075,.075,.035,DK,0,s*.2,0,c));cyl(.005,.005,.26,DK,0,.33,0,c);const o=lab(.17,.19,t,CR,0,0,0,.172,c,.86);c.traverse(q=>q.castShadow=false)});
 // 掛在牆上的海報
 {const o=pic(.6,.82,tex(600,820,g=>{g.fillStyle='#2f5f8a';g.fillRect(0,0,600,820);g.fillStyle='#e8a92e';g.beginPath();g.roundRect(170,300,240,380,26);g.fill();g.fillStyle='#fff';for(let i=0;i<7;i++){g.beginPath();g.arc(180+i*38,300-(i%2)*16,42,0,7);g.fill()}g.strokeStyle='#e8eef5';g.lineWidth=30;g.beginPath();g.arc(424,480,72,-1.5,1.5);g.stroke();g.font='700 84px '+F2;g.textAlign='center';g.fillText('生ビール',300,150);g.fillStyle='#ffe58a';g.font='700 62px '+F2;g.fillText('冷えてます',300,772)}),.7,1.6,.02,RW)}
 // 店員：加上圍裙和腿，頭上綁頭巾
 const p=person({skin:'#f6c9a4',hair:'#4a2f22',eye:'#5a3a24',top:NV,trim:'#d9e0ee',badge:'つむぎ'});S.add(p.g);
 cyl(.15,.17,.42,'#26304c',0,.55,0,p.g).scale.z=.75;[-1,1].forEach(s=>{cyl(.06,.05,.42,'#26304c',s*.075,.24,0,p.g);box(.09,.06,.2,DK,s*.075,.03,.03,p.g,.02)});{const a=box(.27,.44,.012,RED,0,.6,.128,p.g,.006);a.rotation.x=-.07;lab(.18,.1,'居酒屋',CR,0,0,.62,.139,p.g).rotation.x=-.07}
 {const b=cyl(.151,.153,.045,CR,0,.2,-.004,p.head,1);b.material.side=T.DoubleSide;b.rotation.x=-.16;box(.05,.045,.012,RED,0,.222,.148,p.head,.004).rotation.x=-.2}
 // 一起來的朋友，坐在桌邊
 const pals=[['#7d8f5a','#6a4630','#f3c39c',-.6,1],['#a2667a','#2c2226','#f8d2b2',.6,-1]].slice(0,Math.max(0,Math.min(2,(m?.n||1)-1))).map(([c,h,k,x,s])=>{const o=person({skin:k,hair:h,eye:'#4a3226',top:c,trim:c,badge:''});o.g.scale.setScalar(.94);o.g.position.set(TX+x,-.27,TZ-.08);o.g.rotation.y=s*.8;o.g.visible=false;S.add(o.g);box(.4,.05,.4,RED,TX+x,.42,TZ-.08,S,.02);[-.15,.15].forEach(a=>box(.04,.4,.3,DK,TX+x+a,.2,TZ-.08,S,.006));o.base=-.27;return o});
 // 桌上的東西
 const dish={plate:(g,x,z,r=.1,c='#f4efe4')=>{cyl(r,r*.7,.018,c,x,.009,z,g);return g}},it=grp(0,0,0),clear=()=>{while(it.children.length){const o=it.children[0];it.remove(o);o.traverse(q=>{q.geometry?.dispose();[].concat(q.material||[]).forEach(a=>{a.map?.dispose();a.dispose()})})}};
 function skewer(g,x,y,z,c,r=0,s=1){const k=new T.Group();k.position.set(x,y,z);k.rotation.y=r;k.scale.setScalar(s);g.add(k);const b=cyl(.004,.004,.26,'#e0c08a',0,0,.02,k);b.rotation.x=Math.PI/2;for(let i=0;i<4;i++)ball(.022,typeof c==='string'?c:c[i%2],0,.006,-.075+i*.04,k,1,.75,1)}
 const glassM=()=>new T.MeshStandardMaterial({color:col('#e6f2f8'),transparent:true,opacity:.32,roughness:.05,depthWrite:false});
 const cup=(g,k,x,z,hot)=>{if(k==='nama'){cyl(.041,.038,.13,'#eaa92c',x,.07,z,g);cyl(.044,.044,.03,'#fffaf0',x,.145,z,g);ball(.025,'#fffaf0',x+.012,.16,z,g,1,.6,1);const h=put(new T.TorusGeometry(.034,.009,8,20),glassM(),x+.05,.08,z,g);h.castShadow=false}
  else if(k==='sake'){cyl(.022,.036,.1,hot?'#8a4a34':'#5f8fa8',x,.05,z,g);cyl(.026,.018,.03,hot?'#8a4a34':'#5f8fa8',x,.112,z,g);cyl(.026,.018,.032,'#f4efe4',x+.085,.016,z+.02,g)}
  else{const c={high:'#e2b45c',lemon:'#f3e9a0',oolong:'#8a4f22'}[k];cyl(.033,.029,.12,c,x,.062,z,g);const q=cyl(.038,.033,.15,glassM(),x,.076,z,g);q.castShadow=false;[0,1].forEach(i=>{const e=box(.026,.026,.026,'#f4fbff',x-.01+i*.02,.118,z+i*.012-.006,g,.004);e.rotation.y=i+.4});if(k!=='oolong')cyl(.024,.024,.006,'#f2d23c',x+.026,.15,z,g).rotation.z=1.2}};
 const FD={eda:(g,x,z)=>{cyl(.085,.05,.045,'#3a5f7a',x,.023,z,g);for(let i=0;i<9;i++){const o=ball(.018,'#6da544',x+Math.cos(i*2.4)*.045*(i%3)/2,.05+(i%3)*.008,z+Math.sin(i*2.4)*.045*(i%3)/2,g,2,.7,.8);o.rotation.y=i}},
  kara:(g,x,z)=>{dish.plate(g,x,z);for(let i=0;i<5;i++)ball(.032,'#b5652a',x+Math.cos(i*1.26)*.045,.04+(i===4?.03:0),z+Math.sin(i*1.26)*.045,g,1.1,.85,1);ball(.02,'#f2d23c',x+.075,.03,z+.02,g,1.3,.8,.7)},
  dashi:(g,x,z)=>{dish.plate(g,x,z,.1,'#7c9aa8');for(let i=0;i<4;i++)box(.034,.045,.08,'#f4cf57',x-.057+i*.038,.042,z,g,.01)},pote:(g,x,z)=>{cyl(.075,.045,.04,'#f4efe4',x,.02,z,g);ball(.055,'#f3e3ae',x,.05,z,g,1,.75,1);[['#6da544',.02],['#e98a4a',-.022]].forEach(([c,d])=>ball(.012,c,x+d,.09,z+.01,g))},
  buri:(g,x,z)=>{dish.plate(g,x,z,.105,'#33506a');for(let i=0;i<5;i++){const o=box(.028,.016,.075,i%2?'#e98a7a':'#f3b3a2',x-.055+i*.028,.034,z,g,.005);o.rotation.z=.5}ball(.022,'#6da544',x+.07,.03,z-.03,g)},kaki:(g,x,z)=>{dish.plate(g,x,z);[-.04,0,.04].forEach((d,i)=>ball(.034,'#c98438',x+d,.04,z+(i%2)*.035-.01,g,1.15,.7,.9));ball(.026,'#8fbf5a',x+.03,.035,z-.05,g,1.5,.7,1)},
  motsu:(g,x,z)=>{cyl(.11,.09,.065,'#33261f',x,.033,z,g);cyl(.098,.098,.01,'#c9743a',x,.066,z,g);for(let i=0;i<6;i++)ball(.02,i%2?'#f0dcb8':'#6da544',x+Math.cos(i)*.055,.072,z+Math.sin(i)*.055,g,1.3,.6,1)},
  cha:(g,x,z)=>{cyl(.07,.04,.06,'#3a5f7a',x,.03,z,g);cyl(.063,.063,.008,'#dfe3b0',x,.06,z,g);ball(.03,'#fffdf6',x,.058,z,g,1,.5,1);ball(.012,'#c8402f',x,.076,z,g)},oni:(g,x,z)=>{dish.plate(g,x,z,.085);const o=put(new T.CylinderGeometry(.055,.055,.035,3),'#c98a3c',x,.045,z,g);o.rotation.set(Math.PI/2-.9,0,0)},ice:(g,x,z)=>{cyl(.05,.025,.045,'#cfe0ea',x,.023,z,g);ball(.042,'#fff6e0',x,.062,z,g)}};
 const yk=(g,x,z,v,t)=>{box(.2,.014,.2,'#6a4b3a',x,.007,z,g,.004);const c={momo:'#c07a3c',negi:['#c07a3c','#8fbf5a'],tsuku:'#a8602c',kawa:'#d9a04a'}[v.k],n=Math.min(6,v.c);for(let i=0;i<n;i++)skewer(g,x-.075+i*.15/Math.max(1,n-1)*(n>1?1:.5),.032,z-.01,t==='tare'&&typeof c==='string'?'#8a4420':c)};
 const val=(l,k)=>l[k]&&l[k].v,put2=(l)=>{clear();const bar=place==='bar';it.position.set(bar?-.9:TX,bar?1.04:.745,bar?-.86:TZ+.05);const slots=bar?[[-.2,.0],[.2,-.02],[-.02,-.13],[.36,-.1],[-.38,-.1]]:[[-.15,.0],[.15,-.02],[0,-.2],[-.29,-.2],[.29,-.2]];let i=0;const at=()=>slots[i++]||slots[4];
  const d=val(l,'drink');if(d){const n=Math.min(4,d.c);if(bar&&n<2)cup(it,d.k,.04,.09,val(l,'temp')==='hot');else for(let k=0;k<n;k++)cup(it,d.k,[-.05,.1,-.33,.34][k],[.18,.18,.0,.0][k],val(l,'temp')==='hot')}
  if(l.otoshi){const[x,z]=at();cyl(.045,.03,.035,'#8a4a34',x,.018,z,it);ball(.03,'#d9c27a',x,.035,z,it,1,.55,1)}
  const f=l.food&&IZ.foodOf(l);if(f){const[x,z]=at();FD[f.k](it,x,z);if(f.c>1){const[a,b]=at();FD[f.k](it,a,b)}}
  if(val(l,'take')){const[x,z]=at();FD[m.rec](it,x,z)}
  const y=val(l,'yaki');if(y&&val(l,'taste')&&(m.twist!=='late'||val(l,'late'))){const[x,z]=at();yk(it,x,z,y,val(l,'taste'))}
  if(l.wrong&&l.wrong.v!==1){const[x,z]=at();FD[IZ.oops(l)](it,x,z)}
  const o=val(l,'more');if(o)cup(it,o.k,-.24,.16);
  const s=val(l,'last');if(s&&FD[s.k]){const[x,z]=at();FD[s.k](it,x,z)}
  dirty=1};
 // 店員走路：一點一點走過去，走完面向客人
 let place='',path=[],face=0,last=0;const CAM={table:[[TX-.04,1.52,TZ+1.42],[TX,1.0,TZ-.72]],bar:[[-.9,1.46,.04],[-.9,1.13,-1.6]]},END={table:[TX,TZ-.72,0],bar:[-.9,-1.52,0]};
 p.g.position.set(.1,0,.2);
 const sit=w=>{place=w;const e=END[w];path=w==='bar'?[[.78,-.5],[.72,-1.5],[e[0],e[1]]]:[[.62,-.4],[.66,-1.34],[e[0],e[1]]];face=e[2];HOME=CAM[w][0];pals.forEach((o,i)=>{o.g.visible=w==='table'||i<1;if(w==='bar'){o.g.position.set(-.18,o.base+.24,-.3);o.g.rotation.y=-2.2;o.base+=.24}});if(still){p.g.position.set(e[0],0,e[1]);p.g.rotation.y=face;path=[]}walk(aim(...CAM[w]),2300)};
 const seatOf=(c,l)=>c.route==='resv'?val(l,'chk')||val(l,'wrongnum')?'table':'':c.route==='solo'?val(l,'num')?'bar':'':val(l,'full')==='counter'||val(l,'seat')==='counter'?'bar':val(l,'seat')?'table':'';
 // 燈光
 S.add(new T.HemisphereLight(col('#ffe9cc'),col('#6b4a34'),.46));const top=new T.PointLight(col('#ffdca8'),1.35,9,1.3);top.position.set(.35,2.4,.55);top.castShadow=true;top.shadow.mapSize.set(1024,1024);top.shadow.radius=6;top.shadow.bias=-.004;top.shadow.camera.near=.1;S.add(top);
 const k2=new T.PointLight(col('#ffc27a'),.6,4,1.4);k2.position.set(-1.2,2.1,-1.3);S.add(k2);const fill=new T.DirectionalLight(col('#ffe0c0'),.3);fill.position.set(1,4,5);S.add(fill);
 const front=new T.PointLight(col('#fff0d8'),.75,4.2,1.2);front.position.set(.5,1.9,2.0);S.add(front);
 [L,RW,B,FW].forEach(w=>w.children.forEach(o=>{if(o.isMesh)o.castShadow=false}));
 const huh=lab(.2,.26,'？','#d8503d','#fff7ea',0,1.86,.05,p.g,.8);huh.visible=false;huh.material.depthTest=false;
 return{on:{gate:0},show:v=>{gd[0].position.x=-.36+.74*v.gate},
  idle:t=>{const dt=Math.min(.05,t-last||0);last=t;const bob=path.length?Math.abs(Math.sin(t*9))*.018:0;
   if(path.length){const[x,z]=path[0],q=p.g.position,dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz),s=1.7*dt;if(d<=s){q.x=x;q.z=z;path.shift()}else{q.x+=dx/d*s;q.z+=dz/d*s;const a=Math.atan2(dx,dz);p.g.rotation.y+=Math.atan2(Math.sin(a-p.g.rotation.y),Math.cos(a-p.g.rotation.y))*Math.min(1,dt*10)}dirty=1}
   else{const a=Math.atan2(Math.sin(face-p.g.rotation.y),Math.cos(face-p.g.rotation.y));if(Math.abs(a)>.004){p.g.rotation.y+=a*Math.min(1,dt*8);dirty=1}}
   p.tick(t,talkOn()&&$('who').textContent==='店員');p.g.position.y+=bob;pals.forEach((o,i)=>{if(o.g.visible){o.tick(t+3.1*(i+1),0);o.g.position.y+=o.base}})},
  huh:b=>{huh.visible=b;p.mood(b?'puzzled':'smile');dirty=1},who:p.head,
  deal:(c,l)=>{const w=seatOf(c,l);if(w&&w!==place)sit(w);if(place)put2(l)},
  enter:[[.05,1.5,2.15],[.05,1.35,-1]],counter:[[.05,1.47,1.5],[.1,1.2,.2]],exit:[[.05,1.5,1.3],[.05,1.4,3]],places:[],near:{}}
}
