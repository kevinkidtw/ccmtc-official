# CCMTC 競賽與成果發佈系統 - 部署與架構說明書

本專案為 CCMTC 旗下三大核心服務的整合專案，採用 Docker 容器化技術進行多容器編排（Docker Compose）部署。

為了方便維護，本文件詳細記錄了**本地目錄、遠端 NAS 目錄、容器名稱與功能之間的完美對等關係**。我們已成功於 2026 年 5 月完成了命名架構重構，消除了所有中文目錄與歷史命名混淆。

---

## 🏗️ 系統架構拓撲圖 (Mermaid)

```mermaid
graph TD
    subgraph 外網存取通道 (Port 443)
        DNS[ccmtc.mooo.com] --> NGINX[Nginx 反向代理]
    end

    subgraph NAS 大專案：ccmtc-official (Docker Compose 編排)
        NGINX -->|/| Portal[ccmtc-portal <br> 埠: 3040]
        NGINX -->|/results| Results[ccmtc-results <br> 埠: 3010]
        NGINX -->|/competition| Competition[ccmtc-competition <br> 埠: 3020]
    end
    
    style DNS fill:#f9f,stroke:#333,stroke-width:2px
    style NGINX fill:#bbf,stroke:#333,stroke-width:2px
    style Results fill:#f96,stroke:#333,stroke-width:2px
    style Competition fill:#f96,stroke:#333,stroke-width:2px
    style Portal fill:#f96,stroke:#333,stroke-width:2px
```

---

## 📊 專案目錄與 Docker 容器對照表 (方案 B 重構後)

我們已將「本地資料夾」、「遠端 NAS 實體目錄」、「Docker 容器名稱」與「Compose 服務名稱」實現了 **100% 統一與一致**：

| 服務項目 | 本地資料夾名稱 | 遠端 NAS 實體目錄 | 遠端 Docker 容器名稱 | Compose 服務名稱 | 內部對照埠 | 外網映射 URL | 備註說明 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **主站入口** | `ccmtc-portal` | `/volume1/docker/ccmtc-official` (大專案根目錄) | `ccmtc-portal` | `portal` | `3040` | `https://ccmtc.tw` | 主站門戶與公告管理後台（含 PDF 附件上傳） |
| **成果發佈中心** | `ccmtc-results` | `/volume1/docker/ccmtc-results` | `ccmtc-results` | `results` | `3010` | `https://ccmtc.tw/results` | 教學簡介範本（自動折行 UI）與成果展示後台 |
| **競賽管理系統** | `ccmtc-competition` | `/volume1/docker/ccmtc-competition` | `ccmtc-competition` | `competition` | `3020` | `https://ccmtc.tw/competition` | 隊伍報名、同校迴避抽籤排序與裁判計分後台 |

> 💡 **重要防護說明**：
> * 所有專案的持久化 SQLite 資料庫 (`dev.db`) 及上傳的 PDF 檔案、照片，皆分別安全存放於各自目錄下的 `data/` 與 `uploads/` 卷冊目錄。
> * **安全備份留存**：我們已在 NAS 的 `/volume1/docker/ccmtc-backups-safety` 目錄下建立並保存了完整的遷移前資料備份，以策安全。

---

## 🚀 常用維護與部署指令

所有的容器編排均由 `/volume1/docker/ccmtc-official` 底下的 `docker-compose.yml` 統一管控。

### 1. 檢視全站容器運行狀態
```bash
cd /volume1/docker/ccmtc-official
sudo docker-compose ps
```

### 2. 限制與查看日誌 (Log Rotation)
我們已為全站三大容器套用了 **10MB (最多 3 份)** 的日誌輪轉限制，防止 NAS 硬碟爆滿。
```bash
# 查看主站日誌
sudo docker-compose logs -f portal

# 查看成果中心日誌
sudo docker-compose logs -f results

# 查看競賽系統日誌
sudo docker-compose logs -f competition
```

### 3. 課程資源功能（2026/07 新增）

主站新增「課程資源」頁面（`https://ccmtc.tw/resources`），提供課程簡報、教案、學習單、影片等資源下載：

