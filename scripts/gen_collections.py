# -*- coding: utf-8 -*-
"""
生成 os/collections.js（访达数据层）

  sites  : 私藏好站 —— 来自 NavSphere 导航站 navigation.json 的全量叶子
  drives : 下载合辑 —— 来自「站点草稿/收藏站点-网盘与下载链接汇总.md」，一条多链拆多行

纯数据文件，不含任何渲染逻辑；apps.js（桌面）/ ios/apps.js（手机）负责合并进访达。
维护手册见仓库根目录 MAINTENANCE.md。

用法：
  python scripts/gen_collections.py --nav <navigation.json> --pan <网盘汇总.md> [--out os/collections.js]

  也可用环境变量 AUNGER_OS_WORKSPACE 指向工作区根目录，脚本会自动拼默认相对路径：
  AUNGER_OS_WORKSPACE=~/WorkBuddy python scripts/gen_collections.py

注意：生成后务必 diff 核对，只应出现预期内的增删（否则说明输入快照漂移）。
"""
import argparse
import json, re, os, sys

_WS = os.environ.get('AUNGER_OS_WORKSPACE', '')


def _rel(p):
    return os.path.join(_WS, p) if _WS else ''


_ap = argparse.ArgumentParser(description='生成 Aunger OS 访达数据（os/collections.js）')
_ap.add_argument('--nav', default=os.environ.get('AUNGER_NAV_JSON') or _rel('_tmp/NavSphere-rewrite/src/navsphere/content/navigation.json'),
                 help='NavSphere navigation.json 路径')
_ap.add_argument('--pan', default=os.environ.get('AUNGER_PAN_MD') or _rel('站点草稿/收藏站点-网盘与下载链接汇总.md'),
                 help='网盘与下载链接汇总 markdown 路径')
_ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'os', 'collections.js'),
                 help='输出文件路径（默认仓库内 os/collections.js）')
_args = _ap.parse_args()

if not _args.nav or not _args.pan:
    sys.exit('缺少输入路径：请用 --nav / --pan 指定，或设置 AUNGER_OS_WORKSPACE 环境变量。')

NAV = _args.nav
PAN = _args.pan
OUT = os.path.abspath(_args.out)

# ---------- 1) 导航站 ----------
nav = json.load(open(NAV, encoding='utf-8'))['navigationItems']

# 访达不收录的一级类目（黑名单）
# 「常用推荐」是导航站顶部的快捷入口（安杰主页/聚合网盘搜索/天气预报），
# 在访达里与「位置/标签」重复、无导航价值。圣上 2026-12-10 谕：去掉，仿访达更干净。
# 注意：只影响仿访达数据，导航站本身照旧（NavSphere 改动须走 Issue）。
SKIP_CATS = {'常用推荐'}

# 访达不收录的二级分类（按子分类名，跨一级类目生效）
# VPS服务 / 临时机场 / 域名服务 属「代码聚合」下的敏感/不宜公开目录。
# 圣上 2026-12-25 谕：OS 里的访达砍掉这三类目录（只影响访达数据，导航站照旧）。
SKIP_SUBS = {'VPS服务', '临时机场', '域名服务'}

sites = []
seen = set()

def clean(s):
    s = re.sub(r'\s+', ' ', str(s or '')).strip()
    return s

def walk(node, top_title, sub_title, depth=0):
    # 直接挂的条目
    for it in (node.get('items') or []):
        href = it.get('href')
        if not href or not re.match(r'^https?://', str(href)):
            continue
        title = clean(it.get('title') or it.get('name') or '')
        if not title:
            continue
        parts_path = []
        for x in (top_title, sub_title):
            if x and (not parts_path or parts_path[-1] != x):
                parts_path.append(x)
        path = ' · '.join(parts_path)
        key = href.rstrip('/').lower()
        if key in seen:
            continue
        seen.add(key)
        sites.append({'title': title, 'url': href, 'source': path,
                      'cat': top_title, 'sub': (sub_title or '')})
    # 子分类
    for sc in (node.get('subCategories') or []):
        sub_name = clean(sc.get('title') or sc.get('name') or '')
        if sub_name in SKIP_SUBS:
            continue
        walk(sc, top_title, sub_name, depth + 1)

