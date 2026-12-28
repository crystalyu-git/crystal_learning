// =============================================
// Crystal Learning - Google Apps Script
// 將此程式碼貼到 Google Sheets 的 Apps Script 中
// =============================================
//
// 📋 設定步驟：
// 1. 建立新的 Google Sheet
// 2. 在第一列 (Row 1) 加入欄位標題：
//    A1: id | B1: word | C1: pronunciation | D1: meaning
//    E1: example | F1: category | G1: lang | H1: level
//    I1: nextReview | J1: createdAt | K1: reviewCount | L1: audioUrl
//    複習紀錄（欄位順序不拘，接在最後即可）：lapses | lastReviewed | ratingHistory
//    少了這三欄，雲端同步回來時複習紀錄會被清空
// 3. 點選 Extensions → Apps Script
// 4. 刪除預設程式碼，貼上此檔案的全部內容
// 5. 點選 Deploy → New deployment
//    - 類型選 "Web app"
//    - Execute as: "Me"
//    - Who has access: "Anyone"
// 6. 點選 Deploy，複製產生的 URL
// 7. 專案設定 → 指令碼屬性，新增 APP_SECRET（自訂一組長亂碼）
// 8. 將 URL 與 APP_SECRET 貼到 Crystal Learning 的設定頁
// =============================================
//
// ⚠️ 關於存取控制
// 部署必須是 "Anyone"（前端是靜態頁，無法做 Google OAuth），所以網址等同一組
// 公開端點。真正的防線是 APP_SECRET：來自 App 的請求一律要帶對 token 才受理。
// 網址本身不具機密性，不要當成秘密來管理——它遲早會出現在瀏覽器歷史或紀錄裡。
// =============================================

const SHEET_NAME = '字庫'; // 你的工作表名稱

// 取得工作表
function getSheet() {
    return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
}

// 驗證來自 App 的請求。與 Telegram webhook 的 TELEGRAM_WEBHOOK_SECRET 是兩套獨立密鑰，
// Telegram 不可能帶我們的 token，所以那條路徑不走這裡（見 doPost）
function checkAppSecret(token) {
    const expected = PropertiesService.getScriptProperties().getProperty('APP_SECRET');
    if (!expected) return false; // 沒設定就一律拒絕，避免忘了設而全開
    return token === expected;
}

function unauthorizedResponse() {
    return jsonResponse({ success: false, error: 'Unauthorized', code: 401 });
}

// 處理 GET 請求 — 讀取所有卡片；action=getAudio 時改回傳單一音檔的 base64
function doGet(e) {
    try {
        if (!checkAppSecret(e && e.parameter ? e.parameter.token : null)) {
            return unauthorizedResponse();
        }

        if (e && e.parameter && e.parameter.action === 'getAudio') {
            return getAudioBase64(e.parameter.fileId);
        }

        if (e && e.parameter && e.parameter.action === 'getBreaks') {
            return jsonResponse({ success: true, breaks: listBreaks(Number(e.parameter.days) || 7) });
        }

        const sheet = getSheet();
        const data = sheet.getDataRange().getValues();
        const headers = data[0];
        const rows = data.slice(1);

        const cards = rows
            .filter(row => row[0]) // 過濾空列
            .map(row => {
                const card = {};
                headers.forEach((header, index) => {
                    let value = row[index];
                    // 數字欄位轉型
                    if (['level', 'nextReview', 'createdAt', 'reviewCount', 'lapses', 'lastReviewed'].includes(header)) {
                        value = Number(value) || 0;
                    }
                    card[header] = value;
                });
                return card;
            });

        return ContentService
            .createTextOutput(JSON.stringify({ success: true, cards: cards }))
            .setMimeType(ContentService.MimeType.JSON);
    } catch (error) {
        return ContentService
            .createTextOutput(JSON.stringify({ success: false, error: error.message }))
            .setMimeType(ContentService.MimeType.JSON);
    }
}

// 處理 POST 請求 — 儲存、刪除、批次同步、Telegram webhook
function doPost(e) {
    try {
        const body = JSON.parse(e.postData.contents);

        // 休息頁是從 TG 連結打開的，那台瀏覽器不一定設定過 APP_SECRET（例如 iPhone 的 Safari），
        // 所以改用每次提醒各自產生的 token 驗證：只能改那一筆休息紀錄，動不到別的資料
        if (['breakStart', 'breakDone', 'breakEyeStart', 'breakEyeFar'].indexOf(body.action) !== -1) {
            return handleBreakAction(body);
        }

        // 帶 action 的都是 App 送來的，一律驗證。Telegram webhook 沒有 action，
        // 走下面 update_id / message 的分支，用它自己的 TELEGRAM_WEBHOOK_SECRET 驗證
        if (body.action) {
            if (!checkAppSecret(body.token)) {
                return unauthorizedResponse();
            }
            switch (body.action) {
                case 'save':
                    return saveCard(body.card);
                case 'delete':
                    return deleteCard(body.id);
                case 'sync':
                    return syncAll(body.cards);
                case 'uploadAudio':
                    return uploadAudio(body.base64Data, body.filename, body.mimeType, body.lang);
                case 'deleteAudio':
                    return deleteAudio(body.fileId);
                case 'ocrImage':
                    return performOCR(body.base64Data, body.mimeType);
                case 'uploadImage':
                    return uploadImage(body.base64Data, body.filename, body.mimeType, body.lang);
                case 'phoneStart':
                    return jsonResponse(Object.assign({ success: true }, startPhoneTimer()));
                case 'phoneStop':
                    return jsonResponse(Object.assign({ success: true }, stopPhoneTimer()));
                case 'inboxList':
                    return jsonResponse({ success: true, items: inboxList() });
                case 'inboxAck':
                    return jsonResponse({ success: true, deleted: inboxAck(body.ids) });
                case 'ytSubs':
                    return jsonResponse(fetchYouTubeSubs(body.videoId, body.lang));
                case 'getSubs':
                    return jsonResponse(getVideoSubs(body.videoId, body.lang));
                case 'saveSubs':
                    return jsonResponse(saveVideoSubs(body.videoId, body.lang, body.data));
                case 'deleteSubs':
                    return jsonResponse(deleteVideoSubs(body.videoId, body.lang));
                default:
                    return jsonResponse({ success: false, error: 'Unknown action' });
            }
        }

        // Telegram webhook 送來的 Update 物件：用 update_id 防止 Telegram 重試造成重複處理
        if (body.update_id !== undefined) {
            const cache = CacheService.getScriptCache();
            const updateKey = 'tg_update_' + body.update_id;
            if (cache.get(updateKey)) {
                return telegramResponse({ success: true, duplicate: true });
            }
            cache.put(updateKey, '1', 600); // 600 秒後自動過期
        }

        if (body.message) {
            return handleTelegramMessage(e, body.message);
        }

        if (body.callback_query) {
            return handleCallbackQuery(e, body.callback_query);
        }

        // 其他 Telegram update 類型（edited_message...）：忽略，但仍要用
        // telegramResponse() 回應，避免 ContentService 的 302 轉址問題
        return telegramResponse({ success: true, ignored: true });
    } catch (error) {
        return jsonResponse({ success: false, error: error.message });
    }
}

// 寫入字庫一律排隊。存檔是「先找到在第幾列、再寫那一列」，中間要是有別的請求刪了一列，
// 列號就往上移，會寫到別張卡片上把它蓋掉；兩個請求同時新增同一張也會變成兩列。
// flush 要在放鎖之前，不然下一個請求讀到的還是舊的
function withSheetLock(fn) {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) {
        return jsonResponse({ success: false, error: '後端忙碌中，請稍後再試' });
    }
    try {
        const result = fn();
        SpreadsheetApp.flush();
        return result;
    } finally {
        lock.releaseLock();
    }
}

function getSheetHeaders(sheet) {
    return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
}

// 某張卡片在第幾列（從 1 起算），找不到回 0。只讀 id 那一欄，不用把整張表讀進來
function findCardRow(sheet, headers, id) {
    const lastRow = sheet.getLastRow();
    if (lastRow < 2 || !id) return 0;
    const ids = sheet.getRange(2, headers.indexOf('id') + 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === String(id)) return i + 2;
    }
    return 0;
}

// 儲存/更新單張卡片
function saveCard(card) {
    return withSheetLock(function () {
        const sheet = getSheet();
        const headers = getSheetHeaders(sheet);
        const row = findCardRow(sheet, headers, card.id);
        const rowData = headers.map(header => card[header] !== undefined ? card[header] : '');
        if (row) sheet.getRange(row, 1, 1, headers.length).setValues([rowData]);
        else sheet.appendRow(rowData);
        return jsonResponse({ success: true });
    });
}

// 刪除卡片
function deleteCard(id) {
    return withSheetLock(function () {
        const sheet = getSheet();
        const row = findCardRow(sheet, getSheetHeaders(sheet), id);
        if (row) sheet.deleteRow(row);
        return jsonResponse({ success: true });
    });
}

// 批次同步所有卡片（覆蓋式）
function syncAll(cards) {
    return withSheetLock(function () {
        const sheet = getSheet();
        const headers = getSheetHeaders(sheet);

        // 清除資料列（保留標題列）
        const lastRow = sheet.getLastRow();
        if (lastRow > 1) {
            sheet.deleteRows(2, lastRow - 1);
        }

        // 批次寫入
        if (cards && cards.length > 0) {
            const rows = cards.map(card =>
                headers.map(header => card[header] !== undefined ? card[header] : '')
            );
            sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
        }

        return jsonResponse({ success: true, count: cards ? cards.length : 0 });
    });
}

// 輔助函式：JSON 回應
function jsonResponse(data) {
    return ContentService
        .createTextOutput(JSON.stringify(data))
        .setMimeType(ContentService.MimeType.JSON);
}

// =============================================================
// 以下為附加功能 (語音存檔至 Drive、使用 Google Cloud Vision 做 OCR)
// =============================================================

// 上傳音檔到 Google Drive
function uploadAudio(base64Data, filename, mimeType, lang) {
    try {
        const FOLDER_NAME = 'Crystal_Learning';

        // 找到或建立 Crystal_Learning 資料夾
        let rootFolder;
        const rootFolders = DriveApp.getFoldersByName(FOLDER_NAME);
        if (rootFolders.hasNext()) {
            rootFolder = rootFolders.next();
        } else {
            rootFolder = DriveApp.createFolder(FOLDER_NAME);
        }

        // 找到或建立語系子資料夾 (e.g. Crystal_Learning/ja-JP/)
        const subFolderName = lang || 'other';
        let subFolder;
        const subFolders = rootFolder.getFoldersByName(subFolderName);
        if (subFolders.hasNext()) {
            subFolder = subFolders.next();
        } else {
            subFolder = rootFolder.createFolder(subFolderName);
        }

        const decoded = Utilities.base64Decode(base64Data);
        const blob = Utilities.newBlob(decoded, mimeType || 'audio/webm', filename);

        // 存入語系子資料夾
        const file = subFolder.createFile(blob);

        // 設定分享權限為「知道連結的人可以查看」
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

        const fileId = file.getId();
        const shareUrl = `https://drive.google.com/file/d/${fileId}/view`;

        return jsonResponse({ success: true, url: shareUrl, fileId: fileId });
    } catch (error) {
        return jsonResponse({ success: false, error: 'Upload error: ' + error.toString() });
    }
}

