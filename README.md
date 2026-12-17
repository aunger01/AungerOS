# Aunger OS

一个跑在浏览器里的「个人桌面」：打开就像进入一台电脑——菜单栏、桌面、窗口、Dock、桌面小组件、启动台一应俱全，站点收藏、下载资源、教程与案例都收在里面。

- **电脑版** `desktop.html`：仿 macOS，完整窗口管理（拖拽 / 缩放 / 最小化 / 关闭）、Dock、菜单栏、启动台小工具、桌面小组件、系统设置、终端、访达、Safari 预览
- **手机版** `mobile.html`：仿 iOS，主屏 17 枚图标与全屏 App 视图（文件、多标签浏览器、便签、时钟、设置、通讯录、终端，以及 2048、贪吃蛇、涂鸦板、计算器、扫雷、俄罗斯方块、五子棋、围住小猫、数独 9 个小游戏/工具）
- **入口** `index.html`：按设备自动分流

纯静态，无需构建，丢到任意静态托管即可。

## 里面放了什么

| 位置 | 内容 |
|---|---|
| 访达 › 标签 | 站点的 11 个分类（智能AI、软件聚合、办公设计、代码聚合等），点开平铺列出；支持列表/图标视图与全库实时搜索 |
| 访达 › 位置 › 下载合辑 | 142 条资源，按 9 类归档；点一条展开「详情页」，各渠道链接与提取码一并列出 |
| 访达 › 位置 › 教程文档 | 文档链接列表 |
| 访达 › 位置 › 教程视频 | 视频作品，缩略图 + 标题，点开原页面播放 |
| 终端 | `help` / `about` / `stats` / `team` / `docs` / `cases` / `find` / `sudo` 等 |
| 通讯录 | 名片与拨号动画 |
| 小游戏 | 手机版主屏 9 个：2048、贪吃蛇、涂鸦板、计算器、扫雷、俄罗斯方块、五子棋、围住小猫、数独；电脑版启动台同样都有，并另有纸牌接龙（手机端暂未移植）。两端各写一套：手机版按触控重新设计（大按钮、顶栏用时/难度胶囊、窄屏单独收一档），存档按端隔离（`xz.<游戏>.ios.v1`），五子棋带「整盘放大选点」，围住小猫改为 9×9 大格直戳（连续点击不晃眼） |
| Safari | 默认四页标签：**安杰主页**（本站单页版）、两个 Claude 案例页、**IP 检测**；点主页里的工具卡片会像案例一样**动态开新标签**（带 × 可关，首次点击才加载）；系统设置可开「关闭默认站点」改以空白新标签启动 |
| 手机版 Safari | 与桌面同源的**多标签浏览器**（单窗口，不抢系统标签）：底部工具条「‹ 后退｜地址胶囊｜› 前进｜分享｜标签数」；点胶囊输入网址或搜索词（先判网址，否则元宝搜索 `so.qq.com/isearch`），预览标签内继续输入会原地跳转并记前进/后退历史；固定四标签（安杰主页 / Claude Fable / Claude Design / IP 检测，IP 固定不可关），标签面板可切换、× 关闭、＋ 新建 iOS 起始页（收藏四宫格），全关自动补一张空白标签；命中禁止内嵌名单的站点直接以系统新标签打开并提示；主屏豆包/元宝搜索两枚也在内嵌 Safari 里开预览标签（同址复用）；原 MonkeyCode 图标因官方免费版不再支持新建任务，2026-12-17 已从两端下架；设置里开「关闭默认站点」后，下次打开 Safari 只开一张空白新标签页（四个固定标签不再自动加载，起始页收藏仍可点开），关掉则恢复默认站点 |
| 手机设置 | 只做适合手机的部分：**壁纸**（6 款竖屏渐变：星夜/晨曦/极光/深海/薄荷/暮霞，点选即同时用于锁屏与主屏；也可从相册选照片，自动压缩长边 ≤2560 存本机 IndexedDB，可更换/移除）、**Safari 浏览器**「关闭默认站点」（下次打开 Safari 只留一张空白新标签页）、**关于**（系统 / 主屏图标数 / 内置小游戏数 / 资源版本、恢复默认设置、GitHub 链接）；设置存 `xz.settings.ios.v1`，与桌面 `xz.settings.v1` 隔离 |
| 启动台（Launchpad） | 点 Dock 左端九宫格或系统设置入口打开，20 个应用：18 个站内（终端、访达、Safari、通讯录、计算器、便签、时钟、2048、贪吃蛇、扫雷、俄罗斯方块、五子棋、围住小猫、数独、纸牌、涂鸦板、Photopea、系统设置）+ 豆包、元宝搜索两个 AI 外链（走 Safari 内嵌）；首次点开才加载脚本 |
| Dock 的 AI 外链 | 豆包、元宝搜索（so.qq.com）两个图标走「Safari 内嵌」：点一下直接在 Safari 窗口里开标签，可无感对话 |
| 桌面小组件 | 时钟、日历、天气、便签摘要四张毛玻璃卡片，可拖动记位；便签摘要点某一行可置顶打开那张已有便签 |
| 系统设置 | 外观（深浅色、6 款内置壁纸 + 本机自定义壁纸）、桌面与程序坞（时钟秒、Dock 自动隐藏、Dock 图标显隐 23 选 16）、桌面小组件、Safari、关于（恢复默认） |
| 便签 | 仿 macOS 便笺，多开、5 色、折叠、缩放、自动保存、刷新恢复 |
| 手机便签 | 对齐桌面便签的功能点（5 色、首行作标题、其余行拼预览、自动保存），形态改为 iOS 备忘录：列表 + 全屏编辑，右下 ＋ 新建、置顶、点色钮换色、删除二次确认；空白新便签返回自动丢弃；存档在 `xz.notes.ios.v1`，与桌面 `xz.stickies.v2` 互不影响 |
| 手机时钟 | 移植桌面 `os/clock.js` 三页，全屏浅色 iOS 风：世界时钟（本地时间大表盘 + 城市卡片带小表盘/时差/移除，中文/英文/拼音搜索添加，默认城市按设备时区去重，可删空）、秒表（大号等宽数字 + 开始/暂停/继续、计次、复位，计次最新在上）、计时器（圆环进度 + 时/分/秒数字格 + 1/3/5/10 分钟快捷，到点红闪 + 三声提示音 + 振动，离开页面仍照常计时）；城市存 `xz.clock.ios.cities`，与桌面 `xz.clock.cities` 隔离 |