for top in nav:
    top_title = clean(top.get('title') or top.get('name') or '')
    if top_title in SKIP_CATS:
        continue
    walk(top, top_title, '', 0)

# ---------- 2) 网盘清单 ----------
md = open(PAN, encoding='utf-8').read()
# 只取正文条目区（跳过目录列表：目录项形如 "- [1. xxx](#1-xxx)"）
body_start = md.find('\n### ')
body = md[body_start:] if body_start > 0 else md

blocks = re.split(r'\n### ', body)
CH = [
    ('pan.baidu.com', '百度网盘'),
    ('pan.quark.cn', '夸克网盘'),
    ('pan.xunlei.com', '迅雷云盘'),
    ('pan.aliyundrive.com', '阿里云盘'),
    ('alipan.com', '阿里云盘'),
    ('123865.com', '123网盘'),
    ('123684.com', '123网盘'),
    ('123pan.com', '123网盘'),
    ('lanzou', '蓝奏云'),
    ('caiyun.139.com', '移动云盘'),
    ('cloud.189.cn', '天翼云盘'),
    ('weiyun.com', '腾讯微云'),
    ('github.com', 'GitHub'),
    ('githubusercontent.com', 'GitHub'),
]

def chan_of(url):
    u = url.lower()
    for k, v in CH:
        if k in u:
            return v
    return '下载 / 官网'

drives = []
cseen = set()
CHAN_NAMES = set(v for _, v in CH) | {'下载 / 官网'}
CHAN_ALIAS = {
    '百度': '百度网盘', '百度网盘': '百度网盘',
    '夸克': '夸克网盘', '夸克网盘': '夸克网盘',
    '迅雷': '迅雷云盘', '迅雷云盘': '迅雷云盘',
    '阿里': '阿里云盘', '阿里云盘': '阿里云盘',
    '123': '123网盘', '123网盘': '123网盘', '123云盘': '123网盘',
    '蓝奏': '蓝奏云', '蓝奏云': '蓝奏云',
    '移动': '移动云盘', '移动云盘': '移动云盘',
    '天翼': '天翼云盘', '天翼云盘': '天翼云盘',
    '微云': '腾讯微云', '腾讯微云': '腾讯微云',
    'github': 'GitHub', 'GitHub': 'GitHub',
    '官网': '下载 / 官网', '直链': '下载 / 官网', '下载': '下载 / 官网',
}