// 回傳 Drive 音檔的 base64
// iOS 加入主畫面（standalone）直連 Drive 播不出來，前端改抓 base64 轉 blob URL 播放
function getAudioBase64(fileId) {
    try {
        if (!fileId) return jsonResponse({ success: false, error: 'Missing fileId' });

        const file = DriveApp.getFileById(fileId);
        const MAX_BYTES = 20 * 1024 * 1024; // 太大會爆 Apps Script 執行限制
        if (file.getSize() > MAX_BYTES) {
            return jsonResponse({ success: false, error: 'File too large for base64 proxy' });
        }

        const blob = file.getBlob();
        return jsonResponse({
            success: true,
            mimeType: blob.getContentType() || 'audio/mpeg',
            base64: Utilities.base64Encode(blob.getBytes())
        });
    } catch (error) {
        return jsonResponse({ success: false, error: 'getAudio error: ' + error.toString() });
    }
}

// Google Drive 音檔刪除（只刪 Crystal_Learning 資料夾內的檔案）
function deleteAudio(fileId) {
    try {
        if (!fileId) return jsonResponse({ success: false, error: 'Missing fileId' });

        const file = DriveApp.getFileById(fileId);
        const parents = file.getParents();

        // 確認檔案在 Crystal_Learning 資料夾內（含子資料夾）
        let isOurs = false;
        while (parents.hasNext()) {
            const parent = parents.next();
            const grandParents = parent.getParents();
            const parentName = parent.getName();
            if (parentName === 'Crystal_Learning') {
                isOurs = true;
                break;
            }
            // 也確認父資料夾的父資料夾（語系子資料夾的情況）
            while (grandParents.hasNext()) {
                if (grandParents.next().getName() === 'Crystal_Learning') {
                    isOurs = true;
                    break;
                }
            }
            if (isOurs) break;
        }

        if (!isOurs) {
            return jsonResponse({ success: false, error: 'File is not in Crystal_Learning folder' });
        }

        file.setTrashed(true);
        return jsonResponse({ success: true });
    } catch (error) {
        return jsonResponse({ success: false, error: 'Delete error: ' + error.toString() });
    }
}

// 上傳圖片到 Google Drive /img/ 子目錄
function uploadImage(base64Data, filename, mimeType, lang) {
    try {
        const FOLDER_NAME = 'Crystal_Learning';
        const IMG_SUBFOLDER = 'img';

        let rootFolder;
        const rootFolders = DriveApp.getFoldersByName(FOLDER_NAME);
        rootFolder = rootFolders.hasNext() ? rootFolders.next() : DriveApp.createFolder(FOLDER_NAME);

        let imgFolder;
        const imgFolders = rootFolder.getFoldersByName(IMG_SUBFOLDER);
        imgFolder = imgFolders.hasNext() ? imgFolders.next() : rootFolder.createFolder(IMG_SUBFOLDER);

        const decoded = Utilities.base64Decode(base64Data);
        const blob = Utilities.newBlob(decoded, mimeType || 'image/jpeg', filename || 'image.jpg');
        const file = imgFolder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

        const fileId = file.getId();
        const shareUrl = `https://drive.google.com/file/d/${fileId}/view`;
        return jsonResponse({ success: true, url: shareUrl, fileId: fileId });
    } catch (error) {
        return jsonResponse({ success: false, error: 'Image upload error: ' + error.toString() });
    }
}

// ── Google Cloud Vision OCR ──
// Cloud Vision OCR — 使用 API Key（存在指令碼屬性 VISION_API_KEY）
// GCP Console → APIs & Services → Credentials → Create API Key → 限制為 Cloud Vision API
function performOCR(base64Data, mimeType) {
    try {
        const apiKey = PropertiesService.getScriptProperties().getProperty('VISION_API_KEY');
        if (!apiKey) {
            return jsonResponse({ success: false, error: '請在 Apps Script 指令碼屬性中新增 VISION_API_KEY' });
        }

        const apiUrl = 'https://vision.googleapis.com/v1/images:annotate?key=' + apiKey;

        const requestBody = {
            requests: [{
                image: { content: base64Data },
                features: [{ type: 'TEXT_DETECTION', maxResults: 1 }],
                imageContext: { languageHints: ['ja', 'ko', 'zh-TW', 'zh-CN', 'en'] }
            }]
        };

        const response = UrlFetchApp.fetch(apiUrl, {
            method: 'post',
            contentType: 'application/json',
            payload: JSON.stringify(requestBody),
            muteHttpExceptions: true
        });

        const json = JSON.parse(response.getContentText());

        if (response.getResponseCode() !== 200) {
            return jsonResponse({ success: false, error: 'Vision API error: ' + (json.error?.message || response.getContentText()) });
        }

        const annotations = json.responses?.[0];
        if (!annotations || annotations.error) {
            return jsonResponse({ success: false, error: annotations?.error?.message || 'No text detected' });
        }

        const fullText = annotations.fullTextAnnotation?.text || annotations.textAnnotations?.[0]?.description || '';

        const words = [];
        const pages = annotations.fullTextAnnotation?.pages || [];
        pages.forEach(page => {
            (page.blocks || []).forEach(block => {
                (block.paragraphs || []).forEach(para => {
                    (para.words || []).forEach(wordObj => {
                        const word = (wordObj.symbols || []).map(s => s.text).join('');
                        if (word.trim()) words.push(word.trim());
                    });
                });
            });
        });

        return jsonResponse({ success: true, fullText: fullText.trim(), words: [...new Set(words)] });

    } catch (error) {
        return jsonResponse({ success: false, error: 'OCR error: ' + error.toString() });
    }
}

// =============================================================
// Telegram Webhook：轉發訊息自動寫入字庫
// 設定步驟：
// 1. Apps Script 編輯器 → 專案設定 → Script Properties 新增：
//    TELEGRAM_BOT_TOKEN、TELEGRAM_WEBHOOK_SECRET（自訂密鑰）、
//    WEB_APP_URL（目前部署的 Web App /exec 網址，留空則自動取用目前部署）
// 2. 重新部署（Manage deployments → Edit → New version）
// 3. 執行一次 setupTelegramWebhook() 註冊 webhook
// 4. 執行 checkTelegramWebhook() 確認註冊到的網址正確
// ※ 換成另一個部署（不同 /exec 網址）時，要更新 WEB_APP_URL 並重跑第 3、4 步
// =============================================================

// 處理 Telegram 傳來的訊息，解析固定格式後寫入字庫
function handleTelegramMessage(e, message) {
    const props = PropertiesService.getScriptProperties();
    const expectedSecret = props.getProperty('TELEGRAM_WEBHOOK_SECRET');
    if (!expectedSecret || e.parameter.telegramSecret !== expectedSecret) {
        return telegramResponse({ success: false, error: 'Unauthorized' });
    }

    const chatId = message.chat && message.chat.id;
    // 語音/圖片等媒體訊息的文字放在 caption 欄位，純文字訊息才用 text
    const rawText = message.text || message.caption || '';

    // 完全沒有文字內容的訊息（純貼圖等）直接忽略，不回覆
    if (!rawText) {
        return telegramResponse({ success: true, skipped: true });
    }

    // 滑手機計時：只認 BREAK_CHAT_ID 那個聊天室，避免跟每日一句的格式撞到
    const isBreakChat = String(chatId) === String(props.getProperty('BREAK_CHAT_ID'));
    if (isBreakChat && matchOffWorkCommand(rawText)) {
        stopBreaksToday();
        return telegramResponse({ success: true });
    }
    const phoneCmd = matchPhoneCommand(rawText);
    if (phoneCmd && isBreakChat) {
        if (phoneCmd === 'start') startPhoneTimer(true);
        else stopPhoneTimer();
        return telegramResponse({ success: true });
    }

    // 回覆「已收到集合A」那則 → 補非A
    if (isBreakChat && message.reply_to_message) {
        const beliefInboxId = inboxBeliefIdForMessage(message.reply_to_message.message_id);
        if (beliefInboxId) {
            inboxReceive(message, 'reframe', { text: stripReframePrefix(rawText) }, beliefInboxId);
            return telegramResponse({ success: true });
        }
    }

    const parsed = parseDailySentence(rawText);

    if (!parsed) {
        // 不是每日一句：只有本人的聊天室才當成感恩／集合A
        if (isBreakChat && rawText.indexOf('📖') === -1) {
            handleJournalMessage(message, rawText);
            return telegramResponse({ success: true });
        }
        telegramReply(chatId, '⚠️ 格式不符，未寫入字庫。');
        return telegramResponse({ success: true, skipped: true });
    }

    const now = Date.now();
    const today = new Date();
    const card = {
        id: now.toString(36) + Math.random().toString(36).substr(2, 9),
        word: parsed.word,
        pronunciation: parsed.pronunciation,
        meaning: parsed.meaning,
        example: parsed.example,
        category: '每日一句',
        audioUrl: '',
        imageUrl: '',
        lang: 'ja-JP',
        level: 0,
        nextReview: new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime(),
        createdAt: now,
        reviewCount: 0,
    };

    // 訊息若附帶語音/音檔（例如發音檔），下載後存到 Drive，填入 audioUrl
    const audioUrl = saveTelegramAudioIfPresent(message, card.lang);
    if (audioUrl) card.audioUrl = audioUrl;

    const saved = JSON.parse(saveCard(card).getContent());
    if (!saved.success) {
        telegramReply(chatId, `⚠️ 沒有存成功：${parsed.word}（${saved.error}），請再轉發一次。`);
        return telegramResponse({ success: false });
    }
    telegramReply(chatId, `✅ 已新增：${parsed.word}${audioUrl ? '（含發音檔）' : ''}`);
    return telegramResponse({ success: true });
}

// 若 Telegram 訊息附帶語音（voice）或音檔（audio），下載後上傳到 Google Drive，
// 回傳分享連結；沒有附帶或處理失敗則回傳 null（不影響卡片本身寫入）
function saveTelegramAudioIfPresent(message, lang) {
    const media = message.voice || message.audio;
    if (!media || !media.file_id) return null;

    try {
        const token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
        const blob = downloadTelegramFile(media.file_id, token);
        const mimeType = media.mime_type || 'audio/ogg';
        const filename = media.file_name || `telegram_${Date.now()}.${(mimeType.split('/')[1] || 'ogg')}`;
        const base64Data = Utilities.base64Encode(blob.getBytes());

        const result = JSON.parse(uploadAudio(base64Data, filename, mimeType, lang).getContent());
        return result.success ? result.url : null;
    } catch (err) {
        return null;
    }
}

// 透過 Telegram Bot API 的 getFile 取得檔案路徑，再下載實際檔案內容
function downloadTelegramFile(fileId, token) {
    const infoRes = UrlFetchApp.fetch(
        `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`,
        { muteHttpExceptions: true }
    );
    const info = JSON.parse(infoRes.getContentText());
    if (!info.ok) throw new Error('getFile failed: ' + (info.description || ''));

    const fileUrl = `https://api.telegram.org/file/bot${token}/${info.result.file_path}`;
    return UrlFetchApp.fetch(fileUrl, { muteHttpExceptions: true }).getBlob();
}