## 目录结构

```
index.html          入口，按设备跳转
desktop.html        电脑版
mobile.html         手机版
os/                 电脑版脚本、样式与素材
  wm.js apps.js     窗口管理 / 应用注册表 + 访达 + Safari
  desk.js menu.js statusbar.js   桌面图标、菜单栏、状态栏
  launchpad.js dock.js          启动台与小工具统一入口 / 程序坞动态渲染
  settings.js wallpaper.js widgets.js notes.js   系统设置、自定义壁纸、桌面小组件、便签
  calc.js clock.js 2048.js snake.js minesweeper.js doodle.js photopea.js tetris.js gomoku.js catchcat.js sudoku.js solitaire.js   懒加载小工具与小游戏
  collections.js content.js cases.js   共享数据（collections 由脚本生成，勿手改）
  case-sites/       案例页面本体
  os.css appstyles.css miniapps.css   样式
  icons/ covers/ avatars/ qrs/ media/ 图标与素材
ios/                手机版逻辑与样式（ios/apps.js + ios.css → ios26.css；全部逻辑——含多标签浏览器、便签、时钟、设置——与 9 个小游戏都在 apps.js 单文件里）
site/               安杰主页（单页版，供 Safari 内嵌）
safeip/             IP 检测（同源子目录运行，不含 docs/ 与测试）
tools/              内嵌小工具站（SBTI / 卡面工坊 / 你不会百度吗 / 掌中诀）
functions/          Cloudflare Pages Functions（根路径按 UA 分流）
scripts/            数据生成器（访达数据）
CONVENTIONS.md      双端开发规范与源码导读：电脑端/手机端分别怎么搭、新功能写在哪
MAINTENANCE.md      维护手册：改什么、怎么验、怎么发、坑在哪
```

## 本地运行

```bash
python3 -m http.server 8000
```

打开 <http://localhost:8000> 即可。

## 部署

纯静态托管即可，现主站挂 **Cloudflare Pages**（自定义域 `os.l1n2.com`），GitHub Pages 作为备用站点并行保留。

- `functions/index.js`：根路径按 UA **200 直出** `/mobile` 或 `/desktop` 正文（异常才兜底 302；`?ios=1` / `?mac=1` 可强制切换）
- `_headers`：HTML 即时校验、`os/`、`ios/`、`site/`、`safeip/`、`tools/` 静态资源 7 天缓存
- 资源引用带 `?v=` 版本号，改动后记得同步 bump，避免访客读到旧缓存

## 维护

- 先读 **[CONVENTIONS.md](CONVENTIONS.md)**：双端开发规范与源码导读——读完就知道电脑端（`os/` 窗口体系）和手机端（`ios/` 全屏栈）分别怎么搭、新功能该写在哪、命名与编码约定。
- 再读 **[MAINTENANCE.md](MAINTENANCE.md)**：改数据、加工具、发版验收、排坑全在那份。

## 说明

- **不收集访客数据**：`os/presence.js`（多人光标）与 `os/analytics.js`（访问埋点）入口默认关闭，不会向任何第三方服务发送数据。如需启用，在脚本加载前设 `window.XZ_REMOTE_ENABLED = true` 并自行配置服务地址。
- **隐私**：仓库内不含账号、令牌、手机号等凭据，也不含后台地址；通讯录中的名片为演示数据，二维码仅指向本人的公众号与视频号。
- 案例页面位于 `os/case-sites/`，为演示用途；`site/` 与 `safeip/` 为同源内嵌页，各自保留原有许可。

## 来源与协议

- **来源**：本项目基于 [`chuspeeism/xiaozao-os`](https://github.com/chuspeeism/xiaozao-os)（「小灶 OS」，MIT）二次开发。原项目仅提供了最初的桌面框架；此后界面、交互、小工具、桌面小组件、系统设置、壁纸、数据与部署均已重写或替换，现为独立演进的 **Aunger OS**，不跟随上游更新，也不同步上游代码。原作者版权与 MIT 许可声明保留在 [LICENSE](LICENSE)，谨此致谢。
- **协议**：[MIT](LICENSE)。内置第三方库（three.js、ECharts、echarts-gl、simplex-noise、Unicorn Studio 等）遵循各自协议。小游戏「纸牌」的 52 张牌面矢量素材取自 [CardMeister](https://github.com/cardmeister/cardmeister.github.io)（Unlicense / 公有领域，原画出自 Adrian Kennard 的 CC0 扑克牌），已离线抽取为 SVG data URI 内嵌在 `os/solitaire.js`，仅在打开纸牌时懒加载。
