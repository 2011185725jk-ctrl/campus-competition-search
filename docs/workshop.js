/* No account or tracking. The page never sends a choice or note. */
(()=>{
 'use strict';
 const el=id=>document.getElementById(id);
 const root=document.querySelector('.lesson');
 const link=document.querySelector('link[rel=canonical]').href;
 const en=document.documentElement.lang==='en';
 const buttons=[...root.querySelectorAll('.pick')];
 for(const b of buttons)b.addEventListener('click',()=>{
  const id=b.dataset.key;
  for(const other of buttons)other.setAttribute('aria-pressed',String(other===b));
  for(const p of root.querySelectorAll('[data-tip]'))p.hidden=p.dataset.tip!==id;
  el('answer').dataset.ok=String(id===root.dataset.answer);
 });
 el('print').onclick=()=>window.print();
 el('share').onclick=async()=>{
  try{await navigator.clipboard.writeText(link);el('notice').textContent=en?'Copied':'已复制，不含选择记录';}
  catch{el('notice').textContent=link;}
 };
 if(typeof qrcode==='function'){
  const c=el('qr').getContext('2d'),qr=qrcode(0,'M');
  qr.addData(link,'Byte');qr.make();
  const n=qr.getModuleCount(),side=Math.floor(270/(8+n)),s=Math.floor((270-n*side)/2);
  c.fillStyle='#fff';c.fillRect(0,0,270,270);
  c.fillStyle='#103835';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))c.fillRect(s+x*side,s+y*side,side,side);
 }else el('qr').hidden=true;
})();
