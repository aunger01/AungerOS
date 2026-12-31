// Aunger OS · iOS 端 App 视图与导航
(function () {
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

  var CASES = window.XZCases || {};
  /* 通讯录 / 我的名片（2026-12-29）：数据与头像交由 os/contacts.js（window.XZContacts）保管，
     桌面 / 手机同源同一份；手机顶部「我的名片」= 本人权威一份，下面列表按用户增删改。 */
  function CTX() { return window.XZContacts || null; }
  var TE_AV_EMPTY = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#9aa3b8"/>' +
    '<circle cx="48" cy="38" r="17" fill="#fff" opacity=".92"/><path d="M17 84c4-17 16-25 31-25s27 8 31 25z" fill="#fff" opacity=".92"/></svg>');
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
  /* ---------- 模板 ---------- */
  function nav(backLabel, title) {
    return '<header class="nav"><button class="back" data-back><span class="chev">‹</span> ' + backLabel + '</button><b class="ttl">' + title + '</b></header>';
  }
  function attr(s) { return esc(s).replace(/"/g, '&quot;'); }
  /* ---------- 文件 App：OS磁盘 + 本机文件（2026-12-25 二期：外链收藏连同教程全部下线） ---------- */
  var fp = [];   // 文件 App 当前路径
  var fSearch = '';   // 文件 App 搜索关键词（空＝不搜索）

  /* ---------- 文件 App · 本机文件（2026-12-25，与桌面访达「本机」同一诉求）----------
     手机浏览器没有 showDirectoryPicker，改用 <input type="file" webkitdirectory multiple>：
     选完一次就把该文件夹（或若干文件）读成内存目录树，只在当前会话有效、只读、不上传；
     不支持 webkitdirectory 的浏览器会退化成多选文件，此时全部平铺在根。
     路径是浏览器给的相对路径（webkitRelativePath），外层所选文件夹名当根名、省掉一层。 */
  var mloc = null;      // { name, tree, map: { rel: File }, n }
  var mlvUrls = [];     // 预览中的 blob URL，关闭时统一回收
  var MLV_PRE_MAX = 262144;
  var MLV_EXT = {
    image: /^(png|jpe?g|gif|webp|bmp|svg|avif|ico|heic)$/,
    audio: /^(mp3|wav|m4a|aac|flac|ogg|oga|opus|weba)$/,
    video: /^(mp4|webm|m4v|mov|ogv)$/,
    text: /^(txt|md|markdown|json|js|mjs|cjs|ts|tsx|jsx|css|scss|less|html?|xml|ya?ml|toml|ini|conf|cfg|sh|bat|cmd|ps1|py|rb|go|rs|java|kt|c|h|cpp|hpp|cs|php|sql|csv|tsv|log|srt|vtt)$/
  };
  function mlocNode() { return { c: {}, f: [] }; }
  function mlocAdd(tree, parts, file) {
    var cur = tree, i;
    for (i = 0; i < parts.length - 1; i++) {
      if (!cur.c[parts[i]]) cur.c[parts[i]] = mlocNode();
      cur = cur.c[parts[i]];
    }
    cur.f.push({ n: parts[parts.length - 1], f: file });
  }
  // 编码目录段：段名可能含 | 或 %，data-fnav 属性里按 | 拼接后需还原
  function encSegs(arr) { return arr.map(encodeURIComponent).join('|'); }
  function decFp(raw) {
    if (raw !== 'local' && raw.indexOf('local|') !== 0) return raw.split('|');
    return raw.split('|').map(function (x, i) { return i ? decodeURIComponent(x) : x; });
  }
  function mNatCmp(a, b) { return String(a).localeCompare(String(b), 'zh-Hans-CN', { numeric: true, sensitivity: 'base' }); }
  function mSize(n) {
    n = +n || 0;
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }
  function mTime(ts) {
    var d = new Date(ts || Date.now()), p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function mExt(name) {
    var i = String(name).lastIndexOf('.');
    return i > 0 ? String(name).slice(i + 1).toLowerCase() : '';
  }
  function mKind(name, mime) {
    var e = mExt(name); mime = mime || '';
    if (MLV_EXT.image.test(e) || /^image\//.test(mime)) return 'image';
    if (MLV_EXT.audio.test(e) || /^audio\//.test(mime)) return 'audio';
    if (MLV_EXT.video.test(e) || /^video\//.test(mime)) return 'video';
    if (e === 'pdf' || mime === 'application/pdf') return 'pdf';
    if (MLV_EXT.text.test(e) || /^text\//.test(mime) || /json|xml|javascript/.test(mime)) return 'text';
    return 'other';
  }
  var M_CLS = { image: ' fl-img', audio: ' fl-aud', video: ' fl-vid', pdf: ' fl-pdf', text: ' fl-txt' };
  function mCount(node) {
    var n = node.f.length;
    Object.keys(node.c).forEach(function (k) { n += mCount(node.c[k]); });
    return n;
  }
  function relDir(rel) { var i = rel.lastIndexOf('/'); return i > 0 ? rel.slice(0, i) : '本机'; }
  function localPickRow(label, meta) {
    return '<button class="fl-row" type="button" data-flpick><span class="fl-fold">' + SVG.folder + '</span>' +
      '<span class="col"><span class="fn">' + esc(label) + '</span><span class="fmeta">' + esc(meta) + '</span></span>' +
      '<span class="fchev">›</span></button>';
  }
  function rowLocalFile(rel, name, meta) {
    return '<button class="fl-row" type="button" data-flfile="' + attr(rel) + '">' +
      '<span class="fl-doc' + (M_CLS[mKind(name, '')] || '') + '"></span>' +
      '<span class="col"><span class="fn">' + esc(name) + '</span><span class="fmeta">' + esc(meta) + '</span></span>' +
      '<span class="fchev">›</span></button>';
  }
  function pickMLoc(fl) {
    var tree = mlocNode(), map = {}, top = '';
    for (var i = 0; i < fl.length; i++) {
      var f = fl[i];
      var parts = String(f.webkitRelativePath || f.name || '').replace(/\\/g, '/').split('/').filter(Boolean);
      if (!parts.length) continue;
      if (parts.length > 1 && !top) top = parts[0];
      mlocAdd(tree, parts, f);
      map[parts.join('/')] = f;
    }
    if (!Object.keys(map).length) return;
    var keys = Object.keys(tree.c);
    var name = '所选文件';
    if (!tree.f.length && keys.length === 1) {
      // 选文件夹时所有文件都在同一个顶层目录下：剥掉这层，根即所选文件夹本身
      name = keys[0];
      tree = tree.c[keys[0]];
      var nmap = {};
      Object.keys(map).forEach(function (k) { nmap[k.replace(/^[^\/]+\//, '')] = map[k]; });
      map = nmap;
    } else if (top) {
      name = top;
    }
    mloc = { name: name, tree: tree, map: map, n: Object.keys(map).length };
    closeMLV();
    fp = ['local'];
    fSearch = '';
    renderFiles();
  }
  function mlvUrl(f) { var u = URL.createObjectURL(f); mlvUrls.push(u); return u; }
  // 当前预览的文件上下文（2026-12-25 三期：文本编辑用）；mlvSeq 作废过期的异步读取
  var mlvCur = null, mlvSeq = 0;
  function closeMLV(keepOpen) {
    mlvUrls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    mlvUrls = [];
    var box = document.getElementById('mlv'), body = document.getElementById('mlv-body');
    if (body) body.innerHTML = '';
    if (box && !keepOpen) { box.classList.remove('on'); mlvCur = null; mlvSeq++; }
  }
  // 预览层渲染：本机内存文件与 OS磁盘文件共用（f 只需是 Blob/File：有 size，可 slice）
  // ctx：OS磁盘文件传 { kind:'disk', id }（文本可编辑）；autoEdit：打开即进编辑（新建文稿用）
  function mlvRender(name, f, mtime, mime, ctx, autoEdit) {
    var box = document.getElementById('mlv'), body = document.getElementById('mlv-body'), ttl = document.getElementById('mlv-ttl');
    if (!box || !body) return;
    var k = mKind(name, mime || f.type || '');
    closeMLV(true);
    mlvSeq++;
    mlvCur = { name: name, mime: mime || f.type || '', ctx: ctx || null, text: null, editing: false, autoEdit: !!autoEdit };
    var eb0 = document.querySelector('#mlv [data-mlvedit]');
    if (eb0) { eb0.hidden = true; eb0.textContent = '编辑'; }
    if (ttl) ttl.textContent = name;
    var foot = esc(mSize(f.size)) + ' · ' + esc(mTime(mtime));
    if (k === 'image') {
      body.innerHTML = '<div class="mlv-stage"><img class="mlv-img" alt="" /></div><p class="mlv-note">' + foot + '</p>';
      body.querySelector('img').src = mlvUrl(f);
    } else if (k === 'audio') {
      body.innerHTML = '<div class="mlv-audio"><span class="fl-doc fl-aud"></span><p class="mlv-name">' + esc(name) + '</p></div>' +
        '<audio controls preload="metadata"></audio><p class="mlv-note">' + foot + '</p>';
      body.querySelector('audio').src = mlvUrl(f);
    } else if (k === 'video') {
      body.innerHTML = '<video class="mlv-video" controls playsinline preload="metadata"></video><p class="mlv-note">' + foot + '</p>';
      body.querySelector('video').src = mlvUrl(f);
    } else if (k === 'pdf') {
      body.innerHTML = '<iframe class="mlv-pdf" title="' + attr(name) + '"></iframe><p class="mlv-note">PDF 预览 · ' + foot + '</p>';
      body.querySelector('iframe').src = mlvUrl(f);
    } else if (k === 'text') {
      body.innerHTML = '<pre class="mlv-pre">正在读取…</pre>';
      var pre = body.querySelector('.mlv-pre');
      var cut = f.size > MLV_PRE_MAX;
      var mySeq = mlvSeq;
      f.slice(0, MLV_PRE_MAX).arrayBuffer().then(function (buf) {
        var txt;
        try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
        catch (e1) { try { txt = new TextDecoder('gb18030').decode(buf); } catch (e2) { txt = new TextDecoder().decode(buf); } }
        if (mySeq !== mlvSeq || !mlvCur) return;   // 期间已切到别的文件 / 已关闭
        if (!document.body.contains(pre) || !box.classList.contains('on')) return;   // 期间已关闭
        pre.textContent = txt || '（空文件）';
        if (cut) {
          var note = document.createElement('p');
          note.className = 'mlv-note';
          note.textContent = '仅显示前 256 KB（共 ' + mSize(f.size) + '）';
          if (pre.parentNode) pre.parentNode.appendChild(note);
        }
        // 文本编辑（三期）：仅 OS磁盘里的文本文件、且不超过 256 KB 时，右上角出现「编辑」
        var canEdit = !cut && !!(mlvCur.ctx && mlvCur.ctx.kind === 'disk' && mlvCur.ctx.id);
        mlvCur.text = canEdit ? (txt || '') : null;
        var eb = document.querySelector('#mlv [data-mlvedit]');
        if (eb) { eb.hidden = !canEdit; eb.textContent = '编辑'; }
        if (canEdit && mlvCur.autoEdit) { mlvCur.autoEdit = false; mlvStartEdit(); }
      }).catch(function () { pre.textContent = '读取失败'; });
    } else {
      body.innerHTML = '<div class="mlv-stage"><div class="mlv-card"><span class="fl-doc"></span>' +
        '<b class="mlv-name">' + esc(name) + '</b><span>' + foot + '</span><span>' + esc(f.type || '未知类型') + '</span></div></div>' +
        '<p class="mlv-note">该类型暂不支持在 OS 内预览</p>';
    }
    box.classList.add('on');
  }
  function openMLV(rel) {
    if (!mloc || !mloc.map[rel]) return;
    var f = mloc.map[rel];
    var name = rel.lastIndexOf('/') > -1 ? rel.slice(rel.lastIndexOf('/') + 1) : rel;
    mlvRender(name, f, f.lastModified, f.type);
  }

  /* ---------- 三期 · 手机端磁盘补齐（2026-12-25）：文本编辑、导出单文件、磁盘备份 / 导入 / 抹掉 ---------- */
  function mlvStartEdit() {
    if (!mlvCur || mlvCur.text == null) return;
    if (!mlvCur.ctx || mlvCur.ctx.kind !== 'disk' || !mlvCur.ctx.id) return;
    var body = document.getElementById('mlv-body');
    if (!body) return;
    mlvCur.editing = true;
    body.innerHTML = '<textarea class="mlv-edit" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="编辑文本"></textarea>' +
      '<p class="mlv-note">编辑中 · 点右上角「保存」写回 OS磁盘</p>';
    var ta = body.querySelector('.mlv-edit');
    ta.value = mlvCur.text;
    body.scrollTop = 0;
    var eb = document.querySelector('#mlv [data-mlvedit]');
    if (eb) { eb.hidden = false; eb.textContent = '保存'; }
    setTimeout(function () { try { ta.focus(); } catch (e) {} }, 60);
  }
  function mlvSaveEdit() {
    if (!mlvCur || !mlvCur.editing || !window.XZFS) return;
    var ta = document.querySelector('#mlv .mlv-edit');
    if (!ta) return;
    var val = ta.value, cur = mlvCur;
    XZFS.write(cur.ctx.id, val).then(function (nm) {
      cur.editing = false; cur.text = val;
      mdToast('已保存「' + cur.name + '」');
      if (mlvCur === cur) {
        var bl = new Blob([val], { type: cur.mime || 'text/plain;charset=utf-8' });
        mlvRender(cur.name, bl, nm.mtime, cur.mime, cur.ctx, false);
      }
      if (fp[0] === 'disk') mdReload();
    }).catch(mdErr);
  }
  function newMDiskText() {
    if (!window.XZFS) return;
    var cur = mdiskCurId();
    if (cur === 'trash') { mdToast('废纸篓里不能新建文稿'); return; }
    XZFS.mkfile(cur, '未命名.txt', '', 'text/plain;charset=utf-8').then(function (m) {
      mdToast('已新建「' + m.name + '」，可直接编辑');
      mdisk.byId[m.id] = m;
      openMDiskFile(m.id, true);
      mdReload();
    }).catch(mdErr);
  }
  function mdownload(blob, filename) {
    var u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { try { a.remove(); URL.revokeObjectURL(u); } catch (e) {} }, 1500);
  }
  function exportMDiskFile(id) {
    var m = mdisk.byId[id];
    if (!m || !window.XZFS) return;
    mdiskMenu = null; renderFiles();
    XZFS.blob(id).then(function (bl) {
      mdownload(bl, m.name);
      mdToast('已导出「' + m.name + '」到本机下载目录');
    }).catch(mdErr);
  }
  function backupMDiskExport() {
    if (!window.XZFS) return;
    mdToast('正在打包磁盘备份…');
    XZFS.exportBackup().then(function (bl) {
      var d = new Date(), p2 = function (x) { return (x < 10 ? '0' : '') + x; };
      mdownload(bl, xzUser() + '-disk-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + '.json');
      mdToast('备份已导出（' + mSize(bl.size) + '）');
    }).catch(mdErr);
  }
  function backupMDiskImport(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var text = String(fr.result || '');
      if (!window.confirm('导入磁盘备份？\n将用备份内容覆盖当前磁盘里的全部项目，不可撤销。')) return;
      XZFS.importBackup(text).then(function (n) {
        closeMLV();
        fp = ['disk']; fSearch = ''; mdiskMenu = null;
        mdToast('已导入 ' + n + ' 个项目');
        mdReload();
      }).catch(mdErr);
    };
    fr.onerror = function () { mdToast('读取备份文件失败'); };
    fr.readAsText(file);
  }
  function eraseMDisk() {
    if (!window.XZFS) return;
    if (!window.confirm('抹掉 OS磁盘？\n将永久删除磁盘里的全部内容（含废纸篓），并还原为出厂目录（桌面 / 文稿 / 下载 / 图片 / 音乐）。不可撤销。')) return;
    XZFS.erase().then(function () {
      closeMLV();
      fp = ['disk']; fSearch = ''; mdiskMenu = null;
      mdToast('磁盘已抹掉并还原为出厂状态');
      mdReload();
    }).catch(mdErr);
  }
  function foldIc() { return '<span class="fl-fold">' + SVG.folder + '</span>'; }

  /* ---------- 文件 App · OS磁盘（os/fs.js，IndexedDB 虚拟盘；手机端轻量版）----------
     路径 ['disk', id…]，与桌面访达同一份数据层（os/fs.js，库 xz-fs），数据存本机浏览器。
     手机端：浏览、预览、新建文件夹、新建文本文稿并编辑、导入/导出、重新命名、移到废纸篓、放回原处、清倒废纸篓、磁盘备份/导入/抹掉（三期补齐）。 */
  var mdisk = { key: '', items: null, trail: null, byId: {}, hits: [], q: '', err: '', seq: 0 };
  var mdiskMenu = null, mdiskSearchT = 0, mdiskSearchSeq = 0, mImportTarget = null, mImportIn = null;
  function mdiskCurId() { return fp.length > 1 ? fp[fp.length - 1] : 'disk'; }
  function mdToast(text) {
    var t = document.createElement('div');
    t.className = 'md-toast'; t.textContent = text;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2200);
  }
  function mdErr(e) { mdToast((e && e.message) || '操作失败'); }
  function loadMDisk(force) {
    if (!window.XZFS || fp[0] !== 'disk') return;
    var key = fp.join('|');
    if (!force && mdisk.key === key && mdisk.items) return;
    var id = mdiskCurId(), seq = ++mdisk.seq;
    mdisk.key = key; mdisk.items = null; mdisk.trail = null; mdisk.err = '';
    mdisk.q = ''; mdisk.hits = []; mdisk.byId = {}; mdiskMenu = null;
    Promise.all([XZFS.trail(id), XZFS.list(id)]).then(function (res) {
      if (seq !== mdisk.seq) return;
      mdisk.trail = res[0]; mdisk.items = res[1];
      res[0].concat(res[1]).forEach(function (m) { mdisk.byId[m.id] = m; });
      var box = document.getElementById('fl-body'); if (box && fp[0] === 'disk') renderFiles();
    }).catch(function (e) {
      if (seq !== mdisk.seq) return;
      mdisk.err = (e && e.message) || '读取失败'; mdisk.items = []; mdisk.trail = [];
      var box = document.getElementById('fl-body'); if (box && fp[0] === 'disk') renderFiles();
    });
  }
  function mdReload() { loadMDisk(true); }
  function scheduleMDiskSearch() {
    clearTimeout(mdiskSearchT);
    var q = fSearch;
    mdiskSearchT = setTimeout(function () {
      if (!window.XZFS || fp[0] !== 'disk' || !q) return;
      var seq = ++mdiskSearchSeq, key = fp.join('|');
      XZFS.search(q).then(function (hits) {
        if (seq !== mdiskSearchSeq || fp.join('|') !== key || fSearch !== q) return;
        mdisk.q = q;
        mdisk.hits = hits.filter(function (h) { return mdiskCurId() === 'trash' ? h.inTrash : !h.inTrash; });
        mdisk.hits.forEach(function (h) { mdisk.byId[h.id] = h; });
        var box = document.getElementById('fl-body'); if (box && fp[0] === 'disk') renderResults();
      }).catch(function () {
        if (seq !== mdiskSearchSeq) return;
        mdisk.q = q; mdisk.hits = [];
        var box = document.getElementById('fl-body'); if (box && fp[0] === 'disk') renderResults();
      });
    }, 160);
  }
  function openMDiskFile(id, startEdit) {
    if (!window.XZFS) return;
    var m = mdisk.byId[id];
    if (!m) return;
    XZFS.blob(id).then(function (b) { mlvRender(m.name, b, m.mtime, m.mime, { kind: 'disk', id: m.id }, startEdit); }).catch(mdErr);
  }
  function mdGo(dirId) {
    if (!window.XZFS) return;
    XZFS.trail(dirId).then(function (t) {
      fp = ['disk'].concat(t.map(function (x) { return x.id; }));
      fSearch = ''; mdiskMenu = null;
      loadMDisk(true);
      renderFiles();
    }).catch(mdErr);
  }
  function rowMDisk(m) {
    var isDir = m.kind === 'dir';
    var ic = isDir ? '<span class="fl-fold">' + SVG.folder + '</span>' : '<span class="fl-doc' + (M_CLS[mKind(m.name, m.mime)] || '') + '"></span>';
    var meta = (isDir ? '' : mSize(m.size) + ' · ') + mTime(m.mtime);
    var html = '<div class="fl-row md-row">' +
      '<button class="md-main" type="button" ' + (isDir ? 'data-mdir="' + attr(m.id) + '"' : 'data-mfile="' + attr(m.id) + '"') + '>' + ic +
      '<span class="col"><span class="fn">' + esc(m.name) + '</span><span class="fmeta">' + esc(meta) + '</span></span></button>' +
      '<button class="md-more" type="button" data-mmore="' + attr(m.id) + '" aria-label="更多操作" aria-expanded="' + (mdiskMenu === m.id ? 'true' : 'false') + '">⋯</button></div>';
    if (mdiskMenu === m.id) {
      html += '<div class="md-menu">' +
        '<button type="button" data-mrename="' + attr(m.id) + '">重新命名</button>' +
        (isDir ? '<button type="button" data-mimport="' + attr(m.id) + '">导入文件到此</button>' : '') +
        (isDir ? '' : '<button type="button" data-mexport="' + attr(m.id) + '">导出到本机</button>') +
        '<button type="button" class="danger" data-mtrash="' + attr(m.id) + '">移到废纸篓</button></div>';
    }
    return html;
  }
  function rowMTrash(m, inTrash) {
    var isDir = m.kind === 'dir';
    var ic = isDir ? '<span class="fl-fold">' + SVG.folder + '</span>' : '<span class="fl-doc' + (M_CLS[mKind(m.name, m.mime)] || '') + '"></span>';
    return '<div class="fl-row md-row"><span class="md-main static">' + ic +
      '<span class="col"><span class="fn">' + esc(m.name) + '</span><span class="fmeta">' + esc(mTime(m.mtime)) + '</span></span></span>' +
      '<button class="md-restore" type="button" data-mrestore="' + attr(m.id) + '">放回原处</button></div>';
  }
  function pickMImport(targetId) {
    if (!mImportIn) mImportIn = document.getElementById('mdisk-in');
    if (!mImportIn) return;
    mImportTarget = typeof targetId === 'string' ? targetId : null;
    try { mImportIn.value = ''; } catch (e) {}
    mImportIn.click();
  }
  function importMDisk(files, parentId) {
    if (!window.XZFS || !files || !files.length) return;
    if (!parentId || parentId === 'trash') parentId = mdiskCurId();
    if (parentId === 'trash') { mdToast('废纸篓里不能导入文件'); return; }
    var ok = 0, skip = 0, chain = Promise.resolve();
    files.forEach(function (f) {
      chain = chain.then(function () {
        if (f.size > 64 * 1024 * 1024) { skip++; return; }
        return XZFS.mkfile(parentId, f.name, f, f.type || '').then(function () { ok++; }, function () { skip++; });
      });
    });
    chain.then(function () {
      mdToast('已导入 ' + ok + ' 个文件' + (skip ? '，' + skip + ' 个未导入' : ''));
      mdReload();
    });
  }

  function rowNav(key, name, meta) {
    return '<button class="fl-row" type="button" data-fnav="' + attr(key) + '">' + foldIc() +
      '<span class="col"><span class="fn">' + esc(name) + '</span>' +
      '<span class="fmeta">' + esc(meta) + '</span></span><span class="fchev">›</span></button>';
  }
  function filesBody() {
    var p = fp;
    var title = '文件', rows = '', hint = '';

    if (p[0] === 'disk') {
      // OS磁盘：IndexedDB 虚拟盘（与桌面访达同一份数据）
      title = 'OS磁盘';
      var mcur = p.length > 1 ? p[p.length - 1] : 'disk';
      var mtrash = mcur === 'trash';
      if (!window.XZFS) {
        rows = '<p class="fl-none">此浏览器不支持本地存储，无法使用 OS磁盘</p>';
      } else if (mdisk.err) {
        rows = '<p class="fl-none">读取失败：' + esc(mdisk.err) + '</p>';
      } else if (mdisk.key !== p.join('|') || !mdisk.items || !mdisk.trail) {
        title = mtrash ? '废纸篓' : '磁盘';
        rows = '<p class="fl-none">正在读取磁盘…</p>';
      } else {
        title = mtrash ? '废纸篓' : (mdisk.trail.length ? mdisk.trail[mdisk.trail.length - 1].name : 'OS磁盘');
        if (fSearch) {
          if (mdisk.q !== fSearch) {
            rows = '<p class="fl-none">正在搜索…</p>';
            scheduleMDiskSearch();
          } else {
            var mhits = mdisk.hits || [];
            title = '搜索结果';
            rows = mhits.length
              ? mhits.slice(0, 80).map(function (h) {
                  var hd = h.kind === 'dir';
                  return '<button class="fl-row" type="button" ' + (hd ? 'data-mdir="' + attr(h.id) + '"' : 'data-mfile="' + attr(h.id) + '"') + '>' +
                    (hd ? '<span class="fl-fold">' + SVG.folder + '</span>' : '<span class="fl-doc' + (M_CLS[mKind(h.name, h.mime)] || '') + '"></span>') +
                    '<span class="col"><span class="fn">' + hl(h.name, fSearch) + '</span><span class="fmeta">' + esc(h.loc) + '</span></span>' +
                    '<span class="fchev">›</span></button>';
                }).join('')
              : '<p class="fl-none">没有找到「' + esc(fSearch) + '」相关文件</p>';
            hint = mhits.length + ' 个文件命中' + (mhits.length > 80 ? '（显示前 80）' : '');
          }
        } else {
          var mits = mdisk.items || [];
          if (mtrash) {
            rows = '<div class="md-act"><button type="button" class="danger" data-mdisk-empty>清倒废纸篓</button></div>';
            rows += mits.length ? mits.map(function (m) { return rowMTrash(m, true); }).join('') : '<p class="fl-none">废纸篓是空的</p>';
            hint = mits.length + ' 个项目 · 点「放回原处」还原';
          } else {
            rows = '<div class="md-act"><button type="button" data-mdisk-mkdir>＋ 文件夹</button><button type="button" data-mdisk-mkfile>＋ 文稿</button><button type="button" data-mdisk-import>导入文件</button></div>';
            if (p.length === 1) rows += '<div class="md-act md-act2"><button type="button" data-mdisk-bkexp>导出备份</button><button type="button" data-mdisk-bkimp>导入备份</button><button type="button" class="danger" data-mdisk-erase>抹掉磁盘</button></div>';
            rows += mits.length ? mits.map(function (m) { return rowMDisk(m); }).join('') : '<p class="fl-none">这个文件夹是空的</p>';
            if (p.length === 1) rows += rowNav('disk|trash', '废纸篓', '删除的项目可在这里放回原处');
            hint = mits.length + ' 个项目 · 点文件夹进入，点文件预览，⋯ 更多';
          }
        }
      }

    } else if (p[0] === 'local') {
      // 本机文件：内存目录树（只在本次会话有效、只读）
      if (!mloc) {
        title = '本机文件';
        rows = localPickRow('选择文件夹…', '从手机里选一个文件夹，只在本机读取、不上传');
        hint = '仅在本机读取，不上传服务器';
      } else {
        var segs = p.slice(1);
        title = segs.length ? segs[segs.length - 1] : mloc.name;
        var kw0 = fSearch.toLowerCase();
        if (fSearch) {
          var hits = [];
          (function walkNd(nd, base) {
            nd.f.forEach(function (it) {
              if ((base + it.n).toLowerCase().indexOf(kw0) > -1) hits.push({ rel: base + it.n, it: it });
            });
            Object.keys(nd.c).sort(mNatCmp).forEach(function (d) { walkNd(nd.c[d], base + d + '/'); });
          })(mloc.tree, '');
          title = '搜索结果';
          rows = hits.length
            ? hits.slice(0, 80).map(function (h) {
                return rowLocalFile(h.rel, h.it.n, relDir(h.rel) + ' · ' + mSize(h.it.f.size));
              }).join('')
            : '<p class="fl-none">没有找到「' + esc(fSearch) + '」相关文件</p>';
          hint = hits.length + ' 个文件命中' + (hits.length > 80 ? '（显示前 80）' : '');
        } else {
          var nd = mloc.tree, okNd = true;
          for (var si = 0; si < segs.length; si++) {
            nd = nd && nd.c[segs[si]];
            if (!nd) { okNd = false; break; }
          }
          if (!okNd) {
            rows = '<p class="fl-none">该目录已不存在，请重新选择文件夹</p>';
            hint = '';
          } else {
            var dn = Object.keys(nd.c).sort(mNatCmp);
            var fn = nd.f.slice().sort(function (a, b) { return mNatCmp(a.n, b.n); });
            var maxRows = 500, out = [];
            dn.forEach(function (d) {
              if (out.length >= maxRows) return;
              out.push(rowNav('local|' + encSegs(segs.concat(d)), d, mCount(nd.c[d]) + ' 个文件'));
            });
            fn.forEach(function (it) {
              if (out.length >= maxRows) return;
              out.push(rowLocalFile(segs.concat(it.n).join('/'), it.n, mSize(it.f.size) + ' · ' + mTime(it.f.lastModified)));
            });
            rows = out.join('');
            var tot = dn.length + fn.length;
            if (!tot) rows = '<p class="fl-none">这个文件夹是空的</p>';
            // 记住的目录可反复进出；要换目录在本机根列表里重新选
            if (!segs.length) rows += localPickRow('重新选择文件夹…', mloc.name + ' · 共 ' + mloc.n + ' 个文件 · 本次会话有效');
            hint = '本机 · ' + dn.length + ' 个文件夹 · ' + fn.length + ' 个文件' +
              (tot > maxRows ? '（显示前 ' + maxRows + ' 项）' : '') + ' · 只读不上传';
          }
        }
      }

    } else if (p[0] === 'sys') {
      // 系统卷：只读系统组件目录（与桌面访达「系统卷」同一份 XZSysVol；卸载与还原在 设置 ▸ 系统卷）
      var SVm = window.XZSysVol;
      var svs = SVm ? SVm.list('mobile') : [];
      title = '系统卷';
      if (fSearch) {
        var kw1 = fSearch.toLowerCase();
        svs = svs.filter(function (it) { return (it.name + ' ' + it.catName + ' ' + it.key).toLowerCase().indexOf(kw1) > -1; });
        title = '搜索结果';
      }
      if (!SVm) rows = '<p class="fl-none">系统卷模块尚未就绪，请刷新页面重试</p>';
      else if (!svs.length) rows = '<p class="fl-none">没有找到「' + esc(fSearch || '') + '」相关的组件</p>';
      else rows = svs.map(function (it) {
        var stt = it.prot ? '系统保护' : (it.off ? '已卸载' : '可卸载');
        return '<div class="fl-row md-row"><span class="md-main static"><span class="fl-doc fl-txt"></span>' +
          '<span class="col"><span class="fn">' + esc(it.name) + '</span><span class="fmeta">' + esc(it.catName + ' · ' + stt) + '</span></span></span></div>';
      }).join('');
      var st1 = SVm ? SVm.stats('mobile') : null;
      hint = svs.length + ' 个系统组件' + (st1 ? ' · 系统保护 ' + st1.prot + ' · 可卸载 ' + st1.removable + ' · 已卸载 ' + st1.off : '') + ' · 只读，卸载与还原请到 设置 ▸ 系统卷';

    } else if (!p.length) {
      rows = (window.XZSysVol ? rowNav('sys', '系统卷', '只读 · ' + window.XZSysVol.stats('mobile').total + ' 个系统组件') : '') +
        rowNav('disk', 'OS磁盘', '内置盘 · 桌面 / 文稿 / 下载 / 图片 / 音乐 · 可读写') +
        (mloc
        ? rowNav('local', '本机文件', mloc.name + ' · ' + mloc.n + ' 个文件 · 仅本机读取')
        : localPickRow('本机文件', '选择手机里的文件夹或文件 · 仅本机读取、不上传'));
      hint = '点文件夹逐层进入，点条目预览';
    }

    // 搜索框 DOM 固定：清除键/麦克风由 CSS :placeholder-shown 切换。
    // 输入时只重绘 .fl-results，绝不重建 input——否则中文 IME 拼音组合会被打断。
    var searchBox = '<div class="fl-search">' + SVG.mag +
      '<input class="fl-search-in" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="' + (p[0] === 'local' ? '搜索本机文件名…' : p[0] === 'sys' ? '搜索系统组件…' : '搜索磁盘文件名…') + '" aria-label="' + (p[0] === 'local' ? '搜索本机文件' : p[0] === 'sys' ? '搜索系统组件' : '搜索磁盘文件') + '" />' +
      '<button class="fl-search-clear" type="button" aria-label="清除搜索">✕</button>' +
      '<span class="mic">' + SVG.mic + '</span></div>';

    return '<h1 class="fl-title">' + esc(title || '文件') + '</h1>' +
      searchBox + '<div class="fl-results">' +
      rows + '<p class="fl-count">' + esc(hint) + '</p>' +
      '</div>';
  }

  function renderFiles() {
    var box = document.getElementById('fl-body');
    if (!box) return;
    box.innerHTML = filesBody();
    box.scrollTop = 0;
    var homeBtn = document.querySelector('#scr-doc [data-fhome]');
    if (homeBtn) homeBtn.style.display = fp.length ? '' : 'none';
    // 全量重绘后同步搜索框的值（进入/切目录时 fSearch 已清空，这里仅为稳妥）
    var inp = document.querySelector('#scr-doc .fl-search-in');
    if (inp) inp.value = fSearch;
  }

  // 仅重绘搜索结果区：搜索输入框 DOM 保持稳定，中文 IME 拼音组合不会被打断。
  function renderResults() {
    var box = document.getElementById('fl-body');
    if (!box) return;
    var wrap = box.querySelector('.fl-results');
    if (!wrap) { renderFiles(); return; }
    var tmp = document.createElement('div');
    tmp.innerHTML = filesBody();
    var nw = tmp.querySelector('.fl-results');
    var nt = tmp.querySelector('.fl-title');
    var ht = box.querySelector('.fl-title');
    if (nw) wrap.innerHTML = nw.innerHTML;
    if (ht && nt) ht.textContent = nt.textContent;
    box.scrollTop = 0;
  }

  function filesScr() {
    return '<div class="scr files" id="scr-doc">' +
      '<button class="fl-float lft" data-fback>‹</button>' +
      '<button class="fl-float rgt" type="button" data-fhome>根目录</button>' +
      '<input type="file" id="mloc-in" class="mloc-in" webkitdirectory multiple tabindex="-1" aria-hidden="true" />' +
      '<input type="file" id="mdisk-in" class="mloc-in" multiple tabindex="-1" aria-hidden="true" />' +
      '<input type="file" id="mdisk-bkin" class="mloc-in" accept=".json,application/json" tabindex="-1" aria-hidden="true" />' +
      '<div class="scr-body" id="fl-body"></div>' +
      '<div class="mlv" id="mlv" role="dialog" aria-modal="true" aria-label="本机文件预览">' +
      '<header class="nav"><button class="back" type="button" data-mlvclose><span class="chev">‹</span> 文件</button><b class="ttl" id="mlv-ttl"></b><button class="mlv-act" type="button" data-mlvedit hidden>编辑</button></header>' +
      '<div class="mlv-body" id="mlv-body"></div>' +
      '</div></div>';
  }

  /* 通讯录（原「团队」）→ 我的名片 + 联系人列表（动态渲染：数据在 os/contacts.js，可增删改） */
  function teamScr() {
    var alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('').join('<br>');
    return '<div class="scr cts" id="scr-team">' +
      '<button class="fl-float lft" data-back>‹</button>' +
      '<p class="cts-title">联系人</p>' +
      '<button class="fl-float rgt" type="button" data-ios-add aria-label="新增联系人">＋</button>' +
      '<div class="scr-body" id="team-body"></div>' +
      '<div class="alpha-index">' + alpha + '</div>' +
      '<div class="fl-tabwrap"><div class="fl-tabbar">' +
      '<button class="fl-tab" type="button">' + SVG.phone + '通话</button>' +
      '<button class="fl-tab on" type="button">' + SVG.person + '通讯录</button>' +
      '<button class="fl-tab" type="button">' + SVG.keypad + '拨号键盘</button>' +
      '</div><button class="fl-circle" type="button">' + SVG.mag + '</button></div></div>';
  }
  function ctLetter(p) {
    var s = String(p.en || '').replace(/\s+/g, '') || String(p.nm || '?').replace(/\s+/g, '');
    var ch = (s.charAt(0) || '#').toUpperCase();
    return /[A-Z0-9]/.test(ch) ? ch : '#';
  }
  function renderTeam() {
    var body = document.getElementById('team-body');
    var X = CTX();
    if (!body || !X) return;
    var me = X.me();
    var rows = X.list().map(function (m) {
      return '<p class="sec-letter">' + esc(ctLetter(m)) + '</p>' +
        '<button class="cts-row" data-member="' + attr(m.id) + '"><img src="' + attr(X.avatar(m.id)) + '" alt="" /><span class="nm">' + esc(m.nm) + '</span></button>';
    }).join('');
    body.innerHTML =
      '<button class="me-row" type="button" data-mycard><img src="' + attr(X.avatar('me')) + '" alt="" /><span><span class="nm">' + esc((me.en || 'Aunger') + ' OS') + '</span><span class="sub">我的名片</span></span></button>' +
      rows +
      '<p class="fl-count">' + X.list().length + ' 张名片</p>';
  }
  // 数据变化（头像读完 / 设置或通讯录改了名片 / 另一标签页改动）：刷新列表与正在看的名片
  document.addEventListener('xz-contacts', function () {
    if (document.getElementById('team-body')) renderTeam();
    var ds = document.getElementById('scr-team-d');
    if (ds && ds.classList.contains('open') && !teState) fillDetail(ctDetailId);
    if (document.getElementById('scr-term')) refreshTermBrand();
  });
  /* 名片 → 液态玻璃 */
  function teamDetailScr() {
    return '<div class="scr ct-glass" id="scr-team-d">' +
      '<button class="fl-float lft" data-back>‹</button>' +
      '<button class="fl-float rgt pill" type="button" data-ios-edit>编辑</button>' +
      '<div class="cg-body" id="ct-detail-body"></div></div>';
  }
  /* 名片编辑屏（新增 / 编辑本人 / 编辑联系人共用） */
  function teamEditScr() {
    return '<div class="scr te" id="scr-team-e">' +
      '<button class="fl-float lft" data-back>‹</button>' +
      '<p class="cts-title" id="te-title">编辑名片</p>' +
      '<div class="scr-body te-body">' +
        '<div class="te-avwrap">' +
          '<img id="te-av" src="" alt="头像预览" />' +
          '<div class="te-avacts">' +
            '<button type="button" class="te-btn" data-te-avpick>更换头像</button>' +
            '<button type="button" class="te-btn" data-te-avrm>恢复默认</button>' +
          '</div>' +
          '<input type="file" accept="image/*" id="te-avfile" hidden />' +
        '</div>' +
        '<div class="te-card">' +
          '<label class="te-f"><span>姓名</span><input type="text" id="te-nm" maxlength="24" placeholder="如 张三" autocomplete="off" /></label>' +
          '<label class="te-f"><span>英文名<small id="te-en-hint">锁屏显示「英文名 OS」，留空回退 Aunger OS</small></span><input type="text" id="te-en" maxlength="24" placeholder="如 Jesen" autocomplete="off" /></label>' +
          '<label class="te-f"><span>头衔</span><input type="text" id="te-role" maxlength="40" autocomplete="off" /></label>' +
          '<label class="te-f"><span>简介</span><textarea id="te-bio" rows="2" maxlength="120"></textarea></label>' +
          '<label class="te-f"><span>坐标</span><input type="text" id="te-loc" maxlength="40" autocomplete="off" /></label>' +
        '</div>' +
        '<p class="te-err" id="te-err" hidden></p>' +
        '<button type="button" class="te-save" id="te-save">保存</button>' +
        '<button type="button" class="te-del" id="te-del" hidden>删除联系人</button>' +
      '</div>' +
    '</div>';
  }
  var ctDetailId = 'me';
  function fillDetail(idOrObj) {
    var X = CTX();
    if (!X) return;
    var id = typeof idOrObj === 'string' ? idOrObj : (idOrObj && idOrObj.id);
    var m = id === 'me' ? X.me() : X.find(id);
    if (!m) return;
    ctDetailId = id;
    var body = document.getElementById('ct-detail-body');
    if (!body) return;
    body.classList.remove('is-calling');
    var dScr = document.getElementById('scr-team-d');
    if (dScr) dScr.classList.remove('in-call');
    var av = X.avatar(id);
    var callAttr = id === 'me' ? ' data-ios-call="me"' : '';
    body.innerHTML =
      '<img class="cg-avatar" src="' + attr(av) + '" alt="' + attr(m.nm) + '" />' +
      '<h2 class="cg-name">' + esc(m.nm) + (id === 'me' ? '<span class="cg-me">本人</span>' : '') + '</h2><p class="cg-role">' + esc(m.role) + '</p>' +
      '<div class="cg-acts">' +
      '<button type="button" aria-label="信息"><img src="os/icons/ctl/ct-msg.svg" alt="" /></button>' +
      '<button type="button" aria-label="拨打' + attr(m.nm) + '"' + callAttr + '><img src="os/icons/ctl/ct-call.svg" alt="" /></button>' +
      '<button type="button" aria-label="视频"><img src="os/icons/ctl/ct-video.svg" alt="" /></button>' +
      '<button type="button" aria-label="邮件"><img src="os/icons/ctl/ct-mail.svg" alt="" /></button>' +
      '</div>' +
      '<div class="cg-card"><div class="cg-photo"><img src="' + attr(av) + '" alt="" /><span class="t">联系人照片与海报</span><span class="chev">›</span></div></div>' +
      '<div class="cg-card">' +
      '<div class="cg-kv"><p class="k">简介</p><p class="v">' + esc(m.bio) + '</p></div>' +
      '<div class="cg-kv"><p class="k">坐标</p><p class="v">' + esc(m.loc) + '</p></div>' +
      '</div>';
  }
  /* 编辑态：{ id, isNew, file, clearAv, avPrev } */
  var teState = null;
  function teClearPrev() {
    if (teState && teState.avPrev) { try { URL.revokeObjectURL(teState.avPrev); } catch (e) {} }
  }
  function openTeamEdit(id) {
    var X = CTX();
    if (!X) return;
    if (id !== 'new' && id !== 'me' && !X.find(id)) return;
    teClearPrev();
    teState = { id: id, isNew: id === 'new', file: null, clearAv: false, avPrev: '' };
    var el = document.getElementById('scr-team-e');
    if (!el) return;
    var p = id === 'new' ? { nm: '', en: '', role: '', bio: '', loc: '' } : (id === 'me' ? X.me() : X.find(id));
    el.querySelector('#te-title').textContent = id === 'new' ? '新增联系人' : (id === 'me' ? '编辑我的名片' : '编辑名片');
    el.querySelector('#te-nm').value = p.nm || '';
    el.querySelector('#te-en').value = p.en || '';
    // 英文名的锁屏说明只给「我的名片」看；新增 / 其他联系人只留字段名
    var enh = el.querySelector('#te-en-hint');
    if (enh) enh.style.display = id === 'me' ? '' : 'none';
    el.querySelector('#te-role').value = p.role || '';
    el.querySelector('#te-bio').value = p.bio || '';
    el.querySelector('#te-loc').value = p.loc || '';
    el.querySelector('#te-av').src = id === 'new' ? TE_AV_EMPTY : X.avatar(id);
    var er = el.querySelector('#te-err');
    er.hidden = true; er.textContent = '';
    el.querySelector('#te-del').hidden = !(id !== 'new' && id !== 'me');
    openScr('scr-team-e');
  }
  function saveTeamEdit() {
    var X = CTX();
    if (!X || !teState) return;
    var el = document.getElementById('scr-team-e');
    if (!el) return;
    var val = function (s) { var n = el.querySelector(s); return n ? n.value : ''; };
    var vals = { nm: val('#te-nm'), en: val('#te-en'), role: val('#te-role'), bio: val('#te-bio'), loc: val('#te-loc') };
    var er = el.querySelector('#te-err');
    if (!String(vals.nm).replace(/\s+/g, '')) {
      er.textContent = '姓名不能为空'; er.hidden = false;
      var ni = el.querySelector('#te-nm'); if (ni) ni.focus();
      return;
    }
    er.hidden = true;
    var st = teState;
    var target = st.isNew ? X.add(vals) : (X.update(st.id, vals), st.id);
    var done = function () {
      var wasNew = st.isNew;
      if (teState === st) { teClearPrev(); teState = null; }
      back();                    // 离开编辑屏，回到名片详情 / 通讯录
      renderTeam();
      if (!wasNew) fillDetail(target);
    };
    if (st.file) {
      X.setAvatar(target, st.file).then(done, function (err) {
        var m = err && err.message;
        er.textContent = m === 'toobig' ? '头像图片超过 20MB，请换一张小一点的' : '头像保存失败（可能格式不支持或存储空间不足）';
        er.hidden = false;
        if (st.isNew) { st.isNew = false; st.id = target; teState.id = target; var d = el.querySelector('#te-del'); if (d) d.hidden = false; }
      });
    } else if (st.clearAv) {
      X.clearAvatar(target).then(done, done);
    } else {
      done();
    }
  }
  function deleteTeamEdit() {
    var X = CTX();
    if (!X || !teState || teState.isNew || teState.id === 'me') return;
    var who = X.find(teState.id);
    if (!who) return;
    if (!window.confirm('删除「' + who.nm + '」这张名片？')) return;
    var did = teState.id;
    teClearPrev(); teState = null;
    X.remove(did);
    renderTeam();
    back();   // 关编辑屏
    back();   // 关名片详情，回通讯录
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
      '<div class="cg-call-orb"><span></span><span></span><img src="' + attr(m.av) + '" alt="" /></div>' +
      '<p class="cg-call-chip">音频通话</p>' +
      '<h2>' + esc(m.nm) + '</h2>' +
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
      iosCallTimer = setTimeout(function () { fillDetail(iosCallMember ? iosCallMember.id : 'me'); }, 900);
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
    var X = CTX();
    if (!X) return;
    var m = id === 'me' ? X.me() : X.find(id);
    if (!m) return;
    iosCallRun += 1;
    var run = iosCallRun;
    iosCallMember = { id: id, nm: m.nm, av: X.avatar(id) };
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
    return '<div class="cs-wrap fx-page pane-' + key + '" data-page="' + key + '" data-tk="' + key + '">' +
      '<div class="cs-brand"><img src="os/icons/claude.svg" alt="" /><b>' + f.wm + '</b><span class="x">×</span><span class="by" data-brand-os>Aunger OS</span></div>' +
      '<h1 class="cs-h-m">' + f.h + '</h1>' + cases + '</div>';
  }
  /* ---------- 仿 Safari：多标签页 + 地址栏 + 标签面板 ----------
     对齐桌面 os/apps.js 的浏览器行为，按触控重排（不做多窗口）：
     · 底部工具条：[‹ 后退] [地址胶囊：点一下变输入框] [› 前进] [↗ 分享] [N 标签]
     · 输入网址/搜索词回车：预览标签内跳转记历史；固定页上回车开新预览标签；
       禁止内嵌的站点直接系统新标签打开并提示（同桌面 NO_FRAME）
     · 标签可关（IP检测固定不可关），全关自动补一张空白新标签；新标签页 = iOS 起始页收藏
     · 主页工具卡 postMessage 仍开预览标签并按地址复用 */
  var IP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5.6c0 4.3-2.9 7.9-7 9.4-4.1-1.5-7-5.1-7-9.4V6l7-3Z"/><path d="m9 12 2 2 4-4.5"/></svg>';
  var GLOBE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 4 5.3 4 8.5s-1.4 6.1-4 8.5c-2.6-2.4-4-5.3-4-8.5s1.4-6.1 4-8.5Z"/></svg>';
  var GRID_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/></svg>';
  var SHARE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 11.5h-1A1.5 1.5 0 0 0 4 13v5.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V13a1.5 1.5 0 0 0-1.5-1.5h-1"/><path d="M12 15V3.5"/><path d="m8 7.5 4-4 4 4"/></svg>';
  var FX_FIXED = {
    fable:  { key: 'fable',  name: 'Claude Fable',  icon: 'os/icons/claude.svg', render: true, url: 'os/case-sites/claude-fable.html' },
    design: { key: 'design', name: 'Claude Design', icon: 'os/icons/claude.svg', render: true, url: 'os/case-sites/claude-design.html' },
    ip:     { key: 'ip',     name: 'IP检测',        icon: '', src: '/safeip/', pinned: true }
  };
  var FX_FAVS = ['fable', 'design', 'ip'];
  // 起始页书签（2026-12-31）：与桌面设置 xz.settings.v1.links 共享同一份，只在新标签页收藏里显示，不预置为默认网页
  var FX_BM_DEF = [
    { name: '个人主页', url: 'https://l1n2.com' },
    { name: '私藏好站', url: 'https://nav.l1n2.com' }
  ];
  function fxLinks() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem('xz.settings.v1') || '{}') || {}; } catch (e) { raw = {}; }
    if (!Array.isArray(raw.links)) return FX_BM_DEF;
    var out = [];
    raw.links.slice(0, 8).forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var u = String(it.url == null ? '' : it.url).trim();
      if (!/^https?:\/\//i.test(u) || /\s/.test(u)) return;
      var p;
      try { p = new URL(u); if ((p.protocol !== 'http:' && p.protocol !== 'https:') || !p.hostname) return; } catch (e) { return; }
      var n = String(it.name == null ? '' : it.name).replace(/\s+/g, ' ').trim().slice(0, 16);
      if (!n) n = p.hostname.replace(/^www\./, '').slice(0, 16);
      out.push({ name: n, url: u });
    });
    return out;
  }
  function fxBmHtml() {
    return fxLinks().map(function (l, i) {
      return '<button class="fx-fav-btn" type="button" data-fxbm="' + i + '" aria-label="' + attr(l.name) + '">' +
        '<span class="tile">' + GLOBE_SVG + '</span><span class="lb">' + esc(l.name) + '</span></button>';
    }).join('');
  }
  // 主屏 AI 外链（同桌面启动台三项）：点主屏图标 → 在内嵌 Safari 开预览标签（同址复用已有标签）
  var FX_HOME_APPS = {
    doubao:     { url: 'https://www.doubao.com/', title: '豆包', icon: 'os/icons/doubao.png' },
    yuanbao:    { url: 'https://so.qq.com/', title: '元宝搜索', icon: 'os/icons/yuanbao.png' }
  };
  var fxTabs = [];        // 标签对象数组，顺序即面板顺序
  var fxActive = '';      // 当前标签 key
  var fxSeq = 0;
  var fxEditing = false;  // 地址栏编辑态
  var fxInited = false;
  var fxResetPending = false;  // 设置里改了「关闭默认站点」：下次打开 Safari 时按新设置重建标签
  var fxToastTm = 0;

  // 常见禁止 iframe 嵌套的站点：命中直接用系统新标签，省一次白屏（名单同桌面版）
  var FX_NO_FRAME = ['google.com', 'googleusercontent.com', 'github.com', 'x.com', 'twitter.com',
    'youtube.com', 'facebook.com', 'instagram.com', 'linkedin.com', 'reddit.com', 'amazon.com',
    'taobao.com', 'tmall.com', 'jd.com', 'weibo.com', 'zhihu.com', 'xiaohongshu.com',
    'bilibili.com', 'douyin.com', 'iqiyi.com', 'youku.com', 'weixin.qq.com', 'baidu.com',
    'apple.com', 'microsoft.com', 'openai.com', 'chatgpt.com', 'claude.ai', 'notion.so', 'figma.com'];
  function fxHostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function fxInNoFrame(host) {
    return FX_NO_FRAME.some(function (d) { return host === d || host.slice(-(d.length + 1)) === '.' + d; });
  }
  function fxAbs(u) {
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    try { return new URL(u, location.href).href; } catch (e) { return ''; }
  }
  // 像网址：带协议 / IPv4 / 域名.字母后缀（可带端口与路径）；其余一律当搜索词（同桌面）
  function fxLooksUrl(v) {
    if (/^https?:\/\//i.test(v)) return true;
    if (/\s/.test(v)) return false;
    if (/^\d{1,3}(\.\d{1,3}){3}(:\d{2,5})?(\/.*)?$/.test(v)) return true;
    return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}(:\d{2,5})?(\/.*)?$/i.test(v);
  }
  function fxSearchUrl(q) { return 'https://so.qq.com/isearch?query=' + encodeURIComponent(q); }

  function fxScrEl() { return document.getElementById('scr-fx'); }
  function fxTabByKey(k) {
    for (var i = 0; i < fxTabs.length; i++) if (fxTabs[i].key === k) return fxTabs[i];
    return null;
  }
  function fxActiveTab() { return fxTabByKey(fxActive) || fxTabs[0] || null; }
  function fxIframe(tab) { return tab && tab.pane ? tab.pane.querySelector('iframe.fx-frame') : null; }
  function fxSheetOpen() {
    var scr = fxScrEl(), sh = scr && scr.querySelector('.fx-sheet');
    return !!(sh && sh.classList.contains('open'));
  }
  // 地址栏里可编辑/可分享的真实网址：空白页为空；固定页取各自真实路径；预览页取当前条目
  function fxTabUrl(tab) {
    if (!tab || tab.kind === 'blank') return '';
    var def = tab.fixed ? FX_FIXED[tab.key] : null;
    if (def) return fxAbs(def.src || def.url || '');
    return tab.url || '';
  }
  function fxIcoHtml(tab) {
    if (tab && tab.fixed) {
      var def = FX_FIXED[tab.key];
      if (def && def.icon) return '<img class="fx-mini" src="' + attr(def.icon) + '" alt="" />';
      return '<span class="fx-mini fx-ico-svg">' + IP_SVG + '</span>';
    }
    if (tab && tab.kind === 'frame') {
      var fi = fxFrameIcon(tab.url);
      if (fi) return '<img class="fx-mini" src="' + attr(fi) + '" alt="" />';
      return '<span class="fx-mini fx-ico-svg">' + GLOBE_SVG + '</span>';
    }
    return '<span class="fx-mini fx-ico-svg">' + GRID_SVG + '</span>';
  }
  // 已知站点（主屏 AI 外链）在标签胶囊与面板里显示自家图标，其余预览页用地球图标
  function fxFrameIcon(url) {
    for (var k in FX_HOME_APPS) {
      if (FX_HOME_APPS.hasOwnProperty(k) && FX_HOME_APPS[k].url === url) return FX_HOME_APPS[k].icon;
    }
    return '';
  }

  // 懒挂 iframe：首次激活该页才真正请求
  function fxFrame(tab, url, title) {
    if (!tab || !tab.pane) return;
    if (!tab.pane.querySelector('iframe.fx-frame')) {
      var f = document.createElement('iframe');
      f.className = 'fx-frame';
      f.setAttribute('referrerpolicy', 'no-referrer');
      f.setAttribute('title', title || '网页');
      f.setAttribute('src', url);
      tab.pane.classList.add('frame');
      tab.pane.appendChild(f);
    }
  }

  function fxPaintBar() {
    var scr = fxScrEl(); if (!scr) return;
    var tab = fxActiveTab();
    var ic = scr.querySelector('.fx-pill .fx-ico');
    if (ic) ic.innerHTML = tab ? fxIcoHtml(tab) : '';
    var nm = scr.querySelector('.fx-pill .fx-name');
    if (nm) {
      var blank = !tab || tab.kind === 'blank';
      nm.textContent = !tab ? '' : (blank ? '搜索或输入网址' : (tab.title || ''));
      nm.classList.toggle('ph', blank);
    }
    var back = scr.querySelector('[data-fxnav="back"]');
    var fwd = scr.querySelector('[data-fxnav="forward"]');
    var hist = tab && tab.hist ? tab.hist : [];
    var hi = tab && typeof tab.hi === 'number' ? tab.hi : 0;
    if (back) back.disabled = !(hist.length && hi > 0);
    if (fwd) fwd.disabled = !(hist.length && hi < hist.length - 1);
    var cnt = scr.querySelector('.fx-count');
    if (cnt) cnt.textContent = fxTabs.length;
  }

  function fxActivate(key) {
    var scr = fxScrEl(); if (!scr) return;
    var tab = fxTabByKey(key); if (!tab) return;
    if (fxEditing) fxEdit(false);   // 切页/开新页时收起地址栏编辑态
    fxActive = key;
    scr.querySelectorAll('.fx-body > .fx-page').forEach(function (p) {
      p.classList.toggle('on', p.getAttribute('data-tk') === key);
    });
    if (tab.kind === 'fixed') fxFrame(tab, FX_FIXED[key].src, tab.title);
    fxPaintBar();
  }

  function fxRefreshSheet() {
    var scr = fxScrEl(), sh = scr && scr.querySelector('.fx-sheet');
    if (sh) sh.innerHTML = fxSheetHtml();
  }

  function fxSheetHtml() {
    var rows = fxTabs.map(function (t) {
      return '<div class="fx-srow' + (t.key === fxActive ? ' on' : '') + '">' +
        '<button class="fx-srow-main" type="button" data-fxswitch="' + attr(t.key) + '">' +
          '<span class="fx-sico">' + fxIcoHtml(t) + '</span>' +
          '<span class="fx-stitle">' + esc(t.title || '新标签页') + '</span>' +
        '</button>' +
        (t.pinned ? '' : '<button class="fx-srow-x" type="button" data-fxclose="' + attr(t.key) + '" aria-label="关闭标签页">×</button>') +
      '</div>';
    }).join('');
    return '<h4><span>标签页 · ' + fxTabs.length + '</span><button class="fx-sheet-done" type="button" data-fxsheet>完成</button></h4>' +
      '<div class="fx-slist">' + rows + '</div>' +
      '<button class="fx-sheet-add" type="button" data-fxnew><span class="plus">＋</span>新建标签页</button>';
  }

  function fxSheet(open) {
    var scr = fxScrEl(); if (!scr) return;
    var sh = scr.querySelector('.fx-sheet');
    var mask = scr.querySelector('.fx-mask');
    if (!sh) return;
    if (typeof open !== 'boolean') open = !sh.classList.contains('open');
    if (open) {
      if (fxEditing) fxEdit(false);
      fxRefreshSheet();
      sh.removeAttribute('hidden');
    }
    sh.classList.toggle('open', open);
    if (mask) mask.classList.toggle('open', open);
    if (!open) setTimeout(function () {
      if (!sh.classList.contains('open')) sh.setAttribute('hidden', '');
    }, 300);
  }

  function fxToast(msg) {
    var scr = fxScrEl(); if (!scr) return;
    var t = scr.querySelector('.fx-toast'); if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(fxToastTm);
    fxToastTm = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function fxOpenExternal(url) {
    var a = fxAbs(url); if (!a) return;
    var w = null;
    try { w = window.open(a, '_blank', 'noopener'); } catch (e) {}
    if (!w) {
      try {
        var link = document.createElement('a');
        link.href = a; link.target = '_blank'; link.rel = 'noopener';
        document.body.appendChild(link); link.click();
        if (link.parentNode) link.parentNode.removeChild(link);
      } catch (e2) {}
    }
  }

  function fxShare() {
    var tab = fxActiveTab();
    if (!tab) return;
    if (tab.kind === 'blank') { fxToast('先输入网址，再分享'); return; }
    var u = fxTabUrl(tab);
    if (!u) { fxToast('当前页面没有可分享的网址'); return; }
    fxOpenExternal(u);
    fxToast('已在新标签页打开');
  }

  // 固定页：Claude Fable / Claude Design / IP检测（关掉后可从新标签页收藏找回）
  function fxOpenFixed(key) {
    var scr = fxScrEl(); if (!scr) return;
    var def = FX_FIXED[key]; if (!def) return;
    if (fxEditing) fxEdit(false);
    if (fxTabByKey(key)) { fxActivate(key); return; }
    var pane = scr.querySelector('.fx-body > .fx-page[data-tk="' + key + '"]');
    if (!pane) return;
    fxTabs.push({
      key: key, kind: def.render ? 'render' : 'fixed', fixed: true, pinned: !!def.pinned,
      title: def.name, url: def.src || '', hist: [], hi: -1, pane: pane
    });
    fxActivate(key);
  }

  // 新开预览标签（同地址复用已有预览标签，同桌面 openPreview）
  function fxFrameTab(url, title) {
    var scr = fxScrEl(); if (!scr) return null;
    for (var i = 0; i < fxTabs.length; i++) {
      var t = fxTabs[i];
      if (t.kind === 'frame' && t.url === url) { fxActivate(t.key); return t; }
    }
    var key = 'tab' + (++fxSeq);
    var pane = document.createElement('div');
    pane.className = 'fx-page';
    pane.setAttribute('data-tk', key);
    var body = scr.querySelector('.fx-body');
    if (body) body.appendChild(pane);
    var tab = { key: key, kind: 'frame', title: title || '网页', url: url, hist: [{ u: url, t: title || '网页' }], hi: 0, pane: pane };
    fxTabs.push(tab);
    fxFrame(tab, url, tab.title);
    fxActivate(key);
    return tab;
  }

  function fxLoadTab(tab) {
    var e = tab.hist[tab.hi]; if (!e) return;
    tab.url = e.u; tab.title = e.t;
    var f = fxIframe(tab);
    if (!f) fxFrame(tab, e.u, e.t);
    else { try { f.setAttribute('src', e.u); } catch (err) {} }
    fxPaintBar();
    if (fxSheetOpen()) fxRefreshSheet();
  }
  // 预览标签内继续输入地址：当前标签内跳转并记历史（像真浏览器）
  function fxHistPush(tab, url, title) {
    tab.hist = tab.hist.slice(0, tab.hi + 1);
    tab.hist.push({ u: url, t: title });
    tab.hi = tab.hist.length - 1;
    fxLoadTab(tab);
  }
  function fxHistGo(dir) {
    var tab = fxActiveTab();
    if (!tab || !tab.hist || !tab.hist.length) return;
    var ni = tab.hi + dir;
    if (ni < 0 || ni >= tab.hist.length) return;
    tab.hi = ni;
    fxLoadTab(tab);
  }

  function fxEdit(on) {
    var scr = fxScrEl(); if (!scr) return;
    if (!!on === fxEditing) return;
    var inp = scr.querySelector('.fx-url');
    if (on) {
      if (fxSheetOpen()) fxSheet(false);
      fxEditing = true;
      scr.classList.add('fx-editing');
      if (inp) {
        inp.value = fxTabUrl(fxActiveTab());
        setTimeout(function () {
          if (!fxEditing) return;
          try { inp.focus(); inp.select(); } catch (e) {}
        }, 40);
      }
    } else {
      fxEditing = false;
      scr.classList.remove('fx-editing');
      if (inp) { inp.value = ''; try { inp.blur(); } catch (e) {} }
    }
  }

  function fxSubmit(raw) {
    var v = String(raw || '').trim();
    if (!v) { fxEdit(false); return; }
    var isUrl = fxLooksUrl(v);
    var url = isUrl ? (/^https?:\/\//i.test(v) ? v : 'https://' + v) : fxSearchUrl(v);
    var host = isUrl ? fxHostOf(url) : '';
    var title = isUrl ? (host || v) : ('搜索：' + v);
    if (isUrl && host && fxInNoFrame(host)) {
      fxToast('该站点不支持内嵌，已在新标签打开');
      fxOpenExternal(url);
      fxEdit(false);
      return;
    }
    var tab = fxActiveTab();
    if (tab && tab.kind === 'blank') {
      // 空白新标签直接变成该页
      tab.kind = 'frame';
      tab.pane.innerHTML = '';
      tab.pane.classList.remove('fx-blank');
      tab.hist = [{ u: url, t: title }]; tab.hi = 0; tab.url = url; tab.title = title;
      fxFrame(tab, url, title);
      fxEdit(false);
      fxPaintBar();
      return;
    }
    if (tab && tab.kind === 'frame') {
      fxHistPush(tab, url, title);
      fxEdit(false);
      fxPaintBar();
      return;
    }
    // 固定页/案例页上输入：开新预览标签（不覆盖固定页，同桌面）
    fxEdit(false);
    fxFrameTab(url, title);
  }

  // 起始页收藏用短名（小屏 3 列放得下全名；全称在标签胶囊与面板里仍显示）
  var FX_SHORT = { fable: 'Fable', design: 'Design', ip: 'IP检测' };
  function fxFavBtn(key) {
    var d = FX_FIXED[key];
    var ico = d.icon ? '<img src="' + attr(d.icon) + '" alt="" />' : IP_SVG;
    return '<button class="fx-fav-btn" type="button" data-fxblank="' + key + '" aria-label="' + attr(d.name) + '"><span class="tile">' + ico + '</span><span class="lb">' + esc(FX_SHORT[key] || d.name) + '</span></button>';
  }
  function fxNewBlank(silent) {
    var scr = fxScrEl(); if (!scr) return;
    if (fxEditing) fxEdit(false);
    var key = 'blank' + (++fxSeq);
    var pane = document.createElement('div');
    pane.className = 'fx-page fx-blank';
    pane.setAttribute('data-tk', key);
    pane.innerHTML = '<div class="fx-start">' +
      '<div class="fx-start-hd"><b>新标签页</b><span>收藏</span></div>' +
      '<div class="fx-favs">' + FX_FAVS.map(fxFavBtn).join('') + fxBmHtml() + '</div>' +
      '<p class="fx-start-tip">点下方地址栏，输入网址或搜索词</p>' +
      '</div>';
    var body = scr.querySelector('.fx-body');
    if (body) body.appendChild(pane);
    fxTabs.push({ key: key, kind: 'blank', title: '新标签页', url: '', hist: [], hi: -1, pane: pane });
    fxActivate(key);
    if (!silent) fxSheet(false);
  }

  function fxClose(key) {
    var scr = fxScrEl(); if (!scr) return;
    var tab = fxTabByKey(key); if (!tab || tab.pinned) return;
    var idx = fxTabs.indexOf(tab);
    var wasActive = key === fxActive;
    fxTabs.splice(idx, 1);
    if (tab.pane) {
      if (tab.fixed) tab.pane.classList.remove('on');   // 固定页缓存 DOM，便于从收藏重开
      else if (tab.pane.parentNode) tab.pane.parentNode.removeChild(tab.pane);
    }
    if (!fxTabs.length) {
      fxNewBlank(true);
      if (fxSheetOpen()) fxRefreshSheet();
      return;
    }
    if (wasActive) {
      var next = fxTabs[idx] || fxTabs[idx - 1] || fxTabs[0];
      fxActivate(next.key);
    } else fxPaintBar();
    if (fxSheetOpen()) fxRefreshSheet();
  }

  function fxOpenTool(url, title) {
    var scr = fxScrEl(); if (!scr) return;
    fxFrameTab(fxAbs(url), title || '网页');
  }
  // 主屏 AI 图标：打开内嵌 Safari 并切到该站点的预览标签（已有同址标签则直接复用）
  function fxOpenApp(key, origin) {
    var d = FX_HOME_APPS[key]; if (!d) return;
    openScr('scr-fx', origin);
    fxOpenTool(d.url, d.title);
  }

  // 重建默认固定标签（Claude Fable / Claude Design / IP检测）
  function fxBuildFixed() {
    var scr = fxScrEl(); if (!scr) return;
    fxTabs = []; fxActive = '';
    FX_FAVS.forEach(function (k) {
      var def = FX_FIXED[k];
      var pane = scr.querySelector('.fx-body > .fx-page[data-tk="' + k + '"]');
      if (!pane) return;
      fxTabs.push({
        key: k, kind: def.render ? 'render' : 'fixed', fixed: true, pinned: !!def.pinned,
        title: def.name, url: def.src || '', hist: [], hi: -1, pane: pane
      });
    });
  }

  // 设置里改了「关闭默认站点」后，下次打开 Safari 按新设置重建标签：
  // 开着 = 只留一张空白新标签页（起始页收藏仍可点开）；关着 = 预置 Claude Fable / Claude Design 两个固定标签，启动仍停在空白新标签页
  function fxReset() {
    var scr = fxScrEl(); if (!scr) return;
    if (fxEditing) fxEdit(false);
    fxSheet(false);
    fxTabs.forEach(function (t) {
      if (!t.pane) return;
      if (t.fixed) t.pane.classList.remove('on');
      else if (t.pane.parentNode) t.pane.parentNode.removeChild(t.pane);
    });
    fxTabs = []; fxActive = '';
    if (!stFxBlank()) fxBuildFixed();
    fxNewBlank(true);
  }

  function fxBoot() {
    var scr = fxScrEl(); if (!scr) return;
    fxTabs = [];
    var inp = scr.querySelector('.fx-url');
    if (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); fxSubmit(inp.value); }
        else if (e.key === 'Escape') { e.preventDefault(); fxEdit(false); }
      });
    }
    if (!stFxBlank()) fxBuildFixed();
    fxNewBlank(true);   // 不预载旧安杰主页：默认空白新标签页，固定标签与起始页收藏仍可点开
  }

  function fxScr() {
    return '<div class="scr safari" id="scr-fx">' +
      '<header class="nav fx-nav"><button class="back" data-back><span class="chev">‹</span> 主屏</button></header>' +
      '<div class="scr-body fx-body">' +
      '<div class="fx-page" data-page="ip" data-tk="ip"></div>' +
      fxPane('fable') + fxPane('design') +
      '</div>' +
      '<div class="fx-toast" role="status" aria-live="polite"></div>' +
      '<div class="fx-bar">' +
      '<button class="fx-arrow" data-fxnav="back" type="button" aria-label="后退" disabled><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></button>' +
      '<div class="fx-pillwrap">' +
      '<button class="fx-pill" data-fxedit type="button" aria-label="地址栏，点按输入网址或搜索词"><span class="fx-ico"><span class="fx-mini fx-ico-svg">' + GLOBE_SVG + '</span></span><span class="fx-name ph">新标签页</span></button>' +
      '<input class="fx-url" type="text" enterkeyhint="go" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="搜索或输入网址" aria-label="地址栏：输入网址或搜索词" />' +
      '</div>' +
      '<button class="fx-arrow" data-fxnav="forward" type="button" aria-label="前进" disabled><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9.5 5 7 7-7 7"/></svg></button>' +
      '<button class="fx-share" data-fxshare type="button" aria-label="在新标签页打开当前网址">' + SHARE_SVG + '</button>' +
      '<button class="fx-count" data-fxsheet type="button" aria-label="所有标签页">3</button>' +
      '<button class="fx-cancel" data-fxcancel type="button">取消</button>' +
      '</div>' +
      '<div class="fx-mask" data-fxsheet></div>' +
      '<div class="fx-sheet" hidden>' + fxSheetHtml() + '</div>' +
      '</div>';
  }

  // 品牌名 / 终端用户名：跟「我的名片」英文名走（空回退 Aunger / aunger），2026-12-29
  function xzBrand() { return (window.XZContacts && window.XZContacts.brand) ? window.XZContacts.brand() : 'Aunger'; }
  function xzUser() { return (window.XZContacts && window.XZContacts.brandLower) ? window.XZContacts.brandLower() : 'aunger'; }
  function xzUserRe() { return new RegExp('^(?:aunger|' + xzUser().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s+--?'); }
  // 英文名改了（或每次进终端）：提示符 / 标题 / 开机横幅换成新名字；历史输出不追溯
  function refreshTermBrand() {
    var scr = document.getElementById('scr-term');
    if (!scr) return;
    var U = xzUser(), B = xzBrand();
    var tt = scr.querySelector('.nav .ttl'); if (tt) tt.textContent = U + ' —— -zsh';
    var lgo = scr.querySelector('[data-tb-logo]'); if (lgo) lgo.textContent = '██ ' + B + ' OS ██  v2026.06';
    var pos = scr.querySelector('[data-tb-pos]'); if (pos) pos.textContent = B + ' 的个人主页';
    var cmd = scr.querySelector('[data-tb-cmd]'); if (cmd) cmd.textContent = U + ' --about';
    var ps = scr.querySelectorAll('#scr-term .prompt'), i;
    for (i = 0; i < ps.length; i++) ps[i].textContent = U + '@os';
  }
  function termScr() {
    var U = esc(xzUser()), B = esc(xzBrand());
    return '<div class="scr term" id="scr-term">' + nav('主屏', U + ' —— -zsh') +
      '<div class="scr-body term-out-m" id="term-out">' +
      '<p class="ln"><span class="prompt">' + U + '@os</span> <span class="dim">~</span> $ <span class="cmd" data-tb-cmd>' + U + ' --about</span></p>' +
      '<p class="term-logo" data-tb-logo>██ ' + B + ' OS ██  v2026.06</p>' +
      '<p class="ln">定位  <span class="hl" data-tb-pos>' + B + ' 的个人主页</span></p>' +
      '<p class="ln">理念  更多内容，欢迎探索。</p>' +
      '<p class="ln">      分享与记录，<span class="hl">都在其中</span>。</p>' +
      '<p class="ln">&nbsp;</p>' +
      '<p class="ln"><span class="dim"># help 看命令 · 彩蛋自己找</span></p>' +
      '</div>' +
      '<div class="term-line-m"><span class="prompt">' + U + '@os</span><span class="dim">&nbsp;~ $</span><input id="term-in" type="text" autocomplete="off" spellcheck="false" aria-label="终端输入" /></div></div>';
  }
  function game2048Scr() {
    var cells = '';
    for (var i = 0; i < 16; i++) cells += '<div class="g-cell"></div>';
    return '<div class="scr game2048" id="scr-g2048">' + nav('主屏', '2048') +
      '<div class="scr-body g2048-body">' +
        '<div class="g-app">' +
          '<div class="g-head">' +
            '<div class="g-brand">2048</div>' +
            '<div class="g-scores">' +
              '<div class="g-score"><span class="g-lab">得分</span><b class="g-score-val">0</b><span class="g-plus"></span></div>' +
              '<div class="g-score"><span class="g-lab">最高</span><b class="g-best-val">0</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="g-bar">' +
            '<button type="button" class="g-btn g-undo" disabled>撤销</button>' +
            '<button type="button" class="g-btn g-new">新游戏</button>' +
            '<span class="g-hint">滑动棋盘移动</span>' +
          '</div>' +
          '<div class="g-board">' +
            '<div class="g-grid">' + cells + '</div>' +
            '<div class="g-tiles"></div>' +
            '<div class="g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn g-keep" hidden>继续挑战</button>' +
                '<button type="button" class="g-btn g-again">再来一局</button>' +
              '</div>' +
            '</div></div>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  /* ---------- 2048 游戏逻辑（手机端全屏版；存档键独立于电脑端，避免两端互相覆盖） ---------- */
  function initGame2048() {
    var el = document.getElementById('scr-g2048');
    if (!el) return;
    var app = el.querySelector('.g-app');
    var KEY = 'xz.2048.ios.v1';
    var N = 4, UNDO_MAX = 30;
    function valCls(v) { return v > 2048 ? 'vsuper' : ('v' + v); }

    var tilesBox = el.querySelector('.g-tiles');
    var scoreEl = el.querySelector('.g-score-val');
    var bestEl = el.querySelector('.g-best-val');
    var plusEl = el.querySelector('.g-plus');
    var undoBtn = el.querySelector('.g-undo');
    var overEl = el.querySelector('.g-over');
    var overTitle = el.querySelector('.g-over-title');
    var overSub = el.querySelector('.g-over-sub');
    var keepBtn = el.querySelector('.g-keep');
    var againBtn = el.querySelector('.g-again');
    var board = el.querySelector('.g-board');

    var grid = [];
    var score = 0, best = 0, won = false, over = false;
    var undo = [], ghosts = [];

    function emptyRows() {
      var rows = [];
      for (var r = 0; r < N; r++) rows.push([null, null, null, null]);
      return rows;
    }
    function snap() {
      var rows = [];
      for (var r = 0; r < N; r++) {
        var row = [];
        for (var c = 0; c < N; c++) row.push(grid[r][c] ? grid[r][c].val : 0);
        rows.push(row);
      }
      return rows;
    }
    function save() {
      try { localStorage.setItem(KEY, JSON.stringify({ vals: snap(), score: score, best: best, won: won })); } catch (e) {}
    }
    function paintScore(plus) {
      scoreEl.textContent = score;
      bestEl.textContent = best;
      if (plus) {
        plusEl.textContent = '+' + plus;
        plusEl.classList.remove('run');
        void plusEl.offsetWidth;
        plusEl.classList.add('run');
      }
    }
    function eachTile(fn) {
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (grid[r][c]) fn(grid[r][c]);
    }
    function newTile(r, c, v, fresh) {
      var t = { val: v, r: r, c: c, merged: false };
      grid[r][c] = t;
      var d = document.createElement('div');
      d.className = 'g-tile';
      d.style.setProperty('--r', r);
      d.style.setProperty('--c', c);
      var inn = document.createElement('div');
      inn.className = 'g-in ' + valCls(v) + (fresh ? ' g-fresh' : '');
      inn.textContent = v;
      d.appendChild(inn);
      t.el = d; t.inn = inn;
      tilesBox.appendChild(d);
      return t;
    }
    function setTile(t, r, c) {
      t.r = r; t.c = c;
      t.el.style.setProperty('--r', r);
      t.el.style.setProperty('--c', c);
    }
    function bumpTile(t) {
      t.inn.className = 'g-in ' + valCls(t.val);
      t.inn.textContent = t.val;
      void t.inn.offsetWidth;
      t.inn.classList.add('g-pop');
    }
    function clearTiles() {
      tilesBox.innerHTML = '';
      ghosts.forEach(function (g) { clearTimeout(g.t); });
      ghosts = [];
    }
    function renderVals(vals, fresh) {
      clearTiles();
      grid = emptyRows();
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var v = vals && vals[r] && vals[r][c] ? +vals[r][c] : 0;
        if (v) newTile(r, c, v, fresh);
      }
    }
    function addRandom() {
      var empties = [];
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!grid[r][c]) empties.push([r, c]);
      if (!empties.length) return;
      var p = empties[Math.floor(Math.random() * empties.length)];
      newTile(p[0], p[1], Math.random() < 0.9 ? 2 : 4, true);
    }
    function canMove() {
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var t = grid[r][c];
        if (!t) return true;
        if (r + 1 < N && grid[r + 1][c] && grid[r + 1][c].val === t.val) return true;
        if (c + 1 < N && grid[r][c + 1] && grid[r][c + 1].val === t.val) return true;
      }
      return false;
    }
    function has2048() {
      var hit = false;
      eachTile(function (t) { if (t.val >= 2048) hit = true; });
      return hit;
    }
    function showOver(isWin) {
      overTitle.textContent = isWin ? '达到 2048！' : '游戏结束';
      overSub.textContent = isWin ? '继续挑战更高分，或再来一局' : '本局得分 ' + score + ' · 最高 ' + best;
      keepBtn.hidden = !isWin;
      overEl.classList.toggle('win', !!isWin);
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
    }
    function hideOver() {
      overEl.hidden = true;
      overEl.classList.remove('in', 'win');
    }

    var DIRS = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] };
    function order(dir) {
      var list = [], rowsFirst = (dir === 'left' || dir === 'right');
      var rev = (dir === 'right' || dir === 'down');
      for (var a = 0; a < N; a++) {
        for (var b = 0; b < N; b++) {
          var i = rev ? N - 1 - b : b;
          if (rowsFirst) list.push([a, i]); else list.push([i, a]);
        }
      }
      return list;
    }

    function slide(dir) {
      if (over || !overEl.hidden) return;
      var v = DIRS[dir];
      if (!v) return;
      var before = snap(), beforeScore = score, beforeWon = won;
      var gained = 0, moved = false, reached = false;
      eachTile(function (t) { t.merged = false; });
      order(dir).forEach(function (rc) {
        var r = rc[0], c = rc[1], t = grid[r][c];
        if (!t) return;
        var cr = r, cc = c, nr, nc;
        while (true) {
          nr = cr + v[0]; nc = cc + v[1];
          if (nr < 0 || nr >= N || nc < 0 || nc >= N || grid[nr][nc]) break;
          cr = nr; cc = nc;
        }
        nr = cr + v[0]; nc = cc + v[1];
        var target = (nr >= 0 && nr < N && nc >= 0 && nc < N) ? grid[nr][nc] : null;
        if (target && target.val === t.val && !target.merged) {
          grid[r][c] = null;
          setTile(t, nr, nc);
          var deadEl = t.el;
          var timer = setTimeout(function () { if (deadEl.parentNode) deadEl.remove(); }, 130);
          ghosts.push({ el: deadEl, t: timer });
          target.merged = true;
          target.val *= 2;
          score += target.val; gained += target.val;
          bumpTile(target);
          if (target.val >= 2048) reached = true;
          moved = true;
        } else if (cr !== r || cc !== c) {
          grid[r][c] = null;
          grid[cr][cc] = t;
          setTile(t, cr, cc);
          moved = true;
        }
      });
      if (!moved) return;
      undo.push({ vals: before, score: beforeScore, won: beforeWon });
      if (undo.length > UNDO_MAX) undo.shift();
      undoBtn.disabled = false;
      addRandom();
      if (score > best) best = score;
      paintScore(gained);
      over = !canMove();
      if (!won && (reached || has2048())) {
        won = true;
        showOver(true);
      } else if (over) {
        showOver(false);
      }
      save();
    }

    function doUndo() {
      var s = undo.pop();
      if (!s) return;
      undoBtn.disabled = !undo.length;
      score = s.score;
      won = !!s.won;
      over = false;
      hideOver();
      renderVals(s.vals, false);
      if (!canMove()) { over = true; showOver(false); }
      paintScore(0);
      save();
    }

    function newGame() {
      score = 0; won = false; over = false;
      undo = []; undoBtn.disabled = true;
      hideOver();
      renderVals(null, false);
      addRandom(); addRandom();
      paintScore(0);
      save();
    }

    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (raw && Array.isArray(raw.vals) && raw.vals.length === N) {
        best = Math.max(0, +raw.best || 0);
        score = Math.max(0, +raw.score || 0);
        won = !!raw.won;
        renderVals(raw.vals, false);
        over = !canMove();
        if (over) showOver(false);
        paintScore(0);
      } else {
        newGame();
      }
    }

    undoBtn.addEventListener('click', doUndo);
    el.querySelector('.g-new').addEventListener('click', newGame);
    againBtn.addEventListener('click', newGame);
    keepBtn.addEventListener('click', function () {
      hideOver();
      if (!canMove()) { over = true; showOver(false); }
      save();
    });

    // 触屏滑动（手机主交互）
    var sx = 0, sy = 0, pid = null;
    board.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY;
      try { board.setPointerCapture(pid); } catch (err) {}
    });
    board.addEventListener('pointerup', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      pid = null;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) slide(dx > 0 ? 'right' : 'left');
      else slide(dy > 0 ? 'down' : 'up');
    });
    board.addEventListener('pointercancel', function () { pid = null; });

    // 方向键 / WASD 仅在本屏打开、且焦点不在输入框时生效（兼容桌面视口调试）
    var KEYMAP = {
      ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      a: 'left', d: 'right', w: 'up', s: 'down',
      A: 'left', D: 'right', W: 'up', S: 'down'
    };
    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('open')) return;
      var ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var dir = KEYMAP[e.key];
      if (!dir) return;
      e.preventDefault();
      slide(dir);
    });

    boot();
  }

  /* ---------- 贪吃蛇（手机端全屏版；存档键独立于电脑端） ---------- */
  function snakeScr() {
    return '<div class="scr snake" id="scr-gsnake">' + nav('主屏', '贪吃蛇') +
      '<div class="scr-body snake-body">' +
        '<div class="g-app">' +
          '<div class="g-head">' +
            '<div class="g-brand">贪吃蛇</div>' +
            '<div class="g-scores">' +
              '<div class="g-score"><span class="g-lab">得分</span><b class="g-score-val">0</b><span class="g-plus"></span></div>' +
              '<div class="g-score"><span class="g-lab">最高</span><b class="g-best-val">0</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="g-bar">' +
            '<button type="button" class="g-btn s-pause">暂停</button>' +
            '<button type="button" class="g-btn g-new s-new">新游戏</button>' +
            '<span class="g-hint">滑动棋盘移动</span>' +
          '</div>' +
          '<div class="s-board">' +
            '<div class="s-segs"></div>' +
            '<div class="s-food" hidden><i class="s-fruit"></i></div>' +
            '<div class="g-over s-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn g-again">开始</button>' +
                '<button type="button" class="g-btn g-keep" hidden>新游戏</button>' +
              '</div>' +
            '</div></div>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  function initSnake() {
    var el = document.getElementById('scr-gsnake');
    if (!el) return;
    var app = el.querySelector('.g-app');
    var board = el.querySelector('.s-board');
    var segsEl = el.querySelector('.s-segs');
    var foodEl = el.querySelector('.s-food');
    var scoreEl = el.querySelector('.g-score-val');
    var bestEl = el.querySelector('.g-best-val');
    var plusEl = el.querySelector('.g-plus');
    var pauseBtn = el.querySelector('.s-pause');
    var newBtn = el.querySelector('.s-new');
    var overEl = el.querySelector('.s-over');
    var overTitle = el.querySelector('.g-over-title');
    var overSub = el.querySelector('.g-over-sub');
    var againBtn = el.querySelector('.g-again');
    var keepBtn = el.querySelector('.g-keep');

    var KEY = 'xz.snake.ios.v1';
    var N = 16, OFF = 4, CELL = 20; // CELL 由棋盘实际宽度动态算出，适配任意窄屏
    var BASE_MS = 150, MIN_MS = 80, SPEED_STEP = 4;
    var DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
    var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
    var ROT = { right: 0, down: 90, left: 180, up: 270 };
    var C_HEAD = [52, 168, 127], C_TAIL = [170, 236, 209];

    var snake = [], dir = 'right', food = null, queue = [];
    var score = 0, best = 0, eaten = 0, state = 'ready', winFlag = false, timer = 0;

    function measure() {
      var w = board.clientWidth;
      if (!w) return;
      CELL = (w - 2 * OFF) / N;
      app.style.setProperty('--s-cell', CELL + 'px');
    }
    function inBoard(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }
    function interval() { return Math.max(MIN_MS, BASE_MS - eaten * SPEED_STEP); }
    function focusApp() { try { app.focus({ preventScroll: true }); } catch (e) {} }

    function segColor(i, len) {
      var t = len > 1 ? i / (len - 1) : 0;
      var r = Math.round(C_HEAD[0] + (C_TAIL[0] - C_HEAD[0]) * t);
      var g = Math.round(C_HEAD[1] + (C_TAIL[1] - C_HEAD[1]) * t);
      var b = Math.round(C_HEAD[2] + (C_TAIL[2] - C_HEAD[2]) * t);
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          snake: snake, dir: dir, food: food,
          score: score, best: best, eaten: eaten,
          state: state === 'run' ? 'pause' : state
        }));
      } catch (e) {}
    }

    function paintScore(plus) {
      scoreEl.textContent = score;
      bestEl.textContent = best;
      if (plus) {
        plusEl.textContent = '+' + plus;
        plusEl.classList.remove('run');
        void plusEl.offsetWidth;
        plusEl.classList.add('run');
      }
    }

    function renderSnake() {
      var out = '', len = snake.length;
      for (var i = 0; i < len; i++) {
        var r = snake[i][0], c = snake[i][1];
        out += '<i class="s-seg" style="transform:translate(' + (c * CELL + OFF) + 'px,' + (r * CELL + OFF) + 'px);z-index:' + (len - i) + '">' +
          (i === 0
            ? '<b class="s-seg-in s-head" style="background:' + segColor(0, len) + '">' +
                '<span class="s-eyes" style="--rot:' + ROT[dir] + 'deg"><span class="s-eye"></span><span class="s-eye"></span></span>' +
              '</b>'
            : '<b class="s-seg-in" style="background:' + segColor(i, len) + '"></b>') +
        '</i>';
      }
      segsEl.innerHTML = out;
    }

    function renderFood() {
      if (!food) { foodEl.hidden = true; return; }
      foodEl.hidden = false;
      foodEl.style.transform = 'translate(' + (food[1] * CELL + OFF) + 'px,' + (food[0] * CELL + OFF) + 'px)';
    }

    function randomFood() {
      var occ = {};
      snake.forEach(function (p) { occ[p[0] * N + p[1]] = 1; });
      var inner = [], all = [];
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        if (occ[r * N + c]) continue;
        all.push([r, c]);
        if (r > 0 && r < N - 1 && c > 0 && c < N - 1) inner.push([r, c]);
      }
      var pool = inner.length ? inner : all;
      if (!pool.length) return null;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function syncPause() {
      pauseBtn.textContent = state === 'pause' ? '继续' : '暂停';
      pauseBtn.disabled = state === 'over';
    }

    function showMask(kind) {
      overEl.classList.toggle('s-ready', kind === 'ready');
      if (kind === 'ready') {
        overTitle.textContent = '准备好了吗';
        overSub.textContent = '滑动棋盘或点开始';
        againBtn.textContent = '开始';
        keepBtn.hidden = true;
      } else if (kind === 'pause') {
        overTitle.textContent = '已暂停';
        overSub.textContent = '点继续或滑动棋盘';
        againBtn.textContent = '继续';
        keepBtn.hidden = false;
        keepBtn.textContent = '新游戏';
      } else {
        overTitle.textContent = winFlag ? '通关啦！' : '游戏结束';
        overSub.textContent = '得分 ' + score + ' · 最高 ' + best;
        againBtn.textContent = '再来一局';
        keepBtn.hidden = true;
      }
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
      syncPause();
    }

    function hideMask() {
      overEl.hidden = true;
      overEl.classList.remove('in', 's-ready');
    }

    function clearTimer() { if (timer) { clearTimeout(timer); timer = 0; } }
    function schedule() { clearTimer(); if (state === 'run') timer = setTimeout(step, interval()); }

    function die() {
      state = 'over';
      winFlag = false;
      clearTimer();
      if (score > best) best = score;
      paintScore(0);
      save();
      showMask('over');
    }

    function winGame() {
      state = 'over';
      winFlag = true;
      clearTimer();
      if (score > best) best = score;
      paintScore(0);
      save();
      showMask('over');
    }

    function step() {
      timer = 0;
      if (!el.isConnected || state !== 'run') return;
      if (queue.length) dir = queue.shift();
      var v = DIRS[dir];
      var head = snake[0];
      var nr = head[0] + v[0], nc = head[1] + v[1];
      if (!inBoard(nr, nc)) { die(); return; }
      var eating = !!food && nr === food[0] && nc === food[1];
      var bodyLen = eating ? snake.length : snake.length - 1;
      for (var i = 0; i < bodyLen; i++) {
        if (snake[i][0] === nr && snake[i][1] === nc) { die(); return; }
      }
      snake.unshift([nr, nc]);
      if (eating) {
        score += 10;
        eaten += 1;
        if (score > best) best = score;
        food = randomFood();
        paintScore(10);
        renderSnake();
        renderFood();
        if (!food) { winGame(); return; }
      } else {
        snake.pop();
        renderSnake();
      }
      save();
      schedule();
    }

    function startRun() {
      state = 'run';
      winFlag = false;
      hideMask();
      renderSnake();
      syncPause();
      schedule();
    }

    function togglePause() {
      if (state === 'ready') { startRun(); return; }
      if (state === 'run') {
        state = 'pause';
        clearTimer();
        save();
        showMask('pause');
        return;
      }
      if (state === 'pause') {
        state = 'run';
        hideMask();
        syncPause();
        schedule();
      }
    }

    function newGame() {
      clearTimer();
      snake = [[8, 5], [8, 4], [8, 3]];
      dir = 'right';
      queue = [];
      score = 0;
      eaten = 0;
      winFlag = false;
      state = 'ready';
      food = null;
      food = randomFood();
      paintScore(0);
      renderSnake();
      renderFood();
      save();
      showMask('ready');
    }

    function setDir(d) {
      if (!d || state === 'over' || state === 'pause') return;
      if (state === 'ready') {
        if (d === OPP[dir]) return;
        dir = d;
        startRun();
        return;
      }
      var last = queue.length ? queue[queue.length - 1] : dir;
      if (d === last || d === OPP[last]) return;
      if (queue.length < 2) queue.push(d);
    }

    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      best = Math.max(0, +(raw && raw.best) || 0);
      var ok = !!(raw && Array.isArray(raw.snake) && raw.snake.length >= 2 &&
        raw.food && Array.isArray(raw.food) && DIRS[raw.dir]);
      if (ok) {
        raw.snake.forEach(function (p) {
          if (!Array.isArray(p) || !inBoard(p[0], p[1])) ok = false;
        });
        if (!ok || !inBoard(raw.food[0], raw.food[1])) ok = false;
      }
      if (!ok) { newGame(); return; }
      if (raw.state === 'over') { newGame(); return; }
      snake = raw.snake;
      dir = raw.dir;
      food = raw.food;
      score = Math.max(0, +raw.score || 0);
      eaten = Math.max(0, +raw.eaten || 0);
      queue = [];
      paintScore(0);
      renderSnake();
      renderFood();
      if (raw.state === 'ready') {
        state = 'ready';
        showMask('ready');
      } else {
        state = 'pause';
        showMask('pause');
      }
    }

    // 键盘方向键仅在本屏打开、焦点不在输入框时生效（兼容桌面视口调试）
    var KEYMAP = {
      ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      a: 'left', d: 'right', w: 'up', s: 'down',
      A: 'left', D: 'right', W: 'up', S: 'down'
    };
    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('open')) return;
      var ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.code === 'Space') {
        if (ae && ae.tagName === 'BUTTON') return;
        e.preventDefault();
        e.stopPropagation();
        togglePause();
        return;
      }
      var d = KEYMAP[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      setDir(d);
    });

    pauseBtn.addEventListener('click', function () { togglePause(); focusApp(); });
    newBtn.addEventListener('click', function () { newGame(); focusApp(); });
    againBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'pause') togglePause();
      else newGame();
      focusApp();
    });
    keepBtn.addEventListener('click', function () { newGame(); focusApp(); });

    // 触屏 / 鼠标滑动
    var sx = 0, sy = 0, pid = null;
    board.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY;
      try { board.setPointerCapture(pid); } catch (err) {}
    });
    board.addEventListener('pointerup', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      pid = null;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 'right' : 'left');
      else setDir(dy > 0 ? 'down' : 'up');
    });
    board.addEventListener('pointercancel', function () { pid = null; });

    // 棋盘尺寸变化时重算格子并重绘
    if (window.ResizeObserver) {
      new ResizeObserver(function () { measure(); renderSnake(); renderFood(); }).observe(board);
    } else {
      window.addEventListener('resize', function () { measure(); renderSnake(); renderFood(); });
    }

    // 切走标签页自动暂停（仅本屏打开时）
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && el.classList.contains('open') && state === 'run') togglePause();
    });

    measure();
    boot();
  }

  /* ---------- 涂鸦板（手机端全屏版；存档键独立于电脑端） ---------- */
  function doodleScr() {
    var sw = DOODLE_COLORS.map(function (c, i) {
      return '<button type="button" class="d-sw' + (i === 0 ? ' on' : '') + '" data-c="' + c + '" style="--c:' + c + '" aria-label="颜色"></button>';
    }).join('');
    var sz = DOODLE_SIZES.map(function (s, i) {
      return '<button type="button" class="d-sz' + (i === 1 ? ' on' : '') + '" data-s="' + s + '" aria-label="笔刷大小"><i style="width:' + (s + 5) + 'px;height:' + (s + 5) + 'px"></i></button>';
    }).join('');
    return '<div class="scr doodle" id="scr-doodle">' + nav('主屏', '涂鸦板') +
      '<div class="scr-body doodle-body">' +
        '<div class="g-app d-app">' +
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
        '</div>' +
      '</div></div>';
  }

  var DOODLE_COLORS = ['#2b3345', '#4e74c0', '#3c8a9c', '#3c8a68', '#c79a3a', '#d96a5c', '#c46b8c', '#7556b0'];
  var DOODLE_SIZES = [3, 6, 12];

  function initDoodle() {
    var el = document.getElementById('scr-doodle');
    if (!el) return;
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

    var KEY = 'xz.doodle.ios.v1';
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var color = DOODLE_COLORS[0], size = DOODLE_SIZES[1], eraser = false;
    var undoStack = [], cssW = 0, cssH = 0;
    var drawing = false, pid = null, last = null, lastMid = null, saveTimer = 0;

    function pad2(v) { return (v < 10 ? '0' : '') + v; }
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
      try { if (canvas.width && canvas.height) localStorage.setItem(KEY, canvas.toDataURL('image/png')); } catch (e) {}
    }
    function persist() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { saveTimer = 0; persistNow(); }, 250);
    }
    function resize() {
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
      if (old) ctx.drawImage(old, 0, 0, old.width / dpr, old.height / dpr, 0, 0, old.width / dpr, old.height / dpr);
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

    resize();
    restore();
    syncUI();
  }

  /* ---------- 计算器（手机端全屏版；macOS 深色风格，逻辑照搬电脑版） ---------- */
  var CALC_KEYS = [
    ['del', '⌫', 'num key-del', '删除'], ['ac', 'AC', 'fn', '清除'], ['pct', '%', 'fn', '百分比'], ['/', '÷', 'op', '除'],
    ['7', '7', 'num', ''], ['8', '8', 'num', ''], ['9', '9', 'num', ''], ['*', '×', 'op', '乘'],
    ['4', '4', 'num', ''], ['5', '5', 'num', ''], ['6', '6', 'num', ''], ['-', '−', 'op', '减'],
    ['1', '1', 'num', ''], ['2', '2', 'num', ''], ['3', '3', 'num', ''], ['+', '+', 'op', '加'],
    ['neg', '+/−', 'num key-neg', '正负号'], ['0', '0', 'num', ''], ['.', '.', 'num', '小数点'], ['=', '=', 'op', '等于']
  ];

  function calcScr() {
    var keys = CALC_KEYS.map(function (k) {
      var label = k[3] || k[1];
      return '<button type="button" class="ck ' + k[2] + '" data-k="' + k[0] + '" aria-label="' + label + '">' + k[1] + '</button>';
    }).join('');
    return '<div class="scr calc" id="scr-calc">' + nav('主屏', '计算器') +
      '<div class="scr-body calc-body">' +
        '<div class="calc-app">' +
          '<div class="calc-screen" aria-live="polite" aria-atomic="true">0</div>' +
          '<div class="calc-keys">' + keys + '</div>' +
        '</div>' +
      '</div></div>';
  }

  function initCalc() {
    var el = document.getElementById('scr-calc');
    if (!el) return;
    var screen = el.querySelector('.calc-screen');
    var keysEl = el.querySelector('.calc-keys');
    var cur = '0', acc = null, op = null, fresh = true, err = false;
    var lastOp = null, lastOperand = null;

    function fmt(n) {
      if (!isFinite(n)) return null;
      if (n === 0) return '0';
      var abs = Math.abs(n);
      if (abs >= 1e12 || abs < 1e-9) return n.toExponential(6).replace(/\.?0+e/, 'e').replace('e+', 'e');
      return String(parseFloat(n.toPrecision(12)));
    }
    function compute(a, b, o) {
      if (o === '+') return a + b;
      if (o === '-') return a - b;
      if (o === '*') return a * b;
      if (o === '/') { if (b === 0) return null; return a / b; }
      return null;
    }
    function paint() {
      screen.textContent = cur;
      screen.classList.toggle('small', cur.length > 8 && cur.length <= 11);
      screen.classList.toggle('tiny', cur.length > 11);
      [].forEach.call(keysEl.querySelectorAll('.ck.op'), function (b) {
        b.classList.toggle('on', !!op && b.getAttribute('data-k') === op);
      });
    }
    function fail() {
      err = true; cur = '错误'; acc = null; op = null; fresh = true; lastOp = null; lastOperand = null;
    }
    function press(k) {
      if (err && k !== 'ac') return;
      if (k >= '0' && k <= '9' && k.length === 1) {
        if (fresh) { cur = k; fresh = false; }
        else if (cur.replace(/[-.]/g, '').length < 12) cur = cur === '0' ? k : cur + k;
      } else if (k === '.') {
        if (fresh) { cur = '0.'; fresh = false; }
        else if (cur.indexOf('.') < 0) cur += '.';
      } else if (k === 'ac') {
        cur = '0'; acc = null; op = null; fresh = true; err = false; lastOp = null; lastOperand = null;
      } else if (k === 'del') {
        backspace(); return;
      } else if (k === 'neg') {
        if (cur === '0' || cur === '错误') { /* 无符号可翻 */ }
        else cur = cur.charAt(0) === '-' ? cur.slice(1) : '-' + cur;
      } else if (k === 'pct') {
        if (cur === '错误') return;
        var p = fmt(Number(cur) / 100);
        if (p === null) { fail(); } else { cur = p; fresh = true; }
      } else if (k === '+' || k === '-' || k === '*' || k === '/') {
        if (op && !fresh) {
          var r = compute(acc, Number(cur), op);
          if (r === null || fmt(r) === null) { fail(); paint(); return; }
          acc = r; cur = fmt(r);
        } else {
          acc = Number(cur);
        }
        op = k; fresh = true; lastOp = null; lastOperand = null;
      } else if (k === '=') {
        var a, b, o;
        if (op) {
          o = op; a = acc; b = Number(cur);
          lastOp = o; lastOperand = b; op = null;
        } else if (lastOp) {
          o = lastOp; a = Number(cur); b = lastOperand;
        } else {
          return;
        }
        var res = compute(a, b, o);
        if (res === null || fmt(res) === null) { fail(); paint(); return; }
        acc = null; cur = fmt(res); fresh = true;
      } else {
        return;
      }
      paint();
    }
    function backspace() {
      if (err || fresh) return;
      cur = cur.slice(0, -1);
      if (cur === '' || cur === '-') { cur = '0'; fresh = true; }
      paint();
    }
    keysEl.addEventListener('click', function (e) {
      var b = e.target.closest('.ck');
      if (b) press(b.getAttribute('data-k'));
    });

    // iOS 原生同款：在显示区左右滑动删末位（左/右滑均可，一次一位）
    var swipeX = null, swipeY = null;
    screen.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { swipeX = null; return; }
      swipeX = e.touches[0].clientX; swipeY = e.touches[0].clientY;
    }, { passive: true });
    screen.addEventListener('touchend', function (e) {
      if (swipeX === null) return;
      var dx = e.changedTouches[0].clientX - swipeX;
      var dy = e.changedTouches[0].clientY - swipeY;
      swipeX = null;
      if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) backspace();
    }, { passive: true });

    // 键盘支持（仅本屏打开、焦点不在输入框时）
    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('open')) return;
      var ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key;
      if (/^[0-9]$/.test(k) || k === '.' || k === '+' || k === '-' || k === '*' || k === '/') { e.preventDefault(); press(k); return; }
      if (k === '%') { e.preventDefault(); press('pct'); return; }
      if (k === 'x' || k === 'X') { e.preventDefault(); press('*'); return; }
      if (k === 'Enter' || k === '=') { e.preventDefault(); press('='); return; }
      if (k === 'Backspace') { e.preventDefault(); backspace(); return; }
      if (k === 'Escape' || k === 'Delete' || k === 'c' || k === 'C') { e.preventDefault(); press('ac'); }
    });

    paint();
  }

  /* ---------- 扫雷（手机版，逻辑对齐 os/minesweeper.js） ---------- */
  function minesScr() {
    var names = { easy: '初级', med: '中级', hard: '高级' };
    var lv = ['easy', 'med', 'hard'].map(function (k) {
      return '<button type="button" class="m-lv" data-lv="' + k + '">' + names[k] + '</button>';
    }).join('');
    return '<div class="scr mines" id="scr-mines">' + nav('主屏', '扫雷') +
      '<div class="scr-body mines-body">' +
      '<div class="g-app m-app">' +
        '<div class="g-head">' +
          '<div class="g-brand">扫雷</div>' +
          '<div class="g-scores">' +
            '<div class="g-score"><span class="g-lab">剩余</span><b class="m-left-val">10</b></div>' +
            '<div class="g-score"><span class="g-lab">用时</span><b class="m-time-val">00:00</b></div>' +
          '</div>' +
        '</div>' +
        '<div class="g-bar m-bar">' +
          '<div class="m-levels" role="group" aria-label="难度">' + lv + '</div>' +
          '<button type="button" class="g-btn g-new m-new">新游戏</button>' +
          '<span class="g-hint">点按翻开 · 长按插旗</span>' +
        '</div>' +
        '<div class="g-board m-board">' +
          '<div class="m-grid" role="grid"></div>' +
          '<div class="g-over" hidden><div class="g-over-card">' +
            '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
            '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
          '</div></div>' +
        '</div>' +
      '</div></div>' +
    '</div>';
  }

  function initMines() {
    var el = document.getElementById('scr-mines');
    if (!el || el.__mInited) return;
    el.__mInited = true;
    var KEY = 'xz.mines.ios.v1';
    var LEVELS = {
      easy: { n: 9, mines: 10, gap: 3, pad: 4, fs: 19, rad: 6 },
      med:  { n: 12, mines: 22, gap: 2, pad: 4, fs: 15, rad: 5 },
      hard: { n: 16, mines: 40, gap: 1, pad: 3, fs: 11, rad: 3 }
    };
    var ORDER = ['easy', 'med', 'hard'];
    var IDX = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    function pad2(v) { return (v < 10 ? '0' : '') + v; }
    function fmt(sec) { sec = Math.max(0, Math.floor(sec)); return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60); }

    var gridEl = el.querySelector('.m-grid');
    var leftEl = el.querySelector('.m-left-val');
    var timeEl = el.querySelector('.m-time-val');
    var overEl = el.querySelector('.g-over');
    var overTitle = el.querySelector('.g-over-title');
    var overSub = el.querySelector('.g-over-sub');
    var againBtn = el.querySelector('.g-again');
    var newBtn = el.querySelector('.m-new');
    var lvBtns = [].slice.call(el.querySelectorAll('.m-lv'));

    var levelKey = 'easy', L = LEVELS.easy;
    var n = 0, mine = [], open = [], flag = [], num = [], cellEls = [];
    var state = 'ready', opened = 0, flags = 0;
    var elapsed = 0, timer = 0, tickAt = 0, boomIdx = -1, wrongSet = {}, overTimer = 0;

    function loadStore() {
      var d = { level: 'easy', best: { easy: null, med: null, hard: null } };
      try {
        var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (raw && typeof raw === 'object') {
          if (raw.level && LEVELS[raw.level]) d.level = raw.level;
          if (raw.best && typeof raw.best === 'object') {
            ORDER.forEach(function (k) {
              var v = +raw.best[k];
              if (isFinite(v) && v > 0) d.best[k] = Math.floor(v);
            });
          }
        }
      } catch (e) {}
      return d;
    }
    var store = loadStore();
    levelKey = store.level;
    L = LEVELS[levelKey] || LEVELS.easy;
    function saveStore() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

    function stopTimer() { if (timer) { clearInterval(timer); timer = 0; } }
    function startTimer() {
      stopTimer();
      tickAt = Date.now();
      timer = setInterval(function () {
        elapsed = (Date.now() - tickAt) / 1000;
        timeEl.textContent = fmt(elapsed);
      }, 250);
    }
    function updateLeft() { leftEl.textContent = String(L.mines - flags); }
    function hideOver() { overEl.hidden = true; overEl.classList.remove('in', 'win'); }
    function showOver(isWin) {
      overEl.classList.toggle('win', !!isWin);
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
    }
    function paint(i) {
      var c = cellEls[i];
      if (!c) return;
      var cl = 'm-cell';
      if (open[i]) {
        cl += ' m-open';
        if (mine[i]) cl += ' m-mine';
        else if (num[i] > 0) cl += ' n' + num[i];
      } else if (flag[i]) cl += ' m-flag';
      if (wrongSet[i]) cl += ' m-wrong';
      if (i === boomIdx) cl += ' m-boom';
      c.className = cl;
      c.style.animationDelay = '';
      if (open[i] && !mine[i] && num[i] > 0) c.textContent = String(num[i]);
      else c.textContent = '';
    }
    function placeMines(safeIdx) {
      var sr = Math.floor(safeIdx / n), sc = safeIdx % n;
      var forbidden = {};
      forbidden[safeIdx] = 1;
      for (var k = 0; k < 8; k++) {
        var r = sr + IDX[k][0], c = sc + IDX[k][1];
        if (r >= 0 && r < n && c >= 0 && c < n) forbidden[r * n + c] = 1;
      }
      var pool = [];
      for (var i = 0; i < n * n; i++) if (!forbidden[i]) pool.push(i);
      if (L.mines > pool.length) {
        pool = [];
        for (var j = 0; j < n * n; j++) if (j !== safeIdx) pool.push(j);
      }
      for (var m = 0; m < L.mines && m < pool.length; m++) {
        var t = m + Math.floor(Math.random() * (pool.length - m));
        var tmp = pool[m]; pool[m] = pool[t]; pool[t] = tmp;
        mine[pool[m]] = true;
      }
      for (var x = 0; x < n * n; x++) {
        if (mine[x]) { num[x] = 0; continue; }
        var cnt = 0, xr = Math.floor(x / n), xc = x % n;
        for (var d = 0; d < 8; d++) {
          var nr = xr + IDX[d][0], nc = xc + IDX[d][1];
          if (nr >= 0 && nr < n && nc >= 0 && nc < n && mine[nr * n + nc]) cnt++;
        }
        num[x] = cnt;
      }
    }
    function forEachNb(i, fn) {
      var r = Math.floor(i / n), c = i % n;
      for (var k = 0; k < 8; k++) {
        var nr = r + IDX[k][0], nc = c + IDX[k][1];
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) fn(nr * n + nc);
      }
    }
    function openCell(i) {
      if (state === 'win' || state === 'lose' || open[i] || flag[i]) return;
      if (state === 'ready') {
        placeMines(i);
        state = 'run';
        elapsed = 0;
        timeEl.textContent = '00:00';
        startTimer();
      }
      if (mine[i]) { boom(i); return; }
      var stack = [i], seen = {};
      while (stack.length) {
        var cur = stack.pop();
        if (open[cur] || flag[cur] || seen[cur] || mine[cur]) continue;
        seen[cur] = 1;
        open[cur] = true;
        opened++;
        paint(cur);
        if (num[cur] === 0) forEachNb(cur, function (nb) { if (!open[nb] && !flag[nb]) stack.push(nb); });
      }
      if (opened === n * n - L.mines) win();
    }
    function chord(i) {
      if (state !== 'run' || !open[i] || num[i] <= 0) return;
      var f = 0, hidden = [];
      forEachNb(i, function (nb) {
        if (flag[nb]) f++;
        else if (!open[nb]) hidden.push(nb);
      });
      if (f !== num[i] || !hidden.length) return;
      for (var k = 0; k < hidden.length; k++) {
        if (state !== 'run') break;
        openCell(hidden[k]);
      }
    }
    function toggleFlag(i) {
      if (state === 'win' || state === 'lose' || open[i]) return;
      flag[i] = !flag[i];
      flags += flag[i] ? 1 : -1;
      updateLeft();
      paint(i);
    }
    function boom(i) {
      state = 'lose';
      stopTimer();
      var sec = Math.max(1, Math.ceil((Date.now() - tickAt) / 1000));
      elapsed = sec;
      timeEl.textContent = fmt(sec);
      boomIdx = i;
      wrongSet = {};
      for (var x = 0; x < n * n; x++) {
        if (mine[x] && !flag[x]) open[x] = true;
        if (!mine[x] && flag[x]) wrongSet[x] = 1;
      }
      var wrongN = 0;
      for (var y = 0; y < n * n; y++) {
        if (wrongSet[y]) wrongN++;
        paint(y);
      }
      var mi = 0;
      for (var z = 0; z < n * n; z++) {
        if (!mine[z] || flag[z]) continue;
        if (cellEls[z]) cellEls[z].style.animationDelay = (mi * 16) + 'ms';
        mi++;
      }
      overTitle.textContent = '踩到雷了';
      overSub.textContent = '用时 ' + fmt(sec) + (flags > 0 ? ' · 旗标对 ' + (flags - wrongN) + ' / 错 ' + wrongN : '，再来一次？');
      clearTimeout(overTimer);
      overTimer = setTimeout(function () {
        overTimer = 0;
        if (!el.isConnected || state !== 'lose') return;
        showOver(false);
      }, 1150);
    }
    function win() {
      state = 'win';
      stopTimer();
      var sec = Math.max(1, Math.ceil((Date.now() - tickAt) / 1000));
      elapsed = sec;
      timeEl.textContent = fmt(sec);
      for (var x = 0; x < n * n; x++) {
        if (mine[x] && !flag[x]) { flag[x] = true; flags++; paint(x); }
      }
      updateLeft();
      var rec = !store.best[levelKey] || sec < store.best[levelKey];
      if (rec) { store.best[levelKey] = sec; saveStore(); }
      overTitle.textContent = '排雷成功！';
      overSub.textContent = '用时 ' + fmt(sec) + (rec ? ' · 新纪录' : ' · 最佳 ' + fmt(store.best[levelKey]));
      showOver(true);
    }
    function newGame() {
      stopTimer();
      clearTimeout(overTimer); overTimer = 0;
      n = L.n;
      var total = n * n;
      mine = new Array(total); open = new Array(total); flag = new Array(total); num = new Array(total);
      for (var i = 0; i < total; i++) { mine[i] = false; open[i] = false; flag[i] = false; num[i] = 0; }
      opened = 0; flags = 0; state = 'ready'; elapsed = 0;
      boomIdx = -1; wrongSet = {};
      timeEl.textContent = '00:00';
      updateLeft();
      hideOver();
      gridEl.style.setProperty('--n', n);
      gridEl.style.setProperty('--gap', L.gap + 'px');
      gridEl.style.setProperty('--pad', L.pad + 'px');
      gridEl.style.setProperty('--fs', L.fs + 'px');
      gridEl.style.setProperty('--rad', L.rad + 'px');
      var out = '';
      for (var j = 0; j < total; j++) out += '<button type="button" class="m-cell" data-i="' + j + '"></button>';
      gridEl.innerHTML = out;
      cellEls = [].slice.call(gridEl.children);
      lvBtns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lv') === levelKey); });
      if (store.level !== levelKey) { store.level = levelKey; saveStore(); }
    }

    // ---------- 输入 ----------
    gridEl.addEventListener('click', function (e) {
      var c = e.target.closest('.m-cell');
      if (!c) return;
      if (lpFired) { lpFired = false; return; }
      var i = +c.getAttribute('data-i');
      if (open[i]) chord(i);
      else openCell(i);
    });
    // 触屏长按插旗（手机端主力交互）
    var lpTimer = 0, lpIdx = -1, lpFired = false, lpX = 0, lpY = 0;
    function cancelLp() { if (lpTimer) { clearTimeout(lpTimer); lpTimer = 0; } lpIdx = -1; }
    gridEl.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.pointerType === 'mouse') return;
      var c = e.target.closest('.m-cell');
      if (!c) return;
      lpIdx = +c.getAttribute('data-i');
      lpX = e.clientX; lpY = e.clientY; lpFired = false;
      clearTimeout(lpTimer);
      lpTimer = setTimeout(function () {
        lpTimer = 0;
        lpFired = true;
        if (lpIdx >= 0) toggleFlag(lpIdx);
      }, 420);
    });
    gridEl.addEventListener('pointermove', function (e) {
      if (lpTimer && (Math.abs(e.clientX - lpX) > 10 || Math.abs(e.clientY - lpY) > 10)) cancelLp();
    });
    gridEl.addEventListener('pointerup', cancelLp);
    gridEl.addEventListener('pointercancel', cancelLp);
    gridEl.addEventListener('pointerleave', cancelLp);

    lvBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-lv');
        if (!LEVELS[k] || k === levelKey) return;
        levelKey = k;
        L = LEVELS[k];
        store.level = k;
        saveStore();
        newGame();
      });
    });
    newBtn.addEventListener('click', newGame);
    againBtn.addEventListener('click', newGame);
    newGame();
  }

  /* ---------- 俄罗斯方块（手机版，逻辑对齐 os/tetris.js） ---------- */
  function tetrisScr() {
    var cells = '';
    for (var i = 0; i < 200; i++) cells += '<div class="t-cell"></div>';
    var nextCells = '';
    for (var j = 0; j < 16; j++) nextCells += '<div class="t-ncell"></div>';
    return '<div class="scr tetris" id="scr-gtetris">' + nav('主屏', '俄罗斯方块') +
      '<div class="scr-body tetris-body">' +
        '<div class="g-app t-app">' +
          '<div class="g-bar t-top">' +
            '<button type="button" class="g-btn g-new t-new">新游戏</button>' +
            '<button type="button" class="g-btn t-pause">暂停</button>' +
            '<div class="g-scores">' +
              '<div class="g-score"><span class="g-lab">得分</span><b class="t-score">0</b></div>' +
              '<div class="g-score"><span class="g-lab">最高</span><b class="t-best">0</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="t-main">' +
            '<div class="g-board t-board">' +
              '<div class="t-grid">' + cells + '</div>' +
              '<div class="g-over t-over" hidden><div class="g-over-card">' +
                '<h3 class="g-over-title">游戏结束</h3><p class="g-over-sub"></p>' +
                '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
              '</div></div>' +
              '<div class="t-paused" hidden><div class="t-paused-card">已暂停<small>点继续或按暂停</small></div></div>' +
            '</div>' +
            '<div class="t-side">' +
              '<div class="t-box"><span class="t-lab">下一个</span><div class="t-next">' + nextCells + '</div></div>' +
              '<div class="t-box t-stat"><span class="t-lab">消行</span><b class="t-lines">0</b></div>' +
              '<div class="t-box t-stat"><span class="t-lab">等级</span><b class="t-level">1</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="t-touch t-pad">' +
            '<div class="t-dpad" role="group" aria-label="方向键">' +
              '<button type="button" class="t-dpad-btn t-dpad-up" data-t="rot" aria-label="旋转">⟳</button>' +
              '<button type="button" class="t-dpad-btn t-dpad-left" data-t="left" aria-label="左移">◀</button>' +
              '<span class="t-dpad-hub" aria-hidden="true"></span>' +
              '<button type="button" class="t-dpad-btn t-dpad-right" data-t="right" aria-label="右移">▶</button>' +
              '<button type="button" class="t-dpad-btn t-dpad-down" data-t="down" aria-label="软降">▼</button>' +
            '</div>' +
            '<button type="button" class="t-drop" data-t="drop" aria-label="速降">掉落</button>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  function initTetris() {
    var el = document.getElementById('scr-gtetris');
    if (!el || el.__tInited) return;
    el.__tInited = true;
    var app = el.querySelector('.t-app');
    var KEY = 'xz.tetris.ios.v1';
    var COLS = 10, ROWS = 20;
    var SHAPES = [
      [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
      [[1, 1], [1, 1]],                                           // O
      [[0, 1, 0], [1, 1, 1], [0, 0, 0]],                         // T
      [[0, 1, 1], [1, 1, 0], [0, 0, 0]],                         // S
      [[1, 1, 0], [0, 1, 1], [0, 0, 0]],                         // Z
      [[1, 0, 0], [1, 1, 1], [0, 0, 0]],                         // J
      [[0, 0, 1], [1, 1, 1], [0, 0, 0]]                          // L
    ];
    function rotateCW(m) {
      var n = m.length, out = [];
      for (var r = 0; r < n; r++) {
        out.push([]);
        for (var c = 0; c < n; c++) out[r].push(m[n - 1 - c][r]);
      }
      return out;
    }

    var gridEl = el.querySelector('.t-grid');
    var cellEls = [].slice.call(gridEl.children);
    var nextEls = [].slice.call(el.querySelectorAll('.t-ncell'));
    var scoreEl = el.querySelector('.t-score');
    var bestEl = el.querySelector('.t-best');
    var linesEl = el.querySelector('.t-lines');
    var levelEl = el.querySelector('.t-level');
    var overEl = el.querySelector('.t-over');
    var overSub = el.querySelector('.t-over .g-over-sub');
    var pausedEl = el.querySelector('.t-paused');
    var pauseBtn = el.querySelector('.t-pause');
    var mainEl = el.querySelector('.t-main');
    var sideEl = el.querySelector('.t-side');
    var boardEl = el.querySelector('.t-board');

    var board = [], cur = null, nextType = 0, bag = [];
    var score = 0, best = 0, lines = 0, level = 1, over = false, paused = false;
    var gravityTimer = 0, started = false;

    function emptyBoard() {
      var out = [];
      for (var r = 0; r < ROWS; r++) {
        var row = [];
        for (var c = 0; c < COLS; c++) row.push(null);
        out.push(row);
      }
      return out;
    }
    function refill() {
      var b = [0, 1, 2, 3, 4, 5, 6];
      for (var i = b.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t;
      }
      bag = b;
    }
    function take() {
      if (!bag.length) refill();
      return bag.shift();
    }
    function matrixFor(type, rot) {
      var m = SHAPES[type].map(function (row) { return row.slice(); });
      if (type === 1) return m;
      for (var i = 0; i < (rot % 4); i++) m = rotateCW(m);
      return m;
    }
    function collides(m, px, py) {
      for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        var x = px + c, y = py + r;
        if (x < 0 || x >= COLS || y >= ROWS) return true;
        if (y >= 0 && board[y][x] !== null) return true;
      }
      return false;
    }
    function spawn(type) {
      var m = matrixFor(type, 0);
      var c = { t: type, r: 0, x: Math.floor((COLS - m[0].length) / 2), y: -1, m: m };
      if (collides(m, c.x, c.y)) { gameOver(); return; }
      cur = c;
    }
    function ghostY() {
      if (!cur) return 0;
      var gy = cur.y;
      while (!collides(cur.m, cur.x, gy + 1)) gy++;
      return gy;
    }

    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          board: board,
          cur: cur ? { t: cur.t, r: cur.r, x: cur.x, y: cur.y } : null,
          next: nextType, bag: bag,
          score: score, best: best, lines: lines, level: level, over: over
        }));
      } catch (e) {}
    }
    function validBoard(b) {
      if (!Array.isArray(b) || b.length !== ROWS) return false;
      for (var r = 0; r < ROWS; r++) {
        if (!Array.isArray(b[r]) || b[r].length !== COLS) return false;
        for (var c = 0; c < COLS; c++) {
          var v = b[r][c];
          if (v !== null && !(typeof v === 'number' && v >= 0 && v <= 6)) return false;
        }
      }
      return true;
    }

    function paintStats() {
      scoreEl.textContent = score;
      bestEl.textContent = best;
      linesEl.textContent = lines;
      levelEl.textContent = level;
    }
    function paintNext() {
      nextEls.forEach(function (e) { e.className = 't-ncell'; });
      var m = matrixFor(nextType, 0), off = Math.floor((4 - m.length) / 2);
      for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) {
        if (m[r][c]) {
          var idx = (r + off) * 4 + (c + off);
          if (nextEls[idx]) nextEls[idx].className = 't-ncell t-c' + nextType;
        }
      }
    }
    function paint() {
      var flags = [];
      for (var r = 0; r < ROWS; r++) {
        flags.push([]);
        for (var c = 0; c < COLS; c++) flags[r].push(board[r][c]);
      }
      var gy = ghostY();
      if (cur) {
        for (var cr = 0; cr < cur.m.length; cr++) for (var cc = 0; cc < cur.m[cr].length; cc++) {
          if (!cur.m[cr][cc]) continue;
          var y = cur.y + cr, x = cur.x + cc;
          if (y >= 0 && y < ROWS && x >= 0 && x < COLS) flags[y][x] = 'cur' + cur.t;
        }
        for (var gr = 0; gr < cur.m.length; gr++) for (var gc = 0; gc < cur.m[gr].length; gc++) {
          if (!cur.m[gr][gc]) continue;
          var yy = gy + gr, xx = cur.x + gc;
          if (yy >= 0 && yy < ROWS && xx >= 0 && xx < COLS && flags[yy][xx] === null) flags[yy][xx] = 'ghost' + cur.t;
        }
      }
      for (var r2 = 0; r2 < ROWS; r2++) for (var c2 = 0; c2 < COLS; c2++) {
        var f = flags[r2][c2], cls = 't-cell';
        if (typeof f === 'number') cls += ' t-c' + f;
        else if (typeof f === 'string' && f.indexOf('cur') === 0) cls += ' t-c' + f.slice(3) + ' t-cur';
        else if (typeof f === 'string' && f.indexOf('ghost') === 0) cls += ' t-c' + f.slice(5) + ' t-ghost';
        cellEls[r2 * COLS + c2].className = cls;
      }
      paintNext();
    }

    function clearLines() {
      var full = [];
      for (var r = 0; r < ROWS; r++) {
        var all = true;
        for (var c = 0; c < COLS; c++) if (board[r][c] === null) { all = false; break; }
        if (all) full.push(r);
      }
      if (!full.length) return 0;
      full.forEach(function (r) {
        board.splice(r, 1);
        var row = [];
        for (var c = 0; c < COLS; c++) row.push(null);
        board.unshift(row);
      });
      var pts = [0, 100, 300, 500, 800][full.length] * level;
      score += pts;
      lines += full.length;
      level = Math.floor(lines / 10) + 1;
      return full.length;
    }

    function scheduleGravity() {
      clearTimeout(gravityTimer);
      if (over || paused) return;
      var delay = Math.max(90, 820 - (level - 1) * 72);
      gravityTimer = setTimeout(function () {
        if (over || paused) return;
        stepDown(false);
        scheduleGravity();
      }, delay);
    }
    function stepDown(soft) {
      if (over || paused || !cur) return;
      if (!collides(cur.m, cur.x, cur.y + 1)) {
        cur.y++;
        if (soft) score += 1;
        paint(); paintStats(); save();
      } else {
        lockPiece();
      }
    }
    function lockPiece() {
      if (!cur) return;
      var topped = false;
      for (var r = 0; r < cur.m.length; r++) for (var c = 0; c < cur.m[r].length; c++) {
        if (!cur.m[r][c]) continue;
        var y = cur.y + r, x = cur.x + c;
        if (y < 0) { topped = true; continue; }
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) board[y][x] = cur.t;
      }
      clearLines();
      if (score > best) best = score;
      if (topped) { gameOver(); return; }
      spawn(nextType);
      nextType = take();
      paint(); paintStats(); save();
    }
    function hardDrop() {
      if (over || paused || !cur) return;
      var dist = 0;
      while (!collides(cur.m, cur.x, cur.y + 1)) { cur.y++; dist++; }
      score += dist * 2;
      lockPiece();
    }
    function move(dx) {
      if (over || paused || !cur) return;
      if (!collides(cur.m, cur.x + dx, cur.y)) {
        cur.x += dx;
        paint(); save();
      }
    }
    function rotate() {
      if (over || paused || !cur) return;
      if (cur.t === 1) return;
      var nr = cur.r + 1;
      var m = matrixFor(cur.t, nr);
      var kicks = [0, -1, 1, -2, 2];
      for (var i = 0; i < kicks.length; i++) {
        if (!collides(m, cur.x + kicks[i], cur.y)) {
          cur.r = nr; cur.m = m; cur.x += kicks[i];
          paint(); save();
          return;
        }
      }
    }
    function showOver() {
      over = true;
      clearTimeout(gravityTimer);
      overSub.textContent = '本局得分 ' + score + ' · 最高 ' + best + ' · 消行 ' + lines;
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
      save();
    }
    function gameOver() { showOver(); }
    function togglePause() {
      if (over) return;
      paused = !paused;
      pausedEl.hidden = !paused;
      pauseBtn.textContent = paused ? '继续' : '暂停';
      if (paused) { clearTimeout(gravityTimer); }
      else scheduleGravity();
      save();
    }
    function newGame() {
      clearTimeout(gravityTimer);
      board = emptyBoard();
      bag = []; refill();
      nextType = take();
      score = 0; lines = 0; level = 1; over = false; paused = false;
      overEl.hidden = true; overEl.classList.remove('in');
      pausedEl.hidden = true; pauseBtn.textContent = '暂停';
      spawn(nextType);
      nextType = take();
      paint(); paintStats(); save();
      if (started) scheduleGravity();
    }
    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      board = emptyBoard();
      if (raw && validBoard(raw.board)) {
        board = raw.board.map(function (row) { return row.slice(); });
        best = Math.max(0, +raw.best || 0);
        score = Math.max(0, +raw.score || 0);
        lines = Math.max(0, +raw.lines || 0);
        level = Math.max(1, +raw.level || 1);
        nextType = (typeof raw.next === 'number' && raw.next >= 0 && raw.next <= 6) ? raw.next : take();
        bag = Array.isArray(raw.bag) ? raw.bag.filter(function (x) { return typeof x === 'number' && x >= 0 && x <= 6; }) : [];
        if (raw.cur && typeof raw.cur.t === 'number' && raw.cur.t >= 0 && raw.cur.t <= 6) {
          var r = Math.max(0, +raw.cur.r || 0) % 4;
          var m = matrixFor(raw.cur.t, r);
          cur = {
            t: raw.cur.t, r: r,
            x: Math.max(0, Math.min(COLS - m[0].length, +raw.cur.x || 0)),
            y: Math.max(-1, Math.min(ROWS - 1, +raw.cur.y || 0)),
            m: m
          };
        }
        over = !!raw.over;
        if (over) showOver();
        paint(); paintStats();
      } else {
        newGame();
      }
    }

    // 自适应格子：棋盘保持 10:20，填满可用空间
    function measure() {
      var mw = mainEl.clientWidth, mh = mainEl.clientHeight;
      if (!mw || !mh) return;
      var sideW = (sideEl ? sideEl.offsetWidth : 90) + 8;
      var cell = Math.floor(Math.min((mw - sideW) / COLS, mh / ROWS));
      if (cell < 12) cell = 12;
      if (cell > 28) cell = 28;
      app.style.setProperty('--t-cell', cell + 'px');
      app.style.setProperty('--t-ncell', Math.max(11, Math.min(16, Math.round(cell * 0.72))) + 'px');
    }
    if (window.ResizeObserver) {
      new ResizeObserver(function () { measure(); }).observe(mainEl);
    } else {
      window.addEventListener('resize', measure);
    }

    // ---------- 输入：底部触控键（左右/软降可长按连发） ----------
    function doAct(act) {
      if (act === 'left') move(-1);
      else if (act === 'right') move(1);
      else if (act === 'rot') rotate();
      else if (act === 'down') stepDown(true);
      else if (act === 'drop') hardDrop();
    }
    var touchEl = el.querySelector('.t-touch');
    var repDelay = 0, repTimer = 0;
    function stopRepeat() { clearTimeout(repDelay); clearInterval(repTimer); repDelay = 0; repTimer = 0; }
    touchEl.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('button[data-t]');
      if (!b) return;
      e.preventDefault();
      var act = b.getAttribute('data-t');
      stopRepeat();
      doAct(act);
      if (act === 'left' || act === 'right' || act === 'down') {
        repDelay = setTimeout(function () {
          repTimer = setInterval(function () { doAct(act); }, 110);
        }, 240);
      }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      touchEl.addEventListener(ev, stopRepeat);
    });

    // ---------- 输入：棋盘滑动（轻点旋转 / 左右移动 / 下滑软降 / 上滑旋转） ----------
    var sx = 0, sy = 0, pid = null;
    boardEl.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button, .t-over, .t-paused')) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY;
      try { boardEl.setPointerCapture(pid); } catch (err) {}
    });
    boardEl.addEventListener('pointerup', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      pid = null;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) { rotate(); return; }
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
      else if (dy > 0) stepDown(true);
      else rotate();
    });
    boardEl.addEventListener('pointercancel', function () { pid = null; });

    // ---------- 键盘（桌面视口调试用，仅本屏打开时生效） ----------
    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('open')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
      if (e.key === ' ' || e.key === 'Spacebar') {
        if (ae && ae.tagName === 'BUTTON') return;
        e.preventDefault(); e.stopPropagation(); hardDrop(); return;
      }
      if (e.key === 'p' || e.key === 'P') { e.preventDefault(); togglePause(); return; }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); move(-1); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'x' || e.key === 'X') { e.preventDefault(); rotate(); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); stepDown(true); }
    });

    el.querySelector('.t-new').addEventListener('click', newGame);
    el.querySelector('.g-again').addEventListener('click', newGame);
    pauseBtn.addEventListener('click', togglePause);

    // 切走标签页 / 离开本屏时自动暂停（全屏栈 DOM 不销毁）
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && el.classList.contains('open') && !paused && !over) togglePause();
    });
    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen) {
          if (!wasOpen) {
            wasOpen = true;
            if (!started) { started = true; measure(); if (!over && !paused) scheduleGravity(); }
          }
        } else if (wasOpen) {
          wasOpen = false;
          if (!paused && !over && cur) togglePause();
        }
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    measure();
    boot();
  }

  /* ---------- 五子棋（对齐 os/gomoku.js：15×15、三档启发式 AI、悔棋/换先手、存档 xz.gomoku.ios.v1） ---------- */
  function gomokuScr() {
    var cells = '', lines = '';
    for (var i = 0; i < 225; i++) cells += '<div class="gm-point" data-r="' + Math.floor(i / 15) + '" data-c="' + (i % 15) + '"></div>';
    for (var g = 0; g < 15; g++) {
      lines += '<i class="gm-line gm-line-h" style="--i:' + g + '"></i>';
      lines += '<i class="gm-line gm-line-v" style="--i:' + g + '"></i>';
    }
    return '<div class="scr gomoku" id="scr-ggomoku">' + nav('主屏', '五子棋') +
      '<div class="scr-body gomoku-body">' +
        '<div class="g-app gm-app">' +
          '<div class="gm-top">' +
            '<span class="gm-head">' +
              '<span class="gm-turn"><i class="gm-dot"></i><b class="gm-turn-txt">轮到你</b></span>' +
              '<span class="gm-result" hidden></span>' +
              '<button type="button" class="gm-cancel" hidden>取消</button>' +
            '</span>' +
            '<span class="gm-level" role="group" aria-label="电脑难度">' +
              '<button type="button" class="gm-lv" data-lv="easy">简单</button>' +
              '<button type="button" class="gm-lv" data-lv="normal">中等</button>' +
              '<button type="button" class="gm-lv" data-lv="hard">困难</button>' +
            '</span>' +
          '</div>' +
          '<div class="gm-board-wrap">' +
            '<div class="gm-board">' +
              '<div class="gm-lines">' + lines + '</div>' +
              '<div class="gm-grid">' + cells + '</div>' +
              '<div class="gm-pieces"></div>' +
              '<i class="gm-anchor" hidden></i>' +
              '<div class="gm-over g-over" hidden><div class="g-over-card">' +
                '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
                '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
              '</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="g-bar gm-bar">' +
            '<button type="button" class="g-btn g-new gm-new">新游戏</button>' +
            '<button type="button" class="g-btn gm-undo">悔棋</button>' +
            '<button type="button" class="g-btn gm-swap">换先手</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initGomoku() {
    var el = document.getElementById('scr-ggomoku');
    if (!el || el.__gmInited) return;
    el.__gmInited = true;
    var app = el.querySelector('.gm-app');
    var KEY = 'xz.gomoku.ios.v1';
    var N = 15;
    var EMPTY = 0, BLACK = 1, WHITE = 2;
    var DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
    // 棋型基础分（连同防守权重一起决定 AI 落点）—— 与电脑版同参数
    var SCORE = { five: 100000, open4: 10000, four: 1000, open3: 1000, three: 100, open2: 100, two: 10, one: 1 };
    var LEVELS = {
      easy:   { name: '简单', atk: 0.7, def: 0.45, noise: 260, think: 220, random: 0.35 },
      normal: { name: '中等', atk: 1.0, def: 0.92, noise: 2,   think: 260, random: 0 },
      hard:   { name: '困难', atk: 1.25, def: 1.15, noise: 0,  think: 320, random: 0 }
    };

    var piecesBox = el.querySelector('.gm-pieces');
    var turnEl = el.querySelector('.gm-turn');
    var turnTxt = el.querySelector('.gm-turn-txt');
    var resultEl = el.querySelector('.gm-result');
    var undoBtn = el.querySelector('.gm-undo');
    var swapBtn = el.querySelector('.gm-swap');
    var overEl = el.querySelector('.gm-over');
    var overTitle = el.querySelector('.gm-over .g-over-title');
    var overSub = el.querySelector('.gm-over .g-over-sub');
    var boardEl = el.querySelector('.gm-board');
    var wrapEl = el.querySelector('.gm-board-wrap');
    var levelBtns = el.querySelectorAll('.gm-lv');
    var cancelBtn = el.querySelector('.gm-cancel');
    var anchorEl = el.querySelector('.gm-anchor');

    var board = [], history = [], turn = BLACK, human = BLACK, over = false, thinking = false;
    var level = 'normal';
    var aiTimer = 0;
    var zoom = null;   // 整盘放大选点：{ r, c } 为第一下点的定位锚点，不落子

    // 棋盘自适应：15×15 格随可用空间缩放（--gm-cell）
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var cell = Math.floor(Math.min(w / N, h / N));
      if (cell < 14) cell = 14;
      if (cell > 28) cell = 28;
      app.style.setProperty('--gm-cell', cell + 'px');
      if (zoom) applyZoom();
    }
    // 把棋盘以锚点为中心整体放大：锚点平移到棋盘区正中，放大后仍可直接点棋盘落子
    function applyZoom() {
      if (!zoom) return;
      var bw = boardEl.offsetWidth, bh = boardEl.offsetHeight;
      var ww = wrapEl.clientWidth, wh = wrapEl.clientHeight;
      if (!bw || !ww) return;
      var cell = bw / N;
      var cx = (zoom.c + 0.5) * cell, cy = (zoom.r + 0.5) * cell;
      var bx = (ww - bw) / 2, by = (wh - bh) / 2;
      var k = Math.max(1.6, Math.min(1.9, 45 / cell));
      // 放大后至少盖满棋盘区，避免四周露出底色
      k = Math.max(k, ww / bw, wh / bh);
      k = Math.round(k * 100) / 100;
      // 目标：锚点平移到棋盘区正中；但平移量夹在「放大后的棋盘仍盖满棋盘区」范围内，
      // 点角落/边线时棋盘不外露空白，锚点贴着近侧边停住且整格完整可见
      var dx = ww / 2 - (bx + cx), dy = wh / 2 - (by + cy);
      var dxMin = ww - k * bw + cx * (k - 1) - bx, dxMax = cx * (k - 1) - bx;
      var dyMin = wh - k * bh + cy * (k - 1) - by, dyMax = cy * (k - 1) - by;
      if (dxMin > dxMax) { dxMin = dxMax = (dxMin + dxMax) / 2; }
      if (dyMin > dyMax) { dyMin = dyMax = (dyMin + dyMax) / 2; }
      dx = Math.max(dxMin, Math.min(dxMax, dx));
      dy = Math.max(dyMin, Math.min(dyMax, dy));
      boardEl.style.transformOrigin = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
      boardEl.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + k.toFixed(2) + ')';
    }
    function startZoom(r, c) {
      zoom = { r: r, c: c };
      anchorEl.style.setProperty('--r', r);
      anchorEl.style.setProperty('--c', c);
      anchorEl.hidden = false;
      el.classList.add('gm-zoomed');
      cancelBtn.hidden = false;
      applyZoom();
      turnEl.classList.remove('gm-ai');
      turnEl.classList.add('gm-pick');
      turnTxt.textContent = '点棋盘落子';
    }
    // 恢复整盘（落子后 / 点空白处 / 取消 / 换局时）；不动棋盘数据
    function endZoom() {
      if (!zoom) return;
      zoom = null;
      boardEl.style.transform = '';
      anchorEl.hidden = true;
      el.classList.remove('gm-zoomed');
      cancelBtn.hidden = true;
      turnEl.classList.remove('gm-pick');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);
    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; measure(); }
        else if (!isOpen) {
          wasOpen = false;
          if (zoom) {
            endZoom();
            if (!over && !thinking && turn === human) paintStatus('轮到你', false);
          }
        }
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    function emptyBoard() {
      var out = [];
      for (var r = 0; r < N; r++) { var row = []; for (var c = 0; c < N; c++) row.push(EMPTY); out.push(row); }
      return out;
    }
    function inBoard(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }
    function other(p) { return p === BLACK ? WHITE : BLACK; }

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify({ board: board, history: history, turn: turn, human: human, over: over, level: level })); } catch (e) {}
    }
    function validBoard(b) {
      if (!Array.isArray(b) || b.length !== N) return false;
      for (var r = 0; r < N; r++) {
        if (!Array.isArray(b[r]) || b[r].length !== N) return false;
        for (var c = 0; c < N; c++) if (b[r][c] !== EMPTY && b[r][c] !== BLACK && b[r][c] !== WHITE) return false;
      }
      return true;
    }

    function putPiece(r, c, color, last) {
      var d = document.createElement('div');
      d.className = 'gm-piece ' + (color === BLACK ? 'gm-b' : 'gm-w') + (last ? ' gm-last' : '');
      d.style.setProperty('--r', r);
      d.style.setProperty('--c', c);
      piecesBox.appendChild(d);
    }
    function repaint(lastMove) {
      piecesBox.innerHTML = '';
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (board[r][c] !== EMPTY) putPiece(r, c, board[r][c], !!(lastMove && lastMove.r === r && lastMove.c === c));
    }
    function paintLevel() {
      for (var i = 0; i < levelBtns.length; i++) {
        levelBtns[i].classList.toggle('on', levelBtns[i].getAttribute('data-lv') === level);
      }
    }
    function setLevel(lv) {
      if (!LEVELS[lv] || lv === level) { paintLevel(); return; }
      level = lv;
      paintLevel();
      save();
    }

    function paintStatus(msg, isResult) {
      if (isResult) {
        turnEl.hidden = true;
        resultEl.hidden = false;
        resultEl.textContent = msg;
      } else {
        resultEl.hidden = true;
        turnEl.hidden = false;
        turnEl.classList.remove('gm-pick');
        turnTxt.textContent = msg;
        turnEl.classList.toggle('gm-ai', turn === other(human));
      }
    }

    // 检查最后落子是否形成五连
    function winAt(r, c, color) {
      for (var d = 0; d < DIRS.length; d++) {
        var dr = DIRS[d][0], dc = DIRS[d][1], cnt = 1;
        var rr = r - dr, cc = c - dc;
        while (inBoard(rr, cc) && board[rr][cc] === color) { cnt++; rr -= dr; cc -= dc; }
        rr = r + dr; cc = c + dc;
        while (inBoard(rr, cc) && board[rr][cc] === color) { cnt++; rr += dr; cc += dc; }
        if (cnt >= 5) return true;
      }
      return false;
    }
    function boardFull() {
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (board[r][c] === EMPTY) return false;
      return true;
    }

    // 评估某方在 (r,c) 落子后的棋型分（统计四方向连续同子 + 两端开放）
    function evalPoint(r, c, color) {
      var total = 0;
      for (var d = 0; d < DIRS.length; d++) {
        var dr = DIRS[d][0], dc = DIRS[d][1];
        var cnt = 1, openA = false, openB = false;
        var rr = r - dr, cc = c - dc;
        while (inBoard(rr, cc) && board[rr][cc] === color) { cnt++; rr -= dr; cc -= dc; }
        if (inBoard(rr, cc) && board[rr][cc] === EMPTY) openA = true;
        rr = r + dr; cc = c + dc;
        while (inBoard(rr, cc) && board[rr][cc] === color) { cnt++; rr += dr; cc += dc; }
        if (inBoard(rr, cc) && board[rr][cc] === EMPTY) openB = true;
        var opens = (openA ? 1 : 0) + (openB ? 1 : 0);
        var v = 0;
        if (cnt >= 5) v = SCORE.five;
        else if (cnt === 4) v = opens === 2 ? SCORE.open4 : (opens === 1 ? SCORE.four : 0);
        else if (cnt === 3) v = opens === 2 ? SCORE.open3 : (opens === 1 ? SCORE.three : 0);
        else if (cnt === 2) v = opens === 2 ? SCORE.open2 : (opens === 1 ? SCORE.two : 0);
        else if (cnt === 1) v = opens >= 1 ? SCORE.one : 0;
        total += v;
      }
      return total;
    }

    // 候选点：只取已有棋子 2 格邻域内的空点，兼顾效率与棋形完整
    function candidates() {
      var set = {};
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        if (board[r][c] === EMPTY) continue;
        for (var dr = -2; dr <= 2; dr++) for (var dc = -2; dc <= 2; dc++) {
          var rr = r + dr, cc = c + dc;
          if (inBoard(rr, cc) && board[rr][cc] === EMPTY) set[rr + ',' + cc] = [rr, cc];
        }
      }
      var list = [];
      for (var k in set) list.push(set[k]);
      if (!list.length) list.push([Math.floor(N / 2), Math.floor(N / 2)]);
      return list;
    }

    // AI：按难度对候选点评分。简单=高随机易失误，中等=攻守均衡，困难=先读杀再加权且防守更重
    function aiMove() {
      var ai = other(human);
      var cfg = LEVELS[level] || LEVELS.normal;
      var best = null, bestVal = -1;
      var cands = candidates();

      if (cfg.random && Math.random() < cfg.random) return cands[Math.floor(Math.random() * cands.length)];

      var scored = [];
      for (var i = 0; i < cands.length; i++) {
        var r = cands[i][0], c = cands[i][1];
        board[r][c] = ai;
        var atk = evalPoint(r, c, ai);
        board[r][c] = EMPTY;
        board[r][c] = human;
        var def = evalPoint(r, c, human);
        board[r][c] = EMPTY;
        scored.push({ r: r, c: c, atk: atk, def: def });
      }

      // 困难档读杀优先级：成五 > 堵五 > 活四 > 堵活四；命中即落子，不被加权掩盖
      if (level === 'hard') {
        var kills = [
          function (s) { return s.atk >= SCORE.five; },
          function (s) { return s.def >= SCORE.five; },
          function (s) { return s.atk >= SCORE.open4; },
          function (s) { return s.def >= SCORE.open4; }
        ];
        for (var p = 0; p < kills.length; p++) {
          for (var j = 0; j < scored.length; j++) {
            if (kills[p](scored[j])) return [scored[j].r, scored[j].c];
          }
        }
      }

      for (var k = 0; k < scored.length; k++) {
        var s = scored[k];
        var val = s.atk * cfg.atk + s.def * cfg.def + Math.random() * cfg.noise;
        if (val > bestVal) { bestVal = val; best = [s.r, s.c]; }
      }
      return best;
    }

    function place(r, c, color) {
      board[r][c] = color;
      history.push({ r: r, c: c, color: color });
      undoBtn.disabled = false;
      repaint({ r: r, c: c });
      if (winAt(r, c, color)) { finish(color); return true; }
      if (boardFull()) { finish(0); return true; }
      return false;
    }

    function finish(color) {
      over = true; thinking = false;
      clearTimeout(aiTimer);
      endZoom();
      undoBtn.disabled = true;
      var msg, sub;
      if (color === human) { msg = '你赢了！'; sub = '五子连珠，漂亮'; }
      else if (color === other(human)) { msg = '电脑获胜'; sub = '再来一局扳回来'; }
      else { msg = '平局'; sub = '棋盘已满，旗鼓相当'; }
      overTitle.textContent = msg;
      overSub.textContent = sub;
      paintStatus(msg, true);
      overEl.hidden = false;
      overEl.classList.remove('in');
      void overEl.offsetWidth;
      overEl.classList.add('in');
      save();
    }

    function aiTurn() {
      thinking = true;
      paintStatus('电脑思考中…', false);
      aiTimer = setTimeout(function () {
        if (over) { thinking = false; return; }
        var mv = aiMove();
        if (!mv) { thinking = false; return; }
        var done = place(mv[0], mv[1], other(human));
        if (!done) {
          turn = human; thinking = false;
          paintStatus('轮到你', false);
          save();
        }
      }, (LEVELS[level] || LEVELS.normal).think);
    }

    function onPoint(r, c) {
      if (over || thinking || turn !== human || board[r][c] !== EMPTY) return;
      // 放大期间：点放大棋盘上任意空交叉点即落子，落子后自动恢复整盘
      if (zoom) {
        endZoom();
        var done = place(r, c, human);
        if (!done) { turn = other(human); paintStatus('轮到你', false); save(); aiTurn(); }
        return;
      }
      // 第一下只负责放大定位，不落子
      startZoom(r, c);
    }

    // 点空白处 / 点「取消」：放弃本次选点，恢复整盘
    function cancelZoom() {
      if (!zoom) return;
      endZoom();
      if (!over && !thinking && turn === human) paintStatus('轮到你', false);
    }

    function newGame(keepHuman) {
      clearTimeout(aiTimer);
      endZoom();
      board = emptyBoard(); history = []; over = false; thinking = false;
      if (typeof keepHuman === 'number') human = keepHuman;
      turn = BLACK; // 黑先
      repaint(null);
      overEl.hidden = true; overEl.classList.remove('in');
      paintStatus(turn === human ? '轮到你（黑先）' : '电脑先手', false);
      undoBtn.disabled = true;
      save();
      if (turn !== human) aiTurn();
    }

    function doUndo() {
      if (thinking || over) return;
      endZoom();
      // 悔棋：回退到玩家上一次落子之前（撤掉电脑应手 + 玩家一手）
      var steps = 0;
      while (history.length && steps < 2) { history.pop(); steps++; }
      board = emptyBoard();
      history.forEach(function (h) { board[h.r][h.c] = h.color; });
      var last = history.length ? history[history.length - 1] : null;
      repaint(last);
      turn = human;
      overEl.hidden = true; overEl.classList.remove('in');
      paintStatus('轮到你', false);
      undoBtn.disabled = history.length === 0;
      save();
    }

    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (raw && validBoard(raw.board)) {
        board = raw.board.map(function (row) { return row.slice(); });
        history = Array.isArray(raw.history) ? raw.history.filter(function (h) {
          return h && Number.isInteger(h.r) && Number.isInteger(h.c) && h.r >= 0 && h.r < N && h.c >= 0 && h.c < N && (h.color === BLACK || h.color === WHITE);
        }) : [];
        human = raw.human === WHITE ? WHITE : BLACK;
        turn = raw.turn === WHITE ? WHITE : BLACK;
        over = !!raw.over;
        level = LEVELS[raw.level] ? raw.level : 'normal';
        paintLevel();
        var last = history.length ? history[history.length - 1] : null;
        repaint(last);
        undoBtn.disabled = history.length === 0 || over;
        if (over) {
          // 续玩已结束局面：按最后落子还原结果文案
          var resultColor = last && winAt(last.r, last.c, last.color) ? last.color : (boardFull() ? 0 : other(human));
          finish(resultColor);
        } else if (turn !== human) {
          paintStatus('电脑思考中…', false); aiTurn();
        } else {
          paintStatus('轮到你', false);
        }
      } else {
        newGame(BLACK);
      }
    }

    // 点交叉点：第一下放大定位，放大后再点即落子
    boardEl.addEventListener('click', function (e) {
      var pt = e.target.closest('.gm-point');
      if (!pt) return;
      onPoint(+pt.getAttribute('data-r'), +pt.getAttribute('data-c'));
    });
    cancelBtn.addEventListener('click', function (e) { e.stopPropagation(); cancelZoom(); });
    // 放大期间点棋盘以外的任意空白处也自动恢复（不拦按钮，按钮各自逻辑里也会收起放大）
    document.addEventListener('click', function (e) {
      if (!zoom) return;
      var t = e.target;
      if (boardEl.contains(t) || cancelBtn.contains(t)) return;
      cancelZoom();
    });

    el.querySelector('.gm-new').addEventListener('click', function () { newGame(); });
    el.querySelector('.g-again').addEventListener('click', function () { newGame(); });
    swapBtn.addEventListener('click', function () { newGame(other(human)); });
    undoBtn.addEventListener('click', doUndo);
    for (var li = 0; li < levelBtns.length; li++) {
      (function (btn) { btn.addEventListener('click', function () { setLevel(btn.getAttribute('data-lv')); }); })(levelBtns[li]);
    }
    paintLevel();
    measure();
    boot();
  }

  function catchcatScr() {
    var rows = '';
    for (var y = 0; y < 9; y++) {
      rows += '<div class="cc-row' + (y % 2 ? ' odd' : '') + '">';
      for (var x = 0; x < 9; x++) rows += '<button type="button" class="cc-cell" data-x="' + x + '" data-y="' + y + '" aria-label="格子 ' + (x + 1) + ',' + (y + 1) + '"></button>';
      rows += '</div>';
    }
    var lv = '', names = ['简单', '普通', '困难', '地狱'];
    for (var i = 0; i < names.length; i++) lv += '<button type="button" class="cc-lv" data-lv="' + i + '">' + names[i] + '</button>';
    return '<div class="scr catchcat" id="scr-gcatchcat">' + nav('主屏', '围住小猫') +
      '<div class="scr-body cc-body">' +
        '<div class="g-app cc-app">' +
          '<div class="cc-top">' +
            '<span class="cc-stats">' +
              '<span class="cc-pill">步数 <b class="cc-step-n">0</b></span>' +
              '<span class="cc-pill">障碍 <b class="cc-blocks-n">10</b></span>' +
            '</span>' +
            '<span class="cc-level" role="group" aria-label="难度">' + lv + '</span>' +
          '</div>' +
          '<div class="cc-meta"><span class="cc-hint">别让它跑到边缘～</span><span class="cc-size">9 × 9</span></div>' +
          '<div class="cc-board-wrap">' +
            '<div class="cc-board">' + rows +
              '<div class="cc-cat" hidden><div class="cc-cat-in">' +
                '<svg class="cc-cat-svg" viewBox="0 0 64 64" aria-hidden="true">' +
                  '<g fill="#161a24">' +
                    '<path class="cc-tail" d="M39 52 C48 53 52 47 51 39 C50 33 46 29 48 23" fill="none" stroke="#161a24" stroke-width="5.5" stroke-linecap="round"/>' +
                    '<path d="M32 28 C40 30 44 39 43 47 C42 55 37 59 30 59 C23 59 18 55 18 47 C18 39 23 31 32 28 Z"/>' +
                    '<ellipse cx="28" cy="21" rx="11.5" ry="10"/>' +
                    '<path d="M18 16 L16.5 4.5 L27 12.5 Z"/>' +
                    '<path d="M38 16 L41.5 4.5 L31 12.5 Z"/>' +
                  '</g>' +
                '</svg>' +
              '</div></div>' +
            '</div>' +
            '<div class="cc-over g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
            '</div></div>' +
          '</div>' +
          '<div class="g-bar cc-bar"><button type="button" class="g-btn g-new cc-new">新游戏</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initCatchcat() {
    var el = document.getElementById('scr-gcatchcat');
    if (!el || el.__ccInited) return;
    el.__ccInited = true;

    // 玩法与 os/catchcat.js 一致：错位六边形点阵（odd-r）；手机端为便于手指直接点按，
    // 盘面由电脑版 11×11 缩为 9×9（少一圈），格径由 21~27px 放大到 26~36px，点一下就落路障
    var KEY = 'xz.catchcat.ios.v2';
    var N = 9, INF = 1e9;
    var DIR_EVEN = [[-1, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
    var DIR_ODD = [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]];
    // 初始障碍按面积等比缩放（11×11 的 12/10/7/5 → 9×9 的 8/7/5/3）
    var DIFFS = [
      { key: 'easy', name: '简单', blocks: 8, mode: 'random' },
      { key: 'normal', name: '普通', blocks: 7, mode: 'goal' },
      { key: 'hard', name: '困难', blocks: 5, mode: 'goal+' },
      { key: 'hell', name: '地狱', blocks: 3, mode: 'hell' }
    ];
    var WIN_LINES = [
      '你把小猫围住了：逃生路径归零。',
      '漂亮！这波是六边形围捕。',
      '小猫：我不服，但我确实没路了。',
      '胜利！你成功把它逼进了死胡同。'
    ];
    var LOSE_LINES = [
      '它跑到边缘了：溜之大吉。',
      '小猫：拜拜了您嘞～',
      '失败！下一把从卡口下手，别只围外围。',
      '你差一点点：它钻了最短路的空子。'
    ];

    var app = el.querySelector('.cc-app');
    var wrapEl = el.querySelector('.cc-board-wrap');
    var boardEl = el.querySelector('.cc-board');
    var catEl = el.querySelector('.cc-cat');
    var catInner = el.querySelector('.cc-cat-in');
    var stepN = el.querySelector('.cc-step-n');
    var blocksN = el.querySelector('.cc-blocks-n');
    var hintEl = el.querySelector('.cc-hint');
    var overlay = el.querySelector('.cc-over');
    var overTitle = el.querySelector('.cc-over .g-over-title');
    var overSub = el.querySelector('.cc-over .g-over-sub');
    var lvBtns = el.querySelectorAll('.cc-lv');
    var newBtn = el.querySelector('.cc-new');
    var againBtn = el.querySelector('.cc-over .g-again');

    var cells = [];
    for (var cy = 0; cy < N; cy++) cells.push([]);
    var cellBtns = el.querySelectorAll('.cc-cell');
    for (var ci = 0; ci < cellBtns.length; ci++) {
      var cb = cellBtns[ci];
      cells[+cb.getAttribute('data-y')][+cb.getAttribute('data-x')] = cb;
    }

    // ===== 状态 =====
    var state = null;
    var cat = { x: 5, y: 5 };
    var steps = 0, gameOver = false, won = false;
    var diffIndex = 1;
    var initialBlocks = DIFFS[diffIndex].blocks;
    var prevCat = null, lastDir = null;
    var visits = null, recent = [], goal = null;
    var dpCache = {}, dpCacheCount = 0;
    var evalCache = {}, evalCacheCount = 0;
    var searchDeadline = 0;

    // 棋盘自适应：9 行点阵 + 奇数行右移半格。0.12 的间距比让圆点挨得更紧、格径更大；
    // 关键：gap 取整后实际总宽 = s*(N+0.5) + gap*(N-0.5)，必须按实际宽高校验，
    // 并给四周留 4px 余量（圆点投影约 3px），否则在 390 等宽度下最外圈会被 wrap 圆角裁掉
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var r = 0.12, M = 4;
      var s = Math.floor(Math.min(w / (N + 0.5 + (N - 1) * r), h / (N + (N - 1) * r)));
      if (s > 46) s = 46;
      if (s < 16) s = 16;
      var gap = 2;
      for (;;) {
        gap = Math.max(2, Math.round(s * r));
        var bw = s * (N + 0.5) + gap * (N - 0.5);
        var bh = s * N + gap * (N - 1);
        if (s <= 16 || (bw <= w - 2 * M && bh <= h - 2 * M)) break;
        s--;
      }
      app.style.setProperty('--cc-size', s + 'px');
      app.style.setProperty('--cc-gap', gap + 'px');
      if (state && cat) placeCat(false);
    }
    function baseHint() {
      if (gameOver) return won ? '你赢了：小猫被围住啦。' : '你输了：小猫跑到边缘了。';
      return '别让它跑到边缘～';
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);
    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; measure(); if (state && cat) placeCat(false); }
        else if (!isOpen) { wasOpen = false; }
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    function makeGrid(v) {
      var out = [];
      for (var y = 0; y < N; y++) { var row = []; for (var x = 0; x < N; x++) row.push(v); out.push(row); }
      return out;
    }
    function inBounds(x, y) { return x >= 0 && x < N && y >= 0 && y < N; }
    function neighbors(x, y) {
      var dirs = (y % 2 === 1) ? DIR_ODD : DIR_EVEN;
      var res = [];
      for (var i = 0; i < dirs.length; i++) {
        var nx = x + dirs[i][0], ny = y + dirs[i][1];
        if (inBounds(nx, ny)) res.push([nx, ny]);
      }
      return res;
    }
    function isEdge(x, y) { return x === 0 || y === 0 || x === N - 1 || y === N - 1; }
    function isFreeIn(st, x, y) { return st[y][x] !== 1; }

    function stateKey(st) {
      var s = '';
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) s += st[y][x];
      return s;
    }
    function pushRecent(x, y) {
      recent.unshift({ x: x, y: y });
      if (recent.length > 10) recent.pop();
    }
    function inRecent(x, y) {
      for (var i = 0; i < recent.length; i++) if (recent[i].x === x && recent[i].y === y) return true;
      return false;
    }
    function momentumBonus(cx, cy, nx, ny) {
      if (!lastDir) return 0;
      var dx = nx - cx, dy = ny - cy;
      return (dx === lastDir.dx && dy === lastDir.dy) ? 140 : 0;
    }

    // 从所有空的边缘格出发 BFS：每个格子到边缘的最短距离 + 最短路径条数
    function computeDistAndPathsToEdge(st) {
      var key = stateKey(st);
      var cached = dpCache[key];
      if (cached) return cached;

      var dist = makeGrid(INF), paths = makeGrid(0), q = [];
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        if (!isEdge(x, y)) continue;
        if (!isFreeIn(st, x, y)) continue;
        dist[y][x] = 0;
        q.push([x, y]);
      }
      var qi = 0;
      while (qi < q.length) {
        var cx = q[qi][0], cy = q[qi][1]; qi++;
        var d = dist[cy][cx];
        var ns = neighbors(cx, cy);
        for (var i = 0; i < ns.length; i++) {
          var nx = ns[i][0], ny = ns[i][1];
          if (!isFreeIn(st, nx, ny)) continue;
          if (dist[ny][nx] > d + 1) { dist[ny][nx] = d + 1; q.push([nx, ny]); }
        }
      }

      var cellsByDist = [];
      for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) {
        if (dist[yy][xx] < INF) cellsByDist.push([xx, yy, dist[yy][xx]]);
      }
      cellsByDist.sort(function (a, b) { return a[2] - b[2]; });
      var CAP = 1000000;
      for (var k = 0; k < cellsByDist.length; k++) {
        var px = cellsByDist[k][0], py = cellsByDist[k][1], pd = cellsByDist[k][2];
        if (pd === 0) { paths[py][px] = 1; continue; }
        var sum = 0, pns = neighbors(px, py);
        for (var j = 0; j < pns.length; j++) {
          var qx = pns[j][0], qy = pns[j][1];
          if (dist[qy][qx] === pd - 1) {
            sum += paths[qy][qx];
            if (sum > CAP) { sum = CAP; break; }
          }
        }
        paths[py][px] = sum;
      }

      var out = { dist: dist, paths: paths };
      dpCache[key] = out;
      dpCacheCount++;
      if (dpCacheCount > 4000) { dpCache = {}; dpCacheCount = 0; }
      return out;
    }
    function catCannotReachEdge() {
      var dp = computeDistAndPathsToEdge(state);
      return dp.dist[cat.y][cat.x] >= INF;
    }

    function areaAndReachableEdges(st, sx, sy) {
      if (!isFreeIn(st, sx, sy)) return { area: 0, edges: 0 };
      var seen = makeGrid(false), q = [[sx, sy]], qi = 0, area = 0, edges = 0;
      seen[sy][sx] = true;
      while (qi < q.length) {
        var x = q[qi][0], y = q[qi][1]; qi++;
        area++;
        if (isEdge(x, y)) edges++;
        var ns = neighbors(x, y);
        for (var i = 0; i < ns.length; i++) {
          var nx = ns[i][0], ny = ns[i][1];
          if (!isFreeIn(st, nx, ny) || seen[ny][nx]) continue;
          seen[ny][nx] = true;
          q.push([nx, ny]);
        }
      }
      return { area: area, edges: edges };
    }
    function freeDegree(st, x, y) {
      var c = 0, ns = neighbors(x, y);
      for (var i = 0; i < ns.length; i++) if (isFreeIn(st, ns[i][0], ns[i][1])) c++;
      return c;
    }
    function bfsFromCatCountPaths(st, sx, sy) {
      var dist = makeGrid(INF), paths = makeGrid(0);
      dist[sy][sx] = 0; paths[sy][sx] = 1;
      var q = [[sx, sy]], qi = 0, CAP = 1000000;
      while (qi < q.length) {
        var x = q[qi][0], y = q[qi][1]; qi++;
        var d = dist[y][x];
        var ns = neighbors(x, y);
        for (var i = 0; i < ns.length; i++) {
          var nx = ns[i][0], ny = ns[i][1];
          if (!isFreeIn(st, nx, ny)) continue;
          if (dist[ny][nx] > d + 1) {
            dist[ny][nx] = d + 1; paths[ny][nx] = paths[y][x]; q.push([nx, ny]);
          } else if (dist[ny][nx] === d + 1) {
            paths[ny][nx] = Math.min(CAP, paths[ny][nx] + paths[y][x]);
          }
        }
      }
      return { dist: dist, paths: paths };
    }
    function bfsFromGoal(st, gx, gy) {
      var dist = makeGrid(INF);
      if (!isFreeIn(st, gx, gy)) return dist;
      dist[gy][gx] = 0;
      var q = [[gx, gy]], qi = 0;
      while (qi < q.length) {
        var x = q[qi][0], y = q[qi][1]; qi++;
        var d = dist[y][x];
        var ns = neighbors(x, y);
        for (var i = 0; i < ns.length; i++) {
          var nx = ns[i][0], ny = ns[i][1];
          if (!isFreeIn(st, nx, ny)) continue;
          if (dist[ny][nx] > d + 1) { dist[ny][nx] = d + 1; q.push([nx, ny]); }
        }
      }
      return dist;
    }

    // 评估落点的「逃生分」：离边缘近、通路多、可达边缘多更好；回头路/常走的点扣分
    function evalBase(st, x, y) {
      if (!isFreeIn(st, x, y)) return -1e12;
      if (isEdge(x, y)) return 1e12;
      var key = stateKey(st) + '|' + x + ',' + y;
      var cached = evalCache[key];
      if (cached !== undefined) return cached;
      var dp = computeDistAndPathsToEdge(st);
      var d = dp.dist[y][x];
      if (d >= INF) { evalCache[key] = -1e12; return -1e12; }
      var p = dp.paths[y][x], deg = freeDegree(st, x, y), ae = areaAndReachableEdges(st, x, y);
      var s = 90000 - d * 1600 + Math.log(1 + p) * 1200 + deg * 260 + ae.area * 16 + Math.log(1 + ae.edges) * 2200 + ae.edges * 35;
      evalCache[key] = s;
      evalCacheCount++;
      if (evalCacheCount > 8000) { evalCache = {}; evalCacheCount = 0; }
      return s;
    }
    function evalPos(st, x, y) {
      var s = evalBase(st, x, y);
      if (s <= -1e11 || s >= 1e11) return s;
      if (prevCat && x === prevCat.x && y === prevCat.y) s -= 180;
      if (inRecent(x, y)) s -= 120;
      if (visits) s -= (visits[y][x] || 0) * 35;
      return s;
    }

    // 目标出口：最近的边缘里选通路最多的，goal 有黏性避免来回摇摆
    function pickBestGoal(st, cx, cy) {
      var bc = bfsFromCatCountPaths(st, cx, cy);
      var dist = bc.dist, paths = bc.paths, bestExitDist = INF;
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        if (!isEdge(x, y)) continue;
        bestExitDist = Math.min(bestExitDist, dist[y][x]);
      }
      if (bestExitDist >= INF) return { goal: null, bestDist: bestExitDist };
      var best = null;
      for (var y2 = 0; y2 < N; y2++) for (var x2 = 0; x2 < N; x2++) {
        if (!isEdge(x2, y2)) continue;
        if (dist[y2][x2] !== bestExitDist) continue;
        var sc = paths[y2][x2] * 100000 + (y2 * -100) + (x2 * -1);
        if (!best || sc > best.sc) best = { x: x2, y: y2, sc: sc };
      }
      return { goal: best ? { x: best.x, y: best.y } : null, bestDist: bestExitDist };
    }
    function ensureGoal(st, cx, cy) {
      var picked = pickBestGoal(st, cx, cy);
      if (!goal) { goal = picked.goal; return; }
      var dg = bfsFromGoal(st, goal.x, goal.y);
      var distToCur = dg[cy][cx];
      if (distToCur >= INF) { goal = picked.goal; return; }
      if (picked.bestDist < INF && distToCur > picked.bestDist + 3) goal = picked.goal;
    }
    function stepTowardGoal(st, cx, cy, stronger) {
      if (!goal) return null;
      var dg = bfsFromGoal(st, goal.x, goal.y);
      var curD = dg[cy][cx];
      if (curD >= INF) return null;
      var want = curD - 1, best = null, ns = neighbors(cx, cy);
      for (var i = 0; i < ns.length; i++) {
        var nx = ns[i][0], ny = ns[i][1];
        if (!isFreeIn(st, nx, ny)) continue;
        if (dg[ny][nx] !== want) continue;
        var score = evalPos(st, nx, ny) + momentumBonus(cx, cy, nx, ny);
        if (!stronger) score += 80;
        var tie = -(ny * 100 + nx);
        if (!best || score > best.score || (score === best.score && tie > best.tie)) best = { x: nx, y: ny, score: score, tie: tie };
      }
      if (best) return [best.x, best.y];
      var fb = null;
      for (var j = 0; j < ns.length; j++) {
        var mx = ns[j][0], my = ns[j][1];
        if (!isFreeIn(st, mx, my)) continue;
        var sc = evalPos(st, mx, my) + momentumBonus(cx, cy, mx, my);
        var tie2 = -(my * 100 + mx);
        if (!fb || sc > fb.score || (sc === fb.score && tie2 > fb.tie)) fb = { x: mx, y: my, score: sc, tie: tie2 };
      }
      return fb ? [fb.x, fb.y] : null;
    }

    // ===== 地狱模式：迭代加深 + alpha-beta =====
    function genCatMoves(st, cx, cy) {
      var moves = [], ns = neighbors(cx, cy);
      for (var i = 0; i < ns.length; i++) if (isFreeIn(st, ns[i][0], ns[i][1])) moves.push([ns[i][0], ns[i][1]]);
      moves.sort(function (a, b) {
        var sb = evalPos(st, b[0], b[1]) + momentumBonus(cx, cy, b[0], b[1]);
        var sa = evalPos(st, a[0], a[1]) + momentumBonus(cx, cy, a[0], a[1]);
        return sb - sa;
      });
      return moves;
    }
    function terminalScore(st, cx, cy) {
      if (isEdge(cx, cy)) return 1e12;
      var ns = neighbors(cx, cy), any = false;
      for (var i = 0; i < ns.length; i++) if (isFreeIn(st, ns[i][0], ns[i][1])) { any = true; break; }
      if (!any) return -1e12;
      var dp = computeDistAndPathsToEdge(st);
      if (dp.dist[cy][cx] >= INF) return -1e12;
      return null;
    }
    function candidateBlocksForPlayer(st, cx, cy) {
      var bc = bfsFromCatCountPaths(st, cx, cy);
      var distC = bc.dist;
      var dpE = computeDistAndPathsToEdge(st);
      var distE = dpE.dist, pathsE = dpE.paths;
      var minExit = INF;
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        if (!isEdge(x, y)) continue;
        if (distC[y][x] < minExit) minExit = distC[y][x];
      }
      var picked = {};
      function add(px, py, score) {
        if (!inBounds(px, py) || !isFreeIn(st, px, py)) return;
        if (px === cx && py === cy) return;
        var k = px + ',' + py;
        if (!picked[k] || score > picked[k].score) picked[k] = { x: px, y: py, score: score };
      }
      if (minExit < INF) {
        for (var y2 = 0; y2 < N; y2++) for (var x2 = 0; x2 < N; x2++) {
          if (!isFreeIn(st, x2, y2)) continue;
          if (distC[y2][x2] >= INF || distE[y2][x2] >= INF) continue;
          if (distC[y2][x2] + distE[y2][x2] === minExit) {
            var sc = 5200 + Math.log(1 + pathsE[y2][x2]) * 260 - distC[y2][x2] * 50;
            add(x2, y2, sc);
            var ns = neighbors(x2, y2);
            for (var q = 0; q < ns.length; q++) add(ns[q][0], ns[q][1], sc - 220);
          }
        }
      }
      var R = 4, seen = makeGrid(false), qq = [[cx, cy, 0]], qi = 0;
      seen[cy][cx] = true;
      while (qi < qq.length) {
        var xx = qq[qi][0], yy = qq[qi][1], step = qq[qi][2]; qi++;
        if (!(xx === cx && yy === cy) && isFreeIn(st, xx, yy) && distE[yy][xx] < INF) {
          add(xx, yy, 3600 - step * 240 - distE[yy][xx] * 150 + Math.log(1 + pathsE[yy][xx]) * 280);
        }
        if (step === R) continue;
        var ns2 = neighbors(xx, yy);
        for (var j = 0; j < ns2.length; j++) {
          var nx = ns2[j][0], ny = ns2[j][1];
          if (!isFreeIn(st, nx, ny) || seen[ny][nx]) continue;
          seen[ny][nx] = true;
          qq.push([nx, ny, step + 1]);
        }
      }
      var glob = [];
      for (var y3 = 0; y3 < N; y3++) for (var x3 = 0; x3 < N; x3++) {
        if (!isFreeIn(st, x3, y3)) continue;
        if (x3 === cx && y3 === cy) continue;
        if (distE[y3][x3] >= INF) continue;
        glob.push({ x: x3, y: y3, score: 1800 - distE[y3][x3] * 80 - (distC[y3][x3] < INF ? distC[y3][x3] * 30 : 0) + Math.log(1 + pathsE[y3][x3]) * 160 });
      }
      glob.sort(function (a, b) { return b.score - a.score; });
      for (var gi = 0; gi < glob.length && gi < 16; gi++) add(glob[gi].x, glob[gi].y, glob[gi].score);
      var list = [];
      for (var pk in picked) list.push(picked[pk]);
      list.sort(function (a, b) { return b.score - a.score; });
      return list.slice(0, 22);
    }
    function maxNode(st, cx, cy, depth, alpha, beta) {
      if (performance.now() > searchDeadline) return evalPos(st, cx, cy);
      var term = terminalScore(st, cx, cy);
      if (term !== null) return term;
      if (depth === 0) return evalPos(st, cx, cy);
      var moves = genCatMoves(st, cx, cy), best = -1e18;
      for (var i = 0; i < moves.length; i++) {
        var nx = moves[i][0], ny = moves[i][1];
        st[cy][cx] = 0; st[ny][nx] = 2;
        var saved = prevCat; prevCat = { x: cx, y: cy };
        var val = minNode(st, nx, ny, depth - 1, alpha, beta);
        prevCat = saved;
        st[ny][nx] = 0; st[cy][cx] = 2;
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }
    function minNode(st, cx, cy, depth, alpha, beta) {
      if (performance.now() > searchDeadline) return evalPos(st, cx, cy);
      var term = terminalScore(st, cx, cy);
      if (term !== null) return term;
      if (depth === 0) return evalPos(st, cx, cy);
      var blocks = candidateBlocksForPlayer(st, cx, cy);
      if (!blocks.length) return evalPos(st, cx, cy);
      blocks.sort(function (a, b) {
        st[a.y][a.x] = 1; var va = evalPos(st, cx, cy); st[a.y][a.x] = 0;
        st[b.y][b.x] = 1; var vb = evalPos(st, cx, cy); st[b.y][b.x] = 0;
        return va - vb;
      });
      var best = 1e18;
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        st[b.y][b.x] = 1;
        var val = maxNode(st, cx, cy, depth - 1, alpha, beta);
        st[b.y][b.x] = 0;
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (alpha >= beta) break;
      }
      return best;
    }
    function chooseMoveHell(st, cx, cy) {
      ensureGoal(st, cx, cy);
      searchDeadline = performance.now() + 110;
      var moves = genCatMoves(st, cx, cy);
      if (!moves.length) return null;
      for (var i = 0; i < moves.length; i++) if (isEdge(moves[i][0], moves[i][1])) return moves[i];
      var bestMove = moves[0], bestVal = -1e18;
      for (var depth = 3; depth <= 7; depth += 2) {
        if (performance.now() > searchDeadline) break;
        var localBestMove = bestMove, localBestVal = -1e18;
        for (var j = 0; j < moves.length; j++) {
          if (performance.now() > searchDeadline) break;
          var nx = moves[j][0], ny = moves[j][1];
          st[cy][cx] = 0; st[ny][nx] = 2;
          var saved = prevCat; prevCat = { x: cx, y: cy };
          var val = minNode(st, nx, ny, depth - 1, -1e18, 1e18);
          prevCat = saved;
          st[ny][nx] = 0; st[cy][cx] = 2;
          var tie = momentumBonus(cx, cy, nx, ny);
          if (goal) {
            var dg = bfsFromGoal(st, goal.x, goal.y);
            tie -= ((dg[ny][nx] || 0) * 2);
          }
          if (val > localBestVal || (val === localBestVal && tie > 0)) {
            localBestVal = val; localBestMove = [nx, ny];
          }
        }
        bestMove = localBestMove; bestVal = localBestVal;
      }
      return bestMove;
    }
    function chooseMove(st, cx, cy, mode) {
      if (mode === 'random') {
        var opts = [], ns = neighbors(cx, cy);
        for (var i = 0; i < ns.length; i++) if (isFreeIn(st, ns[i][0], ns[i][1])) opts.push(ns[i]);
        if (!opts.length) return null;
        return opts[(Math.random() * opts.length) | 0];
      }
      if (mode === 'hell') return chooseMoveHell(st, cx, cy);
      ensureGoal(st, cx, cy);
      return stepTowardGoal(st, cx, cy, mode === 'goal+');
    }

    // ===== 渲染 =====
    function updateCell(x, y) {
      var c = cells[y][x];
      c.className = state[y][x] === 1 ? 'cc-cell blocked' : 'cc-cell';
    }
    function setState(x, y, v) {
      state[y][x] = v;
      updateCell(x, y);
    }
    function renderAll() {
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) updateCell(x, y);
    }
    function placeCat(animate, dx) {
      var ce = cells[cat.y][cat.x];
      catEl.hidden = false;
      var tx = 'translate(' + ce.offsetLeft + 'px,' + ce.offsetTop + 'px)';
      if (!animate) {
        catEl.style.transition = 'none';
        catEl.style.transform = tx;
        void catEl.offsetWidth;
        catEl.style.transition = '';
      } else {
        catEl.style.transform = tx;
        if (dx < 0) catInner.classList.add('cc-flip');
        else if (dx > 0) catInner.classList.remove('cc-flip');
        catEl.classList.remove('hop');
        void catEl.offsetWidth;
        catEl.classList.add('hop');
      }
    }

    // ===== 流程 =====
    function randomBlock() {
      var cands = [];
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        if (x === cat.x && y === cat.y) continue;
        cands.push([x, y]);
      }
      for (var i = cands.length - 1; i > 0; i--) {
        var j = (Math.random() * (i + 1)) | 0;
        var t = cands[i]; cands[i] = cands[j]; cands[j] = t;
      }
      var placed = 0;
      for (var k = 0; k < cands.length && placed < initialBlocks; k++) {
        var px = cands[k][0], py = cands[k][1];
        if (state[py][px] === 0) { state[py][px] = 1; placed++; }
      }
    }
    function paintLevels() {
      for (var i = 0; i < lvBtns.length; i++) {
        lvBtns[i].classList.toggle('on', +lvBtns[i].getAttribute('data-lv') === diffIndex);
      }
    }
    function hideOverlay() {
      overlay.hidden = true;
      overlay.classList.remove('in');
    }
    function showOver(win) {
      var arr = win ? WIN_LINES : LOSE_LINES;
      overTitle.textContent = win ? '胜利！' : '失败！';
      overSub.textContent = arr[(Math.random() * arr.length) | 0] + '\n共 ' + steps + ' 步';
      overlay.hidden = false;
      overlay.classList.remove('in');
      void overlay.offsetWidth;
      overlay.classList.add('in');
    }
    function endGame(win) {
      gameOver = true; won = win;
      hintEl.textContent = baseHint();
      showOver(win);
      save();
    }

    function newGame() {
      hideOverlay();
      gameOver = false; won = false;
      steps = 0;
      stepN.textContent = '0';
      initialBlocks = DIFFS[diffIndex].blocks;
      blocksN.textContent = initialBlocks;
      hintEl.textContent = baseHint();
      cat = { x: Math.floor(N / 2), y: Math.floor(N / 2) };
      prevCat = null; lastDir = null;
      visits = makeGrid(0);
      visits[cat.y][cat.x] = 1;
      recent = [];
      pushRecent(cat.x, cat.y);
      goal = null;
      dpCache = {}; dpCacheCount = 0;
      evalCache = {}; evalCacheCount = 0;

      for (var attempt = 0; attempt < 140; attempt++) {
        state = makeGrid(0);
        state[cat.y][cat.x] = 2;
        randomBlock();
        var dp = computeDistAndPathsToEdge(state);
        if (dp.dist[cat.y][cat.x] > 0 && dp.dist[cat.y][cat.x] < INF) break;
      }
      renderAll();
      catInner.classList.remove('cc-flip');
      catEl.classList.remove('hop');
      placeCat(false);
      ensureGoal(state, cat.x, cat.y);
      save();
    }

    function catMove() {
      var mode = DIFFS[diffIndex].mode;
      if (catCannotReachEdge()) { endGame(true); return; }
      if (isEdge(cat.x, cat.y)) { endGame(false); return; }
      var mv = chooseMove(state, cat.x, cat.y, mode);
      if (!mv) { endGame(true); return; }
      var old = { x: cat.x, y: cat.y };
      var nx = mv[0], ny = mv[1];
      setState(cat.x, cat.y, 0);
      cat.x = nx; cat.y = ny;
      setState(cat.x, cat.y, 2);
      prevCat = old;
      lastDir = { dx: cat.x - old.x, dy: cat.y - old.y };
      visits[cat.y][cat.x] = (visits[cat.y][cat.x] || 0) + 1;
      pushRecent(cat.x, cat.y);
      placeCat(true, lastDir.dx);
      if (isEdge(cat.x, cat.y)) { endGame(false); return; }
      if (catCannotReachEdge()) { endGame(true); return; }
    }

    function onCellClick(btn) {
      if (gameOver) return;
      var x = +btn.getAttribute('data-x'), y = +btn.getAttribute('data-y');
      if (state[y][x] !== 0) return;
      // 格子已放大到直接手戳：点一下立即放路障，不再放大/回弹
      setState(x, y, 1);
      steps++;
      stepN.textContent = steps;
      if (catCannotReachEdge()) { endGame(true); return; }
      catMove();
      save();
    }

    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          d: diffIndex, g: state, c: { x: cat.x, y: cat.y }, s: steps, o: gameOver, w: won
        }));
      } catch (e) {}
    }
    function validSaved(raw) {
      if (!raw || !Array.isArray(raw.g) || raw.g.length !== N) return false;
      for (var y = 0; y < N; y++) {
        if (!Array.isArray(raw.g[y]) || raw.g[y].length !== N) return false;
        for (var x = 0; x < N; x++) {
          var v = raw.g[y][x];
          if (v !== 0 && v !== 1 && v !== 2) return false;
        }
      }
      if (!raw.c || !inBounds(raw.c.x, raw.c.y)) return false;
      return true;
    }
    function boot() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (validSaved(raw)) {
        diffIndex = (raw.d >= 0 && raw.d < DIFFS.length) ? raw.d : 1;
        paintLevels();
        state = raw.g.map(function (row) { return row.slice(); });
        cat = { x: raw.c.x, y: raw.c.y };
        steps = Number.isInteger(raw.s) && raw.s >= 0 ? raw.s : 0;
        stepN.textContent = steps;
        initialBlocks = DIFFS[diffIndex].blocks;
        blocksN.textContent = initialBlocks;
        gameOver = !!raw.o; won = !!raw.w;
        visits = makeGrid(0);
        visits[cat.y][cat.x] = 1;
        recent = [];
        pushRecent(cat.x, cat.y);
        renderAll();
        catInner.classList.remove('cc-flip');
        placeCat(false);
        if (gameOver) {
          hintEl.textContent = baseHint();
          showOver(won);
        } else {
          hintEl.textContent = baseHint();
        }
      } else {
        newGame();
      }
    }

    boardEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.cc-cell');
      if (!btn) return;
      onCellClick(btn);
    });
    newBtn.addEventListener('click', function () { newGame(); });
    againBtn.addEventListener('click', function () { newGame(); });
    for (var li = 0; li < lvBtns.length; li++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          diffIndex = +btn.getAttribute('data-lv');
          paintLevels();
          newGame();
        });
      })(lvBtns[li]);
    }

    paintLevels();
    measure();
    boot();
    if (state && cat) placeCat(false);
  }

  /* ---------- 数独（对齐 os/sudoku.js） ---------- */
  function sudokuScr() {
    var cells = '';
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        var cls = 'sd-cell';
        if (c === 2 || c === 5) cls += ' br';
        if (r === 2 || r === 5) cls += ' bb';
        if (c === 8) cls += ' er';
        if (r === 8) cls += ' eb';
        cells += '<button type="button" class="' + cls + '" data-i="' + (r * 9 + c) + '" aria-label="第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列"></button>';
      }
    }
    var pad = '', lv = '', names = [['easy', '简单'], ['normal', '中等'], ['hard', '困难']];
    for (var n = 1; n <= 9; n++) pad += '<button type="button" data-n="' + n + '" aria-label="数字 ' + n + '">' + n + '</button>';
    for (var i = 0; i < names.length; i++) lv += '<button type="button" class="sd-lv' + (names[i][0] === 'normal' ? ' on' : '') + '" data-lv="' + names[i][0] + '">' + names[i][1] + '</button>';
    return '<div class="scr sudoku" id="scr-gsudoku">' + nav('主屏', '数独') +
      '<div class="scr-body sd-body">' +
        '<div class="g-app sd-app">' +
          '<div class="sd-top">' +
            '<span class="sd-pill">用时 <b class="sd-time">00:00</b></span>' +
            '<span class="sd-level" role="group" aria-label="难度">' + lv + '</span>' +
          '</div>' +
          '<div class="sd-meta"><span class="sd-note">点格子，再点下方数字</span><span class="sd-best-wrap">最佳 <b class="sd-best">--:--</b></span></div>' +
          '<div class="sd-board-wrap"><div class="sd-stage">' +
            '<div class="sd-board"><div class="sd-grid">' + cells + '</div></div>' +
            '<div class="sd-over g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title">完成！</h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts"><button type="button" class="g-btn g-again">再来一局</button></div>' +
            '</div></div>' +
          '</div></div>' +
          '<div class="sd-pad">' + pad + '</div>' +
          '<div class="sd-acts">' +
            '<button type="button" class="g-btn sd-btn sd-hint-btn">提示</button>' +
            '<button type="button" class="g-btn sd-btn sd-erase-btn">擦除</button>' +
            '<button type="button" class="g-btn g-new sd-new">新游戏</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initSudoku() {
    var el = document.getElementById('scr-gsudoku');
    if (!el || el.__sdInited) return;
    el.__sdInited = true;

    // 玩法与桌面版一致：9×9 盘面 + 3×3 宫；三档难度（挖洞 40 / 48 / 54，保证唯一解）
    // 手机端：格子直接点选 + 底部大数字键盘填数，冲突实时标红，提示/擦除/计时/最佳成绩/续玩
    var KEY = 'xz.sudoku.ios.v1', BESTKEY = 'xz.sudoku.ios.best';
    var LEVELS = {
      easy: { name: '简单', holes: 40 },
      normal: { name: '中等', holes: 48 },
      hard: { name: '困难', holes: 54 }
    };

    // ---------- 生成与求解（与 os/sudoku.js 同算法） ----------
    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    // 基图案 + 随机置换：换数字、换行带/行、换列栈/列，得到完整合法终盘
    function fullGrid() {
      var g = new Array(81);
      for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) g[r * 9 + c] = (r * 3 + Math.floor(r / 3) + c) % 9 + 1;
      var map = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (var i = 0; i < 81; i++) g[i] = map[g[i] - 1];
      var rows = [];
      shuffle([0, 1, 2]).forEach(function (b) { shuffle([0, 1, 2]).forEach(function (k) { rows.push(b * 3 + k); }); });
      var ng = new Array(81);
      for (var r2 = 0; r2 < 9; r2++) for (var c2 = 0; c2 < 9; c2++) ng[r2 * 9 + c2] = g[rows[r2] * 9 + c2];
      g = ng;
      var cols = [];
      shuffle([0, 1, 2]).forEach(function (s) { shuffle([0, 1, 2]).forEach(function (k) { cols.push(s * 3 + k); }); });
      ng = new Array(81);
      for (var r3 = 0; r3 < 9; r3++) for (var c3 = 0; c3 < 9; c3++) ng[r3 * 9 + c3] = g[r3 * 9 + cols[c3]];
      return ng;
    }
    // 计数解（最多数到 limit 个）：位掩码 + 最少候选优先
    function countSolutions(grid, limit) {
      var g = grid.slice();
      var rows = [0, 0, 0, 0, 0, 0, 0, 0, 0], cols = [0, 0, 0, 0, 0, 0, 0, 0, 0], boxes = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (var i = 0; i < 81; i++) {
        var v = g[i];
        if (v) {
          var r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
          var m = 1 << v;
          rows[r] |= m; cols[c] |= m; boxes[b] |= m;
        }
      }
      var count = 0;
      function rec() {
        if (count >= limit) return;
        var best = -1, bestMask = 0, bestCount = 10;
        for (var i = 0; i < 81; i++) {
          if (g[i]) continue;
          var r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
          var used = rows[r] | cols[c] | boxes[b];
          var mask = 0, cnt = 0;
          for (var vv = 1; vv <= 9; vv++) { if (!(used & (1 << vv))) { mask |= 1 << vv; cnt++; } }
          if (cnt === 0) return;
          if (cnt < bestCount) { bestCount = cnt; best = i; bestMask = mask; if (cnt === 1) break; }
        }
        if (best === -1) { count++; return; }
        var br = (best / 9) | 0, bc = best % 9, bb = ((br / 3) | 0) * 3 + ((bc / 3) | 0);
        for (var v2 = 1; v2 <= 9; v2++) {
          var bit = 1 << v2;
          if (!(bestMask & bit)) continue;
          g[best] = v2; rows[br] |= bit; cols[bc] |= bit; boxes[bb] |= bit;
          rec();
          g[best] = 0; rows[br] &= ~bit; cols[bc] &= ~bit; boxes[bb] &= ~bit;
          if (count >= limit) return;
        }
      }
      rec();
      return count;
    }
    // 随机挖洞：每挖一格都验「仍唯一解」，不唯一就填回
    function makePuzzle(holes) {
      var sol = fullGrid();
      var puz = sol.slice();
      var order = [];
      for (var i = 0; i < 81; i++) order.push(i);
      shuffle(order);
      var removed = 0;
      for (var k = 0; k < order.length && removed < holes; k++) {
        var idx = order[k], back = puz[idx];
        puz[idx] = 0;
        if (countSolutions(puz, 2) !== 1) puz[idx] = back;
        else removed++;
      }
      return { puzzle: puz, solution: sol };
    }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function fmtTime(sec) {
      sec = Math.max(0, Math.floor(sec || 0));
      return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
    }

    // ---------- DOM 引用 ----------
    var app = el.querySelector('.sd-app');
    var wrapEl = el.querySelector('.sd-board-wrap');
    var gridEl = el.querySelector('.sd-grid');
    var cellEls = [].slice.call(el.querySelectorAll('.sd-cell'));
    var baseCls = cellEls.map(function (cd) { return cd.className.replace(/\s+/g, ' ').trim(); });
    var padBtns = [].slice.call(el.querySelectorAll('.sd-pad button'));
    var lvBtns = [].slice.call(el.querySelectorAll('.sd-lv'));
    var timeEl = el.querySelector('.sd-time');
    var bestEl = el.querySelector('.sd-best');
    var noteEl = el.querySelector('.sd-note');
    var overlay = el.querySelector('.sd-over');
    var overSub = el.querySelector('.sd-over .g-over-sub');
    var hintBtn = el.querySelector('.sd-hint-btn');
    var eraseBtn = el.querySelector('.sd-erase-btn');
    var newBtn = el.querySelector('.sd-new');
    var againBtn = el.querySelector('.sd-over .g-again');

    var puzzle = [], solution = [], grid = [];
    var level = 'normal', sel = -1, done = false, elapsed = 0;

    // 棋盘自适应：9×9 方阵，格径取可用宽高的较小者（四周留 4px），范围 22~48px
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var M = 4;
      var s = Math.floor(Math.min((w - 2 * M) / 9, (h - 2 * M) / 9));
      if (s < 22) s = 22;
      if (s > 48) s = 48;
      app.style.setProperty('--sd-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 存储 ----------
    function readBest() {
      try { return JSON.parse(localStorage.getItem(BESTKEY) || '{}') || {}; }
      catch (e) { return {}; }
    }
    function saveBest(b) {
      try { localStorage.setItem(BESTKEY, JSON.stringify(b)); } catch (e) {}
    }
    function save() {
      if (puzzle.length !== 81) return;
      try {
        localStorage.setItem(KEY, JSON.stringify({
          p: puzzle.join(''), s: solution.join(''), g: grid.join(''),
          d: level, t: elapsed, o: done ? 1 : 0
        }));
      } catch (e) {}
    }

    function updateTop() {
      timeEl.textContent = fmtTime(elapsed);
      var b = readBest();
      bestEl.textContent = (typeof b[level] === 'number') ? fmtTime(b[level]) : '--:--';
    }

    // ---------- 冲突与绘制 ----------
    function conflicts() {
      var bad = {};
      for (var r = 0; r < 9; r++) {
        for (var c = 0; c < 9; c++) {
          var i = r * 9 + c, v = grid[i];
          if (!v) continue;
          for (var c2 = 0; c2 < 9; c2++) {
            var j = r * 9 + c2;
            if (c2 !== c && grid[j] === v) { bad[i] = 1; bad[j] = 1; }
          }
          for (var r2 = 0; r2 < 9; r2++) {
            var k = r2 * 9 + c;
            if (r2 !== r && grid[k] === v) { bad[i] = 1; bad[k] = 1; }
          }
          var br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
          for (var a = 0; a < 3; a++) {
            for (var b = 0; b < 3; b++) {
              var m = (br + a) * 9 + bc + b;
              if (m !== i && grid[m] === v) { bad[i] = 1; bad[m] = 1; }
            }
          }
        }
      }
      return bad;
    }
    function updatePad() {
      var cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (var i = 0; i < 81; i++) if (grid[i]) cnt[grid[i]]++;
      for (var p = 0; p < padBtns.length; p++) {
        padBtns[p].classList.toggle('done', cnt[+padBtns[p].getAttribute('data-n')] >= 9);
      }
    }
    function noteText(bad) {
      if (done) return '完成！';
      if (sel < 0) return '点格子，再点下方数字';
      var r = Math.floor(sel / 9), c = sel % 9;
      var t = '第' + (r + 1) + '行 第' + (c + 1) + '列';
      if (puzzle[sel]) return t + ' · 题目给定';
      if (bad && bad[sel]) return t + ' · 有重复';
      return t + ' · 点下方数字填写';
    }
    function paint() {
      var bad = conflicts();
      var selV = sel >= 0 ? grid[sel] : 0;
      var sr = sel >= 0 ? Math.floor(sel / 9) : -1;
      var sc = sel >= 0 ? sel % 9 : -1;
      var sbr = sr >= 0 ? Math.floor(sr / 3) : -1;
      var sbc = sc >= 0 ? Math.floor(sc / 3) : -1;
      for (var i = 0; i < 81; i++) {
        var v = grid[i];
        var r = Math.floor(i / 9), c = i % 9;
        var cls = baseCls[i];
        if (puzzle[i]) cls += ' given';
        if (sel >= 0 && i !== sel) {
          if (r === sr || c === sc || (Math.floor(r / 3) === sbr && Math.floor(c / 3) === sbc)) cls += ' hl';
          if (selV && v === selV) cls += ' same';
        }
        if (i === sel) cls += ' sel';
        if (bad[i]) cls += ' bad';
        cellEls[i].className = cls;
        cellEls[i].textContent = v ? String(v) : '';
      }
      updatePad();
      noteEl.textContent = noteText(bad);
    }

    // ---------- 计时（只在屏幕打开且未完成时走） ----------
    setInterval(function () {
      if (!el.classList.contains('open')) return;
      if (done || puzzle.length !== 81) return;
      elapsed++;
      timeEl.textContent = fmtTime(elapsed);
      save();
    }, 1000);

    // ---------- 胜负 ----------
    function complete() {
      for (var i = 0; i < 81; i++) if (!grid[i]) return false;
      var bad = conflicts();
      for (var k in bad) { if (bad.hasOwnProperty(k)) return false; }
      return true;
    }
    function showWin(record) {
      overSub.textContent = LEVELS[level].name + ' · 用时 ' + fmtTime(elapsed) + (record ? ' · 新纪录！' : '');
      overlay.hidden = false;
      overlay.classList.remove('in');
      void overlay.offsetWidth;
      overlay.classList.add('in');
    }
    function finish() {
      done = true;
      var b = readBest();
      var prev = typeof b[level] === 'number' ? b[level] : null;
      var record = prev === null || elapsed < prev;
      if (record) { b[level] = elapsed; saveBest(b); }
      updateTop();
      showWin(record);
    }

    // ---------- 操作 ----------
    function afterChange() {
      if (complete()) { finish(); save(); paint(); return; }
      paint();
      save();
    }
    function place(i, v) {
      if (done || i < 0 || puzzle[i] !== 0) return;
      grid[i] = grid[i] === v ? 0 : v;
      afterChange();
    }
    function erase() {
      if (done || sel < 0 || puzzle[sel] !== 0) return;
      if (!grid[sel]) return;
      grid[sel] = 0;
      afterChange();
    }
    function hint() {
      if (done) return;
      var targets = [];
      if (sel >= 0 && !puzzle[sel] && grid[sel] !== solution[sel]) targets.push(sel);
      else {
        for (var i = 0; i < 81; i++) if (!puzzle[i] && grid[i] !== solution[i]) targets.push(i);
      }
      if (!targets.length) return;
      var pick = targets[Math.floor(Math.random() * targets.length)];
      var val = solution[pick];
      // 提示填的是唯一正解：同行/同列/同宫里若玩家先前的错填同值，必是错棋，一并清掉
      var pr = Math.floor(pick / 9), pc = pick % 9;
      for (var j = 0; j < 81; j++) {
        if (j === pick || puzzle[j] || grid[j] !== val) continue;
        var jr = Math.floor(j / 9), jc = j % 9;
        var sameBox = Math.floor(jr / 3) === Math.floor(pr / 3) && Math.floor(jc / 3) === Math.floor(pc / 3);
        if (jr === pr || jc === pc || sameBox) grid[j] = 0;
      }
      sel = pick;
      grid[pick] = val;
      afterChange();
    }
    function paintLevels() {
      for (var i = 0; i < lvBtns.length; i++) lvBtns[i].classList.toggle('on', lvBtns[i].getAttribute('data-lv') === level);
    }
    function hideOverlay() {
      overlay.hidden = true;
      overlay.classList.remove('in');
    }
    function newGame(lv) {
      level = LEVELS[lv] ? lv : 'normal';
      var p = makePuzzle(LEVELS[level].holes);
      solution = p.solution;
      puzzle = p.puzzle.slice();
      grid = puzzle.slice();
      sel = -1; done = false; elapsed = 0;
      hideOverlay();
      paintLevels();
      updateTop();
      paint();
      save();
    }
    function boot() {
      var raw = null, ok = false;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (raw && typeof raw.p === 'string' && raw.p.length === 81 &&
          typeof raw.s === 'string' && raw.s.length === 81 &&
          typeof raw.g === 'string' && raw.g.length === 81 && LEVELS[raw.d]) {
        ok = true;
        puzzle = raw.p.split('').map(Number);
        solution = raw.s.split('').map(Number);
        grid = raw.g.split('').map(Number);
        for (var i = 0; i < 81 && ok; i++) {
          if (!(puzzle[i] >= 0 && puzzle[i] <= 9) || !(solution[i] >= 1 && solution[i] <= 9) || !(grid[i] >= 0 && grid[i] <= 9)) ok = false;
          else if (puzzle[i] && grid[i] !== puzzle[i]) ok = false;
        }
        if (ok) {
          level = raw.d;
          elapsed = Math.max(0, Math.floor(raw.t || 0));
          done = !!raw.o;
          sel = -1;
          hideOverlay();
          paintLevels();
          updateTop();
          paint();
          if (done) {
            overSub.textContent = LEVELS[level].name + ' · 用时 ' + fmtTime(elapsed);
            overlay.hidden = false;
          }
          return;
        }
      }
      newGame('normal');
    }

    // ---------- 交互 ----------
    gridEl.addEventListener('click', function (e) {
      var cell = e.target.closest('.sd-cell');
      if (!cell || done) return;
      sel = +cell.getAttribute('data-i');
      paint();
    });
    el.querySelector('.sd-pad').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-n]');
      if (!btn || done) return;
      if (sel < 0) { noteEl.textContent = '先点一个格子选中'; return; }
      place(sel, +btn.getAttribute('data-n'));
    });
    newBtn.addEventListener('click', function () { newGame(level); });
    againBtn.addEventListener('click', function () { newGame(level); });
    hintBtn.addEventListener('click', function () { hint(); });
    eraseBtn.addEventListener('click', function () { erase(); });
    for (var li = 0; li < lvBtns.length; li++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var lv = btn.getAttribute('data-lv');
          if (lv === level) return;
          newGame(lv);
        });
      })(lvBtns[li]);
    }
    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; measure(); updateTop(); paint(); }
        else if (!isOpen) { wasOpen = false; save(); }
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    paintLevels();
    measure();
    boot();
  }

  /* ---------- 消消乐（手机端 8×8 三消；步数制关卡、无倒计时，适配慢慢玩；存档键 xz.match3.ios.v1） ---------- */
  var M3_N = 8, M3_T = 6;
  var M3_GLYPH = [
    '<circle cx="12" cy="12" r="6.6"/>',
    '<path d="M12 3.9l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.8 1-5.7-4.1-4 5.7-.8z"/>',
    '<rect x="6.2" y="6.2" width="11.6" height="11.6" rx="2.6" transform="rotate(45 12 12)"/>',
    '<path d="M12 20.4s-7.4-4.5-7.4-9.8A4.35 4.35 0 0 1 12 7.4a4.35 4.35 0 0 1 7.4 3.2c0 5.3-7.4 9.8-7.4 9.8z"/>',
    '<path d="M12 3.6c3.5 4.2 5.7 7.2 5.7 10.4a5.7 5.7 0 0 1-11.4 0c0-3.2 2.2-6.2 5.7-10.4z"/>',
    '<path d="M12 3.4l7 4.1v8.4l-7 4.1-7-4.1V7.5z"/>'
  ];
  function match3Scr() {
    var cells = '';
    for (var i = 0; i < 64; i++) {
      cells += '<button type="button" class="m3-cell" data-i="' + i + '" aria-label="第 ' + (((i / 8) | 0) + 1) + ' 行第 ' + ((i % 8) + 1) + ' 列"></button>';
    }
    return '<div class="scr match3" id="scr-match3">' + nav('主屏', '消消乐') +
      '<div class="scr-body m3-body">' +
        '<div class="g-app m3-app">' +
          '<div class="m3-top">' +
            '<span class="m3-pill">第 <b class="m3-lv">1</b> 关</span>' +
            '<span class="m3-pill">步数 <b class="m3-moves">24</b></span>' +
            '<span class="m3-pill">得分 <b class="m3-score">0</b></span>' +
          '</div>' +
          '<div class="m3-goal"><div class="m3-bar"><i class="m3-bar-in"></i></div><span class="m3-goal-txt">目标 <b class="m3-target">480</b></span></div>' +
          '<div class="m3-meta"><span class="m3-hint">点选或滑动交换相邻方块，三个连成一线即消除</span><span class="m3-best">最佳 <b>--</b></span></div>' +
          '<div class="m3-board-wrap"><div class="m3-stage">' +
            '<div class="m3-board"><div class="m3-grid">' + cells + '</div></div>' +
            '<div class="m3-over g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts"><button type="button" class="g-btn m3-next">下一关</button><button type="button" class="g-btn g-again">再玩一次</button></div>' +
            '</div></div>' +
          '</div></div>' +
          '<div class="m3-acts"><button type="button" class="g-btn m3-shuffle-btn">重排棋盘</button><button type="button" class="g-btn g-new m3-new">新游戏</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initMatch3() {
    var el = document.getElementById('scr-match3');
    if (!el || el.__m3Inited) return;
    el.__m3Inited = true;

    var KEY = 'xz.match3.ios.v1', N = M3_N, T = M3_T;
    var HINT0 = '点选或滑动交换相邻方块，三个连成一线即消除';
    var app = el.querySelector('.m3-app'), wrapEl = el.querySelector('.m3-board-wrap');
    var gridEl = el.querySelector('.m3-grid');
    var cellEls = [].slice.call(el.querySelectorAll('.m3-cell'));
    var lvEl = el.querySelector('.m3-lv'), movesEl = el.querySelector('.m3-moves'), scoreEl = el.querySelector('.m3-score');
    var targetEl = el.querySelector('.m3-target'), barIn = el.querySelector('.m3-bar-in'), bestEl = el.querySelector('.m3-best b');
    var hintEl = el.querySelector('.m3-hint');
    var overlay = el.querySelector('.m3-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var nextBtn = el.querySelector('.m3-next'), againBtn = el.querySelector('.g-again');
    var shuffleBtn = el.querySelector('.m3-shuffle-btn'), newBtn = el.querySelector('.m3-new');

    var grid = [], lv = 1, best = {}, score = 0, movesLeft = 24, target = 480;
    var sel = -1, busy = false, over = false;
    var gen = 0, timers = [], hintTimer = 0, swipeT = 0, tsX = 0, tsY = 0, tsI = -1;

    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function idx(r, c) { return r * N + c; }
    function rnd() { return Math.floor(Math.random() * T); }
    function movesFor() { return 24; }
    function targetFor(l) { return 480 + (l - 1) * 180; }

    // 关卡难度：步数固定 24，目标分逐关 +180（第 1 关 480 → 第 5 关 1200）；达标立即过关，步数用完未达标才失败
    // ---------- 棋盘自适应：8×8 方阵，格径取可用宽高的较小者，范围 26~56px ----------
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var M = 4;
      var s = Math.floor(Math.min((w - 2 * M) / N, (h - 2 * M) / N));
      if (s < 26) s = 26;
      if (s > 56) s = 56;
      app.style.setProperty('--m3-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 存储 ----------
    function readSave() {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        return { lv: Math.max(1, o.lv | 0 || 1), best: (o.best && typeof o.best === 'object') ? o.best : {} };
      } catch (e) { return { lv: 1, best: {} }; }
    }
    function writeSave() {
      try { localStorage.setItem(KEY, JSON.stringify({ lv: lv, best: best })); } catch (e) {}
    }

    // ---------- 计时器（重开/新关时统一清掉，旧回调凭 gen 失效） ----------
    function later(fn, ms) {
      var g0 = gen;
      var id = setTimeout(function () { if (g0 === gen) fn(); }, ms);
      timers.push(id);
    }
    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
      gen++;
    }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        hintEl.classList.remove('hot');
        if (!over) hintEl.textContent = HINT0;
      }, 1300);
    }

    // ---------- 规则：三连检测 / 重排 / 死局判定 ----------
    function findMatches(g) {
      var hit = {}, r, c, k, run, x;
      for (r = 0; r < N; r++) {
        for (c = 0; c < N;) {
          k = g[idx(r, c)];
          run = c + 1;
          while (run < N && g[idx(r, run)] === k) run++;
          if (run - c >= 3) for (x = c; x < run; x++) hit[idx(r, x)] = 1;
          c = run;
        }
      }
      for (c = 0; c < N; c++) {
        for (r = 0; r < N;) {
          k = g[idx(r, c)];
          run = r + 1;
          while (run < N && g[idx(run, c)] === k) run++;
          if (run - r >= 3) for (x = r; x < run; x++) hit[idx(x, c)] = 1;
          r = run;
        }
      }
      return hit;
    }
    function hasHit(h) { for (var k in h) if (h[k]) return true; return false; }
    function swapAt(g, a, b) { var t = g[a]; g[a] = g[b]; g[b] = t; }
    // 是否还有能带来消除的一步（横向/纵向相邻逐对试换）
    function hasMove(g) {
      for (var r = 0; r < N; r++) {
        for (var c = 0; c < N; c++) {
          var i = idx(r, c);
          if (c + 1 < N) {
            swapAt(g, i, i + 1);
            var a = hasHit(findMatches(g));
            swapAt(g, i, i + 1);
            if (a) return true;
          }
          if (r + 1 < N) {
            swapAt(g, i, i + N);
            var b = hasHit(findMatches(g));
            swapAt(g, i, i + N);
            if (b) return true;
          }
        }
      }
      return false;
    }
    // 开局盘面：逐格随机，避开横/纵已有两连的色；生成后必须无现成三连且存在可行步
    function buildBoard() {
      var g = new Array(N * N);
      for (var tries = 0; tries < 80; tries++) {
        for (var r = 0; r < N; r++) {
          for (var c = 0; c < N; c++) {
            var t, k = 0, bad;
            do {
              t = rnd(); bad = false;
              if (c >= 2 && g[idx(r, c - 1)] === t && g[idx(r, c - 2)] === t) bad = true;
              if (r >= 2 && g[idx(r - 1, c)] === t && g[idx(r - 2, c)] === t) bad = true;
            } while (bad && ++k < 40);
            g[idx(r, c)] = t;
          }
        }
        if (!hasHit(findMatches(g)) && hasMove(g)) return g;
      }
      return g;
    }
    // 洗牌：保留现有方块种类分布，重排到无三连且有步可走
    function shuffleBoard() {
      var vals = grid.slice(), ok = false, t, i, j, tmp;
      for (t = 0; t < 80 && !ok; t++) {
        for (i = vals.length - 1; i > 0; i--) {
          j = Math.floor(Math.random() * (i + 1));
          tmp = vals[i]; vals[i] = vals[j]; vals[j] = tmp;
        }
        ok = !hasHit(findMatches(vals)) && hasMove(vals);
      }
      grid = ok ? vals : buildBoard();
      for (i = 0; i < N * N; i++) {
        paintCell(i);
        cellEls[i].classList.add('in');
      }
      later(function () {
        for (var k = 0; k < N * N; k++) cellEls[k].classList.remove('in');
      }, 210);
    }

    // ---------- 绘制 ----------
    function paintCell(i) {
      var ce = cellEls[i], v = grid[i];
      ce.classList.toggle('sel', i === sel);
      ce.innerHTML = (v == null) ? '' : '<span class="m3-t c' + v + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + M3_GLYPH[v] + '</svg></span>';
    }
    function paintAll() { for (var i = 0; i < N * N; i++) paintCell(i); }
    function selectCell(i) {
      var prev = sel;
      sel = i;
      if (prev >= 0 && prev !== i) paintCell(prev);
      if (i >= 0) paintCell(i);
    }
    function updateTop() {
      lvEl.textContent = lv;
      movesEl.textContent = movesLeft;
      scoreEl.textContent = fmt(score);
      targetEl.textContent = fmt(target);
      barIn.style.width = Math.min(100, Math.round(score / target * 100)) + '%';
      app.classList.toggle('done', score >= target);
      bestEl.textContent = best[lv] ? fmt(best[lv]) : '--';
    }

    // ---------- 回合流程：交换 → 消除 → 下落补充 → 连锁 ----------
    function trySwap(a, b) {
      if (busy || over) return;
      busy = true;
      selectCell(-1);
      swapAt(grid, a, b);
      paintCell(a); paintCell(b);
      cellEls[a].classList.add('swap'); cellEls[b].classList.add('swap');
      if (!hasHit(findMatches(grid))) {
        // 无效交换：换回并轻抖两格提示
        later(function () {
          swapAt(grid, a, b);
          cellEls[a].classList.remove('swap'); cellEls[b].classList.remove('swap');
          paintCell(a); paintCell(b);
          cellEls[a].classList.add('shake'); cellEls[b].classList.add('shake');
          later(function () {
            cellEls[a].classList.remove('shake'); cellEls[b].classList.remove('shake');
            busy = false;
          }, 230);
        }, 160);
        return;
      }
      movesLeft--;
      updateTop();
      later(function () {
        cellEls[a].classList.remove('swap'); cellEls[b].classList.remove('swap');
        resolve(1);
      }, 150);
    }
    function resolve(combo) {
      var hit = findMatches(grid);
      if (!hasHit(hit)) { afterResolve(); return; }
      var n = 0, i;
      for (i = 0; i < N * N; i++) if (hit[i]) { n++; cellEls[i].classList.add('pop'); }
      var gain = n * 10 * combo;
      score += gain;
      if (combo > 1) flashHint('连锁 ×' + combo + '  +' + gain);
      updateTop();
      later(function () {
        for (i = 0; i < N * N; i++) if (hit[i]) cellEls[i].classList.remove('pop');
        dropAndFill(hit);
        later(function () { resolve(combo + 1); }, 200);
      }, 190);
    }
    function dropAndFill(hit) {
      var moved = {}, c, r, w, k;
      for (k in hit) grid[+k] = null;
      for (c = 0; c < N; c++) {
        w = N - 1;
        for (r = N - 1; r >= 0; r--) {
          var i = idx(r, c);
          if (grid[i] == null) continue;
          if (w !== r) {
            grid[idx(w, c)] = grid[i];
            grid[i] = null;
            moved[idx(w, c)] = 1;
          }
          w--;
        }
        for (; w >= 0; w--) { grid[idx(w, c)] = rnd(); moved[idx(w, c)] = 1; }
      }
      for (k in moved) {
        var ci = +k;
        paintCell(ci);
        cellEls[ci].classList.add('in');
      }
      later(function () {
        for (var kk in moved) cellEls[+kk].classList.remove('in');
      }, 210);
    }
    function afterResolve() {
      busy = false;
      // 达标即本关结束，立即结算过关（不再让玩家把剩余步数继续消完）；步数用完仍未达标才算失败
      if (score >= target) { settle(); return; }
      if (movesLeft <= 0) { settle(); return; }
      if (!hasMove(grid)) {
        flashHint('没有可消除的步了，已自动重排');
        shuffleBoard();
      }
    }
    function settle() {
      over = true;
      var win = score >= target;
      var prev = best[lv] || 0;
      var isNew = score > prev;
      if (isNew) { best[lv] = score; }
      writeSave();
      overlay.classList.remove('win', 'lose', 'in');
      overlay.classList.add(win ? 'win' : 'lose');
      overTitle.textContent = win ? '过关！' : '差一点…';
      overSub.textContent = win
        ? ('得分 ' + fmt(score) + ' · 目标 ' + fmt(target) + (isNew ? ' · 新纪录' : ''))
        : ('得分 ' + fmt(score) + '，还差 ' + fmt(target - score) + ' 分');
      nextBtn.hidden = !win;
      againBtn.textContent = win ? '再玩一次' : '再来一次';
      shuffleBtn.disabled = true;
      overlay.hidden = false;
      void overlay.offsetWidth;
      overlay.classList.add('in');
      hintEl.textContent = win ? '过关啦，点「下一关」继续' : '步数用完啦，点「再来一次」';
      updateTop();
    }

    function startLevel(l) {
      clearTimers();
      clearTimeout(hintTimer);
      lv = Math.max(1, l | 0);
      target = targetFor(lv);
      movesLeft = movesFor();
      score = 0; sel = -1; busy = false; over = false;
      overlay.hidden = true;
      overlay.className = 'm3-over g-over';
      shuffleBtn.disabled = false;
      hintEl.textContent = HINT0;
      hintEl.classList.remove('hot');
      app.classList.remove('done');
      grid = buildBoard();
      for (var k = 0; k < N * N; k++) cellEls[k].className = 'm3-cell';
      paintAll();
      writeSave();
      updateTop();
      measure();
    }

    // ---------- 交互：点选两格 / 滑动交换 ----------
    gridEl.addEventListener('click', function (e) {
      if (Date.now() - swipeT < 380) return;   // 刚滑完，忽略随之而来的合成点击
      var ce = e.target.closest('.m3-cell');
      if (!ce || busy || over) return;
      var i = +ce.getAttribute('data-i');
      if (sel < 0) { selectCell(i); return; }
      if (sel === i) { selectCell(-1); return; }
      var sr = (sel / N) | 0, sc = sel % N, r = (i / N) | 0, c = i % N;
      if (Math.abs(sr - r) + Math.abs(sc - c) === 1) {
        var from = sel;
        selectCell(-1);
        trySwap(from, i);
      } else {
        selectCell(i);
      }
    });
    gridEl.addEventListener('touchstart', function (e) {
      if (busy || over || e.touches.length !== 1) { tsI = -1; return; }
      var ce = e.target.closest('.m3-cell');
      if (!ce) { tsI = -1; return; }
      tsI = +ce.getAttribute('data-i');
      tsX = e.touches[0].clientX;
      tsY = e.touches[0].clientY;
    }, { passive: true });
    gridEl.addEventListener('touchend', function (e) {
      var i = tsI; tsI = -1;
      if (i < 0 || busy || over) return;
      var t = e.changedTouches[0], dx = t.clientX - tsX, dy = t.clientY - tsY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;   // 移动太小按点击处理
      var r = (i / N) | 0, c = i % N;
      if (Math.abs(dx) > Math.abs(dy)) c += dx > 0 ? 1 : -1;
      else r += dy > 0 ? 1 : -1;
      if (r < 0 || r >= N || c < 0 || c >= N) return;
      if (e.cancelable) e.preventDefault();
      swipeT = Date.now();
      selectCell(-1);
      trySwap(i, idx(r, c));
    }, { passive: false });

    shuffleBtn.addEventListener('click', function () {
      if (busy || over) return;
      selectCell(-1);
      shuffleBoard();
      flashHint('已重排棋盘');
    });
    newBtn.addEventListener('click', function () {
      startLevel(lv);
      flashHint('新的一局，慢慢来');
    });
    nextBtn.addEventListener('click', function () {
      if (!over) return;
      startLevel(lv + 1);
    });
    againBtn.addEventListener('click', function () {
      if (!over) return;
      startLevel(lv);
    });

    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; measure(); }
        else if (!isOpen) wasOpen = false;
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    var sv = readSave();
    lv = sv.lv; best = sv.best || {};
    startLevel(lv);
  }

  /* ---------- 国际象棋（手机端人机对战；你执白、AI 执黑；慢玩无计时，可悔棋；存档键 xz.chess.ios.v1 只记难度）
     规则完整：王车易位 / 吃过路兵 / 兵升变（弹四选）/ 将军 / 将杀 / 逼和 / 50 回合 / 三次重复 / 子力不足。
     引擎（ChessEngine）：64 格字符棋盘（大写白、小写黑），走法生成经 perft 标准局面校验；AI 为 alpha-beta + 静态搜索。 ---------- */
  // 棋子造型：Cburnett 经典矢量棋子（Colin M.L. Burnett 作，CC BY-SA 3.0；维基百科 / lichess 同款），白黑各 6 枚内联 SVG（零外部请求）
  var CH_PIECES = {
    w: {
      k: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.63V6M20 8h5\"/><path fill=\"#fff\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#fff\" d=\"M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g>",
      q: "<g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path d=\"M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m16.5-4.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0\"/><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" d=\"M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0\"/></g>",
      r: "<g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3-3v-4h21v4zm-1-22V9h4v2h5V9h5v2h5V9h4v5\"/><path d=\"m34 14-3 3H14l-3-3\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M31 17v12.5H14V17\"/><path d=\"m31 29.5 1.5 2.5h-20l1.5-2.5\"/><path fill=\"none\" stroke-linejoin=\"miter\" d=\"M11 14h23\"/></g>",
      b: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#fff\" stroke-linecap=\"butt\"><path d=\"M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g>",
      n: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#fff\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#fff\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3\"/><path fill=\"#000\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5\"/></g>",
      p: "<path fill=\"#fff\" stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z\"/>"
    },
    b: {
      k: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.6V6\"/><path fill=\"#000\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#000\" d=\"M11.5 37a22.3 22.3 0 0 0 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path stroke-linejoin=\"miter\" d=\"M20 8h5\"/><path stroke=\"#ececec\" d=\"M32 29.5s8.5-4 6-9.7C34.1 14 25 18 22.5 24.6v2.1-2.1C20 18 9.9 14 7 19.9c-2.5 5.6 4.8 9 4.8 9\"/><path stroke=\"#ececec\" d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g>",
      q: "<g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g stroke=\"none\"><circle cx=\"6\" cy=\"12\" r=\"2.75\"/><circle cx=\"14\" cy=\"9\" r=\"2.75\"/><circle cx=\"22.5\" cy=\"8\" r=\"2.75\"/><circle cx=\"31\" cy=\"9\" r=\"2.75\"/><circle cx=\"39\" cy=\"12\" r=\"2.75\"/></g><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" stroke-linecap=\"butt\" d=\"M11 38.5a35 35 1 0 0 23 0\"/><path fill=\"none\" stroke=\"#ececec\" d=\"M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0m-23 3a35 35 1 0 0 24 0\"/></g>",
      r: "<g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3.5-7 1.5-2.5h17l1.5 2.5zm-.5 4v-4h21v4z\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M14 29.5v-13h17v13z\"/><path stroke-linecap=\"butt\" d=\"M14 16.5 11 14h23l-3 2.5zM11 14V9h4v2h5V9h5v2h5V9h4v5z\"/><path fill=\"none\" stroke=\"#ececec\" stroke-linejoin=\"miter\" stroke-width=\"1\" d=\"M12 35.5h21m-20-4h19m-18-2h17m-17-13h17M11 14h23\"/></g>",
      b: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#000\" stroke-linecap=\"butt\"><path d=\"M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-2 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke=\"#ececec\" stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g>",
      n: "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#000\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#000\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-2 2.5-3c1 0 1 3 1 3\"/><path fill=\"#ececec\" stroke=\"#ececec\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.43-9.75a.5 1.5 30 1 1-.86-.5.5 1.5 30 1 1 .86.5\"/><path fill=\"#ececec\" stroke=\"none\" d=\"m24.55 10.4-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34s-5.79-6.64-9.19-7.16z\"/></g>",
      p: "<path stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9a4 4 0 0 0-3.22 6.38 6.48 6.48 0 0 0-.87 10.65c-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47a6.46 6.46 0 0 0-.87-10.65A4.01 4.01 0 0 0 22.5 9z\"/>"
    }
  };
  function chPieceSvg(side, t) { return '<svg viewBox="0 0 45 45" aria-hidden="true">' + CH_PIECES[side][t] + '</svg>'; }

  // 微立体皮肤（2026-12-18）：Cburnett 原版为纯黑/纯白平涂，这里在加载时一次性改写其填充与描边，做出多邻国式软立体观感——
  // 填充换成左上亮→右下暗的竖向渐变（#ch-gw / #ch-gb，定义见 chessScr 的 <defs>），描边由纯黑改为灰蓝/浅灰蓝，
  // 再叠加 css 里 url(#ch-3d) 的左上柔和高光。原始造型与许可不变。
  (function () {
    ['w', 'b'].forEach(function (sd) {
      Object.keys(CH_PIECES[sd]).forEach(function (t) {
        var v = CH_PIECES[sd][t];
        if (sd === 'w') {
          CH_PIECES[sd][t] = v.replace(/fill="#fff"/g, 'fill="url(#ch-gw)"').replace(/stroke="#000"/g, 'stroke="#2a3852"');
        } else {
          // 黑子多数 <path> 依赖默认黑填充，外层包一层渐变填充组承接；内部 fill="none" 的描边组不受影响
          CH_PIECES[sd][t] = '<g fill="url(#ch-gb)">' + v.replace(/fill="#000"/g, 'fill="url(#ch-gb)"')
            .replace(/stroke="#000"/g, 'stroke="#7f8fab"').replace(/stroke="#ececec"/g, 'stroke="#cfd9ea"') + '</g>';
        }
      });
    });
  })();
  var CH_DIFF_NAME = { 1: '简单', 2: '普通', 3: '困难' };

  var ChessEngine = (function () {
    var CV = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    var PST = {
      p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
      n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
      b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
      r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
      q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
      k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
      ke: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50]
    };
    var KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    var KD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    var RD = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    var BD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    var MATE = 100000, INF = 1e9, nodes = 0;

    function isUpper(p) { return p >= 'A' && p <= 'Z'; }
    function sideOf(p) { return isUpper(p) ? 'w' : 'b'; }
    function startState() {
      var b = new Array(64);
      var fen = 'rnbqkbnrpppppppp11111111111111111111111111111111PPPPPPPPRNBQKBNR';
      var i = 0, r, c, ch;
      for (r = 0; r < 8; r++) for (c = 0; c < 8; c++) {
        ch = fen.charAt(i++);
        b[r * 8 + c] = ch === '1' ? '' : ch;
      }
      return { b: b, turn: 'w', cast: { K: true, Q: true, k: true, q: true }, ep: -1, half: 0, full: 1 };
    }
    function cloneState(s) {
      return { b: s.b.slice(), turn: s.turn, cast: { K: s.cast.K, Q: s.cast.Q, k: s.cast.k, q: s.cast.q }, ep: s.ep, half: s.half, full: s.full };
    }
    // FEN 解析：仅用于本地验收/调试载入残局（正常对局从 startState 开局）
    function parseFEN(fen) {
      var parts = fen.split(' '), b = new Array(64), r = 0, c = 0, i, ch, cs, sq;
      for (i = 0; i < 64; i++) b[i] = '';
      for (i = 0; i < parts[0].length; i++) {
        ch = parts[0].charAt(i);
        if (ch === '/') { r++; c = 0; }
        else if (ch >= '1' && ch <= '8') c += +ch;
        else { b[r * 8 + c] = ch; c++; }
      }
      cs = parts[2] || '-';
      sq = (parts[3] && parts[3] !== '-') ? ((8 - +parts[3].charAt(1)) * 8 + (parts[3].charCodeAt(0) - 97)) : -1;
      return {
        b: b, turn: parts[1] || 'w',
        cast: { K: cs.indexOf('K') > -1, Q: cs.indexOf('Q') > -1, k: cs.indexOf('k') > -1, q: cs.indexOf('q') > -1 },
        ep: sq, half: parts[4] ? +parts[4] : 0, full: parts[5] ? +parts[5] : 1
      };
    }
    function posKey(s) {
      var out = '', i, p;
      for (i = 0; i < 64; i++) { p = s.b[i]; out += p || '.'; }
      return out + s.turn + (s.cast.K ? 'K' : '') + (s.cast.Q ? 'Q' : '') + (s.cast.k ? 'k' : '') + (s.cast.q ? 'q' : '') + ':' + s.ep;
    }
    function isAttacked(b, sq, by) {
      if (sq < 0) return false;
      var r = sq >> 3, c = sq & 7, i, rr, cc, p, pr, pp, kp, gp;
      pr = by === 'w' ? r + 1 : r - 1;
      if (pr >= 0 && pr < 8) {
        pp = by === 'w' ? 'P' : 'p';
        if (c > 0 && b[pr * 8 + c - 1] === pp) return true;
        if (c < 7 && b[pr * 8 + c + 1] === pp) return true;
      }
      kp = by === 'w' ? 'N' : 'n';
      for (i = 0; i < 8; i++) {
        rr = r + KN[i][0]; cc = c + KN[i][1];
        if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === kp) return true;
      }
      gp = by === 'w' ? 'K' : 'k';
      for (i = 0; i < 8; i++) {
        rr = r + KD[i][0]; cc = c + KD[i][1];
        if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === gp) return true;
      }
      for (i = 0; i < 4; i++) {
        rr = r + RD[i][0]; cc = c + RD[i][1];
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
          p = b[rr * 8 + cc];
          if (p) { if (sideOf(p) === by && (p === (by === 'w' ? 'R' : 'r') || p === (by === 'w' ? 'Q' : 'q'))) return true; break; }
          rr += RD[i][0]; cc += RD[i][1];
        }
      }
      for (i = 0; i < 4; i++) {
        rr = r + BD[i][0]; cc = c + BD[i][1];
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
          p = b[rr * 8 + cc];
          if (p) { if (sideOf(p) === by && (p === (by === 'w' ? 'B' : 'b') || p === (by === 'w' ? 'Q' : 'q'))) return true; break; }
          rr += BD[i][0]; cc += BD[i][1];
        }
      }
      return false;
    }
    function findKing(b, side) {
      var k = side === 'w' ? 'K' : 'k';
      for (var i = 0; i < 64; i++) if (b[i] === k) return i;
      return -1;
    }
    function inCheck(st) { return isAttacked(st.b, findKing(st.b, st.turn), st.turn === 'w' ? 'b' : 'w'); }

    function genPseudo(st) {
      var b = st.b, turn = st.turn, moves = [], i, r, c, p, up, dir, nr, nc, sq, t, q, k, g, d, dc;
      var promoRank = turn === 'w' ? 0 : 7;
      for (i = 0; i < 64; i++) {
        p = b[i]; if (!p || sideOf(p) !== turn) continue;
        r = i >> 3; c = i & 7; up = p.toUpperCase();
        if (up === 'P') {
          dir = turn === 'w' ? -1 : 1;
          nr = r + dir;
          if (nr >= 0 && nr < 8) {
            if (!b[nr * 8 + c]) {
              if (nr === promoRank) { for (q = 0; q < 4; q++) moves.push({ f: i, t: nr * 8 + c, p: 'qrbn'.charAt(q), fl: 'n' }); }
              else {
                moves.push({ f: i, t: nr * 8 + c, p: '', fl: 'n' });
                var nr2 = r + 2 * dir;
                if ((turn === 'w' && r === 6) || (turn === 'b' && r === 1)) {
                  if (!b[nr2 * 8 + c]) moves.push({ f: i, t: nr2 * 8 + c, p: '', fl: 'd' });
                }
              }
            }
            for (dc = -1; dc <= 1; dc += 2) {
              nc = c + dc;
              if (nc < 0 || nc > 7) continue;
              sq = nr * 8 + nc; t = b[sq];
              if (t && sideOf(t) !== turn) {
                if (nr === promoRank) { for (q = 0; q < 4; q++) moves.push({ f: i, t: sq, p: 'qrbn'.charAt(q), fl: 'n' }); }
                else moves.push({ f: i, t: sq, p: '', fl: 'n' });
              } else if (!t && sq === st.ep) {
                moves.push({ f: i, t: sq, p: '', fl: 'e' });
              }
            }
          }
        } else if (up === 'N') {
          for (k = 0; k < 8; k++) {
            nr = r + KN[k][0]; nc = c + KN[k][1];
            if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
            t = b[nr * 8 + nc];
            if (t && sideOf(t) === turn) continue;
            moves.push({ f: i, t: nr * 8 + nc, p: '', fl: 'n' });
          }
        } else if (up === 'K') {
          for (g = 0; g < 8; g++) {
            nr = r + KD[g][0]; nc = c + KD[g][1];
            if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
            t = b[nr * 8 + nc];
            if (t && sideOf(t) === turn) continue;
            moves.push({ f: i, t: nr * 8 + nc, p: '', fl: 'n' });
          }
          if (turn === 'w' && i === 60) {
            if (st.cast.K && b[61] === '' && b[62] === '' && b[63] === 'R' && !isAttacked(b, 60, 'b') && !isAttacked(b, 61, 'b') && !isAttacked(b, 62, 'b')) moves.push({ f: 60, t: 62, p: '', fl: 'k' });
            if (st.cast.Q && b[59] === '' && b[58] === '' && b[57] === '' && b[56] === 'R' && !isAttacked(b, 60, 'b') && !isAttacked(b, 59, 'b') && !isAttacked(b, 58, 'b')) moves.push({ f: 60, t: 58, p: '', fl: 'q' });
          } else if (turn === 'b' && i === 4) {
            if (st.cast.k && b[5] === '' && b[6] === '' && b[7] === 'r' && !isAttacked(b, 4, 'w') && !isAttacked(b, 5, 'w') && !isAttacked(b, 6, 'w')) moves.push({ f: 4, t: 6, p: '', fl: 'k' });
            if (st.cast.q && b[3] === '' && b[2] === '' && b[1] === '' && b[0] === 'r' && !isAttacked(b, 4, 'w') && !isAttacked(b, 3, 'w') && !isAttacked(b, 2, 'w')) moves.push({ f: 4, t: 2, p: '', fl: 'q' });
          }
        } else {
          var dirs = up === 'B' ? BD : up === 'R' ? RD : RD.concat(BD);
          for (d = 0; d < dirs.length; d++) {
            nr = r + dirs[d][0]; nc = c + dirs[d][1];
            while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              t = b[nr * 8 + nc];
              if (t) {
                if (sideOf(t) !== turn) moves.push({ f: i, t: nr * 8 + nc, p: '', fl: 'n' });
                break;
              }
              moves.push({ f: i, t: nr * 8 + nc, p: '', fl: 'n' });
              nr += dirs[d][0]; nc += dirs[d][1];
            }
          }
        }
      }
      return moves;
    }
    function applyMove(st, m) {
      var b = st.b.slice();
      var p = b[m.f], side = st.turn, up = p.toUpperCase();
      var dir = side === 'w' ? -1 : 1;
      var cap = b[m.t] !== '';
      b[m.f] = '';
      if (up === 'P' && m.fl === 'e') b[m.t - dir * 8] = '';
      b[m.t] = (up === 'P' && m.p) ? (side === 'w' ? m.p.toUpperCase() : m.p) : p;
      var rk = side === 'w' ? 'R' : 'r';
      // 易位：同时挪车并清空车原来所在的角格
      if (m.fl === 'k') { b[m.f + 1] = ''; b[m.f + 3] = ''; b[m.t - 1] = rk; }
      if (m.fl === 'q') { b[m.f - 1] = ''; b[m.f - 4] = ''; b[m.t + 1] = rk; }
      var cast = { K: st.cast.K, Q: st.cast.Q, k: st.cast.k, q: st.cast.q };
      if (up === 'K') { if (side === 'w') { cast.K = cast.Q = false; } else { cast.k = cast.q = false; } }
      if (m.f === 63 || m.t === 63) cast.K = false;
      if (m.f === 56 || m.t === 56) cast.Q = false;
      if (m.f === 7 || m.t === 7) cast.k = false;
      if (m.f === 0 || m.t === 0) cast.q = false;
      return {
        b: b, turn: side === 'w' ? 'b' : 'w', cast: cast,
        ep: m.fl === 'd' ? (m.f + m.t) >> 1 : -1,
        half: (up === 'P' || cap || m.fl === 'e') ? 0 : st.half + 1,
        full: side === 'b' ? st.full + 1 : st.full
      };
    }
    function legalMoves(st) {
      var ps = genPseudo(st), out = [], i, ns, me = st.turn, opp = me === 'w' ? 'b' : 'w';
      for (i = 0; i < ps.length; i++) {
        ns = applyMove(st, ps[i]);
        if (!isAttacked(ns.b, findKing(ns.b, me), opp)) out.push(ps[i]);
      }
      return out;
    }
    // 子力不足判和：K vs K / K+单马或单象 vs K / K+B vs K+B（象同色格）
    function insufficient(st) {
      var b = st.b, minors = 0, bish = [], i, p, up;
      for (i = 0; i < 64; i++) {
        p = b[i]; if (!p) continue;
        up = p.toUpperCase();
        if (up === 'K') continue;
        if (up === 'P' || up === 'R' || up === 'Q') return false;
        minors++;
        if (up === 'B') bish.push(((i >> 3) + (i & 7)) & 1);
      }
      if (minors <= 1) return true;
      return minors === 2 && bish.length === 2 && bish[0] === bish[1];
    }

    // ---------- AI：评估 + alpha-beta + 静态搜索 ----------
    function evalWhite(st) {
      var b = st.b, s = 0, np = 0, i, p, up, lt, k, r, c, j, eg;
      for (i = 0; i < 64; i++) {
        p = b[i]; if (!p) continue;
        up = p.toUpperCase();
        if (up !== 'P' && up !== 'K') np += (up === 'Q' ? 900 : up === 'R' ? 500 : 320);
      }
      eg = np <= 1300;
      for (i = 0; i < 64; i++) {
        p = b[i]; if (!p) continue;
        up = p.toUpperCase(); lt = up.toLowerCase(); k = CV[lt];
        if (isUpper(p)) s += k + (lt === 'k' ? (eg ? PST.ke : PST.k)[i] : PST[lt][i]);
        else { r = i >> 3; c = i & 7; j = ((7 - r) << 3) + c; s -= k + (lt === 'k' ? (eg ? PST.ke : PST.k)[j] : PST[lt][j]); }
      }
      return s;
    }
    function evalSTM(st) { var e = evalWhite(st); return st.turn === 'w' ? e : -e; }
    function victimOf(st, m) { return st.b[m.t] || (m.fl === 'e' ? (st.turn === 'w' ? 'p' : 'P') : ''); }
    function moveScore(st, m) {
      var v = victimOf(st, m), sc = 0;
      if (v) sc += 1000 + 10 * CV[v.toLowerCase()] - CV[st.b[m.f].toLowerCase()];
      if (m.p) sc += 900;
      return sc;
    }
    function orderMoves(st, ms) {
      var arr = [], i;
      for (i = 0; i < ms.length; i++) arr.push({ m: ms[i], s: moveScore(st, ms[i]) });
      arr.sort(function (a, b) { return b.s - a.s; });
      return arr;
    }
    function quiesce(st, alpha, beta, ply) {
      nodes++;
      var stand = evalSTM(st);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      var ps = genPseudo(st), caps = [], i, m, v, ns, me = st.turn, opp = me === 'w' ? 'b' : 'w', sc;
      for (i = 0; i < ps.length; i++) {
        m = ps[i]; v = victimOf(st, m);
        if (!v && !m.p) continue;
        ns = applyMove(st, m);
        if (isAttacked(ns.b, findKing(ns.b, me), opp)) continue;
        caps.push({ m: m, s: moveScore(st, m) });
      }
      caps.sort(function (a, b) { return b.s - a.s; });
      for (i = 0; i < caps.length; i++) {
        ns = applyMove(st, caps[i].m);
        sc = -quiesce(ns, -beta, -alpha, ply + 1);
        if (sc >= beta) return beta;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    function ab(st, depth, alpha, beta, ply) {
      nodes++;
      if (depth <= 0) return quiesce(st, alpha, beta, ply);
      var ms = legalMoves(st), ord, i, ns, sc;
      if (!ms.length) return inCheck(st) ? -(MATE - ply) : 0;
      ord = orderMoves(st, ms);
      for (i = 0; i < ord.length; i++) {
        ns = applyMove(st, ord[i].m);
        sc = -ab(ns, depth - 1, -beta, -alpha, ply + 1);
        if (sc >= beta) return beta;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    // 三档：简单=1 层 + 大随机（会送子，适合新手）；普通=2 层 + 静态搜索；困难=3 层 + 静态搜索
    function think(st, level) {
      nodes = 0;
      var ms = legalMoves(st);
      if (!ms.length) return null;
      var depth = level >= 3 ? 3 : level, margin = level === 1 ? 70 : level === 2 ? 25 : 8;
      var ord = orderMoves(st, ms), i, sc, res = [], ns, best = -INF, pool;
      if (depth === 1) {
        for (i = 0; i < ord.length; i++) res.push({ m: ord[i].m, s: -evalSTM(applyMove(st, ord[i].m)) });
      } else {
        // 根节点每一步都用全窗口求精确分：若沿用收紧后的 alpha，败着会回传上界而与最佳分并列，导致随机挑到非最优步（曾出现有杀不杀）
        for (i = 0; i < ord.length; i++) {
          ns = applyMove(st, ord[i].m);
          sc = -ab(ns, depth - 1, -INF, INF, 1);
          res.push({ m: ord[i].m, s: sc });
        }
      }
      for (i = 0; i < res.length; i++) if (res[i].s > best) best = res[i].s;
      pool = res.filter(function (x) { return x.s >= best - margin; });
      return { move: pool[Math.floor(Math.random() * pool.length)].m, score: best, nodes: nodes };
    }

    return {
      start: startState, clone: cloneState, fen: parseFEN, key: posKey, isUpper: isUpper, sideOf: sideOf,
      legal: legalMoves, apply: applyMove, inCheck: inCheck, findKing: findKing, insufficient: insufficient, think: think,
      evalWhite: evalWhite, perft: function (st, d) {
        if (d === 0) return 1;
        var ms = legalMoves(st), n = 0, i;
        if (d === 1) return ms.length;
        for (i = 0; i < ms.length; i++) n += this.perft(applyMove(st, ms[i]), d - 1);
        return n;
      }
    };
  })();

  function chessScr() {
    var cells = '', i, r, c;
    for (i = 0; i < 64; i++) {
      r = i >> 3; c = i & 7;
      cells += '<button type="button" class="ch-sq ' + (((r + c) & 1) ? 'dk' : 'lt') + '" data-i="' + i + '" aria-label="' + 'abcdefgh'.charAt(c) + (8 - r) + '"></button>';
    }
    var defs = '<svg class="ch-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="ch-gw" x1="0.15" y1="0.05" x2="0.55" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.38" stop-color="#f6f9ff"/><stop offset="0.8" stop-color="#d3def0"/><stop offset="1" stop-color="#b3c4de"/></linearGradient>' +
      '<linearGradient id="ch-gb" x1="0.15" y1="0.05" x2="0.55" y2="1"><stop offset="0" stop-color="#4e5d79"/><stop offset="0.35" stop-color="#2f3a50"/><stop offset="1" stop-color="#121927"/></linearGradient>' +
      '<filter id="ch-3d" x="-20%" y="-20%" width="140%" height="140%">' +
        '<feGaussianBlur in="SourceAlpha" stdDeviation="1.2" result="blur"/>' +
        '<feSpecularLighting in="blur" surfaceScale="2.2" specularConstant="0.95" specularExponent="26" lighting-color="#ffffff" result="spec"><feDistantLight azimuth="225" elevation="50"/></feSpecularLighting>' +
        '<feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>' +
        '<feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.42" k4="0"/>' +
      '</filter>' +
    '</defs></svg>';
    return '<div class="scr chess" id="scr-chess">' + nav('主屏', '国际象棋') + defs +
      '<div class="scr-body ch-body">' +
        '<div class="g-app ch-app">' +
          '<div class="ch-top">' +
            '<div class="ch-seg" role="group" aria-label="难度">' +
              '<button type="button" class="ch-segb" data-d="1">简单</button>' +
              '<button type="button" class="ch-segb" data-d="2">普通</button>' +
              '<button type="button" class="ch-segb" data-d="3">困难</button>' +
            '</div>' +
            '<span class="ch-status"><i class="ch-dot"></i><b class="ch-st-t">轮到你走棋</b></span>' +
          '</div>' +
          '<div class="ch-meta"><span class="ch-hint">点己方棋子选中，再点圆点落子</span><span class="ch-round">第 <b>1</b> 回合</span></div>' +
          '<div class="ch-board-wrap"><div class="ch-stage">' +
            '<div class="ch-board"><div class="ch-grid">' + cells + '</div></div>' +
            '<div class="ch-over g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts"><button type="button" class="g-btn ch-again">再来一局</button><button type="button" class="g-btn ch-undo-over">悔棋</button></div>' +
            '</div></div>' +
            '<div class="ch-promo" hidden><div class="ch-promo-card">' +
              '<p class="ch-promo-t">兵升变为</p><div class="ch-promo-opts">' +
                '<button type="button" class="ch-popt" data-p="q"></button>' +
                '<button type="button" class="ch-popt" data-p="r"></button>' +
                '<button type="button" class="ch-popt" data-p="b"></button>' +
                '<button type="button" class="ch-popt" data-p="n"></button>' +
              '</div><button type="button" class="ch-pcancel">取消</button>' +
            '</div></div>' +
          '</div></div>' +
          '<div class="ch-acts"><button type="button" class="g-btn ch-undo">悔棋</button><button type="button" class="g-btn g-new ch-new">新对局</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initChess() {
    var el = document.getElementById('scr-chess');
    if (!el || el.__chInited) return;
    el.__chInited = true;
    var CS = ChessEngine, KEY = 'xz.chess.ios.v1', HUMAN = 'w', AI = 'b';
    var HINT0 = '点己方棋子选中，再点圆点或敌子落子';
    var app = el.querySelector('.ch-app'), wrapEl = el.querySelector('.ch-board-wrap');
    var gridEl = el.querySelector('.ch-grid');
    var sqEls = [].slice.call(el.querySelectorAll('.ch-sq'));
    var segEls = [].slice.call(el.querySelectorAll('.ch-segb'));
    var statusEl = el.querySelector('.ch-status'), stTxt = el.querySelector('.ch-st-t');
    var hintEl = el.querySelector('.ch-hint'), roundEl = el.querySelector('.ch-round b');
    var overlay = el.querySelector('.ch-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var againBtn = overlay.querySelector('.ch-again'), undoOverBtn = overlay.querySelector('.ch-undo-over');
    var promoEl = el.querySelector('.ch-promo'), promoBtns = [].slice.call(el.querySelectorAll('.ch-popt')), promoCancel = el.querySelector('.ch-pcancel');
    var undoBtn = el.querySelector('.ch-undo'), newBtn = el.querySelector('.ch-new');

    var st, hist = [], keys = [], sel = -1, targets = {}, last = null, curLegal = [], pendingPromo = null;
    var busy = false, over = false, resultShort = '', difficulty = 2, thinkTok = 0, hintTimer = 0;

    // ---------- 存档：只记难度 ----------
    (function () {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}');
        var d = o && (o.d | 0);
        if (d >= 1 && d <= 3) difficulty = d;
      } catch (e) {}
    })();
    function saveDiff() { try { localStorage.setItem(KEY, JSON.stringify({ d: difficulty })); } catch (e) {} }

    // ---------- 棋盘自适应：8×8 方阵，格径取可用宽高的较小者，范围 30~56px ----------
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var M = 4;
      var s = Math.floor(Math.min((w - 2 * M) / 8, (h - 2 * M) / 8));
      if (s < 30) s = 30;
      if (s > 56) s = 56;
      app.style.setProperty('--ch-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 提示 / 状态 ----------
    function baseHint() {
      if (over) return '';
      if (CS.inCheck(st)) return st.turn === HUMAN ? '将军！你的王正被攻击，必须应将' : '将军！';
      return HINT0;
    }
    function setHint() { hintEl.textContent = baseHint(); }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        hintEl.classList.remove('hot');
        if (!over) setHint();
      }, 1400);
    }
    function updateStatus() {
      roundEl.textContent = st.full;
      var msg, cls = '';
      if (over) { msg = resultShort; cls = 'over'; }
      else if (busy) { msg = 'AI 思考中…'; cls = 'think'; }
      else if (CS.inCheck(st)) { msg = '将军！该你应将'; cls = 'check'; }
      else if (st.turn === HUMAN) { msg = '轮到你走棋'; cls = ''; }
      else { msg = 'AI 走棋'; cls = 'think'; }
      stTxt.textContent = msg;
      statusEl.className = 'ch-status' + (cls ? ' ' + cls : '');
      undoBtn.disabled = !hist.length;
      undoOverBtn.disabled = !hist.length;
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === difficulty);
    }

    // ---------- 绘制 ----------
    function paint() {
      var checkSq = CS.inCheck(st) ? CS.findKing(st.b, st.turn) : -1, i, se, p, cls;
      for (i = 0; i < 64; i++) {
        se = sqEls[i]; p = st.b[i];
        cls = 'ch-sq ' + ((((i >> 3) + (i & 7)) & 1) ? 'dk' : 'lt');
        if (i === sel) cls += ' sel';
        if (targets[i]) cls += p ? ' cap' : ' mv';
        if (last && (i === last.f || i === last.t || (last.rf != null && (i === last.rf || i === last.rt)))) cls += ' last';
        if (i === checkSq) cls += ' chk';
        if (i === shakeSq) cls += ' shake';
        se.className = cls;
        if (se.__p !== p) {
          se.__p = p;
          se.innerHTML = p ? '<span class="ch-pc ' + (CS.isUpper(p) ? 'w' : 'b') + '" data-t="' + p.toLowerCase() + '">' + chPieceSvg(CS.isUpper(p) ? 'w' : 'b', p.toLowerCase()) + '</span>' : '';
        }
      }
      updateStatus();
    }
    // 被将军时王棋抖一下：只在「走完一步进入将军状态」时调用一次（不是每次重绘都抖，免得点选棋子时反复晃）
    var shakeTimer = 0, shakeSq = -1;
    function clearShake() {
      clearTimeout(shakeTimer);
      if (shakeSq >= 0) sqEls[shakeSq].classList.remove('shake');
      shakeSq = -1;
    }
    function shakeKing() {
      var k = CS.inCheck(st) ? CS.findKing(st.b, st.turn) : -1, i, el2 = k >= 0 ? sqEls[k] : null;
      if (!el2) return;
      clearTimeout(shakeTimer);
      for (i = 0; i < 64; i++) sqEls[i].classList.remove('shake');
      void el2.offsetWidth;   // 强制回流，保证连续两次被将军也能重新触发动画
      shakeSq = k;
      el2.classList.add('shake');
      shakeTimer = setTimeout(function () { el2.classList.remove('shake'); if (shakeSq === k) shakeSq = -1; }, 500);
    }
    function clearSel() { sel = -1; targets = {}; paint(); }
    function selectSq(i) {
      sel = i; targets = {};
      curLegal = CS.legal(st);
      for (var k = 0; k < curLegal.length; k++) if (curLegal[k].f === i) targets[curLegal[k].t] = 1;
      paint();
    }
    function hidePromo() { pendingPromo = null; promoEl.hidden = true; promoEl.className = 'ch-promo'; }

    // ---------- 回合与胜负 ----------
    function pushHist() {
      hist.push({ st: CS.clone(st), keys: keys.slice(), last: last ? { f: last.f, t: last.t, rf: last.rf, rt: last.rt } : null });
      if (hist.length > 240) hist.shift();
    }
    function keyCount(k) { var n = 0; for (var i = 0; i < keys.length; i++) if (keys[i] === k) n++; return n; }
    function doMove(m) {
      var side = st.turn;
      pushHist();
      last = { f: m.f, t: m.t };
      // 易位时把车的一步也纳入高亮范围
      if (m.fl === 'k') { last.rf = side === 'w' ? 63 : 7; last.rt = side === 'w' ? 61 : 5; }
      if (m.fl === 'q') { last.rf = side === 'w' ? 56 : 0; last.rt = side === 'w' ? 59 : 3; }
      st = CS.apply(st, m);
      keys.push(CS.key(st));
      sel = -1; targets = {};
      paint();
      shakeKing();
      afterMove();
    }
    function afterMove() {
      var ms = CS.legal(st), k;
      if (!ms.length) {
        if (CS.inCheck(st)) finish(st.turn === HUMAN ? 'lose' : 'win', '将杀');
        else finish('draw', '逼和');
        return;
      }
      if (st.half >= 100) { finish('draw', '50 回合规则'); return; }
      k = CS.key(st);
      if (keyCount(k) >= 3) { finish('draw', '三次重复局面'); return; }
      if (CS.insufficient(st)) { finish('draw', '子力不足'); return; }
      setHint();
      if (st.turn === AI) scheduleAI();
    }
    function finish(kind, how) {
      over = true; busy = false; thinkTok++;
      resultShort = kind === 'win' ? '你赢了' : kind === 'lose' ? '你输了' : '和棋';
      var title, sub, dl = CH_DIFF_NAME[difficulty];
      if (kind === 'win') { title = '将杀！你赢了'; sub = '第 ' + st.full + ' 回合 · ' + dl + '难度'; }
      else if (kind === 'lose') { title = '被将杀了'; sub = '第 ' + st.full + ' 回合 · ' + dl + '难度，悔一步再来'; }
      else if (how === '逼和') { title = '逼和'; sub = '无子可走，判和'; }
      else { title = '和棋'; sub = how + '，判和'; }
      overTitle.textContent = title;
      overSub.textContent = sub;
      overlay.className = 'ch-over g-over ' + kind;
      overlay.hidden = false;
      void overlay.offsetWidth;
      overlay.classList.add('in');
      hintEl.textContent = kind === 'win' ? '漂亮！点「再来一局」继续' : kind === 'lose' ? '别灰心，也可以「悔棋」重来' : '势均力敌，和棋收场';
      hintEl.classList.remove('hot');
      clearTimeout(hintTimer);
      paint();
    }
    function scheduleAI() {
      busy = true; updateStatus();
      var tok = ++thinkTok;
      setTimeout(function () {
        if (tok !== thinkTok || over) return;
        var r = CS.think(st, difficulty);
        if (tok !== thinkTok || over) return;
        busy = false;
        if (!r || !r.move) { updateStatus(); return; }
        doMove(r.move);
      }, 260);
    }
    function undo() {
      if (!hist.length) return;
      thinkTok++; busy = false; over = false; resultShort = '';
      clearTimeout(hintTimer); hintEl.classList.remove('hot');
      hidePromo(); clearShake();
      while (hist.length) {
        var h = hist.pop();
        st = h.st; keys = h.keys; last = h.last;
        if (st.turn === HUMAN) break;
      }
      sel = -1; targets = {}; curLegal = [];
      overlay.hidden = true; overlay.className = 'ch-over g-over';
      paint(); setHint(); flashHint('已悔棋');
    }
    function newGame(quiet) {
      thinkTok++; busy = false; over = false; resultShort = '';
      clearTimeout(hintTimer); hintEl.classList.remove('hot');
      hidePromo(); clearShake();
      st = CS.start(); hist = []; keys = [CS.key(st)]; sel = -1; targets = {}; last = null; curLegal = [];
      overlay.hidden = true; overlay.className = 'ch-over g-over';
      paint(); setHint();
      if (!quiet) flashHint('新对局，你执白先行');
      measure();
    }

    // ---------- 交互 ----------
    function onTap(i) {
      if (busy || over || !promoEl.hidden) return;
      var p = st.b[i], opts = [], k;
      if (sel >= 0) {
        if (targets[i]) {
          for (k = 0; k < curLegal.length; k++) if (curLegal[k].f === sel && curLegal[k].t === i) opts.push(curLegal[k]);
          if (!opts.length) return;
          if (opts.length > 1 && opts[0].p) {   // 兵到底线：弹后/车/象/马四选
            pendingPromo = opts;
            promoEl.hidden = false; promoEl.className = 'ch-promo in';
            return;
          }
          sel = -1; targets = {};
          doMove(opts[0]);
          return;
        }
        if (p && CS.sideOf(p) === HUMAN) { if (i === sel) clearSel(); else selectSq(i); return; }
        clearSel(); return;
      }
      if (p && CS.sideOf(p) === HUMAN) selectSq(i);
    }
    gridEl.addEventListener('click', function (e) {
      var se = e.target.closest('.ch-sq');
      if (!se) return;
      onTap(+se.getAttribute('data-i'));
    });
    for (var pi = 0; pi < promoBtns.length; pi++) {
      (function (btn) {
        var p = btn.getAttribute('data-p');
        var lab = { q: '后', r: '车', b: '象', n: '马' }[p];
        btn.innerHTML = '<span class="ch-pc w">' + chPieceSvg('w', p) + '</span><em>' + lab + '</em>';
        btn.setAttribute('aria-label', '升变为' + lab);
        btn.addEventListener('click', function () {
          if (!pendingPromo) return;
          var pick = null;
          for (var k = 0; k < pendingPromo.length; k++) if (pendingPromo[k].p === p) pick = pendingPromo[k];
          if (!pick) return;
          sel = -1; targets = {};
          hidePromo();
          doMove(pick);
        });
      })(promoBtns[pi]);
    }
    promoCancel.addEventListener('click', function () { hidePromo(); clearSel(); });
    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === difficulty) return;
          difficulty = d; saveDiff(); updateStatus();
          flashHint('难度已切到「' + CH_DIFF_NAME[d] + '」');
        });
      })(segEls[si]);
    }
    undoBtn.addEventListener('click', undo);
    undoOverBtn.addEventListener('click', undo);
    againBtn.addEventListener('click', function () { newGame(true); flashHint('新对局，你执白先行'); });
    newBtn.addEventListener('click', function () { newGame(); });

    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; measure(); }
        else if (!isOpen) wasOpen = false;
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    newGame(true);
  }

  /* ---------- 中国象棋（手机端人机对战；你执红先行、AI 执黑；慢玩无计时，可悔棋；存档键 xz.xiangqi.ios.v1 只记难度）
     棋盘 9 列 × 10 行（行 0 黑方底线在上、行 9 红方底线在下），index = r*9+c；大写红、小写黑。
     规则完整：马蹩腿 / 象塞眼不过河 / 炮隔子吃 / 兵过河横走 / 九宫 / 将帅对脸；将死或困毙（无子可走）均判负；60 回合无吃子与三次重复判和。
     引擎（XiangqiEngine）：走法生成经 perft 标准数校验（初始局面 d1~d4 = 44 / 1920 / 79666 / 3290240）；AI 为 alpha-beta + 静态搜索。 ---------- */
  var XQ_GLYPH = { K: '帅', A: '仕', B: '相', N: '马', R: '车', C: '炮', P: '兵', k: '将', a: '士', b: '象', n: '马', r: '车', c: '炮', p: '卒' };
  var XQ_DIFF_NAME = { 1: '简单', 2: '普通', 3: '困难' };

  var XiangqiEngine = (function () {
    var MATE = 100000, INF = 1e9, nodes = 0;
    var VAL = { k: 6000, r: 900, c: 450, n: 400, b: 200, a: 200, p: 100 };

    function isRed(p) { return p >= 'A' && p <= 'Z'; }
    function sideOf(p) { return isRed(p) ? 'r' : 'b'; }
    function inBoard(r, c) { return r >= 0 && r < 10 && c >= 0 && c < 9; }
    function inPalace(side, r, c) { return c >= 3 && c <= 5 && (side === 'r' ? r >= 7 && r <= 9 : r >= 0 && r <= 2); }
    // 马：[行移, 列移, 马腿行偏移, 马腿列偏移]
    var KN = [[-2, -1, -1, 0], [-2, 1, -1, 0], [-1, -2, 0, -1], [-1, 2, 0, 1], [1, -2, 0, -1], [1, 2, 0, 1], [2, -1, 1, 0], [2, 1, 1, 0]];
    var RD = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    var AD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    var BD = [[-2, -2], [-2, 2], [2, -2], [2, 2]];

    function startState() {
      var rows = ['rnbakabnr', '.........', '.c.....c.', 'p.p.p.p.p', '.........', '.........', 'P.P.P.P.P', '.C.....C.', '.........', 'RNBAKABNR'];
      var b = [], r, c;
      for (r = 0; r < 10; r++) for (c = 0; c < 9; c++) b.push(rows[r].charAt(c) === '.' ? '' : rows[r].charAt(c));
      return { b: b, turn: 'r', half: 0, plies: 0 };
    }
    function cloneState(s) { return { b: s.b.slice(), turn: s.turn, half: s.half, plies: s.plies }; }
    // 文本棋盘：90 字符（'.' 为空，可带 '/' 分行），仅用于本地验收/调试载入残局
    function fromText(txt, turn) {
      var s = txt.replace(/\//g, ''), b = [], i, ch;
      for (i = 0; i < 90; i++) { ch = s.charAt(i); b.push(!ch || ch === '.' ? '' : ch); }
      return { b: b, turn: turn || 'r', half: 0, plies: 0 };
    }
    function posKey(s) { return s.b.join('') + s.turn; }
    function findKing(b, side) {
      var k = side === 'r' ? 'K' : 'k';
      for (var i = 0; i < 90; i++) if (b[i] === k) return i;
      return -1;
    }
    // 目标格 sq 是否被 by 方攻击：从 sq 向外定向扫描（车/炮/对脸四向射线 + 马/兵/士/象/将反查）
    function isAttacked(b, sq, by) {
      if (sq < 0) return false;
      var r = (sq / 9) | 0, c = sq % 9, nr, nc, p, d, k, cnt, hr, hc;
      var R = by === 'r' ? 'R' : 'r', C = by === 'r' ? 'C' : 'c', N = by === 'r' ? 'N' : 'n', P = by === 'r' ? 'P' : 'p',
          B = by === 'r' ? 'B' : 'b', A = by === 'r' ? 'A' : 'a', K = by === 'r' ? 'K' : 'k';
      // 车 / 炮 / 将帅对脸：第一个子若是车→被攻；越过第一个子（炮架）后第一个子若是炮→被攻；纵向第一个子若是对方将→对脸
      for (d = 0; d < 4; d++) {
        nr = r + RD[d][0]; nc = c + RD[d][1]; cnt = 0;
        while (inBoard(nr, nc)) {
          p = b[nr * 9 + nc];
          if (p) {
            if (cnt === 0) {
              if (p === R) return true;
              if (d < 2 && p === K) return true;
              cnt = 1;
            } else {
              if (p === C) return true;
              break;
            }
          }
          nr += RD[d][0]; nc += RD[d][1];
        }
      }
      // 将/帅贴身一格
      for (d = 0; d < 4; d++) {
        nr = r + RD[d][0]; nc = c + RD[d][1];
        if (inBoard(nr, nc) && b[nr * 9 + nc] === K) return true;
      }
      // 兵/卒：正面来的兵 + 已过河兵横向
      if (by === 'r') {
        if (r + 1 < 10 && b[(r + 1) * 9 + c] === P) return true;
        if (r <= 4 && ((c > 0 && b[r * 9 + c - 1] === P) || (c < 8 && b[r * 9 + c + 1] === P))) return true;
      } else {
        if (r - 1 >= 0 && b[(r - 1) * 9 + c] === P) return true;
        if (r >= 5 && ((c > 0 && b[r * 9 + c - 1] === P) || (c < 8 && b[r * 9 + c + 1] === P))) return true;
      }
      // 士：九宫内斜一格
      if (inPalace(by, r, c)) {
        for (d = 0; d < 4; d++) {
          nr = r + AD[d][0]; nc = c + AD[d][1];
          if (inBoard(nr, nc) && b[nr * 9 + nc] === A) return true;
        }
      }
      // 象：田字对角，塞眼不攻，且不能过河
      if (by === 'r' ? r >= 5 : r <= 4) {
        for (d = 0; d < 4; d++) {
          hr = r + BD[d][0]; hc = c + BD[d][1];
          if (inBoard(hr, hc) && b[hr * 9 + hc] === B && !b[(r + BD[d][0] / 2) * 9 + c + BD[d][1] / 2]) return true;
        }
      }
      // 马：日字，蹩马腿不攻
      for (k = 0; k < 8; k++) {
        hr = r - KN[k][0]; hc = c - KN[k][1];
        if (!inBoard(hr, hc) || b[hr * 9 + hc] !== N) continue;
        if (!b[(hr + KN[k][2]) * 9 + hc + KN[k][3]]) return true;
      }
      return false;
    }
    function inCheck(st) { return isAttacked(st.b, findKing(st.b, st.turn), st.turn === 'r' ? 'b' : 'r'); }

    function genPseudo(st) {
      var b = st.b, side = st.turn, ms = [], i, r, c, p, up, k, nr, nc, t, d, pr, pc;
      function push(nr, nc) {
        if (!inBoard(nr, nc)) return;
        var q = b[nr * 9 + nc];
        if (q && (isRed(q) ? 'r' : 'b') === side) return;
        ms.push({ f: i, t: nr * 9 + nc });
      }
      for (i = 0; i < 90; i++) {
        p = b[i]; if (!p || (isRed(p) ? 'r' : 'b') !== side) continue;
        r = (i / 9) | 0; c = i % 9; up = p.toUpperCase();
        if (up === 'K') {
          for (d = 0; d < 4; d++) { nr = r + RD[d][0]; nc = c + RD[d][1]; if (inPalace(side, nr, nc)) push(nr, nc); }
        } else if (up === 'A') {
          for (d = 0; d < 4; d++) { nr = r + AD[d][0]; nc = c + AD[d][1]; if (inPalace(side, nr, nc)) push(nr, nc); }
        } else if (up === 'B') {
          for (d = 0; d < 4; d++) {
            nr = r + BD[d][0]; nc = c + BD[d][1];
            if (!inBoard(nr, nc) || (side === 'r' ? nr < 5 : nr > 4)) continue;
            if (b[(r + BD[d][0] / 2) * 9 + c + BD[d][1] / 2]) continue;
            push(nr, nc);
          }
        } else if (up === 'N') {
          for (k = 0; k < 8; k++) {
            pr = r + KN[k][2]; pc = c + KN[k][3];
            if (!inBoard(pr, pc) || b[pr * 9 + pc]) continue;
            push(r + KN[k][0], c + KN[k][1]);
          }
        } else if (up === 'R') {
          for (d = 0; d < 4; d++) {
            nr = r + RD[d][0]; nc = c + RD[d][1];
            while (inBoard(nr, nc)) {
              t = b[nr * 9 + nc];
              if (t) { if ((isRed(t) ? 'r' : 'b') !== side) ms.push({ f: i, t: nr * 9 + nc }); break; }
              ms.push({ f: i, t: nr * 9 + nc });
              nr += RD[d][0]; nc += RD[d][1];
            }
          }
        } else if (up === 'C') {
          for (d = 0; d < 4; d++) {
            nr = r + RD[d][0]; nc = c + RD[d][1];
            while (inBoard(nr, nc)) {   // 炮架之前：只能走空位，不能吃
              if (b[nr * 9 + nc]) break;
              ms.push({ f: i, t: nr * 9 + nc });
              nr += RD[d][0]; nc += RD[d][1];
            }
            if (!inBoard(nr, nc)) continue;
            nr += RD[d][0]; nc += RD[d][1];   // 越过炮架，找第一个子
            while (inBoard(nr, nc)) {
              t = b[nr * 9 + nc];
              if (t) { if ((isRed(t) ? 'r' : 'b') !== side) ms.push({ f: i, t: nr * 9 + nc }); break; }
              nr += RD[d][0]; nc += RD[d][1];
            }
          }
        } else if (up === 'P') {
          if (side === 'r') {
            push(r - 1, c);
            if (r <= 4) { push(r, c - 1); push(r, c + 1); }   // 过河后可横走（红过河 = 行 ≤ 4）
          } else {
            push(r + 1, c);
            if (r >= 5) { push(r, c - 1); push(r, c + 1); }
          }
        }
      }
      return ms;
    }
    function applyMove(st, m) {
      var b = st.b.slice(), cap = b[m.t] !== '';
      b[m.t] = b[m.f]; b[m.f] = '';
      return { b: b, turn: st.turn === 'r' ? 'b' : 'r', half: cap ? 0 : st.half + 1, plies: st.plies + 1 };
    }
    function legalMoves(st) {
      var ps = genPseudo(st), out = [], i, ns, me = st.turn, opp = me === 'r' ? 'b' : 'r';
      for (i = 0; i < ps.length; i++) {
        ns = applyMove(st, ps[i]);
        if (!isAttacked(ns.b, findKing(ns.b, me), opp)) out.push(ps[i]);
      }
      return out;
    }

    // ---------- AI：子力 + 位置表（红方视角，90 格；黑方镜像取值） ----------
    var PST = (function () {
      var p = [], n = [], c = [], r = [], b = [], a = [], k = [], i, rr, cc, cw, cross;
      for (i = 0; i < 90; i++) {
        rr = (i / 9) | 0; cc = i % 9; cw = 4 - Math.abs(cc - 4);
        cross = rr <= 4;
        p.push(cross ? 70 + (4 - rr) * 12 + cw * 4 : (rr === 5 ? 10 : 0));   // 兵：过河加分，越逼近九宫越值钱，中路兵略贵
        n.push(cw * 5 + Math.max(0, 6 - rr) * 5 + (cross ? 14 : 0));        // 马：居中 + 过河
        c.push(cw * 5 + Math.max(0, 7 - rr) * 3 + (cross ? 6 : 0));         // 炮：中路 + 过河
        r.push(cw * 4 + Math.max(0, 7 - rr) * 3 + (cross ? 8 : 0));         // 车：居中 + 过河
        b.push(rr === 7 && cc === 4 ? 8 : ((rr === 5 && (cc === 2 || cc === 6)) ? 4 : 0));   // 象：中象位 / 过河象位略加
        a.push(rr === 8 && cc === 4 ? 10 : 0);                                                   // 士：撑中士位略加
        k.push(-Math.abs(rr - 9) * 16 - Math.abs(cc - 4) * 4);                                    // 将帅：宜留守底线，离开底线明显扣分
      }
      return { p: p, n: n, c: c, r: r, b: b, a: a, k: k };
    })();
    function evalRed(st) {
      var b = st.b, s = 0, i, p, lt, rr, cc, j;
      for (i = 0; i < 90; i++) {
        p = b[i]; if (!p) continue;
        lt = p.toLowerCase();
        if (isRed(p)) s += VAL[lt] + PST[lt][i];
        else { rr = (i / 9) | 0; cc = i % 9; j = (9 - rr) * 9 + cc; s -= VAL[lt] + PST[lt][j]; }
      }
      return s;
    }
    function evalSTM(st) { var e = evalRed(st); return st.turn === 'r' ? e : -e; }
    function moveScore(st, m) {
      var v = st.b[m.t], sc = 0;
      if (v) sc += 10000 + 10 * VAL[v.toLowerCase()] - VAL[st.b[m.f].toLowerCase()];
      return sc;
    }
    function orderMoves(st, ms) {
      var arr = [], i;
      for (i = 0; i < ms.length; i++) arr.push({ m: ms[i], s: moveScore(st, ms[i]) });
      arr.sort(function (a, b) { return b.s - a.s; });
      return arr;
    }
    // 静态搜索：只延伸吃子（限 8 层，防连环吃爆炸）
    function quiesce(st, alpha, beta, ply) {
      nodes++;
      var stand = evalSTM(st);
      if (ply > 8) return stand;
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      var ps = genPseudo(st), caps = [], i, m, ns, me = st.turn, opp = me === 'r' ? 'b' : 'r', sc;
      for (i = 0; i < ps.length; i++) {
        m = ps[i]; if (!st.b[m.t]) continue;
        ns = applyMove(st, m);
        if (isAttacked(ns.b, findKing(ns.b, me), opp)) continue;
        caps.push({ m: m, s: moveScore(st, m) });
      }
      caps.sort(function (a, b) { return b.s - a.s; });
      for (i = 0; i < caps.length; i++) {
        ns = applyMove(st, caps[i].m);
        sc = -quiesce(ns, -beta, -alpha, ply + 1);
        if (sc >= beta) return beta;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    function ab(st, depth, alpha, beta, ply) {
      nodes++;
      if (depth <= 0) return quiesce(st, alpha, beta, ply);
      var ms = legalMoves(st), ord, i, ns, sc;
      if (!ms.length) return -(MATE - ply);   // 象棋：将死或困毙都算负
      ord = orderMoves(st, ms);
      for (i = 0; i < ord.length; i++) {
        ns = applyMove(st, ord[i].m);
        sc = -ab(ns, depth - 1, -beta, -alpha, ply + 1);
        if (sc >= beta) return beta;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    // 三档：简单=1 层 + 大随机（会送子，适合新手）；普通=2 层 + 静态搜索；困难=3 层 + 静态搜索
    function think(st, level) {
      nodes = 0;
      var ms = legalMoves(st);
      if (!ms.length) return null;
      var depth = level >= 3 ? 3 : level, margin = level === 1 ? 80 : level === 2 ? 20 : 6;
      var ord = orderMoves(st, ms), i, sc, res = [], ns, best = -INF, pool;
      if (depth === 1) {
        for (i = 0; i < ord.length; i++) res.push({ m: ord[i].m, s: -evalSTM(applyMove(st, ord[i].m)) });
      } else {
        // 根节点每步都全窗口求精确分（同国际象棋踩过的坑：沿用收紧后的 alpha 会把败着和最佳分并列）
        for (i = 0; i < ord.length; i++) {
          ns = applyMove(st, ord[i].m);
          sc = -ab(ns, depth - 1, -INF, INF, 1);
          res.push({ m: ord[i].m, s: sc });
        }
      }
      for (i = 0; i < res.length; i++) if (res[i].s > best) best = res[i].s;
      pool = res.filter(function (x) { return x.s >= best - margin; });
      return { move: pool[Math.floor(Math.random() * pool.length)].m, score: best, nodes: nodes };
    }

    return {
      start: startState, clone: cloneState, fromText: fromText, key: posKey, isRed: isRed, sideOf: sideOf,
      legal: legalMoves, apply: applyMove, inCheck: inCheck, findKing: findKing, think: think, evalRed: evalRed,
      perft: function (st, d) {
        if (d === 0) return 1;
        var ms = legalMoves(st), n = 0, i;
        if (d === 1) return ms.length;
        for (i = 0; i < ms.length; i++) n += this.perft(applyMove(st, ms[i]), d - 1);
        return n;
      }
    };
  })();

  // 棋盘线稿（SVG 铺满棋盘：viewBox 以格心为整数坐标，-0.5..8.5 × -0.5..9.5 恰为 9×10 格）
  function xqBoardSvg() {
    var s = '', c, r, i, k, sx, sy, px, py, cx, cy, pts, d, thick;
    for (r = 0; r < 10; r++) s += '<line x1="0" y1="' + r + '" x2="8" y2="' + r + '"/>';
    for (c = 0; c < 9; c++) {
      if (c === 0 || c === 8) s += '<line x1="' + c + '" y1="0" x2="' + c + '" y2="9"/>';
      else s += '<line x1="' + c + '" y1="0" x2="' + c + '" y2="4"/><line x1="' + c + '" y1="5" x2="' + c + '" y2="9"/>';   // 河界断开
    }
    // 九宫斜线
    s += '<line x1="3" y1="0" x2="5" y2="2"/><line x1="5" y1="0" x2="3" y2="2"/><line x1="3" y1="7" x2="5" y2="9"/><line x1="5" y1="7" x2="3" y2="9"/>';
    // 炮位 / 兵位的十字花
    pts = [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]];
    thick = '<g fill="none" stroke="#8a6134" stroke-width="0.04" stroke-linecap="round">';
    for (i = 0; i < pts.length; i++) {
      cx = pts[i][0]; cy = pts[i][1];
      for (k = 0; k < 4; k++) {
        sx = (k & 1) ? 1 : -1; sy = (k & 2) ? 1 : -1;
        if ((cx === 0 && sx < 0) || (cx === 8 && sx > 0)) continue;
        px = cx + sx * 0.15; py = cy + sy * 0.15;
        d = 'M' + (px - sx * 0.17).toFixed(2) + ' ' + py + 'L' + px.toFixed(2) + ' ' + py + 'L' + px.toFixed(2) + ' ' + (py - sy * 0.17).toFixed(2);
        thick += '<path d="' + d + '"/>';
      }
    }
    thick += '</g>';
    return '<svg class="xq-lines" viewBox="-0.5 -0.5 9 10" preserveAspectRatio="none" aria-hidden="true">' +
      '<g fill="none" stroke="#8a6134" stroke-width="0.042" stroke-linecap="round">' + s + '</g>' + thick +
      '<rect x="-0.17" y="-0.17" width="8.34" height="9.34" rx="0.12" fill="none" stroke="#7a5329" stroke-width="0.085"/>' +
      '<text x="2" y="4.5" dy="0.2" text-anchor="middle" font-size="0.6" fill="#9a6b3a" fill-opacity="0.72" font-family="KaiTi,STKaiti,SimSun,serif" letter-spacing="0.34">楚 河</text>' +
      '<text x="6.35" y="4.5" dy="0.2" text-anchor="middle" font-size="0.6" fill="#9a6b3a" fill-opacity="0.72" font-family="KaiTi,STKaiti,SimSun,serif" letter-spacing="0.34">汉 界</text>' +
    '</svg>';
  }

  function xiangqiScr() {
    var cells = '', i, r, c;
    for (i = 0; i < 90; i++) {
      r = (i / 9) | 0; c = i % 9;
      cells += '<button type="button" class="xq-pt" data-i="' + i + '" aria-label="第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列"></button>';
    }
    return '<div class="scr xiangqi" id="scr-xiangqi">' + nav('主屏', '中国象棋') +
      '<div class="scr-body xq-body">' +
        '<div class="g-app xq-app">' +
          '<div class="xq-top">' +
            '<div class="xq-seg" role="group" aria-label="难度">' +
              '<button type="button" class="xq-segb" data-d="1">简单</button>' +
              '<button type="button" class="xq-segb" data-d="2">普通</button>' +
              '<button type="button" class="xq-segb" data-d="3">困难</button>' +
            '</div>' +
            '<span class="xq-status"><i class="xq-dot"></i><b class="xq-st-t">轮到你走棋</b></span>' +
          '</div>' +
          '<div class="xq-meta"><span class="xq-hint">点己方棋子选中，再点圆点落子</span><span class="xq-round">第 <b>1</b> 回合</span></div>' +
          '<div class="xq-board-wrap"><div class="xq-stage">' +
            '<div class="xq-board">' + xqBoardSvg() + '<div class="xq-grid">' + cells + '</div></div>' +
            '<div class="xq-over g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts"><button type="button" class="g-btn xq-again">再来一局</button><button type="button" class="g-btn xq-undo-over">悔棋</button></div>' +
            '</div></div>' +
          '</div></div>' +
          '<div class="xq-acts"><button type="button" class="g-btn xq-undo">悔棋</button><button type="button" class="g-btn g-new xq-new">新对局</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initXiangqi() {
    var el = document.getElementById('scr-xiangqi');
    if (!el || el.__xqInited) return;
    el.__xqInited = true;
    var CS = XiangqiEngine, KEY = 'xz.xiangqi.ios.v1', HUMAN = 'r', AI = 'b';
    var HINT0 = '点己方棋子选中，再点圆点或敌子落子';
    var app = el.querySelector('.xq-app'), wrapEl = el.querySelector('.xq-board-wrap');
    var gridEl = el.querySelector('.xq-grid');
    var ptEls = [].slice.call(el.querySelectorAll('.xq-pt'));
    var segEls = [].slice.call(el.querySelectorAll('.xq-segb'));
    var statusEl = el.querySelector('.xq-status'), stTxt = el.querySelector('.xq-st-t');
    var hintEl = el.querySelector('.xq-hint'), roundEl = el.querySelector('.xq-round b');
    var overlay = el.querySelector('.xq-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var againBtn = overlay.querySelector('.xq-again'), undoOverBtn = overlay.querySelector('.xq-undo-over');
    var undoBtn = el.querySelector('.xq-undo'), newBtn = el.querySelector('.xq-new');

    var st, hist = [], keys = [], sel = -1, targets = {}, last = null, curLegal = [];
    var busy = false, over = false, resultShort = '', difficulty = 2, thinkTok = 0, hintTimer = 0;

    // ---------- 存档：只记难度 ----------
    (function () {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}');
        var d = o && (o.d | 0);
        if (d >= 1 && d <= 3) difficulty = d;
      } catch (e) {}
    })();
    function saveDiff() { try { localStorage.setItem(KEY, JSON.stringify({ d: difficulty })); } catch (e) {} }

    // ---------- 棋盘自适应：9×10 格，格径取可用宽高的较小者，范围 24~48px ----------
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var M = 4;
      var s = Math.floor(Math.min((w - 2 * M) / 9, (h - 2 * M) / 10));
      if (s < 24) s = 24;
      if (s > 48) s = 48;
      app.style.setProperty('--xq-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 提示 / 状态 ----------
    function roundNo() { return Math.floor(st.plies / 2) + 1; }
    function baseHint() {
      if (over) return '';
      if (CS.inCheck(st)) return st.turn === HUMAN ? '将军！你的帅正被攻击，必须应将' : '将军！';
      return HINT0;
    }
    function setHint() { hintEl.textContent = baseHint(); }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        hintEl.classList.remove('hot');
        if (!over) setHint();
      }, 1400);
    }
    function updateStatus() {
      roundEl.textContent = roundNo();
      var msg, cls = '';
      if (over) { msg = resultShort; cls = 'over'; }
      else if (busy) { msg = 'AI 思考中…'; cls = 'think'; }
      else if (CS.inCheck(st)) { msg = '将军！该你应将'; cls = 'check'; }
      else if (st.turn === HUMAN) { msg = '轮到你走棋'; cls = ''; }
      else { msg = 'AI 走棋'; cls = 'think'; }
      stTxt.textContent = msg;
      statusEl.className = 'xq-status' + (cls ? ' ' + cls : '');
      undoBtn.disabled = !hist.length;
      undoOverBtn.disabled = !hist.length;
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === difficulty);
    }

    // ---------- 绘制 ----------
    function paint() {
      var checkSq = CS.inCheck(st) ? CS.findKing(st.b, st.turn) : -1, i, se, p, cls;
      for (i = 0; i < 90; i++) {
        se = ptEls[i]; p = st.b[i];
        cls = 'xq-pt';
        if (i === sel) cls += ' sel';
        if (targets[i]) cls += p ? ' cap' : ' mv';
        if (last && (i === last.f || i === last.t)) cls += ' last';
        if (i === checkSq) cls += ' chk';
        if (i === shakeSq) cls += ' shake';
        se.className = cls;
        if (se.__p !== p) {
          se.__p = p;
          se.innerHTML = p ? '<span class="xq-pc ' + (CS.isRed(p) ? 'r' : 'b') + '">' + XQ_GLYPH[p] + '</span>' : '';
        }
      }
      updateStatus();
    }
    // 被将军时帅/将抖一下：只在走完一步进入将军状态时调用一次
    var shakeTimer = 0, shakeSq = -1;
    function clearShake() {
      clearTimeout(shakeTimer);
      if (shakeSq >= 0) ptEls[shakeSq].classList.remove('shake');
      shakeSq = -1;
    }
    function shakeKing() {
      var k = CS.inCheck(st) ? CS.findKing(st.b, st.turn) : -1, node = k >= 0 ? ptEls[k] : null, i;
      if (!node) return;
      clearTimeout(shakeTimer);
      for (i = 0; i < 90; i++) ptEls[i].classList.remove('shake');
      void node.offsetWidth;   // 强制回流，保证连续两次被将军也能重新触发动画
      shakeSq = k;
      node.classList.add('shake');
      shakeTimer = setTimeout(function () { node.classList.remove('shake'); if (shakeSq === k) shakeSq = -1; }, 500);
    }
    function clearSel() { sel = -1; targets = {}; paint(); }
    function selectSq(i) {
      sel = i; targets = {};
      curLegal = CS.legal(st);
      for (var k = 0; k < curLegal.length; k++) if (curLegal[k].f === i) targets[curLegal[k].t] = 1;
      paint();
    }

    // ---------- 回合与胜负 ----------
    function pushHist() {
      hist.push({ st: st, keys: keys.slice(), last: last ? { f: last.f, t: last.t } : null });
      if (hist.length > 240) hist.shift();
    }
    function keyCount(k) { var n = 0; for (var i = 0; i < keys.length; i++) if (keys[i] === k) n++; return n; }
    function doMove(m) {
      pushHist();
      last = { f: m.f, t: m.t };
      st = CS.apply(st, m);
      keys.push(CS.key(st));
      sel = -1; targets = {};
      paint();
      shakeKing();
      afterMove();
    }
    function afterMove() {
      var ms = CS.legal(st), k;
      if (!ms.length) {
        // 象棋规则：将死（被将且无解）与困毙（未被将但无子可走）都判走子方负
        finish(st.turn === HUMAN ? 'lose' : 'win', CS.inCheck(st) ? '将死' : '困毙');
        return;
      }
      if (st.half >= 120) { finish('draw', '60 回合无吃子'); return; }
      k = CS.key(st);
      if (keyCount(k) >= 3) { finish('draw', '三次重复局面'); return; }
      setHint();
      if (st.turn === AI) scheduleAI();
    }
    function finish(kind, how) {
      over = true; busy = false; thinkTok++;
      resultShort = kind === 'win' ? '你赢了' : kind === 'lose' ? '你输了' : '和棋';
      var title, sub, dl = XQ_DIFF_NAME[difficulty];
      if (kind === 'win') { title = how === '将死' ? '将死！你赢了' : '困毙！你赢了'; sub = '第 ' + roundNo() + ' 回合 · ' + dl + '难度'; }
      else if (kind === 'lose') {
        title = how === '将死' ? '被将死了' : '被困毙了';
        sub = '第 ' + roundNo() + ' 回合 · ' + dl + '难度，悔一步再来';
      } else { title = '和棋'; sub = how + '，判和'; }
      overTitle.textContent = title;
      overSub.textContent = sub;
      overlay.className = 'xq-over g-over ' + kind;
      overlay.hidden = false;
      void overlay.offsetWidth;
      overlay.classList.add('in');
      hintEl.textContent = kind === 'win' ? '漂亮！点「再来一局」继续' : kind === 'lose' ? '别灰心，也可以「悔棋」重来' : '势均力敌，和棋收场';
      hintEl.classList.remove('hot');
      clearTimeout(hintTimer);
      paint();
    }
    function scheduleAI() {
      busy = true; updateStatus();
      var tok = ++thinkTok;
      setTimeout(function () {
        if (tok !== thinkTok || over) return;
        var r = CS.think(st, difficulty);
        if (tok !== thinkTok || over) return;
        busy = false;
        if (!r || !r.move) { updateStatus(); return; }
        doMove(r.move);
      }, 260);
    }
    function undo() {
      if (!hist.length) return;
      thinkTok++; busy = false; over = false; resultShort = '';
      clearTimeout(hintTimer); hintEl.classList.remove('hot');
      clearShake();
      while (hist.length) {
        var h = hist.pop();
        st = h.st; keys = h.keys; last = h.last;
        if (st.turn === HUMAN) break;
      }
      sel = -1; targets = {}; curLegal = [];
      overlay.hidden = true; overlay.className = 'xq-over g-over';
      paint(); setHint(); flashHint('已悔棋');
      if (st.turn === AI) scheduleAI();   // 兜底：仅当起始即轮到 AI 的残局（本地调试）悔棋后会停在 AI 回合
    }
    function newGame(quiet) {
      thinkTok++; busy = false; over = false; resultShort = '';
      clearTimeout(hintTimer); hintEl.classList.remove('hot');
      clearShake();
      st = CS.start(); hist = []; keys = [CS.key(st)]; sel = -1; targets = {}; last = null; curLegal = [];
      overlay.hidden = true; overlay.className = 'xq-over g-over';
      paint(); setHint();
      if (!quiet) flashHint('新对局，你执红先行');
      measure();
    }

    // ---------- 交互 ----------
    function onTap(i) {
      if (busy || over) return;
      var p = st.b[i], k;
      if (sel >= 0) {
        if (targets[i]) {
          for (k = 0; k < curLegal.length; k++) if (curLegal[k].f === sel && curLegal[k].t === i) break;
          if (k >= curLegal.length) return;
          var m = curLegal[k];
          sel = -1; targets = {};
          doMove(m);
          return;
        }
        if (p && CS.sideOf(p) === HUMAN) { if (i === sel) clearSel(); else selectSq(i); return; }
        clearSel(); return;
      }
      if (p && CS.sideOf(p) === HUMAN) selectSq(i);
    }
    gridEl.addEventListener('click', function (e) {
      var se = e.target.closest('.xq-pt');
      if (!se) return;
      onTap(+se.getAttribute('data-i'));
    });
    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === difficulty) return;
          difficulty = d; saveDiff(); updateStatus();
          flashHint('难度已切到「' + XQ_DIFF_NAME[d] + '」');
        });
      })(segEls[si]);
    }
    undoBtn.addEventListener('click', undo);
    undoOverBtn.addEventListener('click', undo);
    againBtn.addEventListener('click', function () { newGame(true); flashHint('新对局，你执红先行'); });
    newBtn.addEventListener('click', function () { newGame(); });

    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; measure(); }
        else if (!isOpen) wasOpen = false;
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    newGame(true);
  }

  /* ---------- 连连看（手机端；慢玩无计时，点两张相同图案、连线拐弯 ≤2 次即可消掉；存档键 xz.lianlian.ios.v1 只记关卡进度）
     图案用 12 种水果 emoji（象牙麻将牌式圆角牌面）；棋盘用 (rows+2)×(cols+2) 的「环」表示，最外一圈恒为空可绕行盘外。
     引擎 LlkEngine：findPath（0/1/2 拐点，route1 + 从起点沿行列展开一层）、findPair（全盘可连对）、makeBoard / shuffleTiles（洗牌后保证至少有一对可连）。 ---------- */
  var LLK_TILES = ['🍎', '🍊', '🍋', '🍇', '🍉', '🍓', '🍑', '🍒', '🥝', '🍍', '🥥', '🍌'];
  function llkSpec(l) {
    var n = Math.max(1, l | 0);
    var cfg = [
      { rows: 8, cols: 6, kinds: 6 },    // 48 张 · 24 对
      { rows: 8, cols: 7, kinds: 7 },    // 56 张 · 28 对
      { rows: 8, cols: 8, kinds: 8 },    // 64 张 · 32 对
      { rows: 9, cols: 8, kinds: 9 },    // 72 张 · 36 对
      { rows: 10, cols: 8, kinds: 10 }   // 80 张 · 40 对（之后保持 8×10，图案种类逐步加到 12）
    ];
    if (n <= cfg.length) return cfg[n - 1];
    return { rows: 10, cols: 8, kinds: Math.min(12, 11 + Math.floor((n - 6) / 2)) };
  }
  var LlkEngine = (function () {
    // 盘面用 (rows+2)×(cols+2) 的「环」表示：最外一圈恒为空（-1），连线可以绕出盘外；内部 1..rows / 1..cols 放图案编号 0..kinds-1
    var GAP = 0.32;   // 绕盘外路线离棋盘边缘的偏移量（单位：格）
    function makeGrid(rows, cols) {
      var W = cols + 2, H = rows + 2, g = new Array(W * H);
      for (var i = 0; i < g.length; i++) g[i] = -1;
      return g;
    }
    function shuffleArr(a, rnd) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1)), t = a[i];
        a[i] = a[j]; a[j] = t;
      }
    }
    // 同行/同列两点之间（不含两端）是否全是空格
    function segClear(g, W, r1, c1, r2, c2) {
      var i;
      if (r1 === r2) {
        var a = Math.min(c1, c2), b = Math.max(c1, c2);
        for (i = a + 1; i < b; i++) if (g[r1 * W + i] >= 0) return false;
        return true;
      }
      if (c1 === c2) {
        var x = Math.min(r1, r2), y = Math.max(r1, r2);
        for (i = x + 1; i < y; i++) if (g[i * W + c1] >= 0) return false;
        return true;
      }
      return false;
    }
    // 0 或 1 个拐点的路线：返回折点数组 [[r,c],...]（含首尾），连不上返回 null
    function route1(g, W, r1, c1, r2, c2) {
      if (r1 === r2 && c1 === c2) return null;
      if (r1 === r2 && segClear(g, W, r1, c1, r2, c2)) return [[r1, c1], [r2, c2]];
      if (c1 === c2 && segClear(g, W, r1, c1, r2, c2)) return [[r1, c1], [r2, c2]];
      if (r1 !== r2 && c1 !== c2) {
        if (g[r1 * W + c2] < 0 && segClear(g, W, r1, c1, r1, c2) && segClear(g, W, r1, c2, r2, c2)) return [[r1, c1], [r1, c2], [r2, c2]];
        if (g[r2 * W + c1] < 0 && segClear(g, W, r1, c1, r2, c1) && segClear(g, W, r2, c1, r2, c2)) return [[r1, c1], [r2, c1], [r2, c2]];
      }
      return null;
    }
    // 两格之间能否连上（同种图案、≤2 个拐点、可绕盘外一圈）；返回起点→拐点→终点的坐标数组，否则 null
    function findPath(g, rows, cols, r1, c1, r2, c2) {
      if (r1 === r2 && c1 === c2) return null;
      var W = cols + 2;
      var va = g[r1 * W + c1], vb = g[r2 * W + c2];
      if (va < 0 || vb < 0 || va !== vb) return null;
      var p = route1(g, W, r1, c1, r2, c2);
      if (p) return p;
      var c, r, sub;
      // 第一段在 a 所在行横着走到空格 p，再由 p 用 ≤1 拐点连到 b（合计 ≤2 拐点）
      for (c = 0; c <= cols + 1; c++) {
        if (c === c1 || g[r1 * W + c] >= 0) continue;
        if (!segClear(g, W, r1, c1, r1, c)) continue;
        sub = route1(g, W, r1, c, r2, c2);
        if (sub) return [[r1, c1]].concat(sub);
      }
      // 第一段在 a 所在列竖着走到空格 p
      for (r = 0; r <= rows + 1; r++) {
        if (r === r1 || g[r * W + c1] >= 0) continue;
        if (!segClear(g, W, r1, c1, r, c1)) continue;
        sub = route1(g, W, r, c1, r2, c2);
        if (sub) return [[r1, c1]].concat(sub);
      }
      return null;
    }
    // 全盘找一对可连的同种图案：{a:{r,c}, b:{r,c}, path} 或 null
    function findPair(g, rows, cols) {
      var W = cols + 2, r, c, i, j, p, list = [];
      for (r = 1; r <= rows; r++) {
        for (c = 1; c <= cols; c++) {
          if (g[r * W + c] >= 0) list.push({ r: r, c: c, v: g[r * W + c] });
        }
      }
      for (i = 0; i < list.length; i++) {
        for (j = i + 1; j < list.length; j++) {
          if (list[i].v !== list[j].v) continue;
          p = findPath(g, rows, cols, list[i].r, list[i].c, list[j].r, list[j].c);
          if (p) return { a: { r: list[i].r, c: list[i].c }, b: { r: list[j].r, c: list[j].c }, path: p };
        }
      }
      return null;
    }
    // 开局：每种图案成对放入，洗匀后要求至少有一对可连
    function makeBoard(rows, cols, kinds, rnd) {
      rnd = rnd || Math.random;
      var W = cols + 2, pairs = (rows * cols) / 2, pool = [], p, t, r, c, g;
      for (p = 0; p < pairs; p++) { var k = p % kinds; pool.push(k, k); }
      for (t = 0; t < 80; t++) {
        shuffleArr(pool, rnd);
        g = makeGrid(rows, cols);
        for (r = 1; r <= rows; r++) for (c = 1; c <= cols; c++) g[r * W + c] = pool[(r - 1) * cols + (c - 1)];
        if (findPair(g, rows, cols)) return g;
      }
      return g;
    }
    // 重排剩余图案（位置不变、只换图案），要求重排后至少有一对可连；成功返回 true，全失败（极少）返回 false 并还原
    function shuffleTiles(g, rows, cols, rnd) {
      rnd = rnd || Math.random;
      var W = cols + 2, pos = [], vals = [], r, c, t, i, j;
      for (r = 1; r <= rows; r++) for (c = 1; c <= cols; c++) {
        if (g[r * W + c] >= 0) { pos.push(r * W + c); vals.push(g[r * W + c]); }
      }
      if (vals.length < 2) return false;
      var saved = vals.slice();
      for (t = 0; t < 120; t++) {
        shuffleArr(vals, rnd);
        for (i = 0; i < pos.length; i++) g[pos[i]] = vals[i];
        if (findPair(g, rows, cols)) return true;
      }
      for (j = 0; j < pos.length; j++) g[pos[j]] = saved[j];
      return false;
    }
    return { GAP: GAP, makeGrid: makeGrid, makeBoard: makeBoard, findPath: findPath, findPair: findPair, shuffleTiles: shuffleTiles };
  })();

  function lianlianScr() {
    return '<div class="scr lianlian" id="scr-lianlian">' + nav('主屏', '连连看') +
      '<div class="scr-body llk-body">' +
        '<div class="g-app llk-app">' +
          '<div class="llk-top">' +
            '<span class="llk-pill">第 <b class="llk-lv">1</b> 关</span>' +
            '<span class="llk-pill">剩余 <b class="llk-left">0</b> 对</span>' +
            '<span class="llk-pill">已连 <b class="llk-done">0</b> 对</span>' +
          '</div>' +
          '<div class="llk-meta"><span class="llk-hint">点两张相同图案，拐弯不超过两次就能连掉</span><span class="llk-total">共 <b>0</b> 对</span></div>' +
          '<div class="llk-board-wrap"><div class="llk-stage">' +
            '<div class="llk-board"><div class="llk-grid"></div></div>' +
            '<svg class="llk-lines" aria-hidden="true"></svg>' +
          '</div>' +
            '<div class="llk-over g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts"><button type="button" class="g-btn llk-next">下一关</button><button type="button" class="g-btn g-again">再玩一次</button></div>' +
            '</div></div>' +
          '</div>' +
          '<div class="llk-acts">' +
            '<button type="button" class="g-btn llk-hint-btn">提示</button>' +
            '<button type="button" class="g-btn llk-shuf-btn">重排</button>' +
            '<button type="button" class="g-btn g-new llk-new">重开本关</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initLianlian() {
    var el = document.getElementById('scr-lianlian');
    if (!el || el.__llkInited) return;
    el.__llkInited = true;

    var KEY = 'xz.lianlian.ios.v1', GAP = LlkEngine.GAP;
    var HINT0 = '点两张相同图案，拐弯不超过两次就能连掉';
    var app = el.querySelector('.llk-app'), wrapEl = el.querySelector('.llk-board-wrap');
    var gridEl = el.querySelector('.llk-grid'), svgEl = el.querySelector('.llk-lines');
    var lvEl = el.querySelector('.llk-lv'), leftEl = el.querySelector('.llk-left'), doneEl = el.querySelector('.llk-done'), totalEl = el.querySelector('.llk-total b');
    var hintEl = el.querySelector('.llk-hint');
    var overlay = el.querySelector('.llk-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var nextBtn = el.querySelector('.llk-next'), againBtn = overlay.querySelector('.g-again');
    var hintBtn = el.querySelector('.llk-hint-btn'), shufBtn = el.querySelector('.llk-shuf-btn'), newBtn = el.querySelector('.llk-new');

    var lv = 1, savedLv = 1, cleared = 0, rows = 8, cols = 6, kinds = 6, W = 10;
    var g = null, pairsTotal = 0, pairsLeft = 0;
    var sel = null;            // 已选中的内层坐标 {r,c}
    var cells = [];            // 环坐标 → 按钮元素（cells[r*W+c]）
    var busy = false, over = false;
    var gen = 0, timers = [], hintTimer = 0, tipTimer = 0;

    // ---------- 存储 ----------
    function readSave() {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        return { lv: Math.max(1, o.lv | 0 || 1), cleared: Math.max(0, o.cleared | 0 || 0) };
      } catch (e) { return { lv: 1, cleared: 0 }; }
    }
    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify({ lv: savedLv, cleared: cleared })); } catch (e) {}
    }

    // ---------- 计时器（重开/换关时统一清掉，旧回调凭 gen 失效） ----------
    function later(fn, ms) {
      var g0 = gen;
      var id = setTimeout(function () { if (g0 === gen) fn(); }, ms);
      timers.push(id);
    }
    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
      gen++;
    }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        hintEl.classList.remove('hot');
        if (!over) hintEl.textContent = HINT0;
      }, 1500);
    }

    // ---------- 棋盘自适应：格径取可用宽高的较小者，范围 22~56px ----------
    function measure() {
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var s = Math.floor(Math.min(w / (cols + 2 * GAP), h / (rows + 2 * GAP)));
      if (s < 22) s = 22;
      if (s > 56) s = 56;
      app.style.setProperty('--llk-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    // ---------- 建盘 ----------
    function buildDom() {
      gridEl.innerHTML = '';
      gridEl.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
      gridEl.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)';
      cells = new Array(W * (rows + 2));
      var frag = document.createDocumentFragment();
      for (var r = 1; r <= rows; r++) {
        for (var c = 1; c <= cols; c++) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'llk-cell';
          b.setAttribute('data-r', r); b.setAttribute('data-c', c);
          b.setAttribute('aria-label', '第 ' + r + ' 行第 ' + c + ' 列');
          b.innerHTML = '<span class="llk-t"></span>';
          cells[r * W + c] = b;
          frag.appendChild(b);
        }
      }
      gridEl.appendChild(frag);
      svgEl.setAttribute('viewBox', (-GAP) + ' ' + (-GAP) + ' ' + (cols + 2 * GAP) + ' ' + (rows + 2 * GAP));
      svgEl.innerHTML = '';
    }
    function updateTop() {
      lvEl.textContent = lv;
      leftEl.textContent = pairsLeft;
      doneEl.textContent = pairsTotal - pairsLeft;
      totalEl.textContent = pairsTotal;
    }

    // ---------- 选中 / 提示高亮 ----------
    function clearSel() {
      if (sel) {
        var b = cells[sel.r * W + sel.c];
        if (b) b.classList.remove('sel');
      }
      sel = null;
    }
    function setSel(p) {
      clearSel();
      if (p) {
        sel = p;
        var b = cells[p.r * W + p.c];
        if (b) b.classList.add('sel');
      }
    }
    function clearTips() {
      clearTimeout(tipTimer);
      var t = el.querySelectorAll('.llk-cell.tip');
      for (var i = 0; i < t.length; i++) t[i].classList.remove('tip');
    }

    // ---------- 连线 ----------
    // 环坐标 → 连线坐标（单位：格；棋盘内格心在 c-0.5，最外圈绕行线在 -GAP / cols+GAP）
    function pxOf(c) { return c === 0 ? -GAP : c === cols + 1 ? cols + GAP : c - 0.5; }
    function pyOf(r) { return r === 0 ? -GAP : r === rows + 1 ? rows + GAP : r - 0.5; }
    function drawPath(path) {
      var pts = [];
      for (var i = 0; i < path.length; i++) pts.push(pxOf(path[i][1]) + ',' + pyOf(path[i][0]));
      svgEl.innerHTML = '<polyline class="llk-line" pathLength="1" points="' + pts.join(' ') + '"/>';
    }

    // ---------- 消除一对 ----------
    function onMatch(r1, c1, r2, c2, path) {
      var ia = r1 * W + c1, ib = r2 * W + c2;
      var ba = cells[ia], bb = cells[ib];
      g[ia] = -1; g[ib] = -1;
      pairsLeft--;
      setSel(null);
      busy = true;
      drawPath(path);
      updateTop();
      later(function () {
        if (ba) ba.classList.add('pop');
        if (bb) bb.classList.add('pop');
      }, 190);
      later(function () {
        svgEl.innerHTML = '';
        busy = false;
        afterMatch();
      }, 470);
    }
    function afterMatch() {
      if (pairsLeft <= 0) { settleWin(); return; }
      if (!LlkEngine.findPair(g, rows, cols)) {
        doShuffle();
        flashHint('没有能连的图案了，已自动重排');
      }
    }
    function doShuffle() {
      clearSel();
      clearTips();
      LlkEngine.shuffleTiles(g, rows, cols, Math.random);
      var r, c, i, b, k;
      for (r = 1; r <= rows; r++) {
        for (c = 1; c <= cols; c++) {
          i = r * W + c; b = cells[i];
          if (!b || g[i] < 0) continue;
          b.firstChild.textContent = LLK_TILES[g[i]];
          b.classList.remove('sel', 'shake', 'tip');
          b.classList.add('in');
        }
      }
      later(function () {
        var ins = el.querySelectorAll('.llk-cell.in');
        for (k = 0; k < ins.length; k++) ins[k].classList.remove('in');
      }, 260);
    }

    // ---------- 过关 ----------
    function settleWin() {
      over = true; busy = false;
      cleared = Math.max(cleared, lv);
      savedLv = Math.max(savedLv, lv + 1);
      persist();
      overlay.classList.remove('lose', 'in');
      overlay.classList.add('win');
      overTitle.textContent = '过关！';
      overSub.textContent = '第 ' + lv + ' 关 · 一共连了 ' + pairsTotal + ' 对 · ' + kinds + ' 种图案';
      overlay.hidden = false;
      void overlay.offsetWidth;
      overlay.classList.add('in');
      hintBtn.disabled = true; shufBtn.disabled = true;
      hintEl.classList.remove('hot');
      hintEl.textContent = '过关啦，点「下一关」继续';
      updateTop();
    }

    function startLevel(l) {
      clearTimers();
      clearTimeout(hintTimer);
      clearTimeout(tipTimer);
      lv = Math.max(1, l | 0);
      var spec = llkSpec(lv);
      rows = spec.rows; cols = spec.cols; kinds = spec.kinds; W = cols + 2;
      pairsTotal = (rows * cols) / 2; pairsLeft = pairsTotal;
      sel = null; busy = false; over = false;
      g = LlkEngine.makeBoard(rows, cols, kinds, Math.random);
      app.style.setProperty('--llk-cols', cols);
      app.style.setProperty('--llk-rows', rows);
      overlay.hidden = true; overlay.className = 'llk-over g-over';
      hintBtn.disabled = false; shufBtn.disabled = false;
      hintEl.textContent = HINT0; hintEl.classList.remove('hot');
      buildDom();
      for (var r = 1; r <= rows; r++) {
        for (var c = 1; c <= cols; c++) {
          var b = cells[r * W + c];
          b.firstChild.textContent = LLK_TILES[g[r * W + c]];
          b.classList.add('in');
        }
      }
      later(function () {
        var ins = el.querySelectorAll('.llk-cell.in');
        for (var i = 0; i < ins.length; i++) ins[i].classList.remove('in');
      }, 300);
      updateTop();
      measure();
    }

    // ---------- 交互：点两张相同的图案 ----------
    gridEl.addEventListener('click', function (e) {
      if (busy || over) return;
      var b = e.target.closest('.llk-cell');
      if (!b) return;
      var r = +b.getAttribute('data-r'), c = +b.getAttribute('data-c');
      var i = r * W + c;
      if (!(g[i] >= 0)) return;
      if (!sel) { setSel({ r: r, c: c }); return; }
      if (sel.r === r && sel.c === c) { clearSel(); return; }
      var ia = sel.r * W + sel.c;
      if (g[ia] !== g[i]) { setSel({ r: r, c: c }); return; }   // 不同图案：改选新点的这张
      var path = LlkEngine.findPath(g, rows, cols, sel.r, sel.c, r, c);
      if (!path) {
        // 同种图案但被挡住：两张一起轻抖，保留原选中，让玩家换一张搭档再试
        var ba = cells[ia];
        b.classList.add('shake'); if (ba) ba.classList.add('shake');
        flashHint('这两张连不上，换一条路试试');
        later(function () {
          b.classList.remove('shake'); if (ba) ba.classList.remove('shake');
        }, 320);
        return;
      }
      clearTips();
      onMatch(sel.r, sel.c, r, c, path);
    });

    hintBtn.addEventListener('click', function () {
      if (busy || over) return;
      clearTips();
      var pr = LlkEngine.findPair(g, rows, cols);
      if (!pr) { doShuffle(); flashHint('没有能连的图案了，已自动重排'); return; }
      var ba = cells[pr.a.r * W + pr.a.c], bb = cells[pr.b.r * W + pr.b.c];
      if (ba) ba.classList.add('tip');
      if (bb) bb.classList.add('tip');
      flashHint('试试发光的这两张');
      tipTimer = setTimeout(function () { clearTips(); }, 2200);
    });
    shufBtn.addEventListener('click', function () {
      if (busy || over) return;
      doShuffle();
      flashHint('已重排剩下的图案');
    });
    newBtn.addEventListener('click', function () {
      startLevel(lv);
      flashHint('重新开始本关，慢慢来');
    });
    nextBtn.addEventListener('click', function () {
      if (!over) return;
      startLevel(lv + 1);
    });
    againBtn.addEventListener('click', function () {
      if (!over) return;
      startLevel(lv);
    });

    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; measure(); }
        else if (!isOpen) wasOpen = false;
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }


    var sv = readSave();
    savedLv = sv.lv; cleared = sv.cleared || 0;
    startLevel(savedLv);
  }


  /* ---------- 推箱子（手机端；慢玩无计时，方向键或滑动棋盘走路，把箱子推到圆点；存档键 xz.sokoban.ios.v1 只记关卡进度）
     16 关手工小图（1/2 箱入门 → 4 箱带墙），全部经 BFS 求解器验证可解；引擎 SokoEngine 维护字符地格 + 箱子数组，
     每步存快照可撤销，推箱不能穿墙/顶箱。过关遮罩与进度续存同连连看。 ---------- */
  var SOKO_LEVELS = [
    ["#######", "#     #", "# @$. #", "#     #", "#######"],
    ["#######", "#  @  #", "#  $  #", "#  .  #", "#     #", "#######"],
    ["########", "#      #", "#  @   #", "#  $$  #", "#  ..  #", "#      #", "########"],
    ["########", "#  #   #", "#  $  .#", "#  @   #", "#  #   #", "########"],
    ["########", "#  #   #", "#  $   #", "# @  . #", "#      #", "########"],
    ["########", "#      #", "#  $   #", "# .#   #", "#  @   #", "########"],
    ["########", "#      #", "# $  . #", "# .  $ #", "#  @   #", "########"],
    ["#########", "#       #", "# $ $   #", "# . .   #", "#  @#   #", "#########"],
    ["########", "#      #", "#  $   #", "# .  . #", "#  $   #", "#  @   #", "########"],
    ["#########", "#       #", "#  $#   #", "#  . $  #", "#  @ .  #", "#       #", "#########"],
    ["########", "#      #", "# $$$  #", "# ...  #", "#  @   #", "########"],
    ["########", "#      #", "# $#   #", "#  .$  #", "# @  . #", "########"],
    ["#########", "#       #", "# $$$$  #", "# ....  #", "#  @    #", "#########"],
    ["#########", "#   #   #", "# $   . #", "#  ###  #", "# .   $ #", "#   @   #", "#########"],
    ["##########", "#        #", "#  $$$$  #", "#  ....  #", "#   @    #", "##########"],
    ["#########", "#       #", "#  $$$  #", "#  #..  #", "#   .   #", "#  @    #", "#########"]
  ];

  var SokoEngine = (function () {
    var DIRS = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
    function key(r, c) { return r + ',' + c; }
    function parse(map) {
      var rows = map.length, cols = map[0].length, cells = [];
      var boxes = [], goals = [], goalSet = {}, player = null;
      for (var r = 0; r < rows; r++) {
        var line = [];
        for (var c = 0; c < cols; c++) {
          var ch = map[r].charAt(c);
          if (ch === '#') line.push('#');
          else {
            line.push(' ');
            if (ch === '.' || ch === '+' || ch === '*') { goals.push({ r: r, c: c }); goalSet[key(r, c)] = 1; }
            if (ch === '$' || ch === '*') boxes.push({ r: r, c: c });
            if (ch === '@' || ch === '+') player = { r: r, c: c };
          }
        }
        cells.push(line);
      }
      return { rows: rows, cols: cols, cells: cells, boxes: boxes, goals: goals, goalSet: goalSet, player: player };
    }
    function clone(st) {
      return {
        rows: st.rows, cols: st.cols,
        cells: st.cells.map(function (row) { return row.slice(); }),
        boxes: st.boxes.map(function (b) { return { r: b.r, c: b.c }; }),
        goals: st.goals, goalSet: st.goalSet,
        player: { r: st.player.r, c: st.player.c }
      };
    }
    function boxAt(st, r, c) {
      for (var i = 0; i < st.boxes.length; i++) if (st.boxes[i].r === r && st.boxes[i].c === c) return i;
      return -1;
    }
    function step(st, dir) {
      var d = DIRS[dir];
      if (!d) return { ok: false };
      var nr = st.player.r + d[0], nc = st.player.c + d[1];
      if (nr < 0 || nr >= st.rows || nc < 0 || nc >= st.cols || st.cells[nr][nc] === '#') return { ok: false, why: 'wall' };
      var pushed = false, bi = boxAt(st, nr, nc);
      if (bi > -1) {
        var br = nr + d[0], bc = nc + d[1];
        if (br < 0 || br >= st.rows || bc < 0 || bc >= st.cols || st.cells[br][bc] === '#' || boxAt(st, br, bc) > -1) {
          return { ok: false, why: 'block' };
        }
        st.boxes[bi] = { r: br, c: bc };
        pushed = true;
      }
      st.player = { r: nr, c: nc };
      var win = st.boxes.every(function (b) { return !!st.goalSet[key(b.r, b.c)]; });
      return { ok: true, pushed: pushed, win: win };
    }
    return { parse: parse, clone: clone, step: step, key: key };
  })();

  function sokobanScr() {
    var pad = [['U', '↑', 'sb-u'], ['L', '←', 'sb-l'], ['D', '↓', 'sb-d'], ['R', '→', 'sb-r']].map(function (p) {
      return '<button type="button" class="sb-pad-btn ' + p[2] + '" data-sbdir="' + p[0] + '" aria-label="' + p[1] + '">' + p[1] + '</button>';
    }).join('');
    return '<div class="scr sokoban" id="scr-sokoban">' + nav('主屏', '推箱子') +
      '<div class="scr-body sb-body">' +
        '<div class="g-app sb-app">' +
          '<div class="sb-top">' +
            '<span class="sb-pill">第 <b class="sb-lv">1</b> 关</span>' +
            '<span class="sb-pill">步数 <b class="sb-moves">0</b></span>' +
            '<span class="sb-pill">推箱 <b class="sb-push">0</b></span>' +
            '<span class="sb-pill">剩 <b class="sb-left">0</b> 箱</span>' +
          '</div>' +
          '<div class="sb-meta"><span class="sb-hint">方向键或滑动棋盘移动，把箱子推到圆点上</span><span class="sb-total">共 <b>16</b> 关</span></div>' +
          '<div class="sb-board-wrap"><div class="sb-board"></div>' +
            '<div class="sb-over g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts"><button type="button" class="g-btn sb-next">下一关</button><button type="button" class="g-btn g-again">再玩一次</button></div>' +
            '</div></div>' +
          '</div>' +
          '<div class="sb-ctrl">' +
            '<div class="sb-pad">' + pad + '</div>' +
            '<div class="sb-side">' +
              '<button type="button" class="g-btn sb-undo">撤销一步</button>' +
              '<button type="button" class="g-btn g-new sb-new">重开本关</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initSokoban() {
    var el = document.getElementById('scr-sokoban');
    if (!el || el.__sbInited) return;
    el.__sbInited = true;

    var KEY = 'xz.sokoban.ios.v1';
    var HINT0 = '方向键或滑动棋盘移动，把箱子推到圆点上';
    var app = el.querySelector('.sb-app'), wrapEl = el.querySelector('.sb-board-wrap'), boardEl = el.querySelector('.sb-board');
    var lvEl = el.querySelector('.sb-lv'), movesEl = el.querySelector('.sb-moves'), pushEl = el.querySelector('.sb-push'), leftEl = el.querySelector('.sb-left');
    var hintEl = el.querySelector('.sb-hint');
    var overlay = el.querySelector('.sb-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var nextBtn = el.querySelector('.sb-next'), againBtn = overlay.querySelector('.g-again');
    var undoBtn = el.querySelector('.sb-undo'), newBtn = el.querySelector('.sb-new');

    var lv = 1, savedLv = 1, cleared = 0, best = {};
    var st = null, moves = 0, pushes = 0, history = [], over = false;
    var hintTimer = 0;

    function readSave() {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        var n = o.lv | 0;
        if (n < 1 || n > SOKO_LEVELS.length) n = 1;
        return { lv: n, cleared: Math.max(0, o.cleared | 0 || 0), best: o.best && typeof o.best === 'object' ? o.best : {} };
      } catch (e) { return { lv: 1, cleared: 0, best: {} }; }
    }
    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify({ lv: savedLv, cleared: cleared, best: best })); } catch (e) {}
    }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { hintEl.classList.remove('hot'); if (!over) hintEl.textContent = HINT0; }, 1500);
    }

    function measure() {
      if (!st) return;
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var s = Math.floor(Math.min((w - 16) / st.cols, (h - 16) / st.rows));
      if (s < 28) s = 28;
      if (s > 68) s = 68;
      app.style.setProperty('--sb-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    function draw() {
      boardEl.innerHTML = '';
      boardEl.style.gridTemplateColumns = 'repeat(' + st.cols + ', var(--sb-cell))';
      for (var r = 0; r < st.rows; r++) {
        for (var c = 0; c < st.cols; c++) {
          var cell = document.createElement('div');
          cell.className = 'sb-c ' + (st.cells[r][c] === '#' ? 'sb-wall' : 'sb-floor');
          if (st.goalSet[SokoEngine.key(r, c)]) {
            var goal = document.createElement('i'); goal.className = 'sb-goal'; cell.appendChild(goal);
          }
          if (st.player.r === r && st.player.c === c) {
            var p = document.createElement('i'); p.className = 'sb-player'; cell.appendChild(p);
          }
          var bi = -1;
          for (var i = 0; i < st.boxes.length; i++) if (st.boxes[i].r === r && st.boxes[i].c === c) { bi = i; break; }
          if (bi > -1) {
            var box = document.createElement('i');
            box.className = 'sb-box' + (st.goalSet[SokoEngine.key(r, c)] ? ' sb-box-on' : '');
            cell.appendChild(box);
          }
          boardEl.appendChild(cell);
        }
      }
    }
    function updateTop() {
      lvEl.textContent = lv;
      movesEl.textContent = moves;
      pushEl.textContent = pushes;
      var left = 0;
      for (var i = 0; i < st.boxes.length; i++) if (!st.goalSet[SokoEngine.key(st.boxes[i].r, st.boxes[i].c)]) left++;
      leftEl.textContent = left;
      undoBtn.disabled = history.length === 0 || over;
    }
    function startLevel(n) {
      lv = Math.max(1, Math.min(SOKO_LEVELS.length, n | 0 || 1));
      st = SokoEngine.parse(SOKO_LEVELS[lv - 1]);
      moves = 0; pushes = 0; history = []; over = false;
      overlay.hidden = true; overlay.className = 'sb-over g-over';
      hintEl.textContent = HINT0; hintEl.classList.remove('hot');
      draw(); updateTop(); measure();
    }
    function doMove(dir) {
      if (over) return;
      var snap = SokoEngine.clone(st), before = { m: moves, p: pushes };
      var res = SokoEngine.step(st, dir);
      if (!res.ok) {
        if (res.why === 'block') flashHint('箱子推不动：前面有墙或另一个箱子');
        return;
      }
      history.push({ st: snap, m: before.m, p: before.p });
      moves++; if (res.pushed) pushes++;
      draw(); updateTop();
      if (res.win) winLevel();
    }
    function winLevel() {
      over = true;
      cleared = Math.max(cleared, lv);
      if (!best[lv] || moves < best[lv]) best[lv] = moves;
      var last = lv >= SOKO_LEVELS.length;
      savedLv = last ? 1 : lv + 1;
      persist();
      overTitle.textContent = last ? '全部通关！' : '过关啦！';
      overSub.textContent = '第 ' + lv + ' 关 · ' + moves + ' 步 · 推箱 ' + pushes + ' 次' + (last ? '，十六关全部走完，可以从头再玩' : '，继续下一关吧');
      nextBtn.textContent = last ? '从头再玩' : '下一关';
      overlay.className = 'sb-over g-over win in';
      overlay.hidden = false;
      undoBtn.disabled = true;
    }
    function undo() {
      if (over || !history.length) { flashHint('还没有可以撤销的步骤'); return; }
      var h = history.pop();
      st = h.st; moves = h.m; pushes = h.p;
      draw(); updateTop();
    }

    el.querySelectorAll('[data-sbdir]').forEach(function (b) {
      b.addEventListener('click', function () { doMove(b.getAttribute('data-sbdir')); });
    });
    undoBtn.addEventListener('click', undo);
    newBtn.addEventListener('click', function () { startLevel(lv); flashHint('已经重新开始本关，慢慢来'); });
    nextBtn.addEventListener('click', function () { startLevel(savedLv); });
    againBtn.addEventListener('click', function () { startLevel(lv); });

    // 滑动棋盘移动：横竖位移 > 24px 判定一次方向，避免误触
    var tsx = 0, tsy = 0;
    wrapEl.addEventListener('touchstart', function (e) {
      if (over || !e.touches.length) return;
      tsx = e.touches[0].clientX; tsy = e.touches[0].clientY;
    }, { passive: true });
    wrapEl.addEventListener('touchend', function (e) {
      if (over || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - tsx, dy = e.changedTouches[0].clientY - tsy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      doMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    }, { passive: true });

    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; measure(); }
        else if (!isOpen) wasOpen = false;
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    var sv = readSave();
    savedLv = sv.lv; cleared = sv.cleared; best = sv.best;
    startLevel(savedLv);
  }


  /* ---------- 黑白棋 / 奥赛罗（手机端；8×8 棋盘，黑先，无计时慢玩；三档人机对战） ----------
     引擎 OthelloEngine：64 格数组 0 空 / 1 黑 / 2 白；legalMoves 逐格算 8 向可翻子，apply 落子翻子；
     一方无着法自动 pass、双方无着法终局。AI 三档：简单=1 层贪心（位置分+翻子，轻微随机）、
     普通=3 层 negamax alpha-beta、困难=4 层 + 经典位置权重表（角 120 / 边 20 / X 位 -30）。
     存档 xz.othello.ios.v1 = {d:64 字符棋盘, turn, diff, over}；悔棋只在本局内存。 ---------- */
  var OthelloEngine = (function () {
    var N = 8;
    var DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    var WT = [ // 经典奥赛罗位置权重：角最高，角旁 / X 位为负，边为正
      120,-20, 20,  5,  5, 20,-20,120,
      -20,-40, -5, -5, -5, -5,-40,-20,
       20, -5, 15,  3,  3, 15, -5, 20,
        5, -5,  3,  3,  3,  3, -5,  5,
        5, -5,  3,  3,  3,  3, -5,  5,
       20, -5, 15,  3,  3, 15, -5, 20,
      -20,-40, -5, -5, -5, -5,-40,-20,
      120,-20, 20,  5,  5, 20,-20,120
    ];
    function idx(r, c) { return r * N + c; }
    function opp(p) { return p === 1 ? 2 : 1; }
    function initial() {
      var b = [];
      for (var i = 0; i < 64; i++) b.push(0);
      b[idx(3,3)] = 2; b[idx(4,4)] = 2; b[idx(3,4)] = 1; b[idx(4,3)] = 1;
      return b;
    }
    function fromStr(s) {
      var b = [];
      for (var i = 0; i < 64; i++) b.push(s && (s.charAt(i) === '1' || s.charAt(i) === '2') ? +s.charAt(i) : 0);
      return b;
    }
    function toStr(b) { return b.join(''); }
    function flipsAt(b, r, c, p) {
      if (r < 0 || r >= N || c < 0 || c >= N || b[idx(r,c)] !== 0) return null;
      var o = opp(p), all = [];
      for (var d = 0; d < 8; d++) {
        var dr = DIRS[d][0], dc = DIRS[d][1], rr = r + dr, cc = c + dc, line = [];
        while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[idx(rr,cc)] === o) { line.push(idx(rr,cc)); rr += dr; cc += dc; }
        if (line.length && rr >= 0 && rr < N && cc >= 0 && cc < N && b[idx(rr,cc)] === p) all = all.concat(line);
      }
      return all.length ? all : null;
    }
    function legalMoves(b, p) {
      var out = [];
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var f = flipsAt(b, r, c, p);
        if (f) out.push({ r: r, c: c, i: idx(r,c), flips: f });
      }
      return out;
    }
    function apply(b, r, c, p) {
      var f = flipsAt(b, r, c, p);
      if (!f) return null;
      var nb = b.slice();
      nb[idx(r,c)] = p;
      for (var k = 0; k < f.length; k++) nb[f[k]] = p;
      return nb;
    }
    function count(b) {
      var black = 0, white = 0;
      for (var i = 0; i < 64; i++) { if (b[i] === 1) black++; else if (b[i] === 2) white++; }
      return { black: black, white: white };
    }
    function terminal(b, p) {
      var c = count(b), me = p === 1 ? c.black : c.white, op = p === 1 ? c.white : c.black, d = me - op;
      return d > 0 ? 100000 + d * 100 : (d < 0 ? -100000 + d * 100 : 0);
    }
    function evaluate(b, p) {
      var c = count(b), total = c.black + c.white;
      if (!legalMoves(b, 1).length && !legalMoves(b, 2).length) return terminal(b, p);
      var s = 0;
      for (var i = 0; i < 64; i++) { if (b[i] === p) s += WT[i]; else if (b[i] === opp(p)) s -= WT[i]; }
      s += (legalMoves(b, p).length - legalMoves(b, opp(p)).length) * 6;
      var me = p === 1 ? c.black : c.white, op = p === 1 ? c.white : c.black;
      if (total < 20) s -= (me - op) * 2;
      return s;
    }
    function order(moves) { return moves.sort(function (a, b) { return WT[b.i] - WT[a.i]; }); }
    function search(b, p, depth, alpha, beta) {
      var moves = legalMoves(b, p);
      if (depth <= 0) return evaluate(b, p);
      if (!moves.length) {
        if (legalMoves(b, opp(p)).length) return -search(b, opp(p), depth - 1, -beta, -alpha);
        return terminal(b, p);
      }
      order(moves);
      var best = -Infinity;
      for (var i = 0; i < moves.length; i++) {
        var nb = apply(b, moves[i].r, moves[i].c, p);
        var v = -search(nb, opp(p), depth - 1, -beta, -alpha);
        if (v > best) best = v;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }
    function choose(b, p, diff) {
      var moves = legalMoves(b, p);
      if (!moves.length) return null;
      var depth = diff === 1 ? 1 : (diff === 2 ? 3 : 4);
      var scored = [], alpha = -Infinity;
      order(moves);
      for (var i = 0; i < moves.length; i++) {
        var nb = apply(b, moves[i].r, moves[i].c, p);
        var v = -search(nb, opp(p), depth - 1, -Infinity, -alpha);
        scored.push({ m: moves[i], v: v });
        if (v > alpha) alpha = v;
      }
      var pool = diff === 1 ? scored.filter(function (x) { return x.v >= alpha - 12; })
                            : scored.filter(function (x) { return x.v >= alpha - 1; });
      return pool[(Math.random() * pool.length) | 0].m;
    }
    return { N: N, idx: idx, opp: opp, initial: initial, fromStr: fromStr, toStr: toStr,
             flipsAt: flipsAt, legalMoves: legalMoves, apply: apply, count: count,
             evaluate: evaluate, search: search, choose: choose, WT: WT };
  })();

  function othelloScr() {
    var diffOpts = [['1', '简单'], ['2', '普通'], ['3', '困难']].map(function (d) {
      return '<button type="button" class="ot-diff" data-otdiff="' + d[0] + '">' + d[1] + '</button>';
    }).join('');
    var exCell = function (c) {
      return '<span class="ot-exc">' + (c === 'dot' ? '<i class="ot-dot"></i>' : '<i class="ot-disc ' + c + '"></i>') + '</span>';
    };
    var exStrip = function (arr) { return '<span class="ot-ex-strip">' + arr.map(exCell).join('') + '</span>'; };
    return '<div class="scr othello" id="scr-othello">' + nav('主屏', '黑白棋') +
      '<div class="scr-body ot-body">' +
        '<div class="g-app ot-app">' +
          '<div class="ot-top">' +
            '<span class="ot-score ot-black"><i class="ot-mini b"></i>黑 <b class="ot-bn">2</b></span>' +
            '<span class="ot-turn">轮到 <b class="ot-turnwho">你（黑）</b></span>' +
            '<span class="ot-score ot-white"><i class="ot-mini w"></i>白 <b class="ot-wn">2</b></span>' +
          '</div>' +
          '<div class="ot-meta"><span class="ot-hint">点绿点落子，夹住的白子会翻过来</span><span class="ot-diffwrap">' + diffOpts + '</span></div>' +
          '<div class="ot-board-wrap"><div class="ot-board"></div>' +
            '<div class="ot-over g-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title"></h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts"><button type="button" class="g-btn ot-again">再来一局</button></div>' +
            '</div></div>' +
          '</div>' +
          '<div class="ot-ctrl">' +
            '<button type="button" class="g-btn ot-help-btn">怎么玩</button>' +
            '<button type="button" class="g-btn ot-undo">悔棋</button>' +
            '<button type="button" class="g-btn g-new ot-new">新对局</button>' +
          '</div>' +
          '<div class="ot-help" hidden>' +
            '<div class="ot-help-card" role="dialog" aria-modal="true" aria-label="黑白棋怎么玩">' +
              '<button type="button" class="ot-help-x" aria-label="关闭">×</button>' +
              '<h3 class="ot-help-t">怎么玩黑白棋</h3>' +
              '<p class="ot-help-sub">1 分钟看懂，其实很简单</p>' +
              '<ol class="ot-rules">' +
                '<li><b>你执黑子先下</b>，电脑执白子。终局时棋盘上谁的子多，谁就赢。</li>' +
                '<li>每步只能下在<b>绿点</b>上：新下的黑子，要和场上已有的一颗黑子，把<b>一串白子夹在中间</b>（横、竖、斜着夹都行）。</li>' +
                '<li>落子后，被夹住的白子<b>全部翻成黑子</b>。电脑落子时也会反过来夹你的子，所以要想一想再落。</li>' +
                '<li>轮到你却没有绿点＝自动跳过；双方都无处可下就结束，<b>子多的一方获胜</b>。</li>' +
              '</ol>' +
              '<div class="ot-ex">' +
                '<div class="ot-ex-line"><span class="ot-ex-lbl">落子前</span>' + exStrip(['b', 'w', 'w', 'dot']) + '</div>' +
                '<div class="ot-ex-line"><span class="ot-ex-lbl">落子后</span>' + exStrip(['b', 'b', 'b', 'b']) + '</div>' +
                '<p class="ot-ex-cap">黑子下在右端绿点，把中间两颗白子「夹」住，它们就立刻翻成黑子。</p>' +
              '</div>' +
              '<button type="button" class="g-btn g-new ot-help-ok">知道了</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initOthello() {
    var el = document.getElementById('scr-othello');
    if (!el || el.__otInited) return;
    el.__otInited = true;

    var KEY = 'xz.othello.ios.v1';
    var SEEN_KEY = 'xz.othello.ios.seen';   // 首次进入游戏自动弹「怎么玩」规则卡，关掉后记 1 不再自动弹
    var HINT0 = '点绿点落子，夹住的白子会翻过来';
    var app = el.querySelector('.ot-app'), wrapEl = el.querySelector('.ot-board-wrap'), boardEl = el.querySelector('.ot-board');
    var bnEl = el.querySelector('.ot-bn'), wnEl = el.querySelector('.ot-wn'), turnEl = el.querySelector('.ot-turnwho');
    var hintEl = el.querySelector('.ot-hint');
    var overlay = el.querySelector('.ot-over'), overTitle = overlay.querySelector('.g-over-title'), overSub = overlay.querySelector('.g-over-sub');
    var againBtn = el.querySelector('.ot-again'), undoBtn = el.querySelector('.ot-undo'), newBtn = el.querySelector('.ot-new');
    var helpBtn = el.querySelector('.ot-help-btn'), helpBox = el.querySelector('.ot-help'), helpCard = el.querySelector('.ot-help-card');
    var helpX = el.querySelector('.ot-help-x'), helpOk = el.querySelector('.ot-help-ok');
    var diffBtns = el.querySelectorAll('[data-otdiff]');

    var b = null, turn = 1, diff = 2, over = false, thinking = false;
    var hist = [], hintTimer = 0, aiTimer = 0;

    function readSave() {
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        var d = typeof o.d === 'string' && o.d.length === 64 && /^[012]{64}$/.test(o.d) ? o.d : '';
        var df = [1, 2, 3].indexOf(o.diff | 0) >= 0 ? (o.diff | 0) : 2;
        return { d: d, turn: o.turn === 2 ? 2 : 1, diff: df };
      } catch (e) { return { d: '', turn: 1, diff: 2 }; }
    }
    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify({ d: OthelloEngine.toStr(b), turn: turn, diff: diff, over: over })); } catch (e) {}
    }
    function flashHint(t) {
      hintEl.textContent = t; hintEl.classList.add('hot');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { hintEl.classList.remove('hot'); if (!over) hintEl.textContent = HINT0; }, 1500);
    }
    function measure() {
      if (!b) return;
      var w = wrapEl.clientWidth, h = wrapEl.clientHeight;
      if (!w || !h) return;
      var s = Math.floor(Math.min((w - 16) / 8, (h - 16) / 8));
      if (s < 28) s = 28;
      if (s > 64) s = 64;
      app.style.setProperty('--ot-cell', s + 'px');
    }
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(wrapEl);
    else window.addEventListener('resize', measure);

    function draw(hl) {
      boardEl.innerHTML = '';
      boardEl.style.gridTemplateColumns = 'repeat(8, var(--ot-cell))';
      var dots = {};
      if (!over && !thinking && turn === 1) {
        var lm = OthelloEngine.legalMoves(b, 1);
        for (var q = 0; q < lm.length; q++) dots[lm[q].i] = 1;
      }
      for (var i = 0; i < 64; i++) {
        var cell = document.createElement('div');
        cell.className = 'ot-c';
        if (b[i] === 1) { var dk = document.createElement('i'); dk.className = 'ot-disc b'; cell.appendChild(dk); }
        else if (b[i] === 2) { var wh = document.createElement('i'); wh.className = 'ot-disc w'; cell.appendChild(wh); }
        else if (dots[i]) { var dt = document.createElement('i'); dt.className = 'ot-dot'; cell.appendChild(dt); }
        if (hl && hl[i]) cell.classList.add('ot-flip');
        boardEl.appendChild(cell);
      }
    }
    function updateTop() {
      var c = OthelloEngine.count(b);
      bnEl.textContent = c.black; wnEl.textContent = c.white;
      turnEl.textContent = over ? '对局结束' : (thinking ? '电脑思考中…' : (turn === 1 ? '你（黑）' : '电脑（白）'));
      undoBtn.disabled = hist.length === 0 || over || thinking;
      for (var i = 0; i < diffBtns.length; i++) diffBtns[i].classList.toggle('on', +diffBtns[i].getAttribute('data-otdiff') === diff);
    }
    function newGame() {
      clearTimeout(aiTimer);
      b = OthelloEngine.initial(); turn = 1; over = false; thinking = false; hist = [];
      overlay.hidden = true; overlay.className = 'ot-over g-over';
      hintEl.textContent = HINT0; hintEl.classList.remove('hot');
      draw(); updateTop(); measure(); persist();
    }
    function finish() {
      over = true; thinking = false;
      var c = OthelloEngine.count(b);
      var res = c.black > c.white ? 'win' : (c.black < c.white ? 'lose' : 'draw');
      overTitle.textContent = res === 'win' ? '你赢了！' : (res === 'lose' ? '电脑获胜' : '平局');
      overTitle.className = 'g-over-title ot-' + res;
      overSub.textContent = '黑 ' + c.black + ' : ' + c.white + ' 白' + (res === 'win' ? '，漂亮的一局！' : (res === 'lose' ? '，再来一局扳回来' : '，旗鼓相当'));
      overlay.className = 'ot-over g-over in';
      overlay.hidden = false;
      updateTop(); persist();
    }
    function nextTurn() {
      turn = OthelloEngine.opp(turn);
      if (!OthelloEngine.legalMoves(b, turn).length) {
        if (!OthelloEngine.legalMoves(b, OthelloEngine.opp(turn)).length) { finish(); return; }
        flashHint((turn === 1 ? '你' : '电脑') + '无处可下，自动跳过');
        turn = OthelloEngine.opp(turn);
      }
      updateTop();
      if (turn === 2) scheduleAI();
    }
    function playMove(m, who) {
      var hl = {};
      for (var i = 0; i < m.flips.length; i++) hl[m.flips[i]] = 1;
      hl[m.i] = 1;
      if (who === 1) hist.push(OthelloEngine.toStr(b));
      var firstMove = who === 1 && hist.length === 1;
      b = OthelloEngine.apply(b, m.r, m.c, who);
      nextTurn(); draw(hl); persist();   // 先定下最终轮次再绘，合法落点提示才跟着当前行棋方刷新
      if (firstMove) flashHint('看，被夹住的白子翻成黑子了');
    }
    function scheduleAI() {
      thinking = true; updateTop();
      clearTimeout(aiTimer);
      aiTimer = setTimeout(function () {
        if (over) { thinking = false; return; }
        var m = OthelloEngine.choose(b, 2, diff);
        thinking = false;
        if (!m) { nextTurn(); return; }
        playMove(m, 2);
      }, diff === 3 ? 420 : (diff === 2 ? 260 : 160));
    }
    boardEl.addEventListener('click', function (e) {
      if (over || thinking || turn !== 1) return;
      var cell = e.target.closest && e.target.closest('.ot-c');
      if (!cell) return;
      var i = Array.prototype.indexOf.call(boardEl.children, cell);
      var m = null, lm = OthelloEngine.legalMoves(b, 1);
      for (var k = 0; k < lm.length; k++) if (lm[k].i === i) { m = lm[k]; break; }
      if (!m) { flashHint('这里不能落子，要能夹住至少一颗白子'); return; }
      playMove(m, 1);
    });
    undoBtn.addEventListener('click', function () {
      if (over || thinking || !hist.length) { flashHint('悔棋需电脑走完且至少走过一步'); return; }
      clearTimeout(aiTimer);
      b = OthelloEngine.fromStr(hist.pop());
      turn = 1; over = false; thinking = false;
      overlay.hidden = true;
      draw(); updateTop(); persist();
      flashHint('已悔棋，重新落子吧');
    });
    function showHelp() {
      if (!helpBox) return;
      helpBox.hidden = false; helpBox.classList.add('in');
      if (helpCard) helpCard.scrollTop = 0;
    }
    function hideHelp(mark) {
      if (!helpBox) return;
      helpBox.hidden = true; helpBox.classList.remove('in');
      if (mark) { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {} }
    }
    helpBtn.addEventListener('click', function () { showHelp(); });
    helpX.addEventListener('click', function () { hideHelp(true); flashHint('绿点就是能落子的地方，点一个试试'); });
    helpOk.addEventListener('click', function () { hideHelp(true); flashHint('绿点就是能落子的地方，点一个试试'); });
    helpBox.addEventListener('click', function (e) { if (e.target === helpBox) { hideHelp(true); flashHint('绿点就是能落子的地方，点一个试试'); } });
    newBtn.addEventListener('click', function () { newGame(); flashHint('新对局开始，黑棋（你）先手'); });
    againBtn.addEventListener('click', function () { newGame(); });
    for (var di = 0; di < diffBtns.length; di++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          diff = +btn.getAttribute('data-otdiff');
          updateTop(); persist();
          flashHint('难度已切换为「' + btn.textContent + '」，下一手生效');
        });
      })(diffBtns[di]);
    }
    if (window.MutationObserver) {
      var wasOpen = false;
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) {
          wasOpen = true; measure();
          var seen = true; try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
          if (!seen) showHelp();
        }
        else if (!isOpen) wasOpen = false;
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    var sv = readSave();
    diff = sv.diff;
    if (sv.d) {
      b = OthelloEngine.fromStr(sv.d); turn = sv.turn; over = false; thinking = false; hist = [];
      if (!OthelloEngine.legalMoves(b, 1).length && !OthelloEngine.legalMoves(b, 2).length) b = null;
    }
    if (b) { overlay.hidden = true; draw(); updateTop(); measure(); if (turn === 2) scheduleAI(); }
    else newGame();
  }


  /* ---------- 直升飞机（手机端；改编自 iweb/game-new/yx/zsfj：长按上升、松开下落、双击加速，
     上下岩壁摆动 + 中间岩石柱障碍，撞毁结算；纯 Canvas 代码绘制不依赖图片；慢玩无计时，
     存档键 xz.heli.ios.v1 只记最高分） ---------- */
  function heliScr() {
    return '<div class="scr heli" id="scr-heli">' + nav('主屏', '直升飞机') +
      '<div class="scr-body heli-body">' +
        '<div class="g-app">' +
          '<div class="g-head">' +
            '<div class="g-brand">直升飞机</div>' +
            '<div class="g-scores">' +
              '<div class="g-score"><span class="g-lab">得分</span><b class="g-score-val">0</b></div>' +
              '<div class="g-score"><span class="g-lab">最高</span><b class="g-best-val">0</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="h-top">' +
            '<div class="h-seg" role="group" aria-label="难度">' +
              '<button type="button" class="h-segb" data-d="1">简单</button>' +
              '<button type="button" class="h-segb" data-d="2">普通</button>' +
              '<button type="button" class="h-segb" data-d="3">困难</button>' +
            '</div>' +
            '<span class="h-diffhint">难度越高，岩壁越窄、岩石越多</span>' +
          '</div>' +
          '<div class="h-level">' +
            '<span class="h-level-t">第 <b class="h-lv-cur">1</b> / <span class="h-lv-total">10</span> 关</span>' +
            '<span class="h-level-bar"><i class="h-level-fill"></i></span>' +
            '<span class="h-level-sub">再躲 <b class="h-lv-need">5</b> 根过关</span>' +
          '</div>' +
          '<div class="h-stage">' +
            '<canvas class="h-canvas"></canvas>' +
            '<div class="h-lvup" hidden><span class="h-lvup-txt">第 2 关</span></div>' +
            '<div class="g-over h-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title">坠机了</h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn h-again">再飞一次</button>' +
              '</div>' +
            '</div></div>' +
            '<div class="g-over h-win" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title h-win-title">通关啦！</h3><p class="g-over-sub h-win-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn h-endless">继续挑战</button>' +
                '<button type="button" class="g-btn h-winagain">再飞一次</button>' +
              '</div></div>' +
            '</div>' +
            '<div class="h-ready" hidden><span class="h-ready-t">按住屏幕让飞机上升</span>' +
              '<span class="h-ready-s">松开下落 · 双击加速 · 别撞岩壁和岩石</span>' +
              '<button type="button" class="g-btn h-start">开始飞行</button></div>' +
          '</div>' +
          '<div class="g-bar h-bar">' +
            '<button type="button" class="g-btn h-pause">暂停</button>' +
            '<button type="button" class="g-btn g-new h-new">重新开始</button>' +
            '<span class="g-hint">按住上升</span>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  function initHeli() {
    var el = document.getElementById('scr-heli');
    if (!el || el.__hlInited) return;
    el.__hlInited = true;
    var app = el.querySelector('.g-app');
    var stage = el.querySelector('.h-stage');
    var canvas = el.querySelector('.h-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.g-score-val');
    var bestEl = el.querySelector('.g-best-val');
    var pauseBtn = el.querySelector('.h-pause');
    var newBtn = el.querySelector('.h-new');
    var overEl = el.querySelector('.h-over');
    var overSub = el.querySelector('.g-over-sub');
    var againBtn = el.querySelector('.h-again');
    var readyEl = el.querySelector('.h-ready');
    var startBtn = el.querySelector('.h-start');
    var lvCurEl = el.querySelector('.h-lv-cur');
    var lvTotalEl = el.querySelector('.h-lv-total');
    var lvNeedEl = el.querySelector('.h-lv-need');
    var lvFillEl = el.querySelector('.h-level-fill');
    var lvupEl = el.querySelector('.h-lvup');
    var lvupTxt = el.querySelector('.h-lvup-txt');
    var winEl = el.querySelector('.h-win');
    var winSub = el.querySelector('.h-win-sub');
    var endlessBtn = el.querySelector('.h-endless');
    var winAgainBtn = el.querySelector('.h-winagain');

    var KEY = 'xz.heli.ios.v1';
    var ROCK_PER_LV = 5;   // 每躲过 5 根岩石过一关
    var GOAL_LV = 10;      // 通关目标关卡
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
    var segEls = [].slice.call(el.querySelectorAll('.h-segb'));
    function paintSeg() {
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === diff);
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: best, d: diff, maxLv: maxLv, cleared: cleared })); } catch (e) {} }
    paintSeg();

    var W = 0, H = 0, dpr = 1;
    var state = 'ready';        // ready | run | pause | over | win
    var raf = 0, last = 0, acc = 0;
    var holding = false, boost = 0;
    var planeY = 0, planeV = 0, planeAngle = 0, rotor = 0;
    var tick = 0, score = 0, speed = 0;
    var wallTop = 0, wallBot = 0, wallPhase = 0;
    var rocks = [], lastRock = 0;
    var level = 1, passed = 0, endless = false;   // 关卡 / 本关已躲岩石 / 是否已进无尽

    function paintLevel() {
      lvCurEl.textContent = level;
      lvNeedEl.textContent = Math.max(0, ROCK_PER_LV - passed);
      lvFillEl.style.width = Math.min(100, passed / ROCK_PER_LV * 100) + '%';
    }
    function saveBest() {
      if (score <= best) { save(); return; }
      best = score; bestEl.textContent = best; save();
    }
    function measure() {
      var w = stage.clientWidth;
      if (!w) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = w; H = Math.round(w * 1.42);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!planeY) planeY = H * 0.42;
      draw();
    }
    function reset() {
      tick = 0; score = 0; speed = 0; acc = 0; last = 0;
      planeY = H * 0.42; planeV = 0; planeAngle = 0; holding = false; boost = 0;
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
    }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function togglePause() {
      if (state === 'run') {
        state = 'pause'; stopLoop(); pauseBtn.textContent = '继续';
        holding = false;
      } else if (state === 'pause') {
        state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop);
      }
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); holding = false; saveBest();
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
      state = 'win'; stopLoop(); holding = false;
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
      // 得分水印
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
      if (!el.classList.contains('open')) { togglePause(); return; }  // 离开屏自动暂停
      if (!last) last = ts;
      var dt = Math.min(40, ts - last); last = ts;
      step(dt);
      if (state !== 'run') return;
      draw();
      raf = requestAnimationFrame(loop);
    }

    // 触控：按住上升、松开下落、双击加速（仅单指；阻止滚动与误触）
    function down(e) {
      if (!el.classList.contains('open')) return;
      if (state === 'ready') return;
      if (state === 'pause') { togglePause(); return; }
      if (state !== 'run') return;
      if (e.touches && e.touches.length > 1) return;
      e.preventDefault(); holding = true;
    }
    function up(e) {
      if (!holding) return;
      if (e && e.touches && e.touches.length > 1) return;
      holding = false;
    }
    canvas.addEventListener('touchstart', down, { passive: false });
    canvas.addEventListener('touchend', up, { passive: false });
    canvas.addEventListener('touchcancel', up, { passive: false });
    canvas.addEventListener('mousedown', function (e) { down(e); });
    window.addEventListener('mouseup', up);
    stage.addEventListener('dblclick', function (e) { if (state === 'run') { e.preventDefault(); boost = 160; } });
    // 双击触控：两次快速抬起记为加速
    var lastTap = 0;
    canvas.addEventListener('touchend', function () {
      var now = Date.now();
      if (now - lastTap < 300 && state === 'run') boost = 160;
      lastTap = now;
    }, { passive: true });

    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === diff) return;
          diff = d; save(); paintSeg();
          // 切难度后按新参数重开一局，停在 ready 让用户重新起飞
          stopLoop(); state = 'ready'; reset(); draw();
          readyEl.hidden = false; overEl.hidden = true;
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
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready') { start(); return; }
      if (state === 'over' || state === 'win') { start(); return; }
      togglePause();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && el.classList.contains('open') && state === 'run') togglePause();
    });

    reset(); draw();
    readyEl.hidden = false;   // 初始显示开场提示（state 保持 ready，点「开始飞行」才起跑）
    window.addEventListener('resize', function () { if (el.classList.contains('open')) measure(); });
    // 首次进入屏时量尺寸（HTML 注入后才拿到真实宽度）
    var mo = new MutationObserver(function () {
      if (el.classList.contains('open') && !W) { measure(); mo.disconnect(); }
    });
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });

    // 仅自动化验收用（URL 带 ?hltest=1）：暴露关卡/状态操控，正常访问不存在该钩子
    if (/[?&]hltest=1/.test(location.search)) {
      window.__hlTest = el.__hlTest = {
        info: function () {
          return { state: state, level: level, passed: passed, endless: endless, cleared: cleared,
                   maxLv: maxLv, best: best, diff: diff, score: score,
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

  /* ---------- 飞机大战（改编自 iweb/game-new/yx/dfj，经典雷电式纵版射击；纯 Canvas 代码绘制，
     拖动飞机移动 + 自动双发 + 三档敌机；难度分级 + 关卡制，存档键独立 xz.plane.ios.v1） ---------- */
  function planeScr() {
    return '<div class="scr plane" id="scr-plane">' + nav('主屏', '飞机大战') +
      '<div class="scr-body plane-body">' +
        '<div class="g-app">' +
          '<div class="g-head">' +
            '<div class="g-brand">飞机大战</div>' +
            '<div class="g-scores">' +
              '<div class="g-score"><span class="g-lab">得分</span><b class="g-score-val">0</b></div>' +
              '<div class="g-score"><span class="g-lab">最高</span><b class="g-best-val">0</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="p-top">' +
            '<div class="p-seg" role="group" aria-label="难度">' +
              '<button type="button" class="p-segb" data-d="1">简单</button>' +
              '<button type="button" class="p-segb" data-d="2">普通</button>' +
              '<button type="button" class="p-segb" data-d="3">困难</button>' +
            '</div>' +
            '<span class="p-diffhint">难度越高，敌机越快越密</span>' +
          '</div>' +
          '<div class="p-level">' +
            '<span class="p-level-t">第 <b class="p-lv-cur">1</b> / <span class="p-lv-total">10</span> 关</span>' +
            '<span class="p-level-bar"><i class="p-level-fill"></i></span>' +
            '<span class="p-level-sub">再击落 <b class="p-lv-need">8</b> 架过关</span>' +
          '</div>' +
          '<div class="p-stage">' +
            '<canvas class="p-canvas"></canvas>' +
            '<div class="p-lvup" hidden><span class="p-lvup-txt">第 2 关</span></div>' +
            '<div class="g-over p-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title">坠机了</h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn p-again">再战一次</button>' +
              '</div></div></div>' +
            '<div class="g-over p-win" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title p-win-title">通关啦！</h3><p class="g-over-sub p-win-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn p-endless">继续挑战</button>' +
                '<button type="button" class="g-btn p-winagain">再战一次</button>' +
              '</div></div></div>' +
            '<div class="p-ready" hidden><span class="p-ready-t">拖动飞机躲避敌机</span>' +
              '<span class="p-ready-s">自动射击 · 击落敌机过关卡 · 别被撞到</span>' +
              '<button type="button" class="g-btn p-start">开始战斗</button></div>' +
          '</div>' +
          '<div class="g-bar p-bar">' +
            '<button type="button" class="g-btn p-pause">暂停</button>' +
            '<button type="button" class="g-btn g-new p-new">重新开始</button>' +
            '<span class="g-hint">拖动飞机</span>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  function initPlane() {
    var el = document.getElementById('scr-plane');
    if (!el || el.__plInited) return;
    el.__plInited = true;
    var stage = el.querySelector('.p-stage');
    var canvas = el.querySelector('.p-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.g-score-val');
    var bestEl = el.querySelector('.g-best-val');
    var pauseBtn = el.querySelector('.p-pause');
    var newBtn = el.querySelector('.p-new');
    var overEl = el.querySelector('.p-over');
    var overSub = el.querySelector('.p-over .g-over-sub');
    var againBtn = el.querySelector('.p-again');
    var readyEl = el.querySelector('.p-ready');
    var startBtn = el.querySelector('.p-start');
    var lvCurEl = el.querySelector('.p-lv-cur');
    var lvTotalEl = el.querySelector('.p-lv-total');
    var lvNeedEl = el.querySelector('.p-lv-need');
    var lvFillEl = el.querySelector('.p-level-fill');
    var lvupEl = el.querySelector('.p-lvup');
    var lvupTxt = el.querySelector('.p-lvup-txt');
    var winEl = el.querySelector('.p-win');
    var winSub = el.querySelector('.p-win-sub');
    var endlessBtn = el.querySelector('.p-endless');
    var winAgainBtn = el.querySelector('.p-winagain');

    var KEY = 'xz.plane.ios.v1';
    var KILL_PER_LV = 8;   // 每击落 8 架敌机过一关
    var GOAL_LV = 10;      // 通关目标关卡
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
    var segEls = [].slice.call(el.querySelectorAll('.p-segb'));
    function paintSeg() {
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === diff);
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: best, d: diff, maxLv: maxLv, cleared: cleared })); } catch (e) {} }
    paintSeg();

    var W = 0, H = 0, dpr = 1;
    var state = 'ready';        // ready | run | pause | over | win
    var raf = 0, last = 0;
    var tick = 0, score = 0;
    var planeX = 0, planeY = 0, dragOffX = 0, dragOffY = 0, dragging = false;
    var enemies = [], bullets = [], parts = [];
    var lastSpawn = 0, lastFire = 0;
    var level = 1, kills = 0, endless = false;   // 关卡 / 本关已击落 / 是否已进无尽

    function paintLevel() {
      lvCurEl.textContent = level;
      lvNeedEl.textContent = Math.max(0, KILL_PER_LV - kills);
      lvFillEl.style.width = Math.min(100, kills / KILL_PER_LV * 100) + '%';
    }
    function saveBest() {
      if (score <= best) { save(); return; }
      best = score; bestEl.textContent = best; save();
    }
    function measure() {
      var w = stage.clientWidth;
      if (!w) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = w; H = Math.round(w * 1.5);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!planeX) { planeX = W / 2; planeY = H * 0.82; }
      draw();
    }
    function reset() {
      tick = 0; score = 0; last = 0; lastSpawn = 0; lastFire = 0;
      planeX = W / 2; planeY = H * 0.82; dragging = false;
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
    }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function togglePause() {
      if (state === 'run') {
        state = 'pause'; stopLoop(); pauseBtn.textContent = '继续'; dragging = false;
      } else if (state === 'pause') {
        state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop);
      }
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); dragging = false; saveBest();
      burst(planeX, planeY, '#ff8a72', 26);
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
      state = 'win'; stopLoop(); dragging = false;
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
      if (!el.classList.contains('open')) { togglePause(); return; }  // 离开屏自动暂停
      if (!last) last = ts;
      var dt = Math.min(40, ts - last); last = ts;
      step(dt);
      if (state !== 'run') { draw(); return; }
      draw();
      raf = requestAnimationFrame(loop);
    }

    // 触控：拖动飞机跟随手指（单指，相对位移避免瞬移；阻止滚动与误触）
    function localPoint(e) {
      var rect = canvas.getBoundingClientRect();
      var t = e.touches && e.touches[0] ? e.touches[0] : e;
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    }
    function down(e) {
      if (!el.classList.contains('open')) return;
      if (state === 'ready') return;
      if (state === 'pause') { togglePause(); return; }
      if (state !== 'run') return;
      if (e.touches && e.touches.length > 1) return;
      e.preventDefault(); dragging = true;
      var p = localPoint(e);
      dragOffX = planeX - p.x; dragOffY = planeY - p.y;
    }
    function move(e) {
      if (!dragging || state !== 'run') return;
      if (e.touches && e.touches.length > 1) return;
      e.preventDefault();
      var p = localPoint(e);
      planeX = Math.max(14, Math.min(W - 14, p.x + dragOffX));
      planeY = Math.max(H * 0.12, Math.min(H * 0.94, p.y + dragOffY));
    }
    function up(e) { dragging = false; }
    canvas.addEventListener('touchstart', down, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', up, { passive: false });
    canvas.addEventListener('touchcancel', up, { passive: false });
    canvas.addEventListener('mousedown', function (e) { down(e); });
    window.addEventListener('mousemove', function (e) { if (dragging) move(e); });
    window.addEventListener('mouseup', up);

    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === diff) return;
          diff = d; save(); paintSeg();
          // 切难度后按新参数重开一局，停在 ready
          stopLoop(); state = 'ready'; reset(); draw();
          readyEl.hidden = false; overEl.hidden = true; winEl.hidden = true;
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
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'over' || state === 'win') { start(); return; }
      togglePause();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && el.classList.contains('open') && state === 'run') togglePause();
    });

    reset(); draw();
    readyEl.hidden = false;   // 初始显示开场提示（state 保持 ready，点「开始战斗」才起跑）
    window.addEventListener('resize', function () { if (el.classList.contains('open')) measure(); });
    // 首次进入屏时量尺寸（HTML 注入后才拿到真实宽度）
    var mo = new MutationObserver(function () {
      if (el.classList.contains('open') && !W) { measure(); mo.disconnect(); }
    });
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });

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

  /* ---------- 驴子跳（改编自 iweb/game-new/yx/lzt，Doodle Jump 式踩云爬升；纯 Canvas 代码绘制，
     按住屏幕左右半边控制小驴移动、踩到云朵自动弹跳；普通/易碎/移动云 + 弹簧/火箭/气球道具；
     三档难度 + 关卡制（每爬 900 米过一关、共 10 关通关，可继续无尽）；存档键独立 xz.donkey.ios.v1） ---------- */
  function donkeyScr() {
    return '<div class="scr donkey" id="scr-donkey">' + nav('主屏', '驴子跳') +
      '<div class="scr-body donkey-body">' +
        '<div class="g-app">' +
          '<div class="g-head">' +
            '<div class="g-brand">驴子跳</div>' +
            '<div class="g-scores">' +
              '<div class="g-score"><span class="g-lab">得分</span><b class="d-score-val">0</b></div>' +
              '<div class="g-score"><span class="g-lab">最高</span><b class="d-best-val">0</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="d-top">' +
            '<div class="d-seg" role="group" aria-label="难度">' +
              '<button type="button" class="d-segb" data-d="1">简单</button>' +
              '<button type="button" class="d-segb" data-d="2">普通</button>' +
              '<button type="button" class="d-segb" data-d="3">困难</button>' +
            '</div>' +
            '<span class="d-diffhint">难度越高，云越稀越难踩</span>' +
          '</div>' +
          '<div class="d-level">' +
            '<span class="d-level-t">第 <b class="d-lv-cur">1</b> / <span class="d-lv-total">10</span> 关</span>' +
            '<span class="d-level-bar"><i class="d-level-fill"></i></span>' +
            '<span class="d-level-sub">还差 <b class="d-lv-need">900</b> 米过关</span>' +
          '</div>' +
          '<div class="d-stage">' +
            '<canvas class="d-canvas"></canvas>' +
            '<div class="d-lvup" hidden><span class="d-lvup-txt">第 2 关</span></div>' +
            '<div class="g-over d-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title">掉下去了</h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn d-again">再跳一次</button>' +
              '</div>' +
            '</div></div>' +
            '<div class="g-over d-win" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title d-win-title">登顶啦！</h3><p class="g-over-sub d-win-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn d-endless">继续往上</button>' +
                '<button type="button" class="g-btn d-winagain">再跳一次</button>' +
              '</div>' +
            '</div></div>' +
            '<div class="d-ready" hidden><span class="d-ready-t">按住屏幕左右半边控制小驴</span>' +
              '<span class="d-ready-s">小驴会自己踩云往上弹 · 别掉出屏幕底</span>' +
              '<span class="d-ready-tags"><i class="d-tag">弹簧大跳</i><i class="d-tag">火箭升空</i><i class="d-tag">气球飘升</i><i class="d-tag mov">移动云</i><i class="d-tag warn">易碎云</i></span>' +
              '<button type="button" class="g-btn d-start">开始跳跃</button></div>' +
          '</div>' +
          '<div class="g-bar d-bar">' +
            '<button type="button" class="g-btn d-pause">暂停</button>' +
            '<button type="button" class="g-btn g-new d-new">重新开始</button>' +
            '<span class="g-hint">按住左/右半边移动</span>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  function initDonkey() {
    var el = document.getElementById('scr-donkey');
    if (!el || el.__dkInited) return;
    el.__dkInited = true;
    var stage = el.querySelector('.d-stage');
    var canvas = el.querySelector('.d-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.d-score-val');
    var bestEl = el.querySelector('.d-best-val');
    var pauseBtn = el.querySelector('.d-pause');
    var newBtn = el.querySelector('.d-new');
    var overEl = el.querySelector('.d-over');
    var overSub = el.querySelector('.d-over .g-over-sub');
    var againBtn = el.querySelector('.d-again');
    var readyEl = el.querySelector('.d-ready');
    var startBtn = el.querySelector('.d-start');
    var lvCurEl = el.querySelector('.d-lv-cur');
    var lvTotalEl = el.querySelector('.d-lv-total');
    var lvNeedEl = el.querySelector('.d-lv-need');
    var lvFillEl = el.querySelector('.d-level-fill');
    var lvupEl = el.querySelector('.d-lvup');
    var lvupTxt = el.querySelector('.d-lvup-txt');
    var winEl = el.querySelector('.d-win');
    var winSub = el.querySelector('.d-win-sub');
    var endlessBtn = el.querySelector('.d-endless');
    var winAgainBtn = el.querySelector('.d-winagain');

    var KEY = 'xz.donkey.ios.v1';
    var RISE_PER_LV = 900;   // 每爬 900 米（逻辑像素）过一关
    var GOAL_LV = 10;        // 通关目标关卡
    var V0 = 0.86;           // 起跳初速（逻辑 px/ms），跳跃高度 = V0² / (2G)
    var VXMAX = 0.36, VXACC = 0.0027, VXFRIC = 0.0032;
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
    var segEls = [].slice.call(el.querySelectorAll('.d-segb'));
    function paintSeg() {
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === diff);
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: best, d: diff, maxLv: maxLv, cleared: cleared })); } catch (e) {} }
    paintSeg();

    var W = 0, H = 0, S = 1, dpr = 1;
    var state = 'ready';     // ready | run | pause | over | win
    var raf = 0, last = 0;
    var level = 1, score = 0, rise = 0, endless = false;
    var lastNeed = -1, lastScoreShown = -1;
    var camY = 0, baseFeet = 0, minFeet = 0;
    var dpx = 0, dpy = 0, dvx = 0, dvy = 0, dface = 1, dirNow = 0, danim = 0, landT = 0;
    var jet = 0, jetKind = '', jetVy = 0;      // 火箭/气球持续升空
    var touchL = false, touchR = false;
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
    function measure() {
      var w = stage.clientWidth;
      if (!w) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = w; S = W / 393;
      // 高屏用 1.5 比例；矮屏（375x667 / 320x568 等）按视口剩余高度收缩，保证舞台+底栏不出屏
      // （外壳头部+难度条+关卡条约占 236px，底栏+上下内边距约 100px → 预留 336px）
      var avail = window.innerHeight - 336;
      H = Math.round(Math.min(w * 1.5, Math.max(w * 1.05, avail)));
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (state === 'ready') { reset(); draw(); }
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
      touchL = false; touchR = false;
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
    }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function togglePause() {
      if (state === 'run') {
        state = 'pause'; stopLoop(); pauseBtn.textContent = '继续';
        touchL = false; touchR = false;
      } else if (state === 'pause') {
        state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop);
      }
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); touchL = false; touchR = false; saveBest();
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
      state = 'win'; stopLoop(); touchL = false; touchR = false;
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
          level = GOAL_LV; paintLevel(); win(); return;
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
      // 1) 水平控制（按住左/右半边，带惯性；左右穿屏）
      var dir = (touchL ? -1 : 0) + (touchR ? 1 : 0);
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
      if (state !== 'run') return;
      if (!el.classList.contains('open')) { togglePause(); return; }  // 离开屏自动暂停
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

    // 触控：按住左/右半边控制方向（滑到另一半可换向；离开屏自动暂停）
    function touchDir(e) {
      var t = e.touches && e.touches[0];
      if (!t) return 0;
      var r = canvas.getBoundingClientRect();
      return (t.clientX - r.left) < r.width / 2 ? -1 : 1;
    }
    function tDown(e) {
      if (!el.classList.contains('open')) return;
      if (state === 'pause') { togglePause(); return; }
      if (state !== 'run') return;
      e.preventDefault();
      var d = touchDir(e); touchL = d < 0; touchR = d > 0;
    }
    function tMove(e) {
      if (state !== 'run') return;
      e.preventDefault();
      var d = touchDir(e); touchL = d < 0; touchR = d > 0;
    }
    function tUp(e) {
      if (e.touches && e.touches.length) { var d = touchDir(e); touchL = d < 0; touchR = d > 0; return; }
      touchL = false; touchR = false;
    }
    canvas.addEventListener('touchstart', tDown, { passive: false });
    canvas.addEventListener('touchmove', tMove, { passive: false });
    canvas.addEventListener('touchend', tUp, { passive: true });
    canvas.addEventListener('touchcancel', tUp, { passive: true });
    // 鼠标（桌面浏览器 / 调试）
    var mDown = false;
    function mMove(e) {
      var r = canvas.getBoundingClientRect();
      var d = (e.clientX - r.left) < r.width / 2 ? -1 : 1;
      touchL = d < 0; touchR = d > 0;
    }
    canvas.addEventListener('mousedown', function (e) { mDown = true; if (state === 'run') mMove(e); });
    window.addEventListener('mousemove', function (e) { if (mDown && state === 'run') mMove(e); });
    window.addEventListener('mouseup', function () { mDown = false; touchL = false; touchR = false; });

    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === diff) return;
          diff = d; save(); paintSeg();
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
    endlessBtn.addEventListener('click', function () {
      if (state !== 'win') return;
      endless = true; winEl.hidden = true; lvupEl.hidden = true;
      pauseBtn.textContent = '暂停';
      state = 'run'; last = 0; raf = requestAnimationFrame(loop);
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'over' || state === 'win') { start(); return; }
      togglePause();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && el.classList.contains('open') && state === 'run') togglePause();
    });

    reset(); draw();
    readyEl.hidden = false;
    window.addEventListener('resize', function () { if (el.classList.contains('open')) measure(); });
    var mo = new MutationObserver(function () {
      if (el.classList.contains('open') && !W) { measure(); mo.disconnect(); }
    });
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });

    // 仅自动化验收用（URL 带 ?dktest=1）：暴露状态与位置操控，正常访问不存在该钩子
    if (/[?&]dktest=1/.test(location.search)) {
      window.__dkTest = el.__dkTest = {
        info: function () {
          return { state: state, level: level, score: score, rise: Math.round(rise / S), maxLv: maxLv, cleared: cleared, best: best, diff: diff,
                   endless: endless, jet: Math.round(jet), jetKind: jetKind, x: Math.round(dpx), y: Math.round(dpy), camY: Math.round(camY),
                   vy: Math.round(dvy * 1000) / 1000, vx: Math.round(dvx * 1000) / 1000, face: dface, W: Math.round(W), H: Math.round(H), S: S,
                   plats: plats.length, parts: parts.length,
                   canvasW: Math.round(canvas.getBoundingClientRect().width), canvasH: Math.round(canvas.getBoundingClientRect().height),
                   winShown: !winEl.hidden, lvupShown: !lvupEl.hidden, lvCur: lvCurEl.textContent, lvNeed: lvNeedEl.textContent,
                   fill: lvFillEl.style.width, winSub: winSub.textContent, lvupTxt: lvupTxt.textContent, overSub: overSub.textContent };
        },
        setRise: function (px) { minFeet = baseFeet - px * S; rise = px * S; updateProg(); draw(); },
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
        listPlats: function () {
          var a = [];
          for (var i = 0; i < plats.length; i++) {
            var p = plats[i];
            a.push({ x: Math.round(p.x), y: Math.round(p.y - camY), w: Math.round(p.w), type: p.type, broken: p.broken, prop: p.prop ? p.prop.kind : '', used: p.prop ? !!p.prop.used : false });
          }
          return a;
        },
        crash: function () { gameOver(); }
      };
    }
  }

  function tytScr() {
    return '<div class="scr tyt" id="scr-tyt">' + nav('主屏', '跳一跳') +
      '<div class="scr-body tyt-body">' +
        '<div class="g-app">' +
          '<div class="g-head">' +
            '<div class="g-brand">跳一跳</div>' +
            '<div class="g-scores">' +
              '<div class="g-score"><span class="g-lab">得分</span><b class="t-score-val">0</b></div>' +
              '<div class="g-score"><span class="g-lab">最高</span><b class="t-best-val">0</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="t-top">' +
            '<div class="t-seg" role="group" aria-label="难度">' +
              '<button type="button" class="t-segb" data-d="1">简单</button>' +
              '<button type="button" class="t-segb" data-d="2">普通</button>' +
              '<button type="button" class="t-segb" data-d="3">困难</button>' +
            '</div>' +
            '<span class="t-diffhint">难度越高，方块越小、距离越远</span>' +
          '</div>' +
          '<div class="t-level">' +
            '<span class="t-level-t">第 <b class="t-lv-cur">1</b> / <span class="t-lv-total">10</span> 关</span>' +
            '<span class="t-level-bar"><i class="t-level-fill"></i></span>' +
            '<span class="t-level-sub">还差 <b class="t-lv-need">6</b> 跳过关</span>' +
          '</div>' +
          '<div class="t-stage">' +
            '<canvas class="t-canvas"></canvas>' +
            '<div class="t-lvup" hidden><span class="t-lvup-txt">第 2 关</span></div>' +
            '<div class="g-over t-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title">掉下去了</h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn t-again">再跳一次</button>' +
              '</div>' +
            '</div></div>' +
            '<div class="g-over t-win" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title t-win-title">通关啦！</h3><p class="g-over-sub t-win-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn t-endless">继续挑战</button>' +
                '<button type="button" class="g-btn t-winagain">再跳一次</button>' +
              '</div>' +
            '</div></div>' +
            '<div class="t-ready" hidden><span class="t-ready-t">按住屏幕蓄力，松手起跳</span>' +
              '<span class="t-ready-s">按得越久跳得越远 · 落在方块正中心 = 完美加分</span>' +
              '<span class="t-ready-tags"><i class="t-tag">中心完美 +2</i><i class="t-tag ok">连击越高加分越多</i><i class="t-tag warn">跳过头会掉下去</i></span>' +
              '<button type="button" class="g-btn t-start">开始跳跃</button></div>' +
          '</div>' +
          '<div class="g-bar t-bar">' +
            '<button type="button" class="g-btn t-pause">暂停</button>' +
            '<button type="button" class="g-btn g-new t-new">重新开始</button>' +
            '<span class="g-hint">按住蓄力 · 松手起跳</span>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  function initTyt() {
    var el = document.getElementById('scr-tyt');
    if (!el || el.__tyInited) return;
    el.__tyInited = true;
    var stage = el.querySelector('.t-stage');
    var canvas = el.querySelector('.t-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.t-score-val');
    var bestEl = el.querySelector('.t-best-val');
    var pauseBtn = el.querySelector('.t-pause');
    var newBtn = el.querySelector('.t-new');
    var overEl = el.querySelector('.t-over');
    var overSub = el.querySelector('.t-over .g-over-sub');
    var againBtn = el.querySelector('.t-again');
    var readyEl = el.querySelector('.t-ready');
    var startBtn = el.querySelector('.t-start');
    var lvCurEl = el.querySelector('.t-lv-cur');
    var lvTotalEl = el.querySelector('.t-lv-total');
    var lvNeedEl = el.querySelector('.t-lv-need');
    var lvFillEl = el.querySelector('.t-level-fill');
    var lvupEl = el.querySelector('.t-lvup');
    var lvupTxt = el.querySelector('.t-lvup-txt');
    var winEl = el.querySelector('.t-win');
    var winSub = el.querySelector('.t-win-sub');
    var endlessBtn = el.querySelector('.t-endless');
    var winAgainBtn = el.querySelector('.t-winagain');

    var KEY = 'xz.tyt.ios.v1';
    var JUMP_PER_LV = 6;   // 每成功跳 6 次过一关
    var GOAL_LV = 10;      // 通关目标关卡
    var TAN = 0.55, COS = 1 / Math.sqrt(1 + TAN * TAN), SIN = TAN * COS;   // 跳跃方向斜向上 tanθ=0.55（约 28.8°）
    // 三档起步难度（对齐在线版 / 原版 iweb/tyt 观感：方块全宽约占舞台三分之一，2026-12-21 第三轮由 86/82/78 回调到
    // 68/65/61，棋子相应瘦高——方块太大、小人像根小棍的问题一并修掉；距离/蓄力沿用原版 640→393 的 0.614 等比换算，
    // 简单档再缩短距离放慢蓄力更好上手）：
    // hw 方块水平半宽 / dMin,dMax 跳跃距离范围 / vc 蓄力速度（逻辑 px、逻辑 px/s）
    var DIFFS = [
      { hw: 68, dMin: 108, dMax: 188, vc: 170, name: '简单' },
      { hw: 65, dMin: 132, dMax: 216, vc: 185, name: '普通' },
      { hw: 61, dMin: 150, dMax: 240, vc: 200, name: '困难' }
    ];
    // 方块配色取自原版素材（橙 / 青柠 / 灰）：[顶面, 左侧面, 右侧面]
    var TONES = [
      ['#f5803a', '#b8602b', '#d77033'],
      ['#baf044', '#6c8b27', '#8fb834'],
      ['#c2c2c2', '#949494', '#c4c4c4']
    ];
    // 弹簧参数（半隐式欧拉；z 压缩为正、拉伸为负）：方块稍慢带回弹、棋子更脆更弹 → Q 弹手感
    var BLK_K = 0.00050, BLK_C = 0.011;     // 方块：ω≈0.022/ms（周期≈280ms）ζ≈0.25
    var FIG_K = 0.00137, FIG_C = 0.0207;    // 棋子：ω≈0.037/ms（周期≈170ms）ζ≈0.28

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
    var segEls = [].slice.call(el.querySelectorAll('.t-segb'));
    function paintSeg() {
      for (var i = 0; i < segEls.length; i++) segEls[i].classList.toggle('on', (+segEls[i].getAttribute('data-d')) === diff);
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: best, d: diff, maxLv: maxLv, cleared: cleared })); } catch (e) {} }
    paintSeg();

    var W = 0, H = 0, S = 1, dpr = 1;
    var state = 'ready';     // ready | run | pause | over | win
    var phase = 'idle';      // idle | charge | jump | pan | fall
    var raf = 0, last = 0;
    var level = 1, score = 0, jumpsInLv = 0, endless = false, combo = 0, lastNeed = -1, lastScoreShown = -1;
    var blocks = [], cur = 0, nxt = 1, dir = 1;
    var px = 0, py = 0, power = 0, maxPower = 0;
    var camX = 0, camY = 0, panFromX = 0, panFromY = 0, panToX = 0, panToY = 0, panT = 0, panDur = 260;
    var jFromX = 0, jFromY = 0, jToX = 0, jToY = 0, jT = 0, jDur = 420, jArc = 60, jDist = 0, jRot = 0;
    var fallVy = 0, fallRot = 0, fallVx = 0, fallT = 0;
    var pq = 0, pv = 0;      // 棋子压缩弹簧（pq 压缩量：+ 压扁 / − 拉伸；pv 速度）
    var parts = [], floats = [];
    var curP = null;         // 当前关卡参数（已乘 S）

    // 难度档为基础 + 关卡阶梯加难（幅度温和，方块始终够大、距离与速度封顶保证在屏内且跳得到）
    function lvParams() {
      var D = DIFFS[diff - 1], k = Math.max(0, level - 1);
      var hwL = Math.max(46, D.hw - Math.min(10, k * 0.8));
      var dMinL = D.dMin + Math.min(24, k * 2.6);
      var dMaxL = Math.min(248, D.dMax + Math.min(22, k * 2.4));
      var vcL = Math.min(260, D.vc + Math.min(36, k * 4));
      return { hw: hwL * S, dMin: dMinL * S, dMax: dMaxL * S, vc: vcL * S / 1000 };   // vc: 屏幕 px/ms
    }
    function bZ(b) { return Math.max(-0.22, Math.min(0.30, b.z || 0)); }
    function blockDrop(b) { return b.hw * 0.62 * 0.82 * bZ(b); }   // 方块被压扁时顶面下沉量（底边钉住不动）
    function basePoint() {
      return { x: dir > 0 ? W * 0.24 : W * 0.76, y: H * 0.72 };
    }
    function paintLevel() {
      lvCurEl.textContent = level;
      var pct = Math.max(0, Math.min(1, jumpsInLv / JUMP_PER_LV));
      lvFillEl.style.width = Math.round(pct * 1000) / 10 + '%';
      var need = Math.max(0, JUMP_PER_LV - jumpsInLv);
      if (need !== lastNeed) { lastNeed = need; lvNeedEl.textContent = need; }
    }
    function saveBest() {
      if (score <= best) { save(); return; }
      best = score; bestEl.textContent = best; save();
    }
    function measure() {
      var w = stage.clientWidth;
      if (!w) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = w; S = W / 393;
      // 高屏用 1.5 比例；矮屏按视口剩余高度收缩，保证舞台+底栏不出屏（预留 336px）
      var avail = window.innerHeight - 336;
      H = Math.round(Math.min(w * 1.5, Math.max(w * 1.05, avail)));
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (state === 'ready') { reset(); draw(); }
      else draw();
    }
    function spawnNext() {
      var P = lvParams();
      var b = blocks[cur];
      var dist = P.dMin + Math.random() * (P.dMax - P.dMin);
      var nx = b.wx + dir * dist * COS;
      var ny = b.wy - dist * SIN;
      // 相邻三块不重色（排除当前块与上一块的颜色，三色自然轮换：橙→青柠→灰→橙…）
      var excl2 = cur > 0 ? blocks[cur - 1].tone : -1;
      var cand = [];
      for (var ti = 0; ti < TONES.length; ti++) if (ti !== b.tone && ti !== excl2) cand.push(ti);
      var tone = cand[Math.floor(Math.random() * cand.length)];
      blocks.push({ wx: nx, wy: ny, hw: P.hw, tone: tone, dist: dist, z: 0, vz: 0 });
      nxt = blocks.length - 1;
    }
    function reset() {
      if (!W) return;
      level = 1; score = 0; jumpsInLv = 0; endless = false; combo = 0;
      lastNeed = -1; lastScoreShown = -1;
      parts = []; floats = []; fallT = 0; fallVy = 0; fallRot = 0; fallVx = 0; jRot = 0; pq = 0; pv = 0;
      curP = lvParams(); maxPower = curP.dMax * 1.18;
      blocks = [{ wx: 0, wy: 0, hw: curP.hw, tone: Math.floor(Math.random() * TONES.length), z: 0, vz: 0 }];
      cur = 0; px = 0; py = 0; power = 0; jT = 0;
      dir = Math.random() < 0.5 ? 1 : -1;
      spawnNext();
      var bp = basePoint();
      camX = bp.x - blocks[cur].wx; camY = bp.y - blocks[cur].wy;
      panFromX = camX; panFromY = camY; panToX = camX; panToY = camY; panT = 1;
      phase = 'idle';
      scoreEl.textContent = '0';
      paintLevel();
    }
    function start() {
      if (state === 'run') return;
      reset(); state = 'run';
      readyEl.hidden = true; overEl.hidden = true; winEl.hidden = true; lvupEl.hidden = true;
      pauseBtn.textContent = '暂停';
      stopLoop(); last = 0; raf = requestAnimationFrame(loop);
    }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function togglePause() {
      if (state === 'run') {
        state = 'pause'; stopLoop(); pauseBtn.textContent = '继续';
        if (phase === 'charge') { phase = 'idle'; power = 0; }
      } else if (state === 'pause') {
        state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop);
      }
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); phase = 'idle';
      saveBest();
      var lvTxt = endless ? '无尽第 ' + level + ' 关' : '第 ' + level + ' 关';
      overSub.textContent = lvTxt + ' · 得分 ' + score + ' · 最高 ' + best;
      overEl.classList.remove('in'); void overEl.offsetWidth; overEl.classList.add('in');
      overEl.hidden = false; draw();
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
      state = 'win'; stopLoop(); phase = 'idle';
      cleared = true; saveBest();
      winSub.textContent = '恭喜跳完全部 ' + GOAL_LV + ' 关 · 得分 ' + score + ' · 最高 ' + best;
      winEl.classList.remove('in'); void winEl.offsetWidth; winEl.classList.add('in');
      winEl.hidden = false; draw();
    }
    function beginCharge() {
      if (state !== 'run' || phase !== 'idle') return;
      phase = 'charge'; power = 0;
    }
    function releaseJump() {
      if (phase !== 'charge') return;
      if (power < 4 * S) { phase = 'idle'; power = 0; return; }   // 几乎没按住 → 视为误触取消
      doJump();
    }
    function doJump() {
      if (state !== 'run') return;
      if (phase !== 'idle' && phase !== 'charge') return;
      if (power <= 0) return;
      phase = 'jump';
      jFromX = px; jFromY = py + (blocks[cur] ? blockDrop(blocks[cur]) : 0);   // 从被压低的顶面起跳，衔接不突兀
      jDist = power;
      jToX = px + dir * power * COS;
      jToY = py - power * SIN;
      jT = 0; jRot = 0;
      jDur = 380 + Math.min(260, power * 0.8);
      jArc = 54 * S + Math.min(120 * S, power * 0.32);
      pv -= 0.012;                                  // 棋子「啵」地弹起：向上拉伸过冲
      if (blocks[cur]) blocks[cur].vz -= 0.0018;    // 脚下方块跟着往上顶（回弹拉长）
    }
    function startPan() {
      panFromX = camX; panFromY = camY;
      var bp = basePoint();
      panToX = bp.x - blocks[cur].wx; panToY = bp.y - blocks[cur].wy;
      panT = 0; panDur = 260;
      phase = 'pan';
    }
    function spawnFloat(wx, wy, txt) {
      floats.push({ x: wx, y: wy - 96 * S, txt: txt, life: 900, max: 900 });
    }
    function spawnDust(wx, wy) {
      for (var i = 0; i < 7; i++) {
        var a = Math.PI * (1.04 + Math.random() * 0.92);   // 由落点向左右斜上方散开的白色小尘点
        var sp = (0.020 + Math.random() * 0.050) * S;
        parts.push({ x: wx + (Math.random() - 0.5) * 16 * S, y: wy - 1 * S, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, life: 380 + Math.random() * 160, max: 520, size: (1.1 + Math.random() * 1.5) * S, c: '#ffffff' });
      }
    }
    function spawnSpark(wx, wy) {
      for (var i = 0; i < 9; i++) {
        var a = Math.random() * Math.PI * 2, sp = (0.04 + Math.random() * 0.07) * S;
        parts.push({ x: wx, y: wy, vx: Math.cos(a) * sp, vy: -Math.abs(Math.sin(a)) * sp - 0.02 * S, life: 520, max: 520, size: (1.8 + Math.random() * 2.2) * S });
      }
    }
    function land() {
      var tb = blocks[nxt];
      var dx = px - tb.wx, dy = py - tb.wy;
      var inside = Math.abs(dx) / tb.hw + Math.abs(dy) / (tb.hw * 0.575) <= 1;
      if (!inside) {
        // 没踩在方块顶面菱形内 → 掉落
        phase = 'fall'; fallT = 0; fallVy = 0; fallRot = 0; fallVx = dir * 0.035 * S;
        return;
      }
      blocks[nxt].vz += 0.0034;    // 落地冲击：目标方块被踩得一沉再回弹
      pv += 0.0065;                // 棋子落地压扁后弹起摇摆
      spawnDust(px, py);
      cur = nxt;
      var perfect = Math.abs(dx) <= tb.hw * 0.20;
      if (perfect) {
        combo++;
        var bonus = Math.min(10, 2 * combo);
        score += bonus;
        spawnFloat(tb.wx, tb.wy, combo > 1 ? '完美 +' + bonus + ' ×' + combo : '完美 +' + bonus);
        spawnSpark(tb.wx, tb.wy);
        spawnDust(px, py);
      } else {
        combo = 0;
        score += 1;
      }
      if (score !== lastScoreShown) { lastScoreShown = score; scoreEl.textContent = score; }
      jumpsInLv++;
      if (jumpsInLv >= JUMP_PER_LV) {
        if (endless) {
          level++; jumpsInLv = 0;
          if (level > maxLv) { maxLv = level; save(); }
          curP = lvParams(); maxPower = curP.dMax * 1.18;
          levelUpFlash(level);
        } else if (level >= GOAL_LV) {
          jumpsInLv = JUMP_PER_LV;
          paintLevel();
          win();
          return;
        } else {
          level++; jumpsInLv = 0;
          if (level > maxLv) { maxLv = level; save(); }
          levelUpFlash(level);
        }
      }
      curP = lvParams(); maxPower = curP.dMax * 1.18;
      paintLevel();
      dir = Math.random() < 0.5 ? 1 : -1;
      spawnNext();
      startPan();
    }
    function step(dt) {
      var i;
      // —— 弹簧：方块（蓄力时被压扁；松手后回弹并向上拉长过冲；落地冲击回弹）——
      for (i = 0; i < blocks.length; i++) {
        var bb = blocks[i];
        var bT = 0;
        if (phase === 'charge' && i === cur) bT = 0.17 * Math.pow(Math.min(1, power / maxPower), 0.9);
        bb.vz += ((bT - bb.z) * BLK_K - bb.vz * BLK_C) * dt;
        bb.z += bb.vz * dt;
      }
      // —— 弹簧：棋子（蓄力越久蹲得越矮；松手弹起拉伸；落地压扁后回弹摇摆）——
      var pT = 0;
      if (phase === 'charge') pT = 0.34 * Math.pow(Math.min(1, power / maxPower), 0.85);
      else if (phase === 'jump') pT = -0.10;
      pv += ((pT - pq) * FIG_K - pv * FIG_C) * dt;
      pq += pv * dt;
      if (pq > 0.42) { pq = 0.42; if (pv > 0) pv = 0; }
      if (pq < -0.32) { pq = -0.32; if (pv < 0) pv = 0; }
      if (phase === 'charge') {
        power = Math.min(maxPower, power + curP.vc * dt);
      } else if (phase === 'jump') {
        jT += dt;
        var t = Math.min(1, jT / jDur);
        px = jFromX + (jToX - jFromX) * t;
        py = jFromY + (jToY - jFromY) * t - jArc * 4 * t * (1 - t);
        jRot = (dir > 0 ? 1 : -1) * t * Math.PI * 2;
        if (t >= 1) { px = jToX; py = jToY; jRot = 0; land(); if (state !== 'run') return; }
      } else if (phase === 'pan') {
        panT += dt;
        var tt = Math.min(1, panT / panDur);
        var ee = 1 - Math.pow(1 - tt, 3);
        camX = panFromX + (panToX - panFromX) * ee;
        camY = panFromY + (panToY - panFromY) * ee;
        if (tt >= 1) { camX = panToX; camY = panToY; phase = 'idle'; power = 0; }
      } else if (phase === 'fall') {
        fallT += dt;
        fallVy += 0.0019 * S * dt;
        px += fallVx * dt;
        py += fallVy * dt;
        fallRot += 0.0035 * (dir > 0 ? 1 : -1) * dt;
        if (fallT > 800 || (py + camY) > H + 90 * S) { gameOver(); return; }
      }
      for (i = parts.length - 1; i >= 0; i--) {
        var p = parts[i]; p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.vy += 0.00035 * S * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
      for (i = floats.length - 1; i >= 0; i--) {
        var f = floats[i]; f.life -= dt;
        if (f.life <= 0) { floats.splice(i, 1); continue; }
        f.y -= 0.03 * S * dt;
      }
    }
    function loop(ts) {
      raf = 0;
      if (!el.classList.contains('open')) { togglePause(); return; }   // 离开屏自动暂停
      if (!last) last = ts;
      var dt = Math.min(40, ts - last); last = ts;
      if (state !== 'run') { draw(); return; }
      step(dt);
      draw();
      if (state === 'run') raf = requestAnimationFrame(loop);
    }
    function rr(x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function drawBlock(sx, sy, b) {
      var hw = b.hw, z = bZ(b);
      var hh = hw * 0.575;        // 顶面菱形垂直半高（对齐原版 134:77）
      var bh = hw * 0.62;         // 方块厚度（对齐原版 82:134）
      var c = TONES[b.tone % TONES.length];
      // 压扁：顶面变宽变扁、厚度变薄（底边钉住）；拉伸（z<0）则反过来变高变窄
      var wx = hw * (1 + 0.32 * z), hx = hh * (1 + 0.32 * z);
      var bhc = bh * (1 - 0.82 * z);
      var ty = sy + (bh - bhc);
      // 地面柔影（压在方块底下，随压缩/拉伸微动）
      ctx.save();
      ctx.translate(sx, ty + hx + bhc - hw * 0.09);
      ctx.scale(1, 0.42);
      var sg = ctx.createRadialGradient(0, 0, hw * 0.30, 0, 0, hw * 1.24);
      sg.addColorStop(0, 'rgba(52, 58, 112, 0.20)'); sg.addColorStop(1, 'rgba(52, 58, 112, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, hw * 1.24, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // 左侧面（最暗，上亮下暗）
      ctx.beginPath();
      ctx.moveTo(sx - wx, ty); ctx.lineTo(sx, ty + hx); ctx.lineTo(sx, ty + hx + bhc); ctx.lineTo(sx - wx, ty + bhc); ctx.closePath();
      ctx.fillStyle = c[1]; ctx.fill();
      var gl = ctx.createLinearGradient(0, ty, 0, ty + hx + bhc);
      gl.addColorStop(0, 'rgba(255,255,255,0.10)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,0.14)');
      ctx.fillStyle = gl; ctx.fill();
      // 右侧面（中间调）
      ctx.beginPath();
      ctx.moveTo(sx, ty + hx); ctx.lineTo(sx + wx, ty); ctx.lineTo(sx + wx, ty + bhc); ctx.lineTo(sx, ty + hx + bhc); ctx.closePath();
      ctx.fillStyle = c[2]; ctx.fill();
      var gr = ctx.createLinearGradient(0, ty, 0, ty + hx + bhc);
      gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.10)');
      ctx.fillStyle = gr; ctx.fill();
      // 顶面菱形（原版纯色平顶，只加极淡的左亮右暗光泽）
      ctx.beginPath();
      ctx.moveTo(sx, ty - hx); ctx.lineTo(sx + wx, ty); ctx.lineTo(sx, ty + hx); ctx.lineTo(sx - wx, ty); ctx.closePath();
      ctx.fillStyle = c[0]; ctx.fill();
      var gt = ctx.createLinearGradient(sx - wx, ty - hx, sx + wx, ty + hx);
      gt.addColorStop(0, 'rgba(255,255,255,0.14)'); gt.addColorStop(0.55, 'rgba(255,255,255,0)'); gt.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = gt; ctx.fill();
      // 顶沿高光细边
      ctx.strokeStyle = 'rgba(255,255,255,0.40)'; ctx.lineWidth = Math.max(1, hw * 0.02); ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(sx - wx, ty); ctx.lineTo(sx, ty - hx); ctx.lineTo(sx + wx, ty); ctx.stroke();
    }
    function drawFigure(x, y, sq, rot) {
      // 深靛蓝棋子小人（对齐在线版 easegame「hold-and-jump」的棋子：圆头 + 细颈 + 圆锥裙摆、底部圆弧圆润收口，无五官）：
      // 高 76 逻辑 px ≈ 方块全宽（136）的 0.56；裙摆最宽处半宽 bw=13（全宽 26 ≈ 方块全宽 0.19），宽高比 0.34 与参考图一致
      // 底部不用硬直线切平：裙摆最宽处在 y=-9，往下是一段扁而宽的半椭圆弧（rx=bw、ry=9.5，最低点 y=+0.5）圆润收口，像棋子的圆脚整只坐在方块上
      var h = 76 * S, rh = 10.5 * S, bw = 13 * S, yb = -9 * S, ry = 9.5 * S, rn = 4.8 * S;
      ctx.save();
      ctx.translate(x, y);
      if (rot) { ctx.translate(0, -h * 0.5); ctx.rotate(rot); ctx.translate(0, h * 0.5); }
      var sx2 = 1 / Math.sqrt(Math.max(0.3, sq));   // 压扁时变宽、拉伸时变细（近似保体积，更有弹性）
      ctx.scale(sx2, sq);
      var hy = -h + rh;
      // 身体：细颈 (-rn,-57) → 圆锥裙摆平滑外扩到 (-bw,yb) → 下半椭圆弧圆底 → 镜像回颈
      ctx.beginPath();
      ctx.moveTo(-rn, -57 * S);
      ctx.bezierCurveTo(-7.4 * S, -45 * S, -12.2 * S, -27 * S, -bw, yb);
      ctx.ellipse(0, yb, bw, ry, 0, Math.PI, 0, true);                   // 圆润底部：半椭圆下弧收口（最低 y=+0.5S），不是切平
      ctx.bezierCurveTo(12.2 * S, -27 * S, 7.4 * S, -45 * S, rn, -57 * S);
      ctx.closePath();
      var g = ctx.createLinearGradient(-bw, 0, bw, 0);
      g.addColorStop(0, '#252946'); g.addColorStop(0.34, '#343960'); g.addColorStop(0.70, '#4d477c'); g.addColorStop(1, '#383b68');
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      // 上亮下暗的体积渐变
      var vg = ctx.createLinearGradient(0, -h, 0, 0);
      vg.addColorStop(0, 'rgba(255,255,255,0.10)'); vg.addColorStop(0.42, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(6,8,28,0.32)');
      ctx.fillStyle = vg; ctx.fillRect(-bw * 2, -h, bw * 4, h + 2 * S);
      // 身体左缘弧光
      var bg2 = ctx.createLinearGradient(-bw, 0, bw * 0.1, 0);
      bg2.addColorStop(0, 'rgba(152,164,228,0.34)'); bg2.addColorStop(1, 'rgba(152,164,228,0)');
      ctx.fillStyle = bg2; ctx.fillRect(-bw, -60 * S, bw * 1.1, 60 * S);
      ctx.restore();
      // 头球
      ctx.beginPath(); ctx.arc(0, hy, rh, 0, Math.PI * 2);
      var hb = ctx.createLinearGradient(-rh, 0, rh, 0);
      hb.addColorStop(0, '#2a2d4e'); hb.addColorStop(0.42, '#3b3f6a'); hb.addColorStop(0.74, '#4f4a80'); hb.addColorStop(1, '#3a3d6e');
      ctx.fillStyle = hb; ctx.fill();
      ctx.save(); ctx.clip();
      // 头球左上柔和受光
      var hg = ctx.createRadialGradient(-rh * 0.36, hy - rh * 0.38, 0, -rh * 0.36, hy - rh * 0.38, rh * 1.15);
      hg.addColorStop(0, 'rgba(176,186,240,0.72)'); hg.addColorStop(0.5, 'rgba(150,160,222,0.20)'); hg.addColorStop(1, 'rgba(150,160,222,0)');
      ctx.fillStyle = hg; ctx.fillRect(-rh, hy - rh, rh * 2, rh * 2);
      ctx.restore();
      ctx.restore();
    }
    function drawPowerBar() {
      var bw = 132 * S, bh = 9 * S, bx = (W - bw) / 2, by = H - 30 * S;
      var ratio = Math.min(1, power / maxPower);
      ctx.fillStyle = 'rgba(90, 50, 20, 0.14)';
      rr(bx - 3 * S, by - 3 * S, bw + 6 * S, bh + 6 * S, (bh + 6 * S) / 2); ctx.fill();
      ctx.fillStyle = 'hsl(' + (120 - 125 * ratio) + ', 68%, 52%)';
      rr(bx, by, Math.max(bh, bw * ratio), bh, bh / 2); ctx.fill();
    }
    function draw() {
      if (!W) return;
      var i;
      // 背景：淡薰衣草渐变（取自原版 bg）+ 顶部柔光
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f6f7fe'); g.addColorStop(0.55, '#eff1fb'); g.addColorStop(1, '#e7eaf8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rg = ctx.createRadialGradient(W * 0.5, H * 0.10, 0, W * 0.5, H * 0.10, W * 0.85);
      rg.addColorStop(0, 'rgba(255,255,255,0.65)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      // 方块（远 → 近）
      var order = blocks.slice().sort(function (a, b) { return a.wy - b.wy; });
      for (i = 0; i < order.length; i++) {
        var b = order[i];
        var sx = b.wx + camX, sy = b.wy + camY;
        if (sy < -160 * S || sy > H + 240 * S) continue;
        drawBlock(sx, sy, b);
      }
      // 玩家（站在方块顶面：方块被压扁时脚底跟着沉下去）
      var psx = px + camX, psy = py + camY;
      if (phase !== 'jump' && phase !== 'fall' && blocks[cur]) psy += blockDrop(blocks[cur]);
      var sq = Math.max(0.58, Math.min(1.34, 1 - pq));   // 棋子压缩/拉伸：pq>0 变矮变宽，pq<0 变高变细
      // 阴影（压扁时摊开、腾空时缩小）
      var rad = 12.8 * S * (1 + 0.30 * Math.max(0, pq)) * (phase === 'jump' ? Math.max(0.35, 1 - Math.sin(Math.min(1, jT / jDur) * Math.PI) * 0.6) : 1);
      ctx.fillStyle = 'rgba(60, 64, 110, 0.22)';
      ctx.beginPath(); ctx.ellipse(psx, psy + 1.6 * S, rad, rad * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      drawFigure(psx, psy, sq, phase === 'fall' ? fallRot : jRot);
      // 粒子
      for (i = 0; i < parts.length; i++) {
        var p = parts[i], a = Math.max(0, p.life / p.max);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.c || '#ffb347';
        ctx.beginPath(); ctx.arc(p.x + camX, p.y + camY, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // 浮字
      for (i = 0; i < floats.length; i++) {
        var f = floats[i], af = Math.max(0, Math.min(1, f.life / (f.max * 0.45)));
        ctx.save();
        ctx.globalAlpha = af;
        ctx.fillStyle = '#e0762f';
        ctx.font = '800 ' + (17 * S) + 'px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(f.txt, f.x + camX, f.y + camY);
        ctx.restore();
      }
      // 蓄力条
      if (phase === 'charge') drawPowerBar();
    }
    // 触控：按住蓄力、松手起跳（离开屏自动暂停）
    function tDown(e) {
      if (!el.classList.contains('open')) return;
      if (state === 'pause') { togglePause(); return; }
      if (state !== 'run') return;
      if (phase !== 'idle') return;
      e.preventDefault();
      beginCharge();
    }
    function tUp(e) {
      if (state !== 'run' || phase !== 'charge') return;
      if (e && e.cancelable) e.preventDefault();
      releaseJump();
    }
    canvas.addEventListener('touchstart', tDown, { passive: false });
    canvas.addEventListener('touchend', tUp, { passive: false });
    canvas.addEventListener('touchcancel', tUp, { passive: false });
    // 鼠标（桌面浏览器 / 调试）
    canvas.addEventListener('mousedown', function (e) { if (state === 'run' && phase === 'idle') { e.preventDefault(); beginCharge(); } });
    window.addEventListener('mouseup', function () { if (phase === 'charge') releaseJump(); });

    for (var si = 0; si < segEls.length; si++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var d = +btn.getAttribute('data-d');
          if (d === diff) return;
          diff = d; save(); paintSeg();
          stopLoop(); state = 'ready'; reset(); draw();
          readyEl.hidden = false; overEl.hidden = true; winEl.hidden = true; lvupEl.hidden = true;
          pauseBtn.textContent = '暂停';
        });
      })(segEls[si]);
    }

    startBtn.addEventListener('click', start);
    againBtn.addEventListener('click', start);
    winAgainBtn.addEventListener('click', start);
    newBtn.addEventListener('click', function () {
      if (state === 'run' || state === 'pause') {
        if (score > best) { best = score; bestEl.textContent = best; }
        save(); stopLoop();
      }
      state = 'ready'; start();
    });
    endlessBtn.addEventListener('click', function () {
      if (state !== 'win') return;
      endless = true; winEl.hidden = true; lvupEl.hidden = true;
      dir = Math.random() < 0.5 ? 1 : -1;
      spawnNext();
      startPan();
      pauseBtn.textContent = '暂停';
      state = 'run'; last = 0; raf = requestAnimationFrame(loop);
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'over' || state === 'win') { start(); return; }
      togglePause();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && el.classList.contains('open') && state === 'run') togglePause();
    });

    reset(); draw();
    readyEl.hidden = false;
    window.addEventListener('resize', function () { if (el.classList.contains('open')) measure(); });
    var mo = new MutationObserver(function () {
      if (el.classList.contains('open') && !W) { measure(); mo.disconnect(); }
    });
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });

    // 仅自动化验收用（URL 带 ?tytest=1）：暴露状态与操控，正常访问不存在该钩子
    if (/[?&]tytest=1/.test(location.search)) {
      window.__tyTest = el.__tyTest = {
        info: function () {
          var bp = blocks[cur], tn = blocks[nxt];
          return { state: state, phase: phase, level: level, score: score, best: best, diff: diff, endless: endless,
                   combo: combo, jumpsInLv: jumpsInLv, maxLv: maxLv, cleared: cleared,
                   x: Math.round(px), y: Math.round(py), power: Math.round(power), dir: dir,
                   blocks: blocks.length, cur: cur, nxt: nxt,
                   curSx: Math.round(bp.wx + camX), curSy: Math.round(bp.wy + camY),
                   nxtSx: Math.round(tn.wx + camX), nxtSy: Math.round(tn.wy + camY),
                   nxtHw: Math.round(tn.hw), nxtDist: Math.round(tn.dist || 0),
                   W: Math.round(W), H: Math.round(H), S: Math.round(S * 1000) / 1000, camX: Math.round(camX), camY: Math.round(camY),
                   canvasW: Math.round(canvas.getBoundingClientRect().width), canvasH: Math.round(canvas.getBoundingClientRect().height),
                   winShown: !winEl.hidden, overShown: !overEl.hidden, lvupShown: !lvupEl.hidden, lvCur: lvCurEl.textContent, lvNeed: lvNeedEl.textContent,
                   fill: lvFillEl.style.width, overSub: overSub.textContent, winSub: winSub.textContent, lvupTxt: lvupTxt.textContent,
                   pq: Math.round(pq * 1000) / 1000, bz: Math.round((blocks[cur].z || 0) * 1000) / 1000, nz: Math.round((blocks[nxt].z || 0) * 1000) / 1000 };
        },
        aim: function () {
          var t = blocks[nxt];
          var want = t.dist - dir * ((px - blocks[cur].wx) / COS);
          return { dist: Math.round(t.dist), hw: Math.round(t.hw), dir: dir, idealPower: Math.round(want), nxtSx: Math.round(t.wx + camX), nxtSy: Math.round(t.wy + camY) };
        },
        recenter: function () { px = blocks[cur].wx; py = blocks[cur].wy; },
        setPower: function (v) { if (phase === 'idle' || phase === 'charge') power = v; },
        jump: function () { if (state === 'run' && (phase === 'idle' || phase === 'charge')) doJump(); },
        autoJump: function (delta) {
          if (state !== 'run' || (phase !== 'idle' && phase !== 'charge')) return false;
          var t = blocks[nxt];
          power = Math.max(1, t.dist - dir * ((px - blocks[cur].wx) / COS) + (delta || 0));
          doJump();
          return true;
        },
        crash: function () {
          if (state === 'run' && (phase === 'idle' || phase === 'charge')) { phase = 'fall'; fallT = 0; fallVy = 0; fallRot = 0; fallVx = 0; }
        }
      };
    }
  }

  /* ---------- 合成大西瓜（dxg）：改编自 iweb/game-new/yx/wddxg（Cocos 版「合成大西瓜」正常模式 wuDi=false / firstFruit=0），
     纯 Canvas 2D 矢量重写（不引原版 Cocos 引擎 3.2M 与贴图，零外部资源），自带圆形刚体物理 + 10 种矢量水果 + 大西瓜奖励动画。
     玩法对齐原版：葡萄→樱桃→橘子→柠檬→猕猴桃→西红柿→桃子→菠萝→椰子→西瓜（10 级，半径取原版贴图 52/80/108/119/153/183/193/258/308/308 的一半）；
     同级相碰合成下一级；得分 = 合成结果等级（樱桃 1 … 西瓜 9），两个西瓜相碰合成大西瓜 +10+100 分并消失；
     开局前 6 颗按原版 startFruits [0,0,1,2,2,3]，之后随机 0..4；最高已落罐水果顶端越过警戒线 20 原版像素（约 8px，对齐原版 testEnd）、不要求静止，累计 0.9s 判负。存档 xz.dxg.ios.v1 ---------- */
  function dxgScr() {
    return '<div class="scr dxg" id="scr-dxg">' + nav('主屏', '合成大西瓜') +
      '<div class="scr-body dxg-body">' +
        '<div class="g-app">' +
          '<div class="g-head">' +
            '<div class="g-brand">合成大西瓜</div>' +
            '<div class="g-scores">' +
              '<div class="g-score"><span class="g-lab">得分</span><b class="dg-score-val">0</b></div>' +
              '<div class="g-score"><span class="g-lab">最高</span><b class="dg-best-val">0</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="dg-top">' +
            '<button type="button" class="dg-next" aria-label="下一颗水果，点一下换一个"><span class="dg-next-t">下一颗</span><canvas class="dg-next-cv"></canvas><span class="dg-next-lb">葡萄</span></button>' +
            '<span class="dg-tip">左右拖动选位置，松手掉落</span>' +
          '</div>' +
          '<div class="dg-stage">' +
            '<canvas class="dg-canvas"></canvas>' +
            '<div class="g-over dg-over" hidden><div class="g-over-card">' +
              '<h3 class="g-over-title">装不下啦</h3><p class="g-over-sub"></p>' +
              '<div class="g-over-acts">' +
                '<button type="button" class="g-btn dg-again">再来一局</button>' +
              '</div>' +
            '</div></div>' +
            '<div class="dg-ready" hidden>' +
              '<span class="dg-ready-t">合成大西瓜</span>' +
              '<span class="dg-ready-s">左右拖动水果选位置，松手掉落<br>两颗一样大的碰到一起，就合成下一个更大的</span>' +
              '<span class="dg-ready-tags"><i class="dg-tag">葡萄→樱桃→橘子→柠檬→猕猴桃</i><i class="dg-tag ok">西红柿→桃子→菠萝→椰子→西瓜</i><i class="dg-tag warn">两瓜合成大西瓜 +100</i></span>' +
              '<button type="button" class="g-btn dg-start">开始游戏</button>' +
            '</div>' +
          '</div>' +
          '<div class="g-bar dg-bar">' +
            '<button type="button" class="g-btn dg-pause">暂停</button>' +
            '<button type="button" class="g-btn g-new dg-new">重新开始</button>' +
            '<span class="g-hint">拖动选位置 · 松手掉落</span>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  function initDxg() {
    var el = document.getElementById('scr-dxg');
    if (!el || el.__dxInited) return;
    el.__dxInited = true;
    var stage = el.querySelector('.dg-stage');
    var canvas = el.querySelector('.dg-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = el.querySelector('.dg-score-val');
    var bestEl = el.querySelector('.dg-best-val');
    var pauseBtn = el.querySelector('.dg-pause');
    var newBtn = el.querySelector('.dg-new');
    var overEl = el.querySelector('.dg-over');
    var overSub = el.querySelector('.dg-over .g-over-sub');
    var againBtn = el.querySelector('.dg-again');
    var readyEl = el.querySelector('.dg-ready');
    var startBtn = el.querySelector('.dg-start');
    var nextBtn = el.querySelector('.dg-next');
    var nextCv = el.querySelector('.dg-next-cv');
    var nextLb = el.querySelector('.dg-next-lb');
    var tipEl = el.querySelector('.dg-tip');

    var KEY = 'xz.dxg.ios.v1';
    // 10 级水果：名称 / 原版贴图半径（iweb wddxg res.import 0ab855d50 SpriteFrame：52/80/108/119/153/183/193/258/308/308，720 设计宽舞台）
    var NAMES = ['葡萄', '樱桃', '橘子', '柠檬', '猕猴桃', '西红柿', '桃子', '菠萝', '椰子', '西瓜'];
    var RW = [26, 40, 54, 59.5, 76, 91.5, 96.5, 129, 154, 154];
    var JUICE = ['#a76fe2', '#f2414f', '#ff9d2e', '#ffe02e', '#9ccf35', '#f64b31', '#ff9c7c', '#f7b62c', '#9c6a3a', '#5cbd4a'];
    var SEED = [0, 0, 1, 2, 2, 3];     // 原版 startFruits（开局前 6 颗，0=葡萄 1=樱桃 2=橘子 3=柠檬）
    var RAND_MAX = 5;                  // 原版随机区间 [0, 5) → 0..4
    var GRAV = 2500;                   // 重力（×S 后为 css px/s²）
    var REST = 0.10, WALL_REST = 0.08, TANG = 0.84;   // 水果弹性 / 墙弹性 / 切向速度保留（模拟摩擦）

    var state = 'ready', W = 0, H = 0, S = 1, dpr = 1;
    var wallW = 7, inL = 21, inR = 312, botY = 480, lineY = 84, inTop = 30, kR = 0.4;
    var RAD = [];
    var sprites = [];
    var fruits = [], merges = [], parts = [], floats = [], pops = [];
    var giant = null;
    var pend = null, curLv = 0, nextLv = 0, seedIdx = 0;
    var score = 0, best = 0;
    var simT = 0, dangerT = 0, dragging = false;
    var raf = 0, last = 0;

    try {
      var sv = JSON.parse(localStorage.getItem(KEY) || '{}');
      best = sv && sv.best > 0 ? sv.best : 0;
    } catch (e) {}
    bestEl.textContent = best;
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: best })); } catch (e) {} }

    function rrect(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }
    function backOut(t) { var u = t - 1; return 1 + 2.70158 * u * u * u + 1.70158 * u * u; }

    // ---------- 矢量水果（离屏精灵：首次用到时按当前半径画一次，之后 drawImage） ----------
    function paintFruit(g, lv, R) {
      var i, a, gr, rr;
      g.save();
      g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.clip();
      if (lv === 0) {
        // 葡萄：紫圆球 + 顶部小蒂
        gr = g.createRadialGradient(-R * 0.34, -R * 0.38, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#dcb8ff'); gr.addColorStop(0.40, '#a76fe2'); gr.addColorStop(0.82, '#7c46c6'); gr.addColorStop(1, '#5e2ea2');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.ellipse(-R * 0.36, -R * 0.40, R * 0.20, R * 0.12, -0.6, 0, 6.2832); g.fill();
        g.strokeStyle = '#6b4423'; g.lineWidth = Math.max(1.2, R * 0.13); g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, -R * 0.86); g.lineTo(R * 0.08, -R * 0.98); g.stroke();
        g.fillStyle = '#6fbf4a';
        g.beginPath(); g.ellipse(R * 0.2, -R * 0.78, R * 0.22, R * 0.11, 0.5, 0, 6.2832); g.fill();
      } else if (lv === 1) {
        // 樱桃：红球 + 弯梗绿叶
        gr = g.createRadialGradient(-R * 0.32, -R * 0.36, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#ffa0a8'); gr.addColorStop(0.4, '#f2414f'); gr.addColorStop(0.82, '#c8182c'); gr.addColorStop(1, '#9c0f22');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.ellipse(-R * 0.36, -R * 0.40, R * 0.22, R * 0.12, -0.6, 0, 6.2832); g.fill();
        g.strokeStyle = '#5c8f3a'; g.lineWidth = Math.max(1.2, R * 0.10); g.lineCap = 'round';
        g.beginPath(); g.moveTo(-R * 0.02, -R * 0.86); g.quadraticCurveTo(R * 0.16, -R * 0.99, R * 0.34, -R * 0.9); g.stroke();
        g.fillStyle = '#7cc957';
        g.beginPath(); g.ellipse(R * 0.32, -R * 0.82, R * 0.3, R * 0.13, -0.42, 0, 6.2832); g.fill();
      } else if (lv === 2) {
        // 橘子：橙球 + 表皮小孔 + 蒂叶
        gr = g.createRadialGradient(-R * 0.34, -R * 0.38, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#ffd48c'); gr.addColorStop(0.42, '#ff9d2e'); gr.addColorStop(0.85, '#f07c0c'); gr.addColorStop(1, '#d96400');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(175,84,0,0.20)';
        for (i = 0; i < 18; i++) {
          a = i * 0.86; rr = R * (0.3 + 0.55 * ((i * 37) % 10) / 10);
          g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, R * 0.03, 0, 6.2832); g.fill();
        }
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.beginPath(); g.ellipse(-R * 0.36, -R * 0.42, R * 0.2, R * 0.11, -0.6, 0, 6.2832); g.fill();
        g.fillStyle = '#58a83b';
        g.beginPath(); g.ellipse(-R * 0.22, -R * 0.82, R * 0.24, R * 0.11, -0.42, 0, 6.2832); g.fill();
        g.beginPath(); g.ellipse(R * 0.22, -R * 0.82, R * 0.24, R * 0.11, 0.42, 0, 6.2832); g.fill();
        g.fillStyle = '#6b4423';
        g.beginPath(); g.arc(0, -R * 0.85, R * 0.07, 0, 6.2832); g.fill();
      } else if (lv === 3) {
        // 柠檬：斜放的黄椭圆 + 两头小尖
        g.rotate(-0.42);
        g.fillStyle = '#f2cf24';
        g.beginPath(); g.ellipse(-R * 0.86, 0, R * 0.15, R * 0.11, 0, 0, 6.2832); g.fill();
        g.beginPath(); g.ellipse(R * 0.86, 0, R * 0.15, R * 0.11, 0, 0, 6.2832); g.fill();
        gr = g.createRadialGradient(-R * 0.28, -R * 0.34, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#fff7b0'); gr.addColorStop(0.42, '#ffe32e'); gr.addColorStop(0.84, '#f0c400'); gr.addColorStop(1, '#d2a300');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, R * 0.9, R * 0.66, 0, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(190,140,0,0.22)';
        for (i = 0; i < 12; i++) {
          a = i * 0.92; rr = R * (0.25 + 0.5 * ((i * 29) % 10) / 10);
          g.beginPath(); g.ellipse(Math.cos(a) * rr * 1.2, Math.sin(a) * rr * 0.8, R * 0.035, R * 0.025, 0, 0, 6.2832); g.fill();
        }
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.beginPath(); g.ellipse(-R * 0.3, -R * 0.28, R * 0.3, R * 0.11, -0.1, 0, 6.2832); g.fill();
      } else if (lv === 4) {
        // 猕猴桃切面：褐皮外圈 + 绿肉 + 白心 + 放射籽
        g.fillStyle = '#8a6238'; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = '#a07a4c'; g.beginPath(); g.arc(0, 0, R * 0.93, 0, 6.2832); g.fill();
        gr = g.createRadialGradient(0, 0, R * 0.05, 0, 0, R * 0.88);
        gr.addColorStop(0, '#f6fad4'); gr.addColorStop(0.24, '#d2e96e'); gr.addColorStop(0.7, '#9ccf35'); gr.addColorStop(1, '#7cb82a');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.87, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.30)'; g.lineWidth = Math.max(1, R * 0.03);
        for (i = 0; i < 16; i++) {
          a = i * 6.2832 / 16;
          g.beginPath(); g.moveTo(Math.cos(a) * R * 0.24, Math.sin(a) * R * 0.24); g.lineTo(Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.82); g.stroke();
        }
        g.fillStyle = '#f8fbdc'; g.beginPath(); g.ellipse(0, 0, R * 0.25, R * 0.31, 0, 0, 6.2832); g.fill();
        g.fillStyle = '#2a2214';
        for (i = 0; i < 16; i++) {
          a = i * 6.2832 / 16 + 0.196;
          g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, -R * 0.47, R * 0.036, R * 0.08, 0, 0, 6.2832); g.fill(); g.restore();
        }
      } else if (lv === 5) {
        // 西红柿：红球 + 五瓣绿蒂
        gr = g.createRadialGradient(-R * 0.32, -R * 0.36, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#ff9e80'); gr.addColorStop(0.4, '#f64b31'); gr.addColorStop(0.85, '#d92b1c'); gr.addColorStop(1, '#ad1a12');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.beginPath(); g.ellipse(-R * 0.36, -R * 0.40, R * 0.21, R * 0.11, -0.6, 0, 6.2832); g.fill();
        g.fillStyle = '#3f8f3a';
        for (i = 0; i < 5; i++) {
          a = (i - 2) * 0.62;
          g.save(); g.translate(0, -R * 0.64); g.rotate(a);
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(R * 0.15, -R * 0.15, 0, -R * 0.32); g.quadraticCurveTo(-R * 0.15, -R * 0.15, 0, 0); g.fill();
          g.restore();
        }
        g.beginPath(); g.arc(0, -R * 0.64, R * 0.12, 0, 6.2832); g.fill();
      } else if (lv === 6) {
        // 桃子：粉橙球 + 中缝 + 顶叶
        gr = g.createRadialGradient(-R * 0.3, -R * 0.34, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#ffe6c0'); gr.addColorStop(0.45, '#ffb48c'); gr.addColorStop(0.85, '#ff8366'); gr.addColorStop(1, '#e85d4c');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(205, 86, 66, 0.42)'; g.lineWidth = Math.max(1.4, R * 0.06); g.lineCap = 'round';
        g.beginPath(); g.moveTo(R * 0.02, -R * 0.86); g.quadraticCurveTo(R * 0.34, 0, R * 0.06, R * 0.9); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.ellipse(-R * 0.34, -R * 0.36, R * 0.24, R * 0.14, -0.55, 0, 6.2832); g.fill();
        g.fillStyle = '#4f9f43';
        g.beginPath(); g.ellipse(R * 0.14, -R * 0.74, R * 0.24, R * 0.11, -0.5, 0, 6.2832); g.fill();
        g.beginPath(); g.ellipse(-R * 0.14, -R * 0.76, R * 0.22, R * 0.1, 0.5, 0, 6.2832); g.fill();
      } else if (lv === 7) {
        // 菠萝：黄椭圆 + 菱形网格 + 顶部冠叶
        gr = g.createLinearGradient(-R, -R, R, R);
        gr.addColorStop(0, '#ffe46e'); gr.addColorStop(0.5, '#f7b62c'); gr.addColorStop(1, '#e09412');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, R * 0.16, R * 0.86, R * 0.8, 0, 0, 6.2832); g.fill();
        g.save(); g.beginPath(); g.ellipse(0, R * 0.16, R * 0.86, R * 0.8, 0, 0, 6.2832); g.clip();
        g.strokeStyle = 'rgba(170, 88, 0, 0.42)'; g.lineWidth = Math.max(1, R * 0.05);
        for (i = -5; i <= 5; i++) {
          g.beginPath(); g.moveTo(-R + i * R * 0.32, -R); g.lineTo(R + i * R * 0.32, R); g.stroke();
          g.beginPath(); g.moveTo(R - i * R * 0.32, -R); g.lineTo(-R - i * R * 0.32, R); g.stroke();
        }
        g.restore();
        g.fillStyle = 'rgba(255,255,255,0.42)';
        g.beginPath(); g.ellipse(-R * 0.34, -R * 0.26, R * 0.2, R * 0.1, -0.6, 0, 6.2832); g.fill();
        g.fillStyle = '#3f8f3a';
        for (i = -2; i <= 2; i++) {
          g.save(); g.translate(0, -R * 0.54); g.rotate(i * 0.34);
          g.beginPath(); g.moveTo(-R * 0.09, 0); g.quadraticCurveTo(-R * 0.02, -R * 0.2, 0, -R * 0.4); g.quadraticCurveTo(R * 0.02, -R * 0.2, R * 0.09, 0); g.fill();
          g.restore();
        }
      } else if (lv === 8) {
        // 椰子：棕球 + 纤维 + 三孔
        gr = g.createRadialGradient(-R * 0.32, -R * 0.36, R * 0.06, 0, 0, R * 1.05);
        gr.addColorStop(0, '#cd9a64'); gr.addColorStop(0.45, '#9c6a3a'); gr.addColorStop(0.85, '#7a4e26'); gr.addColorStop(1, '#5c3818');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(58, 34, 12, 0.20)'; g.lineWidth = Math.max(1.2, R * 0.035);
        for (i = 0; i < 5; i++) {
          g.beginPath(); g.moveTo(-R * 0.72 + i * R * 0.32, -R * 0.86); g.quadraticCurveTo(-R * 0.95 + i * R * 0.4, 0, -R * 0.56 + i * R * 0.32, R * 0.86); g.stroke();
        }
        g.fillStyle = 'rgba(52, 28, 10, 0.78)';
        g.beginPath(); g.arc(-R * 0.08, -R * 0.2, R * 0.105, 0, 6.2832); g.fill();
        g.beginPath(); g.arc(R * 0.32, -R * 0.06, R * 0.09, 0, 6.2832); g.fill();
        g.beginPath(); g.arc(R * 0.14, -R * 0.52, R * 0.09, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.beginPath(); g.ellipse(-R * 0.38, -R * 0.42, R * 0.2, R * 0.1, -0.6, 0, 6.2832); g.fill();
      } else {
        // 西瓜（整只）：绿球 + 深绿纵纹 + 高光
        gr = g.createRadialGradient(-R * 0.34, -R * 0.38, R * 0.06, 0, 0, R * 1.08);
        gr.addColorStop(0, '#b0ef72'); gr.addColorStop(0.42, '#5cbd4a'); gr.addColorStop(0.84, '#2f8f38'); gr.addColorStop(1, '#1e6b2c');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(20, 92, 40, 0.75)'; g.lineWidth = R * 0.105; g.lineCap = 'round';
        for (i = -2; i <= 2; i++) {
          var off = i * R * 0.38;
          g.beginPath(); g.moveTo(off * 0.42, -R * 1.06); g.quadraticCurveTo(off * 2.1, 0, off * 0.42, R * 1.06); g.stroke();
        }
        g.fillStyle = 'rgba(255,255,255,0.30)';
        g.beginPath(); g.ellipse(-R * 0.40, -R * 0.46, R * 0.24, R * 0.12, -0.6, 0, 6.2832); g.fill();
      }
      g.restore();
    }
    function sprite(lv) {
      if (sprites[lv]) return sprites[lv];
      var R = RAD[lv], size = Math.ceil(R * 2 * dpr) + 6;
      var cv = document.createElement('canvas'); cv.width = size; cv.height = size;
      var g = cv.getContext('2d');
      g.translate(size / 2, size / 2); g.scale(dpr, dpr);
      paintFruit(g, lv, R);
      sprites[lv] = cv;
      return cv;
    }

    // ---------- 几何 / 布局 ----------
    function measure() {
      var w = stage.clientWidth;
      if (!w) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = w; S = W / 333;
      // 高屏用 1.5 比例；矮屏按「视口高度 − 画布上方实际占位 − 底栏/内边距 76px」收缩，保证整卡与底栏都留在视口内。
      // 上方占位用 offsetTop 累加（不能用 getBoundingClientRect：屏幕刚打开时带 zoom 缩放动画，量到的值偏小）
      var stTop = 0, on = stage;
      while (on && on !== el && on !== document.body && on !== document.documentElement) { stTop += on.offsetTop; on = on.offsetParent; }
      var avail = window.innerHeight - stTop - 76;
      H = Math.round(Math.min(w * 1.5, Math.max(w * 1.1, avail)));
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wallW = 7 * S; inL = 14 * S + wallW; inR = W - 14 * S - wallW;
      lineY = 84 * S; inTop = lineY - 54 * S; botY = H - 10 * S;
      kR = (inR - inL) / 720;
      for (var i = 0; i < 10; i++) RAD[i] = RW[i] * kR;
      sprites = [];
      if (state === 'run' || state === 'pause') { start(); return; }
      reset(); draw();
    }
    function clampX(lv, x) { var r = RAD[lv]; return Math.max(inL + r + 0.5, Math.min(inR - r - 0.5, x)); }
    function pendY(lv) { return lineY - RAD[lv] - 12 * S; }
    function wallFix(f) {
      if (f.x < inL + f.r) { f.x = inL + f.r; if (f.vx < 0) f.vx = -f.vx * WALL_REST; }
      if (f.x > inR - f.r) { f.x = inR - f.r; if (f.vx > 0) f.vx = -f.vx * WALL_REST; }
      if (f.y > botY - f.r) { f.y = botY - f.r; if (f.vy > 0) f.vy = -f.vy * WALL_REST; f.vx *= 0.94; f.landed = true; }
      if (f.y < f.r - 60 * S) { f.y = f.r - 60 * S; if (f.vy < 0) f.vy = 0; }
    }

    // ---------- 水果 / 回合 ----------
    function mkFruit(lv, x, y, vx, vy) {
      var r = RAD[lv];
      return { lv: lv, r: r, m: r * r, x: x, y: y, vx: vx || 0, vy: vy || 0, ang: (Math.random() - 0.5) * 0.5, bt: -1, dead: false, rest: false, stillT: 0, fix: 0, landed: false };
    }
    function pickNext() {
      var lv;
      if (seedIdx < SEED.length) lv = SEED[seedIdx++];
      else lv = Math.floor(Math.random() * RAND_MAX);
      return lv;
    }
    function spawnPend() {
      var lv = curLv;
      pend = { lv: lv, x: clampX(lv, (inL + inR) / 2), r: RAD[lv], y: pendY(lv), t: 0 };
    }
    function paintNext() {
      var lb = NAMES[nextLv] || '';
      nextLb.textContent = lb;
      var cw = nextCv.clientWidth || 30, d = Math.min(2, window.devicePixelRatio || 1);
      if (nextCv.width !== Math.round(cw * d)) { nextCv.width = Math.round(cw * d); nextCv.height = Math.round(cw * d); }
      if (!nextCv.width) return;
      var g = nextCv.getContext('2d');
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, cw, cw);
      g.save(); g.translate(cw / 2, cw / 2);
      paintFruit(g, nextLv, cw * 0.42);
      g.restore();
    }
    function reset() {
      if (!W) return;
      fruits = []; merges = []; parts = []; floats = []; pops = []; giant = null;
      score = 0; simT = 0; dangerT = 0; dragging = false;
      seedIdx = 1; curLv = SEED[0]; nextLv = pickNext();   // 开局第一颗葡萄（原版 firstFruit=0），next 走 startFruits 序列
      spawnPend(); paintNext();
      scoreEl.textContent = '0';
      if (tipEl) tipEl.classList.remove('hot');
    }
    function start() {
      if (state === 'run') return;
      reset(); state = 'run';
      readyEl.hidden = true; overEl.hidden = true;
      pauseBtn.textContent = '暂停';
      stopLoop(); last = 0; raf = requestAnimationFrame(loop);
    }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function togglePause() {
      if (state === 'run') { state = 'pause'; stopLoop(); pauseBtn.textContent = '继续'; dragging = false; draw(); }
      else if (state === 'pause') { state = 'run'; pauseBtn.textContent = '暂停'; last = 0; raf = requestAnimationFrame(loop); }
    }
    function dropPend() {
      if (!pend || state !== 'run') return;
      fruits.push(mkFruit(pend.lv, pend.x, pend.y, 0, 140 * S));
      curLv = nextLv; nextLv = pickNext();
      spawnPend(); paintNext();
    }
    function gameOver() {
      if (state !== 'run') return;
      state = 'over'; stopLoop(); dragging = false;
      if (score > best) { best = score; bestEl.textContent = best; }
      save();
      overSub.textContent = '得分 ' + score + ' · 最高 ' + best;
      overEl.classList.remove('in'); void overEl.offsetWidth; overEl.classList.add('in');
      overEl.hidden = false;
      if (tipEl) tipEl.classList.remove('hot');
      draw();
    }

    // ---------- 物理：圆形刚体（重力 + 圆-圆碰撞 + 墙），3 子步 × 3 次碰撞迭代 ----------
    function queueMerge(a, b) { a.dead = true; b.dead = true; merges.push([a, b]); }
    function physics(dt) {
      var n = fruits.length, i, j, k, it, h = dt / 3, G = GRAV * S, cap = 2400 * S, cap2 = cap * cap;
      for (it = 0; it < 3; it++) {
        for (i = 0; i < n; i++) {
          var f = fruits[i];
          if (f.dead) continue;
          if (f.fix > 0) f.fix--;
          f.vy += G * h;
          f.vx *= 1 - 0.15 * h; f.vy *= 1 - 0.15 * h;
          var sp2 = f.vx * f.vx + f.vy * f.vy;
          if (sp2 > cap2) { var q = cap / Math.sqrt(sp2); f.vx *= q; f.vy *= q; }
          f.x += f.vx * h; f.y += f.vy * h;
          wallFix(f);
        }
        for (k = 0; k < 3; k++) {
          for (i = 0; i < n; i++) {
            var a = fruits[i];
            if (a.dead) continue;
            for (j = i + 1; j < n; j++) {
              var b = fruits[j];
              if (b.dead) continue;
              var dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
              if (d2 >= rr * rr) continue;
              // 对齐原版「落入 fruitNode 才计入最高高度」：触底或碰到已落罐水果即算落罐
              if (a.landed || b.landed) { a.landed = true; b.landed = true; }
              if (it === 0 && k === 0 && a.lv === b.lv && a.fix <= 0 && b.fix <= 0) { queueMerge(a, b); break; }
              var dist = Math.sqrt(d2) || 0.001, nx = dx / dist, ny = dy / dist, ov = rr - dist;
              var ima = a.fix > 0 ? 0 : 1 / a.m, imb = b.fix > 0 ? 0 : 1 / b.m;
              var tot = ima + imb;
              if (tot <= 0) continue;
              var corr = ov * 0.7 / tot;
              a.x -= nx * corr * ima; a.y -= ny * corr * ima;
              b.x += nx * corr * imb; b.y += ny * corr * imb;
              var rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                var jn = -(1 + REST) * vn / tot;
                a.vx -= nx * jn * ima; a.vy -= ny * jn * ima;
                b.vx += nx * jn * imb; b.vy += ny * jn * imb;
                var tx = -ny, ty = nx;
                var vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
                var jt = -vt * (1 - TANG) / tot;
                a.vx -= tx * jt * ima; a.vy -= ty * jt * ima;
                b.vx += tx * jt * imb; b.vy += ty * jt * imb;
              }
            }
          }
          for (i = 0; i < n; i++) if (!fruits[i].dead) wallFix(fruits[i]);
        }
      }
    }
    function addScore(n, x, y, big) {
      score += n; scoreEl.textContent = score;
      floats.push({ x: x, y: y, vy: 46 * S, txt: '+' + n, c: big ? '#e8324c' : '#1f8a55', t: 0, life: big ? 1.25 : 0.85, big: !!big });
    }
    function burst(x, y, R, lv) {
      var col = JUICE[lv] || '#ff5a6a', i, a, sp;
      for (i = 0; i < 8 + Math.min(8, lv * 2); i++) {
        a = Math.random() * 6.2832; sp = (90 + Math.random() * 200) * S;
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80 * S, r: (1.8 + Math.random() * 2.6) * S, c: col, life: 0.35 + Math.random() * 0.3, max: 0.65, rot: 0, vr: 0, sq: false });
      }
      for (i = 0; i < 4; i++) {
        a = Math.random() * 6.2832; sp = (60 + Math.random() * 140) * S;
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60 * S, r: (1.2 + Math.random() * 1.6) * S, c: '#ffffff', life: 0.22 + Math.random() * 0.2, max: 0.42, rot: 0, vr: 0, sq: false });
      }
    }
    function confetti(x, y) {
      var cols = ['#ff5a6a', '#ffd23e', '#5cbd4a', '#4aa8ff', '#c084ff', '#ff9d2e'], i, a, sp;
      for (i = 0; i < 46; i++) {
        a = -Math.PI * Math.random(); sp = (160 + Math.random() * 320) * S;
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60 * S, r: (2.2 + Math.random() * 2.6) * S, c: cols[i % cols.length], life: 0.8 + Math.random() * 0.6, max: 1.4, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14, sq: true });
      }
    }
    function resolveMerges() {
      while (merges.length) {
        var pr = merges.shift(), a = pr[0], b = pr[1];
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, lv = a.lv;
        burst(mx, my, Math.max(a.r, b.r), lv);
        if (lv >= 9) {
          // 两个西瓜 → 大西瓜奖励动画：+（9+1）+100 分，两个西瓜消失（对齐原版 border==9 分支）
          giant = { x: mx, y: my, t: 0 };
          addScore(110, mx, my - a.r * 0.5, 1);
          confetti(mx, my);
        } else {
          var nf = mkFruit(lv + 1, mx, my, (a.vx + b.vx) * 0.5, (a.vy + b.vy) * 0.5 - 40 * S);
          nf.bt = simT; nf.fix = 6; nf.landed = a.landed || b.landed;
          fruits.push(nf);
          addScore(lv + 1, mx, my - nf.r * 0.55, lv + 1 >= 8);
          pops.push({ x: mx, y: my, r: nf.r, t: 0 });
        }
      }
      var alive = [], i;
      for (i = 0; i < fruits.length; i++) if (!fruits[i].dead) alive.push(fruits[i]);
      fruits = alive;
    }
    function updateFx(dt) {
      var i;
      for (i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.vy += GRAV * 0.5 * S * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.y > botY - p.r) { p.y = botY - p.r; p.vy = -p.vy * 0.3; p.vx *= 0.7; }
      }
      for (i = floats.length - 1; i >= 0; i--) {
        var fl = floats[i]; fl.t += dt;
        if (fl.t >= fl.life) { floats.splice(i, 1); continue; }
        fl.y -= fl.vy * dt;
      }
      for (i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.3) pops.splice(i, 1); }
      if (giant) { giant.t += dt; if (giant.t > 1.12) giant = null; }
      if (pend) pend.t += dt;
    }
    function step(dt) {
      simT += dt;
      if (fruits.length) { physics(dt); resolveMerges(); }
      var i, f, top = 1e9, slow = Math.pow(0.0004, dt);
      for (i = 0; i < fruits.length; i++) {
        f = fruits[i];
        if (f.dead) continue;
        var sp = Math.sqrt(f.vx * f.vx + f.vy * f.vy);
        if (sp < 46 * S) { f.stillT += dt; if (f.stillT > 0.22) f.rest = true; }
        else { f.stillT = 0; f.rest = false; }
        if (f.rest) { f.vx *= slow; f.vy *= slow; }
        f.ang += (f.vx / f.r) * dt * 0.55;
        if (f.landed && f.y - f.r < top) top = f.y - f.r;
      }
      updateFx(dt);
      // 对齐原版 testEnd：最高「已落罐」水果顶端越过警戒线 20 原版像素（lineY - fruitHeigth < -20）即危险，
      // 不要求水果静止（否则堆挤微动时永不结算）；0.9s 缓冲避免刚触堆顶瞬间误杀，抖动减速但不瞬间清零
      if (top < lineY - 20 * kR) {
        dangerT += dt;
        if (dangerT > 0.9) { gameOver(); return; }
      } else dangerT = Math.max(0, dangerT - dt * 0.8);
      if (tipEl) tipEl.classList.toggle('hot', dangerT > 0.12);
    }
    function loop(now) {
      if (state !== 'run') { raf = 0; return; }
      var dt = last ? Math.min(0.034, (now - last) / 1000) : 0.016;
      last = now;
      step(dt);
      draw();
      if (state === 'run') raf = requestAnimationFrame(loop); else raf = 0;
    }

    // ---------- 绘制 ----------
    function draw() {
      if (!W) return;
      var i, gr;
      ctx.clearRect(0, 0, W, H);
      // 桌布背景
      gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#f0faf4'); gr.addColorStop(0.55, '#e3f5e9'); gr.addColorStop(1, '#d3eedd');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      gr = ctx.createRadialGradient(W * 0.5, 0, 0, W * 0.5, 0, H * 0.7);
      gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      // 玻璃罐
      var cw = (inR - inL) + wallW * 2, cx0 = inL - wallW, chh = botY - inTop + 10 * S;
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      rrect(ctx, cx0, inTop, cw, chh, 16 * S); ctx.fill();
      gr = ctx.createLinearGradient(0, inTop, 0, inTop + 54 * S);
      gr.addColorStop(0, 'rgba(46,120,80,0.10)'); gr.addColorStop(1, 'rgba(46,120,80,0)');
      ctx.fillStyle = gr; rrect(ctx, cx0 + wallW * 0.5, inTop + 1.5, cw - wallW, 54 * S, 12 * S); ctx.fill();
      ctx.strokeStyle = 'rgba(46,140,94,0.30)'; ctx.lineWidth = 2 * S;
      rrect(ctx, cx0, inTop, cw, chh, 16 * S); ctx.stroke();
      gr = ctx.createLinearGradient(0, botY - 1, 0, botY + 10 * S);
      gr.addColorStop(0, '#5bc484'); gr.addColorStop(1, '#2e8b57');
      ctx.fillStyle = gr; rrect(ctx, cx0, botY - 1, cw, 10 * S, 5 * S); ctx.fill();
      // 挂起引导虚线
      if (pend && state === 'run') {
        ctx.save(); ctx.setLineDash([3 * S, 5 * S]); ctx.lineWidth = 1.6 * S; ctx.strokeStyle = 'rgba(60,150,100,0.26)';
        ctx.beginPath(); ctx.moveTo(pend.x, pend.y + pend.r + 5 * S); ctx.lineTo(pend.x, botY - 2 * S); ctx.stroke(); ctx.restore();
      }
      // 合成光环
      for (i = 0; i < pops.length; i++) {
        var pp = pops[i], u = pp.t / 0.3;
        ctx.save(); ctx.globalAlpha = (1 - u) * 0.75;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * S * (1 - u * 0.5);
        ctx.beginPath(); ctx.arc(pp.x, pp.y, pp.r * (0.6 + u * 0.85), 0, 6.2832); ctx.stroke(); ctx.restore();
      }
      // 水果
      for (i = 0; i < fruits.length; i++) {
        var f = fruits[i];
        if (f.dead) continue;
        var cv = sprite(f.lv), half = (cv.width / dpr) / 2, sc = 1;
        if (f.bt >= 0) { var t = (simT - f.bt) / 0.24; if (t >= 1) { sc = 1; f.bt = -1; } else sc = backOut(Math.max(0, t)); }
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.ang); ctx.scale(sc, sc);
        ctx.drawImage(cv, -half, -half, half * 2, half * 2);
        ctx.restore();
      }
      // 挂起水果
      if (pend && (state === 'run' || state === 'pause')) {
        var pcv = sprite(pend.lv), ph = (pcv.width / dpr) / 2;
        var pt = pend.t / 0.22, psc = pt >= 1 ? 1 : backOut(Math.max(0, pt));
        var pyy = pend.y + Math.sin(simT * 2.6) * 2.2 * S;
        ctx.save(); ctx.translate(pend.x, pyy); ctx.scale(psc, psc);
        ctx.drawImage(pcv, -ph, -ph, ph * 2, ph * 2);
        ctx.restore();
      }
      // 大西瓜（两西瓜合成的奖励动画）
      if (giant) {
        var gt = giant.t, gsc, gal = 1, gy = giant.y;
        if (gt < 0.18) gsc = 1.3 * backOut(gt / 0.18);
        else if (gt < 0.62) { gsc = 1.3 + Math.sin((gt - 0.18) * 11) * 0.05; gy -= (gt - 0.18) * 40 * S; }
        else { var gu = Math.min(1, (gt - 0.62) / 0.5); gsc = 1.3 * (1 - gu * 0.3); gal = 1 - gu; gy -= 0.18 * 40 * S + gu * gu * 130 * S; }
        var gcv = sprite(9), gh = (gcv.width / dpr) / 2;
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, gal));
        gr = ctx.createRadialGradient(giant.x, gy, 0, giant.x, gy, gh * gsc * 1.3);
        gr.addColorStop(0, 'rgba(255,238,140,0.6)'); gr.addColorStop(1, 'rgba(255,238,140,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(giant.x, gy, gh * gsc * 1.3, 0, 6.2832); ctx.fill();
        ctx.translate(giant.x, gy); ctx.rotate(Math.sin(gt * 9) * 0.08); ctx.scale(gsc, gsc);
        ctx.drawImage(gcv, -gh, -gh, gh * 2, gh * 2);
        ctx.restore();
      }
      // 粒子
      for (i = 0; i < parts.length; i++) {
        var p = parts[i];
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.max * 0.55)));
        ctx.fillStyle = p.c;
        if (p.sq) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      // 警戒线（虚线；危险时加粗闪烁）
      ctx.save();
      ctx.setLineDash([7 * S, 5 * S]);
      ctx.lineWidth = (dangerT > 0 ? 2.6 : 1.8) * S;
      var blink = 0.5 + 0.5 * Math.sin(simT * 18);
      ctx.strokeStyle = dangerT > 0 ? 'rgba(255,70,84,' + (0.45 + 0.5 * blink).toFixed(3) + ')' : 'rgba(255,96,110,0.58)';
      ctx.beginPath(); ctx.moveTo(inL - 3 * S, lineY); ctx.lineTo(inR + 3 * S, lineY); ctx.stroke();
      ctx.restore();
      // 浮字
      for (i = 0; i < floats.length; i++) {
        var fl = floats[i], fu = fl.t / fl.life, fal = fu > 0.62 ? 1 - (fu - 0.62) / 0.38 : 1;
        var fsc = fu < 0.16 ? 0.55 + (fu / 0.16) * 0.6 : 1.15 - Math.min(0.15, (fu - 0.16) * 0.35);
        ctx.save(); ctx.globalAlpha = Math.max(0, fal);
        ctx.translate(fl.x, fl.y); ctx.scale(fsc, fsc);
        ctx.font = '800 ' + (fl.big ? 21 : 15) * S + 'px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4 * S; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeText(fl.txt, 0, 0); ctx.fillStyle = fl.c; ctx.fillText(fl.txt, 0, 0);
        ctx.restore();
      }
    }

    // ---------- 触控：按住/拖动挂起水果，松手掉落 ----------
    function evX(e) {
      var r = canvas.getBoundingClientRect();
      var cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
      return cx - r.left;
    }
    function tDown(e) {
      if (!el.classList.contains('open') || state !== 'run' || !pend) return;
      if (e.cancelable) e.preventDefault();
      dragging = true;
      pend.t = 9;
      pend.x = clampX(pend.lv, evX(e));
    }
    function tMove(e) {
      if (!dragging || state !== 'run' || !pend) return;
      if (e.cancelable) e.preventDefault();
      pend.x = clampX(pend.lv, evX(e));
    }
    function tUp(e) {
      if (!dragging) return;
      if (e && e.cancelable) e.preventDefault();
      dragging = false;
      dropPend();
    }
    canvas.addEventListener('touchstart', tDown, { passive: false });
    canvas.addEventListener('touchmove', tMove, { passive: false });
    canvas.addEventListener('touchend', tUp, { passive: false });
    canvas.addEventListener('touchcancel', function (e) { if (dragging) { dragging = false; if (e.cancelable) e.preventDefault(); } });
    canvas.addEventListener('mousedown', tDown);
    canvas.addEventListener('mousemove', tMove);
    window.addEventListener('mouseup', tUp);

    startBtn.addEventListener('click', start);
    againBtn.addEventListener('click', start);
    newBtn.addEventListener('click', function () {
      if (state === 'run' || state === 'pause') {
        if (score > best) { best = score; bestEl.textContent = best; }
        save(); stopLoop();
      }
      state = 'ready'; start();
    });
    pauseBtn.addEventListener('click', function () {
      if (state === 'ready' || state === 'over') { start(); return; }
      togglePause();
    });
    nextBtn.addEventListener('click', function () {
      var nl = nextLv, t;
      for (t = 0; t < 8 && nl === nextLv; t++) nl = Math.floor(Math.random() * RAND_MAX);
      nextLv = nl; paintNext();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && el.classList.contains('open') && state === 'run') togglePause();
    });

    reset(); draw();
    readyEl.hidden = false;
    window.addEventListener('resize', function () { if (el.classList.contains('open')) measure(); });
    var mo = new MutationObserver(function () {
      if (el.classList.contains('open') && !W) { measure(); mo.disconnect(); }
    });
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });

    // 仅自动化验收用（URL 带 ?dxtest=1）：暴露状态与操控，正常访问不存在该钩子
    if (/[?&]dxtest=1/.test(location.search)) {
      window.__dxTest = el.__dxTest = {
        info: function () {
          var i, out = [];
          for (i = 0; i < fruits.length; i++) {
            var f = fruits[i];
            out.push({ lv: f.lv, x: Math.round(f.x), y: Math.round(f.y), r: Math.round(f.r), vx: Math.round(f.vx), vy: Math.round(f.vy), rest: !!f.rest, landed: !!f.landed, dead: !!f.dead });
          }
          var top = 1e9;
          for (i = 0; i < fruits.length; i++) if (!fruits[i].dead && fruits[i].landed && fruits[i].y - fruits[i].r < top) top = fruits[i].y - fruits[i].r;
          return { state: state, score: score, best: best, cur: curLv, next: nextLv,
            pend: pend ? { lv: pend.lv, x: Math.round(pend.x), y: Math.round(pend.y), r: Math.round(pend.r) } : null,
            fruits: out, merges: merges.length, W: Math.round(W), H: Math.round(H), S: Math.round(S * 1000) / 1000,
            inL: Math.round(inL), inR: Math.round(inR), lineY: Math.round(lineY), botY: Math.round(botY), wallW: Math.round(wallW * 10) / 10,
            top: top === 1e9 ? -1 : Math.round(top * 10) / 10, overPx: Math.round(20 * kR * 100) / 100,
            rad: RAD.map(function (v) { return Math.round(v * 10) / 10; }),
            dangerT: Math.round(dangerT * 100) / 100, overShown: !overEl.hidden, readyShown: !readyEl.hidden,
            giant: giant ? Math.round(giant.t * 100) / 100 : -1, pauseTxt: pauseBtn.textContent,
            canvasW: Math.round(canvas.getBoundingClientRect().width), canvasH: Math.round(canvas.getBoundingClientRect().height),
            overSub: overSub.textContent, nextLb: nextLb.textContent, parts: parts.length, floats: floats.length };
        },
        setNext: function (lv) { nextLv = lv; paintNext(); },
        setCur: function (lv) { curLv = lv; spawnPend(); },
        movePend: function (x) { if (pend) pend.x = clampX(pend.lv, x); },
        drop: function () { dropPend(); },
        dropAt: function (x) { if (pend) { pend.x = clampX(pend.lv, x); pend.t = 9; dropPend(); } },
        spawn: function (lv, x, y, vx, vy) { var f = mkFruit(lv, x, y, vx || 0, vy || 0); f.landed = true; fruits.push(f); return fruits.length - 1; },
        clear: function () { fruits = []; merges = []; giant = null; parts = []; },
        forceOver: function () { gameOver(); }
      };
    }
  }


  /* ---------- 音乐：iframe 承载 os/music/index.html（与电脑端同一份纯静态播放器） ----------
     在线搜索（网易云 / QQ / 酷我）、自定义音源（Meting / 洛雪脚本 / 直链）、本地音乐、滚动歌词、浅深主题。
     播放器自适应窄屏，手机端全屏嵌入；iframe 不在首屏预取，首次点开音乐图标才设 src。
     OS 手机端只有浅色，故固定传 #theme=light（hash 不进请求，离线缓存按无 hash 的 URL 命中）。
     版本戳与电脑端 os/music.js 的 SRC 保持同一串，改播放器资源时两处一起递增。 ---------- */
  function musicScr() {
    return '<div class="scr music" id="scr-music">' + nav('主屏', 'Ausic') +
      '<div class="scr-body ms-body">' +
        '<iframe class="ms-frame" title="Ausic" allow="autoplay; fullscreen; clipboard-write"></iframe>' +
      '</div>' +
    '</div>';
  }

  /* ---------- 召唤神龙（zhsl）：整包嵌入原版「红宝石无敌版」Cocos + DragonBones 骨骼动画游戏 ----------
     原版资源在 ios/zhsl/（去广告、去弹窗，离线可跑）。用 iframe 承载原版本体，
     画面、碎片骨骼动画、大海洋密度与 AI 100% 原版。
     模式分两层：简单/普通/地狱 = 正规难度（?diff= 调 hero/foe/cap 倍率，固定 1 蝌蚪开局，不给选起手等级）；
     无敌 = 原版作弊入口（?diff=god 锁血不会被吃 + ?inv=1~9 自选起手「无敌级别」）。
     存档 xz.zhsl.ios.v1 = { startLv, diff }（startLv 仅无敌档生效）---------- */
  function zhslScr() {
    return '<div class="scr zhsl" id="scr-zhsl">' + nav('主屏', '召唤神龙') +
      '<div class="scr-body zhsl-body">' +
        '<div class="g-app">' +
          '<div class="g-head">' +
            '<div class="g-brand">召唤神龙</div>' +
          '</div>' +
          '<div class="zl-stage">' +
            '<iframe class="zl-frame" title="召唤神龙" allow="autoplay; fullscreen"></iframe>' +
            '<div class="zl-ready">' +
              '<div class="zl-card">' +
                '<div class="zl-card-t">召唤神龙</div>' +
                '<div class="zl-card-s">触屏拖动游动 · 吃同类进化<br>原版骨骼动画 · 一路吃成神龙</div>' +
                '<div class="zl-chain">蝌蚪 → 青蛙 → 乌龟 → 金鱼 → 锦鲤 → 电鳗 → 鲨鱼 → 鲸鱼 → 蛟龙 → 神龙</div>' +
                '<div class="zl-diffs">' +
                  '<button class="zl-diffbtn" data-diff="easy" type="button">简单</button>' +
                  '<button class="zl-diffbtn on" data-diff="normal" type="button">普通</button>' +
                  '<button class="zl-diffbtn" data-diff="hell" type="button">地狱</button>' +
                  '<button class="zl-diffbtn" data-diff="god" type="button">无敌</button>' +
                '</div>' +
                '<div class="zl-note"></div>' +
                '<div class="zl-lvbox" hidden>' +
                  '<div class="zl-lvcap">选几就从几级开局（1 蝌蚪 ~ 9 蛟龙）</div>' +
                  '<div class="zl-lvs">' +
                    '<button class="zl-lvbtn on" data-lv="1" type="button">1 蝌蚪</button>' +
                    '<button class="zl-lvbtn" data-lv="2" type="button">2 青蛙</button>' +
                    '<button class="zl-lvbtn" data-lv="3" type="button">3 乌龟</button>' +
                    '<button class="zl-lvbtn" data-lv="4" type="button">4 金鱼</button>' +
                    '<button class="zl-lvbtn" data-lv="5" type="button">5 锦鲤</button>' +
                    '<button class="zl-lvbtn" data-lv="6" type="button">6 电鳗</button>' +
                    '<button class="zl-lvbtn" data-lv="7" type="button">7 鲨鱼</button>' +
                    '<button class="zl-lvbtn" data-lv="8" type="button">8 鲸鱼</button>' +
                    '<button class="zl-lvbtn" data-lv="9" type="button">9 蛟龙</button>' +
                  '</div>' +
                '</div>' +
                '<button class="zl-g-btn zl-start" type="button">开始游戏</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="zl-bar">' +
            '<button class="g-btn zl-new" type="button">重新开始</button>' +
            '<div class="g-hint">触屏拖动 · 吃小鱼进化</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  function initZhsl() {
    var el = document.getElementById('scr-zhsl');
    if (!el) return;
    var frame = el.querySelector('.zl-frame');
    var stage = el.querySelector('.zl-stage');
    var readyEl = el.querySelector('.zl-ready');
    var startBtn = el.querySelector('.zl-start'), newBtn = el.querySelector('.zl-new');
    var lvBtns = [].slice.call(el.querySelectorAll('.zl-lvbtn'));
    var diffBtns = [].slice.call(el.querySelectorAll('.zl-diffbtn'));
    var noteEl = el.querySelector('.zl-note'), lvBox = el.querySelector('.zl-lvbox');
    var KEY = 'xz.zhsl.ios.v1';
    var DIFFOK = { easy: 1, normal: 1, hell: 1, god: 1 };
    // 三档普通模式 = 固定 1 蝌蚪开局（起手等级只给无敌档）；无敌档 = 锁血不会被吃 + 自选 1~9 起手等级
    var DIFFDESC = {
      easy: '游速 ↑12% · 敌鱼减速 ↓18% · 鱼群 ↓28% · 固定 1 蝌蚪开局',
      normal: '原版节奏 1:1 · 固定 1 蝌蚪开局',
      hell: '游速 ↓6% · 敌鱼加速 ↑22% · 鱼群 ↑30% · 固定 1 蝌蚪开局',
      god: '不会被任何鱼吃掉 · 自选起手等级（原版无敌级别）'
    };
    var startLv = 1, diff = 'normal', state = 'ready';

    function applyDiffUI() {
      diffBtns.forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-diff') === diff); });
      lvBox.hidden = diff !== 'god';
      noteEl.textContent = DIFFDESC[diff] || '';
    }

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
    function launch() {
      state = 'run';
      readyEl.hidden = true;
      stage.classList.add('on');
      // 起手等级只有无敌档生效；简单/普通/地狱一律 1 蝌蚪起步
      frame.src = 'ios/zhsl/index.html?inv=' + (diff === 'god' ? startLv : 1) + '&diff=' + diff + '&_t=' + Date.now();
    }
    function stop() {
      if (state !== 'run') return;
      state = 'ready';
      try { frame.src = 'about:blank'; } catch (e) {}
      stage.classList.remove('on');
      readyEl.hidden = false;
    }
    function measure() {
      var W = stage.clientWidth; if (!W) return;
      var stTop = 0, on = stage;
      while (on && on !== el && on !== document.body && on !== document.documentElement) { stTop += on.offsetTop; on = on.offsetParent; }
      var avail = window.innerHeight - stTop - 76;
      var H = Math.round(Math.min(W * 1.5, Math.max(W * 1.1, avail)));
      stage.style.height = H + 'px';
    }

    startBtn.addEventListener('click', launch);
    newBtn.addEventListener('click', function () { if (state === 'run') launch(); });
    lvBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        startLv = +b.getAttribute('data-lv') || 1;
        lvBtns.forEach(function (x) { x.classList.toggle('on', x === b); });
        save();
      });
    });
    diffBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        diff = b.getAttribute('data-diff') || 'normal';
        applyDiffUI();
        save();
      });
    });
    window.addEventListener('resize', function () { if (el.classList.contains('open')) measure(); });
    var mo = new MutationObserver(function () {
      if (el.classList.contains('open')) measure();
      else stop();
    });
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });

    load();
    lvBtns.forEach(function (b) { b.classList.toggle('on', (+b.getAttribute('data-lv')) === startLv); });
    applyDiffUI();
    measure(); readyEl.hidden = false;
  }
  /* ---------- 便签（对齐 os/notes.js：5 色 / 首行作标题 / 自动保存；手机端改为 iOS 备忘录形态：
     列表 + 全屏编辑、置顶、删除确认；存档键独立 xz.notes.ios.v1） ---------- */
  var NOTE_COLORS = [['yellow', '黄色'], ['pink', '粉色'], ['mint', '薄荷绿'], ['sky', '天蓝'], ['lilac', '淡紫']];
  var NT_PIN_SVG = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.2 3.6h5.6l-.9 5.1 3.1 3.1v1.8H7v-1.8l3.1-3.1-.9-5.1Z"/><path d="M12 13.6v6.6"/></svg>';
  var NT_TRASH_SVG = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 6.8h15"/><path d="M9.4 6.8V4.9c0-.6.5-1.1 1.1-1.1h3c.6 0 1.1.5 1.1 1.1v1.9"/><path d="M6.6 6.8l.9 12.4c0 .8.7 1.4 1.5 1.4h6c.8 0 1.5-.6 1.5-1.4l.9-12.4"/><path d="M10.2 10.4v6.2M13.8 10.4v6.2"/></svg>';
  var NT_EMPTY_SVG = '<svg viewBox="0 0 48 48" width="52" height="52" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="7" width="30" height="34" rx="7"/><path d="M16 17h16M16 23h16M16 29h10"/></svg>';
  var NT_PLUS_SVG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg>';

  function notesScr() {
    var sw = NOTE_COLORS.map(function (c) {
      return '<button type="button" class="nt-sw nt-c-' + c[0] + '" data-nc="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '"></button>';
    }).join('');
    return '<div class="scr notes" id="scr-notes">' + nav('主屏', '便签') +
      '<div class="scr-body nt-body">' +
        '<section class="nt-listview">' +
            // 顶部导航栏已有居中「便签」，列表页不再重复放正文大标题，只留右上角条数（与设置页统一，2026-12-17）
        '<div class="nt-head"><span class="nt-count"></span></div>' +
          '<div class="nt-list"></div>' +
          '<div class="nt-empty" hidden>' +
            '<div class="nt-empty-ico">' + NT_EMPTY_SVG + '</div>' +
            '<p class="nt-empty-t">还没有便签</p>' +
            '<p class="nt-empty-s">点右下角 ＋，写下第一条</p>' +
          '</div>' +
          '<button type="button" class="nt-fab" aria-label="新建便签">' + NT_PLUS_SVG + '</button>' +
        '</section>' +
        '<section class="nt-editview" hidden>' +
          '<div class="nt-ebar">' +
            '<button type="button" class="nt-eback"><span class="chev">‹</span> 便签</button>' +
            '<div class="nt-eacts">' +
              '<button type="button" class="nt-eact nt-pin" aria-label="置顶便签" aria-pressed="false">' + NT_PIN_SVG + '</button>' +
              '<button type="button" class="nt-eact nt-colorbtn" aria-label="便签颜色"><i class="nt-cdot"></i></button>' +
              '<button type="button" class="nt-eact nt-del" aria-label="删除便签">' + NT_TRASH_SVG + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="nt-palette" hidden><span class="nt-pal-lab">颜色</span><div class="nt-swatches">' + sw + '</div></div>' +
          '<div class="nt-paper"><textarea class="nt-ta" placeholder="写点什么…" spellcheck="false" autocomplete="off" aria-label="便签内容"></textarea></div>' +
          '<div class="nt-efoot"><span class="nt-meta"></span></div>' +
          '<div class="nt-confirm" hidden><div class="nt-confirm-card">' +
            '<p class="nt-confirm-t">删除这条便签？</p>' +
            '<p class="nt-confirm-s">删除后无法恢复</p>' +
            '<div class="nt-confirm-acts">' +
              '<button type="button" class="nt-cbtn nt-ccancel">取消</button>' +
              '<button type="button" class="nt-cbtn nt-cdel">删除</button>' +
            '</div>' +
          '</div></div>' +
        '</section>' +
      '</div>' +
    '</div>';
  }

  function initNotes() {
    var el = document.getElementById('scr-notes');
    if (!el || el.__ntInited) return;
    el.__ntInited = true;

    var KEY = 'xz.notes.ios.v1';
    var listEl = el.querySelector('.nt-list');
    var emptyEl = el.querySelector('.nt-empty');
    var countEl = el.querySelector('.nt-count');
    var listView = el.querySelector('.nt-listview');
    var editView = el.querySelector('.nt-editview');
    var ta = el.querySelector('.nt-ta');
    var metaEl = el.querySelector('.nt-meta');
    var pinBtn = el.querySelector('.nt-pin');
    var colorBtn = el.querySelector('.nt-colorbtn');
    var delBtn = el.querySelector('.nt-del');
    var palette = el.querySelector('.nt-palette');
    var confirmEl = el.querySelector('.nt-confirm');

    var notes = [], cur = null, editing = false, saveTimer = 0;

    function validColor(c) {
      for (var i = 0; i < NOTE_COLORS.length; i++) if (NOTE_COLORS[i][0] === c) return true;
      return false;
    }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    // 列表时间：今天显示 时:分，昨天显示「昨天」，同年显示 月日，跨年显示 年/月/日
    function fmtTime(ts) {
      var d = new Date(ts || Date.now()), now = new Date();
      var day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      if (d.getTime() >= day0) return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
      if (d.getTime() >= day0 - 86400000) return '昨天';
      if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日';
      return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
    }
    function fmtFull(ts) {
      var d = new Date(ts || Date.now());
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }
    // 首行非空文字作标题（同桌面版「首行即标题」）；其余内容拼成一行作列表预览
    function titleOf(n) {
      var lines = String(n.text || '').split('\n');
      for (var i = 0; i < lines.length; i++) if (lines[i].trim()) return lines[i].trim();
      return '新便签';
    }
    function previewOf(n) {
      var lines = String(n.text || '').split('\n'), out = [], seen = false;
      for (var i = 0; i < lines.length; i++) {
        var t = lines[i].trim();
        if (!seen) { if (t) seen = true; continue; }
        if (t) out.push(t);
      }
      return out.join(' ');
    }
    function load() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      notes = [];
      if (!Array.isArray(raw)) return;
      raw.forEach(function (n) {
        if (!n || typeof n.id !== 'string') return;
        notes.push({
          id: n.id,
          text: typeof n.text === 'string' ? n.text : '',
          color: validColor(n.color) ? n.color : 'yellow',
          pinned: !!n.pinned,
          updated: Number(n.updated) || Date.now()
        });
      });
    }
    function flush() {
      clearTimeout(saveTimer); saveTimer = 0;
      try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {}
    }
    // 打字时防抖落盘；返回 / 删除 / 切后台 / 关页时立刻 flush，不丢字
    function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 160); }
    // 置顶在前，其余按最近编辑时间倒序
    function sorted() {
      return notes.slice().sort(function (a, b) {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.updated || 0) - (a.updated || 0);
      });
    }
    function renderList() {
      var arr = sorted();
      countEl.textContent = arr.length ? '共 ' + arr.length + ' 条' : '';
      emptyEl.hidden = arr.length > 0;
      listEl.hidden = !arr.length;
      listEl.innerHTML = arr.map(function (n) {
        var pv = previewOf(n);
        return '<button type="button" class="nt-row nt-c-' + n.color + '" data-id="' + attr(n.id) + '">' +
          '<span class="nt-dot"></span>' +
          '<span class="nt-rowmain">' +
            '<span class="nt-rtitle">' + esc(titleOf(n)) + '</span>' +
            '<span class="nt-rprev">' + (pv ? esc(pv) : '暂无其他文本') + '</span>' +
          '</span>' +
          '<span class="nt-rside">' +
            '<span class="nt-rtime">' + esc(fmtTime(n.updated)) + '</span>' +
            (n.pinned ? '<span class="nt-rpin" aria-label="已置顶">' + NT_PIN_SVG + '</span>' : '') +
          '</span>' +
        '</button>';
      }).join('');
    }
    function paintEditor() {
      if (!cur) return;
      editView.className = 'nt-editview nt-c-' + cur.color;
      pinBtn.classList.toggle('on', cur.pinned);
      pinBtn.setAttribute('aria-pressed', cur.pinned ? 'true' : 'false');
      pinBtn.setAttribute('aria-label', cur.pinned ? '取消置顶' : '置顶便签');
      metaEl.textContent = '编辑于 ' + fmtFull(cur.updated);
      [].forEach.call(el.querySelectorAll('.nt-sw'), function (s) {
        s.classList.toggle('on', s.getAttribute('data-nc') === cur.color);
      });
    }
    function openEditor(n, focus) {
      cur = n; editing = true;
      palette.hidden = true; confirmEl.hidden = true;
      ta.value = n.text;
      paintEditor();
      listView.hidden = true; editView.hidden = false;
      el.classList.add('nt-editing');
      if (focus) setTimeout(function () {
        if (editing) { try { ta.focus(); } catch (e) {} }
      }, 70);
    }
    // 返回列表：空白便签自动丢弃（同 iOS 备忘录），其余已实时保存
    function closeEditor() {
      if (!editing) return;
      var empty = !!(cur && !cur.text.trim());
      if (cur && empty) notes = notes.filter(function (x) { return x.id !== cur.id; });
      editing = false; cur = null;
      palette.hidden = true; confirmEl.hidden = true;
      try { ta.blur(); } catch (e) {}
      editView.hidden = true; listView.hidden = false;
      el.classList.remove('nt-editing');
      flush();
      renderList();
    }
    function newNote() {
      var n = {
        id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text: '', color: 'yellow', pinned: false, updated: Date.now()
      };
      notes.push(n);
      openEditor(n, true);
    }

    el.querySelector('.nt-fab').addEventListener('click', newNote);
    listEl.addEventListener('click', function (e) {
      var row = e.target.closest('.nt-row'); if (!row) return;
      var id = row.getAttribute('data-id');
      for (var i = 0; i < notes.length; i++) if (notes[i].id === id) { openEditor(notes[i], false); return; }
    });
    el.querySelector('.nt-eback').addEventListener('click', function () { closeEditor(); });
    ta.addEventListener('input', function () {
      if (!cur) return;
      cur.text = ta.value;
      cur.updated = Date.now();
      metaEl.textContent = '编辑于 ' + fmtFull(cur.updated);
      if (!palette.hidden) palette.hidden = true;
      save();
    });
    ta.addEventListener('focus', function () { palette.hidden = true; });
    pinBtn.addEventListener('click', function () {
      if (!cur) return;
      cur.pinned = !cur.pinned;
      paintEditor();
      flush();
    });
    colorBtn.addEventListener('click', function () { palette.hidden = !palette.hidden; });
    palette.addEventListener('click', function (e) {
      var sw = e.target.closest('.nt-sw'); if (!sw || !cur) return;
      var c = sw.getAttribute('data-nc');
      if (validColor(c)) { cur.color = c; paintEditor(); flush(); }
      palette.hidden = true;
    });
    delBtn.addEventListener('click', function () {
      if (!cur) return;
      palette.hidden = true;
      confirmEl.hidden = false;
    });
    confirmEl.addEventListener('click', function (e) {
      if (e.target.closest('.nt-ccancel')) { confirmEl.hidden = true; return; }
      if (e.target.closest('.nt-cdel')) {
        var id = cur ? cur.id : '';
        notes = notes.filter(function (x) { return x.id !== id; });
        confirmEl.hidden = true;
        editing = false; cur = null;
        try { ta.blur(); } catch (err) {}
        editView.hidden = true; listView.hidden = false;
        el.classList.remove('nt-editing');
        flush();
        renderList();
        return;
      }
      if (e.target === confirmEl) confirmEl.hidden = true;
    });

    // 整屏被返回 / 切走：自动收起编辑态（空白新便签一并丢弃）；每次进屏刷新列表时间
    var wasOpen = false;
    if (window.MutationObserver) {
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) { wasOpen = true; renderList(); }
        else if (!isOpen) { wasOpen = false; if (editing) closeEditor(); }
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });

    load();
    renderList();
  }

  /* ---------- 时钟（世界时钟 / 秒表 / 计时器）----------
     移植自桌面 os/clock.js，按触控重写为全屏浅色 iOS 风；类名前缀 ck-（样式在 ios26.css 末尾）。
     城市列表存 xz.clock.ios.cities（与桌面 xz.clock.cities 隔离）；秒表/计时器只存内存。 */
  var CK_KEY = 'xz.clock.ios.cities';
  // [IANA 时区, 中文名, 搜索键(英文/拼音/别名), 英文名(候选展示用)]，同桌面 CITIES
  var CK_CITIES = [
    ['Asia/Shanghai', '北京', 'beijing bj peking', 'Beijing'],
    ['Asia/Shanghai', '上海', 'shanghai sh', 'Shanghai'],
    ['Asia/Tokyo', '东京', 'tokyo dongjing', 'Tokyo'],
    ['Asia/Tokyo', '大阪', 'osaka daban', 'Osaka'],
    ['Asia/Seoul', '首尔', 'seoul shouer korea', 'Seoul'],
    ['Asia/Singapore', '新加坡', 'singapore xinjiapo', 'Singapore'],
    ['Asia/Hong_Kong', '香港', 'hong kong xianggang hk', 'Hong Kong'],
    ['Asia/Taipei', '台北', 'taipei taibei', 'Taipei'],
    ['Asia/Bangkok', '曼谷', 'bangkok mangu', 'Bangkok'],
    ['Asia/Jakarta', '雅加达', 'jakarta yajiada', 'Jakarta'],
    ['Asia/Dubai', '迪拜', 'dubai dibai', 'Dubai'],
    ['Asia/Kolkata', '孟买', 'mumbai mengmai india', 'Mumbai'],
    ['Asia/Kuala_Lumpur', '吉隆坡', 'kuala lumpur jilongpo', 'Kuala Lumpur'],
    ['Asia/Manila', '马尼拉', 'manila', 'Manila'],
    ['Asia/Ho_Chi_Minh', '胡志明市', 'ho chi minh saigon', 'Ho Chi Minh'],
    ['Asia/Riyadh', '利雅得', 'riyadh liyade', 'Riyadh'],
    ['Asia/Tehran', '德黑兰', 'tehran deheilan', 'Tehran'],
    ['Europe/London', '伦敦', 'london lundun', 'London'],
    ['Europe/Paris', '巴黎', 'paris bali', 'Paris'],
    ['Europe/Berlin', '柏林', 'berlin bolin', 'Berlin'],
    ['Europe/Rome', '罗马', 'rome roma luoma', 'Rome'],
    ['Europe/Madrid', '马德里', 'madrid madeli', 'Madrid'],
    ['Europe/Amsterdam', '阿姆斯特丹', 'amsterdam', 'Amsterdam'],
    ['Europe/Brussels', '布鲁塞尔', 'brussels bulusaier', 'Brussels'],
    ['Europe/Vienna', '维也纳', 'vienna weiyena', 'Vienna'],
    ['Europe/Zurich', '苏黎世', 'zurich sulishi', 'Zurich'],
    ['Europe/Stockholm', '斯德哥尔摩', 'stockholm', 'Stockholm'],
    ['Europe/Moscow', '莫斯科', 'moscow mosike', 'Moscow'],
    ['Europe/Istanbul', '伊斯坦布尔', 'istanbul yisitanbuer', 'Istanbul'],
    ['Europe/Lisbon', '里斯本', 'lisbon lisiben', 'Lisbon'],
    ['Europe/Dublin', '都柏林', 'dublin dubolin', 'Dublin'],
    ['Europe/Athens', '雅典', 'athens yadian', 'Athens'],
    ['America/New_York', '纽约', 'new york niuyue nyc', 'New York'],
    ['America/New_York', '华盛顿', 'washington huashengdun dc', 'Washington'],
    ['America/New_York', '波士顿', 'boston boshidun', 'Boston'],
    ['America/New_York', '迈阿密', 'miami maiami', 'Miami'],
    ['America/Chicago', '芝加哥', 'chicago zhijiage', 'Chicago'],
    ['America/Denver', '丹佛', 'denver danfo', 'Denver'],
    ['America/Los_Angeles', '洛杉矶', 'los angeles la luoshanji', 'Los Angeles'],
    ['America/Los_Angeles', '旧金山', 'san francisco sf jiujinshan bay', 'San Francisco'],
    ['America/Los_Angeles', '西雅图', 'seattle xiyatu', 'Seattle'],
    ['America/Phoenix', '凤凰城', 'phoenix fenghuangcheng', 'Phoenix'],
    ['America/Toronto', '多伦多', 'toronto duolunduo', 'Toronto'],
    ['America/Vancouver', '温哥华', 'vancouver wengehua', 'Vancouver'],
    ['America/Mexico_City', '墨西哥城', 'mexico moxige', 'Mexico City'],
    ['America/Sao_Paulo', '圣保罗', 'sao paulo shengbaoluo', 'São Paulo'],
    ['America/Argentina/Buenos_Aires', '布宜诺斯艾利斯', 'buenos aires', 'Buenos Aires'],
    ['America/Santiago', '圣地亚哥', 'santiago shengdiyage', 'Santiago'],
    ['Australia/Sydney', '悉尼', 'sydney xini', 'Sydney'],
    ['Australia/Melbourne', '墨尔本', 'melbourne moerben', 'Melbourne'],
    ['Australia/Brisbane', '布里斯班', 'brisbane bulisiban', 'Brisbane'],
    ['Australia/Perth', '珀斯', 'perth posi', 'Perth'],
    ['Pacific/Auckland', '奥克兰', 'auckland aokelan', 'Auckland'],
    ['Africa/Cairo', '开罗', 'cairo kailuo', 'Cairo'],
    ['Africa/Johannesburg', '约翰内斯堡', 'johannesburg', 'Johannesburg'],
    ['Africa/Lagos', '拉各斯', 'lagos', 'Lagos']
  ];
  var CK_DEFAULT = ['北京', '东京', '伦敦', '纽约'];
  var CK_PRESETS = [[1, '1 分钟'], [3, '3 分钟'], [5, '5 分钟'], [10, '10 分钟']];
  var CK_SEARCH_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.2 4.2"/></svg>';
  var CK_X_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';

  function clockScr() {
    var presets = CK_PRESETS.map(function (p) {
      return '<button type="button" data-ckmin="' + p[0] + '">' + p[1] + '</button>';
    }).join('');
    return '<div class="scr clock" id="scr-clock">' + nav('主屏', '时钟') +
      '<div class="scr-body ck-body">' +
        '<div class="ck-seg" role="tablist">' +
          '<button type="button" class="ck-tab on" data-cktab="world" role="tab" aria-selected="true">世界时钟</button>' +
          '<button type="button" class="ck-tab" data-cktab="stopwatch" role="tab" aria-selected="false">秒表</button>' +
          '<button type="button" class="ck-tab" data-cktab="timer" role="tab" aria-selected="false">计时器</button>' +
        '</div>' +
        '<div class="ck-panes">' +
          /* ---- 世界时钟 ---- */
          '<section class="ck-pane ck-world" data-ckpane="world">' +
            '<div class="ck-now">' +
              '<span class="ck-face lg ck-now-face"><i class="ck-h"></i><i class="ck-m"></i><i class="ck-s"></i></span>' +
              '<div class="ck-now-txt">' +
                '<div class="ck-now-lab">本地时间</div>' +
                '<div class="ck-now-time">--:--</div>' +
                '<div class="ck-now-date"></div>' +
              '</div>' +
            '</div>' +
            '<div class="ck-cities"></div>' +
            '<div class="ck-add">' +
              '<div class="ck-searchrow">' + CK_SEARCH_SVG +
                '<input type="text" class="ck-add-input" placeholder="搜索城市（中文 / 英文 / 拼音）" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="搜索并添加城市" />' +
              '</div>' +
              '<div class="ck-suggest" hidden></div>' +
            '</div>' +
          '</section>' +
          /* ---- 秒表 ---- */
          '<section class="ck-pane ck-sw" data-ckpane="stopwatch" hidden>' +
            '<div class="ck-sw-wrap">' +
              '<div class="ck-sw-time" aria-live="off"><span class="ck-sw-main">00:00</span><span class="ck-sw-cs">.00</span></div>' +
              '<div class="ck-sw-ctrls">' +
                '<button type="button" class="ck-btn ck-btn-go ck-sw-toggle">开始</button>' +
                '<button type="button" class="ck-btn ck-sw-lap" disabled>计次</button>' +
                '<button type="button" class="ck-btn ck-sw-reset" disabled>复位</button>' +
              '</div>' +
            '</div>' +
            '<div class="ck-laps" hidden></div>' +
          '</section>' +
          /* ---- 计时器 ---- */
          '<section class="ck-pane ck-ti" data-ckpane="timer" hidden>' +
            '<div class="ck-ti-wrap">' +
              '<div class="ck-ti-ring" data-state="idle">' +
                '<svg class="ck-ti-svg" viewBox="0 0 100 100" aria-hidden="true">' +
                  '<circle class="ck-ti-track" cx="50" cy="50" r="44"></circle>' +
                  '<circle class="ck-ti-arc" cx="50" cy="50" r="44"></circle>' +
                '</svg>' +
                '<div class="ck-ti-in">' +
                  '<div class="ck-ti-set">' +
                    '<label class="ck-ti-f"><input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" class="ck-ti-h" value="0" aria-label="小时" /><span>时</span></label>' +
                    '<label class="ck-ti-f"><input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" class="ck-ti-m" value="5" aria-label="分钟" /><span>分</span></label>' +
                    '<label class="ck-ti-f"><input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" class="ck-ti-s" value="0" aria-label="秒" /><span>秒</span></label>' +
                  '</div>' +
                  '<div class="ck-ti-run" hidden>' +
                    '<div class="ck-ti-lab">剩余</div>' +
                    '<div class="ck-ti-left">00:00</div>' +
                  '</div>' +
                  '<div class="ck-ti-fin" hidden>' +
                    '<div class="ck-ti-fin-t">时间到</div>' +
                    '<div class="ck-ti-fin-s">该休息一下了</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ck-ti-presets">' + presets + '</div>' +
              '<div class="ck-ti-ctrls">' +
                '<button type="button" class="ck-btn ck-btn-go ck-ti-start">开始</button>' +
                '<button type="button" class="ck-btn ck-ti-cancel" disabled>取消</button>' +
              '</div>' +
              '<p class="ck-ti-tip">设定时长或选快捷时长，到点响铃提醒</p>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initClock() {
    var el = document.getElementById('scr-clock');
    if (!el || el.__ckInited) return;
    el.__ckInited = true;

    var tabs = el.querySelectorAll('.ck-tab');
    var panes = el.querySelectorAll('.ck-pane');
    function each(list, fn) { [].forEach.call(list, fn); }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }

    /* ===== 音频：移动端 AudioContext 必须在用户手势里创建 / 恢复，否则到点不响 ===== */
    var actx = null;
    function unlockAudio() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!actx) actx = new AC();
        if (actx.state === 'suspended') actx.resume();
      } catch (e) {}
    }
    // 进屏后第一次触摸就解锁（点开始也会再解一次），保证计时器到点能响
    el.addEventListener('pointerdown', unlockAudio, true);
    function beep() {
      try {
        unlockAudio();
        if (actx) {
          var t0 = actx.currentTime + 0.03;
          [880, 880, 1046].forEach(function (f, i) {
            var o = actx.createOscillator(), g = actx.createGain();
            o.connect(g); g.connect(actx.destination);
            o.type = 'sine'; o.frequency.value = f;
            var t = t0 + i * 0.3;
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
            o.start(t); o.stop(t + 0.26);
          });
        }
      } catch (e) {}
      try { if (navigator.vibrate) navigator.vibrate([120, 80, 120, 80, 180]); } catch (e) {}
    }

    /* ===== 世界时钟 ===== */
    var CITIES = CK_CITIES;
    var citiesBox = el.querySelector('.ck-cities');
    var nowFace = el.querySelector('.ck-now-face');
    var nowTime = el.querySelector('.ck-now-time');
    var nowDate = el.querySelector('.ck-now-date');
    var cities = [];

    function localTz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } }
    function findCity(tz) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i][0] === tz) return CITIES[i]; return null; }
    function findCityByName(nm) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i][1] === nm) return CITIES[i]; return null; }
    // 默认四城：北京/东京/伦敦/纽约 去掉本地时区那一个，再按时区去重补足 4 个
    function defaultCities() {
      var tz = localTz(), list = [], used = {};
      used[tz] = 1;
      CK_DEFAULT.forEach(function (nm) {
        var c = findCityByName(nm);
        if (c && !used[c[0]]) { used[c[0]] = 1; list.push({ tz: c[0], name: c[1] }); }
      });
      for (var i = 0; i < CITIES.length && list.length < 4; i++) {
        var c = CITIES[i];
        if (used[c[0]]) continue;
        used[c[0]] = 1; list.push({ tz: c[0], name: c[1] });
      }
      return list;
    }
    function loadCities() {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(CK_KEY) || 'null'); } catch (e) {}
      if (!Array.isArray(raw)) return defaultCities();
      var out = [];
      raw.forEach(function (item) {
        if (!item || typeof item.tz !== 'string') return;
        var c = findCity(item.tz);
        if (!c) return;   // 只认城市库里的时区，防脏数据
        var nm = (typeof item.name === 'string' && item.name) ? item.name : c[1];
        if (out.some(function (x) { return x.tz === item.tz && x.name === nm; })) return;
        out.push({ tz: item.tz, name: nm });
      });
      return out;   // 允许空列表（用户把城市全删了就是空，不强行塞回默认）
    }
    function saveCities() { try { localStorage.setItem(CK_KEY, JSON.stringify(cities)); } catch (e) {} }

    // 某时区相对 UTC 的偏移（分钟）。hour12:false 在部分 locale 会返回 24，取模修正
    function tzOffset(date, tz) {
      try {
        var f = new Intl.DateTimeFormat('en-US', {
          timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
        var m = {};
        f.formatToParts(date).forEach(function (p) { m[p.type] = p.value; });
        var asUTC = Date.UTC(+m.year, +m.month - 1, +m.day, (+m.hour) % 24, +m.minute, +m.second);
        return Math.round((asUTC - date.getTime()) / 60000);
      } catch (e) { return -date.getTimezoneOffset(); }
    }
    function hmTime(date, tz) {
      try {
        return new Intl.DateTimeFormat('zh-CN', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
      } catch (e) {
        return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
      }
    }
    function clockParts(date, tz) {
      try {
        var opt = { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' };
        if (tz) opt.timeZone = tz;
        var m = {};
        new Intl.DateTimeFormat('en-US', opt).formatToParts(date).forEach(function (p) { m[p.type] = p.value; });
        return { h: (+m.hour) % 24, m: +m.minute, s: +m.second };
      } catch (e) { return { h: date.getHours(), m: date.getMinutes(), s: date.getSeconds() }; }
    }
    function diffLabel(date, tz) {
      var d = tzOffset(date, tz) - (-date.getTimezoneOffset()); // 目标时区 − 本地时区
      if (d === 0) return '与本地相同';
      var sign = d > 0 ? '+' : '−';
      var a = Math.abs(d), h = Math.floor(a / 60), mm = a % 60;
      return '本地' + sign + h + (mm ? '时' + mm + '分' : '小时');
    }
    function localDate(date) {
      var wk = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][date.getDay()];
      return date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日 · ' + wk;
    }
    function setHands(faceEl, h, m, s) {
      if (!faceEl) return;
      var ha = ((h % 12) + m / 60) * 30, ma = (m + s / 60) * 6, sa = s * 6;
      var a = faceEl.querySelector('.ck-h'), b = faceEl.querySelector('.ck-m'), c = faceEl.querySelector('.ck-s');
      if (a) a.style.transform = 'rotate(' + ha + 'deg)';
      if (b) b.style.transform = 'rotate(' + ma + 'deg)';
      if (c) c.style.transform = 'rotate(' + sa + 'deg)';
    }
    function renderCities() {
      if (!cities.length) {
        citiesBox.innerHTML = '<div class="ck-empty">还没有添加城市<span>在下方搜索城市名并点选添加</span></div>';
      } else {
        citiesBox.innerHTML = cities.map(function (n) {
          return '<div class="ck-city" data-tz="' + attr(n.tz) + '" data-name="' + attr(n.name) + '">' +
            '<span class="ck-face ck-city-face"><i class="ck-h"></i><i class="ck-m"></i><i class="ck-s"></i></span>' +
            '<span class="ck-city-main"><span class="ck-city-name">' + esc(n.name) + '</span><span class="ck-city-diff"></span></span>' +
            '<span class="ck-city-time">--:--</span>' +
            '<button type="button" class="ck-city-del" aria-label="移除' + attr(n.name) + '">' + CK_X_SVG + '</button>' +
          '</div>';
        }).join('');
      }
      tickWorld();
    }
    function tickWorld() {
      var now = new Date();
      nowTime.textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
      nowDate.textContent = localDate(now);
      var lp = clockParts(now, null);
      setHands(nowFace, lp.h, lp.m, lp.s);
      each(citiesBox.querySelectorAll('.ck-city'), function (row) {
        var tz = row.getAttribute('data-tz');
        row.querySelector('.ck-city-time').textContent = hmTime(now, tz);
        row.querySelector('.ck-city-diff').textContent = diffLabel(now, tz);
        var p = clockParts(now, tz);
        setHands(row.querySelector('.ck-face'), p.h, p.m, p.s);
      });
    }
    citiesBox.addEventListener('click', function (e) {
      var d = e.target.closest('.ck-city-del');
      if (!d) return;
      var row = d.closest('.ck-city');
      var tz = row.getAttribute('data-tz'), nm = row.getAttribute('data-name');
      cities = cities.filter(function (x) { return !(x.tz === tz && x.name === nm); });
      saveCities(); renderCities();
    });

    /* ---- 添加城市：输入框只建一次不重建（IME 安全），只重绘候选列表 ---- */
    var addInput = el.querySelector('.ck-add-input');
    var sugBox = el.querySelector('.ck-suggest');
    var composing = false;
    function matchCities(q) {
      q = String(q || '').trim().toLowerCase();
      var res = [];
      for (var i = 0; i < CITIES.length; i++) {
        var c = CITIES[i];
        if (cities.some(function (x) { return x.tz === c[0] && x.name === c[1]; })) continue;
        var hay = (c[1] + ' ' + c[2] + ' ' + c[3] + ' ' + c[0]).toLowerCase();
        if (!q || hay.indexOf(q) > -1) res.push(c);
        if (res.length >= 12) break;
      }
      return res;
    }
    function refreshSuggest() {
      var list = matchCities(addInput.value);
      if (!list.length) {
        sugBox.innerHTML = '<div class="ck-sug-none">' + (addInput.value.trim() ? '没有匹配的城市' : '城市都已添加') + '</div>';
        sugBox.hidden = false;
        return;
      }
      sugBox.innerHTML = list.map(function (c) {
        return '<button type="button" class="ck-sug-item" data-tz="' + attr(c[0]) + '" data-name="' + attr(c[1]) + '">' +
          '<span class="ck-sug-name">' + esc(c[1]) + '</span><span class="ck-sug-en">' + esc(c[3]) + '</span></button>';
      }).join('');
      sugBox.hidden = false;
    }
    function hideSuggest() { sugBox.hidden = true; sugBox.innerHTML = ''; }
    function addCity(tz, name) {
      cities.push({ tz: tz, name: name });
      saveCities(); renderCities();
      addInput.value = ''; hideSuggest();
      try { addInput.blur(); } catch (e) {}
    }
    addInput.addEventListener('compositionstart', function () { composing = true; });
    addInput.addEventListener('compositionend', function () { composing = false; refreshSuggest(); });
    addInput.addEventListener('input', function (e) { if (composing || e.isComposing) return; refreshSuggest(); });
    addInput.addEventListener('focus', function () {
      refreshSuggest();
      // 键盘弹起后把输入框滚到视野中间，给下方候选留出空间
      setTimeout(function () {
        if (document.activeElement !== addInput) return;
        try { addInput.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      }, 260);
    });
    addInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var list = matchCities(addInput.value);
        if (list.length) { var c = list[0]; addCity(c[0], c[1]); }
      } else if (e.key === 'Escape') { hideSuggest(); addInput.blur(); }
    });
    // pointerdown 先于 blur：阻止默认避免输入框失焦收起键盘，触控 / 鼠标都走这里
    sugBox.addEventListener('pointerdown', function (e) {
      var item = e.target.closest('.ck-sug-item');
      if (!item) return;
      e.preventDefault();
      addCity(item.getAttribute('data-tz'), item.getAttribute('data-name'));
    });

    /* ===== 秒表 ===== */
    var swMain = el.querySelector('.ck-sw-main'), swCs = el.querySelector('.ck-sw-cs');
    var lapsBox = el.querySelector('.ck-laps');
    var bSwToggle = el.querySelector('.ck-sw-toggle'), bSwLap = el.querySelector('.ck-sw-lap'), bSwReset = el.querySelector('.ck-sw-reset');
    var swRun = false, swAcc = 0, swStart = 0, laps = [], lapAcc = 0;
    function swElapsed() { return swAcc + (swRun ? Date.now() - swStart : 0); }
    function fmtSwMain(ms) { var t = Math.floor(ms / 1000); return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60); }
    function fmtSwCs(ms) { return '.' + pad2(Math.floor(ms / 10) % 100); }
    function paintSw() {
      var ms = swElapsed();
      swMain.textContent = fmtSwMain(ms);
      swCs.textContent = fmtSwCs(ms);
    }
    function syncSwBtns() {
      bSwToggle.textContent = swRun ? '暂停' : (swAcc > 0 ? '继续' : '开始');
      bSwToggle.classList.toggle('is-solid', swRun || swAcc > 0);
      bSwLap.disabled = !swRun;
      bSwReset.disabled = !swRun && swAcc === 0 && !laps.length;
    }
    function paintLaps() {
      if (!laps.length) { lapsBox.hidden = true; lapsBox.innerHTML = ''; return; }
      var html = '';
      for (var i = laps.length - 1; i >= 0; i--) {   // 最新一条在最上面（同 iOS 秒表）
        var l = laps[i];
        html += '<div class="ck-lap"><span class="ck-lap-l">' +
          '<span class="ck-lap-no">计次 ' + (i + 1) + '</span>' +
          '<span class="ck-lap-split">本段 ' + fmtSwMain(l.split) + fmtSwCs(l.split) + '</span></span>' +
          '<span class="ck-lap-t">' + fmtSwMain(l.total) + fmtSwCs(l.total) + '</span></div>';
      }
      lapsBox.innerHTML = html;
      lapsBox.hidden = false;
    }
    bSwToggle.addEventListener('click', function () {
      if (swRun) { swAcc += Date.now() - swStart; swRun = false; }
      else { swStart = Date.now(); swRun = true; }
      syncSwBtns(); paintSw(); syncTicker();
    });
    bSwLap.addEventListener('click', function () {
      if (!swRun) return;
      var ms = swElapsed();
      laps.push({ total: ms, split: ms - lapAcc }); lapAcc = ms;
      paintLaps();
    });
    bSwReset.addEventListener('click', function () {
      swRun = false; swAcc = 0; swStart = 0; laps = []; lapAcc = 0;
      syncSwBtns(); paintSw(); paintLaps(); syncTicker();
    });

    /* ===== 计时器（idle → running ⇄ paused → done） ===== */
    var tiRing = el.querySelector('.ck-ti-ring');
    var tiSet = el.querySelector('.ck-ti-set'), tiRunBox = el.querySelector('.ck-ti-run'), tiFin = el.querySelector('.ck-ti-fin');
    var tiLab = el.querySelector('.ck-ti-lab'), tiLeft = el.querySelector('.ck-ti-left');
    var hI = el.querySelector('.ck-ti-h'), mI = el.querySelector('.ck-ti-m'), sI = el.querySelector('.ck-ti-s');
    var bTiStart = el.querySelector('.ck-ti-start'), bTiCancel = el.querySelector('.ck-ti-cancel');
    var tiPresets = el.querySelector('.ck-ti-presets');
    var tiTip = el.querySelector('.ck-ti-tip');
    var arc = el.querySelector('.ck-ti-arc');
    var ARC_C = 2 * Math.PI * 44; // r=44 的圆周长（viewBox 100）
    var tiState = 'idle', tiEnd = 0, tiRemain = 0, tiTotal = 0;

    function clampVal(v, max) { var n = parseInt(v, 10); if (isNaN(n) || n < 0) n = 0; if (n > max) n = max; return n; }
    function clampInputs() { hI.value = clampVal(hI.value, 99); mI.value = clampVal(mI.value, 59); sI.value = clampVal(sI.value, 59); }
    function fmtLeft(ms) {
      var s = Math.max(0, Math.ceil(ms / 1000));
      var h = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
      return (h ? pad2(h) + ':' : '') + pad2(mm) + ':' + pad2(ss);
    }
    // 圆环进度只写 dashoffset；颜色/透明度由 ring[data-state] 的 CSS 控制
    function paintRing() {
      arc.style.strokeDasharray = ARC_C + ' ' + ARC_C;
      if (tiState === 'running' || tiState === 'paused') {
        var p = tiTotal > 0 ? Math.max(0, Math.min(1, tiRemain / tiTotal)) : 0;
        arc.style.strokeDashoffset = String(ARC_C * (1 - p));
      } else if (tiState === 'done') {
        arc.style.strokeDashoffset = '0';
      } else {
        arc.style.strokeDashoffset = String(ARC_C);
      }
    }
    function paintTi() { tiLeft.textContent = fmtLeft(tiRemain); paintRing(); }
    function setTiState(s) {
      tiState = s;
      tiRing.setAttribute('data-state', s);
      tiSet.hidden = s !== 'idle';
      tiRunBox.hidden = !(s === 'running' || s === 'paused');
      tiFin.hidden = s !== 'done';
      tiPresets.hidden = s !== 'idle';
      bTiStart.textContent = s === 'idle' ? '开始' : s === 'running' ? '暂停' : s === 'paused' ? '继续' : '重新计时';
      bTiStart.classList.toggle('is-solid', s === 'running' || s === 'paused');
      bTiCancel.hidden = s === 'idle' || s === 'done';
      bTiCancel.disabled = s === 'idle' || s === 'done';
      if (s === 'running') tiLab.textContent = '剩余';
      else if (s === 'paused') tiLab.textContent = '已暂停';
      tiTip.textContent = s === 'idle' ? '设定时长或选快捷时长，到点响铃提醒'
        : s === 'done' ? '点「重新计时」保留本次时长再计一次'
        : '离开本页也会照常计时，到点响铃提醒';
      paintTi();
      syncTicker();
    }
    function finishTi() {
      tiRemain = 0; tiEnd = 0;
      setTiState('done');
      beep();
    }
    function tickTimer() {
      if (tiState !== 'running') return;
      tiRemain = tiEnd - Date.now();
      if (tiRemain <= 0) { finishTi(); return; }
      paintTi();
    }
    bTiStart.addEventListener('click', function () {
      if (tiState === 'idle') {
        unlockAudio();
        clampInputs();
        var total = (+hI.value) * 3600 + (+mI.value) * 60 + (+sI.value);
        if (total <= 0) return;
        tiTotal = total * 1000; tiRemain = tiTotal; tiEnd = Date.now() + tiTotal;
        setTiState('running');
      } else if (tiState === 'running') {
        tiRemain = Math.max(0, tiEnd - Date.now());
        if (tiRemain <= 0) { finishTi(); return; }
        setTiState('paused');
      } else if (tiState === 'paused') {
        unlockAudio();
        tiEnd = Date.now() + tiRemain;
        setTiState('running');
      } else {
        tiRemain = 0; tiEnd = 0;
        setTiState('idle');
      }
    });
    bTiCancel.addEventListener('click', function () {
      if (tiState === 'running' || tiState === 'paused') { tiRemain = 0; tiEnd = 0; setTiState('idle'); }
    });
    tiPresets.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ckmin]');
      if (!b || tiState !== 'idle') return;
      var mins = parseInt(b.getAttribute('data-ckmin'), 10) || 0;
      hI.value = '0'; mI.value = String(mins % 60); sI.value = '0';
      each(tiPresets.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
    });
    function wireTiInput(inp, max) {
      inp.addEventListener('input', function () {
        var v = inp.value.replace(/\D/g, '').slice(0, 2);
        if (v !== inp.value) inp.value = v;
        each(tiPresets.querySelectorAll('button.on'), function (x) { x.classList.remove('on'); });
      });
      inp.addEventListener('focus', function () { setTimeout(function () { if (document.activeElement === inp) { try { inp.select(); } catch (e) {} } }, 20); });
      inp.addEventListener('blur', function () { inp.value = clampVal(inp.value, max); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    }
    wireTiInput(hI, 99); wireTiInput(mI, 59); wireTiInput(sI, 59);

    /* ===== Tab 切换 + 统一的节拍器 ===== */
    var activeTab = 'world', onScreen = false, ticker = 0, tickerMs = 0;
    function step() {
      if (onScreen) {
        if (activeTab === 'world') tickWorld();
        else if (activeTab === 'stopwatch') paintSw();
        else tickTimer();
      } else if (tiState === 'running') {
        tickTimer();   // 离开时钟屏后计时器照走，到点仍响铃
      }
    }
    function needTicker() { return onScreen || tiState === 'running'; }
    function syncTicker() {
      var ms = (onScreen && activeTab === 'stopwatch') ? 47 : 200;
      if (!needTicker()) {
        if (ticker) { clearInterval(ticker); ticker = 0; tickerMs = 0; }
        return;
      }
      if (ticker && tickerMs !== ms) { clearInterval(ticker); ticker = 0; }
      if (!ticker) { tickerMs = ms; ticker = setInterval(step, ms); }
    }
    function selectTab(name) {
      activeTab = name;
      each(tabs, function (b) {
        var on = b.getAttribute('data-cktab') === name;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      each(panes, function (p) { p.hidden = p.getAttribute('data-ckpane') !== name; });
      if (name === 'world') tickWorld();
      else if (name === 'stopwatch') paintSw();
      else paintTi();
      syncTicker();
    }
    each(tabs, function (b) {
      b.addEventListener('click', function () { selectTab(b.getAttribute('data-cktab')); });
    });

    // 屏开合：进入才走表（秒表/世界时钟），离开即停 ticker；计时器运行时例外（后台照走）
    var wasOpen = false;
    if (window.MutationObserver) {
      new MutationObserver(function () {
        var isOpen = el.classList.contains('open');
        if (isOpen && !wasOpen) {
          wasOpen = true; onScreen = true;
          if (activeTab === 'world') tickWorld();
          else if (activeTab === 'stopwatch') paintSw();
          else paintTi();
          syncTicker();
        } else if (!isOpen) {
          wasOpen = false; onScreen = false;
          syncTicker();
        }
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }

    cities = loadCities();
    renderCities();
    syncSwBtns(); paintSw(); paintLaps();
    setTiState('idle');
    selectTab('world');
  }

  /* ---------- 锁屏天气胶囊：open-meteo 免密钥；存档 xz.wx.ios.v1({on,city:{id,name,lat,lon,tz}})，缓存 xz.wx.ios.cache；
     默认关闭、手动开启；失败回退缓存并标注，无缓存提示点按重试；
     城市三种来源：常用快捷 / 获取当前位置 / 输入城市名搜索（geocoding）；定位与搜索得到的经纬度只存本机。 ---------- */
  var WX_KEY = 'xz.wx.ios.v1', WX_CACHE = 'xz.wx.ios.cache';
  var WX_CITIES = [
    { id: 'sz', name: '深圳', lat: 22.5431, lon: 114.0579, tz: 'Asia/Shanghai' },
    { id: 'bj', name: '北京', lat: 39.9042, lon: 116.4074, tz: 'Asia/Shanghai' },
    { id: 'sh', name: '上海', lat: 31.2304, lon: 121.4737, tz: 'Asia/Shanghai' },
    { id: 'gz', name: '广州', lat: 23.1291, lon: 113.2644, tz: 'Asia/Shanghai' },
    { id: 'cd', name: '成都', lat: 30.5728, lon: 104.0668, tz: 'Asia/Shanghai' },
    { id: 'hk', name: '香港', lat: 22.3193, lon: 114.1694, tz: 'Asia/Hong_Kong' }
  ];
  var WX_DESC = { 0: '晴', 1: '晴间多云', 2: '多云', 3: '阴', 45: '雾', 48: '雾凇', 51: '毛毛雨', 53: '毛毛雨', 55: '毛毛雨', 61: '小雨', 63: '中雨', 65: '大雨', 71: '小雪', 73: '中雪', 75: '大雪', 80: '阵雨', 81: '阵雨', 82: '强阵雨', 95: '雷雨', 96: '雷雨伴冰雹', 99: '强雷雨伴冰雹' };
  // 默认关闭：只有显式 o.on === true 才算开启（老存档 on!==false 默认开的语义不再沿用）
  function wxRead() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(WX_KEY) || '{}') || {}; } catch (e) { o = {}; }
    var city = wxCity('sz');
    // 新存档 city 为对象；兼容旧的 id 字符串
    if (o.city && typeof o.city === 'object' && typeof o.city.lat === 'number' && typeof o.city.lon === 'number') {
      city = { id: String(o.city.id || 'loc'), name: String(o.city.name || '当前位置'), lat: o.city.lat, lon: o.city.lon, tz: o.city.tz || 'Asia/Shanghai' };
    } else if (typeof o.city === 'string') {
      city = wxCity(o.city);
    }
    return { on: o.on === true, city: city };
  }
  function wxWrite(o) { try { localStorage.setItem(WX_KEY, JSON.stringify(o)); } catch (e) {} }
  function wxCity(id) {
    for (var i = 0; i < WX_CITIES.length; i++) if (WX_CITIES[i].id === id) return WX_CITIES[i];
    return WX_CITIES[0];
  }
  // 把选中的城市（常用/定位/搜索）统一写成对象存档
  function wxSetCity(c) {
    var wc = wxRead();
    wc.city = { id: c.id, name: c.name, lat: c.lat, lon: c.lon, tz: c.tz || 'Asia/Shanghai' };
    wxWrite(wc);
  }
  var wxGeoResults = [];   // 最近一次搜索的候选，供点击选中时用
  // 定位：拿经纬度后由 open-meteo 用 timezone=auto 自动判时区；失败给 toast
  function wxLocate(toast) {
    if (!navigator.geolocation || !navigator.geolocation.getCurrentPosition) {
      toast('当前浏览器不支持定位，请手动搜索城市'); return;
    }
    toast('正在获取位置…');
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = pos.coords.latitude, lon = pos.coords.longitude;
        wxSetCity({ id: 'loc', name: '当前位置', lat: lat, lon: lon, tz: 'auto' });
        wxCacheSet({});
        var el = document.getElementById('scr-settings');
        if (el && el.__seInited) {
          var inp = el.querySelector('[data-wxinput]'); if (inp) inp.value = '';
          var res = el.querySelector('[data-wxres]'); if (res) { res.hidden = true; res.innerHTML = ''; }
        }
        stUI();
        window.dispatchEvent(new CustomEvent('xzwxchange'));
        toast('已定位到当前位置');
      }, function (err) {
        var msg = (err && err.code === 1) ? '定位权限被拒绝，可手动搜索城市' :
          (err && err.code === 2) ? '暂时无法获取位置，请手动搜索城市' : '定位失败，请手动搜索城市';
        toast(msg);
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 });
    } catch (e) { toast('定位失败，请手动搜索城市'); }
  }
  function wxCacheGet() {
    try { var o = JSON.parse(localStorage.getItem(WX_CACHE) || 'null'); return o && typeof o.temp === 'number' ? o : null; } catch (e) { return null; }
  }
  function wxCacheSet(o) { try { localStorage.setItem(WX_CACHE, JSON.stringify(o)); } catch (e) {} }
  function wxIcon(code) {
    if (code === 0 || code === 1) return '☀';
    if (code === 2 || code === 3) return '☁';
    if (code === 45 || code === 48) return '≋';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return '☂';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '❄';
    if (code >= 95) return '⚡';
    return '☁';
  }
  var wxState = 'loading';   // loading | ok | stale | err
  function wxRender() {
    var cap = document.getElementById('lock-wx');
    if (!cap) return;
    var cfg = wxRead();
    if (!cfg.on) { cap.hidden = true; return; }
    cap.hidden = false;
    var ico = cap.querySelector('.lock-wx-ico'), main = cap.querySelector('.lock-wx-main'),
        cityEl = cap.querySelector('.lock-wx-city'), tag = cap.querySelector('.lock-wx-tag');
    var c = cfg.city, cc = wxCacheGet();
    if (cityEl) cityEl.textContent = c.name;
    if (wxState === 'ok' && cc) {
      if (ico) ico.textContent = wxIcon(cc.code);
      if (main) main.textContent = (WX_DESC[cc.code] || '天气') + ' ' + Math.round(cc.temp) + '° · ' + Math.round(cc.min) + '°/' + Math.round(cc.max) + '°';
      if (tag) { tag.hidden = true; tag.textContent = ''; }
    } else if ((wxState === 'stale' || wxState === 'loading') && cc) {
      if (ico) ico.textContent = wxIcon(cc.code);
      if (main) main.textContent = (WX_DESC[cc.code] || '天气') + ' ' + Math.round(cc.temp) + '° · ' + Math.round(cc.min) + '°/' + Math.round(cc.max) + '°';
      if (tag) { tag.hidden = wxState !== 'stale'; tag.textContent = wxState === 'stale' ? '缓存' : ''; }
    } else if (wxState === 'loading' && !cc) {
      if (ico) ico.textContent = '◌';
      if (main) main.textContent = '正在获取天气…';
      if (tag) tag.hidden = true;
    } else {
      if (ico) ico.textContent = '⚠';
      if (main) main.textContent = '天气暂不可用，点按重试';
      if (tag) tag.hidden = true;
    }
  }
  function wxFetch() {
    var cfg = wxRead();
    if (!cfg.on) { wxRender(); return; }
    var c = cfg.city;
    wxState = 'loading'; wxRender();
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon +
      '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min' +
      '&timezone=' + encodeURIComponent(c.tz) + '&forecast_days=1';
    var done = false;
    function fail() { if (done) return; done = true; wxState = wxCacheGet() ? 'stale' : 'err'; wxRender(); }
    try {
      var ctl = typeof AbortController === 'function' ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctl) ctl.abort(); fail(); }, 8000);
      fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (j) {
        clearTimeout(tm);
        if (done) return; done = true;
        var cur = j && j.current, daily = j && j.daily;
        if (!cur || typeof cur.temperature_2m !== 'number' || !daily || !daily.temperature_2m_max || !daily.temperature_2m_min) throw new Error('bad data');
        wxCacheSet({ code: cur.weather_code, temp: cur.temperature_2m, max: daily.temperature_2m_max[0], min: daily.temperature_2m_min[0], city: c.id, ts: Date.now() });
        wxState = 'ok'; wxRender();
      }).catch(fail);
    } catch (e) { fail(); }
  }
  function wxBoot() {
    if (!document.getElementById('lock-wx')) return;   // 锁屏已滑走则无需启动
    var cap = document.getElementById('lock-wx');
    if (!cap.__wxClick) { cap.__wxClick = true; cap.addEventListener('click', wxFetch); }
    wxFetch();
    if (!window.__wxBooted) {
      window.__wxBooted = true;
      window.addEventListener('xzwxchange', function () { wxFetch(); });
      setInterval(function () { wxFetch(); }, 30 * 60 * 1000);
    }
  }

  /* ---------- 设置（对齐桌面 os/settings.js 里适合手机的部分：壁纸 / 浏览器「关闭默认站点」/ 关于；
     不做深色模式与 Dock、小组件、菜单栏配置。
     设置存 localStorage['xz.settings.ios.v1']（与桌面 xz.settings.v1 隔离）；
     自选照片走 IndexedDB['xz-wall-ios']，只存本机；壁纸通过 html[data-ios-wall] 与内联 --ios-wall 生效，
     主屏/锁屏背景在 ios.css 里读 var(--ios-wall)，渐变与蒙层定义在 ios26.css 顶部。 ---------- */
  var ST_KEY = 'xz.settings.ios.v1';
  // 一键清爽标记：独立 key，只记开关状态；具体隐藏项落在 xz.settings.ios.v1.apps，默认站点落在 fxBlank。
  // 2026-12-25 二期：清爽模式默认打开；访达/文件 App 是 OS磁盘 入口，不再被清爽隐藏。
  var FR_KEY = 'xz.fresh.ios.v1';
  var FR_MIG = 'xz.fresh.ios.v2';   // 一次性迁移：老存档默认转清爽，之后尊重用户手动开关
  var FR_TARGETS = ['team'];
  function frOn() {
    try {
      var o = JSON.parse(localStorage.getItem(FR_KEY) || 'null');
      if (o && typeof o.on === 'boolean') return o.on;
    } catch (e) {}
    return true;
  }
  function frSet(on) { try { localStorage.setItem(FR_KEY, JSON.stringify({ on: !!on })); } catch (e) {} }
  // 二期一次性迁移：清爽默认打开，隐藏通讯录并令 Safari 默认空白；访达（文件 App）不参与隐藏
  function frMigrate() {
    try { if (localStorage.getItem(FR_MIG) === '1') return; } catch (e) { return; }
    var ast = appsReadState();
    FR_TARGETS.forEach(function (k) { appsHide(ast, k); });
    appsWriteState(ast);
    var cs = stRead(); cs.fxBlank = true; stWrite(cs);
    frSet(true);
    try { localStorage.setItem(FR_MIG, '1'); } catch (e) {}
  }
  var ST_WALLS = [['aunger', '澄蓝'], ['night', '星夜'], ['dawn', '晨曦'], ['aurora', '极光'], ['ocean', '深海'], ['mint', '薄荷'], ['dusk', '暮霞']];
  var ST_VER = '20261229-17';   // 关于页展示的资源版本，跟随 mobile.html 里最新一枚手机端资源戳（改任一 CSS/JS 都递增）
  var ST_GH_SVG = '<svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
  var ST_PHOTO_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="m4 17.2 5-4.6 3.6 3.2 2.6-2.3 4.8 4.3"/></svg>';
  var stBlob = null, stUrl = '', stBooted = false;

  function stRead() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(ST_KEY) || '{}') || {}; } catch (e) { o = {}; }
    var wall = 'aunger', known = false;
    for (var i = 0; i < ST_WALLS.length; i++) if (ST_WALLS[i][0] === o.wall) known = true;
    if (known) wall = o.wall; else if (o.wall === 'custom') wall = 'custom';
    var theme = o.theme === 'dark' || o.theme === 'light' ? o.theme : 'auto';
    // 二期：未迁移的老存档默认清爽（Safari 默认空白）；迁移后尊重用户选择
    var mig = false;
    try { mig = localStorage.getItem(FR_MIG) === '1'; } catch (e) {}
    return { wall: wall, fxBlank: mig ? !!o.fxBlank : true, theme: theme };
  }
  function stWrite(s) { try { localStorage.setItem(ST_KEY, JSON.stringify(s)); } catch (e) {} }

  /* ---------- 外观模式（2026-12-24）：dark / light / auto，默认 auto 延续 P0 行为
     auto = 系统深色外观 或 深色/自选壁纸 → 深色；手动档优先于壁纸与系统。
     只挂 html[data-ios-theme] 并通知音乐 iframe，样式统一由 CSS 命中。 ---------- */
  var ST_DARK_WALLS = { night: 1, aurora: 1, ocean: 1, dusk: 1, custom: 1 };
  function stEffectiveTheme(theme, wall) {
    var t = theme || stRead().theme;
    if (t === 'dark' || t === 'light') return t;
    var w = wall || (stRead().wall === 'custom' && !stUrl ? 'aunger' : stRead().wall);
    var sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return (ST_DARK_WALLS[w] || sysDark) ? 'dark' : 'light';
  }
  function stNotifyMusic(eff) {
    try {
      var mf = document.querySelector('#scr-music .ms-frame');
      var cw = mf && mf.contentWindow;
      if (cw && mf.getAttribute('src')) cw.postMessage({ type: 'xz-theme', theme: eff }, location.origin);
    } catch (e) {}
  }
  function stApplyTheme() {
    var s = stRead(), eff = stEffectiveTheme(s.theme, s.wall === 'custom' && !stUrl ? 'aunger' : s.wall);
    document.documentElement.setAttribute('data-ios-theme', eff);
    stNotifyMusic(eff);
    return eff;
  }

  /* ---------- 主屏图标显隐（2026-12-17）：27 枚（主屏 23 + Dock 4）可单独开关，设置锁定。
     存档 xz.settings.ios.v1.apps = 可见 key 的 JSON 数组；不存在/null = 全显（老用户无感）。
     key 用各图标唯一属性值；attr 指明用哪个 data-* 在 DOM 上定位（act/qr/fxapp）。 ---------- */
  var APPS_KEY = 'xz.settings.ios.v1.apps';
  var APP_MANIFEST = [
    { k: 'team', attr: 'act', v: 'team', n: '通讯录', i: 'os/icons/contacts.png', g: 'grid' },
    { k: 'g2048', attr: 'act', v: 'g2048', n: '2048', i: 'os/icons/2048.svg', g: 'grid' },
    { k: 'gsnake', attr: 'act', v: 'gsnake', n: '贪吃蛇', i: 'os/icons/snake.svg', g: 'grid' },
    { k: 'doodle', attr: 'act', v: 'doodle', n: '涂鸦板', i: 'os/icons/doodle.svg', g: 'grid' },
    { k: 'calc', attr: 'act', v: 'calc', n: '计算器', i: 'os/icons/calculator.png', g: 'grid' },
    { k: 'mines', attr: 'act', v: 'mines', n: '扫雷', i: 'os/icons/minesweeper.svg', g: 'grid' },
    { k: 'gtetris', attr: 'act', v: 'gtetris', n: '俄罗斯方块', i: 'os/icons/tetris.svg', g: 'grid' },
    { k: 'ggomoku', attr: 'act', v: 'ggomoku', n: '五子棋', i: 'os/icons/gomoku.svg', g: 'grid' },
    { k: 'gcatchcat', attr: 'act', v: 'gcatchcat', n: '围住小猫', i: 'os/icons/catchcat.svg', g: 'grid' },
    { k: 'gsudoku', attr: 'act', v: 'gsudoku', n: '数独', i: 'os/icons/sudoku.svg', g: 'grid' },
    { k: 'match3', attr: 'act', v: 'match3', n: '消消乐', i: 'os/icons/match3.svg', g: 'grid' },
    { k: 'chess', attr: 'act', v: 'chess', n: '国际象棋', i: 'os/icons/chess.svg', g: 'grid' },
    { k: 'xiangqi', attr: 'act', v: 'xiangqi', n: '中国象棋', i: 'os/icons/xiangqi.svg', g: 'grid' },
    { k: 'lianlian', attr: 'act', v: 'lianlian', n: '连连看', i: 'os/icons/lianlian.svg', g: 'grid' },
    { k: 'sokoban', attr: 'act', v: 'sokoban', n: '推箱子', i: 'os/icons/sokoban.svg', g: 'grid' },
    { k: 'othello', attr: 'act', v: 'othello', n: '黑白棋', i: 'os/icons/othello.svg', g: 'grid' },
    { k: 'heli', attr: 'act', v: 'heli', n: '直升飞机', i: 'os/icons/heli.svg', g: 'grid' },
    { k: 'plane', attr: 'act', v: 'plane', n: '飞机大战', i: 'os/icons/plane.svg', g: 'grid' },
    { k: 'donkey', attr: 'act', v: 'donkey', n: '驴子跳', i: 'os/icons/donkey.svg', g: 'grid' },
    { k: 'tyt', attr: 'act', v: 'tyt', n: '跳一跳', i: 'os/icons/tyt.svg', g: 'grid' },
    { k: 'dxg', attr: 'act', v: 'dxg', n: '合成大西瓜', i: 'os/icons/dxg.svg', g: 'grid' },
    { k: 'zhsl', attr: 'act', v: 'zhsl', n: '召唤神龙', i: 'os/icons/zhsl.png', g: 'grid' },
    { k: 'doubao', attr: 'fxapp', v: 'doubao', n: '豆包', i: 'os/icons/doubao.png', g: 'grid' },
    { k: 'yuanbao', attr: 'fxapp', v: 'yuanbao', n: '元宝搜索', i: 'os/icons/yuanbao.png', g: 'grid' },
    { k: 'notes', attr: 'act', v: 'notes', n: '便签', i: 'os/icons/stickies.svg', g: 'grid' },
    { k: 'clock', attr: 'act', v: 'clock', n: '时钟', i: 'os/icons/clock.svg', g: 'grid' },
    { k: 'settings', attr: 'act', v: 'settings', n: '设置', i: 'os/icons/settings.png', g: 'dock', lock: true },
    { k: 'term', attr: 'act', v: 'term', n: '终端', i: 'os/icons/terminal.png', g: 'dock' },
    { k: 'music', attr: 'act', v: 'music', n: 'Ausic', i: 'os/icons/music-v2.png', g: 'dock' },
    { k: 'fx', attr: 'act', v: 'fx', n: 'Safari', i: 'os/icons/safari.png', g: 'dock' },
    { k: 'doc', attr: 'act', v: 'doc', n: '文档', i: 'os/icons/finder.png', g: 'grid' }
  ];
  var APP_KEYS = APP_MANIFEST.map(function (a) { return a.k; });
  var APP_BY = {};
  APP_MANIFEST.forEach(function (a) { APP_BY[a.k] = a; });
  /* ---------- 存档 xz.settings.ios.v1.apps（v5，2026-12-18 主屏分屏改为按机型动态容量）：
     {v:5, home:[[第 1 屏 key…], [第 2 屏 key…], …], dock:[4 槽, 元素为 key 或 null 空槽], hidden:[隐藏 key], origin:{隐藏前归属}, pg:上次停留页(0 起), cap:分页时每屏格数}
     主屏恒 4 列，行数按本机可用高度实算（appsPageCap，4~7 行）：小屏 5 行 = 20 枚、大屏 6 行 = 24 枚、再大 7 行 = 28 枚；每屏最多 cap 枚，可少于 cap（尾页被拖空自动收回，至少保留一屏）；
     home 三段互斥并覆盖全部 key（含 12-18 新增消消乐 match3、国际象棋 chess、中国象棋 xiangqi、连连看 lianlian、推箱子 sokoban、黑白棋 othello，共 27 枚）；settings 固定 dock[0]、永不隐藏。
     隐藏项彻底不渲染（主屏自然挤位 / Dock 留空槽）；跨区拖拽为移入移出，不对调；主屏内跨屏拖拽为移入目标屏。
     v4（固定 20 一屏）/ v3（home 扁平数组）/ v2（order 全序）/ 更早数组格式在 appsReadState 里自动打平、按当前容量重切并落盘；
     v5 若存的 cap 与本机实算不符（换机型 / 横竖屏 / 拆折叠屏），同样按新容量重排（顺序不变，超出的顺延，空页收回）；
     2026-12-23 起默认 Dock 为 设置/终端/音乐/Safari，访达回归主屏；老存档若 Dock 仍是默认四枚则一次性互换，已自定义的排布不动。 */
  var APPS_DOCK_N = 4;
  var APPS_PAGE_ROWS_MIN = 4, APPS_PAGE_ROWS_MAX = 7;   // 每屏行数上下限（列固定 4）
  var appsCapCache = { key: '', cap: 20 };
  // 每屏容量（格）= 4 列 × 行数；行数 = 可用高度能放下的整行数（行高取实测 .app 高度，行距取实测 grid row-gap）
  // 整屏高用 100vh 探测元素（iOS Safari 取大视口，不随地址栏伸缩来回抖；底部 130px 留白足够吸收工具栏）
  function appsPageCap() {
    var home = document.querySelector('.home');
    if (!home) return 20;
    var vhProbe = document.getElementById('appsCapVh');
    if (!vhProbe) {
      vhProbe = document.createElement('div'); vhProbe.id = 'appsCapVh'; vhProbe.setAttribute('aria-hidden', 'true');
      vhProbe.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:100vh;visibility:hidden;pointer-events:none;';
      (document.body || home).appendChild(vhProbe);
    }
    var padProbe = document.getElementById('appsCapPad');
    if (!padProbe) {
      padProbe = document.createElement('section'); padProbe.id = 'appsCapPad'; padProbe.className = 'home-page'; padProbe.setAttribute('aria-hidden', 'true');
      padProbe.style.cssText = 'position:fixed;left:-9999px;top:0;width:390px;height:0;visibility:hidden;pointer-events:none;';
      (document.body || home).appendChild(padProbe);
    }
    var vh = vhProbe.offsetHeight || window.innerHeight || 0;
    var pc = getComputedStyle(padProbe);
    var padT = parseFloat(pc.paddingTop) || 0, padB = parseFloat(pc.paddingBottom) || 0;
    var app = home.querySelector('.app');
    var appH = (app && app.offsetHeight) || 82;
    var grid = home.querySelector('.home-page .grid') || home.querySelector('.grid');
    var gap = grid ? (parseFloat(getComputedStyle(grid).rowGap) || 0) : 26;
    var key = vh + '|' + padT + '|' + padB + '|' + appH + '|' + gap;
    if (key === appsCapCache.key) return appsCapCache.cap;
    var avail = Math.max(0, vh - padT - padB);
    var rows = Math.floor((avail + gap) / (appH + gap));
    if (!isFinite(rows)) rows = 5;
    rows = Math.max(APPS_PAGE_ROWS_MIN, Math.min(APPS_PAGE_ROWS_MAX, rows));
    appsCapCache.key = key; appsCapCache.cap = rows * 4;
    return appsCapCache.cap;
  }
  function appsValidKey(k) { return APP_KEYS.indexOf(k) > -1; }
  // 扁平数组 → 每 cap 枚切一屏（空也留一屏）
  function appsChunk(flat, cap) {
    cap = cap || appsPageCap();
    var pages = [];
    for (var i = 0; i < flat.length; i += cap) pages.push(flat.slice(i, i + cap));
    if (!pages.length) pages.push([]);
    return pages;
  }
  // 首页数组打平（v5/v4 二维页数组或 v3 一维数组都吃）
  function appsFlattenPages(home) {
    var flat = [];
    if (!Array.isArray(home)) return flat;
    if (home.length && Array.isArray(home[0])) home.forEach(function (p) { if (Array.isArray(p)) flat = flat.concat(p); });
    else flat = home.slice();
    return flat;
  }
  function appsCountHome(st) {
    var n = 0;
    (st.home || []).forEach(function (p) { n += p.length; });
    return n;
  }
  function appsLocate(st, k) {
    for (var p = 0; p < (st.home || []).length; p++) {
      var i = st.home[p].indexOf(k);
      if (i > -1) return { p: p, i: i };
    }
    return null;
  }
  function appsDefaultState() {
    var home = [], dock = [];
    APP_MANIFEST.forEach(function (a) { if (a.g === 'dock') dock.push(a.k); else home.push(a.k); });
    while (dock.length < APPS_DOCK_N) dock.push(null);
    if (dock.length > APPS_DOCK_N) home = home.concat(dock.splice(APPS_DOCK_N));
    return { v: 5, home: appsChunk(home), dock: dock.slice(0, APPS_DOCK_N), hidden: [], origin: {}, pg: 0, cap: appsPageCap() };
  }
  // 归一化：保证每 key 恰好落一段、settings 固定 dock[0]、dock 恒 4 槽、主屏每屏 ≤ cap 枚且非空（至少 1 屏）；
  // 信任传入分屏（保留各屏边界），只做合法校验与补漏。
  function appsSanitize(home, dock, hidden, origin, pg, cap) {
    cap = cap || appsPageCap();
    var used = {}, outPages = [], outDock = [null, null, null, null], outHidden = [], outOrigin = {};
    outDock[0] = 'settings'; used['settings'] = 1;
    if (dock) for (var i = 1; i < APPS_DOCK_N; i++) {
      var dk = dock[i];
      if (dk && appsValidKey(dk) && dk !== 'settings' && !used[dk]) { outDock[i] = dk; used[dk] = 1; }
    }
    if (hidden) hidden.forEach(function (k) {
      if (appsValidKey(k) && k !== 'settings' && !used[k]) { outHidden.push(k); used[k] = 1; }
    });
    if (Array.isArray(home) && home.length && Array.isArray(home[0])) {
      // v5/v4：home 是二维页数组 —— 逐页保留边界；单页超 cap 自动向后顺延成新页
      home.forEach(function (arr, pi) {
        var target = (pi === 0) ? [] : null;
        if (target) outPages.push(target);
        (Array.isArray(arr) ? arr : []).forEach(function (k) {
          if (!(appsValidKey(k) && k !== 'settings' && !used[k])) return;
          used[k] = 1;
          if (!target || target.length >= cap) { target = []; outPages.push(target); }
          target.push(k);
        });
      });
      if (!outPages.length) outPages.push([]);
    } else if (Array.isArray(home) && home.length) {
      // v3：home 是一维数组 —— 每 cap 枚切一屏
      var cur = [];
      outPages.push(cur);
      home.forEach(function (k) {
        if (!(appsValidKey(k) && k !== 'settings' && !used[k])) return;
        used[k] = 1;
        if (cur.length >= cap) { cur = []; outPages.push(cur); }
        cur.push(k);
      });
    } else outPages.push([]);
    // 缺失的 key（新上架图标 / 损档）：补到末页末尾，满 cap 则续新页
    APP_KEYS.forEach(function (k) {
      if (used[k] || k === 'settings') return;
      used[k] = 1;
      var last = outPages[outPages.length - 1];
      if (last.length >= cap) { last = []; outPages.push(last); }
      last.push(k);
    });
    // 去掉空页（至少留 1 屏）
    for (var q = outPages.length - 1; q >= 0; q--) if (!outPages[q].length && outPages.length > 1) outPages.splice(q, 1);
    if (!outPages.length) outPages.push([]);
    if (origin) outHidden.forEach(function (k) {
      var o = origin[k];
      if (o && (o.zone === 'home' || o.zone === 'dock')) outOrigin[k] = { zone: o.zone, slot: o.slot | 0, page: o.page | 0 };
    });
    return { v: 5, home: outPages, dock: outDock, hidden: outHidden, origin: outOrigin, pg: Math.max(0, Math.min(outPages.length - 1, pg | 0)), cap: cap };
  }
  // 2026-12-23：默认 Dock 访达(doc) → 音乐(music)；仅对未自定义过 Dock 的旧存档一次性互换，已自定义排布不动
  function appsMigrateDockMusic(raw, cap) {
    if (!raw || raw.v !== 5 || !Array.isArray(raw.home) || !Array.isArray(raw.dock)) return raw;
    try { if (localStorage.getItem(APPS_KEY + '.dockMusicV2') === '1') return raw; } catch (e) {}
    if (raw.dock.join(',') !== 'settings,term,doc,fx') return raw;
    var flat = appsFlattenPages(raw.home);
    var mi = flat.indexOf('music');
    if (mi < 0) return raw;
    flat[mi] = 'doc';
    var di = flat.indexOf('doc');
    if (di > -1 && di !== mi) flat[di] = 'music';
    raw.home = appsChunk(flat, cap);
    raw.dock = ['settings', 'term', 'music', 'fx'];
    appsWriteState({ home: raw.home, dock: raw.dock, hidden: raw.hidden, origin: raw.origin, pg: raw.pg });
    try { localStorage.setItem(APPS_KEY + '.dockMusicV2', '1'); } catch (e) {}
    return raw;
  }
  function appsReadState() {
    var raw;
    try { raw = JSON.parse(localStorage.getItem(APPS_KEY) || 'null'); } catch (e) { raw = null; }
    var cap = appsPageCap();
    if (raw && raw.v === 5 && Array.isArray(raw.home) && Array.isArray(raw.dock)) {
      raw = appsMigrateDockMusic(raw, cap);
      if ((raw.cap | 0) === cap) return appsSanitize(raw.home, raw.dock, raw.hidden, raw.origin, raw.pg, cap);
      // 机型 / 视口容量变了（换机、横竖屏、折叠屏展开）：顺序打平按新容量重切并落盘（大屏合并、小屏顺延）
      var s5 = appsSanitize(appsChunk(appsFlattenPages(raw.home), cap), raw.dock, raw.hidden, raw.origin, raw.pg, cap);
      appsWriteState(s5);
      return s5;
    }
    if (raw && raw.v === 4 && Array.isArray(raw.home) && Array.isArray(raw.dock)) {
      // v4（固定 20 一屏）→ v5：顺序打平按本机实算容量重切（6 行机型上原 20+1 两屏会并成一屏 21 枚）
      var s4 = appsSanitize(appsChunk(appsFlattenPages(raw.home), cap), raw.dock, raw.hidden, raw.origin, raw.pg, cap);
      appsWriteState(s4);
      return s4;
    }
    if (raw && raw.v === 3 && Array.isArray(raw.home) && Array.isArray(raw.dock)) {
      // v3（主屏一维数组）→ v5：按本机容量切屏，迁移结果落盘
      var s3 = appsSanitize(appsChunk(raw.home, cap), raw.dock, raw.hidden, raw.origin, 0, cap);
      appsWriteState(s3);
      return s3;
    }
    // v2 / 老数组格式 → v5（先归成 v3 的扁平 home + dock，再由 appsSanitize 切屏）
    var order = null, hidden = [];
    if (raw && Array.isArray(raw.order)) { order = raw.order; hidden = Array.isArray(raw.hidden) ? raw.hidden : []; }
    else if (Array.isArray(raw)) {
      order = APP_KEYS.slice();
      hidden = APP_KEYS.filter(function (k) { return k !== 'settings' && raw.indexOf(k) < 0; });
    }
    if (order) {
      // 去重 + 校验；老存档缺新上架图标（消消乐/国际象棋）时按默认清单位置插回，而非甩到末尾
      order = order.filter(function (k, i) { return appsValidKey(k) && order.indexOf(k) === i; });
      APP_KEYS.forEach(function (k, di) { if (order.indexOf(k) < 0) order.splice(Math.min(di, order.length), 0, k); });
      hidden = hidden.filter(function (k) { return appsValidKey(k) && k !== 'settings'; });
      // 归属按 manifest 的 g 字段判定，不依赖固定下标（21/22 枚、dock 位置变化都兼容）
      // dock[0] 固定留空给 settings（由 appsSanitize 填），故 dock 项从槽位 1 起放
      var home = [], dock = [], origin = {}, i, k, dockSlot = 1;
      for (i = 0; i < order.length; i++) {
        k = order[i];
        if (k === 'settings') continue;
        var isDock = APP_BY[k] && APP_BY[k].g === 'dock';
        if (isDock) {
          if (hidden.indexOf(k) > -1) origin[k] = { zone: 'dock', slot: dockSlot }; else dock[dockSlot] = k;
          dockSlot++;
        } else {
          if (hidden.indexOf(k) > -1) origin[k] = { zone: 'home', slot: home.length }; else home.push(k);
        }
      }
      var st = appsSanitize(appsChunk(home, cap), dock, hidden, origin, 0, cap);
      appsWriteState(st);   // 迁移结果落盘，之后只读 v5
      return st;
    }
    return appsDefaultState();
  }
  function appsWriteState(st) {
    try {
      localStorage.setItem(APPS_KEY, JSON.stringify({
        v: 5,
        home: (st.home || []).map(function (p) { return p.slice(); }),
        dock: st.dock.slice(),
        hidden: st.hidden.slice(),
        origin: st.origin || {},
        pg: Math.max(0, st.pg | 0),
        cap: appsPageCap()
      }));
    } catch (e) {}
  }
  // 收掉空页（至少留 1 屏）并把停留页夹回有效范围
  function appsTrim(st) {
    for (var i = st.home.length - 1; i >= 0; i--) if (!st.home[i].length && st.home.length > 1) st.home.splice(i, 1);
    if (!st.home.length) st.home.push([]);
    st.pg = Math.max(0, Math.min(st.home.length - 1, st.pg | 0));
  }
  // 往某页插入一枚：指定页夹回有效范围；页内超 cap 枚时把多出的向后续页顺延（必要时续新页）
  function appsInsert(st, k, page, idx) {
    if (!st.home.length) st.home.push([]);
    var cap = appsPageCap();
    var p = Math.max(0, Math.min(st.home.length - 1, page | 0));
    var at = (idx == null || idx < 0 || idx > st.home[p].length) ? st.home[p].length : idx;
    st.home[p].splice(at, 0, k);
    var cur = p;
    while (st.home[cur].length > cap) {
      var carry = st.home[cur].pop();
      if (cur + 1 >= st.home.length) st.home.push([]);
      st.home[cur + 1].unshift(carry);
      cur++;
    }
  }
  // 隐藏：从所在段移除、记 origin；Dock 项隐藏则留空槽
  function appsHide(st, k) {
    if (k === 'settings' || st.hidden.indexOf(k) > -1) return false;
    var o = null;
    var di = st.dock.indexOf(k);
    if (di > -1) { o = { zone: 'dock', slot: di }; st.dock[di] = null; }
    else {
      var loc = appsLocate(st, k);
      if (loc) { o = { zone: 'home', page: loc.p, slot: loc.i }; st.home[loc.p].splice(loc.i, 1); appsTrim(st); }
    }
    if (!o) return false;
    st.hidden.push(k); st.origin[k] = o;
    return true;
  }
  // 恢复：优先回 origin（Dock 原槽空则归位、否则找 Dock 空槽）；都不行则回主屏末页末尾（超 cap 续新页）
  function appsShow(st, k) {
    var hi = st.hidden.indexOf(k);
    if (hi < 0) return false;
    st.hidden.splice(hi, 1);
    var o = st.origin[k]; delete st.origin[k];
    if (o && o.zone === 'dock') {
      if (o.slot < st.dock.length && st.dock[o.slot] == null) { st.dock[o.slot] = k; return true; }
      var empty = st.dock.indexOf(null);
      if (empty > -1) { st.dock[empty] = k; return true; }
    }
    if (!st.home.length) st.home.push([]);
    var last = st.home[st.home.length - 1];
    if (last.length >= appsPageCap()) st.home.push([k]); else last.push(k);
    return true;
  }
  function appsResetState() { try { localStorage.removeItem(APPS_KEY); } catch (e) {} }

  // 图标节点工厂：首次 apply 前从 mobile.html 静态 DOM 抓一次完整资源路径（保住 `?v=` 版本戳）
  function appsCaptureSources() {
    [].slice.call(document.querySelectorAll('.home .app, .dockbar > button')).forEach(function (b) {
      var k = appsKeyOf(b), a = APP_BY[k];
      if (!a) return;
      var im = b.querySelector('img');
      if (im && !a.src) a.src = im.getAttribute('src') || a.i;
      var lb = b.querySelector('.lb');
      if (lb && lb.textContent) a.n = lb.textContent;
    });
  }
  function appsHomeNode(a) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'app';
    b.setAttribute('data-' + a.attr, a.v);
    var im = document.createElement('img');
    im.className = 'ic'; im.alt = ''; im.src = a.src || a.i;
    var sp = document.createElement('span');
    sp.className = 'lb'; sp.textContent = a.n;
    b.appendChild(im); b.appendChild(sp);
    return b;
  }
  function appsDockNode(a) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-' + a.attr, a.v);
    var im = document.createElement('img');
    im.alt = a.n; im.src = a.src || a.i;
    b.appendChild(im);
    return b;
  }
  // 主屏分屏（2026-12-18 v4）：.home 内横向分页容器 .home-pages（每页一个 section.home-page > .grid）+ 页码点 .home-dots。
  // 滑动翻页用原生横向滚动 + scroll-snap 吸合；拖动换页由拖拽逻辑调 appsScrollToPage / appsApply(st, page)。
  function appsPageEl() { return document.querySelector('.home .home-pages'); }
  function appsPageW() {
    var p = appsPageEl();
    return (p && p.clientWidth) || window.innerWidth || 1;
  }
  // 当前停留在第几屏（0 起）：按滚动位置就近取整
  function appsScrollPage() {
    var p = appsPageEl();
    if (!p) return 0;
    var n = p.children.length || 1;
    return Math.max(0, Math.min(n - 1, Math.round(p.scrollLeft / appsPageW())));
  }
  function appsScrollToPage(page) {
    var p = appsPageEl();
    if (!p) return;
    var n = p.children.length || 1;
    var left = Math.max(0, Math.min(n - 1, page | 0)) * appsPageW();
    var reduce = false;
    try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduce || !p.scrollTo) { p.scrollLeft = left; return; }
    try { p.scrollTo({ left: left, behavior: 'smooth' }); } catch (e) { p.scrollLeft = left; }
  }
  // 画页码点：只有 1 屏时整体隐去；当前屏的点高亮
  function appsPaintDots(page) {
    var home = document.querySelector('.home');
    if (!home) return;
    var dots = home.querySelector('.home-dots'), p = home.querySelector('.home-pages');
    if (!dots || !p) return;
    var n = p.children.length;
    dots.hidden = n < 2;
    if (dots.children.length !== n) {
      dots.textContent = '';
      for (var i = 0; i < n; i++) dots.appendChild(document.createElement('i'));
    }
    for (var j = 0; j < n; j++) dots.children[j].className = j === page ? 'on' : '';
  }
  // 记住停留页：滑动停下后写入存档 pg（拖拽中由拖拽结束统一写）
  var appsPgTm = 0;
  function appsSavePage(page) {
    clearTimeout(appsPgTm);
    appsPgTm = setTimeout(function () {
      var s = appsReadState();
      if ((s.pg | 0) !== page) { s.pg = page; appsWriteState(s); }
    }, 160);
  }
  // 系统卷（2026-12-25 二期第 2 批）：已卸载的组件不在主屏 / Dock 渲染；只隐藏不改存档，重新安装后回原位
  function svOffKey(k) { var V = window.XZSysVol; return !!(V && V.isOff('mobile', k)); }
  function appsAboutText(st) {
    var n = 0;
    (st.home || []).forEach(function (pg) { pg.forEach(function (k) { if (!svOffKey(k)) n++; }); });
    (st.dock || []).forEach(function (k) { if (k != null && !svOffKey(k)) n++; });
    return n + ' 枚' + (st.home.length > 1 ? ' · ' + st.home.length + ' 页' : '');
  }

  // 按 home 分屏 / dock 两段重建（v4）：隐藏项彻底不渲染 —— 主屏自然挤位、Dock 留空槽 apps-slot。
  // keepPage 指定重建后停在第几屏；不指定则尽量保持原滚动位置（拖拽中以 d.page 为准）。
  // 并同步设置页两组开关格与关于页计数。点击仍走 document 级委托（按 data-* 属性），重建节点不影响分发。
  function appsApply(st, keepPage) {
    st = st || appsReadState();
    var home = document.querySelector('.home'), dock = document.querySelector('.dockbar');
    if (!home || !dock) return;
    if (!home.__rebuild) { appsCaptureSources(); home.__rebuild = true; }
    var pagesEl = home.querySelector('.home-pages');
    var justBuilt = false;
    if (!pagesEl) {
      justBuilt = true;
      home.textContent = '';
      pagesEl = document.createElement('div');
      pagesEl.className = 'home-pages';
      var dots = document.createElement('div');
      dots.className = 'home-dots'; dots.hidden = true; dots.setAttribute('aria-hidden', 'true');
      home.appendChild(pagesEl); home.appendChild(dots);
      pagesEl.addEventListener('scroll', function () {
        if (appsDrag) { appsPaintDots(appsScrollPage()); return; }
        var p = appsScrollPage();
        appsPaintDots(p);
        appsSavePage(p);
      }, { passive: true });
    }
    // 首次建页（刷新/重开）按存档恢复上次停留页；之后重建尽量保持当前滚动位置（拖拽中以 d.page 为准）
    var prevPage = justBuilt ? (st.pg | 0) : Math.round(pagesEl.scrollLeft / appsPageW());
    if (appsDrag && appsDrag.page != null) prevPage = appsDrag.page;
    var wantPage = (typeof keepPage === 'number') ? keepPage : prevPage;
    pagesEl.textContent = '';
    // 主屏：每屏一个独立宫格（隐藏项不在其中 → 自动挤位）；每屏最多 20 枚
    (st.home.length ? st.home : [[]]).forEach(function (list, pi) {
      var sec = document.createElement('section');
      sec.className = 'home-page'; sec.setAttribute('data-hp', pi);
      var grid = document.createElement('div');
      grid.className = 'grid';
      list.forEach(function (k) {
        var a = APP_BY[k]; if (!a || svOffKey(k)) return;
        var node = appsHomeNode(a);
        if (appsDrag && appsDrag.k === k) node.classList.add('apps-src');
        grid.appendChild(node);
      });
      sec.appendChild(grid);
      pagesEl.appendChild(sec);
    });
    dock.textContent = '';
    // Dock：4 槽，有 key 渲染图标、null 渲染空槽（虚线占位、可拖入）
    st.dock.forEach(function (k) {
      if (k == null) {
        var slot = document.createElement('div');
        slot.className = 'apps-slot'; slot.setAttribute('data-appsslot', '1');
        dock.appendChild(slot);
        return;
      }
      var a = APP_BY[k]; if (!a || svOffKey(k)) return;
      var node = appsDockNode(a);
      if (appsDrag && appsDrag.k === k) node.classList.add('apps-src');
      dock.appendChild(node);
    });
    // 设置页两组开关格同步归组：home→主屏组，dock→Dock 组；hidden 项留在原位不动（便于单独恢复）
    var gHome = document.querySelector('#scr-settings .se-apps-grid[data-appsgrp="home"]');
    var gDock = document.querySelector('#scr-settings .se-apps-grid[data-appsgrp="dock"]');
    if (gHome && gDock) {
      st.dock.forEach(function (k) {
        if (k == null) return;
        var b = document.querySelector('#scr-settings .se-app[data-seapp="' + k + '"]');
        if (b) gDock.appendChild(b);
      });
      st.home.forEach(function (pg) {
        pg.forEach(function (k) {
          var b = document.querySelector('#scr-settings .se-app[data-seapp="' + k + '"]');
          if (b) gHome.appendChild(b);
        });
      });
    }
    // 关于页「主屏图标」计数 = 主屏可见数（多屏时附页数）
    var iconsEl = document.querySelector('#scr-settings .se-about-icons');
    if (iconsEl) iconsEl.textContent = appsAboutText(st);
    // 回到目标屏（重建后 scrollLeft 归 0，这里立刻摆正，不做动画）
    var last = Math.max(0, Math.min(st.home.length - 1, wantPage | 0));
    pagesEl.scrollLeft = last * appsPageW();
    appsPaintDots(last);
  }
  /* ---------- 主屏/Dock 图标拖动排序（2026-12-17；v3 2026-12-18 改 iOS 手感；v4 同日增主屏分屏）：
     长按进入编辑抖动；同屏实时挤位重排；跨区（主屏↔Dock）为移入/移出（Dock 空槽可填、图标可拿下），不对调；
     主屏图标拖到左/右屏幕边缘停约 0.6 秒自动翻屏，最末屏右缘停住拖出新一屏；松手落在哪屏就挤进哪屏，空屏自动收回；
     松手即写存档；点空白处退出编辑态。 ---------- */
  var appsEditing = false, appsDrag = null, appsPress = null, appsSuppressClick = false;
  var APPS_EDGE = 30, APPS_DWELL = 600;   // 边缘翻屏感应带（px）与停留时长（ms）

  function appsKeyOf(el) {
    if (!el || !el.getAttribute) return '';
    return el.getAttribute('data-act') || el.getAttribute('data-fxapp') || '';
  }
  function appsIconEl(t) {
    return t && t.closest ? t.closest('.home .app, .dockbar > button') : null;
  }
  // 主屏空白判定：落在 .home 内、但不在任何图标/Dock/可交互控件上（图标间隙、下方空区）
  function appsHomeBlank(t) {
    if (!t || !t.closest) return false;
    var home = document.querySelector('.home');
    if (!home || !home.contains(t)) return false;
    if (t.closest('.app, button, a, input, select, textarea, [data-act], [data-fxapp], [data-setg], [data-seapp], [data-fr], [data-sewall], [data-appsall], .dockbar')) return false;
    return true;
  }
  // 手指命中判定：按图标矩形包含判断（排除正在拖的源图标），比 elementFromPoint 更稳。
  // 含 Dock 空槽（apps-slot）作为可落入目标；隐藏项已不渲染，自然不会被命中。
  function appsIconAt(x, y) {
    var els = [].slice.call(document.querySelectorAll('.home .app, .dockbar > button, .dockbar .apps-slot'));
    for (var i = 0; i < els.length; i++) {
      if (els[i].classList.contains('apps-src')) continue;
      var r = els[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return els[i];
    }
    return null;
  }
  // 落点是否在主屏空白区（Dock 顶部以上、且不在任何图标/空槽上）——用于「Dock 图标拖到主屏空白→移出排最后」
  function appsHomeBlankAt(x, y) {
    var home = document.querySelector('.home'), dock = document.querySelector('.dockbar');
    if (!home) return false;
    var hr = home.getBoundingClientRect();
    var dockTop = dock ? dock.getBoundingClientRect().top : Infinity;
    return x >= hr.left && x <= hr.right && y >= hr.top && y < dockTop;
  }
  // 落点归属：'home' / 'dock'，空槽也是 'dock'
  function appsZoneOf(el) { return el && el.classList.contains('app') ? 'home' : 'dock'; }
  function appsEditTip() {
    var e = document.getElementById('appsEditTip');
    if (!e) {
      e = document.createElement('div');
      e.id = 'appsEditTip'; e.className = 'apps-edit-tip';
      e.textContent = '拖动排序 · 拖到屏幕边缘翻页 · 点空白完成';
      document.body.appendChild(e);
    }
    return e;
  }
  function appsEnterEdit() {
    if (appsEditing) return;
    appsEditing = true;
    document.body.classList.add('apps-editing');
    appsEditTip().classList.add('show');
  }
  function appsExitEdit() {
    if (!appsEditing) return;
    appsEditing = false;
    document.body.classList.remove('apps-editing');
    var tp = document.getElementById('appsEditTip');
    if (tp) tp.classList.remove('show');
  }
  function appsClearDrop() {
    [].slice.call(document.querySelectorAll('.apps-drop')).forEach(function (x) { x.classList.remove('apps-drop'); });
  }
  // 拖拽期提示（主屏编辑态下设置页不可见，不能复用 initSettings 内的局部 toast）
  var appsDragToastEl = null, appsDragToastTm = 0;
  function appsDragToast(msg) {
    if (!appsDragToastEl) {
      appsDragToastEl = document.createElement('div');
      appsDragToastEl.className = 'apps-edit-tip';
      document.body.appendChild(appsDragToastEl);
    }
    appsDragToastEl.style.top = 'calc(54px + env(safe-area-inset-top))';  // 错开编辑提示条，避免两条叠一起
    appsDragToastEl.textContent = msg;
    appsDragToastEl.classList.add('show');
    clearTimeout(appsDragToastTm);
    appsDragToastTm = setTimeout(function () { appsDragToastEl.classList.remove('show'); }, 1900);
  }
  function appsStartDrag(el, x, y) {
    if (appsDrag) return;
    var k = appsKeyOf(el);
    if (!k || !APP_BY[k]) return;
    var r = el.getBoundingClientRect();
    var ghost = el.cloneNode(true);
    ghost.classList.add('apps-ghost');
    ghost.classList.remove('apps-src', 'apps-drop');
    ghost.removeAttribute('style');
    ghost.style.width = r.width + 'px';
    ghost.style.height = r.height + 'px';
    ghost.style.left = r.left + 'px';
    ghost.style.top = r.top + 'px';
    document.body.appendChild(ghost);
    var page = appsScrollPage();
    var st = appsReadState();
    st.pg = page;
    appsDrag = { k: k, ghost: ghost, ox: x - r.left, oy: y - r.top, st: st, changed: false, dropOver: null, page: page, lastX: x, lastY: y, edgeDir: 0, edgeTm: 0 };
    el.classList.add('apps-src');
  }
  // 拖动源所在段：'home' / 'dock'
  function appsSrcZone(st, k) { return st.dock.indexOf(k) > -1 ? 'dock' : 'home'; }
  // 边缘感应方向：1 右缘 / -1 左缘 / 0 不在边缘带
  function appsEdgeDirAt(x) {
    var W = window.innerWidth || 1;
    if (x >= W - APPS_EDGE) return 1;
    if (x <= APPS_EDGE) return -1;
    return 0;
  }
  function appsEdgeStop(d) {
    if (d.edgeTm) { clearTimeout(d.edgeTm); d.edgeTm = 0; }
    d.edgeDir = 0;
  }
  // 拖拽翻屏：dir=1 翻到下一屏（已在末屏则新建一屏并翻过去）；dir=-1 翻回上一屏。返回是否翻成
  function appsDragFlip(d, dir) {
    var st = d.st, cur = d.page | 0, n = st.home.length;
    if (dir === 1) {
      if (cur >= n - 1) {
        if (!st.home[cur].length) return false;   // 末屏已是空屏：不再续空屏
        st.home.push([]);                          // 末屏右缘停住 → 拖出新一屏（iOS 式）
        d.page = cur + 1;
        appsClearDrop(); d.dropOver = null;
        appsApply(st, d.page);
        return true;
      }
      d.page = cur + 1;
    } else {
      if (cur <= 0) return false;
      d.page = cur - 1;
    }
    appsClearDrop(); d.dropOver = null;
    appsScrollToPage(d.page);
    return true;
  }
  // 贴边停留计时：到点翻屏；翻成后若指针仍贴边则继续计时（可连翻 / 连新建）
  function appsEdgeArm(d, dir) {
    d.edgeDir = dir;
    d.edgeTm = setTimeout(function () {
      d.edgeTm = 0;
      if (appsDrag !== d) return;
      if (appsEdgeDirAt(d.lastX) !== dir) { d.edgeDir = 0; return; }
      if (appsDragFlip(d, dir)) {
        if (appsEdgeDirAt(d.lastX) === dir) appsEdgeArm(d, dir); else d.edgeDir = 0;
      } else d.edgeDir = 0;
    }, APPS_DWELL);
  }
  function appsEdgeCheck(d, x) {
    if (appsSrcZone(d.st, d.k) !== 'home') { appsEdgeStop(d); return; }   // 只有主屏图标拖拽才翻屏
    var dir = appsEdgeDirAt(x);
    if (!dir) { appsEdgeStop(d); return; }
    if (d.edgeDir === dir && d.edgeTm) return;
    appsEdgeStop(d);
    appsEdgeArm(d, dir);
  }
  function appsDragMove(x, y) {
    var d = appsDrag;
    if (!d) return;
    d.lastX = x; d.lastY = y;
    d.ghost.style.transform = 'translate(' + (x - d.ox - parseFloat(d.ghost.style.left)) + 'px,' + (y - d.oy - parseFloat(d.ghost.style.top)) + 'px)';
    var over = appsIconAt(x, y);
    if (over && over.classList.contains('apps-ghost')) over = null;
    var zone = over ? appsZoneOf(over) : '';
    // 主屏图标只认当前停留屏上的（平滑翻屏途中邻屏图标可能半露在视口，避免误判落点）
    if (over && zone === 'home') {
      var tl0 = appsLocate(d.st, appsKeyOf(over));
      if (!tl0 || tl0.p !== d.page) { over = null; zone = ''; }
    }
    if (!over) { appsClearDrop(); d.dropOver = null; appsEdgeCheck(d, x); return; }
    var srcZone = appsSrcZone(d.st, d.k);
    if (zone === srcZone) {
      if (zone === 'home') {
        var tk = appsKeyOf(over);
        var sloc = appsLocate(d.st, d.k), tloc = appsLocate(d.st, tk);
        if (sloc && tloc && tloc.p === sloc.p) {
          // 同屏：实时挤位重排
          appsClearDrop(); d.dropOver = null;
          if (sloc.i !== tloc.i) {
            var pg = d.st.home[sloc.p];
            pg.splice(sloc.i, 1); pg.splice(tloc.i, 0, d.k);
            d.changed = true; appsApply(d.st, d.page);
          }
        } else if (sloc && tloc) {
          // 跨屏：只高亮落点，松手时移入目标屏对应位置
          if (d.dropOver !== over) { appsClearDrop(); over.classList.add('apps-drop'); d.dropOver = over; }
        }
      } else {
        // Dock 内：只在两个非空槽之间换位（空槽留给跨段移入）
        appsClearDrop(); d.dropOver = null;
        var k2 = appsKeyOf(over);
        var di = d.st.dock.indexOf(d.k), ti = k2 ? d.st.dock.indexOf(k2) : -1;
        if (di > -1 && ti > -1 && di !== ti) {
          d.st.dock[di] = k2; d.st.dock[ti] = d.k;
          d.changed = true; appsApply(d.st, d.page);
        }
      }
    } else {
      // 跨段：只高亮目标，松手时执行移入/移出，避免中间态抖动
      if (zone === 'dock') {
        var kslot = appsKeyOf(over);
        if (kslot && d.st.dock.indexOf(kslot) > -1) { appsClearDrop(); d.dropOver = null; appsEdgeCheck(d, x); return; } // 满槽不可落入
      }
      if (d.dropOver !== over) { appsClearDrop(); over.classList.add('apps-drop'); d.dropOver = over; }
    }
    appsEdgeCheck(d, x);
  }
  function appsEndDrag(x, y) {
    var d = appsDrag;
    if (!d) return;
    appsDrag = null;
    appsEdgeStop(d);
    appsClearDrop();
    if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
    var curPage = Math.max(0, Math.min(d.st.home.length - 1, d.page | 0));
    if (x != null && y != null) {
      var over = appsIconAt(x, y);
      if (over && over.classList.contains('apps-ghost')) over = null;
      var srcZone = appsSrcZone(d.st, d.k);
      // 主屏落点只认当前停留屏（平滑翻屏收尾时邻屏图标可能半露在视口）
      if (over && appsZoneOf(over) === 'home') {
        var tlChk = appsLocate(d.st, appsKeyOf(over));
        if (!tlChk || tlChk.p !== curPage) over = null;
      }
      if (over) {
        var zone = appsZoneOf(over);
        if (zone !== srcZone) {
          if (srcZone === 'home' && zone === 'dock') {
            // 主屏 → Dock：仅空槽可移入（满槽需先移出一个）
            var kslot = appsKeyOf(over);
            if (!kslot || d.st.dock.indexOf(kslot) < 0) {
              var empty = [].slice.call(document.querySelectorAll('.dockbar > *')).indexOf(over);
              var sloc0 = appsLocate(d.st, d.k);
              if (sloc0 && empty > -1) {
                d.st.home[sloc0.p].splice(sloc0.i, 1);
                d.st.dock[empty] = d.k;
                d.changed = true;
              }
            } else {
              appsDragToast('Dock 已满，请先移出一个图标');
            }
          } else if (srcZone === 'dock' && zone === 'home') {
            // Dock → 主屏：移出并挤到目标图标位置（Dock 留空槽）
            var di = d.st.dock.indexOf(d.k);
            var tl = appsLocate(d.st, appsKeyOf(over));
            if (di > -1) {
              d.st.dock[di] = null;
              if (tl) appsInsert(d.st, d.k, tl.p, tl.i); else appsInsert(d.st, d.k, curPage, null);
              d.changed = true;
            }
          }
        } else if (srcZone === 'home' && zone === 'home') {
          // 同在主屏但跨屏（翻到另一屏后落在其图标上）：从原屏移出、挤到目标位置
          var sk = appsLocate(d.st, d.k), tk = appsLocate(d.st, appsKeyOf(over));
          if (sk && tk && sk.p !== tk.p) {
            d.st.home[sk.p].splice(sk.i, 1);
            appsInsert(d.st, d.k, tk.p, tk.i);
            d.changed = true;
          }
        }
        // 同区同位位移（同屏挤位 / Dock 内换位）已在 appsDragMove 实时完成并记入 d.changed
      } else {
        if (srcZone === 'dock' && appsHomeBlankAt(x, y)) {
          // Dock → 主屏空白：移出到当前屏末尾
          var di2 = d.st.dock.indexOf(d.k);
          if (di2 > -1) {
            d.st.dock[di2] = null;
            appsInsert(d.st, d.k, curPage, null);
            d.changed = true;
          }
        } else if (srcZone === 'home') {
          // 主屏图标落在当前屏空白（可能已翻到别屏）：从原屏移出、排到当前屏末尾
          var sl2 = appsLocate(d.st, d.k);
          if (sl2 && sl2.p !== curPage) {
            d.st.home[sl2.p].splice(sl2.i, 1);
            appsInsert(d.st, d.k, curPage, null);
            d.changed = true;
          }
        }
      }
    }
    appsTrim(d.st);
    // 停留页落在图标最终所在屏（拖到 Dock 则留在当前翻到的屏）
    var fl = appsLocate(d.st, d.k);
    d.st.pg = fl ? fl.p : Math.max(0, Math.min(d.st.home.length - 1, curPage));
    appsWriteState(d.st);
    appsApply(d.st, d.st.pg);
  }
  function appsBindDnD() {
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var el = appsIconEl(e.target);
      if (!el) {
        // 主屏空白处长按 → 进入编辑态（整理图标），但不起拖；滚动/其它控件不拦截
        if (appsEditing) return;
        if (appsPress) { clearTimeout(appsPress.timer); appsPress = null; }
        if (appsHomeBlank(e.target)) {
          appsPress = {
            blank: true, x: e.clientX, y: e.clientY,
            timer: setTimeout(function () {
              var p = appsPress; appsPress = null;
              if (!p) return;
              appsEnterEdit();
              appsSuppressClick = true;   // 抬手后的 click 不触发空白退出
            }, 450)
          };
        }
        return;
      }
      if (appsEditing) { e.preventDefault(); appsStartDrag(el, e.clientX, e.clientY); return; }
      if (appsPress) { clearTimeout(appsPress.timer); appsPress = null; }
      appsPress = {
        el: el, x: e.clientX, y: e.clientY,
        timer: setTimeout(function () {
          var p = appsPress; appsPress = null;
          if (!p) return;
          appsEnterEdit();
          appsSuppressClick = true;   // 长按抬手后的 click 不再打开 App
          appsStartDrag(p.el, p.x, p.y);
        }, 450)
      };
    }, { passive: false });
    document.addEventListener('pointermove', function (e) {
      if (appsDrag) { e.preventDefault(); appsDragMove(e.clientX, e.clientY); return; }
      if (appsPress) {
        var dx = e.clientX - appsPress.x, dy = e.clientY - appsPress.y;
        if (dx * dx + dy * dy > 100) { clearTimeout(appsPress.timer); appsPress = null; }
      }
    }, { passive: false });
    document.addEventListener('pointerup', function (e) {
      if (appsDrag) { appsEndDrag(e.clientX, e.clientY); appsSuppressClick = true; setTimeout(function () { appsSuppressClick = false; }, 400); return; }
      if (appsPress) { clearTimeout(appsPress.timer); appsPress = null; }
    }, true);
    document.addEventListener('pointercancel', function () {
      if (appsPress) { clearTimeout(appsPress.timer); appsPress = null; }
      if (appsDrag) appsEndDrag(null, null);
    }, true);
    document.addEventListener('contextmenu', function (e) {
      if (appsEditing || appsIconEl(e.target)) e.preventDefault();
    });
    document.addEventListener('dragstart', function (e) {
      if (appsEditing || appsIconEl(e.target)) e.preventDefault();
    });
    // 编辑态：点图标不打开 App、点空白退出编辑；长按/拖拽抬手后的那次 click 也拦掉。
    // 放行：点 Dock 的「设置」图标 / 设置页内部控件 —— 先退出编辑态再让事件正常分发，
    // 否则拖完图标停在编辑态时，设置页里的「恢复默认设置」等按钮会被无差别吞掉。
    document.addEventListener('click', function (e) {
      if (appsSuppressClick) { appsSuppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
      if (!appsEditing) return;
      var setIcon = e.target.closest && e.target.closest('.dockbar [data-act="settings"]');
      var inSettings = e.target.closest && e.target.closest('#scr-settings');
      if (setIcon || inSettings) { appsExitEdit(); return; }
      e.preventDefault(); e.stopPropagation();
      if (!appsIconEl(e.target)) appsExitEdit();
    }, true);
  }

  // 视口容量看守（v5）：换机型 / 旋转 / 折叠屏展开等令实算容量变化时，按新容量重排并重绘（顺序不变）。
  // 尚无存档时不动作（首次落盘的默认排布本就按当前容量算）。
  var appsCapTm = 0;
  function appsSyncCap() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(APPS_KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw || !raw.v) return;
    var cap = appsPageCap();
    if (raw.v === 5 && (raw.cap | 0) === cap) return;
    if (raw.v !== 5 && raw.v !== 4 && raw.v !== 3 && !raw.order && !Array.isArray(raw)) return;
    var st = appsReadState();   // 内部已按新容量重切并写回
    if (!appsDrag) appsApply(st);
  }
  window.addEventListener('resize', function () { clearTimeout(appsCapTm); appsCapTm = setTimeout(appsSyncCap, 260); });
  window.addEventListener('orientationchange', function () { clearTimeout(appsCapTm); appsCapTm = setTimeout(appsSyncCap, 320); });

  // 供仿 Safari 读取：打开时是否只给一张空白新标签页
  function stFxBlank() { return !!stRead().fxBlank; }
  function stWallName(id) {
    for (var i = 0; i < ST_WALLS.length; i++) if (ST_WALLS[i][0] === id) return ST_WALLS[i][1];
    return id === 'custom' ? '相册照片' : '澄蓝';
  }
  // 把当前选择的壁纸挂到 <html>：内置款只切 data-ios-wall（渐变在 CSS 里）；自选照片额外写内联 --ios-wall
  function stPaintWall() {
    var s = stRead(), d = document.documentElement;
    if (s.wall === 'custom' && stUrl) {
      d.setAttribute('data-ios-wall', 'custom');
      d.style.setProperty('--ios-wall', 'url("' + stUrl + '") center / cover no-repeat');
    } else if (s.wall === 'custom') {
      d.setAttribute('data-ios-wall', 'aunger');   // 照片还没读出来：先显示默认款，读完再挂上
      d.style.removeProperty('--ios-wall');
    } else {
      d.setAttribute('data-ios-wall', s.wall);
      d.style.removeProperty('--ios-wall');
    }
    // 主题色跟随壁纸：映射表由 mobile.html 首帧脚本注入；custom 图未读出时先按极光上色
    try {
      var m = document.querySelector('meta[name="theme-color"]');
      var th = window.XZWallTheme || {};
      var wid = (s.wall === 'custom' && !stUrl) ? 'aunger' : s.wall;
      if (m && th[wid]) m.setAttribute('content', th[wid]);
    } catch (e) {}
    stApplyTheme();
  }
  // auto 档跟随系统深浅变化（与首帧脚本、stApplyTheme 共用同一计算）
  if (window.matchMedia) {
    var stMq = window.matchMedia('(prefers-color-scheme: dark)');
    if (stMq.addEventListener) stMq.addEventListener('change', function () { if (stRead().theme === 'auto') stApplyTheme(); });
  }
  function stSetBlob(blob) {
    if (stUrl) { try { URL.revokeObjectURL(stUrl); } catch (e) {} stUrl = ''; }
    stBlob = blob || null;
    if (stBlob) stUrl = URL.createObjectURL(stBlob);
    stPaintWall();
  }
  function stIdb(mode, fn) {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('no-idb')); return; }
      var r = indexedDB.open('xz-wall-ios', 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('wall')) r.result.createObjectStore('wall'); };
      r.onsuccess = function () {
        var db = r.result, t;
        try { t = db.transaction('wall', mode); } catch (e) { reject(e); return; }
        var req = fn(t.objectStore('wall'));
        t.oncomplete = function () { try { db.close(); } catch (e) {} resolve(req ? req.result : undefined); };
        t.onerror = function () { try { db.close(); } catch (e) {} reject(t.error || new Error('tx')); };
        t.onabort = function () { try { db.close(); } catch (e) {} reject(t.error || new Error('abort')); };
      };
      r.onerror = function () { reject(r.error || new Error('idb')); };
    });
  }
  // 选图 → 压缩成可存的小 Blob（同桌面 os/wallpaper.js：长边 ≤ 2560、WebP q=0.85，小图 GIF 原样保留动画）
  function stPrepare(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || '')) { reject(new Error('notimage')); return; }
      if (file.size > 40 * 1024 * 1024) { reject(new Error('toobig')); return; }
      var MAX = 2560, KEEP = 700 * 1024;
      var srcUrl = URL.createObjectURL(file), done = false;
      function finish(img, w, h) {
        if (done) return; done = true;
        if (!w || !h) { URL.revokeObjectURL(srcUrl); reject(new Error('decode')); return; }
        if (file.size <= KEEP && Math.max(w, h) <= MAX && /^image\/(jpeg|webp|gif)$/.test(file.type)) {
          URL.revokeObjectURL(srcUrl);
          resolve({ blob: file, origSize: file.size, size: file.size, compressed: false });
          return;
        }
        var scale = Math.min(1, MAX / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
        var c = document.createElement('canvas');
        c.width = cw; c.height = ch;
        var cx = c.getContext('2d');
        if (cx.imageSmoothingQuality) cx.imageSmoothingQuality = 'high';
        try { cx.drawImage(img, 0, 0, cw, ch); } catch (e) { URL.revokeObjectURL(srcUrl); reject(new Error('draw')); return; }
        c.toBlob(function (blob) {
          URL.revokeObjectURL(srcUrl);
          if (!blob) { reject(new Error('encode')); return; }
          resolve({ blob: blob, origSize: file.size, size: blob.size, compressed: true });
        }, 'image/webp', 0.85);
      }
      function viaImg() {
        var img = new Image();
        img.onload = function () { finish(img, img.naturalWidth, img.naturalHeight); };
        img.onerror = function () { if (!done) { done = true; URL.revokeObjectURL(srcUrl); reject(new Error('decode')); } };
        img.src = srcUrl;
      }
      if (window.createImageBitmap) {
        createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bmp) {
          finish(bmp, bmp.width, bmp.height);
          if (bmp.close) setTimeout(function () { try { bmp.close(); } catch (e) {} }, 1200);
        }).catch(viaImg);
      } else viaImg();
    });
  }
  function stPut(blob) {
    return stIdb('readwrite', function (s) { return s.put(blob, 'custom'); }).then(function () { stSetBlob(blob); });
  }
  function stRemove() {
    stSetBlob(null);
    return stIdb('readwrite', function (s) { return s.delete('custom'); }).catch(function () {});
  }
  function stBootImg() {
    var s = stRead();
    if (s.wall !== 'custom') { stBooted = true; stPaintWall(); return; }
    stIdb('readonly', function (o) { return o.get('custom'); }).then(function (b) {
      stBooted = true;
      if (b && b.size) { stSetBlob(b); stUI(); return; }
      var c = stRead(); if (c.wall === 'custom') { c.wall = 'aunger'; stWrite(c); }
      stPaintWall(); stUI();
    }).catch(function () {
      stBooted = true;
      var c = stRead(); if (c.wall === 'custom') { c.wall = 'aunger'; stWrite(c); }
      stPaintWall(); stUI();
    });
  }

  function settingsScr() {
    var walls = ST_WALLS.map(function (w) {
      return '<button type="button" class="se-wall" data-sewall="' + w[0] + '" aria-pressed="false">' +
        '<span class="se-wthumb" data-sew="' + w[0] + '"></span><span class="se-wname">' + w[1] + '</span></button>';
    }).join('');
    var sq = '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>';
    return '<div class="scr se" id="scr-settings">' + nav('主屏', '设置') +
      '<div class="scr-body se-body">' +
        // 顶部导航栏已有居中标题「设置」，正文不再重复大标题（圣上 2026-12-17 反馈）
        '<p class="se-sec">外观</p>' +
        '<section class="se-card se-look">' +
          '<div class="se-row">' +
            '<div class="se-row-txt"><b>外观模式</b><small>自动跟随系统深色或深色壁纸；手动选深色、浅色时优先于系统与壁纸。</small></div>' +
          '</div>' +
          '<div class="se-mode" role="group" aria-label="外观模式">' +
            '<button type="button" class="se-mode-btn" data-setheme="dark">深色</button>' +
            '<button type="button" class="se-mode-btn" data-setheme="light">浅色</button>' +
            '<button type="button" class="se-mode-btn" data-setheme="auto">自动</button>' +
          '</div>' +
        '</section>' +
        '<p class="se-sec">一键清爽</p>' +
        '<section class="se-card se-fresh">' +
          '<div class="se-row">' +
            '<div class="se-row-txt"><b>一键清爽模式</b><small>默认开启：隐藏通讯录，并关闭 Safari 默认站点（新开为空白标签）；文件 App 是 OS磁盘 入口，始终保留。只拨这两项，不碰壁纸等其他设置，之后你仍可单独调整任意图标。</small></div>' +
            '<button type="button" class="se-tg" role="switch" aria-checked="false" aria-label="一键清爽模式" data-fr></button>' +
          '</div>' +
        '</section>' +
        '<p class="se-sec">离线缓存</p>' +
        '<section class="se-card">' +
          '<div class="se-row">' +
            '<div class="se-row-txt"><b>离线缓存</b><small>提前把本站存到本机，断网也能打开；可一键或按需下载、清理，不影响正常上网</small></div>' +
            '<button type="button" class="se-btn" data-offline-open>打开</button>' +
          '</div>' +
        '</section>' +
        '<p class="se-sec">我的名片</p>' +
        '<section class="se-card se-mecard">' +
          '<div class="se-row se-merow">' +
            '<img class="se-meav" data-meav src="os/avatars/aunger.jpg?v=20261210-2" alt="头像预览" />' +
            '<div class="se-row-txt"><b>我的头像</b><small>换了它，锁屏、通讯录本人条目与我的名片一起换；只存本机、不上传</small></div>' +
          '</div>' +
          '<div class="se-meacts">' +
            '<button type="button" class="se-btn" data-meavchg>更换头像</button>' +
            '<button type="button" class="se-btn se-btn-danger" data-meavrm>恢复默认</button>' +
          '</div>' +
          '<label class="se-melab" for="se-meen-inp">锁屏显示名（英文名）</label>' +
          '<div class="se-meinrow">' +
            '<input type="text" id="se-meen-inp" class="se-meinp" data-meen maxlength="24" placeholder="Aunger（留空回退 Aunger OS）" autocomplete="off" />' +
            '<button type="button" class="se-btn se-mesave" data-mesave disabled>保存</button>' +
          '</div>' +
          '<p class="se-mesub">锁屏显示为「英文名 OS」，如 Jesen → Jesen OS；留空回退 Aunger OS。改名后全站品牌文案（系统关于、终端提示符等）一起跟着变；姓名、头衔、简介等到通讯录里改。</p>' +
          '<input type="file" class="se-mefile" accept="image/*" tabindex="-1" aria-hidden="true" hidden />' +
        '</section>' +
        '<p class="se-sec">壁纸</p>' +
        '<section class="se-card">' +
          '<div class="se-prevs" aria-hidden="true">' +
            '<div class="se-prev se-prev-lock"><div class="se-pvl"><span class="se-pv-date"></span><b class="se-pv-time">--:--</b></div><span class="se-pvc">锁屏</span></div>' +
            '<div class="se-prev se-prev-home"><div class="se-pvh">' + sq + '</div><div class="se-pvd"><i></i><i></i><i></i><i></i></div><span class="se-pvc">主屏</span></div>' +
          '</div>' +
          '<p class="se-wtip">点选即可同时用于锁屏与主屏，自动保存在本机</p>' +
          '<div class="se-walls">' + walls +
            '<button type="button" class="se-wall se-wall-cus" data-sewall="custom" aria-pressed="false">' +
              '<span class="se-wthumb" data-sew="custom">' + ST_PHOTO_SVG + '</span><span class="se-wname">相册</span></button>' +
          '</div>' +
          '<div class="se-cus" hidden>' +
            '<p class="se-cus-info"></p>' +
            '<div class="se-cus-acts">' +
              '<button type="button" class="se-btn" data-secus="chg">更换照片</button>' +
              '<button type="button" class="se-btn se-btn-danger" data-secus="rm">移除照片</button>' +
            '</div>' +
          '</div>' +
          '<input type="file" class="se-file" accept="image/*" tabindex="-1" aria-hidden="true" hidden />' +
        '</section>' +

        '<p class="se-sec">Safari 浏览器</p>' +
        '<section class="se-card">' +
          '<div class="se-row">' +
            '<div class="se-row-txt"><b>关闭默认站点</b><small>开启后，打开 Safari 只显示一张空白新标签页，不预置 Claude Fable、Claude Design 两个案例固定标签；关闭则预置这两枚固定标签，启动仍停在空白新标签页。起始页的收藏仍可点开，只影响之后重新打开的 Safari。</small></div>' +
            '<button type="button" class="se-tg" role="switch" aria-checked="false" aria-label="关闭默认站点" data-setg="fxBlank"></button>' +
          '</div>' +
        '</section>' +

        '<p class="se-sec">锁屏天气</p>' +
        '<section class="se-card se-wx">' +
          '<div class="se-row">' +
            '<div class="se-row-txt"><b>显示天气</b><small>默认关闭，打开后锁屏时钟下方显示天气胶囊，点按可刷新。数据来自 open-meteo，失败时用上次缓存。</small></div>' +
            '<button type="button" class="se-tg" role="switch" aria-checked="false" aria-label="显示锁屏天气" data-setg="wxOn"></button>' +
          '</div>' +
          '<p class="se-wx-hint">定位或搜索城市</p>' +
          '<div class="se-wx-tools">' +
            '<button type="button" class="se-btn se-wx-loc" data-wxloc>⌖ 获取当前位置</button>' +
            '<div class="se-wx-search">' +
              '<input type="search" class="se-wx-input" data-wxinput placeholder="输入城市名，如 杭州" autocomplete="off" />' +
              '<div class="se-wx-res" data-wxres hidden></div>' +
            '</div>' +
          '</div>' +
          '<p class="se-wx-hint">常用城市</p>' +
          '<div class="se-wx-cities">' + WX_CITIES.map(function (c) {
            return '<button type="button" class="se-wx-city" data-sewx="' + c.id + '">' + c.name + '</button>';
          }).join('') + '</div>' +
          '<div class="se-wx-current" data-wxcurrent></div>' +
        '</section>' +

        '<p class="se-sec">主屏与 Dock 图标</p>' +
        '<section class="se-card se-apps">' +
          '<div class="se-apps-top">' +
            '<div class="se-row-txt"><b>显示哪些图标</b><small>关掉的图标会从主屏或 Dock 隐藏；「设置」固定显示，避免无法回来修改。全部只存本机。</small></div>' +
            '<span class="se-apps-num" data-appsnum>33 / 33</span>' +
          '</div>' +
          '<p class="se-wx-hint">主屏</p>' +
          '<div class="se-apps-grid" data-appsgrp="home">' + APP_MANIFEST.filter(function (a) { return a.g === 'grid'; }).map(function (a) {
            return '<button type="button" class="se-app" data-seapp="' + a.k + '" aria-pressed="true">' +
              '<span class="se-app-ic"><img src="' + a.i + '" alt="" /></span>' +
              '<span class="se-app-n">' + a.n + '</span>' +
              (a.lock ? '<span class="se-app-lock" title="固定显示">🔒</span>' : '<span class="se-app-tg"></span>') +
            '</button>';
          }).join('') + '</div>' +
          '<p class="se-wx-hint">Dock</p>' +
          '<div class="se-apps-grid" data-appsgrp="dock">' + APP_MANIFEST.filter(function (a) { return a.g === 'dock'; }).map(function (a) {
            return '<button type="button" class="se-app" data-seapp="' + a.k + '" aria-pressed="true">' +
              '<span class="se-app-ic"><img src="' + a.i + '" alt="" /></span>' +
              '<span class="se-app-n">' + a.n + '</span>' +
              (a.lock ? '<span class="se-app-lock" title="固定显示">🔒</span>' : '<span class="se-app-tg"></span>') +
            '</button>';
          }).join('') + '</div>' +
          '<div class="se-apps-acts"><button type="button" class="se-btn" data-appsall>显示全部图标</button></div>' +
        '</section>' +

        '<p class="se-sec">系统卷</p>' +
        '<section class="se-card se-sv">' +
          '<div class="se-row">' +
            '<div class="se-row-txt"><b>系统组件</b><small>只读的系统卷：系统保护白名单里的核心组件不可卸载；其余组件可卸载——只从主屏与 Dock 隐藏，不删数据，可随时重新安装。</small></div>' +
          '</div>' +
          '<p class="se-wx-hint" data-svsum>正在读取系统卷…</p>' +
          '<div class="se-sv-list" data-svlist></div>' +
          '<div class="se-apps-acts"><button type="button" class="se-btn" data-svrestore>一键还原</button></div>' +
        '</section>' +

        '<p class="se-sec">关于</p>' +
        '<section class="se-card se-about">' +
          '<div class="se-arow"><span>系统</span><b><span data-brand-os>Aunger OS</span> · 手机版</b></div>' +
          '<div class="se-arow"><span>主屏图标</span><b class="se-about-icons">29 枚</b></div>' +
          '<div class="se-arow"><span>内置小游戏</span><b>21 个</b></div>' +
          '<div class="se-arow"><span>资源版本</span><b>' + ST_VER + '</b></div>' +
        '</section>' +
        '<p class="se-note">所有设置只保存在当前浏览器的本地存储里，自选照片存在本机 IndexedDB，不上传、不占站点流量；刷新或重新打开都会保持，清除站点数据、无痕模式或换设备时恢复默认。</p>' +
        '<button type="button" class="se-reset">恢复默认设置</button>' +
        '<div class="se-gh">' +
          '<a class="se-gh-ico" href="https://github.com/aunger01/AungerOS" target="_blank" rel="noopener noreferrer" aria-label="在 GitHub 查看源码" title="在 GitHub 查看源码">' + ST_GH_SVG + '</a>' +
          '<span data-brand-copy>© 2026 Aunger OS. All Rights Reserved.</span>' +
        '</div>' +
      '</div>' +
      '<div class="se-toast" role="status" aria-live="polite"></div>' +
    '</div>';
  }

  // 把存档状态刷到设置界面上（切壁纸、加/删照片、切开关后都调它）
  function stUI() {
    var el = document.getElementById('scr-settings');
    if (!el || !el.__seInited) return;
    var s = stRead();
    [].slice.call(el.querySelectorAll('[data-sewall]')).forEach(function (b) {
      var id = b.getAttribute('data-sewall');
      var on = s.wall === id && (id !== 'custom' || !!stBlob);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var cusTh = el.querySelector('.se-wthumb[data-sew="custom"]');
    if (cusTh) {
      cusTh.classList.toggle('has', !!stUrl);
      cusTh.style.backgroundImage = stUrl ? 'url("' + stUrl + '")' : '';
    }
    var box = el.querySelector('.se-cus');
    if (box) box.hidden = !(!!stBlob && s.wall === 'custom');
    var info = el.querySelector('.se-cus-info');
    if (info && stBlob) info.textContent = '当前自选照片约 ' + Math.max(1, Math.round(stBlob.size / 1024)) + ' KB，仅保存在本机浏览器，不上传、不占站点流量。';
    [].slice.call(el.querySelectorAll('[data-setheme]')).forEach(function (b) {
      var on = b.getAttribute('data-setheme') === s.theme;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    [].slice.call(el.querySelectorAll('.se-tg')).forEach(function (b) {
      var key = b.getAttribute('data-setg');
      var on = key === 'wxOn' ? wxRead().on : !!s[key];
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    // 清爽开关独立状态
    var frBtn = el.querySelector('[data-fr]');
    if (frBtn) {
      var fr = frOn();
      frBtn.classList.toggle('on', fr);
      frBtn.setAttribute('aria-checked', fr ? 'true' : 'false');
    }
    var wxCfg = wxRead();
    [].slice.call(el.querySelectorAll('[data-sewx]')).forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-sewx') === wxCfg.city.id);
    });
    var cur = el.querySelector('[data-wxcurrent]');
    if (cur) cur.textContent = '当前城市：' + wxCfg.city.name + (wxCfg.city.id === 'loc' ? '（定位）' : '');
    var appSt = appsReadState();
    [].slice.call(el.querySelectorAll('[data-seapp]')).forEach(function (b) {
      var k = b.getAttribute('data-seapp');
      var on = k === 'settings' || appSt.hidden.indexOf(k) < 0;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('svoff', svOffKey(k));
    });
    var an = el.querySelector('[data-appsnum]');
    if (an) an.textContent = (APP_KEYS.length - appSt.hidden.length) + ' / ' + APP_KEYS.length;
    // 系统卷清单（每次 stUI 重绘；按钮点击走 el 上的委托）
    var svBox = el.querySelector('[data-svlist]');
    if (svBox) {
      var VS = window.XZSysVol;
      svBox.innerHTML = VS ? VS.list('mobile').map(function (it) {
        var act = it.prot
          ? '<span class="se-sv-lock">系统保护</span>'
          : (it.off
            ? '<button type="button" class="se-btn se-sv-btn" data-svinstall="' + attr(it.key) + '">重新安装</button>'
            : '<button type="button" class="se-btn se-sv-btn se-sv-del" data-svuninstall="' + attr(it.key) + '">卸载</button>');
        return '<div class="se-sv-row' + (it.prot ? ' prot' : '') + (it.off ? ' off' : '') + '" data-svrow="' + attr(it.key) + '">' +
          '<span class="se-sv-t"><b>' + esc(it.name) + '</b><small>' + esc(it.catName) + (it.off ? ' · 已卸载' : '') + '</small></span>' + act + '</div>';
      }).join('') : '<p class="se-sv-empty">系统卷模块尚未就绪，请刷新页面重试</p>';
      var ss = VS ? VS.stats('mobile') : null;
      var sum = el.querySelector('[data-svsum]');
      if (sum) sum.textContent = ss
        ? ('共 ' + ss.total + ' 个 · 系统保护 ' + ss.prot + ' · 可卸载 ' + ss.removable + ' · 已卸载 ' + ss.off)
        : '系统卷模块尚未就绪';
    }
    // 我的名片（头像 + 英文名）：与 os/contacts.js 的 XZContacts 同步
    if (window.XZContacts) {
      var XCm = window.XZContacts, mm = XCm.me();
      var mav = el.querySelector('[data-meav]');
      if (mav) { var mvs = XCm.avatar('me'); if (mav.getAttribute('src') !== mvs) mav.src = mvs; }
      var mrm = el.querySelector('[data-meavrm]');
      if (mrm) mrm.disabled = !XCm.hasCustom('me');
      var men = el.querySelector('[data-meen]');
      if (men && document.activeElement !== men) men.value = mm.en;
      var mesv = el.querySelector('[data-mesave]');
      if (mesv && men) mesv.disabled = tEnNorm(men.value) === (mm.en || '');
    }
  }
  // 英文名规范化：压缩空白、去首尾（设置保存按钮与同步共用）
  function tEnNorm(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }

  function initSettings() {
    var el = document.getElementById('scr-settings');
    if (!el || el.__seInited) return;
    el.__seInited = true;

    var toastEl = el.querySelector('.se-toast'), toastTm = 0;
    function toast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastTm);
      toastTm = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
    }
    var iconsEl = el.querySelector('.se-about-icons');
    if (iconsEl) iconsEl.textContent = appsAboutText(appsReadState());

    // 预览里的时间与锁屏一致（24 小时制 + 日期星期）
    function tickPrev() {
      var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
      var wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
      var t = el.querySelector('.se-pv-time'), dt = el.querySelector('.se-pv-date');
      if (t) t.textContent = p(d.getHours()) + ':' + p(d.getMinutes());
      if (dt) dt.textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + wd;
    }
    tickPrev();
    setInterval(tickPrev, 15000);

    var fileInput = el.querySelector('.se-file');
    function pick() {
      if (!fileInput) return;
      try { fileInput.value = ''; fileInput.click(); } catch (e) {}
    }
    function sel(id) {
      if (id === 'custom' && !stBlob) { pick(); return; }   // 还没选过照片：直接开相册
      var s = stRead();
      s.wall = id;
      stWrite(s);
      stPaintWall();
      stUI();
      toast('已设为「' + stWallName(id) + '」');
    }
    el.addEventListener('click', function (e) {
      var b;
      // 一键清爽：一次性把五枚图标与 Safari 默认站点拨到目标态，不锁定，用户仍可单独调整
      if (e.target.closest('[data-fr]')) {
        var on = !frOn();
        var ast = appsReadState();
        FR_TARGETS.forEach(function (k) { if (on) appsHide(ast, k); else appsShow(ast, k); });
        appsWriteState(ast);
        appsApply();
        var cs = stRead();
        if (!!cs.fxBlank !== on) fxResetPending = true;   // 默认站点档位变了，下次打开 Safari 按新设置重建
        cs.fxBlank = on;
        stWrite(cs);
        frSet(on);
        stUI();
        toast(on ? '已开启清爽模式' : '已关闭清爽模式');
        return;
      }
      if ((b = e.target.closest('[data-setheme]'))) {
        var mode = b.getAttribute('data-setheme');
        var cs = stRead();
        cs.theme = mode;
        stWrite(cs);
        var eff = stApplyTheme();
        stUI();
        toast('外观已切到「' + (mode === 'auto' ? '自动' : mode === 'dark' ? '深色' : '浅色') + '」' + (mode === 'auto' ? '（当前' + (eff === 'dark' ? '深色' : '浅色') + '）' : ''));
        return;
      }
      if ((b = e.target.closest('[data-sewall]'))) { sel(b.getAttribute('data-sewall')); return; }
      if (e.target.closest('[data-secus="chg"]')) { pick(); return; }
      if (e.target.closest('[data-secus="rm"]')) {
        stRemove().then(function () {
          var s = stRead();
          if (s.wall === 'custom') { s.wall = 'aunger'; stWrite(s); }
          stPaintWall(); stUI(); toast('已移除自选照片');
        });
        return;
      }
      if ((b = e.target.closest('[data-setg]'))) {
        var key = b.getAttribute('data-setg');
        if (key === 'wxOn') {
          var wc = wxRead(); wc.on = !wc.on; wxWrite(wc);
          stUI();
          window.dispatchEvent(new CustomEvent('xzwxchange'));
          toast(wc.on ? '已开启锁屏天气' : '已关闭锁屏天气');
          return;
        }
        var cur = stRead();
        var nv = !cur[key];
        cur[key] = nv;
        stWrite(cur);
        fxResetPending = true;   // 下次打开 Safari 时按新设置重建标签
        stUI();
        toast(nv ? '已开启，下次打开 Safari 生效' : '已关闭，下次打开 Safari 恢复默认站点');
        return;
      }
      if ((b = e.target.closest('[data-sewx]'))) {
        var wid = b.getAttribute('data-sewx');
        wxSetCity(wxCity(wid));
        wxCacheSet({});   // 换城市清掉旧缓存，避免显示错城市
        stUI();
        window.dispatchEvent(new CustomEvent('xzwxchange'));
        toast('已切换到「' + wxCity(wid).name + '」');
        return;
      }
      if (e.target.closest('[data-wxloc]')) { wxLocate(toast); return; }
      if ((b = e.target.closest('[data-wxgeo]'))) {
        var gi = parseInt(b.getAttribute('data-wxgeo'), 10);
        var g = wxGeoResults[gi];
        if (g) {
          wxSetCity({ id: 'geo-' + g.id, name: g.name, lat: g.latitude, lon: g.longitude, tz: g.timezone || 'Asia/Shanghai' });
          wxCacheSet({});
          var resBox = el.querySelector('[data-wxres]'); if (resBox) { resBox.hidden = true; resBox.innerHTML = ''; }
          var inp = el.querySelector('[data-wxinput]'); if (inp) inp.value = '';
          stUI();
          window.dispatchEvent(new CustomEvent('xzwxchange'));
          toast('已切换到「' + g.name + '」');
        }
        return;
      }
      if ((b = e.target.closest('[data-svuninstall],[data-svinstall]'))) {
        var Vsv = window.XZSysVol;
        if (!Vsv) { toast('系统卷模块尚未就绪，请刷新页面重试'); return; }
        var svk = b.getAttribute('data-svuninstall') || b.getAttribute('data-svinstall');
        var svi = null;
        Vsv.list('mobile').forEach(function (x) { if (x.key === svk) svi = x; });
        var svn = svi ? svi.name : svk;
        if (b.hasAttribute('data-svuninstall')) {
          if (Vsv.uninstall('mobile', svk)) { appsApply(); stUI(); toast('已卸载「' + svn + '」，可随时重新安装'); }
        } else if (Vsv.install('mobile', svk)) {
          appsApply(); stUI(); toast('已重新安装「' + svn + '」');
        }
        return;
      }
      if (e.target.closest('[data-svrestore]')) {
        if (!window.XZSysVol) { toast('系统卷模块尚未就绪，请刷新页面重试'); return; }
        var svc = window.XZSysVol.restoreAll('mobile');
        appsApply(); stUI();
        toast(svc ? ('已一键还原 ' + svc + ' 个组件') : '所有组件都在，无需还原');
        return;
      }
      if ((b = e.target.closest('[data-seapp]'))) {
        var ak = b.getAttribute('data-seapp');
        if (ak === 'settings') { toast('「设置」固定显示，不能隐藏'); return; }
        if (svOffKey(ak)) { toast('「' + (APP_BY[ak] ? APP_BY[ak].n : ak) + '」已在系统卷卸载，请到「系统卷」重新安装'); return; }
        var ast = appsReadState(), turningOn = ast.hidden.indexOf(ak) > -1;
        if (turningOn) appsShow(ast, ak); else appsHide(ast, ak);
        appsWriteState(ast); appsApply(); stUI();
        var nm = '';
        APP_MANIFEST.forEach(function (a) { if (a.k === ak) nm = a.n; });
        toast((turningOn ? '已显示「' : '已隐藏「') + nm + '」');
        return;
      }
      if (e.target.closest('[data-appsall]')) {
        var ast2 = appsReadState(); ast2.hidden.slice().forEach(function (k) { appsShow(ast2, k); });
        appsWriteState(ast2); appsApply(); stUI(); toast('已显示全部图标'); return;
      }
      if (e.target.closest('[data-offline-open]')) {
        if (window.XZOffline) window.XZOffline.open();
        else toast('离线模块尚未就绪，请刷新页面重试');
        return;
      }
      // 我的名片：保存锁屏英文名（显式点「保存」或回车）
      if (e.target.closest('[data-mesave]')) { saveMeEnPhone(); return; }
      // 我的名片：换头像 / 恢复默认头像
      if (e.target.closest('[data-meavchg]')) {
        var mefi = el.querySelector('.se-mefile');
        if (mefi) { try { mefi.value = ''; mefi.click(); } catch (err5) {} }
        return;
      }
      if (e.target.closest('[data-meavrm]')) {
        if (!window.XZContacts) { toast('名片模块尚未就绪，请刷新页面重试'); return; }
        window.XZContacts.clearAvatar('me').then(function () { stUI(); toast('已恢复默认头像'); });
        return;
      }
      if (e.target.closest('.se-reset')) {
        var before = stRead();
        stWrite({ wall: 'aunger', fxBlank: true });
        frSet(true);   // 恢复默认 = 清爽模式默认开启
        wxWrite({ on: false, city: { id: 'sz', name: '深圳', lat: 22.5431, lon: 114.0579, tz: 'Asia/Shanghai' } });
        wxCacheSet({});
        appsResetState();   // 主屏/Dock 图标恢复默认顺序
        var astR = appsReadState(); FR_TARGETS.forEach(function (k) { appsHide(astR, k); }); appsWriteState(astR);
        appsApply();
        window.dispatchEvent(new CustomEvent('xzwxchange'));
        if (before.fxBlank !== true) fxResetPending = true;
        stPaintWall(); stUI();
        toast(before.wall === 'custom' && stBlob ? '已恢复默认设置（自选照片仍保留，可随时切回）' : '已恢复默认设置');
      }
    });

    // 城市名搜索：输入防抖 -> geocoding -> 下拉候选
    var wxInp = el.querySelector('[data-wxinput]'), wxRes = el.querySelector('[data-wxres]'), wxTm = 0, wxSeq = 0;
    if (wxInp && wxRes) {
      wxInp.addEventListener('input', function () {
        var q = wxInp.value.replace(/^\s+|\s+$/g, '');
        clearTimeout(wxTm);
        if (!q) { wxRes.hidden = true; wxRes.innerHTML = ''; wxGeoResults = []; return; }
        var seq = ++wxSeq;
        wxTm = setTimeout(function () {
          var url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=8&language=zh&format=json';
          var ctl = typeof AbortController === 'function' ? new AbortController() : null;
          var tmo = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
          fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
            if (!r.ok) throw new Error('http ' + r.status); return r.json();
          }).then(function (j) {
            clearTimeout(tmo);
            if (seq !== wxSeq) return;
            wxGeoResults = (j && j.results) || [];
            if (!wxGeoResults.length) { wxRes.innerHTML = '<div class="se-wx-empty">没找到相关城市，换个关键词试试</div>'; wxRes.hidden = false; return; }
            wxRes.innerHTML = wxGeoResults.map(function (g, i) {
              var sub = [g.admin1, g.country].filter(Boolean).join(' · ');
              return '<button type="button" class="se-wx-res-i" data-wxgeo="' + i + '"><b>' + esc(g.name) + '</b><small>' + esc(sub) + '</small></button>';
            }).join('');
            wxRes.hidden = false;
          }).catch(function () {
            clearTimeout(tmo);
            if (seq !== wxSeq) return;
            wxRes.innerHTML = '<div class="se-wx-empty">搜索失败，请检查网络后重试</div>'; wxRes.hidden = false;
          });
        }, 320);
      });
      wxInp.addEventListener('focus', function () { if (wxRes.innerHTML) wxRes.hidden = false; });
    }
    if (fileInput) fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      var kb = function (n) { return Math.max(1, Math.round(n / 1024)) + ' KB'; };
      toast('正在处理照片…');
      stPrepare(f).then(function (r) {
        return stPut(r.blob).then(function () {
          var s = stRead(); s.wall = 'custom'; stWrite(s);
          stPaintWall(); stUI();
          toast(r.compressed ? ('已压缩 ' + kb(r.origSize) + ' → ' + kb(r.size) + ' 并设为壁纸') : ('已设为壁纸（' + kb(r.size) + '）'));
        });
      }).catch(function (err) {
        var m = err && err.message;
        toast(m === 'toobig' ? '照片超过 40MB，请换一张小一点的' : '无法保存这张照片（可能格式不支持或存储空间不足）');
      });
    });

    // 我的名片：选头像（压缩 → IndexedDB → 广播 xz-contacts，锁屏 / 通讯录 / 我的名片一起换）
    var meFile = el.querySelector('.se-mefile');
    if (meFile) meFile.addEventListener('change', function () {
      var f = meFile.files && meFile.files[0];
      if (!f || !window.XZContacts) return;
      var kb = function (n) { return Math.max(1, Math.round(n / 1024)) + ' KB'; };
      toast('正在处理头像…');
      window.XZContacts.setAvatar('me', f).then(function (r) {
        stUI();
        toast(r.compressed ? ('已压缩 ' + kb(r.origSize) + ' → ' + kb(r.size) + ' 并换好头像') : ('已换好头像（' + kb(r.size) + '）'));
      }).catch(function (err) {
        var m = err && err.message;
        toast(m === 'toobig' ? '图片超过 20MB，请换一张小一点的' : m === 'notimage' ? '请选择图片文件' : '无法保存这张图片（可能存储空间不足或格式不支持）');
      });
    });
    // 我的名片：保存锁屏英文名（显式点「保存」或回车；同步到通讯录本人卡 / 锁屏 / 全站品牌文案）
    var meEnInp = el.querySelector('[data-meen]');
    function refreshMeSavePhone() {
      var sv = el.querySelector('[data-mesave]');
      if (sv && meEnInp && window.XZContacts) sv.disabled = tEnNorm(meEnInp.value) === (window.XZContacts.me().en || '');
    }
    function saveMeEnPhone() {
      if (!window.XZContacts || !meEnInp) return;
      var vv = tEnNorm(meEnInp.value);
      if (vv === (window.XZContacts.me().en || '')) { refreshMeSavePhone(); return; }
      window.XZContacts.saveMe({ en: vv });
      meEnInp.value = vv;
      meEnInp.blur();
      stUI();
      toast(vv ? ('已保存，锁屏显示「' + vv + ' OS」，通讯录同步更新') : '已清空英文名，锁屏回退 Aunger OS');
    }
    if (meEnInp) {
      meEnInp.addEventListener('input', refreshMeSavePhone);
      meEnInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveMeEnPhone(); } });
    }
    document.addEventListener('xz-contacts', function () {
      var sc = document.getElementById('scr-settings');
      if (sc && sc.__seInited) stUI();
    });

    stBootImg();
    stUI();
  }

  /* ---------- 终端命令 ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function tPrint(out, lines, speed) {
    speed = (speed == null) ? 22 : speed;
    var i = 0;
    function step() {
      if (i >= lines.length) return;
      var p = document.createElement('p');
      p.className = 'ln';
      p.innerHTML = lines[i++];
      out.appendChild(p);
      out.scrollTop = out.scrollHeight;
      if (speed > 0) setTimeout(step, speed); else step();
    }
    step();
  }
  // 终端彩蛋全屏层（2026-12-29）：挂在 body 上 fixed 铺满，盖过整屏（含顶栏 / 状态栏 / 贴纸）
  function tFx(cls, html) {
    var d = document.createElement('div');
    d.className = 'os-fx ' + cls;
    if (html) d.innerHTML = html;
    document.body.appendChild(d);
    return d;
  }
  function tMatrix(out, inp, reduce) {
    if (reduce) { tPrint(out, ['<span class="dim">（系统已开启「减少动态效果」，数字雨改为静态呈现）</span>', '<span class="ok">01 10 11 00 10 01 11 00</span>'], 22); return; }
    var box = tFx('os-fx-matrix', '<div class="os-fx-hint">matrix · 点按或按任意键退出 · 6 秒后自动结束</div>');
    var cv = document.createElement('canvas');
    box.insertBefore(cv, box.firstChild);
    var g = cv.getContext('2d');
    var W = window.innerWidth, H = window.innerHeight;
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, Math.floor(W * dpr));
    cv.height = Math.max(1, Math.floor(H * dpr));
    g.scale(dpr, dpr);
    var font = 14, cols = Math.max(1, Math.floor(W / font));
    var rows = Math.max(1, Math.ceil(H / font));
    var drops = [], chars = 'アイウエオカキクケコサシスセソ01<>/$#*';
    for (var i = 0; i < cols; i++) drops[i] = Math.random() * rows;
    var last = 0, raf = 0, start = Date.now(), stopped = false, armed = false;
    var armTimer = setTimeout(function () { armed = true; }, 1000);
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < 42) return;
      last = t;
      g.fillStyle = 'rgba(5,4,10,0.16)'; g.fillRect(0, 0, W, H);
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
      e.preventDefault(); e.stopPropagation();
      stop();
    }
    function stop() {
      if (stopped || !armed) return;
      stopped = true; clearTimeout(armTimer); cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey, true);
      box.removeEventListener('click', stop);
      box.classList.add('out');
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 240);
    }
    document.addEventListener('keydown', onKey, true);
    box.addEventListener('click', stop);
    raf = requestAnimationFrame(frame);
  }
  var T_NEOf = [
    '      █████╗ ██████╗ ██╗   ██╗',
    '     ██╔══██╗██╔══██╗██║   ██║',
    '     ███████║██████╔╝██║   ██║',
    '     ██╔══██║██╔══██╗██║   ██║',
    '     ██║  ██║██████╔╝╚██████╔╝',
    '     ╚═╝  ╚═╝╚═════╝  ╚═════╝ '
  ];
  var T_CMDS = {
    help: ['<span class="hl">可用命令</span>', '  <span class="ok">磁盘</span>  ls · cd 目录名（.. 返回）· find 关键词 · open 序号', '  <span class="ok">信息</span>  about · stats · whoami · date · uname · echo', '  <span class="ok">趣味</span>  neofetch · matrix · sudo · konami · exit', '  <span class="dim">↑↓ 历史 · Tab 补全 · clear 清屏</span>'],
    roadmap: ['[1] 访达回归文件管理 — OS磁盘 读写、备份与还原', '[2] 小游戏与桌面体验持续打磨']
  };
  // about 实时拼接（英文名改了也跟着变）
  function tAbout() {
    return ['定位  <span class="hl">' + esc(xzBrand()) + ' 的个人主页</span>', '理念  分享与记录，<span class="hl">都在其中</span>。', '<span class="dim"># 只要敢突破，就是了不起。</span>'];
  }
  var T_ORDER = ['help','about','stats','roadmap','ls','cd','find','open','whoami','date','uname','echo','neofetch','matrix','sudo','konami','exit','clear'];
  var tState = { lastFind: [], dir: 'disk' };
  function runCmd(v, out, ctx) {
    var raw = String(v).trim();
    var cmd = raw.toLowerCase().replace(xzUserRe(), '');
    var sp = cmd.indexOf(' ');
    var name = sp > -1 ? cmd.slice(0, sp) : cmd;
    var arg = sp > -1 ? cmd.slice(sp + 1).trim() : '';
    var lines;
    var T = function (arr) { tPrint(out, arr, 22); };
    var F = window.XZFS || null;
    function needFs() {
      if (!F) { T(['<span class="dim">OS磁盘不可用。</span>']); return false; }
      return true;
    }

    if (name === 'clear' || name === 'cls') { out.innerHTML = ''; return; }
    if (name === 'about') lines = tAbout();
    else if (T_CMDS[name]) lines = T_CMDS[name];
    else if (name === 'stats' || name === 'neofetch') {
      if (!needFs()) return;
      F.ready().then(function () { return Promise.all([F.usage(), F.list('disk'), F.list('trash')]); })
        .then(function (r) {
          var u = r[0], dirN = r[1].filter(function (m) { return m.kind === 'dir'; }).length, fileN = r[1].filter(function (m) { return m.kind === 'file'; }).length;
          T(name === 'neofetch'
            ? T_NEOf.map(function (l) { return '<span class="accent">' + l + '</span>'; }).concat([
                '', '<span class="hl">' + esc(xzUser()) + '@os</span>', 'OS      <span class="hl">' + esc(xzBrand()) + ' OS v2026.06</span>',
                'Disk    <span class="ok">' + mSize(u.bytes) + '</span> / ' + mSize(u.quota)
              ])
            : [
                '<span class="ok">✓</span> OS磁盘已用   <span class="hl">' + mSize(u.bytes) + '</span> / ' + mSize(u.quota),
                '<span class="ok">✓</span> 根目录       <span class="hl">' + (dirN + fileN) + '</span> 项（' + dirN + ' 目录 · ' + fileN + ' 文件）',
                '<span class="ok">✓</span> 废纸篓       <span class="hl">' + r[2].length + '</span> 项'
              ]);
        }).catch(function () { T(['<span class="dim">读取 OS磁盘失败。</span>']); });
      return;
    }
    else if (name === 'whoami') lines = ['<span class="hl">' + esc(xzUser()) + '</span> — 本站主人，爱折腾、爱分享的一个人。'];
    else if (name === 'date') lines = [new Date().toLocaleString('zh-CN', { hour12: false })];
    else if (name === 'uname') lines = ['Darwin ' + esc(xzBrand()) + 'OS 26.0.0 · 一台跑在浏览器里的"电脑"'];
    else if (name === 'echo') lines = [esc(arg)];
    else if (name === 'ls') {
      if (!needFs()) return;
      var cur = tState.dir || 'disk';
      F.ready().then(function () { return Promise.all([F.get(cur), F.list(cur)]); })
        .then(function (r) {
          var here = r[0], items = r[1];
          if (!here || here.kind !== 'dir') { tState.dir = 'disk'; return F.list('disk').then(function (root) { T(['<span class="dim">OS磁盘 · ' + root.length + ' 项：</span>'].concat(root.map(function (m) { return '  <span class="hl">' + esc(m.name) + (m.kind === 'dir' ? '/' : '') + '</span>'; }))); }); }
          var lsLines = ['<span class="dim">' + esc(here.name || 'OS磁盘') + ' · ' + items.length + ' 项：</span>'];
          items.forEach(function (m) {
            lsLines.push('  <span class="hl' + (m.kind === 'dir' ? '' : ' dim') + '">' + esc(m.name) + (m.kind === 'dir' ? '/' : '') + '</span>' +
              (m.kind === 'file' ? '  <span class="dim">' + mSize(m.size) + '</span>' : ''));
          });
          lsLines.push('<span class="dim">→ cd 目录名 · find 关键词 搜索 · open 序号 在文件 App 定位</span>');
          T(lsLines);
        }).catch(function () { T(['<span class="dim">读取目录失败。</span>']); });
      return;
    }
    else if (name === 'cd') {
      if (!needFs()) return;
      if (!arg || arg === '/' || arg === '~') { tState.dir = 'disk'; T(['已回到 <span class="hl">OS磁盘</span> 根目录']); return; }
      if (arg === '..') {
        F.trail(tState.dir || 'disk').then(function (tr) {
          var up = tr.length > 1 ? tr[tr.length - 2] : { id: 'disk', name: 'OS磁盘' };
          tState.dir = up.id;
          T(['当前目录 → <span class="hl">' + esc(up.name) + '</span>']);
        }).catch(function () { T(['<span class="dim">返回上级失败。</span>']); });
        return;
      }
      F.ready().then(function () { return F.list(tState.dir || 'disk'); }).then(function (items) {
        var hit = null, low = arg.toLowerCase();
        items.forEach(function (m) { if (!hit && m.kind === 'dir' && m.name.toLowerCase().indexOf(low) > -1) hit = m; });
        if (!hit) return ['<span class="dim">当前目录没有「' + esc(arg) + '」这个文件夹。</span>'];
        tState.dir = hit.id;
        return ['已进入 <span class="hl">' + esc(hit.name) + '</span> …'];
      }).then(T).catch(function () { T(['<span class="dim">进入目录失败。</span>']); });
      return;
    }
    else if (name === 'find') {
      if (!arg) lines = ['用法：<span class="hl">find 关键词</span> · 例：find 笔记'];
      else if (needFs()) {
        F.search(arg).then(function (hits) {
          hits = (hits || []).slice(0, 8);
          tState.lastFind = hits;
          if (!hits.length) return ['<span class="dim">没找到「' + esc(arg) + '」。换个词试试。</span>'];
          var fLines = ['<span class="dim">命中 ' + hits.length + ' 项：</span>'];
          hits.forEach(function (m, i) { fLines.push('[' + (i + 1) + '] <span class="hl">' + esc(m.name) + '</span> <span class="dim">' + esc(m.loc) + '</span>'); });
          fLines.push('<span class="dim">→ open 序号 在文件 App 定位</span>');
          return fLines;
        }).then(T).catch(function () { T(['<span class="dim">搜索失败。</span>']); });
        return;
      }
    }
    else if (name === 'open') {
      var s1 = tState.lastFind[parseInt(arg, 10) - 1];
      if (!s1) lines = ['<span class="dim">先 find 出结果，再 open 序号。</span>'];
      else if (needFs()) {
        lines = ['正在文件 App 定位 <span class="hl">' + esc(s1.name) + '</span> …'];
        T(lines);
        var go = function (dirId) { mdGo(dirId); window.XZIOS.openScr('scr-doc'); };
        if (s1.inTrash) setTimeout(function () { go('trash'); }, 200);
        else {
          F.trail(s1.parent === 'disk' ? 'disk' : s1.parent).then(function (tr) {
            setTimeout(function () { go(tr.length ? tr[tr.length - 1].id : 'disk'); }, 200);
          }).catch(function () { setTimeout(function () { go('disk'); }, 200); });
        }
        return;
      }
    }
    else if (name === 'matrix') { lines = ['<span class="dim"># 数字雨启动 · 任意键或 6 秒后停止…</span>']; tMatrix(out, ctx.inp, ctx.reduce); }
    else if (name === 'konami') lines = ['<span class="hl">↑ ↑ ↓ ↓ ← → ← → B A</span>', '<span class="ok">✓ 秘籍已识破。你是个有故事的人。</span>'];
    else if (name === 'exit' || name === 'shutdown') {
      lines = ['<span class="dim">正在关机…（彩蛋，3 秒后回来）</span>'];
      // 整屏黑幕（盖过整屏而不只是终端屏）：点按 / 任意键唤醒，3 秒自动回来
      if (!document.querySelector('.os-fx-veil')) {
        var ov = tFx('os-fx-veil', '<div class="ts-inner"><div class="ts-spinner"></div><p>正在关机…</p></div><div class="os-fx-hint ts-hint">别慌，这是个彩蛋 · 点按或按任意键唤醒</div>');
        var shutDone = false, shutTimer = setTimeout(tFxWake, 3000);
        function tFxWake() {
          if (shutDone) return;
          shutDone = true; clearTimeout(shutTimer);
          document.removeEventListener('keydown', tFxKey, true);
          ov.removeEventListener('click', tFxWake);
          ov.classList.add('out');
          setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 320);
        }
        function tFxKey(e) { e.preventDefault(); e.stopPropagation(); tFxWake(); }
        // 延后一拍再挂键盘：免得触发 exit 的那次回车把黑幕直接打醒
        setTimeout(function () { if (!shutDone) document.addEventListener('keydown', tFxKey, true); }, 0);
        ov.addEventListener('click', tFxWake);
      }
    }
    else if (name === 'sudo') lines = /rm\s+-rf\s+\//.test(arg)
      ? ['<span class="dim">sudo: 拒绝执行。这里是个人主页，不是你的生产服务器。</span>']
      : ['<span class="dim">[sudo] ' + esc(xzUser()) + ' 的密码：</span>', '<span class="dim">sorry, try again.</span>', '权限不足：需要管理员权限。<span class="dim">（彩蛋：试试 konami）</span>'];
    else lines = ['zsh: command not found: ' + esc(raw) + '<span class="dim">（试试 help）</span>'];

    tPrint(out, lines, 22);
  }

  /* ---------- 装载 & 导航栈 ---------- */
  var screens = document.getElementById('screens');
  screens.innerHTML = filesScr() + teamScr() + teamDetailScr() + teamEditScr() + fxScr() + termScr() + game2048Scr() + snakeScr() + doodleScr() + calcScr() + minesScr() + tetrisScr() + gomokuScr() + catchcatScr() + sudokuScr() + match3Scr() + chessScr() + xiangqiScr() + lianlianScr() + sokobanScr() + othelloScr() + heliScr() + planeScr() + donkeyScr() + tytScr() + dxgScr() + zhslScr() + musicScr() + notesScr() + clockScr() + settingsScr();
  if (window.XZContacts && window.XZContacts.applyBrand) window.XZContacts.applyBrand();   // 模板里的 data-brand* 文案按英文名刷一遍
  initGame2048();
  initSnake();
  initDoodle();
  initCalc();
  initMines();
  initTetris();
  initGomoku();
  initCatchcat();
  initSudoku();
  initMatch3();
  initChess();
  initXiangqi();
  initLianlian();
  initSokoban();
  initOthello();
  initHeli();
  initPlane();
  initDonkey();
  initTyt();
  initDxg();
  initZhsl();
  initNotes();
  initClock();
  initSettings();
  appsBindDnD();
  frMigrate();   // 二期：清爽模式默认打开（仅首次迁移；之后尊重用户手动开关）
  appsApply();   // 主屏图标显隐 + 顺序：按存档重建主屏/Dock 图标（同步脚本，早于解锁，首帧不闪）
  // 系统卷状态变化（设置里卸载 / 重新安装 / 一键还原）：主屏与设置页即时重绘
  document.addEventListener('xz-sysvol', function (e) {
    if (e.detail && e.detail.plat && e.detail.plat !== 'mobile') return;
    appsApply();
    stUI();
  });
  wxBoot();   // 锁屏天气：首屏即拉取，不依赖进入设置

  function startDanmaku() {
    if (window.XZ_DANMAKU !== true) return;   // Aunger 定制：默认关弹幕
    var texts = (window.XZContent || {}).danmaku || [];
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
  // 页内仿状态栏已去掉（与真机系统状态栏重复），不再需要按屏切换状态栏配色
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
    if (id === 'scr-team') renderTeam();   // 通讯录：每次进入按最新数据重绘（我的名片 + 列表）
    if (id === 'scr-term') refreshTermBrand();   // 终端：提示符 / 标题跟「我的名片」英文名走
    if (id === 'scr-fx') {
      if (!fxInited) { fxInited = true; fxBoot(); }
      else if (fxResetPending && stack.indexOf(document.getElementById('scr-fx')) < 0) { fxResetPending = false; fxReset(); }
    }
    // 音乐屏：iframe 首次点开才载入播放器（不在首屏预取），与电脑端共用 os/music/index.html
    if (id === 'scr-music') {
      var ms = document.getElementById(id);
      var mf = ms && ms.querySelector('.ms-frame');
      if (mf && !mf.getAttribute('src')) mf.src = 'os/music/index.html?v=20261231-91#theme=' + stEffectiveTheme();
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
  // 搜索框：实时输入过滤。只重绘结果区，输入框 DOM 不动——中文 IME 组词不被打断。
  document.body.addEventListener('input', function (e) {
    if (!e.target.classList || !e.target.classList.contains('fl-search-in')) return;
    fSearch = e.target.value.trim();
    renderResults();
  });

  // 本机文件夹/文件选择：webkitdirectory 选文件夹（浏览器给的相对路径建树）；不支持时退化为多选文件平铺
  document.body.addEventListener('change', function (e) {
    // 名片编辑屏：选头像（先本地预览，保存时随表单一起提交）
    if (e.target && e.target.id === 'te-avfile') {
      var tef = e.target.files && e.target.files[0];
      if (!tef || !teState) return;
      var teer = document.getElementById('te-err');
      if (!/^image\//.test(tef.type || '')) {
        if (teer) { teer.textContent = '请选择图片文件'; teer.hidden = false; }
        return;
      }
      teClearPrev();
      teState.file = tef; teState.clearAv = false;
      teState.avPrev = URL.createObjectURL(tef);
      var teimg = document.getElementById('te-av');
      if (teimg) teimg.src = teState.avPrev;
      if (teer) teer.hidden = true;
      return;
    }
    if (e.target && e.target.id === 'mdisk-in') {
      var mf = e.target.files ? [].slice.call(e.target.files) : [];
      try { e.target.value = ''; } catch (err2) {}
      var dest = mImportTarget; mImportTarget = null;
      if (mf.length) importMDisk(mf, typeof dest === 'string' ? dest : undefined);
      return;
    }
    if (e.target && e.target.id === 'mdisk-bkin') {
      var bkf = e.target.files && e.target.files[0];
      try { e.target.value = ''; } catch (err3) {}
      if (bkf) backupMDiskImport(bkf);
      return;
    }
    if (!e.target || e.target.id !== 'mloc-in') return;
    var fl = e.target.files;
    if (fl && fl.length) pickMLoc(fl);
    try { e.target.value = ''; } catch (err) {}
  });

  document.body.addEventListener('click', function (e) {
    var b;
    // 地址栏编辑态：点工具条以外的任意处（页面/空白）都自动收起编辑，不拦本次点击
    if (fxEditing && !e.target.closest('#scr-fx .fx-bar') && !e.target.closest('#scr-fx .fx-sheet')) fxEdit(false);
    if ((b = e.target.closest('.fl-search-clear'))) {
      fSearch = '';
      var inp = document.querySelector('#scr-doc .fl-search-in');
      if (inp) { inp.value = ''; inp.focus(); }
      renderResults();
      return;
    }
    if ((b = e.target.closest('[data-scheme]'))) { if (openWithScheme(b, e)) return; }
    if ((b = e.target.closest('[data-ios-call]'))) { startIOSCall(b.getAttribute('data-ios-call')); return; }
    if ((b = e.target.closest('[data-ios-hang]'))) { hangUpIOS(); return; }
    if ((b = e.target.closest('[data-fxapp]'))) { fxOpenApp(b.getAttribute('data-fxapp'), b); return; }
    if ((b = e.target.closest('[data-flpick]'))) {
      var pin = document.getElementById('mloc-in');
      if (pin) { try { pin.value = ''; } catch (err0) {} pin.click(); }
      return;
    }
    if ((b = e.target.closest('[data-flfile]'))) {
      openMLV(b.getAttribute('data-flfile'));
      return;
    }
    if ((b = e.target.closest('#mlv [data-mlvedit]'))) {
      if (mlvCur && mlvCur.editing) mlvSaveEdit(); else mlvStartEdit();
      return;
    }
    if (e.target.closest('[data-mlvclose]')) {
      if (mlvCur && mlvCur.editing) {
        var ta0 = document.querySelector('#mlv .mlv-edit');
        if (ta0 && ta0.value !== mlvCur.text && !window.confirm('放弃未保存的修改？')) return;
      }
      closeMLV(); return;
    }
    // ---- OS磁盘（手机端文件 App）----
    if ((b = e.target.closest('[data-mmore]'))) {
      var mmId = b.getAttribute('data-mmore');
      mdiskMenu = mdiskMenu === mmId ? null : mmId;
      renderFiles();
      return;
    }
    if ((b = e.target.closest('[data-mdir]'))) { mdGo(b.getAttribute('data-mdir')); return; }
    if ((b = e.target.closest('[data-mfile]'))) { openMDiskFile(b.getAttribute('data-mfile')); return; }
    if ((b = e.target.closest('[data-mrestore]'))) {
      XZFS.restore(b.getAttribute('data-mrestore')).then(function (m) {
        mdToast('已把「' + m.name + '」放回原处');
        mdReload();
      }).catch(mdErr);
      return;
    }
    if ((b = e.target.closest('[data-mrename]'))) {
      var mrId = b.getAttribute('data-mrename'), mrM = mdisk.byId[mrId];
      if (!mrM) return;
      var nn = window.prompt('重新命名', mrM.name);
      if (nn == null) return;
      XZFS.rename(mrId, nn).then(function (m) {
        mdiskMenu = null;
        mdToast('已重新命名为「' + m.name + '」');
        mdReload();
      }).catch(mdErr);
      return;
    }
    if ((b = e.target.closest('[data-mtrash]'))) {
      var mtId = b.getAttribute('data-mtrash'), mtM = mdisk.byId[mtId];
      if (!mtM) return;
      if (!window.confirm('把「' + mtM.name + '」移到废纸篓？\n之后可在废纸篓里放回原处。')) return;
      XZFS.trash(mtId).then(function () {
        mdiskMenu = null;
        mdToast('已移到废纸篓');
        mdReload();
      }).catch(mdErr);
      return;
    }
    if ((b = e.target.closest('[data-mimport]'))) { pickMImport(b.getAttribute('data-mimport')); return; }
    if ((b = e.target.closest('[data-mdisk-import]'))) { pickMImport(); return; }
    if ((b = e.target.closest('[data-mdisk-mkfile]'))) { newMDiskText(); return; }
    if ((b = e.target.closest('[data-mexport]'))) { exportMDiskFile(b.getAttribute('data-mexport')); return; }
    if ((b = e.target.closest('[data-mdisk-bkexp]'))) { backupMDiskExport(); return; }
    if ((b = e.target.closest('[data-mdisk-bkimp]'))) {
      var bkInEl = document.getElementById('mdisk-bkin');
      if (bkInEl) { try { bkInEl.value = ''; } catch (e8) {} bkInEl.click(); }
      return;
    }
    if ((b = e.target.closest('[data-mdisk-erase]'))) { eraseMDisk(); return; }
    if ((b = e.target.closest('[data-mdisk-mkdir]'))) {
      var dn = window.prompt('新建文件夹', '未命名文件夹');
      if (dn == null) return;
      XZFS.mkdir(mdiskCurId(), dn).then(function (m) {
        mdToast('已新建文件夹「' + m.name + '」');
        mdReload();
      }).catch(mdErr);
      return;
    }
    if ((b = e.target.closest('[data-mdisk-empty]'))) {
      var cnt = (mdisk.items || []).length;
      if (!cnt) { mdToast('废纸篓已经是空的'); return; }
      if (!window.confirm('清倒废纸篓？\n将永久删除 ' + cnt + ' 个项目，不可撤销。')) return;
      XZFS.emptyTrash().then(function () { mdToast('已清倒废纸篓'); mdReload(); }).catch(mdErr);
      return;
    }
    if ((b = e.target.closest('[data-act]'))) {
      if (b.getAttribute('data-act') === 'doc') { closeMLV(); fp = []; fSearch = ''; renderFiles(); }
      openScr('scr-' + b.getAttribute('data-act'), b);
      return;
    }
    if ((b = e.target.closest('[data-fnav]'))) {
      fp = decFp(b.getAttribute('data-fnav'));
      fSearch = '';
      if (fp[0] === 'disk') {
        mdiskMenu = null;
        loadMDisk(true);
        renderFiles();
      } else {
        renderFiles();
      }
      return;
    }
    if ((b = e.target.closest('[data-fback]'))) {
      if (fp.length) {
        fp = fp.slice(0, -1);
        if (fp[0] === 'disk') loadMDisk(true);
        renderFiles();
      } else { back(); }
      return;
    }
    if (e.target.closest('[data-back]')) { back(); return; }
    if ((b = e.target.closest('[data-fhome]'))) {
      if (fp.length) { fp = []; fSearch = ''; renderFiles(); }
      return;
    }
    if ((b = e.target.closest('[data-member]'))) {
      var mid = b.getAttribute('data-member');
      if (CTX() && CTX().find(mid)) { stopIOSCall(); fillDetail(mid); openScr('scr-team-d'); }
      return;
    }
    if (e.target.closest('[data-mycard]')) { stopIOSCall(); fillDetail('me'); openScr('scr-team-d'); return; }
    if (e.target.closest('[data-ios-edit]')) { openTeamEdit(ctDetailId); return; }
    if (e.target.closest('[data-ios-add]')) { openTeamEdit('new'); return; }
    if (e.target.closest('[data-te-avpick]')) {
      var tefi = document.getElementById('te-avfile');
      if (tefi) { try { tefi.value = ''; tefi.click(); } catch (err4) {} }
      return;
    }
    if (e.target.closest('[data-te-avrm]')) {
      if (!teState) return;
      teClearPrev();
      teState.file = null; teState.avPrev = ''; teState.clearAv = true;
      var tei = document.getElementById('te-av');
      if (tei) tei.src = teState.id === 'new' ? TE_AV_EMPTY : (CTX() ? CTX().avatar(teState.id, true) : TE_AV_EMPTY);
      return;
    }
    if (e.target.closest('#te-save')) { saveTeamEdit(); return; }
    if (e.target.closest('#te-del')) { deleteTeamEdit(); return; }
    if ((b = e.target.closest('#scr-fx [data-fxswitch]'))) {
      fxActivate(b.getAttribute('data-fxswitch'));
      fxSheet(false);
      return;
    }
    if ((b = e.target.closest('#scr-fx [data-fxclose]'))) {
      fxClose(b.getAttribute('data-fxclose'));
      return;
    }
    if (e.target.closest('#scr-fx [data-fxnew]')) { fxNewBlank(); return; }
    if (e.target.closest('#scr-fx [data-fxsheet]')) { fxSheet(); return; }
    if (e.target.closest('#scr-fx [data-fxedit]')) { fxEdit(true); return; }
    if (e.target.closest('#scr-fx [data-fxcancel]')) { fxEdit(false); return; }
    if ((b = e.target.closest('#scr-fx [data-fxnav]'))) {
      fxHistGo(b.getAttribute('data-fxnav') === 'back' ? -1 : 1);
      return;
    }
    if (e.target.closest('#scr-fx [data-fxshare]')) { fxShare(); return; }
    if ((b = e.target.closest('#scr-fx [data-fxblank]'))) {
      fxOpenFixed(b.getAttribute('data-fxblank'));
      return;
    }
    if ((b = e.target.closest('#scr-fx [data-fxbm]'))) {
      var bm = fxLinks()[Number(b.getAttribute('data-fxbm'))];
      if (bm) { if (fxEditing) fxEdit(false); fxFrameTab(fxAbs(bm.url), bm.name); }
      return;
    }
  });

  // 同源窗口（如桌面设置）改了 xz.settings.v1.links，立即刷新已打开的新标签页书签
  window.addEventListener('storage', function (e) {
    if (e.key !== 'xz.settings.v1') return;
    var scr = document.getElementById('scr-fx');
    if (!scr) return;
    [].slice.call(scr.querySelectorAll('.fx-blank .fx-favs')).forEach(function (box) {
      [].slice.call(box.querySelectorAll('[data-fxbm]')).forEach(function (n) {
        if (n.parentNode) n.parentNode.removeChild(n);
      });
      box.insertAdjacentHTML('beforeend', fxBmHtml());
    });
  });

  // 主页 iframe 内点工具卡片：在仿 Safari 里开新标签页（同源 + 路径白名单校验）
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (!d || d.__aungerTab !== 1 || typeof d.url !== 'string') return;
    if (!/^\/tools\/|^\/safeip\//.test(d.url)) return;
    openScr('scr-fx');
    // IP 检测复用既有「IP检测」标签，不重复开同名页
    if (/^\/safeip\//.test(d.url)) { fxOpenFixed('ip'); return; }
    fxOpenTool(d.url, d.title || '工具');
  });

  // 终端输入
  var tin = document.getElementById('term-in');
  var tout = document.getElementById('term-out');
  var tHist = [], tHi = 0;
  var tCtx = { inp: tin, reduce: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) };
  tin.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp') {
      if (!tHist.length) return;
      e.preventDefault(); tHi = Math.max(0, tHi - 1); tin.value = tHist[tHi]; return;
    }
    if (e.key === 'ArrowDown') {
      if (!tHist.length) return;
      e.preventDefault(); tHi = Math.min(tHist.length, tHi + 1); tin.value = tHist[tHi] || ''; return;
    }
    if (e.key === 'Tab') {
      var cur = tin.value.trim().toLowerCase().replace(xzUserRe(), '');
      if (!cur) return;
      e.preventDefault();
      var m = T_ORDER.filter(function (c) { return c.indexOf(cur) === 0; });
      if (m.length === 1) tin.value = m[0] + ' ';
      else if (m.length > 1) tPrint(tout, ['<span class="dim">' + m.join('  ') + '</span>'], 0);
      return;
    }
    if (e.key !== 'Enter') return;
    var v = tin.value.trim();
    var echo = document.createElement('p');
    echo.className = 'ln';
    echo.innerHTML = '<span class="prompt">' + esc(xzUser()) + '@os</span> <span class="dim">~</span> $ <span class="cmd">' + esc(tin.value) + '</span>';
    tout.appendChild(echo);
    if (v) { tHist.push(v); tHi = tHist.length; runCmd(v, tout, tCtx); }
    tin.value = '';
    tout.scrollTop = tout.scrollHeight;
  });

  stApplyTheme();
  window.XZIOS = { openScr: openScr, back: back, goHome: goHome };
})();
