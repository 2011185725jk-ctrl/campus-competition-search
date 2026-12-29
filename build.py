"""Rebuild the public directory with Python 3.10+, offline."""
from pathlib import Path
import json,re,teams,workshop,schedule
from html import escape as e
from collections import Counter
import gzip, hashlib
from urllib.parse import urlsplit
root=Path(__file__).resolve().parent
out=root/'docs'
out.mkdir(exist_ok=True)
site='https://2011185725jk-ctrl.github.io/campus-competition-search/'
repo='https://github.com/2011185725jk-ctrl/campus-competition-search'
skill='https://github.com/2011185725jk-ctrl/write-competition-application'
approved=list(teams.accepted(root))
feedback=repo+'/issues/new?template=feedback.md'
def read(name):return json.loads((root/(name+'.json')).read_text('utf8'))
entries,info,roster=map(read,['entries','info','roster'])
sources=info['sources']
calendar=read('schedule')
dated={c['name']:k for k,c in calendar['schools'].items()}
assert Counter(r[0] for r in roster)==Counter({k:v['count'] for k,v in sources.items()})
def safe(u):
 assert urlsplit(u).scheme=='https' and urlsplit(u).hostname and not any(c.isspace() for c in u)
 return e(u)
labels={'deck':'答辩演示','fulltext':'全文','speech':'答辩稿','excerpt':'技术文档节选','showcase':'项目介绍'}
def anchor(url,name):
 return f'<a target="_blank" rel="noopener noreferrer" href="{safe(url)}">{e(name)} ↗</a>'
rows=[]
projects={}
for x in entries:
 docs=x['docs']
 links=[[labels[d['kind']],d['url']] for d in docs]
 if x['id']=='cc19-bupt-deck':
  links[0]=['决赛 PPTX · 27 页',docs[0]['page']]
  links[1]=['合订本 PDF · 44 页','https://github.com/dinosaur666/Challenge-Cup-2025/tree/40394ccfcd520ec0fdb88515c233dcda307bb6c1']
 links.append(['获奖依据',docs[0]['proof']])
 if docs[0]['page']!=links[0][1] and docs[0]['page']!=docs[0]['proof']:links.append(['发布页',docs[0]['page']])
 row=dict(id=x['id'],title=x['original'],school=x['school'],event=x['zhEvent'],year=x['year'],award=x['originalAward'],note=x['zhNote'],warning=x['caution'][0],links=links,kinds=[d['kind'] for d in docs],extra=' '.join(x[k] for k in ['terms','subjects','keywords','title','originalEvent','org']))
 projects[x['id']]=row
 rows.append(row)
for row in read('recordings'):
 assert row['kinds']==['video'] and row['links'][0][1].startswith('https://cxcy.suda.edu.cn/')
 rows.append(row)
 projects[row['id']]=row
assert set(info['related'].values())<=projects.keys()
counts=Counter()
awards=[]
for i,(code,page,prize,school,title,region) in enumerate(roster):
 s=sources[code]
 assert 1<=page<=s['pages'] if 'pages' in s else page>=1
 counts[code]+=1
 award=dict(id=code+'-'+str(counts[code]),title=title,school=school,event=s['series']+' · '+s['edition']+(' · 港澳地区' if region else ''),year=s['year'],award=prize,links=[[f'名单 PDF 第 {page} 页',s['file']+'#page='+str(page)]],kinds=['award'],extra=s['name']+(' 小挑' if code=='s14' else ' 大挑' if code.endswith(('12','17','18')) else ' 国创赛'))
 if str(i) in info['related']:
  related=projects[info['related'][str(i)]]
  award['links'].append(related['links'][0])
 if school=='苏州大学' and code in ('g25','r25'):
  award['links'].append(['苏大赛道与组别公示','https://www.suda.edu.cn/suda_news/jxky/202510/4f2ed44e-3635-4895-a88b-abb51f5c8463.html'])
  if code=='g25' and page==12 and prize=='金奖':
   award['links'].append(['校内路演目录 · 需认证','https://cxcy.suda.edu.cn/wcxdswlysp/list.htm'])
   award['warning']='可公开核对奖项。校方路演详情要求统一身份认证，未计入公开录像或 PPT。'
   award['extra']+=' 校内路演'
  if title.startswith('点“丝”成金'):
   award['warning']='校方公示副标题略有不同，题名以名单 PDF 为准。'
 if school=='苏州大学' and code=='b18' and prize in ('一等奖','二等奖'):
  award['links'].append(['校内路演目录 · 需认证','https://cxcy.suda.edu.cn/wtzbwqgdxskwxskjzpjsly/list.htm'])
  award['warning']='校方路演详情要求统一身份认证，未计入公开录像或 PPT。'
 if school=='苏州大学' and code=='s14' and title.startswith('迷流寻踪'):
  award['links'].append(projects['suda-metro']['links'][0])
  projects['suda-metro']['links'].append(award['links'][0])
  projects['suda-metro']['warning']+='名单作“泄漏”，学院视频标题作“泄露”。'
 awards.append(award)
