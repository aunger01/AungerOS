# Aunger OS

一个跑在浏览器里的「个人桌面」：打开就像进入一台电脑——菜单栏、桌面、窗口、Dock 一应俱全，站点收藏、下载资源、教程与案例都收在里面。

- **电脑版** `desktop.html`：完整窗口管理（拖拽 / 缩放 / 最小化 / 关闭）、Dock、终端、访达、Safari 预览
- **手机版** `mobile.html`：iOS 风格主屏，App 图标与全屏视图
- **入口** `index.html`：按设备自动分流

纯静态，无需构建，丢到任意静态托管即可。

## 里面放了什么

| 位置 | 内容 |
|---|---|
| 访达 › 标签 | 站点的 11 个分类（智能AI、软件聚合、办公设计、代码聚合等），点开平铺列出 |
| 访达 › 位置 › 下载合辑 | 142 条资源，按 9 类归档；点一条展开「详情页」，各渠道链接与提取码一并列出 |
| 访达 › 位置 › 教程文档 | 文档链接列表 |
| 访达 › 位置 › 教程视频 | 视频作品，缩略图 + 标题，点开原页面播放 |
| 终端 | `help` / `about` / `stats` / `team` / `docs` / `cases` / `find` / `sudo` |
| 通讯录 | 名片与拨号动画 |
| Safari | 四页标签：**安杰主页**（本站单页版）、两个 Claude 案例页、**IP 检测**；点主页里的工具卡片会像案例一样**动态开新标签**（带 × 可关，首次点击才加载） |

## 目录结构

```
index.html          入口，按设备跳转
desktop.html        电脑版
mobile.html         手机版
os/                 电脑版脚本、样式与素材
  collections.js    收藏数据（站点 / 资源，由脚本生成，勿手改）
  content.js        视频、文档、弹幕等文案数据
  cases.js          案例列表
  case-sites/       案例页面本体
  apps.js desk.js wm.js ...   各 App 与窗口/桌面逻辑
ios/                手机版脚本与样式（仿 Safari 底栏 + 标签面板）
site/               安杰主页（单页版，供 Safari 内嵌）
safeip/             IP 检测（同源子目录运行，不含 docs/ 与测试）
tools/              内嵌小工具站（SBTI / 卡面工坊 / 你不会百度吗 / 掌中诀）
functions/          Cloudflare Pages Functions（根路径按 UA 分流）
scripts/            数据生成器（访达数据）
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

改数据、加工具、发版验收、排坑，全在 **[MAINTENANCE.md](MAINTENANCE.md)**。新接手（人或 AI）先读那份。

## 说明

- **不收集访客数据**：`os/presence.js`（多人光标）与 `os/analytics.js`（访问埋点）入口默认关闭，不会向任何第三方服务发送数据。如需启用，在脚本加载前设 `window.XZ_REMOTE_ENABLED = true` 并自行配置服务地址。
- **隐私**：仓库内不含账号、令牌、手机号等凭据，也不含后台地址；通讯录中的名片为演示数据，二维码仅指向本人的公众号与视频号。
- **旧地址兼容**：`小灶 OS · 电脑版.html`、`小灶 OS · 手机版.html` 两个文件仅为旧链接跳转保留，页面内不含其它内容。
- 案例页面位于 `os/case-sites/`，为演示用途；`site/` 与 `safeip/` 为同源内嵌页，各自保留原有许可。

## 协议

[MIT](LICENSE)。内置第三方库（three.js、ECharts、echarts-gl、simplex-noise、Unicorn Studio 等）遵循各自协议。
