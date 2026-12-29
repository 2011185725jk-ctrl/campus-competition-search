"""Static, hand-checked university notices. No crawling or inferred deadlines."""
import base64
import hashlib
from datetime import date
from html import escape as esc
from urllib.parse import urlsplit
import re

ROLES = {'学生':'学生提交', '答辩':'入围答辩', '学院':'学院报送', '校级':'校级节点'}
BOTH = {'挑战杯', '国创赛'}


def validate(data):
    checked = date.fromisoformat(data['checked'])
    schools, rows = data['schools'], data['items']
    by_id = {r['id']: r for r in rows}
    assert rows and len(by_id) == len(rows)
    assert set(schools) == {r['school'] for r in rows}
    assert len({x['name'] for x in schools.values()}) == len(schools)
    for row in rows:
        day = date.fromisoformat(row['date'])
        assert day.year in (checked.year - 1, checked.year, checked.year + 1)
        assert re.fullmatch(r'[a-z]+-[a-z][a-z-]*', row['id'])
        assert row['id'].startswith(row['school'] + '-')
        assert row['contest'] in BOTH and row['who'] in ROLES
        when = row['when']
        assert when in {'前','至','日','24:00'} or re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d(?:–(?:[01]\d|2[0-3]):[0-5]\d)?', when)
        assert (row['who'] == '答辩') == ('–' in when)
        if 'other' in row:
            assert by_id[row['other']]['school'] == row['school'] and row['other'] != row['id']
        for field in ('source', 'mirror'):
            if field not in row:
                continue
            url = row[field]
            parts = urlsplit(url)
            assert parts.scheme == 'https' and re.fullmatch(r'[a-z0-9.-]+\.edu\.cn', parts.netloc)
            assert not re.search(r'[\s\\<>"\']', url)
        assert 1 <= len(row['requirements']) <= 5 and all(0 < len(s) <= 42 for s in row['requirements'])
        assert all(row[k] and len(row[k]) <= 105 for k in ('unit', 'task', 'section', 'note'))
        for s in (*row['requirements'], row['note'], row['unit'], row['section'], row['task']):
            assert not re.search(r'@|https?:|1[3-9]\d{9}|[\r\n]', s)
    return by_id


def stamp(r, year=False):
    day = date.fromisoformat(r['date'])
    short = f'{day.month} 月 {day.day} 日'
    if year:
        short = f'{day.year} 年 ' + short
    when = r['when']
    if when == '至':
        short = '至 ' + short
    elif when == '前':
        short += '前'
    elif when != '日':
        short += ' ' + when + ('' if '–' in when else ' 前')
    return short


def source(r, field, name):
    return '<a href="' + esc(r[field]) + '" target="_blank" rel="noopener noreferrer">' + esc(name) + ' ↗</a>'


def entry(r, schools, by_id, award_ids):
    school = schools[r['school']]['name']
    who = r['who']
    team = who in ('学生', '答辩')
    items = ''.join(f'<li><label><input type="checkbox" autocomplete="off"><span>{esc(s)}</span></label></li>' for s in r['requirements'])
    role = ROLES[who]
    case = award_ids.get(school)
    links = source(r, 'source', '打开校方通知' if who != '答辩' else '校方决赛通知')
    if r.get('mirror'):
        links += source(r, 'mirror', '校内另一入口')
    back = f'<a href="../schoolcard/#start={case}">查本校往届项目 →</a>' if case else ''
    second = ''
    if r.get('other'):
        peer = by_id[r['other']]
        second = f'<a class="peer" href="#{peer["id"]}">另看　{esc(peer["unit"])} · {peer["contest"]} · {esc(peer["task"])}　{stamp(peer)} →</a>'
    remind = '<button type="button" class="saveDay">存复核日</button>' if team else ''
    key = r['id']
    warning = '团队先问学院何时收件。' if not team else ''
    small = r.get('networkNote', '')
    return f'''<details class="slot {"direct" if team else "unit"}" id="{key}">
<summary><span class="when"><time datetime="{r['date']}">{stamp(r, True)}</time><small class="until"></small></span>
<span class="who"><b>{esc(school)}</b><small>{esc(r['unit'])}</small></span>
<span class="what"><b>{r['contest']} · {esc(r['task'])}</b><small>{role}</small></span><i aria-hidden="true"></i></summary>
<div class="fact"><div><h3>{'对照材料' if who != '答辩' else '上台之前'} <output></output></h3>
<ul>{items}</ul></div><div class="footnote"><strong>{warning or '交之前再看一眼'}</strong>
<p>{esc(r['note'])}</p><p class="refs">{links}</p>
<small>在原文找「{esc(r['section'])}」。{esc(small)}</small></div></div>
{second}
<div class="recordControls" hidden><button type="button" class="copySchedule">复制给队友</button><button type="button" class="savePoster">存清单图片</button>{remind}<a class="own" href="#{key}">本条链接</a></div>
{'<small class="linksNote" hidden>复核日比通知日期早一天。请自行导入日历。</small>' if team else ''}
<p class="moreTools">{back}<a href="../group/">和队友练一分钟答辩 →</a><a href="#help">补充或纠错</a></p>
</details>'''


