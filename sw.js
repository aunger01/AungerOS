/* Aunger OS · 离线缓存 Service Worker
 * 铁律：
 *  1) 开关关闭时——不调用 respondWith、不碰任何请求，浏览器走原生网络，与未装 SW 完全一致。
 *  2) 只接管同源 GET；第三方（豆包/元宝/外链）一律放行、不缓存。
 *  3) 缓存只写 xz-offline-* 命名空间，activate/sync 按版本清理旧缓存；绝不触碰壁纸(IndexedDB)与便签/设置(localStorage)。
 *  4) 导航请求 network-first（有网拿最新，不落后线上），静态资源 cache-first（带 ?v= 戳，天然版本化）。
 *  5) 状态由受控页面每次加载时 sync 注入（SW 被终止重启后默认放行，安全降级）。
 */
(function () {
  'use strict';

  var PREFIX = 'xz-offline-';
  var enabled = false;      // 默认关：宁可放行，不可误接管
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

  // 导航：有网走网络保证最新，断网回退缓存壳
  async function networkFirst(req) {
    try {
      var res = await fetch(req);
      if (res && res.ok && curCache) {
        try {
          var c = await caches.open(curCache);
          await c.put(req, res.clone());
        } catch (e) {}
      }
      return res;
    } catch (e) {
      var hit = await findCached(req);
      if (hit) return hit;
      // 断网且未缓存：返回简洁离线提示，而不是浏览器默认错误页
      return new Response(
        '<!doctype html><meta charset="utf-8"><title>离线</title>' +
        '<div style="font:14px/1.7 system-ui;background:#12141c;color:#e8e8ee;min-height:100vh;' +
        'display:flex;align-items:center;justify-content:center;text-align:center">' +
        '<div><div style="font-size:34px;margin-bottom:12px">📴</div>' +
        '当前离线，且此页面尚未下载。<br>联网打开并下载后即可离线使用。</div></div>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }
  }

  // 静态资源：带 ?v= 戳，缓存优先；未缓存走网络（离线则失败，交给页面提示）
  async function cacheFirst(req) {
    var hit = await findCached(req);
    if (hit) return hit;
    return fetch(req);
  }

  self.addEventListener('install', function (e) {
    // 不在 install 阶段预下载任何资源——下载由用户显式触发（一键/逐项）。
    self.skipWaiting();
  });

  self.addEventListener('activate', function (e) {
    e.waitUntil((async function () {
      var names = await caches.keys();
      await Promise.all(names.filter(function (n) {
        return n.indexOf(PREFIX) === 0 && (!curCache || n !== curCache);
      }).map(function (n) { return caches.delete(n); }));
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', function (e) {
    var req = e.request;
    // —— 硬约束：开关关闭，完全放行 ——
    if (!enabled) return;
    if (req.method !== 'GET') return;
    if (!isSameOrigin(req.url)) return; // 第三方一律不碰

    var isNav = req.mode === 'navigate';
    e.respondWith(isNav ? networkFirst(req) : cacheFirst(req));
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
      // 页面每次加载/开启时调用：注入开关状态与当前缓存名，并回收旧版本缓存
      enabled = !!d.on;
      curCache = d.version ? (PREFIX + d.version) : '';
      e.waitUntil((async function () {
        var names = await caches.keys();
        await Promise.all(names.filter(function (n) {
          return n.indexOf(PREFIX) === 0 && n !== curCache;
        }).map(function (n) { return caches.delete(n); }));
        reply(e, { type: 'synced', on: enabled, cache: curCache });
      })());
      return;
    }

    if (type === 'toggle') {
      enabled = !!d.on;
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
      reply(e, { type: 'status', on: enabled, cache: curCache });
      return;
    }
  });
})();
