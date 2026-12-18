// Aunger OS · 小游戏：连连看（Lianliankan）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 8 关：1~5 关棋盘从 8×6 涨到 10×8、图案 6→10 种，6~8 关保持 10×8 加码到 11~12 种（与手机端同一份 llkSpec）。
// 鼠标点两张相同图案，连线拐弯不超过 2 次（可绕盘外一圈）即可消掉；右键取消选中。
// 提示（闪烁一对可连的）/ 重排（打乱剩余图案）/ 重开本关 / 下拉选关 1~8 / 过关遮罩；无解时自动重排。
// 进度存 localStorage['xz.lianlian.v1'] = {lv, cleared}，关窗重开续玩（桌面命名空间，与手机 .ios.v1 隔离）。
(function () {
  if (window.XZGameLianlian) return;

  var KEY = 'xz.lianlian.v1';
  var HINT0 = '点两张相同图案，拐弯 ≤2 次即可连掉';
  var MAX_LV = 8;

  var LLK_TILES = ['🍎', '🍊', '🍋', '🍇', '🍉', '🍓', '🍑', '🍒', '🥝', '🍍', '🥥', '🍌'];
  function llkSpec(l) {
    var n = Math.max(1, l | 0);
    var cfg = [
      { rows: 8, cols: 6, kinds: 6 },    // 48 张 · 24 对
      { rows: 8, cols: 7, kinds: 7 },    // 56 张 · 28 对
      { rows: 8, cols: 8, kinds: 8 },    // 64 张 · 32 对
      { rows: 9, cols: 8, kinds: 9 },    // 72 张 · 36 对
      { rows: 10, cols: 8, kinds: 10 }   // 80 张 · 40 对（之后保持 8×10，图案种类逐步加到 12）
    ];
    if (n <= cfg.length) return cfg[n - 1];
    return { rows: 10, cols: 8, kinds: Math.min(12, 11 + Math.floor((n - 6) / 2)) };
  }
  var LlkEngine = (function () {
    // 盘面用 (rows+2)×(cols+2) 的「环」表示：最外一圈恒为空（-1），连线可以绕出盘外；内部 1..rows / 1..cols 放图案编号 0..kinds-1
    var GAP = 0.32;   // 绕盘外路线离棋盘边缘的偏移量（单位：格）
    function makeGrid(rows, cols) {
      var W = cols + 2, H = rows + 2, g = new Array(W * H);
      for (var i = 0; i < g.length; i++) g[i] = -1;
      return g;
    }
    function shuffleArr(a, rnd) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1)), t = a[i];
        a[i] = a[j]; a[j] = t;
      }
    }
    // 同行/同列两点之间（不含两端）是否全是空格
    function segClear(g, W, r1, c1, r2, c2) {
      var i;
      if (r1 === r2) {
        var a = Math.min(c1, c2), b = Math.max(c1, c2);
        for (i = a + 1; i < b; i++) if (g[r1 * W + i] >= 0) return false;
        return true;
      }
      if (c1 === c2) {
        var x = Math.min(r1, r2), y = Math.max(r1, r2);
        for (i = x + 1; i < y; i++) if (g[i * W + c1] >= 0) return false;
        return true;
      }
      return false;
    }
    // 0 或 1 个拐点的路线：返回折点数组 [[r,c],...]（含首尾），连不上返回 null
    function route1(g, W, r1, c1, r2, c2) {
      if (r1 === r2 && c1 === c2) return null;
      if (r1 === r2 && segClear(g, W, r1, c1, r2, c2)) return [[r1, c1], [r2, c2]];
      if (c1 === c2 && segClear(g, W, r1, c1, r2, c2)) return [[r1, c1], [r2, c2]];
      if (r1 !== r2 && c1 !== c2) {
        if (g[r1 * W + c2] < 0 && segClear(g, W, r1, c1, r1, c2) && segClear(g, W, r1, c2, r2, c2)) return [[r1, c1], [r1, c2], [r2, c2]];
        if (g[r2 * W + c1] < 0 && segClear(g, W, r1, c1, r2, c1) && segClear(g, W, r2, c1, r2, c2)) return [[r1, c1], [r2, c1], [r2, c2]];
      }
      return null;
    }
    // 两格之间能否连上（同种图案、≤2 个拐点、可绕盘外一圈）；返回起点→拐点→终点的坐标数组，否则 null
    function findPath(g, rows, cols, r1, c1, r2, c2) {
      if (r1 === r2 && c1 === c2) return null;
      var W = cols + 2;
      var va = g[r1 * W + c1], vb = g[r2 * W + c2];
      if (va < 0 || vb < 0 || va !== vb) return null;
      var p = route1(g, W, r1, c1, r2, c2);
      if (p) return p;
      var c, r, sub;
      // 第一段在 a 所在行横着走到空格 p，再由 p 用 ≤1 拐点连到 b（合计 ≤2 拐点）
      for (c = 0; c <= cols + 1; c++) {
        if (c === c1 || g[r1 * W + c] >= 0) continue;
        if (!segClear(g, W, r1, c1, r1, c)) continue;
        sub = route1(g, W, r1, c, r2, c2);
        if (sub) return [[r1, c1]].concat(sub);
      }
      // 第一段在 a 所在列竖着走到空格 p
      for (r = 0; r <= rows + 1; r++) {
        if (r === r1 || g[r * W + c1] >= 0) continue;
        if (!segClear(g, W, r1, c1, r, c1)) continue;
        sub = route1(g, W, r, c1, r2, c2);
        if (sub) return [[r1, c1]].concat(sub);
      }
      return null;
    }
    // 全盘找一对可连的同种图案：{a:{r,c}, b:{r,c}, path} 或 null
    function findPair(g, rows, cols) {
      var W = cols + 2, r, c, i, j, p, list = [];
      for (r = 1; r <= rows; r++) {
        for (c = 1; c <= cols; c++) {
          if (g[r * W + c] >= 0) list.push({ r: r, c: c, v: g[r * W + c] });
        }
      }
      for (i = 0; i < list.length; i++) {
        for (j = i + 1; j < list.length; j++) {
          if (list[i].v !== list[j].v) continue;
          p = findPath(g, rows, cols, list[i].r, list[i].c, list[j].r, list[j].c);
          if (p) return { a: { r: list[i].r, c: list[i].c }, b: { r: list[j].r, c: list[j].c }, path: p };
        }
      }
      return null;
    }
    // 开局：每种图案成对放入，洗匀后要求至少有一对可连
    function makeBoard(rows, cols, kinds, rnd) {
      rnd = rnd || Math.random;
      var W = cols + 2, pairs = (rows * cols) / 2, pool = [], p, t, r, c, g;
      for (p = 0; p < pairs; p++) { var k = p % kinds; pool.push(k, k); }
      for (t = 0; t < 80; t++) {
        shuffleArr(pool, rnd);
        g = makeGrid(rows, cols);
        for (r = 1; r <= rows; r++) for (c = 1; c <= cols; c++) g[r * W + c] = pool[(r - 1) * cols + (c - 1)];
        if (findPair(g, rows, cols)) return g;
      }
      return g;
    }
    // 重排剩余图案（位置不变、只换图案），要求重排后至少有一对可连；成功返回 true，全失败（极少）返回 false 并还原
    function shuffleTiles(g, rows, cols, rnd) {
      rnd = rnd || Math.random;
      var W = cols + 2, pos = [], vals = [], r, c, t, i, j;
      for (r = 1; r <= rows; r++) for (c = 1; c <= cols; c++) {
        if (g[r * W + c] >= 0) { pos.push(r * W + c); vals.push(g[r * W + c]); }
      }
      if (vals.length < 2) return false;
      var saved = vals.slice();
      for (t = 0; t < 120; t++) {
        shuffleArr(vals, rnd);
        for (i = 0; i < pos.length; i++) g[pos[i]] = vals[i];
        if (findPair(g, rows, cols)) return true;
      }
      for (j = 0; j < pos.length; j++) g[pos[j]] = saved[j];
      return false;
    }
    return { GAP: GAP, makeGrid: makeGrid, makeBoard: makeBoard, findPath: findPath, findPair: findPair, shuffleTiles: shuffleTiles };
  })();

  function html() {
    var i, opts = '';
    for (i = 1; i <= MAX_LV; i++) opts += '<option value="' + i + '">第 ' + i + ' 关</option>';
    return '<div class="g-app llk-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand llk-brand">连连看</div>' +
        '<div class="llk-pills">' +
          '<span class="llk-pill">第 <b class="llk-lv">1</b> 关</span>' +
          '<span class="llk-pill">剩余 <b class="llk-left">0</b> 对</span>' +
          '<span class="llk-pill">已连 <b class="llk-done">0</b> 对</span>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar llk-bar">' +
        '<button type="button" class="g-btn llk-hint-btn">提示</button>' +
        '<button type="button" class="g-btn llk-shuf-btn">重排</button>' +
        '<button type="button" class="g-btn g-new llk-new">重开本关</button>' +
        '<select class="llk-sel" aria-label="选择关卡" title="选择关卡">' + opts + '</select>' +
      '</div>' +
      '<div class="llk-meta"><span class="llk-hint">' + HINT0 + '</span><span class="llk-total">共 <b class="llk-tnum">0</b> 对</span></div>' +
      '<div class="llk-board-wrap"><div class="llk-stage">' +
        '<div class="llk-board"><div class="llk-grid"></div></div>' +
        '<svg class="llk-lines" aria-hidden="true"></svg>' +
      '</div>' +
        '<div class="g-over llk-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts"><button type="button" class="g-btn llk-next">下一关</button><button type="button" class="g-btn llk-again">再玩一次</button></div>' +
        '</div></div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var GAP = LlkEngine.GAP;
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

    var wrapEl = el.querySelector('.llk-board-wrap');
    var gridEl = el.querySelector('.llk-grid'), svgEl = el.querySelector('.llk-lines');
    var lvEl = el.querySelector('.llk-lv'), leftEl = el.querySelector('.llk-left'), doneEl = el.querySelector('.llk-done'), tnumEl = el.querySelector('.llk-tnum');
    var hintEl = el.querySelector('.llk-hint'), selEl = el.querySelector('.llk-sel');
    var overlay = el.querySelector('.llk-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var nextBtn = el.querySelector('.llk-next'), againBtn = el.querySelector('.llk-again');
    var hintBtn = el.querySelector('.llk-hint-btn'), shufBtn = el.querySelector('.llk-shuf-btn'), newBtn = el.querySelector('.llk-new');

    var lv = 1, savedLv = 1, cleared = 0, rows = 8, cols = 6, kinds = 6, W = 10;
    var g = null, pairsTotal = 0, pairsLeft = 0;
    var sel = null;            // 已选中的内层坐标 {r,c}
    var cells = [];            // 环坐标 → 按钮元素（cells[r*W+c]）
    var busy = false, over = false;
    var gen = 0, timers = [], hintTimer = 0, tipTimer = 0;

    // ---------- 存储 ----------
    function readSave() {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        var n = o.lv | 0;
        if (n < 1 || n > MAX_LV) n = 1;
        return { lv: n, cleared: Math.max(0, Math.min(MAX_LV, o.cleared | 0 || 0)) };
      } catch (e) { return { lv: 1, cleared: 0 }; }
    }
    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify({ lv: savedLv, cleared: cleared })); } catch (e) {}
    }

    // ---------- 计时器（重开/换关时统一清掉，旧回调凭 gen 失效） ----------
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
      }, 1800);
    }

    // ---------- 棋盘自适应：格径取可用宽高的较小者，范围 24~58px ----------
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var s = Math.floor(Math.min(w / (cols + 2 * GAP), h / (rows + 2 * GAP)));
      if (s < 24) s = 24;
      if (s > 58) s = 58;
      app.style.setProperty('--llk-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 建盘 ----------
    function buildDom() {
      gridEl.innerHTML = '';
      gridEl.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
      gridEl.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)';
      cells = new Array(W * (rows + 2));
      var frag = document.createDocumentFragment();
      for (var r = 1; r <= rows; r++) {
        for (var c = 1; c <= cols; c++) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'llk-cell';
          b.setAttribute('data-r', r); b.setAttribute('data-c', c);
          b.setAttribute('aria-label', '第 ' + r + ' 行第 ' + c + ' 列');
          b.innerHTML = '<span class="llk-t"></span>';
          cells[r * W + c] = b;
          frag.appendChild(b);
        }
      }
      gridEl.appendChild(frag);
      svgEl.setAttribute('viewBox', (-GAP) + ' ' + (-GAP) + ' ' + (cols + 2 * GAP) + ' ' + (rows + 2 * GAP));
      svgEl.innerHTML = '';
    }
    function labelSel() {
      for (var i = 0; i < selEl.options.length; i++) {
        var n = i + 1;
        selEl.options[i].text = (n <= cleared ? '✓ ' : '') + '第 ' + n + ' 关';
      }
    }
    function updateTop() {
      lvEl.textContent = lv;
      leftEl.textContent = pairsLeft;
      doneEl.textContent = pairsTotal - pairsLeft;
      tnumEl.textContent = pairsTotal;
      labelSel();
      selEl.value = String(lv);
    }

    // ---------- 选中 / 提示高亮 ----------
    function clearSel() {
      if (sel) {
        var b = cells[sel.r * W + sel.c];
        if (b) b.classList.remove('sel');
      }
      sel = null;
    }
    function setSel(p) {
      clearSel();
      if (p) {
        sel = p;
        var b = cells[p.r * W + p.c];
        if (b) b.classList.add('sel');
      }
    }
    function clearTips() {
      clearTimeout(tipTimer);
      var t = gridEl.querySelectorAll('.llk-cell.tip');
      for (var i = 0; i < t.length; i++) t[i].classList.remove('tip');
    }

    // ---------- 连线 ----------
    // 环坐标 → 连线坐标（单位：格；棋盘内格心在 c-0.5，最外圈绕行线在 -GAP / cols+GAP）
    function pxOf(c) { return c === 0 ? -GAP : c === cols + 1 ? cols + GAP : c - 0.5; }
    function pyOf(r) { return r === 0 ? -GAP : r === rows + 1 ? rows + GAP : r - 0.5; }
    function drawPath(path) {
      var pts = [];
      for (var i = 0; i < path.length; i++) pts.push(pxOf(path[i][1]) + ',' + pyOf(path[i][0]));
      svgEl.innerHTML = '<polyline class="llk-line" pathLength="1" points="' + pts.join(' ') + '"/>';
    }

    // ---------- 消除一对 ----------
    function onMatch(r1, c1, r2, c2, path) {
      var ia = r1 * W + c1, ib = r2 * W + c2;
      var ba = cells[ia], bb = cells[ib];
      g[ia] = -1; g[ib] = -1;
      pairsLeft--;
      setSel(null);
      busy = true;
      drawPath(path);
      updateTop();
      later(function () {
        if (ba) ba.classList.add('pop');
        if (bb) bb.classList.add('pop');
      }, 190);
      later(function () {
        svgEl.innerHTML = '';
        busy = false;
        afterMatch();
      }, 470);
    }
    function afterMatch() {
      if (pairsLeft <= 0) { settleWin(); return; }
      if (!LlkEngine.findPair(g, rows, cols)) {
        doShuffle();
        flashHint('没有能连的图案了，已自动重排');
      }
    }
    function doShuffle() {
      clearSel();
      clearTips();
      LlkEngine.shuffleTiles(g, rows, cols, Math.random);
      var r, c, i, b, k;
      for (r = 1; r <= rows; r++) {
        for (c = 1; c <= cols; c++) {
          i = r * W + c; b = cells[i];
          if (!b || g[i] < 0) continue;
          b.firstChild.textContent = LLK_TILES[g[i]];
          b.classList.remove('sel', 'shake', 'tip');
          b.classList.add('in');
        }
      }
      later(function () {
        var ins = gridEl.querySelectorAll('.llk-cell.in');
        for (k = 0; k < ins.length; k++) ins[k].classList.remove('in');
      }, 260);
    }

    // ---------- 过关 ----------
    function settleWin() {
      over = true; busy = false;
      cleared = Math.max(cleared, lv);
      var last = lv >= MAX_LV;
      savedLv = last ? 1 : Math.max(savedLv, lv + 1);
      persist();
      overTitle.textContent = last ? '全部通关！' : '过关！';
      overSub.textContent = '第 ' + lv + ' 关 · 一共连了 ' + pairsTotal + ' 对 · ' + kinds + ' 种图案' + (last ? '，八关全部走完，可以从头再玩' : '');
      nextBtn.textContent = last ? '从头再玩' : '下一关';
      overlay.className = 'g-over llk-over win in';
      overlay.hidden = false;
      hintBtn.disabled = true; shufBtn.disabled = true;
      hintEl.classList.remove('hot');
      hintEl.textContent = last ? '全部通关啦，可以点「从头再玩」' : '过关啦，点「下一关」继续';
      updateTop();
    }

    function startLevel(l) {
      clearTimers();
      clearTimeout(hintTimer);
      clearTimeout(tipTimer);
      lv = Math.max(1, Math.min(MAX_LV, l | 0 || 1));
      savedLv = lv;                      // 下拉选关/下一关/重开都记进度，关窗重开从这里续
      var spec = llkSpec(lv);
      rows = spec.rows; cols = spec.cols; kinds = spec.kinds; W = cols + 2;
      pairsTotal = (rows * cols) / 2; pairsLeft = pairsTotal;
      sel = null; busy = false; over = false;
      g = LlkEngine.makeBoard(rows, cols, kinds, Math.random);
      app.style.setProperty('--llk-cols', cols);
      app.style.setProperty('--llk-rows', rows);
      overlay.hidden = true; overlay.className = 'g-over llk-over';
      hintBtn.disabled = false; shufBtn.disabled = false;
      hintEl.textContent = HINT0; hintEl.classList.remove('hot');
      buildDom();
      for (var r = 1; r <= rows; r++) {
        for (var c = 1; c <= cols; c++) {
          var b = cells[r * W + c];
          b.firstChild.textContent = LLK_TILES[g[r * W + c]];
          b.classList.add('in');
        }
      }
      later(function () {
        var ins = gridEl.querySelectorAll('.llk-cell.in');
        for (var i = 0; i < ins.length; i++) ins[i].classList.remove('in');
      }, 300);
      updateTop();
      measure();
      persist();
    }

    // ---------- 交互：点两张相同的图案 ----------
    gridEl.addEventListener('click', function (e) {
      if (busy || over) return;
      var b = e.target.closest('.llk-cell');
      if (!b) return;
      var r = +b.getAttribute('data-r'), c = +b.getAttribute('data-c');
      var i = r * W + c;
      if (!(g[i] >= 0)) return;
      if (!sel) { setSel({ r: r, c: c }); return; }
      if (sel.r === r && sel.c === c) { clearSel(); return; }
      var ia = sel.r * W + sel.c;
      if (g[ia] !== g[i]) { setSel({ r: r, c: c }); return; }   // 不同图案：改选新点的这张
      var path = LlkEngine.findPath(g, rows, cols, sel.r, sel.c, r, c);
      if (!path) {
        // 同种图案但被挡住：两张一起轻抖，保留原选中，让玩家换一张搭档再试
        var ba = cells[ia];
        b.classList.add('shake'); if (ba) ba.classList.add('shake');
        flashHint('这两张连不上，换一条路试试');
        later(function () {
          b.classList.remove('shake'); if (ba) ba.classList.remove('shake');
        }, 340);
        return;
      }
      clearTips();
      onMatch(sel.r, sel.c, r, c, path);
    });
    // 右键：取消当前选中
    gridEl.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      if (busy || over) return;
      if (sel) { clearSel(); flashHint('已取消选中'); }
    });

    hintBtn.addEventListener('click', function () {
      if (busy || over) return;
      clearTips();
      var pr = LlkEngine.findPair(g, rows, cols);
      if (!pr) { doShuffle(); flashHint('没有能连的图案了，已自动重排'); return; }
      var ba = cells[pr.a.r * W + pr.a.c], bb = cells[pr.b.r * W + pr.b.c];
      if (ba) ba.classList.add('tip');
      if (bb) bb.classList.add('tip');
      flashHint('试试发光的这两张');
      tipTimer = setTimeout(function () { clearTips(); }, 2200);
    });
    shufBtn.addEventListener('click', function () {
      if (busy || over) return;
      doShuffle();
      flashHint('已重排剩下的图案');
    });
    newBtn.addEventListener('click', function () {
      startLevel(lv);
      flashHint('重新开始本关，慢慢来');
    });
    nextBtn.addEventListener('click', function () {
      if (!over) return;
      startLevel(lv >= MAX_LV ? 1 : lv + 1);
    });
    againBtn.addEventListener('click', function () {
      if (!over) return;
      startLevel(lv);
    });
    selEl.addEventListener('change', function () {
      startLevel(+selEl.value);
    });

    var sv = readSave();
    savedLv = sv.lv; cleared = sv.cleared;
    startLevel(savedLv);
  }

  function openLianlian() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('lianlian', '连连看', html(), { klass: 'app-lianlian', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    return el;
  }

  window.XZGameLianlian = { open: openLianlian };
})();
