(function () {
  'use strict';

  var TZ_OFFSET = 8; // 台灣 UTC+8，沒有日光節約
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];

  var PLACES = [
    ['台北市', 25.033, 121.565], ['新北市', 25.012, 121.465], ['基隆市', 25.128, 121.741],
    ['桃園市', 24.994, 121.301], ['新竹市', 24.804, 120.971], ['新竹縣', 24.839, 121.004],
    ['苗栗縣', 24.560, 120.821], ['台中市', 24.148, 120.674], ['彰化縣', 24.076, 120.542],
    ['南投縣', 23.910, 120.684], ['雲林縣', 23.711, 120.541], ['嘉義市', 23.480, 120.449],
    ['嘉義縣', 23.459, 120.333], ['台南市', 22.999, 120.227], ['高雄市', 22.627, 120.301],
    ['屏東縣', 22.669, 120.488], ['宜蘭縣', 24.757, 121.753], ['花蓮縣', 23.977, 121.604],
    ['台東縣', 22.756, 121.144], ['澎湖縣', 23.571, 119.579], ['金門縣', 24.437, 118.318],
    ['連江縣', 26.160, 119.951]
  ];

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    place: $('place'), locate: $('locate'), start: $('start'), days: $('days'),
    time: $('time'), skyView: $('skyView'), where: $('where'), sheet: $('sheet')
  };

  var custom = null;          // 用 GPS 取得的位置
  var weatherCache = {};      // key: "lat,lon" → { 'YYYY-MM-DDTHH:00': {cc, pr, code} }
  var lastWeather;            // 目前畫面用的天氣（undefined=讀取中，null=失敗）

  /* ---------- 小工具 ---------- */
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function unstore(k) { try { localStorage.removeItem(k); } catch (e) { /* 無痕模式等 */ } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function taipeiToday() {
    var d = new Date(Date.now() + TZ_OFFSET * 3600000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function addDays(iso, n) {
    var p = iso.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function instant(iso, hhmm) {
    var p = iso.split('-').map(Number), t = hhmm.split(':').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2], t[0] - TZ_OFFSET, t[1]));
  }
  function weekday(iso) {
    var p = iso.split('-').map(Number);
    return WEEK[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()];
  }
  function currentPlace() {
    if (els.place.value === 'gps' && custom) return custom;
    var p = PLACES[Number(els.place.value)] || PLACES[0];
    return { name: p[0], lat: p[1], lon: p[2] };
  }

  /* ---------- 月亮的圖 ---------- */
  function moonSVG(o, skyView, size) {
    var r = size / 2 - 3, c = size / 2;
    var k = o.illumination;
    var rx = Math.abs(1 - 2 * k) * r;
    var sweep = k < 0.5 ? 0 : 1;
    var rot;
    if (skyView) {
      var z = o.limbFromZenith * Math.PI / 180;
      rot = Math.atan2(-Math.cos(z), -Math.sin(z)) * 180 / Math.PI;
    } else {
      rot = o.waxing ? 0 : 180; // 課本畫法：漸盈亮在右、漸虧亮在左
    }
    var lit = k < 0.005 ? '' :
      '<path d="M0,' + (-r) + ' A' + r + ',' + r + ' 0 0 1 0,' + r +
      ' A' + rx.toFixed(2) + ',' + r + ' 0 0 ' + sweep + ' 0,' + (-r) + ' Z"' +
      ' fill="var(--moon-lit)" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/>';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + o.phase + '">' +
      '<g transform="translate(' + c + ',' + c + ') rotate(' + rot.toFixed(1) + ')">' +
      '<circle r="' + r + '" fill="var(--moon-shade)" stroke="var(--faint)" stroke-width=".8" stroke-dasharray="2 2"/>' +
      lit + '</g></svg>';
  }

  /* ---------- 天氣（Open-Meteo，免金鑰） ---------- */
  function weatherWord(w) {
    if (!w) return null;
    var rainy = (w.code >= 51 && w.code <= 67) || (w.code >= 80 && w.code <= 82) || w.code >= 95;
    if (rainy || w.pr >= 0.1) return '雨';
    if (w.code === 45 || w.code === 48) return '陰';
    if (w.cc <= 30) return '晴';
    if (w.cc <= 70) return '多雲';
    return '陰';
  }

  function fetchJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function mergeHourly(target, data) {
    var h = data && data.hourly;
    if (!h || !h.time) return;
    for (var i = 0; i < h.time.length; i++) {
      if (h.cloud_cover[i] == null) continue;
      target[h.time[i]] = { cc: h.cloud_cover[i], pr: h.precipitation[i] || 0, code: h.weather_code[i] };
    }
  }

  function loadWeather(place, firstDay, lastDay) {
    var key = place.lat.toFixed(3) + ',' + place.lon.toFixed(3);
    if (weatherCache[key]) return Promise.resolve(weatherCache[key]);
    var common = 'latitude=' + place.lat + '&longitude=' + place.lon +
      '&hourly=cloud_cover,precipitation,weather_code&timezone=Asia%2FTaipei';
    var jobs = [fetchJSON('https://api.open-meteo.com/v1/forecast?' + common + '&past_days=92&forecast_days=16')];
    var oldest = addDays(taipeiToday(), -90);
    if (firstDay < oldest) {
      var end = lastDay < oldest ? lastDay : oldest;
      jobs.push(fetchJSON('https://archive-api.open-meteo.com/v1/archive?' + common +
        '&start_date=' + firstDay + '&end_date=' + end).catch(function () { return null; }));
    }
    return Promise.all(jobs).then(function (res) {
      var table = {};
      res.forEach(function (d) { mergeHourly(table, d); });
      weatherCache[key] = table;
      return table;
    });
  }

  function hourKey(iso, hhmm) {
    var t = hhmm.split(':').map(Number);
    var h = t[0] + (t[1] >= 30 ? 1 : 0);
    if (h === 24) { iso = addDays(iso, 1); h = 0; }
    return iso + 'T' + pad(h) + ':00';
  }

  /* ---------- 畫表 ---------- */
  function hiddenKey(iso) { return 'moonlog:x:' + iso; }

  function buildRows() {
    var place = currentPlace();
    var start = els.start.value || taipeiToday();
    var days = Math.max(1, Math.min(60, Number(els.days.value) || 28));
    var time = els.time.value || '18:40';
    var rows = [];
    for (var i = 0; i < days; i++) {
      var iso = addDays(start, i);
      var o = MoonCalc.observe(instant(iso, time), place.lat, place.lon);
      rows.push({ iso: iso, time: time, obs: o, hidden: store(hiddenKey(iso)) === '1' });
    }
    return { place: place, rows: rows };
  }

  function cell(row, field, skyView, weather) {
    var o = row.obs;
    var gone = !o.aboveHorizon || row.hidden;
    var p = row.iso.split('-');
    switch (field) {
      case 'date':
        return Number(p[1]) + '/' + Number(p[2]) + '<small>（' + weekday(row.iso) + '）</small>';
      case 'time':
        return row.time;
      case 'weather': {
        if (weather === undefined) return '<small>讀取中</small>';
        var w = weather && weather[hourKey(row.iso, row.time)];
        var word = weatherWord(w);
        if (!word) return '<small>查不到<br>請自己看</small>';
        var note = (o.aboveHorizon && !row.hidden && (word === '陰' || word === '雨'))
          ? '<small class="wx-note">可能被雲擋</small>' : '';
        return word + '<small>雲量 ' + Math.round(w.cc) + '%</small>' + note;
      }
      case 'dir':
        return gone ? '<span class="x">✕</span>' : o.direction + '<small>' + o.azimuth.toFixed(0) + '°</small>';
      case 'alt':
        return gone ? '<span class="x">✕</span>' : o.altitude5 + '°<small>' + o.altitude.toFixed(1) + '°</small>';
      case 'pic':
        if (gone) {
          // 看不到時仍附上理論月相；月亮在地平線下沒有「天空中的方向」，一律用課本畫法
          return '<span class="x">✕</span><small>' + (row.hidden ? '沒看到' : '在地平線下') + '</small>' +
            '<div class="theory">' + moonSVG(o, false, 40) +
            '<small>理論：' + o.phase + '・亮 ' + Math.round(o.illumination * 100) + '%</small></div>';
        }
        return moonSVG(o, skyView, 56) + '<span class="phase">' + o.phase + '</span><small>亮 ' + Math.round(o.illumination * 100) + '%</small>';
    }
    return '';
  }

  var FIELDS = [['date', '日期'], ['time', '時間'], ['weather', '天氣'], ['dir', '方位'], ['alt', '仰角'], ['pic', '月亮的樣子']];

  function render(weather) {
    var data = buildRows();
    var today = taipeiToday();
    var sky = els.skyView.checked;
    var html = '';
    for (var b = 0; b < data.rows.length; b += 7) {
      var chunk = data.rows.slice(b, b + 7);
      html += '<table class="block"><tbody>';
      FIELDS.forEach(function (f) {
        html += '<tr><th scope="row">' + f[1] + '</th>';
        for (var i = 0; i < 7; i++) {
          var row = chunk[i];
          if (!row) { html += '<td class="empty"></td>'; continue; }
          var cls = (f[0] === 'pic' ? 'pic' : '') + (row.iso === today ? ' is-today' : '');
          html += '<td class="' + cls.trim() + '">' + cell(row, f[0], sky, weather) + '</td>';
        }
        html += '</tr>';
      });
      html += '<tr class="toggle"><th scope="row">實際</th>';
      for (var j = 0; j < 7; j++) {
        var r = chunk[j];
        if (!r) { html += '<td class="empty"></td>'; continue; }
        html += r.obs.aboveHorizon
          ? '<td><label><input type="checkbox" data-iso="' + r.iso + '"' + (r.hidden ? ' checked' : '') + '> 沒看到</label></td>'
          : '<td></td>';
      }
      html += '</tr></tbody></table>';
    }
    els.sheet.innerHTML = html;

    var pl = data.place;
    els.where.innerHTML = '計算地點：' + pl.name + '（北緯 ' + pl.lat.toFixed(2) + '°，東經 ' + pl.lon.toFixed(2) + '°）　' +
      '方位下方的小字是實際角度，仰角下方的小字是未取整的仰角。' +
      (weather === null ? '<br><span class="warn">天氣資料連不上，天氣欄請自己填。</span>' : '');
  }

  var token = 0;
  function refresh() {
    saveSettings();
    lastWeather = undefined;
    render(undefined);
    var data = buildRows();
    var my = ++token;
    loadWeather(data.place, data.rows[0].iso, data.rows[data.rows.length - 1].iso)
      .then(function (w) { if (my === token) { lastWeather = w; render(w); } })
      .catch(function () { if (my === token) { lastWeather = null; render(null); } });
    document.dispatchEvent(new CustomEvent('moonlog:change'));
  }

  // 給下方動畫讀目前的設定
  window.MoonLogState = function () {
    return {
      place: currentPlace(),
      start: els.start.value || taipeiToday(),
      days: Math.max(1, Math.min(60, Number(els.days.value) || 28)),
      time: els.time.value || '18:40'
    };
  };

  /* ---------- 設定 ---------- */
  function saveSettings() {
    store('moonlog:settings', JSON.stringify({
      place: els.place.value, custom: custom, start: els.start.value,
      days: els.days.value, time: els.time.value, sky: els.skyView.checked
    }));
  }
  function loadSettings() {
    var s = null;
    try { s = JSON.parse(store('moonlog:settings') || 'null'); } catch (e) { s = null; }
    if (!s) return;
    if (s.custom) { custom = s.custom; addGpsOption(); }
    if (s.place != null) els.place.value = s.place;
    if (s.start) els.start.value = s.start;
    if (s.days) els.days.value = s.days;
    if (s.time) els.time.value = s.time;
    if (typeof s.sky === 'boolean') els.skyView.checked = s.sky;
  }
  function addGpsOption() {
    var opt = els.place.querySelector('option[value=gps]');
    if (!opt) {
      opt = document.createElement('option');
      opt.value = 'gps';
      els.place.insertBefore(opt, els.place.firstChild);
    }
    opt.textContent = '我的位置（' + custom.lat.toFixed(2) + ', ' + custom.lon.toFixed(2) + '）';
  }

  PLACES.forEach(function (p, i) {
    var opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = p[0];
    els.place.appendChild(opt);
  });
  els.place.value = '4'; // 預設新竹市
  els.start.value = '2026-12-01'; // 這次作業：12/1～12/28
  loadSettings();

  els.locate.addEventListener('click', function () {
    if (!navigator.geolocation) { els.where.innerHTML = '<span class="warn">這個瀏覽器不能定位，請從清單選縣市。</span>'; return; }
    els.locate.disabled = true;
    els.locate.textContent = '定位中…';
    navigator.geolocation.getCurrentPosition(function (pos) {
      custom = { name: '我的位置', lat: pos.coords.latitude, lon: pos.coords.longitude };
      addGpsOption();
      els.place.value = 'gps';
      els.locate.disabled = false;
      els.locate.textContent = '用我現在的位置';
      refresh();
    }, function () {
      els.locate.disabled = false;
      els.locate.textContent = '用我現在的位置';
      els.where.innerHTML = '<span class="warn">沒有取得位置權限，請從清單選縣市。</span>';
    }, { timeout: 10000, maximumAge: 600000 });
  });

  ['place', 'start', 'days', 'time'].forEach(function (k) { els[k].addEventListener('change', refresh); });
  els.skyView.addEventListener('change', function () {
    saveSettings();
    render(lastWeather);
  });

  els.sheet.addEventListener('change', function (e) {
    var t = e.target;
    if (!t.matches('input[data-iso]')) return;
    if (t.checked) store(hiddenKey(t.dataset.iso), '1'); else unstore(hiddenKey(t.dataset.iso));
    render(lastWeather);
  });

  refresh();
})();
