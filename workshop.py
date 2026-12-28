"""Small, independent exercises for student groups. Only links point to the source material."""
from html import escape as esc

BASE='https://2011185725jk-ctrl.github.io/campus-competition-search/'
RELEASE='https://github.com/2011185725jk-ctrl/campus-competition-search/releases/download/workshop-01/'
MOE='https://www.moe.gov.cn/srcsite/A08/s7056/202602/'
SHEET={
 'award-check':dict(
  tag='01',lang='zh-CN',name='同一个题名，两种奖项',file='award-check-zh.pdf',
  h='“启华科技”拿的是金奖，还是银奖？',
  intro='清华大学的同一项目题名，出现在两份国赛名单里。给队友 8 分钟，写一句经得起逐项核对的介绍。',
  question='只看到校名和题名，你会怎么写？',
  options=['按最高奖写金奖','按较新名单写银奖','分开写两次获奖'],answer=2,
  tips=['最高奖不能替代另一场比赛的结果。','新名单不会改写上一场比赛的奖项。','两份名单分别记录了两次获奖。'],
  tasks=[
   ('查项目','清华大学获奖报道','在报道中搜索“启华科技”，查到完整题名和参赛年份。','学校、题名、年份','thu'),
   ('查挑战杯','第十四届主体赛名单 · PDF 第 1 页','在金奖组查找“启华科技”，核对题名和学校。记录这一行所属的赛事及奖级。','赛事、组别、奖级、页码','cup'),
   ('查国创赛','教育部附件 1 · PDF 第 42 页','找到序号 318。向上读本页的分组标题，把年份、赛道、奖项一起记下来。','年份、赛道、奖级、页码','inno')],
  discuss='两份名单能证明项目同名、同校。仅凭它们能判断两次提交的文本或成员完全相同吗？',
  write='写一句能放进报告的介绍，标出两条出处。',
  solution='清华大学“启华科技”获第十四届“挑战杯”中国大学生创业计划竞赛主体赛金奖（名单第 1 页），并以相同题名列入中国国际大学生创新大赛（2025）高教主赛道银奖名单（附件 1 第 42 页，序号 318）。',
  limit='两份名单和校方报道没有给出两份完整申报文本。即使校名和项目名一致，仍需另查每一届的团队名单和对应原稿。请按各自署名引用。',
  source='教育部获奖通知及附件',key='notice',extra='PDF 页码从文件首页起算。阅读器未跳页时可手动翻到指定页。',
  alt=[('用自己的学校挑三道题','../schoolcard/'),('再练一次数模读图','../model-check/')]),
 'model-check':dict(
  tag='02',lang='zh-CN',name='三篇数模论文，三种检验方式',file='model-check-zh.pdf',
  h='模拟跑了 1,000 次，就算做了 1,000 次实测？',
  intro='2025 年 M3 Challenge 是中学阶段的数学建模赛事。三份获奖论文都研究热浪中的室温。分头读图，10 分钟后交换结论。',
  question='只凭这些敏感性分析图，能判断什么？',
  options=['模拟次数等于测量次数','能比较输入改变带来的影响','能证明预测误差很小'],answer=1,
  tips=['重复运行模型不会自动增加观测样本。','这正是敏感性分析能回答的问题。','曲线靠得近，也可能一起偏离实际读数。'],
  tasks=[
   ('18111 队','冠军 · PDF 第 10 页 · 图 2.7.1','找出模拟次数和输入的最大改动幅度。对比太阳辐照与墙体热阻，哪一项对室温曲线的影响更明显？','两个数字、一个观察','m1'),
   ('17928 队','亚军 · PDF 第 9 页 · 图 7–10','观察 Home 1 的四张图。哪张图只改了楼层数？再选另一张图，指出它改变了哪一个住房条件。','图号及对应变量','m2'),
   ('17524 队','第三名 · PDF 第 8–9 页 · §1.6、图 9','读第 8 页，找出 Home 4 的初始温度和模型系数如何变化。再看第 9 页。曲线的上下界来自模拟，还是温度计？','上下界的来源','m3')],
  discuss='假设四次模拟的室温都在 29–30 ℃，同一间房、同一时刻实测 33 ℃。能说误差不到 1 ℃ 吗？',
  write='这是自拟练习数据。写出绝对误差范围，再列一个核对模型还缺的观测量。',
  solution='18111 队最多改变参数 10%，做了 1,000 次模拟，报告太阳辐照的影响更明显。17928 队的图 7 改楼层数，图 8 改建造年份。17524 队的图 9 给出扰动后的模拟范围。',
  limit='自拟题中，预测与实测的绝对差在 3–4 ℃。预测值彼此接近，仍可能同时偏低。要检验其他时刻的准确性，可补同一房间的独立逐时实测记录。三队的输入与房屋条件不同，不能按曲线宽度给准确度排名。',
  source='SIAM 获奖名单与三篇论文',key='proof',extra='页码按主办方 PDF 首页起算，含新增封面。练习数据与原论文结果分开使用。',
  alt=[('对照英文版','../model-check-en/'),('换一题查国奖','../award-check/')]),
 'model-check-en':dict(
  tag='02',lang='en',name='One heat wave, three sensitivity checks',file='model-check-en.pdf',
  h='Do 1,000 simulations count as 1,000 measurements?',
  intro='Three winning teams in the 2025 M3 Challenge modeled indoor heat. Split the papers among three readers. Compare notes in ten minutes.',
  question='What can sensitivity plots tell you on their own?',
  options=['How much an input matters','How many rooms were measured','Whether the predictions are accurate'],answer=0,
  tips=['That is exactly what these plots can show.','Model runs do not add measured rooms.','Predictions can cluster and still miss the observation.'],
  tasks=[
   ('18111','Champion · PDF p. 10 · Fig. 2.7.1','Find the number of runs and the largest input change. Did the curve move more with solar irradiance or wall resistance?','Record one input and its effect.','m1'),
   ('17928','Runner-up · PDF p. 9 · Figs. 7–10','Which Home 1 plot changes only the number of stories? Pick a second plot. What changed there?','Match two figures to two inputs.','m2'),
   ('17524','Third place · PDF pp. 8–9 · §1.6 and Fig. 9','Check the initial temperature and coefficients for Home 4. Where did the upper and lower curves come from?','Label both bounds and their source.','m3')],
  discuss='Suppose four runs all predict 29–30 °C and the room measures 33 °C at that time. Is the absolute error below 1 °C?',
  write='These values are fictional. Give the possible error range and one more observation you need.',
  solution='Team 18111 varied inputs by up to 10% in 1,000 runs and found a larger effect from solar irradiance. Team 17928 changed stories in Fig. 7 and construction year in Fig. 8. Team 17524 plotted simulated bounds.',
  limit='In the fictional example, the absolute errors are 3–4 °C. All four predictions are low. To check other times, compare with independent hourly measurements in the same room. The studies use different inputs, so interval width cannot rank accuracy.',
  source='SIAM results and original papers',key='proof',extra='M3 is a school-level contest. Page numbers include the cover added by SIAM.',
  alt=[('中文练习','../model-check/'),('Compare the papers','../modeling-en/')])
}

