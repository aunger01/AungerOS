// Aunger OS · 程序坞（Dock）：按系统设置动态渲染图标 + 随数量自动缩放
// 设置存 localStorage['xz.settings.v1'].dock（显示的图标 id 数组；2026-12-18 起数组顺序即拖拽后的顺序）。
// 最近打开存 localStorage['xz.dock.recent.v1']（id 数组，时间倒序，最多 8 条）；右侧只显示「最近打开 − 当前 Dock 已显示」前 3 个。
// 由 desktop.html 同步引入（锁屏遮罩之下，无闪烁）；系统设置保存后派发 xz-settings 事件，这里重绘。
(function () {
  if (window.XZDock) return;

  var KEY = 'xz.settings.v1';
  var RECENT_KEY = 'xz.dock.recent.v1';
  var RECENT_SHOW = 3;    // 分隔线右侧最多显示几个最近应用
  var RECENT_KEEP = 8;    // 历史最多保留几条（去重后取前 3 显示）
  var V = '20261217-02';
  var MAX = 16;    // 程序坞最多放几个图标（含固定的启动台）
  var BASE = 10;   // 到 10 个都按 64px 显示
  var SIZE = 64, STEP = 4, MIN = 40;   // 超过 10 个后每多 1 个缩 4px，最小 40px

  // 顺序即程序坞中的默认顺序（2026-12-18 起外链 doubao/yuanbao 归到左侧混排；12-25 二期下掉公众号/视频号扫码）；
  // 启动台固定最左、不参与拖拽。图标一律带 ?v=：无查询串的图标会被 CF 边缘缓存成旧图。
  var ITEMS = [
    { id: 'launchpad', name: '启动台', tip: '启动台', group: 'sys', icon: 'os/icons/launchpad.svg?v=' + V, kind: 'launchpad' },
    { id: 'term', name: '终端', tip: '终端', group: 'sys', icon: 'os/icons/terminal.png?v=' + V, kind: 'app' },
    { id: 'doc', name: '访达', tip: '文档 · 访达', group: 'sys', icon: 'os/icons/finder.png?v=' + V, kind: 'app' },
    { id: 'fx', name: 'Safari', tip: 'Safari · 浏览器', group: 'sys', icon: 'os/icons/safari.png?v=' + V, kind: 'app' },
    { id: 'team', name: '通讯录', tip: '团队 · 通讯录', group: 'sys', icon: 'os/icons/contacts.png?v=' + V, kind: 'app' },
    { id: 'settings', name: '系统设置', tip: '系统设置', group: 'sys', icon: 'os/icons/settings.png?v=' + V, kind: 'app' },
    { id: 'calc', name: '计算器', tip: '计算器', group: 'mini', icon: 'os/icons/calculator.png?v=' + V, kind: 'app' },
    { id: 'notes', name: '便签', tip: '便签', group: 'mini', icon: 'os/icons/stickies.svg?v=' + V, kind: 'app' },
    { id: 'clock', name: '时钟', tip: '时钟', group: 'mini', icon: 'os/icons/clock.svg?v=20261215-28', kind: 'app' },
    { id: 'music', name: 'Ausic', tip: 'Ausic', group: 'mini', icon: 'os/icons/music-v2.png?v=20261223-3', kind: 'app' },
    { id: 'g2048', name: '2048', tip: '2048', group: 'mini', icon: 'os/icons/2048.svg?v=20261215-20', kind: 'app' },
    { id: 'snake', name: '贪吃蛇', tip: '贪吃蛇', group: 'mini', icon: 'os/icons/snake.svg?v=20261215-17', kind: 'app' },
    { id: 'mines', name: '扫雷', tip: '扫雷', group: 'mini', icon: 'os/icons/minesweeper.svg?v=20261215-20', kind: 'app' },
    { id: 'tetris', name: '俄罗斯方块', tip: '俄罗斯方块', group: 'mini', icon: 'os/icons/tetris.svg?v=20261216-1', kind: 'app' },
    { id: 'gomoku', name: '五子棋', tip: '五子棋', group: 'mini', icon: 'os/icons/gomoku.svg?v=20261216-3', kind: 'app' },
    { id: 'catchcat', name: '围住小猫', tip: '围住小猫', group: 'mini', icon: 'os/icons/catchcat.svg?v=20261216-5', kind: 'app' },
    { id: 'sudoku', name: '数独', tip: '数独', group: 'mini', icon: 'os/icons/sudoku.svg?v=20261216-7', kind: 'app' },
    { id: 'sokoban', name: '推箱子', tip: '推箱子', group: 'mini', icon: 'os/icons/sokoban.svg?v=20261218-1', kind: 'app' },
    { id: 'lianlian', name: '连连看', tip: '连连看', group: 'mini', icon: 'os/icons/lianlian.svg?v=20261218-1', kind: 'app' },
    { id: 'othello', name: '黑白棋', tip: '黑白棋', group: 'mini', icon: 'os/icons/othello.svg?v=20261218-1', kind: 'app' },
    { id: 'match3', name: '消消乐', tip: '消消乐', group: 'mini', icon: 'os/icons/match3.svg?v=20261218-1', kind: 'app' },
    { id: 'chess', name: '国际象棋', tip: '国际象棋', group: 'mini', icon: 'os/icons/chess.svg?v=20261218-1', kind: 'app' },
    { id: 'xiangqi', name: '中国象棋', tip: '中国象棋', group: 'mini', icon: 'os/icons/xiangqi.svg?v=20261218-1', kind: 'app' },
    { id: 'zhsl', name: '召唤神龙', tip: '召唤神龙', group: 'mini', icon: 'os/icons/zhsl.png?v=20261222-6', kind: 'app' },
    { id: 'heli', name: '直升飞机', tip: '直升飞机', group: 'mini', icon: 'os/icons/heli.svg?v=20261222-1', kind: 'app' },
    { id: 'plane', name: '飞机大战', tip: '飞机大战', group: 'mini', icon: 'os/icons/plane.svg?v=20261222-1', kind: 'app' },
    { id: 'tyt', name: '跳一跳', tip: '跳一跳', group: 'mini', icon: 'os/icons/tyt.svg?v=20261222-1', kind: 'app' },
    { id: 'dxg', name: '合成大西瓜', tip: '合成大西瓜', group: 'mini', icon: 'os/icons/dxg.svg?v=20261222-1', kind: 'app' },
    { id: 'donkey', name: '驴子跳', tip: '驴子跳', group: 'mini', icon: 'os/icons/donkey.svg?v=20261222-1', kind: 'app' },
    { id: 'solitaire', name: '纸牌', tip: '纸牌', group: 'mini', icon: 'os/icons/solitaire.svg?v=20261216-12', kind: 'app' },
    { id: 'doodle', name: '涂鸦板', tip: '涂鸦板', group: 'mini', icon: 'os/icons/doodle.svg?v=20261215-21', kind: 'app' },
    { id: 'pp', name: 'Photopea', tip: 'Photopea', group: 'mini', icon: 'os/icons/photopea.svg?v=20261215-24', kind: 'app' },
    { id: 'doubao', name: '豆包', tip: '豆包', group: 'link', icon: 'os/icons/doubao.png?v=' + V, kind: 'safari', url: 'https://www.doubao.com/' },
    { id: 'yuanbao', name: '元宝搜索', tip: '元宝搜索', group: 'link', icon: 'os/icons/yuanbao.png?v=' + V, kind: 'safari', url: 'https://so.qq.com/' }
  ];

  var DEFAULT = ['launchpad', 'term', 'doc', 'fx', 'team', 'doubao', 'yuanbao'];

  var byId = {};
  ITEMS.forEach(function (it) { byId[it.id] = it; });

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // 当前生效的图标列表：按存储顺序返回（尊重用户拖拽结果），无效/重复剔除，启动台固定最左。
  // 存储缺失/损坏时回退默认；远程新上架但用户从未存过的图标不会擅自塞进 Dock（由设置页开关决定）。
  function read() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    var list = Array.isArray(s.dock) ? s.dock : DEFAULT;
    var out = [], seen = {};
    list.forEach(function (id) { if (byId[id] && !seen[id]) { out.push(id); seen[id] = 1; } });
    out = out.filter(function (id) { return id !== 'launchpad'; });
    out.unshift('launchpad');
    return out;
  }

  // 写回拖拽后的顺序：只改 dock 字段，不动同对象里的壁纸/主题/清爽等设置
  function writeOrder(order) {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    s.dock = order.slice();
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  // 记一笔「最近打开」：id 去重、时间倒序、最多保留 RECENT_KEEP 条；启动台入口本身不记
  function recordRecent(id) {
    if (!byId[id] || id === 'launchpad') return;
    var list = [];
    try { list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') || []; } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (x) { return x !== id && byId[x]; });
    list.unshift(id);
    if (list.length > RECENT_KEEP) list.length = RECENT_KEEP;
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) {}
    render();   // 即时刷新右侧最近区
  }
  function recentList() {
    var list = [];
    try { list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch (e) {}
    return Array.isArray(list) ? list : [];
  }

  var suppressOpen = false;   // 拖拽结束后那次 click 不打开应用
  function open(id) {
    if (suppressOpen) return;
    var it = byId[id];
    if (!it) return;
    recordRecent(id);
    if (it.kind === 'href') { window.open(it.href, '_blank', 'noopener'); return; }
    // 豆包 / 元宝搜索：在 Safari 内嵌窗口里开标签（可无感对话）
    if (it.kind === 'safari') {
      if (window.XZApps && typeof window.XZApps.openUrl === 'function') window.XZApps.openUrl(it.url, it.name);
      return;
    }
    if (window.XZLaunchpad && typeof window.XZLaunchpad.openApp === 'function') {
      window.XZLaunchpad.openApp(id);
      return;
    }
    if (window.XZApps) window.XZApps.open(id);
  }

  var dock = document.querySelector('.dock');

  function sizeFor(n) {
    var s = n > BASE ? Math.max(MIN, SIZE - (n - BASE) * STEP) : SIZE;
    if (window.innerWidth <= 860) s = Math.min(s, 44);
    return s;
  }

  function applySize(n) {
    if (!dock) return;
    dock.style.setProperty('--dk', sizeFor(n) + 'px');
    dock.setAttribute('data-dock-count', String(n));
  }

  function itemHtml(it, isRecent, srcId) {
    var tip = (isRecent ? '最近打开 · ' : '') + it.tip;
    var inner = '<span class="tip">' + esc(tip) + '</span>' +
      '<span class="dock-icon img"><img src="' + it.icon + '" alt="' + esc(it.name) + '" draggable="false" /></span>';
    var cls = 'dock-item' + (isRecent ? ' dock-recent' : '') + (it.id === srcId ? ' dock-src' : '');
    if (it.kind === 'launchpad') {
      return '<button class="' + cls + ' dock-lp" type="button" data-launchpad data-dock="' + it.id + '" onclick="window.XZLaunchpad && XZLaunchpad.toggle()">' + inner + '</button>';
    }
    if (it.kind === 'href') {
      return '<a class="' + cls + '" data-dock="' + it.id + '" href="' + it.href + '" target="_blank" rel="noopener">' + inner + '<span class="dot"></span></a>';
    }
    return '<button class="' + cls + '" type="button" data-app="' + it.id + '" data-dock="' + it.id + '" onclick="window.XZDock && XZDock.open(\'' + it.id + '\')">' + inner + '<span class="dot"></span></button>';
  }

  // 按给定顺序（或读存档）渲染；srcId 为正在拖动的图标（原位占位变淡）
  function paint(on, srcId) {
    if (!dock) return;
    // 左侧：当前 Dock 已显示的图标（含外链，混排、可拖）
    var head = on.map(function (id) { return itemHtml(byId[id], false, srcId); }).join('');
    // 右侧：最近打开 − 当前 Dock 已显示，取前 3；启动台入口不计入
    var recent = recentList().filter(function (id) {
      return on.indexOf(id) < 0 && id !== 'launchpad' && byId[id];
    }).slice(0, RECENT_SHOW);
    var tail = recent.map(function (id) { return itemHtml(byId[id], true, ''); }).join('');
    var html = head;
    if (head && tail) html += '<span class="dock-sep"></span>';
    html += tail;
    if (!html) html = '<span class="dock-empty">程序坞是空的 · 在「系统设置 ▸ 桌面与程序坞」里添加图标</span>';
    dock.innerHTML = html;
    applySize(on.length);
  }

  // 系统卷：已卸载的组件不在程序坞显示（存档里的顺序保留，重新安装后会回到原位）
  function shown() {
    var sv = window.XZSysVol;
    return read().filter(function (id) { return !(sv && sv.isOff('desktop', id)); });
  }
  function render() { paint(shown(), ''); }

  // 拖拽换位（2026-12-18，v2 改 iOS 手感）：按住图标拖起来——残影跟手、原位占位变淡、
  // 其余图标 FLIP 滑动让位；松手落位写存档，轻点（未移动）仍打开应用。
  // 启动台入口固定最左不参与；最近区的图标是动态补位、也不拖。
  var dnd = null;
  function dockRects() {
    var m = {};
    [].slice.call(dock.querySelectorAll('.dock-item[data-dock]')).forEach(function (x) {
      var r = x.getBoundingClientRect();
      m[x.getAttribute('data-dock')] = { l: r.left, t: r.top };
    });
    return m;
  }
  function dockFlip(before) {
    var moved = [];
    [].slice.call(dock.querySelectorAll('.dock-item[data-dock]')).forEach(function (x) {
      var b = before[x.getAttribute('data-dock')];
      if (!b) return;
      var r = x.getBoundingClientRect();
      var dx = b.l - r.left, dy = b.t - r.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      x.style.transition = 'none';
      x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      moved.push(x);
    });
    if (!moved.length) return;
    void dock.offsetWidth;
    moved.forEach(function (x) {
      x.style.transition = 'transform .24s cubic-bezier(.2,.8,.25,1)';
      x.style.transform = '';
    });
  }
  function dockTargetAt(x, y) {
    var els = dock.querySelectorAll('.dock-item[data-dock]');
    for (var i = 0; i < els.length; i++) {
      var t = els[i];
      if (t.classList.contains('dock-lp') || t.classList.contains('dock-recent')) continue;
      var r = t.getBoundingClientRect();
      if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 10 && y <= r.bottom + 10) return t;
    }
    return null;
  }
  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var btn = e.target.closest ? e.target.closest('.dock-item[data-dock]') : null;
    if (!btn || btn.classList.contains('dock-lp') || btn.classList.contains('dock-recent')) return;
    dnd = { id: btn.getAttribute('data-dock'), sx: e.clientX, sy: e.clientY, moved: false, el: btn, ghost: null, ox: 0, oy: 0, left: 0, top: 0, order: read(), changed: false };
  }
  function dockLift() {
    var d = dnd, r = d.el.getBoundingClientRect();
    var ic = d.el.querySelector('.dock-icon');
    var ir = ic ? ic.getBoundingClientRect() : r;
    d.moved = true;
    d.ox = d.sx - ir.left; d.oy = d.sy - ir.top;
    d.left = ir.left; d.top = ir.top;
    var g = d.el.cloneNode(true);
    g.classList.remove('dock-src');
    g.classList.add('dock-ghost');
    g.removeAttribute('data-dock');
    g.removeAttribute('href');
    g.removeAttribute('onclick');
    g.style.setProperty('--dk', ir.width + 'px');
    g.style.width = r.width + 'px';
    g.style.height = r.height + 'px';
    g.style.left = ir.left + 'px';
    g.style.top = ir.top + 'px';
    document.body.appendChild(g);
    d.ghost = g;
    d.el.classList.add('dock-src');
    if (dock) dock.classList.add('dock-dragging');
  }
  function onMove(e) {
    var d = dnd;
    if (!d) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 6) return;
      dockLift();
    }
    if (d.ghost) {
      d.ghost.style.transform = 'translate(' + (e.clientX - d.ox - d.left) + 'px,' + (e.clientY - d.oy - d.top) + 'px) scale(1.12)';
    }
    var over = dockTargetAt(e.clientX, e.clientY);
    if (!over) return;
    var tid = over.getAttribute('data-dock');
    if (!tid || tid === d.id) return;
    var i = d.order.indexOf(d.id), j = d.order.indexOf(tid);
    if (i < 0 || j < 0 || i === j) return;
    var before = dockRects();
    d.order.splice(i, 1);
    d.order.splice(j, 0, d.id);
    d.changed = true;
    paint(d.order, d.id);
    dockFlip(before);
  }
  function onUp() {
    var d = dnd;
    if (!d) return;
    dnd = null;
    if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
    if (dock) dock.classList.remove('dock-dragging');
    if (!d.moved) return;
    suppressOpen = true;
    setTimeout(function () { suppressOpen = false; }, 80);
    if (d.changed) writeOrder(d.order);
    render();   // 去占位态；顺序与刚才一致，不会跳位
  }

  document.addEventListener('xz-settings', render);
  document.addEventListener('xz-sysvol', function (e) {
    if (e.detail && e.detail.plat && e.detail.plat !== 'desktop') return;
    render();
  });
  window.addEventListener('resize', function () { applySize(shown().length); });
  if (dock) {
    dock.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  window.XZDock = {
    items: ITEMS,
    default: DEFAULT,
    max: MAX,
    base: BASE,
    read: read,
    render: render,
    open: open,
    sizeFor: sizeFor,
    recordRecent: recordRecent,
    recent: recentList
  };

  render();
})();
