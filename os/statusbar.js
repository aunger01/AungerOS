// Aunger OS · 菜单栏状态区：Wi-Fi / 电池显示真实状态
// 只读浏览器真给得了的东西；拿不到就如实写进气泡，不画假数据。
(function () {
  var wifi = document.getElementById('st-wifi');
  var bat = document.getElementById('st-bat');
  if (!wifi && !bat) return;

  function setTip(el, text) {
    if (!el) return;
    var tip = el.querySelector('.st-tip');
    if (tip) tip.textContent = text;
    el.setAttribute('aria-label', text);
  }

  /* ---------- 网络：只报「在线/离线」；浏览器拿不到信号格数，连接类型也说不准，干脆不报 ---------- */
  function renderNet() {
    if (!wifi) return;
    var online = navigator.onLine !== false;
    wifi.classList.toggle('off', !online);
    setTip(wifi, online ? '网络：在线' : '网络：离线');
  }
  renderNet();
  window.addEventListener('online', renderNet);
  window.addEventListener('offline', renderNet);

  /* ---------- 电池：Battery Status API（Chromium 系支持；Safari/Firefox 无此 API） ---------- */
  var fill = document.getElementById('st-bat-fill');

  function paintBat(level, charging) {
    if (!bat) return;
    var pct = Math.round(level * 100);
    // 电池内腔 x=2..19 共 17px，按真实电量换算填充宽度
    if (fill) fill.setAttribute('width', String(Math.max(1.5, +(17 * level).toFixed(2))));
    bat.classList.toggle('charging', !!charging);
    bat.classList.toggle('low', !charging && level <= 0.2);
    setTip(bat, charging ? '电池 ' + pct + '% · 充电中' : '电池 ' + pct + '%');
  }

  if (bat) {
    if (typeof navigator.getBattery === 'function') {
      navigator.getBattery().then(function (bt) {
        function sync() { paintBat(bt.level, bt.charging); }
        sync();
        bt.addEventListener('levelchange', sync);
        bt.addEventListener('chargingchange', sync);
      }).catch(function () {
        bat.classList.add('unsupported');
        setTip(bat, '电池：无法读取');
      });
    } else {
      // 静态图大约 71%，不随真实电量变——压暗并说明，别让人误当真数据
      bat.classList.add('unsupported');
      setTip(bat, '电池：此浏览器不支持读取');
    }
  }
})();
