# 《當最後一個報紙檔消失》即時課堂系統：Mint + GitHub + Supabase 製造手冊

## 先講結論：總共 12 步

你唔需要自己寫伺服器，亦唔需要接 AI API。整個系統分工如下：

| 部件 | 負責甚麼 |
|---|---|
| Linux Mint | 放程式碼、本地預覽、Git commit / push |
| GitHub | 保存程式碼版本；GitHub Pages 公開老師端、學生端、投影端網頁 |
| Supabase | 老師登入、課堂 session、5–10 組、學生提交、投票、審核狀態、匯出資料 |
| 學生自己的 AI 工具 | 生成 AI 稿及 AI 批改；學生再貼入系統 |
| 學校電腦 | 開老師控制台及投影端 |
| 學生手機／平板／手提電腦 | 掃 QR code 加入、提交、投票 |

12 步係：

1. 在 Mint 檢查 Git、GitHub CLI、Python。
2. 在 GitHub 建立 `newspaper-stall-live` repo，並 clone 到 Mint。
3. 將 starter kit 放入 repo。
4. 在 Mint 本地預覽介面。
5. 建立 Supabase project。
6. 在 Supabase 執行 `supabase/schema.sql` 建立資料庫及安全規則。
7. 建立老師帳戶，關閉公開註冊。
8. 將 Supabase URL 及 publishable key 填入 `config.js`。
9. Commit、push 到 GitHub。
10. 開啟 GitHub Pages，取得正式網址。
11. 做完整測試：5 組、10 組、提交、審核、投影、投票、匯出。
12. 課堂正式使用；課後匯出匿名資料入 SoTL repo，再刪除原始 session。

---

## 第 1 步：在 Mint 檢查工具

打開 Terminal，逐行執行：

```bash
git --version
gh --version
python3 --version
gh auth status
```

預期結果：

- 三個 `--version` 都有版本號。
- `gh auth status` 顯示已登入 `chauyinlok`。

如果 `gh auth status` 未登入：

```bash
gh auth login
```

選擇：

- GitHub.com
- HTTPS
- Yes，authenticate Git
- Login with a web browser
- 按畫面輸入 one-time code

完成後再執行：

```bash
gh auth status
```

再設定 Git commit 身份。以下用 GitHub noreply email，唔會公開你的私人 email：

```bash
git config --global user.name "Chris Chau"
git config --global user.email "$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
git config --global --list | grep user
```

---

## 第 2 步：建立 GitHub repo 並 clone 到 Mint

在 Mint Terminal 執行：

```bash
mkdir -p ~/lab
cd ~/lab
gh repo create chauyinlok/newspaper-stall-live --public --description "Real-time Journalism x AI classroom activity"
gh repo clone chauyinlok/newspaper-stall-live
cd newspaper-stall-live
pwd
git status
```

### 為甚麼 repo 建議 public？

- GitHub Free 的 Pages 一般要用 public repo。
- 呢個 repo 只放程式碼，唔放學生資料。
- Supabase publishable key 本來就係俾瀏覽器公開使用；真正權限由資料庫 RLS 同 RPC 控制。
- 絕對唔可以公開嘅係 Supabase secret key / service_role key；本系統根本唔需要用佢。

如果 GitHub 話 repo 已存在，唔好重複建立，直接：

```bash
cd ~/lab
gh repo clone chauyinlok/newspaper-stall-live
cd newspaper-stall-live
```

---

## 第 3 步：將 starter kit 放入 repo

將 `newspaper-stall-live.zip` 由手機電郵俾自己，下載到 Mint 的 `~/Downloads`，然後執行：

```bash
cd ~/lab/newspaper-stall-live
unzip -o ~/Downloads/newspaper-stall-live.zip -d /tmp
cp -a /tmp/newspaper-stall-live/. .
find . -maxdepth 2 -type f | sort
```

預期見到：

```text
./.gitignore
./BUILD-GUIDE.md
./README.md
./app.js
./config.js
./index.html
./styles.css
./supabase/schema.sql
```

每個檔案用途：