featured=['cc19-bupt-deck','inno-ustb','us-m31','cc19-hust-speech','cfa-rc-2026','inno2021-xmx']
rows.sort(key=lambda x:featured.index(x['id']) if x['id'] in featured else len(featured))
for code,prize,title in [('ks','金奖','江苏康盛电子有限责任公司'),('aj','银奖','安捷智网结构健康监测有限责任公司')]:
 row=dict(id='nju-'+code,school='南京大学',title=title+'创业计划书目录',year='2012',
          event='第八届挑战杯创业计划竞赛',award=prize,kinds=['outline'],extra='小挑 商业计划书 目录',
          note='校团委列出目录下载入口。附件返回网页，未确认附件内容和完整性。',warning='仅有目录发布页，不计作全文。',
          links=[['校团委目录页','https://tuanwei.nju.edu.cn/4e/74/c24492a413300/page.htm'],['南大获奖报道','https://www.nju.edu.cn/info/3181/23661.htm']])
 rows.append(row)
 projects[row['id']]=row
submitted=[teams.as_row(item,site) for item in approved]
allrows=submitted+rows+awards
assert len(set(x['id'] for x in allrows))==len(allrows)
for x in allrows:
 for _,u in x['links']:safe(u)
assert len(awards)==9183 and len(rows)==89 and sum(len(r['kinds']) for r in rows)==100
def compact(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
def save(name,data):
 path=out/name
 path.parent.mkdir(exist_ok=True,parents=True)
 path.write_bytes(data.encode())
save('catalog.json',compact(allrows))
(out/'catalog.gz').write_bytes(gzip.compress(compact(allrows).encode(),mtime=0))
save('.nojekyll','')
guides={
'challenge-cup':('挑战杯','挑战杯答辩 PPT、技术文档与获奖名单','先看北邮决赛 PPT 第 5 页，再看技术汇编第 11 页。同一张架构图，哪些细节留给了书面稿？华中科技大学公开的是答辩稿。专项奖和主体赛分开核对。',['cc19-bupt-deck','cc19-hust-speech','cc-hnu','cc-hznu','cc17-wx-sjtu','cc17-wx-scu','cc17-wx-thu'],['b18','b17','t12','f12','s12','d12']),
'innovation':('国创赛','中国国际大学生创新大赛 2025 获奖名单与项目介绍','先分清高教主赛道和青年红色筑梦之旅。想看机器人如何过墙角，从北科大“角壁智行”读起。以下是高校介绍，尚未核实到这些项目的完整申报书。',[x['id'] for x in rows if x['event']=='国创赛'],['g25','r25']),
'startup':('创业计划','挑战杯创业计划竞赛金奖项目与路演稿','清华大学“启华科技”在第十四届小挑获主体赛金奖，在 2025 国创赛获高教主赛道银奖。下方列出两份名单的页码。想看商业模式的讲法，可另读互联网+ “夏小满”的删节讲稿。',['suda-metro','suda-media','nju-ks','nju-aj','inno2021-xmx','cc-qh','cc-zj','cc-jh'],['s14']),
'modeling':('数学建模','数学建模获奖论文全文与同题对读','M3 的三支队伍解答同一道热浪题。翻到三份 PDF 的第 10、9、8 页，比较他们怎样改变输入、检验室温预测。另附国内赛题的病床安排论文，奖级按高校页面标注。',['us-m31','us-m32','us-m33','cn-gx-2009'],[]),
'finance':('商业分析','CFA 研究挑战赛冠军报告与答辩演示','先看滑铁卢大学报告第 2 页的业务指标，再去第 7–9 页核对估值假设。把答辩演示中删减的假设列出来，准备评委追问。',[x['id'] for x in rows if x['id'].startswith('cfa-')],[]),
'research':('研究论文','统计分析、科学写作与灾害研究获奖论文','按选题选择阅读方法。统计论文看比较对象，科学短文看定义和反例，灾害研究看证据边界。各赛事的参赛年龄与资格不同，请查当届规则。',[x['id'] for x in rows if x['id'].startswith(('jp-','gb-','us-colo'))],[])}
schools={'thu':'清华大学','zju':'浙江大学','sjtu':'上海交通大学','xjtu':'西安交通大学','bupt':'北京邮电大学','hust':'华中科技大学','ustb':'北京科技大学','scu':'四川大学','npu':'西北工业大学','zzu':'郑州大学','nuaa':'南京航空航天大学','dlut':'大连理工大学'}
schools.update(read('campuses'))
school_counts=Counter(r['school'] for r in awards)
for name,count in school_counts.most_common():
 if count>=20 and name not in schools.values():
  schools['uni-'+hashlib.sha256(name.encode()).hexdigest()[:10]]=name
assert len(schools)==len(set(schools.values())) and all(school_counts[n] for n in schools.values())
def line(x):
 links=''.join(anchor(u,a) for a,u in x['links'])
 meta=' · '.join(filter(None,[x.get('credit'),x['year'] if x['year'] not in x['event'] else '',x['event'],x['school'],x['award']]))
 return f'<article id="{e(x["id"])}"><small>{e(meta)}</small><h3>{e(x["title"])}</h3><p>{e(x.get("note",""))}</p><small>{e(x.get("warning",""))}</small><div class="actions">{links}</div></article>'
urls=[]
def render(slug,title,desc,content,lang='zh-CN'):
 prefix='../' if slug else './'
 url=site+slug
 urls.append(url)
 data={'@context':'https://schema.org','@type':'CollectionPage' if slug else 'WebSite','name':title,'inLanguage':lang,'description':desc,'url':url}
 nav=f'<header><a class="brand" href="{prefix}"><img src="{prefix}mark.svg" width="34" height="34" alt="">赛寻</a><nav><a href="{prefix}schools/">高校</a><a href="{prefix}teams/">作品展</a><a href="{prefix}redact/">脱敏</a><a class="ink" href="{prefix}studio/">我要投稿</a></nav></header>'
 policy=''
 image='share.png'
 if slug=='deadlines/':
  image='deadlines/preview.png'
  policy="""<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; connect-src 'none'; img-src 'self' blob: data:; style-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'"><link rel="stylesheet" href="../dates.css">"""
 if slug=='group/':
  image='group/preview.png'
  policy="""<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; connect-src 'none'; img-src 'self' blob:; style-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'"><link rel="stylesheet" href="../group.css">"""
 if slug=='schoolcard/':
  image='schoolcard/preview.png'
  policy=('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; connect-src \'self\'; '
          'img-src \'self\' blob: data:; style-src \'self\'; base-uri \'none\'; form-action \'none\'; object-src \'none\'">'
          '<link rel="stylesheet" href="../school.css">')
 if slug in ('group/','deadlines/','schoolcard/'):
  policy+='<link rel="stylesheet" href="../experience.css">'
  content+=(root/'experience.html').read_text('utf-8-sig').replace('@feedback',feedback)
  content+='<script src="../experience.js" defer></script><script src="../drill-card.js" defer></script>'
 if slug in ('studio/','studio-en/','redact/') or slug.rstrip('/') in workshop.SHEET:
  policy='''<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; worker-src 'self'; connect-src 'none'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; font-src blob: data:; base-uri 'none'; form-action 'none'; object-src 'none'">'''
 if slug.rstrip('/') in workshop.SHEET:
  policy+='<link rel="stylesheet" href="../workshop.css">'
  image=slug+'preview.png'
  if slug.startswith('model-check'):
   policy+=f'<link rel="alternate" hreflang="en" href="{site}model-check-en/"><link rel="alternate" hreflang="zh-CN" href="{site}model-check/">'
 if slug in ('studio/','studio-en/'):
  policy+='<link rel="stylesheet" href="../studio/note.css">'
  image=slug+'preview.png'
  policy+=f'<link rel="alternate" hreflang="en" href="{site}studio-en/"><link rel="alternate" hreflang="zh-CN" href="{site}studio/">'
 footer=f'<footer><b>赛寻</b>　独立开源项目，非赛事官网。请遵守原作者许可和当届比赛规则。<div><a href="{prefix}rights/">权利与撤回</a>　<a href="{feedback}">纠错</a>　<a href="{repo}">GitHub</a>　<a href="{skill}">进阶排版 Skill ↗</a>　<a href="{prefix}sitemap.xml">站点地图</a></div></footer>'
 if lang=='en':
  footer=f'<footer><b>Saixun</b>　Independent student project index. Check event rules and obtain permission before reusing work.<div><a href="{repo}/issues/new?template=rights.md" rel="noreferrer">Request removal</a>　<a href="{repo}">GitHub</a>　<a href="{prefix}studio-en/">Field notes</a>　<a href="{prefix}sitemap.xml">Sitemap</a></div></footer>'
  nav='<header><a class="brand" href="../"><img src="../mark.svg" width="32" height="32" alt="">Saixun</a><nav><a href="../modeling-en/">Papers</a><a href="../teams/">Projects</a><a href="../studio/" lang="zh-CN">中文</a></nav></header>'
 save(slug+'index.html',f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer">{policy}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} | 赛寻</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{e(title)} · 赛寻"><meta property="og:type" content="website"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{site}{image}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{prefix}mark.svg"><link rel="stylesheet" href="{prefix}style.css"><link rel="stylesheet" href="{prefix}journal.css"><script type="application/ld+json">{compact(data)}</script></head>
<body>{nav}<main>{content}</main>{footer}</body></html>""")
def guide(slug,title,desc,items,query):
 search='../#'+query
 render(slug+'/',title,desc,f'<div class="guide"><a href="../">← 全站搜索</a><h1>{e(title)}</h1><p>{e(desc)}</p><a class="go" href="{search}">在搜索页筛选与收藏 →</a>{items}<a class="go" href="{search}">检索更多资料 →</a></div>')
for slug,(name,title,desc,ids,codes) in guides.items():
 block=''
 if codes:
  block='<h2>公开名单</h2>'+''.join('<p>'+anchor(sources[c]['file'],sources[c]['series']+' '+sources[c]['edition']+' · '+str(counts[c])+' 条')+'</p>' for c in codes)
 if slug in ('innovation','challenge-cup'):
  block='<p><a href="../deadlines/">查 2027 校赛日期和材料 · 先核对所在学院 →</a></p>'+block
 if slug=='startup':block+=''.join(line(x) for x in awards if '启华科技' in x['title'])
 if slug=='innovation':
  block+='<p><a href="https://www.moe.gov.cn/srcsite/A08/s7056/202602/t20260227_1429516.html" target="_blank" rel="noopener noreferrer">教育部公布的获奖通知及附件 ↗</a>　<a href="../schoolcard/#start=g25-96">选几项做苏州大学选题卡 →</a></p>'
  block+='<h2>同一届金奖，不同组别</h2><p>苏州大学的三项金奖分别来自本科生创意组、本科生创业组和研究生创意组。先看校方公示的组别，再回到名单第 12 页查原题名。</p>'
  block+=''.join(line(x) for x in awards if x['school']=='苏州大学' and x['award']=='金奖' and x['year']=='2025')
 if slug=='modeling':block+='<p><a href="../model-check/">三人读图练习 · 带一张 A4 纸去组会 →</a>　<a href="../modeling-en/" lang="en">English →</a></p>'
 if slug in ('startup','innovation','challenge-cup'):block+='<p><a href="../award-check/">启华科技拿了金奖，还是银奖？用两份名单查一次 →</a></p>'
 if slug in ['innovation','challenge-cup','startup']:block+='<p><a href="../originals/">查看原件、录像和校内访问说明 →</a></p>'
 guide(slug,title,desc,block+'<h2>选读资料</h2>'+''.join(line(projects[i]) for i in ids),'topic='+slug)
campus_links=''.join(f'<a href="../{k}/">{e(v)} <small>{school_counts[v]} 条</small></a>' for k,v in sorted(schools.items(),key=lambda kv:-school_counts[kv[1]]))
render('schools/','大学生竞赛获奖名单 · 按学校查','按校名查看挑战杯与国创赛获奖项目，逐项核对名单出处。',f'<div class="guide"><a href="../">← 回到搜索</a><h1>按学校查获奖项目</h1><p><a href="../schoolcard/">输入学校，做一张带名单页码的选题卡 →</a></p><p>已整理 {len(schools)} 个学校专页。其他学校请在首页输入全称。数字只表示本库收录的名单条数，不作院校排名。</p><div class="campuses">{campus_links}</div></div>')
for slug,school in schools.items():
 group=[x for x in awards if x['school']==school]
 n=sum('国创赛' in x['event'] for x in group)
 desc=f'本库收录{school}国创赛 {n} 条、挑战杯 {len(group)-n} 条获奖记录。仅覆盖已整理的届次与赛道，按名单顺序列出。页码从 PDF 首页算起。'
 entry=f'<p><a href="../schoolcard/#start={group[0]["id"]}">做{e(school)}选题卡 →</a>　<a href="../schools/">查看其他学校 →</a></p>'
 if slug=='njust' and school=='南京理工大学':
  entry+='<p>友情链接　<a href="https://manual.njust.wiki/" rel="noopener noreferrer" target="_blank">南京理工大学生存手册 ↗</a>　入学准备与校园生活指南</p>'
 if school in dated:
  entry+=f'<p><a href="../deadlines/#school={dated[school]}">2027 校赛日历 · 查已整理的{e(school)}通知和交件要求 →</a></p>'
 guide(slug,school+'挑战杯与国创赛获奖项目查询',desc,entry+''.join(line(x) for x in allrows if x['school']==school),'school='+slug)
english=(root/'modeling-en.html').read_text('utf-8-sig')
for idx in ['us-m31','us-m32','us-m33']:
 item=projects[idx]
 english=english.replace('@'+idx,safe(item['links'][0][1])).replace('@proof',safe(item['links'][-1][1]))
render('schoolcard/','高校选题卡 · 按校查挑战杯和国创赛获奖项目','按校名挑选一到三个项目，查看奖项和名单原始页码，保存一张带二维码的选题卡。扫码可回到同一组选题。',(root/'schoolcard.html').read_text('utf-8-sig'))
render('modeling-en/','Heat wave models · Three winning M3 Challenge papers','Compare assumptions, thresholds and electricity forecasts using published MathWorks Math Modeling Challenge papers.',english,'en')
library=(root/'originals.html').read_text('utf-8-sig')
for k in ['cc19-bupt-deck','cc19-hust-speech','suda-metro','suda-media','inno2021-xmx']:
 library=library.replace('@'+k,line(projects[k]))
render('originals/','挑战杯决赛答辩 PPT 与国创赛资料核验','按原件、路演录像、演讲节选和校内访问分类，查看能公开核对的原文、页数与奖项。',library)
def template(name):return (root/(name+'.html')).read_text('utf-8-sig')
workshop.make(render,projects,allrows)
calendar_page=schedule.render(calendar,awards,feedback)
calendar_page+=f'<script type="application/json" id="datesData">{compact(calendar)}</script><script src="../vendor/qrcode-1.4.4.js" defer></script><script src="../dates.js" defer></script>'
render('deadlines/','挑战杯、国创赛 2027 校赛交稿日历 · 按学校和学院查','查西安交大腾飞杯、山东大学、上海第二工业大学等高校的报名、答辩和交件日期。区分学生提交与学院报送，读校方通知、核对材料或导出复核日。',calendar_page)
save('deadlines/pocket.html',schedule.standalone(root,calendar_page,site))
render('group/','组会第一问 · 60 秒模拟答辩','五道项目答辩练习。两人选同一题，计时回答，看改写示例，再导出 Word 排练单。含可打印组会练习和离线包。',template('group'))
studio=template('studio').replace('@kinds',''.join('<option>'+t+'</option>' for t in teams.KINDS)).replace('@consent',e(teams.CONSENT)).replace('@submit',repo+'/issues/new?template=team.md')
render('studio/','给下一届留一句话 · 获奖团队投稿','用一句备赛经验做一张署名手记卡，本机保存，无需注册。获奖团队可另行申请展示。',studio)
labels=('Project overview','Full application','Full business plan','Full presentation','Excerpt','Pitch recording')
kind_menu=''.join(f'<option value="{e(t)}">{e(label)} · {e(t)}</option>' for t,label in zip(teams.KINDS,labels,strict=True))
english=(template('studio-en').replace('@kinds',kind_menu).replace('@consent',e(teams.CONSENT_EN))
         .replace('@submit',repo+'/issues/new?template=team-en.md').replace('@rights',repo+'/issues/new?template=rights.md'))
render('studio-en/','A note for next year’s team','Make a free, credited field note for your student team. Save the image locally. Applying for a public project page is optional.',english,'en')
render('rights/','署名、授权与撤回','作品投稿范围、隐私和权利反馈渠道。',template('rights').replace('@rights',repo+'/issues/new?template=rights.md'))
render('redact/','本机 PDF 脱敏','逐页遮挡敏感区域、移除整页后下载图片版 PDF。在浏览器中处理。',template('redact'))
for item,row in zip(approved,submitted):
 render(row['id']+'/',row['title']+' · '+row['credit']+' #'+str(item['issue']),item['summary'],teams.panel(item,repo))
# Leave no previous team text at a withdrawn permalink after rebuilding.
live_ids={r['id'] for r in submitted}
for page in out.glob('team-*/index.html'):
 if re.fullmatch('team-[0-9]+',page.parent.name) and page.parent.name not in live_ids:
  if page.is_symlink() or page.parent.is_symlink():raise ValueError('Invalid output path')
  save(page.parent.name+'/index.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="robots" content="noindex"><title>已撤展</title><p>此作品已撤展。</p><a href="../teams/">返回作品展</a></html>')
reviewed='<h2>团队署名作品</h2>'+''.join(line(x) for x in submitted) if submitted else ''
render('teams/','获奖团队作品展','在团队自己的页面读原稿、查署名和获奖出处。',template('gallery').replace('@reviewed',reviewed))
deadlines={key:{**school,'events':sorted({x['contest'] for x in calendar['items'] if x['school']==key}),
                'units':sorted({x['unit'] for x in calendar['items'] if x['school']==key and '学院' in x['unit']})}
           for key,school in calendar['schools'].items()}
config={'schools':schools,'deadlines':deadlines,'guides':{k:v[3] for k,v in guides.items()}}
home=(root/'home.html').read_text('utf-8-sig').replace('@config',compact(config)).replace('@feedback',feedback).replace('@skill',skill)
home=home.replace('89 个项目、100 条',f'{len(rows)+len(approved)} 个项目、{100+len(approved)} 条').replace('@count',str(len(schools))).replace('@topics',''.join(f'<a href="{k}/">{v[0]}<span>↗</span></a>' for k,v in guides.items())).replace('@schools',''.join(f'<a href="{k}/">{v}</a>' for k,v in list(schools.items())[:12]))
render('','大学生竞赛资料搜索 · 挑战杯、国创赛获奖名单和数学建模论文','按学校、关键词或奖项查 9,183 条获奖记录，找答辩 PPT、技术文档与论文全文，定位原始名单页码，分享给队友。免费免登录。',home)
save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{u}</loc></url>\n' for u in urls)+'</urlset>\n')
print(len(urls),'pages',len(allrows),'records')
