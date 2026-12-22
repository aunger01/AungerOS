// Aunger OS · 小游戏：跳一跳（电脑版）
// 改编自手机端 ios/apps.js initTyt（原版 iweb/game-new/yx/tyt），纯 Canvas 绘制、零外部资源。
// 按住鼠标蓄力、松开起跳（空格键同效）；落点在方块顶面菱形内算成功、踩中正中心 = 完美（连击 +2/+4/…封顶 +10）；
// 三档难度（简单 / 普通 / 困难）+ 每成功跳 6 次过一关共 10 关 + 通关后继续无尽；Q 弹弹簧变形/粒子/浮字同手机端。
// 进度存 localStorage['xz.tyt.v1'] = {best, d, maxLv, cleared}（桌面命名空间，与手机 xz.tyt.ios.v1 隔离）。
(function () {
  if (window.XZGameTyt) return;

  var KEY = 'xz.tyt.v1';
  var JUMP_PER_LV = 6;   // 每成功跳 6 次过一关
  var GOAL_LV = 10;      // 通关目标关卡
  var ASPECT = 1.5;      // 画布高宽比（与手机端一致）

  function html() {
    return '<div class="g-app ty-app" tabindex="-1">' +
      '<div class="g-head ty-head">' +
        '<div class="g-brand ty-brand">跳一跳</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">得分</span><b class="ty-score">0</b></div>' +
          '<div class="g-score"><span class="g-lab">最高</span><b class="ty-best">0</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="ty-bar">' +
        '<button type="button" class="g-btn ty-pause">暂停</button>' +
        '<button type="button" class="g-btn ty-btn-p ty-new">重新开始</button>' +
        '<span class="ty-hint">按住蓄力 · 松开起跳（空格同效）</span>' +
      '</div>' +
      '<div class="ty-top">' +
        '<div class="ty-seg" role="group" aria-label="难度">' +
          '<button type="button" class="ty-segb" data-d="1">简单</button>' +
          '<button type="button" class="ty-segb" data-d="2">普通</button>' +
          '<button type="button" class="ty-segb" data-d="3">困难</button>' +
        '</div>' +
        '<span class="ty-diffhint">难度越高，方块越小、距离越远</span>' +
      '</div>' +
      '<div class="ty-level">' +
        '<span class="ty-level-t">第 <b class="ty-lv-cur">1</b> / <span class="ty-lv-total">10</span> 关</span>' +
        '<span class="ty-level-bar"><i class="ty-level-fill"></i></span>' +
        '<span class="ty-level-sub">还差 <b class="ty-lv-need">6</b> 跳过关</span>' +
      '</div>' +
      '<div class="ty-wrap">' +
        '<div class="ty-stage">' +
          '<canvas class="ty-canvas"></canvas>' +
          '<div class="ty-lvup" hidden><span class="ty-lvup-txt">第 2 关</span></div>' +
          '<div class="g-over ty-over" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title">掉下去了</h3><p class="g-over-sub ty-over-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn ty-btn-p ty-again">再跳一次</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="g-over ty-win" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title ty-win-title">通关啦！</h3><p class="g-over-sub ty-win-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn ty-btn-p ty-endless">继续挑战</button>' +
              '<button type="button" class="g-btn ty-winagain">再跳一次</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="ty-ready" hidden><span class="ty-ready-t">按住鼠标蓄力，松开起跳</span>' +
            '<span class="ty-ready-s">按得越久跳得越远 · 踩中正中心 = 完美加分<br>鼠标按住画布或空格键蓄力，松开即跳</span>' +
            '<span class="ty-ready-tags"><i class="ty-tag">中心完美 +2</i><i class="ty-tag ok">连击越高加分越多</i><i class="ty-tag warn">跳过头会掉下去</i></span>' +
            '<button type="button" class="g-btn ty-btn-p ty-start">开始跳跃</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.ty-app');
    var wrap = el.querySelector('.ty-wrap');
    var stage = el.querySelector('.ty-stage');
    var canvas = el.querySelector('.ty-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.ty-score');
    var bestEl = el.querySelector('.ty-best');
    var pauseBtn = el.querySelector('.ty-pause');
    var newBtn = el.querySelector('.ty-new');
    var overEl = el.querySelector('.ty-over');
    var overSub = el.querySelector('.ty-over-sub');
    var againBtn = el.querySelector('.ty-again');
    var readyEl = el.querySelector('.ty-ready');
    var startBtn = el.querySelector('.ty-start');
    var lvCurEl = el.querySelector('.ty-lv-cur');
    var lvTotalEl = el.querySelector('.ty-lv-total');
    var lvNeedEl = el.querySelector('.ty-lv-need');
    var lvFillEl = el.querySelector('.ty-level-fill');
    var lvupEl = el.querySelector('.ty-lvup');
    var lvupTxt = el.querySelector('.ty-lvup-txt');
    var winEl = el.querySelector('.ty-win');
    var winSub = el.querySelector('.ty-win-sub');
    var endlessBtn = el.querySelector('.ty-endless');
    var winAgainBtn = el.querySelector('.ty-winagain');
    var segEls = [].slice.call(el.querySelectorAll('.ty-segb'));

    var TAN = 0.55, COS = 1 / Math.sqrt(1 + TAN * TAN), SIN = TAN * COS;   // 跳跃方向斜向上 tanθ=0.55（约 28.8°）
    // 三档起步难度：hw 方块水平半宽 / dMin,dMax 跳跃距离范围 / vc 蓄力速度（逻辑 px、逻辑 px/s，逻辑基准宽 393）
    var DIFFS = [
      { hw: 68, dMin: 108, dMax: 188, vc: 170, name: '简单' },
      { hw: 65, dMin: 132, dMax: 216, vc: 185, name: '普通' },
      { hw: 61, dMin: 150, dMax: 240, vc: 200, name: '困难' }
    ];
    // 方块配色取自原版素材（橙 / 青柠 / 灰）：[顶面, 左侧面, 右侧面]
    var TONES = [
      ['#f5803a', '#b8602b', '#d77033'],
      ['#baf044', '#6c8b27', '#8fb834'],
      ['#c2c2c2', '#949494', '#c4c4c4']
    ];
    // 弹簧参数（半隐式欧拉；z 压缩为正、拉伸为负）：方块稍慢带回弹、棋子更脆更弹 → Q 弹手感
    var BLK_K = 0.00050, BLK_C = 0.011;
    var FIG_K = 0.00137, FIG_C = 0.0207;

    var best = 0, diff = 1, maxLv = 1, cleared = false;
    try {
      var sv = JSON.parse(localStorage.getItem(KEY) || '{}');
      best = sv && sv.best > 0 ? sv.best : 0;
      if (sv && sv.d >= 1 && sv.d <= 3) diff = sv.d;
      if (sv && sv.maxLv >= 1) maxLv = Math.min(999, sv.maxLv);
      cleared = !!(sv && sv.cleared);
    } catch (e) {}
    bestEl.textContent = best;
    lvTotalEl.textContent = GOAL_LV;
    function paintSeg() {
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === diff);
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: best, d: diff, maxLv: maxLv, cleared: cleared })); } catch (e) {} }
    paintSeg();

    function focusApp() { try { app.focus({ preventScroll: true }); } catch (e) {} }

    var W = 0, H = 0, S = 1, dpr = 0;
    var state = 'ready';     // ready | run | pause | over | win
    var phase = 'idle';      // idle | charge | jump | pan | fall
    var raf = 0, last = 0;
    var level = 1, score = 0, jumpsInLv = 0, endless = false, combo = 0, lastNeed = -1, lastScoreShown = -1;
    var blocks = [], cur = 0, nxt = 1, dir = 1;
    var px = 0, py = 0, power = 0, maxPower = 0;
    var camX = 0, camY = 0, panFromX = 0, panFromY = 0, panToX = 0, panToY = 0, panT = 0, panDur = 260;
    var jFromX = 0, jFromY = 0, jToX = 0, jToY = 0, jT = 0, jDur = 420, jArc = 60, jDist = 0, jRot = 0;
    var fallVy = 0, fallRot = 0, fallVx = 0, fallT = 0;
    var pq = 0, pv = 0;      // 棋子压缩弹簧（pq 压缩量：+ 压扁 / − 拉伸；pv 速度）
    var parts = [], floats = [];
    var curP = null;         // 当前关卡参数（已乘 S）

    // 难度档为基础 + 关卡阶梯加难（幅度温和，方块始终够大、距离与速度封顶）
    function lvParams() {
      var D = DIFFS[diff - 1], k = Math.max(0, level - 1);
      var hwL = Math.max(46, D.hw - Math.min(10, k * 0.8));
      var dMinL = D.dMin + Math.min(24, k * 2.6);
      var dMaxL = Math.min(248, D.dMax + Math.min(22, k * 2.4));
      var vcL = Math.min(260, D.vc + Math.min(36, k * 4));
      return { hw: hwL * S, dMin: dMinL * S, dMax: dMaxL * S, vc: vcL * S / 1000 };   // vc: 屏幕 px/ms
    }
    function bZ(b) { return Math.max(-0.22, Math.min(0.30, b.z || 0)); }
    function blockDrop(b) { return b.hw * 0.62 * 0.82 * bZ(b); }
    function basePoint() {
      return { x: dir > 0 ? W * 0.24 : W * 0.76, y: H * 0.72 };
    }
    function paintLevel() {
      lvCurEl.textContent = level;
      var pct = Math.max(0, Math.min(1, jumpsInLv / JUMP_PER_LV));
      lvFillEl.style.width = Math.round(pct * 1000) / 10 + '%';
      var need = Math.max(0, JUMP_PER_LV - jumpsInLv);
      if (need !== lastNeed) { lastNeed = need; lvNeedEl.textContent = need; }
    }
    function saveBest() {
      if (score <= best) { save(); return; }
      best = score; bestEl.textContent = best; save();
    }

    // 跟随窗口尺寸整体等比缩放（460×600 基准写 zoom，再按可用区域重算画布）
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
      W = cw; H = ch; dpr = nd; S = W / 393;
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (changed && (state === 'ready' || state === 'over' || state === 'win')) reset();
      draw();
    }
    if (window.ResizeObserver) {
      new ResizeObserver(fit).observe(el.querySelector('.win-body'));
      new ResizeObserver(function () { measure(); }).observe(wrap);
    } else {
      window.addEventListener('resize', fit);
    }

    function spawnNext() {
      var P = lvParams();
      var b = blocks[cur];
      var dist = P.dMin + Math.random() * (P.dMax - P.dMin);
      var nx = b.wx + dir * dist * COS;
      var ny = b.wy - dist * SIN;
      // 相邻三块不重色（排除当前块与上一块的颜色，三色自然轮换）
      var excl2 = cur > 0 ? blocks[cur - 1].tone : -1;
      var cand = [];
      for (var ti = 0; ti < TONES.length; ti++) if (ti !== b.tone && ti !== excl2) cand.push(ti);
      var tone = cand[Math.floor(Math.random() * cand.length)];
      blocks.push({ wx: nx, wy: ny, hw: P.hw, tone: tone, dist: dist, z: 0, vz: 0 });
      nxt = blocks.length - 1;
    }
    function reset() {
      if (!W) return;
      level = 1; score = 0; jumpsInLv = 0; endless = false; combo = 0;
      lastNeed = -1; lastScoreShown = -1;
      parts = []; floats = []; fallT = 0; fallVy = 0; fallRot = 0; fallVx = 0; jRot = 0; pq = 0; pv = 0;
      curP = lvParams(); maxPower = curP.dMax * 1.18;
      blocks = [{ wx: 0, wy: 0, hw: curP.hw, tone: Math.floor(Math.random() * TONES.length), z: 0, vz: 0 }];
      cur = 0; px = 0; py = 0; power = 0; jT = 0;
      dir = Math.random() < 0.5 ? 1 : -1;
      spawnNext();
      var bp = basePoint();
      camX = bp.x - blocks[cur].wx; camY = bp.y - blocks[cur].wy;
      panFromX = camX; panFromY = camY; panToX = camX; panToY = camY; panT = 1;
      phase = 'idle';
      scoreEl.textContent = '0';
      paintLevel();
    }
    function start() {
      if (state === 'run') return;
      reset(); state = 'run';
      readyEl.hidden = true; overEl.hidden = true; winEl.hidden = true; lvupEl.hidden = true;
      pauseBtn.textContent = '暂停';
      stopLoop(); last = 0; raf = requestAnimationFrame(loop);
      focusApp();
    }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function togglePause() {
      if (state === 'run') {
        state = 'pause'; stopLoop(); pauseBtn.textContent = '继续';
        if (phase === 'charge') { phase = 'idle'; power = 0; }
      } else if (state === 'pause') {
        state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop);
      }
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); phase = 'idle';
      saveBest();
      var lvTxt = endless ? '无尽第 ' + level + ' 关' : '第 ' + level + ' 关';
      overSub.textContent = lvTxt + ' · 得分 ' + score + ' · 最高 ' + best;
      overEl.classList.remove('in'); void overEl.offsetWidth; overEl.classList.add('in');
      overEl.hidden = false; draw();
    }
    var lvupTimer = 0;
    function levelUpFlash(n) {
      lvupTxt.textContent = '第 ' + n + ' 关';
      lvupEl.classList.remove('in'); void lvupEl.offsetWidth; lvupEl.classList.add('in');
      lvupEl.hidden = false;
      clearTimeout(lvupTimer);
      lvupTimer = setTimeout(function () { if (el.isConnected) lvupEl.hidden = true; }, 1000);
    }
    function win() {
      if (state !== 'run') return;
      state = 'win'; stopLoop(); phase = 'idle';
      cleared = true; saveBest();
      winSub.textContent = '恭喜跳完全部 ' + GOAL_LV + ' 关 · 得分 ' + score + ' · 最高 ' + best;
      winEl.classList.remove('in'); void winEl.offsetWidth; winEl.classList.add('in');
      winEl.hidden = false; draw();
    }
    function beginCharge() {
      if (state !== 'run' || phase !== 'idle') return;
      phase = 'charge'; power = 0;
    }
    function releaseJump() {
      if (phase !== 'charge') return;
      if (power < 4 * S) { phase = 'idle'; power = 0; return; }   // 几乎没按住 → 视为误触取消
      doJump();
    }
    function doJump() {
      if (state !== 'run') return;
      if (phase !== 'idle' && phase !== 'charge') return;
      if (power <= 0) return;
      phase = 'jump';
      jFromX = px; jFromY = py + (blocks[cur] ? blockDrop(blocks[cur]) : 0);
      jDist = power;
      jToX = px + dir * power * COS;
      jToY = py - power * SIN;
      jT = 0; jRot = 0;
      jDur = 380 + Math.min(260, power * 0.8);
      jArc = 54 * S + Math.min(120 * S, power * 0.32);
      pv -= 0.012;                                  // 棋子「啵」地弹起：向上拉伸过冲
      if (blocks[cur]) blocks[cur].vz -= 0.0018;    // 脚下方块跟着往上顶
    }
    function startPan() {
      panFromX = camX; panFromY = camY;
      var bp = basePoint();
      panToX = bp.x - blocks[cur].wx; panToY = bp.y - blocks[cur].wy;
      panT = 0; panDur = 260;
      phase = 'pan';
    }
    function spawnFloat(wx, wy, txt) {
      floats.push({ x: wx, y: wy - 96 * S, txt: txt, life: 900, max: 900 });
    }
    function spawnDust(wx, wy) {
      for (var i = 0; i < 7; i++) {
        var a = Math.PI * (1.04 + Math.random() * 0.92);
        var sp = (0.020 + Math.random() * 0.050) * S;
        parts.push({ x: wx + (Math.random() - 0.5) * 16 * S, y: wy - 1 * S, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, life: 380 + Math.random() * 160, max: 520, size: (1.1 + Math.random() * 1.5) * S, c: '#ffffff' });
      }
    }
    function spawnSpark(wx, wy) {
      for (var i = 0; i < 9; i++) {
        var a = Math.random() * Math.PI * 2, sp = (0.04 + Math.random() * 0.07) * S;
        parts.push({ x: wx, y: wy, vx: Math.cos(a) * sp, vy: -Math.abs(Math.sin(a)) * sp - 0.02 * S, life: 520, max: 520, size: (1.8 + Math.random() * 2.2) * S });
      }
    }
    function land() {
      var tb = blocks[nxt];
      var dx = px - tb.wx, dy = py - tb.wy;
      var inside = Math.abs(dx) / tb.hw + Math.abs(dy) / (tb.hw * 0.575) <= 1;
      if (!inside) {
        phase = 'fall'; fallT = 0; fallVy = 0; fallRot = 0; fallVx = dir * 0.035 * S;
        return;
      }
      blocks[nxt].vz += 0.0034;    // 落地冲击：目标方块被踩得一沉再回弹
      pv += 0.0065;                // 棋子落地压扁后弹起摇摆
      spawnDust(px, py);
      cur = nxt;
      var perfect = Math.abs(dx) <= tb.hw * 0.20;
      if (perfect) {
        combo++;
        var bonus = Math.min(10, 2 * combo);
        score += bonus;
        spawnFloat(tb.wx, tb.wy, combo > 1 ? '完美 +' + bonus + ' ×' + combo : '完美 +' + bonus);
        spawnSpark(tb.wx, tb.wy);
        spawnDust(px, py);
      } else {
        combo = 0;
        score += 1;
      }
      if (score !== lastScoreShown) { lastScoreShown = score; scoreEl.textContent = score; }
      jumpsInLv++;
      if (jumpsInLv >= JUMP_PER_LV) {
        if (endless) {
          level++; jumpsInLv = 0;
          if (level > maxLv) { maxLv = level; save(); }
          curP = lvParams(); maxPower = curP.dMax * 1.18;
          levelUpFlash(level);
        } else if (level >= GOAL_LV) {
          jumpsInLv = JUMP_PER_LV;
          paintLevel();
          win();
          return;
        } else {
          level++; jumpsInLv = 0;
          if (level > maxLv) { maxLv = level; save(); }
          levelUpFlash(level);
        }
      }
      curP = lvParams(); maxPower = curP.dMax * 1.18;
      paintLevel();
      dir = Math.random() < 0.5 ? 1 : -1;
      spawnNext();
      startPan();
    }
    function step(dt) {
      var i;
      // —— 弹簧：方块（蓄力时被压扁；松手后回弹并向上拉长过冲；落地冲击回弹）——
      for (i = 0; i < blocks.length; i++) {
        var bb = blocks[i];
        var bT = 0;
        if (phase === 'charge' && i === cur) bT = 0.17 * Math.pow(Math.min(1, power / maxPower), 0.9);
        bb.vz += ((bT - bb.z) * BLK_K - bb.vz * BLK_C) * dt;
        bb.z += bb.vz * dt;
      }
      // —— 弹簧：棋子（蓄力越久蹲得越矮；松手弹起拉伸；落地压扁后回弹摇摆）——
      var pT = 0;
      if (phase === 'charge') pT = 0.34 * Math.pow(Math.min(1, power / maxPower), 0.85);
      else if (phase === 'jump') pT = -0.10;
      pv += ((pT - pq) * FIG_K - pv * FIG_C) * dt;
      pq += pv * dt;
      if (pq > 0.42) { pq = 0.42; if (pv > 0) pv = 0; }
      if (pq < -0.32) { pq = -0.32; if (pv < 0) pv = 0; }
      if (phase === 'charge') {
        power = Math.min(maxPower, power + curP.vc * dt);
      } else if (phase === 'jump') {
        jT += dt;
        var t = Math.min(1, jT / jDur);
        px = jFromX + (jToX - jFromX) * t;
        py = jFromY + (jToY - jFromY) * t - jArc * 4 * t * (1 - t);
        jRot = (dir > 0 ? 1 : -1) * t * Math.PI * 2;
        if (t >= 1) { px = jToX; py = jToY; jRot = 0; land(); if (state !== 'run') return; }
      } else if (phase === 'pan') {
        panT += dt;
        var tt = Math.min(1, panT / panDur);
        var ee = 1 - Math.pow(1 - tt, 3);
        camX = panFromX + (panToX - panFromX) * ee;
        camY = panFromY + (panToY - panFromY) * ee;
        if (tt >= 1) { camX = panToX; camY = panToY; phase = 'idle'; power = 0; }
      } else if (phase === 'fall') {
        fallT += dt;
        fallVy += 0.0019 * S * dt;
        px += fallVx * dt;
        py += fallVy * dt;
        fallRot += 0.0035 * (dir > 0 ? 1 : -1) * dt;
        if (fallT > 800 || (py + camY) > H + 90 * S) { gameOver(); return; }
      }
      for (i = parts.length - 1; i >= 0; i--) {
        var p = parts[i]; p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.vy += 0.00035 * S * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
      for (i = floats.length - 1; i >= 0; i--) {
        var f = floats[i]; f.life -= dt;
        if (f.life <= 0) { floats.splice(i, 1); continue; }
        f.y -= 0.03 * S * dt;
      }
    }
    function loop(ts) {
      raf = 0;
      if (state !== 'run') return;
      if (!el.isConnected) { if (phase === 'charge') { phase = 'idle'; power = 0; } return; }   // 关窗自动停跑
      if (!last) last = ts;
      var dt = Math.min(40, ts - last); last = ts;
      step(dt);
      if (state !== 'run') { draw(); return; }
      draw();
      raf = requestAnimationFrame(loop);
    }
    function rr(x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function drawBlock(sx, sy, b) {
      var hw = b.hw, z = bZ(b);
      var hh = hw * 0.575;        // 顶面菱形垂直半高（对齐原版 134:77）
      var bh = hw * 0.62;         // 方块厚度（对齐原版 82:134）
      var c = TONES[b.tone % TONES.length];
      // 压扁：顶面变宽变扁、厚度变薄（底边钉住）；拉伸（z<0）则反过来变高变窄
      var wx = hw * (1 + 0.32 * z), hx = hh * (1 + 0.32 * z);
      var bhc = bh * (1 - 0.82 * z);
      var ty = sy + (bh - bhc);
      // 地面柔影
      ctx.save();
      ctx.translate(sx, ty + hx + bhc - hw * 0.09);
      ctx.scale(1, 0.42);
      var sg = ctx.createRadialGradient(0, 0, hw * 0.30, 0, 0, hw * 1.24);
      sg.addColorStop(0, 'rgba(52, 58, 112, 0.20)'); sg.addColorStop(1, 'rgba(52, 58, 112, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, hw * 1.24, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // 左侧面（最暗，上亮下暗）
      ctx.beginPath();
      ctx.moveTo(sx - wx, ty); ctx.lineTo(sx, ty + hx); ctx.lineTo(sx, ty + hx + bhc); ctx.lineTo(sx - wx, ty + bhc); ctx.closePath();
      ctx.fillStyle = c[1]; ctx.fill();
      var gl = ctx.createLinearGradient(0, ty, 0, ty + hx + bhc);
      gl.addColorStop(0, 'rgba(255,255,255,0.10)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,0.14)');
      ctx.fillStyle = gl; ctx.fill();
      // 右侧面（中间调）
      ctx.beginPath();
      ctx.moveTo(sx, ty + hx); ctx.lineTo(sx + wx, ty); ctx.lineTo(sx + wx, ty + bhc); ctx.lineTo(sx, ty + hx + bhc); ctx.closePath();
      ctx.fillStyle = c[2]; ctx.fill();
      var gr = ctx.createLinearGradient(0, ty, 0, ty + hx + bhc);
      gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.10)');
      ctx.fillStyle = gr; ctx.fill();
      // 顶面菱形（原版纯色平顶，只加极淡的左亮右暗光泽）
      ctx.beginPath();
      ctx.moveTo(sx, ty - hx); ctx.lineTo(sx + wx, ty); ctx.lineTo(sx, ty + hx); ctx.lineTo(sx - wx, ty); ctx.closePath();
      ctx.fillStyle = c[0]; ctx.fill();
      var gt = ctx.createLinearGradient(sx - wx, ty - hx, sx + wx, ty + hx);
      gt.addColorStop(0, 'rgba(255,255,255,0.14)'); gt.addColorStop(0.55, 'rgba(255,255,255,0)'); gt.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = gt; ctx.fill();
      // 顶沿高光细边
      ctx.strokeStyle = 'rgba(255,255,255,0.40)'; ctx.lineWidth = Math.max(1, hw * 0.02); ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(sx - wx, ty); ctx.lineTo(sx, ty - hx); ctx.lineTo(sx + wx, ty); ctx.stroke();
    }
    function drawFigure(x, y, sq, rot) {
      // 深靛蓝棋子小人（圆头 + 细颈 + 圆锥裙摆、底部圆弧圆润收口，无五官）
      var h = 76 * S, rh = 10.5 * S, bw = 13 * S, yb = -9 * S, ry = 9.5 * S, rn = 4.8 * S;
      ctx.save();
      ctx.translate(x, y);
      if (rot) { ctx.translate(0, -h * 0.5); ctx.rotate(rot); ctx.translate(0, h * 0.5); }
      var sx2 = 1 / Math.sqrt(Math.max(0.3, sq));   // 压扁时变宽、拉伸时变细（近似保体积）
      ctx.scale(sx2, sq);
      var hy = -h + rh;
      // 身体：细颈 → 圆锥裙摆平滑外扩 → 下半椭圆弧圆底 → 镜像回颈
      ctx.beginPath();
      ctx.moveTo(-rn, -57 * S);
      ctx.bezierCurveTo(-7.4 * S, -45 * S, -12.2 * S, -27 * S, -bw, yb);
      ctx.ellipse(0, yb, bw, ry, 0, Math.PI, 0, true);
      ctx.bezierCurveTo(12.2 * S, -27 * S, 7.4 * S, -45 * S, rn, -57 * S);
      ctx.closePath();
      var g = ctx.createLinearGradient(-bw, 0, bw, 0);
      g.addColorStop(0, '#252946'); g.addColorStop(0.34, '#343960'); g.addColorStop(0.70, '#4d477c'); g.addColorStop(1, '#383b68');
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      var vg = ctx.createLinearGradient(0, -h, 0, 0);
      vg.addColorStop(0, 'rgba(255,255,255,0.10)'); vg.addColorStop(0.42, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(6,8,28,0.32)');
      ctx.fillStyle = vg; ctx.fillRect(-bw * 2, -h, bw * 4, h + 2 * S);
      var bg2 = ctx.createLinearGradient(-bw, 0, bw * 0.1, 0);
      bg2.addColorStop(0, 'rgba(152,164,228,0.34)'); bg2.addColorStop(1, 'rgba(152,164,228,0)');
      ctx.fillStyle = bg2; ctx.fillRect(-bw, -60 * S, bw * 1.1, 60 * S);
      ctx.restore();
      // 头球
      ctx.beginPath(); ctx.arc(0, hy, rh, 0, Math.PI * 2);
      var hb = ctx.createLinearGradient(-rh, 0, rh, 0);
      hb.addColorStop(0, '#2a2d4e'); hb.addColorStop(0.42, '#3b3f6a'); hb.addColorStop(0.74, '#4f4a80'); hb.addColorStop(1, '#3a3d6e');
      ctx.fillStyle = hb; ctx.fill();
      ctx.save(); ctx.clip();
      var hg = ctx.createRadialGradient(-rh * 0.36, hy - rh * 0.38, 0, -rh * 0.36, hy - rh * 0.38, rh * 1.15);
      hg.addColorStop(0, 'rgba(176,186,240,0.72)'); hg.addColorStop(0.5, 'rgba(150,160,222,0.20)'); hg.addColorStop(1, 'rgba(150,160,222,0)');
      ctx.fillStyle = hg; ctx.fillRect(-rh, hy - rh, rh * 2, rh * 2);
      ctx.restore();
      ctx.restore();
    }
    function drawPowerBar() {
      var bw = 132 * S, bh = 9 * S, bx = (W - bw) / 2, by = H - 30 * S;
      var ratio = Math.min(1, power / maxPower);
      ctx.fillStyle = 'rgba(90, 50, 20, 0.14)';
      rr(bx - 3 * S, by - 3 * S, bw + 6 * S, bh + 6 * S, (bh + 6 * S) / 2); ctx.fill();
      ctx.fillStyle = 'hsl(' + (120 - 125 * ratio) + ', 68%, 52%)';
      rr(bx, by, Math.max(bh, bw * ratio), bh, bh / 2); ctx.fill();
    }
    function draw() {
      if (!W) return;
      var i;
      // 背景：淡薰衣草渐变 + 顶部柔光
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f6f7fe'); g.addColorStop(0.55, '#eff1fb'); g.addColorStop(1, '#e7eaf8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rg = ctx.createRadialGradient(W * 0.5, H * 0.10, 0, W * 0.5, H * 0.10, W * 0.85);
      rg.addColorStop(0, 'rgba(255,255,255,0.65)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      // 方块（远 → 近）
      var order = blocks.slice().sort(function (a, b) { return a.wy - b.wy; });
      for (i = 0; i < order.length; i++) {
        var b = order[i];
        var sx = b.wx + camX, sy = b.wy + camY;
        if (sy < -160 * S || sy > H + 240 * S) continue;
        drawBlock(sx, sy, b);
      }
      // 玩家（站在方块顶面：方块被压扁时脚底跟着沉下去）
      var psx = px + camX, psy = py + camY;
      if (phase !== 'jump' && phase !== 'fall' && blocks[cur]) psy += blockDrop(blocks[cur]);
      var sq = Math.max(0.58, Math.min(1.34, 1 - pq));
      // 阴影（压扁时摊开、腾空时缩小）
      var rad = 12.8 * S * (1 + 0.30 * Math.max(0, pq)) * (phase === 'jump' ? Math.max(0.35, 1 - Math.sin(Math.min(1, jT / jDur) * Math.PI) * 0.6) : 1);
      ctx.fillStyle = 'rgba(60, 64, 110, 0.22)';
      ctx.beginPath(); ctx.ellipse(psx, psy + 1.6 * S, rad, rad * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      drawFigure(psx, psy, sq, phase === 'fall' ? fallRot : jRot);
      // 粒子
      for (i = 0; i < parts.length; i++) {
        var p = parts[i], a = Math.max(0, p.life / p.max);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.c || '#ffb347';
        ctx.beginPath(); ctx.arc(p.x + camX, p.y + camY, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // 浮字
      for (i = 0; i < floats.length; i++) {
        var f = floats[i], af = Math.max(0, Math.min(1, f.life / (f.max * 0.45)));
        ctx.save();
        ctx.globalAlpha = af;
        ctx.fillStyle = '#e0762f';
        ctx.font = '800 ' + (17 * S) + 'px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(f.txt, f.x + camX, f.y + camY);
        ctx.restore();
      }
      // 蓄力条
      if (phase === 'charge') drawPowerBar();
    }

    // ---------- 输入：鼠标按住画布蓄力、松开起跳；空格键同效 ----------
    function mDown(e) {
      if (e.button !== 0) return;
      if (state === 'pause') { togglePause(); return; }
      if (state !== 'run') return;
      if (phase !== 'idle') return;
      if (e.preventDefault) e.preventDefault();
      beginCharge();
      focusApp();
    }
    function mUp() {
      if (state !== 'run' || phase !== 'charge') return;
      releaseJump();
    }
    canvas.addEventListener('mousedown', mDown);
    window.addEventListener('mouseup', mUp);
    app.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code !== 'Space' && e.key !== ' ') return;
      // 焦点在按钮上时也不让空格触发按钮点击（统一用作蓄力）
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (state === 'pause') { togglePause(); return; }
      if (state === 'run') beginCharge();
    });
    app.addEventListener('keyup', function (e) {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (phase === 'charge') { e.preventDefault(); e.stopPropagation(); releaseJump(); }
    });
    window.addEventListener('blur', function () { if (phase === 'charge') { phase = 'idle'; power = 0; } });
    // 点窗口任意处把焦点收回，键盘继续可用
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) setTimeout(focusApp, 0);
    });

    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === diff) return;
          diff = d; save(); paintSeg();
          stopLoop(); state = 'ready'; reset(); draw();
          readyEl.hidden = false; overEl.hidden = true; winEl.hidden = true; lvupEl.hidden = true;
          pauseBtn.textContent = '暂停';
        });
      })(segEls[si]);
    }

    startBtn.addEventListener('click', start);
    againBtn.addEventListener('click', start);
    winAgainBtn.addEventListener('click', start);
    newBtn.addEventListener('click', function () {
      if (state === 'run' || state === 'pause') {
        if (score > best) { best = score; bestEl.textContent = best; }
        save(); stopLoop();
      }
      state = 'ready'; start();
    });
    endlessBtn.addEventListener('click', function () {
      if (state !== 'win') return;
      endless = true; winEl.hidden = true; lvupEl.hidden = true;
      dir = Math.random() < 0.5 ? 1 : -1;
      spawnNext();
      startPan();
      pauseBtn.textContent = '暂停';
      state = 'run'; last = 0; raf = requestAnimationFrame(loop);
      focusApp();
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'over' || state === 'win') { start(); return; }
      togglePause(); focusApp();
    });
    function onVis() {
      if (!el.isConnected) { document.removeEventListener('visibilitychange', onVis); return; }
      if (document.hidden && state === 'run') togglePause();
    }
    document.addEventListener('visibilitychange', onVis);

    reset(); fit(); draw();
    readyEl.hidden = false;
    setTimeout(focusApp, 60);

    // 仅自动化验收用（URL 带 ?tytest=1）：暴露状态与操控，正常访问不存在该钩子
    if (/[?&]tytest=1/.test(location.search)) {
      window.__tyTest = el.__tyTest = {
        info: function () {
          var bp = blocks[cur], tn = blocks[nxt];
          return { state: state, phase: phase, level: level, score: score, best: best, diff: diff, endless: endless,
                   combo: combo, jumpsInLv: jumpsInLv, maxLv: maxLv, cleared: cleared,
                   x: Math.round(px), y: Math.round(py), power: Math.round(power), dir: dir,
                   blocks: blocks.length, cur: cur, nxt: nxt,
                   curSx: Math.round(bp.wx + camX), curSy: Math.round(bp.wy + camY),
                   nxtSx: Math.round(tn.wx + camX), nxtSy: Math.round(tn.wy + camY),
                   nxtHw: Math.round(tn.hw), nxtDist: Math.round(tn.dist || 0),
                   W: Math.round(W), H: Math.round(H), S: Math.round(S * 1000) / 1000, camX: Math.round(camX), camY: Math.round(camY),
                   canvasW: Math.round(canvas.getBoundingClientRect().width), canvasH: Math.round(canvas.getBoundingClientRect().height),
                   winShown: !winEl.hidden, overShown: !overEl.hidden, lvupShown: !lvupEl.hidden, lvCur: lvCurEl.textContent, lvNeed: lvNeedEl.textContent,
                   fill: lvFillEl.style.width, overSub: overSub.textContent, winSub: winSub.textContent, lvupTxt: lvupTxt.textContent,
                   pq: Math.round(pq * 1000) / 1000, bz: Math.round((blocks[cur].z || 0) * 1000) / 1000, nz: Math.round((blocks[nxt].z || 0) * 1000) / 1000 };
        },
        aim: function () {
          var t = blocks[nxt];
          var want = t.dist - dir * ((px - blocks[cur].wx) / COS);
          return { dist: Math.round(t.dist), hw: Math.round(t.hw), dir: dir, idealPower: Math.round(want), nxtSx: Math.round(t.wx + camX), nxtSy: Math.round(t.wy + camY) };
        },
        recenter: function () { px = blocks[cur].wx; py = blocks[cur].wy; },
        setPower: function (v) { if (phase === 'idle' || phase === 'charge') power = v; },
        jump: function () { if (state === 'run' && (phase === 'idle' || phase === 'charge')) doJump(); },
        autoJump: function (delta) {
          if (state !== 'run' || (phase !== 'idle' && phase !== 'charge')) return false;
          var t = blocks[nxt];
          power = Math.max(1, t.dist - dir * ((px - blocks[cur].wx) / COS) + (delta || 0));
          doJump();
          return true;
        },
        crash: function () {
          if (state === 'run' && (phase === 'idle' || phase === 'charge')) { phase = 'fall'; fallT = 0; fallVy = 0; fallRot = 0; fallVx = 0; }
        }
      };
    }
  }

  function openTyt() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('tyt', '跳一跳', html(), { klass: 'app-tyt', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__tyWired) { el.__tyWired = true; wire(el); }
    return el;
  }

  window.XZGameTyt = { open: openTyt };
})();
