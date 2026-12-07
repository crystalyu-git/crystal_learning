// =============================================
// Take a break 休息頁
// 從 TG 提醒的 GO 按鈕打開：#id=…&t=…&type=eye|move&api=<後端網址>
// 真的做完（倒數跑完／步數走滿）才回報後端，光打開頁面不算完成
// =============================================

const EYE_CLOSE_SECONDS = 20;    // 先閉眼 20 秒（實際計時在後端 BREAK_EYE_CLOSE_MS）
const EYE_SECONDS = 20;          // 20-20-20：按「開始看遠方」後看遠處 20 秒（後端 BREAK_EYE_FAR_MS）
const MOVE_TARGET_STEPS = 150;   // 起身要走滿的步數（約 1.5～2 分鐘）
const MOVE_FALLBACK_SECONDS = 180; // 沒有動作感應時改用的倒數（3 分鐘）
const MOTION_PROBE_MS = 3000;    // 按開始後多久內沒收到感應資料就判定這台裝置不支援
const MOVE_CHECKLIST = ['站起來離開座位', '轉轉脖子、伸展肩膀', '走動一下', '喝口水'];

const RING_CIRC = 2 * Math.PI * 52;
const $ = (id) => document.getElementById(id);

const params = new URLSearchParams(location.hash.slice(1));
const breakId = params.get('id') || '';
const breakToken = params.get('t') || '';
const apiUrl = params.get('api') || '';
let breakType = params.get('type') === 'move' ? 'move' : 'eye';

let finished = false;
let wakeLock = null;

// ── UI helpers ──
function setText(id, text) { $(id).textContent = text; }

function setRing(fraction) {
  const f = Math.max(0, Math.min(1, fraction));
  $('breakRingBar').style.strokeDasharray = `${RING_CIRC}`;
  $('breakRingBar').style.strokeDashoffset = `${RING_CIRC * (1 - f)}`;
}

function show(id, visible) { $(id).hidden = !visible; }

// ── 後端 ──
// 只接受 Apps Script 的網址：連結是從 TG 來的，避免被改成別的網址後把資料送去不明的地方
function isTrustedApi(url) {
  return /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(url);
}

async function postBreak(payload) {
  // text/plain：不能改成 application/json 或加自訂 header，會觸發 Apps Script 回應不了的 CORS preflight
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ ...payload, id: breakId, t: breakToken }),
  });
  return res.json();
}

// ── 螢幕常亮：iPhone 螢幕一暗，動作感應就停了 ──
async function keepScreenOn() {
  try {
    if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
  } catch (e) { /* 不支援就算了，提示文字已經請使用者保持螢幕亮著 */ }
}

function releaseScreen() {
  if (wakeLock) wakeLock.release().catch(() => { });
  wakeLock = null;
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !finished && wakeLock !== null) keepScreenOn();
});

// ── 可暫停的倒數：切到別的分頁／App 就停，回來才繼續 ──
function runCountdown(totalSec, onTick, onDone) {
  let remainingMs = totalSec * 1000;
  let last = performance.now();
  const timer = setInterval(() => {
    if (finished) { clearInterval(timer); return; }
    const now = performance.now();
    const delta = now - last;
    last = now;
    // 背景分頁的計時器會被節流，切回來時一次補上的時間不算
    if (document.hidden || delta > 2000) return;
    remainingMs -= delta;
    if (remainingMs <= 0) {
      clearInterval(timer);
      onTick(0, totalSec);
      onDone();
      return;
    }
    onTick(remainingMs / 1000, totalSec);
  }, 200);
  onTick(totalSec, totalSec);
}

// ── 提示音：起身走滿時響一聲（Android 另外震動）；iOS 的音訊要在使用者點擊當下解鎖 ──
let audioCtx = null;

