// Aunger OS · 小游戏：消消乐（Match-3）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 8×8 六色软糖：点选或按住拖动交换相邻方块，三个连成一线即消除并下落补充，连锁得分翻倍。
// 步数制关卡（每关 24 步、目标 480 起每关 +180，达标立即过关）；无倒计时，慢慢玩。
// 存档 localStorage['xz.match3.v1'] = {lv, best:{关号:最高分}}（桌面命名空间，与手机 .ios.v1 隔离）。
(function () {
  if (window.XZGameMatch3) return;

  var KEY = 'xz.match3.v1';
  var N = 8, T = 6;
  var HINT0 = '点选或拖动交换相邻方块，三个连成一线即消除';
  var GLYPH = [
    '<circle cx="12" cy="12" r="6.6"/>',
    '<path d="M12 3.9l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.8 1-5.7-4.1-4 5.7-.8z"/>',
    '<rect x="6.2" y="6.2" width="11.6" height="11.6" rx="2.6" transform="rotate(45 12 12)"/>',
    '<path d="M12 20.4s-7.4-4.5-7.4-9.8A4.35 4.35 0 0 1 12 7.4a4.35 4.35 0 0 1 7.4 3.2c0 5.3-7.4 9.8-7.4 9.8z"/>',
    '<path d="M12 3.6c3.5 4.2 5.7 7.2 5.7 10.4a5.7 5.7 0 0 1-11.4 0c0-3.2 2.2-6.2 5.7-10.4z"/>',
    '<path d="M12 3.4l7 4.1v8.4l-7 4.1-7-4.1V7.5z"/>'
  ];

  function html() {
    var cells = '';
    for (var i = 0; i < N * N; i++) {
      cells += '<button type="button" class="m3-cell" data-i="' + i + '" aria-label="第 ' + (((i / N) | 0) + 1) + ' 行第 ' + ((i % N) + 1) + ' 列"></button>';
    }
    return '<div class="g-app m3-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand m3-brand">消消乐</div>' +
        '<div class="m3-pills">' +
          '<span class="m3-pill">第 <b class="m3-lv">1</b> 关</span>' +
          '<span class="m3-pill">步数 <b class="m3-moves">24</b></span>' +
          '<span class="m3-pill">得分 <b class="m3-score">0</b></span>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar m3-bar">' +
        '<button type="button" class="g-btn m3-shuffle-btn">重排棋盘</button>' +
        '<button type="button" class="g-btn g-new m3-new">新游戏</button>' +
      '</div>' +
      '<div class="m3-goal"><div class="m3-prog"><i class="m3-prog-in"></i></div><span class="m3-goal-txt">目标 <b class="m3-target">480</b></span></div>' +
      '<div class="m3-meta"><span class="m3-hint">' + HINT0 + '</span><span class="m3-best">最佳 <b>--</b></span></div>' +
      '<div class="m3-board-wrap"><div class="m3-stage">' +
        '<div class="m3-board"><div class="m3-grid">' + cells + '</div></div>' +
        '<div class="g-over m3-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts"><button type="button" class="g-btn g-keep m3-next">下一关</button><button type="button" class="g-btn g-again m3-again">再玩一次</button></div>' +
        '</div></div>' +
      '</div></div>' +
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

    var wrapEl = el.querySelector('.m3-board-wrap'), gridEl = el.querySelector('.m3-grid');
    var cellEls = [].slice.call(el.querySelectorAll('.m3-cell'));
    var lvEl = el.querySelector('.m3-lv'), movesEl = el.querySelector('.m3-moves'), scoreEl = el.querySelector('.m3-score');
    var targetEl = el.querySelector('.m3-target'), barIn = el.querySelector('.m3-prog-in'), bestEl = el.querySelector('.m3-best b');
    var hintEl = el.querySelector('.m3-hint');
    var overlay = el.querySelector('.m3-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var nextBtn = el.querySelector('.m3-next'), againBtn = el.querySelector('.m3-again');
    var shuffleBtn = el.querySelector('.m3-shuffle-btn'), newBtn = el.querySelector('.m3-new');

    var grid = [], lv = 1, best = {}, score = 0, movesLeft = 24, target = 480;
    var sel = -1, busy = false, over = false;
    var gen = 0, timers = [], hintTimer = 0, dragT = 0, dnI = -1, dnX = 0, dnY = 0;

    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function idx(r, c) { return r * N + c; }
    function rnd() { return Math.floor(Math.random() * T); }
    function movesFor() { return 24; }
    function targetFor(l) { return 480 + (l - 1) * 180; }

    // ---------- 棋盘自适应：8×8 方阵，格径取可用宽高的较小者，范围 26~56px ----------
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var M = 4;
      var s = Math.floor(Math.min((w - 2 * M) / N, (h - 2 * M) / N));
      if (s < 26) s = 26;
      if (s > 56) s = 56;
      app.style.setProperty('--m3-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 存储 ----------
    function readSave() {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        return { lv: Math.max(1, o.lv | 0 || 1), best: (o.best && typeof o.best === 'object') ? o.best : {} };
      } catch (e) { return { lv: 1, best: {} }; }
    }
    function writeSave() {
      try { localStorage.setItem(KEY, JSON.stringify({ lv: lv, best: best })); } catch (e) {}
    }

    // ---------- 计时器（重开/新关时统一清掉，旧回调凭 gen 失效） ----------
    function later(fn, ms) {
      var g0 = gen;
      var id = setTimeout(function () { if (g0 === gen) fn(); }, ms);
      timers.push(id);
    }
    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
      gen++;
    }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        hintEl.classList.remove('hot');
        if (!over) hintEl.textContent = HINT0;
      }, 1300);
    }

    // ---------- 规则：三连检测 / 重排 / 死局判定 ----------
    function findMatches(g) {
      var hit = {}, r, c, k, run, x;
      for (r = 0; r < N; r++) {
        for (c = 0; c < N;) {
          k = g[idx(r, c)];
          run = c + 1;
          while (run < N && g[idx(r, run)] === k) run++;
          if (run - c >= 3) for (x = c; x < run; x++) hit[idx(r, x)] = 1;
          c = run;
        }
      }
      for (c = 0; c < N; c++) {
        for (r = 0; r < N;) {
          k = g[idx(r, c)];
          run = r + 1;
          while (run < N && g[idx(run, c)] === k) run++;
          if (run - r >= 3) for (x = r; x < run; x++) hit[idx(x, c)] = 1;
          r = run;
        }
      }
      return hit;
    }
    function hasHit(h) { for (var k in h) if (h[k]) return true; return false; }
    function swapAt(g, a, b) { var t = g[a]; g[a] = g[b]; g[b] = t; }
    // 是否还有能带来消除的一步（横向/纵向相邻逐对试换）
    function hasMove(g) {
      for (var r = 0; r < N; r++) {
        for (var c = 0; c < N; c++) {
          var i = idx(r, c);
          if (c + 1 < N) {
            swapAt(g, i, i + 1);
            var a = hasHit(findMatches(g));
            swapAt(g, i, i + 1);
            if (a) return true;
          }
          if (r + 1 < N) {
            swapAt(g, i, i + N);
            var b = hasHit(findMatches(g));
            swapAt(g, i, i + N);
            if (b) return true;
          }
        }
      }
      return false;
    }
    // 开局盘面：逐格随机，避开横/纵已有两连的色；生成后必须无现成三连且存在可行步
    function buildBoard() {
      var g = new Array(N * N);
      for (var tries = 0; tries < 80; tries++) {
        for (var r = 0; r < N; r++) {
          for (var c = 0; c < N; c++) {
            var t, k = 0, bad;
            do {
              t = rnd(); bad = false;
              if (c >= 2 && g[idx(r, c - 1)] === t && g[idx(r, c - 2)] === t) bad = true;
              if (r >= 2 && g[idx(r - 1, c)] === t && g[idx(r - 2, c)] === t) bad = true;
            } while (bad && ++k < 40);
            g[idx(r, c)] = t;
          }
        }
        if (!hasHit(findMatches(g)) && hasMove(g)) return g;
      }
      return g;
    }
    // 洗牌：保留现有方块种类分布，重排到无三连且有步可走
    function shuffleBoard() {
      var vals = grid.slice(), ok = false, t, i, j, tmp;
      for (t = 0; t < 80 && !ok; t++) {
        for (i = vals.length - 1; i > 0; i--) {
          j = Math.floor(Math.random() * (i + 1));
          tmp = vals[i]; vals[i] = vals[j]; vals[j] = tmp;
        }
        ok = !hasHit(findMatches(vals)) && hasMove(vals);
      }
      grid = ok ? vals : buildBoard();
      for (i = 0; i < N * N; i++) {
        paintCell(i);
        cellEls[i].classList.add('in');
      }
      later(function () {
        for (var k = 0; k < N * N; k++) cellEls[k].classList.remove('in');
      }, 210);
    }

    // ---------- 绘制 ----------
    function paintCell(i) {
      var ce = cellEls[i], v = grid[i];
      ce.classList.toggle('sel', i === sel);
      ce.innerHTML = (v == null) ? '' : '<span class="m3-t c' + v + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + GLYPH[v] + '</svg></span>';
    }
    function paintAll() { for (var i = 0; i < N * N; i++) paintCell(i); }
    function selectCell(i) {
      var prev = sel;
      sel = i;
      if (prev >= 0 && prev !== i) paintCell(prev);
      if (i >= 0) paintCell(i);
    }
    function updateTop() {
      lvEl.textContent = lv;
      movesEl.textContent = movesLeft;
      scoreEl.textContent = fmt(score);
      targetEl.textContent = fmt(target);
      barIn.style.width = Math.min(100, Math.round(score / target * 100)) + '%';
      app.classList.toggle('done', score >= target);
      bestEl.textContent = best[lv] ? fmt(best[lv]) : '--';
    }

    // ---------- 回合流程：交换 → 消除 → 下落补充 → 连锁 ----------
    function trySwap(a, b) {
      if (busy || over) return;
      busy = true;
      selectCell(-1);
      swapAt(grid, a, b);
      paintCell(a); paintCell(b);
      cellEls[a].classList.add('swap'); cellEls[b].classList.add('swap');
      if (!hasHit(findMatches(grid))) {
        // 无效交换：换回并轻抖两格提示
        later(function () {
          swapAt(grid, a, b);
          cellEls[a].classList.remove('swap'); cellEls[b].classList.remove('swap');
          paintCell(a); paintCell(b);
          cellEls[a].classList.add('shake'); cellEls[b].classList.add('shake');
          flashHint('这两个换不出三连，换一对试试');
          later(function () {
            cellEls[a].classList.remove('shake'); cellEls[b].classList.remove('shake');
            busy = false;
          }, 230);
        }, 160);
        return;
      }
      movesLeft--;
      updateTop();
      later(function () {
        cellEls[a].classList.remove('swap'); cellEls[b].classList.remove('swap');
        resolve(1);
      }, 150);
    }
    function resolve(combo) {
      var hit = findMatches(grid);
      if (!hasHit(hit)) { afterResolve(); return; }
      var n = 0, i;
      for (i = 0; i < N * N; i++) if (hit[i]) { n++; cellEls[i].classList.add('pop'); }
      var gain = n * 10 * combo;
      score += gain;
      flashHint(combo > 1 ? ('连锁 ×' + combo + '  +' + gain) : ('消除 ' + n + ' 个  +' + gain));
      updateTop();
      later(function () {
        for (i = 0; i < N * N; i++) if (hit[i]) cellEls[i].classList.remove('pop');
        dropAndFill(hit);
        later(function () { resolve(combo + 1); }, 200);
      }, 190);
    }
    function dropAndFill(hit) {
      var moved = {}, c, r, w, k;
      for (k in hit) grid[+k] = null;
      for (c = 0; c < N; c++) {
        w = N - 1;
        for (r = N - 1; r >= 0; r--) {
          var i = idx(r, c);
          if (grid[i] == null) continue;
          if (w !== r) {
            grid[idx(w, c)] = grid[i];
            grid[i] = null;
            moved[idx(w, c)] = 1;
          }
          w--;
        }
        for (; w >= 0; w--) { grid[idx(w, c)] = rnd(); moved[idx(w, c)] = 1; }
      }
      for (k in moved) {
        var ci = +k;
        paintCell(ci);
        cellEls[ci].classList.add('in');
      }
      later(function () {
        for (var kk in moved) cellEls[+kk].classList.remove('in');
      }, 210);
    }
    function afterResolve() {
      busy = false;
      // 达标即本关结束，立即结算过关（不再让玩家把剩余步数继续消完）；步数用完仍未达标才算失败
      if (score >= target) { settle(); return; }
      if (movesLeft <= 0) { settle(); return; }
      if (!hasMove(grid)) {
        flashHint('没有可消除的步了，已自动重排');
        shuffleBoard();
      }
    }
    function settle() {
      over = true;
      var win = score >= target;
      var prev = best[lv] || 0;
      var isNew = score > prev;
      if (isNew) { best[lv] = score; }
      writeSave();
      overlay.classList.remove('win', 'lose', 'in');
      overlay.classList.add(win ? 'win' : 'lose');
      overTitle.className = 'g-over-title ' + (win ? 'm3-win' : 'm3-lose');
      overTitle.textContent = win ? '过关！' : '差一点…';
      overSub.textContent = win
        ? ('得分 ' + fmt(score) + ' · 目标 ' + fmt(target) + (isNew ? ' · 新纪录' : ''))
        : ('得分 ' + fmt(score) + '，还差 ' + fmt(target - score) + ' 分');
      nextBtn.hidden = !win;
      againBtn.textContent = win ? '再玩一次' : '再来一次';
      shuffleBtn.disabled = true;
      overlay.hidden = false;
      void overlay.offsetWidth;
      overlay.classList.add('in');
      hintEl.textContent = win ? '过关啦，点「下一关」继续' : '步数用完啦，点「再来一次」';
      updateTop();
    }

    function startLevel(l) {
      clearTimers();
      clearTimeout(hintTimer);
      lv = Math.max(1, l | 0);
      target = targetFor(lv);
      movesLeft = movesFor();
      score = 0; sel = -1; busy = false; over = false;
      overlay.hidden = true;
      overlay.className = 'g-over m3-over';
      shuffleBtn.disabled = false;
      hintEl.textContent = HINT0;
      hintEl.classList.remove('hot');
      app.classList.remove('done');
      grid = buildBoard();
      for (var k = 0; k < N * N; k++) cellEls[k].className = 'm3-cell';
      paintAll();
      writeSave();
      updateTop();
      measure();
    }

    // ---------- 交互：点选两格 / 按住拖动交换 ----------
    gridEl.addEventListener('click', function (e) {
      if (Date.now() - dragT < 380) return;   // 刚拖完，忽略随之而来的合成点击
      var ce = e.target.closest('.m3-cell');
      if (!ce || busy || over) return;
      var i = +ce.getAttribute('data-i');
      if (sel < 0) { selectCell(i); return; }
      if (sel === i) { selectCell(-1); return; }
      var sr = (sel / N) | 0, sc = sel % N, r = (i / N) | 0, c = i % N;
      if (Math.abs(sr - r) + Math.abs(sc - c) === 1) {
        var from = sel;
        selectCell(-1);
        trySwap(from, i);
      } else {
        selectCell(i);
      }
    });
    gridEl.addEventListener('pointerdown', function (e) {
      if (busy || over || (e.pointerType === 'mouse' && e.button !== 0)) { dnI = -1; return; }
      var ce = e.target.closest('.m3-cell');
      if (!ce) { dnI = -1; return; }
      dnI = +ce.getAttribute('data-i');
      dnX = e.clientX; dnY = e.clientY;
    });
    gridEl.addEventListener('pointerup', function (e) {
      var i = dnI; dnI = -1;
      if (i < 0 || busy || over) return;
      var dx = e.clientX - dnX, dy = e.clientY - dnY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;   // 移动太小按点击处理
      var r = (i / N) | 0, c = i % N;
      if (Math.abs(dx) > Math.abs(dy)) c += dx > 0 ? 1 : -1;
      else r += dy > 0 ? 1 : -1;
      if (r < 0 || r >= N || c < 0 || c >= N) return;
      dragT = Date.now();
      selectCell(-1);
      trySwap(i, idx(r, c));
    });
    gridEl.addEventListener('pointercancel', function () { dnI = -1; });

    shuffleBtn.addEventListener('click', function () {
      if (busy || over) return;
      selectCell(-1);
      shuffleBoard();
      flashHint('已重排棋盘');
    });
    newBtn.addEventListener('click', function () {
      startLevel(lv);
      flashHint('新的一局，慢慢来');
    });
    nextBtn.addEventListener('click', function () {
      if (!over) return;
      startLevel(lv + 1);
    });
    againBtn.addEventListener('click', function () {
      if (!over) return;
      startLevel(lv);
    });

    var sv = readSave();
    lv = sv.lv; best = sv.best || {};
    startLevel(lv);
  }

  function openMatch3() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('match3', '消消乐', html(), { klass: 'app-match3', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    return el;
  }

  window.XZGameMatch3 = { open: openMatch3 };
})();