// Telegram webhook 專用回應：ContentService.createTextOutput() 對 Telegram 而言會觸發
// 302 轉址（"Wrong response from the webhook: 302 Moved Temporarily"），導致訊息一直重試。
// 改用 HtmlService 可避免這個轉址問題。其他既有功能（save/delete/sync...）維持用 jsonResponse()。
function telegramResponse(data) {
    return HtmlService.createHtmlOutput(JSON.stringify(data));
}

// 解析固定格式：📖...每日一句：開頭 + 🙌...🙌 結尾
function parseDailySentence(text) {
    if (!text) return null;
    const lines = text.split('\n').map(l => l.trim());

    const headerIdx = lines.findIndex(l => l.indexOf('📖') === 0 && l.indexOf('每日一句') !== -1);
    const footerIdx = lines.findIndex((l, i) =>
        i > headerIdx && l.indexOf('🙌') === 0 && l.lastIndexOf('🙌') > 0
    );
    if (headerIdx === -1 || footerIdx === -1 || footerIdx <= headerIdx) return null;

    // 依空行切成區塊：[0] = 中文/日文/假名/羅馬拼音，[1] = 文法筆記
    const blocks = [];
    let current = [];
    lines.slice(headerIdx + 1, footerIdx).forEach(line => {
        if (line === '') {
            if (current.length) { blocks.push(current); current = []; }
        } else {
            current.push(line);
        }
    });
    if (current.length) blocks.push(current);

    const sentenceBlock = blocks[0] || [];
    const meaning = sentenceBlock[0] || '';
    const word = sentenceBlock[1] || '';
    const pronunciation = sentenceBlock[2] || ''; // 假名讀音；羅馬拼音(index 3)捨棄不用
    const example = (blocks[1] || []).join('\n');

    if (!word || !meaning) return null;
    return { meaning, word, pronunciation, example };
}

// 回覆訊息給 Telegram 使用者
function telegramReply(chatId, text) {
    const token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
    if (!token || !chatId) return;
    UrlFetchApp.fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ chat_id: chatId, text: text }),
        muteHttpExceptions: true,
    });
}

// 一次性執行：註冊 webhook（在 Apps Script 編輯器手動執行一次即可）
function setupTelegramWebhook() {
    const props = PropertiesService.getScriptProperties();
    const token = props.getProperty('TELEGRAM_BOT_TOKEN');
    const secret = props.getProperty('TELEGRAM_WEBHOOK_SECRET');

    // 沒設 WEB_APP_URL 就用目前部署的網址，換部署後就不會忘了改屬性
    const webAppUrl = props.getProperty('WEB_APP_URL') || ScriptApp.getService().getUrl();
    if (!webAppUrl) throw new Error('找不到 Web App 網址：請設定 WEB_APP_URL 或先部署為 Web App');
    Logger.log('註冊到：' + webAppUrl);

    const hookUrl = `${webAppUrl}?telegramSecret=${encodeURIComponent(secret)}`;
    const apiUrl = `https://api.telegram.org/bot${token}/setWebhook?url=${encodeURIComponent(hookUrl)}`;
    Logger.log(UrlFetchApp.fetch(apiUrl).getContentText());
}

// 確認 Telegram 目前實際打到哪個部署（換部署後用這個驗證有沒有搬成功）
function checkTelegramWebhook() {
    const token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
    const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`);
    const info = JSON.parse(res.getContentText()).result || {};
    // 網址帶著密鑰，log 時遮掉
    Logger.log('目前 webhook：' + String(info.url || '(未設定)').replace(/telegramSecret=[^&]*/, 'telegramSecret=***'));
    Logger.log('待處理訊息數：' + info.pending_update_count);
    if (info.last_error_message) {
        Logger.log('最後一次錯誤：' + info.last_error_date + ' — ' + info.last_error_message);
    }
    return info;
}

// =============================================================
// 澆水/動一動提醒：同一個 bot 的另一個功能（inline keyboard 按鈕）
// 跟字庫轉發共用同一個 webhook，用 callback_query 分流過來
// =============================================================

const WATER_SHEET_ID = '1opxHnnqcMCtIaQAT4FUictX74pAb_QAQ-OpOssFIJZw';
const WATER_SHEET_NAME = '每日DoWhat';

// 處理「動動＋喝水」提醒訊息上的 Yes/No 按鈕
function handleCallbackQuery(e, callbackQuery) {
    const props = PropertiesService.getScriptProperties();
    const expectedSecret = props.getProperty('TELEGRAM_WEBHOOK_SECRET');
    if (!expectedSecret || e.parameter.telegramSecret !== expectedSecret) {
        return telegramResponse({ success: false, error: 'Unauthorized' });
    }

    // 新版休息提醒的「N 分後」按鈕；舊訊息上的 yes/no 照舊走下面
    if (String(callbackQuery.data || '').indexOf('bsnz:') === 0) {
        return handleBreakSnooze(callbackQuery);
    }
    // 沒打開頭的訊息，選要存成感恩還是集合A
    if (String(callbackQuery.data || '').indexOf('inbq:') === 0) {
        return handleInboxChoice(callbackQuery);
    }

    const token = props.getProperty('TELEGRAM_BOT_TOKEN');
    const messageId = callbackQuery.message.message_id;
    const chatId = callbackQuery.message.chat.id;
    const data = callbackQuery.data;

    // 1. 讓按鈕停止轉圈
    UrlFetchApp.fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ callback_query_id: callbackQuery.id }),
        muteHttpExceptions: true,
    });

    // 2. 換掉訊息文字，按鈕消失
    UrlFetchApp.fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({
            chat_id: chatId,
            message_id: messageId,
            text: data === 'yes' ? '✅ 已記錄take a break！' : '❌ 記得休息！',
        }),
        muteHttpExceptions: true,
    });

    // 3. 寫 Sheet（最慢，放最後）
    if (data === 'yes') {
        try {
            markWaterInSheet();
        } catch (err) {
            Logger.log('❌ sheet 寫入失敗: ' + err);
        }
    }

    return telegramResponse({ success: true });
}

function markWaterInSheet() {
    const ss = SpreadsheetApp.openById(WATER_SHEET_ID);
    const sheet = ss.getSheetByName(WATER_SHEET_NAME);

    const now = new Date();
    const day = Number(Utilities.formatDate(now, 'Asia/Taipei', 'd'));
    const timeStr = Utilities.formatDate(now, 'Asia/Taipei', 'HH:mm:ss');
    const markText = '● 動動＋喝水 ' + timeStr;

    const result = findDayCell(sheet, day);
    if (!result) {
        Logger.log('❌ 找不到今天的格子：' + day);
        return;
    }

    const cell = sheet.getRange(result.row, result.col);
    const existing = cell.getValue();
    cell.setValue(existing === '' ? markText : existing + '\n' + markText);

    Logger.log('✅ 寫入：' + cell.getValue());
}

function findDayCell(sheet, day) {
    const data = sheet.getDataRange().getValues();
    for (let r = 0; r < data.length; r++) {
        for (let c = 0; c < data[r].length; c++) {
            const cellValue = data[r][c];
            // 儲存格若是日期格式會讀到 Date 物件，不是純數字，兩種都要能比對
            const cellDay = cellValue instanceof Date ? cellValue.getDate() : Number(cellValue);
            if (cellDay === day) {
                return { row: r + 2, col: c + 1 };
            }
        }
    }
    return null;
}

// 除錯用：手動在 Apps Script 編輯器執行，把非空白儲存格的實際值和型別印出來
// 確認完問題後可以刪掉這個函式
function debugWaterSheet() {
    const ss = SpreadsheetApp.openById(WATER_SHEET_ID);
    const sheet = ss.getSheetByName(WATER_SHEET_NAME);
    const data = sheet.getDataRange().getValues();
    for (let r = 0; r < Math.min(10, data.length); r++) {
        for (let c = 0; c < data[r].length; c++) {
            const v = data[r][c];
            if (v !== '') {
                Logger.log(`[r=${r},c=${c}] value=${v} type=${typeof v} isDate=${v instanceof Date}`);
            }
        }
    }
}

// =============================================================
// 休息提醒：👀 護眼（20-20-20）＋ 🚶 起身活動
// =============================================================
// 流程：每分鐘的觸發器跑 breakTick() → 到點發 TG 提醒。GO 是連結按鈕，直接打開休息頁
// （break.html）；休息頁倒數 20 秒或數步數，真的做完才回報 breakDone，
// 這時才把 TG 訊息改成「✅ 完成」並記一筆完成。光按 GO 不算數。
//
// 每筆提醒的狀態：
//   pending   已送出、還沒打開
//   snoozed   按了「N 分後」，時間到會重送
//   started   打開了休息頁但還沒做完
//   done      做完了
//   missed    下一次提醒來之前都沒打開（沒理會）
//   abandoned 打開了但下一次提醒來之前都沒做完（中途放棄）
//
// 一次性設定：
// 1. Script Properties 新增 BREAK_CHAT_ID（要收提醒的 Telegram chat id）
//    TELEGRAM_BOT_TOKEN、WEB_APP_URL 沿用上面字庫轉發的設定
// 2. 重新部署（管理部署作業 → 編輯 → 新版本，網址才不會變）
// 3. 在編輯器執行一次 setupBreakTrigger()
// 4. 把舊的 Flow 專案裡呼叫 sendBreakTimeReminder() 的那段停掉，不然會收到兩則提醒
// =============================================================

const BREAK_TZ = 'Asia/Taipei';
const BREAK_SHEET_NAME = '休息紀錄';
const BREAK_PAGE_URL = 'https://crystalyu-git.github.io/crystal_learning/break.html';
// 平日這些小時內才提醒（12 點午休不提醒；國定假日整天不提醒，見 isTwHoliday）
const BREAK_WORK_HOURS = [9, 10, 11, 13, 14, 15, 16, 17];
// 加班：平日 18 點以後照同樣的 :10／:30／:50 繼續提醒，直到
//   在 TG 打「下班了」（當天剩下的提醒全部停掉，18 點前打也有效），或
//   連續 BREAK_OVERTIME_IGNORE_LIMIT 次護眼提醒都沒打開（18 點以後才會因此停）
// 停掉的日期記在 Script Property BREAK_OFF_DATE；連續沒理的次數記在 BREAK_EYE_IGNORED
const BREAK_OVERTIME_FROM = 18;
const BREAK_OVERTIME_IGNORE_LIMIT = 2;
// 每小時的哪幾分發哪種提醒：每 20 分護眼一次，其中每小時一次換成起身（起身時眼睛也一起休息）
const BREAK_SLOTS = { 10: 'eye', 30: 'eye', 50: 'move' };
// 觸發器漏跑時最多補發幾分鐘內的提醒，避免 Google 延遲後一次補一堆
const BREAK_SLOT_GRACE_MIN = 5;
const BREAK_SNOOZE_OPTIONS = [5, 15];
const BREAK_HEADERS = ['id', 'time', 'type', 'status', 'snoozeCount', 'remindedAt', 'startedAt',
    'doneAt', 'steps', 'method', 'chatId', 'messageId', 'token'];
const BREAK_TEXT = {
    eye: '👀 Take a break・護眼\n按 GO → 開始，鎖上手機閉眼；手錶震一下就張開眼睛，回畫面按「開始看遠方」，再震一下就完成',
    move: '🚶 Take a break・起身動一動\n拿著手機走一圈、伸展一下、喝口水',
    phone: '📱 滑 20 分鐘了・護眼\n按 GO → 開始，鎖上手機閉眼；手錶震一下就張開眼睛，回畫面按「開始看遠方」，再震一下就完成',
};
// 滑手機計時開出來的提醒 id 用 p 開頭（排程的是 b），type 一樣是 eye，休息頁和儀表板照舊
function breakText(rec) {
    return String(rec.id).charAt(0) === 'p' ? BREAK_TEXT.phone : BREAK_TEXT[rec.type];
}

// 一次性執行：建立每分鐘的觸發器（重複執行不會疊加）
function setupBreakTrigger() {
    ScriptApp.getProjectTriggers()
        .filter(t => t.getHandlerFunction() === 'breakTick')
        .forEach(t => ScriptApp.deleteTrigger(t));
    ScriptApp.newTrigger('breakTick').timeBased().everyMinutes(1).create();
    getBreakSheet(); // 順便把工作表建好
    Logger.log('✅ 已建立 breakTick 觸發器');
}

// 手動測試用：不管時段，立刻送一則提醒
function testBreakReminderEye() { sendBreakReminder('eye'); }
function testBreakReminderMove() { sendBreakReminder('move'); }

function getBreakSheet() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(BREAK_SHEET_NAME);
    if (!sheet) {
        sheet = ss.insertSheet(BREAK_SHEET_NAME);
        sheet.getRange(1, 1, 1, BREAK_HEADERS.length).setValues([BREAK_HEADERS]);
        sheet.setFrozenRows(1);
    }
    return sheet;
}

// 由下往上找（最近的紀錄在最後面），回傳 1-based 列號，找不到回 -1
function findBreakRow(sheet, id) {
    const last = sheet.getLastRow();
    if (last < 2) return -1;
    const ids = sheet.getRange(2, 1, last - 1, 1).getValues();
    for (let i = ids.length - 1; i >= 0; i--) {
        if (String(ids[i][0]) === String(id)) return i + 2;
    }
    return -1;
}

function readBreakRow(sheet, row) {
    const values = sheet.getRange(row, 1, 1, BREAK_HEADERS.length).getValues()[0];
    const obj = {};
    BREAK_HEADERS.forEach((h, i) => { obj[h] = values[i]; });
    return obj;
}

function writeBreakFields(sheet, row, fields) {
    Object.keys(fields).forEach(key => {
        const col = BREAK_HEADERS.indexOf(key);
        if (col !== -1) sheet.getRange(row, col + 1).setValue(fields[key]);
    });
}

function tgApi(method, payload) {
    const token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
    if (!token) throw new Error('缺少 TELEGRAM_BOT_TOKEN');
    const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify(payload),
        muteHttpExceptions: true,
    });
    return JSON.parse(res.getContentText() || '{}');
}

// 目前進行中的那一筆（同一時間只會有一筆）：{ id, snoozeUntil }
function getActiveBreak() {
    try {
        return JSON.parse(PropertiesService.getScriptProperties().getProperty('BREAK_ACTIVE') || 'null');
    } catch (e) {
        return null;
    }
}

function setActiveBreak(active) {
    const props = PropertiesService.getScriptProperties();
    if (active) props.setProperty('BREAK_ACTIVE', JSON.stringify(active));
    else props.deleteProperty('BREAK_ACTIVE');
}

function breakLink(rec) {
    const props = PropertiesService.getScriptProperties();
    const api = props.getProperty('WEB_APP_URL') || ScriptApp.getService().getUrl();
    // 參數放在 # 後面：不會送到 GitHub Pages 的伺服器，也不會出現在它的存取紀錄
    return `${BREAK_PAGE_URL}#id=${encodeURIComponent(rec.id)}&t=${encodeURIComponent(rec.token)}` +
        `&type=${rec.type}&api=${encodeURIComponent(api)}`;
}

