/* 台灣國定假日：習慣追蹤、卡片打卡紀錄的日期列用。
   2026、2027 直接寫在這裡（來源是人事行政總處的辦公日曆，整理自 github.com/ruyut/TaiwanCalendar），離線也看得到。
   之後的年份第一次用到時才下載，存在 localStorage；下載不到就先當作沒有假日，下次打開再試。
   Holidays.get('2026-10-10') → { name: '國慶日', short: '國慶' } 或 null */
window.Holidays = (() => {
  const DATA = {
    2026: {
      '0101': '開國紀念日', '0215': '小年夜', '0216': '農曆除夕', '0217': '春節',
      '0218': '春節', '0219': '春節', '0220': '補假', '0227': '補假',
      '0228': '和平紀念日', '0403': '補假', '0404': '兒童節', '0405': '清明節',
      '0406': '補假', '0501': '勞動節', '0619': '端午節', '0925': '中秋節',
      '0928': '孔子誕辰紀念日/教師節', '1009': '補假', '1010': '國慶日', '1025': '臺灣光復暨金門古寧頭大捷紀念日',
      '1026': '補假', '1225': '行憲紀念日',
    },
    2027: {
      '0101': '開國紀念日', '0204': '小年夜', '0205': '農曆除夕', '0206': '春節',
      '0207': '春節', '0208': '春節', '0209': '補假', '0210': '補假',
      '0228': '和平紀念日', '0301': '補假', '0404': '兒童節', '0405': '清明節',
      '0406': '補假', '0430': '補假', '0501': '勞動節', '0609': '端午節',
      '0915': '中秋節', '0928': '孔子誕辰紀念日/教師節', '1010': '國慶日', '1011': '補假',
      '1025': '臺灣光復暨金門古寧頭大捷紀念日', '1224': '補假', '1225': '行憲紀念日', '1231': '補假',
    },
  };
  // [原始名稱裡有這幾個字, 日期下面的短名, 完整名稱（不寫就用原始名稱）]
  const SHORT = [['開國', '元旦', '元旦'], ['小年夜', '小年夜'], ['除夕', '除夕'], ['春節', '春節'], ['補假', '補假'], ['和平', '228', '228 和平紀念日'],
    ['兒童節及', '兒童', '兒童節、清明節'], ['兒童', '兒童'], ['清明', '清明'], ['勞動', '勞動'], ['端午', '端午'], ['中秋', '中秋'],
    ['孔子', '教師', '教師節'], ['國慶', '國慶'], ['光復', '光復', '臺灣光復節'], ['行憲', '行憲']];
  const KEY = 'crystal_holidays_', tried = new Set();
  const valid = d => d && typeof d === 'object' && Object.keys(d).length > 0;

  function year(y, onReady) {
    if (DATA[y]) return DATA[y];
    try { const saved = JSON.parse(localStorage.getItem(KEY + y)); if (valid(saved)) return DATA[y] = saved; } catch { /* 壞掉就重新下載 */ }
    if (!tried.has(y)) {
      tried.add(y);
      fetch(`https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/data/${y}.json`).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(list => {
        const d = {};
        list.forEach(x => { if (x.isHoliday && x.description && /^\d{8}$/.test(x.date)) d[x.date.slice(4)] = String(x.description); });
        if (!valid(d)) return;
        DATA[y] = d;
        try { localStorage.setItem(KEY + y, JSON.stringify(d)); } catch { /* 存不下就每次下載 */ }
        onReady?.();
      }).catch(e => console.warn('假日資料下載失敗:', y, e));
    }
    return null;
  }

  // onReady：那一年要下載時，下載好之後呼叫一次，讓畫面重畫
  function get(dateKey, onReady) {
    const raw = year(dateKey.slice(0, 4), onReady)?.[dateKey.slice(5, 7) + dateKey.slice(8, 10)];
    if (!raw) return null;
    const hit = SHORT.find(s => raw.includes(s[0]));
    return { name: hit?.[2] || raw, short: hit?.[1] || raw.slice(0, 2) };
  }
  return { get };
})();
