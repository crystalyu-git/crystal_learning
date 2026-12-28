// 日文密室逃脫：物品圖示。名稱 → SVG，新房間有新物品就在 ICONS 加一筆；顏色跟房間裡的實物一樣
const ICON=(()=>{
const L='#2c2548',key=(c,d)=>`<g transform="rotate(-45 24 24)"><path d="M21 21h23v6h-4v5h-5v-5h-3v4h-5v-4h-6z" fill="${c}"/><circle cx="13" cy="24" r="10" fill="${c}"/><circle cx="11" cy="24" r="3.6" fill="#fff7ea"/>${d||''}</g>`;
const ICONS={
'アイス':'<path d="M15 24l9 20 9-20z" fill="#e0a24e"/><path d="M12 25c-4-19 28-19 24 0-3 4-6 0-8 1s-5 3-8 0-5 2-8-1z" fill="#f3b7c6"/><path d="M20 31l7 5M28 30l-6 6" fill="none"/>',
'雑誌':'<path d="M10 5h28v38H10z" fill="#3a76c4"/><path d="M15 11h18" stroke="#fff" stroke-width="4"/><circle cx="24" cy="27" r="8" fill="#ffd35c"/><path d="M15 5v38" fill="none"/>',
'新聞':'<path d="M6 9h36v31H6z" fill="#f4f0e4"/><path d="M11 15h16" stroke-width="4"/><path d="M11 23h12v11H11z" fill="#b9c2d3"/><path d="M28 23h9M28 28h9M28 34h9M32 15h5" fill="none"/>',
'ビール':'<path d="M13 8h22l2 5v26l-3 5H14l-3-5V13z" fill="#ffd35c"/><path d="M11 14h26M11 38h26" fill="none"/><path d="M16 19h16v13H16z" fill="#fff"/><path d="M20 25h8" fill="none"/>',
'お茶':'<path d="M19 4h10v7H19z" fill="#fff"/><path d="M19 11h10l5 7v26H14V18z" fill="#5aa86a"/><path d="M14 23h20v12H14z" fill="#fff"/><path d="M20 31c0-5 4-6 8-6 0 5-3 7-8 6z" fill="#3f9160"/>',
'マフラー':'<path d="M27 21l10 20-8 3-10-21z" fill="#b93a29"/><path d="M19 22l-4 21 9 1 4-20z" fill="#d8503d"/><path d="M7 14c0-6 34-6 34 0 0 11-34 11-34 0z" fill="#d8503d"/><path d="M13 13c4 3 18 3 22 0M17 37l6 1M31 38l5-2" fill="none"/>',
'コート':'<path d="M18 6l-9 5-5 21 7 2 2-9-1 18h24l-1-18 2 9 7-2-5-21-9-5-6 6z" fill="#3a5f9c"/><path d="M18 6l6 13 6-13M24 19v24" fill="none"/><path d="M28 26h.1M28 33h.1" stroke-width="3.6"/>',
'小さい鍵':`<g transform="translate(5 5) scale(.8)">${key('#c98a4b')}</g>`,'日記の鍵':key('#d87a9a','<path d="M13 15.5v3" stroke="#fff7ea"/>'),'金の鍵':key('#f0b72f'),'銀の鍵':key('#b9c2d3'),
'鍵の入った氷':`<path d="M24 4l18 9v21l-18 10L6 34V13z" fill="#bfe6f7"/><path d="M6 13l18 9 18-9M24 22v22" fill="none" stroke="#7fb9d6"/><g transform="translate(11 13) scale(.54)">${key('#c98a4b')}</g><path d="M24 4l18 9v21l-18 10L6 34V13z" fill="none"/>`,
'電池':['7','26'].map(x=>`<g transform="translate(${x} 0)"><path d="M4 6h7v5H4z" fill="#b9c2d3"/><path d="M0 11h15v31H0z" fill="#3f9160"/><path d="M0 11h15v9H0z" fill="#e0a21b"/><path d="M7.500 26v8M3.500 30h8" stroke="#fff7ea"/></g>`).join(''),
'冷たいお茶':'<path d="M9 14h30l-3 25q-1 5-6 5H18q-5 0-6-5z" fill="#e9dcc3"/><ellipse cx="24" cy="14" rx="15" ry="5" fill="#8fae4a"/><path d="M13 26h22" stroke="#3a76c4" fill="none"/>',
'リモコン':'<rect x="14" y="3" width="20" height="42" rx="5" fill="#fff"/><rect x="18" y="8" width="12" height="9" rx="1.500" fill="#9dc7b4"/><path d="M20 24h.1M28 24h.1M20 31h.1M28 31h.1M20 38h.1M28 38h.1" stroke-width="4.600"/><path d="M20 24h.1" stroke="#d8503d" stroke-width="4.600"/>',
'魚':'<path d="M31 24l13-10v20z" fill="#3a76c4"/><path d="M4 24c7-14 23-14 30 0-7 14-23 14-30 0z" fill="#6fa3dc"/><path d="M19 16c3 5 3 11 0 16" fill="none"/><path d="M11.500 22h.1" stroke-width="4.200"/>',
'チーズ':'<path d="M4 25L32 9q11 2 12 14v18H4z" fill="#ffd35c"/><path d="M4 25h40" fill="none"/><circle cx="14" cy="33" r="3.500" fill="#e0a21b"/><circle cx="28" cy="35" r="3" fill="#e0a21b"/><circle cx="36" cy="30" r="2.500" fill="#e0a21b"/>',
'卵':'<path d="M24 5c9 0 15 14 15 23a15 15 0 0 1-30 0C9 19 15 5 24 5z" fill="#f6dcc0"/><path d="M17 20c1-4 3-6 5-7" stroke="#fff" fill="none"/>',
'牛乳':'<path d="M13 17l5-10h12l5 10v27H13z" fill="#fff"/><path d="M18 3h12v5H18z" fill="#3a76c4"/><path d="M13 17h22v0M13 26h22v11H13z" fill="#8cb8ea"/>',
'電球':'<path d="M24 4a14 14 0 0 1 8 25q-2 2-2 5H18q0-3-2-5a14 14 0 0 1 8-25z" fill="#8fb4ff"/><path d="M18 34h12v7q-6 6-12 0z" fill="#b9c2d3"/><path d="M18 38h12M20 20l4 4 4-4M24 24v10" fill="none"/>',
'千円札':'<rect x="3" y="12" width="42" height="24" rx="2" fill="#a9c9b4"/><circle cx="33" cy="24" r="6.500" fill="#e9f3ea"/><text x="16" y="28.500" text-anchor="middle" font-size="11" font-weight="700" fill="#2c2548" stroke="none" font-family="sans-serif">1000</text>',
'百円玉':'<circle cx="24" cy="24" r="19" fill="#d5dae2"/><circle cx="24" cy="24" r="14.500" fill="none" stroke-width="1.600"/><text x="24" y="29.5" text-anchor="middle" font-size="14" font-weight="700" fill="#2c2548" stroke="none" font-family="sans-serif">100</text>','五百円玉':'<circle cx="24" cy="24" r="19" fill="#f0d27a"/><circle cx="24" cy="24" r="14.500" fill="none" stroke-width="1.600"/><text x="24" y="29.5" text-anchor="middle" font-size="14" font-weight="700" fill="#2c2548" stroke="none" font-family="sans-serif">500</text>',
'カード':'<rect x="4" y="11" width="40" height="27" rx="5" fill="#f0b72f"/><path d="M4 18h40" stroke-width="5"/><path d="M11 30h12" fill="none"/>','汚れたカード':'<rect x="4" y="11" width="40" height="27" rx="5" fill="#f0b72f"/><path d="M4 18h40" stroke-width="5"/><path d="M11 30h12" fill="none"/><path d="M24 22c7-5 16 1 13 8-2 6-9 3-12 7-4 3-9-2-6-7 1-3 2-6 5-8z" fill="#7a5a44"/>',
'洗剤':'<path d="M10 14h28v30H10z" fill="#3a76c4"/><path d="M10 14l4-9h20l4 9z" fill="#8cb8ea"/><circle cx="24" cy="29" r="9" fill="#fff"/><path d="M20 31q4 4 8 0M21 26h.1M27 26h.1" fill="none"/>',
'おにぎり':'<path d="M24 5c4 0 6 3 8 7l10 19c3 6 0 11-6 11H12c-6 0-9-5-6-11l10-19c2-4 4-7 8-7z" fill="#fff"/><path d="M15 27h18v15H15z" fill="#22332c"/>',
'飲み物':'<path d="M19 4h10v7l4 6v24q0 4-4 4H19q-4 0-4-4V17l4-6z" fill="#5aa86a"/><path d="M19 4h10v6H19z" fill="#fff"/><path d="M15 23h18v11H15z" fill="#fff"/>',
'お弁当':'<rect x="4" y="11" width="40" height="28" rx="5" fill="#3a2430"/><path d="M8 15h15v20H8z" fill="#fff"/><path d="M27 15h13v9H27z" fill="#c9803c"/><path d="M27 28h13v7H27z" fill="#5a9a72"/><circle cx="15.500" cy="25" r="2.500" fill="#d8503d"/>',
'買ったもの':'<path d="M9 16h30l-3 28H12z" fill="#fff4e2"/><path d="M16 20v-7q0-8 8-8t8 8v7" fill="none"/><path d="M10 26h28l-.8 8H10.800z" fill="#3f9a6a"/>',
'くじ':'<path d="M5 14h38v7a4 4 0 0 0 0 8v7H5v-7a4 4 0 0 0 0-8z" fill="#ffd35c"/><path d="M32 15v20" stroke-dasharray="3 4"/><path d="M18 18l2 5 5 .4-4 3.200 1.400 5-4.400-2.800-4.400 2.800 1.400-5-4-3.200 5-.4z" fill="#d8503d" stroke="none"/>',
'傘':'<path d="M24 6v32q0 6 5 6t5-5" fill="none" stroke-width="3"/><path d="M4 25Q7 8 24 8t20 17q-5-4-10 0-5-4-10 0-5-4-10 0-5-4-10 0z" fill="#d8503d"/>',
'地図':'<path d="M4 11l13-5 14 5 13-5v31l-13 5-14-5-13 5z" fill="#e9f3dc"/><path d="M17 6v31M31 11v31" stroke-width="1.800"/><path d="M9 31q6-10 13-6t12-10" fill="none" stroke="#d8503d" stroke-dasharray="4 4"/><circle cx="35" cy="14" r="3" fill="#d8503d"/>',
'傘立ての鍵':key('#e0a21b','<circle cx="11" cy="24" r="6.500" fill="none" stroke="#c8402f"/>'),
'食券':'<path d="M8 6h22v36H8z" fill="#fff3d6"/><path d="M18 9h22v34H18z" fill="#ffe58a"/><path d="M23 17h12M23 24h12M23 31h7" stroke="#c8402f"/>',
'ラーメン':'<path d="M4 23h40q0 13-11 18v3H15v-3Q4 36 4 23z" fill="#c8402f"/><ellipse cx="24" cy="23" rx="20" ry="7" fill="#e0ab55"/><path d="M28 17l7-10 5 3-5 12z" fill="#22332c"/><circle cx="17" cy="22" r="5" fill="#fffdf6"/><circle cx="17" cy="22" r="1.800" fill="#f0a030" stroke="none"/>',
'写真':'<rect x="5" y="8" width="38" height="32" rx="2" fill="#fff"/><rect x="10" y="13" width="28" height="20" fill="#2b3466"/><path d="M10 13h28v5H10z" fill="#d8503d" stroke="none"/><circle cx="19" cy="25" r="3.500" fill="#f7d3b0"/><circle cx="29" cy="25" r="3.500" fill="#f7d3b0"/><path d="M26 30h6" stroke="#d8503d" stroke-width="4"/>',
'写真のかけら':'<path d="M7 7h32l-6 9 5 7-8 7 2 11H7z" fill="#fff"/><path d="M12 12h19l-3 5 4 6-7 6H12z" fill="#8cb8ea"/><path d="M12 29l6-9 6 7-1 2z" fill="#3f9160"/><circle cx="24" cy="16" r="2" fill="#ffd35c"/>'};
const BOX='<path d="M6 15l18-9 18 9v19l-18 9-18-9z" fill="#c99a63"/><path d="M6 15l18 9 18-9M24 24v19" fill="none"/>';
const f=t=>`<svg class="ico" viewBox="0 0 48 48" fill="none" stroke="${L}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[plain(t)]||BOX}</svg>`;
f.has=t=>!!ICONS[plain(t)];return f})();