# 网盘条目分类（按原文序号，人工核定）
DRIVE_CATS = {
    1:'下载网络', 2:'AI 工具', 3:'办公设计', 4:'电脑软件', 5:'办公设计',
    6:'下载网络', 7:'电脑软件', 8:'AI 工具', 9:'AI 工具', 10:'电脑软件',
    11:'安卓应用', 12:'AI 工具', 13:'下载网络', 14:'电脑软件', 15:'电脑软件',
    16:'安卓应用', 17:'AI 工具', 18:'电脑软件', 19:'AI 工具', 20:'电脑软件',
    21:'办公设计', 22:'影视音视频', 23:'电脑软件', 24:'电脑软件', 25:'电脑软件',
    26:'电脑软件', 27:'安卓应用', 28:'安卓应用', 29:'安卓应用', 30:'安卓应用',
    31:'电脑软件', 32:'影视音视频', 33:'安卓应用', 34:'办公设计', 35:'其他',
    36:'苹果 / iOS', 37:'安卓应用', 38:'影视音视频', 39:'电脑软件', 40:'AI 工具',
    41:'安卓应用', 42:'AI 工具', 43:'安卓应用', 44:'AI 工具', 45:'电脑软件',
    46:'苹果 / iOS', 47:'影视音视频', 48:'苹果 / iOS', 49:'苹果 / iOS', 50:'安卓应用',
    51:'电脑软件', 52:'办公设计', 53:'办公设计', 54:'电脑软件', 55:'下载网络',
    56:'电脑软件', 57:'游戏', 58:'电脑软件', 59:'办公设计', 60:'电脑软件',
    61:'办公设计', 62:'安卓应用', 63:'苹果 / iOS', 64:'AI 工具', 65:'办公设计',
    66:'游戏', 67:'游戏', 68:'电脑软件', 69:'苹果 / iOS', 70:'游戏',
    71:'AI 工具', 72:'办公设计', 73:'电脑软件', 74:'电脑软件', 75:'电脑软件',
    76:'影视音视频', 77:'下载网络', 78:'安卓应用', 79:'安卓应用', 80:'下载网络',
    81:'安卓应用', 82:'办公设计', 83:'电脑软件', 84:'电脑软件', 85:'电脑软件',
    86:'电脑软件', 87:'办公设计', 88:'其他', 89:'电脑软件', 90:'下载网络',
    91:'电脑软件', 92:'下载网络', 93:'安卓应用', 94:'安卓应用', 95:'电脑软件',
    96:'下载网络', 97:'苹果 / iOS', 98:'电脑软件', 99:'苹果 / iOS', 100:'电脑软件',
    101:'电脑软件', 102:'苹果 / iOS', 103:'AI 工具', 104:'电脑软件', 105:'安卓应用',
    106:'安卓应用', 107:'下载网络', 108:'办公设计', 109:'AI 工具', 110:'电脑软件',
    111:'安卓应用', 112:'AI 工具', 113:'电脑软件', 114:'电脑软件', 115:'电脑软件',
    116:'办公设计', 117:'苹果 / iOS', 118:'电脑软件', 119:'下载网络', 120:'游戏',
    121:'办公设计', 122:'安卓应用', 123:'安卓应用', 124:'电脑软件', 125:'苹果 / iOS',
    126:'影视音视频', 127:'下载网络', 128:'电脑软件', 129:'下载网络', 130:'下载网络',
    131:'苹果 / iOS', 132:'安卓应用', 133:'电脑软件', 134:'苹果 / iOS', 135:'苹果 / iOS',
    136:'苹果 / iOS', 137:'AI 工具', 138:'AI 工具', 139:'影视音视频', 140:'电脑软件',
    141:'电脑软件', 142:'影视音视频', 143:'安卓应用',
}
DRIVE_CAT_ORDER = ['AI 工具', '电脑软件', '安卓应用', '苹果 / iOS',
                   '影视音视频', '游戏', '办公设计', '下载网络', '其他']

for blk in blocks:
    m = re.match(r'(\d+)\.\s*(.+)', blk.strip())
    if not m:
        continue
    seq = int(m.group(1))
    dcat = DRIVE_CATS.get(seq, '其他')
    raw_title = clean(m.group(2)).rstrip('：:').strip()
    raw_title = re.sub(r'\s*链接\s*[:：]?\s*$', '', raw_title)
    title = raw_title.strip().rstrip('。.．，,、；;：: ')

    links = []
    seen_local = set()
    note = ''
    last_label = ''

    for ln in blk.splitlines():
        # 记录行内渠道标签，如 **迅雷云盘**： / - **百度**：
        for lm2 in re.finditer(r'\*\*([^*\n]{1,12})\*\*', ln):
            cand = clean(lm2.group(1)).rstrip('：:').strip()
            cand2 = CHAN_ALIAS.get(cand, cand)
            if cand2 in CHAN_NAMES:
                last_label = cand2
        row_links = list(re.finditer(r'\[([^\]]*)\]\((https?://[^)\s]+)\)([^\n]*)', ln))
        for lm in row_links:
            txt = clean(lm.group(1))
            url = lm.group(2)
            tail = lm.group(3) or ''
            if re.search(r'/wiki/|feishu\.cn', url):
                continue
            key = url.rstrip('/').lower()
            if key in seen_local:
                continue
            seen_local.add(key)

            code = ''
            cm = re.search(r'提取码\s*[:：]?\s*`?([A-Za-z0-9]{2,12})', tail)
            if cm:
                code = cm.group(1)
            else:
                pm = re.search(r'[?&]pwd=([A-Za-z0-9]{2,12})', url)
                if pm:
                    code = pm.group(1)

            ch = ''
            if txt and len(txt) <= 10 and not re.search(r'\.|/', txt):
                ch = CHAN_ALIAS.get(txt.rstrip('：:'), '')
            if not ch:
                ch = last_label or chan_of(url)
            links.append({'ch': ch, 'url': url, 'code': code})

        # 附注：其它提取码 / 解压密码
        if not row_links and re.search(r'密码|其它提取码', ln):
            t = clean(re.sub(r'^[\s\-*>#]+', '', ln)).strip().replace('`', '')
            if t and t not in note:
                note = (note + '　' + t).strip() if note else t

    if not links:
        continue
    drives.append({'title': title, 'cat': dcat, 'links': links, 'note': note})