function sendBreakMessage(rec) {
    const json = tgApi('sendMessage', {
        chat_id: rec.chatId,
        text: breakText(rec),
        reply_markup: {
            inline_keyboard: [
                [{ text: 'GO', url: breakLink(rec) }],
                BREAK_SNOOZE_OPTIONS.map(min => ({
                    text: `⏰ ${min} 分後`,
                    callback_data: `bsnz:${rec.id}:${min}`,
                })),
            ],
        },
    });
    if (!json.ok) throw new Error('Telegram sendMessage 失敗：' + JSON.stringify(json));
    return json.result.message_id;
}

// 改寫訊息文字，不帶 reply_markup 就等於把按鈕拿掉
function editBreakMessage(rec, text) {
    if (!rec.chatId || !rec.messageId) return;
    tgApi('editMessageText', { chat_id: rec.chatId, message_id: Number(rec.messageId), text: text });
}

function formatBreakTime(ms) {
    return Utilities.formatDate(new Date(Number(ms)), BREAK_TZ, 'HH:mm');
}

// ── 台灣國定假日（平日放假的日子，含補假）。當天不發上班用的提醒 ──
// 2026、2027 直接寫在這裡（人事行政總處的辦公日曆），之後的年份第一次用到時下載，存在 Script Property TW_HOLIDAYS_年份。
// 下載不到就當作平常日照發，一小時後再試。Crystal Learning Server 和 Flow 兩個專案放同一份
const TW_HOLIDAYS = {
    2026: '0101 0216 0217 0218 0219 0220 0227 0403 0406 0501 0619 0925 0928 1009 1026 1225',
    2027: '0101 0204 0205 0208 0209 0210 0301 0405 0406 0430 0609 0915 0928 1011 1025 1224 1231',
};

// day：'yyyy-MM-dd'（台灣時間）
function isTwHoliday(day) {
    const year = day.slice(0, 4), key = 'TW_HOLIDAYS_' + year;
    let list = TW_HOLIDAYS[year];
    if (!list) {
        const props = PropertiesService.getScriptProperties();
        list = props.getProperty(key);
        if (!list) {
            const cache = CacheService.getScriptCache();
            if (cache.get(key)) return false;
            cache.put(key, '1', 3600);
            try {
                const res = UrlFetchApp.fetch('https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/data/' + year + '.json', { muteHttpExceptions: true });
                if (res.getResponseCode() !== 200) return false;
                list = JSON.parse(res.getContentText())
                    .filter(x => x.isHoliday && x.week !== '六' && x.week !== '日')
                    .map(x => String(x.date).slice(4)).join(' ');
                if (!list) return false;
                props.setProperty(key, list);
            } catch (e) {
                Logger.log('假日資料下載失敗：' + e);
                return false;
            }
        }
    }
    return list.split(' ').indexOf(day.slice(5, 7) + day.slice(8, 10)) !== -1;
}

// 每分鐘執行
function breakTick() {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return;
    try {
        const now = new Date();
        const [dow, hour, minute] = Utilities.formatDate(now, BREAK_TZ, 'u H m').split(' ').map(Number);

        const props = PropertiesService.getScriptProperties();
        const today = Utilities.formatDate(now, BREAK_TZ, 'yyyy-MM-dd');
        // 打過「下班了」，或平日遇到國定假日：上班的提醒都不發（滑手機計時照常）
        const offToday = props.getProperty('BREAK_OFF_DATE') === today || (dow <= 5 && isTwHoliday(today));
        const overtime = hour >= BREAK_OVERTIME_FROM;

        // 1. 排程提醒（u：1 = 週一 … 7 = 週日）
        if (dow <= 5 && !offToday && (BREAK_WORK_HOURS.indexOf(hour) !== -1 || overtime)) {
            const slotMin = Object.keys(BREAK_SLOTS).map(Number)
                .filter(m => m <= minute && minute - m <= BREAK_SLOT_GRACE_MIN)[0];
            if (slotMin !== undefined) {
                const slotKey = today + ` ${hour}:${slotMin}`;
                if (props.getProperty('BREAK_LAST_SLOT') !== slotKey) {
                    props.setProperty('BREAK_LAST_SLOT', slotKey);
                    const ignored = updateEyeIgnored(today);
                    if (overtime && ignored >= BREAK_OVERTIME_IGNORE_LIMIT) {
                        props.setProperty('BREAK_OFF_DATE', today);
                        breakSilentNotice(`🌙 連續 ${ignored} 次護眼都沒回應，當作你下班了，今天不再提醒`);
                        return;
                    }
                    sendBreakReminder(BREAK_SLOTS[slotMin]);
                    return; // 新提醒會取代延後中的那筆，不必再重送
                }
            }
        }

        // 滑手機計時到了：發護眼提醒（GO 之後的流程跟上班時一樣）
        const phone = getPhoneTimer();
        if (phone && now.getTime() >= phone.dueAt) {
            phoneTimerDue(phone);
            return;
        }

        // 2. 延後時間到了就重送同一筆（打了「下班了」就不再重送上班的提醒；滑手機的照常）
        const active = getActiveBreak();
        if (active && active.snoozeUntil && now.getTime() >= active.snoozeUntil &&
            !(offToday && String(active.id).charAt(0) === 'b')) {
            resendSnoozedBreak(active);
        }
    } finally {
        lock.releaseLock();
    }
}

// 發下一則排程提醒前，看上一則有沒有回應，回傳今天連續沒理的護眼次數。
// 只算排程的（b 開頭）：護眼從沒打開 → +1；有打開、按過延後、或已做完 → 歸零；起身沒理不加也不歸零
function updateEyeIgnored(today) {
    const props = PropertiesService.getScriptProperties();
    let state;
    try { state = JSON.parse(props.getProperty('BREAK_EYE_IGNORED') || 'null'); } catch (e) { state = null; }
    let n = state && state.date === today ? Number(state.n) || 0 : 0;

    const active = getActiveBreak();
    if (!active) {
        n = 0; // 上一則做完了（做完會清掉 active）或今天還沒發過
    } else if (String(active.id).charAt(0) === 'b') {
        const sheet = getBreakSheet();
        const row = findBreakRow(sheet, active.id);
        const rec = row === -1 ? null : readBreakRow(sheet, row);
        if (rec) {
            const responded = rec.status !== 'pending' || (Number(rec.snoozeCount) || 0) > 0;
            if (responded) n = 0;
            else if (rec.type === 'eye') n++;
        }
    }
    props.setProperty('BREAK_EYE_IGNORED', JSON.stringify({ date: today, n: n }));
    return n;
}

// 在 TG 打「下班了」：今天剩下的上班提醒都不發
function matchOffWorkCommand(text) {
    const t = String(text || '').trim().replace(/[。！!～~囉啦了]+$/, '');
    return /^(我)?下班$/.test(t);
}

function stopBreaksToday() {
    const today = Utilities.formatDate(new Date(), BREAK_TZ, 'yyyy-MM-dd');
    PropertiesService.getScriptProperties().setProperty('BREAK_OFF_DATE', today);
    breakSilentNotice('👋 辛苦了！今天的護眼、起身提醒都停了');
}

function breakSilentNotice(text) {
    const chatId = PropertiesService.getScriptProperties().getProperty('BREAK_CHAT_ID');
    if (!chatId) return;
    try {
        tgApi('sendMessage', { chat_id: chatId, text: text, disable_notification: true });
    } catch (e) {
        Logger.log('TG 通知失敗：' + e);
    }
}

