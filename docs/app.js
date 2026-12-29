'use strict';
const $=id=>document.getElementById(id);
const config=JSON.parse($('config').textContent);
const aliases={安理大:'安徽理工大学',南邮:'南京邮电大学',苏大:'苏州大学',武大:'武汉大学',复旦:'复旦大学',南大:'南京大学',华南理工:'华南理工大学',北邮:'北京邮电大学',西交大:'西安交通大学',西交:'西安交通大学',西工大:'西北工业大学',上交:'上海交通大学',上交大:'上海交通大学',浙大:'浙江大学',北科大:'北京科技大学',北大:'北京大学',华科:'华中科技大学',华科大:'华中科技大学',北航:'北京航空航天大学',南航:'南京航空航天大学',川大:'四川大学',郑大:'郑州大学',大工:'大连理工大学',中科大:'中国科学技术大学',哈工大:'哈尔滨工业大学',北理工:'北京理工大学',西电:'西安电子科技大学',国创:'国创赛',数模:'数学建模'};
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
function suggestDates(q){
 const box=$('datesHit');if(!box)return;
 const key=fold(q),link=box.querySelector('a');
 const campus=Object.entries(config.deadlines||{}).find(([id,c])=>
   [id,c.name,...c.aliases.split(' ')].some(alias=>key.includes(fold(alias))));
 const looking=/2027|交稿|截止|校赛|院赛|报名时间|腾飞杯|交件|日历/.test(key);
 box.hidden=!!selection||tab!=='all'||!q||(!looking&&!campus);
 if(box.hidden)return;
 link.href='deadlines/'+(campus?'#school='+campus[0]:'');
 link.textContent=(campus?campus[1].name+' · ':'')+'查 2027 校赛时间、材料和通知 →';
}
function search(){
 if(!byId)return;
 const q=$('q').value.trim(),event=$('event').value,award=$('award').value,year=$('year').value;
 suggestDates(q);
 const words=q.replace(/国奖|国赛/g,' ').replace(/(挑战杯|国创赛|国创|路演|视频|数学建模|数模|一等奖|金奖|银奖|特等奖|答辩|全文|论文|ppt|20\d\d年?)/gi,' $1 ').split(/[\s,，、]+/).map(s=>fold(s.replace(/^(20\d\d)年$/,'$1'))).filter(Boolean).map(w=>Object.hasOwn(aliases,w)?aliases[w]:w);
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
 const n=found.filter(r=>r.kinds.includes('award')).length;
 $('status').textContent=(selection?'专题或分享范围 · ':'')+(found.length?
  (tab==='saved'?'本机收藏 · ':'')+(found.length-n)+' 个资料项目，'+n.toLocaleString('en-US')+' 条名单记录':
  tab==='saved'&&!saved.size?'点击结果中的「☆ 收藏」，即可在此生成分享链接。':'未找到匹配资料。试试缩短关键词、清空筛选，或到下方专题查阅原名单。');
 if(/申报书|商业计划书/.test(q)&&!found.some(x=>x.teamKind?.includes('全文')))$('status').textContent=(found.length?'以下仅为相关条目。':'')+'当前筛选暂未匹配到核实过的全文。可搜索「夏小满」看路演稿节选，或按学校查名单。';
 const firstAward=found.find(r=>r.kinds.includes('award'));
 if(firstAward&&found.filter(r=>r.kinds.includes('award')).every(r=>r.school===firstAward.school)){
  add($('status'),'a','　做本校选题卡 →',{href:'schoolcard/#start='+firstAward.id});
 }
 $('missing').hidden=found.length>0;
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
