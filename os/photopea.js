// Aunger OS · 应用：Photopea（官方在线图像编辑器，iframe 嵌入）
// 纯静态零依赖：窗口由 XZWM 管理，脚本与 iframe 都等启动台点开时才创建，不拖慢 OS 首屏。
// 官方 API 文档：https://www.photopea.com/api/ —— URL 带 # 才会跳过官网落地页直接进编辑器。
// 窗口默认铺满桌面（模拟点击绿灯）：编辑器面板多，空间小会被官方折叠成窄条，最大化最稳妥。
(function () {
  if (window.XZPhotopea) return;

  var HOME = 'https://www.photopea.com/';
  var SRC = 'https://www.photopea.com/#%7B%7D';

  function barHtml() {
    return '<span class="win-title p-title">Photopea</span>' +
      '<button type="button" class="p-ext" title="在浏览器新标签打开 Photopea 官方站">新标签打开' +
        '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 2.4h5.4v5.4M9.4 2.6 2.6 9.4"/></svg>' +
      '</button>';
  }

  function html() {
    return '<div class="p-app">' +
      '<div class="p-load">' +
        '<span class="p-spin" aria-hidden="true"></span>' +
        '<b>Photopea</b>' +
        '<span class="p-tip">正在从官方站加载在线编辑器，首次打开约 5–10 秒</span>' +
        '<span class="p-tip p-alt">加载不出来？<a href="' + HOME + '" target="_blank" rel="noopener">在新标签打开</a></span>' +
        '<span class="p-tip p-warn">若编辑器只占左半边、右侧空白，多为浏览器广告拦截插件所致，可将 photopea.com 加入白名单</span>' +
      '</div>' +
      '<iframe class="p-frame" title="Photopea 在线图像编辑器" src="' + SRC + '" allow="clipboard-read; clipboard-write; fullscreen" allowfullscreen></iframe>' +
    '</div>';
  }

  function wire(el) {
    var app = el.querySelector('.p-app');
    var frame = el.querySelector('.p-frame');
    function ready() { if (el.isConnected) app.classList.add('ready'); }
    // iframe 的 load 偶发偏晚（编辑器脚本是 onload 后才注入），给两个触发口：
    // 1) load 后略缓一下撤掉占位；2) 最多遮 5 秒，之后露出官方自己的暗色加载画面
    frame.addEventListener('load', function () { setTimeout(function () { if (el.isConnected) app.classList.add('ready'); }, 300); });
    setTimeout(ready, 5000);

    // 标题栏「新标签打开」：pointerdown 必须拦住，否则窗口拖拽的 setPointerCapture 会吞掉 click
    var ext = el.querySelector('.p-ext');
    if (ext) {
      ext.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      ext.addEventListener('click', function (e) {
        e.stopPropagation();
        window.open(HOME, '_blank', 'noopener');
      });
    }
  }

  function openPhotopea() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('photopea', 'Photopea', html(), { klass: 'app-pp', width: 1180, height: 720, barHtml: barHtml() });
    if (!el) return null;
    if (!el.__pWired) {
      el.__pWired = true;
      wire(el);
      // 默认最大化：借窗口自带绿灯按钮走同一套 toggleMax（会记住 1180×720 作为还原尺寸）。
      // 必须等入场缩放动画（0.18s，scale .96→1）落定再点，否则 toggleMax 量到的 rect 是缩小后的
      var mx = el.querySelector('.t-max');
      setTimeout(function () {
        if (el.isConnected && mx && !el.classList.contains('max')) mx.click();
      }, 220);
    }
    return el;
  }

  window.XZPhotopea = { open: openPhotopea };
})();
