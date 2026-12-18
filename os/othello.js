// Aunger OS · 小游戏：黑白棋（Othello / 奥赛罗）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 8×8 棋盘，你执黑先下、电脑执白；落子夹住的白子翻面，双方无处可下终局比子数。
// 三档难度：简单（1 层贪心）/ 普通（3 层 negamax + alpha-beta）/ 困难（4 层 + 经典位置权重）。
// 「怎么玩」规则卡首次进入自动弹出，可随时重看；悔棋回到你上一步之前（只在本局内存）。
// 存档 localStorage['xz.othello.v1'] = {d:64 字符棋盘, turn, diff, over}（桌面命名空间，与手机 .ios.v1 隔离）。
(function () {
  if (window.XZGameOthello) return;

  var KEY = 'xz.othello.v1';
  var SEEN_KEY = 'xz.othello.seen';
  var HINT0 = '点绿点落子，夹住的白子会翻过来';

  var OthelloEngine = (function () {
    var N = 8;
    var DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    var WT = [ // 经典奥赛罗位置权重：角最高，角旁 / X 位为负，边为正
      120,-20, 20,  5,  5, 20,-20,120,
      -20,-40, -5, -5, -5, -5,-40,-20,
       20, -5, 15,  3,  3, 15, -5, 20,
        5, -5,  3,  3,  3,  3, -5,  5,
        5, -5,  3,  3,  3,  3, -5,  5,
       20, -5, 15,  3,  3, 15, -5, 20,
      -20,-40, -5, -5, -5, -5,-40,-20,
      120,-20, 20,  5,  5, 20,-20,120
    ];
    function idx(r, c) { return r * N + c; }
    function opp(p) { return p === 1 ? 2 : 1; }
    function initial() {
      var b = [];
      for (var i = 0; i < 64; i++) b.push(0);
      b[idx(3,3)] = 2; b[idx(4,4)] = 2; b[idx(3,4)] = 1; b[idx(4,3)] = 1;
      return b;
    }
    function fromStr(s) {
      var b = [];
      for (var i = 0; i < 64; i++) b.push(s && (s.charAt(i) === '1' || s.charAt(i) === '2') ? +s.charAt(i) : 0);
      return b;
    }
    function toStr(b) { return b.join(''); }
    function flipsAt(b, r, c, p) {
      if (r < 0 || r >= N || c < 0 || c >= N || b[idx(r,c)] !== 0) return null;
      var o = opp(p), all = [];
      for (var d = 0; d < 8; d++) {
        var dr = DIRS[d][0], dc = DIRS[d][1], rr = r + dr, cc = c + dc, line = [];
        while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[idx(rr,cc)] === o) { line.push(idx(rr,cc)); rr += dr; cc += dc; }
        if (line.length && rr >= 0 && rr < N && cc >= 0 && cc < N && b[idx(rr,cc)] === p) all = all.concat(line);
      }
      return all.length ? all : null;
    }
    function legalMoves(b, p) {
      var out = [];
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var f = flipsAt(b, r, c, p);
        if (f) out.push({ r: r, c: c, i: idx(r,c), flips: f });
      }
      return out;
    }
    function apply(b, r, c, p) {
      var f = flipsAt(b, r, c, p);
      if (!f) return null;
      var nb = b.slice();
      nb[idx(r,c)] = p;
      for (var k = 0; k < f.length; k++) nb[f[k]] = p;
      return nb;
    }
    function count(b) {
      var black = 0, white = 0;
      for (var i = 0; i < 64; i++) { if (b[i] === 1) black++; else if (b[i] === 2) white++; }
      return { black: black, white: white };
    }
    function terminal(b, p) {
      var c = count(b), me = p === 1 ? c.black : c.white, op = p === 1 ? c.white : c.black, d = me - op;
      return d > 0 ? 100000 + d * 100 : (d < 0 ? -100000 + d * 100 : 0);
    }
    function evaluate(b, p) {
      var c = count(b), total = c.black + c.white;
      if (!legalMoves(b, 1).length && !legalMoves(b, 2).length) return terminal(b, p);
      var s = 0;
      for (var i = 0; i < 64; i++) { if (b[i] === p) s += WT[i]; else if (b[i] === opp(p)) s -= WT[i]; }
      s += (legalMoves(b, p).length - legalMoves(b, opp(p)).length) * 6;
      var me = p === 1 ? c.black : c.white, op = p === 1 ? c.white : c.black;
      if (total < 20) s -= (me - op) * 2;
      return s;
    }
    function order(moves) { return moves.sort(function (a, b) { return WT[b.i] - WT[a.i]; }); }
    function search(b, p, depth, alpha, beta) {
      var moves = legalMoves(b, p);
      if (depth <= 0) return evaluate(b, p);
      if (!moves.length) {
        if (legalMoves(b, opp(p)).length) return -search(b, opp(p), depth - 1, -beta, -alpha);
        return terminal(b, p);
      }
      order(moves);
      var best = -Infinity;
      for (var i = 0; i < moves.length; i++) {
        var nb = apply(b, moves[i].r, moves[i].c, p);
        var v = -search(nb, opp(p), depth - 1, -beta, -alpha);
        if (v > best) best = v;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }
    function choose(b, p, diff) {
      var moves = legalMoves(b, p);
      if (!moves.length) return null;
      var depth = diff === 1 ? 1 : (diff === 2 ? 3 : 4);
      var scored = [], alpha = -Infinity;
      order(moves);
      for (var i = 0; i < moves.length; i++) {
        var nb = apply(b, moves[i].r, moves[i].c, p);
        var v = -search(nb, opp(p), depth - 1, -Infinity, -alpha);
        scored.push({ m: moves[i], v: v });
        if (v > alpha) alpha = v;
      }
      var pool = diff === 1 ? scored.filter(function (x) { return x.v >= alpha - 12; })
                            : scored.filter(function (x) { return x.v >= alpha - 1; });
      return pool[(Math.random() * pool.length) | 0].m;
    }
    return { N: N, idx: idx, opp: opp, initial: initial, fromStr: fromStr, toStr: toStr,
             flipsAt: flipsAt, legalMoves: legalMoves, apply: apply, count: count,
             evaluate: evaluate, search: search, choose: choose, WT: WT };
  })();

  function html() {
    var diffOpts = [['1', '简单'], ['2', '普通'], ['3', '困难']].map(function (d) {
      return '<button type="button" class="ot-diff" data-otdiff="' + d[0] + '">' + d[1] + '</button>';
    }).join('');
    function exCell(c) {
      return '<span class="ot-exc">' + (c === 'dot' ? '<i class="ot-dot"></i>' : '<i class="ot-disc ' + c + '"></i>') + '</span>';
    }
    function exStrip(arr) { return '<span class="ot-ex-strip">' + arr.map(exCell).join('') + '</span>'; }
    return '<div class="g-app ot-app" tabindex="-1">' +
      '<div class="g-head">' +
        '<div class="g-brand ot-brand">黑白棋</div>' +
        '<div class="ot-pills">' +
          '<span class="ot-pill ot-pblack"><i class="ot-mini b"></i>黑 <b class="ot-bn">2</b></span>' +
          '<span class="ot-pill ot-pwhite"><i class="ot-mini w"></i>白 <b class="ot-wn">2</b></span>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar ot-bar">' +
        '<div class="ot-diffwrap" role="group" aria-label="难度">' + diffOpts + '</div>' +
        '<button type="button" class="g-btn ot-help-btn">怎么玩</button>' +
        '<button type="button" class="g-btn ot-undo">悔棋</button>' +
        '<button type="button" class="g-btn g-new ot-new">新对局</button>' +
      '</div>' +
      '<div class="ot-meta"><span class="ot-hint">' + HINT0 + '</span><span class="ot-turn">轮到你（黑）</span></div>' +
      '<div class="ot-board-wrap"><div class="ot-board"></div>' +
        '<div class="g-over ot-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts"><button type="button" class="g-btn ot-again">再来一局</button></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="ot-help" hidden>' +
        '<div class="ot-help-card" role="dialog" aria-modal="true" aria-label="黑白棋怎么玩">' +
          '<button type="button" class="ot-help-x" aria-label="关闭">×</button>' +
          '<h3 class="ot-help-t">怎么玩黑白棋</h3>' +
          '<p class="ot-help-sub">1 分钟看懂，其实很简单</p>' +
          '<ol class="ot-rules">' +
            '<li><b>你执黑子先下</b>，电脑执白子。终局时棋盘上谁的子多，谁就赢。</li>' +
            '<li>每步只能下在<b>绿点</b>上：新下的黑子，要和场上已有的一颗黑子，把<b>一串白子夹在中间</b>（横、竖、斜着夹都行）。</li>' +
            '<li>落子后，被夹住的白子<b>全部翻成黑子</b>。电脑落子时也会反过来夹你的子，所以要想一想再落。</li>' +
            '<li>轮到你却没有绿点＝自动跳过；双方都无处可下就结束，<b>子多的一方获胜</b>。</li>' +
          '</ol>' +
          '<div class="ot-ex">' +
            '<div class="ot-ex-line"><span class="ot-ex-lbl">落子前</span>' + exStrip(['b', 'w', 'w', 'dot']) + '</div>' +
            '<div class="ot-ex-line"><span class="ot-ex-lbl">落子后</span>' + exStrip(['b', 'b', 'b', 'b']) + '</div>' +
            '<p class="ot-ex-cap">黑子下在右端绿点，把中间两颗白子「夹」住，它们就立刻翻成黑子。</p>' +
          '</div>' +
          '<button type="button" class="g-btn g-new ot-help-ok">知道了</button>' +
        '</div>' +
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

    var wrapEl = el.querySelector('.ot-board-wrap'), boardEl = el.querySelector('.ot-board');
    var bnEl = el.querySelector('.ot-bn'), wnEl = el.querySelector('.ot-wn'), turnEl = el.querySelector('.ot-turn');
    var hintEl = el.querySelector('.ot-hint');
    var overlay = el.querySelector('.ot-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var againBtn = el.querySelector('.ot-again'), undoBtn = el.querySelector('.ot-undo'), newBtn = el.querySelector('.ot-new');
    var helpBtn = el.querySelector('.ot-help-btn'), helpBox = el.querySelector('.ot-help'), helpCard = el.querySelector('.ot-help-card');
    var helpX = el.querySelector('.ot-help-x'), helpOk = el.querySelector('.ot-help-ok');
    var diffBtns = el.querySelectorAll('[data-otdiff]');

    var b = null, turn = 1, diff = 2, over = false, thinking = false;
    var hist = [], hintTimer = 0, aiTimer = 0;

    function readSave() {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        var d = typeof o.d === 'string' && o.d.length === 64 && /^[012]{64}$/.test(o.d) ? o.d : '';
        var df = [1, 2, 3].indexOf(o.diff | 0) >= 0 ? (o.diff | 0) : 2;
        return { d: d, turn: o.turn === 2 ? 2 : 1, diff: df };
      } catch (e) { return { d: '', turn: 1, diff: 2 }; }
    }
    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify({ d: OthelloEngine.toStr(b), turn: turn, diff: diff, over: over })); } catch (e) {}
    }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        hintEl.classList.remove('hot');
        if (!over) hintEl.textContent = HINT0;
      }, 1800);
    }

    // ---------- 棋盘自适应：格径按可用宽高的较小者，8 格 + 7 缝隙 + 16 内边距，范围 28~60px ----------
    function measure() {
      if (!b) return;
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var s = Math.floor((Math.min(w, h) - 23) / 8);
      if (s < 28) s = 28;
      if (s > 60) s = 60;
      app.style.setProperty('--ot-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 画盘：hl 里标出的格子（新落子 + 被翻的子）播翻面动画 ----------
    function draw(hl) {
      boardEl.innerHTML = '';
      boardEl.style.gridTemplateColumns = 'repeat(8, var(--ot-cell))';
      var dots = {};
      if (!over && !thinking && turn === 1) {
        var lm = OthelloEngine.legalMoves(b, 1);
        for (var q = 0; q < lm.length; q++) dots[lm[q].i] = 1;
      }
      for (var i = 0; i < 64; i++) {
        var cell = document.createElement('div');
        cell.className = 'ot-c';
        if (b[i] === 1) { var dk = document.createElement('i'); dk.className = 'ot-disc b'; cell.appendChild(dk); }
        else if (b[i] === 2) { var wh = document.createElement('i'); wh.className = 'ot-disc w'; cell.appendChild(wh); }
        else if (dots[i]) { var dt = document.createElement('i'); dt.className = 'ot-dot'; cell.appendChild(dt); cell.classList.add('can'); }
        if (hl && hl[i]) cell.classList.add('ot-flip');
        boardEl.appendChild(cell);
      }
    }
    function updateTop() {
      var c = OthelloEngine.count(b);
      bnEl.textContent = c.black; wnEl.textContent = c.white;
      turnEl.textContent = over ? '对局结束' : (thinking ? '电脑思考中…' : (turn === 1 ? '轮到你（黑）' : '轮到电脑（白）'));
      undoBtn.disabled = hist.length === 0 || over || thinking;
      for (var i = 0; i < diffBtns.length; i++) diffBtns[i].classList.toggle('on', +diffBtns[i].getAttribute('data-otdiff') === diff);
    }
    function newGame() {
      clearTimeout(aiTimer);
      b = OthelloEngine.initial(); turn = 1; over = false; thinking = false; hist = [];
      overlay.hidden = true; overlay.className = 'ot-over g-over';
      hintEl.textContent = HINT0; hintEl.classList.remove('hot');
      draw(); updateTop(); measure(); persist();
    }
    function finish() {
      over = true; thinking = false;
      var c = OthelloEngine.count(b);
      var res = c.black > c.white ? 'win' : (c.black < c.white ? 'lose' : 'draw');
      overTitle.textContent = res === 'win' ? '你赢了！' : (res === 'lose' ? '电脑获胜' : '平局');
      overTitle.className = 'g-over-title ot-' + res;
      overSub.textContent = '黑 ' + c.black + ' : ' + c.white + ' 白' + (res === 'win' ? '，漂亮的一局！' : (res === 'lose' ? '，再来一局扳回来' : '，旗鼓相当'));
      overlay.className = 'ot-over g-over in';
      overlay.hidden = false;
      updateTop(); persist();
    }
    function nextTurn() {
      turn = OthelloEngine.opp(turn);
      if (!OthelloEngine.legalMoves(b, turn).length) {
        if (!OthelloEngine.legalMoves(b, OthelloEngine.opp(turn)).length) { finish(); return; }
        flashHint((turn === 1 ? '你' : '电脑') + '无处可下，自动跳过');
        turn = OthelloEngine.opp(turn);
      }
      updateTop();
      if (turn === 2) scheduleAI();
    }
    function playMove(m, who) {
      var hl = {};
      for (var i = 0; i < m.flips.length; i++) hl[m.flips[i]] = 1;
      hl[m.i] = 1;
      if (who === 1) hist.push(OthelloEngine.toStr(b));
      var firstMove = who === 1 && hist.length === 1;
      b = OthelloEngine.apply(b, m.r, m.c, who);
      nextTurn(); draw(hl); persist();   // 先定下最终轮次再绘，合法落点提示才跟着当前行棋方刷新
      if (firstMove) flashHint('看，被夹住的白子翻成黑子了');
    }
    function scheduleAI() {
      thinking = true; updateTop();
      clearTimeout(aiTimer);
      aiTimer = setTimeout(function () {
        if (over) { thinking = false; return; }
        var m = OthelloEngine.choose(b, 2, diff);
        thinking = false;
        if (!m) { nextTurn(); return; }
        playMove(m, 2);
      }, diff === 3 ? 420 : (diff === 2 ? 260 : 160));
    }

    boardEl.addEventListener('click', function (e) {
      if (over || thinking || turn !== 1) return;
      var cell = e.target.closest && e.target.closest('.ot-c');
      if (!cell) return;
      var i = Array.prototype.indexOf.call(boardEl.children, cell);
      var m = null, lm = OthelloEngine.legalMoves(b, 1);
      for (var k = 0; k < lm.length; k++) if (lm[k].i === i) { m = lm[k]; break; }
      if (!m) { flashHint('这里不能落子，要能夹住至少一颗白子'); return; }
      playMove(m, 1);
    });
    undoBtn.addEventListener('click', function () {
      if (over || thinking || !hist.length) { flashHint('悔棋需电脑走完且至少走过一步'); return; }
      clearTimeout(aiTimer);
      b = OthelloEngine.fromStr(hist.pop());
      turn = 1; over = false; thinking = false;
      overlay.hidden = true;
      draw(); updateTop(); persist();
      flashHint('已悔棋，重新落子吧');
    });
    function showHelp() {
      if (!helpBox) return;
      helpBox.hidden = false; helpBox.classList.add('in');
      if (helpCard) helpCard.scrollTop = 0;
    }
    function hideHelp(mark) {
      if (!helpBox) return;
      helpBox.hidden = true; helpBox.classList.remove('in');
      if (mark) { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {} }
    }
    helpBtn.addEventListener('click', function () { showHelp(); });
    helpX.addEventListener('click', function () { hideHelp(true); flashHint('绿点就是能落子的地方，点一个试试'); });
    helpOk.addEventListener('click', function () { hideHelp(true); flashHint('绿点就是能落子的地方，点一个试试'); });
    helpBox.addEventListener('click', function (e) { if (e.target === helpBox) { hideHelp(true); flashHint('绿点就是能落子的地方，点一个试试'); } });
    newBtn.addEventListener('click', function () { newGame(); flashHint('新对局开始，黑棋（你）先手'); });
    againBtn.addEventListener('click', function () { newGame(); });
    for (var di = 0; di < diffBtns.length; di++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          diff = +btn.getAttribute('data-otdiff');
          updateTop(); persist();
          flashHint('难度已切换为「' + btn.textContent + '」，下一手生效');
        });
      })(diffBtns[di]);
    }

    // 首次进入自动弹「怎么玩」规则卡（与手机端一致；关掉后记 1 不再自动弹）
    (function () {
      var seen = true; try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
      if (!seen) showHelp();
    })();

    var sv = readSave();
    diff = sv.diff;
    if (sv.d) {
      b = OthelloEngine.fromStr(sv.d); turn = sv.turn; over = false; thinking = false; hist = [];
      if (!OthelloEngine.legalMoves(b, 1).length && !OthelloEngine.legalMoves(b, 2).length) b = null;
    }
    if (b) { overlay.hidden = true; draw(); updateTop(); measure(); if (turn === 2) scheduleAI(); }
    else newGame();
  }

  function openOthello() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('othello', '黑白棋', html(), { klass: 'app-othello', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    return el;
  }

  window.XZGameOthello = { open: openOthello };
})();
