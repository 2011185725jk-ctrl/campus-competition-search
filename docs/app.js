'use strict';
const $=id=>document.getElementById(id);
const config=JSON.parse($('config').textContent);
const aliases={南理工:'南京理工大学',njust:'南京理工大学',安理大:'安徽理工大学',南邮:'南京邮电大学',苏大:'苏州大学',武大:'武汉大学',复旦:'复旦大学',南大:'南京大学',华南理工:'华南理工大学',北邮:'北京邮电大学',西交大:'西安交通大学',西交:'西安交通大学',西工大:'西北工业大学',上交:'上海交通大学',上交大:'上海交通大学',浙大:'浙江大学',北科大:'北京科技大学',北大:'北京大学',华科:'华中科技大学',华科大:'华中科技大学',北航:'北京航空航天大学',南航:'南京航空航天大学',川大:'四川大学',郑大:'郑州大学',大工:'大连理工大学',中科大:'中国科学技术大学',哈工大:'哈尔滨工业大学',北理工:'北京理工大学',西电:'西安电子科技大学',国创:'国创赛',数模:'数学建模'};
const fold=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}+#]/gu,'');
const tabs=[...document.querySelectorAll('[data-t]')];
let rows=[],byId,tab='all',selection=null,found=[],limit=12,timer;
const saved=new Set();
function notify(s){
 $('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);
 timer=setTimeout(()=>$('toast').hidden=true,3200);
}
function save(){
 try{localStorage.setItem('saixun.v1',JSON.stringify([...saved]))}
 catch{notify('浏览器禁止本地存储，收藏仅本次有效')}
}
async function copy(s){
 try{await navigator.clipboard.writeText(s);notify('已复制')}
 catch{window.prompt('请手动复制',s)}
}
function add(el,t,text,props={}){
 const node=document.createElement(t);node.textContent=text;Object.assign(node,props);el.append(node);return node;
}
function cite(r){
 return [r.credit,r.school,r.title,r.event,r.year,r.award,r.links[0][0],r.links[0][1]].filter(Boolean).join(' · ');
}
function card(r){
 const el=add($('list'),'article','');
 add(el,'small',[r.event.includes(r.year)?'':r.year,r.event,r.school,r.award].filter(Boolean).join(' · '));
 add(el,'h3',r.title);
 if(r.credit)add(el,'strong','署名　'+r.credit);
 if(r.note)add(el,'p',r.note);
 if(r.warning)add(el,'small',r.warning);
 const links=add(el,'div','',{className:'actions'});
 for(const [label,url] of r.links)add(links,'a',label+' ↗',{href:url,target:'_blank',rel:'noopener noreferrer'});
 if(!r.credit&&/挑战杯|国创赛|互联网\+/.test(r.event)){
  const preset=new URLSearchParams({title:r.title,school:r.school,event:r.event,year:r.year,award:r.award});
  add(links,'a','我是团队成员',{href:'studio/#'+preset.toString(),className:'invite'});
 }
 add(links,'button','分享',{onclick:()=>copy(location.origin+location.pathname+'#list='+r.id)});
 add(links,'button','复制出处',{onclick:()=>copy(cite(r))});
 add(links,'button',saved.has(r.id)?'★ 已收藏':'☆ 收藏',{onclick:()=>{
  if(saved.has(r.id))saved.delete(r.id);else saved.add(r.id);
  save();if(tab==='saved')search();else render();
 }});
}
function render(){
 $('list').replaceChildren();
 found.slice(0,limit).filter(r=>tab!=='saved'||saved.has(r.id)).forEach(card);
 $('more').hidden=limit>=found.length;
 tabs.at(-1).textContent='收藏夹'+(saved.size?' '+saved.size:'');

}
function prepare(r){
 const tag={outline:'创业计划书目录',video:'路演 视频 录像 答辩',fulltext:'全文 论文 报告',deck:'答辩 演示 ppt 幻灯片 全文',speech:'答辩稿 讲稿',excerpt:'技术文档 节选',award:'获奖名单',showcase:'项目介绍'};
 const extra=r.event.includes('Mathematical Modeling')?'数学建模':'';
 r.text=[r.title,r.event,r.school,r.year,r.award,r.extra,extra,...r.kinds.map(k=>r.teamKind&&k==='fulltext'?'全文':tag[k])].map(fold).join(' ');
 r.core=fold(r.title+' '+r.school);
 return r;
}
// Route only checked school IDs and contest names. Never forward the search box.
const campusInfo=Object.entries(config.deadlines||{});
for(const [,campus]of campusInfo){
 for(const a of campus.aliases.split(' ')){
   if(a&&!/杯$/.test(a)&&!Object.hasOwn(aliases,fold(a)))aliases[fold(a)]=fold(campus.name);
 }
}
function deadlineSchool(key){
 const words=key.replace(/^(?:(?:20\d\d年?|请问|想查|查一下|查询|查|今年|的|国创赛|挑战杯|校赛|报名时间))+/u,'');
 const full=campusInfo.filter(([,c])=>key.includes(fold(c.name)));
 if(full.length===1)return full[0];
 if(full.length||words.replace(/中国国际大学生创新大赛|大学生/g,'').includes('大学'))return null;
 const matches=campusInfo.filter(([id,c])=>{
   if(id==='cug'&&/北京|北地/.test(words))return false;
   return [id,...c.aliases.split(' ')].some(v=>{
     const part=fold(v);
     if(!part||!words.startsWith(part))return false;
     const after=words.slice(part.length);
     if(/^[a-z]+$/.test(part))return !/^[a-z]/.test(after);
     return !after||/^(?:的|第|20\d\d|[1-9]月|报名|大挑|国创|挑战杯|校赛|院赛|交|截止|创新大赛|中国国际|比赛|校内|答辩|时间|腾飞杯|厚技杯|求是杯|通知|什么时候|材料|申报)/.test(after)
       ||(c.units||[]).some(unit=>fold(unit).startsWith(after)||after.startsWith(fold(unit)));
   });
 });
 return matches.length===1?matches[0]:null;
}
function suggestDates(q){
 const box=$('datesHit');if(!box)return false;
 const key=fold(q),link=box.querySelector('a');
 const campus=deadlineSchool(key);
 const looking=/2027|交稿|截止|何时|什么时候|哪天|校赛|院赛|报名|交件|收件|日历|腾飞杯|厚技杯|求是杯/.test(key);
 const wantsInnovation=/国创|中国国际大学生创新大赛/.test(key);
 const wantsCup=/挑战杯|大挑|腾飞杯|厚技杯|求是杯/.test(key);
 const contest=wantsInnovation===wantsCup?'':wantsInnovation?'国创赛':'挑战杯';
 const otherYear=(key.match(/20\d{2}/g)||[]).some(y=>y!=='2027'&&y!=='2026');
 const outside=otherYear||/数学建模|数模|cfa|互联网\+/.test(key)||$('award').value||$('year').value||
   ($('event').value&&(!['国创赛','挑战杯'].includes($('event').value)||contest&&contest!==$('event').value));
 box.hidden=!!selection||tab!=='all'||!q||!!outside||(!looking&&!campus);
 if(box.hidden)return false;
 const race=contest||$('event').value;
 const absent=(!campus&&/大学|学院|北大|清华|南大|南理工|njust|南邮|安理大|武大|浙大|苏大/.test(key.replace(/中国国际大学生创新大赛|大学生/g,'')))||
   (campus&&race&&campus[1].events&&!campus[1].events.includes(race));
 if(absent&&!looking){box.hidden=true;return false;}
 const parts=[];
 if(campus)parts.push('school='+campus[0]);
 if(race&&(!campus||campus[1].events?.length>1))parts.push('contest='+(race==='国创赛'?'innovation':'cup'));
 link.href='deadlines/'+(absent?'#extract':parts.length?'#'+parts.join('&'):'');
 link.textContent=absent?'粘贴本校公开通知，在本机找日期 →':
   (campus?campus[1].name+' · ':'')+'查 2027 '+(race||'校赛')+'时间、材料和通知 →';
 if(!looking)return false;
 return absent?'没有查到这所学校对应的校赛安排。可以用本校通知查日期。':
   '校赛时间在交稿日历里。请先核对学院、组别和交件人。';
}
function search(){
 if(!byId)return;
 const q=$('q').value.trim(),event=$('event').value,award=$('award').value,year=$('year').value;
 const dateHint=suggestDates(q);
 // Split a leading abbreviation, never the middle of 华南理工、河南理工 or 闽南理工学院.
 const query=q.normalize('NFKC').replace(/(^|[\s,、])(南京理工大学|南理工|njust)的?(?=[\p{Script=Han}0-9])/giu,'$1$2 ');
 const words=query.replace(/国奖|国赛/g,' ').replace(/(挑战杯|国创赛|国创|路演|视频|数学建模|数模|一等奖|金奖|银奖|特等奖|答辩|全文|论文|ppt|20\d\d年?)/gi,' $1 ').split(/[\s,，、]+/).map(s=>fold(s.replace(/^(20\d\d)年$/,'$1'))).filter(Boolean).map(w=>Object.hasOwn(aliases,w)?aliases[w]:w);
 const pool=selection||rows;
 found=pool.filter(r=>{
  if(tab==='saved'&&!saved.has(r.id))return false;
  if(!['all','saved'].includes(tab)&&!(tab==='talk'?r.kinds.some(k=>['speech','deck','excerpt'].includes(k)):r.kinds.includes(tab)))return false;
  if(/国奖|国赛/.test(q)&&!/(挑战杯|国创赛|互联网\+|全国大学生数学建模)/.test(r.event))return false;
  if(words.includes('视频')&&!r.kinds.includes('video'))return false;
  if(words.includes('ppt')&&!r.kinds.includes('deck'))return false;
  if(words.includes('全文')&&!r.kinds.includes('fulltext')&&!(r.kinds.includes('deck')&&words.includes('ppt')))return false;
  if(words.includes('答辩')&&!r.kinds.some(k=>['deck','speech','excerpt','video'].includes(k)))return false;
  if(year&&r.year!==year||award&&r.award!==award||event&&!(r.event.includes(event)||(event==='数学建模'&&r.event.includes('Mathematical Modeling'))))return false;
  return (!q||words.length>0||/国奖|国赛/.test(q))&&words.every(w=>r.text.includes(w));
 });
 if(q)found.sort((a,b)=>words.filter(w=>b.core.includes(w)).length-words.filter(w=>a.core.includes(w)).length);
 const awards=found.filter(r=>r.kinds.includes('award')),n=awards.length;
 $('status').textContent=(selection?'专题或分享范围 · ':'')+(found.length?
  (tab==='saved'?'本机收藏 · ':'')+(found.length-n)+' 个资料项目，'+n.toLocaleString('en-US')+' 条名单记录':
  tab==='saved'&&!saved.size?'点击结果中的「☆ 收藏」，即可在此生成分享链接。':'未找到匹配资料。试试缩短关键词、清空筛选，或到下方专题查阅原名单。');
 if(/申报书|商业计划书/.test(q)&&!found.some(x=>x.teamKind?.includes('全文')))$('status').textContent=(found.length?'以下仅为相关条目。':'')+'当前筛选暂未匹配到核实过的全文。可搜索「夏小满」看路演稿节选，或按学校查名单。';
 if(n&&awards.every(r=>r.school===awards[0].school)){
  // Preserve the filtered order when it fits on one card. Never put the query in a URL.
  const target=n<=3?'pick='+awards.map(r=>r.id).join('.'):'start='+awards[0].id;
  add($('status'),'a',n<=3?'　把这 '+n+' 条做成选题卡 →':'　做本校选题卡 →',{href:'schoolcard/#'+target});
 }
 if(!found.length&&dateHint)$('status').textContent=dateHint;
 $('missing').hidden=found.length>0||!!dateHint;
 if(/申报书|商业计划书/.test(q)||(!found.length&&/ppt|路演|答辩/i.test(q)))add($('status'),'a',' 查看原件与访问说明 →',{href:'originals/'});
 $('batch').hidden=!found.length||tab!=='saved'&&!selection;
 $('share').hidden=found.length>24;
 tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===tab)));
 limit=12;render();
}
function clearScope(){
 selection=null;
 if(location.hash)history.replaceState(null,'',location.pathname);
}
function reset(){
 clearScope();tab='all';
 for(const k of ['event','year','award','q'])$(k).value='';
 search();
}
function route(){
 const hash=new URLSearchParams(location.hash.slice(1));
 const topic=hash.get('topic'),school=hash.get('school'),list=hash.get('list');
 if(!topic&&!school&&!list)return;
 selection=null;
 tab='all';for(const k of ['event','year','award','q'])$(k).value='';
 if(Object.hasOwn(config.schools,school))$('q').value=config.schools[school];
 else if(Object.hasOwn(config.guides,topic)){
  const ids=config.guides[topic];
  selection=rows.filter(r=>ids.includes(r.id)||r.kinds.includes('award')&&(
    topic==='innovation'&&r.event.includes('国创赛')||topic==='startup'&&r.id.startsWith('s14-')||topic==='challenge-cup'&&r.event.includes('学术科技')));
 }else if(list){
  const ids=[...new Set(list.split('.'))];
  if(ids.length<=24&&ids.every(id=>byId.has(id)))selection=ids.map(id=>byId.get(id));
  else notify('清单链接无效，已返回全部结果');
 }
 search();
}
function start(data){
 rows=data.map(prepare);byId=new Map(rows.map(r=>[r.id,r]));
 try{for(const id of JSON.parse(localStorage.getItem('saixun.v1')||'[]'))if(byId.has(id))saved.add(id)}catch{}
 for(const key of ['year','award']){
  const vals=[...new Set(rows.map(x=>x[key]).filter(Boolean))];
  if(key==='year')vals.sort().reverse();
  for(const val of vals)$(key).add(new Option(val,val));
  $(key).onchange=search;
 }
 $('event').onchange=search;
 $('search').onsubmit=e=>{e.preventDefault();clearScope();if(tab==='saved')tab='all';search()};
 $('q').oninput=()=>{clearScope();if(tab==='saved')tab='all';search()};
 $('q').onsearch=()=>{if(!$('q').value)search()};
 $('reset').onclick=reset;
 for(const b of document.querySelectorAll('.hot button'))b.onclick=()=>{reset();$('q').value=b.textContent;search()};
 for(const b of tabs)b.onclick=()=>{tab=b.dataset.t;if(tab==='saved'){reset();tab='saved'}search()};
 $('more').onclick=()=>{limit+=12;render()};
 $('share').onclick=()=>{
  if(found.length>24)return notify('请筛选到 24 项以内再分享');
  copy(location.origin+location.pathname+'#list='+found.map(r=>r.id).join('.'));
 };
 $('download').onclick=()=>{
  const url=URL.createObjectURL(new Blob(['\ufeff'+found.map(cite).join('\r\n\r\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='赛寻-资料出处.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 };
 window.onhashchange=()=>{selection=null;search();route()};
 search();route();
}
$('search').onsubmit=e=>e.preventDefault();
async function loadIndex(){
 if('DecompressionStream' in window){
  try{
   const response=await fetch('catalog.gz');
   if(response.ok)return await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  }catch{/* Static hosts may already decompress .gz files. */}
 }
 const response=await fetch('catalog.json');
 if(!response.ok)throw Error();
 return response.json();
}
loadIndex().then(start).catch(()=>{
 $('status').textContent='索引加载失败，请刷新重试。仍可通过竞赛专题和学校页查阅原件。';
});
