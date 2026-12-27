'use strict';
const data=JSON.parse(document.getElementById('identity').textContent);
const poster=document.querySelector('#poster');
const ctx=poster.getContext('2d');
const artwork=new Image();
const shareUrl=document.querySelector('link[rel=canonical]').href;
function line(text,x,y,size,max,weight=700){
 ctx.font=weight+' '+size+'px "STZhongsong","SimSun",serif';
 ctx.fillText(text,x,y,max);
}
function split(text,width){
 const lines=[];let cur='';
 for(const ch of text){
  if(ctx.measureText(cur+ch).width>width){lines.push(cur);cur=''}
  cur+=ch;
 }
 return [...lines,cur];
}
artwork.onload=()=>{
 ctx.fillStyle='#faf6e9';ctx.fillRect(0,0,1080,1440);
 ctx.fillStyle='#123f41';ctx.fillRect(0,0,1080,130);
 ctx.fillStyle='#faf6e9';line('赛 寻    /    团队作品',64,83,42,720);
 line('№ '+data.issue,828,83,38,190);
 ctx.fillStyle='#a73c1c';line(data.year+'   ·   '+data.event,64,225,38,950);
 ctx.fillStyle='#123f41';
 let size=83,lines;
 do{
  size-=3;ctx.font='700 '+size+'px "STZhongsong","SimSun",serif';
  lines=split(data.title,950);
 }while(lines.length*size*1.25>370&&size>34);
 lines.forEach((v,i)=>line(v,64,250+(i+1)*size*1.25,size,950));
 line(data.award,64,681,46,930);
 line(data.school+'   /   '+data.credit,64,752,38,950,500);
 ctx.drawImage(artwork,122,788,836,501);
 ctx.fillStyle='#123f41';ctx.fillRect(60,1320,960,2);
 line(shareUrl,64,1380,29,940,500);
 poster.hidden=false;
 document.getElementById('savePoster').disabled=false;
};
artwork.src='../print.svg';
document.getElementById('savePoster').onclick=()=>{
 const a=document.createElement('a');a.href=poster.toDataURL();a.download='赛寻-团队作品-'+data.issue+'.png';a.click();
};
document.getElementById('cite').onclick=async()=>{
 const citation=document.getElementById('ref').textContent;
 try{await navigator.clipboard.writeText(citation);document.getElementById('cite').textContent='已复制出处'}
 catch{window.prompt('复制出处',citation)}
};
