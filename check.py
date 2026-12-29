from pathlib import Path
import re
from html import unescape
from html.parser import HTMLParser
import gzip,json,xml.etree.ElementTree as ET
from urllib.parse import urljoin, urlsplit
site='https://2011185725jk-ctrl.github.io/campus-competition-search/'
docs=Path(__file__).resolve().parent/'docs'
urls=[n.text for n in ET.parse(docs/'sitemap.xml').iterfind('.//{*}loc')]
assert len(set(urls))==len(urls) and len(urls)>=140
assert gzip.decompress((docs/'catalog.gz').read_bytes())==(docs/'catalog.json').read_bytes()
data=json.loads((docs/'catalog.json').read_bytes())
ids={r['id']:r for r in data}
assert len(ids)==len(data)==9272+len(list((docs.parent/"approved").glob("*.json")))
assert [ids[i]['links'][0][1].split('#')[-1] for i in ['g25-324','s14-8']]==['page=42','page=1']
class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='link' and a.get('rel')=='canonical':assert a['href']==url
        for key in ['href','src']:
            if key not in a:continue
            target=urljoin(url,a[key]).split('#')[0]
            assert urlsplit(target).scheme=='https'
            if target.startswith(site):
                rel=target[len(site):]
                if target.endswith('/'):assert target in urls
                else:assert (docs/rel).is_file(),rel
titles=set()
for url in urls:
    assert url.startswith(site)
    text=(docs/url[len(site):]/'index.html').read_text('utf8')
    titles.add(text.split('<title>')[1].split('</title>')[0])
    assert text.count('<h1>')==1 and 'property="og:image"' in text
    Links().feed(text)
assert len(titles)==len(urls) and (docs/'share.png').is_file()
group=(docs/'group/index.html').read_text('utf8')
assert group.count('data-choice=')==5 and "connect-src 'none'" in group
assert site+'group/preview.png' in group and (docs/'group/preview.png').is_file()
assert '/workshop-01/group-practice.zip' in group and 'id="reason"' in group
print('Passed: static links, metadata, index compression, stable sample IDs')

from collections import Counter
counts=Counter(x['school'] for x in data if x['kinds']==['award'])
assert counts['南京邮电大学']==22 and counts['安徽理工大学']==26
assert len([x for x in data if x['kinds']==['video']])==2
assert len(ids['suda-metro']['links'])==3
assert ids['cc19-bupt-deck']['links'][0][0].endswith('27 页')
assert len(ids['cc19-bupt-deck']['links'])>=3
for slug in ('originals','modeling-en','schools','aust','njupt'):
    s=(docs/slug/'index.html').read_text('utf8')
    assert not any(tag in s for tag in ('@us-m','@proof','@cc19','@suda','@inno','@count'))
    if slug=='modeling-en':assert sorted(re.findall(r'\.pdf#page=(\d+)"',s))==['10','8','9']
print('Passed: school counts, original links and English guide')

restricted=[r for r in data if '统一身份认证' in r.get('warning','')]
assert len(restricted)==6 and all(r['kinds']==['award'] for r in restricted)
assert len([r for r in restricted if r['year']=='2025'])==3
assert all('需认证' in r['links'][-1][0] for r in restricted)
assert '主体赛' in ids['suda-metro']['award'] and '国际邀请赛' in ids['suda-media']['award']
assert len(ids['suda-media']['links'])==2

assert all(ids[k]['kinds']==['outline'] for k in ['nju-ks','nju-aj'])
for slug in ['redact','studio','studio-en']:
    html=(docs/slug/'index.html').read_text('utf8')
    assert "connect-src 'none'" in html and "form-action 'none'" in html
assert (docs/'vendor/pdfjs-LICENSE.txt').is_file()
assert all(key not in (docs/'studio/index.html').read_text('utf8') for key in ['@submit','@consent','@kinds'])
for form in ['studio','studio-en']:
    content=(docs/form/'index.html').read_text('utf8')
    assert all(key not in content for key in ['@submit','@consent','@kinds','@rights'])
    assert site+form+'/preview.png' in content and (docs/form/'preview.png').is_file()
    assert content.count('id="consent" required')==content.count('id="public" required')==1
    assert not re.search(r'<input\b[^>]*\schecked\b',content,flags=re.I)
assert len(list(docs.glob('**/*.pdf')))==0