# ---------- 3) 输出 ----------
def js_escape(s):
    return (s.replace('\\', '\\\\').replace('"', '\\"')
             .replace('\n', ' ').replace('\r', ' '))

def emit(items, with_cat=False):
    out = []
    for it in items:
        extra = ''
        if with_cat:
            extra = ',"cat":"%s","sub":"%s"' % (js_escape(it.get('cat') or ''), js_escape(it.get('sub') or ''))
        out.append('    {"title":"%s","url":"%s","source":"%s"%s}'
                   % (js_escape(it['title']), js_escape(it['url']), js_escape(it['source']), extra))
    return ',\n'.join(out)

def emit_drives(items):
    out = []
    for it in items:
        lk = ','.join(
            '{"ch":"%s","url":"%s","code":"%s"}'
            % (js_escape(l['ch']), js_escape(l['url']), js_escape(l['code']))
            for l in it['links'])
        note = ',"note":"%s"' % js_escape(it['note']) if it.get('note') else ''
        out.append('    {"title":"%s","cat":"%s","links":[%s]%s}'
                   % (js_escape(it['title']), js_escape(it['cat']), lk, note))
    return ',\n'.join(out)

# 类目原始顺序（只保留有站点的）
cat_order = []
for t in nav:
    c = clean(t.get('title') or t.get('name') or '')
    if c and any(s['cat'] == c for s in sites) and c not in cat_order:
        cat_order.append(c)

parts = []
parts.append('// Aunger OS · 收藏数据（自动生成，请勿手改）')
parts.append('// cats   : 导航站一级类目（访达「标签」区顺序）')
parts.append('// sites  : 私藏好站 —— 来自 NavSphere 导航站数据，按 cat 归标签')
parts.append('// drives : 下载合辑 —— 来自本地网盘与下载链接汇总，放访达「位置」区')
parts.append('// 生成时间: ' + __import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M'))
parts.append('window.XZCollections = {')
parts.append('  cats: [' + ', '.join('"%s"' % js_escape(c) for c in cat_order) + '],')
parts.append('  sites: [')
parts.append(emit(sites, with_cat=True))
parts.append('  ],')
parts.append('  drives: [')
parts.append(emit_drives(drives))
parts.append('  ],')
parts.append('  driveCats: [' + ', '.join('"%s"' % js_escape(c) for c in DRIVE_CAT_ORDER) + ']')
parts.append('};')

open(OUT, 'w', encoding='utf-8').write('\n'.join(parts) + '\n')

print('sites(私藏好站) :', len(sites))
print('drives(下载合辑):', len(drives))
print('输出文件大小    :', os.path.getsize(OUT), 'B ->', OUT)
print('\n--- 私藏好站 前3条 ---')
for s in sites[:3]: print('  ', s)
print('--- 下载合辑 前3条 ---')
for s in drives[:3]: print('  ', s)

# 分类分布
from collections import Counter
c = Counter(s['source'].split(' · ')[0] for s in sites)
print('\n私藏好站 一级分布:')
for k, v in c.most_common(): print('   %-10s %d' % (k, v))