def render(data, awards, feedback):
    by_id = validate(data)
    award_ids = {}
    for award in awards:
        award_ids.setdefault(award['school'],award['id'])
    schools = data['schools']
    slots = sorted(by_id.values(),key=lambda x:(x['date'],x['who'] not in ('学生','答辩'),x['school'],x['id']))
    rows = ''.join(entry(r,schools,by_id,award_ids) for r in slots)
    n = len(schools)
    total = len({r['source'] for r in slots})
    notes = f'{n} 所学校 · {total} 份通知 · {len(slots)} 个时间点'
    return f'''<div id="agenda">
<div class="lead">
<div><p class="eyebrow">2027　/　挑战杯　·　国创赛</p>
<h1>校赛交稿日历</h1>
<p class="deck">先看谁交，再看哪天交。找到本院的那一行，<br class="wide">勾好材料，也可以把清单发给队友。</p>
<div class="scope">{notes}<br>核对于 {data['checked']}，请以最新院校通知为准。<br><a class="pocket" href="pocket.html" download="赛寻-2027校赛交稿日历-{data['checked']}.html">保存单文件离线版 ↓</a></div></div>
<a class="duo" href="#sspu-ic"><span class="editionNo">上海第二工业大学　/　国创赛</span>
<span class="twoDates"><span><small>集成电路学院收件</small><b>01<em>.</em>03</b><strong>18:00 截止</strong></span>
<span><small>学校报名安排</small><b>01<em>.</em>11</b><strong>相差 8 天</strong></span></span>
<span class="follow">对照两份通知　→</span></a></div>
<div class="lookup" id="lookup" hidden>
<div class="findRow"><input id="campusQuery" type="search" aria-label="搜索学校、学院、赛事或材料" maxlength="80" placeholder="校名、学院或关键词" autocomplete="off" spellcheck="false">
<select id="chooseContest" aria-label="按比赛筛选"><option value="">全部比赛</option><option>挑战杯</option><option>国创赛</option></select>
<select id="chooseRole" aria-label="按交件人筛选"><option value="">全部环节</option><option value="team">学生提交和答辩</option><option value="office">学院和学校节点</option></select></div>
<div class="quick"><span>试试</span><button data-school="xjtu">西安交大</button><button data-school="sdu">山大</button><button data-school="sspu">上海二工大</button><button data-school="hust">华科</button><button id="clearSearch">清除筛选</button></div>
</div>
<details id="extract" hidden>
<summary>从本校通知找日期，做复核日历 <span aria-hidden="true">＋</span></summary>
<div class="parse"><p>没有收录你的学校也能用。只贴公开通知中写着日期的几行，去掉姓名、群号和联系方式。日期在本机提取，请按原文确认年份和交件人。</p>
<label for="sourceNote">通知片段</label><textarea id="sourceNote" autocomplete="off" spellcheck="false" maxlength="12000" rows="4" placeholder="例如，参赛队请在 1 月 6 日前交系里。1 月 12 日学院统一推荐。"></textarea>
<div><button id="scanNote" type="button">找出日期</button> <button id="tryNote" type="button">填入虚构示例</button> <button id="eraseNote" type="button">清空</button></div>
<p role="status" id="scanState"></p><ol id="snippets"></ol>
<section id="plan" hidden aria-labelledby="planHead">
<h3 id="planHead">提前一天，给自己留个复核日</h3>
<p>从上面选出自己要做的事。日历只写所选动作和日期，不含原文、学校、具体时刻或链接。导入后请在自己的日历里核对，变更需手动修改。</p>
<div id="reviewDays" aria-live="polite"></div>
<div id="planActions" hidden>
<label class="confirm"><input type="checkbox" id="confirmDays" autocomplete="off">我已对照最新通知确认日期、年份和分工。</label>
<button type="button" id="savePlan" disabled>下载复核日历</button><small>全天事项 · .ics 文件，需自行导入</small></div>
<p role="status" id="planStatus"></p>
</section>
</div>
</details>
<noscript>你可以直接展开下方条目核对校方通知。筛选、日期提取和下载需要启用 JavaScript。</noscript>
<section id="datesTable" aria-label="校赛时间与要求">
<div class="statusLine"><span id="matches" role="status">按通知所列日期排列</span><label hidden id="showLabel"><input type="checkbox" id="showPast" autocomplete="off">含已过日期</label></div>
<p class="rules" hidden role="status" id="relatedNotice">没有查到单列的报名日。以下是相关安排，请打开通知核对本轮要做什么。</p>
<p class="rules">北京时间。「日前」按原文保留，没写具体时刻时请提前确认。学院报送一般晚于学生交件。</p>
<div class="cols" aria-hidden="true"><span>交件或答辩日期</span><span>学校和范围</span><span>比赛和环节</span><i></i></div>
<div id="allSlots">{rows}</div>
<p id="none" hidden>没有符合条件的条目。<button id="noReset">查看全部日期</button>，或<a href="#extract">粘贴本校通知</a>。没有收录不代表没有校赛。</p></section>
<div class="teamNote" id="help"><h2>把交稿日带去组会</h2>
<p>勾选只在当前页有效。转发的图片和文字只含本站整理的公开信息，不带勾选、搜索词或粘贴的内容。过期条目仅供回查。</p>
<p>“存复核日”下载一份日历文件。导入后会在通知所列日期的前一天安排全天核对，提醒由你的日历设置决定。日期变动后请手动更新。</p>
<p>仅整理部分校赛和院赛。请先核实所在院系、参赛资格、材料模板及当届 AI 使用规则。若有变更，请附校方公开网址和变更位置。请勿上传报名表或个人信息。</p>
<p>哪一步帮你省了时间？哪一步没看懂？可以<a href="{feedback}" rel="noreferrer">在 GitHub 反馈或纠错 ↗</a>。需要登录，内容公开。网站不会代你提交。</p>
<a href="../">查往届获奖名单与项目原件 →</a></div>
<div id="message" hidden role="status"></div>
<dialog id="copyBox"><h2>给队友的消息</h2><textarea readonly aria-label="可手动复制的公开文字"></textarea><button type="button">关闭</button></dialog>
</div>'''


