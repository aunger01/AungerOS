/* Claude Fable / Claude Design 案例集页：数据取自 ../cases.js（window.XZCases），不另存一份
   独立打开 → 走原生链接；被 Safari 内嵌 → 请外层开新标签（同源 postMessage） */
(function () {
  var kind = document.body.getAttribute('data-kind') || 'fable';
  var list = (window.XZCases || {})[kind] || [];
  var grid = document.getElementById('cs-grid');
  var countEl = document.getElementById('cs-count');
  if (countEl) countEl.textContent = list.length;
  if (!grid) return;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  grid.innerHTML = list.map(function (c, i) {
    var href = String(c.url || '').replace(/^os\/case-sites\//, '');      // 相对本页：fable/xxx/index.html
    var cover = String(c.cover || '').replace(/^os\/cases\//, '../cases/'); // 相对本页：../cases/xxx.webp
    return '<a class="cs-card" href="' + esc(href) + '" data-case-title="' + esc(c.title) + '">' +
      '<span class="cov"><img src="' + esc(cover) + '" alt="" loading="lazy" decoding="async" /></span>' +
      '<span class="cs-row"><span class="cs-idx">CASE ' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="nm">' + esc(c.title) + '</span><span class="cs-go">→</span></span></a>';
  }).join('');

  if (window.parent === window) return;   // 独立打开：原生 href 直接跳案例页
  document.addEventListener('click', function (e) {
    var a = e.target.closest('.cs-card');
    if (!a) return;
    e.preventDefault();
    try {
      window.parent.postMessage({
        __aungerTab: 1,
        url: new URL(a.getAttribute('href'), location.href).href,
        title: a.getAttribute('data-case-title') || a.textContent.trim(),
        from: kind
      }, '*');
    } catch (err) {}
  });
})();
