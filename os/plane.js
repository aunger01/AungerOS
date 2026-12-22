// Aunger OS · 小游戏：飞机大战（电脑版）
// 改编自手机端 ios/apps.js initPlane（原版 iweb/game-new/yx/zsdd），纯 Canvas 绘制、零外部资源。
// 拖动鼠标（或方向键 / WASD）移动飞机，自动双发；击落敌机过关，每关 8 架、共 10 关，通关后可继续无尽；
// 三档难度（简单 / 普通 / 困难）+ 关卡阶梯加难；敌机小/中/大三种，血条与爆炸粒子同手机端。
// 进度存 localStorage['xz.plane.v1'] = {best, d, maxLv, cleared}（桌面命名空间，与手机 xz.plane.ios.v1 隔离）。
(function () {
  if (window.XZGamePlane) return;

  var KEY = 'xz.plane.v1';
  var KILL_PER_LV = 8;    // 每击落 8 架敌机过一关
  var GOAL_LV = 10;       // 通关目标关卡
  var ASPECT = 1.5;       // 画布高宽比（与手机端一致）

  function html() {
    return '<div class="g-app pl-app" tabindex="-1">' +
      '<div class="g-head pl-head">' +
        '<div class="g-brand pl-brand">飞机大战</div>' +
        '<div class="g-scores">' +
          '<div class="g-score"><span class="g-lab">得分</span><b class="pl-score">0</b></div>' +
          '<div class="g-score"><span class="g-lab">最高</span><b class="pl-best">0</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="pl-bar">' +
        '<button type="button" class="g-btn pl-pause">暂停</button>' +
        '<button type="button" class="g-btn pl-btn-p pl-new">重新开始</button>' +
        '<span class="pl-hint">拖动飞机 · 方向键 / WASD 也可移动</span>' +
      '</div>' +
      '<div class="pl-top">' +
        '<div class="pl-seg" role="group" aria-label="难度">' +
          '<button type="button" class="pl-segb" data-d="1">简单</button>' +
          '<button type="button" class="pl-segb" data-d="2">普通</button>' +
          '<button type="button" class="pl-segb" data-d="3">困难</button>' +
        '</div>' +
        '<span class="pl-diffhint">难度越高，敌机越快越密</span>' +
      '</div>' +
      '<div class="pl-level">' +
        '<span class="pl-level-t">第 <b class="pl-lv-cur">1</b> / <span class="pl-lv-total">10</span> 关</span>' +
        '<span class="pl-level-bar"><i class="pl-level-fill"></i></span>' +
        '<span class="pl-level-sub">再击落 <b class="pl-lv-need">8</b> 架过关</span>' +
      '</div>' +
      '<div class="pl-wrap">' +
        '<div class="pl-stage">' +
          '<canvas class="pl-canvas"></canvas>' +
          '<div class="pl-lvup" hidden><span class="pl-lvup-txt">第 2 关</span></div>' +
          '<div class="g-over pl-over" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title">坠机了</h3><p class="g-over-sub pl-over-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn pl-btn-p pl-again">再战一次</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="g-over pl-win" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title pl-win-title">通关啦！</h3><p class="g-over-sub pl-win-sub"></p>' +
            '<div class="g-over-acts">' +
              '<button type="button" class="g-btn pl-btn-p pl-endless">继续挑战</button>' +
              '<button type="button" class="g-btn pl-winagain">再战一次</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="pl-ready" hidden><span class="pl-ready-t">拖动飞机躲避敌机</span>' +
            '<span class="pl-ready-s">自动射击 · 击落敌机过关卡 · 别被撞到<br>鼠标按住拖动，或方向键 / WASD 移动</span>' +
            '<button type="button" class="g-btn pl-btn-p pl-start">开始战斗</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.pl-app');
    var wrap = el.querySelector('.pl-wrap');
    var stage = el.querySelector('.pl-stage');
    var canvas = el.querySelector('.pl-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.pl-score');
    var bestEl = el.querySelector('.pl-best');
    var pauseBtn = el.querySelector('.pl-pause');
    var newBtn = el.querySelector('.pl-new');
    var overEl = el.querySelector('.pl-over');
    var overSub = el.querySelector('.pl-over-sub');
    var againBtn = el.querySelector('.pl-again');
    var readyEl = el.querySelector('.pl-ready');
    var startBtn = el.querySelector('.pl-start');
    var lvCurEl = el.querySelector('.pl-lv-cur');
    var lvTotalEl = el.querySelector('.pl-lv-total');
    var lvNeedEl = el.querySelector('.pl-lv-need');
    var lvFillEl = el.querySelector('.pl-level-fill');
    var lvupEl = el.querySelector('.pl-lvup');
    var lvupTxt = el.querySelector('.pl-lvup-txt');
    var winEl = el.querySelector('.pl-win');
    var winSub = el.querySelector('.pl-win-sub');
    var endlessBtn = el.querySelector('.pl-endless');
    var winAgainBtn = el.querySelector('.pl-winagain');
    var segEls = [].slice.call(el.querySelectorAll('.pl-segb'));

    // 三档难度：敌机下落速度 / 生成间隔 / 发弹间隔 / 血量倍率；默认简单
    var DIFFS = [
      { fall: 0.060, spawnGap: 1300, fireGap: 150, hpMul: 0.7, name: '简单' },
      { fall: 0.085, spawnGap: 1050, fireGap: 125, hpMul: 1.0, name: '普通' },
      { fall: 0.110, spawnGap: 820,  fireGap: 100, hpMul: 1.3, name: '困难' }
    ];
    var ETYPES = {
      small: { hp: 1, score: 100,  fw: 26, fh: 20, color: '#5bc8b4', dark: '#2f9280', light: '#a8ead9' },
      mid:   { hp: 3, score: 500,  fw: 42, fh: 32, color: '#f0a24b', dark: '#c97524', light: '#ffd49a' },
      big:   { hp: 6, score: 1500, fw: 58, fh: 46, color: '#c86fa8', dark: '#94447c', light: '#eda9cd' }
    };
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
    var tick = 0, score = 0;
    var planeX = 0, planeY = 0, dragOffX = 0, dragOffY = 0, dragging = false;
    var keys = {};
    var enemies = [], bullets = [], parts = [];
    var lastSpawn = 0, lastFire = 0;
    var level = 1, kills = 0, endless = false;   // 关卡 / 本关已击落 / 是否已进无尽
    var lvupTimer = 0;

    function paintLevel() {
      lvCurEl.textContent = level;
      lvNeedEl.textContent = Math.max(0, KILL_PER_LV - kills);
      lvFillEl.style.width = Math.min(100, kills / KILL_PER_LV * 100) + '%';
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
      if (oldH && oldH !== H && planeY) planeY = Math.max(H * 0.12, Math.min(H * 0.94, planeY * H / oldH));
      if (!planeX) { planeX = W / 2; planeY = H * 0.82; }
      draw();
    }
    if (window.ResizeObserver) {
      new ResizeObserver(fit).observe(el.querySelector('.win-body'));
      new ResizeObserver(function () { measure(); }).observe(wrap);
    } else {
      window.addEventListener('resize', fit);
    }

    function reset() {
      tick = 0; score = 0; last = 0; lastSpawn = 0; lastFire = 0;
      planeX = W / 2; planeY = H * 0.82; dragging = false; keys = {};
      level = 1; kills = 0; endless = false;
      enemies = []; bullets = []; parts = [];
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
        state = 'pause'; stopLoop(); pauseBtn.textContent = '继续'; dragging = false; keys = {};
      } else if (state === 'pause') {
        state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop);
      }
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); dragging = false; keys = {}; saveBest();
      burst(planeX, planeY, '#ff8a72', 26);
      var lvTxt = endless ? '无尽第 ' + level + ' 关' : '第 ' + level + ' 关';
      overSub.textContent = lvTxt + ' · 得分 ' + score + ' · 最高 ' + best;
      overEl.classList.remove('in'); void overEl.offsetWidth; overEl.classList.add('in');
      overEl.hidden = false;
      draw();
    }
    function levelUpFlash(n) {
      lvupTxt.textContent = '第 ' + n + ' 关';
      lvupEl.classList.remove('in'); void lvupEl.offsetWidth; lvupEl.classList.add('in');
      lvupEl.hidden = false;
      clearTimeout(lvupTimer);
      lvupTimer = setTimeout(function () { if (el.isConnected) lvupEl.hidden = true; }, 1000);
    }
    function passKill() {
      kills++;
      if (kills >= KILL_PER_LV) {
        kills = 0;
        // 完成第 10 关 → 通关（level 保持 10，文案一致）
        if (level >= GOAL_LV && !endless) {
          if (level > maxLv) { maxLv = level; save(); }
          paintLevel(); win(); return;
        }
        level++;
        if (level > maxLv) { maxLv = level; save(); }
        paintLevel(); levelUpFlash(level);
        return;
      }
      paintLevel();
    }
    function win() {
      if (state !== 'run') return;
      state = 'win'; stopLoop(); dragging = false; keys = {};
      cleared = true; saveBest();
      winSub.textContent = '恭喜飞越全部 ' + GOAL_LV + ' 关 · 得分 ' + score + ' · 最高关卡 ' + maxLv;
      winEl.classList.remove('in'); void winEl.offsetWidth; winEl.classList.add('in');
      winEl.hidden = false;
    }
    // 难度档为基础，关卡每升一级阶梯式加难（封顶，避免不可玩）
    function getParams() {
      var D = DIFFS[diff - 1], k = level - 1;
      return {
        fall: D.fall * (1 + Math.min(0.9, k * 0.09)),
        spawnGap: D.spawnGap * Math.max(0.55, 1 - k * 0.05),
        fireGap: D.fireGap,
        hpAdd: Math.min(3, Math.floor(k / 2)),
        hpMul: D.hpMul
      };
    }
    function spawnEnemy() {
      var r = Math.random();
      var type = r < 0.66 ? 'small' : (r < 0.92 ? 'mid' : 'big');
      var cfg = ETYPES[type];
      var P = getParams();
      var hp = Math.max(1, Math.ceil(cfg.hp * P.hpMul) + P.hpAdd);
      var fw = cfg.fw, fh = cfg.fh;
      enemies.push({
        type: type, x: fw / 2 + Math.random() * Math.max(1, W - fw), y: -fh,
        fw: fw, fh: fh, hp: hp, maxHp: hp, score: cfg.score,
        color: cfg.color, dark: cfg.dark, light: cfg.light, wob: Math.random() * 6.28, die: false, deadT: 0,
        sway: type === 'big' ? H * 0.10 : (type === 'mid' ? H * 0.06 : H * 0.03)
      });
    }
    function fire() {
      bullets.push({ x: planeX - 9, y: planeY - 16 });
      bullets.push({ x: planeX + 9, y: planeY - 16 });
    }
    function burst(x, y, color, n) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, v = 0.04 + Math.random() * 0.16;
        parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                     life: 1, color: color, r: 1.5 + Math.random() * 2.5 });
      }
    }
    function step(dt) {
      var P = getParams();
      tick += dt;
      // 键盘移动（方向键 / WASD）：与拖动同样受限在舞台内
      var kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
      var ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
      if (kx || ky) {
        planeX = Math.max(14, Math.min(W - 14, planeX + kx * 0.34 * dt));
        planeY = Math.max(H * 0.12, Math.min(H * 0.94, planeY + ky * 0.34 * dt));
      }
      // 敌机生成
      if (tick - lastSpawn > P.spawnGap) { lastSpawn = tick; spawnEnemy(); }
      // 自动双发
      if (tick - lastFire > P.fireGap) { lastFire = tick; fire(); }
      // 子弹上移
      for (var b = bullets.length - 1; b >= 0; b--) {
        bullets[b].y -= 0.42 * dt;
        if (bullets[b].y < -12) bullets.splice(b, 1);
      }
      // 敌机下移（大/中机轻微左右摆动）
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (e.die) { e.deadT += dt; continue; }
        e.y += P.fall * dt;
        e.wob += dt * 0.0022;
        e.x += Math.cos(e.wob) * e.sway * dt / 1000;
        e.x = Math.max(e.fw / 2, Math.min(W - e.fw / 2, e.x));
      }
      // 碰撞：子弹 vs 敌机
      for (var b2 = 0; b2 < bullets.length; b2++) {
        var bu = bullets[b2];
        for (var j = 0; j < enemies.length; j++) {
          var en = enemies[j];
          if (en.die) continue;
          if (bu.x >= en.x - en.fw / 2 && bu.x <= en.x + en.fw / 2 &&
              bu.y >= en.y - en.fh / 2 && bu.y <= en.y + en.fh / 2) {
            en.hp--; bullets.splice(b2, 1); b2--;
            if (en.hp <= 0) {
              en.die = true; en.deadT = 0;
              score += en.score; scoreEl.textContent = score;
              burst(en.x, en.y, en.color, 16);
              passKill();
              if (state !== 'run') return;
            }
            break;
          }
        }
      }
      // 碰撞：敌机 vs 玩家（判定框收缩，手感宽容）
      for (var k = 0; k < enemies.length; k++) {
        var eo = enemies[k];
        if (eo.die) continue;
        if (planeX + 11 > eo.x - eo.fw * 0.36 && planeX - 11 < eo.x + eo.fw * 0.36 &&
            planeY + 10 > eo.y - eo.fh * 0.36 && planeY - 10 < eo.y + eo.fh * 0.36) {
          gameOver(); return;
        }
      }
      // 清理越界/爆炸完成的敌机
      for (var m = enemies.length - 1; m >= 0; m--) {
        var em = enemies[m];
        if (em.y - em.fh > H + 10 || (em.die && em.deadT > 260)) enemies.splice(m, 1);
      }
      // 粒子
      for (var p = parts.length - 1; p >= 0; p--) {
        var q = parts[p];
        q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt / 520;
        if (q.life <= 0) parts.splice(p, 1);
      }
    }
    function draw() {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);
      // 夜空渐变
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0d1b38'); sky.addColorStop(0.55, '#16305c'); sky.addColorStop(1, '#21467a');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // 星星
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (var s = 0; s < 40; s++) {
        var sx = (s * 97.3) % W;
        var sy = (s * 61.7 + tick * (0.008 + (s % 3) * 0.005)) % H;
        var ss = s % 5 === 0 ? 2 : 1.2;
        ctx.fillRect(sx, sy, ss, ss);
      }
      // 子弹
      for (var b = 0; b < bullets.length; b++) {
        var bu = bullets[b];
        ctx.fillStyle = '#ffe27a'; ctx.shadowColor = '#ffcf3d'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(bu.x, bu.y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,214,90,0.4)'; ctx.fillRect(bu.x - 1, bu.y + 3, 2, 10);
      }
      // 敌机
      for (var i = 0; i < enemies.length; i++) drawEnemy(enemies[i]);
      // 玩家飞机
      if (state !== 'over') drawFighter(planeX, planeY);
      // 粒子
      for (var p = 0; p < parts.length; p++) {
        var q = parts[p];
        ctx.globalAlpha = Math.max(0, q.life);
        ctx.fillStyle = q.color;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (state === 'ready') {
        ctx.fillStyle = 'rgba(200,220,245,0.5)'; ctx.font = '600 12px -apple-system, sans-serif';
        ctx.textAlign = 'center'; ctx.fillText('拖动飞机移动', planeX, planeY - 34);
      }
    }
    function drawEnemy(e) {
      ctx.save(); ctx.translate(e.x, e.y);
      if (e.die) ctx.globalAlpha = Math.max(0, 1 - e.deadT / 260);
      var fw = e.fw, fh = e.fh, hw = fw / 2, hh = fh / 2, t = e.type;
      // 引擎尾焰：机尾在顶部 (-y)，火焰向上喷（机头朝下 +y）
      if (!e.die) {
        var fl = Math.random() * 3;
        var noz = t === 'small' ? [0] : [-hw * 0.3, hw * 0.3];
        var nw = t === 'small' ? hw * 0.2 : hw * 0.14;
        ctx.fillStyle = 'rgba(255,190,90,0.9)';
        for (var ni = 0; ni < noz.length; ni++) {
          ctx.beginPath(); ctx.moveTo(noz[ni] - nw, -hh + 1); ctx.lineTo(noz[ni], -hh - 5 - fl); ctx.lineTo(noz[ni] + nw, -hh + 1); ctx.closePath(); ctx.fill();
        }
      }
      var g = ctx.createLinearGradient(0, -hh, 0, hh);
      g.addColorStop(0, e.dark); g.addColorStop(0.5, e.color); g.addColorStop(1, e.light || e.color);
      ctx.fillStyle = g; ctx.strokeStyle = e.dark; ctx.lineWidth = 1; ctx.lineJoin = 'round';
      // 主翼：后掠（翼根靠下、翼尖向上外展）→ 整体轮廓是朝下的箭头
      ctx.beginPath();
      ctx.moveTo(-hw * 0.2, hh * 0.2); ctx.lineTo(-hw, -hh * 0.1); ctx.lineTo(-hw * 0.9, -hh * 0.42); ctx.lineTo(-hw * 0.2, -hh * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hw * 0.2, hh * 0.2); ctx.lineTo(hw, -hh * 0.1); ctx.lineTo(hw * 0.9, -hh * 0.42); ctx.lineTo(hw * 0.2, -hh * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 水平尾翼（顶部小三角，贴在机身两侧向后外展）
      ctx.beginPath();
      ctx.moveTo(-hw * 0.14, -hh * 0.56); ctx.lineTo(-hw * 0.44, -hh * 0.95); ctx.lineTo(-hw * 0.14, -hh * 0.82); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hw * 0.14, -hh * 0.56); ctx.lineTo(hw * 0.44, -hh * 0.95); ctx.lineTo(hw * 0.14, -hh * 0.82); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 机身：机头尖朝下 (+hh)，向尾部渐宽
      ctx.beginPath();
      ctx.moveTo(0, hh); ctx.lineTo(hw * 0.24, hh * 0.34); ctx.lineTo(hw * 0.18, -hh * 0.84);
      ctx.lineTo(hw * 0.15, -hh); ctx.lineTo(-hw * 0.15, -hh); ctx.lineTo(-hw * 0.18, -hh * 0.84);
      ctx.lineTo(-hw * 0.24, hh * 0.34); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 机身高光脊
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.moveTo(0, hh * 0.84); ctx.lineTo(hw * 0.09, hh * 0.2); ctx.lineTo(hw * 0.08, -hh * 0.78); ctx.lineTo(-hw * 0.08, -hh * 0.78); ctx.lineTo(-hw * 0.09, hh * 0.2); ctx.closePath(); ctx.fill();
      // 座舱（靠机头，即靠下）
      ctx.fillStyle = 'rgba(235,248,255,0.85)';
      ctx.beginPath(); ctx.ellipse(0, hh * 0.36, hw * 0.13, hh * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
      // 中型 / 重型：翼下引擎吊舱 + 翼尖挂弹
      if (t === 'mid' || t === 'big') {
        ctx.fillStyle = e.dark;
        ctx.beginPath(); ctx.ellipse(-hw * 0.56, -hh * 0.14, hw * 0.1, hh * 0.22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hw * 0.56, -hh * 0.14, hw * 0.1, hh * 0.22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.ellipse(-hw * 0.8, hh * 0.02, hw * 0.05, hh * 0.16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hw * 0.8, hh * 0.02, hw * 0.05, hh * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      }
      // 重型：装甲线 + 双垂尾
      if (t === 'big') {
        ctx.strokeStyle = e.dark; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-hw * 0.44, -hh * 0.08); ctx.lineTo(hw * 0.44, -hh * 0.08); ctx.moveTo(-hw * 0.32, hh * 0.44); ctx.lineTo(hw * 0.32, hh * 0.44); ctx.stroke();
        ctx.fillStyle = e.dark;
        ctx.beginPath(); ctx.moveTo(-hw * 0.13, -hh * 0.7); ctx.lineTo(-hw * 0.24, -hh * 0.98); ctx.lineTo(-hw * 0.02, -hh * 0.84); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hw * 0.13, -hh * 0.7); ctx.lineTo(hw * 0.24, -hh * 0.98); ctx.lineTo(hw * 0.02, -hh * 0.84); ctx.closePath(); ctx.fill();
      }
      // 血量条（中/大机）：机头朝下，血条放机头下方免得和尾翼混淆
      if (e.maxHp > 1 && !e.die) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-hw, hh + 4, fw, 3);
        ctx.fillStyle = '#7ee7a8'; ctx.fillRect(-hw, hh + 4, fw * (e.hp / e.maxHp), 3);
      }
      ctx.restore();
    }
    function drawFighter(x, y) {
      ctx.save(); ctx.translate(x, y);
      var fl = Math.random() * 4;
      // 引擎火焰（机尾在下）
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(0, 25 + fl); ctx.lineTo(6, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffc85a';
      ctx.beginPath(); ctx.moveTo(-3, 12); ctx.lineTo(0, 21 + fl * 0.6); ctx.lineTo(3, 12); ctx.closePath(); ctx.fill();
      // 主翼（后掠三角翼，蓝色渐变 + 描边 + 高光）
      var wg = ctx.createLinearGradient(0, -3, 0, 16);
      wg.addColorStop(0, '#5aa0dd'); wg.addColorStop(1, '#2c5f96');
      ctx.fillStyle = wg; ctx.strokeStyle = '#1d4a79'; ctx.lineWidth = 1; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-5, -3); ctx.lineTo(-22, 11); ctx.lineTo(-20, 17); ctx.lineTo(-5, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5, -3); ctx.lineTo(22, 11); ctx.lineTo(20, 17); ctx.lineTo(5, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-8, 3); ctx.lineTo(-19, 12); ctx.moveTo(8, 3); ctx.lineTo(19, 12); ctx.stroke();
      // 翼尖航行灯
      ctx.fillStyle = '#ff6b5b'; ctx.beginPath(); ctx.arc(-21, 14, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7ee7a8'; ctx.beginPath(); ctx.arc(21, 14, 1.6, 0, Math.PI * 2); ctx.fill();
      // 水平尾翼（红色）
      ctx.fillStyle = '#c93d30'; ctx.strokeStyle = '#8f2a20'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-4, 7); ctx.lineTo(-11, 17); ctx.lineTo(-9, 18); ctx.lineTo(-3, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, 7); ctx.lineTo(11, 17); ctx.lineTo(9, 18); ctx.lineTo(3, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 双垂尾
      ctx.fillStyle = '#3a78b8';
      ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(-4, -1); ctx.lineTo(-7, 3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, 6); ctx.lineTo(4, -1); ctx.lineTo(7, 3); ctx.closePath(); ctx.fill();
      // 机身（银白渐变 + 描边）
      var bg = ctx.createLinearGradient(0, -19, 0, 14);
      bg.addColorStop(0, '#fbfdff'); bg.addColorStop(0.5, '#dbe5f0'); bg.addColorStop(1, '#8296ae');
      ctx.fillStyle = bg; ctx.strokeStyle = '#6c7d92'; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -19); ctx.lineTo(4, -8); ctx.lineTo(5, 4); ctx.lineTo(4.5, 13); ctx.lineTo(0, 15);
      ctx.lineTo(-4.5, 13); ctx.lineTo(-5, 4); ctx.lineTo(-4, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 机身高光脊
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.moveTo(-1, -15); ctx.lineTo(1, -15); ctx.lineTo(1.3, 11); ctx.lineTo(0, 13); ctx.lineTo(-1.3, 11); ctx.closePath(); ctx.fill();
      // 进气口
      ctx.fillStyle = 'rgba(40,60,85,0.5)';
      ctx.beginPath(); ctx.moveTo(-5, -1); ctx.lineTo(-6.8, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(5, -1); ctx.lineTo(6.8, 6); ctx.lineTo(5, 6); ctx.closePath(); ctx.fill();
      // 座舱（径向渐变玻璃 + 反光）
      var cg = ctx.createRadialGradient(-1, -9, 0.5, 0, -7, 8);
      cg.addColorStop(0, '#eaf9ff'); cg.addColorStop(0.45, '#5fb6ea'); cg.addColorStop(1, '#1c6ba6');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, -7, 3.2, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-1, -9, 1, 2.4, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function loop(ts) {
      if (state !== 'run') return;
      if (!el.isConnected) { raf = 0; dragging = false; keys = {}; return; }   // 关窗自动停跑
      if (!last) last = ts;
      var dt = Math.min(40, ts - last); last = ts;
      step(dt);
      if (state !== 'run') { draw(); return; }
      draw();
      raf = requestAnimationFrame(loop);
    }

    // ---------- 输入：鼠标拖动飞机（相对位移避免瞬移）；键盘方向键 / WASD 亦可 ----------
    function localPoint(e) {
      var rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    function down(e) {
      if (state === 'ready') return;
      if (state === 'pause') { togglePause(); return; }
      if (state !== 'run') return;
      if (e.preventDefault) e.preventDefault();
      dragging = true;
      var p = localPoint(e);
      dragOffX = planeX - p.x; dragOffY = planeY - p.y;
      focusApp();
    }
    function move(e) {
      if (!dragging || state !== 'run') return;
      if (e.preventDefault) e.preventDefault();
      var p = localPoint(e);
      planeX = Math.max(14, Math.min(W - 14, p.x + dragOffX));
      planeY = Math.max(H * 0.12, Math.min(H * 0.94, p.y + dragOffY));
    }
    function up() { dragging = false; }
    canvas.addEventListener('mousedown', function (e) { if (e.button === 0) down(e); });
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);

    function isMoveKey(e) {
      var c = e.code || '';
      return c === 'ArrowLeft' || c === 'ArrowRight' || c === 'ArrowUp' || c === 'ArrowDown' ||
             c === 'KeyA' || c === 'KeyD' || c === 'KeyW' || c === 'KeyS';
    }
    app.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!isMoveKey(e)) return;
      // 焦点在按钮上时方向键仍归游戏（避免临时焦点乱跳），但空格/回车不受影响
      e.preventDefault(); e.stopPropagation();
      if (state === 'run') keys[e.code] = true;
    });
    app.addEventListener('keyup', function (e) {
      if (!isMoveKey(e)) return;
      if (keys[e.code]) { delete keys[e.code]; e.preventDefault(); e.stopPropagation(); }
    });
    window.addEventListener('blur', function () { keys = {}; });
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
          // 切难度后按新参数重开一局，停在 ready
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
      if (state === 'ready' || state === 'over' || state === 'win') { start(); return; }
      togglePause(); focusApp();
    });
    function onVis() {
      if (!el.isConnected) { document.removeEventListener('visibilitychange', onVis); return; }
      if (document.hidden && state === 'run') togglePause();
    }
    document.addEventListener('visibilitychange', onVis);

    reset(); fit(); draw();
    readyEl.hidden = false;   // 初始显示开场提示（state 保持 ready，点「开始战斗」才起跑）
    setTimeout(focusApp, 60);

    // 仅自动化验收用（URL 带 ?pltest=1）：暴露关卡/状态操控，正常访问不存在该钩子
    if (/[?&]pltest=1/.test(location.search)) {
      window.__plTest = el.__plTest = {
        info: function () {
          return { state: state, level: level, kills: kills, endless: endless, cleared: cleared,
                   maxLv: maxLv, best: best, diff: diff, score: score,
                   planeX: Math.round(planeX), planeY: Math.round(planeY),
                   enemies: enemies.length, bullets: bullets.length,
                   canvasW: Math.round(canvas.getBoundingClientRect().width), canvasH: Math.round(canvas.getBoundingClientRect().height),
                   winShown: !winEl.hidden, lvupShown: !lvupEl.hidden,
                   lvCur: lvCurEl.textContent, lvNeed: lvNeedEl.textContent,
                   fill: lvFillEl.style.width, winSub: winSub.textContent };
        },
        kill: function (n) { for (var i = 0; i < (n || 1) && state === 'run'; i++) passKill(); },
        crash: function () { gameOver(); },
        spawn: function (type) { if (type && ETYPES[type]) { var cfg = ETYPES[type]; enemies.push({ type: type, x: W / 2, y: H * 0.5, fw: cfg.fw, fh: cfg.fh, hp: cfg.hp, maxHp: cfg.hp, score: cfg.score, color: cfg.color, dark: cfg.dark, light: cfg.light, wob: 0, die: false, deadT: 0, sway: 0 }); } },
        move: function (x, y) { planeX = Math.max(14, Math.min(W - 14, x)); planeY = Math.max(H * 0.12, Math.min(H * 0.94, y)); }
      };
    }
  }

  function openPlane() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('plane', '飞机大战', html(), { klass: 'app-plane', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__plWired) { el.__plWired = true; wire(el); }
    return el;
  }

  window.XZGamePlane = { open: openPlane };
})();
