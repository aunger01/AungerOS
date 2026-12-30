#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
生成离线缓存清单 offline-list.js（仓库根）。

设计：
- shell   = 两端首屏外壳（HTML 页面本身 + 首屏引用的 css/js/图标 + 数据层），开启开关后可单独下载，
            下载完即可离线启动桌面 / 手机界面、访达数据可读。
- packs   = 可按需逐项下载的功能包（桌面懒加载小游戏、壁纸音效、教程封面、案例页面）。
- 只收同源资源；外链（http/https 开头）一律跳过——第三方网站不缓存。
- 资源 URL 一律保留 HTML / 源码里的 ?v= 戳，与线上请求完全一致，避免缓存两份。

用法：
    python scripts/gen_offline_list.py
    # 或指定仓库根
    python scripts/gen_offline_list.py --root /path/to/AungerOS

改了任何 JS/CSS/素材后重跑本脚本，再 bump 引用页 ?v=、提交即可；
新功能会自动进清单，用户下次联网打开就能在「离线与存储」里下载。
"""
import os
import posixpath
import re
import sys
import json
import hashlib
import argparse
from datetime import datetime


def parse_args():
    ap = argparse.ArgumentParser()
    here = os.path.dirname(os.path.abspath(__file__))
    default_root = os.path.dirname(here)
    ap.add_argument('--root', default=default_root, help='仓库根目录')
    ap.add_argument('--out', default=None, help='输出文件（默认 <root>/offline-list.js）')
    return ap.parse_args()


def read(root, rel):
    with open(os.path.join(root, rel), 'r', encoding='utf-8') as f:
        return f.read()


def norm_url(u):
    """把 HTML 里的相对/绝对资源路径规范成以 / 开头、去 hash 的同站 URL；外链返回 None。"""
    u = (u or '').strip()
    if not u or u.startswith('http://') or u.startswith('https://') or u.startswith('//'):
        return None
    if u.startswith('data:') or u.startswith('javascript:'):
        return None
    if not u.startswith('/'):
        u = '/' + u
    return u.split('#')[0]


def extract_refs(html):
    refs = []
    for m in re.finditer(r'(?:src|href)\s*=\s*"([^"]+)"', html):
        u = norm_url(m.group(1))
        if u and u not in refs:
            refs.append(u)
    return refs


def list_urls(root, directory, exts=None):
    out = []
    base = os.path.join(root, directory)
    if not os.path.isdir(base):
        return out
    for name in sorted(os.listdir(base)):
        path = os.path.join(base, name)
        if os.path.isfile(path):
            if exts and os.path.splitext(name)[1].lower() not in exts:
                continue
            out.append('/' + directory + '/' + name)
    return out


def walk_urls(root, directory):
    out = []
    base = os.path.join(root, directory)
    if not os.path.isdir(base):
        return out
    for cur, _dirs, files in os.walk(base):
        for name in sorted(files):
            rel = os.path.relpath(os.path.join(cur, name), root).replace('\\', '/')
            out.append('/' + rel)
    return out


def url_bytes(root, url):
    """单个 URL 对应的本地文件字节数；动态路由(/、/desktop、/mobile)映射到实际 HTML。
    文件不存在（线上 Functions 动态生成）返回 0，不拉低总量、也不报错。"""
    path = url.split('?', 1)[0].split('#', 1)[0]
    if path == '/':
        path = '/index.html'
    elif path in ('/desktop', '/mobile'):
        path = path + '.html'
    fp = os.path.join(root, path.lstrip('/'))
    try:
        return os.path.getsize(fp)
    except OSError:
        return 0


def sum_bytes(root, urls):
    return sum(url_bytes(root, u) for u in urls)


def build(root):
    desktop_html = read(root, 'desktop.html')
    mobile_html = read(root, 'mobile.html')
    launchpad = read(root, 'os/launchpad.js')

    # 导航页本身： Functions 按 UA 直出 /desktop 与 /mobile；离线时 / 回退到相应壳
    shell = [
        '/', '/index.html', '/desktop.html', '/mobile.html',
        '/desktop', '/mobile', '/manifest.json', '/apple-touch-icon-v3.png',
        '/os/icons/aunger-64-v3.png?v=20261218-2',   # 浅色主题 favicon（深色版由 desktop.html 引用）
        '/os/icons/music-v2.png',                    # 手机 APP_MANIFEST 无 query 引用（带 query 版由 mobile.html 自动收集）
    ]

    # 两端首屏引用的所有同源资源（含 ?v= 戳），去重保序
    for u in extract_refs(desktop_html) + extract_refs(mobile_html):
        if u not in shell:
            shell.append(u)

    # launchpad 懒加载的小游戏 / 小工具：URL 规则为 file + '?v=' + V
    v_match = re.search(r"var\s+V\s*=\s*'([^']+)'", launchpad)
    lazy_v = v_match.group(1) if v_match else ''
    games = []
    for m in re.finditer(r"lazyScript\('(os/[^']+\.js)'", launchpad):
        url = '/' + m.group(1) + ('?v=' + lazy_v if lazy_v else '')
        if url not in games:
            games.append(url)
    # 游戏图标（svg 多数各自带戳，直接在 HTML/launchpad 表里的已随 shell 收集；这里补扫全部）
    game_icons = list_urls(root, 'os/icons', {'.svg'})

    # 音乐播放器（os/music/，两端 iframe 承载）：入口 URL 的 ?v= 取外壳源码（os/music.js 的 SRC / 手机 openScr），
    # 页面内引用的 css/js 原样收（带 ?v=），均以精确 URL 存入缓存（SW 按 URL 精确匹配，含查询串）。
    music_files = []
    if os.path.isdir(os.path.join(root, 'os', 'music')):
        mv = ''
        for cand in ('os/music.js', 'ios/apps.js'):
            try:
                mm = re.search(r"os/music/index\.html\?v=(\d{8}-\d+)", read(root, cand))
            except OSError:
                mm = None
            if mm:
                mv = mm.group(1)
                break
        mhtml = read(root, 'os/music/index.html')
        for mm in re.finditer(r'(?:src|href)\s*=\s*"([^"]+)"', mhtml):
            u = mm.group(1).strip()
            if not u or u.startswith(('http://', 'https://', '//', 'data:', 'javascript:')):
                continue
            if not u.startswith('/'):
                u = posixpath.normpath(posixpath.join('/os/music', u))
            if u not in music_files:
                music_files.append(u)
        # 样式表由首屏脚本按皮肤动态注入（<link id="skin-css"> 不在 HTML 源码里），需从内联脚本补收
        cssv = re.search(r"cssLink\.href\s*=.*?\?v=(\d{8}-\d+)", mhtml, re.S)
        if cssv:
            for cf in ('style.css', 'style-classic.css', 'layout-carpad.css'):
                u = '/os/music/%s?v=%s' % (cf, cssv.group(1))
                if u not in music_files:
                    music_files.append(u)
        if mv and ('/os/music/index.html?v=' + mv) not in music_files:
            music_files.insert(0, '/os/music/index.html?v=' + mv)

    packs = [
        {'id': 'games', 'name': '小游戏与小工具（电脑端）',
         'desc': '启动台里点开才加载的游戏与工具脚本，下载后离线也能玩。手机端游戏已内嵌在主程序里，无需单独下载。',
         'files': games + game_icons},
        {'id': 'media', 'name': '壁纸与音效',
         'desc': '内置壁纸、拨号与接通音效、贴纸素材。',
         'files': list_urls(root, 'os/media')},
        {'id': 'cases', 'name': '案例页面',
         'desc': 'Safari 内置的两个案例集页面及其资源。',
         'files': walk_urls(root, 'os/case-sites')},
        # 手机端「召唤神龙」是 iframe 嵌入的原版 Cocos 工程（ios/zhsl/，约 5.4MB，47 个文件），
        # 它由 iframe 运行时按相对路径加载、不在 mobile.html 引用里，需整目录收包才能离线玩。
        {'id': 'zhsl', 'name': '召唤神龙（原版引擎）',
         'desc': '手机端召唤神龙的原版 Cocos 引擎、场景与骨骼素材（约 5.4MB）。',
         'files': walk_urls(root, 'ios/zhsl')},
        {'id': 'music', 'name': 'Ausic',
         'desc': 'Ausic 音乐播放器（在线搜索、自定义音源、本地音乐、歌词）的页面与脚本，两端共用；上游为独立项目 aunger01/Ausic。',
         'files': music_files},
    ]
    # 去掉空包
    packs = [p for p in packs if p['files']]

    # 体积统计（字节）：外壳、每个包、总计——给用户看的是 MB，不是项数
    shell_bytes = sum_bytes(root, shell)
    for p in packs:
        p['bytes'] = sum_bytes(root, p['files'])
    total_bytes = shell_bytes + sum(p['bytes'] for p in packs)

    # 版本：日期 + 内容 hash（内容不变则 hash 稳定）
    payload_for_hash = {'shell': shell, 'packs': packs}
    digest = hashlib.md5(
        json.dumps(payload_for_hash, ensure_ascii=False, sort_keys=True).encode('utf-8')
    ).hexdigest()[:6]
    version = datetime.now().strftime('%Y%m%d') + '-' + digest

    data = {
        'v': version,
        'shell': shell,
        'shellBytes': shell_bytes,
        'packs': packs,
        'totalBytes': total_bytes,
    }
    return data


def main():
    args = parse_args()
    root = os.path.abspath(args.root)
    out = args.out or os.path.join(root, 'offline-list.js')
    data = build(root)
    body = json.dumps(data, ensure_ascii=False, indent=2)
    js = (
        '/* 由 scripts/gen_offline_list.py 生成，勿手改；改了资源后重跑本脚本。 */\n'
        '/* 仅含同源资源，外链一律不收；URL 保留线上 ?v= 戳。 */\n'
        'self.XZ_OFFLINE = ' + body + ';\n'
    )
    with open(out, 'w', encoding='utf-8') as f:
        f.write(js)
    shell_n = len(data['shell'])
    pack_n = sum(len(p['files']) for p in data['packs'])
    mb = lambda b: round(b / 1048576, 2)
    print('written:', out)
    print('version:', data['v'])
    print('shell:', shell_n, 'files;', 'packs:', [(p['id'], len(p['files'])) for p in data['packs']], '; total:', shell_n + pack_n)
    print('size: shell %s MB, packs %s, total %s MB' % (
        mb(data['shellBytes']),
        [(p['id'], mb(p['bytes'])) for p in data['packs']],
        mb(data['totalBytes'])))


if __name__ == '__main__':
    main()
