// Aunger OS · 小游戏：推箱子（Sokoban）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 16 关手工小图（与手机端同源，全部经 BFS 求解验证可解）；方向键 / WASD 或点击玩家相邻格走一步，
// 箱子只能推不能拉、不能穿墙或顶箱；撤销一步 / 重开本关 / 下拉选关（1~16），过关记最佳步数。
// 进度存 localStorage['xz.sokoban.v1'] = {lv, cleared, best}，关窗重开续玩。
(function () {
  if (window.XZGameSokoban) return;

  var KEY = 'xz.sokoban.v1';
  var HINT0 = '方向键 / WASD';

  var SOKO_LEVELS = [
    ["#######", "#     #", "# @$. #", "#     #", "#######"],
    ["#######", "#  @  #", "#  $  #", "#  .  #", "#     #", "#######"],
    ["########", "#      #", "#  @   #", "#  $$  #", "#  ..  #", "#      #", "########"],
    ["########", "#  #   #", "#  $  .#", "#  @   #", "#  #   #", "########"],
    ["########", "#  #   #", "#  $   #", "# @  . #", "#      #", "########"],
    ["########", "#      #", "#  $   #", "# .#   #", "#  @   #", "########"],
    ["########", "#      #", "# $  . #", "# .  $ #", "#  @   #", "########"],
    ["#########", "#       #", "# $ $   #", "# . .   #", "#  @#   #", "#########"],
    ["########", "#      #", "#  $   #", "# .  . #", "#  $   #", "#  @   #", "########"],
    ["#########", "#       #", "#  $#   #", "#  . $  #", "#  @ .  #", "#       #", "#########"],
    ["########", "#      #", "# $$$  #", "# ...  #", "#  @   #", "########"],
    ["########", "#      #", "# $#   #", "#  .$  #", "# @  . #", "########"],
    ["#########", "#       #", "# $$$$  #", "# ....  #", "#  @    #", "#########"],
    ["#########", "#   #   #", "# $   . #", "#  ###  #", "# .   $ #", "#   @   #", "#########"],
    ["##########", "#        #", "#  $$$$  #", "#  ....  #", "#   @    #", "##########"],
    ["#########", "#       #", "#  $$$  #", "#  #..  #", "#   .   #", "#  @    #", "#########"]
  ];

  var SokoEngine = (function () {
    var DIRS = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
    function key(r, c) { return r + ',' + c; }
    function parse(map) {
      var rows = map.length, cols = map[0].length, cells = [];
      var boxes = [], goals = [], goalSet = {}, player = null;
      for (var r = 0; r < rows; r++) {
        var line = [];
        for (var c = 0; c < cols; c++) {
          var ch = map[r].charAt(c);
          if (ch === '#') line.push('#');
          else {
            line.push(' ');
            if (ch === '.' || ch === '+' || ch === '*') { goals.push({ r: r, c: c }); goalSet[key(r, c)] = 1; }
            if (ch === '$' || ch === '*') boxes.push({ r: r, c: c });
            if (ch === '@' || ch === '+') player = { r: r, c: c };
          }
        }
        cells.push(line);
      }
      return { rows: rows, cols: cols, cells: cells, boxes: boxes, goals: goals, goalSet: goalSet, player: player };
    }
    function clone(st) {
      return {
        rows: st.rows, cols: st.cols,
        cells: st.cells.map(function (row) { return row.slice(); }),
        boxes: st.boxes.map(function (b) { return { r: b.r, c: b.c }; }),
        goals: st.goals, goalSet: st.goalSet,
        player: { r: st.player.r, c: st.player.c }
      };
    }
    function boxAt(st, r, c) {
      for (var i = 0; i < st.boxes.length; i++) if (st.boxes[i].r === r && st.boxes[i].c === c) return i;
      return -1;
    }
    function step(st, dir) {
      var d = DIRS[dir];
      if (!d) return { ok: false };
      var nr = st.player.r + d[0], nc = st.player.c + d[1];
      if (nr < 0 || nr >= st.rows || nc < 0 || nc >= st.cols || st.cells[nr][nc] === '#') return { ok: false, why: 'wall' };
      var pushed = false, bi = boxAt(st, nr, nc);
      if (bi > -1) {
        var br = nr + d[0], bc = nc + d[1];
        if (br < 0 || br >= st.rows || bc < 0 || bc >= st.cols || st.cells[br][bc] === '#' || boxAt(st, br, bc) > -1) {
          return { ok: false, why: 'block' };
        }
        st.boxes[bi] = { r: br, c: bc };
        pushed = true;
      }
      st.player = { r: nr, c: nc };
      var win = st.boxes.every(function (b) { return !!st.goalSet[key(b.r, b.c)]; });
      return { ok: true, pushed: pushed, win: win };
    }
    return { parse: parse, clone: clone, step: step, key: key };
  })();

  function html() {
    var opts = '';
    for (var i = 1; i <= SOKO_LEVELS.length; i++) opts += '<option value="' + i + '">第 ' + i + ' 关</option>';
    return '<div class="g-app sb-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand sb-brand">推箱子</div>' +
        '<div class="sb-pills">' +
          '<span class="sb-pill">第 <b class="sb-lv">1</b> 关</span>' +
          '<span class="sb-pill">步数 <b class="sb-moves">0</b></span>' +
          '<span class="sb-pill">推箱 <b class="sb-push">0</b></span>' +
          '<span class="sb-pill">剩 <b class="sb-left">0</b> 箱</span>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar sb-bar">' +
        '<button type="button" class="g-btn sb-undo" disabled>撤销一步</button>' +
        '<button type="button" class="g-btn g-new sb-restart">重开本关</button>' +
        '<select class="sb-sel" aria-label="选择关卡" title="选择关卡">' + opts + '</select>' +
        '<span class="g-hint sb-hint">' + HINT0 + '</span>' +
      '</div>' +
      '<div class="sb-board-wrap">' +
        '<div class="sb-board" title="方向键 / WASD 移动，也可点击玩家相邻的格子"></div>' +
        '<div class="g-over sb-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts">' +
            '<button type="button" class="g-btn sb-next">下一关</button>' +
            '<button type="button" class="g-btn sb-again">再玩一次</button>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.g-app');

    // 跟随窗口尺寸整体等比缩放：拖边角或最大化时整盘（棋盘/文字/按钮）一起放大缩小
    (function () {
      var body = el.querySelector('.win-body');
      var BASE_W = 460, BASE_H = 600, ro = null;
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

    var boardEl = el.querySelector('.sb-board');
    var lvEl = el.querySelector('.sb-lv'), movesEl = el.querySelector('.sb-moves'), pushEl = el.querySelector('.sb-push'), leftEl = el.querySelector('.sb-left');
    var hintEl = el.querySelector('.sb-hint'), selEl = el.querySelector('.sb-sel');
    var overlay = el.querySelector('.sb-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var nextBtn = el.querySelector('.sb-next'), againBtn = el.querySelector('.sb-again');
    var undoBtn = el.querySelector('.sb-undo'), restartBtn = el.querySelector('.sb-restart');

    var lv = 1, savedLv = 1, cleared = 0, best = {};
    var st = null, moves = 0, pushes = 0, history = [], over = false, hintTimer = 0;

    function readSave() {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        var n = o.lv | 0;
        if (n < 1 || n > SOKO_LEVELS.length) n = 1;
        return { lv: n, cleared: Math.max(0, o.cleared | 0 || 0), best: o.best && typeof o.best === 'object' ? o.best : {} };
      } catch (e) { return { lv: 1, cleared: 0, best: {} }; }
    }
    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify({ lv: savedLv, cleared: cleared, best: best })); } catch (e) {}
    }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { hintEl.classList.remove('hot'); if (!over) hintEl.textContent = HINT0; }, 1600);
    }

    // 按关卡行列数在 460×600 基准画布内定格径（最大 10 列 × 7 行）
    function cellSize() {
      var availW = 436, availH = 462;
      var s = Math.floor(Math.min((availW - 16 - (st.cols - 1) * 2) / st.cols, (availH - 16 - (st.rows - 1) * 2) / st.rows));
      if (s < 30) s = 30;
      if (s > 64) s = 64;
      return s;
    }
    function draw() {
      boardEl.innerHTML = '';
      boardEl.style.setProperty('--sb-cell', cellSize() + 'px');
      boardEl.style.gridTemplateColumns = 'repeat(' + st.cols + ', var(--sb-cell))';
      for (var r = 0; r < st.rows; r++) {
        for (var c = 0; c < st.cols; c++) {
          var cell = document.createElement('div');
          cell.className = 'sb-c ' + (st.cells[r][c] === '#' ? 'sb-wall' : 'sb-floor');
          cell.setAttribute('data-r', r); cell.setAttribute('data-c', c);
          if (st.goalSet[SokoEngine.key(r, c)]) { var goal = document.createElement('i'); goal.className = 'sb-goal'; cell.appendChild(goal); }
          if (st.player.r === r && st.player.c === c) { var p = document.createElement('i'); p.className = 'sb-player'; cell.appendChild(p); }
          var bi = -1;
          for (var i = 0; i < st.boxes.length; i++) if (st.boxes[i].r === r && st.boxes[i].c === c) { bi = i; break; }
          if (bi > -1) {
            var box = document.createElement('i');
            box.className = 'sb-box' + (st.goalSet[SokoEngine.key(r, c)] ? ' sb-box-on' : '');
            cell.appendChild(box);
          }
          boardEl.appendChild(cell);
        }
      }
    }
    function labelSel() {
      for (var i = 0; i < selEl.options.length; i++) {
        var n = i + 1;
        selEl.options[i].text = (n <= cleared ? '✓ ' : '') + '第 ' + n + ' 关';
      }
    }
    function updateTop() {
      lvEl.textContent = lv;
      movesEl.textContent = moves;
      pushEl.textContent = pushes;
      var left = 0;
      for (var i = 0; i < st.boxes.length; i++) if (!st.goalSet[SokoEngine.key(st.boxes[i].r, st.boxes[i].c)]) left++;
      leftEl.textContent = left;
      undoBtn.disabled = history.length === 0 || over;
      // 撤销按钮变灰会失焦（activeElement 落到 body），把焦点交还画布，键盘方向键继续可用
      if (undoBtn.disabled && document.activeElement === undoBtn) { try { app.focus({ preventScroll: true }); } catch (e) {} }
      selEl.value = String(lv);
      labelSel();
    }
    function startLevel(n) {
      lv = Math.max(1, Math.min(SOKO_LEVELS.length, n | 0 || 1));
      savedLv = lv;
      st = SokoEngine.parse(SOKO_LEVELS[lv - 1]);
      moves = 0; pushes = 0; history = []; over = false;
      overlay.hidden = true;
      overlay.className = 'g-over sb-over';
      hintEl.textContent = HINT0; hintEl.classList.remove('hot');
      draw(); updateTop(); persist();
    }
    function doMove(dir) {
      if (over) return;
      var snap = SokoEngine.clone(st), before = { m: moves, p: pushes };
      var res = SokoEngine.step(st, dir);
      if (!res.ok) {
        if (res.why === 'block') flashHint('箱子推不动：前面有墙或另一个箱子');
        return;
      }
      history.push({ st: snap, m: before.m, p: before.p });
      moves++; if (res.pushed) pushes++;
      draw(); updateTop();
      if (res.win) winLevel();
    }
    function winLevel() {
      over = true;
      cleared = Math.max(cleared, lv);
      if (!best[lv] || moves < best[lv]) best[lv] = moves;
      var last = lv >= SOKO_LEVELS.length;
      savedLv = last ? 1 : lv + 1;
      persist();
      overTitle.textContent = last ? '全部通关！' : '过关啦！';
      overSub.textContent = '第 ' + lv + ' 关 · ' + moves + ' 步 · 推箱 ' + pushes + ' 次' + (last ? '，十六关全部走完，可以从头再玩' : '，继续下一关吧');
      nextBtn.textContent = last ? '从头再玩' : '下一关';
      overlay.className = 'g-over sb-over win in';
      overlay.hidden = false;
      updateTop();
    }
    function undo() {
      if (over || !history.length) { flashHint('还没有可以撤销的步骤'); return; }
      var h = history.pop();
      st = h.st; moves = h.m; pushes = h.p;
      draw(); updateTop();
    }

    var KEYMAP = {
      ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D',
      a: 'L', d: 'R', w: 'U', s: 'D', A: 'L', D: 'R', W: 'U', S: 'D'
    };
    app.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target && e.target.tagName === 'SELECT') return;
      var dir = KEYMAP[e.key];
      if (!dir) return;
      e.preventDefault(); e.stopPropagation();
      doMove(dir);
    });
    undoBtn.addEventListener('click', undo);
    restartBtn.addEventListener('click', function () { startLevel(lv); flashHint('已重开本关，慢慢来'); });
    nextBtn.addEventListener('click', function () { startLevel(savedLv); });
    againBtn.addEventListener('click', function () { startLevel(lv); });
    selEl.addEventListener('change', function () {
      startLevel(+selEl.value);
      try { app.focus({ preventScroll: true }); } catch (e) {}
    });
    // 鼠标：点击玩家上下左右相邻的格子走一步（点箱子格即朝它推）
    boardEl.addEventListener('click', function (e) {
      if (over) return;
      var cell = e.target.closest && e.target.closest('.sb-c');
      if (!cell) return;
      var r = +cell.getAttribute('data-r'), c = +cell.getAttribute('data-c');
      var dr = r - st.player.r, dc = c - st.player.c;
      if (Math.abs(dr) + Math.abs(dc) !== 1) { flashHint('点玩家上下左右相邻的格子走一步'); return; }
      doMove(dr === -1 ? 'U' : (dr === 1 ? 'D' : (dc === -1 ? 'L' : 'R')));
    });

    // 点窗口任意处把焦点收回，键盘继续可用
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });
    // 关窗清理提示定时器
    var guard = setInterval(function () { if (!el.isConnected) { clearInterval(guard); clearTimeout(hintTimer); } }, 1000);

    var sv = readSave();
    savedLv = sv.lv; cleared = sv.cleared; best = sv.best;
    startLevel(savedLv);
  }

  function openSokoban() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('sokoban', '推箱子', html(), { klass: 'app-sokoban', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    setTimeout(function () {
      var app = el.querySelector('.g-app');
      if (app) { try { app.focus({ preventScroll: true }); } catch (e) {} }
    }, 60);
    return el;
  }

  window.XZGameSokoban = { open: openSokoban };
})();
