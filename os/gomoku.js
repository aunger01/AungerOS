// Aunger OS · 小游戏：五子棋（Gomoku / 五子连珠）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 15×15 棋盘，玩家（黑）对电脑（白）；启发式 AI 三档难度（简单/中等/困难）。
// 鼠标/触屏点交叉点落子；悔棋、新游戏、切换先手；胜负判定横竖斜五连。
// 棋盘、先后手与难度存 localStorage['xz.gomoku.v1']，关窗重开续玩。
// 棋盘网格用显式 DOM 线条绘制（15 横 15 竖），避免缩放时渐变细线被抗锯齿抹掉。
(function () {
  if (window.XZGameGomoku) return;

  var KEY = 'xz.gomoku.v1';
  var N = 15;          // 棋盘 15×15
  var EMPTY = 0, BLACK = 1, WHITE = 2;
  var DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
  // 棋型基础分（连同防守权重一起决定 AI 落点）
  var SCORE = { five: 100000, open4: 10000, four: 1000, open3: 1000, three: 100, open2: 100, two: 10, one: 1 };
  // 三档难度：atk=进攻权重、def=防守权重、noise=随机扰动(越大越易失误)、think=思考延时
  // 简单：近乎随机+只看眼前，中等：攻守均衡（原版手感），困难：重防守+深一层读杀
  var LEVELS = {
    easy:   { name: '简单', atk: 0.7, def: 0.45, noise: 260, think: 220, random: 0.35 },
    normal: { name: '中等', atk: 1.0, def: 0.92, noise: 2,   think: 260, random: 0 },
    hard:   { name: '困难', atk: 1.25, def: 1.15, noise: 0,  think: 320, random: 0 }
  };

  function html() {
    var cells = '';
    for (var i = 0; i < N * N; i++) cells += '<div class="gm-point" data-r="' + Math.floor(i / N) + '" data-c="' + (i % N) + '"></div>';
    // 显式绘制 15 横 15 竖网格线：line-h 第 r 行在交叉点中心 r*30+15，line-v 同理
    var gridLines = '';
    for (var g = 0; g < N; g++) {
      gridLines += '<i class="gm-line gm-line-h" style="--p:' + (g * 30 + 15) + 'px"></i>';
      gridLines += '<i class="gm-line gm-line-v" style="--p:' + (g * 30 + 15) + 'px"></i>';
    }
    return '<div class="g-app gm-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand gm-brand">五子棋</div>' +
        '<div class="gm-status">' +
          '<span class="gm-turn"><i class="gm-dot"></i><b class="gm-turn-txt">轮到你</b></span>' +
          '<span class="gm-result" hidden></span>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar gm-bar">' +
        '<button type="button" class="g-btn g-new gm-new">新游戏</button>' +
        '<button type="button" class="g-btn gm-undo">悔棋</button>' +
        '<button type="button" class="g-btn gm-swap">换先手</button>' +
        '<span class="gm-level" role="group" aria-label="电脑难度">' +
          '<button type="button" class="gm-lv" data-lv="easy">简单</button>' +
          '<button type="button" class="gm-lv" data-lv="normal">中等</button>' +
          '<button type="button" class="gm-lv" data-lv="hard">困难</button>' +
        '</span>' +
      '</div>' +
      '<div class="gm-board-wrap">' +
        '<div class="gm-board">' +
          '<div class="gm-lines">' + gridLines + '</div>' +
          '<div class="gm-grid">' + cells + '</div>' +
          '<div class="gm-pieces"></div>' +
          '<div class="gm-over g-over" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
            '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
          '</div></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.gm-app');

    // 跟随窗口尺寸整体等比缩放
    (function () {
      var body = el.querySelector('.win-body');
      var BASE_W = 480, BASE_H = 580, ro = null;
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

    var piecesBox = el.querySelector('.gm-pieces');
    var turnEl = el.querySelector('.gm-turn');
    var turnTxt = el.querySelector('.gm-turn-txt');
    var resultEl = el.querySelector('.gm-result');
    var undoBtn = el.querySelector('.gm-undo');
    var swapBtn = el.querySelector('.gm-swap');
    var overEl = el.querySelector('.gm-over');
    var overTitle = el.querySelector('.gm-over .g-over-title');
    var overSub = el.querySelector('.gm-over .g-over-sub');
    var boardEl = el.querySelector('.gm-board');

    var board = [], history = [], turn = BLACK, human = BLACK, over = false, thinking = false;
    var level = 'normal';  // easy / normal / hard
    var aiTimer = 0;

    function emptyBoard() {
      var out = [];
      for (var r = 0; r < N; r++) { var row = []; for (var c = 0; c < N; c++) row.push(EMPTY); out.push(row); }
      return out;
    }
    function inBoard(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }
    function other(p) { return p === BLACK ? WHITE : BLACK; }

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify({ board: board, history: history, turn: turn, human: human, over: over, level: level })); } catch (e) {}
    }
    function validBoard(b) {
      if (!Array.isArray(b) || b.length !== N) return false;
      for (var r = 0; r < N; r++) {
        if (!Array.isArray(b[r]) || b[r].length !== N) return false;
        for (var c = 0; c < N; c++) if (b[r][c] !== EMPTY && b[r][c] !== BLACK && b[r][c] !== WHITE) return false;
      }
      return true;
    }

    function putPiece(r, c, color, last) {
      var d = document.createElement('div');
      d.className = 'gm-piece ' + (color === BLACK ? 'gm-b' : 'gm-w') + (last ? ' gm-last' : '');
      d.style.setProperty('--r', r);
      d.style.setProperty('--c', c);
      piecesBox.appendChild(d);
    }
    function repaint(lastMove) {
      piecesBox.innerHTML = '';
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (board[r][c] !== EMPTY) putPiece(r, c, board[r][c], !!(lastMove && lastMove.r === r && lastMove.c === c));
    }
    var levelBtns = el.querySelectorAll('.gm-lv');
    function paintLevel() {
      for (var i = 0; i < levelBtns.length; i++) {
        levelBtns[i].classList.toggle('on', levelBtns[i].getAttribute('data-lv') === level);
      }
    }
    function setLevel(lv) {
      if (!LEVELS[lv] || lv === level) { paintLevel(); return; }
      level = lv;
      paintLevel();
      save();
    }

    function paintStatus(msg, isResult) {
      if (isResult) {
        turnEl.hidden = true;
        resultEl.hidden = false;
        resultEl.textContent = msg;
      } else {
        resultEl.hidden = true;
        turnEl.hidden = false;
        turnTxt.textContent = msg;
        turnEl.classList.toggle('gm-ai', turn === other(human));
      }
    }

    // 检查最后落子是否形成五连
    function winAt(r, c, color) {
      for (var d = 0; d < DIRS.length; d++) {
        var dr = DIRS[d][0], dc = DIRS[d][1], cnt = 1;
        var rr = r - dr, cc = c - dc;
        while (inBoard(rr, cc) && board[rr][cc] === color) { cnt++; rr -= dr; cc -= dc; }
        rr = r + dr; cc = c + dc;
        while (inBoard(rr, cc) && board[rr][cc] === color) { cnt++; rr += dr; cc += dc; }
        if (cnt >= 5) return true;
      }
      return false;
    }
    function boardFull() {
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (board[r][c] === EMPTY) return false;
      return true;
    }

    // 评估某方在 (r,c) 落子后的棋型分（统计四方向连续同子 + 两端开放）
    function evalPoint(r, c, color) {
      var total = 0;
      for (var d = 0; d < DIRS.length; d++) {
        var dr = DIRS[d][0], dc = DIRS[d][1];
        var cnt = 1, openA = false, openB = false;
        var rr = r - dr, cc = c - dc;
        while (inBoard(rr, cc) && board[rr][cc] === color) { cnt++; rr -= dr; cc -= dc; }
        if (inBoard(rr, cc) && board[rr][cc] === EMPTY) openA = true;
        rr = r + dr; cc = c + dc;
        while (inBoard(rr, cc) && board[rr][cc] === color) { cnt++; rr += dr; cc += dc; }
        if (inBoard(rr, cc) && board[rr][cc] === EMPTY) openB = true;
        var opens = (openA ? 1 : 0) + (openB ? 1 : 0);
        var v = 0;
        if (cnt >= 5) v = SCORE.five;
        else if (cnt === 4) v = opens === 2 ? SCORE.open4 : (opens === 1 ? SCORE.four : 0);
        else if (cnt === 3) v = opens === 2 ? SCORE.open3 : (opens === 1 ? SCORE.three : 0);
        else if (cnt === 2) v = opens === 2 ? SCORE.open2 : (opens === 1 ? SCORE.two : 0);
        else if (cnt === 1) v = opens >= 1 ? SCORE.one : 0;
        total += v;
      }
      return total;
    }

    // 候选点：只取已有棋子 2 格邻域内的空点，兼顾效率与棋形完整
    function candidates() {
      var set = {};
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        if (board[r][c] === EMPTY) continue;
        for (var dr = -2; dr <= 2; dr++) for (var dc = -2; dc <= 2; dc++) {
          var rr = r + dr, cc = c + dc;
          if (inBoard(rr, cc) && board[rr][cc] === EMPTY) set[rr + ',' + cc] = [rr, cc];
        }
      }
      var list = [];
      for (var k in set) list.push(set[k]);
      if (!list.length) list.push([Math.floor(N / 2), Math.floor(N / 2)]);
      return list;
    }

    // AI：按难度对候选点评分。简单=高随机易失误，中等=攻守均衡，困难=先读杀再加权且防守更重
    function aiMove() {
      var ai = other(human);
      var cfg = LEVELS[level] || LEVELS.normal;
      var best = null, bestVal = -1;
      var cands = candidates();

      // 简单档：一定概率纯随机落子，制造可乘之机
      if (cfg.random && Math.random() < cfg.random) return cands[Math.floor(Math.random() * cands.length)];

      var scored = [];
      for (var i = 0; i < cands.length; i++) {
        var r = cands[i][0], c = cands[i][1];
        board[r][c] = ai;
        var atk = evalPoint(r, c, ai);
        board[r][c] = EMPTY;
        board[r][c] = human;
        var def = evalPoint(r, c, human);
        board[r][c] = EMPTY;
        scored.push({ r: r, c: c, atk: atk, def: def });
      }

      // 困难档读杀优先级：成五 > 堵五 > 活四 > 堵活四；命中即落子，不被加权掩盖
      if (level === 'hard') {
        var kills = [
          function (s) { return s.atk >= SCORE.five; },
          function (s) { return s.def >= SCORE.five; },
          function (s) { return s.atk >= SCORE.open4; },
          function (s) { return s.def >= SCORE.open4; }
        ];
        for (var p = 0; p < kills.length; p++) {
          for (var j = 0; j < scored.length; j++) {
            if (kills[p](scored[j])) return [scored[j].r, scored[j].c];
          }
        }
      }

      for (var k = 0; k < scored.length; k++) {
        var s = scored[k];
        var val = s.atk * cfg.atk + s.def * cfg.def + Math.random() * cfg.noise;
        if (val > bestVal) { bestVal = val; best = [s.r, s.c]; }
      }
      return best;
    }

    function place(r, c, color) {
      board[r][c] = color;
      history.push({ r: r, c: c, color: color });
      repaint({ r: r, c: c });
      if (winAt(r, c, color)) { finish(color); return true; }
      if (boardFull()) { finish(0); return true; }
      return false;
    }

    function finish(color) {
      over = true; thinking = false;
      clearTimeout(aiTimer);
      var msg, sub;
      if (color === human) { msg = '你赢了！'; sub = '五子连珠，漂亮'; }
      else if (color === other(human)) { msg = '电脑获胜'; sub = '再来一局扳回来'; }
      else { msg = '平局'; sub = '棋盘已满，旗鼓相当'; }
      overTitle.textContent = msg;
      overSub.textContent = sub;
      paintStatus(msg, true);
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
      save();
    }

    function aiTurn() {
      thinking = true;
      paintStatus('电脑思考中…', false);
      aiTimer = setTimeout(function () {
        if (over || !el.isConnected) { thinking = false; return; }
        var mv = aiMove();
        if (!mv) { thinking = false; return; }
        var done = place(mv[0], mv[1], other(human));
        if (!done) {
          turn = human; thinking = false;
          paintStatus('轮到你', false);
          save();
        }
      }, (LEVELS[level] || LEVELS.normal).think);
    }

    function onPoint(r, c) {
      if (over || thinking || turn !== human || board[r][c] !== EMPTY) return;
      var done = place(r, c, human);
      if (!done) { turn = other(human); paintStatus('轮到你', false); save(); aiTurn(); }
    }

    function newGame(keepHuman) {
      clearTimeout(aiTimer);
      board = emptyBoard(); history = []; over = false; thinking = false;
      if (typeof keepHuman === 'number') human = keepHuman;
      turn = BLACK; // 黑先
      repaint(null);
      overEl.hidden = true; overEl.classList.remove('in');
      paintStatus(turn === human ? '轮到你（黑先）' : '电脑先手', false);
      save();
      if (turn !== human) aiTurn();
    }

    function doUndo() {
      if (thinking || over) return;
      // 悔棋：回退到玩家上一次落子之前（撤掉电脑应手 + 玩家一手）
      var steps = 0;
      while (history.length && steps < 2) { history.pop(); steps++; }
      board = emptyBoard();
      history.forEach(function (h) { board[h.r][h.c] = h.color; });
      var last = history.length ? history[history.length - 1] : null;
      repaint(last);
      turn = human;
      overEl.hidden = true; overEl.classList.remove('in');
      paintStatus('轮到你', false);
      undoBtn.disabled = history.length === 0;
      save();
    }

    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (raw && validBoard(raw.board)) {
        board = raw.board.map(function (row) { return row.slice(); });
        history = Array.isArray(raw.history) ? raw.history.filter(function (h) {
          return h && Number.isInteger(h.r) && Number.isInteger(h.c) && h.r >= 0 && h.r < N && h.c >= 0 && h.c < N && (h.color === BLACK || h.color === WHITE);
        }) : [];
        human = raw.human === WHITE ? WHITE : BLACK;
        turn = raw.turn === WHITE ? WHITE : BLACK;
        over = !!raw.over;
        level = LEVELS[raw.level] ? raw.level : 'normal';
        paintLevel();
        var last = history.length ? history[history.length - 1] : null;
        repaint(last);
        undoBtn.disabled = history.length === 0 || over;
        if (over) {
          // 续玩已结束局面：按最后落子还原结果文案
          var resultColor = last && winAt(last.r, last.c, last.color) ? last.color : (boardFull() ? 0 : other(human));
          finish(resultColor);
        } else if (turn !== human) {
          paintStatus('电脑思考中…', false); aiTurn();
        } else {
          paintStatus('轮到你', false);
        }
      } else {
        newGame(BLACK);
      }
    }

    // 点击/触屏：交叉点落子
    boardEl.addEventListener('click', function (e) {
      var pt = e.target.closest('.gm-point');
      if (!pt) return;
      onPoint(+pt.getAttribute('data-r'), +pt.getAttribute('data-c'));
    });

    el.querySelector('.gm-new').addEventListener('click', function () { newGame(); });
    el.querySelector('.g-again').addEventListener('click', function () { newGame(); });
    swapBtn.addEventListener('click', function () { newGame(other(human)); });
    undoBtn.addEventListener('click', doUndo);
    for (var li = 0; li < levelBtns.length; li++) {
      (function (btn) { btn.addEventListener('click', function () { setLevel(btn.getAttribute('data-lv')); }); })(levelBtns[li]);
    }
    paintLevel();

    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });

    // 关窗清理 AI 定时器
    var guard = setInterval(function () { if (!el.isConnected) { clearInterval(guard); clearTimeout(aiTimer); } }, 1000);

    boot();
    setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  function openGomoku() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('gomoku', '五子棋', html(), { klass: 'app-gomoku', width: 484, height: 584 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    return el;
  }

  window.XZGameGomoku = { open: openGomoku };
})();
