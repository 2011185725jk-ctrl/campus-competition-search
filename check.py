from pathlib import Path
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
    if slug=='modeling-en':assert s.count('.pdf"')==3
print('Passed: school counts, original links and English guide')

restricted=[r for r in data if '统一身份认证' in r.get('warning','')]
assert len(restricted)==6 and all(r['kinds']==['award'] for r in restricted)
assert len([r for r in restricted if r['year']=='2025'])==3
assert all('需认证' in r['links'][-1][0] for r in restricted)
assert '主体赛' in ids['suda-metro']['award'] and '国际邀请赛' in ids['suda-media']['award']
assert len(ids['suda-media']['links'])==2

assert all(ids[k]['kinds']==['outline'] for k in ['nju-ks','nju-aj'])
for slug in ['redact','studio']:
    html=(docs/slug/'index.html').read_text('utf8')
    assert "connect-src 'none'" in html and "form-action 'none'" in html
assert (docs/'vendor/pdfjs-LICENSE.txt').is_file()
assert all(key not in (docs/'studio/index.html').read_text('utf8') for key in ['@submit','@consent','@kinds'])
assert len(list(docs.glob('**/*.pdf')))==0
