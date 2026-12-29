/* All choices come from public award-list metadata. Free text never enters a URL, image or storage. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const base='https://2011185725jk-ctrl.github.io/campus-competition-search/';
 const official='https://www.moe.gov.cn/srcsite/A08/s7056/202602/t20260227_1429516.html';
 const aliases={南理工:'南京理工大学',njust:'南京理工大学',西交:'西安交通大学',西交大:'西安交通大学',南邮:'南京邮电大学',苏大:'苏州大学',北邮:'北京邮电大学',安理大:'安徽理工大学',北大:'北京大学',上交:'上海交通大学',上交大:'上海交通大学',南大:'南京大学',浙大:'浙江大学',湖大:'湖南大学',武大:'武汉大学',哈工大:'哈尔滨工业大学',华科:'华中科技大学',华科大:'华中科技大学',中科大:'中国科学技术大学',北航:'北京航空航天大学',南航:'南京航空航天大学',北理工:'北京理工大学',西工大:'西北工业大学',西电:'西安电子科技大学',复旦:'复旦大学',川大:'四川大学',郑大:'郑州大学',大工:'大连理工大学',北科大:'北京科技大学',华南理工:'华南理工大学',深大:'深圳大学',厦大:'厦门大学'};
 const samples=['苏州大学','南京邮电大学','西安交通大学','安徽理工大学'];
 const ink='#0e4141',paper='#fff9eb',rust='#a6371b',sand='#f2d594',muted='#465c58';
 const normalize=t=>t.normalize('NFKC').toLowerCase().replace(/[^\p{L}\d]/gu,'');
 const groups=new Map(),index=new Map();
 let school='',selected=[],cursor=0,pool=[],url='',matches=[],ready=false;
 const page=r=>r.links[0][1].split('#page=')[1];
 const event=r=>r.year&&!r.event.includes(r.year)?r.year+' · '+r.event:r.event;
 const line=r=>event(r)+'　'+r.award;
 function create(parent,tag,value,props={}){
  const node=document.createElement(tag);node.textContent=value;Object.assign(node,props);parent.append(node);return node;
 }
 function notify(s){$('notify').textContent=s;}
 function draw(){
  const c=$('sheet').getContext('2d');
  const fill=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h);};
  const face='Arial,"Microsoft YaHei","PingFang SC",sans-serif';
  function text(s,x,y,size,color,weight=500,align='left',max=960){
   c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px '+face;c.fillText(s,x,y,max);
  }
  function block(value,x,y,w,height,maxLines,big,small,color){
   // Keep English words, punctuation and dash pairs together, including on bilingual records.
   const tokens=value.match(/[a-zA-Z0-9]+(?:[./'’+-][a-zA-Z0-9]+)*|—+|\s+|./gu)||[];
   let size=big,lines;
   for(;size>=small;size-=1){
    c.font='700 '+size+'px '+face;lines=[''];
    for(const piece of tokens){
     const n=lines.length-1,word=lines[n]+piece;
     if(c.measureText(word).width<=w)lines[n]=word;
     else if(/^\s+$/.test(piece))continue;
     else if(/^[，。、；：！？）》”】,.?!；;:]/.test(piece)&&lines[n]){
      const prev=lines[n].trimEnd().match(/(?:[a-zA-Z0-9]+|.)$/u)?.[0]||'';
      lines[n]=lines[n].trimEnd().slice(0,-prev.length);
      lines.push(prev+piece);
     }else if(lines[n]&&/[（《“【(]$/.test(lines[n])){
      const last=lines[n].slice(-1);lines[n]=lines[n].slice(0,-1);
      lines.push(last+piece);
     }else if(c.measureText(piece).width>w){
      for(const ch of Array.from(piece)){
       if(c.measureText(lines.at(-1)+ch).width>w)lines.push(ch);
       else lines[lines.length-1]+=ch;
      }
     }else if(lines[n])lines.push(piece);
     else lines[n]=piece;
    }
    if(lines.length<=maxLines&&lines.length*size*1.25<=height)break;
   }
   if(size<small){
    size=small;
    const num=Math.min(maxLines,Math.floor(height/(size*1.25)));
    lines=lines.slice(0,num);
    const arr=Array.from(lines.at(-1));lines[lines.length-1]=arr.slice(0,-2).join('')+'…';
   }
   for(let j=0;j<lines.length;j++)text(lines[j].trim(),x,y+size*(.92+j*1.25),size,color,700,'left',w);
  }
  fill(0,0,1080,1440,paper);fill(0,0,1080,352,ink);
  text('赛寻    /    高校选题卡',62,83,34,sand,700);
  text([...new Set(selected.map(v=>v.event.includes('国创赛')?'国创赛':'挑战杯'))].join('    /    '),1016,82,31,'#ddeddf',550,'right');
  fill(62,115,956,2,'#90af9e');
  block(school,62,136,955,133,2,75,31,paper);
  text('本库收录 '+pool.length+' 条名单记录，选读 '+selected.length+' 条',64,305,34,'#d7e6db',500);
  const pair=selected.length===2;
  // Reserve space for one shared reading prompt on two-project comparisons.
  const gap=pair?294:742/selected.length;
  selected.forEach((v,i)=>{
   const y=390+i*gap;
   if(i)fill(62,y-24,956,2,'#c7cdbc');
   if(pair){
    fill(62,y,132,58,ink);
    text(v.year,128,y+42,36,paper,700,'center',116);
    text(v.event.replace(v.year+' ',''),214,y+40,30,ink,650,'left',482);
    text(v.award,771,y+40,31,rust,700,'center',115);
    text('名单第 '+page(v)+' 页',1016,y+40,29,muted,500,'right',180);
    block(v.title,62,y+76,954,178,4,55,30,ink);
    return;
   }
   text('0'+(i+1),63,y+38,40,rust,700);
   text(line(v),153,y+34,30,rust,650,'left',634);
   text('名单第 '+page(v)+' 页',1015,y+34,29,muted,500,'right',199);
   block(v.title,153,y+60,860,gap-98,selected.length===3?3:5,selected.length===3?48:57,30,ink);
   if(selected.length===1){
    fill(150,y+474,863,2,'#c7cdbc');
    text('先读题目，再回到原始名单',151,y+549,38,ink,700);
    text('项目针对谁，解决了哪个具体问题？',151,y+611,34,muted);
    text('要验证效果，还缺什么实验或调查记录？',151,y+669,34,muted);
   }
  });
  if(pair){
   const shortTitle=v=>v.title.split(/[—–\-：:]/u,1)[0].trim();
   const same=shortTitle(selected[0]).length>=2&&shortTitle(selected[0])===shortTitle(selected[1]);
   fill(62,960,956,132,'#ebe7d8');fill(62,960,7,132,rust);
   text(same?'同一个简称，能把两条获奖记录合在一起吗？':'对照两条题名，你能看出哪些不同？',90,1011,36,ink,700,'left',902);
   text(same?'分开核对赛事、年份和全称。仅凭简称不能认定是同一团队。':'圈出对象、场景和方法。要比较效果，还需要哪些证据？',90,1063,29,muted,500,'left',902);
  }
  fill(0,1128,1080,312,ink);
  text('扫码查这组题的原始出处',64,1234,48,sand,700,'left',646);
  text('可以换学校、换题目，再发给队友。',65,1304,34,paper,500,'left',645);
  text('仅含已收录届次，非校方发布或排名。',65,1375,27,'#c2d7cd',500);
  if(typeof qrcode==='function'){
   const qr=qrcode(0,'M');qr.addData(url,'Byte');qr.make();
   const n=qr.getModuleCount(),side=Math.floor(270/(n+8)),extent=(n+8)*side;
   const left=889-Math.floor(extent/2),top=1284-Math.floor(extent/2);
   fill(left,top,extent,extent,'#ffffff');
   for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(qr.isDark(j,i))fill(left+(i+4)*side,top+(j+4)*side,side,side,ink);
  }else{
   $('generate').disabled=true;notify('二维码组件未载入，仍可复制组会链接。');
  }
  $('sheet').setAttribute('aria-label',school+'，已选 '+selected.length+' 条。完整题名和链接见原始出处。');
 }
 const defense='https://2011185725jk-ctrl.github.io/write-competition-application/defense/';
 let roundVersion=0;
 function practice(item){
  const {id,basis,web,question,hint}=item;
  roundVersion++;
  $('roundType').value=id;
  $('roundRestore').hidden=basis!=='自行选题';
  $('roundBasis').textContent=basis+'　·　虚构练习';
  $('roundQuestion').textContent=question;
  $('roundHint').textContent=hint;
  $('roundCheck').open=false;
  $('roundOpen').href=defense+(web?'#q='+web:'#mine');
  $('roundOpen').textContent=web?'同类题再练三问，导出 Word ↗':'用自己的摘要练三问 ↗';
  $('roundCommand').textContent='$write-competition-application 用这道虚构题模拟大学生竞赛答辩。'+question+' 先只问我一个能检验证据的问题，等我回答，再指出哪句话需要改。不要替我编数据，不用联网。';
  $('roundText').hidden=true;
  $('roundPrompt').setAttribute('aria-expanded','false');
  $('roundMsg').textContent='';
  $('round').dataset.card=item.card;
  $('round').hidden=false;
  $('round').dispatchEvent(new Event('drillchange'));
 }
 function pickRound(){
  if(!$('round'))return;
  $('cardJumps').hidden=false;
  if(typeof SchoolQuestions==='undefined'){
   $('goRound').hidden=true;
   return;
  }
  practice(SchoolQuestions.suggest(selected));
 }
 if($('round')&&typeof SchoolQuestions!=='undefined'){
  const menu=$('roundType');
  for(const id of SchoolQuestions.ids)menu.add(new Option(SchoolQuestions.exercise(id).label,id));
  menu.onchange=()=>practice(SchoolQuestions.exercise(menu.value));
  $('roundRestore').onclick=()=>{pickRound();menu.focus({preventScroll:true});};
 }
 if($('roundPrompt'))$('roundPrompt').onclick=()=>{
  const box=$('roundText');box.hidden=!box.hidden;
  $('roundPrompt').setAttribute('aria-expanded',String(!box.hidden));
  if(!box.hidden)box.scrollIntoView({block:'nearest'});
 };
 if($('roundCopy'))$('roundCopy').onclick=async()=>{
  const version=roundVersion;
  const command=$('roundCommand');
  try{
   await navigator.clipboard.writeText(command.textContent);
   if(version===roundVersion)$('roundMsg').textContent='指令已复制';
  }catch{
   if(version!==roundVersion)return;
   $('roundMsg').textContent='请手动复制上面这段话';
   const range=document.createRange(),sel=window.getSelection();
   if(sel){range.selectNodeContents(command);sel.removeAllRanges();sel.addRange(range);}
  }
 };
 for(const [button,name] of [['goRefs','selectedSchool'],['goRound','round']]){
  if($(button))$(button).onclick=()=>{$(name).focus({preventScroll:true});$(name).scrollIntoView({block:'start'});};
 }
 function listSchools(){
  const value=normalize($('college').value),term=normalize(Object.prototype.hasOwnProperty.call(aliases,value)?aliases[value]:value);
  let suggestions=term?matches.filter(t=>t.norm.includes(term)).sort((a,b)=>Number(b.norm===term)-Number(a.norm===term)||Number(b.norm.startsWith(term))-Number(a.norm.startsWith(term))):[];
  if(!term)suggestions=samples.filter(k=>groups.has(k)).map(k=>({name:k}));
  const box=$('candidates');box.replaceChildren();
  for(const entry of suggestions.slice(0,8))create(box,'button',entry.name,{onclick:()=>choose(entry.name)});
  if(!suggestions.length)create(box,'span','暂未匹配该校。请换个关键词，或在首页查全部资料。',{className:'quiet'});
  else if(suggestions.length>8)create(box,'span','另有 '+(suggestions.length-8)+' 个匹配，请补充校名。',{className:'quiet'});
 }
 function choose(name){
  if(!groups.has(name))return;
  $('college').value='';$('topic').value='';listSchools();set(name);$('college').blur();
  if(innerWidth<=860)$('sheet').scrollIntoView({block:'start'});
 }
 function set(name,picked=null,change=true){
  school=name;pool=groups.get(name);cursor=0;
  if(picked)selected=picked;
  else{
   // Start with one project per contest, then one per track, preserving list order inside each.
   const first=pool[0],other=pool.find(v=>v.event.split(' · ')[0]!==first.event.split(' · ')[0]);
   const tracks=new Set([first.event,other?.event]);
   const third=pool.find(v=>!tracks.has(v.event));
   selected=[...new Set([first,other,third,...pool].filter(Boolean))].slice(0,3);
  }
  const main=pool.filter(x=>x.event.includes('国创赛')).length;
  $('selectedSchool').textContent=school;
  $('counts').textContent='已收录 '+pool.length+' 条名单记录，国创赛 '+main+' 条，挑战杯 '+(pool.length-main)+' 条。';
  $('cycle').hidden=pool.length<=selected.length;
  update(change);
 }
 function update(change=true){
  const pick=selected.map(t=>t.id).join('.');
  url=base+'schoolcard/#pick='+pick;
  if(change)try{history.replaceState(null,'','#pick='+pick);}catch{}
  $('num').textContent=selected.length+' / 3';
  $('open').href=base+'#list='+pick;
  $('cycle').hidden=pool.length<=selected.length;
  const list=$('picks');list.replaceChildren();notify('');
  selected.forEach((r,i)=>{
   const li=create(list,'li','');create(li,'span','0'+(i+1));
   const div=create(li,'div','');create(div,'strong',r.title);create(div,'small',line(r));
   const actions=create(div,'div','');
   create(actions,'a',r.links[0][0]+' ↗',{href:r.links[0][1],target:'_blank',rel:'noreferrer noopener'});
   if(/^(g25|r25)-/.test(r.id))create(actions,'a','教育部通知 ↗',{href:official,target:'_blank',rel:'noreferrer noopener'});
   if(selected.length>1)create(actions,'button','移除',{className:'remove',onclick:()=>toggle(r),ariaLabel:'移除 '+r.title});
  });
  draw();filter();pickRound();
 }
 function toggle(r){
  if(selected.includes(r)){
   if(selected.length===1){$('filterStatus').textContent='至少保留一项，请先选一个其他题目。';return;}
   selected=selected.filter(v=>v!==r);
  }else{
   if(selected.length>=3){$('filterStatus').textContent='已选满三项，请先移除一项。';$('filterStatus').scrollIntoView({block:'nearest'});return;}
   selected.push(r);
  }
  const old=$('choices').scrollTop;update();$('choices').scrollTop=old;
  const current=$('choices').querySelector('[data-id="'+r.id+'"]');
  if(current&&current.getBoundingClientRect().bottom>=0&&current.getBoundingClientRect().top<innerHeight)current.focus({preventScroll:true});
 }
 function filter(){
  const term=normalize($('topic').value);
  const list=pool.filter(r=>!term||normalize(r.title+line(r)).includes(term));
  $('filterStatus').textContent=list.length?(selected.length===3?'已选满三项。点已选项移除，再添加其他题目。':'还可选 '+(3-selected.length)+' 项。')+'　'+list.length+' 条匹配':'本校未找到该关键词，试试缩短或清空。';
  const box=$('choices');box.replaceChildren();
  for(const row of list){
   const chosen=selected.includes(row);
   const item=create(box,'button','',{onclick:()=>toggle(row)});
   item.dataset.id=row.id;item.setAttribute('aria-pressed',String(chosen));
   create(item,'b',chosen?'✓':'＋');const desc=create(item,'span',row.title);
   create(desc,'small',line(row)+'　名单第 '+page(row)+' 页');
  }
 }
 function restore(){
  const id=new URLSearchParams(location.hash.slice(1));
  const first=index.get(id.get('start'));
  if(first){set(first.school,null,false);return;}
  const picks=(id.get('pick')||'').split('.');
  if(picks.length<=3&&new Set(picks).size===picks.length&&picks.every(t=>index.has(t))){
   const chosen=picks.map(t=>index.get(t));
   if(chosen.every(v=>v.school===chosen[0].school)){set(chosen[0].school,chosen,false);return;}
  }
  set('苏州大学',null,false);
  if(location.hash)notify('无法识别这组编号，已打开苏州大学示例。');
 }
 $('cycle').onclick=()=>{
  const prior=new Set(selected),next=[];
  for(let n=0;n<pool.length;n++){
   const row=pool[cursor++%pool.length];
   if(!prior.has(row))next.push(row);
   if(next.length===3)break;
  }
  if(next.length){selected=next;update();}
 };
 $('edit').onclick=()=>{$('topic').focus();$('topicsWithin').scrollIntoView({block:'start'});};
 $('previewPicks').onclick=()=>$('edit').click();
 $('link').onclick=async()=>{
  const value=url;
  try{await navigator.clipboard.writeText(value);notify('已复制。链接只含所选公开记录编号。');}
  catch{notify('可手动复制　'+value);}
 };
 $('generate').onclick=()=>{
  const file=school.replace(/[\\/:*?"<>|]/g,'').slice(0,32)+'-赛寻选题卡.png';
  $('sheet').toBlob(blob=>{
   if(!blob){notify('图片未能生成，可复制组会链接。');return;}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),3000);notify('选题卡已生成。若浏览器限制下载，请改用复制链接。');
  },'image/png');
 };
 $('college').oninput=listSchools;
 $('college').onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();$('candidates').querySelector('button')?.click();}};
 $('topic').oninput=filter;
 async function data(){
  if(window.DecompressionStream){
   try{
    const gz=await fetch('../catalog.gz');
    if(gz.ok)return await new Response(gz.body.pipeThrough(new DecompressionStream('gzip'))).json();
   }catch{}
  }
  const res=await fetch('../catalog.json');if(!res.ok)throw Error('catalog');return res.json();
 }
 data().then(rows=>{
  for(const row of rows){
   if(row.kinds.length!==1||row.kinds[0]!=='award'||!/^[a-z]\d+-\d+$/.test(row.id)||
     !/^https:\/\/[^#]+#page=\d+$/.test(row.links[0][1]))continue;
   if(!groups.has(row.school))groups.set(row.school,[]);
   groups.get(row.school).push(row);index.set(row.id,row);
  }
  matches=[...groups.keys()].map(name=>({name,norm:normalize(name)}));
  listSchools();restore();ready=true;
  $('loading').hidden=true;$('showcase').hidden=false;
 }).catch(()=>{$('loading').textContent='未能打开名单，请刷新或用上方链接查高校资料页。';});
 window.addEventListener('hashchange',()=>{if(ready){$('topic').value='';$('college').value='';listSchools();restore();}});
})();