| 檔案 | 用途 |
|---|---|
| `index.html` | 三個介面的共同入口 |
| `styles.css` | 報紙風格及手機／投影排版 |
| `app.js` | 老師、學生、投影邏輯；階段表單；投票；匯出 |
| `config.js` | Supabase Project URL 及 publishable key |
| `supabase/schema.sql` | 資料表、RLS、老師／學生 RPC、審核及投票規則 |
| `BUILD-GUIDE.md` | 本手冊 |
| `README.md` | repo 簡介及安全規則 |

---

## 第 4 步：在 Mint 本地預覽

在 repo 資料夾執行：

```bash
cd ~/lab/newspaper-stall-live
python3 -m http.server 8000
```

保持 Terminal 開住，打開 Firefox，逐一試：

```text
http://localhost:8000/?mode=teacher
http://localhost:8000/?mode=student
http://localhost:8000/?mode=projector
```

未填 Supabase 設定前，畫面應顯示「未完成設定」。呢個係正常，代表 HTML/CSS/JS 已成功載入。

停止本地 server：回到 Terminal 按 `Ctrl+C`。

---

## 第 5 步：建立 Supabase project

在 Mint 的 Firefox 打開 Supabase 官方網站，登入或建立帳戶。

建立新 project 時建議：

- Project name：`newspaper-stall-live`
- Database password：用密碼管理器生成強密碼並保存；唔好寫入 GitHub、聊天或筆記明文。
- Region：揀最接近香港、而且你帳戶可用的地區，例如 Singapore 或 Tokyo；以建立畫面實際選項為準。
- Plan：先用 Free。

建立完成後，記低兩個值，稍後填入 `config.js`：

1. Project URL，形如 `https://xxxxxxxx.supabase.co`
2. Publishable key，形如 `sb_publishable_...`

在 Supabase Dashboard 的 Project Settings / API Keys 區域找。介面名稱可能隨版本改變；重點係只用 **publishable key**。

### 絕對唔好做

- 唔好複製 secret key / service_role key 入 `config.js`。
- 唔好將 database password 放入 repo。
- 唔好因為方便而關閉 RLS。

### Free plan 注意

Supabase Free project 長時間無活動可能會被暫停。正式上課前一日及當日早上都要登入 Dashboard，確認 project 係 active，並做一次測試登入及建立 session。

---

## 第 6 步：建立資料庫及安全規則

1. 在 Supabase Dashboard 左邊選 **SQL Editor**。
2. 新建 query。
3. 在 Mint 打開 `~/lab/newspaper-stall-live/supabase/schema.sql`。
4. 複製全部內容，貼入 SQL Editor。
5. 按 **Run**。
6. 如有錯誤，唔好亂改；影低錯誤訊息及出錯行數再處理。

成功後，在 Table Editor 應見到四張表：

- `sessions`
- `groups`
- `submissions`
- `votes`

安全設計重點：

- 四張表都啟用 Row Level Security。
- 瀏覽器不能直接讀寫資料表。
- 學生只能呼叫指定 RPC：加入、領取組別、提交、投票、讀取已批准內容。
- 老師功能必須登入，而且只能管理自己建立的 session。
- 每組領取後會綁定一部主要提交裝置的隨機 token；資料庫只保存 token hash。
- 提交上限約 30KB，避免學生貼入過長內容拖慢課堂。
- Session 12 小時後到期。

---

## 第 7 步：建立老師帳戶並關閉公開註冊

在 Supabase Dashboard：

1. 進入 **Authentication**。
2. 進入 **Users**。
3. 新增一個老師 user：你的 email + 強密碼。
4. 如系統要求 confirm email，完成確認。
5. 在 Authentication settings 關閉公開 sign-up / new user registration，避免任何人自行建立「老師」帳戶。

注意：即使有人建立到 Auth user，SQL 亦只容許佢管理自己建立的 session；但關閉公開註冊仍然係必要的基本衛生。

唔好用學生 email 建立帳戶。學生完全唔需要 Supabase 帳戶。

---

## 第 8 步：填入 `config.js`

在 Mint 用文字編輯器打開：

```bash
cd ~/lab/newspaper-stall-live
xed config.js
```

如果 `xed` 未安裝，可用檔案管理員右鍵以 Text Editor 開啟。

將內容改成：

```js
window.APP_CONFIG = {
  SUPABASE_URL: "https://你的-project-ref.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_你的key"
};
```

保存後檢查：

```bash
grep -n "SUPABASE" config.js
```

