# Aunger OS 维护手册

> **读者**：接手本站的人，或下一个 AI。读完这一份，就应能独立完成「改、验、发、回滚」。
> **最后核对**：2026-12-25（**三期：手机端磁盘补齐**——文本新建/编辑、导出单文件、磁盘备份/导入/抹掉，见 §8 文件 App 条；**二期收尾**：停用资产 `os/collections.js` / `os/content.js` / `os/covers/` / `scripts/gen_collections.py` 已删除；**二期第 1~2 批：系统卷 + 手机端接入**，详见 §7.3b；**第 0 批：访达去外链化 · 清爽默认开启 · 扫码入口下线**：访达两端重构为纯文件管理器，只剩 OS磁盘 / 废纸篓 / 本机 三种模式，「私藏好站 / 下载合辑 / 教程文档 / 教程视频」全部下线，桌面 Dock 去公众号/视频号两枚（`APPS.qrwx` / `APPS.qrsph`）、手机主屏去微信/视频号/教程视频三枚（`showQr` / `QRS` / `scr-videos` / `videosScr` 全删），两页不再引入 `os/collections.js` 与 `os/content.js`（文件保留停用）；清爽模式两端默认开启（`fxBlank:true`、`fresh:true` / `frOn()` 无存档为真），目标只剩通讯录（桌面 `FRESH_TARGETS=['team']`、手机 `FR_TARGETS=['team']`），访达不再被隐藏，老存档走一次性迁移 `xz.settings.freshv2` / `xz.fresh.ios.v2`；终端 `ls/cd/find/open/stats` 改走 `XZFS`。戳 `20261225-52`（`appstyles.css` / `os/apps.js` / `os/desk.js` / `os/launchpad.js` / `os/dock.js` / `ios26.css` / `ios/apps.js` 与 `ST_VER`），离线清单 `offline-list.js?v=20261225-53`（清单 v `20261225-f40672`，254 项 / 14.67 MB，`covers` 包已剔除）。提交以 `git log -1` 为准）。规则若与代码不符，以代码为准，并回头修正本文。
> **配套文档**：[`CONVENTIONS.md`](CONVENTIONS.md) 是双端开发规范与源码导读——读完源码级清楚电脑端 / 手机端分别怎么搭、新功能写在哪、命名与编码约定；本文专注「怎么发、怎么验、哪里有坑」。

---

## 0. 60 秒速览

| 问题 | 答案 |
|---|---|
| 是什么 | 纯静态「浏览器里的个人桌面」：仿 macOS 电脑版 + 仿 iOS 手机版，内置访达、Safari、终端、通讯录 |
| 代码在哪 | GitHub `aunger01/AungerOS`（基于 `chuspeeism/xiaozao-os` 二次开发，已独立演进、不同步上游），分支 `main` |
| 线上在哪 | `https://os.l1n2.com`（Cloudflare Pages，项目名 `new-os`） |
| 怎么发布 | **没有构建**。`git push` 到 `main`，CF Pages 自动部署，1–3 分钟生效 |
| 改动五步 | ① 本地起服务 ② 改文件 ③ **bump `?v=`** ④ commit + push ⑤ 线上复验 |
| 最容易踩的坑 | 忘 bump 版本号（访客读旧缓存）、`_headers` 规则叠加、把「部署未完成」误判成 404 |

---

## 1. 坐标

| 项 | 值 |
|---|---|
| 仓库 | `https://github.com/aunger01/AungerOS`（`main`） |
| 项目来源 | 基于 [`chuspeeism/xiaozao-os`](https://github.com/chuspeeism/xiaozao-os)（「小灶 OS」，MIT）二次开发，界面、交互、小工具、数据与部署均已重写，现为独立演进的 Aunger OS。2026-12-17 已通过 GitHub「Leave fork network」**脱离 fork、成为独立仓库**（`fork:false`、无 parent/source），**不设 upstream remote、不同步上游**；原作者版权与 MIT 许可按许可要求保留在 README「来源与协议」与 `LICENSE` |
| 主站 | `https://os.l1n2.com` — CF Pages 项目 `new-os`，子域 `new-os-9kd.pages.dev` |
| 对外入口 | `https://l1n2.com/os` → 跳 `os.l1n2.com`（写在主页仓库 `aunger01/webpage` 的 `os/index.html`） |
| 本机工作副本 | AI 工作区下的 `new-os-inspect/`（**非唯一**，任何 clone 都能改） |
| 关联数据源 | NavSphere 导航站 `navigation.json`；本机「站点草稿」目录 |
| 长期记忆正本 | 本机 `WorkBuddy/.workbuddy/memory/details/AungerOS.md`（不进仓库） |

---

## 2. 铁律

1. **纯静态，无构建**——别引入 npm / 打包器，`main` 分支根目录就是站点根。
2. **数据与渲染分离**——案例数据是 `os/cases.js`（`XZCases`），OS磁盘数据层是 `os/fs.js`（`XZFS`，IndexedDB），界面层不要直接开 IndexedDB。旧访达外链数据层（`os/collections.js` / `os/content.js`）与生成器 `scripts/gen_collections.py`、`os/covers/` 已于 2026-12-25 二期收尾**删除**，详见 §6 顶部说明。
3. **改 JS/CSS 必 bump `?v=`**——路径里带版本号，不改就吃 7 天缓存，改版等于没上。**同一版本号内又改了内容也必须再递增末位**（2026-12-16 踩过：`20261215-30` 先在表格里加 GitHub 行、访客浏览器已缓存，随后改成关于页底部版权行但没升号，刷新仍是旧版；升到 `-31` 才生效）。
4. **`_headers` 不许同层重叠**——规则是**叠加**不是覆盖，同路径多规则会产出 `max-age=604800, max-age=0` 双值而失效（详见 §12.2）。
5. **导航站数据只读**——访达的站点来自 NavSphere，但 NavSphere 本身禁止直接改源码，改动一律走 GitHub Issue。访达侧要剔除的类目，加进生成器 `SKIP_CATS`。
6. **先本地验、再 push；push 后必线上复验**——本地通过不等于线上通过（Functions、缓存头、MIME 只在线上生效）。
7. **隐私**——仓库公开：不写令牌、不写后台地址、不开第三方埋点（`analytics.js` / `presence.js` 默认关闭）。
8. **`10000101.xyz` 是圣上自有域名**——收藏、主页推荐与内嵌工具里出现的一律视为自有，**勿当上游残留清掉**（含 `1.` / `iweb.` 子域）。
9. **原作者署名与许可声明保留**——第三方工具搬进来时不得抹去署名：`tools/sbti/index.html` 的 B站@蛆肉儿串儿（UID 417038183）、`tools/help/*/js/script.js` 头部的「转载请保留」；去上游化只清无主内容，不清作者。本仓库自身源自 `chuspeeism/xiaozao-os`（MIT），`LICENSE` 保留原作者版权声明，**不得删除或替换**。

---

## 3. 目录地图

```
CONVENTIONS.md          双端开发规范与源码导读（电脑端/手机端架构、落点速查、命名约定）
index.html              分流兜底（JS 读 UA/屏宽），Functions 失效时用
desktop.html            电脑版（macOS 桌面）——APPS 注册表在 os/apps.js
mobile.html             手机版（iOS 主屏）——逻辑在 ios/apps.js
manifest.json           PWA manifest（icons 192/512/1024 用 2026-12-23 的 *-v4.png 透明圆角浅色版，180 仍用 apple-touch-icon-v3.png；description 文案也要与新标签一致；theme_color/background_color 为三端共用兜底色 `#1e2a6e`，start_url 保持 `/` 靠 index.html 按 UA 分流）
apple-touch-icon-v3.png **当前生效**的主屏图标（无 alpha 满幅方形，见 §11，由 iOS 自动裁圆角）；v2 为旧版（黄 A 浅底），保留不引用
apple-touch-icon.png / apple-touch-icon-precomposed.png  历史遗留，勿当现行图标改；head 与 manifest 均不引用
favicon.ico             站点根 favicon（16/32/48/64 四档 ICO，**RGBA 透明圆角版**，2026-12-23 与 v4 浅色图标同轮廓；与 site/favicon.ico 是两个文件，后者属 /site/ 子站不动）
os/icons/aunger-{32,48,64}-v3.png  **圆角透明版** v3 浅色图标（站内直接显示：菜单栏 logo-ic 17px、浏览器标签、站内 Safari 标签页 .fav、手机 fx-pill 旧图标（2026-12-31 起改用 GLOBE_SVG 占位）；沿原画底板圆角轮廓裁出，脚本 `_icon_work/make_round_icons.py`）
os/icons/aunger-{32,64}-dark-v4.png  2026-12-23 新增的**深色模式站内图标**（深蓝底板，透明圆角，与浅色图标同轮廓）；仅桌面页 `desktop.html` 随 `data-theme` 切换：favicon 由内联脚本换 href、菜单栏由 `os/os.css` 显隐 `.logo-ic-dark` / `.logo-ic-light`，PWA/主屏图标不受影响。脚本 `_icon_work/make_dark_icons.py`
os/icons/aunger-{192,512,1024}-v5.png  2026-12-23 的**浅色标准圆角图标**（透明角，超椭圆 squircle n≈5，四角完整圆弧）；manifest 引用，解决「电脑端保存到桌面 logo 仍是方形」（2026-12-23 圣上点出）。**分工**：iOS 主屏 apple-touch-icon-v3.png 仍须无 alpha 满幅方形（带 alpha 会被 iOS 静默忽略）；直接从桌面安装/保存的 192/512/1024 用 v5 透明圆角版（v4 干净 URL 曾在部署窗口被 CF 边缘缓存成软 404，故升位作废），生成的两张原画与蒙版脚本在 `_icon_work/make_dark_icons.py`
image-slot.js           上游 omelette 脚手架的 `<image-slot>` 组件，桌面页加载，保持原样别接业务
os/                     电脑版脚本、样式、素材
  wm.js                 窗口管理（拖拽/缩放/最小化/层级）
  apps.js               应用注册表 + 各 App 渲染 + 访达 + Safari 标签
  desk.js               桌面图标、框选、Quick Look
  statusbar.js          菜单栏右侧 Wi-Fi/电池真实状态
  menu.js               菜单栏下拉（Aunger OS 品牌菜单/文件/编辑/显示/前往/帮助），接 XZApps/XZWM/XZLaunchpad/Fullscreen
sw.js                  离线缓存 Service Worker：无开关（缓存即状态）——缓存空→全走网络、命中→断网可用；导航 network-first、静态 cache-first；只缓存同源、按版本清理旧缓存（见 §13）
offline-list.js        离线资源清单（生成器产物，勿手改）：XZ_OFFLINE = {v, shell, shellBytes, packs, totalBytes}（含体积，UI 显示 MB）；改资源后重跑 scripts/gen_offline_list.py
offline-ui.js          离线缓存面板（两端共用独立浮层）：状态行（未启用/可用）/一键全下/按需下载(显示 MB)/占用量/分级清理/安装引导；入口 XZOffline.open()
offline.css            离线面板样式（两端共用；iOS 由 data-ios=1 切浅色）
  cases.js              案例列表（21 条，标题/封面/页面路径；封面指向 os/cases/）
  case-sites/           案例页面本体（目录名带 `大师-`/`文奎-` 前缀，改名需同步 cases.js）
  cases/                案例封面图（webp/jpg，由 cases.js 的 cover 字段引用）
  media/                壁纸、拨号/接通音效、贴纸素材（os.css 与 apps.js 引用）
  appstyles.css os.css  桌面样式（os.css 里写死 media/ 壁纸路径）
  miniapps.css          启动台（Launchpad）与计算器等小工具样式（2026-12-14 新增）
  launchpad.js          启动台：点 Dock 左端火箭打开，磨砂全屏宫格 + 搜索；按需建 DOM；XZLaunchpad.openApp(id, tab) 供 Dock/菜单栏按 id 开应用
  dock.js               程序坞动态渲染：按系统设置显隐图标（默认 9 个，上限 16），图标越多越小（>10 个每个 -4px，最小 40px）；豆包/元宝搜索走 kind:'safari' 在 Safari 内嵌打开（MonkeyCode 已于 2026-12-17 下架）
  wallpaper.js          自定义壁纸：选图后 canvas 压缩（长边 ≤2560，WebP q0.85）存 IndexedDB['xz-wall']，objectURL 挂内联 --wall；纯本地、不上传
  widgets.js            桌面小组件（时钟/日历/天气/便签摘要）：桌面层 .desk-widgets，毛玻璃卡片可拖动、记位置；显隐与位置存 xz.widgets.v1
  calc.js clock.js 2048.js snake.js minesweeper.js doodle.js photopea.js tetris.js gomoku.js catchcat.js sudoku.js solitaire.js
                        启动台小工具 / 小游戏：由启动台首次点开时才动态加载（懒加载，见 §7.8）
  settings.js           系统设置窗口（外观 / 桌面与程序坞 / 桌面小组件 / Safari / 关于），启动台或菜单栏懒加载
  music.js              桌面端「Ausic（原音乐）」外壳（XZMusic.open，启动台懒加载）：XZWM 开 1180×700 窗口 + iframe 懒挂（os/music/index.html?v=…）+ 主题同步（首帧 #theme= / 之后 postMessage xz-theme）
  music/                **双端共用「音乐」子页**（纯静态、无构建）：index.html + style.css + js/{store,providers,lx,app}.js；桌面窗口与手机全屏都用 iframe 载它（见 §7.8 音乐、§8.5）
  icons/                站点图标；icons/ctl/ 是 Safari/通讯录的 11 个控制图标；2026-12-23 起音乐应用图标为 `icons/music-v2.png`（复古电台原画按 squircle n≈5 抠出、192 画布留白 16px，两端共用，脚本 `_icon_work/make_music_icon.py`），旧 `icons/music.svg`（橙底白音符）保留不引用
  avatars/ qrs/         通讯录头像与扫码图片
  analytics.js presence.js              埋点/多人光标（默认关，见 §7.5）
ios/apps.js             手机版全部逻辑（单文件：文件 App、多标签浏览器、便签、通讯录、终端、20 个小游戏；见 §8）
ios/ios.css             手机端基础样式（锁屏/主屏/App）
ios/ios26.css           iOS 26 风格追加样式 + 多标签浏览器 `.fx-*` 与便签 `.scr.notes` 全套 + 各手机小游戏样式，**加载顺序固定为 ios.css → ios26.css**，后者覆盖前者
site/                   安杰主页旧单页镜像（2026-12-31 起不再默认加载，目录保留防旧链 404）
  index.html            自带 css/assets/favicon，独立访问时走真外链
  css/ assets/         样式与素材（含公众号二维码 logo）；当前 HTML 引用**无 `?v=`**，改动须手动加 query 破缓存（见 §12.11）
safeip/                 IP 检测工具箱——**部署副本**，真身在独立仓库 `safeIP/repo`（见 §12.10）
  21 个 js + 16 个 js/pages/ + css/style.css + assets/（favicon/og/manifest/flags）
  无构建，改完直接生效；CSP meta 写在 head（勿挪）
tools/                  内嵌小工具站（sbti / aircard / help / zhangzhongjue）—— 来源台账与接入见 §10
functions/index.js      CF Pages Functions：根路径按 UA 200 直出 /mobile 或 /desktop
_headers                CF Pages 缓存头与 MIME
scripts/gen_offline_list.py             离线清单生成器（产出 offline-list.js，勿手改产物）
.gitignore              本站维护的忽略规则
LICENSE                 上游 MIT 许可与原作者署名（合规要求，勿删改）
```

**双端分工**：桌面逻辑几乎全在 `os/apps.js`；手机版**不复用**它，独立写在 `ios/apps.js`。同一个功能通常要在两处各改一次。两端结构、落点速查与命名约定见 [`CONVENTIONS.md`](CONVENTIONS.md)。
**目录地图核对法**：`git ls-files | grep -vE 'case-sites/|icons/|avatars/|qrs/|media/|assets/|flags/|img/|css/'` 可列出全部有逻辑/配置的文件；若出现本文没写到的，补进这张表。

---

## 4. 发布流程

### 4.1 本地起服务

```bash
python -m http.server 8000        # 仓库根目录执行
# 打开 http://127.0.0.1:8000/desktop.html 或 /mobile.html
```

注意：本地**没有** Functions，`/` 会走 `index.html` 的 JS 分流；`/desktop.html` 本地是 200（线上是 308 → `/desktop`）。

### 4.2 改 → bump → 提交

```bash
# 1) 改文件
# 2) bump 版本号（见 §5 对照表）
# 3) 提交（作者 author 与提交者 committer 都必须是 Aunger，且邮箱必须是 GitHub noreply）
git config user.name "Aunger"                                # 本仓库一次性设置
git config user.email "aunger01@users.noreply.github.com"    # 见下方铁律，别用 vip@l1n2.com
git add -A
git commit -m "一句话说明改了什么"
git push origin main
```

**铁律一：`--author` 管不住 committer。** 只写 `git commit --author="Aunger <...>"` 时，author 是 Aunger 但 committer 仍是本机 git 默认身份（会带出真实姓名与公司邮箱 `v-bingzhupei@cogobuy.com`），而 **GitHub 仓库页提交列表读的是 committer**——等于把个人身份挂到公开仓库上。务必先设好仓库级 `user.name`/`user.email`，再提交。

**铁律二：邮箱决定提交归到哪个 GitHub 账号。** GitHub 按提交邮箱匹配账号，匹配不上就显示成一个灰头像的独立身份。`vip@l1n2.com` 未绑定到账号，历史上一度显示为灰色的「aunger」；只有 `aunger01@users.noreply.github.com` 才归属 `aunger01` 并带真实头像。**不要用 `vip@l1n2.com`，也不要用旧格式 `aunger@users.noreply.github.com`**（用户名是 `aunger01`，少了 `01` 就匹配不上）。2026-12-14 已用 `filter-branch` 把全库 37 条统一为 noreply 地址，上游作者 `jadon7@163.com` 那条保留不动。

凭据：本机 AI 用工作区「GitHub 令牌」目录里的细粒度 token，走
`git -c credential.helper= push https://x-access-token:<TOKEN>@github.com/aunger01/AungerOS.git main`，
输出重定向到文件后再脱敏打印，**不要把 token 打屏**。

### 4.3 等部署

CF Pages 监听 `main`，push 后 1–3 分钟构建。**刚 push 完立刻 curl 很可能还是旧站或软 404**，别急着判定失败（§12.3）。

### 4.4 线上复验（最小集）

```bash
curl -sS -o /dev/null -w "%{http_code} %{size_download}\n" https://os.l1n2.com/          # 期望 200
curl -sSI https://os.l1n2.com/manifest.json | grep -i content-type                       # application/manifest+json
curl -sS https://os.l1n2.com/desktop.html | grep -o 'apps\.js?v=[0-9-]*'                 # 版本号是否已更新
curl -sS -H 'Accept-Encoding: identity' https://os.l1n2.com/tools/sbti/ | head -c 120    # 内嵌页真内容
```

### 4.5 回滚

```bash
git revert <bad-commit> && git push origin main    # 推荐：留痕可追
# 或 git reset --hard <good-commit> && git push --force-with-lease origin main
```
回滚后同样要复验；回滚涉及 `os/fs.js` 时，注意其版本戳与两端调用方一起回退。

---

## 5. 版本号与缓存

### 5.1 版本号对照表（改哪个文件 bump 哪个）

| 改动文件 | 需要 bump 的位置 |
|---|---|
| `os/apps.js` | `desktop.html` 里 `apps.js?v=` |
| `ios/apps.js` | `mobile.html` 里 `apps.js?v=` |
| `os/cases.js` | `mobile.html` 里 `cases.js?v=`（桌面不加载） |
| `os/wm.js` / `os/desk.js` / `os/menu.js` / `os/dock.js` / `os/wallpaper.js` / `os/widgets.js` | 桌面页对应 `?v=`（`dock.js`/`wallpaper.js`/`widgets.js` 随页同步引入，锁屏遮罩下渲染无闪烁） |
| `os/os.css` / `os/appstyles.css` | `desktop.html` 里对应 `?v=` |
| `os/miniapps.css` | `desktop.html` 里 `miniapps.css?v=`（启动台/小工具共用样式，放一文件） |
| `os/launchpad.js` | `desktop.html` 里 `launchpad.js?v=`；其内部常量 `V` 决定懒加载 `calc.js` / `os/music.js` / `os/donkey.js` 等脚本的 `?v=` 版本 |
| `os/calc.js` / `os/clock.js` / `os/2048.js` / `os/snake.js` / `os/minesweeper.js` / `os/doodle.js` / `os/photopea.js` / `os/tetris.js` / `os/gomoku.js` / `os/catchcat.js` / `os/sudoku.js` / `os/sokoban.js` / `os/lianlian.js` / `os/othello.js` / `os/match3.js` / `os/chess.js` / `os/xiangqi.js` / `os/solitaire.js` / `os/settings.js` | 改 `os/launchpad.js` 顶部 `V`（`desktop.html` 无直接引用，点开小工具时懒加载 `?v=V`；纸牌牌面 data URI 内嵌在 `os/solitaire.js` 自身，无额外资源文件） |
| `os/notes.js` | **`desktop.html` 里 `notes.js?v=`**（便签是桌面常驻，随页加载恢复，不走启动台懒加载） |
| `ios/ios.css` / `ios/ios26.css` | `mobile.html` 里两处 `?v=`（**顺序不可换**：ios26 是追加覆盖） |
| `os/media/` 音效 | `apps.js` 里常量 `CALL_DIALING` / `CALL_CONNECTED` 的 `?v=` |
| `site/` 内的 css/素材 | 当前 HTML 引用**没有** `?v=`——改后必须**新增** `?v=`，否则 7 天内访客看不到（见 §12.11） |
| `os/music/*`（`index.html` / `style.css` / `style-classic.css` / `layout-carpad.css` / `js/*.js`） | **Ausic 子页统一戳**（现 `20261230-88`，取 Ausic 当次值）写在三处且同步递增：① `os/music.js` 的 `SRC`（`os/music/index.html?v=…`）② `ios/apps.js` 的 `openScr('scr-music')` 里 iframe `src` ③ `os/music/index.html` 内全部子资源 `?v=`（含 `layout-carpad.css`、`pad/index.html`）；`scripts/gen_offline_list.py` 从 ①② 正则取戳并补收 `layout-carpad.css`，改完**重跑生成器**；同步规程见 CONVENTIONS §2.7 |
| `os/music.js` | `os/launchpad.js` 顶部 `V`（懒加载 `os/music.js?v=V`，`desktop.html` 的 `launchpad.js?v=` 随之 bump） |
| `ios/apps.js` 音乐段（`musicScr()` / `scr-music`） | `mobile.html` 里 `ios/apps.js?v=`（同时改了音乐子页戳时按第一条三处同步） |
| `os/icons/music-v2.png` | 四处引用同步：`os/launchpad.js` 的 `APPS`、`os/dock.js` 的 `ITEMS`、`mobile.html` 主屏 `data-act="music"` 按钮（均 `?v=20261223-3`）、`ios/apps.js` 的 `APP_MANIFEST`（无 query），另加 `scripts/gen_offline_list.py` 的 shell 固定项（无 query 版）与清单重生成；改图后 bump 双端 `launchpad.js`/`dock.js`/`ios/apps.js`/`offline-list.js` 的 `?v=` |
| `sw.js` | 不需要（`_headers` 给 `max-age=0`，浏览器每次校验；SW 逻辑改动靠字节变化自动更新） |
| `offline-list.js` / `offline-ui.js` / `offline.css` | 少量：新增/改资源语义后 bump 两端 HTML 的 `?v=`；`offline-list.js` 内容由生成器产出，清单版本 `XZ_OFFLINE.v` 自动变 |
| `scripts/gen_offline_list.py` | 不需要（不在站点运行路径；改了重跑生成器即可） |
| `manifest.json` / `_headers` / `functions/` | 不需要（清单 `max-age=0`；服务端配置随部署生效） |

命名约定：`?v=YYYYMMDD-N`，同日多次改动递增末位。

### 5.2 `_headers` 写法

```nginx
/*                                        # 通配只放「所有路径都要」的头
  X-Content-Type-Options: nosniff

/os/*                                     # 静态资源：长缓存
  Cache-Control: public, max-age=604800

/os/apps.js                               # 具体文件：按需覆盖
  Cache-Control: public, max-age=0, must-revalidate
```

**规则是叠加的**。同一路径被 `/*` 和 `/os/*` 同时命中时，若两条都写了 `Cache-Control`，响应会是两个值并列，浏览器取第一个 → 想覆盖反而失效。所以要覆盖就写**精确路径**，并确认没有第二条也命中它。

CF Pages 对 HTML 默认就发 `public, max-age=0, must-revalidate`，所以给页面加这条通常只是显式化。

### 5.3 MIME

`manifest.json` 必须是 `application/manifest+json`，靠 `_headers` 兜：
```nginx
/manifest.json
  Content-Type: application/manifest+json
  Cache-Control: public, max-age=0, must-revalidate
```
写成 `application/json` 时 iOS 会忽略 manifest。

---

## 6. 数据层：访达（2026-12-25 已停用 · 历史资料）

> **二期第 0 批（2026-12-25）：本节所述外链数据层已整体下线。** 访达改为纯文件管理器（OS磁盘 / 废纸篓 / 本机），桌面与手机两页均不再引入 `os/collections.js`、`os/content.js`；「私藏好站 / 下载合辑 / 教程文档 / 教程视频」与扫码入口（公众号 / 视频号）均已移除，终端也不再检索 collections（改读 `XZFS`，见 §7.3）。`os/collections.js`、`os/content.js`、`os/covers/`、`scripts/gen_collections.py` 已于 2026-12-25 二期收尾**删除**，全站再无引用；离线清单的 `covers` 包此前已剔除。以下 6.1–6.5 仅作历史记录（其中的命令与路径均已失效）。

### 6.1 两个数据源

| 段 | 来源 | 当前规模 |
|---|---|---|
| `sites` 私藏好站 | NavSphere `navigation.json` 全量叶子（按一级类目/子分类归位） | 911 条 / 11 分类（2026-12-25 剔除三敏感子类后） |
| `drives` 下载合辑 | 本机「站点草稿/收藏站点-网盘与下载链接汇总.md」，一条多链拆多行 | 143 条 / 9 类 |

### 6.2 生成器（已删除，命令仅存档）

```bash
# 方式一：显式传路径
python scripts/gen_collections.py \
  --nav /path/to/navigation.json \
  --pan "/path/to/收藏站点-网盘与下载链接汇总.md" \
  --out os/collections.js

# 方式二：给工作区根，脚本自动拼默认相对路径
AUNGER_OS_WORKSPACE=~/WorkBuddy python scripts/gen_collections.py
```

**生成后必做**：

```bash
git diff --stat os/collections.js          # 只应看到预期的行数变化
# 且计数守恒：总数 = sites + drives + docs + videos
```

若出现大量非预期增删 → 输入快照漂移（导航站已更新），先确认要不要全量同步，再单独提交。

### 6.3 黑名单 `SKIP_CATS`

`scripts/gen_collections.py` 顶部：

```python
SKIP_CATS = {'常用推荐'}
```

导航站顶部的「常用推荐」是快捷入口（安杰主页 / 聚合网盘搜索 / 天气预报），在访达里与「位置」重复、无导航价值，**2026-12-10 起不收录**。只影响仿访达，导航站照旧。

**二级分类黑名单 `SKIP_SUBS`（2026-12-25 圣上谕）**：

```python
SKIP_SUBS = {'VPS服务', '临时机场', '域名服务'}
```

`代码聚合` 下这三个目录属敏感 / 不宜公开，OS 访达里整目录砍掉（按子分类名匹配，跨一级类目生效）；导航站本身照旧，只清理访达数据层。当日是直接删掉 `os/collections.js` 中对应 39 条 `sites` 行（未整体重跑生成器，避免夹带未审的数据漂移；`sites` 950 → 911），`SKIP_SUBS` 已写进 `scripts/gen_collections.py` 的 `walk()`，下次重跑会自动兜住。

### 6.4 长期约定（两条，跨会话生效）

1. **导航站更新 → 顺路同步访达私藏好站**。凡动 NavSphere 站点数据，收尾必查仿访达是否要重跑。
2. **站点草稿里的网盘/云盘链接 → 同步进「下载合辑」**。这类链接不入导航站（投稿红线：网盘分享不收录），但进 `drives` 段。

两条的共同点：访达与导航站数据重复，只更新一头就会失真。

### 6.5 数据结构

```js
window.XZCollections = {
  cats: ["智能AI", ...],                       // 标签区顺序（有站点才留）
  sites: [{ title, url, source, cat, sub }],   // source 形如 "智能AI · 国内大模型"
  drives: [{ title, cat, links:[{ch,url,code}], note }],
  driveCats: ["AI 工具", ...]                  // 下载合辑的 9 个类
};
```

访达树由 `apps.js` 的 `buildDocs()` / `TREE` 现算：`cat` 为一级、`sub` 为二级、无 `sub` 直接挂类目下。手机端同理（`SITE_TREE`）。

---

## 7. 桌面版（`os/apps.js`）

### 7.1 应用注册表

```js
var APPS = {
  term: { title, klass, width, height, html: termHtml() },
  doc:  { title:'文档', klass:'app-finder', html: finderHtml(), barHtml: finderBar },
  fx:   { title:'Safari · 浏览器', klass:'app-web', html: browserHtml(), barHtml: webBar },
  ...
};
```

新增 App：① 往 `APPS` 加一项（`html()` 返回窗口内容）② `wire(id, el)` 里加分支绑事件 ③ 需要在程序坞出现就往 `os/dock.js` 的 `ITEMS` 登记（Dock 已改为动态渲染，不再是静态 HTML；`DEFAULT` 现为 `['launchpad','term','doc','fx','team','doubao','yuanbao']`，清爽模式默认隐藏 `team`，新访客首帧即无 `team`，见 §7.5）；小工具类的做法见 §7.8 与 [`CONVENTIONS.md`](CONVENTIONS.md) §2.6。**2026-12-25 二期第 0 批已删除 `APPS.qrwx` / `APPS.qrsph`（公众号 / 视频号扫码窗口）与 Dock 对应两枚 `ITEMS`；旧存档里残留的这两个 id 在 Dock 渲染时被自然忽略。**

### 7.2 访达

> **2026-12-25 二期第 0 批：访达已重构为纯文件管理器。** 只剩三种模式：OS磁盘（路径 `['__disk__', ...id]`）、废纸篓（`['__disk__','trash']`）、本机（桌面 `['__local__', ...]` / 手机 `['local', ...]`）。已删除 `DOCS / DOC_TAGS / DOC_PLACES / TREE / buildDocs / rowDir / rowSite / headFor / searchDocs / headHit / dvHtml / openDv / treeCount / docCount / docTag` 与 `[data-doc-filter]`、`data-drv`、旧 `data-crumb` 分支；`paint()` 开头统一刷新 `[data-view-btn]` 选中态，路径既非本机也非磁盘时兜底 `enter([DISK])`；`node.path` / `hist.stack` 初值 `[DISK]`（`DISK` 常量上移到 `node` 定义前）。标题栏写「OS磁盘」，搜索框只搜磁盘文件（placeholder「搜索磁盘文件…」），侧栏只剩「位置：OS磁盘 / 废纸篓」+「本机」。窗口键名沿用 `doc`（`XZApps.open('doc')`），清爽模式目标不再包含访达。**下方涉及 `buildDocs/TREE/收藏视图/全库搜索/DOC_PLACES` 的段落均为历史记录，仅留参考；现行行为以本段与「本机目录」「OS磁盘」「预览与编辑」几节为准。**

- `buildDocs()`（历史）：把 `sites` + `drives` + `content.videos` + `content.docs` 合成统一列表（内部字段 `tag` / `sub`）。
- `TREE`：一级类目 → 子分类 → 站点；`DOC_PLACES = ['下载合辑','教程文档','教程视频']` 三个不进树，放「位置」。
- 渲染：`headFor()` 表头、`rowDir()` 文件夹行、`rowSite()` 站点行、`dvHtml()` 下载详情页。
- 计数：`treeCount(cat)`；状态栏 `doc-count` = 标签数 + 位置数。

**目录历史栈（2026-12-14 起）**：`hist = { stack: [[]], idx: 0 }`，`enter()` 负责压栈（同目录重复进入不产生历史噪声），`jump(±1)` 只搬指针不压栈。工具栏两枚箭头各自绑 `[data-fl-back]` / `[data-fl-fwd]`，`syncNav()` 按指针位置切换 `.dis`。**不要退回到「按 path 层级 slice」的旧写法**——那样侧栏跳转、面包屑跳转都不会进历史。

**全库搜索**：工具栏右侧常驻输入框（`.fl-search`），输入即搜，Enter 不拦截。`searchDocs()` 在 `DOCS` 内存里匹配 `title/source/sub/tag/cat/url/网盘渠道名`，标题命中排前；结果用 `rowHit()` 平铺（不再按目录嵌套），超过 `HIT_LIMIT = 300` 只渲染前 300 条但计数照报全量。`markHit()` 高亮必须**先按原文切片再逐段 `escHtml`**，先转义整串再插 `<em>` 会二次转义（手机端踩过，界面直接显示字面 `<em>`）。Esc 清空搜索并回到原目录；搜索态不压栈。

**图标视图**：`.finder-list.view-icon` 用 CSS Grid 重排同一份 DOM（`fl-head` 隐藏、行变纵向卡片、图标 `transform: scale()` 放大），**不另写一套渲染**，所以搜索/目录/高亮在两种视图下共用。偏好存 `localStorage['xz.doc.view']`（`list` / `icon`），关窗重开沿用。

**本机目录（2026-12-25 加，只读，File System Access API）**：左栏「位置」下新增「本机」分组——「选择文件夹…」调 `showDirectoryPicker({mode:'read', id:'xz-finder'})` 挂一个真实本地目录，像卷一样列进侧栏（`.local-vol`，带 `✕` 断开，不删文件）。核心概念：

- **可用环境**：仅桌面 Chromium（Chrome/Edge）有 `showDirectoryPicker`；顶部 `HAS_FSA = typeof window.showDirectoryPicker === 'function'`，不支持的环境（Safari、Firefox）**整块不渲染「本机」分组**，访达行为不变。手机端没有该 API，改走另一套 `webkitdirectory` 方案（见下条「手机端本机文件」）。工具栏刷新按钮 `[data-fl-refresh]` 所有环境都有（收藏视图只是重绘）。
- **本地路径**：统一用 `['__local__', ...子目录名]`（`LOCAL_ROOT = '__local__'`，`isLocalPath()` 判定），复用原有 `node.path` / `hist` 历史栈 / 面包屑 `data-crumb`（本地索引从 1 起，`enter(node.path.slice(0, idx))` 通用）/ 前进后退 / 列表·图标视图 / `.fl-search` 搜索（本地模式下只过滤当前文件夹，不跨目录不递归）。`enter()` / `jump()` / `setQuery()` 无需特判，`paint()` 开头分流：`isLocalPath` → `paintLocal()`（async，`paintSeq` 令牌防竞态，晚到的旧结果丢弃）。
- **列目录**：`readLocalDir(root, segs)` 逐级 `getDirectoryHandle()` 后 `values()` 迭代；文件 `getFile()` 取 `size/lastModified`，文件夹不取；排序=文件夹在前、`localeCompare(zh-Hans-CN, {numeric:true})`；上限 `LIMIT = 2000` 条（超出标 `truncated` 在列表底部提示）。**不递归统计文件夹大小**。
- **持久化 / 授权**：IndexedDB 库 `xz-finder` store `kv` 键 `lastDir` 存目录句柄（结构化克隆可直接存句柄）；重开浏览器 `queryPermission` 为 `prompt` 时不静默，侧栏卷标置待授权态，点卷（或列表里「授权访问」按钮）在点击手势里 `requestPermission({mode:'read'})`。**只申请 `read`，绝不写/删/重命名用户文件**（写操作留待后续分期，且须单独拍板）。
- **文件预览**：点 `.fl-row.lfile` → `openLocalFile()` 在原有 `.docview` 浮层里显示，按扩展名 `KIND_MAP` 分类：文本/代码（`pre.lv-paper`，≥256 KB 只读前 256 KB 并提示；UTF-8 严格解码失败回退 GB18030）、图片/音频/视频/PDF（`URL.createObjectURL(file)`，关闭/切换时 `revokeObjectURL` 回收）、其余类型（压缩包/Office/应用/未知）给信息卡「暂不支持预览」。DOM 结构 `.lv-media` / `.lv-aud` / `.lv-video` / `.lv-pdf` / `.lv-unsup`，样式在 `os/appstyles.css` 末尾「访达 · 本机目录」段（含深色规则）。
- **文件图标**：沿用 `.f-doc`，按分类加 `k-img / k-aud / k-vid / k-pdf / k-zip / k-doc / k-app / k-font` 类做淡色底区分；表格四列本地为 名称 / 修改日期 / 大小 / 种类（`.finder-list.local` 覆盖列宽，`:not(.view-icon)` 限定不干扰图标视图）。
- **测试注意**：Playwright 无法操作系统原生文件夹选择框，本地验收 `_tmp_research/pw_finder_local.js` 用 `addInitScript` 注入假 `window.showDirectoryPicker`（假句柄实现 `values()/getDirectoryHandle/getFileHandle/getFile/queryPermission/requestPermission`，假句柄不可结构化克隆，`fsSaveDir` 的 `.catch` 会静默吞掉 DataCloneError，属预期）；另用 `Object.defineProperty(window,'showDirectoryPicker',{value:undefined})` 模拟无 API 环境验分组消失。

**手机端本机文件（2026-12-25 加，与桌面访达「本机」同一诉求，`ios/apps.js` 文件 App 内独立实现）**：

- **方案**：手机浏览器没有 `showDirectoryPicker`，改用 `<input type="file" id="mloc-in" webkitdirectory multiple>`（`.mloc-in` 视觉隐藏，点 `[data-flpick]` 触发 `click()`）。选完一次即由 `pickMLoc(files)` 用 `File.webkitRelativePath` 建内存目录树 `mloc = { name, tree, map: { rel: File }, n }`；**只在当前会话有效、只读、不上传**，无任何持久化。不支持 `webkitdirectory` 的环境退化成多选文件，全部平铺在根。
- **路径**：`fp = ['local', ...目录名]`，目录名经 `encodeURIComponent` 后按 `|` 拼进 `data-fnav`，读回时 `decFp()` 逐段解码（防目录名含 `|`/`%`）；根下剥掉浏览器附带的最外层所选文件夹名，标题即该文件夹名。`data-fback` / `data-fhome` / `data-ftab` 沿用原有语义（回到收藏根后，「本机文件」行变成 `data-fnav="local"` 的普通文件夹行可反复进出，不再弹选择器；本机根底部「重新选择文件夹…」再走 `data-flpick`）。
- **渲染**：`filesBody()` 头部单独分支（`p[0] === 'local'`）——目录在前文件在后（`mNatCmp` 中文自然排序），目录行复用 `rowNav`，文件行 `rowLocalFile()`（`data-flfile="<相对路径>"`，按扩展名挂 `fl-img/fl-aud/fl-vid/fl-pdf/fl-txt` 徽标）；单层上限 `maxRows = 500` 条并标 `（显示前 500 项）`；搜索框在本机模式只搜整棵本机树（文件名/相对路径，前 80 条），不走收藏全库分支；搜索框 placeholder 在 `filesBody()` 里按是否本机切换。
- **预览**：点文件 `openMLV(rel)` → `#scr-doc > .mlv` 右滑全屏层（`.nav` 复用，`[data-mlvclose]` 关闭）。图片/音频/视频/PDF 用 `URL.createObjectURL`（`mlvUrls` 记着，`closeMLV()` 统一 `revokeObjectURL`）；文本/代码上限 `MLV_PRE_MAX = 262144`，UTF-8 严格解码失败回退 `gb18030`，异步回填前校验 `pre` 仍在文档中且 `.mlv.on` 仍在（防已关闭后写入）；其余类型给 `.mlv-card` 信息卡「该类型暂不支持在 OS 内预览」。
- **测试注意**：`_tmp_research/pw_mloc.js` 用 Playwright `setInputFiles('#mloc-in', 目录)` 直接触发 `change` 事件模拟选文件夹（夹具 `_tmp_research/mloc_fixture/AungerFiles/` 含中文文本/图片/音频/未知类型/子目录），浅深两态各跑一遍：根列表 → 进目录 → 文本预览 → 返回 → 收藏根再进入 → 图片/音频 → 本机内搜索 → 未知类型卡。

**OS磁盘（2026-12-25 加，OS 自己的虚拟盘，可读写，仿 macOS 内置盘）**：数据层 `os/fs.js`（全局 `window.XZFS`，两端共用、`desktop.html`/`mobile.html` 都引用，离线清单自动收入）。左栏「位置」下新增「OS磁盘」「废纸篓」，收藏位置显示名「OS共享盘」；手机文件 App 根列表首行「OS磁盘」。**不碰真机文件**，全部存浏览器 IndexedDB 库 `xz-fs`（`entries` 元数据 + `blobs` 内容），与「本机」真实目录（上一节）是两回事。

- **数据模型**：`entries` 记录 `{id,parent,name,kind,ctime,mtime,mime,size,sys,hidden,from}`；`disk` 为虚拟根（无记录），出厂子目录固定 id `desk/docs/dl/pics/music`（`sys:1` 不可改名/删除/移动），`trash`（`parent:'disk', hidden:1`，不出现在根列表）；`blobs` 存 `{id, blob}`。文件内容只在 `emptyTrash` / `erase` 时真删。
- **API / 配额**：`ready / list / get / blob / trail / search / usage / mkdir / mkfile / write / rename / move / trash / restore / emptyTrash / erase / exportBackup / importBackup`，另导出 `QUOTA = OS_QUOTA = 512 MB`。失败 Error 带 `.code`（`ENOENT/ENOTDIR/EEXIST/EINVAL/ESYS/ETRASH/EQUOTA/ENODB`）；`mutate()` 把写操作包在一个 readwrite 事务里，`t.oncomplete` 后 resolve 并 `dispatchEvent(new CustomEvent('xzfs'))`（开着的访达 `onFsChange` 据此刷新）。**配额不拿 `navigator.storage.estimate().quota`（浏览器理论上限，Chrome 常报 6–10 GB，并非可用承诺）当盘容量**，改由 OS 自定 512 MB 软上限：`mkfile` / `write` / `importBackup` 写前核算总字节（含废纸篓）超额即抛 `EQUOTA`；`usage()` 返回 `{quota: OS_QUOTA, browserQuota: 浏览器估算, bytes, ...}`，状态栏显示「已用 X / 512 MB（虚拟盘软上限，单文件 ≤ 64 MB）」。定 512 MB 是因为整盘备份导出需把全部 Blob 转 base64 JSON 一次装入内存（约 1.33 倍）。
- **持久化语义**：刷新 / 关标签 / 重开浏览器都还在（IndexedDB 持久；`ready()` 首次会调 `navigator.storage.persist()` 降低被回收概率）；**只有**「抹掉磁盘」、清站点数据、无痕窗口关闭才会消失。`rename`/`move` 重名自动加「 2」；`trash` 记 `from` 原父目录，`restore` 放回原处（原目录不在了退回盘根）；`emptyTrash` 递归删子树与 Blob；`erase` 清空两个 store 后 `seeded=false` 重新播种出厂目录。备份 = `kind:'xz-fs'` 的 JSON（`entries` + `blobs` base64 dataURL），`importBackup` 校验后覆盖当前磁盘。
- **桌面访达交互**：路径 `['__disk__', ...目录 id]`（存 id 不存名，改名不影响路径）；`paint()` 分流 `isDiskPath → paintDisk()`（async、`paintSeq` 防竞态；`FS.trail + FS.list` 一起取面包屑与列表；`FS.usage` 给状态栏追加「已用 / 512 MB」）。**单击选中**（`.sel`）、**双击打开**（目录进、文件弹独立预览窗）、**回车改名**、**Delete 移到废纸篓**、`Ctrl/⌘+O` 打开。工具栏 `.disk-acts` 仅在 `el[data-fsmode="disk|trash"]` 时显示（新建文件夹 / 新建文稿 / 导入 / 重命名 / 导出 / 移到废纸篓；废纸篓模式换成放回原处 / 清倒）；右键菜单 `.fs-ctx`（行 / 空白 / 侧栏磁盘：导出备份、导入备份、抹掉磁盘）；内联改名 `.dk-rename`（新建后自动进入改名、文件只选中主名、Esc 取消、失焦提交、重名 toast 报错并还原）；确认弹层 `.fs-modal`（`fsConfirm`，danger 红按钮，Esc 取消）；轻提示 `.dk-toast`。**键盘监听在 `document` 上，用 `isTopWindow()` 只看最前访达窗口并跳过 INPUT/TEXTAREA/BUTTON/A**（焦点在 body 时窗口内 div 收不到 keydown）。`data-fsmode` 挂在 `el`（同时包住工具栏与列表），CSS 用 `[data-fsmode]` 控制按钮显示。图标视图 `.finder-list.view-icon` 留白仿 macOS：`padding: 24px 20px 28px`，`gap: 10px 6px`，文件夹/文稿图标上边距加大，不顶到工具栏。
- **预览与编辑（独立窗口，2026-12-25 改进）**：取消原嵌在访达内的 `.docview` 浮层，三类预览（OS磁盘文件、本机文件、网盘资源详情）统一走 `pvWin()` → `window.XZWM.open('preview', title, '', {key:'preview:...', klass:'preview-win', silent:true, barHtml})`，因此是**真正可拖动、可边缘缩放、可最大化、红关关闭的独立 OS 窗口**，切目录不自动关闭，Esc 关最上层预览窗；同一文件重复打开只把已有预览窗提到最前。`os/wm.js` 的 `emitWin()` 跳过 `preview:` 前缀，不参与多端窗口同步；预览窗无 Dock 图标，CSS 隐藏黄灯 `.t-min` 以免最小化后无法唤回；`MutationObserver` 监听 `.desktop` 子节点移除，关窗时统一 `revokeObjectURL`（`pvUrls`）。文本预览 `.pv-acts` 常驻按钮 + `.pv-content` 动态区（编辑/保存/取消按钮不会因重绘脱绑），≤512 KB 可编辑（`.lv-edit`，`Ctrl/⌘+S` 保存 → `FS.write`，Esc 取消；保存后更新标题栏 meta 并 `paint()`），图片/音频/视频/PDF 同本机预览；`decodeText()` 是公用 UTF-8→GB18030 回退解码。
- **导入导出 / 拖拽**：`[data-dk-imp]` 隐藏多选 input（单文件上限 `IMPORT_MAX = 64MB`，超限跳过并 toast）；「导出」用 blob URL + `<a download>` 写到浏览器下载目录。HTML5 拖拽：行 `draggable`（改名输入 / 系统目录 / 废纸篓内不可拖），`text/xzfs` 携带 id → `FS.move`；外部 Files 拖入导入当前目录，拖到目录行（`.drop-on`）放进该目录。
- **手机端（`ios/apps.js` 文件 App 轻量版）**：根 `data-fnav="disk"`，路径 `['disk', id…]`；`mdisk` 缓存 `{key, items, trail, byId, hits, q}` + `loadMDisk(force)`、`mdGo(id)`（`FS.trail` 求完整路径）；行 = `.md-row`（`.md-main` 打开 + `.md-more`「⋯」展开内联 `.md-menu`：重新命名 / 导入到此 / 移到废纸篓）；废纸篓行带「放回原处」`[data-mrestore]`，顶部 `.md-act`（＋文件夹 / 导入文件；废纸篓为清倒废纸篓）；重命名 / 新建 / 删除 / 清倒用原生 `prompt/confirm`；搜索走 `XZFS.search`（防抖 160ms、按是否废纸篓过滤、命中行显示位置、点开预览）；预览抽成 `mlvRender(name, blob, mtime, mime)` 与本机文件共用 `#mlv` 层（只读，`openMLV` 只是薄壳）；`#mdisk-in` 多选文件导入（`importMDisk`，上限同 64MB）；`[data-fnav]` / `[data-fback]` 进出磁盘时触发 `loadMDisk(true)`。样式在 `ios/ios26.css` 末尾（`md-*` / `md-toast`，用 `--i-*` 自动适配深色）。
- **测试注意**：本地验收 `_tmp_research/pw_disk.js`（桌面：建夹 / 重名 / 进目录 / 新建文稿并编辑保存 / 改名 / 导入 / 预览图与文本 / 导出下载 / 合成 `DataTransfer` + `DragEvent` 拖拽移动 / 右键 / 废纸篓放回 / 系统目录保护 / 搜索 / 刷新后持久化）、`pw_disk2.js`（图标视图 / Delete / 清倒（取消 · Esc · 确认）/ 备份导出与元数据 / 抹掉 / 导入备份覆盖 / 深色截图）、`pw_mdisk.js`（手机：磁盘根 / 建夹 / 导入 / 预览 / ⋯ 改名与删除 / 废纸篓放回 / 清倒）、`mdk_search.js`（手机跨目录搜索与无结果）、`pw_pv_fix.js`（独立预览窗拖动/最大化/红关/Esc/文本编辑保存/切目录不关、图标视图顶部留白 24px、512 MB 软上限提示与备份 `EQUOTA` 守卫）。夹具 `_tmp_research/dk_fixture/`，导出文件落 `dk_fixture/out/`。

**致命坑**：`win-bar` 上的 `setPointerCapture()` 会同时吃掉 click 与输入框焦点。所有需要真实交互的控件必须 `pointerdown` 里 `stopPropagation()`（视图切换、后退/前进已如此），搜索框另在 `wm.js` 的拖拽排除表里加了 `.finder-bar .fl-search-wrap`。**新加工具栏控件时这两步至少要做一个，否则「点了没反应」**。

### 7.3 终端命令

命令表分两块：静态 `TERM_CMDS`（`help/about/roadmap` 等返回字符串数组，可含 `<span class="hl">`）＋ `termRun()` 里的动态分支（`clear/team/docs/cases/stats/neofetch/ls/cd/find/open/whoami/date/uname/echo/matrix/sudo/konami/exit/theme`）。

- **手感**：`↑↓` 历史、`Tab` 补全、打字机逐行输出。ctx 传 `{out, body, inp, el, state, reduce}`，`state = { lastFind: [], dir: 'disk' }`（`dir` 是当前磁盘目录 id，`'disk'` 为盘根）。
- **彩蛋**：`neofetch`（ASCII 系统卡）、`matrix`（数字雨 canvas：24fps / 6 秒自停 / 任意键停 / 1 秒宽限期防误触 / 尊重 `prefers-reduced-motion`）、`sudo`、`konami`、`exit`（关机遮罩）、`theme light|dark`（终端换肤，仅加/去 `.term-light`）。
- **OS磁盘只读命令（2026-12-25 二期第 0 批重写，全部走 `termFs()` = `window.XZFS`，无网络、不碰真机文件；旧 `termData/termSites/termFind/termCatCount` 已删）**：
  - `ls [目录]`：列当前（或指定）目录，目录名带 `/`，末尾一行操作提示；`stats`：`FS.usage()` 的「已用 / 512.0 MB」+ 根目录目录数/文件数 + 废纸篓项数。
  - `cd <目录|..|/|~>`：按名字（也接受 id）切换 `state.dir`，`..` 上一级、`/` 或 `~` 回盘根；找不到报红字提示。
  - `find 关键词`：调 `FS.search`，命中写入 `state.lastFind`（显示序号 + 名称 + 所在路径）。
  - `open N`（别名 `reveal N`）：取 `state.lastFind[N-1]`，用 `FS.trail(item.parent)` 拼出路径 → `XZApps.open('doc').__reveal(path, id)`，访达切到所在目录并高亮该行（`.term-hit`，3.6 秒后移除）；命中在废纸篓时路径为 `['__disk__','trash']`。
- **访达定位接口**：`wire('doc')` 内 `enter()` 是闭包，`el.__reveal(path, hitId)` 挂在窗口元素供终端调用；因 `paint()` 走异步，`__reveal` 先 `enter(path)` 再 `setTimeout(…, 160)` 按 `[data-did="id"]`（或文本）找到 `.dk-row` 加 `.term-hit`。
- **手机端**：`runCmd()` 同一套语义（`tState = { lastFind: [], dir: 'disk' }`，输出写 `#term-out`，`T_CMDS.help/roadmap` 为磁盘版）：`stats`/`ls`/`cd`/`find` 同桌面，`open N` 调 `mdGo(dirId)` 后 `openScr('scr-doc')` 打开文件 App 定位（废纸篓走 `go('trash')`）；旧 `tData/tSites/tFind` 已删。

**「已上线」等文案是原站内容，非 AI 添加，勿擅自删。**

### 7.3b 系统卷（2026-12-25 二期第 1~2 批：桌面 + 手机）

- **数据与状态**：`os/sysvol.js`（`window.XZSysVol`，`desktop.html` 与 `mobile.html` 都在 `os/fs.js` 之后引入，离线清单 `shell` 自动收录）。清单 `DESKTOP` / `MOBILE` 各一份 `[key, 名称, 类别]`，`key` 与启动台 `appKey`、程序坞 id、手机 `APP_MANIFEST.k` 对齐；**系统保护白名单** `PROTECTED = { desktop: {launchpad, doc, fx, term, settings}, mobile: {doc, fx, term, settings} }`（通讯录 2026-12-25 圣上谕「也是广告」移出白名单，改为可卸载）；**已卸载状态**存 `localStorage['xz.sysvol.v1'] = {desktop:[...], mobile:[...]}`（只存可卸载组件的 id）。每次变更在 `document` 派发 `xz-sysvol`（`detail.plat`）。
- **语义**：「卸载」只从启动台 / 程序坞 / 手机主屏隐藏，**不删数据、不删源码**，离线清单与静态文件原样保留；`uninstall(plat,key)` 命中白名单直接返回 `false` 并派发 `denied`；`restoreAll(plat)` 清空该端卸载记录（一键还原）。API：`list / stats / isProtected / isOff / offList / uninstall / install / restoreAll / KEY`。桌面目录 34 个组件（受保护 5：启动台 / 访达 / Safari / 终端 / 系统设置；可卸载 29：工具 7 + 游戏 19 + 外链 2 + 通讯录 1）；手机目录 31 个（受保护 4、可卸载 27）。
- **桌面接入**：`os/launchpad.js` 的 `orderApps()` 与拖拽 `order` 过滤已卸载项、监听 `xz-sysvol` 即时重绘（拖拽排序仍写完整 order，装回后回原位）；`os/dock.js` 用 `shown()` 过滤显示（存档顺序保留）、`xz-sysvol` 重绘；`os/settings.js` 左栏第 6 项「系统卷」（`data-tab="sysvol"`，`open('sysvol')` 可直达）：四项统计（系统组件 / 系统保护 / 可卸载 / 已卸载）+ 组件清单（受保护显示「系统保护」；已卸载显示「重新安装」；其余显示「卸载」）+「一键还原」，`sync()` 每次重绘 `.sv-list`，按钮走 `el` 上的事件委托；`os/apps.js` 访达侧栏「位置」组**首位是「系统卷」（排在 OS磁盘 / 废纸篓上方，默认进入仍是 OS磁盘）**（`data-sysvol-open`，路径 `['__sys__']`，`isSysPath → paintSys()`）为**只读**列表（名称 / 类别 / 状态 / 说明），支持搜索框本地过滤，`data-fsmode=""` 自然隐藏磁盘工具条，无改名 / 删除 / 拖拽 / 右键；停在系统卷时收到 `xz-sysvol` 自动重绘。
- **样式**：`os/miniapps.css` 末尾「系统设置 ▸ 系统卷」段（`.sv-*`，浅 / 深两套）。
- **验收**：`_tmp_research/pw_sysvol.js`（34 组件 / 受保护 5 / 可卸载 29；卸载 2048 + 元宝搜索后启动台 33→31、程序坞少元宝；通讯录 `team` 可卸载、`uninstall('desktop','term')` 返回 false 且无卸载按钮；重新安装、一键还原后全部回位，0 报错）。截图 `shots/sv_finder_list.png` / `sv_settings.png` / `sv_settings_off.png`。
- **手机端（第 2 批，已接）**：`mobile.html` 引 `os/sysvol.js?v=20261225-53`；`ios/apps.js` 新增 `svOffKey(k)`（即 `XZSysVol.isOff('mobile', k)`）——`appsApply()` 渲染主屏宫格与 Dock 时跳过已卸载 key（**不改存档**，重新安装即回原位），`appsAboutText()` 与关于页「主屏图标」计数同步扣除；设置页在「主屏与 Dock 图标」之后、「关于」之前新增「系统卷」小节（`[data-svsum]` 一行统计 + `[data-svlist]` 31 行：白名单显示「系统保护」、已卸载显示「重新安装」、其余「卸载」，`stUI()` 每次重绘、按钮走 `el` 事件委托；页底 `[data-svrestore]` 一键还原）；「主屏与 Dock 图标」格里已卸载图标加 `.svoff` 标灰且拨动只 toast 提示到系统卷重装；`document` 监听 `xz-sysvol`（`detail.plat==='mobile'`）→ `appsApply() + stUI()`。文件 App 根列表首行新增**只读「系统卷」**（`data-fnav="sys"`，路径 `['sys']`；每行 名称 + 「类别 · 状态」——系统保护 / 可卸载 / 已卸载；placeholder「搜索系统组件…」仅本地过滤；无预览 / 改名 / 删除），并**清掉第 0 批遗留的旧底栏**（`.fl-tabwrap` 三枚「收藏 / 视频 / 文档」与 `[data-ftab]` 委托已删，右上回根键文字 收藏 → 根目录，`.scr.files .scr-body` 底部留白 150px → 44px+safe-area）。样式在 `ios26.css` 末尾「系统卷」段（`.se-sv-*`、`.se-app.svoff`，浅 / 深两套）。

### 7.4 案例（Safari · 浏览器里的封面案例）

**两个案例集是实体页**（2026-12-14 起）：`os/case-sites/claude-fable.html`、`claude-design.html`，浏览器地址栏直接输就能单独打开。Safari 里用 `csPane()` 懒加载 iframe 承载它们，地址栏因此显示真实路径（`os/case-sites/claude-fable.html`），分享键也能直接跳出。

| 文件 | 职责 |
|---|---|
| `os/cases.js` | **唯一数据源**（`window.XZCases.fable / .design`，21 条：10 + 11）；手机端 `ios/apps.js` 也在读 |
| `os/case-sites/cases.css` | 案例集页样式（从 `appstyles.css` 整段抽出，主站已不再保留副本） |
| `os/case-sites/cases-page.js` | 按 `body[data-kind]` 渲染卡片 + 内嵌时转发点击；`desktop.html` 已不再引入 `cases.js` |
| `os/case-sites/{fable,design}/` | 案例页面本体；`os/cases/` 是封面图 |

**改案例只改 `os/cases.js`**，两个 HTML 是骨架，别往里手写卡片（否则又变成双份数据）。目录名带 `大师-` / `文奎-` 前缀，改名必须同步 `cases.js` 的百分号编码路径。

**点卡片的两条路径**：独立打开 → 走卡片原生 `href`；被 Safari 内嵌 → `cases-page.js` 拦下点击，`postMessage({__aungerTab:1, url（绝对化）, title, from})` 给父页，父页 `onToolMsg()` 校验**同源 + 路径白名单**（`/tools/ /safeip/ /os/case-sites/`）后 `openPreview()` 开标签，`from` 决定关标签后切回哪个固定标签。

**地址栏与内嵌浏览（2026-12-14 起）**：`#fx-url` 可输入，回车走 `openAddress()` 分流：

- **像网址**（`looksLikeUrl()`：带协议 / IPv4 / `域名.字母后缀`，`1.5` 这类不会误判）→ 补 `https://` 后 `openPreview()` 内嵌；
- **不像网址**（如「豆包」）→ 内嵌 `https://so.qq.com/isearch?query=关键词`（元宝搜索，实测**允许** iframe 嵌套，无 X-Frame-Options 拒绝）；
- 回车即新开标签；「＋」开空白标签页并聚焦地址栏；地址栏失焦自动还原当前标签地址，`displayUrl()` 会 `decodeURI` 让地址栏显示中文而非 `%E8%B1%86`。

**跨域 iframe 被拒无法自动检测**（同源策略不许读内容，且 Chrome 被拒时 `onload` 仍会触发），故只做两条兜底：

1. `NO_FRAME` 黑名单（Google / GitHub / 淘宝 / B站 / 知乎 / 微信公众号 等）命中 → 直接 `window.open` + 顶部瞬时 toast；
2. 地址栏右侧**分享键**常驻（`[data-web-share]`，hover 浮出「在新标签页打开当前网址」气泡），点击随时跳出。

**2026-12-14 起移除了页面内的 `web-hint`（「页面空白？改用新标签打开」）**：跨域判定本来就不准，正常站点也照弹，反而碍眼；出口交给常驻分享键就够了。同时删掉了 `localStorage['xz.web.extHosts']` 记忆机制（`extHosts()` / `markExtHost()`），别再加回来。黑名单外被拒嵌的站点就是白屏，用户点分享键即可——这是有意接受的取舍。

**必踩的坑**：`os/wm.js` 的 `makeDraggable()` 在 `pointerdown` 时调 `bar.setPointerCapture()`，会吃掉标题栏内图标的 click。所以 `.web-bar [data-web-add]`（＋）、`.web-bar [data-web-share]`（分享键）、`.web-bar [data-web-new-win]`（新窗口）必须从拖拽中排除，否则按钮点了毫无反应——**真实用户同样失效**，不只是自动化测试。其余区域仍可拖动窗口。

**元宝风控**：`so.qq.com` 有 IP 级验证码（机房/异常 IP 会弹，真人家庭宽带一般不会），这也是保留分享键逃生的缘由。

**固定两标签可关闭（2026-12-14 起；2026-12-31 下掉旧「安杰主页」）**：「Claude Fable / Claude Design」两枚静态标签与预览标签一样带 `×`（`closeTab()` 统一入口）。三条纪律：

1. **只在当前窗口内消失**，关闭状态绝不写 `localStorage`／`sessionStorage`；`APPS.fx.html` 是脚本加载时 `browserHtml()` 生成一次的字符串，`XZApps.open('fx')` 每次开窗都克隆新 DOM，所以关窗重开两标签必然复活——这就是「只显示关闭、重开恢复」的实现方式，**别给它加持久化**。
2. 关非激活标签不夺焦（`wasActive` 判断）；关激活标签按 Safari 习惯右邻优先、无右邻取左邻；固定标签全关光则自动补一张空白标签页并聚焦地址栏（`newBlankTab()`）。
3. 固定标签的 `×` 用绝对定位 `right:4px` 常显（opacity .6，hover/激活 1），**不能用 flex 占位**，否则标题会离开居中位置。右侧常驻的「IP检测」pin 不提供关闭。

**多窗口 / Safari 新窗口（2026-12-14 起）**：地址栏右侧第三枚「叠窗」键（`[data-web-new-win]`，气泡「新窗口」）→ `XZApps.openNew('fx', {html: freshBrowserHtml(), barHtml: webBarHtml('')})`，开一个**干净的 Safari 窗口**：一张空白标签页、地址栏空、不带两枚固定标签（「IP检测」pin 是工具栏常驻件，照旧保留）。

实现落在窗口管理器的多实例能力上，动 `wm.js` 时三条不能破：

1. `XZWM.open(id, title, html, opts)` 新增 `opts.key`（实例键，如 `fx#1`）；`wins[key]` 管实例，`el.__id = key`，但 **`el.dataset.app` 必须仍是应用 id（`fx`）**——样式 `.window.app-web`、Dock 灯、`XZApps.open('fx')` 唤起全靠它，改错就变「点 Dock 不开已有窗口」。
2. `closeWin()` 用 `alive` 判定同一 `appId` 是否还有别的实例，再决定熄不熄 Dock 灯；否则关掉第二个 Safari 窗口会把还开着的主窗口 Dock 灯熄灭。
3. `wire()` 末尾：除带 `fxLaunchUrl` 启动（菜单「前往」里的可编辑快捷站点、Dock 豆包/元宝搜索）外，一律延时 90ms 调 `newBlankTab()` 补一张空白标签并聚焦地址栏；带目标网址时跳过补空白页，避免定时器抢走 `openPreview` 刚激活的目标标签（2026-12-31 修过的竞态）。地址栏初始值由 `webBarHtml(initial)` 决定，主窗口传 `FX_URLS.fable`，新窗口传空串。

新窗口与主窗口互不影响（各自独立的 tab／pane／地址栏）；点 Dock 只唤起 `fx` 那个主实例，这是有意的简化。

### 7.5 Aunger 定制开关（别「修好」这些故意关掉的东西）

| 开关 | 位置 | 默认 | 作用 |
|---|---|---|---|
| `window.XZ_REMOTE_ENABLED` | `os/analytics.js`、`os/presence.js` | 未设＝关 | 切断原作者后端，不外发埋点/光标；设为 `true` 才恢复远端 |
| `window.XZ_DANMAKU` | 两端 apps.js | 未设＝关 | 弹幕默认关 |
| `window.XZ_DESK_VIDEOS` | `os/desk.js` | 仅 `=== true` 才显示 | 桌面不铺视频图标，视频收进访达 › 教程视频 |
| 开机弹窗 | `desktop.html` | 移除 | 开机不自动弹窗，由访客自己点 Dock |
| 真人抠像贴纸 | `desktop.html` | 移除 | 桌面保持干净（原作者素材） |
| 在线人数显示 | `desktop.html` | 移除 | 后端已切断，不再显示「在线 N」 |

### 7.6 菜单栏下拉（`os/menu.js`）

桌面页顶部五个菜单（文件/编辑/显示/前往/帮助）原先是装饰，现由 `os/menu.js` 接管为数据驱动下拉；2026-12-15 起左侧 **Aunger OS 品牌按钮**（`.menu-brand[data-menu="brand"]`）也是下拉（仿苹果菜单）：

- **品牌菜单**：关于本机（打开系统设置「关于」页）/ 系统设置…（`⌘,`，打开系统设置「外观」页）/ 进入全屏 / 重新载入 / 关闭所有窗口。开设置走 `XZLaunchpad.openApp('settings', tab)`（懒加载后 `XZSettings.open(tab)`）。品牌按钮是 `<button class="menu-brand">`，`menu.js` 收集触发器时 `triggers.unshift(brand)`，key 用 `trigKey(t)` 即 `data-menu` 优先、否则文字。
- 菜单结构在 `MENUS` 对象里定义（`label` / `hint` / `action` / `sep`），加菜单项往这里加即可。
- 动作全部接现成对象：`XZApps.open(id)` 开应用、`XZWM.close(id)` 关窗口、Fullscreen API 全屏、剪贴板复制链接。
- **前往▸可编辑快捷站点**（2026-12-31）：菜单「前往」末段不再写死入口，由 `menu.js` 的 `goItems()` 读 `xz.settings.v1.links` 动态生成（默认两项：个人主页 `https://l1n2.com` / 私藏好站 `https://nav.l1n2.com`），点击走 `XZApps.openUrl(url, name)` 在 OS 内 Safari 开内嵌标签（nav.l1n2.com 的 CSP 已放行 `https://*.l1n2.com`）。设置 ▸ 浏览器分栏可增删改名称与网址、最多 8 条、一键「恢复默认」，只放行 `http/https`；`menu.js` 同步加载而 `settings.js` 懒加载，故菜单直接读 `localStorage` 与 `settings.js` 同口径校验，展开即生效。手机 Safari 新标签页复用同一份 `links` 显示书签（见 §8），不预置为默认网页。原「安杰主页 / 安杰导航」两项及手机起始页的「安杰主页」收藏一并撤掉，`/site/` 目录保留防旧链 404。
- **显示▸进入/退出全屏**：`requestFullscreen`/`exitFullscreen`，文案随 `fullscreenchange` 同步；浏览器拒绝则静默忽略，原生 F11 仍可用。这是 PWA 安装引导的替代方案（不改 manifest）。
- 交互：点触发项开合、划过其它菜单自动切换、点外部/Esc/缩放关闭；面板 `z-index:4200`（盖窗口 11+ 与右键菜单 3600，低于锁屏 5000）。
- 手机端无菜单栏，全屏属电脑端功能，不在 `ios/` 实现。

**全局快捷键**（`menu.js` 末尾）：`⌘T` 开终端、`⌘F` 开访达、`⌘,` 开系统设置，`⌘` 或 `Ctrl` 均可（Windows 同效）。
- 输入框 / 终端里 **`Ctrl` 让位**给文本操作，`⌘` 仍生效；判据 `inTyping(e) && !e.metaKey` 才放行。别把整条监听挪进输入框判断里，否则终端一开（光标自动落进输入框）⌘F 就打空。
- 菜单 `MENUS` 里的 `hint` 是承诺：标了键位就必须在全局监听里有对应分支，否则就是假提示（2026-12-14 清过这一笔）。

### 7.7 状态栏真实状态（`os/statusbar.js` + `os/os.css` 的 `.st-*`）

菜单栏右侧两枚图标原为写死 SVG（Wi-Fi 固定四格、电池恒定约 71%、`aria-hidden`），现由 `os/statusbar.js` 驱动：

- **网络**：`navigator.onLine` + `online/offline` 事件 → 气泡「网络：在线 / 网络：离线」，**不报连接类型**（`effectiveType` 是粗估，写着「估算 4G」反而多余）。断网时 `#st-wifi.off` → 显示 `.st-slash` 斜杠、弧线降透明度。**浏览器拿不到真实 Wi-Fi 信号格数**，别硬造。
- **电池**：`navigator.getBattery()`（Chromium 系支持，Safari/Firefox 无）。`level` → `#st-bat-fill` 宽度 = `17 × level`（内腔 x=2..19）；`charging` → `.charging` 绿色 `#30d158` + 闪电镂空；`!charging && level<=0.2` → `.low` 红色 `#ff453a`；不支持 → `.unsupported` 压暗并写「此浏览器不支持读取」，**不假装是真数据**。
- 气泡：`.st-tip` 悬停/键盘聚焦浮出（`right:-6px`、`top:calc(100%+10px)`、`z-index:1100`）；同时写进 `aria-label`。
- 手机端无菜单栏状态区，不涉及。

### 7.8 Launchpad 启动台与小工具（`os/launchpad.js` / `os/calc.js` / `os/notes.js` / `os/miniapps.css`）

- **入口**：Dock 最左端银灰九宫格按钮（`desktop.html` 内联 SVG，`onclick="XZLaunchpad.toggle()"`）。展开为全屏 `z-index:2000` 磨砂层（盖过 Dock 900 与菜单栏 1000），`backdrop-filter: blur(38px) saturate(160%)` 带 `-webkit-` 前缀；不支持时 `@supports not` 退回不透明深底。只在打开时建 DOM、隐藏即停止合成，页面首屏零开销。
- **交互**：顶部搜索实时过滤（只重绘 `.lp-grid`，input 不重建，中文 IME 安全）；`Enter` 开首个结果，`↓` 进宫格，宫格内方向键移动，`Esc`/点空白收起；点应用收起后调 `XZApps.open(id)`，外链 `window.open(...)`。
- **应用清单**：`launchpad.js` 顶部 `APPS` 数组（`id` / `calc:true` / `notes:true` / `name` / `icon` / `safariUrl`）。25 个站内应用（终端/访达/Safari/通讯录/计算器/便签/时钟/2048/贪吃蛇/扫雷/俄罗斯方块/五子棋/围住小猫/数独/推箱子/连连看/黑白棋/消消乐/国际象棋/中国象棋/召唤神龙/纸牌/涂鸦板，官方 iframe 嵌入的 Photopea，以及系统设置）+ **2 个 AI 外链**（豆包 `https://www.doubao.com/`、元宝搜索 `https://so.qq.com/`），共 27 个。AI 外链条目用 `safariUrl` 字段，`launch()` / `openApp()` 里据此走 `XZApps.openUrl()` 在 Safari 内嵌开标签（可无感对话），**不是系统新标签**；与 Dock 的同名图标共用一套 URL。**AI 图标用官方真实 logo**（2026-12-16 圣上谕，替换最初自绘版）：豆包 = 苹果商店「豆包」官方 3D 头像、元宝 = 苹果商店「元宝-腾讯全能AI助手」绿色 logo、原 MonkeyCode = 官网 `monkeycode-ai.com/logo-light.png` 猴子 logo（2026-12-17 已下架并删除图标文件）；均为 512 官方原图直接缩放、按圆角方形（squircle，约 22% 圆角）遮罩还原成标准 app 图标后居中放进 192×192 画布，保留原图自带的浅蓝/浅绿/白底方卡——**不做抠圆/去底**（圣上 2026-12-16 强调：官方图标本就是圆角方形，与其它图标一样，抠成圆形反而突兀）；存 `os/icons/doubao.png` / `yuanbao.png`（新增/改名后图标 URL 的 `?v=` 必须升号破缓存）。**系统设置图标**（2026-12-16 圣上谕）也从自绘 `settings.svg` 换成 logo-hunter 搜「设置」首项那枚苹果经典灰底银齿轮官方样式，存 `os/icons/settings.png`（192×192 圆角方），`dock.js` / `launchpad.js` 两处引用同步 `.svg`→`.png`。抖音/小红书/B站三条 `kind:'href'` 纯系统新标签外链已按圣上谕 2026-12-16 下掉（它们不像其它图标能在 OS 内打开）；图标文件 `douyin/redbook/bilibili.png` 保留（手机端 mobile.html 仍用），只从 `dock.js` 的 ITEMS 与 DEFAULT 移除。视频号/公众号是 `kind:'app'`（OS 内扫码弹层）保留；AI 两个是 `kind:'safari'`（Safari 内嵌）保留并顶替默认外链位，特批进启动台（圣上 2026-12-14/16 定）。**MonkeyCode 已下架（2026-12-17，圣上：官方通知免费用户不再支持创建新任务，留着没意义还要登录）**：`os/launchpad.js` 的 `APPS`、`os/dock.js` 的 `ITEMS` 与 `DEFAULT`、`os/icons/monkeycode.png`、手机 `mobile.html` 主屏按钮与 `ios/apps.js` 的 `FX_HOME_APPS.monkeycode` 全部移除（`dock.js` / `launchpad.js` 的 `V` 升到 `20261217-01` 顺带刷新懒加载缓存）；老用户 `xz.settings.v1.dock` 里残留的 `'monkeycode'` 会被 `dock.js` 的 `read()` 按 `ITEMS` 过滤自动忽略，无需迁移。`os/collections.js`（访达收藏数据、生成器产物）里那条 MonkeyCode 书签属数据层，未动。其它图标用 `os/icons/*.png`（192×192、内容 14–178 的透明留白）或 `os/icons/*.svg`（自绘 SVG 的 `viewBox` 留约 15% 边距，根元素写死 `width="192" height="192"`，否则浏览器按 150px 算固有尺寸）。以后每加一个小工具：在 `APPS` 里加一条 + 图标 + `launch()` 分支 + 懒加载函数，同时在 `os/dock.js` 的 `ITEMS` 里登记（否则系统设置里看不到、也放不进程序坞）；Dock 默认现为 9 个（含两个 AI、两个扫码；MonkeyCode 下架后少一个），其余小工具由用户在「系统设置 ▸ 桌面与程序坞」自行打开（见 §7.8 系统设置）。Dock 灯只认 `data-app`。
- **懒加载**：「用完即关」的小工具（如计算器）脚本不写在 `desktop.html` 里，点开时 `launchpad.js` 的 `lazyScript(file, flag, api)` 动态插 `<script src="…?v=' + V + '">`（`V` 在 launchpad.js 顶部；`flag` 是全局对象名如 `XZCalc`）。「桌面常驻」型（如便签）改在 `desktop.html` 里直接引入、随页加载恢复，不走懒加载——区分标准：刷新后要自动回到桌面的，直接引入；点开才用、关掉即消失的，懒加载。
- **计算器**（`os/calc.js`）：macOS 风格（黑底、灰数字键、橙运算符、浅灰功能键、圆形键）；`XZWM.open('calc', …, {klass:'app-calc', width:292, height:468})` 走现成窗口管理（拖拽/缩放/红绿灯）；只在一个窗口内维护状态（`cur/acc/op/fresh/err`），支持键盘数字与 `+ - * /`、`Enter`/`=`、`Backspace`、`%`（注意键名映射到 `press('pct')`）、`Esc` 清屏；除以 0 显示「错误」，仅 AC 可恢复；运算按顺序求值而非优先级（与 macOS 计算器基本版一致）；浮点按 `toPrecision(12)` 收敛，`0.1+0.2=0.3`。
- **便签**（`os/notes.js`，2026-12-15 加，同日两次重构）：**每张便签直接挂在 `.desktop` 上、`position:absolute`，仿 macOS「便笺」外观**——圆角彩纸 + 同色系略深标题栏（`.st-head`）+ 阴影，浮在桌面任意角落、与终端等窗口混排层级（macOS 便签默认浮在最前，故便签 z 高于普通窗口是正确行为，勿"自动退到窗口下"）。`desktop.html` 直接引入本脚本（`?v=`），加载即 `restoreAll()`（`DOMContentLoaded` 或立即）把已存便签恢复到桌面；**初始无便签时桌面是空的**，点启动台「便签」或便签上的 ＋ 才 `create()` 新建（级联定位 `make()`，模拟 macOS 多开）。
  - **标题栏控件**（左→右）：`＋` 新建（多开）、`.st-title` 首行文字当标题（`titleOf()` 取首行，空则「新便笺」；`.st-title-time` 预留未用）、`▸/▾` 折叠、`.st-more`（⋯）弹出 `.st-menu`（5 色圆点 + 删除便笺）。**双击 `.st-head` 折叠/展开**（折叠后仅剩 30px 标题栏、正文 `.st-body` 隐藏，macOS 标志性手感）。
  - **交互坑**：卡片自身 `pointerdown` **只置顶不关菜单**——关菜单交全局 `pointerdown` 判断（`!closest('.st-menu') && !closest('.st-more')`），否则点菜单内色块/删除时 click 落空（踩过，已修）。拖拽用 `head.setPointerCapture`，避开所有 button/.st-menu，夹在桌面可视区内；`.st-body`<textarea> 只改 value 不重建节点（避 IME）。菜单/按钮 click 均 `stopPropagation`。
  - **层级段**：CSS `.sticky{z-index:120}` 兜底（防刷新恢复未置顶时被桌面图标层 `.desk-icons` z5 盖住），`overflow:visible` 让 ⋯ 菜单能弹出卡片外；JS `bringFront()` 从 `Z_BASE=120` 递增、`Z_CAP=849` 封顶（低于 Dock 900/菜单栏 1000/启动台 2000），超上限按当前顺序重排。
  - **缩放**（2026-12-15 加）：每张便签右下角 `.st-resize` 手柄可拖拉改宽高（`w/h` 字段，默认 210×180，范围 150×120–560×720），尺寸随便签各自存本地；折叠时手柄隐藏。手柄 `pointerdown stopPropagation`。
  - **存储**：`localStorage['xz.stickies.v2']`，字段 `id/text/color/x/y/collapsed/w/h`；输入、拖动、换色、折叠、缩放后防抖 120ms 保存，刷新页面原样恢复。**v1→v2 迁移**：v2 不存在时读旧 `xz.stickies.v1` 并补齐字段、删旧 key（`migrate()`）。5 色：黄/粉/薄荷绿/天蓝/淡紫。右上角 ⋯ →「注意事项」弹说明卡（挂 body，不沾桌面框选），写明 localStorage 的保存与丢失边界。
  - **存储边界**（圣上 2026-12-15 问）：localStorage 关站/刷新/重启都在；「清缓存」只清图片文件不丢，但清「Cookie 及网站数据」会丢；无痕关窗丢；换浏览器/设备不通用；本地 `localhost` 与线上 `os.l1n2.com` 是两套独立存储。旧提示词「保存在本机」含糊，已改为占位符「自动保存，刷新后仍在」。
- **时钟**（`os/clock.js`，2026-12-15 加，走启动台懒加载）：`XZWM.open('clock', …, {klass:'app-clock', width:316, height:470})`；三 tab——世界时钟（顶部本地时间大表盘 + 城市列表小表盘 + 城市搜索）、秒表（大表盘、60 秒刻度、毫秒连续扫动）、计时器（SVG 圆环进度 `clk-ti-arc`，倒计时收缩、到点 Web Audio 响铃）。所有定时器绑窗口节点，关窗即清。
  - **表盘**：`face(cls)` 生成三根指针 `<i>`，`setHands(face,h,m,s)` 用 `transform:rotate()` 驱动；`clockParts(date,tz)` 取某时区时分秒。**坑**：刻度 `::before` 的 `mask: radial-gradient(circle,…)` 默认 farthest-corner 半径，改用 `circle closest-side` 刻度才落进盘面。
  - **世界时钟**：顶部大字是「设备本地时间」（标签「本地时间」，用 `getHours()` 而非写死北京），默认城市按 `Intl…resolvedOptions().timeZone` 动态生成并剔除本地时区城市；`tickWorld()` 每秒同时刷新大字与各城时间/时差/指针（勿只刷城市漏大字——踩过）。城市数据结构 `{tz,name}`，`loadCities` 兼容旧 tz 字符串数组迁移；`CITIES` 56 城 `[tz,中文名,搜索键,英文名]`，同 tz 可多城（洛杉矶/旧金山同 America/Los_Angeles）。添加区为 `.clk-add-input` + `.clk-suggest` 搜索候选（中文/英文/拼音/时区匹配，点选/回车添加、↑↓、Esc、blur 延时收起；输入框不重建、IME 安全；已添加城市自动过滤）。
  - **图标**：`os/icons/clock.svg`（自绘白底圆盘 + 刻度 + 黑指针橙秒针，192 画布留白）。
- **2048**（`os/2048.js`，2026-12-15 加，走启动台懒加载，全局 `XZGame2048.open`）：`XZWM.open('g2048', '2048', html(), {klass:'app-2048', width:352, height:472})`；4×4 棋盘（72px 格 + 8px 缝，整体 328px），方向键/WASD/触屏滑动，合并得分飘字 `.g-plus`、撤销栈最多 30 步、新游戏、胜利（达到 2048）/死局磨砂遮罩（`.g-over.win` 可「继续挑战」）。
  - **存储**：`localStorage['xz.2048.v1']` = `{vals, score, best, won}`，每次移动后写；关窗重开续玩，最高分跨局保留；`vals` 读入时钳制校验，坏数据回落新局。
  - **坑**：新方块入场动画类叫 `.g-fresh`——别用 `.g-new`，与「新游戏」按钮 `.g-btn.g-new` 撞名（踩过，已改）。
  - **视觉**（2026-12-15 二版定稿，圣上嫌初版发灰 + 图标丑）：低饱和莫兰迪色阶，方块全部「浅中底 + 同色系深字」（v2 白 / v4 浅蓝 / v8 灰蓝 / v16 中蓝 / v32 灰青 / v64 灰绿 / v128 沙金 / v256 杏 / v512 陶土 / v1024 灰玫 / v2048 柔金带光晕 / vsuper 深灰蓝白字），与图标四象限同色系；棋盘 `#d9dde7`、窗口底 `#f6f7fa`、主按钮灰蓝渐变 `#7e95be→#607aa8`。改色只动 `miniapps.css` 的 `.g-*` 段，改版时须先在本地把全色阶摆满一盘截图看观感。
  - **图标**（2026-12-15 三版定稿，圣上指定参考「三生万物」图标）：`os/icons/2048.svg` 冷灰蓝 squircle 底托（192 画布 18–174、rx 40）+ 内嵌 2×2 圆角方块（60×60、rx 15、内边 14、缝 8），四格配色取自游戏内低饱和色阶——2 白底深蓝字 / 4 浅蓝底蓝字 / 8 灰蓝底深蓝字 / 2048 柔金底暖褐字带柔光；数字用圆体粗字（2/4/8 为 35px，2048 为 21px），每格白色细描边 + 投影。
- **贪吃蛇**（`os/snake.js`，2026-12-15 加，走启动台懒加载，全局 `XZGameSnake.open`）：`XZWM.open('gsnake', '贪吃蛇', html(), {klass:'app-snake', width:352, height:488})`；16×16 棋盘（20px 格，四周留 4px 内边，整体 328px），方向键/WASD/触屏滑动，空格暂停/继续；初始停在「准备好了吗」遮罩；吃果 +10 且加速（150ms → 最快 80ms），撞墙/撞自己结束。存储 `localStorage['xz.snake.v1']` = `{snake, dir, food, score, best, eaten, state}`，关窗重开续玩先停暂停；切走标签页自动暂停。
  - **视觉**（2026-12-15 二版定稿，圣上嫌旧配色发旧 + 苹果总在边角）：棋盘薄荷白 `#ecf6f0` + 淡青绿格纹；蛇身薄荷青绿渐变头 `#34a87f` → 尾 `#aaecd1`，蛇头两只白眼随方向转；苹果鲜红渐变 + 绿叶 + 脉动。`randomFood()` 只在内圈（第 2–15 行/列）生成，内圈占满才回退全盘。蛇层 `.s-segs { z-index:1 }` 建独立层叠上下文，防止长蛇按长度递增的 z-index 盖过结算遮罩（踩过）。复用 `.g-app/.g-head/.g-btn/.g-over` 外壳。
  - **图标**：`os/icons/snake.svg` 浅绿圆角底 + 薄荷青绿小蛇（带小舌头）+ 鲜红苹果，192 画布留白。
- **扫雷**（`os/minesweeper.js`，2026-12-15 加，走启动台懒加载，全局 `XZGameMine.open`）：`XZWM.open('gmine', '扫雷', html(), {klass:'app-mines', width:352, height:488})`；棋盘固定 328×328，网格 `repeat(var(--n),1fr)` 自适应；三档难度 `LEVELS`——初级 9×9/10 雷、中级 12×12/22 雷、高级 16×16/40 雷（各自 `gap/fs/rad` 写入 CSS 变量）。左键翻开、右键插旗、触屏/手写笔长按 420ms 插旗（鼠标不触发长按）、点已翻开数字格快速展开（邻旗数等于数字时翻开周围隐藏格）；**首击必安全**（首次翻开后才布雷，排除首击格及八邻）；翻开空白格 0 洪水扩散；右下角剩余雷数 = 雷数 − 旗数，计时 250ms 刷新 `mm:ss`。
  - **结算**：踩雷 → 先亮出全部雷（逐个 `.m-mine` 入场，16ms 错峰）、被点格 `.m-boom`、错插的旗 `.m-wrong`，**停留 1150ms 后**才弹「踩到雷了」遮罩（副标题带「旗标对 x / 错 y」，无旗时给再来一次提示），让玩家先看清旗插得对不对；`newGame` 须 `clearTimeout(overTimer)`。翻开全部非雷格 → 胜利、剩余雷自动插旗，遮罩「排雷成功！」并记录该难度最佳用时。存储 `localStorage['xz.mines.v1']` = `{level, best:{easy,med,hard}}`（最佳用时与上次难度；当前牌局开窗重开不保留，`newGame` 重置）。
  - **视觉**：蓝灰低饱和（与 2048/贪吃蛇同壳）——棋盘 `#d9dde7`、未翻格立体渐变 `#e1e7f2→#cfd7e6`、已翻格平底 `#f1f4f9`、柔和 iOS 数字色 `n1..n8`；旗子/地雷用纯 CSS 伪元素绘制（三角旗面 + 剧齿芒刺），无 emoji/外部图片。
  - **图标**：`os/icons/minesweeper.svg` 淡蓝渐变 squircle + 3×3 格子（左上小旗、中间地雷、右下绿色数字 2）。
  - **窗口缩放**：同 2048/贪吃蛇，`BASE_W=350, BASE_H=443`，`ResizeObserver` + `zoom`。
- **涂鸦板**（`os/doodle.js`，2026-12-15 加，走启动台懒加载，全局 `XZDoodle.open`）：`XZWM.open('doodle', '涂鸦板', html(), {klass:'app-doodle', width:440, height:560})`；自己布局 `.d-app`（复用 `.g-head/.g-brand/.g-btn` 外观）：标题 + 撤销/清空/保存 + 8 色色板 + 橡皮 + 3 档笔刷（3/6/12px）+ `<canvas class="d-canvas">`。**画布不靠 zoom 缩放**，而是填满 `.d-stage` 并随窗口拉伸（`ResizeObserver` 观察 stage；尺寸必须用 `stage.clientWidth/clientHeight`，用 `getBoundingClientRect` 会被窗口入场 transform 缩放算小——踩过）。改尺寸时把旧画按 CSS 像素 1:1 贴回、不拉伸，并清空撤销栈。
  - **绘制**：Pointer Events + `setPointerCapture` + `getCoalescedEvents`，圆头圆角、中点二次曲线平滑，空白起笔画圆点；`dpr = min(devicePixelRatio, 2)`；橡皮即白色粗笔（`max(14, size*2.4)`），色板点击自动切回画笔，`.erasing` 淡化色板。撤销栈存 canvas 快照最多 12 步（`d-undo` 空栈置灰）；清空也先入栈可撤销。
  - **存储与导出**：每次落笔后 250ms 防抖存 `localStorage['xz.doodle.v1']`（整张画布 PNG dataURL），开窗时异步 `Image` 按设备像素 1:1 画回；「保存」用 `<a download>` 导出 `涂鸦-YYYYMMDD-HHmm.png`，按钮短暂显示「已保存」。
  - **图标**：`os/icons/doodle.svg` 暖米色 squircle 底托 + 青色小波纹 + 珊瑚→暖橙→金渐变粗笔触与点缀圆点。
- **Photopea**（`os/photopea.js`，2026-12-15 加草稿，走启动台懒加载，全局 `XZPhotopea.open`）：`XZWM.open('photopea', 'Photopea', html(), {klass:'app-pp', width:1180, height:720})`；**官方在线编辑器 iframe 嵌入（非自托管）**——`iframe.p-frame` 的 `src` 固定为 `https://www.photopea.com/#%7B%7D`（**必须带 `#`**：官网现在先出营销落地页，URL 带 `#` 或 `=` 才直接 `addPP()` 进编辑器；不带 `#` 嵌进去只是一个落地页——踩过）。深色窗口外壳 `#1f1f22` 呼应编辑器底色；`.p-load` 占位（转圈 + Photopea + 提示 + 新标签打开兜底链接）盖在 iframe 上，`wire()` 里两个触发口撤占位：iframe `load` 后 300ms、或最多 5 秒兜底（**跨域 iframe 的 load 常晚于编辑器就绪，甚至 readyState 还停在 interactive，只靠 load 会一直卡占位**——踩过）。实测（2026-12-15 冷缓存）：点开前零请求零 iframe；点开后官方 16 个请求、传输约 2.33 MB（压缩）/ 解码约 5.34 MB（`pp` 2.59 MB + `ext` 1.44 MB + `DBS` 1.13 MB 为解码后），约 7 秒进入编辑器中文首页（`pp1797155105`），自动简体中文；窗口最大化后 iframe 随 `.win-body` 铺满。**默认最大化**（2026-12-15 二版，圣上反馈打开图片后左右工具栏被官方折叠/裁切）：`openPhotopea()` 创建后延时 220ms 程序点击 `.t-max` 走自带 `toggleMax`（**必须等入场 scale(.96→1) 动画结束再点**，否则 `getBoundingClientRect` 量到缩小后的 rect，点绿键还原会偏小成 1133×628——踩过）；最大化尺寸 = 桌面宽 × (Dock 顶 − 10)，再点绿键还原回 1180×720（受视口 `min(720, 100% − 80px)` 约束）。标题栏用 `opts.barHtml` 自定义：`.p-title` + `.p-ext`「新标签打开」（`window.open(HOME)`；按钮必须在 `pointerdown` 停冒泡，否则窗口拖拽的 `setPointerCapture` 吞掉 click）。实测 1366×768 视口最大化后 iframe 1364×576，左工具栏 `[0,38,480]`、右面板与顶部菜单完整可见，点击左侧工具 `.toolbtn.active` 正常切换，还原 1180×654。官方 API 文档写明 iframe 嵌入与 API 免费，免费版右侧/底部带官方广告与账户入口（不支持自托管、去广告需 Distributor 白标账号，圣上 2026-12-15 明确不买）。插件走官方站点，**不占本仓库体积、不改 `AungerOS`**；若官方日后加 `X-Frame-Options`/`frame-ancestors` 会直接嵌入失败，届时只能退回外链新标签。
  - **广告拦截插件会让编辑器只占左半边、右侧大片空白**（圣上 2026-12-15 遇到，已向 Photopea 上游确认属其反拦截策略/插件元素隐藏所致，与 embed 代码无关；Photopea issue #3409/#6154/#8082 均有记录）：编辑器整体宽度缩到约 46%，右侧留出（被拦截的）广告位空白；在同一浏览器关掉广告拦截或把 `photopea.com` 加白名单即恢复满宽；`.p-load` 占位里已加一行 `.p-warn` 提示。
  - **图标**：`os/icons/photopea.svg` 自绘——白底 squircle（192 画布 18–174、rx 38）+ 内嵌青绿渐变圆角方块 + 白色粗线螺旋「P」（圆头圆角，对应 Photopea 官方图标青绿螺旋造型，间距调到两圈不相粘）。
- **后加的五款小游戏**（2026-12-16 前后由另一路改动加入，走启动台懒加载，均登记在 `launchpad.js` 的 `APPS` / `openXxx()` 与 `dock.js` 的 `ITEMS`）：俄罗斯方块 `os/tetris.js`（`XZGameTetris`）、五子棋 `os/gomoku.js`（`XZGameGomoku`）、围住小猫 `os/catchcat.js`（`XZGameCatchCat`）、数独 `os/sudoku.js`（`XZGameSudoku`）、纸牌接龙 `os/solitaire.js`（`XZGameSolitaire`，规则/版面细节见文件头注释；52 张牌面以 SVG data URI 内嵌在文件末尾，约 300KB，只在点开纸牌时懒加载）。其中前四款手机端已各有一套触控重写版（见 §8），纸牌为桌面独有（手机端评估后暂不移植）。
- **推箱子（桌面版，2026-12-18 加，走启动台懒加载，`XZGameSokoban.open`）**：`os/sokoban.js`（16 关 `SOKO_LEVELS` 与 `SokoEngine` 直接搬自手机端同一份，保证关卡一致），`XZWM.open("sokoban", "推箱子", html(), {klass:"app-sokoban", width:464, height:648})`，画布 `.g-app` 基准 460×600、`ResizeObserver` 按 `win-body` 算 `zoom` 等比缩放（默认窗口 zoom≈1.004）。桌面交互：方向键 / WASD 走一步（`keydown` 绑在 `.g-app`）、鼠标点玩家上下左右相邻格走一步（点箱子格即朝它推，点远处只提示不改盘）、「撤销一步」「重开本关」、`<select class="sb-sel">` 下拉选 1~16 关（已过关加 ✓，选关即记进度）；顶部四枚胶囊 第 n 关 / 步数 / 推箱 / 剩 n 箱，过关遮罩「过关啦！/全部通关！」+ 下一关 / 再玩一次，末关从第 1 关重来。格径按关卡行列在 460×600 画布内算（30~64px，10 列关 40px、5 行小关 58px）。存档 `xz.sokoban.v1 = {lv, cleared, best:<关卡:最少步数>}`（桌面命名空间，与手机 `.ios.v1` 隔离）。**踩坑**：点「撤销一步」后按钮变灰失焦（`activeElement` 落到 body），绑在 `.g-app` 上的键盘监听收不到方向键——`updateTop()` 里撤销按钮变灰且正是焦点时把焦点交还画布。验收 CDP 鼠标+键盘 29/29、0 报错：启动台 21 应用含推箱子图标、L1 方向键一步过、L2 点箱子格一步过与点远处只提示、再玩一次/撤销、WASD、下拉选 L5(48 格)、刷新续档、392×520 缩小与 900×860 放大 zoom 适配（0.792 / 1.235）不溢出；另 `dock.js` 的 `ITEMS` 与 `launchpad.js` 的 `APPS`/`FLAGS`/`openXxx`/`openApp`/`launch` 五处同步登记，图标复用 `os/icons/sokoban.svg?v=20261218-1`；截图 `_sb_desk_*.png`（未入库）。
- **连连看（桌面版，2026-12-18 加，走启动台懒加载，`XZGameLianlian.open`）**：`os/lianlian.js`——`LLK_TILES`（12 种水果 emoji）、`llkSpec`、`LlkEngine`（`GAP=0.32`、`makeGrid/makeBoard/findPath/findPair/shuffleTiles`，环坐标 `(rows+2)×(cols+2)` 最外圈恒空可绕盘外、`route1` 判 0/1 拐点、`findPath` 从起点沿行列展开一层到 ≤2 拐点）直接搬自手机端同一份；桌面端设 `MAX_LV=8`（1~5 关 8×6/6 种→10×8/10 种，6~8 关 10×8 加码到 11~12 种）。`XZWM.open('lianlian', '连连看', html(), {klass:'app-lianlian', width:464, height:648})`，画布 `.g-app` 基准 460×600、`ResizeObserver` 按 `win-body` 算 `zoom` 等比缩放（默认 zoom≈1.004）。桌面交互：鼠标左键点两张相同图案，连线（`.llk-line` SVG polyline，0.15s 描线 + 0.18s 淡出）后 0.47s 内 `.pop` 消除，消一对刷新计数；右键（`contextmenu`）取消选中；同格再点取消；点到不同图案改选新牌；同种但被挡住两张同时 `.shake` 轻抖并提示「这两张连不上，换一条路试试」、保留原选中；工具条「提示」（闪烁一对可连 `.tip` 2.2s）「重排」（打乱剩余图案并保证至少一对可连）「重开本关」、右侧 `<select class="llk-sel">` 下拉选 1~8 关（已过关前加 ✓，选项文字按 `cleared` 重写）；顶栏三枚胶囊 第 n 关 / 剩余 n 对 / 已连 n 对，工具条下方独立 `.llk-meta` 行 左提示语（默认「点两张相同图案，拐弯 ≤2 次即可连掉」）右「共 n 对」；过关遮罩 `.llk-over`（盖 `.llk-board-wrap`）「过关！」副标「第 n 关 · 一共连了 N 对 · K 种图案」，末关 L8 为「全部通关！」+「，八关全部走完，可以从头再玩」、按钮「下一关」变「从头再玩」（回 L1）；无解自动重排。格径 `measure()` 按 `.llk-board-wrap`（438×472）实算 `floor(min(w/(cols+2GAP), h/(rows+2GAP)))` 夹 24~58px（L1 54、L5 44）。存档 `xz.lianlian.v1 = {lv, cleared}`（桌面命名空间，与手机 `.ios.v1` 隔离；`startLevel` 每次选关/重开即 `savedLv=lv` 并 `persist()`）。**踩坑**：① `.g-bar` 按钮会被长提示挤压折行→顶栏高矮变化、格径从 54 跳 56，加 `.llk-bar .g-btn { flex:none; white-space:nowrap }` 并把提示挪到独立 `.llk-meta` 行；② 下拉选项带 ✓ 后 `select` 变宽挤掉默认提示出现省略号，提示独立成行后不再受影响；③ 照搬手机端 `startLevel` 不落盘导致下拉换关后刷新回到旧关，桌面版改为 `startLevel` 里记进度并保存。验收 CDP 鼠标+右键 50/50、0 报错：启动台 22 应用含连连看图标、L1 48 格 6 种 24 对、提示亮 2 张→依次点中画蓝线→消掉（剩 46 张 / 23 对 / 已连 1）、同格取消 / 异种改选 / 右键取消 / 阻挡对抖动、重排保留 46 张同一多重集且布局变化、重开复位且提示回默认、打穿 L1 24 对过关（存 `{lv:2,cleared:1}`、选项 ✓ 第 1 关）、下一关 L2 56 格 7 种 28 对、下拉 L5 80 格 10 种 40 对（棋盘 353×442 在 438×472 内不溢出）、刷新续 L5、下拉 L8 80 格 12 种打穿 40 对「全部通关」存 `{lv:1,cleared:8}` 且 8 项全 ✓、「从头再玩」回 L1、392×520 缩小 zoom 0.792 与 900×860 放大 zoom 1.235 不溢出；`dock.js` 的 `ITEMS` 与 `launchpad.js` 的 `APPS`/`FLAGS`/`openLianlian`/`openApp`/`launch` 五处同步登记，图标复用 `os/icons/lianlian.svg?v=20261218-1`；截图 `_llk_desk_*.png`（未入库）。
- **黑白棋（桌面版，2026-12-18 加，走启动台懒加载，`XZGameOthello.open`）**：`os/othello.js`——`OthelloEngine`（`initial/fromStr/toStr/legalMoves/apply/count/terminal/evaluate/search/choose`，64 格数组 0 空/1 黑/2 白，位置权重表角 120 / 边 20 / C 位 -20 / X 位 -40，`choose` 排序后做 negamax + alpha-beta，简单 1 层贪心带随机、普通 3 层、困难 4 层）直接搬自手机端同一份。`XZWM.open('othello', '黑白棋', html(), {klass:'app-othello', width:464, height:648})`，画布 `.g-app` 基准 460×600、`ResizeObserver` 按 `win-body` 算 `zoom` 等比缩放（默认 zoom≈1.004）。桌面交互：你执黑先下、电脑执白（`scheduleAI` 按难度等 160/260/420ms 后应手）；点棋盘绿点 `.ot-dot` 落子，被夹白子播 `.ot-flip` 0.36s 翻面动画，点空格/非合法格提示「这里不能落子」；一方无着法自动跳过并提示，双方都无着法终局按子数判胜负，结算遮罩 `.ot-over` 盖棋盘区（你赢了！ / 电脑获胜 / 平局 + 再来一局），右上角行棋状态「轮到你（黑）/ 电脑思考中… / 对局结束」；「悔棋」一次回退整个来回（你的上一步 + AI 应手，历史只存内存，刷新后不可悔），首次落子前 / 电脑思考中 / 终局按钮置灰；「新对局」复位；难度分段「简单 / 普通 / 困难」（`.ot-diff`，默认普通）切换即落盘；顶部三枚胶囊黑子 / 白子 / 剩余空格；「怎么玩」规则卡 `.ot-help`（标题「怎么玩黑白棋」+ 4 条规则 + 落子前后示例条 `.ot-ex`，2 条 4 格条）首次进入自动弹出（`localStorage['xz.othello.seen']` 记已读），点 ×、遮罩或「知道了」关闭，之后随时点「怎么玩」重看。存档 `xz.othello.v1 = {d:64 字符棋盘, turn, diff, over}`（桌面命名空间，与手机 `.ios.v1` 隔离；`xz.othello.seen` 另存规则卡已读）。**踩坑**：① 与手机端同引擎，`draw()` 必须在 `nextTurn()` 之后调用，否则 AI 应手后不刷新合法落点；② 初版棋盘格在绿毡上对比度偏低，`.ot-c` 改 `rgba(255,255,255,0.035)` + 深色内描边 `inset 0 0 0 1px rgba(8,34,20,0.34)` 后格线清晰。验收 CDP 鼠标 37/37、0 报错：启动台 23 应用含黑白棋图标；首开自动弹规则卡（4 条规则 + 2 条 8 格示意条，在 460×600 内不滚动）、「知道了」关闭并写 seen、刷新不再弹、按钮重开、× 与点遮罩关闭；初始 64 格 4 合法点 2:2、点非法格不改盘并有提示；切「简单」后点绿点落子黑 4 白 1 翻面动画≥2、AI 应手后回到玩家且白子增加；悔棋回退整回合回 2:2 / 4 合法点 / 按钮置灰、再点无效；新对局复位且保留难度；刷新续档（盘面与难度保留、规则卡不重弹、悔棋历史清空）；打满一局到终局弹结算（标题三选一、副标题「黑 X : Y 白」与胶囊一致、存 `over:true`）、「再来一局」复位；392×520 缩小 zoom 0.792 与 900×860 放大 zoom 1.235 棋盘均不溢出；`dock.js` 的 `ITEMS` 与 `launchpad.js` 的 `APPS`/`FLAGS`/`openOthello`/`openApp`/`launch` 五处同步登记，图标复用 `os/icons/othello.svg?v=20261218-1`；截图 `_ot_desk_*.png`（未入库）。
- **消消乐（桌面版，2026-12-18 加，走启动台懒加载，`XZGameMatch3.open`）**：`os/match3.js`——规则与手机端一致：8×8 六色软糖（红圆 / 橙星 / 蓝菱 / 紫心 / 青滴 / 绿六边，颜色 + 形状双编码，SVG 内嵌 `GLYPH`），三连横竖即消、下落后连锁得分翻倍；步数制关卡，每关 24 步，第 1 关目标 480 分、每过一关 +180（`lv` 上限兜底 30+），达标立即过关，步数耗尽未达标即失败，无倒计时。`XZWM.open('match3', '消消乐', html(), {klass:'app-match3', width:464, height:648})`，`.g-app` 基准 460×600、`ResizeObserver` 按 `win-body` 算 `zoom` 等比缩放；格径 `--m3-cell` 由 JS 在 32~56px 内按可用区取整（8×8 方阵 `.m3-stage`）。桌面交互：鼠标点一格选中（`.sel` 放大描边）再点相邻格交换，或按住一格拖到相邻格松手交换（拖动触发的合成点击被忽略）；无效交换两格 `.shake` 并提示「这两个换不出三连」，盘面还原且不扣步数；有效交换扣 1 步、三连 `.pop` 弹出消除后下落补位（`.in`）。工具条「重排棋盘」（保留分数与步数，保证重排后无现成三连且至少一步可行）与「新游戏」（回第 1 关、清空本局分数）；顶部三枚胶囊 第 n 关 / 步数 / 得分，目标进度条 `.m3-prog-in` 达标转绿，提示行左提示语右「最佳」（本关历史最高分）；右侧「最佳」即 `best[lv]`。结算遮罩 `.m3-over` 只盖棋盘区：过关「过关！」（得分 · 目标 · 新纪录 + 下一关 / 再玩一次），失败「差一点…」（得分、还差 X 分 + 再来一次，下一关按钮隐藏）。存档 `xz.match3.v1 = {lv, best:{关号:最高分}}`（桌面命名空间，与手机 `.ios.v1` 隔离）；失败也会把本关得分写入 `best`（与手机端同逻辑，「最佳」是本关最高分、不区分是否过关）。验收 CDP 鼠标 35/35、0 报错：启动台 24 应用含消消乐；初始 64 格无现成三连且有解；点选 / 取消 / 改选；无效交换盘面还原且步数不变；有效交换扣 1 步并消除得分；拖动交换只扣 1 步；重排；新游戏；自动挑战 7 步得 510 分过关（存 `best[1]=510`）；下一关为第 2 关目标 660；刷新续第 2 关；把进度设到第 30 关（目标 5,700）耗尽 24 步失败，遮罩「差一点… 还差 4,400 分」且下一关隐藏；392×520（zoom 0.792）与 900×860（zoom 1.235）棋盘均不溢出；`dock.js` 的 `ITEMS` 与 `launchpad.js` 的 `APPS`/`FLAGS`/`openMatch3`/`openApp`/`launch` 五处同步登记，图标复用 `os/icons/match3.svg?v=20261218-1`；截图 `_m3_desk_*.png`（未入库）。
- **国际象棋（桌面版，2026-12-18 加，走启动台懒加载，`XZGameChess.open`）**：`os/chess.js`——`CH_PIECES`（Cburnett 经典矢量棋子，CC BY-SA 3.0）+ 加载时改写为渐变填充 / 灰蓝描边 + `CH_DEFS`（`#ch-gw` / `#ch-gb` 渐变与 `#ch-3d` feSpecularLighting 高光滤镜，实现微立体观感）与 `ChessEngine`（`start/clone/fen/key/legal/apply/inCheck/findKing/insufficient/think/evalWhite/perft`）整套直接搬自手机端同一份（perft 1~3 层 20 / 400 / 8902 自检一致）；三档难度 简单 1 层带随机 / 普通 2 层 / 困难 3 层 + 静态搜索。`XZWM.open('chess', '国际象棋', html(), {klass:'app-chess', width:464, height:648})`，`.g-app` 基准 460×600、`ResizeObserver` 按 `win-body` 算 `zoom` 等比缩放（默认 zoom≈1.004），棋盘格径 `--ch-cell` 由 JS 在 34~54px 内按可用区取整（默认 53px，棋盘 426px）。桌面交互与手机端一致：你执白先下、电脑执黑（`scheduleAI` 260ms 后应手）；鼠标点己方棋子选中（`.sel` 蓝框，`.mv` 圆点为空位落点、`.cap` 圆环为可吃敌子），再点目标落子；点同一子取消、点另一己方子改选、点非目标格或黑子取消；把鼠标悬停在圆点上会放大提示。上一步两格（易位含车）画蓝色虚线框 `.last::after`（不用黄色底）；被将军时王棋播 `.shake` 左右抖动 0.46s 不铺红光（`paint()` 以 `shakeSq` 保留抖动类，避免 `finish()` 重绘把类刷掉导致「将杀那一手王棋不抖」）；兵到底线弹 `.ch-promo` 四选（后 / 车 / 象 / 马，各带该棋子 SVG，「取消」不落子并清选中）；胜负判定 将杀 / 逼和 / 50 回合 / 三次重复 / 子力不足，结算遮罩 `.ch-over` 只盖棋盘（将杀！你赢了 / 被将杀了 / 和棋 / 逼和 + 第 n 回合 · 难度 + 「再来一局」「悔棋」）；顶栏状态胶囊 `.ch-status` 四态（绿点 轮到你走棋 / 橙点闪 AI 思考中… / 红底 将军！该你应将 / 灰蓝 结束结果）；工具条 难度分段 `.ch-diff` + 悔棋 + 新对局，悔棋整回合回退到上一次轮到白方（历史存内存、最多 240 步，刷新不可悔）。存档 `xz.chess.v1 = {d: 难度}`（桌面命名空间，与手机 `.ios.v1` 隔离，只记难度不存棋局）。**踩坑**：① `paint()` 全量重设 `className` 会把刚挂上的 `.shake` 刷掉，将杀走完 `finish()` 再 `paint()` 时王棋来不及抖——用 `shakeSq` 记住抖动格并在 `undo/newGame` 里 `clearShake()`；② 初测大窗断言误以为 `--ch-cell` 会随 zoom 变，实际 measure 在基准 460 布局下算出 53px，放大靠 `zoom` 整体缩放（426×1.235≈526px 渲染）。验收 CDP 鼠标 46/46、0 报错：启动台 25 应用含国际象棋；首开 64 格 32 子（各内联 SVG）默认普通难度、轮到你走棋、回合 1、悔棋置灰、布局格径 53 且不溢出；黑子不可选 / 选中 e2 亮 2 点 / 再点取消 / 点 d2 改选 / 点非目标清选；**把 `Math.random` 固定为 0 让 简单 AI 走法确定**后走学者将杀 1.e4 Na6 2.Qh5 Rb8 3.Bc4 Ra8 4.Qxf7#（先验证 AI 思考中状态与回合计时，4 回合将杀：31 子、遮罩 win、「第 4 回合 · 简单难度」、状态 你赢了、`.shake` 落在 e8(4)）；遮罩悔棋回退到 Qxf7 前、新对局复位；刷新难度续档（简单保留、切困难写 `{d:3}`）；再用确定性长局 26 步白方走法走到 c8 升变（其中第 19/21/23/24 步将到黑方均触发对应王格 `.shake`，共 4/4），c7-c8 弹升变四选（4 枚棋子图 + 后/车/象/马 + 牌在棋盘内），「取消」不落子，重选升后落 c8、AI 应手后回合计 27；392×520 zoom 0.792、900×860 zoom 1.235 棋盘均不溢出且工具条不折行；`dock.js` 的 `ITEMS` 与 `launchpad.js` 的 `APPS`/`FLAGS`/`openChess`/`openApp`/`launch` 五处同步登记，图标复用 `os/icons/chess.svg?v=20261218-1`；截图 `_ch_desk_*.png`（未入库）。
- **中国象棋（桌面版，2026-12-18 加，走启动台懒加载，`XZGameXiangqi.open`）**：`os/xiangqi.js`——`XQ_GLYPH`（红 帅仕相马车炮兵 / 黑 将士象马车炮卒）、`XQ_DIFF_NAME`、`XiangqiEngine`（`start/clone/fromText/key/isRed/sideOf/legal/apply/inCheck/findKing/think/evalRed/perft`；perft 1~3 层 44 / 1920 / 79666 自检一致；三档 AI 简单 1 层带随机 / 普通 2 层 / 困难 3 层 + 静态搜索，根节点全窗口求精确分）与 `xqBoardSvg()`（9×10 线稿：河界断线、九宫斜线、炮位/兵位十字花、楚河汉界）整套直接搬自手机端同一份。`XZWM.open('xiangqi', '中国象棋', html(), {klass:'app-xiangqi', width:464, height:648})`，`.g-app` 基准 460×600、`ResizeObserver` 按 `win-body` 算 `zoom` 等比缩放（默认 zoom≈1.004），棋盘格径 `--xq-cell` 由 JS 在 24~46px 内按可用区取整（默认 45px，棋盘 405×450）。桌面交互：你执红先下、电脑执黑（`scheduleAI` 260ms 后应手）；鼠标点己方棋子选中（`.sel` 蓝圈 + 棋子微抬），`.mv` 蓝点为空位落点、`.cap` 蓝环为可吃敌子；点同一子取消、点另一己方子改选、点其他格或黑子清选；上一步两格画蓝色虚线框 `.last`；被将军时将/帅播 `.shake` 左右抖动 0.46s 不铺红光；将死或困毙（无子可走）均判走子方负，另有 60 回合无吃子与三次重复判和，结算遮罩 `.xq-over` 只盖棋盘（将死！你赢了／困毙！你赢了／被将死了／被困毙了／和棋 + 第 n 回合 · x难度，主按钮「再来一局」红渐变）；顶栏状态胶囊 `.xq-status` 四态（绿点 轮到你走棋 / 橙点闪 AI 思考中… / 红底 将军！该你应将 / 深棕 结束结果）；工具条 难度分段 `.xq-diff` + 悔棋 + 新对局（红方主色），悔棋整回合回退到上一次轮到红方（历史仅内存、最多 240 步），暖木主题（窗口底 `#f3ebdb`、棋盘径向暖木渐变、楷体象牙圆子）。存档 `xz.xiangqi.v1 = {d: 难度}`（桌面命名空间，与手机 `.ios.v1` 隔离，只记难度不存棋局）。**踩坑**：① `paint()` 全量重设 `className` 会把 `.shake` 刷掉，将死那一手 `finish()` 再 `paint()` 时将帅来不及抖——同国际象棋用 `shakeSq` 记住抖动格，`undo/newGame` 里 `clearShake()`；② 手机端 `.xq-pt.cap::after` 的 `inset:7%` 环（86%）整圈被 `.xq-pc`（z-index 2、宽 88%）盖住看不见，桌面改 `inset:1%`；③ 遮罩带 `win` 类时通用 `.g-over.win .g-again` 把主按钮刷成灰色，用 `.xq-over.win .g-again`（连同 lose/draw）更具体规则改回红渐变。验收 CDP 鼠标 36/36、0 报错：启动台 26 应用含中国象棋图标；首开 90 点 32 子（16 红 / 16 黑，楷体字形），`.xq-lines` 含「楚 河」「汉 界」，默认普通难度、轮到你走棋、回合 1、悔棋置灰，格径 45、棋盘 407×452 在 wrap 内、无溢出；黑卒不可选 / 选红兵 54 亮 1 点 / 再点取消 / 改选红车 81 亮 2 点 / 改选红炮 64 亮 11 点 + 1 个可吃环（黑马 1 号格）/ 点黑车 0 清选；切「简单」写 `{d:1}`；**固定 `Math.random=0` 后简单 AI 应手确定**：兵 54→45 后 AI 炮 19→82 吃红马（31 子），悔棋整回合回退、新对局复位；走确定性 4 步将杀 炮 64→28（AI 19→82 吃马）→ 28→31 吃卒（AI 25→88 吃马）→ 炮 70→25（AI 82→84 吃仕）→ 25→22 将死（28 子：红 13 / 黑 15，遮罩 win「将死！你赢了 / 第 4 回合 · 简单难度」，状态 你赢了，黑将 4 号格 `.shake`）；遮罩里悔棋回到炮 25 前、重走再杀、再来一局复位；刷新续 `{d:3}`；392×520 zoom 0.792 与 900×860 zoom 1.235 棋盘不溢出、工具条不折行；`dock.js` 的 `ITEMS` 与 `launchpad.js` 的 `APPS`/`FLAGS`/`openXiangqi`/`openApp`/`launch` 五处同步登记，图标复用 `os/icons/xiangqi.svg?v=20261218-1`；截图 `_xq_desk_*.png`（未入库）。
- **召唤神龙（桌面版，2026-12-22 加，与手机端同日上线，走启动台懒加载，`XZGameZhsl.open`）**：`os/zhsl.js` 只是一层窗口外壳，生物/规则/骨骼动画全部复用手机端同一份 `ios/zhsl/` 原版 Cocos 工程（约 5.4MB，**零重画**）——`XZWM.open('zhsl', '召唤神龙', html(), {klass:'app-zhsl', width:464, height:648})`，`.g-app` 460×600（padding 10/14/12，海域渐变 `#63c6e8→#4fb5dc`），顶栏 `.zl-head` 品牌 + 状态胶囊 `.zl-status`（选难度·点开始 / 按住鼠标拖动游动），中间 `.zl-stage`（432×494）内 `<iframe class="zl-frame">` 默认隐藏、点开始才 `display:block` 并置 `src=ios/zhsl/index.html?inv=<1-9>&diff=<档>&_t=<时间戳>`；`.zl-ready` 开始卡（与手机同款：4 档难度 `.zl-diffbtn` 简单/普通/地狱/无敌 + 当前档说明 `.zl-note` + 起手等级区 `.zl-lvbox`（三档普通 `hidden`、固定 inv=1；仅无敌档展开 `.zl-lvcap` + 9 枚起手 `.zl-lvbtn` 1蝌蚪…9蛟龙）+ `.zl-start` 开始游戏）；底栏 `.zl-new` 重新开始（默认 `disabled`，运行态才可用、重载 iframe 沿用同档）、`.zl-back` 返回设置（运行态出现，置 `about:blank` 停跑回开始卡换档）、`.zl-hint` 提示。桌面交互要点：**Cocos 桌面端（`cc.sys.isMobile=false` 且 `"mouse" in capabilities`）会把 mousedown/mousemove/mouseup 走 `handleTouchesBegin/Move/End` 派发成单指触摸，所以原版 `rocker` 摇杆直接认鼠标按住拖动**（CDP 实测按下拖动玩家从 [0,0] 游到 [462,300]，`OffPos≈(0.815,0.580)`），无需额外键盘映射；`window.prompt` 覆盖 / 难度倍率 / 触控能力兜底 / XHR 去上报全在 `ios/zhsl/index.html`，两端共享。存档 `xz.zhsl.v1 = {startLv, diff}`（桌面命名空间，与手机 `.ios.v1` 隔离），按钮 `.on`/按钮态由 `paint()` 按存档统一刷新，关窗重开恢复上次难度与起手；窗口从 DOM 移除时 iframe 自然卸载停跑。样式 `os/miniapps.css` 末尾 `.window.app-zhsl` 段（前缀 `zl-`）。**验收** `_zhsl_desktop_test.mjs`（CDP 9337 桌面 UA 1440×900 真实鼠标）**20/20、0 JS 错**：启动台 27 应用含召唤神龙（图标 `zhsl.png` naturalWidth 192）；开窗标题「召唤神龙」、4 难度 + 档位说明、默认普通档隐藏等级区（普通+1 蝌蚪）、卡片在舞台内不裁切且无溢出（此为 2026-12-22 首版验收；模式区分二次改见下）。**模式区分（2026-12-22 二次改）**：原版只有 `prompt("输入无敌级别")` → `playerNode.typeID = level`（1~9 起手），并无锁血/无敌逻辑；此前第四档「无敌」与三档普通共用 1~9 起手等级 → 普通选 9 也近乎无敌、第四档名不副实。现 **简单/普通/地狱 = 正规玩法（固定 1 蝌蚪开局，`.zl-lvbox` 隐藏，launch 强制 `inv=1`、不锁血）；无敌 = 原版作弊入口（`window.__ZHI = diff==='god'` 锁血不会被吃：`assets/main/index.3786c.js` playerJS 唯一死亡判定改为 `playerNode.typeID < i && !window.__ZHI && JudgeSmallFish()`；并独占 1~9 起手等级 + god 倍率）**。`.zl-note` 档位说明：简单「游速 ↑12% · 敌鱼减速 ↓18% · 鱼群 ↓28% · 固定 1 蝌蚪开局」、普通「原版节奏 1:1 · 固定 1 蝌蚪开局」、地狱「游速 ↓6% · 敌鱼加速 ↑22% · 鱼群 ↑30% · 固定 1 蝌蚪开局」、无敌「不会被任何鱼吃掉 · 自选起手等级（原版无敌级别）」；无敌档等级区副标题「选几就从几级开局（1 蝌蚪 ~ 9 蛟龙）」。存档 `xz.zhsl.v1 = {startLv, diff}`，`startLv` 仅无敌档生效（旧档 normal+lv9 自动忽略）。**验收 `_zhsl_mode_test.mjs`（CDP 9337）38/38、0 JS 错**：手机 393×852 + 桌面 1280×800 各测——默认普通隐藏等级区、简单/地狱/普通三档均隐藏且强制 `inv=1`、无敌才展开 9 级、无敌选 9 启动 `inv=9&diff=god` 且 iframe 内 `__ZHI=true`、模拟撞 9 级大鱼时 `__ZHI=true` 不触发 `JudgeSmallFish` 而置 false 即触发（真锁血）、普通档会被吃且倍率全 1；手机 320×568 / 375×667 / 390×844 两态卡片均在舞台内不溢出。**窗口缩放（2026-12-22 三次改）**：此前 `.window.app-zhsl .g-app` 固定 460×600 且 `wire()` 未做缩放适配 → 拖边角 / 最大化时画面不跟窗口放大缩小。现与黑白棋/中国象棋/推箱子/连连看/消消乐同一写法：`.win-body` 挂 ResizeObserver，`s=Math.min(w/460, h/600)` 取三位小数写 `app.style.zoom`（默认 1.004；1280×800 最大化按可用高度 1.015；拖成 574×688 → 1.072）；zoom 不破坏 iframe 内鼠标→Cocos 指针映射（最大化下拖拽玩家 (0,0)→(502,347)）。验收 `_zhsl_zoom_test.mjs` 20/20、0 JS 错。桌面端戳（召唤神龙上线当时）：`miniapps.css 20261222-2`、`launchpad.js V 20261222-4`、`os/zhsl.js?v=20261222-4`、`dock.js 20261222-1`、`offline-list.js?v=20261222-9`（清单 v `20261222-8fbc37`）；2026-12-22 晚加入直升飞机后统一为 `miniapps.css 20261222-3`、`launchpad.js V 20261222-5`（`os/zhsl.js?v=20261222-5`）、`offline-list.js?v=20261222-9`（两端同步，清单 v `20261222-2f05b6`）。
- **系统设置**（`os/settings.js`，2026-12-15 加，走启动台/菜单栏懒加载，全局 `XZSettings.open(tab)`）：`XZWM.open('settings', '系统设置', html(), {klass:'app-settings', width:760, height:560})`；左栏五项导航（外观 / 桌面与程序坞 / 桌面小组件 / Safari / 关于）+ 右栏面板，`open(tab)` 可指定初始页（`'look' | 'desk' | 'widgets' | 'safari' | 'about'`）。Safari 导航图标复用 `os/icons/safari.png`（`.s-nic-img` 24px），其余用内联 SVG + `.s-nic` 色块。管五组设置：壁纸 7 款（**澄蓝 aunger**（2026-12-18 新增并设为默认，`os/media/wallpaper-desktop-aunger.webp`）：与主屏图标同风格的清透蓝青渐变电脑壁纸，程序化生成（`_icon_work/wall3/gen.py` 的 `w6`，2688×1536 WebP 约 26KB）——**上浅下深**：左上浅天蓝 `#cfe9ff` → 中段清蓝 `#4dabf4` → 右下深青 `#148698`（斜向 `t=0.36u+0.64v`，右上落在中调蓝给小组件垫底），加右上/右下两处极轻光感，**无噪点、无玻璃弧、不叠白云**，清晰不花哨；当日迭代：初版 3D 方块/泡泡被嫌「杂、脏」→ 浅底玻璃弧 A 版被嫌「锁屏灰脏、桌面太白」→ 饱和蓝绿渐变 w5 被嫌「上面重下面轻」（旧款好壁纸都是上浅下深）→ 现版 w6（翻成上浅下深，绿收成深青，仍是图标那套蓝青色系）；锁屏与桌面均不套中性黑灰蒙层：澄蓝与首访无 `data-wall`（`html[data-wall="aunger"], html:not([data-wall])`）时 `--wall-scrim` 只留极轻白/淡青，`--wall-lock-scrim` 单独用蓝调压边 `rgba(8,40,108,.52→.42→.26→.18→.32)`（浅顶压深托白字，中间轻压，实测白字对比度 3.6–4.9；原先沿用中性灰 `.18→.38` 导致浅壁纸锁屏发灰发脏），其余壁纸仍用默认深色 `--wall-lock-scrim`；流光=原图，晨曦/极光/深海/薄荷/雾白为纯 CSS 渐变）+ **自定义本地壁纸**（见下）、外观深浅（深色 / 浅色：浅色只把菜单栏/程序坞/启动台/菜单面板换成浅色玻璃，窗口本就浅色）、桌面与程序坞（菜单栏时钟显示秒、程序坞自动隐藏）、**程序坞图标显隐**（见下）、**桌面小组件**（四张卡片开关与位置复位，见下）、Safari 浏览器（**关闭默认站点**，见下）；另有恢复默认。存储在 `localStorage['xz.settings.v1']`（`{wall, theme, seconds, dockAuto, fxBlank, dock}`），**刷新/关浏览器保留，清站点数据或换设备恢复默认**；`dock` 为 `null` 或缺失表示默认 10 个，存的是显示的图标 id 数组（按 `os/dock.js` 的 `ITEMS` 顺序整理）。生效方式：设置写入 `html[data-wall|data-theme|data-seconds|data-dock-auto|data-fx-blank]`，CSS 选择器响应；`desktop.html` 头部在首帧前有一小段内联脚本读 localStorage 写 `data-*`，避免刷新闪默认值；时钟内联脚本监听 `document` 的 `xz-settings` 事件切换 1s/15s 定时。壁纸变量（`--wall-fin/dawn/aurora/ocean/mint/fog`、`--wall-scrim`、`--wall-lock-scrim`）定义在 `os/os.css` 的 `:root`，`html[data-wall=…]` 换 `--wall`，设置面板缩略图复用同一组变量；锁屏靠 `--wall-lock-scrim` 保证白字可读（其余六款为中性深色，澄蓝为蓝调压边，见上）。程序坞自动隐藏（`html[data-dock-auto="1"]`）：Dock 改为 `bottom:0` + 额外下内边距 + 上圆角贴底，平时 `translate(-50%, calc(100% - 8px))` 只留一条玻璃边，`:hover/:focus-within` 滑出；**下移量不能超过底部间隙**，否则滑出后鼠标落在 Dock 下方导致反复收回——踩过。**类名坑**：设置面板的类统一 `s-` 前缀，但贪吃蛇已占用 `.s-seg`（蛇身绝对定位 20×20），分段控件改成 `.s-mode`，否则按钮会被拉到窗口左上角压住标题栏——踩过。**深色外观（2026-12-25，P1 桌面端首批）**：整窗跟随 `html[data-theme="dark"]`，覆盖规则集中在 `os/miniapps.css` 末尾「P1 · 桌面端深色外观 §1 系统设置」段（`html[data-theme="dark"] .window.app-settings …` 与 `.s-*` 全量，共约 60 条）：顶栏沿用 os.css P0 的 `--os-win-bar` / `--os-win-bar-ink`（`.window.app-settings .win-bar` 浅色规则特异性高过 P0，须显式覆盖）、窗体 `#1b1925→#14121c` 渐变、卡片 `rgba(255,255,255,.055)`、文字 `--i` 同族的 `#ecebf2/#8d94a8`、开关开启色 `#7b97d2`、程序坞关态图标 `grayscale(1) invert(1)` 提亮、浅色提示胶囊反色；壁纸缩略图与 `.s-nic` 彩色图标保留原色。浅色外观不命中，原样式一字未动。验收 `_tmp_research/pw_settings_dark.js`（8788，深/浅各 6 页截图 `shots/sd_dark_*.png`、`sd_light_look.png`，0 报错 0 4xx）；戳 `miniapps.css 20261225-33`、`offline-list.js?v=20261225-34`（清单 v `20261225-1203db`，329 项）。**P1 §2 访达 + Safari（同日）**：两窗顶栏内有自定义控件，此前被 os.css P0 排除；深色规则统一放 `os/appstyles.css` 末尾「P1 · 桌面端深色外观 §2」段，先在两窗作用域重定义 `--os-ink*` / `--os-line` 让文字类规则自动跟随，再覆盖：窗底 `#17161f`、顶栏沿用 `--os-win-bar`、顶栏 svg 控件图标 `invert(1) brightness(1.15)` 提亮、访达侧栏/斑马纹/表头/路径栏/状态栏/搜索框及 `.docview` 纸张（`#1d1c27` 底 `#e8e6f0` 字、高亮/代码块/外链按钮相应压暗）、Safari 标签栏 `#12111a`、激活标签 `rgba(255,255,255,.16)`、地址栏深色聚焦环、空白新标签页 `#16151f`、iframe 承载底 `#12131b`；**内嵌第三方网页与案例集内容、`.fl-row` 里的彩色图标保持原样**。戳 `appstyles.css 20261225-35`、`offline-list.js?v=20261225-36`（清单 v `20261225-a371f7`，329 项）。验收 `_tmp_research/pw_finder_safari_dark.js`：访达列表/搜索/图标视图/文档阅读（下载合辑 ▸ 下载网络 ▸ drv 行）、Safari 三固定标签 + 空白新标签页深色截图 `shots/fs_dark_*.png`，浅色回归 `fs_light_finder.png` / `fs_light_web.png` 原值不变，0 报错 0 4xx。 **P1 §3 通讯录 / 时钟 / 便签弹层（同日）**：通讯录窗壳、名单、顶栏胶囊压深，右侧暗色名片由 `#4b4a4d` 收到 `#2c2b36`、头像与图标保持原样；时钟整窗深色（顶栏 `--os-win-bar`、窗体 `#1b1a24`、分段控件/按钮/输入框/城市候选列表/计时圆环轨道），奶油白表盘保留；便签五色彩纸保持原样，只压暗 ⋯ 菜单与「关于便签」弹层；计算器本就黑底不设规则。规则在 `os/appstyles.css` 末尾（通讯录）与 `os/miniapps.css` 末尾（时钟/便签弹层）；戳 `appstyles.css`、`miniapps.css` 均 `20261225-39`、`offline-list.js?v=20261225-40`（清单 v `20261225-eed4c7`，329 项）；验收 `_tmp_research/pw_batch3_dark.js`（深/浅截图 `shots/b3_dark_*.png`、`b3_light_*.png`，0 报错 0 4xx）。
- **直升飞机（桌面版，2026-12-22 加，走启动台懒加载，`XZGameHeli.open`）**：`os/heli.js` 改编自手机端 `ios/apps.js initHeli`（原版 `iweb/game-new/yx/zsfj`），纯 Canvas 绘制零外部资源；`XZWM.open('heli', '直升飞机', html(), {klass:'app-heli', width:464, height:648})`，`.g-app` 460×600（padding 12/16），`ResizeObserver` 按 `win-body` 写 `zoom`（默认 1.004、1280×800 最大化 1.015，与黑白棋等同款），画布随可用区自适应：宽 `min(wrap宽, floor(wrap高/1.42))`、高 = 宽×1.42（默认 298×424 居中），dpr 含 zoom 封顶 2。布局自上而下：`.hl-head` 品牌 + 得分/最高 `.g-score` → `.hl-bar` 暂停/重新开始 + 提示（**放顶部，避开默认窗口底边被 Dock 遮挡**，与贪吃蛇等一致）→ `.hl-top` 难度分段 `.hl-segb`（简单/普通/困难，默认简单）+ `.hl-diffhint` → `.hl-level` 关卡行（第 n / 10 关 + `.hl-level-fill` 进度 + 再躲 n 根过关）→ `.hl-wrap > .hl-stage`（圆角 15px 内 canvas + `.hl-lvup` 过关浮层 + `.g-over.hl-over` 坠机遮罩 + `.g-over.hl-win` 通关遮罩 + `.hl-ready` 开场提示）。玩法/数值逐行沿用手机端：每躲 5 根岩石过一关、GOAL_LV=10，完成第 10 关通关后可「继续挑战」进无尽（关卡继续往上叠、不再弹通关）；三档 DIFFS 与 `getParams` 关卡阶梯加难（spdCap/amp/wall/rockGap/rockH/fall 封顶）原样；上下岩壁摆动、三航道岩石柱、飞机物理 planeV/boost/planeAngle、计分 `floor(tick/90)`、碰撞阈值全同。桌面输入：canvas `mousedown`（button 0）按住上升、`window mouseup` 松开下落、`stage dblclick` 加速 160ms；**新增键盘 空格/↑/W 按住上升**（`app` 元素 keydown/keyup，焦点在 `.hl-app` 时生效，按钮上的空格仍交按钮）；`mouseup`/`blur` 清 holding；`visibilitychange` 切后台自动暂停；`loop()` 发现 `!el.isConnected` 立即停跑；切难度重开一局停 ready（顺手补隐藏 winEl/lvupEl）。存档 `xz.heli.v1 = {best, d, maxLv, cleared}`（桌面命名空间，与手机 `xz.heli.ios.v1` 隔离）。验收钩子：URL 带 `?hltest=1` 时暴露 `window.__hlTest = el.__hlTest = {info, pass(n), crash}`（正常访问无）。样式 `os/miniapps.css` 末尾 `.window.app-heli` 段（前缀 `hl-`）。**验收 `_heli_desktop_test.mjs`（CDP 9337 1280×800 真实鼠标+键盘）42/42、0 JS 错**：启动台 28 应用含直升飞机（图标 `heli.svg` naturalWidth 192）、点击开窗标题「直升飞机」、zoom 1.004、画布 298×424 高宽比 1.42 居中不溢出；切普通/困难/简单存档 d=2/3/1；开始后得分>0、鼠标按住 holding=true 且机头上扬（planeV<0）、松开 holding=false 后不管会坠机（遮罩文案 `第 1 关 · 得分 N · 最高 N`、best 写档）、再飞一次重开、暂停冻结/继续、焦点在窗内时空格按住/松开 holding 切换；钩子 pass(5)→第 2 关 + 过关浮层 1s 后隐藏、pass(45)→state=win +「恭喜飞越全部 10 关…」+ cleared/maxLv=10 写档、继续挑战→无尽第 11 关不再弹通关、无尽坠机文案「无尽第 11 关」、重新开始回第 1 关；最大化 zoom 1.015、还原 1.004；关窗移除、重开读档（难度/最高分/回 ready）。桌面端戳：`miniapps.css 20261222-3`、`launchpad.js V 20261222-5`（`os/heli.js?v=20261222-5`、`os/zhsl.js?v=20261222-5`）、`dock.js 20261222-2`、`offline-list.js?v=20261222-9`（两端同步，清单 v `20261222-2f05b6`，311 项含 `os/heli.js?v=20261222-5`）。**踩坑**：首版提交漏升 `desktop.html` 的 `dock.js?v=20261222-1` → 线上 CF 边缘旧缓存仍回无 heli 的 dock.js（Dock 不显示直升飞机），随后补升 `dock.js?v=20261222-2` + 清单 -8 修复。。截图 `_heli_desktop_{ready,run,over,win,max}.png`（未入库）。
- **飞机大战（桌面版，2026-12-22 加，走启动台懒加载，`XZGamePlane.open`）**：`os/plane.js` 改编自手机端 `ios/apps.js initPlane`（原版 `iweb/game-new/yx/zsdd`），纯 Canvas 绘制零外部资源；`XZWM.open('plane', '飞机大战', html(), {klass:'app-plane', width:464, height:648})`，`.g-app` 460×600，`ResizeObserver` 按 `win-body` 写 `zoom`（默认 1.004、1280×800 最大化 1.015，与黑白棋同款），画布随可用区自适应：宽 `min(wrap宽, floor(wrap高/1.5))`、高 = 宽×1.5（默认 282×424 居中），dpr 含 zoom 封顶 2。布局自上而下：`.pl-head` 品牌 + 得分/最高 → `.pl-bar` 暂停/重新开始 + 提示（放顶部避开默认窗口底边被 Dock 遮挡）→ `.pl-top` 难度分段 `.pl-segb`（简单/普通/困难，默认简单）+ 提示 → `.pl-level` 关卡行（第 n / 10 关 + `.pl-level-fill` + 再击落 n 架过关）→ `.pl-wrap > .pl-stage`（圆角 15px 夜空底 canvas + `.pl-lvup` 过关浮层 + `.g-over.pl-over` 坠机遮罩 + `.g-over.pl-win` 通关遮罩 + `.pl-ready` 开场提示）。玩法/数值逐行沿用手机端：每击落 8 架敌机过一关、GOAL_LV=10，通关后可「继续挑战」进无尽（第 11 关起不再弹通关）；三档 DIFFS（fall/spawnGap/fireGap/hpMul）与 getParams 关卡阶梯加难原样；敌机小/中/大 ETYPES、子弹 0.42/ms、玩家碰撞宽容框 11×10×0.36、爆炸粒子、夜空渐变 + 40 颗星、三种敌机与银蓝战机绘制全同。桌面输入：canvas `mousedown`（button 0）按住拖动（相对位移 `dragOffX/Y`，window mousemove/mouseup）；**新增键盘 方向键 / WASD 移动**（app keydown/keyup，0.34 px/ms，与拖动同样限位、方向键 preventDefault 防临时焦点乱跳）；`blur` 清按键、`visibilitychange` 切后台自动暂停；`loop()` 发现 `!el.isConnected` 立即停跑；切难度重开一局停 ready。存档 `xz.plane.v1 = {best, d, maxLv, cleared}`（桌面命名空间，与手机 `xz.plane.ios.v1` 隔离，存档损坏读取 try/catch 回默认）。验收钩子：URL 带 `?pltest=1` 时暴露 `window.__plTest = el.__plTest = {info, kill(n), crash, spawn(type), move(x,y)}`（正常访问无）。样式 `os/miniapps.css` 末尾 `.window.app-plane` 段（前缀 `pl-`；遮罩卡片白底 → 标题 `#1e3a5f`、通关标题 `#d98a0b`）。**验收 `_plane_desktop_test.mjs`（CDP 9337 1280×800 真实鼠标+键盘）42/42、0 JS 错**：启动台 29 应用含飞机大战（图标 `plane.svg` naturalWidth 192）、点击开窗标题「飞机大战」、zoom 1.004、画布 282×424 高宽比 1.5 居中不溢出、开场提示「拖动飞机躲避敌机」；切普通/困难/简单存档 d=2/3/1；开始后自动双发出弹且敌机生成；鼠标按住拖动位移 (+48,-70) 精确跟随；方向键 ← 左移、D 右移；暂停冻结/继续；钩子 kill(8)→第 2 关 + 过关浮层 1s 后隐藏、kill(72)→第 10 关完成通关（通关文案「全部 10 关」、cleared/maxLv=10 写档）、继续挑战→无尽、kill(8)→第 11 关不再弹通关、crash→「无尽第 11 关」坠机文案、再战一次回第 1 关；真实 spawn small 撞机→坠机结算「第 1 关 · 得分 … · 最高 …」+ best 写档、重新开始回第 1 关；最大化 zoom 1.015 且画布重算 284×426、还原 1.004；关窗移除、重开读档（难度/最高分/回 ready）。桌面端戳：`miniapps.css 20261222-4`、`launchpad.js V 20261222-7`（`os/plane.js?v=20261222-7`、`os/zhsl.js?v=20261222-7`、`os/heli.js?v=20261222-7`）、`dock.js 20261222-3`、`offline-list.js?v=20261222-11`（两端同步，清单 v `20261222-1a09ca`，312 项含 `os/plane.js?v=20261222-7`）。**升位踩坑**：`plane.js` 首版用 `?v=20261222-6`，推送后部署交接期正式 URL 被 1080B 首页壳（软 404）按下 7 天边缘缓存占住（`cf-cache-status: HIT`、`Age 447`）→ 把 `launchpad V` 升 -7（全部懒加载脚本改走 `-7` 新 URL）、`offline-list.js?v=` 升 -11 规避；教训同 §12 直升飞机——推送后先用 `&probe=<ts>` 探源站，正式 URL 只在 probe 确认源站已是新哈希后再访问。截图 `_plane_desktop_{ready,run,over,win,max}.png`（未入库）。
- **跳一跳（桌面版，2026-12-22 加，走启动台懒加载，`XZGameTyt.open`）**：`os/tyt.js` 改编自手机端 `ios/apps.js initTyt`（原版 `iweb/game-new/yx/tyt`），纯 Canvas 绘制零外部资源；`XZWM.open('tyt', '跳一跳', html(), {klass:'app-tyt', width:464, height:648})`，`.g-app` 460×600、类前缀 `ty-`，样式 `os/miniapps.css` 的 `.window.app-tyt` 段。玩法/手感/数值与手机端一致（三档难度 简单/普通/困难 + 关卡每关温和加难；每成功跳 6 次过一关共 10 关、通关遮罩「通关啦！」→ 继续挑战进无尽，无尽首跳才把第 10 关进位到第 11 关、连击不重置；完美中心连击 +2/+4/…封顶 +10、落点偏差 0.35hw 落上 +1 断连、跳过头掉落；方块/棋子双弹簧 Q 弹变形：蓄力压扁、松手拉伸过冲、落地回弹，粒子与浮字同手机端）。桌面输入：**鼠标按住画布任意位置蓄力、松开起跳**，空格键按住/松开同效（app 上 keydown/keyup 拦 Space，焦点在按钮上也不会误触发点击）；舞台按 wrap 可用区算 1.5 高宽比（282×424，S=W/393），窗口缩放走 460×600 基准 zoom；底部蓄力条绿→红；暂停/继续、重新开始（运行中点击先收敛最高分）、切难度回 ready 同手机端；`visibilitychange` 与关窗（`!el.isConnected`）自动停跑；存档 `xz.tyt.v1 = {best, d, maxLv, cleared}`（与手机 `xz.tyt.ios.v1` 隔离）。验收 `?tytest=1` 暴露 `window.__tyTest`（info/aim/recenter/setPower/jump/autoJump/crash）：`_tyt_desktop_test.mjs` **53/53、0 JS 错**（连跑 3 次稳定）——启动台 30 应用（28 站内）含「跳一跳」图标 192 加载；窗口 464×648 / zoom 1.004 / 舞台 282×424 居中不溢出；初始 ready、默认简单、S=0.715=W/393、两块在画布内；三档切换 hw 递减（46→44）且落盘；真实鼠标按住蓄力（power 增长、pq≈0.07、bz≈0.03）→ 松手起跳 pq 过冲到负值 → 压到 6px 必跳短掉落结算文案；空格按住/松开同效（同样掉落）；6 连完美 2/6/12/20/30/40 过第 2 关 + 浮层 + maxLv=2 落盘；偏差 0.35hw 落上 +1 断连；2.2hw 过头掉落；60 跳通关（580 分、cleared、maxLv=10、100%）→ 继续挑战进无尽 → 首跳第 11 关（连击延续 +10 → 590）；暂停冻结/继续/运行中重新开始清零、crash 结算 best=590 落盘；最大化 zoom 跟随、舞台不溢出、还原回 1.004；关窗移除、重开读档（best 590 / maxLv 11 / cleared）恢复 ready；桌面键含 best/d/maxLv/cleared。桌面端戳：`miniapps.css 20261222-5`、`launchpad.js V 20261222-8`（`os/tyt.js?v=20261222-8` 等懒加载统一 -8）、`dock.js 20261222-4`、`offline-list.js?v=20261222-13`（两端同步，清单 v `20261222-61d860`，314 项含 `os/tyt.js?v=20261222-8`、games 包 49）。截图 `_tyt_desktop_{ready,charge,over,run,win,max}.png`（未入库）。
- **合成大西瓜（桌面版，2026-12-22 加，走启动台懒加载，`XZGameDxg.open`）**：`os/dxg.js` 改编自手机端 `ios/apps.js initDxg`（原版 `iweb/game-new/yx/wddxg` 正常模式，纯 Canvas 2D 矢量重绘零外部资源）；`XZWM.open('dxg', '合成大西瓜', html(), {klass:'app-dxg', width:464, height:648})`，`.g-app` 460×600、类前缀 `dg-`（`dg-app/dg-head/dg-top/dg-wrap/dg-stage/dg-ready/dg-over`），样式 `os/miniapps.css` 的 `.window.app-dxg` 段。玩法/物理/数值与手机端一致：10 级水果 葡萄→樱桃→橘子→柠檬→猕猴桃→西红柿→桃子→菠萝→椰子→西瓜（半径取原版 52/80/108/119/153/183/193/258/308/308 的一半 ×kR）；同级相碰合成下一级、得分=合成结果等级（樱桃 1 … 西瓜 9），两西瓜相碰合成大西瓜 +110 分并播奖励动画/彩带（1.12s）；开局前 6 颗按原版 startFruits [0,0,1,2,2,3]、之后随机 0..4，点「下一颗」可换；圆形刚体物理（重力 2500 + 弹/摩 + 墙 + 3 子步 × 3 迭代），堆顶（已落罐）越过警戒线 20 原版像素累计 0.9s 判负（危险时警戒线闪烁、右上提示变红）。桌面布局：顶栏「暂停 / 重新开始 / 下一颗预览（刷新名称）/ 提示」，舞台在 `.dg-wrap` 按可用区取 1.5 高宽比（实测约 320×480，S=W/333，尺寸变更重建精灵并重开），窗口缩放走 460×600 基准 zoom；输入：**鼠标按住画布左右拖动选位置、松手掉落**（窗口内松开都算），方向键 ←/→ 微调 16S、空格/↓ 掉落，暂停时点画布可继续；已开窗点画布自动聚焦收键盘；`visibilitychange` 与关窗（`!el.isConnected`）自动停跑；存档 `xz.dxg.v1 = {best}`（与手机 `xz.dxg.ios.v1` 隔离）。验收 `?dgtest=1` 暴露 `window.__dxTest`（info/setNext/setCur/movePend/drop/dropAt/spawn/clear/forceOver）：`_dxg_desktop_test.mjs` **42/42、0 JS 错**（连跑 2 次稳定）——启动台 31 应用（29 站内）含「合成大西瓜」图标 192 加载；窗口 464×648 / zoom 1.004 / 舞台 321×482 居中不溢出；初始 ready、挂起葡萄 y 在警戒线上；点「下一颗」换颗并刷新名称（橘子）；真实鼠标按下→左拖（x 160→96）→松手掉落、落到罐底 y=botY-r；两颗葡萄同位置合成樱桃 +1 分（r 10→16、浮字粒子）；两颗橘子合成柠檬 +3；两西瓜相碰触发大西瓜动画 +110、两瓜消失、1.12s 后结束；交替叠 8/7 级水果顶过警戒线 0.9s 判负、overSub「得分 n · 最高 n」、最高分落盘、再来一局清零；暂停冻结/继续、运行中重新开始清零、方向键微调（160→145）、空格掉落；最大化 zoom 1.015 舞台不溢出保持 1.5；关窗移除、重开读档（best 114 恢复、回 ready、score 0）；桌面只写 xz.dxg.v1。桌面端戳：`miniapps.css 20261222-6`、`launchpad.js V 20261222-9`（`os/dxg.js?v=20261222-9` 等懒加载统一 -9）、`dock.js 20261222-5`、`offline-list.js?v=20261222-13`（两端同步，清单 v `20261222-61d860`，314 项含 `os/dxg.js?v=20261222-9`、games 包 50）。截图 `_dxg_desktop_{ready,aim,run,merge,giant,over,max}.png`（未入库）。
- **Ausic（原「音乐」；桌面版外壳 `os/music.js` + 双端共用子页 `os/music/`，2026-12-22 加，走启动台懒加载，`XZMusic.open`；2026-12-25 更名 Ausic 并同步独立仓库 `aunger01/Ausic` 首发 `bddb248` 的品牌改动：title/description/theme-color、品牌区 `Ausic / Your Music, Your Way.`、`js/app.js` 头部注释与 `document.title`、`style.css` 注释头；`js/lx·providers·radio·store` 与 Ausic 零差异，故未改；**刻意不带** `manifest.json` / `sw.js` / 图标文件，图标沿用 `os/icons/music-v2.png`（与 Ausic `icon-192.png` md5 相同），Service Worker 不进 OS 以免与 CF 缓存叠加；显示名「音乐」→「Ausic」共 6 处：`os/launchpad.js`、`os/dock.js`（name/tip）、`os/music.js` 窗口标题、`mobile.html` 主屏标签、`ios/apps.js` 音乐屏导航 + Dock 配置项、`scripts/gen_offline_list.py`（清单包名「Ausic」）；**同步规约**：Ausic 为上游主仓、`os/music/` 为同源镜像，此后 Ausic 有功能升级由臣妾 diff 同步（子页五文件统一戳 + 两端入口戳同串）；本批戳 `20261225-41`（`os/music/index.html` 内 `style.css` 与 `js/*.js`、`os/music.js` 的 `SRC`、`ios/apps.js` 手机 iframe `src` 与 `ST_VER`）、`launchpad V` 与 `dock.js` 均 `-41`、`offline-list.js?v=20261225-42`（清单 v `20261225-fb5d7b`，329 项）；**二次同步（同日 14:30）** 上游新提交 `1b023ee`「电台与歌单：导入导出闭环 + 在线电台/自定义电台分段 Tab」：`js/app.js`（+397）`js/providers.js`（+70）`js/radio.js`（+85）`style.css`（+91）整文件同步（`js/lx·store` 无变化），同步后 `os/music/` 六个逻辑/样式文件与 Ausic 逐行零差异；新增能力：歌单导入（网易云/QQ 分享链接走 Meting `?type=playlist`）、歌单/收藏/电台 M3U + JSON 导出与导回、HLS 失败提示、在线电台顶部「在线电台 / 自定义电台」分段 Tab（设置里移除自定义电台入口）；戳统一升 `20261225-43`（子页五文件 + `os/music.js` 的 `SRC` + `ios/apps.js` `ST_VER` / iframe src + `launchpad V` + `desktop.html` launchpad 戳），`offline-list.js?v=20261225-44`（清单 v `20261225-f4bab0`，329 项，music 包 0.29MB））**：把此前在工作区独立验证过的静态播放器（`music-player-demo/`）整包合入 OS——`os/music/` 是完整可独立打开的子页（`index.html` + `style.css` + `js/{store,providers,lx,app}.js`，无后端、无构建），桌面只做壳：`XZWM.open('music', '音乐', html(), {klass:'app-music', width:1180, height:700})`，窗口内 `<iframe class="ms-frame" allow="autoplay; fullscreen; clipboard-write">` 在 `wire()` 时才挂 `src = 'os/music/index.html?v=20261222-2#theme=' + osTheme()`（**注意 `SRC` 写成字面量**，生成器靠正则从 `os/music.js` 取子页戳）。**主题同步**：首帧用 URL **hash** `#theme=dark|light` 传入（hash 不进请求、不破坏离线缓存按无 hash 匹配的键），之后桌面切深浅色时由 `document` 的 `xz-settings` 事件触发 `pushTheme()` → `frame.contentWindow.postMessage({type:'xz-theme', theme}, location.origin)`，iframe `load` 后再推一次兜底；iframe 内收到后只 `applyTheme(t, true)` 不写本地偏好，首帧见 `#theme=` 就写 `data-theme` 并置 `data-os-theme="1"` 直接返回（绕过 `aunger-music:v1:theme`，单独直接打开 `os/music/` 时行为与独立 demo 版一致：`auto/light/dark`）。外壳 CSS 在 `os/miniapps.css` 末尾 `.window.app-music` 段（浅底 `#f4f1ec`、`html[data-theme="dark"]` 时 `#101218`，iframe 撑满 `.win-body`）。
  - **应用本体**（`os/music/`）：三条路——① 在线搜索：网易云 / QQ 双源同搜交错排（`api.vkeys.cn` 搜索，网易云取链 `api.qijieya.cn/meting` + 外链兜底，QQ 取链 `api.vkeys.cn`，酷我搜索 `oiapi.net` 在导入报名 `kw` 的洛雪脚本后出现）；② 自定义音源：Meting 兼容服务、洛雪 `.js` 脚本（**贴链接在线导入** / 本地文件 / 订阅 JSON）、手填直链单曲，脚本只负责 `musicUrl`（洛雪协议没有 search）；③ 本地音乐：多选音频/选文件夹/拖入，同名 `.lrc` 自动配歌词。歌词带翻译与兜底（`lrclib.net`），存储 `aunger-music:v1:*`（localStorage）+ IndexedDB `aunger-music`（音频/歌词 Blob）。界面：左侧栏 5 项（搜索 / 本地音乐 / 我的收藏 / 歌单 / 自定义音源）+ 右侧歌词/播放队列栏 + 底部播放条；≤980px 收窄侧栏、≤520px 单列（手机端即此档）。**二期升级（2026-12-23，方案 A）**：新增覆盖层 `#npv`（`.npv*`，`z-index:55`，低于手机 rail 的 60）——点底栏曲目区 `#p-open-npv` 展开「大封面 + 模糊封面背景 + 滚动歌词 + 完整播放控制」，桌面两栏（封面/歌词）、手机单栏（封面/歌词/控制），顶栏 `∨`、Esc、手机下滑 >70px（歌词区手势不拦）收起；**歌词 DOM 只搬不复制**：`openNpv()` 把 `#lyrics` append 到 `#npv-lyr-slot`，`closeNpv()` 放回 `#rail-lyric`，高亮/滚动/点歌词跳转沿用同一套逻辑；`openRail()` 先 `closeNpv()` 保证歌词归位；`renderNowPlaying()` / `setProgressUI()` / `renderVolUI()` 同步更新底栏与 `#npv` 两套控件，`onSeek`/`cycleMode`/`favCur`/`toggleMute` 复用绑定（`#p-fav` 需 `stopPropagation()` 避免冒泡展开）。**三期升级（2026-12-23，iOS 后台连播缓解 + 锁屏控制）**：针对 iOS WebKit 曲目自然 `ended` 时关闭后台音频会话、后台 `fetch` 丢用户手势导致下一首永久转圈的问题，`js/app.js` 做五件事——① `setLoading()` + `loadingAt`，取链套 `withTimeout(…, 25000)`，超过 6 秒的 `S.loading` 允许点播放键重起、`visibilitychange` 回前台自动重跑当前曲；② 播放期间 `prefetchNext()` 用 `streamCache`（LRU 8 条、TTL 5 分钟）预取下一首直链，`startTrack()` 命中缓存则完全同步换 `src`，不在切歌时 `await fetch`；③ `audio.loop = !track.radio` 避免自然 `ended`，`timeupdate` 检测 `lastAudioTime` 回绕触发 `next()`（手动 seek 设 `ignoreWrapUntil` 800ms 防误判，单曲模式仍自然循环）；④ 补全 MediaSession：`playbackState` 随 `play`/`pause` 同步、每次 `play` 事件重注册 `play`/`pause`/`previoustrack`/`nexttrack`/`stop`/`seekto`（iOS 需在成为 Now Playing 后注册，锁屏才显示上一首/下一首），**故意不注册 `seekbackward`/`seekforward`**（否则锁屏显示 15 秒跳秒而非切歌键）；⑤ `audio` 加 `playsinline`/`webkit-playsinline`。`window.MusicApp` 调试句柄加 `prefetchCount`/`prefetchNext`/`getLoadingAge`/`getWantPlay`；仍无法保证 iOS 所有版本 100% 锁屏自动连播（系统级限制 Web 无法绕过）。**底栏按钮改版（同期）**：`#npv` 底部按常规播放器排布——进度条在上，下面 `.npv-btns` 5 键（`#npv-mode` 模式 / `#npv-prev` 上一首 / `#npv-play` 大圆键 / `#npv-next` 下一首 / `#npv-queue2` 队列，`justify-content:space-between` 等距居中；桌面 460px 容器、键 46px / 播放 62px，手机 50px / 70px、≤360px 42px / 60px）；收藏 `#npv-fav` 移到 `.npv-meta` 右上角 `.npv-fav-abs`，静音 `#npv-mute` 挪进 `.npv-vol`（手机整块隐藏）。
  - **内置音源的两个既有结论**（2026-12-22 实测，详见 `music-player-demo/README.md`）：a) 「测一测」通不通只看**洛雪脚本的 `lx.request`**（浏览器 fetch），与搜索框里能搜出酷我结果无关——酷我搜索走内置 `oiapi.net`，脚本只给直链；超时统一 8 秒（`lx.js` `request` 的 `options.timeout || 8000`），网络层失败不再试 128k，测一测结论按 9.5 秒收口并写 `S.lxTest[p.id]` 徽标（通/不通）+ `S.lxCooldown[p.id]` 60 秒冷却，期间换源跳过该脚本；`file://` 打开时脚本请求会挂住，属本地文件协议限制。b) **QQ 免费曲只给 29–35kbps 试听、会员曲固定回 `code 503`**（重试无用），`providers.js` 的 QQ `stream()` 失败文案带原因；`S.prefs.autoRescue` 默认开——当前曲换源失败（且只救一次 `_rescued < 1`）自动按队列换下一个能播的源并在 toast 标明「已从 X 换到 Y」，设置页「内置在线音源」下有开关可关；要播网易云/QQ 会员曲须自建 Meting 后端（CF Worker，如 `arcwolf1/Meting-API-Serverless` + KV/Cron/Cookie）或用户自备可用洛雪音源——公开 Meting 实例实测只有 `qijieya` 取链可用但有频率限制（音乐播放器定位：**默认不替用户部署后端**）。
  - **入口登记**：`os/launchpad.js` 的 `APPS` 在计算器后加 `{ music: true, name: '音乐', icon: 'os/icons/music.svg?v=20261222-1' }`、`FLAGS` 加 `'music'`、`openMusic()` = `lazyScript('os/music.js', 'XZMusic', 'XZMusic')`、`openApp()` 与 `launch()` 各加 `if (id === 'music') { openMusic(); return; }` / `if (a.music) { openMusic(); return; }`（启动台现 **32 项** = 30 站内 + 2 AI 外链）；`os/dock.js` 的 `ITEMS` 在 clock 后登记 `{ id: 'music', name: '音乐', tip: '音乐', group: 'mini', icon: 'os/icons/music.svg?v=20261222-1', kind: 'app' }`（候选 35 枚，**默认 Dock 仍 9 枚**，需在系统设置里手动勾选）。
  - **验收（2026-12-22，Playwright msedge，本地 8788，`_tmp_research/pw_os_music.js` / `pw_os_music_play.js`）**：桌面 1440×900 深色（settings `wall:aurora`、dock 含 music）—— Dock 有音乐图标、启动台 32 项含「音乐」；点开生成 `.window.app-music iframe.ms-frame`，iframe URL `…/os/music/index.html?v=20261222-1#theme=dark`，frame 内 `theme=dark`、`data-os-theme=1`、尺寸 1178×655、无横向溢出、侧栏 5 项；搜「晴天」40 条（netease+tencent）→ 点首条网易云可播（`晴天 (原唱 周杰伦) / netease`，`via=qijieya`，`audio.currentTime` 2.23s、时长 270.7s、`currentSrc` 域 `m801.music.126.net`、`playing=true`，歌词与封面已载入）；`xz-settings` + `data-theme=light` 后 iframe 即变 `light`；全程 0 报错、无 4xx。手机 390×844 / 375×667 / 320×568 / 430×932 四档见 §8.5。
  - **二期验收（2026-12-23，`_tmp_research/pw_npv.js`，本地 8788）**：桌面 1440×900 深色/浅色——点 `#p-open-npv` 展开 `#npv.open`，歌词 63 行搬入 `#npv-lyr-slot`、当前句高亮「晴天 - 周杰伦 (Jay Chou)」、播放 0:01 / 4:30、无溢出，暂停/继续、切主题实时跟随、`#npv-queue` 收起并开队列、Esc 收起且歌词归位；手机 390×844 与 320×568——展开、歌词可见、底栏按钮不挤、无横向溢出、顶栏下滑收起且歌词归位；全程 0 报错、无 4xx。截图 `_tmp_research/shots/npv_{desk_dark,desk_light,m_390,m_320}.png`（未入库）。
  - **三期验收（2026-12-23，iOS 后台连播缓解 + 锁屏控制，`_tmp_research/pw_ios_bg.js`，本地 8788）**：桌面 1440×900——两首网易云组队列播放，`audio.loop=true`、`prefetchCount()=1`；把 `currentTime` 拽到 `duration-0.8` 自然回绕后不经 `ended` 直接切到下一首（`晴天`）且 `playing=true`、3.27s 起播；`audio.pause()` 后派发 `visibilitychange` 自动恢复；`state.loading=true`（模拟超 6 秒卡死）点 `#p-play` 后重新起播并 `loading=false`；MediaSession 在 `play` 时重注册（actions 含 `play/pause/previoustrack/nexttrack/stop/seekto`、**不含 `seekbackward/seekforward`**），`states` 记录 `playing/paused`。手机 390×844——`audio.loop=true`、`prefetchCount()=1`、播放 0.42s、`theme=light`、无横向溢出、MediaSession 同上；全程 0 报错、无 4xx。截图 `_tmp_research/shots/ios_bg_{desk,desk_light,m_390}.png`。
  - **底栏布局验收（2026-12-23，`_tmp_research/pw_npv_layout.js`，独立子页 `?v=20261223-6`）**：1180×700 / 430×932 / 390×844 / 320×568 四档——5 键 `space-between` 等距（间距桌面 51–52px、390 为 25px、320 为 19px），按钮组中心与视口中线偏差 0，播放键 62px（手机 70px / 窄屏 60px），无横向溢出；`#npv-queue2` 打开队列并收起 npv 且歌词归位，`#npv-fav` 收藏切换正常；截图 `_tmp_research/shots/npv_layout_{desk,m430,m390,m390_paused,m320}.png`。
  - **图标与手机细节修订（2026-12-23，`?v=20261223-6`，`_tmp_research/pw_ui_fix.js`）**：三处图标区分——列表循环 `MODE_ICONS.list` 改标准 repeat 双箭头环（去掉横线，单曲循环仍是环+1、随机是交叉箭头）；顶栏 `#npv-queue` 用「列表+播放三角」；底栏 `#npv-queue2` 用「列表+音符」，三者 SVG 互不相同（验收 `icons distinct = 3`）。手机沉浸式四键加大：`≤980px` `.icon-btn` 50→56px（svg 23→26）、播放键保持 70px；`≤360px` 42→48px（svg 20→23）、播放 60px；390 间距 19px / 320 为 13px，中线偏差 0，无溢出。**iOS 聚焦放大**：`≤980px` 下 `.searchbox input / .lx-url-row input / .field input,select,textarea / .r-search input` 字号统一 16px（iOS 对 <16px 输入框聚焦会放大视口且难恢复），并加 `html{-webkit-text-size-adjust:100%;text-size-adjust:100%}`；实测 390/320 `#q` computed `16px`、搜索页排版无破。截图 `_tmp_research/shots/ui_fix_{npv,search}_{desk,m390,m320}.png`。
  - **同步规程（2026-12-30 起，直拷同源，详见 CONVENTIONS §2.7）**：`os/music/` 不再「剥壳同步」——`js/*.js`、`style.css`、`style-classic.css`、`layout-carpad.css`、`pad/index.html` 从 Ausic 工作树**整文件直拷**（与 Ausic 逐字节一致，桌面/手机壳逻辑 `AusicDesktop`/`DK.`/`UPD.` 在浏览器里是惰性分支，留着无害）；旧脚本 `_sync_ausic_web.py`（抓锚点剥 Tauri 壳再写回）**已过期作废，勿再运行**。`index.html` 因 OS 侧三处差异（不引 `manifest.json`/`sw.js`、主题桥 `#theme=`/`data-os-theme`/`postMessage xz-theme`、首帧 carpad 判定块＋动态加载 `layout-carpad.css`）单独手工合。**2026-12-30 同步记录（Ausic 47d1c8d，子页戳 88 / 外壳戳 75）**：`js/app.js` 直拷（车机横屏兼容 carpad：设置三态开关 + `Ausic/pad/` 直链 + 自动命中；左侧四栏导航与统一字号阶梯；老 WebView 静音 WAV 手势解锁；锁屏/车机歌词默认开）；新增 `os/music/layout-carpad.css` 与 `os/music/pad/index.html`；`index.html` 注入首帧 carpad 块与 `layout-carpad.css` `<link>`；外壳 `os/music.js` SRC、`ios/apps.js` iframe 升 88，`launchpad.js` 的 `V` 与 `desktop.html`/`mobile.html` 升 75；`gen_offline_list.py` 补收 `layout-carpad.css` 并重生成清单（music 包 11 项）；`_verify_os_music.mjs` 17 PASS / 0 FAIL。
- **驴子跳（桌面版，2026-12-22 加，走启动台懒加载，`XZGameDonkey.open`）**：`os/donkey.js` 改编自手机端 `ios/apps.js initDonkey`（原版 `iweb/game-new/yx/lzt`，Doodle Jump 式踩云爬升，纯 Canvas 2D 绘制零外部资源）；`XZWM.open('donkey', '驴子跳', html(), {klass:'app-donkey', width:464, height:648})`，`.g-app` 460×600、类前缀 `dk-`（`dk-app/dk-head/dk-bar/dk-top/dk-level/dk-wrap/dk-stage/dk-ready/dk-over/dk-win`），样式 `os/miniapps.css` 的 `.window.app-donkey` 段。玩法/物理/数值与手机端一致：三档难度（简单/普通/困难）+ 关卡阶梯加难（全部封顶保证跳得上去）+ 每爬 900 米过一关共 10 关、通关遮罩「登顶啦！」→ 继续往上进无尽（无尽首跳即进位第 11 关、连击延续）；普通/移动/易碎云 + 弹簧大跳（vy -1.62S）/火箭升空（1000ms）/气球飘升（1300ms）道具，踩云烟尘与碎云粒子，天色随攀升由晨蓝渐变到星夜、太阳淡出/星星淡入/远山视差。桌面输入：**鼠标按住画布左/右半边移动、滑到另一半换向**，**方向键 ←/→ 或 A/D 按住**（带惯性、左右穿屏）；暂停时点画布可继续；舞台在 `.dk-wrap` 按可用区取 1.5 高宽比（实测 282×423，S=W/393），窗口缩放走 460×600 基准 zoom；`visibilitychange` 与关窗（`!el.isConnected`）自动停跑；存档 `xz.donkey.v1 = {best, d, maxLv, cleared}`（与手机 `xz.donkey.ios.v1` 隔离；顺手修通关分支补写 maxLv=10）。验收 `?dktest=1` 暴露 `window.__dkTest`（info/restart/setRise/place/input/addProp/addPlat/clearPlats/listPlats/crash）：`_donkey_desktop_test.mjs` **47/47、0 JS 错**（连跑 2 次稳定）——启动台 33 应用（31 站内）含「驴子跳」图标 192 加载；窗口 464×648 / zoom 1.004 / 舞台 282×423 居中不溢出；真实鼠标按住左/右半边及滑到另一半换向、松开归零；键盘 ←/D 同效；踩普通云弹起 + 烟尘、弹簧大跳、火箭/气球持续升空、易碎云碎裂、移动云横移；899 米仍第 1 关 / 900 米进第 2 关并弹浮层；9000 米通关（best 9000、cleared、maxLv=10）→ 继续往上 → 9100 米无尽第 11 关（maxLv=11）→ 掉出屏底结算；暂停冻结/点画布继续、重新开始、切难度回 ready 且落盘；最大化 zoom 1.015 舞台不溢出、还原回 1.004；关窗移除、重开读档（best 9100 / diff 3 / maxLv 11 / cleared）恢复 ready；桌面只写 xz.donkey.v1。**撞号升位**：本提交与远端「音乐」提交 `d0b9dce` 撞了同一组戳（miniapps -7 / launchpad V -10 / dock -6 / offline-list -14），变基后整体升一位，懒加载脚本统一走 `launchpad.js V 20261222-11`。桌面端戳：`miniapps.css 20261222-8`、`launchpad.js V 20261222-11`（`os/donkey.js?v=20261222-11` 等懒加载统一 -11）、`dock.js 20261222-7`、`offline-list.js?v=20261222-15`（两端同步，清单 v `20261223-1dea8b`，324 项含 `os/donkey.js?v=20261222-11`、music 包 6、games 包 53）。截图 `_donkey_desktop_{ready,run,rocket,levelup,win,over,max}.png`（未入库）。
- **程序坞图标（`os/dock.js`，2026-12-15 加，desktop.html 同步引入）**：Dock 的 36 个候选图标全部登记在 `dock.js` 的 `ITEMS`（`id/name/tip/group/icon/kind`，`group` 分 `sys` 系统应用 / `mini` 小工具 / `link` 外链与扫码；`kind` 为 `launchpad` / `app` / `href` / `safari`）；`DEFAULT` = 9 个（启动台、终端、访达、Safari、通讯录 │ 豆包、元宝搜索、视频号、公众号；2026-12-16 下掉抖音/小红书/B站三外链、2026-12-17 下掉 MonkeyCode 后为现列表）。渲染：站内项在前、外链扫码在后，两区都非空时插 `.dock-sep`；每项带 `data-dock`，应用项带 `data-app`（wm.js 的 running 灯照常工作），点击走 `XZDock.open(id)` → `XZLaunchpad.openApp(id)`（小工具懒加载）/ `XZApps.open` / `XZApps.openUrl`（`safari` 内嵌开标签）；`href` 已在 2026-12-16 全部下掉。启动台图标改用 `os/icons/launchpad.svg`（原内联 SVG 搬出）。**启动台固定在最左、不可关闭**：它是启动台唯一入口，系统设置里该行标 `.lock` + `aria-disabled`、点击只弹 toast，`dock.js` 的 `read()` 发现存储里缺 `launchpad` 也强制补回（防历史数据/误改 JSON 把入口弄丢）。**图标投影**（2026-12-18 减淡）：浅色壁纸上不再是厚黑影子，Dock 图 `.dock-icon.img img` 与启动台按钮改 `drop-shadow(0 2px 4px rgba(14,30,70,.18))`，`.dock-icon` 字母底托 `0 3px 8px rgba(14,30,70,.16)`，启动台 `.lp-ic` `0 5px 9px rgba(14,30,70,.2)`，拖拽残影与桌面文件缩略图同步收轻（偏蓝调影子，不发灰）。**手机端同步减淡（2026-12-18 同日，`ios/ios.css` / `ios26.css`）**：主屏图 `.app img.ic` 与 Dock `.dockbar img` 由 `drop-shadow(0 5px 10px rgba(10,5,40,.35/.3))` 改 `0 2px 5px rgba(14,30,70,.20)`，字母底托 `.app .ic` 由 `0 6px 16px .35` 改 `0 3px 8px rgba(14,30,70,.18)`，拖拽残影 `.apps-ghost` 改 `0 8px 12px rgba(14,30,70,.26)`，贴纸与设置预览占位块一并收轻（此前手机端漏改，圣上 2026-12-18 点出）。**缩放**：`--dk` 由 JS 按图标数设在 `.dock` 上，≤10 个为 64px，超过 10 个每多 1 个减 4px，最小 40px（16 个 = 40px；视口 ≤860px 封顶 44px），Dock 间距/内边距/圆点都按 `--dk` 等比；`.dock-icon.img` 宽高用 `var(--dk)`。**上限 `MAX = 16`**（含固定的启动台）：设置面板里满额后未选中项置灰（`.s-dk.full`），再点弹 toast「程序坞最多放 16 个图标」；除启动台外全关只剩启动台一个（`.dock-empty` 仅作异常兜底占位）。设置面板改动存 `dock` 数组后派发 `xz-settings`，`dock.js` 监听重绘；刷新时 `dock.js` 直接读 localStorage 渲染（同步脚本，在锁屏遮罩下完成，无闪烁）。设置网格 4 列（`.s-dkgrid`），窗口 760×560 正好一屏放下三组 32 项。
- **自定义壁纸（`os/wallpaper.js`，2026-12-15 加，desktop.html 同步引入，全局 `XZWall`）**：系统设置「外观 ▸ 壁纸」第 7 张卡片「自定义」（虚线加号；已设置则显示缩略图）。选图走隐藏的 `<input type="file" accept="image/*" class="s-file">`，**纯本地**：`XZWall.prepare(file)` 用 `createImageBitmap`（带 EXIF 方向）或 `<img>` 解码 → canvas 等比缩到长边 ≤ 2560 → `toBlob('image/webp', 0.85)`；已是 jpeg/webp/gif 且 ≤700KB 且不超尺寸则原样保留（GIF 动画不丢）。压缩结果存 **IndexedDB 库 `xz-wall` / 表 `wall` / 键 `custom`**（Blob，不用 localStorage，避免 5MB 上限）；`localStorage['xz.settings.v1'].wall = 'custom'` 只记状态。应用：`XZWall.put` 生成 objectURL 写到 `html` 的内联 `--wall`（`url("blob:…") center / cover no-repeat`），同时派发 `xz-wall` 刷新设置面板缩略图；换回内置壁纸时 `settings.apply()` 移除内联 `--wall`（否则内联值会盖过 `html[data-wall]` 规则），再切回自定义由 `XZWall.reapply()` 重挂。**刷新恢复**：首帧内联脚本先写 `data-wall="custom"`，`os.css` 有 `html[data-wall="custom"] { --wall: var(--wall-aunger) }` 兜底（2026-12-18 起为澄蓝 aunger），`wallpaper.js` 同步加载后异步读 IndexedDB 补上内联 `--wall`（几十毫秒，可能短暂闪一下内置壁纸）；若图不存在/读失败，`fallback()` 自动回退 `aunger`（澄蓝）并改回存储。移除按钮调 `XZWall.remove()` 删库并回退 `aunger`；「恢复默认设置」只把 wall 改回 `aunger`，不清 IndexedDB 里的图（再点自定义卡片即可用回）。**默认壁纸**（2026-12-17 起为 aurora；**2026-12-18 再改为澄蓝 aunger**）：现 `DEFAULTS.wall = 'aunger'`、`--wall: var(--wall-aunger)`、`html[data-wall="aunger"] { --wall: var(--wall-aunger) }`；历史：2026-12-17 由「流光」月球电脑图（仍保留为可选项）改为极光 aurora——原作者遗留的默认图不再作为默认；已存档用户不受影响，只有无存档/首次进入/恢复默认才用极光。测试用 3200×2000 PNG（4.1MB）压到 2560×1600 WebP 约 82KB。
- **Safari 关闭默认站点（`fxBlank`，2026-12-15 加）**：系统设置「Safari」页开关，存 `xz.settings.v1.fxBlank` 并写 `html[data-fx-blank="1"]`。`os/apps.js` 的 `XZApps.open(id, pos)`：`id === 'fx'` 且无 `pos` 且属性为 `1` 时，改用 `freshBrowserHtml()` + `webBarHtml('')`（与点「新窗口」完全同款：一张空白新标签页、无三枚固定标签、地址栏为空并聚焦，保留 IP 检测 pin），仍用键 `fx` 保持单窗口语义；默认（关闭）照旧是安杰主页 / Claude Fable / Claude Design 三固定标签。只影响之后新开的 Safari 窗口。顺带把 `XZApps.open` 的 `XZWM.open` 调用改成 `opts.title || app.title`、`opts.html || app.html`，让 `pos` 的 title/html 真正生效（之前只认 `openNew`）。**2026-12-31 变更**：旧 `/site/` 安杰主页已从默认标签与菜单下掉；现在无论开关如何启动都停在空白新标签页，`fxBlank` 仅决定是否预置 Claude Fable / Claude Design 两枚案例固定标签，详见 §7.6。
- **桌面小组件（`os/widgets.js`，2026-12-15 加，desktop.html 同步引入，全局 `XZWidgets`）**：在 `.desktop` 内追加 `.desk-widgets` 层（`z-index: 6`；在 `.desk-icons` 5 之上、窗口 10+ 与便签 120 之下；层本身 `pointer-events:none`，卡片 `auto`），四张毛玻璃卡片：时钟 208×170、日历 208×208、天气 208×124、便签摘要 208×150（`SIZES`）。默认位置按视口算：右侧两列靠右（x = W-24-208 与再左 224），左列时钟+便签、右列日历+天气，y 从 22 起，底部给 Dock 留 `DOCK_PAD=86`。**位置与显隐**存 `localStorage['xz.widgets.v1']` = `{on:{clock,calendar,weather,notes}, pos:{id:{x,y}}}`（缺省全开、位置用默认）；拖动用 pointer 事件（阈值 5px 区分点击），落点即存；窗口 resize 时重新 clamp。系统设置「桌面小组件」页通过 `XZWidgets.setOn / isOn / resetPos / resetAll` 操作，变更派发 `xz-widgets`；关于页「恢复默认设置」会一并 `resetAll()`。**时钟**每秒对齐更新（`HH:MM` + `12月15日 星期二`）；**日历**周日起 7 列、今天白底圆点高亮、每 30s 检查跨天重绘；**便签摘要**读 `xz.stickies.v2` 最近 3 张首行（颜色点），监听 `xz-notes`（`notes.js` 的 save() 已加派发）+ focus + 20s 轮询，**点列表某一行**调 `XZNotes.focus(id)`（`os/notes.js` 新导出）把那张便签置顶、折叠则展开并闪一下 `.st-flash` 高亮描边；点 `＋`、卡片空白处或空态提示才调 `XZLaunchpad.openApp('notes')` 新建便签（因 `setPointerCapture` 会让 `pointerup` 的 target 变成卡片本身，`wireDrag` 在 `pointerdown` 时先记下 `downTarget` 再在 `up` 里 `closest('.dw-n-row[data-note-id]')`）；**天气**用 open-meteo 免费接口（无 key、CORS 允许）`current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto`，城市按浏览器时区查 `CITIES` 表（缺省北京），卡片右上角定位键用 `navigator.geolocation` 存 `xz.widgets.weather.loc`（显示「当前位置」），结果缓存 20 分钟存 `xz.widgets.weather.cache`；**关闭天气组件后不发起任何请求**；请求失败显示「天气暂不可用 · 点一下卡片重试」，点卡片强制刷新。`desk.js` 的框选逻辑已把 `.desk-widgets` 加入排除。**坑**：便签（`.sticky`，z-index 120+）始终浮在普通窗口之上，点小组件新建便签后便签可能盖住设置窗口，属既有设计。
- **静态资源软 404 缓存坑（2026-12-15 踩过）**：线上 `/os/icons/clock.svg` 不带查询串时被 CF 边缘缓存成首页 HTML（`Content-Type: text/html`，`cf-cache-status: HIT`，软 404），导致程序坞与系统设置里的时钟图标丢失；带 `?v=` 的地址正常。`_headers` 对 `/os/*` 有 7 天长缓存，所以 **dock.js 的 `ITEMS` 里给时钟图标加了 `?v=20261215-28`** 绕过坏缓存；以后新增/改名静态资源若遇「返回 200 却是 HTML」，先加 `?v=` 或换版本号，别指望等缓存过期。 **2026-12-18 再踩两次**：① 部署窗口（push 后 1–3 分钟内）若用 curl 探测新 `?v=` 的 CSS/JS，CF 会把「旧版内容」按新 URL 缓存 7 天（`os.css?v=20261218-13`、`ios26.css?v=20261218-16` 均中招）——**验证要等部署完成后再请求**，探测部署是否完了只探 HTML（加 `?probe=时间戳` 绕缓存）；② 新壁纸 webp 在文件尚未上线时被无 query 请求过，边缘缓存了软 404：`--wall-aunger` / `--wall-ios-aunger` 的 `url()` 也就统一带 `?v=`（`wallpaper-desktop-aunger.webp?v=20261218-14`、`wallpaper-mobile-aunger.webp?v=20261218-17`）。
- **小游戏窗口自适应缩放**（2026-12-15，版本 20261215-17）：`.window.app-2048/.app-snake .win-body` 居中且 `overflow:hidden`，`.g-app` 固定基准 350×427（2048）/ 350×443（贪吃蛇）；两游戏 `wire()` 里用 `ResizeObserver` 监听 `.win-body`，`app.style.zoom = min(w/350, h/基准高)`（保留 3 位小数）整体等比缩放并居中。`zoom` 是重新排版，文字清晰；基准尺寸下 zoom=1。改窗口默认尺寸时须同步改基准高度。
- **图标**：启动台 Dock 图标用内联 SVG（`id="lp-dock-bg"`，`viewBox="-4.9 -4.9 73.8 73.8"`）：银灰渐变圆角底 + 3×3 彩色方块（配色按 Apple 排布：绿/黄/橙、红/白/粉、紫/蓝/青）+ 每格顶部白色光泽层（`lp-dock-gl`）。便签图标用自绘 `os/icons/stickies.svg`（192 画布）：2026-12-17 圣上反馈「便签图标和其他 App 形状不一样」后重绘为与全家桶一致的圆角底板——`x18 y18 156×156 rx40` 暖黄渐变（`#fff3a0 → #ffd94b → #f0ac22`）+ 顶部高光 + 白色半透明描边，内部右上浅色折角 + 三条蓝色书写线；旧版是无底板的扁平便签纸（`x22 y24 148×146 rx14`，透明留白），在程序坞/启动台/手机主屏里都显得比别的图标小一号、圆角也尖，已弃。同一枚 SVG 双端共用，改图标要同时 bump `os/dock.js` 与 `os/launchpad.js` 的 `V`、`desktop.html` 两处脚本戳、以及 `mobile.html` 的 `stickies.svg?v=`。曾试过图标库的现成 Launchpad 重制版，观感不如自绘干净，圣上 2026-12-14 定回自绘；旧版银色火箭是 Big Sur 前的老样式，与站内图标不同代，勿用。计算器宫格图标用现成 `os/icons/calculator.png`（macOS Big Sur 计算器，源自 macosicons.com 的「Big Sur Calculator」，Apple 设计），从 1024 icns 提取后按内容 164px 居中贴进 192 画布，与既有 PNG 图标留白一致（内容 14–178）。

---

## 8. 手机版（`ios/apps.js`）

- **页内状态栏已去掉（2026-12-17，b60a7a3）**：真机截图里设备自己的状态栏（时间/5G/电量）已在顶部，页内仿 iOS 状态栏（`.status`、`#ios-clock`、`syncStatus()`）纯属重复还白占 46px。现 `mobile.html` 无 `.status`、内联时钟只写锁屏大时钟 `#lock-time`、`apps.js` 导航栈不再切状态栏配色。**新增手机屏/浮动控件时顶部间距写 `calc(<小留白> + env(safe-area-inset-top))`**，不要写死 `padding-top`（留给刘海屏/独立模式的安全区）；基准值见 CONVENTIONS §3.3。去掉后当时 16 枚四排：393×852 底 426 / Dock 顶 752，320×568 也全露出（此前要上滑约 108px）；2026-12-17 加上「设置」回到 17 枚五排、2026-12-18 加「消消乐」成 18 枚、再加「国际象棋」成 19 枚、再加「中国象棋」成 20 枚仍五排（4+4+4+4+4 排满，行高不变）、再加「连连看」成 21 枚起第 6 排（末排 1 枚「时钟」，矮屏另收紧凑档），实测数据见 §8.4 与 §8。
- **App 视图**：`#screens` 内按 `data-act`（`term/doc/fx/team/notes/gsudoku…`）切换 `.scr`。主屏图标三种写法（`data-act` 站内屏 / `data-fxapp` 内嵌浏览器 / `data-scheme` 外链唤起，最后一种当前无图标在用；`data-qr` 二维码写法 2026-12-25 二期第 0 批随公众号/视频号入口一并删除）见 CONVENTIONS §3.2；现主屏 29 枚、**多屏横向翻页**（2026-12-18 `1dc6729`）：`.home` 内 `.home-pages` 横向滚动 + scroll-snap，每屏一个 `section.home-page > .grid`，底部 `.home-dots` 页码点；每屏 4 列、行数按可用高度实算 4~7 行（`appsPageCap()`，浮标探测 100vh、底部留 130px 吸收工具栏），容量：小屏 5 行 20 枚、中屏 6 行 24 枚、大屏最多 7 行 28 枚；拖图标到屏幕左右边缘翻屏、拖到末页边缘新建屏、空尾屏自动收回（至少留一屏）、记住停留页 `pg`、换机型/横竖屏按新容量重排。**2026-12-25 二期第 0 批**：删「教程视频 / 公众号 / 视频号」三枚（`mobile.html` 三颗按钮、`APP_MANIFEST` 三项、`screens.innerHTML` 的 `scr-videos`、`videosScr()`、`showQr()`、`QRS` 全删）；清爽模式默认开且 `FR_TARGETS = ['team']`，新访客主屏可见 26 枚（21 个小游戏/工具 + 便签 + 时钟 + 豆包 + 元宝搜索，通讯录被隐藏，第一屏首排 2048 / 贪吃蛇 / 涂鸦板 / 计算器）；老存档经一次性迁移同样隐藏 `team`。翻页后不再依赖旧的矮屏三档紧凑规则（那套为固定六排时代设计，仍留在 CSS 里但翻页容量自行适配）。2026-12-22 召唤神龙上线后实测：430×932 一屏 28+1 两屏；393×852 / 390×844 两屏 24+5；375×667 / 320×568 两屏 20+9；主屏均不压 Dock、无横向溢出。推箱子第 1/16 关棋盘不裁切（推箱子在翻页模型下 CDP 复验 35/35 全绿、0 报错）。
- **文件 App（2026-12-25 二期第 0 批起纯文件化；第 2 批加系统卷）**：`fp` 数组表示当前路径：磁盘 `['disk', ...]`、本机 `['local', ...]`、系统卷 `['sys']`（只读，第 2 批）三套；旧底栏「收藏 / 视频 / 文档」已删（`SITES / DRIVES / DOCS / VIDEOS / SITE_TREE / SITE_CATS / DRIVE_BY_CAT / DRIVE_ORDER / DRIVE_CATS / rowRes / rowOpen / siteCount` 全删）；根列表固定三行：**系统卷（只读）** + **OS磁盘** + 本机文件行，标题「文件」，hint「点文件夹逐层进入，点条目预览」；搜索框 placeholder 按磁盘/本机两态切换（默认「搜索磁盘文件名…」），原 `SITES+DRIVES+DOCS+VIDEOS` 全库搜索分支与 `hl()` 已删。
- **文件 App · 三期手机端磁盘补齐（2026-12-25）**：桌面已有的磁盘能力在手机端补齐——① **＋ 文稿**（磁盘操作条 `[data-mdisk-mkfile]`，新建 `未命名.txt` 后直接打开预览进编辑）；② **文本编辑**（`mlvRender(name,f,mtime,mime,ctx,autoEdit)`；`ctx={kind:'disk',id}` 时文本预览右上角出现 `.mlv-act[data-mlvedit]`「编辑」→ `mlvStartEdit()` 把 `.mlv-body` 换成 `<textarea class="mlv-edit">`、头部按钮变「保存」→ `mlvSaveEdit()` 调 `XZFS.write(id,val)` 写回、重渲染并 `mdReload()`；仅 ≤256 KB 可编辑；编辑中点返回若未保存先 `confirm('放弃未保存的修改？')`；`mlvCur` / `mlvSeq` 管当前上下文并作废过期异步读取；本机文件只读不出「编辑」）；③ **导出单文件**（行内 ⋯ 菜单 `[data-mexport]` → `XZFS.blob` → `<a download>` 存到本机下载目录）；④ **磁盘备份 / 导入 / 抹掉**（磁盘根目录多一条 `.md-act.md-act2`：`导出备份` `[data-mdisk-bkexp]` = `XZFS.exportBackup()` 打包 `aunger-disk-YYYYMMDD-HHMM.json`；`导入备份` `[data-mdisk-bkimp]` 点隐藏 `#mdisk-bkin` → `backupMDiskImport()` → `XZFS.importBackup(text)` 覆盖；`抹掉磁盘` `[data-mdisk-erase]` = `XZFS.erase()` 还原出厂五夹；均 `confirm` 确认，成功后 `fp=['disk']` 并 `mdReload()`）。样式在 `ios26.css` 末尾 `.mlv .mlv-act` / `.mlv-edit` / `.md-act.md-act2`（浅 / 深）。**拖拽移动未做**（触屏长按拖拽另议；要移动可暂用终端或桌面端）。戳 `ios/apps.js` / `ios26.css` / `ST_VER = 20261225-55`、`offline-list.js?v=20261225-56`（清单 v `20261225-a5a11b`，70 shell / 255 项 / 14.7 MB，两端 HTML 的 offline-list 戳同步为 -56，去掉了重复条目）；验收脚本 `_tmp_research/pw_p3m.js`（新建→编辑→保存→重开再编辑→放弃确认→二次保存→导出→导出备份→抹掉→导入还原，0 报错，截图 `shots/p3m_*.png`）。
- **文件 App 搜索（历史，2026-12-25 前）**：`fSearch` 关键词，`.fl-search-in` 实时 `input` 委托；命中 `SITES`+`DRIVES`+`DOCS`+`VIDEOS` 全库（大小写不敏感），结果就地替换列表、最多显示 80 条，`hl()` 高亮。现改为磁盘/本机内搜索。
  - **坑一**：`rowOpen`/`rowRes` 内部 `esc()` 会转义高亮标签，故搜索结果用专用行拼装（不复用 rowOpen），否则 `<em>` 变乱码文本。
  - **坑二（致命，勿回退）**：输入时**只能重绘 `.fl-results`**（调 `renderResults()`），绝不能 `renderFiles()` 整块重建。否则 input 每敲一个字就被销毁重建，**中文输入法（IME）拼音组合被打断，字母直接上屏成英文，中文永远打不出来**（电脑浏览器模拟手机时尤其明显）。清除键/麦克风改由 CSS `:placeholder-shown` 切换，不靠重建 DOM；输入框也不再需要重新 focus / 恢复光标。
  - 点导航项/进 doc 清 `fSearch`；全量重绘后 `renderFiles()` 会把 `fSearch` 回填到输入框。
- **右上「收藏」回根键**（`[data-fhome]`，仅在 `fp.length` 时显示）：`.fl-float` 基类是 44px 圆 + 21px 字，装不下「收藏」两个汉字（约 42px 宽，直接顶出圆外成一坨）。已在 `ios26.css` 单独收成 55×36 小胶囊（13.5px / `border-radius:999px` / `top:calc(16px + env(safe-area-inset-top))` 与左侧 44px 的「‹」（`12px`）居中对齐）。**别再套回基类的 21px**。
- **仿 Safari = 多标签浏览器（2026-12-17 重写，圣上：「和桌面 OS 浏览器一样的效果，不用多开」）**：手机端只做**单窗口多标签**，不做多窗口。数据层是 `fxTabs` 数组（唯一真相）+ `fxActive` 当前 key：
  - **三类标签**：固定页（`FX_FIXED` 三个：Claude Fable `fable` / Claude Design `design` / IP 检测 `ip`，其中 `ip` 带 `pinned` 不可关；`render:true` 的 fable/design 是案例渲染页，带 `src` 的 ip 走 iframe；旧安杰主页 `site` 于 2026-12-31 下掉）；预览页（`kind:'frame'`，key `tab1/tab2…`）；空白新标签页（`kind:'blank'`，key `blank1…`，内容是 iOS 起始页）。
  - **一标签一页**：每个标签对应 `.fx-body > .fx-page[data-tk]`；固定页 DOM 写在 `fxScr()` 里常驻，预览页/空白页由 `fxFrameTab()`/`fxNewBlank()` 现场创建；`fxActivate(key)` 只切 `.on`。**iframe 懒挂**：`fxFrame(tab, url, title)` 发现 pane 里没有 `iframe.fx-frame` 才创建，首屏不预取任何外部页面。
  - **底部工具条 `.fx-bar`**：`[data-fxnav="back"]` ‹ 后退 ｜ `.fx-pill` 地址胶囊（图标+标题）／`.fx-url` 输入框 ｜ `[data-fxnav="forward"]` › 前进 ｜ `[data-fxshare]` 分享 ｜ `.fx-count` 标签数（同时是 `[data-fxsheet]` 面板开关）。`fxPaintBar()` 统一刷新胶囊图标/标题、前进后退 `disabled` 与计数——**任何增删/切换标签后都要调它或 `fxActivate()`**，否则数字不涨。
  - **地址栏编辑态**：点 `.fx-pill`（`[data-fxedit]`）→ `fxEdit(true)` 给 `#scr-fx` 加 `.fx-editing`，CSS 把胶囊/箭头/分享/计数隐藏、显示 `.fx-url`（16px 防 iOS 自动缩放）与「取消」；`fxBoot()` 里给输入框绑 `keydown`（Enter → `fxSubmit(inp.value)`，Esc → `fxEdit(false)`）。切标签、开面板、点 `.fx-bar` 以外的任意处都自动收起编辑态（click 委托第一行，不拦本次点击）。跨域 iframe 内的点击收不到属正常。
  - **提交 `fxSubmit(raw)`**：`fxLooksUrl()` 判网址（带协议 / IPv4 / 域名后缀），否则当搜索词走 `fxSearchUrl()` = `https://so.qq.com/isearch?query=…`（元宝搜索，同桌面）。网址命中 `FX_NO_FRAME`（30 个常见禁止内嵌域名，`fxInNoFrame()` 含子域匹配）→ `fxOpenExternal()` 系统新标签打开（`window.open` 失败兜底动态 `<a>`）+ toast「该站点不支持内嵌，已在新标签打开」。其余：空白标签**原地**变预览页（`tab.kind='frame'`、重写 pane/hist）；预览页内 `fxHistPush()` 截断前进历史后压栈并 `fxLoadTab()` 原地跳转；固定页上回车**不覆盖固定页**，开新预览标签 `fxFrameTab()`（同 URL 预览标签直接激活复用）。
  - **历史**：每标签自带 `hist: [{u,t}]` 与 `hi`；`fxHistGo(±1)` 改 `hi` 后 `fxLoadTab()` 改 iframe `src` 并刷新胶囊（面板开着也重绘）。固定页/空白页 `hist` 为空，前进后退恒禁用。
  - **标签面板**：`.fx-sheet` + `.fx-mask`（`fxSheet(true/false)` 加 `.open`，关时延时 300ms 补 `hidden` 等动画走完）；`fxSheetHtml()` 每次打开/变更整块重绘：标题「标签页 · N」+「完成」、逐行 `[data-fxswitch]`（切标签并收起面板）+ `[data-fxclose]` ×（`pinned` 不渲染 ×）、底部 `[data-fxnew]` ＋新建标签页（`fxNewBlank()` → 起始页并收起面板）。
  - **关闭 `fxClose(key)`**：`pinned` 直接忽略；固定页只摘 `.on`、**保留 DOM/iframe 缓存**（可从起始页收藏重开），预览页/空白页连 pane 一起移除；关的是激活标签则右邻优先、否则左邻；关光自动 `fxNewBlank(true)` 补一张空白标签，面板开着就重绘。
  - **起始页**：`FX_FAVS` 三宫格收藏（`[data-fxblank]` → `fxOpenFixed(key)`：已存在则激活，被关过则重新入列复用原 pane），短名取 `FX_SHORT`（Fable / Design / IP检测；320 小屏三列放得下，全称仍显示在胶囊与面板；2026-12-31 撤掉「安杰主页」并将 `.fx-favs` 从 4 列改 3 列）；其后追加桌面设置共享的 `xz.settings.v1.links` 自定义书签（`[data-fxbm]` → `fxFrameTab(url, name)`，地球 SVG 图标，复用 `.fx-fav-btn` 样式，点开不影响空白标签页；同源 `storage` 事件实时刷新）。**书签只在空白新标签页显示，不预置为默认打开网页**。下方提示「点下方地址栏，输入网址或搜索词」。
  - **分享 `fxShare()`**：空白页 toast「先输入网址，再分享」；其余取 `fxTabUrl()`（空白空串、固定页取真实路径 `fxAbs(src||url)`、预览页取 `tab.url`）→ 新标签打开并 toast「已在新标签页打开」。
  - **`fxOpenTool(url, title)`**：统一走 `fxFrameTab(fxAbs(url), title)`，按 URL 去重（同址预览标签直接激活复用）。**初始化 `fxBoot()`** 只在首次进 `scr-fx` 时调一次（`openScr` 里 `fxInited` 守卫）：绑地址栏 keydown 后，`stFxBlank()` 为假（未开「关闭默认站点」）先 `fxBuildFixed()` 登记 `FX_FAVS` 三个固定页，再一律 `fxNewBlank(true)` 停在空白新标签页（2026-12-31 起不再激活旧 `site`）。
  - **关闭默认站点（2026-12-17 手机端随设置页补齐；2026-12-25 二期第 0 批起默认开启；2026-12-31 口径调整）**：`stRead()` 无存档时 `fxBlank: true`、`frOn()` 无存档返回 `true`，新访客打开 Safari 即一张空白新标签页；老存档由一次性迁移 `frMigrate()`（`FR_MIG = 'xz.fresh.ios.v2'`，`appsBindDnD()` 后、`appsApply()` 前调）把 `fxBlank` 置真并隐藏 `FR_TARGETS = ['team']`，写回 `xz.settings.ios.v1` 与迁移键，之后尊重用户手动开关。设置开关写 `xz.settings.ios.v1.fxBlank` 并置 `fxResetPending = true`；下次 `openScr('scr-fx')` 且栈里没有 `scr-fx` 时先 `fxReset()`——固定页只摘 `.on` 保留 DOM/iframe，预览页与空白页连 pane 删除，清空 `fxTabs` 后按新设置重建（开 → 一张空白页；关 → Fable / Design 两枚案例固定页 + 一张空白页）。`pinned` 的 IP 标签在空白模式下不创建，起始页三宫格收藏仍可点开（点开会按普通固定页入列）。
  - **主屏 AI 图标**：`FX_HOME_APPS`（`doubao` / `yuanbao`，`{url,title,icon}` 取同桌面启动台两项；原 `monkeycode` 2026-12-17 下架，未知 key 调 `fxOpenApp` 直接 return）→ `fxOpenApp(key, origin)` = `openScr('scr-fx', origin)` + `fxOpenTool()`；预览标签的胶囊与面板图标由 `fxFrameIcon(url)` 按 url 匹配 `FX_HOME_APPS.icon`，未知站用地球图标。主屏已去掉抖音/B站/小红书外链图标（`openWithScheme()` 函数保留作兜底，无图标调用）。
  - **主页工具卡 `postMessage`**：仍走 `fxOpenTool()` 开预览标签并同址复用；IP 检测走 `fxOpenFixed('ip')` 复用固定标签。
  - **验收备忘**：无头环境访问外网受限时，豆包/元宝的 iframe 可能白屏，但标签、图标、计数、历史逻辑仍可断言；tap-out 在跨域 iframe 上收不到是浏览器限制，在标题/原生页面上验证。

### 8.1 手机小游戏（21 个，全屏触控版）

全部写在 `ios/apps.js` 单文件里：每屏 `xxxScr()` 模板 + `initXxx()` 逻辑，装载段一次性注入并调用；样式在 `ios26.css` 对应 `.scr.*` 段。主屏 `data-act` → 屏 id：

| 游戏 | data-act | 屏 id | 初始化 | 存档键（均与桌面隔离） |
|---|---|---|---|---|
| 2048 | `g2048` | `scr-g2048` | `initGame2048()` | `xz.2048.ios.v1` |
| 贪吃蛇 | `gsnake` | `scr-gsnake` | `initSnake()` | `xz.snake.ios.v1` |
| 涂鸦板 | `doodle` | `scr-doodle` | `initDoodle()` | `xz.doodle.ios.v1` |
| 计算器 | `calc` | `scr-calc` | `initCalc()` | 无 |
| 扫雷 | `mines` | `scr-mines` | `initMines()` | `xz.mines.ios.v1` |
| 俄罗斯方块 | `gtetris` | `scr-gtetris` | `initTetris()` | `xz.tetris.ios.v1` |
| 五子棋 | `ggomoku` | `scr-ggomoku` | `initGomoku()` | `xz.gomoku.ios.v1` |
| 围住小猫 | `gcatchcat` | `scr-gcatchcat` | `initCatchcat()` | `xz.catchcat.ios.v2` |
| 数独 | `gsudoku` | `scr-gsudoku` | `initSudoku()` | `xz.sudoku.ios.v1` ＋ `xz.sudoku.ios.best` |
| 消消乐 | `match3` | `scr-match3` | `initMatch3()` | `xz.match3.ios.v1`（`{lv, best:{关卡:最高分}}`） |
| 国际象棋 | `chess` | `scr-chess` | `initChess()` | `xz.chess.ios.v1`（`{d: 难度 1|2|3}`） |
| 中国象棋 | `xiangqi` | `scr-xiangqi` | `initXiangqi()` | `xz.xiangqi.ios.v1`（`{d: 难度 1|2|3}`） |
| 连连看 | `lianlian` | `scr-lianlian` | `initLianlian()` | `xz.lianlian.ios.v1`（`{lv: 下一关关卡号, cleared: 已通过最高关}`） |
| 推箱子 | `sokoban` | `scr-sokoban` | `initSokoban()` | `xz.sokoban.ios.v1`（`{lv, cleared, best}`） |
| 直升飞机 | `heli` | `scr-heli` | `initHeli()` | `xz.heli.ios.v1`（`{best, d: 难度 1|2|3, maxLv: 最高关卡, cleared: 是否通关}`） |
| 飞机大战 | `plane` | `scr-plane` | `initPlane()` | `xz.plane.ios.v1`（`{best, d: 难度 1|2|3, maxLv: 最高关卡, cleared: 是否通关}`） |
| 驴子跳 | `donkey` | `scr-donkey` | `initDonkey()` | `xz.donkey.ios.v1`（`{best, d: 难度 1|2|3, maxLv: 最高关卡, cleared: 是否通关}`） |
| 跳一跳 | `tyt` | `scr-tyt` | `initTyt()` | `xz.tyt.ios.v1`（`{best, d: 难度 1|2|3, maxLv: 最高关卡, cleared: 是否通关}`） |
| 合成大西瓜 | `dxg` | `scr-dxg` | `initDxg()` | `xz.dxg.ios.v1`（`{best}`） |
| 召唤神龙 | `zhsl` | `scr-zhsl` | `initZhsl()` | `xz.zhsl.ios.v1`（`{startLv, diff}`） |

- **统一观感**（2026-12-16 陆续定稿）：浅色苹果风卡片壳；顶栏「用时/步数」胶囊 ＋ 难度分段；棋盘区居中；底部整宽大按钮（新游戏为蓝色渐变主按钮）；**结算遮罩只盖棋盘/舞台**，顶栏与底部按钮仍可点；窄屏 `@media (max-width:350px)` 另收一档。字号与内边距按手指可点性放大，不要照搬桌面小尺寸。
- **尺寸量算**：`measure()` 读容器 `clientWidth/clientHeight` 写 CSS 变量（围住小猫 `--cc-size/--cc-gap`、数独 `--sd-cell`）或算内联定位，`ResizeObserver` 重算；离屏/转屏自动适配。
- **消消乐**（2026-12-18 新增，仅手机端；`match3Scr()/initMatch3()`，`#scr-match3`，类名前缀 `m3-`，样式在 `ios26.css` 末尾）：8×8 棋盘、6 种软糖（红圆/橙星/蓝菱/紫心/青滴/绿六边，色+形双编码）；**步数制关卡、无倒计时**——每关 24 步，目标分 `480 + (关-1)×180`，**达标即刻过关结算**（过关 → 下一关 / 再玩一次，不再继续消剩余步数；2026-12-18 修正：原为步数耗尽才结算，导致已达标仍一直消）；步数用完仍未达标才失败（再来一次，结算后「重排棋盘」置灰）；方块 10 分×连锁倍率（第 k 次连锁 ×k）。交互：点第一格选中（放大+蓝圈）、点相邻格交换，或直接滑动交换；无效交换自动换回并抖动；三连检测横纵各扫一遍，消除后逐列下落补位、循环直到无三连；无可行步自动洗牌重排（保留种类分布，保证无三连且有步可走），底部「重排棋盘」手动触发同样逻辑不扣步数。「新游戏」重开当前关。存档 `xz.match3.ios.v1 = {lv, best:{关卡:最高分}}`，刷新续上关卡与各关最佳。棋盘尺寸 `measure()` 写 `--m3-cell`（26~56px，393 实测 44px），`ResizeObserver` 重算。
- **国际象棋**（2026-12-18 新增，仅手机端；`chessScr()/initChess()`，`#scr-chess`，类名前缀 `ch-`，样式在 `ios26.css` 末尾）：人机对战，玩家执白、AI 执黑，慢玩无计时。**规则完整**：王车易位（含过路受攻判定）、吃过路兵、兵升变（弹「后/车/象/马」四选）、将军/将杀、逼和、50 回合、三次重复、子力不足判和；引擎 `ChessEngine` 64 格字符棋盘（大写白/小写黑），走法生成已过 perft 标准局面（初始局面 d1~d4 = 20/400/8902/197281；Kiwipete d3=97862；含易位/升变/过路兵共 6 个局面全对）。**AI**：材料+位置表评估（残局换王表）+ alpha-beta + 静态搜索（吃子/升变）；三档「简单=1 层大随机（会送子）、普通=2 层、困难=3 层」；根节点对每步用全窗口求精确分再取最优（margin 70/25/8 内随机），**踩坑**：最初根节点沿用收紧后的 alpha 传 `-alpha` 作上界，败着会回传上界与最佳分并列，导致随机挑到非最佳步（实测困难档有 Qg2# 却走 Qb3），改全窗口后修正。**交互**：点己方棋子选中（蓝框+微抬升），可走空格显示圆点、可吃敌子显示圆环；上一步与易位时车的位置**蓝色虚线框**高亮（2026-12-18 圣上嫌黄底不好看，由黄色底改为 `inset:3px` 的 2px 蓝色虚线 `rgba(47,79,146,.78)`）；被将军时**王棋左右抖动一下**（`shakeKing()` 在 `doMove()` 重绘后调用：只对当前被将一方的王挂 `.shake` 约 0.5s，`ch-shake` 关键帧 ±4px 摆动并微转 ±5°，不随每次选子重绘重复抖；原红晕 `.ch-sq.chk::before` 已删）且状态胶囊变红；顶部难度分段（切换即存档、下一步生效）+ 状态胶囊（轮到你走棋 / AI 思考中… / 将军！该你应将 / 结果），提示行 + 回合数；底部「悔棋」（一次退回双方各一步并取消 AI 思考与升变弹窗，结算后也可悔棋）与「新对局」。**造型**：Cburnett 经典矢量棋子（Colin M.L. Burnett 作，CC BY-SA 3.0，维基百科 / lichess 同款）白黑各 6 枚内联进 `CH_PIECES`（零外部请求，最重一枚 <1KB）；最初手绘极简剪影被圣上嫌太抽象，当天整套替换为 Cburnett；随后圣上又指出「有点平」，同日加微立体皮肤：加载时一次性改写 `CH_PIECES`（白子 `fill="#fff"`→`url(#ch-gw)`、描边 `#000`→`#2a3852`；黑子外包 `<g fill="url(#ch-gb)">` 承接默认黑填充、`fill="#000"`→`url(#ch-gb)`、描边 `#000`→`#7f8fab`、细节 `#ececec`→`#cfd9ea`），`chessScr()` 输出隐藏 `<svg class="ch-defs"><defs>`（竖向渐变 `ch-gw` 白 `#fff→#b3c4de`、`ch-gb` 黑 `#4e5d79→#121927`，滤镜 `ch-3d` 用 feSpecularLighting 左上(azimuth 225)柔和高光、k3=0.42 叠加），CSS `.ch-pc svg { filter: url(#ch-3d) }`，保留外层 drop-shadow 与选中抬升。棋盘格 `--ch-cell` 由 `measure()` 按可用空间算（30~56px，393 实测 44px），`ResizeObserver` 重算；浅格 `#e9eef6` / 深格 `#8ea2c6`，选中/上一步/可走点/可吃/将军均为伪元素高亮层。存档 `xz.chess.ios.v1 = {d: 1|2|3}` 只记难度（默认 2 普通）。验收（CDP 真实触控）：主屏 19 枚、开局 32 子、e2-e4 后 AI 应答、悔棋回开局、非法落点无效、换选/取消、O-O 易位（王 g1 车 f1）、吃过路兵（d5 清除）、升变弹窗四选（升后并将军，AI 应将）、Ra8# 将杀胜、逼和、困难档 AI Qg2# 被将杀、结算后悔棋、320/375/390/430 四档无溢出，全程 0 报错。 图标 `os/icons/chess.svg` 于 2026-12-18 重绘：浅灰圆角板上 3×3 灰蓝棋盘（深格渐变 `#7b90bb→#55709f`、浅格 `#f2f5fb`），中间叠游戏内同款 Cburnett 白骑士（渐变 `#fff→#b3c4de`、描边 `#2a3852`、下落投影），缩到 64px 仍清晰；`mobile.html` 引 `?v=20261218-2`。
- **中国象棋**（2026-12-18 新增，仅手机端；`xiangqiScr()/initXiangqi()`，`#scr-xiangqi`，类名前缀 `xq-`，样式在 `ios26.css` 末尾）：人机对战，玩家执红先行、AI 执黑，慢玩无计时、可悔棋。**规则完整**：马蹩腿、象塞眼不过河、炮隔子吃、兵过河横走、士斜走九宫一格、将帅不出九宫、将帅对脸（飞将）；将死与困毙（未被将但无子可走）均判负；60 回合无吃子与三次重复局面判和。引擎 `XiangqiEngine` 90 格字符棋盘（大写红/小写黑，`index = r*9+c`，行 0 黑底线在上、行 9 红底线在下），`isAttacked()` 用定向扫描（四向射线查车/炮/对脸 + 马/兵/士/象/将反查），走法生成经 perft 标准数校验（初始局面 d1~d4 = 44/1920/79666/3290240，深度 4 约 0.9s）；`fromText()` 仅作本地残局调试。**AI**：子力（将 6000/车 900/炮 450/马 400/士 200/象 200/兵 100）+ 位置表（兵过河递进、马炮车居中过河、象中象位、士中士位、将帅离底线扣分）+ alpha-beta + 静态搜索（只延伸吃子、限 8 层）；三档「简单=1 层大随机（margin 80）、普通=2 层（margin 20）、困难=3 层（margin 6）」，根节点全窗口求精确分；桌面实测困难档开局约 0.29~0.35s，中局 0.06~0.12s。**踩坑**：初版将帅/士/象位置分全为 0，普通档 AI 在无威胁时把将走出底线（同分被随机挑中）；补「将帅离底线扣分 + 士象原位/中心小加分」后正常出子与对攻。**交互**：点己方棋子选中（蓝色圆环 + 微抬升），可走空点蓝点、可吃敌子蓝环；上一步**蓝色虚线框**（与国际象棋统一）；被将军时帅/将 `.shake` 抖动约 0.5s、提示行变红「将军！你的帅正被攻击，必须应将」且状态胶囊变红；顶部难度分段（切换即存档、下一步生效）+ 状态胶囊（轮到你走棋 / AI 思考中… / 将军！该你应将 / 结果），提示行 + 回合数；底部「悔棋」（一次退回双方各一步，结算后也可悔；仅调试残局起始即 AI 回合时悔棋后会续走 AI）与「新对局」。**造型**：暖木渐变棋盘 + SVG 线稿 `xqBoardSvg()`（横 10 条、竖 9 条且内侧 7 条在楚河汉界断开，九宫斜线，炮位/兵位十字花，外框加粗，楷体「楚 河」「汉 界」），上层 9×10 透明按钮格；棋子为象牙底圆子（径向渐变 + 内圈刻线 `::before` + 底部厚度阴影），楷体红 `#b8382c` / 黑 `#232830` 汉字（帅仕相马车炮兵 / 将士象马车炮卒）。格径 `--xq-cell` 由 `measure()` 按 9×10 比例取宽高较小者（24~48px；393 实测 39px→351×390，430 43px，375 37px，320 31px），`ResizeObserver` 重算。存档 `xz.xiangqi.ios.v1 = {d: 1|2|3}` 只记难度（默认 2 普通）。图标 `os/icons/xiangqi.svg`（浅灰圆角板 + 暖木棋盘格子线 + 红「帅」圆子，`?v=20261218-1`）。验收（CDP 真实触控）：主屏 20 枚 + Dock 4 枚、开局 32 子、选马/走子后 AI 应答、悔棋退回、难度切换写 `{d:3}` 且重载持久化、双车将死（将死！你赢了）、困毙（困毙！你赢了）、困难档 AI 双车杀（被将死了 / 被困毙了）、走子将军抖将 + 蓝色虚线框（`dashed 2px rgba(47,79,146,.8)` / 背景透明）、人类被将军红胶囊且只显示解将着法（帅吃车 + 帅平，不能对脸去 (9,3)）、320/375/390/393/430 五档无溢出无裁切（提示/回合不截断，主屏 320 末排底 426 < Dock 468，430/393/375 末排底 534/534/502）、23 键老存档迁移把 xiangqi 插回 chess 之后第 16 位且 Dock 仍 4 枚，全程 0 报错。
- **两款象棋将杀抖动与可吃环修复（2026-12-18，`ios26.css`/`apps.js` 戳 `20261218-20`，`ST_VER` 同步）**：`ios/apps.js` 里 `initChess()` / `initXiangqi()` 的 `paint()` 全量重设 `className`，把 `doMove()` 刚挂上的 `.shake` 刷掉——将杀走完 `finish()` 再 `paint()` 时王/将不抖；照桌面版修法用 `shakeSq` 记住抖动格，`paint()` 重建 class 时补回 `.shake`，`clearShake()` 在 `undo/newGame` 清掉（timer 到点同步清 `shakeSq`）。同轮把手机端 `.xq-pt.cap::after` 的 `inset: 7%` 改 `1%`（86% 环整圈被 88% 棋子盖住，与桌面版一致）。验收 CDP 真实触控 17/17、0 报错：393 档两条确定性将杀线（中国象棋 炮64→28→31→70→25→25→22、国际象棋 1.e4 2.Qh5 3.Bc4 4.Qxf7#）将死后 `.shake` 仍在（格 4）、悔棋后清零；可吃环计算 inset 0.375px、每边露出约 2.3px；430/393/375/320 四档棋盘不溢出。截图 `_xq_fix_mobile_*.png` / `_ch_fix_mobile_win_393.png`（未入库）。
- **连连看**（2026-12-18 新增，仅手机端；`lianlianScr()/initLianlian()`，`#scr-lianlian`，类名前缀 `llk-`，样式在 `ios26.css` 末尾）：慢玩无计时，点两张相同水果牌，连线拐弯 ≤2 次即可一起消掉；提示 / 重排不限次，可重开本关。**规则（`LlkEngine`）**：盘面用 (rows+2)×(cols+2) 的「环」坐标（最外圈恒为空，连线可绕出盘外一圈）；`findPath` 先试 0/1 拐点（`route1`：直连 / 两个直角候选点），再让第一段沿起点行列走到任一空格 p、由 p 用 `route1` 连到终点（合计 ≤2 拐点）；已用独立 0-1 BFS 穷举对拍 5742 个随机小盘面（可达性完全一致、返回路径逐段合法性校验 0 错）。开局 `makeBoard` 每种图案成对放入、要求至少一对可连；`shuffleTiles` 只换图案不动位置、重排后保证有可连对；每次消掉后 `findPair` 无解即自动重排并提示。**关卡 `llkSpec(lv)`**：第 1 关 6×8/6 种（48 张·24 对）、第 2 关 7×8/7 种（56 张·28 对）、第 3 关 8×8/8 种、第 4 关 9×8/9 种、第 5 关 10×8/10 种（80 张·40 对），第 6 关起保持 8×10、图案逐步加到 12 种。**交互**：点第一张选中（抬升 + 蓝环），再点同款且可连 → 画 3.2px 蓝色折线（0.15s 画出、0.27s 后淡出；`GAP=0.32` 格的舞台留白让绕盘外的线也可见）+ 两张依次 pop 消失、顶栏「剩余 / 已连」即刻更新；点不同图案改选新点的；点同款但被挡住 → 两张一起轻抖 + 提示「这两张连不上，换一条路试试」并保留原选中；已消掉的格子不再响应。顶部三胶囊（第 N 关 / 剩余 n 对 / 已连 n 对）+ 提示行（默认「点两张相同图案，拐弯不超过两次就能连掉」+ 右侧总对数「共 n 对」）；底部「提示」（找出一对可连并金色脉冲 2.2s）「重排」「重开本关」。全部消完 → 遮罩「过关！」，副标题「第 N 关 · 一共连了 X 对 · Y 种图案」，「下一关」/「再玩一次」；遮罩放在 `.llk-board-wrap` 内、定位到 wrap 全幅（`inset:4px`），**不要**放回 `.llk-board`（小盘面会裁切卡片——验收时踩到过）。存档 `xz.lianlian.ios.v1 = {lv: 下一关关卡号, cleared: 已通过最高关}`：过关时 `savedLv=lv+1` 落盘，选「再玩一次」回当前关但不回退已解锁进度；刷新后直接接着 `savedLv` 关。图案 12 种水果 emoji（🍎🍊🍋🍇🍉🍓🍑🍒🥝🍍🥥🍌，字体回退 Apple/Segoe/Noto Color Emoji），象牙色圆角牌面（上亮下暗 + 底部厚度阴影），棋盘底板蓝灰；格径 `--llk-cell` 由 `measure()` 按 `(cols+0.64)×(rows+0.64)` 取较小者（22~56px；实测 6×8 关卡 430/393/375/320 = 56/54/50/39，8×10 关卡 = 46/42/40/31）。图标 `os/icons/lianlian.svg`（浅灰圆角板 + 四张象牙牌：两张苹果由蓝线相连，柠檬、葡萄各一；`?v=20261218-1`；**踩坑**：0 宽竖线挂百分比区域滤镜会被裁成空区域看不见，故连线不挂滤镜）。验收（CDP 真实触控，全程 0 报错）：交互/规则 27/27——初始 48 张 24 对、选中/取消/换选、真实连掉一对（折点含绕盘外坐标 `-0.32`）、被围死的同款抖动 + 保留选中、绕盘外连线、提示发光且点的掉、重排保集合且有可连对、2×2 对角死局消掉后自动重排、三对清空过关（遮罩/副标题/提示与重排置灰）、存档 `{lv:2,cleared:1}`、再玩一次不回退、下一关 8×7/56 张、重开本关清零、重载续第 2 关、关于页当时 21 枚/13 个、设置页当时 25 枚（连连看上线时记录；推箱子上线后为 22 枚/14 个、26 枚）；响应式 19/19——430/393/390/375/360×640/320×568 当时主屏 21 枚不压 Dock，第 1 关与第 5 关（8×10）棋盘/胶囊/提示/按钮均不裁切不溢出；24 键老存档迁移 `lianlian` 插回 `xiangqi` 之后第 17 位；去钩子后真实点击复验 7/7（选牌、连线、提示、重排、0 报错）。
- **推箱子**（2026-12-18 新增，仅手机端；`sokobanScr()/initSokoban()`，`#scr-sokoban`，类名前缀 `sb-`，样式在 `ios26.css` 末尾）：慢玩无计时，把全部木箱推到绿色圆点；方向键（4 枚圆角键）或直接在棋盘上滑动（位移 >24px 判一次方向）走路。**规则（`SokoEngine`）**：`parse()` 把 ASCII 关卡图解析为字符地格 + 箱子数组 + 目标集合，`step()` 按方向移动一格，遇到箱子时其前方必须是空地且无另一只箱才能推；不设死局判定，玩家可随时 `撤销一步`（每步存完整快照，回退步数/推箱次数）或 `重开本关`。撞墙不算一步；箱子前面被墙/箱挡住时计数不变并提示「箱子推不动：前面有墙或另一个箱子」。**关卡 `SOKO_LEVELS`**：16 关手工小图（1~2 箱入门 → 3~4 箱带墙），全部经独立 BFS 求解器验证可解，步数 1/1/4/5/6/7/9/9/10/11/13/15/16/16/16/21；浏览器上逐关跑过解法路径 16/16 全绿。**交互**：顶部四胶囊（第 N 关 / 步数 / 推箱 / 剩 n 箱）+ 默认提示「方向键或滑动棋盘移动，把箱子推到圆点上」+ 右侧「共 16 关」；底部 D-pad（上/左/下/右）+ 撤销一步 + 重开本关。全部箱子归位 → 遮罩「过关啦！」/第 16 关为「全部通关！」，副标题「第 N 关 · X 步 · 推箱 Y 次…」，「下一关」/「再玩一次」；第 16 关过关后存档 `lv` 回到 1 重新一轮、`cleared` 保留 16。存档 `xz.sokoban.ios.v1 = {lv: 下一关关卡号, cleared: 已通过最高关, best: {关号: 最少步数}}`，过关即落盘、刷新后接着 `savedLv` 关。格径 `--sb-cell` 由 `measure()` 取可用宽高的较小者（28~68px）；地格象牙色、墙灰蓝微立体、木箱橙棕十字木条（归位变绿）、小人黄帽蓝工装，棋盘外设蓝灰底板；六档实测 22 枚主屏末排底 642/642/642/548/460/448 不压 Dock，第 1 关与第 16 关棋盘均不裁切不横溢。
- **整盘放大选点**（现仅五子棋使用；围住小猫曾用后已废，见下条）：第一下点空位只放大——棋盘以锚点为中心整体 `translate+scale`（锚点蓝圈脉冲，顶栏胶囊换提示＋「取消」小按钮），放大后所见即所得、点哪落哪并自动复位；点棋盘外空白/取消/新局/悔棋/返回/结算均复位；放大态不写存档。平移量夹在「放大后仍盖满容器」区间防露底，用未变换前的 `getBoundingClientRect` 亚像素值计算，缩放系数 `k` 向上取整（用 `offset*` 取整会在 320 小屏右下角差 0.85px 露缝）。
- **围住小猫改为直戳**（2026-12-16 圣上定）：它要连续落子，每步放大再回弹会晃眼。盘面 11×11→**9×9**、格径放大（430/393/390/375/320 实测格径 37/34/33/32/27px），点一下直接落路障；初始路障按面积缩放为 8/7/5/3；`.cc-cell::after` 把行内缝隙并入点击热区。**坑**：`measure()` 必须按整数 `s/gap` 实算总宽高并四周留 4px 余量——浮点公式 + `round` 会让 390 屏总宽 364.5 超出棋盘区 362，左右外圈被裁 1px＋投影。
- **五子棋层级坑**：网格线层 `z-index:1` 曾压在未设层级的棋子上，已给 `.gm-pieces` 补 `z-index:3`（桌面 `os/miniapps.css` 同源一并修）。
- **临时态复位**：难度切换、新局、返回、结算都要清掉放大态/选中态/定时器；结算后棋盘点击应无效。
- **纸牌 solitaire 暂不移植**（2026-12-16 评估后圣上定「先不做」）：竖屏 7 列在 393/375/320 宽下牌面只有 47/44/38px，叠牌露边仅 17/16/13px，中段选牌达不到 44pt 触控标准；玩法虽是点选式无拖拽，但牌面素材约 300KB 还得另做懒加载。桌面版不受影响。


- **直升飞机**（2026-12-21 新增，仅手机端；改编自 `iweb/game-new/yx/zsfj`，源码为原生 Canvas + 触控的小游戏；`heliScr()/initHeli()`，`#scr-heli`，类名前缀 `h-`，样式在 `ios26.css`）：玩家飞机固定在画布左侧 26% 处，**按住上升 / 松开下落 / 双击加速**，上下两条岩壁各自正弦摆动、中间随机出现岩石柱（上/中/下三档位置），撞岩壁或岩石即坠机结算；存活时间计分。**三档难度**（简单/普通/困难，默认简单）——只调下落速度 `fall`、重力 `g`/升力 `lift`、岩壁摆动幅度 `amp` 与基础宽度 `wall`、岩石生成间隔 `rockGap` 与高度 `rockH`，顶部难度分段切换即按新参数重开并停在 ready；难度切换与最高分都写存档。**关卡体系**：每躲过 5 根岩石（`ROCK_PER_LV`）过一关，共 10 关（`GOAL_LV`）通关——岩石右缘完全越过飞机左缘即记 `r.passed` 并 `passRock()` 累计，关卡进度条 `.h-level`（当前关/总数 + 进度 + 再躲几根）实时刷新，过关弹「第 N 关」浮层；难度档是「起步难度」，关卡每升一级在 `getParams()` 里阶梯式加难（速度上限 `spdCap` +0.085/关封顶 0.85、岩壁摆动 `amp` +0.004、宽度 `wall` +0.006、岩石间隔 `rockGap` ×(1−0.05) 封顶 0.55、高度 `rockH` +0.008 封顶 0.08），均封顶避免不可玩；完成第 10 关弹通关遮罩（「恭喜飞越全部 10 关」+ 得分 + 最高关卡），两个按钮「继续挑战」（进无尽模式 `endless=true`，关卡继续往上叠、不再弹通关）与「再飞一次」（level 重置 1）；关卡用 `level/passed/endless` 状态，存档扩展 `maxLv`（历史最高关卡）与 `cleared`（通关标记），兼容旧 `{best,d}`。**纯 Canvas 代码绘制**（机身/旋翼/滑橇/岩壁纹理/云/岩石均代码画出，不依赖原版 png/jpg 图片），画布按 `stage.clientWidth` 自适应、宽高比 1.42、dpr≤2 缩放；`visibilitychange` 与离开屏自动暂停（loop 里 `!el.classList.contains('open')` 守卫）；开场提示点「开始飞行」起跑。存档 `xz.heli.ios.v1 = {best, d, maxLv, cleared}`（兼容旧 `{best}` / `{best,d}` 缺字段默认 d=1、maxLv=1、cleared=false）。图标 `os/icons/heli.svg`（自绘直升机）。验收 CDP 真实触控 31/31、0 报错：默认简单档、切困难 `{d:3}` 且写存档、按住上升/松开后重力下落（含惯性上冲再回落）、暂停/继续、长按撞壁坠机结算写 best、再飞一次清零；430/393/375/320 四档画布不溢出、宽高比 1.42；三档难度均可用。关卡验收 CDP 44/44、0 报错（用 URL `?hltest=1` 暴露只读 `window.__hlTest` 钩子：info/pass/crash，正常访问不存在）：躲 4 根不过关/进度 80%、第 5 根过关到 lv2、推进到 lv10 存档 maxLv、第10关躲满触发通关遮罩且 cleared 落盘、继续challenge进无尽到 lv11、坠机结算带「无尽第11关」、再飞一次重置、刷新后 maxLv/cleared 保留、难度切换重置关卡；430/375/320 关卡条不溢出。截图 `_heli_*.png` / `_heli_lv_*.png`（未入库）。

- **飞机大战**（2026-12-21 新增，仅手机端；改编自 `iweb/game-new/yx/dfj`，源码为 DOM + jQuery + 一堆图片；本项目改为纯 Canvas 代码绘制；`planeScr()/initPlane()`，`#scr-plane`，类名前缀 `p-`，样式在 `ios26.css`）：经典雷电式纵版射击——玩家飞机在画布底部 82% 处，**拖动飞机跟随手指移动**（相对位移避免瞬移、限制在画布内）、**自动双发**子弹向上、小/中/大三档敌机从顶部随机 x 下落（大/中机轻微左右摆动），子弹命中敌机扣血、血尽爆炸计分（100/500/1500），敌机（判定框收缩）撞到玩家即坠机结算；大/中机带血量条。**三档难度**（简单/普通/困难，默认简单）——调敌机下落速度 `fall`、生成间隔 `spawnGap`、发弹间隔 `fireGap`、血量倍率 `hpMul`，顶部难度分段切换即按新参数重开并停在 ready。**关卡体系**：每击落 8 架敌机（`KILL_PER_LV`）过一关、共 10 关（`GOAL_LV`）通关——命中血尽时 `passKill()` 累计，关卡进度条 `.p-level`（当前关/总数 + 进度 + 再击落几架）实时刷新，过关弹「第 N 关」浮层；难度档是「起步难度」，关卡每升一级在 `getParams()` 里阶梯式加难（下落速度 ×(1+0.09/关) 封顶 1.9、生成间隔 ×(1−0.05/关) 封顶 0.55、血量 +1/2 关封顶 +3），均封顶避免不可玩；完成第 10 关弹通关遮罩（「恭喜飞越全部 10 关」+ 得分 + 最高关卡），两按钮「继续挑战」（进无尽 `endless=true`，关卡继续叠、不再弹通关）与「再战一次」（level 重置 1）；关卡用 `level/kills/endless` 状态，存档扩展 `maxLv`（历史最高关卡，无尽也算）与 `cleared`（通关标记），兼容旧 `{best,d}`。**纯 Canvas 代码绘制**（战斗机/三档敌机/子弹/爆炸粒子/星空均代码画出，不依赖原版 gif/png；玩家战机为银白机身+后掠蓝翼+红尾翼+双垂尾+进气口+玻璃座舱+翼尖航行灯+双色尾焰；敌机三档造型各异：小型青绿三角侦察机、中型橙带引擎吊舱与挂弹、重型紫带装甲线/双垂尾/引擎吊舱/挂弹；三档均按原版素材朝向绘制——机头尖朝下、主翼后掠（翼尖朝后上方）、水平尾翼与尾焰在顶部向上喷，均带渐变描边高光，中/大机血量条在机头下方），画布按 `stage.clientWidth` 自适应、宽高比 1.5、dpr≤2 缩放；`visibilitychange` 与离开屏自动暂停（loop 里 `!el.classList.contains('open')` 守卫）；开场提示点「开始战斗」起跑。存档 `xz.plane.ios.v1 = {best, d, maxLv, cleared}`（兼容旧 `{best}`/`{best,d}` 缺字段默认 d=1、maxLv=1、cleared=false）。图标 `os/icons/plane.svg`（192×192 圆角底板 rx40 + 深蓝星空渐变背景 + 投影滤镜，与其他 app 图标统一风格；俯视战斗机：银白机身+蓝色后掠翼+红尾翼+玻璃座舱+橙黄尾焰）。验收 CDP 48/48、0 报错（URL `?pltest=1` 暴露 `window.__plTest` 钩子：info/kill/crash/spawn/move，正常访问不存在）：默认简单档、关卡推进（7 架不过关/进度 87.5%、第 8 架过 lv2）、真实触控拖动飞机（右移+上移+边界约束）、自动双发且击落计分、暂停冻结分数、推进到通关遮罩且 cleared/maxLv 落盘、继续挑战进无尽到 lv11、坠机结算带「无尽第11关」、再飞一次重置、刷新后 maxLv/cleared 保留、难度切换重置关卡；430/375/320 三档画布不溢出、宽高比 1.5。截图 `_plane_*.png`（未入库）。
- **驴子跳**（2026-12-21 新增，仅手机端；改编自 `iweb/game-new/yx/lzt`，原版是 480×800 多 canvas + 自研小引擎 + 12MB 图片/音频；本项目改为纯 Canvas 代码绘制、不引原素材；`donkeyScr()/initDonkey()`，`#scr-donkey`，类名前缀 `d-`，样式在 `ios26.css` 的 `.scr.donkey` 段）：Doodle Jump 式往上踩云——小驴起点在画布底部 74% 处，**按住屏幕左/右半边**左右移动（带加速 `VXACC=0.0027` 与惯性 `VXFRIC=0.0032`，滑到另一半换向；左右穿屏），**踩到云朵自动弹起**（起跳初速 `V0=0.86` 逻辑 px/ms，重力按难度 G=0.0024/0.00255/0.0027 → 跳高约 154/145/137 逻辑 px）；相机只升不降（脚底到屏高 40% 时上移），掉出屏幕底即结算。**云朵平台三型**：普通云（奶白/奶油/淡青三色 + 顶部蓬松凸起）、**易碎云**（淡橙带裂纹，踩一次即碎、下坠淡出后回收）、**移动云**（淡紫带左右箭头，屏内来回移动，随难度/关卡加速）；开局前 3 块必为普通云（好踩）。**道具三种**（新云 5~16% 概率带一个，难度越高越少）：弹簧（踩中弹起 vy=-1.62 → 约 3.5 倍跳高，用完留在云上压扁）、火箭（1000ms 持续升空 vy=-0.95，脚底双喷焰）、气球（1300ms 缓速升空 vy=-0.6，头顶飘红气球）；踩云冒烟尘粒子、碎云溅碎片粒子。**三档难度**（简单/普通/困难，默认简单）为起步档：平台间距 `gMin/gMax`（60~88 / 66~98 / 70~104）、重力 G、移动云/易碎云概率与移速、道具率。**关卡体系**：每爬 900 米（`RISE_PER_LV`，1 逻辑 px = 1 分 = 1 米）过一关、共 10 关（`GOAL_LV`）通关——顶部关卡进度条 `.d-level`（第 N/10 关 + 进度 + 还差几米），过关弹「第 N 关」浮层 `.d-lvup`；`lvParams()` 关卡阶梯加难（间距每关 +1.1/+1.4 封顶 +10/+13 且 `gMax` 硬顶 122、移动/易碎概率升封顶 0.26、移速封顶 ×1.45、道具率降封顶 -0.03，保证跳得上去）；完成第 10 关弹通关遮罩 `.d-win`（「登顶啦！」+ 得分 + 最高）两按钮「继续往上」（进无尽 `endless=true`，关卡继续叠、不再弹通关）与「再跳一次」；**天色随高度渐变**：晨蓝 → 高空深蓝 → 星夜（太阳淡出、星星淡入、远山随相机下沉、背景装饰云慢速视差）。**纯 Canvas 代码绘制**：小驴为矢量正面卡通驴（棕身奶白肚皮、长耳随速度后飘、红鬃毛三撮、奶白大嘴鼻孔 + 咧嘴白牙、眼珠看移动方向、手臂跳跃上扬、尾巴摆动、落地压扁回弹；火箭/气球有专属外观）；画布高 `H = min(W×1.5, max(W×1.05, innerHeight−336))`：高屏 1.5 比例（393 宽时 333×500），矮屏 375×667 / 320×568 自动收缩不吃掉底栏；`visibilitychange` 与离开屏自动暂停；开场遮罩点「开始跳跃」起跑。存档 `xz.donkey.ios.v1 = {best, d, maxLv, cleared}`（兼容旧 `{best}`/`{best,d}` 缺字段默认 d=1、maxLv=1、cleared=false）。图标 `os/icons/donkey.svg`（192×192 圆角底板 rx40 + 蓝天草地渐变 + 卡通驴头像：长耳/红鬃毛/白牙笑）。验收 CDP 66/66、0 报错（URL `?dktest=1` 暴露 `window.__dkTest` 钩子：info/setRise/place/input/addProp/addPlat/listPlats/crash，正常访问不存在）：初始 ready/默认简单/画布比例/预生成云；真实触控按住左/右半屏移动与朝向、松手惯性衰减；踩云自动弹跳、得分=上升米数、HUD 与进度同步；普通云弹起（vy≈-0.73）、易碎云碎裂并回收、易碎云仍弹起、移动云左右移动；弹簧大跳（vy≈-1.37）且标已用、火箭持续升空并恢复、气球缓速升空；850 米不过关 / 905 米过第 2 关弹出浮层并落盘 maxLv=2；8990 米第 10 关未通关 / 9000 米通关遮罩 cleared/maxLv=10；继续往上进无尽到第 11 关；刷新后 best/cleared/maxLv 保留；掉出屏幕底结算、再跳一次重置、暂停冻结、继续恢复、运行中重新开始重置；切困难停 ready 并重置落盘 d=3、困难档可正常爬升；430/375/320 三档自适应不溢出。截图 `_dk_*.png`（未入库）。
- **跳一跳**（2026-12-21 新增，仅手机端；改编自 `iweb/game-new/yx/tyt`，原版是 Egret/TypeScript 工程 + 图片素材；本项目改为纯 Canvas 代码绘制、不引原素材，但**配色与比例对齐原版素材**：`tytScr()/initTyt()`，`#scr-tyt`，类名前缀 `t-`，样式在 `ios26.css` 的 `.scr.tyt` 段）：经典「按住蓄力、松手起跳」——淡薰衣草底 `#f6f7fe→#e7eaf8`（取自原版 bg.jpg）+ 原版三色等距方块（橙 `#f5803a/#b8602b/#d77033`、青柠 `#baf044/#6c8b27/#8fb834`、灰 `#c2c2c2/#949494/#c4c4c4`，顶面纯色平顶不加中心点，第三轮起加极淡左亮右暗光泽 + 顶沿白色高光细边 + 侧面上亮下暗渐变 + 方块底部地面柔影；相邻三块不重色，橙→青柠→灰自然轮换；顶面菱形 `hh=0.575·hw`、厚度 `bh=0.62·hw` 对齐原版贴图 134:77:82）+ 深靛蓝棋子小人（对齐在线版 easegame「hold-and-jump」的棋子、参考原版 piece.png 48×130：圆头 + 细颈 + 圆锥裙摆的棋子形，无五官；高 76S，头球 r=10.5S，裙摆最宽处半宽 bw=13S（全宽 26S）≈ 方块全宽（136S）的 0.19、高 ≈ 方块全宽 0.56、宽高比 0.34；**底部为圆弧圆润收口**（不是硬切平底：裙摆最宽处在 y=-9S，往下是半椭圆下弧 `ellipse(0, yb, bw, ry=9.5S, 0, Math.PI, 0, true)`，最低点 y=+0.5S；细颈 `rn=4.8S` 在 y=-57S 被头球盖住），圆润的圆脚整只坐在方块上；脚下阴影 rx 12.8S、扁率 0.36、偏移 +1.6S 更贴地；横向渐变 + 上亮下暗体积光影 + 头球左上柔光 + 身体左缘弧光；第三轮起压扁/拉伸由弹簧驱动，不再死比例缩放）。方块沿斜向 `tanθ=0.55`（约 28.8°）左右交替随机生成，基准点 `dir>0` 时 x=0.24W、`dir<0` 时 x=0.76W，y=0.72H（原版 180/640、505/640、808/1136），相机 260ms easeOutCubic 平移归位。**蓄力**：按住画布 `power += vc × dt`，上限 `dMax × 1.18`，小人压扁、画布底部力度条绿→红，蓄力 <4S 松手视为误触取消。**起跳**：落点 = 当前站位 + 方向 × power，抛物线（拱高 `54S + min(120S, power×0.32)`）伴空翻，飞行 `380 + min(260, power×0.8)` ms。**Q 弹变形（第三轮新增，对齐在线版手感）**：方块与棋子各带一根欠阻尼弹簧（半隐式欧拉，`BLK_K = 0.00050 / BLK_C = 0.011`：ω≈0.022/ms、周期≈280ms、ζ≈0.25；`FIG_K = 0.00137 / FIG_C = 0.0207`：ω≈0.037/ms、周期≈170ms、ζ≈0.28）。**方块**压缩量 `z`（+ 压扁 / − 拉伸，夹在 `[-0.22, 0.30]`）：蓄力时当前方块目标 `0.17 × (power/maxPower)^0.9`，顶面变宽变扁（横向 ×(1+0.32z)）、厚度 ×(1−0.82z)、底边钉住不动，顶面下沉 `0.62·hw·0.82·z`（`blockDrop()`，棋子脚底跟着沉下去）；松手额外 `vz -= 0.0018` 回弹，过冲到负值 = 方块被拉高变窄；落地给目标方块 `vz += 0.0034` 冲击，踩扁后阻尼回弹。**棋子**压缩量 `pq`（+ 压扁 / − 拉伸，夹在 `[-0.32, 0.42]`；纵向缩放 `sq = 1 − pq`、横向 `1/√sq` 近似保体积）：蓄力目标 `0.34 × (power/maxPower)^0.85`，松手瞬间 `pv -= 0.012` 且空中目标 `-0.10`（实测过冲 `pq≈-0.294`，拉伸约 1.29 倍）；落地 `pv += 0.0065`（实测回弹峰值 `pq≈+0.09`）随后阻尼摇摆归零；阴影随压扁摊开、腾空缩小。落地同时溅起白色小尘点 `spawnDust()`（完美再叠金色粒子 `spawnSpark()`）。**落点判定**：`|dx|/hw + |dy|/(0.575·hw) ≤ 1` 即踩在顶面菱形内算成功（沿方向容差约 `0.582·hw`，简单/普通/困难方块全宽 136/130/122 逻辑 px ≈ 舞台 34%，简单档容差 ≈ 39.6 逻辑 px、时间窗 ±0.23s），否则自由落体（约 800ms 或掉出画布）结算。**完美中心**：`|dx| ≤ 0.20·hw` 记「完美」，连击 `+2/+4/+6/+8/+10`（封顶 +10，断连归零），金色粒子 + 「完美 +N」浮字（方块上方 96S 处）；非完美成功 +1。落点偏差保留为站位偏移，下一跳需自行补偿。**三档难度**（简单/普通/困难，默认简单）为起步档：`hw` 水平半宽 68/65/61（第三轮由 86/82/78 回调：方块过大时小人像根小棍，现方块全宽≈舞台 34%、棋子相应瘦高）、跳跃距离 `dMin~dMax` 108~188 / 132~216 / 150~240（均 ×S）、蓄力速度 `vc` 170/185/200 逻辑 px/s（原版 300px/s 按 640→393 等比 0.614 换算约 184，简单档再放慢到 170）。**关卡体系**：每成功跳 6 次（`JUMP_PER_LV`）过一关、共 10 关（`GOAL_LV`）通关——顶部 `.t-level` 显示第 N/10 关 + 进度 + 还差 N 跳，过关弹「第 N 关」浮层 `.t-lvup`；`lvParams()` 关卡温和加难（hw 每关 -0.8 封底 46、dMin +2.6 封顶 +24、dMax +2.4 硬顶 248、vc +4 封顶 260，保证方块始终够大且在屏内）；第 10 关满 6 跳弹通关遮罩 `.t-win`「通关啦！」两按钮「继续挑战」（进无尽 `endless=true`，关卡继续叠到 11…）与「再跳一次」。画布高 `H = min(W×1.5, max(W×1.05, innerHeight−336))`（393 宽 333×500，矮屏 375×667 / 320×568 自动收缩不吃掉底栏）；`visibilitychange` 与离开屏自动暂停，暂停时取消蓄力。存档 `xz.tyt.ios.v1 = {best, d, maxLv, cleared}`。图标 `os/icons/tyt.svg`（192×192 圆角底板 rx40 + 淡薰衣草底 + 橙/青柠等距方块 + 深靛蓝棋子）。验收 CDP 82/82、0 报错（URL `?tytest=1` 暴露 `window.__tyTest` 钩子：info/aim/recenter/setPower/jump/autoJump/crash，info 含弹簧量 pq/bz/nz，正常访问不存在）：初始 ready/默认简单/画布比例 1.5/目标块在画布内/基准位对齐；真实触控按住蓄力（power 增长）松手起跳落地命中中心 +2；6 连完美 2/4/6/8/10/10=40 分并过第 2 关弹浮层 maxLv=2；偏差 0.35hw 落上 +1 且连击归零；跳短 1.25hw / 跳过头 2.2hw 掉落结算；60 跳通关（580 分、cleared、maxLv=10、进度满）后继续挑战进无尽至第 11 关仍封顶可玩；三档 hw 58/55/52 递减且与设计值 68/65/61×S 一致（S=0.847）、难度落盘；暂停/继续/运行中重新开始不卡死；crash 结算最高分写入存档并重载保留；430/390/375×667/320×568 多档舞台与底栏在视口内、无横向溢出；**Q 弹（第三轮新增）**：真实触控蓄力中棋子压缩量 pq 由 0.051 递增到 0.159、脚下方块 bz=0.075（被压变形，非零）；松手后棋子过冲拉伸 pq≈-0.294、脚下方块回弹拉长 bz≈-0.059；落地瞬间棋子 pq=+0.092、落地方块 bz=+0.093（踩扁再回弹）；回弹衰减后 pq=0、bz=0.003 复位（|pq|<0.03 且 |bz|<0.02）。
- **合成大西瓜**（2026-12-21 新增，仅手机端；改编自 `iweb/game-new/yx/wddxg`——原版是 Cocos Creator 工程（引擎 chunk 3.2M + res 1.1M + src 236K ≈ 4.6M，还有 Google IMA/广告/微信跳转）；本项目不引任何原版素材与引擎，纯 Canvas 2D 矢量重绘，整段实现零外部资源约 37KB；`dxgScr()/initDxg()`，`#scr-dxg`，类名前缀 `dg-`，样式在 `ios26.css` 的 `.scr.dxg` 段，主屏 `data-act="dxg"`，图标 `os/icons/dxg.svg`）：**规则对齐原版正常档**（`wuDi=false / firstFruit=0 / extraScore=1 / fruitQTan=0.5`）——10 级水果 葡萄→樱桃→橘子→柠檬→猕猴桃→西红柿→桃子→菠萝→椰子→西瓜，半径取原版 720 宽舞台贴图半径的一半 `RW=[26,40,54,59.5,76,91.5,96.5,129,154,154]`，按 `S=W/333`、`kR=(inR-inL)/720` 得 `RAD[lv]=RW[lv]*kR`（393 实测 333 宽：10.5/16.2/21.8/24/30.7/37/39/52.1/62.2/62.2）；罐内几何 `wallW=7S`、`inL=14S+wallW`、`inR=W-14S-wallW`、`lineY=84S`、`inTop=lineY-54S`、`botY=H-10S`，挂起水果中心 `y=lineY-RAD-12S`、x 夹在罐内。**出果**：开局前 6 颗按原版 `startFruits=[0,0,1,2,2,3]`（第一颗 `firstFruit=0` 葡萄），第 7 颗起随机 0..4（`RAND_MAX=5`）；「下一颗」胶囊 `.dg-next` 显示下一颗矢量小图+名字，点一下随机换成不同的 0..4（最多试 8 次确保不同），不动当前挂起水果。**物理**（圆形刚体，`GRAV=2500×S`、弹性 `REST=0.10`、墙/地 `WALL_REST=0.08`、切向保留 `TANG=0.84` 模拟摩擦、速度上限 `2400S`、全局阻尼 0.15；每帧 3 子步 × 3 次碰撞迭代：重力→位置积分→墙/地夹紧→圆-圆位置修正 0.7 + 法向冲量（含恢复系数）+ 切向摩擦；新合成水果 `fix=6` 帧免碰、`bt=simT` 触发 0.24s `backOut` 回弹缩放）。**合成**：仅在第 0 子步第 0 次迭代检测「同级且都过冷却且重叠」→ `queueMerge` 标记 `dead` 并跳出内层，物理算完由 `resolveMerges()` 批次处理；`lv<9` → 在两者中点生成 `lv+1`（继承平均速度并 `−40S` 上抛、`fix=6`），飘字 `+（lv+1）`（结果 ≥8 用大号红字）；`lv==9`（两只西瓜）→ 两只消失 + `giant` 奖励动画 1.12s（0.18s `backOut` 放到 1.3 倍 → 晃动上浮 → 缩小淡出，金色径向光晕）+ 46 片彩带纸屑 + 大号 `+110`（`9+1+100`，对齐原版 border==9 分支），动画期间不锁操作；每次合成还有果汁粒子 `burst` 与白色扩散环 `pops`。**判负**：水果速度 `<46S` 持续 0.22s 记 `rest`（此后按 `pow(0.0004,dt)` 强阻尼）；**判负对齐原版 `testEnd()`（`lineNode.children[0].y - fruitHeigth < -20`）**：触底或碰到已落罐水果即置 `landed=true`（模拟原版「落入 fruitNode 才计入高度」，刚松手下落中不计入），取所有已落罐水果的最高顶端 `top = min(y−r)`，当 `top < lineY − 20*kR`（393 屏约越线 8.08px）时 `dangerT+=dt`，不要求水果静止（否则堆挤微动时永不结算），`>0.9s` → `gameOver()`（未越线时以 0.8/s 缓降避免瞬间清零）；`dangerT>0.12` 时提示文案 `.dg-tip.hot` 变红、警戒线加粗闪红。**状态机** `ready/run/pause/over`：开始遮罩「开始游戏」、结束遮罩「装不下啦 / 得分 X · 最高 Y / 再来一局」均只盖舞台 `.dg-stage`；「暂停/继续」切 `pause`（`stopLoop`、`dragging=false`，暂停中触摸画布无效）；`visibilitychange` 隐藏自动暂停；`ready/over` 时点暂停键等同开始；「重新开始」运行/暂停中先把 `score>best` 收敛进最高分再回 ready→start；`measure()` 在 run/pause 时直接重开。**布局与适配**：`H = round(min(w*1.5, max(w*1.1, innerHeight − stTop − 76)))`（`stTop` 为画布上方占位，用 `offsetTop` 累加——踩坑：屏幕刚打开带 `.zoom` 缩放动画，`getBoundingClientRect` 量到的偏小会让矮屏把 H 算大、整卡溢出视口）；`dpr=min(2,devicePixelRatio)`，矢量水果画一次存离屏 `sprite(lv)`；实测 393→333×500、430→338×507、390→330×495、375→315×408、320→260×295。**存档** `xz.dxg.ios.v1 = {best}`（仅最高分；重开/判负时刷新落盘，兼容坏档回 0）。**验收**：URL `?dxtest=1` 暴露 `window.__dxTest`（`info/setNext/setCur/movePend/drop/dropAt/spawn/clear/forceOver`，正常访问不存在）；`_dxg_test.mjs`（CDP 真实触控）**92/92、0 报错**——资源戳 `20261222-3`；主屏 28 枚（24+4 两屏）且 `tyt → dxg → doubao`，Dock 4 枚共 32；ready 态与几何（inL=21S / inR=W−21S / lineY=84S / botY=H−10S / 挂起距离 12S / 10 级半径与比例一致）；真实触控按下跟到 25%、拖到 72%、拖出右壁夹紧在罐内、松手掉落贴底静止且落点保持；前 6 颗挂起序列恰为 `[0,0,1,2,2,3]`、之后随机抽样 60 次全部 0..4（分布 10~13 次/级）；合成链 0→1 … 8→9 九组全部「只还原为 1 颗高一级、得分恰为 lv+1、飘字出现」、不同级（葡萄+樱桃）重叠不合成；两只西瓜 → 两只消失 +110 分、`giant` 动画约 1.12s 结束、彩带与飘字出现；8 颗大果堆成两列顶排越线 → 提示变红 → 约 0.9s 判负（实测首次进警戒到 over 900ms，且水果仍在微动时照常累计）→ 结束卡文案与画面冻结；暂停冻结 500ms（位置/速度逐字节不变）、暂停中触摸无效、继续后落底、结束态点暂停重开、判负时最高分自动收敛；重开清零、最高分 9→18 落盘显示与存档一致、「下一颗」连点 14 次次次不同且不动挂起、刷新后最高分保留、返回主屏再进入正常；430/390/375/320 四档无溢出、整卡与底栏在视口内、开始按钮可命中、真实触控拖动掉落静止、320 结束卡完整落在画布内。**踩坑**：① 类前缀初用 `d-` 与涂鸦板 `.d-start{display:none}` 撞车，开始按钮被隐藏点不到 → 全部改 `dg-`（`CONVENTIONS §5.2`）；② 矮屏高度公式用 `getBoundingClientRect` 会被开屏 zoom 动画坑（见上）；③ 320 矮屏标题「合成大西瓜」折成两行、饼图挤到 66px → `.g-brand` 改 `clamp(20px,7.4vw,32px)` + `white-space:nowrap`、`.g-score` `min-width:58px`；④ 合成后 `fix` 冷却与 `bt` 回弹要并存，否则两颗同时再碰会连爆或新果瞬间二次合成；⑤ 判负初版自加「静止 0.22s + 越线 1.1s」门槛，堆到溢出、顶部被裁切仍因微动不结算 → 改回原版 `testEnd` 阈值（越线 20 原版像素）且去掉静止要求，仅留 0.9s 缓冲 + `landed` 落罐标记防刚松手误判。截图 `_dxg_*.png`（未入库）。
- **召唤神龙**（2026-12-22 新增，手机端首发、同日补齐桌面端 `os/zhsl.js`；当晚按「不要画丑东西」反馈**推倒纯 Canvas 矢量重绘，改为整包嵌入原版**：改编自 `iweb/game-new/yx/zhsl`——原版 Cocos Creator 2.4.5 + DragonBones 5.6.300 工程约 5.6MB 含广告/统计。现 `ios/zhsl/` 47 文件约 5.4MB = `index.html` 精简壳 + `cocos2d-js-min.js` 引擎 + `main.js` / `src/settings.js` + `assets/{internal,main,resources}`（原生碎片贴图、骨骼/场景 JSON，未改画任何素材）；`zhslScr()/initZhsl()`，`#scr-zhsl`，类前缀 `zl-`，样式在 `ios26.css` 的 `.scr.zhsl` 段，主屏 `data-act="zhsl"`；主屏图标 `os/icons/zhsl.png`（192×192 非手绘：取原版游戏内 4 级小金鱼 `xiaojinyu` 的真实骨骼渲染帧，摆正居中裁方 → 156px 圆角海洋底 + 气泡，18px 边距 rx40 与同屏小游戏对齐；旧手绘金龙 `zhsl.svg` 已删）。**外壳**：`.zl-stage` 内 `<iframe class="zl-frame">`（默认隐藏，点开始才显示）+ `.zl-ready` 开始卡（4 难度 `.zl-diffbtn` + 当前档说明 `.zl-note` + 起手等级区 `.zl-lvbox`（三档普通 `hidden`、仅无敌档展开 `.zl-lvcap` + 9 起手 `.zl-lvbtn`）+ `.zl-start`）+ `.zl-bar` 重新开始；`launch()` 置 `frame.src='ios/zhsl/index.html?inv=<无敌档取 startLv，普通三档恒 1>&diff=<档>&_t=<时间戳>'`；`stop()`（MutationObserver 监 `.open`，屏幕关掉时）置 `about:blank` 停跑并回 ready 卡；「重新开始」直接重载 iframe。**去广告/去 prompt 壳（index.html）**：保留 `#splash/#loadingText/#GameDiv/#GameCanvas`；`window.prompt` 覆盖为返回 `?inv=`（默认 1）。它对应原版 `onLoad` 的 `levelReferral`「无敌级别」1 蝌蚪…9 蛟龙——原版只写 `playerNode.typeID = level` 给数值优势、`myFish` 仍是 `kedou`，所以选 3 级初始外观仍是蝌蚪（对齐原版，不是 bug）；`finishLoad/showMyAds/adBreak` 空实现，`noAdGoToScene` 照原版 ads.js 真正 `cc.director.loadScene(GameConfig.launchScene)`；动态插入 `cocos2d-js-min.js` 后 `window.boot()`。另：原版会 POST 同源 `/Service/Score|GamePv|Share/index` 上报成绩/PV，迁到本站后这些端点不存在；入口页把匹配这三类的 XHR `open/send` 吞掉（不发请求、不触发回调，原版回调为空操作或仅解析），避免 501/404 报错与控制台噪音。**难度档位**：`?diff=easy|normal|hell|god` → `window.__ZHD={hero,foe,cap}`，原版逻辑只注入乘子：`speedNum=400/zoomRatio*hero`（玩家）、`CreateEnemy` 的 `(200-15*typeID)/zoom*foe` 与 `CreateSingleEnemy` 的 `(200-10*typeID)/zoom*foe`（敌人速度）、`a>60/50/40/20*cap`（敌人上限）；四档 `easy 1.12/0.82/0.72`、`normal 1/1/1`（=原版）、`hell 0.94/1.22/1.30`、`god 1.40/0.55/0.60`（倍率为本项目设定，非原版数值）。**模式区分（2026-12-22 二次改）**：原版只有 `prompt("输入无敌级别")` → `playerNode.typeID = level`（1~9 起手），无锁血/无敌逻辑；此前三档普通也能选 1~9 起手 → 选 9 同样近乎无敌，第四档「无敌」成摆设。现 `index.html` 增设 `window.__ZHI = !!(diff==='god')`，`assets/main/index.3786c.js` playerJS 碰撞（全文件唯一 `JudgeSmallFish` 调用点）改为 `playerNode.typeID < i && !window.__ZHI && this.mainSelf.JudgeSmallFish()`：**无敌档锁血不会被任何鱼吃掉 + 独占 1~9 起手等级 + god 倍率；简单/普通/地狱固定 1 蝌蚪开局、隐藏并忽略起手等级、不锁血**。`xz.zhsl.ios.v1 = {startLv, diff}` 的 `startLv` 仅无敌档生效。验收 `_zhsl_mode_test.mjs` 38/38、320/375/390 卡不溢出（见桌面版条目）。**原版规则照搬未改**：玩家速度 400/zoom、开局 `CreateEnemy(60)` 60 条；敌人平时 `enemyAction` 随机巡游，仅 `jianceJS` 感知圈（tag=2）碰撞才 `ChasePlayer`（敌更大）/`EscapePlayer`（同级），`onCollisionExit` 恢复巡游；`enemyJS` tag 666/777 吃鱼；`judgePushArr/judgeIsChange` 同级 ≥2 且 ≥ 玩家级升级、`EatSmallAction2` 低级 3 合 1、`chooseBiggerFish` 掉级；进化链 1 蝌蚪→2 青蛙→3 乌龟→4 金鱼→5 锦鲤→6 电鳗→7 鲨鱼→8 鲸鱼→9 蛟龙→10 神龙；相机 zoom 1/.75/.65/.55/.45/.4/.3/.25；`rockerJS` 触摸摇杆（按下处为中心、`mainSelf.OffPos` 驱动 `CameraMove`）。旧矢量实现（`paintCreature`、`__zhTest` 钩子等）已整段删除，原「一靠近就追得比玩家快」「密集像小水箱」随之消失。**触控踩坑**：引擎 `registerSystemEvent` 只在 `capabilities.touches` 为真（检测 `window/document.ontouchstart`）时挂 touch 监听，`cc.sys.isMobile` 为真时又不挂鼠标监听——个别 WebView/模拟器缺 `ontouchstart` 会完全点不动；`index.html` 加载引擎前补 `window/document/navigator.ontouchstart = null` 兜底（真机本就有，无影响）。CDP 验收须 `Emulation.setTouchEmulationEnabled({enabled:true,maxTouchPoints:5})`。**离线缓存**：`scripts/gen_offline_list.py` 新增 `zhsl` 功能包（`walk_urls('ios/zhsl')` 47 项；清单 shell 70 + packs 244 = 314 项，`offline-list.js?v=20261222-13`）；`sw.js` 的 `findCached` 仅对 `/ios/zhsl/` 放宽 `ignoreSearch`，让带 `?inv&diff&_t` 的 iframe 入口页命中无参缓存，其余 `?v=` 资源仍精确匹配不拿旧版。**存档** `xz.zhsl.ios.v1 = {startLv, diff}`（默认 1 / normal）。**验收**：`_zhsl_iframe_test.mjs`（CDP 真实触控，iPhone UA，393×852 与 320×568）**18/18、0 JS 错**：ready 卡 / 4 难度 / 9 等级按钮、选 3 乌龟开始约 0.4s 进 `MainGameScene`、URL 带 `inv=3`、`playerNode.typeID==='3'`、iframe 内触控拖动把玩家从 [0,0] 游到 [384,656]、重新开始重载、返回后 `about:blank` 停跑回 ready、320 下 stage 不溢出；手机端资源戳 `ios26.css / apps.js = 20261222-7`（2026-12-22 二次改后）。
- **顺手修复**（2026-12-21，随本次一并提交）：直升飞机/飞机大战的「重新开始」按钮在运行中点按会先 `stopLoop()` 再调 `start()`，而 `start()` 开头 `if (state === 'run') return;` 直接返回 → 画面卡死（state 仍 run 但无 rAF）；与驴子跳统一为 `stopLoop(); state = 'ready'; start();`（heli/plane 回归 31/31、44/44、48/48 通过）。

### 8.2 手机便签（`notesScr()` / `initNotes()`）

对齐桌面 `os/notes.js` 的功能点（5 色、首行作标题、自动保存），形态按触控改为 **iOS 备忘录**：列表 + 全屏编辑（不照搬桌面的浮窗多开/拖拽缩放）。全部在 `ios/apps.js` 便签段 + `ios26.css` 的 `.scr.notes` 段，主屏入口 `data-act="notes"`（`os/icons/stickies.svg?v=20261217-2`）。

- **数据**：`localStorage['xz.notes.ios.v1']` = 数组 `{ id, text, color, pinned, updated }`；`color` ∈ `yellow/pink/mint/sky/lilac`（非法值回落 `yellow`），坏数据/非数组按空处理（`load()` try/catch 自愈）。与桌面 `xz.stickies.v2` 完全隔离，互不同步。
- **列表视图** `.nt-listview`：右上角小字「共 N 条」；正文不放 28px 大标题（顶部导航栏已居中「便签」，2026-12-17 与设置页统一删去 `h1.nt-title`，`.nt-head` 改为 `justify-content: flex-end`、`padding: 8px 8px 6px`、`min-height: 22px`，无便签时条数为空也不塌）；空状态为图标 +「还没有便签 / 点右下角 ＋，写下第一条」。每行 `.nt-row` = 色点 + 首行非空文字作标题（全空显示「新便签」）+ 其余非空行拼成一行作预览（没有则「暂无其他文本」）+ 右侧时间（今天 `HH:MM`／`昨天`／同年 `M月D日`／跨年 `Y/M/D`）+ 置顶小钉。排序：**置顶在前，其余按 `updated` 倒序**。右下 `.nt-fab` 54px 蓝圆 ＋。
- **编辑视图** `.nt-editview`：顶栏「‹ 便签」返回 + 置顶 / 颜色 / 删除三枚 42px 圆钮；点色钮展开 `.nt-palette` 五色圆点（打字或聚焦 textarea 自动收起）；`.nt-paper` 粉彩渐变纸上是 17px 的 `textarea.nt-ta`（≤350px 收 16px）；底部「编辑于 YYYY年M月D日 HH:MM」随输入实时刷新。
- **保存**：输入 160ms 防抖 `save()`；返回列表、置顶、换色、删除、`pagehide`、页面切后台（`visibilitychange`）都会立即 `flush()`，不丢字。**空白新便签返回自动丢弃**（同 iOS 备忘录）；删除先弹 `.nt-confirm` 二次确认（取消 / 删除，点遮罩空白也取消）。
- **与导航栈的关系**：列表 ↔ 编辑只是同一屏内两个 section 的 `hidden` 切换，进编辑不压栈；`initNotes()` 用 `MutationObserver` 盯 `#scr-notes` 的 `class`：`.open` 出现时 `renderList()` 刷新列表时间；`.open` 消失（左上返回 / 主屏手势 / `goHome()`）时若在编辑态自动 `closeEditor()`。用 `el.__ntInited` 防重入。事件不走 body 委托，整套绑在 `initNotes()` 内（列表 `.nt-list` 与确认卡 `.nt-confirm` 用委托）。
- **坑**：① `[hidden]` 要配 `.scr.notes [hidden]{display:none!important}` 才压得过 `display:flex`。② 验收造种子数据时，先导航到同源其它页（如 `/site/`）写 localStorage 再进 `mobile.html`，否则会被页面初始化时的数据覆盖。③ 中文输入验收用 CDP `Input.insertText`（`textarea` 收 `input` 事件即触发防抖保存）。


### 8.3 手机时钟（`clockScr()` / `initClock()`）

移植桌面 `os/clock.js` 的三页能力，按触控重写为**全屏浅色 iOS 风**（不做小窗）：主屏入口 `data-act="clock"`（`os/icons/clock.svg?v=20261215-28`，与桌面同图），模板 `clockScr()` + 初始化 `initClock()`（`el.__ckInited` 防重入）；类名前缀 `ck-`、`.scr.clock`，样式在 `ios26.css` 末尾；存档键 `xz.clock.ios.cities`（与桌面 `xz.clock.cities` 隔离）。

- **结构**：顶部 `.ck-seg` 三段页签（`[data-cktab="world|stopwatch|timer"]`）切三个 `.ck-pane`（`data-ckpane`，非当前页 `hidden`）。**与桌面差异**：秒表去掉大模拟表盘（触屏空间留给大数字和按钮）；计时器把 number 输入换成 `inputmode="numeric"` 文本格并加 1/3/5/10 分钟快捷胶囊；底部提示 `.ck-ti-tip` 随状态换文案。
- **世界时钟**：`.ck-now` 大卡片（模拟表盘 `.ck-face.lg` + 42~52px 数字 + 日期星期，取设备本地时间）→ `.ck-cities` 城市卡（小表盘、时间、时差 `diffLabel`、`.ck-city-del` × 移除）→ `.ck-add` 搜索框 + `.ck-suggest` 建议列表。`CITIES` 56 城，`matchCities()` 匹配中文 / 英文 / 拼音；中文输入用 `compositionstart/end` 守卫（拼音组合中不刷新，避免打断 IME），选建议走 `pointerdown`（防 input 先失焦把列表收掉）。默认四城按 `Intl…timeZone` 去重（本地为上海时默认是东京/伦敦/纽约/首尔）；**允许删空**并显示 `.ck-empty`，刷新后不会强行塞回默认（空数组也是合法存档）。新增/移除即 `saveCities()` 落盘，`loadCities()` 兼容旧版纯 tz 字符串数组。
- **秒表**：大号等宽数字 `MM:SS.cc`（`.ck-sw-main` + `.ck-sw-cs`）+ 开始/暂停/继续、计次、复位三枚大胶囊；用 `Date.now()` 差值计时（`swAcc + (Date.now()-swStart)`），不靠累加 interval，切后台回来不丢；计次 `paintLaps()` 最新在上，同时显示总时间与「本段」分段。
- **计时器**：`.ck-ti-ring[data-state="idle|running|paused|done"]` 的 SVG 圆环 `ck-ti-arc` 随剩余时间收缩；暂停变橙、到点整圈变红闪烁 +「时间到」+ `beep()` 三声（Web Audio 振荡器）+ `navigator.vibrate([120,80,120,80,180])`；「重新计时」保留本次时长再计，「取消」回设定态。剩余按目标时间戳算，离开时钟页/切到别的 App 仍照常走，回来即见结果。
- **音频解锁（坑）**：移动端 `AudioContext` 必须在用户手势里创建/恢复，否则到点不响。`initClock()` 在屏根 `el` 上以捕获阶段 `pointerdown` 调 `unlockAudio()`，点过一次后 `beep()` 复用同一个 `actx`。无头验收只能断言「`actx` 已建 + 到点排程了 3 个振荡器 + 调了 `vibrate`」，真机音量与锁屏后的响铃时机需人工确认（部分手机浏览器锁屏/切后台会节流定时器，响铃可能略晚）。
- **验收**：CDP 真实触控在 430/393/375/320 四档跑——世界时钟默认四城时间/时差/指针、搜「巴」出巴黎并添加落盘、`syd`+Enter 加悉尼、删城落盘、无结果提示、删空后刷新仍空；秒表开始/计次×2/暂停/继续/切页回来仍在走/复位；计时器预设、输入过滤、运行/暂停/继续/到点/重新计时/取消；全部入口冒烟无回归。截图 `_ck_*.png`（未入库）。

### 8.4 手机设置（`settingsScr()` / `initSettings()`）

- **锁屏天气**（2026-12-17）：锁屏大时钟下方 `.lock-wx` **一行文字**（图标＋天气＋`当前° · 最低°/最高°`＋城市，点按刷新），样式在 `ios.css`。**不做胶囊卡片**：初版是半透明玻璃胶囊，和底部「进入 Aunger OS」按钮同为居中胶囊形、视觉重复（圣上反馈），2026-12-17 改成纯文字行——去掉背景/边框/圆角/阴影/backdrop-filter，只留文字 + 轻微 text-shadow，`:active` 降透明度；缓存标也从带背景小胶囊改成淡文字。三档实测一行放下、零横向溢出。数据 open-meteo 免密钥（`api.open-meteo.com/v1/forecast`，当前温度/天气码＋当日高低温，WMO 码映射见 `WX_DESC`），超时 8s；失败回退 `xz.wx.ios.cache` 并显示「缓存」小标，无缓存显示「天气暂不可用，点按重试」，绝不空白。**默认关闭、手动开启**：`wxRead()` 只有 `on === true` 才算开（不再沿用旧 `on!==false` 默认开的语义），默认关时首屏零天气请求、胶囊隐藏；开启后才拉取。存档 `xz.wx.ios.v1` = `{on, city}`，`city` 统一为对象 `{id,name,lat,lon,tz}`（`wxRead()` 兼容旧 `city` 为 id 字符串）：**三种城市来源并存**——① 6 个常用城市按钮 `data-sewx`（深圳/北京/上海/广州/成都/香港，写入预设经纬度）；② `data-wxloc`「获取当前位置」走 `navigator.geolocation`，拿经纬度后 `tz:'auto'` 由 open-meteo 自动判时区，拒绝/失败给 toast 提示可手动搜；③ `data-wxinput` 输入城市名防抖 320ms 调 open-meteo geocoding（`geocoding-api.open-meteo.com/v1/search?...&language=zh`），下拉 `.se-wx-res` 列候选（省/国家副标题，`esc()` 转义），点 `data-wxgeo` 选中写入经纬度并清空输入与下拉。切换任一来源都清旧缓存、`stUI()` 刷新（常用按钮高亮 + `.se-wx-current` 当前城市文案），派发 `xzwxchange` 让锁屏立即重拉；关闭后胶囊隐藏、零网络请求。定位/搜索经纬度只存本机，不上传。`wxBoot()` 在 IIFE 初始化区启动（不等进设置），每 30 分钟刷新；恢复默认一并重置天气（**关**/深圳、清缓存）。**验收脚本坑**：CDP `Fetch.fulfillRequest` mock open-meteo 时必须带 `Access-Control-Allow-Origin: *` 响应头，否则浏览器 CORS 拦截（天气请求是跨域）；故意 mock 500 测回退时那条 console error 属预期。

对齐桌面 `os/settings.js` 里**适合手机的部分**：外观三档（深色 / 浅色 / 自动，2026-12-24 加入）、壁纸、锁屏天气、主屏与 Dock 图标、Safari「关闭默认站点」、关于；不做 Dock / 启动台 / 桌面小组件 / 菜单栏配置。设置入口 `data-act="settings"`（`os/icons/settings.png?v=20261217-1`，与桌面启动台同图）**2026-12-17 起在 Dock 第一枚**（原主屏第 17 枚；同轮「团队」改名「通讯录」移入主屏第一排，与桌面一致），屏 id `#scr-settings`，类名前缀 `se-` / `.scr.se`（`st-` 已是桌面便签的，故意避开），样式在 `ios26.css` 末尾；设置存 `localStorage['xz.settings.ios.v1']`（含 `theme`: dark/light/auto，默认 auto），**首帧恢复**：`mobile.html` 的 `<head>` 内联脚本先读 `wall` 写 `html[data-ios-wall]`、读 `theme` 与系统深浅/深色壁纸算出有效态写 `html[data-ios-theme]`，避免刷新闪白（自选照片仍需 `apps.js` 从 IndexedDB 读图后补内联 `--ios-wall`）。深色覆盖集中在 `ios.css` 末尾（根变量与顶栏/音乐衔接）和 `ios26.css` 末尾（设置/文件/通讯录/Safari/便签/时钟/小游戏外壳），浅色态不命中。

- **壁纸**（`ios.css` 的 `:root` 默认 `--ios-wall: var(--wall-ios-aunger)` + `--ios-scrim` 蒙层；`ios26.css` 顶部 6 款 `--wall-ios-*` 渐变 + `--wall-ios-aunger` 图片（`url("../os/media/wallpaper-mobile-aunger.webp?v=20261218-17")`）与 `html[data-ios-wall=…]` 覆盖）：内置 **澄蓝 aunger（2026-12-18 新增并设为默认，与电脑端同风格的清透渐变竖屏壁纸 `os/media/wallpaper-mobile-aunger.webp`（同套蓝青色、上浅下深：顶 `#bfe3ff` → 中 `#4aabf4` → 底 `#0f7f93`，1536×2688 WebP 约 21KB），`--ios-wall-edge: #138398`；因顶部浅而锁屏白字/状态栏多，`html[data-ios-wall="aunger"]` 单独给蓝调 `--ios-scrim`（上 `.50→.34→.14→.02→.05→.24` 底，与电脑端锁屏同思路，压深不发灰），其余内置款仍轻压上下边缘）** + 6 款竖屏渐变 `ST_WALLS`：星夜 night、晨曦 dawn、极光 aurora、深海 ocean、薄荷 mint、暮霞 dusk；点选即写入 `wall` 并同时用于锁屏与主屏。**默认改动**（2026-12-17）：`stRead()` 默认值、`stWallName()` 兜底名、custom 照片未读出/移除照片/恢复默认时的回落，2026-12-17 由 `night` 改为 `aurora`，**2026-12-18 起再统一改为 `aunger`（澄蓝）**；因 `night` 原本靠 CSS 默认值生效、没有独立规则，改默认后给 `ios26.css` 补了 `html[data-ios-wall="night"] { --ios-wall: var(--wall-ios-night) }`，否则选星夜会串成极光（踩过）。已存档用户不变，只影响无存档/首次进入/恢复默认。**自选相册照片**：`wall = 'custom'`，图片经 `stPrepare()` 压缩（同桌面：长边 ≤ 2560、WebP q=0.85；≤700KB 且已是 jpeg/webp/gif 原样存保留 GIF 动画；>40MB 拒收）→ `stPut()` 写 `IndexedDB['xz-wall-ios']` 表 `wall` 键 `custom` → `stSetBlob()` 生成 objectURL 写内联 `--ios-wall: url("blob:…") center / cover no-repeat`。`stBootImg()` 刷新时若 `wall=custom` 从 IndexedDB 读回，读不到则回落 `aurora` 并改写存档。`html[data-ios-wall="custom"]` 把 `--ios-scrim` 加重（上 0.34 / 中 0.12 / 下 0.42），白字在亮照片上也清楚；内置款除澄蓝是蓝调压顶/压底外，其余上下边缘仅轻微压暗。移除照片（`stRemove()`）删 IndexedDB 键；若当前正用 custom 则回落 `aurora`；「恢复默认设置」只把 `wall` 改回 `aurora`，**自选照片保留**（提示里说明，可随时切回）。
- **锁屏 / 主屏两张预览** `.se-prev-lock` / `.se-prev-home`：直接 `background: var(--ios-wall)` 实时反映所选壁纸（含照片与蒙层）；锁屏预览显示当前日期与 `HH:MM`（`tickPrev()` 每 15s 刷新），主屏预览是 12 个占位图标 + 底部 Dock 胶囊。
- **Safari 浏览器「关闭默认站点」** `.se-tg[data-setg]`：iOS 开关（51×31，`.on` 绿），读写 `xz.settings.ios.v1.fxBlank`（2026-12-25 二期第 0 批起默认开启，文案写明「默认开启：…新开为空白标签」），切换后 `fxResetPending = true`，**下次打开 Safari 生效**（见 §8 仿 Safari 的 `fxReset()`）；toast 明确写「已开启/已关闭，下次打开 Safari 生效」。
- **关于** `.se-about`：系统 `Aunger OS · 手机版`、主屏图标数（实时数 `.home .app`）、内置小游戏 21 个、资源版本 `ST_VER`（**改任一手机端资源戳都把它递增到最新**，如 ios.css 改动也升）、恢复默认按钮（2026-12-25 二期第 0 批起：`stWrite({wall:'aunger', fxBlank:true})` + `frSet(true)` + `appsResetState()` 后再 `FR_TARGETS.forEach(appsHide)`，即回到「极光壁纸 + 清爽默认」；若 `fxBlank` 曾关则同样置 `fxResetPending`）、GitHub 图标链接 + 版权行。
- **Safari 顶栏配色**：`.scr.safari` 旧样式（`ios.css` 的「Safari（上线效果）」段）曾把顶栏写死暖米色 `rgba(248,244,235,.94)`、屏底 `#efeae0`，和通用 `.nav` 的冷调玻璃 `color-mix(in srgb, var(--i-bg) 88%, #fff)`（设置、便签等所有屏都用它）明显不一致，实拍偏黄。2026-12-17 删掉这两条覆盖：`.scr.safari` 只保留 `background: var(--i-bg)`，顶栏回归通用 `.nav`；底部 `.fx-bar` 本来就是冷调 `rgba(250,248,252,.9)`＋毛玻璃，不动。以后给 Safari 加样式别再单写顶栏底色。
- **标题**：页顶不放正文大标题——顶部导航栏已有居中「设置」（16.5px），2026-12-17 圣上反馈正文再写一个 31px 的「设置」重复且显大，删去 `h1.se-title` 与对应样式；同日**便签**列表页照此删去 `h1.nt-title`（28px，窄屏 25px），只留右上角「共 N 条」，两屏规则一致；正文改为自 `.se-body` 上内边距 6px ＋ 首个 `.se-sec` 上外边距 16px 起，导航栏底线到「壁纸」标签 22px（三档实测一致）。
- **主屏与 Dock 图标显隐**（2026-12-17，对标桌面程序坞显隐的简化版；2026-12-18 升 v3 三段模型）：33 枚图标（主屏 29 + Dock 4）可在设置页单独开关。`APP_MANIFEST`（`ios/apps.js`）是唯一清单，列全 33 枚（`{k, attr, v, n, i, g, lock?}`；2026-12-18 陆续新增 `match3` 消消乐、`chess` 国际象棋、`xiangqi` 中国象棋、`lianlian` 连连看、`sokoban` 推箱子、`othello` 黑白棋、`heli` 直升飞机、`plane` 飞机大战、`donkey` 驴子跳、`tyt` 跳一跳、`dxg` 合成大西瓜、`zhsl` 召唤神龙，均 `g:'grid'`，主屏顺序：数独 → 消消乐 → 国际象棋 → 中国象棋 → 连连看 → 推箱子 → 黑白棋 → 直升飞机 → 飞机大战 → 驴子跳 → 跳一跳 → 合成大西瓜 → 召唤神龙 → 豆包 → 元宝搜索 → 便签 → 时钟）。存档 `xz.settings.ios.v1.apps` 为 **v5**（2026-12-18 `1dc6729` 主屏分屏）：`{v:5, home:[[第1屏 key…],[第2屏 key…],…], dock:[4 槽，key 或 null], hidden:[隐藏 key], origin:{key:{zone,slot,page}}, pg:停留页(0 起), cap:每屏格数}`（`appsReadState()/appsWriteState()/appsResetState()`）；每屏 4 列、行数按可用高度实算 4~7 行（`appsPageCap()`：小屏 20、中屏 24、大屏 28 枚/屏）。2026-12-25 二期第 2 批起：系统卷已卸载的 key（`svOffKey`）在 `appsApply()` 渲染时跳过、设置格加 `.svoff` 标灰，不计入可见数与关于页计数；`appsHide()` 从所在段移除并记 `origin`（Dock 项留空槽），`appsShow()` 优先回原槽、否则追加到末屏末尾；`appsSanitize()` 保证每 key 恰落一段、`settings` 恒在 `dock[0]`、Dock 恒 4 槽、空尾屏收回（至少 1 屏）；老 v4（固定 20 一屏）/ v3（`home` 一维数组）/ v2（`{v:2,order,hidden}`）/ 更早数组格式读取时自动打平、按当前 cap 重切并落盘（换机型/横竖屏/折叠屏导致 cap 变化时同样重排），老存档缺新 key 时补齐（v2 按 manifest 顺序插回、v3/v4/v5 补到末屏末尾；实测 24 key v2 老存档 `lianlian` 紧跟 `xiangqi`、25 key v3 老存档 `sokoban` 补到末屏末尾，隐藏项进 `hidden` 且保留 `origin`）。`appsApply(st?)` 按 `st.home` 分页重建 `.home-pages > .home-page > .grid`（每页一个 section，`.home-dots` 页码点）、按 `st.dock` 重建 `.dockbar`（null 渲染虚线空槽 `.apps-slot`；节点 `appsHomeNode()/appsDockNode()`，首次 apply 前 `appsCaptureSources()` 从静态 DOM 抓带 `?v=` 的资源路径），并同步设置页两组开关格（`data-appsgrp`）与关于页「主屏图标」计数（`st.home.length`）。「设置」`lock:true`：清单、设置页两组渲染（主屏组 / Dock 组，锁定项都显示 🔒 而非开关圈）与点击事件都特判，点了只 toast「「设置」固定显示，不能隐藏」。设置页卡片 `.se-apps`：顶部 `data-appsnum` 计数 `X / 33`、底部 `.se-btn[data-appsall]`「显示全部图标」一键还原；「恢复默认设置」也一并 `appsResetState()`（清存档=全显+默认序）并清掉清爽标记。IIFE 初始化区在 `initSettings()` 后调用 `appsBindDnD()` → `appsApply()`（同步脚本，早于解锁，首帧不闪）。**一键清爽模式**（`xz.fresh.ios.v1 = {on}`，独立 key 只记开关；`FR_TARGETS=['videos','team','wechat','shipinhao','doc']`）：开启时对五枚 `appsHide()` 并写 `fxBlank` 关 Safari 默认站点，关闭时 `appsShow()` 并恢复；不锁定，之后仍可单独拨任意图标。**推箱子验收（2026-12-18）**：CDP 真实触控 0 报错——1/2 关过关路径与存档 `{lv,cleared,best}`；撤销回退步数/推箱且箱位还原、重开清零、刷新续关；提示/阻挡/滑动手势；25 key v2 老存档迁移后 `sokoban` 紧随 `lianlian`；16 关 solver 路径 16/16 全通；六档 22 枚主屏不压 Dock、L1 与 L16 棋盘不裁切不横溢。截图 `_sb_*.png`（未入库）。
- **黑白棋**（2026-12-18 新增，仅手机端；`othelloScr()/initOthello()`，`#scr-othello`，类名前缀 `ot-`，样式在 `ios26.css` 末尾）：8×8 人机对战，玩家执黑先行、无计时慢玩；点棋盘上的绿色亮点落子，一次翻转被它夹住的所有对方棋子；一方无处可下自动 pass、双方无处可下终局按子数判胜负。**规则引擎（`OthelloEngine`）**：64 格数组 0 空/1 黑/2 白，`initial()` 摆开局四子，`fromStr/toStr` 与存档 64 字符盘面互转，`legalMoves(b,p)` 逐格算 8 向可翻子、`apply()` 纯函数落子翻子不改原盘，`count()` 计黑白子；`WT` 经典位置权重表（角 120 / 边 20 / C 位 -20 / X 位 -40），`evaluate()` = 位置权重差 + 行动力差×6（前 20 子鼓励少子），`search()` negamax + alpha-beta（含 pass 与终局 `±100000`），`choose()` 简单=1 层贪心（前 12 分内随机）/普通=3 层/困难=4 层（同分随机）。引擎用 Node 独立对拍 22/22：初始黑 4 个合法点 d3/c4/f5/e6、标准 perft 深度 1~5 = 4/12/56/244/1396 全对、d3 翻 (3,3)、apply 纯函数、toStr/fromStr 往返、满盘终局、三档 choose 合法且困难档 <4s、整局自对弈 60 手收尾。**交互**：顶栏「黑 n : 轮到 X : 白 n」+ 提示行「点绿点落子，夹住的白子会翻过来」（右侧简单/普通/困难分段，切换下一手生效）；棋盘 8×8 绿呢底板、黑子深灰黑径向渐变/白子白渐变微立体、合法落点绿色小圆点，落子/翻转格播 `ot-flip` 0.36s 翻转动画；底部「怎么玩」「悔棋」（回退到玩家上一次落子前、连电脑应手一起撤，仅内存不跨刷新）「新对局」（黑先）。终局遮罩「你赢了！/电脑获胜/平局」+ 比分 +「再来一局」，遮罩放 `.ot-board-wrap`（`inset:4px`），按钮不裁切。存档 `xz.othello.ios.v1 = {d:64字符盘面(0空/1黑/2白), turn:1黑|2白, diff:1|2|3, over}`，刷新续玩且轮到电脑时自动应手；`xz.othello.ios.seen`（`'1'`＝已看过规则卡）。**怎么玩规则卡**（2026-12-18 补，因圣上反馈「没搞懂怎么玩」）：`.ot-help` 遮罩卡（`.g-app` 内 `inset:0`、z-index 8，白卡 max-width 344、超长可纵向滚动）＝标题「怎么玩黑白棋」+ 4 条编号规则（你执黑先下/只能下绿点、把白子夹在中间横竖斜都行/夹住的白子全翻黑/无绿点自动跳过、子多者胜）+ `.ot-ex` 示意条（落子前 黑·白·白·绿点 → 落子后 黑·黑·黑·黑）+「知道了」；首次打开游戏由 MutationObserver 见 `seen !== '1'` 自动弹出，点「知道了」/×/遮罩空白处关闭并写 `seen='1'` 不再自动弹；`.ot-ctrl` 首枚「怎么玩」按钮随时重开；玩家首手落子后提示「看，被夹住的白子翻成黑子了」。**踩坑**：`draw()` 必须在 `nextTurn()` 之后调用（先定最终轮次再绘），否则 AI 应手后合法落点提示不刷新（`dots=0` 却轮到玩家）；`--ot-cell` 挂在 `.g-app` 上，量尺寸读它而非 `.ot-board`。格径 `--ot-cell` 由 `measure()` 取可用宽高较小者（28~64px）；验收 CDP 真实触控 21/21 + 终局 4/4、0 报错（补规则卡后全量 37/37 全绿、0 报错：规则卡首次自动弹 4 规则+8 格示意、关闭写 seen、刷新不再弹、按钮重开/× 关闭、五档 320~430 规则卡在视口内且滚动后「知道了」可点）——初始 2:2 四亮点、d3 落子翻子 + AI 应手、悔棋复原、难度切换落盘、新对局、刷新续玩、430/393/390/375/320 五档不溢出（格径 43px@393），终局遮罩按满盘比分结算（测试盘面落最后一格翻 6 子得 53:11）、再来一局复位；图标 `os/icons/othello.svg`（浅灰圆角板 + 绿呢棋盘 + 黑白各一枚微立体棋子，`?v=20261218-1`）。截图 `_ot_*.png`（未入库）。
- **布局重排**：2026-12-17 设置进 Dock 第一位、原「团队」改名「通讯录」移到主屏首排第一位；2026-12-18 六款小游戏依次上架后主屏 23 枚、Dock 仍 4 枚；**2026-12-18 `1dc6729` 主屏改横向翻页多屏**（`.home-pages` + scroll-snap，每屏 4 列、行数按可用高度实算 4~7 行，小屏 20 枚/屏分 2 屏、中屏 24、大屏最多 28；拖边缘翻屏/新建屏、空屏收回、`.home-dots` 页码点、记住停留页），此前六排固定布局的「末排底/Dock 顶」数据作废；翻页模型下六档复测（430/393/390/375/360×640/320×568）主屏均不压 Dock、无横向溢出，推箱子第 1/16 关棋盘不裁切（35/35 全绿）。
- **主屏/Dock 图标拖动排序**（2026-12-17，2026-12-18 改 iOS 原生手感 v3）：长按图标 450ms 进入编辑态（`body.apps-editing` 图标抖动 `appsJiggle` + 顶部 `.apps-edit-tip` 提示条）并可直接拖（主屏空白处长按也能进编辑态，不起拖）；`pointerdown` 起计时（未进编辑态时移动 >10px 取消），`pointermove` 跟手残影 ghost（`.apps-ghost` 克隆 fixed 定位 `pointer-events:none`），原图标留半透明占位 `.apps-src`（`pointer-events:none`，暂停抖动）。**同区**（主屏内 / Dock 内）：实时挤位重排并即时预览（`appsApply(st)`）；Dock 内只在两个非空槽之间换位（空槽留给跨区移入）。**跨区**（主屏↔Dock）不再对调：拖动中只给目标加 `.apps-drop` 高亮，松手才执行移入 / 移出——主屏 → Dock 仅可移入空槽（满槽需先移出一个）；Dock → 主屏移出到目标位置（挤位插入），Dock 原槽留空；Dock 图标落在主屏空白处则移出并排到主屏末尾。`appsIconAt(x,y)` 用各图标 `getBoundingClientRect()` 命中（排除 `.apps-src`），Dock `.apps-slot` 空槽也算可落入目标。松手 `appsWriteState()` 落盘；点空白处退出编辑态。编辑态与拖后抬手的那次 click 用 document capture 拦截（`appsSuppressClick`），避免误开 App；`contextmenu/dragstart` 也拦掉。**踩过的坑**：① 拖动命中最初用 `elementFromPoint`，拖到新位置后重建的源节点挡在上面命中自身——改为矩形命中 + 排除 `.apps-src`；② CSS `touch-action:none` 加在 `.home .app, .dockbar>button` 上避免触屏拖动被浏览器手势接管；③ v2 时代 `appsReadState()` 归一化 `order` 时误把 `settings` 也 filter 掉导致顺序错乱——v3 改为 `appsSanitize()` 固定 `dock[0]='settings'` 且每 key 恰落一段；④ 编辑态会拦截所有点击，点 Dock「设置」图标与设置页内部控件要放行（先退出编辑态再正常分发）。
- **主题色 / PWA**（2026-12-17）：手机 `mobile.html` 的 `<meta name="theme-color">` 由首帧脚本与 `stPaintWall()` 按壁纸同步（映射 `window.XZWallTheme`：澄蓝 `#1a86b0` / 星夜 `#1e2a6e` / 晨曦 `#2b1f4a` / 极光 `#0c1430` / 深海 `#071a33` / 薄荷 `#0b5e63` / 暮霞 `#3a1b5e` / 相册 `#2c2c34`，取渐变深色端保证状态栏文字清楚）；并加 `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">` 让状态栏透明、壁纸延伸到顶（真机观感需圣上确认，若 App 内浅色屏白字不清可改回 `default`）。`manifest.json` 三端共用，`theme_color` / `background_color` 从旧 `#1c1c1e` 改为 `#1e2a6e` 作兜底，2026-12-17 默认壁纸改极光后同步为极光深色端 `#0c1430`（`mobile.html` 的 `theme-color` meta 初始值也同步）；**`start_url` 必须保持 `/`**——`index.html` 是按 UA 把手机送 `mobile.html`、桌面送 `desktop.html` 的分流页，改成 `/mobile` 会把桌面 PWA 也带进手机版；桌面端 `desktop.html` 的深色 `#1c1c1e` meta 不动（深色主题本就配套）。
- **验收**（CDP 真实触控）：393×852 点 Dock 第一个「设置」进屏；点「晨曦」→ `html[data-ios-wall]=dawn`、`body` 与预览 `backgroundImage` 变径向渐变、toast、落盘；刷新后锁屏即晨曦；`DOM.setFileInputFiles` 给隐藏 `.se-file` 依次塞 46KB JPEG（原样保留 toast「已设为壁纸（45 KB）」）、4KB PNG（压缩 4→3 KB）与 5MB 噪点 PNG（压缩 5014→852 KB 并设为壁纸）；回主屏与刷新后锁屏都是自选照片（IndexedDB 续上）；移除后回落极光、IndexedDB 键为 `null`、列表与高亮同步；开关开 → 进 Safari 计数 1、仅 `blank1` 起始页（4 个收藏可点，点 IP 检测变 2 个标签）；关 → 再进恢复 4 个固定标签并激活 `site`；恢复默认清空 `fxBlank` 并回极光；375×667 与 320×568 主屏全露出、设置页无横向溢出、预览文字与胶囊间距 ≥16px；全部 17 个入口冒烟无回归。截图 `_st_*.png`（未入库）。
- **坑**：① **百分比 `padding`（含 `padding-top`）按容器宽度算**，不是高度——预览卡顶部内边距写成 `padding-top: 16%` 在 320 宽下只有 21px，会把日期顶到「锁屏」胶囊下面；已改成固定 `44px` / `46px`。② 套用样式时别用 `st-` 前缀（桌面便签已占），统一 `se-`；`data-*` 也用 `data-sewall/sew/secus/setg`。③ 相册选图后要**同时更新** `.se-wthumb[data-sew="custom"]` 的背景图、`.has` 类、`.se-cus` 的 `hidden` 与照片大小文案——全在 `stUI()` 里一处刷新，别分散写。④ 自选照片只在本机 IndexedDB，换设备/清站点数据即回默认，属预期。

### 8.5 手机音乐（`musicScr()` / `#scr-music`）

- **形态**：手机端不另写播放器——主屏 `data-act="music"` 打开 `#scr-music` 全屏屏，屏体只有 `nav('主屏','音乐')` + `<div class="scr-body ms-body"><iframe class="ms-frame" title="音乐播放器" allow="autoplay; fullscreen; clipboard-write"></iframe>`，载入与桌面同一个子页 `os/music/index.html?v=20261224-28#theme=dark|light`（按当前手机外观态取 hash；hash 不进请求，离线缓存键按无 hash 命中）。`APP_MANIFEST`（`ios/apps.js`）在 clock 后登记 `{ k: 'music', attr: 'act', v: 'music', n: '音乐', i: 'os/icons/music.svg', g: 'grid' }`（主屏 **30 枚**、设置里可显隐/排序）；`mobile.html` 主屏时钟后加 `<button class="app" data-act="music" type="button"><img class="ic" src="os/icons/music.svg?v=20261222-1" alt="" /><span class="lb">音乐</span></button>`；`openScr(id)` 里首次进入才给 iframe 赋 `src`（`if (id === 'scr-music')` → `.ms-frame` 无 `src` 才设，懒加载、进屏前零请求）。样式 `ios/ios26.css` 末尾 `.scr.music` 段（`.scr-body.ms-body` 铺满、iframe 无边框、浅底 `#f4f1ec`）。
- **主题**：手机 OS 外观三档（dark / light / auto，默认 auto 跟随系统深色或深色壁纸，设置页可手动覆盖）统一驱动 `html[data-ios-theme]`；音乐 iframe 首载按有效态传 `#theme=dark|light`（hash 不进请求、不破坏离线缓存键；不写 `aunger-music:v1:theme`），外观切换时宿主 `postMessage({type:'xz-theme', theme})` 同步，音乐子页显式偏好仍优先。
- **布局**：播放器本体 ≤980px 收窄左侧栏、≤520px 切单列（侧栏变顶部横向滚动 tab + 底部播放条），手机即走此档；四档宽度实测舞台与文档均无横向溢出。二期沉浸式播放页 `#npv` 在 ≤980px 切单栏（大封面 + 歌词 + 控制），≤640px 高矮屏缩小封面、≤360px 窄屏压缩按钮间距，底栏 `padding-bottom` 带 `env(safe-area-inset-bottom)`；点底栏曲目区展开、从顶栏下滑或点 `∨` 收起。
- **验收（2026-12-22，Playwright msedge，`_tmp_research/pw_os_music_m.js`）**：390×844——主屏 30 图标含 `button.app[data-act="music"]`；点开 `#scr-music.open`，iframe URL `…/os/music/index.html?v=20261222-1#theme=light`，frame `theme=light`、高宽贴合屏体（390×799）、`overflowX=false`、舞台无溢出，tab 列表 5 项、底部播放条存在；搜「晴天」40 条（首条「晴天 (原唱 周杰伦)」）→ 点播可出声（`via=qijieya`，`audio.currentTime` 0.42s 起步、`playing`）；375/320/430 三档同样主屏 30 枚、点开无溢出，全部 **0 报错**。截图 `_tmp_research/shots/os_music_m_390{,_search,_play}.png`（未入库）。
- **手机端戳**：`ios/apps.js?v=20261222-10`、`ios26.css?v=20261222-8`、`offline-list.js?v=20261222-16`；二期验收见 §7.8「二期验收」（390/320 均 0 报错、下滑收起歌词归位）。

---

## 9. 仿 Safari 开标签协议

### 9.1 两种标签

| 类型 | 来源 | 说明 |
|---|---|---|
| 固定标签 | `lazyPane()` 写在 `browserHtml()` 里 | IP 检测 `/safeip/`（右侧钉住）+ 两个 Claude 案例位；旧安杰主页 `/site/` 已于 2026-12-31 下掉默认加载，目录保留防旧链 404 |
| 动态标签 | `openPreview(url, title, origin)` | 点案例卡、点主页工具卡都会开；带 `×` 关闭 |

`lazyPane()` 只输出空 div + `data-src`，**窗口动画落定后**才挂 iframe，避免抢首帧。

### 9.2 主页 → 外层 开标签（postMessage）

`site/index.html` 的卡片：

```html
<a href="https://10000101.xyz/SBTI/" target="_blank" rel="noopener"
   class="btn-down" onclick="return osOpen(this, event)"
   data-tb-url="/tools/sbti/" data-tb-title="SBTI 测试">点击进入</a>
```

- `href` 保留**真外链**：独立访问 `/site/` 时 `window.self === window.top`，`osOpen` 直接返回 `true`，走默认新标签；
- 被内嵌时 `preventDefault()` 并发消息：

```js
window.parent.postMessage({ __aungerTab: 1, url: '/tools/sbti/', title: 'SBTI 测试' }, '*');
```

外层接收（`os/apps.js`，窗口初始化时注册）：

```js
function onToolMsg(e) {
  if (e.origin !== location.origin) return;                       // 同源校验
  var d = e.data;
  if (!d || d.__aungerTab !== 1 || typeof d.url !== 'string') return;
  if (!/^\/tools\/|^\/safeip\//.test(d.url)) return;              // 路径白名单
  if (/^\/safeip\//.test(d.url)) { /* 复用已钉住的「IP检测」标签 */ return; }
  openPreview(d.url, d.title || '工具', 'site');
}
window.addEventListener('message', onToolMsg);
```

要点：**同源 + 路径白名单 + URL 去重**三件套，缺一个就可能被外部页面利用或开出重复标签。

---

## 10. 内嵌工具与来源台账

**这些目录是静态副本，不会随原站自动更新。** 原站有更新时，按下表回到源码/原站重新获取，再走 §10.1 的六步接入；不要直接把线上抓取的 HTML 整包覆盖，否则容易再次漏资源（SBTI 曾漏掉整个 `image/`，见 §12.12）。

| 内嵌名称 | 本仓库目录 | 源码 / 原站来源 | 更新方式与注意事项 |
|---|---|---|---|
| SBTI 测试 | `tools/sbti/` | 原站 <https://10000101.xyz/SBTI/>；源码仓库未确认 | 获取完整站点，**必须连 `image/` 的 27 张结果图一起搬**。保留页内 B站@蛆肉儿串儿署名。 |
| 卡面工坊 | `tools/aircard/` | 源码 <https://github.com/Susie-Meow/card-design-generator>（默认分支 `main`）；原站 <https://10000101.xyz/aircard/> | 从源码仓库取最新版构建/静态产物；当前为单文件，保留其 CSP 与内联资源。 |
| 你不会百度吗 | `tools/help/` | 源码在 `aunger01/webpage` 的 `app/help/`；原站 <https://l1n2.com/app/help> | 从 webpage 仓库同步整个目录（含三引擎 js/css/img），保留 `js/script.js` 头部转载声明。 |
| 掌中诀 · 小六壬 | `tools/zhangzhongjue/` | 源码 <https://github.com/aunger01/zhangzhongjue>（默认分支 `main`）；原站 <https://dao.l1n2.com/> | 在源码目录运行 `npm run test:serial && npm run build`，复制 `dist/` 全部内容，另补 `public/favicon.svg`。不要只搬 `index.html`。 |
| IP 检测 | `safeip/` | 源码 <https://github.com/aunger01/safeIP>（fork 自 `tsix2019/safeIP`）；本地真身 `WorkBuddy/safeIP/repo` | **部署副本已本站化，禁止整目录覆盖**；按 §12.10 只同步运行时文件并保留 canonical/og/CSP 改造。 |

主页卡片采用「真实 href + `data-tb-url`」双地址：`href` 用于独立访问、鼠标悬浮和复制链接，已与同源内嵌地址保持一致；`data-tb-url` 用于仿 Safari 内开标签。新增工具时两者都要填。

### 10.1 新增一个内嵌工具（照抄这六步）

以 `/tools/xxx/` 为例：

1. **放源码**：`tools/xxx/index.html`（能单文件就单文件；带资源的按原相对结构放，`../js/` 之类相对路径天然成立）。**保留原作者署名/许可头**（铁律 9），不要为「统一格式」删掉。
2. **加缓存头**（`_headers`）：
   ```nginx
   /tools/xxx/index.html
     Cache-Control: public, max-age=0, must-revalidate
   ```
   若含大量静态资源，再为资源目录单独加 `max-age=604800`（**别用 `/tools/*` 通配一锅端**）。
3. **主页加卡片**（`site/index.html`）：按 §9.2 写法，`href` 填真外链，`data-tb-url="/tools/xxx/"`。
4. **向外层发消息**：卡片必须带 `onclick="return osOpen(this, event)"`，函数已内置，不用重复写。
5. **确认白名单**：`os/apps.js` 的 `onToolMsg` 已放行 `^/tools/`，无需改动。
6. **bump**：`desktop.html` / `mobile.html` 的 `apps.js?v=` 各加一档（改了 `site/index.html` 也要 bump `/site/` 内引用的静态资源版本号）。

验收：桌面点卡片应**新开一个带 × 的标签**且内容真实加载；手机点卡片应新增标签、面板与计数同步 +1；连点三次只应开一个（去重）。

> 导航站 `nav.l1n2.com` 已用 CSP `frame-ancestors https://l1n2.com https://*.l1n2.com;` 放行本域系内嵌（写在 NavSphere 的 `vercel.json`），OS Safari 可直接 iframe 打开；裸域外其他站点仍被拒。第三方站点（如 github/google）自己也设了拒绝头，无法内嵌，保持 `target="_blank"` 外链。

---

## 11. iOS「添加到主屏幕」图标（三重硬要求）

历史上反复失败三轮，最终结论：

1. **PNG 不能有 alpha 透明通道**。带透明的图标 iOS 静默忽略、回退成首字母占位图，不报错。
2. **图标 URL 不能带 query**（`?v=` 也不行）。换图请**改文件名**（现有 `*-v2.png` 就是这么来的）。
3. **入口 URL 必须 200**。iOS 16.4+ 禁止 `start_url` / 入口重定向；根路径曾 302 到 `/desktop`，导致抓取阶段就放弃。

配套：

- `functions/index.js` 用 `env.ASSETS.fetch()` 取目标页正文后 **200 直出**，异常才 `Response.redirect(...,302)` 兜底；
- `manifest.json` 的 icons 192/512/1024 指向 `os/icons/aunger-{192,512,1024}-v5.png`（浅色透明圆角，桌面安装/保存显示标准圆角），180 仍指向 `/apple-touch-icon-v3.png`，MIME 见 §5.3；
- 三个页面 head 统一 `<link rel="apple-touch-icon" href="/apple-touch-icon-v3.png" />`，**不要**再加 `sizes` 与 `apple-touch-icon-precomposed`（旧 WebKit 会误判跳过）。

- 以上三条（无 alpha / 改文件名 / 200）**只管 `apple-touch-icon-v3.png`**（iOS 主屏，系统自己裁圆角）；`favicon.ico`、`os/icons/aunger-{32,48,64}-v3.png`、`aunger-{32,64}-dark-v4.png` 以及 manifest 的 192/512/1024（`*-v5.png`）都是刻意透明圆角版 + 可带 `?v=`，别照着这三条去改方。2026-12-23 起 manifest 大图改透明圆角后，桌面端安装/保存的 logo 不再是方块；iOS 主屏仍取 `apple-touch-icon-v3.png` 不受影响。
排查顺序：图标本身是否 RGB 无透明（**仅** `apple-touch-icon-v3.png`；其余站内小图标、favicon 与 manifest 大图都是刻意透明的圆角版，别混）→ URL 是否干净 → 入口是否 200 → manifest MIME → 最后才怀疑 iOS 缓存（**已添加的书签不会自动刷新，必须删掉重加**）。

---

## 12. 已知坑（现象 → 原因 → 处理）

**12.1 `/desktop.html` 返回 308**
CF Pages 做 pretty URL 规范化，`/desktop.html` → `/desktop`。脚本验收要跟随重定向，别把 308 当失败。

**12.2 `_headers` 写了不生效**
同路径多条规则**叠加**。曾出现 `/os/*` 与 `/os/case-sites/*` 同时命中，产出 `max-age=604800, max-age=0`，浏览器取前者 → 覆盖失败。改法：用精确路径，或分层但只让一条带 `Cache-Control`。

**12.3 刚 push 完访问到「Aunger OS 首页壳」（200 但内容不对）**
CF Pages 对不存在路径返回 **200 + 首页壳**（软 404），且**部署未完成时新文件也表现为软 404**。判断方法：
- 看 `curl -sS -H 'Accept-Encoding: identity' <url> | head -c 200` 是不是目标内容；
- 隔 1–2 分钟重试（CF 边缘缓存偶有短滞；带 `?<随机串>` 可穿透验证是不是部署已生效）；
- 不要据此改代码。

**12.4 内嵌页 iframe 白屏**
对方站 `X-Frame-Options: DENY` 或 CSP `frame-ancestors` 限制。同源子目录（`site/` `safeip/` `tools/`）没问题；跨域站一律走外链。

**12.5 手机点工具卡没反应 / 计数不涨**
检查三处：`osOpen` 是否被 `preventDefault` 前返回；`onToolMsg` 白名单是否放行该路径（桌面在 `os/apps.js`，手机在 `ios/apps.js`，IP 检测手机走 `fxOpenFixed('ip')`）；手机端计数统一由 `fxPaintBar()` 写 `.fx-count`，新增/切标签要经过 `fxActivate()`（或 `fxPaintBar()`），面板开着时再 `fxRefreshSheet()`——三者有一处漏调就会「标签开了但数字/面板不涨」。

**12.6 Playwright 点不动元素**
`.lockscreen` 未解除会吃掉真实鼠标事件。先点 `#lock-enter`（桌面版也有锁屏），再操作；点完等 600–700ms。

**12.7 访达数字对不上**
守恒式：`全部收藏 = sites + drives + content.docs + content.videos`（当前 942+142+26+35=1145）。对不上先查 `SKIP_CATS` 与生成器是否重跑过。

**12.8 safeIP 页 CSP 报 `static.cloudflareinsights.com`**
该页自带严格 CSP 未放行 CF Insights，只丢这一页统计，功能零影响。要修需改 `safeip/` 的 CSP，非必要不动。

**12.9 案例旧链接 404**
删案例后旧 URL 会被软 404 成首页壳，不白屏。若要彻底干净，需另加跳转壳。

**12.10 把 safeIP 真身覆盖进来 → 站点变样 / 脚本加载变慢**
`safeip/` 是**部署副本**，真身在独立仓库 `safeIP/repo`（6.3MB，含 docs/tests/scripts）。副本已做本站化改造：canonical/og/作者改为 `os.l1n2.com`，去掉 docs/tests，仅留运行时 735KB。**不要整目录覆盖**。另外 `index.html` 的严格 CSP meta 写在 head、30+ 个 `defer` 脚本集中在 head——原因是 CSP meta 让浏览器预加载扫描器失效，挪到 body 末尾会变成串行下载；改脚本清单时要同步改 CSP 白名单（见 12.8）。

**12.11 改了 `site/` 的 css/图片但线上没变**
`site/index.html` 对 `css/main.css`、`css/style.css`、`assets/*` 的引用**没带 `?v=`**，而 `_headers` 给它们 7 天长缓存。改完必须在引用处**新增** `?v=YYYYMMDD-N` 破缓存（别指望服务器配置救你）。

**12.12 部署过渡期普通探测会「污染」新版本号的边缘缓存（2026-12-15 踩过）**
`_headers` 给 `/os/*` 设了 `Cache-Control: public, max-age=604800`，CF 缓存键**包含查询串**。push 后 CF 部署约 1–2 分钟才完成；若在部署未完成时就用**普通 GET**请求新版本 URL（如 `launchpad.js?v=20261215-9`），边缘会把当时的旧文件或软 404 首页壳按 7 天缓存记在这个新 key 下，之后再普通访问一直命中旧副本（`cf-cache-status: HIT`, `Age` 很大）——即便源站已是新内容。
- **预防**：部署期间先轮询**动态不缓存的 HTML**（`/desktop` 是 `max-age=0, DYNAMIC`）确认其引用已换新版本号，再去普通 GET 资源；或探测时带随机 `?cb=` / `Cache-Control: no-cache`（但注意这不会修已被污染的那个 key）。
- **处理**：把版本号再升一位（`?v=YYYYMMDD-(N+1)`，全新缓存键）最省事；无版本号的图标路径也要补 `?v=`（否则 icon 会一直被软 404 占着）。本机可用 CF 令牌只有 Zone 读权限，`purge_cache` 报 `Authentication error (10000)`，清缓存走不通。
- **2026-12-17 再次踩到**（便签去大标题那轮）：push 后首轮轮询时 HTML 已是新版，但 `ios26.css?v=20261217-10` / `ios/apps.js?v=20261217-10` 在部署完成前被普通 GET 命中旧内容，按 7 天缓存住（`Age` 一路涨到 300+ 仍是旧哈希，等了 5 分钟没自愈）。按上面「处理」再升一位到 `-11` 并同步 `ST_VER`；此后核验固定顺序：**先用 `&probe=<时间戳>` 探测源站确认已是新哈希（`cf-cache-status: MISS`），再访问正式版本 URL**，部署完成前不碰正式 URL。

**12.13 SBTI 结果页图片不显示**
2026-12-10 实锤：内嵌时只搬了 `tools/sbti/index.html`，漏搬 `image/` 下 27 张结果图。CF Pages 软 404 返回 **200 + HTML 首页壳**，所以不能只看状态码；必须确认 `Content-Type: image/png|image/jpeg`，并在浏览器验证 `img.complete && img.naturalWidth > 0`。已补齐并加 `/tools/sbti/image/*` 7 天缓存。以后更新 SBTI 按 §10 台账核对完整资源清单。

---

## 12b. 离线缓存模块（`sw.js` / `offline-list.js` / `offline-ui.js` / `offline.css`）

2026-12-22 新增，两端共用。**目标**：把本站同源资源下载到本地，断网也能打开并使用。**无开关（乙案，圣上 12-22 定）**：缓存本身就是状态——下载了=离线可用，没下载=照常联网，用户不需要理解开关。

**架构与硬纪律**
- `sw.js`（根，scope `/`）：**没有开关、始终接管同源 GET**。缓存空时 `cache-first`/`network-first` 都 miss→走网络，与未装 SW 完全一致（圣上硬约束：正常访问零影响）；缓存命中才离线可用。导航 network-first（有网拿最新、断网回退缓存壳），静态资源 cache-first（都带 `?v=` 戳）。只接管**同源 GET**，第三方（豆包/元宝/外链）一律放行不缓存。
- **顺手缓存（2026-12-22 加，圣上定：没点下载但打开过的功能也要自动存下，省得重复下；有更新后又变回没下，再打开又自动变已缓存）**：`remember(e, req, res)`——`cacheFirst` miss 后联网拿到的响应、以及 `networkFirst` 拿到的导航页，只要同源 **200 basic** 且非 **Range** 请求（`status===200`、`type==='basic'`、无 `range` 请求头；206 片段不存）就 `res.clone()` 后 `cache.put` 进 `curCache`（写盘交 `e.waitUntil`，不阻塞返回）；`curCache` 为空（尚未 sync）不写。用户平时打开页面/点开小游戏，首屏与懒加载脚本就被自动攒进当前版本缓存；清单升版→缓存名换新且旧缓存被清→自动回到未下载，再打开功能又自动攒回来。
- 状态：**没有 `on`/`toggle`，也不再用 localStorage 手写「已下载」标记**（旧键 `xz.offline.v1` 启动时顺手清掉）。受控页面每次加载 `postMessage({type:'sync',version})` 注入当前缓存名。面板 `scan()` **以 Cache Storage 真实内容为准**：逐个核对清单 `shell` + 各 `packs[].files` 在本版本缓存里的命中数（`/ios/zhsl/` 前缀用 `ignoreSearch:true` 匹配），得 `{has, allDone, hit, total, packs:{id:{hit,total}}}`。状态行两态：`has`（命中 >0，含自动攒下的）→「离线缓存可用」，否则「离线缓存未启用」；副文案显示命中数 `已自动存下你打开过的内容（hit / total 项）`。按包：全命中→「已下载 ✓」+「重新下载」；部分命中→「已自动存下 x / y 项」+「下载」；`allDone`（全部 254 项命中，无论手动还是自动攒齐）→ 一键按钮锁为「已是最新版本，不用再下载」。升版横幅靠 `localStorage['xz.offline.seen']` 只记上次见过的清单版本（`IS_UPDATE` 仅作提示，不参与判定）。`activate`/`sync` 清理旧缓存时**版本为空则保守不清**，避免 SW 先激活、页面还没 sync 时误删内容。
- **浏览器怪癖（非本项目 bug，已实测）**：同一标签页 reload 时，子资源若命中 Blink 内存缓存可能不经 SW fetch（Chrome 行为）——清缓存后同标签刷新可能只补回导航页；新开标签/新会话/打开具体功能（懒加载由 JS 发起）都正常经 SW 写入。首访后第一次刷新会全量写入（桌面实测 34 项），手机端一次刷新 69 项。
- **申请持久化存储（2026-12-22 加，圣上定：只在用户手动点下载时才触发）**：`offline-ui.js` 的 `askPersist()` 只在「下载全部功能」/「按功能下载」按钮点击回调的**第一个 `await` 之前**同步调用 `navigator.storage.persist()`（保用户手势）；**自动顺手缓存路径绝不调用**（不弹窗、不打扰）。授予后浏览器不因磁盘压力自动逐出本站（Chrome/Edge 装成应用/书签/高参与度静默授予，Firefox 弹一次确认，Safari 15.2+ 静默判定）。`localStorage['xz.offline.persist'] = {ok, at}`：已授予不再问；被拒 7 天内不重复问；同页 `persistBusy` 防连点重复申请。实测（stub `persist` 计数）：自动缓存+开面板 0 次、点单包/全部下载各 1 次、重复点击不再增加。
- 缓存命名 `xz-offline-<清单版本>`。`sync`/`activate` 删除所有非当前版本的 `xz-offline-*`，自动回收旧缓存，避免 `?v=` 戳变了残留越积越多。
- **分级清理**：`clear` 消息只删 `xz-offline-*` 缓存；**绝不**碰壁纸（IndexedDB `xz-wall`）、便签/设置（localStorage）——面板文案也如实告知用户。
- `offline-list.js` 由 `scripts/gen_offline_list.py` 生成（**勿手改**）：扫两端 HTML 的 `src/href`、`launchpad.js` 的 `V` 与懒加载脚本、五个素材/资源目录（含 `ios/zhsl` 原版引擎目录），产出 `{v, shell, shellBytes, packs, totalBytes}`；**每个包带 `bytes`，UI 显示 MB（用户只认体积不认项数）**；只收同源、保留 `?v=` 戳。`shell`（69 项约 1.93 MB）下载后即可离线启动桌面/手机界面并读访达数据；`packs`（games 53 项≈0.89 / media 7 项≈0.8 / cases 70 项≈5.51 / zhsl 47 项≈5.24 / **music 8 项≈0.29 MB**，合计约 14.67 MB、254 项；**2026-12-25 二期第 0 批剔除 `covers` 包**，`scripts/gen_offline_list.py` 里对应打包块已删）按需逐项下载。手机端小游戏内嵌在 `ios/apps.js` 里、已随 shell 覆盖，无需单独下载；唯一例外是召唤神龙——两端共用的原版 Cocos 工程在 `ios/zhsl/`（47 文件约 5.4MB，由 iframe 运行时按相对路径加载、不在 HTML 引用里），由 `zhsl` 包收纳，`sw.js` 仅对该目录放宽查询串匹配以兼容入口页的 `?inv&diff&_t` 参数；桌面端外壳 `os/zhsl.js` 走启动台懒加载，已自动进 `games` 包（46 项）。**`music` 包（2026-12-22 加，2026-12-23 三期升 `?v=20261223-6`，7 项约 0.19 MB）**：`scripts/gen_offline_list.py` 新增 `music_files` 收集块——从 `os/music.js` 的 `SRC`（或 `ios/apps.js`）正则 `os/music/index\.html\?v=(\d{8}-\d+)` 取戳，把 `/os/music/index.html?v=<戳>` 置首，再扫 `os/music/index.html` 里 `src/href` 的同源引用（`style.css` + `js/store|providers|lx|radio|app.js`，相对路径前补 `/os/music/`）；`os/music.js` 外壳与 `os/icons/music.svg` 分别随 `games` 包与 `shell` 收录。子页首帧主题走 URL hash（`#theme=`），SW 按无 hash 的精确 URL 命中，无需放宽匹配。
- 清单版本 `v` = 日期 + 内容 hash，内容不变则稳定；改了任何资源后**重跑生成器**，新资源自动进清单、体积自动重算，用户联网打开即见「🆕 本站更新了内容」横幅（`IS_UPDATE`，整套下完即隐藏）。一键全下按钮在"整套已下完本版本"（`scan().allDone`）后锁为「已是最新版本」，新版本/清缓存后自动恢复可点。
- 本地预览注意：`/desktop`、`/mobile` 是 CF Pages 无后缀路由，`python -m http.server` 会 404（线上正常 200）；本地测"下载全部→锁定"要换成映射无后缀路由的静态服务（8766 测过：311/311、按钮锁「已是最新版本」、断网刷新可开）。

**入口**：桌面「系统设置 ▸ 通用 ▸ 离线缓存 ▸ 打开」（与「一键清爽模式」同在通用页，关于页只做介绍）；手机「设置 ▸ 一键清爽下方 ▸ 离线缓存 ▸ 打开」。均调 `window.XZOffline.open()`。安装引导：桌面接 `beforeinstallprompt`，iOS 显示「分享 → 添加到主屏幕」浮层。

**发布流程新增一步**：改了 JS/CSS/素材 → bump 对应 `?v=` → **重跑 `python scripts/gen_offline_list.py`**（体积随之更新）→ 提交 → 线上复验（见下）。

**验收（每次动本模块必做）**
- [ ] 没点下载、只正常访问/刷新/打开过游戏：缓存里应自动出现首屏资源与已加载脚本（面板状态「离线缓存可用」+ `已自动存下 x / 254 项`，games 包出现 `已自动存下 n / 47 项`）；点开懒加载游戏照常联网加载成功。
- [ ] 清缓存后：状态回「未启用」；再访问/打开功能又自动攒回来（hit 从 0 增长）。
- [ ] 持久化申请：仅手动点「下载全部功能 / 按功能下载」时调 `navigator.storage.persist()` 一次（自动缓存不触发）；重复点击/7 天内不重复调用。
- [ ] 断网 + 没下载：导航落到简洁离线提示（非浏览器错误页）。
- [ ] 一键全下后断网：桌面/手机都能解锁进入、访达二级可读、已下载的小游戏能玩；`/` 直出按 UA 正确（桌面拿桌面壳、手机拿手机壳）；按钮锁为「已是最新版本」。
- [ ] 面板体积：一键显示约 16 MB、各包显示各自 MB（含召唤神龙 ≈5.2 MB），与清单 `bytes` 一致。
- [ ] 逐项下载：只下某 pack 时其它 pack 不占空间；部分下载后状态行显示「可用」。
- [ ] 清理缓存后：离线资源失效、状态回「未启用」，按钮恢复可点；但**壁纸、便签、主题/Dock 等设置完好**。
- [ ] 模拟发版（改戳重跑生成器）：旧缓存被 `activate`/`sync` 清掉，面板提示清单已更新、体积刷新。
- [ ] `_headers` 里 `/sw.js` 为 `max-age=0`（SW 必须即时更新；软 404 会返 200 壳，按 §12 验 MIME/内容）。

---

## 13. 验收清单（每次发布照做）

- [ ] 桌面 `/desktop.html`：窗口能开、访达首屏即 OS磁盘根（无外链收藏）、Safari 新访客默认空白页（清爽默认）、点案例/工具开新标签、`×` 能关；Dock 新访客 6 枚（`launchpad, term, doc, fx, doubao, yuanbao`，通讯录被清爽隐藏、无扫码两枚）、启动台 33 个应用（含推箱子、连连看、黑白棋、消消乐、国际象棋、中国象棋、召唤神龙、直升飞机、飞机大战、跳一跳、合成大西瓜、驴子跳、**音乐**；MonkeyCode 已下架）；点开「音乐」窗口出现且 iframe 随 OS 深浅色切换、搜索能播、点底栏曲目区展开沉浸式播放页（歌词滚动高亮、收起归位）、0 报错
- [ ] 手机 `/mobile.html`：解锁进入（页内无仿状态栏，锁屏只剩日期+大时钟）、主屏 26 枚可见图标（无教程视频/公众号/视频号，通讯录默认被清爽隐藏；系统卷卸载后继续减少）、设置 ▸ 系统卷 31 行（4 保护 / 27 可卸载，通讯录可卸载）卸载→主屏消失→一键还原回位、文件 App 三行（系统卷只读 31 项可搜索 / OS磁盘 / 本机文件）且无旧底栏按翻页模型全加载、磁盘三期（＋文稿 → 自动进编辑 → 保存 → 重开再改 → 导出单文件 → 导出备份 → 抹掉 → 导入备份还原，`pw_p3m.js` 全绿）、不压 Dock 不横向溢出、页码点与翻屏正常）、文件 App 两行（OS磁盘 / 本机文件）；多标签浏览器地址栏输网址/搜索词、前进后退、分享、标签面板与计数一致、× 关闭与 ＋ 新建、全关自动补空白标签；便签新建/输入/换色/置顶/删除确认/刷新续存；时钟三页（世界时钟增删城市与搜索、秒表计次、计时器到点与后台继续）正常；设置（壁纸 6 款渐变与相册选图/更换/移除、刷新后锁屏与主屏保持、「关闭默认站点」开→Safari 只留空白页、关→恢复 4 标签、恢复默认）正常；小游戏能开能玩、返回后重进续玩、结算遮罩不挡按钮（改动涉及小游戏、浏览器、便签、时钟或设置时用真实触控在 430/393/375/320 多档回归）
- [ ] 控制台 **0 JS 报错**（Playwright 监听 `console`/`pageerror`）
- [ ] 无本站 4xx（监听 `response`，过滤 `<400` 与本站域名）
- [ ] `?v=` 已 bump，线上 `curl` 能看到新版本号
- [ ] 数据改动：计数守恒 + `git diff` 只有预期行
- [ ] 改动涉及图标/manifest：复验 MIME、图标 200 且无透明
- [ ] 离线模块：改了资源后已重跑 `scripts/gen_offline_list.py`；开关关→全走网络、开→断网可用、清理只删缓存（见 §12b）
- [ ] 文档：改动涉及结构/约定/新文件时同步更新 `MAINTENANCE.md` 与 `CONVENTIONS.md`
- [ ] 收尾：写当日工作日志（本项目记忆目录）

---

## 14. 记忆与外部资料

| 资料 | 位置 |
|---|---|
| 本仓库维护手册 | `MAINTENANCE.md`（本文） |
| 双端开发规范与源码导读 | `CONVENTIONS.md` |
| 离线清单生成器 | `scripts/gen_offline_list.py` |
| AI 长期记忆正本（本机） | `WorkBuddy/.workbuddy/memory/details/AungerOS.md` |
| 待办与长期约定（本机） | `WorkBuddy/.workbuddy/memory/details/未结待办.md` 第 11、11b 条 |
| 导航站仓库 | `aunger01/NavSphere`（改动走 Issue，不直接改源码） |

> 改完本文档请顺手更新顶部「最后核对」的日期与 commit，别让它腐坏。
