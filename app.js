/* =============================================
   CRYSTAL LEARNING - Spaced Repetition System
   Application Logic
   ============================================= */

// ── Auth ──
const APP_PASSWORD = 'crystalcrystal';
const AUTH_KEY = 'crystal_auth';

// ── Spaced Repetition Intervals (in days) ──
const INTERVALS = [0, 1, 2, 4, 7, 15, 30]; // Level 0-6

// ── State ──
let cards = [];
let reviewQueue = [];
let currentReviewIndex = 0;
let reviewStats = { total: 0, correct: 0, wrong: 0 };
let deleteTargetId = null;
let isOnline = false;

// 手動／自動「更新雲端資料」用的狀態
let isRefreshing = false; // 防止連點時重複打 API
let lastSyncAt = 0; // 上次成功同步的時間戳，供自動更新節流
const AUTO_REFRESH_MIN_GAP = 60 * 1000; // 60 秒內切進切出不重複同步

// Habit Tracker
let habits = []; // [{ id, name, createdAt }]
let habitChecks = {}; // { [habitId]: { "YYYY-MM-DD": true } }
let cardChecks = {}; // { [cardId]: { "YYYY-MM-DD": true } } — 知識庫卡片每日打卡紀錄
let habitScrollInitialized = false;
// 點擊展開完整名稱的習慣 id；打卡等重繪後維持展開狀態（只存記憶體，重新整理就收回）
const expandedHabitNames = new Set();
let habitSortMode = false; // 「調整順序」模式：名稱旁換成上移／下移鈕（只存記憶體）
const HABIT_MAX_MONTHS_BACK = 11; // 打卡表最多回溯 11 個月，避免表格無限成長

// 喝水：習慣追蹤固定第一列，點名稱進喝水分頁一瓶一瓶記。全部時段喝完那天才算打勾。
// 時段與瓶數是使用者自己的喝水計畫（水瓶 350ml），cups 是每一瓶要喝的量，不滿一瓶的畫虛線
const WATER_BOTTLE_ML = 350;
const WATER_GOAL_ML = 2000;
const WATER_SEGMENTS = [
  { name: '早上起來', time: '起床～09:00', until: 9, ml: 300, bottles: '約 1 瓶', cups: [300] },
  { name: '早上～中午', time: '09:00～12:00', until: 12, ml: 350, bottles: '1 瓶', cups: [350] },
  { name: '中午～下班', time: '12:00～18:00', until: 18, ml: 850, bottles: '2.5 瓶', cups: [350, 350, 175] },
  { name: '下班～睡覺', time: '18:00～睡前', until: 24, ml: 500, bottles: '1.5 瓶', cups: [350, 175] },
];
const WATER_TOTAL_CUPS = WATER_SEGMENTS.reduce((n, s) => n + s.cups.length, 0);
// { "YYYY-MM-DD": ["0-0", "2-1", …] }：喝完的瓶（時段序號-第幾瓶）。跟著 __crystal_habits__ 那張隱藏卡片同步
let waterLog = {};
let waterViewDate = ''; // 喝水分頁正在看哪一天

// 集合A／非A 日記：內容一律加密後才落地，beliefs 是解密後的明文，只存在記憶體
let beliefs = []; // [{ id, date: "YYYY-MM-DD", belief, reframe, createdAt, updatedAt }]
let beliefLocked = true; // 尚未解鎖時為 true，此時不可寫入，避免用空資料覆寫掉密文

// Language Filter: persisted in localStorage
let currentLangFilter = localStorage.getItem('crystal_lang_filter') || 'all';
// 主項目改名：{ 卡片實際存的 lang 值: 顯示名稱 }。只改顯示、不動 card.lang——
// 內建語系的 lang 值是 TTS 發音的依據（getLangCode 靠它查 BCP-47），改掉就不會唸了；
// 自訂類別則是幾十張卡片要逐張重寫再逐張推雲端，Apps Script 一次兩三秒根本推不完
let langAliases = loadLangAliases();
// 主項目排序：存卡片實際的 lang 值（不是顯示名稱），這樣改名不會把排序打散。
// 不在表裡的項目排在後面、照字母序，跟改版前的行為一致
let langOrder = loadLangOrder();
// 標籤的預設音源：{ 標籤名稱: 'pron' | 'custom' }，沒列的標籤＝自動。
// 卡片同時有「發音／拼音」欄的連結與自訂音源時，靠它決定喇叭播哪個；
// 只認標籤名稱、不分主項目，跟著 __crystal_habits__ 那張隱藏卡片跨裝置同步
let tagAudioSource = loadTagAudioSource();

// 在日天數：每年度 9/1～隔年 8/31 在日本的天數有沒有超過 270 天。
// 行程只存使用者自己的裝置與雲端，不寫進原始碼（這個 repo 是公開的）
const STAY_PLACES = { TW: '台灣', OT: '其他' };
// 排除法：只登記離開日本的行程，沒登記到的日子一律算在日本
// 行程跟集合A 日記共用同一個金鑰庫：加密後才落地，stays 是解密後的明文，只存在記憶體
let stays = []; // [{ id, place: "TW" | "OT", start: "YYYY-MM-DD", end: "YYYY-MM-DD" }]
// 行程頭尾的移動日算哪邊：both 出發日與回程日都算日本、return 只有回程日算日本、none 都不算
const STAY_TRAVEL_MODES = ['both', 'return', 'none'];
let stayTravelMode = 'both';
// 在日的水電帳單，跟行程放在同一份密文裡。amount 是帳單全額，員工負擔另外乘 STAY_BILL_SHARE
let stayBills = []; // [{ id, kind: "gas" | "elec", start: "YYYY-MM-DD", end: "YYYY-MM-DD", amount }]
const STAY_BILL_KINDS = { gas: '瓦斯', elec: '電費' };
const STAY_BILL_SHARE = 0.5;
// 已用目前的金鑰把行程載進記憶體（或確認過根本沒有行程）。false 時不准顯示也不准寫入，
// 否則會拿空陣列加密後蓋掉那份還沒解開的密文
let stayReady = false;
let stayLocalStale = false; // 本機密文屬於上一個金鑰庫（別台裝置換過加密密碼），得等雲端補
let stayUndecryptable = false; // 雲端有比較新的行程，但目前的金鑰解不開
let stayEditingId = null; // 正在編輯的那筆行程，null 代表沒有
let stayYear = null; // 目前檢視的年度（9 月所在的西元年），進頁面時才決定

// ── DOM Elements ──
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ── Inline Icons ──
// 動態產生的 icon，樣式跟 index.html 裡的線條 icon 一致（Feather 風格）
const svgIcon = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const ICON_INBOX = svgIcon('<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>');
const ICON_SEARCH = svgIcon('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>');

// ── Database Proxy API ──
// 網址與存取密鑰都只存在本機，不寫進原始碼：這個 repo 是公開的，寫進來等於直接對外發布。
// 過去硬寫的那幾組網址已經永久留在 git 歷史裡，對應的部署必須在 Apps Script 端刪除才會失效。
const PROXY_URL_KEY = 'crystal_learning_notion_url';
const PROXY_SECRET_KEY = 'crystal_learning_app_secret';

// 舊版硬寫的網址若還殘留在這台裝置上就清掉——對應部署已刪除，留著只會一直連線失敗
(function clearRetiredProxyUrls() {
  const stored = localStorage.getItem(PROXY_URL_KEY);
  if (stored && stored.includes('AKfycb') && !localStorage.getItem(PROXY_SECRET_KEY)) {
    // 有網址卻沒有密鑰 → 是改版前留下的，一律清掉要求重新設定
    localStorage.removeItem(PROXY_URL_KEY);
  }
})();

function getNotionProxyUrl() {
  return localStorage.getItem(PROXY_URL_KEY) || '';
}

function getAppSecret() {
  return localStorage.getItem(PROXY_SECRET_KEY) || '';
}

// 後端一律要求 token。GET 放 query string、POST 放 body——
// 絕對不要改用自訂 header：那會觸發 CORS preflight，而 Apps Script 無法回應 OPTIONS，
// 整個後端會直接失效。text/plain 這個 content-type 也是同一個理由，不要改。
function proxyGetUrl(params = {}) {
  const base = getNotionProxyUrl();
  if (!base) return '';
  const qs = new URLSearchParams({ ...params, token: getAppSecret() });
  return `${base}${base.includes('?') ? '&' : '?'}${qs.toString()}`;
}

async function proxyPost(payload) {
  const url = getNotionProxyUrl();
  if (!url) throw new Error('尚未設定後端網址');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ ...payload, token: getAppSecret() }),
  });
  return res.json();
}

function adjustHexToRgba(hex, percent, alpha) {
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  let r = parseInt(hex.substring(0, 2), 16) || 0;
  let g = parseInt(hex.substring(2, 4), 16) || 0;
  let b = parseInt(hex.substring(4, 6), 16) || 0;
  if (percent > 0) {
    r = Math.min(255, Math.floor(r + (255 - r) * (percent / 100)));
    g = Math.min(255, Math.floor(g + (255 - g) * (percent / 100)));
    b = Math.min(255, Math.floor(b + (255 - b) * (percent / 100)));
  } else if (percent < 0) {
    const factor = 1 + (percent / 100);
    r = Math.max(0, Math.floor(r * factor));
    g = Math.max(0, Math.floor(g * factor));
    b = Math.max(0, Math.floor(b * factor));
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ── Theme Customization ──

function hexToHsl(hex) {
  let result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return null;
  let r = parseInt(result[1], 16) / 255;
  let g = parseInt(result[2], 16) / 255;
  let b = parseInt(result[3], 16) / 255;
  let max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max == min) {
    h = s = 0;
  } else {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToHex(h, s, l) {
  l /= 100;
  const a = s * Math.min(l, 1 - l) / 100;
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function getSecondaryAccent(hex) {
  const hsl = hexToHsl(hex);
  if (!hsl) return hex;
  const newH = (hsl[0] + 35) % 360; // Shift hue by 35 degrees up
  return hslToHex(newH, hsl[1], hsl[2]);
}

function applyTheme(theme) {
  const root = document.documentElement;

  if (theme.accentPrimary) {
    const secondary = getSecondaryAccent(theme.accentPrimary);
    root.style.setProperty('--accent-primary', theme.accentPrimary);
    root.style.setProperty('--accent-secondary', secondary);
    root.style.setProperty('--text-accent', theme.accentPrimary);
    root.style.setProperty('--gradient-primary', theme.accentPrimary);
    if ($('#colorAccent')) $('#colorAccent').value = theme.accentPrimary;
  } else {
    root.style.removeProperty('--accent-primary');
    root.style.removeProperty('--accent-secondary');
    root.style.removeProperty('--text-accent');
    root.style.removeProperty('--gradient-primary');
    if ($('#colorAccent')) $('#colorAccent').value = '#6366f1';
  }

  if (theme.bgPrimary) {
    root.style.setProperty('--bg-primary', theme.bgPrimary);
    root.style.setProperty('--bg-header', adjustHexToRgba(theme.bgPrimary, -25, 0.85));
    root.style.setProperty('--bg-card', theme.bgCard || adjustHexToRgba(theme.bgPrimary, -15, 0.6));
    root.style.setProperty('--bg-card-hover', theme.bgCardHover || adjustHexToRgba(theme.bgPrimary, -5, 0.7));
    if ($('#colorBgPrimary')) $('#colorBgPrimary').value = theme.bgPrimary;
  } else {
    root.style.removeProperty('--bg-primary');
    root.style.removeProperty('--bg-header');
    root.style.removeProperty('--bg-card');
    root.style.removeProperty('--bg-card-hover');
    if ($('#colorBgPrimary')) $('#colorBgPrimary').value = '#0a0a1a';
  }

  // 文字色與玻璃效果覆蓋（淺色主題自動偵測）
  const isLightBg = (() => {
    if (!theme.bgPrimary) return false;
    const hex = theme.bgPrimary.replace('#', '');
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 128;
  })();
  const lightDefaults = { textPrimary: '#555555', textSecondary: '#606060', textMuted: '#5a5a5a', bgGlass: 'rgba(0,0,0,0.06)', borderLight: 'rgba(0,0,0,0.12)' };
  const textVars = ['--text-primary', '--text-secondary', '--text-muted', '--bg-glass', '--border-light'];
  const textKeys = ['textPrimary', 'textSecondary', 'textMuted', 'bgGlass', 'borderLight'];
  textKeys.forEach((key, i) => {
    if (theme[key]) root.style.setProperty(textVars[i], theme[key]);
    else if (isLightBg) root.style.setProperty(textVars[i], lightDefaults[key]);
    else root.style.removeProperty(textVars[i]);
  });

  updateFavicon();
}

// 品牌圖示（與 nav-brand / login-brand 同一組路徑）
// canvas 光柵化時 SVG 必須帶 width/height，否則 Safari 會畫不出來
function buildBrandSvg(accent, size) {
  const wh = size ? ` width='${size}' height='${size}'` : '';
  return `<svg xmlns='http://www.w3.org/2000/svg'${wh} viewBox='0 0 28 28'><path d='M14 2L2 8L14 14L26 8L14 2Z' stroke='${accent}' stroke-width='2' fill='none'/><path d='M2 20L14 26L26 20' stroke='${accent}' stroke-width='2' fill='none'/><path d='M2 14L14 20L26 14' stroke='${accent}' stroke-width='2' fill='none'/></svg>`;
}

// 手機端多半不吃 SVG favicon（iOS Safari 完全不支援），改用 canvas 產生 PNG
// bgColor 有值時填實心底色：iOS 加入主畫面會把透明背景填成黑色
function renderBrandPng(size, accent, bgColor) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        let pad = 0;
        if (bgColor) {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, size, size);
          pad = Math.round(size * 0.16); // 留邊，避免 iOS 圓角把圖示切掉
        }
        ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
        resolve(canvas.toDataURL('image/png'));
      } catch (e) { reject(e); }
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml,' + encodeURIComponent(buildBrandSvg(accent, size));
  });
}

function appendIconLink(rel, href, type, sizes) {
  const link = document.createElement('link');
  link.rel = rel;
  link.href = href;
  if (type) link.type = type;
  if (sizes) link.sizes = sizes;
  document.head.appendChild(link);
}

// 依目前主題色（--accent-primary）重新產生 favicon（桌機 SVG + 手機 PNG 同一套規則）
// 瀏覽器對「同一個 <link> 只改 href」不一定會重新讀取，要整個換掉節點才會生效
let faviconToken = 0;
function updateFavicon() {
  const cs = getComputedStyle(document.documentElement);
  const accent = cs.getPropertyValue('--accent-primary').trim() || '#6366f1';
  const bg = cs.getPropertyValue('--bg-primary').trim() || '#0a0a1a';

  document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(el => el.remove());
  appendIconLink('icon', 'data:image/svg+xml,' + encodeURIComponent(buildBrandSvg(accent)), 'image/svg+xml');

  // PNG 是非同步產生的，期間若又換過主題就丟棄這批結果
  const token = ++faviconToken;
  Promise.all([
    renderBrandPng(64, accent, null),   // 手機瀏覽器分頁：透明底
    renderBrandPng(192, accent, null),
    renderBrandPng(180, accent, bg)     // iOS 加入主畫面：實心底
  ]).then(([png64, png192, png180]) => {
    if (token !== faviconToken) return;
    appendIconLink('icon', png64, 'image/png', '64x64');
    appendIconLink('icon', png192, 'image/png', '192x192');
    appendIconLink('apple-touch-icon', png180, 'image/png', '180x180');
  }).catch(() => { });
}

function loadTheme() {
  const saved = localStorage.getItem('crystal_learning_theme');
  if (saved) {
    try {
      applyTheme(JSON.parse(saved));
    } catch (e) { }
  }
}

function saveTheme(theme) {
  localStorage.setItem('crystal_learning_theme', JSON.stringify(theme));
}

// ── YouTube IFrame API Support ──
let ytPlayer = null;
let ytPlayerReady = false;
let ytCurrentVideoId = null;

function loadYouTubeAPI() {
  if (window.YT) return;
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  const firstScriptTag = document.getElementsByTagName('script')[0];
  if (firstScriptTag) {
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
  } else {
    document.head.appendChild(tag);
  }
}

window.onYouTubeIframeAPIReady = function() {
  const div = document.createElement('div');
  div.id = 'yt-player-container';
  div.style.display = 'none';
  document.body.appendChild(div);
  
  ytPlayer = new YT.Player('yt-player-container', {
    height: '0',
    width: '0',
    videoId: '',
    events: {
      'onReady': () => { ytPlayerReady = true; }
    }
  });
};

function extractYouTubeId(url) {
  const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

// ── 音源起始時間 ──
// 起始秒數不另外開 card 欄位，直接寫進 audioUrl 的 t 參數：
// 後端 Sheets 的欄位是寫死的 A~L，多一欄兩支 backend 都要改再重新部署。
// YouTube 用 query 的 ?t=90s（它原生就吃這個參數，開新分頁會跳到指定秒數，
// 也順便相容從 YouTube「複製當前時間網址」貼進來的連結）；
// Drive 也必須用 query 的 ?t=90：它的播放器跟 YouTube 同一套、讀的是 query，
// 原本為了「hash 不送到伺服器比較安全」寫成 #t=90，我們自己用 <audio> 播時沒差
// （getAudioStartSeconds 兩種都讀得到），但 Drive 擋掉直接播放而退回開新分頁時，
// Drive 的播放器看不到 hash，就會從頭播；
// 直連音檔仍用 hash 的 #t=90，那是瀏覽器原生的 media fragment，
// 而且 hash 不會送到伺服器，不會弄壞帶簽章的檔案連結
function parseTimeToSeconds(str) {
  const s = String(str || '').trim();
  if (!s) return null;
  // 1:30 / 1:02:03
  if (/^\d+(:\d{1,2}){1,2}$/.test(s)) {
    return s.split(':').reduce((acc, part) => acc * 60 + Number(part), 0);
  }
  // 90 / 90s
  if (/^\d+s?$/i.test(s)) return Number(s.replace(/s$/i, ''));
  // 1h2m3s / 2m30s
  const m = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (m && (m[1] || m[2] || m[3])) return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
  return null;
}

function formatSecondsAsTime(sec) {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const ss = total % 60;
  const pad = n => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`;
}

function getAudioStartSeconds(url) {
  const m = String(url || '').match(/[?&#](?:t|start)=([^&#]+)/);
  return m ? parseTimeToSeconds(decodeURIComponent(m[1])) : null;
}

// 起始時間只對「我們自己播」或 YouTube 能跳秒數的音源有意義；
// 其他不認得的連結一律是開新分頁，設了也不會生效，就不要給欄位讓人誤會
function isSeekableAudioSource(url) {
  const raw = String(url || '').trim();
  if (!raw) return false;
  return !!extractYouTubeId(raw)
    || isGoogleDriveUrl(raw)
    || isDirectAudioFile(raw);
}

function isGoogleDriveUrl(url) {
  return /drive\.google\.com|docs\.google\.com/.test(String(url || ''));
}

// 副檔名後面可能還接著 ?t= 或 #t=，不能只認結尾
function isDirectAudioFile(url) {
  return /\.(mp3|wav|ogg|m4a|aac)(?:[?#]|$)/i.test(String(url || ''));
}

// 回傳把起始秒數換成 seconds 的網址；seconds 為 0／null 就是把時間參數整個拿掉
function withAudioStart(url, seconds) {
  const raw = String(url || '').trim();
  if (!raw) return raw;
  // YouTube 與 Drive 的播放器都只讀 query 的 t
  const useQuery = !!extractYouTubeId(raw) || isGoogleDriveUrl(raw);

  const hashIdx = raw.indexOf('#');
  const hash = hashIdx >= 0 ? raw.slice(hashIdx + 1) : '';
  const noHash = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw;
  const qIdx = noHash.indexOf('?');
  const base = qIdx >= 0 ? noHash.slice(0, qIdx) : noHash;

  const dropTime = part => part && !/^(?:t|start)=/i.test(part);
  // query 與 hash 的舊時間參數都要清掉，不然同一條網址會掛兩個時間、只有其中一個會生效
  const params = (qIdx >= 0 ? noHash.slice(qIdx + 1) : '').split('&').filter(dropTime);
  const hashParts = hash.split('&').filter(dropTime);

  if (seconds > 0) {
    // YouTube 要 90s 這種寫法，Drive 吃純秒數
    if (useQuery) params.push(extractYouTubeId(raw) ? `t=${seconds}s` : `t=${seconds}`);
    else hashParts.push(`t=${seconds}`);
  }
  return base
    + (params.length ? '?' + params.join('&') : '')
    + (hashParts.length ? '#' + hashParts.join('&') : '');
}

// ── 直接開新分頁 ──
// 跟起始秒數一樣不另外開 card 欄位（後端 Sheets 欄位寫死 A~L），寫進 audioUrl 的 hash。
// 用 hash 而非 query 是因為這個旗標純粹給前端看，不該送到 Drive／檔案伺服器
function isNewTabAudio(url) {
  return /[?&#]newtab=1(?:&|$)/i.test(String(url || ''));
}

function withNewTab(url, on) {
  const raw = String(url || '').trim();
  if (!raw) return raw;
  const hashIdx = raw.indexOf('#');
  const hash = hashIdx >= 0 ? raw.slice(hashIdx + 1) : '';
  const noHash = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw;
  // 只動 newtab，hash 裡的 t= 之類要留著
  const parts = hash.split('&').filter(p => p && !/^newtab=/i.test(p));
  if (on) parts.push('newtab=1');
  return noHash + (parts.length ? '#' + parts.join('&') : '');
}

// 勾選框只在「我們原本會嘗試在 app 內播」的音源出現。
// YouTube 本來就是開新分頁，認不得的連結也是，那兩種給勾選框只會讓人以為有差別
function canPlayInApp(url) {
  const raw = String(url || '').trim();
  if (!raw || extractYouTubeId(raw)) return false;
  return isGoogleDriveUrl(raw) || isDirectAudioFile(raw);
}

function bindAudioNewTabField(urlInputId, checkboxId, rowId) {
  const urlInput = $(`#${urlInputId}`);
  const checkbox = $(`#${checkboxId}`);
  const row = $(`#${rowId}`);
  if (!urlInput || !checkbox || !row) return;

  const syncFromUrl = () => {
    const url = urlInput.value.trim();
    const supported = canPlayInApp(url);
    row.style.display = supported ? '' : 'none';
    checkbox.checked = supported && isNewTabAudio(url);
  };

  urlInput.addEventListener('input', syncFromUrl);
  urlInput.addEventListener('change', syncFromUrl);
  // 接在起始時間欄位的掛勾後面，兩個欄位一起同步，不用再去改那三個呼叫點
  const prevSync = urlInput._syncAudioFields;
  urlInput._syncAudioFields = () => { prevSync?.(); syncFromUrl(); };
  checkbox.addEventListener('change', () => {
    const url = urlInput.value.trim();
    if (!canPlayInApp(url)) return;
    urlInput.value = withNewTab(url, checkbox.checked);
  });
  syncFromUrl();
}

// 起始時間欄位只在音源真的能跳秒數時出現（YouTube／Drive／直接音檔）
function bindAudioStartField(urlInputId, startInputId, rowId) {
  const urlInput = $(`#${urlInputId}`);
  const startInput = $(`#${startInputId}`);
  const row = $(`#${rowId}`);
  if (!urlInput || !startInput || !row) return;

  const syncFromUrl = () => {
    const url = urlInput.value.trim();
    const seekable = isSeekableAudioSource(url);
    row.style.display = seekable ? '' : 'none';
    startInput.classList.remove('is-invalid');
    if (!seekable) { startInput.value = ''; return; }
    const sec = getAudioStartSeconds(url);
    startInput.value = sec ? formatSecondsAsTime(sec) : '';
  };

  const applyToUrl = () => {
    const url = urlInput.value.trim();
    if (!isSeekableAudioSource(url)) return;
    const raw = startInput.value.trim();
    const sec = raw ? parseTimeToSeconds(raw) : 0;
    if (raw && sec === null) {
      // 看不懂的格式就整條保持原狀，不要靜默寫成 0 秒讓使用者以為設定成功
      startInput.classList.add('is-invalid');
      showToast('時間格式看不懂，請輸入像 1:30 或 90');
      return;
    }
    startInput.classList.remove('is-invalid');
    urlInput.value = withAudioStart(url, sec || 0);
    startInput.value = sec ? formatSecondsAsTime(sec) : '';
  };

  urlInput.addEventListener('input', syncFromUrl);
  urlInput.addEventListener('change', syncFromUrl);
  startInput.addEventListener('input', () => startInput.classList.remove('is-invalid'));
  startInput.addEventListener('change', applyToUrl);
  startInput.addEventListener('blur', applyToUrl);

  // 程式改動網址時（上傳音檔、開編輯視窗、清空表單）不會觸發 input 事件，要手動叫一次
  // 開啟編輯視窗、清空新增表單、上傳完音檔這三處會用程式改網址欄位的值，
  // 程式改 value 不會觸發 input 事件，所以留一個掛勾讓那些地方手動叫一次
  urlInput._syncAudioFields = syncFromUrl;
}

// ── Auth ──
function isAuthenticated() {
  return localStorage.getItem(AUTH_KEY) === '1';
}

function showLoginScreen() {
  $('#navbar').style.display = 'none';
  document.querySelector('.main-content').style.display = 'none';

  const loginScreen = $('#loginScreen');
  loginScreen.style.display = 'flex';

  const input = $('#loginInput');
  const btn = $('#loginBtn');
  const error = $('#loginError');

  const attempt = () => {
    if (input.value === APP_PASSWORD) {
      localStorage.setItem(AUTH_KEY, '1');
      loginScreen.style.display = 'none';
      $('#navbar').style.display = '';
      document.querySelector('.main-content').style.display = '';
      initApp();
    } else {
      error.style.display = 'block';
      input.value = '';
      input.focus();
    }
  };

  btn.addEventListener('click', attempt);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') attempt(); });
  input.focus();
}

// ── Initialize ──
async function initApp() {
  loadYouTubeAPI();
  loadCardsFromLocal();
  loadHabitsFromLocal();
  initParticles();
  initNavigation();
  initLangToggle();
  initAddForm();
  initReview();
  initLibrary();
  initHabitTracker();
  initStay();
  initBelief();
  initVideo();
  initStory();
  initModal();
  initSettings();
  initLangRename();
  initLangChipDrag();
  renderAppVersion();
  initAudioActions();
  initSmartInput();
  updateDateDisplay();

  // 集合A／非A 日記：這台裝置存過密碼就自動解鎖，解不開也只是維持鎖定，不影響其他功能
  await tryAutoUnlockBeliefs();

  // Apply language context to start
  updateLanguageContextText();
  renderLangFilterBars();
  updateDashboard();
  renderLibrary();
  updateCategoryDatalist();

  // Try to connect to Notion Proxy
  if (getNotionProxyUrl()) {
    await syncFromNotion();
    lastSyncAt = Date.now(); // 別讓下面的自動更新一開場就再打一次
  }

  // 沒設後端或同步失敗時也要記；同步成功的話上面已經記完，這裡不會重複
  if (readGameResults().length) {
    applyGameResults();
    updateDashboard();
  }
  // 有後端時等同步成功才收，免得拿舊資料比對
  if (!getNotionProxyUrl()) applyGamePicks();

  initAutoRefresh();
}

document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  if (!isAuthenticated()) {
    showLoginScreen();
  } else {
    initApp();
  }
});

// ── LocalStorage ──
function loadCardsFromLocal() {
  try {
    const data = localStorage.getItem('crystal_learning_cards');
    cards = data ? JSON.parse(data) : [];
  } catch (e) {
    cards = [];
  }
}

function saveCardsToLocal() {
  localStorage.setItem('crystal_learning_cards', JSON.stringify(cards));
  updateCategoryDatalist();
  renderLangFilterBars();
}

// ── Habit Tracker: LocalStorage ──
function loadHabitsFromLocal() {
  try {
    const data = localStorage.getItem('crystal_habit_list');
    habits = data ? JSON.parse(data) : [];
  } catch (e) {
    habits = [];
  }
  try {
    const data = localStorage.getItem('crystal_habit_checks');
    habitChecks = data ? JSON.parse(data) : {};
  } catch (e) {
    habitChecks = {};
  }
  try {
    const data = localStorage.getItem('crystal_card_checks');
    cardChecks = data ? JSON.parse(data) : {};
  } catch (e) {
    cardChecks = {};
  }
  try {
    const data = localStorage.getItem('crystal_water_log');
    waterLog = data ? JSON.parse(data) : {};
  } catch (e) {
    waterLog = {};
  }
}

function saveHabitsToLocal() {
  localStorage.setItem('crystal_habit_list', JSON.stringify(habits));
}

function saveHabitChecksToLocal() {
  localStorage.setItem('crystal_habit_checks', JSON.stringify(habitChecks));
}

function saveCardChecksToLocal() {
  localStorage.setItem('crystal_card_checks', JSON.stringify(cardChecks));
}

function saveWaterLogToLocal() {
  localStorage.setItem('crystal_water_log', JSON.stringify(waterLog));
}

// ── Database Proxy API ──
// 密鑰錯誤要能跟一般失敗區分開來，設定頁的「測試連線」才給得出有用的訊息
class UnauthorizedError extends Error {
  constructor() {
    super('存取密鑰不正確');
    this.name = 'UnauthorizedError';
  }
}

function throwIfUnauthorized(json) {
  if (json && json.success === false && json.code === 401) throw new UnauthorizedError();
}

const NotionAPI = {
  async loadAll() {
    const url = proxyGetUrl();
    if (!url) return null;
    const res = await fetch(url);
    const data = await res.json();
    throwIfUnauthorized(data);
    if (data.success) return data.cards;
    throw new Error(data.error || 'Failed to load');
  },

  async saveCard(card) {
    if (!getNotionProxyUrl()) return;
    const json = await proxyPost({ action: 'save', card });
    throwIfUnauthorized(json);
    if (!json.success) throw new Error(json.error || 'Save failed');
    return json;
  },

  async deleteCard(id) {
    if (!getNotionProxyUrl()) return;
    await proxyPost({ action: 'delete', id });
  },

  async syncAll(cardsData) {
    if (!getNotionProxyUrl()) return;
    await proxyPost({ action: 'sync', cards: cardsData });
  },

  async uploadAudio(base64Data, filename, mimeType, lang) {
    if (!getNotionProxyUrl()) throw new Error('No proxy URL configured');
    const json = await proxyPost({ action: 'uploadAudio', base64Data, filename, mimeType, lang });
    throwIfUnauthorized(json);
    if (!json.success) throw new Error(json.error || 'Upload failed');
    return json.url;
  },

  async deleteAudio(fileId) {
    if (!getNotionProxyUrl()) return;
    return proxyPost({ action: 'deleteAudio', fileId });
  },
};

// ── Sync functions ──
async function syncFromNotion() {
  const url = getNotionProxyUrl();
  if (!url) {
    updateSyncStatus('offline');
    return;
  }
  updateSyncStatus('syncing');
  try {
    const notionCards = await NotionAPI.loadAll();
    if (notionCards && notionCards.length > 0) {
      // ── Extract hidden streak card ──
      const streakCard = notionCards.find(c => c.id === STREAK_CARD_ID);
      if (streakCard) {
        const notionStreak = { count: streakCard.level || 0, lastDate: streakCard.example || null };
        const localStreak = loadStreak();
        // Keep whichever has a more recent lastDate (or higher count if dates equal)
        const notionDate = notionStreak.lastDate ? new Date(notionStreak.lastDate).getTime() : 0;
        const localDate = localStreak.lastDate ? new Date(localStreak.lastDate).getTime() : 0;
        if (notionDate > localDate || (notionDate === localDate && notionStreak.count > localStreak.count)) {
          saveStreak(notionStreak, false); // update local only, don't re-push
        }
      }

      // ── Extract hidden habit tracker card ──
      const habitsCard = notionCards.find(c => c.id === HABITS_CARD_ID);
      // 打勾和喝水紀錄（一個月一張）。要排在下面改寫本機時間戳、推送之前
      if (mergeHabitLogsFromCloud(notionCards, habitsCard)) pushHabitsToNotion();
      if (habitsCard) {
        try {
          const notionData = JSON.parse(habitsCard.meaning || '{}');
          const notionUpdatedAt = Number(habitsCard.example) || 0;
          const localUpdatedAt = Number(localStorage.getItem('crystal_habit_updated_at')) || 0;
          // Keep whichever side was updated more recently
          if (notionUpdatedAt > localUpdatedAt) {
            habits = notionData.habits || [];
            langAliases = notionData.langAliases || {};
            langOrder = Array.isArray(notionData.langOrder) ? notionData.langOrder : [];
            tagAudioSource = notionData.tagAudioSource || {};
            saveLangAliases();
            saveLangOrder();
            saveTagAudioSource();
            refreshLangSelectLabels();
            saveHabitsToLocal();
            localStorage.setItem('crystal_habit_updated_at', String(notionUpdatedAt)); // 之後要重推時不會拿舊時間蓋回去
          } else if (localUpdatedAt > notionUpdatedAt) {
            pushHabitsToNotion();
          }
        } catch (e) {
          console.warn('Habit tracker data parse failed:', e);
        }
      } else if (habits.length > 0) {
        // Cloud has no habit data yet — seed it from local
        pushHabitsToNotion();
      }

      // ── 集合A／非A 日記（逐月比對，未解鎖時只取回金鑰卡片、不動本機密文）──
      await mergeBeliefsFromCloud(notionCards);

      // ── 在日天數的行程（密文寄放在習慣卡片裡）。排在金鑰卡片之後：
      // 加密密碼若在別台換過，上面那步會先鎖上，這裡就只收下密文、不嘗試解 ──
      if (await mergeStaysFromCards(notionCards)) pushHabitsToNotion();

      // ── 感恩（半月一張，未解鎖時只記下收件匣金鑰卡片）──
      await mergeGratitudesFromCloud(notionCards);

      // ── 影片學習的影片清單（逐部影片比 updatedAt）──
      mergeVideoListFromCloud(notionCards);

      // ── 故事學習（內容以雲端為準，讀到哪裡逐個故事比 at）──
      mergeStoriesFromCloud(notionCards);

      // ── 以資料庫為主（Source of Truth）全數覆寫本地端 ──
      const realNotionCards = notionCards.filter(c => !isMetaCard(c));
      cards = [...realNotionCards];
      saveCardsToLocal();
    } else if (Array.isArray(notionCards) && notionCards.length === 0 && cards.length > 0) {
      // Database is empty but local has data — push local to Database。
      // syncAll 是覆蓋式的（後端會先 deleteRows 刪光整張表），而隱藏卡片不在 cards 裡，
      // 要靠下面幾行逐一補推回去。判斷條件刻意寫死「明確拿到一個空陣列」：
      // 後端回了 success 卻沒帶 cards（notionCards 是 undefined）也會落到這裡，
      // 那是讀取失敗而不是雲端真的空了，照樣覆寫就等於把整張表刪掉重建。
      if (!canRepushBeliefs()) {
        // 集合A 鎖著就加不了密、推不回去，而它只存在雲端。這種情況寧可不同步：
        // 覆寫過去只會把日記月卡片刪光，且沒有任何一步救得回來。
        console.warn('雲端是空的，但集合A 尚未解鎖、無法一併推回，暫不覆寫雲端');
        showToast('雲端沒有資料，請先到「集合A｜非A」解鎖再同步');
        updateSyncStatus('error');
        return false;
      }
      await NotionAPI.syncAll(cards);
      // 行程的密文不必解鎖也推得回去，所以沒有習慣、只有行程時也要補推
      resendHabitLogs();
      if (habits.length > 0 || stayCloudFields().staysEnc) pushHabitsToNotion();
      saveStreak(loadStreak());
      pushBeliefKeyCard();
      pushBeliefsToNotion();
      pushGratitudesToNotion();
      if (inboxKeyCard) saveCardToNotion(inboxKeyCard, { silent: true });
      if (videoList.length) pushVideoListToNotion();
      repushStories();
    }
    applyGameResults();
    applyGamePicks(); // 一張一張寫雲端，不必等
    beliefCloudChecked = true; // 這輪已看過雲端有無金鑰卡片，解鎖畫面才敢放行建立
    updateSyncStatus('connected');
    updateDashboard();
    renderHabitTracker();
    renderStayView();
    // 知識庫只在切頁時重繪，同步完成時若正停在這頁不補繪，
    // 會一直顯示同步前的「知識庫是空的」，要切走再切回來才看得到資料
    if ($('#libraryView') && $('#libraryView').classList.contains('active')) {
      renderLibrary();
    }
    if ($('#beliefView') && $('#beliefView').classList.contains('active')) {
      renderBeliefView();
    }
    if ($('#gratitudeView')?.classList.contains('active')) renderGratitudeView();
    if ($('#videoView')?.classList.contains('active')) renderVideoList();
    if (isVideoPlayerActive()) renderVpMarks();
    refreshStoryViews();
    processInbox(); // 已解鎖才會真的跑；不必等
    return true;
  } catch (e) {
    console.warn('Database sync failed:', e);
    updateSyncStatus('error');
    return false;
  }
}

// 主動從資料庫拉最新資料並重繪畫面
// H5 加到主畫面後沒有網址列可以重新整理，靠點左上角 logo 圖示與切回 App 時自動觸發
async function refreshFromCloud({ silent = false } = {}) {
  if (isRefreshing) return;
  // 複習進行中不覆寫：cards 被整包換掉，正在看的那張卡片可能憑空消失
  if ($('#reviewView') && $('#reviewView').classList.contains('active') &&
      reviewQueue.length > 0 && currentReviewIndex < reviewQueue.length) {
    if (!silent) showToast('複習進行中，完成後再更新');
    return;
  }
  isRefreshing = true;
  const icon = $('.brand-icon');
  if (icon) icon.classList.add('refreshing');
  try {
    const ok = await syncFromNotion();
    if (ok) {
      lastSyncAt = Date.now();
      refreshActiveView();
    }
    if (!silent) showToast(ok ? '已更新為最新資料' : '更新失敗，請檢查連線');
  } finally {
    isRefreshing = false;
    if (icon) icon.classList.remove('refreshing');
  }
}

// syncFromNotion 只重繪儀表板／習慣追蹤／知識庫，
// 語言篩選列與分類清單會因為卡片被整包換掉而過期，這裡補繪
function refreshActiveView() {
  renderLangFilterBars();
  updateCategoryDatalist();
}

function initAutoRefresh() {
  const maybeRefresh = () => {
    if (document.visibilityState !== 'visible') return;
    // 從遊戲回來、有結果要記時，不受更新間隔限制
    if (Date.now() - lastSyncAt < AUTO_REFRESH_MIN_GAP && !readGameResults().length && !readGamePicks().length) return;
    refreshFromCloud({ silent: true }); // 背景靜默更新，不跳提示
  };
  document.addEventListener('visibilitychange', maybeRefresh);
  // iOS 主畫面 web app 從背景復原時走 bfcache，visibilitychange 不一定會補發
  window.addEventListener('pageshow', (e) => { if (e.persisted) maybeRefresh(); });
}

// silent: 由呼叫端自己顯示錯誤訊息時用，避免跳出兩則提示
async function saveCardToNotion(card, { silent = false } = {}) {
  if (!getNotionProxyUrl()) return true; // 沒設後端就沒有雲端可失敗
  try {
    updateSyncStatus('syncing');
    await NotionAPI.saveCard(card);
    updateSyncStatus('connected');
    return true;
  } catch (e) {
    console.warn('Save to Database failed:', e);
    updateSyncStatus('error');
    if (!silent) showToast('儲存失敗: ' + (e.message || String(e)).substring(0, 50));
    return false;
  }
}

async function deleteCardFromNotion(id) {
  if (!getNotionProxyUrl()) return;
  try {
    updateSyncStatus('syncing');
    await NotionAPI.deleteCard(id);
    updateSyncStatus('connected');
  } catch (e) {
    console.warn('Delete from Database failed:', e);
    updateSyncStatus('error');
  }
}

// ── Drive Audio Helpers ──
// Extract Google Drive fileId from a share URL
function extractDriveFileId(url) {
  if (!url) return null;
  const m = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : null;
}

// Check if any OTHER card (besides excludeId) uses the same audioUrl fileId
function isAudioSharedWithOtherCards(fileId, excludeId) {
  return cards.some(c => c.id !== excludeId && extractDriveFileId(c.audioUrl) === fileId);
}

async function tryDeleteDriveAudio(fileId) {
  if (!fileId || !getNotionProxyUrl()) return;
  try {
    const result = await NotionAPI.deleteAudio(fileId);
    if (result && result.success) {
      showToast('音檔已從 Google Drive 刪除');
    } else {
      console.warn('[Audio Cleanup] Delete rejected (not in Crystal_Learning or error):', result);
    }
  } catch (e) {
    console.warn('[Audio Cleanup] Failed to delete audio:', e);
  }
}

function updateSyncStatus(status) {
  const dot = $('#syncDot');
  const label = $('#syncLabel');
  dot.className = 'sync-dot';
  isOnline = false;

  switch (status) {
    case 'connected':
      dot.classList.add('connected');
      label.textContent = '已連線';
      isOnline = true;
      break;
    case 'syncing':
      dot.classList.add('syncing');
      label.textContent = '同步中';
      break;
    case 'error':
      dot.classList.add('error');
      label.textContent = '連線失敗';
      break;
    default:
      label.textContent = '未連線';
  }
}

function showLoading(text = '同步中...') {
  $('#loadingText').textContent = text;
  $('#loadingOverlay').classList.add('active');
}

function hideLoading() {
  $('#loadingOverlay').classList.remove('active');
}

const STREAK_CARD_ID = '__crystal_streak__';

// 隱藏的中繼卡片（連續天數、習慣打卡、集合A／非A 日記）借用同一張字庫表存放，
// 但不是單字卡。任何會顯示或複習卡片的地方都必須先濾掉，否則會混進知識庫
function isMetaCard(c) {
  const id = String(c && c.id || '');
  return id === STREAK_CARD_ID
    || id === HABITS_CARD_ID
    || id.startsWith(HABIT_LOG_CARD_PREFIX)
    || id === BELIEF_KEY_CARD_ID
    || id.startsWith(BELIEF_CARD_PREFIX)
    || id === INBOX_KEY_CARD_ID
    || id.startsWith(GRATITUDE_CARD_PREFIX)
    || id === VIDEOS_CARD_ID
    || id === STORY_PROGRESS_CARD_ID
    || id.startsWith(STORY_CARD_PREFIX);
}

function loadStreak() {
  try {
    const data = localStorage.getItem('crystal_learning_streak');
    return data ? JSON.parse(data) : { count: 0, lastDate: null };
  } catch (e) {
    return { count: 0, lastDate: null };
  }
}

function saveStreak(streak, pushToNotion = true) {
  localStorage.setItem('crystal_learning_streak', JSON.stringify(streak));
  if (pushToNotion && getNotionProxyUrl()) {
    // Store streak as a hidden Database card so it syncs across devices
    const streakCard = {
      id: STREAK_CARD_ID,
      word: '__streak__',
      meaning: String(streak.count),
      example: streak.lastDate || '',
      pronunciation: '', category: '', audioUrl: '', lang: '',
      level: streak.count,
      nextReview: 0, createdAt: Date.now(), reviewCount: 0,
    };
    saveCardToNotion(streakCard); // fire-and-forget
  }
}

const HABITS_CARD_ID = '__crystal_habits__';
let habitPushTimer = null;
let habitPushQueue = Promise.resolve();

function markHabitsUpdated() {
  localStorage.setItem('crystal_habit_updated_at', String(Date.now()));
  stampHabitLogs();
  pushHabitsToNotion();
}

// 習慣卡片只放習慣清單、語系設定和行程密文；會一直長大的打勾、喝水紀錄另外一個月一張
function habitMainFields() {
  return { habits, langAliases, langOrder, tagAudioSource };
}

function pushHabitsToNotion() {
  if (!getNotionProxyUrl()) return;
  clearTimeout(habitPushTimer);
  habitPushTimer = setTimeout(() => {
    // 排隊：上一輪還沒存完就再推，兩輪會搶著寫同一張
    habitPushQueue = habitPushQueue.then(pushHabitCards).catch(e => console.warn('習慣同步失敗:', e));
  }, 600);
}

async function pushHabitCards() {
  // 月卡片沒有全部存好，就先不動習慣卡片：雲端那張可能還帶著搬家前的完整紀錄，蓋掉就沒了
  if (!(await pushHabitLogs())) return;
  await saveCardToNotion({
    id: HABITS_CARD_ID,
    word: '__habits__',
    meaning: JSON.stringify({ ...habitMainFields(), ...stayCloudFields() }),
    example: localStorage.getItem('crystal_habit_updated_at') || String(Date.now()),
    pronunciation: '', category: '', audioUrl: '', lang: '',
    level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
  });
}

// ── 打勾、喝水紀錄：一個月一張隱藏卡片 __crystal_habitlog_YYYY-MM__ ──
// 原本全部塞在習慣卡片的同一格，Google 試算表一格上限 5 萬字，累積幾年一定會滿，滿了就整張存不進去。
// 每個月各自比時間戳，新的贏。localStorage 的 crystal_habitlog_meta 記每個月 { at 最後改的時間, sig 當時內容, sent 雲端有了 }
const HABIT_LOG_CARD_PREFIX = '__crystal_habitlog_';
const HABIT_LOG_META_KEY = 'crystal_habitlog_meta';

function habitLogCardId(month) {
  return `${HABIT_LOG_CARD_PREFIX}${month}__`;
}

function loadHabitLogMeta() {
  try {
    const m = JSON.parse(localStorage.getItem(HABIT_LOG_META_KEY) || '{}');
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  } catch (e) {
    return {};
  }
}

function saveHabitLogMeta(meta) {
  localStorage.setItem(HABIT_LOG_META_KEY, JSON.stringify(meta));
}

// { habitChecks, cardChecks, waterLog } 拆成 { 'YYYY-MM': 同樣三個欄位 }。鍵都排序過，內容一樣字串就一樣
function splitHabitLogs(src) {
  const out = {};
  const monthOf = d => {
    const m = String(d).slice(0, 7);
    return out[m] || (out[m] = { habitChecks: {}, cardChecks: {}, waterLog: {} });
  };
  ['habitChecks', 'cardChecks'].forEach(field => {
    Object.keys(src[field] || {}).sort().forEach(id => {
      Object.keys(src[field][id] || {}).sort().forEach(d => {
        const box = monthOf(d)[field];
        (box[id] || (box[id] = {}))[d] = src[field][id][d];
      });
    });
  });
  Object.keys(src.waterLog || {}).sort().forEach(d => { monthOf(d).waterLog[d] = src.waterLog[d]; });
  return out;
}

const EMPTY_HABIT_LOG = { habitChecks: {}, cardChecks: {}, waterLog: {} };

function habitLogText(log) {
  return JSON.stringify(log || EMPTY_HABIT_LOG);
}

function habitLogSig(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.length}:${h}`;
}

// 內容跟上次記的不一樣的月份，蓋上新時間、標成還沒送
function stampHabitLogs() {
  const meta = loadHabitLogMeta();
  const logs = splitHabitLogs({ habitChecks, cardChecks, waterLog });
  new Set([...Object.keys(logs), ...Object.keys(meta)]).forEach(m => {
    const sig = habitLogSig(habitLogText(logs[m]));
    if (!meta[m] || meta[m].sig !== sig) meta[m] = { at: Date.now(), sig, sent: false };
  });
  saveHabitLogMeta(meta);
}

// 一張一張存；全部成功才回 true。沒成功的 sent 還是 false，下次同步或打勾會再送
async function pushHabitLogs() {
  const logs = splitHabitLogs({ habitChecks, cardChecks, waterLog });
  const todo = Object.entries(loadHabitLogMeta()).filter(([, m]) => !m.sent);
  for (const [month, m] of todo) {
    const text = habitLogText(logs[month]);
    const ok = await saveCardToNotion({
      id: habitLogCardId(month), word: '__habitlog__', meaning: text, example: String(m.at),
      pronunciation: '', category: '', audioUrl: '', lang: '',
      level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
    });
    if (!ok) return false;
    // 存的這幾秒又打了勾，時間就不一樣了，留著下一輪再送
    const meta = loadHabitLogMeta();
    if (meta[month] && meta[month].at === m.at && habitLogSig(text) === m.sig) {
      meta[month].sent = true;
      saveHabitLogMeta(meta);
    }
  }
  return true;
}

// 雲端整張表被清空後：每個月都要重送
function resendHabitLogs() {
  stampHabitLogs();
  const meta = loadHabitLogMeta();
  Object.values(meta).forEach(m => { m.sent = false; });
  saveHabitLogMeta(meta);
}

// 用 log 取代本機某個月的紀錄
function replaceHabitLogMonth(month, log) {
  const inMonth = d => String(d).startsWith(month);
  [[habitChecks, log.habitChecks], [cardChecks, log.cardChecks]].forEach(([target, from]) => {
    Object.keys(target).forEach(id => {
      Object.keys(target[id]).filter(inMonth).forEach(d => delete target[id][d]);
    });
    Object.entries(from || {}).forEach(([id, days]) => { target[id] = { ...(target[id] || {}), ...days }; });
  });
  Object.keys(waterLog).filter(inMonth).forEach(d => delete waterLog[d]);
  Object.assign(waterLog, log.waterLog || {});
}

// 只加不減地併進本機（喝水同一天取兩邊合起來）
function unionHabitLogs(src) {
  ['habitChecks', 'cardChecks'].forEach(field => {
    const target = field === 'habitChecks' ? habitChecks : cardChecks;
    Object.entries(src[field] || {}).forEach(([id, days]) => { target[id] = { ...days, ...(target[id] || {}) }; });
  });
  Object.entries(src.waterLog || {}).forEach(([d, cells]) => {
    waterLog[d] = [...new Set([...(waterLog[d] || []), ...(Array.isArray(cells) ? cells : [])])].sort();
  });
}

// 回傳 true 代表有東西要推上去
function mergeHabitLogsFromCloud(notionCards, habitsCard) {
  const cloud = {};
  let unreadable = false;
  notionCards.forEach(c => {
    const m = String(c.id || '').match(/^__crystal_habitlog_(\d{4}-\d{2})__$/);
    if (!m) return;
    try {
      cloud[m[1]] = { at: Number(c.example) || 0, log: { ...EMPTY_HABIT_LOG, ...JSON.parse(c.meaning) } };
    } catch (e) {
      console.warn('打勾紀錄解析失敗，這次不動:', c.id, e);
      unreadable = true;
    }
  });
  let main = {};
  try {
    main = JSON.parse(habitsCard?.meaning || '{}') || {};
  } catch (e) {
    unreadable = true;
  }
  if (unreadable) return false; // 讀不懂就別碰，更不能拿本機的蓋上去

  // 習慣卡片裡還有打勾紀錄：還沒搬過家，或是別台還在用舊版
  const legacy = main.habitChecks || main.cardChecks || main.waterLog
    ? { habitChecks: main.habitChecks || {}, cardChecks: main.cardChecks || {}, waterLog: main.waterLog || {} } : null;
  const mainAt = Number(habitsCard?.example) || 0;
  const localAt = Number(localStorage.getItem('crystal_habit_updated_at')) || 0;
  const meta = loadHabitLogMeta();
  const firstRun = !Object.keys(meta).length; // 這台剛升級，打勾紀錄還沒有逐月的時間戳

  if (!Object.keys(cloud).length && firstRun) {
    // 整個搬家：照舊規則先決定用哪一份（雲端比較新就用雲端的），再全部拆成月卡片
    if (legacy && mainAt > localAt) {
      habitChecks = legacy.habitChecks;
      cardChecks = legacy.cardChecks;
      if (main.waterLog) waterLog = legacy.waterLog;
    }
  } else {
    const local = splitHabitLogs({ habitChecks, cardChecks, waterLog });
    Object.entries(cloud).forEach(([month, c]) => {
      const mine = meta[month];
      const sig = habitLogSig(habitLogText(splitHabitLogs(c.log)[month]));
      if (!mine && firstRun && localAt > mainAt && local[month]) {
        unionHabitLogs(c.log); // 升級前這台有還沒送出去的紀錄，兩邊合起來
        return;
      }
      if (!mine || c.at > mine.at) {
        replaceHabitLogMonth(month, c.log);
        meta[month] = { at: c.at, sig, sent: true };
      } else if (c.at < mine.at) {
        mine.sent = false;
      }
    });
    Object.keys(meta).forEach(month => { if (!cloud[month]) meta[month].sent = false; });
    // 別台舊版推上來的：只補本機沒有的。舊版裝置第一次同步會把自己的紀錄清空再推，所以不能當成「取消打勾」
    if (legacy) unionHabitLogs(legacy);
  }
  saveHabitLogMeta(meta);
  stampHabitLogs();
  saveHabitChecksToLocal();
  saveCardChecksToLocal();
  saveWaterLogToLocal();
  // legacy 還在就要重推習慣卡片，把舊欄位拿掉
  return !!legacy || Object.values(loadHabitLogMeta()).some(m => !m.sent);
}

/* ─────────────────────────────────────────────
   集合A／非A 日記
   ─────────────────────────────────────────────
   這個 repo 是公開的、後端部署又必須是 "Anyone"，所以集合A內容一律在瀏覽器端
   加密後才落地（本機 localStorage 與雲端 Sheet 存的都是密文）。密碼只存在使用者
   自己的裝置，程式碼與後端都拿不到，也就沒有任何還原的後門——密碼忘記等於資料永久遺失。
   ───────────────────────────────────────────── */

const BELIEF_KEY_CARD_ID = '__crystal_belief_key__';
const BELIEF_CARD_PREFIX = '__crystal_beliefs_';
const BELIEF_STORE_KEY = 'crystal_beliefs';
const BELIEF_UPDATED_KEY = 'crystal_belief_updated_at';
const BELIEF_PENDING_PUSH_KEY = 'crystal_belief_pending_push'; // 鎖著時漏推的日記，解鎖後要補
const BELIEF_PREV_STORE_KEY = 'crystal_beliefs_prev'; // 換密碼前的舊密文備份，只留這台裝置
const BELIEF_PASS_KEY = 'crystal_belief_pass';
const BELIEF_UNLOCK_AT_KEY = 'crystal_belief_unlock_at'; // 這次解鎖的時間，用來算逾時
// 解鎖後密碼會留在 localStorage 供自動解鎖用，等於這台裝置從此永久解鎖——手機被拿走
// 就直接看得到內容。改成「最後一次操作起算一小時」後強制忘掉密碼，要再看得重打一次
const BELIEF_UNLOCK_TTL_MS = 60 * 60 * 1000;
// 續期的節流間隔：距離上次寫入不到這個值就跳過，反正期限還有五十幾分鐘
const BELIEF_TOUCH_THROTTLE_MS = 60 * 1000;
const BELIEF_SALT_KEY = 'crystal_belief_salt';
const BELIEF_VERIFIER_KEY = 'crystal_belief_verifier';
const BELIEF_VERIFIER_TEXT = 'crystal-belief-ok';
const PBKDF2_ITERATIONS = 150000;
// salt 與 verifier 會跟密文一起放進雲端（見 pushBeliefKeyCard），所以任何拿到那份
// 資料的人都能離線暴力破解——沒有 rate limit，只受 PBKDF2 迭代次數拖慢。
// 150k 迭代在 GPU 上仍有每秒數十萬次的量級，6 碼英數（約 2×10^9 組合）幾小時就掃完，
// 因此最低長度必須靠字數把搜尋空間拉開，而不是靠迭代次數
const BELIEF_MIN_PASS_LENGTH = 12;

let beliefKey = null; // 解鎖後快取的 CryptoKey，只存在記憶體
let beliefPushTimer = null;
let beliefAutoLockTimer = null;
// 這次為什麼是鎖著的：'expiry' 逾時、'manual' 使用者自己按的、null 從來沒解鎖過。
// 解鎖面板的說明要據此改寫，否則自己鎖完會看到「這台裝置還沒解鎖過」而對不上
let beliefLockReason = null;
// 上次把解鎖時間寫進 localStorage 的時刻。每個按鍵都寫一次太吵，用它做節流
let beliefLastTouchAt = 0;
// 是否已經跟雲端確認過「有沒有既存的金鑰卡片」。在確認之前絕不能讓使用者建立新金鑰庫：
// 建立會產生新的 salt 並覆寫雲端的 __crystal_belief_key__，舊的月卡片就永遠解不開了
let beliefCloudChecked = false;
// 雲端有月卡片卻解不開的月份。這代表金鑰對不上（多半是某台裝置重新建過金鑰庫），
// 一定要讓使用者看見——否則「解不開」和「本來就沒寫過」在畫面上長得一模一樣
let beliefUndecryptable = [];
// 本機密文用目前的金鑰解不開、但 verifier 又通過時為 true：這份密文屬於上一個金鑰庫
// （多半是別台裝置換過加密密碼）。內容只能靠雲端補，補到之前一律不准寫入。
let beliefLocalStale = false;

// ── base64 ⇄ bytes ──
function bytesToB64(bytes) {
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// PBKDF2-SHA256 導出 AES-GCM 金鑰。salt 隨資料一起同步，換裝置輸入同一組密碼才導得出同一把鑰匙
async function deriveBeliefKey(passphrase, saltBytes) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// 回傳 "v1.<base64 iv>.<base64 ciphertext>"
// IV 每次都重新隨機產生——AES-GCM 用同一把金鑰重用 IV 會直接洩漏明文，絕不可省
async function encryptBelief(plaintext, key = beliefKey) {
  if (!key) throw new Error('尚未解鎖');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext)
  );
  return `v1.${bytesToB64(iv)}.${bytesToB64(new Uint8Array(buf))}`;
}

// 解不開一律回傳 null（密碼錯、資料損毀、格式不符都算），由呼叫端決定怎麼處理。
// 這裡刻意不 throw，避免任何一處漏接就把整個同步流程炸掉
async function decryptBelief(envelope, key = beliefKey) {
  if (!key || typeof envelope !== 'string') return null;
  const parts = envelope.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return null;
  try {
    const buf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(parts[1]) },
      key,
      b64ToBytes(parts[2])
    );
    return new TextDecoder().decode(buf);
  } catch (e) {
    return null; // AES-GCM 驗證失敗
  }
}

// ── 解鎖 ──

function hasBeliefPassphrase() {
  return !!localStorage.getItem(BELIEF_PASS_KEY);
}

// ── 解鎖逾時 ──

// 記住密碼並重新起算一小時。只有使用者真的輸入過密碼才呼叫；
// 自動解鎖不會走這裡，否則每次開 App 都續期一小時，等於永不逾時
function storeBeliefPass(passphrase) {
  localStorage.setItem(BELIEF_PASS_KEY, passphrase);
  markBeliefUnlockAt(Date.now());
  beliefLockReason = null;
  scheduleBeliefAutoLock();
}

function markBeliefUnlockAt(ts) {
  localStorage.setItem(BELIEF_UNLOCK_AT_KEY, String(ts));
  beliefLastTouchAt = ts;
}

// 有操作就把一小時重新起算（滑動視窗）。只認集合A 相關的操作——在別的分頁翻卡片
// 三小時也不該讓日記一直開著；真正在寫日記的人不會被中途鎖掉
function touchBeliefUnlock() {
  if (beliefLocked) return;
  if (checkBeliefUnlockExpiry()) return; // 這一刻剛好已經過期，不能反而被續期救回來
  // 每個按鍵都寫 localStorage 太吵；節流間隔內不動，反正期限還很遠
  if (Date.now() - beliefLastTouchAt < BELIEF_TOUCH_THROTTLE_MS) return;
  markBeliefUnlockAt(Date.now());
  scheduleBeliefAutoLock();
}

function forgetBeliefPass() {
  localStorage.removeItem(BELIEF_PASS_KEY);
  localStorage.removeItem(BELIEF_UNLOCK_AT_KEY);
  beliefLastTouchAt = 0;
  clearTimeout(beliefAutoLockTimer);
  beliefAutoLockTimer = null;
}

// 距離逾時還剩幾毫秒。沒有時間戳的一律當作已逾時——那是舊版留下的密碼，
// 無從得知是何時解鎖的，寧可要求重打一次
function beliefUnlockRemainingMs() {
  const at = Number(localStorage.getItem(BELIEF_UNLOCK_AT_KEY)) || 0;
  if (!at) return 0;
  return Math.max(0, at + BELIEF_UNLOCK_TTL_MS - Date.now());
}

function scheduleBeliefAutoLock() {
  clearTimeout(beliefAutoLockTimer);
  beliefAutoLockTimer = null;
  if (beliefLocked) return;
  // 背景分頁的 setTimeout 會被延後甚至不跑（iOS 主畫面 web app 更是走 bfcache），
  // 所以回到前景時另外由 checkBeliefUnlockExpiry 補一刀，這支只顧「App 一直開著」
  beliefAutoLockTimer = setTimeout(checkBeliefUnlockExpiry, beliefUnlockRemainingMs() + 1000);
}

// 已逾時就地上鎖並重繪。回傳是否真的鎖了
function checkBeliefUnlockExpiry() {
  if (beliefLocked || beliefUnlockRemainingMs() > 0) return false;
  lockBeliefsAndRefresh('expiry', '集合A 已逾時上鎖，請重新輸入密碼');
  return true;
}

// 上鎖並把畫面收乾淨。逾時與手動上鎖走同一條路，差別只在提示文字
function lockBeliefsAndRefresh(reason, toast) {
  lockBeliefs();
  beliefLockReason = reason;
  closeBeliefModal();
  renderHabitTracker(); // 有日記的圓點要跟著消失
  // renderBeliefView 內也會檢查逾時，但此時 beliefLocked 已是 true，不會再遞迴進來
  if ($('#beliefView')?.classList.contains('active')) renderBeliefView();
  if ($('#stayView')?.classList.contains('active')) renderStayView();
  if ($('#gratitudeView')?.classList.contains('active')) renderGratitudeView();
  showToast(toast);
}

// 這台裝置是否已經看過金鑰卡片（決定解鎖畫面要顯示「設定密碼」還是「輸入密碼」）
function hasBeliefVault() {
  return !!localStorage.getItem(BELIEF_SALT_KEY);
}

// 用 verifier 判斷密碼對不對。沒有 verifier（第一次使用）就直接視為通過
async function verifyBeliefKey(key) {
  const verifier = localStorage.getItem(BELIEF_VERIFIER_KEY);
  if (!verifier) return true;
  return (await decryptBelief(verifier, key)) === BELIEF_VERIFIER_TEXT;
}

// 首次設定密碼：產生 salt 與 verifier 並推上雲端
async function createBeliefVault(passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveBeliefKey(passphrase, salt);
  const verifier = await encryptBelief(BELIEF_VERIFIER_TEXT, key);

  localStorage.setItem(BELIEF_SALT_KEY, bytesToB64(salt));
  localStorage.setItem(BELIEF_VERIFIER_KEY, verifier);
  beliefKey = key;
  beliefLocked = false;
  storeBeliefPass(passphrase);
  await loadStaysFromLocal();
  await loadGratitudesFromLocal();

  pushBeliefKeyCard();
  processInbox(); // 第一次設定密碼：順便產生收件匣金鑰，TG 才傳得進來
  return true;
}

// 用密碼解鎖既有資料。密碼錯回傳 false，且不動任何既有資料。
// 回傳 'stale' 代表密碼是對的，但本機密文屬於上一個金鑰庫、又沒能從雲端補回來
async function unlockBeliefs(passphrase) {
  const saltB64 = localStorage.getItem(BELIEF_SALT_KEY);
  if (!saltB64) return createBeliefVault(passphrase);

  const key = await deriveBeliefKey(passphrase, b64ToBytes(saltB64));
  if (!(await verifyBeliefKey(key))) return false;

  beliefKey = key;
  beliefLocked = false;
  storeBeliefPass(passphrase);
  beliefLocalStale = (await loadBeliefsFromLocal()) === 'stale';
  await loadStaysFromLocal();
  await loadGratitudesFromLocal();
  await pullBeliefsAfterUnlock();

  // 本機密文對不上金鑰、雲端又沒補到內容：退回鎖定。放行只會讓人在空資料上編輯，
  // 下一次推送就把雲端那個月覆寫成空的——正是 2026-08 那次遺失的形狀
  if (beliefLocalStale) {
    console.warn('本機密文屬於舊金鑰庫，且雲端沒有可補的內容，維持鎖定');
    beliefKey = null;
    beliefLocked = true;
    beliefs = [];
    clearStayMemory();
    clearGratitudeMemory();
    return 'stale';
  }
  return true;
}

// 解鎖當下一定要把雲端那份拉下來解密。換裝置時本機是空的，而同步是在解鎖「之前」
// 跑的、當時沒有金鑰只能跳過月卡片；若不補這一步，使用者解鎖後會看到空白，
// 更糟的是接著新增一則就會用這份空資料覆寫掉雲端整個月，等於刪掉另一台的紀錄
async function pullBeliefsAfterUnlock() {
  if (!getNotionProxyUrl() || !beliefKey) return;
  try {
    const notionCards = await NotionAPI.loadAll();
    if (!notionCards) return;
    await mergeBeliefsFromCloud(notionCards);
    if (await mergeStaysFromCards(notionCards)) pushHabitsToNotion();
    await mergeGratitudesFromCloud(notionCards);
    processInbox(); // 不必等：收件匣在背景收進來，收完自己重繪
    // 本機密文對不上金鑰、而雲端根本一張月卡片都沒有，那就是「這個金鑰庫是空的」，
    // 不是拉取失敗。這時放行並把那份對不上的密文換掉，否則密碼正確也永遠進不來
    if (beliefLocalStale &&
        !notionCards.some(c => String(c.id).startsWith(BELIEF_CARD_PREFIX))) {
      beliefLocalStale = false;
      beliefs = [];
      await saveBeliefsToLocal();
    }
  } catch (e) {
    console.warn('解鎖後拉取雲端集合A失敗:', e);
  }
}

// 開 App 時用已存的密碼自動解鎖
async function tryAutoUnlockBeliefs() {
  const pass = localStorage.getItem(BELIEF_PASS_KEY);
  const saltB64 = localStorage.getItem(BELIEF_SALT_KEY);
  if (!pass || !saltB64) return false;
  // 上次解鎖已超過一小時（或是舊版留下、沒有時間戳的密碼）：忘掉它，要求重新輸入
  if (beliefUnlockRemainingMs() <= 0) { forgetBeliefPass(); return false; }
  try {
    const key = await deriveBeliefKey(pass, b64ToBytes(saltB64));
    if (!(await verifyBeliefKey(key))) return false;
    beliefKey = key;
    beliefLocked = false;
    await loadStaysFromLocal(); // 對不上金鑰的話留給開 App 的那輪同步去跟雲端要
    await loadGratitudesFromLocal(); // 同上，舊密文會在同步時由 mergeGratitudesFromCloud 補
    if ((await loadBeliefsFromLocal()) === 'stale') {
      // 別台裝置換過加密密碼：存的密碼還是對的，但本機密文是舊金鑰庫的，得跟雲端要
      beliefLocalStale = true;
      await pullBeliefsAfterUnlock();
      if (beliefLocalStale) {
        beliefKey = null;
        beliefLocked = true;
        beliefs = [];
        clearStayMemory();
        clearGratitudeMemory();
        return false;
      }
    }
    // 沿用原本的解鎖時間，不重新起算——自動解鎖不算「使用者又證明了一次身分」
    scheduleBeliefAutoLock();
    return true;
  } catch (e) {
    console.warn('Belief auto-unlock failed:', e);
    return false;
  }
}

// 更換加密密碼。整套順序都是為了「中途失敗也不能讓密文變成解不開」而排的：
//   1. 先跟雲端拉齊，本機必須是完整的那一份——沒拉下來的月份會停在舊金鑰，換完就成孤兒
//   2. 有任何一個月現在就解不開，直接拒絕：換下去只會讓它從「暫時解不開」變成「永遠」
//   3. 所有月卡片用新金鑰重推，全部成功之後才換金鑰卡片。順序顛倒的話，中途失敗會
//      讓雲端宣告新 salt、月卡片卻還是舊密文，其他裝置一台都解不開
//   4. 任何一步失敗就用手上的舊卡片原地回滾，並且完全不動本機——寧可整個作廢重來
//   5. 雲端就緒才寫本機，舊密文另存一份 BELIEF_PREV_STORE_KEY 當最後一道保險
async function rotateBeliefPassphrase(oldPass, newPass, onProgress = () => {}) {
  if (!beliefKey) return { ok: false, error: '請先解鎖再更換密碼。' };
  if (beliefLocalStale) return { ok: false, error: '這台裝置的內容還沒從雲端取回，先成功解鎖再換密碼。' };
  if (!newPass || newPass.length < BELIEF_MIN_PASS_LENGTH) {
    return { ok: false, error: `新密碼至少 ${BELIEF_MIN_PASS_LENGTH} 個字。` };
  }
  if (newPass === oldPass) return { ok: false, error: '新密碼與目前的密碼相同。' };

  const oldSaltB64 = localStorage.getItem(BELIEF_SALT_KEY);
  const oldKey = await deriveBeliefKey(oldPass, b64ToBytes(oldSaltB64));
  if (!(await verifyBeliefKey(oldKey))) return { ok: false, error: '目前的密碼不正確。' };

  const proxy = getNotionProxyUrl();
  let cloudBeliefCards = [];
  let cloudHabitsCard = null;
  let cloudGratitudeCards = [];
  let newInboxCard = null;

  if (proxy) {
    onProgress('正在向雲端確認最新內容...');
    let notionCards;
    try {
      notionCards = await NotionAPI.loadAll();
    } catch (e) {
      return { ok: false, error: '連不上雲端，什麼都沒有動。請確認連線後再試一次。' };
    }
    if (!Array.isArray(notionCards)) {
      return { ok: false, error: '雲端回應不正常，什麼都沒有動。' };
    }
    await mergeBeliefsFromCloud(notionCards);
    if (beliefUndecryptable.length) {
      return {
        ok: false,
        error: `雲端有 ${beliefUndecryptable.join('、')} 現在就解不開，換密碼會讓它們永遠解不開。請先處理那幾個月再換。`,
      };
    }
    cloudBeliefCards = notionCards.filter(c => String(c.id).startsWith(BELIEF_CARD_PREFIX));
    cloudHabitsCard = notionCards.find(c => c.id === HABITS_CARD_ID) || null;
    await mergeStaysFromCards(notionCards);
    await mergeGratitudesFromCloud(notionCards);
    cloudGratitudeCards = notionCards.filter(c => String(c.id).startsWith(GRATITUDE_CARD_PREFIX));
  }
  // 在日天數的行程也是這把金鑰加密的，手上沒有解開的那一份就不能換
  if (!stayReady || stayLocalStale || stayUndecryptable) {
    return { ok: false, error: '在日天數的行程現在解不開，換密碼會讓它永遠解不開。請先同步到看得到行程再換。' };
  }

  // 感恩也是這把金鑰加密的，同上
  if (gratitudeLocalStale || gratitudeUndecryptable.length) {
    return { ok: false, error: '感恩紀錄有部分現在解不開，換密碼會讓它永遠解不開。請先同步到看得到再換。' };
  }

  const newSalt = crypto.getRandomValues(new Uint8Array(16));
  const newKey = await deriveBeliefKey(newPass, newSalt);
  const newVerifier = await encryptBelief(BELIEF_VERIFIER_TEXT, newKey);
  const ts = Date.now();
  // 雲端與本機要放同一份密文，所以只加密一次。本來就沒有行程就不必憑空生一份
  const newStayEnc = (stays.length > 0 || stayBills.length > 0 || localStorage.getItem(STAY_STORE_KEY))
    ? await encryptBelief(JSON.stringify(stayPayload()), newKey)
    : null;

  // 本機有的月份，聯集雲端有的月份。時間戳一律推進成 ts，其他裝置才會判定雲端較新而重拉
  const months = [...new Set([
    ...beliefs.map(b => beliefMonthKey(b.date)),
    ...cloudBeliefCards.map(c => String(c.id).slice(BELIEF_CARD_PREFIX.length).replace(/__$/, '')),
  ])];

  const gratitudeBuckets = [...new Set([
    ...gratitudes.map(g => gratitudeBucket(g.date)),
    ...cloudGratitudeCards.map(c => gratitudeBucketFromCardId(c.id)),
  ])];

  const done = []; // 已經覆蓋掉的雲端卡片原件，回滾時原封不動寫回去
  const rollback = async () => {
    onProgress('失敗，正在復原雲端內容...');
    for (const card of done) {
      try {
        await NotionAPI.saveCard(card);
      } catch (e) {
        console.error('回滾失敗，這張卡片停在新密文：', card.id, e);
      }
    }
  };

  if (proxy) {
    for (const month of months) {
      onProgress(`重新加密 ${month}...`);
      const before = cloudBeliefCards.find(c => c.id === `${BELIEF_CARD_PREFIX}${month}__`);
      try {
        await NotionAPI.saveCard({
          id: `${BELIEF_CARD_PREFIX}${month}__`,
          word: '__beliefs__',
          meaning: await encryptBelief(
            JSON.stringify(beliefs.filter(b => beliefMonthKey(b.date) === month)), newKey
          ),
          example: String(ts),
          pronunciation: '', category: '', audioUrl: '', lang: '',
          level: 0, nextReview: 0, createdAt: ts, reviewCount: 0,
        });
        if (before) done.push(before);
      } catch (e) {
        await rollback();
        return { ok: false, error: `${month} 重新加密失敗，已復原成原本的內容，密碼沒有更換。` };
      }
    }

    // 行程的密文寄放在習慣卡片裡。習慣的內容與時間戳照雲端原樣帶著走，只換掉密文
    if (newStayEnc) {
      onProgress('重新加密在日天數...');
      let data = null;
      try {
        data = cloudHabitsCard ? JSON.parse(cloudHabitsCard.meaning || '{}') : null;
      } catch (e) {
        data = null;
      }
      if (!data) data = habitMainFields();
      const habitsCard = {
        id: HABITS_CARD_ID,
        word: '__habits__',
        example: cloudHabitsCard
          ? cloudHabitsCard.example
          : (localStorage.getItem('crystal_habit_updated_at') || String(ts)),
        pronunciation: '', category: '', audioUrl: '', lang: '',
        level: 0, nextReview: 0, createdAt: ts, reviewCount: 0,
      };
      try {
        await NotionAPI.saveCard({
          ...habitsCard,
          meaning: JSON.stringify({ ...data, staysEnc: newStayEnc, staysAt: ts }),
        });
        // 雲端原本沒有這張卡片時無從「寫回原件」，回滾就寫一張不帶行程密文的
        const { staysEnc, staysAt, ...plain } = data;
        done.push(cloudHabitsCard || { ...habitsCard, meaning: JSON.stringify(plain) });
      } catch (e) {
        await rollback();
        return { ok: false, error: '在日天數重新加密失敗，已復原成原本的內容，密碼沒有更換。' };
      }
    }

    for (const bucket of gratitudeBuckets) {
      onProgress(`重新加密感恩 ${bucket}...`);
      const before = cloudGratitudeCards.find(c => c.id === gratitudeCardId(bucket));
      try {
        await NotionAPI.saveCard(await buildGratitudeCard(bucket, newKey, ts));
        if (before) done.push(before);
      } catch (e) {
        await rollback();
        return { ok: false, error: `感恩 ${bucket} 重新加密失敗，已復原成原本的內容，密碼沒有更換。` };
      }
    }

    // 收件匣私鑰也是用這把金鑰包的，要一起重包；公鑰不變，後端照常加密
    const inboxData = inboxKeyCardData();
    if (inboxKeyCard && inboxData && inboxData.pub && inboxData.priv) {
      const pkcs8 = await decryptBelief(inboxData.priv, oldKey);
      if (pkcs8 !== null) {
        onProgress('重新加密收件匣金鑰...');
        newInboxCard = buildInboxKeyCard(inboxData.pub, await encryptBelief(pkcs8, newKey));
        try {
          await NotionAPI.saveCard(newInboxCard);
          done.push(inboxKeyCard);
        } catch (e) {
          await rollback();
          return { ok: false, error: '收件匣金鑰重新加密失敗，已復原成原本的內容，密碼沒有更換。' };
        }
      }
    }

    // 月卡片全部就位，最後才宣告新金鑰
    onProgress('更新金鑰...');
    try {
      await NotionAPI.saveCard({
        id: BELIEF_KEY_CARD_ID,
        word: '__beliefkey__',
        meaning: JSON.stringify({ salt: bytesToB64(newSalt), verifier: newVerifier }),
        example: '', pronunciation: '', category: '', audioUrl: '', lang: '',
        level: 0, nextReview: 0, createdAt: ts, reviewCount: 0,
      });
    } catch (e) {
      await rollback();
      return { ok: false, error: '金鑰更新失敗，已復原成原本的內容，密碼沒有更換。' };
    }
  }

  // 雲端就緒才動本機
  onProgress('更新這台裝置...');
  localStorage.setItem(BELIEF_PREV_STORE_KEY, JSON.stringify({
    at: ts,
    salt: oldSaltB64,
    verifier: localStorage.getItem(BELIEF_VERIFIER_KEY),
    cipher: localStorage.getItem(BELIEF_STORE_KEY),
    stayCipher: localStorage.getItem(STAY_STORE_KEY),
    gratitudeCipher: localStorage.getItem(GRATITUDE_STORE_KEY),
  }));
  beliefKey = newKey;
  localStorage.setItem(BELIEF_SALT_KEY, bytesToB64(newSalt));
  localStorage.setItem(BELIEF_VERIFIER_KEY, newVerifier);
  if (newStayEnc) storeStayCipher(newStayEnc, ts);
  await saveGratitudesToLocal(newKey);
  const gratitudeMap = loadGratitudeUpdatedMap();
  gratitudeBuckets.forEach(b => { gratitudeMap[b] = ts; });
  saveGratitudeUpdatedMap(gratitudeMap);
  if (newInboxCard) inboxKeyCard = newInboxCard;
  storeBeliefPass(newPass);
  await saveBeliefsToLocal();
  const map = loadBeliefUpdatedMap();
  months.forEach(m => { map[m] = ts; });
  saveBeliefUpdatedMap(map);

  return { ok: true, months: months.length, entries: beliefs.length };
}

// 只忘掉這台裝置的密碼，不動任何資料
function lockBeliefs() {
  forgetBeliefPass();
  // 排程中的推送（去抖 600ms）在鎖上之後就加不了密，先取消。本機的異動時間戳仍比雲端新，
  // 下次解鎖同步時由 mergeBeliefsFromCloud 的 staleMonths 補推；雲端根本沒有那張月卡片
  // 的情形不在 staleMonths 裡，所以另外記待推旗標交給 takePendingBeliefMonths
  if (beliefPushTimer) {
    clearTimeout(beliefPushTimer);
    beliefPushTimer = null;
    localStorage.setItem(BELIEF_PENDING_PUSH_KEY, '1');
  }
  if (gratitudePushTimer) {
    clearTimeout(gratitudePushTimer);
    gratitudePushTimer = null;
    gratitudePushQueue.clear();
    localStorage.setItem(GRATITUDE_PENDING_PUSH_KEY, '1');
  }
  beliefKey = null;
  beliefLocked = true;
  beliefs = [];
  clearStayMemory();
  clearGratitudeMemory();
}

// ── 本機存取（本機也是加密存放）──

// 回傳 'ok' | 'empty' | 'stale'。只有在 verifier 已經通過之後才會被呼叫，所以
// 解不開不代表密碼錯，而是這份密文屬於上一個金鑰庫（別台裝置換過加密密碼）。
// 無論如何都不覆寫密文——要不要換掉，由呼叫端拿到雲端資料之後再決定
async function loadBeliefsFromLocal() {
  if (!beliefKey) return 'empty';
  const raw = localStorage.getItem(BELIEF_STORE_KEY);
  if (!raw) { beliefs = []; return 'empty'; }
  const json = await decryptBelief(raw);
  if (json === null) {
    console.warn('本機集合A密文與目前金鑰對不上，保留密文不動');
    beliefs = [];
    return 'stale';
  }
  try {
    beliefs = JSON.parse(json) || [];
  } catch (e) {
    beliefs = [];
  }
  return 'ok';
}

async function saveBeliefsToLocal() {
  if (!beliefKey) return;
  localStorage.setItem(BELIEF_STORE_KEY, await encryptBelief(JSON.stringify(beliefs)));
}

function loadBeliefUpdatedMap() {
  try {
    return JSON.parse(localStorage.getItem(BELIEF_UPDATED_KEY) || '{}');
  } catch (e) {
    return {};
  }
}

function saveBeliefUpdatedMap(map) {
  localStorage.setItem(BELIEF_UPDATED_KEY, JSON.stringify(map));
}

function beliefMonthKey(dateKey) {
  return String(dateKey).slice(0, 7); // "YYYY-MM-DD" → "YYYY-MM"
}

// ── 雲端同步 ──

function pushBeliefKeyCard() {
  if (!getNotionProxyUrl()) return;
  const salt = localStorage.getItem(BELIEF_SALT_KEY);
  const verifier = localStorage.getItem(BELIEF_VERIFIER_KEY);
  if (!salt || !verifier) return;
  saveCardToNotion({
    id: BELIEF_KEY_CARD_ID,
    word: '__beliefkey__',
    meaning: JSON.stringify({ salt, verifier }),
    example: '', pronunciation: '', category: '', audioUrl: '', lang: '',
    level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
  }, { silent: true });
}

// 標記某個月有異動並排程推送
function markBeliefUpdated(monthKey) {
  const map = loadBeliefUpdatedMap();
  map[monthKey] = Date.now();
  saveBeliefUpdatedMap(map);
  pushBeliefsToNotion([monthKey]);
}

// 一個月一張隱藏卡片。不整包塞一張是因為 Sheets 單格上限 50,000 字元，
// 加密後 base64 還會膨脹約 1.37 倍，長文字整包存大約一兩年就會撞頂且無聲截斷
function pushBeliefsToNotion(monthKeys = null) {
  if (!getNotionProxyUrl()) return;
  // 沒有金鑰就加不了密，這一輪推不出去。以前是直接 return，於是「雲端整表被覆寫後
  // 要補推回去」那種場合會整批日記無聲消失；改成記一個待推旗標，解鎖後由
  // takePendingBeliefMonths() 撿回來補推。
  if (!beliefKey) {
    localStorage.setItem(BELIEF_PENDING_PUSH_KEY, '1');
    return;
  }
  clearTimeout(beliefPushTimer);
  beliefPushTimer = setTimeout(async () => {
    const map = loadBeliefUpdatedMap();
    const months = monthKeys || [...new Set(beliefs.map(b => beliefMonthKey(b.date)))];
    for (const month of months) {
      const monthItems = beliefs.filter(b => beliefMonthKey(b.date) === month);
      try {
        saveCardToNotion({
          id: `${BELIEF_CARD_PREFIX}${month}__`,
          word: '__beliefs__',
          meaning: await encryptBelief(JSON.stringify(monthItems)),
          example: String(map[month] || Date.now()),
          pronunciation: '', category: '', audioUrl: '', lang: '',
          level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
        }, { silent: true });
      } catch (e) {
        console.warn('Belief push failed for', month, e);
      }
    }
  }, 600);
}

// 雲端「看起來是空的」而準備用本機整包覆寫前，先問一句：萬一判斷錯了，日記救得回來嗎？
// 解鎖時救得回來——覆寫後的 pushBeliefsToNotion() 會把本機的月卡片重新加密推上去。
// 鎖著、但這台裝置連 salt 與密文都沒有，代表這裡從沒寫過日記，沒有東西可失去。
// 最危險的是「鎖著卻看得到 salt 或密文」：明知有日記、卻推不回去，一律擋下不覆寫。
function canRepushBeliefs() {
  if (beliefKey) return true;
  return !hasBeliefVault() && !localStorage.getItem(BELIEF_STORE_KEY);
}

// 取出鎖著時漏推的月份，只認「雲端根本沒有這張月卡片」的那些——雲端已經有的一律
// 交給 mergeBeliefsFromCloud 逐月比時間戳，這裡不碰，才不會拿舊的本機蓋掉新的雲端。
// 回傳月份而不直接推，是因為呼叫端要跟 staleMonths 併成同一次 pushBeliefsToNotion：
// 那支函式內有 clearTimeout 去抖，連續呼叫兩次會被後面那次取消掉前面那次。
function takePendingBeliefMonths(cloudCards) {
  if (!beliefKey || !localStorage.getItem(BELIEF_PENDING_PUSH_KEY)) return [];
  localStorage.removeItem(BELIEF_PENDING_PUSH_KEY);
  const cloudMonths = new Set(
    (cloudCards || []).map(c => String(c.id).slice(BELIEF_CARD_PREFIX.length).replace(/__$/, ''))
  );
  const missing = [...new Set(beliefs.map(b => beliefMonthKey(b.date)))]
    .filter(m => !cloudMonths.has(m));
  if (missing.length) console.warn('補推雲端缺少的集合A 月份：', missing.join('、'));
  return missing;
}

// 從同步結果中取出集合A資料。未解鎖時什麼都不做——本機的密文原封不動留著
async function mergeBeliefsFromCloud(notionCards) {
  // 金鑰卡片先處理：換裝置時本機還沒有 salt，要靠它才解得開
  const keyCard = notionCards.find(c => c.id === BELIEF_KEY_CARD_ID);
  if (keyCard) {
    try {
      const { salt, verifier } = JSON.parse(keyCard.meaning || '{}');
      if (salt && verifier) {
        const saltChanged = salt !== localStorage.getItem(BELIEF_SALT_KEY);
        localStorage.setItem(BELIEF_SALT_KEY, salt);
        localStorage.setItem(BELIEF_VERIFIER_KEY, verifier);
        // salt 變了代表別台裝置換過加密密碼。手上這把金鑰是舊 salt 導出的，繼續用它
        // 寫任何東西，推上去就是別台解不開的密文——當場鎖上，要求重新輸入新密碼。
        // 存的舊密碼也要丟掉，否則下次開 App 又會拿它去自動解鎖
        if (saltChanged && beliefKey) {
          console.warn('偵測到加密密碼已在其他裝置更換，鎖定並要求重新輸入');
          forgetBeliefPass();
          beliefKey = null;
          beliefLocked = true;
          beliefs = [];
          clearStayMemory();
          clearGratitudeMemory();
          beliefUndecryptable = [];
          showToast('加密密碼已在其他裝置更換，請重新輸入新密碼');
          return;
        }
      }
    } catch (e) {
      console.warn('Belief key card parse failed:', e);
    }
  }

  if (!beliefKey) return; // 未解鎖，不動本機資料

  const cloudCards = notionCards.filter(c => String(c.id).startsWith(BELIEF_CARD_PREFIX));
  const map = loadBeliefUpdatedMap();
  const staleMonths = [];
  let changed = false;

  for (const card of cloudCards) {
    const month = String(card.id).slice(BELIEF_CARD_PREFIX.length).replace(/__$/, '');
    const cloudAt = Number(card.example) || 0;
    const localAt = Number(map[month]) || 0;

    if (cloudAt > localAt) {
      const json = await decryptBelief(card.meaning);
      if (json === null) {
        // 解不開（多半是密碼與這批資料不同）——保留本機、不覆寫，也不回推蓋掉雲端
        console.warn('雲端集合A資料解密失敗：', month);
        if (!beliefUndecryptable.includes(month)) beliefUndecryptable.push(month);
        continue;
      }
      beliefUndecryptable = beliefUndecryptable.filter(m => m !== month);
      try {
        const items = JSON.parse(json) || [];
        beliefs = beliefs.filter(b => beliefMonthKey(b.date) !== month).concat(items);
        map[month] = cloudAt;
        changed = true;
      } catch (e) {
        console.warn('Belief parse failed for', month, e);
      }
    } else if (localAt > cloudAt) {
      staleMonths.push(month);
    }
  }

  if (changed) {
    // 從雲端解出了真正的內容，本機那份對不上的密文可以放心換掉了
    beliefLocalStale = false;
    saveBeliefUpdatedMap(map);
    await saveBeliefsToLocal();
  }
  // 本機較新的月份，加上之前鎖著推不出去的（例如雲端整表被覆寫後補推不回來），一次推完
  const months = [...new Set([...staleMonths, ...takePendingBeliefMonths(cloudCards)])];
  if (months.length) pushBeliefsToNotion(months);
}

// ── 資料操作 ──

function getBeliefsByDate(dateKey) {
  return beliefs
    .filter(b => b.date === dateKey)
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

function dateHasBelief(dateKey) {
  return beliefs.some(b => b.date === dateKey);
}

async function addBelief(dateKey, beliefText, reframeText) {
  const text = (beliefText || '').trim();
  if (!text || !beliefKey || beliefLocalStale) return null;
  const now = Date.now();
  const item = {
    id: 'belief_' + now + '_' + Math.random().toString(36).slice(2, 7),
    date: dateKey,
    belief: text,
    reframe: (reframeText || '').trim(),
    createdAt: now,
    updatedAt: now,
  };
  beliefs.push(item);
  await saveBeliefsToLocal();
  markBeliefUpdated(beliefMonthKey(dateKey));
  return item;
}

async function updateBelief(id, beliefText, reframeText) {
  const item = beliefs.find(b => b.id === id);
  if (!item || !beliefKey || beliefLocalStale) return false;
  const text = (beliefText || '').trim();
  if (!text) return false;
  item.belief = text;
  item.reframe = (reframeText || '').trim();
  item.updatedAt = Date.now();
  await saveBeliefsToLocal();
  markBeliefUpdated(beliefMonthKey(item.date));
  return true;
}

async function deleteBelief(id) {
  const item = beliefs.find(b => b.id === id);
  if (!item || beliefLocalStale) return false;
  const month = beliefMonthKey(item.date);
  beliefs = beliefs.filter(b => b.id !== id);
  await saveBeliefsToLocal();
  markBeliefUpdated(month);
  return true;
}

// ── Language Filter System ──
const LANG_LABELS = {
  'en-US': 'English (美式)', 'en-GB': 'English (英式)',
  'ja-JP': '日本語', 'zh-TW': '練心',
  'ko-KR': '한국어', 'fr-FR': 'Français', 'de-DE': 'Deutsch',
  'es-ES': 'Español', 'th-TH': 'ภาษาไทย', 'vi-VN': 'Tiếng Việt',
};

// 將顯示名稱（或 BCP-47 代碼）轉回 BCP-47 代碼，自訂類別回傳 null
const DISPLAY_TO_LANG = {
  'English (美式)': 'en-US', 'English (英式)': 'en-GB',
  '日本語': 'ja-JP', '한국어': 'ko-KR', 'Français': 'fr-FR',
  'Deutsch': 'de-DE', 'Español': 'es-ES', 'Italiano': 'it-IT',
  'Português': 'pt-BR', 'ภาษาไทย': 'th-TH', 'Tiếng Việt': 'vi-VN',
  // 練心 intentionally omitted — no TTS
};

function getLangCode(lang) {
  if (!lang) return null;
  if (LANG_LABELS[lang]) return lang;       // already a BCP-47 code
  return DISPLAY_TO_LANG[lang] || null;     // display name → code, or null for custom
}

function loadLangAliases() {
  try {
    return JSON.parse(localStorage.getItem('crystal_lang_aliases') || '{}') || {};
  } catch (e) {
    return {};
  }
}

function saveLangAliases() {
  localStorage.setItem('crystal_lang_aliases', JSON.stringify(langAliases));
}

function loadLangOrder() {
  try {
    const v = JSON.parse(localStorage.getItem('crystal_lang_order') || '[]');
    return Array.isArray(v) ? v : [];
  } catch (e) {
    return [];
  }
}

function saveLangOrder() {
  localStorage.setItem('crystal_lang_order', JSON.stringify(langOrder));
}

function loadTagAudioSource() {
  try {
    const v = JSON.parse(localStorage.getItem('crystal_tag_audio_source') || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch (e) {
    return {};
  }
}

function saveTagAudioSource() {
  localStorage.setItem('crystal_tag_audio_source', JSON.stringify(tagAudioSource));
}

function getLangLabel(lang) {
  return langAliases[lang] || LANG_LABELS[lang] || lang;
}

// 顯示名稱轉回卡片實際要存的 lang 值。使用者在自訂類別欄位看到、打出來的是改名後的
// 名字，存進去卻必須是原本那個值，否則會變成一個全新的類別、跟舊卡片分家
function resolveLangInput(text) {
  const t = (text || '').trim();
  if (!t) return '';
  const hit = Object.keys(langAliases).find(k => langAliases[k] === t);
  return hit || t;
}

// 由顯示名稱找出卡片實際存的 lang 值（改名時要知道要對哪個 key 下 alias）
function getLangKeyByLabel(label) {
  const fromAlias = Object.keys(langAliases).find(k => langAliases[k] === label);
  if (fromAlias) return fromAlias;
  const fromCards = cards.find(c => !isMetaCard(c) && c.lang && getLangLabel(c.lang) === label);
  if (fromCards) return fromCards.lang;
  const opt = [...($('#inputLang')?.options || [])].find(o => getLangLabel(o.value) === label);
  return opt ? opt.value : null;
}

function getAvailableLangs() {
  const keyByLabel = new Map(); // 顯示名稱 → 卡片實際的 lang 值；排序是記在後者身上的
  cards.forEach(c => {
    if (!c.lang) return;
    const label = getLangLabel(c.lang);
    if (!keyByLabel.has(label)) keyByLabel.set(label, c.lang);
  });
  const rank = label => {
    const i = langOrder.indexOf(keyByLabel.get(label));
    return i === -1 ? Infinity : i;
  };
  return [...keyByLabel.keys()].sort((a, b) => {
    const ra = rank(a), rb = rank(b);
    if (ra !== rb) return ra - rb; // 兩邊都沒排過時 Infinity 相等，落到下面的字母序
    // 刻意用預設的字元碼比較而不是 localeCompare：改版前就是 [...seen].sort()，
    // localeCompare 會把「한국어」排到「日本語」前面，等於沒人要求就把現有的順序洗過一次
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

// 主項目改名。只寫 alias、不動 card.lang，另外把同名的習慣列一起改名——
// 習慣列是靠 name === 顯示名稱 跟卡片連動的（syncLangHabitFromCard），
// 不一起改的話下次打卡會長出一列新的，舊那列連同打卡紀錄就變孤兒
function renameLangCategory(oldLabel, rawName) {
  const newLabel = (rawName || '').trim();
  if (!newLabel) return { ok: false, error: '名稱不能空白。' };
  if (newLabel === '全部') return { ok: false, error: '「全部」是保留名稱，請換一個。' };
  if (newLabel === oldLabel) return { ok: true, unchanged: true };
  if (getAvailableLangs().includes(newLabel)) {
    return { ok: false, error: `已經有一個「${newLabel}」了，請換一個名稱。` };
  }

  const key = getLangKeyByLabel(oldLabel);
  if (!key) return { ok: false, error: '找不到這個主項目，請重新整理後再試。' };

  // 改回原本的名字就把 alias 拿掉，不要在表裡留一筆等於預設值的資料
  if (newLabel === (LANG_LABELS[key] || key)) delete langAliases[key];
  else langAliases[key] = newLabel;
  saveLangAliases();

  const habit = habits.find(h => h.name === oldLabel);
  if (habit) {
    habit.name = newLabel;
    saveHabitsToLocal();
  }
  markHabitsUpdated(); // alias 跟習慣資料同一張卡片，這一次就一起推上雲端

  if (currentLangFilter === oldLabel) {
    currentLangFilter = newLabel;
    localStorage.setItem('crystal_lang_filter', newLabel);
  }

  refreshLangSelectLabels();
  renderLangFilterBars();
  renderHabitTracker();
  if ($('#libraryView')?.classList.contains('active')) renderLibrary();
  if ($('#dashboardView')?.classList.contains('active')) updateDashboard();
  return { ok: true, newLabel };
}

function setLangFilter(lang) {
  // 換主項目時清掉知識庫的分類篩選：每個主項目的標籤各不相同，
  // 留著上一個主項目的標籤只會篩出「找不到結果」。點同一個主項目則保留
  if (lang !== currentLangFilter) clearLibraryCategoryFilter();
  currentLangFilter = lang;
  localStorage.setItem('crystal_lang_filter', lang);
  libraryShowAll = false;
  renderLangFilterBars();
  updateViewTitles();
  // Refresh all active views
  if ($('#dashboardView').classList.contains('active')) updateDashboard();
  if ($('#reviewView').classList.contains('active')) startReviewSession();
  if ($('#libraryView').classList.contains('active')) renderLibrary();
  if ($('#storyView').classList.contains('active')) renderStoryShelf();
}

function updateViewTitles() {
  const langLabel = currentLangFilter === 'all' ? '所有語系' : getLangLabel(currentLangFilter);
  const dbTitle = $('#dashboardTitle');
  const rvTitle = $('#reviewTitle');
  const sparkSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" style="vertical-align:middle;position:relative;top:-2px;margin:0 2px"><path d="M12 2L13.5 9.5L21 12L13.5 14.5L12 22L10.5 14.5L3 12L10.5 9.5Z" stroke="var(--accent-primary)" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>`;
  const cardSvg = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" style="vertical-align:middle;position:relative;top:-2px;margin:0 2px"><rect x="3" y="5" width="18" height="13" rx="2" stroke="var(--accent-primary)" stroke-width="1.8" fill="none"/><path d="M3 9h18" stroke="var(--accent-primary)" stroke-width="1.8"/></svg>`;
  if (dbTitle) dbTitle.innerHTML = `歡迎回來 ${sparkSvg} - ${langLabel}學習`;
  if (rvTitle) rvTitle.innerHTML = `複習卡片 ${cardSvg} - ${langLabel}`;
}

// ── 主項目拖曳排序 ──
// 桌機滑鼠移幾 px 就開始拖；手機一定要先長按，否則整條列會變得沒辦法正常點選與捲頁。
// 「全部」不給拖也不當落點（沒有 data-lang），它永遠是第一顆
const LANG_DRAG_HOLD_MS = 350;
const LANG_DRAG_SLOP = 8;
let langDrag = null; // { btn, bar, pointerId, startX, startY, holdTimer, active }
let langDragSuppressClick = false;

function attachLangChipDrag(btn, bar) {
  btn.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('.lang-btn-edit')) return; // 改名那支筆不算拖曳
    if (bar.querySelectorAll('.lang-btn[data-lang]').length < 2) return;
    langDragSuppressClick = false;
    langDrag = {
      btn, bar, pointerId: e.pointerId,
      startX: e.clientX, startY: e.clientY,
      active: false, holdTimer: null,
    };
    if (e.pointerType === 'mouse') return; // 滑鼠靠位移觸發，不必等長按
    langDrag.holdTimer = setTimeout(startLangDrag, LANG_DRAG_HOLD_MS);
  });
}

function startLangDrag() {
  if (!langDrag || langDrag.active) return;
  langDrag.active = true;
  langDrag.btn.classList.add('is-dragging');
  langDrag.bar.classList.add('is-reordering');
  try { langDrag.btn.setPointerCapture(langDrag.pointerId); } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(10);
}

function cancelLangDrag() {
  if (!langDrag) return;
  clearTimeout(langDrag.holdTimer);
  langDrag = null;
}

function onLangDragMove(e) {
  if (!langDrag || e.pointerId !== langDrag.pointerId) return;
  if (!langDrag.active) {
    if (Math.hypot(e.clientX - langDrag.startX, e.clientY - langDrag.startY) <= LANG_DRAG_SLOP) return;
    // 長按還沒滿就先移開手指，那是在捲頁不是要拖
    if (e.pointerType !== 'mouse') { cancelLangDrag(); return; }
    startLangDrag();
  }
  e.preventDefault();
  const over = document.elementFromPoint(e.clientX, e.clientY);
  const target = over && over.closest('.lang-btn[data-lang]');
  if (!target || target === langDrag.btn || target.parentElement !== langDrag.bar) return;
  const rect = target.getBoundingClientRect();
  const after = e.clientX > rect.left + rect.width / 2;
  langDrag.bar.insertBefore(langDrag.btn, after ? target.nextSibling : target);
  langDrag.changed = true;
}

function onLangDragEnd(e) {
  if (!langDrag || (e && e.pointerId !== langDrag.pointerId)) return;
  const { btn, bar, active, changed, pointerId, holdTimer } = langDrag;
  clearTimeout(holdTimer);
  langDrag = null;
  btn.classList.remove('is-dragging');
  bar.classList.remove('is-reordering');
  try { btn.releasePointerCapture(pointerId); } catch (err) {}
  // 長按了卻沒真的拖動（手機上很常見）就當作一般點選，不要吃掉那一下、也不要
  // 跳一個「順序已更新」出來說謊
  if (!active || !changed) { langDragSuppressClick = false; return; }
  langDragSuppressClick = true; // 拖完放開手會補一發 click，不擋的話順手把篩選也換掉
  commitLangOrderFromDom(bar);
  setTimeout(() => { langDragSuppressClick = false; }, 0);
}

// 以畫面上的順序回寫 langOrder。存的是卡片實際的 lang 值而不是顯示名稱，
// 這樣改名不會把排序打散（別名跟排序本來就記在同一個 key 上）
function commitLangOrderFromDom(bar) {
  const keys = [...bar.querySelectorAll('.lang-btn[data-lang]')]
    .map(el => getLangKeyByLabel(el.dataset.lang))
    .filter(Boolean);
  // 這條列上沒出現的項目（例如別台裝置才有的類別）接在後面，不要被這次拖曳洗掉
  const rest = langOrder.filter(k => !keys.includes(k));
  langOrder = [...keys, ...rest];
  saveLangOrder();
  markHabitsUpdated(); // 排序跟別名、習慣共用 __crystal_habits__ 那張隱藏卡片
  renderLangFilterBars();
  showToast('順序已更新');
}

function initLangChipDrag() {
  document.addEventListener('pointermove', onLangDragMove, { passive: false });
  document.addEventListener('pointerup', onLangDragEnd);
  document.addEventListener('pointercancel', onLangDragEnd);
  // 長按進入拖曳後，手指再移動不能讓頁面跟著捲，也不能跳出長按選單
  document.addEventListener('touchmove', e => {
    if (langDrag && langDrag.active) e.preventDefault();
  }, { passive: false });
  document.addEventListener('contextmenu', e => {
    if (langDrag && langDrag.active) e.preventDefault();
  });
}

// 手機要長按才拖得動，不講一次不會有人發現
function maybeHintLangOrder() {
  if (localStorage.getItem('crystal_lang_order_hint')) return;
  if (getAvailableLangs().length < 2) return;
  localStorage.setItem('crystal_lang_order_hint', '1');
  showToast('提示：長按主項目可以拖曳調整順序', 4000);
}

function renderLangFilterBars() {
  const containers = ['langFilterDashboard', 'langFilterReview', 'langFilterLibrary', 'langFilterStory'];
  const langs = getAvailableLangs();
  // 別台裝置改過名時，本機存著的篩選值可能已經不存在了，留著會一張卡都篩不出來
  if (currentLangFilter !== 'all' && !langs.includes(currentLangFilter)) {
    currentLangFilter = 'all';
    localStorage.setItem('crystal_lang_filter', 'all');
  }
  updateViewTitles();
  const showBar = langs.length > 1;

  containers.forEach(id => {
    const el = $(`#${id}`);
    if (!el) return;

    if (!showBar) { el.style.display = 'none'; return; }
    el.style.display = 'flex';

    el.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.className = 'lang-btn' + (currentLangFilter === 'all' ? ' active' : '');
    allBtn.textContent = '全部';
    allBtn.addEventListener('click', () => setLangFilter('all'));
    el.appendChild(allBtn);

    langs.forEach(lang => {
      const btn = document.createElement('button');
      btn.className = 'lang-btn' + (currentLangFilter === lang ? ' active' : '');
      btn.textContent = getLangLabel(lang);
      btn.dataset.lang = lang; // 有這個屬性才拖得動、才能當落點（「全部」沒有）
      btn.title = '拖曳可以調整順序';
      btn.addEventListener('click', () => {
        if (langDragSuppressClick) return; // 剛拖完的那一發 click 不算選取
        setLangFilter(lang);
      });
      attachLangChipDrag(btn, el);

      // 改名的筆只長在選中的那顆上：每顆都掛一支會把整條篩選列撐爆，
      // 而且手機沒有 hover 可以拿來藏
      if (currentLangFilter === lang) {
        const edit = document.createElement('span');
        edit.className = 'lang-btn-edit';
        edit.setAttribute('role', 'button');
        edit.setAttribute('tabindex', '0');
        edit.setAttribute('aria-label', `重新命名「${lang}」`);
        edit.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"'
          + ' stroke-linecap="round" stroke-linejoin="round">'
          + '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" /></svg>';
        edit.addEventListener('click', e => {
          e.stopPropagation(); // 不要順手把外層的篩選也觸發一次
          openLangRenameModal(lang);
        });
        edit.addEventListener('keydown', e => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          e.stopPropagation();
          openLangRenameModal(lang);
        });
        btn.appendChild(edit);
      }
      el.appendChild(btn);
    });
  });
}

let langRenameTarget = null;

function openLangRenameModal(label) {
  langRenameTarget = label;
  $('#langRenameDesc').textContent = `目前名稱：${label}`;
  $('#langRenameInput').value = label;
  $('#langRenameWarn').textContent = '';
  $('#langRenameModal').classList.add('active');
  // 手機鍵盤要跳出來得等彈窗真的可見，直接 focus 會被忽略
  setTimeout(() => {
    const input = $('#langRenameInput');
    input.focus();
    input.select();
  }, 50);
}

function closeLangRenameModal() {
  $('#langRenameModal').classList.remove('active');
  langRenameTarget = null;
}

function initLangRename() {
  const modal = $('#langRenameModal');
  if (!modal) return;
  const save = () => {
    if (!langRenameTarget) return;
    const res = renameLangCategory(langRenameTarget, $('#langRenameInput').value);
    if (!res.ok) {
      $('#langRenameWarn').textContent = res.error;
      return;
    }
    const renamed = !res.unchanged;
    closeLangRenameModal();
    if (renamed) showToast('已重新命名');
  };
  $('#langRenameSave').addEventListener('click', save);
  $('#langRenameCancel').addEventListener('click', closeLangRenameModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeLangRenameModal(); });
  $('#langRenameInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); save(); }
    if (e.key === 'Escape') closeLangRenameModal();
  });
}

function getCardsByLang() {
  // Always exclude hidden meta-cards (streak, habit tracker, belief journal) from display lists
  const visible = cards.filter(c => !isMetaCard(c));
  if (currentLangFilter === 'all') return visible;
  return visible.filter(c => getLangLabel(c.lang) === currentLangFilter);
}

function initLangToggle() {
  // Deprecated toggle no longer used; renderLangFilterBars handles this now
}

// 把兩個語言下拉選單的顯示文字換成改名後的名稱。option 的 value 一律維持原值，
// 那是寫進 card.lang 的東西，動了等於把既有卡片分家
function refreshLangSelectLabels() {
  ['#inputLang', '#editLang'].forEach(sel => {
    const el = $(sel);
    if (!el) return;
    [...el.options].forEach(o => {
      if (o.value === '__custom__') return;
      o.textContent = getLangLabel(o.value);
    });
  });
}

// 讀取語言選單的有效值（處理「自訂類別...」的情況）
function getLangValue(id) {
  const sel = $(`#${id}`);
  if (!sel) return '';
  if (sel.tagName === 'SELECT' && sel.value === '__custom__') {
    return resolveLangInput($(`#${id}Custom`)?.value || '');
  }
  return sel.value;
}

// 寫入語言選單（若為自訂值則自動切換到自訂輸入框）
function setLangValue(id, value) {
  const sel = $(`#${id}`);
  const custom = $(`#${id}Custom`);
  if (!sel || !value) return;
  const knownOpt = [...sel.options].find(o => o.value === value);
  if (knownOpt) {
    sel.value = value;
    if (custom) custom.style.display = 'none';
  } else {
    sel.value = '__custom__';
    if (custom) { custom.style.display = ''; custom.value = getLangLabel(value); }
  }
  sel.dispatchEvent(new Event('change'));
}

// 取得所有已使用過的自訂類別（卡片 lang 值中不屬於內建選項者）
function getCustomCategories() {
  const sel = $('#inputLang');
  const builtin = new Set([...(sel?.options || [])].map(o => o.value));
  const seen = new Set();
  cards.forEach(c => {
    if (isMetaCard(c)) return;
    if (c.lang && !builtin.has(c.lang)) seen.add(c.lang);
  });
  return [...seen].sort();
}

// 為自訂類別輸入框加上模糊搜尋下拉建議
function attachCategoryAutocomplete(input, box) {
  if (!input || !box) return;
  const render = () => {
    const q = input.value.trim().toLowerCase();
    // 顯示改名後的名稱；使用者選了哪一個由 getLangValue 反查回卡片實際的 lang 值
    const cats = getCustomCategories().map(getLangLabel).filter(c =>
      c.toLowerCase() !== q && (!q || c.toLowerCase().includes(q))
    );
    if (cats.length === 0) { box.style.display = 'none'; return; }
    box.innerHTML = cats.map(c =>
      `<div class="tag-suggestion-item" data-val="${escapeHtml(c)}">${escapeHtml(c)}</div>`
    ).join('');
    box.style.display = 'block';
    box.querySelectorAll('.tag-suggestion-item').forEach(el => {
      el.addEventListener('mousedown', (e) => {
        e.preventDefault(); // 避免 input 的 blur 先觸發
        input.value = el.dataset.val;
        input.dispatchEvent(new Event('input'));
        box.style.display = 'none';
      });
    });
  };
  input.addEventListener('focus', render);
  input.addEventListener('input', render);
  input.addEventListener('blur', () => setTimeout(() => { box.style.display = 'none'; }, 200));
}

// 初始化語言選單的自訂輸入切換邏輯
function initLangSelectCustom(selectId) {
  const sel = $(`#${selectId}`);
  const custom = $(`#${selectId}Custom`);
  if (!sel || !custom) return;
  attachCategoryAutocomplete(custom, $(`#${selectId}CustomSuggestions`));
  sel.addEventListener('change', () => {
    const isCustom = sel.value === '__custom__';
    custom.style.display = isCustom ? '' : 'none';
    // 若是使用者手動點選「自訂類別...」（非程式設定），清空並聚焦
    if (isCustom && !custom.value) custom.focus();
    // 儲存語言偏好
    if (selectId === 'inputLang') {
      const val = getLangValue(selectId);
      if (val) localStorage.setItem('crystal_last_lang', val);
    }
  });
  custom.addEventListener('input', () => {
    if (selectId === 'inputLang') {
      const val = resolveLangInput(custom.value);
      if (val) localStorage.setItem('crystal_last_lang', val);
    }
  });
}

function updateLanguageContextText() {
  refreshLangSelectLabels();
  initLangSelectCustom('inputLang');
  // Default add-card lang: restore from localStorage
  const lastLang = localStorage.getItem('crystal_last_lang');
  if (lastLang && $('#inputLang')) {
    setLangValue('inputLang', lastLang);
  }
}

// ── Text-to-Speech (TTS) ──
// Keep utterances globally to prevent aggressive Chrome Garbage Collection
window.__ttsUtterances = window.__ttsUtterances || [];

// 使用者在設定裡替各語言選的聲音：{ 'ja-JP': 語音名稱 }，只存這台裝置（每台裝的語音不一樣）。
// 網頁讀不到 Mac「朗讀內容」裡各語言選的聲音，只看得到哪個是系統語言的預設，所以要另外選
const TTS_VOICES_KEY = 'crystal_tts_voices';

function loadTtsVoices() {
  try {
    const v = JSON.parse(localStorage.getItem(TTS_VOICES_KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch (e) {
    return {};
  }
}

// 同一個語音的名稱會變（O-Ren 有時是「O-Ren (Japanese (Japan))」），全名找不到就比括號前面
function findVoiceByName(voices, name) {
  if (!name) return null;
  // 同名的有好幾個（O-Ren 的精簡版和 Enhanced 在 Chrome 裡名稱一模一樣），第二個起存成「名稱##2」
  const nth = name.match(/^(.*)##(\d+)$/);
  if (nth) {
    const same = voices.filter(v => v.name === nth[1]);
    if (same[nth[2] - 1]) return same[nth[2] - 1];
    name = nth[1];
  }
  const base = (n) => n.split(' (')[0];
  return voices.find(v => v.name === name) || voices.find(v => base(v.name) === base(name)) || null;
}

// 語速：放慢會讓系統語音聽起來跟 Mac 上的不一樣，所以電腦預設原速，想慢一點可以在設定裡選；iPhone 維持 0.85
const TTS_RATE_KEY = 'crystal_tts_rate';

function loadTtsRate() {
  if (IS_IOS) return 0.85;
  return Number(localStorage.getItem(TTS_RATE_KEY)) || 1;
}

// voiceName：設定頁試聽用，不給就用存好的選擇，空字串是自動挑
function speakText(text, lang = 'en-US', btnElement = null, voiceName = loadTtsVoices()[lang], rate = loadTtsRate()) {
  if (!text || !window.speechSynthesis) return;

  // 正在播或正在下載的音檔先停掉，下載到一半的那個回來後也不會再播
  playbackGen++;
  stopAudioPlayback();

  // Only cancel if something is actively playing. Calling cancel on an idle engine
  // sometimes causes the next speak() to be silently dropped in Chrome.
  const wasSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
  if (wasSpeaking) window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  lastTtsUtterance = utterance;

  // Store reference to prevent GC
  window.__ttsUtterances.push(utterance);
  if (window.__ttsUtterances.length > 20) window.__ttsUtterances.shift();
  utterance.lang = lang;
  utterance.rate = rate;
  utterance.pitch = 1;
  utterance.volume = 1;

  // iOS 的 getVoices() 會列出還沒下載的 Premium／Enhanced 與 Siri 語音，指定到它們就完全沒聲音、
  // 也不報錯。iOS 一律不指定語音、只給 lang，交給「設定 › 輔助使用 › 語音內容」裡的預設語音
  if (IS_IOS) {
    playUtterance(utterance, text, btnElement, wasSpeaking);
    return;
  }

  // Try to find the best matching premium voice
  let voices = window.speechSynthesis.getVoices();

  if (voices.length === 0) {
    console.warn("[TTS] Voices empty on first call, retrying asynchronously...");
  }

  const baseLang = lang.split('-')[0].toLowerCase();

  let availableVoices = voices.filter(v =>
    v.lang.toLowerCase() === lang.toLowerCase() ||
    v.lang.toLowerCase().startsWith(baseLang)
  );

  if (availableVoices.length > 0) {
    // Score voices by quality heuristic
    const getScore = (v) => {
      let score = 0;
      const name = v.name.toLowerCase();
      // Highest priority to known neural/high-quality engines
      if (name.includes('premium')) score += 10;
      if (name.includes('enhanced')) score += 9;
      if (name.includes('microsoft')) score += 8;
      if (name.includes('google')) score += 7;
      if (name.includes('siri')) score += 6;

      // Exact locale match gets a boost
      if (v.lang.toLowerCase() === lang.toLowerCase()) score += 3;
      // Mac 上 default 就是使用者在系統設定選的聲音，要贏過 Google 語音；其他系統只當加分
      if (v.default) score += /^Mac/.test(navigator.platform) ? 20 : 1;
      return score;
    };

    availableVoices.sort((a, b) => getScore(b) - getScore(a));
    utterance.voice = findVoiceByName(availableVoices, voiceName) || availableVoices[0];
    console.log("Selected TTS Voice:", utterance.voice.name);
  } else {
    console.warn("No TTS voice found for language:", lang);
  }

  playUtterance(utterance, text, btnElement, wasSpeaking);
}

const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS 會偽裝成 Mac

function playUtterance(utterance, text, btnElement, wasSpeaking) {
  let stopped = false;
  const stopAnimation = () => {
    if (stopped) return;
    stopped = true;
    if (btnElement) btnElement.classList.remove('speaking');
  };

  // 指定的語音播放失敗（裝置上其實沒有、或引擎不支援）就拿掉語音、只靠 lang 用系統預設再唸一次
  const retryWithDefaultVoice = (failed, reason) => {
    if (!failed.voice || lastTtsUtterance !== failed) return false; // 已經是系統預設，或已經換播別的了
    console.warn(`[TTS] 語音「${failed.voice.name}」播放失敗（${reason}），改用系統預設語音`);
    const retry = new SpeechSynthesisUtterance(text);
    retry.lang = failed.lang;
    retry.rate = failed.rate;
    retry.pitch = failed.pitch;
    retry.volume = failed.volume;
    lastTtsUtterance = retry;
    window.__ttsUtterances.push(retry);
    bind(retry);
    window.speechSynthesis.speak(retry);
    watchStart(retry);
    return true;
  };

  const bind = (u) => {
    u.onstart = () => { u.__started = true; };
    u.onend = stopAnimation;
    u.onerror = (e) => {
      // Chrome sometimes fires 'canceled' falsely during start or immediately after cancel
      if (e.error === 'canceled' || e.error === 'interrupted') { stopAnimation(); return; }
      console.error("[TTS] Playback Error:", e);
      if (!retryWithDefaultVoice(u, e.error)) stopAnimation();
    };
  };
  bind(utterance);

  // 送出去之後一直沒開始唸：Chrome 的語音引擎整個卡住時就是這樣，speaking 一直是 true、
  // onstart／onend／onerror 都不來，不只這個網站，所有網頁都唸不出來，只有完全關掉瀏覽器重開才會好。
  // 指定的語音（例如線上的 Google 語音連不上）先換系統預設再試一次，還是不動就告訴使用者
  const watchStart = (u) => {
    // 電腦版 Chrome 的發音佇列有時會卡在暫停狀態（speechSynthesis.paused 卻是 false），
    // 重開機也沒用；實測暫停一下再繼續就會接著唸，所以先自己解一次，不行才走下面的重試
    if (!IS_IOS) {
      setTimeout(() => {
        if (u.__started || lastTtsUtterance !== u) return;
        console.warn('[TTS] 還沒開始唸，暫停再繼續一次來解開佇列');
        window.speechSynthesis.pause();
        setTimeout(() => window.speechSynthesis.resume(), 300);
      }, TTS_UNSTICK_MS);
    }
    setTimeout(() => {
      if (u.__started || lastTtsUtterance !== u) return; // 已經開始唸，或已經換播別的了
      window.speechSynthesis.cancel();
      if (retryWithDefaultVoice(u, '逾時沒有開始')) return;
      if (lastTtsUtterance === u) lastTtsUtterance = null;
      stopAnimation();
      showToast(IS_IOS
        ? '系統發音沒有反應：請再點一次發音鈕，還是不行就把 App 從背景完全關掉再打開'
        : '系統發音沒有反應，可能是瀏覽器的語音引擎卡住了：請完全關閉瀏覽器（Mac 按 ⌘Q）再打開', 6000);
    }, TTS_START_TIMEOUT_MS);
  };

  // Animate button
  if (btnElement) {
    btnElement.classList.add('speaking');

    // iOS 若在非使用者手勢中呼叫 speak() 會被靜默擋掉，onend / onerror 都不會來，
    // 沒有這個看門狗按鈕會一直閃下去
    const watchdog = setInterval(() => {
      if (stopped) { clearInterval(watchdog); return; }
      if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
        clearInterval(watchdog);
        stopAnimation();
      }
    }, 1000);
  }

  // Play: use a delay if we had to cancel first, otherwise play immediately
  const delay = wasSpeaking ? 200 : 0;
  setTimeout(() => {
    // Safari/iOS 的引擎偶爾會卡在 paused，不 resume 的話 speak() 進去就沒下文
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    window.speechSynthesis.speak(utterance);
    console.log(`[TTS] Speaking: "${text}"`);
    watchStart(utterance);
  }, delay);
}

// 線上語音第一次要連網，給寬一點；正常情況幾百毫秒內就會開始
const TTS_START_TIMEOUT_MS = 3000;
const TTS_UNSTICK_MS = 1200;

// Preload voices (some browsers load them async)
if (window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

// ── UUID Generator ──
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ── Date Helpers ──
function getToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  return `${months[date.getMonth()]}${date.getDate()}日`;
}

function daysDiff(from, to) {
  return Math.floor((to - from) / (1000 * 60 * 60 * 24));
}

function addDays(timestamp, days) {
  return timestamp + days * 24 * 60 * 60 * 1000;
}

function getRelativeDay(timestamp) {
  const today = getToday();
  const diff = daysDiff(today, timestamp);
  if (diff < 0) return '已逾期';
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === 2) return '後天';
  return `${diff} 天後`;
}

// ── Background Particles ──
function initParticles() {
  const container = $('#bgParticles');
  const colors = [
    'rgba(99, 102, 241, 0.3)',
    'rgba(168, 85, 247, 0.25)',
    'rgba(236, 72, 153, 0.2)',
    'rgba(59, 130, 246, 0.25)',
  ];

  for (let i = 0; i < 15; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    const size = Math.random() * 4 + 2;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.background = colors[Math.floor(Math.random() * colors.length)];
    particle.style.animationDuration = `${Math.random() * 15 + 10}s`;
    particle.style.animationDelay = `${Math.random() * 10}s`;
    container.appendChild(particle);
  }
}

// ── Navigation ──
function initNavigation() {
  $$('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      switchView(view);
    });
  });

  // 點擊左上角 logo/標題區塊回到預設首頁（知識庫）
  $('.nav-brand').addEventListener('click', () => switchView('library'));

  // 點 logo 圖示＝主動從資料庫拉最新資料（H5 加到主畫面沒有重新整理鈕）
  $('.brand-icon').addEventListener('click', (e) => {
    e.stopPropagation(); // 不要冒泡上去觸發 .nav-brand 的切頁
    refreshFromCloud();
  });

  initReviewScope();
  initCheckinToday();
  $('#emptyAddBtn').addEventListener('click', () => switchView('add'));
  $('#backToDashboard').addEventListener('click', () => switchView('dashboard'));
}

function switchView(viewName) {
  if (!viewName) return;
  // Update nav
  // 喝水分頁是從習慣追蹤點進去的，導覽列維持亮在習慣追蹤
  const navView = (viewName === 'water' || viewName === 'gratitude') ? 'habit'
    : viewName === 'videoPlayer' ? 'video'
    : (viewName === 'storySeries' || viewName === 'storyReader') ? 'story' : viewName;
  // 離開影片播放頁：暫停、記下看到哪裡
  const wasVideoPlayer = isVideoPlayerActive();
  // 離開故事閱讀頁：停止朗讀，跟讀錄音列搬回複習頁（要在進複習頁重設它之前搬）
  if (isStoryReaderActive() && viewName !== 'storyReader') onLeaveStoryReader();
  if (viewName !== 'videoPlayer') detachVpShadowBar();
  $$('.nav-btn').forEach(btn => {
    if (btn.dataset.view) {
      btn.classList.toggle('active', btn.dataset.view === navView);
    }
  });

  // Update views
  $$('.view').forEach(v => v.classList.remove('active'));
  const targetView = $(`#${viewName}View`);
  if (targetView) {
    targetView.classList.add('active');
  }
  // 離開複習頁：錄到一半的跟讀丟掉、釋放麥克風
  if (viewName !== 'review' && typeof stopShadowRecording === 'function') stopShadowRecording(true);

  // Trigger view-specific updates
  if (viewName === 'dashboard') updateDashboard();
  // 從知識庫某個主項目分頁按新增，類別就帶那個分頁；停在「全部」時沿用上次用過的類別。
  // currentLangFilter 存的是顯示名稱，要反查回卡片實際的 lang 值，改過名的類別才對得上
  if (viewName === 'add' && currentLangFilter !== 'all') {
    setLangValue('inputLang', getLangKeyByLabel(currentLangFilter));
  }
  if (viewName === 'review') startReviewSession();
  if (viewName === 'library') renderLibrary();
  if (viewName === 'habit') renderHabitTracker({ anchorToday: true });
  if (viewName === 'water') renderWaterView();
  if (viewName === 'gratitude') renderGratitudeView();
  if (viewName === 'stay') renderStayView();
  if (wasVideoPlayer && viewName !== 'videoPlayer') onLeaveVideoPlayer(); // 先記下看到哪裡，清單才顯示得對
  if (viewName === 'video') renderVideoList();
  if (viewName === 'videoPlayer') onEnterVideoPlayer();
  if (viewName === 'story') renderStoryShelf();
  if (viewName === 'storySeries') renderStorySeries();
  if (viewName === 'storyReader') onEnterStoryReader();
  if (viewName === 'belief') {
    // 每次進分頁都回到預設的「待補非A」，開頁就直接看到還沒轉的那幾則
    setBeliefFilter('pending');
    const search = $('#beliefSearch');
    if (search) search.value = '';
    renderBeliefView();
  }
}

// ── Date Display ──
function updateDateDisplay() {
  const now = new Date();
  const weekdays = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
  const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  $('#dateDisplay').textContent = `${now.getFullYear()}年 ${months[now.getMonth()]}${now.getDate()}日 ${weekdays[now.getDay()]}`;
}

// ── Dashboard ──
function updateDashboard() {
  const scopeCards = getReviewScopeCards();
  const today = getToday();
  const dueCards = scopeCards.filter(c => c.nextReview <= today);
  const masteredCards = scopeCards.filter(c => c.level >= 5);

  // 統計跟著複習範圍走，數字才對得上按「複習」後實際會出現的卡
  $('#statTotal').textContent = scopeCards.length;
  $('#statDue').textContent = dueCards.length;
  $('#statMastered').textContent = masteredCards.length;

  // Streak
  const streak = loadStreak();
  $('#statStreak').textContent = streak.count;

  renderReviewScope();
  renderCheckinToday();
  renderTodayScene();
  loadBreakStats();
}

// ── 休息紀錄（儀表板） ──
// TG 提醒 → break.html 真的做完才記成 done。資料在後端「休息紀錄」工作表，不進 localStorage：
// 一天十幾筆，存本機或塞進隱藏卡片都會越長越肥，需要時再跟後端要最近 7 天就好
const BREAK_WORK_WINDOWS = [[9, 12], [13, 18]]; // 與後端 BREAK_WORK_HOURS 對應的上班時段
const BREAK_FETCH_INTERVAL_MS = 60 * 1000;
let breakStatsFetchedAt = 0;
let breakStatsCache = null;

async function loadBreakStats() {
  if (!getNotionProxyUrl()) return;
  // 儀表板常被重繪，一分鐘內不重抓
  if (breakStatsCache && Date.now() - breakStatsFetchedAt < BREAK_FETCH_INTERVAL_MS) {
    renderBreakStats(breakStatsCache);
    return;
  }
  breakStatsFetchedAt = Date.now();
  try {
    const res = await fetch(proxyGetUrl({ action: 'getBreaks', days: 7 }));
    const json = await res.json();
    throwIfUnauthorized(json);
    if (!json.success || !Array.isArray(json.breaks)) return; // 後端還沒更新到有休息功能的版本
    breakStatsCache = json.breaks;
    renderBreakStats(breakStatsCache);
  } catch (e) {
    console.warn('休息紀錄讀取失敗:', e);
  }
}

function breakDayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// 今天上班時段內，兩次「起身完成」之間（或時段開頭／結尾）最長隔了幾分鐘
function longestSittingMinutes(todayBreaks, now) {
  const moveDone = todayBreaks
    .filter(b => b.type === 'move' && b.status === 'done' && b.doneAt)
    .map(b => b.doneAt)
    .sort((a, b) => a - b);
  const base = new Date(now);
  let longest = 0;
  BREAK_WORK_WINDOWS.forEach(([startH, endH]) => {
    const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), startH).getTime();
    const end = Math.min(new Date(base.getFullYear(), base.getMonth(), base.getDate(), endH).getTime(), now);
    if (end <= start) return;
    let prev = start;
    moveDone.filter(t => t > start && t < end).forEach(t => {
      longest = Math.max(longest, t - prev);
      prev = t;
    });
    longest = Math.max(longest, end - prev);
  });
  return Math.round(longest / 60000);
}

function formatMinutes(min) {
  if (min < 60) return `${min} 分`;
  return `${Math.floor(min / 60)} 時 ${String(min % 60).padStart(2, '0')} 分`;
}

function renderBreakStats(breaks) {
  const section = $('#breakSection');
  if (!section) return;
  if (!breaks.length) { section.style.display = 'none'; return; }
  section.style.display = '';

  const now = Date.now();
  const todayKey = breakDayKey(now);
  const sorted = [...breaks].sort((a, b) => a.remindedAt - b.remindedAt);
  const latestId = sorted.length ? sorted[sorted.length - 1].id : null;
  const today = sorted.filter(b => breakDayKey(b.remindedAt) === todayKey);

  // ── 今日摘要 ──
  const summary = $('#breakSummary');
  if (!today.length) {
    summary.innerHTML = '<p class="break-empty">今天還沒有休息提醒</p>';
  } else {
    const count = (type) => {
      const list = today.filter(b => b.type === type);
      return `${list.filter(b => b.status === 'done').length}/${list.length}`;
    };
    const sitting = longestSittingMinutes(today, now);
    summary.innerHTML = `
      <div class="break-summary-item"><span class="break-summary-num">${count('eye')}</span><span class="break-summary-label">👀 護眼完成</span></div>
      <div class="break-summary-item"><span class="break-summary-num">${count('move')}</span><span class="break-summary-label">🚶 起身完成</span></div>
      <div class="break-summary-item${sitting > 60 ? ' is-warn' : ''}"><span class="break-summary-num">${formatMinutes(sitting)}</span><span class="break-summary-label">最長連續久坐</span></div>`;
  }

  // ── 今日每一次提醒 ──
  // 最新那筆還沒結案時算「等你」；其餘沒做完的，打開過算中途放棄、沒打開算錯過
  const timeline = $('#breakTimeline');
  timeline.innerHTML = '';
  today.forEach(b => {
    let state = b.status;
    if (['pending', 'snoozed', 'started'].includes(b.status)) {
      state = b.id === latestId ? 'waiting' : (b.status === 'started' ? 'abandoned' : 'missed');
    }
    const mark = { done: '✓', missed: '✕', abandoned: '…', waiting: '⏳' }[state] || '';
    const d = new Date(b.remindedAt);
    const chip = document.createElement('span');
    chip.className = `break-chip is-${state}`;
    const extra = state === 'done' && b.type === 'move' && b.method === 'steps' ? ` ${b.steps}步`
      : b.snoozeCount ? ` 延${b.snoozeCount}` : '';
    chip.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${b.type === 'eye' ? '👀' : '🚶'} ${mark}${extra}`;
    chip.title = { done: '完成', missed: '錯過', abandoned: '打開了但沒做完', waiting: '還沒做' }[state] || '';
    timeline.appendChild(chip);
  });

  // ── 最近 7 天完成率 ──
  const week = $('#breakWeek');
  week.innerHTML = '';
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    const key = breakDayKey(d.getTime());
    const list = sorted.filter(b => breakDayKey(b.remindedAt) === key);
    const done = list.filter(b => b.status === 'done').length;
    const pct = list.length ? Math.round(done / list.length * 100) : 0;
    const col = document.createElement('div');
    col.className = 'break-week-day';
    col.title = list.length ? `${done}/${list.length} 完成` : '沒有提醒';
    col.innerHTML = `
      <span>${list.length ? pct + '%' : '–'}</span>
      <div class="break-week-bar"><div class="break-week-fill" style="height:${pct}%"></div></div>
      <span>${i === 0 ? '今天' : weekdays[d.getDay()]}</span>`;
    week.appendChild(col);
  }
}

// ── 今日打卡列表（儀表板） ──
// 點開過的卡在這次開啟 App 期間保持展開
const _expandedCheckinCards = new Set();

function getCheckinTodayCards() {
  const key = todayKey();
  return getCardsByLang()
    .filter(c => isCardChecked(c.id, key))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

function renderCheckinToday() {
  const list = $('#checkinTodayList');
  if (!list) return;
  const checked = getCheckinTodayCards();
  $('#checkinTodayCount').textContent = checked.length ? `（${checked.length}）` : '';
  $('#checkinPracticeBtn').style.display = checked.length ? '' : 'none';

  if (checked.length === 0) {
    list.innerHTML = `<div class="empty-state small"><p>今天還沒有打卡，在知識庫卡片勾「今日打卡」就會出現在這裡</p></div>`;
    return;
  }

  list.innerHTML = checked.map(card => {
    const open = _expandedCheckinCards.has(card.id);
    return `
      <div class="checkin-today-item${open ? ' is-open' : ''}" data-id="${card.id}" role="button" tabindex="0" aria-expanded="${open}">
        <div class="checkin-today-row">
          <button type="button" class="library-speak-btn checkin-today-speak" title="播放發音" data-id="${card.id}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
          </button>
          <span class="checkin-today-word">${escapeHtml(card.word)}</span>
          <span class="checkin-today-meaning">${escapeHtml(card.meaning || '')}</span>
        </div>
        ${open ? `<div class="checkin-today-detail">
          ${card.pronunciation ? `<div class="checkin-today-pron">${escapeHtml(card.pronunciation)}</div>` : ''}
          ${card.example ? `<div class="checkin-today-example">${escapeHtml(card.example)}</div>` : ''}
        </div>` : ''}
      </div>`;
  }).join('');
}

function initCheckinToday() {
  const list = $('#checkinTodayList');
  if (!list) return;

  const toggle = (item) => {
    const id = item.dataset.id;
    if (_expandedCheckinCards.has(id)) _expandedCheckinCards.delete(id);
    else _expandedCheckinCards.add(id);
    renderCheckinToday();
  };

  list.addEventListener('click', (e) => {
    const speak = e.target.closest('.checkin-today-speak');
    if (speak) {
      const card = cards.find(c => c.id === speak.dataset.id);
      if (card) playOrSpeak(card, card.word, card.lang || 'en-US', speak);
      return;
    }
    const item = e.target.closest('.checkin-today-item');
    if (item) toggle(item);
  });
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const item = e.target.closest('.checkin-today-item');
    if (!item || e.target.closest('button')) return;
    e.preventDefault();
    toggle(item);
  });

  $('#checkinPracticeBtn').addEventListener('click', () => {
    practiceNextSession = true;
    switchView('review');
  });
}

// ── 複習紀錄 ──
// ratingHistory 存符號字串而不是數字：Sheets 會把「0223」這種字串當數字吃掉開頭的 0
const RATING_MARKS = ['✗', '△', '○', '◎']; // 忘記、困難、記得、簡單
const RATING_HISTORY_LEN = 5;
// 忘記這麼多次以上算頑固卡，通常是例句不好記或一張卡塞太多，要重寫或拆開。
// 練回已熟練（level 5 以上，跟儀表板「已熟練」同標準）就不再算，頑固卡才會越清越少
const LEECH_MIN_LAPSES = 4;

// 雲端讀回來的空格子是 ''，一律轉成數字再用
function getCardLapses(card) {
  return Number(card.lapses) || 0;
}

function isLeechCard(card) {
  return getCardLapses(card) >= LEECH_MIN_LAPSES && card.level < 5;
}

function getPastRelativeDay(timestamp) {
  const d = new Date(timestamp);
  const diff = daysDiff(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), getToday());
  if (diff <= 0) return '今天';
  if (diff === 1) return '昨天';
  return `${diff} 天前`;
}

// 例：「忘了 4 次 · ✗△○○◎ · 3 天前」。這個功能上線前複習過的卡沒有紀錄，下次評分後才會出現
function getReviewRecordText(card) {
  const last = Number(card.lastReviewed) || 0;
  if (!last) return '';
  const lapses = getCardLapses(card);
  return [
    lapses ? `忘了 ${lapses} 次` : '沒忘過',
    String(card.ratingHistory || ''),
    getPastRelativeDay(last),
  ].filter(Boolean).join(' · ');
}

// ── 複習範圍（儀表板勾選標籤） ──
// 勾選的標籤只存在這台裝置，依主項目分開記；一個都沒勾＝全部卡片
const REVIEW_TAGS_KEY = 'crystal_review_tags';
let reviewTagsByLang = loadReviewTags();
// 展開過的「13-01」這類組，這次開啟 App 期間都保持展開
const _expandedReviewGroups = new Set();

function loadReviewTags() {
  try {
    return JSON.parse(localStorage.getItem(REVIEW_TAGS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveReviewTags() {
  try {
    localStorage.setItem(REVIEW_TAGS_KEY, JSON.stringify(reviewTagsByLang));
  } catch {}
}

function getCardTags(card) {
  return (card.category || '').split(',').map(t => t.trim()).filter(Boolean);
}

// 頑固卡不是真的寫在 category 裡，只在複習範圍當成一個可勾的標籤。
// 勾選存成這個 key，不會跟使用者自己取名「頑固卡」的標籤撞在一起
const LEECH_SCOPE_KEY = '__leech__';

function getScopeTags(card) {
  const tags = getCardTags(card);
  return isLeechCard(card) ? [...tags, LEECH_SCOPE_KEY] : tags;
}

// 勾選裡只算這個主項目現在還有的標籤：標籤被改名或刪光時，
// 不能因為舊勾選對不到任何卡，就讓複習變成 0 張。也不主動清掉舊勾選——
// 同步還沒完成時卡片是空的，這時清掉就把使用者的設定洗掉了
function getEffectiveReviewTags(activeCards) {
  const saved = reviewTagsByLang[currentLangFilter] || [];
  if (saved.length === 0) return new Set();
  const existing = new Set(activeCards.flatMap(getScopeTags));
  return new Set(saved.filter(t => existing.has(t)));
}

// 複習與儀表板統計用的卡片：目前主項目裡，有任一個勾選標籤的卡
function getReviewScopeCards() {
  const activeCards = getCardsByLang();
  const selected = getEffectiveReviewTags(activeCards);
  if (selected.size === 0) return activeCards;
  return activeCards.filter(c => getScopeTags(c).some(t => selected.has(t)));
}

function setReviewTags(tags) {
  if (tags.length === 0) delete reviewTagsByLang[currentLangFilter];
  else reviewTagsByLang[currentLangFilter] = [...new Set(tags)].sort();
  saveReviewTags();
  updateDashboard();
}

function renderReviewScope() {
  const box = $('#reviewScopeTags');
  if (!box) return;
  const activeCards = getCardsByLang();
  const selected = getEffectiveReviewTags(activeCards);
  const today = getToday();

  // 每個標籤底下的卡（組的數字要用卡片去重，一張卡可能同時有同組的兩個標籤）
  const cardsByTag = new Map();
  activeCards.forEach(c => getCardTags(c).forEach(t => {
    if (!cardsByTag.has(t)) cardsByTag.set(t, new Set());
    cardsByTag.get(t).add(c);
  }));
  const tags = [...cardsByTag.keys()].sort();

  $('#reviewScopeClear').style.display = selected.size ? '' : 'none';
  $('#reviewScopeSummary').textContent = tags.length === 0 && !activeCards.some(isLeechCard)
    ? ''
    : selected.size
      ? `已勾選 ${selected.size} 個標籤，「複習」只會出現有這些標籤的卡片。數字為 待複習／總數。`
      : '沒有勾選＝複習全部卡片。數字為 待複習／總數。';

  const leechCards = activeCards.filter(isLeechCard);

  if (tags.length === 0 && leechCards.length === 0) {
    box.innerHTML = `<div class="empty-state small"><p>這裡的卡片還沒有分類標籤</p></div>`;
    return;
  }

  const countHtml = cardSet => {
    const list = [...cardSet];
    const due = list.filter(c => c.nextReview <= today).length;
    return `<span class="scope-chip-count">${due}<small>／${list.length}</small></span>`;
  };
  const chipHtml = (tag, child) => `
    <label class="scope-chip${selected.has(tag) ? ' is-checked' : ''}${child ? ' is-child' : ''}">
      <input type="checkbox" data-tag="${escapeHtml(tag)}"${selected.has(tag) ? ' checked' : ''}>
      <span class="scope-chip-name">${escapeHtml(tag)}</span>${countHtml(cardsByTag.get(tag))}
    </label>`;

  // 對話編號這類「13-01、13-02…」一章就十幾個，跟知識庫的分類下拉一樣依前綴收成一組
  const groups = new Map();
  tags.forEach(t => {
    const m = t.match(CATEGORY_GROUP_RE);
    if (m) groups.set(m[1], [...(groups.get(m[1]) || []), t]);
  });

  const leechOn = selected.has(LEECH_SCOPE_KEY);
  const leechHtml = leechCards.length === 0 ? '' : `
    <label class="scope-chip scope-chip-leech${leechOn ? ' is-checked' : ''}" title="忘記 ${LEECH_MIN_LAPSES} 次以上的卡">
      <input type="checkbox" data-tag="${LEECH_SCOPE_KEY}"${leechOn ? ' checked' : ''}>
      <span class="scope-chip-name">頑固卡</span>${countHtml(new Set(leechCards))}
    </label>`;

  const rendered = new Set();
  box.innerHTML = leechHtml + tags.map(tag => {
    const m = tag.match(CATEGORY_GROUP_RE);
    const members = m && groups.get(m[1]);
    if (!members || members.length < 2) return chipHtml(tag, false);
    if (rendered.has(m[1])) return '';
    rendered.add(m[1]);
    const on = members.filter(t => selected.has(t)).length;
    const open = _expandedReviewGroups.has(m[1]);
    const groupCards = new Set(members.flatMap(t => [...cardsByTag.get(t)]));
    return `
      <div class="scope-group${on ? ' is-checked' : ''}">
        <label class="scope-chip scope-group-chip${on ? ' is-checked' : ''}">
          <input type="checkbox" data-group="${escapeHtml(m[1])}"${on === members.length ? ' checked' : ''}${on && on < members.length ? ' data-indeterminate="1"' : ''}>
          <span class="scope-chip-name">${escapeHtml(m[1])}-*</span>${countHtml(groupCards)}
        </label>
        <button type="button" class="scope-group-toggle" data-toggle="${escapeHtml(m[1])}" aria-expanded="${open}" aria-label="${open ? '收合' : '展開'} ${escapeHtml(m[1])} 組">${open ? '▾' : '▸'}</button>
      </div>`
      + (open ? `<div class="scope-group-members">${members.map(t => chipHtml(t, true)).join('')}</div>` : '');
  }).join('');
  box.querySelectorAll('[data-indeterminate]').forEach(el => { el.indeterminate = true; });
}

function initReviewScope() {
  const box = $('#reviewScopeTags');
  if (!box) return;

  box.addEventListener('change', (e) => {
    const input = e.target.closest('input[type="checkbox"]');
    if (!input) return;
    const current = [...getEffectiveReviewTags(getCardsByLang())];
    if (input.dataset.tag !== undefined) {
      const tag = input.dataset.tag;
      setReviewTags(input.checked ? [...current, tag] : current.filter(t => t !== tag));
    } else if (input.dataset.group !== undefined) {
      // 勾組名＝整組全選，取消＝整組全不選
      const prefix = input.dataset.group;
      const members = [...new Set(getCardsByLang().flatMap(getCardTags))]
        .filter(t => (t.match(CATEGORY_GROUP_RE) || [])[1] === prefix);
      const rest = current.filter(t => !members.includes(t));
      setReviewTags(input.checked ? [...rest, ...members] : rest);
    }
  });

  box.addEventListener('click', (e) => {
    const btn = e.target.closest('.scope-group-toggle');
    if (!btn) return;
    const prefix = btn.dataset.toggle;
    if (_expandedReviewGroups.has(prefix)) _expandedReviewGroups.delete(prefix);
    else _expandedReviewGroups.add(prefix);
    renderReviewScope();
  });

  $('#reviewScopeClear').addEventListener('click', () => setReviewTags([]));
}

// ── Habit Tracker ──
function habitDateKey(timestamp) {
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// 欄位範圍：從最早紀錄月份（最多回溯 HABIT_MAX_MONTHS_BACK 個月）到本月月底。
// 每次渲染都以「今天」重新計算月底，因此每個月 1 日一到，新的一個月欄位就會自動出現，不需要額外排程。
function buildTrackerColumns(earliestTs) {
  const today = getToday();
  const todayD = new Date(today);
  const earliestD = new Date(Math.min(earliestTs, today));
  const startCandidate = new Date(earliestD.getFullYear(), earliestD.getMonth(), 1).getTime();
  const capStartMonth = new Date(todayD.getFullYear(), todayD.getMonth() - HABIT_MAX_MONTHS_BACK, 1).getTime();
  const startMonth = Math.max(startCandidate, capStartMonth);
  const endMonth = new Date(todayD.getFullYear(), todayD.getMonth() + 1, 0).getTime();

  const cols = [];
  let cur = startMonth;
  while (cur <= endMonth) {
    cols.push(cur);
    cur = addDays(cur, 1);
  }
  return cols;
}

function getHabitDateColumns() {
  let earliest = getToday();
  habits.forEach(h => {
    const c = new Date(h.createdAt);
    const t = new Date(c.getFullYear(), c.getMonth(), c.getDate()).getTime();
    if (t < earliest) earliest = t;
  });
  Object.keys(waterLog).forEach(key => {
    const t = waterDateTs(key);
    if (t && t < earliest) earliest = t;
  });
  return buildTrackerColumns(earliest);
}

function isHabitChecked(habitId, dateKey) {
  return !!(habitChecks[habitId] && habitChecks[habitId][dateKey]);
}

function isCardChecked(cardId, dateKey) {
  return !!(cardChecks[cardId] && cardChecks[cardId][dateKey]);
}

// 累計打卡次數：從新增到現在打過的總天數（取消打卡會把該日 key 刪掉，所以直接數 key 就是總次數）
function cardCheckTotal(cardId) {
  return cardChecks[cardId] ? Object.keys(cardChecks[cardId]).length : 0;
}

// 本月最高連續打卡天數：只看當月 1 日到月底，下個月重新計算會自動歸 0。
// isCheckedFn(dateKey) 回傳該日是否打卡，供習慣與卡片共用。
function currentMonthMaxStreak(isCheckedFn) {
  const today = new Date(getToday());
  const y = today.getFullYear();
  const m = today.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let maxStreak = 0;
  let cur = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const key = habitDateKey(new Date(y, m, day).getTime());
    if (isCheckedFn(key)) {
      cur++;
      if (cur > maxStreak) maxStreak = cur;
    } else {
      cur = 0;
    }
  }
  return maxStreak;
}

function getCurrentMonthMaxStreak(habitId) {
  return currentMonthMaxStreak(key => isHabitChecked(habitId, key));
}

function addHabit(name) {
  name = (name || '').trim();
  if (!name) return;
  habits.push({
    id: 'habit_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    name,
    createdAt: Date.now(),
  });
  saveHabitsToLocal();
  markHabitsUpdated();
  renderHabitTracker();
}

function deleteHabit(id) {
  const h = habits.find(x => x.id === id);
  if (!h) return;
  if (!confirm(`確定要刪除習慣「${h.name}」嗎？此操作無法復原。`)) return;
  habits = habits.filter(x => x.id !== id);
  delete habitChecks[id];
  saveHabitsToLocal();
  saveHabitChecksToLocal();
  markHabitsUpdated();
  renderHabitTracker();
}

function renameHabit(id, newName) {
  const habit = habits.find(h => h.id === id);
  if (!habit) return;
  const name = (newName || '').trim();
  if (!name || name === habit.name) { renderHabitTracker(); return; }
  habit.name = name;
  saveHabitsToLocal();
  markHabitsUpdated();
  renderHabitTracker();
}

// 就地編輯習慣名稱：將名稱文字換成輸入框，Enter/失焦儲存，Esc 取消
function startHabitRename(id, spanEl) {
  const habit = habits.find(h => h.id === id);
  if (!habit || !spanEl) return;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'habit-name-edit-input';
  input.value = habit.name;
  spanEl.replaceWith(input);
  input.focus();
  input.select();
  let done = false;
  const commit = (save) => {
    if (done) return;
    done = true;
    if (save) renameHabit(id, input.value);
    else renderHabitTracker();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(true); }
    else if (e.key === 'Escape') { e.preventDefault(); commit(false); }
  });
  input.addEventListener('blur', () => commit(true));
}

// 名稱被截斷時點一下展開完整名稱、再點收合；習慣追蹤表與單卡打卡紀錄共用
document.addEventListener('click', (e) => {
  const el = e.target.closest('.habit-name-text');
  if (!el || el.classList.contains('habit-tag-link')) return; // 標籤列的名稱是連結，點了開音源
  // 不先量「有沒有被截斷」：只差不到 1px 時 scrollWidth 會四捨五入成跟 clientWidth 一樣，
  // 畫面上明明是「Engli…」卻判成沒截斷而點不開；而且展開一列會讓整欄變窄、別列才開始被截。
  // 沒被截斷的名稱切換 is-expanded 畫面不會有任何變化，直接切就好
  const expanded = el.classList.toggle('is-expanded');
  const id = el.dataset.habitId;
  if (id) {
    if (expanded) expandedHabitNames.add(id);
    else expandedHabitNames.delete(id);
  }
  // 欄寬可能跟著變，整張表的 tooltip 重新判斷
  applyEllipsisTitles(el.closest('tbody') || el.parentElement);
});

function toggleHabitCheck(habitId, dateKey) {
  if (!habitChecks[habitId]) habitChecks[habitId] = {};
  if (habitChecks[habitId][dateKey]) delete habitChecks[habitId][dateKey];
  else habitChecks[habitId][dateKey] = true;
  saveHabitChecksToLocal();
  markHabitsUpdated();
  renderHabitTracker();
}

// ── 知識庫卡片打卡 ──
function todayKey() {
  return habitDateKey(getToday());
}

// 該類別(lang 顯示名稱)今日是否還有其他卡片被打卡
function isLangCheckedTodayByOther(langLabel, exceptCardId, key) {
  return cards.some(c =>
    c.id !== exceptCardId &&
    !isMetaCard(c) &&
    getLangLabel(c.lang) === langLabel &&
    isCardChecked(c.id, key)
  );
}

// 依卡片 lang 連動習慣追蹤：打卡→建立/補打習慣今日；智慧取消→無其他同類別卡片時取消習慣今日
function syncLangHabitFromCard(card, isNowChecked, key) {
  const langLabel = getLangLabel(card.lang);
  if (!langLabel) return;
  let habit = habits.find(h => h.name === langLabel);

  if (isNowChecked) {
    if (!habit) {
      habit = {
        id: 'habit_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        name: langLabel,
        createdAt: Date.now(),
      };
      habits.push(habit);
      saveHabitsToLocal();
    }
    if (!habitChecks[habit.id]) habitChecks[habit.id] = {};
    habitChecks[habit.id][key] = true;
    saveHabitChecksToLocal();
  } else {
    // 智慧取消：該類別今日已無任何其他卡片打卡才取消習慣今日打卡
    if (habit && habitChecks[habit.id] && habitChecks[habit.id][key] &&
        !isLangCheckedTodayByOther(langLabel, card.id, key)) {
      delete habitChecks[habit.id][key];
      saveHabitChecksToLocal();
    }
  }
}

// ── 標籤連動習慣 ──
// 卡片勾「加入習慣追蹤」→ 它的每個標籤各成一列習慣，同標籤多張卡共用一列。
// 連結存在習慣物件上（tag、cardIds），跟著 __crystal_habits__ 同步；
// 不另開卡片欄位，因為後端 Sheets 欄位寫死 A~L
function tagHabitId(tag) {
  return 'habit_tag_' + encodeURIComponent(tag);
}

function isCardHabitLinked(cardId) {
  return habits.some(h => h.tag && Array.isArray(h.cardIds) && h.cardIds.includes(cardId));
}

// 標籤列沒有任何卡片了：自動建立的整列拿掉，但打卡紀錄留著（id 固定，之後再勾回來歷史還在）；
// 原本就是使用者手動建的同名習慣，只解除連結、列保留
function unlinkTagHabit(h) {
  if (h.id === tagHabitId(h.tag)) {
    habits = habits.filter(x => x !== h);
  } else {
    delete h.tag;
    delete h.cardIds;
  }
}

// 依卡片目前的標籤重掛連結（標籤改過也會跟著搬）。on=false 就把這張卡從所有標籤列拿掉
function setCardHabitLink(card, on) {
  const tags = on ? getCardTags(card) : [];
  habits.slice().forEach(h => {
    if (!h.tag || !Array.isArray(h.cardIds) || !h.cardIds.includes(card.id)) return;
    if (tags.includes(h.tag)) return;
    h.cardIds = h.cardIds.filter(id => id !== card.id);
    if (!h.cardIds.length) unlinkTagHabit(h);
  });
  const key = todayKey();
  tags.forEach(tag => {
    let h = habits.find(x => x.tag === tag) || habits.find(x => !x.tag && x.name === tag);
    if (!h) {
      h = { id: tagHabitId(tag), name: tag, createdAt: Date.now() };
      habits.push(h);
    }
    h.tag = tag;
    if (!Array.isArray(h.cardIds)) h.cardIds = [];
    if (!h.cardIds.includes(card.id)) h.cardIds.push(card.id);
    // 今天已經打過卡的卡片，加進來時習慣今天也直接打勾
    if (isCardChecked(card.id, key)) {
      if (!habitChecks[h.id]) habitChecks[h.id] = {};
      habitChecks[h.id][key] = true;
    }
  });
  saveHabitsToLocal();
  saveHabitChecksToLocal();
  markHabitsUpdated();
  if ($('#habitView')?.classList.contains('active')) renderHabitTracker();
}

// 卡片今日打卡 → 它所屬的標籤列今天打勾；取消時同一列沒有其他卡片今天打過才取消
function syncTagHabitsFromCard(card, isNowChecked, key) {
  let changed = false;
  habits.forEach(h => {
    if (!h.tag || !Array.isArray(h.cardIds) || !h.cardIds.includes(card.id)) return;
    if (isNowChecked) {
      if (!habitChecks[h.id]) habitChecks[h.id] = {};
      habitChecks[h.id][key] = true;
      changed = true;
    } else if (habitChecks[h.id] && habitChecks[h.id][key] &&
               !h.cardIds.some(id => id !== card.id && isCardChecked(id, key))) {
      delete habitChecks[h.id][key];
      changed = true;
    }
  });
  if (changed) saveHabitChecksToLocal();
}

function openCardAudioInTab(card) {
  const url = withNewTab(resolveCardAudioUrl(card), false);
  window.open(withAudioStart(url, getAudioStartSeconds(url) || 0), '_blank');
}

function closeTagHabitMenu() {
  document.querySelector('.tag-habit-menu')?.remove();
}

// 點標籤列名稱：只有一張卡有音源就直接開；多張就跳清單選
function openTagHabitAudio(habitId, anchorEl) {
  closeTagHabitMenu();
  const h = habits.find(x => x.id === habitId);
  if (!h || !h.tag) return;
  const linked = (h.cardIds || [])
    .map(id => cards.find(c => c.id === id))
    .filter(c => c && resolveCardAudioUrl(c));
  if (!linked.length) {
    showToast(`「${h.tag}」的卡片都沒有音源`);
    return;
  }
  if (linked.length === 1) {
    openCardAudioInTab(linked[0]);
    return;
  }
  const menu = document.createElement('div');
  menu.className = 'tag-habit-menu';
  menu.setAttribute('role', 'menu');
  menu.innerHTML = linked.map(c =>
    `<button type="button" role="menuitem" data-id="${escapeHtml(c.id)}">${escapeHtml(c.word)}<small>${getAudioSourceLabel(resolveCardAudioUrl(c))}</small></button>`
  ).join('');
  document.body.appendChild(menu);
  const r = anchorEl.getBoundingClientRect();
  const top = Math.min(r.bottom + 4, window.innerHeight - menu.offsetHeight - 8);
  menu.style.top = `${Math.max(8, top)}px`;
  menu.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8))}px`;
  menu.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-id]');
    if (!btn) return;
    const card = cards.find(c => c.id === btn.dataset.id);
    closeTagHabitMenu();
    if (card) openCardAudioInTab(card);
  });
  // 下一輪才掛，避免這次的點擊馬上把選單關掉
  setTimeout(() => {
    const onOutside = (e) => {
      if (e.target.closest('.tag-habit-menu')) return;
      closeTagHabitMenu();
      document.removeEventListener('click', onOutside, true);
      window.removeEventListener('scroll', onScroll, true);
    };
    const onScroll = (e) => {
      if (e.target instanceof Element && e.target.closest('.tag-habit-menu')) return;
      onOutside({ target: document.body });
    };
    document.addEventListener('click', onOutside, true);
    window.addEventListener('scroll', onScroll, true);
  });
}

function toggleCardCheck(cardId) {
  const card = cards.find(c => c.id === cardId);
  if (!card) return;
  const key = todayKey();
  if (!cardChecks[cardId]) cardChecks[cardId] = {};
  const isNowChecked = !cardChecks[cardId][key];
  if (isNowChecked) cardChecks[cardId][key] = true;
  else delete cardChecks[cardId][key];
  saveCardChecksToLocal();

  syncLangHabitFromCard(card, isNowChecked, key);
  syncTagHabitsFromCard(card, isNowChecked, key);

  // 只更新該張卡的累計數字，避免整個知識庫重繪把捲軸位置與展開狀態洗掉
  document.querySelectorAll(`.checkin-total-badge[data-id="${cardId}"]`).forEach(el => {
    el.textContent = cardCheckTotal(cardId);
  });

  markHabitsUpdated();
  if ($('#habitView')?.classList.contains('active')) renderHabitTracker();
}

// 回傳是否真的捲成功。頁面還隱藏著（.view 沒有 active）時整張表量不到位置，
// offsetLeft 全是 0、scrollLeft 也吃不進去，這種情況要回報失敗讓呼叫端之後再試一次
function scrollHabitTrackerToToday() {
  const container = $('#habitTrackerScroll');
  const table = $('#habitTrackerTable');
  if (!container || !table) return false;
  if (!container.clientWidth) return false;
  const todayCell = table.querySelector('.habit-day-col.is-today');
  const nameCol = table.querySelector('.habit-name-col');
  if (!todayCell) {
    container.scrollLeft = container.scrollWidth;
    return true;
  }
  const nameWidth = nameCol ? nameCol.offsetWidth : 0;
  container.scrollLeft = Math.max(0, todayCell.offsetLeft - nameWidth);
  return true;
}

// 渲染打卡表的月份列與日期列（習慣追蹤與卡片打卡紀錄共用）
// clickableDays：只有習慣追蹤頁的日期可以點開集合A／非A 日記，卡片打卡紀錄那張是唯讀的
function renderTrackerHead(monthRow, dayRow, cols, today, nameLabel, clickableDays = false) {
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

  // Month header row (colspan per month group)
  let monthHtml = '<th class="habit-name-col"></th>';
  let i = 0;
  while (i < cols.length) {
    const d = new Date(cols[i]);
    const y = d.getFullYear();
    const m = d.getMonth();
    let span = 0;
    while (i + span < cols.length) {
      const dd = new Date(cols[i + span]);
      if (dd.getFullYear() !== y || dd.getMonth() !== m) break;
      span++;
    }
    monthHtml += `<th class="habit-month-col" colspan="${span}">${y}年${m + 1}月</th>`;
    i += span;
  }
  monthHtml += '<th class="habit-streak-col"></th>';
  monthRow.innerHTML = monthHtml;

  // Day number header row
  let dayHtml = `<th class="habit-name-col">${escapeHtml(nameLabel)}</th>`;
  cols.forEach(ts => {
    const d = new Date(ts);
    const isToday = ts === today;
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const key = habitDateKey(ts);
    const cls = ['habit-day-col'];
    if (isToday) cls.push('is-today');
    if (isWeekend) cls.push('is-weekend');
    // 台灣國定假日（holidays.js）。沒內建的年份會先下載，好了再重畫一次
    const holiday = window.Holidays?.get(key, () => renderHabitTracker());
    if (holiday) cls.push('is-holiday');
    const dayName = weekdays[d.getDay()] + (holiday ? `・${escapeHtml(holiday.name)}` : '');

    let attrs = `title="${dayName}"`;
    if (clickableDays) {
      cls.push('is-clickable');
      // 已解鎖才標記圓點：鎖著的時候 beliefs 是空的，畫出來會誤導成「這天沒寫過」
      const hasBelief = !beliefLocked && dateHasBelief(key);
      if (hasBelief) cls.push('has-belief');
      attrs = `title="${d.getMonth() + 1}/${d.getDate()}（${dayName}）· 點擊記錄集合A"`
        + ` data-date="${key}" role="button" tabindex="0"`;
    }
    dayHtml += `<th class="${cls.join(' ')}" ${attrs}>${d.getDate()}${holiday ? `<small>${escapeHtml(holiday.short)}</small>` : ''}</th>`;
  });
  dayHtml += '<th class="habit-streak-col">最高連續</th>';
  dayRow.innerHTML = dayHtml;
}

// 卡片打卡紀錄 Modal（唯讀，格式同習慣追蹤）
function openCardRecordModal(cardId) {
  const card = cards.find(c => c.id === cardId);
  if (!card) return;
  const modal = $('#cardRecordModal');
  const titleEl = $('#cardRecordTitle');
  const monthRow = $('#cardRecordMonthRow');
  const dayRow = $('#cardRecordDayRow');
  const body = $('#cardRecordBody');
  const scroll = $('#cardRecordScroll');
  if (!modal || !monthRow || !dayRow || !body) return;

  titleEl.textContent = `${card.word} · 打卡紀錄`;

  const cardStart = new Date(card.createdAt);
  const earliest = new Date(cardStart.getFullYear(), cardStart.getMonth(), cardStart.getDate()).getTime();
  const cols = buildTrackerColumns(earliest);
  const today = getToday();

  renderTrackerHead(monthRow, dayRow, cols, today, '生字');

  const cellsHtml = cols.map((ts, idx) => {
    const key = habitDateKey(ts);
    const checked = isCardChecked(cardId, key);
    const prevChecked = idx > 0 && isCardChecked(cardId, habitDateKey(cols[idx - 1]));
    const nextChecked = idx < cols.length - 1 && isCardChecked(cardId, habitDateKey(cols[idx + 1]));
    const cls = ['habit-check-cell', 'readonly'];
    if (checked) cls.push('checked');
    if (checked && prevChecked) cls.push('connect-prev');
    if (checked && nextChecked) cls.push('connect-next');
    return `<td><span class="${cls.join(' ')}"><span class="habit-check-dot"></span></span></td>`;
  }).join('');
  const maxStreak = currentMonthMaxStreak(key => isCardChecked(cardId, key));
  body.innerHTML = `<tr>
    <td class="habit-name-col"><div class="habit-name-cell"><span class="habit-name-text" title="${escapeHtml(card.word)}">${escapeHtml(card.word)}</span></div></td>
    ${cellsHtml}
    <td class="habit-streak-col"><span class="habit-streak-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>${maxStreak}</span></td>
  </tr>`;

  modal.classList.add('active');
  // 捲動到今天、為被截斷的名稱補上 tooltip（需在 Modal 顯示後量測）
  requestAnimationFrame(() => {
    const todayCell = $('#cardRecordTable')?.querySelector('.habit-day-col.is-today');
    const nameCol = $('#cardRecordTable')?.querySelector('.habit-name-col');
    if (scroll) {
      if (todayCell) scroll.scrollLeft = Math.max(0, todayCell.offsetLeft - (nameCol ? nameCol.offsetWidth : 0));
      else scroll.scrollLeft = scroll.scrollWidth;
    }
    applyEllipsisTitles(body);
  });
}

// title 預設已在模板寫入（完整名稱），確保任何 render/隱藏狀態下截斷項目「一定」有 tooltip。
// 這裡只在「可見且未截斷」時把多餘的 title 移除，讓短名稱不顯示 tooltip。
// 隱藏（clientWidth 為 0）時完全不動，避免量測失準誤刪 title，造成 tooltip 閃一下就消失。
function applyEllipsisTitles(scope) {
  if (!scope) return;
  scope.querySelectorAll('.habit-name-text').forEach(el => {
    if (el.clientWidth === 0) return;                    // 隱藏，維持模板 title 不動
    if (el.classList.contains('is-expanded')) return;    // 已展開量不出是否截斷，維持原狀
    if (el.scrollWidth > el.clientWidth + 1) {
      el.setAttribute('title', el.textContent);          // 截斷：確保 title 為完整內容
    } else {
      el.removeAttribute('title');                       // 未截斷：短名稱不需 tooltip
    }
  });
}

// anchorToday：切進習慣追蹤頁時強制定錨回今天；其餘情況（打卡、背景同步重繪）保留使用者原本捲到的位置
function renderHabitTracker({ anchorToday = false } = {}) {
  const monthRow = $('#habitMonthRow');
  const dayRow = $('#habitDayRow');
  const body = $('#habitTrackerBody');
  const container = $('#habitTrackerScroll');
  const emptyState = $('#emptyHabit');
  if (!monthRow || !dayRow || !body) return;

  // 喝水是固定列，表格永遠不會是空的
  emptyState.style.display = 'none';
  container.style.display = '';

  const prevScrollLeft = container.scrollLeft;
  const cols = getHabitDateColumns();
  const today = getToday();

  renderTrackerHead(monthRow, dayRow, cols, today, '習慣', true);

  // Habit rows（喝水、感恩固定在最前面兩列）
  body.innerHTML = waterHabitRowHtml(cols) + gratitudeHabitRowHtml(cols) + habits.map((h, hi) => {
    const cellsHtml = cols.map((ts, idx) => {
      const key = habitDateKey(ts);
      const checked = isHabitChecked(h.id, key);
      const prevChecked = idx > 0 && isHabitChecked(h.id, habitDateKey(cols[idx - 1]));
      const nextChecked = idx < cols.length - 1 && isHabitChecked(h.id, habitDateKey(cols[idx + 1]));
      const cls = ['habit-check-cell'];
      if (checked) cls.push('checked');
      if (checked && prevChecked) cls.push('connect-prev');
      if (checked && nextChecked) cls.push('connect-next');
      return `<td><button type="button" class="${cls.join(' ')}" data-habit-id="${h.id}" data-date="${key}" aria-label="${h.name} ${key}"><span class="habit-check-dot"></span></button></td>`;
    }).join('');
    const maxStreak = getCurrentMonthMaxStreak(h.id);
    return `<tr data-habit-id="${h.id}">
      <td class="habit-name-col">
        <div class="habit-name-cell">
          ${h.tag
            ? `<span class="habit-name-text habit-tag-link" data-habit-id="${h.id}" role="link" tabindex="0" title="${escapeHtml(h.name)}" aria-label="${escapeHtml(h.name)}：開啟標籤「${escapeHtml(h.tag)}」的音源">${escapeHtml(h.name)}</span>`
            : `<span class="habit-name-text${expandedHabitNames.has(h.id) ? ' is-expanded' : ''}" data-habit-id="${h.id}" title="${escapeHtml(h.name)}">${escapeHtml(h.name)}</span>`}
          <div class="habit-name-actions">
            ${habitSortMode ? `
            <button type="button" class="habit-move-btn" data-habit-id="${h.id}" data-dir="-1" aria-label="${escapeHtml(h.name)} 上移"${hi === 0 ? ' disabled' : ''}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>
            </button>
            <button type="button" class="habit-move-btn" data-habit-id="${h.id}" data-dir="1" aria-label="${escapeHtml(h.name)} 下移"${hi === habits.length - 1 ? ' disabled' : ''}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
            </button>` : `
            <button type="button" class="habit-edit-btn" data-habit-id="${h.id}" title="編輯名稱">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
            </button>
            <button type="button" class="habit-delete-btn" data-habit-id="${h.id}" title="刪除習慣">×</button>`}
          </div>
        </div>
      </td>
      ${cellsHtml}
      <td class="habit-streak-col"><span class="habit-streak-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>${maxStreak}</span></td>
    </tr>`;
  }).join('');

  if (anchorToday || !habitScrollInitialized) {
    // 讀 clientWidth／offsetLeft 會強制 reflow，切進本頁時同步呼叫就量得到，多數情況這裡就成功；
    // 真的量不到（頁面還隱藏著）再等下一幀補一次。不能只靠 rAF——分頁在背景時它根本不會觸發
    if (scrollHabitTrackerToToday()) {
      habitScrollInitialized = true;
    } else {
      requestAnimationFrame(() => {
        if (scrollHabitTrackerToToday()) habitScrollInitialized = true;
      });
    }
  } else {
    container.scrollLeft = prevScrollLeft;
  }

  applyEllipsisTitles(body);
}

// ── 在日天數 ──
const STAY_LIMIT = 270;

// 行程跟集合A 日記共用同一把金鑰（beliefKey）與同一套上鎖規則，本機與雲端存的都是密文。
// 雲端不另開隱藏卡片，而是把密文寄放在習慣卡片 __crystal_habits__ 的 staysEnc 欄位：
// 另開的話還沒更新的裝置不認得新 id，那張卡會以單字卡之姿跑進知識庫；
// 而密文不必解鎖也能原樣轉推，鎖著的裝置同步時不會把它弄丟
const STAY_STORE_KEY = 'crystal_stay_cipher';
const STAY_UPDATED_KEY = 'crystal_stay_updated_at';
// 這份密文是在哪個 salt 底下加密的。別台換過加密密碼之後，本機這份就成了解不開的舊密文，
// 靠它認出來並擋下——否則時間戳較新的舊密文會被推上去蓋掉雲端那份解得開的
const STAY_SALT_KEY = 'crystal_stay_salt';
const STAY_HELD_KEY = 'crystal_stay_held'; // 雲端較新、但這台還沒能解開的密文，原樣留著轉推
const STAY_PREV_STORE_KEY = 'crystal_stay_cipher_prev'; // 被換掉的解不開密文，只留這台裝置
// 加密前那一版把行程明文存在這兩個 key，第一次解鎖時收進金鑰庫後刪掉
const STAY_LEGACY_LIST_KEY = 'crystal_stay_list';
const STAY_LEGACY_TRAVEL_KEY = 'crystal_stay_travel_jp';

function clearStayMemory() {
  stayEditingId = null;
  stays = [];
  stayTravelMode = 'both';
  stayBills = [];
  stayReady = false;
  stayLocalStale = false;
  stayUndecryptable = false;
}

function applyStayData(data) {
  stays = (Array.isArray(data && data.stays) ? data.stays : []).filter(s => STAY_PLACES[s.place]);
  // travelMode 是後來加的；只有舊的 travelJP 布林值時照舊版的意思換算
  stayTravelMode = STAY_TRAVEL_MODES.includes(data && data.travelMode)
    ? data.travelMode
    : (!data || data.travelJP !== false ? 'both' : 'none');
  stayBills = (Array.isArray(data && data.bills) ? data.bills : []).filter(b => STAY_BILL_KINDS[b.kind]);
}

// 要加密的整份內容。bills 是後來加的欄位，舊版裝置解開後會忽略它
function stayPayload() {
  // travelJP 留給還沒更新的裝置讀；「只有回程日」它表達不了，只能當成不算
  return { stays, travelJP: stayTravelMode === 'both', travelMode: stayTravelMode, bills: stayBills };
}

function loadStayHeld() {
  try {
    const held = JSON.parse(localStorage.getItem(STAY_HELD_KEY) || 'null');
    return held && typeof held.enc === 'string' ? held : null;
  } catch (e) {
    return null;
  }
}

function storeStayCipher(enc, at) {
  localStorage.setItem(STAY_STORE_KEY, enc);
  localStorage.setItem(STAY_UPDATED_KEY, String(at));
  localStorage.setItem(STAY_SALT_KEY, localStorage.getItem(BELIEF_SALT_KEY) || '');
  localStorage.removeItem(STAY_HELD_KEY);
}

// 要放進習慣卡片的行程密文：本機那份與「替雲端保管」那份取較新的。
// 本機那份若不是目前的 salt 加密的就不算數（見 STAY_SALT_KEY）
function stayCloudFields() {
  const enc = localStorage.getItem(STAY_STORE_KEY);
  const current = enc && localStorage.getItem(STAY_SALT_KEY) === (localStorage.getItem(BELIEF_SALT_KEY) || '');
  const localAt = current ? Number(localStorage.getItem(STAY_UPDATED_KEY)) || 0 : 0;
  const held = loadStayHeld();
  if (held && held.at > localAt) return { staysEnc: held.enc, staysAt: held.at };
  return current ? { staysEnc: enc, staysAt: localAt } : {};
}

// 試著收下一份密文（來自雲端）。解不開就原樣保管、不動本機那份，也不會被本機的蓋回去
async function adoptStayCipher(enc, at) {
  let data = null;
  try {
    const json = await decryptBelief(enc);
    data = json === null ? null : JSON.parse(json);
  } catch (e) {
    data = null;
  }
  if (!data) {
    console.warn('雲端的在日天數行程解密失敗，保留本機密文不動');
    stayUndecryptable = true;
    localStorage.setItem(STAY_HELD_KEY, JSON.stringify({ enc, at }));
    return false;
  }
  applyStayData(data);
  storeStayCipher(enc, at);
  stayUndecryptable = false;
  stayLocalStale = false;
  stayReady = true;
  return true;
}

// 解鎖後把本機密文載進記憶體。解不開一律保留密文、不覆寫
async function loadStaysFromLocal() {
  if (!beliefKey) return;
  clearStayMemory();
  const raw = localStorage.getItem(STAY_STORE_KEY);
  if (raw) {
    const json = await decryptBelief(raw);
    if (json === null) {
      console.warn('本機在日天數密文與目前金鑰對不上，保留密文不動');
      stayLocalStale = true;
    } else {
      try {
        applyStayData(JSON.parse(json));
      } catch (e) {
        applyStayData(null);
      }
      stayReady = true;
    }
  } else {
    stayReady = true;
    let legacy = [];
    try {
      legacy = JSON.parse(localStorage.getItem(STAY_LEGACY_LIST_KEY) || '[]') || [];
    } catch (e) {
      legacy = [];
    }
    if (Array.isArray(legacy) && legacy.length) {
      applyStayData({ stays: legacy, travelJP: localStorage.getItem(STAY_LEGACY_TRAVEL_KEY) !== '0' });
      await commitStays();
    }
  }
  // 明文只在確定已經有一份解得開的密文之後才刪
  if (stayReady) {
    localStorage.removeItem(STAY_LEGACY_LIST_KEY);
    localStorage.removeItem(STAY_LEGACY_TRAVEL_KEY);
  }
  // 鎖著的期間雲端來過比較新的密文，現在有金鑰了，補解
  const held = loadStayHeld();
  const localAt = stayLocalStale ? 0 : Number(localStorage.getItem(STAY_UPDATED_KEY)) || 0;
  if (held && held.at > localAt) await adoptStayCipher(held.enc, held.at);
}

// 行程有異動：加密存本機並排程推上雲端。回傳是否真的存了
async function commitStays() {
  if (!beliefKey || !stayReady || stayUndecryptable) return false;
  storeStayCipher(await encryptBelief(JSON.stringify(stayPayload())), Date.now());
  pushHabitsToNotion();
  return true;
}

// 從同步結果取出行程密文。回傳「雲端沒有或比較舊，需要把手上這份推上去」
async function mergeStaysFromCards(notionCards) {
  const card = notionCards.find(c => c.id === HABITS_CARD_ID);
  let data = {};
  if (card) {
    try {
      data = JSON.parse(card.meaning || '{}') || {};
    } catch (e) {
      return false; // 卡片讀不懂就別碰，更不能拿本機的蓋上去
    }
  }
  const cloudEnc = typeof data.staysEnc === 'string' ? data.staysEnc : '';
  const cloudAt = Number(data.staysAt) || 0;
  const mineBefore = stayCloudFields();

  if (cloudEnc && cloudAt > (mineBefore.staysAt || 0)) {
    if (beliefKey) await adoptStayCipher(cloudEnc, cloudAt);
    else localStorage.setItem(STAY_HELD_KEY, JSON.stringify({ enc: cloudEnc, at: cloudAt })); // 鎖著，先收著
  } else if (beliefKey && stayLocalStale && cloudEnc) {
    // 本機那份解不開，雲端這份就算時間戳沒比較新也值得一試
    await adoptStayCipher(cloudEnc, cloudAt);
  }

  // 本機密文對不上金鑰、雲端又完全沒有行程：這個金鑰庫裡本來就沒有行程，不是拉取失敗。
  // 放行，否則密碼正確也永遠進不來；那份對不上的密文另存一份，不直接丟
  if (beliefKey && stayLocalStale && !cloudEnc) {
    localStorage.setItem(STAY_PREV_STORE_KEY, localStorage.getItem(STAY_STORE_KEY) || '');
    localStorage.removeItem(STAY_STORE_KEY);
    localStorage.removeItem(STAY_UPDATED_KEY);
    localStorage.removeItem(STAY_SALT_KEY);
    clearStayMemory();
    stayReady = true;
  }

  const mine = stayCloudFields();
  return !!mine.staysEnc && (!cloudEnc || mine.staysAt > cloudAt);
}

function stayDateKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// "2027-05-08" → "2027/05/08(六)"
function stayDateLabel(key) {
  const [y, m, d] = key.split('-').map(Number);
  return `${key.replace(/-/g, '/')}(${'日一二三四五六'[new Date(y, m - 1, d).getDay()]})`;
}

// 年度以 9 月所在的西元年命名：2026 年度 = 2026/9/1～2027/8/31
function currentStayYear() {
  const now = new Date();
  return now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
}

// 行程歸在哪一季看出發日：1–3 月 Q1、4–6 月 Q2、7–9 月 Q3、10–12 月 Q4。
// 跨季的行程（9 月出發、10 月回來）只算出發那一季，不然會把下一季的額度也吃掉
function stayQuarter(dateKey) {
  const [y, m] = dateKey.split('-').map(Number);
  return { year: y, q: Math.ceil(m / 3), label: `${y} Q${Math.ceil(m / 3)}` };
}

// 某一天人在哪。沒被任何行程蓋到就是日本。行程的頭尾兩天是移動日（當天還有一段時間在日本），
// 算哪邊由 stayTravelMode 決定——270 天的門檻只差幾天時，這個差別會翻盤。
// 只待一天的行程，以及兩段行程接在同一天（從台灣直接飛別處）不算移動日
function stayPlaceOn(key) {
  const here = stays.filter(s => s.start <= key && key <= s.end);
  if (here.length === 0) return 'JP';
  const s = here[0];
  if (here.length === 1 && s.start !== s.end) {
    if (stayTravelMode === 'both' && (s.start === key || s.end === key)) return 'JP';
    if (stayTravelMode === 'return' && s.end === key) return 'JP';
  }
  return (here.find(x => x.place === 'TW') || s).place;
}

function computeStayYear(year) {
  const now = new Date();
  const todayKey = stayDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  const blank = () => ({ JP: 0, TW: 0, OT: 0 });
  const total = blank();
  let jpSoFar = 0; // 到今天為止已經實際待在日本的天數
  const months = [];
  for (let i = 0; i < 12; i++) {
    const m = (8 + i) % 12;
    const y = year + (i >= 4 ? 1 : 0);
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const count = blank();
    for (let d = 1; d <= daysInMonth; d++) {
      const key = stayDateKey(y, m, d);
      const place = stayPlaceOn(key);
      count[place]++;
      total[place]++;
      if (place === 'JP' && key <= todayKey) jpSoFar++;
    }
    months.push({ label: `${m + 1}月`, q: Math.ceil((m + 1) / 3), count });
  }
  return { months, total, jpSoFar, days: total.JP + total.TW + total.OT };
}

function renderStayView() {
  const summary = $('#staySummary');
  if (!summary) return;

  // 背景時 setTimeout 未必跑得到，切進這一頁時補檢查一次逾時
  checkBeliefUnlockExpiry();
  const locked = beliefLocked || !stayReady;
  $('#stayLockPanel').style.display = locked ? '' : 'none';
  $('#stayContent').style.display = locked ? 'none' : '';
  $('#stayYearBar').style.display = locked ? 'none' : '';
  $('#staySubtitle').style.display = locked ? 'none' : ''; // 270 天這個門檻本身也不想讓人看到
  if (locked) {
    $('#stayLockDesc').textContent = beliefLocked
      ? '行程跟「集合A｜非A」用同一組加密密碼保護，雲端看到的是一串亂碼。解鎖後才看得到。'
      : '這台裝置上的行程是用先前的加密密碼存的，目前的密碼解不開。內容原封不動留著，連上雲端同步後會換成最新的那一份。';
    $('#stayUnlockBtn').style.display = beliefLocked ? '' : 'none';
    return;
  }
  const warnEl = $('#stayDecryptWarn');
  warnEl.style.display = stayUndecryptable ? '' : 'none';
  if (stayUndecryptable) {
    warnEl.textContent = '雲端有一份比較新的行程，但目前的密碼解不開，通常是某台裝置重新設定過加密密碼。'
      + '它仍完整保存在雲端、沒有被刪除；為了不覆寫它，這台裝置暫時不能新增或修改行程。';
  }
  if (stayYear === null) stayYear = currentStayYear();
  const start = stayDateKey(stayYear, 8, 1);
  const end = stayDateKey(stayYear + 1, 7, 31);
  $('#stayYearLabel').textContent = `${stayYear}年度（${stayYear}/9/1 - ${stayYear + 1}/8/31）`;
  $('#stayTravelMode').value = stayTravelMode;

  const { months, total, jpSoFar, days } = computeStayYear(stayYear);
  const jp = total.JP;
  const away = total.TW + total.OT;
  // 目標是「超過」門檻：超過才算過關，沒超過才需要警告
  const over = jp > STAY_LIMIT;
  const room = jp - STAY_LIMIT - 1; // 日本以外還能再多排幾天而仍然超過
  const verdict = over ? `會超過，多了 ${jp - STAY_LIMIT} 天` : `不會超過，還差 ${STAY_LIMIT + 1 - jp} 天`;
  const detail = over
    ? `日本以外目前排了 ${away} 天，` + (room > 0 ? `最多還能再排 ${room} 天，再多就不會超過 ${STAY_LIMIT} 天。` : `不能再多排了，再排 1 天就不會超過 ${STAY_LIMIT} 天。`)
    : `日本以外排了 ${away} 天，要少排 ${STAY_LIMIT + 1 - jp} 天才會超過 ${STAY_LIMIT} 天。`;

  const pct = n => Math.min(100, n / days * 100).toFixed(2);
  summary.className = `stay-summary stay-${over ? 'over' : 'short'}`;
  summary.innerHTML = `
    <div class="stay-summary-main">
      <div class="stay-count"><span class="stay-count-num">${jp}</span><span class="stay-count-unit">／${STAY_LIMIT} 天</span></div>
      <div class="stay-verdict">${verdict}</div>
    </div>
    <div class="stay-bar" role="img" aria-label="日本 ${jp} 天，門檻 ${STAY_LIMIT} 天">
      <div class="stay-bar-jp" style="width:${pct(jp)}%"></div>
      <div class="stay-bar-limit" style="left:${pct(STAY_LIMIT)}%"></div>
    </div>
    <p class="stay-detail">${detail}</p>
    <div class="stay-facts">
      <span>到今天已在日本 <b>${jpSoFar}</b> 天</span>
      <span>台灣 <b>${total.TW}</b> 天</span>
      <span>其他 <b>${total.OT}</b> 天</span>
    </div>`;

  const rows = [['JP', '日本'], ['TW', '台灣'], ['OT', '其他']];
  // 年度從 9 月起算，所以季的順序是 Q3（只剩 9 月）、Q4、Q1、Q2、Q3（7–8 月）
  const quarters = [];
  months.forEach(m => {
    const last = quarters[quarters.length - 1];
    if (last && last.q === m.q) last.span++;
    else quarters.push({ q: m.q, span: 1 });
  });
  const qStart = i => (i === 0 || months[i].q !== months[i - 1].q ? 'stay-q-start' : '');
  $('#stayTable').innerHTML = `
    <thead>
      <tr class="stay-quarter-row"><th></th>${quarters.map(g => `<th colspan="${g.span}">Q${g.q}</th>`).join('')}<th></th></tr>
      <tr><th></th>${months.map((m, i) => `<th class="${qStart(i)}">${m.label}</th>`).join('')}<th>合計</th></tr>
    </thead>
    <tbody>${rows.map(([k, name]) => `<tr class="stay-row-${k}">
      <th>${name}</th>${months.map((m, i) => `<td class="${m.count[k] ? '' : 'zero'} ${qStart(i)}">${m.count[k]}</td>`).join('')}<td class="stay-total">${total[k]}</td>
    </tr>`).join('')}</tbody>`;

  const list = stays.filter(s => s.start <= end && s.end >= start).sort((a, b) => a.start.localeCompare(b.start));
  $('#stayList').innerHTML = list.length === 0
    ? '<p class="stay-empty">這個年度還沒有行程，所以整年都算在日本。把離開日本的每一段加進來，出發日填開始、回程日填結束。</p>'
    : list.map(s => {
      if (s.id === stayEditingId) {
        return `<form class="stay-item stay-edit-form" data-stay-id="${s.id}">
          <select class="form-input stay-edit-place" aria-label="地點">
            ${Object.entries(STAY_PLACES).map(([k, name]) => `<option value="${k}"${k === s.place ? ' selected' : ''}>${name}</option>`).join('')}
          </select>
          <input type="date" class="form-input stay-edit-start" aria-label="開始日" value="${s.start}" required>
          <span class="stay-form-sep">～</span>
          <input type="date" class="form-input stay-edit-end" aria-label="結束日" value="${s.end}" required>
          <button type="submit" class="stay-edit-save">儲存</button>
          <button type="button" class="stay-edit-cancel">取消</button>
        </form>`;
      }
      const n = Math.round((new Date(s.end) - new Date(s.start)) / 86400000) + 1;
      return `<div class="stay-item stay-item-${s.place}">
        <span class="stay-item-place">${STAY_PLACES[s.place] || escapeHtml(s.place)}</span>
        <span class="stay-item-quarter">${stayQuarter(s.start).label}</span>
        <span class="stay-item-range">${stayDateLabel(s.start)} ～ ${stayDateLabel(s.end)}</span>
        <span class="stay-item-days">${n} 天</span>
        <button type="button" class="stay-item-edit" data-stay-id="${s.id}" title="編輯行程">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
        </button>
        <button type="button" class="stay-item-del" data-stay-id="${s.id}" title="刪除行程">×</button>
      </div>`;
    }).join('');

  renderStayBills(start, end);
}

// 帳單期間的天數，頭尾都算（7/8–8/7 是 31 天，下一期從 8/8 接著開始）
function stayBillDays(b) {
  return Math.round((new Date(b.end) - new Date(b.start)) / 86400000) + 1;
}

// 帳單歸在哪個月看結束日，跟公司表格的「瓦斯8月(7/8-8/7)」一致
function stayBillMonth(b) {
  return b.end.slice(0, 7);
}

function formatYen(n) {
  return `¥${n.toLocaleString('ja-JP', { maximumFractionDigits: 1 })}`;
}

// 只列跟這個年度有重疊的帳單，新的在上面。帳單期間跟 9/1 起算的年度對不齊，
// 跨年度的那張（例如 8/8–9/7）兩個年度都列，平均也各自算進去
function renderStayBills(yearStart, yearEnd) {
  const table = $('#stayBillTable');
  if (!table) return;
  const bills = stayBills.filter(b => b.start <= yearEnd && b.end >= yearStart);
  if (bills.length === 0) {
    table.innerHTML = '';
    $('#stayBillEmpty').style.display = '';
    return;
  }
  $('#stayBillEmpty').style.display = 'none';

  const byMonth = new Map();
  bills.forEach(b => {
    const key = stayBillMonth(b);
    if (!byMonth.has(key)) byMonth.set(key, {});
    const slot = byMonth.get(key);
    (slot[b.kind] = slot[b.kind] || []).push(b);
  });
  const kinds = Object.keys(STAY_BILL_KINDS);
  // 同一種帳單同一個月理論上只有一張；真的有兩張就合併計算
  const stat = list => {
    if (!list || list.length === 0) return null;
    const share = list.reduce((sum, b) => sum + b.amount * STAY_BILL_SHARE, 0);
    const days = list.reduce((sum, b) => sum + stayBillDays(b), 0);
    return { share, days, daily: share / days };
  };
  const shortDate = key => key.slice(5).replace('-', '/').replace(/^0/, '').replace(/\/0/, '/');
  // 帳單期間跟上面任何一段行程重疊（有幾天不在日本），金額就標淡黃色提醒
  const tripDays = list => (list || []).some(b => stays.some(t => t.start <= b.end && t.end >= b.start));
  const cells = (list) => {
    const st = stat(list);
    if (!st) return '<td class="zero">—</td><td class="zero">—</td>';
    const share = tripDays(list)
      ? `<span class="stay-bill-trip" title="這段期間有行程不在日本">${formatYen(st.share)}</span>`
      : formatYen(st.share);
    const periods = list.map(b => `<span class="stay-bill-period">${shortDate(b.start)}–${shortDate(b.end)}・${stayBillDays(b)}天
      <button type="button" class="stay-bill-del" data-bill-id="${b.id}" title="刪除這張帳單">×</button></span>`).join('');
    return `<td class="stay-bill-cell">${share}${periods}</td><td class="stay-bill-daily">${formatYen(Math.round(st.daily * 10) / 10)}</td>`;
  };

  const months = [...byMonth.keys()].sort().reverse();
  const totals = {};
  kinds.forEach(k => { totals[k] = stat(bills.filter(b => b.kind === k)); });
  const sumDaily = slot => kinds.reduce((sum, k) => sum + (stat(slot[k])?.daily || 0), 0);

  table.innerHTML = `
    <thead>
      <tr class="stay-quarter-row"><th></th>${kinds.map(k => `<th colspan="2">${STAY_BILL_KINDS[k]}</th>`).join('')}<th></th></tr>
      <tr><th>月份</th>${kinds.map(() => '<th class="stay-q-start">負擔 50%</th><th>每日</th>').join('')}<th class="stay-q-start">每日合計</th></tr>
    </thead>
    <tbody>${months.map(key => {
      const slot = byMonth.get(key);
      const [y, m] = key.split('-').map(Number);
      const trip = kinds.some(k => tripDays(slot[k])) ? ' stay-bill-trip' : '';
      return `<tr><th>${y}/${m}月</th>${kinds.map(k => cells(slot[k])).join('')}<td class="stay-total stay-q-start${trip}">${formatYen(Math.round(sumDaily(slot) * 10) / 10)}</td></tr>`;
    }).join('')}</tbody>
    <tfoot><tr><th>平均</th>${kinds.map(k => {
      const t = totals[k];
      return t ? `<td class="stay-q-start">${t.days}天</td><td class="stay-bill-daily">${formatYen(Math.round(t.daily * 10) / 10)}</td>` : '<td class="zero stay-q-start">—</td><td class="zero">—</td>';
    }).join('')}<td class="stay-total stay-q-start">${formatYen(Math.round(kinds.reduce((sum, k) => sum + (totals[k]?.daily || 0), 0) * 10) / 10)}</td></tr></tfoot>`;
}

// 一行一張帳單：「瓦斯 2026/7/8-2026/8/7 1,452」。類型、兩個完整日期、帳單全額，順序跟分隔符號不拘。
// 回傳 { bills, errors }，errors 是看不懂的行號
function parseStayBills(text) {
  const bills = [];
  const errors = [];
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const kind = /瓦斯|ガス|gas/i.test(line) ? 'gas' : /電|elec/i.test(line) ? 'elec' : null;
    const dates = [...line.matchAll(/(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})/g)]
      .map(m => stayDateKey(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    const rest = line.replace(/(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})/g, ' ');
    const amountMatch = rest.match(/(\d[\d,]*(?:\.\d+)?)(?!.*\d)/);
    const amount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : NaN;
    if (!kind || dates.length !== 2 || dates[1] < dates[0] || !(amount > 0)) {
      errors.push(i + 1);
      return;
    }
    bills.push({ kind, start: dates[0], end: dates[1], amount });
  });
  return { bills, errors };
}

// 檢查一筆行程能不能存，不行就回傳要顯示的訊息。ignoreId 是正在編輯的那筆，
// 改它自己的日期時不能拿它自己來擋
function stayInvalidReason(place, start, end, ignoreId = null) {
  if (!start || !end) return '請填開始日與結束日';
  if (end < start) return '結束日不能早於開始日';
  // 台灣一季只能回一次
  if (place === 'TW') {
    const quarter = stayQuarter(start).label;
    if (stays.some(s => s.id !== ignoreId && s.place === 'TW' && stayQuarter(s.start).label === quarter)) {
      return `${quarter} 已經有一段台灣行程，同一季不能排兩次`;
    }
  }
  return '';
}

function initStay() {
  const form = $('#stayForm');
  if (!form) return;
  // 行程改完要加密存檔；存不了（鎖著、或雲端那份還解不開）就把記憶體退回去，
  // 畫面才不會停在一份其實沒存到的內容上
  const applyStayChange = async (mutate) => {
    touchBeliefUnlock();
    if (beliefLocked || !stayReady) { renderStayView(); return false; }
    if (stayUndecryptable) {
      showToast('雲端有一份解不開的行程，暫時不能修改');
      renderStayView();
      return false;
    }
    const before = { stays: [...stays], travelMode: stayTravelMode, bills: [...stayBills] };
    mutate();
    const saved = await commitStays();
    if (!saved) applyStayData(before);
    renderStayView();
    return saved;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const start = $('#stayStart').value;
    const end = $('#stayEnd').value;
    if (!start || !end) return;
    const place = $('#stayPlace').value;
    const reason = stayInvalidReason(place, start, end);
    if (reason) {
      showToast(reason, 3500);
      return;
    }
    if (await applyStayChange(() => stays.push({ id: generateId(), place, start, end }))) {
      // 下一段通常從這段的結束日（移動日）接著排
      $('#stayStart').value = end;
      $('#stayEnd').value = '';
    }
  });
  $('#stayList').addEventListener('click', (e) => {
    const editBtn = e.target.closest('.stay-item-edit');
    if (editBtn) {
      touchBeliefUnlock();
      stayEditingId = editBtn.dataset.stayId;
      renderStayView();
      return;
    }
    if (e.target.closest('.stay-edit-cancel')) {
      stayEditingId = null;
      renderStayView();
      return;
    }
    const btn = e.target.closest('.stay-item-del');
    if (!btn) return;
    applyStayChange(() => { stays = stays.filter(s => s.id !== btn.dataset.stayId); });
  });
  $('#stayList').addEventListener('submit', async (e) => {
    const editForm = e.target.closest('.stay-edit-form');
    if (!editForm) return;
    e.preventDefault();
    const id = editForm.dataset.stayId;
    const place = editForm.querySelector('.stay-edit-place').value;
    const start = editForm.querySelector('.stay-edit-start').value;
    const end = editForm.querySelector('.stay-edit-end').value;
    const reason = stayInvalidReason(place, start, end, id);
    if (reason) {
      showToast(reason, 3500);
      return;
    }
    // 存成功才收起編輯列；存不了的話留著，改到一半的日期才不會不見
    const saved = await applyStayChange(() => {
      stays = stays.map(s => (s.id === id ? { ...s, place, start, end } : s));
    });
    if (saved) {
      stayEditingId = null;
      renderStayView();
    }
  });
  $('#stayBillForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('#stayBillInput');
    const { bills, errors } = parseStayBills(input.value);
    if (errors.length) {
      showToast(`第 ${errors.join('、')} 行看不懂，格式是「瓦斯 2026/7/8-2026/8/7 1452」`, 4000);
      return;
    }
    if (bills.length === 0) return;
    // 同類型、同一天開始的視為同一張，用新的金額蓋過去，打錯了重貼一次就好
    const saved = await applyStayChange(() => {
      // 換成新物件而不是就地改：存不了時要靠 before 那份淺拷貝退回去
      bills.forEach(nb => {
        const old = stayBills.find(b => b.kind === nb.kind && b.start === nb.start);
        stayBills = old
          ? stayBills.map(b => (b === old ? { ...old, ...nb } : b))
          : [...stayBills, { id: generateId(), ...nb }];
      });
    });
    if (saved) {
      input.value = '';
      showToast(`已加入 ${bills.length} 張帳單`);
    }
  });
  $('#stayBillTable').addEventListener('click', (e) => {
    const btn = e.target.closest('.stay-bill-del');
    if (!btn) return;
    applyStayChange(() => { stayBills = stayBills.filter(b => b.id !== btn.dataset.billId); });
  });
  $('#stayTravelMode').addEventListener('change', (e) => {
    const mode = e.target.value;
    applyStayChange(() => { stayTravelMode = mode; });
  });
  $('#stayPrevYear').addEventListener('click', () => { touchBeliefUnlock(); stayYear--; renderStayView(); });
  $('#stayNextYear').addEventListener('click', () => { touchBeliefUnlock(); stayYear++; renderStayView(); });
  $('#stayUnlockBtn').addEventListener('click', () => switchView('belief'));
}

function initHabitDragScroll(container) {
  let isDown = false;
  let startX = 0;
  let scrollStart = 0;
  let moved = false;

  container.addEventListener('mousedown', (e) => {
    isDown = true;
    moved = false;
    startX = e.pageX;
    scrollStart = container.scrollLeft;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    const dx = e.pageX - startX;
    if (Math.abs(dx) > 4) {
      moved = true;
      container.classList.add('dragging');
    }
    if (moved) container.scrollLeft = scrollStart - dx;
  });

  window.addEventListener('mouseup', () => {
    isDown = false;
    container.classList.remove('dragging');
    setTimeout(() => { moved = false; }, 0);
  });

  container.addEventListener('click', (e) => {
    if (moved) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
}

function initHabitTracker() {
  const input = $('#newHabitInput');
  $('#addHabitBtn').addEventListener('click', () => {
    addHabit(input.value);
    input.value = '';
    input.focus();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addHabit(input.value);
      input.value = '';
    }
  });

  const body = $('#habitTrackerBody');
  body.addEventListener('click', (e) => {
    // 感恩的連結借用喝水連結的樣式（同一個 class），要排除掉
    const waterLink = e.target.closest('.habit-water-link:not(.habit-gratitude-link)');
    if (waterLink) {
      openWaterView(habitDateKey(getToday()));
      return;
    }
    const waterCell = e.target.closest('.water-check-cell');
    if (waterCell) {
      openWaterView(waterCell.dataset.date);
      return;
    }
    const gratitudeLink = e.target.closest('.habit-gratitude-link');
    if (gratitudeLink) {
      openGratitudeView(habitDateKey(getToday()));
      return;
    }
    const gratitudeCell = e.target.closest('.gratitude-check-cell');
    if (gratitudeCell) {
      openGratitudeView(gratitudeCell.dataset.date);
      return;
    }
    const tagLink = e.target.closest('.habit-tag-link');
    if (tagLink) {
      openTagHabitAudio(tagLink.dataset.habitId, tagLink);
      return;
    }
    const moveBtn = e.target.closest('.habit-move-btn');
    if (moveBtn) {
      moveHabit(moveBtn.dataset.habitId, Number(moveBtn.dataset.dir));
      return;
    }
    const editBtn = e.target.closest('.habit-edit-btn');
    if (editBtn) {
      const nameEl = editBtn.closest('.habit-name-cell')?.querySelector('.habit-name-text');
      startHabitRename(editBtn.dataset.habitId, nameEl);
      return;
    }
    const deleteBtn = e.target.closest('.habit-delete-btn');
    if (deleteBtn) {
      deleteHabit(deleteBtn.dataset.habitId);
      return;
    }
    const checkCell = e.target.closest('.habit-check-cell');
    if (checkCell) {
      toggleHabitCheck(checkCell.dataset.habitId, checkCell.dataset.date);
    }
  });
  // 雙擊名稱也可編輯（雙擊會先觸發兩次 click，展開／收合剛好抵銷）
  body.addEventListener('dblclick', (e) => {
    const nameEl = e.target.closest('.habit-name-text');
    // 標籤列的名稱是連結，雙擊會開兩次音源，改名只走鉛筆按鈕
    if (nameEl && !nameEl.classList.contains('habit-tag-link')) startHabitRename(nameEl.dataset.habitId, nameEl);
  });
  body.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const tagLink = e.target.closest('.habit-tag-link');
    if (!tagLink) return;
    e.preventDefault();
    openTagHabitAudio(tagLink.dataset.habitId, tagLink);
  });

  // 點日期開集合A／非A 日記。拖曳誤觸不必另外擋：initHabitDragScroll 的 click 抑制
  // 綁在外層 #habitTrackerScroll 且是 capture 階段，thead 也在它裡面
  const dayRow = $('#habitDayRow');
  dayRow.addEventListener('click', (e) => {
    const dayCell = e.target.closest('.habit-day-col.is-clickable');
    if (dayCell) openBeliefModal(dayCell.dataset.date);
  });
  dayRow.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const dayCell = e.target.closest('.habit-day-col.is-clickable');
    if (dayCell) {
      e.preventDefault();
      openBeliefModal(dayCell.dataset.date);
    }
  });

  $('#habitSortBtn').addEventListener('click', () => {
    habitSortMode = !habitSortMode;
    const btn = $('#habitSortBtn');
    btn.classList.toggle('is-active', habitSortMode);
    btn.setAttribute('aria-pressed', String(habitSortMode));
    btn.querySelector('span').textContent = habitSortMode ? '完成' : '調整順序';
    renderHabitTracker();
  });

  initHabitDragScroll($('#habitTrackerScroll'));
  initWaterView();
  initGratitudeView();
}

// 上移／下移一格（喝水固定在第一列，不參與排序）
function moveHabit(id, dir) {
  const i = habits.findIndex(h => h.id === id);
  const j = i + dir;
  if (i === -1 || j < 0 || j >= habits.length) return;
  [habits[i], habits[j]] = [habits[j], habits[i]];
  saveHabitsToLocal();
  markHabitsUpdated();
  renderHabitTracker();
}

/* ── 喝水 ── */

function waterDateTs(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d).getTime() : 0;
}

function waterFilled(key) {
  return new Set(Array.isArray(waterLog[key]) ? waterLog[key] : []);
}

function waterFilledCount(key) {
  const filled = waterFilled(key);
  let n = 0;
  WATER_SEGMENTS.forEach((seg, si) => seg.cups.forEach((cap, ci) => { if (filled.has(si + '-' + ci)) n++; }));
  return n;
}

function isWaterDone(key) {
  return waterFilledCount(key) === WATER_TOTAL_CUPS;
}

// 已喝的量：喝完的時段照計畫的量算（瓶數是約略值，加總才會剛好 2000ml），沒喝完的照瓶加總
function waterDoneMl(key) {
  const filled = waterFilled(key);
  return WATER_SEGMENTS.reduce((sum, seg, si) => {
    const caps = seg.cups.filter((cap, ci) => filled.has(si + '-' + ci));
    return sum + (caps.length === seg.cups.length ? seg.ml : Math.min(seg.ml, caps.reduce((a, b) => a + b, 0)));
  }, 0);
}

function waterHabitRowHtml(cols) {
  const cellsHtml = cols.map((ts, idx) => {
    const key = habitDateKey(ts);
    const done = isWaterDone(key);
    const prevDone = idx > 0 && isWaterDone(habitDateKey(cols[idx - 1]));
    const nextDone = idx < cols.length - 1 && isWaterDone(habitDateKey(cols[idx + 1]));
    const count = done ? WATER_TOTAL_CUPS : waterFilledCount(key);
    const cls = ['habit-check-cell', 'water-check-cell'];
    if (done) cls.push('checked');
    if (done && prevDone) cls.push('connect-prev');
    if (done && nextDone) cls.push('connect-next');
    // 喝了一部分：方塊從下往上填到對應高度，像水位
    const partial = !done && count > 0;
    if (partial) cls.push('is-partial');
    const style = partial ? ` style="--water-level:${Math.round(count / WATER_TOTAL_CUPS * 100)}%"` : '';
    return `<td><button type="button" class="${cls.join(' ')}" data-date="${key}"${style} aria-label="喝水 ${key}（${count}/${WATER_TOTAL_CUPS} 瓶）"><span class="habit-check-dot"></span></button></td>`;
  }).join('');
  const maxStreak = currentMonthMaxStreak(key => isWaterDone(key));
  return `<tr class="habit-water-row">
    <td class="habit-name-col">
      <div class="habit-name-cell">
        <button type="button" class="habit-water-link" aria-label="喝水：開啟喝水紀錄">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2.5s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/></svg>
          <span>喝水</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </button>
      </div>
    </td>
    ${cellsHtml}
    <td class="habit-streak-col"><span class="habit-streak-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>${maxStreak}</span></td>
  </tr>`;
}

function openWaterView(dateKey) {
  waterViewDate = dateKey || habitDateKey(getToday());
  switchView('water');
  window.scrollTo(0, 0);
}

// 水瓶圖示：照使用者的水瓶畫（提把＋瓶蓋直接接瓶身），喝完從瓶底塗滿主題強調色。
// 不滿一瓶的用虛線標出該喝到的高度，喝完只塗到虛線
function waterBottleSvg(ratio, filled) {
  const BODY_Y = 26, BODY_H = 46, BOTTOM = BODY_Y + BODY_H;
  const level = BODY_H * ratio;
  const clipId = 'waterClip' + Math.random().toString(36).slice(2, 8);
  const line = ratio < 1
    ? `<line class="water-bottle-target" x1="8" x2="38" y1="${BOTTOM - level}" y2="${BOTTOM - level}"/>`
    : '';
  return `<svg width="46" height="75" viewBox="0 0 46 75" aria-hidden="true">
    <defs><clipPath id="${clipId}"><rect x="6" y="${BODY_Y}" width="34" height="${BODY_H}" rx="7"/></clipPath></defs>
    <rect class="water-bottle-cap" x="11" y="2" width="24" height="12" rx="6" fill="none" stroke-width="3"/>
    <rect class="water-bottle-cap-fill" x="7" y="12" width="32" height="14" rx="4"/>
    <rect class="water-bottle-glass" x="6" y="${BODY_Y}" width="34" height="${BODY_H}" rx="7"/>
    ${filled ? `<rect class="water-bottle-water" x="6" y="${BOTTOM - level}" width="34" height="${level}" clip-path="url(#${clipId})"/>` : ''}
    <path class="water-bottle-ticks" d="M33 37h4M34 45h3M33 53h4M34 61h3"/>
    ${line}
    <rect class="water-bottle-outline" x="6" y="${BODY_Y}" width="34" height="${BODY_H}" rx="7" fill="none" stroke-width="2"/>
  </svg>`;
}

function formatWaterDate(key) {
  const d = new Date(waterDateTs(key));
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${d.getMonth() + 1}/${d.getDate()}（${weekdays[d.getDay()]}）`;
}

function renderWaterView() {
  const wrap = $('#waterSegments');
  if (!wrap) return;
  const todayKey = habitDateKey(getToday());
  if (!waterViewDate || waterDateTs(waterViewDate) > getToday()) waterViewDate = todayKey;
  const key = waterViewDate;
  const isToday = key === todayKey;
  const filled = waterFilled(key);
  const count = waterFilledCount(key);
  const doneMl = waterDoneMl(key);

  $('#waterDateLabel').textContent = formatWaterDate(key) + (isToday ? '・今天' : '');
  $('#waterNextDay').disabled = isToday;
  $('#waterTotalMl').textContent = doneMl.toLocaleString();
  $('#waterTotalSub').textContent = `/ ${WATER_GOAL_ML.toLocaleString()} ml・${count}/${WATER_TOTAL_CUPS} 瓶`;
  $('#waterProgressBar').style.width = Math.min(100, Math.round(doneMl / WATER_GOAL_ML * 100)) + '%';

  // 只有看今天時才標「現在」是哪一段
  const hour = new Date().getHours();
  const nowIdx = isToday ? WATER_SEGMENTS.findIndex(seg => hour < seg.until) : -1;

  wrap.innerHTML = WATER_SEGMENTS.map((seg, si) => {
    const left = seg.cups.filter((cap, ci) => !filled.has(si + '-' + ci)).length;
    const complete = left === 0;
    const cupsHtml = seg.cups.map((cap, ci) => {
      const cupKey = si + '-' + ci;
      const isFilled = filled.has(cupKey);
      const ratio = Math.min(1, cap / WATER_BOTTLE_ML);
      const label = ratio >= 1 ? '1 瓶' : (cap * 2 === WATER_BOTTLE_ML ? '半瓶' : `${cap}ml`);
      return `<div class="water-cup">
        <button type="button" class="water-cup-btn${isFilled ? ' is-filled' : ''}" data-cup="${cupKey}" aria-pressed="${isFilled}" aria-label="${seg.name} 第 ${ci + 1} 瓶 ${cap}ml">${waterBottleSvg(ratio, isFilled)}</button>
        <span class="water-cup-label">${label}</span>
      </div>`;
    }).join('');
    return `<section class="water-segment${si === nowIdx ? ' is-now' : ''}${complete ? ' is-complete' : ''}">
      <div class="water-segment-head">
        <div class="water-segment-title">
          <div class="water-segment-name">
            <h2>${seg.name}</h2>
            ${si === nowIdx ? '<span class="water-now-badge">現在</span>' : ''}
            ${complete ? '<svg class="water-done-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="這段已完成"><path d="M5 12l5 5 9-10"/></svg>' : ''}
          </div>
          <span class="water-segment-time">${seg.time}</span>
        </div>
        <div class="water-segment-goal">
          <strong>${seg.ml} ml</strong>
          <span>${seg.bottles}・${complete ? '完成' : `剩 ${left} 瓶`}</span>
        </div>
      </div>
      <div class="water-cups">${cupsHtml}</div>
    </section>`;
  }).join('');
}

function toggleWaterCup(cupKey) {
  const key = waterViewDate || habitDateKey(getToday());
  const filled = waterFilled(key);
  if (filled.has(cupKey)) filled.delete(cupKey);
  else filled.add(cupKey);
  if (filled.size) waterLog[key] = [...filled].sort();
  else delete waterLog[key];
  saveWaterLogToLocal();
  markHabitsUpdated();
  renderWaterView();
}

function shiftWaterDate(days) {
  const next = addDays(waterDateTs(waterViewDate || habitDateKey(getToday())), days);
  if (next > getToday()) return;
  waterViewDate = habitDateKey(next);
  renderWaterView();
}

function initWaterView() {
  $('#waterBackBtn').addEventListener('click', () => switchView('habit'));
  $('#waterPrevDay').addEventListener('click', () => shiftWaterDate(-1));
  $('#waterNextDay').addEventListener('click', () => shiftWaterDate(1));
  $('#waterSegments').addEventListener('click', (e) => {
    const btn = e.target.closest('.water-cup-btn');
    if (btn) toggleWaterCup(btn.dataset.cup);
  });
}

/* ─────────────────────────────────────────────
   感恩紀錄＋TG 收件匣
   ─────────────────────────────────────────────
   跟集合A 共用同一把金鑰（beliefKey）與同一套上鎖規則，本機與雲端存的都是密文。
   雲端每半個月一張隱藏卡片 __crystal_gratitude_YYYY-MMa__（1–15 日）／…b__（16 日起）：
   感恩一天可能好幾則，一個月一張的話一天 5 則左右就會逼近 Sheets 單格 5 萬字的上限，
   超過會被無聲截斷、整張解不開。

   TG 傳來的感恩／集合A：後端拿不到使用者密碼，所以 App 解鎖時產生一組 RSA 金鑰，
   公鑰放在 __crystal_inbox_key__ 給後端加密用，私鑰用 beliefKey 加密後存在同一張卡片。
   後端收到就用公鑰加密放進「收件匣」工作表，這裡解鎖時取回 → 寫進加密紀錄 →
   推上雲端 → 全部成功才請後端刪掉（processInbox）。中途失敗下次再跑一次，
   靠固定的 id（grat_tg_<收件匣 id>）不會重複寫入。
   ───────────────────────────────────────────── */

const GRATITUDE_CARD_PREFIX = '__crystal_gratitude_';
const GRATITUDE_STORE_KEY = 'crystal_gratitude';
const GRATITUDE_UPDATED_KEY = 'crystal_gratitude_updated_at';
const GRATITUDE_PENDING_PUSH_KEY = 'crystal_gratitude_pending_push';
// 單格上限 50,000 字元，留點餘裕。超過就不推：推上去會被截斷，整張卡片變成解不開
const GRATITUDE_CARD_MAX_CHARS = 48000;
const INBOX_KEY_CARD_ID = '__crystal_inbox_key__';

let gratitudes = []; // [{ id, date: "YYYY-MM-DD", text, time（毫秒）, createdAt, updatedAt, source: 'app' | 'tg' }]
let gratitudeViewDate = '';
let gratitudeEditingId = null;
// 本機密文用目前的金鑰解不開（別台換過加密密碼）：內容只能等雲端補，補到之前不准寫入
let gratitudeLocalStale = false;
// 雲端比較新、但目前的金鑰解不開的半月份。這些半月份不准寫，免得蓋掉雲端那份
let gratitudeUndecryptable = [];
let gratitudePushTimer = null;
const gratitudePushQueue = new Set();
let inboxPrivKey = null; // 解開的收件匣私鑰，只存在記憶體
let inboxKeyCard = null; // 最近一次從雲端看到的收件匣金鑰卡片
let inboxBusy = false;
let returnViewAfterUnlock = null; // 從感恩頁被帶去解鎖的話，解鎖後回到感恩頁

function gratitudeBucket(dateKey) {
  const day = Number(String(dateKey).slice(8, 10)) || 1;
  return String(dateKey).slice(0, 7) + (day <= 15 ? 'a' : 'b');
}

function gratitudeCardId(bucket) {
  return `${GRATITUDE_CARD_PREFIX}${bucket}__`;
}

function gratitudeBucketFromCardId(id) {
  return String(id).slice(GRATITUDE_CARD_PREFIX.length).replace(/__$/, '');
}

function clearGratitudeMemory() {
  gratitudes = [];
  gratitudeEditingId = null;
  gratitudeLocalStale = false;
  gratitudeUndecryptable = [];
  inboxPrivKey = null;
}

// ── 本機存取（同集合A，回傳 'ok' | 'empty' | 'stale'，解不開也絕不覆寫密文）──

async function loadGratitudesFromLocal() {
  gratitudeLocalStale = false;
  gratitudes = [];
  if (!beliefKey) return 'empty';
  const raw = localStorage.getItem(GRATITUDE_STORE_KEY);
  if (!raw) return 'empty';
  const json = await decryptBelief(raw);
  if (json === null) {
    console.warn('本機感恩密文與目前金鑰對不上，保留密文不動');
    gratitudeLocalStale = true;
    return 'stale';
  }
  try {
    gratitudes = JSON.parse(json) || [];
  } catch (e) {
    gratitudes = [];
  }
  return 'ok';
}

async function saveGratitudesToLocal(key = beliefKey) {
  if (!key || gratitudeLocalStale) return;
  localStorage.setItem(GRATITUDE_STORE_KEY, await encryptBelief(JSON.stringify(gratitudes), key));
}

function loadGratitudeUpdatedMap() {
  try {
    return JSON.parse(localStorage.getItem(GRATITUDE_UPDATED_KEY) || '{}');
  } catch (e) {
    return {};
  }
}

function saveGratitudeUpdatedMap(map) {
  localStorage.setItem(GRATITUDE_UPDATED_KEY, JSON.stringify(map));
}

// ── 雲端同步 ──

async function buildGratitudeCard(bucket, key, ts) {
  const items = gratitudes.filter(g => gratitudeBucket(g.date) === bucket);
  const meaning = await encryptBelief(JSON.stringify(items), key);
  if (meaning.length > GRATITUDE_CARD_MAX_CHARS) {
    throw new Error(`${bucket.slice(0, 7)} ${bucket.endsWith('a') ? '上' : '下'}半月的感恩太多，超過雲端單格上限，這部分沒有同步`);
  }
  return {
    id: gratitudeCardId(bucket),
    word: '__gratitude__',
    meaning,
    example: String(ts),
    pronunciation: '', category: '', audioUrl: '', lang: '',
    level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
  };
}

// 集合A 的月卡片，格式跟 pushBeliefsToNotion 一樣。收件匣要等推完才能刪，所以這裡另外寫一支可以 await 的
async function buildBeliefMonthCard(month, ts) {
  return {
    id: `${BELIEF_CARD_PREFIX}${month}__`,
    word: '__beliefs__',
    meaning: await encryptBelief(JSON.stringify(beliefs.filter(b => beliefMonthKey(b.date) === month))),
    example: String(ts),
    pronunciation: '', category: '', audioUrl: '', lang: '',
    level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
  };
}

function markGratitudeUpdated(bucket) {
  const map = loadGratitudeUpdatedMap();
  map[bucket] = Date.now();
  saveGratitudeUpdatedMap(map);
  pushGratitudesToNotion([bucket]);
}

// 去抖 600ms；排隊中的半月份累積起來一起推，不會被後一次呼叫蓋掉
function pushGratitudesToNotion(buckets = null) {
  if (!getNotionProxyUrl()) return;
  if (!beliefKey || gratitudeLocalStale) {
    localStorage.setItem(GRATITUDE_PENDING_PUSH_KEY, '1');
    return;
  }
  (buckets || [...new Set(gratitudes.map(g => gratitudeBucket(g.date)))]).forEach(b => gratitudePushQueue.add(b));
  clearTimeout(gratitudePushTimer);
  gratitudePushTimer = setTimeout(async () => {
    gratitudePushTimer = null;
    const list = [...gratitudePushQueue];
    gratitudePushQueue.clear();
    if (!beliefKey) {
      localStorage.setItem(GRATITUDE_PENDING_PUSH_KEY, '1');
      return;
    }
    const map = loadGratitudeUpdatedMap();
    for (const bucket of list) {
      try {
        saveCardToNotion(await buildGratitudeCard(bucket, beliefKey, map[bucket] || Date.now()), { silent: true });
      } catch (e) {
        console.warn('感恩推送失敗：', bucket, e);
        showToast(e.message);
      }
    }
  }, 600);
}

// 鎖著時漏推、而雲端根本沒有那張卡片的半月份（同 takePendingBeliefMonths）
function takePendingGratitudeBuckets(cloudCards) {
  if (!beliefKey || !localStorage.getItem(GRATITUDE_PENDING_PUSH_KEY)) return [];
  localStorage.removeItem(GRATITUDE_PENDING_PUSH_KEY);
  const cloud = new Set(cloudCards.map(c => gratitudeBucketFromCardId(c.id)));
  return [...new Set(gratitudes.map(g => gratitudeBucket(g.date)))].filter(b => !cloud.has(b));
}

async function mergeGratitudesFromCloud(notionCards) {
  inboxKeyCard = notionCards.find(c => c.id === INBOX_KEY_CARD_ID) || null;
  if (!beliefKey) return; // 未解鎖，不動本機密文

  const cloudCards = notionCards.filter(c => String(c.id).startsWith(GRATITUDE_CARD_PREFIX));
  const map = loadGratitudeUpdatedMap();
  const wasStale = gratitudeLocalStale;
  const staleBuckets = [];
  let changed = false;

  for (const card of cloudCards) {
    const bucket = gratitudeBucketFromCardId(card.id);
    const cloudAt = Number(card.example) || 0;
    // 本機密文是舊金鑰庫的：本機時間戳不算數，雲端解得開的一律拿
    const localAt = wasStale ? 0 : (Number(map[bucket]) || 0);
    if (cloudAt > localAt) {
      const json = await decryptBelief(card.meaning);
      if (json === null) {
        console.warn('雲端感恩資料解密失敗：', bucket);
        if (!gratitudeUndecryptable.includes(bucket)) gratitudeUndecryptable.push(bucket);
        continue;
      }
      gratitudeUndecryptable = gratitudeUndecryptable.filter(b => b !== bucket);
      try {
        const items = JSON.parse(json) || [];
        gratitudes = gratitudes.filter(g => gratitudeBucket(g.date) !== bucket).concat(items);
        map[bucket] = cloudAt;
        changed = true;
      } catch (e) {
        console.warn('感恩資料解析失敗：', bucket, e);
      }
    } else if (localAt > cloudAt) {
      staleBuckets.push(bucket);
    }
  }

  // 舊密文的情形：雲端每張都解開了（或雲端本來就一張都沒有）才算補齊，可以換掉本機那份
  if (wasStale && !gratitudeUndecryptable.length) {
    gratitudeLocalStale = false;
    changed = true;
  }
  if (changed && !gratitudeLocalStale) {
    saveGratitudeUpdatedMap(map);
    await saveGratitudesToLocal();
  }
  if (gratitudeLocalStale) return;
  const buckets = [...new Set([...staleBuckets, ...takePendingGratitudeBuckets(cloudCards)])];
  if (buckets.length) pushGratitudesToNotion(buckets);
}

// ── 資料操作 ──

function getGratitudesByDate(dateKey) {
  return gratitudes
    .filter(g => g.date === dateKey)
    .sort((a, b) => (a.time || a.createdAt || 0) - (b.time || b.createdAt || 0));
}

function dateHasGratitude(dateKey) {
  return !beliefLocked && gratitudes.some(g => g.date === dateKey);
}

// 這一天現在能不能寫：鎖著、本機是舊密文、或雲端那半個月解不開，都不行
function gratitudeWriteBlocked(dateKey) {
  if (!beliefKey) return '請先解鎖';
  if (gratitudeLocalStale) return '這台裝置的感恩紀錄還沒從雲端取回，暫時不能寫入';
  if (gratitudeUndecryptable.includes(gratitudeBucket(dateKey))) return '雲端這半個月的感恩目前解不開，為了不覆寫它，暫時不能寫入';
  return '';
}

// "YYYY-MM-DD" + "HH:MM" → 毫秒
function gratitudeTimeMs(dateKey, hhmm) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  const [hh, mm] = String(hhmm || '').split(':').map(Number);
  const now = new Date();
  return new Date(y, m - 1, d,
    Number.isFinite(hh) ? hh : now.getHours(),
    Number.isFinite(mm) ? mm : now.getMinutes()).getTime();
}

function formatClock(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

async function addGratitude(dateKey, text, hhmm) {
  const t = String(text || '').trim();
  if (!t || gratitudeWriteBlocked(dateKey)) return null;
  const now = Date.now();
  const item = {
    id: 'grat_' + now + '_' + Math.random().toString(36).slice(2, 7),
    date: dateKey,
    text: t,
    time: gratitudeTimeMs(dateKey, hhmm),
    createdAt: now,
    updatedAt: now,
    source: 'app',
  };
  gratitudes.push(item);
  await saveGratitudesToLocal();
  markGratitudeUpdated(gratitudeBucket(dateKey));
  return item;
}

async function updateGratitude(id, text, hhmm) {
  const item = gratitudes.find(g => g.id === id);
  const t = String(text || '').trim();
  if (!item || !t || gratitudeWriteBlocked(item.date)) return false;
  item.text = t;
  item.time = gratitudeTimeMs(item.date, hhmm);
  item.updatedAt = Date.now();
  await saveGratitudesToLocal();
  markGratitudeUpdated(gratitudeBucket(item.date));
  return true;
}

async function deleteGratitude(id) {
  const item = gratitudes.find(g => g.id === id);
  if (!item || gratitudeWriteBlocked(item.date)) return false;
  gratitudes = gratitudes.filter(g => g.id !== id);
  await saveGratitudesToLocal();
  markGratitudeUpdated(gratitudeBucket(item.date));
  return true;
}

// ── TG 收件匣 ──

function inboxKeyCardData() {
  try {
    return inboxKeyCard ? JSON.parse(inboxKeyCard.meaning || '{}') : null;
  } catch (e) {
    return null;
  }
}

function buildInboxKeyCard(pub, privEnc) {
  return {
    id: INBOX_KEY_CARD_ID,
    word: '__inboxkey__',
    meaning: JSON.stringify({ pub, priv: privEnc }),
    example: String(Date.now()),
    pronunciation: '', category: '', audioUrl: '', lang: '',
    level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
  };
}

// 取得收件匣私鑰；雲端還沒有金鑰卡片就產生一組。只在剛跟雲端拉過資料之後呼叫
// （inboxKeyCard 要是雲端的現況，否則會誤以為沒有而產生新的，蓋掉舊的那組）
async function ensureInboxKey() {
  if (inboxPrivKey) return inboxPrivKey;
  if (!beliefKey || !getNotionProxyUrl()) return null;
  const data = inboxKeyCardData();
  if (data && data.pub && data.priv) {
    const pkcs8 = await decryptBelief(data.priv);
    if (pkcs8 !== null) {
      try {
        inboxPrivKey = await crypto.subtle.importKey(
          'pkcs8', b64ToBytes(pkcs8), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']
        );
        return inboxPrivKey;
      } catch (e) {
        console.warn('收件匣私鑰匯入失敗：', e);
      }
    }
    // 換密碼時會一起重包私鑰，走到這裡代表那步沒成功。收件匣裡用舊公鑰加密的內容會讀不到，
    // 但不換的話之後 TG 傳來的也永遠讀不到
    console.warn('收件匣私鑰解不開，重新產生一組');
  }
  const kp = await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['encrypt', 'decrypt']
  );
  const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey));
  const card = buildInboxKeyCard({ n: jwk.n, e: jwk.e }, await encryptBelief(bytesToB64(pkcs8)));
  await NotionAPI.saveCard(card); // 公鑰要真的放上雲端，後端才加密得了
  inboxKeyCard = card;
  inboxPrivKey = kp.privateKey;
  return inboxPrivKey;
}

// "r1.<base64>.<base64>…" → 物件；解不開回傳 null
async function decryptInboxCipher(cipher) {
  const parts = String(cipher || '').split('.');
  if (parts[0] !== 'r1' || parts.length < 2 || !inboxPrivKey) return null;
  try {
    const chunks = [];
    for (const p of parts.slice(1)) {
      chunks.push(new Uint8Array(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, inboxPrivKey, b64ToBytes(p))));
    }
    const all = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
    let off = 0;
    chunks.forEach(c => { all.set(c, off); off += c.length; });
    return JSON.parse(new TextDecoder().decode(all));
  } catch (e) {
    return null;
  }
}

// 把收件匣的內容收進加密紀錄。解鎖後、每次同步完都會跑，沒東西就只是一次查詢
async function processInbox() {
  if (inboxBusy || !beliefKey || beliefLocalStale || gratitudeLocalStale || !getNotionProxyUrl()) return;
  inboxBusy = true;
  try {
    if (!(await ensureInboxKey())) return;
    const res = await proxyPost({ action: 'inboxList' });
    throwIfUnauthorized(res);
    if (!res.success || !Array.isArray(res.items) || !res.items.length) return;

    const items = res.items.slice().sort((a, b) => a.at - b.at); // 集合A 先於補它的非A
    const now = Date.now();
    const ackIds = [];
    const gBuckets = new Set();
    const bMonths = new Set();

    for (const it of items) {
      const data = await decryptInboxCipher(it.cipher);
      if (!data || typeof data.text !== 'string' || !data.text.trim()) {
        console.warn('收件匣有一則解不開，留在收件匣：', it.id);
        continue;
      }
      const text = data.text.trim();
      const date = habitDateKey(it.at);
      if (it.kind === 'gratitude') {
        if (gratitudeUndecryptable.includes(gratitudeBucket(date))) continue;
        const id = 'grat_tg_' + it.id;
        if (!gratitudes.some(g => g.id === id)) {
          gratitudes.push({ id, date, text, time: it.at, createdAt: it.at, updatedAt: now, source: 'tg' });
        }
        gBuckets.add(gratitudeBucket(date));
      } else if (it.kind === 'belief') {
        if (beliefUndecryptable.includes(beliefMonthKey(date))) continue;
        const id = 'belief_tg_' + it.id;
        if (!beliefs.some(b => b.id === id)) {
          beliefs.push({ id, date, belief: text, reframe: String(data.reframe || '').trim(), createdAt: it.at, updatedAt: now });
        }
        bMonths.add(beliefMonthKey(date));
      } else if (it.kind === 'reframe') {
        const target = beliefs.find(b => b.id === 'belief_tg_' + it.ref);
        if (target) {
          if (beliefUndecryptable.includes(beliefMonthKey(target.date))) continue;
          // 記下補過哪幾則，重跑時才不會重複接上去
          const applied = Array.isArray(target.tgReframes) ? target.tgReframes : [];
          if (!applied.includes(it.id)) {
            target.reframe = target.reframe ? `${target.reframe}\n${text}` : text;
            target.tgReframes = applied.concat(it.id);
            target.updatedAt = now;
          }
          bMonths.add(beliefMonthKey(target.date));
        } else {
          // 原本那則集合A 已經刪掉了：存成一則新的，內容不能丟
          if (beliefUndecryptable.includes(beliefMonthKey(date))) continue;
          const id = 'belief_tg_' + it.id;
          if (!beliefs.some(b => b.id === id)) {
            beliefs.push({ id, date, belief: '（從 TG 補的非A，原本的集合A 找不到了）', reframe: text, createdAt: it.at, updatedAt: now });
          }
          bMonths.add(beliefMonthKey(date));
        }
      } else {
        continue;
      }
      ackIds.push(it.id);
    }
    if (!ackIds.length) return;

    const gMap = loadGratitudeUpdatedMap();
    gBuckets.forEach(b => { gMap[b] = now; });
    saveGratitudeUpdatedMap(gMap);
    const bMap = loadBeliefUpdatedMap();
    bMonths.forEach(m => { bMap[m] = now; });
    saveBeliefUpdatedMap(bMap);
    await saveGratitudesToLocal();
    await saveBeliefsToLocal();

    // 雲端都推成功才刪收件匣。推到一半失敗的話，本機時間戳比雲端新，下次同步會補推；
    // 收件匣那幾則還在，下次再處理一次也不會重複
    for (const b of gBuckets) await NotionAPI.saveCard(await buildGratitudeCard(b, beliefKey, now));
    for (const m of bMonths) await NotionAPI.saveCard(await buildBeliefMonthCard(m, now));
    const ack = await proxyPost({ action: 'inboxAck', ids: ackIds });
    throwIfUnauthorized(ack);

    showToast(`已從 TG 收進 ${ackIds.length} 則`);
    renderHabitTracker();
    if ($('#gratitudeView')?.classList.contains('active')) renderGratitudeView();
    if ($('#beliefView')?.classList.contains('active')) renderBeliefView();
  } catch (e) {
    console.warn('處理 TG 收件匣失敗：', e);
  } finally {
    inboxBusy = false;
  }
}

// ── 畫面 ──

function gratitudeHabitRowHtml(cols) {
  const locked = beliefLocked;
  const cellsHtml = cols.map((ts, idx) => {
    const key = habitDateKey(ts);
    const has = dateHasGratitude(key);
    const prev = idx > 0 && dateHasGratitude(habitDateKey(cols[idx - 1]));
    const next = idx < cols.length - 1 && dateHasGratitude(habitDateKey(cols[idx + 1]));
    const cls = ['habit-check-cell', 'gratitude-check-cell'];
    if (has) cls.push('checked');
    if (has && prev) cls.push('connect-prev');
    if (has && next) cls.push('connect-next');
    if (locked) cls.push('is-locked');
    return `<td><button type="button" class="${cls.join(' ')}" data-date="${key}" aria-label="感恩 ${key}${locked ? '（未解鎖）' : ''}"><span class="habit-check-dot"></span></button></td>`;
  }).join('');
  // 鎖著的時候 gratitudes 是空的，算出 0 會誤導成「都沒寫」
  const streak = locked ? '–' : currentMonthMaxStreak(key => dateHasGratitude(key));
  return `<tr class="habit-gratitude-row">
    <td class="habit-name-col">
      <div class="habit-name-cell">
        <button type="button" class="habit-water-link habit-gratitude-link" aria-label="感恩：開啟感恩紀錄">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>
          <span>感恩</span>
          ${locked ? '<svg class="habit-lock-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-label="未解鎖"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' : ''}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </button>
      </div>
    </td>
    ${cellsHtml}
    <td class="habit-streak-col"><span class="habit-streak-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>${streak}</span></td>
  </tr>`;
}

function openGratitudeView(dateKey) {
  gratitudeViewDate = dateKey || habitDateKey(getToday());
  gratitudeEditingId = null;
  switchView('gratitude');
  window.scrollTo(0, 0);
}

function shiftGratitudeDate(days) {
  const next = addDays(waterDateTs(gratitudeViewDate || habitDateKey(getToday())), days);
  if (next > getToday()) return;
  gratitudeViewDate = habitDateKey(next);
  gratitudeEditingId = null;
  renderGratitudeView();
}

function gratitudeTextHtml(text) {
  return escapeHtml(text).replace(/\n/g, '<br>');
}

function renderGratitudeView() {
  const list = $('#gratitudeList');
  if (!list) return;
  checkBeliefUnlockExpiry(); // 背景時 setTimeout 未必跑得到，切進來補檢查一次逾時
  const todayKey = habitDateKey(getToday());
  if (!gratitudeViewDate || waterDateTs(gratitudeViewDate) > getToday()) gratitudeViewDate = todayKey;
  const key = gratitudeViewDate;
  const isToday = key === todayKey;
  $('#gratitudeDateLabel').textContent = formatWaterDate(key) + (isToday ? '・今天' : '');
  $('#gratitudeNextDay').disabled = isToday;

  const locked = beliefLocked;
  $('#gratitudeLockPanel').style.display = locked ? '' : 'none';
  $('#gratitudeContent').style.display = locked ? 'none' : '';
  $('#gratitudeTotal').style.visibility = locked ? 'hidden' : '';
  if (locked) {
    $('#gratitudeLockDesc').textContent = '感恩紀錄跟「集合A｜非A」用同一組加密密碼保護，雲端看到的是一串亂碼。解鎖後才看得到；TG 傳來的也會在解鎖時收進來。';
    return;
  }

  const blocked = gratitudeWriteBlocked(key);
  const warn = $('#gratitudeWarn');
  warn.style.display = blocked ? '' : 'none';
  warn.textContent = blocked ? `${blocked}。內容完整保存在雲端，沒有被刪除。` : '';
  $('#gratitudeAddForm').style.display = blocked ? 'none' : '';

  const items = getGratitudesByDate(key);
  $('#gratitudeCount').textContent = items.length;
  list.innerHTML = items.length ? items.map(g => {
    if (g.id === gratitudeEditingId) {
      return `<article class="gratitude-item is-editing" data-id="${g.id}">
        <div class="gratitude-edit-row">
          <input type="time" class="form-input gratitude-time-input" value="${formatClock(g.time || g.createdAt)}" aria-label="時間">
        </div>
        <textarea class="form-input gratitude-edit-text" rows="3" aria-label="感恩內容">${escapeHtml(g.text)}</textarea>
        <div class="gratitude-edit-actions">
          <button type="button" class="modal-btn cancel" data-act="cancel">取消</button>
          <button type="button" class="habit-add-btn gratitude-btn" data-act="save">儲存</button>
        </div>
      </article>`;
    }
    return `<article class="gratitude-item" data-id="${g.id}">
      <div class="gratitude-item-head">
        <time class="gratitude-time">${formatClock(g.time || g.createdAt)}</time>
        ${g.source === 'tg' ? '<span class="gratitude-source">TG</span>' : ''}
        <div class="gratitude-item-actions">
          <button type="button" class="gratitude-icon-btn" data-act="edit" aria-label="編輯"${blocked ? ' disabled' : ''}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
          </button>
          <button type="button" class="gratitude-icon-btn" data-act="delete" aria-label="刪除"${blocked ? ' disabled' : ''}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>
          </button>
        </div>
      </div>
      <p class="gratitude-text">${gratitudeTextHtml(g.text)}</p>
    </article>`;
  }).join('') : '<p class="gratitude-empty">這天還沒有感恩紀錄</p>';

  const timeInput = $('#gratitudeTimeInput');
  if (timeInput && !timeInput.dataset.touched) timeInput.value = formatClock(Date.now());
}

function initGratitudeView() {
  $('#gratitudeBackBtn').addEventListener('click', () => switchView('habit'));
  $('#gratitudePrevDay').addEventListener('click', () => shiftGratitudeDate(-1));
  $('#gratitudeNextDay').addEventListener('click', () => shiftGratitudeDate(1));
  $('#gratitudeUnlockBtn').addEventListener('click', () => {
    returnViewAfterUnlock = 'gratitude';
    switchView('belief');
  });
  $('#gratitudeTimeInput').addEventListener('input', e => { e.target.dataset.touched = '1'; });

  const add = async () => {
    const input = $('#gratitudeInput');
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    touchBeliefUnlock();
    const item = await addGratitude(gratitudeViewDate, text, $('#gratitudeTimeInput').value);
    if (!item) { showToast(gratitudeWriteBlocked(gratitudeViewDate) || '新增失敗'); return; }
    input.value = '';
    delete $('#gratitudeTimeInput').dataset.touched;
    renderGratitudeView();
    renderHabitTracker();
  };
  $('#gratitudeAddBtn').addEventListener('click', add);
  $('#gratitudeInput').addEventListener('keydown', e => {
    // 手機輸入法選字也會按 Enter，只認 ⌘／Ctrl＋Enter
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); add(); }
  });

  $('#gratitudeList').addEventListener('click', async e => {
    const btn = e.target.closest('[data-act]');
    const card = e.target.closest('.gratitude-item');
    if (!btn || !card) return;
    touchBeliefUnlock();
    const id = card.dataset.id;
    const act = btn.dataset.act;
    if (act === 'edit') {
      gratitudeEditingId = id;
      renderGratitudeView();
      card.parentElement?.querySelector('.gratitude-edit-text')?.focus();
    } else if (act === 'cancel') {
      gratitudeEditingId = null;
      renderGratitudeView();
    } else if (act === 'save') {
      const text = card.querySelector('.gratitude-edit-text').value;
      const time = card.querySelector('.gratitude-time-input').value;
      if (!text.trim()) { showToast('內容不能是空的'); return; }
      if (!(await updateGratitude(id, text, time))) { showToast('儲存失敗'); return; }
      gratitudeEditingId = null;
      renderGratitudeView();
    } else if (act === 'delete') {
      const item = gratitudes.find(g => g.id === id);
      if (!item) return;
      const preview = item.text.length > 30 ? item.text.slice(0, 30) + '…' : item.text;
      if (!confirm(`確定要刪除這則感恩嗎？此操作無法復原。\n\n「${preview}」`)) return;
      if (!(await deleteGratitude(id))) { showToast('刪除失敗'); return; }
      renderGratitudeView();
      renderHabitTracker();
    }
  });
}

/* ── 集合A／非A 日記 UI ── */

let beliefFilter = 'pending'; // 'all' | 'pending'；進分頁預設停在「待補非A」
let beliefEditingId = null; // 正在編輯的集合A id，null 代表新增

function formatBeliefDate(dateKey) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  return `${y}年${m}月${d}日`;
}

// 集合A 與非A 都可能是好幾段，換行要留著才讀得下去
function beliefTextHtml(text) {
  return escapeHtml(text).replace(/\n/g, '<br>');
}

// 一則集合A的顯示卡（彈窗與分頁共用）
function beliefItemHtml(item, { showDate = false } = {}) {
  const pending = !item.reframe;
  return `<div class="belief-item${pending ? ' pending' : ''}" data-belief-id="${item.id}">
    <div class="belief-item-head">
      ${showDate ? `<span class="belief-item-date">${formatBeliefDate(item.date)}</span>` : ''}
      ${pending ? '<span class="belief-badge">待補非A</span>' : ''}
      <div class="belief-item-actions">
        <button type="button" class="belief-edit-btn" data-belief-id="${item.id}" aria-label="編輯">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button type="button" class="belief-delete-btn" data-belief-id="${item.id}" aria-label="刪除">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    </div>
    <div class="belief-field">
      <span class="belief-field-label">集合A</span>
      <div class="belief-field-text is-belief">${beliefTextHtml(item.belief)}</div>
    </div>
    <div class="belief-field">
      <span class="belief-field-label">非A</span>
      <div class="belief-field-text${pending ? ' placeholder' : ''}">${pending ? '尚未寫下非A，之後想通了再回來補上' : beliefTextHtml(item.reframe)}</div>
    </div>
  </div>`;
}

// 新增／編輯共用的表單
function beliefFormHtml(item, dateKey) {
  return `<form class="belief-form" data-date="${dateKey}" data-belief-id="${item ? item.id : ''}">
    <label class="form-label" for="beliefInput">集合A</label>
    <textarea class="form-input belief-textarea" id="beliefInput" rows="3"
      placeholder="此刻腦中盤旋的念頭是什麼？" required>${item ? escapeHtml(item.belief) : ''}</textarea>
    <label class="form-label" for="reframeInput" style="margin-top:0.75rem">非A<span class="belief-optional">（可留白，之後補）</span></label>
    <textarea class="form-input belief-textarea" id="reframeInput" rows="3"
      placeholder="換個角度看，還可以怎麼理解這件事？">${item ? escapeHtml(item.reframe) : ''}</textarea>
    <div class="belief-form-actions">
      <button type="button" class="modal-btn cancel belief-cancel-btn">取消</button>
      <button type="submit" class="modal-btn confirm">${item ? '儲存' : '新增'}</button>
    </div>
  </form>`;
}

// ── 彈窗（從習慣追蹤點日期進來）──

function openBeliefModal(dateKey) {
  checkBeliefUnlockExpiry();
  if (beliefLocked) {
    // 鎖著就先把人帶去分頁解鎖，彈窗裡再塞一套解鎖流程只是重複
    switchView('belief');
    showToast('請先設定或輸入加密密碼');
    return;
  }
  const modal = $('#beliefModal');
  modal.dataset.date = dateKey;
  const holiday = window.Holidays?.get(dateKey);
  $('#beliefModalTitle').textContent = `${formatBeliefDate(dateKey)}${holiday ? ` ${holiday.name}` : ''} · 集合A`;
  beliefEditingId = null;
  renderBeliefModalBody();
  modal.classList.add('active');
}

function closeBeliefModal() {
  $('#beliefModal').classList.remove('active');
  beliefEditingId = null;
}

function renderBeliefModalBody({ showForm = false } = {}) {
  const modal = $('#beliefModal');
  const dateKey = modal.dataset.date;
  const body = $('#beliefModalBody');
  const items = getBeliefsByDate(dateKey);

  let html = '';
  if (items.length === 0 && !showForm) {
    html += '<p class="belief-modal-empty">這天還沒有紀錄。</p>';
  }
  items.forEach(item => {
    html += beliefEditingId === item.id
      ? beliefFormHtml(item, dateKey)
      : beliefItemHtml(item);
  });

  if (showForm && !beliefEditingId) {
    html += beliefFormHtml(null, dateKey);
  } else if (!beliefEditingId) {
    html += `<button type="button" class="belief-add-inline" id="beliefAddInline">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      新增集合A
    </button>`;
  }

  body.innerHTML = html;
  const ta = body.querySelector('.belief-textarea');
  if (ta) ta.focus();
}

// ── 分頁 ──

// 切換篩選：變數與 chip 的 active 樣式一起改，避免兩邊對不上
function setBeliefFilter(filter) {
  beliefFilter = filter;
  $$('.belief-chip').forEach(c => c.classList.toggle('active', c.dataset.filter === filter));
}

function renderBeliefView() {
  const lockPanel = $('#beliefLockPanel');
  const content = $('#beliefContent');
  if (!lockPanel || !content) return;

  // 背景時 setTimeout 未必跑得到，切進這一頁時補檢查一次逾時
  checkBeliefUnlockExpiry();

  // 鎖著時沒有金鑰，重新加密根本做不了，按鈕就不要出現；已經鎖著也不必再給上鎖鍵
  const passBtn = $('#changeBeliefPassBtn');
  if (passBtn) passBtn.style.display = beliefLocked ? 'none' : '';
  const lockBtn = $('#lockBeliefBtn');
  if (lockBtn) lockBtn.style.display = beliefLocked ? 'none' : '';

  if (beliefLocked) {
    lockPanel.style.display = '';
    content.style.display = 'none';
    const existing = hasBeliefVault();

    // 設了後端卻還沒同步成功時，無從得知雲端是否已有金鑰庫。此時若讓使用者
    // 「設定密碼」，會覆寫掉雲端金鑰卡片而使另一台裝置的內容永遠解不開，
    // 所以寧可擋著要求先連上線——只有純本機使用（沒設後端）才直接放行
    const mustWaitForCloud = !existing && !!getNotionProxyUrl() && !beliefCloudChecked;
    if (mustWaitForCloud) {
      $('#beliefLockTitle').textContent = '正在確認雲端資料';
      $('#beliefLockDesc').textContent = '還沒和雲端確認過是否已有加密日記。先確認再設定密碼，才不會覆蓋掉其他裝置的內容。';
      $('#beliefLockWarn').textContent = '若一直停在這裡，請到設定頁確認後端網址與存取密鑰。';
      $('#beliefPassInput').style.display = 'none';
      $('#beliefPassConfirm').style.display = 'none';
      $('#beliefUnlockBtn').textContent = '重新確認';
      return;
    }

    $('#beliefPassInput').style.display = '';
    $('#beliefLockTitle').textContent = existing ? '輸入加密密碼' : '設定加密密碼';
    const lockedDesc = {
      expiry: '閒置超過一小時已自動上鎖，內容原封不動。輸入密碼即可繼續。',
      manual: '已上鎖，內容原封不動。輸入密碼即可繼續。',
    };
    $('#beliefLockDesc').textContent = existing
      ? (lockedDesc[beliefLockReason] || '這台裝置還沒解鎖過。輸入你當初設定的密碼即可讀取內容。')
      : `所有內容會在這台裝置上加密後才儲存與上傳，雲端看到的是一串亂碼。密碼至少 ${BELIEF_MIN_PASS_LENGTH} 個字，建議用一句只有你想得到的話。`;
    $('#beliefLockWarn').textContent = existing
      ? ''
      : '密碼只存在你自己的裝置，沒有任何還原後門——忘記就再也解不開了。';
    $('#beliefPassConfirm').style.display = existing ? 'none' : '';
    $('#beliefUnlockBtn').textContent = existing ? '解鎖' : '設定密碼';
    $('#beliefPassInput').value = '';
    $('#beliefPassConfirm').value = '';
    return;
  }

  lockPanel.style.display = 'none';
  content.style.display = '';

  // 雲端有資料卻解不開時一定要講明白，並且明確告知「原始密文還在、沒有被刪掉」，
  // 否則使用者只會看到空白而以為紀錄不見了，進而做出更糟的補救動作
  const warnEl = $('#beliefDecryptWarn');
  if (beliefUndecryptable.length) {
    warnEl.style.display = '';
    warnEl.textContent = `雲端有 ${beliefUndecryptable.length} 個月份（${beliefUndecryptable.join('、')}）無法用目前的密碼解開，`
      + '通常是某台裝置重新設定過加密密碼。這些內容仍完整保存在雲端、沒有被刪除，'
      + '請先不要在這台裝置新增或編輯，避免覆寫掉它們。';
  } else {
    warnEl.style.display = 'none';
  }

  const term = ($('#beliefSearch').value || '').toLowerCase().trim();
  let list = [...beliefs];
  if (beliefFilter === 'pending') list = list.filter(b => !b.reframe);
  if (term) {
    list = list.filter(b =>
      (b.belief || '').toLowerCase().includes(term) ||
      (b.reframe || '').toLowerCase().includes(term)
    );
  }
  // 日期新到舊；同一天內先寫的在上面，讀起來才是當天的時序
  list.sort((a, b) => b.date.localeCompare(a.date) || (a.createdAt || 0) - (b.createdAt || 0));

  const emptyEl = $('#emptyBelief');
  const listEl = $('#beliefList');
  emptyEl.style.display = list.length === 0 ? '' : 'none';
  emptyEl.querySelector('p').textContent = beliefs.length === 0
    ? '還沒有任何紀錄，從習慣追蹤點日期或按上方「新增集合A」開始。'
    : '沒有符合條件的紀錄。';

  // 依日期分組
  let html = '';
  let lastDate = null;
  list.forEach(item => {
    if (item.date !== lastDate) {
      html += `<div class="belief-date-group">${formatBeliefDate(item.date)}</div>`;
      lastDate = item.date;
    }
    html += beliefEditingId === item.id
      ? beliefFormHtml(item, item.date)
      : beliefItemHtml(item);
  });
  listEl.innerHTML = html;
}

function initBelief() {
  // ── 解鎖面板 ──
  const doUnlock = async () => {
    const warn = $('#beliefLockWarn');

    // 還沒跟雲端確認過就先去確認，確認完重繪讓使用者接著輸入密碼
    if (!hasBeliefVault() && getNotionProxyUrl() && !beliefCloudChecked) {
      warn.textContent = '確認中...';
      const ok = await syncFromNotion();
      warn.textContent = ok ? '' : '仍然連不上雲端，請到設定頁按「測試連線」確認網址與密鑰。';
      renderBeliefView();
      return;
    }

    const pass = $('#beliefPassInput').value;
    if (!pass) return;

    if (!hasBeliefVault()) {
      if (pass.length < BELIEF_MIN_PASS_LENGTH) {
        warn.textContent = `密碼至少 ${BELIEF_MIN_PASS_LENGTH} 個字。`;
        return;
      }
      if (pass !== $('#beliefPassConfirm').value) {
        warn.textContent = '兩次輸入的密碼不一致。';
        return;
      }
      await createBeliefVault(pass);
      showToast('已建立加密日記');
    } else {
      const res = await unlockBeliefs(pass);
      if (res === 'stale') {
        // 密碼是對的，只是這台裝置存的密文是舊金鑰庫的，內容得從雲端拿
        warn.textContent = '密碼正確，但這台裝置存的是舊密碼加密的內容，需要連上雲端才能取回。請確認網路後再試一次。';
        return;
      }
      if (!res) {
        warn.textContent = '密碼不正確，資料未受影響。';
        $('#beliefPassInput').value = '';
        return;
      }
      showToast('已解鎖');
    }
    warn.textContent = '';
    renderBeliefView();
    renderHabitTracker(); // 圓點要跟著出現
    if (returnViewAfterUnlock === 'gratitude') {
      returnViewAfterUnlock = null;
      openGratitudeView(gratitudeViewDate);
    }
  };

  $('#beliefUnlockBtn').addEventListener('click', doUnlock);
  $('#beliefPassConfirm').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); doUnlock(); }
  });
  $('#beliefPassInput').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (hasBeliefVault()) doUnlock();
    else $('#beliefPassConfirm').focus();
  });

  // ── 逾時上鎖與手動上鎖 ──
  // 背景中的計時器不可靠（iOS 主畫面 web app 從背景復原還會走 bfcache），回到前景補檢查
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkBeliefUnlockExpiry();
  });
  window.addEventListener('pageshow', () => checkBeliefUnlockExpiry());

  // 在日記分頁或彈窗裡的任何動作都算「還在用」，把一小時重新起算。
  // 用捕獲階段掛在容器上，就不必在每個既有 handler 裡各補一行、日後新增的按鈕也自動涵蓋。
  // renderBeliefView 本身不能當作續期依據——它也會被背景同步呼叫，那樣永遠不會逾時
  ['#beliefView', '#beliefModal'].forEach(sel => {
    const el = $(sel);
    if (!el) return;
    ['pointerdown', 'keydown', 'input'].forEach(ev =>
      el.addEventListener(ev, touchBeliefUnlock, true));
  });

  $('#lockBeliefBtn').addEventListener('click', () => {
    if (beliefLocked) return;
    lockBeliefsAndRefresh('manual', '已上鎖，內容仍完整保存');
  });

  // ── 搜尋與篩選 ──
  $('#beliefSearch').addEventListener('input', () => renderBeliefView());
  $$('.belief-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      setBeliefFilter(chip.dataset.filter);
      renderBeliefView();
    });
  });

  // ── 更換加密密碼 ──
  const passModal = $('#beliefPassModal');
  const passWarn = $('#beliefPassWarn');
  const passSubmit = $('#beliefPassSubmit');
  const passFields = ['#beliefOldPass', '#beliefNewPass', '#beliefNewPassConfirm'];
  const closePassModal = () => {
    passModal.classList.remove('active');
    passFields.forEach(sel => { $(sel).value = ''; });
    passWarn.textContent = '';
  };

  $('#changeBeliefPassBtn').addEventListener('click', () => {
    if (beliefLocked) return;
    passWarn.textContent = '';
    passModal.classList.add('active');
    $('#beliefOldPass').focus();
  });
  $('#beliefPassCancel').addEventListener('click', closePassModal);
  passModal.addEventListener('click', e => {
    // 換密碼進行中不給關：關掉只是關掉畫面，重新加密還在跑
    if (e.target === passModal && !passSubmit.disabled) closePassModal();
  });

  const doRotate = async () => {
    if (passSubmit.disabled) return;
    const oldPass = $('#beliefOldPass').value;
    const newPass = $('#beliefNewPass').value;
    if (newPass !== $('#beliefNewPassConfirm').value) {
      passWarn.textContent = '兩次輸入的新密碼不一致。';
      return;
    }
    // 連點兩下會推出兩套金鑰，第二套會把第一套剛加密好的月卡片變成孤兒
    passSubmit.disabled = true;
    passSubmit.textContent = '更換中...';
    let res;
    try {
      res = await rotateBeliefPassphrase(oldPass, newPass, msg => { passWarn.textContent = msg; });
    } catch (e) {
      console.error('更換加密密碼失敗:', e);
      res = { ok: false, error: '更換過程出錯，請重新整理後確認內容是否完整。' };
    }
    passSubmit.disabled = false;
    passSubmit.textContent = '更換密碼';
    if (!res.ok) {
      passWarn.textContent = res.error;
      return;
    }
    closePassModal();
    showToast(`密碼已更換，${res.entries} 則內容重新加密完成`);
    renderBeliefView();
  };

  passSubmit.addEventListener('click', doRotate);
  $('#beliefNewPassConfirm').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); doRotate(); }
  });

  // 分頁的「新增集合A」預設寫今天
  $('#addBeliefBtn').addEventListener('click', () => openBeliefModal(habitDateKey(getToday())));

  // ── 彈窗 ──
  const modal = $('#beliefModal');
  $('#beliefModalClose').addEventListener('click', closeBeliefModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) closeBeliefModal();
  });

  // 兩個入口的互動邏輯一樣，用同一組 delegated handler
  [$('#beliefModalBody'), $('#beliefList')].forEach(root => {
    root.addEventListener('click', async e => {
      const isModal = root.id === 'beliefModalBody';

      if (e.target.closest('#beliefAddInline')) {
        beliefEditingId = null;
        renderBeliefModalBody({ showForm: true });
        return;
      }

      const editBtn = e.target.closest('.belief-edit-btn');
      if (editBtn) {
        beliefEditingId = editBtn.dataset.beliefId;
        isModal ? renderBeliefModalBody() : renderBeliefView();
        return;
      }

      const cancelBtn = e.target.closest('.belief-cancel-btn');
      if (cancelBtn) {
        beliefEditingId = null;
        isModal ? renderBeliefModalBody() : renderBeliefView();
        return;
      }

      const delBtn = e.target.closest('.belief-delete-btn');
      if (delBtn) {
        const item = beliefs.find(b => b.id === delBtn.dataset.beliefId);
        if (!item) return;
        const preview = item.belief.length > 20 ? item.belief.slice(0, 20) + '…' : item.belief;
        if (!confirm(`確定要刪除這筆紀錄嗎？此操作無法復原。\n\n「${preview}」`)) return;
        await deleteBelief(delBtn.dataset.beliefId);
        beliefEditingId = null;
        isModal ? renderBeliefModalBody() : renderBeliefView();
        renderHabitTracker();
        if (isModal) renderBeliefView();
        showToast('已刪除');
      }
    });

    root.addEventListener('submit', async e => {
      const form = e.target.closest('.belief-form');
      if (!form) return;
      e.preventDefault();
      const isModal = root.id === 'beliefModalBody';
      const beliefText = form.querySelector('#beliefInput').value;
      const reframeText = form.querySelector('#reframeInput').value;
      if (!beliefText.trim()) return;

      if (form.dataset.beliefId) {
        await updateBelief(form.dataset.beliefId, beliefText, reframeText);
      } else {
        await addBelief(form.dataset.date, beliefText, reframeText);
      }
      beliefEditingId = null;
      isModal ? renderBeliefModalBody() : renderBeliefView();
      renderHabitTracker(); // 更新日期下方的圓點
      if (isModal) renderBeliefView();
      showToast('已儲存');
    });
  });
}

// ── Add Form ──
function initAddForm() {
  $('#addForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    // 送出中就擋掉：按鈕雖然已 disabled，但在輸入框按 Enter 仍可能觸發 submit
    if (_isAddingCard) return;

    // Flush any lingering tag text before saving
    if ($('#addTagInput') && $('#addTagInput').value.trim()) {
      const text = $('#addTagInput').value.trim();
      const tags = $('#inputCategory').value ? $('#inputCategory').value.split(',') : [];
      if (!tags.includes(text)) tags.push(text);
      $('#inputCategory').value = tags.filter(Boolean).join(',');
      $('#addTagInput').value = '';
      _addTagInput?.renderChips();
    }

    const word = $('#inputWord').value.trim();
    const pronunciation = $('#inputPronunciation').value.trim();
    const meaning = $('#inputMeaning').value.trim();
    const example = $('#inputExample').value.trim();
    const category = $('#inputCategory').value.trim();
    const audioUrl = $('#inputAudioUrl').value.trim();
    const lang = getLangValue('inputLang');
    const imageUrl = _addImageUrl || '';
    const wantHabit = !!$('#inputHabitLink')?.checked;

    if (!word) return;
    if (!meaning && !imageUrl) {
      showToast('請輸入翻譯，或上傳圖片');
      return;
    }

    const newCard = {
      id: generateId(),
      word,
      pronunciation,
      meaning,
      example,
      category,
      audioUrl,
      imageUrl,
      lang,
      level: 0,
      nextReview: getToday(),
      createdAt: Date.now(),
      reviewCount: 0,
    };
    cards.push(newCard);
    saveCardsToLocal();

    // 存雲端成功才清表單。之前是先清再送，一旦上傳失敗使用者剛打的內容就沒了，只能整張重打
    setAddFormBusy(true);

    // Decouple network request from form submit lifecycle to prevent iOS Safari cancellation
    setTimeout(async () => {
      const ok = await saveCardToNotion(newCard, { silent: true });
      setAddFormBusy(false);

      if (!ok) {
        // 把剛剛樂觀寫入的本地卡片撤掉：表單內容還在，使用者重按就好，不會變成兩張
        // （本地留著也沒用，下次開 App 同步時會被雲端整包覆寫掉）
        cards = cards.filter(c => c.id !== newCard.id);
        saveCardsToLocal();
        showToast('儲存失敗，內容已保留，請確認連線後再送出一次');
        return;
      }

      if (wantHabit) setCardHabitLink(newCard, true);
      clearAddForm();
      updateCategoryDatalist();
      showToast(wantHabit && !getCardTags(newCard).length
        ? `「${word}」已加入知識庫（沒有標籤，未加入習慣追蹤）`
        : `「${word}」已成功加入知識庫！`);
    }, 100);
  });
}

// 送出期間鎖住按鈕，避免使用者以為沒反應而重複點擊送出兩張
function setAddFormBusy(busy) {
  _isAddingCard = busy;
  const btn = $('#submitBtn');
  if (!btn) return;
  btn.disabled = busy;
  const label = $('#submitBtnText');
  if (label) label.textContent = busy ? '儲存中...' : '加入知識庫';
}

function clearAddForm() {
  $('#addForm').reset();
  // Restore last-used language (form reset reverts to HTML default)
  const lastLang = localStorage.getItem('crystal_last_lang');
  if (lastLang && $('#inputLang')) {
    setLangValue('inputLang', lastLang);
  }
  // Also clear status texts
  const addStatus = $('#addAudioStatus');
  if (addStatus) { addStatus.style.display = 'none'; addStatus.textContent = ''; }
  $('#inputAudioUrl')._syncAudioFields?.();

  const translateStatus = $('#translateStatus');
  if (translateStatus) { translateStatus.style.display = 'none'; translateStatus.textContent = ''; }
  const imgStatus = $('#meaningImageStatus');
  if (imgStatus) { imgStatus.style.display = 'none'; imgStatus.textContent = ''; }
  _addImageUrl = '';
  _addTagInput?.setTags('');
  $('#inputWord').focus();
}

function showToast(message, durationMs = 2500) {
  const toast = $('#successToast');
  $('#toastMessage').textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), durationMs);
}
let toastTimer = null;

// ── Review System ──
function initReview() {
  // Flashcard flip
  $('#flashcard').addEventListener('click', () => {
    const card = $('#flashcard');
    card.classList.toggle('flipped');

    renderShadowResult();

    // Show rating when flipped
    if (card.classList.contains('flipped')) {
      setTimeout(() => {
        $('#ratingContainer').classList.add('visible');
      }, 300);
    } else {
      $('#ratingContainer').classList.remove('visible');
    }
  });

  // Speak buttons on flashcard
  $('#frontSpeakBtn').addEventListener('click', (e) => {
    e.stopPropagation(); // Don't flip the card
    if (currentReviewIndex < reviewQueue.length) {
      const card = reviewQueue[currentReviewIndex];
      const mode = $('#reviewModeSelect').value;
      if (mode === 'word-first' || mode === 'listen-first') {
        playOrSpeak(card, card.word, card.lang || 'en-US', e.currentTarget);
      } else {
        speakText(card.meaning, 'zh-TW', e.currentTarget);
      }
    }
  });

  $('#backSpeakBtn').addEventListener('click', (e) => {
    e.stopPropagation(); // Don't flip the card
    if (currentReviewIndex < reviewQueue.length) {
      const card = reviewQueue[currentReviewIndex];
      const mode = $('#reviewModeSelect').value;
      if (mode === 'word-first') {
        speakText(card.meaning, 'zh-TW', e.currentTarget);
      } else {
        // 純聽、測驗的背面都是外文
        playOrSpeak(card, card.word, card.lang || 'en-US', e.currentTarget);
      }
    }
  });

  // 複習卡上的「▶ 發音連結」：只播發音欄的連結，也不要翻面
  ['#frontSecondaryText', '#backSecondaryText'].forEach(sel => {
    $(sel).addEventListener('click', (e) => {
      const btn = e.target.closest('.pron-link-btn');
      if (!btn) return;
      e.stopPropagation();
      const card = reviewQueue[currentReviewIndex];
      if (card) playOrSpeak(card, card.word, card.lang || 'en-US', btn, getPronunciationUrl(card));
    });
  });

  // 記住上次用的複習模式（純聽要每天用，每次重選很煩）
  const savedMode = localStorage.getItem(REVIEW_MODE_KEY);
  if (savedMode && $(`#reviewModeSelect option[value="${savedMode}"]`)) $('#reviewModeSelect').value = savedMode;

  // Handle Review Mode switch mid-review
  $('#reviewModeSelect').addEventListener('change', () => {
    localStorage.setItem(REVIEW_MODE_KEY, $('#reviewModeSelect').value);
    if ($('#reviewView').classList.contains('active') && reviewQueue.length > 0 && currentReviewIndex < reviewQueue.length) {
      showCurrentCard();
    }
  });

  // Rating buttons
  $$('.rating-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const rating = parseInt(btn.dataset.rating);
      handleRating(rating);
    });
  });

  initShadowBar();
  initCommute();
}

const REVIEW_MODE_KEY = 'crystal_review_mode';

// 練習模式：從儀表板「全部再練一次」進來，複習今日打卡的卡。
// 只翻卡、不改 level／下次複習日／複習紀錄——同一天重複評分會讓 level 虛漲，排程就不準了
let practiceNextSession = false;
let isPracticeSession = false;

function startReviewSession() {
  const today = getToday();
  isPracticeSession = practiceNextSession;
  practiceNextSession = false;
  const activeCards = getReviewScopeCards();
  reviewQueue = isPracticeSession
    ? getCheckinTodayCards()
    : activeCards.filter(c => c.nextReview <= today);
  currentReviewIndex = 0;
  reviewStats = { total: reviewQueue.length, correct: 0, wrong: 0 };

  // Reset UI
  $('#reviewComplete').style.display = 'none';
  $('#flashcardContainer').style.display = 'none';
  $('#emptyReview').style.display = 'none';

  if (reviewQueue.length === 0) {
    $('#emptyReview').style.display = 'flex';
    $('#reviewProgressText').textContent = '0 / 0';
    $('#reviewProgressFill').style.width = '0%';
    $('#reviewSubtitle').textContent = getEffectiveReviewTags(getCardsByLang()).size
      ? '勾選的標籤裡目前沒有待複習的卡片'
      : '目前沒有待複習的卡片';
    return;
  }

  // Shuffle review queue
  shuffleArray(reviewQueue);

  $('#flashcardContainer').style.display = 'flex';
  $('#reviewSubtitle').textContent = isPracticeSession
    ? '練習模式：今日打卡的卡，評分不會改變 Level 和複習日'
    : '翻轉卡片查看答案';
  showCurrentCard();
}

function showCurrentCard() {
  if (currentReviewIndex >= reviewQueue.length) {
    finishReview();
    return;
  }

  const card = reviewQueue[currentReviewIndex];

  // Update progress
  $('#reviewProgressText').textContent = `${currentReviewIndex + 1} / ${reviewQueue.length}`;
  const progress = ((currentReviewIndex) / reviewQueue.length) * 100;
  $('#reviewProgressFill').style.width = `${progress}%`;

  // Reset flip state
  $('#flashcard').classList.remove('flipped');
  $('#ratingContainer').classList.remove('visible');

  // Set card content general items
  const levelNames = ['新學', '初學', '學習中', '熟悉中', '進階', '精通', '大師'];
  $('#cardLevelBadge').textContent = `Level ${card.level} — ${levelNames[Math.min(card.level, 6)]}`;
  $('#cardLevelBadgeBack').textContent = `Level ${card.level}`;
  $('#cardCategory').textContent = card.category || '';

  const mode = $('#reviewModeSelect').value;
  $('#backListenMeaning').style.display = 'none';
  resetShadowBar();

  if (mode === 'listen-first') {
    // 正面不給字，只放聲音；翻面才看到外文、讀音、中文
    $('#frontPrimaryText').className = 'card-listen-prompt';
    $('#frontPrimaryText').textContent = '仔細聽，想想是什麼意思';
    $('#frontSecondaryText').style.display = 'none';

    $('#backPrimaryText').className = 'card-word';
    $('#backPrimaryText').textContent = card.word;
    setPronunciationText($('#backSecondaryText'), card);
    $('#backSecondaryText').style.display = card.pronunciation ? 'block' : 'none';
    $('#backListenMeaning').textContent = card.meaning || '';
    $('#backListenMeaning').style.display = card.meaning ? 'block' : 'none';
    $('#backTertiaryText').textContent = card.example || '';
    $('#backTertiaryText').style.display = card.example ? 'block' : 'none';
    $('#backTertiaryText').scrollTop = 0;

    // 換卡多半發生在按評分鈕的當下（使用者手勢內），iOS 才放得出聲音；
    // 不在複習頁（例如同步完背景重整）就不要自己出聲
    if ($('#reviewView').classList.contains('active')) playCardForeign(card, $('#frontSpeakBtn'));

  } else if (mode === 'word-first') {
    // Front shows the Word
    $('#frontPrimaryText').className = 'card-word';
    $('#frontPrimaryText').textContent = card.word;
    setPronunciationText($('#frontSecondaryText'), card);
    $('#frontSecondaryText').style.display = card.pronunciation ? 'block' : 'none';

    // Back shows Meaning and Example
    $('#backPrimaryText').className = 'card-meaning';
    $('#backPrimaryText').textContent = card.meaning;
    $('#backSecondaryText').style.display = 'none'; // No pronunciation on back by default
    $('#backTertiaryText').textContent = card.example || '';
    $('#backTertiaryText').style.display = card.example ? 'block' : 'none';
    $('#backTertiaryText').scrollTop = 0;

  } else {
    // Front shows Meaning (Quiz mode)
    $('#frontPrimaryText').className = 'card-meaning';
    $('#frontPrimaryText').textContent = card.meaning;
    $('#frontSecondaryText').style.display = 'none';

    // Back shows Word, Pronunciation, Example
    $('#backPrimaryText').className = 'card-word';
    $('#backPrimaryText').textContent = card.word;

    setPronunciationText($('#backSecondaryText'), card);
    $('#backSecondaryText').style.display = card.pronunciation ? 'block' : 'none';

    $('#backTertiaryText').textContent = card.example || '';
    $('#backTertiaryText').style.display = card.example ? 'block' : 'none';
    $('#backTertiaryText').scrollTop = 0;
  }

  const record = getReviewRecordText(card);
  $('#cardRecordBack').textContent = record;
  $('#cardRecordBack').style.display = record ? '' : 'none';
  $('#cardRecordBack').classList.toggle('is-leech', isLeechCard(card));

  // Update schedule hints
  updateScheduleHints(card);

  // Show card image if present
  const cardImg = $('#cardImage');
  const cardImgFront = $('#cardImageFront');
  if (cardImg || cardImgFront) {
    if (card.imageUrl) {
      // Convert Google Drive share URL to direct embed URL
      const driveMatch = card.imageUrl.match(/\/file\/d\/([^/]+)/);
      const embedUrl = driveMatch
        ? `https://lh3.googleusercontent.com/d/${driveMatch[1]}`
        : card.imageUrl;
      if (cardImg) {
        cardImg.src = embedUrl;
        cardImg.style.display = 'block';
      }
      if (cardImgFront) {
        cardImgFront.src = embedUrl;
        cardImgFront.style.display = 'block';
      }
    } else {
      if (cardImg) {
        cardImg.style.display = 'none';
        cardImg.src = '';
      }
      if (cardImgFront) {
        cardImgFront.style.display = 'none';
        cardImgFront.src = '';
      }
    }
  }
}

function updateScheduleHints(card) {
  if (isPracticeSession) {
    ['#schedForgot', '#schedHard', '#schedGood', '#schedEasy'].forEach(sel => { $(sel).textContent = '練習'; });
    return;
  }
  // Forgot: reset to level 0
  const forgotDays = INTERVALS[0];
  $('#schedForgot').textContent = `重置 → 今天`;

  // Hard: stay same level
  const hardDays = INTERVALS[Math.min(card.level, INTERVALS.length - 1)];
  $('#schedHard').textContent = hardDays === 0 ? '今天再複習' : `${hardDays} 天後`;

  // Good: advance 1 level
  const goodLevel = Math.min(card.level + 1, INTERVALS.length - 1);
  const goodDays = INTERVALS[goodLevel];
  $('#schedGood').textContent = `${goodDays} 天後`;

  // Easy: advance 2 levels
  const easyLevel = Math.min(card.level + 2, INTERVALS.length - 1);
  const easyDays = INTERVALS[easyLevel];
  $('#schedEasy').textContent = `${easyDays} 天後`;
}

// 依評分更新一張卡的等級、下次複習日與複習紀錄（複習頁、日文遊戲共用）
function applyRating(card, rating, at = Date.now()) {
  const today = getToday();
  const max = INTERVALS.length - 1;
  if (rating === 0) card.level = 0;                                   // 忘記：從頭來
  else if (rating > 1) card.level = Math.min(card.level + rating - 1, max); // 記得 +1、簡單 +2；困難維持原級
  card.nextReview = rating === 0 ? today : addDays(today, INTERVALS[Math.min(card.level, max)]);
  card.reviewCount = (Number(card.reviewCount) || 0) + 1;
  // 複習紀錄：忘記次數、最近幾次評分、上次複習時間
  if (rating === 0) card.lapses = getCardLapses(card) + 1;
  card.ratingHistory = (String(card.ratingHistory || '') + RATING_MARKS[rating]).slice(-RATING_HISTORY_LEN);
  card.lastReviewed = at;
}

// ── 日文遊戲（game.html、escape.html）的答題結果 ──
// 遊戲只把結果放進 localStorage，不直接改卡片；等這裡同步完、拿到最新的卡片再記，才不會被雲端舊資料蓋掉
const GAME_RESULTS_KEY = 'crystal_game_results';

function readGameResults() {
  try {
    const list = JSON.parse(localStorage.getItem(GAME_RESULTS_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function applyGameResults() {
  const list = readGameResults();
  if (!list.length) return;
  localStorage.removeItem(GAME_RESULTS_KEY);
  const today = getToday();
  const changed = [];
  list.forEach(r => {
    const card = cards.find(c => c.id === r.id);
    // 已經在別處複習過的不重複記
    if (!card || card.nextReview > today || (Number(card.lastReviewed) || 0) >= r.at) return;
    applyRating(card, r.ok ? 2 : 1, r.at); // 一次答對算「記得」，答錯過算「困難」
    changed.push(card);
  });
  if (!changed.length) return;
  saveCardsToLocal();
  (async () => { for (const c of changed) await saveCardToNotion(c); })();
  showToast(`已把遊戲裡的 ${changed.length} 張到期卡記進複習`);
}

// ── 在遊戲裡存的字和句子 ──
// 雲端是正本，所以先寫雲端，成功才進本機、從待收清單拿掉；失敗就留著，下次同步再試
const GAME_PICKS_KEY = 'crystal_game_picks';
const GAME_CARD_TAG = '遊戲';
let gamePicksBusy = false;

function readGamePicks() {
  try {
    const list = JSON.parse(localStorage.getItem(GAME_PICKS_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

async function applyGamePicks() {
  if (gamePicksBusy) return;
  gamePicksBusy = true;
  let added = 0, failed = 0;
  try {
    for (const x of readGamePicks()) {
      const isOwned = () => cards.some(c => c.id === x.id || (isJapaneseLang(c.lang) && normalizeForCompare(c.word) === normalizeForCompare(x.w)));
      if (x.w && !isOwned()) {
        const card = {
          id: x.id, word: x.w, pronunciation: x.r || '', meaning: x.m || await gtxTranslate(x.w, 'ja') || '',
          example: `${x.ex || ''}\n\n出自遊戲「${x.from || ''}」`.trim(),
          category: GAME_CARD_TAG, audioUrl: '', imageUrl: '', lang: 'ja-JP',
          level: 0, nextReview: getToday(), createdAt: x.at || Date.now(), reviewCount: 0,
        };
        if (!await saveCardToNotion(card, { silent: true })) { failed++; continue; }
        if (!isOwned()) cards.push(card); // 等待期間可能剛好同步過，已經拿到這張了
        saveCardsToLocal();
        added++;
      }
      localStorage.setItem(GAME_PICKS_KEY, JSON.stringify(readGamePicks().filter(y => y.id !== x.id)));
    }
  } finally {
    gamePicksBusy = false;
  }
  if (added) {
    updateDashboard();
    if ($('#libraryView')?.classList.contains('active')) renderLibrary();
  }
  if (added || failed) showToast(`${added ? `遊戲裡存的 ${added} 個字句已加入知識庫` : ''}${added && failed ? '，' : ''}${failed ? `${failed} 個存不進雲端，下次同步再試` : ''}`);
}

function handleRating(rating) {
  const card = reviewQueue[currentReviewIndex];
  const originalCard = cards.find(c => c.id === card.id);

  if (!originalCard) return;

  if (isPracticeSession) {
    if (rating <= 1) reviewStats.wrong++;
    else reviewStats.correct++;
    currentReviewIndex++;
    setTimeout(() => showCurrentCard(), 300);
    return;
  }

  if (rating <= 1) reviewStats.wrong++;
  else reviewStats.correct++;
  applyRating(originalCard, rating);
  saveCardsToLocal();

  // Sync to Database in background
  saveCardToNotion(originalCard);

  // Animate to next card
  currentReviewIndex++;

  // Small delay for user feedback
  setTimeout(() => {
    showCurrentCard();
  }, 300);
}

function finishReview() {
  // Update streak — use UTC date so all timezones agree on the same date string
  const streak = loadStreak();
  const todayStr = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD" UTC
  if (streak.lastDate !== todayStr) {
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (streak.lastDate === yesterdayStr) {
      streak.count++;
    } else {
      streak.count = 1;
    }
    streak.lastDate = todayStr;
    saveStreak(streak);
  }

  // Show completion
  $('#flashcardContainer').style.display = 'none';
  $('#reviewComplete').style.display = 'flex';
  $('#reviewProgressFill').style.width = '100%';

  $('#completeTotal').textContent = reviewStats.total;
  $('#completeCorrect').textContent = reviewStats.correct;
  $('#completeWrong').textContent = reviewStats.wrong;

  // Animate numbers
  $$('.complete-stat-num').forEach(el => {
    const target = parseInt(el.textContent);
    el.textContent = '0';
    let current = 0;
    const increment = Math.max(1, Math.ceil(target / 15));
    const interval = setInterval(() => {
      current += increment;
      if (current >= target) {
        el.textContent = target;
        clearInterval(interval);
      } else {
        el.textContent = current;
      }
    }, 50);
  });
}

// ── Library ──
// 知識庫預設只顯示最近新增的卡片數量；點「顯示全部」後解除限制
const LIBRARY_DEFAULT_LIMIT = 21;
let libraryShowAll = false;

// ── 分類篩選的自訂下拉 ──
// 不用原生 <datalist>：iOS Safari 不會為它畫下拉選單，選項只會出現在鍵盤候選字條，
// 使用者看起來就是「點了沒反應」。
let _filterCategories = [];
// 「13-01」這種標籤的前綴（13）；展開過的組在這次開啟 App 期間都保持展開
const CATEGORY_GROUP_RE = /^(\d+)-\d+$/;
const _expandedCategoryGroups = new Set();

function renderCategorySuggestions() {
  const panel = $('#filterCategoryList');
  const input = $('#filterCategory');
  if (!panel || !input) return;

  const query = input.value.trim().toLowerCase();
  // 已完全等於某個分類時列出全部，方便直接改選其他分類
  const exact = _filterCategories.some(c => c.toLowerCase() === query);
  const list = (!query || exact)
    ? _filterCategories
    : _filterCategories.filter(c => c.toLowerCase().includes(query));

  if (list.length === 0) {
    closeCategorySuggestions();
    return;
  }
  const itemHtml = (cat, child) =>
    `<div class="filter-suggestion-item${child ? ' is-child' : ''}" role="option" data-val="${escapeHtml(cat)}">${escapeHtml(cat)}</div>`;

  // 正在打字篩選時直接平鋪結果：都已經縮小範圍了，再收合反而要多點一次
  if (query && !exact) {
    panel.innerHTML = list.map(cat => itemHtml(cat, false)).join('');
  } else {
    // 對話編號這類「13-01、13-02…」的標籤一章就十幾個，會把其他分類擠到很下面，
    // 依前綴收成一組，點組名才展開。只有一個的不收，收了反而多點一次
    const groups = new Map();
    list.forEach(cat => {
      const m = cat.match(CATEGORY_GROUP_RE);
      if (m) groups.set(m[1], [...(groups.get(m[1]) || []), cat]);
    });
    // 目前選的分類所在的組自動展開，不然打開下拉看不到自己選了哪個
    const cur = input.value.trim().match(CATEGORY_GROUP_RE);
    if (cur && exact) _expandedCategoryGroups.add(cur[1]);

    const rendered = new Set();
    panel.innerHTML = list.map(cat => {
      const m = cat.match(CATEGORY_GROUP_RE);
      const members = m && groups.get(m[1]);
      if (!members || members.length < 2) return itemHtml(cat, false);
      if (rendered.has(m[1])) return '';
      rendered.add(m[1]);
      const open = _expandedCategoryGroups.has(m[1]);
      return `<div class="filter-suggestion-group" role="button" aria-expanded="${open}" data-group="${escapeHtml(m[1])}">`
        + `<span class="filter-group-arrow">${open ? '▾' : '▸'}</span>${escapeHtml(m[1])}`
        + `<span class="filter-group-count">${members.length}</span></div>`
        + (open ? members.map(c => itemHtml(c, true)).join('') : '');
    }).join('');
  }
  panel.style.display = 'block';
  input.setAttribute('aria-expanded', 'true');
}

function openCategorySuggestions() {
  renderCategorySuggestions();
}

function closeCategorySuggestions() {
  const panel = $('#filterCategoryList');
  if (!panel) return;
  panel.style.display = 'none';
  $('#filterCategory')?.setAttribute('aria-expanded', 'false');
}

function clearLibraryCategoryFilter() {
  const input = $('#filterCategory');
  if (!input) return;
  input.value = '';
  $('#clearFilterCategory').style.display = 'none';
  input.closest('.filter-select-wrapper')?.classList.remove('has-value');
  closeCategorySuggestions();
}

function initCategorySuggestions() {
  const input = $('#filterCategory');
  const panel = $('#filterCategoryList');
  const wrapper = input?.closest('.filter-select-wrapper');
  if (!input || !panel || !wrapper) return;

  input.addEventListener('focus', openCategorySuggestions);
  // 已聚焦時再點一下可重新展開（例如剛選完關閉後）
  input.addEventListener('click', openCategorySuggestions);

  // pointerdown 擋掉預設行為，避免 input 先 blur 導致面板消失；但真正的選取等手指放開才做：
  // 選項把面板塞滿、沒有空白處，按下就選的話，手機上手指一碰面板就被選走，永遠捲不動
  let tap = null;
  panel.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.filter-suggestion-group, .filter-suggestion-item')) return;
    e.preventDefault();
    tap = { x: e.clientX, y: e.clientY, scroll: panel.scrollTop, target: e.target };
  });
  // 瀏覽器接手捲動時會送 pointercancel，這次就不算點擊
  panel.addEventListener('pointercancel', () => { tap = null; });
  panel.addEventListener('pointerup', (e) => {
    const start = tap;
    tap = null;
    if (!start) return;
    const moved = Math.abs(e.clientX - start.x) > 8 || Math.abs(e.clientY - start.y) > 8
      || panel.scrollTop !== start.scroll;
    if (moved) return;
    const group = start.target.closest('.filter-suggestion-group');
    if (group) {
      const key = group.dataset.group;
      if (_expandedCategoryGroups.has(key)) _expandedCategoryGroups.delete(key);
      else _expandedCategoryGroups.add(key);
      // 重繪會換掉整個面板，捲動位置要自己留著，不然展開後會跳回最上面
      const scroll = panel.scrollTop;
      renderCategorySuggestions();
      panel.scrollTop = scroll;
      return;
    }
    const item = start.target.closest('.filter-suggestion-item');
    if (!item) return;
    input.value = item.dataset.val;
    $('#clearFilterCategory').style.display = 'flex';
    wrapper.classList.add('has-value');
    libraryShowAll = false;
    closeCategorySuggestions();
    renderLibrary();
  });

  document.addEventListener('pointerdown', (e) => {
    // 不能用 wrapper.contains(e.target)：點組名時面板已先重繪，被點的元素脫離 DOM，
    // contains 會判成「點在外面」而把剛展開的選單關掉。composedPath 在派送當下就算好，不受重繪影響
    if (!e.composedPath().includes(wrapper)) closeCategorySuggestions();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeCategorySuggestions(); input.blur(); }
  });
}

function initLibrary() {
  const searchInput = $('#searchInput');
  const clearSearchBtn = $('#clearSearchInput');
  searchInput.addEventListener('input', () => {
    clearSearchBtn.style.display = searchInput.value ? 'flex' : 'none';
    libraryShowAll = false;
    renderLibrary();
  });
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearSearchBtn.style.display = 'none';
    libraryShowAll = false;
    searchInput.focus();
    renderLibrary();
  });
  const filterInput = $('#filterCategory');
  const clearBtn = $('#clearFilterCategory');
  const wrapper = filterInput.closest('.filter-select-wrapper');
  filterInput.addEventListener('input', () => {
    const hasValue = !!filterInput.value;
    clearBtn.style.display = hasValue ? 'flex' : 'none';
    wrapper.classList.toggle('has-value', hasValue);
    libraryShowAll = false;
    renderLibrary();
    openCategorySuggestions();
  });
  clearBtn.addEventListener('click', () => {
    filterInput.value = '';
    clearBtn.style.display = 'none';
    wrapper.classList.remove('has-value');
    libraryShowAll = false;
    filterInput.focus();
    renderLibrary();
    openCategorySuggestions();
  });
  initCategorySuggestions();
  initTagAudioBar();
  $('#libraryShowAllBtn').addEventListener('click', () => {
    libraryShowAll = true;
    renderLibrary();
  });
}

// 發音欄是網址時顯示成播放鈕，不把整串網址當拼音印出來
function setPronunciationText(el, card) {
  if (getPronunciationUrl(card)) el.innerHTML = pronLinkButtonHtml(card);
  else el.textContent = card.pronunciation || '';
}

const TAG_AUDIO_OPTIONS = [
  { v: 'auto', label: '自動', hint: '有自訂音源就播自訂音源，沒有才播發音／拼音欄的連結' },
  { v: 'pron', label: '發音／拼音', hint: '播發音／拼音欄的連結（這張卡沒有就照自動）' },
  { v: 'custom', label: '自訂音源', hint: '播自訂音源（這張卡沒有就照自動）' },
];

// 分類篩選剛好等於某個標籤、而且這個標籤底下有卡片的發音欄放連結時，才出現音源切換
function renderTagAudioBar(activeCards, filterCat) {
  const bar = $('#tagAudioBar');
  if (!bar) return;
  const q = String(filterCat || '').trim().toLowerCase();
  const tag = q ? [...new Set(activeCards.flatMap(getCardTags))].find(t => t.toLowerCase() === q) : null;
  const show = tag && (tagAudioSource[tag]
    || activeCards.some(c => getCardTags(c).includes(tag) && getPronunciationUrl(c)));
  if (!show) {
    bar.style.display = 'none';
    bar.innerHTML = '';
    delete bar.dataset.tag;
    return;
  }
  const cur = tagAudioSource[tag] || 'auto';
  bar.dataset.tag = tag;
  bar.innerHTML = `
    <span class="tag-audio-label">「${escapeHtml(tag)}」的卡片播放</span>
    <div class="tag-audio-seg" role="group" aria-label="${escapeHtml(tag)} 的預設音源">
      ${TAG_AUDIO_OPTIONS.map(o => `<button type="button" data-v="${o.v}" title="${o.hint}" aria-pressed="${o.v === cur}">${o.label}</button>`).join('')}
    </div>`;
  bar.style.display = 'flex';
}

function initTagAudioBar() {
  const bar = $('#tagAudioBar');
  if (!bar) return;
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-v]');
    const tag = bar.dataset.tag;
    if (!btn || !tag) return;
    const v = btn.dataset.v;
    if ((tagAudioSource[tag] || 'auto') === v) return;
    if (v === 'auto') delete tagAudioSource[tag];
    else tagAudioSource[tag] = v;
    saveTagAudioSource();
    markHabitsUpdated();
    renderLibrary();
    const label = TAG_AUDIO_OPTIONS.find(o => o.v === v).label;
    showToast(`「${tag}」的卡片改成播放：${label}`);
  });
}

// ── 相似卡片連結 ──
// 在備註寫一行「相似卡：日文句子」（多張用 ／ 隔開，或寫好幾行），知識庫卡片右上就會出現連結圖示，
// 點了跳到那張卡。對方那張也會自動連回來，不用兩邊都寫。只連同語言的卡
const SIMILAR_LINE_RE = /^\s*(?:相似卡|相似卡片|相關卡|相關卡片)\s*[：:]\s*(.*)$/;

function normalizeSimilarKey(s) {
  return String(s || '').toLowerCase().replace(/[\s、。，,.!?！？「」『』（）()…・~〜:：;；"'“”‘’]/g, '');
}

function parseSimilarRefs(example) {
  const refs = [];
  String(example || '').split('\n').forEach(line => {
    const m = line.match(SIMILAR_LINE_RE);
    if (m) m[1].split(/[／｜|]/).map(s => s.trim()).filter(Boolean).forEach(s => refs.push(s));
  });
  return refs;
}

function stripSimilarLines(example) {
  if (!example) return '';
  return example.split('\n').filter(line => !SIMILAR_LINE_RE.test(line)).join('\n').trim();
}

// 回傳 Map(卡片 id → 相似卡 id 陣列)。先找外文完全相同的卡（忽略標點空白），找不到再找外文包含這段字、而且只有一張的卡
function buildSimilarIndex(list) {
  const index = new Map();
  const withRefs = list.filter(c => c.example && c.example.includes('卡'));
  if (!withRefs.length) return index;
  const byLang = new Map();
  list.forEach(c => {
    const lang = getLangCode(c.lang);
    if (!byLang.has(lang)) byLang.set(lang, []);
    byLang.get(lang).push({ card: c, key: normalizeSimilarKey(c.word) });
  });
  const link = (a, b) => {
    if (a === b) return;
    if (!index.has(a)) index.set(a, []);
    if (!index.get(a).includes(b)) index.get(a).push(b);
  };
  withRefs.forEach(card => {
    const pool = byLang.get(getLangCode(card.lang)) || [];
    parseSimilarRefs(card.example).forEach(ref => {
      const key = normalizeSimilarKey(ref);
      if (!key) return;
      let hit = pool.find(p => p.key === key);
      if (!hit) {
        const partial = pool.filter(p => p.card.id !== card.id && p.key.includes(key));
        if (partial.length === 1) hit = partial[0];
      }
      if (!hit) return;
      link(card.id, hit.card.id);
      link(hit.card.id, card.id);
    });
  });
  return index;
}

function closeSimilarMenu() {
  document.querySelector('.similar-menu')?.remove();
}

function openSimilarMenu(btn, ids) {
  closeSimilarMenu();
  const menu = document.createElement('div');
  menu.className = 'similar-menu';
  menu.innerHTML = `<div class="similar-menu-title">相似卡片</div>` + ids.map(id => {
    const c = cards.find(x => x.id === id);
    if (!c) return '';
    return `<button type="button" class="similar-menu-item" data-id="${escapeHtml(id)}">
      <span class="similar-menu-word">${escapeHtml(c.word)}</span>
      <span class="similar-menu-meaning">${escapeHtml(c.meaning || '')}</span>
    </button>`;
  }).join('');
  document.body.appendChild(menu);
  const r = btn.getBoundingClientRect();
  const w = menu.offsetWidth;
  menu.style.top = `${r.bottom + window.scrollY + 4}px`;
  menu.style.left = `${Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) + window.scrollX}px`;
  menu.addEventListener('click', e => {
    const item = e.target.closest('.similar-menu-item');
    if (!item) return;
    closeSimilarMenu();
    jumpToLibraryCard(item.dataset.id);
  });
  setTimeout(() => {
    const onDown = e => {
      if (!menu.contains(e.target)) { closeSimilarMenu(); document.removeEventListener('pointerdown', onDown, true); }
    };
    document.addEventListener('pointerdown', onDown, true);
  });
}

// 捲到那張卡並閃一下。卡片沒顯示在畫面上（被搜尋、分類篩選或「只顯示最近」藏起來）時，改用它的外文去搜尋
function jumpToLibraryCard(id) {
  const target = cards.find(c => c.id === id);
  if (!target) { showToast('找不到這張卡，可能已經刪除'); return; }
  let el = document.querySelector(`#libraryGrid .library-card[data-id="${CSS.escape(id)}"]`);
  if (!el) {
    if (currentLangFilter !== 'all' && getLangLabel(target.lang) !== currentLangFilter) {
      showToast('這張卡在其他語言的知識庫'); return;
    }
    const filterInput = $('#filterCategory');
    if (filterInput.value) {
      filterInput.value = '';
      $('#clearFilterCategory').style.display = 'none';
      filterInput.closest('.filter-select-wrapper')?.classList.remove('has-value');
    }
    const searchInput = $('#searchInput');
    searchInput.value = target.word;
    $('#clearSearchInput').style.display = 'flex';
    libraryShowAll = false;
    renderLibrary();
    el = document.querySelector(`#libraryGrid .library-card[data-id="${CSS.escape(id)}"]`);
    if (!el) return;
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('similar-flash');
  void el.offsetWidth;
  el.classList.add('similar-flash');
  setTimeout(() => el.classList.remove('similar-flash'), 2200);
}

function renderLibrary() {
  closeSimilarMenu();
  const grid = $('#libraryGrid');
  const searchTerm = $('#searchInput').value.toLowerCase().trim();
  const filterCat = $('#filterCategory').value;

  const activeCards = getCardsByLang();
  maybeHintLangOrder();

  // Update category filter
  updateCategoryFilter(activeCards);
  renderTagAudioBar(activeCards, filterCat);
  // 看圖學日文：只看卡片實際的語言，主項目改過名也認得
  window.Pictures?.mount($('#pictureStrip'), activeCards.length > 0 && activeCards.every(c => isJapaneseLang(c.lang)) && !searchTerm && !filterCat);

  // Filter cards
  let filtered = [...activeCards];

  if (searchTerm) {
    filtered = filtered.filter(c =>
      c.word.toLowerCase().includes(searchTerm) ||
      c.meaning.toLowerCase().includes(searchTerm) ||
      (c.pronunciation && c.pronunciation.toLowerCase().includes(searchTerm)) ||
      (c.example && c.example.toLowerCase().includes(searchTerm))
    );
  }

  if (filterCat) {
    const filterCatLower = filterCat.toLowerCase();
    filtered = filtered.filter(c => {
      if (!c.category) return false;
      const tags = c.category.split(',').map(t => t.trim().toLowerCase());
      return tags.some(t => t.includes(filterCatLower));
    });
  }

  // Sort by creation date (newest first)
  filtered.sort((a, b) => b.createdAt - a.createdAt);

  // 預設(無搜尋、無分類篩選且未展開)只顯示最近新增的 N 張
  const isDefaultView = !searchTerm && !filterCat && !libraryShowAll;
  const totalCount = filtered.length;
  const truncated = isDefaultView && totalCount > LIBRARY_DEFAULT_LIMIT;
  if (truncated) {
    filtered = filtered.slice(0, LIBRARY_DEFAULT_LIMIT);
  }

  // 更新「顯示全部」提示列
  const showAllBar = $('#libraryShowAllBar');
  if (showAllBar) {
    if (truncated) {
      $('#libraryShowAllHint').textContent = `顯示最近 ${LIBRARY_DEFAULT_LIMIT} 張，共 ${totalCount} 張`;
      showAllBar.style.display = 'flex';
    } else {
      showAllBar.style.display = 'none';
    }
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" id="emptyLibrary" style="grid-column: 1 / -1;">
        <div class="empty-icon">${activeCards.length === 0 ? ICON_INBOX : ICON_SEARCH}</div>
        <h3>${activeCards.length === 0 ? '此語言的知識庫是空的' : '找不到結果'}</h3>
        <p>${activeCards.length === 0 ? '開始新增字句來建立你的學習庫吧！' : '試試其他搜尋關鍵字'}</p>
      </div>`;
    return;
  }

  const levelNames = ['新學', '初學', '學習中', '熟悉中', '進階', '精通', '大師'];
  const checkinTodayKey = todayKey();
  const similarIndex = buildSimilarIndex(activeCards);

  grid.innerHTML = filtered.map(card => {
    const similarIds = similarIndex.get(card.id) || [];
    const shownExample = stripSimilarLines(card.example);
    const levelClass = `level-${Math.min(card.level, 6)}`;
    const levelText = levelNames[Math.min(card.level, 6)];
    const nextReview = getRelativeDay(card.nextReview);
    // 兩個音源都有時，喇叭旁標出現在會播哪一個
    const resolvedUrl = resolveCardAudioUrl(card);
    const speakSrc = card.audioUrl && getPronunciationUrl(card)
      ? (resolvedUrl === getPronunciationUrl(card) ? '發音' : '自訂')
      : '';

    return `
      <div class="library-card ${levelClass}" data-id="${card.id}">
        <div class="library-card-header">
          <div class="library-card-title">
            <div class="library-card-word">${escapeHtml(card.word)}</div>
            ${getPronunciationUrl(card)
              ? pronLinkButtonHtml(card)
              : card.pronunciation ? `<div class="library-card-pronunciation">${escapeHtml(card.pronunciation)}</div>` : ''}
          </div>
          <div class="library-card-actions">
            <button class="library-speak-btn${speakSrc ? ' has-src' : ''}" title="播放發音" data-id="${escapeHtml(card.id)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>${speakSrc ? `<span class="speak-src">${speakSrc}</span>` : ''}
            </button>
            ${similarIds.length ? `<button class="card-action-btn similar" title="相似卡片（${similarIds.length}）" data-id="${escapeHtml(card.id)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>${similarIds.length > 1 ? `<span class="similar-count">${similarIds.length}</span>` : ''}
            </button>` : ''}
            <button class="card-action-btn edit" title="編輯" data-id="${card.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
            </button>
            <button class="card-action-btn delete" title="刪除" data-id="${card.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
        <div class="library-card-meaning">${escapeHtml(card.meaning)}</div>
        ${shownExample ? `<div class="library-card-example">${escapeHtml(shownExample)}</div><button class="example-expand-btn" style="display:none" aria-expanded="false">展開 ▾</button>` : ''}
        ${getReviewRecordText(card) ? `<div class="library-card-record${isLeechCard(card) ? ' is-leech' : ''}" title="忘記次數 · 最近評分（✗忘記 △困難 ○記得 ◎簡單）· 上次複習">${escapeHtml(getReviewRecordText(card))}</div>` : ''}
        <div class="library-card-footer">
          ${card.category ? `<span class="library-card-tag">${escapeHtml(card.category)}</span>` : '<span></span>'}
          <div style="display:flex; align-items:center; gap:0.75rem;">
            <span class="library-card-level ${levelClass}">${levelText}</span>
            <span class="library-card-next"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>${nextReview}</span>
          </div>
        </div>
        <div class="library-card-checkin">
          <div class="checkin-left">
            <label class="checkin-label" title="打勾即完成今日打卡，每日 00:00 (+8) 更新">
              <input type="checkbox" class="card-checkin-box" data-id="${card.id}" ${isCardChecked(card.id, checkinTodayKey) ? 'checked' : ''}>
              <span>今日打卡</span>
            </label>
            <span class="checkin-total-badge" data-id="${card.id}" title="累計打卡次數">${cardCheckTotal(card.id)}</span>
          </div>
          <button type="button" class="card-record-btn" data-id="${card.id}" title="查看打卡紀錄">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 2v4M16 2v4"/></svg>
            打卡紀錄
          </button>
        </div>
      </div>`;
  }).join('');

  // Attach delete listeners
  grid.querySelectorAll('.card-action-btn.delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTargetId = btn.dataset.id;
      $('#deleteModal').classList.add('active');
    });
  });

  // Attach edit listeners
  grid.querySelectorAll('.card-action-btn.edit').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditModal(btn.dataset.id);
    });
  });

  grid.querySelectorAll('.card-action-btn.similar').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const ids = similarIndex.get(btn.dataset.id) || [];
      if (ids.length === 1) jumpToLibraryCard(ids[0]);
      else openSimilarMenu(btn, ids);
    });
  });

  // Attach speak listeners in library
  grid.querySelectorAll('.library-speak-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = cards.find(c => c.id === btn.dataset.id);
      if (card) playOrSpeak(card, card.word, card.lang || 'en-US', btn);
    });
  });

  grid.querySelectorAll('.pron-link-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = cards.find(c => c.id === btn.dataset.id);
      if (card) playOrSpeak(card, card.word, card.lang || 'en-US', btn, getPronunciationUrl(card));
    });
  });

  // Attach 今日打卡 checkbox listeners
  grid.querySelectorAll('.card-checkin-box').forEach(box => {
    box.addEventListener('click', (e) => e.stopPropagation());
    box.addEventListener('change', () => {
      toggleCardCheck(box.dataset.id);
    });
  });

  // Attach 打卡紀錄 button listeners
  grid.querySelectorAll('.card-record-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openCardRecordModal(btn.dataset.id);
    });
  });

  // 備註展開/收合
  grid.querySelectorAll('.library-card-example').forEach(el => {
    if (el.scrollHeight > el.clientHeight + 2) {
      const btn = el.nextElementSibling;
      if (btn?.classList.contains('example-expand-btn')) btn.style.display = 'inline-block';
    }
  });
  grid.querySelectorAll('.example-expand-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const exEl = btn.previousElementSibling;
      const expanded = exEl.classList.toggle('expanded');
      btn.setAttribute('aria-expanded', expanded);
      btn.textContent = expanded ? '收合 ▴' : '展開 ▾';
    });
  });
}

// Tracks the old audio URL when the user opens the edit modal
let editOldAudioUrl = null;
// Tracks a new audio URL that was uploaded during this edit session (to prompt old-file cleanup on save)
let pendingOldAudioFileIdForEdit = null;
// 開啟編輯時的表單快照，用來判斷「使用者到底有沒有改過東西」
let editFormSnapshot = '';

// 把編輯表單當下的所有值串成一個字串，兩次比對就知道有沒有動過。
// 音源的起始秒數／開新分頁其實會寫回 audioUrl，但還沒 flush 的情況也一起收進來
function snapshotEditForm() {
  const val = (sel) => $(sel)?.value ?? '';
  return JSON.stringify([
    val('#editWord'), val('#editPronunciation'), val('#editMeaning'), val('#editExample'),
    val('#editCategory'), val('#editTagInput'),
    val('#editAudioUrl'), val('#editAudioStart'), $('#editAudioNewTab')?.checked ? 1 : 0,
    val('#editImageUrl'), val('#editLang'), val('#editLangCustom'),
    $('#editHabitLink')?.checked ? 1 : 0
  ]);
}

function isEditFormDirty() {
  return snapshotEditForm() !== editFormSnapshot;
}

function openEditModal(id) {
  const card = cards.find(c => c.id === id);
  if (!card) return;

  // Reset pending state
  editOldAudioUrl = card.audioUrl || '';
  pendingOldAudioFileIdForEdit = null;

  $('#editCardId').value = card.id;
  $('#editWord').value = card.word || '';
  $('#editPronunciation').value = card.pronunciation || '';
  $('#editMeaning').value = card.meaning || '';
  $('#editExample').value = card.example || '';
  // Use tag-input to populate category chips
  _editTagInput?.setTags(card.category || '');
  $('#editAudioUrl').value = card.audioUrl || '';
  $('#editAudioUrl')._syncAudioFields?.();
  setLangValue('editLang', getLangLabel(card.lang) || card.lang || '');
  const habitLinkBox = $('#editHabitLink');
  if (habitLinkBox) habitLinkBox.checked = isCardHabitLinked(card.id);
  // Populate imageUrl hidden field
  $('#editImageUrl').value = card.imageUrl || '';
  _editImageUrl = card.imageUrl || '';

  // Reset edit status UI
  const statusEl = $('#editAudioStatus');
  if (statusEl) { statusEl.style.display = 'none'; statusEl.textContent = ''; }
  const imgStatusEl = $('#editMeaningImageStatus');
  if (imgStatusEl) {
    imgStatusEl.style.display = 'none';
    imgStatusEl.className = _editImageUrl ? 'audio-status success' : 'audio-status';
    imgStatusEl.textContent = _editImageUrl ? '已有圖片' : '';
  }
  const editTransStatusEl = $('#editTranslateStatus');
  if (editTransStatusEl) { editTransStatusEl.style.display = 'none'; editTransStatusEl.textContent = ''; }

  $('#editModal').classList.add('active');
  editFormSnapshot = snapshotEditForm();
}

// Keeps the category suggestions dropdown updated
function updateCategoryDatalist() {
  const datalist = $('#categoryList');
  if (!datalist) return;

  const allTags = [];
  cards.forEach(c => {
    if (c.category) {
      c.category.split(',').forEach(tag => allTags.push(tag.trim()));
    }
  });
  const categories = [...new Set(allTags)].filter(Boolean).sort();
  datalist.innerHTML = categories.map(cat => `<option value="${escapeHtml(cat)}">`).join('');
}

function updateCategoryFilter(activeCards) {
  const allTags = [];
  activeCards.forEach(c => {
    if (c.category) {
      c.category.split(',').forEach(tag => allTags.push(tag.trim()));
    }
  });
  // 供自訂下拉使用；面板開啟中則同步刷新內容
  _filterCategories = [...new Set(allTags)].filter(Boolean).sort();
  if ($('#filterCategoryList')?.style.display === 'block') renderCategorySuggestions();
}

// ── Modal ──
function initModal() {
  $('#cancelDelete').addEventListener('click', () => {
    $('#deleteModal').classList.remove('active');
    deleteTargetId = null;
  });

  $('#confirmDelete').addEventListener('click', async () => {
    if (deleteTargetId) {
      // Find the card before removing it so we can check its audioUrl
      const deletedCard = cards.find(c => c.id === deleteTargetId);
      cards = cards.filter(c => c.id !== deleteTargetId);
      saveCardsToLocal();
      if (deletedCard && isCardHabitLinked(deletedCard.id)) setCardHabitLink(deletedCard, false);
      renderLibrary();
      showToast('卡片已刪除');

      // Await to ensure mobile browsers don't kill the request
      await deleteCardFromNotion(deleteTargetId);

      // Silently delete Drive image if applicable (no confirm dialog)
      if (deletedCard && deletedCard.imageUrl) {
        const imgFileId = extractDriveFileId(deletedCard.imageUrl);
        if (imgFileId) tryDeleteDriveAudio(imgFileId);
      }

      // Offer to delete Drive audio if applicable
      if (deletedCard && deletedCard.audioUrl) {
        const fileId = extractDriveFileId(deletedCard.audioUrl);
        if (fileId && !isAudioSharedWithOtherCards(fileId, deleteTargetId)) {
          // Small delay so the delete modal closes first
          setTimeout(() => {
            if (confirm('是否一起從 Google Drive 刪除這張卡片的音檔？\n（僅會刪除由本系統上傳的檔案）')) {
              tryDeleteDriveAudio(fileId);
            }
          }, 300);
        }
      }
    }
    $('#deleteModal').classList.remove('active');
    deleteTargetId = null;
  });

  // Close on overlay click (Delete Modal)
  $('#deleteModal').addEventListener('click', (e) => {
    if (e.target === $('#deleteModal')) {
      $('#deleteModal').classList.remove('active');
      deleteTargetId = null;
    }
  });

  // Card Check-in Record Modal
  const cardRecordModal = $('#cardRecordModal');
  if (cardRecordModal) {
    $('#cardRecordClose').addEventListener('click', () => cardRecordModal.classList.remove('active'));
    cardRecordModal.addEventListener('click', (e) => {
      if (e.target === cardRecordModal) cardRecordModal.classList.remove('active');
    });
    initHabitDragScroll($('#cardRecordScroll'));
  }

  // Edit Modal Event Listeners
  const closeEditModal = () => {
    $('#editModal').classList.remove('active');
    const ets = $('#editTranslateStatus');
    if (ets) { ets.style.display = 'none'; ets.textContent = ''; }
  };

  $('#cancelEdit').addEventListener('click', closeEditModal);

  // 點編輯視窗以外的區域就關閉。用 mousedown 的起點一起判斷，
  // 避免在表單裡拖曳選字、放開時剛好落在遮罩上而誤關
  const editModalEl = $('#editModal');
  let editDownOnOverlay = false;
  editModalEl.addEventListener('mousedown', (e) => {
    editDownOnOverlay = e.target === editModalEl;
  });
  editModalEl.addEventListener('click', (e) => {
    const clickedOverlay = e.target === editModalEl && editDownOnOverlay;
    editDownOnOverlay = false;
    if (!clickedOverlay) return;
    // 沒動過就直接關；改過才問一次，避免誤觸把沒存的內容丟掉
    if (isEditFormDirty()) {
      $('#discardEditModal').classList.add('active');
    } else {
      closeEditModal();
    }
  });

  $('#keepEditing').addEventListener('click', () => {
    $('#discardEditModal').classList.remove('active');
  });

  $('#confirmDiscardEdit').addEventListener('click', () => {
    $('#discardEditModal').classList.remove('active');
    closeEditModal();
  });

  $('#discardEditModal').addEventListener('click', (e) => {
    if (e.target === $('#discardEditModal')) {
      $('#discardEditModal').classList.remove('active');
    }
  });

  $('#editForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    // Flush any lingering tag text before saving
    if ($('#editTagInput') && $('#editTagInput').value.trim()) {
      const text = $('#editTagInput').value.trim();
      const tags = $('#editCategory').value ? $('#editCategory').value.split(',') : [];
      if (!tags.includes(text)) tags.push(text);
      $('#editCategory').value = tags.filter(Boolean).join(',');
      $('#editTagInput').value = '';
      _editTagInput?.renderChips();
    }
    const id = $('#editCardId').value;
    const card = cards.find(c => c.id === id);
    if (!card) return;

    const newAudioUrl = $('#editAudioUrl').value.trim();
    const oldFileId = extractDriveFileId(editOldAudioUrl);
    const newFileId = extractDriveFileId(newAudioUrl);

    card.word = $('#editWord').value.trim();
    card.pronunciation = $('#editPronunciation').value.trim();
    card.meaning = $('#editMeaning').value.trim();
    card.example = $('#editExample').value.trim();
    card.category = $('#editCategory').value.trim();
    const newImageUrl = $('#editImageUrl').value.trim() || '';
    const oldImageFileId = extractDriveFileId(card.imageUrl);
    const newImageFileId = extractDriveFileId(newImageUrl);

    card.imageUrl = newImageUrl !== '' ? newImageUrl : (card.imageUrl || '');
    // Validate: meaning required unless image present
    if (!card.meaning && !card.imageUrl) {
      showToast('請輸入翻譯，或上傳圖片');
      return;
    }
    card.audioUrl = newAudioUrl;
    card.lang = getLangValue('editLang');

    saveCardsToLocal();
    // 勾了「加入習慣追蹤」或原本就有連結（標籤可能改過，要跟著搬）才動習慣
    const wantHabit = !!$('#editHabitLink')?.checked;
    if (wantHabit || isCardHabitLinked(card.id)) setCardHabitLink(card, wantHabit);
    renderLibrary();
    showToast(wantHabit && !getCardTags(card).length ? '卡片已更新（沒有標籤，未加入習慣追蹤）' : '卡片已更新');
    $('#editModal').classList.remove('active');

    // Decouple from submit event lifecycle
    setTimeout(() => {
      saveCardToNotion(card);
    }, 100);

    // Offer to delete old Drive audio if it changed and old file is from our system
    if (oldFileId && oldFileId !== newFileId && !isAudioSharedWithOtherCards(oldFileId, id)) {
      setTimeout(() => {
        if (confirm('舊音源是否一起從 Google Drive 刪除？\n（僅會刪除由本系統上傳的檔案）')) {
          tryDeleteDriveAudio(oldFileId);
        }
      }, 300);
    }

    // Silently delete old Drive image if it changed
    if (oldImageFileId && oldImageFileId !== newImageFileId && !isAudioSharedWithOtherCards(oldImageFileId, id)) {
      tryDeleteDriveAudio(oldImageFileId);
    }
  });

}

// ── Settings ──
// 版號直接讀 index.html 上 app.js?v=… 的 cache busting 版號，
// 不另外維護一份常數，才不會出現「畫面顯示新版、實際載到舊快取」的落差
function getAppVersion() {
  const src = document.querySelector('script[src*="app.js"]')?.getAttribute('src') || '';
  return src.split('?v=')[1] || '';
}

function renderAppVersion() {
  const el = $('#settingsVersion');
  if (!el) return;
  const v = getAppVersion();
  el.textContent = v ? `Crystal Learning v${v}` : 'Crystal Learning';
}

// 設定頁「發音聲音」：列出卡片用到的語言，各自選聲音、可以試聽，按「儲存設定」才生效
const TTS_SAMPLES = {
  en: 'Nice to meet you.', ja: 'はじめまして。よろしくお願いします。', zh: '很高興認識你。', ko: '만나서 반갑습니다.',
  fr: 'Enchanté de vous rencontrer.', de: 'Freut mich, Sie kennenzulernen.', es: 'Mucho gusto en conocerte.',
  it: 'Piacere di conoscerti.', pt: 'Prazer em conhecer você.', th: 'ยินดีที่ได้รู้จัก', vi: 'Rất vui được gặp bạn.',
};

function renderTtsVoiceSettings() {
  const section = $('#ttsVoiceSection');
  // iPhone 指定語音會完全沒聲音，只能跟系統設定走
  if (IS_IOS || !window.speechSynthesis) { section.hidden = true; return; }
  const saved = loadTtsVoices();
  const voices = window.speechSynthesis.getVoices();
  const langs = [...new Set([...cards.map(c => getLangCode(c.lang)).filter(Boolean), 'zh-TW'])];
  $('#ttsVoiceRows').innerHTML = langs.map(lang => {
    const base = lang.split('-')[0].toLowerCase();
    const list = voices.filter(v => v.lang.toLowerCase().startsWith(base));
    const count = {}, seen = {};
    list.forEach(v => { count[v.name] = (count[v.name] || 0) + 1; });
    const options = list.map(v => {
      const n = seen[v.name] = (seen[v.name] || 0) + 1;
      return { voice: v, value: n > 1 ? `${v.name}##${n}` : v.name, label: count[v.name] > 1 ? `${v.name}（${n}）` : v.name };
    }).sort((a, b) => a.label.localeCompare(b.label));
    const chosen = saved[lang] || '';
    const found = findVoiceByName(list, chosen);
    const current = options.find(o => o.voice === found)?.value || chosen;
    // 存過但現在找不到的也留著，免得按儲存就把選擇洗掉
    if (current && !options.some(o => o.value === current)) options.unshift({ value: current, label: current.replace(/##(\d+)$/, '（$1）') });
    const label = lang === 'zh-TW' ? '中文' : (LANG_LABELS[lang] || lang);
    return `<div class="tts-voice-row">
      <span class="tts-voice-lang">${escapeHtml(label)}</span>
      <select class="form-input" data-lang="${escapeHtml(lang)}" aria-label="${escapeHtml(label)}的聲音">
        <option value="">自動</option>
        ${options.map(o => `<option value="${escapeHtml(o.value)}"${o.value === current ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
      </select>
      <button type="button" class="modal-btn secondary" data-say="${escapeHtml(lang)}">試聽</button>
    </div>`;
  }).join('');
  $('#ttsRateSelect').value = String(loadTtsRate());
}

function saveTtsVoiceSettings() {
  if (IS_IOS) return;
  localStorage.setItem(TTS_RATE_KEY, $('#ttsRateSelect').value || '1');
  const picked = loadTtsVoices();
  $$('#ttsVoiceRows select').forEach(el => {
    if (el.value) picked[el.dataset.lang] = el.value;
    else delete picked[el.dataset.lang];
  });
  localStorage.setItem(TTS_VOICES_KEY, JSON.stringify(picked));
}

function initSettings() {
  const modal = $('#settingsModal');

  $('#ttsVoiceRows').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-say]');
    if (!btn) return;
    const lang = btn.dataset.say;
    const select = btn.parentElement.querySelector('select');
    speakText(TTS_SAMPLES[lang.split('-')[0]] || TTS_SAMPLES.en, lang, btn, select.value, Number($('#ttsRateSelect').value) || 1);
  });

  // Open settings
  $('#settingsBtn').addEventListener('click', () => {
    // 後端設定每次開啟都從 localStorage 重讀，避免顯示到上次取消掉的內容
    $('#sheetUrlInput').value = getNotionProxyUrl();
    $('#appSecretInput').value = getAppSecret();
    $('#testConnResult').textContent = '';
    $('#testConnResult').className = 'settings-conn-result';
    renderTtsVoiceSettings();

    // Refresh color pickers from saved theme
    const savedTheme = localStorage.getItem('crystal_learning_theme');
    try {
      const theme = savedTheme ? JSON.parse(savedTheme) : {};
      $('#colorBgPrimary').value = theme.bgPrimary || '#0a0a1a';
      $('#colorAccent').value = theme.accentPrimary || '#6366f1';
    } catch (e) {
      $('#colorBgPrimary').value = '#0a0a1a';
      $('#colorAccent').value = '#6366f1';
    }
    modal.classList.add('active');
  });

  // Cancel
  $('#cancelSettings').addEventListener('click', () => {
    modal.classList.remove('active');
    loadTheme(); // Revert any unsaved live previews
  });

  // Theme Live Preview
  $('#colorBgPrimary').addEventListener('input', (e) => {
    document.documentElement.style.setProperty('--bg-primary', e.target.value);
  });
  $('#colorAccent').addEventListener('input', (e) => {
    const hex = e.target.value;
    const secondary = getSecondaryAccent(hex);
    document.documentElement.style.setProperty('--accent-primary', hex);
    document.documentElement.style.setProperty('--accent-secondary', secondary);
    document.documentElement.style.setProperty('--text-accent', hex);
    document.documentElement.style.setProperty('--gradient-primary', hex);
  });

  // Theme Presets
  $('#presetDeepPurple')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#3A2C37', accentPrimary: '#5E5F87' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「深遂紫」配色');
  });

  $('#presetMidnightBlue')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#14213d', accentPrimary: '#fca311' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「深夜藍」配色');
  });

  $('#presetVibrantYellow')?.addEventListener('click', () => {
    const preset = {
      bgPrimary: '#f5c400', accentPrimary: '#555555',
      textPrimary: '#555555', textSecondary: '#606060', textMuted: '#5a5a5a',
      bgGlass: 'rgba(0,0,0,0.06)', borderLight: 'rgba(0,0,0,0.12)'
    };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「活力黃」配色');
  });

  $('#presetGreenBrown')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#3a3207', accentPrimary: '#babd8d' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「綠野棕」配色');
  });

  $('#presetIceCrystalBlue')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#001524', accentPrimary: '#9bf6ff' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「冰晶藍」配色');
  });

  $('#presetSoftPink')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#696969', accentPrimary: '#CC8899',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「溫柔粉」配色');
  });

  $('#presetSunsetOrange')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#F8D7C4', accentPrimary: '#6C899D',
      textPrimary: '#555555', textSecondary: '#606060', textMuted: '#5a5a5a',
      bgGlass: 'rgba(0,0,0,0.06)', borderLight: 'rgba(0,0,0,0.12)' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「黃昏橙」配色');
  });

  $('#presetCharcoalGray')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#45494C', accentPrimary: '#C59C5D' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感灰」配色');
  });

  $('#presetEarthGreen')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#626A56', accentPrimary: '#D6A4A4',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感綠」配色');
  });

  $('#presetSoftGreen')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#454542', accentPrimary: '#ACB8AA' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「溫柔綠」配色');
  });

  $('#presetSoftPurple')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#8B72BE', accentPrimary: '#4B3621',
      textPrimary: '#2a2a2a', textSecondary: '#444444', textMuted: '#555555',
      bgGlass: 'rgba(255,255,255,0.18)', borderLight: 'rgba(255,255,255,0.30)',
      bgCard: 'rgba(255,255,255,0.20)', bgCardHover: 'rgba(255,255,255,0.28)' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「溫柔紫」配色');
  });

  $('#presetEarthBlue')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#56626A', accentPrimary: '#DDB08A',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感藍」配色');
  });

  $('#presetEarthBrown')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#6A5D56', accentPrimary: '#98BAB4',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感棕」配色');
  });

  $('#presetEarthPurple')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#64566A', accentPrimary: '#A8BA92',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感紫」配色');
  });

  $('#presetEarthTeal')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#566A66', accentPrimary: '#DCA592',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感青」配色');
  });

  $('#presetEarthRed')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#6A5656', accentPrimary: '#9DB3C6',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感紅」配色');
  });

  $('#presetEarthMustard')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#6A6556', accentPrimary: '#BAAED2',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感黃」配色');
  });

  $('#presetEarthIndigo')?.addEventListener('click', () => {
    const preset = { bgPrimary: '#565A6A', accentPrimary: '#C6B07E',
      textSecondary: '#cccccc', textMuted: '#bbbbbb' };
    applyTheme(preset); saveTheme(preset);
    showToast('已套用「質感靛」配色');
  });

  // Theme Reset
  $('#resetThemeBtn').addEventListener('click', () => {
    localStorage.removeItem('crystal_learning_theme');
    applyTheme({});
    showToast('已還原為預設配色');
  });

  // 測試連線：把「網址不通」與「密鑰不對」分開講，不然只看到一句失敗會不知道要改哪個
  $('#testConnBtn').addEventListener('click', async () => {
    const result = $('#testConnResult');
    const url = $('#sheetUrlInput').value.trim();
    const secret = $('#appSecretInput').value.trim();

    if (!url) {
      result.textContent = '請先填入資料庫網址';
      result.className = 'settings-conn-result error';
      return;
    }

    result.textContent = '測試中...';
    result.className = 'settings-conn-result';

    // 暫時套用待測的設定，測完不論成敗都還原，避免測試把既有可用設定弄壞
    const prevUrl = localStorage.getItem(PROXY_URL_KEY);
    const prevSecret = localStorage.getItem(PROXY_SECRET_KEY);
    localStorage.setItem(PROXY_URL_KEY, url);
    localStorage.setItem(PROXY_SECRET_KEY, secret);
    try {
      const list = await NotionAPI.loadAll();
      result.textContent = `連線成功，讀到 ${list ? list.length : 0} 筆`;
      result.className = 'settings-conn-result ok';
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        result.textContent = '網址正確，但存取密鑰不符';
      } else {
        result.textContent = '連不上這個網址，請確認是否為 /exec 結尾且已部署';
      }
      result.className = 'settings-conn-result error';
    } finally {
      if (prevUrl === null) localStorage.removeItem(PROXY_URL_KEY);
      else localStorage.setItem(PROXY_URL_KEY, prevUrl);
      if (prevSecret === null) localStorage.removeItem(PROXY_SECRET_KEY);
      else localStorage.setItem(PROXY_SECRET_KEY, prevSecret);
    }
  });

  // Save
  $('#saveSettings').addEventListener('click', async () => {
    // 後端設定
    const url = $('#sheetUrlInput').value.trim();
    const secret = $('#appSecretInput').value.trim();
    const urlChanged = url !== getNotionProxyUrl() || secret !== getAppSecret();
    if (url) localStorage.setItem(PROXY_URL_KEY, url);
    else localStorage.removeItem(PROXY_URL_KEY);
    if (secret) localStorage.setItem(PROXY_SECRET_KEY, secret);
    else localStorage.removeItem(PROXY_SECRET_KEY);

    saveTtsVoiceSettings();

    // Save Theme Configuration（保留 preset 的文字色等額外屬性）
    const existingSaved = (() => {
      try { return JSON.parse(localStorage.getItem('crystal_learning_theme') || '{}'); } catch(e) { return {}; }
    })();
    const currentTheme = {
      ...existingSaved,
      bgPrimary: $('#colorBgPrimary').value !== '#0a0a1a' ? $('#colorBgPrimary').value : '',
      accentPrimary: $('#colorAccent').value !== '#6366f1' ? $('#colorAccent').value : '',
    };
    saveTheme(currentTheme);
    modal.classList.remove('active');
    showToast('設定已儲存');

    // 剛接上（或換了）後端就立刻拉一次，不必等使用者自己去按更新
    if (urlChanged && url) {
      lastSyncAt = 0;
      syncFromNotion();
    }
  });

  // Click sync status to open settings
  $('#syncStatusBtn').addEventListener('click', () => {
    renderTtsVoiceSettings();
    modal.classList.add('active');
  });

  // Close on overlay click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
    }
  });
}

// ── Utility Functions ──
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ── Keyboard Shortcuts ──
document.addEventListener('keydown', (e) => {
  // Don't trigger if user is typing in an input
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  switch (e.key) {
    case '1':
      switchView('dashboard');
      break;
    case '2':
      switchView('add');
      break;
    case '3':
      switchView('review');
      break;
    case '4':
      switchView('library');
      break;
    case ' ':
    case 'Enter':
      // Flip card during review
      if ($('#reviewView').classList.contains('active') && $('#flashcardContainer').style.display !== 'none') {
        e.preventDefault();
        $('#flashcard').click();
      }
      break;
    case 'ArrowLeft':
    case 'a':
      // Rating: forgot
      if ($('#ratingContainer').classList.contains('visible')) {
        e.preventDefault();
        handleRating(0);
      }
      break;
    case 'ArrowDown':
    case 's':
      // Rating: hard
      if ($('#ratingContainer').classList.contains('visible')) {
        e.preventDefault();
        handleRating(1);
      }
      break;
    case 'ArrowUp':
    case 'd':
      // Rating: good
      if ($('#ratingContainer').classList.contains('visible')) {
        e.preventDefault();
        handleRating(2);
      }
      break;
    case 'ArrowRight':
    case 'f':
      // Rating: easy
      if ($('#ratingContainer').classList.contains('visible')) {
        e.preventDefault();
        handleRating(3);
      }
      break;
    case 'p':
      // Speak current word
      if ($('#reviewView').classList.contains('active') && currentReviewIndex < reviewQueue.length) {
        e.preventDefault();
        const card = reviewQueue[currentReviewIndex];
        const isFlipped = $('#flashcard').classList.contains('flipped');
        const mode = $('#reviewModeSelect').value;

        let shouldSpeakWord = false;
        if (mode === 'listen-first') {
          shouldSpeakWord = true; // 純聽：正反面都是唸外文
        } else if (mode === 'word-first') {
          shouldSpeakWord = !isFlipped; // Front = Word, Back = Meaning
        } else {
          shouldSpeakWord = isFlipped; // Front = Meaning, Back = Word
        }

        if (shouldSpeakWord) {
          playOrSpeak(card, card.word, card.lang || 'en-US', isFlipped ? $('#backSpeakBtn') : $('#frontSpeakBtn'));
        } else {
          speakText(card.meaning, 'zh-TW', isFlipped ? $('#backSpeakBtn') : $('#frontSpeakBtn'));
        }
      }
      break;
  }
});

// ── Audio Helpers ──

// 加入主畫面的 standalone 模式沒有分頁可開，window.open 幾乎無效，失敗時要改走別的路
function isStandaloneApp() {
  return window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
}

// iOS 規定 <audio> 必須先在使用者手勢中 play 過，之後才允許用程式控制播放。
// 每次 new Audio() 都是新元素、都要重新解鎖，所以全程共用同一顆。
let sharedAudio = null;
let audioUnlocked = false;
let silentWavUrl = null;

function getSharedAudio() {
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
    sharedAudio.playsInline = true;
    sharedAudio.setAttribute('playsinline', '');
  }
  return sharedAudio;
}

// 產生一段極短的無聲 wav 當解鎖用音源
function getSilentWavUrl() {
  if (silentWavUrl) return silentWavUrl;
  const sampleRate = 8000;
  const samples = Math.round(sampleRate * 0.05);
  const buf = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buf);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + samples * 2, true); writeStr(8, 'WAVE');
  writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, samples * 2, true);
  silentWavUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  return silentWavUrl;
}

// capture 階段先跑，確保連「第一次點發音鈕」都已經解鎖
function unlockAudioPlayback() {
  if (audioUnlocked) return;
  const audio = getSharedAudio();
  if (!audio.paused || audio.currentTime > 0) { audioUnlocked = true; return; }
  audioUnlocked = true;
  try {
    audio.src = getSilentWavUrl();
    const p = audio.play();
    if (p && p.catch) p.catch(() => { });
  } catch (e) { }
}
// speechSynthesis 在 iOS 一樣要先在使用者手勢中 speak 過一次才會解鎖。
// 系統發音是「Drive 全部失敗後」才叫的，那時早就脫離手勢了，不先解鎖就會被靜默擋掉、完全沒聲音
let ttsUnlocked = false;
function unlockSpeechSynthesis() {
  if (ttsUnlocked || !window.speechSynthesis) return;
  ttsUnlocked = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    u.rate = 10; // 盡快結束，不要卡住後面真正要唸的內容
    window.speechSynthesis.speak(u);
  } catch (e) { }
}

function unlockMediaPlayback() {
  unlockAudioPlayback();
  unlockSpeechSynthesis();
}
document.addEventListener('touchend', unlockMediaPlayback, true);
document.addEventListener('click', unlockMediaPlayback, true);

// ── 播放來源：發音／拼音欄的連結 vs 自訂音源 ──
// 發音／拼音欄整格就是一個網址時，才把它當成音源
function getPronunciationUrl(card) {
  const s = String(card?.pronunciation || '').trim();
  return /^https?:\/\/\S+$/i.test(s) ? s : '';
}

// 卡片有多個標籤、設定又不同時，取第一個有設定的標籤
function getCardAudioPreference(card) {
  for (const tag of getCardTags(card || {})) {
    const v = tagAudioSource[tag];
    if (v === 'pron' || v === 'custom') return v;
  }
  return 'auto';
}

// 照標籤設定挑；指定的那個來源這張卡沒有，就退回自動（自訂音源優先，其次發音欄的連結）
function resolveCardAudioUrl(card) {
  const custom = String(card?.audioUrl || '').trim();
  const pron = getPronunciationUrl(card);
  const pref = getCardAudioPreference(card);
  if (pref === 'pron' && pron) return pron;
  if (pref === 'custom' && custom) return custom;
  return custom || pron;
}

function getAudioSourceLabel(url) {
  if (isGoogleDriveUrl(url)) return 'Drive';
  if (extractYouTubeId(url)) return 'YouTube';
  if (isDirectAudioFile(url)) return '音檔';
  return '連結';
}

function pronLinkButtonHtml(card) {
  const url = getPronunciationUrl(card);
  return `<button type="button" class="pron-link-btn" data-id="${escapeHtml(card.id)}" title="${escapeHtml(url)}">
    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20"/></svg>發音連結 · ${getAudioSourceLabel(url)}
  </button>`;
}

function playOrSpeak(card, defaultText, lang, btnElement, overrideUrl) {
  const langCode = getLangCode(lang);
  // overrideUrl：卡片上的「▶ 發音連結」直接指定播哪個，不看標籤設定
  const audioUrl = overrideUrl || resolveCardAudioUrl(card);
  if (audioUrl) {
    // 音檔跟系統發音是兩套播放器，不主動停掉對方就會疊在一起
    playbackGen++;
    stopSpeechPlayback();
    // 上一個音檔的按鈕動畫也要收掉：換來源時 onended 會被清掉，不收就會一直閃
    stopAudioPlayback();

    const isDriveUrl = isGoogleDriveUrl(audioUrl);
    const ytId = extractYouTubeId(audioUrl);

    // 這張卡指定了直接開分頁：不要再試 app 內播放，那正是使用者不想等的東西
    if (isNewTabAudio(audioUrl)) {
      window.open(withAudioStart(audioUrl, getAudioStartSeconds(audioUrl) || 0), '_blank');
      return;
    }

    if (isDriveUrl) {
      playGoogleDriveAudio(audioUrl, btnElement, () => {
        if (langCode) speakText(defaultText, langCode, btnElement);
      });
      return;
    }

    if (ytId) {
      window.open(audioUrl, '_blank');
      return;
    }

    if (isDirectAudioFile(audioUrl)) {
      playDirectAudio(audioUrl, btnElement, () => {
        if (langCode) speakText(defaultText, langCode, btnElement);
      });
      return;
    }

    // Default fallback: open any unstructured link in a new tab
    window.open(audioUrl, '_blank');
  } else {
    if (langCode) speakText(defaultText, langCode, btnElement);
  }
}

// ── 自動播放（純聽、通勤連播、跟讀對比）共用 ──
// 不是使用者按的播放：Drive 全部失敗時改用系統發音，不開新分頁（見 giveUpDriveAudio）
let autoPlaybackActive = false;

// 只有 app 內播得出來的音源才拿來自動播；YouTube／不認得的連結會開新分頁，自動播時改用系統發音
function canPlayCardAudioInApp(url) {
  return !!url && !isNewTabAudio(url) && !extractYouTubeId(url)
    && (isGoogleDriveUrl(url) || isDirectAudioFile(url));
}

// 唸卡片的外文：有 app 內能播的音檔就播音檔，否則用系統發音
function playCardForeign(card, btnElement) {
  const url = resolveCardAudioUrl(card);
  if (canPlayCardAudioInApp(url)) {
    playOrSpeak(card, card.word, card.lang || 'en-US', btnElement);
  } else {
    const lang = getLangCode(card.lang || 'en-US');
    if (lang) speakText(card.word, lang, btnElement);
  }
}

function isMediaBusy() {
  const audioBusy = !!sharedAudio && !sharedAudio.paused && !sharedAudio.ended;
  const ttsBusy = !!window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
  return audioBusy || ttsBusy;
}

// 等這一段播完。playOrSpeak 不回報播完，只能用輪詢看播放器有沒有在動：
// 開始過、之後兩邊都停了就算播完。Drive 走後端最久要 30 秒才開始播，開始前的等待要給夠；
// alive() 回 false（使用者暫停／跳下一張）就馬上結束；maxMs 是長音檔從中間開始播時的上限
function waitPlaybackDone(alive, { startTimeoutMs = 35000, maxMs = 60000 } = {}) {
  return new Promise(resolve => {
    const t0 = Date.now();
    let startedAt = 0;
    let idleSince = 0;
    const timer = setInterval(() => {
      const now = Date.now();
      const finish = () => { clearInterval(timer); resolve(); };
      if (!alive()) return finish();
      if (isMediaBusy()) {
        if (!startedAt) startedAt = now;
        idleSince = 0;
        if (now - startedAt > maxMs) {
          stopAudioPlayback();
          stopSpeechPlayback();
          return finish();
        }
        return;
      }
      if (startedAt) {
        // TTS 換句、Drive 失敗退回系統發音中間會有短暫空檔，停滿 400ms 才算播完
        if (!idleSince) idleSince = now;
        if (now - idleSince >= 400) return finish();
      } else if (now - t0 > startTimeoutMs) {
        return finish();
      }
    }, 150);
  });
}

function sleepWhile(ms, alive) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const timer = setInterval(() => {
      if (!alive() || Date.now() - t0 >= ms) { clearInterval(timer); resolve(); }
    }, 100);
  });
}

// 音檔帶起始秒數（從長音檔中間開始）就沒有句尾可等，依字數估一個上限
function cardAudioMaxMs(card) {
  const url = resolveCardAudioUrl(card);
  if (canPlayCardAudioInApp(url) && getAudioStartSeconds(url)) {
    return 2500 + String(card.word || '').length * 250;
  }
  return 60000;
}

async function playCardForeignAndWait(card, alive) {
  const inApp = canPlayCardAudioInApp(resolveCardAudioUrl(card));
  // 自訂類別沒有對應的系統語音，什麼都不會播，不要白等
  if (!inApp && !getLangCode(card.lang || 'en-US')) return;
  playCardForeign(card, null);
  // 系統發音幾乎是馬上開始；音檔可能要等 Drive 走後端下載
  await waitPlaybackDone(alive, { startTimeoutMs: inApp ? 35000 : TTS_START_TIMEOUT_MS * 2 + 1000, maxMs: cardAudioMaxMs(card) });
}

async function speakAndWait(text, lang, alive) {
  if (!text) return;
  speakText(text, lang, null);
  // 系統發音沒開始時會先換預設語音再試一次（見 playUtterance），等待要涵蓋兩輪
  await waitPlaybackDone(alive, { startTimeoutMs: TTS_START_TIMEOUT_MS * 2 + 1000 });
}

// ── 跟讀：錄自己的聲音、和原音對比、語音辨識比對 ──
const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition || null;
const SHADOW_MAX_MS = 20000;
/* iOS 27 的錯誤（WebKit 326069、321436）：語音辨識會把同時進行的錄音弄成靜音；而且辨識只要被 stop()／abort()
   打斷過，之後每次麥克風都開著卻收不到聲音，也不報錯，要把 App 整個關掉才會好。
   所以 iPhone 上錄音只管錄音，打分另外按一顆。有人試成功的避法：每次辨識前先用手機語音念一句、念完馬上開始、
   continuous 用 false、讓它自己結束。還是收不到就用鍵盤的聽寫，那不受影響。遊戲（game.html 的 speak）用同一套 */
const SHADOW_SPLIT = IS_IOS && !!SpeechRecognitionCtor;
const SHADOW_CUE = { ja: 'どうぞ。', zh: '請說。', ko: '네.', fr: 'Oui.', es: 'Sí.', de: 'Ja.', it: 'Sì.', pt: 'Sim.' };

const shadow = {
  cardId: null, recorder: null, stream: null, chunks: [], blobUrl: null, stopTimer: null,
  recog: null, finalText: '', interimText: '', recogError: '', evaluating: false,
  result: null, // { said, score, diffHtml, note }
  discard: false, playToken: 0,
  take: 0, // 第幾次錄：重錄之後，上一次還沒跑完的辨識和比對要作廢
  opening: false, // 正在等麥克風
  listening: null, // iPhone 的「說一次打分」：{ phase: 'wait'|'on', cancel }
  deaf: false, // iPhone 辨識收不到聲音，改給輸入框
  silent: false, // 這一張剛剛沒收到聲音，要顯示說明
};

// 錄過就改叫「重錄」，讓人知道可以直接再錄一次
function renderShadowRecBtn() {
  const on = !!shadow.recorder && shadow.recorder.state === 'recording';
  $('#shadowRecBtn').classList.toggle('recording', on);
  $('#shadowRecLabel').textContent = on ? '停止' : shadow.opening ? '開啟麥克風…' : shadow.blobUrl ? '重錄' : '跟讀錄音';
  // iPhone 錄音和辨識不能同時用，一個在用時另一個先停用
  $('#shadowRecBtn').disabled = !!shadow.listening;
  $('#shadowMineBtn').disabled = $('#shadowCompareBtn').disabled = on || !shadow.blobUrl || !!shadow.listening;
  const say = $('#shadowSayBtn');
  say.disabled = on || shadow.opening || !!shadow.listening;
  say.textContent = !shadow.listening ? '說一次打分' : shadow.listening.phase === 'on' ? '正在聽，請說…' : '等一下…';
  say.classList.toggle('recording', shadow.listening?.phase === 'on');
}

function currentReviewCard() {
  return currentReviewIndex < reviewQueue.length ? reviewQueue[currentReviewIndex] : null;
}

// 跟讀的對象：故事、影片的跟讀模式是正在讀（播）的那一句，其餘是複習中的卡片
function currentShadowCard() {
  return storyShadowCard() || vpShadowCard() || currentReviewCard();
}

function initShadowBar() {
  $('#shadowRecBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (shadow.recorder && shadow.recorder.state === 'recording') stopShadowRecording(false);
    else startShadowRecording();
  });
  $('#shadowMineBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    playShadowMine(e.currentTarget);
  });
  $('#shadowCompareBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    playShadowCompare();
  });
  $('#shadowSayBtn').hidden = !SHADOW_SPLIT;
  $('#shadowSayBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    startShadowListen();
  });
  $('#shadowTyped').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#shadowTypedInput');
    const said = input.value.trim();
    const card = currentShadowCard();
    if (!said || !card || shadow.listening) return;
    input.value = '';
    input.blur();
    scoreShadowText(card, said);
  });
}

// 換卡、離開複習頁時呼叫：錄到一半的丟掉，上一張的錄音和比對結果清掉
function resetShadowBar() {
  stopShadowRecording(true);
  shadow.playToken++;
  if (shadow.blobUrl) URL.revokeObjectURL(shadow.blobUrl);
  shadow.blobUrl = null;
  shadow.take++;
  shadow.result = null;
  shadow.evaluating = false;
  shadow.finalText = '';
  shadow.interimText = '';
  shadow.recogError = '';
  shadow.silent = false;
  shadow.cardId = currentShadowCard()?.id || null;
  renderShadowRecBtn();
  $('#shadowMineBtn').disabled = true;
  $('#shadowCompareBtn').disabled = true;
  renderShadowResult();
}

async function startShadowRecording() {
  const card = currentShadowCard();
  if (!card || shadow.opening) return; // 還在等麥克風時連點，只算一次
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    showToast('這個瀏覽器不支援錄音');
    return;
  }
  // 開始錄之前先把正在播的停掉，不然原音會被錄進去
  playbackGen++;
  stopAudioPlayback();
  stopSpeechPlayback();
  shadow.playToken++;
  holdVpForShadow();

  // 重錄：上一次的語音辨識可能還沒結束（iPhone 有時不會通知），先收掉，不然會跟這次搶麥克風
  const oldRecog = shadow.recog;
  shadow.recog = null;
  shadow.take++;
  if (oldRecog) { try { oldRecog.abort(); } catch (e) { /* ignore */ } }

  let stream;
  shadow.opening = true;
  renderShadowRecBtn();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    showToast(err?.name === 'NotAllowedError' ? '拿不到麥克風權限，請到瀏覽器設定允許這個網站使用麥克風' : '麥克風打不開，請再按一次；還是不行就重新整理頁面', 4000);
    return;
  } finally {
    shadow.opening = false;
    renderShadowRecBtn();
  }
  // 等權限的時候已經換卡了
  if (currentShadowCard()?.id !== card.id) {
    stream.getTracks().forEach(t => t.stop());
    return;
  }

  if (shadow.blobUrl) URL.revokeObjectURL(shadow.blobUrl);
  shadow.blobUrl = null;
  shadow.cardId = card.id;
  shadow.chunks = [];
  shadow.discard = false;
  shadow.stream = stream;
  shadow.finalText = '';
  shadow.interimText = '';
  shadow.recogError = '';
  shadow.silent = false;
  shadow.result = null;
  shadow.evaluating = false;
  $('#shadowMineBtn').disabled = true;
  $('#shadowCompareBtn').disabled = true;

  const take = shadow.take;
  const chunks = shadow.chunks; // 每次錄音各用各的，舊的資料晚到也不會混進來
  const failed = () => {
    stream.getTracks().forEach(t => t.stop());
    shadow.recorder = null;
    renderShadowRecBtn();
    renderShadowResult();
    showToast('錄音沒有開始，請再按一次', 4000);
  };
  let recorder;
  try {
    recorder = new MediaRecorder(stream);
  } catch (e) { failed(); return; }
  shadow.recorder = recorder;
  recorder.addEventListener('dataavailable', e => { if (e.data.size > 0) chunks.push(e.data); });
  recorder.addEventListener('stop', () => {
    stream.getTracks().forEach(t => t.stop());
    if (shadow.recorder === recorder) {
      // 不一定是使用者按的停止：來電、切到別的 App 時系統會自己收走麥克風，按鈕也要恢復
      shadow.recorder = null;
      clearTimeout(shadow.stopTimer);
      if (shadow.recog) { try { shadow.recog.stop(); } catch (e) { /* ignore */ } }
      renderShadowRecBtn();
    }
    if (shadow.discard || shadow.take !== take || shadow.cardId !== card.id) return;
    if (!chunks.length) {
      renderShadowResult();
      showToast('沒有錄到聲音，請再錄一次', 4000);
      return;
    }
    const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
    shadow.blobUrl = URL.createObjectURL(blob);
    renderShadowRecBtn();
    $('#shadowMineBtn').disabled = false;
    $('#shadowCompareBtn').disabled = false;
    renderShadowResult();
  });
  try {
    recorder.start();
  } catch (e) { failed(); return; }

  if (!SHADOW_SPLIT) startShadowRecognition(card);

  renderShadowRecBtn();
  clearTimeout(shadow.stopTimer);
  shadow.stopTimer = setTimeout(() => stopShadowRecording(false), SHADOW_MAX_MS);
  renderShadowResult();
}

function startShadowRecognition(card) {
  if (!SpeechRecognitionCtor) return;
  const lang = getLangCode(card.lang || 'en-US');
  if (!lang) return;
  let recog;
  try {
    recog = new SpeechRecognitionCtor();
  } catch (e) {
    return;
  }
  recog.lang = lang;
  recog.continuous = true;
  recog.interimResults = true;
  recog.maxAlternatives = 1;
  recog.onresult = (e) => {
    if (shadow.recog !== recog) return;
    let fin = '', interim = '';
    for (let i = 0; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) fin += r[0].transcript;
      else interim += r[0].transcript;
    }
    shadow.finalText = fin;
    shadow.interimText = interim;
    renderShadowResult();
  };
  recog.onerror = (e) => {
    if (shadow.recog !== recog) return;
    if (e.error === 'no-speech' || e.error === 'aborted') return;
    shadow.recogError = shadowRecogErrorText(e.error);
    renderShadowResult();
  };
  recog.onend = () => {
    if (shadow.recog !== recog) return;
    shadow.recog = null;
    if (shadow.discard || shadow.cardId !== card.id) return;
    evaluateShadow(card);
  };
  shadow.recog = recog;
  try {
    recog.start();
  } catch (e) {
    shadow.recog = null;
  }
}

// 直接拿一段文字去比對打分（辨識結果，或用鍵盤聽寫、打字的內容）
function scoreShadowText(card, said) {
  shadow.take++;
  shadow.cardId = card.id;
  shadow.result = null;
  shadow.recogError = '';
  shadow.silent = false;
  shadow.finalText = said;
  shadow.interimText = '';
  evaluateShadow(card);
}

// iPhone 的「說一次打分」，跟錄音分開
function startShadowListen() {
  const card = currentShadowCard();
  const lang = card && getLangCode(card.lang || 'en-US');
  if (!lang || shadow.listening || shadow.opening || shadow.recorder) return;
  playbackGen++;
  stopAudioPlayback();
  stopSpeechPlayback();
  shadow.playToken++;
  holdVpForShadow();
  shadow.take++;
  shadow.cardId = card.id;
  shadow.result = null;
  shadow.evaluating = false;
  shadow.recogError = '';
  shadow.silent = false;
  shadow.finalText = '';
  shadow.interimText = '';

  let recog = null, timer = null, over = false;
  const me = { phase: 'wait', cancel: null };
  const finish = (fn) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    if (shadow.listening === me) shadow.listening = null;
    renderShadowRecBtn();
    if (fn) fn();
    renderShadowResult();
  };
  const judge = () => {
    const said = (shadow.finalText || shadow.interimText).trim();
    shadow.deaf = shadow.silent = !said;
    if (said) scoreShadowText(card, said);
  };
  const kill = () => { try { recog?.abort(); } catch (e) { /* 已經停了 */ } };
  // 只有等太久才打斷
  const limit = (ms) => { clearTimeout(timer); timer = setTimeout(() => { if (over) return; finish(judge); kill(); }, ms); };
  // 換卡、離開頁面：結果不要了，但先讓辨識自己結束，6 秒還沒結束才打斷
  me.cancel = () => {
    finish(null);
    if (!recog) return;
    const late = setTimeout(kill, 6000);
    recog.onend = () => clearTimeout(late);
  };
  shadow.listening = me;
  renderShadowRecBtn();
  renderShadowResult();

  const listen = () => {
    if (over) return;
    recog = window.__shadowRecog = new SpeechRecognitionCtor(); // 掛在 window，免得還沒結束就被回收
    recog.lang = lang;
    recog.continuous = false;
    recog.interimResults = true;
    recog.maxAlternatives = 1;
    recog.onspeechstart = () => { if (!over) limit(SHADOW_MAX_MS); };
    recog.onresult = (e) => {
      if (over) return;
      let fin = '', interim = '';
      for (const r of e.results) { if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript; }
      shadow.finalText = fin + interim;
      renderShadowResult();
      limit(5000);
    };
    recog.onerror = (e) => {
      if (over || e.error === 'no-speech' || e.error === 'aborted') return; // 接著會有 end
      finish(() => { shadow.deaf = true; shadow.recogError = shadowRecogErrorText(e.error); });
    };
    recog.onend = () => finish(judge);
    try {
      recog.start();
    } catch (e) {
      finish(() => { shadow.deaf = shadow.silent = true; });
      return;
    }
    me.phase = 'on';
    renderShadowRecBtn();
    renderShadowResult();
    limit(8000);
  };
  if (!window.speechSynthesis) { listen(); return; }
  let gone = false;
  const go = () => { if (!gone) { gone = true; listen(); } };
  const cue = window.__shadowCue = new SpeechSynthesisUtterance(SHADOW_CUE[lang.slice(0, 2).toLowerCase()] || 'OK.');
  cue.lang = lang; // iPhone 不可以指定 voice，會完全沒聲音
  cue.onend = cue.onerror = go;
  speechSynthesis.speak(cue);
  setTimeout(go, 3000);
}

function shadowRecogErrorText(code) {
  return code === 'not-allowed' || code === 'service-not-allowed'
    ? '語音辨識沒有權限（iPhone 要在「設定 › 一般 › 鍵盤」打開聽寫）'
    : code === 'network' ? '語音辨識要連網' : `語音辨識失敗（${code}）`;
}

function stopShadowRecording(discard) {
  if (discard) shadow.listening?.cancel();
  clearTimeout(shadow.stopTimer);
  if (discard) shadow.discard = true;
  const rec = shadow.recorder;
  if (rec && rec.state !== 'inactive') {
    try { rec.stop(); } catch (e) { /* ignore */ }
  } else if (discard && shadow.stream) {
    shadow.stream.getTracks().forEach(t => t.stop());
  }
  const recog = shadow.recog;
  if (recog) {
    if (discard) shadow.recog = null;
    try { discard ? recog.abort() : recog.stop(); } catch (e) { /* ignore */ }
  }
  renderShadowRecBtn();
}

// 比對用的字串：去掉空白和標點、片假名轉平假名、英文轉小寫
function normalizeForCompare(s) {
  return kataToHira(String(s || ''))
    .toLowerCase()
    .replace(/[\s\u3000、。，．,.!?！？「」『』（）()\[\]【】…‥・〜~:：;；"'“”‘’\-–—♪]/g, '');
}

function isJapaneseLang(lang) {
  return String(getLangCode(lang) || lang || '').toLowerCase().startsWith('ja');
}

function isSpaceSeparatedLang(lang) {
  return !/^(ja|zh|th)/i.test(String(getLangCode(lang) || lang || ''));
}

// 日文用讀音比：辨識結果的漢字常常跟卡片寫法不同（「分かる／わかる」），轉成平假名再比才準
async function toKanaReading(text) {
  if (!VIDEO_KANJI_RE.test(text)) return kataToHira(text);
  const tokenizer = await loadKuromoji();
  return tokenizer.tokenize(text).map(t => (t.reading && t.reading !== '*' ? t.reading : t.surface_form)).join('');
}

// LCS：標出目標裡哪些單位有被唸到
function lcsMatchFlags(target, said) {
  const n = target.length, m = said.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = target[i] === said[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const hit = new Array(n).fill(false);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (target[i] === said[j]) { hit[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return { hit, common: dp[0][0] };
}

async function evaluateShadow(card) {
  const take = shadow.take;
  const said = (shadow.finalText || shadow.interimText || '').trim();
  if (!said) {
    renderShadowResult();
    return;
  }
  shadow.evaluating = true;
  renderShadowResult();
  let target = String(card.word || '');
  let saidCmp = said;
  let note = '';
  try {
    if (isJapaneseLang(card.lang)) {
      if (!kuromojiPromise) {
        shadow.loadingDict = true;
        renderShadowResult();
      }
      // 發音欄是純假名就直接拿來當目標讀音，不用再斷詞
      const pron = String(card.pronunciation || '').trim();
      const pronIsKana = pron && !getPronunciationUrl(card) && /^[\u3040-\u30FFー\s、。！？!?…]+$/.test(pron);
      target = pronIsKana ? kataToHira(pron) : await toKanaReading(target);
      saidCmp = await toKanaReading(said);
    }
  } catch (e) {
    note = '讀音字典載入失敗，改用原字比對（漢字寫法不同會被算錯）';
    target = String(card.word || '');
    saidCmp = said;
  }
  shadow.loadingDict = false;
  if (shadow.take !== take || shadow.cardId !== card.id) return;

  const spaced = isSpaceSeparatedLang(card.lang);
  const tUnits = spaced
    ? target.split(/\s+/).map(normalizeForCompare).filter(Boolean)
    : [...normalizeForCompare(target)];
  const sUnits = spaced
    ? saidCmp.split(/\s+/).map(normalizeForCompare).filter(Boolean)
    : [...normalizeForCompare(saidCmp)];
  const { hit, common } = lcsMatchFlags(tUnits, sUnits);
  // 分數同時看漏唸和多唸：common 對兩邊長度取平均
  const score = tUnits.length && sUnits.length
    ? Math.round((common * 2 / (tUnits.length + sUnits.length)) * 100) : 0;
  const diffHtml = tUnits.map((u, i) => (hit[i] ? escapeHtml(u) : `<mark>${escapeHtml(u)}</mark>`)).join(spaced ? ' ' : '');
  shadow.result = { said, score, diffHtml, note };
  shadow.evaluating = false;
  renderShadowResult();
}

// 對照會露出答案：正面還是題目（測驗、純聽）時只給分數，翻面後才給對照
function shadowAnswerVisible() {
  if (storyShadowCard() || vpShadowCard()) return true; // 故事、影片的句子本來就看得到
  const mode = $('#reviewModeSelect').value;
  return mode === 'word-first' || $('#flashcard').classList.contains('flipped');
}

function renderShadowResult() {
  const box = $('#shadowResult');
  if (!box) return;
  const rows = [];
  const recording = shadow.recorder && shadow.recorder.state === 'recording';
  if (recording) {
    const live = (shadow.finalText + shadow.interimText).trim();
    rows.push(`<p class="shadow-live">${live ? escapeHtml(live) : '錄音中… 說完按「停止」'}</p>`);
  } else if (shadow.listening) {
    const live = shadow.finalText.trim();
    rows.push(`<p class="shadow-live">${live ? escapeHtml(live) : shadow.listening.phase === 'on' ? '請說，說完會自動打分' : '等一下，聽到提示聲之後再說'}</p>`);
  } else if (shadow.evaluating) {
    rows.push(`<p class="shadow-note">${shadow.loadingDict ? '載入讀音字典中…（第一次約 17MB）' : '比對中…'}</p>`);
  } else if (shadow.result) {
    const r = shadow.result;
    const level = r.score >= 85 ? 'good' : r.score >= 60 ? 'ok' : 'bad';
    rows.push(`<p class="shadow-said">你說的：${escapeHtml(r.said)}</p>`);
    rows.push(`<p class="shadow-score ${level}">相似度 ${r.score}%</p>`);
    if (shadowAnswerVisible()) rows.push(`<p class="shadow-diff">對照（紅色是沒唸到或唸錯的）：${r.diffHtml}</p>`);
    else rows.push('<p class="shadow-note">翻面後會顯示逐字對照</p>');
    if (r.note) rows.push(`<p class="shadow-note">${escapeHtml(r.note)}</p>`);
  } else if (SHADOW_SPLIT && shadow.silent) {
    rows.push('<p class="shadow-note">沒有收到你的聲音，這是 iPhone 系統的問題。可以再按一次「說一次打分」，或點下面的輸入框，用鍵盤的麥克風說</p>');
  } else if (SHADOW_SPLIT && shadow.blobUrl) {
    rows.push('<p class="shadow-note">錄好了，按「▶ 我的」聽聽看。要看像不像，按「說一次打分」再說一次</p>');
  } else if (shadow.blobUrl) {
    rows.push(`<p class="shadow-note">${SpeechRecognitionCtor ? '沒有辨識到聲音，可以按「▶ 我的」聽聽看有沒有錄到' : '這個瀏覽器不支援語音辨識，只能錄音和原音對比'}</p>`);
  }
  if (!recording && (shadow.blobUrl || shadow.result) && sr.auto && storyShadowCard()) rows.push('<p class="shadow-note">先停在這句。可以重錄，或按「下一句」繼續</p>');
  if (shadow.recogError) rows.push(`<p class="shadow-note">${escapeHtml(shadow.recogError)}</p>`);
  box.innerHTML = rows.join('');
  box.hidden = rows.length === 0;
  $('#shadowTyped').hidden = !(SHADOW_SPLIT && shadow.deaf) || recording || !!shadow.listening;
}

function playShadowMine(btn) {
  if (!shadow.blobUrl) return;
  shadow.playToken++;
  playbackGen++;
  holdVpForShadow();
  stopSpeechPlayback();
  stopAudioPlayback();
  playOnSharedAudio(shadow.blobUrl, btn, 3000).catch(() => showToast('錄音播放失敗'));
}

// 原音 → 停一下 → 我的
async function playShadowCompare() {
  const card = currentShadowCard();
  if (!card || !shadow.blobUrl) return;
  const token = ++shadow.playToken;
  const alive = () => token === shadow.playToken && currentShadowCard()?.id === card.id;
  const btn = $('#shadowCompareBtn');
  btn.classList.add('speaking');
  autoPlaybackActive = true;
  try {
    if (card.videoLine !== undefined) await playVpOriginal(card.videoLine, alive); // 影片的原音就是影片本身
    else await playCardForeignAndWait(card, alive);
    await sleepWhile(400, alive);
    if (!alive() || !shadow.blobUrl) return;
    playbackGen++;
    stopSpeechPlayback();
    await playOnSharedAudio(shadow.blobUrl, null, 3000);
    await waitPlaybackDone(alive, { startTimeoutMs: 3000 });
  } catch (e) {
    showToast('錄音播放失敗');
  } finally {
    if (token === shadow.playToken) autoPlaybackActive = commute.playing;
    btn.classList.remove('speaking');
  }
}

// ── 通勤連播：卡片自動輪播，練聽（外文→中文→外文）或練說（中文→停頓讓你說→外文） ──
const COMMUTE_PREFS_KEY = 'crystal_commute_prefs';
const commute = { list: [], idx: 0, token: 0, playing: false, wakeLock: null };

function initCommute() {
  try {
    const p = JSON.parse(localStorage.getItem(COMMUTE_PREFS_KEY) || '{}');
    if (p.order) $('#commuteOrder').value = p.order;
    if (p.gap) $('#commuteGap').value = p.gap;
    if (p.scope) $('#commuteScope').value = p.scope;
    if (typeof p.showText === 'boolean') $('#commuteShowText').checked = p.showText;
  } catch (e) { /* ignore */ }

  const savePrefs = () => localStorage.setItem(COMMUTE_PREFS_KEY, JSON.stringify({
    order: $('#commuteOrder').value, gap: $('#commuteGap').value,
    scope: $('#commuteScope').value, showText: $('#commuteShowText').checked,
  }));

  $('#commuteOpenBtn').addEventListener('click', openCommute);
  $('#commuteCloseBtn').addEventListener('click', closeCommute);
  $('#commuteOverlay').addEventListener('click', (e) => { if (e.target === $('#commuteOverlay')) closeCommute(); });
  $('#commuteOrder').addEventListener('change', () => { savePrefs(); if (commute.playing) restartCommute(); });
  $('#commuteGap').addEventListener('change', savePrefs);
  $('#commuteShowText').addEventListener('change', () => { savePrefs(); renderCommuteText(); });
  $('#commuteScope').addEventListener('change', () => {
    savePrefs();
    pauseCommute();
    loadCommuteList();
    renderCommute();
  });
  $('#commutePlayBtn').addEventListener('click', () => (commute.playing ? pauseCommute() : startCommute()));
  $('#commutePrevBtn').addEventListener('click', () => jumpCommute(-1));
  $('#commuteNextBtn').addEventListener('click', () => jumpCommute(1));

  document.addEventListener('visibilitychange', () => {
    // 螢幕常亮鎖在切走時會被系統收回，回來要重拿
    if (document.visibilityState === 'visible' && commute.playing) requestCommuteWakeLock();
  });

  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', () => startCommute());
      navigator.mediaSession.setActionHandler('pause', () => pauseCommute());
      navigator.mediaSession.setActionHandler('nexttrack', () => jumpCommute(1));
      navigator.mediaSession.setActionHandler('previoustrack', () => jumpCommute(-1));
    } catch (e) { /* 不支援的動作就算了 */ }
  }
}

function loadCommuteList() {
  const today = getToday();
  const scope = getReviewScopeCards();
  const list = $('#commuteScope').value === 'due' ? scope.filter(c => c.nextReview <= today) : scope.slice();
  shuffleArray(list);
  commute.list = list.filter(c => c.word);
  commute.idx = 0;
}

function openCommute() {
  // 複習頁正在播的先停掉
  playbackGen++;
  stopAudioPlayback();
  stopSpeechPlayback();
  stopShadowRecording(true);
  loadCommuteList();
  $('#commuteOverlay').hidden = false;
  renderCommute();
}

function closeCommute() {
  pauseCommute();
  $('#commuteOverlay').hidden = true;
}

function commuteStepText(text) {
  $('#commuteStep').textContent = text || '';
}

function renderCommute() {
  const n = commute.list.length;
  $('#commuteProgress').textContent = n
    ? `${Math.min(commute.idx + 1, n)} / ${n}`
    : ($('#commuteScope').value === 'due' ? '今天沒有要複習的卡，可以把範圍改成「全部」' : '這個範圍裡沒有卡片');
  $('#commutePlayBtn').classList.toggle('playing', commute.playing);
  $('#commutePlayBtn').setAttribute('aria-label', commute.playing ? '暫停' : '播放');
  $('#commutePlayBtn').disabled = n === 0;
  if (!commute.playing) commuteStepText(n && commute.idx >= n ? '播完了，按播放從頭再聽一輪' : '');
  renderCommuteText();
}

// 文字跟著播放進度露出：練說時外文要等播到才出現，才有時間自己先想
function renderCommuteText(revealed) {
  if (revealed) commute.revealed = revealed;
  const card = commute.list[commute.idx];
  const show = $('#commuteShowText').checked;
  const r = commute.revealed || {};
  $('#commuteWord').textContent = card && show && r.word ? card.word : '';
  $('#commuteMeaning').textContent = card && show && r.meaning ? card.meaning : '';
}

function requestCommuteWakeLock() {
  if (!navigator.wakeLock?.request) return;
  navigator.wakeLock.request('screen').then(lock => { commute.wakeLock = lock; }).catch(() => { /* 省電模式等情況會被拒 */ });
}

function releaseCommuteWakeLock() {
  if (commute.wakeLock) commute.wakeLock.release().catch(() => { });
  commute.wakeLock = null;
}

function startCommute() {
  if (!commute.list.length) return;
  if (commute.idx >= commute.list.length) {
    shuffleArray(commute.list);
    commute.idx = 0;
  }
  runCommute();
}

function pauseCommute() {
  commute.token++;
  if (commute.playing) {
    playbackGen++; // 還在下載的 Drive 音檔回來後不要再播
    stopAudioPlayback();
    stopSpeechPlayback();
  }
  commute.playing = false;
  autoPlaybackActive = false;
  releaseCommuteWakeLock();
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  renderCommute();
}

function restartCommute() {
  pauseCommute();
  startCommute();
}

function jumpCommute(delta) {
  const n = commute.list.length;
  if (!n) return;
  const wasPlaying = commute.playing;
  pauseCommute();
  commute.idx = Math.max(0, Math.min(n - 1, commute.idx + delta));
  commute.revealed = {};
  renderCommute();
  if (wasPlaying) startCommute();
}

async function runCommute() {
  const token = ++commute.token;
  const alive = () => token === commute.token;
  commute.playing = true;
  autoPlaybackActive = true;
  requestCommuteWakeLock();
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';

  while (alive() && commute.idx < commute.list.length) {
    const card = commute.list[commute.idx];
    const gapMs = Number($('#commuteGap').value || 3) * 1000;
    const lang = getLangCode(card.lang || 'en-US') || 'en-US';
    const langName = VIDEO_LANG_NAMES[lang] || '外文';
    renderCommuteText({});
    renderCommute();
    if ('mediaSession' in navigator && window.MediaMetadata) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: card.word, artist: card.meaning || '', album: 'Crystal Learning 通勤連播' });
      } catch (e) { /* ignore */ }
    }

    if ($('#commuteOrder').value === 'speak') {
      commuteStepText('中文');
      renderCommuteText({ meaning: true });
      await speakAndWait(card.meaning, 'zh-TW', alive);
      if (!alive()) return;
      // 讓你說的時間：停頓秒數再加上句子長度
      commuteStepText(`換你用${langName}說說看…`);
      await sleepWhile(gapMs + String(card.word).length * 150, alive);
      if (!alive()) return;
      commuteStepText(langName);
      renderCommuteText({ meaning: true, word: true });
      await playCardForeignAndWait(card, alive);
      if (!alive()) return;
      commuteStepText('');
      await sleepWhile(gapMs, alive);
    } else {
      commuteStepText(langName);
      renderCommuteText({ word: true });
      await playCardForeignAndWait(card, alive);
      if (!alive()) return;
      commuteStepText('…');
      await sleepWhile(gapMs, alive);
      if (!alive()) return;
      commuteStepText('中文');
      renderCommuteText({ word: true, meaning: true });
      await speakAndWait(card.meaning, 'zh-TW', alive);
      if (!alive()) return;
      await sleepWhile(800, alive);
      if (!alive()) return;
      commuteStepText(`${langName}（再一次）`);
      await playCardForeignAndWait(card, alive);
      if (!alive()) return;
      commuteStepText('');
      await sleepWhile(gapMs, alive);
    }
    if (!alive()) return;
    commute.idx++;
  }
  if (!alive()) return;
  commute.playing = false;
  autoPlaybackActive = false;
  releaseCommuteWakeLock();
  renderCommute();
}

// ── Audio Upload & Recording ──
async function uploadAudioToDrive(blob, filename, lang, statusEl, targetInput) {
  if (!statusEl || !targetInput) return;
  statusEl.className = 'audio-status uploading';
  statusEl.textContent = '上傳中，請稍候...';
  statusEl.style.display = 'block';

  try {
    const base64Data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    const shareUrl = await NotionAPI.uploadAudio(base64Data, filename, blob.type, lang);
    targetInput.value = shareUrl;
    targetInput._syncAudioFields?.();
    statusEl.className = 'audio-status success';
    statusEl.textContent = `音檔上傳成功！(${lang || 'other'})`;
    showToast('音檔上傳成功！');
  } catch (e) {
    console.error('Audio upload failed:', e);
    statusEl.className = 'audio-status error';
    statusEl.textContent = '上傳失敗：' + e.message;
    showToast('音檔上傳失敗：' + e.message);
  }
}

function initAudioActions() {
  // Helper to bind both Add and Edit forms
  const bindAudioButtons = (uploadBtnId, recordBtnId, fileInputId, statusId, audioUrlInputId, langSelectId) => {
    const uploadBtn = $(`#${uploadBtnId}`);
    const recordBtn = $(`#${recordBtnId}`);
    const fileInput = $(`#${fileInputId}`);
    const statusEl = $(`#${statusId}`);
    const urlInput = $(`#${audioUrlInputId}`);
    const getLang = () => getLangValue(langSelectId) || 'other';

    if (!uploadBtn || !recordBtn || !fileInput) return;

    // ── Upload from file ──
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      await uploadAudioToDrive(file, file.name, getLang(), statusEl, urlInput);
      fileInput.value = ''; // Reset so same file can be chosen again
    });

    // ── Record from microphone ──
    let mediaRecorder = null;
    let recordedChunks = [];

    recordBtn.addEventListener('click', async () => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        // Stop recording
        mediaRecorder.stop();
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recordedChunks = [];
        mediaRecorder = new MediaRecorder(stream);

        mediaRecorder.addEventListener('dataavailable', e => {
          if (e.data.size > 0) recordedChunks.push(e.data);
        });

        mediaRecorder.addEventListener('stop', async () => {
          // Stop all tracks to release microphone
          stream.getTracks().forEach(t => t.stop());
          recordBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg> 錄音`;
          recordBtn.classList.remove('recording');

          const mimeType = mediaRecorder.mimeType || 'audio/webm';
          const blob = new Blob(recordedChunks, { type: mimeType });
          const ext = mimeType.includes('ogg') ? 'ogg' : mimeType.includes('mp4') ? 'mp4' : 'webm';
          const filename = `recording_${Date.now()}.${ext}`;
          await uploadAudioToDrive(blob, filename, getLang(), statusEl, urlInput);
        });

        mediaRecorder.start();
        recordBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg> 停止錄音`;
        recordBtn.classList.add('recording');

        if (statusEl) {
          statusEl.className = 'audio-status recording';
          statusEl.textContent = '錄音中...';
          statusEl.style.display = 'block';
        }
      } catch (e) {
        console.error('Microphone access error:', e);
        showToast('無法存取麥克風，請確認瀏覽器權限');
      }
    });
  };

  bindAudioButtons('addUploadAudioBtn', 'addRecordAudioBtn', 'addAudioFileInput', 'addAudioStatus', 'inputAudioUrl', 'inputLang');
  bindAudioButtons('editUploadAudioBtn', 'editRecordAudioBtn', 'editAudioFileInput', 'editAudioStatus', 'editAudioUrl', 'editLang');

  bindAudioStartField('inputAudioUrl', 'inputAudioStart', 'addAudioStartRow');
  bindAudioStartField('editAudioUrl', 'editAudioStart', 'editAudioStartRow');
  bindAudioNewTabField('inputAudioUrl', 'inputAudioNewTab', 'addAudioNewTabRow');
  bindAudioNewTabField('editAudioUrl', 'editAudioNewTab', 'editAudioNewTabRow');
}

// Global audio object to prevent overlapping playback
let currentAudio = null;
// 正在播（或正在下載準備播）音檔的按鈕，被別的發音打斷時要把它的動畫拿掉
let currentAudioBtn = null;
// 每按一次發音就 +1。Drive 音檔下載要好幾秒，下載完發現已經不是最新的那次就別播了，
// 不然會跟後來按的發音疊在一起
let playbackGen = 0;
// 每次叫 playOnSharedAudio 就 +1，用來判斷共用 audio 元素現在歸誰管
let sharedAudioToken = 0;
// 最近一次 speakText 唸的那句；只取消自己唸的，不去動 iOS 解鎖用的那句空白
let lastTtsUtterance = null;

function stopAudioPlayback() {
  if (sharedAudio && !sharedAudio.paused) {
    try { sharedAudio.pause(); } catch (e) { }
  }
  if (currentAudioBtn) {
    currentAudioBtn.classList.remove('speaking');
    currentAudioBtn = null;
  }
}

function stopSpeechPlayback() {
  if (!lastTtsUtterance || !window.speechSynthesis) return;
  lastTtsUtterance = null;
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) window.speechSynthesis.cancel();
}

// fileId → blob object URL（抓過的音檔，重播直接用不再連網）
const driveBlobCache = {};

// fileId → 上次全部失敗的時間，這段期間內再點就直接跳系統發音，不重跑一輪等待
// 記進 localStorage 的只有「不會再變的結論」，才不會白等：
//   directBlockedAt — Google 用 Fetch Metadata 擋掉跨站讀取，是政策層級、不因檔案而異
//   tooLarge[fileId] — 後端明講檔案超過 base64 上限，同一個 id 不會突然變小
// 逾時或其他失敗刻意「不」記：換小檔案、重新部署後端都可能讓它變成功，
// 使用者主動按播放鍵就是「再試一次」的意思，記起來會讓人永遠試不回來
const DRIVE_UNPLAYABLE_KEY = 'crystal_drive_unplayable';
const DRIVE_UNPLAYABLE_TTL = 24 * 60 * 60 * 1000;

function readDriveUnplayable() {
  try {
    const raw = JSON.parse(localStorage.getItem(DRIVE_UNPLAYABLE_KEY) || '{}');
    const tooLarge = {};
    // 過期的順手丟掉，不然這包會一直長大
    for (const [id, ts] of Object.entries(raw.tooLarge || {})) {
      if (Date.now() - ts < DRIVE_UNPLAYABLE_TTL) tooLarge[id] = ts;
    }
    const blockedAt = raw.directBlockedAt && Date.now() - raw.directBlockedAt < DRIVE_UNPLAYABLE_TTL
      ? raw.directBlockedAt : 0;
    return { tooLarge, directBlockedAt: blockedAt };
  } catch (e) {
    return { tooLarge: {}, directBlockedAt: 0 };
  }
}

function writeDriveUnplayable(patch) {
  const cur = readDriveUnplayable();
  const next = {
    tooLarge: { ...cur.tooLarge, ...(patch.tooLarge || {}) },
    directBlockedAt: patch.directBlockedAt || cur.directBlockedAt || 0,
  };
  try { localStorage.setItem(DRIVE_UNPLAYABLE_KEY, JSON.stringify(next)); } catch (e) { }
}

// 在共用的 audio 元素上播放；resolve = 真的開始播了，reject = 這個來源不能用
// 重點：play() 要在同一個 tick 內叫，中間不能 await，否則 iOS 會判定脫離使用者手勢
function playOnSharedAudio(src, btnElement, timeoutMs = 2000, startSeconds = 0) {
  return new Promise((resolve, reject) => {
    const audio = getSharedAudio();
    const token = ++sharedAudioToken;
    audio.onended = null;
    audio.onerror = null;
    audio.onloadedmetadata = null;
    try { audio.pause(); } catch (e) { }

    // 跳到指定秒數。metadata 還沒載完時設 currentTime 會失敗，
    // 所以 loadedmetadata 和 play() 成功後各叫一次，先到的那次生效、另一次會被下面的 guard 擋掉
    const seek = () => {
      if (!startSeconds) return;
      try {
        // 起始時間超過音檔長度就當作沒設，不然按下去等於立刻結束、聽起來像壞掉
        if (audio.duration && startSeconds >= audio.duration) return;
        if (Math.abs(audio.currentTime - startSeconds) < 0.5) return;
        audio.currentTime = startSeconds;
      } catch (e) { }
    };

    let settled = false;
    let timer = null;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      // 已經被下一次播放接手的話，元素上的來源和事件都是新的那次的，不能動
      if (token === sharedAudioToken) {
        audio.onerror = null;
        audio.onloadedmetadata = null;
        // 逾時只是我們不等了，瀏覽器還在背景載入，play() 也還在排隊，
        // 不 pause 的話等它載好會自己播出來，跟後面改用的系統發音疊在一起。
        // 只 pause 不清 src：iOS 的播放解鎖綁在這顆元素上，重新 load 有可能被重置
        try { audio.pause(); } catch (e) { }
      }
      reject(err || new Error('audio error'));
    };
    const ok = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      seek();
      currentAudio = audio;
      currentAudioBtn = btnElement;
      if (btnElement) btnElement.classList.add('speaking');
      const done = () => {
        if (btnElement) btnElement.classList.remove('speaking');
        if (currentAudioBtn === btnElement) currentAudioBtn = null;
      };
      audio.onended = done;
      audio.onerror = done;
      resolve();
    };

    timer = setTimeout(() => fail(new Error('timeout')), timeoutMs);
    audio.onerror = () => fail(audio.error);
    audio.onloadedmetadata = seek;
    audio.src = src;
    try {
      const p = audio.play();
      if (p && p.then) p.then(ok).catch(fail);
      else ok();
    } catch (e) { fail(e); }
  });
}

// Drive 真正供檔的網址（drive.google.com/uc 只是 303 轉到這裡）
// 回 audio/mpeg + accept-ranges: bytes + access-control-allow-origin: *
function driveDownloadUrl(fileId) {
  return `https://drive.usercontent.google.com/download?id=${fileId}&export=download`;
}

// 直接用 <audio src> 載會被 Cross-Origin-Resource-Policy: same-site 擋掉（Safari 嚴格執行，Chrome 較寬鬆）。
// 但這個網址有 ACAO: *，改用 fetch 走 CORS 模式就能拿到內容，轉成 blob URL 後等同同源，
// 連 Content-Disposition: attachment、303 轉址、Range 支援全部一併繞開。
// 失敗要「快點放棄」才不會讓使用者乾等，所有連網動作都掛上逾時
function fetchWithTimeout(url, options = {}, timeoutMs = 3000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(url, { ...options, signal: ctrl.signal })
    .finally(() => clearTimeout(timer));
}

async function fetchDriveBlobUrl(fileId) {
  if (driveBlobCache[fileId]) return driveBlobCache[fileId];
  // 這條要把整個音檔下載完才算成功，原本 3 秒是照「連不上就快點放棄」抓的，
  // 但幾 MB 的音檔在手機網路上本來就要好幾秒，等於網路一慢就一定失敗、退回開新分頁
  let res;
  try {
    res = await fetchWithTimeout(driveDownloadUrl(fileId), { mode: 'cors', credentials: 'omit' }, 8000);
  } catch (err) {
    // CORS 被擋時瀏覽器不會把 403 交到我們手上，只會丟 TypeError（連狀態碼都讀不到），
    // 所以這種也要當成「這條路不通」記起來。逾時丟的是 AbortError，不算在內
    if (err.name === 'TypeError') markDriveDirectBlocked();
    throw err;
  }
  // 403 不是權限問題：Drive 的下載端點掛了 Fetch Metadata 政策
  // （回應帶 vary: Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site），
  // 只要 Sec-Fetch-Site 是 cross-site 就一律 403，不分 cors／no-cors／有沒有 Range，
  // 檔案開不開放共用都一樣。curl 不送這些 header 所以測起來是 206，很容易誤判成權限問題。
  // 記起來之後就別再白試這條跟串流那條，直接走後端
  if (res.status === 401 || res.status === 403) {
    markDriveDirectBlocked();
    throw new Error('Google 擋掉跨站讀取（與共用設定無關）');
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  // 檔案太大時 Drive 會先回一頁病毒掃描確認頁；沒開放共用時回的則是登入頁，兩種都是 HTML
  if (blob.type && blob.type.indexOf('text/html') === 0) throw new Error('Drive 回的是網頁不是音檔（檔案過大會先回病毒掃描確認頁）');
  const blobUrl = URL.createObjectURL(blob);
  driveBlobCache[fileId] = blobUrl;
  return blobUrl;
}

// 後端沒部署 getAudio 端點的話，這條每次都白跑，確認過一次就整個 session 跳過
let driveProxyUnavailable = false;
// 超過後端 base64 大小上限的檔案，再點幾次都是同樣結果，不要每次都等滿逾時
// Google 用 Fetch Metadata 擋掉跨站讀取時，直連串流與 CORS blob 兩條都不可能通，
// 遇過一次就整個 session 直接走後端，不要每張卡都再白試兩次。
// 留成旗標而不是寫死順序，是因為這是 Google 端的政策，哪天放寬就會自己走回快的那條
let driveDirectBlocked = readDriveUnplayable().directBlockedAt > 0;

function markDriveDirectBlocked() {
  driveDirectBlocked = true;
  writeDriveUnplayable({ directBlockedAt: Date.now() });
}

// 再退一步：請後端把檔案轉 base64 回來（Google 之後改 CORS 政策時的保險）
async function fetchDriveBlobUrlViaProxy(fileId) {
  if (driveBlobCache[fileId]) return driveBlobCache[fileId];
  if (driveProxyUnavailable) throw new Error('後端無 getAudio 端點');
  if (readDriveUnplayable().tooLarge[fileId]) throw new Error('檔案超過後端 base64 上限');
  const audioUrl = proxyGetUrl({ action: 'getAudio', fileId });
  if (!audioUrl) throw new Error('尚未設定後端 Proxy URL');

  // Apps Script 本身回應就要 2~3 秒，再加 base64 編碼，逾時不能設太短。
  // Google 擋掉跨站直讀之後這條變成 Drive 音檔唯一的路，接近上限的檔案
  // （20MB 的檔案 base64 後約 27MB）光是傳到手機上就可能超過十幾秒，
  // 12 秒等於把大檔案一律判死。這個等待每個檔案每個 session 只會發生一次，
  // 拿到的 blob 會被 driveBlobCache 接住，之後重播不再連網
  let res;
  try {
    res = await fetchWithTimeout(audioUrl, {}, 30000);
  } catch (err) {
    // AbortError 的原生訊息是「signal is aborted without reason」，看不出發生什麼事。
    // 這條是整包下載，逾時幾乎都代表檔案太大而不是網路斷線，訊息要講得出重點
    if (err.name === 'AbortError') throw new Error('後端逾時，檔案太大傳不完');
    throw err;
  }
  const json = await res.json();
  // 後端還是舊版時會忽略 action、回傳整包卡片，用有沒有 base64 判斷
  if (!json.success) {
    if (/too large/i.test(json.error || '')) writeDriveUnplayable({ tooLarge: { [fileId]: Date.now() } });
    throw new Error(json.error || 'getAudio failed');
  }
  if (!json.base64) {
    driveProxyUnavailable = true;
    throw new Error('後端尚未重新部署');
  }

  const binary = atob(json.base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blobUrl = URL.createObjectURL(new Blob([bytes], { type: json.mimeType || 'audio/mpeg' }));
  driveBlobCache[fileId] = blobUrl;
  return blobUrl;
}

async function playGoogleDriveAudio(url, btnElement, onErrorCallback) {
  const fileIdMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (!fileIdMatch) {
    playDirectAudio(url, btnElement, onErrorCallback);
    return;
  }

  const fileId = fileIdMatch[1];
  // 起始秒數寫在卡片網址的 hash 上，但真正播的是 blob／download 網址，要自己帶過去
  const startSeconds = getAudioStartSeconds(url) || 0;

  const gen = playbackGen;
  // 中途使用者又按了別的發音：這次就不播了，也不能退回系統發音或開新分頁
  const superseded = () => {
    if (gen === playbackGen) return false;
    if (btnElement && btnElement !== currentAudioBtn) btnElement.classList.remove('speaking');
    return true;
  };

  currentAudioBtn = btnElement;
  if (btnElement) btnElement.classList.add('speaking');

  // 抓過就直接播，不再連網
  if (driveBlobCache[fileId]) {
    try {
      await playOnSharedAudio(driveBlobCache[fileId], btnElement, 2000, startSeconds);
      return;
    } catch (err) {
      // 被新的播放打斷不代表 blob 壞了，別把快取丟掉
      if (superseded()) return;
      console.warn('Cached blob playback failed:', err);
      URL.revokeObjectURL(driveBlobCache[fileId]);
      delete driveBlobCache[fileId];
    }
  }

  const errors = [];

  // 直連 <audio src> 排第一：三條裡只有這條是串流且支援 Range，
  // 長音檔可以直接跟伺服器要第 140 秒那段的位元組，不用先把前面兩分鐘下載完，
  // 也不用把幾十 MB 整包塞進記憶體（webclip 裡很容易就爆掉）。
  // 它原本排最後是因為 Safari 會用 CORP 擋掉，但那是網路層直接拒絕、失敗得很快，
  // 排前面對 Safari 幾乎不多花時間，對 Chrome／Android 則是長音檔秒開。
  // 只試最終供檔網址就好，drive.google.com/uc 只是 303 轉到同一個位置，試兩次是白等。
  // 逾時給得比原本的 2 秒寬：CORP 擋掉是立刻報錯不吃逾時，這個值只在網路慢時才咬到，
  // 設太短等於把慢網路的使用者推去走「整包下載」那條更慢的路
  if (!driveDirectBlocked) {
    try {
      await playOnSharedAudio(driveDownloadUrl(fileId), btnElement, 5000, startSeconds);
      return;
    } catch (err) {
      if (superseded()) return;
      console.warn('drive-direct-stream failed:', err);
      errors.push(`drive-direct-stream: ${err.message}`);
    }
  }

  // 以下兩條都要整包下載完才播，是給擋掉串流的瀏覽器用的備援
  const strategies = [
    ...(driveDirectBlocked ? [] : [['drive-cors-blob', () => fetchDriveBlobUrl(fileId)]]),
    ['proxy-base64-blob', () => fetchDriveBlobUrlViaProxy(fileId)],
  ];

  for (const [name, getBlobUrl] of strategies) {
    try {
      const blobUrl = await getBlobUrl();
      // 下載期間使用者已經按了別的，blob 留在快取裡下次用，這次不播
      if (superseded()) return;
      await playOnSharedAudio(blobUrl, btnElement, 4000, startSeconds);
      return; // Success
    } catch (err) {
      if (superseded()) return;
      console.warn(`${name} failed:`, err);
      errors.push(`${name}: ${err.message}`);
    }
  }

  if (superseded()) return;
  giveUpDriveAudio(url, fileId, startSeconds, errors, btnElement, onErrorCallback, 8000);
}

// 三條策略都失敗（或先前就確認過失敗）之後的收尾
function giveUpDriveAudio(url, fileId, startSeconds, errors, btnElement, onErrorCallback, toastMs) {
  if (btnElement) btnElement.classList.remove('speaking');

  // standalone（加入主畫面）開新分頁多半沒反應，直接退回系統發音比較有用；
  // 連播／純聽自動播放時也一樣，不是使用者按的，突然跳出新分頁只會打斷
  if (isStandaloneApp() || autoPlaybackActive) {
    showToast(`音檔播放失敗（${errors[0] || '未知原因'}），改用系統發音`);
    if (onErrorCallback) onErrorCallback();
    return;
  }

  // 三條策略的錯誤全部帶出來：前兩條失敗多半是 Google 擋掉跨站讀取，
  // 真正有診斷價值的常常是走後端那條（檔案過大／後端沒重新部署）
  const reason = errors.join(' / ') || '未知原因';
  // Drive 的音訊播放器不吃 t 參數（那是影片才有的），退到這條就一定從頭播，
  // 與其讓人以為設定壞掉，不如講明白
  const startNote = startSeconds ? `，且 Drive 不會自動跳到 ${formatSecondsAsTime(startSeconds)}` : '';
  // 開新分頁會馬上把焦點搶走，用預設的 2.5 秒等於沒機會看，第一次失敗那則留久一點
  showToast(`無法直接播放（${reason}）${startNote}，改開新分頁`, toastMs);
  // 影片檔的話 Drive 播放器讀得到 query 的 t，順手轉一下；音檔則是無效但無害
  window.open(withAudioStart(url, startSeconds), '_blank');
}

function playDirectAudio(url, btnElement, onErrorCallback) {
  playOnSharedAudio(url, btnElement, 2000, getAudioStartSeconds(url) || 0).catch(e => {
    console.warn('Audio play blocked or failed:', e);
    if (btnElement) btnElement.classList.remove('speaking');
    if (onErrorCallback) onErrorCallback();
  });
}

// ── Auto-Translate & OCR Smart Input ──

// Map card lang to MyMemory language code
const MYMEMORY_LANG_MAP = {
  'en-US': 'en', 'en-GB': 'en', 'ja-JP': 'ja', 'zh-TW': 'zh-TW',
  'ko-KR': 'ko', 'fr-FR': 'fr', 'de-DE': 'de', 'es-ES': 'es',
  'it-IT': 'it', 'pt-BR': 'pt', 'th-TH': 'th', 'vi-VN': 'vi',
};

async function autoTranslate(word, fromLang, statusEl) {
  if (!word) return;
  const from = MYMEMORY_LANG_MAP[getLangCode(fromLang) || fromLang] || 'en';
  const to = 'zh-TW';

  statusEl.style.display = 'block';
  statusEl.textContent = '翻譯中...';
  statusEl.className = 'audio-status uploading';

  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${from}|${to}`
    );
    const data = await res.json();
    const translated = data?.responseData?.translatedText;

    if (translated && translated !== word) {
      $('#inputMeaning').value = translated;
      statusEl.textContent = `翻譯成功！`;
      statusEl.className = 'audio-status success';
    } else {
      statusEl.textContent = '無法翻譯，請手動填寫';
      statusEl.className = 'audio-status error';
    }
  } catch (e) {
    statusEl.textContent = '翻譯服務無法連線';
    statusEl.className = 'audio-status error';
  }
}

async function runOCR(imageFile, _lang) {
  const overlay = $('#ocrOverlay');
  const wordList = $('#ocrWordList');
  const fullText = $('#ocrFullText');
  const confirmBtn = $('#ocrConfirmBtn');
  const confirmLabel = $('#ocrConfirmLabel');
  let selectedWords = new Set();

  overlay.style.display = 'flex';
  wordList.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.35rem;color:var(--text-muted);font-size:0.85rem"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>傳送至 Google Vision 辨識中...</span>`;
  fullText.textContent = '';
  if (confirmLabel) confirmLabel.textContent = '確認填入（0 個字詞）';
  confirmBtn.disabled = true;

  const syncConfirmBtn = () => {
    const n = selectedWords.size;
    confirmBtn.disabled = n === 0;
    if (confirmLabel) confirmLabel.textContent = `確認填入（${n} 個字詞）`;
  };
  confirmBtn.onclick = () => {
    if (selectedWords.size === 0) return;
    $('#inputWord').value = [...selectedWords].join('');
    overlay.style.display = 'none';
  };

  try {
    const proxyUrl = getNotionProxyUrl();
    if (!proxyUrl) {
      throw new Error('請先在設定中填入 Proxy URL');
    }

    // Compress image to ≤ 1MB before sending (Cloud Vision limit)
    wordList.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.35rem;color:var(--text-muted);font-size:0.85rem"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>壓縮圖片中...</span>`;
    const compressed = await compressImage(imageFile, 800); // 800KB safe margin
    if (!compressed) throw new Error('圖片壓縮失敗');

    wordList.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.35rem;color:var(--text-muted);font-size:0.85rem"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>Google Vision 辨識中...</span>`;

    const json = await proxyPost({
      action: 'ocrImage',
      base64Data: compressed.base64,
      mimeType: compressed.mimeType,
    });

    throwIfUnauthorized(json);
    if (!json.success) {
      throw new Error(json.error || 'OCR 失敗');
    }

    const text = json.fullText || '';
    fullText.textContent = text || '(未辨識到文字)';

    const words = json.words || [];

    wordList.innerHTML = '';

    if (words.length === 0 && !text) {
      wordList.innerHTML = '<span style="color:var(--text-muted);font-size:0.85rem">未辨識到文字，請嘗試更清晰的照片</span>';
      return;
    }

    // If no word tokens, split full text into candidates
    const candidates = words.length > 0 ? words :
      text.split(/\s+/).filter(w => w.length > 0);
    const unique = [...new Set(candidates)].slice(0, 30); // cap at 30 chips

    // Show multi-select chips
    unique.forEach(word => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'lang-btn ocr-word-chip';
      chip.style.cssText = 'font-size:0.9rem;padding:0.4rem 0.8rem';
      chip.textContent = word;
      chip.addEventListener('click', () => {
        if (selectedWords.has(word)) {
          selectedWords.delete(word);
          chip.classList.remove('selected');
        } else {
          selectedWords.add(word);
          chip.classList.add('selected');
        }
        syncConfirmBtn();
      });
      wordList.appendChild(chip);
    });

    // Auto-select if only one token
    if (unique.length === 1) {
      wordList.querySelector('.ocr-word-chip')?.click();
    }

  } catch (e) {
    console.error('[OCR]', e);
    wordList.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.35rem;color:var(--text-muted);font-size:0.85rem"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>${e.message || '辨識失敗，請重試'}</span>`;
  }
}



// ── Image compression (client-side, max maxKB) ──
function compressImage(file, maxKB = 50) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      let { width, height } = img;
      // Scale down if very large
      const MAX_DIM = 1200;
      if (width > MAX_DIM || height > MAX_DIM) {
        const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      // Binary search quality for target size
      let lo = 0.1, hi = 0.95, best = null;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        const dataUrl = canvas.toDataURL('image/jpeg', mid);
        const base64 = dataUrl.split(',')[1];
        const kb = (base64.length * 3 / 4) / 1024;
        if (kb <= maxKB) { best = dataUrl; lo = mid; }
        else { hi = mid; }
      }
      // Fallback to lowest quality
      if (!best) best = canvas.toDataURL('image/jpeg', 0.1);
      const b64 = best.split(',')[1];
      resolve({ dataUrl: best, base64: b64, mimeType: 'image/jpeg' });
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

// ── Upload image to Google Drive /img/ directory ──
async function uploadImageToDrive(file, lang, statusEl) {
  const url = getNotionProxyUrl();
  if (!url) return null;
  if (statusEl) {
    statusEl.className = 'audio-status uploading';
    statusEl.style.display = 'block';
    statusEl.textContent = '處理圖片中...';
  }
  const compressed = await compressImage(file, 50);
  if (!compressed) {
    if (statusEl) {
      statusEl.className = 'audio-status error';
      statusEl.textContent = '圖片處理失敗';
    }
    return null;
  }
  if (statusEl) {
    statusEl.className = 'audio-status uploading';
    statusEl.textContent = '上傳中，請稍候...';
  }
  try {
    const json = await proxyPost({
      action: 'uploadImage',
      base64Data: compressed.base64,
      filename: `img_${Date.now()}.jpg`,
      mimeType: compressed.mimeType,
      lang: lang || 'other',
    });
    if (json.success) {
      if (statusEl) {
        statusEl.className = 'audio-status success';
        statusEl.textContent = '圖片上傳成功！';
      }
      return json.url;
    }
    if (statusEl) {
      statusEl.className = 'audio-status error';
      statusEl.textContent = '上傳失敗：' + (json.error || '');
    }
    return null;
  } catch (e) {
    if (statusEl) {
      statusEl.className = 'audio-status error';
      statusEl.textContent = '上傳失敗';
    }
    return null;
  }
}

// ── Tag Input ──
function initTagInput(textInputEl, chipRowEl, hiddenEl, suggestionsEl) {
  const allTags = () => hiddenEl.value ? hiddenEl.value.split(',').map(t => t.trim()).filter(Boolean) : [];

  const renderChips = () => {
    chipRowEl.innerHTML = '';
    allTags().forEach(tag => {
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.innerHTML = `${escapeHtml(tag)}<button type="button" class="tag-remove" aria-label="移除">&times;</button>`;
      chip.querySelector('.tag-remove').addEventListener('click', () => {
        const tags = allTags().filter(t => t !== tag);
        hiddenEl.value = tags.join(',');
        renderChips();
      });
      chipRowEl.appendChild(chip);
    });
  };

  const addTag = (val) => {
    const tag = val.trim();
    if (!tag) return;
    const tags = allTags();
    if (!tags.includes(tag)) tags.push(tag);
    hiddenEl.value = tags.join(',');
    renderChips();
    textInputEl.value = '';
    suggestionsEl.style.display = 'none';
  };

  const showSuggestions = (query) => {
    const allCats = [...new Set(
      cards.flatMap(c => (c.category || '').split(',').map(t => t.trim()))
        .filter(Boolean)
    )];
    const filtered = allCats.filter(c => c.toLowerCase().includes(query.toLowerCase()) && !allTags().includes(c));
    if (filtered.length === 0) { suggestionsEl.style.display = 'none'; return; }
    suggestionsEl.innerHTML = filtered.map(c =>
      `<div class="tag-suggestion-item" data-val="${escapeHtml(c)}">${escapeHtml(c)}</div>`
    ).join('');
    suggestionsEl.style.display = 'block';
    suggestionsEl.querySelectorAll('.tag-suggestion-item').forEach(el => {
      el.addEventListener('mousedown', (e) => {
        e.preventDefault(); // Prevent input onBlur from firing first
        addTag(el.dataset.val);
      });
    });
  };

  textInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(textInputEl.value);
    } else if (e.key === 'Backspace' && textInputEl.value === '') {
      const tags = allTags();
      if (tags.length > 0) {
        tags.pop();
        hiddenEl.value = tags.join(',');
        renderChips();
      }
    }
  });
  textInputEl.addEventListener('input', () => showSuggestions(textInputEl.value));
  textInputEl.addEventListener('blur', () => {
    setTimeout(() => { suggestionsEl.style.display = 'none'; }, 200);
    if (textInputEl.value.trim()) addTag(textInputEl.value);
  });
  // clicking wrapper focuses input
  chipRowEl.parentElement?.addEventListener('click', () => textInputEl.focus());

  return { renderChips, setTags: (csv) => { hiddenEl.value = csv || ''; renderChips(); } };
}

let _addImageUrl = ''; // temp storage for pending image URL in Add form
let _isAddingCard = false; // 新增卡片送出中，擋重複送出
let _editImageUrl = ''; // temp storage for pending image URL in Edit modal
let _addTagInput = null;
let _editTagInput = null;

function initSmartInput() {
  // ─ Translate button (Add form) ─
  const translateBtn = $('#autoTranslateBtn');
  const translateStatus = $('#translateStatus');
  if (translateBtn) {
    translateBtn.addEventListener('click', async () => {
      const word = $('#inputWord').value.trim();
      if (!word) { showToast('請先填寫生字'); return; }
      const lang = getLangValue('inputLang');
      await autoTranslate(word, lang, translateStatus);
    });
  }

  // ─ Translate button (Edit modal) ─
  const editTranslateBtn = $('#editAutoTranslateBtn');
  const editTranslateStatus = $('#editTranslateStatus');
  if (editTranslateBtn) {
    editTranslateBtn.addEventListener('click', async () => {
      const word = $('#editWord').value.trim();
      if (!word) { showToast('請先填寫生字'); return; }
      const lang = getLangValue('editLang') || getLangValue('inputLang');
      // 翻譯結果直接填入 editMeaning
      editTranslateStatus.style.display = 'block';
      editTranslateStatus.textContent = '翻譯中...';
      editTranslateStatus.className = 'audio-status uploading';
      const from = MYMEMORY_LANG_MAP[getLangCode(lang) || lang] || 'en';
      try {
        const res = await fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${from}|zh-TW`
        );
        const data = await res.json();
        const translated = data?.responseData?.translatedText;
        if (translated && translated !== word) {
          $('#editMeaning').value = translated;
          editTranslateStatus.textContent = '翻譯成功！';
          editTranslateStatus.className = 'audio-status success';
        } else {
          editTranslateStatus.textContent = '無法翻譯，請手動填寫';
          editTranslateStatus.className = 'audio-status error';
        }
      } catch (e) {
        editTranslateStatus.textContent = '翻譯服務無法連線';
        editTranslateStatus.className = 'audio-status error';
      }
    });
  }

  // ─ Auto Hiragana button (Add form) ─
  const autoHiraganaBtn = $('#autoHiraganaBtn');
  const inputLang = $('#inputLang');
  if (autoHiraganaBtn && inputLang) {
    const toggleAddHiraganaBtn = () => {
      autoHiraganaBtn.style.display = getLangCode(getLangValue('inputLang')) === 'ja-JP' ? 'inline-flex' : 'none';
    };
    inputLang.addEventListener('change', toggleAddHiraganaBtn);
    toggleAddHiraganaBtn(); // init

    autoHiraganaBtn.addEventListener('click', () =>
      runHiraganaConversion(autoHiraganaBtn, $('#inputWord'), $('#inputPronunciation'))
    );
  }

  // ─ Auto Hiragana button (Edit modal) ─
  const editAutoHiraganaBtn = $('#editAutoHiraganaBtn');
  const editLang = $('#editLang');
  if (editAutoHiraganaBtn && editLang) {
    initLangSelectCustom('editLang');
    const toggleEditHiraganaBtn = () => {
      editAutoHiraganaBtn.style.display = getLangCode(getLangValue('editLang')) === 'ja-JP' ? 'inline-flex' : 'none';
    };
    editLang.addEventListener('change', toggleEditHiraganaBtn);
    toggleEditHiraganaBtn(); // init

    editAutoHiraganaBtn.addEventListener('click', () =>
      runHiraganaConversion(editAutoHiraganaBtn, $('#editWord'), $('#editPronunciation'))
    );
  }

  // ─ Photo / OCR button (Add form - for word) ─
  const ocrBtn = $('#ocrPhotoBtn');
  const ocrInput = $('#ocrImageInput');
  if (ocrBtn && ocrInput) {
    ocrBtn.addEventListener('click', () => ocrInput.click());
    ocrInput.addEventListener('change', async () => {
      const file = ocrInput.files[0];
      if (!file) return;
      const lang = getLangValue('inputLang');
      await runOCR(file, lang);
      ocrInput.value = '';
    });
  }

  // ─ Image button (Add form - for meaning/card image) ─
  const meaningImageBtn = $('#meaningImageBtn');
  const meaningImageInput = $('#meaningImageInput');
  const meaningImageStatus = $('#meaningImageStatus');
  if (meaningImageBtn && meaningImageInput) {
    meaningImageBtn.addEventListener('click', () => meaningImageInput.click());
    meaningImageInput.addEventListener('change', async () => {
      const file = meaningImageInput.files[0];
      if (!file) return;
      const lang = getLangValue('inputLang');
      _addImageUrl = await uploadImageToDrive(file, lang, meaningImageStatus) || '';
      meaningImageInput.value = '';
    });
  }

  // ─ Image button (Edit modal - for meaning/card image) ─
  const editMeaningImageBtn = $('#editMeaningImageBtn');
  const editMeaningImageInput = $('#editMeaningImageInput');
  const editMeaningImageStatus = $('#editMeaningImageStatus');
  if (editMeaningImageBtn && editMeaningImageInput) {
    editMeaningImageBtn.addEventListener('click', () => editMeaningImageInput.click());
    editMeaningImageInput.addEventListener('change', async () => {
      const file = editMeaningImageInput.files[0];
      if (!file) return;
      const lang = getLangValue('editLang') || getLangValue('inputLang');
      _editImageUrl = await uploadImageToDrive(file, lang, editMeaningImageStatus) || '';
      editMeaningImageInput.value = '';
      if (_editImageUrl) {
        $('#editImageUrl').value = _editImageUrl;
      }
    });
  }

  // ─ OCR overlay close ─
  $('#ocrOverlayClose')?.addEventListener('click', () => {
    $('#ocrOverlay').style.display = 'none';
  });
  $('#ocrOverlay')?.addEventListener('click', (e) => {
    if (e.target === $('#ocrOverlay')) $('#ocrOverlay').style.display = 'none';
  });

  // ─ Tag inputs ─
  _addTagInput = initTagInput(
    $('#addTagInput'), $('#addTagChips'), $('#inputCategory'), $('#addTagSuggestions')
  );
  _editTagInput = initTagInput(
    $('#editTagInput'), $('#editTagChips'), $('#editCategory'), $('#editTagSuggestions')
  );
}

// 假名、長音符、數字與基本標點（「3時」這種轉完會是「3じ」，不能當成失敗）
const KANA_ONLY_RE = /^[\u3040-\u30FF0-9０-９、。，・\s]+$/;

// 回傳 { ok: true, hiragana } 或 { ok: false, reason }。
// reason='service' 是拿不到羅馬字（對外 API 掛掉、被限流、回非 JSON），
// reason='unconvertible' 是拿到了但轉不成假名。
// 兩種都絕不能把值寫回發音欄：舊寫法失敗時 return text，呼叫端又照單全收，
// 結果是發音欄被填上一模一樣的漢字且沒任何提示，看起來就像「按了沒反應」。
async function fetchHiragana(text) {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=ja&dt=rm&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    let romaji = '';
    if (data && data[0]) {
      data[0].forEach(segment => {
        if (segment[3]) romaji += segment[3] + ' ';
      });
    }
    if (!romaji) return { ok: false, reason: 'service' };
    // remove spaces completely since Japanese doesn't use spaces generally
    romaji = romaji.replace(/\s+/g, '').trim();

    // Convert macrons to standard romaji vowels so wanakana can process them
    romaji = romaji.replace(/[āĀ]/g, 'aa')
      .replace(/[īĪ]/g, 'ii')
      .replace(/[ūŪ]/g, 'uu')
      .replace(/[ēĒ]/g, 'ee')
      .replace(/[ōŌ]/g, 'ou');

    if (!window.wanakana) return { ok: false, reason: 'service' };

    // wanakana 是整串驗證：只要有一個不是合法羅馬字的字元（例如非日文漢字被改用拼音音譯、帶聲調符號的 à），
    // 它會把整串原樣吐回而不是只跳過那個字，所以這裡要再確認一次結果真的是假名。
    const hiragana = wanakana.toHiragana(romaji);
    if (!KANA_ONLY_RE.test(hiragana)) return { ok: false, reason: 'unconvertible' };
    return { ok: true, hiragana };
  } catch (e) {
    console.error('Hiragana fetched failed:', e);
    return { ok: false, reason: 'service' };
  }
}

// 新增與編輯兩張表單的轉換流程一模一樣，包含失敗提示，所以抽出來共用。
// 按鈕文字先存再還原，不把圖示的 SVG 再抄一份在這裡。
async function runHiraganaConversion(btn, wordEl, pronunciationEl) {
  const word = wordEl.value.trim();
  if (!word) { showToast('請先填寫生字'); return; }
  const label = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = '轉換中...';
  const result = await fetchHiragana(word);
  btn.disabled = false;
  btn.innerHTML = label;
  if (result.ok) {
    pronunciationEl.value = result.hiragana;
  } else if (result.reason === 'unconvertible') {
    showToast('這個字轉不出假名，請手動填寫');
  } else {
    showToast('讀音服務暫時無法使用，請手動填寫');
  }
}

/* ─────────────────────────────────────────────
   影片學習
   ─────────────────────────────────────────────
   貼 YouTube 網址，字幕跟著播放時間一句一句亮起。
   - 影片清單（看到哪裡、書籤）放在隱藏卡片 __crystal_videos__，跨裝置同步，逐部影片比 updatedAt
   - 字幕本身存在後端 Drive（Crystal_Learning/subs/<影片ID>_<語言>.json），本機另外快取。
     不塞進隱藏卡片：App 每次同步都會把整張字庫表讀回來，一部影片的字幕就有幾十 KB
   - 日文假名用 kuromoji 在瀏覽器裡斷詞產生，不存，每次開影片頁重算（字典約 17MB，瀏覽器會快取）
   ───────────────────────────────────────────── */
const VIDEOS_CARD_ID = '__crystal_videos__';
const VIDEO_LIST_KEY = 'crystal_video_list';
const VIDEO_SUBS_CACHE_PREFIX = 'crystal_video_subs_';
const VIDEO_SUBS_CACHE_MAX = 12; // localStorage 只有 5MB 左右，字幕只快取最近開過的幾部
const VIDEO_TOMBSTONE_DAYS = 60;
const VIDEO_SPEEDS = [0.5, 0.75, 1];
const VIDEO_LANG_NAMES = {
  'ja-JP': '日文', 'en-US': '英文', 'ko-KR': '韓文', 'fr-FR': '法文',
  'de-DE': '德文', 'es-ES': '西班牙文', 'th-TH': '泰文', 'vi-VN': '越南文',
};
const VIDEO_KANJI_RE = /[\u3400-\u9FFF\uF900-\uFAFF々〆ヵヶ]/;
const VIDEO_KANJI_SPLIT_RE = /[\u3400-\u9FFF\uF900-\uFAFF々〆ヵヶ]+|[^\u3400-\u9FFF\uF900-\uFAFF々〆ヵヶ]+/g;

// 一部影片：{ id, title, lang, pos, posAt, dur, subs, zh, marks: [{ s, cardId, at, deleted }], openedAt, updatedAt, deleted }
// 播放進度看 posAt、書籤逐個看 at，跟 updatedAt 分開比：只是在電腦播一下，不該蓋掉手機剛加的書籤
let videoList = [];
let videoPushTimer = null;
let kuromojiPromise = null;

// 播放頁的狀態。換影片時 loadGen 會加一，晚回來的非同步結果看到對不上就丟掉
const vp = {
  videoId: null, player: null, playerReady: false, lines: [], zh: null, ruby: null, readings: null,
  cur: -1, loop: false, loopIdx: -1, speedIdx: 2, timer: null, lastUserScroll: 0, autoScrollUntil: 0, posSavedAt: 0,
  loadGen: 0, fileTarget: null,
  // 播放器是否已經換到現在這部影片；換好之前 getCurrentTime 拿到的是上一部的時間
  settled: false, openedMs: 0,
  // 每換一次字幕檔加一，還在翻譯的舊字幕回來時對不上就丟掉
  subsRev: 0,
  // 每句拆好的字（點字查意思用）、現在打開的是哪個字、正在播原音給跟讀比對
  words: null, openWord: -1, comparing: false,
  // 跟讀模式：每句播完停下來讓使用者說一遍。shadowPausedFor＝已經為哪一句停過，避免同一句停兩次
  shadow: false, shadowPausedFor: -1, shadowTimer: null, shadowWaitUntil: 0, shadowResumeAt: 0,
};

function videoLangName(lang) {
  return VIDEO_LANG_NAMES[lang] || lang || '';
}

function isJapaneseVideo(lang) {
  return String(lang || '').startsWith('ja');
}

// ── 影片清單：本機 + 隱藏卡片同步 ──
function loadVideoList() {
  try {
    const v = JSON.parse(localStorage.getItem(VIDEO_LIST_KEY) || '[]');
    videoList = Array.isArray(v) ? v : [];
  } catch (e) {
    videoList = [];
  }
}

function saveVideoListLocal() {
  // 刪掉的影片留一陣子墓碑，別台裝置才知道要一起刪；放太久就清掉，免得隱藏卡片越長越肥
  const cutoff = Date.now() - VIDEO_TOMBSTONE_DAYS * 86400000;
  videoList = videoList.filter(v => !(v.deleted && (v.updatedAt || 0) < cutoff));
  videoList.forEach(v => {
    if (v.marks) v.marks = v.marks.filter(m => !(m.deleted && (m.at || 0) < cutoff));
  });
  localStorage.setItem(VIDEO_LIST_KEY, JSON.stringify(videoList));
}

function getVideo(id) {
  return videoList.find(v => v.id === id) || null;
}

// 還在的書籤（移除的會留墓碑，別台裝置才知道要一起移除）
function activeMarks(v) {
  return (v?.marks || []).filter(m => !m.deleted);
}

function setVideoMark(v, mark) {
  v.marks = (v.marks || []).filter(m => m.s !== mark.s);
  v.marks.push({ ...mark, at: Date.now() });
}

function mergeVideoMarks(a, b) {
  const out = new Map();
  [...(a || []), ...(b || [])].forEach(m => {
    const old = out.get(m.s);
    if (!old || (m.at || 0) > (old.at || 0)) out.set(m.s, m);
  });
  return [...out.values()];
}

function mergeVideo(lv, cv) {
  const cloudWins = (cv.updatedAt || 0) > (lv.updatedAt || 0);
  const m = { ...(cloudWins ? cv : lv) };
  if (m.deleted) return m;
  const posTime = v => v.posAt ?? v.updatedAt ?? 0;
  const other = cloudWins ? lv : cv;
  if (!other.deleted && posTime(other) > posTime(m)) {
    m.pos = other.pos;
    m.posAt = posTime(other);
  }
  m.marks = mergeVideoMarks(lv.marks, cv.marks);
  return m;
}

function videoSignature(v) {
  const marks = (v.marks || []).map(m => [m.s, m.cardId, m.at || 0, !!m.deleted]).sort((a, b) => a[0] - b[0]);
  return JSON.stringify([v.updatedAt || 0, v.pos || 0, v.posAt || 0, marks]);
}

function touchVideo(v, { push = true } = {}) {
  v.updatedAt = Date.now();
  saveVideoListLocal();
  if (push) pushVideoListToNotion();
}

function pushVideoListToNotion() {
  if (!getNotionProxyUrl()) return;
  clearTimeout(videoPushTimer);
  videoPushTimer = setTimeout(() => {
    saveCardToNotion({
      id: VIDEOS_CARD_ID,
      word: '__videos__',
      meaning: JSON.stringify({ videos: videoList }),
      example: String(Date.now()),
      pronunciation: '', category: '', audioUrl: '', lang: '',
      level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
    }, { silent: true }); // fire-and-forget
  }, 1500);
}

// 逐部影片合併（見 mergeVideo）；合併結果跟雲端不一樣就補推
function mergeVideoListFromCloud(notionCards) {
  const card = notionCards.find(c => c.id === VIDEOS_CARD_ID);
  if (!card) {
    if (videoList.length) pushVideoListToNotion();
    return;
  }
  let cloud;
  try {
    cloud = JSON.parse(card.meaning || '{}').videos;
  } catch (e) {
    console.warn('影片清單解析失敗:', e);
    return;
  }
  if (!Array.isArray(cloud)) return;
  const merged = new Map(videoList.map(v => [v.id, v]));
  let changed = false;
  for (const cv of cloud) {
    if (!cv || !cv.id) continue;
    const lv = merged.get(cv.id);
    const next = lv ? mergeVideo(lv, cv) : cv;
    if (!lv || videoSignature(next) !== videoSignature(lv)) {
      merged.set(cv.id, next);
      changed = true;
    }
  }
  const localNewer = [...merged.values()].some(v => {
    const cv = cloud.find(x => x && x.id === v.id);
    return !cv || videoSignature(v) !== videoSignature(cv);
  });
  if (changed) {
    videoList = [...merged.values()];
    saveVideoListLocal();
  }
  if (localNewer) pushVideoListToNotion();
}

// ── 字幕快取（本機） ──
function subsCacheKey(id, lang) {
  return `${VIDEO_SUBS_CACHE_PREFIX}${id}_${lang}`;
}

function readSubsCache(id, lang) {
  try {
    const raw = localStorage.getItem(subsCacheKey(id, lang));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function writeSubsCache(id, lang, data) {
  const key = subsCacheKey(id, lang);
  const evictOldest = () => {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(VIDEO_SUBS_CACHE_PREFIX) && k !== key);
    if (!keys.length) return false;
    // 依影片清單的 openedAt 找最久沒開的那部
    const opened = k => {
      const vid = k.slice(VIDEO_SUBS_CACHE_PREFIX.length, VIDEO_SUBS_CACHE_PREFIX.length + 11);
      return getVideo(vid)?.openedAt || 0;
    };
    keys.sort((a, b) => opened(a) - opened(b));
    localStorage.removeItem(keys[0]);
    return true;
  };
  while (Object.keys(localStorage).filter(k => k.startsWith(VIDEO_SUBS_CACHE_PREFIX) && k !== key).length >= VIDEO_SUBS_CACHE_MAX) {
    if (!evictOldest()) break;
  }
  const json = JSON.stringify(data);
  for (let tries = 0; tries < 5; tries++) {
    try {
      localStorage.setItem(key, json);
      return;
    } catch (e) {
      // 空間不夠：再丟一部舊的；丟光了還塞不下就算了，反正雲端有一份
      if (!evictOldest()) return;
    }
  }
}

function removeSubsCache(id) {
  Object.keys(localStorage)
    .filter(k => k.startsWith(`${VIDEO_SUBS_CACHE_PREFIX}${id}_`))
    .forEach(k => localStorage.removeItem(k));
}

// ── 網址解析 ──
function parseVideoInput(url) {
  const raw = String(url || '').trim();
  if (!raw) return null;
  return extractYouTubeId(raw)
    || (raw.match(/youtube\.com\/(?:shorts|live)\/([A-Za-z0-9_-]{11})/) || [])[1]
    || (/^[A-Za-z0-9_-]{11}$/.test(raw) ? raw : null);
}

// ── 清單頁 ──
function initVideo() {
  loadVideoList();
  const savedLang = localStorage.getItem('crystal_video_lang');
  if (savedLang && $(`#videoLangSelect option[value="${savedLang}"]`)) $('#videoLangSelect').value = savedLang;

  $('#videoAddForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const url = $('#videoUrlInput').value.trim();
    const id = parseVideoInput(url);
    if (!id) {
      showToast('看不懂這個網址，請貼 YouTube 影片網址');
      return;
    }
    const lang = $('#videoLangSelect').value;
    localStorage.setItem('crystal_video_lang', lang);
    let v = getVideo(id);
    if (!v || v.deleted) {
      if (v) videoList = videoList.filter(x => x.id !== id);
      v = { id, title: '', lang, pos: getAudioStartSeconds(url) || 0, posAt: Date.now(), dur: 0, subs: '', zh: '', marks: [], openedAt: Date.now(), updatedAt: Date.now() };
      videoList.push(v);
    } else if (v.lang !== lang) {
      // 換語言等於換一套字幕，舊的書籤卡片留著不動
      v.lang = lang;
      v.subs = '';
      v.zh = '';
    }
    touchVideo(v);
    $('#videoUrlInput').value = '';
    openVideo(id);
  });

  $('#videoGrid').addEventListener('click', (e) => {
    const removeBtn = e.target.closest('.video-item-remove');
    if (removeBtn) {
      removeVideo(removeBtn.dataset.id);
      return;
    }
    const openBtn = e.target.closest('.video-item-open');
    if (openBtn) openVideo(openBtn.dataset.id);
  });

  initVideoPlayerView();
}

function renderVideoList() {
  const grid = $('#videoGrid');
  if (!grid) return;
  const items = videoList.filter(v => !v.deleted).sort((a, b) => (b.openedAt || 0) - (a.openedAt || 0));
  $('#videoEmpty').style.display = items.length ? 'none' : '';
  grid.innerHTML = items.map(v => {
    const pct = v.dur > 0 ? Math.min(100, Math.round((v.pos || 0) / v.dur * 100)) : 0;
    const subsChip = v.subs === 'file'
      ? '<span class="video-chip file">自己貼的字幕檔</span>'
      : v.subs === 'youtube-asr' ? '<span class="video-chip">YouTube 自動字幕</span>'
      : v.subs === 'youtube' ? '<span class="video-chip">YouTube 字幕</span>' : '';
    const marks = activeMarks(v).length;
    const progress = (v.pos || 0) > 5 ? `看到 ${formatSecondsAsTime(v.pos)}` : '還沒看';
    return `<div class="video-item">
      <button type="button" class="video-item-open" data-id="${escapeHtml(v.id)}">
        <span class="video-thumb">
          <img src="https://i.ytimg.com/vi/${escapeHtml(v.id)}/mqdefault.jpg" alt="" loading="lazy">
          ${v.dur ? `<span class="video-thumb-dur">${formatSecondsAsTime(v.dur)}</span>` : ''}
          ${pct ? `<span class="video-thumb-progress" style="width:${pct}%"></span>` : ''}
        </span>
        <span class="video-item-body">
          <span class="video-item-title">${escapeHtml(v.title || 'YouTube 影片')}</span>
          <span class="video-chips"><span class="video-chip lang">${escapeHtml(videoLangName(v.lang))}</span>${subsChip}</span>
          <span class="video-item-meta">${progress} ・ 書籤 ${marks} 句</span>
        </span>
      </button>
      <button type="button" class="video-item-remove" data-id="${escapeHtml(v.id)}" aria-label="從清單移除">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>`;
  }).join('');
}

function removeVideo(id) {
  const v = getVideo(id);
  if (!v) return;
  if (!confirm(`要把「${v.title || 'YouTube 影片'}」從清單移除嗎？\n（書籤存成的卡片會留在知識庫）`)) return;
  const lang = v.lang;
  v.deleted = true;
  v.marks = [];
  touchVideo(v);
  removeSubsCache(id);
  if (getNotionProxyUrl()) proxyPost({ action: 'deleteSubs', videoId: id, lang }).catch(() => {});
  renderVideoList();
}

// ── 播放頁 ──
function initVideoPlayerView() {
  const view = $('#videoPlayerView');
  view.classList.toggle('no-furi', localStorage.getItem('crystal_video_furi') === '0');
  view.classList.toggle('no-zh', localStorage.getItem('crystal_video_zh') === '0');
  view.classList.toggle('hide-subs', localStorage.getItem('crystal_video_hide') === '1');
  vp.shadow = localStorage.getItem('crystal_video_shadow') === '1';
  syncVpToggleButtons();

  $('#vpShadowBtn').addEventListener('click', () => {
    vp.shadow = !vp.shadow;
    localStorage.setItem('crystal_video_shadow', vp.shadow ? '1' : '0');
    vp.shadowPausedFor = -1;
    cancelVpShadowWait();
    syncVpToggleButtons();
    syncVpShadowBar();
  });
  $('#vpHideBtn').addEventListener('click', () => {
    const on = !view.classList.contains('hide-subs');
    view.classList.toggle('hide-subs', on);
    view.classList.remove('peek');
    localStorage.setItem('crystal_video_hide', on ? '1' : '0');
    syncVpToggleButtons();
  });

  $('#vpMarksBtn').addEventListener('click', () => showVpMarks(!view.classList.contains('show-marks')));
  $('#vpBackBtn').addEventListener('click', () => switchView('video'));
  $('#vpFuriBtn').addEventListener('click', () => {
    const off = !view.classList.contains('no-furi');
    view.classList.toggle('no-furi', off);
    localStorage.setItem('crystal_video_furi', off ? '0' : '1');
    syncVpToggleButtons();
  });
  $('#vpZhBtn').addEventListener('click', () => {
    const off = !view.classList.contains('no-zh');
    view.classList.toggle('no-zh', off);
    localStorage.setItem('crystal_video_zh', off ? '0' : '1');
    syncVpToggleButtons();
  });
  $('#vpSubsBtn').addEventListener('click', () => openSubsModal('換成自己的字幕檔，會取代這部影片目前的字幕。', '換字幕檔'));

  $('#vpPrev').addEventListener('click', () => seekToLine(Math.max(0, vp.cur - 1)));
  $('#vpNext').addEventListener('click', () => seekToLine(Math.min(vp.lines.length - 1, vp.cur + 1)));
  $('#vpSpeed').addEventListener('click', () => {
    vp.speedIdx = (vp.speedIdx + 1) % VIDEO_SPEEDS.length;
    applyVpSpeed();
  });
  $('#vpLoop').addEventListener('click', () => {
    vp.loop = !vp.loop;
    vp.loopIdx = vp.cur >= 0 ? vp.cur : 0;
    $('#vpLoop').setAttribute('aria-pressed', String(vp.loop));
  });
  $('#vpPlay').addEventListener('click', () => {
    if (!vp.player || !vp.playerReady) return;
    if (vp.player.getPlayerState() === 1) vp.player.pauseVideo();
    else vp.player.playVideo();
  });
  $('#vpMark').addEventListener('click', toggleVideoBookmark);

  const lines = $('#vpLines');
  lines.addEventListener('click', (e) => {
    const btn = e.target.closest('.vp-line');
    if (btn) seekToLine(Number(btn.dataset.i));
  });
  // 使用者自己捲字幕清單時，幾秒內不要自動捲回正在播的那句
  ['wheel', 'touchmove'].forEach(ev => lines.addEventListener(ev, () => { vp.lastUserScroll = Date.now(); }, { passive: true }));
  // 拖捲軸、鍵盤捲動也算使用者自己捲（程式自動捲的那段時間不算）
  lines.addEventListener('scroll', () => {
    if (Date.now() > vp.autoScrollUntil) vp.lastUserScroll = Date.now();
  }, { passive: true });
  // 清單捲走時，點「回到正在播」或上方大字幕，把清單捲回正在播的那句
  $('#vpBackToCur').addEventListener('click', () => scrollVpToCurrent(true));
  $('#vpCurText').addEventListener('click', (e) => {
    const word = e.target.closest('.story-word');
    const masked = view.classList.contains('hide-subs') && !view.classList.contains('peek');
    if (word && !masked) {
      openVpWord(Number(word.dataset.k));
      return;
    }
    // 遮字幕時點大字幕＝偷看這一句（中文翻譯一起露出來），換句後自動再遮起來
    if (view.classList.contains('hide-subs')) view.classList.toggle('peek');
    scrollVpToCurrent(true);
  });
  $('#vpCurText').addEventListener('keydown', (e) => {
    const word = e.target.closest('.story-word');
    if (!word || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    openVpWord(Number(word.dataset.k));
  });
  $('#vpWordPanel').addEventListener('click', onVpWordPanelClick);
  $('#vpCurZh').addEventListener('click', () => {
    if (view.classList.contains('hide-subs')) view.classList.toggle('peek');
  });

  $('#vpMarks').addEventListener('click', (e) => {
    const row = e.target.closest('.vp-mark-row');
    if (!row) return;
    showVpMarks(false);
    const i = vp.lines.findIndex(L => L.s === Number(row.dataset.s));
    if (i >= 0) seekToLine(i);
    else if (vp.player && vp.playerReady) vp.player.seekTo(Number(row.dataset.s) / 1000, true);
  });

  // 換字幕檔
  $('#vpSubsCancel').addEventListener('click', closeSubsModal);
  $('#vpSubsModal').addEventListener('click', (e) => { if (e.target === $('#vpSubsModal')) closeSubsModal(); });
  $$('.vp-file-btn').forEach(btn => btn.addEventListener('click', () => {
    vp.fileTarget = btn.dataset.target;
    $('#vpSubsFile').value = '';
    $('#vpSubsFile').click();
  }));
  $('#vpSubsFile').addEventListener('change', async () => {
    const file = $('#vpSubsFile').files[0];
    if (!file || !vp.fileTarget) return;
    $(`#${vp.fileTarget}`).value = await file.text();
  });
  $('#vpSubsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    submitSubsModal();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && isVideoPlayerActive()) saveVpPosition(true);
  });
  window.addEventListener('resize', () => { if (isVideoPlayerActive()) updateVpNavHeight(); });
}

// 窄螢幕放不下書籤清單，用按鈕跟字幕清單切換（寬螢幕兩個都看得到，這個開關沒有作用）
function showVpMarks(on) {
  $('#videoPlayerView').classList.toggle('show-marks', on);
  $('#vpMarksBtn').setAttribute('aria-pressed', String(on));
  if (!on) scrollVpToCurrent(true);
}

function isVideoPlayerActive() {
  return !!$('#videoPlayerView')?.classList.contains('active');
}

function syncVpToggleButtons() {
  const view = $('#videoPlayerView');
  $('#vpFuriBtn').setAttribute('aria-pressed', String(!view.classList.contains('no-furi')));
  $('#vpZhBtn').setAttribute('aria-pressed', String(!view.classList.contains('no-zh')));
  $('#vpHideBtn').setAttribute('aria-pressed', String(view.classList.contains('hide-subs')));
  $('#vpShadowBtn').setAttribute('aria-pressed', String(vp.shadow));
  updateVpShadowHint();
}

// ── 跟讀模式 ──
// 一句的實際結尾：字幕時間有時會跟下一句重疊，重疊時以下一句開始為準，不然永遠等不到這句結束
function vpLineEnd(i) {
  const L = vp.lines[i];
  const next = vp.lines[i + 1];
  return next ? Math.min(L.e, next.s) : L.e;
}

function startVpShadowPause(i) {
  const L = vp.lines[i];
  vp.shadowPausedFor = i;
  try { vp.player.pauseVideo(); } catch (e) { return; }
  // 停的時間：句子長度的 1.2 倍再加一點反應時間（放慢速度時自己說的速度不會跟著變慢，用原長度算）
  const waitMs = Math.max(1500, Math.min(15000, (vpLineEnd(i) - L.s) * 1.2 + 800));
  vp.shadowWaitUntil = Date.now() + waitMs;
  clearTimeout(vp.shadowTimer);
  vp.shadowTimer = setTimeout(() => resumeAfterVpShadow(), waitMs);
  updateVpShadowHint();
}

function resumeAfterVpShadow() {
  vp.shadowTimer = null;
  updateVpShadowHint();
  if (!vp.shadow || !isVideoPlayerActive() || !vp.player || !vp.playerReady) return;
  vp.shadowResumeAt = Date.now();
  // 單句循環也開著：回到這句開頭再聽一次，這一輪結束還要再停
  if (vp.loop) {
    const L = vp.lines[vp.loopIdx];
    vp.shadowPausedFor = -1;
    if (L) vp.player.seekTo(L.s / 1000, true);
  }
  vp.player.playVideo();
}

function cancelVpShadowWait() {
  clearTimeout(vp.shadowTimer);
  vp.shadowTimer = null;
  updateVpShadowHint();
}

function updateVpShadowHint() {
  const el = $('#vpShadowHint');
  if (!el) return;
  let text = '';
  if (vp.shadowTimer) text = `換你說… ${Math.max(1, Math.ceil((vp.shadowWaitUntil - Date.now()) / 1000))}`;
  else if (vp.shadow) text = shadow.blobUrl || shadow.result ? '按播放接下一句' : '每句播完會停下來讓你跟著說';
  if (el.textContent !== text) el.textContent = text;
  el.classList.toggle('waiting', !!vp.shadowTimer);
}

// 跟讀錄音列跟複習頁、故事共用同一塊元件，跟讀模式打開時搬過來
function syncVpShadowBar() {
  if (!vp.shadow || !isVideoPlayerActive()) {
    detachVpShadowBar();
    return;
  }
  const bar = $('#shadowBar');
  if (bar.parentElement?.id === 'vpShadowSlot') return;
  $('#vpShadowSlot').appendChild(bar);
  resetShadowBar();
}

function detachVpShadowBar() {
  const bar = $('#shadowBar');
  if (bar.parentElement?.id !== 'vpShadowSlot') return;
  stopShadowRecording(true);
  shadow.playToken++;
  $('#ratingContainer').before(bar);
}

function vpShadowCard() {
  if (!vp.shadow || !isVideoPlayerActive()) return null;
  const i = vp.cur >= 0 ? vp.cur : 0;
  const L = vp.lines[i];
  const v = getVideo(vp.videoId);
  if (!L || !v) return null;
  return {
    id: `video:${v.id}:${L.s}`, videoLine: i, word: L.t, meaning: (vp.zh && vp.zh[i]) || '', lang: v.lang,
    pronunciation: (vp.readings && vp.readings[i]) || '', category: '', audioUrl: '',
  };
}

// 開始錄音、聽自己的錄音時：影片停住，也不要倒數完自己接下一句
function holdVpForShadow() {
  if (!isVideoPlayerActive()) return;
  cancelVpShadowWait();
  if (!vp.player || !vp.playerReady) return;
  try { vp.player.pauseVideo(); } catch (e) { /* 播放器還沒好 */ }
}

// 播這一句的影片原音，播完停住
async function playVpOriginal(i, alive) {
  const L = vp.lines[i];
  if (!L || !vp.player || !vp.playerReady) return;
  cancelVpShadowWait();
  vp.comparing = true;
  try {
    vp.player.seekTo(L.s / 1000, true);
    vp.player.playVideo();
    const end = vpLineEnd(i);
    const limit = Date.now() + (end - L.s) / VIDEO_SPEEDS[vp.speedIdx] + 8000; // 多留緩衝的時間
    let started = false;
    await sleepWhile(300, alive); // seekTo 之後時間可能還是舊的
    while (alive() && Date.now() < limit) {
      const ms = vp.player.getCurrentTime() * 1000;
      if (ms >= end - 100) break;
      const state = vp.player.getPlayerState();
      if (state === 1) started = true;
      // 播到一半使用者自己按暫停：整個比對就停在這裡，不要接著播錄音
      else if (started && state === 2) { shadow.playToken++; break; }
      await sleepWhile(60, alive);
    }
  } finally {
    vp.shadowPausedFor = i; // 已經聽完這句，按播放就接下一句
    // 換到別句或別部影片時播放是使用者自己按的，不要去停它
    if (alive()) {
      try { vp.player.pauseVideo(); } catch (e) { /* ignore */ }
    }
    vp.comparing = false;
  }
}

// 停在句尾時，播放器回報的時間常常多跑一點點、落到下一句去；這時還是算這一句
function isVpHeldAtLineEnd(ms) {
  if (!vp.shadow || vp.shadowPausedFor !== vp.cur || !vp.lines[vp.cur]) return false;
  if (vp.player.getPlayerState() === 1) return false;
  return Math.abs(ms - vpLineEnd(vp.cur)) < 1200;
}

// 手機的導覽列會折成兩行、高度不固定，播放頁要扣掉實際高度才能剛好塞滿一個畫面
function updateVpNavHeight() {
  const nav = $('#navbar');
  if (nav) $('#videoPlayerView').style.setProperty('--vp-nav-h', `${nav.offsetHeight}px`);
}

function setVpStatus(text) {
  const el = $('#vpStatus');
  if (el) el.textContent = text || '';
}

function openVideo(id) {
  const v = getVideo(id);
  if (!v) return;
  // 舊資料沒有 posAt：先用上次更新的時間，免得一打開就把舊進度變成最新
  if (!v.posAt) v.posAt = v.updatedAt || 0;
  v.openedAt = Date.now();
  touchVideo(v);
  vp.settled = false;
  vp.openedMs = Date.now();
  $('#videoPlayerView').classList.remove('show-marks');
  $('#vpMarksBtn').setAttribute('aria-pressed', 'false');
  vp.videoId = id;
  vp.lines = [];
  vp.zh = null;
  vp.ruby = null;
  vp.readings = null;
  vp.words = null;
  vp.openWord = -1;
  vp.cur = -1;
  vp.loop = false;
  vp.loopIdx = -1;
  vp.shadowPausedFor = -1;
  cancelVpShadowWait();
  vp.loadGen++;
  $('#vpLoop').setAttribute('aria-pressed', 'false');
  switchView('videoPlayer');
  $('#vpTitle').textContent = v.title || 'YouTube 影片';
  $('#vpFuriBtn').style.display = isJapaneseVideo(v.lang) ? '' : 'none';
  $('#vpSrcLabel').textContent = `${videoLangName(v.lang)}字幕`;
  setVpStatus('');
  renderVpLines();
  renderVpCurrent();
  renderVpMarks();
  renderVpChips();
  setupVideoPlayer(id, v.pos || 0);
  loadVideoSubs(id, vp.loadGen);
}

// 播放頁一打開就跑，離開就停（switchView 裡處理）
function onEnterVideoPlayer() {
  updateVpNavHeight();
  syncVpShadowBar();
  clearInterval(vp.timer);
  vp.timer = setInterval(vpTick, 150);
}

function onLeaveVideoPlayer() {
  clearInterval(vp.timer);
  vp.timer = null;
  cancelVpShadowWait();
  if (vp.player && vp.playerReady) {
    saveVpPosition(true);
    try { vp.player.pauseVideo(); } catch (e) { /* 播放器還沒好 */ }
  }
}

function whenYouTubeReady() {
  return new Promise((resolve, reject) => {
    const ok = () => window.YT && window.YT.loaded && typeof window.YT.Player === 'function';
    if (ok()) return resolve();
    loadYouTubeAPI();
    const started = Date.now();
    const t = setInterval(() => {
      if (ok()) {
        clearInterval(t);
        resolve();
      } else if (Date.now() - started > 15000) {
        clearInterval(t);
        reject(new Error('YouTube 播放器載入失敗，請確認網路後重新打開'));
      }
    }, 200);
  });
}

async function setupVideoPlayer(id, startSec) {
  try {
    await whenYouTubeReady();
  } catch (e) {
    setVpStatus(e.message);
    return;
  }
  if (vp.videoId !== id) return;
  const start = Math.floor(startSec || 0);
  if (vp.player && vp.playerReady) {
    vp.player.cueVideoById({ videoId: id, startSeconds: start });
    applyVpSpeed();
    return;
  }
  if (vp.player) {
    // 上一個還沒好就換影片：砍掉重建，比等它 ready 再換簡單
    try { vp.player.destroy(); } catch (e) { /* ignore */ }
    $('.vp-video').innerHTML = '<div id="vpPlayer"></div>';
  }
  vp.playerReady = false;
  vp.player = new YT.Player('vpPlayer', {
    videoId: id,
    playerVars: { playsinline: 1, rel: 0, start, cc_load_policy: 0, iv_load_policy: 3 },
    events: {
      onReady: () => {
        vp.playerReady = true;
        if (vp.videoId === id) vp.settled = true;
        // 建立期間又換了影片
        if (vp.videoId !== id) vp.player.cueVideoById({ videoId: vp.videoId, startSeconds: Math.floor(getVideo(vp.videoId)?.pos || 0) });
        applyVpSpeed();
        captureVideoMeta();
      },
      onStateChange: (e) => {
        if (isVpPlayerOnVideo()) vp.settled = true;
        // 跟讀等待中使用者自己按了播放（或拖了進度）：不等了，直接接著播
        if (e.data === 1 && vp.shadowTimer) cancelVpShadowWait();
        // 錄到一半按了播放：影片聲音會錄進去，這次錄音不要了
        if (e.data === 1 && !vp.comparing && (shadow.recorder || shadow.listening) && isVideoPlayerActive()) resetShadowBar();
        $('#vpPlay').classList.toggle('playing', e.data === 1 || e.data === 3);
        $('#vpPlay').setAttribute('aria-label', e.data === 1 ? '暫停' : '播放');
        if (e.data === 2 || e.data === 0) saveVpPosition(true);
        captureVideoMeta();
      },
    },
  });
}

function isVpPlayerOnVideo() {
  try {
    return vp.player.getVideoData()?.video_id === vp.videoId;
  } catch (e) {
    return false;
  }
}

function applyVpSpeed() {
  const rate = VIDEO_SPEEDS[vp.speedIdx];
  $('#vpSpeed').textContent = `${rate === 1 ? '1.0' : rate}x`;
  if (vp.player && vp.playerReady) {
    try { vp.player.setPlaybackRate(rate); } catch (e) { /* ignore */ }
  }
}

// 標題、長度要等播放器載到影片資料才拿得到
function captureVideoMeta() {
  const v = getVideo(vp.videoId);
  if (!v || !vp.player || !vp.playerReady || !vp.settled) return;
  let changed = false;
  try {
    const data = vp.player.getVideoData?.();
    if (data && data.video_id === v.id && data.title && data.title !== v.title) {
      v.title = data.title;
      $('#vpTitle').textContent = v.title;
      changed = true;
    }
    const dur = Math.floor(vp.player.getDuration?.() || 0);
    if (dur && dur !== v.dur) {
      v.dur = dur;
      changed = true;
    }
  } catch (e) { /* ignore */ }
  if (changed) touchVideo(v);
}

function saveVpPosition(push) {
  vp.posSavedAt = Date.now();
  const v = getVideo(vp.videoId);
  if (!v || !vp.player || !vp.playerReady || !vp.settled || typeof vp.player.getCurrentTime !== 'function') return;
  const pos = Math.floor(vp.player.getCurrentTime() || 0);
  if (pos === (v.pos || 0)) return;
  v.pos = pos;
  v.posAt = Date.now();
  touchVideo(v, { push });
}

function findLineIndex(ms) {
  const L = vp.lines;
  let lo = 0, hi = L.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (L[mid].s <= ms) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

function vpTick() {
  if (!vp.player || !vp.playerReady || !vp.lines.length || typeof vp.player.getCurrentTime !== 'function') return;
  if (!vp.settled) {
    // 狀態事件沒來的保險：過 3 秒而且播放器確實是這部影片就放行
    if (Date.now() - vp.openedMs < 3000 || !isVpPlayerOnVideo()) return;
    vp.settled = true;
  }
  const ms = vp.player.getCurrentTime() * 1000;
  if (vp.shadow) updateVpShadowHint();
  if (vp.comparing) return; // 正在播原音給跟讀比對，由 playVpOriginal 控制
  // 剛恢復播放的一小段時間不檢查：seekTo 之後 getCurrentTime 可能還是舊的時間
  if (vp.shadow && vp.player.getPlayerState() === 1 && Date.now() - vp.shadowResumeAt > 600) {
    const i = vp.loop ? vp.loopIdx : findLineIndex(ms);
    if (i >= 0 && vp.lines[i] && i !== vp.shadowPausedFor) {
      const end = vpLineEnd(i);
      // 使用者自己拖到兩句中間的空白時不要突然停（只在剛播到句尾的 1.5 秒內停）
      if (ms >= end - 120 && ms < end + 1500) {
        startVpShadowPause(i);
        return;
      }
    }
  }
  if (vp.loop && vp.player.getPlayerState() === 1) {
    const L = vp.lines[vp.loopIdx];
    if (L && (ms >= L.e - 80 || ms < L.s - 1500)) {
      vp.player.seekTo(L.s / 1000, true);
      return;
    }
  }
  const idx = findLineIndex(ms);
  if (idx !== vp.cur && !isVpHeldAtLineEnd(ms)) setVpCurrent(idx, true);
  // 同一句講很久時不會換句，原本就不會自己捲回來：播放中停手 4 秒後主動捲回
  const visible = isVpCurrentVisible();
  if (!visible && vp.player.getPlayerState() === 1 && Date.now() - vp.lastUserScroll > 4000) scrollVpToCurrent(false);
  $('#vpBackToCur').hidden = visible;
  if (Date.now() - vp.posSavedAt > 5000) saveVpPosition(false);
}

// 正在播的那句是否在字幕清單看得到的範圍內（沒有正在播的句子時當作看得到）
function isVpCurrentVisible() {
  const box = $('#vpLines');
  const el = box.querySelector('.vp-line.active');
  if (!el || !box.clientHeight) return true;
  const top = el.offsetTop - box.scrollTop;
  return top + el.offsetHeight > 0 && top < box.clientHeight;
}

// 把字幕清單捲到正在播的那句：上一句完整露在最上面，下面接著下一句；force 代表使用者主動要求，清掉「剛捲過」的等待
function scrollVpToCurrent(force) {
  const box = $('#vpLines');
  const el = box.querySelector('.vp-line.active');
  if (!el) return;
  if (force) vp.lastUserScroll = 0;
  vp.autoScrollUntil = Date.now() + 1000;
  const prev = el.previousElementSibling;
  // 上一句加這一句放得下就從上一句開頭排，放不下（句子太長）就讓這一句頂到最上面
  const fitsPrev = prev && (el.offsetTop + el.offsetHeight - prev.offsetTop) <= box.clientHeight;
  const top = (fitsPrev ? prev.offsetTop : el.offsetTop) - 4;
  box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  $('#vpBackToCur').hidden = true;
}

function seekToLine(i) {
  const L = vp.lines[i];
  if (!L) return;
  if (vp.loop) vp.loopIdx = i;
  vp.shadowPausedFor = -1;
  cancelVpShadowWait();
  setVpCurrent(i, true);
  if (vp.player && vp.playerReady) {
    vp.player.seekTo(L.s / 1000, true);
    vp.player.playVideo();
  }
}

function setVpCurrent(idx, scroll) {
  const box = $('#vpLines');
  box.querySelector('.vp-line.active')?.classList.remove('active');
  const changed = idx !== vp.cur;
  if (changed) {
    $('#videoPlayerView').classList.remove('peek');
    vp.openWord = -1;
  }
  vp.cur = idx;
  if (changed && vp.shadow && isVideoPlayerActive()) resetShadowBar(); // 上一句的錄音清掉
  const el = idx >= 0 ? box.querySelector(`.vp-line[data-i="${idx}"]`) : null;
  if (el) {
    el.classList.add('active');
    if (scroll && Date.now() - vp.lastUserScroll > 4000) scrollVpToCurrent(false);
  }
  renderVpCurrent();
}

function vpLineHtml(i) {
  return (vp.ruby && vp.ruby[i]) || escapeHtml(vp.lines[i]?.t || '');
}

function vpMarkedStarts() {
  return new Set(activeMarks(getVideo(vp.videoId)).map(m => m.s));
}

function renderVpLines() {
  const box = $('#vpLines');
  const v = getVideo(vp.videoId);
  if (!vp.lines.length || !v) {
    box.innerHTML = '';
    return;
  }
  const marked = vpMarkedStarts();
  const lang = escapeHtml(String(v.lang || '').split('-')[0]);
  box.innerHTML = vp.lines.map((L, i) => `<button type="button" class="vp-line${i === vp.cur ? ' active' : ''}" data-i="${i}">
      <span class="vp-line-time">${formatSecondsAsTime(L.s / 1000)}</span>
      <span class="vp-line-main">
        <span class="vp-line-text" lang="${lang}">${vpLineHtml(i)}${marked.has(L.s) ? '<svg class="vp-mark-dot" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="已加書籤"><path d="M6 3h12v18l-6-4-6 4z"/></svg>' : ''}</span>
        ${vp.zh && vp.zh[i] ? `<span class="vp-line-zh">${escapeHtml(vp.zh[i])}</span>` : ''}
      </span>
    </button>`).join('');
}

function renderVpCurrent() {
  const v = getVideo(vp.videoId);
  const i = vp.cur >= 0 ? vp.cur : 0;
  const L = vp.lines[i];
  const textEl = $('#vpCurText');
  textEl.lang = String(v?.lang || '').split('-')[0];
  textEl.innerHTML = L ? vpWordsHtml(i) : '';
  // 長句縮小字級，換句時捲回開頭
  textEl.classList.toggle('is-long', !!L && String(L.t || '').length > 90);
  textEl.scrollTop = 0;
  const zhEl = $('#vpCurZh');
  zhEl.textContent = (L && vp.zh && vp.zh[i]) || '';
  zhEl.scrollTop = 0;
  renderVpWordPanel();
  $('#vpMark').setAttribute('aria-pressed', String(!!(L && vpMarkedStarts().has(L.s))));
}

function renderVpMarks() {
  const v = getVideo(vp.videoId);
  const marks = activeMarks(v).sort((a, b) => a.s - b.s);
  $('#vpMarksBtn').textContent = `書籤 ${marks.length}`;
  if (!marks.length) {
    $('#vpMarks').innerHTML = '<p class="vp-marks-empty">還沒有書籤，按播放鍵旁邊的書籤鍵加入。</p>';
    return;
  }
  $('#vpMarks').innerHTML = marks.map(m => {
    const line = vp.lines.find(L => L.s === m.s);
    const card = cards.find(c => c.id === m.cardId);
    const text = line ? line.t : (card?.word || '');
    return `<button type="button" class="vp-mark-row" data-s="${m.s}">
      <span class="vp-mark-time">${formatSecondsAsTime(m.s / 1000)}</span>
      <span class="vp-mark-text">${escapeHtml(text)}</span>
      <span class="vp-mark-saved">${card ? '已存成卡片' : '卡片已刪除'}</span>
    </button>`;
  }).join('');
}

function renderVpChips() {
  const v = getVideo(vp.videoId);
  if (!v) return;
  const name = videoLangName(v.lang);
  const subsLabel = { youtube: 'YouTube', 'youtube-asr': 'YouTube 自動字幕', file: '自己貼的' }[v.subs];
  const zhLabel = { youtube: 'YouTube 字幕', google: 'Google 翻譯', file: '自己貼的' }[v.zh];
  const chips = [];
  if (subsLabel) chips.push(`${name}字幕：${subsLabel}`);
  if (vp.lines.length && !String(v.lang).startsWith('zh')) chips.push(`中文：${zhLabel || '無'}`);
  if (isJapaneseVideo(v.lang) && vp.lines.length) chips.push('注音：自動產生，可能有錯');
  if (vp.linesEstimated) chips.push('長句已拆開，時間是估算的');
  $('#vpChips').innerHTML = chips.map(c => `<span class="video-chip">${escapeHtml(c)}</span>`).join('');
}

// ── 字幕：讀取順序 本機快取 → 雲端 Drive → 請使用者貼 ──
// 不叫後端去 YouTube 抓：後端跑在 Google 機房，會被 YouTube 當成機器人擋掉（2026-12-19 實測），每次都只是白等
async function loadVideoSubs(id, gen) {
  const v = getVideo(id);
  if (!v) return;
  const lang = v.lang;
  let data = readSubsCache(id, lang);
  if (!data && getNotionProxyUrl()) {
    setVpStatus('讀取字幕中…');
    let failed = false;
    try {
      const r = await proxyPost({ action: 'getSubs', videoId: id, lang });
      throwIfUnauthorized(r);
      if (!r.success) throw new Error(r.error || '讀取失敗');
      if (r.found) data = JSON.parse(r.data);
    } catch (e) {
      console.warn('讀取雲端字幕失敗:', e);
      failed = true;
    }
    if (gen !== vp.loadGen) return;
    if (failed) {
      // 雲端可能有字幕只是讀不到，這時候請使用者重貼會蓋掉原本那份
      setVpStatus('讀不到雲端的字幕，請確認連線後重新打開這部影片');
      return;
    }
    if (data) writeSubsCache(id, lang, data);
  }
  if (data && Array.isArray(data.src) && data.src.length) {
    const view = splitSubs(data, lang);
    applySubs(id, view);
    await ensureZh(id, gen, view, lang);
    return;
  }
  setVpStatus('還沒有字幕。按右上「換字幕檔」加入。');
  openSubsModal('貼上這部影片的字幕檔就能開始，之後打開會自動載入。', '加入字幕');
}

function applySubs(id, data) {
  if (vp.videoId !== id) return;
  vp.lines = data.src;
  vp.linesEstimated = !!data.est;
  vp.zh = data.zh || null;
  vp.ruby = null;
  vp.readings = null;
  vp.words = null;
  vp.openWord = -1;
  const ms = vp.player && vp.playerReady && vp.settled ? vp.player.getCurrentTime() * 1000 : (getVideo(id)?.pos || 0) * 1000;
  vp.cur = findLineIndex(ms);
  vp.lastUserScroll = 0;
  renderVpLines();
  setVpCurrent(vp.cur, true);
  renderVpMarks();
  renderVpChips();
  if (isJapaneseVideo(getVideo(id)?.lang)) buildFurigana(id);
}

let subsSaveQueue = Promise.resolve();
function storeSubs(id, lang, data) {
  writeSubsCache(id, lang, data);
  if (!getNotionProxyUrl()) return;
  // 排隊一份一份存：原文和翻譯前後腳送出去，同時存的話舊的可能反而最後寫入
  const body = JSON.stringify(data);
  subsSaveQueue = subsSaveQueue
    .then(() => proxyPost({ action: 'saveSubs', videoId: id, lang, data: body }))
    .then(r => { if (!r || !r.success) console.warn('字幕存雲端失敗:', r && r.error); })
    .catch(e => console.warn('字幕存雲端失敗:', e));
}

// 沒有中文字幕就用 Google 翻譯逐句翻，翻好存回去，下次不用再翻；上次沒翻到的句子只補那幾句
async function ensureZh(id, gen, data, lang) {
  if (String(lang).startsWith('zh')) return;
  if (data.zh && data.zhKind !== 'google') return;
  const todo = data.src.map((L, i) => i).filter(i => !data.zh?.[i] && /\p{L}/u.test(data.src[i].t));
  if (!todo.length) return;
  const rev = vp.subsRev;
  const got = await translateLines(todo.map(i => data.src[i].t), lang, (done, total) => {
    if (gen === vp.loadGen) setVpStatus(`翻譯中文中… ${done}/${total}`);
  });
  // 翻譯途中換了字幕檔：這份是舊字幕的翻譯，不能存回去
  if (rev !== vp.subsRev) return;
  const missing = got.filter(t => !t).length;
  if (gen === vp.loadGen) setVpStatus(missing ? `有 ${missing} 句中文沒翻到，下次打開會再試` : '');
  if (missing === todo.length) return;
  const zh = data.src.map((L, i) => data.zh?.[i] || '');
  todo.forEach((i, k) => { zh[i] = got[k]; });
  data.zh = zh;
  data.zhKind = 'google';
  const v = getVideo(id);
  if (!v || v.deleted) return;
  if (v.lang === lang && v.zh !== 'google') {
    v.zh = 'google';
    touchVideo(v);
  }
  storeSubs(id, lang, data);
  if (gen === vp.loadGen && vp.videoId === id) {
    vp.zh = zh;
    renderVpLines();
    setVpCurrent(vp.cur, false);
    renderVpChips();
  }
}

async function gtxTranslate(text, sl) {
  try {
    const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=zh-TW&dt=t&q=${encodeURIComponent(text)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return (data[0] || []).map(seg => seg[0] || '').join('');
  } catch (e) {
    return null;
  }
}

// 沒翻到的句子回傳空字串。一批用換行接起來送，Google 會照行回來；行數對不上才把那批拆開一句一句送
async function translateLines(texts, lang, onProgress) {
  const sl = String(lang || 'auto').split('-')[0];
  const out = new Array(texts.length).fill('');
  const batches = [];
  let cur = [], len = 0;
  texts.forEach((t, i) => {
    const add = t.length + 1;
    if (cur.length && (len + add > 600 || cur.length >= 25)) {
      batches.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(i);
    len += add;
  });
  if (cur.length) batches.push(cur);
  let done = 0;
  for (const b of batches) {
    const res = await gtxTranslate(b.map(i => texts[i].replace(/\n/g, ' ')).join('\n'), sl);
    const parts = res == null ? null : res.split('\n');
    if (parts && parts.length === b.length) {
      b.forEach((i, k) => { out[i] = parts[k].trim(); });
    } else {
      for (const i of b) {
        const one = await gtxTranslate(texts[i], sl);
        if (one != null) out[i] = one.trim();
      }
    }
    done += b.length;
    onProgress?.(done, texts.length);
  }
  return out;
}

// 中文字幕的時間跟原文不一定切在同一個地方：每句原文挑重疊最多的那句中文
function alignZhLines(src, zhLines) {
  return src.map(L => {
    let best = '', bestOverlap = 0;
    for (const Z of zhLines) {
      if (Z.s >= L.e) break;
      const overlap = Math.min(L.e, Z.e) - Math.max(L.s, Z.s);
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        best = Z.t;
      }
    }
    return best;
  });
}

// ── 長字幕拆句 ──
// 字幕檔常把好幾句塞在同一段，跟讀、單句循環、存卡都太長，所以照句號拆開，時間按字數分配（估算）。
// 存的還是原本那份，讀出來才拆；只有 Google 翻譯是照拆好的句子翻，那份會連同拆好的句子一起存（split＝不用再拆）
const SPLIT_MIN_CHUNK_MS = 4000;
const SPLIT_MIN_PIECE_MS = 1200;
const SENTENCE_ABBR_RE = /(?:^|[\s("'])(?:Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|vs|etc|No|[A-Za-z](?:\.[A-Za-z])*)\.$/;

function splitSentences(text, lang) {
  const t = String(text || '').trim();
  const out = [];
  if (/^(ja|zh)/.test(String(lang || ''))) {
    // 引號裡的句號不拆：「行こう。」と言った 要留在同一句。括號沒有成對時就不管括號
    const open = (t.match(/[「『（(]/g) || []).length;
    const useDepth = open === (t.match(/[」』）)]/g) || []).length;
    let depth = 0, from = 0;
    for (let i = 0; i < t.length; i++) {
      if (useDepth && /[「『（(]/.test(t[i])) depth++;
      else if (useDepth && /[」』）)]/.test(t[i])) depth--;
      if (depth <= 0 && /[。！？!?]/.test(t[i]) && !/[。！？!?」』）)]/.test(t[i + 1] || '')) {
        out.push(t.slice(from, i + 1));
        from = i + 1;
      }
    }
    out.push(t.slice(from));
  } else {
    let from = 0;
    for (const m of t.matchAll(/[.!?…]+["'”’)\]]*\s+/g)) {
      const end = m.index + m[0].length;
      const before = t.slice(from, end).trim();
      if (/\p{Ll}/u.test(t[end] || '') || (SENTENCE_ABBR_RE.test(before) && !/\bI\.$/.test(before))) continue;
      out.push(before);
      from = end;
    }
    out.push(t.slice(from));
  }
  return out.map(x => x.trim()).filter(Boolean);
}

// 唸出來大概多長：漢字一個字通常兩拍，標點幾乎不佔時間
function speechWeight(text) {
  let w = 0;
  for (const ch of String(text || '')) {
    if (/[\s\p{P}]/u.test(ch)) w += 0.3;
    else w += VIDEO_KANJI_RE.test(ch) ? 2 : 1;
  }
  return w || 1;
}

// 原文和中文的句數不一定一樣：依長度比例配對，允許幾句併成一組。配不起來就回 null（整段不拆，中文才不會對錯）
function alignSentences(src, zh) {
  const share = list => {
    const w = list.map(speechWeight), sum = w.reduce((a, b) => a + b, 0);
    return w.map(x => x / sum);
  };
  const a = share(src), b = share(zh);
  const STEPS = [[1, 1, 0], [2, 1, 0.08], [1, 2, 0.08], [3, 1, 0.16], [1, 3, 0.16], [2, 2, 0.4]];
  const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(null));
  best[0][0] = { cost: 0 };
  const sum = (list, from, n) => list.slice(from, from + n).reduce((x, y) => x + y, 0);
  for (let i = 0; i <= a.length; i++) {
    for (let j = 0; j <= b.length; j++) {
      if (!best[i][j]) continue;
      for (const [di, dj, penalty] of STEPS) {
        if (i + di > a.length || j + dj > b.length) continue;
        const cost = best[i][j].cost + penalty + Math.abs(sum(a, i, di) - sum(b, j, dj));
        const cell = best[i + di][j + dj];
        if (!cell || cost < cell.cost) best[i + di][j + dj] = { cost, i, j };
      }
    }
  }
  if (!best[a.length][b.length]) return null;
  const groups = [];
  for (let i = a.length, j = b.length; i > 0;) {
    const p = best[i][j];
    groups.unshift({ src: src.slice(p.i, i), zh: zh.slice(p.j, j) });
    i = p.i;
    j = p.j;
  }
  return groups;
}

function splitSubs(data, lang) {
  if (data.split) return data;
  const joiner = /^(ja|zh)/.test(String(lang || '')) ? '' : ' ';
  const src = [], zh = data.zh ? [] : null;
  let est = false;
  data.src.forEach((L, i) => {
    const z = data.zh?.[i] || '';
    const keep = () => { src.push(L); zh?.push(z); };
    if (L.e - L.s < SPLIT_MIN_CHUNK_MS) return keep();
    const parts = splitSentences(L.t, lang);
    if (parts.length < 2) return keep();
    const groups = z ? alignSentences(parts, splitSentences(z, 'zh')) : parts.map(p => ({ src: [p], zh: [] }));
    if (!groups) return keep();
    // 太短的併到隔壁：估算的時間會有誤差，一秒不到的句子很容易整句錯過
    const pieces = groups.map(g => ({ t: g.src.join(joiner), z: g.zh.join('') }));
    const total = pieces.reduce((a, p) => a + speechWeight(p.t), 0);
    const ms = p => speechWeight(p.t) / total * (L.e - L.s);
    for (let k = 0; k < pieces.length && pieces.length > 1;) {
      if (ms(pieces[k]) >= SPLIT_MIN_PIECE_MS) { k++; continue; }
      const at = k < pieces.length - 1 ? k : k - 1;
      const [p, q] = pieces.splice(at, 2);
      pieces.splice(at, 0, { t: p.t + joiner + q.t, z: p.z + q.z });
      k = at;
    }
    if (pieces.length < 2) return keep();
    est = true;
    const sum = pieces.reduce((a, p) => a + speechWeight(p.t), 0);
    let acc = 0, s = L.s;
    pieces.forEach((p, k) => {
      acc += speechWeight(p.t);
      const e = k === pieces.length - 1 ? L.e : Math.round(L.s + acc / sum * (L.e - L.s));
      src.push({ s, e, t: p.t });
      zh?.push(p.z);
      s = e;
    });
  });
  return { ...data, src, zh, split: true, est };
}

// ── 字幕檔（SRT／VTT）──
function subtitleTimeToMs(str) {
  const [hms, frac = '0'] = str.replace(',', '.').split('.');
  const parts = hms.split(':').map(Number);
  const sec = parts.reduce((acc, n) => acc * 60 + n, 0);
  return sec * 1000 + Math.round(Number(`0.${frac}`) * 1000);
}

function parseSubtitleText(text, lang) {
  const joiner = /^(ja|zh)/.test(String(lang || '')) ? '' : ' ';
  const TIME = /((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})/;
  const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  const out = [];
  let cur = null;
  for (const raw of String(text || '').replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    const m = line.match(TIME);
    if (m) {
      if (cur && cur.t) out.push(cur);
      cur = { s: subtitleTimeToMs(m[1]), e: subtitleTimeToMs(m[2]), t: '' };
      continue;
    }
    if (!line) {
      if (cur && cur.t) out.push(cur);
      cur = null;
      continue;
    }
    if (!cur) continue; // 編號、WEBVTT 開頭、NOTE
    const clean = decode(line.replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '')).trim();
    if (clean) cur.t = cur.t ? cur.t + joiner + clean : clean;
  }
  if (cur && cur.t) out.push(cur);
  return out.sort((a, b) => a.s - b.s);
}

function openSubsModal(message, title) {
  $('#vpSubsTitle').textContent = title;
  $('#vpSubsDesc').textContent = message;
  $('#vpSubsModal').hidden = false;
}

function closeSubsModal() {
  $('#vpSubsModal').hidden = true;
}

function submitSubsModal() {
  const v = getVideo(vp.videoId);
  if (!v) return;
  const src = parseSubtitleText($('#vpSrcText').value, v.lang);
  if (!src.length) {
    showToast('看不出字幕的時間，請確認是 SRT 或 VTT 格式');
    return;
  }
  const zhRaw = $('#vpZhText').value.trim();
  const zhLines = zhRaw ? parseSubtitleText(zhRaw, 'zh') : [];
  if (zhRaw && !zhLines.length) {
    showToast('中文字幕看不出時間，請確認是 SRT 或 VTT 格式');
    return;
  }
  const data = {
    v: 1,
    src,
    srcKind: 'file',
    zh: zhLines.length ? alignZhLines(src, zhLines) : null,
    zhKind: zhLines.length ? 'file' : '',
  };
  v.subs = 'file';
  v.zh = data.zhKind;
  touchVideo(v);
  closeSubsModal();
  $('#vpSrcText').value = '';
  $('#vpZhText').value = '';
  setVpStatus('');
  vp.subsRev++;
  vp.loadGen++; // 還在讀的舊字幕、還在翻的舊翻譯都作廢
  const view = splitSubs(data, v.lang);
  applySubs(v.id, view);
  storeSubs(v.id, v.lang, data);
  ensureZh(v.id, vp.loadGen, view, v.lang);
}

// ── 假名注音（kuromoji）──
function loadKuromoji() {
  if (kuromojiPromise) return kuromojiPromise;
  kuromojiPromise = new Promise((resolve, reject) => {
    const build = () => window.kuromoji.builder({ dicPath: 'vendor/kuromoji/dict/' })
      .build((err, tokenizer) => (err ? reject(err) : resolve(tokenizer)));
    if (window.kuromoji) return build();
    const s = document.createElement('script');
    s.src = 'vendor/kuromoji/kuromoji-0.1.2.js';
    s.onload = build;
    s.onerror = () => reject(new Error('斷詞程式載入失敗'));
    document.head.appendChild(s);
  });
  kuromojiPromise.catch(() => { kuromojiPromise = null; }); // 失敗了下次開影片再試
  return kuromojiPromise;
}

function kataToHira(s) {
  return String(s || '').replace(/[\u30A1-\u30F6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

// 一個詞拆成漢字段、假名段：假名段當成固定字，漢字段去對讀音，
// 「入れ／いれ」才會只在「入」上面標「い」，而不是整個詞頂著「いれ」
function rubyForToken(surface, reading) {
  if (!VIDEO_KANJI_RE.test(surface) || !reading || reading === '*') return escapeHtml(surface);
  const hira = kataToHira(reading);
  const parts = surface.match(VIDEO_KANJI_SPLIT_RE) || [surface];
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = '^' + parts.map(p => (VIDEO_KANJI_RE.test(p) ? '(.+?)' : `(${escRe(kataToHira(p))})`)).join('') + '$';
  const m = hira.match(new RegExp(pattern));
  if (!m) return `<ruby>${escapeHtml(surface)}<rt>${escapeHtml(hira)}</rt></ruby>`;
  return parts.map((p, k) => (VIDEO_KANJI_RE.test(p)
    ? `<ruby>${escapeHtml(p)}<rt>${escapeHtml(m[k + 1])}</rt></ruby>`
    : escapeHtml(p))).join('');
}

async function buildFurigana(id) {
  setVpStatus(kuromojiPromise ? '產生注音中…' : '載入注音字典中…（第一次約 17MB，會比較久）');
  let tokenizer;
  try {
    tokenizer = await loadKuromoji();
  } catch (e) {
    if (vp.videoId === id) setVpStatus(`注音載入失敗：${e.message || e}`);
    return;
  }
  if (vp.videoId !== id) return;
  const ruby = [], readings = [], words = [];
  for (const L of vp.lines) {
    // 整行只是括號裡的音效說明，例如 (笑)、（拍手）：字典會把單獨的「笑」念成「えみ」，乾脆不標
    if (/^[（(\[［][^)）\]］]*[)）\]］]$/.test(L.t.trim())) {
      ruby.push(escapeHtml(L.t));
      readings.push('');
      words.push([{ html: escapeHtml(L.t) }]);
      continue;
    }
    const tokens = tokenizer.tokenize(L.t);
    ruby.push(tokens.map(t => rubyForToken(t.surface_form, t.reading)).join(''));
    words.push(japaneseWords(tokens));
    // 卡片的發音欄：有漢字的詞換成平假名讀音，片假名外來語照原樣留著（レポート 不變成 れぽーと）
    readings.push(tokens.map(t => (VIDEO_KANJI_RE.test(t.surface_form) && t.reading && t.reading !== '*'
      ? kataToHira(t.reading) : t.surface_form)).join(''));
  }
  vp.ruby = ruby;
  vp.readings = readings;
  vp.words = words;
  renderVpLines();
  setVpCurrent(vp.cur, false);
  if ($('#vpStatus').textContent.startsWith('載入注音') || $('#vpStatus').textContent.startsWith('產生注音')) setVpStatus('');
}

// ── 點字查意思、加卡 ──
const VP_SKIP_BASES = new Set(['する', 'いる', 'ある', 'なる', 'です', 'ます', 'れる', 'られる', 'せる']);
const vpWordMeanings = new Map(); // `${lang}|${字}` → 中文；同一個字不用重查

// 斷詞結果 → [{ html, n 字數, w 字典形, s 句子裡的樣子 }]。助詞、助動詞、標點不能點，就只有 html
function japaneseWords(tokens) {
  const out = [];
  tokens.forEach(t => {
    const html = rubyForToken(t.surface_form, t.reading);
    const prev = out[out.length - 1];
    // 「大阪＋城」「2＋代＋目」這種接在名詞後面的字併回去；「さん」這類稱呼不併
    if (t.pos === '名詞' && t.pos_detail_1 === '接尾' && t.pos_detail_2 !== '人名' && prev && prev.noun) {
      prev.html += html;
      prev.s += t.surface_form;
      prev.n = prev.s.length;
      prev.w = prev.s;
      return;
    }
    const noun = t.pos === '名詞' && !['非自立', '接尾', '代名詞', '特殊'].includes(t.pos_detail_1) && t.pos_detail_2 !== '人名'; // 特殊＝「〜そうです」的そう；人名翻譯出來沒有意義
    const content = noun
      || (['動詞', '形容詞'].includes(t.pos) && t.pos_detail_1 === '自立')
      || ['副詞', '連体詞', '感動詞', '接続詞'].includes(t.pos);
    const base = t.basic_form && t.basic_form !== '*' ? t.basic_form : t.surface_form;
    const usable = content && !VP_SKIP_BASES.has(base) && !/^[\u3040-\u309F]$/.test(base) && /\p{L}|\p{N}/u.test(base);
    const n = t.surface_form.length;
    out.push(usable ? { html, n, w: noun ? t.surface_form : base, s: t.surface_form, noun } : { html, n });
  });
  // 只有數字的不用查（「2代目」已經併起來，不受影響）
  return out.map(x => (x.w && /^\p{N}+$/u.test(x.w) ? { html: x.html, n: x.n } : x));
}

function segmentWords(text, lang) {
  const code = String(lang || 'en').split('-')[0];
  const parts = window.Intl?.Segmenter
    ? [...new Intl.Segmenter(code, { granularity: 'word' }).segment(text)].map(x => ({ t: x.segment, word: x.isWordLike }))
    : text.split(/([\p{L}\p{M}\p{N}'’-]+)/u).map(t => ({ t, word: /\p{L}/u.test(t) }));
  return parts.map(p => {
    const html = escapeHtml(p.t);
    const n = p.t.length;
    if (!p.word || !/\p{L}/u.test(p.t)) return { html, n };
    // 德文名詞要大寫，其他語言一律小寫（句首大寫不是這個字本來的樣子）；英文的 I 除外
    const keep = code === 'de' || /^I(?:['’]|$)/.test(p.t);
    return { html, n, w: keep ? p.t : p.t.toLowerCase(), s: p.t };
  });
}

function vpLineWords(i) {
  const L = vp.lines[i];
  const v = getVideo(vp.videoId);
  if (!L || !v) return [];
  // 日文要等斷詞字典載好，之前先照原樣顯示、不能點
  if (isJapaneseVideo(v.lang)) return (vp.words && vp.words[i]) || [{ html: vpLineHtml(i) }];
  if (!vp.words) vp.words = [];
  if (!vp.words[i]) vp.words[i] = segmentWords(L.t, v.lang);
  return vp.words[i];
}

function vpWordsHtml(i) {
  const lang = getVideo(vp.videoId)?.lang;
  return vpLineWords(i).map((x, k) => {
    if (!x.w) return x.html;
    const cls = findKnownCard(x, lang) ? 'known' : 'fresh';
    return `<span class="story-word ${cls}${k === vp.openWord ? ' is-open' : ''}" role="button" tabindex="0" data-k="${k}">${x.html}</span>`;
  }).join('');
}

function currentVpWord() {
  return vpLineWords(vp.cur >= 0 ? vp.cur : 0)[vp.openWord] || null;
}

async function openVpWord(k) {
  if (k === vp.openWord) {
    closeVpWord();
    return;
  }
  holdVpForShadow(); // 停下來才來得及看
  vp.openWord = k;
  const x = currentVpWord();
  const lang = getVideo(vp.videoId)?.lang;
  if (!x?.w) return;
  const key = `${lang}|${x.w}`;
  if (x.r === undefined) x.r = isJapaneseVideo(lang) ? await japaneseReading(x.w) : '';
  if (currentVpWord() !== x) return;
  renderVpCurrent();
  if (vpWordMeanings.has(key)) return;
  const zh = await gtxTranslate(x.w, String(lang).split('-')[0]);
  if (zh) vpWordMeanings.set(key, zh.trim());
  if (currentVpWord() !== x) return;
  // 只補這一格：整塊重畫會蓋掉使用者已經在打的字
  const input = $('#vpWordMeaning');
  if (!input) return;
  if (!input.value) input.value = zh ? zh.trim() : '';
  input.placeholder = zh ? '中文意思' : '查不到，請自己填';
}

function closeVpWord() {
  vp.openWord = -1;
  renderVpCurrent();
}

async function japaneseReading(word) {
  if (!VIDEO_KANJI_RE.test(word)) return '';
  try {
    const tokenizer = await loadKuromoji();
    return kataToHira(tokenizer.tokenize(word).map(t => (t.reading && t.reading !== '*' ? t.reading : t.surface_form)).join(''));
  } catch (e) {
    return '';
  }
}

function renderVpWordPanel() {
  const box = $('#vpWordPanel');
  const x = vp.openWord >= 0 ? currentVpWord() : null;
  box.hidden = !x?.w;
  if (!x?.w) {
    box.innerHTML = '';
    return;
  }
  const lang = getVideo(vp.videoId).lang;
  const known = findKnownCard(x, lang);
  const meaning = vpWordMeanings.get(`${lang}|${x.w}`) || '';
  box.innerHTML = `<div class="story-panel-main">
      <span><strong lang="${escapeHtml(lang)}">${escapeHtml(x.w)}</strong> ${x.r && x.r !== x.w ? `<span class="story-panel-kana">${escapeHtml(x.r)}</span>` : ''}</span>
      <input type="text" class="form-input vp-word-meaning" id="vpWordMeaning" aria-label="中文意思" value="${escapeHtml(meaning)}" placeholder="查詢中…"${known ? ' readonly' : ''}>
      <span class="story-panel-label">${known ? `知識庫已有：<span lang="${escapeHtml(lang)}">${escapeHtml(known.word)}</span>` : '意思由 Google 翻譯，不對可以先改再加卡'}</span>
    </div>
    <div class="story-panel-actions">
      ${known ? '<button type="button" class="vp-pill" data-act="goto">看卡片</button>' : '<button type="button" class="video-load-btn" data-act="add">＋ 加卡（附這句）</button>'}
      <button type="button" class="vp-ctrl" data-act="say" aria-label="播放發音">${STORY_ICON_SPEAK}</button>
      <button type="button" class="vp-pill" data-act="close">關閉</button>
    </div>`;
}

function onVpWordPanelClick(e) {
  const btn = e.target.closest('[data-act]');
  const x = currentVpWord();
  if (!btn || !x?.w) return;
  const lang = getVideo(vp.videoId).lang;
  if (btn.dataset.act === 'close') closeVpWord();
  else if (btn.dataset.act === 'say') speakText(x.w, getLangCode(lang), btn);
  else if (btn.dataset.act === 'goto') {
    const known = findKnownCard(x, lang);
    if (known) gotoStoryCard(known.id);
  } else if (btn.dataset.act === 'add') {
    const meaning = $('#vpWordMeaning').value.trim();
    if (!meaning) {
      showToast('請先填中文意思');
      return;
    }
    btn.disabled = true;
    addVpWord(x, meaning);
  }
}

async function addVpWord(x, meaning) {
  const v = getVideo(vp.videoId);
  const i = vp.cur >= 0 ? vp.cur : 0;
  const L = vp.lines[i];
  if (!v || !L || findKnownCard(x, v.lang)) return;
  vpWordMeanings.set(`${v.lang}|${x.w}`, meaning);
  const reading = (vp.readings && vp.readings[i]) || '';
  const example = [L.t, reading !== L.t ? reading : '', (vp.zh && vp.zh[i]) || ''].filter(Boolean).join('\n');
  const card = {
    id: generateId(), word: x.w, pronunciation: x.r && x.r !== x.w ? x.r : '', meaning,
    example: `${example}\n\n出自影片「${v.title || 'YouTube 影片'}」${formatSecondsAsTime(Math.floor(L.s / 1000))}`,
    category: '影片', audioUrl: '', imageUrl: '', lang: v.lang,
    level: 0, nextReview: getToday(), createdAt: Date.now(), reviewCount: 0,
  };
  cards.push(card);
  saveCardsToLocal();
  const ok = await saveCardToNotion(card, { silent: true });
  if (!ok) {
    // 雲端是正本，只留在本機下次同步就會消失，乾脆撤回
    cards = cards.filter(c => c.id !== card.id);
    saveCardsToLocal();
  }
  showToast(ok ? `已加卡：${x.w}` : '加卡失敗，請確認連線後再按一次');
  if (isVideoPlayerActive()) renderVpCurrent();
}

// ── 書籤＝存成卡片 ──
// 這張卡是不是還跟剛存的時候一樣。有任何一點不確定就當成改過
function isUntouchedVideoCard(card, v, i) {
  const L = vp.lines[i];
  return !card.level && !card.reviewCount
    && card.word === L.t
    && card.category === '影片'
    && !card.imageUrl
    && card.meaning === ((vp.zh && vp.zh[i]) || '')
    && (!card.pronunciation || card.pronunciation === vp.readings?.[i])
    && String(card.example || '').endsWith(`・${formatSecondsAsTime(Math.floor(L.s / 1000))}`);
}

async function toggleVideoBookmark() {
  const v = getVideo(vp.videoId);
  const i = vp.cur >= 0 ? vp.cur : 0;
  const L = vp.lines[i];
  if (!v || !L) return;
  const redraw = () => {
    renderVpLines();
    renderVpCurrent();
    renderVpMarks();
  };
  const existing = activeMarks(v).find(m => m.s === L.s);
  if (existing) {
    const card = cards.find(c => c.id === existing.cardId);
    // 複習過或改過的卡片留著，只拿掉書籤：刪掉就連學習進度一起沒了
    const untouched = card && isUntouchedVideoCard(card, v, i);
    setVideoMark(v, { s: L.s, cardId: existing.cardId, deleted: true });
    touchVideo(v);
    if (untouched) {
      cards = cards.filter(c => c.id !== card.id);
      saveCardsToLocal();
      if (isCardHabitLinked(card.id)) setCardHabitLink(card, false);
      deleteCardFromNotion(card.id);
    }
    showToast(!card ? '已移除書籤' : untouched ? '已移除書籤，卡片也一併刪除' : '已移除書籤；這張卡片複習過或改過，留在知識庫');
    redraw();
    return;
  }
  const sec = Math.floor(L.s / 1000);
  const audioUrl = withAudioStart(`https://www.youtube.com/watch?v=${v.id}`, sec);
  // 之前移除書籤時留下來的卡片：接回去就好，不要再做一張一樣的
  const kept = cards.find(c => c.word === L.t && c.audioUrl === audioUrl);
  if (kept) {
    setVideoMark(v, { s: L.s, cardId: kept.id });
    touchVideo(v);
    redraw();
    showToast('已加書籤，接回知識庫原本那張卡片');
    return;
  }
  const card = {
    id: generateId(),
    word: L.t,
    pronunciation: isJapaneseVideo(v.lang) && vp.readings ? (vp.readings[i] || '') : '',
    meaning: (vp.zh && vp.zh[i]) || '',
    example: `${v.title || 'YouTube 影片'}・${formatSecondsAsTime(sec)}`,
    category: '影片',
    audioUrl,
    imageUrl: '',
    lang: v.lang,
    level: 0,
    nextReview: getToday(),
    createdAt: Date.now(),
    reviewCount: 0,
  };
  cards.push(card);
  saveCardsToLocal();
  setVideoMark(v, { s: L.s, cardId: card.id });
  touchVideo(v, { push: false });
  redraw();
  const ok = await saveCardToNotion(card, { silent: true });
  if (!ok) {
    // 雲端是正本，本機留著也會在下次同步被蓋掉，書籤就會指到不存在的卡片，所以整個撤回
    cards = cards.filter(c => c.id !== card.id);
    saveCardsToLocal();
    const now = getVideo(v.id); // 等待期間同步可能換過物件，要重新拿
    if (now) {
      setVideoMark(now, { s: L.s, cardId: card.id, deleted: true });
      touchVideo(now, { push: false });
    }
    redraw();
    showToast('存卡片失敗，請確認連線後再按一次');
    return;
  }
  pushVideoListToNotion();
  showToast(`已存成卡片：音源從影片 ${formatSecondsAsTime(sec)} 開始播`);
}

/* ─────────────────────────────────────────────
   故事學習
   ─────────────────────────────────────────────
   一個系列故事一張隱藏卡片（__crystal_story_<id>__），由 Claude Code 的 /story skill 產生，app 只負責讀。
   - 故事以雲端為準；讀到哪裡另外放一張 __crystal_storyprog__，逐個故事比 at，避免讀書進度跟內容互相覆寫
   - 讀音寫在句子裡：「電池《でんち》」＝電池上面標でんち。不用 kuromoji，因為「九時」這類讀音字典常標錯，也省下 17MB
   - 「知識庫已有／新字」不存，每次用目前的卡片現算，加完卡馬上就會變綠
   - 閱讀、跟讀、測驗都不改卡片的 Level，跟通勤連播一致

   故事：{ id, lang, level, theme, title, titleZh, desc, mark, createdAt, updatedAt,
          eps: [{ title, titleZh, lines: [{ who, t, zh, from: { id, w } }], words: [{ w, s, r, m }] }] }
     from＝這句是從哪張卡延伸的（id＝卡片 id，w＝原句，卡片刪掉了也還看得到）
     s＝這個字在故事裡實際出現的樣子（活用過的才要寫，可以是陣列），w 是字典形
   ───────────────────────────────────────────── */
const STORY_CARD_PREFIX = '__crystal_story_';
const STORY_PROGRESS_CARD_ID = '__crystal_storyprog__';
const STORY_LIST_KEY = 'crystal_stories';
const STORY_PROGRESS_KEY = 'crystal_story_progress';
const STORY_CARD_MAX_CHARS = 48000; // Google 試算表一格上限 5 萬字
const STORY_CARD_TAG = '故事';
// 封面插圖：依故事的主題挑，都不符合就用日常（圖在 index.html 的 .art-defs）
const STORY_ARTS = [
  ['artFood', /餐|食|料理|咖啡|美食|居酒屋|food|restaurant|cafe|cook/i],
  ['artWork', /職場|工作|上班|公司|商務|面試|work|office|business|job/i],
  ['artTravel', /旅|觀光|機場|飯店|交通|車站|travel|trip|airport|hotel/i],
];
const STORY_RUBY_RE = /(?:｜([^《》｜]+)|([\u3400-\u9FFF\uF900-\uFAFF々〆ヵヶ]+))《([^《》]+)》/g;
const STORY_QUIZ_COUNT = 3;

let stories = [];
let storyProgress = {}; // { [storyId]: { ep, done: [集數索引], at } }
let storyProgressTimer = null;
let storyKnownCache = null; // { cards, byWord }：cards 陣列整個換掉時作廢

// 閱讀頁的狀態。token 每次停止播放、換話時加一，晚回來的非同步步驟對不上就停
const sr = {
  id: null, ep: 0, mode: 'read', cur: 0, open: null, token: 0, playing: false, auto: false, quiz: null, marks: false,
};

// ── 資料：本機快取 + 隱藏卡片同步 ──
function loadStoriesFromLocal() {
  try {
    const v = JSON.parse(localStorage.getItem(STORY_LIST_KEY) || '[]');
    stories = Array.isArray(v) ? v : [];
  } catch (e) {
    stories = [];
  }
  try {
    const p = JSON.parse(localStorage.getItem(STORY_PROGRESS_KEY) || '{}');
    storyProgress = p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  } catch (e) {
    storyProgress = {};
  }
}

function saveStoriesLocal() {
  try {
    localStorage.setItem(STORY_LIST_KEY, JSON.stringify(stories));
  } catch (e) {
    console.warn('故事存不進本機快取（空間不夠），下次開啟要連線才看得到:', e);
  }
}

function getStory(id) {
  return stories.find(s => s.id === id) || null;
}

function storyCardId(id) {
  return `${STORY_CARD_PREFIX}${id}__`;
}

function storyToCard(story) {
  return {
    id: storyCardId(story.id), word: '__story__', meaning: JSON.stringify(story), example: String(story.updatedAt || 0),
    pronunciation: '', category: '', audioUrl: '', lang: '',
    level: 0, nextReview: 0, createdAt: story.createdAt || Date.now(), reviewCount: 0,
  };
}

function mergeStoriesFromCloud(notionCards) {
  const next = [];
  notionCards.forEach(c => {
    if (!String(c.id || '').startsWith(STORY_CARD_PREFIX)) return;
    try {
      const s = JSON.parse(c.meaning || '');
      if (s && s.id && Array.isArray(s.eps)) next.push(s);
    } catch (e) {
      console.warn('故事解析失敗:', c.id, e);
      const local = stories.find(s => storyCardId(s.id) === c.id);
      if (local) next.push(local);
    }
  });
  stories = next;
  saveStoriesLocal();
  mergeStoryProgressFromCloud(notionCards);
}

function mergeStoryProgressFromCloud(notionCards) {
  const card = notionCards.find(c => c.id === STORY_PROGRESS_CARD_ID);
  let cloud = {};
  if (card) {
    try {
      cloud = JSON.parse(card.meaning || '{}').progress || {};
    } catch (e) {
      console.warn('故事進度解析失敗:', e);
      return;
    }
  }
  let localNewer = false;
  new Set([...Object.keys(cloud), ...Object.keys(storyProgress)]).forEach(id => {
    const c = cloud[id], l = storyProgress[id];
    if (c && (!l || (c.at || 0) > (l.at || 0))) storyProgress[id] = c;
    else if (l && (!c || (l.at || 0) > (c.at || 0))) localNewer = true;
  });
  localStorage.setItem(STORY_PROGRESS_KEY, JSON.stringify(storyProgress));
  if (localNewer) pushStoryProgress();
}

function getStoryProgress(id) {
  return storyProgress[id] || { ep: 0, done: [], at: 0 };
}

function touchStoryProgress(id, patch) {
  storyProgress[id] = { ...getStoryProgress(id), ...patch, at: Date.now() };
  localStorage.setItem(STORY_PROGRESS_KEY, JSON.stringify(storyProgress));
  pushStoryProgress();
}

function pushStoryProgress() {
  if (!getNotionProxyUrl()) return;
  clearTimeout(storyProgressTimer);
  storyProgressTimer = setTimeout(() => {
    saveCardToNotion({
      id: STORY_PROGRESS_CARD_ID, word: '__storyprog__', meaning: JSON.stringify({ progress: storyProgress }),
      example: String(Date.now()), pronunciation: '', category: '', audioUrl: '', lang: '',
      level: 0, nextReview: 0, createdAt: Date.now(), reviewCount: 0,
    }, { silent: true });
  }, 1500);
}

// 雲端整張表是空的、要從本機補推時用
async function repushStories() {
  for (const s of stories) await saveCardToNotion(storyToCard(s), { silent: true });
  if (Object.keys(storyProgress).length) pushStoryProgress();
}

// ── 給 /story skill 用的入口 ──
// 檢查一份故事，回傳 { errors, warnings, stats }。errors 不是空的就不能存
function checkStory(story) {
  const errors = [], warnings = [], stats = [];
  if (!story || typeof story !== 'object') return { errors: ['不是物件'], warnings, stats };
  if (!/^[a-z0-9-]{3,60}$/.test(story.id || '')) errors.push('id 只能用小寫英數和 -，3～60 字');
  if (!getLangCode(story.lang)) errors.push(`lang 不是認得的語言代碼：${story.lang}`);
  ['level', 'title', 'titleZh'].forEach(k => { if (!story[k]) errors.push(`缺 ${k}`); });
  if (!Array.isArray(story.eps) || !story.eps.length) errors.push('沒有任何一話');
  const ja = isJapaneseLang(story.lang);
  (story.eps || []).forEach((ep, i) => {
    const at = `第 ${i + 1} 話`;
    if (!ep.title || !ep.titleZh) errors.push(`${at}：缺標題`);
    if (!Array.isArray(ep.lines) || !ep.lines.length) { errors.push(`${at}：沒有句子`); return; }
    if (!Array.isArray(ep.words) || !ep.words.length) { errors.push(`${at}：沒有字詞表`); return; }
    let linked = 0;
    ep.lines.forEach((L, k) => {
      const where = `${at}第 ${k + 1} 句`;
      if (!L.t || !L.zh) { errors.push(`${where}：缺原文或中文`); return; }
      const plain = storyPlain(L.t);
      if (/[《》｜]/.test(plain)) errors.push(`${where}：讀音標記《》沒有接在漢字後面`);
      if (ja) {
        const bare = L.t.replace(STORY_RUBY_RE, '').match(VIDEO_KANJI_RE);
        if (bare) errors.push(`${where}：有漢字沒標讀音（${bare[0]}）`);
      }
      if (L.from) {
        const src = cards.find(c => c.id === L.from.id);
        if (!src) errors.push(`${where}：from 指到不存在的卡片（${L.from.id}）`);
        else if (normalizeForCompare(src.word) === normalizeForCompare(plain)) warnings.push(`${where}：跟原卡片一模一樣，沒有延伸`);
        else linked++;
      }
    });
    const text = ep.lines.map(L => storyPlain(L.t)).join('\n');
    let fresh = 0;
    ep.words.forEach(w => {
      if (!w.w || !w.m) { errors.push(`${at}：字詞缺 w 或 m（${JSON.stringify(w)}）`); return; }
      if (!storySurfaces(w).some(s => findStoryWord(text, s, story.lang) >= 0)) errors.push(`${at}：字詞「${w.w}」在內文找不到，活用過的要寫 s`);
      if (!findKnownCard(w, story.lang)) fresh++;
    });
    stats.push({ ep: i + 1, lines: ep.lines.length, linked, linkedPct: Math.round(linked / ep.lines.length * 100), known: ep.words.length - fresh, fresh });
  });
  const size = JSON.stringify(story).length;
  if (size > STORY_CARD_MAX_CHARS) errors.push(`太長（${size} 字，上限 ${STORY_CARD_MAX_CHARS}），請減少話數，另開一個系列`);
  return { errors, warnings, stats, size };
}

// 新增或整個換掉一個故事。先寫雲端，成功才進本機（雲端是正本，只寫本機下次同步就不見）
async function importStory(story, { overwrite = false } = {}) {
  const check = checkStory(story);
  if (check.errors.length) return { ok: false, ...check };
  if (!getNotionProxyUrl()) return { ok: false, ...check, errors: ['這個瀏覽器沒有設定後端網址'] };
  const old = getStory(story.id);
  if (old && !overwrite) return { ok: false, ...check, errors: [`已經有 id 是 ${story.id} 的故事`] };
  const now = Date.now();
  const saved = { ...story, createdAt: old?.createdAt || now, updatedAt: now };
  if (!await saveCardToNotion(storyToCard(saved), { silent: true })) return { ok: false, ...check, errors: ['寫入雲端失敗'] };
  stories = [...stories.filter(s => s.id !== saved.id), saved];
  saveStoriesLocal();
  refreshStoryViews();
  return { ok: true, ...check };
}

async function appendStoryEpisodes(id, eps) {
  const old = getStory(id);
  if (!old) return { ok: false, errors: [`找不到故事 ${id}`] };
  return importStory({ ...old, eps: [...old.eps, ...eps] }, { overwrite: true });
}

// ── 文字處理 ──
function storyPlain(t) {
  return String(t || '').replace(STORY_RUBY_RE, (m, a, b) => a || b);
}

function storyKana(t) {
  return String(t || '').replace(STORY_RUBY_RE, (m, a, b, rt) => rt);
}

function storySurfaces(w) {
  return [...(Array.isArray(w.s) ? w.s : [w.s]), w.w].filter(Boolean);
}

// 用空白分詞的語言要整個字對上（car 不能對到 card），其他語言找子字串
function findStoryWord(text, word, lang, from = 0) {
  if (!isSpaceSeparatedLang(lang)) return text.indexOf(word, from);
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, 'giu');
  re.lastIndex = from;
  const m = re.exec(text);
  return m ? m.index : -1;
}

// 知識庫裡有沒有這個字：先找整張卡就是這個字的，再找句子裡出現過的
function findKnownCard(w, lang) {
  if (!storyKnownCache || storyKnownCache.cards !== cards || storyKnownCache.count !== cards.length) {
    storyKnownCache = { cards, count: cards.length, byWord: new Map(), pools: new Map() };
  }
  const key = `${lang}|${w.w}|${storySurfaces(w).join('|')}`;
  if (storyKnownCache.byWord.has(key)) return storyKnownCache.byWord.get(key);
  const code = getLangCode(lang);
  let pool = storyKnownCache.pools.get(code);
  if (!pool) {
    pool = cards.filter(c => !isMetaCard(c) && getLangCode(c.lang) === code && c.word)
      .map(c => ({ c, norm: normalizeForCompare(c.word), mark: isStorySentenceCard(c) }));
    storyKnownCache.pools.set(code, pool);
  }
  const target = normalizeForCompare(w.w);
  // 從故事、遊戲存的句子不算「學過」：不然一加書籤，那句的新字全部變成已有
  const hit = (pool.find(x => x.norm === target)
    || pool.find(x => !x.mark && storySurfaces(w).some(f => findStoryWord(String(x.c.word), f, lang) >= 0)))?.c || null;
  storyKnownCache.byWord.set(key, hit);
  return hit;
}

// 整張卡就是這個字（不是只在某張句子卡裡出現過）
function isExactWordCard(card, w) {
  return !!card && normalizeForCompare(card.word) === normalizeForCompare(w.w);
}

// ── 字詞表以外的字 ──
// 故事的字詞表只有幾個字，其他字靠斷詞補上，每個字都能點。編號寫成「x句-第幾個」，跟字詞表的數字編號分開
const storyExtra = new WeakMap(); // 一話 → { state: 'loading' | 'ok' | 'fail', lines: [[{ w, s, start, end }]] }

function storyWord(ep, wi) {
  const m = /^x(\d+)-(\d+)$/.exec(wi);
  return (m ? storyExtra.get(ep)?.lines[m[1]]?.[m[2]] : ep.words[wi]) || null;
}

async function buildStoryExtra(s, ep) {
  const extra = { state: 'loading', lines: [] };
  storyExtra.set(ep, extra);
  try {
    const tokenizer = isJapaneseLang(s.lang) ? await loadKuromoji() : null;
    extra.lines = ep.lines.map(L => {
      const plain = storyPlain(L.t);
      let at = 0;
      return (tokenizer ? japaneseWords(tokenizer.tokenize(plain)) : segmentWords(plain, s.lang)).map(x => {
        const start = at;
        at += x.n;
        return { w: x.w, s: x.s, start, end: at };
      }).filter(x => x.w);
    });
    extra.state = 'ok';
  } catch (e) {
    console.warn('故事斷詞失敗:', e);
    extra.state = 'fail';
  }
  if (isStoryReaderActive() && currentStoryEp().ep === ep) renderStoryLines();
}

// 句子轉成 HTML：漢字標讀音，每個字包成可以點的
function storyLineHtml(story, ep, lineIdx) {
  const raw = ep.lines[lineIdx].t;
  const groups = [];
  let plain = '', last = 0;
  for (const m of raw.matchAll(STORY_RUBY_RE)) {
    plain += raw.slice(last, m.index);
    const base = m[1] || m[2];
    groups.push({ start: plain.length, end: plain.length + base.length, rt: m[3] });
    plain += base;
    last = m.index + m[0].length;
  }
  plain += raw.slice(last);

  const marks = [];
  const cands = ep.words.flatMap((w, wi) => storySurfaces(w).map(s => ({ s, wi }))).sort((a, b) => b.s.length - a.s.length);
  cands.forEach(({ s, wi }) => {
    for (let p = findStoryWord(plain, s, story.lang); p >= 0; p = findStoryWord(plain, s, story.lang, p + s.length)) {
      let start = p, end = p + s.length;
      // 讀音是整組漢字一起標的，切在中間會拆壞，往外擴到整組
      groups.forEach(g => { if (g.start < end && g.end > start) { start = Math.min(start, g.start); end = Math.max(end, g.end); } });
      if (!marks.some(k => k.start < end && k.end > start)) marks.push({ start, end, wi });
    }
  });

  (storyExtra.get(ep)?.lines[lineIdx] || []).forEach((x, k) => {
    let { start, end } = x;
    groups.forEach(g => { if (g.start < end && g.end > start) { start = Math.min(start, g.start); end = Math.max(end, g.end); } });
    if (!marks.some(m => m.start < end && m.end > start)) marks.push({ start, end, wi: `x${lineIdx}-${k}`, extra: true });
  });

  let html = '';
  for (let i = 0; i < plain.length;) {
    const mark = marks.find(k => k.start === i);
    if (mark) {
      const w = storyWord(ep, mark.wi);
      const cls = findKnownCard(w, story.lang) ? 'known' : mark.extra ? 'extra' : 'fresh';
      html += `<span class="story-word ${cls}" role="button" tabindex="0" data-line="${lineIdx}" data-wi="${mark.wi}">`;
    }
    const g = groups.find(x => x.start === i);
    if (g) {
      html += `<ruby>${escapeHtml(plain.slice(g.start, g.end))}<rt>${escapeHtml(g.rt)}</rt></ruby>`;
      i = g.end;
    } else {
      html += escapeHtml(plain[i]);
      i++;
    }
    if (marks.some(k => k.end === i)) html += '</span>';
  }
  return html;
}

function storyStats(story) {
  const seen = new Map();
  story.eps.forEach(ep => ep.words.forEach(w => seen.set(w.w, w)));
  const all = [...seen.values()];
  const known = all.filter(w => findKnownCard(w, story.lang)).length;
  const added = all.filter(w => {
    const c = findKnownCard(w, story.lang);
    return c && getCardTags(c).includes(STORY_CARD_TAG);
  }).length;
  const prog = getStoryProgress(story.id);
  const done = (prog.done || []).filter(i => i < story.eps.length).length;
  return { pct: all.length ? Math.round(known / all.length * 100) : 0, added, done, total: story.eps.length, started: prog.at > 0, ep: Math.min(prog.ep || 0, story.eps.length - 1) };
}

function storiesInScope() {
  return stories.filter(s => currentLangFilter === 'all' || getLangLabel(s.lang) === currentLangFilter);
}

function lastReadStory() {
  return storiesInScope()
    .filter(s => { const st = storyStats(s); return st.started && st.done < st.total; })
    .sort((a, b) => getStoryProgress(b.id).at - getStoryProgress(a.id).at)[0] || null;
}

function storyArt(story) {
  let h = 0;
  for (const ch of story.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const id = (STORY_ARTS.find(([, re]) => re.test(story.theme || '')) || ['artDaily'])[0];
  // 同主題的故事用色調和左右翻面區分
  return { id, tone: `tone-${h % 3}`, flip: h % 2 === 1 };
}

function storyCoverHtml(story) {
  const art = storyArt(story);
  return `<span class="story-cover story-art ${art.tone}${art.flip ? ' is-flip' : ''}" aria-hidden="true"><svg><use href="#${art.id}"/></svg><span class="story-mark" lang="${escapeHtml(story.lang)}">${escapeHtml(story.mark || [...story.title][0])}</span></span>`;
}

// ── 遊戲（game.html）的畫 ──
// 同一系列照劇情順序排；game.html 的 NIGHTS 加一幅時，這裡也要加一筆，圖畫在 index.html 的 .art-defs
const GAME_PARTS = 6;
// 系列名稱跟 game.html 的 SERIES 一樣
const GAME_SERIES = [
  { title: '二杯目のコーヒー', zh: '第二杯咖啡，N5' },
  { title: '京都の春', zh: '京都的春天，N5' },
  { title: '雪の宿', zh: '雪之宿，N4' },
  { title: '奈良の手紙', zh: '奈良的信，N5' },
];
const GAME_PAINTINGS = [
  { series: 0, id: 'cafe', art: 'artCafe', name: '第一夜', place: '夜晚的咖啡館', fresh: '有人請你喝第二杯咖啡，是誰？', mid: '第二杯咖啡是誰請的？' },
  { series: 0, id: 'bridge', art: 'artBridge', name: '第二夜', place: '河上的橋', fresh: '字條約你今晚在橋上見', mid: '橋上的船夫還在等你' },
  { series: 0, id: 'house', art: 'artHouse', name: '第三夜', place: '黃色的房子', fresh: '亮著燈的房間裡，沒有人', mid: '房間裡還有紙條沒找到' },
  { series: 0, id: 'station', art: 'artStation', name: '第四夜', place: '夜車車站', fresh: '口袋裡有兩張票，另一張是誰的？', mid: '火車九點就要開了' },
  { series: 0, id: 'field', art: 'artField', name: '第五夜', place: '早上的麥田', fresh: '樹下的畫裡，有一個沒有顏色的人', mid: '畫裡的那張臉，好像在哪裡見過' },
  { series: 0, id: 'again', art: 'artAgain', name: '第六夜', place: '再一次，咖啡館', fresh: '這次換你點兩杯咖啡，等一個人', mid: '紅外套的客人，還沒有臉' },
  { series: 0, id: 'sea', art: 'artSea', name: '第七夜', place: '早上五點的海', fresh: '第三杯咖啡旁的信，約你天亮前到海邊', mid: '沙灘上的字，快被浪沖掉了' },
  { series: 0, id: 'serve', art: 'artServe', name: '第八夜', place: '今晚的店員', fresh: '今晚店裡沒有人，換你穿上圍裙', mid: '九點還沒到，店員還不能下班' },
  { series: 1, id: 'kyoto1', art: 'artKyoto', name: '第一幅', place: '櫻花水路', fresh: '長椅上有一本沒有顏色的素描本', mid: '素描本的主人還沒找到' },
  { series: 1, id: 'kyoto2', art: 'artTemple', name: '第二幅', place: '清水寺', fresh: '五十年前，有人在這裡等她', mid: '舞台上的繪馬，字還沒回來' },
  { series: 1, id: 'kyoto3', art: 'artStation3', name: '第三幅', place: '京都車站', fresh: '九點的電車，健要回東京了', mid: '最後一頁的櫻花，還沒有顏色' },
  { series: 1, id: 'kyoto4', art: 'artInari', name: '第四幅', place: '伏見稻荷', fresh: '紅色的鳥居下，有人在等三個人', mid: '狐狸面具還沒有臉' },
  { series: 1, id: 'kyoto5', art: 'artArashi', name: '第五幅', place: '嵐山', fresh: '傍晚的橋上，奶奶在等你', mid: '橋上的燈籠還沒有亮' },
  { series: 2, id: 'snow1', art: 'artSnow', name: '第一幅', place: '雪地小車站', fresh: '電車停在不認識的車站，旅館名簿上卻有你的名字', mid: '雪燈籠還沒有亮' },
  { series: 2, id: 'snow2', art: 'artInn', name: '第二幅', place: '旅館玄關', fresh: '名簿上每年都有你的名字，可是你沒有來過', mid: '雪兔還沒有眼睛和耳朵' },
  { series: 2, id: 'snow3', art: 'artTown', name: '第三幅', place: '溫泉小鎮', fresh: '鐘響了，有人在熱氣裡等你去找', mid: '捉迷藏還沒有結束' },
  { series: 2, id: 'snow4', art: 'artBlackout', name: '第四幅', place: '停電的夜晚', fresh: '燈熄了，黑暗裡有人在叫你', mid: '蠟燭還沒有拿回來' },
  { series: 2, id: 'snow5', art: 'artDawn', name: '第五幅', place: '早晨的雪原', fresh: '雪停了，雪地上只有小小的腳印', mid: '那個名字還沒有想起來' },
  { series: 3, id: 'nara1', art: 'artNara', name: '第一幅', place: '奈良公園', fresh: '剛到奈良，車票就被鹿咬走了', mid: '咬走車票的鹿，還沒找到' },
  { series: 3, id: 'nara2', art: 'artNaraMachi', name: '第二幅', place: '老街', fresh: '同一隻貓，每家店叫的名字都不一樣', mid: '貓的筆記，還沒寫完' },
  { series: 3, id: 'nara3', art: 'artNaraFude', name: '第三幅', place: '筆墨老店', fresh: '跟著貓走進老店，寫車票的人在等你', mid: '抽屜裡的信，還沒送完' },
];

// 密室逃脫（escape.html）的房間。key、clues 要跟 escape/room*.js 一樣
const ESCAPE_ROOMS = [
  { series: 'escape', id: '1', key: 'escape_room2', clues: 4, art: 'artRoom1', name: '第一間', place: '深夜的房間', fresh: '門鎖住了，密碼藏在這個房間裡', mid: '門還鎖著，密碼還差幾個數字' },
  { series: 'escape', id: '203', key: 'escape_203', clues: 3, art: 'artRoom203', name: '第二間', place: '203 號室', fresh: '電話裡有三則留言，有一個人在說謊', mid: '說謊的人還沒找出來' },
  { series: 'escape', id: '3', key: 'escape_3', clues: 3, art: 'artRoom3', name: '第三間', place: '地下室的洗衣間', fresh: '有一件寫著你名字的外套，在烘乾機裡轉', mid: '電梯還不能動，線索還沒找齊' },
  { series: 'escape', id: '4', key: 'escape_4', clues: 3, art: 'artRoom4', name: '第四間', place: '下雪天的便利商店', fresh: '店員手上，有朋友留給你的紙條', mid: '還沒準備好出門，東西沒找齊' },
  { series: 'escape', id: '5', key: 'escape_5', clues: 3, art: 'artRoom5', name: '第五間', place: '朋友在等的拉麵店', fresh: '紙門後面，有人圍著紅圍巾在等你', mid: '紙門還沒開，拉麵和暗號還沒準備好' },
];

// 模擬對話（sim.html）。id 要跟 sim/ 裡的 SIMS 一樣
const SIM_TALKS = [
  { id: 'konbini-guest', art: 'artSimKonbini', name: '你是客人', place: '便利商店' },
  { id: 'izakaya-guest', art: 'artSimIzakaya', name: '你是客人', place: '居酒屋' },
  { id: 'cafe-guest', art: 'artSimCafe', name: '你是客人', place: '星巴克' },
  { id: 'restaurant-guest', art: 'artSimRestaurant', name: '你是客人', place: '餐廳' },
];

function simCardHtml(p) {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(`sim_${p.id}`)); } catch (e) { /* 壞掉就當沒玩過 */ }
  return gameCardHtml({ ...p, series: 'sim' }, s?.plays ? 100 : 0, s?.plays ? `去過 ${s.plays} 次，上次 ${s.all} 句裡 ${s.ok} 句一次說對` : '還沒去過');
}

function escapeProgress(p) {
  let g = null;
  try { g = JSON.parse(localStorage.getItem(p.key)); } catch (e) { /* 壞掉就當沒玩過 */ }
  const playing = !!g && !g.done?.door && Object.keys(g.seen || {}).length > 0;
  return { at: playing ? 1 : 0, found: playing ? (g.got || []).filter(Boolean).length : 0, done: !!localStorage.getItem(`${p.key}_done`) };
}

// done：整幅玩完過；at：這次玩到第幾段（0 起算）
function gameProgress(p) {
  const key = `crystal_game_${p.id}_step`;
  const at = Math.min(Math.max(parseInt(localStorage.getItem(key)) || 0, 0), GAME_PARTS - 1);
  return { at, done: !!localStorage.getItem(`${key}_done`) };
}

// 遊戲只有日文，選了其他語系就不出現
function gameInScope() {
  return currentLangFilter === 'all' || currentLangFilter === getLangLabel('ja-JP');
}

const gameHref = p => p.series === 'sim' ? `sim.html#${p.id}` : p.series === 'escape' ? `escape.html#${p.id}` : `game.html#${p.id}`;

function gameCardHtml(p, color, state) {
  return `<a class="game-card story-art" href="${gameHref(p)}">
        <span class="game-paint" style="--color:${color}%" aria-hidden="true">
          <svg class="is-faded"><use href="#${p.art}"/></svg>
          ${color ? `<svg class="is-back"><use href="#${p.art}"/></svg>` : ''}
        </span>
        <span class="game-card-body"><span>${p.name}</span><strong>${p.place}</strong><span>${state}</span></span>
      </a>`;
}

function renderGameGallery() {
  const box = $('#gameGallery');
  box.hidden = !gameInScope();
  if (box.hidden) return;
  const list = GAME_PAINTINGS.map(p => ({ p, ...gameProgress(p) }));
  const rooms = ESCAPE_ROOMS.map(p => ({ p, ...escapeProgress(p) }));
  box.innerHTML = `<h2>模擬對話</h2>
    <p class="story-hint">先學這個場合會用到的句子，再走進店裡，用說的跟店員對話。約 5 分鐘。</p>
    <div class="game-row">${SIM_TALKS.map(simCardHtml).join('')}</div>
    <h2 class="game-next">密室逃脫</h2>
    <p class="story-hint">你被關在日本的公寓裡。讀紙條、聽電話，找出線索開門。N4，一間約 15 分鐘。</p>
    <div class="game-row">${rooms.map(({ p, at, found, done }) => gameCardHtml(p,
      done ? 100 : Math.round(found / p.clues * 100),
      at ? `找到 ${found} 個線索，共 ${p.clues} 個` : done ? '逃出去了' : '還沒玩')).join('')}</div>
    <h2 class="game-next">走進畫裡</h2>
    <p class="story-hint">畫褪色了。跟畫裡的人說日文，顏色就會一塊一塊回來。一幅約 5 分鐘。</p>
    ${GAME_SERIES.map((series, i) => `<h3 class="game-series"><span lang="ja">${series.title}</span> <small>${series.zh}</small></h3>
    <div class="game-row">${list.filter(x => x.p.series === i).map(({ p, at, done }) => {
      const color = done ? 100 : Math.round(at / GAME_PARTS * 100);
      const state = at ? `玩到第 ${at + 1} 段，共 ${GAME_PARTS} 段` : done ? '顏色全部回來了' : '還沒玩';
      return gameCardHtml(p, color, state);
    }).join('')}</div>`).join('')}`;
  // 前面的玩完了，就直接捲到玩到一半或下一幅還沒玩的
  [...box.querySelectorAll('.game-row')].slice(1).forEach((row, i) => { // 第一排是模擬對話，沒有先後
    const group = i ? list.filter(x => x.p.series === i - 1) : rooms;
    const mid = group.findIndex(x => x.at);
    const next = mid >= 0 ? mid : group.findIndex(x => !x.done);
    if (next > 0) row.scrollLeft = row.children[next].offsetLeft - row.children[0].offsetLeft;
  });
}

// ── 儀表板「今天的一幕」 ──
function gameScene(p, at) {
  if (p.series === 'escape') {
    return { type: 'game', p, label: at ? '接著玩' : '日文密室逃脫', title: at ? p.mid : p.fresh,
      meta: `${p.name}・${p.place}，${at ? '還沒逃出去' : '約 15 分鐘'}`, go: at ? '回到房間' : '走進房間', link: `玩密室逃脫：${p.place}` };
  }
  return { type: 'game', p, label: at ? '接著玩' : '走進畫裡玩日文', title: at ? p.mid : p.fresh,
    meta: `${GAME_SERIES[p.series].title}・${p.name}・${p.place}，${at ? `玩到第 ${at + 1} 段` : '約 5 分鐘'}`, go: at ? '回到畫裡' : '走進畫裡', link: `玩遊戲：${p.place}` };
}

function storyScene(s) {
  const st = storyStats(s);
  const ep = s.eps[st.ep];
  // 用這一話的第一句當標題，讓人想知道後面
  const first = String(ep.lines?.[0]?.zh || '').match(/^[^。！？!?]*[。！？!?]?/)[0];
  return { type: 'story', s, ep: st.ep, label: st.started ? '接著讀' : '讀一個新故事', title: first || s.titleZh || s.title,
    meta: `${s.title}，第 ${st.ep + 1} 話，共 ${st.total} 話`, go: st.started ? '接著讀' : '開始讀', link: `讀故事：${s.title}` };
}

function renderTodayScene() {
  const box = $('#todayScene');
  if (!box) return;
  const day = Math.floor(new Date().setHours(0, 0, 0, 0) / 86400000);
  const daily = list => list.length ? list[day % list.length] : null;
  const paints = gameInScope() ? [...GAME_PAINTINGS.map(p => ({ p, ...gameProgress(p) })), ...ESCAPE_ROOMS.map(p => ({ p, ...escapeProgress(p) }))] : [];
  const midGame = paints.find(x => x.at);
  const midStory = lastReadStory();
  const newStory = daily(storiesInScope().filter(s => s.eps.length && !storyStats(s).started));
  // 每個系列只推下一幅，才不會跳過前面的劇情
  const freshGames = [...GAME_SERIES.keys(), 'escape'].map(s => paints.find(x => x.p.series === s && !x.done)).filter(Boolean);
  const anyGame = midGame || daily(freshGames.length ? freshGames : paints);
  const game = anyGame && gameScene(anyGame.p, anyGame.at);
  const story = (midStory || newStory) && storyScene(midStory || newStory);
  // 玩到一半 > 讀到一半 > 還沒玩或還沒讀的輪流 > 重玩
  const storyFirst = !midGame && story && (midStory || !freshGames.length || day % 2 === 1);
  const [main, other] = storyFirst ? [story, game] : [game || story, game ? story : null];
  box.hidden = !main;
  if (!main) { box.innerHTML = ''; return; }
  const open = (x, cls) => x.type === 'game'
    ? [`<a class="${cls}" href="${gameHref(x.p)}">`, '</a>']
    : [`<button type="button" class="${cls} story-continue-btn" data-id="${escapeHtml(x.s.id)}" data-ep="${x.ep}">`, '</button>'];
  const art = main.type === 'story' ? storyArt(main.s) : null;
  const [a, z] = open(main, `story-game story-art ${art ? art.tone : ''}`);
  box.innerHTML = `${a}
      <svg class="story-game-art" aria-hidden="true"${art ? ' viewBox="-130 8 388 160" preserveAspectRatio="xMidYMax slice"' : ''}><use href="#${art ? art.id : main.p.art}"${art ? ' width="128" height="168"' : ''}/></svg>
      <span class="story-game-body">
        <span class="story-game-label">${main.label}</span>
        <strong>${escapeHtml(main.title)}</strong>
        <span class="story-game-meta">${escapeHtml(main.meta)}</span>
        <span class="story-game-go">${main.go}</span>
      </span>
    ${z}${other ? open(other, 'today-other').join(`<span>${escapeHtml(other.link)}</span>`) : ''}`;
}

// ── 書架、故事頁的「繼續讀」 ──
function storyContinueHtml(story) {
  const st = storyStats(story);
  const ep = story.eps[st.ep];
  return `${storyCoverHtml(story)}
    <div class="story-continue-body">
      <span class="story-continue-label">繼續讀故事</span>
      <strong lang="${escapeHtml(story.lang)}">${escapeHtml(story.title)}</strong>
      <span lang="${escapeHtml(story.lang)}">第 ${st.ep + 1} 話 · ${escapeHtml(ep.title)}</span>
      <span class="story-progress"><span class="story-progress-bar"><span style="width:${Math.round(st.done / st.total * 100)}%"></span></span>${st.done} / ${st.total} 話讀完</span>
    </div>
    <button type="button" class="video-load-btn story-continue-btn" data-id="${escapeHtml(story.id)}" data-ep="${st.ep}">接著讀</button>`;
}

function renderStoryContinue(boxId) {
  const box = $(boxId);
  if (!box) return;
  const story = lastReadStory();
  box.hidden = !story;
  box.innerHTML = story ? storyContinueHtml(story) : '';
}

function renderStoryShelf() {
  const box = $('#storyShelf');
  if (!box) return;
  $('#storyTitleLang').textContent = currentLangFilter === 'all' ? '' : ` - ${getLangLabel(currentLangFilter)}`;
  renderStoryContinue('#storyContinue');
  renderGameGallery();
  const list = storiesInScope();
  $('#storyEmpty').hidden = list.length > 0;
  // 程度由淺到深：N5 → N1、A1 → C2。N 開頭的數字越大越簡單，要反過來排
  const rank = lv => {
    const m = String(lv).match(/^([A-Z]+)(\d)/i);
    if (!m) return 99;
    return m[1].toUpperCase() === 'N' ? 5 - Number(m[2]) : 'ABC'.indexOf(m[1].toUpperCase()) * 10 + Number(m[2]);
  };
  const levels = [...new Set(list.map(s => s.level))].sort((a, b) => rank(a) - rank(b));
  box.innerHTML = levels.map(lv => `<section class="story-level">
    <h2>${escapeHtml(lv)}</h2>
    <div class="story-grid">${list.filter(s => s.level === lv).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).map(s => {
      const st = storyStats(s);
      const state = st.done >= st.total ? '讀完' : st.started ? `讀到第 ${st.ep + 1} 話` : '未開始';
      return `<button type="button" class="story-book" data-id="${escapeHtml(s.id)}">
        ${storyCoverHtml(s)}
        <span class="story-book-body">
          <strong lang="${escapeHtml(s.lang)}">${escapeHtml(s.title)}</strong>
          <span>${escapeHtml(s.titleZh)}</span>
          <span class="story-meta">${s.theme ? `${escapeHtml(s.theme)} · ` : ''}${st.total} 話 · ${state}</span>
          <span class="story-known">知識庫已有 ${st.pct}% 的字詞</span>
        </span>
      </button>`;
    }).join('')}</div>
  </section>`).join('');
}

// ── 系列頁 ──
function openStorySeries(id) {
  sr.id = id;
  switchView('storySeries');
}

function renderStorySeries() {
  const s = getStory(sr.id);
  if (!s) { switchView('story'); return; }
  const st = storyStats(s);
  const prog = getStoryProgress(s.id);
  $('#storySeriesHead').innerHTML = `<div class="story-series-title">
      <h1 class="view-title" lang="${escapeHtml(s.lang)}">${escapeHtml(s.title)}</h1>
      <p class="view-subtitle">${escapeHtml(s.titleZh)}${s.desc ? `・${escapeHtml(s.desc)}` : ''}</p>
    </div>
    <div class="story-series-stat"><strong>${st.done} / ${st.total}</strong><span>話讀完</span></div>
    <div class="story-series-stat"><strong class="is-known">${st.added}</strong><span>個字從這裡加卡</span></div>`;
  $('#storyEpisodes').innerHTML = s.eps.map((ep, i) => {
    const done = (prog.done || []).includes(i);
    const now = st.started && st.ep === i && st.done < st.total;
    const fresh = ep.words.filter(w => !findKnownCard(w, s.lang)).length;
    return `<button type="button" class="story-ep${now ? ' is-now' : done ? ' is-done' : ''}" data-ep="${i}">
      <span class="story-ep-num">${i + 1}</span>
      <span class="story-ep-body"><strong lang="${escapeHtml(s.lang)}">${escapeHtml(ep.title)}</strong><span>${escapeHtml(ep.titleZh)} · ${fresh ? `新字 ${fresh} 個` : '沒有新字'}</span></span>
      <span class="story-ep-state">${now ? '讀到這裡' : done ? '讀完' : '未讀'}</span>
    </button>`;
  }).join('');
}

async function removeStory() {
  const s = getStory(sr.id);
  if (!s || !confirm(`要刪除「${s.title}」整個系列嗎？刪掉就拿不回來。\n（從這裡加的卡片會留在知識庫）`)) return;
  stories = stories.filter(x => x.id !== s.id);
  saveStoriesLocal();
  switchView('story');
  await deleteCardFromNotion(storyCardId(s.id));
}

// ── 閱讀頁 ──
function isStoryReaderActive() {
  return !!$('#storyReaderView')?.classList.contains('active');
}

function currentStoryEp() {
  const s = getStory(sr.id);
  return s ? { s, ep: s.eps[sr.ep] } : { s: null, ep: null };
}

function openStoryEpisode(id, epIdx, mode = 'read') {
  const s = getStory(id);
  if (!s || !s.eps[epIdx]) return;
  stopStoryPlayback();
  Object.assign(sr, { id, ep: epIdx, mode, cur: 0, open: null, quiz: null });
  touchStoryProgress(id, { ep: epIdx });
  switchView('storyReader');
  window.scrollTo(0, 0);
}

function stopStoryPlayback() {
  sr.token++;
  sr.playing = false;
  stopSpeechPlayback();
}

function onEnterStoryReader() {
  if (!getStory(sr.id)) { switchView('story'); return; }
  setStoryMode(sr.mode);
}

function onLeaveStoryReader() {
  stopStoryPlayback();
  detachStoryShadowBar();
}

// 跟讀錄音列跟複習頁共用同一組元件，切到跟讀模式時整塊搬過來，離開再搬回去
function detachStoryShadowBar() {
  const bar = $('#shadowBar');
  if (bar.parentElement?.id !== 'storyShadowSlot') return;
  stopShadowRecording(true);
  $('#ratingContainer').before(bar);
}

function setStoryMode(mode) {
  stopStoryPlayback();
  sr.mode = mode;
  sr.open = null;
  if (mode === 'shadow') {
    $('#storyShadowSlot').appendChild($('#shadowBar'));
    resetShadowBar();
  } else {
    detachStoryShadowBar();
  }
  renderStoryReader();
}

function storyShadowCard() {
  const { s, ep } = currentStoryEp();
  if (!ep || sr.mode !== 'shadow' || !isStoryReaderActive()) return null;
  const L = ep.lines[sr.cur];
  return {
    id: `story:${s.id}:${sr.ep}:${sr.cur}`, word: storyPlain(L.t), meaning: L.zh, lang: s.lang, category: '', audioUrl: '',
    pronunciation: isJapaneseLang(s.lang) ? storyKana(L.t).replace(/[「」『』（）]/g, '') : '',
  };
}

const STORY_ICON_MARK = svgIcon('<path d="M6 3h12v18l-6-4-6 4z"/>');
const STORY_ICON_SPEAK = svgIcon('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>');

function renderStoryReader() {
  const { s, ep } = currentStoryEp();
  if (!ep) return;
  const view = $('#storyReaderView');
  const shadowMode = sr.mode === 'shadow';
  view.classList.toggle('is-shadow', shadowMode);
  $('#storyReaderSeries').textContent = `${s.title} · 第 ${sr.ep + 1} 話`;
  $('#storyReaderTitle').textContent = ep.title;
  $('#storyReaderSeries').lang = $('#storyReaderTitle').lang = s.lang;
  $('#storyFuriBtn').hidden = !isJapaneseLang(s.lang);
  $('#storyReadAllBtn').hidden = shadowMode;
  $('#storyReadAllBtn').textContent = sr.playing ? '停止朗讀' : '整篇朗讀';
  $('#storyAutoBtn').hidden = !shadowMode;
  $('#storyAutoBtn').setAttribute('aria-pressed', String(sr.auto));
  $('#storyModeBtn').textContent = shadowMode ? '回整篇閱讀' : '跟讀模式';
  $('#storyShadowBox').hidden = !shadowMode;
  $('#storyWords').hidden = !shadowMode;
  $('#storyEnd').hidden = shadowMode;
  renderStoryLines();
  renderStoryWords();
  renderStoryEnd();
}

function storyWordPanelHtml(s, ep) {
  const o = sr.open;
  if (o.type === 'src') {
    const from = ep.lines[o.line].from;
    const card = cards.find(c => c.id === from.id);
    return `<div class="story-panel" data-line="${o.line}">
      <div class="story-panel-main"><span class="story-panel-label">這句延伸自知識庫的句子</span>
        <strong lang="${escapeHtml(s.lang)}">${escapeHtml(card ? card.word : from.w)}</strong>
        <span>${card ? escapeHtml(card.meaning || '') : '這張卡片已經刪除'}</span></div>
      <div class="story-panel-actions">${card ? `<button type="button" class="vp-pill" data-act="goto" data-card="${escapeHtml(card.id)}">看卡片</button>` : ''}
        <button type="button" class="vp-pill" data-act="close">關閉</button></div>
    </div>`;
  }
  const w = storyWord(ep, o.wi);
  if (!w) return '';
  const known = findKnownCard(w, s.lang);
  const exact = isExactWordCard(known, w);
  const meaning = w.m || vpWordMeanings.get(`${s.lang}|${w.w}`) || '';
  return `<div class="story-panel" data-line="${o.line}">
    <div class="story-panel-main">
      <span><strong lang="${escapeHtml(s.lang)}">${escapeHtml(w.w)}</strong> ${w.r && w.r !== w.w ? `<span class="story-panel-kana">${escapeHtml(w.r)}</span>` : ''}</span>
      ${w.m || exact ? `<span>${escapeHtml(w.m || known.meaning || '')}</span>`
      : `<input type="text" class="form-input story-word-meaning" id="storyWordMeaning" aria-label="中文意思" value="${escapeHtml(meaning)}" placeholder="${o.failed ? '查不到，請自己填' : '查詢中…'}">`}
      <span class="story-panel-label">${exact ? '知識庫已有這個字' : known ? `知識庫的句子裡出現過：<span lang="${escapeHtml(s.lang)}">${escapeHtml(known.word)}</span>` : '知識庫還沒有這個字'}${w.m || exact ? '' : '。意思由 Google 翻譯，不對可以先改再加卡'}</span>
    </div>
    <div class="story-panel-actions">
      ${known ? `<button type="button" class="vp-pill" data-act="goto" data-card="${escapeHtml(known.id)}">看卡片</button>` : ''}
      ${exact ? '' : `<button type="button" class="video-load-btn" data-act="add" data-wi="${o.wi}">＋ 加卡（附這句當例句）</button>`}
      <button type="button" class="vp-ctrl" data-act="say" data-wi="${o.wi}" aria-label="播放發音">${STORY_ICON_SPEAK}</button>
      <button type="button" class="vp-pill" data-act="close">關閉</button>
    </div>
  </div>`;
}

function renderStoryLines() {
  const { s, ep } = currentStoryEp();
  if (!storyExtra.has(ep)) buildStoryExtra(s, ep);
  const extraState = storyExtra.get(ep).state;
  const used = ep.words.filter(w => findKnownCard(w, s.lang)).length;
  $('#storyLegend').innerHTML = `<span><span class="story-word known">知識庫已有</span> ${used} 個</span>
    <span><span class="story-word fresh">新字</span> ${ep.words.length - used} 個</span>
    <span class="story-legend-note">${{ loading: '其他字的字典載入中…（第一次約 17MB）', fail: '其他字的字典載入失敗，現在只能點有底色的字', ok: '每個字都能點，看意思、加卡' }[extraState]}。按書籤把整句存成卡片。閱讀不會改動卡片的 Level</span>`;
  renderStoryMarks();
  const shadowMode = sr.mode === 'shadow';
  const speakers = [...new Set(ep.lines.map(L => L.who).filter(Boolean))];
  const me = speakers.includes(s.hero) ? s.hero : speakers[speakers.length - 1];
  const lines = shadowMode ? ep.lines.slice(0, sr.cur + 1) : ep.lines;
  let html = lines.map((L, i) => {
    const active = (shadowMode || sr.playing) && i === sr.cur;
    const side = !L.who ? 'is-narration' : L.who === me ? 'is-me' : 'is-other';
    const panel = sr.open && sr.open.line === i ? storyWordPanelHtml(s, ep) : '';
    return `<div class="story-line ${side}${active ? ' is-cur' : ''}" data-line="${i}">
      <div class="story-line-btns">
        <button type="button" class="vp-ctrl story-say" data-say="${i}" aria-label="播放第 ${i + 1} 句">${STORY_ICON_SPEAK}</button>
        <button type="button" class="vp-ctrl story-mark-btn" data-mark="${i}" aria-label="書籤：把第 ${i + 1} 句存成卡片" aria-pressed="${!!storyLineCard(s, L)}">${STORY_ICON_MARK}</button>
      </div>
      <div class="story-line-body">
        ${L.who || L.from ? `<span class="story-who">${L.who ? `<span lang="${escapeHtml(s.lang)}">${escapeHtml(L.who)}</span>` : ''}${L.from ? `<button type="button" class="story-src" data-src="${i}">看原句</button>` : ''}</span>` : ''}
        <p class="story-t" lang="${escapeHtml(s.lang)}">${storyLineHtml(s, ep, i)}</p>
        <p class="story-zh" data-peek>${escapeHtml(L.zh)}</p>
      </div>
    </div>${panel}`;
  }).join('');
  if (shadowMode && ep.lines[sr.cur + 1]) {
    const next = ep.lines[sr.cur + 1];
    html += `<button type="button" class="story-guess" id="storyGuess">${next.who ? `想想看<span lang="${escapeHtml(s.lang)}">${escapeHtml(next.who)}</span>會怎麼說？點一下顯示` : '點一下看接下來怎麼了'}</button>`;
  }
  $('#storyLines').innerHTML = html;
  $('#storyShadowPos').textContent = `第 ${sr.cur + 1} / ${ep.lines.length} 句`;
  $('#storyShadowPrev').disabled = sr.cur === 0;
  $('#storyShadowNext').textContent = sr.cur + 1 < ep.lines.length ? '下一句' : '讀完了';
  $('#storyShadowBar').style.width = `${Math.round((sr.cur + 1) / ep.lines.length * 100)}%`;
}

function storyWordRowHtml(s, w, wi) {
  const known = findKnownCard(w, s.lang);
  return `<div class="story-word-row ${known ? 'known' : 'fresh'}">
    <span class="story-word-info"><span><strong lang="${escapeHtml(s.lang)}">${escapeHtml(w.w)}</strong> <span class="story-panel-kana">${w.r && w.r !== w.w ? escapeHtml(w.r) : ''}</span></span><span>${escapeHtml(w.m)}</span></span>
    ${known ? '<span class="story-known">已有</span>' : `<button type="button" class="vp-pill" data-act="add" data-wi="${wi}">＋ 加卡</button>`}
  </div>`;
}

function renderStoryWords() {
  const { s, ep } = currentStoryEp();
  const rows = ep.words.map((w, wi) => ({ known: !!findKnownCard(w, s.lang), html: storyWordRowHtml(s, w, wi) }));
  const fresh = rows.filter(r => !r.known), known = rows.filter(r => r.known);
  const wasOpen = $('#storyWords details')?.open;
  $('#storyWords').innerHTML = `<h2>這一話的字詞</h2>
    ${fresh.length ? fresh.map(r => r.html).join('') : '<p class="story-meta">這一話沒有新字</p>'}
    ${known.length ? `<details${wasOpen ? ' open' : ''}><summary>知識庫已有 ${known.length} 個</summary>${known.map(r => r.html).join('')}</details>` : ''}
    <p class="story-meta">跟讀只當練習，不會改動卡片的 Level。</p>`;
}

// 加卡。例句帶這個字出現的那一句：原文、讀音、中文
async function addStoryWord(wi, lineIdx, { silent = false } = {}) {
  const { s, ep } = currentStoryEp();
  const w = storyWord(ep, wi);
  if (!w || isExactWordCard(findKnownCard(w, s.lang), w)) return false;
  const meaning = w.m || vpWordMeanings.get(`${s.lang}|${w.w}`) || '';
  let L = ep.lines[lineIdx];
  const has = x => x && storySurfaces(w).some(f => findStoryWord(storyPlain(x.t), f, s.lang) >= 0);
  if (!has(L)) L = ep.lines.find(has);
  const example = L ? [storyPlain(L.t), isJapaneseLang(s.lang) ? storyKana(L.t) : '', L.zh].filter(Boolean).join('\n') : '';
  const card = {
    id: generateId(), word: w.w, pronunciation: w.r && w.r !== w.w ? w.r : '', meaning,
    example: `${example}\n\n${storySource(s, sr.ep)}`.trim(),
    category: STORY_CARD_TAG, audioUrl: '', imageUrl: '', lang: s.lang,
    level: 0, nextReview: getToday(), createdAt: Date.now(), reviewCount: 0,
  };
  cards.push(card);
  saveCardsToLocal();
  const ok = await saveCardToNotion(card, { silent: true });
  if (!ok) {
    // 雲端是正本，只留在本機下次同步就會消失，乾脆撤回
    cards = cards.filter(c => c.id !== card.id);
    saveCardsToLocal();
    if (!silent) showToast('加卡失敗，請確認連線後再按一次');
  } else if (!silent) {
    showToast(`已加卡：${w.w}`);
  }
  if (isStoryReaderActive()) renderStoryReader();
  return ok;
}

// 字詞表以外的字：讀音和中文點了才查
async function lookupStoryWord(wi) {
  const { s, ep } = currentStoryEp();
  const w = storyWord(ep, wi);
  if (!w || w.m) return;
  const isOpen = () => sr.open?.wi === wi && currentStoryEp().ep === ep;
  const key = `${s.lang}|${w.w}`;
  if (w.r === undefined) {
    w.r = isJapaneseLang(s.lang) ? await japaneseReading(w.w) : '';
    if (w.r && isOpen()) renderStoryLines();
  }
  if (vpWordMeanings.get(key) || isExactWordCard(findKnownCard(w, s.lang), w)) return;
  const zh = (await gtxTranslate(w.w, String(s.lang).split('-')[0]) || '').trim();
  if (zh && !vpWordMeanings.get(key)) vpWordMeanings.set(key, zh);
  if (!isOpen()) return;
  sr.open.failed = !zh;
  // 只補這一格：整塊重畫會蓋掉使用者已經在打的字
  const input = $('#storyWordMeaning');
  if (!input) return;
  if (!input.value) input.value = zh;
  input.placeholder = zh ? '中文意思' : '查不到，請自己填';
}

// ── 書籤＝整句存成卡片 ──
// 不另外記書籤：知識庫有這一句的卡片就是有書籤，卡片刪了書籤也跟著消失
function storySource(s, epIdx) {
  return `出自故事「${s.title}」第 ${epIdx + 1} 話`;
}

function isStorySentenceCard(c) {
  const example = String(c.example || ''), tags = getCardTags(c);
  return (example.startsWith('出自故事「') && tags.includes(STORY_CARD_TAG)) || (example.startsWith('出自遊戲「') && tags.includes(GAME_CARD_TAG));
}

function storyLineCard(s, L) {
  const text = storyPlain(L.t);
  return cards.find(c => c.word === text && !isMetaCard(c) && getLangCode(c.lang) === getLangCode(s.lang)) || null;
}

async function toggleStoryBookmark(i) {
  const { s, ep } = currentStoryEp();
  const L = ep.lines[i];
  const fields = {
    word: storyPlain(L.t), meaning: L.zh, example: storySource(s, sr.ep), category: STORY_CARD_TAG,
    pronunciation: isJapaneseLang(s.lang) ? storyKana(L.t).replace(/[「」『』（）]/g, '') : '',
  };
  const redraw = () => { if (isStoryReaderActive()) renderStoryLines(); };
  const old = storyLineCard(s, L);
  if (old) {
    // 複習過或改過的卡片不刪：刪掉就連學習進度一起沒了
    const untouched = !old.level && !old.reviewCount && !old.imageUrl && !old.audioUrl
      && Object.keys(fields).every(k => (old[k] || '') === fields[k]);
    if (!untouched) {
      showToast('這張卡片複習過或改過，留在知識庫；真的不要的話請到知識庫刪除');
      return;
    }
    cards = cards.filter(c => c.id !== old.id);
    saveCardsToLocal();
    if (isCardHabitLinked(old.id)) setCardHabitLink(old, false);
    deleteCardFromNotion(old.id);
    showToast('已移除書籤，卡片也一併刪除');
    redraw();
    return;
  }
  const card = {
    id: generateId(), ...fields, audioUrl: '', imageUrl: '', lang: s.lang,
    level: 0, nextReview: getToday(), createdAt: Date.now(), reviewCount: 0,
  };
  cards.push(card);
  saveCardsToLocal();
  redraw();
  const ok = await saveCardToNotion(card, { silent: true });
  if (!ok) {
    cards = cards.filter(c => c.id !== card.id);
    saveCardsToLocal();
    redraw();
  }
  showToast(ok ? '已加書籤，整句存成卡片' : '存卡片失敗，請確認連線後再按一次');
}

// 這個系列存過的句子和字，照話數、句子順序排
function storyMarks(s) {
  const at = new Map();
  s.eps.forEach((ep, e) => ep.lines.forEach((L, i) => {
    const key = storyPlain(L.t);
    if (!at.has(key)) at.set(key, []);
    at.get(key).push({ e, i });
  }));
  const out = [];
  cards.forEach(c => {
    if (isMetaCard(c) || getLangCode(c.lang) !== getLangCode(s.lang)) return;
    const example = String(c.example || '');
    const src = example.includes(`出自故事「${s.title}」第 `) ? Number(example.split(`出自故事「${s.title}」第 `)[1].match(/^\d+/)?.[0]) - 1 : -1;
    const spots = at.get(c.word) || (src >= 0 && at.get(example.split('\n')[0])) || [];
    const spot = spots.find(x => x.e === src) || spots[0];
    if (spot || s.eps[src]) out.push({ card: c, e: spot ? spot.e : src, i: spot ? spot.i : -1 });
  });
  return out.sort((a, b) => a.e - b.e || a.i - b.i);
}

function renderStoryMarks() {
  const { s } = currentStoryEp();
  const marks = storyMarks(s);
  const btn = $('#storyMarksBtn'), box = $('#storyMarks');
  btn.textContent = `書籤 ${marks.length}`;
  btn.setAttribute('aria-pressed', String(sr.marks));
  box.hidden = !sr.marks;
  if (!sr.marks) return;
  box.innerHTML = `<div class="vp-marks-head"><h2>這個故事存過的句子和字</h2><span>點一下回到那一句</span></div>
    ${marks.map(m => `<button type="button" class="vp-mark-row" data-card="${escapeHtml(m.card.id)}" data-ep="${m.e}" data-line="${m.i}">
      <span class="vp-mark-time">第 ${m.e + 1} 話</span>
      <span class="vp-mark-text"><span lang="${escapeHtml(s.lang)}">${escapeHtml(m.card.word)}</span>　${escapeHtml(m.card.meaning || '')}</span>
    </button>`).join('') || '<p class="vp-marks-empty">還沒有。按句子旁邊的書籤存整句，或點句子裡的字加卡。</p>'}`;
}

function onStoryMarkClick(e) {
  const b = e.target.closest('.vp-mark-row');
  if (!b) return;
  const ep = Number(b.dataset.ep), line = Number(b.dataset.line);
  if (line < 0) { gotoStoryCard(b.dataset.card); return; }
  sr.marks = false;
  if (ep !== sr.ep || sr.mode !== 'read') openStoryEpisode(sr.id, ep);
  else renderStoryLines();
  const row = $(`#storyLines .story-line[data-line="${line}"]`);
  row?.scrollIntoView({ block: 'center' });
  row?.classList.add('is-cur');
}

// ── 朗讀、跟讀 ──
function storySpeakLine(i, btn) {
  const { s, ep } = currentStoryEp();
  stopStoryPlayback();
  speakText(storyPlain(ep.lines[i].t), getLangCode(s.lang), btn);
}

async function toggleStoryReadAll() {
  if (sr.playing) {
    stopStoryPlayback();
    renderStoryReader();
    return;
  }
  stopStoryPlayback();
  const token = sr.token;
  const alive = () => token === sr.token && isStoryReaderActive();
  const { s, ep } = currentStoryEp();
  sr.playing = true;
  for (let i = 0; i < ep.lines.length && alive(); i++) {
    sr.cur = i;
    renderStoryReader();
    scrollStoryToCurrent();
    await speakAndWait(storyPlain(ep.lines[i].t), getLangCode(s.lang), alive);
    await sleepWhile(350, alive);
  }
  if (token !== sr.token) return;
  sr.playing = false;
  if (isStoryReaderActive()) renderStoryReader();
}

function scrollStoryToCurrent() {
  $('#storyLines .is-cur')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function goStoryShadow(i) {
  const { s, ep } = currentStoryEp();
  if (i < 0) return;
  if (i >= ep.lines.length) {
    setStoryMode('read');
    $('#storyEnd').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  stopStoryPlayback();
  const token = sr.token;
  const alive = () => token === sr.token && isStoryReaderActive() && sr.mode === 'shadow';
  sr.cur = i;
  sr.open = null;
  resetShadowBar();
  renderStoryLines();
  scrollStoryToCurrent();
  const text = storyPlain(ep.lines[i].t);
  await speakAndWait(text, getLangCode(s.lang), alive);
  if (!alive() || !sr.auto) return;
  // 留跟說的時間；正在錄音就等他錄完
  await sleepWhile(2000 + text.length * 180, alive);
  while (alive() && (shadow.recorder || shadow.opening || shadow.listening || shadow.evaluating)) await sleepWhile(500, alive);
  // 這句錄過音就停在這裡：要聽自己的、看分數、重錄，跳下一句會把錄音清掉。按「下一句」再接著自動播
  if (shadow.blobUrl || shadow.result) return;
  if (alive() && sr.auto && sr.cur + 1 < ep.lines.length) goStoryShadow(sr.cur + 1);
}

// ── 讀完、小測驗 ──
function markStoryEpDone() {
  const prog = getStoryProgress(sr.id);
  touchStoryProgress(sr.id, { done: [...new Set([...(prog.done || []), sr.ep])].sort((a, b) => a - b) });
}

function finishStoryEpisode() {
  const s = getStory(sr.id);
  markStoryEpDone();
  if (sr.ep + 1 < s.eps.length) openStoryEpisode(s.id, sr.ep + 1);
  else {
    showToast('整個系列讀完了！');
    openStorySeries(s.id);
  }
}

function startStoryQuiz() {
  const { s, ep } = currentStoryEp();
  stopStoryPlayback();
  markStoryEpDone();
  const idx = ep.words.map((w, wi) => wi);
  const fresh = shuffleArray(idx.filter(wi => !findKnownCard(ep.words[wi], s.lang)));
  const known = shuffleArray(idx.filter(wi => !fresh.includes(wi)));
  const meanings = [...new Set(s.eps.flatMap(e => e.words.map(w => w.m)))];
  sr.quiz = {
    i: 0, picked: null, wrong: [], added: false,
    qs: [...fresh, ...known].slice(0, STORY_QUIZ_COUNT).map(wi => {
      const right = ep.words[wi].m;
      return { wi, right, opts: shuffleArray([right, ...shuffleArray(meanings.filter(m => m !== right)).slice(0, 3)]) };
    }),
  };
  renderStoryEnd();
}

function renderStoryEnd() {
  const { s, ep } = currentStoryEp();
  const box = $('#storyEnd');
  const isLast = sr.ep + 1 >= s.eps.length;
  const nextBtn = cls => `<button type="button" class="${cls}" data-act="next">${isLast ? '讀完這個系列' : '直接下一話'}</button>`;
  const q = sr.quiz;
  if (!q) {
    box.innerHTML = `<div class="story-end-text"><strong>讀完了？可以做小測驗</strong><span>題目從這一話的新字出；答錯的字會列出來，由你勾選要不要加卡</span></div>
      <div class="story-panel-actions">${nextBtn('vp-btn-ghost')}<button type="button" class="video-load-btn" data-act="quiz">開始測驗</button></div>`;
    return;
  }
  if (q.i < q.qs.length) {
    const cur = q.qs[q.i];
    const w = ep.words[cur.wi];
    box.innerHTML = `<div class="story-end-text"><span>第 ${q.i + 1} / ${q.qs.length} 題：這個字是什麼意思？</span>
        <span class="story-quiz-word" lang="${escapeHtml(s.lang)}">${escapeHtml(w.w)}</span></div>
      <div class="story-quiz-opts">${cur.opts.map((m, k) => {
        const cls = q.picked === null ? '' : m === cur.right ? ' is-right' : k === q.picked ? ' is-wrong' : '';
        const mark = cls === ' is-right' ? '○ ' : cls === ' is-wrong' ? '✗ ' : '';
        return `<button type="button" class="story-quiz-opt${cls}" data-opt="${k}"${q.picked === null ? '' : ' disabled'}>${mark}${escapeHtml(m)}</button>`;
      }).join('')}</div>
      ${q.picked === null ? '' : `<div class="story-panel-actions"><button type="button" class="video-load-btn" data-act="quiz-next">${q.i + 1 < q.qs.length ? '下一題' : '看結果'}</button></div>`}`;
    return;
  }
  const addable = q.wrong.filter(wi => !findKnownCard(ep.words[wi], s.lang));
  box.innerHTML = `<div class="story-end-text"><strong>答對 ${q.qs.length - q.wrong.length} / ${q.qs.length} 題</strong>
      ${q.wrong.length ? `<span>答錯的字${addable.length ? '，勾選要加卡的：' : '都已經在知識庫了：'}</span>` : '<span>這一話的新字都記住了</span>'}</div>
    ${q.wrong.map(wi => {
      const w = ep.words[wi];
      const can = addable.includes(wi);
      return `<label class="story-quiz-pick">${can ? `<input type="checkbox" value="${wi}">` : ''}<strong lang="${escapeHtml(s.lang)}">${escapeHtml(w.w)}</strong><span>${escapeHtml(w.r && w.r !== w.w ? `${w.r}　` : '')}${escapeHtml(w.m)}</span>${can ? '' : '<span class="story-known">已有</span>'}</label>`;
    }).join('')}
    <div class="story-panel-actions">${addable.length ? '<button type="button" class="video-load-btn" data-act="quiz-add">把勾選的加卡</button>' : ''}${nextBtn(addable.length ? 'vp-btn-ghost' : 'video-load-btn')}</div>`;
}

async function onStoryEndClick(e) {
  const btn = e.target.closest('button');
  if (!btn) return;
  const q = sr.quiz;
  if (btn.dataset.opt !== undefined && q && q.picked === null) {
    const cur = q.qs[q.i];
    q.picked = Number(btn.dataset.opt);
    if (cur.opts[q.picked] !== cur.right) q.wrong.push(cur.wi);
    renderStoryEnd();
    return;
  }
  switch (btn.dataset.act) {
    case 'next': finishStoryEpisode(); break;
    case 'quiz': startStoryQuiz(); break;
    case 'quiz-next': q.i++; q.picked = null; renderStoryEnd(); break;
    case 'quiz-add': {
      const picks = [...$('#storyEnd').querySelectorAll('input:checked')].map(x => Number(x.value));
      if (!picks.length) { showToast('先勾選要加卡的字'); return; }
      btn.disabled = true;
      const { id, ep } = sr;
      let ok = 0;
      for (const wi of picks) {
        if (sr.id !== id || sr.ep !== ep) break; // 存到一半換話了，字的編號就對不上
        if (await addStoryWord(wi, -1, { silent: true })) ok++;
      }
      showToast(ok === picks.length ? `已加 ${ok} 張卡` : `加了 ${ok} 張，${picks.length - ok} 張失敗，請再按一次`);
      break;
    }
  }
}

function refreshStoryViews() {
  renderTodayScene();
  if ($('#storyView')?.classList.contains('active')) renderStoryShelf();
  if ($('#storySeriesView')?.classList.contains('active')) renderStorySeries();
}

function gotoStoryCard(id) {
  const card = cards.find(c => c.id === id);
  if (!card) { showToast('找不到這張卡，可能已經刪除'); return; }
  if (currentLangFilter !== 'all' && getLangLabel(card.lang) !== currentLangFilter) setLangFilter(getLangLabel(card.lang));
  switchView('library');
  jumpToLibraryCard(id);
}

function initStory() {
  loadStoriesFromLocal();
  const onContinue = e => {
    const b = e.target.closest('.story-continue-btn');
    if (b) openStoryEpisode(b.dataset.id, Number(b.dataset.ep));
  };
  $('#storyContinue').addEventListener('click', onContinue);
  $('#todayScene').addEventListener('click', onContinue);
  // 從遊戲按上一頁回來時，瀏覽器會直接拿舊畫面，要重畫一次才看得到新進度
  window.addEventListener('pageshow', e => { if (e.persisted) refreshStoryViews(); });
  $('#storyShelf').addEventListener('click', e => {
    const b = e.target.closest('.story-book');
    if (b) openStorySeries(b.dataset.id);
  });
  $('#storySeriesBack').addEventListener('click', () => switchView('story'));
  $('#storyRemoveBtn').addEventListener('click', removeStory);
  $('#storyEpisodes').addEventListener('click', e => {
    const b = e.target.closest('.story-ep');
    if (b) openStoryEpisode(sr.id, Number(b.dataset.ep));
  });

  $('#storyReaderBack').addEventListener('click', () => openStorySeries(sr.id));
  const view = $('#storyReaderView');
  // 按鈕、localStorage 鍵、view 上的 class、預設開不開；class 代表「開」還是「關」由 onClass 決定
  [['#storyFuriBtn', 'crystal_story_furi', 'no-furi', true], ['#storyZhBtn', 'crystal_story_zh', 'no-zh', true], ['#storyHideBtn', 'crystal_story_hide', 'hide-zh', false]]
    .forEach(([sel, key, cls, isShowToggle]) => {
      const btn = $(sel);
      const apply = on => {
        btn.setAttribute('aria-pressed', String(on));
        view.classList.toggle(cls, isShowToggle ? !on : on);
      };
      const saved = localStorage.getItem(key);
      apply(saved === null ? isShowToggle : saved === '1');
      btn.addEventListener('click', () => {
        const on = btn.getAttribute('aria-pressed') !== 'true';
        localStorage.setItem(key, on ? '1' : '0');
        apply(on);
      });
    });
  $('#storyReadAllBtn').addEventListener('click', toggleStoryReadAll);
  $('#storyMarksBtn').addEventListener('click', () => { sr.marks = !sr.marks; renderStoryMarks(); });
  $('#storyMarks').addEventListener('click', onStoryMarkClick);
  $('#storyModeBtn').addEventListener('click', () => {
    if (sr.mode === 'shadow') { setStoryMode('read'); return; }
    setStoryMode('shadow');
    goStoryShadow(0);
  });
  $('#storyAutoBtn').addEventListener('click', () => {
    sr.auto = !sr.auto;
    $('#storyAutoBtn').setAttribute('aria-pressed', String(sr.auto));
    if (sr.auto) goStoryShadow(sr.cur);
  });
  $('#storyShadowPrev').addEventListener('click', () => goStoryShadow(sr.cur - 1));
  $('#storyShadowNext').addEventListener('click', () => goStoryShadow(sr.cur + 1));
  $('#storyEnd').addEventListener('click', onStoryEndClick);
  $('#storyWords').addEventListener('click', e => {
    const b = e.target.closest('[data-act="add"]');
    if (b) { b.disabled = true; addStoryWord(Number(b.dataset.wi), -1); }
  });

  const lines = $('#storyLines');
  const openWord = el => {
    const line = Number(el.dataset.line), wi = el.dataset.wi;
    const same = sr.open && sr.open.type === 'word' && sr.open.line === line && sr.open.wi === wi;
    sr.open = same ? null : { type: 'word', line, wi };
    renderStoryLines();
    if (!same) lookupStoryWord(wi);
  };
  lines.addEventListener('click', e => {
    const word = e.target.closest('.story-word');
    if (word) { openWord(word); return; }
    const btn = e.target.closest('button');
    if (!btn) {
      e.target.closest('[data-peek]')?.classList.toggle('peek');
      return;
    }
    if (btn.id === 'storyGuess') { goStoryShadow(sr.cur + 1); return; }
    if (btn.dataset.say !== undefined) { storySpeakLine(Number(btn.dataset.say), btn); return; }
    if (btn.dataset.mark !== undefined) { btn.disabled = true; toggleStoryBookmark(Number(btn.dataset.mark)).finally(() => { btn.disabled = false; }); return; }
    if (btn.dataset.src !== undefined) {
      const line = Number(btn.dataset.src);
      sr.open = sr.open && sr.open.type === 'src' && sr.open.line === line ? null : { type: 'src', line };
      renderStoryLines();
      return;
    }
    const { s, ep } = currentStoryEp();
    switch (btn.dataset.act) {
      case 'close': sr.open = null; renderStoryLines(); break;
      case 'goto': gotoStoryCard(btn.dataset.card); break;
      case 'say': stopStoryPlayback(); speakText(storyWord(ep, btn.dataset.wi).w, getLangCode(s.lang), btn); break;
      case 'add':
        if ($('#storyWordMeaning') && !$('#storyWordMeaning').value.trim()) { showToast('請先填中文意思'); break; }
        btn.disabled = true;
        addStoryWord(btn.dataset.wi, sr.open.line);
        break;
    }
  });
  // 改過的意思先記著，畫面重畫也不會不見
  lines.addEventListener('input', e => {
    if (e.target.id !== 'storyWordMeaning') return;
    const { s, ep } = currentStoryEp();
    const w = storyWord(ep, sr.open?.wi);
    if (w) vpWordMeanings.set(`${s.lang}|${w.w}`, e.target.value.trim());
  });
  lines.addEventListener('keydown', e => {
    const word = e.target.closest('.story-word');
    if (!word || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    openWord(word);
  });
}