* **前台頁面**：`/resources`，依課程名稱分組顯示，導覽列與頁尾皆有入口。
* **後台管理**：統一後台 `/admin-center` 的「📚 課程資源」分頁，可上傳檔案（存於 `uploads/` 卷冊）或填寫外部連結（如 YouTube），同課程名稱的資源會自動歸組。
* **資料表**：SQLite 新增 `CourseResource` 表，由 `migrate.js` 於容器啟動時自動建表並植入「洛克霸」課程的簡報、學習單與兩個 MakeCode 連結種子資料（種子在每次啟動時以 `INSERT OR IGNORE` 補回，從後台刪掉也會再出現）。
* **內建檔案**：洛克霸簡報與學習單隨映像檔佈署於 `ccmtc-portal/public/course-files/`，重建容器不會遺失（2026-12-03 換成 7/21 修訂版）。
* **下載檔名**（2026-12-03）：上傳檔在伺服器上是隨機名，前台下載連結帶 `?name=<原始檔名>`，`/api/uploads/[filename]` 以 `filename*=UTF-8''…` 回傳，下載到的是中文原檔名。檔名清理與標頭產生在 `src/lib/downloadName.mjs`（副檔名一律改成實際檔案類型），測試見 `tests/downloadName.test.mjs`。
* **手機版面**（2026-12-03）：寬度 ≤ 600px 時，資源列的類型標籤、預覽、下載移到第二行，標題不再被擠成一字一行（`globals.css` 的 `.res-item`）。
* **科技領域教材**（2026-12-03 上架）：11 門課、32 項資源（含 AI 燈光畫連到本中心 AI 生圖網站 `https://kevinkidtw.github.io/ai-image-portal/`）。上架前已移除檔案內「島遊多元教育工作室／島遊科學探究夏令營」等標示，原始檔在本機 `~/Documents/教學教材/科技領域`（未上架參考資料資料夾）。

### 4. 本地手動一鍵部署
各子專案目錄下皆備有 `./deploy_nas.sh` 自動化打包腳本，每次執行時會**自動打包、上傳、並在 NAS 大專案下精確 Rebuild 對應容器**，並於成功後**自動執行 `docker image prune -f` 清理懸空映像檔**。

### 5. 說明站統一架構與競賽專區（2026/11 新增）

競賽說明站、教材站改由**一份站台清單**統一管理：`ccmtc-portal/src/config/sites.mjs`。
導覽列、首頁快速入口、`/contests` 競賽專區、rewrite、middleware 通行碼驗證、登入頁全部從這份清單產生。

* **競賽專區**：`/contests`，依學年度列出所有說明站，標示公開／需通行碼／已封存。導覽列原本的「AI 教材站／機器人說明站／機關王說明站／資科訓練」四個連結合併為「競賽專區」。
* **通用登入頁**：`/guide-login?site=<key>`、`/api/guide-login`。舊網址 `/robot-login`、`/r4m-login`、`/squid-login` 自動轉過去，舊 API 端點保留；cookie 名稱與簽章訊息不變，使用者不必重新登入。
* **共用靜態容器**：新站一律放進 `ccmtc-guides`（compose 服務名 `guides`），詳見 `../ccmtc-guides/README.md`。第一個是 `/drone/`（115 學年度屏東縣無人機競賽，公開）。
* **單元測試**：`cd ccmtc-portal && npm test`（站台清單一致性、rewrite、前綴邊界、開放重導防護、簽章相容性）。
* **封存賽事**：清單中 `status: 'archived'`，網址保留、首頁撤卡、競賽專區標示「已封存」。

* **全部說明站公開（2026-11）**：無人機、機器人、機關王、魷來魷去 AI 教材站不再要求通行碼（`sites.mjs` 中 `auth: null`）。資科競賽訓練維持由 `ccmtc-router` 的註冊／登入保護（題目授權僅限教育用途），競賽專區標示「需註冊」。NAS `.env` 與 compose 裡的 `ROBOT_PASS`／`R4M_PASS`／`SQUID_PASS` 已不再使用，可保留或由管理者自行移除。