function unlockAudio() {
  try {
    // iOS 17+：讓提示音不受靜音鍵影響（舊版沒有這個 API 就照系統設定）
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { audioCtx = null; }
}

function beep(times = 1) {
  if (navigator.vibrate) navigator.vibrate(times === 1 ? 300 : [200, 120, 200]);
  if (!audioCtx) return;
  for (let i = 0; i < times; i++) {
    const start = audioCtx.currentTime + i * 0.35;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  }
}

// ── 護眼：閉眼 20 秒 →（TG 通知）→ 按「開始看遠方」→ 看遠方 20 秒 →（TG 通知）完成 ──
// 兩段都由後端計時並用 TG 通知提示：iPhone 網頁不能震動，但手機鎖著時 TG 通知會轉到 Apple Watch 震動，
// 所以閉眼時可以鎖手機。畫面上的倒數只是給沒鎖手機時看的，照實際經過時間走、不會暫停
let eyePhase = '';      // '' → 'close'（閉眼）→ 'wait'（等按看遠方）→ 'far'（看遠方）
let eyePhaseAt = 0;
let eyeTimer = null;

function prepareEyeBreak() {
  setText('breakTitle', '護眼 40 秒');
  setText('breakHint', `按開始後鎖上手機、閉眼 ${EYE_CLOSE_SECONDS} 秒。手錶（或手機）震一下就張開眼睛，回到這頁按「開始看遠方」，看 6 公尺外 ${EYE_SECONDS} 秒。`);
  setText('breakNum', String(EYE_CLOSE_SECONDS));
  setText('breakUnit', '秒');
  setRing(0);
  $('breakStartBtn').textContent = '開始';
  $('breakStartBtn').onclick = startEyeClose;
  show('breakStartBtn', true);
}

function startEyePhase(phase) {
  eyePhase = phase;
  eyePhaseAt = Date.now();
  clearInterval(eyeTimer);
  tickEyeDisplay();
  eyeTimer = setInterval(tickEyeDisplay, 250);
}

// 後端請求要等計時跑完才回來；鎖屏時可能斷線，回到頁面再確認即可
async function postEye(action) {
  try {
    const json = await postBreak({ action: action });
    if (json.success && json.status === 'done') showDone('已記錄，可以關掉這頁了');
    else if (!json.success) setText('breakStatus', `沒送出成功（${json.error || '未知錯誤'}）`);
  } catch (e) {
    if (!finished && eyePhase === 'far') setText('breakStatus', '連線中斷了，回到這頁時會再確認是否完成');
  }
}

function startEyeClose() {
  show('breakStartBtn', false);
  unlockAudio(); // 沒鎖手機時，閉眼結束嗶一聲
  startEyePhase('close');
  postEye('breakEyeStart');
}

function startEyeFar() {
  show('breakStartBtn', false);
  setText('breakStatus', '');
  startEyePhase('far');
  postEye('breakEyeFar');
}

function tickEyeDisplay() {
  if (finished) { clearInterval(eyeTimer); return; }
  const elapsed = (Date.now() - eyePhaseAt) / 1000;
  $('breakRing').classList.toggle('is-closed', eyePhase === 'close');

  if (eyePhase === 'close') {
    if (elapsed < EYE_CLOSE_SECONDS) {
      setText('breakTitle', '😌 閉上眼睛');
      setText('breakHint', '可以鎖上手機了。震一下再張開眼睛。');
      setText('breakNum', String(Math.ceil(EYE_CLOSE_SECONDS - elapsed)));
      setRing(elapsed / EYE_CLOSE_SECONDS);
      return;
    }
    // 閉眼結束：停在這裡等使用者按「開始看遠方」
    eyePhase = 'wait';
    clearInterval(eyeTimer);
    if (!document.hidden) beep(1);
    $('breakRing').classList.remove('is-closed');
    setText('breakTitle', '👀 張開眼睛');
    setText('breakHint', `準備好就按下面的按鈕，看向 6 公尺外 ${EYE_SECONDS} 秒。`);
    setText('breakNum', String(EYE_SECONDS));
    setRing(0);
    $('breakStartBtn').textContent = '開始看遠方';
    $('breakStartBtn').onclick = startEyeFar;
    show('breakStartBtn', true);
    return;
  }

  if (eyePhase === 'far') {
    if (elapsed < EYE_SECONDS) {
      setText('breakTitle', '👀 看向 6 公尺外');
      setText('breakHint', '窗外的樹、遠處的建築都可以，讓眼睛放鬆對焦。手錶（或手機）震一下就完成。');
      setText('breakNum', String(Math.ceil(EYE_SECONDS - elapsed)));
      setRing(elapsed / EYE_SECONDS);
    } else {
      setText('breakNum', '0');
      setRing(1);
      setText('breakStatus', '紀錄中…');
    }
  }
}

// 看遠方時若離開頁面，請求可能已經斷了：時間到了就跟後端確認一次
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || finished || breakType !== 'eye' || eyePhase !== 'far') return;
  if (Date.now() - eyePhaseAt < (EYE_SECONDS + 5) * 1000) return;
  try {
    const json = await postBreak({ action: 'breakStart' });
    if (json.success && json.status === 'done') showDone('已記錄，可以關掉這頁了');
  } catch (e) { /* 下次回到頁面再試 */ }
});

