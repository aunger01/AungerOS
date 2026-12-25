/* os/fs.js — Aunger OS 内置磁盘（虚拟文件系统，数据存在浏览器 IndexedDB 库 xz-fs）
   访达 / 手机文件的「OS磁盘」数据层：文件夹、文件（文本与二进制 Blob）、废纸篓、抹掉磁盘、备份导入导出。
   纯本机存储、不上传；刷新页面或重开浏览器都还在，只有「抹掉磁盘」、清站点数据、无痕窗口关闭才会消失。
   IndexedDB 库结构：entries（元数据：id/parent/name/kind/mime/size/ctime/mtime/sys/hidden/from）
                    blobs（文件内容：{ id, blob }）
   disk 为虚拟根（无记录），其下固定子目录 desk/docs/dl/pics/music 与隐藏的 trash（废纸篓）。
   所有方法返回 Promise；失败 Error 带 .code：ENOENT/ENOTDIR/EEXIST/EINVAL/ESYS/ETRASH/EQUOTA/ENODB。 */
(function (g) {
  'use strict';
  var DISK = 'disk', TRASH = 'trash';
  var SEED = [['desk', '桌面'], ['docs', '文稿'], ['dl', '下载'], ['pics', '图片'], ['music', '音乐']];
  var VERSION = '20261225-50';
  /* OS 自定虚拟盘软上限 512 MB（不是浏览器的理论配额）：
     单文件上限 64 MB；整盘备份导出要把 Blob 转 base64 JSON 一次装进内存，
     512 MB 对应的备份串约 700 MB，兼顾可用性与浏览器稳定性。 */
  var OS_QUOTA = 512 * 1024 * 1024;

  function err(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  function req(r) {
    return new Promise(function (res, rej) {
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error || err('EIO', '读写失败')); };
    });
  }
  function norm(e) {
    if (e && e.name === 'QuotaExceededError') return err('EQUOTA', '浏览器存储空间不足');
    if (e && !e.code) e.code = 'EIO';
    return e || err('EIO', '读写失败');
  }

  var dbp = null;
  function openDb() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!g.indexedDB) { rej(err('ENODB', '此浏览器不支持本地存储')); return; }
      var r;
      try { r = g.indexedDB.open('xz-fs', 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('entries')) d.createObjectStore('entries', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs', { keyPath: 'id' });
      };
      r.onerror = function () { rej(r.error || err('EIO', '无法打开本地存储')); };
      r.onsuccess = function () { res(r.result); };
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }

  var seeded = false, persistAsked = false;
  function ready() {
    return openDb().then(function (d) {
      var p = seeded ? Promise.resolve() : new Promise(function (res, rej) {
        var t = d.transaction(['entries'], 'readwrite'), st = t.objectStore('entries');
        var g0 = st.get('desk');
        g0.onsuccess = function () {
          if (!g0.result) {
            var now = Date.now();
            SEED.forEach(function (s) { st.put({ id: s[0], parent: DISK, name: s[1], kind: 'dir', sys: 1, ctime: now, mtime: now }); });
            st.put({ id: TRASH, parent: DISK, name: '废纸篓', kind: 'dir', sys: 1, hidden: 1, ctime: now, mtime: now });
          }
        };
        t.oncomplete = function () { seeded = true; res(); };
        t.onerror = function () { rej(norm(t.error)); };
        t.onabort = function () { rej(norm(t.error)); };
      });
      return p.then(function () {
        if (!persistAsked) {
          persistAsked = true;
          try {
            if (g.navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
          } catch (e) {}
        }
      });
    });
  }

  function ping() { try { g.dispatchEvent(new CustomEvent('xzfs')); } catch (e) {} }

  /* 单个读写事务里执行 work(st, sb)；work 用 IDB 请求的 Promise 链排队，最后一个请求完成后事务提交 */
  function mutate(work) {
    return ready().then(openDb).then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(['entries', 'blobs'], 'readwrite');
        var out, fail = null;
        Promise.resolve()
          .then(function () { return work(t.objectStore('entries'), t.objectStore('blobs')); })
          .then(function (v) { out = v; }, function (e) { fail = e || err('EIO'); try { t.abort(); } catch (_) {} });
        t.oncomplete = function () { res(out); ping(); };
        t.onerror = function () { rej(norm(fail || t.error)); };
        t.onabort = function () { rej(norm(fail || t.error || err('EIO', '操作被中断'))); };
      });
    });
  }
  function readAll(d) {
    return req(d.transaction(['entries'], 'readonly').objectStore('entries').getAll()).then(function (a) { return a || []; });
  }
  function getMeta(st, id) { return req(st.get(id)).then(function (m) { return m || null; }); }
  function allOf(st) { return req(st.getAll()).then(function (a) { return a || []; }); }
  function newId() { return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function cmpMeta(a, b) {
    if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1;
    return String(a.name).localeCompare(String(b.name), 'zh-Hans-CN', { numeric: true, sensitivity: 'base' });
  }

  function needDir(st, id) {
    if (id === DISK) return Promise.resolve({ id: DISK, name: 'OS磁盘', kind: 'dir', sys: 1 });
    return getMeta(st, id).then(function (m) {
      if (!m) throw err('ENOENT', '目录不存在');
      if (m.kind !== 'dir') throw err('ENOTDIR', '目标不是文件夹');
      if (m.id === TRASH) throw err('ETRASH', '不能在废纸篓里新建项目');
      return m;
    });
  }
  function cleanName(name) {
    name = String(name == null ? '' : name).replace(/[\u0000-\u001f]/g, '').trim();
    if (!name) throw err('EINVAL', '名称不能为空');
    if (name === '.' || name === '..') throw err('EINVAL', '名称无效');
    if (/[\/\\]/.test(name)) throw err('EINVAL', '名称不能包含 / 或 \\');
    if (name.length > 120) throw err('EINVAL', '名称过长（最多 120 字）');
    return name;
  }
  function uniqueName(all, parent, want, excludeId) {
    var used = {};
    all.forEach(function (e) { if (e.parent === parent && e.id !== excludeId) used[String(e.name).toLowerCase()] = 1; });
    if (!used[want.toLowerCase()]) return want;
    var dot = want.lastIndexOf('.'), base = want, ext = '';
    if (dot > 0) { base = want.slice(0, dot); ext = want.slice(dot); }
    for (var n = 2; n < 10000; n++) {
      var c = base + ' ' + n + ext;
      if (!used[c.toLowerCase()]) return c;
    }
    throw err('EEXIST', '同名项目过多');
  }
  function toBlob(content, mime) {
    if (content == null) content = '';
    if (typeof Blob !== 'undefined' && content instanceof Blob) return content;
    if (content instanceof ArrayBuffer) return new Blob([content], { type: mime || 'application/octet-stream' });
    return new Blob([String(content)], { type: mime || 'text/plain;charset=utf-8' });
  }

  /* ---------- 查询 ---------- */
  function list(parentId) {
    return ready().then(openDb).then(readAll).then(function (all) {
      return all.filter(function (e) { return e.parent === parentId && !e.hidden; }).sort(cmpMeta);
    });
  }
  function get(id) {
    if (id === DISK) return Promise.resolve({ id: DISK, name: 'OS磁盘', kind: 'dir', sys: 1 });
    return ready().then(openDb).then(function (d) {
      return req(d.transaction(['entries'], 'readonly').objectStore('entries').get(id));
    }).then(function (m) { if (!m) throw err('ENOENT', '项目不存在'); return m; });
  }
  function blob(id) {
    return ready().then(openDb).then(function (d) {
      return req(d.transaction(['blobs'], 'readonly').objectStore('blobs').get(id));
    }).then(function (b) { if (!b || !b.blob) throw err('ENOENT', '文件内容不存在'); return b.blob; });
  }
  function trail(id) {   // 从磁盘顶层目录到 id 本身的 [{id,name}]；根或废纸篓返回 []
    return ready().then(openDb).then(readAll).then(function (all) {
      var byId = {}; all.forEach(function (e) { byId[e.id] = e; });
      var out = [], cur = id, guard = 0;
      while (cur && cur !== DISK && byId[cur] && guard++ < 64) { out.unshift({ id: cur, name: byId[cur].name }); cur = byId[cur].parent; }
      return out;
    });
  }
  function search(q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return Promise.resolve([]);
    return ready().then(openDb).then(readAll).then(function (all) {
      var byId = {}; all.forEach(function (e) { byId[e.id] = e; });
      var out = [];
      all.forEach(function (m) {
        if (m.hidden) return;
        if (String(m.name).toLowerCase().indexOf(q) < 0) return;
        var segs = [], cur = m.parent, guard = 0, inTrash = false;
        while (cur && cur !== DISK && byId[cur] && guard++ < 64) {
          if (cur === TRASH) inTrash = true;
          segs.unshift(byId[cur].name);
          cur = byId[cur].parent;
        }
        var loc = segs.length ? segs.join(' / ') : 'OS磁盘';
        out.push({ id: m.id, parent: m.parent, name: m.name, kind: m.kind, mime: m.mime, size: m.size, ctime: m.ctime, mtime: m.mtime, sys: m.sys, inTrash: inTrash, loc: loc });
      });
      out.sort(cmpMeta);
      return out;
    });
  }
  function usage() {
    return ready().then(openDb).then(readAll).then(function (all) {
      var s = { files: 0, dirs: 0, bytes: 0, trash: 0, quota: 0, usage: 0 };
      var byId = {}; all.forEach(function (e) { byId[e.id] = e; });
      all.forEach(function (e) {
        var cur = e, guard = 0, inTrash = false;
        while (cur && guard++ < 64) { if (cur.id === TRASH || cur.parent === TRASH) { inTrash = true; break; } cur = byId[cur.parent]; }
        if (e.kind === 'file') { s.files++; s.bytes += e.size || 0; if (inTrash) s.trash++; }
        else if (!e.hidden && e.id !== TRASH) { s.dirs++; if (inTrash) s.trash++; }
      });
      var est = (g.navigator && navigator.storage && navigator.storage.estimate) ? navigator.storage.estimate().catch(function () { return {}; }) : Promise.resolve({});
      return est.then(function (e2) { s.quota = OS_QUOTA; s.browserQuota = e2.quota || 0; s.usage = e2.usage || 0; return s; });
    });
  }

  /* 写前按 OS 软上限核算（含废纸篓，防止靠删除绕过） */
  function checkQuota(st, addSize, oldSize) {
    return allOf(st).then(function (all) {
      var sum = 0;
      all.forEach(function (e) { if (e.kind === 'file') sum += e.size || 0; });
      if (sum - (oldSize || 0) + addSize > OS_QUOTA) {
        throw err('EQUOTA', 'OS磁盘已满（上限 ' + Math.round(OS_QUOTA / 1048576) + ' MB），请先清理文件或倒掉废纸篓');
      }
    });
  }

  /* ---------- 写操作 ---------- */
  function mkdir(parentId, name) {
    return mutate(function (st) {
      var clean = cleanName(name);
      return needDir(st, parentId).then(function () { return allOf(st); }).then(function (all) {
        var now = Date.now();
        var m = { id: newId(), parent: parentId, name: uniqueName(all, parentId, clean, null), kind: 'dir', ctime: now, mtime: now };
        return req(st.put(m)).then(function () { return m; });
      });
    });
  }
  function mkfile(parentId, name, content, mime) {
    return mutate(function (st, sb) {
      var clean = cleanName(name);
      return needDir(st, parentId).then(function () { return allOf(st); }).then(function (all) {
        var b = toBlob(content, mime);
        return checkQuota(st, b.size, 0).then(function () {
          var now = Date.now();
          var m = { id: newId(), parent: parentId, name: uniqueName(all, parentId, clean, null), kind: 'file', mime: b.type || mime || '', size: b.size, ctime: now, mtime: now };
          return req(sb.put({ id: m.id, blob: b })).then(function () { return req(st.put(m)); }).then(function () { return m; });
        });
      });
    });
  }
  function write(id, content) {
    return mutate(function (st, sb) {
      return getMeta(st, id).then(function (m) {
        if (!m) throw err('ENOENT', '文件不存在');
        if (m.kind !== 'file') throw err('EINVAL', '只能写入文件');
        var b = toBlob(content, typeof content === 'string' ? (m.mime || 'text/plain;charset=utf-8') : m.mime);
        return checkQuota(st, b.size, m.size || 0).then(function () {
          if (!m.mime) m.mime = b.type || '';
          m.size = b.size; m.mtime = Date.now();
          return req(sb.put({ id: id, blob: b })).then(function () { return req(st.put(m)); }).then(function () { return m; });
        });
      });
    });
  }
  function rename(id, name) {
    return mutate(function (st) {
      return getMeta(st, id).then(function (m) {
        if (!m) throw err('ENOENT', '项目不存在');
        if (m.sys) throw err('ESYS', '系统文件夹不能改名');
        var nm = cleanName(name);
        if (nm === m.name) return m;
        return allOf(st).then(function (all) {
          var clash = all.some(function (e) { return e.parent === m.parent && e.id !== id && String(e.name).toLowerCase() === nm.toLowerCase(); });
          if (clash) throw err('EEXIST', '此位置已有同名项目「' + nm + '」');
          m.name = nm; m.mtime = Date.now();
          return req(st.put(m)).then(function () { return m; });
        });
      });
    });
  }
  function move(id, parentId) {
    return mutate(function (st) {
      return getMeta(st, id).then(function (m) {
        if (!m) throw err('ENOENT', '项目不存在');
        if (m.sys) throw err('ESYS', '系统文件夹不能移动');
        if (m.parent === TRASH) throw err('ETRASH', '废纸篓里的项目请先放回原处');
        if (parentId === m.parent) return m;
        return needDir(st, parentId).then(function () { return allOf(st); }).then(function (all) {
          // 不能移进自己或自己的子孙目录
          var bad = false, cur = parentId, guard = 0;
          while (cur && cur !== DISK && guard++ < 64) {
            if (cur === id) { bad = true; break; }
            var p = null;
            for (var i = 0; i < all.length; i++) if (all[i].id === cur) { p = all[i]; break; }
            if (!p) break;
            cur = p.parent;
          }
          if (bad) throw err('EINVAL', '不能把文件夹移到它自己里面');
          m.parent = parentId;
          m.name = uniqueName(all, parentId, m.name, id);
          m.mtime = Date.now();
          return req(st.put(m)).then(function () { return m; });
        });
      });
    });
  }
  function trash(id) {
    return mutate(function (st) {
      return getMeta(st, id).then(function (m) {
        if (!m) throw err('ENOENT', '项目不存在');
        if (m.sys) throw err('ESYS', '系统文件夹不能移到废纸篓');
        if (m.parent === TRASH) return m;   // 废纸篓内的子项随外层文件夹一起走，不单独移动
        return allOf(st).then(function (all) {
          m.from = m.parent;
          m.parent = TRASH;
          m.name = uniqueName(all, TRASH, m.name, id);
          m.mtime = Date.now();
          return req(st.put(m)).then(function () { return m; });
        });
      });
    });
  }
  function restore(id) {
    return mutate(function (st) {
      return getMeta(st, id).then(function (m) {
        if (!m) throw err('ENOENT', '项目不存在');
        if (m.parent !== TRASH) return m;
        return allOf(st).then(function (all) {
          var dest = m.from || DISK;
          if (dest !== DISK) {
            var d = null;
            for (var i = 0; i < all.length; i++) if (all[i].id === dest) { d = all[i]; break; }
            if (!d || d.kind !== 'dir' || d.parent === TRASH) dest = DISK;
          }
          m.parent = dest;
          m.name = uniqueName(all, dest, m.name, id);
          delete m.from;
          m.mtime = Date.now();
          return req(st.put(m)).then(function () { return m; });
        });
      });
    });
  }
  function emptyTrash() {
    return mutate(function (st, sb) {
      return allOf(st).then(function (all) {
        var ids = {}, stack = [TRASH];
        while (stack.length) {
          var p = stack.pop();
          for (var i = 0; i < all.length; i++) {
            if (all[i].parent === p && !ids[all[i].id]) { ids[all[i].id] = 1; stack.push(all[i].id); }
          }
        }
        var list = Object.keys(ids);
        list.forEach(function (id) { st.delete(id); sb.delete(id); });
        return list.length;
      });
    });
  }
  function erase() {
    return mutate(function (st, sb) { st.clear(); sb.clear(); return true; }).then(function () {
      seeded = false;
      return ready();
    });
  }

  /* ---------- 备份（导出/导入整块磁盘：元数据 + base64 内容，.json） ---------- */
  function blobToDataUrl(b) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = function () { rej(fr.error || err('EIO')); };
      fr.readAsDataURL(b);
    });
  }
  function dataUrlToBlob(u) {
    var i = String(u).indexOf(','), head = u.slice(0, i), body = u.slice(i + 1);
    var mime = (head.match(/data:([^;]*)/) || [])[1] || 'application/octet-stream';
    if (/;base64/i.test(head)) {
      var bin = atob(body), arr = new Uint8Array(bin.length);
      for (var k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
      return new Blob([arr], { type: mime });
    }
    return new Blob([decodeURIComponent(body)], { type: mime });
  }
  function exportBackup() {
    return ready().then(openDb).then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(['entries', 'blobs'], 'readonly');
        var g1 = t.objectStore('entries').getAll(), g2 = t.objectStore('blobs').getAll();
        t.oncomplete = function () { res({ entries: g1.result || [], blobs: g2.result || [] }); };
        t.onerror = function () { rej(norm(t.error)); };
      });
    }).then(function (data) {
      var files = data.blobs.filter(function (b) { return b && b.blob; });
      var map = {}, i = 0;
      function step() {
        if (i >= files.length) return Promise.resolve(map);
        var f = files[i++];
        return blobToDataUrl(f.blob).then(function (u) { map[f.id] = u; return step(); });
      }
      return step().then(function (m) {
        return new Blob([JSON.stringify({ app: 'AungerOS', kind: 'xz-fs', version: 1, at: Date.now(), entries: data.entries, blobs: m })], { type: 'application/json' });
      });
    });
  }
  function importBackup(text) {
    var data;
    try { data = JSON.parse(String(text)); } catch (e) { return Promise.reject(err('EINVAL', '备份文件不是有效的 JSON')); }
    if (!data || data.kind !== 'xz-fs' || !Array.isArray(data.entries)) return Promise.reject(err('EINVAL', '不是 OS磁盘的备份文件'));
    var bkSize = 0;
    data.entries.forEach(function (e) { if (e && e.kind === 'file') bkSize += e.size || 0; });
    if (bkSize > OS_QUOTA) return Promise.reject(err('EQUOTA', '备份文件超过 OS磁盘上限（' + Math.round(OS_QUOTA / 1048576) + ' MB）'));
    var map = data.blobs || {};
    return mutate(function (st, sb) {
      st.clear(); sb.clear();
      data.entries.forEach(function (m) { if (m && m.id && m.kind) st.put(m); });
      Object.keys(map).forEach(function (id) { try { sb.put({ id: id, blob: dataUrlToBlob(map[id]) }); } catch (e) {} });
      return data.entries.length;
    }).then(function (n) {
      seeded = false;
      return ready().then(function () { return n; });
    });
  }

  g.XZFS = {
    DISK: DISK, TRASH: TRASH, VERSION: VERSION, QUOTA: OS_QUOTA,
    ready: ready, list: list, get: get, blob: blob, trail: trail, search: search, usage: usage,
    mkdir: mkdir, mkfile: mkfile, write: write, rename: rename, move: move,
    trash: trash, restore: restore, emptyTrash: emptyTrash, erase: erase,
    exportBackup: exportBackup, importBackup: importBackup
  };
})(window);
