// 模擬對話：星巴克，你是客人。劇本和場景都在這裡，流程在 sim/engine.js，格式說明見 sim/konbini-guest.js。場景是一般咖啡店，不放商標
const CF={};
{
// 品名和價格：スターバックス コーヒー ジャパン 官方商品頁，2026/12 查的店內用含稅價，有大小的是最小杯
const D={fcar:['キャラメルフラペチーノ','焦糖星冰樂',/きゃらめる.*ふらぺ|ふらぺ.*きゃらめる/],fmoc:['ダークモカチップフラペチーノ','黑摩卡可可碎片星冰樂',/(だーく|もか).*ふらぺ|ふらぺ.*もか|だーくもか/],fvan:['バニラクリームフラペチーノ','香草星冰樂',/ばにら/],frap:['抹茶《まっちゃ》クリームフラペチーノ','抹茶星冰樂',/(抹茶|まっちゃ).*ふらぺ|ふらぺ.*(抹茶|まっちゃ)/],
chai:['チャイティーラテ','印度香料奶茶拿鐵',/ちゃい/],hoji:['ほうじ茶《ちゃ》ティーラテ','焙茶拿鐵',/ほうじ/],mtl:['抹茶《まっちゃ》ティーラテ','抹茶拿鐵',/抹茶|まっちゃ/],wmoc:['ホワイトモカ','白摩卡',/ほわいと/],cold:['コールドブリューコーヒー','冷萃咖啡',/こーるど/],itea:['アイスティー','冰紅茶',/あいすてぃー?$|あいすてぃー?(?!らて)/],amer:['カフェアメリカーノ','美式咖啡',/あめりか/],capp:['カプチーノ','卡布奇諾',/かぷち|かぷー/],cocoa:['ココア','可可',/ここあ/],soy:['ソイラテ','豆漿拿鐵',/そい|(豆乳|とうにゅう)らて/],macchi:['キャラメルマキアート','焦糖瑪奇朵',/まきあ|まっきあ|きゃらめる/],mocha:['カフェモカ','摩卡',/もか|もっか/],latte:['ラテ','拿鐵',/らて/],drip:['ブリュードコーヒー','黑咖啡（每日咖啡）',/ぶりゅーど|どりっぷ|こーひー|珈琲/]};
const ICE=/^f|cold|itea/;
const TP={hot:['ホット','熱'],ice:['アイス','冰']},SZ={S:['ショート','小杯'],T:['トール','中杯'],G:['グランデ','大杯'],V:['ベンティ','特大杯']};
const FOOD={cake:['チーズケーキ','起司蛋糕',/^(?!.*(ろーる|とる)).*けーき/],mroll:['抹茶《まっちゃ》ロールケーキ','抹茶蛋糕捲',/ろーるけーき|抹茶ろーる/],roll:['シナモンロール','肉桂捲',/しなもん/],waffle:['ワッフル','鬆餅',/わっふる/],quiche:['キッシュ','法式鹹派',/きっしゅ/],pie:['ソーセージパイ','香腸派',/ぱい|そーせーじ/],tort:['チキンとチーズのトルティーヤ','雞肉起司捲餅',/とるてぃ|ちきん/],scone:['スコーン','司康',/すこーん/],sand:['サンドイッチ','三明治',/さんど/],donut:['ドーナツ','甜甜圈',/どーなつ|どーなっつ/]};
const CUS={soy:['豆乳《とうにゅう》','豆漿',/豆乳|とうにゅう|投入|そい/],oat:['オーツミルク','燕麥奶',/おーつ|おーと/],low:['低脂肪《ていしぼう》ミルク','低脂牛奶',/低脂肪|ていしぼう/]};
const WH={yes:'鮮奶油照平常',more:'鮮奶油多一點',less:'鮮奶油少一點',none:'不要鮮奶油'};
const PAY={card:['カード','信用卡'],cash:['現金《げんきん》','現金'],suica:['スイカ',' Suica '],app:['アプリ',' App ']};
const YES=['はい、^かしこまりました。','好的，知道了。'],sorry='申《もう》し訳《わけ》ありません。',sorryZ='非常抱歉，',WHAT=['はい、^何《なに》になさいますか。','好的，您要什麼呢？'];
const NO=/大丈夫|だいじょうぶ|結構|けっこう|いいです|いらない|いりません|いいえ|いえ|やめ|以上|異常|いじょう|それだけ|ありません|ないです/;
const cup=v=>ICE.test(v.d)?D[v.d][0]:`${TP[v.t][0]}の${D[v.d][0]}`,cupZ=v=>ICE.test(v.d)?D[v.d][1]:TP[v.t][1]+D[v.d][1],full=v=>`${SZ[v.s][1]}${cupZ(v)}`;
const order=v=>[`${cup(v)}をトールサイズでください。`.replace('トール',SZ[v.s][0]),`請給我${full(v)}。`],yes=v=>[`はい、^${cup(v)}の、^${SZ[v.s][0]}サイズですね。`,`好的，${full(v)}。`];
const sizeOf=n=>{const z=c=>new RegExp(`(^|[^a-z])${c}($|[^a-z])`).test(n);return/しょーと|小さい|一番小/.test(n)||z('s')?'S':/べんてぃ|べんち/.test(n)?'V':/ぐらんで|大きい/.test(n)||z('l')?'G':/とーる|通る|tall|徹|普通/.test(n)||z('m')?'T':''};
// 飲料、冰熱、大小：少哪個問哪個
const drink=(n0,p)=>{const n=n0+(p?.fr&&!/ふらぺ/.test(n0)?'ふらぺちーの':''),kd=Object.keys(D).find(k=>D[k][2].test(n)),fr=/ふらぺ/.test(n)&&!kd;if(fr)return{ask:['フラペチーノは、^どれに、なさいますか。','星冰樂要哪一種呢？'],part:{fr:1,s:sizeOf(n)||p?.s}};const x={d:kd||p?.d,t:/あいす|冷たい|つめたい/.test(n)?'ice':/ほっと|hot|温かい|暖かい|あたたかい|熱い/.test(n)?'hot':p?.t,s:sizeOf(n)||p?.s};
 if(ICE.test(x.d||''))x.t='ice';if(!x.d&&!x.t&&!x.s)return null;if(!x.d)return{ask:['お飲《の》み物《もの》は、^何《なに》になさいますか。','要喝什麼呢？'],part:x};
 return!x.t?{ask:['ホットと、アイス、^どちらになさいますか。','要熱的還是冰的？'],part:x}:!x.s?{ask:['サイズは、^いかがなさいますか。','要什麼大小呢？'],part:x}:{v:{d:x.d,t:x.t,s:x.s}}};
const DW=/ぶりゅーど|ぶりゅー|こーるど|くりーむ|ばにら|だーく|ちっぷ|ちゃい|てぃー|ほうじ茶|ほうじ|ほわいと|あめりかーの|かぷちーの|ここあ|そい|豆乳|抹茶|ふらぺちーの|ふらぺ|きゃらめる|まきあーと|まっきあーと|かふぇ|もか|らて|すたーばっくす|すたば|どりっぷ|こーひー|珈琲|ほっと|hot|あいす|冷たい|温かい|暖かい|しょーと|とーる|通る|ぐらんで|べんてぃ|さいず|大きい|小さい|普通|ひとつ|もう|一つ|\d+つ?|tall|[sml]/g;
// 這次真正點到的飲料
const dk=(m,l)=>l.take?.v===true?{d:'frap',t:'ice',s:l.size?.v||'T'}:{...(l.order?.v||m.cup),...(l.mishear?.v?{s:l.mishear.v}:{})},oops=v=>({d:v.d==='latte'?'mocha':'latte',t:ICE.test(v.d)?'hot':v.t,s:v.s}),foodOf=l=>l.soldout&&l.soldout.v!==undefined?l.soldout.v:l.food?.v;
Object.assign(CF,{dk,oops,foodOf});
const pd=(l)=>l.map(([k,p,j])=>[j||(D[k]||FOOD[k])[0],(D[k]||FOOD[k])[1],`${p}円${D[k]?'〜':''}`]);
const MENU={note:'品名和價格是星巴克日本官網 2026 年 12 月的店內價（含稅），飲料是最小杯的價格，大一號約多 50 圓。',list:[
['コーヒー',pd([['drip',415],['cold',460]])],['エスプレッソ',pd([['latte',475,'スターバックスラテ'],['soy',475],['capp',475],['amer',455],['mocha',525],['wmoc',525],['macchi',550]])],['フラペチーノ',pd([['frap',565],['fmoc',565],['fcar',580],['fvan',580]])],['ティー・その他',pd([['chai',525],['mtl',525],['hoji',545,'ほうじ茶《ちゃ》＆クラシックティーラテ'],['itea',451],['cocoa',470]])],
['ペストリー',pd([['scone',280,'チョコレートチャンクスコーン'],['donut',290,'シュガードーナツ'],['waffle',290,'アメリカンワッフル'],['roll',420],['pie',390,'あらびきソーセージパイ'],['quiche',490,'ベーコンとほうれん草《そう》のキッシュ']])],['ケーキ・サンドイッチ',pd([['cake',520,'ニューヨークチーズケーキ'],['mroll',490,'抹茶《まっちゃ》米粉《こめこ》ロールケーキ'],['tort',570,'チキン＆チーズホットトルティーヤ'],['sand',660,'クラブハウス石窯《いしがま》カンパーニュサンド']])]]};
const every=Object.keys(D).flatMap(d=>ICE.test(d)?[{d,t:'ice'}]:[{d,t:'hot'},{d,t:'ice'}]);
SIMS.push({menu:MENU,extra:()=>[...every.flatMap(v=>[`${cup(v)}の、`,`${cup(v)}です。`]),...Object.values(FOOD).flatMap(x=>[`${x[0]}ですね。`,`${x[0]}は、`])],id:'cafe-guest',title:'カフェ',name:'星巴克・客人',who:'店員',voice:'voice/sim-cafe-guest.json',cast:{staff:16,me:2},credit:'四国めたん、九州そら',
routes:[{id:'store',name:'店內喝',intro:'想在店裡坐一下。點一杯飲料，看要不要配點心，再到燈下面拿飲料。'},{id:'togo',name:'外帶',intro:'買了就走。幫自己和同事點飲料，跟店員說要帶走。'},{id:'custom',name:'問推薦、客製化',intro:'不知道喝什麼，先問店員什麼受歡迎。再換牛奶、調整鮮奶油。'}],
demo:{twist:'',cup:{d:'latte',t:'hot',s:'T'},cup2:null,place:'in',mug:true,food:'scone',heat:true,cus:'soy',wh:'more',bag:false,pay:'card',rec:false,take:true},
demoLog:{order:{v:{d:'latte',t:'hot',s:'T'}},food:{v:'cake'},cus:{v:'soy'},pay:{v:'cash'},place:{v:'in'}},
probe:['はい','いいえ','ラテ','ホットのラテ','トール','アイス','フラペチーノのグランデ','チーズケーキ','スコーン','店内で','持ち帰りで','豆乳','オーツミルク','普通のミルク','ショット追加','氷少なめで','ホイップ多め','ホイップ少なめ','なしで','カード','現金','スイカ','アプリ','お願いします','どこですか','まだです','席はありますか','違います','トールです','いくらですか','ありがとう'],
mission(plays,route='store'){const half=()=>Math.random()<.5,twist=plays&&rnd(5)?pickOf({store:['crowd','mishear','soldout','nocash','wrong'],togo:['mishear','nocash','wrong'],custom:['milkout','nocash','wrong']}[route]):'',one=()=>{const d=pickOf(['latte','latte','mocha','macchi','drip','frap']);return{d,t:d==='frap'||half()?'ice':'hot',s:pickOf(['S','T','T','G'])}},rare=()=>{const d=pickOf(Object.keys(D).filter(k=>!/^(latte|mocha|macchi|drip|frap)$/.test(k)));return{d,t:ICE.test(d)||!/capp/.test(d)&&half()?'ice':'hot',s:'T'}};
 let c=Math.random()<.6?rare():one();if(route==='custom')c={d:pickOf(['latte','mocha','wmoc','chai','mtl']),t:half()?'ice':'hot',s:'T'};
 return{route,twist,skip:plays&&half()?({store:'rec',togo:'bag'})[route]||'':'',cup:c,cup2:half()?one():null,place:route==='store'?'in':route==='togo'?'out':pickOf(['in','out']),mug:Math.random()<.65,
  food:twist==='soldout'||Math.random()<.7?pickOf(Object.keys(FOOD)):null,heat:half(),cus:twist==='milkout'?pickOf(Object.keys(CUS)):pickOf([...Object.keys(CUS),'shot','none']),wh:pickOf(Object.keys(WH)),bag:half(),take:half(),pay:twist==='nocash'?'cash':pickOf(Object.keys(PAY)),rec:half()}},
steps:[
{id:'crowd',on:['store'],twist:1,name:'店裡很滿，要先占位子',q:()=>['こんにちは。^ただいま、混《こ》み合《あ》っておりますので、^先《さき》に、お席《せき》を、お取《と》りください。','您好。現在人比較多，請先找好座位。'],easy:()=>['先《さき》に、席《せき》を、とってください。','請先占位子。'],
 want:()=>undefined,wantZh:()=>'說好，或說已經占好了',heard:()=>'',best:()=>['はい、わかりました。','好，我知道了。'],
 sop:[['はい、わかりました。','好，我知道了。','先去放東西占位'],['席《せき》は、もう取《と》りました。','位子已經占好了。','占好才來排隊時']],
 read:n=>/ありますか|空いて|あいて|どこ/.test(n)?{ask:['二階《にかい》に、^お席《せき》が、ございます。','二樓有座位。']}:/わかりました|分かりました|はい|取りました|とりました|取って|とって|大丈夫|あります|了解/.test(n)?{v:1}:null,ok:()=>['ありがとうございます。','謝謝。'],own:/$^/,words:/わかりました|分かりました|席|せき|もう|取りました|とりました|取って|とって|あります|空いて|あいて|います|了解|どこ/g},
{id:'ask',menu:1,on:['custom'],name:'問什麼受歡迎',open:()=>'不知道要喝什麼。問店員什麼受歡迎。',q:()=>['こんにちは。^ご注文《ちゅうもん》は、^お決《き》まりですか。','您好。決定好要點什麼了嗎？'],easy:()=>['何《なに》を、飲《の》みますか。','要喝什麼呢？'],
 want:()=>undefined,wantZh:()=>'問店員什麼受歡迎',heard:()=>'',best:()=>['今《いま》、人気《にんき》の飲《の》み物《もの》は何《なん》ですか。','現在受歡迎的飲料是什麼？'],
 sop:[['今《いま》、人気《にんき》の飲《の》み物《もの》は何《なん》ですか。','現在受歡迎的飲料是什麼？',''],['おすすめは何《なん》ですか。','推薦什麼？','最簡短'],['甘《あま》くない飲《の》み物《もの》はありますか。','有不甜的飲料嗎？','說出自己的喜好']],
 read:n=>/人気|にんき|おすすめ|お勧め|お薦め|ありますか|おいしい|美味しい/.test(n)?{v:1}:/まだ|待って|いいえ/.test(n)?{ask:['はい、^何《なに》か、お手伝《てつだ》いしましょうか。','好的，需要幫您介紹嗎？']}:/^はい|お願い/.test(n)||drink(n)?{ask:['人気《にんき》のものも、^ご紹介《しょうかい》できますよ。','也可以幫您介紹受歡迎的喔。'],weak:1}:null,
 ok:()=>['今《いま》は、^抹茶《まっちゃ》クリームフラペチーノが、^人気《にんき》です。','現在抹茶星冰樂很受歡迎。'],own:/おすすめ|人気/,words:/おすすめ|お勧め|お薦め|人気|にんき|今|いま|飲み物|のみもの|何|なん|なに|甘くない|甘い|あまくない|あまい|冷たい|温かい|おいしい|美味しい|一番|いちばん|あります|もの/g},
{id:'take',menu:1,on:['custom'],name:'要不要點推薦的',q:()=>['いかがですか。','您覺得如何？'],easy:()=>['抹茶《まっちゃ》クリームフラペチーノに、^しますか。','要點抹茶星冰樂嗎？'],
 want:m=>m.take,wantZh:m=>m.take?'點推薦的抹茶星冰樂':'不要推薦的，改點別的',heard:v=>v?'要點抹茶星冰樂':'不點推薦的',best:m=>m.take?['じゃあ、それにします。','那就點那個。']:['すみません、ほかのものにします。','不好意思，我點別的。'],
 sop:[['じゃあ、それにします。','那就點那個。','〜にします 是「決定要〜」'],['それを一《ひと》つください。','請給我一杯那個。',''],['すみません、ほかのものにします。','不好意思，我點別的。','不想喝推薦的']],
 read:n=>/ほか|他の|別の|べつの/.test(n)?{v:false}:/それ|にします|いいですね|飲みます|飲んでみ|抹茶|ふらぺ/.test(n)&&!/いいえ|やめ/.test(n)?{v:true}:yesNo(n,/$^/,/やめ|今度/),ok:v=>v?['ありがとうございます。','謝謝。']:YES,own:/$^/,words:/くりーむ|それ|これ|ほか|他の|別の|べつの|もの|物|に?します|いいですね|いい|飲みます|飲んで|みます|抹茶|ふらぺちーの|一つ|ひとつ|1つ|やめて|おきます|今度/g},
{id:'size',menu:1,on:['custom'],when:(m,l)=>l.take?.v===true,name:'選大小',q:()=>['サイズは、^いかがなさいますか。','要什麼大小呢？'],easy:()=>['ショート、^トール、^グランデが、あります。','有小杯、中杯、大杯。'],
 want:m=>m.cup.s,wantZh:m=>`${SZ[m.cup.s][1]}（${SZ[m.cup.s][0]}）`,heard:v=>SZ[v][1],best:m=>[`${SZ[m.cup.s][0]}でお願《ねが》いします。`,`麻煩${SZ[m.cup.s][1]}。`],
 sop:[['トールでお願《ねが》いします。','麻煩中杯。',''],['一番《いちばん》小《ちい》さいサイズをください。','請給我最小的。','忘記名稱時']],vary:'小到大：ショート、トール、グランデ、ベンティ。',
 read:n=>{const v=sizeOf(n);return v?{v}:/はい|お願い/.test(n)?{ask:['ショート、^トール、^グランデが、ございます。','有小杯、中杯、大杯。']}:null},ok:v=>[`はい、^${SZ[v][0]}サイズですね。`,`好的，${SZ[v][1]}。`],own:/$^/,words:DW},
{id:'order',menu:1,when:(m,l)=>m.route!=='custom'||l.take?.v===false,name:'點飲料',open:m=>`你想喝${full(m.cup)}。`,q:(m,l)=>m.route==='custom'?WHAT:l.crowd?['ご注文《ちゅうもん》を、^お伺《うかが》いします。','請問要點什麼？']:['こんにちは。^ご注文《ちゅうもん》を、^お伺《うかが》いします。','您好，請問要點什麼？'],easy:()=>['何《なに》を、飲《の》みますか。','要喝什麼呢？'],
 want:m=>m.cup,wantZh:m=>`點${full(m.cup)}`,heard:full,best:m=>order(m.cup),
 sop:[['ホットのラテをトールサイズでください。','請給我中杯熱拿鐵。','冰熱、飲料、大小一次說完'],['アイスのカフェモカをお願《ねが》いします。','麻煩給我冰摩卡。','店員會問大小'],['キャラメルマキアートをください。','請給我焦糖瑪奇朵。','店員會問冰熱和大小']],vary:'大小由小到大：ショート、トール、グランデ、ベンティ。其他飲料看最上面的「先看菜單，學菜名」。',
 read:(n,p)=>drink(n,p)||(/まだ|待って/.test(n)?{ask:['はい、^ごゆっくり、どうぞ。^お決《き》まりですか。','好的，請慢慢看。決定好了嗎？']}:/はい|お願い|これ/.test(n)?{ask:WHAT,weak:1}:null),
 ok:(v,m)=>m.twist==='mishear'?['','']:yes(v),own:/らて|まきあーと|もか|ふらぺ|どりっぷ/,words:DW},
{id:'mishear',on:['store','togo'],twist:1,name:'店員聽錯大小',q:(m,l)=>{const v=dk(m,{order:l.order}),x=v.s==='G'?'T':'G';return[`${cup(v)}の、^${SZ[x][0]}サイズですね。`,`${SZ[x][1]}${cupZ(v)}對吧？`]},easy:()=>['サイズは、^どれですか。','是哪個大小呢？'],
 want:(m,l)=>l.order.v.s,wantZh:(m,l)=>`${SZ[l.order.v.s][1]}，跟店員說大小不對`,heard:v=>SZ[v][1],best:(m,l)=>[`いいえ、${SZ[l.order.v.s][0]}です。`,`不是，是${SZ[l.order.v.s][1]}。`],
 sop:[['いいえ、トールです。','不是，是中杯。','直接說對的'],['すみません、トールでお願《ねが》いします。','不好意思，麻煩中杯。','客氣一點']],
 read:(n,p,l)=>{const v=sizeOf(n);return v?{v}:/いいえ|いえ|違|ちが|^いや/.test(n)?{ask:['失礼《しつれい》しました。^サイズは、^どちらですか。','不好意思，請問是哪個大小？']}:/はい|ええ|そう|お願い|大丈夫/.test(n)?{v:l?.order?.v?.s==='G'?'T':'G'}:null},
 ok:v=>[`失礼《しつれい》しました。^${SZ[v][0]}サイズですね。`,`不好意思，${SZ[v][1]}。`],own:/$^/,words:new RegExp(DW.source+'|違います|ちがいます|違う|そうです|じゃなくて','g')},
{id:'more',menu:1,on:['togo'],name:'還要不要點別的',open:m=>m.cup2?`同事要${full(m.cup2)}。`:'',q:()=>['ほかに、^ご注文《ちゅうもん》は、ございますか。','還要點別的嗎？'],easy:()=>['これで、全部《ぜんぶ》ですか。','這些就是全部嗎？'],
 want:m=>m.cup2,wantZh:m=>m.cup2?`再點${full(m.cup2)}`:'沒有要再點',heard:v=>v?`再點${full(v)}`:'沒有要再點',best:m=>m.cup2?[`あと、${order(m.cup2)[0]}`,`還有，${order(m.cup2)[1]}`]:['いいえ、以上《いじょう》です。','沒有，就這些。'],
 sop:[['あと、アイスのラテをトールサイズでください。','還有，請給我中杯冰拿鐵。','あと 是「還有」'],['いいえ、以上《いじょう》です。','沒有，就這些。','點完了']],
 read:(n,p)=>drink(n,p)||(/^はい|あります|お願い/.test(n)&&!/大丈夫|以上/.test(n)?{ask:WHAT}:NO.test(n)?{v:null}:null),ok:v=>v?yes(v):YES,own:/$^/,words:new RegExp(DW.source+'|以上|異常|いじょう|それ|これ|だけ|全部|あります','g')},
{id:'cus',on:['custom'],name:'客製化',open:m=>({shot:'你想喝濃一點，多加一份濃縮咖啡。',none:'你不用客製化。'})[m.cus]||`你想把牛奶換成${CUS[m.cus][1]}。`,q:()=>['カスタマイズは、^なさいますか。','要客製化嗎？'],easy:()=>['ミルクを、変《か》えたり、^できますよ。^どうしますか。','可以換牛奶等等，要嗎？'],
 want:m=>m.cus,wantZh:m=>({shot:'加一份濃縮咖啡',none:'不用客製化'})[m.cus]||`牛奶換成${CUS[m.cus][1]}`,heard:v=>({shot:'加一份濃縮咖啡',none:'不用客製化',ice:'冰塊少一點'})[v]||`牛奶換成${CUS[v][1]}`,best:m=>m.cus==='shot'?['エスプレッソショットを追加《ついか》してください。','請加一份濃縮咖啡。']:m.cus==='none'?['いいえ、そのままで大丈夫《だいじょうぶ》です。','不用，照原本的就好。']:[`ミルクを${CUS[m.cus][0]}に変《か》えてください。`,`請把牛奶換成${CUS[m.cus][1]}。`],
 sop:[['ミルクを豆乳《とうにゅう》に変《か》えてください。','請把牛奶換成豆漿。','AをBに変える'],['エスプレッソショットを追加《ついか》してください。','請加一份濃縮咖啡。','想喝濃一點'],['氷《こおり》少《すく》なめでお願《ねが》いします。','麻煩少冰。','〜少なめ、〜多め 很好用'],['いいえ、そのままで大丈夫《だいじょうぶ》です。','不用，照原本的就好。','']],vary:'也可以換成オーツミルク、低脂肪《ていしぼう》ミルク。',
 read:n=>{const k=Object.keys(CUS).find(k=>CUS[k][2].test(n));return k?{v:k}:/しょっと|えすぷれっそ|濃い|濃く/.test(n)?{v:'shot'}:/氷|こおり/.test(n)?{v:'ice'}:/そのまま|普通/.test(n)||NO.test(n)?{v:'none'}:/はい|できますか|みるく|お願い|変え/.test(n)?{ask:['はい、^どのように、なさいますか。','好的，要怎麼調整呢？']}:null},
 ok:(v,m)=>m.twist==='milkout'&&CUS[v]?['','']:CUS[v]?[`はい、^${CUS[v][0]}に、変更《へんこう》しますね。`,`好的，幫您換成${CUS[v][1]}。`]:v==='shot'?['はい、^ショットを、追加《ついか》しますね。','好的，幫您加一份濃縮。']:v==='ice'?['はい、^氷《こおり》、少《すく》なめですね。','好的，少冰。']:YES,own:/豆乳|おーつみるく|低脂肪/,words:/みるく|牛乳|豆乳|とうにゅう|投入|そい|おーつ|おーと|低脂肪|ていしぼう|変えて|かえて|変更|へんこう|して|できますか|えすぷれっそ|しょっと|追加|ついか|濃い|濃く|氷|こおり|少なめ|すくなめ|多め|そのまま|普通|一つ/g},
{id:'milkout',on:['custom'],twist:1,when:(m,l)=>m.twist==='milkout'&&!!CUS[l.cus?.v],name:'想換的牛奶沒有了',q:(m,l)=>[`${sorry}^${CUS[l.cus.v][0]}は、^ただいま、切《き》らしております。`,`${sorryZ}${CUS[l.cus.v][1]}現在剛好用完了。`],easy:()=>['ほかのミルクは、^いかがですか。','要不要換別的牛奶？'],
 want:()=>undefined,wantZh:()=>'改別的牛奶，或說普通的就好',heard:()=>'',best:()=>['じゃあ、普通《ふつう》のミルクでお願《ねが》いします。','那麻煩用一般牛奶。'],
 sop:[['じゃあ、普通《ふつう》のミルクでお願《ねが》いします。','那麻煩用一般牛奶。','不換了'],['じゃあ、オーツミルクにしてください。','那請換成燕麥奶。','改別的']],
 read:(n,p,l)=>{const k=Object.keys(CUS).find(k=>CUS[k][2].test(n));return k&&k===l?.cus?.v?{ask:['すみません。^それは、^今《いま》、ないんです。','不好意思，那個現在沒有。']}:k?{v:k}:/普通|ふつう|みるく|牛乳|そのまま|大丈夫|わかりました|分かりました|それで|いいです/.test(n)?{v:'normal'}:/はい|お願い|何が|なにが/.test(n)?{ask:['普通《ふつう》のミルクで、^よろしいですか。','用一般牛奶可以嗎？']}:null},
 ok:v=>CUS[v]?[`はい、^${CUS[v][0]}に、変更《へんこう》しますね。`,`好的，幫您換成${CUS[v][1]}。`]:YES,own:/$^/,words:/普通|ふつう|みるく|牛乳|豆乳|とうにゅう|おーつ|低脂肪|ていしぼう|そのまま|わかりました|分かりました|それで|それなら|いい|して|変えて/g},
{id:'whip',on:['custom'],when:(m,l)=>/moc|cocoa|^f/.test(dk(m,l).d),name:'鮮奶油的量',q:()=>['ホイップクリームは、^普通《ふつう》で、よろしいですか。','鮮奶油照平常的量可以嗎？'],easy:()=>['クリームは、^多《おお》いのが、いいですか。^少《すく》ないのが、いいですか。','鮮奶油要多一點還是少一點？'],
 want:m=>m.wh,wantZh:m=>WH[m.wh],heard:v=>WH[v],best:m=>({yes:['はい、お願《ねが》いします。','好，麻煩你。'],more:['多《おお》めでお願《ねが》いします。','麻煩多一點。'],less:['少《すく》なめでお願《ねが》いします。','麻煩少一點。'],none:['ホイップなしでお願《ねが》いします。','麻煩不要鮮奶油。']})[m.wh],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','照平常'],['多《おお》めでお願《ねが》いします。','麻煩多一點。','免費'],['少《すく》なめでお願《ねが》いします。','麻煩少一點。',''],['ホイップなしでお願《ねが》いします。','麻煩不要鮮奶油。','〜なし 是「不要〜」']],
 read:n=>/多め|多く|おおめ|大め|大目|たっぷり/.test(n)?{v:'more'}:/少な|すくな/.test(n)?{v:'less'}:/なし|無し|抜き|いらない|いりません|ぬき/.test(n)?{v:'none'}:/普通|ふつう|はい|お願い|大丈夫|そのまま/.test(n)?{v:'yes'}:/いいえ|いえ/.test(n)?{ask:['多《おお》めですか。^少《すく》なめですか。','要多一點？還是少一點？']}:null,
 ok:v=>({yes:YES,more:['はい、^多《おお》めですね。','好的，多一點。'],less:['はい、^少《すく》なめですね。','好的，少一點。'],none:['はい、^ホイップなしですね。','好的，不加鮮奶油。']})[v],own:/ほいっぷ/,words:/ほいっぷ|くりーむ|多め|おおめ|大目|多く|たっぷり|少なめ|すくなめ|なし|無し|抜き|普通|ふつう|そのまま|して/g},
{id:'food',menu:1,on:['store'],name:'要不要配點心',q:()=>['ご一緒《いっしょ》に、^お食事《しょくじ》は、いかがですか。','要不要一起來點吃的？'],easy:()=>['食《た》べ物《もの》は、^いりますか。','要吃的嗎？'],
 want:m=>m.food,wantZh:m=>m.food?`加點${FOOD[m.food][1]}`:'不用點心',heard:v=>v?`加點${FOOD[v][1]}`:'不用點心',best:m=>m.food?[`${FOOD[m.food][0]}を一《ひと》つください。`,`請給我一份${FOOD[m.food][1]}。`]:['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。'],
 sop:[['スコーンを一《ひと》つください。','請給我一個司康。',''],['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。','只喝飲料']],vary:'換成別的也可以，看最上面的「先看菜單，學菜名」。',
 read:n=>{const k=Object.keys(FOOD).find(k=>FOOD[k][2].test(n));return k?{v:k}:/^はい|何が|なにが/.test(n)&&!/大丈夫|結構/.test(n)?{ask:['スコーンや、^チーズケーキが、ございます。','有司康和起司蛋糕。']}:NO.test(n)?{v:null}:null},
 ok:(v,m)=>v&&m.twist==='soldout'?['','']:v?[`はい、^${FOOD[v][0]}ですね。`,`好的，${FOOD[v][1]}。`]:YES,own:/けーき|すこーん|さんどいっち|どーなつ|わっふる|きっしゅ/,words:/抹茶|米粉|ろーる|しなもん|あめりかん|わっふる|べーこん|ほうれん草|きっしゅ|あらびき|そーせーじ|ぱい|ちきん|ほっと|とるてぃーや|くらぶはうす|石窯|かんぱーにゅ|にゅーよーく|しゅがー|ちゃんく|ちーず|けーき|すこーん|さんどいっち|さんど|どーなつ|どーなっつ|ちょこれーと|一つ|ひとつ|\d+つ?|二つ|つ|個|それ|だけ|飲み物/g},
{id:'soldout',menu:1,on:['store'],twist:1,when:(m,l)=>m.twist==='soldout'&&l.food?.v,name:'點心賣完了',q:(m,l)=>[`${sorry}^${FOOD[l.food.v][0]}は、^売《う》り切《き》れてしまいました。`,`${sorryZ}${FOOD[l.food.v][1]}已經賣完了。`],easy:()=>['ほかのものは、^いかがですか。','要不要換別的？'],
 want:()=>undefined,wantZh:()=>'改點別的，或說不用了',heard:()=>'',best:(m,l)=>{const k=Object.keys(FOOD).find(k=>k!==(l.food?.v||'cake'));return[`じゃあ、${FOOD[k][0]}をください。`,`那請給我${FOOD[k][1]}。`]},
 sop:[['じゃあ、スコーンをください。','那請給我司康。','改點別的'],['じゃあ、飲《の》み物《もの》だけで大丈夫《だいじょうぶ》です。','那只要飲料就好。','不點了']],
 read:(n,p,l)=>{const k=Object.keys(FOOD).find(k=>FOOD[k][2].test(n));return k&&k===l?.food?.v?{ask:['すみません。^それは、売《う》り切《き》れなんです。','不好意思，那個賣完了。']}:k?{v:k}:NO.test(n)||/だけ/.test(n)?{v:null}:/はい|お願い|ほか/.test(n)?{ask:WHAT}:null},
 ok:v=>v?[`はい、^${FOOD[v][0]}ですね。`,`好的，${FOOD[v][1]}。`]:YES,own:/$^/,words:/抹茶|ろーる|しなもん|わっふる|きっしゅ|そーせーじ|ぱい|ちきん|とるてぃーや|ちーず|けーき|すこーん|さんどいっち|さんど|どーなつ|どーなっつ|一つ|ひとつ|\d+つ?|つ|それ|だけ|飲み物|やめます|やめて|おきます/g},
{id:'heat',on:['store'],when:(m,l)=>/^(?!cake|mroll)./.test(foodOf(l)||''),name:'點心要不要加熱',q:(m,l)=>[`${FOOD[foodOf(l)||'scone'][0]}は、^温《あたた》めますか。`,`${FOOD[foodOf(l)||'scone'][1]}要加熱嗎？`],easy:()=>['温《あたた》かいほうが、^いいですか。','熱的比較好嗎？'],
 want:m=>m.heat,wantZh:m=>m.heat?'點心要加熱':'點心不用加熱',heard:v=>v?'要加熱':'不用加熱',best:m=>m.heat?['はい、温《あたた》めてください。','好，請幫我加熱。']:['いいえ、そのままで大丈夫《だいじょうぶ》です。','不用，這樣就好。'],
 sop:[['はい、温《あたた》めてください。','好，請幫我加熱。','要加熱'],['いいえ、そのままで大丈夫《だいじょうぶ》です。','不用，這樣就好。','不用加熱']],
 read:n=>yesNo(n,/(温|暖|あたた)め?(て|ます)/,/そのまま|(温|暖|あたた)め(ない|なくて|ません)/),ok:v=>v?['はい、^温《あたた》めますね。','好的，幫您加熱。']:YES,own:/温め|そのまま/,words:/しなもんろーる|わっふる|きっしゅ|ぱい|とるてぃーや|すこーん|さんどいっち|どーなつ|そのまま|温め|暖め|あたため|温かい|して|ない|なくて|いい|ほう/g},
{id:'place',name:'店內用還是外帶',q:()=>['店内《てんない》で、^お召《め》し上《あ》がりですか。','在店內用嗎？'],easy:()=>['ここで、飲《の》みますか。^持《も》って帰《かえ》りますか。','在這裡喝嗎？還是帶走？'],
 want:m=>m.place,wantZh:m=>m.place==='in'?'在店內喝':'外帶',heard:v=>v==='in'?'店內喝':'外帶',best:m=>m.place==='in'?['はい、店内《てんない》で。','對，店內用。']:['いいえ、持《も》ち帰《かえ》りでお願《ねが》いします。','不是，麻煩外帶。'],
 sop:[['はい、店内《てんない》で。','對，店內用。',''],['いいえ、持《も》ち帰《かえ》りでお願《ねが》いします。','不是，麻煩外帶。','外帶叫持ち帰り'],['テイクアウトでお願《ねが》いします。','麻煩外帶。','也很常用']],
 read:n=>/持ち帰|もちかえ|持って帰|ていくあうと|いいえ|いえ|外で/.test(n)?{v:'out'}:/店内|てんない|ここで|店で|いーといん|はい|ええ|飲みます|お願い|食べます/.test(n)?{v:'in'}:null,
 ok:v=>v==='in'?['はい、^店内《てんない》ですね。','好的，店內用。']:['はい、^お持《も》ち帰《かえ》りですね。','好的，外帶。'],own:/持ち帰り|店内|ていくあうと/,words:/店内|てんない|ここ|店|持ち帰り|もちかえり|持って帰ります|持って帰り|ていくあうと|いーといん|飲みます|食べます|外/g},
{id:'mug',on:['store','custom'],when:(m,l)=>l.place?.v==='in',name:'可不可以用馬克杯',q:()=>['マグカップで、^ご用意《ようい》しても、^よろしいですか。','用馬克杯裝可以嗎？'],easy:()=>['お店《みせ》の、カップで、^いいですか。','用店裡的杯子可以嗎？'],
 want:m=>m.mug,wantZh:m=>m.mug?'用馬克杯':'用紙杯',heard:v=>v?'用馬克杯':'用紙杯',best:m=>m.mug?['はい、お願《ねが》いします。','好，麻煩你。']:['すみません、紙《かみ》コップでお願《ねが》いします。','不好意思，麻煩用紙杯。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','店內用常會這樣問'],['すみません、紙《かみ》コップでお願《ねが》いします。','不好意思，麻煩用紙杯。','可能喝到一半要走']],
 read:n=>/紙|かみこっぷ|髪|神|いいえ|いえ|持ち帰/.test(n)?{v:false}:/はい|ええ|お願い|大丈夫|いいです|まぐ|よろしい/.test(n)?{v:true}:null,ok:()=>YES,own:/紙こっぷ|まぐかっぷ/,words:/紙|髪|神|かみ|こっぷ|かっぷ|まぐ|途中|で|出ます|いい/g},
{id:'bag',on:['togo'],name:'要不要紙袋',q:()=>['紙袋《かみぶくろ》は、^ご利用《りよう》ですか。','需要紙袋嗎？'],easy:()=>['袋《ふくろ》、^いりますか。','要袋子嗎？'],
 want:m=>m.bag,wantZh:m=>m.bag?'要紙袋':'不要紙袋',heard:v=>v?'要紙袋':'不要紙袋',best:m=>m.bag?['はい、お願《ねが》いします。','好，麻煩你。']:['いいえ、このままで大丈夫《だいじょうぶ》です。','不用，這樣就好。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','要'],['いいえ、このままで大丈夫《だいじょうぶ》です。','不用，這樣就好。','不用']],
 read:n=>yesNo(n,/一枚|1枚|いちまい/,/このまま|そのまま|持って(い|ま)/),ok:v=>v?['はい、^お入《い》れしますね。','好的，幫您裝起來。']:YES,own:/袋/,words:/紙袋|袋|ふくろ|このまま|そのまま|持って|います|一枚|1枚|いい/g},
{id:'pay',name:'怎麼付錢',q:()=>['お支払《しはら》いは、^いかがなさいますか。','您要怎麼付款？'],easy:()=>['カードですか。^現金《げんきん》ですか。','刷卡嗎？付現嗎？'],
 want:m=>m.pay,wantZh:m=>`用${PAY[m.pay][1]}付錢`,heard:v=>`用${{...PAY,qr:['',' PayPay ']}[v][1]}付錢`,best:m=>[`${PAY[m.pay][0]}でお願《ねが》いします。`,`麻煩用${PAY[m.pay][1]}。`],
 sop:[['カードでお願《ねが》いします。','麻煩刷卡。',''],['アプリで払《はら》います。','我用 App 付。','出示 App 的條碼'],['スイカ、使《つか》えますか。','可以用 Suica 嗎？','先問能不能用']],
 read:n=>{const v=/すいか|西瓜|suica|交通系|いこか|icoca|ぱすも|pasmo/.test(n)?'suica':/現金|げんきん|元気ん|お金|きゃっしゅ(?!れす)/.test(n)?'cash':/あぷり|もばいる/.test(n)?'app':/ぺいぺい|paypay/.test(n)?'qr':/かーど|くれじっと|visa/.test(n)?'card':'';return v?{v}:/はい|お願い|これ/.test(n)?{ask:['ええと、^カードですか。^現金《げんきん》ですか。','呃，刷卡嗎？還是付現？'],weak:1}:null},
 ok:(v,m)=>m.twist==='nocash'&&v==='cash'?['','']:({card:['はい、^カードですね。^こちらに、お願《ねが》いします。','好的，刷卡。請放這邊。'],cash:['はい、^現金《げんきん》ですね。^ちょうど、お預《あず》かりします。','好的，付現。收您剛好的金額。'],suica:['はい、^こちらに、^タッチをお願《ねが》いします。','好的，請在這邊感應。'],app:['はい、^バーコードを、お願《ねが》いします。','好的，請出示條碼。'],qr:['はい、^ペイペイですね。','好的，PayPay。']})[v],own:/かーど|現金|くれじっと|すいか|suica|あぷり/,words:/かーど|くれじっと|現金|げんきん|すいか|西瓜|suica|交通系|あぷり|ぺいぺい|paypay|払い|払います|支払い|使えますか|使え|これ/g},
{id:'nocash',twist:1,when:(m,l)=>m.twist==='nocash'&&l.pay?.v==='cash',name:'這家店不收現金',q:()=>[`${sorry}^こちらのお店《みせ》は、^現金《げんきん》が、使《つか》えないんです。`,`${sorryZ}這家店不能用現金。`],easy:()=>['カードか、^スイカは、^ありますか。','有信用卡或 Suica 嗎？'],
 want:()=>undefined,wantZh:()=>'改用別的付',heard:()=>'',best:()=>['じゃあ、カードでお願《ねが》いします。','那麻煩刷卡。'],
 sop:[['じゃあ、カードでお願《ねが》いします。','那麻煩刷卡。','改刷卡'],['何《なに》が使《つか》えますか。','可以用什麼付？','先問清楚']],
 read:n=>/何が|なにが|何か|なら/.test(n)&&!/かーど|すいか/.test(n)?{ask:['カードと、^スイカと、^アプリが、使《つか》えます。','可以用信用卡、Suica 和 App。']}:/かーど|くれじっと/.test(n)?{v:'card'}:/すいか|西瓜|suica|交通系/.test(n)?{v:'suica'}:/あぷり|ぺい|もばいる/.test(n)?{v:'app'}:/現金/.test(n)?{ask:['すみません。^現金《げんきん》は、^だめなんです。','不好意思，現金不行。']}:/はい|あります|わかりました|分かりました|お願い/.test(n)?{ask:['カードですか。^スイカですか。','刷卡嗎？還是 Suica？']}:null,
 ok:()=>['ありがとうございます。^こちらに、お願《ねが》いします。','謝謝。請放這邊。'],own:/$^/,words:/かーど|くれじっと|すいか|西瓜|suica|交通系|あぷり|ぺいぺい|払います|払い|使えますか|使え|何|なに|あります|わかりました|分かりました|それなら|でも|いい/g},
{id:'rec',on:['store'],name:'要不要收據',q:()=>['レシートは、^ご利用《りよう》ですか。','需要收據嗎？'],easy:()=>['レシート、^いりますか。','要收據嗎？'],
 want:m=>m.rec,wantZh:m=>m.rec?'要收據':'不要收據',heard:v=>v?'要收據':'不要收據',best:m=>m.rec?['はい、お願《ねが》いします。','好，麻煩你。']:['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。'],
 sop:[['はい、お願《ねが》いします。','好，麻煩你。','要收據'],['いいえ、大丈夫《だいじょうぶ》です。','不用，沒關係。','不需要']],
 read:n=>yesNo(n,/もらいます/,/捨てて/),ok:v=>v?['はい、^こちら、レシートです。','好的，這是您的收據。']:YES,own:/れしーと/,words:/れしーと|領収書|もらいます|捨てて/g},
{id:'pick',quiet:1,name:'店員說在哪裡拿飲料',q:()=>['お飲《の》み物《もの》は、^あちらの、赤《あか》いランプの下《した》で、^お渡《わた》しします。','飲料會在那邊的紅色燈下面交給您。'],easy:()=>['あの、赤《あか》いランプの下《した》で、^待《ま》っていてください。','請在那個紅色燈下面等。'],
 want:()=>undefined,wantZh:()=>'說知道了，或再問一次在哪裡',heard:()=>'',best:()=>['はい、わかりました。','好，我知道了。'],
 sop:[['はい、わかりました。','好，我知道了。',''],['すみません、どこですか。','不好意思，在哪裡？','沒聽清楚地方'],['どのくらいかかりますか。','大概要多久？','趕時間']],
 read:n=>/どこ|どちら|どっち/.test(n)?{ask:['レジの、右側《みぎがわ》です。^赤《あか》いランプが、目印《めじるし》です。','在收銀台右邊，看紅色的燈就知道。']}:/どのくらい|どれくらい|どれぐらい|何分|時間/.test(n)?{ask:['三分《さんぷん》ぐらいです。','大約三分鐘。']}:/わかりました|分かりました|はい|ありがと|了解|大丈夫|どうも/.test(n)?{v:1}:null,ok:()=>['ありがとうございます。','謝謝。'],own:/$^/,words:/わかりました|分かりました|ありがとうございます|ありがとう|了解|どうも|どこ|どちら|赤い|らんぷ|下|した|どのくらい|どれくらい|かかりますか|かかり|何分|時間|ございます/g},
{id:'wrong',twist:1,name:'拿到的飲料不對',q:(m,l)=>[`お待《ま》たせしました。^${cup(oops(dk(m,l)))}です。`,`久等了，這是${cupZ(oops(dk(m,l)))}。`],easy:()=>['ご注文《ちゅうもん》の、飲《の》み物《もの》は、^こちらですか。','您點的是這杯嗎？'],
 want:()=>undefined,wantZh:()=>'說飲料不對',heard:()=>'',best:(m,l)=>[`すみません、頼《たの》んだのは${D[dk(m,l).d][0]}なんですが。`,`不好意思，我點的是${D[dk(m,l).d][1]}。`],
 sop:[['すみません、頼《たの》んだのはラテなんですが。','不好意思，我點的是拿鐵。','說出對的飲料'],['すみません、注文《ちゅうもん》と違《ちが》うんですが。','不好意思，跟我點的不一樣。','簡短版']],
 read:(n,p,l,m)=>/違|ちが|頼んだ|頼んで|たのんだ|注文した|じゃない|じゃなく|いいえ|いえ/.test(n)||D[dk(m,l||{}).d][2].test(n)?{v:1}:/はい|ありがと|どうも/.test(n)?{v:'took'}:null,
 ok:v=>v===1?['失礼《しつれい》しました。^すぐに、お作《つく》りします。','不好意思，馬上幫您重做。']:['','']
 ,own:/$^/,words:new RegExp(DW.source+'|頼んだ|頼んで|たのんだ|注文した|注文|違います|違う|ちがう|ちがいます|んですが|なん|これ|それ|じゃない|じゃなくて|私|ありがとうございます|ありがとう','g')},
{id:'bye',name:'拿飲料，道謝',q:(m,l)=>l.wrong?.v==='took'?['ごゆっくり、どうぞ。','請慢用。']:[`お待《ま》たせしました。^${cup(dk(m,l))}です。^${l.place?.v==='out'?'お気《き》をつけて、^いってらっしゃいませ。':'ごゆっくり、どうぞ。'}`,`久等了，這是${cupZ(dk(m,l))}。${l.place?.v==='out'?'路上小心，慢走。':'請慢用。'}`],easy:()=>['こちらを、どうぞ。','這是您的飲料。'],
 want:()=>undefined,wantZh:()=>'跟店員道謝',heard:()=>'',best:()=>['ありがとうございます。','謝謝。'],
 sop:[['ありがとうございます。','謝謝。','最常用'],['いただきます。','那我開動了。','在店裡喝時也可以這樣說']],
 read:n=>/ありがと|有難|どうも|いただきます|頂きます|ごちそう|お疲れ/.test(n)?{v:1}:null,ok:()=>['',''],own:/ありがとうございます/,words:/ありがとうございました|ありがとうございます|ありがとう|どうも|いただきます|頂きます|ごちそうさま|でした|ございます/g}],
scene:cafeGuestScene,mumble:['ここには、ありません。','這裡沒有。']});
}

