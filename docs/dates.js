/* Only pre-reviewed public entries can be shared or added to a calendar. */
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
  function render(){
    const terms=query.value.normalize('NFKC').trim().split(/[\s,，、]+/).map(fold).filter(Boolean);
    let n=0,expired=0;
    for(const r of rows){
      const words=[r.school,...schools[r.school].aliases.split(' '),name(r),r.contest,r.task,r.unit,mode[r.who],
        r.date,stamp(r),r.contest==='国创赛'?'中国国际大学生创新大赛':'大挑',...r.requirements].concat([name(r)+r.unit,name(r)+r.contest,...[r.school,...schools[r.school].aliases.split(' ')].flatMap(a=>[a+r.contest,a+r.unit])]).map(fold).join(' ');
      const skip=!!(race.value&&r.contest!==race.value||role.value&&direct(r)!==(role.value==='team')
        ||showSchool&&r.school!==showSchool||!terms.every(s=>words.includes(s)));
      const old=timeState(r).expired;
      if(old&&!skip)expired++;
      const d=el(r.id);
      d.hidden=skip||(old&&!past.checked);
      if(!d.hidden)n++;
    }
    el('matches').textContent=n+' 个时间点'+(past.checked&&expired?' · 已过 '+expired+' 个':'');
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
    const school=key.startsWith('school=')?key.slice(7):'';
    clear();
    if(school&&Object.hasOwn(schools,school)){
      showSchool=school;query.value=schools[school].name;
      if(!rows.some(r=>r.school===school&&!timeState(r).expired))past.checked=true;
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
  function calendar(r){
    if(!direct(r)||dateCN()>=r.date){tell('复核日已过，请直接查看原通知。');return;}
    const start=prior(r);
    const content=[
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Saixun//Campus checklist//ZH','CALSCALE:GREGORIAN','BEGIN:VEVENT',
      'UID:check-'+r.id+'-'+r.date+'@2011185725jk-ctrl.github.io',
      'DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),
      'DTSTART;VALUE=DATE:'+start.replaceAll('-',''),
      'DTEND;VALUE=DATE:'+r.date.replaceAll('-',''),
      'TRANSP:TRANSPARENT',
      'SUMMARY:'+escapeICS('提前核对 · '+name(r)+' · '+r.unit+' · '+r.contest+' '+r.task),
      'DESCRIPTION:'+escapeICS('今天是提前一天的复核日。请以最新院校通知为准，日历不会自动更新。\n'+practiceText(r)),
      'URL:'+r.source,'END:VEVENT','END:VCALENDAR',''
    ].map(foldLine).join('\r\n');
    download(new Blob([content],{type:'text/calendar;charset=utf-8'}),'提前核对-'+r.id+'-'+start+'.ics');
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

  /* Date spotting only. No pasted text can reach poster(), calendar(), a URL or storage. */
  const raw=el('sourceNote'),output=el('snippets'),status=el('scanState');
  function resetNote(){
    output.replaceChildren();status.textContent='';
  }
  function parseNote(){
    resetNote();
    const text=raw.value.normalize('NFKC').slice(0,12000);
    if(!text.trim()){status.textContent='请先粘贴通知中写明时间的几行。';raw.focus();return;}
    const rx=/(?:^|[^\d])((?:(20\d\d)\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]|(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})(?![\d/.]))(?:\s*(?:[（(]周[一二三四五六日天][）)])?\s*((?:[01]?\d|2[0-3]):[0-5]\d|24:00)(?!\d))?/gu;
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
      mark.textContent=text.slice(i,j);li.append(b,before,mark,after);output.append(li);
    }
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
