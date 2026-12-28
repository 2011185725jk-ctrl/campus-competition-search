"""Reviewed links only. Never fetch or render an issue body during a site build."""
from html import escape as esc
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import ipaddress

FIELDS = dict(title=80, credit=44, school=48, event=54, year=4, award=40,
              summary=220, source=300, proof=300, kind=24)
KINDS = ('项目介绍','申报书全文','商业计划书全文','答辩演示全文','原稿节选','路演录像')
CONSENT = '我已获团队授权和署名同意，允许赛寻免费、非独占展示上述文字、署名和来源链接。已核对原站公开权限、第三方素材和隐私，未授权赛寻转载原件。'
CONSENT_EN = ('I have team authorization and permission for the credit. I grant Saixun a free, '
              'non-exclusive right to display this text, credit and links. I checked public access, '
              'third-party rights and privacy. This does not authorize redistribution of original files.')
RISK = re.compile(r'[＠@]|\d{7,}|(?:学号|证件号|身份证|住址|手机号|电话|微信|联系地址|邮箱)|[<>\x00-\x1f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]')
def public_url(s):
    u=urlsplit(s)
    h=u.hostname or ''
    if (not s.startswith('https://') or '?' in s or '#' in s or '@' in s or '%' in s
        or u.netloc != h or '.' not in h or not re.fullmatch('[a-z0-9.-]+[a-z]',h)
        or h.endswith(('.local','.internal','.localhost','.test','.invalid','.example','.onion','.lan'))
        or re.search(r'[^A-Za-z0-9./:_~-]|\.(pdf|docx?|pptx?|zip|rar|7z|mp4|xlsx?|png|jpe?g)$',s,re.I)):
        raise ValueError('请使用简洁的公开 HTTPS 介绍页，不能包含下载、参数或凭据')
    try: ipaddress.ip_address(h)
    except ValueError: return
    raise ValueError('不支持 IP 地址')

def validate(record):
    import unicodedata
    if set(record)!=set(FIELDS)|{'consent','issue'} or record.get('consent') not in (CONSENT,CONSENT_EN):
        raise ValueError('字段或授权声明缺失')
    if type(record['issue'])!=int or record['issue']<1:raise ValueError('投稿编号无效')
    for key,n in FIELDS.items():
        s=record[key]
        if not isinstance(s,str) or not s.strip() or len(s)>n:raise ValueError(key)
        if key in ('source','proof'):public_url(s)
        else:
            normal=unicodedata.normalize('NFKC',s)
            if RISK.search(normal) or re.search(r'https?://|www\.|\d{9,}',re.sub(r'[\s()+-]','',normal),re.I):
                raise ValueError('检查隐私或外链 '+key)
    if not re.fullmatch('(?:19|20)[0-9]{2}',record['year']) or record['kind'] not in KINDS:raise ValueError('年份或类别不符')

def accepted(root):
    for f in sorted((root/'approved').glob('*.json')):
        item=json.loads(f.read_text('utf-8-sig'))
        validate(item)
        if f.stem!=str(item['issue']):raise ValueError('文件名必须是原投稿编号')
        yield item

def as_row(item,site):
    validate(item)
    rid='team-'+str(item['issue'])
    kind=item['kind']
    tag={'答辩演示全文':'deck','路演录像':'video','原稿节选':'excerpt','项目介绍':'showcase'}.get(kind,'fulltext')
    return dict(id=rid,**{k:item[k] for k in ['title','school','event','award','year','credit']},
                note=item['summary'],warning='团队投稿 · '+kind+' · 原件使用范围请看发布方说明',
                links=[['团队主页',site+rid+'/'],['发布页',item['source']],['奖项依据',item['proof']]],
                kinds=[tag],extra=kind+' '+item['credit']+' 团队投稿',teamKind=kind)

def panel(item,repo):
    validate(item)
    v={k:esc(str(x)) for k,x in item.items()}
    identity=json.dumps({k:item[k] for k in ('year','event','issue','school','title','credit','award')},ensure_ascii=False)
    citation=' · '.join(v[k] for k in ['credit','title','event','year','award','source'])
    return f"""<div class="guide edition"><section><a href="../teams/">← 作品展</a>
<div class="byline">团队投稿　/　{v['school']}　·　{v['year']}</div>
<h1>{v['title']}</h1><p>署名　<strong>{v['credit']}</strong></p>
<p>{v['event']}　{v['award']}</p><h2>团队手记</h2><p class="memo">{v['summary']}</p>
<a class="go" href="{v['source']}" rel="noreferrer ugc">查看{v['kind']} ↗</a>　<a href="{v['proof']}" rel="noreferrer ugc">核对奖项 ↗</a>
</section><aside><h2>署名海报</h2><canvas hidden width="2160" height="2880" id="poster" aria-label="署名海报"></canvas>
<button class="go" disabled id="savePoster">下载高清海报 · PNG</button></aside><section class="sources">
<h2>引用与使用</h2><p id="ref">{citation}</p><button class="go" id="cite">复制出处</button><br><small>如需复用作品、图片或表格，请先向权利人取得相应许可。</small>
<p><a href="{repo}/issues/{v['issue']}">查看投稿声明</a>　<a href="../rights/">更正署名或撤回</a></p></section></div><script type="application/json" id="identity">{identity}</script><script src="../card.js" defer></script>"""