* **屏南區智創機器人競賽封存（2026-11-18）**：`ccmtc-competition` 容器已下線並移出 compose，`/competition/` 改由 `guides` 容器內的凍結鏡像提供（唯讀，網址不變，選手姓名遮蔽）。首頁的「競賽即時計分」「競賽資訊入口」卡片撤下，Hero 按鈕與頁尾改連競賽專區，競賽專區 114 學年度標示「已封存」。程式與資料庫保留在 NAS 的 `ccmtc-competition/`，備份在 `ccmtc-backups-safety/`。詳見 `../ccmtc-guides/README.md`「封存鏡像」。
* **競賽專區分區（2026-11-18）**：`sites.mjs` 每站加上 `role`。`host`＝中心辦理的競賽（主辦或承辦，`hostType` 決定徽章「中心主辦／中心承辦」），`team`＝中心隊伍參賽用的培訓與程式說明。`/contests` 依此分成兩區，各區再依學年度分組。目前中心辦理：屏南區智創機器人競賽（主辦，已封存）；參賽培訓與程式說明：無人機（中心雖列承辦單位之一，但非主要角色）、智創機器人、機關王 R4M、魷來魷去、資科競賽訓練。新增站台時務必填 `role`（單元測試會檢查）。
* **屏東縣生活科技競賽（2026-12-03）**：新增 `/lifetech/`（公開說明站）與 `/lifetech-train/`（選手培訓教材，**需通行碼**），兩站皆由 `../lifetech-guide` 產生、放在 `guides` 容器。培訓站通行碼由 portal middleware 驗證（`auth.envVar = LIFETECH_TRAIN_PASS`）；管理者需在 NAS 的 `/volume1/docker/ccmtc-official/.env` 填入值，並在同目錄 `docker-compose.yml` 的 `portal.environment` 加上 `- LIFETECH_TRAIN_PASS=${LIFETECH_TRAIN_PASS:-}`（repo 內的 `ccmtc-portal/docker-compose.yml` 已同步）。未設定時該站回 503，不會變成公開。`guides` 的 nginx 同時加上路徑檢查（含 `../`、`%2e`、`%2f`、`%5c` 回 400），避免從公開站路徑繞到培訓站。
* **魷來魷去改版（2026-12-22）**：115 版 `/squid/` 改為 `status: 'archived'`（公開、網址與內容保留，首頁加封存提示）；新增 116 備賽版 `/squid116/`，內容在 `../squid116-portal`，**需通行碼**（`auth.envVar = SQUID116_PASS`，值只由管理者寫在 NAS 的 `.env`，未設定時該站回 503）。
* **統一通行碼（2026-12-28）**：`/lifetech-train/`、`/squid116/`、`/r4m-advanced/` 共用 `sites.mjs` 的 `SHARED_AUTH`，輸入一次三站都能進。值只寫在 NAS 的 `ccmtc-official/.env`（`SITE_PASS`），未設定時三站回 503。資科競賽訓練的全班通行碼（`ccmtc-training/.env` 的 `TRAIN_PASS`）設為同一個值，換通行碼時兩邊都要改。舊的 `LIFETECH_TRAIN_PASS`、`SQUID116_PASS` 已不使用。
* **靜態容器合併（2026-11-23）**：`robot-guide`、`r4m-guide`、`squid-portal` 三個 nginx 容器併入 `guides`，`sites.mjs` 三站 `upstream` 改為 `'guides'`，compose 移除這三個服務。官網相關容器剩 `portal`、`results`、`guides` 三個。

### 6. 最新消息與教師發文後台（2026/11/23 新增）

* **公開頁面**：`/news` 列表（分類篩選、分頁）、`/news/<id>` 單篇頁（可分享、有預覽資訊）。導覽列與頁尾的「最新消息」連 `/news`。
* **卡片與消息的分工**：卡片＝長期入口（整學年都會用到的系統、說明站），消息＝有日期的事件（報名、成績、研習）。
  首頁快速入口只有三張：競賽專區、教學成果發佈、課程資源（連 `/resources`，即「課程與資源」頁）；各說明站、教材站、榮譽榜一律從競賽專區進入（`sites.mjs` 已移除 `featured` 欄位）。Hero 只留「了解更多」按鈕。
  快速入口正下方是精簡消息條，只列最新 3 則標題（依發布時間，不看置頂；置頂只影響 `/news` 排序）。
  消息若綁定站台且在 30 天內發布，`/contests` 該站卡片右上角顯示「NEW · 有新消息」徽章，首頁「競賽專區」卡片也會顯示並連到最新那則。
