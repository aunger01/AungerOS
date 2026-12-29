// Aunger OS · 应用内容（终端 / 访达列表 / Safari 起始页 / 通讯录暗色名片）
(function () {
  var CALL_DIALING = 'os/media/call-dialing.m4a?v=20260612';
  var CALL_CONNECTED = 'os/media/call-connected.m4a?v=20260612';
  var CALL_DIALING_MS = 7660;
  var CALL_CONNECTED_MS = 6640;
  var fxLaunchUrl = null;   // openUrl 打开 Safari 时置位，wire 里据此跳过默认「切安杰主页」定时器
  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escAttr(s) {
    return escHtml(s).replace(/"/g, '&quot;');
  }

  /* ---------- 访达 · 纯文件管理器（2026-12-25 二期：外链收藏全部下线） ---------- */
  /* 命中高亮必须「先按原文切片，再逐段转义」，不能先转义整串再插 <em>
     （手机上踩过：先转义会二次转义，界面上直接显示字面 <em>） */
  function markHit(text, q) {
    var s = String(text == null ? '' : text);
    if (!q) return escHtml(s);
    var low = s.toLowerCase(), ql = String(q).toLowerCase(), i = 0, k, out = '';
    while (ql && (k = low.indexOf(ql, i)) > -1) {
      out += escHtml(s.slice(i, k)) + '<em class="fl-hit">' + escHtml(s.slice(k, k + ql.length)) + '</em>';
      i = k + ql.length;
    }
    return out + escHtml(s.slice(i));
  }
  /* ---------- 访达 · 本机目录（File System Access API，只读） ----------
     仅桌面 Chromium（Chrome / Edge）有 showDirectoryPicker；Safari、Firefox、手机端没有，
     这时「本机」分组整块不渲染，访达仍是原来的收藏视图。
     句柄存 IndexedDB（结构化克隆可存句柄）；重开浏览器后 queryPermission 为 prompt，
     需用户再点一次「授权」（requestPermission 必须在点击手势里调）。
     只读：只申请 { mode: 'read' }，绝不写、删、改用户文件。 */
  var LOCAL_ROOT = '__local__';
  var HAS_FSA = typeof window.showDirectoryPicker === 'function';
  function isLocalPath(p) { return !!(p && p[0] === LOCAL_ROOT); }
  var KIND_MAP = (function () {
    var m = {};
    function add(list, label, cls, pv) {
      list.split('|').forEach(function (e) { m[e] = { label: label, cls: cls, pv: pv }; });
    }
    add('png|jpg|jpeg|gif|webp|svg|bmp|ico|avif|heic|heif|tif|tiff', '图片', 'img', 'img');
    add('mp3|flac|wav|m4a|aac|ogg|oga|opus|wma|aif|aiff', '音频', 'aud', 'aud');
    add('mp4|m4v|webm|mkv|mov|avi|wmv|flv|3gp|ts', '视频', 'vid', 'vid');
    add('pdf', 'PDF', 'pdf', 'pdf');
    add('txt|md|markdown|mdx|log|json|jsonl|yaml|yml|toml|ini|cfg|conf|env|csv|tsv|xml|srt|ass|vtt|gitignore|editorconfig', '文本', 'txt', 'txt');
    add('js|mjs|cjs|ts|tsx|jsx|vue|svelte|css|scss|less|html|htm|py|rb|go|rs|java|kt|c|h|cpp|hpp|cs|php|sh|bash|zsh|ps1|bat|cmd|sql|lua|r|swift|dart', '代码', 'txt', 'txt');
    add('zip|rar|7z|tar|gz|bz2|xz|iso', '压缩包', 'zip', '');
    add('doc|docx|ppt|pptx|xls|xlsx|wps|et|dps|rtf|epub', '文档', 'doc', '');
    add('exe|msi|apk|dmg|deb|pkg|appimage|lnk', '应用', 'app', '');
    add('ttf|otf|woff|woff2', '字体', 'font', '');
    return m;
  })();
  function extOf(name) { var m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; }
  function kindOf(name, isDir) {
    if (isDir) return { label: '文件夹', cls: 'dir', pv: '' };
    return KIND_MAP[extOf(name)] || { label: '文件', cls: 'file', pv: '' };
  }
  function fmtSize(n) {
    if (n == null) return '--';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }
  function fmtTime(ms) {
    if (!ms) return '--';
    var d = new Date(ms), p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  /* 文本解码：UTF-8 严格失败时回退 GB18030（Windows 记事本老文件），再退宽松 UTF-8 */
  function decodeText(buf) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e1) {
      try { return new TextDecoder('gb18030').decode(buf); }
      catch (e2) { return new TextDecoder('utf-8').decode(buf); }
    }
  }
  // IndexedDB 只存一个键 lastDir（目录句柄）；失败一律静默，不阻断访达
  function fsIdb(mode, job) {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error('no indexedDB')); return; }
      var r = indexedDB.open('xz-finder', 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
      r.onerror = function () { rej(r.error); };
      r.onsuccess = function () {
        var db = r.result, tx, req;
        try { tx = db.transaction('kv', mode); req = job(tx.objectStore('kv')); }
        catch (e) { db.close(); rej(e); return; }
        tx.oncomplete = function () { db.close(); res(req ? req.result : undefined); };
        tx.onerror = function () { db.close(); rej(tx.error); };
        tx.onabort = function () { db.close(); rej(tx.error); };
      };
    });
  }
  function fsLoadDir() { return fsIdb('readonly', function (st) { return st.get('lastDir'); }).catch(function () { return null; }); }
  function fsSaveDir(h) { return fsIdb('readwrite', function (st) { return st.put(h, 'lastDir'); }).catch(function () {}); }
  function fsDropDir() { return fsIdb('readwrite', function (st) { return st.delete('lastDir'); }).catch(function () {}); }
  function fsPerm(h, ask) {
    if (!h) return Promise.resolve('denied');
    var fn = ask ? (h.requestPermission || h.queryPermission) : (h.queryPermission || h.requestPermission);
    if (!fn) return Promise.resolve('granted');
    try { return Promise.resolve(fn.call(h, { mode: 'read' })).catch(function () { return 'denied'; }); }
    catch (e) { return Promise.resolve('denied'); }
  }
  function headLocal() {
    return '<div class="fl-head"><span>名称</span><span>修改日期</span><span>大小</span><span>种类</span></div>';
  }
  function rowLocal(e, q) {
    if (e.kind === 'dir') {
      return '<div class="fl-row dir" data-ldir="' + escAttr(e.name) + '" title="点击进入">' +
        '<span class="nm"><span class="f-folder"></span><b>' + markHit(e.name, q) + '</b></span>' +
        '<span class="c2">--</span><span class="c3">--</span><span class="c4">文件夹</span></div>';
    }
    var k = kindOf(e.name, false);
    return '<div class="fl-row lfile" data-lfile="' + escAttr(e.name) + '" title="' + escAttr(e.name + ' · 点击预览') + '">' +
      '<span class="nm"><span class="f-doc k-' + k.cls + '"></span><b>' + markHit(e.name, q) + '</b></span>' +
      '<span class="c2">' + escHtml(fmtTime(e.mtime)) + '</span>' +
      '<span class="c3">' + escHtml(fmtSize(e.size)) + '</span>' +
      '<span class="c4">' + escHtml(k.label) + '</span></div>';
  }
  function localCrumbsHtml(path, volName) {
    var segs = path.slice(1), name = volName || '本机';
    var out = [segs.length ? '<b class="cb" data-crumb="1">' + escHtml(name) + '</b>' : '<b class="here">' + escHtml(name) + '</b>'];
    segs.forEach(function (s, i) {
      out.push(i === segs.length - 1
        ? '<b class="here">' + escHtml(s) + '</b>'
        : '<b class="cb" data-crumb="' + (i + 2) + '">' + escHtml(s) + '</b>');
    });
    return '本机 <span class="sep">›</span> ' + out.join(' <span class="sep">›</span> ');
  }
  // 从根句柄沿 segs 逐级取子目录句柄，并列出条目（文件夹置前、名称自然排序）
  function readLocalDir(root, segs) {
    var chain = Promise.resolve(root);
    (segs || []).forEach(function (s) {
      chain = chain.then(function (d) { return d.getDirectoryHandle(s); });
    });
    return chain.then(function (dir) {
      if (!dir || typeof dir.values !== 'function') return [];
      var out = [], it = dir.values(), LIMIT = 2000, over = false;
      function finish() {
        out.sort(function (a, b) {
          if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1;
          return a.name.localeCompare(b.name, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' });
        });
        out.truncated = over;
        return out;
      }
      function step() {
        return it.next().then(function (r) {
          if (r.done) return finish();
          var e = r.value;
          if (out.length >= LIMIT) { over = true; return finish(); }
          if (e.kind === 'directory') { out.push({ name: e.name, kind: 'dir' }); return step(); }
          if (typeof e.getFile !== 'function') { out.push({ name: e.name, kind: 'file', size: 0, mtime: 0 }); return step(); }
          return e.getFile().then(function (f) {
            out.push({ name: e.name, kind: 'file', size: f.size, mtime: f.lastModified });
          }, function () {
            out.push({ name: e.name, kind: 'file', size: 0, mtime: 0 });
          }).then(step);
        });
      }
      return step();
    });
  }

  var finderBar = '<div class="finder-bar">' +
    '<span class="navs"><img src="os/icons/ctl/back.svg" alt="后退" data-fl-back role="button" tabindex="0" aria-label="后退" /><img class="dis" src="os/icons/ctl/forward.svg" alt="前进" data-fl-fwd role="button" tabindex="0" aria-label="前进" /></span>' +
    '<span class="ttl">OS磁盘</span><span class="sp"></span>' +
    '<span class="seg"><span class="on" data-view-btn="list" role="button" tabindex="0" aria-label="列表视图"><img src="os/icons/ctl/view-2.svg" alt="列表" /></span><span data-view-btn="icon" role="button" tabindex="0" aria-label="图标视图"><img src="os/icons/ctl/view-1.svg" alt="图标" /></span></span>' +
    '<span class="fl-refresh" data-fl-refresh role="button" tabindex="0" aria-label="刷新当前文件夹" title="刷新"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-.6 4.5"/><path d="M20 5v6h-6"/></svg></span>' +
    /* OS磁盘工具按钮：只在磁盘（dk）与废纸篓（dt）模式显示，见 appstyles.css */
    '<span class="disk-acts" aria-label="磁盘操作">' +
      '<button class="fbtn dk" type="button" data-disk-mkdir title="新建文件夹" aria-label="新建文件夹"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.2h9A1.5 1.5 0 0 1 21 9.7v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/><path d="M12 11v5M9.5 13.5h5"/></svg></button>' +
      '<button class="fbtn dk" type="button" data-disk-mkfile title="新建文本文稿" aria-label="新建文本文稿"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V7.5z"/><path d="M14 3v4.5h4.5"/><path d="M12 11.5v5M9.5 14h5"/></svg></button>' +
      '<button class="fbtn dk" type="button" data-disk-import title="从本机导入文件…" aria-label="从本机导入文件"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17"/></svg></button>' +
      '<button class="fbtn dk dks" type="button" data-disk-rename title="重新命名（回车）" aria-label="重新命名"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>' +
      '<button class="fbtn dk dks" type="button" data-disk-export title="导出到本机" aria-label="导出到本机"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17"/></svg></button>' +
      '<button class="fbtn dk dks" type="button" data-disk-trash title="移到废纸篓（Delete）" aria-label="移到废纸篓"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13.5h9l1-13.5M10 11v6M14 11v6"/></svg></button>' +
      '<button class="fbtn dt dks" type="button" data-disk-restore title="放回原处" aria-label="放回原处"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg></button>' +
      '<button class="fbtn dt" type="button" data-disk-empty title="清倒废纸篓…" aria-label="清倒废纸篓"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13.5h9l1-13.5M10 11v6M14 11v6"/></svg></button>' +
    '</span>' +
    '<span class="fl-search-wrap"><input class="fl-search" type="text" placeholder="搜索磁盘文件…" aria-label="搜索磁盘文件" spellcheck="false" autocomplete="off" /><button class="fl-clear" type="button" aria-label="清空搜索" hidden>✕</button></span>' +
    '</div>';
  function finderHtml() {
    // 本机目录：只在支持 File System Access 的桌面 Chromium 出现，其余环境整块不渲染
    var localGroup = HAS_FSA
      ? '<p class="grp">本机</p>' +
        '<button class="it local-pick" type="button" data-local-pick title="选择一个本机文件夹（只读浏览）"><span class="f-folder"></span>选择文件夹…</button>' +
        '<div class="local-vol-slot"></div>'
      : '';
    // 位置组：系统卷在上（只读的 OS 组件目录，不受 IndexedDB 可用性影响），OS磁盘与废纸篓在下；
    // 顺序按 macOS 侧栏习惯「系统卷 → 内置盘」，默认进入的仍是 OS磁盘（node.path 初始 [DISK]）
    var hasSV = typeof window.XZSysVol !== 'undefined';
    var hasFS = typeof window.XZFS !== 'undefined';
    var posGroup = (hasSV || hasFS)
      ? '<p class="grp">位置</p>' +
        (hasSV
          ? '<button class="it sysvol-open" type="button" data-sysvol-open title="系统卷（只读）：查看系统组件与系统保护白名单"><span class="f-disk"></span>系统卷</button>'
          : '') +
        (hasFS
          ? '<button class="it disk-open" type="button" data-disk-open title="OS磁盘（挂在浏览器里的内置盘，刷新不丢）"><span class="f-disk"></span>OS磁盘</button>' +
            '<button class="it disk-open" type="button" data-disk-trash-open title="废纸篓（可放回原处）"><span class="f-trash"></span>废纸篓</button>'
          : '')
      : '';
    return '<div class="finder">' +
      '<nav class="finder-side">' +
      posGroup +
      localGroup +
      '</nav>' +
      '<div class="finder-list"></div>' +
      '</div>' +
      '<div class="finder-crumbs"></div>' +
      '<p class="finder-status"><span class="doc-count">0</span><span class="doc-hint"> 个项目</span></p>';
  }

  /* ---------- Safari · 浏览器（固定标签 + 实体案例集 + 自由标签） ---------- */
  /* 两个案例集是实体页（os/case-sites/claude-fable.html / claude-design.html），
     Safari 内用 iframe 加载 —— 地址栏显示真实路径，分享键 / 新窗口都能单独打开 */
  var FX_URLS = { fable: 'os/case-sites/claude-fable.html', design: 'os/case-sites/claude-design.html' };
  /* 地址栏初始值随窗口类型变：主窗口停在 Fable 案例集，新窗口留空 */
  function webBarHtml(initial) {
    return '<div class="web-bar">' +
      '<span class="navs"><img src="os/icons/ctl/back.svg" alt="后退" /><img class="dis" src="os/icons/ctl/forward.svg" alt="前进" /></span>' +
      '<input class="web-url" id="fx-url" type="text" value="' + escAttr(initial || '') + '" placeholder="输入网址或搜索词，回车打开" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="地址栏：输入网址或搜索词" />' +
      '<span class="acts"><span class="web-share"><img src="os/icons/ctl/web-share.svg" alt="分享" data-web-share role="button" tabindex="0" aria-label="在新标签页打开当前网址" /><span class="web-tip" role="tooltip">在新标签页打开当前网址</span></span><img src="os/icons/ctl/web-add.svg" alt="新建标签页" data-web-add role="button" tabindex="0" /><span class="web-new-win"><img src="os/icons/ctl/web-tabs.svg" alt="新建窗口" data-web-new-win role="button" tabindex="0" aria-label="新建 Safari 窗口" /><span class="web-tip" role="tooltip">新窗口</span></span></span></div>';
  }
  var webBar = webBarHtml(FX_URLS.fable);
  /* 内嵌单页（主页 / IP 检测 / 案例集）：先占位，点开才挂 iframe，不点不请求 */
  var IP_ICON = '<svg class="fav" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5.6c0 4.3-2.9 7.9-7 9.4-4.1-1.5-7-5.1-7-9.4V6l7-3Z"/><path d="m9 12 2 2 4-4.5"/></svg>';
  function lazyPane(key, src, active, title) {
    return '<div class="web-pane lazy-pane" data-pane-key="' + key + '" data-src="' + escAttr(src) + '"' +
      ' data-title="' + escAttr(title) + '"' + (active ? '' : ' style="display:none"') + '></div>';
  }
  /* 案例集用 data-pane（fx 标签按这个键选 pane），懒加载方式与主页一致 */
  function csPane(key, src, title) {
    return '<div class="web-pane lazy-pane" data-pane="' + key + '" data-src="' + escAttr(src) + '"' +
      ' data-title="' + escAttr(title) + '" style="display:none"></div>';
  }
  function browserHtml() {
    return '<div class="web-tabbar">' +
      '<div class="web-tabs-scroll">' +
      '<button class="web-tab on" data-tab="site"><img class="fav" src="site/assets/apple-ico.png" alt="" /><span class="tab-title">安杰主页</span><span class="tab-close" role="button" aria-label="关闭标签" title="关闭标签">×</span></button>' +
      '<button class="web-tab" data-fx="fable"><img class="fav" src="os/icons/claude.svg" alt="" /><span class="tab-title">Claude Fable</span><span class="tab-close" role="button" aria-label="关闭标签" title="关闭标签">×</span></button>' +
      '<button class="web-tab" data-fx="design"><img class="fav" src="os/icons/claude.svg" alt="" /><span class="tab-title">Claude Design</span><span class="tab-close" role="button" aria-label="关闭标签" title="关闭标签">×</span></button>' +
      '</div>' +
      '<button class="web-tab web-tab-pin" data-tab="ip" type="button" title="IP 检测 · 出口 IP 与分流状态">' + IP_ICON + 'IP检测</button>' +
      '</div>' +
      '<div class="web-page">' +
      lazyPane('site', '/site/', true, '安杰主页') +
      lazyPane('ip', '/safeip/', false, 'IP 检测') +
      csPane('fable', FX_URLS.fable, 'Claude Fable') + csPane('design', FX_URLS.design, 'Claude Design') +
      '</div>';
  }
  /* 新窗口（右上那枚叠窗键）：干净的一张空白标签页，不重复三枚固定标签；
     IP 检测 pin 是工具栏常驻件，照旧保留 */
  function freshBrowserHtml() {
    return '<div class="web-tabbar">' +
      '<div class="web-tabs-scroll"></div>' +
      '<button class="web-tab web-tab-pin" data-tab="ip" type="button" title="IP 检测 · 出口 IP 与分流状态">' + IP_ICON + 'IP检测</button>' +
      '</div>' +
      '<div class="web-page"></div>';
  }

  /* ---------- 通讯录（2026-12-29：我的名片可编辑 + 通讯录可增删改） ----------
     数据与头像由 os/contacts.js（window.XZContacts）统一保管，桌面 / 手机同源同一份；
     桌面：本人卡永远排第一位、带「本人」徽标；其余联系人按存储顺序。
     顶栏「编辑」「＋」为真按钮：编辑当前名片 / 新增联系人（窗内弹层表单，头像随保存一起提交）。 */
  var CT_AV_EMPTY = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#9aa3b8"/>' +
    '<circle cx="48" cy="38" r="17" fill="#fff" opacity=".92"/><path d="M17 84c4-17 16-25 31-25s27 8 31 25z" fill="#fff" opacity=".92"/></svg>');
  var ctBar = '<div class="ct-bar"><span class="sp"></span>' +
    '<button type="button" class="pill" data-ct-edit>编辑</button>' +
    '<button type="button" class="pill" data-ct-add>＋</button></div>';

  /* ---------- 终端 · 可交互命令行 ---------- */
  // 品牌名 / 终端用户名：全部跟「我的名片」英文名走（空回退 Aunger / aunger），2026-12-29
  function tBrand() { return (window.XZContacts && window.XZContacts.brand) ? window.XZContacts.brand() : 'Aunger'; }
  function tUser() { return (window.XZContacts && window.XZContacts.brandLower) ? window.XZContacts.brandLower() : 'aunger'; }
  function tUserRe() { return new RegExp('^(?:aunger|' + tUser().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s+--?'); }
  function termTitle() { return tUser() + ' —— -zsh —— 80×24'; }
  function termHtml() {
    var U = termEsc(tUser()), B = termEsc(tBrand());
    return '<div class="term-body">' +
      '<div class="term-out">' +
      '<p class="ln"><span class="prompt">' + U + '@os</span> <span class="dim">~</span> $ <span class="cmd" data-tb-cmd>' + U + ' --about</span></p>' +
      '<p class="term-logo" data-tb-logo>██ ' + B + ' OS ██  v2026.06</p>' +
      '<p class="ln">定位      <span class="hl" data-tb-pos>' + B + ' 的个人主页</span></p>' +
      '<p class="ln">理念      更多内容，欢迎探索。</p>' +
      '<p class="ln">          分享与记录，<span class="hl">都在其中</span>。</p>' +
      '<p class="ln">&nbsp;</p>' +
      '<p class="ln"><span class="dim"># help 看命令 · ↑↓ 翻历史 · Tab 补全 · 彩蛋自己找</span></p>' +
      '</div>' +
      '<p class="ln term-inline"><span class="prompt">' + U + '@os</span>&nbsp;<span class="dim">~</span>&nbsp;$&nbsp;<input class="term-in" type="text" autocomplete="off" spellcheck="false" aria-label="终端输入" /></p>' +
      '</div>';
  }
  // 英文名改了（或窗口重开）：把已开终端里的提示符 / 标题 / 开机横幅换成新名字；历史输出不追溯
  function refreshTermChrome(el) {
    var U = tUser(), B = tBrand();
    var ps = el.querySelectorAll('.term-body .prompt'), i;
    for (i = 0; i < ps.length; i++) ps[i].textContent = U + '@os';
    var lg = el.querySelector('[data-tb-logo]'); if (lg) lg.textContent = '██ ' + B + ' OS ██  v2026.06';
    var pos = el.querySelector('[data-tb-pos]'); if (pos) pos.textContent = B + ' 的个人主页';
    var cmd = el.querySelector('[data-tb-cmd]'); if (cmd) cmd.textContent = U + ' --about';
    var ttl = el.querySelector('.win-title'); if (ttl) ttl.textContent = termTitle();
  }

  function termEsc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // OS磁盘只读命令数据（异步，零外链）
  function termFs() { return window.XZFS || null; }

  // 打字机：逐行吐出，默认 26ms/行
  function termPrint(out, lines, speed, scroller) {
    speed = (speed == null) ? 26 : speed;
    var i = 0;
    function step() {
      if (i >= lines.length) return;
      var p = document.createElement('p');
      p.className = 'ln';
      p.innerHTML = lines[i++];
      out.appendChild(p);
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
      if (speed > 0) setTimeout(step, speed); else step();
    }
    step();
  }

  // 终端彩蛋的全屏特效层：挂在 body 上、fixed 铺满，盖过窗口 / Dock / 菜单栏
  function fxOverlay(cls, html) {
    var d = document.createElement('div');
    d.className = 'os-fx ' + cls;
    if (html) d.innerHTML = html;
    document.body.appendChild(d);
    return d;
  }

  // 数字雨：整屏铺满 / 限帧 ~24fps / 6 秒自动收 / 任意键或点击停 / 尊重减少动态效果
  function termMatrix(ctx) {
    if (ctx.reduce) {
      termPrint(ctx.out, ['<span class="dim">（系统已开启「减少动态效果」，数字雨改为静态呈现）</span>', '<span class="ok">01 10 11 00 10 01 11 00 01 10</span>'], 26, ctx.body);
      return;
    }
    var box = fxOverlay('os-fx-matrix', '<div class="os-fx-hint">matrix · 按任意键或点击退出 · 6 秒后自动结束</div>');
    var cv = document.createElement('canvas');
    box.insertBefore(cv, box.firstChild);
    var g = cv.getContext('2d');
    var W = window.innerWidth, H = window.innerHeight;
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, Math.floor(W * dpr));
    cv.height = Math.max(1, Math.floor(H * dpr));
    g.scale(dpr, dpr);
    var font = 16, cols = Math.max(1, Math.floor(W / font));
    var rows = Math.max(1, Math.ceil(H / font));
    var drops = [], chars = 'アイウエオカキクケコサシスセソタチツテト01<>/$#*';
    // 满屏初始分布：一启动就看得见（旧版从窗口上方 40 行起步，前 1 秒几乎空白）
    for (var i = 0; i < cols; i++) drops[i] = Math.random() * rows;
    var last = 0, raf = 0, start = Date.now(), stopped = false, armed = false;
    // 1 秒宽限期：避免敲完 matrix 回车后手搭键盘误触、立刻停掉
    var armTimer = setTimeout(function () { armed = true; }, 1000);
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < 42) return;
      last = t;
      g.fillStyle = 'rgba(5,4,10,0.16)';
      g.fillRect(0, 0, W, H);
      g.font = 'bold ' + font + 'px monospace';
      for (var i = 0; i < cols; i++) {
        var ch = chars.charAt(Math.floor(Math.random() * chars.length));
        var y = drops[i] * font;
        g.fillStyle = Math.random() > 0.94 ? '#eafff2' : '#5dff9a';
        g.fillText(ch, i * font, y);
        if (y > H && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.6;
      }
      if (Date.now() - start > 6000) stop();
    }
    function onKey(e) {
      if (!armed) return;
      e.preventDefault();
      e.stopPropagation();
      stop();
    }
    function stop() {
      if (stopped || !armed) return;
      stopped = true;
      clearTimeout(armTimer);
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey, true);
      box.removeEventListener('click', stop);
      box.classList.add('out');
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 240);
    }
    document.addEventListener('keydown', onKey, true);
    box.addEventListener('click', stop);
    raf = requestAnimationFrame(frame);
  }

  // 关机彩蛋：整屏黑幕 + 转圈，盖住桌面 / 窗口 / Dock；任意键、点击或 5 秒自动唤醒
  function termShutdown(ctx) {
    var ov = fxOverlay('os-fx-veil', '<div class="ts-inner"><div class="ts-spinner"></div><p>正在关机…</p></div><div class="os-fx-hint ts-hint">别慌，这是个彩蛋 · 按任意键或点击唤醒</div>');
    var done = false, timer = setTimeout(wake, 5000);
    function wake() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey, true);
      ov.removeEventListener('click', wake);
      ov.classList.add('out');
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 320);
    }
    function onKey(e) {
      e.preventDefault();
      e.stopPropagation();
      wake();
    }
    // 延后一拍再挂键盘：免得触发 exit 的那次回车把黑幕直接打醒
    setTimeout(function () { if (!done) document.addEventListener('keydown', onKey, true); }, 0);
    ov.addEventListener('click', wake);
  }

  var NEO = [
    '      █████╗ ██████╗ ██╗   ██╗',
    '     ██╔══██╗██╔══██╗██║   ██║',
    '     ███████║██████╔╝██║   ██║',
    '     ██╔══██║██╔══██╗██║   ██║',
    '     ██║  ██║██████╔╝╚██████╔╝',
    '     ╚═╝  ╚═╝╚═════╝  ╚═════╝ '
  ];

  var TERM_CMDS = {
    help: [
      '<span class="hl">可用命令</span>  <span class="dim">↑↓ 历史 · Tab 补全 · clear 清屏</span>',
      '  <span class="ok">磁盘</span>  ls 列当前目录 · cd 目录名（.. 返回）· find 关键词 · open 序号',
      '  <span class="ok">信息</span>  about · stats · roadmap · whoami · date · uname · echo',
      '  <span class="ok">趣味</span>  neofetch · matrix · theme [light|dark] · sudo · konami · exit',
      '  <span class="ok">打开</span>  team 通讯录 · docs 访达 · cases Safari'
    ],
    roadmap: ['[1] 访达回归文件管理 — OS磁盘 读写、备份与还原', '[2] 小游戏与桌面体验持续打磨']
  };
  // about 走实时拼接（英文名改了也跟着变）
  function termAbout() {
    return ['定位      <span class="hl">' + termEsc(tBrand()) + ' 的个人主页</span>', '理念      更多内容，欢迎探索。分享与记录，<span class="hl">都在其中</span>。', '<span class="dim"># 只要敢突破，就是了不起。</span>'];
  }

  // Tab 补全候选
  var TERM_ORDER = ['help','about','stats','roadmap','ls','cd','find','open','reveal','whoami','date','uname','echo','neofetch','matrix','theme','sudo','konami','exit','team','docs','cases','clear'];

  function termRun(v, out, ctx) {
    var raw = String(v).trim();
    var cmd = raw.toLowerCase().replace(tUserRe(), '');
    var sp = cmd.indexOf(' ');
    var name = sp > -1 ? cmd.slice(0, sp) : cmd;
    var arg = sp > -1 ? cmd.slice(sp + 1).trim() : '';
    var lines;
    var T = function (arr) { termPrint(out, arr, 26, ctx.body); };
    var F = termFs();
    function needFs() {
      if (!F) { T(['<span class="dim">OS磁盘不可用。</span>']); return false; }
      return true;
    }

    if (name === 'clear' || name === 'cls') { out.innerHTML = ''; return; }
    if (name === 'about') { lines = termAbout(); }
    else if (TERM_CMDS[name]) { lines = TERM_CMDS[name]; }
    else if (name === 'stats' || name === 'neofetch') {
      if (!needFs()) return;
      F.ready().then(function () { return Promise.all([F.usage(), F.list('disk'), F.list('trash')]); })
        .then(function (r) {
          var u = r[0], dirN = r[1].filter(function (m) { return m.kind === 'dir'; }).length, fileN = r[1].filter(function (m) { return m.kind === 'file'; }).length;
          T(name === 'neofetch'
            ? NEO.map(function (l) { return '<span class="accent">' + l + '</span>'; }).concat([
                '', '<span class="hl">' + termEsc(tUser()) + '@os</span><span class="dim"> -----------------</span>',
                'OS      <span class="hl">' + termEsc(tBrand()) + ' OS v2026.06</span>',
                'Disk    <span class="ok">' + termEsc(fmtSize(u.bytes)) + '</span> / ' + termEsc(fmtSize(u.quota)),
                'Theme   <span class="ok">' + (ctx.el.classList.contains('term-light') ? 'light' : 'dark') + '</span>'
              ])
            : [
                '<span class="ok">✓</span> OS磁盘已用      <span class="hl">' + termEsc(fmtSize(u.bytes)) + '</span> / ' + termEsc(fmtSize(u.quota)),
                '<span class="ok">✓</span> 根目录          <span class="hl">' + (dirN + fileN) + '</span> 项（' + dirN + ' 目录 · ' + fileN + ' 文件）',
                '<span class="ok">✓</span> 废纸篓          <span class="hl">' + r[2].length + '</span> 项'
              ]);
        }).catch(function () { T(['<span class="dim">读取 OS磁盘失败。</span>']); });
      return;
    }
    else if (name === 'whoami') { lines = ['<span class="hl">' + termEsc(tUser()) + '</span> — 本站主人，爱折腾、爱分享的一个人。']; }
    else if (name === 'date') { lines = [new Date().toLocaleString('zh-CN', { hour12: false })]; }
    else if (name === 'uname') { lines = ['Darwin ' + termEsc(tBrand()) + 'OS 26.0.0 root:xnu-0~1/RELEASE_ARM64 · 一台跑在浏览器里的"电脑"']; }
    else if (name === 'echo') { lines = [termEsc(arg)]; }
    else if (name === 'ls') {
      if (!needFs()) return;
      var cur = ctx.state.dir || 'disk';
      F.ready().then(function () { return Promise.all([F.get(cur), F.list(cur)]); })
        .then(function (r) {
          var here = r[0], items = r[1];
          if (!here || here.kind !== 'dir') { ctx.state.dir = 'disk'; return F.list('disk').then(function (root) { T(['<span class="dim">OS磁盘 · ' + root.length + ' 项：</span>'].concat(root.map(function (m) { return '  <span class="hl">' + termEsc(m.name) + (m.kind === 'dir' ? '/' : '') + '</span>'; }))); }); }
          var lsLines = ['<span class="dim">' + termEsc(here.name || 'OS磁盘') + ' · ' + items.length + ' 项：</span>'];
          items.forEach(function (m) {
            lsLines.push('  <span class="hl' + (m.kind === 'dir' ? '' : ' dim') + '">' + termEsc(m.name) + (m.kind === 'dir' ? '/' : '') + '</span>' +
              (m.kind === 'file' ? '  <span class="dim">' + termEsc(fmtSize(m.size)) + '</span>' : ''));
          });
          lsLines.push('<span class="dim">→ cd 目录名 · find 关键词 搜索 · open 序号 在访达定位</span>');
          T(lsLines);
        }).catch(function () { T(['<span class="dim">读取目录失败。</span>']); });
      return;
    }
    else if (name === 'cd') {
      if (!needFs()) return;
      if (!arg || arg === '/' || arg === '~') { ctx.state.dir = 'disk'; lines = ['已回到 <span class="hl">OS磁盘</span> 根目录']; }
      else if (arg === '..') {
        var c0 = ctx.state.dir || 'disk';
        F.trail(c0).then(function (tr) {
          var up = tr.length > 1 ? tr[tr.length - 2] : { id: 'disk', name: 'OS磁盘' };
          ctx.state.dir = up.id;
          T(['当前目录 → <span class="hl">' + termEsc(up.name) + '</span>']);
        }).catch(function () { T(['<span class="dim">返回上级失败。</span>']); });
        return;
      } else {
        F.ready().then(function () { return F.list(ctx.state.dir || 'disk'); }).then(function (items) {
          var hit = null, low = arg.toLowerCase();
          items.forEach(function (m) { if (!hit && m.kind === 'dir' && m.name.toLowerCase().indexOf(low) > -1) hit = m; });
          if (!hit) return ['<span class="dim">当前目录没有「' + termEsc(arg) + '」这个文件夹。</span>'];
          ctx.state.dir = hit.id;
          return ['已进入 <span class="hl">' + termEsc(hit.name) + '</span> …'];
        }).then(T).catch(function () { T(['<span class="dim">进入目录失败。</span>']); });
        return;
      }
    }
    else if (name === 'find') {
      if (!arg) lines = ['用法：<span class="hl">find 关键词</span> · 例：find 笔记'];
      else if (needFs()) {
        F.search(arg).then(function (hits) {
          hits = (hits || []).slice(0, 8);
          ctx.state.lastFind = hits;
          if (!hits.length) return ['<span class="dim">没找到「' + termEsc(arg) + '」。换个词试试。</span>'];
          var fLines = ['<span class="dim">命中 ' + hits.length + ' 项：</span>'];
          hits.forEach(function (m, i) {
            fLines.push('[' + (i + 1) + '] <span class="hl">' + termEsc(m.name) + '</span> <span class="dim">' + termEsc(m.loc) + '</span>');
          });
          fLines.push('<span class="dim">→ open 序号 在访达里定位</span>');
          return fLines;
        }).then(T).catch(function () { T(['<span class="dim">搜索失败。</span>']); });
        return;
      }
    }
    else if (name === 'open' || name === 'reveal') {
      var s1 = ctx.state.lastFind[parseInt(arg, 10) - 1];
      if (!s1) lines = ['<span class="dim">先 find 出结果，再 open 序号。</span>'];
      else if (needFs()) {
        lines = ['正在访达定位 <span class="hl">' + termEsc(s1.name) + '</span> …'];
        var p = s1.inTrash ? ['__disk__', 'trash']
          : F.trail(s1.parent === 'disk' ? 'disk' : s1.parent).then(function (tr) {
              return ['__disk__'].concat(tr.map(function (t) { return t.id; }));
            }).catch(function () { return ['__disk__']; });
        Promise.resolve(p).then(function (path) {
          setTimeout(function () { var e = window.XZApps.open('doc'); if (e && e.__reveal) e.__reveal(path, s1.id); }, 240);
        });
      }
    }
    else if (name === 'matrix') { lines = ['<span class="dim"># 数字雨启动 · 任意键或 6 秒后停止…</span>']; termMatrix(ctx); }
    else if (name === 'theme') {
      var light = arg === 'light';
      ctx.el.classList.toggle('term-light', light);
      lines = ['终端主题 → <span class="hl">' + (light ? '浅色' : '深色') + '</span>'];
    }
    else if (name === 'konami') { lines = ['<span class="hl">↑ ↑ ↓ ↓ ← → ← → B A</span>', '<span class="ok">✓ 秘籍已识破。你是个有故事的人。</span>']; }
    else if (name === 'exit' || name === 'shutdown') { termShutdown(ctx); return; }
    else if (name === 'team' || name === 'docs' || name === 'cases') {
      var mp = { team: ['通讯录', 'team'], docs: ['访达', 'doc'], cases: ['Safari', 'fx'] }[name];
      lines = ['正在打开 ' + mp[0] + '…'];
      setTimeout(function () { window.XZApps.open(mp[1]); }, 250);
    }
    else if (name === 'sudo') {
      if (/rm\s+-rf\s+\//.test(arg)) lines = ['<span class="dim">sudo: 拒绝执行。这里是个人主页，不是你的生产服务器。</span>'];
      else lines = ['<span class="dim">[sudo] ' + termEsc(tUser()) + ' 的密码：</span>', '<span class="dim">sorry, try again.</span>', '权限不足：需要管理员权限。<span class="dim">（彩蛋：试试 konami）</span>'];
    }
    else { lines = ['zsh: command not found: ' + termEsc(raw) + '<span class="dim">（试试 help）</span>']; }

    termPrint(out, lines, 26, ctx.body);
  }

  var APPS = {
    term: { title: 'aunger —— -zsh —— 80×24', klass: 'app-term', width: 600, height: 420, html: termHtml() },
    doc:  { title: '文档', klass: 'app-finder', width: 900, height: 660, html: finderHtml(), barHtml: finderBar },
    fx:   { title: 'Safari · 浏览器', klass: 'app-web', width: 980, height: 680, html: browserHtml(), barHtml: webBar },
    team: { title: '通讯录', klass: 'app-ct', width: 680, height: 640, html: '<div class="contacts" data-ct-root></div>', barHtml: ctBar },
  };

  function wire(id, el) {
    if (id === 'term') {
      var out = el.querySelector('.term-out');
      var inp = el.querySelector('.term-in');
      var body = el.querySelector('.win-body');
      var hist = [], hi = 0;
      var ctx = {
        out: out, body: body, inp: inp, el: el,
        state: { lastFind: [], dir: 'disk' },
        reduce: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      };
      // 英文名（品牌名）改了：提示符 / 标题 / 开机横幅跟着换
      refreshTermChrome(el);
      document.addEventListener('xz-contacts', function () { if (el.isConnected) refreshTermChrome(el); });
      body.addEventListener('click', function (e) {
        if (!window.getSelection().toString()) inp.focus();
      });
      inp.addEventListener('keydown', function (e) {
        // 历史上下翻阅
        if (e.key === 'ArrowUp') {
          if (!hist.length) return;
          e.preventDefault();
          hi = Math.max(0, hi - 1);
          inp.value = hist[hi];
          return;
        }
        if (e.key === 'ArrowDown') {
          if (!hist.length) return;
          e.preventDefault();
          hi = Math.min(hist.length, hi + 1);
          inp.value = hist[hi] || '';
          return;
        }
        // Tab 补全命令名
        if (e.key === 'Tab') {
          var cur = inp.value.trim().toLowerCase().replace(tUserRe(), '');
          if (!cur) return;
          e.preventDefault();
          var m = TERM_ORDER.filter(function (c) { return c.indexOf(cur) === 0; });
          if (m.length === 1) inp.value = m[0] + ' ';
          else if (m.length > 1) termPrint(out, ['<span class="dim">' + m.join('  ') + '</span>'], 0, body);
          return;
        }
        if (e.key !== 'Enter') return;
        var v = inp.value.trim();
        var echo = document.createElement('p');
        echo.className = 'ln';
        echo.innerHTML = '<span class="prompt">' + termEsc(tUser()) + '@os</span> <span class="dim">~</span> $ <span class="cmd">' + termEsc(inp.value) + '</span>';
        out.appendChild(echo);
        if (v) { hist.push(v); hi = hist.length; termRun(v, out, ctx); }
        inp.value = '';
        body.scrollTop = body.scrollHeight;
      });
      setTimeout(function () { inp.focus(); }, 400);
    }
    if (id === 'doc') {
      var listEl = el.querySelector('.finder-list');
      var crumbsEl = el.querySelector('.finder-crumbs');
      var countEl = el.querySelector('.doc-count');
      var ttlEl = el.querySelector('.finder-bar .ttl');
      var DISK = '__disk__';
      var SYS = '__sys__';   // 系统卷（只读，二期第 1 批）
      var node = { path: [DISK] };   // 二期起访达默认直接进 OS磁盘
      /* 目录历史栈：侧栏、面包屑、文件夹、终端 reveal 走的每一条路都可回退/重进 */
      var hist = { stack: [[DISK]], idx: 0 };
      /* 视图偏好（列表 / 图标）落盘记忆；搜索词只活在当前窗口，关窗即散 */
      var view = 'list';
      try { view = localStorage.getItem('xz.doc.view') === 'icon' ? 'icon' : 'list'; } catch (e) {}
      var query = '';
      /* ---- 本机目录状态（只读） ---- */
      var local = { handle: null, name: '', granted: false };
      var paintSeq = 0;   // 异步列目录的竞态令牌

      /* 文件预览器：独立可拖动/缩放的 OS 窗口（红黄绿按钮走 XZWM），不嵌在访达里。
         同一文件重复打开只把已有预览窗提到最前；关窗时统一回收 blob URL。 */
      var pvUrls = {}, pvEditKey = null, pvObserver = null;
      function pvWatch() {
        if (pvObserver) return;
        var desk = document.querySelector('.desktop');
        if (!desk) return;
        pvObserver = new MutationObserver(function (list) {
          list.forEach(function (mut) {
            Array.prototype.forEach.call(mut.removedNodes, function (n) {
              if (!n || n.nodeType !== 1 || n.dataset.app !== 'preview') return;
              var k = n.dataset.pvKey;
              if (pvUrls[k]) { try { URL.revokeObjectURL(pvUrls[k]); } catch (e) {} delete pvUrls[k]; }
              if (pvEditKey === k) pvEditKey = null;
            });
          });
        });
        pvObserver.observe(desk, { childList: true });
      }
      function pvWin(key, title, meta, width, height) {
        if (!window.XZWM) return null;
        pvWatch();
        var desk = document.querySelector('.desktop');
        var w = Math.min(width || 680, Math.max(360, (desk ? desk.clientWidth : 1024) - 40));
        var h = Math.min(height || 540, Math.max(260, (desk ? desk.clientHeight : 768) - 90));
        var ttl = escHtml(title) + (meta ? '<small class="pv-meta">' + escHtml(meta) + '</small>' : '');
        var wEl = window.XZWM.open('preview', title, '', {
          key: key, klass: 'preview-win', width: w, height: h, silent: true,
          barHtml: '<span class="win-title pv-title">' + ttl + '</span>'
        });
        if (!wEl.__pvInit) {
          wEl.__pvInit = true;
          wEl.dataset.pvKey = key;
          wEl.querySelector('.win-body').classList.add('pv-body');
        } else {
          var t = wEl.querySelector('.pv-title');
          if (t) t.innerHTML = ttl;
        }
        return wEl;
      }
      function pvSetUrl(key, file) {
        if (pvUrls[key]) { try { URL.revokeObjectURL(pvUrls[key]); } catch (e) {} }
        var u = URL.createObjectURL(file);
        pvUrls[key] = u;
        return u;
      }
      function pvSetMeta(wEl, text) { var m = wEl && wEl.querySelector('.pv-meta'); if (m) m.textContent = text; }
      function closeTopPreview() {
        var pvs = document.querySelectorAll('.window[data-app="preview"]');
        if (!pvs.length) return false;
        var top = null, tz = -1;
        pvs.forEach(function (w) { var z = parseInt(w.style.zIndex, 10) || 0; if (z > tz) { tz = z; top = w; } });
        if (top && window.XZWM) { window.XZWM.close(top.__id); return true; }
        return false;
      }
      function closePreviews() {
        document.querySelectorAll('.window[data-app="preview"]').forEach(function (w) { if (window.XZWM) window.XZWM.close(w.__id); });
        pvEditKey = null;
      }

      /* ---- OS磁盘（IndexedDB 虚拟文件系统，可读写；逻辑仿 macOS 内置盘） ----
         路径形如 ['__disk__', 'docs', ...] —— 盘根之后存子目录 id、不存名字（改名不影响路径）。
         单击选中、双击打开、回车改名、Delete 移入废纸篓；系统文件夹（桌面/文稿/下载/图片/音乐）不可改名、删除、移动。
         数据层全在 os/fs.js（window.XZFS）；刷新/重开浏览器仍在，只有抹掉磁盘或清站点数据才会消失。 */
      var FS = window.XZFS || null;
      var disk = { sel: null, renaming: null, renamingDir: false, metas: [], trailIds: [], dirKey: null };
      var diskEdit = null;       // 正在编辑的文本文件 id（关面板/切文件时作废）
      var ctxEl = null;          // 右键菜单
      var modalEl = null, modalCancel = null;   // 确认弹层
      var renLock = false;
      function isDiskPath(p) { return !!(p && p[0] === DISK); }
      function isSysPath(p) { return !!(p && p[0] === SYS); }
      function curDiskId() { var p = node.path; return p.length > 1 ? p[p.length - 1] : 'disk'; }
      function curIds() { return node.path.slice(1); }
      function metaOf(id) { for (var i = 0; i < disk.metas.length; i++) if (disk.metas[i].id === id) return disk.metas[i]; return null; }
      function selMeta() { return disk.sel ? metaOf(disk.sel) : null; }
      function nameSelEnd(name) { var d = String(name).lastIndexOf('.'); return d > 0 ? d : String(name).length; }

      /* 磁盘内轻提示（2.6 秒自动消失），与状态栏的常驻说明分开 */
      var dkToastEl = null, dkToastT = 0;
      function fsToast(text, isErr) {
        if (dkToastEl && dkToastEl.parentNode) dkToastEl.parentNode.removeChild(dkToastEl);
        dkToastEl = document.createElement('div');
        dkToastEl.className = 'dk-toast' + (isErr ? ' err' : '');
        dkToastEl.textContent = text;
        (el.querySelector('.finder') || el).appendChild(dkToastEl);
        clearTimeout(dkToastT);
        dkToastT = setTimeout(function () { if (dkToastEl && dkToastEl.parentNode) dkToastEl.parentNode.removeChild(dkToastEl); dkToastEl = null; }, 2600);
      }
      function fsErr(e) { if (e && e.name === 'AbortError') return; fsToast((e && e.message) || '操作失败', true); }

      function fsCloseModal(v) {
        if (!modalEl) return;
        if (modalEl.parentNode) modalEl.parentNode.removeChild(modalEl);
        modalEl = null;
        var fn = modalCancel; modalCancel = null;
        if (fn) fn(!!v);
      }
      /* 窗口内确认弹层（危险操作用 danger 红按钮）；返回 Promise<boolean> */
      function fsConfirm(opt) {
        return new Promise(function (resolve) {
          if (modalEl) fsCloseModal(false);
          modalEl = document.createElement('div');
          modalEl.className = 'fs-modal';
          modalEl.innerHTML = '<div class="fs-dialog" role="dialog" aria-modal="true"><b class="fs-dt">' + escHtml(opt.title) + '</b><p class="fs-dx">' + opt.html + '</p>' +
            '<div class="fs-db"><button type="button" class="fs-btn fs-cancel">取消</button><button type="button" class="fs-btn fs-ok' + (opt.danger ? ' danger' : '') + '">' + escHtml(opt.ok || '好') + '</button></div></div>';
          (el.querySelector('.finder') || el).appendChild(modalEl);
          modalCancel = resolve;
          var okb = modalEl.querySelector('.fs-ok'), cb = modalEl.querySelector('.fs-cancel');
          cb.addEventListener('click', function () { fsCloseModal(false); });
          okb.addEventListener('click', function () { fsCloseModal(true); });
          modalEl.addEventListener('click', function (e) { if (e.target === modalEl) fsCloseModal(false); });
          try { okb.focus(); } catch (e) {}
        });
      }
      function closeCtx() { if (ctxEl && ctxEl.parentNode) ctxEl.parentNode.removeChild(ctxEl); ctxEl = null; }
      function openCtx(x, y, items) {
        closeCtx();
        var list = [], idx = 0;
        items.forEach(function (it) { if (it.sep) { list.push({ sep: 1 }); } else { var o = {}; for (var k in it) o[k] = it[k]; o.i = idx++; list.push(o); } });
        ctxEl = document.createElement('div');
        ctxEl.className = 'fs-ctx';
        ctxEl.setAttribute('role', 'menu');
        ctxEl.innerHTML = list.map(function (it) {
          return it.sep ? '<span class="fs-ctx-sep"></span>'
            : '<button type="button" role="menuitem" class="fs-ctx-it' + (it.danger ? ' danger' : '') + '"' + (it.dis ? ' disabled' : '') + ' data-i="' + it.i + '">' + escHtml(it.label) + '</button>';
        }).join('');
        document.body.appendChild(ctxEl);
        var r = ctxEl.getBoundingClientRect();
        ctxEl.style.left = Math.max(4, Math.min(x, (window.innerWidth || 1200) - r.width - 6)) + 'px';
        ctxEl.style.top = Math.max(4, Math.min(y, (window.innerHeight || 800) - r.height - 6)) + 'px';
        var btns = list.filter(function (it) { return !it.sep; });
        ctxEl.addEventListener('click', function (e) {
          var b = e.target && e.target.closest ? e.target.closest('.fs-ctx-it') : null;
          if (!b || b.disabled) return;
          var it = btns[+b.getAttribute('data-i')];
          closeCtx();
          if (it && it.run) it.run();
        });
      }

      function headDisk() {
        return '<div class="fl-head"><span>名称</span><span>修改日期</span><span>大小</span><span>种类</span></div>';
      }
      function headDiskHit() {
        return '<div class="fl-head"><span>名称</span><span>位置</span><span>大小</span><span>种类</span></div>';
      }
      function diskCrumbsHtml(trail) {
        var segs = trail || [];
        var out = [segs.length ? '<b class="cb" data-dcrumb="0">OS磁盘</b>' : '<b class="here">OS磁盘</b>'];
        segs.forEach(function (t, i) {
          out.push(i === segs.length - 1 ? '<b class="here">' + escHtml(t.name) + '</b>' : '<b class="cb" data-dcrumb="' + (i + 1) + '">' + escHtml(t.name) + '</b>');
        });
        return out.join(' <span class="sep">›</span> ');
      }
      function rowDisk(m, q) {
        var isDir = m.kind === 'dir';
        var k = isDir ? { label: '文件夹', cls: 'dir' } : kindOf(m.name, false);
        var ren = disk.renaming === m.id;
        var cls = 'fl-row dk-row' + (isDir ? ' dir' : '') + (disk.sel === m.id ? ' sel' : '');
        var nameCell = ren
          ? '<input class="dk-rename" type="text" value="' + escAttr(m.name) + '" aria-label="重新命名" spellcheck="false" autocomplete="off" />'
          : '<b>' + (q ? markHit(m.name, q) : escHtml(m.name)) + '</b>';
        var ic = isDir ? '<span class="f-folder"></span>' : '<span class="f-doc k-' + k.cls + '"></span>';
        return '<div class="' + cls + '" data-did="' + escAttr(m.id) + '" data-dkind="' + (isDir ? 'dir' : 'file') + '" draggable="' + (ren || m.sys || m.parent === 'trash' ? 'false' : 'true') + '" title="' + escAttr(m.name) + '">' +
          '<span class="nm">' + ic + nameCell + '</span>' +
          '<span class="c2">' + escHtml(fmtTime(m.mtime)) + '</span>' +
          '<span class="c3">' + (isDir ? '--' : escHtml(fmtSize(m.size))) + '</span>' +
          '<span class="c4">' + escHtml(k.label) + '</span></div>';
      }
      function syncDiskActs() {
        var m = selMeta();
        var has = !!m, inTrash = !!m && m.parent === 'trash';
        var sys = !!(m && m.sys);
        function en(sel, on) { el.querySelectorAll('.disk-acts ' + sel).forEach(function (b) { b.disabled = !on; }); }
        en('[data-disk-rename]', has && !sys && !inTrash);
        en('[data-disk-trash]', has && !sys && !inTrash);
        en('[data-disk-export]', has && m.kind === 'file');
        en('[data-disk-restore]', has && inTrash);
        en('[data-disk-empty]', true);
      }
      /* 系统卷（2026-12-25 二期第 1 批）：只读浏览系统组件目录与白名单状态；卸载/还原在 系统设置 ▸ 系统卷 */
      function paintSys() {
        var SV = window.XZSysVol;
        el.setAttribute('data-fsmode', '');
        renderVol();
        var sb = el.querySelector('[data-sysvol-open]'); if (sb) sb.classList.add('on');
        var dsk0 = el.querySelector('[data-disk-open]'); if (dsk0) dsk0.classList.remove('on');
        var trs0 = el.querySelector('[data-disk-trash-open]'); if (trs0) trs0.classList.remove('on');
        var q = query;
        crumbsEl.innerHTML = q
          ? '系统卷 <span class="sep">›</span> 搜索 <b class="here">' + escHtml(q) + '</b>'
          : '<b class="here">系统卷</b>';
        if (ttlEl) ttlEl.textContent = q ? '搜索' : '系统卷';
        listEl.classList.remove('local');
        listEl.classList.toggle('view-icon', view === 'icon');
        var items = SV ? SV.list('desktop') : [];
        if (q) {
          var kw = q.toLowerCase();
          items = items.filter(function (it) { return (it.name + ' ' + it.catName + ' ' + it.key).toLowerCase().indexOf(kw) > -1; });
        }
        var html = '<div class="fl-head"><span>名称</span><span>类别</span><span>状态</span><span>说明</span></div>';
        if (!SV) html += '<p class="fl-empty">系统卷模块尚未就绪</p>';
        else if (!items.length) html += '<p class="fl-empty">没有找到「' + escHtml(q || '') + '」相关的组件</p>';
        else html += items.map(function (it) {
          var state = it.prot ? '系统保护' : (it.off ? '已卸载' : '已安装');
          var note = it.prot ? '不可卸载' : (it.off ? '已卸载，可重装' : '可卸载');
          return '<div class="fl-row sys-row" data-sk="' + escAttr(it.key) + '" title="' + escAttr(it.name + ' · ' + state) + '">' +
            '<span class="nm"><span class="f-doc k-txt"></span><b>' + (q ? markHit(it.name, q) : escHtml(it.name)) + '</b></span>' +
            '<span class="c2">' + escHtml(it.catName) + '</span>' +
            '<span class="c3">' + escHtml(state) + '</span>' +
            '<span class="c4">' + escHtml(note) + '</span></div>';
        }).join('');
        listEl.innerHTML = html;
        listEl.scrollTop = 0;
        var st = SV ? SV.stats('desktop') : null;
        setStatus(items.length, ' 个系统组件' + (st ? (' · 受保护 ' + st.prot + ' · 可卸载 ' + st.removable + ' · 已卸载 ' + st.off) : '') + ' · 只读，卸载与还原请到 系统设置 ▸ 系统卷');
        syncNav();
      }
      function paintDisk() {
        if (!FS) {
          el.setAttribute('data-fsmode', '');
          crumbsEl.innerHTML = diskCrumbsHtml([]);
          if (ttlEl) ttlEl.textContent = 'OS磁盘';
          listEl.innerHTML = '<p class="fl-empty">此浏览器不支持本地存储（IndexedDB），无法使用 OS磁盘</p>';
          setStatus(0, '');
          syncNav();
          return;
        }
        var mySeq = ++paintSeq;
        var curId = curDiskId();
        var trashMode = curId === 'trash';
        if (disk.dirKey !== node.path.join('|')) {
          disk.dirKey = node.path.join('|');
          disk.sel = null;
          disk.renaming = null;
        }
        el.setAttribute('data-fsmode', trashMode ? 'trash' : 'disk');
        renderVol();
        var svb = el.querySelector('[data-sysvol-open]'); if (svb) svb.classList.remove('on');
        var dsk = el.querySelector('[data-disk-open]'); if (dsk) dsk.classList.toggle('on', !trashMode);
        var trs = el.querySelector('[data-disk-trash-open]'); if (trs) trs.classList.toggle('on', trashMode);
        if (query) {
          FS.search(query).then(function (hits) {
            if (mySeq !== paintSeq || !isDiskPath(node.path) || !listEl.isConnected) return;
            paintDiskHits(mySeq, trashMode, hits);
          }).catch(function (err) { if (mySeq === paintSeq) fsErr(err); });
          return;
        }
        Promise.all([FS.trail(curId), FS.list(curId)]).then(function (res) {
          if (mySeq !== paintSeq || !isDiskPath(node.path) || !listEl.isConnected) return;
          var trail = res[0], items = res[1];
          disk.metas = items;
          disk.trailIds = trail.map(function (t) { return t.id; });
          crumbsEl.innerHTML = diskCrumbsHtml(trail);
          var curName = trashMode ? '废纸篓' : (trail.length ? trail[trail.length - 1].name : 'OS磁盘');
          if (ttlEl) ttlEl.textContent = curName;
          listEl.classList.toggle('view-icon', view === 'icon');
          listEl.classList.remove('local');
          var html = headDisk();
          if (!items.length) html += '<p class="fl-empty">' + (trashMode ? '废纸篓是空的' : '这个文件夹是空的') + '</p>';
          else html += items.map(function (m) { return rowDisk(m, ''); }).join('');
          listEl.innerHTML = html;
          listEl.scrollTop = 0;
          setStatus(items.length, trashMode
            ? ' 个项目 · 单击选中，双击预览 · 选中后可「放回原处」或清倒废纸篓'
            : ' 个项目 · 单击选中、双击打开 · 回车改名，Delete 移入废纸篓 · 右键更多');
          var rin = listEl.querySelector('.dk-rename');
          if (rin) {
            rin.focus();
            try { rin.setSelectionRange(0, disk.renamingDir ? rin.value.length : nameSelEnd(rin.value)); } catch (e) {}
          }
          syncDiskActs();
          syncNav();
          FS.usage().then(function (u) {
            if (mySeq !== paintSeq || !isDiskPath(node.path) || !listEl.isConnected) return;
            var hintEl = el.querySelector('.doc-hint');
            if (hintEl && u) hintEl.textContent += ' · 已用 ' + fmtSize(u.bytes) + (u.quota ? ' / ' + Math.round(u.quota / 1048576) + ' MB' : '') + '（虚拟盘软上限，单文件 ≤ 64 MB）';
          }).catch(function () {});
        }).catch(function (err) {
          if (mySeq !== paintSeq || !isDiskPath(node.path) || !listEl.isConnected) return;
          fsErr(err);
          listEl.innerHTML = headDisk() + '<p class="fl-empty">读取失败：' + escHtml((err && err.message) || '未知错误') + '</p>';
          setStatus(0, '');
        });
      }
      function paintDiskHits(mySeq, trashMode, hits) {
        if (mySeq !== paintSeq || !isDiskPath(node.path) || !listEl.isConnected) return;
        hits = hits.filter(function (h) { return trashMode ? h.inTrash : !h.inTrash; });
        disk.metas = hits;
        disk.renaming = null;
        crumbsEl.innerHTML = '搜索 <span class="sep">›</span> <b class="here">' + escHtml(query) + '</b>';
        if (ttlEl) ttlEl.textContent = '搜索';
        listEl.classList.toggle('view-icon', view === 'icon');
        var q = query;
        var html = headDiskHit();
        if (!hits.length) html += '<p class="fl-empty">没有找到「' + escHtml(q) + '」相关的项目</p>';
        else html += hits.map(function (m) {
          var isDir = m.kind === 'dir';
          var k = isDir ? { label: '文件夹' } : kindOf(m.name, false);
          return '<div class="fl-row dk-row' + (isDir ? ' dir' : '') + (disk.sel === m.id ? ' sel' : '') + '" data-did="' + escAttr(m.id) + '" data-dkind="' + (isDir ? 'dir' : 'file') + '" data-dhit="1" title="' + escAttr(m.loc + ' / ' + m.name) + '">' +
            '<span class="nm">' + (isDir ? '<span class="f-folder"></span>' : '<span class="f-doc k-' + k.cls + '"></span>') + '<b>' + markHit(m.name, q) + '</b></span>' +
            '<span class="c2">' + escHtml(m.loc) + '</span>' +
            '<span class="c3">' + (isDir ? '--' : escHtml(fmtSize(m.size))) + '</span>' +
            '<span class="c4">' + escHtml(k.label) + '</span></div>';
        }).join('');
        listEl.innerHTML = html;
        listEl.scrollTop = 0;
        setStatus(hits.length, hits.length ? ' 条结果 · 双击打开，Esc 退出搜索' : ' 条结果 · 换个词试试');
        syncDiskActs();
        syncNav();
      }
      function selectDisk(id) {
        if (disk.sel === id) return;
        disk.sel = id;
        listEl.querySelectorAll('.dk-row').forEach(function (r) { r.classList.toggle('sel', r.getAttribute('data-did') === id); });
        syncDiskActs();
      }
      function startRename(m) {
        if (!m || m.sys || m.parent === 'trash') return;
        disk.sel = m.id; disk.renaming = m.id; disk.renamingDir = m.kind === 'dir';
        paint();
      }
      function commitRename(input, cancel) {
        if (renLock) return;
        var id = disk.renaming;
        if (!id) return;
        if (cancel) { disk.renaming = null; paint(); return; }
        if (input && input.value === ((metaOf(id) || {}).name || '')) { disk.renaming = null; paint(); return; }
        renLock = true;
        disk.renaming = null;
        FS.rename(id, input ? input.value : '').then(function (m) {
          renLock = false; disk.sel = m.id; paint(); fsToast('已重新命名为「' + m.name + '」');
        }).catch(function (e) {
          renLock = false; paint(); fsErr(e);
        });
      }
      function openDiskItem(m) {
        if (!m || !FS) return;
        if (m.kind === 'dir') {
          if (m.parent === 'trash' || m.inTrash) { fsToast('「' + m.name + '」在废纸篓里，先放回原处再打开'); return; }
          FS.trail(m.id).then(function (t) { enter([DISK].concat(t.map(function (x) { return x.id; }))); }).catch(fsErr);
        } else {
          disk.sel = m.id;
          listEl.querySelectorAll('.dk-row').forEach(function (r) { r.classList.toggle('sel', r.getAttribute('data-did') === m.id); });
          syncDiskActs();
          openDiskFile(m);
        }
      }
      /* 点磁盘文件：弹出独立预览窗（图/音/视/PDF/文本），文本可编辑保存（Ctrl/⌘+S） */
      function openDiskFile(m, startEdit) {
        if (!FS) return;
        var k = kindOf(m.name, false);
        FS.blob(m.id).then(function (file) {
          var pKey = 'preview:disk:' + m.id;
          var meta = k.label + ' · ' + escHtml(fmtSize(file.size)) + ' · ' + escHtml(fmtTime(m.mtime));
          var wEl = pvWin(pKey, m.name, meta, k.pv === 'img' ? 620 : 680, k.pv === 'txt' ? 560 : 540);
          if (!wEl) return;
          var body = wEl.querySelector('.win-body');
          pvEditKey = null;
          if (k.pv === 'img') {
            var u = pvSetUrl(pKey, file);
            body.innerHTML = '<div class="lv-media"><img src="' + u + '" alt="' + escAttr(m.name) + '"></div>';
          } else if (k.pv === 'aud') {
            var u = pvSetUrl(pKey, file);
            body.innerHTML = '<div class="lv-media"><div class="lv-aud"><div class="lv-aud-ic">♪</div><b>' + escHtml(m.name) + '</b>' +
              '<span>' + escHtml(fmtSize(file.size)) + ' · ' + escHtml(k.label) + '</span>' +
              '<audio class="lv-audio" controls src="' + u + '"></audio></div></div>';
          } else if (k.pv === 'vid') {
            var u = pvSetUrl(pKey, file);
            body.innerHTML = '<div class="lv-media"><video class="lv-video" controls src="' + u + '" title="' + escAttr(m.name) + '"></video></div>';
          } else if (k.pv === 'pdf') {
            var u = pvSetUrl(pKey, file);
            body.innerHTML = '<div class="lv-media"><iframe class="lv-pdf" title="' + escAttr(m.name) + '" src="' + u + '"></iframe></div>';
          } else if (k.pv === 'txt') {
            var LIMIT = 512 * 1024, over = file.size > LIMIT, curText = '', dirty = false, canEdit = !over;
            body.innerHTML = '<div class="pv-acts">' +
              '<button class="dv-btn dv-edit" type="button" hidden>编辑</button>' +
              '<button class="dv-btn dv-save" type="button" hidden>保存</button>' +
              '<button class="dv-btn dv-cancel2" type="button" hidden>取消</button></div>' +
              '<div class="pv-content"><div class="dv-paper lv-text"><pre class="lv-paper">正在读取…</pre></div></div>';
            var eb = body.querySelector('.dv-edit'), sb = body.querySelector('.dv-save'), cb = body.querySelector('.dv-cancel2');
            var content = body.querySelector('.pv-content');
            var part = over ? file.slice(0, LIMIT) : file;
            part.arrayBuffer().then(function (buf) {
              if (!wEl.isConnected || !wEl.contains(body)) return;
              curText = decodeText(buf);
              (function () {
                function setMode(mode) {
                  if (eb) eb.hidden = !(mode === 'view' && canEdit);
                  if (sb) sb.hidden = mode !== 'edit';
                  if (cb) cb.hidden = mode !== 'edit';
                  if (sb) sb.textContent = dirty ? '保存' : '完成';
                }
                function view() {
                  pvEditKey = null; diskEdit = null;
                  content.innerHTML = '<div class="dv-paper lv-text"><pre class="lv-paper"></pre></div>' +
                    (over ? '<p class="lv-more">文件较大，仅预览前 ' + Math.round(LIMIT / 1024) + ' KB（共 ' + escHtml(fmtSize(file.size)) + '，不可编辑）</p>' : '');
                  content.querySelector('pre').textContent = curText === '' ? '（空文件）' : curText;
                  setMode('view');
                }
                function edit() {
                  if (!canEdit) { fsToast('文件超过 ' + Math.round(LIMIT / 1024) + ' KB，暂不支持在 OS 内编辑', true); return; }
                  pvEditKey = pKey; diskEdit = m.id; dirty = false;
                  content.innerHTML = '<div class="dv-paper lv-text"><textarea class="lv-edit" spellcheck="false" aria-label="编辑文本"></textarea></div>' +
                    '<p class="lv-more lv-edit-tip">Ctrl / ⌘ + S 保存 · Esc 取消</p>';
                  var ta = content.querySelector('.lv-edit');
                  ta.value = curText; ta.focus();
                  ta.addEventListener('input', function () { dirty = ta.value !== curText; setMode('edit'); });
                  ta.addEventListener('keydown', function (e) {
                    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); save(); }
                    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dirty = false; view(); }
                  });
                  setMode('edit');
                }
                function save() {
                  var ta = content.querySelector('.lv-edit');
                  if (!ta) return;
                  var val = ta.value;
                  FS.write(m.id, val).then(function (nm) {
                    if (!wEl.isConnected || !wEl.contains(body)) return;
                    pvEditKey = null; diskEdit = null; dirty = false; curText = val; over = false; canEdit = true;
                    m.size = nm.size; m.mtime = nm.mtime;
                    pvSetMeta(wEl, k.label + ' · ' + fmtSize(nm.size) + ' · ' + fmtTime(nm.mtime));
                    view();
                    fsToast('已保存「' + m.name + '」');
                    paint();
                  }).catch(fsErr);
                }
                if (eb) eb.addEventListener('click', edit);
                if (sb) sb.addEventListener('click', save);
                if (cb) cb.addEventListener('click', function () { dirty = false; view(); });
                view();
                if (startEdit) edit();
              })();
            }).catch(function () {
              if (wEl.isConnected && wEl.contains(body)) body.innerHTML = '<div class="lv-media"><div class="lv-unsup"><b>' + escHtml(m.name) + '</b><p>读取文本失败</p></div></div>';
            });
          } else {
            body.innerHTML = '<div class="lv-media"><div class="lv-unsup"><b>' + escHtml(m.name) + '</b><p>' + escHtml(k.label) + ' · ' + escHtml(fmtSize(file.size)) + '</p>' +
              '<p class="lv-unsup-tip">此类型暂不支持在 OS 内预览。</p></div></div>';
          }
        }).catch(function (err) {
          fsErr(err);
        });
      }
      function newFolder() {
        if (!FS) return;
        var curId = curDiskId();
        if (curId === 'trash') { fsToast('废纸篓里不能新建文件夹', true); return; }
        FS.mkdir(curId, '未命名文件夹').then(function (m) {
          disk.sel = m.id; disk.renaming = m.id; disk.renamingDir = true;
          paint();
        }).catch(fsErr);
      }
      function newTextFile() {
        if (!FS) return;
        var curId = curDiskId();
        if (curId === 'trash') { fsToast('废纸篓里不能新建文稿', true); return; }
        FS.mkfile(curId, '未命名.txt', '', 'text/plain;charset=utf-8').then(function (m) {
          disk.sel = m.id;
          paint();
          openDiskFile(m, true);
        }).catch(fsErr);
      }
      function importFiles(files, parentId) {
        if (!FS || !files || !files.length) return;
        if (!parentId || parentId === 'trash') {
          parentId = curDiskId();
          if (parentId === 'trash') { fsToast('废纸篓里不能导入文件', true); return; }
        }
        var ok = 0, skipped = [], chain = Promise.resolve();
        files.forEach(function (f) {
          chain = chain.then(function () {
            if (f.size > IMPORT_MAX) { skipped.push(f.name + '（超过 64 MB）'); return; }
            return FS.mkfile(parentId, f.name, f, f.type || '').then(function () { ok++; }, function (e) { skipped.push(f.name + '（' + ((e && e.message) || '写入失败') + '）'); });
          });
        });
        chain.then(function () {
          paint();
          if (ok) fsToast('已导入 ' + ok + ' 个文件' + (skipped.length ? '，' + skipped.length + ' 个未导入' : ''), skipped.length > 0);
          else if (skipped.length) fsToast('未导入：' + skipped[0], true);
          if (skipped.length) { try { console.warn('[OS磁盘] 未导入：' + skipped.join('；')); } catch (e) {} }
        });
      }
      var IMPORT_MAX = 64 * 1024 * 1024;
      function exportDiskFile() {
        var m = selMeta();
        if (!m || m.kind !== 'file') return;
        FS.blob(m.id).then(function (b) {
          var u = URL.createObjectURL(b), a = document.createElement('a');
          a.href = u; a.download = m.name;
          document.body.appendChild(a); a.click();
          setTimeout(function () { try { a.remove(); URL.revokeObjectURL(u); } catch (e) {} }, 1500);
          fsToast('已导出「' + m.name + '」到本机下载目录');
        }).catch(fsErr);
      }
      function doTrash(id) {
        var m = typeof id === 'string' ? metaOf(id) : id;
        if (!m || !FS) return;
        if (m.sys) { fsToast('「' + m.name + '」是系统文件夹，不能移到废纸篓', true); return; }
        FS.trash(m.id).then(function () {
          if (disk.sel === m.id) disk.sel = null;
          paint();
          fsToast('已把「' + m.name + '」移到废纸篓（可放回原处）');
        }).catch(fsErr);
      }
      function doRestore(id) {
        if (!FS) return;
        FS.restore(id).then(function (m) {
          paint();
          fsToast('已把「' + m.name + '」放回原处');
        }).catch(fsErr);
      }
      function emptyTrashFlow() {
        if (!FS) return;
        FS.list('trash').then(function (items) {
          if (!items.length) { fsToast('废纸篓已经是空的'); return; }
          fsConfirm({
            title: '清倒废纸篓？',
            html: '将永久删除废纸篓里的 <b>' + items.length + '</b> 个项目，<b>此操作不可撤销</b>。',
            ok: '清倒废纸篓', danger: true
          }).then(function (yes) {
            if (!yes) return;
            FS.emptyTrash().then(function () { paint(); fsToast('已清倒废纸篓'); }).catch(fsErr);
          });
        }).catch(fsErr);
      }
      function eraseFlow() {
        if (!FS) return;
        fsConfirm({
          title: '抹掉「OS磁盘」？',
          html: '将永久删除磁盘里的<b>全部内容</b>（含废纸篓），并还原为出厂状态（桌面 / 文稿 / 下载 / 图片 / 音乐）。<b>此操作不可撤销</b>。',
          ok: '抹掉磁盘', danger: true
        }).then(function (yes) {
          if (!yes) return;
          FS.erase().then(function () {
            disk.sel = null; disk.dirKey = null;
            closePreviews();
            enter([DISK]);
            fsToast('磁盘已抹掉并还原为出厂状态');
          }).catch(fsErr);
        });
      }
      function backupExport() {
        if (!FS) return;
        fsToast('正在打包磁盘备份…');
        FS.exportBackup().then(function (blob) {
          var d = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; };
          var u = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = u;
          a.download = tUser() + '-disk-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.json';
          document.body.appendChild(a); a.click();
          setTimeout(function () { try { a.remove(); URL.revokeObjectURL(u); } catch (e) {} }, 1500);
          fsToast('备份已导出到本机下载目录（' + fmtSize(blob.size) + '）');
        }).catch(fsErr);
      }
      function backupImportFile(file) {
        var fr = new FileReader();
        fr.onload = function () {
          var text = String(fr.result || '');
          fsConfirm({
            title: '导入磁盘备份？',
            html: '将用备份内容<b>覆盖</b>当前磁盘里的全部项目，<b>不可撤销</b>。',
            ok: '覆盖导入', danger: true
          }).then(function (yes) {
            if (!yes) return;
            FS.importBackup(text).then(function (n) {
              disk.sel = null; disk.dirKey = null;
              closePreviews();
              enter([DISK]);
              fsToast('已导入 ' + n + ' 个项目');
            }).catch(fsErr);
          });
        };
        fr.onerror = function () { fsToast('读取备份文件失败', true); };
        fr.readAsText(file);
      }
      function rowCtx(m, x, y) {
        var isDir = m.kind === 'dir', inTrash = m.parent === 'trash' || m.inTrash;
        var items = [];
        if (inTrash) {
          items.push({ label: '放回原处', dis: m.parent !== 'trash', run: function () { doRestore(m.id); } });
          if (!isDir) items.push({ label: '打开预览', run: function () { openDiskFile(m); } });
        } else {
          items.push({ label: '打开', run: function () { openDiskItem(m); } });
          items.push({ sep: 1 });
          items.push({ label: '重新命名', dis: !!m.sys, run: function () { startRename(m); } });
          if (!isDir) items.push({ label: '导出到本机…', run: exportDiskFile });
          if (isDir) items.push({ label: '导入文件到此文件夹…', run: function () { pickImport(m.id); } });
          items.push({ sep: 1 });
          items.push({ label: '移到废纸篓', danger: true, dis: !!m.sys, run: function () { doTrash(m.id); } });
        }
        openCtx(x, y, items);
      }
      function pickImport(targetId) {
        if (!FS) return;
        if (impIn) { impTarget = typeof targetId === 'string' ? targetId : null; impIn.click(); }
      }
      var impIn = null, impTarget = null, bakIn = null;

      function setStatus(n, hint) {
        if (countEl) countEl.textContent = n;
        var hintEl = el.querySelector('.doc-hint');
        if (hintEl) hintEl.textContent = hint;
      }
      function renderVol() {
        var slot = el.querySelector('.local-vol-slot');
        if (!slot) return;
        if (!local.handle) { slot.innerHTML = ''; return; }
        var on = isLocalPath(node.path) ? ' on' : '';
        var tip = local.granted ? ('打开「' + local.name + '」（只读）') : '需要重新授权：点此授权并打开「' + local.name + '」';
        slot.innerHTML = '<div class="it local-vol' + on + '" role="button" tabindex="0" data-local-open title="' + escAttr(tip) + '">' +
          '<span class="f-folder"></span><span class="lv-name">' + escHtml(local.name || '本机') + '</span>' +
          '<span class="lv-x" role="button" aria-label="断开此文件夹" title="断开此文件夹（不会删除文件）" data-local-forget>✕</span></div>';
      }
      function paintLocal() {
        var mySeq = ++paintSeq;
        var segs = node.path.slice(1);
        renderVol();
        var svb = el.querySelector('[data-sysvol-open]'); if (svb) svb.classList.remove('on');
        crumbsEl.innerHTML = localCrumbsHtml(node.path, local.name);
        if (ttlEl) ttlEl.textContent = query ? '搜索' : (segs.length ? segs[segs.length - 1] : (local.name || '本机'));
        if (!local.handle) {
          listEl.innerHTML = '<p class="fl-empty">未挂载本机文件夹</p>';
          setStatus(0, ' · 点左栏「选择文件夹…」挑一个本机目录（只读浏览，不会改动你的文件）');
          syncNav();
          return;
        }
        if (!local.granted) {
          listEl.innerHTML = headLocal() + '<p class="fl-empty">需要重新授权访问「' + escHtml(local.name) + '」<br><button class="loc-grant" type="button" data-local-grant>授权访问（只读）</button></p>';
          setStatus(0, ' · 浏览器每次重开后都要确认一次文件夹权限');
          syncNav();
          return;
        }
        if (!query) listEl.innerHTML = headLocal() + '<p class="fl-empty">正在读取文件夹…</p>';
        readLocalDir(local.handle, segs).then(function (entries) {
          if (mySeq !== paintSeq || !isLocalPath(node.path) || !listEl.isConnected) return;
          var q = query.toLowerCase();
          var shown = q ? entries.filter(function (e) { return e.name.toLowerCase().indexOf(q) > -1; }) : entries;
          var html = headLocal();
          if (!shown.length) {
            html += '<p class="fl-empty">' + (query ? '当前文件夹里没有匹配「' + escHtml(query) + '」的项目' : '这个文件夹是空的') + '</p>';
          } else {
            html += shown.map(function (e) { return rowLocal(e, query); }).join('');
          }
          if (entries.truncated) html += '<p class="fl-empty">项目过多，仅显示前 ' + entries.length + ' 项</p>';
          listEl.innerHTML = html;
          listEl.scrollTop = 0;
          if (countEl) countEl.textContent = shown.length;
          var hintEl = el.querySelector('.doc-hint');
          if (hintEl) hintEl.textContent = query
            ? ' 条结果 · 只搜索当前文件夹，Esc 退出搜索'
            : ' 个项目 · 只读浏览 · 点文件夹进入，点文件预览';
          syncNav();
        }).catch(function (err) {
          if (mySeq !== paintSeq || !listEl.isConnected) return;
          var msg = err && err.name === 'NotFoundError' ? '文件夹已被移动或删除，请重新选择'
            : (err && err.name === 'NotAllowedError' ? '没有读取权限（请重新授权）' : ((err && err.message) || '未知错误'));
          listEl.innerHTML = headLocal() + '<p class="fl-empty">读取失败：' + escHtml(msg) + '</p>';
          setStatus(0, '');
          syncNav();
        });
      }
      /* 点本机文件：弹出独立预览窗（只读），其余类型给信息卡 */
      function openLocalFile(name) {
        if (!local.handle || !local.granted) return;
        var segs = node.path.slice(1);
        var k = kindOf(name, false);
        var chain = Promise.resolve(local.handle);
        segs.forEach(function (s) { chain = chain.then(function (d) { return d.getDirectoryHandle(s); }); });
        chain.then(function (dir) { return dir.getFileHandle(name); })
          .then(function (fh) { return fh.getFile(); })
          .then(function (file) {
            var pKey = 'preview:local:' + name;
            var wEl = pvWin(pKey, name, k.label + ' · ' + escHtml(fmtSize(file.size)) + ' · ' + escHtml(fmtTime(file.lastModified)), k.pv === 'img' ? 620 : 680, 540);
            if (!wEl) return;
            var body = wEl.querySelector('.win-body');
            function show(html) { body.innerHTML = html; }
            if (k.pv === 'img') {
              var u = pvSetUrl(pKey, file);
              show('<div class="lv-media"><img src="' + u + '" alt="' + escAttr(name) + '"></div>');
            } else if (k.pv === 'aud') {
              var u = pvSetUrl(pKey, file);
              show('<div class="lv-media"><div class="lv-aud"><div class="lv-aud-ic">♪</div><b>' + escHtml(name) + '</b>' +
                '<span>' + escHtml(fmtSize(file.size)) + ' · ' + escHtml(k.label) + '</span>' +
                '<audio class="lv-audio" controls src="' + u + '"></audio></div></div>');
            } else if (k.pv === 'vid') {
              var u = pvSetUrl(pKey, file);
              show('<div class="lv-media"><video class="lv-video" controls src="' + u + '" title="' + escAttr(name) + '"></video></div>');
            } else if (k.pv === 'pdf') {
              var u = pvSetUrl(pKey, file);
              show('<div class="lv-media"><iframe class="lv-pdf" title="' + escAttr(name) + '" src="' + u + '"></iframe></div>');
            } else if (k.pv === 'txt') {
              var LIMIT = 256 * 1024;
              var part = file.size > LIMIT ? file.slice(0, LIMIT) : file;
              part.arrayBuffer().then(function (buf) {
                if (!wEl.isConnected) return;
                var text;
                try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
                catch (e1) {
                  try { text = new TextDecoder('gb18030').decode(buf); }
                  catch (e2) { text = new TextDecoder('utf-8').decode(buf); }
                }
                show('<div class="dv-paper lv-text"><pre class="lv-paper">' + escHtml(text) + '</pre>' +
                  (file.size > LIMIT ? '<p class="lv-more">文件较大，仅预览前 ' + Math.round(LIMIT / 1024) + ' KB（共 ' + escHtml(fmtSize(file.size)) + '）</p>' : '') + '</div>');
              }).catch(function () {
                show('<div class="lv-media"><div class="lv-unsup"><b>' + escHtml(name) + '</b><p>读取文本失败</p></div></div>');
              });
            } else {
              show('<div class="lv-media"><div class="lv-unsup"><b>' + escHtml(name) + '</b><p>' + escHtml(k.label) + ' · ' + escHtml(fmtSize(file.size)) + '</p>' +
                '<p class="lv-unsup-tip">此类型暂不支持在 OS 内预览（浏览器无法调用本机程序打开）。</p></div></div>');
            }
          }).catch(function (err) {
            var pKey = 'preview:local:' + name;
            var wEl = pvWin(pKey, name, '无法打开', 620, 420);
            if (!wEl) return;
            wEl.querySelector('.win-body').innerHTML = '<div class="lv-media"><div class="lv-unsup"><b>' + escHtml(name) + '</b><p>' + escHtml((err && err.message) || '读取失败') + '</p></div></div>';
          });
      }
      function pickLocal() {
        if (!HAS_FSA) return;
        var p;
        try { p = window.showDirectoryPicker({ mode: 'read', id: 'xz-finder' }); }
        catch (e) { setStatus(0, ' · 无法打开文件夹选择器：' + ((e && e.message) || e)); return; }
        if (!p || typeof p.then !== 'function') return;
        p.then(function (h) {
          local.handle = h;
          local.name = h.name || '本机';
          local.granted = true;
          fsSaveDir(h);
          renderVol();
          enter([LOCAL_ROOT]);
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;   // 用户取消选择
          setStatus(0, ' · 选择文件夹失败：' + ((err && err.message) || err));
        });
      }
      function openLocal() {
        if (!local.handle) return;
        if (local.granted) { enter([LOCAL_ROOT]); return; }
        // 授权必须在用户点击手势里发起
        fsPerm(local.handle, true).then(function (st) {
          if (st === 'granted') {
            local.granted = true;
            renderVol();
            enter([LOCAL_ROOT]);
          } else {
            setStatus(0, ' · 未获授权，无法访问「' + local.name + '」');
          }
        });
      }
      function forgetLocal() {
        local.handle = null; local.name = ''; local.granted = false;
        fsDropDir();
        renderVol();
        if (isLocalPath(node.path)) enter([]); else paint();
      }
      function bootLocal() {
        if (!HAS_FSA) return;
        renderVol();
        fsLoadDir().then(function (h) {
          if (!h || h.kind !== 'directory') return;
          local.handle = h;
          local.name = h.name || '本机';
          local.granted = false;
          return fsPerm(h, false).then(function (st) {
            local.granted = st === 'granted';
            renderVol();
          });
        }).catch(function () {});
      }

      function syncNav() {
        var b = el.querySelector('[data-fl-back]');
        var f = el.querySelector('[data-fl-fwd]');
        if (b) b.classList.toggle('dis', hist.idx <= 0);
        if (f) f.classList.toggle('dis', hist.idx >= hist.stack.length - 1);
      }
      function paint() {
        var segs = el.querySelectorAll('[data-view-btn]');
        for (var i = 0; i < segs.length; i++) {
          segs[i].classList.toggle('on', segs[i].getAttribute('data-view-btn') === view);
        }
        listEl.classList.toggle('view-icon', view === 'icon');
        listEl.classList.toggle('local', isLocalPath(node.path));
        renderVol();
        if (isLocalPath(node.path)) { el.setAttribute('data-fsmode', ''); paintLocal(); return; }
        if (isSysPath(node.path)) { paintSys(); return; }
        if (isDiskPath(node.path)) { paintDisk(); return; }
        /* 兜底：二期起访达只有 OS磁盘 / 废纸篓 / 本机，其余路径一律回 OS磁盘 */
        enter([DISK]);
      }
      /* 统一入口：新目录压栈，重复同目录不产生历史噪声 */
      function enter(p) {
        var target = (p || []).slice();
        var cur = hist.stack[hist.idx] || [];
        if (cur.join('|') === target.join('|')) {
          node.path = target; listEl.scrollTop = 0; paint(); return;
        }
        hist.stack = hist.stack.slice(0, hist.idx + 1);
        hist.stack.push(target);
        hist.idx = hist.stack.length - 1;
        node.path = target;
        listEl.scrollTop = 0;
        paint();
      }
      /* 前进 / 后退只搬动指针，不新增历史 */
      function jump(delta) {
        var n = hist.idx + delta;
        if (n < 0 || n >= hist.stack.length) return;
        hist.idx = n;
        node.path = (hist.stack[n] || []).slice();
        listEl.scrollTop = 0;
        paint();
      }
      function setQuery(v) {
        query = String(v || '');
        var clear = el.querySelector('.fl-clear');
        if (clear) clear.hidden = !query;
        listEl.scrollTop = 0;
        paint();
      }
      // 供终端 reveal 调用：跳到指定磁盘目录并高亮目标行（path 形如 ['__disk__', ...目录 id]）
      el.__reveal = function (path, hitId) {
        var p = Array.isArray(path) && path.length ? path : [DISK];
        enter(p[0] === DISK ? p : [DISK]);
        if (!hitId) return;
        setTimeout(function () {
          var rows = listEl.querySelectorAll('.dk-row[data-did], .fl-row');
          for (var i = 0; i < rows.length; i++) {
            var byId = rows[i].getAttribute('data-did') === hitId;
            if (!byId && (rows[i].textContent || '').indexOf(hitId) < 0) continue;
            rows[i].classList.add('term-hit');
            try { rows[i].scrollIntoView({ block: 'center' }); } catch (_) {}
            (function (r) { setTimeout(function () { r.classList.remove('term-hit'); }, 3600); })(rows[i]);
            break;
          }
        }, 160);
      };
      // 系统卷状态变化（系统设置里卸载/还原后，正开着的系统卷即时重绘）
      document.addEventListener('xz-sysvol', function (e) {
        if (el.isConnected && isSysPath(node.path) && (!e.detail || !e.detail.plat || e.detail.plat === 'desktop')) paint();
      });

      /* Esc 关掉最上层的文件预览窗（预览窗是独立窗口，不随访达切目录自动关闭） */
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeTopPreview();
      });

      // 本机分组：选文件夹 / 打开或授权卷 / 断开（卷是动态渲染的，用事件委托）
      var sideEl = el.querySelector('.finder-side');
      if (sideEl) {
        sideEl.addEventListener('click', function (e) {
          var t = e.target;
          if (!t || !t.closest) return;
          if (t.closest('[data-disk-trash-open]')) { enter([DISK, 'trash']); return; }
          if (t.closest('[data-disk-open]')) { enter([DISK]); return; }
          if (t.closest('[data-sysvol-open]')) { enter([SYS]); return; }
          if (t.closest('[data-local-forget]')) { e.stopPropagation(); forgetLocal(); return; }
          if (t.closest('[data-local-pick]')) { pickLocal(); return; }
          if (t.closest('[data-local-open]')) { openLocal(); }
        });
        sideEl.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          var t = e.target;
          if (t && t.closest && t.closest('[data-disk-open]')) { e.preventDefault(); enter([DISK]); return; }
          if (t && t.closest && t.closest('[data-disk-trash-open]')) { e.preventDefault(); enter([DISK, 'trash']); return; }
          if (t && t.closest && t.closest('[data-sysvol-open]')) { e.preventDefault(); enter([SYS]); return; }
          var v = t && t.closest && t.closest('[data-local-open]');
          if (v) { e.preventDefault(); openLocal(); }
        });
      }

      // 单击文件夹进入下一层；单击下载资源打开详情；本机目录走真实文件系统；磁盘单击选中、双击打开
      listEl.addEventListener('click', function (e) {
        var t = e.target;
        if (isDiskPath(node.path)) {
          if (t && t.closest && t.closest('.dk-rename')) return;
          var dr = t && t.closest ? t.closest('.dk-row') : null;
          if (dr) { e.preventDefault(); selectDisk(dr.getAttribute('data-did')); }
          else selectDisk(null);
          return;
        }
        if (t && t.closest) {
          if (t.closest('[data-local-grant]')) { e.preventDefault(); openLocal(); return; }
          var lf = t.closest('.lfile');
          if (lf) { e.preventDefault(); openLocalFile(lf.getAttribute('data-lfile')); return; }
        }
        while (t && t !== listEl && !(t.classList && t.classList.contains('dir'))) t = t.parentNode;
        if (!t || t === listEl) return;
        e.preventDefault();
        if (isLocalPath(node.path)) {
          var ldir = t.getAttribute('data-ldir');
          if (ldir) enter(node.path.concat([ldir]));
        }
      });

      // 面包屑回退（磁盘用 data-dcrumb 记目录段数）
      crumbsEl.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.getAttribute) return;
        var dk = t.getAttribute('data-dcrumb');
        if (dk !== null) {
          if (!isDiskPath(node.path) || curDiskId() === 'trash' && node.path.length > 2) return;
          enter([DISK].concat(disk.trailIds.slice(0, +dk)));
          return;
        }
        var idx = t.getAttribute('data-crumb');
        if (idx === null) return;
        enter(+idx === 0 ? [] : node.path.slice(0, +idx));
      });

      // 后退按钮（整块 navs 可点，避开右侧前进图标）
      // 后退 / 前进：走历史栈，不再只按目录层级 slice
      var navBack = el.querySelector('.finder-bar .navs');
      if (navBack) {
        navBack.style.cursor = 'pointer';
        // 标题栏有拖动逻辑（setPointerCapture），需阻断否则点击被吞
        navBack.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        navBack.addEventListener('click', function (e) {
          if (e.target.closest('[data-fl-back]')) { jump(-1); return; }
          if (e.target.closest('[data-fl-fwd]')) { jump(1); return; }
        });
      }

      /* 视图切换（列表 / 图标）：偏好记进 localStorage，下次打开沿用 */
      el.querySelectorAll('[data-view-btn]').forEach(function (b) {
        // 标题栏的 setPointerCapture 会吃掉这里的 click，与后退键同理需阻断
        b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        function pick() {
          view = b.getAttribute('data-view-btn') === 'icon' ? 'icon' : 'list';
          try { localStorage.setItem('xz.doc.view', view); } catch (e) {}
          paint();
        }
        b.addEventListener('click', pick);
        b.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
        });
      });

      /* 刷新：本机目录重新读盘（收藏视图只重绘） */
      var refBtn = el.querySelector('[data-fl-refresh]');
      if (refBtn) {
        refBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        function doRefresh() {
          paint();
        }
        refBtn.addEventListener('click', doRefresh);
        refBtn.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doRefresh(); }
        });
      }

      /* 搜索框：只重绘列表容器，输入框本身不重建 —— 否则中文输入法组合会被打断 */
      var sIn = el.querySelector('.fl-search');
      var sClear = el.querySelector('.fl-clear');
      if (sIn) {
        sIn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });   // 防标题栏指针捕获
        sIn.addEventListener('input', function () { setQuery(sIn.value.trim()); });
        sIn.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') {
            e.stopPropagation();
            sIn.value = ''; setQuery(''); sIn.blur();
          }
        });
      }
      if (sClear) {
        sClear.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        sClear.addEventListener('click', function () {
          if (sIn) { sIn.value = ''; sIn.focus(); }
          setQuery('');
        });
      }
      // Esc：有搜索词先清搜索，没有就退出（原有语义保留）
      el.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (query) { if (sIn) sIn.value = ''; setQuery(''); }
      });

      /* ---- OS磁盘 · 交互绑定（双击 / 键盘 / 工具栏 / 右键 / 拖拽 / 隐藏输入框） ---- */
      listEl.addEventListener('dblclick', function (e) {
        if (!isDiskPath(node.path)) return;
        var t = e.target;
        if (!t || !t.closest || t.closest('.dk-rename')) return;
        var row = t.closest('.dk-row');
        if (!row) return;
        e.preventDefault();
        var m = metaOf(row.getAttribute('data-did'));
        if (m) openDiskItem(m);
      });

      listEl.addEventListener('keydown', function (e) {
        var t = e.target;
        if (!t || !t.classList || !t.classList.contains('dk-rename')) return;
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); commitRename(t, false); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); commitRename(t, true); }
      });
      listEl.addEventListener('focusout', function (e) {
        var t = e.target;
        if (!t || !t.classList || !t.classList.contains('dk-rename')) return;
        if (disk.renaming) commitRename(t, false);
      });

      function isTopWindow() {
        if (!el.isConnected) return false;
        var all = document.querySelectorAll('.window'), top = 0, i;
        for (i = 0; i < all.length; i++) { var z = parseInt(all[i].style.zIndex, 10) || 0; if (z > top) top = z; }
        return (parseInt(el.style.zIndex, 10) || 0) >= top;
      }
      document.addEventListener('keydown', function (e) {
        if (!FS || !el.isConnected || !isDiskPath(node.path) || !isTopWindow()) return;
        var tg = e.target;
        if (tg && /^(INPUT|TEXTAREA|BUTTON|SELECT|A)$/.test(tg.tagName || '')) return;
        if (modalEl || ctxEl) return;
        var sm = selMeta();
        if (e.key === 'Delete' || (e.key === 'Backspace' && (e.metaKey || e.ctrlKey))) {
          if (sm) { e.preventDefault(); doTrash(sm.id); }
        } else if (e.key === 'Enter') {
          if (sm) { e.preventDefault(); startRename(sm); }
        } else if ((e.metaKey || e.ctrlKey) && (e.key === 'o' || e.key === 'O')) {
          if (sm) { e.preventDefault(); openDiskItem(sm); }
        }
      });

      // 工具栏
      var actsEl = el.querySelector('.disk-acts');
      if (actsEl) {
        actsEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        actsEl.addEventListener('click', function (e) {
          var b = e.target && e.target.closest ? e.target.closest('.fbtn') : null;
          if (!b || b.disabled || !FS) return;
          var sm = selMeta();
          if (b.hasAttribute('data-disk-mkdir')) newFolder();
          else if (b.hasAttribute('data-disk-mkfile')) newTextFile();
          else if (b.hasAttribute('data-disk-import')) pickImport();
          else if (b.hasAttribute('data-disk-rename')) { if (sm) startRename(sm); }
          else if (b.hasAttribute('data-disk-export')) exportDiskFile();
          else if (b.hasAttribute('data-disk-trash')) { if (sm) doTrash(sm.id); }
          else if (b.hasAttribute('data-disk-restore')) { if (sm) doRestore(sm.id); }
          else if (b.hasAttribute('data-disk-empty')) emptyTrashFlow();
        });
      }

      // 隐藏输入框：导入文件 / 导入备份
      impIn = document.createElement('input');
      impIn.type = 'file'; impIn.multiple = true; impIn.className = 'dk-hidden-in'; impIn.tabIndex = -1;
      impIn.setAttribute('data-dk-imp', ''); impIn.setAttribute('aria-hidden', 'true');
      el.appendChild(impIn);
      impIn.addEventListener('change', function () {
        var files = [].slice.call(impIn.files || []);
        impIn.value = '';
        if (!files.length) return;
        var dest = impTarget; impTarget = null;
        importFiles(files, typeof dest === 'string' ? dest : curDiskId());
      });
      bakIn = document.createElement('input');
      bakIn.type = 'file'; bakIn.accept = '.json,application/json'; bakIn.className = 'dk-hidden-in'; bakIn.tabIndex = -1;
      bakIn.setAttribute('data-dk-bak', ''); bakIn.setAttribute('aria-hidden', 'true');
      el.appendChild(bakIn);
      bakIn.addEventListener('change', function () {
        var f = bakIn.files && bakIn.files[0];
        bakIn.value = '';
        if (f) backupImportFile(f);
      });

      // 右键：行 / 空白 / 侧栏磁盘
      listEl.addEventListener('contextmenu', function (e) {
        if (!isDiskPath(node.path)) return;
        var t = e.target;
        var row = t && t.closest ? t.closest('.dk-row') : null;
        e.preventDefault();
        if (row) {
          var m = metaOf(row.getAttribute('data-did'));
          if (m) { selectDisk(m.id); rowCtx(m, e.clientX, e.clientY); return; }
        }
        selectDisk(null);
        if (curDiskId() === 'trash') {
          openCtx(e.clientX, e.clientY, [{ label: '清倒废纸篓…', danger: true, run: emptyTrashFlow }, { sep: 1 }, { label: '刷新', run: function () { paint(); } }]);
        } else {
          openCtx(e.clientX, e.clientY, [
            { label: '新建文件夹', run: newFolder },
            { label: '新建文本文稿', run: newTextFile },
            { label: '导入文件…', run: function () { pickImport(); } },
            { sep: 1 },
            { label: '刷新', run: function () { paint(); } }
          ]);
        }
      });
      if (sideEl) {
        sideEl.addEventListener('contextmenu', function (e) {
          var t = e.target;
          if (!t || !t.closest || !FS) return;
          if (t.closest('[data-disk-trash-open]')) {
            e.preventDefault();
            openCtx(e.clientX, e.clientY, [
              { label: '打开废纸篓', run: function () { enter([DISK, 'trash']); } },
              { sep: 1 },
              { label: '清倒废纸篓…', danger: true, run: emptyTrashFlow }
            ]);
          } else if (t.closest('[data-disk-open]')) {
            e.preventDefault();
            openCtx(e.clientX, e.clientY, [
              { label: '打开 OS磁盘', run: function () { enter([DISK]); } },
              { sep: 1 },
              { label: '导出磁盘备份…', run: backupExport },
              { label: '导入磁盘备份…（覆盖当前）', run: function () { bakIn.click(); } },
              { sep: 1 },
              { label: '抹掉磁盘并还原为出厂状态…', danger: true, run: eraseFlow }
            ]);
          }
        });
      }
      document.addEventListener('pointerdown', function (e) {
        if (ctxEl && !ctxEl.contains(e.target)) closeCtx();
      }, true);
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (modalEl) { e.preventDefault(); e.stopPropagation(); fsCloseModal(false); }
        else if (ctxEl) { e.preventDefault(); e.stopPropagation(); closeCtx(); }
      }, true);

      // 拖拽：内部拖动移动；外部文件拖进来自动导入（拖到文件夹行上则放进该文件夹）
      listEl.addEventListener('dragstart', function (e) {
        if (!isDiskPath(node.path)) return;
        var row = e.target && e.target.closest ? e.target.closest('.dk-row') : null;
        if (!row || (e.target.closest && e.target.closest('.dk-rename'))) return;
        var m = metaOf(row.getAttribute('data-did'));
        if (!m || m.sys || m.parent === 'trash') { e.preventDefault(); return; }
        selectDisk(m.id);
        try {
          e.dataTransfer.setData('text/xzfs', m.id);
          e.dataTransfer.setData('text/plain', m.name);
          e.dataTransfer.effectAllowed = 'move';
        } catch (_) {}
      });
      function clearDropMarks() { listEl.querySelectorAll('.dk-row.drop-on').forEach(function (r) { r.classList.remove('drop-on'); }); }
      listEl.addEventListener('dragover', function (e) {
        if (!isDiskPath(node.path) || curDiskId() === 'trash') return;
        var dt = e.dataTransfer;
        if (!dt) return;
        var types = dt.types ? [].slice.call(dt.types) : [];
        var internal = types.indexOf('text/xzfs') > -1, ext = types.indexOf('Files') > -1;
        if (!internal && !ext) return;
        e.preventDefault();
        try { dt.dropEffect = internal ? 'move' : 'copy'; } catch (_) {}
        var dirRow = e.target && e.target.closest ? e.target.closest('.dk-row[data-dkind="dir"]') : null;
        listEl.querySelectorAll('.dk-row.drop-on').forEach(function (r) { if (r !== dirRow) r.classList.remove('drop-on'); });
        if (dirRow) dirRow.classList.add('drop-on');
      });
      listEl.addEventListener('dragleave', function (e) {
        if (e.target === listEl) clearDropMarks();
      });
      listEl.addEventListener('drop', function (e) {
        if (!isDiskPath(node.path) || curDiskId() === 'trash') return;
        e.preventDefault();
        clearDropMarks();
        var dt = e.dataTransfer;
        if (!dt) return;
        var dirRow = e.target && e.target.closest ? e.target.closest('.dk-row[data-dkind="dir"]') : null;
        var dest = dirRow ? dirRow.getAttribute('data-did') : curDiskId();
        var id = '';
        try { id = dt.getData('text/xzfs'); } catch (_) {}
        if (id) {
          if (id === dest) return;
          FS.move(id, dest).then(function () {
            return FS.get(dest).then(function (d) { paint(); fsToast('已移到「' + d.name + '」'); });
          }).catch(fsErr);
          return;
        }
        var files = dt.files ? [].slice.call(dt.files) : [];
        if (files.length) importFiles(files, dest);
      });

      // 磁盘被其他访达窗口/手机端改动时同步刷新（改名输入中不打断）
      function onFsChange() {
        if (!el.isConnected) { window.removeEventListener('xzfs', onFsChange); return; }
        if (isDiskPath(node.path) && !disk.renaming && !modalEl && !ctxEl) paint();
      }
      window.addEventListener('xzfs', onFsChange);

      paint();
      bootLocal();
    }
    if (id === 'fx') {
      var tabbar = el.querySelector('.web-tabbar');
      var tabScroll = el.querySelector('.web-tabs-scroll') || tabbar;
      var page = el.querySelector('.web-page');
      function displayUrl(url) {
        var out = (/^https?:\/\//.test(url) || /^[^/]+\.[^/]+/.test(url)) ? url : new URL(url, location.href).href;
        try { return decodeURI(out); } catch (e) { return out; }   // 地址栏里显示中文比 %E8% 好看
      }
      var curUrl = '';   // 当前标签地址，供地址栏失焦时还原
      function activateTab(tab, paneMatch, url) {
        el.querySelectorAll('.web-tab').forEach(function (x) { x.classList.toggle('on', x === tab); });
        el.querySelectorAll('.web-pane').forEach(function (p) { p.style.display = paneMatch(p) ? '' : 'none'; });
        var u = el.querySelector('#fx-url');
        var shown = url ? displayUrl(url) : '';
        if (u) {
          u.value = shown;
          u.title = shown;
        }
        curUrl = shown;
      }
      function tabPane(url) {
        return [].slice.call(page.querySelectorAll('.preview-pane')).find(function (p) {
          return p.getAttribute('data-preview-url') === url;
        });
      }
      /* 懒挂 iframe：首次切到该页才真正请求，之后复用同一实例（不重复检测） */
      function loadPane(pane) {
        if (!pane || pane.getAttribute('data-loaded') === '1') return;
        var src = pane.getAttribute('data-src');
        var title = pane.getAttribute('data-title') || '内嵌页面';
        pane.innerHTML = '<iframe class="site-frame" src="' + escAttr(src) + '" title="' + escAttr(title) + '"></iframe>';
        pane.setAttribute('data-loaded', '1');
      }
      function switchTab(tab) {
        var key = tab.getAttribute('data-fx');
        var tabKey = tab.getAttribute('data-tab');
        var previewUrl = tab.getAttribute('data-preview-url');
        if (key) {
          var csPaneEl = page.querySelector('.web-pane[data-pane="' + key + '"]');
          if (csPaneEl) loadPane(csPaneEl);   // 案例集是实体页，首次切到才拉 iframe
          activateTab(tab, function (p) { return p.getAttribute('data-pane') === key; }, FX_URLS[key]);
        } else if (tabKey) {
          var pane = page.querySelector('.web-pane[data-pane-key="' + tabKey + '"]');
          if (!pane) return;
          loadPane(pane);
          activateTab(tab, function (p) { return p.getAttribute('data-pane-key') === tabKey; }, pane.getAttribute('data-src'));
        } else if (previewUrl) {
          // 空白标签页不显示地址，避免把「blank-xxx」拼成假网址
          var blank = tab.hasAttribute('data-blank');
          activateTab(tab, function (p) { return p.getAttribute('data-preview-url') === previewUrl; }, blank ? '' : previewUrl);
        }
      }
      function fallbackCopy(text) {
        var t = document.createElement('textarea');
        t.value = text;
        t.setAttribute('readonly', '');
        t.style.position = 'fixed';
        t.style.left = '-9999px';
        document.body.appendChild(t);
        t.select();
        document.execCommand('copy');
        t.remove();
      }
      function copyPreviewLink(btn, url) {
        var fullUrl = new URL(url, location.href).href;
        var done = function () {
          btn.classList.add('copied');
          setTimeout(function () { btn.classList.remove('copied'); }, 900);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(fullUrl).then(done).catch(function () { fallbackCopy(fullUrl); done(); });
        } else {
          fallbackCopy(fullUrl);
          done();
        }
      }
      function closePreviewTab(tab) {
        var url = tab.getAttribute('data-preview-url');
        var origin = tab.getAttribute('data-origin-fx');
        var wasActive = tab.classList.contains('on');
        var pane = tabPane(url);
        var prevPreview = tab.previousElementSibling && tab.previousElementSibling.hasAttribute('data-preview-url') ? tab.previousElementSibling : null;
        var next = prevPreview ||
          (origin && (tabbar.querySelector('[data-fx="' + origin + '"]') || tabbar.querySelector('[data-tab="' + origin + '"]'))) ||
          tab.previousElementSibling || tab.nextElementSibling || tabbar.querySelector('.web-tab');
        tab.remove();
        if (pane) pane.remove();
        if (wasActive && next) switchTab(next);
      }
      /* 固定标签（主页 / Claude Fable / Claude Design）也可关闭：
         只在本窗口内移除，不写任何持久化 —— 关窗重开时 browserHtml() 重新生成，标签自然回来 */
      function closeTab(tab) {
        if (!tab) return;
        var fxKey = tab.getAttribute('data-fx');
        var tabKey = tab.getAttribute('data-tab');
        if (!fxKey && !tabKey) { closePreviewTab(tab); return; }
        var wasActive = tab.classList.contains('on');
        var idx = [].slice.call(tabScroll.querySelectorAll('.web-tab')).indexOf(tab);
        var pane = fxKey
          ? page.querySelector('.web-pane[data-pane="' + fxKey + '"]')
          : page.querySelector('.web-pane[data-pane-key="' + tabKey + '"]');
        tab.remove();
        if (pane) { pane.style.display = 'none'; pane.setAttribute('data-closed', '1'); }
        if (!wasActive) return;
        var list = [].slice.call(tabScroll.querySelectorAll('.web-tab'));
        var next = list[Math.min(idx, list.length - 1)];
        if (next) switchTab(next); else newBlankTab();   // 全关光：补一张空白标签，光标落地址栏
      }
      tabbar.addEventListener('click', function (e) {
        var copy = e.target.closest('.tab-copy');
        if (copy) {
          e.stopPropagation();
          copyPreviewLink(copy, copy.closest('.web-tab').getAttribute('data-preview-url'));
          return;
        }
        var close = e.target.closest('.tab-close');
        if (close) {
          e.stopPropagation();
          closeTab(close.closest('.web-tab'));
          return;
        }
        var b = e.target.closest('.web-tab');
        if (!b) return;
        switchTab(b);
      });
      var urlInput = el.querySelector('#fx-url');
      if (urlInput) {
        urlInput.addEventListener('click', function () { urlInput.select(); });
        urlInput.addEventListener('focus', function () { urlInput.select(); });
      }
      function openPreview(url, title, origin) {
        var tab = [].slice.call(tabbar.querySelectorAll('[data-preview-url]')).find(function (x) {
          return x.getAttribute('data-preview-url') === url;
        });
        if (!tab) {
          tab = document.createElement('button');
          tab.className = 'web-tab preview-tab';
          tab.type = 'button';
          tab.setAttribute('data-preview-url', url);
          if (origin) tab.setAttribute('data-origin-fx', origin);
          tab.innerHTML = '<span class="tab-title">' + escHtml(title) + '</span>' +
            '<span class="tab-copy" role="button" aria-label="复制链接" title="复制链接">⧉</span>' +
            '<span class="tab-close" role="button" aria-label="关闭标签" title="关闭标签">×</span>';
          tabScroll.appendChild(tab);
          var pane = document.createElement('div');
          pane.className = 'web-pane preview-pane';
          pane.setAttribute('data-preview-url', url);
          pane.style.display = 'none';
          // 不在页面里挂任何「被拒嵌」提示：跨域无法判定，常驻提示又碍眼；
          // 出口交给地址栏右侧常驻的分享键（hover 有说明，点击即开新标签）
          pane.innerHTML = '<iframe class="case-preview" src="' + escAttr(url) + '" title="' + escAttr(title) +
            '" referrerpolicy="no-referrer"></iframe>';
          page.appendChild(pane);
        }
        activateTab(tab, function (p) { return p.getAttribute('data-preview-url') === url; }, url);
        tabScroll.scrollLeft = tab.offsetLeft;
      }
      // 暴露给 Dock 的豆包 / 元宝搜索图标：点一下就在本 Safari 窗口内开标签（可无感对话）
      el.__fxOpenUrl = function (url, title) { openPreview(url, title || '网页', 'site'); };
      // 内嵌页（主页工具卡 / 案例集卡片）请外层开新标签：同源 + 路径白名单双重校验
      function onToolMsg(e) {
        if (e.origin !== location.origin) return;
        var d = e.data;
        if (!d || d.__aungerTab !== 1 || typeof d.url !== 'string') return;
        var u, path;
        try { u = new URL(d.url, location.href); path = u.pathname; } catch (err) { return; }
        if (u.origin !== location.origin) return;
        if (!/^\/(tools|safeip|os\/case-sites)\//.test(path)) return;
        // IP 检测复用右下角既有的「IP检测」标签，不重复开同名页
        if (/^\/safeip\//.test(path)) {
          var ipTab = el.querySelector('.web-tab[data-tab="ip"]');
          if (ipTab) { switchTab(ipTab); return; }
        }
        // from：关掉预览标签后切回来源标签（fable / design / site）
        var from = typeof d.from === 'string' ? d.from.slice(0, 16) : 'site';
        openPreview(u.href, d.title || '页面', from);
      }
      window.addEventListener('message', onToolMsg);
      // 默认停在「安杰主页」，等窗口动画落定再挂 iframe，避免抢首帧
      // 但 Dock 的豆包 / 元宝搜索是带目标网址打开的（fxLaunchUrl）：跳过默认切换，别把目标标签盖掉
      var homeTab = el.querySelector('.web-tab[data-tab="site"]');
      if (fxLaunchUrl) { /* 目标标签由 openUrl → openPreview 直接激活 */ }
      else if (homeTab) setTimeout(function () { switchTab(homeTab); }, 90);
      // 新窗口：标签栏是空的，补一张空白标签页并聚焦地址栏
      else if (!el.querySelector('.web-tabs-scroll .web-tab')) setTimeout(newBlankTab, 90);

      /* ---------- 地址栏：输入网址或搜索词，回车即在 Safari 内打开 ---------- */
      // 常见禁止 iframe 嵌套的站点：命中直接用系统新标签，省一次白屏
      var NO_FRAME = ['google.com', 'googleusercontent.com', 'github.com', 'x.com', 'twitter.com',
        'youtube.com', 'facebook.com', 'instagram.com', 'linkedin.com', 'reddit.com', 'amazon.com',
        'taobao.com', 'tmall.com', 'jd.com', 'weibo.com', 'zhihu.com', 'xiaohongshu.com',
        'bilibili.com', 'douyin.com', 'iqiyi.com', 'youku.com', 'weixin.qq.com', 'baidu.com',
        'apple.com', 'microsoft.com', 'openai.com', 'chatgpt.com', 'claude.ai', 'notion.so', 'figma.com'];
      function hostOf(u) {
        try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
      }
      function inNoFrame(host) {
        return NO_FRAME.some(function (d) { return host === d || host.slice(-(d.length + 1)) === '.' + d; });
      }
      function absUrl(u) {
        if (!u) return '';
        if (/^https?:\/\//i.test(u)) return u;
        try { return new URL(u, location.href).href; } catch (e) { return ''; }
      }
      function extOpen(u) {
        var a = absUrl(u);
        if (!a) return;
        try { window.open(a, '_blank', 'noopener'); } catch (e) { window.open(a, '_blank'); }
      }
      // 像网址：带协议 / IPv4 / 域名.字母后缀（可带端口与路径）；其余一律当搜索词
      function looksLikeUrl(v) {
        if (/^https?:\/\//i.test(v)) return true;
        if (/\s/.test(v)) return false;
        if (/^\d{1,3}(\.\d{1,3}){3}(:\d{2,5})?(\/.*)?$/.test(v)) return true;
        return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}(:\d{2,5})?(\/.*)?$/i.test(v);
      }
      function searchUrl(q) { return 'https://so.qq.com/isearch?query=' + encodeURIComponent(q); }
      function webToast(msg) {
        var wrap = el.querySelector('.web-page');
        if (!wrap) return;
        var t = wrap.querySelector('.web-toast');
        if (!t) { t = document.createElement('div'); t.className = 'web-toast'; wrap.appendChild(t); }
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(t._tm);
        t._tm = setTimeout(function () { t.classList.remove('show'); }, 2800);
      }
      function openAddress(raw) {
        var v = String(raw || '').trim();
        if (!v) return;
        var isUrl = looksLikeUrl(v);
        var url = isUrl ? (/^https?:\/\//i.test(v) ? v : 'https://' + v) : searchUrl(v);
        var host = hostOf(url);
        var title = isUrl ? (host || v) : ('搜索：' + v);
        if (host && inNoFrame(host)) {
          extOpen(url);
          webToast('该站点不支持内嵌，已在新标签打开');
          return;
        }
        openPreview(url, title, 'site');
      }
      // 新标签页：建空白标签，光标落进地址栏
      function newBlankTab() {
        var id = 'blank-' + Date.now();
        var tab = document.createElement('button');
        tab.className = 'web-tab preview-tab';
        tab.type = 'button';
        tab.setAttribute('data-preview-url', id);
        tab.setAttribute('data-origin-fx', 'site');
        tab.setAttribute('data-blank', '1');
        tab.innerHTML = '<span class="tab-title">新标签页</span>' +
          '<span class="tab-close" role="button" aria-label="关闭标签" title="关闭标签">×</span>';
        tabScroll.appendChild(tab);
        var pane = document.createElement('div');
        pane.className = 'web-pane preview-pane';
        pane.setAttribute('data-preview-url', id);
        pane.style.display = 'none';
        pane.innerHTML = '<div class="web-blank"><b>新标签页</b><span>在上方地址栏输入网址或搜索词，回车打开</span></div>';
        page.appendChild(pane);
        activateTab(tab, function (p) { return p.getAttribute('data-preview-url') === id; }, '');
        tabScroll.scrollLeft = tab.offsetLeft;
        setTimeout(function () { if (urlInput) { urlInput.value = ''; urlInput.focus(); } }, 40);
      }
      if (urlInput) {
        urlInput.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          var v = urlInput.value.trim();
          if (!v) return;
          openAddress(v);
          urlInput.blur();
        });
        // 没回车就离开：还原成当前标签地址
        urlInput.addEventListener('blur', function () {
          setTimeout(function () { urlInput.value = curUrl; }, 0);
        });
      }
      // 右侧动作区：分享键 = 在新标签页打开当前网址；＋ = 新建标签
      function currentTabUrl() {
        var active = tabbar.querySelector('.web-tab.on');
        if (!active || active.hasAttribute('data-blank')) return '';
        var u = active.getAttribute('data-preview-url');
        if (u) return u;
        // 固定标签取各自 pane 的 data-src：/site/、/safeip/、os/case-sites/*.html
        var key = active.getAttribute('data-fx') || active.getAttribute('data-tab');
        if (!key) return '';
        var pane = page.querySelector('.web-pane[data-pane="' + key + '"], .web-pane[data-pane-key="' + key + '"]');
        return pane ? (pane.getAttribute('data-src') || '') : '';
      }
      function shareOpen() {
        var u = currentTabUrl();
        if (!u) {
          var active = tabbar.querySelector('.web-tab.on');
          if (active && active.hasAttribute('data-blank')) {
            if (urlInput) urlInput.focus();
            webToast('先输入网址，再打开新标签页');
          } else {
            webToast('当前标签没有可打开的网址');
          }
          return;
        }
        extOpen(u);
        webToast('已在新标签页打开');
      }
      // 右上叠窗键：再开一个干净的 Safari 窗口（一张空白标签页，无三枚固定标签）
      function openNewWindow() {
        if (!window.XZApps || !window.XZApps.openNew) return;
        window.XZApps.openNew('fx', {
          title: 'Safari · 新窗口',
          html: freshBrowserHtml(),
          barHtml: webBarHtml('')
        });
      }
      var actsEl = el.querySelector('.web-bar .acts');
      if (actsEl) {
        actsEl.addEventListener('click', function (e) {
          if (e.target.closest('[data-web-add]')) newBlankTab();
          else if (e.target.closest('[data-web-share]')) shareOpen();
          else if (e.target.closest('[data-web-new-win]')) openNewWindow();
        });
        actsEl.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          if (e.target.closest('[data-web-add]')) { e.preventDefault(); newBlankTab(); }
          else if (e.target.closest('[data-web-share]')) { e.preventDefault(); shareOpen(); }
          else if (e.target.closest('[data-web-new-win]')) { e.preventDefault(); openNewWindow(); }
        });
      }
    }
    if (id === 'team') {
      var bodyEl = el.querySelector('.win-body');
      var sel = 'me';
      var ed = null;      // 编辑态：{ id: 'me'|联系人id|'new', file, clearAv, avPrev }
      var callAudio = null, callTimer = null, callRun = 0;

      function XC() { return window.XZContacts || null; }
      function avOf(id, raw) { return XC() ? XC().avatar(id, !!raw) : ''; }
      function errMsg(msg) {
        var n = el.querySelector('.ct-edit-err');
        if (n) { n.textContent = msg || ''; n.hidden = !msg; }
      }
      function editorHtml() {
        var X = XC();
        var isNew = ed.id === 'new';
        var p = isNew ? { nm: '', en: '', role: '', bio: '', loc: '' } : (X.find(ed.id) || { nm: '', en: '', role: '', bio: '', loc: '' });
        var avSrc = ed.avPrev || (isNew ? CT_AV_EMPTY : (ed.clearAv ? avOf(ed.id, true) : avOf(ed.id)));
        var title = isNew ? '新增联系人' : (ed.id === 'me' ? '编辑我的名片' : '编辑名片');
        return '<div class="ct-edit" role="dialog" aria-modal="true" aria-label="' + title + '">' +
          '<div class="ct-edit-box">' +
            '<h4>' + title + '</h4>' +
            '<div class="ct-edit-av">' +
              '<img data-ct-avimg src="' + avSrc + '" alt="头像预览" />' +
              '<div class="ct-edit-avacts">' +
                '<button type="button" class="ct-btn" data-ct-avpick>更换头像</button>' +
                '<button type="button" class="ct-btn" data-ct-avrm>恢复默认头像</button>' +
                '<input type="file" accept="image/*" data-ct-avfile hidden />' +
              '</div>' +
            '</div>' +
            '<label class="ct-f"><span>姓名</span><input type="text" maxlength="24" data-ct-f="nm" value="' + escAttr(p.nm) + '" placeholder="如 张三" /></label>' +
            (ed.id === 'me'
              ? '<label class="ct-f"><span>英文名 <i>锁屏显示为「英文名 OS」，留空回退 Aunger OS</i></span><input type="text" maxlength="24" data-ct-f="en" value="' + escAttr(p.en) + '" placeholder="如 Jesen" /></label>'
              : '<label class="ct-f"><span>英文名</span><input type="text" maxlength="24" data-ct-f="en" value="' + escAttr(p.en) + '" placeholder="如 Jesen" /></label>') +
            '<label class="ct-f"><span>头衔</span><input type="text" maxlength="40" data-ct-f="role" value="' + escAttr(p.role) + '" /></label>' +
            '<label class="ct-f"><span>简介</span><textarea rows="2" maxlength="120" data-ct-f="bio">' + escHtml(p.bio) + '</textarea></label>' +
            '<label class="ct-f"><span>坐标</span><input type="text" maxlength="40" data-ct-f="loc" value="' + escAttr(p.loc) + '" /></label>' +
            '<p class="ct-edit-err" hidden></p>' +
            '<div class="ct-edit-acts">' +
              (!isNew && ed.id !== 'me' ? '<button type="button" class="ct-btn ct-btn-danger" data-ct-del>删除联系人</button>' : '') +
              '<span class="sp"></span>' +
              '<button type="button" class="ct-btn" data-ct-cancel>取消</button>' +
              '<button type="button" class="ct-btn ct-btn-pri" data-ct-save>保存</button>' +
            '</div>' +
            '<p class="ct-edit-tip">头像与资料只存在本机浏览器，不上传、不占站点流量</p>' +
          '</div>' +
        '</div>';
      }
      function paint() {
        var X = XC();
        if (!X) { bodyEl.innerHTML = '<div class="contacts"><p style="padding:20px">通讯录模块尚未就绪，请刷新页面</p></div>'; return; }
        var ppl = X.people();
        var has = false;
        for (var i = 0; i < ppl.length; i++) if (ppl[i].id === sel) has = true;
        if (!has) sel = 'me';
        var list = ppl.map(function (m) {
          return '<button class="ct-item' + (m.id === sel ? ' on' : '') + '" data-ct="' + escAttr(m.id) + '">' +
            '<span class="mini"><img src="' + avOf(m.id) + '" alt="" /></span>' +
            '<span class="nm-wrap">' + escHtml(m.nm) + '</span></button>';
        }).join('');
        var cards = ppl.map(function (m) {
          var callAttr = m.id === 'me' ? ' data-call="me"' : '';
          return '<div class="ct-card" data-card="' + escAttr(m.id) + '"' + (m.id === sel ? '' : ' style="display:none"') + '>' +
            '<img class="big-avatar" src="' + avOf(m.id) + '" alt="' + escAttr(m.nm) + ' 头像" />' +
            '<h3>' + escHtml(m.nm) + (m.isMe ? '<span class="ct-badge-me">本人</span>' : '') + '</h3>' +
            (m.en ? '<p class="ct-en">' + escHtml(m.en) + '</p>' : '') +
            '<p class="role">' + escHtml(m.role) + '</p>' +
            '<div class="ct-actions">' +
            '<button class="ct-action" type="button" aria-label="信息"><img src="os/icons/ctl/ct-msg.svg" alt="" /></button>' +
            '<button class="ct-action ct-call-action" type="button" aria-label="拨打' + escAttr(m.nm) + '"' + callAttr + '><img src="os/icons/ctl/ct-call.svg" alt="" /></button>' +
            '<button class="ct-action" type="button" aria-label="视频"><img src="os/icons/ctl/ct-video.svg" alt="" /></button>' +
            '<button class="ct-action" type="button" aria-label="邮件"><img src="os/icons/ctl/ct-mail.svg" alt="" /></button>' +
            '</div>' +
            '<div class="ct-group">' +
            '<div class="fld"><span class="k">简介</span><span class="v">' + escHtml(m.bio) + '</span></div>' +
            '<div class="fld"><span class="k">坐标</span><span class="v">' + escHtml(m.loc) + '</span></div>' +
            '</div></div>';
        }).join('');
        var me = X.me();
        bodyEl.innerHTML = '<div class="contacts">' +
          '<nav class="ct-list">' + list + '<p class="ct-count">' + ppl.length + ' 张名片</p></nav>' +
          '<div class="ct-detail">' + cards +
          '<div class="ct-call-screen" hidden>' +
          '<div class="ct-call-orb"><span></span><span></span><img class="ct-call-avatar" src="' + avOf('me') + '" alt="" /></div>' +
          '<p class="ct-call-chip">音频通话</p>' +
          '<h3 class="ct-call-name">' + escHtml(me.nm) + '</h3>' +
          '<p class="ct-call-status">正在呼叫...</p>' +
          '<button class="ct-hang" type="button" aria-label="挂断"><img src="os/icons/ctl/ct-call.svg" alt="" /></button>' +
          '</div></div>' +
          (ed ? editorHtml() : '') +
          '</div>';
      }
      function openEditor(id) {
        ed = { id: id, file: null, clearAv: false, avPrev: '' };
        paint();
        var inp = el.querySelector('.ct-edit input[data-ct-f="nm"]');
        if (inp) { try { inp.focus(); } catch (e) {} }
      }
      function closeEditor() {
        if (ed && ed.avPrev) { try { URL.revokeObjectURL(ed.avPrev); } catch (e) {} }
        ed = null;
      }
      function callEls() {
        return { screen: el.querySelector('.ct-call-screen'), status: el.querySelector('.ct-call-status') };
      }
      function stopCallAudio() {
        if (callAudio) {
          try {
            callAudio.pause();
            callAudio.currentTime = 0;
            callAudio.muted = true;
            callAudio.removeAttribute('src');
            callAudio.load();
          } catch (e) {}
          callAudio = null;
        }
        if (callTimer) {
          clearTimeout(callTimer);
          callTimer = null;
        }
      }
      function showContactCard(key) {
        var cs = callEls();
        if (cs.screen) cs.screen.hidden = true;
        el.querySelectorAll('.ct-card').forEach(function (c) {
          c.style.display = c.getAttribute('data-card') === key ? '' : 'none';
        });
      }
      function setCallState(text, cls) {
        var cs = callEls();
        if (!cs.screen || !cs.status) return;
        cs.screen.classList.remove('dialing', 'connected', 'ended');
        cs.screen.classList.add(cls);
        cs.status.textContent = text;
      }
      function hangUp(run) {
        if (run && run !== callRun) return;
        callRun += 1;
        stopCallAudio();
        setCallState('已挂断', 'ended');
        callTimer = setTimeout(function () { showContactCard(sel); }, 900);
      }
      function scheduleClipEnd(run, done, ms) {
        if (callTimer) clearTimeout(callTimer);
        callTimer = setTimeout(function () {
          callTimer = null;
          if (run === callRun) done();
        }, ms);
      }
      function playClip(audio, run, ms, done) {
        callAudio = audio;
        audio.currentTime = 0;
        audio.addEventListener('ended', function () {
          if (callTimer) {
            clearTimeout(callTimer);
            callTimer = null;
          }
          if (run === callRun) done();
        }, { once: true });
        var p = audio.play();
        if (p && p.catch) p.catch(function () {
          if (run === callRun) scheduleClipEnd(run, done, ms);
        });
      }
      function startMeCall() {
        callRun += 1;
        var run = callRun;
        stopCallAudio();
        showContactCard('');
        var cs = callEls();
        if (cs.screen) {
          cs.screen.hidden = false;
          cs.screen.scrollIntoView({ block: 'start' });
        }
        setCallState('正在呼叫...', 'dialing');
        playClip(new Audio(CALL_DIALING), run, CALL_DIALING_MS, function () {
          setCallState('已接通', 'connected');
          playClip(new Audio(CALL_CONNECTED), run, CALL_CONNECTED_MS, function () { hangUp(run); });
        });
      }
      function saveEditor() {
        var X = XC();
        if (!ed || !X) return;
        var box = el.querySelector('.ct-edit');
        if (!box) return;
        var val = function (k) { var n = box.querySelector('[data-ct-f="' + k + '"]'); return n ? n.value : ''; };
        var vals = { nm: val('nm'), en: val('en'), role: val('role'), bio: val('bio'), loc: val('loc') };
        if (!String(vals.nm).replace(/\s+/g, '')) {
          errMsg('姓名不能为空');
          var inp = box.querySelector('[data-ct-f="nm"]');
          if (inp) inp.focus();
          return;
        }
        errMsg('');
        var isNew = ed.id === 'new';
        var target = isNew ? X.add(vals) : (X.update(ed.id, vals), ed.id);
        var after = function () { closeEditor(); sel = target; paint(); };
        if (ed.file) {
          X.setAvatar(target, ed.file).then(after, function (err) {
            var m = err && err.message;
            if (isNew) { closeEditor(); sel = target; paint(); }
            else errMsg(m === 'toobig' ? '头像图片超过 20MB，请换一张小一点的' : '头像保存失败（可能图片格式不支持或存储空间不足）');
          });
        } else if (ed.clearAv) {
          X.clearAvatar(target).then(after, after);
        } else {
          after();
        }
      }
      el.addEventListener('click', function (e) {
        var t = e.target;
        var it = t.closest('.ct-item[data-ct]');
        if (it) { if (!ed) { sel = it.getAttribute('data-ct'); paint(); } return; }
        if (t.closest('[data-ct-edit]')) { if (!ed && XC()) openEditor(sel); return; }
        if (t.closest('[data-ct-add]')) { if (!ed && XC()) openEditor('new'); return; }
        if (t.closest('[data-ct-cancel]')) { closeEditor(); paint(); return; }
        if (t.closest('[data-ct-del]')) {
          if (!ed || ed.id === 'me' || ed.id === 'new') return;
          var who = XC() && XC().find(ed.id);
          if (!who) { closeEditor(); paint(); return; }
          if (!window.confirm('删除「' + who.nm + '」这张名片？')) return;
          var did = ed.id;
          closeEditor();
          XC().remove(did);
          if (sel === did) sel = 'me';
          paint();
          return;
        }
        if (t.closest('[data-ct-avpick]')) {
          var fi = el.querySelector('.ct-edit input[data-ct-avfile]');
          if (fi) { fi.value = ''; fi.click(); }
          return;
        }
        if (t.closest('[data-ct-avrm]')) {
          if (!ed) return;
          if (ed.avPrev) { try { URL.revokeObjectURL(ed.avPrev); } catch (err) {} }
          ed.file = null; ed.avPrev = ''; ed.clearAv = true;
          var im = el.querySelector('[data-ct-avimg]');
          if (im) im.src = ed.id === 'new' ? CT_AV_EMPTY : avOf(ed.id, true);
          return;
        }
        if (t.closest('[data-ct-save]')) { saveEditor(); return; }
        if (t.closest('.ct-call-action[data-call]')) { startMeCall(); return; }
        if (t.closest('.ct-hang')) { hangUp(); return; }
      });
      el.addEventListener('change', function (e) {
        var inp = e.target;
        if (!inp || !inp.matches || !inp.matches('input[data-ct-avfile]')) return;
        var f = inp.files && inp.files[0];
        if (!f || !ed) return;
        if (!/^image\//.test(f.type || '')) { errMsg('请选择图片文件'); return; }
        if (ed.avPrev) { try { URL.revokeObjectURL(ed.avPrev); } catch (err) {} }
        ed.file = f; ed.clearAv = false;
        ed.avPrev = URL.createObjectURL(f);
        var im = el.querySelector('[data-ct-avimg]');
        if (im) im.src = ed.avPrev;
        errMsg('');
      });
      // 换头像（异步读库完毕）/ 另一标签页改名片：未在编辑中就重绘
      document.addEventListener('xz-contacts', function () {
        if (!el.isConnected || ed) return;
        paint();
      });
      paint();
    }
  }

  var openSeq = 0;
  window.XZApps = {
    /* Dock 的豆包 / 元宝搜索：复用 Safari 单窗口，在其中开一个内嵌标签 */
    openUrl: function (url, title) {
      fxLaunchUrl = url;                       // 新建窗口时让 wire 跳过默认主页切换
      var el = window.XZApps.open('fx');
      fxLaunchUrl = null;                      // wire 是同步执行的，用完即清
      if (!el) return;
      if (el.__fxOpenUrl) el.__fxOpenUrl(url, title);
      else {
        // 极少数情况窗口已存在但还没 wire：等一帧再试，或退回地址栏
        setTimeout(function () {
          if (el.__fxOpenUrl) el.__fxOpenUrl(url, title);
          else { var u = el.querySelector('#fx-url'); if (u) { u.value = url; u.dispatchEvent(new Event('keydown', { key: 'Enter', bubbles: true })); } }
        }, 60);
      }
    },
    open: function (id, pos) {
      var app = APPS[id];
      if (!app) return;
      // 记一笔「最近打开」（Dock 右侧最近区用）；dock.js 的 recordRecent 内部已去重，重复调用无害
      if (window.XZDock && typeof window.XZDock.recordRecent === 'function') window.XZDock.recordRecent(id);
      // 系统设置「Safari ▸ 关闭默认站点」：开启后（html[data-fx-blank="1"]）打开 Safari 只给空白新标签页，
      // 与点「新窗口」同款（freshBrowserHtml），仍用键 fx 保持单窗口语义
      if (id === 'fx' && !pos && document.documentElement.getAttribute('data-fx-blank') === '1') {
        pos = { title: 'Safari · 浏览器', html: freshBrowserHtml(), barHtml: webBarHtml('') };
      }
      var opts = pos ? Object.assign({}, app, pos) : app;
      var el = window.XZWM.open(id, opts.title || app.title, opts.html || app.html, opts);
      if (el && !el.__wired) { el.__wired = true; wire(id, el); }
      return el;
    },
    /* 同一应用再开一个窗口（Safari 新窗口用）：pos 可覆盖 title / html / barHtml */
    openNew: function (id, pos) {
      var app = APPS[id];
      if (!app) return;
      openSeq += 1;
      var p = pos || {};
      var opts = Object.assign({}, app, p, { key: id + '#' + openSeq });
      var el = window.XZWM.open(id, p.title || app.title, p.html || app.html, opts);
      if (el && !el.__wired) { el.__wired = true; wire(id, el); }
      return el;
    }
  };
})();
