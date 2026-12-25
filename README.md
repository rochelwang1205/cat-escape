# 貓從畫裡跑掉了

名畫解謎遊戲。廣重版畫裡的白貓跑進別的畫，玩家修好十六幅畫、用一幅畫的東西解另一幅畫，最後把貓帶回家。

沒有建置步驟：`python3 -m http.server 8000`，打開 http://localhost:8000 。

- `data.js`：展間、道具、對話、謎題設定、貓的明信片。改劇情和難度只要改這裡，座標是畫面的百分比
- `puzzles.js`：每種玩法一個函式。`auto()` 是提示按鈕的「幫我一步」
- `game.js`：展廳、對話、道具、存檔、結局
- `sound.js`：即時合成的音效和背景音樂
- `meows.js`：真的貓叫聲，peridactyloptrix 錄音，CC0（[Freesound 214759](https://freesound.org/people/peridactyloptrix/sounds/214759/)）
- `masks.js`：窗戶和《紅色的和諧》的遮罩
- `img/`：`<id>.webp` 是畫，`t_` 是縮圖，`i_` 是從畫裡剪下的道具，`cat_empty`、`bedroom_cat`、`starry_nomoon`、`goldfish_none`、`ball_none` 是為了遊戲修改過的版本
- `sw.js`：離線遊玩。**改動任何檔案後都要把版本號 `V` 加一**，手機才會更新；換掉同名圖片時把 `ART` 加一；新增圖片要加進清單
- `manifest.webmanifest`、`icon-*.png`：加到主畫面用的名稱和圖示

進度存在瀏覽器的 localStorage（`cat-out-of-painting`），關卡的 id 不能改名。

圖片取自 [after:impression](https://github.com/rochelwang1205/after-impression)，收藏的美術館、作品頁和授權記在 `sources.json`；每一關的「作品資料」也連到作品頁。