// ── 起身：數步數 ──
// 用加速度的變化量偵測步伐：先用低通濾波估出重力，扣掉後剩下的才是走路的晃動，
// 晃動超過門檻記一步；兩步間隔至少 300ms（人走路最快約每秒 3 步），擋掉手抖造成的連續誤判
function createStepCounter(onStep) {
  let gravity = null;
  let smooth = 0;
  let above = false;
  let lastStepAt = 0;
  return function handle(e) {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null) return false;
    const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    gravity = gravity === null ? mag : gravity * 0.95 + mag * 0.05;
    smooth = smooth * 0.6 + (mag - gravity) * 0.4;
    const now = performance.now();
    if (!above && smooth > 1.2 && now - lastStepAt > 300) {
      above = true;
      lastStepAt = now;
      onStep();
    } else if (above && smooth < 0.3) {
      above = false;
    }
    return true;
  };
}

function prepareMoveBreak() {
  setText('breakTitle', '起身走一走');
  setText('breakHint', `拿著手機走 ${MOVE_TARGET_STEPS} 步，走的時候螢幕保持亮著。`);
  setText('breakNum', '0');
  setText('breakUnit', `/ ${MOVE_TARGET_STEPS} 步`);
  setRing(0);
  show('breakStartBtn', true);
  // iOS 的動作感應權限只能在使用者點擊時要求，所以要按一下才開始
  $('breakStartBtn').onclick = startMoveBreak;
}

async function startMoveBreak() {
  show('breakStartBtn', false);
  unlockAudio(); // 走滿時響一聲，邊走邊不用一直盯著螢幕
  setText('breakStatus', '偵測動作感應中…');

  let granted = true;
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
    try {
      granted = (await DeviceMotionEvent.requestPermission()) === 'granted';
    } catch (e) {
      granted = false;
    }
  }
  if (!granted || typeof DeviceMotionEvent === 'undefined') {
    startMoveFallback('沒有取得動作感應權限，改用倒數＋打勾。');
    return;
  }

  await keepScreenOn();

  let steps = 0;
  let gotData = false;
  const counter = createStepCounter(() => {
    if (finished) return;
    steps++;
    setText('breakNum', String(steps));
    setRing(steps / MOVE_TARGET_STEPS);
    if (steps >= MOVE_TARGET_STEPS) {
      window.removeEventListener('devicemotion', listener);
      beep(2);
      finish({ method: 'steps', steps });
    }
  });
  const listener = (e) => {
    if (counter(e) && !gotData) {
      gotData = true;
      setText('breakStatus', '開始走吧！手機拿在手上或放口袋都可以');
    }
  };
  window.addEventListener('devicemotion', listener);

  // 電腦沒有動作感應：事件不是不觸發、就是只送 null
  setTimeout(() => {
    if (!gotData && !finished) {
      window.removeEventListener('devicemotion', listener);
      startMoveFallback('這台裝置沒有動作感應，改用倒數＋打勾。用手機打開才能數步數。');
    }
  }, MOTION_PROBE_MS);
}