* **教師後台**：`/news-admin`。教師用帳號密碼登入，可發文、上傳附件（20 MB，僅 PDF／Office／圖片／ZIP，不收 SVG／HTML）、修改／刪除自己的消息、修改自己的密碼。教師的內文一律以純文字處理（跳脫 HTML、網址自動轉連結），不能置頂。
* **帳號與審核**：管理者在 `/admin-center/<ADMIN_TOKEN>` 底部「教師帳號管理」建立帳號。初始密碼由伺服器隨機產生、只顯示一次，請轉交教師本人。勾「直接發布」的帳號發文立即上線；其餘進入後台最上方「待審核」，按「通過並發布」或「退回」（可附原因，教師端看得到）。帳號不刪除只停用；重設密碼或停用後，該教師所有登入立即失效。
* **管理者公告**：仍在 `/admin-center` 發，維持可貼 HTML（例如榮譽榜公告），另可選「相關網站」（`sites.mjs` 的站），單篇頁會顯示前往該站的卡片。
* **資料表**：`Announcement` 新增 `status`、`contentFormat`、`siteKey`、`authorId`、`authorName`、`reviewNote`、`publishedAt`；新增 `Teacher`。由 `migrate.js` 於容器啟動時自動補欄位，既有公告視為已發布的 HTML。上線前資料庫備份：`ccmtc-backups-safety/ccmtc-portal-dev.db.before-news-20261123-1456`。
* **安全設計**：密碼以 scrypt 加鹽雜湊；登入狀態是 HMAC 簽章 cookie（HttpOnly、SameSite=Lax、7 天），金鑰由既有 `ADMIN_TOKEN` 衍生，不需新增 `.env` 設定（改 `ADMIN_TOKEN` 會讓所有教師登入失效）；寫入 API 檢查同源；登入失敗 15 分鐘內同 IP＋帳號 5 次即暫停。
* **測試**：`npm test` 含 `tests/news.test.mjs`（密碼、session、內文跳脫、附件白名單、輸入驗證）。

### 7. 好站分享（2026/12/02 新增）

* **位置**：首頁「服務範圍與教學成果」與「聯絡我們」之間（錨點 `/#links`），導覽列與頁尾「快速連結」都有入口。
* **清單**：`ccmtc-portal/src/config/friendSites.mjs`。新增網站只要在 `FRIEND_SITES` 加一筆（`name`、`by`、`icon`、`category`、`desc`、`tags`、`url`），分類須是 `FRIEND_CATEGORIES`（程式設計／數位自造／新興科技／教學資源）之一。同分類放一起，老師推薦的站在前、領域常用站在後。
* **呈現**：卡片式，依分類配色、可用分類按鈕篩選。「全部」檢視各分類輪流排列，超過 6 站時預設收合（只露前兩排＋「展開全部」按鈕）；單一分類不收合。外連一律開新分頁（`noopener noreferrer`）。
* **測試**：`tests/friendSites.test.mjs` 檢查欄位完整、網址 https 且不重複、分類存在、輪流排序不漏站。
* **黃信惠的瘋狂教室工具（2026-12-10）**：從 <https://www.davidhuanglab.com/tools/> 挑 8 個加入。數位自造：PCB 電路板外殼生成器、IKEA SKÅDIS 洞洞板收納盒（中心有 3D 列印與收納需求）、AI 疊形 CAD、雷切鑲嵌拼圖產生器、Arduino 麵包板接線助手（接在 Laserform 後）；教學資源：中英打字練習、教學時鐘與課堂倒數、線上抽籤程式（接在阿玉教學網後）。目前共 29 站。

### 8. 課程與資源、服務與成果合併（2026/12/02）

