// Aunger OS · 小游戏：中国象棋（Xiangqi）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 人机对战：你执红先行、电脑执黑；三档难度（简单 1 层带随机 / 普通 2 层 / 困难 3 层 + 静态搜索）。
// 规则完整：马蹩腿 / 象塞眼不过河 / 炮隔子吃 / 兵过河横走 / 九宫 / 将帅对脸；将死或困毙均判负；60 回合无吃子与三次重复判和。
// 桌面交互：鼠标点己方棋子选中，再点圆点或敌子落子；被将军时将帅抖动 + 上一步虚线框（与手机端一致）。
// 存档 localStorage['xz.xiangqi.v1'] = {d: 难度}（桌面命名空间，与手机 .ios.v1 隔离）。
(function () {
  if (window.XZGameXiangqi) return;

  var KEY = 'xz.xiangqi.v1';
  var HINT0 = '点己方棋子选中，再点圆点或敌子落子';

var XQ_GLYPH = { K: '帅', A: '仕', B: '相', N: '马', R: '车', C: '炮', P: '兵', k: '将', a: '士', b: '象', n: '马', r: '车', c: '炮', p: '卒' };
var XQ_DIFF_NAME = { 1: '简单', 2: '普通', 3: '困难' };

var XiangqiEngine = (function () {
  var MATE = 100000, INF = 1e9, nodes = 0;
  var VAL = { k: 6000, r: 900, c: 450, n: 400, b: 200, a: 200, p: 100 };

  function isRed(p) { return p >= 'A' && p <= 'Z'; }
  function sideOf(p) { return isRed(p) ? 'r' : 'b'; }
  function inBoard(r, c) { return r >= 0 && r < 10 && c >= 0 && c < 9; }
  function inPalace(side, r, c) { return c >= 3 && c <= 5 && (side === 'r' ? r >= 7 && r <= 9 : r >= 0 && r <= 2); }
  // 马：[行移, 列移, 马腿行偏移, 马腿列偏移]
  var KN = [[-2, -1, -1, 0], [-2, 1, -1, 0], [-1, -2, 0, -1], [-1, 2, 0, 1], [1, -2, 0, -1], [1, 2, 0, 1], [2, -1, 1, 0], [2, 1, 1, 0]];
  var RD = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var AD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  var BD = [[-2, -2], [-2, 2], [2, -2], [2, 2]];

  function startState() {
    var rows = ['rnbakabnr', '.........', '.c.....c.', 'p.p.p.p.p', '.........', '.........', 'P.P.P.P.P', '.C.....C.', '.........', 'RNBAKABNR'];
    var b = [], r, c;
    for (r = 0; r < 10; r++) for (c = 0; c < 9; c++) b.push(rows[r].charAt(c) === '.' ? '' : rows[r].charAt(c));
    return { b: b, turn: 'r', half: 0, plies: 0 };
  }
  function cloneState(s) { return { b: s.b.slice(), turn: s.turn, half: s.half, plies: s.plies }; }
  // 文本棋盘：90 字符（'.' 为空，可带 '/' 分行），仅用于本地验收/调试载入残局
  function fromText(txt, turn) {
    var s = txt.replace(/\//g, ''), b = [], i, ch;
    for (i = 0; i < 90; i++) { ch = s.charAt(i); b.push(!ch || ch === '.' ? '' : ch); }
    return { b: b, turn: turn || 'r', half: 0, plies: 0 };
  }
  function posKey(s) { return s.b.join('') + s.turn; }
  function findKing(b, side) {
    var k = side === 'r' ? 'K' : 'k';
    for (var i = 0; i < 90; i++) if (b[i] === k) return i;
    return -1;
  }
  // 目标格 sq 是否被 by 方攻击：从 sq 向外定向扫描（车/炮/对脸四向射线 + 马/兵/士/象/将反查）
  function isAttacked(b, sq, by) {
    if (sq < 0) return false;
    var r = (sq / 9) | 0, c = sq % 9, nr, nc, p, d, k, cnt, hr, hc;
    var R = by === 'r' ? 'R' : 'r', C = by === 'r' ? 'C' : 'c', N = by === 'r' ? 'N' : 'n', P = by === 'r' ? 'P' : 'p',
        B = by === 'r' ? 'B' : 'b', A = by === 'r' ? 'A' : 'a', K = by === 'r' ? 'K' : 'k';
    // 车 / 炮 / 将帅对脸：第一个子若是车→被攻；越过第一个子（炮架）后第一个子若是炮→被攻；纵向第一个子若是对方将→对脸
    for (d = 0; d < 4; d++) {
      nr = r + RD[d][0]; nc = c + RD[d][1]; cnt = 0;
      while (inBoard(nr, nc)) {
        p = b[nr * 9 + nc];
        if (p) {
          if (cnt === 0) {
            if (p === R) return true;
            if (d < 2 && p === K) return true;
            cnt = 1;
          } else {
            if (p === C) return true;
            break;
          }
        }
        nr += RD[d][0]; nc += RD[d][1];
      }
    }
    // 将/帅贴身一格
    for (d = 0; d < 4; d++) {
      nr = r + RD[d][0]; nc = c + RD[d][1];
      if (inBoard(nr, nc) && b[nr * 9 + nc] === K) return true;
    }
    // 兵/卒：正面来的兵 + 已过河兵横向
    if (by === 'r') {
      if (r + 1 < 10 && b[(r + 1) * 9 + c] === P) return true;
      if (r <= 4 && ((c > 0 && b[r * 9 + c - 1] === P) || (c < 8 && b[r * 9 + c + 1] === P))) return true;
    } else {
      if (r - 1 >= 0 && b[(r - 1) * 9 + c] === P) return true;
      if (r >= 5 && ((c > 0 && b[r * 9 + c - 1] === P) || (c < 8 && b[r * 9 + c + 1] === P))) return true;
    }
    // 士：九宫内斜一格
    if (inPalace(by, r, c)) {
      for (d = 0; d < 4; d++) {
        nr = r + AD[d][0]; nc = c + AD[d][1];
        if (inBoard(nr, nc) && b[nr * 9 + nc] === A) return true;
      }
    }
    // 象：田字对角，塞眼不攻，且不能过河
    if (by === 'r' ? r >= 5 : r <= 4) {
      for (d = 0; d < 4; d++) {
        hr = r + BD[d][0]; hc = c + BD[d][1];
        if (inBoard(hr, hc) && b[hr * 9 + hc] === B && !b[(r + BD[d][0] / 2) * 9 + c + BD[d][1] / 2]) return true;
      }
    }
    // 马：日字，蹩马腿不攻
    for (k = 0; k < 8; k++) {
      hr = r - KN[k][0]; hc = c - KN[k][1];
      if (!inBoard(hr, hc) || b[hr * 9 + hc] !== N) continue;
      if (!b[(hr + KN[k][2]) * 9 + hc + KN[k][3]]) return true;
    }
    return false;
  }
  function inCheck(st) { return isAttacked(st.b, findKing(st.b, st.turn), st.turn === 'r' ? 'b' : 'r'); }

  function genPseudo(st) {
    var b = st.b, side = st.turn, ms = [], i, r, c, p, up, k, nr, nc, t, d, pr, pc;
    function push(nr, nc) {
      if (!inBoard(nr, nc)) return;
      var q = b[nr * 9 + nc];
      if (q && (isRed(q) ? 'r' : 'b') === side) return;
      ms.push({ f: i, t: nr * 9 + nc });
    }
    for (i = 0; i < 90; i++) {
      p = b[i]; if (!p || (isRed(p) ? 'r' : 'b') !== side) continue;
      r = (i / 9) | 0; c = i % 9; up = p.toUpperCase();
      if (up === 'K') {
        for (d = 0; d < 4; d++) { nr = r + RD[d][0]; nc = c + RD[d][1]; if (inPalace(side, nr, nc)) push(nr, nc); }
      } else if (up === 'A') {
        for (d = 0; d < 4; d++) { nr = r + AD[d][0]; nc = c + AD[d][1]; if (inPalace(side, nr, nc)) push(nr, nc); }
      } else if (up === 'B') {
        for (d = 0; d < 4; d++) {
          nr = r + BD[d][0]; nc = c + BD[d][1];
          if (!inBoard(nr, nc) || (side === 'r' ? nr < 5 : nr > 4)) continue;
          if (b[(r + BD[d][0] / 2) * 9 + c + BD[d][1] / 2]) continue;
          push(nr, nc);
        }
      } else if (up === 'N') {
        for (k = 0; k < 8; k++) {
          pr = r + KN[k][2]; pc = c + KN[k][3];
          if (!inBoard(pr, pc) || b[pr * 9 + pc]) continue;
          push(r + KN[k][0], c + KN[k][1]);
        }
      } else if (up === 'R') {
        for (d = 0; d < 4; d++) {
          nr = r + RD[d][0]; nc = c + RD[d][1];
          while (inBoard(nr, nc)) {
            t = b[nr * 9 + nc];
            if (t) { if ((isRed(t) ? 'r' : 'b') !== side) ms.push({ f: i, t: nr * 9 + nc }); break; }
            ms.push({ f: i, t: nr * 9 + nc });
            nr += RD[d][0]; nc += RD[d][1];
          }
        }
      } else if (up === 'C') {
        for (d = 0; d < 4; d++) {
          nr = r + RD[d][0]; nc = c + RD[d][1];
          while (inBoard(nr, nc)) {   // 炮架之前：只能走空位，不能吃
            if (b[nr * 9 + nc]) break;
            ms.push({ f: i, t: nr * 9 + nc });
            nr += RD[d][0]; nc += RD[d][1];
          }
          if (!inBoard(nr, nc)) continue;
          nr += RD[d][0]; nc += RD[d][1];   // 越过炮架，找第一个子
          while (inBoard(nr, nc)) {
            t = b[nr * 9 + nc];
            if (t) { if ((isRed(t) ? 'r' : 'b') !== side) ms.push({ f: i, t: nr * 9 + nc }); break; }
            nr += RD[d][0]; nc += RD[d][1];
          }
        }
      } else if (up === 'P') {
        if (side === 'r') {
          push(r - 1, c);
          if (r <= 4) { push(r, c - 1); push(r, c + 1); }   // 过河后可横走（红过河 = 行 ≤ 4）
        } else {
          push(r + 1, c);
          if (r >= 5) { push(r, c - 1); push(r, c + 1); }
        }
      }
    }
    return ms;
  }
  function applyMove(st, m) {
    var b = st.b.slice(), cap = b[m.t] !== '';
    b[m.t] = b[m.f]; b[m.f] = '';
    return { b: b, turn: st.turn === 'r' ? 'b' : 'r', half: cap ? 0 : st.half + 1, plies: st.plies + 1 };
  }
  function legalMoves(st) {
    var ps = genPseudo(st), out = [], i, ns, me = st.turn, opp = me === 'r' ? 'b' : 'r';
    for (i = 0; i < ps.length; i++) {
      ns = applyMove(st, ps[i]);
      if (!isAttacked(ns.b, findKing(ns.b, me), opp)) out.push(ps[i]);
    }
    return out;
  }

  // ---------- AI：子力 + 位置表（红方视角，90 格；黑方镜像取值） ----------
  var PST = (function () {
    var p = [], n = [], c = [], r = [], b = [], a = [], k = [], i, rr, cc, cw, cross;
    for (i = 0; i < 90; i++) {
      rr = (i / 9) | 0; cc = i % 9; cw = 4 - Math.abs(cc - 4);
      cross = rr <= 4;
      p.push(cross ? 70 + (4 - rr) * 12 + cw * 4 : (rr === 5 ? 10 : 0));   // 兵：过河加分，越逼近九宫越值钱，中路兵略贵
      n.push(cw * 5 + Math.max(0, 6 - rr) * 5 + (cross ? 14 : 0));        // 马：居中 + 过河
      c.push(cw * 5 + Math.max(0, 7 - rr) * 3 + (cross ? 6 : 0));         // 炮：中路 + 过河
      r.push(cw * 4 + Math.max(0, 7 - rr) * 3 + (cross ? 8 : 0));         // 车：居中 + 过河
      b.push(rr === 7 && cc === 4 ? 8 : ((rr === 5 && (cc === 2 || cc === 6)) ? 4 : 0));   // 象：中象位 / 过河象位略加
      a.push(rr === 8 && cc === 4 ? 10 : 0);                                                   // 士：撑中士位略加
      k.push(-Math.abs(rr - 9) * 16 - Math.abs(cc - 4) * 4);                                    // 将帅：宜留守底线，离开底线明显扣分
    }
    return { p: p, n: n, c: c, r: r, b: b, a: a, k: k };
  })();
  function evalRed(st) {
    var b = st.b, s = 0, i, p, lt, rr, cc, j;
    for (i = 0; i < 90; i++) {
      p = b[i]; if (!p) continue;
      lt = p.toLowerCase();
      if (isRed(p)) s += VAL[lt] + PST[lt][i];
      else { rr = (i / 9) | 0; cc = i % 9; j = (9 - rr) * 9 + cc; s -= VAL[lt] + PST[lt][j]; }
    }
    return s;
  }
  function evalSTM(st) { var e = evalRed(st); return st.turn === 'r' ? e : -e; }
  function moveScore(st, m) {
    var v = st.b[m.t], sc = 0;
    if (v) sc += 10000 + 10 * VAL[v.toLowerCase()] - VAL[st.b[m.f].toLowerCase()];
    return sc;
  }
  function orderMoves(st, ms) {
    var arr = [], i;
    for (i = 0; i < ms.length; i++) arr.push({ m: ms[i], s: moveScore(st, ms[i]) });
    arr.sort(function (a, b) { return b.s - a.s; });
    return arr;
  }
  // 静态搜索：只延伸吃子（限 8 层，防连环吃爆炸）
  function quiesce(st, alpha, beta, ply) {
    nodes++;
    var stand = evalSTM(st);
    if (ply > 8) return stand;
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    var ps = genPseudo(st), caps = [], i, m, ns, me = st.turn, opp = me === 'r' ? 'b' : 'r', sc;
    for (i = 0; i < ps.length; i++) {
      m = ps[i]; if (!st.b[m.t]) continue;
      ns = applyMove(st, m);
      if (isAttacked(ns.b, findKing(ns.b, me), opp)) continue;
      caps.push({ m: m, s: moveScore(st, m) });
    }
    caps.sort(function (a, b) { return b.s - a.s; });
    for (i = 0; i < caps.length; i++) {
      ns = applyMove(st, caps[i].m);
      sc = -quiesce(ns, -beta, -alpha, ply + 1);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  function ab(st, depth, alpha, beta, ply) {
    nodes++;
    if (depth <= 0) return quiesce(st, alpha, beta, ply);
    var ms = legalMoves(st), ord, i, ns, sc;
    if (!ms.length) return -(MATE - ply);   // 象棋：将死或困毙都算负
    ord = orderMoves(st, ms);
    for (i = 0; i < ord.length; i++) {
      ns = applyMove(st, ord[i].m);
      sc = -ab(ns, depth - 1, -beta, -alpha, ply + 1);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  // 三档：简单=1 层 + 大随机（会送子，适合新手）；普通=2 层 + 静态搜索；困难=3 层 + 静态搜索
  function think(st, level) {
    nodes = 0;
    var ms = legalMoves(st);
    if (!ms.length) return null;
    var depth = level >= 3 ? 3 : level, margin = level === 1 ? 80 : level === 2 ? 20 : 6;
    var ord = orderMoves(st, ms), i, sc, res = [], ns, best = -INF, pool;
    if (depth === 1) {
      for (i = 0; i < ord.length; i++) res.push({ m: ord[i].m, s: -evalSTM(applyMove(st, ord[i].m)) });
    } else {
      // 根节点每步都全窗口求精确分（同国际象棋踩过的坑：沿用收紧后的 alpha 会把败着和最佳分并列）
      for (i = 0; i < ord.length; i++) {
        ns = applyMove(st, ord[i].m);
        sc = -ab(ns, depth - 1, -INF, INF, 1);
        res.push({ m: ord[i].m, s: sc });
      }
    }
    for (i = 0; i < res.length; i++) if (res[i].s > best) best = res[i].s;
    pool = res.filter(function (x) { return x.s >= best - margin; });
    return { move: pool[Math.floor(Math.random() * pool.length)].m, score: best, nodes: nodes };
  }

  return {
    start: startState, clone: cloneState, fromText: fromText, key: posKey, isRed: isRed, sideOf: sideOf,
    legal: legalMoves, apply: applyMove, inCheck: inCheck, findKing: findKing, think: think, evalRed: evalRed,
    perft: function (st, d) {
      if (d === 0) return 1;
      var ms = legalMoves(st), n = 0, i;
      if (d === 1) return ms.length;
      for (i = 0; i < ms.length; i++) n += this.perft(applyMove(st, ms[i]), d - 1);
      return n;
    }
  };
})();

// 棋盘线稿（SVG 铺满棋盘：viewBox 以格心为整数坐标，-0.5..8.5 × -0.5..9.5 恰为 9×10 格）
function xqBoardSvg() {
  var s = '', c, r, i, k, sx, sy, px, py, cx, cy, pts, d, thick;
  for (r = 0; r < 10; r++) s += '<line x1="0" y1="' + r + '" x2="8" y2="' + r + '"/>';
  for (c = 0; c < 9; c++) {
    if (c === 0 || c === 8) s += '<line x1="' + c + '" y1="0" x2="' + c + '" y2="9"/>';
    else s += '<line x1="' + c + '" y1="0" x2="' + c + '" y2="4"/><line x1="' + c + '" y1="5" x2="' + c + '" y2="9"/>';   // 河界断开
  }
  // 九宫斜线
  s += '<line x1="3" y1="0" x2="5" y2="2"/><line x1="5" y1="0" x2="3" y2="2"/><line x1="3" y1="7" x2="5" y2="9"/><line x1="5" y1="7" x2="3" y2="9"/>';
  // 炮位 / 兵位的十字花
  pts = [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]];
  thick = '<g fill="none" stroke="#8a6134" stroke-width="0.04" stroke-linecap="round">';
  for (i = 0; i < pts.length; i++) {
    cx = pts[i][0]; cy = pts[i][1];
    for (k = 0; k < 4; k++) {
      sx = (k & 1) ? 1 : -1; sy = (k & 2) ? 1 : -1;
      if ((cx === 0 && sx < 0) || (cx === 8 && sx > 0)) continue;
      px = cx + sx * 0.15; py = cy + sy * 0.15;
      d = 'M' + (px - sx * 0.17).toFixed(2) + ' ' + py + 'L' + px.toFixed(2) + ' ' + py + 'L' + px.toFixed(2) + ' ' + (py - sy * 0.17).toFixed(2);
      thick += '<path d="' + d + '"/>';
    }
  }
  thick += '</g>';
  return '<svg class="xq-lines" viewBox="-0.5 -0.5 9 10" preserveAspectRatio="none" aria-hidden="true">' +
    '<g fill="none" stroke="#8a6134" stroke-width="0.042" stroke-linecap="round">' + s + '</g>' + thick +
    '<rect x="-0.17" y="-0.17" width="8.34" height="9.34" rx="0.12" fill="none" stroke="#7a5329" stroke-width="0.085"/>' +
    '<text x="2" y="4.5" dy="0.2" text-anchor="middle" font-size="0.6" fill="#9a6b3a" fill-opacity="0.72" font-family="KaiTi,STKaiti,SimSun,serif" letter-spacing="0.34">楚 河</text>' +
    '<text x="6.35" y="4.5" dy="0.2" text-anchor="middle" font-size="0.6" fill="#9a6b3a" fill-opacity="0.72" font-family="KaiTi,STKaiti,SimSun,serif" letter-spacing="0.34">汉 界</text>' +
  '</svg>';
}

  function html() {
    var cells = '', i, r, c;
    for (i = 0; i < 90; i++) {
      r = (i / 9) | 0; c = i % 9;
      cells += '<button type="button" class="xq-pt" data-i="' + i + '" aria-label="第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列"></button>';
    }
    return '<div class="g-app xq-app" tabindex="-1">' +
      '<div class="g-head xq-head">' +
        '<div class="g-brand xq-brand">中国象棋</div>' +
        '<span class="xq-status"><i class="xq-dot"></i><b class="xq-st-t">轮到你走棋</b></span>' +
      '</div>' +
      '<div class="g-bar xq-bar">' +
        '<div class="xq-seg" role="group" aria-label="难度">' +
          '<button type="button" class="xq-diff" data-d="1">简单</button>' +
          '<button type="button" class="xq-diff" data-d="2">普通</button>' +
          '<button type="button" class="xq-diff" data-d="3">困难</button>' +
        '</div>' +
        '<button type="button" class="g-btn xq-undo">悔棋</button>' +
        '<button type="button" class="g-btn g-new xq-new">新对局</button>' +
      '</div>' +
      '<div class="xq-meta"><span class="xq-hint">' + HINT0 + '</span><span class="xq-round">第 <b>1</b> 回合</span></div>' +
      '<div class="xq-board-wrap"><div class="xq-stage">' +
        '<div class="xq-board">' + xqBoardSvg() + '<div class="xq-grid">' + cells + '</div></div>' +
        '<div class="g-over xq-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts"><button type="button" class="g-btn g-again xq-again">再来一局</button><button type="button" class="g-btn xq-undo-over">悔棋</button></div>' +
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

    var CS = XiangqiEngine, HUMAN = 'r', AI = 'b';
    var wrapEl = el.querySelector('.xq-board-wrap'), gridEl = el.querySelector('.xq-grid');
    var ptEls = [].slice.call(el.querySelectorAll('.xq-pt'));
    var segEls = [].slice.call(el.querySelectorAll('.xq-diff'));
    var statusEl = el.querySelector('.xq-status'), stTxt = el.querySelector('.xq-st-t');
    var hintEl = el.querySelector('.xq-hint'), roundEl = el.querySelector('.xq-round b');
    var overlay = el.querySelector('.xq-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var againBtn = overlay.querySelector('.xq-again'), undoOverBtn = overlay.querySelector('.xq-undo-over');
    var undoBtn = el.querySelector('.xq-undo'), newBtn = el.querySelector('.xq-new');

    var st, hist = [], keys = [], sel = -1, targets = {}, last = null, curLegal = [];
    var busy = false, over = false, resultShort = '', difficulty = 2, thinkTok = 0, hintTimer = 0;
    var shakeTimer = 0, shakeSq = -1;

    // ---------- 存档：只记难度 ----------
    (function () {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}');
        var d = o && (o.d | 0);
        if (d >= 1 && d <= 3) difficulty = d;
      } catch (e) {}
    })();
    function saveDiff() { try { localStorage.setItem(KEY, JSON.stringify({ d: difficulty })); } catch (e) {} }

    // ---------- 棋盘自适应：9×10 格，格径取可用宽高的较小者，范围 24~46px ----------
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var M = 4;
      var s = Math.floor(Math.min((w - 2 * M) / 9, (h - 2 * M) / 10));
      if (s < 24) s = 24;
      if (s > 46) s = 46;
      app.style.setProperty('--xq-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 提示 / 状态 ----------
    function roundNo() { return Math.floor(st.plies / 2) + 1; }
    function baseHint() {
      if (over) return '';
      if (CS.inCheck(st)) return st.turn === HUMAN ? '将军！你的帅正被攻击，必须应将' : '将军！';
      return HINT0;
    }
    function setHint() { hintEl.textContent = baseHint(); }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        hintEl.classList.remove('hot');
        if (!over) setHint();
      }, 1400);
    }
    function updateStatus() {
      roundEl.textContent = roundNo();
      var msg, cls = '';
      if (over) { msg = resultShort; cls = 'over'; }
      else if (busy) { msg = 'AI 思考中…'; cls = 'think'; }
      else if (CS.inCheck(st)) { msg = '将军！该你应将'; cls = 'check'; }
      else if (st.turn === HUMAN) { msg = '轮到你走棋'; cls = ''; }
      else { msg = 'AI 走棋'; cls = 'think'; }
      stTxt.textContent = msg;
      statusEl.className = 'xq-status' + (cls ? ' ' + cls : '');
      undoBtn.disabled = !hist.length;
      undoOverBtn.disabled = !hist.length;
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === difficulty);
    }

    // ---------- 绘制 ----------
    function paint() {
      var checkSq = CS.inCheck(st) ? CS.findKing(st.b, st.turn) : -1, i, se, p, cls;
      for (i = 0; i < 90; i++) {
        se = ptEls[i]; p = st.b[i];
        cls = 'xq-pt';
        if (i === sel) cls += ' sel';
        if (targets[i]) cls += p ? ' cap' : ' mv';
        if (last && (i === last.f || i === last.t)) cls += ' last';
        if (i === checkSq) cls += ' chk';
        if (i === shakeSq) cls += ' shake';
        se.className = cls;
        if (se.__p !== p) {
          se.__p = p;
          se.innerHTML = p ? '<span class="xq-pc ' + (CS.isRed(p) ? 'r' : 'b') + '">' + XQ_GLYPH[p] + '</span>' : '';
        }
      }
      updateStatus();
    }
    // 被将军时将/帅抖一下：只在走完一步进入将军状态时调用一次
    function clearShake() {
      clearTimeout(shakeTimer);
      if (shakeSq >= 0) ptEls[shakeSq].classList.remove('shake');
      shakeSq = -1;
    }
    function shakeKing() {
      var k = CS.inCheck(st) ? CS.findKing(st.b, st.turn) : -1, node = k >= 0 ? ptEls[k] : null, i;
      if (!node) return;
      clearTimeout(shakeTimer);
      for (i = 0; i < 90; i++) ptEls[i].classList.remove('shake');
      void node.offsetWidth;   // 强制回流，保证连续两次被将军也能重新触发动画
      shakeSq = k;
      node.classList.add('shake');
      shakeTimer = setTimeout(function () { node.classList.remove('shake'); if (shakeSq === k) shakeSq = -1; }, 500);
    }
    function clearSel() { sel = -1; targets = {}; paint(); }
    function selectSq(i) {
      sel = i; targets = {};
      curLegal = CS.legal(st);
      for (var k = 0; k < curLegal.length; k++) if (curLegal[k].f === i) targets[curLegal[k].t] = 1;
      paint();
    }

    // ---------- 回合与胜负 ----------
    function pushHist() {
      hist.push({ st: st, keys: keys.slice(), last: last ? { f: last.f, t: last.t } : null });
      if (hist.length > 240) hist.shift();
    }
    function keyCount(k) { var n = 0; for (var i = 0; i < keys.length; i++) if (keys[i] === k) n++; return n; }
    function doMove(m) {
      pushHist();
      last = { f: m.f, t: m.t };
      st = CS.apply(st, m);
      keys.push(CS.key(st));
      sel = -1; targets = {};
      paint();
      shakeKing();
      afterMove();
    }
    function afterMove() {
      var ms = CS.legal(st), k;
      if (!ms.length) {
        // 象棋规则：将死（被将且无解）与困毙（未被将但无子可走）都判走子方负
        finish(st.turn === HUMAN ? 'lose' : 'win', CS.inCheck(st) ? '将死' : '困毙');
        return;
      }
      if (st.half >= 120) { finish('draw', '60 回合无吃子'); return; }
      k = CS.key(st);
      if (keyCount(k) >= 3) { finish('draw', '三次重复局面'); return; }
      setHint();
      if (st.turn === AI) scheduleAI();
    }
    function finish(kind, how) {
      over = true; busy = false; thinkTok++;
      resultShort = kind === 'win' ? '你赢了' : kind === 'lose' ? '你输了' : '和棋';
      var title, sub, dl = XQ_DIFF_NAME[difficulty];
      if (kind === 'win') { title = how === '将死' ? '将死！你赢了' : '困毙！你赢了'; sub = '第 ' + roundNo() + ' 回合 · ' + dl + '难度'; }
      else if (kind === 'lose') {
        title = how === '将死' ? '被将死了' : '被困毙了';
        sub = '第 ' + roundNo() + ' 回合 · ' + dl + '难度，悔一步再来';
      } else { title = '和棋'; sub = how + '，判和'; }
      overTitle.textContent = title;
      overSub.textContent = sub;
      overlay.className = 'g-over xq-over ' + kind;
      overlay.hidden = false;
      void overlay.offsetWidth;
      overlay.classList.add('in');
      hintEl.textContent = kind === 'win' ? '漂亮！点「再来一局」继续' : kind === 'lose' ? '别灰心，也可以「悔棋」重来' : '势均力敌，和棋收场';
      hintEl.classList.remove('hot');
      clearTimeout(hintTimer);
      paint();
    }
    function scheduleAI() {
      busy = true; updateStatus();
      var tok = ++thinkTok;
      setTimeout(function () {
        if (tok !== thinkTok || over) return;
        var r = CS.think(st, difficulty);
        if (tok !== thinkTok || over) return;
        busy = false;
        if (!r || !r.move) { updateStatus(); return; }
        doMove(r.move);
      }, 260);
    }
    function undo() {
      if (!hist.length) return;
      thinkTok++; busy = false; over = false; resultShort = '';
      clearTimeout(hintTimer); hintEl.classList.remove('hot');
      clearShake();
      while (hist.length) {
        var h = hist.pop();
        st = h.st; keys = h.keys; last = h.last;
        if (st.turn === HUMAN) break;
      }
      sel = -1; targets = {}; curLegal = [];
      overlay.hidden = true; overlay.className = 'g-over xq-over';
      paint(); setHint(); flashHint('已悔棋');
      if (st.turn === AI) scheduleAI();   // 兜底：仅当起始即轮到 AI 的残局（本地调试）悔棋后会停在 AI 回合
    }
    function newGame(quiet) {
      thinkTok++; busy = false; over = false; resultShort = '';
      clearTimeout(hintTimer); hintEl.classList.remove('hot');
      clearShake();
      st = CS.start(); hist = []; keys = [CS.key(st)]; sel = -1; targets = {}; last = null; curLegal = [];
      overlay.hidden = true; overlay.className = 'g-over xq-over';
      paint(); setHint();
      if (!quiet) flashHint('新对局，你执红先行');
      measure();
    }

    // ---------- 交互 ----------
    function onTap(i) {
      if (busy || over) return;
      var p = st.b[i], k;
      if (sel >= 0) {
        if (targets[i]) {
          for (k = 0; k < curLegal.length; k++) if (curLegal[k].f === sel && curLegal[k].t === i) break;
          if (k >= curLegal.length) return;
          var m = curLegal[k];
          sel = -1; targets = {};
          doMove(m);
          return;
        }
        if (p && CS.sideOf(p) === HUMAN) { if (i === sel) clearSel(); else selectSq(i); return; }
        clearSel(); return;
      }
      if (p && CS.sideOf(p) === HUMAN) selectSq(i);
    }
    gridEl.addEventListener('click', function (e) {
      var se = e.target.closest('.xq-pt');
      if (!se) return;
      onTap(+se.getAttribute('data-i'));
    });
    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === difficulty) return;
          difficulty = d; saveDiff(); updateStatus();
          flashHint('难度已切到「' + XQ_DIFF_NAME[d] + '」');
        });
      })(segEls[si]);
    }
    undoBtn.addEventListener('click', undo);
    undoOverBtn.addEventListener('click', undo);
    againBtn.addEventListener('click', function () { newGame(true); flashHint('新对局，你执红先行'); });
    newBtn.addEventListener('click', function () { newGame(); });

    newGame(true);
  }

  function openXiangqi() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('xiangqi', '中国象棋', html(), { klass: 'app-xiangqi', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    return el;
  }

  window.XZGameXiangqi = { open: openXiangqi };
})();