// 上一筆還沒做完就結案成 missed / abandoned，並把它的按鈕拿掉，免得之後誤按舊訊息
function closeActiveBreak(sheet) {
    const active = getActiveBreak();
    if (!active) return;
    setActiveBreak(null);
    const row = findBreakRow(sheet, active.id);
    if (row === -1) return;
    const rec = readBreakRow(sheet, row);
    if (rec.status === 'done') return;
    const status = rec.status === 'started' ? 'abandoned' : 'missed';
    writeBreakFields(sheet, row, { status: status });
    try {
        editBreakMessage(rec, status === 'abandoned'
            ? `⌛ ${formatBreakTime(rec.remindedAt)} 這次休息沒做完`
            : `⌛ ${formatBreakTime(rec.remindedAt)} 這次休息錯過了`);
    } catch (e) {
        Logger.log('改寫舊提醒失敗：' + e);
    }
}

function sendBreakReminder(type, idPrefix) {
    const chatId = PropertiesService.getScriptProperties().getProperty('BREAK_CHAT_ID');
    if (!chatId) throw new Error('缺少 Script Property：BREAK_CHAT_ID');

    const sheet = getBreakSheet();
    closeActiveBreak(sheet);

    const now = Date.now();
    const rec = {
        id: (idPrefix || 'b') + now.toString(36),
        time: Utilities.formatDate(new Date(now), BREAK_TZ, 'yyyy-MM-dd HH:mm'),
        type: type,
        status: 'pending',
        snoozeCount: 0,
        remindedAt: now,
        startedAt: '',
        doneAt: '',
        steps: '',
        method: '',
        chatId: chatId,
        messageId: '',
        token: Utilities.getUuid().replace(/-/g, ''),
    };
    // 先寫入再發訊息：就算 TG 那端失敗，紀錄裡也看得到這次提醒有排到
    sheet.appendRow(BREAK_HEADERS.map(h => rec[h]));
    const row = sheet.getLastRow();
    const messageId = sendBreakMessage(rec);
    writeBreakFields(sheet, row, { messageId: messageId });
    setActiveBreak({ id: rec.id, snoozeUntil: 0 });
    return rec.id;
}

function resendSnoozedBreak(active) {
    const sheet = getBreakSheet();
    const row = findBreakRow(sheet, active.id);
    if (row === -1) { setActiveBreak(null); return; }
    const rec = readBreakRow(sheet, row);
    if (rec.status !== 'snoozed') { setActiveBreak({ id: active.id, snoozeUntil: 0 }); return; }
    const messageId = sendBreakMessage(rec);
    writeBreakFields(sheet, row, { status: 'pending', messageId: messageId });
    setActiveBreak({ id: active.id, snoozeUntil: 0 });
}

// ── 滑手機計時 ──
// 下班滑手機時用：Siri 捷徑（action=phoneStart / phoneStop，帶 APP_SECRET）或在 TG 打「滑手機」／「不滑了」，
// 開始計時 PHONE_TIMER_MIN 分鐘，到點由 breakTick 發一則護眼提醒（任何時段都可用）。
// 已經在計時就不重設，所以捷徑可以掛在「打開某個 App 時」自動執行。
//
// 會一直循環到說「不滑了」：
//   護眼做完 → 從做完那刻再計時 20 分
//   按了「⏰ N 分後」→ 延後那次重送後再算 20 分
//   提醒發出 20 分都沒打開 → 算一次沒理，再發一次；連續 PHONE_IGNORE_LIMIT 次沒理就自動停止
// PHONE_TIMER = { startAt, dueAt, breakId（目前等回應的那則提醒，沒有就是在等第一次）, ignored }
const PHONE_TIMER_MIN = 20;
const PHONE_IGNORE_LIMIT = 2;

function matchPhoneCommand(text) {
    const t = String(text || '').trim().replace(/[。！!～~啦囉]+$/, '');
    if (/^(我想|我要|開始)?滑手機$/.test(t) || t === '📱') return 'start';
    // 前面可以加「我／我先」（例：我不滑了），漏掉的話會被當成感恩／集合A 問要存哪一種
    if (/^(我先?)?(不滑了|不要滑了|滑完了|停止滑手機|取消滑手機)$/.test(t)) return 'stop';
    return null;
}

function getPhoneTimer() {
    try {
        return JSON.parse(PropertiesService.getScriptProperties().getProperty('PHONE_TIMER') || 'null');
    } catch (e) {
        return null;
    }
}

function setPhoneTimer(timer) {
    const props = PropertiesService.getScriptProperties();
    if (timer) props.setProperty('PHONE_TIMER', JSON.stringify(timer));
    else props.deleteProperty('PHONE_TIMER');
}

// 確認訊息靜音發送：是自己剛觸發的，不需要手錶震
function phoneTimerNotice(text) {
    breakSilentNotice(text);
}

function startPhoneTimer(fromTg) {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) throw new Error('忙碌中，請再試一次');
    let message;
    try {
        const existing = getPhoneTimer();
        if (existing && Date.now() < existing.dueAt) {
            const runningMsg = existing.breakId
                ? '已經在計時了，先把剛剛那則護眼做完'
                : `已經在計時了，${formatBreakTime(existing.dueAt)} 提醒你休息`;
            // 捷徑重複觸發（例如每次打開 App）時不洗版，只有在 TG 打字問才回
            if (fromTg) message = runningMsg;
            return { status: 'running', dueAt: existing.dueAt, message: runningMsg };
        }
        const now = Date.now();
        const dueAt = now + PHONE_TIMER_MIN * 60 * 1000;
        setPhoneTimer({ startAt: now, dueAt: dueAt });
        message = `開始計時，${formatBreakTime(dueAt)} 提醒你休息`;
        return { status: 'started', dueAt: dueAt, message: message };
    } finally {
        lock.releaseLock();
        if (message) phoneTimerNotice('📱 ' + message);
    }
}

// 計時到了（breakTick 呼叫，已持有 lock）
// phone.breakId 是「目前在等回應的那則」：滑手機自己發的，或是蓋掉它／讓它延後的上班排程提醒。
// 上班時間排程每 20 分一則（:10 / :30 / :50），滑手機的提醒幾乎都會在下次計時到之前被蓋掉，
// 所以沒理的判斷要看「現在等回應的那則」，不能只看滑手機自己那則，不然永遠數不到上限
function phoneTimerDue(phone) {
    let ignored = Number(phone.ignored) || 0;
    const active = getActiveBreak();
    if (phone.breakId) {
        if (!active) {
            ignored = 0; // 做完會清掉 active：有在回應
        } else {
            const sheet = getBreakSheet();
            const row = findBreakRow(sheet, active.id);
            const rec = row === -1 ? null : readBreakRow(sheet, row);
            // 從沒打開、也沒按過延後才算沒理（被新提醒蓋掉的會變 missed）
            const untouched = rec && (rec.status === 'pending' || rec.status === 'missed') &&
                !(Number(rec.snoozeCount) || 0);
            ignored = untouched ? ignored + 1 : 0;
        }
    }
    if (ignored >= PHONE_IGNORE_LIMIT) {
        setPhoneTimer(null);
        phoneTimerNotice(`📱 連續 ${PHONE_IGNORE_LIMIT} 次提醒都沒理，滑手機計時先停了`);
        return;
    }
    const now = Date.now();
    // 有別的提醒（上班的排程提醒）還沒結束：不要蓋掉它，滑手機這邊晚 20 分再說，下次改看那則有沒有理
    if (active && active.id !== phone.breakId) {
        setPhoneTimer(Object.assign({}, phone, { dueAt: now + PHONE_TIMER_MIN * 60 * 1000, breakId: active.id, ignored: ignored }));
        return;
    }
    const breakId = sendBreakReminder('eye', 'p');
    setPhoneTimer({ startAt: phone.startAt, dueAt: now + PHONE_TIMER_MIN * 60 * 1000, breakId: breakId, ignored: ignored });
}

// 滑手機那則提醒做完：從現在起再計時（markBreakDone 呼叫，已持有 lock）
function phoneTimerOnBreakDone(id) {
    const phone = getPhoneTimer();
    if (!phone || phone.breakId !== id) return;
    setPhoneTimer({ startAt: phone.startAt, dueAt: Date.now() + PHONE_TIMER_MIN * 60 * 1000, breakId: null, ignored: 0 });
}

// 滑手機那則提醒按了延後：等延後重送後再算 20 分，也算有理
function phoneTimerOnSnooze(id, until) {
    const phone = getPhoneTimer();
    if (!phone || phone.breakId !== id) return;
    setPhoneTimer(Object.assign({}, phone, { dueAt: until + PHONE_TIMER_MIN * 60 * 1000, ignored: 0 }));
}

function stopPhoneTimer() {
    const existing = getPhoneTimer();
    setPhoneTimer(null);
    const message = existing ? '好，滑手機計時停止了' : '目前沒有在計時';
    phoneTimerNotice('📱 ' + message);
    return { status: 'stopped', message: message };
}

// 手動測試用：1 分鐘後就提醒
function testPhoneTimer() {
    setPhoneTimer({ startAt: Date.now(), dueAt: Date.now() + 60 * 1000 });
}

// 「⏰ N 分後」按鈕（callback_data = bsnz:<id>:<分鐘>）
function handleBreakSnooze(callbackQuery) {
    const [, id, minStr] = String(callbackQuery.data).split(':');
    const minutes = Number(minStr) || 5;
    tgApi('answerCallbackQuery', { callback_query_id: callbackQuery.id });

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return telegramResponse({ success: false, error: 'busy' });
    try {
        const active = getActiveBreak();
        const sheet = getBreakSheet();
        const row = findBreakRow(sheet, id);
        if (row === -1) return telegramResponse({ success: true, ignored: true });
        const rec = readBreakRow(sheet, row);

        // 已經被下一次提醒取代、或已經做完的舊訊息：不再延後
        if (!active || active.id !== id || ['pending', 'snoozed', 'started'].indexOf(rec.status) === -1) {
            return telegramResponse({ success: true, ignored: true });
        }

        const until = Date.now() + minutes * 60 * 1000;
        writeBreakFields(sheet, row, { status: 'snoozed', snoozeCount: (Number(rec.snoozeCount) || 0) + 1 });
        setActiveBreak({ id: id, snoozeUntil: until });
        phoneTimerOnSnooze(id, until);
        editBreakMessage(rec, `⏰ ${formatBreakTime(until)} 再提醒你（第 ${(Number(rec.snoozeCount) || 0) + 1} 次延後）`);
        return telegramResponse({ success: true });
    } finally {
        lock.releaseLock();
    }
}

