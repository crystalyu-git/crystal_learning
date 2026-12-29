/* 看圖學日文：知識庫選日文時，最上面的類別卡片；點進去一張一張看圖、聽聲音，文字先藏起來，可以跟讀。
   資料在 data.js，跟讀用 follow.js，聲音是 voice/pic-{類別}.json（VOICEVOX 四国めたん），下載不到就用手機的語音。
   看過哪幾張記在 localStorage 的 crystal_pictures、釘選的記在 crystal_picture_pins，都是 { 類別: [單字 id] }，不影響複習的卡片 */
window.Pictures = (() => {
  const CATS = window.PICTURES || [], KEY = 'crystal_pictures', PINS = 'crystal_picture_pins', VER = document.currentScript?.src.split('?')[1] || '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const plain = w => w.jp.replace(/《[^》]*》/g, ''), kana = w => w.jp.replace(/[一-鿿々]+《([^》]*)》/g, '$1');
  const ruby = w => w.jp.replace(/([一-鿿々]+)《([^》]*)》/g, '<ruby>$1<rt>$2</rt></ruby>');
  const ICON = { x: '<path d="M6 6l12 12M18 6L6 18"/>', l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>', say: '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>', mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
    pin: '<path d="M9 3h6l-1 6 4 4v2H6v-2l4-4zM12 15v6"/>' };
  const ic = n => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none">${ICON[n]}</svg>`;
  const cover = c => `<svg viewBox="0 0 420 260" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">${c.cover}</svg>`;
  // 背景往四周多畫一些，直式、橫式的框都用同一張圖，主體不會被切掉
  const scene = (c, w) => `<svg viewBox="60 0 300 320" preserveAspectRatio="xMidYMid meet" fill="none" aria-hidden="true" style="overflow:visible"><rect x="-900" y="-900" width="2220" height="1140" fill="${(w.bg || c.bg)[0]}"/><rect x="-900" y="236" width="2220" height="1000" fill="${(w.bg || c.bg)[1]}"/>${w.air ? '' : '<ellipse cx="210" cy="256" rx="84" ry="13" fill="#000" opacity=".16"/>'}<g transform="translate(95 42) scale(1.15)">${w.art}</g></svg>`;

  /* ── 進度 ── */
  const load = (key = KEY) => { try { const x = JSON.parse(localStorage.getItem(key)); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
  const seen = (c, key) => { const l = load(key)[c.id]; return Array.isArray(l) ? c.words.filter(w => l.includes(w.id)) : []; };
  function mark(c, w) { const x = load(), l = Array.isArray(x[c.id]) ? x[c.id] : []; if (l.includes(w.id)) return; x[c.id] = [...l, w.id]; try { localStorage.setItem(KEY, JSON.stringify(x)); } catch { /* 存不了就算了 */ } }

  const pinned = c => seen(c, PINS);
  function togglePin(c, w) { const x = load(PINS), l = Array.isArray(x[c.id]) ? x[c.id] : []; x[c.id] = l.includes(w.id) ? l.filter(i => i !== w.id) : [...l, w.id]; try { localStorage.setItem(PINS, JSON.stringify(x)); } catch { /* 存不了就算了 */ } }
  // 有釘選時：釘選的排最前面，再來是還沒學過的，最後才是學過的。沒有釘選就照原本的順序
  function order(c) { const p = pinned(c); if (!p.length) return c.words; const s = seen(c), rank = w => p.includes(w) ? 0 : s.includes(w) ? 2 : 1; return [...c.words].sort((a, b) => rank(a) - rank(b)); }

  // 類別的順序：釘選多的排前面，一樣多就照原本的順序。學到一半不重排，回到知識庫才排
  let list = [...CATS];
  function sortCats() { if (box) return false; const n = new Map(CATS.map(c => [c, pinned(c).length])), next = [...CATS].sort((a, b) => n.get(b) - n.get(a)); if (next.every((c, i) => c === list[i])) return false; list = next; return true; }

  /* ── 聲音：整個畫面共用一個 Audio，第一次在點擊當下播過，之後滑到下一張 iPhone 才會放行 ── */
  const packs = {}, clips = {}, A = new Audio();
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const fetchPack = c => packs[c.id] ||= fetch(`voice/pic-${c.id}.json${VER ? `?${VER}` : ''}`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(p => clips[c.id] = p).catch(() => { delete packs[c.id]; });
  let turn = 0;
  function hush() { turn++; A.onended = A.onerror = null; A.pause(); const s = window.speechSynthesis; if (s && (s.speaking || s.pending)) s.cancel(); box?.querySelectorAll('.saying').forEach(x => x.classList.remove('saying')); lamp(); }
  function lamp() { box?.querySelectorAll('.pic-say span').forEach(s => { s.textContent = s.closest('.saying') ? '正在播放' : '點圖聽聲音'; }); }
  async function say() {
    if (!box) return; hush(); const id = turn, c = cat, i = at, w = words[i], el = cards()[i];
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

  /* ── 知識庫最上面的類別卡片 ── */
  let host = null;
  function facts(c, n = seen(c).length) { const t = c.words.length; return n ? n >= t ? `${t} 張都學過了` : `學過 ${n} 張，共 ${t} 張` : `還沒開始，共 ${t} 張`; }
  function refresh() {
    if (host && sortCats()) { const row = host.querySelector('.pics-row'), old = new Map([...row.children].map(b => [b.dataset.id, b])); row.append(...list.map(c => old.get(c.id))); row.scrollLeft = 0; }
    host?.querySelectorAll('.pics-card').forEach((el, i) => { const c = list[i], n = seen(c).length; el.querySelector('small').textContent = facts(c, n); el.querySelector('.pic-bar i').style.width = `${n * 100 / c.words.length}%`; const p = pinned(c).length, tag = el.querySelector('.pics-pin'); tag.hidden = !p; tag.querySelector('span').textContent = `釘選 ${p} 張`; });
  }
  function arrange() {
    const row = host?.querySelector('.pics-row'); if (!row || host.hidden) return; const more = row.scrollWidth - row.clientWidth > 4, i = nearest(row);
    list.slice(i, i + 3).forEach(fetchPack); // 只先下載看得到的幾類，滑過去再下載
    host.querySelector('.pics-arrows').hidden = host.querySelector('.pics-dots').hidden = !more;
    host.querySelectorAll('.pics-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    const [l, r] = host.querySelectorAll('.pics-arrows button'); l.disabled = row.scrollLeft < 4; r.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4;
  }
  function build() {
    sortCats();
    host.innerHTML = `<div class="pics-head"><div><h2>看圖學日文</h2><p>選一類，先看圖聽聲音，再看文字</p></div><div class="pics-arrows"><button type="button" class="pic-round" aria-label="上一類">${ic('l')}</button><button type="button" class="pic-round" aria-label="下一類">${ic('r')}</button></div></div>
<div class="pics-row">${list.map(c => `<button type="button" class="pics-card" data-id="${c.id}">${cover(c)}<span class="pics-pin" hidden>${ic('pin')}<span></span></span><span class="pics-info"><span class="pics-name"><b>${c.name}</b><small></small></span><span class="pic-bar"><i></i></span></span></button>`).join('')}</div><div class="pics-dots" aria-hidden="true">${CATS.map(() => '<i></i>').join('')}</div>`;
    const row = host.querySelector('.pics-row'), go = d => glide(row, pos(row, row.children[Math.max(0, Math.min(CATS.length - 1, nearest(row) + d))]));
    [...row.children].forEach((b, i) => { const c = list[i]; b.onclick = () => open(c, b); });
    const [l, r] = host.querySelectorAll('.pics-arrows button'); l.onclick = () => go(-1); r.onclick = () => go(1);
    draggable(row, () => glide(row, pos(row, row.children[nearest(row)]))); row.addEventListener('scroll', arrange, { passive: true }); new ResizeObserver(arrange).observe(row);
  }
  // 知識庫每次重畫都會叫一次。搜尋或篩選時收起來，捲動位置跟著補回去，正在打字的輸入框才不會跳走
  function mount(el, on) {
    if (!el || !CATS.length) return; if (host !== el) { host = el; build(); }
    const was = !host.hidden, before = host.offsetHeight; host.hidden = !on;
    if (on) { refresh(); arrange(); }
    if (was !== on && scrollY > 0) scrollBy({ top: on ? host.offsetHeight : -before, behavior: 'instant' });
  }

  /* ── 學習畫面 ── */
  let box = null, cat = null, words = [], at = 0, shown = false, from = null, timer = 0;
  const q = s => box.querySelector(s), cards = () => [...q('.pic-track').children];
  function open(c, el) {
    if (box) return; from = el; box = document.createElement('div'); box.className = 'pic'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '看圖學日文');
    window.stopAudioPlayback?.(); document.body.append(box); document.documentElement.style.overflow = 'hidden'; fill(c); q('.pic-back').focus({ preventScroll: true });
  }
  function fill(c) {
    hush(); cat = c; fetchPack(c); words = order(c); const s = seen(c); at = pinned(c).length ? 0 : Math.max(0, words.findIndex(w => !s.includes(w))); shown = false; // 有釘選就從釘選的開始，沒有就從還沒學過的那張開始
    box.innerHTML = `<div class="pic-in"><div class="pic-top"><button type="button" class="pic-round pic-back" aria-label="回知識庫">${innerWidth >= 900 && innerHeight > 520 ? ic('l') : ic('x')}<span>知識庫</span></button><div><h1>${c.name}</h1><p aria-live="polite"></p></div><span class="pic-bar"><i></i></span></div>
<div class="pic-cats">${list.map(x => `<button type="button" aria-pressed="${x === c}">${x.name}</button>`).join('')}</div>
<div class="pic-main"><div class="pic-stage"><div class="pic-track">${words.map((w, i) => `<button type="button" class="pic-card" aria-label="第 ${i + 1} 張，點圖聽聲音">${scene(c, w)}<span class="pic-say">${ic('say')}<span>點圖聽聲音</span></span></button>`).join('')}</div><button type="button" class="pic-pin">${ic('pin')}<span></span></button>
<div class="pic-step"><button type="button" class="pic-round" aria-label="上一張">${ic('l')}</button><button type="button" class="pic-round" aria-label="下一張">${ic('r')}</button></div><p class="pic-tip"></p><div class="pic-thumbs">${words.map((w, i) => `<button type="button" aria-label="第 ${i + 1} 張">${scene(c, w)}<i>${ic('pin')}</i></button>`).join('')}</div></div>
<div class="pic-side"><div class="pic-text" aria-live="polite"></div><div class="pic-acts"><button type="button" class="pic-btn pic-again">${ic('say')}再聽一次</button><button type="button" class="pic-btn pic-eye">${ic('eye')}<span></span></button><button type="button" class="pic-btn main pic-mic">${ic('mic')}跟讀</button><button type="button" class="pic-btn pic-redo" hidden></button><button type="button" class="pic-btn pic-end" hidden></button></div><p class="pic-credit">語音 VOICEVOX:四国めたん</p></div></div></div>`;
    const track = q('.pic-track');
    q('.pic-back').onclick = close; q('.pic-again').onclick = say; q('.pic-mic').onclick = follow; q('.pic-eye').onclick = () => { shown = !shown; paint(); };
    [...q('.pic-cats').children].forEach((b, i) => { b.onclick = () => { if (list[i] !== cat) { fill(list[i]); q('.pic-cats').children[i].focus({ preventScroll: true }); } }; });
    const tabs = q('.pic-cats'), tab = tabs.children[list.indexOf(c)]; draggable(tabs, () => tabs.classList.remove('dragging')); tabs.scrollLeft = tab.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2; // 類別多，目前這類捲到看得到的地方
    cards().forEach((b, i) => { b.onclick = () => i === at ? say() : go(i); }); [...q('.pic-thumbs').children].forEach((b, i) => { b.onclick = () => go(i); });
    const [l, r] = q('.pic-step').children; l.onclick = () => go(at - 1); r.onclick = () => go(at + 1);
    q('.pic-pin').onclick = pin; q('.pic-redo').onclick = () => { fill(cat); q('.pic-back').focus({ preventScroll: true }); };
    q('.pic-end').onclick = () => { const i = list.indexOf(cat); if (list.length > 1) fill(list[(i + 1) % list.length]); else go(0); };
    draggable(track, d => { track.classList.remove('dragging'); const n = nearest(track); go(n === at && Math.abs(d) > 50 ? at + Math.sign(d) : n); });
    track.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(landed, 110); }, { passive: true });
    track.scrollLeft = pos(track, track.children[at]); paint(); say();
  }
  function pin() { togglePin(cat, words[at]); paint(); }
  function landed() { if (!box) return; const t = q('.pic-track'); if (t.classList.contains('dragging')) return; if (aim >= 0) { if (Math.abs(nearest(t) - aim) < 1) aim = -1; return; } const i = nearest(t); if (i !== at) turnTo(i); }
  let aim = -1; // 按鈕換張時先換好內容，捲到之前不要被中途的位置改掉
  function turnTo(i) { at = i; shown = false; paint(); say(); }
  function go(i) { if (!box || i < 0 || i >= words.length) { if (box) { const t = q('.pic-track'); glide(t, pos(t, t.children[at])); } return; }
    const t = q('.pic-track'); aim = i; glide(t, pos(t, t.children[i])); clearTimeout(timer); timer = setTimeout(() => { aim = -1; landed(); }, 900); if (i !== at) turnTo(i); }
  function paint() {
    const n = words.length, w = words[at], pins = pinned(cat), isPin = pins.includes(w), last = at === n - 1, nextCat = list[(list.indexOf(cat) + 1) % list.length];
    q('.pic-top p').textContent = `第 ${at + 1} 張，共 ${n} 張`; q('.pic-bar i').style.width = `${(at + 1) * 100 / n}%`;
    cards().forEach((x, i) => { x.classList.toggle('on', i === at); x.tabIndex = i === at ? 0 : -1; }); [...q('.pic-thumbs').children].forEach((x, i) => { x.classList.toggle('on', i === at); x.classList.toggle('pinned', pins.includes(words[i])); });
    q('.pic-pin').setAttribute('aria-pressed', isPin); q('.pic-pin').classList.toggle('last', last); q('.pic-pin').setAttribute('aria-label', isPin ? '取消釘選這個字' : '釘選這個字，下次先學'); q('.pic-pin span').textContent = isPin ? '已釘選' : '釘選';
    const th = q('.pic-thumbs'), on = th.children[at]; if (th.clientWidth) th.scrollTo({ left: on.offsetLeft - th.offsetLeft - (th.clientWidth - on.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    q('.pic-text').innerHTML = shown ? `<div class="pic-word" lang="ja">${ruby(w)}</div><p>${w.zh}</p>` : `<div class="pic-slots" aria-hidden="true">${'<i></i>'.repeat([...kana(w)].length)}</div><p>文字先藏起來，先用聽的</p>`;
    q('.pic-eye span').textContent = shown ? '蓋住文字' : '顯示文字'; const [l, r] = q('.pic-step').children; l.disabled = !at; r.disabled = last;
    q('.pic-tip').textContent = last ? '這是最後一張' : matchMedia('(min-width: 900px)').matches ? '按左右鍵或拖曳換張' : '往左滑，看下一張';
    q('.pic-redo').hidden = !last || !pins.length; q('.pic-redo').textContent = `再看釘選 ${pins.length} 張`; q('.pic-end').hidden = !last; q('.pic-end').textContent = CATS.length > 1 ? `接著學${nextCat.name}` : '從第一張再看一次';
  }
  function follow() {
    if (!window.Follow || Follow.on) return; hush(); const w = words[at], side = q('.pic-side'), wide = matchMedia('(min-width: 900px) and (min-height: 521px)').matches;
    Follow.open({ text: w.jp, zh: w.zh, clip: t => clips[cat.id]?.[t], skin: 'app', into: wide ? side : null, show: shown,
      next: at < words.length - 1 ? () => go(at + 1) : null });
  }
  function close() { if (!box) return; hush(); clearTimeout(timer); aim = -1; box.remove(); box = null; document.documentElement.style.overflow = ''; const was = list; refresh();
    if (list !== was) { const row = host.querySelector('.pics-row'), b = row.children[list.indexOf(cat)]; row.scrollLeft = pos(row, b); from = b; arrange(); } // 順序變了，停在剛學的那一類
    from?.focus?.({ preventScroll: true }); }
  addEventListener('keydown', e => {
    if (!box || window.Follow?.on) return;
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    else if (e.key === 'Tab') { const l = [...box.querySelectorAll('button')].filter(b => !b.disabled && b.tabIndex >= 0 && b.offsetParent), a = l[0], z = l[l.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } else return; }
    else return; e.stopPropagation();
  });
  addEventListener('visibilitychange', () => { if (document.hidden && box && !window.Follow?.on) hush(); });
  addEventListener('resize', () => { if (!box) return; const t = q('.pic-track'); aim = at; t.scrollLeft = pos(t, t.children[at]); clearTimeout(timer); timer = setTimeout(() => { aim = -1; }, 300); });
  return { mount };
})();
