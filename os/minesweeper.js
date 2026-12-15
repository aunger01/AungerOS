// Aunger OS · 小游戏：扫雷
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 左键翻开 / 右键插旗 / 长按插旗 / 点已翻开数字可快速展开（周围旗数等于数字时）；首击必安全。
// 三档难度：初级 9×9 10 雷、中级 12×12 22 雷、高级 16×16 40 雷；最佳用时与上次难度存 localStorage。
(function () {
  if (window.XZGameMine) return;

  var KEY = 'xz.mines.v1';
  var LEVELS = {
    easy: { name: '初级', n: 9, mines: 10, gap: 4, pad: 6, fs: 18, rad: 7 },
    med:  { name: '中级', n: 12, mines: 22, gap: 3, pad: 6, fs: 13, rad: 6 },
    hard: { name: '高级', n: 16, mines: 40, gap: 2, pad: 6, fs: 10, rad: 4 }
  };
  var ORDER = ['easy', 'med', 'hard'];
  var IDX = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

  function pad2(v) { return (v < 10 ? '0' : '') + v; }
  function fmt(sec) {
    sec = Math.max(0, Math.floor(sec));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }

  function html() {
    var lv = ORDER.map(function (k) {
      return '<button type="button" class="m-lv" data-lv="' + k + '">' + LEVELS[k].name + '</button>';
    }).join('');
    return '<div class="g-app m-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand">扫雷</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">剩余</span><b class="m-left-val">10</b></div>' +
          '<div class="g-score"><span class="g-lab">用时</span><b class="m-time-val">00:00</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar m-bar">' +
        '<div class="m-levels" role="group" aria-label="难度">' + lv + '</div>' +
        '<button type="button" class="g-btn g-new m-new">新游戏</button>' +
        '<span class="g-hint">左键翻开 · 右键插旗</span>' +
      '</div>' +
      '<div class="g-board m-board">' +
        '<div class="m-grid" role="grid"></div>' +
        '<div class="g-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
        '</div></div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.g-app');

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

    var gridEl = el.querySelector('.m-grid');
    var leftEl = el.querySelector('.m-left-val');
    var timeEl = el.querySelector('.m-time-val');
    var overEl = el.querySelector('.g-over');
    var overTitle = el.querySelector('.g-over-title');
    var overSub = el.querySelector('.g-over-sub');
    var againBtn = el.querySelector('.g-again');
    var newBtn = el.querySelector('.m-new');
    var lvBtns = [].slice.call(el.querySelectorAll('.m-lv'));

    var levelKey = 'easy', L = LEVELS.easy;
    var n = 0, mine = [], open = [], flag = [], num = [], cellEls = [];
    var state = 'ready', opened = 0, flags = 0;
    var elapsed = 0, timer = 0, tickAt = 0, boomIdx = -1, wrongSet = {}, overTimer = 0;

    function loadStore() {
      var d = { level: 'easy', best: { easy: null, med: null, hard: null } };
      try {
        var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (raw && typeof raw === 'object') {
          if (raw.level && LEVELS[raw.level]) d.level = raw.level;
          if (raw.best && typeof raw.best === 'object') {
            ORDER.forEach(function (k) {
              var v = +raw.best[k];
              if (isFinite(v) && v > 0) d.best[k] = Math.floor(v);
            });
          }
        }
      } catch (e) {}
      return d;
    }
    var store = loadStore();
    levelKey = store.level;
    L = LEVELS[levelKey] || LEVELS.easy;

    function saveStore() {
      try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
    }

    function stopTimer() { if (timer) { clearInterval(timer); timer = 0; } }
    function startTimer() {
      stopTimer();
      tickAt = Date.now();
      timer = setInterval(function () {
        elapsed = (Date.now() - tickAt) / 1000;
        timeEl.textContent = fmt(elapsed);
      }, 250);
    }

    function updateLeft() { leftEl.textContent = String(L.mines - flags); }

    function hideOver() {
      overEl.hidden = true;
      overEl.classList.remove('in', 'win');
    }
    function showOver(isWin) {
      overEl.classList.toggle('win', !!isWin);
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
    }

    function paint(i) {
      var c = cellEls[i];
      if (!c) return;
      var cl = 'm-cell';
      if (open[i]) {
        cl += ' m-open';
        if (mine[i]) cl += ' m-mine';
        else if (num[i] > 0) cl += ' n' + num[i];
      } else if (flag[i]) {
        cl += ' m-flag';
      }
      if (wrongSet[i]) cl += ' m-wrong';
      if (i === boomIdx) cl += ' m-boom';
      c.className = cl;
      c.style.animationDelay = '';
      if (open[i] && !mine[i] && num[i] > 0) c.textContent = String(num[i]);
      else c.textContent = '';
    }

    function placeMines(safeIdx) {
      var sr = Math.floor(safeIdx / n), sc = safeIdx % n;
      var forbidden = {};
      forbidden[safeIdx] = 1;
      for (var k = 0; k < 8; k++) {
        var r = sr + IDX[k][0], c = sc + IDX[k][1];
        if (r >= 0 && r < n && c >= 0 && c < n) forbidden[r * n + c] = 1;
      }
      var pool = [];
      for (var i = 0; i < n * n; i++) if (!forbidden[i]) pool.push(i);
      // 极小盘雷数超出可放位置时，退回只排除首击格
      if (L.mines > pool.length) {
        pool = [];
        for (var j = 0; j < n * n; j++) if (j !== safeIdx) pool.push(j);
      }
      for (var m = 0; m < L.mines && m < pool.length; m++) {
        var t = m + Math.floor(Math.random() * (pool.length - m));
        var tmp = pool[m]; pool[m] = pool[t]; pool[t] = tmp;
        mine[pool[m]] = true;
      }
      for (var x = 0; x < n * n; x++) {
        if (mine[x]) { num[x] = 0; continue; }
        var cnt = 0, xr = Math.floor(x / n), xc = x % n;
        for (var d = 0; d < 8; d++) {
          var nr = xr + IDX[d][0], nc = xc + IDX[d][1];
          if (nr >= 0 && nr < n && nc >= 0 && nc < n && mine[nr * n + nc]) cnt++;
        }
        num[x] = cnt;
      }
    }

    function forEachNb(i, fn) {
      var r = Math.floor(i / n), c = i % n;
      for (var k = 0; k < 8; k++) {
        var nr = r + IDX[k][0], nc = c + IDX[k][1];
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) fn(nr * n + nc);
      }
    }

    function openCell(i) {
      if (state === 'win' || state === 'lose' || open[i] || flag[i]) return;
      if (state === 'ready') {
        placeMines(i);
        state = 'run';
        elapsed = 0;
        timeEl.textContent = '00:00';
        startTimer();
      }
      if (mine[i]) { boom(i); return; }
      var stack = [i], seen = {};
      while (stack.length) {
        var cur = stack.pop();
        if (open[cur] || flag[cur] || seen[cur] || mine[cur]) continue;
        seen[cur] = 1;
        open[cur] = true;
        opened++;
        paint(cur);
        if (num[cur] === 0) forEachNb(cur, function (nb) { if (!open[nb] && !flag[nb]) stack.push(nb); });
      }
      if (opened === n * n - L.mines) win();
    }

    function chord(i) {
      if (state !== 'run' || !open[i] || num[i] <= 0) return;
      var f = 0, hidden = [];
      forEachNb(i, function (nb) {
        if (flag[nb]) f++;
        else if (!open[nb]) hidden.push(nb);
      });
      if (f !== num[i] || !hidden.length) return;
      for (var k = 0; k < hidden.length; k++) {
        if (state !== 'run') break;
        openCell(hidden[k]);
      }
    }

    function toggleFlag(i) {
      if (state === 'win' || state === 'lose' || open[i]) return;
      flag[i] = !flag[i];
      flags += flag[i] ? 1 : -1;
      updateLeft();
      paint(i);
    }

    function boom(i) {
      state = 'lose';
      stopTimer();
      var sec = Math.max(1, Math.ceil((Date.now() - tickAt) / 1000));
      elapsed = sec;
      timeEl.textContent = fmt(sec);
      boomIdx = i;
      wrongSet = {};
      for (var x = 0; x < n * n; x++) {
        if (mine[x] && !flag[x]) open[x] = true;
        if (!mine[x] && flag[x]) wrongSet[x] = 1;
      }
      var wrongN = 0;
      for (var y = 0; y < n * n; y++) {
        if (wrongSet[y]) wrongN++;
        paint(y);
      }
      // 先让雷逐个亮出（错旗标红），稍停片刻再弹结算卡，方便看清旗插得对不对
      var mi = 0;
      for (var z = 0; z < n * n; z++) {
        if (!mine[z] || flag[z]) continue;
        if (cellEls[z]) cellEls[z].style.animationDelay = (mi * 16) + 'ms';
        mi++;
      }
      overTitle.textContent = '踩到雷了';
      overSub.textContent = '用时 ' + fmt(sec) + (flags > 0 ? ' · 旗标对 ' + (flags - wrongN) + ' / 错 ' + wrongN : '，再来一次？');
      clearTimeout(overTimer);
      overTimer = setTimeout(function () {
        overTimer = 0;
        if (!el.isConnected || state !== 'lose') return;
        showOver(false);
      }, 1150);
    }

    function win() {
      state = 'win';
      stopTimer();
      var sec = Math.max(1, Math.ceil((Date.now() - tickAt) / 1000));
      elapsed = sec;
      timeEl.textContent = fmt(sec);
      for (var x = 0; x < n * n; x++) {
        if (mine[x] && !flag[x]) { flag[x] = true; flags++; paint(x); }
      }
      updateLeft();
      var rec = !store.best[levelKey] || sec < store.best[levelKey];
      if (rec) { store.best[levelKey] = sec; saveStore(); }
      overTitle.textContent = '排雷成功！';
      overSub.textContent = '用时 ' + fmt(sec) + (rec ? ' · 新纪录' : ' · 最佳 ' + fmt(store.best[levelKey]));
      showOver(true);
    }

    function newGame() {
      stopTimer();
      clearTimeout(overTimer); overTimer = 0;
      n = L.n;
      var total = n * n;
      mine = new Array(total); open = new Array(total); flag = new Array(total); num = new Array(total);
      for (var i = 0; i < total; i++) { mine[i] = false; open[i] = false; flag[i] = false; num[i] = 0; }
      opened = 0; flags = 0; state = 'ready'; elapsed = 0;
      boomIdx = -1; wrongSet = {};
      timeEl.textContent = '00:00';
      updateLeft();
      hideOver();
      gridEl.style.setProperty('--n', n);
      gridEl.style.setProperty('--gap', L.gap + 'px');
      gridEl.style.setProperty('--pad', L.pad + 'px');
      gridEl.style.setProperty('--fs', L.fs + 'px');
      gridEl.style.setProperty('--rad', L.rad + 'px');
      var out = '';
      for (var j = 0; j < total; j++) out += '<button type="button" class="m-cell" data-i="' + j + '"></button>';
      gridEl.innerHTML = out;
      cellEls = [].slice.call(gridEl.children);
      lvBtns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lv') === levelKey); });
      if (store.level !== levelKey) { store.level = levelKey; saveStore(); }
    }

    // ---------- 输入 ----------
    gridEl.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      var c = e.target.closest('.m-cell');
      if (!c) return;
      toggleFlag(+c.getAttribute('data-i'));
    });

    gridEl.addEventListener('click', function (e) {
      var c = e.target.closest('.m-cell');
      if (!c) return;
      if (lpFired) { lpFired = false; return; }
      var i = +c.getAttribute('data-i');
      if (open[i]) chord(i);
      else openCell(i);
    });

    // 触屏 / 手写笔长按插旗
    var lpTimer = 0, lpIdx = -1, lpFired = false, lpX = 0, lpY = 0;
    function cancelLp() { if (lpTimer) { clearTimeout(lpTimer); lpTimer = 0; } lpIdx = -1; }
    gridEl.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.pointerType === 'mouse') return;
      var c = e.target.closest('.m-cell');
      if (!c) return;
      lpIdx = +c.getAttribute('data-i');
      lpX = e.clientX; lpY = e.clientY; lpFired = false;
      clearTimeout(lpTimer);
      lpTimer = setTimeout(function () {
        lpTimer = 0;
        lpFired = true;
        if (lpIdx >= 0) toggleFlag(lpIdx);
      }, 420);
    });
    gridEl.addEventListener('pointermove', function (e) {
      if (lpTimer && (Math.abs(e.clientX - lpX) > 10 || Math.abs(e.clientY - lpY) > 10)) cancelLp();
    });
    gridEl.addEventListener('pointerup', cancelLp);
    gridEl.addEventListener('pointercancel', cancelLp);
    gridEl.addEventListener('pointerleave', cancelLp);

    lvBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-lv');
        if (!LEVELS[k] || k === levelKey) return;
        levelKey = k;
        L = LEVELS[k];
        store.level = k;
        saveStore();
        newGame();
      });
    });
    newBtn.addEventListener('click', newGame);
    againBtn.addEventListener('click', newGame);

    // 点窗口任意处把焦点收回
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });

    newGame();
  }

  function openMine() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('gmine', '扫雷', html(), { klass: 'app-mines', width: 352, height: 488 });
    if (!el) return null;
    if (!el.__mWired) { el.__mWired = true; wire(el); }
    setTimeout(function () {
      var app = el.querySelector('.g-app');
      if (app) { try { app.focus({ preventScroll: true }); } catch (e) {} }
    }, 60);
    return el;
  }

  window.XZGameMine = { open: openMine };
})();
