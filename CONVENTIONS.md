# Aunger OS · 双端开发规范与源码导读

> **读者**：要动这个仓库的人或 AI。目标很具体——**读完这一份，打开源码就知道电脑端和手机端分别是怎么搭的、新功能该往哪边写、按什么套路写**。
> 与 [`MAINTENANCE.md`](MAINTENANCE.md) 的分工：本文讲「**怎么读、怎么写、写在哪**」；MAINTENANCE 讲「**怎么发、怎么验、哪里有坑**」。发版流程、版本号对照表、已知坑一律以 MAINTENANCE 为准。
> **最后核对**：2026-12-25（**二期第 1~2 批：系统卷双端 + 二期收尾删除 `collections.js` / `content.js` / `covers/` / `gen_collections.py`**，详见 MAINTENANCE §7.3b 与 §6 顶部；**二期第 0 批：访达去外链化 · 清爽默认开启 · 扫码入口下线**：访达两端纯文件化（OS磁盘 / 废纸篓 / 本机），删 `qrwx/qrsph`、`showQr/QRS`、`videosScr/scr-videos`、`XZCollections` 消费者；两页不再加载 `collections.js` / `content.js`；清爽默认 `fxBlank:true` / `fresh:true` / `frOn()` 默认真，目标仅 `team`，迁移键 `xz.settings.freshv2` / `xz.fresh.ios.v2`；终端改走 `XZFS`；全站戳 `20261225-52`、离线清单 `20261225-f40672`（254 项），详见 MAINTENANCE 顶部与 §7.2 / §7.3 / §8）。
> **项目来源**：基于 [`chuspeeism/xiaozao-os`](https://github.com/chuspeeism/xiaozao-os)（「小灶 OS」，MIT）二次开发，现已独立演进为 Aunger OS。下文所述 `os/`、`ios/` 架构与工具链均为本站重写后的现状，与上游已大不相同；来源与许可声明见 README「来源与协议」。

---

## 1. 一眼看懂两端

不用打包、不用框架、不用 ES Module。每个页面就是「一份 HTML + 若干经典 `<script>` + 若干 CSS」，全局对象用 `window.XZ*` 打招呼。

| | 电脑端（macOS） | 手机端（iOS） |
|---|---|---|
| 入口页 | `desktop.html` | `mobile.html` |
| 逻辑总入口 | `os/apps.js`（应用注册表 + 访达 + Safari）、`os/wm.js`（窗口管理） | `ios/apps.js`（**单文件**，一个 IIFE 管全部） |
| 样式 | `os/os.css` → `os/appstyles.css` → `os/miniapps.css` | `ios/ios.css` → `ios/ios26.css`（**顺序不可换**，后者追加覆盖） |
| 运行模型 | **多窗口**：每个 App 是一个可拖动/缩放/最小化的 `.window` | **单屏全屏栈**：每个 App/页面是一个 `.scr`，点图标放大进来、返回键缩回去 |
| 入口导航 | 锁屏 → 桌面 ＋ 菜单栏 ＋ Dock ＋ 启动台（Launchpad） | 锁屏 → 主屏（`.home` 图标宫格）＋ 底栏 `.dockbar` |
| 装 App 的方式 | `desktop.html` 有 **DOM 壳**（菜单栏/Dock 占位/启动台），`os/*.js` 各自注册 | `mobile.html` 直接写死主屏图标（`data-act` / `data-fxapp`；`data-qr` 扫码写法 2026-12-25 已删），屏本体由 `ios/apps.js` 拼字符串后注入 `#screens` |
| 数据 | `os/cases.js`（`mobile.html` 加载）与访达/文件 App 的 `XZFS`（`os/fs.js`，OS磁盘）；旧外链数据层 `os/collections.js` / `os/content.js` 已删（2026-12-25 二期收尾），全站无引用 | 同左 |
| 状态持久化 | `localStorage`（键统一 `xz.*.v1`）+ IndexedDB（自定义壁纸）；刷新恢复 | 文件/仿 Safari（标签、历史）等进屏状态仍在内存；**有本地持久化的**：便签 `xz.notes.ios.v1`、时钟城市 `xz.clock.ios.cities`、设置与自选壁纸 `xz.settings.ios.v1` ＋ IndexedDB `xz-wall-ios`、小游戏存档与最佳成绩 `xz.<游戏>.ios.v1` / `xz.sudoku.ios.best`（均与桌面键隔离），刷新续存 |
| 脚本加载 | `desktop.html` 同步加载常驻脚本；小工具经启动台**懒加载** | 全部同步加载，`ios/apps.js` 一次拼好除视频屏外的全部屏并逐个 `initXxx()`（视频屏留空壳懒渲染） |
| 设备分流 | `desktop.html` 内联脚本：手机 UA 或宽度 ≤740px → 跳 `mobile.html`（`?mac=1` 强制留下） | `mobile.html` 同理：桌面 UA 且宽度 >740px → 跳 `desktop.html?mac=1`（`?ios=1` 强制留下）；服务端另由 `functions/index.js` 按 UA 200 直出 |

**一条总规矩**：两端逻辑**互不复用**。`os/apps.js` 与 `ios/apps.js` 是两套独立实现，**同一个功能通常要两边各写一次**，交互形态按各自习惯来（桌面是窗口/菜单/右键感，手机是全屏页/底部浮键/手势感），不是把桌面代码硬塞给手机。

---

## 2. 电脑端（桌面）是怎么搭的

### 2.1 启动顺序（`desktop.html`）

1. `<head>` 内联脚本：① 设备分流；② **首帧恢复**——读 `localStorage['xz.settings.v1']` 写 `html[data-wall|data-theme|data-seconds|data-dock-auto|data-fx-blank]`，避免刷新闪默认值。
2. 样式：`os/os.css`（基础/桌面/锁屏/菜单栏/Dock/窗口外壳/壁纸与主题变量/桌面小组件）→ `os/appstyles.css`（各内置应用窗口内部样式）→ `os/miniapps.css`（启动台、系统设置、全部小工具与游戏、便签样式）。
3. 脚本加载顺序（**有依赖，别乱调**）：
   ```
   image-slot.js → os/wm.js → os/fs.js → os/apps.js
   → os/desk.js → os/statusbar.js → os/launchpad.js → os/dock.js
   → os/wallpaper.js → os/notes.js → os/widgets.js → os/menu.js
   → os/analytics.js → os/presence.js（后两个默认关）
   ```
   - `wm.js` 先于 `apps.js`（`XZApps.open` 调 `XZWM.open`）。
   - `launchpad.js` 先于 `dock.js`（Dock 点击走 `XZLaunchpad.openApp`）。
   - `dock.js`/`wallpaper.js`/`notes.js`/`widgets.js` 是**随页同步加载**，读本地存储的任务都在锁屏遮罩下完成，不闪。
4. 页面尾部内联脚本：锁屏时钟/解锁、菜单栏时钟（监听 `xz-settings` 切 1s/15s 定时）等零碎逻辑。

### 2.2 三层「壳」

| 层 | 选择器 | 层级（z-index） | 归谁管 |
|---|---|---|---|
| 桌面背景 | `.desktop`（壁纸 `--wall`） | 基座 | `os.css` + `wallpaper.js` |
| 桌面图标 | `.desk-icons` | 5 | `os/desk.js`（框选/Quick Look） |
| 桌面小组件 | `.desk-widgets` | 6（层本身 `pointer-events:none`） | `os/widgets.js` |
| 应用窗口 | `.window` | 10+ | `os/wm.js` |
| 便签 | `.sticky` | 120–849 | `os/notes.js`（macOS 便签本就浮在窗口上） |
| 程序坞 | `.dock` | 900 | `os/dock.js`（按设置渲染） |
| 菜单栏 + 下拉面板 | `.menubar` / `.menu-panel` | 1000 / 4200 | `os/menu.js` |
| 启动台 | `.launchpad` | 2000 | `os/launchpad.js` |
| 锁屏 | `.lockscreen` | 5000 | `desktop.html` 内联脚本 |

### 2.3 窗口管理器（`os/wm.js`）

- `XZWM.open(id, title, html, opts)` 创建一个窗口并登记到 `wins`；`opts` 常用字段：`klass`（给 `.window` 追加的类，如 `app-calc`）、`width/height`、`barHtml`（自定义标题栏 HTML）、`key`（多实例键，如 `fx#1`；此时 `el.dataset.app` 仍是应用 id）。
- 提供拖拽、边缘缩放、红黄绿三键（关闭 / 最小化 / 最大化）、置顶、Dock 运行灯（`running` 类，靠 `data-app` 匹配）、多实例（`XZApps.openNew`）。
- `XZWM.close(id)` / `closeAll()`；`toggleMax` 走最大化切换。
- **大坑**：标题栏 `pointerdown` 会 `setPointerCapture()`，会吞掉标题栏内控件的 click。自定义标题栏里凡是要点的按钮，必须在 `pointerdown` 里 `stopPropagation()`，或在 wm 的排除表里登记（如访达搜索框）。详见 MAINTENANCE §7.2 / §7.4。

### 2.4 内置应用（`os/apps.js`）

```js
var APPS = {
  term: { title: '终端', klass: 'app-term', width: 720, height: 460, html: termHtml(), barHtml: ... },
  doc:  { title: '文档', klass: 'app-finder', html: finderHtml(), barHtml: finderBar },
  fx:   { title: 'Safari · 浏览器', klass: 'app-web', html: browserHtml(), barHtml: webBar },
  team: { ... },   // 通讯录
};
window.XZApps = { open(id, pos), openNew(id, pos), close(id), ... };
```

- `XZApps.open(id, pos)` → `XZWM.open` → 给窗口元素绑 `wire(id, el)`（或缓存 `el.__wired` 只绑一次）。
- `pos` 可覆盖 `title/html/barHtml/klass`（供「新窗口」「Safari 关闭默认站点」这类变体使用）。
- 访达数据（历史）：旧版由 `os/collections.js` 的 `XZCollections` 现算（`buildDocs()` / `TREE` / `DOCS`）；2026-12-25 二期第 0 批起这一套连同 `collections.js` / `content.js` 的加载一起下线，**二期收尾已把 `collections.js` / `content.js` / `os/covers/` / `scripts/gen_collections.py` 删除**。
- 访达/文件的「OS磁盘」数据层是 `os/fs.js` 的 `XZFS`（IndexedDB 库 `xz-fs`；桌面 `os/apps.js` 访达与手机 `ios/apps.js` 文件 App 共用）；改磁盘读写只动 `os/fs.js`，界面层不要直接开 IndexedDB。它与 `xz-finder`（本机目录句柄）互不相干（旧收藏数据 `collections.js` 已删）。访达现为纯文件管理器，只有 OS磁盘 / 废纸篓 / 本机 三种模式。
- 终端 `open/reveal/find/ls/cd` 直接调用访达与集合数据；案例页与主页工具卡走 `postMessage({__aungerTab:1, url, title})` 开标签（协议见 MAINTENANCE §9）。

### 2.5 启动台 · 程序坞 · 系统设置 · 小工具（电脑端特有）

这四件事互相咬合，是全站最常动的地方：

1. **`os/launchpad.js`**：顶部 `APPS` 数组是启动台应用清单（`id / name / icon / 标记位如 calc:true`）；`launch()` 按标记分派到 `openXxx()`；`lazyScript(file, flag, api, arg)` 动态插 `<script src="…?v=V">` 完成懒加载（`V` 是该文件顶部的版本常量）；对外暴露 `XZLaunchpad.openApp(id, arg)`——**Dock、菜单栏、桌面小组件都走这个统一入口**开应用。
2. **`os/dock.js`**：`ITEMS` 是 Dock 候选总表（`id/name/tip/group/icon/kind`），`DEFAULT` 是默认的 9 个（启动台、终端、访达、Safari、通讯录 │ 豆包、元宝搜索、视频号、公众号；2026-12-17 下架 MonkeyCode 后由 10 变 9）；`read()` 读 `xz.settings.v1.dock`（缺省/损坏回退默认，且强制补回 `launchpad`）；用 `--dk` CSS 变量按数量缩放图标（≤10 个 64px，多 1 个 −4px，最小 40px，上限 16 个）；对外 `window.XZDock`，监听 `xz-settings` 重绘。
3. **`os/settings.js`**：`XZSettings.open(tab)` 打开 760×560 的设置窗口；左栏五项导航：`look`（外观：深浅色、壁纸、自定义壁纸）/ `desk`（时钟秒、Dock 自动隐藏、Dock 图标 29 项开关）/ `widgets`（桌面小组件开关与位置复位）/ `safari`（关闭默认站点）/ `about`（计数、资源版本、恢复默认）。读写都走本文件里的 `read()/save()/apply()/sync(el)`，状态存 `localStorage['xz.settings.v1']`，写 `html[data-*]` 驱动 CSS，并派发 `xz-settings` 事件；重启恢复靠首帧内联脚本 + 各模块读同一份存储。
4. **小工具（`os/<name>.js`，全局 `XZ<Name>`）**：清一色同一套路——
   ```js
   (function () {
     if (window.XZFoo) return;
     function html() { return '<div class="f-app">…</div>'; }
     function wire(el, win) { /* 绑事件，定时器挂 win 上，关窗清理 */ }
     function open() {
       var el = window.XZWM.open('foo', '标题', html(), { klass: 'app-foo', width: 352, height: 472 });
       if (el && !el.__wired) { el.__wired = true; wire(el, el); }
     }
     window.XZFoo = { open: open };
   })();
   ```
   - **懒加载型**（小游戏、时钟、计算器、涂鸦板、Photopea、系统设置）：`desktop.html` 不引入，由 `launchpad.js` 的 `openXxx()` 懒加载。
   - **桌面常驻型**（便签 `notes.js` 必须在 `desktop.html` 直接引入）：刷新就要回到桌面上的东西走同步加载。
   - 样式统一写进 `os/miniapps.css`，别新开 CSS 文件；内容会随窗口缩放的游戏在 `wire()` 里用 `ResizeObserver` 按基准尺寸算 `zoom`。
   - 外部服务（如 Photopea）用官方 iframe 嵌，注意禁止把外部闭源包搬进仓库（见 MAINTENANCE §7.8）。
5. **桌面小组件（`os/widgets.js`，`XZWidgets`）**：独立 `.desk-widgets` 层，卡片绝对定位、可拖动、位置/显隐存 `xz.widgets.v1`；`setOn/isOn/resetPos/resetAll` 给设置页用；改完派发 `xz-widgets`。卡片内点击要区分「拖动」与「点击」，用 pointer 事件 + 5px 阈值；用了 `setPointerCapture` 的话 `pointerup.target` 会变成卡片本身，**必须在 `pointerdown` 记下真实起点**。
6. **菜单栏（`os/menu.js`）**：`MENUS` 数据驱动，左侧品牌按钮 `[data-menu="brand"]`；菜单项 `action` 里可调 `XZApps/XZWM/XZLaunchpad/XZSettings`；`⌘T/⌘F/⌘,` 全局快捷键在文件末尾，`MENUS` 里写了 `hint` 就必须有对应实现。

### 2.6 电脑端「加东西」速查

| 想加什么 | 要改哪里（按顺序） |
|---|---|
| 启动台小工具（窗口式） | ① 新建 `os/xxx.js`（按 §2.5 模板，全局 `XZxxx`）② `os/miniapps.css` 加样式 ③ `os/icons/xxx.svg|png` 图标（192 画布、留白约 15%）④ `os/launchpad.js`：`APPS` 加条目（`{ xxx:true, name, icon }`）＋ `openXxx()` 懒加载函数 ＋ `openApp()` 分支 ＋ `launch()` 分支 ⑤ `os/dock.js` 的 `ITEMS` 登记（否则设置里看不到）⑥ bump 版本（`launchpad.js` 的 `V`、`desktop.html` 引用）⑦ 写验收脚本 |
| 桌面常驻功能（如便签/小组件） | 新建 `os/xxx.js` 并在 `desktop.html` 直接 `<script>`（带 `?v=`）；首帧恢复若需读存储，加到 `desktop.html` 头部内联脚本；样式进 `os/os.css` 或 `os/miniapps.css` |
| 系统设置新页面 | `os/settings.js`：加导航按钮（`data-tab` + 图标）＋ `<section class="s-pane" data-pane="xxx">` ＋ `open(tab)` 白名单；如有独立状态，按 `xz.settings.v1` 字段 + `apply()` + 首帧脚本三处一起改 |
| 内置应用（终端/访达/Safari 这类） | `os/apps.js` 的 `APPS` + `wire()` 分支 + `os/desk.js` 桌面图标（若需要）；若是外链/扫码则 `dock.js` 的 `ITEMS` 加 `kind:'href'` |
| 双端共用子页应用（如音乐 `os/music/`） | 子页纯静态放 `os/<name>/`（自带 `index.html` + `style.css` + `js/`，可独立打开）；桌面做 `os/<name>.js` 外壳（`XZWM.open` + 懒挂 iframe）、手机在 `ios/apps.js` 写 `xxxScr()` 全屏 iframe；主题首帧走 hash `#theme=`、之后 `postMessage({type:'xz-theme', theme}, location.origin)`；两处 `?v=` 同号 + `scripts/gen_offline_list.py` 重跑；子页内的沉浸式 `#npv` 歌词只搬不复制；播放器切歌用预取直链 + `loop` 回绕检测 + MediaSession 每次 `play` 重注册锁屏切歌键（MAINTENANCE §7.8 音乐三期、§8.5） |
| Dock 候选图标 | `os/dock.js` 的 `ITEMS`（分组 `sys`/`mini`/`link`），默认项在 `DEFAULT`，上限 `MAX=16` |

### 2.7 Ausic（`os/music/`）同步规程（2026-12-30 起）

`os/music/` 是独立仓库 [`aunger01/Ausic`](https://github.com/aunger01/Ausic) 的同源镜像，**Ausic 是唯一上游**；OS 这边不改播放器功能，只做「搬运 + 入口接驳」：

1. **直拷同源，不再剥壳**：`js/app.js`、`js/providers.js`、`js/store.js`、`js/lx.js`、`js/radio.js`、`style.css`、`style-classic.css`、`layout-carpad.css`、`pad/index.html` 等静态资源一律从 Ausic 工作树**整文件直拷**（与 Ausic 逐字节一致）。早先同步时用来「剥掉 Tauri 壳调用」的 `_sync_ausic_web.py` **已过期作废，勿再运行**——Ausic 里 `AusicDesktop` / `DK.` / `UPD.` 等桌面、手机壳逻辑在普通浏览器里是惰性分支，留在文件里无害；剥壳只会让镜像越漂越远。
2. **只有 `index.html` 要手工合**：OS 版保留三处 OS 侧差异——① 不引 `manifest.json` / `sw.js`（SW 不进 OS，避免与 Cloudflare 缓存叠加）；② 宿主主题桥（`#theme=` 首帧、`data-os-theme=1`、`postMessage xz-theme`）；③ 首帧车机横屏判定块（`?pad=1` / `#pad` / `/pad/` 直链，或 `padMode` 自动命中时写 `html[data-layout="carpad"]`）＋动态 `<link>` 加载 `layout-carpad.css`。其余头部、正文结构与脚本引用跟 Ausic 同源。
3. **新增静态文件要同步收**：如 `layout-carpad.css`、`pad/index.html`，并确认 `scripts/gen_offline_list.py` 的 music 包收集块已包含（CSS 走 `('style.css', 'style-classic.css', 'layout-carpad.css')`），改完**重跑生成器**。
4. **资源戳**：子页统一戳取 Ausic 当次的值（如 `20261230-88`），三处同号：`os/music.js` 的 `SRC`、`ios/apps.js` 音乐 iframe、`os/music/index.html` 内全部 `?v=`；外壳戳 `os/launchpad.js` 的 `V` 及 `desktop.html` / `mobile.html` 引用另递增一级（如 `-75`）。详见 MAINTENANCE §5.1。
5. **验收**：在 `new-os` 根起 `python -m http.server`，跑工作区 `_verify_os_music.mjs`（1920×720 车机命中 carpad、1440×900 不误触发、`?pad=1`、`pad/` 跳转、锁屏歌词默认开、播放条与卡片 228/1892 对齐），并回归 Ausic 侧 `_verify_carpad.mjs` / `_verify_locklyric.mjs`。

---

## 3. 手机端（iOS）是怎么搭的

### 3.1 一个文件说清全部（`ios/apps.js`）

整个手机版是一个 IIFE，内部顺序固定：

1. **常量与数据**：`CASES = XZCases`、`TEAM`（通讯录 3 人）；`XZContent` 已随二期收尾删除，弹幕处以 `(window.XZContent||{}).danmaku` 兜底（恒为空、功能休眠）。**2026-12-25 二期第 0 批已删除 `COLS / VIDEOS / DOCS / QRS / SITES / DRIVES / SITE_TREE / SITE_CATS / DRIVE_BY_CAT / DRIVE_ORDER / DRIVE_CATS`，勿再引用。** 另：`fxBlank` 默认真、`frOn()` 无存档为真、`FR_TARGETS = ['team']`、`FR_MIG = 'xz.fresh.ios.v2'`（`frMigrate()`）。仿 Safari 一组：`FX_FIXED`（四个固定页定义 `site/fable/design/ip`，`ip` 带 `pinned` 不可关；`render:true` 的是案例渲染页，其余 `src` 走 iframe）、`FX_FAVS`（起始页收藏与开机标签顺序）、`FX_HOME_APPS`（主屏 AI 图标 key → `{url,title,icon}`）、`FX_NO_FRAME`（30 个禁止内嵌域名，同桌面）、`FX_SHORT`（起始页收藏短名）。便签：`NOTE_COLORS`（yellow/pink/mint/sky/lilac 五色）+ `NT_*_SVG` 图标串。时钟：`CITIES`（56 城 `[tz,中文名,搜索键,英文名]`）、`CK_KEY = 'xz.clock.ios.cities'`、`CK_*_SVG` 图标串。设置：`ST_KEY = 'xz.settings.ios.v1'`、`ST_WALLS`（7 款内置壁纸 `[id, 中文名]`：night 星夜 / dawn 晨曦 / aurora 极光 / ocean 深海 / mint 薄荷 / dusk 暮霞 / aunger 澄蓝（2026-12-18 新增并默认，壁纸图 `os/media/wallpaper-mobile-aunger.webp?v=20261218-17`））、`ST_VER`（关于页展示的资源版本，改任一手机端资源戳时递增到最新，当前 `20261222-3`）、`ST_GH_SVG` / `ST_PHOTO_SVG`；主屏图标显隐/排序：`APPS_KEY = 'xz.settings.ios.v1.apps'`、`APP_MANIFEST`（33 枚图标清单；每项 `{k 存档key, attr/v 定位用 data-* 属性与值, n 中文名, i 缩略图, g 默认分组, lock?}`；「设置」`lock:true` 不可隐藏）、`APPS_DOCK_N = 4`（Dock 恒 4 槽）、`APPS_PAGE_ROWS_MIN/MAX = 4/7`（每屏 4 列、行数按可用高度实算 4~7 行，`appsPageCap()` 得每屏容量 cap：小屏 5 行=20、中屏 6 行=24、大屏最多 7 行=28）。存档新格式 **v5** `{v:5, home:[[第1屏 key…],[第2屏 key…],…], dock:[4 槽，key 或 null 空槽], hidden:[隐藏 key], origin:{key:{zone,slot,page}}, pg:停留页(0 起), cap:每屏格数}`，兼容 v4（固定 20 一屏）/ v3（home 一维数组）/ v2（`{v:2,order,hidden}`）/ 更早数组格式，`appsReadState()` 自动打平按当前容量重切并落盘（换机型/横竖屏/折叠屏导致 cap 变化时同样重排）；`appsWriteState()/appsResetState()` 读写，`appsApply(st?)` 按 `st.home` 分页重建 `.home-pages > .home-page > .grid` 与 `.dockbar` DOM（节点由 `appsHomeNode()/appsDockNode()` 重建，首次 apply 前 `appsCaptureSources()` 从静态 DOM 抓一份带 `?v=` 的图标 src）、同步设置页两组开关格（`data-appsgrp=home|dock`）与关于页主屏图标计数。拖拽排序模块：`appsBindDnD()`（初始化区挂在 `appsApply()` 前）用 pointer 事件实现长按 450ms → 编辑态（`body.apps-editing` 抖动 + `.apps-edit-tip` 提示）→ ghost 跟手 `.apps-ghost`；`appsIconAt(x,y)` 按矩形命中（排除 `.apps-src`）；同区实时 `splice` 插入重排（主屏内可跨页、空尾页收回），跨区只标 `.apps-drop` 目标、松手移入移出；拖到屏幕左右边缘自动翻屏、拖到末页边缘新建屏；点空白退出编辑；编辑态/拖动后的 click 由 document capture 拦截防止误开 App。
2. **模板函数**：每个屏一个 `xxxScr()`，返回一整段 HTML 字符串，根元素统一 `<div class="scr" id="scr-xxx">`，头部用 `nav('主屏', '标题')` 生成返回栏：
   - ~~`videosScr()` → `#scr-videos`（教程视频）~~：**2026-12-25 二期第 0 批已删**（屏空壳、函数、`openScr` 懒渲染分支一并去掉）。
   - `filesScr()` + `renderFiles()`/`renderResults()` → `#scr-doc`（文件 App，`fp` 数组是当前路径 `['disk',…id]` / `['sys']` / `['local',…]`，`fSearch` 是搜索词；旧底部 tab 已删；预览层 `#mlv` 由 `mlvRender(name,f,mtime,mime,ctx,autoEdit)` 渲染，`ctx={kind:'disk',id}` 时文本可编辑——`mlvStartEdit()` / `mlvSaveEdit()`、`mlvCur` / `mlvSeq` 管上下文；磁盘操作：`newMDiskText()` / `exportMDiskFile()` / `backupMDiskExport()` / `backupMDiskImport()` / `eraseMDisk()`，均走 `XZFS`）
   - `teamScr()` + `teamDetailScr()` + `fillDetail()` → `#scr-team` / `#scr-team-d`（通讯录列表 + 液态玻璃名片 + 拨号动画）
   - `fxScr()` + `fxBoot()`/`fxActivate()`/`fxFrameTab()`/`fxOpenFixed()`/`fxOpenApp()`/`fxSubmit()`/`fxHistGo()`/`fxSheet()`/`fxShare()` → `#scr-fx`（多标签浏览器：**`fxTabs` 数组是唯一真相**，每项 `{key, kind, title, url, hist, hi, pane, fixed?, pinned?}`——固定页 key 即 `site/fable/design/ip`，预览页 `tab1/tab2…`，空白新标签 `blank1…`；每个标签对应 `.fx-body > .fx-page[data-tk]`，`fxActivate(key)` 只切 `.on`。`fxPaintBar()` 统一切胶囊图标/标题、前进后退可用态与右下计数；`fxFrame()` 懒挂 `iframe.fx-frame`。地址栏回车 `fxSubmit()`：`fxLooksUrl()` 判网址 → 空白标签原地变预览页 / 预览页内 `fxHistPush()` 记历史原地跳转 / 固定页上回车开新预览标签；不是网址走 `fxSearchUrl()`（元宝搜索）；命中 `fxInNoFrame()` 的站点 `fxOpenExternal()` 系统新标签打开并 toast。`fxSheetHtml()` 每次开/改都整块重绘面板；`fxClose()` 不可关 `pinned`，关激活标签右邻优先，全关自动补空白页；`stFxBlank()` 为真时 `fxBoot()`/`fxReset()` 只建一张空白新标签页，设置里改开关后由 `fxResetPending` 触发下次打开重建）
   - `notesScr()` + `initNotes()` → `#scr-notes`（便签：列表 `.nt-listview` 与编辑 `.nt-editview` 同屏互斥（`hidden` 切换），进编辑**不压导航栈**；列表按「置顶在前、其余 `updated` 倒序」；编辑态置顶/换色/删除，删除走 `.nt-confirm` 二次确认；`flush()/save()` 落盘 `xz.notes.ios.v1`）
   - `clockScr()` + `initClock()` → `#scr-clock`（时钟：顶部 `[data-cktab]` 三段页签切世界时钟 / 秒表 / 计时器三个 `.ck-pane`；世界时钟默认四城按设备时区去重、可删空，存 `xz.clock.ios.cities`；秒表 `Date.now()` 差值计时 + 计次最新在上；计时器按目标时间戳算剩余、到点 Web Audio 三声 + 振动，离开本屏照常计时。详见 MAINTENANCE §8.3）
   - `settingsScr()` + `initSettings()` → `#scr-settings`（设置：壁纸 / Safari 浏览器 / 关于三块同页，`el.__seInited` 防重入；类名 `se-` → `.scr.se`，详见 MAINTENANCE §8.4）
   - `termScr()` + `runCmd()` → `#scr-term`（终端，命令比桌面端精简：`cd/reveal` 只打开访达屏）
   - **小游戏 15 个（全屏触控版）**：`game2048Scr()/initGame2048()`、`snakeScr()/initSnake()`、`doodleScr()/initDoodle()`、`calcScr()/initCalc()`、`minesScr()/initMines()`、`tetrisScr()/initTetris()`、`gomokuScr()/initGomoku()`、`catchcatScr()/initCatchcat()`、`sudokuScr()/initSudoku()`、`match3Scr()/initMatch3()`、`chessScr()/initChess()`、`xiangqiScr()/initXiangqi()`、`lianlianScr()/initLianlian()`、`sokobanScr()/initSokoban()`、`othelloScr()/initOthello()` → `#scr-g2048` / `#scr-gsnake` / `#scr-doodle` / `#scr-calc` / `#scr-mines` / `#scr-gtetris` / `#scr-ggomoku` / `#scr-gcatchcat` / `#scr-gsudoku` / `#scr-match3` / `#scr-chess` / `#scr-xiangqi` / `#scr-lianlian` / `#scr-sokoban` / `#scr-othello`。消消乐数据常量 `M3_N=8 / M3_T=6 / M3_GLYPH`（六种软糖：红圆/橙星/蓝菱/紫心/青滴/绿六边，颜色+形状双编码）。国际象棋：`CH_PIECES`（Cburnett 经典矢量棋子内联 SVG，白黑各 6 枚，CC BY-SA 3.0；加载时改写为渐变填充 + 灰蓝描边做微立体皮肤，`#scr-chess` 内 `<defs>` 提供 `ch-gw/ch-gb` 渐变与 `ch-3d` 高光滤镜）+ `ChessEngine`（IIFE 返回的纯函数引擎：`start/clone/fen/key/legal/apply/inCheck/insufficient/think`，64 格字符棋盘；`CH_*` 为 UI 层常量）。中国象棋：`XQ_GLYPH`（红黑双方棋子汉字：帅仕相马车炮兵 / 将士象马车炮卒）、`xqBoardSvg()`（棋盘线稿：九宫斜线、炮位兵位十字花、楚河汉界，viewBox 以格心为整数坐标）、`XiangqiEngine`（IIFE 纯函数引擎：`start/clone/fromText/key/legal/apply/inCheck/findKing/think/evalRed/perft`，90 格字符棋盘 index=r*9+c，大写红/小写黑；`XQ_*` 为 UI 层常量）。连连看：`LLK_TILES`（12 种水果 emoji）、`llkSpec(lv)`（关卡规格：6×8/6 种 → 8×10/10 种，之后图案逐步加到 12 种）、`LlkEngine`（IIFE 纯函数引擎：`makeGrid/makeBoard/findPath/findPair/shuffleTiles`；盘面用 (rows+2)×(cols+2) 的「环」坐标，最外圈恒为空可绕行盘外，`findPath` 为 0/1 拐点 `route1` + 从起点沿行列展开一层找 2 拐点，`GAP=0.32` 为绕外连线离板边的偏移（单位格）；`LLK_*` 为 UI 常量）。模板函数只返回骨架；`initXxx()` 在装载段统一调用（函数声明提升，写在装载段之后也行），一次性绑事件；棋盘/点阵的尺寸由各自 `measure()` 读容器宽高写 CSS 变量（`--cc-size`、`--sd-cell` 等）或内联定位，`ResizeObserver` 重算；存档键 `xz.<名字>.ios.v1`（数独另有 `.best`），与桌面 `xz.<名字>.v1` 互不串档。玩法沿用桌面同源算法，交互按触控重写（围住小猫 9×9 直戳、其余见 MAINTENANCE §8）。推箱子：`SOKO_LEVELS`（16 关 ASCII 小图）、`SokoEngine`（IIFE 纯函数引擎：`parse/clone/step/key`，字符地格 + 箱子数组，逐步快照可撤销；方向键或滑动棋盘）、`xz.sokoban.ios.v1`（`{lv, cleared, best}`，只记进度/最佳步数不存盘面）。黑白棋：`OthelloEngine`（IIFE 纯函数引擎：`initial/fromStr/toStr/legalMoves/apply/count/evaluate/search/choose`，64 格数组 0 空/1 黑/2 白，8 向翻子、一方无着 pass、双方无着终局；`WT` 经典位置权重表——角 120/边 20/X 位 -30；`search` 为 negamax alpha-beta，`choose` 简单 1 层贪心/普通 3 层/困难 4 层）、`xz.othello.ios.v1`（`{d:64字符盘面,turn,diff,over}`，悔棋只在内存）、`xz.othello.ios.seen`（`'1'`＝已看过规则卡不再自动弹）；规则卡 `.ot-help`（4 条规则 + `.ot-ex` 落子前后翻转示意条 +「知道了」，`.ot-ctrl` 首枚「怎么玩」按钮随时重开，首次打开 `#scr-othello` 由 MutationObserver 见未见自动 `showHelp()`，`.ot-help` 样式在 `ios26.css` 末尾）；引擎对拍 22/22（perft 4/12/56/244/1396 全对）；CDP 触控验收 37/37（含规则卡首次自动弹、关闭写 seen、刷新不再弹、按钮重开/× 关闭、五档尺寸规则卡不溢出）。
3. **装载**：末尾 `screens.innerHTML = filesScr() + teamScr() + teamDetailScr() + fxScr() + termScr() + game2048Scr() + snakeScr() + doodleScr() + calcScr() + minesScr() + tetrisScr() + gomokuScr() + catchcatScr() + sudokuScr() + notesScr() + clockScr() + settingsScr();`，紧接着逐个调 `initGame2048()` … `initSudoku()`、`initNotes()`、`initClock()`、`initSettings()`——**所有屏一次性注入 `#screens`**（原 `scr-videos` 空壳已删），切换只是加/去 `.open`（仿 Safari 的 `fxBoot()` 在 `openScr` 首次进 `scr-fx` 时调用，`initNotes()` 自带 `el.__ntInited` 防重入，`initSettings()` 自带 `el.__seInited` 防重入）。
4. **导航栈**：`var stack = []`；
   - `openScr(id, origin)`：`origin` 是主屏/底栏被点的图标（用来算放大起点坐标 `setLaunchFrame`）；若 `stack` 为空则给当前屏加 `.zoom` 做「从图标放大」动画，否则旧屏 `.under`、新屏 `.open`。**页内仿 iOS 状态栏已去掉**（见 §3.3），没有 `syncStatus()`。`scr-fx` 另有两条守卫：首次进才 `fxBoot()`；设置改过「关闭默认站点」后（`fxResetPending`）下次打开且栈里没有 `scr-fx` 时先 `fxReset()` 按新设置重建标签。
   - `back()`：出栈；若栈空且是 `.zoom` 屏则播缩小回图标的 `.closing` 动画。
   - `goHome()`：连续 `back()` 直到清空。
   - 对外 `window.XZIOS = { openScr, back, goHome }`（`showQr` 已于二期第 0 批删除；终端 `cd` 等会调 `openScr`）。
5. **事件以 body 委托为主**：底部一个 `document.body.addEventListener('click', …)`，按 `closest('[data-xxx]')` 分发（**便签屏、设置屏除外**：便签 `initNotes()` 自绑；设置屏 `initSettings()` 自绑 `[data-sewall]`/`[data-secus]`/`[data-setg]`/`.se-reset` 与文件框 `change`）：
   - 地址栏编辑态下点 `#scr-fx .fx-bar` 以外任意处先 `fxEdit(false)` 自动收起（不拦本次点击）
   - `[data-qr]` → `showQr()`：**已删除**（2026-12-25 二期第 0 批，`QRS` 与 `window.XZIOS.showQr` 一并去掉）；`[data-scheme]` → `openWithScheme()`（先在新标签开网页兜底，再尝试唤起原生 App；主屏外链图标已撤，函数保留作兜底）；`[data-ios-call]` / `[data-ios-hang]` → 拨号
   - `[data-fxapp]` → `fxOpenApp(key, btn)`：主屏 AI 图标（豆包 / 元宝搜索）先 `openScr('scr-fx', btn)` 再开或复用预览标签（**分支必须排在 `[data-act]` 之前**）；key 不在 `FX_HOME_APPS`（如已下架的 `monkeycode`）直接返回、不报错
   - `[data-act]` → `openScr('scr-' + act, btn)`（主屏 App 图标、底栏图标；`term/doc/fx/team/videos/notes/gsudoku…`）
   - `[data-back]` / `[data-fback]` / `[data-fhome]` / `[data-fnav]`（路径 `a|b|c`）；磁盘三期：`#mlv [data-mlvedit]`（编辑/保存）、`[data-mdisk-mkfile]`、`[data-mexport]`、`[data-mdisk-bkexp]`、`[data-mdisk-bkimp]`（触发隐藏 `#mdisk-bkin`）、`[data-mdisk-erase]`；`[data-ftab]` 已删（二期第 2 批清旧底栏）
   - `[data-member]` → 名片详情
   - 仿 Safari：`[data-fxedit]`（进地址栏编辑）、`[data-fxcancel]`、`[data-fxnav="back|forward"]`（标签内历史前进/后退）、`[data-fxshare]`（当前网址用系统新标签打开）、`[data-fxsheet]`（开合标签面板，遮罩共用此属性）、`[data-fxnew]`（新建空白标签）、`[data-fxswitch]`（切标签）、`[data-fxclose]`（关标签）、`[data-fxblank]`（起始页收藏 → 切到或重开固定页）
   - 地址输入框 `.fx-url` 的 `keydown`（Enter 提交 / Esc 取消）在 `fxBoot()` 里单独绑；文件 App 搜索用 `document.body.addEventListener('input', …)` 判断 `.fl-search-in`，**只重绘 `.fl-results`**，输入框节点绝不重建（否则中文 IME 被打断）
   - 终端自己的 `keydown` 绑 `#term-in`（历史 ↑↓、Tab 补全、Enter）
   - 便签：`initNotes()` 里直接给 `.nt-fab`/`.nt-eback`/`.nt-ta`（`input`）/`.nt-pin`/`.nt-colorbtn`/`.nt-del` 绑监听，列表 `.nt-list` 与确认卡 `.nt-confirm` 用事件委托；另有 `MutationObserver` 盯 `#scr-notes` 的 `class`：出现 `.open` 时 `renderList()` 刷新时间，失去 `.open` 时若在编辑自动 `closeEditor()`（空白新便签一并丢弃）
    - 时钟：`initClock()` 自绑——三个 `[data-cktab]` 切页（`.ck-tab.on` / `.ck-pane` 的 `hidden`）；秒表 `.ck-sw-toggle/.ck-sw-lap/.ck-sw-reset`；计时器 `.ck-ti-h/m/s`（`input` 过滤非数字、`blur` 夹取值）、`.ck-ti-presets [data-ckmin]`、`.ck-ti-start/.ck-ti-cancel`；城市搜索 `.ck-add-input`（`compositionstart/end` 护中文 IME、`keydown` Enter 添加首个）与 `.ck-suggest` 的 `pointerdown` 委托 `.ck-sug-item[data-tz][data-name]`；`.ck-cities` 委托 `.ck-city-del`。屏根 `el.__ckInited` 防重入；`el` 上捕获阶段 `pointerdown` 里解锁 `AudioContext`（移动端必须手势内创建/恢复，否则到点不响）
     - 设置：`initSettings()` 自绑——`el` 上 click 委托 `[data-sewall]`（选渐变/相册；相册还没图时直接开文件框）、`[data-secus="chg|rm"]`（换图/移除）、`[data-setg]`（切「关闭默认站点」，写 `fxResetPending = true`）、`.se-reset`（恢复默认）；隐藏的 `input[type=file].se-file` 监听 `change` → `stPrepare()` 压缩 → `stPut()` 存 IndexedDB → 设为 custom。预览里的时间由 `tickPrev()` 每 15s 刷新；状态刷新统一走 `stUI()`
6. **跨端消息**：`window.addEventListener('message')` 收主页/案例 iframe 的 `{__aungerTab:1, url, title}`，校验同源 + `^/tools/|^/safeip/` 白名单后 `openScr('scr-fx')`，再 `fxOpenTool()` 开预览或复用已有标签（`/safeip/` 走 `fxOpenFixed('ip')` 复用固定标签）。

### 3.2 手机端主屏图标四种写法（`mobile.html`）

```html
<button class="app" data-act="notes">…</button>                       <!-- 站内屏：openScr('scr-notes') -->
<button class="app" data-fxapp="doubao">…</button>                    <!-- 内嵌浏览器：开 scr-fx 并切到该 AI 站点的预览标签 -->
<!-- 原 <button class="app" data-qr="wechat">…</button> 公众号二维码 / shipinhao 视频号：2026-12-25 二期第 0 批已删除 -->
<a class="app" href="https://…" data-scheme="snssdk1128://" target="_blank" rel="noopener">…</a>  <!-- 外链 + 唤起原生 App（机制保留，当前主屏未用） -->
```

主屏 `home` 共 27 个 key（2026-12-25 二期第 0 批删「公众号 / 视频号 / 教程视频」三枚；27 = 21 个小游戏/工具 + 便签 + 时钟 + 文件 App + 通讯录 + 豆包 + 元宝搜索；清爽默认把通讯录 `team` 放进 `hidden`，故新访客可见 26 枚；2026-12-25 二期第 2 批起系统卷里已卸载的 key 渲染时跳过、不计入可见数，设置格里加 `.svoff` 标灰）、**多屏横向翻页**（2026-12-18 `1dc6729`：`.home-pages` 容器横向滚动 + scroll-snap，每屏 4 列、行数按可用高度实算 4~7 行；容量 appsPageCap()：小屏 20 枚/屏（320/375 分 2 屏）、中屏 24、大屏最多 28；拖边缘翻屏/新建屏、空尾屏收回、`.home-dots` 页码点、记住停留页 pg；第一屏首排现为 2048 / 贪吃蛇 / 涂鸦板 / 计算器（原为 通讯录 / 公众号 / 视频号 / 教程视频），其后依次 贪吃蛇 / 涂鸦板 / 计算器 / 扫雷 / 俄罗斯方块 / 五子棋 / 围住小猫 / 数独 / 消消乐 / 国际象棋 / 中国象棋 / 连连看 / 推箱子 / 黑白棋 / 直升飞机 / 飞机大战 / 驴子跳 / 跳一跳 / 合成大西瓜 / 召唤神龙 / 豆包 / 元宝搜索 / 便签 / 时钟）：现 25 枚 `data-act`（通讯录 + 21 个小游戏/工具 + 便签 + 时钟 + 文件 App）、2 枚 `data-fxapp`（豆包/元宝搜索），`data-qr` 两枚已删。**矮屏防遮挡**：`ios26.css` 三档紧凑规则——`@media (max-height:700px){ .home .grid{gap:12px 10px} .app img.ic{width:64px;height:64px} .app .lb{font-size:11px} }`（375×667 等）、`@media (max-height:640px){ .home .grid{gap:10px 10px} .app img.ic{width:52px;height:52px} .app .lb{font-size:10.5px} }`（360×640 等）、`@media (max-width:350px) and (max-height:640px){ .home .grid{gap:10px 8px} .app img.ic{width:50px;height:50px} .app .lb{font-size:10.5px} }`（320×568）；翻页后不再依赖固定行高，容量随机型自动定（2026-12-22 召唤神龙上线后实测：430×932 一屏 28+1 两屏；393×852 / 390×844 两屏 24+5；375×667 / 320×568 两屏 20+9）；主屏均不压 Dock、无横向溢出，推箱子第 1/16 关棋盘不裁切（2026-12-18 加推箱子并在翻页模型下复测 35/35 全绿、0 报错）。

底栏 `.dockbar` 里现在 4 枚 `button[data-act]`：**设置 / 终端 / 文档 / Safari**（2026-12-17 调整：设置从主屏第 17 枚移进 Dock 第一位，原「团队」改名「通讯录」（与桌面启动台一致，同用 `os/icons/contacts.png`）并移到主屏第一排第一位）。主屏/Dock 图标可在设置页「主屏与 Dock 图标」单独开关（30 枚，存档 `xz.settings.ios.v1.apps`，设置锁定，另有「一键清爽模式」一次隐藏五枚）；**也可长按图标进入编辑抖动后直接拖动排序**（2026-12-17 加，2026-12-18 改 iOS 原生手感 v3）：主屏内 / Dock 内松手前实时插入让位（残影跟手 + 位移平滑过渡，原位留半透明占位）；主屏↔Dock 改为**移入 / 移出**——主屏图标只能拖进 Dock 空槽（满槽先移出一个），Dock 图标可拖回主屏（挤位插入）或拖到主屏空白处排到末尾，原槽留虚线空槽 `.apps-slot`；松手即写 v5 存档，点空白退出；跨页拖动/拖边缘翻屏同样落盘。隐藏项不渲染：主屏自动挤位、Dock 留空槽。DOM 每次按 home 分页 / dock 两段重建（点击走 document 委托按 data-* 属性，不受影响）。

### 3.3 手机端样式（`ios/ios.css` → `ios/ios26.css`）

- 屏的基础样式：`.scr` 铺满视口、默认 `transform: translate3d(100%,0,0)` 藏右侧；`.open` 滑入，`.under` 退到左侧并缩小圆角，`.zoom` 系列做「从图标放大/缩回」。**这些动画靠 CSS transition + JS 加类切状态**，改 `openScr/back` 时别破坏类顺序。
- `ios.css` 是骨架（锁屏、主屏、底栏、各屏基础排版），`ios26.css` 是 iOS 26 风格追加（毛玻璃、胶囊、液态玻璃名片、浮动返回键等），**后加载覆盖前者**，新样式按归属放对文件即可。
- **没有页内状态栏（2026-12-17 去掉）**：真机上设备自己的状态栏已在顶部，页内那排「时间 + Wi-Fi + 电池」纯属重复还白占 46px。`mobile.html` 不再有 `.status` / `#ios-clock`，`apps.js` 不再有 `status`/`syncStatus()`，`ios.css` 不再有 `.status*` 规则。**各屏顶部间距一律写成 `calc(<小留白> + env(safe-area-inset-top))`**（刘海屏/独立模式下仍不钻到系统状态栏底下），别再按 46px 状态栏预留，也别写死不留 `env()` 的 `padding-top`。当前基准值：主屏 `20px`、导航 `.nav` `10px`、弹幕层 `8px`、浮动返回键 `.fl-float` `12px`、「收藏」胶囊 `16px`、文件 App 内容 `76px`、联系人标题 `22px`、联系人列表 `82px`、名片 `76px`、通话态 `24px`。
- 公共浮动控件：`.fl-float`（左下/右下 44px 圆键），`.fl-tabwrap/.fl-tabbar/.fl-circle`（文件 App 底栏）。**手机仿 Safari 的 `.fx-*` 全部在 `ios26.css`**（`ios.css` 里没有任何 fx 规则）：`.fx-bar` 底部工具条（后退/地址胶囊/前进/分享/计数/取消）、`.fx-pill` 与 `.fx-url`（编辑态由 `.scr.safari.fx-editing` 互斥切换）、`.fx-page/.fx-page.on/.fx-frame`（一标签一页，`iframe` 铺满）、`.fx-start/.fx-favs/.fx-fav-btn`（iOS 起始页收藏四宫格）、`.fx-sheet/.fx-mask/.fx-srow/.fx-sheet-add`（标签面板）、`.fx-toast`。
- 便签全部在 `.scr.notes` 下：5 色用 CSS 变量 `--nc-bg/--nc-bg2/--nc-dot` 挂在 `.nt-c-yellow/pink/mint/sky/lilac`；`.nt-row` 白卡 + 色点、`.nt-fab` 54px 蓝圆 ＋、编辑 `.nt-ebar` 三圆钮 + `.nt-palette` 调色板 + `.nt-paper` 粉彩渐变 `textarea.nt-ta` + `.nt-efoot`「编辑于」、`.nt-confirm` 盖住编辑区；`[hidden]` 强制 `display:none`；≤350px 收一档。
- 设置全部在 `.scr.se` 下：`.se-prevs/.se-prev`（锁屏 / 主屏两张预览，背景实时读 `var(--ios-wall)` ＋ `var(--ios-scrim)`）、`.se-walls/.se-wall/.se-wthumb/.se-wname`（4 列选择格，`.on` 蓝描边 + 勾）、`.se-cus`（自选照片信息与更换/移除）、`.se-row/.se-tg`（iOS 开关）、`.se-about/.se-arow`、`.se-reset`、`.se-toast`。**壁纸变量**：`ios.css` 的 `:root` 定义默认 `--ios-wall`（**澄蓝 aunger** = `--wall-ios-aunger` 壁纸图，2026-12-18 由极光改；默认值即无存档首屏显示的款）与 `--ios-scrim`，`body` / `.lockscreen` 直接拿它当背景，`.home::before` 与 `.lockscreen::before` 铺蒙层；`ios26.css` 顶部定义 6 款 `--wall-ios-*` 渐变 + `--wall-ios-aunger` 壁纸图（`url("../os/media/wallpaper-mobile-aunger.webp?v=20261218-17")`）与 `html[data-ios-wall="night|dawn|aurora|ocean|mint|dusk|aunger|custom"]` 覆盖（aunger 另有蓝调 `--ios-scrim` 与 `--ios-wall-edge: #138398`）（**`night` 有显式规则**，否则默认改成极光后选星夜会串成极光——踩过；`custom` 只加重 `--ios-scrim`，照片地址由 JS 写内联 `--ios-wall`）。
- 小游戏样式全部在 `ios26.css` 各自段内（`.scr.game2048` `.scr.snake` `.scr.mines` `.scr.tetris` `.scr.gomoku` `.scr.catchcat` `.scr.sudoku` `.scr.match3` `.scr.chess` `.scr.xiangqi` `.scr.lianlian` `.scr.sokoban` `.scr.othello` `.scr.heli` `.scr.plane` `.scr.donkey` `.scr.tyt` `.scr.dxg` `.scr.zhsl` `.scr.calc` `.scr.doodle`），类名前缀见 §5.2。统一规格：卡片壳 + 顶栏（用时胶囊 ＋ 难度分段）＋ 棋盘区 ＋ 底部大按钮；窄屏 `@media (max-width:350px)` 另收一档；结算遮罩只盖棋盘/舞台，**不要**盖住顶栏与操作栏（否则结算后按钮点不到）。

### 3.4 手机端「加东西」速查

| 想加什么 | 要改哪里 |
|---|---|
| 主屏新 App（站内） | ① `mobile.html` 主屏宫格加 `<button class="app" data-act="xxx">` ② `ios/apps.js` 写 `xxxScr()` 返回 `<div class="scr" id="scr-xxx">`（用 `nav('主屏','标题')` 开头）③ 在 `screens.innerHTML = …` 拼进去 ④ 需要数据在 `openScr` 里按需渲染（按需懒渲染）⑤ 样式写 `ios/ios26.css`（或 `ios/ios.css`）⑥ bump `mobile.html` 的 `ios/apps.js?v=` 与 CSS 的 `?v=` |
| 主屏 AI 内嵌图标 | 二维码写法（`button[data-qr]` / `showQr()` / `os/qrs/`）**2026-12-25 二期第 0 批已删**；AI 内嵌用 `button[data-fxapp="key"]`。要**新增一个内嵌站点**：`ios/apps.js` 的 `FX_HOME_APPS` 加 `key: { url, title, icon }`（`icon` 同时给标签胶囊与面板用，`fxFrameIcon()` 按 url 匹配），主屏按钮的 `data-fxapp` 填同一个 key 即可，不用改事件分发 |
| 手机小游戏/工具（全屏触控版） | ① `mobile.html` 主屏加 `<button class="app" data-act="xxx">` ＋ `os/icons/xxx.svg` ② `ios/apps.js` 写 `xxxScr()`（骨架）与 `initXxx()`（逻辑，可写在装载段之后）③ `screens.innerHTML = …` 拼 `xxxScr()`，紧跟其后调 `initXxx()` ④ 存档键 `xz.<名字>.ios.v1`，与桌面键分开 ⑤ 样式进 `ios/ios26.css`（独立前缀）＋ `measure()` 按容器算尺寸 ⑥ bump `mobile.html` 里 `apps.js?v=` 与 `ios26.css?v=` ⑦ 真实触控逐档验收（见 §6） |
| 屏内交互 | 在**底部唯一的 click 委托**里加 `closest('[data-xxx]')` 分支，或在 `initXxx()` 里直接绑（如便签整套交互都绑在自己的屏内）；能用 `data-*` 属性就不要在 HTML 字符串里内联 `onclick`（与现有风格一致） |
| 新的仿 Safari 固定页 | `FX_FIXED` 加 `{ key, name, icon, src }`（iframe 页）或 `{ key, name, icon, render:true, url }`（案例渲染页，如 fable/design），`FX_FAVS` 加 key 决定开机标签与起始页收藏顺序，`FX_SHORT` 可选短名，`fxScr()` 的 `.fx-body` 里补一个 `<div class="fx-page" data-page="key" data-tk="key"></div>`（固定页 DOM 常驻，关标签只摘 `.on` 不销毁，便于从起始页收藏重开；`pinned:true` 的标签不显示 ×） |
| 手机浏览器地址栏/标签行为 | 地址判定 `fxLooksUrl()`、搜索 `fxSearchUrl()`、禁止内嵌名单 `FX_NO_FRAME`、标签创建统一走 `fxFrameTab()`（同地址复用）/`fxNewBlank()`/`fxOpenFixed()`；**任何增删标签的操作最后都要 `fxActivate()` 或 `fxPaintBar()`，面板开着时再 `fxRefreshSheet()`**，计数与面板才不会对不上 |
| 手机屏载入共用子页（如音乐） | 照「主屏新 App」四步，屏体只写 `nav('主屏','标题')` + `<div class="scr-body ms-body"><iframe class="ms-frame">`；iframe 的 `src` 留空、在 `openScr('scr-xxx')` 首次进入时再赋值（懒加载）；首帧主题按当前手机外观态放 hash `#theme=dark|light`，外观切换时 `postMessage({type:'xz-theme', theme})` 通知 iframe（hash 不进请求、离线缓存键仍按无 hash 命中）；`APP_MANIFEST` 同步登记（图标显隐/排序）；样式写 `ios/ios26.css`（`.scr.xxx` 段） |
| 两端都要的功能 | 桌面照 §2.6 做一份，手机照本节做一份；数据层共用，**交互不要硬套**（例：桌面终端 `cd/reveal` 能定位到访达具体条目，手机只 `openScr('scr-doc')`） |

---

## 4. 两端共享的东西（别搞成双份）

| 文件 | 内容 | 两端谁在用 |
|---|---|---|
| `os/cases.js` | Claude Fable / Claude Design 两套案例（21 条） | 桌面 Safari、手机仿 Safari、`os/case-sites/*` 页 |
| `os/icons/`、`os/avatars/`、`os/qrs/`、`os/media/` | 图片/音效素材（`os/covers/` 已随二期收尾删除） | 两端都引 `os/icons/`（手机 `mobile.html` 也直接从 `os/icons/` 取图标）；其余多为桌面端 |
| `site/`、`safeip/`、`tools/` | 同源内嵌页 | 两端 Safari iframe 都嵌它们（协议见 MAINTENANCE §9） |
| `os/music/` | **音乐应用子页**（`index.html` + `style.css` + `style-classic.css` + `layout-carpad.css` + `pad/index.html` + `js/{store,providers,lx,radio,app}.js`，与上游 Ausic 直拷同源，规程见 §2.7），纯静态、无后端：在线搜索（网易云/QQ/酷我）、自定义音源（Meting / 洛雪脚本）、本地音乐、歌词、电台、点底栏展开的沉浸式「正在播放」页 `#npv`、iOS 后台连播缓解（预取下一首直链 / `loop` 回绕 / 回前台恢复）与 MediaSession 锁屏控制 | 桌面 `os/music.js` 窗口 iframe、手机 `ios/apps.js` 的 `musicScr()` 全屏 iframe；两处 `os/music/index.html?v=` 戳必须同号 |
| `sw.js` / `offline-list.js` / `offline-ui.js` / `offline.css` | **离线缓存模块（双端共用一套，不分 os/ios）**：SW 拦截 + 清单 + 独立浮层面板 | 两端 HTML 都引入同一套；入口 `window.XZOffline.open()`（桌面设置「通用」/ 手机设置「一键清爽」下方）；架构与纪律见 MAINTENANCE §12b |

**功能只在某一端有，是正常的，不要硬补**（除非圣上点名双端）：电脑端独有的如启动台、程序坞配置、桌面小组件、菜单栏与状态栏、`⌘` 快捷键、访达图标视图与历史栈、Photopea；**外观深浅双端各有开关**（桌面 `os/settings.js`，手机 `settingsScr()` 三档 dark/light/auto，均写各自 localStorage，手机默认 auto 跟随系统深色或深色壁纸，音乐 iframe 随宿主主题联动）；手机端独有的如主屏 `data-scheme` 唤起原生 App（函数保留、当前无图标在用）、二维码弹层、通讯录拨号动画（拨号音效）、iOS 液态玻璃名片、**多标签浏览器**（底部工具条/地址胶囊/起始页/标签面板，桌面端没有这套，只在手机端做了）。**便签已双端各有一套**：桌面是浮窗多开（`os/notes.js`，`xz.stickies.v2`），手机是列表 + 全屏编辑（`ios/apps.js` 的 `notesScr()/initNotes()`，`xz.notes.ios.v1`），功能点（5 色 / 首行作标题 / 自动保存）对齐、形态各按本端习惯来。**时钟也已双端各有一套**：桌面是 316×470 小窗（`os/clock.js`，大模拟表盘），手机是全屏浅色三页（`ios/apps.js` 的 `clockScr()/initClock()`，去掉大表盘、加数字格与快捷分钟，`xz.clock.ios.cities`），见 MAINTENANCE §8.3。**设置也已双端各有一套（手机版只做适合手机的部分）**：桌面是 `os/settings.js` 窗口（外观深浅 / 壁纸 / 桌面与程序坞 / 桌面小组件 / Safari / 关于）；手机是浅色全屏页 `settingsScr()/initSettings()`（`ios/apps.js`，`xz.settings.ios.v1`），有 壁纸（6 款竖屏渐变 + 相册选图）、锁屏天气（默认关闭，定位/搜索/常用城市选城）、主屏与 Dock 图标显隐（25 枚，设置锁定）、Safari 浏览器（关闭默认站点）、关于（恢复默认），不做深色模式、Dock 与小组件配置，见 MAINTENANCE §8.4。**小游戏也已双端各有一套**（2048、贪吃蛇、扫雷、涂鸦板、计算器、俄罗斯方块、五子棋、围住小猫、数独；桌面另有纸牌接龙，手机端评估后暂不移植），两端算法同源、交互各按鼠标/触控重写（整盘放大选点 vs 直接点按等，见 MAINTENANCE §8）。判断标准：**这个交互依赖鼠标/多窗口/桌面空间 → 电脑端；依赖触屏/全屏手势 → 手机端；纯内容浏览（收藏、文档、视频、Safari 开标签）→ 两端都要，各写各的。**

---

## 5. 命名与编码约定（读代码时的「拼音表」）

### 5.1 全局对象（`window.XZ*`）

| 对象 | 文件 | 作用 |
|---|---|---|
| `XZWM` | `os/wm.js` | 窗口管理 |
| `XZApps` | `os/apps.js` | 桌面内置应用（终端/访达/Safari/通讯录） |
| `XZLaunchpad` | `os/launchpad.js` | 启动台 + `openApp(id, arg)` 统一入口 |
| `XZDock` | `os/dock.js` | 程序坞渲染与 `open(id)` |
| `XZSettings` | `os/settings.js` | 系统设置窗口（`open(tab)`） |
| `XZWall` | `os/wallpaper.js` | 自定义壁纸（`prepare/put/has/url/size/remove/reapply/booted`） |
| `XZNotes` | `os/notes.js` | 便签（`open/restore/focus(id)`） |
| `XZWidgets` | `os/widgets.js` | 桌面小组件（`setOn/isOn/resetPos/resetAll/onCount/items`） |
| `XZCalc / XZClock / XZGame2048 / XZGameSnake / XZGameMine / XZGameTetris / XZGameGomoku / XZGameCatchCat / XZGameSudoku / XZGameSolitaire / XZDoodle / XZPhotopea` | `os/*.js` | 各小工具/小游戏（懒加载，统一 `.open()`）；手机端对应的 21 个小游戏没有全局对象，都在 `ios/apps.js` 的 `initXxx()` 里 |
| `XZMusic` | `os/music.js` | 桌面端 Ausic（原「音乐」）窗口（`open()`；窗口里 iframe 载 `os/music/` 子页，`os/music/` 内部全局 `MusicApp`（`state/play/audio`），不经 `XZ*` 命名；`os/music/` 是独立项目 `aunger01/Ausic` 的同源镜像，Ausic 为上游、升级以 Ausic 为准**整文件直拷**同步过来、不再剥壳，步骤见 §2.7） |
| `XZSysVol`（`os/sysvol.js`，2026-12-25 二期第 1 批） | 双端共用：系统组件目录 + 保护白名单 + 已卸载状态，`localStorage['xz.sysvol.v1']`，变更派发 `xz-sysvol` | 双端已接：桌面（启动台 / 程序坞 / 系统设置「系统卷」/ 访达系统卷只读视图）；手机（主屏与 Dock 渲染过滤 `svOffKey` / 设置「系统卷」/ 文件 App 只读行，第 2 批） |
| `XZCases` | `os/cases.js` | Claude Fable / Claude Design 两套案例（21 条），桌面 Safari 与手机仿 Safari 用；`XZCollections` / `XZContent` 已随 `collections.js` / `content.js` 删除（2026-12-25 二期收尾） |
| `XZIOS` | `ios/apps.js` | 手机端导航（`openScr/back/goHome/showQr`） |

### 5.2 CSS 类名前缀（避免撞车）

| 前缀 | 归属 | 例子 |
|---|---|---|
| `dw-` | 桌面小组件 | `.dw-clock` `.dw-n-row` |
| `st-` / `.sticky` | 便签 | `.st-head` `.st-flash` |
| `s-` | 系统设置 | `.s-nav` `.s-dk` `.s-pane`（注意 `.s-seg` 已被贪吃蛇占用，故分段控件叫 `.s-mode`） |
| `lp-` | 启动台 | `.lp-grid` `.lp-app` |
| `fl-` / `fp` / `fx-` | 访达/文件、仿 Safari（`.fx-*` 仅手机端，全在 `ios26.css`） | `.fl-search` `.fx-bar` `.fx-pill` `.fx-sheet` |
| `nt-` / `.scr.notes` | 手机便签 | `.nt-row` `.nt-ta` `.nt-palette` `.nt-confirm` `.nt-fab` |
| `ck-` / `.scr.clock` | 手机时钟 | `.ck-tab` `.ck-city` `.ck-sw-time` `.ck-ti-ring` `.ck-btn` |
| `se-` / `.scr.se` | 手机设置 | `.se-card` `.se-wthumb` `.se-tg` `.se-prevs`（`st-` 已归桌面便签，手机设置特意用 `se-` 避开） |
| `g-` | 两端小游戏共用外壳（2048/贪吃蛇/扫雷/涂鸦板/俄罗斯方块/五子棋/围住小猫/数独等） | `.g-app` `.g-head` `.g-over` `.g-btn` |
| `gm-` / `cc-` / `sd-` | 手机五子棋 / 围住小猫 / 数独 | `.gm-pieces` `.gm-zoomed` `.cc-board` `.cc-cell` `.sd-cell` `.sd-pad` |
| `m3-` | 手机消消乐 | `.m3-grid` `.m3-cell` `.m3-t` `.m3-over` |
| `ch-` | 手机国际象棋（`ch-` 前缀；棋子 `.ch-pc`，注意别与桌面无关类冲突） | `.ch-grid` `.ch-sq` `.ch-pc` `.ch-over` `.ch-promo` |
| `xq-` | 中国象棋（棋盘线稿 `.xq-lines`、圆子 `.xq-pc.r/.b`；注意别与桌面无关类冲突） | `.xq-grid` `.xq-pt` `.xq-lines` `.xq-pc` `.xq-over` `.xq-seg` |
| `llk-` | 手机连连看（象牙牌 `.llk-t`、连线层 `.llk-lines` / `.llk-line`；屏幕 `.scr.lianlian`） | `.llk-grid` `.llk-cell` `.llk-t` `.llk-board` `.llk-lines` `.llk-over` `.llk-pill` |
| `sb-` | 手机推箱子（地格 `.sb-c/.sb-floor/.sb-wall`、木箱 `.sb-box(.sb-box-on)`、小人 `.sb-player`；屏幕 `.scr.sokoban`） | `.sb-board` `.sb-c` `.sb-box` `.sb-goal` `.sb-player` `.sb-pad` `.sb-over` |
| `dg-` | 手机合成大西瓜（**勿用 `d-`：涂鸦板已占 `.d-*`，会误套 `.d-start{display:none}` 等把开始按钮藏掉**；屏幕 `.scr.dxg`，只在本段作用域） | `.dg-stage` `.dg-canvas` `.dg-next` `.dg-next-cv` `.dg-tip(.hot)` `.dg-ready` `.dg-start` `.dg-over` `.dg-again` `.dg-bar` `.dg-score-val` `.dg-best-val` |
| `zl-` | 召唤神龙（手机 `.scr.zhsl` 段 + 桌面 `.window.app-zhsl` 段，各自作用域内复用同一前缀；勿用 `z-` 以外的通用前缀） | `.zl-stage` `.zl-frame`（iframe 承载 `ios/zhsl/` 原版 Cocos 工程）`.zl-ready` `.zl-card` `.zl-diffs` `.zl-diffbtn` `.zl-lvbtn` `.zl-g-btn` `.zl-start` `.zl-bar` `.zl-new`；桌面另有 `.zl-status` `.zl-dot` `.zl-st-t` `.zl-back` `.zl-hint`；两端共用 `.zl-note`（当前档位说明）`.zl-lvbox`（起手等级区，普通三档 `hidden`、仅无敌档展开）`.zl-lvcap`（手机旧矢量版 `.zl-canvas` `.zl-hud` `.zl-tip` `.zl-over` `.zl-win` 等样式仍在 CSS 里但已不使用） |
| `m-` / `t-` / `g2048-` / `s-` / `calc-` / `d-` | 手机扫雷 / 俄罗斯方块 / 2048 / 贪吃蛇 / 计算器 / 涂鸦板 | `.m-cell` `.t-board` `.g2048-body` `.s-seg` `.calc-keys` `.d-canvas`（手机 `.s-` 是贪吃蛇，桌面 `.s-` 是系统设置，分属不同文件不冲突） |
| `clk-` / `d-` / `p-` | 时钟 / 涂鸦板 / Photopea | `.clk-ti-arc` `.d-canvas` `.p-frame` |
| `ms-` / `.app-music` / `.scr.music` | 音乐应用外壳（桌面 `os/miniapps.css` 末尾 `.window.app-music` 段、手机 `ios26.css` 末尾 `.scr.music` 段，只有 `.ms-app` `.ms-frame` `.ms-body` 几个壳类；播放器本体类名（`.stage` `.topbar` `.sidebar` `.rail` `.npv*` 等）在 `os/music/style.css` 内自洽，别在外部复用这些泛名） | `.ms-app` `.ms-frame` `.ms-body` |
| `ios-` | 手机版 | `.ios-danmaku`（主屏专属），其余手机类按屏命名 |

**通用的坑**：两端都有「变量/类名拍脑袋撞车」的历史（`.s-seg`、`.g-new`），新加样式先全局搜一下前缀。

### 5.3 本地存储与事件

| 键 / 事件 | 内容 |
|---|---|
| `localStorage['xz.settings.v1']` | `{wall, theme, seconds, dockAuto, fxBlank, dock, links}`（系统设置；`fxBlank` 默认 `true`；一次性迁移 `xz.settings.freshv2` 置真 `fxBlank`、`xz.settings.freshv3` 把老存档被清爽隐藏的 `team` 补回 `dock`，`desktop.html` 首帧内联脚本 + `settings.js read()` 双保险；「一键清爽模式」开关已于 2026-12-31 撤掉，通讯录默认显示；`links` 为可编辑快捷站点 `[{name,url}]`，默认「个人主页 https://l1n2.com」「私藏好站 https://nav.l1n2.com」，最多 8 条、只放行 `http/https`，桌面「前往」菜单与手机 Safari 新标签页书签共用） |
| `localStorage['xz.stickies.v2']` | 便签数组 `{id,text,color,x,y,collapsed,w,h}`（v1 自动迁移） |
| `localStorage['xz.widgets.v1']` | 小组件 `{on:{clock,calendar,weather,notes}, pos:{id:{x,y}}}` |
| 另有 `xz.widgets.weather.loc` / `xz.widgets.weather.cache`、`xz.2048.v1`、`xz.snake.v1`、`xz.mines.v1`、`xz.doodle.v1`、`xz.doc.view` | 各小工具/访达视图偏好，均为 `xz.` 开头 |
| `localStorage['xz.notes.ios.v1']` | **手机便签**数组 `{id,text,color,pinned,updated}`（`color` ∈ `yellow/pink/mint/sky/lilac`；与桌面 `xz.stickies.v2` 分开存） |
| `localStorage['xz.clock.ios.cities']` | **手机时钟**城市数组 `[{tz,name}]`（`loadCities` 兼容旧纯 tz 字符串数组迁移；空数组 = 用户删光城市，合法存档、不回落默认；与桌面 `xz.clock.cities` 分开存） |
| `localStorage['xz.settings.ios.v1']` | **手机设置** `{wall, fxBlank, theme}`（`wall` ∈ `night/dawn/aurora/ocean/mint/dusk/aunger/custom`，坏值回落 `aunger`（2026-12-18 默认改澄蓝）；`fxBlank` 关闭默认站点，默认 `true`（`stRead()` 无存档时给真）；与桌面 `xz.settings.v1` 隔离） |
| `localStorage['xz.settings.ios.v1.apps']` | **手机主屏/Dock 图标显隐＋顺序＋分屏**（（默认见下）**v5**：`{v:5, home:[[第1屏 key…],[第2屏 key…],…], dock:[4 槽，key 或 null], hidden:[隐藏 key], origin:{key:{zone,slot,page}}, pg:停留页(0 起), cap:每屏格数}`；26 个 key 三段互斥，`settings` 固定 `dock[0]`、不可隐藏；每屏 4 列、行数按机型可用高度 4~7 行实算（小屏 20、中屏 24、大屏 28 枚/屏），拖边缘翻屏/新建屏、空尾屏收回、记住停留页；缺失/null = 按 manifest 全显（含 `team`）；**2026-12-25 二期第 0 批**：`APP_MANIFEST` 删 `wechat/shipinhao/videos` 三项，清爽曾隐藏 `team`（迁移键 `xz.fresh.ios.v2`）；**2026-12-31 清爽开关撤掉**：一次性迁移 `xz.fresh.ios.v3` 解冻 `team`，新建存档 `hidden` 不再含 `team`；老 v4（固定 20 一屏）/ v3（home 一维数组）/ v2（`{v:2, order, hidden}`）/ 更早数组格式由 `appsReadState()` 自动打平、按当前容量重切落盘，老存档缺 `lianlian`/`sokoban` 等新 key 时补齐（v2 按 manifest 顺序插回、v3/v4/v5 补到末屏末尾）；显隐切换 / 拖动排序 / 跨页拖动 / 显示全部 / 恢复默认都写这里并 `appsApply()` 重建 DOM，只存本机） |
`localStorage['xz.wx.ios.v1']` | **锁屏天气** `{on, city}`，`city` 为 `{id,name,lat,lon,tz}`（默认关；`on:true` 才显示胶囊，兼容旧 `city` 为 id 字符串；`id` 为常用城市 id / `loc` 定位 / `geo-<geocoding id>` 搜索；与桌面天气小组件隔离）
`localStorage['xz.wx.ios.cache']` | **锁屏天气缓存** `{code, temp, max, min, city, ts}`，断网时回退并标「缓存」；换城市/定位/搜索时清空 |
| `IndexedDB 'xz-wall-ios'` / 表 `wall` / 键 `custom` | **手机自选壁纸** Blob（与桌面 `xz-wall` 分开；不进 localStorage） |
| **手机小游戏键** | `xz.2048.ios.v1`、`xz.snake.ios.v1`、`xz.doodle.ios.v1`、`xz.mines.ios.v1`、`xz.tetris.ios.v1`、`xz.gomoku.ios.v1`、`xz.catchcat.ios.v2`、`xz.sudoku.ios.v1`、`xz.sudoku.ios.best`、`xz.match3.ios.v1`、`xz.chess.ios.v1`、`xz.xiangqi.ios.v1`（两者都只记难度 `{d:1~3}`，不存棋局）、`xz.lianlian.ios.v1`（`{lv: 下一关关卡号, cleared: 已通过最高关}`，只记进度不存盘面）、`xz.sokoban.ios.v1`（`{lv: 下一关关卡号, cleared: 已通过最高关, best: {关号: 最少步数}}`，只记进度不存盘面；与桌面 `xz.<名>.v1` 分开存，互不串档；围住小猫 11×11→9×9 时 v1 升到 v2） |
| `IndexedDB 'xz-wall'` / 表 `wall` / 键 `custom` | 桌面自定义壁纸 Blob（不进 localStorage） |
| `localStorage['xz.zhsl.v1']` | **桌面召唤神龙** `{startLv, diff}`（`startLv` 1~9 起手等级、仅 `diff=god` 无敌档生效，普通三档固定 inv=1；`diff` `easy/normal/hell/god`，默认 1 / normal；与手机 `xz.zhsl.ios.v1` 隔离） |
| `localStorage['aunger-music:v1:*']` + `IndexedDB 'aunger-music'` | **音乐应用**（`os/music/js/store.js`）：主题/偏好/歌单/收藏/自定义音源（含洛雪脚本源码）存 localStorage，键前缀 `aunger-music:v1:`（如 `:theme`、`:prefs`）；本地音频与歌词 Blob 存 IndexedDB `aunger-music`；不进 `xz.` 命名空间、与 OS 设置互不影响；内嵌进 OS 时主题跟随宿主（`data-os-theme=1`，不写 `:theme`） |
| 自定义事件（`document` 上） | `xz-settings`（设置变更）、`xz-notes`（便签已保存）、`xz-wall`（壁纸已换）、`xz-widgets`（小组件变更） |

新增持久化：键名一律 `xz.<模块>.v1`，**读的时候 try/catch 并给默认值，坏数据要能自愈**（参考 `dock.js` 的 `read()`、`widgets.js` 的 `load()`）。

### 5.4 HTML 数据属性约定

`data-app`（窗口/应用 id，Dock 灯依赖）、`data-dock`（Dock 项 id）、`data-act`（手机主屏屏 id）、`data-fxapp`（主屏 AI 内嵌图标 key，对应 `FX_HOME_APPS`）、手机时钟一组 `data-cktab`/`data-ckpane`（页签与面板）、`data-tz`/`data-name`（城市行）、`data-ckmin`（计时器快捷分钟）、手机浏览器一组 `data-fxedit`/`data-fxcancel`/`data-fxnav`/`data-fxshare`/`data-fxsheet`/`data-fxnew`/`data-fxswitch`/`data-fxclose`/`data-fxblank`、便签一组 `data-id`（条目 id）/`data-nc`（色名）、`data-tab`（设置导航）、`data-wall`（壁纸）、`data-pane`（设置面板）、`data-note-id`（便签摘要行）；手机设置一组 `data-sewall`（壁纸 id 或 custom）/ `data-sew`（选择格缩略图）/ `data-secus`（更换/移除照片）/ `data-setg`（关闭默认站点开关）与 `html[data-ios-wall]`（当前壁纸，首帧由 `mobile.html` 内联脚本先写一次）……**JS 一律用 `closest('[data-xxx]')` 做事件委托**；给 JS 用的类名与给样式用的类名尽量分开（状态类如 `.on/.open/.active/.running/.full/.lock` 统一由 JS `classList.toggle` 控制）。

### 5.5 编码红线（两端通用）

1. **无构建、无依赖**：不引入 npm/打包器/框架；第三方图形库若原本已在页面上就保持原样。
2. **先转义再拼串**：所有来自数据/存储/URL 的字符串过 `esc()`；高亮（`<em>`）要**先切片原文再逐段转义**，别先转义再插标签。
3. **IME 安全**：中文输入框所在节点不能被整块 `innerHTML` 重建（搜索实时重绘只重绘结果区）。
4. **手势安全**：`setPointerCapture` 会重定向 `pointerup/click`，要按钮生效就 `pointerdown` 停冒泡，或改记 `pointerdown` 的 target。
5. **触屏/小屏**：电脑端小工具按钮不能只靠 hover/右键；手机端长按/滑动/双指等已有范式别冲突（扫雷长按 420ms 插旗、游戏用触屏滑动 + 键盘）。
6. **少网络请求**：图片 `loading="lazy"`；首屏不预取大图/外部 iframe；外部服务仅在用户点开时请求（Photopea、天气组件关闭后零请求）。
7. **留署名与许可**：内嵌工具/上游代码的作者声明不去掉；不新增第三方埋点/网络统计。
8. **改完必 bump `?v=`**（改哪个 bump 哪个，见 MAINTENANCE §5.1），改完本地起服务验收 0 报错再谈提交。
9. **提交身份**：author/committer 均 `Aunger <aunger01@users.noreply.github.com>`，见 MAINTENANCE §4.2。

---

## 6. 验收姿势（本地）

```bash
# 在仓库根目录起静态服务（本地没有 Functions，/desktop.html 与 /mobile.html 都是 200）
python -m http.server 8777
```

- 用 Playwright（本机验收脚本习惯放仓库外的 `_tmp/`，不进仓库）：桌面先 `page.evaluate(() => document.querySelector('#lockscreen')?.remove())` 或点解锁，再操作；每个改动至少断言：功能结果、刷新后持久化、**`pageerror` / `console.error` 为空**、`response.status() >= 400` 为空，并截图目视。
- 手机版：视口设成手机尺寸（约 390×844）访问 `http://localhost:8777/mobile.html?ios=1`，或桌面视口加 `?ios=1` 强制进手机版；点解锁按钮 `.lock-enter` 进入主屏。
- 手机小游戏要用**真实触控事件**验收（无头 Chrome 走 CDP `Input.dispatchTouchEvent`，或 Playwright touchscreen），并在 430 / 393 / 375 / 320 多档宽度各跑一遍：只看 mouse click 发现不了热区过小、行缝点不到、圆点溢出被裁这类问题。断言项：单点命中/忽略（占用格、暗牌）、几何不溢出且落在容器内、存档键隔离、刷新续玩、结算后按钮仍可点、`PAGEERROR`/`console.error` 为空。
- 手机浏览器与便签同样按真实触控逐档验收：浏览器查地址提交（网址/搜索词/禁止内嵌站点外开提示）、标签面板计数与列表一致、关标签后的激活切换；便签中文输入用 CDP `Input.insertText`，断言 `localStorage['xz.notes.ios.v1']` 内容、刷新续存、空白新便签被丢弃。**造种子数据要先导航到同源其它页（如 `/site/`）写 localStorage 再打开 `mobile.html`**，否则会被页面自己的初始存储覆盖。
- 锁屏天气验收：CDP 开页面等实拉，断言 `.lock-wx` 文案含温度与城市、`xz.wx.ios.cache` 有值且 `code/temp` 合理；设置里切城市断言 `xz.wx.ios.v1.city` 变、toast、缓存清空后立即重拉；关开关断言胶囊 `hidden=true`（`disp:none`）、刷新后仍关；失败降级用 `Fetch.enable` 只拦 `*open-meteo.com*`（不能全局断网，否则本地页也开不了），断言胶囊回退缓存且 `.lock-wx-tag` 显示「缓存」；三档 393/375/320 无横向溢出、零报错。
- 手机设置（壁纸 / 天气 / 主屏与 Dock 图标 / 浏览器 / 关于）验收：CDP 真实触控点 Dock 第一个「设置」图标进屏；选渐变断言 `html[data-ios-wall]`、`localStorage['xz.settings.ios.v1']`、预览与 `body` 的 `backgroundImage`、刷新后锁屏仍生效；自选照片用 `DOM.setFileInputFiles` 给隐藏 `.se-file` 塞图（`Runtime.evaluate` 取 objectId），断言压缩提示、内联 `--ios-wall` 是 blob 地址、刷新后从 IndexedDB 续上、移除后回落极光（2026-12-17 默认由星夜改极光）且 IndexedDB 键为 null；「关闭默认站点」开 → 进 Safari 计数 1 且只有空白页、起始页收藏可点开，关 → 再进恢复 4 个固定标签；主屏与 Dock 图标显隐：默认 22/22，点某格隐藏后主屏/Dock 对应元素 `display:none` 且计数减一，点「设置」只 toast 不隐藏（🔒），刷新保持，点「显示全部图标」或「恢复默认」恢复全显。拖动排序验收（CDP 触控 `Input.dispatchTouchEvent`：`touchStart` 按住 650ms → 分步 `touchMove` → `touchEnd`）：长按进 `body.apps-editing` 且不误开 App、不松手点空白退出；主屏内拖 doodle→team 后首格为 doodle 且总数 18；Dock 内 fx→settings 得 `fx,settings,term,doc`；跨区主屏 notes→Dock term 为交换（term 回 notes 原位、仍 18+4）；Dock settings→主屏 g2048 交换后设置页分组跟随（settings 归主屏组）；刷新顺序/隐藏都保持；短按仍能开 App；320×568 窄屏拖拽无溢出、末排不压 Dock。
- 线上复验：push 后先轮询动态页（`/desktop` 或 `/mobile`）看版本号是否换新，再对静态文件做哈希比对，最后跑一遍线上冒烟；注意 CF 软 404 与边缘缓存坑（MAINTENANCE §12）。

---

## 7. 读源码的最短路径

- **只想看桌面怎么跑**：`desktop.html`（壳 + 首帧脚本）→ `os/wm.js`（窗口）→ `os/apps.js` 的 `APPS`/`open`（应用）→ `os/launchpad.js` 的 `APPS`/`openApp`（小工具入口）→ `os/settings.js`（设置如何驱动 `html[data-*]`）→ 需要哪个小工具再看对应 `os/xxx.js`。
- **只想看手机怎么跑**：`mobile.html`（主屏/底栏 DOM）→ `ios/apps.js` 末尾「装载 & 导航栈」与 `document.body` 的 click 委托 → 再按 `data-act` 跳去看对应 `xxxScr()` / `fx*` / `renderFiles()`。
- **想加东西**：先对照本文 §2.6 / §3.4 找到落点，再查 MAINTENANCE §5.1 确认要 bump 的版本号，最后按 §6 验收。

> 本文与代码不一致时，以代码为准，并回来修正本文（顺手更新顶部「最后核对」）。
