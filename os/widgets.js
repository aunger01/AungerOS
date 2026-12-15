// Aunger OS · 桌面小组件：时钟 / 日历 / 天气 / 便签摘要
// 固定在桌面层（.desk-widgets，z-index 6：在壁纸之上、窗口之下），毛玻璃卡片，可自由拖动并记住位置。
// 显隐与位置存 localStorage['xz.widgets.v1']：{ on:{clock,calendar,weather,notes}, pos:{id:{x,y}} }；
// 系统设置「桌面小组件」页通过 window.XZWidgets（XZWidgets.setOn / resetPos / resetAll / isOn）开关与复位。
// 天气走 open-meteo 免费接口（无 key，CORS 允许）：按浏览器时区映射到城市（默认北京），可用定位键取当前位置；
// 结果缓存 20 分钟，失败不打扰、点一下卡片重试。便签摘要读取 xz.stickies.v2，监听 xz-notes 事件即时刷新。
(function () {
  if (window.XZWidgets) return;

  var KEY = 'xz.widgets.v1';
  var WKEY = 'xz.widgets.weather.cache';
  var LKEY = 'xz.widgets.weather.loc';
  var ITEMS = [
    { id: 'clock', name: '时钟', desc: '大号数字时间与日期，随系统时间走' },
    { id: 'calendar', name: '日历', desc: '当月月历，今天高亮' },
    { id: 'weather', name: '天气', desc: '按所在时区城市显示实时天气（北京默认，可定位）' },
    { id: 'notes', name: '便签摘要', desc: '列出最近几张便签的首行，点某张打开它，点＋新建便签' }
  ];
  var SIZES = { clock: [208, 170], calendar: [208, 208], weather: [208, 124], notes: [208, 150] };
  var DOCK_PAD = 86;   // 下方给程序坞留出的高度
  var state = { on: {}, pos: {} };
  var els = {};
  var layer = null, deskEl = null;
  var wData = null, wFail = false, wBusy = false, wLoadedKey = '';
  var lastCalDay = '';

  function load() {
    var raw = {};
    try { raw = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { raw = {}; }
    var ron = raw.on && typeof raw.on === 'object' ? raw.on : {};
    var rpos = raw.pos && typeof raw.pos === 'object' ? raw.pos : {};
    state = { on: {}, pos: {} };
    ITEMS.forEach(function (it) {
      state.on[it.id] = typeof ron[it.id] === 'boolean' ? ron[it.id] : true;
      var p = rpos[it.id];
      if (p && isFinite(p.x) && isFinite(p.y)) state.pos[it.id] = { x: Number(p.x), y: Number(p.y) };
    });
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ on: state.on, pos: state.pos })); } catch (e) {}
  }

  function defaultPos(W, H) {
    var r = Math.max(12, W - 24 - 208);
    var l = Math.max(12, r - 16 - 208);
    var y = 22, g = 16;
    return {
      clock: { x: l, y: y },
      calendar: { x: r, y: y },
      weather: { x: r, y: y + 208 + g },
      notes: { x: l, y: y + 170 + g }
    };
  }
  function clampPos(id, x, y) {
    var s = SIZES[id];
    var W = deskEl ? deskEl.clientWidth : 1200;
    var H = deskEl ? deskEl.clientHeight : 700;
    var maxX = Math.max(8, W - s[0] - 8);
    var maxY = Math.max(8, H - s[1] - DOCK_PAD);
    return { x: Math.max(8, Math.min(x, maxX)), y: Math.max(8, Math.min(y, maxY)) };
  }
  function place(id) {
    var el = els[id];
    if (!el || !deskEl) return;
    var s = SIZES[id];
    var p = state.pos[id] || defaultPos(deskEl.clientWidth, deskEl.clientHeight)[id];
    var c = clampPos(id, p.x, p.y);
    el.style.width = s[0] + 'px';
    el.style.height = s[1] + 'px';
    el.style.left = c.x + 'px';
    el.style.top = c.y + 'px';
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- 时钟 ---------- */
  function renderClock() {
    var el = els.clock;
    if (!el) return;
    el.innerHTML = '<div class="dw-c-time">--:--</div><div class="dw-c-date">--</div>';
    tickClock();
  }
  function tickClock() {
    var el = els.clock;
    if (!el || el.style.display === 'none') return;
    var d = new Date();
    var t = el.querySelector('.dw-c-time');
    var dt = el.querySelector('.dw-c-date');
    if (t) t.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (dt) dt.textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  }

  /* ---------- 日历 ---------- */
  function renderCalendar() {
    var el = els.calendar;
    if (!el) return;
    var now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
    lastCalDay = y + '-' + m + '-' + today;
    var first = new Date(y, m, 1).getDay();
    var days = new Date(y, m + 1, 0).getDate();
    var prevDays = new Date(y, m, 0).getDate();
    var cells = [], i, k;
    for (i = 0; i < first; i++) cells.push({ d: prevDays - first + 1 + i, out: true });
    for (i = 1; i <= days; i++) cells.push({ d: i, out: false, today: i === today });
    k = (7 - (cells.length % 7)) % 7;
    for (i = 1; i <= k; i++) cells.push({ d: i, out: true });
    var wd = ['日', '一', '二', '三', '四', '五', '六'].map(function (x) { return '<span>' + x + '</span>'; }).join('');
    var grid = cells.map(function (c) {
      return '<span class="dw-cal-d' + (c.out ? ' out' : '') + (c.today ? ' today' : '') + '">' + c.d + '</span>';
    }).join('');
    el.innerHTML = '<div class="dw-cal-top"><b>' + (m + 1) + '月</b><span>' + y + '</span></div>' +
      '<div class="dw-cal-wk">' + wd + '</div>' +
      '<div class="dw-cal-grid">' + grid + '</div>';
  }
  function checkCalendarDay() {
    var d = new Date();
    if (d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() !== lastCalDay) renderCalendar();
  }

  /* ---------- 天气 ---------- */
  var CITIES = {
    'Asia/Shanghai': { name: '北京', lat: 39.9042, lon: 116.4074 },
    'Asia/Chongqing': { name: '重庆', lat: 29.5630, lon: 106.5516 },
    'Asia/Urumqi': { name: '乌鲁木齐', lat: 43.8256, lon: 87.6168 },
    'Asia/Hong_Kong': { name: '香港', lat: 22.3193, lon: 114.1694 },
    'Asia/Macau': { name: '澳门', lat: 22.1987, lon: 113.5439 },
    'Asia/Taipei': { name: '台北', lat: 25.0330, lon: 121.5654 },
    'Asia/Tokyo': { name: '东京', lat: 35.6762, lon: 139.6503 },
    'Asia/Seoul': { name: '首尔', lat: 37.5665, lon: 126.9780 },
    'Asia/Singapore': { name: '新加坡', lat: 1.3521, lon: 103.8198 },
    'Asia/Bangkok': { name: '曼谷', lat: 13.7563, lon: 100.5018 },
    'Asia/Dubai': { name: '迪拜', lat: 25.2048, lon: 55.2708 },
    'Europe/London': { name: '伦敦', lat: 51.5074, lon: -0.1278 },
    'Europe/Paris': { name: '巴黎', lat: 48.8566, lon: 2.3522 },
    'Europe/Berlin': { name: '柏林', lat: 52.5200, lon: 13.4050 },
    'America/New_York': { name: '纽约', lat: 40.7128, lon: -74.0060 },
    'America/Chicago': { name: '芝加哥', lat: 41.8781, lon: -87.6298 },
    'America/Los_Angeles': { name: '洛杉矶', lat: 34.0522, lon: -118.2437 },
    'Australia/Sydney': { name: '悉尼', lat: -33.8688, lon: 151.2093 }
  };
  var WLABEL = {
    clear: '晴', part: '多云', cloud: '阴', fog: '雾',
    drizzle: '毛毛雨', rain: '雨', snow: '雪', thunder: '雷阵雨'
  };
  var WICON = {
    clear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/></svg>',
    part: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.6 5.2V3.6M4.2 7.4 3 6.2M13 7.4l1.2-1.2"/><circle cx="8.6" cy="9.6" r="2.8"/><path d="M10.4 19.4h8a3.3 3.3 0 0 0 .4-6.6 4.8 4.8 0 0 0-9.1-1.2 3.9 3.9 0 0 0 .7 7.8Z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 18.6h9.6a3.7 3.7 0 0 0 .4-7.4A5.4 5.4 0 0 0 7 10a4.3 4.3 0 0 0 .2 8.6Z"/></svg>',
    fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 14.6h9.6a3.5 3.5 0 0 0 .4-7 5.2 5.2 0 0 0-10-1 4 4 0 0 0 0 8Z"/><path d="M5.4 17.6h13M7.4 20.4h9.2"/></svg>',
    drizzle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 14.8h9.6a3.6 3.6 0 0 0 .4-7.2 5.3 5.3 0 0 0-10-1 4.1 4.1 0 0 0 0 8.2Z"/><path d="M9 18v1.6M12 18v2.2M15 18v1.6"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 14.8h9.6a3.6 3.6 0 0 0 .4-7.2 5.3 5.3 0 0 0-10-1 4.1 4.1 0 0 0 0 8.2Z"/><path d="M8.8 17.4l-.9 2.8M12.4 17.4l-.9 2.8M16 17.4l-.9 2.8"/></svg>',
    snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 14.8h9.6a3.6 3.6 0 0 0 .4-7.2 5.3 5.3 0 0 0-10-1 4.1 4.1 0 0 0 0 8.2Z"/><path d="M8.6 18.2v1.6M12 18.2v2.4M15.4 18.2v1.6"/></svg>',
    thunder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 14.4h9.6a3.6 3.6 0 0 0 .4-7.2 5.3 5.3 0 0 0-10-1 4.1 4.1 0 0 0 0 8.2Z"/><path d="M12.8 16.2 10.6 19.4h2.8l-1.2 2.4"/></svg>'
  };
  function wKind(code) {
    code = Number(code) || 0;
    if (code === 0) return 'clear';
    if (code === 1 || code === 2) return 'part';
    if (code === 3) return 'cloud';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 51 && code <= 57) return 'drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'thunder';
    return 'cloud';
  }
  function locInfo() {
    try {
      var saved = JSON.parse(localStorage.getItem(LKEY) || 'null');
      if (saved && isFinite(saved.lat) && isFinite(saved.lon)) return saved;
    } catch (e) {}
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return CITIES[tz] || { name: '北京', lat: 39.9042, lon: 116.4074 };
  }
  function renderWeather() {
    var el = els.weather;
    if (!el) return;
    var loc = locInfo();
    el.innerHTML = '<div class="dw-w-top">' +
        '<span class="dw-w-ico" aria-hidden="true"></span>' +
        '<span class="dw-w-city">' + esc(loc.name) + '</span>' +
        '<button type="button" class="dw-w-loc" title="用当前位置定位" aria-label="用当前位置定位">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12 2.4v3.2M12 18.4v3.2M2.4 12h3.2M18.4 12h3.2"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="dw-w-main"><b class="dw-w-temp">--°</b>' +
        '<div class="dw-w-meta"><div class="dw-w-desc">加载中…</div><div class="dw-w-hl"></div></div>' +
      '</div>';
    var locBtn = el.querySelector('.dw-w-loc');
    if (locBtn) locBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      useGeo();
    });
    paintWeather();
    loadWeather(false);
  }
  function paintWeather() {
    var el = els.weather;
    if (!el) return;
    var ico = el.querySelector('.dw-w-ico');
    var temp = el.querySelector('.dw-w-temp');
    var desc = el.querySelector('.dw-w-desc');
    var hl = el.querySelector('.dw-w-hl');
    var city = el.querySelector('.dw-w-city');
    if (!ico || !temp) return;
    if (wData) {
      var kind = wKind(wData.code);
      ico.innerHTML = WICON[kind] || WICON.cloud;
      temp.textContent = wData.temp + '°';
      desc.textContent = WLABEL[kind] || '多云';
      hl.textContent = (isFinite(wData.hi) ? '最高 ' + wData.hi + '°' : '') + (isFinite(wData.lo) ? '  最低 ' + wData.lo + '°' : '');
      if (city) city.textContent = locInfo().name;
    } else if (wFail) {
      ico.innerHTML = WICON.cloud;
      temp.textContent = '--°';
      desc.textContent = '天气暂不可用';
      hl.textContent = '点一下卡片重试';
    }
  }
  function loadWeather(force) {
    var loc = locInfo();
    var key = Number(loc.lat).toFixed(2) + ',' + Number(loc.lon).toFixed(2);
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(WKEY) || 'null'); } catch (e) {}
    if (cached && cached.key === key && cached.d && typeof cached.d.temp === 'number') {
      if (!force && wLoadedKey === key) return;      // 本次会话已取过
      wData = cached.d; wFail = false;
      wLoadedKey = key;
      paintWeather();
      if (!force && Date.now() - Number(cached.t || 0) < 20 * 60 * 1000) return;   // 20 分钟内直接用缓存
    }
    if (wBusy) return;
    wBusy = true; wFail = false;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(loc.lat) +
      '&longitude=' + encodeURIComponent(loc.lon) +
      '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1';
    if (!window.fetch) { wBusy = false; wFail = !wData; paintWeather(); return; }
    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      wBusy = false;
      var cur = j && j.current, day = j && j.daily;
      if (!cur || typeof cur.temperature_2m !== 'number') throw new Error('bad');
      wData = {
        temp: Math.round(cur.temperature_2m),
        code: Number(cur.weather_code) || 0,
        hi: day && day.temperature_2m_max ? Math.round(day.temperature_2m_max[0]) : NaN,
        lo: day && day.temperature_2m_min ? Math.round(day.temperature_2m_min[0]) : NaN
      };
      wFail = false;
      wLoadedKey = key;
      try { localStorage.setItem(WKEY, JSON.stringify({ t: Date.now(), key: key, d: wData })); } catch (e) {}
      paintWeather();
    }).catch(function () {
      wBusy = false;
      if (!wData) { wFail = true; paintWeather(); }
    });
  }
  function useGeo() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(function (pos) {
      try {
        localStorage.setItem(LKEY, JSON.stringify({
          name: '当前位置', lat: pos.coords.latitude, lon: pos.coords.longitude
        }));
      } catch (e) {}
      wData = null; wFail = false;
      renderWeather();
    }, function () {
      var el = els.weather;
      if (!el) return;
      var hl = el.querySelector('.dw-w-hl');
      if (hl) hl.textContent = '无法获取定位（已拒绝或不可用）';
    }, { timeout: 8000, maximumAge: 10 * 60 * 1000 });
  }

  /* ---------- 便签摘要 ---------- */
  function renderNotes() {
    var el = els.notes;
    if (!el) return;
    var list = [];
    try { list = JSON.parse(localStorage.getItem('xz.stickies.v2') || '[]') || []; } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    var notes = list.filter(function (n) { return n && typeof n === 'object'; });
    var show = notes.slice(-3).reverse();
    var html = '<div class="dw-n-top"><b>便签</b><span class="dw-n-cnt">' + notes.length + '</span><span class="dw-n-add" role="button" title="新建便签" aria-label="新建便签">＋</span></div>';
    if (show.length) {
      html += '<div class="dw-n-list">' + show.map(function (n) {
        var line = String(n.text || '').split('\n')[0].trim() || '新便笺';
        var col = ['yellow', 'pink', 'mint', 'sky', 'lilac'].indexOf(n.color) > -1 ? n.color : 'yellow';
        return '<div class="dw-n-row" role="button" tabindex="-1" data-note-id="' + esc(n.id) + '" title="打开这张便签"><i class="dw-n-dot ' + col + '"></i><span>' + esc(line) + '</span></div>';
      }).join('') + '</div>';
    } else {
      html += '<p class="dw-n-empty">还没有便签，点一下新建</p>';
    }
    el.innerHTML = html;
  }

  /* ---------- 拖动与点击 ---------- */
  function wireDrag(el, id) {
    var sx = 0, sy = 0, ox = 0, oy = 0, dragging = false, moved = false, downTarget = null;
    function mv(e) {
      if (!dragging) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!moved) { moved = true; el.classList.add('dragging'); }
      if (e.cancelable) e.preventDefault();
      var s = SIZES[id];
      var W = deskEl.clientWidth, H = deskEl.clientHeight;
      var x = Math.max(8, Math.min(ox + dx, Math.max(8, W - s[0] - 8)));
      var y = Math.max(8, Math.min(oy + dy, Math.max(8, H - s[1] - DOCK_PAD)));
      el.style.left = x + 'px';
      el.style.top = y + 'px';
    }
    function up() {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('dragging');
      el.removeEventListener('pointermove', mv);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      if (moved) {
        state.pos[id] = { x: parseFloat(el.style.left) || 0, y: parseFloat(el.style.top) || 0 };
        save();
      } else if (id === 'notes') {
        // 点到某一行的已有便签 → 置顶并高亮那张；点 ＋ / 空白处 / 空态提示 → 新建便签
        var row = downTarget && downTarget.closest ? downTarget.closest('.dw-n-row[data-note-id]') : null;
        if (row && window.XZNotes && window.XZNotes.focus && window.XZNotes.focus(row.getAttribute('data-note-id'))) return;
        if (window.XZLaunchpad) window.XZLaunchpad.openApp('notes');
      } else if (id === 'weather') {
        loadWeather(true);
      }
    }
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('.dw-w-loc')) return;
      sx = e.clientX; sy = e.clientY;
      downTarget = e.target;   // 指针捕获后 pointerup 的 target 会变成卡片本身，这里先记下起点
      ox = parseFloat(el.style.left) || 0;
      oy = parseFloat(el.style.top) || 0;
      dragging = true; moved = false;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      el.addEventListener('pointermove', mv);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
  }

  function sync() {
    if (!layer) return;
    ITEMS.forEach(function (it) {
      var el = els[it.id];
      if (!el) return;
      var on = !!state.on[it.id];
      el.style.display = on ? '' : 'none';
      if (on) place(it.id);
    });
    if (state.on.weather) { if (!els.weather.innerHTML) renderWeather(); else loadWeather(false); }
    renderNotes();
  }

  function setOn(id, v) {
    if (!id || !Object.prototype.hasOwnProperty.call(state.on, id)) return;
    state.on[id] = !!v;
    save();
    if (id === 'weather' && v && els.weather) { if (!els.weather.innerHTML) renderWeather(); else loadWeather(false); }
    if (id === 'calendar' && v) renderCalendar();
    if (id === 'notes' && v) renderNotes();
    sync();
    document.dispatchEvent(new CustomEvent('xz-widgets', { detail: { on: state.on, pos: state.pos } }));
  }
  function resetPos() {
    state.pos = {};
    save();
    ITEMS.forEach(function (it) { place(it.id); });
    document.dispatchEvent(new CustomEvent('xz-widgets', { detail: { on: state.on, pos: state.pos } }));
  }
  function resetAll() {
    ITEMS.forEach(function (it) { state.on[it.id] = true; });
    state.pos = {};
    save();
    renderCalendar(); renderNotes();
    sync();
    document.dispatchEvent(new CustomEvent('xz-widgets', { detail: { on: state.on, pos: state.pos } }));
  }

  function build() {
    deskEl = document.querySelector('.desktop');
    if (!deskEl) return;
    load();
    layer = document.createElement('div');
    layer.className = 'desk-widgets';
    layer.setAttribute('role', 'group');
    layer.setAttribute('aria-label', '桌面小组件');
    deskEl.appendChild(layer);
    ITEMS.forEach(function (it) {
      var el = document.createElement('section');
      el.className = 'dw dw-' + it.id;
      el.dataset.widget = it.id;
      el.setAttribute('aria-label', it.name);
      layer.appendChild(el);
      els[it.id] = el;
    });
    renderClock();
    renderCalendar();
    renderNotes();
    // 天气只在开启时取数（默认开；关闭后不请求）
    if (state.on.weather) renderWeather();
    ITEMS.forEach(function (it) { wireDrag(els[it.id], it.id); });
    sync();
    setInterval(tickClock, 1000);
    setInterval(checkCalendarDay, 30000);
    setInterval(renderNotes, 20000);
    window.addEventListener('focus', renderNotes);
    document.addEventListener('xz-notes', renderNotes);
    window.addEventListener('resize', function () {
      ITEMS.forEach(function (it) {
        if (els[it.id] && els[it.id].style.display !== 'none') place(it.id);
      });
    });
  }

  window.XZWidgets = {
    items: ITEMS,
    isOn: function (id) { return !!state.on[id]; },
    onCount: function () { return ITEMS.filter(function (it) { return state.on[it.id]; }).length; },
    setOn: setOn,
    resetPos: resetPos,
    resetAll: resetAll,
    refreshWeather: function () { loadWeather(true); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, { once: true });
  else build();
})();