導覽列由 8 項＋「教學成果 ↗」按鈕精簡為 7 項、無按鈕：
關於中心｜課程與資源｜競賽專區｜最新消息｜服務與成果｜好站分享｜聯絡我們。
寬度 ≤940px 品牌名改短稱「CCMTC」，≤800px 改漢堡選單（7 項含全名約需 910px）。頁尾「快速連結」同步。

* **課程與資源**（原「課程服務」＋「課程資源」）
  * 五大課程類別集中在 `ccmtc-portal/src/config/courseCategories.mjs`（key：`craft` 傳統工藝、`maker` 數位自造、`circuit` 電子電路、`tech` 新興科技、`code` 程式設計），首頁與 `/resources` 共用 `CourseCategoryCards` 元件。
  * `CourseResource` 新增 `category`（可空，存上述 key；空值或未知類別在前台歸「其他」）。`migrate.js` 啟動時補欄位，並把「洛克霸出任務！麥克納姆輪全向移動挑戰」的空值補成 `tech`（不覆蓋後台改過的值）。
  * 首頁「五大課程類別」卡片可點，顯示各類資源數，連到 `/resources?cat=<key>#list`。`/resources` 改名「課程與資源」，上方類別卡兼篩選，下方依「類別 → 課程」列資源。網址不變。
  * 後台 `/admin-center` 新增資源時必選類別（選既有課程名稱會自動帶入該課程的類別）；列表可直接改類別，**以課程為單位**（同名課程的資源一起改）。API 會拒絕未知類別（400）。
* **服務與成果**（原「服務範圍」＋「教學成果」）
  * 首頁區塊改名「服務範圍與教學成果」（錨點仍是 `/#service-area`）。portal 伺服器端讀 `results` 容器的 `/results/api/gallery`（`src/lib/resultsFeed.js`，Docker 內網、3 秒逾時）：鄉鎮卡顯示已到校學校數與成果篇數、統計改為即時成果篇數與照片數、下方列最新 4 篇成果照片。讀不到時鄉鎮卡與固定統計照常顯示，不會讓首頁掛掉。
  * 鄉鎮卡連到 `/results?town=<鄉鎮>`；`ccmtc-results` 首頁新增「依鄉鎮篩選」，篩選結果寫回網址。
  * 學校→鄉鎮對照：`src/config/schoolTowns.mjs`，**portal 與 ccmtc-results 各一份、內容必須相同**（兩容器各自建置）；portal 的 `tests/schoolTowns.test.mjs` 會比對兩份。清單外的學校依「分校前的本校名」或「校名含鄉鎮名」判斷（南灣分校屬恆春、龍泉分校屬水泉國小，由中心確認）。新學校對不到鄉鎮時不會出錯，只是不列入鄉鎮統計，請補進清單。
  * 本機預覽讀正式站公開資料：建置與啟動都帶 `RESULTS_PROXY_URL=https://ccmtc.tw`（`/api/images` 的 rewrite 在建置時寫死，所以建置時也要帶）。
* **部署**：這次 portal 與 results 都有改，兩個都要部署（各自的 `deploy_nas.sh`）。
* **測試**：`tests/courseCategories.test.mjs`、`tests/schoolTowns.test.mjs`、`tests/resultsFeed.test.mjs`。

### 9. 後台整合與教師上傳入口（2026/12/02）

主站與成果系統原本各有一個後台，現在統一到主站：

