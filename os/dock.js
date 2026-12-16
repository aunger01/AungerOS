// Aunger OS · 程序坞（Dock）：按系统设置动态渲染图标 + 随数量自动缩放
// 设置存 localStorage['xz.settings.v1'].dock（显示的图标 id 数组）；没存过则用默认 10 个（与老版静态 Dock 一致）。
// 由 desktop.html 同步引入（锁屏遮罩之下，无闪烁）；系统设置保存后派发 xz-settings 事件，这里重绘。
(function () {
  if (window.XZDock) return;

  var KEY = 'xz.settings.v1';
  var V = '20261216-13';
  var MAX = 16;    // 程序坞最多放几个图标（含固定的启动台）
  var BASE = 10;   // 到 10 个都按 64px 显示
  var SIZE = 64, STEP = 4, MIN = 40;   // 超过 10 个后每多 1 个缩 4px，最小 40px

  // 顺序即程序坞中的固定顺序：站内（系统应用 → 小工具）│ 分隔线 │ 外链与扫码
  var ITEMS = [
    { id: 'launchpad', name: '启动台', tip: '启动台', group: 'sys', icon: 'os/icons/launchpad.svg?v=' + V, kind: 'launchpad' },
    // 图标一律带 ?v=：无查询串的图标会被 CF 边缘缓存成旧图（2048 / Photopea 曾出现），带版本号直取最新
    { id: 'term', name: '终端', tip: '终端', group: 'sys', icon: 'os/icons/terminal.png?v=' + V, kind: 'app' },
    { id: 'doc', name: '访达', tip: '文档 · 访达', group: 'sys', icon: 'os/icons/finder.png?v=' + V, kind: 'app' },
    { id: 'fx', name: 'Safari', tip: 'Safari · 浏览器', group: 'sys', icon: 'os/icons/safari.png?v=' + V, kind: 'app' },
    { id: 'team', name: '通讯录', tip: '团队 · 通讯录', group: 'sys', icon: 'os/icons/contacts.png?v=' + V, kind: 'app' },
    { id: 'settings', name: '系统设置', tip: '系统设置', group: 'sys', icon: 'os/icons/settings.png?v=' + V, kind: 'app' },
    { id: 'calc', name: '计算器', tip: '计算器', group: 'mini', icon: 'os/icons/calculator.png?v=' + V, kind: 'app' },
    { id: 'notes', name: '便签', tip: '便签', group: 'mini', icon: 'os/icons/stickies.svg?v=' + V, kind: 'app' },
    // 时钟图标带 ?v=：CF 边缘曾把无查询串的 /os/icons/clock.svg 缓存成首页 HTML（软 404），加版本号绕过
    { id: 'clock', name: '时钟', tip: '时钟', group: 'mini', icon: 'os/icons/clock.svg?v=20261215-28', kind: 'app' },
    { id: 'g2048', name: '2048', tip: '2048', group: 'mini', icon: 'os/icons/2048.svg?v=20261215-20', kind: 'app' },
    { id: 'snake', name: '贪吃蛇', tip: '贪吃蛇', group: 'mini', icon: 'os/icons/snake.svg?v=20261215-17', kind: 'app' },
    { id: 'mines', name: '扫雷', tip: '扫雷', group: 'mini', icon: 'os/icons/minesweeper.svg?v=20261215-20', kind: 'app' },
    { id: 'tetris', name: '俄罗斯方块', tip: '俄罗斯方块', group: 'mini', icon: 'os/icons/tetris.svg?v=20261216-1', kind: 'app' },
    { id: 'gomoku', name: '五子棋', tip: '五子棋', group: 'mini', icon: 'os/icons/gomoku.svg?v=20261216-3', kind: 'app' },
    { id: 'catchcat', name: '围住小猫', tip: '围住小猫', group: 'mini', icon: 'os/icons/catchcat.svg?v=20261216-5', kind: 'app' },
    { id: 'sudoku', name: '数独', tip: '数独', group: 'mini', icon: 'os/icons/sudoku.svg?v=20261216-7', kind: 'app' },
    { id: 'solitaire', name: '纸牌', tip: '纸牌', group: 'mini', icon: 'os/icons/solitaire.svg?v=20261216-12', kind: 'app' },
    { id: 'doodle', name: '涂鸦板', tip: '涂鸦板', group: 'mini', icon: 'os/icons/doodle.svg?v=20261215-21', kind: 'app' },
    { id: 'pp', name: 'Photopea', tip: 'Photopea', group: 'mini', icon: 'os/icons/photopea.svg?v=20261215-24', kind: 'app' },
    // kind:'safari' —— 不在系统新标签打开，而是交给内嵌 Safari（XZApps.openUrl）在窗口里开标签，可无感对话
    { id: 'doubao', name: '豆包', tip: '豆包', group: 'link', icon: 'os/icons/doubao.png?v=' + V, kind: 'safari', url: 'https://www.doubao.com/' },
    { id: 'yuanbao', name: '元宝搜索', tip: '元宝搜索', group: 'link', icon: 'os/icons/yuanbao.png?v=' + V, kind: 'safari', url: 'https://so.qq.com/' },
    { id: 'monkeycode', name: 'MonkeyCode', tip: 'MonkeyCode', group: 'link', icon: 'os/icons/monkeycode.png?v=' + V, kind: 'safari', url: 'https://monkeycode-ai.com/console/tasks' },
    { id: 'qrsph', name: '视频号', tip: '视频号 · 扫码', group: 'link', icon: 'os/icons/shipinhao.png?v=' + V, kind: 'app' },
    { id: 'qrwx', name: '公众号', tip: '公众号 · 扫码关注', group: 'link', icon: 'os/icons/wechat.png?v=' + V, kind: 'app' }
  ];

  var DEFAULT = ['launchpad', 'term', 'doc', 'fx', 'team', 'doubao', 'yuanbao', 'monkeycode', 'qrsph', 'qrwx'];

  var byId = {};
  ITEMS.forEach(function (it) { byId[it.id] = it; });

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // 当前生效的图标列表：存储缺失/损坏时回退默认；按 ITEMS 顺序稳定排序
  // 启动台是唯一的启动台入口，固定在最左，不允许关闭（历史数据里少了也补回来）
  function read() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    var list = Array.isArray(s.dock) ? s.dock : DEFAULT;
    var out = [];
    ITEMS.forEach(function (it) { if (list.indexOf(it.id) > -1) out.push(it.id); });
    if (out.indexOf('launchpad') < 0) out.unshift('launchpad');
    return out;
  }

  function open(id) {
    var it = byId[id];
    if (!it) return;
    if (it.kind === 'href') { window.open(it.href, '_blank', 'noopener'); return; }
    // 豆包 / 元宝搜索：在 Safari 内嵌窗口里开标签（可无感对话），而不是系统新标签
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

  function itemHtml(it) {
    var inner = '<span class="tip">' + esc(it.tip) + '</span>' +
      '<span class="dock-icon img"><img src="' + it.icon + '" alt="' + esc(it.name) + '" draggable="false" /></span>';
    if (it.kind === 'launchpad') {
      return '<button class="dock-item dock-lp" type="button" data-launchpad data-dock="' + it.id + '" onclick="window.XZLaunchpad && XZLaunchpad.toggle()">' + inner + '</button>';
    }
    if (it.kind === 'href') {
      return '<a class="dock-item" data-dock="' + it.id + '" href="' + it.href + '" target="_blank" rel="noopener">' + inner + '<span class="dot"></span></a>';
    }
    return '<button class="dock-item" type="button" data-app="' + it.id + '" data-dock="' + it.id + '" onclick="window.XZDock && XZDock.open(\'' + it.id + '\')">' + inner + '<span class="dot"></span></button>';
  }

  function render() {
    if (!dock) return;
    var on = read();
    var head = [], tail = [];
    on.forEach(function (id) {
      var it = byId[id];
      if (!it) return;
      if (it.group === 'link') tail.push(itemHtml(it));
      else head.push(itemHtml(it));
    });
    var html = head.join('');
    if (head.length && tail.length) html += '<span class="dock-sep"></span>';
    html += tail.join('');
    if (!html) html = '<span class="dock-empty">程序坞是空的 · 在「系统设置 ▸ 桌面与程序坞」里添加图标</span>';
    dock.innerHTML = html;
    applySize(on.length);
  }

  document.addEventListener('xz-settings', render);
  window.addEventListener('resize', function () { applySize(read().length); });

  window.XZDock = {
    items: ITEMS,
    default: DEFAULT,
    max: MAX,
    base: BASE,
    read: read,
    render: render,
    open: open,
    sizeFor: sizeFor
  };

  render();
})();
