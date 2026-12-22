// Aunger OS · 小游戏：召唤神龙（电脑端外壳）
// 生物 / 规则 / 骨骼动画全部来自原版 Cocos Creator + DragonBones 工程 ios/zhsl/（与手机端同一份，约 5.4MB），
// 窗口里用 iframe 承载，不重画任何素材；桌面端 Cocos 会把鼠标按下/移动映射为单指触摸，所以按住鼠标拖动即走原版摇杆。
// 开始卡分两层：简单/普通/地狱 = 正规难度（?diff= 注入 hero/foe/cap 倍率，普通全 1 = 原版；固定 1 蝌蚪开局，不给选起手等级）；
// 无敌 = 原版作弊入口（?diff=god 锁血不会被吃 + ?inv= 覆盖 prompt 自选 1~9 原版「无敌级别」；原版只改数值不改初始外观，仍是蝌蚪）。
// 进度存 localStorage['xz.zhsl.v1'] = {startLv, diff}（startLv 仅无敌档生效；桌面命名空间，与手机 xz.zhsl.ios.v1 隔离）。
(function () {
  if (window.XZGameZhsl) return;

  var KEY = 'xz.zhsl.v1';
  var DIFFOK = { easy: 1, normal: 1, hell: 1, god: 1 };
  var LVS = ['蝌蚪', '青蛙', '乌龟', '金鱼', '锦鲤', '电鳗', '鲨鱼', '鲸鱼', '蛟龙'];
  // 三档普通模式 = 固定 1 蝌蚪开局（起手等级只给无敌档）；无敌档 = 锁血不会被吃 + 自选 1~9 起手等级
  var DIFFDESC = {
    easy: '游速 ↑12% · 敌鱼减速 ↓18% · 鱼群 ↓28% · 固定 1 蝌蚪开局',
    normal: '原版节奏 1:1 · 固定 1 蝌蚪开局',
    hell: '游速 ↓6% · 敌鱼加速 ↑22% · 鱼群 ↑30% · 固定 1 蝌蚪开局',
    god: '不会被任何鱼吃掉 · 自选起手等级（原版无敌级别）'
  };

  function html() {
    var lvs = '', i, chain = '';
    for (i = 0; i < LVS.length; i++) {
      lvs += '<button class="zl-lvbtn" data-lv="' + (i + 1) + '" type="button">' + (i + 1) + ' ' + LVS[i] + '</button>';
      chain += (i ? ' → ' : '') + LVS[i];
    }
    chain += ' → 神龙';
    return '<div class="g-app zl-app" tabindex="-1">' +
      '<div class="g-head zl-head">' +
        '<div class="g-brand zl-brand">召唤神龙</div>' +
        '<span class="zl-status"><i class="zl-dot"></i><b class="zl-st-t">选难度 · 点开始</b></span>' +
      '</div>' +
      '<div class="zl-stage">' +
        '<iframe class="zl-frame" title="召唤神龙" allow="autoplay; fullscreen"></iframe>' +
        '<div class="zl-ready">' +
          '<div class="zl-card">' +
            '<div class="zl-card-t">召唤神龙</div>' +
            '<div class="zl-card-s">按住鼠标拖动游动 · 吃同类进化<br>原版骨骼动画 · 一路吃成神龙</div>' +
            '<div class="zl-chain">' + chain + '</div>' +
            '<div class="zl-diffs">' +
              '<button class="zl-diffbtn" data-diff="easy" type="button">简单</button>' +
              '<button class="zl-diffbtn on" data-diff="normal" type="button">普通</button>' +
              '<button class="zl-diffbtn" data-diff="hell" type="button">地狱</button>' +
              '<button class="zl-diffbtn" data-diff="god" type="button">无敌</button>' +
            '</div>' +
            '<div class="zl-note"></div>' +
            '<div class="zl-lvbox" hidden>' +
              '<div class="zl-lvcap">选几就从几级开局（1 蝌蚪 ~ 9 蛟龙）</div>' +
              '<div class="zl-lvs">' + lvs + '</div>' +
            '</div>' +
            '<button class="zl-g-btn zl-start" type="button">开始游戏</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="zl-bar">' +
        '<button class="g-btn zl-new" type="button" disabled>重新开始</button>' +
        '<button class="g-btn zl-back" type="button" hidden>返回设置</button>' +
        '<div class="zl-hint">按住鼠标拖动 · 够大才能吃</div>' +
      '</div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.g-app');
    var frame = el.querySelector('.zl-frame');

    // 跟随窗口尺寸整体等比缩放：拖边角或最大化时整窗（舞台 / iframe / 开始卡 / 底栏）一起放大缩小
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
    var stage = el.querySelector('.zl-stage');
    var readyEl = el.querySelector('.zl-ready');
    var startBtn = el.querySelector('.zl-start');
    var newBtn = el.querySelector('.zl-new');
    var backBtn = el.querySelector('.zl-back');
    var stT = el.querySelector('.zl-st-t');
    var lvBtns = [].slice.call(el.querySelectorAll('.zl-lvbtn'));
    var diffBtns = [].slice.call(el.querySelectorAll('.zl-diffbtn'));
    var noteEl = el.querySelector('.zl-note'), lvBox = el.querySelector('.zl-lvbox');
    var startLv = 1, diff = 'normal', state = 'ready';

    function load() {
      try {
        var d = JSON.parse(localStorage.getItem(KEY) || '{}');
        startLv = Math.max(1, Math.min(9, +d.startLv || 1));
        diff = DIFFOK[d.diff] ? d.diff : 'normal';
      } catch (e) { startLv = 1; diff = 'normal'; }
    }
    function save() {
      try { localStorage.setItem(KEY, JSON.stringify({ startLv: startLv, diff: diff })); } catch (e) {}
    }
    function paint() {
      var run = state === 'run';
      lvBtns.forEach(function (b) { b.classList.toggle('on', (+b.getAttribute('data-lv')) === startLv); });
      diffBtns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-diff') === diff); });
      lvBox.hidden = diff !== 'god';
      noteEl.textContent = DIFFDESC[diff] || '';
      readyEl.hidden = run;
      stage.classList.toggle('on', run);
      newBtn.disabled = !run;
      backBtn.hidden = !run;
      stT.textContent = run ? '按住鼠标拖动游动' : '选难度 · 点开始';
      el.classList.toggle('zl-running', run);
    }
    function launch() {
      state = 'run';
      // 起手等级只有无敌档生效；简单/普通/地狱一律 1 蝌蚪起步
      frame.src = 'ios/zhsl/index.html?inv=' + (diff === 'god' ? startLv : 1) + '&diff=' + diff + '&_t=' + Date.now();
      paint();
    }
    function stop() {
      if (state !== 'run') return;
      state = 'ready';
      try { frame.src = 'about:blank'; } catch (e) {}
      paint();
    }

    startBtn.addEventListener('click', launch);
    newBtn.addEventListener('click', function () { if (state === 'run') launch(); });
    backBtn.addEventListener('click', stop);
    lvBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        startLv = +b.getAttribute('data-lv') || 1;
        save(); paint();
      });
    });
    diffBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        diff = b.getAttribute('data-diff') || 'normal';
        save(); paint();
      });
    });
    // 窗口被最大化 / 拖边角时 iframe 跟随舞台自适应；关闭窗口时停跑，避免后台继续跑引擎
    var mo = new MutationObserver(function () {
      if (!document.body.contains(el)) {
        if (state === 'run') { try { frame.src = 'about:blank'; } catch (e) {} }
        mo.disconnect();
      }
    });
    mo.observe(el.parentNode || el, { childList: true });

    load();
    paint();
  }

  function openZhsl() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('zhsl', '召唤神龙', html(), { klass: 'app-zhsl', width: 464, height: 648 });
    if (!el) return null;
    if (!el.__gWired) { el.__gWired = true; wire(el); }
    return el;
  }

  window.XZGameZhsl = { open: openZhsl };
})();
