'use strict';
const get=id=>document.getElementById(id),form=get('entry');
const field=k=>form.elements.namedItem(k).value.trim();
function clearDraft(){
 get('ready').hidden=true;get('payload').value='';get('problem').textContent='';
 get('copy').textContent='复制投稿文字';
}
let frame;
function preview(){
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>{
  const data=Object.fromEntries(new FormData(form));
  drawEdition(get("localArt"),{...data,title:data.title||"作品名称",credit:data.credit||"团队署名",event:data.event||"赛事与赛道"});
 });
 clearDraft();
 get('pyear').textContent=[field('year'),field('school')].filter(Boolean).join(' · ');
 for(const [k,fallback] of Object.entries({title:'作品名称',credit:'团队署名',summary:'这里会显示你们亲历的一段故事。'}))
   get('p'+k).textContent=field(k)||fallback;
 get('paward').textContent=[field('event'),field('award')].filter(Boolean).join(' / ');
}
form.addEventListener('input',preview);
form.addEventListener('change',preview);
form.addEventListener('reset',()=>setTimeout(preview,0));
window.addEventListener('pageshow',preview);
// Only existing public descriptors. Never prefill credit, URLs or consent.
if(location.hash.length>1&&location.hash.length<=3000){
 const params=new URLSearchParams(location.hash.slice(1));
 for(const key of ['title','school','event','year','award']){
  const value=params.get(key)||'',field=form.elements.namedItem(key);
  if(value.length<=field.maxLength&&!/[<>@\x00-\x1f]/.test(value))field.value=value;
 }
 history.replaceState(null,'',location.pathname);
 get('preset').hidden=false;
 preview();
}
function sourceOK(s){
 try{
  const u=new URL(s);
  return s.startsWith('https://')&&s.slice(8).split('/')[0]===u.hostname
   &&/^[a-z0-9.-]+\.[a-z]+$/.test(u.hostname)
   &&!/\.(local|internal|localhost|test|invalid|example|onion|lan)$/.test(u.hostname)
   &&!/[^A-Za-z0-9./:_~-]|\.(pdf|docx?|pptx?|zip|rar|7z|mp4|xlsx?|png|jpe?g)$/i.test(s);
 }catch{return false}
}
form.onsubmit=e=>{
 e.preventDefault();clearDraft();
 if(!get('consent').checked||!get('public').checked)return;
 const data=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
 for(const [k,v] of Object.entries(data)){
  const s=v.normalize('NFKC');
  if(k==='source'||k==='proof'){
   if(!sourceOK(v)){get('problem').textContent='请检查两个来源。仅接受简洁的公开 HTTPS 网页地址，不接受 IP、附件、含参数或编码的地址。';return}
  }else if(!v||/[@<>]|https?:\/\/|www\.|\d{7,}|学号|证件号|身份证|住址|手机号|电话|微信|联系地址|邮箱|[\x00-\x1f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/i.test(s)||/\d{9,}/.test(s.replace(/[\s()+-]/g,''))){
   get('problem').textContent='请检查高亮字段，删除联系方式、长号码、换行、网址或特殊标记。';form.elements.namedItem(k).focus();return
  }
 }
 data.consent=get('consent').nextElementSibling.textContent;
 get('payload').value=JSON.stringify(data,null,2);
 get('ready').hidden=false;
 get('ready').scrollIntoView({block:'center'});
};
get('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(get('payload').value);get('copy').textContent='已复制'}
 catch{get('payload').select();get('copy').textContent='请手动复制选中的文字'}
};
