/*
 * 月亮位置與月相計算
 * 參考：Jean Meeus, Astronomical Algorithms (2nd ed.), ch. 22, 25, 47, 48
 * 精度：月亮黃經約 ±0.01°，足夠換算成八方位與 5° 倍數的仰角。
 */
(function (global) {
  'use strict';

  var RAD = Math.PI / 180;
  function sin(d) { return Math.sin(d * RAD); }
  function cos(d) { return Math.cos(d * RAD); }
  function norm(d) { d %= 360; return d < 0 ? d + 360 : d; }
  function atan2d(y, x) { return Math.atan2(y, x) / RAD; }
  function asind(x) { return Math.asin(Math.max(-1, Math.min(1, x))) / RAD; }

  // 地球自轉減速造成的 TT - UT，2020 年代約 69 秒
  var DELTA_T = 69 / 86400;

  function julianDay(date) { return date.getTime() / 86400000 + 2440587.5; }

  // Meeus 表 47.A：D, M, M', F, 黃經係數(1e-6°), 距離係數(1e-3 km)
  var TERMS_LR = [
    [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111],
    [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
    [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149],
    [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138],
    [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586],
    [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
    [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321],
    [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661],
    [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210],
    [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208],
    [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379],
    [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
    [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650],
    [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003],
    [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056],
    [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884]
  ];

  // Meeus 表 47.B：D, M, M', F, 黃緯係數(1e-6°)
  var TERMS_B = [
    [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693],
    [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271],
    [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266],
    [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
    [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463],
    [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870],
    [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794], [0, 0, 0, 3, -1749],
    [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475],
    [0, 1, 1, -1, -1410], [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335],
    [0, 0, 3, 1, 1107], [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833]
  ];

  function moonEcliptic(jde) {
    var T = (jde - 2451545) / 36525;
    var Lp = norm(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
    var D = norm(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
    var M = norm(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
    var Mp = norm(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
    var F = norm(93.2720950 + 483202.0175233 * T - 0.0036539 * T * T);
    var A1 = norm(119.75 + 131.849 * T);
    var A2 = norm(53.09 + 479264.290 * T);
    var A3 = norm(313.45 + 481266.484 * T);
    var E = 1 - 0.002516 * T - 0.0000074 * T * T;

    var sl = 0, sr = 0, sb = 0, i, t, arg, e;
    for (i = 0; i < TERMS_LR.length; i++) {
      t = TERMS_LR[i];
      arg = t[0] * D + t[1] * M + t[2] * Mp + t[3] * F;
      e = Math.abs(t[1]) === 1 ? E : (Math.abs(t[1]) === 2 ? E * E : 1);
      sl += t[4] * e * sin(arg);
      sr += t[5] * e * cos(arg);
    }
    for (i = 0; i < TERMS_B.length; i++) {
      t = TERMS_B[i];
      arg = t[0] * D + t[1] * M + t[2] * Mp + t[3] * F;
      e = Math.abs(t[1]) === 1 ? E : (Math.abs(t[1]) === 2 ? E * E : 1);
      sb += t[4] * e * sin(arg);
    }
    sl += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
    sb += -2235 * sin(Lp) + 382 * sin(A3) + 175 * sin(A1 - F) +
      175 * sin(A1 + F) + 127 * sin(Lp - Mp) - 115 * sin(Lp + Mp);

    return {
      lon: norm(Lp + sl / 1e6),
      lat: sb / 1e6,
      dist: 385000.56 + sr / 1000 // km
    };
  }

  function sunEcliptic(jde) {
    var T = (jde - 2451545) / 36525;
    var L0 = norm(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    var M = norm(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    var e = 0.016708634 - 0.000042037 * T;
    var C = (1.914602 - 0.004817 * T) * sin(M) +
      (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
    var trueLon = L0 + C;
    var nu = M + C;
    var R = 1.000001018 * (1 - e * e) / (1 + e * cos(nu)); // AU
    var omega = 125.04 - 1934.136 * T;
    return {
      lon: norm(trueLon - 0.00569 - 0.00478 * sin(omega)),
      lat: 0,
      dist: R * 149597870.7 // km
    };
  }

  function obliquity(jde) {
    var T = (jde - 2451545) / 36525;
    return 23.439291 - 0.0130042 * T;
  }

  function toEquatorial(lon, lat, eps) {
    var ra = atan2d(sin(lon) * cos(eps) - Math.tan(lat * RAD) * sin(eps), cos(lon));
    var dec = asind(sin(lat) * cos(eps) + cos(lat) * sin(eps) * sin(lon));
    return { ra: norm(ra), dec: dec };
  }

  function siderealDeg(jdUT) {
    var T = (jdUT - 2451545) / 36525;
    return norm(280.46061837 + 360.98564736629 * (jdUT - 2451545) +
      0.000387933 * T * T - T * T * T / 38710000);
  }

  // 大氣折射（Sæmundsson），回傳度
  function refraction(h) {
    if (h < -1) return 0;
    return 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * RAD) / 60;
  }

  var DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];

  function phaseName(elong) {
    if (elong < 10 || elong >= 350) return '新月';
    if (elong < 83) return '眉月';
    if (elong < 97) return '上弦月';
    if (elong < 170) return '盈凸月';
    if (elong < 190) return '滿月';
    if (elong < 263) return '虧凸月';
    if (elong < 277) return '下弦月';
    return '殘月';
  }

  /**
   * 計算某時刻、某地點看到的月亮
   * @param {Date} date 觀測時刻
   * @param {number} latDeg 緯度（北為正）
   * @param {number} lonDeg 經度（東為正）
   */
  function observe(date, latDeg, lonDeg) {
    var jd = julianDay(date);
    var jde = jd + DELTA_T;
    var eps = obliquity(jde);

    var m = moonEcliptic(jde);
    var s = sunEcliptic(jde);
    var mq = toEquatorial(m.lon, m.lat, eps);
    var sq = toEquatorial(s.lon, s.lat, eps);

    var lst = norm(siderealDeg(jd) + lonDeg);
    var H = norm(lst - mq.ra);

    // 地心高度、方位（方位由正北往東量）
    var altGeo = asind(sin(latDeg) * sin(mq.dec) + cos(latDeg) * cos(mq.dec) * cos(H));
    var az = norm(atan2d(sin(H), cos(H) * sin(latDeg) - Math.tan(mq.dec * RAD) * cos(latDeg)) + 180);

    // 站心視差（月亮離地球近，約差 1°）＋ 大氣折射
    var parallax = asind(6378.14 / m.dist);
    var altTopo = altGeo - parallax * cos(altGeo);
    var alt = altTopo + refraction(altTopo);

    // 月相：距角、相角、照亮比例
    var elong = norm(m.lon - s.lon);
    var psi = Math.acos(cos(m.lat) * cos(m.lon - s.lon)) / RAD;
    var phaseAngle = atan2d(s.dist * sin(psi), m.dist - s.dist * cos(psi));
    var illum = (1 + cos(phaseAngle)) / 2;
    var waxing = elong < 180;

    // 亮面方位角（由天球北往東量）與視差角 → 相對天頂的角度
    var chi = atan2d(cos(sq.dec) * sin(sq.ra - mq.ra),
      sin(sq.dec) * cos(mq.dec) - cos(sq.dec) * sin(mq.dec) * cos(sq.ra - mq.ra));
    var q = atan2d(sin(H), Math.tan(latDeg * RAD) * cos(mq.dec) - sin(mq.dec) * cos(H));
    var limbFromZenith = norm(chi - q);

    // 太陽的時角與高度（給動畫用：時角 0 = 正午）
    var sunH = norm(lst - sq.ra);
    var sunAlt = asind(sin(latDeg) * sin(sq.dec) + cos(latDeg) * cos(sq.dec) * cos(sunH));

    var dirIndex = Math.round(az / 45) % 8;
    var altRounded = Math.round(alt / 5) * 5;
    if (altRounded === 0 && alt > 0) altRounded = 5; // 有在地平線上就不寫 0

    return {
      altitude: alt,
      altitude5: altRounded,
      azimuth: az,
      direction: DIRS[dirIndex],
      aboveHorizon: alt > 0,
      illumination: illum,
      elongation: elong,
      waxing: waxing,
      phase: phaseName(elong),
      ageDays: elong / 360 * 29.530589,
      limbFromZenith: limbFromZenith,
      distanceKm: m.dist,
      sunHourAngle: sunH,
      sunAltitude: sunAlt,
      _moon: m, _sun: s
    };
  }

  var api = { observe: observe, moonEcliptic: moonEcliptic, sunEcliptic: sunEcliptic, julianDay: julianDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.MoonCalc = api;
})(this);
