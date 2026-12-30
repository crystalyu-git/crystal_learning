// 模擬對話：便利商店，你是客人。只有劇本，流程在 sim/engine.js
// 日文標記同密室逃脫：漢字《かな》、^ 是錄音的接縫。read 收到的字已經轉成平假名、拿掉標點（漢字照手機寫的）
{
const THING={
 ice:['アイス','冰淇淋',/あいす/,'入口《いりぐち》の、すぐ横《よこ》です。','就在入口旁邊。'],
 mag:['雑誌《ざっし》','雜誌',/雑誌|ざっし/,'窓《まど》の前《まえ》です。','在窗戶前面。'],
 news:['新聞《しんぶん》','報紙',/新聞|しんぶん/,'コピー機《き》の隣《となり》です。','在影印機旁邊。'],
 drink:['お茶《ちゃ》','茶',/お茶|茶|おちゃ|飲み物|のみもの/,'奥《おく》の冷蔵庫《れいぞうこ》の中《なか》です。','在裡面的冰箱裡。'],
 oni:['おにぎり','御飯糰',/おにぎり|お?握り|おむすび/,'お弁当《べんとう》の隣《となり》です。','在便當旁邊。'],
 beer:['ビール','啤酒',/びーる/,'お茶《ちゃ》の隣《となり》です。','在茶的旁邊。']};
const HOT={niku:['肉《にく》まん','肉包',/(肉|にく)(まん|饅頭|万)/],kara:['からあげ','炸雞塊',/からあげ|唐揚|空揚|から揚/],koro:['コロッケ','可樂餅',/ころっけ/]};
const N=['','一《ひと》つ','二《ふた》つ','三《みっ》つ'],ZEN=['','一膳《いちぜん》','二膳《にぜん》'],PAY={card:['カード','信用卡'],cash:['現金《げんきん》','現金'],suica:['スイカ',' Suica ']};
const item=n=>Object.keys(HOT).find(k=>HOT[k][2].test(n)),hot=(k,c)=>`${HOT[k][0]}を${N[c]||N[1]}`;
const sorry='すみません。';
const CUP={coffee:['コーヒー','咖啡',/こーひー|珈琲/],latte:['カフェラテ','拿鐵',/らて|かふぇおれ/]},TEMP={hot:['ホット','熱'],ice:['アイス','冰']},cup=v=>`${TEMP[v.t][0]}${CUP[v.d][0]}`,cupZh=v=>`${TEMP[v.t][1]}${CUP[v.d][1]} ${v.s} 杯`;
const WHAT={fuku:['服《ふく》','衣服',/服|ふく/],okashi:['お菓子《かし》','點心',/菓子|おかし|おやつ/],sara:['お皿《さら》','盤子',/皿|さら|食器|こっぷ|ぐらす/],hon:['本《ほん》','書',/本|ほん|書籍/]};
const DAY={asu:['明日《あした》','明天'],asatte:['あさって','後天'],sat:['土曜日《どようび》','星期六'],any:['','哪天都可以'],other:['','別的日子']},CLOCK={am:['午前中《ごぜんちゅう》','上午'],pm:['午後《ごご》','下午'],ev:['夜《よる》','晚上'],none:['','不指定時間']};
const YEN={1000:['千円《せんえん》','1000 圓'],2000:['二千円《にせんえん》','2000 圓'],3000:['三千円《さんぜんえん》','3000 圓']};
const day=n=>/明後日|あさって/.test(n)?'asatte':/明日|あした|あす|早い|早く|はやく/.test(n)?'asu':/土曜|どよう/.test(n)?'sat':/いつでも|何曜日でも/.test(n)?'any':/[日月火水木金]曜|来週|\d+日/.test(n)?'other':'';
const dayOk=v=>DAY[v][0]?[`はい、^${DAY[v][0]}ですね。`,`好的，${DAY[v][1]}。`]:['はい、^かしこまりました。','好的，知道了。'];
const lastHot=log=>(log.soldout&&'v'in log.soldout?log.soldout.v:log.snack?.v)?.k;
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const DAYW=/明後日|あさって|明日|あした|あす|土曜日?|どようび?|[日月火水木金]曜日?|来週|いつでも|早い|早く|それなら|届けて|とどけて/g;
const MILK={both:[['はい、両方《りょうほう》ください。','好，兩個都要。'],'糖和奶精都要'],milk:[['ミルクだけください。','只要奶精。'],'只要奶精'],sugar:[['砂糖《さとう》だけください。','只要糖。'],'只要糖'],none:[['いいえ、いりません。','都不用。'],'不要糖和奶精']};
const buy=(n,p,out)=>{const k=item(n)||p?.k,c=count(n);if(k&&k===out)return{ask:['すみません。^それは、売《う》り切《き》れなんです。','不好意思，那個賣完了。']};if(k)return c||p?.c?{v:{k,c:c||p.c}}:{ask:['おいくつですか。','要幾個呢？'],part:{k}};return null};
// 三位店員，長相、名牌、聲音各不相同。look 給 person()，voice 是那位店員的錄音（第一位在主要那包裡）
const STAFF=[{look:{skin:'#f6c9a4',hair:'#5b3a2c',eye:'#7a4b2e',badge:'ひまり'}},{voice:'voice/sim-konbini-guest-67.json',tall:1.05,look:{skin:'#f3c8a6',hair:'#3a2a24',eye:'#4a3626',badge:'クリタ',short:1}},{voice:'voice/sim-konbini-guest-109.json',tall:1.03,look:{skin:'#f8d6bc',hair:'#9a8a9c',brow:'#75677a',eye:'#7a4a5a',badge:'イタコ'}}];
// 每次換一位店員、換一種時間天氣，不跟上次一樣
const SKY=Stage.SKIES;let lastStaff=rnd(3),lastSky=rnd(4);const other=(n,k)=>(k+1+rnd(n-1))%n;
SIMS.push({id:'konbini-guest',title:'コンビニ',name:'便利商店・客人',who:'店員',voice:'voice/sim-konbini-guest.json',cast:{staff:14,me:2},credit:'四国めたん、冥鳴ひまり、栗田まろん、東北イタコ',staff:STAFF,amb:'voice/amb-konbini.mp3',
routes:[{id:'bento',name:'買便當',intro:'你拿著便當走進便利商店，還有一樣東西找不到。問店員，然後結帳。'},{id:'coffee',name:'買咖啡',intro:'咖啡在櫃台點，付完錢拿杯子，自己到機器裝。'},{id:'parcel',name:'寄包裹',intro:'你抱著一個箱子，要從便利商店寄出去。店員會問內容物、哪天送到、誰付運費。'}],
demo:{thing:'drink',snack:{k:'niku',c:1},twist:''},demoLog:{where:{v:'drink'},snack:{v:{k:'niku',c:1}},pay:{v:'card'},p_day:{v:'asu'}},
probe:['はい','いいえ','どこですか','肉まん','カード','ペイペイ','現金','スイカ','三つ','お願いします','ありがとう','コーヒー','ホット','アイスコーヒー','カフェラテ','チャージ','明日','いつでも','来週','特にありません'],
// 每次進店的清單。twist 是突發狀況，第二次起才有
mission(plays,route='bento'){const twist=plays&&rnd(5)?pickOf({bento:['soldout','cashonly','mishear','short'],coffee:['soldout','cashonly','mishear','short'],parcel:['toolate','cashonly','short']}[route]):'';
 const none=!/soldout|mishear/.test(twist)&&Math.random()<.35,half=()=>Math.random()<.5;
 lastStaff=other(3,lastStaff);lastSky=other(4,lastSky);
 return{route,twist,staff:lastStaff,sky:SKY[lastSky],mix:plays?mix(['point','heat','hashi']):null,skip:plays&&half()?pickOf(route==='bento'?['point','hashi','rec']:['point','rec']):'',
  thing:pickOf(Object.keys(THING)),point:Math.random()<.4,heat:half(),hashi:rnd(3),snack:none?null:{k:pickOf(Object.keys(HOT)),c:1+rnd(2)},spoon:half(),karashi:half(),bag:half(),size:half()?'big':'small',
  cup:{d:pickOf(['coffee','coffee','latte']),t:pickOf(['hot','ice']),s:pickOf(['S','M','L'])},milk:pickOf(['both','milk','sugar','none']),know:half(),
  what:pickOf(Object.keys(WHAT)),frag:Math.random()<.7,day:twist==='toolate'?'asu':pickOf(['asu','asatte','sat']),clock:pickOf(Object.keys(CLOCK)),slip:twist==='cashonly'||twist==='short'||Math.random()<.6?'moto':'chaku',
  pay:twist==='short'?'suica':pickOf(twist==='cashonly'?['card','suica']:['card','cash','suica']),yen:pickOf([1000,2000,3000]),rec:half()}},
steps:[
{id:'where',on:['bento'],name:'問東西在哪裡',open:m=>`你在找${THING[m.thing][1]}。問店員放在哪裡。`,
 q:()=>['いらっしゃいませ。^何《なに》か、お探《さが》しですか。','歡迎光臨。在找什麼嗎？'],easy:()=>['何《なに》が、ほしいですか。','想要什麼呢？'],
 want:m=>m.thing,wantZh:m=>`找${THING[m.thing][1]}`,heard:v=>`你在找${THING[v][1]}`,best:m=>[`すみません、${THING[m.thing][0]}はどこですか。`,`不好意思，${THING[m.thing][1]}在哪裡？`],
 sop:[['すみません、お茶《ちゃ》はどこですか。','不好意思，茶在哪裡？','最常用'],['すみません、お茶《ちゃ》はありますか。','不好意思，有茶嗎？','不確定店裡有沒有賣'],['アイスを探《さが》しています。','我在找冰淇淋。','']],
 vary:'換成你要找的東西：アイス、雑誌《ざっし》、新聞《しんぶん》、おにぎり、お茶《ちゃ》。',
 read(n){const k=Object.keys(THING).find(k=>THING[k][2].test(n)&&!(k==='drink'&&/弁当/.test(n)));if(k)return{v:k};return/どこ|どちら|探し|さがし|ありますか/.test(n)?{ask:['ええと、^何《なに》を、お探《さが》しですか。','呃，您在找什麼呢？']}:null},
 ok:v=>[`${THING[v][0]}は、^${THING[v][3]}`,`${THING[v][1]}${THING[v][4]}`],own:/どこですか|探して/,words:/どこ|どちら|どの|辺|あたり|へん|探し|さがし|置いて|おいて|売って|うって|あります|ある|ほしい|欲しい|何か|なにか|冷たい|温かい|飲み物|のみもの/g,
 find:v=>v},
{id:'age',quiet:1,on:['bento'],when:(m,log)=>log.where?.v==='beer',name:'買酒要確認年齡',q:()=>['年齢確認《ねんれいかくにん》の、^ボタンを、お願《ねが》いします。','麻煩按一下年齡確認的按鈕。'],easy:()=>['画面《がめん》を、^押《お》してください。','請按螢幕。'],
 want:()=>undefined,wantZh:()=>'答應，然後按螢幕',heard:()=>'',best:()=>['はい、わかりました。','好，我知道了。'],
 sop:[['はい、わかりました。','好，我知道了。','說完按螢幕'],['これでいいですか。','這樣可以嗎？','按完確認一下']],
 read:n=>/^はい|わかりました|分かりました|いいですか|押し|おし|二十歳|20歳|はたち|大丈夫|了解|これ/.test(n)?{v:1}:null,ok:()=>['ありがとうございます。','謝謝。'],own:/$^/,words:/わかりました|分かりました|押しました|おしました|押します|二十歳|\d+歳|はたち|以上|これ|いい|ぼたん|了解/g},
{id:'spoon',on:['bento'],when:(m,log)=>log.where?.v==='ice',name:'冰淇淋要不要湯匙',q:()=>['スプーンは、^お付《つ》けしますか。','要附湯匙嗎？'],easy:()=>['スプーン、^いりますか。','要湯匙嗎？'],
 want:m=>m.spoon,wantZh:m=>m.spoon?'要湯匙':'不要湯匙',heard:v=>v?'要湯匙':'不要湯匙',best:m=>m.spoon?['はい、お願《ねが》いします。','好，麻煩你。']:['いいえ、いりません。','不用。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','要湯匙'],['いいえ、いりません。','不用。','不需要'],['スプーンを二《ふた》つください。','請給我兩支湯匙。','要兩支']],
 read:n=>yesNo(n,/[一二12]つ|[一二12]本|ひとつ|ふたつ/,/$^/),ok:v=>v?['はい、^お付《つ》けします。','好的，幫您附上。']:['はい、^かしこまりました。','好的，知道了。'],own:/すぷーん/,words:/すぷーん|ひとつ|ふたつ|つ|本|\d+|[一二]/g},
{id:'c_order',on:['coffee'],name:'點咖啡',open:m=>`你想喝${cupZh(m.cup)}。跟店員點。`,q:()=>['いらっしゃいませ。^ご注文《ちゅうもん》を、どうぞ。','歡迎光臨。請點餐。'],easy:()=>['何《なに》を、飲《の》みますか。','要喝什麼呢？'],
 want:m=>m.cup,wantZh:m=>`點${cupZh(m.cup)}`,heard:v=>cupZh(v),best:m=>[`${cup(m.cup)}の${m.cup.s}サイズをください。`,`請給我${cupZh(m.cup)}。`],
 sop:[['ホットコーヒーのMサイズをください。','請給我熱咖啡 M 杯。','一次說完最順'],['アイスコーヒーをお願《ねが》いします。','麻煩給我冰咖啡。','店員會再問大小'],['カフェラテをください。','請給我拿鐵。','店員會問冰熱和大小']],vary:'冰熱說ホット、アイス，大小說 S、M、L サイズ。',
 read(n,p){const z=c=>new RegExp(`(^|[^a-z])${c}($|[^a-z])`).test(n),x={d:Object.keys(CUP).find(k=>CUP[k][2].test(n))||p?.d,t:/あいす|冷たい|つめたい/.test(n)?'ice':/ほっと|hot|温かい|暖かい|あたたかい|熱い/.test(n)?'hot':p?.t,s:z('s')||/えす|小さい/.test(n)?'S':z('m')||/えむ|普通/.test(n)?'M':z('l')||/える|大きい/.test(n)?'L':p?.s};
  if(!x.d&&!x.t&&!x.s)return/これ|注文|お願い|^はい/.test(n)?{ask:['はい、^何《なに》になさいますか。','好的，您要什麼呢？']}:null;
  if(!x.d&&!(x.t&&x.s))return{ask:['コーヒーですか。^カフェラテですか。','咖啡嗎？還是拿鐵？'],part:x};x.d=x.d||'coffee';
  return!x.t?{ask:['ホットですか。^アイスですか。','熱的嗎？冰的嗎？'],part:x}:!x.s?{ask:['サイズは、^どうなさいますか。','要什麼大小呢？'],part:x}:{v:x}},
 ok:v=>[`はい、^${cup(v)}の、^${v.s}サイズですね。`,`好的，${cupZh(v)}。`],own:/こーひー|かふぇらて/,words:/ほっと|あいす|こーひー|珈琲|かふぇ|らて|おれ|[sml]|えす|えむ|える|さいず|ひとつ|一つ|\d+つ?|冷たい|温かい|小さい|大きい|普通|hot/g},
{id:'c_milk',on:['coffee'],when:(m,log)=>log.c_order?.v?.d==='coffee',name:'要不要糖和奶精',q:()=>['お砂糖《さとう》と、^ミルクは、^お使《つか》いですか。','要糖和奶精嗎？'],easy:()=>['砂糖《さとう》、^いりますか。^ミルク、^いりますか。','要糖嗎？要奶精嗎？'],
 want:m=>m.milk,wantZh:m=>MILK[m.milk][1],heard:v=>MILK[v][1],best:m=>MILK[m.milk][0],
 sop:[['はい、両方《りょうほう》ください。','好，兩個都要。','糖和奶精都要'],['ミルクだけください。','只要奶精。','だけ是「只要」'],['砂糖《さとう》だけください。','只要糖。',''],['いいえ、いりません。','都不用。','喝黑咖啡']],
 read(n){const a=/砂糖|さとう|しゅがー|しろっぷ/.test(n),b=/みるく/.test(n);if(/いらない|いりません|要りません|入りません|不要|^いいえ|^いえ|大丈夫|結構|ぶらっく|なし/.test(n)&&!/だけ/.test(n))return/^はい/.test(n)&&/大丈夫/.test(n)?{amb:1}:{v:'none'};return a&&b||/両方|りょうほう|どっちも|どちらも/.test(n)?{v:'both'}:a?{v:'sugar'}:b?{v:'milk'}:/はい|お願い|ください|下さい/.test(n)?{v:'both'}:null},
 ok:v=>v==='none'?['はい、^かしこまりました。','好的，知道了。']:['はい、^お付《つ》けします。','好的，幫您附上。'],own:/砂糖|みるく/,words:/お?砂糖|さとう|しゅがー|がむしろっぷ|みるく|両方|りょうほう|どっちも|どちらも|だけ|ぶらっく|つ|\d+|[一二]/g},
{id:'p_send',on:['parcel'],name:'說要寄包裹',open:()=>'你抱著要寄的箱子。跟店員說你要寄東西。',q:()=>['いらっしゃいませ。','歡迎光臨。'],easy:()=>['お荷物《にもつ》ですか。','要寄包裹嗎？'],
 want:()=>undefined,wantZh:()=>'跟店員說要寄包裹',heard:()=>'',best:()=>['すみません、荷物《にもつ》を送《おく》りたいんですが。','不好意思，我想寄包裹。'],
 sop:[['すみません、荷物《にもつ》を送《おく》りたいんですが。','不好意思，我想寄包裹。','んですが 讓語氣變軟'],['宅配便《たくはいびん》、お願《ねが》いします。','麻煩寄宅配。','簡短版']],
 read:n=>/送り|送る|送って|おくり|宅配|宅急|たくはい|たっきゅう|発送|出したい/.test(n)?{v:1}:/荷物|にもつ|これ/.test(n)?{ask:['はい、^お荷物《にもつ》を、^送《おく》りますか。','好的，是要寄包裹嗎？'],part:{y:1}}:null,
 ok:()=>['はい、^お荷物《にもつ》ですね。','好的，寄包裹。'],own:/荷物を送|宅配便|宅急便/,words:/荷物|にもつ|送りたい|おくりたい|送ります|送って|送る|宅配便|宅急便|たくはいびん|発送|出したい|したい|これ|ん/g},
{id:'p_what',on:['parcel'],name:'裡面是什麼',q:()=>['中身《なかみ》は、^何《なん》ですか。','裡面是什麼？'],easy:()=>['箱《はこ》の中《なか》に、^何《なに》が、ありますか。','箱子裡有什麼？'],
 want:m=>m.what,wantZh:m=>`寄${WHAT[m.what][1]}`,heard:v=>`裡面是${WHAT[v][1]}`,best:m=>[`${WHAT[m.what][0]}です。`,`是${WHAT[m.what][1]}。`],
 sop:[['服《ふく》です。','是衣服。',''],['お菓子《かし》です。','是點心。','']],vary:'換成你要寄的東西：本《ほん》、お皿《さら》。',
 read:n=>{const k=Object.keys(WHAT).find(k=>WHAT[k][2].test(n));return k?{v:k}:null},ok:v=>[`はい、^${WHAT[v][0]}ですね。`,`好的，${WHAT[v][1]}。`],own:/$^/,words:/洋服|服|ふく|お?菓子|おかし|お?皿|おさら|食器|こっぷ|ぐらす|本|ほん|日本|入って|はいって|います|中身|友達|家族/g},
{id:'p_frag',on:['parcel'],when:(m,log)=>log.p_what?.v==='sara',name:'要不要貼易碎貼紙',q:()=>['割《わ》れ物《もの》の、シールを、^貼《は》りますか。','要貼易碎貼紙嗎？'],easy:()=>['割《わ》れますか。^シール、いりますか。','會破嗎？要貼紙嗎？'],
 want:m=>m.frag,wantZh:m=>m.frag?'要貼易碎貼紙':'不用貼易碎貼紙',heard:v=>v?'要貼易碎貼紙':'不用貼易碎貼紙',best:m=>m.frag?['はい、お願《ねが》いします。','好，麻煩你。']:['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','要貼'],['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。','不用貼']],
 read:n=>yesNo(n,/貼って|はって|割れます|割れ物/,/貼らな|割れません|割れない/),ok:v=>v?['はい、^貼《は》っておきますね。','好的，幫您貼上。']:['はい、^かしこまりました。','好的，知道了。'],own:/割れ物|しーる/,words:/割れ物|割れます|割れません|割れない|しーる|貼って|はって|貼らなくて|いい/g},
{id:'p_day',on:['parcel'],name:'哪天送到',q:()=>['お届《とど》けは、^いつがいいですか。','希望哪天送到？'],easy:()=>['何曜日《なんようび》が、いいですか。','星期幾好呢？'],
 want:m=>m.day,wantZh:m=>`${DAY[m.day][1]}送到`,heard:v=>DAY[v][1],best:m=>[`${DAY[m.day][0]}、お願《ねが》いします。`,`麻煩${DAY[m.day][1]}。`],
 sop:[['明日《あした》、お願《ねが》いします。','麻煩明天。',''],['あさって、お願《ねが》いします。','麻煩後天。',''],['いつでもいいです。','哪天都可以。','不急的時候']],vary:'也可以說土曜日《どようび》。',
 read:n=>{const v=day(n);return v?{v}:/はい|お願い/.test(n)?{ask:['はい、^いつが、いいですか。','好的，哪天好呢？'],weak:1}:null},ok:(v,m)=>m.twist==='toolate'&&v==='asu'?['','']:dayOk(v),own:/$^/,words:DAYW},
{id:'toolate',on:['parcel'],twist:1,when:(m,log)=>m.twist==='toolate'&&log.p_day?.v==='asu',name:'明天送不到',q:()=>[`${sorry}^明日《あした》は、^間《ま》に合《あ》わないんです。`,'不好意思，明天來不及。'],easy:()=>['明日《あした》は、だめです。^いつが、いいですか。','明天不行，哪天好呢？'],
 want:()=>undefined,wantZh:()=>'改成別天',heard:()=>'',best:()=>['じゃあ、あさってお願《ねが》いします。','那麻煩後天。'],
 sop:[['じゃあ、あさってお願《ねが》いします。','那麻煩後天。','改別天'],['いつなら大丈夫《だいじょうぶ》ですか。','哪天可以呢？','反問店員']],
 read:n=>{const v=day(n);return/いつなら|いつが|いつに|何日/.test(n)?{ask:['あさってなら、^大丈夫《だいじょうぶ》です。','後天的話可以。'],part:{d:1}}:v==='asu'?{ask:['すみません。^明日《あした》は、^だめなんです。','不好意思，明天不行。']}:v?{v}:/それで|はい|大丈夫|わかりました|お願い/.test(n)?{v:'asatte'}:null},ok:dayOk,own:/$^/,words:/明後日|あさって|明日|あした|あす|土曜日?|どようび?|[日月火水木金]曜日?|来週|いつでも|いつなら|いつが|それなら|それで|わかりました/g},
{id:'p_time',on:['parcel'],name:'指定時段',q:()=>['時間《じかん》の、^ご希望《きぼう》は、ありますか。','有希望的時段嗎？'],easy:()=>['午前《ごぜん》ですか。^午後《ごご》ですか。','上午嗎？下午嗎？'],
 want:m=>m.clock,wantZh:m=>m.clock==='none'?'不指定時間':`${CLOCK[m.clock][1]}送到`,heard:v=>CLOCK[v][1],best:m=>m.clock==='none'?['いいえ、特《とく》にありません。','沒有特別指定。']:[`${CLOCK[m.clock][0]}にお願《ねが》いします。`,`麻煩${CLOCK[m.clock][1]}。`],
 sop:[['午前中《ごぜんちゅう》にお願《ねが》いします。','麻煩上午。',''],['夜《よる》にお願《ねが》いします。','麻煩晚上。',''],['いいえ、特《とく》にありません。','沒有特別指定。','都可以']],
 read:n=>{const v=/午前|ごぜん|朝|あさ/.test(n)?'am':/夜|よる|夕方|ゆうがた|晩/.test(n)?'ev':/午後|ごご|昼/.test(n)?'pm':/ありません|ない|いつでも|何時でも|大丈夫|いいえ|いえ/.test(n)?'none':'';return v?{v}:/はい|あります|お願い/.test(n)?{ask:['はい、^午前《ごぜん》ですか。^午後《ごご》ですか。','好的，上午嗎？下午嗎？']}:null},
 ok:v=>CLOCK[v][0]?[`はい、^${CLOCK[v][0]}ですね。`,`好的，${CLOCK[v][1]}。`]:['はい、^かしこまりました。','好的，知道了。'],own:/午前中|特にありません/,words:/午前中?|ごぜんちゅう|午後|ごご|朝|夜|よる|夕方|昼|晩|特に|とくに|ありません|あります|希望|いつでも|何時でも|時|ごろ|頃|\d+|届けて/g},
{id:'p_slip',on:['parcel'],name:'誰付運費',q:()=>['元払《もとばら》いですか。^着払《ちゃくばら》いですか。','寄件人付，還是收件人付？'],easy:()=>['お金《かね》は、^今《いま》、払《はら》いますか。','運費現在付嗎？'],
 want:m=>m.slip,wantZh:m=>m.slip==='moto'?'運費自己付（元払い）':'運費對方付（着払い）',heard:v=>v==='moto'?'運費自己付':'運費對方付',best:m=>m.slip==='moto'?['元払《もとばら》いでお願《ねが》いします。','麻煩寄件人付款。']:['着払《ちゃくばら》いでお願《ねが》いします。','麻煩收件人付款。'],
 sop:[['元払《もとばら》いでお願《ねが》いします。','麻煩寄件人付款。','現在自己付'],['着払《ちゃくばら》いでお願《ねが》いします。','麻煩收件人付款。','對方收到時付']],
 read:n=>/着払|ちゃくばらい|着ばらい|相手|向こう/.test(n)?{v:'chaku'}:/元払|もとばらい|元ばらい|本払|元原|今払|いま払|払います|私が/.test(n)?{v:'moto'}:/^はい|お願い|^いいえ/.test(n)?{ask:['元払《もとばら》いですか。^着払《ちゃくばら》いですか。','寄件人付，還是收件人付？']}:null,
 ok:v=>v==='moto'?['はい、^元払《もとばら》いですね。','好的，寄件人付款。']:['はい、^着払《ちゃくばら》いですね。^では、お預《あず》かりします。','好的，收件人付款。那包裹我收下了。'],own:/元払|着払/,words:/元払い|着払い|もとばらい|ちゃくばらい|元原い|本払い|払います|今|いま|相手|向こう|私/g},
{id:'point',on:['bento','coffee'],name:'集點卡',q:()=>['ポイントカードは、^お持《も》ちですか。','有集點卡嗎？'],easy:()=>['カード、^ありますか。','有卡嗎？'],
 want:m=>m.point,wantZh:m=>m.point?'有集點卡':'沒有集點卡',heard:v=>v?'你有集點卡':'你沒有集點卡',best:m=>m.point?['はい、あります。','有。']:['いいえ、持《も》っていません。','沒有。'],
 sop:[['いいえ、持《も》っていません。','沒有。','沒有卡'],['ないです。','沒有。','沒有卡，更口語'],['はい、あります。','有。','有卡']],
 read:n=>yesNo(n,/あります|持ってます|持っています|もっています|もってます|これ/,/ありません|ない|持ってません|持っていません|もっていません|もってません|忘れ|わすれ|なし/),
 ok:v=>v?['はい、^お預《あず》かりします。','好的，跟您收卡。']:['失礼《しつれい》しました。','不好意思。'],own:/ぽいんと/,words:/ぽいんとかーど|ぽいんと|かーど|持って|もって|あります|ありません|ない|います|いません|忘れました|今日/g},
{id:'heat',on:['bento'],name:'便當要不要加熱',q:()=>['お弁当《べんとう》は、^温《あたた》めますか。','便當要加熱嗎？'],easy:()=>['お弁当《べんとう》、^チンしますか。','便當要微波嗎？'],
 want:m=>m.heat,wantZh:m=>m.heat?'便當要加熱':'便當不要加熱',heard:v=>v?'便當要加熱':'便當不要加熱',best:m=>m.heat?['はい、お願《ねが》いします。','好，麻煩你。']:['いいえ、そのままで大丈夫《だいじょうぶ》です。','不用，這樣就好。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','要加熱'],['温《あたた》めてください。','請幫我加熱。','要加熱'],['いいえ、そのままで大丈夫《だいじょうぶ》です。','不用，這樣就好。','不要加熱']],
 read:n=>yesNo(n,/(温|暖|あたた)め?(て|ます)|ちんして|ちんお願い/,/そのまま|(温|暖|あたた)め(ない|なくて|ません)/),
 ok:v=>v?['はい、^温《あたた》めますね。','好的，幫您加熱。']:['はい、^このまま、お入《い》れします。','好的，直接幫您裝。'],own:/温め|暖め|あたため|そのまま/,words:/お?弁当|べんとう|そのまま|温め|暖め|あたため|ちん|して|ない|なくて|いい/g},
{id:'hashi',on:['bento'],name:'筷子幾雙',q:()=>['お箸《はし》は、^何膳《なんぜん》お付《つ》けしますか。','筷子要附幾雙？'],easy:()=>['お箸《はし》、^いくつ、いりますか。','筷子要幾雙？'],
 want:m=>m.hashi,wantZh:m=>m.hashi?`筷子 ${m.hashi} 雙`:'不要筷子',heard:v=>v?`筷子 ${v} 雙`:'不要筷子',best:m=>m.hashi?[`${ZEN[m.hashi]}、お願《ねが》いします。`,`麻煩給我${m.hashi===1?'一':'兩'}雙。`]:['お箸《はし》は、大丈夫《だいじょうぶ》です。','不用筷子。'],
 sop:[['一膳《いちぜん》、お願《ねが》いします。','麻煩給我一雙。','筷子的單位是膳'],['二膳《にぜん》、お願《ねが》いします。','麻煩給我兩雙。',''],['お箸《はし》は、大丈夫《だいじょうぶ》です。','不用筷子。','不需要']],
 read(n){const c=count(n);if(c)return{v:c};const r=yesNo(n,/箸|はし|橋/,/$^/);return r?.v===true?{ask:['はい。^何膳《なんぜん》ですか。','好的，幾雙呢？']}:r?.v===false?{v:0}:r},
 ok:v=>v===1||v===2?['はい、^'+ZEN[v]+'ですね。',`好的，${v===1?'一':'兩'}雙。`]:['はい、^かしこまりました。','好的，知道了。'],own:/箸|膳/,words:/お?箸|おはし|はし|橋|膳|ぜん|以前|二前|本|つ|個|\d+|[一二三四五]/g},
{id:'snack',on:['bento','coffee'],name:'加點櫃台的熱食',q:()=>['以上《いじょう》で、^よろしいですか。','這樣就好了嗎？'],easy:()=>['これで、^全部《ぜんぶ》ですか。','這些就是全部嗎？'],
 want:m=>m.snack,wantZh:m=>m.snack?`加點${HOT[m.snack.k][1]} ${m.snack.c} 個`:'沒有要加點',heard:v=>v?`加點${HOT[v.k][1]} ${v.c} 個`:'沒有要加點',best:m=>m.snack?[`あと、${hot(m.snack.k,m.snack.c)}ください。`,`還要${m.snack.c===1?'一':'兩'}個${HOT[m.snack.k][1]}。`]:['はい、以上《いじょう》です。','對，就這些。'],
 sop:[['あと、肉《にく》まんを一《ひと》つください。','還要一個肉包。','想加點'],['からあげもお願《ねが》いします。','也要炸雞塊。','店員會再問要幾個'],['はい、以上《いじょう》です。','對，就這些。','沒有要加點']],
 vary:'櫃台的熱食有肉《にく》まん、からあげ、コロッケ。數量說一《ひと》つ、二《ふた》つ。',
 read(n,p){const b=buy(n,p);if(b)return b;if(/いいえ|いえ|まだ|待って/.test(n)&&!/大丈夫|結構/.test(n))return{ask:['はい、^何《なに》になさいますか。','好的，您要什麼呢？']};return/はい|ええ|以上|異常|いじょう|大丈夫|だいじょうぶ|それだけ|これだけ|全部|結構|お願い/.test(n)?{v:null}:null},
 ok:(v,m)=>/soldout|mishear/.test(m.twist)&&v?['','']:v?[`はい、^${HOT[v.k][0]}を、^${N[v.c]?N[v.c]+'ですね。':'かしこまりました。'}`,`好的，${HOT[v.k][1]}${v.c===1?'一':v.c===2?'兩':v.c}個。`]:['はい、^かしこまりました。','好的，知道了。'],own:/肉まん|にくまん|からあげ|唐揚げ|ころっけ/,words:/肉まん|にくまん|からあげ|唐揚げ?|空揚げ?|から揚げ?|ころっけ|以上|異常|いじょう|それ|これ|だけ|全部|ひとつ|ふたつ|つ|個|こ|\d+|[一二三四五]|追加|ほか/g},
{id:'soldout',on:['bento','coffee'],twist:1,when:(m,log)=>m.twist==='soldout'&&log.snack?.v,name:'你點的賣完了',q:(m,log)=>[`${sorry}^${HOT[log.snack.v.k][0]}は、^売《う》り切《き》れなんです。`,`不好意思，${HOT[log.snack.v.k][1]}賣完了。`],easy:()=>['ほかのものは、^いかがですか。','要不要換別的？'],
 want:()=>undefined,wantZh:()=>'改點別的，或說不用了',heard:()=>'',best:(m,log)=>{const k=Object.keys(HOT).find(k=>k!==(log.snack?.v?.k||'niku'));return[`じゃあ、${hot(k,1)}ください。`,`那給我一個${HOT[k][1]}。`]},
 sop:[['じゃあ、コロッケを一《ひと》つください。','那給我一個可樂餅。','改點別的'],['じゃあ、大丈夫《だいじょうぶ》です。','那不用了。','不買了']],
 read(n,p,log){const b=buy(n,p,log?.snack?.v?.k);if(b)return b;if(/大丈夫|だいじょうぶ|いいです|結構|いらない|いりません|いいえ|やめ/.test(n))return{v:null};return/はい|お願い|ほか/.test(n)?{ask:['はい、^何《なに》になさいますか。','好的，您要什麼呢？']}:null},
 ok:v=>v?[`はい、^${HOT[v.k][0]}を、^${N[v.c]?N[v.c]+'ですね。':'かしこまりました。'}`,`好的，${HOT[v.k][1]}${v.c===1?'一':v.c===2?'兩':v.c}個。`]:['はい、^かしこまりました。','好的，知道了。'],own:/$^/,words:/肉まん|にくまん|からあげ|唐揚げ?|空揚げ?|から揚げ?|ころっけ|それなら|それ|ひとつ|ふたつ|つ|個|こ|\d+|[一二三四五]|やめます|やめて|おきます/g},
{id:'mishear',on:['bento','coffee'],twist:1,when:(m,log)=>m.twist==='mishear'&&log.snack?.v,name:'店員聽錯數量',q:(m,log)=>{const{k,c}=log.snack.v,x=c===2?1:2;return[`${HOT[k][0]}を、^${N[x]}ですね。`,`${HOT[k][1]}${x===1?'一':'兩'}個對吧？`]},easy:()=>['いくつですか。','幾個呢？'],
 want:(m,log)=>log.snack.v.c,wantZh:(m,log)=>`${log.snack.v.c} 個，跟店員說數量不對`,heard:v=>`${v} 個`,best:(m,log)=>[`いいえ、${N[log.snack.v.c]||N[1]}です。`,`不是，是${log.snack.v.c===1?'一':'兩'}個。`],
 sop:[['いいえ、一《ひと》つです。','不是，是一個。','直接說對的數量'],['すみません、一《ひと》つでお願《ねが》いします。','不好意思，麻煩一個就好。','客氣一點']],
 read(n,p,log){const c=count(n);if(c)return{v:c};if(/いいえ|いえ|違|ちが|^いや/.test(n))return{ask:['失礼《しつれい》しました。^いくつですか。','不好意思，幾個呢？']};return/はい|ええ|そうです|お願い|大丈夫/.test(n)?{v:log?.snack?.v?.c===2?1:2}:null},
 ok:v=>[N[v]?`はい、^${N[v]}ですね。`:'はい、^かしこまりました。',N[v]?`好的，${['','一','兩','三'][v]}個。`:'好的，知道了。'],own:/$^/,words:/肉まん|にくまん|からあげ|唐揚げ?|ころっけ|違います|ちがいます|違う|ちがう|そうです|ひとつ|ふたつ|つ|個|こ|\d+|[一二三四五]/g},
{id:'karashi',on:['bento','coffee'],when:(m,log)=>lastHot(log)==='niku',name:'肉包要不要黃芥末',q:()=>['からしは、^お付《つ》けしますか。','要附黃芥末嗎？'],easy:()=>['からし、^いりますか。','要黃芥末嗎？'],
 want:m=>m.karashi,wantZh:m=>m.karashi?'肉包要黃芥末':'肉包不要黃芥末',heard:v=>v?'要黃芥末':'不要黃芥末',best:m=>m.karashi?['はい、ください。','好，請給我。']:['いいえ、いりません。','不用。'],
 sop:[['はい、ください。','好，請給我。','要'],['いいえ、いりません。','不用。','不需要']],
 read:n=>yesNo(n,/付けて|つけて|多め/,/$^/),ok:v=>v?['はい、^お付《つ》けします。','好的，幫您附上。']:['はい、^かしこまりました。','好的，知道了。'],own:/からし|辛子/,words:/からし|辛子|付けて|つけて|多め|ひとつ|ふたつ|つ|\d+|[一二]/g},
{id:'bag',on:['bento'],name:'要不要袋子',q:()=>['レジ袋《ぶくろ》は、^ご利用《りよう》ですか。','需要袋子嗎？'],easy:()=>['袋《ふくろ》、^いりますか。','要袋子嗎？'],
 want:m=>m.bag,wantZh:m=>m.bag?'要袋子':'不要袋子',heard:v=>v?'要袋子':'不要袋子',best:m=>m.bag?['はい、一枚《いちまい》お願《ねが》いします。','好，麻煩給我一個。']:['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。'],
 sop:[['はい、一枚《いちまい》お願《ねが》いします。','好，麻煩給我一個。','要買袋子'],['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。','不需要'],['袋《ふくろ》は持《も》っています。','我有帶袋子。','自己有帶']],
 read:n=>yesNo(n,/[一1]枚|いちまい|小さい|大きい|利用します/,/持って|もって|あります/),
 ok:v=>v?['はい、^袋《ふくろ》に、お入《い》れしますね。','好的，幫您裝進袋子。']:['ありがとうございます。^では、このままで。','謝謝，那就這樣給您。'],own:/袋|ふくろ|えこばっぐ/,words:/れじ袋|袋|ふくろ|えこばっぐ|まいばっぐ|持って|もって|います|きました|あります|枚|まい|\d+|[一二三]|小さい|大きい|利用|します/g},
{id:'size',on:['bento'],when:(m,log)=>log.bag?.v===true,name:'袋子大小',q:()=>['大《おお》きい袋《ふくろ》と、^小《ちい》さい袋《ふくろ》、^どちらにしますか。','大袋子跟小袋子，要哪一種？'],easy:()=>['大《おお》きいのですか。^小《ちい》さいのですか。','大的嗎？小的嗎？'],
 want:m=>m.size,wantZh:m=>m.size==='big'?'袋子要大的':'袋子要小的',heard:v=>v==='big'?'大袋子':'小袋子',best:m=>m.size==='big'?['大《おお》きいのをお願《ねが》いします。','麻煩給我大的。']:['小《ちい》さいのをお願《ねが》いします。','麻煩給我小的。'],
 sop:[['大《おお》きいのをお願《ねが》いします。','麻煩給我大的。','の 代表「袋子」'],['小《ちい》さいのをお願《ねが》いします。','麻煩給我小的。','']],
 read:n=>{const b=/大き|おおき|大/.test(n.replace(/大丈夫/g,'')),c=/小さ|ちいさ|小/.test(n);return b!==c?{v:b?'big':'small'}:/はい|どちら|どっち|お願い|大丈夫/.test(n)?{ask:['大《おお》きいのですか。^小《ちい》さいのですか。','大的嗎？小的嗎？']}:null},
 ok:()=>['はい、^かしこまりました。','好的，知道了。'],own:/$^/,words:/大きい|おおきい|小さい|ちいさい|袋|ふくろ|ほう|方|さいず|どちらでも|どっちでも|いい/g},
{id:'pay',when:(m,log)=>m.route!=='parcel'||log.p_slip?.v!=='chaku',name:'怎麼付錢',q:()=>['お支払《しはら》いは、^どうなさいますか。','您要怎麼付款？'],easy:()=>['カードですか。^現金《げんきん》ですか。','刷卡嗎？付現嗎？'],
 want:m=>m.pay,wantZh:m=>`用${PAY[m.pay][1]}付錢`,heard:v=>`用${{...PAY,qr:['',' PayPay ']}[v][1]}付錢`,best:m=>[`${PAY[m.pay][0]}でお願《ねが》いします。`,`麻煩用${PAY[m.pay][1]}。`],
 sop:[['カードでお願《ねが》いします。','麻煩刷卡。','信用卡'],['現金《げんきん》でお願《ねが》いします。','麻煩付現。','現金'],['スイカでお願《ねが》いします。','麻煩用 Suica。','交通卡']],
 read(n){if(/ぽいんと/.test(n))return null;const v=/すいか|西瓜|suica|交通系|いこか|icoca|ぱすも|pasmo/.test(n)?'suica':/現金|げんきん|元気ん|お金|きゃっしゅ(?!れす)/.test(n)?'cash':/ぺいぺい|paypay/.test(n)?'qr':/かーど|くれじっと|くれか|びざ|visa/.test(n)?'card':'';return v?{v}:/はい|お願い|これ/.test(n)?{ask:['ええと、^カードですか。^現金《げんきん》ですか。','呃，刷卡嗎？還是付現？'],weak:1}:null},
 ok:(v,m)=>m.twist==='cashonly'&&v!=='cash'||m.twist==='short'&&v==='suica'?['','']:{card:['はい、^カードですね。^こちらに、お願《ねが》いします。','好的，刷卡。請放這邊。'],cash:['はい、^現金《げんきん》ですね。^ちょうど、お預《あず》かりします。','好的，付現。收您剛好的金額。'],suica:['はい、^こちらに、^タッチをお願《ねが》いします。','好的，請在這邊感應。'],qr:['はい、^ペイペイですね。','好的，PayPay。']}[v],own:/かーど|現金|くれじっと|すいか|suica/,words:/かーど|くれじっと|現金|げんきん|すいか|西瓜|suica|交通系|ぺいぺい|paypay|払い|払います|支払い|使えますか|これ|\w+/g},
{id:'cashonly',twist:1,when:(m,log)=>m.twist==='cashonly'&&log.pay&&log.pay.v!=='cash',name:'今天只能付現',q:()=>[`${sorry}^今《いま》、機械《きかい》が故障《こしょう》していて、^現金《げんきん》しか、使《つか》えないんです。`,'不好意思，現在機器故障，只能付現金。'],easy:()=>['現金《げんきん》、^ありますか。','有現金嗎？'],
 want:()=>undefined,wantZh:()=>'改付現金',heard:()=>'',best:()=>['じゃあ、現金《げんきん》でお願《ねが》いします。','那麻煩付現。'],
 sop:[['じゃあ、現金《げんきん》でお願《ねが》いします。','那麻煩付現。','改付現金'],['はい、わかりました。','好，我知道了。','簡短回答']],
 read:n=>/現金|げんきん|お金|きゃっしゅ|わかりました|分かりました|大丈夫|あります|はい|了解/.test(n)?{v:'cash'}:/かーど|すいか|suica|ぺいぺい/.test(n)?{ask:['すみません。^現金《げんきん》だけなんです。','不好意思，只能付現。']}:null,
 ok:()=>['ありがとうございます。^ちょうど、お預《あず》かりします。','謝謝。收您剛好的金額。'],own:/$^/,words:/現金|げんきん|お金|払います|払い|あります|わかりました|分かりました|それなら/g},
{id:'short',twist:1,when:(m,log)=>m.twist==='short'&&log.pay?.v==='suica',name:'Suica 餘額不夠',q:()=>[`${sorry}^残高《ざんだか》が、^足《た》りないんです。`,'不好意思，餘額不夠。'],easy:()=>['お金《かね》が、^足《た》りません。^チャージしますか。','錢不夠，要儲值嗎？'],
 want:()=>undefined,wantZh:()=>'請店員儲值，或改用別的付',heard:()=>'',best:()=>['じゃあ、チャージをお願《ねが》いします。','那麻煩幫我儲值。'],
 sop:[['じゃあ、チャージをお願《ねが》いします。','那麻煩幫我儲值。','店員會問要儲多少'],['じゃあ、現金《げんきん》で払《はら》います。','那我付現。','改付現金'],['カードでもいいですか。','可以刷卡嗎？','改刷卡']],
 read:n=>/ちゃーじ|入金/.test(n)?{v:'charge'}:/現金|げんきん|お金/.test(n)?{v:'cash'}:/かーど|くれじっと/.test(n)?{v:'card'}:/^はい|お願い/.test(n)?{v:'charge'}:/いいえ|大丈夫|やめ/.test(n)?{ask:['お支払《しはら》いは、^どうしますか。','那您要怎麼付呢？']}:null,
 ok:v=>({charge:['はい、^チャージですね。','好的，儲值。'],cash:['はい、^現金《げんきん》ですね。^ちょうど、お預《あず》かりします。','好的，付現。收您剛好的金額。'],card:['はい、^カードですね。^こちらに、お願《ねが》いします。','好的，刷卡。請放這邊。']})[v],own:/$^/,words:/ちゃーじ|入金|現金|げんきん|かーど|くれじっと|お金|払います|払い|でも|いい|それなら|して/g},
{id:'charge',twist:'short',when:(m,log)=>log.short?.v==='charge',name:'儲值多少',open:m=>`你想儲值 ${YEN[m.yen][1]}。`,q:()=>['いくら、^チャージしますか。','要儲值多少？'],easy:()=>['千円《せんえん》ですか。^二千円《にせんえん》ですか。','1000 圓嗎？2000 圓嗎？'],
 want:m=>m.yen,wantZh:m=>`儲值 ${YEN[m.yen][1]}`,heard:v=>`儲值 ${v} 圓`,best:m=>[`${YEN[m.yen][0]}、お願《ねが》いします。`,`麻煩儲 ${YEN[m.yen][1]}。`],
 sop:[['千円《せんえん》、お願《ねが》いします。','麻煩儲 1000 圓。',''],['二千円《にせんえん》、お願《ねが》いします。','麻煩儲 2000 圓。',''],['三千円《さんぜんえん》、お願《ねが》いします。','麻煩儲 3000 圓。','三千念 さんぜん']],
 read(n){const d=n.match(/\d+/),v=/一万|いちまん|1万/.test(n)?10000:/五千|ごせん|5千/.test(n)?5000:/三千|さんぜん|3千/.test(n)?3000:/二千|にせん|2千/.test(n)?2000:/千|せんえん/.test(n)?1000:d?+d[0]:0;return v>=100?{v}:/はい|お願い/.test(n)?{ask:['いくら、^チャージしますか。','要儲值多少？']}:null},
 ok:v=>[`はい、^${YEN[v]?YEN[v][0]+'ですね。':'かしこまりました。'}^もう一度《いちど》、^タッチをお願《ねが》いします。`,`好的${YEN[v]?`，${YEN[v][1]}`:''}。請再感應一次。`],own:/$^/,words:/[一二三五千万]+円?|いち|に|さん|せん|ぜん|えん|円|\d+|ちゃーじ|だけ|して/g},
{id:'rec',when:(m,log)=>m.route!=='parcel'||log.p_slip?.v!=='chaku',name:'要不要收據',q:()=>['レシートは、^ご利用《りよう》ですか。','需要收據嗎？'],easy:()=>['レシート、^いりますか。','要收據嗎？'],
 want:m=>m.rec,wantZh:m=>m.rec?'要收據':'不要收據',heard:v=>v?'要收據':'不要收據',best:m=>m.rec?['はい、お願《ねが》いします。','好，麻煩你。']:['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','要收據'],['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。','不需要'],['レシートはいりません。','不需要收據。','說得更清楚']],
 read:n=>yesNo(n,/もらいます/,/捨てて/),ok:v=>v?['はい、^こちら、レシートです。','好的，這是您的收據。']:['はい、^かしこまりました。','好的，知道了。'],own:/れしーと|領収書/,words:/れしーと|領収書|もらいます|捨てて/g},
{id:'howto',first:1,on:['coffee'],name:'會不會用咖啡機',q:()=>['こちら、^カップです。^機械《きかい》の使《つか》い方《かた》は、^わかりますか。','這是您的杯子。您知道機器怎麼用嗎？'],easy:()=>['コーヒーの機械《きかい》、^わかりますか。','咖啡機會用嗎？'],
 want:m=>m.know,wantZh:m=>m.know?'會用咖啡機':'不會用咖啡機，請店員教',heard:v=>v?'你會用咖啡機':'你不會用咖啡機',best:m=>m.know?['はい、わかります。','會，我知道。']:['いいえ、教《おし》えてください。','不會，請教我。'],
 sop:[['はい、わかります。','會，我知道。','會用'],['いいえ、教《おし》えてください。','不會，請教我。','不會用'],['初《はじ》めてなので、わかりません。','我第一次用，不會。','說明原因']],
 read:n=>/教えて|おしえて|わかりません|分かりません|わからない|分からない|初めて|はじめて|いいえ|いえ/.test(n)?{v:false}:/わかります|分かります|わかる|はい|大丈夫|知って/.test(n)?{v:true}:null,
 ok:v=>v?['はい、^機械《きかい》は、^あちらです。','好的，機器在那邊。']:['カップを置《お》いて、^ボタンを押《お》すだけです。','放好杯子，按按鈕就好。'],own:/$^/,words:/教えて|おしえて|わかりません|分かりません|わからない|分からない|わかります|分かります|初めて|はじめて|なので|使い方|つかいかた|機械|知って|います/g},
{id:'bye',name:'離開前道謝',q:()=>['ありがとうございました。^また、お越《こ》しくださいませ。','謝謝光臨，歡迎再來。'],easy:()=>['お気《き》をつけて。','路上小心。'],
 want:()=>undefined,wantZh:()=>'跟店員道謝',heard:()=>'',best:()=>['ありがとうございます。','謝謝。'],
 sop:[['ありがとうございます。','謝謝。','最常用'],['どうも。','謝啦。','輕鬆一點，點個頭就好']],
 read:n=>/ありがと|有難|有り難|どうも|お世話|失礼します|また来|さようなら|お疲れ/.test(n)?{v:1}:null,ok:()=>['',''],own:/ありがとう/,words:/ありがとうございました|ありがとうございます|ありがとう|どうも|また|来ます|ございます/g}],
