// Aunger OS · 小游戏：围住小猫（cat-trap 玩法）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 11×11 错位六边形点阵（odd-r）：小猫初始居中，点空格放障碍。
// 每落一子，小猫朝逃生路线走一步；猫逃到棋盘边缘 = 玩家输，切断猫到所有边缘的路 = 玩家赢。
// 四档难度（初始障碍 12/10/7/5 + 猫的 AI 逐级变强：随机 / 目标导向 / 增强目标 / 迭代加深搜索）。
// 状态存 localStorage['xz.catchcat.v1']，关窗重开续玩。
(function () {
  if (window.XZGameCatchCat) return;

  var KEY = 'xz.catchcat.v1';
  var N = 11;
  var INF = 1e9;
  var DIR_EVEN = [[-1, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
  var DIR_ODD = [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]];
  var DIFFS = [
    { key: 'easy', name: '简单', blocks: 12, mode: 'random' },
    { key: 'normal', name: '普通', blocks: 10, mode: 'goal' },
    { key: 'hard', name: '困难', blocks: 7, mode: 'goal+' },
    { key: 'hell', name: '地狱', blocks: 5, mode: 'hell' }
  ];

  var CAT_SVG = '<svg class="cc-cat-svg" viewBox="0 0 64 64" aria-hidden="true">' +
    '<g fill="#161a24">' +
      '<path class="cc-tail" d="M39 52 C48 53 52 47 51 39 C50 33 46 29 48 23" fill="none" stroke="#161a24" stroke-width="5.5" stroke-linecap="round"/>' +
      '<path d="M32 28 C40 30 44 39 43 47 C42 55 37 59 30 59 C23 59 18 55 18 47 C18 39 23 31 32 28 Z"/>' +
      '<ellipse cx="28" cy="21" rx="11.5" ry="10"/>' +
      '<path d="M18 16 L16.5 4.5 L27 12.5 Z"/>' +
      '<path d="M38 16 L41.5 4.5 L31 12.5 Z"/>' +
    '</g>' +
  '</svg>';

  var WIN_LINES = [
    '你把小猫围住了：逃生路径归零。',
    '漂亮！这波是六边形围捕。',
    '小猫：我不服，但我确实没路了。',
    '胜利！你成功把它逼进了死胡同。'
  ];
  var LOSE_LINES = [
    '它跑到边缘了：溜之大吉。',
    '小猫：拜拜了您嘞～',
    '失败！下一把从卡口下手，别只围外围。',
    '你差一点点：它钻了最短路的空子。'
  ];

  function html() {
    var rows = '';
    for (var y = 0; y < N; y++) {
      rows += '<div class="cc-row' + (y % 2 ? ' odd' : '') + '">';
      for (var x = 0; x < N; x++) {
        rows += '<button type="button" class="cc-cell" data-x="' + x + '" data-y="' + y + '" aria-label="格子 ' + (x + 1) + ',' + (y + 1) + '"></button>';
      }
      rows += '</div>';
    }
    var lv = '';
    for (var i = 0; i < DIFFS.length; i++) {
      lv += '<button type="button" class="cc-lv" data-lv="' + i + '">' + DIFFS[i].name + '</button>';
    }
    return '<div class="g-app cc-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand cc-brand">围住小猫</div>' +
        '<div class="cc-pills">' +
          '<span class="cc-pill">步数 <b class="cc-step-n">0</b></span>' +
          '<span class="cc-pill">初始障碍 <b class="cc-blocks-n">10</b></span>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar cc-bar">' +
        '<button type="button" class="g-btn g-new cc-new">新游戏</button>' +
        '<span class="cc-level" role="group" aria-label="难度">' + lv + '</span>' +
      '</div>' +
      '<div class="cc-meta">' +
        '<span class="cc-hint">别让它跑到边缘～</span>' +
        '<span class="cc-size">棋盘 ' + N + '×' + N + '</span>' +
      '</div>' +
      '<div class="cc-board-wrap">' +
        '<div class="cc-board">' + rows +
          '<div class="cc-cat" hidden><div class="cc-cat-in">' + CAT_SVG + '</div></div>' +
        '</div>' +
        '<div class="cc-over g-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
        '</div></div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.cc-app');

    // 跟随窗口尺寸整体等比缩放
    (function () {
      var body = el.querySelector('.win-body');
      var BASE_W = 420, BASE_H = 540, ro = null;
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

    var boardEl = el.querySelector('.cc-board');
    var catEl = el.querySelector('.cc-cat');
    var catInner = el.querySelector('.cc-cat-in');
    var stepN = el.querySelector('.cc-step-n');
    var blocksN = el.querySelector('.cc-blocks-n');
    var hintEl = el.querySelector('.cc-hint');
    var overlay = el.querySelector('.cc-over');
    var overTitle = el.querySelector('.cc-over .g-over-title');
    var overSub = el.querySelector('.cc-over .g-over-sub');
    var lvBtns = el.querySelectorAll('.cc-lv');

    var cells = [];
    for (var cy = 0; cy < N; cy++) cells.push([]);
    var cellBtns = el.querySelectorAll('.cc-cell');
    for (var ci = 0; ci < cellBtns.length; ci++) {
      var cb = cellBtns[ci];
      cells[+cb.getAttribute('data-y')][+cb.getAttribute('data-x')] = cb;
    }

    // ===== 游戏状态 =====
    var state = null;                 // 2D: 0 空 1 障碍 2 猫
    var cat = { x: 5, y: 5 };
    var steps = 0, gameOver = false, won = false;
    var diffIndex = 1;
    var initialBlocks = DIFFS[diffIndex].blocks;
    var prevCat = null, lastDir = null;
    var visits = null, recent = [], goal = null;

    var dpCache = {}, dpCacheCount = 0;
    var evalCache = {}, evalCacheCount = 0;
    var searchDeadline = 0;

    function makeGrid(v) {
      var out = [];
      for (var y = 0; y < N; y++) { var row = []; for (var x = 0; x < N; x++) row.push(v); out.push(row); }
      return out;
    }
    function inBounds(x, y) { return x >= 0 && x < N && y >= 0 && y < N; }
    function neighbors(x, y) {
      var dirs = (y % 2 === 1) ? DIR_ODD : DIR_EVEN;
      var res = [];
      for (var i = 0; i < dirs.length; i++) {
        var nx = x + dirs[i][0], ny = y + dirs[i][1];
        if (inBounds(nx, ny)) res.push([nx, ny]);
      }
      return res;
    }
    function isEdge(x, y) { return x === 0 || y === 0 || x === N - 1 || y === N - 1; }
    function isFreeIn(st, x, y) { return st[y][x] !== 1; }

    function stateKey(st) {
      var s = '';
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) s += st[y][x];
      return s;
    }
    function pushRecent(x, y) {
      recent.unshift({ x: x, y: y });
      if (recent.length > 10) recent.pop();
    }
    function inRecent(x, y) {
      for (var i = 0; i < recent.length; i++) if (recent[i].x === x && recent[i].y === y) return true;
      return false;
    }
    function momentumBonus(cx, cy, nx, ny) {
      if (!lastDir) return 0;
      var dx = nx - cx, dy = ny - cy;
      return (dx === lastDir.dx && dy === lastDir.dy) ? 140 : 0;
    }

    // 从所有空的边缘格出发 BFS：每个格子到边缘的最短距离 + 最短路径条数
    function computeDistAndPathsToEdge(st) {
      var key = stateKey(st);
      var cached = dpCache[key];
      if (cached) return cached;

      var dist = makeGrid(INF), paths = makeGrid(0), q = [];
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        if (!isEdge(x, y)) continue;
        if (!isFreeIn(st, x, y)) continue;
        dist[y][x] = 0;
        q.push([x, y]);
      }
      var qi = 0;
      while (qi < q.length) {
        var cx = q[qi][0], cy = q[qi][1]; qi++;
        var d = dist[cy][cx];
        var ns = neighbors(cx, cy);
        for (var i = 0; i < ns.length; i++) {
          var nx = ns[i][0], ny = ns[i][1];
          if (!isFreeIn(st, nx, ny)) continue;
          if (dist[ny][nx] > d + 1) { dist[ny][nx] = d + 1; q.push([nx, ny]); }
        }
      }

      var cellsByDist = [];
      for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) {
        if (dist[yy][xx] < INF) cellsByDist.push([xx, yy, dist[yy][xx]]);
      }
      cellsByDist.sort(function (a, b) { return a[2] - b[2]; });
      var CAP = 1000000;
      for (var k = 0; k < cellsByDist.length; k++) {
        var px = cellsByDist[k][0], py = cellsByDist[k][1], pd = cellsByDist[k][2];
        if (pd === 0) { paths[py][px] = 1; continue; }
        var sum = 0, pns = neighbors(px, py);
        for (var j = 0; j < pns.length; j++) {
          var qx = pns[j][0], qy = pns[j][1];
          if (dist[qy][qx] === pd - 1) {
            sum += paths[qy][qx];
            if (sum > CAP) { sum = CAP; break; }
          }
        }
        paths[py][px] = sum;
      }

      var out = { dist: dist, paths: paths };
      dpCache[key] = out;
      dpCacheCount++;
      if (dpCacheCount > 4000) { dpCache = {}; dpCacheCount = 0; }
      return out;
    }
    function catCannotReachEdge() {
      var dp = computeDistAndPathsToEdge(state);
      return dp.dist[cat.y][cat.x] >= INF;
    }

    function areaAndReachableEdges(st, sx, sy) {
      if (!isFreeIn(st, sx, sy)) return { area: 0, edges: 0 };
      var seen = makeGrid(false), q = [[sx, sy]], qi = 0, area = 0, edges = 0;
      seen[sy][sx] = true;
      while (qi < q.length) {
        var x = q[qi][0], y = q[qi][1]; qi++;
        area++;
        if (isEdge(x, y)) edges++;
        var ns = neighbors(x, y);
        for (var i = 0; i < ns.length; i++) {
          var nx = ns[i][0], ny = ns[i][1];
          if (!isFreeIn(st, nx, ny) || seen[ny][nx]) continue;
          seen[ny][nx] = true;
          q.push([nx, ny]);
        }
      }
      return { area: area, edges: edges };
    }
    function freeDegree(st, x, y) {
      var c = 0, ns = neighbors(x, y);
      for (var i = 0; i < ns.length; i++) if (isFreeIn(st, ns[i][0], ns[i][1])) c++;
      return c;
    }
    function bfsFromCatCountPaths(st, sx, sy) {
      var dist = makeGrid(INF), paths = makeGrid(0);
      dist[sy][sx] = 0; paths[sy][sx] = 1;
      var q = [[sx, sy]], qi = 0, CAP = 1000000;
      while (qi < q.length) {
        var x = q[qi][0], y = q[qi][1]; qi++;
        var d = dist[y][x];
        var ns = neighbors(x, y);
        for (var i = 0; i < ns.length; i++) {
          var nx = ns[i][0], ny = ns[i][1];
          if (!isFreeIn(st, nx, ny)) continue;
          if (dist[ny][nx] > d + 1) {
            dist[ny][nx] = d + 1; paths[ny][nx] = paths[y][x]; q.push([nx, ny]);
          } else if (dist[ny][nx] === d + 1) {
            paths[ny][nx] = Math.min(CAP, paths[ny][nx] + paths[y][x]);
          }
        }
      }
      return { dist: dist, paths: paths };
    }
    function bfsFromGoal(st, gx, gy) {
      var dist = makeGrid(INF);
      if (!isFreeIn(st, gx, gy)) return dist;
      dist[gy][gx] = 0;
      var q = [[gx, gy]], qi = 0;
      while (qi < q.length) {
        var x = q[qi][0], y = q[qi][1]; qi++;
        var d = dist[y][x];
        var ns = neighbors(x, y);
        for (var i = 0; i < ns.length; i++) {
          var nx = ns[i][0], ny = ns[i][1];
          if (!isFreeIn(st, nx, ny)) continue;
          if (dist[ny][nx] > d + 1) { dist[ny][nx] = d + 1; q.push([nx, ny]); }
        }
      }
      return dist;
    }

    // 评估一个落点的「逃生分」：离边缘近、通路多、可达边缘多更好；回头路/常走的点扣分
    function evalBase(st, x, y) {
      if (!isFreeIn(st, x, y)) return -1e12;
      if (isEdge(x, y)) return 1e12;
      var key = stateKey(st) + '|' + x + ',' + y;
      var cached = evalCache[key];
      if (cached !== undefined) return cached;
      var dp = computeDistAndPathsToEdge(st);
      var d = dp.dist[y][x];
      if (d >= INF) { evalCache[key] = -1e12; return -1e12; }
      var p = dp.paths[y][x], deg = freeDegree(st, x, y), ae = areaAndReachableEdges(st, x, y);
      var s = 90000 - d * 1600 + Math.log(1 + p) * 1200 + deg * 260 + ae.area * 16 + Math.log(1 + ae.edges) * 2200 + ae.edges * 35;
      evalCache[key] = s;
      evalCacheCount++;
      if (evalCacheCount > 8000) { evalCache = {}; evalCacheCount = 0; }
      return s;
    }
    function evalPos(st, x, y) {
      var s = evalBase(st, x, y);
      if (s <= -1e11 || s >= 1e11) return s;
      if (prevCat && x === prevCat.x && y === prevCat.y) s -= 180;
      if (inRecent(x, y)) s -= 120;
      if (visits) s -= (visits[y][x] || 0) * 35;
      return s;
    }

    // 目标出口：最近的边缘里选通路最多的，goal 有黏性避免来回摇摆
    function pickBestGoal(st, cx, cy) {
      var bc = bfsFromCatCountPaths(st, cx, cy);
      var dist = bc.dist, paths = bc.paths, bestExitDist = INF;
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        if (!isEdge(x, y)) continue;
        bestExitDist = Math.min(bestExitDist, dist[y][x]);
      }
      if (bestExitDist >= INF) return { goal: null, bestDist: bestExitDist };
      var best = null;
      for (var y2 = 0; y2 < N; y2++) for (var x2 = 0; x2 < N; x2++) {
        if (!isEdge(x2, y2)) continue;
        if (dist[y2][x2] !== bestExitDist) continue;
        var sc = paths[y2][x2] * 100000 + (y2 * -100) + (x2 * -1);
        if (!best || sc > best.sc) best = { x: x2, y: y2, sc: sc };
      }
      return { goal: best ? { x: best.x, y: best.y } : null, bestDist: bestExitDist };
    }
    function ensureGoal(st, cx, cy) {
      var picked = pickBestGoal(st, cx, cy);
      if (!goal) { goal = picked.goal; return; }
      var dg = bfsFromGoal(st, goal.x, goal.y);
      var distToCur = dg[cy][cx];
      if (distToCur >= INF) { goal = picked.goal; return; }
      if (picked.bestDist < INF && distToCur > picked.bestDist + 3) goal = picked.goal;
    }
    function stepTowardGoal(st, cx, cy, stronger) {
      if (!goal) return null;
      var dg = bfsFromGoal(st, goal.x, goal.y);
      var curD = dg[cy][cx];
      if (curD >= INF) return null;
      var want = curD - 1, best = null, ns = neighbors(cx, cy);
      for (var i = 0; i < ns.length; i++) {
        var nx = ns[i][0], ny = ns[i][1];
        if (!isFreeIn(st, nx, ny)) continue;
        if (dg[ny][nx] !== want) continue;
        var score = evalPos(st, nx, ny) + momentumBonus(cx, cy, nx, ny);
        if (!stronger) score += 80;
        var tie = -(ny * 100 + nx);
        if (!best || score > best.score || (score === best.score && tie > best.tie)) best = { x: nx, y: ny, score: score, tie: tie };
      }
      if (best) return [best.x, best.y];
      var fb = null;
      for (var j = 0; j < ns.length; j++) {
        var mx = ns[j][0], my = ns[j][1];
        if (!isFreeIn(st, mx, my)) continue;
        var sc = evalPos(st, mx, my) + momentumBonus(cx, cy, mx, my);
        var tie2 = -(my * 100 + mx);
        if (!fb || sc > fb.score || (sc === fb.score && tie2 > fb.tie)) fb = { x: mx, y: my, score: sc, tie: tie2 };
      }
      return fb ? [fb.x, fb.y] : null;
    }

    // ===== 地狱模式：迭代加深 + alpha-beta =====
    function genCatMoves(st, cx, cy) {
      var moves = [], ns = neighbors(cx, cy);
      for (var i = 0; i < ns.length; i++) if (isFreeIn(st, ns[i][0], ns[i][1])) moves.push([ns[i][0], ns[i][1]]);
      moves.sort(function (a, b) {
        var sb = evalPos(st, b[0], b[1]) + momentumBonus(cx, cy, b[0], b[1]);
        var sa = evalPos(st, a[0], a[1]) + momentumBonus(cx, cy, a[0], a[1]);
        return sb - sa;
      });
      return moves;
    }
    function terminalScore(st, cx, cy) {
      if (isEdge(cx, cy)) return 1e12;
      var ns = neighbors(cx, cy), any = false;
      for (var i = 0; i < ns.length; i++) if (isFreeIn(st, ns[i][0], ns[i][1])) { any = true; break; }
      if (!any) return -1e12;
      var dp = computeDistAndPathsToEdge(st);
      if (dp.dist[cy][cx] >= INF) return -1e12;
      return null;
    }
    function candidateBlocksForPlayer(st, cx, cy) {
      var bc = bfsFromCatCountPaths(st, cx, cy);
      var distC = bc.dist;
      var dpE = computeDistAndPathsToEdge(st);
      var distE = dpE.dist, pathsE = dpE.paths;
      var minExit = INF;
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        if (!isEdge(x, y)) continue;
        if (distC[y][x] < minExit) minExit = distC[y][x];
      }
      var picked = {};
      function add(px, py, score) {
        if (!inBounds(px, py) || !isFreeIn(st, px, py)) return;
        if (px === cx && py === cy) return;
        var k = px + ',' + py;
        if (!picked[k] || score > picked[k].score) picked[k] = { x: px, y: py, score: score };
      }
      if (minExit < INF) {
        for (var y2 = 0; y2 < N; y2++) for (var x2 = 0; x2 < N; x2++) {
          if (!isFreeIn(st, x2, y2)) continue;
          if (distC[y2][x2] >= INF || distE[y2][x2] >= INF) continue;
          if (distC[y2][x2] + distE[y2][x2] === minExit) {
            var sc = 5200 + Math.log(1 + pathsE[y2][x2]) * 260 - distC[y2][x2] * 50;
            add(x2, y2, sc);
            var ns = neighbors(x2, y2);
            for (var q = 0; q < ns.length; q++) add(ns[q][0], ns[q][1], sc - 220);
          }
        }
      }
      var R = 4, seen = makeGrid(false), qq = [[cx, cy, 0]], qi = 0;
      seen[cy][cx] = true;
      while (qi < qq.length) {
        var xx = qq[qi][0], yy = qq[qi][1], step = qq[qi][2]; qi++;
        if (!(xx === cx && yy === cy) && isFreeIn(st, xx, yy) && distE[yy][xx] < INF) {
          add(xx, yy, 3600 - step * 240 - distE[yy][xx] * 150 + Math.log(1 + pathsE[yy][xx]) * 280);
        }
        if (step === R) continue;
        var ns2 = neighbors(xx, yy);
        for (var j = 0; j < ns2.length; j++) {
          var nx = ns2[j][0], ny = ns2[j][1];
          if (!isFreeIn(st, nx, ny) || seen[ny][nx]) continue;
          seen[ny][nx] = true;
          qq.push([nx, ny, step + 1]);
        }
      }
      var glob = [];
      for (var y3 = 0; y3 < N; y3++) for (var x3 = 0; x3 < N; x3++) {
        if (!isFreeIn(st, x3, y3)) continue;
        if (x3 === cx && y3 === cy) continue;
        if (distE[y3][x3] >= INF) continue;
        glob.push({ x: x3, y: y3, score: 1800 - distE[y3][x3] * 80 - (distC[y3][x3] < INF ? distC[y3][x3] * 30 : 0) + Math.log(1 + pathsE[y3][x3]) * 160 });
      }
      glob.sort(function (a, b) { return b.score - a.score; });
      for (var gi = 0; gi < glob.length && gi < 16; gi++) add(glob[gi].x, glob[gi].y, glob[gi].score);
      var list = [];
      for (var pk in picked) list.push(picked[pk]);
      list.sort(function (a, b) { return b.score - a.score; });
      return list.slice(0, 22);
    }
    function maxNode(st, cx, cy, depth, alpha, beta) {
      if (performance.now() > searchDeadline) return evalPos(st, cx, cy);
      var term = terminalScore(st, cx, cy);
      if (term !== null) return term;
      if (depth === 0) return evalPos(st, cx, cy);
      var moves = genCatMoves(st, cx, cy), best = -1e18;
      for (var i = 0; i < moves.length; i++) {
        var nx = moves[i][0], ny = moves[i][1];
        st[cy][cx] = 0; st[ny][nx] = 2;
        var saved = prevCat; prevCat = { x: cx, y: cy };
        var val = minNode(st, nx, ny, depth - 1, alpha, beta);
        prevCat = saved;
        st[ny][nx] = 0; st[cy][cx] = 2;
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }
    function minNode(st, cx, cy, depth, alpha, beta) {
      if (performance.now() > searchDeadline) return evalPos(st, cx, cy);
      var term = terminalScore(st, cx, cy);
      if (term !== null) return term;
      if (depth === 0) return evalPos(st, cx, cy);
      var blocks = candidateBlocksForPlayer(st, cx, cy);
      if (!blocks.length) return evalPos(st, cx, cy);
      blocks.sort(function (a, b) {
        st[a.y][a.x] = 1; var va = evalPos(st, cx, cy); st[a.y][a.x] = 0;
        st[b.y][b.x] = 1; var vb = evalPos(st, cx, cy); st[b.y][b.x] = 0;
        return va - vb;
      });
      var best = 1e18;
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        st[b.y][b.x] = 1;
        var val = maxNode(st, cx, cy, depth - 1, alpha, beta);
        st[b.y][b.x] = 0;
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (alpha >= beta) break;
      }
      return best;
    }
    function chooseMoveHell(st, cx, cy) {
      ensureGoal(st, cx, cy);
      searchDeadline = performance.now() + 110;
      var moves = genCatMoves(st, cx, cy);
      if (!moves.length) return null;
      for (var i = 0; i < moves.length; i++) if (isEdge(moves[i][0], moves[i][1])) return moves[i];
      var bestMove = moves[0], bestVal = -1e18;
      for (var depth = 3; depth <= 7; depth += 2) {
        if (performance.now() > searchDeadline) break;
        var localBestMove = bestMove, localBestVal = -1e18;
        for (var j = 0; j < moves.length; j++) {
          if (performance.now() > searchDeadline) break;
          var nx = moves[j][0], ny = moves[j][1];
          st[cy][cx] = 0; st[ny][nx] = 2;
          var saved = prevCat; prevCat = { x: cx, y: cy };
          var val = minNode(st, nx, ny, depth - 1, -1e18, 1e18);
          prevCat = saved;
          st[ny][nx] = 0; st[cy][cx] = 2;
          var tie = momentumBonus(cx, cy, nx, ny);
          if (goal) {
            var dg = bfsFromGoal(st, goal.x, goal.y);
            tie -= ((dg[ny][nx] || 0) * 2);
          }
          if (val > localBestVal || (val === localBestVal && tie > 0)) {
            localBestVal = val; localBestMove = [nx, ny];
          }
        }
        bestMove = localBestMove; bestVal = localBestVal;
      }
      return bestMove;
    }
    function chooseMove(st, cx, cy, mode) {
      if (mode === 'random') {
        var opts = [], ns = neighbors(cx, cy);
        for (var i = 0; i < ns.length; i++) if (isFreeIn(st, ns[i][0], ns[i][1])) opts.push(ns[i]);
        if (!opts.length) return null;
        return opts[(Math.random() * opts.length) | 0];
      }
      if (mode === 'hell') return chooseMoveHell(st, cx, cy);
      ensureGoal(st, cx, cy);
      return stepTowardGoal(st, cx, cy, mode === 'goal+');
    }

    // ===== 渲染 =====
    function updateCell(x, y) {
      var c = cells[y][x];
      c.className = 'cc-cell';
      if (state[y][x] === 1) c.classList.add('blocked');
    }
    function setState(x, y, v) {
      state[y][x] = v;
      updateCell(x, y);
    }
    function renderAll() {
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) updateCell(x, y);
    }
    function placeCat(animate, dx) {
      var ce = cells[cat.y][cat.x];
      catEl.hidden = false;
      var tx = 'translate(' + ce.offsetLeft + 'px,' + ce.offsetTop + 'px)';
      if (!animate) {
        catEl.style.transition = 'none';
        catEl.style.transform = tx;
        void catEl.offsetWidth;
        catEl.style.transition = '';
      } else {
        catEl.style.transform = tx;
        if (dx < 0) catInner.classList.add('cc-flip');
        else if (dx > 0) catInner.classList.remove('cc-flip');
        catEl.classList.remove('hop');
        void catEl.offsetWidth;
        catEl.classList.add('hop');
      }
    }

    // ===== 流程 =====
    function randomBlock() {
      var cands = [];
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        if (x === cat.x && y === cat.y) continue;
        cands.push([x, y]);
      }
      for (var i = cands.length - 1; i > 0; i--) {
        var j = (Math.random() * (i + 1)) | 0;
        var t = cands[i]; cands[i] = cands[j]; cands[j] = t;
      }
      var placed = 0;
      for (var k = 0; k < cands.length && placed < initialBlocks; k++) {
        var px = cands[k][0], py = cands[k][1];
        if (state[py][px] === 0) { state[py][px] = 1; placed++; }
      }
    }

    function paintLevels() {
      for (var i = 0; i < lvBtns.length; i++) {
        lvBtns[i].classList.toggle('on', +lvBtns[i].getAttribute('data-lv') === diffIndex);
      }
    }
    function hideOverlay() {
      overlay.hidden = true;
      overlay.classList.remove('in');
    }
    function showOver(win) {
      var arr = win ? WIN_LINES : LOSE_LINES;
      overTitle.textContent = win ? '🎉 胜利！' : '😼 失败！';
      overSub.textContent = arr[(Math.random() * arr.length) | 0] + '（' + steps + ' 步）';
      overlay.hidden = false;
      overlay.classList.remove('in');
      void overlay.offsetWidth;
      overlay.classList.add('in');
    }
    function endGame(win) {
      gameOver = true; won = win;
      hintEl.textContent = win ? '你赢了：小猫被围住啦。' : '你输了：小猫跑到边缘了。';
      showOver(win);
      save();
    }

    function newGame() {
      hideOverlay();
      gameOver = false; won = false;
      steps = 0;
      stepN.textContent = '0';
      initialBlocks = DIFFS[diffIndex].blocks;
      blocksN.textContent = initialBlocks;
      hintEl.textContent = '别让它跑到边缘～';
      cat = { x: Math.floor(N / 2), y: Math.floor(N / 2) };
      prevCat = null; lastDir = null;
      visits = makeGrid(0);
      visits[cat.y][cat.x] = 1;
      recent = [];
      pushRecent(cat.x, cat.y);
      goal = null;
      dpCache = {}; dpCacheCount = 0;
      evalCache = {}; evalCacheCount = 0;

      for (var attempt = 0; attempt < 140; attempt++) {
        state = makeGrid(0);
        state[cat.y][cat.x] = 2;
        randomBlock();
        var dp = computeDistAndPathsToEdge(state);
        if (dp.dist[cat.y][cat.x] > 0 && dp.dist[cat.y][cat.x] < INF) break;
      }
      renderAll();
      catInner.classList.remove('cc-flip');
      catEl.classList.remove('hop');
      placeCat(false);
      ensureGoal(state, cat.x, cat.y);
      save();
    }

    function catMove() {
      var mode = DIFFS[diffIndex].mode;
      if (catCannotReachEdge()) { endGame(true); return; }
      if (isEdge(cat.x, cat.y)) { endGame(false); return; }
      var mv = chooseMove(state, cat.x, cat.y, mode);
      if (!mv) { endGame(true); return; }
      var old = { x: cat.x, y: cat.y };
      var nx = mv[0], ny = mv[1];
      setState(cat.x, cat.y, 0);
      cat.x = nx; cat.y = ny;
      setState(cat.x, cat.y, 2);
      prevCat = old;
      lastDir = { dx: cat.x - old.x, dy: cat.y - old.y };
      visits[cat.y][cat.x] = (visits[cat.y][cat.x] || 0) + 1;
      pushRecent(cat.x, cat.y);
      placeCat(true, lastDir.dx);
      if (isEdge(cat.x, cat.y)) { endGame(false); return; }
      if (catCannotReachEdge()) { endGame(true); return; }
    }

    function onCellClick(btn) {
      if (gameOver) return;
      var x = +btn.getAttribute('data-x'), y = +btn.getAttribute('data-y');
      if (state[y][x] !== 0) return;
      setState(x, y, 1);
      steps++;
      stepN.textContent = steps;
      if (catCannotReachEdge()) { endGame(true); return; }
      catMove();
      save();
    }

    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          d: diffIndex, g: state, c: { x: cat.x, y: cat.y }, s: steps, o: gameOver, w: won
        }));
      } catch (e) {}
    }
    function validSaved(raw) {
      if (!raw || !Array.isArray(raw.g) || raw.g.length !== N) return false;
      for (var y = 0; y < N; y++) {
        if (!Array.isArray(raw.g[y]) || raw.g[y].length !== N) return false;
        for (var x = 0; x < N; x++) {
          var v = raw.g[y][x];
          if (v !== 0 && v !== 1 && v !== 2) return false;
        }
      }
      if (!raw.c || !inBounds(raw.c.x, raw.c.y)) return false;
      return true;
    }
    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (validSaved(raw)) {
        diffIndex = (raw.d >= 0 && raw.d < DIFFS.length) ? raw.d : 1;
        paintLevels();
        state = raw.g.map(function (row) { return row.slice(); });
        cat = { x: raw.c.x, y: raw.c.y };
        steps = Number.isInteger(raw.s) && raw.s >= 0 ? raw.s : 0;
        stepN.textContent = steps;
        initialBlocks = DIFFS[diffIndex].blocks;
        blocksN.textContent = initialBlocks;
        gameOver = !!raw.o; won = !!raw.w;
        visits = makeGrid(0);
        visits[cat.y][cat.x] = 1;
        recent = [];
        pushRecent(cat.x, cat.y);
        renderAll();
        catInner.classList.remove('cc-flip');
        placeCat(false);
        if (gameOver) {
          hintEl.textContent = won ? '你赢了：小猫被围住啦。' : '你输了：小猫跑到边缘了。';
          showOver(won);
        } else {
          hintEl.textContent = '别让它跑到边缘～';
        }
      } else {
        newGame();
      }
    }

    boardEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.cc-cell');
      if (!btn) return;
      onCellClick(btn);
    });
    el.querySelector('.cc-new').addEventListener('click', function () { newGame(); });
    el.querySelector('.g-again').addEventListener('click', function () { newGame(); });
    for (var li = 0; li < lvBtns.length; li++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          diffIndex = +btn.getAttribute('data-lv');
          paintLevels();
          newGame();
        });
      })(lvBtns[li]);
    }
    el.addEventListener('pointerdown', function () {
      if (!el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });

    paintLevels();
    boot();
    setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  function openCatchCat() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('catchcat', '围住小猫', html(), { klass: 'app-catchcat', width: 424, height: 544 });
    if (!el) return null;
    if (!el.__cWired) { el.__cWired = true; wire(el); }
    return el;
  }

  window.XZGameCatchCat = { open: openCatchCat };
})();
