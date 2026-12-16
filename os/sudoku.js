// Aunger OS · 小游戏：数独（Sudoku）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 9×9 盘面 + 3×3 宫；三档难度（简单 41 提示 / 中等 33 / 困难 27），保证唯一解。
// 点格选中 + 数字键/数字键盘填数，冲突实时标红；提示、擦除、计时、按难度记最佳成绩。
// 盘面/答案/进度/用时存 localStorage['xz.sudoku.v1']，关窗重开续玩。
(function () {
  if (window.XZGameSudoku) return;

  var KEY = 'xz.sudoku.v1';
  var BESTKEY = 'xz.sudoku.best';
  var LEVELS = {
    easy:   { name: '简单', holes: 40 },
    normal: { name: '中等', holes: 48 },
    hard:   { name: '困难', holes: 54 }
  };
  var ORDER = ['easy', 'normal', 'hard'];

  // ---------- 生成与求解 ----------

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // 用「基图案 + 随机置换」造一张完整合法终盘：换数字、换行带/行、换列栈/列
  function fullGrid() {
    var g = new Array(81);
    for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) {
      g[r * 9 + c] = (r * 3 + Math.floor(r / 3) + c) % 9 + 1;
    }
    var map = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    var i;
    for (i = 0; i < 81; i++) g[i] = map[g[i] - 1];

    var rows = [];
    shuffle([0, 1, 2]).forEach(function (b) {
      shuffle([0, 1, 2]).forEach(function (k) { rows.push(b * 3 + k); });
    });
    var ng = new Array(81);
    for (var r2 = 0; r2 < 9; r2++) for (var c2 = 0; c2 < 9; c2++) ng[r2 * 9 + c2] = g[rows[r2] * 9 + c2];
    g = ng;

    var cols = [];
    shuffle([0, 1, 2]).forEach(function (s) {
      shuffle([0, 1, 2]).forEach(function (k) { cols.push(s * 3 + k); });
    });
    ng = new Array(81);
    for (var r3 = 0; r3 < 9; r3++) for (var c3 = 0; c3 < 9; c3++) ng[r3 * 9 + c3] = g[r3 * 9 + cols[c3]];
    return ng;
  }

  // 计数解（最多数到 limit 个）：位掩码记录行列宫已用数字 + 最少候选优先，数独足够快
  function countSolutions(grid, limit) {
    var g = grid.slice();
    var rows = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    var cols = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    var boxes = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < 81; i++) {
      var v = g[i];
      if (v) {
        var r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
        var m = 1 << v;
        rows[r] |= m; cols[c] |= m; boxes[b] |= m;
      }
    }
    var count = 0;

    function rec() {
      if (count >= limit) return;
      var best = -1, bestMask = 0, bestCount = 10;
      for (var i = 0; i < 81; i++) {
        if (g[i]) continue;
        var r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
        var used = rows[r] | cols[c] | boxes[b];
        var mask = 0, cnt = 0;
        for (var vv = 1; vv <= 9; vv++) {
          if (!(used & (1 << vv))) { mask |= 1 << vv; cnt++; }
        }
        if (cnt === 0) return;
        if (cnt < bestCount) {
          bestCount = cnt; best = i; bestMask = mask;
          if (cnt === 1) break;
        }
      }
      if (best === -1) { count++; return; }
      var br = (best / 9) | 0, bc = best % 9, bb = ((br / 3) | 0) * 3 + ((bc / 3) | 0);
      for (var v2 = 1; v2 <= 9; v2++) {
        var bit = 1 << v2;
        if (!(bestMask & bit)) continue;
        g[best] = v2; rows[br] |= bit; cols[bc] |= bit; boxes[bb] |= bit;
        rec();
        g[best] = 0; rows[br] &= ~bit; cols[bc] &= ~bit; boxes[bb] &= ~bit;
        if (count >= limit) return;
      }
    }

    rec();
    return count;
  }

  // 从终盘随机挖洞：每挖一格都验「仍唯一解」，不唯一就填回
  function makePuzzle(holes) {
    var sol = fullGrid();
    var puz = sol.slice();
    var order = [];
    for (var i = 0; i < 81; i++) order.push(i);
    shuffle(order);
    var removed = 0;
    for (var k = 0; k < order.length && removed < holes; k++) {
      var idx = order[k];
      var back = puz[idx];
      puz[idx] = 0;
      if (countSolutions(puz, 2) !== 1) puz[idx] = back;
      else removed++;
    }
    return { puzzle: puz, solution: sol };
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }

  // ---------- 界面 ----------

  function html() {
    var cells = '';
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        var cls = 'sd-cell';
        if (c === 2 || c === 5) cls += ' br';
        if (r === 2 || r === 5) cls += ' bb';
        if (c === 8) cls += ' er';
        if (r === 8) cls += ' eb';
        cells += '<div class="' + cls + '" data-i="' + (r * 9 + c) + '"></div>';
      }
    }
    var pad = '';
    for (var n = 1; n <= 9; n++) pad += '<button type="button" data-n="' + n + '">' + n + '</button>';
    return '<div class="g-app sd-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand sd-brand">数独</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">用时</span><b class="sd-time">00:00</b></div>' +
          '<div class="g-score"><span class="g-lab">最佳</span><b class="sd-best">--:--</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar sd-bar">' +
        '<div class="sd-level">' +
          '<button type="button" class="sd-lv on" data-lv="easy">简单</button>' +
          '<button type="button" class="sd-lv" data-lv="normal">中等</button>' +
          '<button type="button" class="sd-lv" data-lv="hard">困难</button>' +
        '</div>' +
        '<button type="button" class="g-btn g-new sd-new">新游戏</button>' +
        '<button type="button" class="g-btn sd-hint">提示</button>' +
        '<button type="button" class="g-btn sd-erase">擦除</button>' +
      '</div>' +
      '<div class="sd-board">' +
        '<div class="sd-grid">' + cells + '</div>' +
        '<div class="sd-over g-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title">🎉 完成！</h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="sd-pad">' + pad + '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.sd-app');

    // 跟随窗口尺寸整体等比缩放
    (function () {
      var body = el.querySelector('.win-body');
      var BASE_W = 384, BASE_H = 524, ro = null;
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

    var cellEls = [].slice.call(el.querySelectorAll('.sd-cell'));
    var baseCls = cellEls.map(function (c) { return c.className.replace(/\s+/g, ' ').trim(); });
    var padBtns = [].slice.call(el.querySelectorAll('.sd-pad button'));
    var lvBtns = [].slice.call(el.querySelectorAll('.sd-lv'));
    var timeEl = el.querySelector('.sd-time');
    var bestEl = el.querySelector('.sd-best');
    var overEl = el.querySelector('.sd-over');
    var overSub = el.querySelector('.sd-over .g-over-sub');
    var hintBtn = el.querySelector('.sd-hint');
    var eraseBtn = el.querySelector('.sd-erase');

    var puzzle = [], solution = [], grid = [];
    var level = 'normal', sel = -1, done = false, elapsed = 0;
    var timer = 0, guardTimer = 0;

    // ---------- 存储 ----------

    function readBest() {
      try { return JSON.parse(localStorage.getItem(BESTKEY) || '{}') || {}; }
      catch (e) { return {}; }
    }
    function saveBest(b) {
      try { localStorage.setItem(BESTKEY, JSON.stringify(b)); } catch (e) {}
    }
    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          p: puzzle.join(''), s: solution.join(''), g: grid.join(''),
          d: level, t: elapsed, o: done ? 1 : 0
        }));
      } catch (e) {}
    }

    function updateTop() {
      timeEl.textContent = fmtTime(elapsed);
      var b = readBest();
      bestEl.textContent = (typeof b[level] === 'number') ? fmtTime(b[level]) : '--:--';
    }

    // ---------- 冲突与绘制 ----------

    function conflicts() {
      var bad = {};
      for (var r = 0; r < 9; r++) {
        for (var c = 0; c < 9; c++) {
          var i = r * 9 + c, v = grid[i];
          if (!v) continue;
          for (var c2 = 0; c2 < 9; c2++) {
            var j = r * 9 + c2;
            if (c2 !== c && grid[j] === v) { bad[i] = 1; bad[j] = 1; }
          }
          for (var r2 = 0; r2 < 9; r2++) {
            var k = r2 * 9 + c;
            if (r2 !== r && grid[k] === v) { bad[i] = 1; bad[k] = 1; }
          }
          var br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
          for (var a = 0; a < 3; a++) {
            for (var b = 0; b < 3; b++) {
              var m = (br + a) * 9 + bc + b;
              if (m !== i && grid[m] === v) { bad[i] = 1; bad[m] = 1; }
            }
          }
        }
      }
      return bad;
    }

    function updatePad() {
      var cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (var i = 0; i < 81; i++) if (grid[i]) cnt[grid[i]]++;
      padBtns.forEach(function (b) {
        b.classList.toggle('done', cnt[+b.getAttribute('data-n')] >= 9);
      });
    }

    function paint() {
      var bad = conflicts();
      var selV = sel >= 0 ? grid[sel] : 0;
      var sr = sel >= 0 ? Math.floor(sel / 9) : -1;
      var sc = sel >= 0 ? sel % 9 : -1;
      var sbr = sel >= 0 ? Math.floor(sr / 3) : -1;
      var sbc = sel >= 0 ? Math.floor(sc / 3) : -1;
      for (var i = 0; i < 81; i++) {
        var v = grid[i];
        var r = Math.floor(i / 9), c = i % 9;
        var cls = baseCls[i];
        if (puzzle[i]) cls += ' given';
        if (sel >= 0 && i !== sel) {
          if (r === sr || c === sc || (Math.floor(r / 3) === sbr && Math.floor(c / 3) === sbc)) cls += ' hl';
          if (selV && v === selV) cls += ' same';
        }
        if (i === sel) cls += ' sel';
        if (bad[i]) cls += ' bad';
        cellEls[i].className = cls;
        cellEls[i].textContent = v ? String(v) : '';
      }
      updatePad();
    }

    // ---------- 计时 ----------

    function startTimer() {
      if (timer || done) return;
      timer = setInterval(function () {
        if (done) return;
        elapsed++;
        timeEl.textContent = fmtTime(elapsed);
        save();
      }, 1000);
    }
    function stopTimer() {
      if (timer) { clearInterval(timer); timer = 0; }
    }

    // ---------- 胜负 ----------

    function complete() {
      for (var i = 0; i < 81; i++) if (!grid[i]) return false;
      var bad = conflicts();
      for (var k in bad) { if (bad.hasOwnProperty(k)) return false; }
      return true;
    }

    function showWin(record) {
      overSub.textContent = LEVELS[level].name + ' · 用时 ' + fmtTime(elapsed) + (record ? ' · 新纪录！' : '');
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
    }

    function finish() {
      done = true;
      stopTimer();
      var b = readBest();
      var prev = typeof b[level] === 'number' ? b[level] : null;
      var record = prev === null || elapsed < prev;
      if (record) { b[level] = elapsed; saveBest(b); }
      updateTop();
      showWin(record);
    }

    // ---------- 操作 ----------

    function afterChange() {
      if (complete()) { finish(); save(); paint(); return; }
      paint();
      save();
    }

    function place(i, v) {
      if (done || i < 0 || puzzle[i] !== 0) return;
      grid[i] = grid[i] === v ? 0 : v;
      afterChange();
    }

    function erase() {
      if (done || sel < 0 || puzzle[sel] !== 0) return;
      if (!grid[sel]) return;
      grid[sel] = 0;
      afterChange();
    }

    function hint() {
      if (done) return;
      var targets = [];
      if (sel >= 0 && !puzzle[sel] && grid[sel] !== solution[sel]) targets.push(sel);
      else {
        for (var i = 0; i < 81; i++) if (!puzzle[i] && grid[i] !== solution[i]) targets.push(i);
      }
      if (!targets.length) return;
      var pick = targets[Math.floor(Math.random() * targets.length)];
      var val = solution[pick];
      // 提示填的是唯一正解：同行/同列/同宫里若有玩家先前的错填同值，必是错棋，一并清掉，
      // 免得提示落子后反而和旧错填撞成红字，看上去像「提示给错了」。
      var pr = Math.floor(pick / 9), pc = pick % 9;
      for (var j = 0; j < 81; j++) {
        if (j === pick || puzzle[j] || grid[j] !== val) continue;
        var jr = Math.floor(j / 9), jc = j % 9;
        var sameBox = Math.floor(jr / 3) === Math.floor(pr / 3) && Math.floor(jc / 3) === Math.floor(pc / 3);
        if (jr === pr || jc === pc || sameBox) grid[j] = 0;
      }
      sel = pick;
      grid[pick] = val;
      afterChange();
    }

    function paintLevels() {
      lvBtns.forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-lv') === level);
      });
    }

    function newGame(lv) {
      level = LEVELS[lv] ? lv : 'normal';
      var p = makePuzzle(LEVELS[level].holes);
      solution = p.solution;
      puzzle = p.puzzle.slice();
      grid = puzzle.slice();
      sel = -1; done = false; elapsed = 0;
      overEl.hidden = true;
      stopTimer();
      paintLevels();
      updateTop();
      paint();
      save();
      startTimer();
    }

    function boot() {
      var raw = null, ok = false;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (raw && typeof raw.p === 'string' && raw.p.length === 81 &&
          typeof raw.s === 'string' && raw.s.length === 81 &&
          typeof raw.g === 'string' && raw.g.length === 81 && LEVELS[raw.d]) {
        ok = true;
        puzzle = raw.p.split('').map(Number);
        solution = raw.s.split('').map(Number);
        grid = raw.g.split('').map(Number);
        for (var i = 0; i < 81 && ok; i++) {
          if (!(puzzle[i] >= 0 && puzzle[i] <= 9) ||
              !(solution[i] >= 1 && solution[i] <= 9) ||
              !(grid[i] >= 0 && grid[i] <= 9)) ok = false;
          else if (puzzle[i] && grid[i] !== puzzle[i]) ok = false;
        }
        if (ok) {
          level = raw.d;
          elapsed = Math.max(0, Math.floor(raw.t || 0));
          done = !!raw.o;
          sel = -1;
          overEl.hidden = true;
          paintLevels();
          updateTop();
          paint();
          if (done) {
            // 已完成的残局：显示完成态与已存最佳
            overSub.textContent = LEVELS[level].name + ' · 用时 ' + fmtTime(elapsed);
            overEl.hidden = false;
          } else {
            startTimer();
          }
          return;
        }
      }
      newGame('normal');
    }

    // ---------- 交互 ----------

    el.querySelector('.sd-grid').addEventListener('click', function (e) {
      var cell = e.target && e.target.closest ? e.target.closest('.sd-cell') : null;
      if (!cell) return;
      sel = +cell.getAttribute('data-i');
      paint();
      try { app.focus({ preventScroll: true }); } catch (err) {}
    });

    el.querySelector('.sd-pad').addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button[data-n]') : null;
      if (!btn) return;
      if (sel >= 0) place(sel, +btn.getAttribute('data-n'));
      try { app.focus({ preventScroll: true }); } catch (err) {}
    });

    el.querySelector('.sd-new').addEventListener('click', function () {
      newGame(level);
      try { app.focus({ preventScroll: true }); } catch (err) {}
    });
    el.querySelector('.g-again').addEventListener('click', function () {
      newGame(level);
      try { app.focus({ preventScroll: true }); } catch (err) {}
    });
    hintBtn.addEventListener('click', function () {
      hint();
      try { app.focus({ preventScroll: true }); } catch (err) {}
    });
    eraseBtn.addEventListener('click', function () {
      erase();
      try { app.focus({ preventScroll: true }); } catch (err) {}
    });
    lvBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var lv = b.getAttribute('data-lv');
        if (lv === level) return;
        newGame(lv);
        try { app.focus({ preventScroll: true }); } catch (err) {}
      });
    });

    el.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key;
      if (k >= '1' && k <= '9') {
        if (sel >= 0) { place(sel, +k); e.preventDefault(); }
        return;
      }
      if (k === 'Backspace' || k === 'Delete' || k === '0') {
        if (sel >= 0) { erase(); e.preventDefault(); }
        return;
      }
      var mv = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[k];
      if (mv) {
        e.preventDefault();
        if (sel < 0) sel = 40;
        else {
          var r = Math.floor(sel / 9) + mv[0], c = (sel % 9) + mv[1];
          if (r >= 0 && r < 9 && c >= 0 && c < 9) sel = r * 9 + c;
        }
        paint();
      }
    });

    // 点窗口任意处把焦点收回，键盘继续可用
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });

    // 关窗清理定时器并落盘（窗口管理器不派发关闭事件，用轻量守卫检测节点脱离）
    guardTimer = setInterval(function () {
      if (!el.isConnected) {
        save();
        clearInterval(guardTimer);
        stopTimer();
      }
    }, 1000);

    boot();
    setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  function openSudoku() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('gsudoku', '数独', html(), { klass: 'app-sudoku', width: 388, height: 532 });
    if (!el) return null;
    if (!el.__sWired) { el.__sWired = true; wire(el); }
    return el;
  }

  window.XZGameSudoku = { open: openSudoku };
})();
