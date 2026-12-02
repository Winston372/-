# -
各位看這個 網址=> https://winston372.github.io/Moon-Observation-Record/moon-log/
可以直接看地科作業
# 月亮觀測紀錄

地球科學「每日同一時間觀測月亮」學習單的計算輔助網頁。純靜態網頁（HTML / CSS / JavaScript），不需要安裝或建置，直接放在 GitHub Pages 就能跑。

## 放上 GitHub Pages

1. 在 GitHub 建一個新的 repository（例如 `moon-log`），設為 Public。
2. 按 **Add file → Upload files**，把這個資料夾裡的所有檔案（`index.html`、`style.css`、`moon.js`、`app.js`、`anim.js`、`theme.js`、`.nojekyll`、`README.md`）拖進去，按 **Commit changes**。
3. 到 **Settings → Pages**，Source 選 **Deploy from a branch**，Branch 選 `main`、資料夾選 `/ (root)`，按 Save。
4. 等一兩分鐘，網址會是 `https://你的帳號.github.io/moon-log/`。

## 資料來源

- 方位、仰角、月相：依 Jean Meeus《Astronomical Algorithms》第 22、25、47、48 章的公式在瀏覽器內計算，已含站心視差與大氣折射。
- 天氣：[Open-Meteo.com](https://open-meteo.com/)（CC BY 4.0，免 API 金鑰）。這是數值模式的區域估計，不是實際觀測，請以自己看到的天空為準。

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html` | 頁面 |
| `style.css` | 樣式（日本傳統色） |
| `moon.js` | 月亮位置與月相計算 |
| `app.js` | 表格、天氣、設定 |
| `anim.js` | 下方的月亮移動動畫（俯視圖＋天空圖） |
| `theme.js` | 淺色／深色切換（自動：18:00～6:00 深色） |
| `.nojekyll` | 讓 GitHub Pages 直接提供檔案 |
