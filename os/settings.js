// Aunger OS · 小工具：系统设置（macOS 风格左栏导航）
// 管五组：外观（深浅 / 壁纸，含自定义本地壁纸）、桌面与程序坞（时钟秒、程序坞自动隐藏、程序坞图标显隐）、
// 桌面小组件（时钟/日历/天气/便签摘要开关与位置复位，由 os/widgets.js 的 XZWidgets 提供）、
// Safari 浏览器（关闭默认站点，空白新标签启动）、关于。
// 设置写 localStorage['xz.settings.v1']，并同步 html[data-*]；首帧恢复由 desktop.html 头部内联脚本负责。
// 自定义壁纸的图片存 IndexedDB，由 os/wallpaper.js（window.XZWall）读写；这里只管选图、压缩提示和状态。
// 程序坞图标清单与渲染在 os/dock.js（window.XZDock），这里只负责开关与计数；保存后派发 xz-settings 事件让 Dock 重绘。
// 懒加载：启动台 / Dock / 菜单栏点开才拉这个文件；样式在 os/miniapps.css，壁纸变量在 os/os.css。
(function () {
  if (window.XZSettings) return;

  var KEY = 'xz.settings.v1';
  var WALLS = [
    { id: 'aunger', name: '澄蓝' },
    { id: 'fin', name: '流光' },
    { id: 'dawn', name: '晨曦' },
    { id: 'aurora', name: '极光' },
    { id: 'ocean', name: '深海' },
    { id: 'mint', name: '薄荷' },
    { id: 'fog', name: '雾白' }
  ];
  var DEFAULTS = { wall: 'aunger', theme: 'dark', seconds: false, dockAuto: false, fxBlank: true, dock: null, fresh: true, links: null };
  // 「前往」菜单可编辑快捷站点（2026-12-31）：默认两项，可增删改名改址，最多 8 条
  var DEFAULT_LINKS = [
    { name: '个人主页', url: 'https://l1n2.com' },
    { name: '私藏好站', url: 'https://nav.l1n2.com' }
  ];
  var MAX_LINKS = 8;
  var MAX_LINK_NAME = 16;
  var MIG_KEY = 'xz.settings.freshv2';   // 二期一次性迁移：老存档默认转为清爽，之后尊重用户手动切换
  // 一键清爽：默认打开。只隐藏通讯录并关闭 Safari 默认站点；访达是 OS磁盘 入口，始终保留不被隐藏。
  var FRESH_TARGETS = ['team'];
  var GROUPS = [
    { id: 'sys', name: '系统应用' },
    { id: 'mini', name: '小工具' },
    { id: 'link', name: '外链' }
  ];

  // window.XZDock 由 desktop.html 同步引入的 os/dock.js 提供
  function DK() {
    return window.XZDock || { items: [], default: [], max: 16, read: function () { return []; } };
  }

  // 快捷站点 URL 规范：只放行 http/https，拒空白与畸形地址（防 javascript: 等注入）
  function normLinkUrl(v) {
    var u = String(v == null ? '' : v).trim();
    if (!/^https?:\/\//i.test(u) || /\s/.test(u)) return '';
    try {
      var p = new URL(u);
      if ((p.protocol !== 'http:' && p.protocol !== 'https:') || !p.hostname) return '';
      return u;
    } catch (e) { return ''; }
  }
  function readLinks(raw) {
    var def = function () { return DEFAULT_LINKS.map(function (l) { return { name: l.name, url: l.url }; }); };
    if (raw === null || raw === undefined || !Array.isArray(raw)) return def();
    var out = [];
    raw.slice(0, MAX_LINKS).forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var url = normLinkUrl(it.url);
      if (!url) return;
      var name = String(it.name == null ? '' : it.name).replace(/\s+/g, ' ').trim();
      if (!name) {
        try { name = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { name = '站点'; }
      }
      out.push({ name: name.slice(0, MAX_LINK_NAME), url: url });
    });
    return out;
  }

  function read() {
    var dk = DK();
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    // 二期一次性迁移：老存档默认转为清爽（Safari 空白 + 隐藏通讯录），之后尊重用户手动切换
    var migrated = false;
    try { migrated = localStorage.getItem(MIG_KEY) === '1'; } catch (e) {}
    if (!migrated) {
      s.fxBlank = true; s.fresh = true;
      var base = Array.isArray(s.dock) ? s.dock.slice() : (dk.default || []).slice();
      s.dock = base.filter(function (id) { return FRESH_TARGETS.indexOf(id) < 0; });
      try { localStorage.setItem(KEY, JSON.stringify(s)); localStorage.setItem(MIG_KEY, '1'); } catch (e) {}
    }
    var wall = DEFAULTS.wall;
    for (var i = 0; i < WALLS.length; i++) if (WALLS[i].id === s.wall) wall = s.wall;
    if (s.wall === 'custom') wall = 'custom';   // 自定义壁纸：图片在 IndexedDB，读取失败时由 XZWall 回退澄蓝
    var dock = null;
    if (Array.isArray(s.dock)) {
      // 2026-12-18：保留存储顺序（Dock 支持拖拽换位），只做合法校验、去重、启动台固定首位；不再按 items 固定顺序重排
      var seen = {}, out = [];
      s.dock.forEach(function (id) {
        if (seen[id]) return;
        if (id === 'launchpad' || dk.items.some(function (it) { return it.id === id; })) { out.push(id); seen[id] = 1; }
      });
      dock = out.filter(function (id) { return id !== 'launchpad'; });
      dock.unshift('launchpad');
    }
    return {
      wall: wall,
      theme: s.theme === 'light' ? 'light' : (s.theme === 'auto' ? 'auto' : 'dark'),
      seconds: !!s.seconds,
      dockAuto: !!s.dockAuto,
      fxBlank: !!s.fxBlank,
      dock: dock,
      fresh: !!s.fresh,
      links: readLinks(s.links)
    };
  }

  // 外观模式：dark / light / auto（自动 = 跟随系统 prefers-color-scheme）
  function effectiveTheme(t) {
    if (t !== 'auto') return t === 'light' ? 'light' : 'dark';
    var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
    return (mq && mq.matches) ? 'light' : 'dark';
  }

  function apply(s) {
    var d = document.documentElement;
    d.setAttribute('data-wall', s.wall);
    d.setAttribute('data-theme', effectiveTheme(s.theme));
    if (s.seconds) d.setAttribute('data-seconds', '1'); else d.removeAttribute('data-seconds');
    if (s.dockAuto) d.setAttribute('data-dock-auto', '1'); else d.removeAttribute('data-dock-auto');
    if (s.fxBlank) d.setAttribute('data-fx-blank', '1'); else d.removeAttribute('data-fx-blank');
    // 自定义壁纸：图片地址由 XZWall 挂在 html 内联 --wall 上；换回内置壁纸时清掉内联值
    if (s.wall === 'custom') { if (window.XZWall) window.XZWall.reapply(); }
    else d.style.removeProperty('--wall');
  }

  function save(patch) {
    var s = read();
    for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) s[k] = patch[k];
    if (patch.dock === null) s.dock = null;   // 明确写 null，表示回到默认图标列表
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    apply(s);
    document.dispatchEvent(new CustomEvent('xz-settings', { detail: s }));
    return s;
  }

  apply(read());

  var ICON_APPEAR = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M8 2.4a5.6 5.6 0 0 0 0 11.2z" fill="currentColor" stroke="none"/></svg>';
  var ICON_DESK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.8" y="2.6" width="12.4" height="8.2" rx="1.6"/><path d="M5.4 13.4h5.2M8 10.8v2.6"/></svg>';
  var ICON_INFO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="M8 7.4v3.4"/><circle cx="8" cy="5.1" r="0.7" fill="currentColor" stroke="none"/></svg>';
  var ICON_WIDGET = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1.2"/><rect x="9" y="2" width="5" height="5" rx="1.2"/><rect x="2" y="9" width="5" height="5" rx="1.2"/><rect x="9" y="9" width="5" height="5" rx="1.2"/></svg>';
  var ICON_GENERAL = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 4.2h12M2 8h12M2 11.8h12"/><circle cx="5.2" cy="4.2" r="1.7" fill="currentColor" stroke="none"/><circle cx="10.4" cy="8" r="1.7" fill="currentColor" stroke="none"/><circle cx="6.6" cy="11.8" r="1.7" fill="currentColor" stroke="none"/></svg>';
  var ICON_DOC = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.8" y="3" width="12.4" height="10" rx="2"/><path d="M1.8 6.4h12.4"/><circle cx="4.4" cy="10.2" r="0.7" fill="currentColor" stroke="none"/></svg>';
  var ICON_GITHUB = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

  function dockHtml() {
    var dk = DK();
    return GROUPS.map(function (g) {
      var items = dk.items.filter(function (it) { return it.group === g.id && !(window.XZSysVol && window.XZSysVol.isOff('desktop', it.id)); });
      if (!items.length) return '';
      return '<div class="s-dk-group">' + g.name + '</div>' +
        '<div class="s-dkgrid">' + items.map(function (it) {
          return '<button type="button" class="s-dk" data-dock="' + it.id + '" role="switch" aria-checked="false" title="' + it.name + '">' +
            '<img src="' + it.icon + '" alt="" draggable="false" />' +
            '<span class="s-dk-nm">' + it.name + '</span>' +
            '<i class="s-dk-sw" aria-hidden="true"></i></button>';
        }).join('') + '</div>';
    }).join('');
  }

  function html() {
    var dk = DK();
    var wallBtns = WALLS.map(function (w) {
      return '<button type="button" class="s-wall" data-wall="' + w.id + '">' +
        '<span class="s-thumb" data-w="' + w.id + '"></span><b>' + w.name + '</b></button>';
    }).join('');
    return '' +
      '<div class="s-app" tabindex="-1">' +
        '<aside class="s-side">' +
          '<div class="s-brand">系统设置</div>' +
          '<button type="button" class="s-nav on" data-tab="look"><span class="s-nic p1">' + ICON_APPEAR + '</span>外观</button>' +
          '<button type="button" class="s-nav" data-tab="desk"><span class="s-nic p2">' + ICON_DESK + '</span>桌面与程序坞</button>' +
          '<button type="button" class="s-nav" data-tab="widgets"><span class="s-nic p5">' + ICON_WIDGET + '</span>桌面小组件</button>' +
          '<button type="button" class="s-nav" data-tab="safari"><img class="s-nic-img" src="os/icons/safari.png" alt="" draggable="false" />浏览器</button>' +
          '<button type="button" class="s-nav" data-tab="general"><span class="s-nic p4">' + ICON_GENERAL + '</span>通用</button>' +
          '<button type="button" class="s-nav" data-tab="sysvol"><span class="s-nic p2">' + ICON_DOC + '</span>系统卷</button>' +
          '<button type="button" class="s-nav" data-tab="about"><span class="s-nic p3">' + ICON_INFO + '</span>关于</button>' +
          '<div class="s-side-foot">设置自动保存，<br>仅存于此浏览器</div>' +
        '</aside>' +
        '<div class="s-main">' +
          '<section class="s-pane on" data-pane="look">' +
            '<h2 class="s-h">外观</h2>' +
            '<div class="s-sub">外观模式</div>' +
            '<div class="s-mode" role="group" aria-label="外观模式">' +
              '<button type="button" data-theme="dark"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M13.4 9.6A5.8 5.8 0 0 1 6.4 2.6a5.9 5.9 0 1 0 7 7z"/></svg>深色</button>' +
              '<button type="button" data-theme="light"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1.4v1.4M8 13.2v1.4M1.4 8h1.4M13.2 8h1.4M3.3 3.3l1 1M11.7 11.7l1 1M12.7 3.3l-1 1M4.3 11.7l-1 1"/></svg>浅色</button>' +
              '<button type="button" data-theme="auto" aria-label="自动（跟随系统）" title="跟随系统外观，日间自动切浅色、夜间自动切深色"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.8" y="2.6" width="12.4" height="8.2" rx="1.6"/><path d="M5.4 13.4h5.2M8 10.8v2.6"/></svg>自动</button>' +
            '</div>' +
            '<div class="s-sub">壁纸</div>' +
            '<div class="s-walls" role="group" aria-label="壁纸">' + wallBtns +
              '<button type="button" class="s-wall s-wall-cus" data-wall="custom" title="从本机选一张图片作为壁纸">' +
                '<span class="s-thumb" data-w="custom"></span><b>自定义</b></button>' +
            '</div>' +
            '<div class="s-cus no-has">' +
              '<p class="s-cus-info"></p>' +
              '<div class="s-cus-acts">' +
                '<button type="button" class="s-cus-btn s-cus-chg">更换图片</button>' +
                '<button type="button" class="s-cus-btn s-cus-rm">移除</button>' +
              '</div>' +
              '<input type="file" class="s-file" accept="image/*" tabindex="-1" aria-hidden="true" />' +
            '</div>' +
            '<div class="s-sub">我的名片</div>' +
            '<div class="s-me">' +
              '<img class="s-me-av" data-meav src="os/avatars/aunger.jpg?v=20261210-2" alt="头像预览" />' +
              '<div class="s-me-txt">' +
                '<b>我的头像<small>换了它，锁屏、通讯录本人卡与我的名片一起换</small></b>' +
                '<div class="s-me-acts">' +
                  '<button type="button" class="s-cus-btn" data-meavchg>更换头像</button>' +
                  '<button type="button" class="s-cus-btn s-cus-rm" data-meavrm>恢复默认</button>' +
                '</div>' +
              '</div>' +
              '<input type="file" class="s-mefile" accept="image/*" tabindex="-1" aria-hidden="true" />' +
            '</div>' +
            '<div class="s-me-en">' +
              '<label class="s-me-lab" for="s-meen-inp">锁屏显示名（英文名）</label>' +
              '<div class="s-me-inrow">' +
                '<input type="text" id="s-meen-inp" class="s-me-inp" data-meen maxlength="24" placeholder="Aunger" autocomplete="off" />' +
                '<button type="button" class="s-cus-btn s-me-save" data-mesave disabled>保存</button>' +
              '</div>' +
              '<small class="s-me-tip">锁屏显示为「英文名 OS」，如 Jesen → Jesen OS；留空回退 Aunger OS。改名后全站品牌文案（菜单栏、关于、终端提示符等）一起跟着变。姓名、头衔、简介等到通讯录里改。</small>' +
            '</div>' +
          '</section>' +
          '<section class="s-pane" data-pane="desk">' +
            '<h2 class="s-h">桌面与程序坞</h2>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>菜单栏时钟显示秒</b><small>菜单栏右上角显示到秒，如 16:47:30</small></div>' +
              '<button type="button" class="s-tg" role="switch" aria-label="菜单栏时钟显示秒" data-k="seconds"></button>' +
            '</div>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>程序坞自动隐藏</b><small>平时收起只留底部一条边，鼠标移到屏幕底部时滑出；关闭则常驻</small></div>' +
              '<button type="button" class="s-tg" role="switch" aria-label="程序坞自动隐藏" data-k="dockAuto"></button>' +
            '</div>' +
            '<div class="s-sub s-sub-dock"><span>程序坞图标</span><span class="s-dk-num">' + dk.default.length + ' / ' + dk.max + '</span></div>' +
            '<p class="s-dk-tip">点选要在程序坞里显示的图标。默认显示现有的 ' + dk.default.length + ' 个，可关掉换成小工具等；启动台是固定入口不能关闭；图标越多会自动缩小（每多 1 个缩 4px，最小 40px），最多 ' + dk.max + ' 个。</p>' +
            dockHtml() +
          '</section>' +
          '<section class="s-pane" data-pane="widgets">' +
            '<h2 class="s-h">桌面小组件</h2>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>时钟</b><small>桌面大号数字时间与日期，跟随系统时间</small></div>' +
              '<button type="button" class="s-tg" role="switch" aria-label="时钟小组件" data-wk="clock"></button>' +
            '</div>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>日历</b><small>当月月历，今天的日期高亮显示</small></div>' +
              '<button type="button" class="s-tg" role="switch" aria-label="日历小组件" data-wk="calendar"></button>' +
            '</div>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>天气</b><small>按所在时区匹配城市（默认北京）显示实时天气，可点卡片右上角定位键取当前位置；关闭后不再发起请求</small></div>' +
              '<button type="button" class="s-tg" role="switch" aria-label="天气小组件" data-wk="weather"></button>' +
            '</div>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>便签摘要</b><small>列出最近 3 张便签的首行与总数，点其中一行即置顶打开那张便签，点卡片上的 ＋ 新建</small></div>' +
              '<button type="button" class="s-tg" role="switch" aria-label="便签摘要小组件" data-wk="notes"></button>' +
            '</div>' +
            '<div class="s-wrow">' +
              '<p class="s-note">卡片在桌面右上方，按住可拖动摆放并自动记住位置；位于窗口之下，打开应用窗口时被盖住属正常。</p>' +
              '<button type="button" class="s-cus-btn s-wpos-reset">恢复默认位置</button>' +
            '</div>' +
          '</section>' +
          '<section class="s-pane" data-pane="safari">' +
            '<h2 class="s-h">Safari 浏览器</h2>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>关闭默认站点</b><small>开启后，打开 Safari 只显示一张空白新标签页，不预置 Claude Fable、Claude Design 两个案例固定标签；关闭则预置这两枚固定标签，启动仍停在空白新标签页。</small></div>' +
              '<button type="button" class="s-tg" role="switch" aria-label="关闭默认站点" data-k="fxBlank"></button>' +
            '</div>' +
            '<p class="s-note">只影响之后新打开的 Safari 窗口，已经开着的窗口保持不变；地址栏、IP 检测和分享键照常可用。</p>' +
            '<div class="s-sub">前往菜单 · 快捷站点</div>' +
            '<p class="s-note">自定义菜单栏「前往」里的站点入口，可增删改名称与网址，最多 ' + MAX_LINKS + ' 条；只支持 http:// 或 https://，改完即生效，仅存于此浏览器。</p>' +
            '<div class="s-links" data-links></div>' +
            '<div class="s-links-acts">' +
              '<button type="button" class="s-cus-btn" data-link-add>添加站点</button>' +
              '<button type="button" class="s-cus-btn" data-link-reset>恢复默认</button>' +
            '</div>' +
          '</section>' +
          '<section class="s-pane" data-pane="general">' +
            '<h2 class="s-h">通用</h2>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>一键清爽模式</b><small>默认开启：隐藏程序坞里的通讯录，并关闭 Safari 默认站点（新开为空白标签）；访达是 OS磁盘 入口，始终保留。只拨这两项，不碰壁纸等其他设置，之后你仍可单独调整任意开关。</small></div>' +
              '<button type="button" class="s-tg" role="switch" aria-label="一键清爽模式" data-k="fresh"></button>' +
            '</div>' +
            '<div class="s-row">' +
              '<div class="s-row-txt"><b>离线缓存</b><small>提前把本站存到本机，断网也能打开；可一键或按需下载、清理，不影响正常上网</small></div>' +
              '<button type="button" class="s-cus-btn s-offline-open">打开</button>' +
            '</div>' +
          '</section>' +
          '<section class="s-pane" data-pane="sysvol">' +
            '<h2 class="s-h">系统卷</h2>' +
            '<p class="s-note">系统卷是只读的 OS 组件目录：列出启动台与程序坞用到的全部系统组件。「系统保护」白名单里的核心组件不可卸载；其余组件可卸载——只是从启动台、程序坞里隐藏，不删数据与文件，可随时重新安装。</p>' +
            '<div class="s-about s-sv-stats">' +
              '<div class="s-about-row"><span>系统组件</span><b class="s-sv-total">0 个</b></div>' +
              '<div class="s-about-row"><span>系统保护</span><b class="s-sv-prot">0 个</b></div>' +
              '<div class="s-about-row"><span>可卸载</span><b class="s-sv-rem">0 个</b></div>' +
              '<div class="s-about-row"><span>已卸载</span><b class="s-sv-off">0 个</b></div>' +
            '</div>' +
            '<div class="s-sub">组件清单</div>' +
            '<div class="sv-list" role="list"></div>' +
            '<div class="s-wrow">' +
              '<p class="s-note">一键还原：清空卸载记录，把全部可卸载组件装回原处；壁纸、程序坞排布等其他设置不受影响。</p>' +
              '<button type="button" class="s-cus-btn s-sv-restore">一键还原</button>' +
            '</div>' +
          '</section>' +
          '<section class="s-pane" data-pane="about">' +
            '<h2 class="s-h">关于</h2>' +
            '<div class="s-about">' +
              '<div class="s-about-row"><span>系统</span><b><span data-brand-os>Aunger OS</span> · 桌面版</b></div>' +
              '<div class="s-about-row"><span>启动台应用</span><b>13 个</b></div>' +
              '<div class="s-about-row"><span>程序坞图标</span><b class="s-about-dock">' + dk.default.length + ' / ' + dk.max + '</b></div>' +
              '<div class="s-about-row"><span>桌面小组件</span><b class="s-about-wk">4 / 4</b></div>' +
              '<div class="s-about-row"><span>资源版本</span><b>20261215-36</b></div>' +
            '</div>' +
            '<p class="s-note">所有设置保存在当前浏览器的本地存储（localStorage）里：刷新页面、关闭再打开浏览器都会保持；清除站点数据、无痕模式或换设备时恢复默认。</p>' +
            '<button type="button" class="s-reset">恢复默认设置</button>' +
            '<div class="s-gh">' +
              '<a class="s-gh-ico" href="https://github.com/aunger01/AungerOS" target="_blank" rel="noopener noreferrer" title="在 GitHub 查看源码" aria-label="在 GitHub 查看源码">' + ICON_GITHUB + '</a>' +
              '<span class="s-gh-txt" data-brand-copy>© 2026 Aunger OS. All Rights Reserved.</span>' +
            '</div>' +
          '</section>' +
        '</div>' +
        '<div class="s-toast" role="status" aria-live="polite"></div>' +
      '</div>';
  }

  // 系统卷清单（每次 sync 重绘；按钮点击走 el 上的委托，故重绘不丢事件）
  function svListHtml() {
    var V = window.XZSysVol;
    if (!V) return '<p class="s-note">系统卷模块尚未就绪，请刷新页面重试。</p>';
    return V.list('desktop').map(function (it) {
      var act = it.prot
        ? '<span class="sv-lock" title="系统保护白名单：核心组件不可卸载">系统保护</span>'
        : (it.off
          ? '<button type="button" class="s-cus-btn sv-btn" data-sv-install="' + it.key + '">重新安装</button>'
          : '<button type="button" class="s-cus-btn sv-btn sv-del" data-sv-uninstall="' + it.key + '">卸载</button>');
      return '<div class="sv-row' + (it.prot ? ' prot' : '') + (it.off ? ' off' : '') + '" role="listitem" data-svrow="' + it.key + '">' +
        '<span class="sv-nm">' + it.name + '</span>' +
        '<span class="sv-cat">' + it.catName + '</span>' +
        (it.off ? '<span class="sv-state">已卸载</span>' : '') +
        act + '</div>';
    }).join('');
  }

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // 快捷站点列表：数据签名不变就不重绘，避免打断输入焦点
  function syncLinks(el) {
    var box = el.querySelector('[data-links]');
    if (!box) return;
    var links = read().links;
    var sig = JSON.stringify(links);
    if (box.getAttribute('data-sig') === sig) return;
    box.setAttribute('data-sig', sig);
    box.innerHTML = links.map(function (l, i) {
      return '<div class="s-link-row" data-lrow="' + i + '">' +
        '<input type="text" class="s-me-inp s-link-nm" data-ln="' + i + '" maxlength="' + MAX_LINK_NAME + '" placeholder="名称" aria-label="快捷站点 ' + (i + 1) + ' 名称" value="' + escAttr(l.name) + '" />' +
        '<input type="text" class="s-me-inp s-link-url" data-lu="' + i + '" maxlength="300" placeholder="https://..." aria-label="快捷站点 ' + (i + 1) + ' 网址" value="' + escAttr(l.url) + '" />' +
        '<button type="button" class="s-cus-btn s-link-del" data-ldel="' + i + '" title="删除此站点" aria-label="删除快捷站点 ' + (i + 1) + '">×</button>' +
        '</div>';
    }).join('');
  }

  function sync(el) {
    var s = read();
    var dk = DK();
    var dockOn = s.dock || dk.default;
    var full = dockOn.length >= dk.max;
    [].slice.call(el.querySelectorAll('.s-nav')).forEach(function (b) {
      var on = b.getAttribute('data-tab') === (el.__sTab || 'look');
      b.classList.toggle('on', on);
    });
    [].slice.call(el.querySelectorAll('.s-pane')).forEach(function (p) {
      p.classList.toggle('on', p.getAttribute('data-pane') === (el.__sTab || 'look'));
    });
    [].slice.call(el.querySelectorAll('.s-mode button')).forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-theme') === s.theme);
      b.setAttribute('aria-pressed', b.getAttribute('data-theme') === s.theme ? 'true' : 'false');
    });
    [].slice.call(el.querySelectorAll('.s-wall')).forEach(function (b) {
      var on = b.getAttribute('data-wall') === s.wall;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    [].slice.call(el.querySelectorAll('.s-tg')).forEach(function (b) {
      var on = !!s[b.getAttribute('data-k')];
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    [].slice.call(el.querySelectorAll('.s-dk')).forEach(function (b) {
      var locked = b.getAttribute('data-dock') === 'launchpad';   // 启动台固定显示，不能关
      var on = locked || dockOn.indexOf(b.getAttribute('data-dock')) > -1;
      b.classList.toggle('on', on);
      b.classList.toggle('lock', locked);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      if (locked) b.setAttribute('aria-disabled', 'true');
      b.classList.toggle('full', !on && full);
    });
    var num = el.querySelector('.s-dk-num');
    if (num) num.textContent = dockOn.length + ' / ' + dk.max;
    var an = el.querySelector('.s-about-dock');
    if (an) an.textContent = dockOn.length + ' / ' + dk.max;
    if (window.XZSysVol) {
      var svBox = el.querySelector('.sv-list');
      if (svBox) svBox.innerHTML = svListHtml();
      var svs = window.XZSysVol.stats('desktop');
      var setSv = function (sel, v) { var n = el.querySelector(sel); if (n) n.textContent = v; };
      setSv('.s-sv-total', svs.total + ' 个');
      setSv('.s-sv-prot', svs.prot + ' 个');
      setSv('.s-sv-rem', svs.removable + ' 个');
      setSv('.s-sv-off', svs.off + ' 个');
    }
    // 自定义壁纸缩略图与说明
    if (window.XZWidgets) {
      [].slice.call(el.querySelectorAll('.s-tg[data-wk]')).forEach(function (b) {
        var won = window.XZWidgets.isOn(b.getAttribute('data-wk'));
        b.classList.toggle('on', won);
        b.setAttribute('aria-checked', won ? 'true' : 'false');
      });
      var aw = el.querySelector('.s-about-wk');
      if (aw) aw.textContent = window.XZWidgets.onCount() + ' / ' + window.XZWidgets.items.length;
    }
    var cusTile = el.querySelector('.s-wall[data-wall="custom"]');
    if (cusTile) {
      var u = window.XZWall && window.XZWall.url ? window.XZWall.url() : '';
      var th = cusTile.querySelector('.s-thumb');
      var has = !!u;
      if (th) {
        th.classList.toggle('has', has);
        th.style.backgroundImage = has ? 'url("' + u + '")' : '';
      }
      var box = el.querySelector('.s-cus');
      if (box) box.classList.toggle('no-has', !has);
      var info = el.querySelector('.s-cus-info');
      if (info) {
        info.textContent = has
          ? ('当前自定义壁纸约 ' + Math.max(1, Math.round(window.XZWall.size() / 1024)) + ' KB，只保存在本机浏览器，不上传、不占站点流量。')
          : '支持 JPG / PNG / WebP / GIF，自动压缩到长边 2560px 内，仅存本机、不上传';
      }
    }
    // 我的名片（头像 + 英文名）：与 os/contacts.js 的 XZContacts 同步
    if (window.XZContacts) {
      var XC = window.XZContacts, mm = XC.me();
      var av = el.querySelector('[data-meav]');
      if (av) { var wantAv = XC.avatar('me'); if (av.getAttribute('src') !== wantAv) av.src = wantAv; }
      var rm = el.querySelector('[data-meavrm]');
      if (rm) rm.disabled = !XC.hasCustom('me');
      var enInp = el.querySelector('[data-meen]');
      if (enInp && document.activeElement !== enInp) enInp.value = mm.en;
      var enSv = el.querySelector('[data-mesave]');
      if (enSv && enInp) enSv.disabled = meEnNorm(enInp.value) === (mm.en || '');
      if (XC.applyBrand) XC.applyBrand();   // 关于页 / 版权行等 data-brand* 文案同步
    }
    syncLinks(el);
  }

  // 英文名规范化：压缩空白、去首尾
  function meEnNorm(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }

  function toast(el, msg) {
    var t = el.querySelector('.s-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(el.__sToast);
    el.__sToast = setTimeout(function () { t.classList.remove('show'); }, 1700);
  }

  function wire(el) {
    el.__sTab = 'look';
    el.addEventListener('click', function (e) {
      var nav = e.target.closest('.s-nav');
      if (nav) { el.__sTab = nav.getAttribute('data-tab'); sync(el); return; }
      var th = e.target.closest('.s-mode button[data-theme]');
      if (th) { save({ theme: th.getAttribute('data-theme') }); sync(el); return; }
      var wl = e.target.closest('.s-wall[data-wall]');
      if (wl) {
        if (wl.getAttribute('data-wall') === 'custom' && !(window.XZWall && window.XZWall.has())) { pickWall(); return; }
        save({ wall: wl.getAttribute('data-wall') }); sync(el); return;
      }
      if (e.target.closest('.s-cus-chg') || e.target.closest('.s-cus-rm')) {
        if (e.target.closest('.s-cus-chg')) { pickWall(); return; }
        if (window.XZWall) window.XZWall.remove();
        save({ wall: DEFAULTS.wall }); sync(el);
        toast(el, '已移除自定义壁纸');
        return;
      }
      var wk = e.target.closest('.s-tg[data-wk]');
      if (wk) {
        if (window.XZWidgets) {
          var wid = wk.getAttribute('data-wk');
          window.XZWidgets.setOn(wid, !window.XZWidgets.isOn(wid));
        }
        sync(el);
        return;
      }
      if (e.target.closest('.s-wpos-reset')) {
        if (window.XZWidgets) window.XZWidgets.resetPos();
        toast(el, '已恢复小组件默认位置');
        return;
      }
      var tg = e.target.closest('.s-tg[data-k]');
      if (tg) {
        var k = tg.getAttribute('data-k');
        var s = read();
        // 一键清爽：一次性把四枚 Dock 图标与 Safari 默认站点拨到目标态，不锁定，用户仍可单独调整
        if (k === 'fresh') {
          var dko = DK();
          var on = !s.fresh;
          var list = (s.dock || dko.default).slice();
          if (on) {
            list = list.filter(function (id) { return FRESH_TARGETS.indexOf(id) < 0; });
          } else {
            // 关闭清爽：把隐藏项补回末尾，保留用户既有拖拽顺序
            FRESH_TARGETS.forEach(function (id) { if (list.indexOf(id) < 0) list.push(id); });
          }
          save({ dock: list, fxBlank: on, fresh: on });
          sync(el);
          toast(el, on ? '已开启清爽模式' : '已关闭清爽模式');
          return;
        }
        var patch = {};
        patch[k] = !s[k];
        save(patch);
        sync(el);
        return;
      }
      var dk = e.target.closest('.s-dk[data-dock]');
      if (dk) {
        var dko = DK();
        var did = dk.getAttribute('data-dock');
        if (did === 'launchpad') { toast(el, '启动台固定显示，不能关闭'); return; }
        var cur = read();
        var list = (cur.dock || dko.default).slice();
        var at = list.indexOf(did);
        if (at > -1) {
          list.splice(at, 1);
        } else {
          if (list.length >= dko.max) { toast(el, '程序坞最多放 ' + dko.max + ' 个图标'); return; }
          list.push(did);
        }
        // 保留用户拖拽后的顺序；新加的图标追加到末尾，移除的直接删，不再按固定顺序重排
        save({ dock: list });
        sync(el);
        return;
      }
      if (e.target.closest('.s-offline-open')) {
        if (window.XZOffline) window.XZOffline.open();
        else toast(el, '离线模块尚未就绪，请刷新页面重试');
        return;
      }
      // 快捷站点：添加 / 恢复默认 / 删除
      if (e.target.closest('[data-link-add]')) {
        var ls = read().links;
        if (ls.length >= MAX_LINKS) { toast(el, '快捷站点最多 ' + MAX_LINKS + ' 条'); return; }
        ls.push({ name: '新站点', url: 'https://example.com' });
        save({ links: ls });
        syncLinks(el);
        var lastNm = el.querySelector('[data-links] [data-lrow]:last-child [data-ln]');
        if (lastNm) { lastNm.focus(); lastNm.select(); }
        toast(el, '已添加，改好名称与网址后回车保存');
        return;
      }
      if (e.target.closest('[data-link-reset]')) {
        save({ links: null });
        syncLinks(el);
        toast(el, '已恢复默认快捷站点');
        return;
      }
      var ldel = e.target.closest('[data-ldel]');
      if (ldel) {
        var li = Number(ldel.getAttribute('data-ldel'));
        var larr = read().links.slice();
        var lrm = larr[li];
        if (!lrm) return;
        larr.splice(li, 1);
        save({ links: larr });
        syncLinks(el);
        toast(el, '已删除「' + lrm.name + '」');
        return;
      }
      // 我的名片：保存锁屏英文名（显式点「保存」或回车；点完同步到通讯录本人卡 / 锁屏 / 全站品牌文案）
      if (e.target.closest('[data-mesave]')) { saveMeEn(); return; }
      // 我的名片：换头像 / 恢复默认头像
      if (e.target.closest('[data-meavchg]')) {
        var mf = el.querySelector('.s-mefile');
        if (mf) { mf.value = ''; mf.click(); }
        return;
      }
      if (e.target.closest('[data-meavrm]')) {
        if (!window.XZContacts) { toast(el, '名片模块尚未就绪，请刷新页面重试'); return; }
        window.XZContacts.clearAvatar('me').then(function () { sync(el); toast(el, '已恢复默认头像'); });
        return;
      }
      var svb = e.target.closest('[data-sv-uninstall],[data-sv-install]');
      if (svb) {
        var Vsv = window.XZSysVol;
        if (!Vsv) { toast(el, '系统卷模块尚未就绪，请刷新页面重试'); return; }
        var svk = svb.getAttribute('data-sv-uninstall') || svb.getAttribute('data-sv-install');
        var svi = Vsv.list('desktop').filter(function (x) { return x.key === svk; })[0];
        var svn = svi ? svi.name : svk;
        if (svb.hasAttribute('data-sv-uninstall')) {
          if (Vsv.uninstall('desktop', svk)) { sync(el); toast(el, '已卸载「' + svn + '」，可在系统卷重新安装'); }
        } else if (Vsv.install('desktop', svk)) {
          sync(el); toast(el, '已重新安装「' + svn + '」');
        }
        return;
      }
      if (e.target.closest('.s-sv-restore')) {
        if (!window.XZSysVol) return;
        var svn2 = window.XZSysVol.restoreAll('desktop');
        sync(el);
        toast(el, svn2 ? ('已一键还原 ' + svn2 + ' 个组件') : '所有组件都在，无需还原');
        return;
      }
      if (e.target.closest('.s-reset')) {
        save({ wall: DEFAULTS.wall, theme: DEFAULTS.theme, seconds: DEFAULTS.seconds, dockAuto: DEFAULTS.dockAuto, fxBlank: DEFAULTS.fxBlank, dock: null, fresh: DEFAULTS.fresh, links: null });
        if (window.XZWidgets) window.XZWidgets.resetAll();
        sync(el);
        toast(el, '已恢复默认设置');
      }
    });
    // 选图：压缩 → 存 IndexedDB → 设为当前壁纸
    var fileInput = el.querySelector('.s-file');
    function pickWall() {
      if (!fileInput) return;
      if (!window.XZWall) { toast(el, '壁纸模块尚未就绪，请稍后再试'); return; }
      fileInput.value = '';
      fileInput.click();
    }
    if (fileInput) fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f || !window.XZWall) return;
      toast(el, '正在处理图片…');
      window.XZWall.prepare(f).then(function (r) {
        return window.XZWall.put(r.blob).then(function () {
          save({ wall: 'custom' });
          sync(el);
          var kb = function (n) { return Math.max(1, Math.round(n / 1024)) + ' KB'; };
          toast(el, r.compressed ? ('已压缩 ' + kb(r.origSize) + ' → ' + kb(r.size) + ' 并设为壁纸') : ('已设为壁纸（' + kb(r.size) + '）'));
        });
      }).catch(function (err) {
        var m = err && err.message;
        toast(el, m === 'toobig' ? '图片超过 40MB，请换一张小一点的' : '无法保存这张图片（可能存储空间不足或浏览器受限）');
      });
    });
    // 我的名片：选头像（压缩 → 存 IndexedDB → 广播 xz-contacts，锁屏 / 通讯录跟着换）
    var meFile = el.querySelector('.s-mefile');
    if (meFile) meFile.addEventListener('change', function () {
      var f = meFile.files && meFile.files[0];
      if (!f || !window.XZContacts) return;
      toast(el, '正在处理头像…');
      window.XZContacts.setAvatar('me', f).then(function (r) {
        sync(el);
        var kb = function (n) { return Math.max(1, Math.round(n / 1024)) + ' KB'; };
        toast(el, r.compressed ? ('已压缩 ' + kb(r.origSize) + ' → ' + kb(r.size) + ' 并换好头像') : ('已换好头像（' + kb(r.size) + '）'));
      }).catch(function (err) {
        var m = err && err.message;
        toast(el, m === 'toobig' ? '图片超过 20MB，请换一张小一点的' : m === 'notimage' ? '请选择图片文件' : '无法保存这张图片（可能存储空间不足或浏览器受限）');
      });
    });
    // 我的名片：锁屏英文名（点「保存」或回车才存；输入时只更新按钮可用态）
    var meEn = el.querySelector('[data-meen]');
    var meEnSave = el.querySelector('[data-mesave]');
    function refreshMeSave() {
      if (meEnSave && meEn && window.XZContacts) meEnSave.disabled = meEnNorm(meEn.value) === (window.XZContacts.me().en || '');
    }
    function saveMeEn() {
      if (!window.XZContacts || !meEn) return;
      var v = meEnNorm(meEn.value);
      var cur = window.XZContacts.me().en || '';
      if (v === cur) { refreshMeSave(); return; }
      window.XZContacts.saveMe({ en: v });
      meEn.value = v;
      meEn.blur();
      sync(el);
      toast(el, v ? ('已保存，锁屏显示「' + v + ' OS」，通讯录同步更新') : '已清空英文名，锁屏回退 Aunger OS');
    }
    if (meEn) {
      meEn.addEventListener('input', refreshMeSave);
      meEn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); saveMeEn(); }
      });
    }
    document.addEventListener('xz-contacts', function () { if (el.isConnected) sync(el); });
    // 首帧后 XZWall 从 IndexedDB 读完图会派发 xz-wall，刷新缩略图
    document.addEventListener('xz-wall', function () { if (el.isConnected) sync(el); });
    document.addEventListener('xz-widgets', function () { if (el.isConnected) sync(el); });
    document.addEventListener('xz-sysvol', function (e) { if (el.isConnected && (!e.detail || !e.detail.plat || e.detail.plat === 'desktop')) sync(el); });
    // 快捷站点：失焦或回车提交单行修改；网址非法则还原该行，不写坏存档
    el.addEventListener('change', function (e) {
      var inp = e.target.closest('.s-link-nm, .s-link-url');
      if (!inp) return;
      var row = inp.closest('[data-lrow]');
      var nmInp = row && row.querySelector('[data-ln]');
      var urlInp = row && row.querySelector('[data-lu]');
      if (!nmInp || !urlInp) return;
      var list = read().links;
      var old = list[Number(row.getAttribute('data-lrow'))];
      if (!old) return;
      var url = normLinkUrl(urlInp.value);
      if (!url) {
        toast(el, '网址仅支持 http:// 或 https://，已还原');
        nmInp.value = old.name; urlInp.value = old.url;
        return;
      }
      var name = String(nmInp.value || '').replace(/\s+/g, ' ').trim().slice(0, MAX_LINK_NAME) || old.name;
      var next = list.slice();
      next[Number(row.getAttribute('data-lrow'))] = { name: name, url: url };
      save({ links: next });
      nmInp.value = name; urlInp.value = url;
      syncLinks(el);
      toast(el, '已更新「' + name + '」');
    });
    el.addEventListener('keydown', function (e) {
      var inp = e.target.closest('.s-link-nm, .s-link-url');
      if (inp && e.key === 'Enter') { e.preventDefault(); inp.blur(); }
    });
    sync(el);
  }

  function openSettings(tab) {
    var el = window.XZWM.open('settings', '系统设置', html(), { klass: 'app-settings', width: 760, height: 560 });
    if (!el) return null;
    if (!el.__sWired) { el.__sWired = true; el.__sTab = 'look'; wire(el); }
    if (tab && ['look', 'desk', 'widgets', 'safari', 'general', 'sysvol', 'about'].indexOf(tab) > -1) el.__sTab = tab;
    sync(el);
    return el;
  }

  window.XZSettings = { open: openSettings, get: read, set: save };
})();
