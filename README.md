# 當最後一個報紙檔消失｜即時課堂系統

老師控制 5–10 間學生報社，學生用自己慣用的 AI 工具生成文字，再貼入系統；
老師審核後，內容即時顯示在學生端及投影端，並可匯出作 SoTL 分析。

## 架構

- Linux Mint：開發、測試、Git 版本管理
- GitHub：程式碼及 GitHub Pages 靜態網站
- Supabase：老師登入、Postgres 資料庫、受限制 RPC
- 學生自己的 AI 工具：生成文字；本系統不呼叫 AI API

## 入口

- `?mode=teacher`：老師控制台
- `?mode=student`：學生加入及提交
- `?mode=projector`：投影顯示

## 重要安全規則

- `config.js` 只可放 Supabase Project URL 及 publishable key。
- 絕對不要把 Supabase secret key / service_role key 放入 GitHub 或瀏覽器。
- 不要把學生姓名、學號、原始提交或可識別資料提交到 GitHub。
- 課後先匯出，再按保存政策刪除 Supabase session。

完整安裝及課堂操作見 `BUILD-GUIDE.md`。
