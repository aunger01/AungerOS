// Aunger OS · 小游戏：国际象棋（Chess）
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 人机对战：你执白先行、电脑执黑；三档难度（简单 1 层带随机 / 普通 2 层 / 困难 3 层 + 静态搜索）。
// 规则完整：王车易位 / 吃过路兵 / 兵升变（四选）/ 将军 / 将杀 / 逼和 / 50 回合 / 三次重复 / 子力不足。
// 桌面交互：鼠标点己方棋子选中，再点圆点或敌子落子；被将军时王棋抖动 + 上一步虚线框（与手机端一致）。
// 存档 localStorage['xz.chess.v1'] = {d: 难度}（桌面命名空间，与手机 .ios.v1 隔离）。
(function () {
  if (window.XZGameChess) return;

  var KEY = 'xz.chess.v1';
  var HINT0 = '点己方棋子选中，再点圆点或敌子落子';

var CH_PIECES = {
  w: {
    k: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.63V6M20 8h5\"/><path fill=\"#fff\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#fff\" d=\"M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g>",
    q: "<g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path d=\"M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m16.5-4.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0\"/><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" d=\"M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0\"/></g>",
    r: "<g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3-3v-4h21v4zm-1-22V9h4v2h5V9h5v2h5V9h4v5\"/><path d=\"m34 14-3 3H14l-3-3\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M31 17v12.5H14V17\"/><path d=\"m31 29.5 1.5 2.5h-20l1.5-2.5\"/><path fill=\"none\" stroke-linejoin=\"miter\" d=\"M11 14h23\"/></g>",
    b: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#fff\" stroke-linecap=\"butt\"><path d=\"M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g>",
    n: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#fff\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#fff\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3\"/><path fill=\"#000\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5\"/></g>",
    p: "<path fill=\"#fff\" stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z\"/>"
  },
  b: {
    k: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.6V6\"/><path fill=\"#000\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#000\" d=\"M11.5 37a22.3 22.3 0 0 0 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path stroke-linejoin=\"miter\" d=\"M20 8h5\"/><path stroke=\"#ececec\" d=\"M32 29.5s8.5-4 6-9.7C34.1 14 25 18 22.5 24.6v2.1-2.1C20 18 9.9 14 7 19.9c-2.5 5.6 4.8 9 4.8 9\"/><path stroke=\"#ececec\" d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g>",
    q: "<g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g stroke=\"none\"><circle cx=\"6\" cy=\"12\" r=\"2.75\"/><circle cx=\"14\" cy=\"9\" r=\"2.75\"/><circle cx=\"22.5\" cy=\"8\" r=\"2.75\"/><circle cx=\"31\" cy=\"9\" r=\"2.75\"/><circle cx=\"39\" cy=\"12\" r=\"2.75\"/></g><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" stroke-linecap=\"butt\" d=\"M11 38.5a35 35 1 0 0 23 0\"/><path fill=\"none\" stroke=\"#ececec\" d=\"M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0m-23 3a35 35 1 0 0 24 0\"/></g>",
    r: "<g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3.5-7 1.5-2.5h17l1.5 2.5zm-.5 4v-4h21v4z\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M14 29.5v-13h17v13z\"/><path stroke-linecap=\"butt\" d=\"M14 16.5 11 14h23l-3 2.5zM11 14V9h4v2h5V9h5v2h5V9h4v5z\"/><path fill=\"none\" stroke=\"#ececec\" stroke-linejoin=\"miter\" stroke-width=\"1\" d=\"M12 35.5h21m-20-4h19m-18-2h17m-17-13h17M11 14h23\"/></g>",
    b: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#000\" stroke-linecap=\"butt\"><path d=\"M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-2 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke=\"#ececec\" stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g>",
    n: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#000\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#000\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-2 2.5-3c1 0 1 3 1 3\"/><path fill=\"#ececec\" stroke=\"#ececec\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.43-9.75a.5 1.5 30 1 1-.86-.5.5 1.5 30 1 1 .86.5\"/><path fill=\"#ececec\" stroke=\"none\" d=\"m24.55 10.4-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34s-5.79-6.64-9.19-7.16z\"/></g>",
    p: "<path stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9a4 4 0 0 0-3.22 6.38 6.48 6.48 0 0 0-.87 10.65c-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47a6.46 6.46 0 0 0-.87-10.65A4.01 4.01 0 0 0 22.5 9z\"/>"
  }
};
function chPieceSvg(side, t) { return '<svg viewBox="0 0 45 45" aria-hidden="true">' + CH_PIECES[side][t] + '</svg>'; }

// 微立体皮肤（2026-12-18）：Cburnett 原版为纯黑/纯白平涂，这里在加载时一次性改写其填充与描边，做出多邻国式软立体观感——
// 填充换成左上亮→右下暗的竖向渐变（#ch-gw / #ch-gb，定义见 chessScr 的 <defs>），描边由纯黑改为灰蓝/浅灰蓝，
// 再叠加 css 里 url(#ch-3d) 的左上柔和高光。原始造型与许可不变。
(function () {
  ['w', 'b'].forEach(function (sd) {
    Object.keys(CH_PIECES[sd]).forEach(function (t) {
      var v = CH_PIECES[sd][t];
      if (sd === 'w') {
        CH_PIECES[sd][t] = v.replace(/fill="#fff"/g, 'fill="url(#ch-gw)"').replace(/stroke="#000"/g, 'stroke="#2a3852"');
      } else {
        // 黑子多数 <path> 依赖默认黑填充，外层包一层渐变填充组承接；内部 fill="none" 的描边组不受影响
        CH_PIECES[sd][t] = '<g fill="url(#ch-gb)">' + v.replace(/fill="#000"/g, 'fill="url(#ch-gb)"')
          .replace(/stroke="#000"/g, 'stroke="#7f8fab"').replace(/stroke="#ececec"/g, 'stroke="#cfd9ea"') + '</g>';
      }
    });
  });
})();
var CH_DIFF_NAME = { 1: '简单', 2: '普通', 3: '困难' };

var ChessEngine = (function () {
  var CV = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  var PST = {
    p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    ke: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50]
  };
  var KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var KD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var RD = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var BD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  var MATE = 100000, INF = 1e9, nodes = 0;

  function isUpper(p) { return p >= 'A' && p <= 'Z'; }
  function sideOf(p) { return isUpper(p) ? 'w' : 'b'; }
  function startState() {
    var b = new Array(64);
    var fen = 'rnbqkbnrpppppppp11111111111111111111111111111111PPPPPPPPRNBQKBNR';
    var i = 0, r, c, ch;
    for (r = 0; r < 8; r++) for (c = 0; c < 8; c++) {
      ch = fen.charAt(i++);
      b[r * 8 + c] = ch === '1' ? '' : ch;
    }
    return { b: b, turn: 'w', cast: { K: true, Q: true, k: true, q: true }, ep: -1, half: 0, full: 1 };
  }
  function cloneState(s) {
    return { b: s.b.slice(), turn: s.turn, cast: { K: s.cast.K, Q: s.cast.Q, k: s.cast.k, q: s.cast.q }, ep: s.ep, half: s.half, full: s.full };
  }
  // FEN 解析：仅用于本地验收/调试载入残局（正常对局从 startState 开局）
  function parseFEN(fen) {
    var parts = fen.split(' '), b = new Array(64), r = 0, c = 0, i, ch, cs, sq;
    for (i = 0; i < 64; i++) b[i] = '';
    for (i = 0; i < parts[0].length; i++) {
      ch = parts[0].charAt(i);
      if (ch === '/') { r++; c = 0; }
      else if (ch >= '1' && ch <= '8') c += +ch;
      else { b[r * 8 + c] = ch; c++; }
    }
    cs = parts[2] || '-';
    sq = (parts[3] && parts[3] !== '-') ? ((8 - +parts[3].charAt(1)) * 8 + (parts[3].charCodeAt(0) - 97)) : -1;
    return {
      b: b, turn: parts[1] || 'w',
      cast: { K: cs.indexOf('K') > -1, Q: cs.indexOf('Q') > -1, k: cs.indexOf('k') > -1, q: cs.indexOf('q') > -1 },
      ep: sq, half: parts[4] ? +parts[4] : 0, full: parts[5] ? +parts[5] : 1
    };
  }
  function posKey(s) {
    var out = '', i, p;
    for (i = 0; i < 64; i++) { p = s.b[i]; out += p || '.'; }
    return out + s.turn + (s.cast.K ? 'K' : '') + (s.cast.Q ? 'Q' : '') + (s.cast.k ? 'k' : '') + (s.cast.q ? 'q' : '') + ':' + s.ep;
  }
  function isAttacked(b, sq, by) {
    if (sq < 0) return false;
    var r = sq >> 3, c = sq & 7, i, rr, cc, p, pr, pp, kp, gp;
    pr = by === 'w' ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8) {
      pp = by === 'w' ? 'P' : 'p';
      if (c > 0 && b[pr * 8 + c - 1] === pp) return true;
      if (c < 7 && b[pr * 8 + c + 1] === pp) return true;
    }
    kp = by === 'w' ? 'N' : 'n';
    for (i = 0; i < 8; i++) {
      rr = r + KN[i][0]; cc = c + KN[i][1];
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === kp) return true;
    }
    gp = by === 'w' ? 'K' : 'k';
    for (i = 0; i < 8; i++) {
      rr = r + KD[i][0]; cc = c + KD[i][1];
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === gp) return true;
    }
    for (i = 0; i < 4; i++) {
      rr = r + RD[i][0]; cc = c + RD[i][1];
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
        p = b[rr * 8 + cc];
        if (p) { if (sideOf(p) === by && (p === (by === 'w' ? 'R' : 'r') || p === (by === 'w' ? 'Q' : 'q'))) return true; break; }
        rr += RD[i][0]; cc += RD[i][1];
      }
    }
    for (i = 0; i < 4; i++) {
      rr = r + BD[i][0]; cc = c + BD[i][1];
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
        p = b[rr * 8 + cc];
        if (p) { if (sideOf(p) === by && (p === (by === 'w' ? 'B' : 'b') || p === (by === 'w' ? 'Q' : 'q'))) return true; break; }
        rr += BD[i][0]; cc += BD[i][1];
      }
    }
    return false;
  }
  function findKing(b, side) {
    var k = side === 'w' ? 'K' : 'k';
    for (var i = 0; i < 64; i++) if (b[i] === k) return i;
    return -1;
  }
  function inCheck(st) { return isAttacked(st.b, findKing(st.b, st.turn), st.turn === 'w' ? 'b' : 'w'); }

  function genPseudo(st) {
    var b = st.b, turn = st.turn, moves = [], i, r, c, p, up, dir, nr, nc, sq, t, q, k, g, d, dc;
    var promoRank = turn === 'w' ? 0 : 7;
    for (i = 0; i < 64; i++) {
      p = b[i]; if (!p || sideOf(p) !== turn) continue;
      r = i >> 3; c = i & 7; up = p.toUpperCase();
      if (up === 'P') {
        dir = turn === 'w' ? -1 : 1;
        nr = r + dir;
        if (nr >= 0 && nr < 8) {
          if (!b[nr * 8 + c]) {
            if (nr === promoRank) { for (q = 0; q < 4; q++) moves.push({ f: i, t: nr * 8 + c, p: 'qrbn'.charAt(q), fl: 'n' }); }
            else {
              moves.push({ f: i, t: nr * 8 + c, p: '', fl: 'n' });
              var nr2 = r + 2 * dir;
              if ((turn === 'w' && r === 6) || (turn === 'b' && r === 1)) {
                if (!b[nr2 * 8 + c]) moves.push({ f: i, t: nr2 * 8 + c, p: '', fl: 'd' });
              }
            }
          }
          for (dc = -1; dc <= 1; dc += 2) {
            nc = c + dc;
            if (nc < 0 || nc > 7) continue;
            sq = nr * 8 + nc; t = b[sq];
            if (t && sideOf(t) !== turn) {
              if (nr === promoRank) { for (q = 0; q < 4; q++) moves.push({ f: i, t: sq, p: 'qrbn'.charAt(q), fl: 'n' }); }
              else moves.push({ f: i, t: sq, p: '', fl: 'n' });
            } else if (!t && sq === st.ep) {
              moves.push({ f: i, t: sq, p: '', fl: 'e' });
            }
          }
        }
      } else if (up === 'N') {
        for (k = 0; k < 8; k++) {
          nr = r + KN[k][0]; nc = c + KN[k][1];
          if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
          t = b[nr * 8 + nc];
          if (t && sideOf(t) === turn) continue;
          moves.push({ f: i, t: nr * 8 + nc, p: '', fl: 'n' });
        }
      } else if (up === 'K') {
        for (g = 0; g < 8; g++) {
          nr = r + KD[g][0]; nc = c + KD[g][1];
          if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
          t = b[nr * 8 + nc];
          if (t && sideOf(t) === turn) continue;
          moves.push({ f: i, t: nr * 8 + nc, p: '', fl: 'n' });
        }
        if (turn === 'w' && i === 60) {
          if (st.cast.K && b[61] === '' && b[62] === '' && b[63] === 'R' && !isAttacked(b, 60, 'b') && !isAttacked(b, 61, 'b') && !isAttacked(b, 62, 'b')) moves.push({ f: 60, t: 62, p: '', fl: 'k' });
          if (st.cast.Q && b[59] === '' && b[58] === '' && b[57] === '' && b[56] === 'R' && !isAttacked(b, 60, 'b') && !isAttacked(b, 59, 'b') && !isAttacked(b, 58, 'b')) moves.push({ f: 60, t: 58, p: '', fl: 'q' });
        } else if (turn === 'b' && i === 4) {
          if (st.cast.k && b[5] === '' && b[6] === '' && b[7] === 'r' && !isAttacked(b, 4, 'w') && !isAttacked(b, 5, 'w') && !isAttacked(b, 6, 'w')) moves.push({ f: 4, t: 6, p: '', fl: 'k' });
          if (st.cast.q && b[3] === '' && b[2] === '' && b[1] === '' && b[0] === 'r' && !isAttacked(b, 4, 'w') && !isAttacked(b, 3, 'w') && !isAttacked(b, 2, 'w')) moves.push({ f: 4, t: 2, p: '', fl: 'q' });
        }
      } else {
        var dirs = up === 'B' ? BD : up === 'R' ? RD : RD.concat(BD);
        for (d = 0; d < dirs.length; d++) {
          nr = r + dirs[d][0]; nc = c + dirs[d][1];
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            t = b[nr * 8 + nc];
            if (t) {
              if (sideOf(t) !== turn) moves.push({ f: i, t: nr * 8 + nc, p: '', fl: 'n' });
              break;
            }
            moves.push({ f: i, t: nr * 8 + nc, p: '', fl: 'n' });
            nr += dirs[d][0]; nc += dirs[d][1];
          }
        }
      }
    }
    return moves;
  }
  function applyMove(st, m) {
    var b = st.b.slice();
    var p = b[m.f], side = st.turn, up = p.toUpperCase();
    var dir = side === 'w' ? -1 : 1;
    var cap = b[m.t] !== '';
    b[m.f] = '';
    if (up === 'P' && m.fl === 'e') b[m.t - dir * 8] = '';
    b[m.t] = (up === 'P' && m.p) ? (side === 'w' ? m.p.toUpperCase() : m.p) : p;
    var rk = side === 'w' ? 'R' : 'r';
    // 易位：同时挪车并清空车原来所在的角格
    if (m.fl === 'k') { b[m.f + 1] = ''; b[m.f + 3] = ''; b[m.t - 1] = rk; }
    if (m.fl === 'q') { b[m.f - 1] = ''; b[m.f - 4] = ''; b[m.t + 1] = rk; }
    var cast = { K: st.cast.K, Q: st.cast.Q, k: st.cast.k, q: st.cast.q };
    if (up === 'K') { if (side === 'w') { cast.K = cast.Q = false; } else { cast.k = cast.q = false; } }
    if (m.f === 63 || m.t === 63) cast.K = false;
    if (m.f === 56 || m.t === 56) cast.Q = false;
    if (m.f === 7 || m.t === 7) cast.k = false;
    if (m.f === 0 || m.t === 0) cast.q = false;
    return {
      b: b, turn: side === 'w' ? 'b' : 'w', cast: cast,
      ep: m.fl === 'd' ? (m.f + m.t) >> 1 : -1,
      half: (up === 'P' || cap || m.fl === 'e') ? 0 : st.half + 1,
      full: side === 'b' ? st.full + 1 : st.full
    };
  }
  function legalMoves(st) {
    var ps = genPseudo(st), out = [], i, ns, me = st.turn, opp = me === 'w' ? 'b' : 'w';
    for (i = 0; i < ps.length; i++) {
      ns = applyMove(st, ps[i]);
      if (!isAttacked(ns.b, findKing(ns.b, me), opp)) out.push(ps[i]);
    }
    return out;
  }
  // 子力不足判和：K vs K / K+单马或单象 vs K / K+B vs K+B（象同色格）
  function insufficient(st) {
    var b = st.b, minors = 0, bish = [], i, p, up;
    for (i = 0; i < 64; i++) {
      p = b[i]; if (!p) continue;
      up = p.toUpperCase();
      if (up === 'K') continue;
      if (up === 'P' || up === 'R' || up === 'Q') return false;
      minors++;
      if (up === 'B') bish.push(((i >> 3) + (i & 7)) & 1);
    }
    if (minors <= 1) return true;
    return minors === 2 && bish.length === 2 && bish[0] === bish[1];
  }

  // ---------- AI：评估 + alpha-beta + 静态搜索 ----------
  function evalWhite(st) {
    var b = st.b, s = 0, np = 0, i, p, up, lt, k, r, c, j, eg;
    for (i = 0; i < 64; i++) {
      p = b[i]; if (!p) continue;
      up = p.toUpperCase();
      if (up !== 'P' && up !== 'K') np += (up === 'Q' ? 900 : up === 'R' ? 500 : 320);
    }
    eg = np <= 1300;
    for (i = 0; i < 64; i++) {
      p = b[i]; if (!p) continue;
      up = p.toUpperCase(); lt = up.toLowerCase(); k = CV[lt];
      if (isUpper(p)) s += k + (lt === 'k' ? (eg ? PST.ke : PST.k)[i] : PST[lt][i]);
      else { r = i >> 3; c = i & 7; j = ((7 - r) << 3) + c; s -= k + (lt === 'k' ? (eg ? PST.ke : PST.k)[j] : PST[lt][j]); }
    }
    return s;
  }
  function evalSTM(st) { var e = evalWhite(st); return st.turn === 'w' ? e : -e; }
  function victimOf(st, m) { return st.b[m.t] || (m.fl === 'e' ? (st.turn === 'w' ? 'p' : 'P') : ''); }
  function moveScore(st, m) {
    var v = victimOf(st, m), sc = 0;
    if (v) sc += 1000 + 10 * CV[v.toLowerCase()] - CV[st.b[m.f].toLowerCase()];
    if (m.p) sc += 900;
    return sc;
  }
  function orderMoves(st, ms) {
    var arr = [], i;
    for (i = 0; i < ms.length; i++) arr.push({ m: ms[i], s: moveScore(st, ms[i]) });
    arr.sort(function (a, b) { return b.s - a.s; });
    return arr;
  }
  function quiesce(st, alpha, beta, ply) {
    nodes++;
    var stand = evalSTM(st);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    var ps = genPseudo(st), caps = [], i, m, v, ns, me = st.turn, opp = me === 'w' ? 'b' : 'w', sc;
    for (i = 0; i < ps.length; i++) {
      m = ps[i]; v = victimOf(st, m);
      if (!v && !m.p) continue;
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
    if (!ms.length) return inCheck(st) ? -(MATE - ply) : 0;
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
    var depth = level >= 3 ? 3 : level, margin = level === 1 ? 70 : level === 2 ? 25 : 8;
    var ord = orderMoves(st, ms), i, sc, res = [], ns, best = -INF, pool;
    if (depth === 1) {
      for (i = 0; i < ord.length; i++) res.push({ m: ord[i].m, s: -evalSTM(applyMove(st, ord[i].m)) });
    } else {
      // 根节点每一步都用全窗口求精确分：若沿用收紧后的 alpha，败着会回传上界而与最佳分并列，导致随机挑到非最优步（曾出现有杀不杀）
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
    start: startState, clone: cloneState, fen: parseFEN, key: posKey, isUpper: isUpper, sideOf: sideOf,
    legal: legalMoves, apply: applyMove, inCheck: inCheck, findKing: findKing, insufficient: insufficient, think: think,
    evalWhite: evalWhite, perft: function (st, d) {
      if (d === 0) return 1;
      var ms = legalMoves(st), n = 0, i;
      if (d === 1) return ms.length;
      for (i = 0; i < ms.length; i++) n += this.perft(applyMove(st, ms[i]), d - 1);
      return n;
    }
  };
})();

  // 微立体渐变与高光滤镜定义（棋子 SVG 内 fill="url(#ch-gw)" / filter: url(#ch-3d) 引用）
  var CH_DEFS = '<svg class="ch-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="ch-gw" x1="0.15" y1="0.05" x2="0.55" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.38" stop-color="#f6f9ff"/><stop offset="0.8" stop-color="#d3def0"/><stop offset="1" stop-color="#b3c4de"/></linearGradient>' +
    '<linearGradient id="ch-gb" x1="0.15" y1="0.05" x2="0.55" y2="1"><stop offset="0" stop-color="#4e5d79"/><stop offset="0.35" stop-color="#2f3a50"/><stop offset="1" stop-color="#121927"/></linearGradient>' +
    '<filter id="ch-3d" x="-20%" y="-20%" width="140%" height="140%">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="1.2" result="blur"/>' +
      '<feSpecularLighting in="blur" surfaceScale="2.2" specularConstant="0.95" specularExponent="26" lighting-color="#ffffff" result="spec"><feDistantLight azimuth="225" elevation="50"/></feSpecularLighting>' +
      '<feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>' +
      '<feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.42" k4="0"/>' +
    '</filter>' +
  '</defs></svg>';

  function html() {
    var cells = '', i, r, c;
    for (i = 0; i < 64; i++) {
      r = i >> 3; c = i & 7;
      cells += '<button type="button" class="ch-sq ' + (((r + c) & 1) ? 'dk' : 'lt') + '" data-i="' + i + '" aria-label="' + 'abcdefgh'.charAt(c) + (8 - r) + '"></button>';
    }
    return '<div class="g-app ch-app" tabindex="-1">' + CH_DEFS +
      '<div class="g-head ch-head">' +
        '<div class="g-brand ch-brand">国际象棋</div>' +
        '<span class="ch-status"><i class="ch-dot"></i><b class="ch-st-t">轮到你走棋</b></span>' +
      '</div>' +
      '<div class="g-bar ch-bar">' +
        '<div class="ch-seg" role="group" aria-label="难度">' +
          '<button type="button" class="ch-diff" data-d="1">简单</button>' +
          '<button type="button" class="ch-diff" data-d="2">普通</button>' +
          '<button type="button" class="ch-diff" data-d="3">困难</button>' +
        '</div>' +
        '<button type="button" class="g-btn ch-undo">悔棋</button>' +
        '<button type="button" class="g-btn g-new ch-new">新对局</button>' +
      '</div>' +
      '<div class="ch-meta"><span class="ch-hint">' + HINT0 + '</span><span class="ch-round">第 <b>1</b> 回合</span></div>' +
      '<div class="ch-board-wrap"><div class="ch-stage">' +
        '<div class="ch-board"><div class="ch-grid">' + cells + '</div></div>' +
        '<div class="g-over ch-over" hidden><div class="g-over-card">' +
          '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
          '<div class="g-over-acts"><button type="button" class="g-btn g-again ch-again">再来一局</button><button type="button" class="g-btn ch-undo-over">悔棋</button></div>' +
        '</div></div>' +
        '<div class="ch-promo" hidden><div class="ch-promo-card">' +
          '<p class="ch-promo-t">兵升变为</p><div class="ch-promo-opts">' +
            '<button type="button" class="ch-popt" data-p="q"></button>' +
            '<button type="button" class="ch-popt" data-p="r"></button>' +
            '<button type="button" class="ch-popt" data-p="b"></button>' +
            '<button type="button" class="ch-popt" data-p="n"></button>' +
          '</div><button type="button" class="ch-pcancel">取消</button>' +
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

    var CS = ChessEngine, HUMAN = 'w', AI = 'b';
    var wrapEl = el.querySelector('.ch-board-wrap'), gridEl = el.querySelector('.ch-grid');
    var sqEls = [].slice.call(el.querySelectorAll('.ch-sq'));
    var segEls = [].slice.call(el.querySelectorAll('.ch-diff'));
    var statusEl = el.querySelector('.ch-status'), stTxt = el.querySelector('.ch-st-t');
    var hintEl = el.querySelector('.ch-hint'), roundEl = el.querySelector('.ch-round b');
    var overlay = el.querySelector('.ch-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var againBtn = overlay.querySelector('.ch-again'), undoOverBtn = overlay.querySelector('.ch-undo-over');
    var promoEl = el.querySelector('.ch-promo'), promoBtns = [].slice.call(el.querySelectorAll('.ch-popt')), promoCancel = el.querySelector('.ch-pcancel');
    var undoBtn = el.querySelector('.ch-undo'), newBtn = el.querySelector('.ch-new');

    var st, hist = [], keys = [], sel = -1, targets = {}, last = null, curLegal = [], pendingPromo = null;
    var busy = false, over = false, resultShort = '', difficulty = 2, thinkTok = 0, hintTimer = 0;

    // ---------- 存档：只记难度 ----------
    (function () {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}');
        var d = o && (o.d | 0);
        if (d >= 1 && d <= 3) difficulty = d;
      } catch (e) {}
    })();
    function saveDiff() { try { localStorage.setItem(KEY, JSON.stringify({ d: difficulty })); } catch (e) {} }

    // ---------- 棋盘自适应：8×8 方阵，格径取可用宽高的较小者，范围 34~54px ----------
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var M = 4;
      var s = Math.floor(Math.min((w - 2 * M) / 8, (h - 2 * M) / 8));
      if (s < 34) s = 34;
      if (s > 54) s = 54;
      app.style.setProperty('--ch-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 提示 / 状态 ----------
    function baseHint() {
      if (over) return '';
      if (CS.inCheck(st)) return st.turn === HUMAN ? '将军！你的王正被攻击，必须应将' : '将军！';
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
      roundEl.textContent = st.full;
      var msg, cls = '';
      if (over) { msg = resultShort; cls = 'over'; }
      else if (busy) { msg = 'AI 思考中…'; cls = 'think'; }
      else if (CS.inCheck(st)) { msg = '将军！该你应将'; cls = 'check'; }
      else if (st.turn === HUMAN) { msg = '轮到你走棋'; cls = ''; }
      else { msg = 'AI 走棋'; cls = 'think'; }
      stTxt.textContent = msg;
      statusEl.className = 'ch-status' + (cls ? ' ' + cls : '');
      undoBtn.disabled = !hist.length;
      undoOverBtn.disabled = !hist.length;
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === difficulty);
    }

    // ---------- 绘制 ----------
    function paint() {
      var checkSq = CS.inCheck(st) ? CS.findKing(st.b, st.turn) : -1, i, se, p, cls;
      for (i = 0; i < 64; i++) {
        se = sqEls[i]; p = st.b[i];
        cls = 'ch-sq ' + ((((i >> 3) + (i & 7)) & 1) ? 'dk' : 'lt');
        if (i === sel) cls += ' sel';
        if (targets[i]) cls += p ? ' cap' : ' mv';
        if (last && (i === last.f || i === last.t || (last.rf != null && (i === last.rf || i === last.rt)))) cls += ' last';
        if (i === checkSq) cls += ' chk';
        if (i === shakeSq) cls += ' shake';
        se.className = cls;
        if (se.__p !== p) {
          se.__p = p;
          se.innerHTML = p ? '<span class="ch-pc ' + (CS.isUpper(p) ? 'w' : 'b') + '" data-t="' + p.toLowerCase() + '">' + chPieceSvg(CS.isUpper(p) ? 'w' : 'b', p.toLowerCase()) + '</span>' : '';
        }
      }
      updateStatus();
    }
    // 被将军时王棋抖一下：只在「走完一步进入将军状态」时调用一次（不是每次重绘都抖，免得点选棋子时反复晃）
    var shakeTimer = 0, shakeSq = -1;
    function clearShake() {
      clearTimeout(shakeTimer);
      if (shakeSq >= 0) sqEls[shakeSq].classList.remove('shake');
      shakeSq = -1;
    }
    function shakeKing() {
      var k = CS.inCheck(st) ? CS.findKing(st.b, st.turn) : -1, i, el2 = k >= 0 ? sqEls[k] : null;
      if (!el2) return;
      clearTimeout(shakeTimer);
      for (i = 0; i < 64; i++) sqEls[i].classList.remove('shake');
      void el2.offsetWidth;   // 强制回流，保证连续两次被将军也能重新触发动画
      shakeSq = k;
      el2.classList.add('shake');
      shakeTimer = setTimeout(function () { el2.classList.remove('shake'); if (shakeSq === k) shakeSq = -1; }, 500);
    }
    function clearSel() { sel = -1; targets = {}; paint(); }
    function selectSq(i) {
      sel = i; targets = {};
      curLegal = CS.legal(st);
      for (var k = 0; k < curLegal.length; k++) if (curLegal[k].f === i) targets[curLegal[k].t] = 1;
      paint();
    }
    function hidePromo() { pendingPromo = null; promoEl.hidden = true; promoEl.className = 'ch-promo'; }

    // ---------- 回合与胜负 ----------
    function pushHist() {
      hist.push({ st: CS.clone(st), keys: keys.slice(), last: last ? { f: last.f, t: last.t, rf: last.rf, rt: last.rt } : null });
      if (hist.length > 240) hist.shift();
    }
    function keyCount(k) { var n = 0; for (var i = 0; i < keys.length; i++) if (keys[i] === k) n++; return n; }
    function doMove(m) {
      var side = st.turn;
      pushHist();
      last = { f: m.f, t: m.t };
      // 易位时把车的一步也纳入高亮范围
      if (m.fl === 'k') { last.rf = side === 'w' ? 63 : 7; last.rt = side === 'w' ? 61 : 5; }
      if (m.fl === 'q') { last.rf = side === 'w' ? 56 : 0; last.rt = side === 'w' ? 59 : 3; }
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
        if (CS.inCheck(st)) finish(st.turn === HUMAN ? 'lose' : 'win', '将杀');
        else finish('draw', '逼和');
        return;
      }
      if (st.half >= 100) { finish('draw', '50 回合规则'); return; }
      k = CS.key(st);
      if (keyCount(k) >= 3) { finish('draw', '三次重复局面'); return; }
      if (CS.insufficient(st)) { finish('draw', '子力不足'); return; }
      setHint();
      if (st.turn === AI) scheduleAI();
    }
    function finish(kind, how) {
      over = true; busy = false; thinkTok++;
      resultShort = kind === 'win' ? '你赢了' : kind === 'lose' ? '你输了' : '和棋';
      var title, sub, dl = CH_DIFF_NAME[difficulty];
      if (kind === 'win') { title = '将杀！你赢了'; sub = '第 ' + st.full + ' 回合 · ' + dl + '难度'; }
      else if (kind === 'lose') { title = '被将杀了'; sub = '第 ' + st.full + ' 回合 · ' + dl + '难度，悔一步再来'; }
      else if (how === '逼和') { title = '逼和'; sub = '无子可走，判和'; }
      else { title = '和棋'; sub = how + '，判和'; }
      overTitle.textContent = title;
      overSub.textContent = sub;
      overlay.className = 'g-over ch-over ' + kind;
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
      hidePromo(); clearShake();
      while (hist.length) {
        var h = hist.pop();
        st = h.st; keys = h.keys; last = h.last;
        if (st.turn === HUMAN) break;
      }
      sel = -1; targets = {}; curLegal = [];
      overlay.hidden = true; overlay.className = 'g-over ch-over';
      paint(); setHint(); flashHint('已悔棋');
    }
    function newGame(quiet) {
      thinkTok++; busy = false; over = false; resultShort = '';
      clearTimeout(hintTimer); hintEl.classList.remove('hot');
      hidePromo(); clearShake();
      st = CS.start(); hist = []; keys = [CS.key(st)]; sel = -1; targets = {}; last = null; curLegal = [];
      overlay.hidden = true; overlay.className = 'g-over ch-over';
      paint(); setHint();
      if (!quiet) flashHint('新对局，你执白先行');
      measure();
    }

    // ---------- 交互 ----------
    function onTap(i) {
      if (busy || over || !promoEl.hidden) return;
      var p = st.b[i], opts = [], k;
      if (sel >= 0) {
        if (targets[i]) {
          for (k = 0; k < curLegal.length; k++) if (curLegal[k].f === sel && curLegal[k].t === i) opts.push(curLegal[k]);
          if (!opts.length) return;
          if (opts.length > 1 && opts[0].p) {   // 兵到底线：弹后/车/象/马四选
            pendingPromo = opts;
            promoEl.hidden = false; promoEl.className = 'ch-promo in';
            return;
          }
          sel = -1; targets = {};
          doMove(opts[0]);
          return;
        }
        if (p && CS.sideOf(p) === HUMAN) { if (i === sel) clearSel(); else selectSq(i); return; }
        clearSel(); return;
      }
      if (p && CS.sideOf(p) === HUMAN) selectSq(i);
    }
    gridEl.addEventListener('click', function (e) {
      var se = e.target.closest('.ch-sq');
      if (!se) return;
      onTap(+se.getAttribute('data-i'));
    });
    for (var pi = 0; pi < promoBtns.length; pi++) {
      (function (btn) {
        var p = btn.getAttribute('data-p');
        var lab = { q: '后', r: '车', b: '象', n: '马' }[p];
        btn.innerHTML = '<span class="ch-pc w">' + chPieceSvg('w', p) + '</span><em>' + lab + '</em>';
        btn.setAttribute('aria-label', '升变为' + lab);
        btn.addEventListener('click', function () {
          if (!pendingPromo) return;
          var pick = null;
          for (var k = 0; k < pendingPromo.length; k++) if (pendingPromo[k].p === p) pick = pendingPromo[k];
          if (!pick) return;
          sel = -1; targets = {};
          hidePromo();
          doMove(pick);
        });
      })(promoBtns[pi]);
    }
    promoCancel.addEventListener('click', function () { hidePromo(); clearSel(); });
    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === difficulty) return;
          difficulty = d; saveDiff(); updateStatus();
          flashHint('难度已切到「' + CH_DIFF_NAME[d] + '」');
        });
      })(segEls[si]);
    }
    undoBtn.addEventListener('click', undo);
    undoOverBtn.addEventListener('click', undo);
    againBtn.addEventListener('click', function () { newGame(true); flashHint('新对局，你执白先行'); });
    newBtn.addEventListener('click', function () { newGame(); });

    newGame(true);
  }

  function openChess() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('chess', '国际象棋', html(), { klass: 'app-chess', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    return el;
  }

  window.XZGameChess = { open: openChess };
})();
