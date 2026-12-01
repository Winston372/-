/* 動畫：俯視圖（太陽、地球、月球、觀測者）＋ 觀測者看到的天空 */
(function () {
  'use strict';

  var TZ = 8;
  var DAY = 86400000;
  var RAD = Math.PI / 180;

  var cvTop = document.getElementById('topView');
  var cvSky = document.getElementById('skyCanvas');
  var btn = document.getElementById('play');
  var scrub = document.getElementById('scrub');
  var label = document.getElementById('animLabel');
  var info = document.getElementById('animInfo');
  var modeInputs = document.querySelectorAll('input[name=animMode]');
  if (!cvTop || !cvSky) return;

  var st = {
    mode: 'days',   // days：每天同一時間；hours：同一天 0～24 時
    dayPos: 0,      // 逐日模式位置（天，可為小數）
    hourPos: 18,    // 一天之內模式位置（時）
    playing: false,
    last: 0,
    settings: null,
    trailDays: [],
    trailHours: []
  };

  /* ---------- 工具 ---------- */
  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  var C = {};
  function readColors() {
    C.paper = css('--paper'); C.ink = css('--ink'); C.nibi = css('--muted');
    C.faint = css('--faint'); C.ai = css('--link'); C.ake = css('--accent');
    C.tori = css('--ground'); C.kon = css('--night');
    C.lit = css('--moon-lit'); C.shade = css('--moon-shade');
  }
  function alpha(hex, a) {
    var n = parseInt(hex.replace('#', ''), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function baseInstant(iso, hhmm) {
    var p = iso.split('-').map(Number), t = hhmm.split(':').map(Number);
    return Date.UTC(p[0], p[1] - 1, p[2], t[0] - TZ, t[1]);
  }
  function localParts(ms) {
    var d = new Date(ms + TZ * 3600000);
    return { m: d.getUTCMonth() + 1, d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() };
  }
  function fit(cv, ratio) {
    var w = cv.clientWidth || 300, h = Math.round(w * ratio);
    var dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.height = h + 'px';
    }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  // 畫有亮暗面的月亮。rot：亮面方向（螢幕順時針度數，0 = 亮在右）
  function drawPhase(ctx, x, y, r, k, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * RAD);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = C.shade; ctx.fill();
    ctx.lineWidth = 0.8; ctx.strokeStyle = C.nibi; ctx.stroke();
    if (k > 0.005) {
      var rx = Math.abs(1 - 2 * k) * r;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
      if (k < 0.5) ctx.ellipse(0, 0, rx, r, 0, Math.PI / 2, -Math.PI / 2, true);
      else ctx.ellipse(0, 0, rx, r, 0, Math.PI / 2, Math.PI * 1.5, false);
      ctx.closePath();
      ctx.fillStyle = C.lit; ctx.fill();
      ctx.lineWidth = 1.1; ctx.strokeStyle = C.ink; ctx.stroke();
    }
    ctx.restore();
  }
  function skyRotation(o) {
    var z = o.limbFromZenith * RAD;
    return Math.atan2(-Math.cos(z), -Math.sin(z)) / RAD;
  }

  /* ---------- 目前時刻 ---------- */
  function currentMs() {
    var s = st.settings;
    var base = baseInstant(s.start, s.time);
    if (st.mode === 'days') return base + st.dayPos * DAY;
    var dayIdx = Math.round(st.dayPos);
    return baseInstant(s.start, '00:00') + dayIdx * DAY + st.hourPos * 3600000;
  }

  function rebuildTrails() {
    var s = st.settings, i, o, ms;
    st.trailDays = [];
    var base = baseInstant(s.start, s.time);
    for (i = 0; i < s.days; i++) {
      ms = base + i * DAY;
      o = MoonCalc.observe(new Date(ms), s.place.lat, s.place.lon);
      st.trailDays.push({ ms: ms, o: o });
    }
    st.trailHours = [];
    var dayStart = baseInstant(s.start, '00:00') + Math.round(st.dayPos) * DAY;
    for (i = 0; i <= 24 * 6; i++) {
      ms = dayStart + i * 600000;
      st.trailHours.push({ ms: ms, h: i / 6, o: MoonCalc.observe(new Date(ms), s.place.lat, s.place.lon) });
    }
  }

  /* ---------- 俯視圖 ---------- */
  function drawTop(o) {
    var f = fit(cvTop, 1), ctx = f.ctx, w = f.w, h = f.h;
    var cx = w * 0.54, cy = h * 0.5;
    var R = Math.min(w, h) * 0.36;     // 月球軌道（示意）
    var re = R * 0.28;                 // 地球
    var rm = re * 0.36;                // 月球

    ctx.clearRect(0, 0, w, h);

    // 太陽光
    ctx.strokeStyle = alpha(C.ake, 0.7); ctx.fillStyle = alpha(C.ake, 0.7); ctx.lineWidth = 1;
    for (var i = -2; i <= 2; i++) {
      var yy = cy + i * h * 0.15, x0 = 8, x1 = w * 0.11;
      ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x1 + 6, yy); ctx.lineTo(x1, yy - 3.5); ctx.lineTo(x1, yy + 3.5); ctx.fill();
    }
    ctx.font = '12px ' + getComputedStyle(document.body).fontFamily;
    ctx.fillStyle = C.ake; ctx.textAlign = 'left';
    ctx.fillText('太陽光', 8, cy - h * 0.34);

    // 月球軌道
    ctx.setLineDash([3, 4]); ctx.strokeStyle = C.faint; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // 地球：左半面朝太陽
    ctx.beginPath(); ctx.arc(cx, cy, re, 0, Math.PI * 2);
    ctx.fillStyle = C.shade; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, re, Math.PI / 2, Math.PI * 1.5, false); ctx.closePath();
    ctx.fillStyle = C.lit; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, re, 0, Math.PI * 2);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 1.8, 0, Math.PI * 2); ctx.fillStyle = C.ink; ctx.fill();

    // 觀測者：角度 = 180° + 太陽時角（正午面向太陽）
    var a = (180 + o.sunHourAngle) * RAD;
    var ux = Math.cos(a), uy = -Math.sin(a);          // 往天頂
    var px = cx + re * ux, py = cy + re * uy;
    var tx = -uy, ty = ux;                             // 地平線方向
    var L = R * 1.05;
    ctx.strokeStyle = C.ai; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(px - tx * L, py - ty * L); ctx.lineTo(px + tx * L, py + ty * L); ctx.stroke();
    ctx.strokeStyle = C.ake; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + ux * 10, py + uy * 10); ctx.stroke();
    ctx.beginPath(); ctx.arc(px + ux * 13, py + uy * 13, 3, 0, Math.PI * 2); ctx.fillStyle = C.ake; ctx.fill();

    // 月球：角度 = 180° + 距角（逆時針公轉）
    var b = (180 + o.elongation) * RAD;
    var mx = cx + R * Math.cos(b), my = cy - R * Math.sin(b);

    // 視線
    ctx.lineWidth = 1;
    if (o.aboveHorizon) { ctx.strokeStyle = C.ai; ctx.setLineDash([]); }
    else { ctx.strokeStyle = C.faint; ctx.setLineDash([2, 3]); }
    ctx.beginPath(); ctx.moveTo(px + ux * 13, py + uy * 13); ctx.lineTo(mx, my); ctx.stroke();
    ctx.setLineDash([]);

    // 月球本身（從上往下看：永遠是朝太陽那半亮）
    ctx.beginPath(); ctx.arc(mx, my, rm, 0, Math.PI * 2);
    ctx.fillStyle = C.shade; ctx.fill();
    ctx.beginPath(); ctx.arc(mx, my, rm, Math.PI / 2, Math.PI * 1.5, false); ctx.closePath();
    ctx.fillStyle = C.lit; ctx.fill();
    ctx.beginPath(); ctx.arc(mx, my, rm, 0, Math.PI * 2);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.stroke();

    ctx.fillStyle = C.ink; ctx.textAlign = 'center';
    var lx = cx + (R + rm + 14) * Math.cos(b), ly = cy - (R + rm + 14) * Math.sin(b) + 4;
    ctx.fillText(o.phase, lx, ly);

    // 旋轉方向
    ctx.fillStyle = C.nibi; ctx.textAlign = 'right';
    ctx.fillText('↺ 自轉、公轉都是逆時針', w - 6, h - 8);
  }

  /* ---------- 天空圖 ---------- */
  function drawSky(o) {
    var f = fit(cvSky, 0.5), ctx = f.ctx, w = f.w, h = f.h;
    var padX = 10, ground = 30, top = 14;
    var hy = h - ground;
    function X(az) { return padX + az / 360 * (w - padX * 2); }
    function Y(alt) { return hy - alt / 90 * (hy - top); }
    var font = getComputedStyle(document.body).fontFamily;

    ctx.clearRect(0, 0, w, h);
    // 天色：白天／黃昏／夜晚（平塗，不用漸層）
    var sa = o.sunAltitude;
    ctx.fillStyle = sa > 0 ? C.paper : (sa > -12 ? alpha(C.kon, 0.10) : alpha(C.kon, 0.20));
    ctx.fillRect(0, 0, w, hy);
    ctx.fillStyle = alpha(C.tori, 0.6);
    ctx.fillRect(0, hy, w, ground);

    // 仰角格線
    ctx.font = '11px ' + font; ctx.textAlign = 'left';
    [30, 60].forEach(function (a) {
      ctx.setLineDash([2, 4]); ctx.strokeStyle = C.faint; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, Y(a)); ctx.lineTo(w, Y(a)); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = C.nibi; ctx.fillText(a + '°', 3, Y(a) - 3);
    });
    // 地平線與方位
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(w, hy); ctx.stroke();
    var dirs = ['北', '東北', '東', '東南', '南', '西南', '西', '西北', '北'];
    ctx.font = '12px ' + font; ctx.textAlign = 'center'; ctx.fillStyle = C.ink;
    dirs.forEach(function (d, i) {
      var x = X(i * 45);
      ctx.beginPath(); ctx.moveTo(x, hy); ctx.lineTo(x, hy + 4); ctx.stroke();
      ctx.fillText(d, Math.min(Math.max(x, 10), w - 10), hy + 18);
    });

    // 軌跡
    ctx.font = '10px ' + font;
    if (st.mode === 'days') {
      var nowMs = currentMs();
      st.trailDays.forEach(function (t) {
        if (!t.o.aboveHorizon) return;
        if (Math.abs(t.ms - nowMs) < DAY / 2) return; // 目前這天由月亮本身表示
        var x = X(t.o.azimuth), y = Y(t.o.altitude);
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fillStyle = alpha(C.nibi, 0.6); ctx.fill();
        var p = localParts(t.ms);
        ctx.fillStyle = C.nibi; ctx.fillText(p.m + '/' + p.d, x, y - 6);
      });
    } else {
      ctx.strokeStyle = alpha(C.nibi, 0.6); ctx.lineWidth = 1;
      var prev = null;
      st.trailHours.forEach(function (t) {
        var up = t.o.altitude > 0;
        var x = X(t.o.azimuth), y = Y(Math.max(t.o.altitude, 0));
        if (up && prev && prev.up && Math.abs(prev.x - x) < w / 2) {
          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x, y); ctx.stroke();
        }
        if (up && Math.abs(t.h - Math.round(t.h)) < 1e-6 && Math.round(t.h) % 2 === 0) {
          ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fillStyle = alpha(C.nibi, 0.7); ctx.fill();
          ctx.fillStyle = C.nibi; ctx.fillText(Math.round(t.h) + '時', x, y - 6);
        }
        prev = { x: x, y: y, up: up };
      });
    }

    // 月亮
    if (o.aboveHorizon) {
      drawPhase(ctx, X(o.azimuth), Y(o.altitude), 11, o.illumination, skyRotation(o));
    } else {
      ctx.font = '13px ' + font; ctx.fillStyle = C.ake; ctx.textAlign = 'center';
      ctx.fillText('✕ 月亮在地平線下（' + o.direction + '方，' + o.altitude.toFixed(0) + '°）', w / 2, hy / 2);
    }
  }

  /* ---------- 文字說明 ---------- */
  function describe(ms, o) {
    var p = localParts(ms);
    var when = p.m + '/' + p.d + ' ' + pad(p.hh) + ':' + pad(p.mm);
    var sky = o.sunAltitude > 0 ? '白天' : (o.sunAltitude > -6 ? '黃昏或清晨' : '天黑');
    label.textContent = when;
    info.innerHTML = '<b>' + when + '</b>　' + sky + '　月相：' + o.phase + '（亮 ' + Math.round(o.illumination * 100) + '%）　' +
      (o.aboveHorizon ? '月亮在' + o.direction + '方，仰角約 ' + o.altitude5 + '°' : '月亮在地平線下，看不到');
  }

  /* ---------- 迴圈 ---------- */
  function draw() {
    if (!st.settings) return;
    var ms = currentMs();
    var s = st.settings;
    var o = MoonCalc.observe(new Date(ms), s.place.lat, s.place.lon);
    drawTop(o); drawSky(o); describe(ms, o);
  }

  function syncScrub() {
    if (st.mode === 'days') {
      scrub.max = String((st.settings.days - 1) * 100);
      scrub.value = String(Math.round(st.dayPos * 100));
    } else {
      scrub.max = '2400';
      scrub.value = String(Math.round(st.hourPos * 100));
    }
  }

  function tick(now) {
    if (!st.playing) return;
    var dt = st.last ? (now - st.last) / 1000 : 0;
    st.last = now;
    if (st.mode === 'days') {
      st.dayPos += dt * 1.5; // 每秒 1.5 天
      if (st.dayPos > st.settings.days - 1) st.dayPos = 0;
    } else {
      st.hourPos += dt * 2;  // 每秒 2 小時
      if (st.hourPos >= 24) st.hourPos = 0;
    }
    syncScrub();
    draw();
    requestAnimationFrame(tick);
  }

  function setPlaying(on) {
    st.playing = on;
    btn.textContent = on ? '暫停' : '播放';
    if (on) { st.last = 0; requestAnimationFrame(tick); }
  }

  function loadSettings() {
    st.settings = window.MoonLogState ? window.MoonLogState() : null;
    if (!st.settings) return;
    if (st.dayPos > st.settings.days - 1) st.dayPos = 0;
    var t = st.settings.time.split(':').map(Number);
    if (st.mode === 'days') st.hourPos = t[0] + t[1] / 60;
    rebuildTrails(); syncScrub(); draw();
  }

  btn.addEventListener('click', function () { setPlaying(!st.playing); });
  scrub.addEventListener('input', function () {
    setPlaying(false);
    if (st.mode === 'days') st.dayPos = Number(scrub.value) / 100;
    else st.hourPos = Number(scrub.value) / 100;
    draw();
  });
  scrub.addEventListener('change', function () {
    if (st.mode === 'days') { st.dayPos = Math.round(st.dayPos); rebuildTrails(); syncScrub(); draw(); }
  });
  Array.prototype.forEach.call(modeInputs, function (r) {
    r.addEventListener('change', function () {
      if (!r.checked) return;
      setPlaying(false);
      st.mode = r.value;
      st.dayPos = Math.round(st.dayPos);
      rebuildTrails(); syncScrub(); draw();
    });
  });
  document.addEventListener('moonlog:change', loadSettings);
  window.addEventListener('resize', draw);
  document.addEventListener('moonlog:theme', function () { readColors(); draw(); });

  readColors();
  loadSettings();
})();
