![Aunger OS · 浏览器里的个人桌面](readme-hero.png)

[Website](https://os.l1n2.com) · [电脑版](https://os.l1n2.com/desktop) · [手机版](https://os.l1n2.com/mobile) · [GitHub](https://github.com/aunger01/AungerOS)

一个跑在浏览器里的「个人桌面」：电脑版仿 macOS，手机版仿 iOS。纯静态、免构建，丢到任意静态托管即可打开。

![双端预览](readme-preview.png)

## 亮点

| | 电脑版 `desktop.html` | 手机版 `mobile.html` |
|---|---|---|
| 形态 | 菜单栏、多窗口（拖拽 / 缩放 / 最小化）、Dock、桌面小组件、启动台 | 锁屏、多屏主屏（图标显隐 / 拖拽排序 / 翻页）、Dock 4 枚、全屏 App |
| 内置 | 访达、Safari、终端、通讯录、便签、时钟、Ausic、计算器、纸牌、Photopea 等 33 个应用 | 文件、多标签浏览器、便签、时钟、Ausic、终端、通讯录、设置与 21 款小游戏 |
| 共享 | 同一套 OS磁盘（`XZFS`）数据层与离线清单；默认开启清爽模式（新开 Safari 为空白标签、隐藏通讯录）；皮肤、壁纸与深浅色可自定义；离线缓存 | 同左，交互按触控重写，存档与桌面隔离 |

## 里面有什么

- **访达 · 文件（纯文件管理器）**：只有三种位置——**OS磁盘**（两端共用的虚拟盘，仿 macOS 内置盘：桌面 / 文稿 / 下载 / 图片 / 音乐 / 废纸篓，可新建文件夹与文本文稿（带编辑器）、从本机导入、导出、拖拽移动、改名，删除为「移到废纸篓 → 放回原处」，也可导出 / 导入磁盘备份或一键抹掉还原；数据存浏览器 IndexedDB，刷新重启都在，不上传）、**废纸篓**与**本机**。桌面端「本机」可在 Chrome / Edge 里挂一个真实本地文件夹（File System Access，只读、可记住目录），手机端文件 App 的「本机文件」可选一个手机文件夹或若干文件，只读浏览并预览文本、图片、音视频与 PDF（仅本次会话、不上传）。终端可用 `ls / cd / find / open / stats` 只读浏览 OS磁盘
- **浏览器**：桌面 Safari 与手机多标签浏览器（固定标签、前进后退、起始页收藏、新标签、禁止内嵌站点外开）；默认清爽模式，新开即一张空白标签页（可在「系统设置 ▸ Safari」关掉「默认空白页」恢复三固定标签）
- **Ausic**（音乐）：双端共用的纯静态播放器，独立仓库 [aunger01/Ausic](https://github.com/aunger01/Ausic) 为上游、`os/music/` 为同源镜像，在线搜索（网易云 / QQ / 酷我）、Meting 与洛雪自定义音源、本地音乐与歌词、电台频道（在线电台 / 自定义电台分段）、歌单导入（网易云 / QQ 分享链接）与 M3U / JSON 导入导出、沉浸式「正在播放」页，零后端、数据只存本机；锁屏/后台支持 MediaSession 上一曲下一曲与预取续播（iOS 系统仍可能偶发打断自动连播）
- **21 款小游戏**：2048、贪吃蛇、涂鸦板、计算器、扫雷、俄罗斯方块、五子棋、围住小猫、数独、消消乐、国际象棋、中国象棋、连连看、推箱子、黑白棋、直升飞机、飞机大战、驴子跳、跳一跳、合成大西瓜、召唤神龙
- **个性化**：深浅色主题、7 款内置壁纸与自选照片、桌面小组件、多色便签、世界时钟 / 秒表 / 计时器、清爽模式（默认开启，只隐藏通讯录）、离线缓存面板

## 本地运行

```bash
python3 -m http.server 8000
```

打开 <http://localhost:8000>（按设备自动分流；`?ios=1` / `?mac=1` 可强制切换）。

## 部署与维护

纯静态托管即可，现挂 **Cloudflare Pages**（`https://os.l1n2.com`）：根路径由 `functions/index.js` 按 UA 200 直出 `/mobile` 或 `/desktop`，静态资源带 `?v=` 版本号与缓存头。

- [CONVENTIONS.md](CONVENTIONS.md) — 双端开发规范与源码导读：两端怎么搭、新功能写在哪
- [MAINTENANCE.md](MAINTENANCE.md) — 维护手册：改什么、怎么验、怎么发、坑在哪

## 说明与协议

- **隐私**：不收集访客数据，埋点与多人光标默认关闭；仓库不含账号、令牌等凭据，通讯录为演示数据。
- **来源**：基于 [`chuspeeism/xiaozao-os`](https://github.com/chuspeeism/xiaozao-os)（「小灶 OS」，MIT）二次开发，现已脱离 fork 网络、独立演进，不同步上游。[LICENSE](LICENSE) 保留原作者版权与 MIT 许可，并另行载明 Aunger OS 后续重写与新增部分的版权归 Aunger 所有。
- **协议**：[MIT](LICENSE)。内置第三方库遵循各自协议；纸牌牌面素材取自 [CardMeister](https://github.com/cardmeister/cardmeister.github.io)（公有领域）。案例页与同源内嵌页各自保留原有许可。
