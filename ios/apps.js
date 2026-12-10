// Aunger OS · iOS 端 App 视图与导航
(function () {
  var CONTENT = window.XZContent || {};
  var CALL_DIALING = 'os/media/call-dialing.m4a?v=20260612';
  var CALL_CONNECTED = 'os/media/call-connected.m4a?v=20260612';
  var CALL_DIALING_MS = 7660;
  var CALL_CONNECTED_MS = 6640;

  /* ---------- 小图标（currentColor SVG） ---------- */
  var SVG = {
    mag: '<svg viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8"></circle><path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path></svg>',
    mic: '<svg viewBox="0 0 20 20" fill="none"><rect x="7" y="2" width="6" height="10" rx="3" fill="currentColor"></rect><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"></path></svg>',
    cloud: '<svg viewBox="0 0 28 22" fill="none"><path d="M8 18.5h11.5a4.8 4.8 0 0 0 .8-9.54A7 7 0 0 0 7.2 6.9 5.3 5.3 0 0 0 8 18.5z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"></path><path d="M14 8.5v6.5m0 0-2.4-2.4M14 15l2.4-2.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    clock: '<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" fill="currentColor"></circle><path d="M11 6v5l3.2 2" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none"></path></svg>',
    folderP: '<svg viewBox="0 0 24 20"><path d="M2 4.5A2.5 2.5 0 0 1 4.5 2h4l2 2.5h8A2.5 2.5 0 0 1 21 7v8.5a2.5 2.5 0 0 1-2.5 2.5h-14A2.5 2.5 0 0 1 2 15.5z" fill="currentColor"></path><circle cx="9.5" cy="11" r="2" fill="#fff"></circle><path d="M5.5 16c.5-1.7 2.2-2.6 4-2.6s3.5.9 4 2.6z" fill="#fff"></path></svg>',
    folder: '<svg viewBox="0 0 24 20"><path d="M2 4.5A2.5 2.5 0 0 1 4.5 2h4l2 2.5h8A2.5 2.5 0 0 1 21 7v8.5a2.5 2.5 0 0 1-2.5 2.5h-14A2.5 2.5 0 0 1 2 15.5z" fill="currentColor"></path></svg>',
    phone: '<svg viewBox="0 0 22 22"><path d="M6.6 3.2 8.4 6c.4.6.3 1.3-.2 1.8L6.9 9.1a13 13 0 0 0 6 6l1.3-1.3c.5-.5 1.2-.6 1.8-.2l2.8 1.8c.7.5.8 1.5.2 2.1l-1.4 1.4c-.7.7-1.7 1-2.6.7C9.8 18 4 12.2 2.4 7c-.3-1 0-2 .7-2.6l1.4-1.4c.6-.6 1.6-.5 2.1.2z" fill="currentColor"></path></svg>',
    person: '<svg viewBox="0 0 22 22"><circle cx="11" cy="7.5" r="4" fill="currentColor"></circle><path d="M3.5 19c.8-3.6 4-5.5 7.5-5.5s6.7 1.9 7.5 5.5z" fill="currentColor"></path></svg>',
    keypad: (function () {
      var s = '<svg viewBox="0 0 22 22">';
      [4, 11, 18].forEach(function (y, yi) {
        [4, 11, 18].forEach(function (x) {
          if (yi === 2 && x !== 11) return;
          s += '<circle cx="' + x + '" cy="' + y + '" r="2.2" fill="currentColor"></circle>';
        });
      });
      return s + '</svg>';
    })()
  };

  var VIDEOS = (CONTENT.videos && CONTENT.videos.length) ? CONTENT.videos : [];
  var DOCS = (CONTENT.docs && CONTENT.docs.length) ? CONTENT.docs : [
    { title: 'Claude Design 可交互 PPT 实操手册', url: '#', source: '飞书' },
    { title: '三招去除图片 AI 味 操作清单', url: '#', source: '飞书' }
  ];
  var CASES = window.XZCases || {};
  var TEAM = [
    { id: 'dashi', nm: '安杰', letter: 'A', role: '创始人 · AI 实战应用探索家', av: 'os/avatars/aunger.jpg?v=20261210-2',
      bio: '擅长将复杂技术转化为实用工作流，把「看不懂」变成「马上用」。' },
    { id: 'hongdou', nm: '红豆', letter: 'H', role: '创始人 · 运营操盘手', av: 'os/avatars/hongdou.png',
      bio: '曾带领多个爆款产品从 0 到 1，最懂内容如何触达真实需求。' },
    { id: 'jadon7', nm: 'Jadon7', letter: 'J', role: '合伙人 · 多面体技术极客', av: 'os/avatars/jadon7.png',
      bio: '热衷于全球 AI 工具的体验、测评与教程，新工具第一手开箱。' }
  ];
  var FX = {
    fable: {
      wm: 'Claude Fable',
      h: '用 Claude Fable，<em>把故事做成作品</em>',
      cases: CASES.fable || []
    },
    design: {
      wm: 'Claude Design',
      h: '用 Claude Design，<em>把灵感做成界面</em>',
      cases: CASES.design || []
    }
  };
  var QRS = {
    wechat: { t: '公众号', img: 'os/qrs/gzh.webp', hint: '微信扫一扫，关注公众号' },
    shipinhao: { t: '视频号', img: 'os/qrs/shipinhao.webp', hint: '微信扫一扫，关注视频号' }
  };

  /* ---------- 模板 ---------- */
  function nav(backLabel, title) {
    return '<header class="nav"><button class="back" data-back><span class="chev">‹</span> ' + backLabel + '</button><b class="ttl">' + title + '</b></header>';
  }
  function attr(s) { return esc(s).replace(/"/g, '&quot;'); }
  function videosScr() {
    var rows = VIDEOS.map(function (v) {
      return '<a class="grow" href="' + attr(v.url) + '" target="_blank" rel="noopener">' +
        '<span class="vthumb">' + (v.cover ? '<img src="' + attr(v.cover) + '" alt="" loading="lazy" decoding="async" />' : '') + '<span class="play">▶</span></span>' +
        '<span><span class="fn">' + esc(v.title) + '</span><span class="fmeta">' + esc(v.platform || '视频') + ' · 完整教程</span></span>' +
        '<span class="chev">›</span></a>';
    }).join('');
    return '<div class="scr" id="scr-videos">' + nav('主屏', '教程视频') +
      '<div class="scr-body"><h1 class="big-title">教程视频</h1>' +
      '<p class="glabel">' + VIDEOS.length + ' 个视频 · 原始平台链接</p>' +
      '<div class="glist">' + rows + '</div></div></div>';
  }
  /* ---------- 文件 App：收藏浏览（私藏好站 / 下载合辑 / 文档 / 视频） ---------- */
  var COLS = window.XZCollections || {};
  var SITES = COLS.sites || [];
  var DRIVES = (COLS.drives || []).map(function (d, i) { d._i = i; return d; });
  var SITE_TREE = (function () {
    var t = {};
    SITES.forEach(function (s) {
      var c = s.cat || '其他';
      var sub = s.sub || '';
      t[c] = t[c] || { order: [], subs: {}, direct: [] };
      if (sub) {
        if (!t[c].subs[sub]) { t[c].subs[sub] = []; }
        t[c].subs[sub].push(s);
        if (t[c].order.indexOf(sub) < 0) t[c].order.push(sub);
      } else {
        t[c].direct.push(s);
      }
    });
    return t;
  })();
  var SITE_CATS = (COLS.cats || Object.keys(SITE_TREE)).filter(function (c) { return SITE_TREE[c]; });
  var DRIVE_BY_CAT = {}, DRIVE_ORDER = [];
  DRIVES.forEach(function (d) {
    var c = d.cat || '其他';
    if (!DRIVE_BY_CAT[c]) { DRIVE_BY_CAT[c] = []; DRIVE_ORDER.push(c); }
    DRIVE_BY_CAT[c].push(d);
  });
  var DRIVE_CATS = (COLS.driveCats || []).filter(function (c) { return DRIVE_BY_CAT[c]; });
  DRIVE_ORDER.forEach(function (c) { if (DRIVE_CATS.indexOf(c) < 0) DRIVE_CATS.push(c); });

  var fp = [];   // 文件 App 当前路径

  function foldIc() { return '<span class="fl-fold">' + SVG.folder + '</span>'; }
  function rowNav(key, name, meta) {
    return '<button class="fl-row" type="button" data-fnav="' + attr(key) + '">' + foldIc() +
      '<span class="col"><span class="fn">' + esc(name) + '</span>' +
      '<span class="fmeta">' + esc(meta) + '</span></span><span class="fchev">›</span></button>';
  }
  function rowRes(key, name, meta) {
    return '<button class="fl-row" type="button" data-fnav="' + attr(key) + '">' +
      '<span class="fl-doc fl-txt"></span><span class="col"><span class="fn">' + esc(name) + '</span>' +
      '<span class="fmeta">' + esc(meta) + '</span></span><span class="fchev">›</span></button>';
  }
  function rowOpen(url, name, meta, thumb) {
    return '<a class="fl-row" href="' + attr(url) + '" target="_blank" rel="noopener">' +
      (thumb || '<span class="fl-doc"></span>') +
      '<span class="col"><span class="fn">' + esc(name) + '</span>' +
      '<span class="fmeta">' + esc(meta) + '</span></span><span class="dl">' + SVG.cloud + '</span></a>';
  }

  function filesBody() {
    var p = fp;
    var title = '收藏', rows = '', hint = '';

    if (!p.length) {
      rows = rowNav('site', '私藏好站', SITES.length + ' 个站点 · ' + SITE_CATS.length + ' 个分类') +
        rowNav('drive', '下载合辑', DRIVES.length + ' 条资源 · ' + DRIVE_CATS.length + ' 个分类') +
        rowNav('doc', '教程文档', DOCS.length + ' 份文档') +
        rowNav('video', '教程视频', VIDEOS.length + ' 个视频');
      hint = '点文件夹逐层进入，点条目在新标签打开';

    } else if (p[0] === 'site' && p.length === 1) {
      title = '私藏好站';
      rows = SITE_CATS.map(function (c) {
        var n = siteCount(c);
        return rowNav('site|' + c, c, n + ' 个站点');
      }).join('');
      hint = SITE_CATS.length + ' 个分类 · 共 ' + SITES.length + ' 个站点';

    } else if (p[0] === 'site' && p.length === 2) {
      var t = SITE_TREE[p[1]] || { order: [], subs: {}, direct: [] };
      title = p[1];
      rows = t.order.map(function (sub) {
        return rowNav('site|' + p[1] + '|' + sub, sub, t.subs[sub].length + ' 个站点');
      }).join('') + t.direct.map(function (s) {
        return rowOpen(s.url, s.title, '直属站点');
      }).join('');
      hint = (t.order.length + t.direct.length) + ' 个文件夹/站点';

    } else if (p[0] === 'site' && p.length === 3) {
      var arr = (SITE_TREE[p[1]] && SITE_TREE[p[1]].subs[p[2]]) || [];
      title = p[2];
      rows = arr.map(function (s) { return rowOpen(s.url, s.title, s.source || ''); }).join('');
      hint = arr.length + ' 个站点 · 点击新标签打开';

    } else if (p[0] === 'drive' && p.length === 1) {
      title = '下载合辑';
      rows = DRIVE_CATS.map(function (c) {
        return rowNav('drive|' + c, c, DRIVE_BY_CAT[c].length + ' 条资源');
      }).join('');
      hint = DRIVES.length + ' 条资源 · ' + DRIVE_CATS.length + ' 个分类';

    } else if (p[0] === 'drive' && p.length === 2) {
      var list = DRIVE_BY_CAT[p[1]] || [];
      title = p[1];
      rows = list.map(function (d) {
        return rowRes('drive|' + p[1] + '|#' + d._i, d.title, (d.links || []).length + ' 条链接 · ' +
          (d.links || []).map(function (l) { return l.ch; }).slice(0, 3).join('、'));
      }).join('');
      hint = list.length + ' 条资源';

    } else if (p[0] === 'drive' && p.length === 3 && p[2].charAt(0) === '#') {
      var d = DRIVES[+p[2].slice(1)] || { title: p[2], links: [] };
      var links = d.links || [];
      title = d.title;
      rows = links.map(function (l, i) {
        return '<a class="fl-row" href="' + attr(l.url) + '" target="_blank" rel="noopener">' +
          '<span class="fl-num">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
          '<span class="col"><span class="fn">' + esc(l.ch || '下载') +
          (l.code ? '<span class="fl-code">码 ' + esc(l.code) + '</span>' : '') + '</span>' +
          '<span class="fmeta">' + esc(l.url) + '</span></span><span class="dl">' + SVG.cloud + '</span></a>';
      }).join('');
      if (d.note) rows += '<p class="fl-note">' + esc(d.note) + '</p>';
      hint = links.length + ' 条链接 · 提取码见各行';

    } else if (p[0] === 'doc') {
      title = '教程文档';
      rows = DOCS.map(function (x) { return rowOpen(x.url, x.title, '飞书文档 · ' + (x.source || '教程')); }).join('');
      hint = DOCS.length + ' 份文档';

    } else if (p[0] === 'video') {
      title = '教程视频';
      rows = VIDEOS.map(function (v) {
        var th = '<span class="fl-vthumb">' + (v.cover ? '<img src="' + attr(v.cover) + '" alt="" loading="lazy" decoding="async" />' : '') +
          '<span class="pl">▶</span></span>';
        return rowOpen(v.url, v.title, (v.platform || '视频') + ' · 点开原页面', th);
      }).join('');
      hint = VIDEOS.length + ' 个视频';
    }

    return '<h1 class="fl-title">' + esc(title || '收藏') + '</h1>' +
      '<div class="fl-search">' + SVG.mag + ' 搜索 <span class="mic">' + SVG.mic + '</span></div>' +
      rows + '<p class="fl-count">' + esc(hint) + '</p>';
  }

  function siteCount(cat) {
    var t = SITE_TREE[cat];
    if (!t) return 0;
    var n = t.direct.length;
    t.order.forEach(function (s) { n += t.subs[s].length; });
    return n;
  }

  function renderFiles() {
    var box = document.getElementById('fl-body');
    if (!box) return;
    box.innerHTML = filesBody();
    box.scrollTop = 0;
    var homeBtn = document.querySelector('#scr-doc [data-fhome]');
    if (homeBtn) homeBtn.style.display = fp.length ? '' : 'none';
  }

  function filesScr() {
    return '<div class="scr files" id="scr-doc">' +
      '<button class="fl-float lft" data-fback>‹</button>' +
      '<button class="fl-float rgt" type="button" data-fhome>收藏</button>' +
      '<div class="scr-body" id="fl-body"></div>' +
      '<div class="fl-tabwrap"><div class="fl-tabbar">' +
      '<button class="fl-tab on" type="button" data-ftab="root">' + SVG.folderP + '收藏</button>' +
      '<button class="fl-tab" type="button" data-ftab="video">' + SVG.clock + '视频</button>' +
      '<button class="fl-tab" type="button" data-ftab="doc">' + SVG.folder + '文档</button>' +
      '</div></div></div>';
  }

  /* 团队 → 联系人列表 */
  function teamScr() {
    var body = TEAM.map(function (m) {
      return '<p class="sec-letter">' + m.letter + '</p>' +
        '<button class="cts-row" data-member="' + m.id + '"><img src="' + m.av + '" alt="" /><span class="nm">' + m.nm + '</span></button>';
    }).join('');
    var alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('').join('<br>');
    return '<div class="scr cts" id="scr-team">' +
      '<button class="fl-float lft" data-back>‹</button>' +
      '<p class="cts-title">联系人</p>' +
      '<button class="fl-float rgt" type="button">＋</button>' +
      '<div class="scr-body">' +
      '<div class="me-row"><img src="os/avatars/aunger.jpg?v=20261210-2" alt="" /><span><span class="nm">Aunger OS</span><span class="sub">我的名片</span></span></div>' +
      body +
      '<p class="fl-count">3 张名片</p></div>' +
      '<div class="alpha-index">' + alpha + '</div>' +
      '<div class="fl-tabwrap"><div class="fl-tabbar">' +
      '<button class="fl-tab" type="button">' + SVG.phone + '通话</button>' +
      '<button class="fl-tab on" type="button">' + SVG.person + '通讯录</button>' +
      '<button class="fl-tab" type="button">' + SVG.keypad + '拨号键盘</button>' +
      '</div><button class="fl-circle" type="button">' + SVG.mag + '</button></div></div>';
  }
  /* 名片 → 液态玻璃 */
  function teamDetailScr() {
    return '<div class="scr ct-glass" id="scr-team-d">' +
      '<button class="fl-float lft" data-back>‹</button>' +
      '<button class="fl-float rgt pill" type="button">编辑</button>' +
      '<div class="cg-body" id="ct-detail-body"></div></div>';
  }
  function fillDetail(m) {
    var body = document.getElementById('ct-detail-body');
    body.classList.remove('is-calling');
    var dScr = document.getElementById('scr-team-d');
    if (dScr) dScr.classList.remove('in-call');
    var callAttr = m.id === 'dashi' ? ' data-ios-call="' + m.id + '"' : '';
    body.innerHTML =
      '<img class="cg-avatar" src="' + m.av + '" alt="' + m.nm + '" />' +
      '<h2 class="cg-name">' + m.nm + '</h2><p class="cg-role">' + m.role + '</p>' +
      '<div class="cg-acts">' +
      '<button type="button" aria-label="信息"><img src="os/icons/ctl/ct-msg.svg" alt="" /></button>' +
      '<button type="button" aria-label="拨打' + attr(m.nm) + '"' + callAttr + '><img src="os/icons/ctl/ct-call.svg" alt="" /></button>' +
      '<button type="button" aria-label="视频"><img src="os/icons/ctl/ct-video.svg" alt="" /></button>' +
      '<button type="button" aria-label="邮件"><img src="os/icons/ctl/ct-mail.svg" alt="" /></button>' +
      '</div>' +
      '<div class="cg-card"><div class="cg-photo"><img src="' + m.av + '" alt="" /><span class="t">联系人照片与海报</span><span class="chev">›</span></div></div>' +
      '<div class="cg-card">' +
      '<div class="cg-kv"><p class="k">简介</p><p class="v">' + m.bio + '</p></div>' +
      '<div class="cg-kv"><p class="k">坐标</p><p class="v">北京 · 来自头部互联网大厂</p></div>' +
      '</div>';
  }
  var iosCallAudio = null;
  var iosCallTimer = null;
  var iosCallRun = 0;
  var iosCallMember = null;
  function stopIOSCall() {
    if (iosCallAudio) {
      try {
        iosCallAudio.pause();
        iosCallAudio.currentTime = 0;
        iosCallAudio.muted = true;
        iosCallAudio.removeAttribute('src');
        iosCallAudio.load();
      } catch (e) {}
      iosCallAudio = null;
    }
    if (iosCallTimer) {
      clearTimeout(iosCallTimer);
      iosCallTimer = null;
    }
  }
  function fillCall(m, statusText, cls) {
    var body = document.getElementById('ct-detail-body');
    body.classList.add('is-calling');
    var callScr = document.getElementById('scr-team-d');
    if (callScr) callScr.classList.add('in-call');
    body.innerHTML =
      '<div class="cg-call ' + cls + '">' +
      '<div class="cg-call-orb"><span></span><span></span><img src="' + m.av + '" alt="" /></div>' +
      '<p class="cg-call-chip">音频通话</p>' +
      '<h2>' + m.nm + '</h2>' +
      '<p class="cg-call-status">' + statusText + '</p>' +
      '<button class="cg-hang" type="button" data-ios-hang aria-label="挂断">' + SVG.phone + '</button>' +
      '</div>';
  }
  function hangUpIOS(run) {
    if (run && run !== iosCallRun) return;
    iosCallRun += 1;
    stopIOSCall();
    if (iosCallMember) {
      fillCall(iosCallMember, '已挂断', 'ended');
      iosCallTimer = setTimeout(function () { fillDetail(iosCallMember); }, 900);
    }
  }
  function scheduleIOSClipEnd(run, done, ms) {
    if (iosCallTimer) clearTimeout(iosCallTimer);
    iosCallTimer = setTimeout(function () {
      iosCallTimer = null;
      if (run === iosCallRun) done();
    }, ms);
  }
  function playIOSClip(audio, run, ms, done) {
    iosCallAudio = audio;
    audio.currentTime = 0;
    audio.addEventListener('ended', function () {
      if (iosCallTimer) {
        clearTimeout(iosCallTimer);
        iosCallTimer = null;
      }
      if (run === iosCallRun) done();
    }, { once: true });
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      if (run === iosCallRun) scheduleIOSClipEnd(run, done, ms);
    });
  }
  function startIOSCall(id) {
    var m = TEAM.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    iosCallRun += 1;
    var run = iosCallRun;
    iosCallMember = m;
    stopIOSCall();
    fillCall(m, '正在呼叫...', 'dialing');
    playIOSClip(new Audio(CALL_DIALING), run, CALL_DIALING_MS, function () {
      fillCall(m, '已接通', 'connected');
      playIOSClip(new Audio(CALL_CONNECTED), run, CALL_CONNECTED_MS, function () { hangUpIOS(run); });
    });
  }
  function fxPane(key) {
    var f = FX[key];
    var cases = f.cases.map(function (c, i) {
      return '<a class="mcase" href="' + attr(c.url) + '" target="_blank" rel="noopener">' +
        '<span class="cov"><img src="' + attr(c.cover) + '" alt="" loading="lazy" decoding="async" /></span>' +
        '<span class="row"><span class="idx">CASE ' + String(i + 1).padStart(2, '0') + '</span><span class="nm">' + esc(c.title) + '</span><span class="go">→</span></span></a>';
    }).join('');
    return '<div class="cs-wrap fx-page pane-' + key + '" data-page="' + key + '">' +
      '<div class="cs-brand"><img src="os/icons/claude.svg" alt="" /><b>' + f.wm + '</b><span class="x">×</span><span class="by">Aunger OS</span></div>' +
      '<h1 class="cs-h-m">' + f.h + '</h1>' + cases + '</div>';
  }
  /* ---------- 仿 Safari：四页标签 + 底部工具条 + 标签面板 ---------- */
  var IP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5.6c0 4.3-2.9 7.9-7 9.4-4.1-1.5-7-5.1-7-9.4V6l7-3Z"/><path d="m9 12 2 2 4-4.5"/></svg>';
  var FX_ORDER = ['site', 'fable', 'design', 'ip'];
  var FX_PAGES = {
    site:   { name: '安杰主页', icon: 'os/icons/aunger-48.png', src: '/site/' },
    fable:  { name: 'Claude Fable', icon: 'os/icons/claude.svg' },
    design: { name: 'Claude Design', icon: 'os/icons/claude.svg' },
    ip:     { name: 'IP检测', icon: '', src: '/safeip/' }
  };
  var fxCur = 'site';
  var fxInited = false;
  function fxSheetHtml() {
    return '<h4>标签页 · ' + FX_ORDER.length + '</h4>' + FX_ORDER.map(function (k) {
      var p = FX_PAGES[k];
      var ico = p.icon
        ? '<img src="' + attr(p.icon) + '" alt="" />'
        : '<span class="fx-shield">' + IP_SVG + '</span>';
      return '<button class="fx-sheet-item" type="button" data-fxpage="' + k + '">' + ico +
        '<span>' + esc(p.name) + '</span><span class="ck">✓</span></button>';
    }).join('');
  }
  function fxGo(key) {
    var scr = document.getElementById('scr-fx');
    if (!scr || FX_ORDER.indexOf(key) < 0) return;
    fxCur = key;
    scr.querySelectorAll('.fx-page').forEach(function (p) {
      p.classList.toggle('on', p.getAttribute('data-page') === key);
    });
    var cfg = FX_PAGES[key];
    var pane = scr.querySelector('.fx-page[data-page="' + key + '"]');
    if (cfg.src && pane && !pane.querySelector('iframe')) {
      var f = document.createElement('iframe');
      f.className = 'fx-frame';
      f.setAttribute('src', cfg.src);
      f.setAttribute('title', cfg.name);
      pane.classList.add('frame');
      pane.appendChild(f);
    }
    var nameEl = scr.querySelector('.fx-name');
    if (nameEl) nameEl.textContent = cfg.name;
    var fav = scr.querySelector('.fx-pill .fx-fav');
    if (fav) {
      fav.src = cfg.icon || 'os/icons/aunger-48.png';
      fav.style.visibility = cfg.icon ? '' : 'hidden';
    }
    var i = FX_ORDER.indexOf(key);
    var prev = scr.querySelector('[data-fxnav="prev"]');
    var next = scr.querySelector('[data-fxnav="next"]');
    if (prev) prev.disabled = i <= 0;
    if (next) next.disabled = i >= FX_ORDER.length - 1;
    scr.querySelectorAll('[data-fxpage]').forEach(function (x) {
      x.classList.toggle('on', x.getAttribute('data-fxpage') === key);
    });
    fxSheet(false);
  }
  /* 主页 iframe 内点工具卡片 → 在仿 Safari 里动态开一个标签页（同案例体验） */
  var fxToolSeq = 0;
  function fxOpenTool(url, title) {
    var scr = document.getElementById('scr-fx');
    if (!scr) return;
    var key = null;
    FX_ORDER.forEach(function (k) {
      if (!key && FX_PAGES[k] && FX_PAGES[k].src === url) key = k; // 同一地址复用标签
    });
    if (!key) {
      key = 'tool' + (++fxToolSeq);
      FX_PAGES[key] = { name: title || '工具', icon: '', src: url };
      FX_ORDER.push(key);
      var body = scr.querySelector('.fx-body');
      var pane = document.createElement('div');
      pane.className = 'fx-page';
      pane.setAttribute('data-page', key);
      if (body) body.appendChild(pane);
      var sh = scr.querySelector('.fx-sheet');
      if (sh) sh.innerHTML = fxSheetHtml(); // 标签面板同步补一项
      var cnt = scr.querySelector('.fx-count');
      if (cnt) cnt.textContent = FX_ORDER.length; // 右下角计数同步
    }
    fxGo(key);
  }
  function fxSheet(open) {
    var scr = document.getElementById('scr-fx');
    if (!scr) return;
    var sh = scr.querySelector('.fx-sheet');
    var mask = scr.querySelector('.fx-mask');
    if (!sh) return;
    if (typeof open !== 'boolean') open = !sh.classList.contains('open');
    if (open) sh.removeAttribute('hidden');
    sh.classList.toggle('open', open);
    if (mask) mask.classList.toggle('open', open);
    if (!open) setTimeout(function () {
      if (!sh.classList.contains('open')) sh.setAttribute('hidden', '');
    }, 300);
  }
  function fxScr() {
    return '<div class="scr safari" id="scr-fx">' +
      '<header class="nav fx-nav"><button class="back" data-back><span class="chev">‹</span> 主屏</button></header>' +
      '<div class="scr-body fx-body">' +
      '<div class="fx-page" data-page="site"></div>' +
      '<div class="fx-page" data-page="ip"></div>' +
      fxPane('fable') + fxPane('design') +
      '</div>' +
      '<div class="fx-bar">' +
      '<button class="fx-arrow" data-fxnav="prev" type="button" aria-label="上一页"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></button>' +
      '<button class="fx-pill" data-fxsheet type="button"><img class="fx-fav" src="os/icons/aunger-48.png" alt="" /><span class="fx-name">安杰主页</span></button>' +
      '<button class="fx-arrow" data-fxnav="next" type="button" aria-label="下一页"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9.5 5 7 7-7 7"/></svg></button>' +
      '<button class="fx-count" data-fxsheet type="button" aria-label="所有标签页">' + FX_ORDER.length + '</button>' +
      '</div>' +
      '<div class="fx-mask" data-fxsheet></div>' +
      '<div class="fx-sheet" hidden>' + fxSheetHtml() + '</div>' +
      '</div>';
  }
  function termScr() {
    return '<div class="scr term" id="scr-term">' + nav('主屏', 'aunger —— -zsh') +
      '<div class="scr-body term-out-m" id="term-out">' +
      '<p class="ln"><span class="prompt">aunger@os</span> <span class="dim">~</span> $ <span class="cmd">aunger --about</span></p>' +
      '<p class="term-logo">██ Aunger OS ██  v2026.06</p>' +
      '<p class="ln">定位  <span class="hl">Aunger 的个人主页</span></p>' +
      '<p class="ln">理念  更多内容，欢迎探索。</p>' +
      '<p class="ln">      分享与记录，<span class="hl">都在其中</span>。</p>' +
      '<p class="ln">&nbsp;</p>' +
      '<p class="ln"><span class="dim"># 输入 help 查看可用命令，回车执行。</span></p>' +
      '</div>' +
      '<div class="term-line-m"><span class="prompt">aunger@os</span><span class="dim">&nbsp;~ $</span><input id="term-in" type="text" autocomplete="off" spellcheck="false" aria-label="终端输入" /></div></div>';
  }

  /* ---------- 终端命令 ---------- */
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var CMDS = {
    help: ['可用命令：', '  about    品牌定位与理念', '  stats    关键数据', '  roadmap  2026 关键目标', '  find     各平台入口', '  clear    清屏'],
    about: ['定位  <span class="hl">Aunger 的个人主页</span>', '理念  分享与记录，<span class="hl">都在其中</span>。', '<span class="dim"># 只要敢突破，就是了不起。</span>'],
    stats: ['<span class="ok">✓</span> 安杰主页      已上线', '<span class="ok">✓</span> 内容作品      持续更新', '<span class="ok">✓</span> 联系方式      见通讯录'],
    roadmap: ['[1] 完整的内容体系 — 覆盖 12+ 职场场景', '[2] 知识共创社区 — 经验交流与能力进阶'],
    find: ['公众号 <a class="hl" href="https://l1n2.com" target="_blank" rel="noopener">主页底部扫码关注</a>',
           '导航站 <a class="hl" href="https://nav.l1n2.com" target="_blank" rel="noopener">nav.l1n2.com</a>  安杰导航',
           '博客   <a class="hl" href="https://blog.l1n2.com/timeline" target="_blank" rel="noopener">blog.l1n2.com</a>  记录与分享']
  };
  function runCmd(v, out) {
    var cmd = v.toLowerCase().replace(/^aunger\s+--?/, '');
    if (cmd === 'clear') { out.innerHTML = ''; return; }
    var lines = /^sudo\b/.test(cmd) ? ['权限不足：需要管理员权限。'] :
      CMDS[cmd] || ['zsh: command not found: ' + esc(v) + '<span class="dim">（试试 help）</span>'];
    lines.forEach(function (l) {
      var p = document.createElement('p');
      p.className = 'ln';
      p.innerHTML = l;
      out.appendChild(p);
    });
  }

  /* ---------- 二维码弹层（微信 / 视频号） ---------- */
  function showQr(key) {
    var q = QRS[key];
    if (!q) return;
    var mask = document.createElement('div');
    mask.className = 'qr-mask';
    mask.innerHTML = '<div class="qr-card">' +
      '<h3>' + q.t + '</h3>' +
      '<img class="qr-img" src="' + q.img + '" alt="' + q.t + ' 二维码" />' +
      '<p class="hint">' + q.hint + '</p>' +
      '<button class="close" type="button">关闭</button></div>';
    mask.addEventListener('click', function (e) {
      if (e.target === mask || e.target.closest('.close')) mask.remove();
    });
    document.body.appendChild(mask);
  }

  /* ---------- 装载 & 导航栈 ---------- */
  var screens = document.getElementById('screens');
  // Aunger 定制：视频屏留空壳，首次点开时才渲染（35 张封面不在首屏预取）
  screens.innerHTML = '<div class="scr" id="scr-videos"></div>' + filesScr() + teamScr() + teamDetailScr() + fxScr() + termScr();

  function startDanmaku() {
    if (window.XZ_DANMAKU !== true) return;   // Aunger 定制：默认关弹幕
    var texts = CONTENT.danmaku || [];
    var home = document.querySelector('.home');
    if (!texts.length || !home) return;
    var wrap = document.createElement('div');
    wrap.className = 'ios-danmaku';
    wrap.setAttribute('aria-hidden', 'true');
    home.appendChild(wrap);
    var lanes = [0, 34, 68].map(function (top) { return { top: top, availableAt: 0 }; });
    function spawn() {
      var now = performance.now();
      var open = lanes.filter(function (lane) { return lane.availableAt <= now; });
      if (!open.length) return;
      var lane = open[Math.floor(Math.random() * open.length)];
      var item = document.createElement('span');
      item.className = 'ios-danmaku-item';
      item.textContent = texts[Math.floor(Math.random() * texts.length)];
      var duration = 20 + Math.random() * 8;
      item.style.top = lane.top + 'px';
      item.style.animationDuration = duration.toFixed(1) + 's';
      item.style.opacity = (0.76 + Math.random() * 0.18).toFixed(2);
      wrap.appendChild(item);
      var width = item.getBoundingClientRect().width;
      var travel = window.innerWidth + width * 1.2;
      var safeDelay = duration * 1000 * Math.min(0.72, (width + 72) / travel);
      lane.availableAt = now + safeDelay;
      item.addEventListener('animationend', function () { item.remove(); });
    }
    for (var i = 0; i < 3; i += 1) setTimeout(spawn, i * 900);
    setInterval(spawn, 1800);
  }
  startDanmaku();

  function initStickerDrag() {
    var sticker = document.querySelector('.ios-sticker');
    if (!sticker) return;
    document.body.appendChild(sticker);
    var dragging = false, sx = 0, sy = 0, startLeft = 0, startTop = 0;
    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }
    sticker.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      var r = sticker.getBoundingClientRect();
      startLeft = r.left;
      startTop = r.top;
      sticker.style.left = startLeft + 'px';
      sticker.style.top = startTop + 'px';
      sticker.style.right = 'auto';
      sticker.style.bottom = 'auto';
      sx = e.clientX;
      sy = e.clientY;
      dragging = true;
      sticker.classList.add('dragging');
      sticker.setPointerCapture(e.pointerId);
      window.addEventListener('pointermove', moveSticker);
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    });
    function moveSticker(e) {
      if (!dragging) return;
      e.preventDefault();
      e.stopPropagation();
      var maxLeft = window.innerWidth - sticker.offsetWidth;
      var maxTop = window.innerHeight - sticker.offsetHeight;
      sticker.style.left = clamp(startLeft + e.clientX - sx, 0, maxLeft) + 'px';
      sticker.style.top = clamp(startTop + e.clientY - sy, 0, maxTop) + 'px';
    }
    function endDrag(e) {
      if (!dragging) return;
      if (e) e.stopPropagation();
      dragging = false;
      sticker.classList.remove('dragging');
      window.removeEventListener('pointermove', moveSticker);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    }
  }
  initStickerDrag();

  var stack = [];
  var status = document.querySelector('.status');
  function syncStatus() {
    var top = stack[stack.length - 1];
    status.classList.toggle('ink', !!top && !top.classList.contains('term') && !top.classList.contains('ct-glass'));
  }
  function clearAnimTimer(el) {
    if (el._iosAnimTimer) {
      clearTimeout(el._iosAnimTimer);
      el._iosAnimTimer = null;
    }
  }
  function setLaunchFrame(el, origin) {
    var r;
    if (origin && origin.getBoundingClientRect) {
      r = origin.getBoundingClientRect();
      el._iosLaunchOrigin = origin;
    } else if (el._iosLaunchOrigin && el._iosLaunchOrigin.getBoundingClientRect) {
      r = el._iosLaunchOrigin.getBoundingClientRect();
    }
    if (!r || !r.width || !r.height) {
      r = { left: window.innerWidth / 2 - 32, top: window.innerHeight * 0.68, width: 64, height: 64 };
    }
    el.style.setProperty('--launch-x', r.left + 'px');
    el.style.setProperty('--launch-y', r.top + 'px');
    el.style.setProperty('--launch-scale-x', Math.max(0.08, r.width / window.innerWidth));
    el.style.setProperty('--launch-scale-y', Math.max(0.06, r.height / window.innerHeight));
    el.style.setProperty('--launch-radius', Math.min(28, Math.max(18, r.width * 0.24)) + 'px');
  }
  function openScr(id, origin) {
    if (id === 'scr-fx' && !fxInited) { fxInited = true; fxGo(fxCur); }
    if (id === 'scr-videos') {
      var vs = document.getElementById(id);
      if (vs && !vs.querySelector('.glist')) {
        var tmp = document.createElement('div');
        tmp.innerHTML = videosScr();
        vs.parentNode.replaceChild(tmp.firstChild, vs);
      }
    }
    var el = document.getElementById(id);
    if (!el || stack.indexOf(el) >= 0) return;
    var top = stack[stack.length - 1];
    if (top) { top.classList.add('under'); top.classList.remove('open'); }
    if (!top) {
      clearAnimTimer(el);
      el.classList.remove('closing', 'under', 'open');
      el.classList.add('prelaunch');
      el.classList.add('zoom');
      setLaunchFrame(el, origin);
      el.offsetWidth;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          el.classList.remove('prelaunch');
          el.classList.add('open');
        });
      });
    } else {
      el.classList.remove('closing');
      el.classList.add('open');
      el.classList.remove('under');
    }
    stack.push(el);
    syncStatus();
  }
  function back() {
    var el = stack.pop();
    if (el) {
      if (el.classList.contains('zoom') && stack.length === 0) {
        clearAnimTimer(el);
        setLaunchFrame(el);
        el.classList.add('closing');
        el.classList.remove('open');
        el._iosAnimTimer = setTimeout(function () {
          el.classList.remove('closing', 'under', 'prelaunch');
          el._iosAnimTimer = null;
        }, 500);
      } else {
        el.classList.remove('open');
      }
    }
    var top = stack[stack.length - 1];
    if (top) { top.classList.remove('under'); top.classList.add('open'); }
    syncStatus();
  }
  function goHome() { while (stack.length) back(); }

  // Aunger 定制：主屏 App 图标——手机端唤起原生 App，未安装则回退网页版
  function openWithScheme(el, ev) {
    var scheme = el.getAttribute('data-scheme');
    var web = el.getAttribute('href');
    if (!scheme) return false;
    ev.preventDefault();
    // 甲案：在用户手势内同步开新标签承载网页，回退时不再覆盖当前 OS 桌面。
    // 关掉新标签即可回到原页面，无需重新进首页。
    var w = null;
    try { w = window.open(web, '_blank'); if (w) { try { w.opener = null; } catch (_) {} } } catch (_) {}
    if (!w) { try { window.location.href = web; } catch (_) {} }  // 被拦截则兜底，保证仍可打开
    // 照常尝试唤起原生 App；新标签已承载网页，用户取消也不会覆盖当前页。
    try { window.location.href = scheme; } catch (_) {}
    return true;
  }
  document.body.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-scheme]'))) { if (openWithScheme(b, e)) return; }
    if ((b = e.target.closest('[data-qr]'))) { showQr(b.getAttribute('data-qr')); return; }
    if ((b = e.target.closest('[data-ios-call]'))) { startIOSCall(b.getAttribute('data-ios-call')); return; }
    if ((b = e.target.closest('[data-ios-hang]'))) { hangUpIOS(); return; }
    if ((b = e.target.closest('[data-act]'))) {
      if (b.getAttribute('data-act') === 'doc') { fp = []; renderFiles(); }
      openScr('scr-' + b.getAttribute('data-act'), b);
      return;
    }
    if ((b = e.target.closest('[data-fnav]'))) {
      fp = b.getAttribute('data-fnav').split('|');
      renderFiles();
      return;
    }
    if ((b = e.target.closest('[data-fback]'))) {
      if (fp.length) { fp = fp.slice(0, -1); renderFiles(); } else { back(); }
      return;
    }
    if (e.target.closest('[data-back]')) { back(); return; }
    if ((b = e.target.closest('[data-fhome]'))) {
      if (fp.length) { fp = []; renderFiles(); }
      return;
    }
    if ((b = e.target.closest('[data-ftab]'))) {
      var tk = b.getAttribute('data-ftab');
      document.querySelectorAll('#scr-doc [data-ftab]').forEach(function (x) { x.classList.toggle('on', x === b); });
      fp = tk === 'root' ? [] : [tk];
      renderFiles();
      return;
    }
    if ((b = e.target.closest('[data-member]'))) {
      var m = TEAM.filter(function (x) { return x.id === b.getAttribute('data-member'); })[0];
      if (m) { stopIOSCall(); fillDetail(m); openScr('scr-team-d'); }
      return;
    }
    if ((b = e.target.closest('#scr-fx [data-fxpage]'))) {
      fxGo(b.getAttribute('data-fxpage'));
      return;
    }
    if ((b = e.target.closest('#scr-fx [data-fxnav]'))) {
      var step = b.getAttribute('data-fxnav') === 'next' ? 1 : -1;
      var ni = FX_ORDER.indexOf(fxCur) + step;
      if (ni >= 0 && ni < FX_ORDER.length) fxGo(FX_ORDER[ni]);
      return;
    }
    if (e.target.closest('#scr-fx [data-fxsheet]')) {
      fxSheet();
      return;
    }
  });

  // 主页 iframe 内点工具卡片：在仿 Safari 里开新标签页（同源 + 路径白名单校验）
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (!d || d.__aungerTab !== 1 || typeof d.url !== 'string') return;
    if (!/^\/tools\/|^\/safeip\//.test(d.url)) return;
    openScr('scr-fx');
    // IP 检测复用既有「IP检测」标签，不重复开同名页
    if (/^\/safeip\//.test(d.url)) { fxGo('ip'); return; }
    fxOpenTool(d.url, d.title || '工具');
  });

  // 终端输入
  var tin = document.getElementById('term-in');
  var tout = document.getElementById('term-out');
  tin.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var v = tin.value.trim();
    var echo = document.createElement('p');
    echo.className = 'ln';
    echo.innerHTML = '<span class="prompt">aunger@os</span> <span class="dim">~</span> $ <span class="cmd">' + esc(tin.value) + '</span>';
    tout.appendChild(echo);
    if (v) runCmd(v, tout);
    tin.value = '';
    tout.scrollTop = tout.scrollHeight;
  });

  window.XZIOS = { openScr: openScr, back: back, goHome: goHome, showQr: showQr };
})();