/* 場景：先到收銀台點餐，說完「在哪裡拿」就走到紅色燈下面拿飲料 */
function cafeGuestScene(m){
 const H=2.7,WD='#8a5c3c',LW='#c79663',DK='#2b2f2d',GR='#2f6a52',CR='#fbf6ea',ST='#c3cad0',wall=(w,h,x,y,p,c='#efe7d8')=>box(w,h,.16,c,x,y,-.08,p,.006),grp=(x,y,z,p=S)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
 const B=grp(0,0,-2.4),L=grp(-2.7,0,0),RW=grp(2.7,0,0),FW=grp(0,0,2.5);L.rotation.y=Math.PI/2;RW.rotation.y=-Math.PI/2;FW.rotation.y=Math.PI;
 const lab=(w,h,t,c,bg,x,y,z,p,sz=.62)=>{const o=pic(w,h,tex(Math.round(w*900),Math.round(h*900),(g,a,b)=>{if(bg){g.fillStyle=bg;g.beginPath();g.roundRect(0,0,a,b,b*.12);g.fill()}g.fillStyle=c;let s=b*sz;g.font=`700 ${s}px `+F;const k=g.measureText(t).width;if(k>a*.92)g.font=`700 ${s*a*.92/k}px `+F;g.textAlign='center';g.textBaseline='middle';g.fillText(t,a/2,b*.53)}),x,y,z,p);o.material.transparent=true;return o};
 const fl=pic(5.6,5.1,tex(1120,1020,g=>{for(let i=0;i<14;i++)for(let j=0;j<3;j++){g.fillStyle=['#b9936b','#ae8760','#c29d76'][(i*2+j)%3];g.fillRect(i*80,j*400-(i%3)*130,80,400);g.strokeStyle='#7a5a3a55';g.lineWidth=3;g.strokeRect(i*80,j*400-(i%3)*130,80,400)}}),0,0,0);fl.rotation.x=-Math.PI/2;
 box(5.6,.1,5.2,'#e4dccb',0,H+.05,0,S,.01).castShadow=false;wall(5.6,H,0,H/2,B);wall(5.2,H,0,H/2,RW,'#e9dfcc');wall(1.9,H,1.85,H/2,FW);wall(1.9,H,-1.85,H/2,FW);wall(1.9,.5,0,H-.25,FW);
 // 左邊：大窗戶，白天的街道
 wall(5.2,.7,0,.35,L);wall(5.2,.4,0,H-.2,L);[-2.4,2.4].forEach(x=>wall(.4,H,x,H/2,L));[-1.1,0,1.1].forEach(x=>box(.05,1.62,.07,DK,x,1.5,-.05,L,.006));
 const day=(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#8ec9ee');s.addColorStop(1,'#e6f3f7');g.fillStyle=s;g.fillRect(0,0,w,h);g.fillStyle='#fff';[[150,90],[620,140],[980,80]].forEach(([x,y])=>{[[0,0,44],[46,8,34],[-44,10,30]].forEach(([a,b,r])=>{g.beginPath();g.arc(x+a,y+b,r,0,7);g.fill()})});[[0,210,190,'#d9b99a'],[210,150,200,'#b9c6cf'],[430,240,230,'#e3cdb0'],[690,170,190,'#c7b4c0'],[900,220,300,'#bccbb4']].forEach(([x,y,a,c],k)=>{g.fillStyle=c;g.fillRect(x,y,a,h);g.fillStyle='#ffffffaa';for(let i=0;i<4;i++)for(let j=0;j<4;j++)g.fillRect(x+20+i*a/4.6,y+30+j*62,24,34)});g.fillStyle='#a9aeb0';g.fillRect(0,h-90,w,90);[[330,1],[820,.9],[1100,1.1]].forEach(([x,s])=>{g.fillStyle='#7a5a3a';g.fillRect(x-7,h-210*s,14,140*s);g.fillStyle='#6da56a';g.beginPath();g.arc(x,h-230*s,66*s,0,7);g.fill()})};
 pic(9,3.6,tex(1200,560,day),0,1.5,-.6,L,1);pic(3.4,2.8,tex(1200,560,day),0,1.35,-1.1,FW,1);
 const glass=o=>new T.MeshStandardMaterial({color:col('#d5ecf4'),transparent:true,opacity:o,roughness:.06,depthWrite:false});
 const gd=[-.45,.45].map(x=>{const c=grp(x,0,-.06,FW);[-.43,.43].forEach(a=>box(.04,2.16,.04,DK,a,1.1,0,c,.006));[.04,2.18].forEach(y=>box(.88,.05,.04,DK,0,y,0,c,.006));box(.84,2.1,.012,glass(.16),0,1.1,0,c,.003).castShadow=false;box(.03,.5,.05,WD,x<0?.34:-.34,1.1,.04,c,.01);return c});
 // 後牆：綠色磁磚、菜單、咖啡機
 pic(5.4,1.3,tex(1350,325,g=>{for(let r=0;r<8;r++)for(let i=0;i<24;i++){g.fillStyle=['#2f6a52','#357459','#2a604a'][(i*2+r)%3];g.fillRect(i*60-(r%2)*30+2,r*41+2,56,37)}g.fillStyle='#e9e2d244';for(let r=0;r<9;r++)g.fillRect(0,r*41-1,1350,2)}),0,1.47,.006,B);
 const menu=[['スターバックス ラテ','カフェ モカ','キャラメル マキアート'],['ブリュード コーヒー','コールドブリュー','チャイ ティー ラテ'],['抹茶 クリーム','ダーク モカ チップ','キャラメル']];
 menu.forEach((l,i)=>{const x=-1.5+i*1.5;box(1.36,.5,.04,DK,x,2.37,.05,B,.01);pic(1.3,.45,tex(1300,450,g=>{g.fillStyle='#262b29';g.fillRect(0,0,1300,450);g.fillStyle='#ffd98a';g.font='700 66px '+F;g.fillText(['エスプレッソ','コーヒー・ティー','フラペチーノ'][i],50,90);l.forEach((t,j)=>{g.fillStyle='#fbf6ea';g.font='700 56px '+F;g.fillText(t,50,190+j*92);g.fillStyle='#d8cfba';g.textAlign='right';g.fillText([475,525,550,415,460,525,565,565,580][i*3+j]+'〜',1240,190+j*92);g.textAlign='left'})}),x,2.37,.075,B,1)});
 box(5.2,.92,.5,'#5c4433',0,.46,-2.12,S,.012);box(5.2,.04,.54,CR,0,.94,-2.12,S,.008);
 {const c=grp(.35,.96,-2.12);box(.8,.4,.38,ST,0,.24,0,c,.03);box(.82,.06,.4,DK,0,.46,0,c,.015);box(.74,.1,.03,DK,0,.33,.19,c,.008);[-.22,0,.22].forEach(x=>{cyl(.034,.034,.05,DK,x,.24,.22,c);box(.025,.025,.13,DK,x,.22,.29,c,.006)});box(.76,.03,.14,'#8d979e',0,.03,.22,c,.006);for(let i=0;i<7;i++)cyl(.04,.032,.06,'#fff',-.32+i*.105,.52,0,c)}
 [[-1.7,'#6a4630'],[-1.5,'#3a2a20'],[-1.3,'#8a5c3c']].forEach(([x,c])=>{cyl(.075,.075,.26,glass(.35),x,1.1,-2.12,S).castShadow=false;cyl(.068,.068,.18,c,x,1.06,-2.12,S);cyl(.078,.078,.03,DK,x,1.24,-2.12,S)});[1.35,1.5,1.65,1.8].forEach((x,i)=>{for(let k=0;k<4+i%2;k++)cyl(.045,.034,.05,CR,x,.985+k*.032,-2.1,S)});
 // 吧台、收銀機、點心櫃
 ao(0,-.6,4.6,.7);box(4.7,.9,.6,LW,.0,.45,-.6,S,.015);for(let i=0;i<15;i++)box(.02,.8,.01,WD,-2.2+i*.314,.44,-.295,S,.003);box(4.8,.05,.7,CR,0,.925,-.6,S,.012);
 {const c=grp(-1.12,.95,-.72);c.rotation.y=.35;box(.2,.02,.16,DK,0,.01,0,c,.006);box(.03,.14,.03,DK,0,.09,0,c,.006);const s=box(.3,.2,.02,DK,0,.22,.01,c,.01);s.rotation.x=-.2}
 {const c=grp(-1.95,.95,-.6);box(.9,.03,.5,DK,0,.015,0,c,.006);box(.88,.42,.48,glass(.13),0,.24,0,c,.008).castShadow=false;box(.9,.03,.5,DK,0,.46,0,c,.006);box(.84,.012,.4,'#e8edf0',0,.24,0,c,.003);for(let i=0;i<4;i++){sweet(c,['cake','scone','sand','donut'][i],-.3+i*.2,.03,.05,.8);sweet(c,['donut','sand','cake','scone'][i],-.3+i*.2,.246,.02,.8)}lab(.5,.08,'フード',CR,GR,0,.46,.256,c)}
 // 拿飲料的地方：紅色的燈
 {const c=grp(1.3,-.12,-1.0);c.scale.set(.72,1,.72);cyl(.006,.006,.7,DK,0,2.48,0,c);const o=put(new T.ConeGeometry(.21,.22,32,1,true),new T.MeshStandardMaterial({color:col('#d23a2c'),side:T.DoubleSide,emissive:col('#a82a1c'),emissiveIntensity:.35}),0,2.04,0,c);o.castShadow=false;ball(.06,glow('#fff2cf'),0,1.97,0,c).castShadow=false;const l=new T.PointLight(col('#ffd9a0'),.45,1.8,1.4);l.position.set(0,1.85,.05);c.add(l);box(.4,.012,.3,WD,1.3,.957,-.54,S,.006)}
 [-.9,.2].forEach(x=>{const c=grp(x,0,-.6);cyl(.005,.005,.35,DK,0,2.52,0,c);cyl(.05,.13,.14,GR,0,2.29,0,c).castShadow=false;ball(.045,glow('#fff2cf'),0,2.22,0,c).castShadow=false});
 // 座位和盆栽
 [[-1.9,1.1],[1.95,1.0]].forEach(([x,z])=>{ao(x,z,.6,.6);cyl(.3,.3,.035,WD,x,.72,z,S);cyl(.025,.03,.7,DK,x,.36,z,S);cyl(.18,.2,.025,DK,x,.015,z,S);[-.5,.5].forEach(d=>{cyl(.17,.16,.05,GR,x,.45,z+d,S);cyl(.02,.02,.43,DK,x,.22,z+d,S);cyl(.13,.14,.02,DK,x,.012,z+d,S)})});
 {const c=grp(2.35,0,-.05);cyl(.14,.11,.28,CR,0,.14,0,c);for(let i=0;i<9;i++){const o=ball(.12,i%2?'#4f8f5c':'#6aa86c',Math.cos(i*2.4)*.13,.5+i*.055,Math.sin(i*2.4)*.13,c,.55,1.3,.3);o.rotation.set(Math.sin(i)*.5,i*2.4,Math.cos(i)*.5)}}
 // 店員：白襯衫、綠圍裙
 const p=person({skin:'#f8cfae',hair:'#33282a',eye:'#4a3a34',top:'#f1ece0',trim:'#f1ece0',badge:'そら'});S.add(p.g);cyl(.15,.17,.42,DK,0,.55,0,p.g).scale.z=.75;[-1,1].forEach(s=>{cyl(.06,.05,.42,DK,s*.075,.24,0,p.g);box(.09,.06,.2,DK,s*.075,.03,.03,p.g,.02)});
 {const o=(r1,r2,h,y,a)=>{const q=put(new T.CylinderGeometry(r1,r2,h,28,1,true,-a,a*2),mat(GR,{side:T.DoubleSide}),0,y,0,p.g);q.scale.z=.74;return q};o(.158,.15,.17,1.065,.62);o(.15,.185,.6,.68,1.35);[-1,1].forEach(s=>{const b=box(.018,.17,.008,GR,s*.07,1.225,.098,p.g,.003);b.rotation.x=-.25});p.g.children.filter(o=>Math.abs(o.position.y-1.17)<.002&&o.position.x<-.08).forEach(o=>o.position.z+=.012)}
 // 拿到的東西
 function sweet(g,k,x,y,z,s=1){const c=new T.Group();c.position.set(x,y,z);c.scale.setScalar(s);g.add(c);cyl(.075,.06,.012,'#fff',0,.006,0,c);if(k==='cake'){const o=put(new T.CylinderGeometry(.095,.095,.06,20,1,false,0,.8),'#f7e3a6',-.03,.045,-.05,c);o.rotation.y=-.1;const q=put(new T.CylinderGeometry(.097,.097,.012,20,1,false,0,.8),'#c98a4a',-.03,.08,-.05,c);q.rotation.y=-.1}
  else if(k==='mroll'){const o=cyl(.045,.045,.05,'#9fbf5f',0,.057,0,c);o.rotation.x=Math.PI/2;const q=cyl(.03,.03,.054,'#fffaf0',0,.057,0,c);q.rotation.x=Math.PI/2;const r=cyl(.014,.014,.056,'#9fbf5f',0,.057,0,c);r.rotation.x=Math.PI/2}
  else if(k==='roll'){cyl(.055,.058,.04,'#c98a4a',0,.032,0,c);[.042,.026,.012].forEach((r,i)=>{const o=put(new T.TorusGeometry(r,.006,10,26),'#7a4424',0,.053,0,c);o.rotation.x=Math.PI/2});[0,1,2].forEach(i=>ball(.012,'#fffaf0',-.02+i*.02,.056,(i%2)*.02-.01,c,1.8,.4,.8))}
  else if(k==='waffle'){box(.11,.022,.11,'#d9a04e',0,.023,0,c,.008);for(let i=0;i<4;i++){box(.11,.008,.008,'#b97a30',0,.037,-.04+i*.027,c,.002);box(.008,.008,.11,'#b97a30',-.04+i*.027,.037,0,c,.002)}}
  else if(k==='quiche'){cyl(.058,.048,.035,'#c98a4a',0,.03,0,c);cyl(.05,.05,.008,'#f4d67a',0,.048,0,c);for(let i=0;i<6;i++)ball(.011,i%2?'#4f8f4a':'#d98a7a',Math.cos(i*2.4)*.028,.052,Math.sin(i*2.4)*.028,c,1.2,.5,1)}
  else if(k==='pie'){box(.13,.035,.06,'#cf8c40',0,.03,0,c,.014);for(let i=0;i<4;i++){const o=box(.008,.006,.055,'#a5642a',-.042+i*.028,.049,0,c,.002);o.rotation.y=.4}}
  else if(k==='tort'){[-.024,.024].forEach(z=>{const o=cyl(.022,.022,.1,'#f0dcae',0,.034,z,c);o.rotation.z=Math.PI/2;const q=cyl(.016,.016,.104,'#7fae58',0,.034,z,c);q.rotation.z=Math.PI/2})}
  else if(k==='scone'){const o=put(new T.CylinderGeometry(.06,.066,.05,3),'#d39a55',0,.038,0,c);[[.01,.01],[-.02,.015],[.015,-.02]].forEach(([a,b])=>ball(.008,'#4a2c1c',a,.064,b,c));o.rotation.y=.4}
  else if(k==='sand'){[-.022,.022].forEach(d=>{const o=box(.1,.07,.012,'#f4e3bd',0,.05,d-.008,c,.004);const q=box(.1,.07,.012,'#f4e3bd',0,.05,d+.012,c,.004);const r=box(.096,.066,.01,'#7fae58',0,.05,d+.002,c,.002);[o,q,r].forEach(a=>a.rotation.y=.2)})}
  else{const o=put(new T.TorusGeometry(.042,.024,14,30),'#c98a4a',0,.034,0,c);o.rotation.x=Math.PI/2;const q=put(new T.TorusGeometry(.042,.021,14,30),'#6a3a24',0,.044,0,c);q.rotation.x=Math.PI/2}return c}
 const cupOf=(g,v,x,z,mug,wh)=>{const c=grp(x,0,z,g),k={S:.84,T:1,G:1.14,V:1.26}[v.s]||1;c.scale.setScalar(k);const LQ={frap:'#a9c77a',fcar:'#d9a868',fmoc:'#6b4636',fvan:'#f3e6c4',chai:'#cf9c66',hoji:'#b98458',mtl:'#a9c77a',wmoc:'#ddb88a',cold:'#3f261a',itea:'#a8521f',amer:'#3f261a',capp:'#cfa377',cocoa:'#6e4028',soy:'#d8b48a',macchi:'#c99a63',mocha:'#7a4a30',latte:'#cfa377',drip:'#3f261a'}[v.d];
  if(v.t==='hot'&&mug){cyl(.052,.046,.1,'#fff',0,.05,0,c);cyl(.046,.046,.006,LQ,0,.1,0,c);const h=put(new T.TorusGeometry(.03,.009,10,22),'#fff',.06,.052,0,c);h.castShadow=false;ball(.02,'#f7ead2',0,.103,0,c,1,.2,.8);cyl(.0475,.0475,.02,GR,0,.05,0,c).scale.set(1.06,1,1.06)}
  else if(v.t==='hot'){cyl(.047,.034,.14,'#fff',0,.07,0,c);cyl(.0445,.0395,.055,'#b98a5c',0,.075,0,c).scale.set(1.04,1,1.04);cyl(.049,.05,.016,'#fbfbf8',0,.146,0,c);cyl(.04,.045,.012,'#fbfbf8',0,.158,0,c)}
  else{cyl(.044,.032,.13,LQ,0,.067,0,c);if(/latte|macchi|soy|chai|hoji|mtl|capp/.test(v.d))cyl(.0445,.041,.035,v.d==='macchi'?'#7a4a30':'#f2e2ca',0,.115,0,c);const q=cyl(.049,.034,.15,glass(.3),0,.075,0,c);q.castShadow=false;if(v.d[0]==='f'||/moc|cocoa/.test(v.d)&&wh!=='none'){if(wh!=='none'){const n=wh==='more'?1.35:wh==='less'?.7:1;[[.042,.15],[.032,.172],[.018,.192]].forEach(([r,y])=>ball(r,'#fffaf0',0,.13+(y-.13)*n,0,c,1,.6*n,1))}const d=ball(.052,glass(.2),0,.15,0,c,1,.95,1);d.castShadow=false}else cyl(.051,.051,.01,'#eaf2f4',0,.152,0,c);const s=cyl(.005,.005,.24,GR,.012,.16,0,c);s.rotation.z=-.1}
  return c};
 const it=grp(1.3,.965,-.5),clear=()=>{while(it.children.length){const o=it.children[0];it.remove(o);o.traverse(q=>{q.geometry?.dispose();[].concat(q.material||[]).forEach(a=>{a.map?.dispose();a.dispose()})})}};
 const val=(l,k)=>l[k]&&l[k].v,put2=l=>{clear();const w=l.wrong&&!l.bye||val(l,'wrong')==='took',v=w?CF.oops(CF.dk(m,l)):CF.dk(m,l),mug=val(l,'place')==='in'&&val(l,'mug')===true;
  if(l.wrong||l.bye){cupOf(it,v,0,.04,mug,val(l,'whip'));const o=val(l,'more');if(o)cupOf(it,o,.13,.0,0)}
  const f=CF.foodOf(l);if(f&&l.pick)sweet(it,f,-.16,0,.03,1.15);
  if(val(l,'bag')===true&&l.bye){const c=grp(-.17,0,-.04,it);box(.16,.2,.09,'#c9a06a',0,.1,0,c,.004);const h=put(new T.TorusGeometry(.03,.004,8,18,Math.PI),'#8a5c3c',0,.2,0,c);h.castShadow=false}dirty=1};
 // 店員走路
 let place='',path=[],face=0,last=0;p.g.position.set(-.55,0,-1.3);const CAM=[[1.27,1.5,.62],[1.3,1.1,-1.3]];
 const pickUp=()=>{place='lamp';path=[[1.3,-1.3]];HOME=CAM[0];if(still){p.g.position.set(1.3,0,-1.3);path=[]}walk(aim(...CAM),2000)};
 // 燈光
 S.add(new T.HemisphereLight(col('#fff8ec'),col('#8a7660'),.5));const top=new T.PointLight(col('#fff0d8'),1.15,9,1.3);top.position.set(.1,2.5,.7);top.castShadow=true;top.shadow.mapSize.set(1024,1024);top.shadow.radius=6;top.shadow.bias=-.004;top.shadow.camera.near=.1;S.add(top);
 const sun=new T.DirectionalLight(col('#fff3dc'),.55);sun.position.set(-5,4,3);S.add(sun);const bk=new T.PointLight(col('#ffe2b4'),.5,4,1.4);bk.position.set(.2,2.2,-1.5);S.add(bk);
 [L,RW,B,FW].forEach(w=>w.children.forEach(o=>{if(o.isMesh)o.castShadow=false}));
 const huh=lab(.2,.26,'？','#d8503d','#fff7ea',0,1.82,.05,p.g,.8);huh.visible=false;huh.material.depthTest=false;
 return{on:{gate:0},show:v=>{gd[0].position.x=-.45-.8*v.gate;gd[1].position.x=.45+.8*v.gate},
  idle:t=>{const dt=Math.min(.05,t-last||0);last=t;const bob=path.length?Math.abs(Math.sin(t*9))*.018:0,turnTo=(a,k)=>{const d=Math.atan2(Math.sin(a-p.g.rotation.y),Math.cos(a-p.g.rotation.y));if(Math.abs(d)>.004){p.g.rotation.y+=d*Math.min(1,dt*k);dirty=1}};
   if(path.length){const[x,z]=path[0],q=p.g.position,dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz),s=1.25*dt;if(d<=s){q.x=x;q.z=z;path.shift()}else{q.x+=dx/d*s;q.z+=dz/d*s;turnTo(Math.atan2(dx,dz),10)}dirty=1}else turnTo(face,8);
   p.tick(t,talkOn()&&$('who').textContent==='店員');p.g.position.y+=bob},
  huh:b=>{huh.visible=b;p.mood(b?'puzzled':'smile');dirty=1},who:p.head,
  deal:(c,l)=>{if(val(l,'pick')&&!place)pickUp();put2(l)},
  enter:[[.0,1.5,2.2],[-.3,1.4,-1.3]],counter:[[-.55,1.5,.62],[-.55,1.12,-1.3]],exit:[[.2,1.5,1.3],[0,1.4,3]],places:[],near:{}}
}
