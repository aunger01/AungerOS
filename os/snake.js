// Aunger OS · 小游戏：贪吃蛇
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 方向键 / WASD / 触屏滑动；空格暂停继续；最高分与当前局面存 localStorage，关窗重开续玩。
(function () {
  if (window.XZGameSnake) return;

  var KEY = 'xz.snake.v1';
  var N = 16, CELL = 20, OFF = 4; // 棋盘 328×328，格子区四周留 4px，避免圆角裁到边角食物
  var BASE_MS = 150, MIN_MS = 80, SPEED_STEP = 4; // 每吃一颗提速 4ms，下限 80ms
  var DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
  var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  var ROT = { right: 0, down: 90, left: 180, up: 270 };
  var C_HEAD = [52, 168, 127], C_TAIL = [170, 236, 209]; // 头 #34a87f → 尾 #aaecd1（薄荷青绿）

  function html() {
    return '<div class="g-app s-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand">贪吃蛇</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">得分</span><b class="g-score-val">0</b><span class="g-plus"></span></div>' +
          '<div class="g-score"><span class="g-lab">最高</span><b class="g-best-val">0</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar">' +
        '<button type="button" class="g-btn s-pause">暂停</button>' +
        '<button type="button" class="g-btn g-new s-new">新游戏</button>' +
        '<span class="g-hint">方向键 / WASD / 滑动</span>' +
      '</div>' +
      '<div class="s-board">' +
        '<div class="s-segs"></div>' +
        '<div class="s-food" hidden><i class="s-fruit"></i></div>' +
        '<div class="g-over s-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts">' +
            '<button type="button" class="g-btn g-again">开始</button>' +
            '<button type="button" class="g-btn g-keep" hidden>新游戏</button>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.s-app');

    // 跟随窗口尺寸整体等比缩放：拖边角或最大化时，整盘布局（棋盘/文字/按钮）一起放大缩小
    (function () {
      var body = el.querySelector('.win-body');
      var BASE_W = 350, BASE_H = 443, ro = null;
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
    var segsEl = el.querySelector('.s-segs');
    var foodEl = el.querySelector('.s-food');
    var board = el.querySelector('.s-board');
    var scoreEl = el.querySelector('.g-score-val');
    var bestEl = el.querySelector('.g-best-val');
    var plusEl = el.querySelector('.g-plus');
    var pauseBtn = el.querySelector('.s-pause');
    var newBtn = el.querySelector('.s-new');
    var overEl = el.querySelector('.s-over');
    var overTitle = el.querySelector('.g-over-title');
    var overSub = el.querySelector('.g-over-sub');
    var againBtn = el.querySelector('.g-again');
    var keepBtn = el.querySelector('.g-keep');

    var snake = [], dir = 'right', food = null, queue = [];
    var score = 0, best = 0, eaten = 0, state = 'ready', winFlag = false, timer = 0;

    function inBoard(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }
    function interval() { return Math.max(MIN_MS, BASE_MS - eaten * SPEED_STEP); }
    function focusApp() { try { app.focus({ preventScroll: true }); } catch (e) {} }

    function segColor(i, len) {
      var t = len > 1 ? i / (len - 1) : 0;
      var r = Math.round(C_HEAD[0] + (C_TAIL[0] - C_HEAD[0]) * t);
      var g = Math.round(C_HEAD[1] + (C_TAIL[1] - C_HEAD[1]) * t);
      var b = Math.round(C_HEAD[2] + (C_TAIL[2] - C_HEAD[2]) * t);
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          snake: snake, dir: dir, food: food,
          score: score, best: best, eaten: eaten,
          state: state === 'run' ? 'pause' : state
        }));
      } catch (e) {}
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

    function renderSnake() {
      var out = '', len = snake.length;
      for (var i = 0; i < len; i++) {
        var r = snake[i][0], c = snake[i][1];
        out += '<i class="s-seg" style="transform:translate(' + (c * CELL + OFF) + 'px,' + (r * CELL + OFF) + 'px);z-index:' + (len - i) + '">' +
          (i === 0
            ? '<b class="s-seg-in s-head" style="background:' + segColor(0, len) + '">' +
                '<span class="s-eyes" style="--rot:' + ROT[dir] + 'deg"><span class="s-eye"></span><span class="s-eye"></span></span>' +
              '</b>'
            : '<b class="s-seg-in" style="background:' + segColor(i, len) + '"></b>') +
        '</i>';
      }
      segsEl.innerHTML = out;
    }

    function renderFood() {
      if (!food) { foodEl.hidden = true; return; }
      foodEl.hidden = false;
      foodEl.style.transform = 'translate(' + (food[1] * CELL + OFF) + 'px,' + (food[0] * CELL + OFF) + 'px)';
    }

    function randomFood() {
      // 苹果只落在内圈（不贴边、不进四角），内圈被蛇占满才回退到全部空格
      var occ = {};
      snake.forEach(function (p) { occ[p[0] * N + p[1]] = 1; });
      var inner = [], all = [];
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        if (occ[r * N + c]) continue;
        all.push([r, c]);
        if (r > 0 && r < N - 1 && c > 0 && c < N - 1) inner.push([r, c]);
      }
      var pool = inner.length ? inner : all;
      if (!pool.length) return null;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function syncPause() {
      pauseBtn.textContent = state === 'pause' ? '继续' : '暂停';
      pauseBtn.disabled = state === 'over';
    }

    function showMask(kind) {
      overEl.classList.toggle('s-ready', kind === 'ready');
      if (kind === 'ready') {
        overTitle.textContent = '准备好了吗';
        overSub.textContent = '按方向键或空格开始';
        againBtn.textContent = '开始';
        keepBtn.hidden = true;
      } else if (kind === 'pause') {
        overTitle.textContent = '已暂停';
        overSub.textContent = '按空格或点继续';
        againBtn.textContent = '继续';
        keepBtn.hidden = false;
        keepBtn.textContent = '新游戏';
      } else {
        overTitle.textContent = winFlag ? '通关啦！' : '游戏结束';
        overSub.textContent = '得分 ' + score + ' · 最高 ' + best;
        againBtn.textContent = '再来一局';
        keepBtn.hidden = true;
      }
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
      syncPause();
    }

    function hideMask() {
      overEl.hidden = true;
      overEl.classList.remove('in', 's-ready');
    }

    function clearTimer() { if (timer) { clearTimeout(timer); timer = 0; } }
    function schedule() { clearTimer(); if (state === 'run') timer = setTimeout(step, interval()); }

    function die() {
      state = 'over';
      winFlag = false;
      clearTimer();
      if (score > best) best = score;
      paintScore(0);
      save();
      showMask('over');
    }

    function winGame() {
      state = 'over';
      winFlag = true;
      clearTimer();
      if (score > best) best = score;
      paintScore(0);
      save();
      showMask('over');
    }

    function step() {
      timer = 0;
      if (!el.isConnected || state !== 'run') return;
      if (queue.length) dir = queue.shift();
      var v = DIRS[dir];
      var head = snake[0];
      var nr = head[0] + v[0], nc = head[1] + v[1];
      if (!inBoard(nr, nc)) { die(); return; }
      var eating = !!food && nr === food[0] && nc === food[1];
      // 不吃时尾巴会挪走，所以撞身检查排除最后一节
      var bodyLen = eating ? snake.length : snake.length - 1;
      for (var i = 0; i < bodyLen; i++) {
        if (snake[i][0] === nr && snake[i][1] === nc) { die(); return; }
      }
      snake.unshift([nr, nc]);
      if (eating) {
        score += 10;
        eaten += 1;
        if (score > best) best = score;
        food = randomFood();
        paintScore(10);
        renderSnake();
        renderFood();
        if (!food) { winGame(); return; }
      } else {
        snake.pop();
        renderSnake();
      }
      save();
      schedule();
    }

    function startRun() {
      state = 'run';
      winFlag = false;
      hideMask();
      renderSnake();
      syncPause();
      schedule();
    }

    function togglePause() {
      if (state === 'ready') { startRun(); return; }
      if (state === 'run') {
        state = 'pause';
        clearTimer();
        save();
        showMask('pause');
        return;
      }
      if (state === 'pause') {
        state = 'run';
        hideMask();
        syncPause();
        schedule();
      }
    }

    function newGame() {
      clearTimer();
      snake = [[8, 5], [8, 4], [8, 3]];
      dir = 'right';
      queue = [];
      score = 0;
      eaten = 0;
      winFlag = false;
      state = 'ready';
      food = null;
      food = randomFood();
      paintScore(0);
      renderSnake();
      renderFood();
      save();
      showMask('ready');
    }

    function setDir(d) {
      if (!d || state === 'over' || state === 'pause') return;
      if (state === 'ready') {
        if (d === OPP[dir]) return;
        dir = d;
        startRun();
        return;
      }
      var last = queue.length ? queue[queue.length - 1] : dir;
      if (d === last || d === OPP[last]) return;
      if (queue.length < 2) queue.push(d);
    }

    // ---------- 启动：续玩或开新局 ----------
    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      best = Math.max(0, +(raw && raw.best) || 0);
      var ok = !!(raw && Array.isArray(raw.snake) && raw.snake.length >= 2 &&
        raw.food && Array.isArray(raw.food) && DIRS[raw.dir]);
      if (ok) {
        raw.snake.forEach(function (p) {
          if (!Array.isArray(p) || !inBoard(p[0], p[1])) ok = false;
        });
        if (!ok || !inBoard(raw.food[0], raw.food[1])) ok = false;
      }
      if (!ok) { newGame(); return; }
      if (raw.state === 'over') {
        newGame();
        return;
      }
      snake = raw.snake;
      dir = raw.dir;
      food = raw.food;
      score = Math.max(0, +raw.score || 0);
      eaten = Math.max(0, +raw.eaten || 0);
      queue = [];
      paintScore(0);
      renderSnake();
      renderFood();
      if (raw.state === 'ready') {
        state = 'ready';
        showMask('ready');
      } else {
        // 关窗时正在跑 → 续玩先停在暂停，按空格继续
        state = 'pause';
        showMask('pause');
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
      var onBtn = e.target && e.target.closest && e.target.closest('button');
      if (e.key === ' ' || e.code === 'Space') {
        if (onBtn) return; // 交给按钮自身触发 click
        e.preventDefault();
        e.stopPropagation();
        togglePause();
        return;
      }
      var d = KEYMAP[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      setDir(d);
    });

    pauseBtn.addEventListener('click', function () { togglePause(); focusApp(); });
    newBtn.addEventListener('click', function () { newGame(); focusApp(); });
    againBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'pause') togglePause();
      else newGame();
      focusApp();
    });
    keepBtn.addEventListener('click', function () { newGame(); focusApp(); });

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
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 'right' : 'left');
      else setDir(dy > 0 ? 'down' : 'up');
    });
    board.addEventListener('pointercancel', function () { pid = null; });

    // 切走标签页自动暂停
    function onVis() {
      if (!app.isConnected) { document.removeEventListener('visibilitychange', onVis); return; }
      if (document.hidden && state === 'run') togglePause();
    }
    document.addEventListener('visibilitychange', onVis);

    // 点窗口任意处把焦点收回，键盘继续可用
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(focusApp, 0);
      }
    });

    boot();
  }

  function openSnake() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('gsnake', '贪吃蛇', html(), { klass: 'app-snake', width: 352, height: 488 });
    if (!el) return null;
    if (!el.__sWired) { el.__sWired = true; wire(el); }
    setTimeout(function () {
      var app = el.querySelector('.s-app');
      if (app) { try { app.focus({ preventScroll: true }); } catch (e) {} }
    }, 60);
    return el;
  }

  window.XZGameSnake = { open: openSnake };
})();
