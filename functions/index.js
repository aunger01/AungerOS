// Cloudflare Pages Functions · 根路径边缘分流
// 只接管 "/"，静态资源不经过函数，不产生额外开销。
// 作用：手机/桌面在边缘直接 302，省掉「先下发跳转页再执行 JS」的一次往返，且首屏不闪。
// 兜底：/index.html 仍保留原 JS 分流，函数未生效时照旧可用。

export async function onRequestGet(context) {
  const { request } = context;
  const url = new URL(request.url);
  const q = url.search || '';
  const forceIos = /[?&]ios=1/.test(q);
  const forceMac = /[?&]mac=1/.test(q);
  const ua = request.headers.get('user-agent') || '';

  // 与 index.html 保持同一判定：iPhone/iPod、安卓手机（含 Mobile 标记）走移动版
  const mobileUA = /iPhone|iPod|Android.*Mobile/i.test(ua);

  const target = forceIos ? '/mobile' : (forceMac ? '/desktop' : (mobileUA ? '/mobile' : '/desktop'));
  return Response.redirect(url.origin + target + q + url.hash, 302);
}
