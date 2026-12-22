/* Aunger OS · 离线与存储 面板（两端共用，独立浮层，不侵入 apps.js 内部结构）
 * 依赖：offline-list.js（提供 window.XZ_OFFLINE）、sw.js（已注册）
 * 开关状态：localStorage['xz.offline.v1'] = { on, downloadedVersion }；每次页面加载都 sync 给 SW。
 */
(function () {
  'use strict';

  var KEY = 'xz.offline.v1';
  var LIST = (typeof window !== 'undefined' && window.XZ_OFFLINE) || (typeof self !== 'undefined' && self.XZ_OFFLINE) || null;
  var VERSION = LIST && LIST.v ? LIST.v : '';
  var CACHE = 'xz-offline-' + VERSION;
  var deferredPrompt = null;   // 桌面 beforeinstallprompt
  var reg = null;
  var panel = null;

  function read() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      return { on: !!s.on, downloadedVersion: s.downloadedVersion || '', packs: s.packs || {} };
    } catch (e) { return { on: false, downloadedVersion: '', packs: {} }; }
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  function sw() {
    return (navigator.serviceWorker && navigator.serviceWorker.controller) || null;
  }
  function sync() {
    var s = read();
    var c = sw();
    if (c) c.postMessage({ type: 'sync', on: s.on, version: VERSION });
  }

  // 注册 SW；注册成功后等到接管再 sync（首次加载 controller 为 null，controllerchange 后补一次）
  function boot() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function (r) {
      reg = r;
      if (navigator.serviceWorker.controller) sync();
      else navigator.serviceWorker.addEventListener('controllerchange', sync, { once: true });
    }).catch(function (e) { /* 注册失败不影响站点正常访问 */ });
    navigator.serviceWorker.addEventListener('message', onSwMessage);
  }

  function onSwMessage(e) {
    var d = e.data || {};
    if (d.type === 'cleared') {
      // 缓存被清，重置每个功能包的"已下载"标记（记录的是下载时的清单版本）
      var s = read(); s.packs = {}; s.downloadedVersion = ''; save(s);
      render(); toast('离线缓存已清理（壁纸、便签、设置均保留）');
    }
  }

  function toast(msg) {
    if (!panel) return;
    var t = panel.querySelector('.of-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  // 逐个下载，带进度；单个失败不影响其它（记录失败数）
  // packIds：本次下载覆盖的功能包 id（数组或单个），写入 s.packs[id]=VERSION 以便显示"已下载"
  async function download(urls, label, doneCb, packIds) {
    if (!('caches' in window)) { toast('当前浏览器不支持离线缓存'); return; }
    var cache = await caches.open(CACHE);
    var ok = 0, fail = 0;
    for (var i = 0; i < urls.length; i++) {
      try { await cache.add(new Request(urls[i], { cache: 'reload' })); ok++; }
      catch (e) { fail++; }
      if (doneCb) doneCb(i + 1, urls.length);
    }
    var s = read();
    s.downloadedVersion = VERSION;
    if (packIds) {
      s.packs = s.packs || {};
      (Array.isArray(packIds) ? packIds : [packIds]).forEach(function (id) { s.packs[id] = VERSION; });
    }
    save(s);
    if (label) toast(label + '：完成 ' + ok + ' 项' + (fail ? '，失败 ' + fail + ' 项（多为暂不可用的外链资源）' : ''));
    render();
  }

  function fmtBytes(n) {
    if (!n && n !== 0) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }

  function usage(cb) {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(function (e) {
        cb(fmtBytes(e.usage || 0), fmtBytes(e.quota || 0));
      }).catch(function () { cb('—', '—'); });
    } else cb('—', '—');
  }

  function shellHtml() {
    var s = read();
    var fresh = s.downloadedVersion !== VERSION;
    return '' +
      '<div class="of-head"><span class="of-logo">📴</span><div><h2>离线与存储</h2>' +
      '<p>下载本站功能到本地，断网也能打开使用</p></div>' +
      '<button class="of-x" type="button" aria-label="关闭">✕</button></div>' +

      '<div class="of-card of-switch-row">' +
        '<div><b>离线模式</b><div class="of-sub">关闭时完全不接管网络，网页照常加载与懒加载，体验无任何变化</div></div>' +
        '<button class="of-switch' + (s.on ? ' on' : '') + '" type="button" role="switch" aria-checked="' + s.on + '" data-act="toggle"><i></i></button>' +
      '</div>' +

      (fresh ? '<div class="of-fresh">🆕 功能清单已更新（' + (VERSION || '—') + '），可下载新增功能</div>' : '') +

      '<div class="of-card">' +
        '<div class="of-sec">存储占用</div>' +
        '<div class="of-usage"><span data-usage>统计中…</span><span class="of-quota" data-quota></span></div>' +
        '<div class="of-sub">此为本站在本浏览器的占用；壁纸（IndexedDB）与便签/设置（localStorage）不计入本功能、也不会被清理</div>' +
      '</div>' +

      '<div class="of-card">' +
        '<div class="of-sec">一键下载</div>' +
        '<div class="of-sub">下载全部 ' + ((LIST && LIST.shell ? LIST.shell.length : 0) + packsTotal()) + ' 项资源（约十几 MB），完成后即可整体离线使用</div>' +
        '<button class="of-btn primary" type="button" data-act="all">下载全部功能</button>' +
        '<div class="of-bar"><i data-bar></i></div><div class="of-progress" data-progress></div>' +
      '</div>' +

      '<div class="of-card">' +
        '<div class="of-sec">按需下载</div>' +
        packRows() +
      '</div>' +

      '<div class="of-card">' +
        '<div class="of-sec">安装到本机</div>' +
        '<div class="of-sub">把网站添加到桌面 / 主屏幕，像 App 一样打开，离线体验更稳定（iOS 上尤其推荐）</div>' +
        '<button class="of-btn" type="button" data-act="install">添加到桌面 / 主屏幕</button>' +
        '<div class="of-install-tip" data-install-tip hidden></div>' +
      '</div>' +

      '<div class="of-card">' +
        '<div class="of-sec">清理缓存</div>' +
        '<div class="of-sub">只清除已下载的离线缓存；<b>不会</b>删除壁纸、便签、设置等个人数据</div>' +
        '<button class="of-btn danger" type="button" data-act="clear">清理离线缓存</button>' +
      '</div>' +

      '<div class="of-toast" role="status" aria-live="polite"></div>';
  }

  function packsTotal() {
    if (!LIST || !LIST.packs) return 0;
    return LIST.packs.reduce(function (n, p) { return n + (p.files ? p.files.length : 0); }, 0);
  }
  function packRows() {
    if (!LIST || !LIST.packs) return '<div class="of-sub">清单未加载</div>';
    var s = read();
    return LIST.packs.map(function (p) {
      var done = s.packs[p.id] === VERSION && !!VERSION;
      return '<div class="of-pack">' +
        '<div class="of-pack-info"><b>' + p.name + '</b><div class="of-sub">' + (p.desc || '') + '</div>' +
        '<span class="of-pack-n">' + (p.files ? p.files.length : 0) + ' 项' + (done ? ' · <b class="of-done">已下载</b>' : '') + '</span></div>' +
        '<button class="of-btn sm' + (done ? ' done' : '') + '" type="button" data-pack="' + p.id + '">' +
        (done ? '重新下载' : '下载') + '</button></div>';
    }).join('');
  }

  function render() {
    if (!panel) return;
    // 所有卡片必须包在同一个子元素里：CSS 用 .of-panel > div 给面板容器限宽/滚动/背景，
    // 若把多张卡片平铺为 .of-panel 的直接子元素，display:flex 会把它们横排挤成窄条（中文竖排）。
    panel.innerHTML = '<div class="of-inner">' + shellHtml() + '</div>';
    usage(function (u, q) {
      var a = panel.querySelector('[data-usage]'), b = panel.querySelector('[data-quota]');
      if (a) a.textContent = u;
      if (b) b.textContent = ' / 配额 ' + q;
    });
    wire();
  }

  function wire() {
    var s = read();
    panel.querySelector('.of-x').addEventListener('click', close);

    var toggle = panel.querySelector('[data-act="toggle"]');
    toggle.addEventListener('click', function () {
      var st = read();
      st.on = !st.on;
      save(st);
      var c = sw();
      if (c) c.postMessage({ type: 'toggle', on: st.on });
      if (st.on) sync();
      toggle.classList.toggle('on', st.on);
      toggle.setAttribute('aria-checked', String(st.on));
      toast(st.on ? '离线模式已开启：请下载需要离线使用的功能' : '离线模式已关闭：网页恢复原样，一切照常联网');
    });

    panel.querySelector('[data-act="all"]').addEventListener('click', async function () {
      var urls = [], ids = [];
      if (LIST && LIST.shell) urls = urls.concat(LIST.shell);
      if (LIST && LIST.packs) LIST.packs.forEach(function (p) { urls = urls.concat(p.files || []); ids.push(p.id); });
      var bar = panel.querySelector('[data-bar]'), prog = panel.querySelector('[data-progress]');
      await download(urls, '全部功能', function (i, n) {
        if (bar) bar.style.width = Math.round(i / n * 100) + '%';
        if (prog) prog.textContent = i + ' / ' + n;
      }, ids);
    });

    Array.prototype.forEach.call(panel.querySelectorAll('[data-pack]'), function (btn) {
      btn.addEventListener('click', async function () {
        var p = (LIST.packs || []).filter(function (x) { return x.id === btn.getAttribute('data-pack'); })[0];
        if (!p) return;
        btn.disabled = true; btn.textContent = '下载中…';
        // 必须 await：download 末尾会 render() 重建按钮，状态由 s.packs 决定；
        // 不能在 download 返回前手动写"重新下载"，否则一闪即被覆盖（原 bug）。
        await download(p.files || [], p.name, function () {}, p.id);
      });
    });

    panel.querySelector('[data-act="install"]').addEventListener('click', function () {
      var tip = panel.querySelector('[data-install-tip]');
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function (r) {
          if (r.outcome === 'accepted') toast('已添加到桌面');
          deferredPrompt = null;
        });
        return;
      }
      var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isIOS) {
        tip.hidden = false;
        tip.innerHTML = '在 Safari 中点击底部 <b>分享</b> 按钮 → 选择 <b>「添加到主屏幕」</b> → 点「添加」。';
      } else {
        tip.hidden = false;
        tip.innerHTML = '在浏览器地址栏点击 <b>安装图标</b>，或从菜单选择 <b>「安装应用 / 添加到桌面」</b>。';
      }
    });

    panel.querySelector('[data-act="clear"]').addEventListener('click', function () {
      if (!confirm('确定清除已下载的离线缓存？\n\n壁纸、便签、设置等个人数据不会被删除。')) return;
      var c = sw();
      if (c) c.postMessage({ type: 'clear' });
      else {
        caches.keys().then(function (keys) {
          return Promise.all(keys.filter(function (k) { return k.indexOf('xz-offline-') === 0; })
            .map(function (k) { return caches.delete(k); }));
        }).then(function () { render(); toast('离线缓存已清理'); });
      }
    });
  }

  function open() {
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'of-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', '离线与存储');
      var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isIOS) panel.setAttribute('data-ios', '1');
      document.body.appendChild(panel);
      // 点遮罩空白处关闭
      panel.addEventListener('click', function (e) { if (e.target === panel) close(); });
    }
    render();
    panel.classList.add('show');
  }
  function close() {
    if (panel) panel.classList.remove('show');
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
  });

  boot();
  window.XZOffline = { open: open, close: close };
})();