* **入口**：`https://ccmtc.tw/admin-center`。登入機制已於同日改為 cookie，見第 10 節。
* **分頁**：📢 最新消息（含待審核，有待審時分頁顯示紅色數字）｜👩‍🏫 教師帳號｜📚 課程資源｜📸 教學成果。目前分頁記在網址 `#news`／`#teachers`／`#resources`／`#results`（也接受 `?tab=`），重新整理不會跳回第一頁。右上有「登出」。
* **教學成果分頁**（`admin-center/ResultsAdmin.jsx`）：資料仍在 `results` 容器，經 `/results/*` rewrite 同網域呼叫它的 API。功能有成果列表（搜尋學校／教師／主題、編輯、下載、刪除）、備份全部成果、簡介範本新增與刪除。「編輯」仍開成果系統的 `/results/admin/edit/<id>`，存檔或返回會回到這個分頁。
* **教師上傳路徑（公開、不需登入）**：`https://ccmtc.tw/results/portal-upload-center`。教學成果分頁最上方有這個網址與「複製網址」按鈕，可直接轉給到校授課的教師；後台登入頁也有連結。
* **舊網址**：`/results/admin`、`/results/admin/<token>` 由 `ccmtc-results/next.config.mjs` 的 redirects 導到 `/admin-center`（教學成果分頁），舊書籤仍可用。成果系統原本的登入頁、列表頁、登入 API 已移除。
* **權限修正**：成果系統「刪除範本」API 原本不用驗證，改為需要 `ADMIN_TOKEN`；「新增範本」維持公開（教師在上傳頁可存自己的範本）。
* **部署**：portal 與 results 都有改，兩個都要部署。
* **測試**：`ccmtc-results` 新增 `npm test`（`tests/redirects.test.mjs` 檢查舊網址導向）。本機端對端測試時兩個服務帶同一組測試用 `ADMIN_TOKEN`，portal 建置與啟動都帶 `RESULTS_PROXY_URL=http://127.0.0.1:3010`。

### 10. 管理者登入改用 cookie（2026/12/02）

原本「密碼＝`ADMIN_TOKEN`」，登入後 token 直接放在網址 `/admin-center/<token>` 與每支 API 的 `?token=`，等於拿到網址就登入、也能繞過登入頁直接猜 token。改為：

* **兩組設定，分工不同**（都只寫在 NAS 的 `/volume1/docker/ccmtc-official/.env`）：
  * `ADMIN_PASSWORD`：後台登入密碼，自己好記的長密語（建議 12 字以上）。**未設定時暫用 `ADMIN_TOKEN` 登入**，所以部署前後不會斷線。
  * `ADMIN_TOKEN`：系統內部用，簽登入 cookie、教師登入 cookie 的金鑰也由它衍生。不用記，也不再出現在網址。建議 `openssl rand -hex 24` 產生；**更換它會讓所有管理者與教師的登入立即失效**。
* **流程**：`/admin-center` 載入時問 `GET /api/admin/session`，未登入顯示登入框 → `POST /api/admin/login` 比對 `ADMIN_PASSWORD` → 成功發 `ccmtc_admin` cookie（HttpOnly、SameSite=Strict、正式站加 Secure、12 小時）→ 直接顯示後台。`POST /api/admin/logout` 清 cookie。後台網址固定是 `/admin-center`（分頁用 `#results` 等）。
* **cookie 內容**：`v1.<到期時間>.<HMAC 簽章>`，沒有任何機密。簽章與驗證在 `src/lib/adminSession.mjs`，**portal 與 ccmtc-results 各一份、內容必須相同**（`tests/adminSession.test.mjs` 會比對）；成果系統收到經 `/results/*` rewrite 轉進來的同一個 cookie，用同一組 `ADMIN_TOKEN` 驗證。
* **所有管理 API** 改用 `isAdmin(req)`（portal `src/lib/adminAuth.js`、results `src/lib/adminAuth.js`）：有效 cookie，或 `x-admin-token` 標頭（給腳本用）。網址 `?token=` 暫時保留為過渡相容，後台頁面已不使用，之後可移除。
* **登入次數限制**：同一 IP 15 分鐘失敗 5 次，或全站 15 分鐘失敗 30 次，就鎖 15 分鐘（後者是防假造 IP 分散猜測；代價是被大量猜測時管理者也要等 15 分鐘，或重啟 portal 容器解鎖）。計數在記憶體，容器重啟歸零。
* **用戶端 IP**（`src/lib/clientIp.mjs`）：正式站是「用戶端 → Synology 反向代理 → ccmtc-router → portal」，兩層都「附加」`X-Forwarded-For`，第一個值可由用戶端假造，改取倒數第 2 個。代理層數變了就設 `TRUSTED_PROXY_HOPS`。教師登入的次數限制也一併受惠。
* **舊網址**：`/admin-center/<token>` → `/admin-center`；`/results/admin`、`/results/admin/<token>` → `/admin-center?tab=results`；`/results/admin/<token>/edit/<id>` → `/results/admin/edit/<id>`。導向時都不再帶 token。
* **密碼管理器**：登入框有隱藏的帳號欄（`admin`）與 `autocomplete="current-password"`，Chrome／iCloud 鑰匙圈會提示儲存。
* **測試**：portal `tests/adminSession.test.mjs`、`tests/clientIp.test.mjs`；results `tests/adminSession.test.mjs`、`tests/redirects.test.mjs`。