// 休息頁回報：breakStart（打開頁面）／breakDone（做完）／breakEyeStart、breakEyeFar（護眼兩段，後端計時）
function handleBreakAction(body) {
    if (body.action === 'breakEyeStart' || body.action === 'breakEyeFar') return handleBreakEye(body);

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return jsonResponse({ success: false, error: '忙碌中，請再試一次' });
    let doneRec = null;
    let doneText = '';
    try {
        const found = loadBreakForAction(body);
        if (found.error) return found.error;
        const { sheet, row, rec } = found;

        if (body.action === 'breakStart') {
            // 錯過之後才打開也照樣讓你做；做完一樣記成 done
            if (rec.status !== 'done' && rec.status !== 'started') {
                writeBreakFields(sheet, row, { status: 'started', startedAt: Date.now() });
            }
            stopSnoozeIfActive(rec.id);
            return jsonResponse({ success: true, type: rec.type, status: rec.status === 'done' ? 'done' : 'started' });
        }

        // breakDone
        if (rec.status === 'done') return jsonResponse({ success: true, type: rec.type, status: 'done' });
        const steps = Math.max(0, Math.round(Number(body.steps) || 0));
        const method = body.method === 'timer' ? 'timer' : (rec.type === 'move' ? 'steps' : 'timer');
        markBreakDone(sheet, row, rec, { steps: rec.type === 'move' ? steps : '', method: method });
        doneRec = rec;
        doneText = rec.type === 'eye'
            ? `✅ ${formatBreakTime(rec.remindedAt)} 護眼完成`
            : `✅ ${formatBreakTime(rec.remindedAt)} 起身完成` + (method === 'steps' ? `・${steps} 步` : '（倒數＋打勾）');
    } finally {
        lock.releaseLock();
    }

    // TG 與舊表的寫入放在鎖外面，不擋住每分鐘的 breakTick
    notifyBreakDone(doneRec, doneText);
    // 舊的「每日DoWhat」表照樣打點，原本看那張表的習慣不受影響
    if (doneRec.type === 'move') {
        try { markWaterInSheet(); } catch (e) { Logger.log('❌ 每日DoWhat 寫入失敗: ' + e); }
    }
    return jsonResponse({ success: true, type: doneRec.type, status: 'done' });
}

// 找出這筆休息並驗證 token；失敗時回傳 { error: <回應> }
function loadBreakForAction(body) {
    const sheet = getBreakSheet();
    const row = body.id ? findBreakRow(sheet, body.id) : -1;
    if (row === -1) return { error: jsonResponse({ success: false, error: '找不到這次休息', code: 404 }) };
    const rec = readBreakRow(sheet, row);
    if (!body.t || String(body.t) !== String(rec.token)) return { error: unauthorizedResponse() };
    return { sheet: sheet, row: row, rec: rec };
}

// 已經打開在做了，就別再重送延後的提醒
function stopSnoozeIfActive(id) {
    const active = getActiveBreak();
    if (active && active.id === id && active.snoozeUntil) setActiveBreak({ id: id, snoozeUntil: 0 });
}

function markBreakDone(sheet, row, rec, fields) {
    const now = Date.now();
    writeBreakFields(sheet, row, Object.assign({
        status: 'done',
        doneAt: now,
        startedAt: rec.startedAt || now,
    }, fields));
    const active = getActiveBreak();
    if (active && active.id === rec.id) setActiveBreak(null);
    phoneTimerOnBreakDone(rec.id);
}

// 完成時刪掉原本的提醒、另發一則新的 ✅：改寫訊息不會跳通知，新訊息才會讓手機／Apple Watch 震一下。
// 一次休息在聊天室最後只留一則，不會越積越多
function notifyBreakDone(rec, text) {
    try {
        if (rec.messageId) tgApi('deleteMessage', { chat_id: rec.chatId, message_id: Number(rec.messageId) });
        const phone = getPhoneTimer();
        if (phone && !phone.breakId && String(rec.id).charAt(0) === 'p') {
            text += `\n📱 ${formatBreakTime(phone.dueAt)} 再提醒你，滑完了就打「不滑了」`;
        }
        const json = tgApi('sendMessage', { chat_id: rec.chatId, text: text });
        if (json.ok) {
            const sheet = getBreakSheet();
            const row = findBreakRow(sheet, rec.id);
            if (row !== -1) writeBreakFields(sheet, row, { messageId: json.result.message_id });
        }
    } catch (e) {
        Logger.log('TG 完成通知失敗：' + e);
    }
}

// 護眼分兩段，都由後端計時：
//   1. breakEyeStart：閉眼 20 秒 → TG「張開眼睛」（手機鎖著時會轉到 Apple Watch 震動）
//   2. breakEyeFar：回到畫面按「開始看遠方」→ 看遠方 20 秒 → 刪掉「張開眼睛」那則、另發 ✅ 完成
// 網頁那端就算因為鎖屏斷線，後端也會跑完（Apps Script 不會因為用戶端離開而中斷）
const BREAK_EYE_CLOSE_MS = 20 * 1000;
const BREAK_EYE_FAR_MS = 20 * 1000;
const BREAK_EYE_MSG_CACHE_SEC = 30 * 60; // 「張開眼睛」訊息 id 留多久，等使用者按看遠方後刪掉

function handleBreakEye(body) {
    const isFar = body.action === 'breakEyeFar';
    const cache = CacheService.getScriptCache();
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return jsonResponse({ success: false, error: '忙碌中，請再試一次' });
    let rec;
    try {
        const found = loadBreakForAction(body);
        if (found.error) return found.error;
        rec = found.rec;
        if (rec.status === 'done') return jsonResponse({ success: true, type: rec.type, status: 'done' });
        // 重複按（或重新整理頁面）不要跑兩輪
        const runKey = (isFar ? 'break_eye_far_' : 'break_eye_close_') + rec.id;
        if (cache.get(runKey)) return jsonResponse({ success: true, type: rec.type, status: 'running' });
        cache.put(runKey, '1', 120);
        if (rec.status !== 'started') {
            writeBreakFields(found.sheet, found.row, { status: 'started', startedAt: rec.startedAt || Date.now() });
        }
        stopSnoozeIfActive(rec.id);
    } finally {
        lock.releaseLock();
    }

    // 等待期間不持有鎖，breakTick 照常每分鐘執行
    if (!isFar) {
        Utilities.sleep(BREAK_EYE_CLOSE_MS);
        try {
            const json = tgApi('sendMessage', { chat_id: rec.chatId, text: '👀 張開眼睛，回到畫面按「開始看遠方」' });
            if (json.ok) cache.put('break_eye_msg_' + rec.id, String(json.result.message_id), BREAK_EYE_MSG_CACHE_SEC);
        } catch (e) {
            Logger.log('TG 張開眼睛提示失敗：' + e);
        }
        return jsonResponse({ success: true, type: rec.type, status: 'closed' });
    }

    Utilities.sleep(BREAK_EYE_FAR_MS);
    const lock2 = LockService.getScriptLock();
    lock2.waitLock(20000);
    try {
        const sheet = getBreakSheet();
        const row = findBreakRow(sheet, rec.id);
        const latest = readBreakRow(sheet, row);
        if (latest.status !== 'done') markBreakDone(sheet, row, latest, { method: 'timer' });
        rec = latest;
    } finally {
        lock2.releaseLock();
    }
    const openMsgId = cache.get('break_eye_msg_' + rec.id);
    if (openMsgId) {
        try { tgApi('deleteMessage', { chat_id: rec.chatId, message_id: Number(openMsgId) }); } catch (e) { }
    }
    notifyBreakDone(rec, `✅ ${formatBreakTime(rec.remindedAt)} 護眼完成`);
    return jsonResponse({ success: true, type: rec.type, status: 'done' });
}

// App 儀表板用：最近 N 天的休息紀錄（不回傳 token 與 TG 訊息資訊）
function listBreaks(days) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BREAK_SHEET_NAME);
    if (!sheet || sheet.getLastRow() < 2) return [];
    const since = Date.now() - Math.min(Math.max(days, 1), 60) * 24 * 60 * 60 * 1000;
    const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, BREAK_HEADERS.length).getValues();
    const pick = ['id', 'type', 'status', 'snoozeCount', 'remindedAt', 'startedAt', 'doneAt', 'steps', 'method'];
    return values
        .filter(v => Number(v[BREAK_HEADERS.indexOf('remindedAt')]) >= since)
        .map(v => {
            const obj = {};
            pick.forEach(h => {
                const val = v[BREAK_HEADERS.indexOf(h)];
                obj[h] = ['snoozeCount', 'remindedAt', 'startedAt', 'doneAt', 'steps'].indexOf(h) !== -1
                    ? (Number(val) || 0) : String(val);
            });
            return obj;
        });
}

// =============================================================
// 感恩／集合A 收件匣：TG 傳進來的內容先用公鑰加密存著，App 解鎖時取回
// =============================================================
// 感恩與集合A 都是在瀏覽器端用使用者密碼加密的，後端拿不到那把鑰匙。所以 App 解鎖時
// 另外產生一組 RSA 金鑰：公鑰（只能加密）放在隱藏卡片 __crystal_inbox_key__ 給這裡用，
// 私鑰用使用者密碼加密後才存進同一張卡片。TG 訊息一進來就用公鑰加密，試算表從頭到尾
// 不會出現明文（試算表有版本記錄，存過明文就算刪掉也查得到）。
//
// TG 的寫法（只認 BREAK_CHAT_ID 這個本人的聊天室）：
//   感恩：… ／ 感謝：… ／ 🙏 …   → 感恩，開頭不寫進內容
//   謝謝… ／ 感恩… ／ 感謝…（沒有冒號）→ 感恩，整句照存
//   A：… ／ 集合A：…（下一行可接「非A：…」）→ 集合A
//   回覆 bot 的「已收到集合A」那則 → 補到那則的非A
//   其他文字 → bot 問要存成哪一種
// 收到後 bot 會刪掉原訊息，只留一則不含內容的回條。
// =============================================================

const INBOX_SHEET_NAME = '收件匣';
const INBOX_HEADERS = ['id', 'kind', 'at', 'cipher', 'ref'];
const INBOX_KEY_CARD_ID = '__crystal_inbox_key__';
const INBOX_CHOICE_TTL_SEC = 6 * 60 * 60; // 沒打開頭的訊息，等選類型最多多久（CacheService 上限）
const INBOX_BELIEF_MSG_KEEP = 100; // 記住最近幾則「已收到集合A」回條，用來對應回覆的非A

function getInboxSheet() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(INBOX_SHEET_NAME);
    if (!sheet) {
        sheet = ss.insertSheet(INBOX_SHEET_NAME);
        sheet.getRange(1, 1, 1, INBOX_HEADERS.length).setValues([INBOX_HEADERS]);
        sheet.setFrozenRows(1);
    }
    return sheet;
}

// ── 解析 ──

function parseJournalMessage(text) {
    const t = String(text || '').trim();
    let m;
    if ((m = t.match(/^(?:感恩|感謝)\s*[:：]\s*([\s\S]+)$/))) return { kind: 'gratitude', payload: { text: m[1].trim() } };
    if ((m = t.match(/^🙏\s*[:：]?\s*([\s\S]+)$/))) return { kind: 'gratitude', payload: { text: m[1].trim() } };
    if (/^(?:謝謝|感謝|感恩)/.test(t)) return { kind: 'gratitude', payload: { text: t } };
    m = t.match(/^(?:集合\s*[AＡ]|[AＡ])\s*[:：]\s*([\s\S]+)$/i) || t.match(/^集合\s*[AＡ]\s+([\s\S]+)$/i);
    if (m) {
        const parts = m[1].split(/\n\s*非\s*[AＡ]\s*[:：]?\s*/i);
        const belief = parts[0].trim();
        if (belief) return { kind: 'belief', payload: { text: belief, reframe: parts.slice(1).join('\n').trim() } };
    }
    if (/^非\s*[AＡ]\s*[:：]?/i.test(t)) return { kind: 'orphanReframe' };
    return null;
}

