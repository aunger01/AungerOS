// Aunger OS · 小游戏：俄罗斯方块（Tetris）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 10×20 棋盘、7-bag 随机、7 种方块旋转、幽灵落点、软降/硬降/暂停、消行计分与等级提速。
// 键盘（←→ 移动 / ↑ 旋转 / ↓ 软降 / 空格 硬降 / P 暂停）+ 触屏滑动 + 屏幕按钮。
// 棋盘/当前/下一个/分数存 localStorage['xz.tetris.v1']，关窗重开续玩，最高分跨局保留。
(function () {
  if (window.XZGameTetris) return;

  var KEY = 'xz.tetris.v1';
  var COLS = 10, ROWS = 20;

  // 7 种俄罗斯方块，用方阵表示；旋转靠矩阵转置翻转（O 不旋转）
  var SHAPES = [
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
    [[1, 1], [1, 1]],                                           // O
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]],                         // T
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]],                         // S
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]],                         // Z
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]],                         // J
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]]                          // L
  ];
  var NAMES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

  function rotateCW(m) {
    var n = m.length, out = [];
    for (var r = 0; r < n; r++) {
      out.push([]);
      for (var c = 0; c < n; c++) out[r].push(m[n - 1 - c][r]);
    }
    return out;
  }

  function html() {
    var cells = '';
    for (var i = 0; i < COLS * ROWS; i++) cells += '<div class="t-cell"></div>';
    var nextCells = '';
    for (var j = 0; j < 16; j++) nextCells += '<div class="t-ncell"></div>';
    return '<div class="g-app t-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand t-brand">俄罗斯方块</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">得分</span><b class="t-score">0</b></div>' +
          '<div class="g-score"><span class="g-lab">最高</span><b class="t-best">0</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar">' +
        '<button type="button" class="g-btn g-new t-new">新游戏</button>' +
        '<button type="button" class="g-btn t-pause">暂停</button>' +
        '<span class="g-hint">方向键 / 空格 / P</span>' +
      '</div>' +
      '<div class="t-main">' +
        '<div class="g-board t-board">' +
          '<div class="t-grid">' + cells + '</div>' +
          '<div class="t-over g-over" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title">游戏结束</h3><p class="g-over-sub"></p>' +
            '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
          '</div></div>' +
          '<div class="t-paused" hidden><div class="t-paused-card">已暂停<small>按 P 或点继续</small></div></div>' +
        '</div>' +
        '<div class="t-side">' +
          '<div class="t-box"><span class="t-lab">下一个</span><div class="t-next">' + nextCells + '</div></div>' +
          '<div class="t-box t-stat"><span class="t-lab">消行</span><b class="t-lines">0</b></div>' +
          '<div class="t-box t-stat"><span class="t-lab">等级</span><b class="t-level">1</b></div>' +
          '<div class="t-keys">←→ 移动<br>↑ 旋转&nbsp;&nbsp;↓ 软降<br>空格 速降<br>P 暂停</div>' +
          '<div class="t-touch">' +
            '<button type="button" data-t="left" aria-label="左移">◀</button>' +
            '<button type="button" data-t="rot" aria-label="旋转">⟳</button>' +
            '<button type="button" data-t="right" aria-label="右移">▶</button>' +
            '<button type="button" data-t="down" aria-label="软降">▼</button>' +
            '<button type="button" data-t="drop" aria-label="速降">⤓</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.t-app');

    // 跟随窗口尺寸整体等比缩放
    (function () {
      var body = el.querySelector('.win-body');
      var BASE_W = 384, BASE_H = 592, ro = null;
      function fit() {
        if (!el.isConnected) { if (ro) ro.disconnect(); return; }
        var w = body.clientWidth, h = body.clientHeight;
        if (!w || !h) return;
        var s = Math.min(w / BASE_W, h / BASE_H);
        app.style.zoom = Math.round(s * 1000) / 1000;
      }
      if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(body); }
      else window.addEventListener('resize', fit);
      fit();
    })();

    var gridEl = el.querySelector('.t-grid');
    var cellEls = [].slice.call(gridEl.children);
    var nextEls = [].slice.call(el.querySelectorAll('.t-ncell'));
    var scoreEl = el.querySelector('.t-score');
    var bestEl = el.querySelector('.t-best');
    var linesEl = el.querySelector('.t-lines');
    var levelEl = el.querySelector('.t-level');
    var overEl = el.querySelector('.t-over');
    var overSub = el.querySelector('.t-over .g-over-sub');
    var pausedEl = el.querySelector('.t-paused');
    var pauseBtn = el.querySelector('.t-pause');

    var board = [], cur = null, nextType = 0, bag = [];
    var score = 0, best = 0, lines = 0, level = 1, over = false, paused = false;
    var gravityTimer = 0, lockTimer = 0, guardTimer = 0;

    function emptyBoard() {
      var out = [];
      for (var r = 0; r < ROWS; r++) {
        var row = [];
        for (var c = 0; c < COLS; c++) row.push(null);
        out.push(row);
      }
      return out;
    }
    function refill() {
      var b = [0, 1, 2, 3, 4, 5, 6];
      for (var i = b.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t;
      }
      bag = b;
    }
    function take() {
      if (!bag.length) refill();
      return bag.shift();
    }
    function matrixFor(type, rot) {
      var m = SHAPES[type].map(function (row) { return row.slice(); });
      if (type === 1) return m; // O 不旋转
      for (var i = 0; i < (rot % 4); i++) m = rotateCW(m);
      return m;
    }
    function spawn(type) {
      var m = matrixFor(type, 0);
      var c = { t: type, r: 0, x: Math.floor((COLS - m[0].length) / 2), y: -1, m: m };
      if (collides(m, c.x, c.y)) { gameOver(); return; }
      cur = c;
    }
    function collides(m, px, py) {
      for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        var x = px + c, y = py + r;
        if (x < 0 || x >= COLS || y >= ROWS) return true;
        if (y >= 0 && board[y][x] !== null) return true;
      }
      return false;
    }
    function ghostY() {
      if (!cur) return 0;
      var gy = cur.y;
      while (!collides(cur.m, cur.x, gy + 1)) gy++;
      return gy;
    }

    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          board: board,
          cur: cur ? { t: cur.t, r: cur.r, x: cur.x, y: cur.y } : null,
          next: nextType, bag: bag,
          score: score, best: best, lines: lines, level: level, over: over
        }));
      } catch (e) {}
    }
    function validBoard(b) {
      if (!Array.isArray(b) || b.length !== ROWS) return false;
      for (var r = 0; r < ROWS; r++) {
        if (!Array.isArray(b[r]) || b[r].length !== COLS) return false;
        for (var c = 0; c < COLS; c++) {
          var v = b[r][c];
          if (v !== null && !(typeof v === 'number' && v >= 0 && v <= 6)) return false;
        }
      }
      return true;
    }

    function paintStats() {
      scoreEl.textContent = score;
      bestEl.textContent = best;
      linesEl.textContent = lines;
      levelEl.textContent = level;
    }
    function paintNext() {
      nextEls.forEach(function (e) { e.className = 't-ncell'; });
      var m = matrixFor(nextType, 0), off = Math.floor((4 - m.length) / 2);
      for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) {
        if (m[r][c]) {
          var idx = (r + off) * 4 + (c + off);
          if (nextEls[idx]) nextEls[idx].className = 't-ncell t-c' + nextType;
        }
      }
    }
    function paint() {
      var flags = [];
      for (var r = 0; r < ROWS; r++) {
        flags.push([]);
        for (var c = 0; c < COLS; c++) flags[r].push(board[r][c]);
      }
      var gy = ghostY();
      if (cur) {
        for (var cr = 0; cr < cur.m.length; cr++) for (var cc = 0; cc < cur.m[cr].length; cc++) {
          if (!cur.m[cr][cc]) continue;
          var y = cur.y + cr, x = cur.x + cc;
          if (y >= 0 && y < ROWS && x >= 0 && x < COLS) flags[y][x] = 'cur' + cur.t;
        }
        for (var gr = 0; gr < cur.m.length; gr++) for (var gc = 0; gc < cur.m[gr].length; gc++) {
          if (!cur.m[gr][gc]) continue;
          var yy = gy + gr, xx = cur.x + gc;
          if (yy >= 0 && yy < ROWS && xx >= 0 && xx < COLS && flags[yy][xx] === null) flags[yy][xx] = 'ghost' + cur.t;
        }
      }
      for (var r2 = 0; r2 < ROWS; r2++) for (var c2 = 0; c2 < COLS; c2++) {
        var f = flags[r2][c2], cls = 't-cell';
        if (typeof f === 'number') cls += ' t-c' + f;
        else if (typeof f === 'string' && f.indexOf('cur') === 0) cls += ' t-c' + f.slice(3) + ' t-cur';
        else if (typeof f === 'string' && f.indexOf('ghost') === 0) cls += ' t-c' + f.slice(5) + ' t-ghost';
        cellEls[r2 * COLS + c2].className = cls;
      }
      paintNext();
    }

    function clearLines() {
      var full = [];
      for (var r = 0; r < ROWS; r++) {
        var all = true;
        for (var c = 0; c < COLS; c++) if (board[r][c] === null) { all = false; break; }
        if (all) full.push(r);
      }
      if (!full.length) return 0;
      full.forEach(function (r) {
        board.splice(r, 1);
        var row = [];
        for (var c = 0; c < COLS; c++) row.push(null);
        board.unshift(row);
      });
      var pts = [0, 100, 300, 500, 800][full.length] * level;
      score += pts;
      lines += full.length;
      level = Math.floor(lines / 10) + 1;
      return full.length;
    }

    function scheduleGravity() {
      clearTimeout(gravityTimer);
      if (over || paused) return;
      var delay = Math.max(90, 820 - (level - 1) * 72);
      gravityTimer = setTimeout(function () {
        if (over || paused) return;
        stepDown(false);
        scheduleGravity();
      }, delay);
    }
    function stepDown(soft) {
      if (over || paused || !cur) return;
      if (!collides(cur.m, cur.x, cur.y + 1)) {
        cur.y++;
        if (soft) score += 1;
        clearTimeout(lockTimer);
        paint(); paintStats(); save();
      } else {
        lockPiece();
      }
    }
    function lockPiece() {
      clearTimeout(lockTimer);
      if (!cur) return;
      var topped = false;
      for (var r = 0; r < cur.m.length; r++) for (var c = 0; c < cur.m[r].length; c++) {
        if (!cur.m[r][c]) continue;
        var y = cur.y + r, x = cur.x + c;
        if (y < 0) { topped = true; continue; }
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) board[y][x] = cur.t;
      }
      clearLines();
      if (score > best) best = score;
      if (topped) { gameOver(); return; }
      spawn(nextType);
      nextType = take();
      paint(); paintStats(); save();
    }
    function hardDrop() {
      if (over || paused || !cur) return;
      var dist = 0;
      while (!collides(cur.m, cur.x, cur.y + 1)) { cur.y++; dist++; }
      score += dist * 2;
      lockPiece();
    }
    function move(dx) {
      if (over || paused || !cur) return;
      if (!collides(cur.m, cur.x + dx, cur.y)) {
        cur.x += dx;
        paint(); save();
      }
    }
    function rotate() {
      if (over || paused || !cur) return;
      if (cur.t === 1) return;
      var nr = cur.r + 1;
      var m = matrixFor(cur.t, nr);
      // 简易踢墙：依次尝试原位移、左右各 1~2 格
      var kicks = [0, -1, 1, -2, 2];
      for (var i = 0; i < kicks.length; i++) {
        if (!collides(m, cur.x + kicks[i], cur.y)) {
          cur.r = nr; cur.m = m; cur.x += kicks[i];
          paint(); save();
          return;
        }
      }
    }
    function showOver() {
      over = true;
      clearTimeout(gravityTimer); clearTimeout(lockTimer);
      overSub.textContent = '本局得分 ' + score + ' · 最高 ' + best + ' · 消行 ' + lines;
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
      save();
    }
    function gameOver() {
      showOver();
    }
    function togglePause() {
      if (over) return;
      paused = !paused;
      pausedEl.hidden = !paused;
      pauseBtn.textContent = paused ? '继续' : '暂停';
      if (paused) { clearTimeout(gravityTimer); clearTimeout(lockTimer); }
      else scheduleGravity();
    }
    function newGame() {
      clearTimeout(gravityTimer); clearTimeout(lockTimer);
      board = emptyBoard();
      bag = []; refill();
      nextType = take();
      score = 0; lines = 0; level = 1; over = false; paused = false;
      overEl.hidden = true; overEl.classList.remove('in');
      pausedEl.hidden = true; pauseBtn.textContent = '暂停';
      spawn(nextType);
      nextType = take();
      paint(); paintStats(); save();
      scheduleGravity();
    }
    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      board = emptyBoard();
      if (raw && validBoard(raw.board)) {
        board = raw.board.map(function (row) { return row.slice(); });
        best = Math.max(0, +raw.best || 0);
        score = Math.max(0, +raw.score || 0);
        lines = Math.max(0, +raw.lines || 0);
        level = Math.max(1, +raw.level || 1);
        nextType = (typeof raw.next === 'number' && raw.next >= 0 && raw.next <= 6) ? raw.next : take();
        bag = Array.isArray(raw.bag) ? raw.bag.filter(function (x) { return typeof x === 'number' && x >= 0 && x <= 6; }) : [];
        if (raw.cur && typeof raw.cur.t === 'number' && raw.cur.t >= 0 && raw.cur.t <= 6) {
          var r = Math.max(0, +raw.cur.r || 0) % 4;
          var m = matrixFor(raw.cur.t, r);
          cur = {
            t: raw.cur.t, r: r,
            x: Math.max(0, Math.min(COLS - m[0].length, +raw.cur.x || 0)),
            y: Math.max(-1, Math.min(ROWS - 1, +raw.cur.y || 0)),
            m: m
          };
        }
        over = !!raw.over;
        if (over) showOver();
        paint(); paintStats();
        if (!over) scheduleGravity();
      } else {
        newGame();
      }
    }

    // ---------- 输入：键盘 ----------
    app.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var handled = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') move(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') move(1);
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'x' || e.key === 'X') rotate();
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') stepDown(true);
      else if (e.key === ' ' || e.key === 'Spacebar') hardDrop();
      else if (e.key === 'p' || e.key === 'P') togglePause();
      else handled = false;
      if (handled) { e.preventDefault(); e.stopPropagation(); }
    });

    // ---------- 输入：屏幕按钮 ----------
    el.querySelector('.t-touch').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-t]');
      if (!b) return;
      e.stopPropagation();
      var act = b.getAttribute('data-t');
      if (act === 'left') move(-1);
      else if (act === 'right') move(1);
      else if (act === 'rot') rotate();
      else if (act === 'down') stepDown(true);
      else if (act === 'drop') hardDrop();
    });
    el.querySelector('.t-new').addEventListener('click', newGame);
    el.querySelector('.g-again').addEventListener('click', newGame);
    pauseBtn.addEventListener('click', togglePause);

    // ---------- 输入：触屏滑动 ----------
    var sx = 0, sy = 0, pid = null, boardEl = el.querySelector('.t-board');
    boardEl.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button, .t-over, .t-paused')) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY;
      try { boardEl.setPointerCapture(pid); } catch (err) {}
    });
    boardEl.addEventListener('pointerup', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      pid = null;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) { rotate(); return; }
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
      else if (dy > 0) stepDown(true);
      else rotate();
    });
    boardEl.addEventListener('pointercancel', function () { pid = null; });

    // 点窗口任意处把焦点收回，键盘继续可用
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });

    // 关窗清理定时器（窗口管理器不派发关闭事件，用轻量守卫检测节点脱离）
    guardTimer = setInterval(function () {
      if (!el.isConnected) {
        clearInterval(guardTimer); clearTimeout(gravityTimer); clearTimeout(lockTimer);
      }
    }, 1000);

    boot();
    setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  function openTetris() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('gtetris', '俄罗斯方块', html(), { klass: 'app-tetris', width: 388, height: 600 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    return el;
  }

  window.XZGameTetris = { open: openTetris };
})();
