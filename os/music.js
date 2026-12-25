// Aunger OS · 应用：Ausic（电脑端外壳；播放器即独立项目 Ausic，aunger01/Ausic 为上游，os/music/ 为同源镜像）
// 播放器本体在 os/music/（与手机端共用同一份静态页面：在线搜索 / 自定义音源 / 本地音乐 / 滚动歌词 / 浅深主题）。
// 外壳只做三件事：启动台懒加载本脚本 → 开窗口用 iframe 承载 → 把 OS 当前主题同步给播放器
// （首帧用 #theme=dark|light 写进 hash，不进请求、离线缓存按无 hash 命中；之后设置变更走 postMessage 实时切换）。
(function () {
  if (window.XZMusic) return;

  // os/music/index.html 的版本戳（与手机端 ios/apps.js 里同一串，改播放器任何文件都要递增，iframe URL 换新缓存随之失效）
  var SRC = 'os/music/index.html?v=20261225-43';

  function osTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function html() {
    return '<div class="ms-app">' +
      '<iframe class="ms-frame" title="Ausic" allow="autoplay; fullscreen; clipboard-write"></iframe>' +
    '</div>';
  }

  function wire(el) {
    var frame = el.querySelector('.ms-frame');
    function pushTheme() {
      try {
        if (frame.contentWindow) frame.contentWindow.postMessage({ type: 'xz-theme', theme: osTheme() }, location.origin);
      } catch (e) {}
    }
    function onSettings() {
      if (!el.isConnected) { document.removeEventListener('xz-settings', onSettings); return; }
      pushTheme();
    }
    frame.addEventListener('load', pushTheme);
    document.addEventListener('xz-settings', onSettings);
    frame.src = SRC + '#theme=' + osTheme();
  }

  function openMusic() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('music', 'Ausic', html(), { klass: 'app-music', width: 1180, height: 700 });
    if (!el) return null;
    if (!el.__mWired) { el.__mWired = true; wire(el); }
    return el;
  }

  window.XZMusic = { open: openMusic };
})();