function stripReframePrefix(text) {
    return String(text || '').trim().replace(/^非\s*[AＡ]\s*[:：]?\s*/i, '').trim();
}

// ── TG 進來 ──

function handleJournalMessage(message, rawText) {
    const chatId = message.chat.id;
    const parsed = parseJournalMessage(rawText);
    if (parsed && parsed.kind === 'orphanReframe') {
        breakSilentNotice('要補非A，請長按那則「🅰️ 已收到集合A」→ 回覆，再打非A 的內容');
        return;
    }
    if (parsed) {
        inboxReceive(message, parsed.kind, parsed.payload, '');
        return;
    }
    // 沒有開頭：先加密放進快取，問要存成哪一種
    const cipher = inboxEncrypt(JSON.stringify({ text: String(rawText).trim() }));
    if (!cipher) { inboxMissingKeyNotice(); return; }
    const sid = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    CacheService.getScriptCache().put('inbq_' + sid, JSON.stringify({
        cipher: cipher, at: Date.now(), userMsgId: message.message_id,
    }), INBOX_CHOICE_TTL_SEC);
    tgApi('sendMessage', {
        chat_id: chatId,
        text: '要存成哪一種？',
        disable_notification: true,
        reply_to_message_id: message.message_id,
        reply_markup: {
            inline_keyboard: [[
                { text: '🙏 感恩', callback_data: `inbq:${sid}:g` },
                { text: '🅰️ 集合A', callback_data: `inbq:${sid}:a` },
                { text: '取消', callback_data: `inbq:${sid}:x` },
            ]],
        },
    });
}

function inboxReceive(message, kind, payload, ref) {
    if (!payload.text) {
        breakSilentNotice('⚠️ 內容是空的，沒有存');
        return;
    }
    const cipher = inboxEncrypt(JSON.stringify(payload));
    if (!cipher) { inboxMissingKeyNotice(); return; } // 原訊息留著，設定好之後可以再傳一次
    const item = inboxAppend(kind, cipher, Date.now(), ref);
    tgDeleteQuietly(message.chat.id, message.message_id);
    const sent = tgApi('sendMessage', {
        chat_id: message.chat.id,
        text: inboxReceiptText(kind, payload, item.at),
        disable_notification: true,
    });
    if (kind === 'belief' && sent.ok) inboxRememberBeliefMessage(sent.result.message_id, item.id);
}

function handleInboxChoice(callbackQuery) {
    const [, sid, choice] = String(callbackQuery.data).split(':');
    tgApi('answerCallbackQuery', { callback_query_id: callbackQuery.id });
    const chatId = callbackQuery.message.chat.id;
    const botMsgId = callbackQuery.message.message_id;
    const cache = CacheService.getScriptCache();
    const raw = cache.get('inbq_' + sid);
    if (!raw) {
        tgApi('editMessageText', { chat_id: chatId, message_id: botMsgId, text: '⌛ 這則等太久已失效，請再傳一次' });
        return telegramResponse({ success: true, expired: true });
    }
    cache.remove('inbq_' + sid);
    const pending = JSON.parse(raw);
    tgDeleteQuietly(chatId, pending.userMsgId);
    if (choice === 'x') {
        tgApi('editMessageText', { chat_id: chatId, message_id: botMsgId, text: '已取消，沒有存' });
        return telegramResponse({ success: true });
    }
    const kind = choice === 'a' ? 'belief' : 'gratitude';
    const item = inboxAppend(kind, pending.cipher, pending.at, '');
    tgApi('editMessageText', { chat_id: chatId, message_id: botMsgId, text: inboxReceiptText(kind, {}, item.at) });
    if (kind === 'belief') inboxRememberBeliefMessage(botMsgId, item.id);
    return telegramResponse({ success: true });
}

function inboxReceiptText(kind, payload, at) {
    const time = Utilities.formatDate(new Date(at), BREAK_TZ, 'M/d HH:mm');
    if (kind === 'gratitude') return `🙏 已收到感恩（${time}）`;
    if (kind === 'reframe') return `🔁 已收到非A（${time}）`;
    return payload.reframe
        ? `🅰️ 已收到集合A＋非A（${time}）`
        : `🅰️ 已收到集合A（${time}）\n要補非A：長按這則 → 回覆`;
}

function inboxMissingKeyNotice() {
    breakSilentNotice('⚠️ 收件匣還沒設定好，這則沒有存：請先更新 App，到「集合A｜非A」解鎖一次再傳');
}

function tgDeleteQuietly(chatId, messageId) {
    try {
        tgApi('deleteMessage', { chat_id: chatId, message_id: Number(messageId) });
    } catch (e) {
        Logger.log('刪除 TG 訊息失敗：' + e);
    }
}

function inboxRememberBeliefMessage(botMsgId, inboxId) {
    const props = PropertiesService.getScriptProperties();
    let map;
    try { map = JSON.parse(props.getProperty('INBOX_BELIEF_MSGS') || '{}'); } catch (e) { map = {}; }
    map[String(botMsgId)] = inboxId;
    const keys = Object.keys(map);
    if (keys.length > INBOX_BELIEF_MSG_KEEP) {
        keys.sort((a, b) => Number(a) - Number(b)).slice(0, keys.length - INBOX_BELIEF_MSG_KEEP)
            .forEach(k => { delete map[k]; });
    }
    props.setProperty('INBOX_BELIEF_MSGS', JSON.stringify(map));
}

function inboxBeliefIdForMessage(botMsgId) {
    try {
        const map = JSON.parse(PropertiesService.getScriptProperties().getProperty('INBOX_BELIEF_MSGS') || '{}');
        return map[String(botMsgId)] || null;
    } catch (e) {
        return null;
    }
}

// ── 收件匣存取 ──

function inboxAppend(kind, cipher, at, ref) {
    const id = 'i' + Number(at).toString(36) + Utilities.getUuid().replace(/-/g, '').slice(0, 6);
    getInboxSheet().appendRow([id, kind, at, cipher, ref || '']);
    return { id: id, at: at };
}

function inboxList() {
    const sheet = getInboxSheet();
    const last = sheet.getLastRow();
    if (last < 2) return [];
    return sheet.getRange(2, 1, last - 1, INBOX_HEADERS.length).getValues()
        .filter(r => r[0])
        .map(r => ({ id: String(r[0]), kind: String(r[1]), at: Number(r[2]), cipher: String(r[3]), ref: String(r[4] || '') }));
}

// App 已經寫進加密紀錄並推上雲端之後才呼叫
function inboxAck(ids) {
    if (!Array.isArray(ids) || !ids.length) return 0;
    const want = {};
    ids.forEach(id => { want[String(id)] = true; });
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
        const sheet = getInboxSheet();
        const last = sheet.getLastRow();
        if (last < 2) return 0;
        const col = sheet.getRange(2, 1, last - 1, 1).getValues();
        let deleted = 0;
        for (let i = col.length - 1; i >= 0; i--) {
            if (want[String(col[i][0])]) { sheet.deleteRow(i + 2); deleted++; }
        }
        return deleted;
    } finally {
        lock.releaseLock();
    }
}

// ── RSA-OAEP（SHA-256）加密 ──
// Apps Script 沒有 Web Crypto，這裡用 BigInt 自己做，格式跟瀏覽器的
// crypto.subtle.decrypt({ name: 'RSA-OAEP' }) 相容。一個區塊塞不下就切成多塊，
// 輸出 "r1.<base64>.<base64>…"。BigInt 一律用 BigInt() 建立、不用 0n 字面值：
// 萬一執行環境不支援，壞的只有這個功能，不會讓整個檔案解析失敗。

function getInboxPublicKey() {
    const sheet = getSheet();
    const cell = sheet.createTextFinder(INBOX_KEY_CARD_ID).matchEntireCell(true).findNext();
    if (!cell) return null;
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const meaningCol = headers.indexOf('meaning');
    if (meaningCol === -1) return null;
    try {
        const data = JSON.parse(sheet.getRange(cell.getRow(), meaningCol + 1).getValue() || '{}');
        return data.pub && data.pub.n && data.pub.e ? data.pub : null;
    } catch (e) {
        return null;
    }
}

function inboxUnsigned(bytes) {
    return Array.prototype.map.call(bytes, b => b & 255);
}

function inboxSigned(bytes) {
    return bytes.map(b => (b > 127 ? b - 256 : b));
}

function inboxSha256(bytes) {
    return inboxUnsigned(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, inboxSigned(bytes)));
}

function inboxMgf1(seed, len) {
    let out = [];
    for (let c = 0; out.length < len; c++) {
        out = out.concat(inboxSha256(seed.concat([(c >>> 24) & 255, (c >>> 16) & 255, (c >>> 8) & 255, c & 255])));
    }
    return out.slice(0, len);
}

function inboxToBigInt(bytes) {
    let hex = '';
    bytes.forEach(b => { hex += (b < 16 ? '0' : '') + b.toString(16); });
    return BigInt('0x' + (hex || '0'));
}

function inboxModPow(base, exp, mod) {
    const ZERO = BigInt(0), ONE = BigInt(1), TWO = BigInt(2);
    let result = ONE;
    base = base % mod;
    while (exp > ZERO) {
        if (exp % TWO === ONE) result = (result * base) % mod;
        exp = exp / TWO;
        base = (base * base) % mod;
    }
    return result;
}

function inboxB64urlToBytes(str) {
    let s = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return inboxUnsigned(Utilities.base64Decode(s));
}

// Utilities.getUuid() 底層是 Java 的 SecureRandom；不用 Math.random()（不是密碼學等級）
function inboxRandomBytes(n) {
    let out = [];
    while (out.length < n) {
        const blob = Utilities.newBlob('').setDataFromString(Utilities.getUuid() + Utilities.getUuid() + Date.now(), 'UTF-8');
        out = out.concat(inboxSha256(inboxUnsigned(blob.getBytes())));
    }
    return out.slice(0, n);
}

function inboxOaepEncryptBlock(msg, n, e, k) {
    const hLen = 32;
    const lHash = inboxSha256([]);
    const ps = new Array(k - msg.length - 2 * hLen - 2).fill(0);
    const db = lHash.concat(ps, [1], msg);
    const seed = inboxRandomBytes(hLen);
    const dbMask = inboxMgf1(seed, k - hLen - 1);
    const maskedDb = db.map((b, i) => b ^ dbMask[i]);
    const seedMask = inboxMgf1(maskedDb, hLen);
    const maskedSeed = seed.map((b, i) => b ^ seedMask[i]);
    const em = [0].concat(maskedSeed, maskedDb);
    let hex = inboxModPow(inboxToBigInt(em), e, n).toString(16);
    while (hex.length < k * 2) hex = '0' + hex;
    const out = [];
    for (let i = 0; i < k; i++) out.push(parseInt(hex.substr(i * 2, 2), 16));
    return out;
}

