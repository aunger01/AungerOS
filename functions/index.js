// Cloudflare Pages Functions · 根路径边缘分流
// 只接管 "/"，静态资源不经过函数，不产生额外开销。
// 作用：按 UA 在边缘直接下发对应页面正文（200），省掉一次跳转往返，首屏不闪。
//
// 为什么必须返回 200 而不是 302：
//   iOS Safari「添加到主屏幕」会重新请求入口 URL 抓取 apple-touch-icon / manifest，
//   遇 302 重定向直接放弃，回退成「首字母占位图」；
//   且 iOS 16.4+ 明确要求 manifest 的 start_url 返回 200。
export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const q = url.search || '';
  const forceIos = /[?&]ios=1/.test(q);
  const forceMac = /[?&]mac=1/.test(q);
  const ua = request.headers.get('user-agent') || '';

  // 与 index.html 保持同一判定：iPhone/iPod、安卓手机（含 Mobile 标记）走移动版
  const mobileUA = /iPhone|iPod|Android.*Mobile/i.test(ua);

  const target = forceIos ? '/mobile' : (forceMac ? '/desktop' : (mobileUA ? '/mobile' : '/desktop'));

  // 以 200 下发目标页正文；URL 仍是 "/"，页内相对路径 os/... 解析为 /os/...，正确
  try {
    const res = await env.ASSETS.fetch(String(new URL(target, url.origin)));
    if (res.status === 200) return res;
  } catch (_) {}
  // 兜底：取不到静态资源时退回原 302，保证站点可用
  return Response.redirect(url.origin + target + q + url.hash, 302);
}
