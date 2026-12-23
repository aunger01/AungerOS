// Aunger OS · 小游戏：驴子跳（电脑版）
// 改编自手机端 ios/apps.js initDonkey（原版 iweb/game-new/yx/lzt，Doodle Jump 式踩云爬升），纯 Canvas 绘制、零外部资源。
// 按住画布左/右半边或方向键 ←/→（A/D）控制小驴移动、踩云自动弹跳；普通/移动/易碎云 + 弹簧/火箭/气球道具；
// 三档难度 + 每爬 900 米过一关共 10 关 + 通关后继续无尽；窗口缩放等比跟随。
// 进度存 localStorage['xz.donkey.v1'] = {best, d, maxLv, cleared}（桌面命名空间，与手机 xz.donkey.ios.v1 隔离）。
(function () {
  if (window.XZGameDonkey) return;

  var KEY = 'xz.donkey.v1';
  var RISE_PER_LV = 900;   // 每爬 900 米（逻辑像素）过一关
  var GOAL_LV = 10;        // 通关目标关卡
  var V0 = 0.86;           // 起跳初速（逻辑 px/ms）
  var VXMAX = 0.36, VXACC = 0.0027, VXFRIC = 0.0032;
  var ASPECT = 1.5;        // 画布高宽比（与手机端一致）

  function html() {
    return '<div class="g-app dk-app" tabindex="-1">' +
      '<div class="g-head dk-head">' +
        '<div class="g-brand dk-brand">驴子跳</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">得分</span><b class="dk-score-val">0</b></div>' +
          '<div class="g-score"><span class="g-lab">最高</span><b class="dk-best-val">0</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="dk-bar">' +
        '<button type="button" class="g-btn dk-pause">暂停</button>' +
        '<button type="button" class="g-btn dk-new">重新开始</button>' +
        '<span class="dk-hint">按住左/右半边或 ←/→ 移动</span>' +
      '</div>' +
      '<div class="dk-top">' +
        '<div class="dk-seg" role="group" aria-label="难度">' +
          '<button type="button" class="dk-segb" data-d="1">简单</button>' +
          '<button type="button" class="dk-segb" data-d="2">普通</button>' +
          '<button type="button" class="dk-segb" data-d="3">困难</button>' +
        '</div>' +
        '<span class="dk-diffhint">难度越高，云越稀越难踩</span>' +
      '</div>' +
      '<div class="dk-level">' +
        '<span class="dk-level-t">第 <b class="dk-lv-cur">1</b> / <span class="dk-lv-total">10</span> 关</span>' +
        '<span class="dk-level-bar"><i class="dk-level-fill"></i></span>' +
        '<span class="dk-level-sub">还差 <b class="dk-lv-need">900</b> 米过关</span>' +
      '</div>' +
      '<div class="dk-wrap">' +
        '<div class="dk-stage">' +
          '<canvas class="dk-canvas"></canvas>' +
          '<div class="dk-lvup" hidden><span class="dk-lvup-txt">第 2 关</span></div>' +
          '<div class="g-over dk-over" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title">掉下去了</h3><p class="g-over-sub dk-over-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn dk-btn-p dk-again">再跳一次</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="g-over dk-win" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title dk-win-title">登顶啦！</h3><p class="g-over-sub dk-win-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn dk-btn-p dk-endless">继续往上</button>' +
              '<button type="button" class="g-btn dk-winagain">再跳一次</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="dk-ready" hidden><span class="dk-ready-t">按住画布左/右半边控制小驴</span>' +
            '<span class="dk-ready-s">小驴会自己踩云往上弹 · 别掉出屏幕底<br>也可用 ←/→ 或 A/D 键控制方向</span>' +
            '<span class="dk-ready-tags"><i class="dk-tag">弹簧大跳</i><i class="dk-tag">火箭升空</i><i class="dk-tag">气球飘升</i><i class="dk-tag mov">移动云</i><i class="dk-tag warn">易碎云</i></span>' +
            '<button type="button" class="g-btn dk-btn-p dk-start">开始跳跃</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.dk-app');
    var wrap = el.querySelector('.dk-wrap');
    var stage = el.querySelector('.dk-stage');
    var canvas = el.querySelector('.dk-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.dk-score-val');
    var bestEl = el.querySelector('.dk-best-val');
    var pauseBtn = el.querySelector('.dk-pause');
    var newBtn = el.querySelector('.dk-new');
    var overEl = el.querySelector('.dk-over');
    var overSub = el.querySelector('.dk-over-sub');
    var againBtn = el.querySelector('.dk-again');
    var readyEl = el.querySelector('.dk-ready');
    var startBtn = el.querySelector('.dk-start');
    var lvCurEl = el.querySelector('.dk-lv-cur');
    var lvTotalEl = el.querySelector('.dk-lv-total');
    var lvNeedEl = el.querySelector('.dk-lv-need');
    var lvFillEl = el.querySelector('.dk-level-fill');
    var lvupEl = el.querySelector('.dk-lvup');
    var lvupTxt = el.querySelector('.dk-lvup-txt');
    var winEl = el.querySelector('.dk-win');
    var winSub = el.querySelector('.dk-win-sub');
    var endlessBtn = el.querySelector('.dk-endless');
    var winAgainBtn = el.querySelector('.dk-winagain');
    var segEls = [].slice.call(el.querySelectorAll('.dk-segb'));

    // 三档难度：起步档（G/间距/云类型比例/移速/道具率）；默认简单
    var DIFFS = [
      { gMin: 60, gMax: 88,  G: 0.0024,  pMove: 0.06, pFrag: 0.04, mv: 0.05,  prop: 0.16, name: '简单' },
      { gMin: 66, gMax: 98,  G: 0.00255, pMove: 0.09, pFrag: 0.07, mv: 0.062, prop: 0.13, name: '普通' },
      { gMin: 70, gMax: 104, G: 0.0027,  pMove: 0.12, pFrag: 0.10, mv: 0.075, prop: 0.11, name: '困难' }
    ];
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
    var raf = 0, last = 0;
    var level = 1, score = 0, rise = 0, endless = false;
    var lastNeed = -1, lastScoreShown = -1;
    var camY = 0, baseFeet = 0, minFeet = 0;
    var dpx = 0, dpy = 0, dvx = 0, dvy = 0, dface = 1, dirNow = 0, danim = 0, landT = 0;
    var jet = 0, jetKind = '', jetVy = 0;      // 火箭/气球持续升空
    var touchL = false, touchR = false, keyL = false, keyR = false, mDown = false;
    var plats = [], parts = [], lastPlatY = 0;
    // 星空（高空淡入；固定种子避免每帧闪）
    var STARS = [];
    for (var si0 = 0; si0 < 34; si0++) {
      STARS.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 1.7, p: Math.random() * 6.28 });
    }

    function paintLevel() {
      var riseL = rise / S;
      lvCurEl.textContent = level;
      var inLv = Math.max(0, riseL - (level - 1) * RISE_PER_LV);
      var pct = Math.max(0, Math.min(1, inLv / RISE_PER_LV));
      lvFillEl.style.width = Math.round(pct * 1000) / 10 + '%';
      var need = Math.max(0, Math.ceil(RISE_PER_LV - inLv));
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

    // 难度档为基础 + 关卡阶梯加难（全部封顶，保证跳得上去）
    function lvParams() {
      var D = DIFFS[diff - 1], k = Math.max(0, level - 1);
      return {
        gMin: D.gMin + Math.min(10, k * 1.1),
        gMax: Math.min(122, D.gMax + Math.min(13, k * 1.4)),
        G: D.G,
        mv: D.mv * Math.min(1.45, 1 + k * 0.05),
        pMove: Math.min(0.26, D.pMove + Math.min(0.06, k * 0.008)),
        pFrag: Math.min(0.26, D.pFrag + Math.min(0.07, k * 0.009)),
        prop: Math.max(0.05, D.prop - Math.min(0.03, k * 0.004))
      };
    }
    function reset() {
      if (!W) return;
      level = 1; score = 0; rise = 0; endless = false; lastNeed = -1; lastScoreShown = -1;
      jet = 0; jetKind = ''; jetVy = 0; dvx = 0; dvy = 0; dface = 1; dirNow = 0; danim = 0; landT = 0;
      touchL = false; touchR = false; keyL = false; keyR = false;
      camY = 0; baseFeet = H * 0.74; minFeet = baseFeet; dpx = W / 2; dpy = baseFeet;
      plats = []; parts = [];
      plats.push({ x: W / 2 - 58 * S, y: baseFeet, w: 116 * S, type: 'normal', tone: 0, prop: null, broken: false, dropV: 0, alpha: 1, dir: 1, spd: 0 });
      lastPlatY = baseFeet;
      while (lastPlatY > camY - 130 * S) genNext();
      scoreEl.textContent = '0'; paintLevel();
    }
    function genNext() {
      var P = lvParams();
      var gap = P.gMin + Math.random() * (P.gMax - P.gMin);
      var y = lastPlatY - gap * S;
      var n = plats.length;
      var type = 'normal';
      if (n >= 4) {
        var r = Math.random();
        if (r < P.pMove) type = 'move'; else if (r < P.pMove + P.pFrag) type = 'frag';
      }
      var w = type === 'frag' ? 60 * S : 64 * S;
      var x = 6 * S + Math.random() * Math.max(1, W - 12 * S - w);
      var p = { x: x, y: y, w: w, type: type, tone: Math.floor(Math.random() * 3), prop: null, broken: false, dropV: 0, alpha: 1,
                dir: Math.random() < 0.5 ? -1 : 1, spd: type === 'move' ? P.mv * S : 0 };
      if (n >= 4 && type !== 'frag' && Math.random() < P.prop) {
        var pr = Math.random();
        p.prop = { kind: pr < 0.5 ? 'spring' : (pr < 0.8 ? 'rocket' : 'balloon'), used: false, t: 0 };
      }
      plats.push(p); lastPlatY = y;
    }
    function start() {
      if (state === 'run') return;
      reset(); state = 'run'; dvy = -V0 * S;
      readyEl.hidden = true; overEl.hidden = true; winEl.hidden = true; lvupEl.hidden = true;
      pauseBtn.textContent = '暂停';
      stopLoop(); last = 0; raf = requestAnimationFrame(loop);
      focusApp();
    }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function togglePause() {
      if (state === 'run') {
        state = 'pause'; stopLoop(); pauseBtn.textContent = '继续';
        touchL = false; touchR = false; keyL = false; keyR = false; mDown = false;
      } else if (state === 'pause') {
        state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop);
        focusApp();
      }
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); touchL = false; touchR = false; keyL = false; keyR = false; saveBest();
      var lvTxt = endless ? '无尽第 ' + level + ' 关' : '第 ' + level + ' 关';
      overSub.textContent = lvTxt + ' · 得分 ' + score + ' · 最高 ' + best;
      overEl.classList.remove('in'); void overEl.offsetWidth; overEl.classList.add('in');
      overEl.hidden = false;
    }
    var lvupTimer = 0;
    function levelUpFlash(n) {
      lvupTxt.textContent = '第 ' + n + ' 关';
      lvupEl.classList.remove('in'); void lvupEl.offsetWidth; lvupEl.classList.add('in');
      lvupEl.hidden = false;
      clearTimeout(lvupTimer);
      lvupTimer = setTimeout(function () { lvupEl.hidden = true; }, 1000);
    }
    function win() {
      if (state !== 'run') return;
      state = 'win'; stopLoop(); touchL = false; touchR = false; keyL = false; keyR = false;
      cleared = true; saveBest();
      winSub.textContent = '恭喜爬完全部 ' + GOAL_LV + ' 关 · 得分 ' + score + ' · 最高 ' + best;
      winEl.classList.remove('in'); void winEl.offsetWidth; winEl.classList.add('in');
      winEl.hidden = false;
    }
    function updateProg() {
      var riseL = rise / S;
      score = Math.floor(riseL);
      if (score !== lastScoreShown) { lastScoreShown = score; scoreEl.textContent = score; }
      var newLv = 1 + Math.floor(riseL / RISE_PER_LV);
      if (newLv > level) {
        if (endless) {
          level = newLv; if (level > maxLv) { maxLv = level; save(); }
          paintLevel(); levelUpFlash(level);
        } else if (riseL >= RISE_PER_LV * GOAL_LV) {
          level = GOAL_LV; if (level > maxLv) { maxLv = level; save(); }
          paintLevel(); win(); return;
        } else {
          level = Math.min(GOAL_LV, newLv);
          if (level > maxLv) { maxLv = level; save(); }
          paintLevel(); levelUpFlash(level);
        }
      }
      paintLevel();
    }
    // 粒子：踩云烟尘 / 碎云碎片
    function puff(x, y, frag) {
      var i, n = frag ? 7 : 5;
      for (i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, sp = (0.02 + Math.random() * 0.05) * S;
        parts.push({ x: x + (Math.random() - 0.5) * 16 * S, y: y, vx: Math.cos(a) * sp * 1.6, vy: frag ? -Math.abs(Math.sin(a)) * sp : -Math.abs(Math.sin(a)) * sp * 0.7,
                     life: frag ? 480 : 320, max: frag ? 480 : 320, size: (frag ? 3.2 : 2.6) * (0.7 + Math.random() * 0.7) * S, frag: !!frag });
      }
    }
    function step(dt) {
      var P = lvParams();
      var G = P.G * S;
      var i, p;
      // 1) 水平控制（按住左/右半边或方向键，带惯性；左右穿屏）
      var dir = (touchL || keyL ? -1 : 0) + (touchR || keyR ? 1 : 0);
      dirNow = dir;
      if (dir !== 0) {
        dvx += dir * VXACC * S * dt;
        if (dvx > VXMAX * S) dvx = VXMAX * S;
        if (dvx < -VXMAX * S) dvx = -VXMAX * S;
        dface = dir > 0 ? 1 : -1;
      } else {
        var f = VXFRIC * S * dt;
        if (dvx > 0) dvx = Math.max(0, dvx - f); else if (dvx < 0) dvx = Math.min(0, dvx + f);
      }
      dpx += dvx * dt;
      if (dpx < -16 * S) dpx = W + 16 * S; else if (dpx > W + 16 * S) dpx = -16 * S;
      // 2) 平台移动 / 易碎云下坠淡出
      for (i = 0; i < plats.length; i++) {
        p = plats[i];
        if (p.type === 'move' && !p.broken) {
          p.x += p.dir * p.spd * dt;
          if (p.x < 4 * S) { p.x = 4 * S; p.dir = 1; }
          else if (p.x + p.w > W - 4 * S) { p.x = W - 4 * S - p.w; p.dir = -1; }
        }
        if (p.broken) {
          p.dropV += G * 0.7 * dt;
          p.y += p.dropV * dt;
          p.alpha = Math.max(0, p.alpha - dt / 420);
        }
      }
      // 3) 垂直运动：火箭/气球持续升空；普通时受重力
      if (jet > 0) {
        jet -= dt; dvy = jetVy;
        if (jet <= 0) { jet = 0; jetKind = ''; dvy = -0.25 * S; }
      } else {
        dvy += G * dt;
      }
      var prevFeet = dpy;
      dpy += dvy * dt;
      // 4) 踩云判定（只在下落时、脚底跨过云顶面）
      if (jet <= 0 && dvy > 0) {
        for (i = 0; i < plats.length; i++) {
          p = plats[i];
          if (p.broken) continue;
          if (prevFeet <= p.y + 0.01 && dpy >= p.y && dpx + 14 * S > p.x && dpx - 14 * S < p.x + p.w) {
            dpy = p.y;
            var boosted = false;
            if (p.prop && !p.prop.used && Math.abs(dpx - (p.x + p.w / 2)) <= 22 * S) {
              p.prop.used = true;
              if (p.prop.kind === 'spring') {
                boosted = true;
              } else {
                jetKind = p.prop.kind;
                jet = jetKind === 'rocket' ? 1000 : 1300;
                jetVy = (jetKind === 'rocket' ? -0.95 : -0.6) * S;
                dvy = jetVy;
              }
            }
            if (p.type === 'frag') {
              p.broken = true; p.dropV = 0.05 * S; p.alpha = 1;
              puff(dpx, p.y, true);
            } else {
              puff(dpx, p.y, false);
            }
            if (jet <= 0) dvy = boosted ? -1.62 * S : -V0 * S;
            landT = 90;
            break;
          }
        }
      }
      // 5) 落地压扁回弹 & 粒子推进
      if (landT > 0) landT = Math.max(0, landT - dt);
      danim += dt;
      for (i = parts.length - 1; i >= 0; i--) {
        var q = parts[i];
        q.life -= dt;
        if (q.life <= 0) { parts.splice(i, 1); continue; }
        q.x += q.vx * dt; q.y += q.vy * dt;
        q.vy += 0.0006 * S * dt;
      }
      // 6) 相机只升不降（小驴脚底到屏幕 40% 高度时相机上移）+ 最高高度统计
      if (dpy < camY + H * 0.40) camY = dpy - H * 0.40;
      if (dpy < minFeet) minFeet = dpy;
      rise = Math.max(0, baseFeet - minFeet);
      // 7) 回收掉出屏底/碎完的云，并向上补生成
      for (i = plats.length - 1; i >= 0; i--) {
        p = plats[i];
        if (p.y - camY > H + 80 * S || (p.broken && p.alpha <= 0)) plats.splice(i, 1);
      }
      while (lastPlatY > camY - 140 * S) genNext();
      // 8) 得分 / 关卡（到达第 10 关目标高度 → 通关）
      updateProg();
      if (state !== 'run') return;
      // 9) 死亡：掉出屏幕底
      if (dpy - camY > H + 10 * S) { gameOver(); return; }
    }
    function loop(ts) {
      if (state !== 'run' || !el.isConnected) { stopLoop(); return; }
      if (!last) last = ts;
      var dt = Math.min(40, ts - last); last = ts;
      step(dt);
      if (state !== 'run') { draw(); return; }
      draw();
      raf = requestAnimationFrame(loop);
    }

    // ---------- 绘制 ----------
    function mixHex(a, b, t) {
      var ar = parseInt(a.substr(1, 2), 16), ag = parseInt(a.substr(3, 2), 16), ab = parseInt(a.substr(5, 2), 16);
      var br = parseInt(b.substr(1, 2), 16), bg = parseInt(b.substr(3, 2), 16), bb = parseInt(b.substr(5, 2), 16);
      return 'rgb(' + Math.round(ar + (br - ar) * t) + ',' + Math.round(ag + (bg - ag) * t) + ',' + Math.round(ab + (bb - ab) * t) + ')';
    }
    function roundRect(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r); c.closePath();
    }
    function drawHills(baseY, color, amp, freq, ph) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (var x = 0; x <= W + 10; x += 10) {
        ctx.lineTo(x, baseY - Math.abs(Math.sin(x * freq + ph)) * amp);
      }
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    }
    function bgCloud(x, y, s, a) {
      ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
      ctx.beginPath();
      ctx.arc(x, y, s * 0.5, 0, Math.PI * 2);
      ctx.arc(x + s * 0.62, y - s * 0.16, s * 0.42, 0, Math.PI * 2);
      ctx.arc(x + s * 1.2, y, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    function draw() {
      if (!W || !H) return;
      var i;
      // 天色随攀升高度渐变：晨蓝 → 高空深蓝 → 星夜
      var t = Math.max(0, Math.min(1, (rise / S) / (RISE_PER_LV * GOAL_LV)));
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, mixHex('#6fb8ee', '#12274f', t));
      sky.addColorStop(0.55, mixHex('#a9d8f7', '#2a4a80', t));
      sky.addColorStop(1, mixHex('#e9f6ff', '#6689bd', t));
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // 星星（高空淡入）
      if (t > 0.25) {
        var sa = Math.min(1, (t - 0.25) / 0.35);
        ctx.fillStyle = '#ffffff';
        for (i = 0; i < STARS.length; i++) {
          var st = STARS[i];
          var sy = ((st.y * H - camY * 0.12) % H + H) % H;
          ctx.globalAlpha = sa * (0.3 + 0.7 * Math.abs(Math.sin(danim * 0.001 + st.p)));
          ctx.fillRect(st.x * W, sy, st.r * S, st.r * S);
        }
        ctx.globalAlpha = 1;
      }
      // 太阳（低处右上角，越高越淡）
      if (t < 0.6) {
        var sunA = 1 - t / 0.6;
        var sx = W - 54 * S, sy2 = H * 0.15 - camY * 0.05;
        var sg = ctx.createRadialGradient(sx, sy2, 4 * S, sx, sy2, 46 * S);
        sg.addColorStop(0, 'rgba(255,244,200,' + (0.95 * sunA) + ')');
        sg.addColorStop(0.35, 'rgba(255,232,160,' + (0.5 * sunA) + ')');
        sg.addColorStop(1, 'rgba(255,232,160,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy2, 46 * S, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,246,214,' + (0.95 * sunA) + ')';
        ctx.beginPath(); ctx.arc(sx, sy2, 15 * S, 0, Math.PI * 2); ctx.fill();
      }
      // 远山（低处可见，随相机缓慢下沉）
      var hillBase = H * 0.9 + (-camY) * 0.28;
      if (hillBase < H + 70 * S) {
        drawHills(hillBase - 22 * S, '#bfe6cd', 46 * S, 0.011, 1.2);
        drawHills(hillBase + 8 * S, '#9ad6ae', 38 * S, 0.017, 3.4);
      }
      // 背景装饰云（慢速视差，越高越少）
      if (t < 0.55) {
        var ca = 1 - t / 0.55;
        var spanY = H + 160 * S;
        for (i = 0; i < 5; i++) {
          var cx = (((i * 97 + 30) * S - camY * 0.05) % (W + 120 * S) + (W + 120 * S)) % (W + 120 * S) - 60 * S;
          var cy = (((i * 173) * S - camY * 0.22) % spanY + spanY) % spanY - 80 * S;
          bgCloud(cx, cy, (16 + (i % 3) * 5) * S, 0.42 * ca);
        }
      }
      // 云朵平台 + 道具
      for (i = 0; i < plats.length; i++) { drawPlat(plats[i]); drawProp(plats[i]); }
      // 粒子
      for (i = 0; i < parts.length; i++) {
        var q = parts[i];
        var a = Math.max(0, q.life / q.max);
        ctx.globalAlpha = a;
        ctx.fillStyle = q.frag ? '#ffd9a2' : 'rgba(255,255,255,0.95)';
        if (q.frag) ctx.fillRect(q.x - q.size / 2, q.y - camY - q.size / 2, q.size, q.size);
        else { ctx.beginPath(); ctx.arc(q.x, q.y - camY, q.size * (1.6 - a * 0.6), 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      // 小驴
      drawDonkey();
    }
    function drawPlat(p) {
      var sx = p.x, sy = p.y - camY;
      if (sy < -40 * S || sy > H + 50 * S) return;
      var w = p.w, h = 15 * S, r = h * 0.5;
      var top, mid, low, edge;
      if (p.type === 'move') { top = '#e3e2ff'; mid = '#bcbaf6'; low = '#908ee2'; edge = 'rgba(84,82,176,0.4)'; }
      else if (p.type === 'frag') { top = '#fff3da'; mid = '#ffe0ac'; low = '#f4c07c'; edge = 'rgba(176,112,40,0.42)'; }
      else {
        top = ['#ffffff', '#fffbee', '#f2fbff'][p.tone];
        mid = ['#eef5fd', '#fbf1d9', '#e2f5fb'][p.tone];
        low = ['#cfe0f2', '#ecd9ad', '#bfe3ef'][p.tone];
        edge = 'rgba(90,120,150,0.3)';
      }
      ctx.save();
      ctx.globalAlpha = p.broken ? p.alpha : 1;
      var g = ctx.createLinearGradient(0, sy - 10 * S, 0, sy + h);
      g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low);
      ctx.fillStyle = g;
      // 云身：圆角胶囊 + 顶部三个蓬松凸起
      roundRect(ctx, sx, sy, w, h, r); ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx + w * 0.27, sy + 1 * S, w * 0.2, 7.5 * S, 0, 0, Math.PI * 2);
      ctx.ellipse(sx + w * 0.5, sy - 1.5 * S, w * 0.22, 8.4 * S, 0, 0, Math.PI * 2);
      ctx.ellipse(sx + w * 0.73, sy + 1 * S, w * 0.19, 7 * S, 0, 0, Math.PI * 2);
      ctx.fill();
      // 底部阴影
      ctx.strokeStyle = edge; ctx.lineWidth = 1.2 * S;
      ctx.beginPath(); ctx.moveTo(sx + r, sy + h - 1.2 * S); ctx.lineTo(sx + w - r, sy + h - 1.2 * S); ctx.stroke();
      // 类型标记
      if (p.type === 'frag' && !p.broken) {
        ctx.strokeStyle = 'rgba(170,105,30,0.58)'; ctx.lineWidth = 1.1 * S; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sx + w * 0.35, sy + 2.5 * S); ctx.lineTo(sx + w * 0.41, sy + h * 0.55); ctx.lineTo(sx + w * 0.34, sy + h - 3 * S);
        ctx.moveTo(sx + w * 0.65, sy + 2.5 * S); ctx.lineTo(sx + w * 0.6, sy + h * 0.5); ctx.lineTo(sx + w * 0.68, sy + h - 3 * S);
        ctx.stroke();
      } else if (p.type === 'move' && !p.broken) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        var ax1 = sx + w * 0.17, ax2 = sx + w * 0.83, ay = sy + h * 0.52;
        ctx.beginPath(); ctx.moveTo(ax1 - 4 * S, ay); ctx.lineTo(ax1 + 1 * S, ay - 3.4 * S); ctx.lineTo(ax1 + 1 * S, ay + 3.4 * S); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(ax2 + 4 * S, ay); ctx.lineTo(ax2 - 1 * S, ay - 3.4 * S); ctx.lineTo(ax2 - 1 * S, ay + 3.4 * S); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    function drawProp(p) {
      if (!p.prop) return;
      var pr = p.prop, cx = p.x + p.w / 2, cy = p.y - camY;
      if (cy < -50 * S || cy > H + 50 * S) return;
      var u = S, k, yy;
      if (pr.kind === 'spring') {
        var up = pr.used ? 4.5 * u : 13 * u;
        ctx.strokeStyle = '#e8862e'; ctx.lineWidth = 2.2 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 6 * u, cy);
        for (k = 1; k <= 6; k++) { yy = cy - up * k / 6; ctx.lineTo(cx + (k % 2 ? 6 * u : -6 * u), yy); }
        ctx.stroke();
        ctx.fillStyle = '#f2994a'; roundRect(ctx, cx - 10 * u, cy - up - 4 * u, 20 * u, 5 * u, 2.5 * u); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1 * u;
        ctx.beginPath(); ctx.moveTo(cx - 7 * u, cy - up - 1.5 * u); ctx.lineTo(cx + 5 * u, cy - up - 1.5 * u); ctx.stroke();
      } else if (pr.kind === 'rocket') {
        // 尾翼
        ctx.fillStyle = '#d9433a';
        ctx.beginPath(); ctx.moveTo(cx - 4 * u, cy - 8 * u); ctx.lineTo(cx - 9.5 * u, cy); ctx.lineTo(cx - 4 * u, cy - 2.5 * u); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx + 4 * u, cy - 8 * u); ctx.lineTo(cx + 9.5 * u, cy); ctx.lineTo(cx + 4 * u, cy - 2.5 * u); ctx.closePath(); ctx.fill();
        // 机身
        var rg = ctx.createLinearGradient(cx - 5 * u, 0, cx + 5 * u, 0);
        rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.5, '#e9eef5'); rg.addColorStop(1, '#b8c4d6');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.moveTo(cx, cy - 27 * u);
        ctx.quadraticCurveTo(cx + 6 * u, cy - 17 * u, cx + 5 * u, cy - 4.5 * u);
        ctx.lineTo(cx - 5 * u, cy - 4.5 * u);
        ctx.quadraticCurveTo(cx - 6 * u, cy - 17 * u, cx, cy - 27 * u);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(90,110,140,0.5)'; ctx.lineWidth = 0.8 * u; ctx.stroke();
        // 红头
        ctx.fillStyle = '#e0503f';
        ctx.beginPath(); ctx.moveTo(cx, cy - 27 * u);
        ctx.quadraticCurveTo(cx + 5 * u, cy - 20 * u, cx + 4.2 * u, cy - 15.5 * u);
        ctx.lineTo(cx - 4.2 * u, cy - 15.5 * u);
        ctx.quadraticCurveTo(cx - 5 * u, cy - 20 * u, cx, cy - 27 * u);
        ctx.closePath(); ctx.fill();
        // 舷窗
        ctx.fillStyle = '#8fd3ff'; ctx.beginPath(); ctx.arc(cx, cy - 12.5 * u, 2.7 * u, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.8 * u; ctx.stroke();
      } else {
        // 气球
        var bob = Math.sin((pr.t + danim) * 0.004) * 1.5 * u;
        ctx.strokeStyle = 'rgba(120,100,110,0.7)'; ctx.lineWidth = 1 * u;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 3 * u, cy - 5 * u + bob * 0.3, cx, cy - 9 * u + bob); ctx.stroke();
        var bgr = ctx.createRadialGradient(cx - 2 * u, cy - 19 * u + bob, 1 * u, cx, cy - 16 * u + bob, 8 * u);
        bgr.addColorStop(0, '#ff9a9a'); bgr.addColorStop(0.6, '#ea4f52'); bgr.addColorStop(1, '#c83a44');
        ctx.fillStyle = bgr; ctx.beginPath(); ctx.ellipse(cx, cy - 16 * u + bob, 6.6 * u, 8 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(cx - 2.2 * u, cy - 19 * u + bob, 1.5 * u, 2.4 * u, -0.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    function drawDonkey() {
      if (!W) return;
      var u = S;
      var x = dpx, y = dpy - camY;
      var sq = landT > 0 ? landT / 90 : 0;
      var v = dvy / S;      // 逻辑速度：负=上升
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.1, 1.1);
      if (dface < 0) ctx.scale(-1, 1);
      ctx.scale(1 + 0.14 * sq, 1 - 0.16 * sq);
      // 尾巴（在身后）
      var tw = Math.sin(danim * 0.008) * 3 * u;
      ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 2.2 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-13 * u, -18 * u); ctx.quadraticCurveTo(-21 * u, -20 * u, -20 * u + tw, -29 * u); ctx.stroke();
      ctx.fillStyle = '#3b2a22'; ctx.beginPath(); ctx.ellipse(-20 * u + tw, -31 * u, 3 * u, 4 * u, 0.3, 0, Math.PI * 2); ctx.fill();
      // 腿（两条短腿 + 黑蹄）
      ctx.fillStyle = '#a8784e';
      roundRect(ctx, -9.5 * u, -12 * u, 7 * u, 12 * u, 3 * u); ctx.fill();
      roundRect(ctx, 2.5 * u, -12 * u, 7 * u, 12 * u, 3 * u); ctx.fill();
      ctx.fillStyle = '#3a2a22';
      roundRect(ctx, -10.5 * u, -4.5 * u, 9 * u, 4.5 * u, 2 * u); ctx.fill();
      roundRect(ctx, 1.5 * u, -4.5 * u, 9 * u, 4.5 * u, 2 * u); ctx.fill();
      // 手臂（跳跃时上扬）
      var armLift = (v < -0.1 ? -3.4 : v > 0.2 ? 1.2 : 0) * u + Math.sin(danim * 0.006) * 1.2 * u;
      ctx.fillStyle = '#a8784e';
      ctx.beginPath(); ctx.ellipse(-15.5 * u, -24 * u + armLift, 4.2 * u, 6 * u, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(15.5 * u, -24 * u + armLift, 4.2 * u, 6 * u, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2a22';
      ctx.beginPath(); ctx.arc(-17.4 * u, -21 * u + armLift, 2.4 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(17.4 * u, -21 * u + armLift, 2.4 * u, 0, Math.PI * 2); ctx.fill();
      // 身体（圆胖，棕色渐变）+ 奶白肚皮
      var bgr = ctx.createRadialGradient(-4 * u, -27 * u, 2 * u, 0, -21 * u, 20 * u);
      bgr.addColorStop(0, '#d2a878'); bgr.addColorStop(0.7, '#b58454'); bgr.addColorStop(1, '#94683e');
      ctx.fillStyle = bgr;
      ctx.beginPath(); ctx.ellipse(0, -21 * u, 15 * u, 14 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7e8cf';
      ctx.beginPath(); ctx.ellipse(0, -18 * u, 9.5 * u, 9 * u, 0, 0, Math.PI * 2); ctx.fill();
      // 耳朵（长耳竖起，跳跃/下落时略向后飘）
      var earSw = Math.max(-0.42, Math.min(0.42, v * 0.5));
      ctx.save(); ctx.translate(-6.5 * u, -46 * u); ctx.rotate(-0.16 + earSw);
      ctx.fillStyle = '#b58454'; ctx.beginPath(); ctx.ellipse(0, -9 * u, 4.2 * u, 11 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0b2bd'; ctx.beginPath(); ctx.ellipse(0, -8.5 * u, 2.2 * u, 7.5 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(6.5 * u, -46 * u); ctx.rotate(0.16 - earSw);
      ctx.fillStyle = '#b58454'; ctx.beginPath(); ctx.ellipse(0, -9 * u, 4.2 * u, 11 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0b2bd'; ctx.beginPath(); ctx.ellipse(0, -8.5 * u, 2.2 * u, 7.5 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // 头
      var hgr = ctx.createRadialGradient(-3 * u, -43 * u, 1 * u, 0, -39 * u, 16 * u);
      hgr.addColorStop(0, '#d6ad7d'); hgr.addColorStop(0.75, '#b58454'); hgr.addColorStop(1, '#996d42');
      ctx.fillStyle = hgr;
      ctx.beginPath(); ctx.ellipse(0, -39 * u, 12.5 * u, 11.5 * u, 0, 0, Math.PI * 2); ctx.fill();
      // 红色鬃毛（头顶三撮）
      ctx.fillStyle = '#d94a3c';
      ctx.beginPath(); ctx.ellipse(0, -51 * u, 3.2 * u, 6.2 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-4 * u, -50 * u, 2.6 * u, 5 * u, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4 * u, -50 * u, 2.6 * u, 5 * u, 0.35, 0, Math.PI * 2); ctx.fill();
      // 口鼻（奶白大嘴）
      ctx.fillStyle = '#f9eddb';
      ctx.beginPath(); ctx.ellipse(0, -33.5 * u, 10.5 * u, 8 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,86,54,0.35)'; ctx.lineWidth = 0.8 * u; ctx.stroke();
      // 鼻孔
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath(); ctx.ellipse(-3.4 * u, -36.6 * u, 1.5 * u, 1.9 * u, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(3.4 * u, -36.6 * u, 1.5 * u, 1.9 * u, -0.2, 0, Math.PI * 2); ctx.fill();
      // 咧嘴大笑 + 上排白牙
      var mouth = v > 0.3 ? 0.5 : 1;   // 下落时嘴收一点
      ctx.fillStyle = '#6a3d2e';
      ctx.beginPath(); ctx.moveTo(-7.4 * u, -33.2 * u);
      ctx.quadraticCurveTo(0, -24.6 * u - (1 - mouth) * 2 * u, 7.4 * u, -33.2 * u);
      ctx.quadraticCurveTo(0, -30.6 * u, -7.4 * u, -33.2 * u); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (var ti = 0; ti < 4; ti++) {
        var tx = -5.2 * u + ti * 2.9 * u;
        roundRect(ctx, tx - 1.15 * u, -33 * u + Math.abs(ti - 1.5) * 0.75 * u, 2.3 * u, 2.7 * u, 0.9 * u); ctx.fill();
      }
      // 眼睛（瞳孔看向移动方向）
      var gz = dirNow !== 0 ? 0.8 * u : 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(-4.8 * u, -42.5 * u, 3.4 * u, 4.2 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4.8 * u, -42.5 * u, 3.4 * u, 4.2 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2e2118';
      ctx.beginPath(); ctx.arc(-4.8 * u + gz, -42.3 * u, 2.2 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.8 * u + gz, -42.3 * u, 2.2 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-4.8 * u + gz - 0.7 * u, -43.2 * u, 0.8 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.8 * u + gz - 0.7 * u, -43.2 * u, 0.8 * u, 0, Math.PI * 2); ctx.fill();
      // 火箭：脚底双喷焰
      if (jet > 0 && jetKind === 'rocket') {
        var fl = Math.random() * 6 * u;
        ctx.fillStyle = '#ff8a2a';
        ctx.beginPath(); ctx.moveTo(-9.5 * u, 0); ctx.lineTo(-6.5 * u, 17 * u + fl); ctx.lineTo(-3.5 * u, 0); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(3.5 * u, 0); ctx.lineTo(6.5 * u, 17 * u + fl); ctx.lineTo(9.5 * u, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd85a';
        ctx.beginPath(); ctx.moveTo(-7.4 * u, 0); ctx.lineTo(-6.5 * u, 9.5 * u + fl * 0.6); ctx.lineTo(-5.6 * u, 0); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(5.6 * u, 0); ctx.lineTo(6.5 * u, 9.5 * u + fl * 0.6); ctx.lineTo(7.4 * u, 0); ctx.closePath(); ctx.fill();
      }
      // 气球：头顶右侧系着红气球
      if (jet > 0 && jetKind === 'balloon') {
        var bx = 16 * u, by = -64 * u + Math.sin(danim * 0.006) * 1.5 * u;
        ctx.strokeStyle = 'rgba(110,90,100,0.7)'; ctx.lineWidth = u;
        ctx.beginPath(); ctx.moveTo(7 * u, -30 * u); ctx.quadraticCurveTo(15 * u, -42 * u, bx, by + 8 * u); ctx.stroke();
        var bg2 = ctx.createRadialGradient(bx - 2 * u, by - 3 * u, u, bx, by, 9 * u);
        bg2.addColorStop(0, '#ff9a9a'); bg2.addColorStop(0.6, '#ea4f52'); bg2.addColorStop(1, '#c83a44');
        ctx.fillStyle = bg2; ctx.beginPath(); ctx.ellipse(bx, by, 7.5 * u, 9 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(bx - 2.4 * u, by - 3.4 * u, 1.7 * u, 2.7 * u, -0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // ---------- 桌面输入：鼠标按住左/右半边（滑到另一半换向）+ 方向键 ←/→/A/D ----------
    function mouseDir(e) {
      var r = canvas.getBoundingClientRect();
      return (e.clientX - r.left) < r.width / 2 ? -1 : 1;
    }
    function setTouch(e) {
      var d = mouseDir(e); touchL = d < 0; touchR = d > 0;
    }
    canvas.addEventListener('mousedown', function (e) {
      focusApp();
      if (state === 'pause') { togglePause(); return; }
      if (state !== 'run') return;
      mDown = true; setTouch(e);
    });
    window.addEventListener('mousemove', function (e) { if (mDown && state === 'run') setTouch(e); });
    window.addEventListener('mouseup', function () { mDown = false; touchL = false; touchR = false; });
    function onKey(e, down) {
      if (!el.isConnected) return;
      var k = e.key || e.code;
      var left = (k === 'ArrowLeft' || k === 'a' || k === 'A' || e.code === 'ArrowLeft' || e.code === 'KeyA');
      var right = (k === 'ArrowRight' || k === 'd' || k === 'D' || e.code === 'ArrowRight' || e.code === 'KeyD');
      if (left || right) {
        e.preventDefault();
        if (left) keyL = down; else keyR = down;
        if (down) focusApp();
      }
    }
    document.addEventListener('keydown', function (e) { onKey(e, true); });
    document.addEventListener('keyup', function (e) { onKey(e, false); });

    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === diff) return;
          diff = d; save(); paintSeg();
          stopLoop(); state = 'ready'; reset(); draw();
          readyEl.hidden = false; overEl.hidden = true; winEl.hidden = true; lvupEl.hidden = true;
          pauseBtn.textContent = '暂停';
          focusApp();
        });
      })(segEls[si]);
    }

    startBtn.addEventListener('click', start);
    againBtn.addEventListener('click', start);
    winAgainBtn.addEventListener('click', start);
    newBtn.addEventListener('click', function () { if (state === 'run' || state === 'pause') stopLoop(); state = 'ready'; start(); });
    endlessBtn.addEventListener('click', function () {
      if (state !== 'win') return;
      endless = true; winEl.hidden = true; lvupEl.hidden = true;
      pauseBtn.textContent = '暂停';
      state = 'run'; last = 0; raf = requestAnimationFrame(loop);
      focusApp();
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'over' || state === 'win') { start(); return; }
      togglePause();
    });
    function onVis() {
      if (!el.isConnected) { document.removeEventListener('visibilitychange', onVis); return; }
      if (document.hidden && state === 'run') togglePause();
    }
    document.addEventListener('visibilitychange', onVis);

    reset(); fit(); draw();
    readyEl.hidden = false;
    setTimeout(focusApp, 60);

    // 仅自动化验收用（URL 带 ?dktest=1）：暴露状态与位置操控，正常访问不存在该钩子
    if (/[?&]dktest=1/.test(location.search)) {
      window.__dkTest = el.__dkTest = {
        info: function () {
          return { state: state, level: level, score: score, rise: Math.round(rise / S), maxLv: maxLv, cleared: cleared, best: best, diff: diff,
                   endless: endless, jet: Math.round(jet), jetKind: jetKind, x: Math.round(dpx), y: Math.round(dpy), camY: Math.round(camY),
                   vy: Math.round(dvy * 1000) / 1000, vx: Math.round(dvx * 1000) / 1000, face: dface, dir: dirNow, W: Math.round(W), H: Math.round(H), S: Math.round(S * 1000) / 1000,
                   plats: plats.length, parts: parts.length,
                   canvasW: Math.round(canvas.getBoundingClientRect().width), canvasH: Math.round(canvas.getBoundingClientRect().height),
                   winShown: !winEl.hidden, lvupShown: !lvupEl.hidden, overShown: !overEl.hidden, lvCur: lvCurEl.textContent, lvNeed: lvNeedEl.textContent,
                   fill: lvFillEl.style.width, winSub: winSub.textContent, lvupTxt: lvupTxt.textContent, overSub: overSub.textContent,
                   pauseTxt: pauseBtn.textContent, readyShown: !readyEl.hidden };
        },
        setRise: function (px) { rise = px * S * 1.00001; minFeet = baseFeet - rise; updateProg(); draw(); },
        restart: function () { stopLoop(); state = 'ready'; start(); },
        place: function (sx, sy) { dpx = sx; dpy = camY + sy; dvx = 0; dvy = 0; },
        input: function (d) { touchL = d < 0; touchR = d > 0; },
        addProp: function (kind) {
          for (var i = plats.length - 1; i >= 0; i--) {
            var p = plats[i];
            if (!p.broken && p.type !== 'frag') {
              p.prop = { kind: kind || 'spring', used: false, t: 0 };
              return { x: p.x + p.w / 2, y: p.y - camY, w: p.w };
            }
          }
          return null;
        },
        addPlat: function (type, sx, sy, propKind) {
          var gx = Math.max(4 * S, Math.min(W - 4 * S - 64 * S, sx));
          var p = { x: gx, y: camY + sy, w: 64 * S, type: type || 'normal', tone: 0, prop: propKind ? { kind: propKind, used: false, t: 0 } : null, broken: false, dropV: 0, alpha: 1, dir: 1, spd: 0.05 * S };
          plats.push(p);
          return { x: gx + p.w / 2, y: sy, w: p.w };
        },
        clearPlats: function () { plats = []; parts = []; },
        listPlats: function () {
          var a = [];
          for (var i = 0; i < plats.length; i++) {
            var p = plats[i];
            a.push({ x: Math.round(p.x), y: Math.round(p.y - camY), w: Math.round(p.w), type: p.type, broken: !!p.broken,
                     prop: p.prop ? p.prop.kind : null, used: !!(p.prop && p.prop.used), spd: Math.round(p.spd), dir: p.dir });
          }
          return a;
        },
        crash: function () { if (state === 'run') dpy = camY + H + 20 * S; }
      };
    }
  }

  function openDonkey() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('donkey', '驴子跳', html(), { klass: 'app-donkey', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__dkWired) { el.__dkWired = true; wire(el); }
    return el;
  }

  window.XZGameDonkey = { open: openDonkey };
})();
