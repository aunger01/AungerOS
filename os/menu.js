// Aunger OS · 菜单栏下拉：Aunger OS（品牌菜单）/ 文件 / 编辑 / 显示 / 前往 / 帮助
// 纯前端，接现成能力（XZApps / XZWM / Fullscreen API），零后端。
(function () {
  var bar = document.querySelector('.menubar');
  if (!bar) return;
  var triggers = [].slice.call(bar.querySelectorAll('.menu'));
  var brand = bar.querySelector('.menu-brand');
  if (brand) triggers.unshift(brand);
  if (!triggers.length) return;

  function trigKey(t) { return t.getAttribute('data-menu') || t.textContent.trim(); }

  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  };

  // ---- 动作：全部基于页面已存在的对象，缺失时安全降级 ----
  function openApp(id) {
    if (window.XZApps && typeof window.XZApps.open === 'function') window.XZApps.open(id);
  }
  function closeAll() {
    // wins 是闭包内对象，靠遍历已打开的 .window 的 data-app 逐个关
    var wins = [].slice.call(document.querySelectorAll('.window[data-app]'));
    wins.forEach(function (w) {
      var id = w.getAttribute('data-app');
      if (window.XZWM && typeof window.XZWM.close === 'function') window.XZWM.close(id);
    });
  }
  function reload() { location.reload(); }
  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        var el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch (e) { /* 浏览器拒绝则忽略，F11 仍可用 */ }
  }
  function copyLink() {
    var done = function () { flash('链接已复制'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(location.href).then(done, function () { flash('复制失败，请手动复制'); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = location.href;
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { flash('复制失败，请手动复制'); }
      document.body.removeChild(ta);
    }
  }
  function openExternal(url) { window.open(url, '_blank', 'noopener'); }
  // 在 OS 内 Safari 打开网址：走 openUrl 内嵌标签，缺接口时退回系统新标签
  function openInSafari(url, title) {
    if (window.XZApps && typeof window.XZApps.openUrl === 'function') { window.XZApps.openUrl(url, title); return; }
    openExternal(url);
  }
  // 快捷站点（2026-12-31）：与 os/settings.js 的 xz.settings.v1.links 同口径。
  // menu.js 同步加载、settings.js 懒加载，所以菜单直接读 localStorage，设置一改展开即生效。
  var DEFAULT_LINKS = [
    { name: '个人主页', url: 'https://l1n2.com' },
    { name: '私藏好站', url: 'https://nav.l1n2.com' }
  ];
  function menuLinks() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem('xz.settings.v1') || '{}') || {}; } catch (e) { raw = {}; }
    if (!Array.isArray(raw.links)) return DEFAULT_LINKS;
    var out = [];
    raw.links.slice(0, 8).forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var u = String(it.url == null ? '' : it.url).trim();
      if (!/^https?:\/\//i.test(u) || /\s/.test(u)) return;
      var p;
      try { p = new URL(u); if ((p.protocol !== 'http:' && p.protocol !== 'https:') || !p.hostname) return; } catch (e) { return; }
      var n = String(it.name == null ? '' : it.name).replace(/\s+/g, ' ').trim().slice(0, 16);
      if (!n) n = p.hostname.replace(/^www\./, '').slice(0, 16);
      out.push({ name: n, url: u });
    });
    return out;
  }
  function openSettings(tab) {
    if (window.XZLaunchpad && typeof window.XZLaunchpad.openApp === 'function') window.XZLaunchpad.openApp('settings', tab);
  }
  function showAbout() {
    openApp('term');
    setTimeout(function () {
      var inp = document.querySelector('.window.app-term .term-in');
      if (!inp) return;
      inp.value = 'about';
      inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }, 350);
  }
  function showHelp() {
    openApp('term');
    setTimeout(function () {
      var inp = document.querySelector('.window.app-term .term-in');
      if (!inp) return;
      inp.value = 'help';
      inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }, 350);
  }

  // ---- 轻量提示（复用菜单栏时钟区，避免引入新浮层抢层级）----
  var flashTimer = null;
  function flash(msg) {
    var clock = document.getElementById('os-clock');
    if (!clock) return;
    var old = clock.textContent;
    clock.textContent = msg;
    clock.style.color = '#ffd8a8';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      clock.textContent = old;
      clock.style.color = '';
    }, 1600);
  }

  // ---- 菜单数据：label / hint(右端) / action / sep ----
  var MENUS = {
    'brand': [
      { label: '关于本机', action: function () { openSettings('about'); } },
      { label: '系统设置…', hint: '⌘,', action: function () { openSettings('look'); } },
      { sep: true },
      { label: '进入全屏', id: 'fullscreen', action: toggleFullscreen },
      { sep: true },
      { label: '重新载入', action: reload },
      { label: '关闭所有窗口', action: closeAll }
    ],
    '文件': [
      { label: '新建终端', hint: '⌘T', action: function () { openApp('term'); } },
      { label: '打开访达', hint: '⌘F', action: function () { openApp('doc'); } },
      { label: '打开浏览器', action: function () { openApp('fx'); } },
      { sep: true },
      { label: '重新载入', action: reload }
    ],
    '编辑': [
      { label: '复制本页链接', action: copyLink },
      { label: '关闭所有窗口', action: closeAll }
    ],
    '显示': [
      { label: '进入全屏', id: 'fullscreen', action: toggleFullscreen },
      { sep: true },
      { label: '终端 · 浅色', action: function () { setTermTheme('light'); } },
      { label: '终端 · 深色', action: function () { setTermTheme('dark'); } }
    ],
    '前往': [
      { label: '终端', action: function () { openApp('term'); } },
      { label: '文档 · 访达', action: function () { openApp('doc'); } },
      { label: 'Safari · 浏览器', action: function () { openApp('fx'); } },
      { label: '通讯录', action: function () { openApp('team'); } }
    ],
    '帮助': [
      { label: '命令速查（help）', action: showHelp },
      { label: function () { return '关于 ' + ((window.XZContacts && window.XZContacts.brand && window.XZContacts.brand()) || 'Aunger') + ' OS'; }, action: showAbout },
      { sep: true },
      { label: '全屏：按 F11 或 显示▸进入全屏', act: 'tip' }
    ]
  };

  function setTermTheme(mode) {
    var wins = [].slice.call(document.querySelectorAll('.window.app-term'));
    if (!wins.length) { flash('请先打开终端'); return; }
    wins.forEach(function (w) {
      if (mode === 'light') w.classList.add('term-light');
      else w.classList.remove('term-light');
    });
    flash('终端已切换' + (mode === 'light' ? '浅色' : '深色'));
  }

  // ---- 渲染与交互 ----
  var panel = document.createElement('div');
  panel.className = 'menu-panel';
  panel.setAttribute('role', 'menu');
  document.body.appendChild(panel);
  var currentKey = null;
  var currentItems = [];

  // 「前往」末段动态拼可编辑快捷站点（空列表则不显示分隔线）
  function goItems() {
    var base = MENUS['前往'] || [];
    var links = menuLinks();
    if (!links.length) return base.slice();
    return base.concat([{ sep: true }], links.map(function (l) {
      return { label: l.name, action: function () { openInSafari(l.url, l.name); } };
    }));
  }

  function render(key) {
    var items = currentItems = (key === '前往' ? goItems() : (MENUS[key] || []));
    panel.innerHTML = items.map(function (it, idx) {
      if (it.sep) return '<div class="menu-sep" role="separator"></div>';
      var lab = typeof it.label === 'function' ? it.label() : it.label;
      var hint = it.hint ? '<span class="menu-hint">' + esc(it.hint) + '</span>' : '';
      return '<button class="menu-item" role="menuitem" data-idx="' + idx + '" data-id="' + (it.id || '') + '" data-act="' + (it.act || '') + '">' +
        '<span class="menu-label">' + esc(lab) + '</span>' + hint + '</button>';
    }).join('');
    // 全屏项文案随状态变化
    syncFullscreenLabel();
    // 定位到触发按钮正下方
    var trig = triggers.filter(function (t) { return trigKey(t) === key; })[0];
    if (trig) {
      var r = trig.getBoundingClientRect();
      panel.style.left = Math.max(8, r.left) + 'px';
      panel.style.top = r.bottom + 'px';
    }
    panel.classList.add('open');
  }

  function syncFullscreenLabel() {
    var fs = panel.querySelector('[data-id="fullscreen"] .menu-label');
    if (!fs) return;
    fs.textContent = document.fullscreenElement ? '退出全屏' : '进入全屏';
  }

  function closePanel() {
    panel.classList.remove('open');
    currentKey = null;
    currentItems = [];
    triggers.forEach(function (t) { t.classList.remove('on'); });
  }

  triggers.forEach(function (t) {
    var key = trigKey(t);
    if (!MENUS[key]) return;
    t.classList.add('menu-trigger');
    t.setAttribute('tabindex', '0');
    t.setAttribute('role', 'menubutton');
    t.setAttribute('aria-haspopup', 'menu');
    function activate(e) {
      e.stopPropagation();
      if (currentKey === key) { closePanel(); return; }
      closePanel();
      currentKey = key;
      t.classList.add('on');
      render(key);
    }
    t.addEventListener('click', activate);
    t.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(e); }
    });
    t.addEventListener('mouseenter', function () {
      // macOS 风格：一个菜单开着时，划过其它菜单直接切换
      if (currentKey && currentKey !== key) activate({ stopPropagation: function () {}, preventDefault: function () {} });
    });
  });

  panel.addEventListener('click', function (e) {
    var item = e.target.closest('.menu-item');
    if (!item) return;
    e.stopPropagation();
    // 按渲染时的数组索引精确取定义（含「前往」动态快捷站点）——不用 id 匹配（多数项无 id，空串会互相误命中）
    var idx = Number(item.getAttribute('data-idx'));
    var definition = currentItems[idx];
    closePanel();
    if (!definition) return;
    if (definition.act === 'tip') { flash('提示：浏览器原生 F11 也可全屏'); return; }
    if (typeof definition.action === 'function') definition.action();
  });

  document.addEventListener('click', function (e) {
    if (currentKey && !e.target.closest('.menu-panel') && !e.target.closest('.menu-trigger')) closePanel();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && currentKey) closePanel();
  });

  /* ---- 全局快捷键：兑现「文件」菜单里标的 ⌘T / ⌘F（Windows 上 Ctrl 同效） ----
     输入框 / 终端里不抢键：否则会在打字、选词时误触。*/
  function inTyping(e) {
    var t = e.target;
    if (!t || !t.tagName) return false;
    var tag = t.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable === true;
  }
  document.addEventListener('keydown', function (e) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
    // 输入框里只放行 ⌘（macOS 上 ⌘T/⌘F 不与文本编辑冲突）；Ctrl 在输入框内会让位给文本操作
    if (inTyping(e) && !e.metaKey) return;
    var k = (e.key || '').toLowerCase();
    if (k === 't') { e.preventDefault(); openApp('term'); }
    else if (k === 'f') { e.preventDefault(); openApp('doc'); }
    else if (k === ',') { e.preventDefault(); openSettings('look'); }
  });

  document.addEventListener('fullscreenchange', syncFullscreenLabel);
  window.addEventListener('resize', function () { if (currentKey) closePanel(); });
})();
