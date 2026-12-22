// Aunger OS · 小游戏：合成大西瓜（电脑版）
// 改编自手机端 ios/apps.js initDxg（原版 iweb/game-new/yx/wddxg 正常模式），纯 Canvas 2D 矢量重绘、零外部资源。
// 玩法对齐原版：葡萄→樱桃→橘子→柠檬→猕猴桃→西红柿→桃子→菠萝→椰子→西瓜（10 级）；同级相碰合成下一级；
// 得分 = 合成结果等级（樱桃 1 … 西瓜 9），两个西瓜相碰合成大西瓜 +10+100 分并消失；
// 开局前 6 颗按原版 startFruits [0,0,1,2,2,3]，之后随机 0..4；最高已落罐水果顶端越过警戒线 20 原版像素，累计 0.9s 判负。
// 桌面输入：鼠标按住画布左右拖动选位置、松手掉落；方向键 ←/→ 微调、空格/↓ 掉落；点「下一颗」换一颗。
// 进度存 localStorage['xz.dxg.v1'] = {best}（桌面命名空间，与手机 xz.dxg.ios.v1 隔离）。
(function () {
  if (window.XZGameDxg) return;

  var KEY = 'xz.dxg.v1';
  var ASPECT = 1.5;   // 画布高宽比（与手机端一致）

  function html() {
    return '<div class="g-app dg-app" tabindex="-1">' +
      '<div class="g-head dg-head">' +
        '<div class="g-brand dg-brand">合成大西瓜</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">得分</span><b class="dg-score-val">0</b></div>' +
          '<div class="g-score"><span class="g-lab">最高</span><b class="dg-best-val">0</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="dg-top">' +
        '<button type="button" class="g-btn dg-pause">暂停</button>' +
        '<button type="button" class="g-btn dg-new">重新开始</button>' +
        '<button type="button" class="dg-next" aria-label="下一颗水果，点一下换一个"><span class="dg-next-t">下一颗</span><canvas class="dg-next-cv"></canvas><span class="dg-next-lb">葡萄</span></button>' +
        '<span class="dg-tip">左右拖动选位置，松手掉落</span>' +
      '</div>' +
      '<div class="dg-wrap">' +
        '<div class="dg-stage">' +
          '<canvas class="dg-canvas"></canvas>' +
          '<div class="g-over dg-over" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title">装不下啦</h3><p class="g-over-sub dg-over-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn dg-btn-p dg-again">再来一局</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="dg-ready" hidden>' +
            '<span class="dg-ready-t">合成大西瓜</span>' +
            '<span class="dg-ready-s">左右拖动水果选位置，松手掉落<br>两颗一样大的碰到一起，就合成下一个更大的</span>' +
            '<span class="dg-ready-tags"><i class="dg-tag">葡萄→樱桃→橘子→柠檬→猕猴桃</i><i class="dg-tag ok">西红柿→桃子→菠萝→椰子→西瓜</i><i class="dg-tag warn">两瓜合成大西瓜 +100</i></span>' +
            '<button type="button" class="g-btn dg-btn-p dg-start">开始游戏</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.dg-app');
    var wrap = el.querySelector('.dg-wrap');
    var stage = el.querySelector('.dg-stage');
    var canvas = el.querySelector('.dg-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.dg-score-val');
    var bestEl = el.querySelector('.dg-best-val');
    var pauseBtn = el.querySelector('.dg-pause');
    var newBtn = el.querySelector('.dg-new');
    var overEl = el.querySelector('.dg-over');
    var overSub = el.querySelector('.dg-over-sub');
    var againBtn = el.querySelector('.dg-again');
    var readyEl = el.querySelector('.dg-ready');
    var startBtn = el.querySelector('.dg-start');
    var nextBtn = el.querySelector('.dg-next');
    var nextCv = el.querySelector('.dg-next-cv');
    var nextLb = el.querySelector('.dg-next-lb');
    var tipEl = el.querySelector('.dg-tip');

    // 10 级水果：名称 / 原版贴图半径（iweb wddxg res.import 0ab855d50 SpriteFrame：52/80/108/119/153/183/193/258/308/308，720 设计宽舞台）
    var NAMES = ['葡萄', '樱桃', '橘子', '柠檬', '猕猴桃', '西红柿', '桃子', '菠萝', '椰子', '西瓜'];
    var RW = [26, 40, 54, 59.5, 76, 91.5, 96.5, 129, 154, 154];
    var JUICE = ['#a76fe2', '#f2414f', '#ff9d2e', '#ffe02e', '#9ccf35', '#f64b31', '#ff9c7c', '#f7b62c', '#9c6a3a', '#5cbd4a'];
    var SEED = [0, 0, 1, 2, 2, 3];     // 原版 startFruits（开局前 6 颗，0=葡萄 1=樱桃 2=橘子 3=柠檬）
    var RAND_MAX = 5;                  // 原版随机区间 [0, 5) → 0..4
    var GRAV = 2500;                   // 重力（×S 后为 css px/s²）
    var REST = 0.10, WALL_REST = 0.08, TANG = 0.84;   // 水果弹性 / 墙弹性 / 切向速度保留（模拟摩擦）

    var state = 'ready', W = 0, H = 0, S = 1, dpr = 1;
    var wallW = 7, inL = 21, inR = 312, botY = 480, lineY = 84, inTop = 30, kR = 0.4;
    var RAD = [];
    var sprites = [];
    var fruits = [], merges = [], parts = [], floats = [], pops = [];
    var giant = null;
    var pend = null, curLv = 0, nextLv = 0, seedIdx = 0;
    var score = 0, best = 0;
    var simT = 0, dangerT = 0, dragging = false;
    var raf = 0, last = 0;

    try {
      var sv = JSON.parse(localStorage.getItem(KEY) || '{}');
      best = sv && sv.best > 0 ? sv.best : 0;
    } catch (e) {}
    bestEl.textContent = best;
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: best })); } catch (e) {} }

    function focusApp() { try { app.focus({ preventScroll: true }); } catch (e) {} }

    function rrect(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }
    function backOut(t) { var u = t - 1; return 1 + 2.70158 * u * u * u + 1.70158 * u * u; }

    // ---------- 矢量水果（离屏精灵：首次用到时按当前半径画一次，之后 drawImage） ----------
    function paintFruit(g, lv, R) {
      var i, a, gr, rr;
      g.save();
      g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.clip();
      if (lv === 0) {
        // 葡萄：紫圆球 + 顶部小蒂
        gr = g.createRadialGradient(-R * 0.34, -R * 0.38, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#dcb8ff'); gr.addColorStop(0.40, '#a76fe2'); gr.addColorStop(0.82, '#7c46c6'); gr.addColorStop(1, '#5e2ea2');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.ellipse(-R * 0.36, -R * 0.40, R * 0.20, R * 0.12, -0.6, 0, 6.2832); g.fill();
        g.strokeStyle = '#6b4423'; g.lineWidth = Math.max(1.2, R * 0.13); g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, -R * 0.86); g.lineTo(R * 0.08, -R * 0.98); g.stroke();
        g.fillStyle = '#6fbf4a';
        g.beginPath(); g.ellipse(R * 0.2, -R * 0.78, R * 0.22, R * 0.11, 0.5, 0, 6.2832); g.fill();
      } else if (lv === 1) {
        // 樱桃：红球 + 弯梗绿叶
        gr = g.createRadialGradient(-R * 0.32, -R * 0.36, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#ffa0a8'); gr.addColorStop(0.4, '#f2414f'); gr.addColorStop(0.82, '#c8182c'); gr.addColorStop(1, '#9c0f22');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.ellipse(-R * 0.36, -R * 0.40, R * 0.22, R * 0.12, -0.6, 0, 6.2832); g.fill();
        g.strokeStyle = '#5c8f3a'; g.lineWidth = Math.max(1.2, R * 0.10); g.lineCap = 'round';
        g.beginPath(); g.moveTo(-R * 0.02, -R * 0.86); g.quadraticCurveTo(R * 0.16, -R * 0.99, R * 0.34, -R * 0.9); g.stroke();
        g.fillStyle = '#7cc957';
        g.beginPath(); g.ellipse(R * 0.32, -R * 0.82, R * 0.3, R * 0.13, -0.42, 0, 6.2832); g.fill();
      } else if (lv === 2) {
        // 橘子：橙球 + 表皮小孔 + 蒂叶
        gr = g.createRadialGradient(-R * 0.34, -R * 0.38, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#ffd48c'); gr.addColorStop(0.42, '#ff9d2e'); gr.addColorStop(0.85, '#f07c0c'); gr.addColorStop(1, '#d96400');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(175,84,0,0.20)';
        for (i = 0; i < 18; i++) {
          a = i * 0.86; rr = R * (0.3 + 0.55 * ((i * 37) % 10) / 10);
          g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, R * 0.03, 0, 6.2832); g.fill();
        }
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.beginPath(); g.ellipse(-R * 0.36, -R * 0.42, R * 0.2, R * 0.11, -0.6, 0, 6.2832); g.fill();
        g.fillStyle = '#58a83b';
        g.beginPath(); g.ellipse(-R * 0.22, -R * 0.82, R * 0.24, R * 0.11, -0.42, 0, 6.2832); g.fill();
        g.beginPath(); g.ellipse(R * 0.22, -R * 0.82, R * 0.24, R * 0.11, 0.42, 0, 6.2832); g.fill();
        g.fillStyle = '#6b4423';
        g.beginPath(); g.arc(0, -R * 0.85, R * 0.07, 0, 6.2832); g.fill();
      } else if (lv === 3) {
        // 柠檬：斜放的黄椭圆 + 两头小尖
        g.rotate(-0.42);
        g.fillStyle = '#f2cf24';
        g.beginPath(); g.ellipse(-R * 0.86, 0, R * 0.15, R * 0.11, 0, 0, 6.2832); g.fill();
        g.beginPath(); g.ellipse(R * 0.86, 0, R * 0.15, R * 0.11, 0, 0, 6.2832); g.fill();
        gr = g.createRadialGradient(-R * 0.28, -R * 0.34, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#fff7b0'); gr.addColorStop(0.42, '#ffe32e'); gr.addColorStop(0.84, '#f0c400'); gr.addColorStop(1, '#d2a300');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, R * 0.9, R * 0.66, 0, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(190,140,0,0.22)';
        for (i = 0; i < 12; i++) {
          a = i * 0.92; rr = R * (0.25 + 0.5 * ((i * 29) % 10) / 10);
          g.beginPath(); g.ellipse(Math.cos(a) * rr * 1.2, Math.sin(a) * rr * 0.8, R * 0.035, R * 0.025, 0, 0, 6.2832); g.fill();
        }
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.beginPath(); g.ellipse(-R * 0.3, -R * 0.28, R * 0.3, R * 0.11, -0.1, 0, 6.2832); g.fill();
      } else if (lv === 4) {
        // 猕猴桃切面：褐皮外圈 + 绿肉 + 白心 + 放射籽
        g.fillStyle = '#8a6238'; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = '#a07a4c'; g.beginPath(); g.arc(0, 0, R * 0.93, 0, 6.2832); g.fill();
        gr = g.createRadialGradient(0, 0, R * 0.05, 0, 0, R * 0.88);
        gr.addColorStop(0, '#f6fad4'); gr.addColorStop(0.24, '#d2e96e'); gr.addColorStop(0.7, '#9ccf35'); gr.addColorStop(1, '#7cb82a');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.87, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.30)'; g.lineWidth = Math.max(1, R * 0.03);
        for (i = 0; i < 16; i++) {
          a = i * 6.2832 / 16;
          g.beginPath(); g.moveTo(Math.cos(a) * R * 0.24, Math.sin(a) * R * 0.24); g.lineTo(Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.82); g.stroke();
        }
        g.fillStyle = '#f8fbdc'; g.beginPath(); g.ellipse(0, 0, R * 0.25, R * 0.31, 0, 0, 6.2832); g.fill();
        g.fillStyle = '#2a2214';
        for (i = 0; i < 16; i++) {
          a = i * 6.2832 / 16 + 0.196;
          g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, -R * 0.47, R * 0.036, R * 0.08, 0, 0, 6.2832); g.fill(); g.restore();
        }
      } else if (lv === 5) {
        // 西红柿：红球 + 五瓣绿蒂
        gr = g.createRadialGradient(-R * 0.32, -R * 0.36, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#ff9e80'); gr.addColorStop(0.4, '#f64b31'); gr.addColorStop(0.85, '#d92b1c'); gr.addColorStop(1, '#ad1a12');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.beginPath(); g.ellipse(-R * 0.36, -R * 0.40, R * 0.21, R * 0.11, -0.6, 0, 6.2832); g.fill();
        g.fillStyle = '#3f8f3a';
        for (i = 0; i < 5; i++) {
          a = (i - 2) * 0.62;
          g.save(); g.translate(0, -R * 0.64); g.rotate(a);
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(R * 0.15, -R * 0.15, 0, -R * 0.32); g.quadraticCurveTo(-R * 0.15, -R * 0.15, 0, 0); g.fill();
          g.restore();
        }
        g.beginPath(); g.arc(0, -R * 0.64, R * 0.12, 0, 6.2832); g.fill();
      } else if (lv === 6) {
        // 桃子：粉橙球 + 中缝 + 顶叶
        gr = g.createRadialGradient(-R * 0.3, -R * 0.34, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#ffe6c0'); gr.addColorStop(0.45, '#ffb48c'); gr.addColorStop(0.85, '#ff8366'); gr.addColorStop(1, '#e85d4c');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(205, 86, 66, 0.42)'; g.lineWidth = Math.max(1.4, R * 0.06); g.lineCap = 'round';
        g.beginPath(); g.moveTo(R * 0.02, -R * 0.86); g.quadraticCurveTo(R * 0.34, 0, R * 0.06, R * 0.9); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.ellipse(-R * 0.34, -R * 0.36, R * 0.24, R * 0.14, -0.55, 0, 6.2832); g.fill();
        g.fillStyle = '#4f9f43';
        g.beginPath(); g.ellipse(R * 0.14, -R * 0.74, R * 0.24, R * 0.11, -0.5, 0, 6.2832); g.fill();
        g.beginPath(); g.ellipse(-R * 0.14, -R * 0.76, R * 0.22, R * 0.1, 0.5, 0, 6.2832); g.fill();
      } else if (lv === 7) {
        // 菠萝：黄椭圆 + 菱形网格 + 顶部冠叶
        gr = g.createLinearGradient(-R, -R, R, R);
        gr.addColorStop(0, '#ffe46e'); gr.addColorStop(0.5, '#f7b62c'); gr.addColorStop(1, '#e09412');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, R * 0.16, R * 0.86, R * 0.8, 0, 0, 6.2832); g.fill();
        g.save(); g.beginPath(); g.ellipse(0, R * 0.16, R * 0.86, R * 0.8, 0, 0, 6.2832); g.clip();
        g.strokeStyle = 'rgba(170, 88, 0, 0.42)'; g.lineWidth = Math.max(1, R * 0.05);
        for (i = -5; i <= 5; i++) {
          g.beginPath(); g.moveTo(-R + i * R * 0.32, -R); g.lineTo(R + i * R * 0.32, R); g.stroke();
          g.beginPath(); g.moveTo(R - i * R * 0.32, -R); g.lineTo(-R - i * R * 0.32, R); g.stroke();
        }
        g.restore();
        g.fillStyle = 'rgba(255,255,255,0.42)';
        g.beginPath(); g.ellipse(-R * 0.34, -R * 0.26, R * 0.2, R * 0.1, -0.6, 0, 6.2832); g.fill();
        g.fillStyle = '#3f8f3a';
        for (i = -2; i <= 2; i++) {
          g.save(); g.translate(0, -R * 0.54); g.rotate(i * 0.34);
          g.beginPath(); g.moveTo(-R * 0.09, 0); g.quadraticCurveTo(-R * 0.02, -R * 0.2, 0, -R * 0.4); g.quadraticCurveTo(R * 0.02, -R * 0.2, R * 0.09, 0); g.fill();
          g.restore();
        }
      } else if (lv === 8) {
        // 椰子：棕球 + 纤维 + 三孔
        gr = g.createRadialGradient(-R * 0.32, -R * 0.36, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#cd9a64'); gr.addColorStop(0.45, '#9c6a3a'); gr.addColorStop(0.85, '#7a4e26'); gr.addColorStop(1, '#5c3818');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(58, 34, 12, 0.20)'; g.lineWidth = Math.max(1.2, R * 0.035);
        for (i = 0; i < 5; i++) {
          g.beginPath(); g.moveTo(-R * 0.72 + i * R * 0.32, -R * 0.86); g.quadraticCurveTo(-R * 0.95 + i * R * 0.4, 0, -R * 0.56 + i * R * 0.32, R * 0.86); g.stroke();
        }
        g.fillStyle = 'rgba(52, 28, 10, 0.78)';
        g.beginPath(); g.arc(-R * 0.08, -R * 0.2, R * 0.105, 0, 6.2832); g.fill();
        g.beginPath(); g.arc(R * 0.32, -R * 0.06, R * 0.09, 0, 6.2832); g.fill();
        g.beginPath(); g.arc(R * 0.14, -R * 0.52, R * 0.09, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.beginPath(); g.ellipse(-R * 0.38, -R * 0.42, R * 0.2, R * 0.1, -0.6, 0, 6.2832); g.fill();
      } else {
        // 西瓜（整只）：绿球 + 深绿纵纹 + 高光
        gr = g.createRadialGradient(-R * 0.34, -R * 0.38, R * 0.06, 0, 0, R * 1.08);
        gr.addColorStop(0, '#b0ef72'); gr.addColorStop(0.42, '#5cbd4a'); gr.addColorStop(0.84, '#2f8f38'); gr.addColorStop(1, '#1e6b2c');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(20, 92, 40, 0.75)'; g.lineWidth = R * 0.105; g.lineCap = 'round';
        for (i = -2; i <= 2; i++) {
          var off = i * R * 0.38;
          g.beginPath(); g.moveTo(off * 0.42, -R * 1.06); g.quadraticCurveTo(off * 2.1, 0, off * 0.42, R * 1.06); g.stroke();
        }
        g.fillStyle = 'rgba(255,255,255,0.30)';
        g.beginPath(); g.ellipse(-R * 0.40, -R * 0.46, R * 0.24, R * 0.12, -0.6, 0, 6.2832); g.fill();
      }
      g.restore();
    }
    function sprite(lv) {
      if (sprites[lv]) return sprites[lv];
      var R = RAD[lv], size = Math.ceil(R * 2 * dpr) + 6;
      var cv = document.createElement('canvas'); cv.width = size; cv.height = size;
      var g = cv.getContext('2d');
      g.translate(size / 2, size / 2); g.scale(dpr, dpr);
      paintFruit(g, lv, R);
      sprites[lv] = cv;
      return cv;
    }

    // ---------- 几何 / 布局 ----------
    // 跟随窗口尺寸整体等比缩放（460×600 基准写 zoom），舞台按 wrap 可用区取 1.5 高宽比
    function fit() {
      if (!el.isConnected) return;
      var body = el.querySelector('.win-body');
      var bw = body.clientWidth, bh = body.clientHeight;
      if (!bw || !bh) return;
      var s = Math.min(bw / 460, bh / 600);
      app.style.zoom = Math.round(s * 1000) / 1000;
      measure();
    }
    function measure() {
      var aw = wrap.clientWidth, ah = wrap.clientHeight;
      if (!aw || !ah) return;
      var cw = Math.min(aw, Math.floor(ah / ASPECT));
      if (cw < 120) cw = 120;
      var ch = Math.round(cw * ASPECT);
      var nd = Math.min(2, (window.devicePixelRatio || 1) * Math.max(1, +app.style.zoom || 1));
      if (W === cw && H === ch && dpr === nd) return;
      var changed = (W !== cw || H !== ch);
      dpr = nd; W = cw; H = ch; S = W / 333;
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wallW = 7 * S; inL = 14 * S + wallW; inR = W - 14 * S - wallW;
      lineY = 84 * S; inTop = lineY - 54 * S; botY = H - 10 * S;
      kR = (inR - inL) / 720;
      for (var i = 0; i < 10; i++) RAD[i] = RW[i] * kR;
      sprites = [];
      if (changed && (state === 'run' || state === 'pause')) { reset(); paintNext(); if (state === 'pause') draw(); return; }
      reset(); draw();
    }
    if (window.ResizeObserver) {
      new ResizeObserver(fit).observe(el.querySelector('.win-body'));
      new ResizeObserver(function () { measure(); }).observe(wrap);
    } else {
      window.addEventListener('resize', fit);
    }
    function clampX(lv, x) { var r = RAD[lv]; return Math.max(inL + r + 0.5, Math.min(inR - r - 0.5, x)); }
    function pendY(lv) { return lineY - RAD[lv] - 12 * S; }
    function wallFix(f) {
      if (f.x < inL + f.r) { f.x = inL + f.r; if (f.vx < 0) f.vx = -f.vx * WALL_REST; }
      if (f.x > inR - f.r) { f.x = inR - f.r; if (f.vx > 0) f.vx = -f.vx * WALL_REST; }
      if (f.y > botY - f.r) { f.y = botY - f.r; if (f.vy > 0) f.vy = -f.vy * WALL_REST; f.vx *= 0.94; f.landed = true; }
      if (f.y < f.r - 60 * S) { f.y = f.r - 60 * S; if (f.vy < 0) f.vy = 0; }
    }

    // ---------- 水果 / 回合 ----------
    function mkFruit(lv, x, y, vx, vy) {
      var r = RAD[lv];
      return { lv: lv, r: r, m: r * r, x: x, y: y, vx: vx || 0, vy: vy || 0, ang: (Math.random() - 0.5) * 0.5, bt: -1, dead: false, rest: false, stillT: 0, fix: 0, landed: false };
    }
    function pickNext() {
      var lv;
      if (seedIdx < SEED.length) lv = SEED[seedIdx++];
      else lv = Math.floor(Math.random() * RAND_MAX);
      return lv;
    }
    function spawnPend() {
      var lv = curLv;
      pend = { lv: lv, x: clampX(lv, (inL + inR) / 2), r: RAD[lv], y: pendY(lv), t: 0 };
    }
    function paintNext() {
      var lb = NAMES[nextLv] || '';
      nextLb.textContent = lb;
      var cw = nextCv.clientWidth || 30, d = Math.min(2, (window.devicePixelRatio || 1) * Math.max(1, +app.style.zoom || 1));
      if (nextCv.width !== Math.round(cw * d)) { nextCv.width = Math.round(cw * d); nextCv.height = Math.round(cw * d); }
      if (!nextCv.width) return;
      var g = nextCv.getContext('2d');
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, cw, cw);
      g.save(); g.translate(cw / 2, cw / 2);
      paintFruit(g, nextLv, cw * 0.42);
      g.restore();
    }
    function reset() {
      if (!W) return;
      fruits = []; merges = []; parts = []; floats = []; pops = []; giant = null;
      score = 0; simT = 0; dangerT = 0; dragging = false;
      seedIdx = 1; curLv = SEED[0]; nextLv = pickNext();   // 开局第一颗葡萄（原版 firstFruit=0），next 走 startFruits 序列
      spawnPend(); paintNext();
      scoreEl.textContent = '0';
      if (tipEl) tipEl.classList.remove('hot');
    }
    function start() {
      if (state === 'run') return;
      reset(); state = 'run';
      readyEl.hidden = true; overEl.hidden = true;
      pauseBtn.textContent = '暂停';
      stopLoop(); last = 0; raf = requestAnimationFrame(loop);
      focusApp();
    }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function togglePause() {
      if (state === 'run') { state = 'pause'; stopLoop(); pauseBtn.textContent = '继续'; dragging = false; draw(); }
      else if (state === 'pause') { state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop); paintNext(); }
    }
    function dropPend() {
      if (!pend || state !== 'run') return;
      fruits.push(mkFruit(pend.lv, pend.x, pend.y, 0, 140 * S));
      curLv = nextLv; nextLv = pickNext();
      spawnPend(); paintNext();
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); dragging = false;
      if (score > best) { best = score; bestEl.textContent = best; }
      save();
      overSub.textContent = '得分 ' + score + ' · 最高 ' + best;
      overEl.classList.remove('in'); void overEl.offsetWidth; overEl.classList.add('in');
      overEl.hidden = false;
      if (tipEl) tipEl.classList.remove('hot');
      draw();
    }

    // ---------- 物理：圆形刚体（重力 + 圆-圆碰撞 + 墙），3 子步 × 3 次碰撞迭代 ----------
    function queueMerge(a, b) { a.dead = true; b.dead = true; merges.push([a, b]); }
    function physics(dt) {
      var n = fruits.length, i, j, k, it, h = dt / 3, G = GRAV * S, cap = 2400 * S, cap2 = cap * cap;
      for (it = 0; it < 3; it++) {
        for (i = 0; i < n; i++) {
          var f = fruits[i];
          if (f.dead) continue;
          if (f.fix > 0) f.fix--;
          f.vy += G * h;
          f.vx *= 1 - 0.15 * h; f.vy *= 1 - 0.15 * h;
          var sp2 = f.vx * f.vx + f.vy * f.vy;
          if (sp2 > cap2) { var q = cap / Math.sqrt(sp2); f.vx *= q; f.vy *= q; }
          f.x += f.vx * h; f.y += f.vy * h;
          wallFix(f);
        }
        for (k = 0; k < 3; k++) {
          for (i = 0; i < n; i++) {
            var a = fruits[i];
            if (a.dead) continue;
            for (j = i + 1; j < n; j++) {
              var b = fruits[j];
              if (b.dead) continue;
              var dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
              if (d2 >= rr * rr) continue;
              // 对齐原版「落入 fruitNode 才计入最高高度」：触底或碰到已落罐水果即算落罐
              if (a.landed || b.landed) { a.landed = true; b.landed = true; }
              if (it === 0 && k === 0 && a.lv === b.lv && a.fix <= 0 && b.fix <= 0) { queueMerge(a, b); break; }
              var dist = Math.sqrt(d2) || 0.001, nx = dx / dist, ny = dy / dist, ov = rr - dist;
              var ima = a.fix > 0 ? 0 : 1 / a.m, imb = b.fix > 0 ? 0 : 1 / b.m;
              var tot = ima + imb;
              if (tot <= 0) continue;
              var corr = ov * 0.7 / tot;
              a.x -= nx * corr * ima; a.y -= ny * corr * ima;
              b.x += nx * corr * imb; b.y += ny * corr * imb;
              var rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                var jn = -(1 + REST) * vn / tot;
                a.vx -= nx * jn * ima; a.vy -= ny * jn * ima;
                b.vx += nx * jn * imb; b.vy += ny * jn * imb;
                var tx = -ny, ty = nx;
                var vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
                var jt = -vt * (1 - TANG) / tot;
                a.vx -= tx * jt * ima; a.vy -= ty * jt * ima;
                b.vx += tx * jt * imb; b.vy += ty * jt * imb;
              }
            }
          }
          for (i = 0; i < n; i++) if (!fruits[i].dead) wallFix(fruits[i]);
        }
      }
    }
    function addScore(n, x, y, big) {
      score += n; scoreEl.textContent = score;
      floats.push({ x: x, y: y, vy: 46 * S, txt: '+' + n, c: big ? '#e8324c' : '#1f8a55', t: 0, life: big ? 1.25 : 0.85, big: !!big });
    }
    function burst(x, y, R, lv) {
      var col = JUICE[lv] || '#ff5a6a', i, a, sp;
      for (i = 0; i < 8 + Math.min(8, lv * 2); i++) {
        a = Math.random() * 6.2832; sp = (90 + Math.random() * 200) * S;
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80 * S, r: (1.8 + Math.random() * 2.6) * S, c: col, life: 0.35 + Math.random() * 0.3, max: 0.65, rot: 0, vr: 0, sq: false });
      }
      for (i = 0; i < 4; i++) {
        a = Math.random() * 6.2832; sp = (60 + Math.random() * 140) * S;
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60 * S, r: (1.2 + Math.random() * 1.6) * S, c: '#ffffff', life: 0.22 + Math.random() * 0.2, max: 0.42, rot: 0, vr: 0, sq: false });
      }
    }
    function confetti(x, y) {
      var cols = ['#ff5a6a', '#ffd23e', '#5cbd4a', '#4aa8ff', '#c084ff', '#ff9d2e'], i, a, sp;
      for (i = 0; i < 46; i++) {
        a = -Math.PI * Math.random(); sp = (160 + Math.random() * 320) * S;
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60 * S, r: (2.2 + Math.random() * 2.6) * S, c: cols[i % cols.length], life: 0.8 + Math.random() * 0.6, max: 1.4, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14, sq: true });
      }
    }
    function resolveMerges() {
      while (merges.length) {
        var pr = merges.shift(), a = pr[0], b = pr[1];
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, lv = a.lv;
        burst(mx, my, Math.max(a.r, b.r), lv);
        if (lv >= 9) {
          // 两个西瓜 → 大西瓜奖励动画：+（9+1）+100 分，两个西瓜消失（对齐原版 border==9 分支）
          giant = { x: mx, y: my, t: 0 };
          addScore(110, mx, my - a.r * 0.5, 1);
          confetti(mx, my);
        } else {
          var nf = mkFruit(lv + 1, mx, my, (a.vx + b.vx) * 0.5, (a.vy + b.vy) * 0.5 - 40 * S);
          nf.bt = simT; nf.fix = 6; nf.landed = a.landed || b.landed;
          fruits.push(nf);
          addScore(lv + 1, mx, my - nf.r * 0.55, lv + 1 >= 8);
          pops.push({ x: mx, y: my, r: nf.r, t: 0 });
        }
      }
      var alive = [], i;
      for (i = 0; i < fruits.length; i++) if (!fruits[i].dead) alive.push(fruits[i]);
      fruits = alive;
    }
    function updateFx(dt) {
      var i;
      for (i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.vy += GRAV * 0.5 * S * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.y > botY - p.r) { p.y = botY - p.r; p.vy = -p.vy * 0.3; p.vx *= 0.7; }
      }
      for (i = floats.length - 1; i >= 0; i--) {
        var fl = floats[i]; fl.t += dt;
        if (fl.t >= fl.life) { floats.splice(i, 1); continue; }
        fl.y -= fl.vy * dt;
      }
      for (i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.3) pops.splice(i, 1); }
      if (giant) { giant.t += dt; if (giant.t > 1.12) giant = null; }
      if (pend) pend.t += dt;
    }
    function step(dt) {
      simT += dt;
      if (fruits.length) { physics(dt); resolveMerges(); }
      var i, f, top = 1e9, slow = Math.pow(0.0004, dt);
      for (i = 0; i < fruits.length; i++) {
        f = fruits[i];
        if (f.dead) continue;
        var sp = Math.sqrt(f.vx * f.vx + f.vy * f.vy);
        if (sp < 46 * S) { f.stillT += dt; if (f.stillT > 0.22) f.rest = true; }
        else { f.stillT = 0; f.rest = false; }
        if (f.rest) { f.vx *= slow; f.vy *= slow; }
        f.ang += (f.vx / f.r) * dt * 0.55;
        if (f.landed && f.y - f.r < top) top = f.y - f.r;
      }
      updateFx(dt);
      // 对齐原版 testEnd：最高「已落罐」水果顶端越过警戒线 20 原版像素（lineY - fruitHeigth < -20）即危险，
      // 不要求水果静止（否则堆挤微动时永不结算）；0.9s 缓冲避免刚触堆顶瞬间误杀，抖动减速但不瞬间清零
      if (top < lineY - 20 * kR) {
        dangerT += dt;
        if (dangerT > 0.9) { gameOver(); return; }
      } else dangerT = Math.max(0, dangerT - dt * 0.8);
      if (tipEl) tipEl.classList.toggle('hot', dangerT > 0.12);
    }
    function loop(now) {
      raf = 0;
      if (state !== 'run') return;
      if (!el.isConnected) return;   // 关窗自动停跑
      var dt = last ? Math.min(0.034, (now - last) / 1000) : 0.016;
      last = now;
      step(dt);
      draw();
      if (state === 'run') raf = requestAnimationFrame(loop); else raf = 0;
    }

    // ---------- 绘制 ----------
    function draw() {
      if (!W) return;
      var i, gr;
      ctx.clearRect(0, 0, W, H);
      // 桌布背景
      gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#f0faf4'); gr.addColorStop(0.55, '#e3f5e9'); gr.addColorStop(1, '#d3eedd');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      gr = ctx.createRadialGradient(W * 0.5, 0, 0, W * 0.5, 0, H * 0.7);
      gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      // 玻璃罐
      var cw = (inR - inL) + wallW * 2, cx0 = inL - wallW, chh = botY - inTop + 10 * S;
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      rrect(ctx, cx0, inTop, cw, chh, 16 * S); ctx.fill();
      gr = ctx.createLinearGradient(0, inTop, 0, inTop + 54 * S);
      gr.addColorStop(0, 'rgba(46,120,80,0.10)'); gr.addColorStop(1, 'rgba(46,120,80,0)');
      ctx.fillStyle = gr; rrect(ctx, cx0 + wallW * 0.5, inTop + 1.5, cw - wallW, 54 * S, 12 * S); ctx.fill();
      ctx.strokeStyle = 'rgba(46,140,94,0.30)'; ctx.lineWidth = 2 * S;
      rrect(ctx, cx0, inTop, cw, chh, 16 * S); ctx.stroke();
      gr = ctx.createLinearGradient(0, botY - 1, 0, botY + 10 * S);
      gr.addColorStop(0, '#5bc484'); gr.addColorStop(1, '#2e8b57');
      ctx.fillStyle = gr; rrect(ctx, cx0, botY - 1, cw, 10 * S, 5 * S); ctx.fill();
      // 挂起引导虚线
      if (pend && state === 'run') {
        ctx.save(); ctx.setLineDash([3 * S, 5 * S]); ctx.lineWidth = 1.6 * S; ctx.strokeStyle = 'rgba(60,150,100,0.26)';
        ctx.beginPath(); ctx.moveTo(pend.x, pend.y + pend.r + 5 * S); ctx.lineTo(pend.x, botY - 2 * S); ctx.stroke(); ctx.restore();
      }
      // 合成光环
      for (i = 0; i < pops.length; i++) {
        var pp = pops[i], u = pp.t / 0.3;
        ctx.save(); ctx.globalAlpha = (1 - u) * 0.75;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * S * (1 - u * 0.5);
        ctx.beginPath(); ctx.arc(pp.x, pp.y, pp.r * (0.6 + u * 0.85), 0, 6.2832); ctx.stroke(); ctx.restore();
      }
      // 水果
      for (i = 0; i < fruits.length; i++) {
        var f = fruits[i];
        if (f.dead) continue;
        var cv = sprite(f.lv), half = (cv.width / dpr) / 2, sc = 1;
        if (f.bt >= 0) { var t = (simT - f.bt) / 0.24; if (t >= 1) { sc = 1; f.bt = -1; } else sc = backOut(Math.max(0, t)); }
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.ang); ctx.scale(sc, sc);
        ctx.drawImage(cv, -half, -half, half * 2, half * 2);
        ctx.restore();
      }
      // 挂起水果
      if (pend && (state === 'run' || state === 'pause')) {
        var pcv = sprite(pend.lv), ph = (pcv.width / dpr) / 2;
        var pt = pend.t / 0.22, psc = pt >= 1 ? 1 : backOut(Math.max(0, pt));
        var pyy = pend.y + Math.sin(simT * 2.6) * 2.2 * S;
        ctx.save(); ctx.translate(pend.x, pyy); ctx.scale(psc, psc);
        ctx.drawImage(pcv, -ph, -ph, ph * 2, ph * 2);
        ctx.restore();
      }
      // 大西瓜（两西瓜合成的奖励动画）
      if (giant) {
        var gt = giant.t, gsc, gal = 1, gy = giant.y;
        if (gt < 0.18) gsc = 1.3 * backOut(gt / 0.18);
        else if (gt < 0.62) { gsc = 1.3 + Math.sin((gt - 0.18) * 11) * 0.05; gy -= (gt - 0.18) * 40 * S; }
        else { var gu = Math.min(1, (gt - 0.62) / 0.5); gsc = 1.3 * (1 - gu * 0.3); gal = 1 - gu; gy -= 0.18 * 40 * S + gu * gu * 130 * S; }
        var gcv = sprite(9), gh = (gcv.width / dpr) / 2;
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, gal));
        gr = ctx.createRadialGradient(giant.x, gy, 0, giant.x, gy, gh * gsc * 1.3);
        gr.addColorStop(0, 'rgba(255,238,140,0.6)'); gr.addColorStop(1, 'rgba(255,238,140,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(giant.x, gy, gh * gsc * 1.3, 0, 6.2832); ctx.fill();
        ctx.translate(giant.x, gy); ctx.rotate(Math.sin(gt * 9) * 0.08); ctx.scale(gsc, gsc);
        ctx.drawImage(gcv, -gh, -gh, gh * 2, gh * 2);
        ctx.restore();
      }
      // 粒子
      for (i = 0; i < parts.length; i++) {
        var p = parts[i];
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.max * 0.55)));
        ctx.fillStyle = p.c;
        if (p.sq) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      // 警戒线（虚线；危险时加粗闪烁）
      ctx.save();
      ctx.setLineDash([7 * S, 5 * S]);
      ctx.lineWidth = (dangerT > 0 ? 2.6 : 1.8) * S;
      var blink = 0.5 + 0.5 * Math.sin(simT * 18);
      ctx.strokeStyle = dangerT > 0 ? 'rgba(255,70,84,' + (0.45 + 0.5 * blink).toFixed(3) + ')' : 'rgba(255,96,110,0.58)';
      ctx.beginPath(); ctx.moveTo(inL - 3 * S, lineY); ctx.lineTo(inR + 3 * S, lineY); ctx.stroke();
      ctx.restore();
      // 浮字
      for (i = 0; i < floats.length; i++) {
        var fl = floats[i], fu = fl.t / fl.life, fal = fu > 0.62 ? 1 - (fu - 0.62) / 0.38 : 1;
        var fsc = fu < 0.16 ? 0.55 + (fu / 0.16) * 0.6 : 1.15 - Math.min(0.15, (fu - 0.16) * 0.35);
        ctx.save(); ctx.globalAlpha = Math.max(0, fal);
        ctx.translate(fl.x, fl.y); ctx.scale(fsc, fsc);
        ctx.font = '800 ' + (fl.big ? 21 : 15) * S + 'px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4 * S; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeText(fl.txt, 0, 0); ctx.fillStyle = fl.c; ctx.fillText(fl.txt, 0, 0);
        ctx.restore();
      }
    }

    // ---------- 输入：鼠标按住画布左右拖动选位置、松手掉落（窗口内松开都算）；方向键 ←/→ 微调、空格/↓ 掉落 ----------
    function evX(e) {
      var r = canvas.getBoundingClientRect();
      var cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
      return (cx - r.left) * (W / (r.width || W));   // 画布 css 尺寸与 W 一致，比例兜底兼容 zoom 取整误差
    }
    function tDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (state === 'pause') { togglePause(); focusApp(); return; }
      if (state !== 'run' || !pend) return;
      if (e.preventDefault) e.preventDefault();
      dragging = true;
      pend.t = 9;
      pend.x = clampX(pend.lv, evX(e));
      focusApp();
    }
    function tMove(e) {
      if (!dragging || state !== 'run' || !pend) return;
      if (e.preventDefault) e.preventDefault();
      pend.x = clampX(pend.lv, evX(e));
    }
    function tUp(e) {
      if (!dragging) return;
      if (e && e.preventDefault) e.preventDefault();
      dragging = false;
      dropPend();
    }
    canvas.addEventListener('mousedown', tDown);
    window.addEventListener('mousemove', tMove);
    window.addEventListener('mouseup', tUp);
    app.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (state === 'pause' && (e.code === 'Space' || e.key === ' ')) { e.preventDefault(); togglePause(); return; }
      if (state !== 'run' || !pend) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); pend.t = 9; pend.x = clampX(pend.lv, pend.x - 16 * S); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); pend.t = 9; pend.x = clampX(pend.lv, pend.x + 16 * S); }
      else if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); if (!e.repeat) dropPend(); }
    });
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) setTimeout(focusApp, 0);
    });

    startBtn.addEventListener('click', start);
    againBtn.addEventListener('click', start);
    newBtn.addEventListener('click', function () {
      if (state === 'run' || state === 'pause') {
        if (score > best) { best = score; bestEl.textContent = best; }
        save(); stopLoop();
      }
      state = 'ready'; start();
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'over') { start(); return; }
      togglePause(); focusApp();
    });
    nextBtn.addEventListener('click', function () {
      var nl = nextLv, t;
      for (t = 0; t < 8 && nl === nextLv; t++) nl = Math.floor(Math.random() * RAND_MAX);
      nextLv = nl; paintNext();
    });
    function onVis() {
      if (!el.isConnected) { document.removeEventListener('visibilitychange', onVis); return; }
      if (document.hidden && state === 'run') togglePause();
    }
    document.addEventListener('visibilitychange', onVis);

    reset(); fit(); draw();
    readyEl.hidden = false;
    setTimeout(focusApp, 60);

    // 仅自动化验收用（URL 带 ?dgtest=1）：暴露状态与操控，正常访问不存在该钩子
    if (/[?&]dgtest=1/.test(location.search)) {
      window.__dxTest = el.__dxTest = {
        info: function () {
          var i, out = [];
          for (i = 0; i < fruits.length; i++) {
            var f = fruits[i];
            out.push({ lv: f.lv, x: Math.round(f.x), y: Math.round(f.y), r: Math.round(f.r), vx: Math.round(f.vx), vy: Math.round(f.vy), rest: !!f.rest, landed: !!f.landed, dead: !!f.dead });
          }
          var top = 1e9;
          for (i = 0; i < fruits.length; i++) if (!fruits[i].dead && fruits[i].landed && fruits[i].y - fruits[i].r < top) top = fruits[i].y - fruits[i].r;
          return { state: state, score: score, best: best, cur: curLv, next: nextLv,
            pend: pend ? { lv: pend.lv, x: Math.round(pend.x), y: Math.round(pend.y), r: Math.round(pend.r) } : null,
            fruits: out, merges: merges.length, W: Math.round(W), H: Math.round(H), S: Math.round(S * 1000) / 1000,
            inL: Math.round(inL), inR: Math.round(inR), lineY: Math.round(lineY), botY: Math.round(botY), wallW: Math.round(wallW * 10) / 10,
            top: top === 1e9 ? -1 : Math.round(top * 10) / 10, overPx: Math.round(20 * kR * 100) / 100,
            rad: RAD.map(function (v) { return Math.round(v * 10) / 10; }),
            dangerT: Math.round(dangerT * 100) / 100, overShown: !overEl.hidden, readyShown: !readyEl.hidden,
            giant: giant ? Math.round(giant.t * 100) / 100 : -1, pauseTxt: pauseBtn.textContent,
            canvasW: Math.round(canvas.getBoundingClientRect().width), canvasH: Math.round(canvas.getBoundingClientRect().height),
            overSub: overSub.textContent, nextLb: nextLb.textContent, parts: parts.length, floats: floats.length };
        },
        setNext: function (lv) { nextLv = lv; paintNext(); },
        setCur: function (lv) { curLv = lv; spawnPend(); },
        movePend: function (x) { if (pend) pend.x = clampX(pend.lv, x); },
        drop: function () { dropPend(); },
        dropAt: function (x) { if (pend) { pend.x = clampX(pend.lv, x); pend.t = 9; dropPend(); } },
        spawn: function (lv, x, y, vx, vy) { var f = mkFruit(lv, x, y, vx || 0, vy || 0); f.landed = true; fruits.push(f); return fruits.length - 1; },
        clear: function () { fruits = []; merges = []; giant = null; parts = []; },
        forceOver: function () { gameOver(); }
      };
    }
  }

  function openDxg() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('dxg', '合成大西瓜', html(), { klass: 'app-dxg', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__dgWired) { el.__dgWired = true; wire(el); }
    return el;
  }

  window.XZGameDxg = { open: openDxg };
})();
