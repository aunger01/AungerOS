// Aunger OS · 小工具：涂鸦板
// 纯本地、无依赖；窗口由 XZWM 管理，启动台首次点开才懒加载。
// 画笔 / 橡皮 / 8 色 / 3 档笔刷 / 撤销（12 步）/ 清空 / 保存 PNG；画布随窗口拉伸，作品存 localStorage 下次打开续画。
(function () {
  if (window.XZDoodle) return;

  var KEY = 'xz.doodle.v1';
  var COLORS = ['#2b3345', '#4e74c0', '#3c8a9c', '#3c8a68', '#c79a3a', '#d96a5c', '#c46b8c', '#7556b0'];
  var SIZES = [3, 6, 12];

  function pad2(v) { return (v < 10 ? '0' : '') + v; }

  function html() {
    var sw = COLORS.map(function (c, i) {
      return '<button type="button" class="d-sw' + (i === 0 ? ' on' : '') + '" data-c="' + c + '" style="--c:' + c + '" aria-label="颜色"></button>';
    }).join('');
    var sz = SIZES.map(function (s, i) {
      return '<button type="button" class="d-sz' + (i === 1 ? ' on' : '') + '" data-s="' + s + '" aria-label="笔刷大小"><i style="width:' + (s + 5) + 'px;height:' + (s + 5) + 'px"></i></button>';
    }).join('');
    return '<div class="g-app d-app" tabindex="-1">' +
      '<div class="g-head d-head">' +
        '<div class="g-brand">涂鸦板</div>' +
        '<div class="d-acts">' +
          '<button type="button" class="g-btn d-undo" disabled>撤销</button>' +
          '<button type="button" class="g-btn d-clear">清空</button>' +
          '<button type="button" class="g-btn g-new d-save">保存</button>' +
        '</div>' +
      '</div>' +
      '<div class="g-bar d-bar">' +
        '<div class="d-colors">' + sw + '</div>' +
        '<button type="button" class="d-er" aria-label="橡皮擦">橡皮</button>' +
        '<div class="d-sizes">' + sz + '</div>' +
      '</div>' +
      '<div class="d-stage"><canvas class="d-canvas"></canvas></div>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.d-app');
    var stage = el.querySelector('.d-stage');
    var canvas = el.querySelector('.d-canvas');
    var ctx = canvas.getContext('2d');
    var undoBtn = el.querySelector('.d-undo');
    var clearBtn = el.querySelector('.d-clear');
    var saveBtn = el.querySelector('.d-save');
    var swBtns = [].slice.call(el.querySelectorAll('.d-sw'));
    var szBtns = [].slice.call(el.querySelectorAll('.d-sz'));
    var erBtn = el.querySelector('.d-er');

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var color = COLORS[0], size = SIZES[1], eraser = false;
    var undoStack = [], cssW = 0, cssH = 0;
    var drawing = false, pid = null, last = null, lastMid = null, saveTimer = 0;

    function snapshot() {
      var c = document.createElement('canvas');
      c.width = canvas.width; c.height = canvas.height;
      c.getContext('2d').drawImage(canvas, 0, 0);
      return c;
    }
    function syncUI() { undoBtn.disabled = undoStack.length === 0; }
    function pushUndo() {
      undoStack.push(snapshot());
      if (undoStack.length > 12) undoStack.shift();
      syncUI();
    }

    function persistNow() {
      try {
        if (canvas.width && canvas.height) localStorage.setItem(KEY, canvas.toDataURL('image/png'));
      } catch (e) {}
    }
    function persist() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { saveTimer = 0; persistNow(); }, 250);
    }

    // 画布随窗口大小变化：按 CSS 像素 1:1 贴回旧画，不拉伸已画内容
    function resize() {
      // 用布局尺寸（clientWidth/Height）而非 getBoundingClientRect：窗口入场动画带 transform 缩放，后者会把画布算小
      var w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
      var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (canvas.width === pw && canvas.height === ph) return;
      var old = null;
      if (canvas.width > 0 && cssW > 0) old = snapshot();
      canvas.width = pw; canvas.height = ph;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      cssW = w; cssH = h;
      ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      if (old) {
        ctx.drawImage(old, 0, 0, old.width / dpr, old.height / dpr, 0, 0, old.width / dpr, old.height / dpr);
      }
      undoStack = [];
      syncUI();
    }

    function restore() {
      var raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) {}
      if (!raw || raw.indexOf('data:image') !== 0) return;
      var img = new Image();
      img.onload = function () {
        if (!el.isConnected || !img.width) return;
        // 兼容旧画布尺寸：按保存时的设备像素 1:1 画回左上角，不拉伸
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, img.width, img.height);
        ctx.restore();
      };
      img.src = raw;
    }

    function pos(e) {
      var r = canvas.getBoundingClientRect();
      var sx = cssW / (r.width || 1), sy = cssH / (r.height || 1);
      return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
    }

    function styleCtx() {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = eraser ? '#ffffff' : color;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = eraser ? Math.max(14, size * 2.4) : size;
    }
    function strokeStart(p) {
      drawing = true;
      last = p; lastMid = p;
      styleCtx();
      ctx.beginPath();
      ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    function strokeMove(p) {
      if (!drawing) return;
      var mid = { x: (last.x + p.x) / 2, y: (last.y + p.y) / 2 };
      styleCtx();
      ctx.beginPath();
      ctx.moveTo(lastMid.x, lastMid.y);
      ctx.quadraticCurveTo(last.x, last.y, mid.x, mid.y);
      ctx.stroke();
      last = p; lastMid = mid;
    }
    function strokeEnd() {
      if (!drawing) return;
      styleCtx();
      ctx.beginPath();
      ctx.moveTo(lastMid.x, lastMid.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
      drawing = false;
      persist();
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      pushUndo();
      pid = e.pointerId;
      try { canvas.setPointerCapture(pid); } catch (err) {}
      strokeStart(pos(e));
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drawing || e.pointerId !== pid) return;
      e.preventDefault();
      var evs = (e.getCoalescedEvents ? e.getCoalescedEvents() : null) || [e];
      for (var i = 0; i < evs.length; i++) strokeMove(pos(evs[i]));
    });
    function endStroke(e) {
      if (!drawing) return;
      if (e && e.pointerId !== undefined && pid !== null && e.pointerId !== pid) return;
      try { canvas.releasePointerCapture(pid); } catch (err) {}
      pid = null;
      strokeEnd();
    }
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);

    undoBtn.addEventListener('click', function () {
      var c = undoStack.pop();
      if (!c) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(c, 0, 0);
      ctx.restore();
      syncUI();
      persist();
    });

    clearBtn.addEventListener('click', function () {
      pushUndo();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      persist();
    });

    saveBtn.addEventListener('click', function () {
      persistNow();
      var d = new Date();
      var name = '涂鸦-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.png';
      try {
        var a = document.createElement('a');
        a.download = name;
        a.href = canvas.toDataURL('image/png');
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (e) {}
      var old = saveBtn.textContent;
      saveBtn.textContent = '已保存';
      saveBtn.disabled = true;
      setTimeout(function () {
        if (!el.isConnected) return;
        saveBtn.textContent = old;
        saveBtn.disabled = false;
      }, 900);
    });

    swBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        color = b.getAttribute('data-c');
        eraser = false;
        app.classList.remove('erasing');
        erBtn.classList.remove('on');
        swBtns.forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    szBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        size = +b.getAttribute('data-s');
        szBtns.forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    erBtn.addEventListener('click', function () {
      eraser = !eraser;
      erBtn.classList.toggle('on', eraser);
      app.classList.toggle('erasing', eraser);
    });

    var ro = null;
    function onResize() {
      if (!el.isConnected) { if (ro) ro.disconnect(); return; }
      resize();
    }
    if (window.ResizeObserver) { ro = new ResizeObserver(onResize); ro.observe(stage); }
    window.addEventListener('resize', onResize);

    // 点窗口任意处把焦点收回
    el.addEventListener('pointerdown', function () {
      if (document.activeElement === document.body || !el.contains(document.activeElement)) {
        setTimeout(function () { try { app.focus({ preventScroll: true }); } catch (e) {} }, 0);
      }
    });

    resize();
    restore();
    syncUI();
  }

  function openDoodle() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('doodle', '涂鸦板', html(), { klass: 'app-doodle', width: 440, height: 560 });
    if (!el) return null;
    if (!el.__dWired) { el.__dWired = true; wire(el); }
    setTimeout(function () {
      var app = el.querySelector('.d-app');
      if (app) { try { app.focus({ preventScroll: true }); } catch (e) {} }
    }, 60);
    return el;
  }

  window.XZDoodle = { open: openDoodle };
})();
