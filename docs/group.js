/* One public exercise ID travels between teammates. All timing stays on this device. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const fields = ['line','question','why','say','check'];
  const tasks = {
    vision: fields.map(id => by(id).textContent),
    survey: [
      '92 份有效问卷里，69 人支持。能说全校 75% 支持吗？',
      '问卷在图书馆门口发放。谁可能没有被问到？',
      '69 ÷ 92 等于 75%。分母是这次调查中给出有效回答的人。发放地点和时段都可能影响样本构成。',
      '在本次图书馆门口收回的 92 份有效问卷中，69 人支持这项建议，占 75%。',
      '找出招募方式、调查时段和无效问卷的判定规则。要推断全校情况，还需说明抽样和代表性。'
    ],
    venture: [
      '32 家有意向，8 家付费试用。转化率就是 25% 吗？',
      '要核对这 25%，你会拿哪两张表？',
      '题目只明确了 8 家付费试用。两组客户可能有重合，也不知道 8 家是否全部来自这批意向客户。',
      '目前有 8 家客户付费试用。另有一份含 32 家意向客户的记录，两份名单的重合情况待核对。',
      '核对收款记录、统计时点和客户去重规则。没有同一批客户的跟进记录，别急着写转化率。'
    ],
    model: [
      '用三年用电记录预测明年，能把日期打乱再测试吗？',
      '做出预测的那一天，哪些数据还拿不到？',
      '预测未来时，随机拆分可能让后来的信息参与早期训练。按先后顺序留出一段完整时间做测试，更接近使用场景。',
      '按时间排序，用前两年建立模型，把第三年留作一次独立检验。确定模型后，再用三年记录预测下一年。',
      '用时间轴标出划分点。只在训练期拟合预处理步骤，测试期不能参与选参数。一次回测无法保证未来表现。'
    ],
    design: [
      '预告片播放 2 万次，能推算有多少人到场吗？',
      '一个人播放三次，后台会记几条？到场人数又从哪儿来？',
      '平台播放次数可能含重复观看。到场人数要靠同一场次的签到或核销数据，线上播放两万次推不出现场人数。',
      '截至统计日，平台显示预告片累计播放 2 万次。到场人数待现场核销记录去重后补充。',
      '把线上传播和现场参与分成两列，分别写清时间范围、数据来源与去重规则。'
    ]
  };
  const options = [...document.querySelectorAll('.pickers button')];
  const base = document.querySelector('link[rel=canonical]').href;
  const message = '只复制题目和链接，计时各自开始。';
  let active, end=0, left=60000, interval=null;
  function paint() {
    const s = Math.ceil(left/1000);
    by('time').textContent = s===60 ? '01:00' : '00:' + String(s).padStart(2,'0');
    by('time').classList.toggle('done',!left);
  }
  function stop(){
    clearInterval(interval); interval=null;
  }
  function reset(){
    stop();left=60000;paint();by('timerNote').textContent='';by('clock').textContent='开始计时';
  }
  function tick(){
    left=Math.max(0,Math.min(60000,end-Date.now()));paint();
    if(left===0){
      stop();by('clock').textContent='再练一次';by('timerNote').textContent='一分钟到了，可以展开解析。';
    }
  }
  by('clock').onclick=()=>{
    if(interval!==null){
      tick();if(!left)return;
      stop();by('clock').textContent='继续';return;
    }
    if(!left)reset();
    end=Date.now()+left;
    interval=setInterval(tick,200);by('clock').textContent='暂停';tick();
  };
  document.addEventListener('visibilitychange',()=>{if(interval!==null)tick()});
  by('again').onclick=reset;
  function scan(link){
    const c=by('qr');
    if(typeof qrcode!=='function'){c.hidden=true;return}
    const qr=qrcode(0,'M');qr.addData(link,'Byte');qr.make();
    const ctx=c.getContext('2d'),n=qr.getModuleCount(),step=Math.floor(c.width/(n+8)),p=Math.floor((c.width-step*n)/2);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#103835';
    for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))ctx.fillRect(p+j*step,p+i*step,step,step);
  }
  function select(id){
    if(!Object.prototype.hasOwnProperty.call(tasks,id))id='vision';
    if(id===active)return;
    active=id;reset();
    by('reason').open=false;
    by('manualCopy').hidden=true;by('manualCopy').value='';by('shareNote').textContent=message;
    options.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.choice===active)));
    fields.forEach((f,i)=>{by(f).textContent=tasks[id][i]});
    by('counter').textContent='第 '+(Object.keys(tasks).indexOf(id)+1)+' 题　/　虚构练习';
    by('deep').href='https://2011185725jk-ctrl.github.io/write-competition-application/defense/#q='+id;
    scan(base+'#'+id);
    by('line').dispatchEvent(new Event('drillchange'));
  }
  options.forEach(b=>b.onclick=()=>{
    const topic=b.dataset.choice;
    select(topic);
    try{history.replaceState(null,'','#'+topic)}catch{}
  });
  by('shareQuestion').onclick=async()=>{
    const id=active,link=base+'#'+id;
    const invitation=tasks[id][0]+'\n组会前先各答一次，再对一下怎么改。虚构练习，限时一分钟。\n'+link;
    try{
      await navigator.clipboard.writeText(invitation);
      if(active===id){by('shareNote').textContent='已复制。粘贴到会话里即可。';by('manualCopy').hidden=true;}
    }catch{
      if(active!==id)return;
      const box=by('manualCopy');box.value=invitation;box.hidden=false;box.select();
      by('shareNote').textContent='请手动复制下方文字。';
    }
  };
  function load(){
    if(location.hash!=='#take'||!active)select(location.hash.slice(1));
  }
  window.addEventListener('hashchange',load);load();
})();