### 11. 種子教師 3D 列印入口（2026/12/23 草稿，尚未部署）

* **公開頁**：`/print`。申請開通、第一次登入、在家投件、用 AI 做模型、遇到狀況。內容在 `src/config/printGuide.mjs` 與 `src/app/print/`。操作截圖放在 `public/print-guide/`，說明與替代文字在 `src/config/printGuide.mjs`；換圖時不要露出姓名、Email、金鑰或 IP。公開頁只寫「種子教師 LINE 群組」，不要放邀請連結或個人聯絡方式。
* **申請**：`POST /api/print-applications` 只能寫入、沒有公開查詢。檢查同源、4 KB 上限、隱藏欄位、每 IP 每小時 10 次、全站每日 100 次。同一個 Email 只有一筆；重複申請的回應相同，不洩漏誰申請過。被退回的可以重新申請。
* **後台**：`/admin-center#print`，可通過、退回、刪除，並複製已通過的 Email。**通過只是紀錄**，管理者仍要自己把 Email 加進 Cloudflare Access 名單；刪除申請也不會移除名單上的 Email。
* **資料庫**：新增 `PrintApplication` 表，由 `migrate.js` 在容器啟動時建立，不影響既有資料。
* **個資**：教師姓名與 Email 只存在資料庫。本 repo 是公開的，不要把名單寫進程式、測試或文件。

### 12. 教具與設備借用（2026/12/24 上線）

* **公開頁**：`/loan` 登記、`/loan/mine` 查詢自己的借用、`/loan/manage` 由信中連結延長或確認歸還。三頁都不給搜尋引擎收錄。NAS `.env` 的 `LOAN_ENABLED` 不是 `1` 時，頁面、API、後台分頁與寄信排程全部關閉。
* **圖解說明**：在 `/loan` 下方，可用 `/loan#guide` 分享。截圖在 `public/loan-guide/`，換圖時不要露出姓名、Email 或保管人。
* **登記**：有財產標籤的拍照後由 Gemini 辨識，只傳照片，不傳老師資料；沒有標籤的拍照後自己輸入內容物。辨識失敗或額度用完時，老師仍可自己填。
* **寄信**：容器內每小時檢查一次（台灣時間 8 到 21 點），歸還前 30 天提醒；借期 30 天以內改為 7 天前，7 天以內改為 1 天前。信箱用 `.env` 的 `SMTP_*`。
* **上限**：全站 24 小時 50 筆、同一 Email 5 筆；辨識每天 100 次、每月 1000 次（`LOAN_AI_DAILY`、`LOAN_AI_MONTHLY`）。
* **個資**：姓名、Email 與照片只存在 `data/dev.db`，隨既有的每週備份保存。照片只有管理員能看。信中連結的代碼放在網址 `#` 後面，不會進伺服器記錄。
* **核對頁**：`/loan/review#代碼`，給老師核對沒寫歸還或備註標「待核對：」的舊紀錄。代碼由 `ADMIN_TOKEN` 衍生，從後台按「複製核對頁連結」取得，不要寫進文件。頁面只顯示學校、遮字姓名、教具和借出日期。回覆存在 `LoanReview`，管理者在後台套用後才會更新借用紀錄。
* **後台**：「教具借用」分頁可標記歸還、改期限、補 Email、重寄確認信、刪除。
* **匯入過去的紀錄**：`node scripts/import-loans.cjs 資料.json`，格式寫在檔案開頭。重複執行不會重複匯入，也不會寄信。資料檔含個資，不要放進 repo。
