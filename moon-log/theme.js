/* 配色切換：自動（18:00～6:00 深色）→ 淺色 → 深色 */
(function () {
  'use strict';
  var btn = document.getElementById('themeBtn');
  var KEY = 'moonlog:theme';
  var NAMES = { auto: '自動', light: '淺色', dark: '深色' };

  function getPick() {
    try { var v = localStorage.getItem(KEY); return (v === 'light' || v === 'dark') ? v : 'auto'; }
    catch (e) { return 'auto'; }
  }
  function setPick(v) {
    try { if (v === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); }
    catch (e) { /* 無痕模式：只在這次有效 */ }
  }
  function autoTheme() {
    var h = new Date().getHours();
    return (h >= 18 || h < 6) ? 'dark' : 'light';
  }

  var pick = getPick();
  function apply() {
    var theme = pick === 'auto' ? autoTheme() : pick;
    if (document.documentElement.dataset.theme !== theme) {
      document.documentElement.dataset.theme = theme;
      document.dispatchEvent(new CustomEvent('moonlog:theme'));
    }
    btn.textContent = '配色：' + NAMES[pick] + (pick === 'auto' ? '（' + (theme === 'dark' ? '夜' : '日') + '）' : '');
    btn.title = '自動：晚上 6 點到早上 6 點用深色。點一下切換。';
  }

  btn.addEventListener('click', function () {
    pick = pick === 'auto' ? 'light' : (pick === 'light' ? 'dark' : 'auto');
    setPick(pick);
    apply();
  });

  // 每分鐘檢查一次，過了 18:00 會自己換成深色
  setInterval(function () { if (pick === 'auto') apply(); }, 60000);
  apply();
  document.dispatchEvent(new CustomEvent('moonlog:theme'));
})();