# Public cards may contain only an exact school label and IDs with page-level sources.
for record in (r for r in data if r['kinds']==['award']):
    assert re.fullmatch(r'[a-z]\d+-\d+',record['id'])
    assert re.fullmatch(r'https://[^#]+#page=[1-9]\d*',record['links'][0][1])
plain=(docs/'schools/index.html').read_text('utf8')
schools=re.findall(r'<a href="\.\./([a-z0-9-]+)/">([^<]+) <small>(\d+) 条</small>',plain)
assert len(schools)>=132
for slug,label,count in schools:
    page=(docs/slug/'index.html').read_text('utf8')
    matches=re.findall(r'href="\.\./schoolcard/#start=([^"]+)"',page)
    assert len(matches)==1 and ids[matches[0]]['school']==unescape(label),slug
    assert page.count('href="https://manual.njust.wiki/"')==int(slug=='njust'),slug
    if slug=='njust':
        assert '南京理工大学生存手册' in page and 'rel="noopener noreferrer"' in page
    assert int(count)==counts[unescape(label)]
assert (docs/'vendor/qrcode-LICENSE.txt').is_file()
assert (docs/'schoolcard/preview.png').is_file()
assert site+'schoolcard/preview.png' in (docs/'schoolcard/index.html').read_text('utf8')
print('Passed: school-specific cards for',len(schools),'landing pages and',sum(counts.values()),'award page links')

import workshop
for slug,exercise in workshop.SHEET.items():
    page=(docs/slug/'index.html').read_text('utf8')
    assert site+slug+'/preview.png' in page and (docs/slug/'preview.png').is_file()
    assert page.count('class="pick"')==page.count('class="task"')==3
    assert "connect-src 'none'" in page and workshop.RELEASE+exercise['file'] in page
    pages=sorted(re.findall(r'#page=(\d+)"',page))
    assert pages==(['1','42'] if slug=='award-check' else ['10','8','9'])
assert all('warning threshold' not in (docs/slug/'index.html').read_text('utf8') for slug in ['modeling-en','model-check-en'])
assert '图 7–10' in ids['us-m32']['note']
print('Passed: three printable reading exercises and exact PDF anchors')

# The calendar is independent of the historical award count. Never import pasted
# notices or contacts into the data, the structured markup or the portable copy.
import schedule, hashlib, base64
calendar=json.loads((docs.parent/'schedule.json').read_text('utf8'))
dates=schedule.validate(calendar)
page=(docs/'deadlines/index.html').read_text('utf8')
pocket=(docs/'deadlines/pocket.html').read_text('utf8')
assert (docs/'deadlines/preview.png').read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
for release in (page,pocket):
    payload=re.search(r'<script type="application/json" id="datesData">(.*?)</script>', release)
    assert payload and json.loads(payload[1])==calendar
    assert "connect-src 'none'" in release and "form-action 'none'" in release
    for row in dates.values():
        assert release.count('id="'+row['id']+'"')==1
        assert 'href="'+row['source']+'"' in release
        assert 'datetime="'+row['date']+'"' in release
    assert release.count('class="saveDay"')==sum(r['who'] in ('学生','答辩') for r in dates.values())
assert 'noindex' in pocket and '2009 Kazuhiko Arase' in pocket
assert '<script src' not in pocket and 'href="../' not in pocket
for source in re.findall(r'<(?:script|style)>(.*?)</(?:script|style)>',pocket,flags=re.S):
    key=base64.b64encode(hashlib.sha256(source.encode()).digest()).decode()
    assert "'sha256-"+key+"'" in pocket
assert all(k in dates for k in ('sspu-ic','sspu-gcs','xjtu-sign','xjtu-submit'))
assert dates['sspu-ic']['date']=='2027-01-03' and dates['sspu-ic']['when']=='18:00' and dates['sspu-gcs']['date']=='2027-01-11'
assert dates['xjtu-sign']['date']=='2027-01-08' and dates['xjtu-submit']['date']=='2027-02-22'
assert dates['xjtu-sign']['source']==dates['xjtu-submit']['source']
assert dates['sdu-mgmt']['when']=='24:00' and dates['chd-files']['who']=='学院'
assert 'id="datesHit"' in (docs/'index.html').read_text('utf8')
print('Passed: timeline, source notices, offline data and CSP for',len(dates),'public milestones')
