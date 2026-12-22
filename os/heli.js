// Aunger OS · 小游戏：直升飞机（电脑版）
// 改编自手机端 ios/apps.js initHeli（原版 iweb/game-new/yx/zsfj），纯 Canvas 绘制、零外部资源。
// 按住鼠标（或空格 / ↑ / W）上升、松开下落、双击加速；上下岩壁摆动 + 岩石柱障碍；
// 三档难度（简单 / 普通 / 困难）+ 每躲 5 根过一关共 10 关、通关后可继续无尽；关卡阶梯加难。
// 进度存 localStorage['xz.heli.v1'] = {best, d, maxLv, cleared}（桌面命名空间，与手机 xz.heli.ios.v1 隔离）。
(function () {
  if (window.XZGameHeli) return;

  var KEY = 'xz.heli.v1';
  var ROCK_PER_LV = 5;   // 每躲过 5 根岩石过一关
  var GOAL_LV = 10;      // 通关目标关卡
  var ASPECT = 1.42;     // 画布高宽比（与手机端一致）

  function html() {
    return '<div class="g-app hl-app" tabindex="-1">' +
      '<div class="g-head hl-head">' +
        '<div class="g-brand hl-brand">直升飞机</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">得分</span><b class="hl-score">0</b></div>' +
          '<div class="g-score"><span class="g-lab">最高</span><b class="hl-best">0</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="hl-bar">' +
        '<button type="button" class="g-btn hl-pause">暂停</button>' +
        '<button type="button" class="g-btn hl-btn-p hl-new">重新开始</button>' +
        '<span class="hl-hint">按住上升 · 双击加速</span>' +
      '</div>' +
      '<div class="hl-top">' +
        '<div class="hl-seg" role="group" aria-label="难度">' +
          '<button type="button" class="hl-segb" data-d="1">简单</button>' +
          '<button type="button" class="hl-segb" data-d="2">普通</button>' +
          '<button type="button" class="hl-segb" data-d="3">困难</button>' +
        '</div>' +
        '<span class="hl-diffhint">难度越高，岩壁越窄、岩石越多</span>' +
      '</div>' +
      '<div class="hl-level">' +
        '<span class="hl-level-t">第 <b class="hl-lv-cur">1</b> / <span class="hl-lv-total">10</span> 关</span>' +
        '<span class="hl-level-bar"><i class="hl-level-fill"></i></span>' +
        '<span class="hl-level-sub">再躲 <b class="hl-lv-need">5</b> 根过关</span>' +
      '</div>' +
      '<div class="hl-wrap">' +
        '<div class="hl-stage">' +
          '<canvas class="hl-canvas"></canvas>' +
          '<div class="hl-lvup" hidden><span class="hl-lvup-txt">第 2 关</span></div>' +
          '<div class="g-over hl-over" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title">坠机了</h3><p class="g-over-sub hl-over-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn hl-btn-p hl-again">再飞一次</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="g-over hl-win" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title hl-win-title">通关啦！</h3><p class="g-over-sub hl-win-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn hl-btn-p hl-endless">继续挑战</button>' +
              '<button type="button" class="g-btn hl-winagain">再飞一次</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="hl-ready" hidden><span class="hl-ready-t">按住鼠标让飞机上升</span>' +
            '<span class="hl-ready-s">松开下落 · 双击加速 · 空格键也能上升<br>别撞岩壁和岩石</span>' +
            '<button type="button" class="g-btn hl-btn-p hl-start">开始飞行</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.hl-app');
    var wrap = el.querySelector('.hl-wrap');
    var stage = el.querySelector('.hl-stage');
    var canvas = el.querySelector('.hl-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.hl-score');
    var bestEl = el.querySelector('.hl-best');
    var pauseBtn = el.querySelector('.hl-pause');
    var newBtn = el.querySelector('.hl-new');
    var overEl = el.querySelector('.hl-over');
    var overSub = el.querySelector('.hl-over-sub');
    var againBtn = el.querySelector('.hl-again');
    var readyEl = el.querySelector('.hl-ready');
    var startBtn = el.querySelector('.hl-start');
    var lvCurEl = el.querySelector('.hl-lv-cur');
    var lvTotalEl = el.querySelector('.hl-lv-total');
    var lvNeedEl = el.querySelector('.hl-lv-need');
    var lvFillEl = el.querySelector('.hl-level-fill');
    var lvupEl = el.querySelector('.hl-lvup');
    var lvupTxt = el.querySelector('.hl-lvup-txt');
    var winEl = el.querySelector('.hl-win');
    var winSub = el.querySelector('.hl-win-sub');
    var endlessBtn = el.querySelector('.hl-endless');
    var winAgainBtn = el.querySelector('.hl-winagain');
    var segEls = [].slice.call(el.querySelectorAll('.hl-segb'));

    // 三档难度：只调下落速度 / 岩壁摆动 / 岩石频率与高度；默认简单
    var DIFFS = [
      { fall: 0.12, g: 0.00028, lift: -0.0011, amp: 0.035, wall: 0.12, rockGap: 2100, rockH: 0.17, name: '简单' },
      { fall: 0.16, g: 0.00038, lift: -0.0013, amp: 0.055, wall: 0.16, rockGap: 1600, rockH: 0.22, name: '普通' },
      { fall: 0.21, g: 0.00052, lift: -0.0015, amp: 0.078, wall: 0.19, rockGap: 1150, rockH: 0.27, name: '困难' }
    ];
    var best = 0, diff = 1, maxLv = 1, cleared = false;
    try {
      var sv = JSON.parse(localStorage.getItem(KEY) || '{}');
      best = sv && sv.best > 0 ? sv.best : 0;
      if (sv && sv.d >= 1 && sv.d <= 3) diff = sv.d;
      if (sv && sv.maxLv >= 1) maxLv = Math.min(99, sv.maxLv);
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

    var W = 0, H = 0, dpr = 0;
    var state = 'ready';        // ready | run | pause | over | win
    var raf = 0, last = 0;
    var holding = false, mHold = false, kHold = false, boost = 0;
    var planeY = 0, planeV = 0, planeAngle = 0, rotor = 0;
    var tick = 0, score = 0, speed = 0;
    var wallTop = 0, wallBot = 0, wallPhase = 0;
    var rocks = [], lastRock = 0;
    var level = 1, passed = 0, endless = false;   // 关卡 / 本关已躲岩石 / 是否已进无尽
    var lvupTimer = 0;

    function syncHold() { holding = mHold || kHold; }
    function clearHold() { mHold = false; kHold = false; holding = false; }

    function paintLevel() {
      lvCurEl.textContent = level;
      lvNeedEl.textContent = Math.max(0, ROCK_PER_LV - passed);
      lvFillEl.style.width = Math.min(100, passed / ROCK_PER_LV * 100) + '%';
    }
    function saveBest() {
      if (score <= best) { save(); return; }
      best = score; bestEl.textContent = best; save();
    }

    // 跟随窗口尺寸整体等比缩放（与黑白棋等同一写法：460×600 基准写 zoom，再按可用区域重算画布）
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
      var oldH = H;
      W = cw; H = ch; dpr = nd;
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (oldH && oldH !== H && planeY) planeY = planeY * H / oldH;
      if (!planeY) planeY = H * 0.42;
      draw();
    }
    if (window.ResizeObserver) {
      new ResizeObserver(fit).observe(el.querySelector('.win-body'));
      new ResizeObserver(function () { measure(); }).observe(wrap);
    } else {
      window.addEventListener('resize', fit);
    }

    function reset() {
      tick = 0; score = 0; speed = 0; last = 0;
      planeY = H * 0.42; planeV = 0; planeAngle = 0; boost = 0; clearHold();
      level = 1; passed = 0; endless = false;
      wallTop = H * 0.06; wallBot = H * DIFFS[diff - 1].wall; wallPhase = 0;
      rocks = []; lastRock = 0;
      scoreEl.textContent = '0'; paintLevel();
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
        clearHold();
      } else if (state === 'pause') {
        state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop);
      }
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); clearHold(); saveBest();
      var lvTxt = endless ? '无尽第 ' + level + ' 关' : '第 ' + level + ' 关';
      overSub.textContent = lvTxt + ' · 得分 ' + score + ' · 最高 ' + best;
      overEl.classList.remove('in'); void overEl.offsetWidth; overEl.classList.add('in');
      overEl.hidden = false;
    }
    function levelUpFlash(n) {
      lvupTxt.textContent = '第 ' + n + ' 关';
      lvupEl.classList.remove('in'); void lvupEl.offsetWidth; lvupEl.classList.add('in');
      lvupEl.hidden = false;
      clearTimeout(lvupTimer);
      lvupTimer = setTimeout(function () { if (el.isConnected) lvupEl.hidden = true; }, 1000);
    }
    function passRock() {
      passed++;
      if (passed >= ROCK_PER_LV) {
        passed = 0;
        // 完成第 10 关 → 通关（level 保持 10，文案与关卡号一致）
        if (level >= GOAL_LV && !endless) {
          if (level > maxLv) { maxLv = level; save(); }
          paintLevel(); win(); return;
        }
        level++;
        if (level > maxLv) { maxLv = level; save(); }
        paintLevel();
        levelUpFlash(level);
        return;
      }
      paintLevel();
    }
    function win() {
      if (state !== 'run') return;
      state = 'win'; stopLoop(); clearHold();
      cleared = true; saveBest();
      winSub.textContent = '恭喜飞越全部 ' + GOAL_LV + ' 关 · 得分 ' + score + ' · 最高关卡 ' + maxLv;
      winEl.classList.remove('in'); void winEl.offsetWidth; winEl.classList.add('in');
      winEl.hidden = false;
    }
    // 难度档为基础，关卡每升一级阶梯式加难（封顶，避免不可玩）
    function getParams() {
      var D = DIFFS[diff - 1], k = level - 1;
      return {
        spdCap: Math.min(0.85, k * 0.085),
        amp: D.amp + Math.min(0.04, k * 0.004),
        wall: D.wall + Math.min(0.055, k * 0.006),
        rockGap: D.rockGap * Math.max(0.55, 1 - k * 0.05),
        rockH: D.rockH + Math.min(0.08, k * 0.008),
        fall: D.fall + Math.min(0.06, k * 0.005),
        g: D.g, lift: D.lift
      };
    }

    function step(dt) {
      var P = getParams();
      tick += dt; speed = 1 + Math.min(1.0 + P.spdCap, tick / 14000) + P.spdCap;
      // 上下岩壁摆动（幅度随速度略增，按难度+关卡）
      wallPhase += dt * 0.0014 * speed;
      var amp = H * P.amp;
      wallTop = H * 0.06 + Math.sin(wallPhase) * amp;
      wallBot = H * P.wall + Math.sin(wallPhase + 1.1) * amp;
      // 飞机物理：按住上升、松开重力、双击冲量（按难度）
      var FALL = P.fall, RISE = P.fall * 1.65;
      var G = P.g, LIFT = P.lift, BOOST_A = P.lift * 1.7;   // 加速度 px/ms²
      planeV += (holding ? LIFT : G) * dt;
      if (boost > 0) { planeV += BOOST_A * dt; boost -= dt; }
      planeV = Math.max(-RISE, Math.min(FALL, planeV));
      planeY += planeV * dt;
      planeAngle = Math.max(-28, Math.min(34, planeV * 130));
      rotor += dt * 0.05;
      // 岩石柱生成（间隔与高度按难度+关卡）
      if (tick - lastRock > P.rockGap / speed + 260) {
        lastRock = tick;
        var lane = Math.floor(Math.random() * 3);
        var rh = H * (P.rockH * 0.85 + Math.random() * P.rockH * 0.3);
        rocks.push({ x: W + 30, lane: lane, h: rh, passed: false });
      }
      for (var i = 0; i < rocks.length; i++) rocks[i].x -= 0.11 * H * speed * dt / 1000;
      // 计分（存活时间）
      score = Math.floor(tick / 90);
      scoreEl.textContent = score;
      // 碰撞：上下岩壁
      if (planeY - 13 <= wallTop || planeY + 13 >= H - wallBot) { gameOver(); return; }
      // 碰撞：岩石柱（飞机固定 x = W*0.26）
      var px = W * 0.26;
      for (var j = 0; j < rocks.length; j++) {
        var r = rocks[j];
        if (px + 15 > r.x - 20 && px - 15 < r.x + 20) {
          var ry = rockY(r);
          if (planeY + 13 > ry && planeY - 13 < ry + r.h) { gameOver(); return; }
        }
        // 岩石整体越过飞机左缘 → 记一次躲过，累计过关
        if (!r.passed && r.x + 20 < px - 15) { r.passed = true; passRock(); }
        if (r.x < -40) rocks.splice(j--, 1);
      }
    }
    function rockY(r) {
      if (r.lane === 0) return wallTop + 6;
      if (r.lane === 1) return H / 2 - r.h / 2;
      return H - wallBot - r.h - 6;
    }
    function draw() {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);
      // 天空渐变
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#dff0fb'); sky.addColorStop(1, '#f3f9fd');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // 远景云
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      var cloudShift = (tick * 0.02 * speed) % (W + 120);
      cloud(cloudShift % (W + 120) - 60, H * 0.22, 26);
      cloud((cloudShift + W * 0.55) % (W + 120) - 60, H * 0.62, 20);
      // 上下岩壁（带纹理）
      drawWall(0, wallTop, true);
      drawWall(H - wallBot, wallBot, false);
      // 岩石柱
      for (var i = 0; i < rocks.length; i++) {
        var r = rocks[i], ry = rockY(r);
        var rg = ctx.createLinearGradient(r.x - 20, 0, r.x + 20, 0);
        rg.addColorStop(0, '#b9c2cf'); rg.addColorStop(0.5, '#8e9aab'); rg.addColorStop(1, '#6f7c90');
        ctx.fillStyle = rg;
        roundRect(ctx, r.x - 20, ry, 40, r.h, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
        for (var k = 1; k < 5; k++) {
          ctx.beginPath(); ctx.moveTo(r.x - 12 + (k % 2) * 8, ry + r.h * k / 5);
          ctx.lineTo(r.x + 12 - (k % 2) * 6, ry + r.h * k / 5 + 6); ctx.stroke();
        }
      }
      // 飞机
      drawPlane(W * 0.26, planeY);
      // 开场提示水印
      if (state === 'ready') {
        ctx.fillStyle = 'rgba(47,74,110,0.45)'; ctx.font = '600 13px -apple-system, sans-serif';
        ctx.textAlign = 'center'; ctx.fillText('按住起飞', W * 0.26, planeY - 30);
      }
    }
    function cloud(x, y, s) {
      ctx.beginPath();
      ctx.arc(x, y, s * 0.5, 0, Math.PI * 2);
      ctx.arc(x + s * 0.55, y - s * 0.2, s * 0.42, 0, Math.PI * 2);
      ctx.arc(x + s * 1.05, y, s * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    function drawWall(y, h, top) {
      if (h <= 0) return;
      var g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, top ? '#7d8a9c' : '#9aa6b6');
      g.addColorStop(1, top ? '#9aa6b6' : '#7d8a9c');
      ctx.fillStyle = g; ctx.fillRect(0, y, W, h);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      var off = (tick * 0.06 * speed) % 30;
      for (var x = -30 + off; x < W; x += 30) ctx.fillRect(x, y + 3, 3, h - 6);
      ctx.fillStyle = '#5f6c7e'; ctx.fillRect(0, top ? y + h - 3 : y, W, 3);
    }
    function drawPlane(x, y) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(planeAngle * Math.PI / 180);
      // 尾梁
      ctx.fillStyle = '#c93d30'; roundRect(ctx, -8, -4, 26, 8, 3); ctx.fill();
      // 尾桨
      ctx.strokeStyle = '#3f4a5e'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(18, -10); ctx.lineTo(18, 10); ctx.stroke();
      // 机身
      var bg = ctx.createLinearGradient(0, -11, 0, 11);
      bg.addColorStop(0, '#ff8a72'); bg.addColorStop(1, '#d84736');
      ctx.fillStyle = bg; roundRect(ctx, -16, -11, 30, 22, 9); ctx.fill();
      // 舷窗
      ctx.fillStyle = '#dff2ff'; ctx.beginPath(); ctx.arc(-4, -1, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.stroke();
      // 主旋翼（随 rotor 轻微摆动）
      ctx.strokeStyle = '#3f4a5e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-22, -13 + Math.sin(rotor) * 1.5); ctx.lineTo(10, -13 - Math.sin(rotor) * 1.5); ctx.stroke();
      ctx.fillStyle = '#5c6980'; ctx.beginPath(); ctx.arc(-6, -13, 3.2, 0, Math.PI * 2); ctx.fill();
      // 滑橇
      ctx.strokeStyle = '#3f4a5e'; ctx.lineWidth = 2.4; ctx.beginPath();
      ctx.moveTo(-12, 13); ctx.lineTo(-12, 18); ctx.moveTo(6, 13); ctx.lineTo(6, 18);
      ctx.moveTo(-16, 18); ctx.lineTo(10, 18); ctx.stroke();
      ctx.restore();
    }
    function roundRect(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r); c.closePath();
    }
    function loop(ts) {
      if (state !== 'run') return;
      if (!el.isConnected) { raf = 0; clearHold(); return; }   // 关窗自动停跑
      if (!last) last = ts;
      var dt = Math.min(40, ts - last); last = ts;
      step(dt);
      if (state !== 'run') return;
      draw();
      raf = requestAnimationFrame(loop);
    }

    // ---------- 输入：鼠标按住上升 / 松开下落 / 双击加速；键盘 空格·↑·W 亦可 ----------
    function down(e) {
      if (state === 'ready') return;
      if (state === 'pause') { togglePause(); return; }
      if (state !== 'run') return;
      if (e.touches && e.touches.length > 1) return;
      if (e.preventDefault) e.preventDefault();
      mHold = true; syncHold();
    }
    function up() {
      if (!mHold) return;
      mHold = false; syncHold();
    }
    canvas.addEventListener('mousedown', function (e) { if (e.button === 0) { down(e); focusApp(); } });
    window.addEventListener('mouseup', up);
    stage.addEventListener('dblclick', function (e) { if (state === 'run') { e.preventDefault(); boost = 160; focusApp(); } });
    function isRiseKey(e) { return e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW'; }
    app.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var onBtn = e.target && e.target.closest && e.target.closest('button');
      if (onBtn) return;  // 空格/回车交给按钮自身
      if (!isRiseKey(e)) return;
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (state === 'run') { kHold = true; syncHold(); }
    });
    app.addEventListener('keyup', function (e) {
      if (!isRiseKey(e)) return;
      if (kHold) { kHold = false; syncHold(); e.preventDefault(); e.stopPropagation(); }
    });
    window.addEventListener('blur', function () { if (mHold || kHold) clearHold(); });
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
          // 切难度后按新参数重开一局，停在 ready 等待起飞
          stopLoop(); state = 'ready'; reset(); draw();
          readyEl.hidden = false; overEl.hidden = true; winEl.hidden = true; lvupEl.hidden = true;
          pauseBtn.textContent = '暂停';
        });
      })(segEls[si]);
    }

    startBtn.addEventListener('click', start);
    againBtn.addEventListener('click', start);
    winAgainBtn.addEventListener('click', start);
    newBtn.addEventListener('click', function () { if (state === 'run' || state === 'pause') stopLoop(); state = 'ready'; start(); });
    // 通关后继续挑战：进入无尽模式，关卡继续往上叠（不再弹通关）
    endlessBtn.addEventListener('click', function () {
      if (state !== 'win') return;
      endless = true; winEl.hidden = true; lvupEl.hidden = true;
      pauseBtn.textContent = '暂停';
      state = 'run'; last = 0; raf = requestAnimationFrame(loop);
      focusApp();
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready') { start(); return; }
      if (state === 'over' || state === 'win') { start(); return; }
      togglePause(); focusApp();
    });
    function onVis() {
      if (!el.isConnected) { document.removeEventListener('visibilitychange', onVis); return; }
      if (document.hidden && state === 'run') togglePause();
    }
    document.addEventListener('visibilitychange', onVis);

    reset(); fit(); draw();
    readyEl.hidden = false;   // 初始显示开场提示（state 保持 ready，点「开始飞行」才起跑）
    setTimeout(focusApp, 60);

    // 仅自动化验收用（URL 带 ?hltest=1）：暴露关卡/状态操控，正常访问不存在该钩子
    if (/[?&]hltest=1/.test(location.search)) {
      window.__hlTest = el.__hlTest = {
        info: function () {
          return { state: state, level: level, passed: passed, endless: endless, cleared: cleared,
                   maxLv: maxLv, best: best, diff: diff, score: score, planeY: Math.round(planeY), planeV: planeV, holding: holding,
                   canvasW: Math.round(canvas.getBoundingClientRect().width), canvasH: Math.round(canvas.getBoundingClientRect().height),
                   winShown: !winEl.hidden, lvupShown: !lvupEl.hidden,
                   lvCur: lvCurEl.textContent, lvNeed: lvNeedEl.textContent,
                   fill: lvFillEl.style.width, winSub: winSub.textContent };
        },
        pass: function (n) { for (var i = 0; i < (n || 1) && state === 'run'; i++) passRock(); },
        crash: function () { gameOver(); }
      };
    }
  }

  function openHeli() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('heli', '直升飞机', html(), { klass: 'app-heli', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__hlWired) { el.__hlWired = true; wire(el); }
    return el;
  }

  window.XZGameHeli = { open: openHeli };
})();