// 回傳 "r1.…"；還沒有公鑰（App 沒解鎖過新版）回傳 null
function inboxEncrypt(text) {
    const pub = getInboxPublicKey();
    if (!pub) return null;
    let nBytes = inboxB64urlToBytes(pub.n);
    while (nBytes.length && nBytes[0] === 0) nBytes = nBytes.slice(1);
    const k = nBytes.length;
    const n = inboxToBigInt(nBytes);
    const e = inboxToBigInt(inboxB64urlToBytes(pub.e));
    const msg = inboxUnsigned(Utilities.newBlob('').setDataFromString(text, 'UTF-8').getBytes());
    const maxLen = k - 2 * 32 - 2;
    const chunks = [];
    for (let i = 0; i < msg.length || i === 0; i += maxLen) {
        chunks.push(Utilities.base64Encode(inboxSigned(inboxOaepEncryptBlock(msg.slice(i, i + maxLen), n, e, k))));
    }
    return 'r1.' + chunks.join('.');
}

// 手動測試用：確認這個執行環境的 BigInt 與 RSA 區塊加密可以跑（不需要公鑰，不寫入任何東西）
function testInboxCrypto() {
    const n = BigInt('0x' + 'f'.repeat(512)) - BigInt(58);
    const out = inboxOaepEncryptBlock(inboxUnsigned(Utilities.newBlob('').setDataFromString('測試', 'UTF-8').getBytes()), n, BigInt(65537), 256);
    Logger.log(out.length === 256 ? '✅ BigInt／RSA 區塊加密可以跑' : '❌ 長度不對：' + out.length);
}

// =============================================================
// 影片學習：抓 YouTube 字幕、字幕存 Drive
// =============================================================
// 網頁直接跟 YouTube 拿字幕會被 CORS 擋，所以由後端代抓。
// 一般網頁版播放器給的字幕網址帶 exp=xpe，要另外附「PO token」才拿得到內容，
// 沒附就回空白；改用 InnerTube 的 Android／iOS 用戶端問播放資訊，給的字幕網址不需要 token。
// YouTube 隨時可能再改，或把 Google 機房的 IP 當成機器人擋掉，所以失敗時要回清楚的原因，
// 前端會改請使用者貼字幕檔。

const YT_CLIENTS = [
    {
        clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 34,
        userAgent: 'com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip'
    },
    {
        clientName: 'IOS', clientVersion: '20.10.4', deviceModel: 'iPhone16,2',
        userAgent: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)'
    }
];

// 中文字幕的優先順序：繁中優先，沒有才拿簡中
const YT_ZH_CODES = ['zh-TW', 'zh-Hant', 'zh-HK', 'zh', 'zh-CN', 'zh-Hans', 'zh-SG'];

function isValidVideoId(videoId) {
    return /^[A-Za-z0-9_-]{11}$/.test(String(videoId || ''));
}

function ytPlayerInfo(videoId) {
    let lastReason = '';
    for (let i = 0; i < YT_CLIENTS.length; i++) {
        const c = YT_CLIENTS[i];
        const client = { clientName: c.clientName, clientVersion: c.clientVersion, hl: 'en' };
        if (c.androidSdkVersion) client.androidSdkVersion = c.androidSdkVersion;
        if (c.deviceModel) client.deviceModel = c.deviceModel;
        try {
            const res = UrlFetchApp.fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
                method: 'post',
                contentType: 'application/json',
                headers: { 'User-Agent': c.userAgent },
                payload: JSON.stringify({ context: { client: client }, videoId: videoId }),
                muteHttpExceptions: true
            });
            if (res.getResponseCode() !== 200) {
                lastReason = c.clientName + ' HTTP ' + res.getResponseCode();
                continue;
            }
            const info = JSON.parse(res.getContentText());
            const status = info.playabilityStatus || {};
            const tracks = (((info.captions || {}).playerCaptionsTracklistRenderer || {}).captionTracks) || [];
            if (tracks.length) return { ok: true, info: info, tracks: tracks };
            lastReason = status.status === 'OK'
                ? 'noCaptions'
                : (c.clientName + ' ' + (status.status || '') + ' ' + (status.reason || '')).trim();
            // 影片本身沒有字幕，換用戶端也一樣，不必再試
            if (status.status === 'OK') return { ok: false, reason: 'noCaptions', info: info };
        } catch (err) {
            lastReason = c.clientName + ' ' + err.toString();
        }
    }
    return { ok: false, reason: lastReason || 'unknown' };
}

function ytTrackName(track) {
    const n = track.name || {};
    if (n.simpleText) return n.simpleText;
    if (n.runs) return n.runs.map(function (r) { return r.text; }).join('');
    return track.languageCode;
}

function decodeXmlEntities(s) {
    return String(s)
        .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
        .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

// 回傳 [{ s, e, t }]（毫秒、毫秒、文字）。
// 一句字幕常被拆成兩行：日文、中文直接接起來，其他語言中間補空白
function ytDownloadTrack(baseUrl, langCode) {
    const joiner = /^(ja|zh)/i.test(String(langCode || '')) ? '' : ' ';
    const url = String(baseUrl).replace(/&fmt=[^&]*/, '');
    const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return [];
    const xml = res.getContentText();
    const items = [];
    // format 3：<p t="毫秒" d="毫秒">…</p>，自動字幕裡面還會再包一層 <s>
    const pRe = /<p\b[^>]*\bt="(\d+)"[^>]*>([\s\S]*?)<\/p>/g;
    let m;
    while ((m = pRe.exec(xml))) {
        const dm = m[0].match(/\bd="(\d+)"/);
        const text = decodeXmlEntities(m[2].replace(/<[^>]+>/g, '')).replace(/\s*\n\s*/g, joiner).trim();
        if (!text) continue;
        const s = Number(m[1]);
        items.push({ s: s, e: s + (dm ? Number(dm[1]) : 2000), t: text });
    }
    // 舊格式：<text start="秒" dur="秒">…</text>
    if (!items.length) {
        const tRe = /<text\b[^>]*\bstart="([\d.]+)"(?:[^>]*\bdur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g;
        while ((m = tRe.exec(xml))) {
            const text = decodeXmlEntities(decodeXmlEntities(m[3].replace(/<[^>]+>/g, ''))).replace(/\s*\n\s*/g, joiner).trim();
            if (!text) continue;
            const s = Math.round(Number(m[1]) * 1000);
            items.push({ s: s, e: s + Math.round(Number(m[2] || 2) * 1000), t: text });
        }
    }
    items.sort(function (a, b) { return a.s - b.s; });
    // 自動字幕每一行的 d 會蓋到下一行，不截掉的話兩行會同時算「正在播」
    for (let i = 0; i < items.length - 1; i++) {
        if (items[i].e > items[i + 1].s) items[i].e = items[i + 1].s;
    }
    return items;
}

function fetchYouTubeSubs(videoId, lang) {
    try {
        if (!isValidVideoId(videoId)) return { success: false, reason: 'badVideoId', error: '影片網址不正確' };
        const base = String(lang || 'en').split('-')[0].toLowerCase();
        const got = ytPlayerInfo(videoId);
        const title = got.info && got.info.videoDetails ? got.info.videoDetails.title : '';
        if (!got.ok) {
            return {
                success: false, title: title,
                reason: got.reason === 'noCaptions' ? 'noCaptions' : 'blocked',
                error: got.reason === 'noCaptions' ? '這部影片沒有字幕' : 'YouTube 擋掉了自動抓取：' + got.reason
            };
        }
        const tracks = got.tracks;
        const sameLang = tracks.filter(function (t) { return String(t.languageCode).split('-')[0].toLowerCase() === base; });
        const manual = sameLang.filter(function (t) { return t.kind !== 'asr'; });
        const srcTrack = manual[0] || sameLang[0];
        if (!srcTrack) {
            return {
                success: false, title: title, reason: 'noLangCaptions',
                error: '這部影片沒有這個語言的字幕',
                available: tracks.map(ytTrackName)
            };
        }
        const src = ytDownloadTrack(srcTrack.baseUrl, srcTrack.languageCode);
        if (!src.length) {
            return { success: false, title: title, reason: 'blocked', error: 'YouTube 回了空白字幕（可能被擋）' };
        }

        let zh = null;
        if (base !== 'zh') {
            const zhTracks = tracks.filter(function (t) { return t.kind !== 'asr'; });
            for (let i = 0; i < YT_ZH_CODES.length && !zh; i++) {
                const hit = zhTracks.filter(function (t) { return t.languageCode === YT_ZH_CODES[i]; })[0];
                if (hit) {
                    const lines = ytDownloadTrack(hit.baseUrl, hit.languageCode);
                    if (lines.length) zh = { lang: hit.languageCode, lines: lines };
                }
            }
        }

        return {
            success: true,
            title: title,
            src: src,
            srcKind: srcTrack.kind === 'asr' ? 'youtube-asr' : 'youtube',
            srcName: ytTrackName(srcTrack),
            zh: zh
        };
    } catch (error) {
        return { success: false, reason: 'error', error: 'ytSubs error: ' + error.toString() };
    }
}

// 字幕存在 Crystal_Learning/subs/<影片ID>_<語言>.json（不公開分享）。
// 不放進「字庫」表：App 每次同步都會整張表讀回去，一部影片的字幕幾十 KB，放進去每次同步都變慢，
// 而且長影片會超過試算表單一儲存格 5 萬字的上限
function getSubsFolder() {
    const roots = DriveApp.getFoldersByName('Crystal_Learning');
    const root = roots.hasNext() ? roots.next() : DriveApp.createFolder('Crystal_Learning');
    const subs = root.getFoldersByName('subs');
    return subs.hasNext() ? subs.next() : root.createFolder('subs');
}

function subsFileName(videoId, lang) {
    if (!isValidVideoId(videoId)) throw new Error('影片 ID 不正確');
    const safeLang = String(lang || 'other').replace(/[^A-Za-z0-9-]/g, '');
    return videoId + '_' + safeLang + '.json';
}

function getVideoSubs(videoId, lang) {
    try {
        const files = getSubsFolder().getFilesByName(subsFileName(videoId, lang));
        if (!files.hasNext()) return { success: true, found: false };
        return { success: true, found: true, data: files.next().getBlob().getDataAsString('UTF-8') };
    } catch (error) {
        return { success: false, error: 'getSubs error: ' + error.toString() };
    }
}

function saveVideoSubs(videoId, lang, data) {
    try {
        if (typeof data !== 'string' || !data) return { success: false, error: '沒有字幕內容' };
        const folder = getSubsFolder();
        const name = subsFileName(videoId, lang);
        const files = folder.getFilesByName(name);
        if (files.hasNext()) files.next().setContent(data);
        else folder.createFile(name, data, 'application/json');
        return { success: true };
    } catch (error) {
        return { success: false, error: 'saveSubs error: ' + error.toString() };
    }
}

function deleteVideoSubs(videoId, lang) {
    try {
        const files = getSubsFolder().getFilesByName(subsFileName(videoId, lang));
        while (files.hasNext()) files.next().setTrashed(true);
        return { success: true };
    } catch (error) {
        return { success: false, error: 'deleteSubs error: ' + error.toString() };
    }
}

// 手動測試用：在 Apps Script 編輯器執行，確認 Google 機房抓不抓得到 YouTube 字幕（不寫入任何東西）
function testYouTubeSubs() {
    const r = fetchYouTubeSubs('arj7oStGLkU', 'ja-JP');
    Logger.log(r.success
        ? '✅ 抓到 ' + r.src.length + ' 句（' + r.srcName + '），中文：' + (r.zh ? r.zh.lang + ' ' + r.zh.lines.length + ' 句' : '無') + '，第一句：' + r.src[1].t
        : '❌ ' + r.reason + '：' + r.error);
}