確認冇 `PASTE_`，亦冇 `secret` 或 `service_role`。

再本地預覽：

```bash
python3 -m http.server 8000
```

打開：

```text
http://localhost:8000/?mode=teacher
```

用第 7 步建立的老師 email/password 登入。成功後應見到「老師控制台」及 5–10 間報社選擇。

---

## 第 9 步：Commit 並 push 到 GitHub

停止本地 server（`Ctrl+C`），然後：

```bash
cd ~/lab/newspaper-stall-live
git status
git add .
git commit -m "Build real-time newspaper stall classroom"
git push -u origin main
git status
```

預期最後顯示：

```text
nothing to commit, working tree clean
```

之後每次修改程式，都重複：

```bash
git pull
# 修改檔案
git status
git add .
git commit -m "Describe the change"
git push
```

---

## 第 10 步：開啟 GitHub Pages

在瀏覽器打開 GitHub repo：

1. 進入 `chauyinlok/newspaper-stall-live`。
2. 按 **Settings**。
3. 左邊選 **Pages**。
4. Source 選 **Deploy from a branch**。
5. Branch 選 `main`，Folder 選 `/ (root)`。
6. 按 **Save**。
7. 等一至數分鐘，刷新 Pages 設定頁。

正式網址通常係：

```text
https://chauyinlok.github.io/newspaper-stall-live/
```

三個入口：

```text
老師端：https://chauyinlok.github.io/newspaper-stall-live/?mode=teacher
學生端：https://chauyinlok.github.io/newspaper-stall-live/?mode=student
投影端：https://chauyinlok.github.io/newspaper-stall-live/?mode=projector
```

注意：GitHub Pages 網站本身係公開的。保安唔係靠「無人知網址」，而係靠：

- 老師登入
- 6 位短效加入碼
- 組別 claim token
- Supabase RLS + RPC
- 老師審核後先公開學生作品

---

## 第 11 步：完整測試

### A. 測試 10 間報社

1. 老師端登入。
2. 報社數目選 `10`。
3. 按「建立新課堂」。
4. 確認出現 6 位加入碼、QR code、A–J 十組。
5. 用手機掃 QR code，選 A 組，輸入測試報社名。
6. 用另一部裝置或無痕視窗開投影端，輸入加入碼。
7. 老師將階段改為「紀錄片觀察」，狀態 `open`，按「更新階段」。
8. 學生按「檢查老師最新階段／批准結果」，才會進入觀察表單；系統不會定時 polling。
9. 學生提交測試內容。
10. 老師端應見到 pending 提交；按「批准顯示」。
11. 投影端及學生端應顯示已批准內容。

### B. 測試 AI 貼上流程

1. 老師切換到「AI 寫稿」。
2. 學生填 AI 工具、實際 prompt、AI 原文並提交。
3. 老師批准後，投影端顯示。
4. 再切換「AI 稿體檢」、「人類記者反擊」、「頭版標題」逐一試。

### C. 測試投票

1. 至少兩組提交標題並獲批准。
2. 老師切換到「標題投票」，狀態 `open`。
3. 每間報社用主要裝置集體投票；每組每個類別一票，可改票。候選名單只包括已批准標題。
4. 老師端及投影端查看結果。

### D. 測試 5 間報社

建立另一個 session，選 `5`，確認只出現 A–E。測試完可刪除測試 session。

### E. 測試匯出

老師端分別按：

- 匯出 JSON：保留完整 session、組別、提交、投票結果，適合 SoTL 原始分析。
- 匯出 CSV：每行一項提交，適合試算表初步整理。

打開匯出檔案，確認冇學生姓名、學號。學生如自行在文字入面寫個人資料，要在分析前刪除或匿名化。

---

## 第 12 步：正式課堂操作

### 上課前一日

- 登入 Supabase，確認 project active。
- 開老師端，登入成功。
- 建立測試 session，手機掃 QR code 成功。
- 確認學校電腦可開 GitHub Pages 及 Supabase 網域。
- 準備後備方案：紙本觀察紙、Padlet 或教師預備 AI 稿。
- 決定報社數目：70–90 人用 10 間；暑假小班按人數選 5–9 間。

### 上課當日