def standalone(root, body, site):
    """An offline snapshot with the same reviewer-checked data, never a DOM copy."""
    def read(name):
        return (root/name).read_text('utf-8-sig').strip()

    def pin(s):
        return "'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"

    css = '\n'.join(read('docs/'+n+'.css') for n in ('dates','style','journal'))
    css = re.sub(r'url\((?:archive|print)\.svg\)', 'none', css)
    qr = read('docs/vendor/qrcode-1.4.4.js')
    js = read('docs/dates.js')
    assert '</script' not in (qr+js).lower() and '</style' not in css.lower()
    policy = f"default-src 'none'; script-src {pin(qr)} {pin(js)}; style-src {pin(css)}; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
    # Preserve page fragments, but leave the offline document when a web resource is requested.
    body = body.split('<script src="../vendor/qrcode-', 1)[0].replace('href="../', 'href="'+site)
    body = re.sub(r'<a class="pocket".*?</a>', '<a href="'+site+'deadlines/">查看线上更新 ↗</a>', body)
    assert 'src="../' not in body and 'href="../' not in body and 'pocket.html' not in body
    notice = esc(read('LICENSE')+'\n\n'+read('docs/vendor/qrcode-LICENSE.txt'))
    return f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="{policy}">
<title>赛寻 · 2027 校赛交稿日历（离线版）</title><style>{css}</style></head>
<body><header><b class="brand">赛寻</b><small>离线快照 · 查看校方原文及扫码需要联网</small></header>
<main>{body}</main>
<footer><span>独立整理，非赛事官网。离线文件不会自动更新。</span>
<details><summary>软件许可</summary><p>{notice}</p></details></footer>
<script>{qr}</script><script>{js}</script></body></html>'''
