
# 🌙 月亮觀測紀錄 | Moon Observation Record

地球科學與天文觀測輔助工具  
Astronomy & Earth Science Learning Tool

[**🌐 立即使用網站 | Launch Web App**](https://winston372.github.io/Moon-Observation-Record/moon-log/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?logo=github&logoColor=white)

[繁體中文](#繁體中文) | [English](#english)

---

## 繁體中文

### 專案介紹

本專案是一個為地球科學「每日同一時間觀測月亮」學習單開發的互動式天文觀測輔助網站。

透過天文數學模型與座標轉換演算法，使用者只需輸入觀測地點、日期與時間，系統便能計算月亮的位置、方位角、仰角、月相及照亮比例，並結合天氣資料與互動動畫，協助理解月球的運動規律。

本專案使用原生 HTML、CSS 與 JavaScript 開發，所有天文運算均直接在瀏覽器中完成，無須後端伺服器或額外安裝套件。

### 主要功能

- 臺灣各縣市與 GPS 定位
- 自訂觀測日期、時間及天數
- 自動產生每日月亮觀測表
- 月球方位角與仰角計算
- 八種月相與照亮比例計算
- 月亮亮面方向模擬
- 歷史及預報天氣資料
- 地球自轉與月球公轉動畫
- 月亮每日及單日天空移動軌跡
- 淺色、深色及自動配色模式
- 本機儲存與列印支援

### 科學原理與演算法

核心天文演算法參考 Jean Meeus 的《Astronomical Algorithms》（第二版），並針對教育用途進行簡化。

#### 1. 儒略日轉換（Julian Date）

將觀測時間轉換為 UTC，再轉換為儒略日（JD），作為天體位置計算的時間基準。

$$
JD = \frac{t_{\mathrm{Unix,ms}}}{86400000} + 2440587.5
$$

程式以 J2000.0 曆元為基準，計算儒略世紀：

$$
T = \frac{JDE-2451545.0}{36525}
$$

其中 JDE 使用固定 69 秒的 ΔT 近似修正。

#### 2. 月球軌道與週期性攝動

月球受到地球與太陽的引力影響，其運動並非簡單的圓形軌道。

本系統採用 Meeus 天文週期項演算法，包括：

- 32 組月球黃經與距離週期項
- 30 組月球黃緯週期項
- 地球軌道離心率修正
- 額外週期性攝動修正

藉此計算月球的黃經、黃緯及地心距離。

#### 3. 天球座標轉換

透過黃赤交角、地方恆星時與天體時角，依序完成以下座標轉換：

```mermaid
flowchart TD
    A[觀測時間與地理位置] --> B[儒略日轉換]
    B --> C[太陽與月球黃道座標]
    C --> D[赤經與赤緯]
    D --> E[地方恆星時與時角]
    E --> F[方位角與仰角]
    F --> G[視差與折射修正]
    G --> H[觀測表與動畫]
```

月球地心仰角計算公式：

$$
\sin h=\sin\varphi\sin\delta+
\cos\varphi\cos\delta\cos H
$$

其中：

- h：仰角
- φ：觀測者緯度
- δ：月球赤緯
- H：月球時角

方位角以正北為 0°，順時針計算，並轉換為八方位。

#### 4. 站心視差與大氣折射

由於月球距離地球相對較近，地心與地表觀測者所見的月球位置有所不同，因此系統加入近似的站心視差修正。

$$
p=\arcsin\left(\frac{6378.14}{d_{\mathrm{Moon}}}\right)
$$

此外，採用 Sæmundsson 大氣折射公式，估算大氣對月亮視仰角造成的影響。

#### 5. 月相與照亮比例

月相取決於太陽、地球與月球之間的相對幾何位置。

系統利用日月黃經差判斷月相及盈虧，並根據月球相角計算照亮比例：

$$
k=\frac{1+\cos i}{2}
$$

其中 i 為月球相角，k 為月球照亮比例。

| 月相 | 英文名稱 | 代表日月黃經差 |
|---|---|---:|
| 🌑 新月 | New Moon | 0° |
| 🌒 眉月 | Waxing Crescent | 45° |
| 🌓 上弦月 | First Quarter | 90° |
| 🌔 盈凸月 | Waxing Gibbous | 135° |
| 🌕 滿月 | Full Moon | 180° |
| 🌖 虧凸月 | Waning Gibbous | 225° |
| 🌗 下弦月 | Last Quarter | 270° |
| 🌘 殘月 | Waning Crescent | 315° |

上述角度為各月相的示意代表值，程式實際使用角度區間進行分類。

系統亦透過月球亮面位置角與視差角（Parallactic Angle），計算月亮在天空中的亮面傾斜方向。

#### 6. 天氣資料處理

使用 Open-Meteo API 取得：

- 雲量
- 降水量
- 天氣代碼
- 歷史與預報天氣資料

系統選取最接近觀測時間的整點資料，將天氣分類為晴、多雲、陰、雨。

#### 7. 動態視覺化

使用 SVG 與 HTML5 Canvas 繪製月相及天體運動示意圖。

- **逐日模式：** 模擬每天同一時間的月亮位置，觀察月球公轉造成的變化。
- **單日模式：** 每 10 分鐘取樣一次天文計算結果，呈現月球在一天之內的視運動。
- **俯視模式：** 呈現地球、月球、太陽光及觀測者之間的相對位置。

俯視圖中的天體大小與距離為教學示意，並非實際比例。

### 技術架構

| 技術 | 用途 |
|---|---|
| HTML5 | 網頁結構 |
| CSS3 | 介面、響應式設計與配色 |
| Vanilla JavaScript | 天文演算法與互動功能 |
| SVG | 月相圖形繪製 |
| HTML5 Canvas | 天體運動動畫 |
| Open-Meteo API | 氣象資料 |
| LocalStorage | 使用者設定與觀測紀錄 |
| GitHub Pages | 靜態網站部署 |

### 專案結構

```text
Moon-Observation-Record/
├── .nojekyll
├── README.md
├── index.html
└── moon-log/
    ├── index.html
    ├── style.css
    ├── moon.js
    ├── app.js
    ├── anim.js
    └── theme.js
```

| 檔案 | 用途 |
|---|---|
| index.html | 網站入口與主要介面 |
| style.css | 日本傳統色系與網頁樣式 |
| moon.js | 核心天文數學演算法 |
| app.js | 觀測表、定位及氣象資料處理 |
| anim.js | 天體運動與天空軌跡動畫 |
| theme.js | 淺色與深色模式切換 |
| .nojekyll | GitHub Pages 靜態網站設定 |

### 介面設計

本網站以日本傳統色為設計基礎，融合天文觀測手帳與科學插圖的視覺風格。

| 色彩 | 色碼 |
|---|---|
| 白練 Shironeri | `#FCFAF2` |
| 墨 Sumi | `#1C1C1C` |
| 褐 Kachi | `#08192D` |
| 紺 Kon | `#0F2540` |
| 鳥の子 Torinoko | `#DAC9A6` |
| 藍 Ai | `#0D5661` |
| 空 Sora | `#58B2DC` |
| 珊瑚朱 Sangosyu | `#F17C67` |

### 部署方式

1. Fork 或下載本專案。
2. 將完整檔案上傳至 GitHub Repository。
3. 進入 Settings → Pages。
4. 選擇 Deploy from a branch。
5. 選擇 main 分支與 / (root)。
6. 完成部署後即可使用。

### 使用限制

本專案為教育用途的天文近似計算工具，並非專業天文星曆系統。

計算結果未完整考慮地形遮蔽、觀測者海拔及即時大氣狀況等因素。天氣資料亦屬區域數值模式估計，並非所在地的實際觀測紀錄。

請以實際觀察結果為準。

---

## English

### Project Overview

Moon Observation Record is an interactive web application developed to support Earth science assignments involving daily observations of the Moon at a fixed time.

Using astronomical mathematical models and coordinate transformation algorithms, the application calculates lunar positions, azimuth, altitude, phases and illumination based on the selected observation location, date and time.

The project combines astronomical calculations, meteorological data and interactive visualisations to help users understand lunar motion.

Built entirely with native HTML, CSS and JavaScript, the astronomical calculations run directly in the browser without requiring a backend server or additional software installation.

### Key Features

- Taiwan location presets and GPS geolocation
- Custom observation dates and times
- Automatically generated daily observation worksheets
- Lunar azimuth and altitude calculations
- Eight lunar phases and illumination calculations
- Lunar bright-limb orientation simulation
- Historical and forecast weather data
- Earth rotation and lunar orbit animations
- Daily and hourly lunar motion visualisation
- Light, dark and automatic colour themes
- Local storage and print support

### Scientific Principles and Algorithms

The astronomical engine is based on a simplified implementation of algorithms described in Jean Meeus's *Astronomical Algorithms*, Second Edition.

#### 1. Julian Date Conversion

Observation timestamps are converted to UTC and then to Julian Dates (JD), providing a continuous time reference for astronomical calculations.

$$
JD = \frac{t_{\mathrm{Unix,ms}}}{86400000}+2440587.5
$$

Julian centuries from the J2000.0 epoch are calculated as:

$$
T=\frac{JDE-2451545.0}{36525}
$$

A fixed approximation of 69 seconds is used for ΔT.

#### 2. Lunar Orbital Perturbations

The Moon's orbit is influenced by the gravitational interactions of the Earth and Sun.

The lunar calculation engine incorporates:

- 32 periodic longitude and distance terms
- 30 periodic latitude terms
- Orbital eccentricity corrections
- Additional periodic perturbation terms

These calculations estimate the Moon's ecliptic longitude, latitude and geocentric distance.

#### 3. Celestial Coordinate Transformation

The system converts ecliptic coordinates into equatorial coordinates and subsequently into local horizontal coordinates using the observer's geographical position and local sidereal time.

```mermaid
flowchart TD
    A[Observation Time and Location] --> B[Julian Date]
    B --> C[Solar and Lunar Ecliptic Coordinates]
    C --> D[Right Ascension and Declination]
    D --> E[Local Sidereal Time and Hour Angle]
    E --> F[Azimuth and Altitude]
    F --> G[Parallax and Refraction Corrections]
    G --> H[Observation Worksheet and Animation]
```

Geocentric lunar altitude is calculated using:

$$
\sin h=\sin\varphi\sin\delta+
\cos\varphi\cos\delta\cos H
$$

Where:

- h: Altitude
- φ: Observer's latitude
- δ: Lunar declination
- H: Lunar hour angle

Azimuth is measured clockwise from true north and classified into eight compass directions.

#### 4. Topocentric Parallax and Atmospheric Refraction

The Moon's relatively short distance from Earth results in a difference between geocentric and surface-based observations.

Horizontal parallax is estimated using:

$$
p=\arcsin\left(\frac{6378.14}{d_{\mathrm{Moon}}}\right)
$$

The application applies an approximate altitude parallax correction and the Sæmundsson atmospheric refraction formula to estimate the Moon's apparent altitude.

#### 5. Lunar Phases and Illumination

Lunar phases result from the relative geometry of the Sun, Earth and Moon.

The illuminated fraction of the lunar disc is calculated from the phase angle:

$$
k=\frac{1+\cos i}{2}
$$

Where i represents the lunar phase angle and k represents the illuminated fraction.

| Lunar Phase | Representative Longitude Difference |
|---|---:|
| 🌑 New Moon | 0° |
| 🌒 Waxing Crescent | 45° |
| 🌓 First Quarter | 90° |
| 🌔 Waxing Gibbous | 135° |
| 🌕 Full Moon | 180° |
| 🌖 Waning Gibbous | 225° |
| 🌗 Last Quarter | 270° |
| 🌘 Waning Crescent | 315° |

These angles are illustrative representative values. The algorithm classifies lunar phases using angular intervals.

The bright-limb position angle and parallactic angle are also used to simulate the orientation of the illuminated lunar surface.

#### 6. Weather Data Processing

The application integrates the Open-Meteo API to retrieve:

- Cloud cover
- Precipitation
- Weather codes
- Historical and forecast weather data

The nearest hourly weather record is classified into four categories: clear, cloudy, overcast and rainy.

#### 7. Interactive Visualisation

SVG and HTML5 Canvas are used to render lunar phases and astronomical animations.

- **Daily Mode:** Visualises the Moon's position at the same time on successive days.
- **Hourly Mode:** Samples astronomical calculations at ten-minute intervals to illustrate lunar motion within a single day.
- **Top-Down View:** Illustrates the relative positions of the Earth, Moon, sunlight and observer.

Celestial sizes and distances in the schematic orbital diagram are not drawn to scale.

### Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Responsive interface and visual design |
| Vanilla JavaScript | Astronomical calculations and interactions |
| SVG | Lunar phase rendering |
| HTML5 Canvas | Astronomical animations |
| Open-Meteo API | Meteorological data |
| LocalStorage | User preferences and observation records |
| GitHub Pages | Static website hosting |

### Design Philosophy

The visual design is inspired by traditional Japanese colours, combining the aesthetic of an astronomical observation journal with scientific visualisation.

The interface supports light, dark and automatic colour themes to provide a comfortable viewing experience during daytime and nighttime observations.

### Deployment

1. Fork or download this repository.
2. Upload the complete project to GitHub.
3. Navigate to Settings → Pages.
4. Select Deploy from a branch.
5. Choose the main branch and / (root).
6. Access the website after deployment.

### Limitations

This project is intended for educational purposes and provides approximate astronomical calculations rather than professional ephemeris data.

Terrain obstruction, observer elevation and real-time atmospheric conditions are not fully incorporated into the model. Weather information represents regional numerical model estimates rather than direct local observations.

Actual observations should always take precedence over calculated results.

---

## References | 參考資料

- Jean Meeus, *Astronomical Algorithms*, Second Edition (1998), Chapters 22, 25, 47 and 48.
- [Open-Meteo](https://open-meteo.com/) — Weather API, CC BY 4.0.
- [NIPPON COLORS](https://nipponcolors.com/) — Traditional Japanese colour palette.

---

Developed by [Winston372](https://github.com/Winston372)

*Exploring the Moon through science, mathematics and technology.*