1. 學校電腦開老師端並登入。
2. 選擇報社數目，建立課堂。
3. 投影 QR code 及加入碼。
4. 每組指定一部主要提交裝置及一名記錄員；投票為報社集體投票，不作個人投票。
5. 每個階段由老師切換 stage 及 status：
   - `open`：學生可提交
   - `locked`：暫停提交，方便討論
   - `closed`：活動完結，學生不能再加入
6. 學生提交後，老師先快速審核，再批准投影。
7. AI 階段提醒學生：只貼 prompt 同 AI 輸出，唔好貼姓名、學號或私人資料入 AI 工具或本系統。
8. 標題投票前，先批准各組標題，再切換到「標題投票」。

### 課後

1. 老師端匯出 JSON 及 CSV。
2. 檢查並移除任何可識別資料。
3. 將匿名匯出、活動日期、班級類型、報社數目、prompt 版本及分析筆記放入 private `sotl-research` repo。
4. 按你的保存政策，在老師端刪除 Supabase 原始 session。
5. 唔好將原始學生提交放入 public `newspaper-stall-live` repo。

---

## 之後點樣修改活動內容？

### 改階段或表單欄位

在 Mint 編輯 `app.js` 入面的 `STAGES`。例如改反思問題，只改 `reflection` 的 label。

改完：

```bash
cd ~/lab/newspaper-stall-live
python3 -m http.server 8000
# 本地測試
git add app.js
git commit -m "Update reflection prompt"
git push
```

GitHub Pages 會自動重新部署；等一至數分鐘後刷新。

### 改外觀

編輯 `styles.css`，本地測試後 commit / push。

### 改資料庫規則

編輯 `supabase/schema.sql` 後，要再去 Supabase SQL Editor 執行修改。唔好只 push GitHub 就以為資料庫已更新。

---

## 常見問題

### 老師端話「未完成設定」

`config.js` 仍有 `PASTE_`，或 Supabase URL / publishable key 填錯。

### 老師登入失敗

- 確認 Auth user 已建立及 email 已確認。
- 確認用的是老師帳戶密碼，唔係 Supabase database password。
- 檢查 `config.js` 是否指向正確 project。

### 學生話加入碼不存在

- 老師是否已建立 session？
- Session 是否已 closed 或超過 12 小時？
- Supabase project 是否被暫停？
- 加入碼有冇打錯？

### 組別已被領取

每組只容許一部主要裝置領取。正式課堂前要講清楚。測試時可用新 session，或由老師刪除測試 session 後重建。

### 學生提交後投影端冇顯示

正常。提交預設係 `pending`，老師按「批准顯示」後先公開。

### 老師切換階段後學生端未變

系統已取消定時 polling。老師按「收集最新提交」、學生按「檢查老師最新階段／批准結果」、投影端按「更新投影內容」才更新，避免打字焦點及未提交選擇被重畫破壞。

### GitHub Pages 404

- 確認 `index.html` 在 repo root。
- 確認 Pages source 係 `main` + `/ (root)`。
- 等部署完成後再刷新。
- 確認 repo 名及網址大小寫正確。

---

## SoTL 最低記錄標準

每次正式使用，至少保存：

- 日期、課程類型、出席人數範圍、報社數目
- 每組使用的 AI 工具及實際 prompt
- AI 原稿、體檢、改寫、標題、判決、反駁、反思
- 投票結果
- 老師批准／隱藏內容的原則
- 技術故障及後備方案使用情況
- 課後匿名化方法及原始資料刪除日期

咁樣先分得清：邊啲差異嚟自學生判斷，邊啲只係唔同 AI 工具造成。


## R02 操作補充（2026-12-25）

- 三端頁尾顯示 App／Content 版本、加入碼及階段編號，課前先核對一致。
- 學生掃描新課堂 QR code 時，如裝置仍屬舊課堂，系統會要求選擇繼續或切換。
- 投票採用報社集體投票；只可投已批准公開標題，結果待老師鎖定投票後才向學生／投影公布。
- 學生在跨階段工作時可查看「本報社資料夾」唯讀參考作品。
- 老師控制台有報社進度矩陣及本階段提交數。
- 匯出前會重新取得最新快照，並記錄資料類型、版本、snapshot/export 時間及分析單位。
- 「活動完結」會同步把提交狀態設為 closed。