scene:konbiniGuestScene,thing:k=>THING[k],spot:k=>k==='beer'?'drink':k,
mumble:['ここには、ありません。','這裡沒有。']});

/* 場景：進門 → 找東西 → 櫃台。店員在櫃台後面（x 1.98）面向你，微波爐在店員背後，熱食櫃在你的左手邊，付款機在右手邊。
   櫃台上有什麼看 sv（已經做過的事）和 log（你的回答），lay() 一次擺好；跳過、減少動態時也是呼叫它 */
function konbiniGuestScene(m){
 const{gd,out,cat,ten,lab,TIME,drawCk}=konbiniScene();cat.visible=ten.visible=false;
 const grp=(x,y,z,p=S)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g},TOP=.955,GZ=.42,SX=1.98,FRONT=-Math.PI/2,ST='#b9c2cd',DK='#33404a',ofK=k=>S.children.filter(o=>o.userData.k===k);
 const see=(h,o)=>new T.MeshStandardMaterial({color:col(h),transparent:true,opacity:o,roughness:.06,depthWrite:false});
 // ── 天氣：蓋在雪夜的前面，時鐘和燈光跟著變
 const sky=m?.sky||'night',DAY=Stage.DAY[sky],town=Stage.town(sky),FW=gd[0].parent;
 pic(15,4.2,tex(2400,672,(g,w,h)=>[0,1,2].forEach(()=>{town(g,800,h);g.translate(800,0)})),1.5,1.75,-2.9,FW,1);box(15,.05,3.0,DAY.g,1.5,-.028,-1.72,FW,.004).castShadow=false;
 const wet=sky==='rain'?[Stage.rain(FW,1.26,1.55,-.35,1.7,1.4),Stage.rain(FW,-.4,1.1,-.45,1.2,2.1)]:[];
 TIME[1]={noon:[12,20],dusk:[5,10],night:[7,45],rain:[2,35]}[sky];G.tm=1;drawCk();
 const LT={noon:['#fbfdff',.56,'#fff6e2',.42,1.1,'#fff4d8'],dusk:['#fff0dc',.46,'#ffd0a0',.36,.9,'#ffb878'],night:['#eef2ff',.42,'#cfe0ff',.28,.6,'#ffd9a0'],rain:['#e8eff5',.46,'#d5e0ea',.3,.6,'#d8e4ee']}[sky];
 S.children.forEach(o=>{if(o.isHemisphereLight){o.color=col(LT[0]);o.intensity=LT[1]}if(o.isDirectionalLight){o.color=col(LT[2]);o.intensity=LT[3]}});out.color=col(LT[5]);
 // ── 店員
 const SF=STAFF[m?.staff||0],p=person({...SF.look,top:'#3f9a6a',trim:'#ec8a3c'});p.g.position.set(SX,0,GZ);p.g.rotation.y=FRONT;p.g.scale.setScalar(SF.tall||1);S.add(p.g);
 // ── 櫃台：收銀機往右移、抽獎箱往左移，中間空出來放東西
 ofK('reji').filter(o=>o!==ten).forEach(o=>{o.position.z=1.04;o.rotation.y=FRONT-.25});ofK('oden').forEach(o=>o.visible=false);ofK('kuji').forEach(o=>{o.position.set(1.52,TOP,-.38);o.rotation.y=FRONT;o.scale.setScalar(.86)});
 // 熱食櫃：food 裡的東西會被夾走
 const c=grp(1.5,TOP,-.03);c.rotation.y=FRONT;c.scale.x=.84;const food={niku:[],kara:[],koro:[]};
 box(.5,.05,.34,DK,0,.025,0,c,.01);box(.5,.04,.34,'#d8503d',0,.45,0,c,.01);[-.24,.24].forEach(x=>[-.16,.16].forEach(z=>box(.015,.4,.015,ST,x,.24,z,c,.003)));box(.47,.012,.3,'#e8edf0',0,.24,0,c,.003);
 box(.48,.39,.31,see('#fff3d8',.14),0,.24,0,c,.004).castShadow=false;
 [-.16,-.04].forEach(x=>[-.06,.06].forEach(z=>food.niku.push(ball(.045,'#fff6e8',x,.085,z,c,1,.75,1))));[.08,.18].forEach(x=>[-.07,.05].forEach(z=>food.kara.push(ball(.036,'#b8692c',x,.08,z,c,1.1,.8,1))));[-.16,-.05,.06,.17].forEach(x=>food.koro.push(ball(.048,'#c98438',x,.27,.02,c,.95,.5,1.35)));lab(.44,.075,'あったか～い','#fff','#d8503d',0,.45,.173,c);
 // 微波爐：背後的矮櫃上
 const mw=grp(2.24,.975,.72);mw.rotation.y=FRONT;box(.36,.25,.24,'#e9ecef',0,.125,0,mw,.012);
 const lamp=glow('#2c3238'),door=grp(.17,.125,.122,mw);box(.25,.21,.014,'#cfd5da',-.125,0,0,door,.006);{const o=pic(.2,.14,tex(8,8,g=>{g.fillStyle='#fff';g.fillRect(0,0,8,8)}),-.12,0,.009,door,1);o.material=lamp}box(.012,.15,.02,DK,-.232,0,.014,door,.004);
 box(.07,.2,.012,DK,-.135,.125,.121,mw,.004);[0,1,2].forEach(i=>cyl(.009,.009,.008,ST,-.135,.06+i*.035,.13,mw).rotation.x=Math.PI/2);const led=glow('#3a4650');box(.05,.022,.004,led,-.135,.19,.129,mw,.002);
 const heatOn=b=>{lamp.color=col(b?'#ffb84a':'#2c3238');led.color=col(b?'#7dffb0':'#3a4650');dirty=1};
 // 付款機（螢幕加感應區）、放現金的盤子
 const pn=grp(1.3,TOP,.66);pn.rotation.y=FRONT-.12;box(.15,.02,.15,DK,0,.01,0,pn,.006);{const o=box(.15,.13,.016,DK,0,.1,-.045,pn,.008);o.rotation.x=-.3}
 const scr=pic(.132,.108,tex(264,216,()=>{}),0,.1015,-.0345,pn,1);scr.rotation.x=-.3;const rd=glow('#5a6b78');{const o=put(new T.TorusGeometry(.03,.004,8,28),rd,0,.022,.035,pn);o.rotation.x=Math.PI/2;o.castShadow=false}
 const PN={hi:['#24506b','いらっしゃいませ',''],scan:['#24506b','お買い上げ','ピッ'],age:['#b4412f','年齢確認','20歳以上　はい'],pay:['#2f6f4a','お支払い','カード・現金'],wait:['#24506b','処理中','…'],ok:['#2f6f4a','ありがとう','ございます'],ng:['#8a2f28','故障中','現金のみ'],low:['#8a2f28','残高不足','チャージ']};let pnow='';
 const panel=k=>{if(k===pnow)return;pnow=k;const[b,t,u]=PN[k];redraw(scr,g=>{g.fillStyle=b;g.fillRect(0,0,264,216);g.fillStyle='#fff';g.textAlign='center';const w=(s,y,z)=>{g.font=`700 ${z}px `+F;const l=g.measureText(s).width;if(l>244)g.font=`700 ${z*244/l}px `+F;g.fillText(s,132,y)};if(k==='age'){g.fillRect(20,122,224,66);w(t,82,56);g.fillStyle=b;w(u,168,34)}else{w(t,u?98:122,54);w(u,166,40)}});rd.color=col(k==='ok'?'#4dff9a':k==='ng'||k==='low'?'#ff5a48':'#7fb4d8');dirty=1};panel('hi');
 {const o=grp(1.255,TOP,.5);box(.1,.012,.15,'#3a76c4',0,.006,0,o,.004);box(.085,.006,.135,'#5f93d6',0,.012,0,o,.002)}
 // 咖啡機：左邊牆上，付完錢自己去裝
 const cm=grp(-2.16,0,.95);cm.rotation.y=Math.PI/2;ao(-2.16,.95,.5,.75);box(.72,.86,.44,'#8a5a38',0,.43,0,cm,.012);box(.76,.03,.48,'#d9b27c',0,.875,0,cm,.006);
 box(.34,.46,.24,DK,0,1.12,-.08,cm,.02);box(.34,.16,.36,DK,0,1.27,-.02,cm,.02);box(.26,.012,.16,ST,0,.897,.1,cm,.004);cyl(.014,.01,.04,ST,0,1.175,.1,cm);['S','M','L'].forEach((k,i)=>lab(.06,.06,k,'#33404a',m?.cup.s===k?'#ffd68a':'#f7f6f1',-.09+i*.09,1.29,.165,cm));lab(.5,.13,'コーヒー','#fff','#7a4a2a',0,1.52,.0,cm);
 for(let i=0;i<4;i++){cyl(.034,.027,.09,'#fff7ea',.27,.935+i*.022,-.08,cm)}box(.1,.09,.14,'#f0dcb0',-.28,.935,-.06,cm,.008);
 const flow=cyl(.004,.004,.14,'#5b3a2c',0,1.09,.1,cm);flow.castShadow=false;flow.visible=false;
 // ── 你買的東西。正面朝 +z，放在櫃台上時整組轉向你
 const goods={},make=(k,x,z,f,y=TOP)=>{const g=grp(x,y,z);g.rotation.y=FRONT;f(g);g.visible=false;goods[k]={g,at:[x,y,z]};return g};
 make('bento',1.46,.32,g=>{box(.32,.05,.23,'#2c1f28',0,.026,0,g,.012);box(.14,.02,.19,'#fff',-.075,.048,0,g,.006);ball(.012,'#d8303d',-.075,.06,0,g);box(.13,.022,.09,'#a8602c',.075,.05,-.045,g,.008);box(.055,.02,.075,'#f0c23c',.043,.05,.052,g,.006);box(.055,.02,.075,'#5a9a72',.108,.05,.052,g,.006);box(.31,.026,.22,see('#eef6fa',.22),0,.066,0,g,.01).castShadow=false;lab(.12,.055,'お弁当','#fff','#d8503d',.08,.081,.06,g).rotation.x=-Math.PI/2});
 const TH={ice:g=>{cyl(.042,.033,.07,'#f3b7c6',0,.035,0,g);cyl(.045,.045,.01,'#fff',0,.075,0,g);lab(.06,.03,'アイス','#fff','#d8503d',0,.037,.042,g)},
  mag:g=>{const o=pic(.19,.25,tex(190,250,q=>{q.fillStyle='#3a76c4';q.fillRect(0,0,190,250);q.fillStyle='#fff';q.font='700 60px '+F;q.textAlign='center';q.fillText('旅行',95,66);q.beginPath();q.arc(95,150,52,0,7);q.fill();q.fillStyle='#3f9a6a';q.beginPath();q.moveTo(50,176);q.lineTo(95,112);q.lineTo(140,176);q.fill()}),0,.0125,0,g);o.rotation.x=-Math.PI/2;box(.19,.01,.25,'#f4f0e4',0,.006,0,g,.002)},
  news:g=>{box(.2,.022,.15,'#e8e4d8',0,.011,0,g,.005);const o=pic(.19,.14,tex(380,280,q=>{q.fillStyle='#f4f0e4';q.fillRect(0,0,380,280);q.fillStyle='#222';q.font='700 80px '+F;q.fillText('新聞',18,86);q.fillStyle='#5558';for(let i=0;i<7;i++)q.fillRect(18,116+i*22,i<4?190:344,10);q.fillStyle='#8a9aa8';q.fillRect(228,24,130,160)}),0,.0235,0,g);o.rotation.x=-Math.PI/2},
  drink:g=>{cyl(.031,.031,.13,'#8fbf5a',0,.065,0,g);cyl(.014,.031,.03,'#a9d07a',0,.145,0,g);cyl(.015,.015,.018,'#fff',0,.168,0,g);cyl(.0318,.0318,.055,'#2f7a4a',0,.075,0,g);lab(.045,.04,'お茶','#fff','',0,.076,.0325,g)},
  oni:g=>{const o=put(new T.CylinderGeometry(.056,.056,.036,3),'#fdfcf6',0,.03,0,g);o.rotation.set(Math.PI/2,Math.PI,0);box(.042,.036,.04,'#22332c',0,.02,0,g,.003);box(.026,.014,.041,'#f08a5a',0,.055,0,g,.002)},
  beer:g=>{cyl(.031,.031,.112,'#e0a21b',0,.058,0,g);cyl(.028,.031,.008,ST,0,.118,0,g);cyl(.0315,.0315,.05,'#fff7ea',0,.06,0,g);lab(.045,.024,'ビール','#b4412f','',0,.06,.0325,g)}};
 // 你找的東西，找到才知道是哪一樣
 const bring=k=>{if(!goods.item)make('item',1.43,.575,TH[k]||TH.drink)};
 make('hashi',1.4,.3,g=>{[0,1].forEach(i=>{const o=grp(0,.004,i*.026,g);box(.2,.006,.02,'#fffdf4',0,0,0,o,.002);box(.05,.0065,.0205,'#d8503d',-.06,0,0,o,.002);if(i)o.userData.two=1})},TOP+.082);
 make('spoon',1.34,.6,g=>{box(.1,.005,.014,'#f3e6c4',0,.004,0,g,.002);ball(.013,'#f3e6c4',.055,.005,0,g,1.3,.3,1)});
 make('snack',1.6,.56,g=>{box(.11,.12,.07,'#fff1d2',0,.06,0,g,.012);box(.112,.02,.072,'#ec8a3c',0,.05,0,g,.004);box(.1,.03,.02,'#f3e0b8',0,.13,0,g,.006)});
 make('karashi',1.52,.65,g=>{box(.04,.005,.03,'#f2c832',0,.004,0,g,.002)});
 const sack=(w,h,d)=>g=>{const a=put(new T.CylinderGeometry(.5,.46,h,4,1,true),new T.MeshStandardMaterial({color:col('#fbfcfb'),transparent:true,opacity:.9,side:T.DoubleSide,roughness:.5}),0,h/2,0,g);a.geometry.rotateY(Math.PI/4);a.scale.set(w*1.41,1,d*1.41);a.castShadow=false;box(w*.92,.005,d*.92,'#fff',0,.004,0,g,.001);[-1,1].forEach(s=>{const o=put(new T.TorusGeometry(.032,.006,8,20,Math.PI),'#fbfcfb',0,h-.004,s*d*.46,g);o.castShadow=false;o.scale.y=1.5});lab(w*.5,w*.2,'まいど','#3f9a6a','',0,h*.55,d*.485+.004,g)};
 make('big',1.5,.37,sack(.36,.23,.24));make('small',1.5,.37,sack(.33,.17,.23));
 // 要寄的箱子：單子和易碎貼紙另外貼上去
 make('box',1.52,.42,g=>{box(.34,.2,.24,'#c99a5f',0,.1,0,g,.008);box(.345,.012,.05,'#e8d3a4',0,.199,0,g,.002);box(.05,.2,.004,'#e8d3a4',0,.1,.121,g,.001)});goods.box.g.rotation.y+=.12;
 const slip=lab(.13,.08,'お届け','#2c2548','#fff',.09,.11,.123,goods.box.g),frag=lab(.1,.06,'ワレモノ','#fff','#d8303d',-.095,.13,.124,goods.box.g);slip.visible=frag.visible=false;
 // 咖啡杯：冰的是透明杯
 const iced=m?.cup.t==='ice',brown=m?.cup.d==='latte'?'#b98a62':'#5b3a2c';let liq;
 make('cup',1.42,.5,g=>{g.scale.setScalar(1.25*({S:.9,L:1.12}[m?.cup.s]||1));if(iced){liq=cyl(.032,.026,.085,brown,0,.046,0,g);[[-.01,.03],[.012,.05],[-.006,.07],[.01,.086]].forEach(([a,b],i)=>{const o=box(.02,.02,.02,'#eaf4f8',a,b,i%2?.008:-.008,g,.003);o.rotation.set(i,i*2,0)});const o=cyl(.036,.028,.1,see('#e8f4fa',.3),0,.05,0,g);o.castShadow=false}else{cyl(.036,.028,.1,'#fff7ea',0,.05,0,g,1).material.side=T.DoubleSide;cyl(.028,.027,.004,'#fff7ea',0,.004,0,g);liq=cyl(.0335,.0335,.003,brown,0,.088,0,g);cyl(.0352,.0318,.045,'#c8643c',0,.052,0,g,1)}liq.visible=false});
 // 付錢的東西、收據
 make('cash',1.255,.5,g=>{[0,1].forEach(i=>box(.15,.003,.07,i?'#cfe0c4':'#e3dcc0',i*.01,.014+i*.004,i*.007,g,.001));cyl(.011,.011,.004,'#d9b25a',.04,.024,.015,g)});make('paper',1.3,.52,g=>{box(.07,.002,.15,'#fffdf4',0,.014,0,g,.001);for(let i=0;i<5;i++)box(i%2?.04:.052,.0006,.006,'#8a8f98',0,.0155,-.05+i*.02,g,.0002)});
 make('point',1.255,.5,g=>box(.085,.004,.054,'#e8a92e',0,.014,0,g,.001));make('card',1.3,.66,g=>box(.085,.004,.054,'#3f6fb0',0,.002,0,g,.001));make('suica',1.3,.66,g=>{box(.085,.004,.054,'#5aa86a',0,.002,0,g,.001);box(.085,.0045,.018,'#dfe6ea',0,.002,.01,g,.001)});make('qr',1.3,.66,g=>{box(.07,.009,.14,'#23262e',0,.004,0,g,.004);box(.062,.003,.126,'#f4f6fa',0,.009,0,g,.001);box(.042,.003,.042,'#e0483c',0,.0115,0,g,.001)});
 // 剛加熱好的熱氣
 const fog=[0,1,2].map(i=>{const o=ball(.03,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}),1.44,1.1,.26+i*.06,S);o.castShadow=false;return o});let fogT=-9;
 // ── 店員手上的東西
 const HD=f=>{const g=new T.Group();f(g);g.visible=false;g.traverse(o=>{o.castShadow=false});p.hold.add(g);return g},copy=(k,g,x,y,z,s=1)=>{const o=goods[k].g.clone();o.visible=true;o.position.set(x,y,z);o.rotation.set(0,0,0);o.scale.multiplyScalar(s);g.add(o);return o};
 const hold={bento:HD(g=>copy('bento',g,0,1.03,.38)),box:HD(g=>copy('box',g,0,.99,.41)),hashi:HD(g=>{const o=copy('hashi',g,.05,1.06,.43);o.rotation.x=.9}),snack:HD(g=>copy('snack',g,.12,1.0,.36)),spoon:HD(g=>copy('spoon',g,.04,1.06,.43)),cup:HD(g=>copy('cup',g,.0,1.0,.43)),paper:HD(g=>{const o=copy('paper',g,.03,1.06,.43);o.rotation.x=.9}),one:HD(g=>copy('small',g,0,.99,.45,.8)),two:HD(g=>{copy('big',g,-.17,.98,.35,.62);copy('small',g,.17,.98,.35,.5)}),
  gun:HD(g=>{const o=grp(.05,1.075,.43,g);o.rotation.x=.5;box(.045,.035,.09,DK,0,.02,.03,o,.01);box(.026,.075,.03,DK,0,-.02,-.01,o,.008);box(.036,.02,.006,'#d8303d',0,.02,.077,o,.002)}),tong:HD(g=>[-1,1].forEach(s=>{const o=box(.008,.008,.17,ST,-.05+s*.014,1.03,.47,g,.002);o.rotation.y=s*.08})),
  pad:HD(g=>{const o=box(.1,.012,.14,'#7a5a45',-.03,1.085,.27,g,.004);o.rotation.x=.45;const q=box(.088,.006,.125,'#fffdf4',-.03,1.093,.267,g,.002);q.rotation.x=.45}),pen:HD(g=>{const o=cyl(.005,.004,.11,'#2f5fa8',0,0,0,g);o.rotation.set(.5,0,-.35)})};
 const bitN=HD(g=>ball(.03,'#c98438',-.05,1.02,.55,g)),beam=new T.Mesh(new T.PlaneGeometry(.12,.012),new T.MeshBasicMaterial({color:0xff2a1a,transparent:true,opacity:.85,depthWrite:false}));beam.rotation.set(-Math.PI/2,0,Math.PI/2);beam.visible=false;S.add(beam);
 // 換姿勢。還在遞東西的話（busy），先記著，遞完再換
 let last=0,busy=0,pend=null;const pose=(k,...on)=>{pend=null;busy=0;p.pose(k);Object.entries(hold).forEach(([n,o])=>o.visible=on.includes(n));bitN.visible=false;dirty=1},soon=(...a)=>{if(last<busy)pend=a;else pose(...a)};
 let moodT=0;const feel=(k,d=1.8)=>{p.mood(k);moodT=last+d};
 // ── 自己的手。held 是手上拿著的東西
 const{mine,hand,noHand,raise,fed,tick:hands}=Stage.hand();mine.fk.visible=false;const held=grp(0,-.045,-.1,mine.h);held.scale.setScalar(1/1.2);
 const grab=(k,x=0,y=0,z=0)=>{held.clear();if(k){const o=goods[k].g.clone();o.visible=true;o.position.set(x,y,z);o.rotation.set(0,0,0);o.traverse(q=>{q.castShadow=false});held.add(o)}mine.grip(k?.55:.2);dirty=1};
 const ARM=[-.5,-.34,.72],FD=[.8,-.16,-.45],near=(x,y,z)=>[[x,y,z],FD],OFF=[0,FD],reach=(o)=>hand({arm:ARM,...o});
 // ── 照順序演。橫式畫面的回答區會蓋住中間，鏡頭退後、往下看，櫃台才露得出來
 const dir=Stage.director(),{upto,move}=dir,CAM=innerWidth>innerHeight?[[0,1.5,GZ],[2,.78,GZ]]:[[.42,1.5,GZ],[2,1.15,GZ]],SHOP=[-.86,1.3,1.62],HIM=[1.6,1.05,GZ],look=(t,ms=700)=>walk(aim(CAM[0],t),ms),upv=(ms=650)=>walk(aim(...CAM),ms),sfx=k=>FX.sfx(k);
 let to=null,face=FRONT;const turnTo=(z,f=FRONT,x=SX)=>{to=[x,z];face=f},ang=()=>Math.atan2(Math.sin(face-p.g.rotation.y),Math.cos(face-p.g.rotation.y)),there=()=>!to&&Math.abs(ang())<.2;
 const sv={},V=(l,k)=>l[k]?.v,show=(k,b)=>{if(goods[k])goods[k].g.visible=!!b};let lg={};
 const hot=l=>{const o='v'in(l.soldout||{})?l.soldout.v:l.snack?.v;return o?.k?{k:o.k,c:V(l,'mishear')||o.c||1}:null};
 // 櫃台上現在該有的東西
 const lay=(l=lg)=>{lg=l;const here=sv.put&&!sv.packed&&!sv.taken,out=sv.mw&&!sv.hot;if(l.where?.v)bring(l.where.v);show('bento',here&&!out);show('item',here);show('hashi',here&&sv.hashi);goods.hashi.g.traverse(o=>{if(o.userData.two)o.visible=V(l,'hashi')>1});goods.hashi.at[1]=out?TOP:TOP+.082;
  show('spoon',here&&sv.spoon);show('snack',sv.snack&&!sv.packed&&!sv.taken);show('karashi',sv.karashi&&!sv.packed&&!sv.taken);show('big',sv.packed&&!sv.taken&&V(l,'size')==='big');show('small',sv.packed&&!sv.taken&&V(l,'size')!=='big');show('box',sv.box&&!sv.sent);slip.visible=!!sv.slip;frag.visible=!!sv.frag;show('cup',sv.cup&&!sv.taken);heatOn(out);dirty=1};
 // 停下來，全部回到該在的位置
 const settle=()=>{dir.stop();noHand();grab();Object.values(goods).forEach(o=>o.g.position.set(...o.at));['cash','paper','point','card','suica','qr'].forEach(k=>show(k,0));beam.visible=flow.visible=false;door.rotation.y=0;pose('rest');to=null;face=FRONT;p.g.position.set(SX,0,GZ);p.g.rotation.y=FRONT;lay()};
 const slide=(k,a,b,at=0,d=.5,arc=.05,end)=>{const g=goods[k].g;g.position.set(...a);g.visible=true;move(g,a,b,at,d,arc,end)};
 // 店員從櫃台下拿小東西放到你面前（不用等，一邊說話一邊放）
 const give=(k,n=k)=>{sv[k]=1;lay();if(still||dir.on())return;pose('give',...(hold[n]?[n]:[]));busy=last+1.15;show(k,0);const g=goods[k].g,at=goods[k].at;move(g,HIM,at,.45,.5,.03);g.position.set(...HIM);setTimeout(()=>{if(sv[k]&&!sv.taken&&!sv.packed){if(last<busy&&hold[n])hold[n].visible=false;lay()}},450)};
 // 你把 k 放到櫃台上
 const put1=(k,o={})=>reach({d:o.d||1.15,k:[OFF,near(1.13,1.16,.6),near(...(o.to||[1.2,1.06,.56])),OFF],start:()=>grab(k,...(o.in||[-.05,-.02,-.05])),on:[{at:.62,f:()=>{grab();slide(k,o.from||[1.27,1.0,.48],goods[k].at,0,.3,.02);sfx('soft')}}]});
 const take1=(k,o={})=>reach({d:o.d||1.1,k:[OFF,near(...(o.to||[1.2,1.08,.56])),near(1.13,1.18,.6),OFF],start:()=>grab(),on:[{at:.4,f:()=>{(o.with||[k]).forEach(q=>show(q,0));grab(k,...(o.in||[-.05,-.03,-.05]));sfx(o.s||'cloth')}}]});
 const scan=k=>[[()=>{pose('give','gun');const a=goods[k].at;move(goods[k].g,a,[a[0]+.06,a[1]+.03,a[2]*.6+GZ*.4],0,.22,0)},upto(.3)],[()=>{const q=goods[k].g.position;beam.position.set(q.x-.02,q.y+.1,q.z);beam.visible=true;sfx('key')},upto(.22)],[()=>{beam.visible=false;const a=goods[k].at,q=goods[k].g.position;move(goods[k].g,[q.x,q.y,q.z],a,0,.22,0)},upto(.26)]];
 // 等的時候轉頭看看店裡：看雜誌的人、窗外的天氣
 const glance=[[()=>{look(SHOP,1050)},upto(2.6)],[()=>upv(950),upto(.85)]];
 const pinch=(z)=>[[()=>{pose('rest');turnTo(z)},there]];
 // 每件事：[字幕, 做完的狀態, 演的段落]
 const JOB={
  put:l=>['你把東西放到櫃台，店員刷條碼。',()=>{sv.put=1},()=>[[()=>{panel('scan');pose('rest');p.look(0);put1('bento',{in:[-.09,-.02,-.08]});put1('item')},fed],...scan('bento'),...scan('item'),[()=>{sv.put=1;pose('rest')},upto(.1)]]],
  box:()=>['你把箱子放到櫃台。',()=>{sv.box=1},()=>[[()=>put1('box',{d:1.5,in:[-.12,-.1,-.12],from:[1.36,.98,.44]}),fed],[()=>{sv.box=1},upto(.1)]]],
  mw:()=>['店員把便當放進微波爐。',()=>{sv.mw=1},()=>[[()=>pose('reach'),upto(.35)],[()=>{show('bento',0);pose('carry','bento');door.rotation.y=1.5;turnTo(.66,Math.PI/2);stroll()},there],[()=>{pose('reach','bento')},upto(.35)],[()=>{pose('rest');sv.mw=1;lay();door.rotation.y=0;sfx('switch')},upto(.45)],[()=>turnTo(GZ),upto(.35)],...glance]],
  hot:()=>['叮！便當熱好了。',()=>{sv.hot=1;fogT=last},()=>[[()=>{sfx('chime');turnTo(.66,Math.PI/2)},there],[()=>{pose('reach');door.rotation.y=1.5;heatOn(0)},upto(.45)],[()=>{pose('carry','bento');turnTo(GZ);setTimeout(()=>{door.rotation.y=0;dirty=1},350)},there],[()=>{pose('reach');sv.hot=1;lay();const a=goods.bento.at;slide('bento',[1.6,1.03,.4],a,0,.35,.01);if(sv.hashi)goods.hashi.g.position.set(...goods.hashi.at);fogT=last;sfx('soft')},upto(.6)],[()=>pose('rest'),upto(.15)]]],
  snack:l=>{const h=hot(l),n=Math.min(3,h.c),a=food[h.k].filter(o=>o.visible),one=i=>[[()=>{pose('reach','snack','tong')},upto(.4)],[()=>{if(a[i])a[i].visible=false;bitN.children[0].material=food[h.k][0].material;bitN.visible=true;sfx('soft')},upto(.12)],[()=>{p.pose('give')},upto(.32)],[()=>{bitN.visible=false},upto(.08)]];return[`店員去夾${{niku:'肉包',kara:'炸雞塊',koro:'可樂餅'}[h.k]}。`,()=>{sv.snack=1;for(let i=0;i<n;i++)if(a[i])a[i].visible=false},()=>[[()=>{pose('carry','snack','tong');turnTo(-.02);look([1.8,CAM[1][1]+.01,.08],750)},there],...Array.from({length:n},(_,i)=>one(i)).flat(),[()=>{pose('carry','snack');turnTo(GZ);upv(700);sfx('paper')},there],[()=>{pose('reach');sv.snack=1;lay();slide('snack',[1.62,1.04,.44],goods.snack.at,0,.35,.01)},upto(.5)],[()=>pose('rest'),upto(.1)]]]},
  pack:l=>{const b=V(l,'size')==='big'?'big':'small',ks=['bento','item','snack','hashi','spoon','karashi'],o=goods[b];return['店員幫你裝袋。',()=>{sv.packed=1},()=>[[()=>{pose('reach');sfx('cloth');slide(b,[1.66,1.0,.42],[1.66,TOP,.42],0,.25,0)},upto(.35)],[()=>{let i=0;ks.forEach(k=>{const g=goods[k]?.g;if(!g?.visible)return;const q=[g.position.x,g.position.y,g.position.z];move(g,q,[1.66,TOP+.03,.42],i++*.3,.42,.24,()=>{g.visible=false;sfx('soft')})})},()=>!['bento','item','snack','hashi','spoon','karashi'].some(k=>goods[k]?.g.visible)],[()=>{move(o.g,[1.66,TOP,.42],o.at,0,.4,.02);p.pose('give');sfx('cloth')},upto(.5)],[()=>{sv.packed=1;lay();pose('rest')},upto(.1)]]]},
  send:()=>['店員貼上單子，把箱子收到後面。',()=>{sv.slip=sv.sent=1},()=>[[()=>{pose('reach');sv.slip=1;lay();sfx('paper')},upto(.6)],[()=>{pose('carry','box');sv.sent=1;lay();turnTo(1.3,0);stroll()},upto(.35)],[()=>look(SHOP,1000),e=>e>2.2&&there()],[()=>{pose('rest');turnTo(GZ);sfx('soft');upv(900)},e=>e>.85&&there()]]],
  copy:()=>['店員給你寄件單的收執聯。',()=>{},()=>[[()=>{pose('give','paper');receipt()},fed],[()=>pose('rest'),upto(.1)]]],
  take:l=>{const b=V(l,'size')==='big'?'big':'small',H=b==='big'?.23:.17;return[sv.packed?'你拿起袋子。':'你把東西收好。',()=>{sv.taken=1},()=>[[()=>{if(sv.packed)take1(b,{d:1.4,to:[1.27,TOP+H+.09,.5],in:[0,-H-.03,.02],s:'cloth'});else{if(sv.put){take1('bento',{in:[-.09,-.02,-.08],with:['bento','hashi']});take1('item',{with:['item','spoon']})}if(sv.snack)take1('snack',{to:[1.24,1.1,.56],with:['snack','karashi']})}},fed],[()=>{sv.taken=1;lay()},upto(.1)]]]},
  brew:l=>['你去咖啡機裝咖啡。',()=>{sv.taken=1},()=>{const C2=[[-1.2,1.42,.95],[-2.1,1.08,.95]],A2=[.5,-.34,-.72],F2=[-.8,-.16,.45],at=[-2.06,.905,.95],w=(x,y,z)=>[[x,y,z],F2],W=[0,F2],g=goods.cup.g,s=g.scale.y;return[
   [()=>{take1('cup',{to:[1.24,1.08,.56],in:[0,-.05,-.02],d:.95});if(sv.snack)take1('snack',{to:[1.24,1.1,.56],with:['snack','karashi'],d:.9})},fed],[()=>walk(aim([-.1,1.47,.62],SHOP),950),upto(1.25)],[()=>walk(aim(...C2),950),upto(.95)],
   [()=>hand({d:1,arm:A2,k:[W,w(-1.86,1.06,.88),w(-1.93,1.0,.9),W],start:()=>grab('cup',0,-.05,-.02),on:[{at:.6,f:()=>{grab();g.rotation.y=Math.PI/2;slide('cup',[-2.0,.94,.93],at,0,.2,0);sfx('soft')}}]}),fed],
   [()=>{flow.visible=true;liq.visible=true;if(iced){liq.geometry.translate(0,.0425,0);liq.position.y=.004}sfx('bubble');pour=last},upto(1.5)],[()=>{flow.visible=false;pour=0;fill(1);sfx('chime')},upto(.15)],
   [()=>hand({d:1.05,arm:A2,k:[W,w(-1.93,1.0,.9),w(-1.84,1.1,.87),W],start:()=>grab(),on:[{at:.4,f:()=>{g.visible=false;grab('cup',0,-.05,-.02)}}]}),fed],[()=>{sv.taken=1;lay();upv(1200)},upto(1.15)]]}]};
 let pour=0;const fill=k=>{if(iced)liq.scale.y=Math.max(.02,k);else{const y=.02+.068*k;liq.position.y=y;liq.scale.x=liq.scale.z=(.0275+.08*y)/.0342}};
 // 這一句之前要先做的事
 const serve=(cf,l,id)=>{lg=l;if(l.where?.v)bring(l.where.v);const k=[];if(cf.route==='parcel'&&!sv.box)k.push('box');if(l.where?.found&&!sv.put)k.push('put');if(V(l,'heat')&&!sv.mw)k.push('mw');if(hot(l)&&!sv.snack&&!/^(soldout|mishear)$/.test(id))k.push('snack');
  if(sv.mw&&!sv.hot&&/^(bag|size|pay|cashonly|rec|bye)$/.test(id))k.push('hot');if('v'in(l.size||{})&&V(l,'size')&&!sv.packed)k.push('pack');if(V(l,'p_slip')&&!sv.sent)k.push('send');if(id==='bye'&&!sv.taken)k.push(cf.route==='coffee'?'brew':cf.route==='parcel'?'copy':'take');
  if(!k.length)return null;const js=k.map(x=>JOB[x](l)),skip=()=>{dir.stop();js.forEach(j=>j[1]());if(id==='bye')sv.taken=1;settle();upv()};
  return{say:js.map(j=>j[0]).join(''),skip,play:cb=>{if(still){skip();return setTimeout(cb,300)}window.LIVE=performance.now()+9e4;busy=0;dir.play(js.flatMap(j=>j[2]()),()=>{lay();cb()})}}};
 // ── 店員問每一句時的動作
 const cue=(id,cf,l)=>{lg=l;if(last>=moodT)p.mood('smile');p.look(0);if(!dir.on())face=FRONT;
  if(/^(where|c_order|p_send|bye)$/.test(id)){p.bow();soon('rest')}else if(id==='age'){panel('age');soon('left');p.look(.45)}else if(id==='spoon')soon('give','spoon');else if(id==='heat')soon('reach');else if(id==='hashi')soon('give','hashi');else if(id==='bag')soon('give','one');else if(id==='size')soon('carry','two');
  else if(/^(c_milk|p_what|p_day|p_time|p_slip)$/.test(id))soon('write','pad','pen');else if(id==='p_frag')soon('reach');else if(id==='snack'){soon('right');p.look(-.4)}else if(id==='point')soon('give');
  else if(id==='pay'){panel('pay');soon('left');p.look(.4)}else if(id==='rec')soon('give','paper');else if(id==='charge')soon('left');else if(id==='howto'){sv.cup||give('cup');pend=['left']}else soon('rest');
  if(/^(soldout|toolate|cashonly|short)$/.test(id)){feel('sorry',2.6);p.bow()}if(id==='soldout'){food[l.snack?.v?.k]?.forEach(o=>{o.visible=false});p.look(-.4)}if(id==='cashonly')panel('ng');if(id==='short')panel('low')};
 // ── 聽懂之後的反應
 const act=(id,v,cf,l)=>{lg=l;if(id==='where'){const lf=/^(ice|mag|news)$/.test(v);pose(lf?'left':'right');p.look(lf?.55:-.55);feel('happy',2.2);return}
  if(id==='bye'){feel('happy',9);p.bow();grab();raise(1,1.6);return}if(/ありがと/.test(l[id]?.said||''))feel('happy');if(id==='mishear'){feel('sorry');p.bow()}
  if(id==='age')tap();if(id==='spoon'&&v)give('spoon');if(id==='hashi'&&v)give('hashi');if(id==='karashi'&&v)give('karashi');if(id==='p_frag'&&v){sv.frag=1;lay();if(!still){pose('reach');busy=last+.9}}
  if(id==='point'&&v)pay('point');if(id==='pay'&&!(cf.twist==='cashonly'&&v!=='cash'))pay(v,cf.twist==='short'&&v==='suica'?'low':'ok');if(id==='cashonly')pay('cash');if(id==='short'&&v!=='charge')pay(v);if(id==='charge'){pay('cash','wait');pay('suica')}if(id==='rec')v?receipt():pose('rest')};
 // 年齡確認：自己按螢幕
 const tap=()=>{if(still)return panel('scan');reach({d:1.3,k:[OFF,[[1.17,1.1,.67],[.9,-.1,-.12]],[[1.2,1.08,.665],[.9,-.1,-.12]],OFF],start:()=>grab(),on:[{at:.6,f:()=>panel('scan')}]})};
 // 付錢：卡和手機自己感應，現金和集點卡由店員收走
 const pay=(k,end='ok')=>{if(still)return void(k!=='point'&&panel(end));
  if(k==='cash'||k==='point'){const g=goods[k].g,at=goods[k].at,back=k==='point';reach({d:back?2.6:1.5,k:back?[OFF,near(1.17,1.06,.6),near(1.13,1.1,.62),near(1.13,1.1,.62),near(1.17,1.06,.6),OFF]:[OFF,near(1.17,1.06,.6),near(1.12,1.12,.62),OFF],start:()=>{grab(k,-.02,.02,-.03);soon('give')},on:[{at:back?.2:.34,f:()=>{grab();slide(k,[1.22,1.0,.52],at,0,.2,0);move(g,at,HIM,.45,.35,.03,()=>{if(!back){g.visible=false;panel(end);if(!pend&&!dir.on()&&last>=busy)p.pose('rest')}else move(g,HIM,at,.2,.35,.03)})}},...(back?[{at:.8,f:()=>{g.visible=false;grab(k,-.02,.02,-.03)}}]:[])]});return}
  reach({d:1.9,k:[OFF,[[1.18,1.06,.68],[.85,-.3,-.2]],[[1.2,1.035,.675],[.85,-.3,-.2]],[[1.2,1.035,.675],[.85,-.3,-.2]],OFF],start:()=>{grab(k,0,.02,-.03);panel('wait')},on:[{at:.7,f:()=>panel(end)}]})};
 const receipt=()=>{if(still)return;const g=goods.paper.g;reach({d:1.6,k:[OFF,near(1.17,1.08,.6),near(1.18,1.06,.58),OFF],start:()=>{grab();g.position.set(...HIM);g.visible=true;hold.paper.visible=false;move(g,HIM,goods.paper.at,.1,.5,.04)},on:[{at:.62,f:()=>{g.visible=false;grab('paper',-.02,.02,-.03)}}]})};
 // ── 別的客人：一個站在窗邊看雜誌，一個在飲料櫃前挑飲料，選好了也過來看雜誌
 const FR=[-.6,-1.33,2.75],MG=[-1.36,1.5,.75],[ga,gb]=Stage.pair().map((L,i)=>{const o=Stage.guest(L,i?.95:1);o.g.visible=o.legs.visible=true;return o});
 const zine=(o,k)=>{const g=grp(0,1.07,.33,o.hold);[-1,1].forEach(s=>{const q=box(.11,.004,.15,'#fffdf4',s*.054,0,0,g,.001);q.rotation.z=s*.16;const w=box(.112,.003,.152,k,s*.054,-.004,0,g,.001);w.rotation.z=s*.16;box(.07,.0045,.05,s>0?k:'#b9c2cd',s*.054,.0015,-.03,g,.001).rotation.z=s*.16});g.rotation.x=.55;g.traverse(q=>{q.castShadow=false});return g};
 const za=zine(ga,'#3a76c4'),zb=zine(gb,'#d87a9a'),tea=grp(.0,1.0,.42,ga.hold);TH.drink(tea);tea.traverse(q=>{q.castShadow=false});za.visible=tea.visible=false;gb.pose('carry');gb.g.position.set(-.72,0,1.52);gb.g.rotation.y=.95;ga.g.position.set(FR[0],0,FR[1]);ga.g.rotation.y=FR[2];
 let gAt=0,gNext=1e9,gSay=0;ga.at='fr';
 // 走過去看雜誌；過一陣子再走回去。你在找東西、裝咖啡時不走（鏡頭會撞到）
 const stroll=()=>{if(ga.path.length||still)return;const b=ga.at==='fr';za.visible=false;tea.visible=b;ga.pose(b?'give':'rest');ga.path=b?[[-.8,-.7],[-1.0,.5],[MG[0],MG[1]]]:[[-1.0,.5],[-.8,-.7],[FR[0],FR[1]]];ga.at=b?'mg':'fr';gNext=1e9};
 const gTick=t=>{const dt=Math.min(.05,t-gAt||0);gAt=t;let bob=0;if(t>gNext&&eye.x>-.1&&!sv.cup)stroll();
  const e=ga.path.length?0:ga.at==='fr'?FR[2]:MG[2];if(ga.path.length){const[x,z]=ga.path[0],q=ga.g.position,dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz),v=1.05*dt,a=Math.atan2(dx,dz)-ga.g.rotation.y;if(d<=v){q.x=x;q.z=z;ga.path.shift();if(!ga.path.length){tea.visible=false;za.visible=ga.at==='mg';ga.pose(za.visible?'carry':'rest');gNext=t+24+Math.random()*12}}else{q.x+=dx/d*v;q.z+=dz/d*v;ga.g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*8)}bob=Math.abs(Math.sin(t*8))*.016}
  else{const a=e-ga.g.rotation.y;ga.g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6)}
  // 挑飲料時左看右看、伸手；兩個人都在看雜誌時偶爾聊一句
  const s=t/3.4|0;if(s!==gSay){gSay=s;const both=ga.at==='mg'&&!ga.path.length;if(ga.at==='fr'&&!ga.path.length){ga.look([-.45,.4,0][s%3]);ga.pose(s%3===2?'reach':'rest')}else ga.look(both&&s%3===1?.7:0);gb.look(both&&s%3===1?-.8:0);gb.mood(both&&s%3===1?'happy':'smile')}
  const chat=ga.at==='mg'&&!ga.path.length&&s%3===1;ga.tick(t+2.3,chat&&t%3.4<1.6);gb.tick(t+4.1,chat&&t%3.4>1.8);ga.g.position.y=bob};
 // 找到東西時伸手去拿：到了那個位置、鏡頭停下來才出手
 let got=0;const pick=()=>{if(got||still)return;const s=Sim.peek();if(s.state!=='walk'||tw||!s.log.where?.v)return;got=1;bring(s.goal);const f=[-Math.sin(eye.yaw)*Math.cos(eye.pit),Math.sin(eye.pit),-Math.cos(eye.yaw)*Math.cos(eye.pit)],r=[Math.cos(eye.yaw),0,-Math.sin(eye.yaw)],at=(a,b,h)=>[eye.x+f[0]*a+r[0]*b,eye.y+f[1]*a+h,eye.z+f[2]*a+r[2]*b],d=f.map((v,i)=>v*.85-r[i]*.35);
  hand({d:1.2,arm:f.map((v,i)=>-v*.5+r[i]*.72-(i===1?.34:0)),k:[[0,d],[at(.66,.08,-.1),d],[at(.6,.1,-.12),d],[0,d]],start:()=>grab(),on:[{at:.42,f:()=>{grab('item',0,-.03,-.04)}}]})};
 const huh=lab(.2,.26,'？','#d8503d','#fff7ea',0,1.8,.05,p.g,.8);huh.visible=false;huh.material.depthTest=false;
 return{on:{gate:0},show:v=>{gd[0].position.x=-.7-.52*v.gate;gd[1].position.x=-.13+.52*v.gate;out.intensity=LT[4]+.7*v.gate},
  idle:t=>{const dt=Math.min(.05,t-last||0);last=t;let bob=0;const q=p.g.position;
   if(to){const dx=to[0]-q.x,dz=to[1]-q.z,d=Math.hypot(dx,dz),s=1.35*dt;if(d<=s){q.x=to[0];q.z=to[1];to=null}else{q.x+=dx/d*s;q.z+=dz/d*s;bob=Math.abs(Math.sin(t*9))*.014}dirty=1}
   const a=ang();if(Math.abs(a)>.004){p.g.rotation.y+=a*Math.min(1,dt*9);dirty=1}
   // 鞠躬時手會碰到櫃台，整個人往上抬一點
   p.tick(t,talkOn()&&$('who').textContent==='店員');q.y+=bob+p.up.rotation.x*.18;if(pend&&t>=busy)pose(...pend);
   dir.tick(t);hands(t);if(moodT&&t>moodT){moodT=0;p.mood('smile')}if(hold.pen.visible){const h=p.hand(1);hold.pen.position.set(h.x+.012,h.y+.045,h.z+.012)}
   if(pour)fill(Math.min(1,(t-pour)/1.5));const h=t-fogT;fog.forEach((o,i)=>{const u=(h*.55+i/3)%1,b=h<7&&goods.bento.g.visible;o.material.opacity=b?Math.sin(u*Math.PI)*.2*(1-h/7):0;o.position.y=1.03+u*.2;o.scale.setScalar(.6+u)});
   wet.forEach(f=>f(t));gTick(t);if(!sv.put&&m?.route==='bento')pick()},
  huh:b=>{huh.visible=b;moodT=0;p.mood(b?'puzzled':'smile');dirty=1},who:p.head,serve,cue,act,
  deal:(cf,l)=>{lay(l);if(gNext===1e9&&!ga.path.length&&ga.at==='fr'&&(cf.route!=='bento'||l.where?.found))gNext=last+(cf.route==='coffee'?2:18)},
  enter:[[.42,1.5,1.75],[-.1,1.38,-2]],counter:CAM,middle:[[-.05,1.5,.3],[-.22,1.35,-2]],exit:[[.42,1.5,1.2],[.36,1.4,3]],
  places:[['oni','御飯糰',[.42,1.3,-1.8]],['bento','便當',[1.7,1.3,-1.8]],['drink','飲料櫃',[-1.35,1.25,-1.55]],['copy','影印機',[-1.95,1.2,-1.1]],['news','報紙',[-2.1,.85,.02]],['mag','雜誌',[-1.26,.62,1.85]],['ice','冰淇淋',[1.66,.8,1.85]]],
  near:{oni:[[.35,1.4,-.95],[.42,1.1,-2.1]],bento:[[1.3,1.4,-.85],[1.7,1.1,-2.1]],drink:[[-1.25,1.4,-.7],[-1.45,1.2,-2]],copy:[[-.8,1.45,-.85],[-2.1,.98,-1.1]],news:[[-1.4,1.3,.05],[-2.25,.8,.02]],mag:[[-1.36,1.3,1.02],[-1.36,.6,2.0]],ice:[[1.0,1.55,1.3],[1.64,.72,1.95]]}}
}
}
