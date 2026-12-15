// Aunger OS · 小工具：时钟（macOS 风格）
// 三个 tab：世界时钟 / 秒表 / 计时器。纯本地，无依赖；窗口用 XZWM 管理，
// 按需加载（启动台点开才拉这个文件）。所有定时器绑在窗口节点上，关窗即自停。
(function () {
  if (window.XZClock) return;

  var CITY_KEY = 'xz.clock.cities';
  // 预置城市库：[IANA 时区, 中文名, 搜索键(英文/拼音/别名), 英文名(候选展示用)]。
  // 同一时区可有多座城市（如洛杉矶/旧金山同属 America/Los_Angeles），按名字区分、各显其名。
  var CITIES = [
    ['Asia/Shanghai', '北京', 'beijing bj peking', 'Beijing'],
    ['Asia/Shanghai', '上海', 'shanghai sh', 'Shanghai'],
    ['Asia/Tokyo', '东京', 'tokyo dongjing', 'Tokyo'],
    ['Asia/Tokyo', '大阪', 'osaka daban', 'Osaka'],
    ['Asia/Seoul', '首尔', 'seoul shouer korea', 'Seoul'],
    ['Asia/Singapore', '新加坡', 'singapore xinjiapo', 'Singapore'],
    ['Asia/Hong_Kong', '香港', 'hong kong xianggang hk', 'Hong Kong'],
    ['Asia/Taipei', '台北', 'taipei taibei', 'Taipei'],
    ['Asia/Bangkok', '曼谷', 'bangkok mangu', 'Bangkok'],
    ['Asia/Jakarta', '雅加达', 'jakarta yajiada', 'Jakarta'],
    ['Asia/Dubai', '迪拜', 'dubai dibai', 'Dubai'],
    ['Asia/Kolkata', '孟买', 'mumbai mengmai india', 'Mumbai'],
    ['Asia/Kuala_Lumpur', '吉隆坡', 'kuala lumpur jilongpo', 'Kuala Lumpur'],
    ['Asia/Manila', '马尼拉', 'manila', 'Manila'],
    ['Asia/Ho_Chi_Minh', '胡志明市', 'ho chi minh saigon', 'Ho Chi Minh'],
    ['Asia/Riyadh', '利雅得', 'riyadh liyade', 'Riyadh'],
    ['Asia/Tehran', '德黑兰', 'tehran deheilan', 'Tehran'],
    ['Europe/London', '伦敦', 'london lundun', 'London'],
    ['Europe/Paris', '巴黎', 'paris bali', 'Paris'],
    ['Europe/Berlin', '柏林', 'berlin bolin', 'Berlin'],
    ['Europe/Rome', '罗马', 'rome roma luoma', 'Rome'],
    ['Europe/Madrid', '马德里', 'madrid madeli', 'Madrid'],
    ['Europe/Amsterdam', '阿姆斯特丹', 'amsterdam', 'Amsterdam'],
    ['Europe/Brussels', '布鲁塞尔', 'brussels bulusaier', 'Brussels'],
    ['Europe/Vienna', '维也纳', 'vienna weiyena', 'Vienna'],
    ['Europe/Zurich', '苏黎世', 'zurich sulishi', 'Zurich'],
    ['Europe/Stockholm', '斯德哥尔摩', 'stockholm', 'Stockholm'],
    ['Europe/Moscow', '莫斯科', 'moscow mosike', 'Moscow'],
    ['Europe/Istanbul', '伊斯坦布尔', 'istanbul yisitanbuer', 'Istanbul'],
    ['Europe/Lisbon', '里斯本', 'lisbon lisiben', 'Lisbon'],
    ['Europe/Dublin', '都柏林', 'dublin dubolin', 'Dublin'],
    ['Europe/Athens', '雅典', 'athens yadian', 'Athens'],
    ['America/New_York', '纽约', 'new york niuyue nyc', 'New York'],
    ['America/New_York', '华盛顿', 'washington huashengdun dc', 'Washington'],
    ['America/New_York', '波士顿', 'boston boshidun', 'Boston'],
    ['America/New_York', '迈阿密', 'miami maiami', 'Miami'],
    ['America/Chicago', '芝加哥', 'chicago zhijiage', 'Chicago'],
    ['America/Denver', '丹佛', 'denver danfo', 'Denver'],
    ['America/Los_Angeles', '洛杉矶', 'los angeles la luoshanji', 'Los Angeles'],
    ['America/Los_Angeles', '旧金山', 'san francisco sf jiujinshan bay', 'San Francisco'],
    ['America/Los_Angeles', '西雅图', 'seattle xiyatu', 'Seattle'],
    ['America/Phoenix', '凤凰城', 'phoenix fenghuangcheng', 'Phoenix'],
    ['America/Toronto', '多伦多', 'toronto duolunduo', 'Toronto'],
    ['America/Vancouver', '温哥华', 'vancouver wengehua', 'Vancouver'],
    ['America/Mexico_City', '墨西哥城', 'mexico moxige', 'Mexico City'],
    ['America/Sao_Paulo', '圣保罗', 'sao paulo shengbaoluo', 'São Paulo'],
    ['America/Argentina/Buenos_Aires', '布宜诺斯艾利斯', 'buenos aires', 'Buenos Aires'],
    ['America/Santiago', '圣地亚哥', 'santiago shengdiyage', 'Santiago'],
    ['Australia/Sydney', '悉尼', 'sydney xini', 'Sydney'],
    ['Australia/Melbourne', '墨尔本', 'melbourne moerben', 'Melbourne'],
    ['Australia/Brisbane', '布里斯班', 'brisbane bulisiban', 'Brisbane'],
    ['Australia/Perth', '珀斯', 'perth posi', 'Perth'],
    ['Pacific/Auckland', '奥克兰', 'auckland aokelan', 'Auckland'],
    ['Africa/Cairo', '开罗', 'cairo kailuo', 'Cairo'],
    ['Africa/Johannesburg', '约翰内斯堡', 'johannesburg', 'Johannesburg'],
    ['Africa/Lagos', '拉各斯', 'lagos', 'Lagos']
  ];
  var DEFAULT_NAMES = ['北京', '东京', '伦敦', '纽约'];

  // 设备本地时区（IANA）。顶部大字显示的就是设备本地时间，故默认城市里不再重复列出它。
  function localTz() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
  }
  function cityByTz(tz) {
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i][0] === tz) return CITIES[i];
    return null;
  }
  function defaultCities() {
    var tz = localTz();
    var list = [];
    DEFAULT_NAMES.forEach(function (nm) {
      for (var i = 0; i < CITIES.length; i++) {
        if (CITIES[i][1] === nm && CITIES[i][0] !== tz) { list.push({ tz: CITIES[i][0], name: CITIES[i][1] }); break; }
      }
    });
    for (var j = 0; j < CITIES.length && list.length < 4; j++) {
      if (CITIES[j][0] === tz) continue;
      if (list.some(function (x) { return x.name === CITIES[j][1]; })) continue;
      list.push({ tz: CITIES[j][0], name: CITIES[j][1] });
    }
    return list;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  // 城市条目统一为 { tz, name }；名字优先取城市库，未知时区回退为末段英文。
  function normCity(tz, name) {
    var c = cityByTz(tz);
    return { tz: tz, name: name || (c ? c[1] : String(tz).split('/').pop().replace(/_/g, ' ')) };
  }
  function loadCities() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(CITY_KEY) || 'null'); } catch (e) {}
    if (!Array.isArray(raw)) return defaultCities();
    var out = [];
    raw.forEach(function (item) {
      var tz = null, name = null;
      if (typeof item === 'string') tz = item;                       // 旧格式：时区字符串
      else if (item && typeof item === 'object') { tz = item.tz; name = item.name; }
      if (typeof tz !== 'string') return;
      if (!cityByTz(tz) && !name) return;                            // 未知且无名字，丢弃
      if (out.some(function (x) { return x.tz === tz && x.name === (name || (cityByTz(tz) || [])[1]); })) return;
      out.push(normCity(tz, name));
    });
    return out.length ? out : defaultCities();
  }
  function saveCities(list) {
    try { localStorage.setItem(CITY_KEY, JSON.stringify(list)); } catch (e) {}
  }

  // 某时区相对 UTC 的偏移（分钟）。hour12:false 在部分 locale 会返回 24，取模修正。
  function tzOffset(date, tz) {
    try {
      var f = new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
      var m = {};
      f.formatToParts(date).forEach(function (p) { m[p.type] = p.value; });
      var asUTC = Date.UTC(+m.year, +m.month - 1, +m.day, (+m.hour) % 24, +m.minute, +m.second);
      return Math.round((asUTC - date.getTime()) / 60000);
    } catch (e) { return -date.getTimezoneOffset(); }
  }
  function hmTime(date, tz) {
    try {
      return new Intl.DateTimeFormat('zh-CN', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
    } catch (e) {
      return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
    }
  }
  // 某时区的时/分/秒，供模拟表盘指针使用（无时区参数时用设备本地时间）
  function clockParts(date, tz) {
    try {
      var opt = { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' };
      if (tz) opt.timeZone = tz;
      var m = {};
      new Intl.DateTimeFormat('en-US', opt).formatToParts(date).forEach(function (p) { m[p.type] = p.value; });
      return { h: (+m.hour) % 24, m: +m.minute, s: +m.second };
    } catch (e) {
      return { h: date.getHours(), m: date.getMinutes(), s: date.getSeconds() };
    }
  }
  function diffLabel(date, tz) {
    var d = tzOffset(date, tz) - (-date.getTimezoneOffset()); // 目标时区 - 本地时区
    if (d === 0) return '与本地相同';
    var sign = d > 0 ? '+' : '−';
    var a = Math.abs(d), h = Math.floor(a / 60), mm = a % 60;
    return '本地' + sign + h + (mm ? '时' + mm + '分' : '小时');
  }
  function pad(n, w) { return String(n).padStart(w || 2, '0'); }
  function localDate(date) {
    var wk = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][date.getDay()];
    return date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日 · ' + wk;
  }

  // 模拟表盘：时针/分针/秒针三根指针，用 transform rotate 驱动
  function face(cls) {
    return '<span class="clk-face ' + cls + '"><i class="clk-h"></i><i class="clk-m"></i><i class="clk-s"></i></span>';
  }
  function setHands(faceEl, h, m, s) {
    if (!faceEl) return;
    var ha = ((h % 12) + m / 60) * 30;
    var ma = (m + s / 60) * 6;
    var sa = s * 6;
    function rot(sel, deg) { var n = faceEl.querySelector(sel); if (n) n.style.transform = 'rotate(' + deg + 'deg)'; }
    rot('.clk-h', ha); rot('.clk-m', ma); rot('.clk-s', sa);
  }
  function html() {
    return '<div class="clock-app" tabindex="-1">' +
      '<div class="clk-tabs" role="tablist">' +
        '<button type="button" class="clk-tab on" data-tab="world" role="tab" aria-selected="true">世界时钟</button>' +
        '<button type="button" class="clk-tab" data-tab="stopwatch" role="tab" aria-selected="false">秒表</button>' +
        '<button type="button" class="clk-tab" data-tab="timer" role="tab" aria-selected="false">计时器</button>' +
      '</div>' +
      '<div class="clk-panes">' +
        '<div class="clk-pane" data-pane="world">' +
          '<div class="clk-now">' +
            '<div class="clk-now-label">本地时间</div>' +
            '<div class="clk-now-main">' + face('clk-face-lg clk-now-face') +
              '<div class="clk-now-txt"><div class="clk-now-time">--:--</div><div class="clk-now-date"></div></div>' +
            '</div>' +
          '</div>' +
          '<div class="clk-cities"></div>' +
          '<div class="clk-add">' +
            '<input type="text" class="clk-add-input" placeholder="搜索城市（中文/英文/拼音）" autocomplete="off" spellcheck="false" aria-label="搜索并添加城市">' +
            '<div class="clk-suggest" hidden></div>' +
          '</div>' +
        '</div>' +
        '<div class="clk-pane" data-pane="stopwatch" hidden>' +
          '<div class="clk-dial-wrap">' + face('clk-face-xl clk-sw-face') + '</div>' +
          '<div class="clk-sw-time">00:00<span>.00</span></div>' +
          '<div class="clk-sw-ctrls">' +
            '<button type="button" class="clk-btn clk-sw-toggle">开始</button>' +
            '<button type="button" class="clk-btn clk-sw-lap" disabled>计次</button>' +
            '<button type="button" class="clk-btn clk-sw-reset" disabled>复位</button>' +
          '</div>' +
          '<div class="clk-laps"></div>' +
        '</div>' +
        '<div class="clk-pane" data-pane="timer" hidden>' +
          '<div class="clk-ti-ring">' +
            '<svg class="clk-ti-svg" viewBox="0 0 100 100" aria-hidden="true">' +
              '<circle class="clk-ti-track" cx="50" cy="50" r="44"></circle>' +
              '<circle class="clk-ti-arc" cx="50" cy="50" r="44"></circle>' +
            '</svg>' +
            '<div class="clk-ti-ring-in">' +
              '<div class="clk-ti-set"><input type="number" class="clk-ti-h" min="0" max="99" value="0" aria-label="小时"><span>时</span>' +
              '<input type="number" class="clk-ti-m" min="0" max="59" value="5" aria-label="分钟"><span>分</span>' +
              '<input type="number" class="clk-ti-s" min="0" max="59" value="0" aria-label="秒"><span>秒</span></div>' +
              '<div class="clk-ti-left" hidden>00:00</div>' +
            '</div>' +
          '</div>' +
          '<div class="clk-ti-ctrls">' +
            '<button type="button" class="clk-btn clk-ti-start">开始</button>' +
            '<button type="button" class="clk-btn clk-ti-cancel" disabled>取消</button>' +
          '</div>' +
          '<p class="clk-ti-tip">输入时长后点开始，到点会响铃提醒</p>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function beep() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var n = 0;
      var iv = setInterval(function () {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = 'sine'; o.frequency.value = n === 2 ? 1046 : 880;
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.24);
        o.start(); o.stop(ctx.currentTime + 0.26);
        if (++n >= 3) { clearInterval(iv); setTimeout(function () { try { ctx.close(); } catch (e) {} }, 400); }
      }, 320);
    } catch (e) {}
  }

  function wire(el) {
    var app = el.querySelector('.clock-app');
    var cities = loadCities();
    var activeTab = 'world';
    var ticker = 0, beepTimers = [];

    // 生命周期：任何 tick 先确认窗口还挂着，否则清掉所有定时器与计时器
    function alive() {
      if (el.isConnected) return true;
      clearInterval(ticker); ticker = 0;
      beepTimers.forEach(clearTimeout); beepTimers = [];
      return false;
    }
    function setTicker(fn, ms) {
      clearInterval(ticker);
      ticker = setInterval(function () { if (alive()) fn(); }, ms);
    }
    function stopTicker() { clearInterval(ticker); ticker = 0; }

    // ---------- 世界时钟 ----------
    var citiesBox = el.querySelector('.clk-cities');
    function paintCities() {
      citiesBox.innerHTML = cities.map(function (n) {
        return '<div class="clk-city" data-tz="' + esc(n.tz) + '" data-name="' + esc(n.name) + '">' +
          face('clk-face-sm') +
          '<span class="clk-city-name">' + esc(n.name) + '</span>' +
          '<span class="clk-city-time">--:--</span>' +
          '<span class="clk-city-diff"></span>' +
          '<button type="button" class="clk-city-del" title="移除">×</button>' +
          '</div>';
      }).join('');
      tickWorld();
    }
    function tickWorld() {
      var now = new Date();
      el.querySelector('.clk-now-time').textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
      el.querySelector('.clk-now-date').textContent = localDate(now);
      // 顶部本地大表盘
      var lp = clockParts(now, null);
      setHands(el.querySelector('.clk-now-face'), lp.h, lp.m, lp.s);
      // 各城市小表盘 + 时间 + 时差
      [].forEach.call(citiesBox.querySelectorAll('.clk-city'), function (row) {
        var tz = row.getAttribute('data-tz');
        row.querySelector('.clk-city-time').textContent = hmTime(now, tz);
        row.querySelector('.clk-city-diff').textContent = diffLabel(now, tz);
        var p = clockParts(now, tz);
        setHands(row.querySelector('.clk-face'), p.h, p.m, p.s);
      });
    }
    citiesBox.addEventListener('click', function (e) {
      var d = e.target.closest('.clk-city-del');
      if (!d) return;
      var row = d.closest('.clk-city');
      var tz = row.getAttribute('data-tz'), nm = row.getAttribute('data-name');
      cities = cities.filter(function (x) { return !(x.tz === tz && x.name === nm); });
      saveCities(cities); paintCities();
    });

    // 城市搜索：输入中文名/英文/拼音实时过滤候选，点选或回车添加。
    // 输入框节点只建一次、不重建（IME 安全）；只重绘候选列表。
    var addInput = el.querySelector('.clk-add-input');
    var sugBox = el.querySelector('.clk-suggest');
    var addFocus = -1, addMatches = [], composing = false;
    function matchCities(q) {
      q = String(q || '').trim().toLowerCase();
      var res = [];
      for (var i = 0; i < CITIES.length; i++) {
        var c = CITIES[i];
        var has = cities.some(function (x) { return x.tz === c[0] && x.name === c[1]; });
        if (has) continue;
        var hay = (c[1] + ' ' + c[2] + ' ' + c[3] + ' ' + c[0]).toLowerCase();
        if (!q || hay.indexOf(q) > -1) res.push(c);
        if (res.length >= 8) break;
      }
      return res;
    }
    function renderSuggest(list) {
      addMatches = list;
      if (addFocus >= list.length) addFocus = list.length - 1;
      if (!list.length) { sugBox.hidden = true; sugBox.innerHTML = ''; return; }
      sugBox.innerHTML = list.map(function (c, i) {
        return '<button type="button" class="clk-sug-item' + (i === addFocus ? ' active' : '') +
          '" data-tz="' + esc(c[0]) + '" data-name="' + esc(c[1]) + '">' +
          '<span class="clk-sug-name">' + esc(c[1]) + '</span>' +
          '<span class="clk-sug-en">' + esc(c[3]) + '</span>' +
          '</button>';
      }).join('');
      sugBox.hidden = false;
    }
    function refreshSuggest() {
      addFocus = -1;
      renderSuggest(matchCities(addInput.value));
    }
    function addCity(c) {
      cities.push({ tz: c[0], name: c[1] });
      saveCities(cities); paintCities();
      addInput.value = ''; addFocus = -1; addMatches = [];
      sugBox.hidden = true; sugBox.innerHTML = '';
    }
    addInput.addEventListener('compositionstart', function () { composing = true; });
    addInput.addEventListener('compositionend', function () { composing = false; refreshSuggest(); });
    addInput.addEventListener('input', function (e) { if (composing || e.isComposing) return; refreshSuggest(); });
    addInput.addEventListener('focus', refreshSuggest);
    addInput.addEventListener('blur', function () {
      setTimeout(function () { sugBox.hidden = true; }, 120);
    });
    addInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (sugBox.hidden) refreshSuggest();
        if (!addMatches.length) return;
        e.preventDefault();
        addFocus = e.key === 'ArrowDown'
          ? (addFocus + 1) % addMatches.length
          : (addFocus - 1 + addMatches.length) % addMatches.length;
        renderSuggest(addMatches);
      } else if (e.key === 'Enter') {
        var pick = addFocus >= 0 && addMatches[addFocus] ? addMatches[addFocus] : addMatches[0];
        if (pick) { e.preventDefault(); addCity(pick); }
      } else if (e.key === 'Escape') {
        sugBox.hidden = true; addInput.blur();
      }
    });
    sugBox.addEventListener('pointerdown', function (e) {
      var item = e.target.closest('.clk-sug-item');
      if (!item) return;
      e.preventDefault();
      var tz = item.getAttribute('data-tz'), nm = item.getAttribute('data-name');
      for (var i = 0; i < CITIES.length; i++) {
        if (CITIES[i][0] === tz && CITIES[i][1] === nm) { addCity(CITIES[i]); break; }
      }
    });

    // ---------- 秒表 ----------
    var swTime = el.querySelector('.clk-sw-time');
    var swSec = swTime.querySelector('span');
    var lapsBox = el.querySelector('.clk-laps');
    var bToggle = el.querySelector('.clk-sw-toggle'), bLap = el.querySelector('.clk-sw-lap'), bReset = el.querySelector('.clk-sw-reset');
    var swRun = false, swAcc = 0, swStart = 0, laps = [], lapAcc = 0;
    function swElapsed() { return swAcc + (swRun ? Date.now() - swStart : 0); }
    function fmtSw(ms) {
      var cs = Math.floor(ms / 10) % 100, total = Math.floor(ms / 1000);
      return pad(Math.floor(total / 60)) + ':' + pad(total % 60);
    }
    function paintSw() {
      var ms = swElapsed();
      swTime.firstChild.nodeValue = fmtSw(ms);
      swSec.textContent = '.' + pad(Math.floor(ms / 10) % 100);
      // 秒表大盘：分针走整分钟、秒针带毫秒连续扫动（macOS 秒表的长扫秒针）
      var totalSec = ms / 1000;
      var mm = Math.floor(totalSec / 60);
      var ss = totalSec % 60;
      setHands(el.querySelector('.clk-sw-face'), 0, mm, ss);
    }
    bToggle.addEventListener('click', function () {
      if (swRun) { swAcc += Date.now() - swStart; swRun = false; bToggle.textContent = '继续'; }
      else { swStart = Date.now(); swRun = true; bToggle.textContent = '暂停'; }
      bLap.disabled = !swRun && swAcc === 0;
      bReset.disabled = false;
      paintSw(); // 暂停/继续瞬间立即定格，避免等到下一 tick 才跳字
    });
    bLap.addEventListener('click', function () {
      if (!swRun) return;
      var ms = swElapsed(), split = ms - lapAcc; lapAcc = ms;
      laps.push({ total: ms, split: split });
      lapsBox.innerHTML = laps.map(function (l, i) {
        return '<div class="clk-lap"><span>计次 ' + (i + 1) + '</span><span>' + fmtSw(l.total) + '.' + pad(Math.floor(l.split / 10) % 100) + '</span></div>';
      }).join('');
    });
    bReset.addEventListener('click', function () {
      swRun = false; swAcc = 0; swStart = 0; laps = []; lapAcc = 0;
      bToggle.textContent = '开始'; bLap.disabled = true; bReset.disabled = true;
      lapsBox.innerHTML = ''; paintSw();
    });

    // ---------- 计时器 ----------
    var tiSet = el.querySelector('.clk-ti-set'), tiLeft = el.querySelector('.clk-ti-left');
    var hI = el.querySelector('.clk-ti-h'), mI = el.querySelector('.clk-ti-m'), sI = el.querySelector('.clk-ti-s');
    var bStart = el.querySelector('.clk-ti-start'), bCancel = el.querySelector('.clk-ti-cancel');
    var arc = el.querySelector('.clk-ti-arc');
    var ARC_C = 2 * Math.PI * 44; // r=44 的圆周长
    var tiRun = false, tiPaused = false, tiEnd = 0, tiRemain = 0, tiTotal = 0;
    // 圆环进度：剩余/总量，倒计时中逐渐收缩；未开始时隐藏
    function paintRing() {
      if (!arc) return;
      arc.style.strokeDasharray = ARC_C + ' ' + ARC_C;
      if (tiTotal > 0 && (tiRun || tiRemain > 0)) {
        var p = Math.max(0, Math.min(1, tiRemain / tiTotal));
        arc.style.strokeDashoffset = (ARC_C * (1 - p));
        arc.style.opacity = '1';
      } else {
        arc.style.strokeDashoffset = ARC_C;
        arc.style.opacity = '0';
      }
    }
    function clampInput(i) {
      var max = +i.max || 59, v = parseInt(i.value, 10);
      if (isNaN(v) || v < 0) v = 0; if (v > max) v = max;
      i.value = v; return v;
    }
    function paintTi() {
      var s = Math.max(0, Math.ceil(tiRemain / 1000));
      var h = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
      tiLeft.textContent = (h ? pad(h) + ':' : '') + pad(mm) + ':' + pad(ss);
      paintRing();
    }
    bStart.addEventListener('click', function () {
      if (tiRun) { // 暂停 / 继续
        if (tiPaused) { tiEnd = Date.now() + tiRemain; tiPaused = false; bStart.textContent = '暂停'; }
        else { tiRemain = Math.max(0, tiEnd - Date.now()); tiPaused = true; bStart.textContent = '继续'; }
        return;
      }
      var total = clampInput(hI) * 3600 + clampInput(mI) * 60 + clampInput(sI);
      if (total <= 0) return;
      tiRun = true; tiPaused = false; tiTotal = total * 1000; tiEnd = Date.now() + tiTotal; tiRemain = tiTotal;
      tiSet.hidden = true; tiLeft.hidden = false; bStart.textContent = '暂停'; bCancel.disabled = false;
      tiLeft.classList.remove('ring');
      paintTi(); // 立刻显示设定时长，不等定时器首 tick
    });
    bCancel.addEventListener('click', function () {
      tiRun = false; tiPaused = false; tiEnd = 0; tiRemain = 0; tiTotal = 0;
      tiSet.hidden = false; tiLeft.hidden = true; tiLeft.classList.remove('ring');
      bStart.textContent = '开始'; bCancel.disabled = true;
      paintRing();
    });
    function tickTimer() {
      if (!tiRun || tiPaused) return;
      tiRemain = tiEnd - Date.now();
      if (tiRemain <= 0) {
        tiRun = false; tiRemain = 0; tiLeft.textContent = '00:00'; tiLeft.classList.add('ring');
        paintRing();
        bStart.textContent = '开始'; bCancel.disabled = false;
        beep();
        var t = setTimeout(function () { if (el.isConnected) tiLeft.classList.remove('ring'); }, 2600);
        beepTimers.push(t);
        return;
      }
      paintTi();
    }

    // ---------- tab 切换与调度 ----------
    function selectTab(name) {
      activeTab = name;
      [].forEach.call(el.querySelectorAll('.clk-tab'), function (b) {
        var on = b.getAttribute('data-tab') === name;
        b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      [].forEach.call(el.querySelectorAll('.clk-pane'), function (p) {
        p.hidden = p.getAttribute('data-pane') !== name;
      });
      stopTicker();
      if (name === 'world') { paintCities(); setTicker(tickWorld, 1000); }
      else if (name === 'stopwatch') { paintSw(); setTicker(paintSw, 47); }
      else { paintTi(); setTicker(tickTimer, 200); }
    }
    el.querySelector('.clk-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.clk-tab');
      if (b) selectTab(b.getAttribute('data-tab'));
    });

    el.addEventListener('keydown', function (e) {
      if (activeTab === 'stopwatch') {
        if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); bToggle.click(); }
      }
    });
    // 点窗口任意处把焦点收回，键盘继续可用
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });

    selectTab('world');
  }

  function openClock() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('clock', '时钟', html(), { klass: 'app-clock', width: 316, height: 470 });
    if (!el) return null;
    if (!el.__clockWired) { el.__clockWired = true; wire(el); }
    setTimeout(function () { try { el.querySelector('.clock-app').focus({ preventScroll: true }); } catch (e) {} }, 60);
    return el;
  }

  window.XZClock = { open: openClock };
})();
