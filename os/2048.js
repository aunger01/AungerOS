// Aunger OS · 小游戏：2048
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 方向键 / WASD / 触屏滑动；可撤销多步；最高分与当前牌局存 localStorage，关窗重开续玩。
(function () {
  if (window.XZGame2048) return;

  var KEY = 'xz.2048.v1';
  var N = 4;
  var UNDO_MAX = 30;

  function valCls(v) { return v > 2048 ? 'vsuper' : ('v' + v); }

  function html() {
    var cells = '';
    for (var i = 0; i < N * N; i++) cells += '<div class="g-cell"></div>';
    return '<div class="g-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand">2048</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">得分</span><b class="g-score-val">0</b><span class="g-plus"></span></div>' +
          '<div class="g-score"><span class="g-lab">最高</span><b class="g-best-val">0</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar">' +
        '<button type="button" class="g-btn g-undo" disabled>撤销</button>' +
        '<button type="button" class="g-btn g-new">新游戏</button>' +
        '<span class="g-hint">方向键 / WASD / 滑动</span>' +
      '</div>' +
      '<div class="g-board">' +
        '<div class="g-grid">' + cells + '</div>' +
        '<div class="g-tiles"></div>' +
        '<div class="g-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts">' +
            '<button type="button" class="g-btn g-keep" hidden>继续挑战</button>' +
            '<button type="button" class="g-btn g-again">再来一局</button>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.g-app');

    // 跟随窗口尺寸整体等比缩放：拖边角或最大化时，整盘布局（棋盘/文字/按钮）一起放大缩小
    (function () {
      var body = el.querySelector('.win-body');
      var BASE_W = 350, BASE_H = 427, ro = null;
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
    var tilesBox = el.querySelector('.g-tiles');
    var scoreEl = el.querySelector('.g-score-val');
    var bestEl = el.querySelector('.g-best-val');
    var plusEl = el.querySelector('.g-plus');
    var undoBtn = el.querySelector('.g-undo');
    var overEl = el.querySelector('.g-over');
    var overTitle = el.querySelector('.g-over-title');
    var overSub = el.querySelector('.g-over-sub');
    var keepBtn = el.querySelector('.g-keep');
    var againBtn = el.querySelector('.g-again');
    var board = el.querySelector('.g-board');

    var grid = [];
    var score = 0, best = 0, won = false, over = false, seq = 0;
    var undo = [], ghosts = [];

    function emptyRows() {
      var rows = [];
      for (var r = 0; r < N; r++) rows.push([null, null, null, null]);
      return rows;
    }
    function snap() {
      var rows = [];
      for (var r = 0; r < N; r++) {
        var row = [];
        for (var c = 0; c < N; c++) row.push(grid[r][c] ? grid[r][c].val : 0);
        rows.push(row);
      }
      return rows;
    }
    function save() {
      try { localStorage.setItem(KEY, JSON.stringify({ vals: snap(), score: score, best: best, won: won })); } catch (e) {}
    }
    function paintScore(plus) {
      scoreEl.textContent = score;
      bestEl.textContent = best;
      if (plus) {
        plusEl.textContent = '+' + plus;
        plusEl.classList.remove('run');
        void plusEl.offsetWidth;
        plusEl.classList.add('run');
      }
    }
    function eachTile(fn) {
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (grid[r][c]) fn(grid[r][c]);
    }
    function newTile(r, c, v, fresh) {
      var t = { val: v, r: r, c: c, merged: false };
      grid[r][c] = t;
      var d = document.createElement('div');
      d.className = 'g-tile';
      d.style.setProperty('--r', r);
      d.style.setProperty('--c', c);
      var inn = document.createElement('div');
      inn.className = 'g-in ' + valCls(v) + (fresh ? ' g-fresh' : '');
      inn.textContent = v;
      d.appendChild(inn);
      t.el = d; t.inn = inn;
      tilesBox.appendChild(d);
      return t;
    }
    function setTile(t, r, c) {
      t.r = r; t.c = c;
      t.el.style.setProperty('--r', r);
      t.el.style.setProperty('--c', c);
    }
    function bumpTile(t) {
      t.inn.className = 'g-in ' + valCls(t.val);
      t.inn.textContent = t.val;
      void t.inn.offsetWidth;
      t.inn.classList.add('g-pop');
    }
    function clearTiles() {
      tilesBox.innerHTML = '';
      ghosts.forEach(function (g) { clearTimeout(g.t); });
      ghosts = [];
    }
    function renderVals(vals, fresh) {
      clearTiles();
      grid = emptyRows();
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var v = vals && vals[r] && vals[r][c] ? +vals[r][c] : 0;
        if (v) newTile(r, c, v, fresh);
      }
    }
    function addRandom() {
      var empties = [];
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!grid[r][c]) empties.push([r, c]);
      if (!empties.length) return;
      var p = empties[Math.floor(Math.random() * empties.length)];
      newTile(p[0], p[1], Math.random() < 0.9 ? 2 : 4, true);
    }
    function canMove() {
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var t = grid[r][c];
        if (!t) return true;
        if (r + 1 < N && grid[r + 1][c] && grid[r + 1][c].val === t.val) return true;
        if (c + 1 < N && grid[r][c + 1] && grid[r][c + 1].val === t.val) return true;
      }
      return false;
    }
    function has2048() {
      var hit = false;
      eachTile(function (t) { if (t.val >= 2048) hit = true; });
      return hit;
    }
    function showOver(isWin) {
      overTitle.textContent = isWin ? '达到 2048！' : '游戏结束';
      overSub.textContent = isWin ? '继续挑战更高分，或再来一局' : '本局得分 ' + score + ' · 最高 ' + best;
      keepBtn.hidden = !isWin;
      overEl.classList.toggle('win', !!isWin);
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
    }
    function hideOver() {
      overEl.hidden = true;
      overEl.classList.remove('in', 'win');
    }

    var DIRS = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] };
    function order(dir) {
      var list = [], rowsFirst = (dir === 'left' || dir === 'right');
      var rev = (dir === 'right' || dir === 'down');
      for (var a = 0; a < N; a++) {
        for (var b = 0; b < N; b++) {
          var i = rev ? N - 1 - b : b;
          if (rowsFirst) list.push([a, i]); else list.push([i, a]);
        }
      }
      return list;
    }

    function slide(dir) {
      if (over || !overEl.hidden) return;
      var v = DIRS[dir];
      if (!v) return;
      var before = snap(), beforeScore = score, beforeWon = won;
      var gained = 0, moved = false, reached = false;
      eachTile(function (t) { t.merged = false; });
      order(dir).forEach(function (rc) {
        var r = rc[0], c = rc[1], t = grid[r][c];
        if (!t) return;
        var cr = r, cc = c, nr, nc;
        while (true) {
          nr = cr + v[0]; nc = cc + v[1];
          if (nr < 0 || nr >= N || nc < 0 || nc >= N || grid[nr][nc]) break;
          cr = nr; cc = nc;
        }
        nr = cr + v[0]; nc = cc + v[1];
        var target = (nr >= 0 && nr < N && nc >= 0 && nc < N) ? grid[nr][nc] : null;
        if (target && target.val === t.val && !target.merged) {
          grid[r][c] = null;
          setTile(t, nr, nc);
          var deadEl = t.el;
          var timer = setTimeout(function () { if (deadEl.parentNode) deadEl.remove(); }, 130);
          ghosts.push({ el: deadEl, t: timer });
          target.merged = true;
          target.val *= 2;
          score += target.val; gained += target.val;
          bumpTile(target);
          if (target.val >= 2048) reached = true;
          moved = true;
        } else if (cr !== r || cc !== c) {
          grid[r][c] = null;
          grid[cr][cc] = t;
          setTile(t, cr, cc);
          moved = true;
        }
      });
      if (!moved) return;
      undo.push({ vals: before, score: beforeScore, won: beforeWon });
      if (undo.length > UNDO_MAX) undo.shift();
      undoBtn.disabled = false;
      addRandom();
      if (score > best) best = score;
      paintScore(gained);
      over = !canMove();
      if (!won && (reached || has2048())) {
        won = true;
        showOver(true);
      } else if (over) {
        showOver(false);
      }
      save();
    }

    function doUndo() {
      var s = undo.pop();
      if (!s) return;
      undoBtn.disabled = !undo.length;
      score = s.score;
      won = !!s.won;
      over = false;
      hideOver();
      renderVals(s.vals, false);
      if (!canMove()) { over = true; showOver(false); }
      paintScore(0);
      save();
    }

    function newGame() {
      score = 0; won = false; over = false;
      undo = []; undoBtn.disabled = true;
      hideOver();
      renderVals(null, false);
      addRandom(); addRandom();
      paintScore(0);
      save();
    }

    // ---------- 启动：续玩或开新局 ----------
    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (raw && Array.isArray(raw.vals) && raw.vals.length === N) {
        best = Math.max(0, +raw.best || 0);
        score = Math.max(0, +raw.score || 0);
        won = !!raw.won;
        renderVals(raw.vals, false);
        over = !canMove();
        if (over) showOver(false);
        paintScore(0);
      } else {
        newGame();
      }
    }

    // ---------- 输入 ----------
    var KEYMAP = {
      ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      a: 'left', d: 'right', w: 'up', s: 'down',
      A: 'left', D: 'right', W: 'up', S: 'down'
    };
    app.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var dir = KEYMAP[e.key];
      if (!dir) return;
      e.preventDefault();
      e.stopPropagation();
      slide(dir);
    });

    undoBtn.addEventListener('click', doUndo);
    el.querySelector('.g-new').addEventListener('click', newGame);
    againBtn.addEventListener('click', newGame);
    keepBtn.addEventListener('click', function () {
      hideOver();
      if (!canMove()) { over = true; showOver(false); }
      save();
    });

    // 触屏 / 鼠标滑动
    var sx = 0, sy = 0, pid = null;
    board.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY;
      try { board.setPointerCapture(pid); } catch (err) {}
    });
    board.addEventListener('pointerup', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      pid = null;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) slide(dx > 0 ? 'right' : 'left');
      else slide(dy > 0 ? 'down' : 'up');
    });
    board.addEventListener('pointercancel', function () { pid = null; });

    // 点窗口任意处把焦点收回，键盘继续可用
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });

    boot();
  }

  function open2048() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('g2048', '2048', html(), { klass: 'app-2048', width: 352, height: 472 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    setTimeout(function () {
      var app = el.querySelector('.g-app');
      if (app) { try { app.focus({ preventScroll: true }); } catch (e) {} }
    }, 60);
    return el;
  }

  window.XZGame2048 = { open: open2048 };
})();
