// Aunger OS · 小工具：便签（Stickies）
// 每张便签是桌面上的独立浮动卡片，仿 macOS「便笺」：同色系标题栏 + 首行标题；
// 左上 ＋ 新建（多开）、右上 ⋯ 菜单（5 色/删除）、▾ 折叠；双击标题栏折叠/展开。
// 内容/位置/颜色/折叠状态存 localStorage，刷新后原样恢复。随桌面加载恢复，点「＋」或启动台新建。
(function () {
  if (window.XZNotes) return;

  var KEY = 'xz.stickies.v2';
  var COLORS = [
    ['yellow', '黄色'], ['pink', '粉色'], ['mint', '薄荷绿'], ['sky', '天蓝'], ['lilac', '淡紫']
  ];
  var W = 210, H = 180, CH = 30;
  var MIN_W = 150, MIN_H = 120, MAX_W = 560, MAX_H = 720;
  var Z_BASE = 120, Z_CAP = 849;
  var notes = [];
  var layer = null, zTop = Z_BASE, saveTimer = 0, openMenu = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function desk() { return document.querySelector('.desktop'); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(v, Math.max(lo, hi))); }
  function validColor(c) { return COLORS.some(function (x) { return x[0] === c; }); }
  function titleOf(n) {
    var line = String(n.text || '').split('\n')[0].trim();
    return line || '新便笺';
  }

  // 兼容旧版存的数据（v1 → v2）：首次迁移后清掉旧 key
  function migrate() {
    var out = [];
    try {
      var old = JSON.parse(localStorage.getItem('xz.stickies.v1') || 'null');
      if (Array.isArray(old)) out = old;
    } catch (e) {}
    localStorage.removeItem('xz.stickies.v1');
    return out;
  }

  function make() {
    var d = desk();
    var cw = d ? d.clientWidth : 1200, ch = d ? d.clientHeight : 700;
    var n = notes.length, off = (n % 6) * 28;
    return {
      id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text: '', color: 'yellow', collapsed: false, w: W, h: H,
      x: Math.round(clamp(cw / 2 - W / 2 + off - 70, 12, Math.max(12, cw - W - 12))),
      y: Math.round(clamp(72 + off, 8, Math.max(8, ch - H - 8)))
    };
  }

  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!Array.isArray(raw)) raw = migrate(); // 仅当 v2 不存在时才迁移 v1
    notes = Array.isArray(raw) ? raw.filter(function (n) { return n && typeof n.id === 'string'; }) : [];
    notes.forEach(function (n) {
      n.x = Number(n.x) || 0; n.y = Number(n.y) || 0;
      n.w = clamp(Number(n.w) || W, MIN_W, MAX_W);
      n.h = clamp(Number(n.h) || H, MIN_H, MAX_H);
      n.text = String(n.text || '');
      n.collapsed = !!n.collapsed;
      if (!validColor(n.color)) n.color = 'yellow';
    });
  }

  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {}
      try { document.dispatchEvent(new CustomEvent('xz-notes')); } catch (e) {}   // 桌面小组件「便签摘要」监听
    }, 120);
  }

  function bringFront(el) {
    zTop += 1;
    if (zTop > Z_CAP) {
      var all = [].slice.call(layer.querySelectorAll('.sticky'));
      all.sort(function (a, b) { return (parseInt(a.style.zIndex, 10) || 0) - (parseInt(b.style.zIndex, 10) || 0); });
      zTop = Z_BASE;
      all.forEach(function (x) { x.style.zIndex = ++zTop; });
    }
    el.style.zIndex = zTop;
  }

  function noteHtml(n) {
    var menu = COLORS.map(function (c) {
      return '<button type="button" class="st-color st-c-' + c[0] + (n.color === c[0] ? ' on' : '') +
        '" data-c="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '"></button>';
    }).join('');
    return '<div class="sticky st-' + n.color + (n.collapsed ? ' collapsed' : '') + '" data-id="' + esc(n.id) + '"' +
        ' style="left:' + n.x + 'px;top:' + n.y + 'px;width:' + n.w + 'px;height:' + (n.collapsed ? CH : n.h) + 'px">' +
      '<div class="st-head">' +
        '<button type="button" class="st-new" title="新建便签" aria-label="新建便签">＋</button>' +
        '<span class="st-title"><span class="st-title-txt">' + esc(titleOf(n)) + '</span>' +
          '<span class="st-title-time"></span></span>' +
        '<button type="button" class="st-fold" title="折叠/展开" aria-label="折叠或展开">' + (n.collapsed ? '▸' : '▾') + '</button>' +
        '<button type="button" class="st-more" title="颜色与删除" aria-label="颜色与删除">⋯</button>' +
        '<div class="st-menu" hidden>' +
          '<div class="st-menu-label">颜色</div>' +
          '<div class="st-colors">' + menu + '</div>' +
          '<div class="st-menu-sep"></div>' +
          '<button type="button" class="st-menu-about">注意事项</button>' +
          '<button type="button" class="st-menu-del">删除便笺</button>' +
        '</div>' +
      '</div>' +
      '<textarea class="st-body" placeholder="写点什么…（自动保存，刷新后仍在）" spellcheck="false" aria-label="便签内容"' + (n.collapsed ? ' tabindex="-1"' : '') + '></textarea>' +
        '<span class="st-resize" title="拖动调整大小" aria-label="拖动调整大小"></span>' +
    '</div>';
  }

  function setTitle(el, n) {
    var t = el.querySelector('.st-title-txt');
    if (t) t.textContent = titleOf(n);
    var tm = el.querySelector('.st-title-time');
    if (tm) tm.textContent = '';
  }

  function closeMenu() {
    if (openMenu) { openMenu.hidden = true; openMenu = null; }
  }

  // 「注意事项」说明卡：告知保存逻辑与丢失场景。挂在 body，不进桌面框选范围。
  function aboutEl() {
    if (aboutEl.node) return aboutEl.node;
    var el = document.createElement('div');
    el.className = 'st-about-mask';
    el.innerHTML =
      '<div class="st-about-card" role="dialog" aria-modal="true" aria-label="关于便签">' +
        '<div class="st-about-head">' +
          '<span class="st-about-ico">i</span><span>关于便签</span>' +
          '<button type="button" class="st-about-x" aria-label="关闭">×</button>' +
        '</div>' +
        '<div class="st-about-body">' +
          '<p class="st-about-lead">便签自动保存在<b>本机浏览器</b>里，一般关站、刷新、重启电脑都不会丢。请留意下面几种情况：</p>' +
          '<ul>' +
            '<li><b>会被清掉：</b>清理浏览器数据时若勾选「Cookie 及其他网站数据」，便签会一起被清除（只清「缓存图片」不受影响）。</li>' +
            '<li><b>无痕窗口：</b>关闭窗口后便签不保留。</li>' +
            '<li><b>不跨环境：</b>换浏览器、换设备不同步；本地与线上是两套独立存储，互不相通。</li>' +
          '</ul>' +
          '<p class="st-about-tip">重要内容请另行备份，别只存在便签里。</p>' +
        '</div>' +
        '<div class="st-about-foot"><button type="button" class="st-about-ok">知道了</button></div>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('.st-about-x') || e.target.closest('.st-about-ok')) closeAbout();
    });
    aboutEl.node = el;
    return el;
  }
  function openAbout() {
    var el = aboutEl();
    el.classList.add('open');
  }
  function closeAbout() {
    if (aboutEl.node) aboutEl.node.classList.remove('open');
  }

  function wireNote(el, n) {
    var head = el.querySelector('.st-head');
    var ta = el.querySelector('.st-body');
    ta.value = n.text;

    // 卡片置顶即可；关菜单交给下方全局 pointerdown 判断（点菜单内部时不能提前关，否则 click 落空）
    el.addEventListener('pointerdown', function () { bringFront(el); });
    ta.addEventListener('input', function () { n.text = ta.value; setTitle(el, n); save(); });

    // 头部拖拽（避开按钮与菜单）
    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button') || e.target.closest('.st-menu')) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      bringFront(el); closeMenu();
      var sx = e.clientX, sy = e.clientY, ox = n.x, oy = n.y;
      var d = desk();
      head.setPointerCapture(e.pointerId);
      function move(ev) {
        n.x = clamp(ox + ev.clientX - sx, 0, Math.max(0, d.clientWidth - el.offsetWidth));
        n.y = clamp(oy + ev.clientY - sy, 0, Math.max(0, d.clientHeight - el.offsetHeight));
        el.style.left = n.x + 'px';
        el.style.top = n.y + 'px';
      }
      function up(ev) {
        head.removeEventListener('pointermove', move);
        head.removeEventListener('pointerup', up);
        head.removeEventListener('pointercancel', up);
        if (head.hasPointerCapture && head.hasPointerCapture(ev.pointerId)) head.releasePointerCapture(ev.pointerId);
        save();
      }
      head.addEventListener('pointermove', move);
      head.addEventListener('pointerup', up);
      head.addEventListener('pointercancel', up);
    });

    // 右下角缩放手柄：拖动改宽高，存进 n.w/n.h
    var rz = el.querySelector('.st-resize');
    rz.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();
      e.preventDefault();
      bringFront(el);
      var sx = e.clientX, sy = e.clientY, sw = n.w, sh = n.h;
      var d = desk();
      rz.setPointerCapture(e.pointerId);
      function move(ev) {
        n.w = clamp(sw + ev.clientX - sx, MIN_W, Math.min(MAX_W, d.clientWidth - n.x));
        n.h = clamp(sh + ev.clientY - sy, MIN_H, Math.min(MAX_H, d.clientHeight - n.y));
        el.style.width = n.w + 'px';
        el.style.height = n.h + 'px';
      }
      function up(ev) {
        rz.removeEventListener('pointermove', move);
        rz.removeEventListener('pointerup', up);
        rz.removeEventListener('pointercancel', up);
        if (rz.hasPointerCapture && rz.hasPointerCapture(ev.pointerId)) rz.releasePointerCapture(ev.pointerId);
        save();
      }
      rz.addEventListener('pointermove', move);
      rz.addEventListener('pointerup', up);
      rz.addEventListener('pointercancel', up);
    });

    // 双击标题栏折叠/展开
    head.addEventListener('dblclick', function (e) {
      if (e.target.closest('button') || e.target.closest('.st-menu')) return;
      toggleFold(el, n);
    });

    // 按钮
    el.querySelector('.st-new').addEventListener('click', function (e) { e.stopPropagation(); create(); });
    el.querySelector('.st-fold').addEventListener('click', function (e) { e.stopPropagation(); toggleFold(el, n); });
    el.querySelector('.st-more').addEventListener('click', function (e) {
      e.stopPropagation();
      var menu = el.querySelector('.st-menu');
      var wasOpen = !menu.hidden;
      closeMenu();
      if (!wasOpen) { menu.hidden = false; openMenu = menu; }
    });
    el.querySelector('.st-menu').addEventListener('click', function (e) {
      e.stopPropagation();
      var c = e.target.closest('.st-color');
      if (c) {
        var col = c.getAttribute('data-c');
        if (col && col !== n.color) {
          el.classList.remove('st-' + n.color);
          el.classList.add('st-' + col);
          n.color = col;
          [].forEach.call(el.querySelectorAll('.st-color'), function (d) {
            d.classList.toggle('on', d.getAttribute('data-c') === col);
          });
          save();
        }
        closeMenu();
        return;
      }
      if (e.target.closest('.st-menu-about')) { closeMenu(); openAbout(); return; }
      if (e.target.closest('.st-menu-del')) {
        notes = notes.filter(function (x) { return x.id !== n.id; });
        save();
        el.remove();
        closeMenu();
      }
    });
  }

  function toggleFold(el, n) {
    n.collapsed = !n.collapsed;
    el.classList.toggle('collapsed', n.collapsed);
    el.style.height = (n.collapsed ? CH : n.h) + 'px';
    el.querySelector('.st-fold').textContent = n.collapsed ? '▸' : '▾';
    el.querySelector('.st-body').tabIndex = n.collapsed ? -1 : 0;
    save();
  }

  function renderOne(n) {
    var wrap = document.createElement('div');
    wrap.innerHTML = noteHtml(n);
    var node = wrap.firstChild;
    layer.appendChild(node);
    wireNote(node, n);
    return node;
  }

  function restoreAll() {
    layer = desk();
    if (!layer) return;
    load();
    notes.forEach(function (n) {
      n.x = clamp(n.x, 0, Math.max(0, layer.clientWidth - n.w));
      n.y = clamp(n.y, 0, Math.max(0, layer.clientHeight - (n.collapsed ? CH : n.h)));
    });
    [].forEach.call(layer.querySelectorAll('.sticky'), function (x) { x.remove(); });
    notes.forEach(renderOne);
  }

  function create() {
    if (!layer) restoreAll();
    if (!layer) return null;
    var n = make();
    notes.push(n);
    save();
    var el = renderOne(n);
    bringFront(el);
    if (!n.collapsed) el.querySelector('.st-body').focus();
    return el;
  }

  // 定位并置顶某张已有便签（桌面小组件「便签摘要」点某一行时调用）：折叠则展开 + 短暂高亮描边
  function focusNote(id) {
    if (!layer) restoreAll();
    if (!layer || !id) return false;
    var found = null;
    [].forEach.call(layer.querySelectorAll('.sticky'), function (x) {
      if (x.getAttribute('data-id') === id) found = x;
    });
    if (!found) { restoreAll(); [].forEach.call(layer.querySelectorAll('.sticky'), function (x) { if (x.getAttribute('data-id') === id) found = x; }); }
    if (!found) return false;
    var n = notes.filter(function (x) { return x.id === id; })[0];
    if (n && n.collapsed) toggleFold(found, n);
    bringFront(found);
    found.classList.remove('st-flash');
    void found.offsetWidth;   // 重启动画
    found.classList.add('st-flash');
    clearTimeout(focusNote.timer);
    focusNote.timer = setTimeout(function () { found.classList.remove('st-flash'); }, 1200);
    return true;
  }

  window.XZNotes = { open: create, restore: restoreAll, focus: focusNote };

  document.addEventListener('pointerdown', function (e) {
    if (openMenu && !e.target.closest('.st-menu') && !e.target.closest('.st-more')) closeMenu();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && aboutEl.node && aboutEl.node.classList.contains('open')) closeAbout();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', restoreAll, { once: true });
  } else {
    restoreAll();
  }
})();
