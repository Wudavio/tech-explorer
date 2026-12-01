# Tech Explorer · 網路協定 × Bitcoin × Kubernetes 互動學習平台

全前端靜態單頁應用程式（React 19 + TypeScript + Vite），已整合兩套完整互動課程並支援 GitHub Pages 一鍵自動部署：

- **網路協定課程**：39 個核心/應用/安全協定（173 個真實位元組封包檢查 + 120 個互動練習考試情境）
- **Bitcoin 架構課程**：18 堂互動原理課（含瀏覽器 WebCrypto 真實 SHA-256 與 PoW 挖礦機）
- **Kubernetes 學習平台**：24 個架構主題（YAML 行號高亮檢查器 + `kubectl` 指令）+ 10 個免安裝互動實驗室 + 48 個考試情境

## 本機開發

```bash
npm install
npm run dev
```

## GitHub Pages 自動部署

1. 將此專案推送到 GitHub Repo 的 `main` 分支。
2. 到 Repo 的 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。
3. 每次 `git push` 會自動執行 `npm ci && npm run build` 並發布 `./dist` 至 GitHub Pages。