def content(slug,doc,records):
 en=doc['lang']=='en'
 def t(cn,us):return us if en else cn
 def src(key):return esc(records[key],quote=True)
 choices=''.join(f'<button type="button" class="pick" aria-pressed="false" data-key="{i}"><strong>{chr(65+i)}</strong>{esc(o)}</button>' for i,o in enumerate(doc['options']))
 feedback=''.join(f'<p data-tip="{i}" hidden>{esc(tip)}</p>' for i,tip in enumerate(doc['tips']))
 steps=''
 for i,(tag,label,body,hint,key) in enumerate(doc['tasks']):
  steps+=f'''<section class="task"><div class="role"><b>{chr(65+i)}</b><span>{esc(tag)}</span></div><div><a target="_blank" rel="noopener noreferrer" href="{src(key)}">{esc(label)} ↗</a>
<p>{esc(body)}</p><div class="line">{esc(hint)}</div></div></section>'''
 links=''.join(f'<a href="{esc(href)}">{esc(label)} →</a>' for label,href in doc['alt'])
 return f'''<div class="lesson" data-answer="{doc['answer']}">
 <div class="leaf"><b>{t("赛寻　／　组会练习","SAIXUN    /    STUDY GROUP")}　{doc['tag']}</b>
 <span>{t("3 人分读　·　建议 8–10 分钟","3 readers  ·  10 min")}</span></div>
 <h1>{esc(doc['h'])}</h1><p class="introtext">{esc(doc['intro'])}</p>
 <div class="kit"><a class="go" href="{RELEASE}{doc['file']}">{t("下载一页练习纸","Download worksheet")} ↓</a>
 <button type="button" id="print">{t("直接打印","Print")}</button>
 <button type="button" id="share">{t("复制给队友","Copy link")}</button><span id="notice" role="status"></span></div>
 <section class="prompt"><h2>{esc(doc['question'])}</h2><div class="opts">{choices}</div><div role="status" id="answer">{feedback}</div></section>
 <div class="spread"><h2>{t("分头查原文","Check the sources")}</h2><span>{t("每人选一项","One per reader")}</span></div>
 {steps}
 <div class="question"><h2>{t("一起判断","Discuss")}</h2><p>{esc(doc['discuss'])}</p><small>{esc(doc['write'])}</small><div class="space" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>
 <details class="key"><summary>{t("讨论完，再看参考答案","Compare with an example answer")}</summary><p>{esc(doc['solution'])}</p><p>{esc(doc['limit'])}</p></details>
 <div class="credit"><div><a target="_blank" rel="noopener noreferrer" href="{src(doc['key'])}">{esc(doc['source'])} ↗</a>
 <p>{esc(doc['extra'])}</p><small>{t("练习由赛寻编写。引文请标注原作者和出处。","Exercise by Saixun. Cite the original teams and sources.")}</small></div>
 <div class="scan"><canvas id="qr" width="270" height="270" role="img" aria-label="{t("扫码打开在线题与答案","Online worksheet and answers")}"></canvas><a href="{BASE}{slug}/">{t("扫码核对答案","Scan to check")}</a></div></div>
 <div class="further">{links}<a href="../group/">{t('一分钟练答辩','Practice in Chinese')}</a><a href="../studio{'-en' if en else ''}/">{t('留一句复盘','Save a note')}</a></div>
 </div><script src="../vendor/qrcode-1.4.4.js" defer></script><script src="../workshop.js" defer></script>'''

def make(render,projects,allrows):
 d={row['id']:row for row in allrows}
 assert d['s14-8']['title']==d['g25-324']['title'] and d['s14-8']['school']==d['g25-324']['school']=='清华大学'
 assert (d['s14-8']['award'],d['g25-324']['award'])==('金奖','银奖')
 sources=dict(thu=d['cc-qh']['links'][0][1],cup=d['s14-8']['links'][0][1],
              inno=MOE+'W020261215618052139487.pdf#page=42',notice=MOE+'t20260227_1429516.html',
              proof=projects['us-m31']['links'][-1][1])
 for i,p in [(1,10),(2,9),(3,8)]:sources['m'+str(i)]=projects['us-m3'+str(i)]['links'][0][1].split('#')[0]+'#page='+str(p)
 assert all(u.startswith('https://') for u in sources.values())
 for slug,doc in SHEET.items():
  render(slug+'/',doc['name'],doc['intro'],content(slug,doc,sources),doc['lang'])
