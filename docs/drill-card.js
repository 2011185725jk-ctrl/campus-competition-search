/* Two printable sides for the same fictional drill. Only authored questions, never
   notices, answers, project names, browser state or search fields, belong here. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const desk = by('drillCards');
  const round = by('round'), pair = by('line'), dates = by('extract');
  if (!desk || !(round || pair || dates)) return;

  // Each pair of labels is a visual comparison, never a chart of invented results.
  // Follow-up, sample answer, then something concrete to ask a teammate for.
  const lessons = {
    vision: [['48 件','原方法检出','57 件','新方法检出'],
      '你拿哪个数当分母？两次能共用它吗？',
      '这两次分别检出 48 件和 57 件。还要确认实际缺陷数，才能比较召回率。',
      '在两张测试表上圈出样本编号、实际缺陷数和漏检数。'],
    survey: [['120 份','发放问卷','92 份','有效答卷'],
      '如果把没收到有效回答的 28 份都算成反对票呢？',
      '在 92 份有效问卷中，69 份选择赞成，占有效答卷的 75%。',
      '把发放、回收、有效和赞成四个数字分别圈出来。没有记录的就写未知。'],
    design: [['2 万次','累计播放','5 千人','去重观众'],
      '一个人看一次，另一个人看七次，平均是多少？',
      '同一统计期内，预告片人均播放 4 次。个人观看次数的分布还有待核实。',
      '把统计时间和去重方法对齐。想说多数观众反复看过，还得查观看次数的分布。'],
    model: [['三年','计算平均值','第三年','留作测试'],
      '站在第二年年末，你能算出这个平均值吗？',
      '我会先保留第三年作测试，用前两年算出填补值，再按相同规则处理测试输入。',
      '检查填补、标准化和选参数各用了哪段数据。只在有真实观测值的目标上打分。'],
    venture: [['8 笔','试用费','5 个','客户编号'],
      '老客户分三次付款，应该算几家新增客户？',
      '目前确认有 8 笔试用费，涉及 5 个客户编号。首次付费的客户数还在核对。',
      '按客户主体合并账户，核对每家首笔有效付款的日期，再按统计期筛选。'],
    impact: [['30 人','活动前','50 人','活动后'],
      '同期还有什么变化，也可能让更多人来？',
      '活动后记录的参加人数比活动前多 20 人。活动本身带来多少增量，还需核实。',
      '把开放时长、场地和去重方式放在同一张表里，再找一个可比较的场地。'],
    benchmark: [['10 度','旧机每小时','8 度','新机每小时'],
      '如果新机这一小时少做了 20 件呢？',
      '在这次测试中，新机一小时的用电量少了 20%。每件合格品的耗电量还要另算。',
      '找出同一批次的电表读数和合格品数量，用总耗电量除以合格件数。'],
    evaluation: [['1,000 帧','同一段视频','200 帧','随机测试'],
      '测试集里的一张图，跟训练集里的上一帧能有多像？',
      '这次测试只覆盖了原视频。跨地点的效果，留到新地点采集后再评价。',
      '按原始视频和拍摄地点检查训练集与测试集。另留一个地点做最终验证。'],
    repeat: [['10 次','连续运行','10 次','运行成功'],
      '换一个人，换一间教室，还会一样吗？',
      '相同操作者在本次条件下连续测试 10 次，10 次成功。其他条件还没有验证。',
      '写清每次从什么状态开始、怎样算成功。请队友照着操作，失败的也要记。'],
    novelty: [['同名','项目检索','首创','技术判断'],
      '别的团队给同一项技术换个名字，你还能搜到吗？',
      '在本轮检索范围内，未发现同名项目。技术差异还需逐项比对。',
      '把项目名换成要解决的问题和所用方法。留下检索日期、数据库和最相近的方案。'],
    general: [['截图','片段','原件','完整名单'],
      '翻到目标行，没看见它属于哪一组怎么办？',
      '这里只看得到名单的一部分。等我核实完整附件和分组页，再标注奖项。',
      '从主办方通知打开附件。把组别所在页与项目所在页一起记下，给队友复查。'],
    names: [['同校','第一条线索','同名','第二条线索'],
      '如果同一所学校里有两支队伍都用这个简称呢？',
      '两条记录里出现了相同简称。团队是否相同，目前还不能确认。',
      '从两届主办方的结果附件查全称，再找校方报道中能把两次参赛联系起来的句子。'],
    rail: [['轨旁','测试照片','车顶','待验证部位'],
      '评委只让你再拍一组照片，你去哪里拍？',
      '现有测试用的是轨旁设备图像。车顶缺陷的识别效果，还要用独立样本验证。',
      '分开列出拍摄部位、光照和缺陷类型。让队友指出测试中还没有覆盖的组合。'],
    weather: [['三处','测试地点','白天','测试时段'],
      '假如地点不变，但时间换到夜里呢？',
      '三个场地的白天测试均已通过。夜间和雨天的表现还没有验证。',
      '横向写场地，纵向写天气和时段。只给有记录的格子打勾。'],
    video: [['一次','成功演示','几次','全部尝试'],
      '从按下开关之前开始，队友还需要知道什么？',
      '视频记录了一次成功运行。能否重复，还需按同一操作步骤再测。',
      '让没参与演示的队友只看操作单做一次，记下他不得不停下来询问的第一步。'],
    latency: [['10 秒','原方案','6 秒','新方案'],
      '你测的是一次用了多久，还是一分钟做了多少次？',
      '本次任务的耗时从 10 秒降到 6 秒，下降了 40%。吞吐量需要另测。',
      '固定任务规格、并发数与测量时长，记录完成任务的总数，再算每秒完成量。'],
    curve: [['单次','最好结果','多次','整体表现'],
      '要是把两组最好的那次都拿掉，结论还能成立吗？',
      '这张图展示单次较好结果。整体表现还需要比较所有有效测试记录。',
      '按相同标准列出两组的全部有效记录和剔除原因，再比较分布。'],
    heritage: [['留存','原始记录','补画','设计部分'],
      '观众能一眼看出哪些细节出自设计者吗？',
      '本图含设计补画。原始记录、推断复原和创意表达在图例中分开说明。',
      '给每个复原细节标上依据和来源。没有资料支持的区域单独说明。'],
    queue: [['5 分钟','平均缩短','多少','流程贡献'],
      '要是同期多开了一个窗口呢？',
      '调整后平均等待时间缩短了五分钟。流程变化对结果的影响还需单独估计。',
      '把时段、人数、窗口数列在一起，比较类似窗口调整前后的变化。'],
    simulation: [['10 次','模型运行','几次','实物测试'],
      '换成真实设备，哪个条件最可能不一样？',
      '模型运行 10 次都符合预期。这些结果只描述仿真表现，实物仍待验证。',
      '选出一个模型假设，写下实物怎么测、用什么尺度判断偏差。'],
    contract: [['签约','合同记录','实付','到账记录'],
      '同一家客户签了合同又付了钱，应该数几次？',
      '我会按到账记录统计付费客户，同一家只算一次。签约情况单列。',
      '按同一截止日核对订单号、客户编号、收款和退款记录。'],
    families: [['100 次','服务记录','几户','受益家庭'],
      '一户家庭来了三次，分别贡献多少次和多少户？',
      '我们记录了 100 次服务。覆盖多少户家庭，要按户去重后再报告。',
      '用匿名户号检查重复服务。涉及家庭身份的原始信息留在授权范围内。'],
    paper: [['获奖','名单信息','方法','论文原文'],
      '如果名单只写了项目名称，你在哪一页找到实验条件？',
      '名单能核实获奖情况。项目采用什么方法、效果如何，等查到公开原文后再说。',
      '请队友用项目全称检索公开论文或报告，分别标出方法和结果的页码。'],
    award: [['入围','新闻报道','金奖','最终结果'],
      '你要把哪份文件给评委看，才能把奖项写进答辩稿？',
      '目前能确认项目入围。最终奖项待核对主办方正式公布的结果。',
      '核对比赛全名、届次和赛道，再看名单分组。只有入围报道就保留原来的表述。'],
    deadline: [['周三前','队员交给学院','周五前','学院完成推荐'],
      '谁交给谁？通知里有没有写清具体时刻？',
      '我按周三前的要求交给学院，周五前是学院完成推荐的安排。具体几点再向学院核实。',
      '找本院最新通知，圈出主语、动作、收件方和截止时刻，单独查有没有补充通知。']
  };
  const pairMarks = {
    vision: ['80%','原召回率','95%','新召回率'],
    survey: ['92 份','有效问卷','69 人','表示赞成'],
    design: ['2 万次','线上播放','多少人','到场观众'],
    model: ['三年','已有记录','明年','预测目标'],
    venture: ['32 家','合作意向','8 家','付费试用']
  };


  // The calendar uses one invented example. All the other question/answer pairs
  // come from the same authored strings shown on screen, not from user fields.
  function current() {
    if (dates) {
      const [marks,probe,say,check] = lessons.deadline;
      return {topic:'报名与交件', marks, probe, say, check,
        question:'队员周三前交给学院，学院周五前推荐。队员该按哪个期限准备？',
        why:'先看是谁的任务。学院得先收到作品，才能完成推荐。把校级推荐日当作学生交稿日，可能错过院内收件。'};
    }
    if (pair) {
      const active = document.querySelector('.practice [data-choice][aria-pressed=true]');
      if (!active || !Object.hasOwn(pairMarks, active.dataset.choice)) return;
      const marks = pairMarks[active.dataset.choice];
      return {topic:active.textContent, marks, question:pair.textContent, probe:by('question').textContent,
        why:by('why').textContent, say:by('say').textContent, check:by('check').textContent};
    }
    const kind = round.dataset.card;
    if (round.hidden || !Object.hasOwn(lessons,kind)) return;
    const [marks,probe,say,check] = lessons[kind];
    return {topic:by('roundType').selectedOptions[0].text, marks, probe, say, check,
      question:by('roundQuestion').textContent, why:by('roundHint').textContent};
  }

  // Browsers with a Chinese segmenter preserve word boundaries. In every
  // browser, numbers stay with their units and sentences keep punctuation.
  let breaker;
  try { breaker = new Intl.Segmenter('zh-CN',{granularity:'word'}); } catch {}
  function split(s) {
    const parts=s.split(/(周[一二三四五六日天]前|查得出|答辩稿|付过钱|最后一笔|成功演示|用电记录|平均用电量|两百帧|哪一届|哪届|\d+(?:[.,]\d+)*(?:%| *[千万]?(?:个百分点|分钟|秒钟|小时|[笔件帧户人名家次度份秒个组张条位段年天所]))?)/u);
    return parts.flatMap((p,i)=>{
      if (!p) return [];
      if (i%2) return [p];
      return breaker ? Array.from(breaker.segment(p),v=>v.segment) : Array.from(p);
    });
  }
  function wrap(c,words,width) {
    const n=words.length, layout=Array(n+1);
    layout[n]={cost:0,lines:[]};
    for(let i=n-1;i>=0;i--) {
      if (!words[i].trim()) {layout[i]=layout[i+1];continue;}
      if (/^[，。、；：！？）》”】,.?!%]/.test(words[i])) continue;
      let row='';
      for (let j=i+1;j<=n;j++) {
        row+=words[j-1];
        if (!layout[j] || !words[j-1].trim() || /[（《“【]$/.test(row)) continue;
        const used=c.measureText(row).width/width;
        if (used>1) break;
        let cost=layout[j].cost+1+(1-used)**2*3.2;
        if (j<n) {
          if (/[，。、；：！？]$/.test(row)) cost-=.47;
          if (/^[吗呢的了们着过]/.test(words[j])) cost+=1.6;
          if (/[把被在也和从由拿向能对就每更要给用或]$/.test(row)) cost+=.52;
        }
        if (i>0&&used<.22) cost+=2.1;
        if (!layout[i]||cost<layout[i].cost)layout[i]={cost,lines:[row,...layout[j].lines]};
      }
    }
    return layout[0]?.lines;
  }
  const typeface = 'Arial,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  function draw(item,answer) {
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1440;
    const c=canvas.getContext('2d',{alpha:false});
    if (!c) throw Error('canvas unavailable');
    const ink='#0a393a', paper='#fffaf0', muted='#395854';
    const [dark,light,accent]=
      /数学|建模|检测|性能|样本|复现/.test(item.topic)?['#163257','#afddff','#154e83']:
      /商业|原始|交件|创新/.test(item.topic)?['#0b403e','#e0f48b','#8c3518']:
      ['#502738','#ffc69c','#8a2943'];
    const rule=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const font=(size,bold=true)=>{c.font=(bold?'700 ':'500 ')+size+'px '+typeface;};
    function text(s,x,y,size,color,align='left',bold=true) {
      c.textAlign=align;c.fillStyle=color;font(size,bold);c.fillText(s,x,y);
    }
    // Reserve the same vertical bands at any system font. Omit a broken preview
    // rather than cutting off a source limitation or the last line of an answer.
    function paragraph(s,y,height,large,small,color,bold=true,leading=1.37) {
      const words=split(s);
      for (let size=large;size>=small;size-=2) {
        font(size,bold);
        const lines=wrap(c,words,936);
        if (!lines)continue;
        const spare=height-size-(lines.length-1)*size*leading;
        if (spare<0) continue;
        const top=y+Math.min(spare*.28,large>70?44:22);
        lines.forEach((v,i)=>text(v,72,top+size*(.89+i*leading),size,color,'left',bold));
        return;
      }
      throw Error('text does not fit');
    }
    function stamp() {
      c.save();c.translate(93,78);c.rotate(-Math.PI/4);
      c.strokeStyle=light;c.lineWidth=7;
      c.strokeRect(-17,-17,34,34);rule(-4,-4,26,8,light);c.restore();
      text('赛寻',137,94,45,paper);
      text(answer?'×  竞赛助手':'一分钟答辩',259,94,36,paper,'left',false);
      text(answer?'02   /   核对':'01   /   题目',1008,94,38,light,'right');
    }
    function slip(x,angle,num,desc,tint) {
      c.save();
      c.translate(x,337);c.rotate(angle);
      c.shadowOffsetY=17;c.shadowBlur=25;c.shadowColor='rgba(0,12,23,.27)';
      c.beginPath();c.moveTo(-198,-133);c.lineTo(151,-133);c.lineTo(198,-86);
      c.lineTo(198,133);c.lineTo(-198,133);c.closePath();c.fillStyle=tint;c.fill();
      c.shadowColor='transparent';
      c.beginPath();c.moveTo(151,-133);c.lineTo(151,-86);c.lineTo(198,-86);
      c.fillStyle='rgba(12,43,47,.23)';c.fill();
      text(desc,-164,-63,35,dark);
      rule(-164,-35,325,2,'rgba(12,43,47,.25)');
      const size = num.length<=3 ? 96 : num.length<=5 ? 86 : 80;
      text(num,-168,79,size,dark);
      c.restore();
    }
    rule(0,0,1080,1440,paper);
    rule(0,0,1080,answer?150:549,dark);
    stamp();
    if (!answer) {
      c.fillStyle='rgba(255,255,255,.21)';
      for(let y=164;y<532;y+=30)for(let x=14;x<1080;x+=30)c.fillRect(x,y,3,3);
      slip(272,-.071,item.marks[0],item.marks[1],paper);
      slip(808,.071,item.marks[2],item.marks[3],light);
      c.beginPath();c.arc(540,337,49,0,Math.PI*2);c.fillStyle=dark;c.fill();
      c.strokeStyle=paper;c.lineWidth=3;c.stroke();
      text('?',540,361,68,paper,'center');
      text(item.topic+'   /   虚构练习',72,652,38,accent);
      paragraph(item.question,687,418,84,56,dark,true,1.29);
      rule(72,1152,936,3,dark);
      text('队友追问',72,1225,36,accent);
      paragraph(item.probe,1263,146,46,38,ink);
    } else {
      text(item.topic+'   /   虚构练习',72,240,36,accent);
      text(item.marks[0]+'   ·   '+item.marks[2],1008,240,36,muted,'right');
      rule(72,294,224,55,light);
      text('可以这样说',84,335,39,dark);
      paragraph(item.say,371,298,62,44,dark,true,1.32);
      rule(72,711,936,2,'#b2bfb3');
      text('先核对',72,784,37,accent);
      paragraph(item.why,828,241,46,38,ink,false,1.4);
      rule(72,1110,936,2,'#b2bfb3');
      text('回到自己的项目',72,1182,37,accent);
      paragraph(item.check,1224,178,44,36,ink,false,1.41);
    }
    return canvas;
  }


  const pic = by('cardImage'), link = by('cardSave'), plain = by('cardText');
  const state = by('cardState'), copy = by('cardCopy');
  const switches = [by('cardFirst'),by('cardSecond')];
  let page = 0, revision = 0, objectUrl = '', copyText = '';
  function release() {
    revision++;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = '';
    pic.removeAttribute('src');pic.alt='';pic.hidden=true;
    link.removeAttribute('href');link.removeAttribute('download');link.hidden=true;
    state.textContent='';plain.textContent='';plain.hidden=true;
    copyText='';copy.disabled=true;
  }
  function fallback() {
    plain.hidden=false;
    state.textContent='浏览器没有生成图片，可以直接复制下方文字。';
  }
  function show(n) {
    release();
    const item=current();
    if (!item) {desk.hidden=true;return;}
    const stamp=revision;
    page=n;
    switches.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===page)));
    const title = item.topic+' · 虚构练习';
    const side = n ? '02-核对' : '01-题目';
    const headline = n ? '核对' : '题目';
    copyText=['赛寻 · 一分钟答辩　'+title,
      ...(n?['可以这样说　'+item.say,'先核对　'+item.why,'回到自己的项目　'+item.check]:
        [item.question,'队友追问　'+item.probe])].join('\n\n');
    copy.textContent='复制'+headline+'文字';
    copy.disabled=false;plain.textContent=copyText;
    state.textContent='正在生成图片…';
    try {
      draw(item,!!n).toBlob(blob=>{
        if (revision!==stamp || !desk.open) return;
        if (!blob) return fallback();
        try {
          objectUrl=URL.createObjectURL(blob);
          pic.alt=copyText;pic.hidden=false;pic.src=objectUrl;
          link.href=objectUrl;link.download='赛寻-'+item.topic+'-'+side+'.png';
          link.textContent='保存'+headline+'图 ↓';link.hidden=false;
          state.textContent='';
        } catch {fallback();}
      },'image/png');
    } catch {fallback();}
  }
  function changed() {
    release();
    desk.hidden=!current();
    if (desk.open && !desk.hidden) show(0);
  }
  switches.forEach((b,i)=>b.onclick=()=>{if (page!==i) show(i);});
  desk.ontoggle=()=>{if (desk.open) show(0);else release();};
  copy.onclick=async()=>{
    const stamp=revision;
    try {
      await navigator.clipboard.writeText(copyText);
      if (revision===stamp) state.textContent='文字已复制，不含链接。';
    } catch {
      if (revision!==stamp) return;
      state.textContent='请手动复制下方文字。';plain.hidden=false;
      const sel=window.getSelection(), r=document.createRange();
      if (sel) {r.selectNodeContents(plain);sel.removeAllRanges();sel.addRange(r);}
    }
  };
  if (round) round.after(desk);
  else if (pair) by('reason').after(desk);
  else {
    by('skillPractice').before(desk);
    by('cardMenu').textContent='存交件练习图，分清两个期限';
    by('cardTip').textContent='只含虚构的交件题，不含通知原文和实际日期。先发题目图，答完再对答案。';
  }
  (round||pair)?.addEventListener('drillchange',changed);
  changed();
  window.addEventListener('pagehide',()=>{desk.open=false;release();});
})();
