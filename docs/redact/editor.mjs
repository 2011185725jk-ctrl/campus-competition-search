import {getDocument,GlobalWorkerOptions,AnnotationMode} from '../vendor/pdf.min.mjs';
GlobalWorkerOptions.workerSrc=new URL('../vendor/pdf.worker.min.mjs',import.meta.url).href;
const $=k=>document.getElementById(k), canvas=$('page'), ctx=canvas.getContext('2d',{alpha:false});
let task,pdf,states=[],at=0,down=null,base=null,busy=false;
function update(){
 const s=states[at],kept=states.filter(x=>!x.drop);
 const pending=kept.filter(x=>!x.reviewed);
 $('num').textContent=(at+1)+' / '+states.length;
 $('progress').textContent='保留 '+kept.length+' 页，待核对 '+pending.length+' 页。'+(s.drop?'本页将删除。':s.reviewed?'本页已核对。':'本页待核对。');
 $('back').disabled=busy||at===0;$('next').disabled=busy||at===states.length-1;
 $('undo').disabled=busy||s.drop||!s.boxes.length;
 $('drop').textContent=s.drop?'恢复此页':'删除此页';
 $('drop').disabled=busy;$('confirm').disabled=busy||s.drop;
 $('export').disabled=busy||!$('checked').checked||!kept.length||!!pending.length;
 $('discard').disabled=busy;$('file').disabled=busy;$('checked').disabled=busy;
}
function changed(){
 states[at].reviewed=false;$('checked').checked=false;$('result').textContent='';update();
}
async function render(i){
 const page=await pdf.getPage(i+1), natural=page.getViewport({scale:1});
 const longest=Math.max(natural.width,natural.height);
 if(!Number.isFinite(longest)||longest<=0||longest>5000)throw Error();
 const viewport=page.getViewport({scale:Math.min(2.5,2048/longest)});
 const c=document.createElement('canvas');
 c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height);
 await page.render({canvasContext:c.getContext('2d',{alpha:false}),viewport,
   annotationMode:AnnotationMode.DISABLE,background:'white'}).promise;
 page.cleanup();return {c,w:natural.width,h:natural.height};
}
function mask(context,boxes){
 context.fillStyle='#000';
 for(const [x,y,w,h] of boxes)context.fillRect(x,y,w,h);
}
function draw(rect){
 if(!base)return;
 ctx.drawImage(base,0,0);mask(ctx,states[at].boxes);
 if(rect)mask(ctx,[rect]);
 if(states[at].drop){ctx.fillStyle='#193138cc';ctx.fillRect(0,0,canvas.width,canvas.height)}
}
async function reset(){
 base=null;down=null;pdf=null;states=[];at=0;busy=false;
 canvas.width=canvas.height=1;$('desk').hidden=true;$('file').value='';
 $('file').disabled=false;$('checked').checked=false;$('message').textContent='预览已清除。';
 $('result').textContent='';
 const previous=task;task=null;
 try{await previous?.destroy()}catch{}
}
async function show(i){
 if(busy||i<0||i>=states.length)return;
 busy=true;down=null;at=i;update();
 try{
  base=(await render(at)).c;
  canvas.width=base.width;canvas.height=base.height;draw();
  busy=false;update();
 }catch{await reset();$('message').textContent='该页渲染失败，已停止处理。请检查原稿。'}
}
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f||busy)return;
 await reset();$('file').disabled=true;
 try{
  if(f.size>50*1024*1024)throw Error();
  $('message').textContent='正在本机打开…';
  task=getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,
    useWasm:false,enableXfa:false,stopAtErrors:true,disableAutoFetch:true,
    useWorkerFetch:false,disableStream:true});
  pdf=await task.promise;
  if(!pdf.numPages||pdf.numPages>120)throw Error();
  states=Array.from({length:pdf.numPages},()=>({boxes:[],reviewed:false,drop:false}));
  $('message').textContent='原稿仅在当前标签页中处理。';
  $('desk').hidden=false;await show(0);
 }catch{await reset();$('message').textContent='无法打开。请检查是否为未加密 PDF，文件 ≤ 50 MB，页数 ≤ 120。'}
};
function pos(e){
 const r=canvas.getBoundingClientRect();
 return [[e.clientX-r.left,r.width,canvas.width],[e.clientY-r.top,r.height,canvas.height]]
 .map(([x,w,k])=>Math.min(k,Math.max(0,Math.round(x*k/w))));
}
function box(e){
 const [x,y]=pos(e),[a,b]=down;
 return [Math.min(a,x)-2,Math.min(b,y)-2,Math.abs(x-a)+4,Math.abs(y-b)+4];
}
canvas.onpointerdown=e=>{
 if(busy||states[at].drop||!e.isPrimary||e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);down=pos(e);
};
canvas.onpointermove=e=>{if(down&&e.isPrimary)draw(box(e))};
canvas.onpointerup=e=>{
 if(!down||!e.isPrimary)return;
 states[at].boxes.push(box(e));down=null;draw();changed();
};
canvas.onpointercancel=()=>{down=null;draw()};
$('back').onclick=()=>show(at-1);$('next').onclick=()=>show(at+1);
$('undo').onclick=()=>{states[at].boxes.pop();draw();changed()};
$('drop').onclick=()=>{states[at].drop=!states[at].drop;draw();changed()};
$('checked').onchange=update;$('discard').onclick=reset;
$('confirm').onclick=async()=>{
 states[at].reviewed=true;update();
 let i=states.findIndex((s,j)=>j>at&&!s.drop&&!s.reviewed);
 if(i<0)i=states.findIndex(s=>!s.drop&&!s.reviewed);
 if(i>=0){await show(i);$('desk').scrollIntoView()}
};
// Assemble a fresh, image-only PDF. Only canvas JPEG pixels reach the output.
async function flatten(){
 const parts=[],offsets=[0],kids=[],enc=new TextEncoder();
 let bytes=0;
 function push(x){
  const b=typeof x==='string'?enc.encode(x):x;
  parts.push(b);bytes+=b.length;
  if(bytes>100*1024*1024)throw Error();
 }
 function obj(n,v){offsets[n]=bytes;push(n+' 0 obj\n'+v+'\nendobj\n')}
 push('%PDF-1.4\n');
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 for(const [i,state] of states.entries()){
  if(state.drop)continue;
  $('result').textContent='正在重建第 '+(i+1)+' 页…';
  const {c,w,h}=await render(i);
  mask(c.getContext('2d'),state.boxes);
  const data=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.94));
  if(!data||data.type!=='image/jpeg')throw Error();
  const id=3+kids.length*3;
  kids.push(id+' 0 R');
  const scale=w.toFixed(3)+' 0 0 '+h.toFixed(3);
  const ops='q '+scale+' 0 0 cm /Scan Do Q\n';
  obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w.toFixed(3)+' '+h.toFixed(3)+'] /Resources << /XObject << /Scan '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>');
  obj(id+1,'<< /Length '+ops.length+' >>\nstream\n'+ops+'endstream');
  offsets[id+2]=bytes;
  push((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+data.size+' >>\nstream\n');
  push(new Uint8Array(await data.arrayBuffer()));push('\nendstream\nendobj\n');
  c.width=c.height=1;
 }
 obj(2,'<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>');
 const start=bytes;
 push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(const n of offsets.slice(1))push(String(n).padStart(10,'0')+' 00000 n \n');
 push('trailer\n<< /Root 1 0 R /Size '+offsets.length+' >>\nstartxref\n'+start+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
$('export').onclick=async()=>{
 if(busy||down||$('export').disabled)return;
 busy=true;update();
 try{
  const a=document.createElement('a');a.download='公开版-请复核.pdf';
  a.href=URL.createObjectURL(await flatten());a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  $('result').textContent='已生成图片版 PDF，请重新打开逐页复核。';
 }catch{$('result').textContent='生成失败。请缩小原稿或分批处理，没有生成可用副本。'}
 finally{busy=false;update()}
};
