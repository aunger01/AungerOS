// Aunger OS · Launchpad 启动台（磨砂全屏应用宫格）
// 点 Dock 左端九宫格图标打开：顶部搜索过滤，点图标开应用；Esc 或点空白收起。
// 首次打开才建 DOM，不开不占任何资源；计算器脚本也等点开时才懒加载。
(function () {
  if (window.XZLaunchpad) return;
  var V = '20261225-53';

  // 只放站内应用（外链与扫码留在 Dock，不进启动台）
  var APPS = [
    { id: 'term', name: '终端', icon: 'os/icons/terminal.png?v=' + V },
    { id: 'doc', name: '访达', icon: 'os/icons/finder.png?v=' + V },
    { id: 'fx', name: 'Safari', icon: 'os/icons/safari.png?v=' + V },
    { id: 'team', name: '通讯录', icon: 'os/icons/contacts.png?v=' + V },
    { calc: true, name: '计算器', icon: 'os/icons/calculator.png?v=' + V },
    { music: true, name: 'Ausic', icon: 'os/icons/music-v2.png?v=20261223-3' },
    { notes: true, name: '便签', icon: 'os/icons/stickies.svg?v=' + V },
    { clock: true, name: '时钟', icon: 'os/icons/clock.svg?v=20261215-28' },
    { g2048: true, name: '2048', icon: 'os/icons/2048.svg?v=20261215-20' },
    { snake: true, name: '贪吃蛇', icon: 'os/icons/snake.svg?v=20261215-17' },
    { mines: true, name: '扫雷', icon: 'os/icons/minesweeper.svg?v=20261215-20' },
    { tetris: true, name: '俄罗斯方块', icon: 'os/icons/tetris.svg?v=20261216-1' },
    { gomoku: true, name: '五子棋', icon: 'os/icons/gomoku.svg?v=20261216-3' },
    { catchcat: true, name: '围住小猫', icon: 'os/icons/catchcat.svg?v=20261216-5' },
    { sudoku: true, name: '数独', icon: 'os/icons/sudoku.svg?v=20261216-7' },
    { sokoban: true, name: '推箱子', icon: 'os/icons/sokoban.svg?v=20261218-1' },
    { lianlian: true, name: '连连看', icon: 'os/icons/lianlian.svg?v=20261218-1' },
    { othello: true, name: '黑白棋', icon: 'os/icons/othello.svg?v=20261218-1' },
    { match3: true, name: '消消乐', icon: 'os/icons/match3.svg?v=20261218-1' },
    { chess: true, name: '国际象棋', icon: 'os/icons/chess.svg?v=20261218-1' },
    { xiangqi: true, name: '中国象棋', icon: 'os/icons/xiangqi.svg?v=20261218-1' },
    { zhsl: true, name: '召唤神龙', icon: 'os/icons/zhsl.png?v=20261222-6' },
    { heli: true, name: '直升飞机', icon: 'os/icons/heli.svg?v=20261222-1' },
    { plane: true, name: '飞机大战', icon: 'os/icons/plane.svg?v=20261222-1' },
    { tyt: true, name: '跳一跳', icon: 'os/icons/tyt.svg?v=20261222-1' },
    { dxg: true, name: '合成大西瓜', icon: 'os/icons/dxg.svg?v=20261222-1' },
    { donkey: true, name: '驴子跳', icon: 'os/icons/donkey.svg?v=20261222-1' },
    { solitaire: true, name: '纸牌', icon: 'os/icons/solitaire.svg?v=20261216-12' },
    { doodle: true, name: '涂鸦板', icon: 'os/icons/doodle.svg?v=20261215-21' },
    { pp: true, name: 'Photopea', icon: 'os/icons/photopea.svg?v=20261215-24' },
    { settings: true, name: '系统设置', icon: 'os/icons/settings.png?v=20261215-36' },
    // AI 外链：走 Safari 内嵌（XZApps.openUrl），与 Dock 同源，可无感对话
    { id: 'doubao', name: '豆包', icon: 'os/icons/doubao.png?v=' + V, safariUrl: 'https://www.doubao.com/' },
    { id: 'yuanbao', name: '元宝搜索', icon: 'os/icons/yuanbao.png?v=' + V, safariUrl: 'https://so.qq.com/' }
  ];

  var MAG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="m10.6 10.6 3.2 3.2"/></svg>';

  var el = null, grid = null, input = null, emptyEl = null;
  var isOpen = false, closeTimer = 0, lastFocus = null;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function build() {
    el = document.createElement('div');
    el.className = 'launchpad';
    el.id = 'launchpad';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '启动台');
    el.innerHTML =
      '<div class="lp-search">' + MAG +
        '<input class="lp-input" type="text" placeholder="搜索" aria-label="搜索应用" spellcheck="false" autocomplete="off" />' +
      '</div>' +
      '<div class="lp-grid" role="list"></div>' +
      '<p class="lp-empty" hidden>没有找到匹配的应用</p>';
    document.body.appendChild(el);
    grid = el.querySelector('.lp-grid');
    input = el.querySelector('.lp-input');
    emptyEl = el.querySelector('.lp-empty');
    grid.__list = [];

    input.addEventListener('input', function () { renderGrid(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var first = grid.querySelector('.lp-app');
        if (first) launch(first);
      } else if (e.key === 'ArrowDown') {
        var f = grid.querySelector('.lp-app');
        if (f) { e.preventDefault(); f.focus(); }
      }
    });
    grid.addEventListener('click', function (e) {
      if (lpSuppressClick) return;
      var b = e.target.closest('.lp-app');
      if (b) launch(b);
    });
    // 拖拽换位：pointer 事件绑在宫格容器与全局（宫格节点会随 renderGrid 重建，故 move/up 用 document）
    grid.addEventListener('pointerdown', lpDown);
    document.addEventListener('pointermove', lpMove);
    document.addEventListener('pointerup', lpUp);
    document.addEventListener('pointercancel', lpUp);
    // 宫格内方向键移动焦点
    grid.addEventListener('keydown', function (e) {
      var cur = e.target.closest && e.target.closest('.lp-app');
      if (!cur) return;
      var items = [].slice.call(grid.querySelectorAll('.lp-app'));
      var i = items.indexOf(cur);
      var cols = 0, top = cur.offsetTop;
      items.forEach(function (x) { if (x.offsetTop === top) cols += 1; });
      cols = Math.max(1, cols);
      var next = -1;
      if (e.key === 'ArrowRight') next = i + 1;
      else if (e.key === 'ArrowLeft') next = i - 1;
      else if (e.key === 'ArrowDown') next = i + cols;
      else if (e.key === 'ArrowUp') { if (i - cols < 0) { e.preventDefault(); input.focus(); return; } next = i - cols; }
      if (next >= 0 && next < items.length) { e.preventDefault(); items[next].focus(); }
      else if (e.key === 'ArrowDown' && next >= items.length) e.preventDefault();
    });
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target === grid || e.target === emptyEl) close();
    });
  }

  // 启动台顺序存档（2026-12-18）：xz.launchpad.order.v1 = key 数组；缺失/损坏/新增图标自动补齐到末尾。
  // 部分应用用 id、部分用布尔标志（calc/notes...），统一用 appKey 生成稳定标识。
  var ORDER_KEY = 'xz.launchpad.order.v1';
  var FLAGS = ['calc', 'music', 'notes', 'clock', 'g2048', 'snake', 'mines', 'tetris', 'gomoku', 'catchcat', 'sudoku', 'sokoban', 'lianlian', 'othello', 'match3', 'chess', 'xiangqi', 'zhsl', 'heli', 'plane', 'tyt', 'dxg', 'donkey', 'solitaire', 'doodle', 'pp', 'settings'];  function appKey(a) {
    if (a.id) return a.id;
    for (var i = 0; i < FLAGS.length; i++) if (a[FLAGS[i]] === true) return FLAGS[i];
    return a.name;
  }
  function readOrder() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null'); } catch (e) {}
    var valid = APPS.map(appKey), out = [];
    if (raw && Array.isArray(raw)) raw.forEach(function (k) { if (valid.indexOf(k) > -1 && out.indexOf(k) < 0) out.push(k); });
    valid.forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });   // 新增图标补齐到末尾
    return out;
  }
  function writeOrder(order) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) {} }
  function orderApps() {
    var byKey = {}; APPS.forEach(function (a) { byKey[appKey(a)] = a; });
    // 系统卷：已卸载的组件不出现在启动台（卸载只隐藏，不删数据；系统设置 ▸ 系统卷 可还原）
    var sv = window.XZSysVol;
    return readOrder().map(function (k) { return byKey[k]; }).filter(function (a) {
      return a && !(sv && sv.isOff('desktop', appKey(a)));
    });
  }

  var BY_KEY = {};
  APPS.forEach(function (a) { BY_KEY[appKey(a)] = a; });

  function paint(list, srcKey) {
    grid.__list = list;
    grid.innerHTML = list.map(function (a, i) {
      var k = appKey(a);
      var ic = '<span class="lp-ic"><img src="' + a.icon + '" alt="" draggable="false" /></span>';
      return '<button type="button" class="lp-app' + (k === srcKey ? ' lp-src' : '') + '" role="listitem" data-lp="' + i + '" data-k="' + esc(k) + '">' +
        ic + '<span class="lp-name">' + esc(a.name) + '</span></button>';
    }).join('');
    grid.hidden = !list.length;
    emptyEl.hidden = list.length > 0;
    lpSlots();
  }

  // 布局槽位表（不含 FLIP 过渡位移）：拖动中判断落点只认它，避免图标滑动动画期间矩形偏移导致落点错判
  function lpSlots() {
    var m = {};
    [].slice.call(grid.querySelectorAll('.lp-app')).forEach(function (x) {
      var r = x.getBoundingClientRect();
      m[x.getAttribute('data-k')] = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    });
    grid.__slots = m;
  }

  function renderGrid(q) {
    var kw = String(q || '').trim().toLowerCase();
    var ordered = orderApps();
    var list = kw
      ? ordered.filter(function (a) { return a.name.toLowerCase().indexOf(kw) > -1 || (a.id && a.id.indexOf(kw) > -1); })
      : ordered;
    paint(list, '');
  }

  // 启动台拖拽换位（2026-12-18，v2 改 iOS 手感）：按住图标移动超阈值即「提起来」——残影跟手、
  // 原位占位变淡，其余图标 FLIP 滑动让位；松手落位写存档，轻点（未移动）仍打开应用。
  // 搜索过滤时禁用拖拽（避免按过滤后索引写顺序出错）；落点按矩形包含判定（比 elementFromPoint 稳）。
  var lpDnd = null, lpSuppressClick = false;

  function rectMap() {
    var m = {};
    [].slice.call(grid.querySelectorAll('.lp-app')).forEach(function (x) {
      var r = x.getBoundingClientRect();
      m[x.getAttribute('data-k')] = { l: r.left, t: r.top };
    });
    return m;
  }
  // FLIP：先反向位移回旧位置（无过渡），提交布局后再过渡回 0 —— 纯 transform 滑动，不触发布局
  function flipFrom(before) {
    var moved = [];
    [].slice.call(grid.querySelectorAll('.lp-app')).forEach(function (x) {
      var b = before[x.getAttribute('data-k')];
      if (!b) return;
      var r = x.getBoundingClientRect();
      var dx = b.l - r.left, dy = b.t - r.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      x.style.transition = 'none';
      x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      moved.push(x);
    });
    if (!moved.length) return;
    void grid.offsetWidth;   // 提交起点布局
    moved.forEach(function (x) {
      x.style.transition = 'transform .24s cubic-bezier(.2,.8,.25,1)';
      x.style.transform = '';
    });
  }
  // 落点命中：指针落在某个图标外扩半格内；外扩小于格间距，相邻不重叠，避免边界来回抖
  function lpTarget(x, y) {
    var slots = grid.__slots || {};
    var keys = Object.keys(slots);
    for (var i = 0; i < keys.length; i++) {
      var s = slots[keys[i]];
      if (x >= s.l - 8 && x <= s.r + 8 && y >= s.t - 15 && y <= s.b + 15) return keys[i];
    }
    return null;
  }
  function lpDown(e) {
    if (input && input.value.trim()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var b = e.target.closest ? e.target.closest('.lp-app[data-lp]') : null;
    if (!b) return;
    var a = grid.__list[+b.getAttribute('data-lp')];
    if (!a) return;
    lpSlots();   // 以当前静止布局为准刷新槽位（首帧隐藏时渲染的旧表已失效）
    lpDnd = { key: appKey(a), sx: e.clientX, sy: e.clientY, moved: false, el: b, ghost: null, ox: 0, oy: 0, left: 0, top: 0,
      order: readOrder().filter(function (k) { return !(window.XZSysVol && window.XZSysVol.isOff('desktop', k)); }) };
  }
  function lpLift() {
    var d = lpDnd, r = d.el.getBoundingClientRect();
    d.moved = true;
    d.ox = d.sx - r.left; d.oy = d.sy - r.top;
    d.left = r.left; d.top = r.top;
    var g = d.el.cloneNode(true);
    g.classList.remove('lp-src');
    g.classList.add('lp-ghost');
    g.removeAttribute('data-lp');
    g.style.width = r.width + 'px';
    g.style.height = r.height + 'px';
    g.style.left = r.left + 'px';
    g.style.top = r.top + 'px';
    document.body.appendChild(g);
    d.ghost = g;
    d.el.classList.add('lp-src');
    if (el) el.classList.add('lp-dragging');
  }
  function lpMove(e) {
    var d = lpDnd;
    if (!d) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 6) return;
      lpLift();
    }
    if (e.cancelable) e.preventDefault();
    if (d.ghost) {
      d.ghost.style.transform = 'translate(' + (e.clientX - d.ox - d.left) + 'px,' + (e.clientY - d.oy - d.top) + 'px) scale(1.08)';
    }
    var tkey = lpTarget(e.clientX, e.clientY);
    if (!tkey || tkey === d.key) return;
    var i = d.order.indexOf(d.key), j = d.order.indexOf(tkey);
    if (i < 0 || j < 0 || i === j) return;
    var before = rectMap();
    d.order.splice(i, 1);
    d.order.splice(j, 0, d.key);
    paint(d.order.map(function (k) { return BY_KEY[k]; }).filter(Boolean), d.key);
    flipFrom(before);
  }
  function lpUp() {
    var d = lpDnd;
    if (!d) return;
    lpDnd = null;
    if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
    if (el) el.classList.remove('lp-dragging');
    if (!d.moved) return;
    lpSuppressClick = true;
    setTimeout(function () { lpSuppressClick = false; }, 80);
    writeOrder(d.order);
    renderGrid(input ? input.value : '');   // 去占位态；顺序与刚才一致，不会跳位
  }

  function lazyScript(file, flag, api, arg) {
    if (window[flag]) { window[api].open(arg); return; }
    var s = document.createElement('script');
    s.src = file + '?v=' + V;
    s.onload = function () { if (window[flag]) window[api].open(arg); };
    document.head.appendChild(s);
  }

  function openCalc() { lazyScript('os/calc.js', 'XZCalc', 'XZCalc'); }
  function openMusic() { lazyScript('os/music.js', 'XZMusic', 'XZMusic'); }
  function openNotes() { lazyScript('os/notes.js', 'XZNotes', 'XZNotes'); }
  function openClock() { lazyScript('os/clock.js', 'XZClock', 'XZClock'); }
  function open2048() { lazyScript('os/2048.js', 'XZGame2048', 'XZGame2048'); }
  function openSnake() { lazyScript('os/snake.js', 'XZGameSnake', 'XZGameSnake'); }
  function openMines() { lazyScript('os/minesweeper.js', 'XZGameMine', 'XZGameMine'); }
  function openTetris() { lazyScript('os/tetris.js', 'XZGameTetris', 'XZGameTetris'); }
  function openGomoku() { lazyScript('os/gomoku.js', 'XZGameGomoku', 'XZGameGomoku'); }
  function openCatchCat() { lazyScript('os/catchcat.js', 'XZGameCatchCat', 'XZGameCatchCat'); }
  function openSudoku() { lazyScript('os/sudoku.js', 'XZGameSudoku', 'XZGameSudoku'); }
  function openSokoban() { lazyScript('os/sokoban.js', 'XZGameSokoban', 'XZGameSokoban'); }
  function openLianlian() { lazyScript('os/lianlian.js', 'XZGameLianlian', 'XZGameLianlian'); }
  function openOthello() { lazyScript('os/othello.js', 'XZGameOthello', 'XZGameOthello'); }
  function openMatch3() { lazyScript('os/match3.js', 'XZGameMatch3', 'XZGameMatch3'); }
  function openChess() { lazyScript('os/chess.js', 'XZGameChess', 'XZGameChess'); }
  function openXiangqi() { lazyScript('os/xiangqi.js', 'XZGameXiangqi', 'XZGameXiangqi'); }
  function openZhsl() { lazyScript('os/zhsl.js', 'XZGameZhsl', 'XZGameZhsl'); }
  function openHeli() { lazyScript('os/heli.js', 'XZGameHeli', 'XZGameHeli'); }
  function openPlane() { lazyScript('os/plane.js', 'XZGamePlane', 'XZGamePlane'); }
  function openTyt() { lazyScript('os/tyt.js', 'XZGameTyt', 'XZGameTyt'); }
  function openDxg() { lazyScript('os/dxg.js', 'XZGameDxg', 'XZGameDxg'); }
  function openDonkey() { lazyScript('os/donkey.js', 'XZGameDonkey', 'XZGameDonkey'); }
  function openSolitaire() { lazyScript('os/solitaire.js', 'XZGameSolitaire', 'XZGameSolitaire'); }
  function openDoodle() { lazyScript('os/doodle.js', 'XZDoodle', 'XZDoodle'); }
  function openPP() { lazyScript('os/photopea.js', 'XZPhotopea', 'XZPhotopea'); }
  function openSettings(tab) { lazyScript('os/settings.js', 'XZSettings', 'XZSettings', tab); }

  // 供 Dock / 菜单栏按 id 打开：小工具走懒加载，其余交给 XZApps（终端/访达/Safari/通讯录/扫码）
  function openApp(id, arg) {
    if (id === 'calc') { openCalc(); return; }
    if (id === 'music') { openMusic(); return; }
    if (id === 'notes') { openNotes(); return; }
    if (id === 'clock') { openClock(); return; }
    if (id === 'g2048') { open2048(); return; }
    if (id === 'snake') { openSnake(); return; }
    if (id === 'mines') { openMines(); return; }
    if (id === 'tetris') { openTetris(); return; }
    if (id === 'gomoku') { openGomoku(); return; }
    if (id === 'catchcat') { openCatchCat(); return; }
    if (id === 'sudoku') { openSudoku(); return; }
    if (id === 'sokoban') { openSokoban(); return; }
    if (id === 'lianlian') { openLianlian(); return; }
    if (id === 'othello') { openOthello(); return; }
    if (id === 'match3') { openMatch3(); return; }
    if (id === 'chess') { openChess(); return; }
    if (id === 'xiangqi') { openXiangqi(); return; }
    if (id === 'zhsl') { openZhsl(); return; }
    if (id === 'heli') { openHeli(); return; }
    if (id === 'plane') { openPlane(); return; }
    if (id === 'tyt') { openTyt(); return; }
    if (id === 'dxg') { openDxg(); return; }
    if (id === 'donkey') { openDonkey(); return; }
    if (id === 'solitaire') { openSolitaire(); return; }
    if (id === 'doodle') { openDoodle(); return; }
    if (id === 'pp') { openPP(); return; }
    if (id === 'settings') { openSettings(arg); return; }
    var ai = APPS.filter(function (x) { return x.id === id; })[0];
    if (ai && ai.safariUrl && window.XZApps && window.XZApps.openUrl) { window.XZApps.openUrl(ai.safariUrl, ai.name); return; }
    if (window.XZApps) window.XZApps.open(id);
  }

  function launch(btn) {
    var a = grid.__list[+btn.getAttribute('data-lp')];
    if (!a) return;
    close(true);
    // 记一笔「最近打开」（Dock 右侧最近区用）；豆包/元宝走 safariUrl、其余按统一 key
    var rk = a.id || appKey(a);
    if (window.XZDock && typeof window.XZDock.recordRecent === 'function') window.XZDock.recordRecent(rk);
    if (a.href) { window.open(a.href, '_blank', 'noopener'); return; }
    if (a.calc) { openCalc(); return; }
    if (a.music) { openMusic(); return; }
    if (a.notes) { openNotes(); return; }
    if (a.clock) { openClock(); return; }
    if (a.g2048) { open2048(); return; }
    if (a.snake) { openSnake(); return; }
    if (a.mines) { openMines(); return; }
    if (a.tetris) { openTetris(); return; }
    if (a.gomoku) { openGomoku(); return; }
    if (a.catchcat) { openCatchCat(); return; }
    if (a.sudoku) { openSudoku(); return; }
    if (a.sokoban) { openSokoban(); return; }
    if (a.lianlian) { openLianlian(); return; }
    if (a.othello) { openOthello(); return; }
    if (a.match3) { openMatch3(); return; }
    if (a.chess) { openChess(); return; }
    if (a.xiangqi) { openXiangqi(); return; }
    if (a.zhsl) { openZhsl(); return; }
    if (a.heli) { openHeli(); return; }
    if (a.plane) { openPlane(); return; }
    if (a.tyt) { openTyt(); return; }
    if (a.dxg) { openDxg(); return; }
    if (a.donkey) { openDonkey(); return; }
    if (a.solitaire) { openSolitaire(); return; }
    if (a.doodle) { openDoodle(); return; }
    if (a.pp) { openPP(); return; }
    if (a.settings) { openSettings(); return; }
    if (a.safariUrl && window.XZApps && window.XZApps.openUrl) { window.XZApps.openUrl(a.safariUrl, a.name); return; }
    if (window.XZApps) window.XZApps.open(a.id);
  }

  function open() {
    if (!el) build();
    if (isOpen) return;
    isOpen = true;
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    renderGrid('');
    input.value = '';
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('open');
    setTimeout(function () { if (isOpen && input) input.focus(); }, 40);
  }

  function close(instant) {
    if (!el || !isOpen) return;
    isOpen = false;
    el.classList.remove('open');
    closeTimer = setTimeout(function () { if (!isOpen) el.hidden = true; }, instant ? 170 : 230);
    if (!instant && lastFocus && typeof lastFocus.focus === 'function' && lastFocus.isConnected) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function toggle() { if (isOpen) close(); else open(); }

  document.addEventListener('keydown', function (e) {
    if (isOpen && e.key === 'Escape') { e.preventDefault(); close(); }
  });
  // 系统卷状态变化（卸载 / 重新安装 / 一键还原）：启动台开着就即时重绘
  document.addEventListener('xz-sysvol', function (e) {
    if (e.detail && e.detail.plat && e.detail.plat !== 'desktop') return;
    if (el && isOpen) renderGrid(input ? input.value : '');
  });

  window.XZLaunchpad = { open: open, close: close, toggle: toggle, openApp: openApp };
})();
