// Aunger OS · 系统卷（2026-12-25 二期第 1 批）：系统组件目录 + 保护白名单 + 可卸载/还原状态
// 双端共用（desktop.html / mobile.html 都引入），纯数据与状态，不碰 DOM。
// 设计：系统组件 = 启动台/主屏上的内置应用与小游戏；「系统保护白名单」里的组件不可卸载；
// 其余组件可「卸载」（只从界面隐藏，不删数据、不删源码，离线清单与静态文件原样保留），
// 每次卸载/还原都会改写 localStorage['xz.sysvol.v1'] 并在 document 派发 'xz-sysvol' 事件，
// 启动台 / 程序坞 / 手机主屏 / 系统设置 / 访达系统卷 监听该事件刷新。
(function () {
  if (window.XZSysVol) return;

  var KEY = 'xz.sysvol.v1';   // { desktop: [id...], mobile: [key...] }  —— 已卸载的组件 id

  // [key, 名称, 类别]；key 与桌面 launchpad appKey / 程序坞 id、手机 APP_MANIFEST.k 对齐
  var CATS = { sys: '系统', tool: '工具', game: '游戏', link: '外链' };

  var DESKTOP = [
    ['launchpad', '启动台', 'sys'], ['doc', '访达', 'sys'], ['fx', 'Safari', 'sys'],
    ['term', '终端', 'sys'], ['team', '通讯录', 'sys'], ['settings', '系统设置', 'sys'],
    ['calc', '计算器', 'tool'], ['notes', '便签', 'tool'], ['clock', '时钟', 'tool'], ['music', 'Ausic', 'tool'],
    ['solitaire', '纸牌', 'game'], ['doodle', '涂鸦板', 'game'], ['pp', 'Photopea', 'tool'],
    ['g2048', '2048', 'game'], ['snake', '贪吃蛇', 'game'], ['mines', '扫雷', 'game'], ['tetris', '俄罗斯方块', 'game'],
    ['gomoku', '五子棋', 'game'], ['catchcat', '围住小猫', 'game'], ['sudoku', '数独', 'game'],
    ['sokoban', '推箱子', 'game'], ['lianlian', '连连看', 'game'], ['othello', '黑白棋', 'game'],
    ['match3', '消消乐', 'game'], ['chess', '国际象棋', 'game'], ['xiangqi', '中国象棋', 'game'],
    ['zhsl', '召唤神龙', 'game'], ['heli', '直升飞机', 'game'], ['plane', '飞机大战', 'game'],
    ['tyt', '跳一跳', 'game'], ['dxg', '合成大西瓜', 'game'], ['donkey', '驴子跳', 'game'],
    ['doubao', '豆包', 'link'], ['yuanbao', '元宝搜索', 'link']
  ];

  // 系统保护白名单：OS 外壳必需，拒绝卸载（uninstall() 返回 false 并派发 xz-sysvol-denied）
  // 注：通讯录（team）按圣上 2026-12-25 谕「也是广告」移出白名单，可卸载
  var PROTECTED = {
    desktop: { launchpad: 1, doc: 1, fx: 1, term: 1, settings: 1 },
    mobile: { doc: 1, fx: 1, term: 1, settings: 1 }
  };

  var MOBILE = [
    ['team', '通讯录', 'sys'], ['doc', '文件', 'sys'], ['fx', 'Safari', 'sys'], ['term', '终端', 'sys'], ['settings', '设置', 'sys'],
    ['music', 'Ausic', 'tool'], ['calc', '计算器', 'tool'], ['notes', '便签', 'tool'], ['clock', '时钟', 'tool'],
    ['doodle', '涂鸦板', 'game'],
    ['g2048', '2048', 'game'], ['gsnake', '贪吃蛇', 'game'], ['mines', '扫雷', 'game'], ['gtetris', '俄罗斯方块', 'game'],
    ['ggomoku', '五子棋', 'game'], ['gcatchcat', '围住小猫', 'game'], ['gsudoku', '数独', 'game'],
    ['match3', '消消乐', 'game'], ['chess', '国际象棋', 'game'], ['xiangqi', '中国象棋', 'game'],
    ['lianlian', '连连看', 'game'], ['sokoban', '推箱子', 'game'], ['othello', '黑白棋', 'game'],
    ['heli', '直升飞机', 'game'], ['plane', '飞机大战', 'game'], ['donkey', '驴子跳', 'game'],
    ['tyt', '跳一跳', 'game'], ['dxg', '合成大西瓜', 'game'], ['zhsl', '召唤神龙', 'game'],
    ['doubao', '豆包', 'link'], ['yuanbao', '元宝搜索', 'link']
  ];

  var RAW = { desktop: DESKTOP, mobile: MOBILE };

  function catName(c) { return CATS[c] || c; }
  function valid(plat) { return plat === 'desktop' || plat === 'mobile'; }

  function readAll() {
    var o = null;
    try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!o || typeof o !== 'object') o = {};
    return { desktop: Array.isArray(o.desktop) ? o.desktop : [], mobile: Array.isArray(o.mobile) ? o.mobile : [] };
  }
  function writeAll(o) {
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }
  function known(plat, key) {
    if (!valid(plat)) return false;
    for (var i = 0; i < RAW[plat].length; i++) if (RAW[plat][i][0] === key) return true;
    return false;
  }
  function fire(detail) {
    try { document.dispatchEvent(new CustomEvent('xz-sysvol', { detail: detail || {} })); } catch (e) {}
  }
  function isProtected(plat, key) {
    return !!(valid(plat) && PROTECTED[plat][key]);
  }
  function offList(plat) {
    if (!valid(plat)) return [];
    return readAll()[plat].filter(function (k) { return known(plat, k) && !isProtected(plat, k); });
  }
  function isOff(plat, key) {
    return offList(plat).indexOf(key) > -1;
  }

  // 系统卷清单（按目录顺序）：[{key,name,cat,catName,prot,off}]
  function list(plat) {
    if (!valid(plat)) return [];
    var offs = offList(plat);
    return RAW[plat].map(function (r) {
      return { key: r[0], name: r[1], cat: r[2], catName: catName(r[2]), prot: isProtected(plat, r[0]), off: offs.indexOf(r[0]) > -1 };
    });
  }

  function stats(plat) {
    var l = list(plat), prot = 0, off = 0;
    l.forEach(function (it) { if (it.prot) prot += 1; if (it.off) off += 1; });
    return { total: l.length, prot: prot, removable: l.length - prot, off: off, installed: l.length - off };
  }

  function uninstall(plat, key) {
    if (!known(plat, key)) return false;
    if (isProtected(plat, key)) { fire({ type: 'denied', plat: plat, key: key }); return false; }
    var all = readAll(), cur = all[plat].filter(function (k) { return known(plat, k) && !isProtected(plat, k); });
    if (cur.indexOf(key) < 0) cur.push(key);
    all[plat] = cur;
    writeAll(all);
    fire({ type: 'uninstall', plat: plat, key: key });
    return true;
  }
  function install(plat, key) {
    if (!known(plat, key)) return false;
    var all = readAll();
    var cur = all[plat].filter(function (k) { return k !== key; });
    all[plat] = cur;
    writeAll(all);
    fire({ type: 'install', plat: plat, key: key });
    return true;
  }
  // 一键还原：清空该端卸载记录（全部系统组件回到已安装状态）
  function restoreAll(plat) {
    if (!valid(plat)) return 0;
    var all = readAll(), n = offList(plat).length;
    all[plat] = [];
    writeAll(all);
    fire({ type: 'restore', plat: plat, n: n });
    return n;
  }

  window.XZSysVol = {
    KEY: KEY,
    list: list,
    stats: stats,
    isProtected: isProtected,
    isOff: isOff,
    offList: offList,
    uninstall: uninstall,
    install: install,
    restoreAll: restoreAll
  };
})();
