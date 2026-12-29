/* Public sharing uses reviewed entries only. Personal exports contain fixed actions and verified dates. */
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const scope=el('agenda');
  const data=JSON.parse(el('datesData').textContent);
  const rows=data.items, schools=data.schools, byId=new Map(rows.map(r=>[r.id,r]));
  const origin='https://2011185725jk-ctrl.github.io/campus-competition-search/deadlines/';
  const query=el('campusQuery'), race=el('chooseContest'), role=el('chooseRole'), past=el('showPast');
  const mode={学生:'学生提交',答辩:'入围答辩',校级:'校级节点',学院:'学院报送'};
  const direct=r=>['学生','答辩'].includes(r.who);
  const fold=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
  const name=r=>schools[r.school].name;
  const url=r=>origin+'#'+r.id;
  const part=(r,q)=>el(r.id).querySelector(q);
  const stamp=r=>part(r,'time').textContent.replace(/\s+/g,' ').replace(/(\d) (年|月|日)/g,'$1$2').replace(/([年月]) /g,'$1');
  const day=86400000;
  const dateCN=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  const prior=r=>new Date(Date.parse(r.date)-day).toISOString().slice(0,10);
  let hideTimer,showSchool='';
  function tell(message){
    clearTimeout(hideTimer);
    const t=el('message');
    t.textContent=message;t.hidden=false;
    hideTimer=setTimeout(()=>{t.hidden=true;},4200);
  }
  function timeState(r){
    const today=dateCN();
    const diff=Math.round((Date.parse(r.date)-Date.parse(today))/day);
    let expired=diff<0;
    if(diff===0&&r.when.includes(':')){
      const end=r.when.split('–').at(-1).split(':').map(Number);
      expired=Date.now()>=Date.parse(r.date+'T00:00:00+08:00')+(end[0]*60+end[1])*60000;
    }
    const label=expired?'日期已过 · 仅供核对':diff===0?'就是今天 · 请核实':diff===1?'明天 · 先确认时刻':diff<=14?'距所列日期 '+diff+' 天':'';
    return {diff,expired,label};
  }
  function annotate(){
    for(const r of rows){
      const t=timeState(r),d=el(r.id);
      d.classList.toggle('spent',t.expired);
      const note=part(r,'.until');
      note.classList.toggle('soon',!t.expired&&t.diff<=3);
      note.textContent=t.label;
      part(r,'.recordControls').hidden=t.expired;
      const save=part(r,'.saveDay');
      if(save){
        save.hidden=t.diff<1||t.expired;
        part(r,'.linksNote').hidden=save.hidden;
        save.title='导出 '+prior(r)+' 的全天复核事项，导入日历后生效';
        save.setAttribute('aria-label','存复核日 '+prior(r)+'，下载日历文件');
      }
    }
    const tip=scope.querySelector('.duo'),shown=timeState(byId.get('sspu-ic')).expired;
    tip.classList.toggle('arrived',shown);
    if(shown)tip.querySelector('.follow').textContent='回看例子　→';
    const remain=rows.some(r=>!timeState(r).expired);
    el('showLabel').hidden=!remain||!rows.some(r=>timeState(r).expired);
    if(!remain)past.checked=true;
    scope.classList.toggle('archived',!remain);
  }
  // Match a school and an event separately, even when the query has no spaces.
  // Never label a recommendation or a materials check as a registration deadline.
  const index=new Map(rows.map(r=>[r.id,[r.school,...schools[r.school].aliases.split(' '),name(r),r.contest,
    r.task,r.unit,mode[r.who],r.date,stamp(r),...r.requirements].map(fold).join(' ')]));
  const names=[...new Set(Object.values(schools).flatMap(c=>[c.name,...c.aliases.split(' ')]))]
    .filter(x=>x.length>1).sort((a,b)=>b.length-a.length);
  const knownSchool=new RegExp(names.map(s=>s.normalize('NFKC').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'giu');
  function readQuery(input){
    const text=input.normalize('NFKC').replace(/^(?:请问|想查|查一下|查询|查)/u,'').replace(/中国国际大学生创新大赛|创新大赛|国创(?!赛)/gu,'国创赛')
      .replace(/大挑(?!战杯)/gu,'挑战杯')
      .replace(/(?:20\d\d年)?\d{1,2}月\d{1,2}号/g,v=>v.slice(0,-1)+'日')
      .replace(knownSchool,(word,at,s)=>at&&/[\p{L}]/u.test(s[at-1])?word:' '+word+' ')
      .replace(/([0-9]{4})年?(?![0-9])/g,' $1 ')
      .replace(/(国创赛|挑战杯|附件\s*[0-9]+|申报书|商业计划书|PPT|报名|答辩|摸底|推荐|选拔|报送|作品申报)/gi,' $1 ')
      .replace(/什么时候交|什么时候|何时|哪一天|哪天|几号|截止日期|截止时间|校赛时间|时间|日历|日期|院赛|校赛|交稿|交件|收件|截止|通知|怎么报/g,' ');
    const terms=text.split(/[\s,，、]+/).map(fold).filter(s=>s&&!['的','前','在','是','交','查','吗','啊'].includes(s));
    return {terms:terms.filter(s=>s!=='报名'),signup:terms.includes('报名')};
  }
  function render(){
    const {terms,signup}=readQuery(query.value);
    const candidates=rows.filter(r=>(!race.value||r.contest===race.value)&&(!role.value||direct(r)===(role.value==='team'))
      &&(!showSchool||r.school===showSchool)&&terms.every(s=>index.get(r.id).includes(s)));
    const registrations=signup?candidates.filter(r=>r.task.includes('报名')):[];
    const related=signup&&!registrations.length&&candidates.length>0;
    const visible=new Set(registrations.length?registrations:candidates);
    let n=0,expired=0;
    for(const r of rows){
      const skip=!visible.has(r);
      const old=timeState(r).expired;
      if(old&&!skip)expired++;
      const d=el(r.id);
      d.hidden=skip||(old&&!past.checked);
      if(!d.hidden)n++;
    }
    el('matches').textContent=n+' 个时间点'+(past.checked&&expired?' · 已过 '+expired+' 个':'');
    const clarification=el('relatedNotice');
    if(clarification)clarification.hidden=!n||!related;
    el('none').hidden=!!n;
    if(!n&&expired&&!past.checked)el('matches').textContent='有 '+expired+' 个已过日期';
  }
  function clear(){
    query.value='';race.value='';role.value='';showSchool='';past.checked=false;annotate();
  }
  function unlink(){
    try{if(location.hash)history.replaceState(null,'',location.pathname);}catch{/* Local files. */}
  }
  function move(node,focus){
    if(focus)focus.focus({preventScroll:true});
    node.scrollIntoView({block:'start'});
  }
  function route(){
    const key=location.hash.slice(1);
    if(key==='extract'){
      el('extract').open=true;move(el('extract'),el('extract').querySelector('summary'));return;
    }
    if(key==='help'){move(el('help'));return;}
    const params=new URLSearchParams(key);
    const school=params.get('school'),contest=params.get('contest');
    clear();
    if((!school||Object.hasOwn(schools,school))&&(!contest||['cup','innovation'].includes(contest))&&(school||contest)){
      if(school){showSchool=school;query.value=schools[school].name;}
      if(contest)race.value=contest==='cup'?'挑战杯':'国创赛';
      const candidates=rows.filter(r=>(!school||r.school===school)&&(!contest||r.contest===race.value));
      if(candidates.length&&candidates.every(r=>timeState(r).expired))past.checked=true;
      render();move(el('lookup'));return;
    }
    const row=byId.get(key);
    if(row){
      if(timeState(row).expired)past.checked=true;
      render();
      const d=el(key);d.open=true;
      move(d,d.querySelector('summary'));return;
    }
    render();
    if(key)tell('没有对应的公开条目。请重新选择学校。');
  }
  for(const field of [query,race,role,past]){
    field.addEventListener(field===query?'input':'change',()=>{
      if(field===query)showSchool='';
      unlink();render();
    });
  }
  for(const id of ['clearSearch','noReset']){
    el(id).onclick=()=>{clear();unlink();render();move(el('lookup'),query);};
  }
  for(const b of scope.querySelectorAll('[data-school]')){
    b.onclick=()=>{
      const h='#school='+b.dataset.school;
      if(location.hash===h)route();else location.hash=h;
    };
  }
  scope.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(a&&location.hash===a.getAttribute('href')){e.preventDefault();route();}
  });
  const download=(blob,file)=>{
    const target=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=target;a.download=file;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(target),30000);
  };
  function practiceText(r){
    return [
      name(r)+' · '+r.unit,
      r.contest+' / '+r.task+' / '+mode[r.who]+'　'+stamp(r)+'（北京时间）',
      ...r.requirements.map(x=>'□ '+x),
      (direct(r)?'':'团队先问学院何时收件。')+r.note,
      '校方通知 '+r.source,
      '赛寻清单 '+url(r),
      '整理于 '+data.checked+'，以最新院校通知为准。'
    ].join('\n');
  }
  async function copy(r){
    const msg=practiceText(r);
    try{await navigator.clipboard.writeText(msg);tell('已复制清单与校方出处。未包含任何勾选或输入。');}
    catch{
      const box=el('copyBox'),area=box.querySelector('textarea');
      area.value=msg;
      if(typeof box.showModal==='function')box.showModal();
      else box.open=true;
      area.focus();area.select();
    }
  }
  el('copyBox').querySelector('button').onclick=()=>{el('copyBox').close();};
  function escapeICS(s){
    return s.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
  }
  function foldLine(s){
    let out='',length=0;
    const utf8=new TextEncoder();
    for(const c of s){
      const n=utf8.encode(c).length;
      if(length+n>75){out+='\r\n ';length=1;}
      out+=c;length+=n;
    }
    return out;
  }
  // Common serializer. Accept reviewed public records, or validated dates and
  // a fixed task label. The free-text notice never enters an event or a URL.
  function saveDays(events,filename){
    const stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Saixun//Campus checklist//ZH','CALSCALE:GREGORIAN'];
    for(const entry of events){
      const iso=entry.date.replaceAll('-','');
      lines.push('BEGIN:VEVENT','UID:check-'+entry.id+'-'+entry.date+'@2011185725jk-ctrl.github.io',
        'DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+prior(entry).replaceAll('-',''),'DTEND;VALUE=DATE:'+iso,
        'TRANSP:TRANSPARENT','SUMMARY:'+escapeICS(entry.title),'DESCRIPTION:'+escapeICS(entry.description));
      if(entry.source)lines.push('URL:'+entry.source);
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR','');
    const content=lines.map(foldLine).join('\r\n');
    download(new Blob([content],{type:'text/calendar;charset=utf-8'}),filename);
  }
  function calendar(r){
    if(!direct(r)||dateCN()>=r.date){tell('复核日已过，请直接查看原通知。');return;}
    const start=prior(r);
    saveDays([{id:r.id,date:r.date,source:r.source,
      title:'提前核对 · '+name(r)+' · '+r.unit+' · '+r.contest+' '+r.task,
      description:'今天是提前一天的复核日。请以最新院校通知为准，日历不会自动更新。\n'+practiceText(r)
    }],'提前核对-'+r.id+'-'+start+'.ics');
    tell('已生成 '+start+' 的全天复核文件，需手动导入。不会自动同步。');
  }
  function poster(r){
    const c=document.createElement('canvas');
    c.width=1080;c.height=1440;
    const g=c.getContext('2d'),green='#113e3f',red='#a33619',paper='#fbf8ee',quiet='#485c58',body='#1b3336';
    const sans='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",system-ui,sans-serif';
    const serif='"STZhongsong","Songti SC","Source Han Serif SC",SimSun,serif';
    const block=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
    function font(size,weight='400',face=sans){g.font=weight+' '+size+'px '+face;}
    function write(value,x,y,w,size,color=body,weight='400',face=sans){
      font(size,weight,face);
      while(size>20&&g.measureText(value).width>w)font(--size,weight,face);
      g.fillStyle=color;g.fillText(value,x,y,w);
    }
    function lines(text,width,size){
      font(size);const list=[];let s='';
      for(const token of text.match(/[A-Za-z0-9:.%–]+|./gu)||[]){
        if(s&&g.measureText(s+token).width>width-26&&!/^[，、。；）！：]/.test(token)){list.push(s);s='';}
        s+=token;
      }
      if(s)list.push(s);
      return list;
    }
    block(0,0,1080,1440,paper);block(0,0,1080,19,green);
    write('赛寻　/　校赛交稿日历',68,98,605,33,green,'700');
    g.textAlign='right';write('核对于 '+data.checked,1011,98,365,27,quiet);g.textAlign='left';
    block(68,134,944,2,green);
    write(name(r),68,238,944,76,green,'700',serif);
    write(r.unit+'　/　'+r.contest+' · '+r.task,68,313,944,38,quiet,'600');
    block(77,371,937,239,'#d7dace');block(68,361,936,237,direct(r)?green:'#78341f');
    write(mode[r.who]+'　·　北京时间',104,424,860,34,'#fff2d6','600');
    write(stamp(r),100,531,861,68,'#ffffff','700');
    write(direct(r)?'核对清单':'请先问学院何时收件',68,695,944,46,direct(r)?green:red,'700',serif);
    r.requirements.forEach((s,i)=>{
      const y=769+i*61;
      g.strokeStyle='#6b8580';g.lineWidth=3;g.strokeRect(70,y-31,31,31);
      write(s,129,y,877,37,body,'500');
    });
    let y=769+r.requirements.length*61+13,sz=31,parts=lines(r.note,944,sz);
    while(sz>22&&y+(parts.length-1)*(sz+14)>1098){parts=lines(r.note,944,--sz);}
    for(const s of parts){
      write(s,68,y,944,sz,red,'500');
      y+=sz+14;
    }
    block(68,1132,944,2,green);
    write('原文　'+new URL(r.source).hostname,68,1217,605,30,green,'700');
    write('扫码回到本条清单，核对校方通知。',68,1286,618,32,body);
    write('独立整理，时间以院校最新安排为准。',68,1360,618,28,quiet);
    if(typeof qrcode!=='function')throw Error('QR unavailable');
    const code=qrcode(0,'M');code.addData(url(r),'Byte');code.make();
    const n=code.getModuleCount(),side=306,scale=Math.min(6,Math.floor(side/(n+8))),margin=Math.floor((side-scale*n)/2);
    block(710,1123,side,side,'white');
    for(let i=0;i<n;i++)for(let j=0;j<n;j++)
      if(code.isDark(i,j))block(710+margin+j*scale,1123+margin+i*scale,scale,scale,'#0a2628');
    c.toBlob(blob=>{
      if(!blob){tell('图片生成失败，可改用复制清单。');return;}
      download(blob,'校赛清单-'+name(r)+'-'+r.id+'-'+r.date+'.png');tell('已生成公开清单图片。扫码可回到对应通知。');
    },'image/png');
  }
  for(const r of rows){
    const row=el(r.id);
    const checks=Array.from(row.querySelectorAll('input[type=checkbox]'));
    const count=()=>{part(r,'output').textContent=checks.filter(c=>c.checked).length+' / '+checks.length;};
    for(const c of checks){c.checked=false;c.onchange=count;}
    count();
    for(const [selector,fn] of [['.saveDay',calendar],['.copySchedule',copy],['.savePoster',poster]]){
      const b=part(r,selector);
      if(!b)continue;
      b.onclick=()=>{
        if(timeState(r).expired){annotate();tell('该日期已过，请查阅最新通知。');return;}
        try{fn(r);}catch{tell('当前浏览器不支持这一操作，请直接查看原文。');}
      };
    }
  }

  // Personal planning is opt-in. The plain-text preview below is the only
  // place that can display excerpts. All state is lost on edit or page exit.
  const raw=el('sourceNote'),output=el('snippets'),status=el('scanState');
  const choices=[],plan=el('plan'),confirm=el('confirmDays'),save=el('savePlan');
  const actions=new Map([['sign','团队报名'],['submit','提交材料'],['defend','参加答辩']]);
  let approved='';
  function resetNote(){
    choices.length=0;approved='';
    output.replaceChildren();status.textContent='';
    el('reviewDays').replaceChildren();el('planStatus').textContent='';
    confirm.checked=false;save.disabled=true;el('planActions').hidden=true;plan.hidden=true;
  }
  function offerDate(li,year,month,date){
    const wrap=document.createElement('div'),action=document.createElement('select'),label=document.createElement('label');
    const name='第 '+(choices.length+1)+' 处';
    wrap.className='choice';li.append(wrap);
    action.autocomplete='off';action.setAttribute('aria-label',name+'由谁做什么');
    for(const [id,title] of [['','先跳过'],...actions,['office','校院报送，不加入']]){
      action.add(new Option(title,id));
    }
    action.value='';label.append('这一步',action);wrap.append(label);
    action.addEventListener('change',previewPlan);
    let input=null;
    if(!year){
      const y=document.createElement('label');
      input=document.createElement('input');input.type='text';input.inputMode='numeric';
      input.autocomplete='off';input.placeholder='填写年份';input.maxLength=4;
      input.setAttribute('aria-label',name+'原文缺少的年份');input.addEventListener('input',previewPlan);
      y.append('年份',input);y.hidden=true;wrap.append(y);
    }
    const error=document.createElement('span');
    error.className='warning';error.hidden=true;wrap.append(error);
    choices.push({year,month,date,action,input,error});
  }
  function readPlan(){
    const items=new Map();
    let invalid=0,duplicates=0;
    for(const c of choices){
      const id=c.action.value,selected=actions.has(id);
      if(c.input)c.input.parentElement.hidden=!selected;
      c.error.hidden=true;c.error.textContent='';
      if(!selected)continue;
      const fail=msg=>{c.error.hidden=false;c.error.textContent=msg;invalid++;};
      const year=c.year||c.input.value.normalize('NFKC').trim();
      if(!/^20\d{2}$/.test(year)){fail('通知没写年份。核实后填四位数字。');continue;}
      const d=new Date(Date.UTC(Number(year),c.month-1,c.date));
      if(d.getUTCMonth()!==c.month-1){fail('当年没有这个日期。请回看原通知。');continue;}
      const iso=d.toISOString().slice(0,10);
      if(iso<=dateCN()){fail('复核日已过。请改选其他日期或跳过。');continue;}
      const key=iso+'-'+id;
      if(items.has(key))duplicates++;
      items.set(key,{date:iso,id:'personal-'+id,title:'提前核对 · '+actions.get(id),
        description:iso+' 前核对「'+actions.get(id)+'」的材料和时间。具体时刻请查本校最新通知。此项不会自动更新。'});
    }
    const events=[...items.values()].sort((a,b)=>a.date.localeCompare(b.date));
    const key=JSON.stringify(events.map(v=>[v.id,v.date]));
    return {events,invalid,duplicates,key};
  }
  function previewPlan(){
    const {events,invalid,duplicates,key}=readPlan();
    const box=el('reviewDays');box.replaceChildren();
    confirm.checked=false;save.disabled=true;approved='';
    el('planStatus').textContent='';
    for(const ev of events){
      const line=document.createElement('div'),b=document.createElement('strong'),when=document.createElement('span');
      b.textContent=prior(ev)+'　'+ev.title;
      when.textContent='按 '+ev.date+' 提前一天';
      line.append(b,when);box.append(line);
    }
    if(duplicates)box.append('同日同一动作合并为一项。');
    if(invalid)box.append('有 '+invalid+' 处日期需要核实。请修改或选“先跳过”。');
    if(!events.length&&!invalid)box.textContent='可以只选报名或交稿。校院报送不会加入个人日历。';
    const ok=events.length>0&&!invalid;
    el('planActions').hidden=!ok;
    if(ok)approved=key;
    save.textContent='下载 '+events.length+' 个复核日';
  }
  confirm.addEventListener('change',()=>{save.disabled=!confirm.checked||!approved;});
  save.addEventListener('click',()=>{
    const {events,invalid,key}=readPlan();
    if(!confirm.checked||!events.length||invalid||approved!==key){previewPlan();return;}
    try{
      saveDays(events,'校赛复核日-'+events[0].date+'.ics');
      el('planStatus').textContent='已生成日历文件。导入前可检查动作和日期，不要重复导入。';
      confirm.checked=false;save.disabled=true;
    }catch{el('planStatus').textContent='当前浏览器不支持下载，请按上方的日期手动记下。';}
  });
  function parseNote(){
    resetNote();
    const text=raw.value.normalize('NFKC').slice(0,12000);
    if(!text.trim()){status.textContent='请先粘贴通知中写明时间的几行。';raw.focus();return;}
    const rx=/(?:^|[^\d])((?:(20\d\d)\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]|(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})(?![\d/.]))(?:\s*(?:[（(]周[一二三四五六日天][）)])?\s*((?:(?:凌晨|上午|中午|下午|晚上)\s*)?(?:(?:[01]?\d|2[0-3]):[0-5]\d|24:00|(?:[01]?\d|2[0-3]|[一二三四五六七八九十两]{1,3})[时点](?:[0-5]?\d分?|半)?|24时))(?!\d))?/gu;
    let count=0;
    for(const m of text.matchAll(rx)){
      const year=m[2]||m[5],month=Number(m[3]||m[6]),date=Number(m[4]||m[7]);
      const probe=new Date(Date.UTC(Number(year||2000),month-1,date));
      if(probe.getUTCMonth()!==month-1||probe.getUTCDate()!==date||month<1||month>12)continue;
      if(++count>40)break;
      const i=m.index+m[0].indexOf(m[1]),j=m.index+m[0].length;
      const before=text.slice(0,i).split(/[\n。；！？]/u).at(-1).slice(-40);
      const after=text.slice(j).split(/[\n。；！？]/u)[0].slice(0,52);
      const li=document.createElement('li'),b=document.createElement('b'),mark=document.createElement('mark');
      b.textContent=(year?year+' 年':'年份待确认 ·')+' '+month+' 月 '+date+' 日'+(m[8]?' '+m[8]:'');
      mark.textContent=text.slice(i,j);li.append(b,before,mark,after);offerDate(li,year,month,date);output.append(li);
    }
    if(count){plan.hidden=false;previewPlan();}
    status.textContent=count?(count>40?'仅列出前 40 处':'找到了 '+count+' 处日期')+'。请按原文区分报名、学院报送和评审。检查年份、起止范围和具体时刻。':'未找到完整月日。可以试试“1 月 5 日”或“2027-01-05”。';
  }
  function wipe(){raw.value='';resetNote();}
  raw.value='';raw.addEventListener('input',resetNote);
  el('scanNote').onclick=parseNote;
  el('eraseNote').onclick=()=>{wipe();raw.focus();};
  el('tryNote').onclick=()=>{
    if(raw.value.trim()){status.textContent='先点清空，再填示例，以免覆盖现有内容。';return;}
    raw.value='虚构示例。请各队在 1 月 6 日 18:00 前交系里。2027 年 1 月 12 日学院统一推荐。';
    parseNote();
  };
  window.addEventListener('pagehide',wipe);
  window.addEventListener('hashchange',route);
  el('lookup').hidden=false;el('extract').hidden=false;
  el('showLabel').hidden=false;
  route();
  const refresh=()=>{
    if(document.visibilityState!=='visible')return;
    if(byId.has(location.hash.slice(1))&&timeState(byId.get(location.hash.slice(1))).expired)past.checked=true;
    annotate();render();
  };
  document.addEventListener('visibilitychange',refresh);
  window.setInterval(refresh,60000);
})();