// ── 起身：沒有動作感應時的備案（倒數跑完＋清單全勾才算完成）──
function startMoveFallback(reason) {
  setText('breakTitle', '起身動一動');
  setText('breakHint', reason);
  setText('breakUnit', '秒');

  const list = $('breakChecklist');
  list.innerHTML = '';
  MOVE_CHECKLIST.forEach((label, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<label><input type="checkbox" data-i="${i}"><span></span></label>`;
    li.querySelector('span').textContent = label;
    list.appendChild(li);
  });
  show('breakChecklist', true);

  let timeUp = false;
  const allChecked = () => [...list.querySelectorAll('input')].every(cb => cb.checked);
  const tryFinish = () => {
    if (finished) return;
    if (timeUp && allChecked()) { beep(2); finish({ method: 'timer' }); }
    else if (timeUp) setText('breakStatus', '時間到了，清單勾完就完成');
  };
  list.addEventListener('change', tryFinish);

  runCountdown(MOVE_FALLBACK_SECONDS, (left, total) => {
    const sec = Math.ceil(left);
    setText('breakNum', sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : String(sec));
    setText('breakUnit', sec >= 60 ? '' : '秒');
    setRing(1 - left / total);
    if (left > 0) setText('breakStatus', document.hidden ? '' : '離開這頁倒數會暫停');
  }, () => { timeUp = true; tryFinish(); });
}

// ── 完成 ──
function showDone(status) {
  finished = true;
  releaseScreen();
  $('breakRing').classList.remove('is-blink', 'is-closed');
  $('breakRing').classList.add('is-done');
  setRing(1);
  setText('breakTitle', '✅ 完成！');
  setText('breakHint', breakType === 'eye' ? '眼睛休息好了，回去繼續加油。' : '動完了，記得之後也要常常起來走走。');
  show('breakChecklist', false);
  if (status) {
    setText('breakStatus', status);
    show('breakBackLink', true);
  }
}

async function finish(result) {
  if (finished) return;
  showDone('');
  await submitDone(result);
}

async function submitDone(result) {
  show('breakRetryBtn', false);
  setText('breakStatus', '紀錄中…');
  try {
    const json = await postBreak({ action: 'breakDone', ...result });
    if (!json.success) throw new Error(json.error || '紀錄失敗');
    setText('breakStatus', '已記錄，可以關掉這頁了');
    show('breakBackLink', true);
  } catch (e) {
    setText('breakStatus', `沒記錄成功（${e.message}），休息還是算數，按下面重送一次`);
    $('breakRetryBtn').onclick = () => submitDone(result);
    show('breakRetryBtn', true);
  }
}

// ── 進入點 ──
async function init() {
  setRing(0);
  if (!breakId || !breakToken || !isTrustedApi(apiUrl)) {
    setText('breakTitle', '連結不完整');
    setText('breakHint', '請從 Telegram 提醒訊息的 GO 按鈕打開這頁。');
    show('breakBackLink', true);
    return;
  }

  setText('breakKicker', breakType === 'eye' ? '👀 Take a break・護眼' : '🚶 Take a break・起身');
  if (breakType === 'eye') prepareEyeBreak();
  else prepareMoveBreak();

  // 回報「已打開」；失敗不擋流程，做完時還會再回報一次
  try {
    const json = await postBreak({ action: 'breakStart' });
    if (json.success && json.status === 'done' && !finished) {
      finished = true;
      setText('breakTitle', '這次已經完成了');
      setText('breakHint', '下一次提醒再見！');
      setText('breakStatus', '');
      show('breakStartBtn', false);
      show('breakBackLink', true);
      setRing(1);
    } else if (!json.success && json.code === 404) {
      setText('breakStatus', '找不到這次提醒的紀錄，做完可能記不起來');
    }
  } catch (e) { /* 網路不穩：做完時會再試 */ }
}

init();
