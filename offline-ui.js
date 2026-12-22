/* Aunger OS · 离线缓存 面板（两端共用，独立浮层，不侵入 apps.js 内部结构）
 * 依赖：offline-list.js（提供 window.XZ_OFFLINE）、sw.js（已注册）
 * 无开关设计（乙案）：缓存本身即状态——存下过=离线可用，没存=正常联网。
 * 判定以 Cache Storage 真实内容为准（2026-12-22 起）：
 *   - 点「下载」存下的、平时打开页面/功能被 SW 顺手存下的，都算数；
 *   - 不再用 localStorage 手写"已下载"标记，清缓存/清单升版（换缓存名）自然回到未下载。
 */
(function () {
  'use strict';

  var LIST = (typeof window !== 'undefined' && window.XZ_OFFLINE) || (typeof self !== 'undefined' && self.XZ_OFFLINE) || null;
  var VERSION = LIST && LIST.v ? LIST.v : '';
  var CACHE = 'xz-offline-' + VERSION;
  var SEEN = 'xz.offline.seen';   // 只记"上次看到的清单版本"，用来提示本站更新了内容
  var deferredPrompt = null;   // 桌面 beforeinstallprompt
  var reg = null;
  var panel = null;

  // 旧版用 localStorage 记"已下载"标记，现改为看真实缓存，旧键顺手清掉
  try { localStorage.removeItem('xz.offline.v1'); } catch (e) {}

  // 是否刚换代（上次见过的清单版本与当前不同）：仅用于更新提示横幅
  var IS_UPDATE = false;
  try {
    var seen = localStorage.getItem(SEEN) || '';
    IS_UPDATE = !!seen && !!VERSION && seen !== VERSION;
    if (VERSION) localStorage.setItem(SEEN, VERSION);
  } catch (e) {}

  // 申请「持久化存储」（2026-12-22 加，圣上定）：**只在用户手动点「下载全部功能 / 按功能下载」时调**，
  // 平时打开页面/功能被 SW 顺手缓存的路径绝不触发（不弹窗、不打扰）。授予后浏览器不会因磁盘压力
  // 自动清掉本站离线缓存（Chrome/Edge 装成应用后基本自动授予；Firefox 会弹一次确认；Safari 静默按互动判）。
  // 记 {ok, at}：已授予不再问；被拒 7 天内也不重复问；同一页面内并发点击只发一次。
  var PERSIST_STATE = 'xz.offline.persist';
  var persistBusy = false;
  function askPersist() {
    try {
      if (persistBusy) return;
      if (!navigator.storage || !navigator.storage.persist) return;
      var st = {};
      try { st = JSON.parse(localStorage.getItem(PERSIST_STATE) || '{}') || {}; } catch (e) {}
      if (st.ok) return;
      if (st.at && Date.now() - Number(st.at) < 7 * 864e5) return;
      persistBusy = true;
      navigator.storage.persist().then(function (ok) {
        persistBusy = false;
        try { localStorage.setItem(PERSIST_STATE, JSON.stringify({ ok: !!ok, at: Date.now() })); } catch (e) {}
      }).catch(function () { persistBusy = false; });
    } catch (e) { persistBusy = false; }
  }

  function sw() {
    return (navigator.serviceWorker && navigator.serviceWorker.controller) || null;
  }
  function sync() {
    var c = sw();
    if (c) c.postMessage({ type: 'sync', version: VERSION });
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
      // 缓存被清，按真实内容重新判定 → 回到未启用
      render().then(function () { toast('离线内容已清理，你的壁纸、便签、设置都还在'); });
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

  // 以 Cache Storage 真实内容扫描：逐项核对清单里的文件在不在本机缓存。
  // 返回 { has, allDone, shell, hit, total, packs: {id: {hit, total}} }
  async function scan() {
    var st = { has: false, allDone: false, shell: 0, hit: 0, total: 0, packs: {} };
    if (!VERSION || !LIST || !('caches' in window)) return st;
    var cache;
    try {
      if (!(await caches.has(CACHE))) return st;
      cache = await caches.open(CACHE);
    } catch (e) { return st; }

    async function inCache(u) {
      try {
        var url = new URL(u, location.origin).href;
        // 召唤神龙 iframe 运行时带 ?inv&diff&_t 参数，与离线包的无参 URL 视为同一文件
        if (u.indexOf('/ios/zhsl/') === 0) return !!(await cache.match(url, { ignoreSearch: true }));
        return !!(await cache.match(url));
      } catch (e) { return false; }
    }

    var shell = LIST.shell || [];
    var shellHits = (await Promise.all(shell.map(inCache))).filter(Boolean).length;
    var packs = LIST.packs || [];
    var stats = await Promise.all(packs.map(async function (p) {
      var files = p.files || [];
      var hits = (await Promise.all(files.map(inCache))).filter(Boolean).length;
      return { id: p.id, hit: hits, total: files.length };
    }));

    st.shell = shellHits;
    st.hit = shellHits;
    st.total = shell.length;
    stats.forEach(function (s) {
      st.packs[s.id] = { hit: s.hit, total: s.total };
      st.hit += s.hit;
      st.total += s.total;
    });
    st.allDone = st.total > 0 && st.hit >= st.total;
    st.has = st.hit > 0;
    return st;
  }

  // 逐个下载，带进度；单个失败不影响其它。
  // 全部存完由 render() 按真实缓存刷新状态（缺项不锁按钮，可再点一次补齐）。
  async function download(urls, label, doneCb) {
    if (!('caches' in window)) { toast('当前浏览器不支持离线缓存'); return; }
    var cache = await caches.open(CACHE);
    var ok = 0, fail = 0;
    for (var i = 0; i < urls.length; i++) {
      try { await cache.add(new Request(urls[i], { cache: 'reload' })); ok++; }
      catch (e) { fail++; }
      if (doneCb) doneCb(i + 1, urls.length);
    }
    await render();
    if (label) toast(label + (fail === 0 ? '：已存好 ' + ok + ' 项' : '：存了 ' + ok + ' 项，有 ' + fail + ' 项没存上（可再点一次重试）'));
  }

  function fmtBytes(n) {
    if (!n && n !== 0) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(1) + ' GB';
  }
  // 清单体积（用户只看 MB）。新清单重跑生成器后这里自动读新值，无需手改。
  function mb(n) {
    return typeof n === 'number' ? (n / 1048576).toFixed(1) + ' MB' : '';
  }

  function usage(cb) {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(function (e) {
        cb(fmtBytes(e.usage || 0), fmtBytes(e.quota || 0));
      }).catch(function () { cb('—', '—'); });
    } else cb('—', '—');
  }

  function shellHtml(st) {
    var on = st.has;
    var done = st.allDone;
    return '' +
      '<div class="of-head"><span class="of-logo">📴</span><div><h2>离线缓存</h2>' +
      '<p>提前把本站存到本机，没网也能打开用</p></div>' +
      '<button class="of-x" type="button" aria-label="关闭">✕</button></div>' +

      '<div class="of-status' + (on ? ' ok' : '') + '">' +
        '<span class="of-status-dot"></span>' +
        '<div><b>' + (on ? '离线缓存可用' : '离线缓存未启用') + '</b>' +
        '<div class="of-sub">' + (on
          ? '已自动存下你打开过的内容（' + st.hit + ' / ' + st.total + ' 项），断网也能打开用过的功能；想要整套离线，点下面按钮一次存全。'
          : '还没存下内容。联网打开本站后，用过的功能会自动存下来；也可以点下面按钮一次存全。') + '</div></div>' +
      '</div>' +

      (IS_UPDATE && !done ? '<div class="of-fresh">🆕 本站更新了内容（整套约 ' + mb(LIST && LIST.totalBytes) + '）。旧版存下的已失效，打开用过的功能会自动重新存下，也可以点下面按钮一次存全</div>' : '') +

      '<div class="of-card">' +
        '<div class="of-sec">存储占用</div>' +
        '<div class="of-usage"><span data-usage>统计中…</span><span class="of-quota" data-quota></span></div>' +
        '<div class="of-sub">前面是本站已经占用的空间，斜杠后是浏览器允许本站最多能用的上限（一般很大，不用担心不够）。你的壁纸、便签、设置都不算在里面，也不会被清掉。</div>' +
      '</div>' +

      '<div class="of-card">' +
        '<div class="of-sec">一键下载</div>' +
        '<div class="of-sub">把本站全部内容一次存好，约 <b>' + mb(LIST && LIST.totalBytes) + '</b>，存完断网也能整套用。平时打开过的功能会自动存下，这里是一次全部补齐。</div>' +
        '<button class="of-btn primary" type="button" data-act="all"' + (done ? ' disabled' : '') + '>' +
        (done ? '已是最新版本，不用再下载' : '下载全部功能（约 ' + mb(LIST && LIST.totalBytes) + '）') + '</button>' +
        '<div class="of-bar"><i data-bar></i></div><div class="of-progress" data-progress></div>' +
      '</div>' +

      '<div class="of-card">' +
        '<div class="of-sec">按功能下载</div>' +
        '<div class="of-sub">没存齐的功能，平时打开就会自动存；也可以在这里一键补齐或重新下载。</div>' +
        packRows(st) +
      '</div>' +

      '<div class="of-card">' +
        '<div class="of-sec">安装到本机</div>' +
        '<div class="of-sub">把网站放到桌面 / 主屏幕，像 App 一样点开就用；iPhone / iPad 上建议这么做，离线更稳</div>' +
        '<button class="of-btn" type="button" data-act="install">添加到桌面 / 主屏幕</button>' +
        '<div class="of-install-tip" data-install-tip hidden></div>' +
      '</div>' +

      '<div class="of-card">' +
        '<div class="of-sec">清理缓存</div>' +
        '<div class="of-sub">只清掉本站存下来的离线内容，你的壁纸、便签、设置一样都不会少。</div>' +
        '<button class="of-btn danger" type="button" data-act="clear">清理离线缓存</button>' +
      '</div>' +

      '<div class="of-toast" role="status" aria-live="polite"></div>';
  }

  function packRows(st) {
    if (!LIST || !LIST.packs) return '<div class="of-sub">清单未加载</div>';
    return LIST.packs.map(function (p) {
      var s = (st.packs && st.packs[p.id]) || { hit: 0, total: (p.files || []).length };
      var done = s.total > 0 && s.hit >= s.total;
      var part = !done && s.hit > 0;
      var size = mb(p.bytes);
      return '<div class="of-pack">' +
        '<div class="of-pack-info"><b>' + p.name + (size ? ' <span class="of-size">约 ' + size + '</span>' : '') + '</b>' +
        '<div class="of-sub">' + (p.desc || '') + '</div>' +
        (done ? '<b class="of-done">已下载 ✓</b>' : '') +
        (part ? '<b class="of-part">已自动存下 ' + s.hit + ' / ' + s.total + ' 项</b>' : '') + '</div>' +
        '<button class="of-btn sm' + (done ? ' done' : '') + '" type="button" data-pack="' + p.id + '">' +
        (done ? '重新下载' : '下载') + '</button></div>';
    }).join('');
  }

  async function render() {
    if (!panel) return;
    var st = await scan();
    // 所有卡片必须包在同一个子元素里：CSS 用 .of-panel > div 给面板容器限宽/滚动/背景，
    // 若把多张卡片平铺为 .of-panel 的直接子元素，display:flex 会把它们横排挤成窄条（中文竖排）。
    panel.innerHTML = '<div class="of-inner">' + shellHtml(st) + '</div>';
    usage(function (u, q) {
      var a = panel.querySelector('[data-usage]'), b = panel.querySelector('[data-quota]');
      if (a) a.textContent = u;
      if (b) b.textContent = ' / 配额 ' + q;
    });
    wire(st);
  }

  function wire() {
    panel.querySelector('.of-x').addEventListener('click', close);

    var allBtn = panel.querySelector('[data-act="all"]');
    if (allBtn && !allBtn.disabled) allBtn.addEventListener('click', async function () {
      askPersist();   // 必须在第一个 await 之前同步调用：保住用户手势
      var urls = [];
      if (LIST && LIST.shell) urls = urls.concat(LIST.shell);
      if (LIST && LIST.packs) LIST.packs.forEach(function (p) { urls = urls.concat(p.files || []); });
      var bar = panel.querySelector('[data-bar]'), prog = panel.querySelector('[data-progress]');
      allBtn.disabled = true; allBtn.textContent = '正在下载…';
      await download(urls, '全部功能', function (i, n) {
        if (bar) bar.style.width = Math.round(i / n * 100) + '%';
        if (prog) prog.textContent = i + ' / ' + n;
      });
    });

    Array.prototype.forEach.call(panel.querySelectorAll('[data-pack]'), function (btn) {
      btn.addEventListener('click', async function () {
        askPersist();   // 必须在第一个 await 之前同步调用：保住用户手势
        var p = (LIST.packs || []).filter(function (x) { return x.id === btn.getAttribute('data-pack'); })[0];
        if (!p) return;
        btn.disabled = true; btn.textContent = '下载中…';
        // 必须 await：download 末尾会 render() 重建按钮，状态以真实缓存为准
        await download(p.files || [], p.name, function () {});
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
      if (!confirm('确定清掉本站下载到本机的离线内容？\n\n你的壁纸、便签、设置都不会被删除。')) return;
      var c = sw();
      if (c) c.postMessage({ type: 'clear' });
      else {
        caches.keys().then(function (keys) {
          return Promise.all(keys.filter(function (k) { return k.indexOf('xz-offline-') === 0; })
            .map(function (k) { return caches.delete(k); }));
        }).then(function () { return render(); }).then(function () { toast('离线内容已清理，你的壁纸、便签、设置都还在'); });
      }
    });
  }

  function open() {
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'of-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', '离线缓存');
      var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isIOS) panel.setAttribute('data-ios', '1');
      document.body.appendChild(panel);
      // 点遮罩空白处关闭
      panel.addEventListener('click', function (e) { if (e.target === panel) close(); });
    }
    panel.classList.add('show');
    render();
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
