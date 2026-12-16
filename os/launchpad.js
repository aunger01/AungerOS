// Aunger OS · Launchpad 启动台（磨砂全屏应用宫格）
// 点 Dock 左端九宫格图标打开：顶部搜索过滤，点图标开应用；Esc 或点空白收起。
// 首次打开才建 DOM，不开不占任何资源；计算器脚本也等点开时才懒加载。
(function () {
  if (window.XZLaunchpad) return;
  var V = '20261216-13';

  // 只放站内应用（外链与扫码留在 Dock，不进启动台）
  var APPS = [
    { id: 'term', name: '终端', icon: 'os/icons/terminal.png?v=' + V },
    { id: 'doc', name: '访达', icon: 'os/icons/finder.png?v=' + V },
    { id: 'fx', name: 'Safari', icon: 'os/icons/safari.png?v=' + V },
    { id: 'team', name: '通讯录', icon: 'os/icons/contacts.png?v=' + V },
    { calc: true, name: '计算器', icon: 'os/icons/calculator.png?v=' + V },
    { notes: true, name: '便签', icon: 'os/icons/stickies.svg?v=' + V },
    { clock: true, name: '时钟', icon: 'os/icons/clock.svg?v=20261215-28' },
    { g2048: true, name: '2048', icon: 'os/icons/2048.svg?v=20261215-20' },
    { snake: true, name: '贪吃蛇', icon: 'os/icons/snake.svg?v=20261215-17' },
    { mines: true, name: '扫雷', icon: 'os/icons/minesweeper.svg?v=20261215-20' },
    { tetris: true, name: '俄罗斯方块', icon: 'os/icons/tetris.svg?v=20261216-1' },
    { gomoku: true, name: '五子棋', icon: 'os/icons/gomoku.svg?v=20261216-3' },
    { catchcat: true, name: '围住小猫', icon: 'os/icons/catchcat.svg?v=20261216-5' },
    { sudoku: true, name: '数独', icon: 'os/icons/sudoku.svg?v=20261216-7' },
    { solitaire: true, name: '纸牌', icon: 'os/icons/solitaire.svg?v=20261216-12' },
    { doodle: true, name: '涂鸦板', icon: 'os/icons/doodle.svg?v=20261215-21' },
    { pp: true, name: 'Photopea', icon: 'os/icons/photopea.svg?v=20261215-24' },
    { settings: true, name: '系统设置', icon: 'os/icons/settings.png?v=20261215-36' },
    // AI 外链：走 Safari 内嵌（XZApps.openUrl），与 Dock 同源，可无感对话
    { id: 'doubao', name: '豆包', icon: 'os/icons/doubao.png?v=' + V, safariUrl: 'https://www.doubao.com/' },
    { id: 'yuanbao', name: '元宝搜索', icon: 'os/icons/yuanbao.png?v=' + V, safariUrl: 'https://so.qq.com/' },
    { id: 'monkeycode', name: 'MonkeyCode', icon: 'os/icons/monkeycode.png?v=' + V, safariUrl: 'https://monkeycode-ai.com/console/tasks' }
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
      var b = e.target.closest('.lp-app');
      if (b) launch(b);
    });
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

  function renderGrid(q) {
    var kw = String(q || '').trim().toLowerCase();
    var list = kw
      ? APPS.filter(function (a) { return a.name.toLowerCase().indexOf(kw) > -1 || (a.id && a.id.indexOf(kw) > -1); })
      : APPS;
    grid.__list = list;
    grid.innerHTML = list.map(function (a, i) {
      var ic = '<span class="lp-ic"><img src="' + a.icon + '" alt="" draggable="false" /></span>';
      return '<button type="button" class="lp-app" role="listitem" data-lp="' + i + '">' +
        ic + '<span class="lp-name">' + esc(a.name) + '</span></button>';
    }).join('');
    grid.hidden = !list.length;
    emptyEl.hidden = list.length > 0;
  }

  function lazyScript(file, flag, api, arg) {
    if (window[flag]) { window[api].open(arg); return; }
    var s = document.createElement('script');
    s.src = file + '?v=' + V;
    s.onload = function () { if (window[flag]) window[api].open(arg); };
    document.head.appendChild(s);
  }

  function openCalc() { lazyScript('os/calc.js', 'XZCalc', 'XZCalc'); }
  function openNotes() { lazyScript('os/notes.js', 'XZNotes', 'XZNotes'); }
  function openClock() { lazyScript('os/clock.js', 'XZClock', 'XZClock'); }
  function open2048() { lazyScript('os/2048.js', 'XZGame2048', 'XZGame2048'); }
  function openSnake() { lazyScript('os/snake.js', 'XZGameSnake', 'XZGameSnake'); }
  function openMines() { lazyScript('os/minesweeper.js', 'XZGameMine', 'XZGameMine'); }
  function openTetris() { lazyScript('os/tetris.js', 'XZGameTetris', 'XZGameTetris'); }
  function openGomoku() { lazyScript('os/gomoku.js', 'XZGameGomoku', 'XZGameGomoku'); }
  function openCatchCat() { lazyScript('os/catchcat.js', 'XZGameCatchCat', 'XZGameCatchCat'); }
  function openSudoku() { lazyScript('os/sudoku.js', 'XZGameSudoku', 'XZGameSudoku'); }
  function openSolitaire() { lazyScript('os/solitaire.js', 'XZGameSolitaire', 'XZGameSolitaire'); }
  function openDoodle() { lazyScript('os/doodle.js', 'XZDoodle', 'XZDoodle'); }
  function openPP() { lazyScript('os/photopea.js', 'XZPhotopea', 'XZPhotopea'); }
  function openSettings(tab) { lazyScript('os/settings.js', 'XZSettings', 'XZSettings', tab); }

  // 供 Dock / 菜单栏按 id 打开：小工具走懒加载，其余交给 XZApps（终端/访达/Safari/通讯录/扫码）
  function openApp(id, arg) {
    if (id === 'calc') { openCalc(); return; }
    if (id === 'notes') { openNotes(); return; }
    if (id === 'clock') { openClock(); return; }
    if (id === 'g2048') { open2048(); return; }
    if (id === 'snake') { openSnake(); return; }
    if (id === 'mines') { openMines(); return; }
    if (id === 'tetris') { openTetris(); return; }
    if (id === 'gomoku') { openGomoku(); return; }
    if (id === 'catchcat') { openCatchCat(); return; }
    if (id === 'sudoku') { openSudoku(); return; }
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
    if (a.href) { window.open(a.href, '_blank', 'noopener'); return; }
    if (a.calc) { openCalc(); return; }
    if (a.notes) { openNotes(); return; }
    if (a.clock) { openClock(); return; }
    if (a.g2048) { open2048(); return; }
    if (a.snake) { openSnake(); return; }
    if (a.mines) { openMines(); return; }
    if (a.tetris) { openTetris(); return; }
    if (a.gomoku) { openGomoku(); return; }
    if (a.catchcat) { openCatchCat(); return; }
    if (a.sudoku) { openSudoku(); return; }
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

  window.XZLaunchpad = { open: open, close: close, toggle: toggle, openApp: openApp };
})();
