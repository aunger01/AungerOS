// Aunger OS · 自定义壁纸（纯本地：IndexedDB 存图，不上传、不进仓库、不走网络）
// 系统设置「外观 ▸ 壁纸」选图后由这里压缩（长边 ≤ 2560，WebP q=0.85）并写入 IndexedDB['xz-wall']；
// localStorage['xz.settings.v1'].wall = 'custom' 只记状态；首帧内联脚本先把 data-wall 设成 custom，
// 本文件随页面同步加载后异步从 IndexedDB 读出 Blob，生成 objectURL 写进内联 --wall，几十毫秒内补齐。
// 公开接口：window.XZWall = { prepare, put, remove, reapply, url, has, size, booted }
(function () {
  if (window.XZWall) return;

  var DB = 'xz-wall', STORE = 'wall', KEY = 'custom';
  var MAX = 2560;              // 长边上限（像素）
  var KEEP_BYTES = 700 * 1024; // 小图免压缩阈值
  var MAX_FILE = 40 * 1024 * 1024;
  var curBlob = null, curUrl = '', booted = false;

  function dbOpen() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('no-idb')); return; }
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error || new Error('idb')); };
    });
  }
  function tx(mode, fn) {
    return dbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, mode);
        var req = fn(t.objectStore(STORE));
        t.oncomplete = function () { resolve(req ? req.result : undefined); };
        t.onerror = function () { reject(t.error || new Error('tx')); };
        t.onabort = function () { reject(t.error || new Error('abort')); };
      });
    });
  }
  function dbGet() { return tx('readonly', function (s) { return s.get(KEY); }); }
  function dbPut(b) { return tx('readwrite', function (s) { return s.put(b, KEY); }); }
  function dbDel() { return tx('readwrite', function (s) { return s.delete(KEY); }); }

  function isCustom() { return document.documentElement.getAttribute('data-wall') === 'custom'; }

  function revoke() {
    if (curUrl) { try { URL.revokeObjectURL(curUrl); } catch (e) {} curUrl = ''; }
  }

  // 把当前自定义图挂到 html 的 --wall 上（仅当 data-wall=custom 时）
  function paint() {
    var d = document.documentElement;
    if (!isCustom() || !curUrl) return;
    d.style.setProperty('--wall', 'url("' + curUrl + '") center / cover no-repeat');
  }

  function applyBlob(blob) {
    revoke();
    curBlob = blob;
    curUrl = URL.createObjectURL(blob);
    paint();
    document.dispatchEvent(new CustomEvent('xz-wall', { detail: { url: curUrl, size: blob.size } }));
  }

  function fallback() {
    curBlob = null; curUrl = '';
    document.documentElement.style.removeProperty('--wall');
    if (isCustom()) {
      document.documentElement.setAttribute('data-wall', 'aunger');
      try {
        var s = JSON.parse(localStorage.getItem('xz.settings.v1') || '{}') || {};
        if (s.wall === 'custom') { s.wall = 'aunger'; localStorage.setItem('xz.settings.v1', JSON.stringify(s)); }
      } catch (e) {}
    }
    document.dispatchEvent(new CustomEvent('xz-wall', { detail: { url: '', size: 0 } }));
  }

  // 选图 → 压缩成可存的小 Blob。resolve({blob, w, h, origSize, size, compressed})
  function prepare(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || '')) { reject(new Error('notimage')); return; }
      if (file.size > MAX_FILE) { reject(new Error('toobig')); return; }
      var srcUrl = URL.createObjectURL(file);
      var done = false;
      function finish(img, w, h) {
        if (done) return; done = true;
        if (!w || !h) { URL.revokeObjectURL(srcUrl); reject(new Error('decode')); return; }
        // 小尺寸且已是压缩格式（含 gif 保留动画）：原样存
        if (file.size <= KEEP_BYTES && Math.max(w, h) <= MAX && /^image\/(jpeg|webp|gif)$/.test(file.type)) {
          URL.revokeObjectURL(srcUrl);
          resolve({ blob: file, w: w, h: h, origSize: file.size, size: file.size, compressed: false });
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
            resolve({ blob: blob, w: cw, h: ch, origSize: file.size, size: blob.size, compressed: true });
          }, 'image/webp', 0.85);
        } else {
          try {
            var data = c.toDataURL('image/jpeg', 0.85);
            var bin = atob(data.split(',')[1]);
            var arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            URL.revokeObjectURL(srcUrl);
            resolve({ blob: new Blob([arr], { type: 'image/jpeg' }), w: cw, h: ch, origSize: file.size, size: arr.length, compressed: true });
          } catch (e) { URL.revokeObjectURL(srcUrl); reject(new Error('encode')); }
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

  function put(blob) {
    return dbPut(blob).then(function () {
      curBlob = blob;
      applyBlob(blob);
      return { url: curUrl, size: blob.size };
    });
  }

  function remove() {
    revoke();
    curBlob = null;
    document.documentElement.style.removeProperty('--wall');
    document.dispatchEvent(new CustomEvent('xz-wall', { detail: { url: '', size: 0 } }));
    return dbDel().catch(function () {});
  }

  // 切回自定义壁纸时由 settings 调用：把已有图的 --wall 重新挂上
  function reapply() {
    if (curUrl) { paint(); return true; }
    return false;
  }

  function boot() {
    if (!isCustom()) { booted = true; return; }
    dbGet().then(function (b) {
      booted = true;
      if (document.documentElement.getAttribute('data-wall') !== 'custom') return;   // 读盘期间用户已换壁纸
      if (b && b.size) applyBlob(b); else fallback();
    }).catch(function () {
      booted = true;
      if (document.documentElement.getAttribute('data-wall') === 'custom') fallback();
    });
  }

  window.XZWall = {
    prepare: prepare,
    put: put,
    remove: remove,
    reapply: reapply,
    url: function () { return curUrl; },
    has: function () { return !!curBlob; },
    size: function () { return curBlob ? curBlob.size : 0; },
    booted: function () { return booted; }
  };

  boot();
})();
