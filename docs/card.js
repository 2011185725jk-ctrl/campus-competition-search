'use strict';
// A drawing is rendered locally, including in the unpublished preview.
function drawEdition(canvas,d){
 const en=document.documentElement.lang==='en';
 const c=canvas.getContext('2d'),topic=d.title+' '+d.event;
 const mode=/机器人|芯片|工程|检测|技术|智能|计算|算法|机械|设备|robot/i.test(topic)?1:
   /城市|乡|环保|生态|农|水|社区|社会|校园|调查/.test(topic)?2:0;
 const [ink,mid,light,warm]=[
   ['#422039','#a33d40','#f5c39a','#ff9765'],
   ['#12254c','#295bad','#b1ddfc','#47dbca'],
   ['#123d3c','#237975','#b6dcc1','#ffae58']
 ][mode];
 const paper='#fffaf0';
 const W=1080;
 c.setTransform(canvas.width/W,0,0,canvas.height/1440,0,0);
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function print(value,y,size,maxLines,color,weight=600,serif=false){
  const letters=Array.from(value||'');
  let lines;
  for(;;size--){
   c.font=weight+' '+size+'px '+(serif?'Georgia,"STZhongsong","Songti SC",SimSun,serif':'Arial,"Microsoft YaHei",sans-serif');
   lines=[''];
   for(const ch of letters){
    const i=lines.length-1;
    if(c.measureText(lines[i]+ch).width>942){
     if('，。、！？）》：'.includes(ch)&&lines[i].length){
      const part=Array.from(lines[i]);lines.push(part.pop()+ch);lines[i]=part.join('');
     }else lines.push(ch);
    }else lines[i]+=ch;
   }
   if(lines.length<=maxLines||size<=16)break;
  }
  if(serif && lines.length===2 && lines[0].includes('，')){
   const pos=value.indexOf('，')+1;
   if(pos>2 && c.measureText(value.slice(pos)).width<=942)
    lines=[value.slice(0,pos),value.slice(pos)];
  }
  c.fillStyle=color;
  lines.forEach((s,i)=>c.fillText(s,66,y+size*(1+1.2*i)));
  return y+size*1.2*lines.length;
 }
 rect(0,0,W,1440,paper);
 print(en?'SAIXUN    /    PRIVATE PREVIEW':'赛 寻    /    '+(d.issue?'获奖团队手记':'本机预览'),39,34,1,ink);
 c.textAlign='right';c.fillText(d.year||'',1012,73);c.textAlign='left';
 rect(66,105,948,3,ink);
 let y=print(d.event,133,34,2,mid);
 y=print(d.title,y+21,86,3,ink,800,true);
 const top=Math.max(y+38,375);
 c.save();c.beginPath();c.rect(0,top,W,1010-top);c.clip();
 const bg=c.createRadialGradient(820,top,10,470,940,920);
 bg.addColorStop(0,mid);bg.addColorStop(1,ink);
 rect(0,top,W,1010-top,bg);
 c.translate(540,(top+1010)/2);c.scale(1,(1010-top)/660);
 // Rotating sheets recede towards a common vanishing plane.
 c.scale(1,.51);
 for(let i=0;i<22;i++){
  c.save();
  c.translate(0,194-i*18);
  c.rotate((mode===1?.54:mode===2?-.32:.2)+i*(mode===1?.028:.065));
  c.beginPath();
  if(mode===2)c.ellipse(0,0,414,215,0,0,Math.PI*2);
  else c.roundRect(-330,-214,660,428,mode===1?14:88);
  const tone=c.createLinearGradient(-330,-180,295,195);
  tone.addColorStop(0,i===15?warm:light);tone.addColorStop(.56,i===15?warm:mid);tone.addColorStop(1,ink);
  c.fillStyle=tone;c.shadowColor='#03112188';c.shadowBlur=canvas.width/55;
  c.shadowOffsetY=canvas.width/95;c.fill();c.shadowColor='transparent';
  c.strokeStyle=i===15?warm:light;c.lineWidth=i===15?9:2;c.stroke();
  c.restore();
 }
 c.restore();
 y=print(d.award,1030,40,2,mid,700);
 y=print(d.credit,y+12,42,2,ink,700,true);
 print(d.school,y+8,32,2,ink,400);
 rect(66,1340,948,2,ink);
 print(d.issue?document.querySelector('link[rel=canonical]').href:en?'Local preview only. Subject to review.':'预览仅供本人核对，审核收录后生成作品链接',1360,24,1,ink,400);
}
{
 const poster=document.querySelector('#poster');
 if(poster){
  const d=JSON.parse(document.getElementById('identity').textContent);
  drawEdition(poster,d);poster.hidden=false;
  const save=document.getElementById('savePoster');
  save.disabled=false;
  save.onclick=()=>{
   const a=document.createElement('a');a.href=poster.toDataURL();a.download='赛寻-团队作品-'+d.issue+'.png';a.click();
  };
  document.getElementById('cite').onclick=async()=>{
   const citation=document.getElementById('ref').textContent;
   try{await navigator.clipboard.writeText(citation);document.getElementById('cite').textContent='已复制出处'}
   catch{window.prompt('复制出处',citation)}
  };
 }
}
