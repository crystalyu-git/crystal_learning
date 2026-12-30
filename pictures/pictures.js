/* 看圖學日文：知識庫選日文時，最上面有「接著學」「複習釘選的字」「全部類別」；點進去一張一張看圖、聽聲音，文字先藏起來，可以跟讀。
   資料在 data.js，跟讀用 follow.js，聲音是 voice/pic-{類別}.json（VOICEVOX 四国めたん），下載不到就用手機的語音。
   看過哪幾張記在 localStorage 的 crystal_pictures、釘選的記在 crystal_picture_pins，都是 { 類別: [單字 id] }，不影響複習的卡片。最後學的是哪一類記在 crystal_picture_last。
   全部類別那頁：id 和 id+2 是同一類的第 1、2 組，合成一格；加新類別要放進下面的 GROUPS，沒放的會出現在「其他」 */
window.Pictures = (() => {
  const CATS = window.PICTURES || [], KEY = 'crystal_pictures', PINS = 'crystal_picture_pins', LAST = 'crystal_picture_last', VER = document.currentScript?.src.split('?')[1] || '';
  const GROUPS = [['吃的', 'veg fruit food kitchen washoku'], ['生活', 'home clothes school hobby event japan'], ['出門', 'station town travel position'], ['自然', 'animal sea bug nature weather'], ['人和感覺', 'body people mood'], ['動作和形容', 'color action adj']].map(([name, ids]) => ({ name, ids: ids.split(' ') }));
  const NAMES = { people: '家人、朋友和工作', color: '顏色和花紋' }; // 兩組名字不一樣的，合起來叫什麼
  const byId = new Map(CATS.map(c => [c.id, c])), topics = CATS.filter(c => !(c.id.endsWith('2') && byId.has(c.id.slice(0, -1)))).map(c => ({ id: c.id, name: NAMES[c.id] || c.name, sets: [c, byId.get(c.id + '2')].filter(Boolean) }));
  { const rest = topics.filter(t => !GROUPS.some(g => g.ids.includes(t.id))); if (rest.length) GROUPS.push({ name: '其他', ids: rest.map(t => t.id) }); }
  const topicOf = c => topics.find(t => t.sets.includes(c)), OWNER = new Map(CATS.flatMap(c => c.words.map(w => [w, c]))), own = w => OWNER.get(w);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const plain = w => w.jp.replace(/《[^》]*》/g, ''), kana = w => w.jp.replace(/[一-鿿々]+《([^》]*)》/g, '$1');
  const ruby = w => w.jp.replace(/([一-鿿々]+)《([^》]*)》/g, '<ruby>$1<rt>$2</rt></ruby>');
  const ICON = { x: '<path d="M6 6l12 12M18 6L6 18"/>', l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>', say: '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>', mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
    find: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    pin: '<path d="M9 3h6l-1 6 4 4v2H6v-2l4-4zM12 15v6"/>' };
  const ic = n => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none">${ICON[n]}</svg>`;
  const cover = c => `<svg viewBox="0 0 420 260" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">${c.cover}</svg>`;
  // 背景往四周多畫一些，直式、橫式的框都用同一張圖，主體不會被切掉
  const scene = (w, c = own(w)) => `<svg viewBox="60 0 300 320" preserveAspectRatio="xMidYMid meet" fill="none" aria-hidden="true" style="overflow:visible"><rect x="-900" y="-900" width="2220" height="1140" fill="${(w.bg || c.bg)[0]}"/><rect x="-900" y="236" width="2220" height="1000" fill="${(w.bg || c.bg)[1]}"/>${w.air ? '' : '<ellipse cx="210" cy="256" rx="84" ry="13" fill="#000" opacity=".16"/>'}<g transform="translate(95 42) scale(1.15)">${w.art}</g></svg>`;

  /* ── 進度 ── */
  const load = (key = KEY) => { try { const x = JSON.parse(localStorage.getItem(key)); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
  const seen = (c, key) => { const l = load(key)[c.id]; return Array.isArray(l) ? c.words.filter(w => l.includes(w.id)) : []; };
  function mark(c, w) { const x = load(), l = Array.isArray(x[c.id]) ? x[c.id] : []; if (l.includes(w.id)) return; x[c.id] = [...l, w.id]; try { localStorage.setItem(KEY, JSON.stringify(x)); } catch { /* 存不了就算了 */ } }

  const pinned = c => seen(c, PINS), sum = (t, key) => t.sets.reduce((n, c) => n + seen(c, key).length, 0), size = t => t.sets.reduce((n, c) => n + c.words.length, 0), done = c => seen(c).length >= c.words.length;
  const allPins = () => list.flatMap(pinned), isPin = w => pinned(own(w)).includes(w);
  function togglePin(c, w) { const x = load(PINS), l = Array.isArray(x[c.id]) ? x[c.id] : []; x[c.id] = l.includes(w.id) ? l.filter(i => i !== w.id) : [...l, w.id]; try { localStorage.setItem(PINS, JSON.stringify(x)); } catch { /* 存不了就算了 */ } }
  // 有釘選時：釘選的排最前面，再來是還沒學過的，最後才是學過的。沒有釘選就照原本的順序
  function order(c) { const p = pinned(c); if (!p.length) return c.words; const s = seen(c), rank = w => p.includes(w) ? 0 : s.includes(w) ? 2 : 1; return [...c.words].sort((a, b) => rank(a) - rank(b)); }

  // 每一群裡釘選多的類別排前面，一樣多就照原本的順序。學到一半不重排，回到選類別的地方才排
  let groups = [], list = [...CATS];
  function sortCats() { if (box) return; groups = GROUPS.map(g => { const l = g.ids.map(id => topics.find(t => t.id === id)).filter(Boolean), n = new Map(l.map(t => [t, sum(t, PINS)])); return { name: g.name, topics: l.sort((a, b) => n.get(b) - n.get(a)) }; }); list = groups.flatMap(g => g.topics.flatMap(t => t.sets)); }
  // 點一類時開哪一組：還沒學完的那組，都學完就從第 1 組
  const pick = t => t.sets.find(c => !done(c)) || t.sets[0];
  // 接著學：上次那一類；學完了就往後找還沒學完的
  function resume() {
    let last = null; try { last = byId.get(localStorage.getItem(LAST)); } catch { /* 讀不到就當作沒有 */ }
    last ||= [...list].reverse().find(c => seen(c).length && !done(c)); const i = last ? list.indexOf(last) : 0;
    return [...list.slice(i), ...list.slice(0, i)].find(c => !done(c)) || last || list[0];
  }

  /* ── 聲音：整個畫面共用一個 Audio，第一次在點擊當下播過，之後滑到下一張 iPhone 才會放行 ── */
  const packs = {}, clips = {}, A = new Audio();
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const fetchPack = c => packs[c.id] ||= fetch(`voice/pic-${c.id}.json${VER ? `?${VER}` : ''}`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(p => clips[c.id] = p).catch(() => { delete packs[c.id]; });
  let turn = 0;
  function hush() { turn++; A.onended = A.onerror = null; A.pause(); const s = window.speechSynthesis; if (s && (s.speaking || s.pending)) s.cancel(); box?.querySelectorAll('.saying').forEach(x => x.classList.remove('saying')); lamp(); }
  function lamp() { box?.querySelectorAll('.pic-say span').forEach(s => { s.textContent = s.closest('.saying') ? '正在播放' : '點圖聽聲音'; }); }
  async function say() {
    if (!box) return; hush(); const id = turn, i = at, w = words[i], c = own(w), el = cards()[i];
    if (!clips[c.id]) { A.src = SILENT; A.play().catch(() => {}); await Promise.race([fetchPack(c), new Promise(ok => setTimeout(ok, 2500))]); if (id !== turn || !box) return; }
    const end = () => { if (id === turn) { el.classList.remove('saying'); lamp(); } }, b = clips[c.id]?.[plain(w)];
    const start = () => { el.classList.add('saying'); lamp(); mark(c, w); };
    if (b) { A.src = `data:audio/mpeg;base64,${b}`; A.onended = A.onerror = end; start(); A.play().catch(end); return; } // 瀏覽器不放行時就等使用者點圖
    const s = window.speechSynthesis; if (!s) return;
    const u = window.__pic = new SpeechSynthesisUtterance(plain(w)); u.lang = 'ja-JP'; u.rate = .85; u.onend = u.onerror = end; start(); s.speak(u);
  }

  /* ── 用滑鼠拖著滑（手機本來就能滑）── */
  function draggable(row, settle) {
    let x0 = 0, s0 = 0, down = false, moved = false;
    row.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = false; x0 = e.clientX; s0 = row.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const d = e.clientX - x0; if (!moved && Math.abs(d) < 6) return; moved = true; row.classList.add('dragging'); row.scrollLeft = s0 - d; });
    addEventListener('pointerup', () => { if (!down) return; down = false; if (!moved) return; settle(row.scrollLeft - s0); setTimeout(() => { moved = false; }, 0); });
    row.addEventListener('dragstart', e => e.preventDefault());
    row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  // 平滑捲動時要先關掉吸附，不然有的瀏覽器會直接跳過去
  function glide(row, left) { row.classList.remove('dragging'); row.scrollTo({ left, behavior: calm.matches ? 'auto' : 'smooth' }); }
  const pos = (row, el) => el.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft - (parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0);
  const nearest = row => { const max = row.scrollWidth - row.clientWidth, l = [...row.children]; if (max > 0 && row.scrollLeft >= max - 4) return l.length - 1; let b = 0, d = 1e9; l.forEach((x, i) => { const v = Math.abs(pos(row, x) - row.scrollLeft); if (v < d) { d = v; b = i; } }); return b; };

  /* ── 知識庫最上面：接著學、複習釘選、全部類別 ── */
  let host = null;
  const bar = '<span class="pic-bar"><i></i></span>', fact = (n, t) => n ? n >= t ? `${t} 張都學過了` : `學過 ${n} 張，共 ${t} 張` : `還沒開始，共 ${t} 張`;
  function build() {
    host.innerHTML = `<h2>看圖學日文</h2><div class="pics-home"><button type="button" class="pics-go"><span class="pics-cover"></span><span class="pics-info"><small></small><b></b><small></small>${bar}</span></button>
<button type="button" class="pics-link pics-pins">${ic('pin')}<span><small>複習釘選的字</small><b></b></span></button><button type="button" class="pics-link pics-all">${ic('find')}<span><small>全部類別</small><b>${topics.length} 類</b></span></button></div>`;
    host.querySelector('.pics-go').onclick = e => open(resume(), e.currentTarget, { resume: true });
    host.querySelector('.pics-pins').onclick = e => { const words = allPins(); if (words.length) open({ id: '', name: '釘選的字', words }, e.currentTarget); };
    host.querySelector('.pics-all').onclick = openAll;
  }
  function refresh() {
    if (!host || box) return; sortCats(); const c = resume(), n = seen(c).length, t = c.words.length, go = host.querySelector('.pics-go'), [a, b] = go.querySelectorAll('small'), p = allPins().length, pins = host.querySelector('.pics-pins');
    if (go.dataset.id !== c.id) { go.dataset.id = c.id; go.querySelector('.pics-cover').innerHTML = cover(c); }
    a.textContent = n >= t ? '全部學完了，再看一次' : list.some(x => seen(x).length) ? '接著學' : '從這裡開始'; go.querySelector('b').textContent = c.name; b.textContent = fact(n, t); go.querySelector('.pic-bar i').style.width = `${n * 100 / t}%`;
    pins.disabled = !p; pins.querySelector('b').textContent = p ? `${p} 張` : '還沒有釘選';
    if (!host.hidden) fetchPack(c); // 先下載接著要學的那一類
  }
  // 知識庫每次重畫都會叫一次。搜尋或篩選時收起來，捲動位置跟著補回去，正在打字的輸入框才不會跳走
  function mount(el, on) {
    if (!el || !CATS.length) return; if (host !== el) { host = el; build(); }
    const was = !host.hidden, before = host.offsetHeight; host.hidden = !on;
    if (on) refresh();
    if (was !== on && scrollY > 0) scrollBy({ top: on ? host.offsetHeight : -before, behavior: 'instant' });
  }

  /* ── 全部類別：分群、搜尋 ── */
  let all = null, group = '';
  const lock = () => { document.documentElement.style.overflow = box || all ? 'hidden' : ''; };
  const norm = x => x.toLowerCase().replace(/\s/g, '').replace(/[ァ-ヶ]/g, k => String.fromCharCode(k.charCodeAt(0) - 96));
  function openAll() {
    if (all || box) return; group = ''; all = document.createElement('div'); all.className = 'pic pic-all'; all.setAttribute('role', 'dialog'); all.setAttribute('aria-modal', 'true'); all.setAttribute('aria-label', '看圖學日文，全部類別');
    all.innerHTML = `<div class="pica"><div class="pica-head"><button type="button" class="pic-round pica-back" aria-label="回知識庫">${ic('x')}</button><h1>全部類別</h1></div>
<label class="pica-find">${ic('find')}<input type="search" enterkeyhint="search" autocomplete="off" placeholder="找中文或日文，例如：傘" aria-label="找中文或日文"></label>
<div class="pica-chips">${['', ...GROUPS.map(g => g.name)].map(g => `<button type="button" data-g="${g}" aria-pressed="${!g}">${g || '全部'}</button>`).join('')}</div><div class="pica-list"></div></div>`;
    document.body.append(all); lock(); const chips = all.querySelector('.pica-chips'), input = all.querySelector('input');
    all.querySelector('.pica-back').onclick = closeAll; input.oninput = drawAll; input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) input.blur(); };
    chips.onclick = e => { const b = e.target.closest('button'); if (!b) return; group = b.dataset.g; [...chips.children].forEach(x => x.setAttribute('aria-pressed', x === b)); drawAll(); };
    draggable(chips, () => chips.classList.remove('dragging'));
    all.querySelector('.pica-list').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) { const [id, w] = b.dataset.w.split('/'), c = byId.get(id); open(c, b, { word: c.words.find(x => x.id === w) }); } else open(pick(topics.find(t => t.id === b.dataset.t)), b); };
    drawAll(); all.querySelector('.pica-back').focus({ preventScroll: true });
  }
  function tile(t) { const n = sum(t), z = size(t), p = sum(t, PINS); return `<button type="button" class="pica-tile" data-t="${t.id}">${cover(t.sets[0])}${p ? `<span class="pics-pin">釘選 ${p} 張</span>` : ''}<b>${t.name}</b><small>${n ? n >= z ? '都學過了' : `學過 ${n}／${z}` : `${z} 張`}</small><span class="pic-bar"><i style="width:${n * 100 / z}%"></i></span></button>`; }
  function drawAll() {
    sortCats(); const key = norm(all.querySelector('input').value), out = all.querySelector('.pica-list'); all.querySelector('.pica-chips').hidden = !!key;
    if (!key) { out.innerHTML = groups.filter(g => !group || g.name === group).map(g => `<h2>${g.name}</h2><div class="pica-grid">${g.topics.map(tile).join('')}</div>`).join(''); return; }
    const hitT = topics.filter(t => norm(t.name + t.sets.map(c => c.name).join('')).includes(key)), hitW = CATS.flatMap(c => c.words).filter(w => [w.zh, plain(w), kana(w)].some(x => norm(x).includes(key)));
    out.innerHTML = (hitW.length ? `<h2>單字</h2><div class="pica-grid">${hitW.slice(0, 60).map(w => `<button type="button" class="pica-tile" data-w="${own(w).id}/${w.id}"><span class="pica-art">${scene(w)}</span><b lang="ja">${ruby(w)}</b><small>${w.zh}</small></button>`).join('')}</div>` : '') + (hitT.length ? `<h2>類別</h2><div class="pica-grid">${hitT.map(tile).join('')}</div>` : '') || '<p class="pica-none">找不到，換個字試試看</p>';
  }
  function closeAll() { if (!all) return; all.remove(); all = null; lock(); refresh(); host?.querySelector('.pics-all').focus({ preventScroll: true }); }

  /* ── 學習畫面 ── */
  let box = null, cat = null, words = [], at = 0, shown = false, from = null, timer = 0;
  const q = s => box.querySelector(s), cards = () => [...q('.pic-track').children];
  function open(c, el, how) {
    if (box) return; from = el; box = document.createElement('div'); box.className = 'pic'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '看圖學日文');
    window.stopAudioPlayback?.(); document.body.append(box); lock(); fill(c, how); q('.pic-back').focus({ preventScroll: true });
  }
  // how：{ resume } 接著學，直接到還沒學過的那張；{ word } 從搜尋點進來，停在那個字。c.id 是空的代表「釘選的字」，單字來自好幾類
  function fill(c, how = {}) {
    hush(); cat = c; words = c.id ? order(c) : c.words; const s = c.id ? seen(c) : words, fresh = Math.max(0, words.findIndex(w => !s.includes(w))), topic = topicOf(c), other = topic?.sets.find(x => x !== c); shown = false;
    at = how.word ? words.indexOf(how.word) : how.resume || !(c.id && pinned(c).length) ? fresh : 0; // 有釘選就從釘選的開始，沒有就從還沒學過的那張開始
    if (c.id) try { localStorage.setItem(LAST, c.id); } catch { /* 存不了就算了 */ }
    const home = all ? '全部類別' : '知識庫';
    box.innerHTML = `<div class="pic-in"><div class="pic-top"><button type="button" class="pic-round pic-back" aria-label="回${home}">${innerWidth >= 900 && innerHeight > 520 ? ic('l') : ic('x')}<span>${home}</span></button><div><h1>${c.name}</h1><p aria-live="polite"></p></div>${other ? `<button type="button" class="pic-other">換第 ${topic.sets.indexOf(other) + 1} 組</button>` : ''}<span class="pic-bar"><i></i></span></div>
<div class="pic-cats">${tabsOf().map(t => `<button type="button" aria-pressed="${t === topic}">${t.name}</button>`).join('')}</div>
<div class="pic-main"><div class="pic-stage"><div class="pic-track">${words.map((w, i) => `<button type="button" class="pic-card" aria-label="第 ${i + 1} 張，點圖聽聲音">${scene(w)}<span class="pic-say">${ic('say')}<span>點圖聽聲音</span></span></button>`).join('')}</div><button type="button" class="pic-pin">${ic('pin')}<span></span></button>
<div class="pic-step"><button type="button" class="pic-round" aria-label="上一張">${ic('l')}</button><button type="button" class="pic-round" aria-label="下一張">${ic('r')}</button></div><p class="pic-tip"></p><div class="pic-thumbs">${words.map((w, i) => `<button type="button" aria-label="第 ${i + 1} 張">${scene(w)}<i>${ic('pin')}</i></button>`).join('')}</div></div>
<div class="pic-side"><div class="pic-text" aria-live="polite"></div><div class="pic-acts"><button type="button" class="pic-btn pic-again">${ic('say')}再聽一次</button><button type="button" class="pic-btn pic-eye">${ic('eye')}<span></span></button><button type="button" class="pic-btn main pic-mic">${ic('mic')}跟讀</button><button type="button" class="pic-btn pic-redo" hidden></button><button type="button" class="pic-btn pic-end" hidden></button></div><p class="pic-credit">語音 VOICEVOX:四国めたん</p></div></div></div>`;
    const track = q('.pic-track');
    q('.pic-back').onclick = close; q('.pic-again').onclick = say; q('.pic-mic').onclick = follow; q('.pic-eye').onclick = () => { shown = !shown; paint(); };
    if (other) q('.pic-other').onclick = () => { fill(other); q('.pic-other').focus({ preventScroll: true }); };
    const tabs = q('.pic-cats'), tab = tabs.children[tabsOf().indexOf(topic)]; draggable(tabs, () => tabs.classList.remove('dragging'));
    [...tabs.children].forEach((b, i) => { b.onclick = () => { const t = tabsOf()[i]; if (t !== topic) { fill(pick(t)); q('.pic-cats').children[i].focus({ preventScroll: true }); } }; });
    if (tab) tabs.scrollLeft = tab.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2; // 類別多，目前這類捲到看得到的地方
    cards().forEach((b, i) => { b.onclick = () => i === at ? say() : go(i); }); [...q('.pic-thumbs').children].forEach((b, i) => { b.onclick = () => go(i); });
    const [l, r] = q('.pic-step').children; l.onclick = () => go(at - 1); r.onclick = () => go(at + 1);
    q('.pic-pin').onclick = pin; q('.pic-redo').onclick = () => { fill(cat); q('.pic-back').focus({ preventScroll: true }); };
    q('.pic-end').onclick = () => { if (nextSet()) fill(nextSet()); else go(0); };
    draggable(track, d => { track.classList.remove('dragging'); const n = nearest(track); go(n === at && Math.abs(d) > 50 ? at + Math.sign(d) : n); });
    track.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(landed, 110); }, { passive: true });
    track.scrollLeft = pos(track, track.children[at]); paint(); say();
  }
  const tabsOf = () => groups.flatMap(g => g.topics), nextSet = () => cat.id && list.length > 1 ? list[(list.indexOf(cat) + 1) % list.length] : null;
  function pin() { togglePin(own(words[at]), words[at]); paint(); }
  function landed() { if (!box) return; const t = q('.pic-track'); if (t.classList.contains('dragging')) return; if (aim >= 0) { if (Math.abs(nearest(t) - aim) < 1) aim = -1; return; } const i = nearest(t); if (i !== at) turnTo(i); }
  let aim = -1; // 按鈕換張時先換好內容，捲到之前不要被中途的位置改掉
  function turnTo(i) { at = i; shown = false; paint(); say(); }
  function go(i) { if (!box || i < 0 || i >= words.length) { if (box) { const t = q('.pic-track'); glide(t, pos(t, t.children[at])); } return; }
    const t = q('.pic-track'); aim = i; glide(t, pos(t, t.children[i])); clearTimeout(timer); timer = setTimeout(() => { aim = -1; landed(); }, 900); if (i !== at) turnTo(i); }
  function paint() {
    const n = words.length, w = words[at], pins = words.filter(isPin), on1 = pins.includes(w), last = at === n - 1, next = nextSet();
    [w, words[at + 1], words[at + 2]].forEach(x => x && fetchPack(own(x))); // 釘選的字來自好幾類，先下載接下來的
    q('.pic-top p').textContent = `第 ${at + 1} 張，共 ${n} 張`; q('.pic-bar i').style.width = `${(at + 1) * 100 / n}%`;
    cards().forEach((x, i) => { x.classList.toggle('on', i === at); x.tabIndex = i === at ? 0 : -1; }); [...q('.pic-thumbs').children].forEach((x, i) => { x.classList.toggle('on', i === at); x.classList.toggle('pinned', pins.includes(words[i])); });
    q('.pic-pin').setAttribute('aria-pressed', on1); q('.pic-pin').classList.toggle('last', last); q('.pic-pin').setAttribute('aria-label', on1 ? '取消釘選這個字' : '釘選這個字，下次先學'); q('.pic-pin span').textContent = on1 ? '已釘選' : '釘選';
    const th = q('.pic-thumbs'), on = th.children[at]; if (th.clientWidth) th.scrollTo({ left: on.offsetLeft - th.offsetLeft - (th.clientWidth - on.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    q('.pic-text').innerHTML = shown ? `<div class="pic-word" lang="ja">${ruby(w)}</div><p>${w.zh}</p>` : `<div class="pic-slots" aria-hidden="true">${'<i></i>'.repeat([...kana(w)].length)}</div><p>文字先藏起來，先用聽的</p>`;
    q('.pic-eye span').textContent = shown ? '蓋住文字' : '顯示文字'; const [l, r] = q('.pic-step').children; l.disabled = !at; r.disabled = last;
    q('.pic-tip').textContent = last ? '這是最後一張' : matchMedia('(min-width: 900px)').matches ? '按左右鍵或拖曳換張' : '往左滑，看下一張';
    q('.pic-redo').hidden = !last || !pins.length || !cat.id; q('.pic-redo').textContent = `再看釘選 ${pins.length} 張`; q('.pic-end').hidden = !last; q('.pic-end').textContent = next ? `接著學${next.name}` : '從第一張再看一次';
  }
  function follow() {
    if (!window.Follow || Follow.on) return; hush(); const w = words[at], side = q('.pic-side'), wide = matchMedia('(min-width: 900px) and (min-height: 521px)').matches;
    Follow.open({ text: w.jp, zh: w.zh, clip: t => clips[own(w).id]?.[t], skin: 'app', into: wide ? side : null, show: shown,
      next: at < words.length - 1 ? () => go(at + 1) : null });
  }
  function close() { if (!box) return; const c = cat; hush(); clearTimeout(timer); aim = -1; box.remove(); box = null; lock(); refresh();
    if (all) { const y = all.scrollTop; drawAll(); all.scrollTop = y; from = (from?.dataset.w && all.querySelector(`[data-w="${from.dataset.w}"]`)) || all.querySelector(`[data-t="${topicOf(c)?.id}"]`) || all.querySelector('.pica-back'); }
    from?.focus?.({ preventScroll: true }); }
  addEventListener('keydown', e => {
    const top = box || all; if (!top || window.Follow?.on || e.isComposing) return;
    if (e.key === 'Escape') { if (box) close(); else closeAll(); } else if (!box && e.key !== 'Tab') return; else if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    else if (e.key === 'Tab') { const l = [...top.querySelectorAll('button, input')].filter(b => !b.disabled && b.tabIndex >= 0 && b.offsetParent), a = l[0], z = l[l.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } else return; }
    else return; e.stopPropagation();
  });
  addEventListener('visibilitychange', () => { if (document.hidden && box && !window.Follow?.on) hush(); });
  addEventListener('resize', () => { if (!box) return; const t = q('.pic-track'); aim = at; t.scrollLeft = pos(t, t.children[at]); clearTimeout(timer); timer = setTimeout(() => { aim = -1; }, 300); });
  return { mount };
})();
