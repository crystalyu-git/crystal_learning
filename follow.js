/* 跟讀：兩個日文遊戲（game.html、escape.html）共用的口說練習。
   Follow.open({ text 日文標記, zh, who, clip: 台詞 => base64 mp3 或 undefined, voice 手機語音, done 關掉時,
   skin:'app' 用主 App 的顏色, into 蓋在哪個元素上（不給就是整個畫面）, show 一開始要不要顯示文字, next 按「下一張」要做的事 })
   一段話拆成一句一句：聽原音 → 自己說 → 聽自己的、看哪裡沒說到。只是練習，不影響遊戲和卡片。
   iPhone 的限制跟 app.js 的 SHADOW_SPLIT 一樣（WebKit 326069、321436）：錄音和辨識不能同時用，所以分成兩顆；
   辨識前先用手機語音念一句，念完馬上開始，而且不要打斷它 */
window.Follow = (() => {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition || null, synth = window.speechSynthesis;
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const SPLIT = IOS && !!Rec, KANJI = /[一-鿿々〇]/, END = /[。？！?!][」』）]*$/;
  /* iPhone 還有一個錯誤（WebKit 331689）：辨識自己結束後麥克風不會關，之後的聲音都聽不到，stop()／abort() 也關不掉，
     只有建立它的文件消失才會關。所以 iPhone 的辨識放在看不見的 iframe 裡，結束後呼叫 free() 把 iframe 拿掉 */
  let framed = true;
  /* 模擬對話在 iPhone 上的收音方式：{ cue: 'none' 不念どうぞ, fast: 答案完整就提早收, web: 換播放方式, gap: 收完隔多久才說話 }。
     2026-12-28 使用者用真 iPhone 比過後定的；mic-test.html 可以換成別的，{ off: 1 } 是改回舊做法。
     all: 1 是走進畫裡、密室逃脫也用（試用中，選了才有）。
     iOS 27 用 <audio> 播過聲音後，第二次起辨識就收不到（真 iPhone 測過，念どうぞ也一樣）。web 改用 AudioContext 播就沒事，
     但要自己切換聲音模式：說話前 playback（不然會變小聲），收音前 play-and-record */
  let trial = null; try { trial = JSON.parse(localStorage.getItem('crystal_mic_try')); } catch { /* 壞掉就當作沒有 */ }
  if (trial?.off) trial = null; else if (IOS) trial ||= { cue: 'none', fast: 1, web: 1, gap: 900 };
  const WEB = IOS && !!trial?.web && (!!window.SIM_TALK || !!window.JP_GAME && !!trial.all) && !!(window.AudioContext || window.webkitAudioContext);
  const mode = v => { try { if (WEB && navigator.audioSession) navigator.audioSession.type = v; } catch { /* 不支援 */ } };
  let ctx = null; const audio = () => WEB ? ctx ||= new (window.AudioContext || window.webkitAudioContext)() : null; // 音效也用同一個，兩個一起開店員會忽大忽小
  // 放慢但不變低沉：切成一小段一小段重疊，每段找跟前面最接得上的位置
  function stretch(x, rate, sr) {
    const W = Math.round(sr * .04) & ~1, H = W / 2, S = Math.round(sr * .01), out = new Float32Array(Math.ceil(x.length / rate) + W); let last = 0;
    for (let k = 0, o = 0; o + W < out.length; k++, o += H) {
      let p = Math.round(o * rate); if (p + W >= x.length) break;
      if (k) { let top = -1e9, at = p; const want = last + H; for (let d = -S; d <= S; d += 4) { const q = p + d; if (q < 0 || q + W >= x.length || want + H >= x.length) continue; let c = 0; for (let i = 0; i < H; i += 4) c += x[q + i] * x[want + i]; if (c > top) { top = c; at = q; } } p = at; }
      for (let i = 0; i < W; i++) out[o + i] += x[p + i] * (k || i >= H ? .5 - .5 * Math.cos(2 * Math.PI * i / W) : 1);
      last = p;
    }
    return out;
  }
  // 跟 Audio 一樣用（src、play、pause、paused、ended、onended、onerror、playbackRate），裡面用 AudioContext 播
  class Player {
    paused = true; ended = false; playbackRate = 1; defaultPlaybackRate = 1; src = ''; onended = null; onerror = null; onplaying = null; dataset = {}; node = null; n = 0; from = 0;
    get currentTime() { return this.from ? ctx.currentTime - this.from : 0; }
    pause() { this.n++; this.paused = true; const s = this.node; this.node = null; if (s) { s.onended = null; try { s.stop(); } catch { /* 已經停了 */ } } }
    async play() {
      this.pause(); const n = this.n, src = this.src, rate = this.playbackRate; this.paused = this.ended = false; this.from = 0; mode('playback');
      audio();
      if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise(ok => setTimeout(ok, 800))]); // 要在點擊當下叫，所以放最前面
      if (n !== this.n) return; if (ctx.state !== 'running') { this.paused = true; throw new DOMException('還沒碰過畫面', 'NotAllowedError'); }
      let b; try { const raw = await (await fetch(src)).arrayBuffer(); b = await new Promise((ok, no) => { ctx.decodeAudioData(raw, ok, no)?.catch?.(no); }); }
      catch (e) { if (n === this.n) { this.paused = true; this.onerror?.(); } throw e; }
      if (n !== this.n) return;
      if (Math.abs(rate - 1) > .01) { const y = stretch(b.getChannelData(0), rate, b.sampleRate); b = ctx.createBuffer(1, y.length, b.sampleRate); b.getChannelData(0).set(y); }
      const s = this.node = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination);
      s.onended = () => { if (n !== this.n) return; this.node = null; this.ended = true; this.onended?.(); }; s.start(); this.from = ctx.currentTime - .001; this.onplaying?.();
    }
  }
  const player = () => WEB ? new Player() : new Audio();
  // 在點擊當下先開關一次麥克風，不然第一次收音容易失敗
  let warmed = false; const nap = ms => new Promise(ok => setTimeout(ok, ms));
  async function warm() {
    if (!WEB || !navigator.mediaDevices?.getUserMedia) return; warmed = true; mode('play-and-record');
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } }); await nap(300); s.getTracks().forEach(t => t.stop()); await nap(300); } catch { /* 沒開放麥克風，收音時會說明 */ }
  }
  const warmOnce = f => { if (WEB && !warmed) warm().then(f); else f(); };
  function mic() {
    let f = null, C = Rec;
    if (IOS && framed) try {
      f = document.createElement('iframe'); f.className = 'mic'; f.title = '語音辨識'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.allow = 'microphone';
      f.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none'; document.body.append(f);
      C = f.contentWindow.SpeechRecognition || f.contentWindow.webkitSpeechRecognition; if (!C) throw 0;
    } catch { f?.remove(); f = null; C = Rec; }
    const r = new C();
    if (f) r.addEventListener?.('error', e => { if (/not-allowed/.test(e.error)) framed = false; }); // iframe 裡不給用，下次就用原本的方式
    return { r, boxed: !!f, free: () => { const x = f; f = null; if (x) setTimeout(() => x.remove(), 0); } }; // 不在它自己的事件裡拿掉
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* ── 日文標記：漢字《かな》、[字詞|意思]、^ 是錄音的接縫 ── */
  const clean = s => s.replace(/<[^>]*>/g, '').replace(/\[([^|\]]+)\|[^\]]*\]/g, '$1');
  const plain = s => clean(s).replace(/《[^》]*》|\^/g, '').trim();
  const kana = s => clean(s).replace(/\^/g, '').replace(/[一-鿿々〇]+《([^》]+)》/g, '$1').trim();
  const ruby = s => esc(clean(s).replace(/\^/g, '')).replace(/([一-鿿々〇]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>');
  const cut = s => (s.match(/[^。？！?!]*[。？！?!]+[」』）]*|[^。？！?!]+$/g) || []).filter(x => x.trim());

  /* ── 原音：把整段錄音切成一句一句 ── */
  const RATE = 24000;
  async function decode(b64) {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const b = await new Promise((ok, no) => { const p = new C(1, 1, RATE).decodeAudioData(bytes.buffer, ok, no); p?.catch?.(no); });
    return b.getChannelData(0);
  }
  // 在停頓的地方下刀：依每句的假名長度估計位置，挑最接近、停得最久的停頓。找不到回 null
  function split(pcm, parts) {
    if (parts.length < 2) return [pcm];
    const F = RATE / 100, n = Math.floor(pcm.length / F), e = new Float32Array(n); let top = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < F; j++) s += pcm[i * F + j] ** 2; e[i] = Math.sqrt(s / F); top = Math.max(top, e[i]); }
    const gaps = []; let a = -1;
    for (let i = 0; i <= n; i++) { const q = i < n && e[i] < top * .025; if (q && a < 0) a = i; if (!q && a >= 0) { if (a > 5 && i < n - 5 && i - a >= 10) gaps.push([a, i]); a = -1; } }
    const need = parts.length - 1; if (gaps.length < need) return null;
    // 說話的時間（扣掉停頓）才跟假名長度成正比。頓號也可能停，所以句尾和頓號一起跟停頓配對：句尾一定要配到，頓號可以沒停
    const size = t => t.replace(/[、。？！?!…「」『』（）\s]/g, '').length, marks = []; let sum = 0;
    parts.forEach((p, i) => { const c = kana(p).split(/[、…]+/); c.forEach((t, k) => { sum += size(t); marks.push([sum, k === c.length - 1, i]); }); }); marks.pop();
    const talk = n - gaps.reduce((x, [p, r]) => x + r - p, 0); let quiet = 0;
    const at = gaps.map(([p, r]) => { const t = (p - quiet) / 100; quiet += r - p; return [t, (r - p) / 100]; });
    const M = marks.length, G = gaps.length, best = Array.from({ length: M + 1 }, () => Array(G + 1).fill(1e9)), how = best.map(r => r.map(() => 0)); best[0][0] = 0;
    for (let i = 0; i <= M; i++) for (let g = 0; g <= G; g++) {
      const put = (c, h) => { if (c < best[i][g]) { best[i][g] = c; how[i][g] = h; } };
      if (g) put(best[i][g - 1] + .5 + at[g - 1][1], 1); // 多出來的停頓
      if (i && !marks[i - 1][1]) put(best[i - 1][g] + .12, 2); // 頓號沒停
      if (i && g) { const off = Math.abs(at[g - 1][0] - marks[i - 1][0] / sum * talk / 100); if (!marks[i - 1][1] || at[g - 1][1] >= .16 && off < .7) put(best[i - 1][g - 1] + off, 3); }
    }
    if (best[M][G] >= 1e9) return null; const cuts = [];
    for (let i = M, g = G; i || g;) { const h = how[i][g]; if (h === 3 && marks[i - 1][1]) cuts.unshift(Math.round((gaps[g - 1][0] + gaps[g - 1][1]) / 2 * F)); if (h !== 1) i--; if (h !== 2) g--; }
    return [0, ...cuts].map((s, i) => pcm.subarray(s, cuts[i] ?? pcm.length));
  }
  const join = l => { const o = new Float32Array(l.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length; } return o; };
  function wav(pcm) {
    const v = new DataView(new ArrayBuffer(44 + pcm.length * 2)), w = (p, s) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
    return URL.createObjectURL(new Blob([v], { type: 'audio/wav' }));
  }
  const sentences = z => cut(z || '').map(x => x.trim());
  // → [{ t 標記, zh, pcm 沒錄音是 null }]
  async function units(text, zh, clip) {
    const list = []; let t = '', au = [];
    for (const seg of text.split('^')) {
      let parts = cut(seg); if (!parts.length) continue;
      let cutUp = null; const c = await clip(plain(seg));
      if (c) try { const pcm = await decode(c); cutUp = split(pcm, parts); if (!cutUp) { cutUp = [pcm]; parts = [parts.join('')]; } } catch { /* 解不開就用手機語音 */ }
      parts.forEach((p, i) => { t += p; au.push(cutUp?.[i] || null); if (END.test(p)) { list.push({ t, pcm: au.every(Boolean) ? join(au) : null }); t = ''; au = []; } });
    }
    if (t) list.push({ t, pcm: au.every(Boolean) ? join(au) : null });
    const z = sentences(zh), same = z.length === list.length; list.forEach((u, i) => { u.zh = same ? z[i] : ''; });
    // 「はい。」這種太短的，跟下一句一起練
    const out = []; let small = null;
    for (const u of list) {
      const x = small && plain(small.t).length + plain(u.t).length <= 24 && !!small.pcm === !!u.pcm ? { t: small.t + u.t, zh: small.zh + u.zh, pcm: u.pcm && join([small.pcm, u.pcm]) } : (small && out.push(small), u);
      small = plain(x.t).length < 7 ? x : (out.push(x), null);
    }
    if (small) out.push(small);
    if (!same) out.forEach(u => { u.zh = zh || ''; });
    return out;
  }

  /* ── 比對：兩邊都換成平假名。題目標過讀音的字直接照題目念，剩下的才查字典 ── */
  let dict = null;
  const loadDict = () => dict ||= new Promise((ok, no) => {
    const go = () => kuromoji.builder({ dicPath: 'vendor/kuromoji/dict/' }).build((e, t) => e ? no(e) : ok(t));
    if (window.kuromoji) return go();
    const el = document.createElement('script'); el.src = 'vendor/kuromoji/kuromoji-0.1.2.js'; el.onload = go; el.onerror = no; document.head.append(el);
  }).catch(e => { dict = null; throw e; });
  const D = '〇一二三四五六七八九', digits = n => [...n].map(d => D[d]).join('');
  const count = n => { if (n.length > 4 || n[0] === '0') return digits(n); let s = ''; [...n].forEach((d, i) => { const u = ['', '十', '百', '千'][n.length - 1 - i]; if (+d) s += (+d > 1 || !u ? D[d] : '') + u; }); return s; };
  const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  const norm = s => hira(s).toLowerCase().replace(/[^ぁ-ゖーa-z0-9一-鿿々〇]/g, '');
  const read = async s => KANJI.test(s) ? (await loadDict()).tokenize(s).map(x => x.reading && x.reading !== '*' ? x.reading : x.surface_form).join('') : s;
  function lcs(a, b) {
    const n = a.length, m = b.length, d = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
    const hit = Array(n).fill(false); let i = 0, j = 0;
    while (i < n && j < m) if (a[i] === b[j]) { hit[i++] = true; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++;
    return { hit, common: d[0][0] };
  }
  // 「ー」換成前一個字的母音（ボール → ぼうる、エー → えい），發音一樣的寫法才對得起來。字數不變，畫線的位置不會跑掉
  const ROWS = [['あ', 'あかさたなはまやらわがざだばぱぁゃ'], ['い', 'いきしちにひみりぎじぢびぴぃ'], ['う', 'うくすつぬふむゆるぐずづぶぷぅゅゔ'], ['い', 'えけせてねへめれげぜでべぺぇ'], ['う', 'おこそとのほもよろをごぞどぼぽぉょ']];
  const long = a => a.map((c, i) => c === 'ー' && ROWS.find(r => r[1].includes(a[i - 1]))?.[0] || c);
  // 念對了，但手機會寫成別的樣子、字典又念不對的字：[題目的念法, 手機的寫法]。只有題目裡有這個字才換
  const SPELL = [['えい', /^\s*(?:a|えー|エー|ええ)[\s。．.！!？?]*$/i], ['からあげ', /[唐空]揚げ?|から揚げ?/g], ['とんかつ', /豚かつ/g], ['なす', /茄子/g], ['さびしい', /さみしい|サミシイ|[寂淋]しい/g], ['さみしい', /さびしい|[寂淋]しい/g]];
  async function score(text, said) {
    const src = clean(text).normalize('NFKC').replace(/\^/g, ''), pairs = [...src.matchAll(/([一-鿿々〇]+)《([^》]+)》/g)].map(x => [x[1], x[2]]).sort((a, b) => b[0].length - a[0].length);
    let note = '', best = null;
    const soft = async s => { try { return await read(s); } catch { note = '讀音字典載入失敗，漢字寫法不同的地方可能會算錯'; return s; } };
    const goal = [...norm(await soft(kana(src).replace(/\d+/g, count)))];
    const asked = goal.join(''), spell = t => SPELL.reduce((t, [k, re]) => (k === 'えい' ? asked === k : asked.includes(k)) ? t.replace(re, k) : t, t);
    for (const f of /\d/.test(said.normalize('NFKC')) ? [count, digits] : [count]) {
      const raw = said.normalize('NFKC').replace(/\d+/g, f); let s = raw; for (const [k, r] of pairs) s = s.replaceAll(k, r);
      // 聽成同音的別的字（風 → 風邪）時，照題目換讀音會換壞，所以整句查字典的也算一次，取高的
      for (const x of new Set([s, raw, spell(s), spell(raw)])) {
        const got = [...norm(await soft(x))], { hit, common } = lcs(long(goal), long(got)), n = goal.length + got.length, p = n ? Math.round(common * 200 / n) : 0;
        if (!best || p > best.p) best = { p, hit };
      }
    }
    return { p: best.p, goal, hit: best.hit, note };
  }

  /* ── 畫面 ── */
  const css = document.createElement('style');
  css.textContent = `
.flw{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:#150f2899;font:500 16px/1.6 "Zen Maru Gothic","Hiragino Maru Gothic ProN","PingFang TC",sans-serif}
.flw>div{box-sizing:border-box;width:100%;max-width:560px;max-height:88%;overflow-y:auto;overscroll-behavior:contain;background:#fff7ea;color:#2c2548;border-radius:20px 20px 0 0;padding:10px 18px calc(18px + env(safe-area-inset-bottom,0px))}
@media(min-width:620px){.flw{align-items:center}.flw>div{border-radius:20px}}
.flw p{margin:0}.flw header{all:unset;display:flex;align-items:center;gap:10px;min-height:44px}.flw header b{flex:1;font-size:16px}
.flw button{font:inherit;font-weight:700;min-height:46px;padding:0 12px;border:0;border-radius:12px;background:#efe3cf;color:#2c2548;cursor:pointer}
.flw button:disabled{opacity:.4;cursor:default}.flw button:focus-visible{outline:3px solid #d8503d;outline-offset:2px}
.flw .x{background:none;margin-right:-12px}.flw .t{font-family:"Klee One","Hiragino Maru Gothic ProN",sans-serif;font-weight:600;font-size:22px;line-height:2;overflow-wrap:anywhere}.flw rt{font-size:12px;font-weight:400;color:#665a80}
.flw .z{font-size:15px;color:#665a80}.flw .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-top:10px}
.flw .rec{background:#b93a29;color:#fff}.flw .on{background:#2c2548;color:#fff}
.flw .r{margin-top:12px;padding:10px 14px;border-radius:12px;background:#fff;min-height:48px}.flw .r b{font-size:20px}.flw .good{color:#2b6b40}.flw .bad{color:#b93a29}
.flw mark{background:none;color:#b93a29;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:5px}.flw .k{font-size:18px;line-height:1.9;overflow-wrap:anywhere}
.flw form{margin-top:10px;font-size:14px}.flw form div{display:flex;gap:8px;margin-top:4px}.flw input{flex:1;min-width:0;font:inherit;font-size:16px;padding:0 12px;border:1px solid #8d829f;border-radius:12px;background:#fff;color:inherit}
.flw [hidden]{display:none!important}
.flw.app{--f:color-mix(in srgb,var(--text-primary) 5%,var(--bg-primary));--s:color-mix(in srgb,var(--text-primary) 78%,var(--bg-primary));--g:color-mix(in srgb,#2fae6b 70%,var(--text-primary));--b:color-mix(in srgb,#ff5b5b 70%,var(--text-primary));z-index:2100;background:#0008;font-family:Inter,"Noto Sans TC","Noto Sans JP",sans-serif}
.flw.app>div{background:var(--f);color:var(--text-primary);border-top:1px solid color-mix(in srgb,var(--text-primary) 20%,var(--bg-primary))}
.flw.app button{background:color-mix(in srgb,var(--text-primary) 12%,var(--bg-primary));color:var(--text-primary);font-weight:600}.flw.app .x{background:none}.flw.app .on{background:var(--accent-primary);color:#fff}.flw.app .rec{background:#b93a29;color:#fff}
.flw.app .t{font-family:"Noto Sans JP","Hiragino Sans",sans-serif;font-size:32px;font-weight:700;line-height:1.7;text-align:center}.flw.app .z{color:var(--s)}.flw.app>div>.z{text-align:center;font-size:17px}.flw.app rt{color:var(--s)}
.flw.app .r{background:color-mix(in srgb,var(--text-primary) 9%,var(--bg-primary))}.flw.app .good{color:var(--g)}.flw.app .bad,.flw.app mark{color:var(--b)}.flw.app input{background:var(--bg-primary);border-color:var(--s)}.flw.app button:focus-visible{outline-color:var(--accent-primary)}
.flw.in{position:absolute;align-items:stretch;background:none}.flw.in>div{max-width:none;max-height:none;border:0;border-radius:inherit;padding:16px 20px}`;
  document.head.append(css);
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const A = player(); let box = null, host = null, list = [], at = 0, mine = null, take = 0, live = null, deaf = false, stopNow = null, showText = true, saved = true, was = null;
  try { saved = localStorage.getItem('crystal_follow_text') !== '0'; } catch { /* 讀不到就顯示 */ }
  const q = s => box.querySelector(s), tell = h => { q('.r').innerHTML = h; };

  /* 播放：一次只播一個，新的會蓋掉舊的 */
  let settle = null;
  const stop = () => { A.onended = A.onerror = null; A.pause(); if (synth && (synth.speaking || synth.pending)) synth.cancel(); settle?.(false); settle = null; };
  const play = (url, rate = 1) => new Promise(ok => { stop(); settle = ok; const end = v => { if (settle === ok) { settle = null; ok(v); } };
    A.onended = () => end(true); A.onerror = () => end(false); A.src = url; A.defaultPlaybackRate = A.playbackRate = rate; A.play().catch(() => end(false)); });
  const phone = (t, rate) => new Promise(ok => { stop(); if (!synth) return ok(false); settle = ok; const end = () => { if (settle === ok) { settle = null; ok(true); } };
    const u = window.__say = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = rate; if (!IOS && host.voice) u.voice = host.voice; u.onend = u.onerror = end; synth.speak(u); setTimeout(end, 4000 + t.length * 400); });
  const model = (slow) => { const u = list[at]; if (!u) return Promise.resolve(false); if (!u.pcm) return phone(plain(u.t), slow ? .6 : .88); u.url ||= wav(u.pcm); return play(u.url, slow ? .72 : 1); };

  const save = () => { try { localStorage.setItem('crystal_follow_text', saved ? '1' : '0'); } catch { /* 存不了就算了 */ } };
  function wipe() { take++; live?.cancel(); live = null; if (mine) URL.revokeObjectURL(mine); mine = null; }
  function paint() {
    if (!box) return; const u = list[at], b = !!live;
    q('header b').textContent = list.length > 1 ? `跟讀　${at + 1}／${list.length}` : '跟讀';
    q('.t').innerHTML = u ? ruby(u.t) : ''; q('.z').textContent = u?.zh || ''; q('.t').hidden = q('.z').hidden = !showText; q('.eye').textContent = showText ? '蓋住文字' : '顯示文字';
    q('.a').disabled = q('.s').disabled = !u || b; q('.rec').disabled = !u || b && live.kind !== 'rec'; q('.rec').textContent = live?.kind === 'rec' ? (live.ready ? '說完了，停止' : '開啟麥克風…') : mine ? '再錄一次' : SPLIT ? '錄下來聽' : '換我說';
    q('.say').hidden = !SPLIT; q('.say').disabled = !u || b; q('.say').textContent = live?.kind === 'say' ? (live.ready ? '正在聽，請說…' : '等一下…') : '說一次打分';
    q('.m').hidden = !mine || b; q('.nav').hidden = list.length < 2; q('.p').disabled = b || !at; q('.n').disabled = b || at >= list.length - 1; q('form').hidden = !deaf || b; q('.go').hidden = !host.next; q('.go').disabled = b;
  }
  const START = SPLIT ? '先聽原音，再跟著說。「錄下來聽」可以聽自己的聲音，「說一次打分」看哪裡沒說到。' : '先聽原音，再按「換我說」跟著說一次。';
  function move(i) { wipe(); at = i; tell(START); paint(); model(); }
  async function judge(said, id) {
    said = said.trim(); if (!said) return false; tell('比對中…'); const slow = setTimeout(() => { if (id === take && box) tell('比對中…第一次要下載讀音字典，約 17MB'); }, 1500);
    const r = await score(list[at].t, said); clearTimeout(slow); if (id !== take || !box) return true;
    const c = r.p >= 85 ? 'good' : r.p >= 60 ? '' : 'bad', w = r.p >= 95 ? '說得很清楚！' : r.p >= 85 ? '很接近了！' : r.p >= 60 ? '大部分都對，畫線的地方再練一次。' : '再聽一次慢速，跟著說看看。';
    tell(`<p><b class="${c}">${r.p} 分</b>　${w}</p><p class="k" lang="ja">${r.goal.map((x, i) => r.hit[i] ? esc(x) : `<mark>${esc(x)}</mark>`).join('')}</p><p class="z">聽到的是「<span lang="ja">${esc(said)}</span>」${r.note ? `<br>${r.note}` : ''}</p>`);
    return true;
  }
  const why = c => /not-allowed/.test(c) ? '語音辨識沒有權限。iPhone 要到「設定 › 一般 › 鍵盤」打開聽寫。' : c === 'network' ? '打分要連網路。' : '現在沒辦法打分。';

  /* 錄音。電腦、Android 同時辨識，說完直接有分數 */
  async function record() {
    if (live?.kind === 'rec') { stopNow?.(); return; }
    if (live) return;
    stop(); if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { tell('這個瀏覽器不能錄音，請用 Safari 或 Chrome。'); return; }
    if (mine) URL.revokeObjectURL(mine); mine = null;
    const id = ++take, me = live = { kind: 'rec', ready: false, cancel() {} }; paint(); tell('準備中…');
    mode('play-and-record'); let stream; const free = () => stream?.getTracks().forEach(t => t.stop());
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { if (id !== take) return; live = null; paint(); tell(e?.name === 'NotAllowedError' ? '麥克風沒有開放，請在瀏覽器設定允許這個網站使用麥克風。' : '麥克風打不開，請再按一次。'); return; }
    if (id !== take || !box) { free(); return; }
    const bits = []; let rec, heard = '', err = '', recog = null, over = false, recogEnd = Promise.resolve();
    const off = () => { over = true; clearTimeout(me.timer); if (rec && rec.state !== 'inactive') { rec.stop(); setTimeout(free, 600); } else free(); try { recog?.stop(); } catch { /* 已經停了 */ } };
    me.cancel = () => { off(); free(); }; stopNow = off;
    try { rec = new MediaRecorder(stream); rec.ondataavailable = e => { if (e.data.size) bits.push(e.data); };
      rec.onstop = async () => {
        free(); clearTimeout(me.timer); if (!over) off(); if (id !== take || !box) return;
        if (Rec && !SPLIT) { tell('比對中…'); await Promise.race([recogEnd, new Promise(ok => setTimeout(ok, 3000))]); if (id !== take || !box) return; }
        live = null; if (bits.length) mine = URL.createObjectURL(new Blob(bits, { type: rec.mimeType || 'audio/webm' })); paint();
        if (!bits.length) { tell('沒有錄到聲音，請再錄一次。'); return; }
        if (SPLIT) { tell('錄好了。按「原音＋我的」比比看，要分數就按「說一次打分」。'); return; }
        if (!await judge(heard, id)) tell(!Rec ? '錄好了。這個瀏覽器不能打分，按「原音＋我的」比比看。' : `${err || '沒聽清楚你說什麼。'}可以按「聽我的」確認有沒有錄到，或再錄一次。`);
      };
      rec.start(); } catch { free(); live = null; paint(); tell('錄音沒有開始，請再按一次。'); return; }
    if (Rec && !SPLIT) try {
      recog = window.__follow = new Rec(); recog.lang = 'ja-JP'; recog.continuous = recog.interimResults = true;
      recogEnd = new Promise(ok => { recog.onend = ok; });
      recog.onresult = e => { heard = [...e.results].map(x => x[0].transcript).join(''); if (id === take && live === me && box) tell(esc(heard)); };
      recog.onerror = e => { if (!/no-speech|aborted/.test(e.error)) err = why(e.error); }; recog.start();
    } catch { recog = null; recogEnd = Promise.resolve(); }
    me.ready = true; me.timer = setTimeout(off, 25000); paint(); tell('請說。說完按「停止」。');
  }

  /* iPhone 打分：先念「どうぞ。」，念完馬上聽，讓它自己結束 */
  function listen() {
    if (live) return; stop(); const id = ++take, me = live = { kind: 'say', ready: false }; let r = null, free = () => {}, heard = '', timer = 0, over = false, err = '';
    paint(); tell(WEB ? '等一下…' : '聽到「どうぞ」之後再說。');
    const kill = () => { try { r?.abort(); } catch { /* 已經停了 */ } free(); };
    const end = async () => { if (over) return; over = true; clearTimeout(timer); free(); if (id !== take || !box) return; live = null; deaf = !heard; paint();
      if (!await judge(heard, id)) tell(err || '沒有收到你的聲音，這是 iPhone 系統的問題。可以再按一次，或用下面的輸入框，按鍵盤上的麥克風說。'); };
    const limit = s => { clearTimeout(timer); timer = setTimeout(() => { end(); kill(); }, s * 1000); }; // 只有等太久才打斷
    me.cancel = () => { over = true; clearTimeout(timer); if (r) { const late = setTimeout(kill, 6000); r.onend = () => { clearTimeout(late); free(); }; } };
    let gone = false; const go = () => { if (gone || over) return; gone = true;
      ({ r, free } = mic()); window.__follow = r; r.lang = 'ja-JP'; r.continuous = false; r.interimResults = true;
      r.onspeechstart = () => limit(20); r.onresult = e => { if (over) return; heard = [...e.results].map(x => x[0].transcript).join(''); tell(esc(heard)); limit(5); };
      r.onerror = e => { if (!/no-speech|aborted/.test(e.error)) { err = why(e.error); end(); } }; r.onend = end;
      mode('play-and-record'); const said = () => { if (over || me.ready) return; me.ready = true; paint(); tell('請說，說完會自動打分。'); limit(8); };
      if (WEB) { r.addEventListener('audiostart', said); setTimeout(said, 2500); }
      try { r.start(); } catch { end(); return; } if (WEB) limit(11); else said(); };
    if (!synth || WEB) return warmOnce(go);
    const u = window.__say = new SpeechSynthesisUtterance('どうぞ。'); u.lang = 'ja-JP'; u.onend = u.onerror = go; synth.speak(u); setTimeout(go, 3000);
  }

  /* 遊戲裡開口回答用：做法跟 listen 一樣，不開跟讀畫面。on = { ready, text, end(聽到的話, 錯誤) }
     模擬對話多給：quick 電腦上不先念「どうぞ」（iPhone 一定要念）、auto 不是按按鈕開始的、wait(聽到的話) 回幾秒沒新的字就收 */
  // cue 'silent' 是換成聽不到的短聲音。沒收到聲音就改回念どうぞ，到重新整理為止；換了播放方式的不用，念了也沒幫助
  let cueBad = false; const cueOf = t => WEB ? 'none' : cueBad ? 'full' : t?.cue || 'full';
  // 麥克風關好才能播下一句。iPhone 關麥克風時系統會「嘟」一聲、把別的聲音壓小，關不掉，所以先切回播放模式，等它過了再說
  const GAP = WEB ? trial.gap || 900 : IOS ? 450 : 0, back = () => { if (WEB) setTimeout(() => { if (!ear) { mode('playback'); prime(); } }, 150); };
  // 等的時候先播一段聽不到的極小雜音：iPhone 要真的有聲音在播，才會把音量拉回來。沒有這段的話，店員的開頭會變小聲
  function prime() {
    try { const c = audio(), n = Math.round(c.sampleRate * (GAP / 1000 + .3)), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() - .5) * .001;
      if (c.state !== 'running') c.resume().catch(() => {}); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(); } catch { /* 沒有就算了 */ }
  }
  let ear = null;
  function hear(on) {
    const T = on.trial || (on.quick || WEB ? trial : null), cue = on.trial ? T.cue || 'full' : cueOf(T);
    ear?.(); let r = null, free = () => {}, heard = '', timer = 0, over = false, err = '', gone = false;
    const kill = () => { try { r?.abort(); } catch { /* 已經停了 */ } free(); };
    const end = () => { if (over) return; over = true; clearTimeout(timer); free(); ear = null; if (IOS && cue !== 'full' && !on.trial && !heard && !err) cueBad = true; on.log?.('end'); back(); setTimeout(() => on.end(heard.trim(), err), GAP); };
    const limit = (s, soft) => { clearTimeout(timer); timer = setTimeout(() => { end(); if (!soft) kill(); }, s * 1000); }; // soft：只拿掉 iframe，不打斷
    ear = () => { over = true; clearTimeout(timer); kill(); ear = null; back(); };
    const go = () => { if (gone || over) return; gone = true;
      const was = framed; let boxed; ({ r, free, boxed } = mic());
      if (on.log) for (const k of ['start', 'audiostart', 'speechstart', 'speechend', 'audioend']) r.addEventListener(k, () => on.log(k)); window.__hear = r; r.lang = 'ja-JP'; r.continuous = false; r.interimResults = true;
      r.onspeechstart = () => limit(20); r.onresult = e => { if (over) return; heard = [...e.results].map(x => x[0].transcript).join(''); on.log?.('result'); on.text(heard);
        const full = on.wait?.(heard), soon = T?.fast && (!IOS || boxed); if (full && soon) limit(.7, IOS); else limit(!IOS && full || 5); };
      r.onerror = e => { if (on.auto) framed = was; if (!/no-speech|aborted/.test(e.error)) { err = why(e.error); end(); } }; r.onend = end;
      // 麥克風真的開了才叫人說，不然第一個字會漏掉
      if (WEB) { mode('play-and-record'); let told = false; const tellReady = () => { if (told || over || heard) return; told = true; on.ready(); limit(8); }; r.addEventListener('audiostart', tellReady); setTimeout(tellReady, 2500); }
      try { r.start(); } catch { if (on.auto) err = '麥克風沒有打開。'; end(); return; } if (WEB) limit(11); else { on.ready(); limit(8); } };
    if (!synth || on.quick && !IOS || cue === 'none') return warmOnce(go);
    const u = window.__say = new SpeechSynthesisUtterance(cue === 'silent' ? 'あ' : 'どうぞ。'); u.lang = 'ja-JP'; if (cue === 'silent') { u.volume = 0; u.rate = 2; }
    u.onend = u.onerror = go; synth.speak(u); setTimeout(go, cue === 'silent' ? 1200 : 3000);
  }

  function close() {
    if (!box) return; wipe(); stop(); list.forEach(u => u.url && URL.revokeObjectURL(u.url)); list = []; box.remove(); box = null; api.on = false;
    const d = host.done; host = null; was?.focus?.({ preventScroll: true }); d?.();
  }
  // 一定要在點擊當下呼叫，iPhone 才放行聲音
  async function open(o) {
    if (box || !o.text) return; host = o; api.on = true; showText = o.show ?? saved; deaf = false; was = document.activeElement; A.src = SILENT; A.play().catch(() => {});
    box = document.createElement('div'); box.className = `flw${o.skin ? ` ${o.skin}` : ''}${o.into ? ' in' : ''}`; const me = box;
    box.innerHTML = `<div role="dialog" aria-modal="true" aria-label="跟讀練習"><header><b></b><button type="button" class="eye"></button><button type="button" class="x">關閉</button></header>
<p class="t" lang="ja"></p><p class="z"></p><div class="two"><button type="button" class="a">聽原音</button><button type="button" class="s">慢速</button></div>
<div class="two"><button type="button" class="rec"></button><button type="button" class="say on" hidden></button></div><div class="two m" hidden><button type="button" class="me">聽我的</button><button type="button" class="both">原音＋我的</button></div>
<div class="r" aria-live="polite">準備中…</div><form hidden><label for="flwT">切到日文鍵盤，按鍵盤上的麥克風說</label><div><input id="flwT" lang="ja" autocomplete="off" autocapitalize="off" enterkeyhint="send"><button>打分</button></div></form>
<div class="two nav" hidden><button type="button" class="p">上一句</button><button type="button" class="n">下一句</button></div><div class="two"><button type="button" class="go" hidden>下一張</button></div></div>`;
    const on = (c, f) => { q(c).onclick = f; };
    on('.x', close); box.onclick = e => { if (e.target === me && !live) close(); };
    on('.eye', () => { showText = !showText; if (host.show === undefined) saved = showText, save(); paint(); });
    on('.a', () => model()); on('.s', () => model(true)); on('.rec', record); on('.say', listen); on('.me', () => play(mine));
    on('.both', async () => { const id = take; if (await model() && id === take && mine) { await new Promise(ok => setTimeout(ok, 350)); if (id === take && mine && !live) play(mine); } });
    on('.go', () => { const f = host.next; close(); f?.(); }); on('.p', () => move(at - 1)); on('.n', () => move(at + 1));
    q('form').onsubmit = e => { e.preventDefault(); const i = q('input'), v = i.value; if (!v.trim() || live) return; i.value = ''; i.blur(); judge(v, ++take); };
    list = []; at = 0; (o.into || document.body).append(box); paint(); q('.x').focus({ preventScroll: true });
    const l = await units(o.text, o.zh, o.clip || (() => undefined)); if (box !== me) return;
    list = l; move(0);
  }
  addEventListener('keydown', e => { if (box && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, { capture: true });
  addEventListener('visibilitychange', () => { if (document.hidden && box && live?.kind === 'rec') stopNow?.(); });
  const api = { on: false, canHear: !!Rec, ios: IOS, get cue() { return IOS ? cueOf(trial) : 'none'; }, get fast() { return !!trial?.fast; }, get hearing() { return !!ear; }, rest: () => ear?.(), web: WEB, gap: GAP, ready: warmOnce, prep: () => mode('play-and-record'), back, audio, player, warm, hear, mic, open, close, units, score, plain, kana };
  return api;
})();
