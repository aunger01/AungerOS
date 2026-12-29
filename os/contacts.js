// Aunger OS · 我的名片 / 通讯录（纯本地：文字存 localStorage，头像存 IndexedDB，不上传、不进仓库）
// 桌面 os/apps.js 与手机 ios/apps.js 共用；桌面 / 手机锁屏的头像与「{英文名} OS」文案也由这里接管。
// 数据结构 localStorage['xz.contacts.v1']：
//   { me: {nm,en,role,bio,loc}, list: [ {id:'me'} | {id,nm,en,role,bio,loc}, ... ] }
//   · me   = 「我的名片」，唯一权威一份（手机顶部我的名片、桌面本人卡、拨号头像、锁屏都读它）
//   · list = 通讯录列表；{id:'me'} 是本人条目占位（手机列表里那条安杰 / 桌面不重复显示），渲染时读 me
//   · 头像 = IndexedDB['xz-avatar'].av，key 为联系人 id（'me' 即本人）；没存过则回退内置图
//   · 锁屏：头像 —— 本人自定义过就跟着换，否则保持 start.jpg；文案 —— (me.en || 'Aunger')（只显英文名，不带 OS；解锁按钮才带「进入 X OS」）
//   · 品牌名：界面里所有「Aunger」文本（data-brand / data-brand-os / data-brand-enter / data-brand-copy 与 <title>）都跟英文名走
// 公开接口：window.XZContacts = { read, me, people, list, find, saveMe, add, update, remove, reset,
//   avatar, hasCustom, setAvatar, clearAvatar, lockName, lockAvatar, brand, brandLower, applyBrand, esc, escAttr, ready }
(function () {
  if (window.XZContacts) return;

  var KEY = 'xz.contacts.v1';
  var DB = 'xz-avatar', STORE = 'av';
  var MAX = 512;                 // 头像长边上限（像素）
  var KEEP = 120 * 1024;         // 小图免重压阈值
  var MAX_FILE = 20 * 1024 * 1024;
  var LOCK_AV = 'os/avatars/start.jpg?v=20261210-1';
  var DEF_AV = {
    me: 'os/avatars/aunger.jpg?v=20261210-2',
    hongdou: 'os/avatars/hongdou.png',
    jadon7: 'os/avatars/jadon7.png'
  };
  var DEF_ME = {
    nm: '安杰', en: 'Aunger', role: '创始人 · AI 实战应用探索家',
    bio: '擅长将复杂技术转化为实用工作流，把「看不懂」变成「马上用」。',
    loc: '北京 · 来自头部互联网大厂'
  };
  var DEF_LIST = [
    { id: 'me' },
    { id: 'hongdou', nm: '红豆', en: '', role: '创始人 · 运营操盘手', bio: '曾带领多个爆款产品从 0 到 1，最懂内容如何触达真实需求。', loc: '北京 · 来自头部互联网大厂' },
    { id: 'jadon7', nm: 'Jadon7', en: '', role: '合伙人 · 多面体技术极客', bio: '热衷于全球 AI 工具的体验、测评与教程，新工具第一手开箱。', loc: '北京 · 来自头部互联网大厂' }
  ];

  var urls = {};      // id -> 自定义头像 objectURL
  var booted = false;

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escAttr(s) { return escHtml(s).replace(/"/g, '&quot;'); }
  function clip(s, max) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    return s.slice(0, max);
  }
  function cleanPerson(o, def) {
    o = o || {}; def = def || {};
    var pick = function (v, max, d) { return (v === undefined || v === null) ? (d || '') : clip(v, max); };
    return {
      nm: pick(o.nm, 24, def.nm) || '未命名',
      en: pick(o.en, 24, def.en),
      role: pick(o.role, 40, def.role),
      bio: pick(o.bio, 120, def.bio),
      loc: pick(o.loc, 40, def.loc)
    };
  }
  function newId() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  /* ---------- 文字数据（localStorage） ---------- */
  function readRaw() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    return (raw && typeof raw === 'object') ? raw : null;
  }
  function norm() {
    var raw = readRaw() || {};
    var me = cleanPerson(raw.me, DEF_ME);
    var list = [];
    if (Array.isArray(raw.list)) {
      var seen = {};
      raw.list.forEach(function (it) {
        if (!it || typeof it !== 'object') return;
        if (it.id === 'me') { if (!seen.me) { list.push({ id: 'me' }); seen.me = 1; } return; }
        var id = clip(it.id, 24) || newId();
        if (seen[id]) return;
        seen[id] = 1;
        var p = cleanPerson(it, null); p.id = id; list.push(p);
      });
    } else {
      list = DEF_LIST.map(function (x) { return Object.assign({}, x); });
    }
    return { me: me, list: list };
  }
  function write(data) {
    try { localStorage.setItem(KEY, JSON.stringify({ me: data.me, list: data.list })); } catch (e) {}
  }
  function meView(me) {
    return { id: 'me', isMe: true, nm: me.nm, en: me.en, role: me.role, bio: me.bio, loc: me.loc };
  }
  function read() {
    var d = norm();
    return { me: d.me, list: d.list.map(function (x) { return x.id === 'me' ? { id: 'me' } : Object.assign({}, x); }) };
  }
  function me() { return norm().me; }
  // 桌面：本人永远第一（me 合成）+ 列表里非 me 的联系人（保持存储顺序）
  function people() {
    var d = norm();
    var out = [meView(d.me)];
    d.list.forEach(function (x) { if (x.id !== 'me') out.push(Object.assign({ isMe: false }, x)); });
    return out;
  }
  // 手机：通讯录列表（list 原序；{id:'me'} 用 me 数据渲染）
  function list() {
    var d = norm();
    return d.list.map(function (x) { return x.id === 'me' ? meView(d.me) : Object.assign({ isMe: false }, x); });
  }
  function find(id) {
    if (id === 'me') return meView(me());
    var d = norm();
    for (var i = 0; i < d.list.length; i++) if (d.list[i].id === id) return Object.assign({ isMe: false }, d.list[i]);
    return null;
  }
  function saveMe(patch) {
    var d = norm();
    d.me = cleanPerson(Object.assign({}, d.me, patch || {}), DEF_ME);
    write(d);
    applyLock();
    emit('me');
    return meView(d.me);
  }
  function update(id, patch) {
    if (id === 'me') return saveMe(patch);
    var d = norm();
    for (var i = 0; i < d.list.length; i++) {
      if (d.list[i].id === id) {
        d.list[i] = Object.assign(cleanPerson(Object.assign({}, d.list[i], patch || {}), d.list[i]), { id: id });
        write(d);
        emit('update');
        return find(id);
      }
    }
    return null;
  }
  function add(p) {
    var d = norm();
    var id = newId();
    var person = Object.assign(cleanPerson(p || {}, null), { id: id });
    d.list.push(person);
    write(d);
    emit('add');
    return id;
  }
  function remove(id) {
    if (id === 'me') return false;
    var d = norm();
    var before = d.list.length;
    d.list = d.list.filter(function (x) { return x.id !== id; });
    if (d.list.length === before) return false;
    write(d);
    clearAvatar(id);
    emit('remove');
    return true;
  }
  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    Object.keys(urls).forEach(function (k) { try { URL.revokeObjectURL(urls[k]); } catch (e) {} delete urls[k]; });
    dbClear().catch(function () {});
    emit('reset');
    return true;
  }

  /* ---------- IndexedDB（头像） ---------- */
  function dbOpen() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('no-idb')); return; }
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error || new Error('idb')); };
    });
  }
  function dbPut(key, blob) {
    return dbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).put(blob, key);
        t.oncomplete = function () { resolve(); };
        t.onerror = function () { reject(t.error || new Error('tx')); };
        t.onabort = function () { reject(t.error || new Error('abort')); };
      });
    });
  }
  function dbDel(key) {
    return dbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).delete(key);
        t.oncomplete = function () { resolve(); };
        t.onerror = function () { reject(t.error || new Error('tx')); };
      });
    });
  }
  function dbClear() {
    return dbOpen().then(function (db) {
      return new Promise(function (resolve) {
        if (!db.objectStoreNames.contains(STORE)) { resolve(); return; }
        var t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).clear();
        t.oncomplete = function () { resolve(); };
        t.onerror = function () { resolve(); };
      });
    });
  }
  function dbAll() {
    return dbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var out = {};
        var t = db.transaction(STORE, 'readonly');
        var req = t.objectStore(STORE).openCursor();
        req.onsuccess = function () {
          var c = req.result;
          if (c) { out[c.key] = c.value; c.continue(); } else resolve(out);
        };
        req.onerror = function () { reject(req.error || new Error('cursor')); };
      });
    });
  }

  /* ---------- 头像 ---------- */
  // 压缩：长边 ≤ 512、WebP q=0.85；小图（≤120KB 且已 ≤512 的 jpeg/webp/gif）原样存
  function prepare(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || '')) { reject(new Error('notimage')); return; }
      if (file.size > MAX_FILE) { reject(new Error('toobig')); return; }
      var srcUrl = URL.createObjectURL(file);
      var done = false;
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
        if (c.toBlob) {
          c.toBlob(function (blob) {
            URL.revokeObjectURL(srcUrl);
            if (!blob) { reject(new Error('encode')); return; }
            resolve({ blob: blob, origSize: file.size, size: blob.size, compressed: true });
          }, 'image/webp', 0.85);
        } else {
          try {
            var data = c.toDataURL('image/jpeg', 0.85);
            var bin = atob(data.split(',')[1]);
            var arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            URL.revokeObjectURL(srcUrl);
            resolve({ blob: new Blob([arr], { type: 'image/jpeg' }), origSize: file.size, size: arr.length, compressed: true });
          } catch (e) { reject(new Error('encode')); }
        }
      }
      function viaImg() {
        var img = new Image();
        img.onload = function () { finish(img, img.naturalWidth, img.naturalHeight); };
        img.onerror = function () { if (done) return; done = true; URL.revokeObjectURL(srcUrl); reject(new Error('decode')); };
        img.src = srcUrl;
      }
      if (window.createImageBitmap) {
        createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bmp) {
          finish(bmp, bmp.width, bmp.height);
          if (bmp.close) setTimeout(function () { try { bmp.close(); } catch (e) {} }, 1200);
        }).catch(viaImg);
      } else {
        viaImg();
      }
    });
  }

  // 新联系人没选头像时的兜底：首字圆形色块（内联 SVG data URI，不占站点资源）
  var letterCache = {};
  function letterSvg(nm) {
    var ch = String(nm || '?').replace(/\s+/g, '').charAt(0) || '?';
    ch = ch.toUpperCase();
    if (letterCache[ch]) return letterCache[ch];
    var palette = ['#2f7cf6', '#e8734a', '#2ea77c', '#8a63d2', '#c94f7c', '#0f8fa8'];
    var code = 0;
    for (var i = 0; i < ch.length; i++) code = (code * 31 + ch.charCodeAt(i)) % 997;
    var bg = palette[code % palette.length];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
      '<rect width="96" height="96" fill="' + bg + '"/>' +
      '<text x="48" y="62" text-anchor="middle" font-size="42" font-weight="700" font-family="-apple-system,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif" fill="#fff">' + escHtml(ch) + '</text></svg>';
    letterCache[ch] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return letterCache[ch];
  }
  // raw=true 时忽略自定义头像，只取内置默认图 / 首字兜底（编辑表单预览「恢复默认头像」用）
  function avatar(id, raw) {
    if (!raw && urls[id]) return urls[id];
    if (DEF_AV[id]) return DEF_AV[id];
    var p = find(id);
    return letterSvg(p ? p.nm : '?');
  }
  function hasCustom(id) { return !!urls[id]; }
  function setAvatar(id, file) {
    return prepare(file).then(function (r) {
      return dbPut(id, r.blob).then(function () {
        if (urls[id]) { try { URL.revokeObjectURL(urls[id]); } catch (e) {} }
        urls[id] = URL.createObjectURL(r.blob);
        applyLock();
        emit('avatar');
        return r;
      });
    });
  }
  function clearAvatar(id) {
    var p = dbDel(id).catch(function () {});
    return p.then(function () {
      if (urls[id]) { try { URL.revokeObjectURL(urls[id]); } catch (e) {} delete urls[id]; }
      applyLock();
      emit('avatar');
    });
  }

  /* ---------- 锁屏联动 · 品牌名（所有界面里的「Aunger」文本都跟英文名走） ---------- */
  function brand() { return me().en || 'Aunger'; }
  function brandLower() { return brand().toLowerCase(); }
  function lockName() { return brand(); }
  function lockAvatar() { return urls.me || LOCK_AV; }
  function applyLock() {
    var img = document.getElementById('lock-av');
    if (img) {
      var want = lockAvatar();
      if (img.getAttribute('src') !== want) img.setAttribute('src', want);
    }
    var nm = document.getElementById('lock-name');
    if (nm && nm.textContent !== lockName()) nm.textContent = lockName();
    applyBrand();
  }
  // 文本节点按约定替换：data-brand（英文名）/ data-brand-os（英文名 OS）/ data-brand-enter（进入 … OS）
  // / data-brand-copy（版权行）；同时改 <title>。静态壳、设置「关于」等共用，一处改动全站生效。
  function applyBrand() {
    var B = brand(), OS = B + ' OS';
    var set = function (sel, val) {
      var list = document.querySelectorAll(sel), i;
      for (i = 0; i < list.length; i++) if (list[i].textContent !== val) list[i].textContent = val;
    };
    set('[data-brand]', B);
    set('[data-brand-os]', OS);
    set('[data-brand-enter]', '进入 ' + OS);
    set('[data-brand-copy]', '© 2026 ' + OS + '. All Rights Reserved.');
    if (document.title && /OS(\s*·\s*iOS)?$/.test(document.title)) {
      var t = OS + (document.getElementById('screens') ? ' · iOS' : '');
      if (document.title !== t) document.title = t;
    }
  }
  function emit(reason) {
    try { document.dispatchEvent(new CustomEvent('xz-contacts', { detail: { reason: reason || '' } })); } catch (e) {}
  }

  /* ---------- 启动 ---------- */
  var ready = new Promise(function (resolve) {
    if (!window.indexedDB) { booted = true; resolve(); return; }
    dbAll().then(function (all) {
      Object.keys(all).forEach(function (k) {
        if (all[k] && typeof all[k].size === 'number') {
          try { urls[k] = URL.createObjectURL(all[k]); } catch (e) {}
        }
      });
    }).catch(function () {}).then(function () {
      booted = true;
      applyLock();
      emit('boot');
      resolve();
    });
  });

  // 另一标签页改了名片（桌面 / 手机同源）：跟着刷新
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { applyLock(); emit('storage'); }
  });

  // 首帧内联已把锁屏文案写好；这里再兜一次（DOM 已就绪，无闪动）
  applyLock();

  window.XZContacts = {
    KEY: KEY,
    read: read, me: me, people: people, list: list, find: find,
    saveMe: saveMe, add: add, update: update, remove: remove, reset: reset,
    avatar: avatar, hasCustom: hasCustom, setAvatar: setAvatar, clearAvatar: clearAvatar,
    lockName: lockName, lockAvatar: lockAvatar,
    brand: brand, brandLower: brandLower, applyBrand: applyBrand,
    esc: escHtml, escAttr: escAttr,
    get booted() { return booted; },
    ready: ready
  };
})();
