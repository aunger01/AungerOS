/* Aunger OS · 离线缓存 Service Worker（乙案：无开关，缓存本身即状态）
 * 铁律：
 *  1) 始终只接管同源 GET；第三方（豆包/元宝/外链）一律放行、不缓存。
 *  2) 缓存只写 xz-offline-* 命名空间，activate/sync 按版本清理旧缓存；绝不触碰壁纸(IndexedDB)与便签/设置(localStorage)。
 *  3) 导航请求 network-first（有网拿最新，不落后线上），静态资源 cache-first（带 ?v= 戳，天然版本化）。
 *  4) 没有"开关"：缓存里有资源=离线可用，缓存为空=自动全走网络、与未安装 SW 完全一致。
 *  5) 顺手缓存（2026-12-22 加）：静态资源/页面没命中缓存时联网拿到 200 响应后顺带写入当前版本缓存——
 *     用户没点「下载」，只要正常打开过页面/功能，用到的资源也会自动存下，断网同样能开；
 *     面板按缓存真实内容判定「已下载」，清单升版后新缓存为空=回到未下载，再打开功能又自动攒回来。
 */
(function () {
  'use strict';

  var PREFIX = 'xz-offline-';
  var curCache = '';        // 由页面 sync 注入：PREFIX + 清单版本

  function isSameOrigin(url) {
    try { return new URL(url, self.location.origin).origin === self.location.origin; }
    catch (e) { return false; }
  }

  // 在全部离线缓存里找命中；优先当前版本缓存
  async function findCached(req) {
    var names = await caches.keys();
    var mine = names.filter(function (n) { return n.indexOf(PREFIX) === 0; });
    if (!mine.length) return null;
    var ordered = [];
    if (curCache && mine.indexOf(curCache) !== -1) ordered.push(curCache);
    mine.forEach(function (n) { if (n !== curCache) ordered.push(n); });
    for (var i = 0; i < ordered.length; i++) {
      var c = await caches.open(ordered[i]);
      var hit = await c.match(req);
      if (hit) return hit;
      // 召唤神龙 iframe（/ios/zhsl/）：入口页带 ?inv=&diff=&_t= 运行时参数，而离线包按无参 URL 存，
      // 仅对该目录放宽查询串匹配；?v= 版本化资源仍走上面的精确匹配，避免误拿旧版本。
      try {
        if (new URL(req.url).pathname.indexOf('/ios/zhsl/') === 0) {
          hit = await c.match(req, { ignoreSearch: true });
          if (hit) return hit;
        }
      } catch (e) {}
    }
    return null;
  }

  // 顺手缓存：把联网拿到的干净响应写入当前版本缓存。
  // 只收同源 200（basic）、非 Range 片段（视频/音频 206 不存）；curCache 为空（尚未 sync）不写。
  // 写盘交给 waitUntil，不阻塞本次响应返回。
  function remember(e, req, res) {
    try {
      if (!curCache || !res || res.status !== 200 || res.type !== 'basic') return;
      if (req.headers && req.headers.has('range')) return;
      var copy = res.clone();
      var job = caches.open(curCache)
        .then(function (c) { return c.put(req, copy); })
        .catch(function () {});
      if (e && e.waitUntil) e.waitUntil(job);
    } catch (x) {}
  }

  // 导航：有网走网络保证最新，断网回退缓存壳；联网拿到的页面顺手存入当前版本缓存
  async function networkFirst(req, e) {
    try {
      var res = await fetch(req);
      if (res && res.ok) remember(e, req, res);
      return res;
    } catch (err) {
      var hit = await findCached(req);
      if (hit) return hit;
      // 断网且未缓存：返回简洁离线提示，而不是浏览器默认错误页
      return new Response(
        '<!doctype html><meta charset="utf-8"><title>离线</title>' +
        '<div style="font:14px/1.7 system-ui;background:#12141c;color:#e8e8ee;min-height:100vh;' +
        'display:flex;align-items:center;justify-content:center;text-align:center">' +
        '<div><div style="font-size:34px;margin-bottom:12px">📴</div>' +
        '当前离线，且本站内容尚未下载。<br>联网打开离线缓存面板、下载后即可离线使用。</div></div>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }
  }

  // 静态资源：缓存优先；没命中就联网，并把拿到的资源顺手存下（下次断网也能开）
  async function cacheFirst(req, e) {
    var hit = await findCached(req);
    if (hit) return hit;
    var res = await fetch(req);
    remember(e, req, res);
    return res;
  }

  self.addEventListener('install', function (e) {
    // 不在 install 阶段预下载任何资源——日常打开时顺手存（见 remember），或用面板「下载」一次存全。
    self.skipWaiting();
  });

  self.addEventListener('activate', function (e) {
    e.waitUntil((async function () {
      // 版本未注入时（SW 先激活、页面还没 sync）绝不删缓存，避免误清用户已下载内容
      if (curCache) {
        var names = await caches.keys();
        await Promise.all(names.filter(function (n) {
          return n.indexOf(PREFIX) === 0 && n !== curCache;
        }).map(function (n) { return caches.delete(n); }));
      }
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    if (!isSameOrigin(req.url)) return; // 第三方一律不碰

    var isNav = req.mode === 'navigate';
    e.respondWith(isNav ? networkFirst(req, e) : cacheFirst(req, e));
  });

  // 统一回传：优先用 MessagePort，否则回 source
  function reply(e, data) {
    if (e.ports && e.ports[0]) { try { e.ports[0].postMessage(data); return; } catch (x) {} }
    if (e.source) { try { e.source.postMessage(data); } catch (x) {} }
  }

  self.addEventListener('message', function (e) {
    var d = e.data || {};
    var type = d.type;

    if (type === 'sync') {
      // 页面每次加载调用：注入当前缓存名，并回收旧版本缓存
      curCache = d.version ? (PREFIX + d.version) : '';
      if (curCache) {
        e.waitUntil((async function () {
          var names = await caches.keys();
          await Promise.all(names.filter(function (n) {
            return n.indexOf(PREFIX) === 0 && n !== curCache;
          }).map(function (n) { return caches.delete(n); }));
        })());
      }
      reply(e, { type: 'synced', cache: curCache });
      return;
    }

    if (type === 'clear') {
      // 分级清理：只删离线缓存命名空间，绝不触碰其它存储
      e.waitUntil((async function () {
        var names = await caches.keys();
        await Promise.all(names.filter(function (n) {
          return n.indexOf(PREFIX) === 0;
        }).map(function (n) { return caches.delete(n); }));
        reply(e, { type: 'cleared', scope: 'offline' });
      })());
      return;
    }

    if (type === 'status') {
      reply(e, { type: 'status', cache: curCache });
      return;
    }
  });
})();
